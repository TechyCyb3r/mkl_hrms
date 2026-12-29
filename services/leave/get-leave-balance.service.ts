import Leave from "@/models/Leave";
import Employee from "@/models/Employee";
import Holiday from "@/models/Holiday";
import WorkplacePolicy from "@/models/WorkplacePolicy";
import { DEFAULT_WORKPLACE_POLICY } from "@/services/admin/workplace-policy.service";
import { AppError } from "@/errors/appError";
import { LEAVE_BALANCE, LEAVE_TYPES } from "@/constants/app";

export async function getLeaveBalanceService(userId: string, year?: number) {
  const employee = await Employee.findOne({ userId });
  if (!employee) {
    throw new AppError("Employee record not found.", 404);
  }

  const currentYear = year || new Date().getFullYear();
  const policy = await WorkplacePolicy.findOne({}).lean();
  const startOfYear = new Date(currentYear, 0, 1);
  const endOfYear = new Date(currentYear, 11, 31, 23, 59, 59, 999);

  const leaves = await Leave.find({
    employeeId: employee._id,
    status: { $in: ["GRANTED", "GRANTED_AFTER_DAYS"] },
    fromDate: { $lte: endOfYear },
    toDate: { $gte: startOfYear },
  }).lean();
  const holidays = await Holiday.find({
    isActive: true,
    date: { $gte: startOfYear, $lte: endOfYear },
  }).select("date").lean();
  const holidayDays = new Set(holidays.map((holiday) => new Date(holiday.date).toDateString()));

  const balance: Record<string, { total: number; used: number; remaining: number }> = {};

  for (const type of Object.values(LEAVE_TYPES)) {
    const total = policy?.leaveBalances?.[type as keyof typeof policy.leaveBalances]
      ?? DEFAULT_WORKPLACE_POLICY.leaveBalances[type as keyof typeof DEFAULT_WORKPLACE_POLICY.leaveBalances]
      ?? LEAVE_BALANCE[type as keyof typeof LEAVE_BALANCE]
      ?? 0;

    const usedDays = leaves
      .filter((leave) => leave.leaveType === type)
      .reduce((sum, leave) => {
        if (
          leave.status === "GRANTED_AFTER_DAYS" &&
          leave.grantedDays !== undefined &&
          new Date(leave.fromDate).getFullYear() === currentYear
        ) return sum + leave.grantedDays;
        const start = new Date(Math.max(new Date(leave.fromDate).getTime(), startOfYear.getTime()));
        const end = new Date(Math.min(new Date(leave.toDate).getTime(), endOfYear.getTime()));
        let days = 0;
        for (const date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
          if (date.getDay() !== 0 && date.getDay() !== 6 && !holidayDays.has(date.toDateString())) days += 1;
        }
        return sum + days;
      }, 0);

    balance[type] = {
      total,
      used: usedDays,
      remaining: Math.max(total - usedDays, 0),
    };
  }

  return balance;
}
