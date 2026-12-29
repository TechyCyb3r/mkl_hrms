import Leave from "@/models/Leave";
import Employee from "@/models/Employee";
import Notification from "@/models/Notification";
import User from "@/models/User";
import { AppError } from "@/errors/appError";
import { ApplyLeaveInput } from "@/schemas/module.schemas";
import { UserRole } from "@/constants/role";
import { estimateLeaveSalary } from "@/services/leave/leave-salary-estimate.service";

interface ApplyLeaveServiceProps extends ApplyLeaveInput {
  userId: string;
  createdBy: string;
}

export async function applyLeaveService(data: ApplyLeaveServiceProps) {
  const { userId, createdBy, ...leaveData } = data;

  const employee = await Employee.findOne({ userId });
  if (!employee) {
    throw new AppError("Employee record not found.", 404);
  }

  const fromDate = new Date(leaveData.fromDate);
  const toDate = new Date(leaveData.toDate);

  if (toDate < fromDate) {
    throw new AppError("To date cannot be before from date.", 400);
  }

  // Check for overlapping leaves
  const overlapping = await Leave.findOne({
    employeeId: employee._id,
    status: { $nin: ["UNGRANTED", "CANCELLED"] },
    $or: [
      { fromDate: { $lte: toDate }, toDate: { $gte: fromDate } },
    ],
  });

  if (overlapping) {
    throw new AppError("You already have a leave application in this period.", 409);
  }

  const salaryEstimate = await estimateLeaveSalary(employee._id.toString(), leaveData.leaveType, fromDate, toDate);

  const leave = await Leave.create({
    employeeId: employee._id,
    approvalStage: employee.managerId ? "MANAGER" : "HR",
    ...leaveData,
    fromDate,
    toDate,
    ...salaryEstimate,
    createdBy,
    updatedBy: createdBy,
  });

  // Notify HR and Admins
  const admins = await User.find({
    role: { $in: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR, UserRole.USER_EMPLOYEE] },
    ...(employee.companyId ? { companyId: employee.companyId } : {}),
  });

  const employeeUser = await User.findById(userId);

  await Notification.insertMany(
    admins.map((admin) => ({
      userId: admin._id,
      title: "New Leave Request",
      message: `${employeeUser?.firstName} ${employeeUser?.lastName} applied for ${leaveData.leaveType} leave. Estimated salary deduction if approved: ₹${salaryEstimate.salaryDeductionEstimate}.`,
      type: "LEAVE",
    }))
  );

  if (employeeUser) await Notification.create({
    userId: employeeUser._id,
    title: "Leave request submitted",
    message: `Your estimate: ${salaryEstimate.paidDays} paid day(s), ${salaryEstimate.unpaidDays} unpaid day(s), approximate salary deduction ₹${salaryEstimate.salaryDeductionEstimate}. Final deduction depends on approval and payroll policy.`,
    type: "LEAVE",
  });

  return leave;
}
