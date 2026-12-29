import { NextRequest } from "next/server";
import { requireRole } from "@/lib/auth";
import { UserRole } from "@/constants/role";
import { companyScope } from "@/lib/company-scope";
import { AppError } from "@/errors/appError";
import { runPayrollSchema } from "@/schemas/module.schemas";
import { runMonthlyPayrollService } from "@/services/payroll/run-monthly-payroll.service";
import { successResponse } from "@/utils/api-response";
import { refreshSavedReportSnapshotsForPayroll } from "@/services/module.service";

export async function runPayrollController(req: NextRequest) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);
  const validation = runPayrollSchema.safeParse(await req.json());
  if (!validation.success) throw new AppError("Validation failed.", 400);
  const { month, year, employeeId, basicSalary, additionalEarnings, additionalDeductions } = validation.data;
  const monthIndex = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"].indexOf(month);
  const selectedMonthEnd = new Date(Date.UTC(year, monthIndex + 1, 0, 23, 59, 59, 999));
  if (selectedMonthEnd > new Date()) throw new AppError("Payroll can only be generated after the selected month has ended.", 400);
  const result = await runMonthlyPayrollService(new Date(Date.UTC(year, monthIndex, 1)), user._id.toString(), {
    scopeCompanyId: companyScope(user),
    employeeId,
    additionalEarnings,
    additionalDeductions,
    basicSalaryOverride: basicSalary,
  });
  if (result.generated > 0) await refreshSavedReportSnapshotsForPayroll(monthIndex + 1, year, user._id.toString());
  return successResponse("Attendance-based payroll run completed.", result);
}

export async function previewPayrollController(req: NextRequest) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);
  const validation = runPayrollSchema.safeParse(await req.json());
  if (!validation.success) throw new AppError("Validation failed.", 400);
  const { month, year, employeeId, basicSalary, additionalEarnings, additionalDeductions } = validation.data;
  if (!employeeId) throw new AppError("Employee is required.", 400);
  const monthIndex = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"].indexOf(month);
  if (new Date(Date.UTC(year, monthIndex, 1)) > new Date()) throw new AppError("Choose the current or a past month.", 400);
  const result = await runMonthlyPayrollService(new Date(Date.UTC(year, monthIndex, 1)), undefined, {
    scopeCompanyId: companyScope(user),
    employeeId,
    additionalEarnings,
    additionalDeductions,
    basicSalaryOverride: basicSalary,
    dryRun: true,
  });
  return successResponse("Payroll estimate calculated.", result.preview || null);
}
