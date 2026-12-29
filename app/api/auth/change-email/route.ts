import { NextRequest } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";
import {
  sendOldEmailOTPController,
  verifyOldEmailOTPController,
  sendNewEmailOTPController,
  verifyNewEmailOTPController,
} from "@/controllers/auth/change-email.controller";

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const type = body?.type;
    if (type === "new") {
      return await sendNewEmailOTPController(req);
    }
    return await sendOldEmailOTPController(req);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const type = body?.type;
    if (type === "new") {
      return await verifyNewEmailOTPController(req);
    }
    return await verifyOldEmailOTPController(req);
  } catch (error) {
    return handleApiError(error);
  }
}