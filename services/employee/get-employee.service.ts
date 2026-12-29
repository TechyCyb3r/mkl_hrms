import Employee from "@/models/Employee";
import { AppError } from "@/errors/appError";

export async function getEmployeeService(id: string, companyId?: string) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) query.companyId = companyId;
  const employee = await Employee.findOne(query)
    .populate("userId", "firstName lastName email profileImage role")
    .populate("departmentId", "name code")
    .populate("editHistory.editedBy", "firstName lastName email role")
    .lean();

  if (!employee) {
    throw new AppError("Employee not found.", 404);
  }

  return employee;
}
