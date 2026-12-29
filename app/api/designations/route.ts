import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import {
  getDesignationsController,
  createDesignationController,
} from "@/controllers/designation/designation.controller";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    return await getDesignationsController(req);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    return await createDesignationController(req);
  } catch (error) {
    return handleApiError(error);
  }
}