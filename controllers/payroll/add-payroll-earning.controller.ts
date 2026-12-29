import { NextRequest } from "next/server";
import { requireRole } from "@/lib/auth";
import { UserRole } from "@/constants/role";
import { companyScope } from "@/lib/company-scope";
import { AppError } from "@/errors/appError";
import { addPayrollEarningSchema } from "@/schemas/module.schemas";
import { addPayrollEarningService } from "@/services/payroll/add-payroll-earning.service";
import { successResponse } from "@/utils/api-response";
import { refreshSavedReportSnapshotsForPayroll } from "@/services/module.service";

export async function addPayrollEarningController(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);
  const validation = addPayrollEarningSchema.safeParse(await req.json());
  if (!validation.success) throw new AppError("Validation failed.", 400);
  const { id } = await props.params;
  const payroll = await addPayrollEarningService(id, validation.data, user._id.toString(), companyScope(user));
  const monthIndex = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"].indexOf(payroll.month);
  if (monthIndex >= 0) await refreshSavedReportSnapshotsForPayroll(monthIndex + 1, payroll.year, user._id.toString());
  return successResponse("Additional earning added to payroll.", payroll);
}
