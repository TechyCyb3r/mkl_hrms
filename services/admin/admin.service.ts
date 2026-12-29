import User from "@/models/User";
import Employee from "@/models/Employee";
import Department from "@/models/Department";

import { AppError } from "@/errors/appError";
import { hashPassword } from "@/utils/hash";
import { generateTemporaryPassword } from "@/services/employee/create-employee.service";
import { sendEmail } from "@/lib/nodemailer";
import { credentialsEmailTemplate } from "@/utils/email/credentials.template";
import { UserRole } from "@/constants/role";
import { generateEmployeeId } from "@/services/employee/create-employee.service";
import {
  CreateAdminInput,
  UpdateAdminInput,
} from "@/schemas/admin.schema";

// ---------- ADMINS ----------

export async function createAdminService(data: CreateAdminInput, createdBy: string) {
  const { firstName, lastName, email, role } = data;

  const existing = await User.findOne({ email });
  if (existing) throw new AppError("Email already registered.", 409);

  const tempPassword = generateTemporaryPassword();
  const hashedPassword = await hashPassword(tempPassword);

  const department = data.departmentId
    ? await Department.findOne({ _id: data.departmentId, isActive: true })
    : await Department.findOne({ isActive: true });
  if (!department) throw new AppError("Create a department before adding an admin.", 400);

  let user;
  try {
    user = await User.create({
      firstName,
      lastName,
      email,
      password: hashedPassword,
      role: role as UserRole,
      isVerified: true,
      isActive: true,
      isFirstLogin: true,
      createdBy,
      updatedBy: createdBy,
    });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
      throw new AppError("Email already registered.", 409);
    }
    throw error;
  }

  let employee;
  try {
    employee = await Employee.create({
      employeeId: await generateEmployeeId(),
      userId: user._id,
      departmentId: department._id,
      designation: data.designation || (role === "ADMIN" ? "Administrator" : role === "HR" ? "HR Administrator" : "Manager"),
      joiningDate: data.joiningDate ? new Date(data.joiningDate) : new Date(),
      salary: data.salary ?? 0,
      status: "ACTIVE",
      createdBy,
      updatedBy: createdBy,
    });
  } catch (error) {
    await User.deleteOne({ _id: user._id });
    throw error;
  }

  try {
    const delivery = await sendEmail({
      to: email,
      subject: "Your HRMS Admin Account Credentials",
      html: credentialsEmailTemplate({
        name: `${firstName} ${lastName}`,
        employeeId: "ADMIN",
        email,
        password: tempPassword,
        accountType: "ADMIN",
      }),
    });
    if (!delivery.success) throw new Error("Email provider rejected the message.");
  } catch (error) {
    await Employee.deleteOne({ _id: employee._id });
    await User.deleteOne({ _id: user._id });
    console.error("Admin credentials email failed; rolled back the new account.", error);
    throw new AppError("Admin could not be created because the credentials email failed. Check email settings and try again.", 502);
  }

  return {
    id: user._id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role,
    employeeId: employee.employeeId,
  };
}

export async function getAdminsService() {
  return User.find({
    role: { $in: [UserRole.ADMIN, UserRole.HR, UserRole.MANAGER] },
  })
    .select("-password")
    .sort({ createdAt: -1 })
    .lean();
}

export async function updateAdminService(id: string, data: UpdateAdminInput, updatedBy: string) {
  const user = await User.findByIdAndUpdate(id, { $set: { ...data, updatedBy }, $inc: { tokenVersion: 1 } }, { new: true, runValidators: true }).select("-password");
  if (!user) throw new AppError("Admin not found.", 404);
  return user;
}

export async function toggleAdminStatusService(id: string, updatedBy: string) {
  const user = await User.findById(id);
  if (!user) throw new AppError("Admin not found.", 404);
  user.isActive = !user.isActive;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  user.updatedBy = updatedBy;
  await user.save();
  await Employee.findOneAndUpdate(
    { userId: user._id },
    { status: user.isActive ? "ACTIVE" : "INACTIVE", updatedBy },
  );
  return { id: user._id, isActive: user.isActive };
}
