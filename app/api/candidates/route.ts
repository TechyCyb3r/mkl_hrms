import { NextRequest } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";
import { createCandidateController, getCandidatesController } from "@/controllers/recruitment/candidate.controller";

export async function GET(req: NextRequest) {
  try { await connectDB(); return await getCandidatesController(req); }
  catch (error) { return handleApiError(error); }
}

export async function POST(req: NextRequest) {
  try { await connectDB(); return await createCandidateController(req); }
  catch (error) { return handleApiError(error); }
}
