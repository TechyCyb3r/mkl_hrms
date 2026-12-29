import { NextRequest } from "next/server";

import {
  createAdminSchema,
  updateAdminSchema,
} from "@/schemas/admin.schema";
import {
  createAdminService,
  getAdminsService,
  updateAdminService,
  toggleAdminStatusService,
} from "@/services/admin/admin.service";

import { successResponse } from "@/utils/api-response";
import { AppError } from "@/errors/appError";
import { requireRole } from "@/lib/auth";
import { UserRole } from "@/constants/role";

// ---------- ADMINS ----------

export async function createAdminController(req: NextRequest) {
  const user = await requireRole([UserRole.SUPER_ADMIN]);

  const body = await req.json();
  const validation = createAdminSchema.safeParse(body);

  if (!validation.success) {
    throw new AppError("Validation failed.", 400);
  }

  const result = await createAdminService(
    validation.data,
    user._id.toString()
  );

  return successResponse("Admin created successfully.", result, 201);
}

export async function getAdminsController() {
  const user = await requireRole([UserRole.SUPER_ADMIN]);

  const result = await getAdminsService();

  return successResponse("Admins fetched successfully.", result);
}

export async function updateAdminController(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const user = await requireRole([UserRole.SUPER_ADMIN]);
  const { id } = await props.params;
  const body = await req.json();
  const validation = updateAdminSchema.safeParse(body);
  if (!validation.success) throw new AppError("Validation failed.", 400);
  const result = await updateAdminService(id, validation.data, user._id.toString());
  return successResponse("Admin updated successfully.", result);
}

export async function toggleAdminStatusController(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const user = await requireRole([UserRole.SUPER_ADMIN]);
  const { id } = await props.params;
  const result = await toggleAdminStatusService(id, user._id.toString());
  return successResponse("Admin status updated successfully.", result);
}
