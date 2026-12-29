import { NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { requestedCompanyScope } from "@/lib/company-scope";
import { UserRole } from "@/constants/role";
import { AppError } from "@/errors/appError";
import Employee from "@/models/Employee";
import { getPerformanceSummaries } from "@/services/performance/performance-summary.service";
import { successResponse } from "@/utils/api-response";

export async function getPerformanceSummaryController(req: NextRequest) {
  const user = await requireAuth();
  const canViewCompany = [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR, UserRole.USER_EMPLOYEE].includes(user.role as UserRole);
  if (user.role !== UserRole.EMPLOYEE && !canViewCompany) throw new AppError("Forbidden", 403);
  const searchParams = new URL(req.url).searchParams;
  const requestedEmployeeId = searchParams.get("employeeId") || undefined;
  let employeeId = requestedEmployeeId;

  if (user.role === UserRole.EMPLOYEE) {
    const employee = await Employee.findOne({ userId: user._id }).select("_id");
    if (!employee) throw new AppError("Employee profile not found.", 404);
    employeeId = employee._id.toString();
  }

  const summaries = await getPerformanceSummaries(requestedCompanyScope(user, searchParams.get("companyId")), employeeId);
  return successResponse("Performance scorecards fetched successfully.", summaries);
}
