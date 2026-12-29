import { NextRequest } from "next/server";

import { AppError } from "@/errors/appError";

import { forgotPasswordSchema } from "@/schemas/auth.schema";
import { forgotPasswordService } from "@/services/auth/forgot-password.service";

import { successResponse } from "@/utils/api-response";
import { enforceAuthRateLimits } from "@/lib/rate-limit";

export async function forgotPasswordController(
  req: NextRequest
) {
  const body = await req.json();

  const validation = forgotPasswordSchema.safeParse(body);

  if (!validation.success) {
    throw new AppError("Validation failed.", 400);
  }

  await enforceAuthRateLimits(req, "auth-recovery", validation.data.email);

  await forgotPasswordService(validation.data);

  return successResponse(
    "If an active account matches that email, password reset instructions will be sent."
  );
}
