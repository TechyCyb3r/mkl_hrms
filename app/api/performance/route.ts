import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import {
  getPerformancesController,
  createPerformanceController,
} from "@/controllers/performance/performance.controller";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    return await getPerformancesController(req);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    return await createPerformanceController(req);
  } catch (error) {
    return handleApiError(error);
  }
}