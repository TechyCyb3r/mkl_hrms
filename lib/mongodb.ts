import mongoose from "mongoose";
import SecurityRateLimit from "@/models/SecurityRateLimit";

import { seedDefaultOrgStructure } from "@/services/auth/seed-org-structure.service";

declare global {
  var mongooseCache:
    | {
        conn: typeof mongoose | null;
        promise: Promise<typeof mongoose> | null;
        securityIndexesReady?: boolean;
      }
    | undefined;
}

const cached = global.mongooseCache ?? {
  conn: null,
  promise: null,
};

global.mongooseCache = cached;

export async function connectDB() {
  const mongoUri = process.env.MONGODB_URI?.trim();
  const dbName = process.env.MONGODB_DB_NAME?.trim() || "hrms";

  if (!mongoUri) {
    throw new Error("Please define MONGODB_URI in .env.local and restart the dev server.");
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(mongoUri, {
      dbName,
      bufferCommands: false,
      serverSelectionTimeoutMS: 10000,
    });
  }

  try {
    cached.conn = await cached.promise;
    if (!cached.securityIndexesReady) {
      await SecurityRateLimit.collection.createIndex({ key: 1 }, { unique: true });
      await SecurityRateLimit.collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
      cached.securityIndexesReady = true;
    }
    await seedDefaultOrgStructure();
    return cached.conn;
  } catch (error) {
    cached.promise = null;
    throw error;
  }
}
