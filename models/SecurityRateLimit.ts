import { Schema, model, models, Document } from "mongoose";

interface ISecurityRateLimit extends Document {
  key: string;
  count: number;
  windowStartedAt: Date;
  expiresAt: Date;
}

const SecurityRateLimitSchema = new Schema<ISecurityRateLimit>(
  {
    key: { type: String, required: true, unique: true },
    count: { type: Number, required: true, default: 0 },
    windowStartedAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false, timestamps: false }
);

SecurityRateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const SecurityRateLimit = models.SecurityRateLimit || model<ISecurityRateLimit>("SecurityRateLimit", SecurityRateLimitSchema);
export default SecurityRateLimit;
