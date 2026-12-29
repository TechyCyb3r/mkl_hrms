import { z } from "zod";

/**
 * Login Schema
 */
export const loginSchema = z.object({
    email: z
        .string()
        .trim()
        .email("Please enter a valid email address.")
        .toLowerCase(),

    password: z.string().min(1, "Password is required."),

    loginMode: z.enum(["employee", "admin"]).optional().default("employee"),
});

/**
 * Verify OTP Schema
 */
export const verifyOTPSchema = z.object({
    email: z
        .string()
        .trim()
        .email("Please enter a valid email address.")
        .toLowerCase(),

    otp: z
        .string()
        .length(
            Number(process.env.OTP_LENGTH) || 6,
            `OTP must be ${process.env.OTP_LENGTH || 6} digits.`
        ),
});

/**
 * Forgot Password Schema
 */
export const forgotPasswordSchema = z.object({
    email: z
        .string()
        .trim()
        .email("Please enter a valid email address.")
        .toLowerCase(),
});

/**
 * Reset Password Schema
 */
export const resetPasswordSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email("Please enter a valid email address.")
      .toLowerCase(),

    otp: z
      .string()
      .length(
        Number(process.env.OTP_LENGTH) || 6,
        `OTP must be ${process.env.OTP_LENGTH || 6} digits.`
      ),

    password: z
      .string()
      .min(12, "Password must be at least 12 characters.")
      .max(50, "Password cannot exceed 50 characters."),

    confirmPassword: z.string(),
  })
  .refine(
    (data) => data.password === data.confirmPassword,
    {
      message: "Passwords do not match.",
      path: ["confirmPassword"],
    }
  );

export const resendOTPSchema = z.object({
    email: z
        .string()
        .trim()
        .email("Please enter a valid email address.")
        .toLowerCase(),
});

export type ResendOTPInput = z.infer<
    typeof resendOTPSchema
>;

/**
 * Types
 */
/**
 * Change Password Schema
 */
export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Current password is required."),

    newPassword: z
      .string()
      .min(12, "New password must be at least 12 characters.")
      .max(50, "New password cannot exceed 50 characters."),

    confirmPassword: z.string(),
  })
  .refine(
    (data) => data.newPassword === data.confirmPassword,
    {
      message: "Passwords do not match.",
      path: ["confirmPassword"],
    }
  );

/**
 * Update Profile Schema
 */
export const updateProfileSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(2, "First name must be at least 2 characters.")
    .max(50, "First name cannot exceed 50 characters.")
    .optional(),

  lastName: z
    .string()
    .trim()
    .min(2, "Last name must be at least 2 characters.")
    .max(50, "Last name cannot exceed 50 characters.")
    .optional(),

  phone: z.string().trim().optional(),

  address: z.string().trim().optional(),

  emergencyContact: z.string().trim().optional(),

  dateOfBirth: z.string().optional(),

  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
});

/**
 * Types
 */
/**
 * Test-only: Admin-controlled test employee password reset
 * Disabled in production.
 */
export const testResetPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .toLowerCase(),

  newPassword: z
    .string()
    .min(12, "Password must be at least 12 characters.")
    .max(50, "Password cannot exceed 50 characters."),
});

export type TestResetPasswordInput = z.infer<typeof testResetPasswordSchema>;

export type LoginInput = z.infer<typeof loginSchema>;
export type VerifyOTPInput = z.infer<typeof verifyOTPSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
