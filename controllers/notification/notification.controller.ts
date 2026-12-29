import { NextRequest } from "next/server";

import {
  createNotificationSchema,
  CreateNotificationInput,
} from "@/schemas/module.schemas";
import {
  createTargetedNotificationsService,
  getNotificationsService,
  markNotificationRead,
  markAllNotificationsRead,
  getUnreadCountService,
} from "@/services/notification/notification.service";

import { successResponse } from "@/utils/api-response";
import { requireAuth, requireRole } from "@/lib/auth";
import { UserRole } from "@/constants/role";
import { companyScope } from "@/lib/company-scope";
import { AppError } from "@/errors/appError";

export async function createNotificationController(req: NextRequest) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);
  const validation = createNotificationSchema.safeParse(await req.json());
  if (!validation.success) {
    const message = validation.error.issues.map((issue: { message: string }) => issue.message).join("; ");
    throw new AppError(message || "Invalid notification details.", 400);
  }
  const sent = await createTargetedNotificationsService(validation.data as CreateNotificationInput, {
    role: user.role,
    companyId: companyScope(user),
  });
  return successResponse(`Notification sent to ${sent.sent} recipient(s).`, sent, 201);
}

export async function getNotificationsController(req: NextRequest) {
  const user = await requireAuth();

  const { searchParams } = new URL(req.url);
  const isRead =
    searchParams.get("isRead") === "true"
      ? true
      : searchParams.get("isRead") === "false"
      ? false
      : undefined;

  const result = await getNotificationsService(user._id.toString(), {
    page: Number(searchParams.get("page")) || undefined,
    limit: Number(searchParams.get("limit")) || undefined,
    isRead,
  });

  return successResponse("Notifications fetched successfully.", result);
}

export async function markNotificationReadController(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const user = await requireAuth();

  const { id } = await props.params;
  const notification = await markNotificationRead(id, user._id.toString());

  return successResponse("Notification marked as read.", notification);
}

export async function markAllNotificationsReadController(req: NextRequest) {
  const user = await requireAuth();

  const result = await markAllNotificationsRead(user._id.toString());

  return successResponse("All notifications marked as read.", result);
}

export async function getUnreadCountController(req: NextRequest) {
  const user = await requireAuth();

  const count = await getUnreadCountService(user._id.toString());

  return successResponse("Unread count fetched.", { count });
}
