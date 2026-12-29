import { NextRequest } from "next/server";

import { updateEmployeeSchema } from "@/schemas/employee.schema";
import { updateEmployeeService } from "@/services/employee/update-employee.service";

import { successResponse } from "@/utils/api-response";
import { AppError } from "@/errors/appError";
import { requireRole } from "@/lib/auth";
import { UserRole } from "@/constants/role";
import { companyScope } from "@/lib/company-scope";

interface Props {
  params: Promise<{ id: string }>;
}

export async function updateEmployeeController(req: NextRequest, props: Props) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);

  const { id } = await props.params;
  const body = await req.json();
  const validation = updateEmployeeSchema.safeParse(body);

  if (!validation.success) {
    throw new AppError("Validation failed.", 400);
  }
  if (validation.data.role && ![UserRole.ADMIN, UserRole.SUPER_ADMIN].includes(user.role as UserRole)) {
    throw new AppError("Only Admin or Super Admin can change employee account access.", 403);
  }

  const employee = await updateEmployeeService({
    id,
    ...validation.data,
    scopeCompanyId: companyScope(user),
    updatedBy: user._id.toString(),
  });

  return successResponse("Employee updated successfully.", employee);
}
