import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import {
  getAnnouncementsController,
  createAnnouncementController,
} from "@/controllers/announcement/announcement.controller";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    return await getAnnouncementsController(req);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    return await createAnnouncementController(req);
  } catch (error) {
    return handleApiError(error);
  }
}