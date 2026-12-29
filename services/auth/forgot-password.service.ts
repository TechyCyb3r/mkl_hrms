import User from "@/models/User";
import OTP, { OTPPurpose } from "@/models/OTP";

import { AUTH } from "@/constants/auth";

import { generateOTP, getOtpExpiry } from "@/utils/otp";

import { sendEmail } from "@/lib/nodemailer";
import { forgotPasswordTemplate } from "@/utils/email/forgot-password.template";
import { hashOTP } from "@/utils/otp-security";

interface ForgotPasswordServiceProps {
  email: string;
}

export async function forgotPasswordService({
  email,
}: ForgotPasswordServiceProps) {
  const user = await User.findOne({ email });

  if (!user || !user.isActive || !user.isVerified) return true;

  const existingOTP = await OTP.findOne({
    email,
    purpose: OTPPurpose.FORGOT_PASSWORD,
  });

  if (existingOTP) {
    const nextResendTime =
      existingOTP.createdAt.getTime() +
      AUTH.OTP_RESEND_AFTER * 1000;

    if (Date.now() < nextResendTime) {
      return true;
    }

    await OTP.deleteOne({
      _id: existingOTP._id,
    });
  }

  const otp = generateOTP();

  await OTP.create({
    email,
    otp: await hashOTP(otp),
    purpose: OTPPurpose.FORGOT_PASSWORD,
    expiresAt: getOtpExpiry(),
  });

  await sendEmail({
    to: email,
    subject: "Reset Your Password - HRMS",
    html: forgotPasswordTemplate({
      name: user.firstName,
      otp,
    }),
  });

  return true;
}
