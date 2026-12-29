import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import { checkInController } from "@/controllers/attendance/check-in.controller";

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    return await checkInController(req);
  } catch (error) {
    return handleApiError(error);
  }
}