import { NextRequest } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";
import { getPerformanceSummaryController } from "@/controllers/performance/performance-summary.controller";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    return await getPerformanceSummaryController(req);
  } catch (error) {
    return handleApiError(error);
  }
}
