import WorkplacePolicy from "@/models/WorkplacePolicy";
import { WorkplacePolicyInput } from "@/schemas/workplace-policy.schema";
import { writeAuditLog } from "@/services/audit/audit.service";

export const DEFAULT_WORKPLACE_POLICY: WorkplacePolicyInput = {
  workWeekDays: [1, 2, 3, 4, 5],
  workHoursPerDay: 8,
  checkInTime: "09:00",
  checkOutTime: "18:00",
  lateGraceMinutes: 15,
  halfDayHours: 4,
  leaveBalances: { CASUAL: 12, SICK: 10, EARNED: 15, MATERNITY: 90, PATERNITY: 15 },
  payrollDeductions: { taxPercent: 0, providentFundPercent: 0, insuranceMonthly: 0 },
};

export async function getWorkplacePolicyService() {
  const policy = await WorkplacePolicy.findOne({}).lean();
  return policy ? { ...DEFAULT_WORKPLACE_POLICY, ...policy } : { ...DEFAULT_WORKPLACE_POLICY };
}

export async function updateWorkplacePolicyService(data: WorkplacePolicyInput, updatedBy: string) {
  const oldPolicy = await WorkplacePolicy.findOne({}).lean();
  const policy = await WorkplacePolicy.findOneAndUpdate(
    {},
    { ...data, updatedBy },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  ).lean();
  await writeAuditLog({ actorId: updatedBy, action: oldPolicy ? "UPDATE" : "CREATE", entityType: "WORKPLACE_POLICY", entityId: String(policy?._id), summary: `${oldPolicy ? "Updated" : "Created"} workplace policy.`, before: oldPolicy ? { payrollDeductions: oldPolicy.payrollDeductions, workWeekDays: oldPolicy.workWeekDays } : undefined, after: { payrollDeductions: data.payrollDeductions, workWeekDays: data.workWeekDays } });
  return policy;
}
