import { AUTH } from "@/constants/auth";

import { successResponse } from "@/utils/api-response";

export async function logoutController() {
  const response = successResponse(
    "Logout successful."
  );

  response.cookies.set(
    AUTH.COOKIE.ACCESS_TOKEN,
    "",
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 0,
    }
  );

  response.cookies.set(
    AUTH.COOKIE.REFRESH_TOKEN,
    "",
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 0,
    }
  );

  return response;
}