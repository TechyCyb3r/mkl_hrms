import { NextRequest } from "next/server";

import { AppError } from "@/errors/appError";

import { verifyOTPSchema } from "@/schemas/auth.schema";
import { verifyOTPService } from "@/services/auth/verify-otp.service";

import { successResponse } from "@/utils/api-response";
import { enforceAuthRateLimits } from "@/lib/rate-limit";

export async function verifyOTPController(
  req: NextRequest
) {
  const body = await req.json();

  const validation = verifyOTPSchema.safeParse(body);

  if (!validation.success) {
    throw new AppError("Validation failed.", 400);
  }

  await enforceAuthRateLimits(req, "auth-otp-verify", validation.data.email);

  await verifyOTPService(validation.data);

  return successResponse(
    "Email verified successfully."
  );
}
