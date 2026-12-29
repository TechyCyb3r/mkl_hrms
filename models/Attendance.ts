import { Schema, model, models, Document, Types } from "mongoose";

export interface IAttendance extends Document {
  employeeId: Types.ObjectId;
  date: Date;
  checkIn?: Date;
  checkOut?: Date;
  checkInLocation?: { latitude: number; longitude: number; accuracy: number; name?: string; landmark?: string };
  checkOutLocation?: { latitude: number; longitude: number; accuracy: number; name?: string; landmark?: string };
  checkInPhoto?: string;
  checkOutPhoto?: string;
  workingHours?: number;
  isLate: boolean;
  isEarlyExit: boolean;
  status: "PRESENT" | "ABSENT" | "HALF_DAY" | "LEAVE";
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const AttendanceSchema = new Schema<IAttendance>(
  {
    employeeId: {
      type: Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },

    date: {
      type: Date,
      required: true,
    },

    checkIn: {
      type: Date,
    },

    checkOut: {
      type: Date,
    },

    checkInLocation: { latitude: Number, longitude: Number, accuracy: Number, name: String, landmark: String },
    checkOutLocation: { latitude: Number, longitude: Number, accuracy: Number, name: String, landmark: String },
    checkInPhoto: { type: String, select: false },
    checkOutPhoto: { type: String, select: false },

    workingHours: {
      type: Number,
      min: 0,
    },

    isLate: {
      type: Boolean,
      default: false,
    },

    isEarlyExit: {
      type: Boolean,
      default: false,
    },

    status: {
      type: String,
      enum: ["PRESENT", "ABSENT", "HALF_DAY", "LEAVE"],
      default: "PRESENT",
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

AttendanceSchema.index({ employeeId: 1, date: 1 }, { unique: true });
AttendanceSchema.index({ date: 1 });

const Attendance =
  models.Attendance || model<IAttendance>("Attendance", AttendanceSchema);

export default Attendance;
