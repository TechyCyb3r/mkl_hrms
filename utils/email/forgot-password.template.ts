interface ForgotPasswordTemplateProps {
  name: string;
  otp: string;
}

export function forgotPasswordTemplate({
  name,
  otp,
}: ForgotPasswordTemplateProps): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Reset Password</title>
</head>

<body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,sans-serif;">

<table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 0;">
<tr>
<td align="center">

<table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.08);">

<tr>
<td style="background:#dc2626;padding:25px;text-align:center;">
<h1 style="margin:0;color:#ffffff;">HRMS</h1>
</td>
</tr>

<tr>
<td style="padding:40px;">

<h2 style="margin-top:0;color:#111827;">
Hello ${name},
</h2>

<p style="font-size:16px;color:#4b5563;line-height:1.7;">
We received a request to reset your account password.
Use the OTP below to continue.
</p>

<div
style="
margin:35px 0;
background:#fef2f2;
border:2px dashed #dc2626;
padding:20px;
text-align:center;
border-radius:10px;
">

<span
style="
font-size:34px;
font-weight:bold;
letter-spacing:12px;
color:#dc2626;
">
${otp}
</span>

</div>

<p style="color:#6b7280;">
This OTP will expire in <strong>30 seconds</strong>.
</p>

<p style="color:#dc2626;font-weight:bold;">
If you didn't request a password reset,
please ignore this email immediately.
</p>

<p style="margin-top:40px;color:#6b7280;">
Regards,
<br />
<strong>HRMS Team</strong>
</p>

</td>
</tr>

<tr>
<td
style="
padding:20px;
text-align:center;
background:#f9fafb;
font-size:12px;
color:#9ca3af;
">

© ${new Date().getFullYear()} HRMS. All rights reserved.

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