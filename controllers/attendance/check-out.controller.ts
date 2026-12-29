import { NextRequest } from "next/server";

import { checkOutService } from "@/services/attendance/check-out.service";

import { successResponse } from "@/utils/api-response";
import { requireAuth } from "@/lib/auth";

export async function checkOutController(req: NextRequest) {
  const user = await requireAuth();

  // Optional body - employeeId is derived from authenticated user in the service
  const body = await req.json().catch(() => ({}));
  const employeeId: string | undefined = body?.employeeId;

  const attendance = await checkOutService(employeeId, user._id.toString(), body?.proof);

  return successResponse("Checked out successfully.", attendance);
}
