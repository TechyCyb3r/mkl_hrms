import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import {
  getDocumentController,
  updateDocumentController,
  deleteDocumentController,
} from "@/controllers/document/document.controller";

interface Props {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, props: Props) {
  try {
    await connectDB();
    return await getDocumentController(req, props);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest, props: Props) {
  try {
    await connectDB();
    return await updateDocumentController(req, props);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest, props: Props) {
  try {
    await connectDB();
    return await deleteDocumentController(req, props);
  } catch (error) {
    return handleApiError(error);
  }
}