import User from "@/models/User";
import OTP, { OTPPurpose } from "@/models/OTP";

import { AUTH } from "@/constants/auth";
import { AppError } from "@/errors/appError";

import { hashPassword } from "@/utils/hash";
import { verifyOTPHash } from "@/utils/otp-security";

interface ResetPasswordServiceProps {
  email: string;
  otp: string;
  password: string;
  confirmPassword: string;
}

export async function resetPasswordService({
  email,
  otp,
  password,
  confirmPassword,
}: ResetPasswordServiceProps) {
  if (password !== confirmPassword) {
    throw new AppError(
      "Passwords do not match.",
      400
    );
  }

  const user = await User.findOne({ email });

  if (!user || !user.isActive) throw new AppError("Invalid or expired reset request.", 400);

  const otpRecord = await OTP.findOne({
    email,
    purpose: OTPPurpose.FORGOT_PASSWORD,
  });

  if (!otpRecord) {
    throw new AppError("Invalid or expired reset request.", 400);
  }

  if (otpRecord.expiresAt < new Date()) {
    await OTP.deleteOne({
      _id: otpRecord._id,
    });

    throw new AppError("Invalid or expired reset request.", 400);
  }

  if (
    otpRecord.attempts >=
    AUTH.MAX_OTP_ATTEMPTS
  ) {
    await OTP.deleteOne({
      _id: otpRecord._id,
    });

    throw new AppError("Invalid or expired reset request.", 400);
  }

  if (!(await verifyOTPHash(otp, otpRecord.otp))) {
    otpRecord.attempts += 1;

    await otpRecord.save();

    throw new AppError("Invalid or expired reset request.", 400);
  }

  user.password = await hashPassword(password);
  user.tokenVersion = (user.tokenVersion || 0) + 1;

  await user.save();

  await OTP.deleteOne({
    _id: otpRecord._id,
  });

  return true;
}
