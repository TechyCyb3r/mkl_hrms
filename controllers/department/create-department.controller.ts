import { NextRequest } from "next/server";

import { AppError } from "@/errors/appError";

import { requireRole } from "@/lib/auth";
import { UserRole } from "@/constants/role";

import { createDepartmentSchema } from "@/schemas/department.schema";

import { createDepartmentService } from "@/services/department/create-department.service";

import { successResponse } from "@/utils/api-response";
import { companyScope } from "@/lib/company-scope";

export async function createDepartmentController(
  req: NextRequest
) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);

  const body = await req.json();

  const validation =
    createDepartmentSchema.safeParse(body);

  if (!validation.success) {
    throw new AppError(
      "Validation failed.",
      400
    );
  }

  const department =
    await createDepartmentService({
      ...validation.data,
      companyId: companyScope(user),
      createdBy: user._id.toString(),
    });

  return successResponse(
    "Department created successfully.",
    department,
    201
  );
}
