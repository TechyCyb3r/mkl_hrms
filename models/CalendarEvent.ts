import { Schema, model, models, Types } from "mongoose";

export interface ICalendarEvent {
  title: string;
  date: Date;
  type: "EVENT" | "MEETING" | "REMINDER";
  description?: string;
  isActive: boolean;
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const CalendarEventSchema = new Schema<ICalendarEvent>({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  date: { type: Date, required: true, index: true },
  type: { type: String, enum: ["EVENT", "MEETING", "REMINDER"], default: "EVENT" },
  description: { type: String, trim: true, maxlength: 1000 },
  isActive: { type: Boolean, default: true, index: true },
  createdBy: { type: Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true });

const CalendarEvent = models.CalendarEvent || model<ICalendarEvent>("CalendarEvent", CalendarEventSchema);
export default CalendarEvent;
