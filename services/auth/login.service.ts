import User from "@/models/User";
import { AppError } from "@/errors/appError";
import { comparePassword, performDummyPasswordCheck } from "@/utils/hash";
import { generateAccessToken } from "@/lib/jwt";
import { UserRole } from "@/constants/role";

/**
 * Limited Employee and User Employee login service
 * Admin/HR/Manager use /auth/admin-login instead
 */
export async function loginService({
  email,
  password,
}: {
  email: string;
  password: string;
}) {
  const user = await User.findOne({ email }).select("+password");

  if (!user) {
    await performDummyPasswordCheck(password);
    throw new AppError("Invalid email or password.", 401);
  }

  const isPasswordValid = await comparePassword(password, user.password);

  if (!isPasswordValid || ![UserRole.EMPLOYEE, UserRole.USER_EMPLOYEE].includes(user.role) || !user.isActive || !user.isVerified) {
    throw new AppError("Invalid email or password.", 401);
  }

  const accessToken = await generateAccessToken({
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
    tokenVersion: user.tokenVersion || 0,
  });

  return {
    accessToken,
    user: {
      _id: user._id.toString(),
      id: user._id.toString(),
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role,
      isFirstLogin: user.isFirstLogin,
      profileImage: user.profileImage,
    },
  };
}
