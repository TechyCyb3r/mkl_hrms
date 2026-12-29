import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import { getAttendanceController } from "@/controllers/attendance/get-attendance.controller";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    return await getAttendanceController(req);
  } catch (error) {
    return handleApiError(error);
  }
}