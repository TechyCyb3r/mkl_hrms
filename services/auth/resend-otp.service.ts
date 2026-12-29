import User from "@/models/User";
import OTP, { OTPPurpose } from "@/models/OTP";

import { AUTH } from "@/constants/auth";

import { generateOTP, getOtpExpiry } from "@/utils/otp";

import { sendEmail } from "@/lib/nodemailer";
import { verificationTemplate } from "@/utils/email/verification.template";
import { hashOTP } from "@/utils/otp-security";

interface ResendOTPServiceProps {
  email: string;
}

export async function resendOTPService({
  email,
}: ResendOTPServiceProps) {
  const user = await User.findOne({ email });

  if (!user || !user.isActive || user.isVerified) return { emailSent: false };

  const existingOTP = await OTP.findOne({
    email,
    purpose: OTPPurpose.EMAIL_VERIFICATION,
  });

  if (existingOTP) {
    const nextResendTime =
      existingOTP.createdAt.getTime() +
      AUTH.OTP_RESEND_AFTER * 1000;

    if (Date.now() < nextResendTime) {
      return { emailSent: false };
    }

    await OTP.deleteOne({
      _id: existingOTP._id,
    });
  }

  const otp = generateOTP();

  await OTP.create({
    email,
    otp: await hashOTP(otp),
    purpose: OTPPurpose.EMAIL_VERIFICATION,
    expiresAt: getOtpExpiry(),
  });

  const emailResult = await sendEmail({
    to: email,
    subject: "Verify Your Email",
    html: verificationTemplate(otp),
  });

  return {
    emailSent: emailResult.success,
  };
}
