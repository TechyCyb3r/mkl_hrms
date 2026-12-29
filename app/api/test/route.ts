import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireRole } from "@/lib/auth";
import { UserRole } from "@/constants/role";
import { handleApiError } from "@/lib/error-handler";

export async function GET() {
  try {
    await connectDB();
    await requireRole([UserRole.SUPER_ADMIN]);

    return NextResponse.json({
      success: true,
      message: "Service is available.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
