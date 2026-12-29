import { NextRequest } from "next/server";

import { AppError } from "@/errors/appError";

import { resetPasswordSchema } from "@/schemas/auth.schema";
import { resetPasswordService } from "@/services/auth/reset-password.service";

import { successResponse } from "@/utils/api-response";
import { enforceAuthRateLimits } from "@/lib/rate-limit";

export async function resetPasswordController(
  req: NextRequest
) {
  const body = await req.json();

  const validation = resetPasswordSchema.safeParse(body);

  if (!validation.success) {
    throw new AppError("Validation failed.", 400);
  }

  await enforceAuthRateLimits(req, "auth-password-reset", validation.data.email);

  await resetPasswordService(validation.data);

  return successResponse(
    "Password reset successfully."
  );
}
