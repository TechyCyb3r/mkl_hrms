import { NextRequest } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";
import { updateTaskStatusController } from "@/controllers/task/task.controller";

export async function PATCH(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    return await updateTaskStatusController(req, props);
  } catch (error) {
    return handleApiError(error);
  }
}
