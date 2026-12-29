import { Schema, model, models, Document, Types } from "mongoose";

export interface ILeave extends Document {
  employeeId: Types.ObjectId;
  leaveType: "CASUAL" | "SICK" | "EARNED" | "MATERNITY" | "PATERNITY" | "UNPAID";
  fromDate: Date;
  toDate: Date;
  reason: string;
  status: "PENDING" | "GRANTED" | "UNGRANTED" | "GRANTED_AFTER_DAYS" | "CANCELLED";
  grantedDays?: number;
  requestedWorkingDays?: number;
  paidDays?: number;
  unpaidDays?: number;
  salaryDeductionEstimate?: number;
  dailySalaryRate?: number;
  approvalStage?: "MANAGER" | "HR" | "COMPLETED";
  managerApprovedBy?: Types.ObjectId;
  managerApprovedAt?: Date;
  approvedBy?: Types.ObjectId;
  approvedAt?: Date;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const LeaveSchema = new Schema<ILeave>(
  {
    employeeId: {
      type: Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },

    leaveType: {
      type: String,
      enum: ["CASUAL", "SICK", "EARNED", "MATERNITY", "PATERNITY", "UNPAID"],
      required: true,
    },

    fromDate: {
      type: Date,
      required: true,
    },

    toDate: {
      type: Date,
      required: true,
    },

    reason: {
      type: String,
      required: true,
      trim: true,
    },

    status: {
      type: String,
      enum: ["PENDING", "GRANTED", "UNGRANTED", "GRANTED_AFTER_DAYS", "CANCELLED"],
      default: "PENDING",
    },

    grantedDays: {
      type: Number,
      min: 0,
    },
    requestedWorkingDays: { type: Number, min: 0 },
    paidDays: { type: Number, min: 0 },
    unpaidDays: { type: Number, min: 0 },
    salaryDeductionEstimate: { type: Number, min: 0, default: 0 },
    dailySalaryRate: { type: Number, min: 0, default: 0 },

    approvalStage: { type: String, enum: ["MANAGER", "HR", "COMPLETED"], default: "HR" },
    managerApprovedBy: { type: Schema.Types.ObjectId, ref: "User" },
    managerApprovedAt: { type: Date },

    approvedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    approvedAt: {
      type: Date,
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

LeaveSchema.index({ employeeId: 1 });
LeaveSchema.index({ status: 1 });
LeaveSchema.index({ fromDate: 1, toDate: 1 });

// Force re-registration to avoid stale Mongoose model cache (Next.js dev/HMR)
// which may hold the old status enum (APPROVED/REJECTED) and reject valid statuses.
if (models.Leave) {
  delete models.Leave;
}
const Leave = model<ILeave>("Leave", LeaveSchema);

export default Leave;
