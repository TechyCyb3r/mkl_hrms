import { Schema, model, models, Document, Types } from "mongoose";

export interface IHoliday extends Document {
  name: string;
  date: Date;
  type: "PUBLIC" | "GOVERNMENT" | "NATIONAL" | "INTERNATIONAL" | "OPTIONAL" | "CUSTOM";
  description?: string;
  isActive: boolean;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const HolidaySchema = new Schema<IHoliday>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    date: {
      type: Date,
      required: true,
    },

    type: {
      type: String,
      enum: ["PUBLIC", "GOVERNMENT", "NATIONAL", "INTERNATIONAL", "OPTIONAL", "CUSTOM"],
      default: "PUBLIC",
    },

    description: {
      type: String,
      trim: true,
    },

    isActive: {
      type: Boolean,
      default: true,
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

HolidaySchema.index({ date: 1 });

const Holiday = models.Holiday || model<IHoliday>("Holiday", HolidaySchema);

export default Holiday;
