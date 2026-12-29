import Attendance from "@/models/Attendance";
import Employee from "@/models/Employee";
import Holiday from "@/models/Holiday";
import Leave from "@/models/Leave";
import Notification from "@/models/Notification";
import Payroll from "@/models/Payroll";
import User from "@/models/User";
import WorkplacePolicy from "@/models/WorkplacePolicy";
import { DEFAULT_WORKPLACE_POLICY } from "@/services/admin/workplace-policy.service";
import { sendNotificationEmail } from "@/utils/email/notification.template";
import { writeAuditLog } from "@/services/audit/audit.service";

const MONTHS = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
export interface AdditionalEarning { label: string; amount: number }

function dayKey(date: Date) {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function indiaTodayKey(date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: string) => Number(parts.find((item) => item.type === type)?.value);
  return Date.UTC(part("year"), part("month") - 1, part("day"));
}

function dateFromKey(key: number) { return new Date(key); }

function getWorkingDays(start: Date, end: Date, holidays: Set<number>, workWeekDays: Set<number>) {
  const days: Date[] = [];
  for (let cursor = new Date(start); dayKey(cursor) <= dayKey(end); cursor.setUTCDate(cursor.getUTCDate() + 1)) {
    if (workWeekDays.has(cursor.getUTCDay()) && !holidays.has(dayKey(cursor))) days.push(new Date(cursor));
  }
  return days;
}

function roundMoney(amount: number) { return Math.round(amount + Number.EPSILON); }
function roundDays(amount: number) { return Math.round((amount + Number.EPSILON) * 100) / 100; }

export async function runMonthlyPayrollService(
  period: Date,
  generatedBy?: string,
  options: { scopeCompanyId?: string; employeeId?: string; additionalEarnings?: AdditionalEarning[]; additionalDeductions?: AdditionalEarning[]; basicSalaryOverride?: number; dryRun?: boolean } = {},
) {
  const year = period.getUTCFullYear();
  const monthIndex = period.getUTCMonth();
  const month = MONTHS[monthIndex];
  const monthStart = new Date(Date.UTC(year, monthIndex, 1));
  const monthEnd = new Date(Date.UTC(year, monthIndex + 1, 0, 23, 59, 59, 999));
  const monthDays = monthEnd.getUTCDate();
  const now = new Date();
  const projectionThroughToday = Boolean(options.dryRun && monthStart <= now && monthEnd > now);
  const todayKey = indiaTodayKey(now);
  const employeeQuery: Record<string, unknown> = {
    joiningDate: { $lte: monthEnd },
    $or: [
      { status: "ACTIVE" },
      { status: "TERMINATED", terminationDate: { $gte: monthStart } },
    ],
  };
  if (options.employeeId) employeeQuery._id = options.employeeId;

  const [employees, holidaysForMonth, policyRecord] = await Promise.all([
    Employee.find(employeeQuery).lean(),
    Holiday.find({ isActive: true, date: { $gte: monthStart, $lte: monthEnd } }).select("date").lean(),
    WorkplacePolicy.findOne({}).lean(),
  ]);
  const results: { month: string; year: number; monthDays: number; generated: number; alreadyGenerated: number; skippedNoAttendance: number; skippedNoCompany: number; preview?: Record<string, unknown> | null } = { month, year, monthDays, generated: 0, alreadyGenerated: 0, skippedNoAttendance: 0, skippedNoCompany: 0 };

  for (const employee of employees) {
    const existing = await Payroll.exists({ employeeId: employee._id, month, year });
    if (existing && !options.dryRun) { results.alreadyGenerated += 1; continue; }

    const policy = { ...DEFAULT_WORKPLACE_POLICY, ...policyRecord };
    const workWeekDays = new Set<number>(policy.workWeekDays as number[]);
    const holidays = new Set(holidaysForMonth.map((item) => dayKey(new Date(item.date))));
    const employedStartKey = Math.max(dayKey(monthStart), dayKey(new Date(employee.joiningDate)));
    const employedEndKey = Math.min(dayKey(monthEnd), employee.terminationDate ? dayKey(new Date(employee.terminationDate)) : dayKey(monthEnd));
    if (employedEndKey < employedStartKey) continue;
    const employedCalendarDays = Math.floor((employedEndKey - employedStartKey) / 86_400_000) + 1;
    const monthStartKey = dayKey(monthStart);
    const monthEndKey = dayKey(monthEnd);
    const monthWorkingDates = getWorkingDays(monthStart, dateFromKey(monthEndKey), holidays, workWeekDays);
    const preJoinAbsentDays = Math.max(0, Math.floor((Math.min(employedStartKey, monthEndKey + 86_400_000) - monthStartKey) / 86_400_000));
    const postExitAbsentDays = Math.max(0, Math.floor((monthEndKey - Math.max(employedEndKey, monthStartKey - 86_400_000)) / 86_400_000));
    const outsideEmploymentDays = Math.max(0, monthDays - employedCalendarDays);

    const [attendance, approvedLeaves] = await Promise.all([
      Attendance.find({ employeeId: employee._id, date: { $gte: monthStart, $lte: monthEnd } }).select("date status").lean(),
      Leave.find({
        employeeId: employee._id,
        status: { $in: ["GRANTED", "GRANTED_AFTER_DAYS"] },
        fromDate: { $lte: monthEnd },
        toDate: { $gte: monthStart },
      }).select("leaveType fromDate toDate grantedDays paidDays").lean(),
    ]);

    const attendanceByDay = new Map(attendance.map((record) => [dayKey(new Date(record.date)), record.status]));
    const leaveByDay = new Map<number, "PAID" | "UNPAID">();
    for (const leave of approvedLeaves) {
      const leaveDates = getWorkingDays(new Date(leave.fromDate), new Date(leave.toDate), holidays, workWeekDays);
      const grantedLimit = leave.grantedDays === undefined ? leaveDates.length : Math.min(leaveDates.length, leave.grantedDays);
      const paidLimit = leave.leaveType === "UNPAID" ? 0 : Math.min(grantedLimit, leave.paidDays === undefined ? grantedLimit : leave.paidDays);
      leaveDates.forEach((date, index) => {
        const key = dayKey(date);
        if (key < employedStartKey || key > employedEndKey || index >= grantedLimit || attendanceByDay.has(key)) return;
        leaveByDay.set(key, index < paidLimit ? "PAID" : "UNPAID");
      });
    }

    let presentDays = 0;
    let halfDays = 0;
    let attendanceAbsentDays = 0;
    let paidLeaveDays = 0;
    let unpaidLeaveDays = 0;
    let unrecordedDays = 0;
    let bonusEligible = true;
    if (outsideEmploymentDays > 0) bonusEligible = false;
    const attendanceDuringEmployment = attendance.some((record) => {
      const key = dayKey(new Date(record.date));
      return key >= employedStartKey && key <= employedEndKey;
    });
    const noAttendanceData = !attendanceDuringEmployment && leaveByDay.size === 0;
    for (const date of monthWorkingDates) {
      const key = dayKey(date);
      if (key < employedStartKey || key > employedEndKey) continue;
      if (projectionThroughToday && key > todayKey) continue;
      const status = attendanceByDay.get(key);
      const leave = leaveByDay.get(key);
      if (status === "PRESENT") presentDays += 1;
      else if (status === "HALF_DAY") { halfDays += 1; bonusEligible = false; }
      else if (status === "ABSENT") { attendanceAbsentDays += 1; bonusEligible = false; }
      else if (status === "LEAVE" || leave === "PAID") paidLeaveDays += 1;
      else if (leave === "UNPAID") { unpaidLeaveDays += 1; bonusEligible = false; }
      else if (options.dryRun && noAttendanceData && !projectionThroughToday) continue;
      else if (projectionThroughToday && key === todayKey) continue;
      else { attendanceAbsentDays += 1; unrecordedDays += 1; bonusEligible = false; }
    }

    // No attendance records and no approved leave usually means this period has not been tracked yet.
    if (noAttendanceData && !projectionThroughToday && !options.dryRun) {
      results.skippedNoAttendance += 1;
      continue;
    }

    // Calendar days are the divisor. For an in-progress preview, future calendar days have not accrued yet.
    const accruedEndKey = projectionThroughToday ? Math.min(todayKey, monthEndKey) : monthEndKey;
    const accruedEmploymentEndKey = Math.min(employedEndKey, accruedEndKey);
    const accruedEmploymentDays = accruedEmploymentEndKey >= employedStartKey
      ? Math.floor((accruedEmploymentEndKey - employedStartKey) / 86_400_000) + 1
      : 0;
    const accruedCalendarDays = Math.max(0, Math.floor((accruedEndKey - monthStartKey) / 86_400_000) + 1);
    const outsideEmploymentAccruedDays = Math.max(0, accruedCalendarDays - accruedEmploymentDays);
    const payableDays = Math.max(0, roundDays(accruedEmploymentDays - attendanceAbsentDays - unpaidLeaveDays - halfDays * 0.5));
    const absentDays = outsideEmploymentAccruedDays + attendanceAbsentDays;
    const monthlySalary = employee.salary / 12;
    const prorata = payableDays / monthDays;
    const basicSalary = options.employeeId && options.basicSalaryOverride !== undefined
      ? roundMoney(options.basicSalaryOverride)
      : roundMoney(monthlySalary * prorata);
    const monthlyBonus = roundMoney((employee.monthlyBonus ?? 0) * prorata);
    const attendanceBonus = roundMoney(
      bonusEligible && !(options.dryRun && noAttendanceData)
        ? (employee.attendanceBonus ?? 0)
        : 0,
    );
    const additionalEarnings = options.employeeId
      ? (options.additionalEarnings || []).map((earning) => ({ ...earning, amount: roundMoney(earning.amount) }))
      : [];
    const additionalDeductions = options.employeeId
      ? (options.additionalDeductions || []).map((deduction) => ({ ...deduction, amount: roundMoney(deduction.amount) }))
      : [];
    const additionalTotal = additionalEarnings.reduce((sum, item) => sum + item.amount, 0);
    const additionalDeductionTotal = additionalDeductions.reduce((sum, item) => sum + item.amount, 0);
    const grossSalary = roundMoney(basicSalary + monthlyBonus + attendanceBonus + additionalTotal);
    const tax = roundMoney(grossSalary * policy.payrollDeductions.taxPercent / 100);
    const providentFund = roundMoney(basicSalary * policy.payrollDeductions.providentFundPercent / 100);
    const insurance = roundMoney(policy.payrollDeductions.insuranceMonthly * prorata);
    let deductionCap = grossSalary;
    const taxDeduction = Math.min(tax, deductionCap); deductionCap -= taxDeduction;
    const providentFundDeduction = Math.min(providentFund, deductionCap); deductionCap -= providentFundDeduction;
    const insuranceDeduction = Math.min(insurance, deductionCap);
    const netSalary = Math.max(0, roundMoney(grossSalary - taxDeduction - providentFundDeduction - insuranceDeduction - additionalDeductionTotal));

    const attendanceSummary = {
      calendarDays: monthDays,
      workingDays: monthWorkingDates.length,
      employedWorkingDays: monthWorkingDates.filter((date) => {
        const key = dayKey(date);
        return key >= employedStartKey && key <= employedEndKey;
      }).length,
      payableDays,
      presentDays,
      halfDays,
      absentDays,
      preJoinAbsentDays,
      postExitAbsentDays,
      paidLeaveDays,
      unpaidLeaveDays,
      unrecordedDays,
    };
    if (options.dryRun) {
      results.preview = {
        isProjection: projectionThroughToday,
        basicSalary,
        bonus: { monthly: monthlyBonus, attendance: attendanceBonus },
        additionalEarnings,
        additionalDeductions,
        attendanceSummary,
        grossSalary,
        deductions: { tax: taxDeduction, providentFund: providentFundDeduction, insurance: insuranceDeduction, other: additionalDeductionTotal },
        netSalary,
      };
      continue;
    }

    try {
      const payroll = await Payroll.create({
        employeeId: employee._id,
        month,
        year,
        basicSalary,
        allowances: { houseRent: 0, medical: 0, travel: 0, special: 0 },
        deductions: { tax: taxDeduction, providentFund: providentFundDeduction, insurance: insuranceDeduction, other: additionalDeductionTotal },
        bonus: { monthly: monthlyBonus, attendance: attendanceBonus },
        additionalEarnings,
        additionalDeductions,
        attendanceSummary,
        grossSalary,
        netSalary,
        status: "GENERATED",
        generationSource: "AUTOMATIC",
        generatedBy,
      });
      await writeAuditLog({
        actorId: generatedBy,
        action: "GENERATE",
        entityType: "PAYROLL",
        entityId: payroll._id.toString(),
        summary: `Automatically generated payroll for ${month}/${year}.`,
        after: { employeeId: employee._id.toString(), monthDays, payableDays, basicSalary, grossSalary, netSalary, additionalEarnings, additionalDeductions },
      });
      results.generated += 1;
      const message = `Your salary slip for ${month}/${year} is now available. Net salary: ${netSalary}`;
      const user = await User.findById(employee.userId).select("email").lean();
      await Promise.all([
        Notification.create({ userId: employee.userId, title: "Salary Slip Generated", message, type: "PAYROLL" }),
        user?.email ? sendNotificationEmail({ to: user.email, title: "Salary Slip Generated", message, type: "PAYROLL" }) : Promise.resolve(),
      ]).catch((error) => console.error("Payroll notification failed:", error));
    } catch (error) {
      if ((error as { code?: number })?.code === 11000) results.alreadyGenerated += 1;
      else throw error;
    }
  }

  return results;
}
