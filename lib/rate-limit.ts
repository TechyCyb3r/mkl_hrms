import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import SecurityRateLimit from "@/models/SecurityRateLimit";
import { AppError } from "@/errors/appError";

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function getClientAddress(req: NextRequest) {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = req.headers.get("x-real-ip")?.trim();
  return forwarded || realIp || "unknown";
}

export async function enforceRateLimit(key: string, limit: number, windowMs = 15 * 60 * 1000) {
  const now = new Date();
  const cutoff = new Date(now.getTime() - windowMs);
  const keyHash = digest(key);
  const expiresAt = new Date(now.getTime() + windowMs);

  let record;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const resetRecord = await SecurityRateLimit.findOneAndUpdate(
      {
        key: keyHash,
        $or: [
          { windowStartedAt: { $exists: false } },
          { windowStartedAt: null },
          { windowStartedAt: { $lt: cutoff } },
        ],
      },
      { $set: { count: 1, windowStartedAt: now, expiresAt } },
      { new: true, timestamps: false },
    ).lean();

    if (resetRecord) {
      record = resetRecord;
      break;
    }

    const incrementedRecord = await SecurityRateLimit.findOneAndUpdate(
      { key: keyHash, windowStartedAt: { $gte: cutoff } },
      { $inc: { count: 1 } },
      { new: true, timestamps: false },
    ).lean();

    if (incrementedRecord) {
      record = incrementedRecord;
      break;
    }

    try {
      record = await SecurityRateLimit.findOneAndUpdate(
        { key: keyHash },
        {
          $setOnInsert: { windowStartedAt: now, expiresAt },
          $inc: { count: 1 },
        },
        { new: true, upsert: true, timestamps: false },
      ).lean();
      break;
    } catch (error) {
      const duplicate = typeof error === "object" && error !== null && "code" in error && error.code === 11000;
      if (!duplicate || attempt === 2) throw error;
    }
  }

  if (!record) throw new AppError("Please try again shortly.", 429);
  if (record.count > limit) {
    const retryAfter = Math.max(1, Math.ceil((record.windowStartedAt.getTime() + windowMs - Date.now()) / 1000));
    throw new AppError(`Too many requests. Try again in ${retryAfter} seconds.`, 429);
  }
}

export async function enforceAuthRateLimits(req: NextRequest, action: string, email?: string) {
  const ip = getClientAddress(req);
  await enforceRateLimit(`${action}:ip:${ip}`, 20);
  if (email) await enforceRateLimit(`${action}:email:${email.toLowerCase().trim()}`, 8);
}
