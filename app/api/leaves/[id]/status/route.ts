import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import { updateLeaveStatusController } from "@/controllers/leave/update-leave-status.controller";

interface Props {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: NextRequest, props: Props) {
  try {
    await connectDB();
    return await updateLeaveStatusController(req, props);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest, props: Props) {
  try {
    await connectDB();
    return await updateLeaveStatusController(req, props);
  } catch (error) {
    return handleApiError(error);
  }
}
