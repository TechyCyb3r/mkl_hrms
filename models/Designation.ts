import { Schema, model, models, Document, Types } from "mongoose";

export interface IDesignation extends Document {
  name: string;
  code: string;
  departmentId: Types.ObjectId;
  description?: string;
  isActive: boolean;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const DesignationSchema = new Schema<IDesignation>(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, uppercase: true, trim: true },
    departmentId: {
      type: Schema.Types.ObjectId,
      ref: "Department",
      required: true,
    },
    description: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

DesignationSchema.index({ name: 1, departmentId: 1 }, { unique: true });
DesignationSchema.index({ departmentId: 1 });

const Designation =
  models.Designation || model<IDesignation>("Designation", DesignationSchema);

export default Designation;