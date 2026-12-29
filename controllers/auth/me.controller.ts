import { NextRequest } from "next/server";

import { successResponse } from "@/utils/api-response";
import { AppError } from "@/errors/appError";
import { verifyAccessToken } from "@/lib/jwt";
import { AUTH } from "@/constants/auth";
import User from "@/models/User";
import Employee from "@/models/Employee";

export async function meController(req: NextRequest) {
  const token = req.cookies.get(AUTH.COOKIE.ACCESS_TOKEN)?.value;

  if (!token) {
    throw new AppError("Unauthorized.", 401);
  }

  const payload = await verifyAccessToken(token);
  const userId = payload.userId;

  const user = await User.findById(userId);

  if (!user) {
    throw new AppError("User not found.", 404);
  }
  if (!user.isActive || (payload.tokenVersion ?? 0) !== (user.tokenVersion || 0)) {
    throw new AppError("Unauthorized.", 401);
  }

  // Fetch linked employee record for full profile data
  const employee = await Employee.findOne({ userId: user._id })
    .populate("departmentId", "name code")
    .lean();

  return successResponse("User fetched successfully.", {
    user: {
      _id: user._id.toString(),
      id: user._id.toString(),
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
      isActive: user.isActive,
      isFirstLogin: user.isFirstLogin,
      profileImage: user.profileImage,
      phone: user.phone || employee?.phone || "",
      employeeId: employee?.employeeId || "",
      departmentId: employee?.departmentId?._id?.toString() || "",
      department: employee?.departmentId?.name || "",
      departmentCode: employee?.departmentId?.code || "",
      designation: employee?.designation || "",
      joiningDate: employee?.joiningDate || "",
      salary: employee?.salary || 0,
      dateOfBirth: employee?.dateOfBirth || "",
      gender: employee?.gender || "",
      emergencyContact: employee?.emergencyContact || "",
      address: employee?.address || "",
      employeeStatus: employee?.status || "",
    },
  });
}
