import { Schema, model, models, Document, Types } from "mongoose";

export interface IPayroll extends Document {
  employeeId: Types.ObjectId;
  month: string;
  year: number;
  basicSalary: number;
  allowances: {
    houseRent: number;
    medical: number;
    travel: number;
    special: number;
  };
  deductions: {
    tax: number;
    providentFund: number;
    insurance: number;
    other: number;
  };
  grossSalary: number;
  netSalary: number;
  bonus: { monthly: number; attendance: number };
  additionalEarnings: { label: string; amount: number }[];
  additionalDeductions: { label: string; amount: number }[];
  attendanceSummary?: { calendarDays: number; workingDays: number; employedWorkingDays: number; payableDays: number; presentDays: number; halfDays: number; absentDays: number; preJoinAbsentDays: number; postExitAbsentDays: number; paidLeaveDays: number; unpaidLeaveDays: number; unrecordedDays: number };
  generationSource: "MANUAL" | "AUTOMATIC";
  status: "DRAFT" | "GENERATED" | "PAID";
  generatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const PayrollSchema = new Schema<IPayroll>(
  {
    employeeId: {
      type: Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },


    month: {
      type: String,
      required: true,
    },

    year: {
      type: Number,
      required: true,
    },

    basicSalary: {
      type: Number,
      required: true,
      min: 0,
    },

    allowances: {
      houseRent: { type: Number, default: 0 },
      medical: { type: Number, default: 0 },
      travel: { type: Number, default: 0 },
      special: { type: Number, default: 0 },
    },

    deductions: {
      tax: { type: Number, default: 0 },
      providentFund: { type: Number, default: 0 },
      insurance: { type: Number, default: 0 },
      other: { type: Number, default: 0 },
    },

    grossSalary: {
      type: Number,
      required: true,
      min: 0,
    },

    netSalary: {
      type: Number,
      required: true,
      min: 0,
    },

    bonus: {
      monthly: { type: Number, default: 0, min: 0 },
      attendance: { type: Number, default: 0, min: 0 },
    },
    additionalEarnings: {
      type: [{ label: { type: String, required: true, trim: true }, amount: { type: Number, required: true, min: 0 } }],
      default: [],
    },
    additionalDeductions: {
      type: [{ label: { type: String, required: true, trim: true }, amount: { type: Number, required: true, min: 0 } }],
      default: [],
    },
    attendanceSummary: {
      calendarDays: { type: Number, min: 0 },
      workingDays: { type: Number, min: 0 },
      employedWorkingDays: { type: Number, min: 0 },
      payableDays: { type: Number, min: 0 },
      presentDays: { type: Number, min: 0 },
      halfDays: { type: Number, min: 0 },
      absentDays: { type: Number, min: 0 },
      preJoinAbsentDays: { type: Number, min: 0 },
      postExitAbsentDays: { type: Number, min: 0 },
      unrecordedDays: { type: Number, min: 0 },
      paidLeaveDays: { type: Number, min: 0 },
      unpaidLeaveDays: { type: Number, min: 0 },
    },
    generationSource: { type: String, enum: ["MANUAL", "AUTOMATIC"], default: "MANUAL" },

    status: {
      type: String,
      enum: ["DRAFT", "GENERATED", "PAID"],
      default: "DRAFT",
    },

    generatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

PayrollSchema.index({ employeeId: 1, month: 1, year: 1 }, { unique: true });

const Payroll = models.Payroll || model<IPayroll>("Payroll", PayrollSchema);

export default Payroll;
