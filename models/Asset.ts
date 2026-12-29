import { Schema, model, models, Document, Types } from "mongoose";

export interface IAsset extends Document {
  name: string;
  type: string;
  serialNumber?: string;
  assignedTo?: Types.ObjectId;
  condition: "NEW" | "GOOD" | "FAIR" | "POOR";
  status: "AVAILABLE" | "ASSIGNED" | "MAINTENANCE" | "RETIRED";
  purchaseDate?: Date;
  purchasePrice?: number;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const AssetSchema = new Schema<IAsset>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    type: {
      type: String,
      required: true,
      trim: true,
    },

    serialNumber: {
      type: String,
      trim: true,
    },

    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: "Employee",
    },

    condition: {
      type: String,
      enum: ["NEW", "GOOD", "FAIR", "POOR"],
      default: "NEW",
    },

    status: {
      type: String,
      enum: ["AVAILABLE", "ASSIGNED", "MAINTENANCE", "RETIRED"],
      default: "AVAILABLE",
    },

    purchaseDate: {
      type: Date,
    },

    purchasePrice: {
      type: Number,
      min: 0,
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

AssetSchema.index({ status: 1 });
AssetSchema.index({ assignedTo: 1 });

const Asset = models.Asset || model<IAsset>("Asset", AssetSchema);

export default Asset;
