import { sendEmail } from "@/lib/nodemailer";

export async function sendNotificationEmail({
  to,
  title,
  message,
  type,
}: {
  to: string;
  title: string;
  message: string;
  type: string;
}) {
  const subject = `${title} - HRMS Pro`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 28px;">HRMS Pro</h1>
      </div>
      <div style="background: #F8FAFC; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #E5E7EB;">
        <h2 style="color: #111827; margin-top: 0;">${title}</h2>
        <p style="color: #6B7280; line-height: 1.6;">${message}</p>
        <div style="background: white; border: 1px solid #E5E7EB; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 0; color: #6B7280; font-size: 14px;">
            <strong style="color: #2563EB;">Type:</strong> ${type}
          </p>
        </div>
        <p style="color: #6B7280; line-height: 1.6;">Please log in to the HRMS portal to view the full details.</p>
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #E5E7EB; text-align: center; color: #6B7280; font-size: 12px;">
          <p>HRMS Pro - Enterprise HR Management System</p>
        </div>
      </div>
    </div>
  `;

  return sendEmail({ to, subject, html });
}