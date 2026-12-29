import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import { logoutController } from "@/controllers/auth/logout.controller";

export async function POST() {
  try {
    await connectDB();

    return await logoutController();
  } catch (error) {
    return handleApiError(error);
  }
}