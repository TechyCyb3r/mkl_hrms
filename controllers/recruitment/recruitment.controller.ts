import { NextRequest } from "next/server";

import {
  createRecruitmentSchema,
  updateRecruitmentSchema,
} from "@/schemas/module.schemas";
import {
  createRecruitmentService,
  getRecruitmentsService,
  getRecruitmentService,
  updateRecruitmentService,
  deleteRecruitmentService,
} from "@/services/recruitment/recruitment.service";

import { successResponse } from "@/utils/api-response";
import { AppError } from "@/errors/appError";
import { requireAuth, requireRole } from "@/lib/auth";
import { UserRole } from "@/constants/role";

export async function createRecruitmentController(req: NextRequest) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);
  const body = await req.json();
  const validation = createRecruitmentSchema.safeParse(body);
  if (!validation.success) throw new AppError("Validation failed.", 400);
  const rec = await createRecruitmentService(validation.data, user._id.toString());
  return successResponse("Recruitment post created successfully.", rec, 201);
}

export async function getRecruitmentsController(req: NextRequest) {
  const user = await requireAuth();
  const { searchParams } = new URL(req.url);
  const result = await getRecruitmentsService({
    page: Number(searchParams.get("page")) || undefined,
    limit: Number(searchParams.get("limit")) || undefined,
    search: searchParams.get("search") || undefined,
    status: searchParams.get("status") || undefined,
    departmentId: searchParams.get("departmentId") || undefined,
  });
  return successResponse("Recruitment posts fetched successfully.", result);
}

export async function getRecruitmentController(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const user = await requireAuth();
  const { id } = await props.params;
  const rec = await getRecruitmentService(id);
  return successResponse("Recruitment post fetched successfully.", rec);
}

export async function updateRecruitmentController(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);
  const { id } = await props.params;
  const body = await req.json();
  const validation = updateRecruitmentSchema.safeParse(body);
  if (!validation.success) throw new AppError("Validation failed.", 400);
  const rec = await updateRecruitmentService(id, validation.data, user._id.toString());
  return successResponse("Recruitment post updated successfully.", rec);
}

export async function deleteRecruitmentController(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);
  const { id } = await props.params;
  const result = await deleteRecruitmentService(id);
  return successResponse("Recruitment post deleted successfully.", result);
}
