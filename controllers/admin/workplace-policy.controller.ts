import { NextRequest } from "next/server";
import { requireRole } from "@/lib/auth";
import { UserRole } from "@/constants/role";
import { successResponse } from "@/utils/api-response";
import { AppError } from "@/errors/appError";
import { workplacePolicySchema } from "@/schemas/workplace-policy.schema";
import { getWorkplacePolicyService, updateWorkplacePolicyService } from "@/services/admin/workplace-policy.service";

export async function getWorkplacePolicyController(_req: NextRequest) {
  await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN]);
  return successResponse("Workplace policy fetched successfully.", await getWorkplacePolicyService());
}

export async function updateWorkplacePolicyController(req: NextRequest) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN]);
  const body = await req.json();
  const validation = workplacePolicySchema.safeParse(body);
  if (!validation.success) {
    throw new AppError(validation.error.issues.map((issue: { message: string }) => issue.message).join(" "), 400);
  }
  const policy = await updateWorkplacePolicyService(validation.data, user._id.toString());
  return successResponse("Workplace policy saved successfully.", policy);
}
