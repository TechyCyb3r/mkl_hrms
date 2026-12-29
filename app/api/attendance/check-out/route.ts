import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import { checkOutController } from "@/controllers/attendance/check-out.controller";

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    return await checkOutController(req);
  } catch (error) {
    return handleApiError(error);
  }
}