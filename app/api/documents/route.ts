import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import {
  getDocumentsController,
  createDocumentController,
} from "@/controllers/document/document.controller";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    return await getDocumentsController(req);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    return await createDocumentController(req);
  } catch (error) {
    return handleApiError(error);
  }
}