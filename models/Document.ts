import { Schema, model, models, Document, Types } from "mongoose";

export const DOCUMENT_TYPES = [
  "TENTH_MARKSHEET",
  "TWELFTH_MARKSHEET",
  "GRADUATION_MARKSHEET",
  "POST_GRADUATION_MARKSHEET",
  "RESUME",
  "PROFILE_IMAGE",
  "AADHAR_CARD",
  "PAN_CARD",
  "CERTIFICATE",
  "EXPERIENCE_LETTER",
  "OTHER",
] as const;

export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export const REQUIRED_DOCUMENT_TYPES: DocumentType[] = [
  "TENTH_MARKSHEET",
  "TWELFTH_MARKSHEET",
  "GRADUATION_MARKSHEET",
  "POST_GRADUATION_MARKSHEET",
  "RESUME",
  "PROFILE_IMAGE",
  "AADHAR_CARD",
  "PAN_CARD",
];

export const OPTIONAL_DOCUMENT_TYPES: DocumentType[] = [
  "CERTIFICATE",
  "EXPERIENCE_LETTER",
  "OTHER",
];

export interface IDocument extends Document {
  employeeId: Types.ObjectId;
  title: string;
  type: DocumentType;
  isRequired: boolean;
  category: "REQUIRED" | "OPTIONAL";
  url: string;
  publicId: string;
  size: number;
  mimeType: string;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const DocumentSchema = new Schema<IDocument>(
  {
    employeeId: {
      type: Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    type: {
      type: String,
      enum: DOCUMENT_TYPES,
      required: true,
    },

    isRequired: {
      type: Boolean,
      default: false,
    },

    category: {
      type: String,
      enum: ["REQUIRED", "OPTIONAL"],
      default: "OPTIONAL",
    },

    url: {
      type: String,
      required: true,
    },

    publicId: {
      type: String,
      required: true,
    },

    size: {
      type: Number,
      required: true,
    },

    mimeType: {
      type: String,
      required: true,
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

DocumentSchema.index({ employeeId: 1 });
DocumentSchema.index({ type: 1 });

const DocumentModel =
  models.Document || model<IDocument>("Document", DocumentSchema);

export default DocumentModel;