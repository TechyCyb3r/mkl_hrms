import { NextRequest } from "next/server";

import { loginSchema } from "@/schemas/auth.schema";
import { loginService } from "@/services/auth/login.service";
import { adminLoginService } from "@/services/auth/admin-login.service";

import { successResponse } from "@/utils/api-response";
import { AppError } from "@/errors/appError";

import { AUTH } from "@/constants/auth";
import { enforceAuthRateLimits } from "@/lib/rate-limit";

export async function loginController(req: NextRequest) {
  const body = await req.json();

  const validation = loginSchema.safeParse(body);

  if (!validation.success) {
    throw new AppError(
      validation.error.issues[0]?.message || "Validation failed.",
      400
    );
  }

  const { email, password, loginMode } = validation.data;
  await enforceAuthRateLimits(req, "auth-login", email);

  const { accessToken, user } =
    loginMode === "admin"
      ? await adminLoginService({ email, password })
      : await loginService({ email, password });

  const response = successResponse("Login successful.", user);

  response.cookies.set(AUTH.COOKIE.ACCESS_TOKEN, accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60 * 8,
  });

  return response;
}
