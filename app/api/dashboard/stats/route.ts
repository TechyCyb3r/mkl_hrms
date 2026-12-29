import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import { getDashboardStatsController } from "@/controllers/dashboard/dashboard.controller";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    return await getDashboardStatsController(req);
  } catch (error) {
    return handleApiError(error);
  }
}