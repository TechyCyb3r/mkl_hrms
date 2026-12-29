import { NextRequest } from "next/server";

import { checkInService } from "@/services/attendance/check-in.service";

import { successResponse } from "@/utils/api-response";
import { requireAuth } from "@/lib/auth";

export async function checkInController(req: NextRequest) {
  const user = await requireAuth();

  // Optional body - employeeId is derived from authenticated user in the service
  const body = await req.json().catch(() => ({}));
  const employeeId: string | undefined = body?.employeeId;

  const attendance = await checkInService(employeeId, user._id.toString(), body?.proof);

  return successResponse("Checked in successfully.", attendance);
}
