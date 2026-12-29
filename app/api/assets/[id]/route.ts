import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import {
  getAssetController,
  updateAssetController,
  deleteAssetController,
} from "@/controllers/asset/asset.controller";

interface Props {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, props: Props) {
  try {
    await connectDB();
    return await getAssetController(req, props);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest, props: Props) {
  try {
    await connectDB();
    return await updateAssetController(req, props);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest, props: Props) {
  try {
    await connectDB();
    return await deleteAssetController(req, props);
  } catch (error) {
    return handleApiError(error);
  }
}