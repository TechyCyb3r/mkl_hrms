import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import {
  getAssetsController,
  createAssetController,
} from "@/controllers/asset/asset.controller";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    return await getAssetsController(req);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    return await createAssetController(req);
  } catch (error) {
    return handleApiError(error);
  }
}