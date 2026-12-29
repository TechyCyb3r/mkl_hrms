import { NextRequest } from "next/server";

import { AppError } from "@/errors/appError";

import {
  updateDepartmentSchema,
} from "@/schemas/department.schema";

import { updateDepartmentService } from "@/services/department/update-department.service";

import { successResponse } from "@/utils/api-response";
import { requireRole } from "@/lib/auth";
import { UserRole } from "@/constants/role";
import { companyScope } from "@/lib/company-scope";

interface Props {
  params: Promise<{
    id: string;
  }>;
}

export async function updateDepartmentController(
  req: NextRequest,
  { params }: Props
) {
  const currentUser = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);

  const body = await req.json();

  const validation = updateDepartmentSchema.safeParse(body);

  if (!validation.success) {
    throw new AppError(
      "Validation failed.",
      400
    );
  }

  const { id } = await params;

  const department = await updateDepartmentService({
    id,
    data: validation.data,
    companyId: companyScope(currentUser),
  });

  return successResponse(
    "Department updated successfully.",
    department
  );
}
