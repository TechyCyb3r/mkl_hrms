import { NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";
import { successResponse } from "@/utils/api-response";

const INDIA_HOLIDAY_ICAL = "https://calendar.google.com/calendar/ical/en.indian%23holiday%40group.v.calendar.google.com/public/basic.ics";

function unescapeIcal(value: string) {
  return value.replace(/\\n/gi, "\n").replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\\\/g, "\\");
}

function dateFromIcal(value: string) {
  const datePart = value.trim().split("T")[0];
  if (/^\d{8}$/.test(datePart)) return `${datePart.slice(0, 4)}-${datePart.slice(4, 6)}-${datePart.slice(6, 8)}`;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    await requireAuth();
    const year = Number(new URL(req.url).searchParams.get("year")) || new Date().getFullYear();
    const response = await fetch(INDIA_HOLIDAY_ICAL, { next: { revalidate: 3600 } });
    if (!response.ok) throw new Error(`Google holidays feed returned ${response.status}.`);

    const source = (await response.text()).replace(/\r?\n[ \t]/g, "");
    const events = source.split("BEGIN:VEVENT").slice(1).map((block, index) => {
      const summary = block.match(/^SUMMARY(?:;[^:]*)?:(.*)$/m)?.[1];
      const start = block.match(/^DTSTART(?:;[^:]*)?:(.*)$/m)?.[1];
      const uid = block.match(/^UID(?:;[^:]*)?:(.*)$/m)?.[1];
      const description = block.match(/^DESCRIPTION(?:;[^:]*)?:(.*)$/m)?.[1];
      const date = start ? dateFromIcal(start) : "";
      if (!summary || !date || !date.startsWith(`${year}-`)) return null;
      return {
        _id: `google-india-${uid ? encodeURIComponent(uid.trim()) : `${date}-${index}`}`,
        name: unescapeIcal(summary.trim()),
        date,
        type: "GOOGLE_PUBLIC",
        description: description ? unescapeIcal(description.trim()) : "Public holiday from Google Calendar (India).",
        source: "Google Calendar · India",
      };
    }).filter((event): event is NonNullable<typeof event> => Boolean(event));

    return successResponse("Public India holidays fetched successfully.", { items: events, source: "Google Calendar · India", year });
  } catch (error) { return handleApiError(error); }
}
