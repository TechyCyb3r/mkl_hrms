import { SignJWT, jwtVerify, type JWTPayload } from "jose";

function getSecret() {
  const jwtSecret = process.env.JWT_SECRET?.trim();
  if (!jwtSecret || jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must be configured with at least 32 characters.");
  }
  return new TextEncoder().encode(jwtSecret);
}

export interface JwtPayload extends JWTPayload {
  userId: string;
  email: string;
  role: string;
  tokenVersion: number;
}

/**
 * Generate Access Token
 */
export async function generateAccessToken(payload: JwtPayload) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(getSecret());
}

/**
 * Verify Access Token
 */
export async function verifyAccessToken(token: string) {
  const { payload } = await jwtVerify(token, getSecret());

  return payload as JwtPayload;
}
