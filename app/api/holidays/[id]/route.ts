import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import {
  getHolidayController,
  updateHolidayController,
  deleteHolidayController,
} from "@/controllers/holiday/holiday.controller";

interface Props {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, props: Props) {
  try {
    await connectDB();
    return await getHolidayController(req, props);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest, props: Props) {
  try {
    await connectDB();
    return await updateHolidayController(req, props);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest, props: Props) {
  try {
    await connectDB();
    return await deleteHolidayController(req, props);
  } catch (error) {
    return handleApiError(error);
  }
}