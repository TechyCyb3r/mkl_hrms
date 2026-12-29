import User from "@/models/User";
import { hashPassword } from "@/utils/hash";
import { AppError } from "@/errors/appError";
import { writeAuditLog } from "@/services/audit/audit.service";

interface TestResetPasswordServiceProps {
  email: string;
  newPassword: string;
  actorId: string;
}

export async function testResetPasswordService({
  email,
  newPassword,
  actorId,
}: TestResetPasswordServiceProps) {
  // Test-only: only test domain emails allowed
  if (!email.endsWith("@test.worksphere.com")) {
    throw new AppError("This endpoint is for test employees only.", 403);
  }

  const user = await User.findOne({ email });

  if (!user) {
    throw new AppError("Test employee not found.", 404);
  }

  if (user.role !== "EMPLOYEE") {
    throw new AppError("Only employee accounts can be reset via this endpoint.", 403);
  }

  const hashedPassword = await hashPassword(newPassword);

  await User.findOneAndUpdate(
    { email },
    {
      password: hashedPassword,
      isFirstLogin: false,
      updatedBy: actorId,
    },
    { new: true }
  ).select("-password");

  await writeAuditLog({
    companyId: (user.companyId as any)?.toString(),
    actorId,
    action: "UPDATE",
    entityType: "USER",
    entityId: user._id.toString(),
    summary: `Test password reset for ${email}.`,
    after: { email, isFirstLogin: false },
  });

  return {
    email,
    message: "Password reset successfully. Please log in with the new password.",
  };
}