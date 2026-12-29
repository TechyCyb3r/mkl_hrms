import { NextRequest } from "next/server";

import { createEmployeeSchema } from "@/schemas/employee.schema";
import { createEmployeeService } from "@/services/employee/create-employee.service";

import { successResponse } from "@/utils/api-response";
import { AppError } from "@/errors/appError";
import { requireRole } from "@/lib/auth";
import { UserRole } from "@/constants/role";

export async function createEmployeeController(req: NextRequest) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);

  const body = await req.json();
  const validation = createEmployeeSchema.safeParse(body);

  if (!validation.success) {
    throw new AppError("Validation failed.", 400);
  }

  const result = await createEmployeeService({
    ...validation.data,
    createdBy: user._id.toString(),
  });

  return successResponse("Employee created successfully.", result, 201);
}
