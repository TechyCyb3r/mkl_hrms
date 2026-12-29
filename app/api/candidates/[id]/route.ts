import { NextRequest } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";
import { deleteCandidateController, updateCandidateController } from "@/controllers/recruitment/candidate.controller";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, context: Context) {
  try { await connectDB(); const { id } = await context.params; return await updateCandidateController(req, id); }
  catch (error) { return handleApiError(error); }
}

export async function DELETE(req: NextRequest, context: Context) {
  try { await connectDB(); const { id } = await context.params; return await deleteCandidateController(req, id); }
  catch (error) { return handleApiError(error); }
}
