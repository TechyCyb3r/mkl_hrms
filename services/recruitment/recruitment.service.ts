import Recruitment from "@/models/Recruitment";
import Department from "@/models/Department";
import { AppError } from "@/errors/appError";
import { getPagination, getPaginationMeta } from "@/utils/pagination";
import { CreateRecruitmentInput, UpdateRecruitmentInput } from "@/schemas/module.schemas";

export async function createRecruitmentService(data: CreateRecruitmentInput, userId: string, companyId?: string) {
  if (!(await Department.exists({ _id: data.departmentId }))) {
    throw new AppError("Department not found.", 404);
  }
  const rec = await Recruitment.create({
    ...data,
    postedBy: userId,
    createdBy: userId,
    updatedBy: userId,
  });
  return rec;
}

export async function getRecruitmentsService(options: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  departmentId?: string;
  companyId?: string;
}) {
  const { page, limit, search, status, departmentId, companyId } = options;
  const { skip, limit: limitValue, page: pageValue } = getPagination({ page, limit });
  const query: Record<string, unknown> = companyId
    ? { $or: [{ companyId }, { companyId: { $exists: false } }] }
    : {};
  if (search) {
    const searchFilter = [
      { jobTitle: { $regex: search, $options: "i" } },
      { location: { $regex: search, $options: "i" } },
    ];
    if (companyId) query.$and = [{ $or: [{ companyId }, { companyId: { $exists: false } }] }, { $or: searchFilter }];
    else query.$or = searchFilter;
  }
  if (status) query.status = status;
  if (departmentId) query.departmentId = departmentId;

  const [items, total] = await Promise.all([
    Recruitment.find(query)
      .populate("departmentId", "name")
      .populate("postedBy", "firstName lastName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitValue)
      .lean(),
    Recruitment.countDocuments(query),
  ]);
  return { items, pagination: getPaginationMeta(total, pageValue, limitValue) };
}

export async function getRecruitmentService(id: string, companyId?: string) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) query.$or = [{ companyId }, { companyId: { $exists: false } }];
  const rec = await Recruitment.findOne(query)
    .populate("departmentId", "name")
    .populate("postedBy", "firstName lastName")
    .lean();
  if (!rec) throw new AppError("Recruitment post not found.", 404);
  return rec;
}

export async function updateRecruitmentService(id: string, data: UpdateRecruitmentInput, userId: string, companyId?: string) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) query.companyId = companyId;
  const rec = await Recruitment.findOneAndUpdate(
    query,
    { ...data, updatedBy: userId },
    { new: true }
  );
  if (!rec) throw new AppError("Recruitment post not found.", 404);
  return rec;
}

export async function deleteRecruitmentService(id: string, companyId?: string) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) query.companyId = companyId;
  const rec = await Recruitment.findOneAndDelete(query);
  if (!rec) throw new AppError("Recruitment post not found.", 404);
  return { id };
}
