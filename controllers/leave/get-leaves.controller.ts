import { NextRequest } from "next/server";

import { getLeavesService } from "@/services/leave/get-leaves.service";
import Employee from "@/models/Employee";
import { successResponse } from "@/utils/api-response";
import { requireAuth } from "@/lib/auth";
import { AppError } from "@/errors/appError";
import { UserRole } from "@/constants/role";
import { companyScope, requestedCompanyScope } from "@/lib/company-scope";

export async function getLeavesController(req: NextRequest) {
  const user = await requireAuth();
  const { searchParams } = new URL(req.url);
  const scope = requestedCompanyScope(user, searchParams.get("companyId"));

  let employeeId = searchParams.get("employeeId") || undefined;
  let employeeIds: string[] | undefined;

  // Employee can only view their own leaves
  if (user.role === UserRole.EMPLOYEE) {
    const emp = await Employee.findOne({ userId: user._id }).select("_id");
    if (!emp) throw new AppError("Employee profile not found.", 404);
    employeeId = emp._id.toString();
  }
  if (user.role === UserRole.MANAGER) {
    const reports = await Employee.find({ managerId: user._id, ...(scope ? { companyId: scope } : {}) }).select("_id").lean();
    employeeIds = reports.map((employee) => employee._id.toString());
    employeeId = undefined;
  }

  const result = await getLeavesService({
    page: Number(searchParams.get("page")) || undefined,
    limit: Number(searchParams.get("limit")) || undefined,
    employeeId,
    status: searchParams.get("status") || undefined,
    leaveType: searchParams.get("leaveType") || undefined,
    companyId: scope,
    employeeIds,
  });

  return successResponse("Leaves fetched successfully.", result);
}
