import Announcement from "@/models/Announcement";
import Notification from "@/models/Notification";
import { AppError } from "@/errors/appError";
import { getPagination, getPaginationMeta } from "@/utils/pagination";
import { sendNotificationEmail } from "@/utils/email/notification.template";
import { resolveNotificationRecipients } from "@/services/notification/notification-targeting.service";
import { UserRole } from "@/constants/role";
import {
  CreateAnnouncementInput,
  UpdateAnnouncementInput,
} from "@/schemas/module.schemas";

export async function createAnnouncementService(
  data: CreateAnnouncementInput,
  userId: string,
  companyId?: string,
  role = UserRole.SUPER_ADMIN,
) {
  const recipients = await resolveNotificationRecipients(data);
  const announcement = await Announcement.create({
    ...data,
    createdBy: userId,
    updatedBy: userId,
  });

  try {
    const title = `New Announcement: ${announcement.title}`;
    await Notification.insertMany(recipients.map((recipient) => ({ userId: recipient._id, title, message: announcement.content, type: "ANNOUNCEMENT" })));
    await Promise.allSettled(recipients.map((recipient) => recipient.email
      ? sendNotificationEmail({ to: recipient.email, title, message: announcement.content, type: "ANNOUNCEMENT" })
      : Promise.resolve()));
  } catch (error) {
    console.error("Failed to send announcement notifications:", error);
  }

  return announcement;
}

export async function getAnnouncementsService(options: {
  page?: number;
  limit?: number;
  search?: string;
  priority?: string;
  companyId?: string;
  userId?: string;
  role?: string;
}) {
  const { page, limit, search, priority, companyId, userId, role } = options;
  const { skip, limit: limitValue, page: pageValue } = getPagination({
    page,
    limit,
  });

  const isEmployee = role === UserRole.EMPLOYEE;
  const employeeAudience = isEmployee ? {
    $or: [
      { targetType: "ALL_EMPLOYEES" },
      { targetType: { $exists: false } },
      ...(userId ? [{ targetType: "EMPLOYEE", targetUserId: userId }] : []),
    ],
  } : {};
  const query: Record<string, unknown> = { isActive: true, ...employeeAudience };

  if (search) {
    const searchFilter = [
      { title: { $regex: search, $options: "i" } },
      { content: { $regex: search, $options: "i" } },
    ];
    if (isEmployee) query.$and = [employeeAudience, { $or: searchFilter }];
    else query.$or = searchFilter;
  }

  if (priority) {
    query.priority = priority;
  }

  const [items, total] = await Promise.all([
    Announcement.find(query)
      .populate("createdBy", "firstName lastName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitValue)
      .lean(),
    Announcement.countDocuments(query),
  ]);

  return {
    items,
    pagination: getPaginationMeta(total, pageValue, limitValue),
  };
}

export async function getAnnouncementService(id: string, companyId?: string, userId?: string, role?: string) {
  const query: Record<string, unknown> = { _id: id };
  if (role === UserRole.EMPLOYEE) {
    query.$or = [
      { targetType: "ALL_EMPLOYEES" },
      { targetType: { $exists: false } },
      ...(userId ? [{ targetType: "EMPLOYEE", targetUserId: userId }] : []),
    ];
  }
  const announcement = await Announcement.findOne(query).lean();
  if (!announcement) {
    throw new AppError("Announcement not found.", 404);
  }
  return announcement;
}

export async function updateAnnouncementService(
  id: string,
  data: UpdateAnnouncementInput,
  userId: string
  ,companyId?: string,
  role = UserRole.SUPER_ADMIN
) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) query.companyId = companyId;
  const announcement = await Announcement.findOne(query);

  if (!announcement) {
    throw new AppError("Announcement not found.", 404);
  }

  const targetType = data.targetType || announcement.targetType || "ALL_EMPLOYEES";
  const targetUserId = data.targetUserId || announcement.targetUserId?.toString() || undefined;
  await resolveNotificationRecipients({ targetType, targetUserId });
  Object.assign(announcement, data, {
    targetType,
    targetUserId: targetType === "EMPLOYEE" ? targetUserId : undefined,
    updatedBy: userId,
  });
  await announcement.save();
  return announcement;
}

export async function deleteAnnouncementService(id: string, companyId?: string) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) query.companyId = companyId;
  const announcement = await Announcement.findOneAndUpdate(query, {
    isActive: false,
  });
  if (!announcement) {
    throw new AppError("Announcement not found.", 404);
  }
  return { id };
}
