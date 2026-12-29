import Payroll from "@/models/Payroll";
import Employee from "@/models/Employee";
import WorkplacePolicy from "@/models/WorkplacePolicy";
import { DEFAULT_WORKPLACE_POLICY } from "@/services/admin/workplace-policy.service";
import { AppError } from "@/errors/appError";
import { writeAuditLog } from "@/services/audit/audit.service";

export async function addPayrollEarningService(
  id: string,
  earning: { label: string; amount: number; kind?: "EARNING" | "DEDUCTION" },
  actorId: string,
  scopeCompanyId?: string,
) {
  const payroll = await Payroll.findById(id);
  if (!payroll) throw new AppError("Payroll not found.", 404);
  if (payroll.status === "PAID") throw new AppError("Paid payroll cannot be changed.", 409);

  const employee = await Employee.findById(payroll.employeeId).select("_id").lean();
  if (!employee) throw new AppError("Payroll not found.", 404);

  const workplacePolicy = await WorkplacePolicy.findOne({}).lean();
  const policy = { ...DEFAULT_WORKPLACE_POLICY, ...workplacePolicy };
  const kind = earning.kind || "EARNING";
  const grossSalary = kind === "EARNING" ? Math.round(payroll.grossSalary + earning.amount) : payroll.grossSalary;
  const tax = kind === "EARNING" ? Math.round(grossSalary * policy.payrollDeductions.taxPercent / 100) : payroll.deductions.tax;
  const other = kind === "DEDUCTION" ? Math.round((payroll.deductions.other || 0) + earning.amount) : payroll.deductions.other || 0;
  if (kind === "EARNING") payroll.additionalEarnings = [...(payroll.additionalEarnings || []), { label: earning.label, amount: earning.amount }];
  else payroll.additionalDeductions = [...(payroll.additionalDeductions || []), { label: earning.label, amount: earning.amount }];
  payroll.grossSalary = grossSalary;
  payroll.deductions.tax = tax;
  payroll.deductions.other = other;
  payroll.netSalary = Math.max(0, Math.round(grossSalary - tax - payroll.deductions.providentFund - payroll.deductions.insurance - other));
  payroll.updatedAt = new Date();
  await payroll.save();

  await writeAuditLog({
    actorId,
    action: "UPDATE",
    entityType: "PAYROLL",
    entityId: payroll._id.toString(),
    summary: `Added ${kind.toLowerCase()} ${earning.label} to ${payroll.month}/${payroll.year} payroll.`,
    after: { ...earning, kind, grossSalary, tax, other, netSalary: payroll.netSalary },
  });
  return payroll;
}
