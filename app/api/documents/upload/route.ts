import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";
import { uploadDocumentController } from "@/controllers/document/upload-document.controller";

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    return await uploadDocumentController(req);
  } catch (error) {
    return handleApiError(error);
  }
}