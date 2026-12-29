import { Schema, model, models, Document } from "mongoose";

export enum OTPPurpose {
  EMAIL_VERIFICATION = "EMAIL_VERIFICATION",
  FORGOT_PASSWORD = "FORGOT_PASSWORD",
  CHANGE_PASSWORD = "CHANGE_PASSWORD",
  CHANGE_EMAIL_OLD = "CHANGE_EMAIL_OLD",
  CHANGE_EMAIL_NEW = "CHANGE_EMAIL_NEW",
}

export interface IOTP extends Document {
  email: string;
  otp: string;
  purpose: OTPPurpose;
  expiresAt: Date;
  attempts: number;
  createdAt: Date;
  updatedAt: Date;
}

const OTPSchema = new Schema<IOTP>(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    otp: {
      type: String,
      required: true,
    },

    purpose: {
      type: String,
      enum: Object.values(OTPPurpose),
      required: true,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    attempts: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

OTPSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const OTP = models.OTP || model<IOTP>("OTP", OTPSchema);

export default OTP;