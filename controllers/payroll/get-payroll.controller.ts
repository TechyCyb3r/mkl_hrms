import { NextRequest } from "next/server";

import { getPayrollService } from "@/services/payroll/get-payroll.service";
import Employee from "@/models/Employee";
import { successResponse } from "@/utils/api-response";
import { requireAuth } from "@/lib/auth";
import { AppError } from "@/errors/appError";
import { UserRole } from "@/constants/role";
import { requestedCompanyScope } from "@/lib/company-scope";

interface Props {
  params: Promise<{ id: string }>;
}

export async function getPayrollController(req: NextRequest, props: Props) {
  const user = await requireAuth();

  const { id } = await props.params;

  const scope = requestedCompanyScope(user, new URL(req.url).searchParams.get("companyId"));
  // Employees can only view their own payroll
  if (user.role === UserRole.EMPLOYEE) {
    const emp = await Employee.findOne({ userId: user._id }).select("_id");
    if (!emp) throw new AppError("Employee profile not found.", 404);
    const payroll = await getPayrollService(id);
    const payrollEmpId =
      typeof payroll.employeeId === "object" && payroll.employeeId
        ? payroll.employeeId._id?.toString()
        : payroll.employeeId?.toString();
    if (payrollEmpId !== emp._id.toString() || payroll.status === "DRAFT") {
      throw new AppError("You can only access your own payroll records.", 403);
    }
    return successResponse("Payroll fetched successfully.", payroll);
  }

  const payroll = await getPayrollService(id);
  if (scope) {
    const payrollEmployee = payroll.employeeId as unknown as { companyId?: { toString(): string } | string };
    if (payrollEmployee?.companyId?.toString() !== scope) throw new AppError("Payroll not found.", 404);
  }

  return successResponse("Payroll fetched successfully.", payroll);
}
