import { NextRequest } from "next/server";

import { AppError } from "@/errors/appError";

import { resendOTPSchema } from "@/schemas/auth.schema";
import { resendOTPService } from "@/services/auth/resend-otp.service";

import { successResponse } from "@/utils/api-response";
import { enforceAuthRateLimits } from "@/lib/rate-limit";

export async function resendOTPController(
  req: NextRequest
) {
  const body = await req.json();

  const validation = resendOTPSchema.safeParse(body);

  if (!validation.success) {
    throw new AppError("Validation failed.", 400);
  }

  await enforceAuthRateLimits(req, "auth-otp-resend", validation.data.email);

  await resendOTPService(validation.data);

  return successResponse(
    "If the account needs verification, a new code will be sent."
  );
}
