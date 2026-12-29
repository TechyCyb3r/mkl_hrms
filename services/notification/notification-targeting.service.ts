import Employee from "@/models/Employee";
import User from "@/models/User";
import { AppError } from "@/errors/appError";
import { UserRole } from "@/constants/role";

export type NotificationTargetType = "EMPLOYEE" | "ALL_EMPLOYEES" | "ALL_ADMINS";

export async function resolveNotificationRecipients(
  target: { targetType: NotificationTargetType; targetUserId?: string },
  _actor?: { role?: string },
) {
  if (target.targetType === "EMPLOYEE") {
    if (!target.targetUserId) throw new AppError("Select an employee.", 400);
    const employeeExists = await Employee.exists({ userId: target.targetUserId });
    if (!employeeExists) throw new AppError("Employee not found.", 404);
    const user = await User.findOne({ _id: target.targetUserId, role: UserRole.EMPLOYEE, isActive: true })
      .select("_id email firstName lastName").lean();
    if (!user) throw new AppError("Employee account is inactive or unavailable.", 404);
    return [user];
  }
  const role = target.targetType === "ALL_ADMINS" ? UserRole.ADMIN : UserRole.EMPLOYEE;
  const users = await User.find({ role, isActive: true }).select("_id email firstName lastName").lean();
  if (!users.length) throw new AppError(role === UserRole.ADMIN ? "No active admins found." : "No active employees found.", 404);
  return users;
}
