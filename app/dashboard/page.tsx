"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Users,
  CalendarCheck,
  CalendarDays,
  Wallet,
  TrendingUp,
  Megaphone,
  Bell,
  Clock,
  FileText,
  ArrowRight,
  LogOut,
  Package,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import apiClient from "@/lib/api-client";
import { formatCompactNumber, formatCurrency, formatDate } from "@/utils/format";
import { useAuthStore } from "@/store/auth-store";
import { UserRole } from "@/constants/role";
import { toast } from "sonner";
import Link from "next/link";
import { captureAttendanceProof } from "@/lib/attendance-proof";
import { TeamCalendar } from "@/components/dashboard/team-calendar";

export default function DashboardPage() {
  const { user, logout } = useAuthStore();
  const isEmployee = user?.role === UserRole.EMPLOYEE;

  if (isEmployee) return <EmployeeView user={user} onLogout={logout} />;
  return <AdminView user={user} />;
}

function EmployeeView({ user, onLogout }: any) {
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [holidays, setHolidays] = useState<any[]>([]);
  const [assets, setAssets] = useState<any[]>([]);
  const [payslips, setPayslips] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any>(null);
  const [performanceSummary, setPerformanceSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [attendanceSubmitting, setAttendanceSubmitting] = useState(false);

  const fetchAll = async () => {
    try {
      const [a, n, h, as, at, ps, performance] = await Promise.all([
        apiClient.get("/announcements", { params: { limit: 10 } }),
        apiClient.get("/notifications", { params: { limit: 10 } }),
        apiClient.get("/holidays", { params: { limit: 50 } }),
        apiClient.get("/assets", { params: { limit: 50 } }),
        apiClient.get("/attendance"),
        apiClient.get("/payroll", { params: { limit: 3 } }),
        apiClient.get("/performance/summary").catch(() => ({ data: { data: [] } })),
      ]);
      setAnnouncements(a.data.data.items || []);
      setNotifications(n.data.data.items || []);
      setHolidays(h.data.data.items || []);
      setAssets(as.data.data.items || []);
      setAttendance(at.data.data?.today || null);
      setPayslips(ps.data.data.items || []);
      setPerformanceSummary(performance.data.data?.[0] || null);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, []);

  const submitAttendanceAction = async (action: "check-in" | "check-out") => {
    if (attendanceSubmitting) return;
    setAttendanceSubmitting(true);
    try {
      const proof = await captureAttendanceProof();
      await apiClient.post(`/attendance/${action}`, { proof });
      await fetchAll();
      toast.success(action === "check-in" ? "Checked in successfully." : "Checked out successfully.");
    } catch (error: any) {
      toast.error(error?.response?.data?.message || error?.message || "Could not submit attendance.");
    } finally { setAttendanceSubmitting(false); }
  };

  const logoutFn = async () => { await fetch("/api/auth/logout", { method: "POST" }); onLogout(); window.location.href = "/login"; };
  const firstName = user?.firstName || "Employee";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Welcome, {firstName} </h1>
          <p className="text-sm text-muted-foreground">Your personal workspace — attendance, documents & updates.</p>
        </div>
        <Button variant="outline" size="sm" onClick={logoutFn}><LogOut className="h-4 w-4 mr-2" />Sign Out</Button>
      </div>

      <Card className="bg-gradient-to-br from-blue-600 to-blue-700 text-white border-0">
        <CardContent className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="text-sm text-blue-100 font-medium flex items-center gap-2"><Clock className="h-4 w-4" />My Attendance Today</div>
            <div className="mt-2 text-2xl font-bold">{attendance?.checkIn ? `In: ${formatDate(attendance.checkIn, "hh:mm a")}` : "Not checked in yet"}</div>
            {attendance?.checkOut && <div className="text-sm text-blue-100">Out: {formatDate(attendance.checkOut, "hh:mm a")}</div>}
          </div>
          <div className="flex flex-wrap gap-2 space-x-0">
            {!attendance?.checkIn && <Button onClick={() => void submitAttendanceAction("check-in")} disabled={attendanceSubmitting} className="bg-white text-blue-700 hover:bg-blue-50">{attendanceSubmitting ? "Recording…" : "Check In"}</Button>}
            {attendance?.checkIn && !attendance?.checkOut && <Button onClick={() => void submitAttendanceAction("check-out")} disabled={attendanceSubmitting} className="bg-blue-50 text-blue-700 hover:bg-blue-100">{attendanceSubmitting ? "Recording…" : "Check Out"}</Button>}
          </div>
        </CardContent>
      </Card>

      <Card className="overflow-hidden border-indigo-100 bg-gradient-to-r from-white via-indigo-50/40 to-blue-50/70">
        <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700"><TrendingUp className="size-4 text-indigo-600" />Automatic performance · last 30 days</div>
            {loading ? <Skeleton className="mt-3 h-7 w-48" /> : <p className="mt-2 text-sm text-muted-foreground">Attendance and task completion update this score automatically.</p>}
          </div>
          <div className="flex items-center gap-5">
            <div><p className="text-xs text-muted-foreground">Overall</p><p className="text-2xl font-bold text-indigo-700">{performanceSummary?.overallScore == null ? "—" : `${performanceSummary.overallScore}%`}</p></div>
            <div className="hidden border-l pl-5 sm:block"><p className="text-xs text-muted-foreground">Attendance</p><p className="text-lg font-semibold">{performanceSummary?.attendance?.score == null ? "—" : `${performanceSummary.attendance.score}%`}</p></div>
            <div className="hidden border-l pl-5 sm:block"><p className="text-xs text-muted-foreground">Tasks</p><p className="text-lg font-semibold">{performanceSummary?.tasks?.score == null ? "—" : `${performanceSummary.tasks.score}%`}</p></div>
            <Link href="/dashboard/performance" className="inline-flex h-9 items-center justify-center rounded-md border border-input bg-background px-3 text-sm font-medium shadow-xs transition-colors hover:bg-accent hover:text-accent-foreground">View details</Link>
          </div>
        </CardContent>
      </Card>

      <div className="grid items-stretch gap-4 lg:grid-cols-3 lg:gap-6">
        <div className="lg:col-span-2"><TeamCalendar compact dashboard /></div>
        <div className="grid content-start gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <Card size="sm" className="border-violet-100/80 bg-violet-50/45">
            <CardHeader className="flex-row items-center gap-2 pb-0"><Bell className="size-4 text-purple-600"/><CardTitle>My Notifications</CardTitle></CardHeader>
            <CardContent className="pt-2">{loading ? <Skeleton className="h-8 w-full" /> : notifications.length === 0 ? <p className="text-xs text-muted-foreground">No notifications.</p> : <div className="space-y-1.5">{notifications.slice(0, 2).map((n) => <div key={n._id} className="rounded-lg border border-white/70 bg-white/55 px-2.5 py-2"><div className="text-xs font-medium">{n.title}</div><p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{n.message}</p></div>)}</div>}</CardContent>
          </Card>
          <Card size="sm" className="border-emerald-100/80 bg-emerald-50/45">
            <CardContent className="flex items-center justify-between gap-2 p-3">
              <div className="flex min-w-0 items-center gap-2.5"><span className="rounded-lg border border-white/70 bg-white/65 p-2 text-green-700 shadow-sm"><FileText className="size-4" /></span><div><h2 className="text-sm font-semibold">My Documents</h2><p className="text-xs text-muted-foreground">View your documents</p></div></div>
              <Link href="/dashboard/documents" className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg bg-primary px-2.5 text-xs font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90">Open<ArrowRight className="ml-1 size-3.5" /></Link>
            </CardContent>
          </Card>
          <Card size="sm" className="border-orange-100/80 bg-orange-50/40">
            <CardHeader className="flex-row items-center gap-2 pb-0"><CalendarDays className="size-4 text-orange-600"/><CardTitle>Holidays</CardTitle></CardHeader>
            <CardContent className="pt-2">{loading ? <Skeleton className="h-8 w-full"/> : holidays.length ? <div className="space-y-1">{holidays.slice(0, 2).map((holiday) => <div key={holiday._id} className="flex items-center justify-between gap-2 rounded-lg border border-white/70 bg-white/55 px-2.5 py-1.5"><span className="truncate text-xs font-medium">{holiday.name}</span><span className="shrink-0 text-[10px] text-muted-foreground">{formatDate(holiday.date, "MMM d")}</span></div>)}</div> : <p className="text-xs text-muted-foreground">No holidays listed.</p>}</CardContent>
          </Card>
          <Card size="sm" className="border-emerald-100/80 bg-emerald-50/40">
            <CardHeader className="flex-row items-center justify-between pb-0"><CardTitle className="flex items-center gap-2"><Wallet className="size-4 text-emerald-600"/>My Payslips</CardTitle><Link href="/dashboard/payroll" className="text-xs font-medium text-primary hover:underline">View all</Link></CardHeader>
            <CardContent className="pt-2">{loading ? <Skeleton className="h-8 w-full"/> : payslips.length ? <div className="space-y-1">{payslips.slice(0, 2).map((payslip) => <div key={payslip._id} className="flex items-center justify-between gap-2 rounded-lg border border-white/70 bg-white/55 px-2.5 py-1.5"><span className="text-xs font-medium">{payslip.month} {payslip.year}</span><span className="text-xs font-semibold">{formatCurrency(payslip.netSalary)}</span></div>)}</div> : <p className="text-xs text-muted-foreground">Payslips appear after payroll is generated.</p>}</CardContent>
          </Card>
          <Card size="sm" className="border-indigo-100/80 bg-indigo-50/40">
            <CardHeader className="flex-row items-center gap-2 pb-0"><Package className="size-4 text-indigo-600"/><CardTitle>My Assets</CardTitle></CardHeader>
            <CardContent className="pt-2">{loading ? <Skeleton className="h-8 w-full"/> : assets.length ? <div className="space-y-1">{assets.slice(0, 2).map((asset) => <div key={asset._id} className="flex items-center justify-between gap-2 rounded-lg border border-white/70 bg-white/55 px-2.5 py-1.5"><span className="truncate text-xs font-medium">{asset.name}</span><Badge variant={asset.status === "ASSIGNED" ? "default" : "secondary"} className="text-[9px]">{asset.status}</Badge></div>)}</div> : <p className="text-xs text-muted-foreground">No assets assigned.</p>}</CardContent>
          </Card>
        </div>
      </div>

      <div>
          <Card className="border-blue-100/80 bg-blue-50/30">
            <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Megaphone className="h-5 w-5 text-blue-600" />Announcements</CardTitle></CardHeader>
            <CardContent>
              {loading ? <><Skeleton className="h-16 w-full" /><Skeleton className="h-16 w-full mt-2" /></> :
                announcements.length === 0 ? <p className="text-sm text-muted-foreground text-center py-4">No announcements.</p> :
                <div className="space-y-3">{announcements.map((a) => (
                  <div key={a._id} className="p-3 border rounded-lg">
                    <div className="flex items-center gap-2"><Badge variant={a.priority === "URGENT" ? "destructive" : a.priority === "HIGH" ? "default" : "secondary"}>{a.priority}</Badge><span className="font-medium text-sm">{a.title}</span></div>
                    <p className="mt-1 text-sm text-muted-foreground">{a.content}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{formatDate(a.createdAt, "MMM d, yyyy")}</p>
                  </div>))}</div>}
            </CardContent>
          </Card>

      </div>

    </div>
  );
}

function AdminView({ user }: { user: any }) {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [attendance, setAttendance] = useState<any>(null);
  const [attendanceSubmitting, setAttendanceSubmitting] = useState(false);
  const canSubmitAttendance = user?.role !== UserRole.SUPER_ADMIN;

  useEffect(() => {
    let active = true;
    Promise.all([apiClient.get("/dashboard/stats"), apiClient.get("/attendance")])
      .then(([response, attendanceResponse]) => {
        if (active) {
          setStats(response.data.data.stats || response.data.data);
          setAttendance(attendanceResponse.data.data?.today || null);
        }
      })
      .catch((error) => console.error("Could not load dashboard data:", error))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const submitAttendanceAction = async (action: "check-in" | "check-out") => {
    if (attendanceSubmitting) return;
    setAttendanceSubmitting(true);
    try {
      const proof = await captureAttendanceProof();
      const response = await apiClient.post(`/attendance/${action}`, { proof });
      setAttendance(response.data.data);
      toast.success(action === "check-in" ? "Checked in successfully." : "Checked out successfully.");
    } catch (error: any) {
      toast.error(error?.response?.data?.message || error?.message || "Could not submit attendance.");
    } finally { setAttendanceSubmitting(false); }
  };

  const cards = [
    { t: "Total Employees", k: "totalEmployees", icon: Users, c: "text-blue-600", bg: "bg-blue-50" },
    { t: "Today's Attendance", k: "todayAttendance", icon: CalendarCheck, c: "text-orange-600", bg: "bg-orange-50" },
    { t: "Pending Leaves", k: "pendingLeaves", icon: CalendarDays, c: "text-yellow-600", bg: "bg-yellow-50" },
    { t: "Monthly Payroll", k: "monthlyPayroll", icon: Wallet, c: "text-emerald-600", bg: "bg-emerald-50", cur: true },
  ];

  return <div className="space-y-6">
    <div><h1 className="text-3xl font-bold tracking-tight">{user?.role === UserRole.SUPER_ADMIN ? "Super Admin Dashboard" : user?.role === UserRole.HR ? "HR Dashboard" : user?.role === UserRole.MANAGER ? "Manager Dashboard" : user?.role === UserRole.USER_EMPLOYEE ? "User Employee Dashboard" : "Admin Dashboard"}</h1><p className="text-muted-foreground">Workforce overview and shared team calendar</p></div>
    {canSubmitAttendance && <Card className="border-0 bg-gradient-to-br from-blue-600 to-blue-700 text-white"><CardContent className="flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center"><div><div className="flex items-center gap-2 text-sm font-medium text-blue-100"><Clock className="size-4"/>My Attendance Today</div><div className="mt-2 text-2xl font-bold">{attendance?.checkIn ? `In: ${formatDate(attendance.checkIn, "hh:mm a")}` : "Not checked in yet"}</div>{attendance?.checkOut && <div className="text-sm text-blue-100">Out: {formatDate(attendance.checkOut, "hh:mm a")}</div>}</div><div className="flex gap-2">{!attendance?.checkIn && <Button onClick={() => void submitAttendanceAction("check-in")} disabled={attendanceSubmitting} className="bg-white text-blue-700 hover:bg-blue-50">{attendanceSubmitting ? "Recording…" : "Check In"}</Button>}{attendance?.checkIn && !attendance?.checkOut && <Button onClick={() => void submitAttendanceAction("check-out")} disabled={attendanceSubmitting} className="bg-blue-50 text-blue-700 hover:bg-blue-100">{attendanceSubmitting ? "Recording…" : "Check Out"}</Button>}</div></CardContent></Card>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map((card, index) => {
      const Icon = card.icon;
      const value = stats?.[card.k] || 0;
      return <motion.div key={card.k} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}><Card className="transition-shadow hover:shadow-md"><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium text-slate-700">{card.t}</CardTitle><span className={`rounded-lg p-2 ${card.bg}`}><Icon className={`size-4 ${card.c}`}/></span></CardHeader><CardContent>{loading ? <Skeleton className="h-8 w-24"/> : <div className="text-2xl font-bold">{card.cur ? formatCurrency(value) : formatCompactNumber(value)}</div>}</CardContent></Card></motion.div>;
    })}</div>
    <TeamCalendar compact />
  </div>;
}
