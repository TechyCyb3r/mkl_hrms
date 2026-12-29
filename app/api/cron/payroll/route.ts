import { NextRequest } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";
import { successResponse, errorResponse } from "@/utils/api-response";
import { runMonthlyPayrollService } from "@/services/payroll/run-monthly-payroll.service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return errorResponse("Payroll cron is not configured.", 503);
  if (req.headers.get("authorization") !== `Bearer ${secret}`) {
    return errorResponse("Unauthorized.", 401);
  }

  try {
    await connectDB();
    const now = new Date();
    const previousMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
    const result = await runMonthlyPayrollService(previousMonth);
    return successResponse("Monthly payroll run completed.", result);
  } catch (error) {
    return handleApiError(error);
  }
}
