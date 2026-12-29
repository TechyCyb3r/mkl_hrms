"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import apiClient from "@/lib/api-client";
import { useAuthStore } from "@/store/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";

type Holiday = { _id: string; name: string; date: string; type: string; description?: string; isActive?: boolean };
type CalendarEvent = { _id: string; title: string; date: string; type: "EVENT" | "MEETING" | "REMINDER"; description?: string };

const holidayColors: Record<string, { chip: string; dot: string; label: string }> = {
  PUBLIC: { chip: "border-violet-200 bg-violet-100/85 text-violet-900", dot: "bg-violet-500", label: "Government / public holiday" },
  GOOGLE_PUBLIC: { chip: "border-fuchsia-200 bg-fuchsia-100/85 text-fuchsia-950", dot: "bg-fuchsia-500", label: "Google India public holiday" },
  GOVERNMENT: { chip: "border-violet-200 bg-violet-100/85 text-violet-900", dot: "bg-violet-500", label: "Government holiday" },
  NATIONAL: { chip: "border-emerald-200 bg-emerald-100/85 text-emerald-900", dot: "bg-emerald-500", label: "National holiday" },
  INTERNATIONAL: { chip: "border-sky-200 bg-sky-100/85 text-sky-900", dot: "bg-sky-500", label: "International holiday" },
  OPTIONAL: { chip: "border-amber-200 bg-amber-100/85 text-amber-900", dot: "bg-amber-500", label: "Optional holiday" },
  CUSTOM: { chip: "border-rose-200 bg-rose-100/85 text-rose-900", dot: "bg-rose-500", label: "Workplace holiday" },
};
const eventColors: Record<string, { chip: string; dot: string; label: string }> = {
  EVENT: { chip: "border-blue-200 bg-blue-100/85 text-blue-900", dot: "bg-blue-500", label: "Event" },
  MEETING: { chip: "border-cyan-200 bg-cyan-100/85 text-cyan-900", dot: "bg-cyan-500", label: "Meeting" },
  REMINDER: { chip: "border-orange-200 bg-orange-100/85 text-orange-900", dot: "bg-orange-500", label: "Reminder" },
};
const dateKey = (date: string) => date.slice(0, 10);
const localDateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const monthKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
const emptyForm = { title: "", date: "", description: "", kind: "EVENT", category: "PUBLIC" };

export function TeamCalendar({ compact = false, dashboard = false }: { compact?: boolean; dashboard?: boolean }) {
  const { user } = useAuthStore();
  const isAdmin = ["ADMIN", "SUPER_ADMIN", "HR", "USER_EMPLOYEE"].includes(user?.role || "");
  const [month, setMonth] = useState(monthKey(new Date()));
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [publicHolidays, setPublicHolidays] = useState<Holiday[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selectedDate, setSelectedDate] = useState(localDateKey(new Date()));
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const [year, monthNumber] = month.split("-").map(Number);
  const fetchCalendar = useCallback(async () => {
    setLoading(true);
    try {
      const [holidayResponse, eventResponse, publicHolidayResponse] = await Promise.all([
        apiClient.get("/holidays", { params: { limit: 100, page: 1, year } }),
        apiClient.get("/calendar-events", { params: { year } }),
        apiClient.get("/calendar-events/google-holidays", { params: { year } }).catch(() => null),
      ]);
      const holidayData = holidayResponse.data.data;
      const allHolidays = [...(holidayData.items || [])];
      const pageCount = Math.min(Number(holidayData.pagination?.totalPages || 1), 20);
      if (pageCount > 1) {
        const rest = await Promise.all(Array.from({ length: pageCount - 1 }, (_, index) => apiClient.get("/holidays", { params: { limit: 100, page: index + 2, year } })));
        allHolidays.push(...rest.flatMap((response) => response.data.data.items || []));
      }
      setHolidays(allHolidays.filter((holiday) => holiday.isActive !== false));
      setPublicHolidays(publicHolidayResponse?.data.data.items || []);
      setEvents(eventResponse.data.data.items || []);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Could not load the calendar.");
    } finally { setLoading(false); }
  }, [year]);

  useEffect(() => { void fetchCalendar(); }, [fetchCalendar]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(year, monthNumber - 1, 1);
    const offset = (firstDay.getDay() + 6) % 7;
    const dayCount = new Date(year, monthNumber, 0).getDate();
    return [...Array.from({ length: offset }, () => null), ...Array.from({ length: dayCount }, (_, index) => new Date(year, monthNumber - 1, index + 1))];
  }, [year, monthNumber]);

  const dayItems = (key: string) => [
    ...holidays.filter((item) => dateKey(item.date) === key).map((item) => ({ id: item._id, title: item.name, description: item.description, type: item.type, kind: "HOLIDAY" as const })),
    ...publicHolidays.filter((item) => dateKey(item.date) === key).map((item) => ({ id: item._id, title: item.name, description: item.description, type: item.type, kind: "HOLIDAY" as const })),
    ...events.filter((item) => dateKey(item.date) === key).map((item) => ({ id: item._id, title: item.title, description: item.description, type: item.type, kind: "EVENT" as const })),
  ].filter((item, index, all) => all.findIndex((candidate) => candidate.kind === item.kind && candidate.title.trim().toLowerCase() === item.title.trim().toLowerCase()) === index);
  const selectedItems = dayItems(selectedDate);
  const monthTitle = new Date(year, monthNumber - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  const moveMonth = (direction: number) => {
    const next = new Date(year, monthNumber - 1 + direction, 1);
    setMonth(monthKey(next));
    setSelectedDate(localDateKey(next));
  };

  const saveEntry = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (form.kind === "HOLIDAY") {
        await apiClient.post("/holidays", { name: form.title, date: form.date, type: form.category, description: form.description, isActive: true });
      } else {
        await apiClient.post("/calendar-events", { title: form.title, date: form.date, type: form.kind, description: form.description });
      }
      toast.success(form.kind === "HOLIDAY" ? "Holiday added to the calendar." : "Event added to the calendar.");
      setFormOpen(false);
      setForm(emptyForm);
      setMonth(form.date.slice(0, 7));
      setSelectedDate(form.date);
      await fetchCalendar();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Could not save this calendar entry.");
    } finally { setSaving(false); }
  };

  const removeEvent = async (id: string) => {
    try {
      await apiClient.delete(`/calendar-events/${id}`);
      toast.success("Event removed from the calendar.");
      await fetchCalendar();
    } catch (error: any) { toast.error(error?.response?.data?.message || "Could not remove the event."); }
  };

  return <div className={`${compact ? "space-y-3" : "space-y-6"} ${dashboard ? "h-full" : ""}`}>
    {!compact && <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-3xl font-bold tracking-tight">Team Calendar</h1><p className="mt-1 text-sm text-muted-foreground">Shared holidays, events, meetings and reminders.</p></div>{isAdmin && <Button onClick={() => { setForm({ ...emptyForm, date: selectedDate }); setFormOpen(true); }}><Plus className="mr-2 size-4"/>Add to calendar</Button>}</div>}

    <div className={`grid gap-3 ${dashboard ? "h-full items-stretch" : ""} ${compact ? "lg:grid-cols-[minmax(0,1fr)_250px]" : "gap-5 xl:grid-cols-[minmax(0,1fr)_320px]"}`}>
      <section className={`rounded-3xl border border-white/75 bg-white/50 shadow-[0_22px_75px_rgba(15,35,70,0.12)] backdrop-blur-2xl backdrop-saturate-150 ${compact ? "p-3 sm:p-4" : "p-4 sm:p-6"} ${dashboard ? "flex h-full min-h-[420px] flex-col" : ""}`}>
        <div className={`flex flex-wrap items-center justify-between ${compact ? "mb-3 gap-2" : "mb-5 gap-3"}`}><div className="flex items-center gap-2.5"><span className={`rounded-xl border border-white/80 bg-white/70 text-blue-700 shadow-sm ${compact ? "p-2" : "rounded-2xl p-3"}`}><CalendarDays className={compact ? "size-4" : "size-5"}/></span><div><h2 className={compact ? "text-lg font-semibold" : "text-xl font-semibold"}>{monthTitle}</h2>{!compact && <p className="text-xs text-muted-foreground">Choose a day to view its schedule</p>}</div></div><div className="flex items-center gap-1.5"><Button variant="outline" size="icon" aria-label="Previous month" onClick={() => moveMonth(-1)}><ChevronLeft className="size-4"/></Button><input type="month" aria-label="Select calendar month" value={month} onChange={(event) => { setMonth(event.target.value); setSelectedDate(`${event.target.value}-01`); }} className={`rounded-xl border border-white/80 bg-white/60 px-2 text-sm shadow-sm backdrop-blur ${compact ? "h-8 w-[132px]" : "h-9 px-3"}`}/><Button variant="outline" size="icon" aria-label="Next month" onClick={() => moveMonth(1)}><ChevronRight className="size-4"/></Button>{compact && isAdmin && <Button size="icon" aria-label="Add calendar item" onClick={() => { setForm({ ...emptyForm, date: selectedDate }); setFormOpen(true); }}><Plus className="size-4"/></Button>}</div></div>
        <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-500 sm:gap-2">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => <div key={day} className="py-2">{day}</div>)}</div>
        {loading ? <div className={`grid grid-cols-7 ${compact ? "gap-1" : "gap-2"} ${dashboard ? "min-h-0 flex-1 [grid-auto-rows:minmax(0,1fr)]" : ""}`}>{Array.from({ length: 35 }, (_, index) => <Skeleton key={index} className={`rounded-xl ${compact ? "min-h-12" : "h-16 rounded-2xl sm:h-24"}`}/>)}</div> : <div className={`grid grid-cols-7 ${compact ? "gap-1" : "gap-1.5 sm:gap-2"} ${dashboard ? "min-h-0 flex-1 [grid-auto-rows:minmax(0,1fr)]" : ""}`}>{calendarCells.map((day, index) => {
          if (!day) return <div key={`blank-${index}`} className={`rounded-xl ${dashboard ? "h-full" : compact ? "min-h-12 sm:min-h-14" : "min-h-16 rounded-2xl sm:min-h-24"}`}/>;
          const key = localDateKey(day);
          const items = dayItems(key);
          const isSelected = key === selectedDate;
          const isToday = key === localDateKey(new Date());
          return <button key={key} type="button" onClick={() => setSelectedDate(key)} className={`border text-left transition-all ${compact ? `rounded-xl p-1 sm:p-1.5 ${dashboard ? "h-full min-h-0" : "min-h-12 sm:min-h-14"}` : "min-h-16 rounded-2xl p-1.5 sm:min-h-24 sm:p-2.5"} ${isSelected ? "border-blue-400 bg-blue-50/80 shadow-[0_6px_22px_rgba(7,86,164,0.14)]" : "border-white/80 bg-white/45 hover:-translate-y-0.5 hover:bg-white/80 hover:shadow-md"}`}><span className={`inline-flex items-center justify-center rounded-full text-xs font-semibold ${compact ? "size-6" : "size-7"} ${isToday ? "bg-blue-700 text-white" : "text-slate-700"}`}>{day.getDate()}</span><div className={`flex flex-wrap ${compact ? "mt-0.5 gap-0.5" : "mt-1.5 gap-1"}`}>{items.slice(0, 5).map((item) => <span key={`${item.kind}-${item.id}`} title={`${item.kind}: ${item.title}`} className={`${compact ? "size-1.5" : "size-2"} rounded-full ${item.kind === "HOLIDAY" ? holidayColors[item.type]?.dot || "bg-violet-500" : eventColors[item.type]?.dot || "bg-blue-500"}`}/>)}</div>{!compact && <><div className="mt-1 hidden space-y-0.5 sm:block">{items.slice(0, 2).map((item) => <p key={`label-${item.kind}-${item.id}`} className="truncate text-[10px] font-medium text-slate-600">{item.title}</p>)}</div>{items.length > 2 && <span className="hidden text-[9px] text-muted-foreground sm:block">+{items.length - 2} more</span>}</>}</button>;
        })}</div>}
        <div className={`grid border-t border-white/70 ${compact ? "mt-3 grid-cols-2 gap-x-2 gap-y-1.5 pt-3 sm:grid-cols-3" : "mt-5 gap-2 pt-4 sm:grid-cols-2 lg:grid-cols-3"}`}>{Object.entries(holidayColors).filter(([type]) => type !== "PUBLIC" || !holidays.some((holiday) => holiday.type === "GOVERNMENT")).map(([type, color]) => <span key={type} className="inline-flex items-center gap-1.5 text-[10px] text-slate-600"><i className={`size-2 rounded-full ${color.dot}`}/>{color.label}</span>)}{Object.entries(eventColors).map(([type, color]) => <span key={type} className="inline-flex items-center gap-1.5 text-[10px] text-slate-600"><i className={`size-2 rounded-full ${color.dot}`}/>{color.label}</span>)}</div>
      </section>

      <aside className={`rounded-3xl border border-white/75 bg-white/55 shadow-[0_22px_75px_rgba(15,35,70,0.10)] backdrop-blur-2xl backdrop-saturate-150 ${compact ? "p-3" : "p-4 sm:p-5"} ${dashboard ? "h-full" : ""}`}><div className="flex items-start justify-between gap-2"><div><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Selected day</p><h2 className="mt-1 text-sm font-semibold">{new Date(`${selectedDate}T12:00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</h2></div><span className="rounded-xl bg-blue-50 p-2 text-blue-700"><CalendarDays className="size-4"/></span></div><div className="mt-3 space-y-2">{selectedItems.length ? selectedItems.map((item) => {
        const color = item.kind === "HOLIDAY" ? holidayColors[item.type] || holidayColors.PUBLIC : eventColors[item.type] || eventColors.EVENT;
        return <article key={`${item.kind}-${item.id}`} className={`rounded-xl border px-2.5 py-2 backdrop-blur ${color.chip}`}><div className="flex items-start justify-between gap-1.5"><div className="min-w-0"><p className="text-[9px] font-bold uppercase tracking-wide opacity-70">{item.kind === "HOLIDAY" ? color.label : eventColors[item.type]?.label || "Event"}</p><h3 className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug">{item.title}</h3>{item.description && <p className="mt-1 line-clamp-2 text-xs leading-snug opacity-80">{item.description}</p>}</div>{isAdmin && item.kind === "EVENT" && <Button variant="ghost" size="icon-sm" aria-label={`Remove ${item.title}`} onClick={() => void removeEvent(item.id)} className="size-7 shrink-0"><Trash2 className="size-3.5"/></Button>}</div></article>;
      }) : <p className={`rounded-2xl border border-dashed border-white/80 bg-white/35 px-3 text-center text-sm text-muted-foreground ${compact ? "py-4" : "py-7"}`}>No calendar items for this day.</p>}</div></aside>
    </div>

    {formOpen && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false); }}><form onSubmit={saveEntry} className="w-full max-w-md rounded-3xl border border-white/80 bg-white/80 p-5 shadow-2xl backdrop-blur-2xl sm:p-6"><div className="flex items-start justify-between"><div><h2 className="text-xl font-semibold">Add calendar item</h2><p className="mt-1 text-sm text-muted-foreground">Add an event or holiday for everyone.</p></div><Button type="button" variant="ghost" size="icon" aria-label="Close" onClick={() => setFormOpen(false)}><X className="size-4"/></Button></div><div className="mt-5 space-y-4"><label className="block space-y-1.5 text-sm font-medium">Item type<select value={form.kind} onChange={(event) => setForm({ ...form, kind: event.target.value })} className="h-10 w-full rounded-xl border border-white/80 bg-white/65 px-3 backdrop-blur"><option value="EVENT">Event</option><option value="MEETING">Meeting</option><option value="REMINDER">Reminder</option><option value="HOLIDAY">Holiday</option></select></label><label className="block space-y-1.5 text-sm font-medium">Title<Input required maxLength={120} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder={form.kind === "HOLIDAY" ? "Holiday name" : "Event title"}/></label><label className="block space-y-1.5 text-sm font-medium">Date<Input required type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })}/></label>{form.kind === "HOLIDAY" && <label className="block space-y-1.5 text-sm font-medium">Holiday category<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className="h-10 w-full rounded-xl border border-white/80 bg-white/65 px-3 backdrop-blur"><option value="GOVERNMENT">Government / public</option><option value="NATIONAL">National</option><option value="INTERNATIONAL">International</option><option value="OPTIONAL">Optional</option><option value="CUSTOM">Workplace</option></select></label>}<label className="block space-y-1.5 text-sm font-medium">Description<Textarea rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Optional details"/></label></div><div className="mt-5 flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setFormOpen(false)}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save to calendar"}</Button></div></form></div>}
  </div>;
}
