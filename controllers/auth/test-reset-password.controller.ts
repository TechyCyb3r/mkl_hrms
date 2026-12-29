import { NextRequest } from "next/server";

import { testResetPasswordSchema } from "@/schemas/auth.schema";
import { testResetPasswordService } from "@/services/auth/test-reset-password.service";

import { successResponse } from "@/utils/api-response";
import { AppError } from "@/errors/appError";
import { requireRole } from "@/lib/auth";
import { UserRole } from "@/constants/role";

export async function testResetPasswordController(req: NextRequest) {
  // Test-only endpoint: disabled in production
  if (process.env.NODE_ENV === "production") {
    throw new AppError("Test authentication endpoint disabled in production.", 403);
  }

  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);

  const body = await req.json();

  const validation = testResetPasswordSchema.safeParse(body);

  if (!validation.success) {
    throw new AppError(
      validation.error.issues[0]?.message || "Validation failed.",
      400
    );
  }

  const { email, newPassword } = validation.data;

  const result = await testResetPasswordService({
    email,
    newPassword,
    actorId: user._id.toString(),
  });

  return successResponse("Test employee password reset successfully.", result);
}