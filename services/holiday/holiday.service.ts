import Holiday from "@/models/Holiday";
import Employee from "@/models/Employee";
import { AppError } from "@/errors/appError";
import { getPagination, getPaginationMeta } from "@/utils/pagination";
import { sendNotificationEmail } from "@/utils/email/notification.template";
import {
  CreateHolidayInput,
  UpdateHolidayInput,
} from "@/schemas/module.schemas";

export async function createHolidayService(
  data: CreateHolidayInput,
  userId: string,
  companyId?: string,
) {
  const holiday = await Holiday.create({
    ...data,
    companyId,
    date: new Date(data.date),
    createdBy: userId,
    updatedBy: userId,
  });

  // Notify all active employees about the new holiday via email
  try {
    const employees = await Employee.find({ status: "ACTIVE", ...(companyId ? { companyId } : {}) }).populate(
      "userId",
      "firstName lastName email"
    );

    const fmt = (x: Date) =>
      x.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });

    const title = "New Holiday Added";
    const message = `We are pleased to inform you that ${holiday.name} has been added as a ${holiday.type} holiday on ${fmt(holiday.date)}${
      holiday.description ? ` - ${holiday.description}` : ""
    }. Please plan accordingly.`;

    await Promise.all(
      employees
        .map((emp) => emp.userId)
        .filter((u): u is { email: string } => !!u?.email)
        .map((u) =>
          sendNotificationEmail({
            to: u.email,
            title,
            message,
            type: "HOLIDAY",
          })
        )
    );
  } catch (error) {
    console.error("Failed to send holiday notification emails:", error);
  }

  return holiday;
}

export async function getHolidaysService(options: {
  page?: number;
  limit?: number;
  search?: string;
  year?: number;
  companyId?: string;
}) {
  const { page, limit, search, year, companyId } = options;
  const { skip, limit: limitValue, page: pageValue } = getPagination({
    page,
    limit,
  });

  const companyFilter = companyId
    ? { $or: [{ companyId }, { companyId: { $exists: false } }] }
    : {};
  const query: Record<string, unknown> = { ...companyFilter };

  if (search) {
    if (companyId) query.$and = [companyFilter, { name: { $regex: search, $options: "i" } }];
    else query.name = { $regex: search, $options: "i" };
  }

  if (year) {
    const start = new Date(year, 0, 1);
    const end = new Date(year, 11, 31, 23, 59, 59, 999);
    query.date = { $gte: start, $lte: end };
  }

  const [items, total] = await Promise.all([
    Holiday.find(query).sort({ date: 1 }).skip(skip).limit(limitValue).lean(),
    Holiday.countDocuments(query),
  ]);

  return {
    items,
    pagination: getPaginationMeta(total, pageValue, limitValue),
  };
}

export async function getHolidayService(id: string, companyId?: string) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) query.$or = [{ companyId }, { companyId: { $exists: false } }];
  const holiday = await Holiday.findOne(query).lean();
  if (!holiday) {
    throw new AppError("Holiday not found.", 404);
  }
  return holiday;
}

export async function updateHolidayService(
  id: string,
  data: UpdateHolidayInput,
  userId: string,
  companyId?: string,
) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) query.companyId = companyId;
  const holiday = await Holiday.findOneAndUpdate(
    query,
    {
      ...data,
      ...(data.date ? { date: new Date(data.date) } : {}),
      updatedBy: userId,
    },
    { new: true }
  );

  if (!holiday) {
    throw new AppError("Holiday not found.", 404);
  }

  return holiday;
}

export async function deleteHolidayService(id: string, companyId?: string) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) query.companyId = companyId;
  const holiday = await Holiday.findOneAndUpdate(query, { isActive: false });
  if (!holiday) {
    throw new AppError("Holiday not found.", 404);
  }
  return { id };
}
