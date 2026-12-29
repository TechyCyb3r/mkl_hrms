import User from "@/models/User";
import OTP, { OTPPurpose } from "@/models/OTP";

import { AppError } from "@/errors/appError";

import { comparePassword, hashPassword } from "@/utils/hash";
import { verifyOTPHash } from "@/utils/otp-security";

interface VerifyChangePasswordOTPServiceProps {
  userId: string;
  otp: string;
  newPassword: string;
}

export async function verifyChangePasswordOTPService({
  userId,
  otp,
  newPassword,
}: VerifyChangePasswordOTPServiceProps) {
  const user = await User.findById(userId).select("+password");

  if (!user) {
    throw new AppError("User not found.", 404);
  }

  const otpDoc = await OTP.findOne({
    email: user.email,
    purpose: OTPPurpose.CHANGE_PASSWORD,
  });

  if (!otpDoc) {
    throw new AppError(
      "No OTP found. Please request a new OTP.",
      400
    );
  }

  if (otpDoc.expiresAt.getTime() < Date.now()) {
    await OTP.deleteOne({ _id: otpDoc._id });
    throw new AppError(
      "OTP has expired. Please request a new OTP.",
      400
    );
  }

  if (otpDoc.attempts >= 5) {
    await OTP.deleteOne({ _id: otpDoc._id });
    throw new AppError(
      "Too many attempts. Please request a new OTP.",
      400
    );
  }

  if (!(await verifyOTPHash(otp, otpDoc.otp))) {
    otpDoc.attempts += 1;
    await otpDoc.save();
    throw new AppError("Invalid OTP.", 400);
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

  await OTP.deleteOne({ _id: otpDoc._id });

  return true;
}
