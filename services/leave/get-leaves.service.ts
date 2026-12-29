import Leave from "@/models/Leave";
import Employee from "@/models/Employee";
import { getPagination, getPaginationMeta } from "@/utils/pagination";

interface GetLeavesOptions {
  page?: number;
  limit?: number;
  employeeId?: string;
  status?: string;
  leaveType?: string;
  companyId?: string;
  employeeIds?: string[];
}

export async function getLeavesService(options: GetLeavesOptions) {
  const { page, limit, employeeId, status, leaveType, companyId, employeeIds } = options;
  const { skip, limit: limitValue, page: pageValue } = getPagination({
    page,
    limit,
  });

  const query: Record<string, unknown> = {};
  if (companyId) {
    const employees = await Employee.find({ companyId }).select("_id").lean();
    const ids = employees.map((item) => item._id);
    query.employeeId = { $in: ids };
  }
  if (employeeIds) query.$and = [{ employeeId: { $in: employeeIds } }];
  if (employeeId) query.$and = [...((query.$and as unknown[]) || []), { employeeId }];

  if (status) {
    query.status = status;
  }

  if (leaveType) {
    query.leaveType = leaveType;
  }

  const [items, total] = await Promise.all([
    Leave.find(query)
      .populate({
        path: "employeeId",
        populate: {
          path: "userId",
          select: "firstName lastName email profileImage",
        },
        select: "employeeId userId salary companyId departmentId designation",
      })
      .populate("approvedBy", "firstName lastName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitValue)
      .lean(),
    Leave.countDocuments(query),
  ]);

  return {
    items,
    pagination: getPaginationMeta(total, pageValue, limitValue),
  };
}
