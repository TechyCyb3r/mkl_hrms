import { Schema, model, models, Document, Types } from "mongoose";

export interface IReportSnapshot extends Document {
  month: number;
  year: number;
  generatedAt: Date;
  generatedBy?: Types.ObjectId;
  total: number;
  // Monthly report rows contain nested, dynamically shaped snapshot data.
  items: Record<string, any>[];
  createdAt: Date;
  updatedAt: Date;
}

const ReportSnapshotSchema = new Schema(
  {
    month: { type: Number, required: true, min: 1, max: 12 },
    year: { type: Number, required: true, min: 2000, max: 9999 },
    generatedAt: { type: Date, required: true, default: Date.now },
    generatedBy: { type: Schema.Types.ObjectId, ref: "User" },
    total: { type: Number, required: true, default: 0 },
    items: { type: [Schema.Types.Mixed], default: [] },
  },
  { timestamps: true }
);

ReportSnapshotSchema.index({ year: 1, month: 1 }, { unique: true });

const ReportSnapshot = models.ReportSnapshot || model<IReportSnapshot>("ReportSnapshot", ReportSnapshotSchema);
export default ReportSnapshot;
