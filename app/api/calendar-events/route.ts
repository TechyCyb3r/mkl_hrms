import { NextRequest } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";
import { requireAuth, requireRole } from "@/lib/auth";
import { UserRole } from "@/constants/role";
import CalendarEvent from "@/models/CalendarEvent";
import { successResponse } from "@/utils/api-response";
import { AppError } from "@/errors/appError";

const eventTypes = ["EVENT", "MEETING", "REMINDER"] as const;

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    await requireAuth();
    const year = Number(new URL(req.url).searchParams.get("year")) || new Date().getFullYear();
    const events = await CalendarEvent.find({ isActive: true, date: { $gte: new Date(year, 0, 1), $lt: new Date(year + 1, 0, 1) } }).sort({ date: 1, title: 1 }).lean();
    return successResponse("Calendar events fetched successfully.", { items: events });
  } catch (error) { return handleApiError(error); }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);
    const body = await req.json();
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const date = new Date(body.date);
    const type = eventTypes.includes(body.type) ? body.type : "EVENT";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    if (!title || title.length > 120 || !body.date || Number.isNaN(date.getTime())) throw new AppError("Enter an event title and valid date.", 400);
    const event = await CalendarEvent.create({ title, date, type, description, createdBy: user._id });
    return successResponse("Calendar event created successfully.", event, 201);
  } catch (error) { return handleApiError(error); }
}
