import { NextRequest } from "next/server";

import { generatePayrollSchema } from "@/schemas/module.schemas";
import { generatePayrollService } from "@/services/payroll/generate-payroll.service";

import { successResponse } from "@/utils/api-response";
import { AppError } from "@/errors/appError";
import { requireRole } from "@/lib/auth";
import { UserRole } from "@/constants/role";
import { companyScope } from "@/lib/company-scope";
import { refreshSavedReportSnapshotsForPayroll } from "@/services/module.service";

export async function generatePayrollController(req: NextRequest) {
  const user = await requireRole([
    UserRole.SUPER_ADMIN,
    UserRole.ADMIN,
    UserRole.HR,
  ]);

  const body = await req.json();
  const validation = generatePayrollSchema.safeParse(body);

  if (!validation.success) {
    throw new AppError("Validation failed.", 400);
  }

  const payroll = await generatePayrollService({
    ...validation.data,
    scopeCompanyId: companyScope(user),
    generatedBy: user._id.toString(),
  });

  const monthIndex = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"].indexOf(payroll.month);
  if (monthIndex >= 0) await refreshSavedReportSnapshotsForPayroll(monthIndex + 1, payroll.year, user._id.toString());

  return successResponse("Payroll generated successfully.", payroll, 201);
}
