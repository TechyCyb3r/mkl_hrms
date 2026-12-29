import nodemailer from "nodemailer";

// Get email configuration from environment variables
const getEmailConfig = () => {
  const smtpHost = process.env.SMTP_HOST || "smtp.gmail.com";
  const smtpPort = parseInt(process.env.SMTP_PORT || "587");
  const smtpSecure = process.env.SMTP_SECURE === "true";
  const smtpUser = process.env.SMTP_EMAIL;
  const smtpPass = process.env.SMTP_PASSWORD;
  const smtpFrom = process.env.SMTP_FROM || `HRMS Pro <${process.env.SMTP_EMAIL || "noreply@hrmspro.com"}>`;

  if (!smtpUser || !smtpPass) {
    console.warn("Email credentials not configured. Email sending will be disabled.");
    return null;
  }

  return {
    host: smtpHost,
    port: smtpPort,
    secure: smtpSecure,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
    from: smtpFrom,
  };
};

// Create transporter
const createTransporter = () => {
  const config = getEmailConfig();
  if (!config) return null;

  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.auth.user,
      pass: config.auth.pass,
    },
  });
};

// Send email function
export async function sendEmail({
  to,
  subject,
  html,
  text,
}: {
  to: string;
  subject: string;
  html?: string;
  text?: string;
}) {
  const config = getEmailConfig();
  const transporter = createTransporter();

  if (!transporter || !config) {
    console.log("Email sending disabled - credentials not configured");
    console.log(`Would send email to: ${to}, Subject: ${subject}`);
    return { success: true, message: "Email logging enabled (no SMTP configured)" };
  }

  try {
    const info = await transporter.sendMail({
      from: config.from,
      to,
      subject,
      text,
      html,
    });

    console.log("Email sent:", info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown email provider error";

    if (process.env.NODE_ENV !== "production") {
      console.warn(`Email sending skipped in development: ${message}`);
      return {
        success: false,
        message,
      };
    }

    console.error("Error sending email:", error);
    throw new Error("Failed to send email");
  }
}

// Send OTP email
export async function sendOTPEmail(email: string, otp: string) {
  const subject = "Verify Your Email - HRMS Pro";
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 28px;">HRMS Pro</h1>
      </div>
      <div style="background: #F8FAFC; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #E5E7EB;">
        <h2 style="color: #111827; margin-top: 0;">Verify Your Email Address</h2>
        <p style="color: #6B7280; line-height: 1.6;">Thank you for registering with HRMS Pro. Please use the following OTP to verify your email address:</p>
        <div style="background: white; border: 2px dashed #2563EB; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0;">
          <p style="font-size: 32px; font-weight: bold; color: #2563EB; letter-spacing: 8px; margin: 0;">${otp}</p>
        </div>
        <p style="color: #6B7280; line-height: 1.6;">This OTP will expire in 10 minutes. If you didn't request this, please ignore this email.</p>
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #E5E7EB; text-align: center; color: #6B7280; font-size: 12px;">
          <p> HRMS Pro - Enterprise HR Management System</p>
        </div>
      </div>
    </div>
  `;

  return sendEmail({ to: email, subject, html });
}

// Send password reset email
export async function sendPasswordResetEmail(email: string, resetToken: string) {
  const appUrl = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const resetUrl = `${appUrl}/reset-password?token=${resetToken}`;
  
  const subject = "Reset Your Password - HRMS Pro";
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 28px;">HRMS Pro</h1>
      </div>
      <div style="background: #F8FAFC; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #E5E7EB;">
        <h2 style="color: #111827; margin-top: 0;">Reset Your Password</h2>
        <p style="color: #6B7280; line-height: 1.6;">You requested to reset your password. Click the button below to set a new password:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetUrl}" style="background: #2563EB; color: white; padding: 12px 30px; border-radius: 6px; text-decoration: none; font-weight: bold; display: inline-block;">Reset Password</a>
        </div>
        <p style="color: #6B7280; line-height: 1.6;">Or copy and paste this link into your browser:</p>
        <p style="color: #2563EB; word-break: break-all; background: white; padding: 10px; border-radius: 4px; font-size: 14px;">${resetUrl}</p>
        <p style="color: #6B7280; line-height: 1.6; margin-top: 20px;">This link will expire in 1 hour. If you didn't request this, please ignore this email.</p>
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #E5E7EB; text-align: center; color: #6B7280; font-size: 12px;">
          <p> HRMS Pro - Enterprise HR Management System</p>
        </div>
      </div>
    </div>
  `;

  return sendEmail({ to: email, subject, html });
}
