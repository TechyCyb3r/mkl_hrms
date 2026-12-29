import User from "@/models/User";

import { AppError } from "@/errors/appError";

import { comparePassword, hashPassword } from "@/utils/hash";

interface ChangePasswordServiceProps {
  userId: string;
  currentPassword: string;
  newPassword: string;
}

export async function changePasswordService({
  userId,
  currentPassword,
  newPassword,
}: ChangePasswordServiceProps) {
  const user = await User.findById(userId).select("+password");

  if (!user) {
    throw new AppError("User not found.", 404);
  }

  const isCurrentPasswordValid = await comparePassword(
    currentPassword,
    user.password
  );

  if (!isCurrentPasswordValid) {
    throw new AppError(
      "Current password is incorrect.",
      400
    );
  }

  const isSamePassword = await comparePassword(
    newPassword,
    user.password
  );

  if (isSamePassword) {
    throw new AppError(
      "New password must be different from current password.",
      400
    );
  }

  user.password = await hashPassword(newPassword);
  user.isFirstLogin = false;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  return true;
}
