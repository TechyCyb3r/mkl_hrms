import { NextRequest } from "next/server";

import { updateLeaveStatusSchema } from "@/schemas/module.schemas";
import { updateLeaveStatusService } from "@/services/leave/update-leave-status.service";

import { successResponse } from "@/utils/api-response";
import { AppError } from "@/errors/appError";
import { requireAuth } from "@/lib/auth";
import { UserRole } from "@/constants/role";
import Employee from "@/models/Employee";
import Leave from "@/models/Leave";
import { companyScope } from "@/lib/company-scope";

interface Props {
  params: Promise<{ id: string }>;
}

export async function updateLeaveStatusController(
  req: NextRequest,
  props: Props
) {
  const user = await requireAuth();

  const { id } = await props.params;
  const body = await req.json();
  const validation = updateLeaveStatusSchema.safeParse(body);

  if (!validation.success) {
    throw new AppError("Validation failed.", 400);
  }

  const isAdmin =
    user.role === UserRole.SUPER_ADMIN ||
    user.role === UserRole.ADMIN ||
    user.role === UserRole.HR ||
    user.role === UserRole.USER_EMPLOYEE;

  const companyId = companyScope(user);
  const scopedLeave = await Leave.findById(id).select("employeeId");
  if (companyId) {
    const scopedEmployee = scopedLeave
      ? await Employee.exists({ _id: scopedLeave.employeeId, companyId })
      : null;
    if (!scopedEmployee) throw new AppError("Leave application not found.", 404);
  }

  // Employees can cancel their own requests; managers can only approve direct reports.
  if (user.role === UserRole.EMPLOYEE) {
    if (validation.data.status !== "CANCELLED") {
      throw new AppError("Only admins can grant or ungrant leave.", 403);
    }

    const leave = await Leave.findById(id);
    if (!leave) {
      throw new AppError("Leave application not found.", 404);
    }

    const employee = await Employee.findOne({ userId: user._id }).select("_id");
    if (!employee || leave.employeeId.toString() !== employee._id.toString()) {
      throw new AppError("You can only cancel your own leave requests.", 403);
    }

    if (leave.status !== "PENDING") {
      throw new AppError("Only pending leave requests can be cancelled.", 400);
    }
  }
  if (user.role === UserRole.MANAGER && validation.data.status === "CANCELLED") {
    throw new AppError("Managers cannot cancel another employee's request.", 403);
  }
  if (!isAdmin && user.role !== UserRole.EMPLOYEE && user.role !== UserRole.MANAGER) {
    throw new AppError("You do not have permission to update leave requests.", 403);
  }

  const leave = await updateLeaveStatusService({
    id,
    status: validation.data.status,
    grantedDays: validation.data.grantedDays,
    userId: user._id.toString(),
    updatedBy: user._id.toString(),
    actorRole: user.role,
  });

  return successResponse("Leave status updated successfully.", leave);
}
