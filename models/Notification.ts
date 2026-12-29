import { Schema, model, models, Document, Types } from "mongoose";

export interface INotification extends Document {
  userId: Types.ObjectId;
  title: string;
  message: string;
  type: "LEAVE" | "PAYROLL" | "ATTENDANCE" | "ANNOUNCEMENT" | "TASK" | "ASSET" | "SYSTEM";
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    message: {
      type: String,
      required: true,
      trim: true,
    },

    type: {
      type: String,
      enum: ["LEAVE", "PAYROLL", "ATTENDANCE", "ANNOUNCEMENT", "TASK", "ASSET", "SYSTEM"],
      default: "SYSTEM",
    },

    isRead: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

NotificationSchema.index({ userId: 1, isRead: 1 });
NotificationSchema.index({ createdAt: -1 });

const Notification =
  models.Notification ||
  model<INotification>("Notification", NotificationSchema);

export default Notification;