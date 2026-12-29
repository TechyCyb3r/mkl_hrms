import { NextRequest } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";
import { updateAdminController, toggleAdminStatusController } from "@/controllers/admin/admin.controller";

export async function PATCH(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    return await updateAdminController(req, props);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    return await toggleAdminStatusController(req, props);
  } catch (error) {
    return handleApiError(error);
  }
}