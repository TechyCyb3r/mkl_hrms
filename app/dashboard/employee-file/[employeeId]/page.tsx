"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowUpRight, CalendarDays, Download, FolderOpen, MapPin, UserRound } from "lucide-react";
import apiClient from "@/lib/api-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { downloadPayslipPdf } from "@/utils/payslip-pdf";
import { formatCurrency, formatDate, formatTime } from "@/utils/format";
import { useAuthStore } from "@/store/auth-store";
import { UserRole } from "@/constants/role";
import { toast } from "sonner";

type Employee = {
  _id: string;
  employeeId: string;
  designation?: string;
  employmentType?: string;
  status?: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: string;
  emergencyContact?: string;
  employmentStage?: string;
  joiningDate?: string;
  salary?: number;
  address?: string;
  userId?: { _id?: string; firstName?: string; lastName?: string; email?: string; profileImage?: string; role?: UserRole } | null;
  departmentId?: { name?: string; code?: string } | null;
};

type Attendance = {
  _id: string;
  date: string;
  status: string;
  checkIn?: string;
  checkOut?: string;
  workingHours?: number;
  isLate?: boolean;
  isEarlyExit?: boolean;
  checkInLocation?: { latitude: number; longitude: number; accuracy?: number; name?: string; landmark?: string };
  checkOutLocation?: { latitude: number; longitude: number; accuracy?: number; name?: string; landmark?: string };
};

const monthInput = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
const dayKey = (value: string) => value.slice(0, 10);
const recordTitle = (record: any, module: string) => module === "attendance" ? formatDate(record.date) : module === "payroll" ? `${record.month} ${record.year}` : module === "documents" ? record.title || record.type : module === "leaves" ? `${record.leaveType || record.type || "Leave"} · ${formatDate(record.fromDate || record.from)}` : module === "tasks" ? record.title || "Task" : module === "assets" ? record.name || "Asset" : record.reviewPeriod || "Performance review";

export default function EmployeeFilePage() {
  const params = useParams<{ employeeId: string }>();
  const searchParams = useSearchParams();
  const employeeId = params.employeeId;
  const module = (searchParams.get("module") || "attendance").toLowerCase();
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [records, setRecords] = useState<any[]>([]);
  const [photos, setPhotos] = useState<Record<string, { checkInPhoto?: string | null; checkOutPhoto?: string | null }>>({});
  const [calendarMonth, setCalendarMonth] = useState(monthInput(new Date()));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [accessSaving, setAccessSaving] = useState(false);
  const { user } = useAuthStore();

  const fetchFile = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const employeeResponse = await apiClient.get(`/employees/${employeeId}`);
      const currentEmployee = employeeResponse.data.data as Employee;
      setEmployee(currentEmployee);
      const params = { page: 1, limit: 100, employeeId };
      let path = module;
      let query: Record<string, string | number> = params;
      if (module === "payslips") path = "payroll";
      if (module === "tasks") query = { page: 1, limit: 100, assignedTo: currentEmployee.userId?._id || "" };
      if (module === "performance") query = { page: 1, limit: 100, employeeId };
      if (module === "profile") {
        setRecords([]);
        setLoading(false);
        return;
      }
      if (!["attendance", "leaves", "tasks", "assets", "payslips", "payroll", "documents", "performance"].includes(module)) path = "attendance";
      const first = await apiClient.get(`/${path}`, { params: query });
      const payload = first.data.data;
      const allRecords = [...(payload.items || [])];
      const pageCount = Math.min(Number(payload.pagination?.totalPages || 1), 30);
      if (pageCount > 1) {
        const rest = await Promise.all(Array.from({ length: pageCount - 1 }, (_, index) => apiClient.get(`/${path}`, { params: { ...query, page: index + 2 } })));
        allRecords.push(...rest.flatMap((response) => response.data.data.items || []));
      }
      setRecords(allRecords);
      if (path === "attendance") {
        const photoResults = await Promise.all(allRecords.map(async (record: Attendance) => {
          try {
            const response = await apiClient.get("/attendance", { params: { proofId: record._id } });
            return [record._id, response.data.data] as const;
          } catch { return [record._id, {}] as const; }
        }));
        setPhotos(Object.fromEntries(photoResults));
      }
    } catch (fetchError: any) {
      setError(fetchError?.response?.data?.message || "Could not load this employee file.");
    } finally { setLoading(false); }
  }, [employeeId, module]);

  useEffect(() => { void fetchFile(); }, [fetchFile]);

  const calendarDays = useMemo(() => {
    const [year, month] = calendarMonth.split("-").map(Number);
    const firstDay = new Date(year, month - 1, 1);
    const offset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month, 0).getDate();
    const byDay = new Map(records.map((record: Attendance) => [dayKey(record.date), record]));
    return [
      ...Array.from({ length: offset }, () => null),
      ...Array.from({ length: daysInMonth }, (_, index) => {
        const day = index + 1;
        const key = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        return { day, record: byDay.get(key) };
      }),
    ];
  }, [calendarMonth, records]);

  const name = employee ? `${employee.userId?.firstName || ""} ${employee.userId?.lastName || ""}`.trim() || employee.employeeId : "Employee";
  const title = module === "payslips" ? "Payroll & payslips" : module.charAt(0).toUpperCase() + module.slice(1);
  const canManageEmployeeAccess = (user?.role === UserRole.ADMIN || user?.role === UserRole.SUPER_ADMIN) && [UserRole.EMPLOYEE, UserRole.USER_EMPLOYEE].includes(employee?.userId?.role as UserRole);

  const updateEmployeeAccess = async (role: UserRole.EMPLOYEE | UserRole.USER_EMPLOYEE) => {
    if (!employee || accessSaving) return;
    setAccessSaving(true);
    try {
      await apiClient.put(`/employees/${employee._id}`, { role });
      setEmployee((current) => current?.userId ? { ...current, userId: { ...current.userId, role } } : current);
      toast.success(role === UserRole.USER_EMPLOYEE ? "HR access granted to this User Employee." : "Limited Employee access restored.");
    } catch (updateError: any) {
      toast.error(updateError?.response?.data?.message || "Could not update employee access.");
    } finally { setAccessSaving(false); }
  };

  if (loading) return <div className="space-y-4"><Skeleton className="h-32 w-full"/><Skeleton className="h-64 w-full"/></div>;
  if (error || !employee) return <Card><CardContent className="py-12 text-center"><p className="text-sm text-muted-foreground">{error || "Employee not found."}</p><Link href="/dashboard/employees" className="mt-4 inline-flex items-center text-sm font-medium text-primary"><ArrowLeft className="mr-2 size-4"/>Back to employees</Link></CardContent></Card>;

  const backHref = module === "attendance" ? "/dashboard/attendance" : module === "payslips" || module === "payroll" ? "/dashboard/payroll" : `/dashboard/${module}`;
  return <div className="space-y-6">
    <Link href={backHref} className="inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground"><ArrowLeft className="mr-2 size-4"/>Back to {title}</Link>
    <Card className="overflow-hidden border-blue-100 bg-gradient-to-r from-blue-50 via-white to-amber-50/50"><CardContent className="flex flex-col justify-between gap-5 p-5 sm:flex-row sm:items-center sm:p-7">
      <div className="flex items-center gap-4"><div className="flex size-14 items-center justify-center overflow-hidden rounded-2xl bg-blue-100 text-blue-700">{employee.userId?.profileImage ? <img src={employee.userId.profileImage} alt="" className="size-full object-cover"/> : <UserRound className="size-7"/>}</div><div><div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-bold">{name}</h1>{employee.status && <Badge variant="outline">{employee.status}</Badge>}</div><p className="mt-1 text-sm text-muted-foreground">{employee.employeeId} · {employee.designation || "Employee"}{employee.departmentId?.name ? ` · ${employee.departmentId.name}` : ""}</p><p className="mt-1 text-xs text-muted-foreground">{employee.userId?.email || ""}{employee.phone ? ` · ${employee.phone}` : ""}</p></div></div>
      <div className="rounded-xl border bg-white/90 px-4 py-3 text-sm"><p className="text-xs text-muted-foreground">Employee folder</p><p className="font-semibold">{title}</p><p className="text-xs text-muted-foreground">{records.length} record{records.length === 1 ? "" : "s"}</p></div>
    </CardContent></Card>

    {module === "attendance" && <Card><CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><CardTitle className="flex items-center gap-2"><CalendarDays className="size-5 text-primary"/>Attendance calendar</CardTitle><p className="mt-1 text-sm text-muted-foreground">Green means present, yellow means half day, and red means absent.</p></div><input type="month" aria-label="Attendance calendar month" className="h-10 rounded-lg border bg-background px-3 text-sm" value={calendarMonth} onChange={(event) => setCalendarMonth(event.target.value)}/></CardHeader><CardContent>
      <div className="mb-3 grid grid-cols-7 gap-2 text-center text-xs font-semibold text-muted-foreground">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => <div key={day} className="py-1">{day}</div>)}</div>
      <div className="grid grid-cols-7 gap-2">{calendarDays.map((item, index) => {
        if (!item) return <div key={`empty-${index}`} className="min-h-16 rounded-lg bg-transparent sm:min-h-20"/>;
        const status = item.record?.status;
        const colors = status === "PRESENT" ? "border-emerald-200 bg-emerald-100 text-emerald-900" : status === "HALF_DAY" ? "border-amber-200 bg-amber-100 text-amber-900" : status === "ABSENT" ? "border-red-200 bg-red-100 text-red-900" : status === "LEAVE" ? "border-sky-200 bg-sky-100 text-sky-900" : "border-slate-200 bg-slate-50 text-slate-500";
        return <div key={item.day} title={status || "No record"} className={`flex min-h-16 flex-col items-center justify-center rounded-lg border p-1 sm:min-h-20 ${colors}`}><span className="text-sm font-semibold">{item.day}</span><span className="mt-1 text-center text-[9px] leading-tight sm:text-[10px]">{status === "PRESENT" ? "Present" : status === "HALF_DAY" ? "Half day" : status === "ABSENT" ? "Absent" : status === "LEAVE" ? "Leave" : "No entry"}</span></div>;
      })}</div>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">{[["bg-emerald-500", "Present"], ["bg-amber-500", "Half day"], ["bg-red-500", "Absent"], ["bg-sky-500", "Leave"], ["bg-slate-300", "No entry"]].map(([color, label]) => <span key={label} className="inline-flex items-center gap-1.5"><span className={`size-2.5 rounded-sm ${color}`}/>{label}</span>)}</div>
    </CardContent></Card>}

    {module === "profile" && <Card><CardHeader><CardTitle>Employee details</CardTitle></CardHeader><CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[["Email", employee.userId?.email], ["Phone", employee.phone], ["Department", employee.departmentId?.name], ["Designation", employee.designation], ["Employment type", employee.employmentType?.replace(/_/g, " ")], ["Employment stage", employee.employmentStage?.replace(/_/g, " ")], ["Joining date", employee.joiningDate ? formatDate(employee.joiningDate) : ""], ["Date of birth", employee.dateOfBirth ? formatDate(employee.dateOfBirth) : ""], ["Gender", employee.gender], ["Annual salary", employee.salary != null ? formatCurrency(employee.salary) : ""], ["Emergency contact", employee.emergencyContact], ["Address", employee.address]].filter(([, value]) => value).map(([label, value]) => <div key={label} className="rounded-lg border p-3"><span className="text-xs text-muted-foreground">{label}</span><p className="mt-1 break-words font-medium">{value}</p></div>)}</CardContent></Card>}
    {module === "profile" && canManageEmployeeAccess && <Card><CardHeader><CardTitle>Account access</CardTitle></CardHeader><CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-medium">{employee.userId?.role === UserRole.USER_EMPLOYEE ? "User Employee · HR access" : "Limited Employee"}</p><p className="text-xs text-muted-foreground">Admin and Super Admin can update this access at any time.</p></div><select aria-label="Employee account access" disabled={accessSaving} value={employee.userId?.role || UserRole.EMPLOYEE} onChange={(event) => void updateEmployeeAccess(event.target.value as UserRole.EMPLOYEE | UserRole.USER_EMPLOYEE)} className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm"><option value={UserRole.EMPLOYEE}>Limited Employee</option><option value={UserRole.USER_EMPLOYEE}>User Employee · HR access</option></select></CardContent></Card>}

    <Card><CardHeader><CardTitle>{title} records</CardTitle></CardHeader><CardContent className="space-y-3">{records.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">No {title.toLowerCase()} records found for this employee.</p> : records.map((record, index) => <article key={record._id || index} className="rounded-xl border bg-white p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold">{recordTitle(record, module)}</h2><p className="mt-1 text-xs text-muted-foreground">{record.status || record.stage || ""}{record.createdAt ? ` · Created ${formatDate(record.createdAt)}` : ""}</p></div>{module === "payroll" || module === "payslips" ? <Button size="sm" variant="outline" onClick={() => downloadPayslipPdf(record)}><Download className="mr-2 size-4"/>Download PDF</Button> : record.status ? <Badge variant="secondary">{String(record.status).replace(/_/g, " ")}</Badge> : null}</div>
      {module === "attendance" ? <div className="mt-3 space-y-3"><p className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground"><span>Check-in: {record.checkIn ? formatTime(record.checkIn) : "—"}</span><span>Check-out: {record.checkOut ? formatTime(record.checkOut) : "—"}</span><span>Hours: {record.workingHours != null ? `${Number(record.workingHours).toFixed(2)}h` : "—"}</span>{record.isLate && <Badge variant="outline">Late</Badge>}{record.isEarlyExit && <Badge variant="outline">Early exit</Badge>}</p><div className="grid gap-2 sm:grid-cols-2">{([ ["Check-in", record.checkInLocation], ["Check-out", record.checkOutLocation] ] as const).map(([label, location]) => location ? <a key={label} className="flex items-start gap-2 rounded-lg bg-muted/40 p-3 text-sm text-primary hover:underline" href={`https://www.google.com/maps?q=${location.latitude},${location.longitude}`} target="_blank" rel="noreferrer"><MapPin className="mt-0.5 size-4 shrink-0"/><span><strong className="block text-foreground">{label} location</strong>{location.name || `${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}`}{location.landmark ? ` · Near ${location.landmark}` : ""}</span><ArrowUpRight className="ml-auto size-4 shrink-0"/></a> : <p key={label} className="rounded-lg bg-muted/30 p-3 text-sm text-muted-foreground">{label} location unavailable</p>)}</div><div className="grid gap-3 sm:grid-cols-2">{([ ["Check-in photo", photos[record._id]?.checkInPhoto], ["Check-out photo", photos[record._id]?.checkOutPhoto] ] as const).map(([label, src]) => src ? <figure key={label}><img src={src} alt={`${name} ${label.toLowerCase()}`} className="max-h-72 w-full rounded-lg border object-contain"/><figcaption className="mt-1 text-xs text-muted-foreground">{label}</figcaption></figure> : <p key={label} className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">{label} unavailable</p>)}</div></div> : <div className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">{(module === "payroll" || module === "payslips" ? [["Basic salary", formatCurrency(record.basicSalary)], ["Gross salary", formatCurrency(record.grossSalary)], ["Net salary", formatCurrency(record.netSalary)], ["Bonus", formatCurrency((record.bonus?.monthly || 0) + (record.bonus?.attendance || 0))], ["Deductions", formatCurrency(Object.values(record.deductions || {}).reduce((sum: number, amount: any) => sum + Number(amount || 0), 0) + (record.additionalDeductions || []).reduce((sum: number, item: any) => sum + Number(item.amount || 0), 0))]] : module === "leaves" ? [["Dates", `${formatDate(record.fromDate || record.from)} – ${formatDate(record.toDate || record.to)}`], ["Leave type", record.leaveType || record.type], ["Reason", record.reason]] : module === "tasks" ? [["Priority", record.priority], ["Due date", record.dueDate ? formatDate(record.dueDate) : "—"], ["Description", record.description]] : module === "assets" ? [["Type", record.type], ["Serial number", record.serialNumber], ["Condition", record.condition]] : module === "documents" ? [["Type", record.type], ["Uploaded", record.createdAt ? formatDate(record.createdAt) : "—"]] : [["Rating", record.rating ? `${record.rating}/5` : "—"], ["Comments", record.comments || record.reviewPeriod]]).filter(([, value]) => value !== undefined && value !== "").map(([label, value]) => <div key={label}><span className="text-xs text-muted-foreground">{label}</span><p className="break-words font-medium">{String(value)}</p></div>)}</div>}
      {module === "documents" && record.url && <a className="mt-3 inline-flex text-sm font-medium text-primary hover:underline" href={record.url} target="_blank" rel="noreferrer">View document<ArrowUpRight className="ml-1 size-4"/></a>}</article>)}</CardContent></Card>
  </div>;
}
