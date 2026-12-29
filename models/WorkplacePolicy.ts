import { Schema, model, models, Document, Types } from "mongoose";

export interface IWorkplacePolicy extends Document {
  workWeekDays: number[];
  workHoursPerDay: number;
  checkInTime: string;
  checkOutTime: string;
  lateGraceMinutes: number;
  halfDayHours: number;
  leaveBalances: { CASUAL: number; SICK: number; EARNED: number; MATERNITY: number; PATERNITY: number };
  payrollDeductions: { taxPercent: number; providentFundPercent: number; insuranceMonthly: number };
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const WorkplacePolicySchema = new Schema<IWorkplacePolicy>({
  workWeekDays: { type: [Number], default: [1, 2, 3, 4, 5] },
  workHoursPerDay: { type: Number, default: 8, min: 1, max: 24 },
  checkInTime: { type: String, default: "09:00" },
  checkOutTime: { type: String, default: "18:00" },
  lateGraceMinutes: { type: Number, default: 15, min: 0, max: 240 },
  halfDayHours: { type: Number, default: 4, min: 1, max: 23 },
  leaveBalances: {
    CASUAL: { type: Number, default: 12, min: 0 },
    SICK: { type: Number, default: 10, min: 0 },
    EARNED: { type: Number, default: 15, min: 0 },
    MATERNITY: { type: Number, default: 90, min: 0 },
    PATERNITY: { type: Number, default: 15, min: 0 },
  },
  payrollDeductions: {
    taxPercent: { type: Number, default: 0, min: 0, max: 100 },
    providentFundPercent: { type: Number, default: 0, min: 0, max: 100 },
    insuranceMonthly: { type: Number, default: 0, min: 0 },
  },
  updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true });

const WorkplacePolicy = models.WorkplacePolicy || model<IWorkplacePolicy>("WorkplacePolicy", WorkplacePolicySchema, "workplacepolicies");
export default WorkplacePolicy;
