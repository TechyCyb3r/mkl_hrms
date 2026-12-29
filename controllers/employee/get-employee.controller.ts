import { NextRequest } from "next/server";

import { getEmployeeService } from "@/services/employee/get-employee.service";
import { successResponse } from "@/utils/api-response";
import { requireAuth } from "@/lib/auth";
import { companyScope } from "@/lib/company-scope";
import { UserRole } from "@/constants/role";
import { AppError } from "@/errors/appError";

interface Props {
  params: Promise<{ id: string }>;
}

export async function getEmployeeController(req: NextRequest, props: Props) {
  const user = await requireAuth();

  const { id } = await props.params;
  const employee = await getEmployeeService(id, companyScope(user));
  const employeeUserId = (employee.userId as unknown as { _id?: { toString(): string } })._id?.toString();
  if (user.role === UserRole.EMPLOYEE && employeeUserId !== user._id.toString()) {
    throw new AppError("Employee not found.", 404);
  }

  return successResponse("Employee fetched successfully.", employee);
}
