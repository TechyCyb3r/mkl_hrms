import { NextRequest } from "next/server";

import { updateProfileSchema } from "@/schemas/auth.schema";
import { updateProfileService } from "@/services/auth/update-profile.service";

import { successResponse } from "@/utils/api-response";
import { AppError } from "@/errors/appError";
import { requireAuth } from "@/lib/auth";

export async function updateProfileController(req: NextRequest) {
  const user = await requireAuth();
  const userId = user._id.toString();

  const body = await req.json();

  const validation = updateProfileSchema.safeParse(body);

  if (!validation.success) {
    throw new AppError(
      validation.error.issues[0]?.message || "Validation failed.",
      400
    );
  }

  const result = await updateProfileService({
    userId,
    ...validation.data,
  });

  return successResponse("Profile updated successfully.", result);
}
