import { NextRequest } from "next/server";

import { AppError } from "@/errors/appError";

import { requireRole } from "@/lib/auth";
import { UserRole } from "@/constants/role";

import {
  createDesignationSchema,
  updateDesignationSchema,
} from "@/schemas/designation.schema";

import {
  createDesignationService,
  deleteDesignationService,
  getDesignationService,
  getDesignationsService,
  updateDesignationService,
} from "@/services/designation/designation.service";

import { successResponse } from "@/utils/api-response";

export async function getDesignationsController(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  const page = Number(searchParams.get("page")) || 1;
  const limit = Number(searchParams.get("limit")) || 10;
  const search = searchParams.get("search") || "";
  const departmentId = searchParams.get("departmentId") || undefined;

  const isActiveParam = searchParams.get("isActive");
  const isActive = isActiveParam === null ? undefined : isActiveParam === "true";

  const result = await getDesignationsService({
    page,
    limit,
    search,
    departmentId,
    isActive,
  });

  return successResponse("Designations fetched successfully.", result);
}

export async function getDesignationController(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const designation = await getDesignationService(id);
  return successResponse("Designation fetched successfully.", designation);
}

export async function createDesignationController(req: NextRequest) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);

  const body = await req.json();
  const validation = createDesignationSchema.safeParse(body);

  if (!validation.success) {
    throw new AppError("Validation failed.", 400);
  }

  const designation = await createDesignationService({
    ...validation.data,
    createdBy: user._id.toString(),
  });

  return successResponse("Designation created successfully.", designation, 201);
}

export async function updateDesignationController(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);

  const body = await req.json();
  const validation = updateDesignationSchema.safeParse(body);

  if (!validation.success) {
    throw new AppError("Validation failed.", 400);
  }

  const { id } = await params;

  const designation = await updateDesignationService(
    id,
    validation.data,
    user._id.toString()
  );

  return successResponse("Designation updated successfully.", designation);
}

export async function deleteDesignationController(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const designation = await deleteDesignationService(id);
  return successResponse("Designation deleted successfully.", designation);
}