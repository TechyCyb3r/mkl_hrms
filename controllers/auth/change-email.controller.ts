import { NextRequest } from "next/server";

import { AppError } from "@/errors/appError";
import { requireAuth } from "@/lib/auth";

import {
  sendOldEmailOTPService,
  verifyOldEmailOTPService,
  sendNewEmailOTPService,
  verifyNewEmailOTPService,
} from "@/services/auth/change-email.service";

import { successResponse } from "@/utils/api-response";

async function getUserId(req: NextRequest): Promise<string> {
  void req;
  const user = await requireAuth();
  return user._id.toString();
}

export async function sendOldEmailOTPController(
  req: NextRequest
) {
  const userId = await getUserId(req);

  const result = await sendOldEmailOTPService({ userId });

  return successResponse("OTP sent to your current email.", result);
}

export async function verifyOldEmailOTPController(
  req: NextRequest
) {
  const userId = await getUserId(req);

  const body = await req.json();

  const { otp } = body;

  if (!otp) {
    throw new AppError("OTP is required.", 400);
  }

  await verifyOldEmailOTPService({
    userId,
    otp: String(otp),
  });

  return successResponse("Current email verified.");
}

export async function sendNewEmailOTPController(
  req: NextRequest
) {
  const userId = await getUserId(req);

  const body = await req.json();

  const { newEmail } = body;

  if (!newEmail || typeof newEmail !== "string") {
    throw new AppError("New email is required.", 400);
  }

  const result = await sendNewEmailOTPService({
    userId,
    newEmail,
  });

  return successResponse("OTP sent to your new email.", result);
}

export async function verifyNewEmailOTPController(
  req: NextRequest
) {
  const userId = await getUserId(req);

  const body = await req.json();

  const { newEmail, otp } = body;

  if (!newEmail || !otp) {
    throw new AppError("New email and OTP are required.", 400);
  }

  await verifyNewEmailOTPService({
    userId,
    newEmail,
    otp: String(otp),
  });

  return successResponse("Email changed successfully.");
}
