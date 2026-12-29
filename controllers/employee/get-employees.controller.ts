import { NextRequest } from "next/server";

import { getEmployeesService } from "@/services/employee/get-employees.service";
import Employee from "@/models/Employee";
import { successResponse } from "@/utils/api-response";
import { requireAuth } from "@/lib/auth";
import { AppError } from "@/errors/appError";
import { UserRole } from "@/constants/role";
import { requestedCompanyScope } from "@/lib/company-scope";

export async function getEmployeesController(req: NextRequest) {
  const user = await requireAuth();

  // Employee can only view their own profile
  if (user.role === UserRole.EMPLOYEE) {
    const emp = await Employee.findOne({ userId: user._id })
      .populate("departmentId", "name code")
      .populate({
        path: "userId",
        select: "firstName lastName email phone profileImage role",
      })
      .lean();
    if (!emp) throw new AppError("Employee profile not found.", 404);
    return successResponse("Employee profile fetched successfully.", { items: [emp], pagination: { page: 1, limit: 1, total: 1, totalPages: 1 } });
  }

  const { searchParams } = new URL(req.url);
  const scope = requestedCompanyScope(user, searchParams.get("companyId"));

  const result = await getEmployeesService({
    page: Number(searchParams.get("page")) || undefined,
    limit: Number(searchParams.get("limit")) || undefined,
    search: searchParams.get("search") || undefined,
    departmentId: searchParams.get("departmentId") || undefined,
    status: searchParams.get("status") || undefined,
    companyId: scope,
    employeeId: searchParams.get("employeeId") || undefined,
  });

  return successResponse("Employees fetched successfully.", result);
}
