import { NextRequest } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";
import { requireRole } from "@/lib/auth";
import { UserRole } from "@/constants/role";
import CalendarEvent from "@/models/CalendarEvent";
import { successResponse } from "@/utils/api-response";
import { AppError } from "@/errors/appError";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, context: Context) {
  try {
    await connectDB();
    await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);
    const { id } = await context.params;
    const body = await req.json();
    const update: Record<string, unknown> = {};
    if (typeof body.title === "string") update.title = body.title.trim();
    if (body.date) {
      const date = new Date(body.date);
      if (Number.isNaN(date.getTime())) throw new AppError("Enter a valid event date.", 400);
      update.date = date;
    }
    if (["EVENT", "MEETING", "REMINDER"].includes(body.type)) update.type = body.type;
    if (typeof body.description === "string") update.description = body.description.trim();
    const event = await CalendarEvent.findOneAndUpdate({ _id: id, isActive: true }, update, { new: true, runValidators: true }).lean();
    if (!event) throw new AppError("Calendar event not found.", 404);
    return successResponse("Calendar event updated successfully.", event);
  } catch (error) { return handleApiError(error); }
}

export async function DELETE(_req: NextRequest, context: Context) {
  try {
    await connectDB();
    await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);
    const { id } = await context.params;
    const event = await CalendarEvent.findOneAndUpdate({ _id: id, isActive: true }, { isActive: false }, { new: true }).lean();
    if (!event) throw new AppError("Calendar event not found.", 404);
    return successResponse("Calendar event removed successfully.", event);
  } catch (error) { return handleApiError(error); }
}
