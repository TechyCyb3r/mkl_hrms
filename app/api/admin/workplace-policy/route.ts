import { NextRequest } from "next/server";
import { getWorkplacePolicyController, updateWorkplacePolicyController } from "@/controllers/admin/workplace-policy.controller";
import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

export async function GET(req: NextRequest) {
  try { await connectDB(); return await getWorkplacePolicyController(req); }
  catch (error) { return handleApiError(error); }
}

export async function PUT(req: NextRequest) {
  try { await connectDB(); return await updateWorkplacePolicyController(req); }
  catch (error) { return handleApiError(error); }
}
