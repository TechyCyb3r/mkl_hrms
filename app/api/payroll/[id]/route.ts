import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import { getPayrollController } from "@/controllers/payroll/get-payroll.controller";
import { addPayrollEarningController } from "@/controllers/payroll/add-payroll-earning.controller";

interface Props {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, props: Props) {
  try {
    await connectDB();
    return await getPayrollController(req, props);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest, props: Props) {
  try {
    await connectDB();
    return await addPayrollEarningController(req, props);
  } catch (error) {
    return handleApiError(error);
  }
}
