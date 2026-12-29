import { NextRequest } from "next/server";

import { checkInService } from "@/services/attendance/check-in.service";

import { successResponse } from "@/utils/api-response";
import { requireAuth } from "@/lib/auth";
import { UserRole } from "@/constants/role";
import { AppError } from "@/errors/appError";

export async function checkInController(req: NextRequest) {
  const user = await requireAuth();
  if (user.role === UserRole.SUPER_ADMIN) throw new AppError("Super admins do not submit attendance.", 403);

  // Optional body - employeeId is derived from authenticated user in the service
  const body = await req.json().catch(() => ({}));
  const employeeId: string | undefined = body?.employeeId;

  const attendance = await checkInService(employeeId, user._id.toString(), body?.proof);

  return successResponse("Checked in successfully.", attendance);
}
