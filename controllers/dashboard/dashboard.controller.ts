import { NextRequest } from "next/server";

import { getDashboardStatsService } from "@/services/dashboard/dashboard.service";
import { successResponse } from "@/utils/api-response";
import { requireAuth } from "@/lib/auth";
import { requestedCompanyScope } from "@/lib/company-scope";
import Employee from "@/models/Employee";
import { UserRole } from "@/constants/role";
import { AppError } from "@/errors/appError";

export async function getDashboardStatsController(req: NextRequest) {
  const user = await requireAuth();
  const companyId = requestedCompanyScope(user, new URL(req.url).searchParams.get("companyId"));

  const employee = user.role === UserRole.EMPLOYEE
    ? await Employee.findOne({ userId: user._id }).select("_id")
    : null;
  if (user.role === UserRole.EMPLOYEE && !employee) throw new AppError("Employee profile not found.", 404);
  const selectedEmployeeId = new URL(req.url).searchParams.get("employeeId") || employee?._id.toString();
  const data = await getDashboardStatsService(companyId, selectedEmployeeId);

  return successResponse("Dashboard stats fetched successfully.", data);
}
