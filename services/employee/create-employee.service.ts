import User from "@/models/User";
import Employee from "@/models/Employee";
import Department from "@/models/Department";

import { AppError } from "@/errors/appError";
import { hashPassword } from "@/utils/hash";
import { sendEmail } from "@/lib/nodemailer";
import { credentialsEmailTemplate } from "@/utils/email/credentials.template";
import { CreateEmployeeInput } from "@/schemas/employee.schema";
import { writeAuditLog } from "@/services/audit/audit.service";

interface CreateEmployeeServiceProps extends CreateEmployeeInput {
  createdBy: string;
}

// Generate Employee ID in format: EMP0001, EMP0002, EMP0003...
export async function generateEmployeeId() {
  const lastEmployee = await Employee.findOne()
    .sort({ employeeId: -1 })
    .select("employeeId")
    .lean();

  let nextSequence = 1;

  if (lastEmployee?.employeeId) {
    const match = lastEmployee.employeeId.match(/^EMP(\d+)$/);
    if (match) {
      nextSequence = parseInt(match[1], 10) + 1;
    }
  }

  return `EMP${String(nextSequence).padStart(4, "0")}`;
}

// Generate secure temporary password
export function generateTemporaryPassword() {
  const upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const lower = "abcdefghijklmnopqrstuvwxyz";
  const numbers = "0123456789";
  const special = "!@#$%";

  const allChars = upper + lower + numbers + special;
  const length = 12;

  let password = "";
  // Ensure at least one from each category
  password += upper[Math.floor(Math.random() * upper.length)];
  password += lower[Math.floor(Math.random() * lower.length)];
  password += numbers[Math.floor(Math.random() * numbers.length)];
  password += special[Math.floor(Math.random() * special.length)];

  // Fill the rest
  for (let i = 4; i < length; i++) {
    password += allChars[Math.floor(Math.random() * allChars.length)];
  }

  // Shuffle
  return password
    .split("")
    .sort(() => Math.random() - 0.5)
    .join("");
}

export async function createEmployeeService(data: CreateEmployeeServiceProps) {
  const {
    firstName,
    lastName,
    email,
    departmentId,
    designation,
    joiningDate,
    salary,
    monthlyBonus,
    attendanceBonus,
    phone,
    address,
    emergencyContact,
    dateOfBirth,
    gender,
    status,
    createdBy,
  } = data;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError("Email already registered.", 409);
  }

  const department = await Department.findOne({
    _id: departmentId,
  });
  if (!department) {
    throw new AppError("Department not found.", 404);
  }

  if (data.managerId && !(await Employee.exists({ _id: data.managerId, status: "ACTIVE" }))) {
    throw new AppError("Manager must be an active employee.", 400);
  }

  // Auto-generate employee ID and temporary password
  const employeeId = await generateEmployeeId();
  const tempPassword = generateTemporaryPassword();
  const hashedPassword = await hashPassword(tempPassword);

  const user = await User.create({
    firstName,
    lastName,
    email,
    password: hashedPassword,
    isVerified: true,
    isActive: true,
    isFirstLogin: true,
    role: "EMPLOYEE",
    createdBy,
    updatedBy: createdBy,
  });

  const employee = await Employee.create({
    employeeId,
    userId: user._id,
    departmentId,
    designation,
    joiningDate: new Date(joiningDate),
    salary,
    monthlyBonus,
    attendanceBonus,
    status,
    phone,
    address,
    emergencyContact,
    dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
    gender,
    createdBy,
    updatedBy: createdBy,
  });
  await writeAuditLog({
    actorId: createdBy,
    action: "CREATE",
    entityType: "EMPLOYEE",
    entityId: employee._id.toString(),
    summary: `Created employee ${employeeId}.`,
    after: { employeeId, departmentId, designation, status: employee.status },
  });

  // Send credentials email to employee
  const fullName = `${firstName} ${lastName}`;
  const html = credentialsEmailTemplate({
    name: fullName,
    employeeId,
    email,
    password: tempPassword,
  });

  await sendEmail({
    to: email,
    subject: "Your HRMS Account Credentials",
    html,
  });

  return {
    employee,
    user: {
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
    },
    temporaryPassword: tempPassword,
  };
}
