import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import { getUnreadCountController } from "@/controllers/notification/notification.controller";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    return await getUnreadCountController(req);
  } catch (error) {
    return handleApiError(error);
  }
}