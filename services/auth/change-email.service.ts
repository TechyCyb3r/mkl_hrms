import User from "@/models/User";
import OTP, { OTPPurpose } from "@/models/OTP";

import { AUTH } from "@/constants/auth";
import { AppError } from "@/errors/appError";

import { generateOTP, getOtpExpiry } from "@/utils/otp";

import { sendEmail } from "@/lib/nodemailer";
import { otpActionTemplate } from "@/utils/email/verification.template";
import { hashOTP, verifyOTPHash } from "@/utils/otp-security";

// ---------- Send OTP to OLD email ----------
interface SendOldEmailOTPServiceProps {
  userId: string;
}

export async function sendOldEmailOTPService({
  userId,
}: SendOldEmailOTPServiceProps) {
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError("User not found.", 404);
  }

  const existingOTP = await OTP.findOne({
    email: user.email,
    purpose: OTPPurpose.CHANGE_EMAIL_OLD,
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

    await OTP.deleteOne({ _id: existingOTP._id });
  }

  const otp = generateOTP();

  await OTP.create({
    email: user.email,
    otp: await hashOTP(otp),
    purpose: OTPPurpose.CHANGE_EMAIL_OLD,
    expiresAt: getOtpExpiry(),
  });

  const emailResult = await sendEmail({
    to: user.email,
    subject: "Verify Current Email - Change Email",
    html: otpActionTemplate(
      "Verify Current Email",
      "You requested to change your email address. Use the following OTP to verify your current email:",
      otp
    ),
  });

  return {
    emailSent: emailResult.success,
  };
}

// ---------- Verify OTP sent to OLD email ----------
interface VerifyOldEmailOTPServiceProps {
  userId: string;
  otp: string;
}

export async function verifyOldEmailOTPService({
  userId,
  otp,
}: VerifyOldEmailOTPServiceProps) {
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError("User not found.", 404);
  }

  const otpDoc = await OTP.findOne({
    email: user.email,
    purpose: OTPPurpose.CHANGE_EMAIL_OLD,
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

  return true;
}

// ---------- Send OTP to NEW email ----------
interface SendNewEmailOTPServiceProps {
  userId: string;
  newEmail: string;
}

export async function sendNewEmailOTPService({
  userId,
  newEmail,
}: SendNewEmailOTPServiceProps) {
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError("User not found.", 404);
  }

  const normalizedNewEmail = newEmail.toLowerCase().trim();

  if (normalizedNewEmail === user.email) {
    throw new AppError(
      "New email must be different from current email.",
      400
    );
  }

  const existingUser = await User.findOne({ email: normalizedNewEmail });

  if (existingUser) {
    throw new AppError(
      "An account with this email already exists.",
      409
    );
  }

  const existingOTP = await OTP.findOne({
    email: normalizedNewEmail,
    purpose: OTPPurpose.CHANGE_EMAIL_NEW,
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

    await OTP.deleteOne({ _id: existingOTP._id });
  }

  const otp = generateOTP();

  await OTP.create({
    email: normalizedNewEmail,
    otp: await hashOTP(otp),
    purpose: OTPPurpose.CHANGE_EMAIL_NEW,
    expiresAt: getOtpExpiry(),
  });

  const emailResult = await sendEmail({
    to: normalizedNewEmail,
    subject: "Verify New Email - Change Email",
    html: otpActionTemplate(
      "Verify New Email",
      "Use the following OTP to verify your new email address:",
      otp
    ),
  });

  return {
    emailSent: emailResult.success,
  };
}

// ---------- Verify OTP sent to NEW email and update ----------
interface VerifyNewEmailOTPServiceProps {
  userId: string;
  newEmail: string;
  otp: string;
}

export async function verifyNewEmailOTPService({
  userId,
  newEmail,
  otp,
}: VerifyNewEmailOTPServiceProps) {
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError("User not found.", 404);
  }

  const normalizedNewEmail = newEmail.toLowerCase().trim();

  const otpDoc = await OTP.findOne({
    email: normalizedNewEmail,
    purpose: OTPPurpose.CHANGE_EMAIL_NEW,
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

  // Store old email for cleanup AFTER changing
  const oldEmail = user.email;

  user.email = normalizedNewEmail;
  user.isVerified = true;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  await OTP.deleteMany({
    $or: [
      { purpose: OTPPurpose.CHANGE_EMAIL_OLD, email: oldEmail },
      { purpose: OTPPurpose.CHANGE_EMAIL_NEW, email: normalizedNewEmail },
    ],
  });

  return true;
}
