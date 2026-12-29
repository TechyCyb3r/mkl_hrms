import { NextRequest } from "next/server";

import { successResponse } from "@/utils/api-response";
import { AppError } from "@/errors/appError";
import { requireAuth } from "@/lib/auth";
import { uploadToCloudinary } from "@/lib/cloudinary";
import DocumentModel, {
  REQUIRED_DOCUMENT_TYPES,
  DOCUMENT_TYPES,
  DocumentType,
} from "@/models/Document";
import Employee from "@/models/Employee";
import User from "@/models/User";
import { UserRole } from "@/constants/role";
import { companyScope } from "@/lib/company-scope";

const MAX_PDF_SIZE = 512_000; // 500 KB
const MAX_IMAGE_SIZE = 2_097_152; // 2 MB
const IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/jpg"];
const DOC_LABELS: Record<string, string> = {
  TENTH_MARKSHEET: "10th Marksheet",
  TWELFTH_MARKSHEET: "12th Marksheet",
  GRADUATION_MARKSHEET: "Graduation",
  POST_GRADUATION_MARKSHEET: "Post Graduation",
  RESUME: "Resume",
  PROFILE_IMAGE: "Profile Image",
  AADHAR_CARD: "Aadhar Card",
  PAN_CARD: "PAN Card",
  CERTIFICATE: "Certificates",
  EXPERIENCE_LETTER: "Experience",
  OTHER: "Other",
};

export async function uploadDocumentController(req: NextRequest) {
  const user = await requireAuth();

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    throw new AppError("Invalid upload request.", 400);
  }

  const file = formData.get("file");
  const typeRaw = formData.get("type");
  const employeeIdRaw = formData.get("employeeId");

  if (!(file instanceof File)) {
    throw new AppError("Please select a file to upload.", 400);
  }

  // Validate document type first so we know which file type is expected
  const docType = String(typeRaw || "") as DocumentType;
  if (!DOCUMENT_TYPES.includes(docType)) {
    throw new AppError("Invalid document type.", 400);
  }

  // PROFILE_IMAGE accepts JPG/JPEG/PNG only (NOT PDF)
  if (docType === "PROFILE_IMAGE") {
    if (!IMAGE_MIME_TYPES.includes(file.type)) {
      throw new AppError("Profile image must be a JPG, JPEG or PNG file.", 400);
    }
    if (file.size > MAX_IMAGE_SIZE) {
      throw new AppError(
        `Image size exceeds the 2MB limit. (${(file.size / 1024 / 1024).toFixed(1)} MB)`,
        400
      );
    }
  } else {
    // All other documents are PDF-only
    if (file.type !== "application/pdf") {
      throw new AppError("Only PDF files are allowed.", 400);
    }
    if (file.size > MAX_PDF_SIZE) {
      throw new AppError(
        `PDF size exceeds the 500KB limit. (${(file.size / 1024).toFixed(0)} KB)`,
        400
      );
    }
  }

  // Resolve employee (employee role → own profile, admin/hr → provided or own)
  let employeeId: string | undefined = employeeIdRaw
    ? String(employeeIdRaw)
    : undefined;

  if (!employeeId && user.role === UserRole.EMPLOYEE) {
    const employee = await Employee.findOne({ userId: user._id }).select("_id");
    if (!employee) throw new AppError("Employee profile not found.", 404);
    employeeId = employee._id.toString();
  }

  if (!employeeId) {
    throw new AppError("Employee is required.", 400);
  }

  const scope = companyScope(user);
  if (scope && !(await Employee.exists({ _id: employeeId, companyId: scope }))) {
    throw new AppError("Employee not found.", 404);
  }

  // Upload to Cloudinary (server-side, uses .env.local creds)
  const uploadFolder =
    docType === "PROFILE_IMAGE" ? "hrms/profile-images" : "hrms/documents";
  const uploaded = await uploadToCloudinary(file, uploadFolder);

  const category: "REQUIRED" | "OPTIONAL" = (
    REQUIRED_DOCUMENT_TYPES as readonly string[]
  ).includes(docType)
    ? "REQUIRED"
    : "OPTIONAL";

  const doc = await DocumentModel.create({
    employeeId,
    title: DOC_LABELS[docType] || docType,
    type: docType,
    category,
    isRequired: category === "REQUIRED",
    url: uploaded.url,
    publicId: uploaded.publicId,
    size: uploaded.size,
    mimeType: file.type,
    createdBy: user._id,
    updatedBy: user._id,
  });

  // If a profile image is uploaded, sync it to the linked User's profile
  // (User.profileImage) so the header/navbar avatar shows it immediately.
  // Only the employee who owns this profile image is updated — never the
  // acting admin's own profile when uploading on behalf of someone else.
  if (docType === "PROFILE_IMAGE") {
    const emp = employeeId
      ? await Employee.findById(employeeId).select("userId")
      : null;
    if (emp?.userId) {
      await User.findByIdAndUpdate(emp.userId, {
        profileImage: uploaded.url,
      });
    }
  }

  const populated = await DocumentModel.findById(doc._id)
    .populate("employeeId", "employeeId firstName lastName designation")
    .lean();

  return successResponse("Document uploaded successfully.", populated, 201);
}
