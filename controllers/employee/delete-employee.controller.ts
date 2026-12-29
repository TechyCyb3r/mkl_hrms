import { NextRequest } from "next/server";

import { deleteEmployeeService } from "@/services/employee/delete-employee.service";
import { successResponse } from "@/utils/api-response";
import { requireRole } from "@/lib/auth";
import { UserRole } from "@/constants/role";
import { companyScope } from "@/lib/company-scope";

interface Props {
  params: Promise<{ id: string }>;
}

export async function deleteEmployeeController(req: NextRequest, props: Props) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);

  const { id } = await props.params;
  const result = await deleteEmployeeService(id, companyScope(user), user._id.toString());

  return successResponse("Employee deleted successfully.", result);
}
