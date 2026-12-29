import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import { getLeaveBalanceController } from "@/controllers/leave/get-leave-balance.controller";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    return await getLeaveBalanceController(req);
  } catch (error) {
    return handleApiError(error);
  }
}