import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import {
  getHolidaysController,
  createHolidayController,
} from "@/controllers/holiday/holiday.controller";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    return await getHolidaysController(req);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    return await createHolidayController(req);
  } catch (error) {
    return handleApiError(error);
  }
}