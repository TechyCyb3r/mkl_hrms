import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import { meController } from "@/controllers/auth/me.controller";
import { updateProfileController } from "@/controllers/auth/update-profile.controller";

export async function GET(req: NextRequest) {
  try {
    await connectDB();

    return await meController(req);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    await connectDB();

    return await updateProfileController(req);
  } catch (error) {
    return handleApiError(error);
  }
}