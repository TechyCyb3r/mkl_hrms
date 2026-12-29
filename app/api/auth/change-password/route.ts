import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import { changePasswordController } from "@/controllers/auth/change-password.controller";

export async function POST(req: NextRequest) {
  try {
    await connectDB();

    return await changePasswordController(req);
  } catch (error) {
    return handleApiError(error);
  }
}