import { NextRequest } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";
import {
  sendChangePasswordOTPController,
  verifyChangePasswordOTPController,
} from "@/controllers/auth/change-password-otp.controller";

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    return await sendChangePasswordOTPController(req);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    await connectDB();
    return await verifyChangePasswordOTPController(req);
  } catch (error) {
    return handleApiError(error);
  }
}