import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import { markNotificationReadController } from "@/controllers/notification/notification.controller";

interface Props {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: NextRequest, props: Props) {
  try {
    await connectDB();
    return await markNotificationReadController(req, props);
  } catch (error) {
    return handleApiError(error);
  }
}