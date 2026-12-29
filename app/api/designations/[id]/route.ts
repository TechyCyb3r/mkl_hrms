import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import {
  getDesignationController,
  updateDesignationController,
  deleteDesignationController,
} from "@/controllers/designation/designation.controller";

interface Props {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: Props) {
  try {
    await connectDB();
    return await getDesignationController(req, { params });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest, { params }: Props) {
  try {
    await connectDB();
    return await updateDesignationController(req, { params });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest, { params }: Props) {
  try {
    await connectDB();
    return await deleteDesignationController(req, { params });
  } catch (error) {
    return handleApiError(error);
  }
}