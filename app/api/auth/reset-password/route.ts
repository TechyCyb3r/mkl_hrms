import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import { resetPasswordController } from "@/controllers/auth/reset-password.controller";

export async function POST(
  req: NextRequest
) {
  try {
    await connectDB();

    return await resetPasswordController(req);
  } catch (error) {
    return handleApiError(error);
  }
}