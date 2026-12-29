import { Schema, model, models, Document, Types } from "mongoose";

export interface IRecruitment extends Document {
  jobTitle: string;
  departmentId: Types.ObjectId;
  employmentType: "FULL_TIME" | "PART_TIME" | "CONTRACT" | "INTERNSHIP";
  experienceLevel: "ENTRY" | "JUNIOR" | "MID" | "SENIOR" | "LEAD";
  location: string;
  salaryRange: {
    min: number;
    max: number;
  };
  description: string;
  requirements: string[];
  status: "OPEN" | "IN_PROGRESS" | "CLOSED" | "ON_HOLD";
  postedBy?: Types.ObjectId;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const RecruitmentSchema = new Schema<IRecruitment>(
  {
    jobTitle: {
      type: String,
      required: true,
      trim: true,
    },

    departmentId: {
      type: Schema.Types.ObjectId,
      ref: "Department",
      required: true,
    },

    employmentType: {
      type: String,
      enum: ["FULL_TIME", "PART_TIME", "CONTRACT", "INTERNSHIP"],
      default: "FULL_TIME",
    },

    experienceLevel: {
      type: String,
      enum: ["ENTRY", "JUNIOR", "MID", "SENIOR", "LEAD"],
      default: "ENTRY",
    },

    location: {
      type: String,
      required: true,
      trim: true,
    },

    salaryRange: {
      min: { type: Number, default: 0 },
      max: { type: Number, default: 0 },
    },

    description: {
      type: String,
      required: true,
    },

    requirements: {
      type: [String],
      default: [],
    },

    status: {
      type: String,
      enum: ["OPEN", "IN_PROGRESS", "CLOSED", "ON_HOLD"],
      default: "OPEN",
    },

    postedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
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

RecruitmentSchema.index({ status: 1 });
RecruitmentSchema.index({ departmentId: 1 });

const Recruitment =
  models.Recruitment ||
  model<IRecruitment>("Recruitment", RecruitmentSchema);

export default Recruitment;
