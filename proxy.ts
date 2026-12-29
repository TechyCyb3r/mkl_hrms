import { NextRequest, NextResponse } from "next/server";

import { AUTH } from "@/constants/auth";
import { verifyAccessToken } from "@/lib/jwt";

const PUBLIC_ROUTES = [
  "/",
  "/login",
  "/verify-otp",
  "/forgot-password",
  "/reset-password",
  "/change-password",
];

const PUBLIC_API_ROUTES = [
  "/api/auth/login",
  "/api/auth/admin-login",
  "/api/auth/verify-otp",
  "/api/auth/resend-otp",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
  "/api/auth/change-password",
  "/api/auth/me",
  "/api/cron/payroll",
];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (PUBLIC_ROUTES.includes(pathname) || PUBLIC_API_ROUTES.includes(pathname)) {
    return NextResponse.next();
  }

  const token = req.cookies.get(AUTH.COOKIE.ACCESS_TOKEN)?.value;

  if (!token) {
    if (pathname.startsWith("/api")) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/login", req.url));
  }

  try {
    await verifyAccessToken(token);
    return NextResponse.next();
  } catch {
    const response = pathname.startsWith("/api")
      ? NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 })
      : NextResponse.redirect(new URL("/login", req.url));
    response.cookies.delete(AUTH.COOKIE.ACCESS_TOKEN);
    return response;
  }
}

export const config = {
  matcher: ["/dashboard/:path*", "/api/:path*"],
};
