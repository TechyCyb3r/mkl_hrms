import Performance from "@/models/Performance";
import Employee from "@/models/Employee";
import { AppError } from "@/errors/appError";
import { getPagination, getPaginationMeta } from "@/utils/pagination";
import { CreatePerformanceInput, UpdatePerformanceInput } from "@/schemas/module.schemas";

export async function createPerformanceService(data: CreatePerformanceInput, userId: string, companyId?: string) {
  if (companyId && !(await Employee.exists({ _id: data.employeeId, companyId }))) throw new AppError("Employee not found.", 404);
  const perf = await Performance.create({
    ...data,
    companyId,
    reviewerId: userId,
    createdBy: userId,
    updatedBy: userId,
  });
  return perf;
}

export async function getPerformancesService(options: {
  page?: number;
  limit?: number;
  employeeId?: string;
  status?: string;
  companyId?: string;
  includeDraft?: boolean;
}) {
  const { page, limit, employeeId, status, companyId, includeDraft } = options;
  const { skip, limit: limitValue, page: pageValue } = getPagination({ page, limit });
  const query: Record<string, unknown> = {};
  const employeeConstraints: Record<string, unknown>[] = [];
  if (companyId) {
    const employees = await Employee.find({ companyId }).select("_id").lean();
    employeeConstraints.push({ employeeId: { $in: employees.map((employee) => employee._id) } });
  }
  if (employeeId) employeeConstraints.push({ employeeId });
  if (employeeConstraints.length) query.$and = employeeConstraints;

  if (status && includeDraft === false && status === "DRAFT") {
    query.status = { $in: [] };
  } else if (status && includeDraft === false) {
    query.status = { $in: [status].filter((value) => value === "SUBMITTED" || value === "APPROVED") };
  } else if (status) {
    query.status = status;
  } else if (includeDraft === false) {
    query.status = { $in: ["SUBMITTED", "APPROVED"] };
  }

  const [items, total] = await Promise.all([
    Performance.find(query)
      .populate({ path: "employeeId", select: "employeeId designation userId", populate: { path: "userId", select: "firstName lastName" } })
      .populate("reviewerId", "firstName lastName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitValue)
      .lean(),
    Performance.countDocuments(query),
  ]);
  return { items, pagination: getPaginationMeta(total, pageValue, limitValue) };
}

export async function getPerformanceService(id: string, companyId?: string) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) query.companyId = companyId;
  const perf = await Performance.findOne(query)
    .populate({ path: "employeeId", select: "employeeId designation userId", populate: { path: "userId", select: "firstName lastName" } })
    .populate("reviewerId", "firstName lastName")
    .lean();
  if (!perf) throw new AppError("Performance review not found.", 404);
  return perf;
}

export async function updatePerformanceService(id: string, data: UpdatePerformanceInput, userId: string, companyId?: string) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) query.companyId = companyId;
  if (companyId && data.employeeId && !(await Employee.exists({ _id: data.employeeId, companyId }))) throw new AppError("Employee not found.", 404);
  const perf = await Performance.findOneAndUpdate(
    query,
    { ...data, updatedBy: userId },
    { new: true }
  );
  if (!perf) throw new AppError("Performance review not found.", 404);
  return perf;
}

export async function deletePerformanceService(id: string, companyId?: string) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) query.companyId = companyId;
  const perf = await Performance.findOneAndDelete(query);
  if (!perf) throw new AppError("Performance review not found.", 404);
  return { id };
}
