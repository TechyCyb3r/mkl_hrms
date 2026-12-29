import Attendance from "@/models/Attendance";
import Employee from "@/models/Employee";
import { getPagination, getPaginationMeta } from "@/utils/pagination";

interface GetAttendanceOptions {
  page?: number;
  limit?: number;
  employeeId?: string;
  date?: string;
  month?: string;
  year?: string;
  status?: string;
  companyId?: string;
}

export async function getAttendanceService(options: GetAttendanceOptions) {
  const { page, limit, employeeId, date, month, year, status, companyId } = options;
  const { skip, limit: limitValue, page: pageValue } = getPagination({
    page,
    limit,
  });

  const query: Record<string, unknown> = {};
  if (companyId) {
    const employees = await Employee.find({ companyId }).select("_id").lean();
    const ids = employees.map((item) => item._id);
    query.employeeId = employeeId ? { $in: ids, $eq: employeeId } : { $in: ids };
  }

  if (employeeId) {
    if (!companyId) query.employeeId = employeeId;
  }

  if (date) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);
    query.date = { $gte: start, $lte: end };
  } else if (month && year) {
    const start = new Date(Number(year), Number(month) - 1, 1);
    const end = new Date(Number(year), Number(month), 0, 23, 59, 59, 999);
    query.date = { $gte: start, $lte: end };
  }

  if (status) {
    query.status = status;
  }

  const [items, total] = await Promise.all([
    Attendance.find(query)
      .populate({
        path: "employeeId",
        populate: {
          path: "userId",
          select: "firstName lastName email profileImage",
        },
      })
      .sort({ date: -1 })
      .skip(skip)
      .limit(limitValue)
      .lean(),
    Attendance.countDocuments(query),
  ]);

  return {
    items,
    pagination: getPaginationMeta(total, pageValue, limitValue),
  };
}
