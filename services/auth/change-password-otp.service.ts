import User from "@/models/User";
import OTP, { OTPPurpose } from "@/models/OTP";

import { AUTH } from "@/constants/auth";
import { AppError } from "@/errors/appError";

import { generateOTP, getOtpExpiry } from "@/utils/otp";

import { sendEmail } from "@/lib/nodemailer";
import { otpActionTemplate } from "@/utils/email/verification.template";
import { hashOTP } from "@/utils/otp-security";

interface SendChangePasswordOTPServiceProps {
  userId: string;
}

export async function sendChangePasswordOTPService({
  userId,
}: SendChangePasswordOTPServiceProps) {
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError("User not found.", 404);
  }

  const existingOTP = await OTP.findOne({
    email: user.email,
    purpose: OTPPurpose.CHANGE_PASSWORD,
  });

  if (existingOTP) {
    const nextResendTime =
      existingOTP.createdAt.getTime() +
      AUTH.OTP_RESEND_AFTER * 1000;

    if (Date.now() < nextResendTime) {
      const remainingSeconds = Math.ceil(
        (nextResendTime - Date.now()) / 1000
      );

      throw new AppError(
        `Please wait ${remainingSeconds} seconds before requesting another OTP.`,
        429
      );
    }

    await OTP.deleteOne({
      _id: existingOTP._id,
    });
  }

  const otp = generateOTP();

  await OTP.create({
    email: user.email,
    otp: await hashOTP(otp),
    purpose: OTPPurpose.CHANGE_PASSWORD,
    expiresAt: getOtpExpiry(),
  });

  const emailResult = await sendEmail({
    to: user.email,
    subject: "Change Password OTP",
    html: otpActionTemplate(
      "Change Password Request",
      "We received a request to change your password. Use the following OTP to confirm this action:",
      otp
    ),
  });

  return {
    emailSent: emailResult.success,
  };
}
