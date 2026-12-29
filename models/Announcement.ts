import { Schema, model, models, Document, Types } from "mongoose";
import { UserRole } from "@/constants/role";

export interface IAnnouncement extends Document {
  targetType?: "EMPLOYEE" | "ALL_EMPLOYEES" | "ALL_ADMINS";
  targetUserId?: Types.ObjectId;
  title: string;
  content: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  audience: "ALL" | "DEPARTMENT" | "ROLE";
  departmentId?: Types.ObjectId;
  role?: UserRole;
  isActive: boolean;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const AnnouncementSchema = new Schema<IAnnouncement>(
  {
    targetType: { type: String, enum: ["EMPLOYEE", "ALL_EMPLOYEES", "ALL_ADMINS"], default: "ALL_EMPLOYEES", index: true },
    targetUserId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    title: {
      type: String,
      required: true,
      trim: true,
    },

    content: {
      type: String,
      required: true,
      trim: true,
    },

    priority: {
      type: String,
      enum: ["LOW", "MEDIUM", "HIGH", "URGENT"],
      default: "MEDIUM",
    },

    audience: {
      type: String,
      enum: ["ALL", "DEPARTMENT", "ROLE"],
      default: "ALL",
    },

    departmentId: {
      type: Schema.Types.ObjectId,
      ref: "Department",
    },

    role: {
      type: String,
      enum: Object.values(UserRole),
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

const Announcement =
  models.Announcement ||
  model<IAnnouncement>("Announcement", AnnouncementSchema);

export default Announcement;
