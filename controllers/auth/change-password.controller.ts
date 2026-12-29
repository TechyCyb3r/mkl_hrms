import { NextRequest } from "next/server";

import { changePasswordSchema } from "@/schemas/auth.schema";
import { changePasswordService } from "@/services/auth/change-password.service";

import { successResponse } from "@/utils/api-response";
import { AppError } from "@/errors/appError";
import { requireAuth } from "@/lib/auth";

export async function changePasswordController(
  req: NextRequest
) {
  const user = await requireAuth();
  const userId = user._id.toString();

  const body = await req.json();

  const validation = changePasswordSchema.safeParse(body);

  if (!validation.success) {
    throw new AppError(validation.error.issues[0]?.message || "Validation failed.", 400);
  }

  await changePasswordService({
    userId,
    currentPassword: validation.data.currentPassword,
    newPassword: validation.data.newPassword,
  });

  return successResponse(
    "Password changed successfully."
  );
}
