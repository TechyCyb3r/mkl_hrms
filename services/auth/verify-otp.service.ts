import User from "@/models/User";
import OTP, { OTPPurpose } from "@/models/OTP";

import { AUTH } from "@/constants/auth";
import { AppError } from "@/errors/appError";
import { verifyOTPHash } from "@/utils/otp-security";

interface VerifyOTPServiceProps {
  email: string;
  otp: string;
}

export async function verifyOTPService({
  email,
  otp,
}: VerifyOTPServiceProps) {
  const otpRecord = await OTP.findOne({
    email,
    purpose: OTPPurpose.EMAIL_VERIFICATION,
  });

  if (!otpRecord) {
    throw new AppError("OTP not found.", 404);
  }

  if (otpRecord.expiresAt < new Date()) {
    await OTP.deleteOne({
      _id: otpRecord._id,
    });

    throw new AppError("OTP has expired.", 400);
  }

  if (otpRecord.attempts >= AUTH.MAX_OTP_ATTEMPTS) {
    await OTP.deleteOne({
      _id: otpRecord._id,
    });

    throw new AppError(
      "Maximum OTP attempts exceeded.",
      429
    );
  }

  if (!(await verifyOTPHash(otp, otpRecord.otp))) {
    otpRecord.attempts += 1;

    await otpRecord.save();

    throw new AppError("Invalid OTP.", 400);
  }

  const user = await User.findOneAndUpdate(
    {
      email,
    },
    {
      isVerified: true,
    },
    {
      new: true,
    }
  ).select("-password");

  await OTP.deleteOne({
    _id: otpRecord._id,
  });

  return user;
}
