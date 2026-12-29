import Employee from "@/models/Employee";
import Leave from "@/models/Leave";
import Holiday from "@/models/Holiday";
import WorkplacePolicy from "@/models/WorkplacePolicy";
import { DEFAULT_WORKPLACE_POLICY } from "@/services/admin/workplace-policy.service";

function dateKey(date: Date) { return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()); }
function workingDays(from: Date, to: Date, weekDays: Set<number>, holidays: Set<number>) {
  let count = 0;
  for (let date = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate())); date <= to; date.setUTCDate(date.getUTCDate() + 1)) {
    if (weekDays.has(date.getUTCDay()) && !holidays.has(dateKey(date))) count += 1;
  }
  return count;
}

export async function estimateLeaveSalary(employeeId: string, leaveType: "CASUAL" | "SICK" | "EARNED" | "MATERNITY" | "PATERNITY" | "UNPAID", fromDate: Date, toDate: Date, excludeLeaveId?: string, maxPaidDays?: number) {
  const employee = await Employee.findById(employeeId).select("salary").lean();
  if (!employee) return { requestedWorkingDays: 0, paidDays: 0, unpaidDays: 0, dailySalaryRate: 0, salaryDeductionEstimate: 0 };
  const policy = await WorkplacePolicy.findOne({}).lean();
  const workWeekDays = new Set<number>(policy?.workWeekDays || DEFAULT_WORKPLACE_POLICY.workWeekDays);
  const yearStart = new Date(Date.UTC(fromDate.getUTCFullYear(), 0, 1));
  const yearEnd = new Date(Date.UTC(fromDate.getUTCFullYear(), 11, 31, 23, 59, 59, 999));
  const holidays = await Holiday.find({ isActive: true, date: { $gte: yearStart, $lte: yearEnd } }).select("date").lean();
  const holidayDays = new Set(holidays.map((holiday) => dateKey(new Date(holiday.date))));
  const requestedWorkingDays = workingDays(fromDate, toDate, workWeekDays, holidayDays);
  const typeBalance = leaveType === "UNPAID" ? 0 : Number(policy?.leaveBalances?.[leaveType as keyof typeof DEFAULT_WORKPLACE_POLICY.leaveBalances] ?? DEFAULT_WORKPLACE_POLICY.leaveBalances[leaveType as keyof typeof DEFAULT_WORKPLACE_POLICY.leaveBalances] ?? 0);
  const priorLeaves = await Leave.find({ employeeId, leaveType, status: { $in: ["PENDING", "GRANTED", "GRANTED_AFTER_DAYS"] }, fromDate: { $gte: yearStart, $lte: yearEnd }, ...(excludeLeaveId ? { _id: { $ne: excludeLeaveId } } : {}) }).select("fromDate toDate grantedDays status paidDays").lean();
  const used = priorLeaves.reduce((total, leave) => total + (leave.status === "PENDING" ? (leave.paidDays || 0) : leave.status === "GRANTED_AFTER_DAYS" && leave.grantedDays != null ? leave.grantedDays : workingDays(new Date(leave.fromDate), new Date(leave.toDate), workWeekDays, holidayDays)), 0);
  const paidDays = Math.min(requestedWorkingDays, maxPaidDays ?? requestedWorkingDays, Math.max(typeBalance - used, 0));
  const unpaidDays = Math.max(requestedWorkingDays - paidDays, 0);
  const monthStart = new Date(Date.UTC(fromDate.getUTCFullYear(), fromDate.getUTCMonth(), 1));
  const monthEnd = new Date(Date.UTC(fromDate.getUTCFullYear(), fromDate.getUTCMonth() + 1, 0));
  const workingDaysInMonth = Math.max(workingDays(monthStart, monthEnd, workWeekDays, holidayDays), 1);
  const dailySalaryRate = Math.round((employee.salary / 12 / workingDaysInMonth) * 100) / 100;
  return { requestedWorkingDays, paidDays, unpaidDays, dailySalaryRate, salaryDeductionEstimate: Math.round(dailySalaryRate * unpaidDays * 100) / 100 };
}
