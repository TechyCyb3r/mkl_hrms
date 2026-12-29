import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import { testResetPasswordController } from "@/controllers/auth/test-reset-password.controller";

export async function POST(req: NextRequest) {
  try {
    await connectDB();

    return await testResetPasswordController(req);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    await connectDB();

    return await testResetPasswordController(req);
  } catch (error) {
    return handleApiError(error);
  }
}