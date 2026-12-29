import Employee from "@/models/Employee";
import User from "@/models/User";
import Department from "@/models/Department";
import { writeAuditLog } from "@/services/audit/audit.service";
import { AppError } from "@/errors/appError";
import { UpdateEmployeeInput } from "@/schemas/employee.schema";

interface UpdateEmployeeServiceProps extends UpdateEmployeeInput {
  id: string;
  updatedBy: string;
  scopeCompanyId?: string;
}

const TRACKED_FIELDS: [string, string][] = [
  ["firstName", "First Name"],
  ["lastName", "Last Name"],
  ["email", "Email"],
  ["departmentId", "Department"],
  ["designation", "Designation"],
  ["joiningDate", "Joining Date"],
  ["salary", "Salary"],
  ["monthlyBonus", "Monthly Bonus"],
  ["attendanceBonus", "Attendance Bonus"],
  ["status", "Status"],
  ["phone", "Phone"],
  ["address", "Address"],
  ["emergencyContact", "Emergency Contact"],
  ["dateOfBirth", "Date of Birth"],
  ["gender", "Gender"],
];

export async function updateEmployeeService(data: UpdateEmployeeServiceProps) {
  const { id, updatedBy, scopeCompanyId, ...updateData } = data;

  const employee = await Employee.findById(id);
  if (!employee) {
    throw new AppError("Employee not found.", 404);
  }

  const oldDoc = await Employee.findById(id).populate("userId").lean();
  const oldUser = oldDoc?.userId as { firstName?: string; lastName?: string; email?: string; role?: string } | undefined;

  const updateFields: Record<string, unknown> = {
    ...updateData,
    updatedBy,
  };
  if (updateData.joiningDate) updateFields.joiningDate = new Date(updateData.joiningDate);
  if (updateData.status === "TERMINATED") updateFields.terminationDate = employee.terminationDate || new Date();
  else if (updateData.status === "ACTIVE") updateFields.terminationDate = null;
  if (updateData.employmentStage === "EXITED") {
    updateFields.status = "TERMINATED";
    updateFields.terminationDate = employee.terminationDate || new Date();
  }
  if (updateData.probationEndDate) updateFields.probationEndDate = new Date(updateData.probationEndDate);
  if (updateData.departmentId && !(await Department.exists({ _id: updateData.departmentId }))) {
    throw new AppError("Department not found.", 404);
  }
  if (updateData.managerId === "") updateFields.managerId = null;
  if (updateData.managerId) {
    if (updateData.managerId === id) throw new AppError("An employee cannot be their own manager.", 400);
    if (!(await Employee.exists({ _id: updateData.managerId, status: "ACTIVE" }))) {
      throw new AppError("Manager must be an active employee.", 400);
    }
  }
  if (updateData.dateOfBirth) updateFields.dateOfBirth = new Date(updateData.dateOfBirth);
  if (updateData.salary !== undefined) updateFields.salary = Number(updateData.salary);
  if (updateData.role && !["EMPLOYEE", "USER_EMPLOYEE"].includes(updateData.role)) {
    throw new AppError("Employee access must be Limited Employee or User Employee.", 400);
  }

  const history: Record<string, unknown>[] = [];
  const src: Record<string, unknown> = oldDoc ? oldDoc : {};
  for (const [key, label] of TRACKED_FIELDS) {
    const nv = (updateData as Record<string, unknown>)[key];
    if (nv === undefined) continue;
    let ov: unknown = src[key];
    if ((key === "firstName" || key === "lastName" || key === "email") && oldUser) {
      ov = oldUser[key as "firstName" | "lastName" | "email"];
    }
    const o = ov instanceof Date ? ov.toISOString() : ov != null ? String(ov) : "";
    const n = nv instanceof Date ? nv.toISOString() : String(nv);
    if (o !== n) {
      history.push({ field: label, oldValue: o, newValue: n, editedBy: updatedBy, editedAt: new Date() });
    }
  }
  if (updateData.role && oldUser?.role && updateData.role !== oldUser.role) {
    history.push({ field: "Account Access", oldValue: oldUser.role, newValue: updateData.role, editedBy: updatedBy, editedAt: new Date() });
  }

  if (updateData.firstName || updateData.lastName || updateData.email || updateData.phone !== undefined || updateData.role) {
    const userUpdate: Record<string, unknown> = { updatedBy };
    if (updateData.firstName) userUpdate.firstName = updateData.firstName;
    if (updateData.lastName) userUpdate.lastName = updateData.lastName;
    if (updateData.email) userUpdate.email = updateData.email;
    if (updateData.phone !== undefined) userUpdate.phone = updateData.phone;
    if (updateData.role) userUpdate.role = updateData.role;
    await User.findByIdAndUpdate(employee.userId, userUpdate);
  }

  // Build proper MongoDB update document — $set for fields, $push for array
  const updateDoc: Record<string, unknown> = { $set: updateFields };
  if (history.length > 0) {
    updateDoc.$push = { editHistory: { $each: history, $position: 0 } };
  }

  const updatedEmployee = await Employee.findByIdAndUpdate(id, updateDoc, { new: true })
    .populate("userId", "firstName lastName email profileImage role")
    .populate("departmentId", "name code")
    .populate("editHistory.editedBy", "firstName lastName email role");

  if (history.length) {
    await writeAuditLog({
      actorId: updatedBy,
      action: "UPDATE",
      entityType: "EMPLOYEE",
      entityId: id,
      summary: `Updated employee ${employee.employeeId}.`,
      before: Object.fromEntries(history.map((entry) => [entry.field, entry.oldValue])),
      after: Object.fromEntries(history.map((entry) => [entry.field, entry.newValue])),
    });
  }

  return updatedEmployee;
}
