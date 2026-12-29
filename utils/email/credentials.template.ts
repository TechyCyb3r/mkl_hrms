interface CredentialsEmailTemplateProps {
  name: string;
  employeeId: string;
  email: string;
  password: string;
  accountType?: "EMPLOYEE" | "ADMIN";
}

export function credentialsEmailTemplate({
  name,
  employeeId,
  email,
  password,
  accountType = "EMPLOYEE",
}: CredentialsEmailTemplateProps): string {
  const accountLabel = accountType === "ADMIN" ? "admin" : "employee";
  const appUrl = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");
  const loginUrl = `${appUrl}/login${accountType === "ADMIN" ? "?mode=admin" : ""}`;
  return `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Your HRMS Account Credentials</title>
</head>

<body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,sans-serif;">

<table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 0;">
<tr>
<td align="center">

<table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.08);">

<tr>
<td style="background:linear-gradient(135deg,#2563EB 0%,#1D4ED8 100%);padding:25px;text-align:center;">
<h1 style="margin:0;color:#fff;font-size:24px;">HRMS Pro</h1>
</td>
</tr>

<tr>
<td style="padding:40px;">

<h2 style="margin-top:0;color:#111827;">
Welcome, ${name}!
</h2>

<p style="font-size:16px;color:#4b5563;line-height:1.7;">
Your ${accountLabel} account has been created. Here are your login credentials:
</p>

<div style="margin:30px 0;background:#f8fafc;border:1px solid #e5e7eb;border-radius:10px;padding:24px;">

${accountType === "EMPLOYEE" ? `<div style="margin-bottom:15px;">
<p style="margin:0;color:#6b7280;font-size:13px;">Employee ID</p>
<p style="margin:4px 0 0;color:#111827;font-size:18px;font-weight:bold;">${employeeId}</p>
</div>` : ""}

<div style="margin-bottom:15px;">
<p style="margin:0;color:#6b7280;font-size:13px;">Email</p>
<p style="margin:4px 0 0;color:#111827;font-size:18px;font-weight:bold;">${email}</p>
</div>

<div style="margin-bottom:15px;">
<p style="margin:0;color:#6b7280;font-size:13px;">Temporary Password</p>
<p style="margin:4px 0 0;color:#2563eb;font-size:18px;font-weight:bold;letter-spacing:2px;">${password}</p>
</div>

</div>

<div style="background:#fef3c7;border:1px solid #f59e0b;border-radius:8px;padding:14px;margin:20px 0;">
<p style="margin:0;color:#92400e;font-size:14px;line-height:1.6;">
<strong>Important:</strong> You will be required to change this temporary password on your first login.
</p>
</div>

<p style="color:#6b7280;line-height:1.7;">
Login at <strong><a href="${loginUrl}" style="color:#2563eb;">${loginUrl}</a></strong> with your email and temporary password.${accountType === "ADMIN" ? " Select Admin login if the login page does not select it automatically." : ""}
</p>

<p style="margin-top:40px;color:#6b7280;">
Regards,
<br />
<strong>HRMS Team</strong>
</p>

</td>
</tr>

<tr>
<td style="padding:20px;text-align:center;background:#f9fafb;font-size:12px;color:#9ca3af;">
© ${new Date().getFullYear()} HRMS Pro. All rights reserved.
</td>
</tr>

</table>

</td>
</tr>
</table>

</body>
</html>
`;
}
