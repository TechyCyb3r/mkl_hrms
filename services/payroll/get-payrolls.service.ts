import Payroll from "@/models/Payroll";
import Employee from "@/models/Employee";
import { getPagination, getPaginationMeta } from "@/utils/pagination";

interface GetPayrollsOptions {
  page?: number;
  limit?: number;
  employeeId?: string;
  month?: string;
  year?: number;
  status?: string;
  companyId?: string;
  publishedOnly?: boolean;
}

export async function getPayrollsService(options: GetPayrollsOptions) {
  const { page, limit, employeeId, month, year, status, companyId, publishedOnly } = options;
  const { skip, limit: limitValue, page: pageValue } = getPagination({
    page,
    limit,
  });

  const query: Record<string, unknown> = {};
  let scopedEmployeeIds: string[] | undefined;
  if (companyId) {
    const employees = await Employee.find({ companyId }).select("_id").lean();
    scopedEmployeeIds = employees.map((employee) => employee._id.toString());
    query.employeeId = { $in: scopedEmployeeIds };
  }

  if (employeeId) {
    if (scopedEmployeeIds) query.$and = [{ employeeId: { $in: scopedEmployeeIds } }, { employeeId }];
    else query.employeeId = employeeId;
  }

  if (month) {
    query.month = month;
  }

  if (year) {
    query.year = year;
  }

  if (publishedOnly && status === "DRAFT") {
    query.status = { $in: [] };
  } else if (publishedOnly && status) {
    query.status = { $in: [status].filter((value) => value === "GENERATED" || value === "PAID") };
  } else if (publishedOnly) {
    query.status = { $in: ["GENERATED", "PAID"] };
  } else if (status) {
    query.status = status;
  }

  const [items, total] = await Promise.all([
    Payroll.find(query)
      .populate({
        path: "employeeId",
        populate: [
          { path: "userId", select: "firstName lastName email profileImage role" },
          { path: "companyId", select: "name" },
          { path: "departmentId", select: "name" },
        ],
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitValue)
      .lean(),
    Payroll.countDocuments(query),
  ]);

  return {
    items,
    pagination: getPaginationMeta(total, pageValue, limitValue),
  };
}
