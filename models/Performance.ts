import { Schema, model, models, Document, Types } from "mongoose";

export interface IPerformance extends Document {
  employeeId: Types.ObjectId;
  reviewerId: Types.ObjectId;
  reviewPeriod: string;
  rating: number;
  goals: string[];
  achievements: string[];
  areasForImprovement: string[];
  comments: string;
  status: "DRAFT" | "SUBMITTED" | "APPROVED";
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const PerformanceSchema = new Schema<IPerformance>(
  {
    employeeId: {
      type: Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },

    reviewerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    reviewPeriod: {
      type: String,
      required: true,
      trim: true,
    },

    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },

    goals: {
      type: [String],
      default: [],
    },

    achievements: {
      type: [String],
      default: [],
    },

    areasForImprovement: {
      type: [String],
      default: [],
    },

    comments: {
      type: String,
      default: "",
    },

    status: {
      type: String,
      enum: ["DRAFT", "SUBMITTED", "APPROVED"],
      default: "DRAFT",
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

PerformanceSchema.index({ employeeId: 1 });
PerformanceSchema.index({ reviewerId: 1 });

const Performance =
  models.Performance || model<IPerformance>("Performance", PerformanceSchema);

export default Performance;
