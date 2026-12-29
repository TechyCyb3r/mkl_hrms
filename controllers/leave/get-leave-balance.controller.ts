import { NextRequest } from "next/server";

import { getLeaveBalanceService } from "@/services/leave/get-leave-balance.service";
import { successResponse } from "@/utils/api-response";
import { requireAuth } from "@/lib/auth";

export async function getLeaveBalanceController(req: NextRequest) {
  const user = await requireAuth();

  const { searchParams } = new URL(req.url);
  const year = Number(searchParams.get("year")) || undefined;

  const balance = await getLeaveBalanceService(
    user._id.toString(),
    year
  );

  return successResponse("Leave balance fetched successfully.", balance);
}