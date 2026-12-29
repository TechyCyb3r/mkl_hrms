import { NextRequest } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";
import { adminLoginController } from "@/controllers/auth/admin-login.controller";

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    return await adminLoginController(req);
  } catch (error) {
    return handleApiError(error);
  }
}