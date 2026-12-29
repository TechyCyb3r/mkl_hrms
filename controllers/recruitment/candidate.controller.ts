import { NextRequest } from "next/server";
import { requireRole } from "@/lib/auth";
import { UserRole } from "@/constants/role";
import { AppError } from "@/errors/appError";
import { successResponse } from "@/utils/api-response";
import { createCandidateSchema, updateCandidateSchema } from "@/schemas/candidate.schema";
import { createCandidateService, deleteCandidateService, getCandidatesService, updateCandidateService } from "@/services/recruitment/candidate.service";

const HR_ROLES = [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR];

export async function getCandidatesController(req: NextRequest) {
  const user = await requireRole(HR_ROLES);
  const { searchParams } = new URL(req.url);
  const result = await getCandidatesService({
    page: Number(searchParams.get("page")) || undefined,
    limit: Number(searchParams.get("limit")) || undefined,
    recruitmentId: searchParams.get("recruitmentId") || undefined,
    stage: searchParams.get("stage") || undefined,
    search: searchParams.get("search") || undefined,
  });
  return successResponse("Candidates fetched successfully.", result);
}

export async function createCandidateController(req: NextRequest) {
  const user = await requireRole(HR_ROLES);
  const body = await req.json();
  const validation = createCandidateSchema.safeParse(body);
  if (!validation.success) throw new AppError(validation.error.issues.map((issue: { message: string }) => issue.message).join(" "), 400);
  const candidate = await createCandidateService(validation.data, user._id.toString());
  return successResponse("Candidate added successfully.", candidate, 201);
}

export async function updateCandidateController(req: NextRequest, id: string) {
  const user = await requireRole(HR_ROLES);
  const body = await req.json();
  const validation = updateCandidateSchema.safeParse(body);
  if (!validation.success) throw new AppError(validation.error.issues.map((issue: { message: string }) => issue.message).join(" "), 400);
  return successResponse("Candidate updated successfully.", await updateCandidateService(id, validation.data, user._id.toString()));
}

export async function deleteCandidateController(req: NextRequest, id: string) {
  const user = await requireRole(HR_ROLES);
  return successResponse("Candidate deleted successfully.", await deleteCandidateService(id, user._id.toString()));
}
