import { NextRequest } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";
import { getReportsController, refreshReportsController } from "@/controllers/module.controller";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    return await getReportsController(req);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    return await refreshReportsController(req);
  } catch (error) {
    return handleApiError(error);
  }
}
