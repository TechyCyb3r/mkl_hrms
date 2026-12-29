import { NextRequest } from "next/server";
import { z } from "zod";
import { adminLoginService } from "@/services/auth/admin-login.service";
import { successResponse } from "@/utils/api-response";
import { AppError } from "@/errors/appError";
import { AUTH } from "@/constants/auth";
import { enforceAuthRateLimits } from "@/lib/rate-limit";

const schema = z.object({
  email: z.string().trim().email("Invalid email.").toLowerCase(),
  password: z.string().min(1, "Password is required."),
});

export async function adminLoginController(req: NextRequest) {
  const body = await req.json();
  const validation = schema.safeParse(body);

  if (!validation.success) {
    throw new AppError(validation.error.issues[0]?.message || "Validation failed.", 400);
  }

  await enforceAuthRateLimits(req, "auth-login", validation.data.email);

  const { accessToken, user } = await adminLoginService(validation.data);
  const response = successResponse("Admin login successful.", user);

  response.cookies.set(AUTH.COOKIE.ACCESS_TOKEN, accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60 * 8,
  });

  return response;
}
