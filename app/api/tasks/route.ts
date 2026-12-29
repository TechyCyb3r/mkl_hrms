import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import {
  getTasksController,
  createTaskController,
} from "@/controllers/task/task.controller";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    return await getTasksController(req);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    return await createTaskController(req);
  } catch (error) {
    return handleApiError(error);
  }
}