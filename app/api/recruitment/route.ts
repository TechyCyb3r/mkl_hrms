import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import {
  getRecruitmentsController,
  createRecruitmentController,
} from "@/controllers/recruitment/recruitment.controller";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    return await getRecruitmentsController(req);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    return await createRecruitmentController(req);
  } catch (error) {
    return handleApiError(error);
  }
}