import { NextRequest } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";
import { requestTaskExtensionController, reviewTaskExtensionController } from "@/controllers/task/task.controller";

export async function POST(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    return await requestTaskExtensionController(req, props);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    return await reviewTaskExtensionController(req, props);
  } catch (error) {
    return handleApiError(error);
  }
}
