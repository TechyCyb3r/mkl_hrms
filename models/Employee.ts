import { Schema, model, models, Document, Types } from "mongoose";

export interface IEditHistory {
  field: string;
  oldValue: string;
  newValue: string;
  editedBy?: Types.ObjectId;
  editedAt: Date;
}

export interface IEmployee extends Document {
  employeeId: string;
  userId: Types.ObjectId;
  departmentId: Types.ObjectId;
  managerId?: Types.ObjectId;
  designation: string;
  employmentType: "FULL_TIME" | "PART_TIME" | "CONTRACT" | "INTERNSHIP";
  employmentStage: "ONBOARDING" | "PROBATION" | "CONFIRMED" | "NOTICE_PERIOD" | "EXITED";
  probationEndDate?: Date;
  joiningDate: Date;
  terminationDate?: Date;
  salary: number;
  monthlyBonus: number;
  attendanceBonus: number;
  status: "ACTIVE" | "INACTIVE" | "ON_LEAVE" | "TERMINATED";
  phone?: string;
  address?: string;
  emergencyContact?: string;
  dateOfBirth?: Date;
  gender?: "MALE" | "FEMALE" | "OTHER";
  profileImage?: string;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  editHistory?: IEditHistory[];
  createdAt: Date;
  updatedAt: Date;
}

const EmployeeSchema = new Schema<IEmployee>(
  {
    employeeId: { type: String, required: true, unique: true, trim: true },

    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },


    departmentId: {
      type: Schema.Types.ObjectId,
      ref: "Department",
      required: true,
    },

    managerId: { type: Schema.Types.ObjectId, ref: "Employee", index: true },

    designation: { type: String, required: true, trim: true },
    employmentType: { type: String, enum: ["FULL_TIME", "PART_TIME", "CONTRACT", "INTERNSHIP"], default: "FULL_TIME" },
    employmentStage: { type: String, enum: ["ONBOARDING", "PROBATION", "CONFIRMED", "NOTICE_PERIOD", "EXITED"], default: "ONBOARDING" },
    probationEndDate: { type: Date },

    joiningDate: { type: Date, required: true },
    terminationDate: { type: Date },

    salary: { type: Number, required: true, min: 0 },

    monthlyBonus: { type: Number, default: 0, min: 0 },
    attendanceBonus: { type: Number, default: 0, min: 0 },

    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE", "ON_LEAVE", "TERMINATED"],
      default: "ACTIVE",
    },

    phone: { type: String, trim: true },
    address: { type: String, trim: true },
    emergencyContact: { type: String, trim: true },
    dateOfBirth: { type: Date },
    gender: { type: String, enum: ["MALE", "FEMALE", "OTHER"] },
    profileImage: { type: String, default: "" },

    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },

    editHistory: [
      {
        field: { type: String, required: true },
        oldValue: { type: String, default: "" },
        newValue: { type: String, default: "" },
        editedBy: { type: Schema.Types.ObjectId, ref: "User" },
        editedAt: { type: Date, default: Date.now },
      },
    ],
  },
  {
    timestamps: true,
  }
);

EmployeeSchema.index({ employeeId: 1 });
EmployeeSchema.index({ departmentId: 1 });
EmployeeSchema.index({ status: 1 });

const Employee =
  models.Employee || model<IEmployee>("Employee", EmployeeSchema);

export default Employee;
