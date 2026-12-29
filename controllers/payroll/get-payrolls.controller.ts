import { NextRequest } from "next/server";

import { getPayrollsService } from "@/services/payroll/get-payrolls.service";
import Employee from "@/models/Employee";
import { successResponse } from "@/utils/api-response";
import { requireAuth } from "@/lib/auth";
import { AppError } from "@/errors/appError";
import { UserRole } from "@/constants/role";
import { requestedCompanyScope } from "@/lib/company-scope";

export async function getPayrollsController(req: NextRequest) {
  const user = await requireAuth();
  const { searchParams } = new URL(req.url);
  const companyId = requestedCompanyScope(user, searchParams.get("companyId"));

  let employeeId = searchParams.get("employeeId") || undefined;

  // Employee can only view their own payroll
  if (user.role === UserRole.EMPLOYEE) {
    const emp = await Employee.findOne({ userId: user._id }).select("_id");
    if (!emp) throw new AppError("Employee profile not found.", 404);
    employeeId = emp._id.toString();
  }

  const result = await getPayrollsService({
    page: Number(searchParams.get("page")) || undefined,
    limit: Number(searchParams.get("limit")) || undefined,
    employeeId,
    month: searchParams.get("month") || undefined,
    year: Number(searchParams.get("year")) || undefined,
    status: searchParams.get("status") || undefined,
    companyId,
    publishedOnly: user.role === UserRole.EMPLOYEE,
  });

  return successResponse("Payrolls fetched successfully.", result);
}
