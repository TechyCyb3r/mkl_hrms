import bcrypt from "bcryptjs";

export async function hashOTP(otp: string) {
  return bcrypt.hash(otp, 10);
}

export async function verifyOTPHash(otp: string, stored: string) {
  if (stored.startsWith("$2a$") || stored.startsWith("$2b$") || stored.startsWith("$2y$")) {
    return bcrypt.compare(otp, stored);
  }
  // Accept outstanding OTP rows created before OTP hashing was enabled.
  return otp === stored;
}
