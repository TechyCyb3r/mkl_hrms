import User from "@/models/User";
import Employee from "@/models/Employee";
import { AppError } from "@/errors/appError";
import { UpdateProfileInput } from "@/schemas/auth.schema";

interface UpdateProfileServiceProps extends UpdateProfileInput {
  userId: string;
}

export async function updateProfileService({
  userId,
  firstName,
  lastName,
  phone,
  address,
  emergencyContact,
  dateOfBirth,
  gender,
}: UpdateProfileServiceProps) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found.", 404);
  }

  // Update User record (name, phone live on User)
  const userUpdate: Record<string, unknown> = { updatedBy: userId };
  if (firstName !== undefined) userUpdate.firstName = firstName;
  if (lastName !== undefined) userUpdate.lastName = lastName;
  if (phone !== undefined) userUpdate.phone = phone;

  await User.findByIdAndUpdate(userId, userUpdate);

  // Update linked Employee record (contact info lives on Employee)
  const employee = await Employee.findOne({ userId });
  if (employee) {
    const empUpdate: Record<string, unknown> = { updatedBy: userId };
    if (phone !== undefined) empUpdate.phone = phone;
    if (address !== undefined) empUpdate.address = address;
    if (emergencyContact !== undefined) empUpdate.emergencyContact = emergencyContact;
    if (dateOfBirth !== undefined) {
      const dob = new Date(dateOfBirth);
      if (!isNaN(dob.getTime())) {
        empUpdate.dateOfBirth = dob;
      }
    }
    if (gender !== undefined) empUpdate.gender = gender;

    await Employee.updateOne({ userId }, empUpdate, { runValidators: true });
  }

  // Fetch updated user + employee for response
  const updatedUser = await User.findById(userId);
  const updatedEmployee = employee
    ? await Employee.findOne({ userId })
        .populate("departmentId", "name code")
        .lean()
    : null;

  return {
    user: {
      _id: updatedUser?._id.toString(),
      id: updatedUser?._id.toString(),
      firstName: updatedUser?.firstName,
      lastName: updatedUser?.lastName,
      email: updatedUser?.email,
      role: updatedUser?.role,
      isVerified: updatedUser?.isVerified,
      isActive: updatedUser?.isActive,
      isFirstLogin: updatedUser?.isFirstLogin,
      profileImage: updatedUser?.profileImage,
      phone: updatedUser?.phone || updatedEmployee?.phone || "",
      employeeId: updatedEmployee?.employeeId || "",
      departmentId: updatedEmployee?.departmentId?._id?.toString() || "",
      department: updatedEmployee?.departmentId?.name || "",
      departmentCode: updatedEmployee?.departmentId?.code || "",
      designation: updatedEmployee?.designation || "",
      joiningDate: updatedEmployee?.joiningDate || "",
      salary: updatedEmployee?.salary || 0,
      dateOfBirth: updatedEmployee?.dateOfBirth || "",
      gender: updatedEmployee?.gender || "",
      emergencyContact: updatedEmployee?.emergencyContact || "",
      address: updatedEmployee?.address || "",
      employeeStatus: updatedEmployee?.status || "",
    },
  };
}