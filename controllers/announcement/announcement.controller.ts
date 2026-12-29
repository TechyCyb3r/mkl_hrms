import { NextRequest } from "next/server";

import {
  createAnnouncementSchema,
  updateAnnouncementSchema,
} from "@/schemas/module.schemas";
import {
  createAnnouncementService,
  getAnnouncementsService,
  getAnnouncementService,
  updateAnnouncementService,
  deleteAnnouncementService,
} from "@/services/announcement/announcement.service";

import { successResponse } from "@/utils/api-response";
import { AppError } from "@/errors/appError";
import { requireAuth, requireRole } from "@/lib/auth";
import { UserRole } from "@/constants/role";
import { companyScope, requestedCompanyScope } from "@/lib/company-scope";

export async function createAnnouncementController(req: NextRequest) {
  const user = await requireRole([
    UserRole.SUPER_ADMIN,
    UserRole.ADMIN,
    UserRole.HR,
  ]);
  const scope = companyScope(user);

  const body = await req.json();
  const validation = createAnnouncementSchema.safeParse(body);

  if (!validation.success) {
    throw new AppError("Validation failed.", 400);
  }

  const announcement = await createAnnouncementService(
    validation.data,
    user._id.toString(),
    scope,
    user.role,
  );

  return successResponse("Announcement created successfully.", announcement, 201);
}

export async function getAnnouncementsController(req: NextRequest) {
  const user = await requireAuth();

  const { searchParams } = new URL(req.url);
  const scope = requestedCompanyScope(user, searchParams.get("companyId"));

  const result = await getAnnouncementsService({
    page: Number(searchParams.get("page")) || undefined,
    limit: Number(searchParams.get("limit")) || undefined,
    search: searchParams.get("search") || undefined,
    priority: searchParams.get("priority") || undefined,
    companyId: scope,
    userId: user._id.toString(),
    role: user.role,
  });

  return successResponse("Announcements fetched successfully.", result);
}

export async function getAnnouncementController(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const user = await requireAuth();

  const { id } = await props.params;
  const announcement = await getAnnouncementService(id, companyScope(user), user._id.toString(), user.role);

  return successResponse("Announcement fetched successfully.", announcement);
}

export async function updateAnnouncementController(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const user = await requireRole([
    UserRole.SUPER_ADMIN,
    UserRole.ADMIN,
    UserRole.HR,
  ]);
  const scope = companyScope(user);

  const { id } = await props.params;
  const body = await req.json();
  const validation = updateAnnouncementSchema.safeParse(body);

  if (!validation.success) {
    throw new AppError("Validation failed.", 400);
  }

  const announcement = await updateAnnouncementService(
    id,
    validation.data,
    user._id.toString(),
    scope,
    user.role
  );

  return successResponse("Announcement updated successfully.", announcement);
}

export async function deleteAnnouncementController(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const user = await requireRole([
    UserRole.SUPER_ADMIN,
    UserRole.ADMIN,
    UserRole.HR,
  ]);

  const { id } = await props.params;
  const result = await deleteAnnouncementService(id, companyScope(user));

  return successResponse("Announcement deleted successfully.", result);
}
