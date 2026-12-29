import { NextRequest } from "next/server";

import { applyLeaveSchema } from "@/schemas/module.schemas";
import { applyLeaveService } from "@/services/leave/apply-leave.service";

import { successResponse } from "@/utils/api-response";
import { AppError } from "@/errors/appError";
import { requireAuth } from "@/lib/auth";

export async function applyLeaveController(req: NextRequest) {
  const user = await requireAuth();

  const body = await req.json();
  const validation = applyLeaveSchema.safeParse(body);

  if (!validation.success) {
    throw new AppError("Validation failed.", 400);
  }

  const leave = await applyLeaveService({
    ...validation.data,
    userId: user._id.toString(),
    createdBy: user._id.toString(),
  });

  return successResponse("Leave applied successfully.", leave, 201);
}