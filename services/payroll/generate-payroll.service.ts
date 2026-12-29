import Payroll from "@/models/Payroll";
import Employee from "@/models/Employee";
import Notification from "@/models/Notification";
import { AppError } from "@/errors/appError";
import { sendNotificationEmail } from "@/utils/email/notification.template";
import { GeneratePayrollInput } from "@/schemas/module.schemas";
import { writeAuditLog } from "@/services/audit/audit.service";

interface GeneratePayrollServiceProps extends GeneratePayrollInput {
  generatedBy: string;
  scopeCompanyId?: string;
}

export async function generatePayrollService(data: GeneratePayrollServiceProps) {
  const {
    employeeId,
    month,
    year,
    basicSalary,
    allowances,
    deductions,
    generatedBy,
    scopeCompanyId,
  } = data;

  const employee = await Employee.findById(employeeId).populate(
    "userId",
    "firstName lastName email"
  );
  if (!employee) {
    throw new AppError("Employee not found.", 404);
  }
  if (scopeCompanyId && employee.companyId.toString() !== scopeCompanyId) {
    throw new AppError("Employee not found.", 404);
  }

  const existing = await Payroll.findOne({
    employeeId,
    month,
    year,
  });

  if (existing) {
    throw new AppError("Payroll already generated for this period.", 409);
  }

  const totalAllowances =
    (allowances.houseRent || 0) +
    (allowances.medical || 0) +
    (allowances.travel || 0) +
    (allowances.special || 0);

  const totalDeductions =
    (deductions.tax || 0) +
    (deductions.providentFund || 0) +
    (deductions.insurance || 0) +
    (deductions.other || 0);

  const grossSalary = basicSalary + totalAllowances;
  const netSalary = grossSalary - totalDeductions;

  const payroll = await Payroll.create({
    employeeId,
    month,
    year,
    basicSalary,
    allowances,
    deductions,
    grossSalary,
    netSalary,
    companyId: employee.companyId,
    bonus: { monthly: 0, attendance: 0 },
    attendanceSummary: undefined,
    generationSource: "MANUAL",
    status: "GENERATED",
    generatedBy,
  });
  await writeAuditLog({
    companyId: employee.companyId?.toString(),
    actorId: generatedBy,
    action: "GENERATE",
    entityType: "PAYROLL",
    entityId: payroll._id.toString(),
    summary: `Generated manual payroll for ${month}/${year}.`,
    after: { employeeId, grossSalary, netSalary },
  });

  const empUser = employee.userId as unknown as {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | undefined;

  // Notify employee
  if (empUser) {
    await Notification.create({
      userId: empUser._id,
      title: "Salary Slip Generated",
      message: `Your salary slip for ${month}/${year} is now available.`,
      type: "PAYROLL",
    });

    // Send email to the specific employee
    await sendNotificationEmail({
      to: empUser.email,
      title: "Salary Slip Generated",
      message: `Your salary slip for ${month}/${year} is now available. Net salary: ${netSalary}`,
      type: "PAYROLL",
    });
  }

  return payroll;
}
