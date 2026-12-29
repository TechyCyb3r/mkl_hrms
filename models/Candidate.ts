import { Schema, model, models, Document, Types } from "mongoose";

export type CandidateStage = "APPLIED" | "SCREENING" | "INTERVIEW" | "OFFER" | "HIRED" | "REJECTED";
export interface ICandidate extends Document {
  recruitmentId: Types.ObjectId;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  resumeUrl?: string;
  source?: string;
  stage: CandidateStage;
  notes?: string;
  interviewAt?: Date;
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const CandidateSchema = new Schema<ICandidate>({
  recruitmentId: { type: Schema.Types.ObjectId, ref: "Recruitment", required: true, index: true },
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  phone: { type: String, trim: true },
  resumeUrl: { type: String, trim: true },
  source: { type: String, trim: true },
  stage: { type: String, enum: ["APPLIED", "SCREENING", "INTERVIEW", "OFFER", "HIRED", "REJECTED"], default: "APPLIED" },
  notes: { type: String, trim: true },
  interviewAt: { type: Date },
  createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });

CandidateSchema.index({ recruitmentId: 1, email: 1 }, { unique: true });
const Candidate = models.Candidate || model<ICandidate>("Candidate", CandidateSchema);
export default Candidate;
