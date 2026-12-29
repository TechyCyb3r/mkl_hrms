import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import {
  getTaskController,
  updateTaskController,
  deleteTaskController,
} from "@/controllers/task/task.controller";

interface Props {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, props: Props) {
  try {
    await connectDB();
    return await getTaskController(req, props);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest, props: Props) {
  try {
    await connectDB();
    return await updateTaskController(req, props);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest, props: Props) {
  try {
    await connectDB();
    return await deleteTaskController(req, props);
  } catch (error) {
    return handleApiError(error);
  }
}