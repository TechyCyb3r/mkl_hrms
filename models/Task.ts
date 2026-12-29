import { Schema, model, models, Document, Types } from "mongoose";
import mongoose from "mongoose";

export interface ITask extends Document {
  title: string;
  description?: string;
  assignedTo: Types.ObjectId;
  assignedBy: Types.ObjectId;
  dueDate: Date;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  status: "TODO" | "IN_PROGRESS" | "REVIEW" | "DONE";
  statusHistory: Array<{
    status: "TODO" | "IN_PROGRESS" | "REVIEW" | "DONE";
    changedBy: Types.ObjectId;
    changedAt: Date;
  }>;
  extensionRequests: Array<{
    requestedDueDate: Date;
    reason: string;
    status: "PENDING" | "APPROVED" | "REJECTED";
    requestedBy: Types.ObjectId;
    requestedAt: Date;
    reviewedBy?: Types.ObjectId;
    reviewedAt?: Date;
    reviewNote?: string;
  }>;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const TaskSchema = new Schema<ITask>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      trim: true,
    },

    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    assignedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    dueDate: {
      type: Date,
      required: true,
    },

    priority: {
      type: String,
      enum: ["LOW", "MEDIUM", "HIGH", "URGENT"],
      default: "MEDIUM",
    },

    status: {
      type: String,
      enum: ["TODO", "IN_PROGRESS", "REVIEW", "DONE"],
      default: "TODO",
    },

    statusHistory: [{
      status: { type: String, enum: ["TODO", "IN_PROGRESS", "REVIEW", "DONE"], required: true },
      changedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
      changedAt: { type: Date, default: Date.now, required: true },
    }],

    extensionRequests: [{
      requestedDueDate: { type: Date, required: true },
      reason: { type: String, required: true, trim: true },
      status: { type: String, enum: ["PENDING", "APPROVED", "REJECTED"], default: "PENDING", required: true },
      requestedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
      requestedAt: { type: Date, default: Date.now, required: true },
      reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
      reviewedAt: { type: Date },
      reviewNote: { type: String, trim: true },
    }],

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

TaskSchema.index({ assignedTo: 1 });
TaskSchema.index({ status: 1 });
TaskSchema.index({ dueDate: 1 });

// During Next.js dev hot reload, Mongoose can retain a model compiled from the
// old schema. Drop that stale model so the new history paths are recognized.
if (
  process.env.NODE_ENV === "development" &&
  models.Task &&
  (!models.Task.schema.path("statusHistory") || !models.Task.schema.path("extensionRequests"))
) {
  mongoose.deleteModel("Task");
}

const Task = models.Task || model<ITask>("Task", TaskSchema);

export default Task;
