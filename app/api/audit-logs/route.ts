import { NextRequest } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";
import { getAuditLogsController } from "@/controllers/audit/audit.controller";

export async function GET(req: NextRequest) {
  try { await connectDB(); return await getAuditLogsController(req); }
  catch (error) { return handleApiError(error); }
}
