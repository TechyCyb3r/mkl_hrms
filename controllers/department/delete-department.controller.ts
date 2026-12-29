import { NextRequest } from "next/server";

import { successResponse } from "@/utils/api-response";

import { deleteDepartmentService } from "@/services/department/delete-department.service";
import { requireRole } from "@/lib/auth";
import { UserRole } from "@/constants/role";
import { companyScope } from "@/lib/company-scope";

interface Props {
  params: Promise<{
    id: string;
  }>;
}

export async function deleteDepartmentController(
  req: NextRequest,
  { params }: Props
) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);
  const { id } = await params;

  const department =
      await deleteDepartmentService(id, companyScope(user));

  return successResponse(
    "Department deleted successfully.",
    department
  );
}
