import Notification from "@/models/Notification";
import { AppError } from "@/errors/appError";
import { getPagination, getPaginationMeta } from "@/utils/pagination";
import { CreateNotificationInput } from "@/schemas/module.schemas";
import { resolveNotificationRecipients } from "@/services/notification/notification-targeting.service";
import { sendNotificationEmail } from "@/utils/email/notification.template";

export async function getNotificationsService(
  userId: string,
  options: { page?: number; limit?: number; isRead?: boolean }
) {
  const { page, limit, isRead } = options;
  const { skip, limit: limitValue, page: pageValue } = getPagination({
    page,
    limit,
  });

  const query: Record<string, unknown> = { userId };

  if (isRead !== undefined) {
    query.isRead = isRead;
  }

  const [items, total] = await Promise.all([
    Notification.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitValue)
      .lean(),
    Notification.countDocuments(query),
  ]);

  return {
    items,
    pagination: getPaginationMeta(total, pageValue, limitValue),
  };
}

export async function createTargetedNotificationsService(
  data: CreateNotificationInput,
  actor: { role: string; companyId?: string },
) {
  const recipients = await resolveNotificationRecipients(data, actor);
  const created = await Notification.insertMany(recipients.map((recipient) => ({
    userId: recipient._id,
    title: data.title,
    message: data.message,
    type: data.type,
  })));
  await Promise.allSettled(recipients.map((recipient) => recipient.email
    ? sendNotificationEmail({ to: recipient.email, title: data.title, message: data.message, type: data.type })
    : Promise.resolve()));
  return { sent: created.length, targetType: data.targetType };
}

export async function markNotificationRead(id: string, userId: string) {
  const notification = await Notification.findOneAndUpdate(
    { _id: id, userId },
    { isRead: true },
    { new: true }
  );

  if (!notification) {
    throw new AppError("Notification not found.", 404);
  }

  return notification;
}

export async function markAllNotificationsRead(userId: string) {
  await Notification.updateMany({ userId, isRead: false }, { isRead: true });
  return { success: true };
}

export async function getUnreadCountService(userId: string) {
  return Notification.countDocuments({ userId, isRead: false });
}
