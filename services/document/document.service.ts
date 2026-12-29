import DocumentModel from "@/models/Document";
import Employee from "@/models/Employee";
import User from "@/models/User";
import { AppError } from "@/errors/appError";
import { getPagination, getPaginationMeta } from "@/utils/pagination";
import { CreateDocumentInput } from "@/schemas/module.schemas";
import { UserRole } from "@/constants/role";
import { deleteFromCloudinary } from "@/lib/cloudinary";

export async function createDocumentService(
  data: CreateDocumentInput,
  userId: string,
  role?: string,
  companyId?: string,
) {
  let employeeId = data.employeeId;
  if (!employeeId && role === UserRole.EMPLOYEE) {
    const employee = await Employee.findOne({ userId }).select("_id");
    if (!employee) throw new AppError("Employee profile not found.", 404);
    employeeId = employee._id.toString();
  }
  if (!employeeId) throw new AppError("Employee is required.", 400);
  if (companyId && !(await Employee.exists({ _id: employeeId, companyId }))) throw new AppError("Employee not found.", 404);

  const doc = await DocumentModel.create({
    ...data,
    employeeId,
    createdBy: userId,
    updatedBy: userId,
  });
  return doc;
}

export async function getDocumentsService(options: {
  page?: number;
  limit?: number;
  search?: string;
  type?: string;
  employeeId?: string;
  userId?: string;
  role?: string;
  companyId?: string;
}) {
  const { page, limit, search, type, employeeId, userId, role, companyId } = options;
  const { skip, limit: limitValue, page: pageValue } = getPagination({ page, limit });
  const query: Record<string, unknown> = {};
  if (companyId) {
    const employees = await Employee.find({ companyId }).select("_id").lean();
    query.employeeId = { $in: employees.map((employee) => employee._id) };
  }

  if (role === UserRole.EMPLOYEE && userId) {
    const employee = await Employee.findOne({ userId }).select("_id");
    if (employee) query.$and = [...((query.$and as unknown[]) || []), { employeeId: employee._id.toString() }];
    else return { items: [], pagination: getPaginationMeta(0, pageValue, limitValue) };
  }

  if (search) {
    query.$or = [
      { title: { $regex: search, $options: "i" } },
      { type: { $regex: search, $options: "i" } },
    ];
  }
  if (type) query.type = type;
  if (employeeId) query.$and = [...((query.$and as unknown[]) || []), { employeeId }];

  const [items, total] = await Promise.all([
    DocumentModel.find(query)
      .populate({ path: "employeeId", select: "employeeId designation userId", populate: { path: "userId", select: "firstName lastName" } })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitValue)
      .lean(),
    DocumentModel.countDocuments(query),
  ]);
  return { items, pagination: getPaginationMeta(total, pageValue, limitValue) };
}

export async function getDocumentService(id: string, companyId?: string) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) {
    const employees = await Employee.find({ companyId }).select("_id").lean();
    query.employeeId = { $in: employees.map((employee) => employee._id) };
  }
  const doc = await DocumentModel.findOne(query)
    .populate({ path: "employeeId", select: "employeeId designation userId", populate: { path: "userId", select: "firstName lastName" } })
    .lean();
  if (!doc) throw new AppError("Document not found.", 404);
  return doc;
}

export async function updateDocumentService(id: string, data: Partial<CreateDocumentInput>, userId: string, companyId?: string) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) {
    const employees = await Employee.find({ companyId }).select("_id").lean();
    query.employeeId = { $in: employees.map((employee) => employee._id) };
  }
  if (companyId && data.employeeId && !(await Employee.exists({ _id: data.employeeId, companyId }))) throw new AppError("Employee not found.", 404);
  const doc = await DocumentModel.findOneAndUpdate(
    query,
    { ...data, updatedBy: userId },
    { new: true }
  );
  if (!doc) throw new AppError("Document not found.", 404);
  return doc;
}

export async function deleteDocumentService(id: string, companyId?: string) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) {
    const employees = await Employee.find({ companyId }).select("_id").lean();
    query.employeeId = { $in: employees.map((employee) => employee._id) };
  }
  const doc = await DocumentModel.findOneAndDelete(query);
  if (!doc) throw new AppError("Document not found.", 404);

  // Clean up the Cloudinary file if it exists
  if (doc.publicId) {
    try {
      await deleteFromCloudinary(doc.publicId);
    } catch {
      // Ignore Cloudinary cleanup errors - DB delete already succeeded
    }
  }

  // If the deleted document was a PROFILE_IMAGE, clear the linked User's
  // profileImage so the header/navbar avatar doesn't show a deleted image.
  if (doc.type === "PROFILE_IMAGE" && doc.employeeId) {
    const emp = await Employee.findById(doc.employeeId).select("userId");
    if (emp?.userId) {
      await User.findByIdAndUpdate(emp.userId, {
        $unset: { profileImage: 1 },
      });
    }
  }

  return { id };
}
