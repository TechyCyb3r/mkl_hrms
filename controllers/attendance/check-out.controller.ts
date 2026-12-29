import { NextRequest } from "next/server";

import { checkOutService } from "@/services/attendance/check-out.service";

import { successResponse } from "@/utils/api-response";
import { requireAuth } from "@/lib/auth";
import { UserRole } from "@/constants/role";
import { AppError } from "@/errors/appError";

export async function checkOutController(req: NextRequest) {
  const user = await requireAuth();
  if (user.role === UserRole.SUPER_ADMIN) throw new AppError("Super admins do not submit attendance.", 403);

  // Optional body - employeeId is derived from authenticated user in the service
  const body = await req.json().catch(() => ({}));
  const employeeId: string | undefined = body?.employeeId;

  const attendance = await checkOutService(employeeId, user._id.toString(), body?.proof);

  return successResponse("Checked out successfully.", attendance);
}
