import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import {
  createNotificationController,
  getNotificationsController,
  markAllNotificationsReadController,
} from "@/controllers/notification/notification.controller";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    return await getNotificationsController(req);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    return await createNotificationController(req);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await connectDB();
    return await markAllNotificationsReadController(req);
  } catch (error) {
    return handleApiError(error);
  }
}
