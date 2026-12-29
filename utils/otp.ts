import crypto from "crypto";

// Get OTP length from environment or default to 6
const OTP_LENGTH = parseInt(process.env.OTP_LENGTH || "6");

// Generate OTP with configured length
export function generateOTP(): string {
  const min = Math.pow(10, OTP_LENGTH - 1);
  const max = Math.pow(10, OTP_LENGTH) - 1;
  return crypto.randomInt(min, max).toString();
}

// Generate reset token
export function generateResetToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

// Get OTP expiry date (10 minutes from now)
export function getOtpExpiry(): Date {
  const expiry = new Date();
  expiry.setMinutes(expiry.getMinutes() + 10);
  return expiry;
}

// Verify OTP format (for additional validation if needed)
export function verifyOTPFormat(otp: string): boolean {
  return /^\d{6}$/.test(otp);
}