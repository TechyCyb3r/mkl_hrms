import Employee from "@/models/Employee";
import User from "@/models/User";
import { AppError } from "@/errors/appError";
import { writeAuditLog } from "@/services/audit/audit.service";

export async function deleteEmployeeService(id: string, companyId?: string, actorId?: string) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) query.companyId = companyId;
  const employee = await Employee.findOne(query);
  if (!employee) {
    throw new AppError("Employee not found.", 404);
  }

  // Soft delete - deactivate user and employee
  await User.findByIdAndUpdate(employee.userId, { isActive: false, $inc: { tokenVersion: 1 } });
  await Employee.findByIdAndUpdate(id, { status: "INACTIVE" });
  await writeAuditLog({ companyId: employee.companyId?.toString(), actorId, action: "DEACTIVATE", entityType: "EMPLOYEE", entityId: id, summary: `Deactivated employee ${employee.employeeId}.` });

  return { id };
}
