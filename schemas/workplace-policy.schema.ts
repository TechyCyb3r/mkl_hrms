import { z } from "zod";

const leaveBalancesSchema = z.object({
  CASUAL: z.coerce.number().min(0),
  SICK: z.coerce.number().min(0),
  EARNED: z.coerce.number().min(0),
  MATERNITY: z.coerce.number().min(0),
  PATERNITY: z.coerce.number().min(0),
});

const payrollDeductionsSchema = z.object({
  taxPercent: z.coerce.number().min(0).max(100),
  providentFundPercent: z.coerce.number().min(0).max(100),
  insuranceMonthly: z.coerce.number().min(0),
});

export const workplacePolicySchema = z.object({
  workWeekDays: z.array(z.coerce.number().int().min(0).max(6)).min(1).max(7),
  workHoursPerDay: z.coerce.number().min(1).max(24),
  checkInTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  checkOutTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  lateGraceMinutes: z.coerce.number().int().min(0).max(240),
  halfDayHours: z.coerce.number().min(1).max(23),
  leaveBalances: leaveBalancesSchema,
  payrollDeductions: payrollDeductionsSchema,
});

export type WorkplacePolicyInput = z.infer<typeof workplacePolicySchema>;
