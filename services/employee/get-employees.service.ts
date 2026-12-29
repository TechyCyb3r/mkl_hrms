import Employee from "@/models/Employee";
import User from "@/models/User";
import { getPagination, getPaginationMeta } from "@/utils/pagination";

interface GetEmployeesOptions {
  page?: number;
  limit?: number;
  search?: string;
  departmentId?: string;
  status?: string;
  companyId?: string;
  employeeId?: string;
}

export async function getEmployeesService(options: GetEmployeesOptions) {
  const { page, limit, search, departmentId, status, companyId, employeeId } = options;
  const { skip, limit: limitValue, page: pageValue } = getPagination({
    page,
    limit,
  });

  const query: Record<string, unknown> = {};
  if (companyId) query.companyId = companyId;
  if (employeeId) query._id = employeeId;

  if (search) {
    const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const expression = new RegExp(safeSearch, "i");
    const matchingUserIds = await User.find({ $or: [{ firstName: expression }, { lastName: expression }, { email: expression }] }).distinct("_id");
    query.$or = [{ employeeId: expression }, { designation: expression }, { userId: { $in: matchingUserIds } }];
  }

  if (departmentId) {
    query.departmentId = departmentId;
  }

  if (status) {
    query.status = status;
  }

  const [items, total] = await Promise.all([
    Employee.find(query)
      .populate("userId", "firstName lastName email profileImage role")
      .populate("departmentId", "name code")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitValue)
      .lean(),
    Employee.countDocuments(query),
  ]);

  return {
    items,
    pagination: getPaginationMeta(total, pageValue, limitValue),
  };
}
