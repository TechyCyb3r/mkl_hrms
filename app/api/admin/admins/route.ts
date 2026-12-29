import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import {
  createAdminController,
  getAdminsController,
} from "@/controllers/admin/admin.controller";

export async function GET() {
  try {
    await connectDB();
    return await getAdminsController();
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    return await createAdminController(req);
  } catch (error) {
    return handleApiError(error);
  }
}