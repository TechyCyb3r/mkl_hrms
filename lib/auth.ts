import { cookies } from "next/headers";

import { AUTH } from "@/constants/auth";
import { verifyAccessToken } from "@/lib/jwt";

import User from "@/models/User";
import { AppError } from "@/errors/appError";

/**
 * Get Access Token from Cookies
 */
export async function getAccessToken() {
  const cookieStore = await cookies();

  return cookieStore.get(AUTH.COOKIE.ACCESS_TOKEN)?.value;
}

/**
 * Get Current Logged In User
 */
export async function getCurrentUser() {
  const token = await getAccessToken();

  if (!token) return null;

  try {
    const payload = await verifyAccessToken(token);

    const user = await User.findById(payload.userId).select("-password");

    if (!user || !user.isActive || (payload.tokenVersion ?? 0) !== (user.tokenVersion || 0)) return null;

    return user;
  } catch {
    return null;
  }
}

/**
 * Require Authentication
 */
export async function requireAuth() {
  const user = await getCurrentUser();

  if (!user) {
    throw new AppError("Unauthorized", 401);
  }

  return user;
}

/**
 * Require Specific Role
 */
export async function requireRole(
  roles: string[]
) {
  const user = await requireAuth();

  const allowed = roles.includes(user.role) ||
    (user.role === "USER_EMPLOYEE" && roles.includes("HR"));
  if (!allowed) {
    throw new AppError("Forbidden", 403);
  }

  return user;
}
