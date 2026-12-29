import { NextRequest } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";
import { runPayrollController } from "@/controllers/payroll/run-payroll.controller";

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    return await runPayrollController(req);
  } catch (error) {
    return handleApiError(error);
  }
}
