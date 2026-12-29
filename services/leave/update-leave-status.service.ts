import { Types } from "mongoose";
import Leave from "@/models/Leave";
import Notification from "@/models/Notification";
import Employee from "@/models/Employee";
import User from "@/models/User";
import { AppError } from "@/errors/appError";
import { sendNotificationEmail } from "@/utils/email/notification.template";
import { writeAuditLog } from "@/services/audit/audit.service";
import { estimateLeaveSalary } from "@/services/leave/leave-salary-estimate.service";

interface UpdateLeaveStatusProps {
  id: string;
  status: "GRANTED" | "UNGRANTED" | "GRANTED_AFTER_DAYS" | "CANCELLED";
  grantedDays?: number;
  userId: string;
  updatedBy: string;
  actorRole?: string;
}

const ADMIN_DECISIONS: UpdateLeaveStatusProps["status"][] = [
  "GRANTED",
  "UNGRANTED",
  "GRANTED_AFTER_DAYS",
];

export async function updateLeaveStatusService(data: UpdateLeaveStatusProps) {
  const { id, status, grantedDays, userId, updatedBy, actorRole } = data;

  const leave = await Leave.findById(id);
  if (!leave) {
    throw new AppError("Leave application not found.", 404);
  }

  if (leave.status !== "PENDING") {
    throw new AppError("Leave application has already been processed.", 400);
  }

  const leaveEmployee = await Employee.findById(leave.employeeId).select("companyId").lean();

  if (actorRole === "MANAGER") {
    const employee = await Employee.findById(leave.employeeId).select("managerId companyId").lean();
    if (!employee || employee.managerId?.toString() !== userId || leave.approvalStage !== "MANAGER") {
      throw new AppError("This leave request is not awaiting your approval.", 403);
    }
    if (status === "CANCELLED") throw new AppError("Managers cannot cancel another employee's request.", 403);
    if (status === "UNGRANTED") {
      leave.status = "UNGRANTED";
      leave.approvalStage = "COMPLETED";
      leave.approvedBy = new Types.ObjectId(userId);
      leave.approvedAt = new Date();
    } else {
      leave.approvalStage = "HR";
      leave.managerApprovedBy = new Types.ObjectId(userId);
      leave.managerApprovedAt = new Date();
      if (grantedDays !== undefined) leave.grantedDays = grantedDays;
    }
    leave.updatedBy = new Types.ObjectId(updatedBy);
    await leave.save();
    await writeAuditLog({ companyId: employee.companyId?.toString(), actorId: updatedBy, action: status === "UNGRANTED" ? "REJECT" : "MANAGER_APPROVE", entityType: "LEAVE", entityId: id, summary: status === "UNGRANTED" ? "Manager rejected a leave request." : "Manager approved a leave request; HR approval is pending.", before: { approvalStage: "MANAGER", status: "PENDING" }, after: { approvalStage: leave.approvalStage, status: leave.status } });
    if (leave.approvalStage === "HR") {
      const approvers = await User.find({ role: { $in: ["ADMIN", "HR", "USER_EMPLOYEE"] }, companyId: employee.companyId }).select("_id");
      await Notification.insertMany(approvers.map((approver) => ({ userId: approver._id, title: "Leave Needs HR Approval", message: "A manager approved a leave request that needs final HR approval.", type: "LEAVE" })));
    } else {
      const leaveOwner = await Employee.findById(leave.employeeId).populate("userId", "email");
      const owner = leaveOwner?.userId as unknown as { _id: string; email: string } | undefined;
      if (owner) {
        await Notification.create({ userId: owner._id, title: "Leave Rejected", message: `Your ${leave.leaveType} leave request has been rejected by your manager.`, type: "LEAVE" });
        await sendNotificationEmail({ to: owner.email, title: "Leave Rejected", message: `Your ${leave.leaveType} leave request has been rejected by your manager.`, type: "LEAVE" }).catch((error) => console.error("Leave rejection email failed:", error));
      }
    }
    return leave;
  }

  leave.status = status;
  leave.approvalStage = status === "CANCELLED" ? leave.approvalStage : "COMPLETED";
  if (status === "GRANTED" || status === "GRANTED_AFTER_DAYS") {
    const estimate = await estimateLeaveSalary(leave.employeeId.toString(), leave.leaveType, new Date(leave.fromDate), new Date(leave.toDate), id, status === "GRANTED_AFTER_DAYS" ? grantedDays : undefined);
    leave.requestedWorkingDays = estimate.requestedWorkingDays;
    leave.paidDays = estimate.paidDays;
    leave.unpaidDays = estimate.unpaidDays;
    leave.dailySalaryRate = estimate.dailySalaryRate;
    leave.salaryDeductionEstimate = estimate.salaryDeductionEstimate;
  }
  if (grantedDays !== undefined) {
    leave.grantedDays = grantedDays;
  }

  // Only set approvedBy/approvedAt for admin decisions (GRANTED, UNGRANTED,
  // GRANTED_AFTER_DAYS). When an employee cancels their own leave, there is
  // no approver — leave those fields null.
  if (ADMIN_DECISIONS.includes(status)) {
    leave.approvedBy = new Types.ObjectId(userId);
    leave.approvedAt = new Date();
  }

  leave.updatedBy = new Types.ObjectId(updatedBy);
  await leave.save();

  await writeAuditLog({
    companyId: leaveEmployee?.companyId?.toString(),
    actorId: updatedBy,
    action: "APPROVAL",
    entityType: "LEAVE",
    entityId: id,
    summary: `${leave.leaveType} leave ${status.toLowerCase().replace(/_/g, " ")}.`,
    before: { status: "PENDING" },
    after: { status, grantedDays },
  });

  const employee = await Employee.findById(leave.employeeId).populate(
    "userId",
    "firstName lastName email"
  );

  const empUser = employee?.userId as unknown as {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | undefined;

  // Notify employee
  let title = `Leave ${status.replace(/_/g, " ")}`;
  let message = `Your ${leave.leaveType} leave request has been ${status
    .toLowerCase()
    .replace(/_/g, " ")}.`;
  if (status === "GRANTED_AFTER_DAYS" && grantedDays !== undefined) {
    message = `Your ${leave.leaveType} leave request has been granted after ${grantedDays} days.`;
  }
  if (status === "GRANTED" || status === "GRANTED_AFTER_DAYS") {
    message += ` Estimated salary deduction: ₹${leave.salaryDeductionEstimate || 0} (${leave.paidDays || 0} paid, ${leave.unpaidDays || 0} unpaid days).`;
  }

  if (empUser) {
    try {
      await Notification.create({
        userId: empUser._id,
        title,
        message,
        type: "LEAVE",
      });

      // Send email to the specific employee
      await sendNotificationEmail({
        to: empUser.email,
        title,
        message,
        type: "LEAVE",
      });
    } catch (error) {
      console.error("Failed to send leave notification/email:", error);
    }
  }

  return leave;
}
