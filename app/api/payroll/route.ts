import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import { getPayrollsController } from "@/controllers/payroll/get-payrolls.controller";
import { generatePayrollController } from "@/controllers/payroll/generate-payroll.controller";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    return await getPayrollsController(req);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    return await generatePayrollController(req);
  } catch (error) {
    return handleApiError(error);
  }
}