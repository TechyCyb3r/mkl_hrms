import { NextRequest } from "next/server";

import { AppError } from "@/errors/appError";
import { requireAuth } from "@/lib/auth";
import { enforceAuthRateLimits } from "@/lib/rate-limit";

import { sendChangePasswordOTPService } from "@/services/auth/change-password-otp.service";
import { verifyChangePasswordOTPService } from "@/services/auth/verify-change-password-otp.service";

import { successResponse } from "@/utils/api-response";

async function getUserId(req: NextRequest): Promise<string> {
  const user = await requireAuth();
  await enforceAuthRateLimits(req, `auth-password-change:${user._id.toString()}`);
  return user._id.toString();
}

export async function sendChangePasswordOTPController(
  req: NextRequest
) {
  const userId = await getUserId(req);

  const result = await sendChangePasswordOTPService({ userId });

  return successResponse("OTP sent to your email.", result);
}

export async function verifyChangePasswordOTPController(
  req: NextRequest
) {
  const userId = await getUserId(req);

  const body = await req.json();

  const { otp, newPassword } = body;

  if (!otp || !newPassword) {
    throw new AppError("OTP and new password are required.", 400);
  }

  if (typeof newPassword !== "string" || newPassword.length < 12) {
    throw new AppError(
      "Password must be at least 12 characters.",
      400
    );
  }

  await verifyChangePasswordOTPService({
    userId,
    otp: String(otp),
    newPassword,
  });

  return successResponse("Password changed successfully.");
}
