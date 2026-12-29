import Candidate from "@/models/Candidate";
import Recruitment from "@/models/Recruitment";
import { AppError } from "@/errors/appError";
import { CreateCandidateInput, UpdateCandidateInput } from "@/schemas/candidate.schema";
import { getPagination, getPaginationMeta } from "@/utils/pagination";
import { writeAuditLog } from "@/services/audit/audit.service";

export async function createCandidateService(data: CreateCandidateInput, userId: string) {
  if (!(await Recruitment.exists({ _id: data.recruitmentId }))) throw new AppError("Job opening not found.", 404);
  if (await Candidate.exists({ recruitmentId: data.recruitmentId, email: data.email })) throw new AppError("Candidate already exists for this opening.", 409);
  const candidate = await Candidate.create({ ...data, interviewAt: data.interviewAt ? new Date(data.interviewAt) : undefined, createdBy: userId, updatedBy: userId });
  await writeAuditLog({ actorId: userId, action: "CREATE", entityType: "CANDIDATE", entityId: candidate._id.toString(), summary: `Added candidate ${candidate.firstName} ${candidate.lastName}.`, after: { recruitmentId: data.recruitmentId, stage: candidate.stage } });
  return candidate;
}

export async function getCandidatesService(options: { page?: number; limit?: number; recruitmentId?: string; stage?: string; search?: string }) {
  const { page, limit, recruitmentId, stage, search } = options;
  const { skip, limit: pageLimit, page: pageValue } = getPagination({ page, limit });
  const query: Record<string, unknown> = {};
  if (recruitmentId) query.recruitmentId = recruitmentId;
  if (stage) query.stage = stage;
  if (search) query.$or = [{ firstName: { $regex: search, $options: "i" } }, { lastName: { $regex: search, $options: "i" } }, { email: { $regex: search, $options: "i" } }];
  const [items, total] = await Promise.all([Candidate.find(query).populate("recruitmentId", "jobTitle").sort({ createdAt: -1 }).skip(skip).limit(pageLimit).lean(), Candidate.countDocuments(query)]);
  return { items, pagination: getPaginationMeta(total, pageValue, pageLimit) };
}

export async function updateCandidateService(id: string, data: UpdateCandidateInput, userId: string) {
  const before = await Candidate.findById(id).select("stage").lean();
  if (!before) throw new AppError("Candidate not found.", 404);
  const candidate = await Candidate.findByIdAndUpdate(id, { ...data, ...(data.interviewAt ? { interviewAt: new Date(data.interviewAt) } : {}), updatedBy: userId }, { new: true, runValidators: true }).populate("recruitmentId", "jobTitle");
  if (!candidate) throw new AppError("Candidate not found.", 404);
  await writeAuditLog({ actorId: userId, action: "UPDATE", entityType: "CANDIDATE", entityId: id, summary: `Updated candidate stage to ${candidate.stage}.`, before: { stage: before.stage }, after: { stage: candidate.stage } });
  return candidate;
}

export async function deleteCandidateService(id: string, actorId?: string) {
  const candidate = await Candidate.findByIdAndDelete(id);
  if (!candidate) throw new AppError("Candidate not found.", 404);
  await writeAuditLog({ actorId, action: "DELETE", entityType: "CANDIDATE", entityId: id, summary: `Removed candidate ${candidate.firstName} ${candidate.lastName}.` });
  return { id };
}
