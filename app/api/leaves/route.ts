import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import { getLeavesController } from "@/controllers/leave/get-leaves.controller";
import { applyLeaveController } from "@/controllers/leave/apply-leave.controller";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    return await getLeavesController(req);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    return await applyLeaveController(req);
  } catch (error) {
    return handleApiError(error);
  }
}