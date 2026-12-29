"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Users,
  Building2,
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
  Search,
  Trash2,
  Eye,
  History,
  Waves,
  RefreshCw,
  LayoutDashboard,
  Package,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import apiClient from "@/lib/api-client";
import { formatCompactNumber, formatCurrency, formatDate, getInitials, getFullName } from "@/utils/format";
import { useAuthStore } from "@/store/auth-store";
import { UserRole } from "@/constants/role";
import { toast } from "sonner";
import Link from "next/link";
import { captureAttendanceProof } from "@/lib/attendance-proof";

export default function DashboardPage() {
  const { user, logout } = useAuthStore();
  const isEmployee = user?.role === UserRole.EMPLOYEE;

  if (isEmployee) return <EmployeeView user={user} onLogout={logout} />;
  return <AdminView />;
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

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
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

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Bell className="h-5 w-5 text-purple-600" />My Notifications</CardTitle></CardHeader>
            <CardContent>
              {loading ? <Skeleton className="h-12 w-full" /> :
                notifications.length === 0 ? <p className="text-sm text-muted-foreground text-center py-4">No notifications.</p> :
                <div className="space-y-2">{notifications.map((n) => (
                  <div key={n._id} className="p-3 rounded-lg border">
                    <div className="font-medium text-sm">{n.title}</div>
                    <p className="text-sm text-muted-foreground">{n.message}</p>
                  </div>))}</div>}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><CalendarDays className="h-5 w-5 text-orange-600" />Holidays</CardTitle></CardHeader>
            <CardContent>
              {loading ? <Skeleton className="h-8 w-full" /> :
                holidays.length === 0 ? <p className="text-sm text-muted-foreground text-center py-4">No holidays.</p> :
                <div className="space-y-2">{holidays.slice(0, 8).map((h) => (
                  <div key={h._id} className="flex justify-between items-center p-2 rounded-lg border">
                    <div><div className="text-sm font-medium">{h.name}</div><div className="text-xs text-muted-foreground">{formatDate(h.date, "EEE, MMM d")}</div></div>
                    <Badge variant="outline" className="text-[10px]">{h.type}</Badge>
                  </div>))}</div>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between"><CardTitle className="flex items-center gap-2 text-lg"><Wallet className="h-5 w-5 text-emerald-600" />My Payslips</CardTitle><Link href="/dashboard/payroll" className="text-sm font-medium text-primary hover:underline">View all</Link></CardHeader>
            <CardContent>{loading ? <Skeleton className="h-12 w-full" /> : payslips.length ? <div className="space-y-2">{payslips.map((payslip) => <div key={payslip._id} className="flex items-center justify-between gap-2 rounded-lg border p-3"><div><p className="text-sm font-medium">{payslip.month} {payslip.year}</p><p className="text-xs text-muted-foreground">Net salary</p></div><span className="text-sm font-semibold">{formatCurrency(payslip.netSalary)}</span></div>)}</div> : <p className="py-3 text-sm text-muted-foreground">Payslips will appear here after payroll is generated.</p>}</CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Package className="h-5 w-5 text-indigo-600" />My Assets</CardTitle></CardHeader>
            <CardContent>
              {loading ? <Skeleton className="h-8 w-full" /> :
                assets.length === 0 ? <p className="text-sm text-muted-foreground text-center py-4">No assets assigned.</p> :
                <div className="space-y-2">{assets.map((asset) => (
                  <div key={asset._id} className="p-3 rounded-lg border">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-medium text-sm">{asset.name}</div>
                      <Badge variant={asset.status === "ASSIGNED" ? "default" : asset.status === "MAINTENANCE" ? "outline" : "secondary"} className="text-[10px]">{asset.status}</Badge>
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {asset.type}{asset.serialNumber ? ` • SN: ${asset.serialNumber}` : ""} • {asset.condition}
                    </div>
                  </div>))}</div>}
            </CardContent>
          </Card>

          <Card className="border-green-100 bg-gradient-to-br from-white to-green-50/60">
            <CardContent className="flex items-center justify-between gap-4 p-5">
              <div className="flex min-w-0 items-center gap-3"><span className="rounded-xl bg-green-100 p-3 text-green-700"><FileText className="size-5" /></span><div><h2 className="font-semibold">My Documents</h2><p className="text-sm text-muted-foreground">View and manage your documents</p></div></div>
              <Link href="/dashboard/documents" className="inline-flex h-10 shrink-0 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary/90">Open documents<ArrowRight className="ml-2 size-4" /></Link>
            </CardContent>
          </Card>
        </div>
      </div>

    </div>
  );
}

function AdminView() {
  const [stats, setStats] = useState<any>(null);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    try {
      const [s, e] = await Promise.all([
        apiClient.get("/dashboard/stats"),
        apiClient.get("/employees", { params: { limit: 100 } }),
      ]);
      setStats(s.data.data.stats || s.data.data);
      const firstPage = e.data.data;
      const remainingPages = Number(firstPage.pagination?.totalPages || 1) > 1
        ? await Promise.all(Array.from({ length: Number(firstPage.pagination.totalPages) - 1 }, (_, index) => apiClient.get("/employees", { params: { limit: 100, page: index + 2 } })))
        : [];
      setEmployees([
        ...(firstPage.items || []),
        ...remainingPages.flatMap((page) => page.data.data.items || []),
      ]);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const viewEmployee = async (id: string) => {
    try { const r = await apiClient.get(`/employees/${id}`); setSelected(r.data.data); }
    catch (e) { toast.error("Failed to load employee"); }
  };

  const deleteEmployee = async (id: string) => {
    setDeleting(true);
    try {
      await apiClient.delete(`/employees/${id}`);
      toast.success("Employee deleted");
      setDeleteTarget(null);
      setSelected(null); fetchAll();
    } catch (e: any) { toast.error(e?.response?.data?.message || "Delete failed"); }
    finally { setDeleting(false); }
  };

  const employeeMatchesSearch = (e: any) => {
    if (!search) return true;
    const n = `${e.userId?.firstName || ""} ${e.userId?.lastName || ""} ${e.employeeId} ${e.userId?.email || ""}`.toLowerCase();
    return n.includes(search.toLowerCase());
  };
  const filtered = employees.filter(employeeMatchesSearch);

  const cards = [
    { t: "Total Employees", k: "totalEmployees", icon: Users, c: "text-blue-600", bg: "bg-blue-50" },
    { t: "Active Employees", k: "activeEmployees", icon: TrendingUp, c: "text-green-600", bg: "bg-green-50" },
    { t: "Departments", k: "totalDepartments", icon: Building2, c: "text-purple-600", bg: "bg-purple-50" },
    { t: "Today's Attendance", k: "todayAttendance", icon: CalendarCheck, c: "text-orange-600", bg: "bg-orange-50" },
    { t: "Pending Leaves", k: "pendingLeaves", icon: CalendarDays, c: "text-yellow-600", bg: "bg-yellow-50" },
    { t: "Monthly Payroll", k: "monthlyPayroll", icon: Wallet, c: "text-emerald-600", bg: "bg-emerald-50", cur: true },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
        <p className="text-muted-foreground">Full control of your workforce — manage, view & track employees</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {cards.map((c, i) => {
          const Icon = c.icon;
          const v = stats?.[c.k] || 0;
          return (
            <motion.div key={c.k} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className="hover:shadow-md transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-gray-700">{c.t}</CardTitle>
                  <div className={`p-2 rounded-lg ${c.bg}`}><Icon className={`h-4 w-4 ${c.c}`} /></div>
                </CardHeader>
                <CardContent>
                  {loading ? <Skeleton className="h-8 w-24" /> : <div className="text-2xl font-bold">{c.cur ? formatCurrency(v) : formatCompactNumber(v)}</div>}
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <div className="min-w-0"><CardTitle className="truncate text-lg">Employee Directory ({filtered.length})</CardTitle><p className="mt-1 text-xs text-muted-foreground">View and manage your workforce</p></div>
            </div>
            <div className="relative w-full max-w-xs">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search employees..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                    <th className="pb-2 pr-4">Employee</th>
                    <th className="pb-2 pr-4">ID</th>
                    <th className="pb-2 pr-4">Department</th>
                    <th className="pb-2 pr-4">Designation</th>
                    <th className="pb-2 pr-4">Status</th>
                    <th className="pb-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((emp) => (
                    <tr key={emp._id} className="border-b last:border-0 hover:bg-muted/50">
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium text-primary">
                            {getInitials(emp.userId?.firstName || "", emp.userId?.lastName || "")}
                          </div>
                          <div>
                            <div className="font-medium">{getFullName(emp.userId?.firstName || "", emp.userId?.lastName || "")}</div>
                            <div className="text-xs text-muted-foreground">{emp.userId?.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs">{emp.employeeId}</td>
                      <td className="py-3 pr-4">{emp.departmentId?.name || "-"}</td>
                      <td className="py-3 pr-4">{emp.designation}</td>
                      <td className="py-3 pr-4">
                        <Badge variant={emp.status === "ACTIVE" ? "default" : emp.status === "INACTIVE" ? "secondary" : emp.status === "TERMINATED" ? "destructive" : "outline"}>{emp.status}</Badge>
                      </td>
                      <td className="py-3">
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={() => viewEmployee(emp._id)}><Eye className="h-3.5 w-3.5 mr-1" />View</Button>
                          <Button variant="destructive" size="sm" onClick={() => setDeleteTarget(emp)}><Trash2 className="h-3.5 w-3.5 mr-1" />Delete</Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && <tr><td colSpan={6} className="py-6 text-center text-sm text-muted-foreground">No employees found.</td></tr>}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-medium text-primary">
                    {getInitials(selected.userId?.firstName || "", selected.userId?.lastName || "")}
                  </div>
                  <div>
                    <div>{getFullName(selected.userId?.firstName || "", selected.userId?.lastName || "")}</div>
                    <div className="text-xs text-muted-foreground font-normal">{selected.employeeId} • {selected.userId?.email}</div>
                  </div>
                </DialogTitle>
              </DialogHeader>

              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                <span className="text-muted-foreground">Department</span><span className="font-medium">{selected.departmentId?.name || "-"}</span>
                <span className="text-muted-foreground">Designation</span><span className="font-medium">{selected.designation}</span>
                <span className="text-muted-foreground">Joining Date</span><span className="font-medium">{formatDate(selected.joiningDate)}</span>
                <span className="text-muted-foreground">Salary</span><span className="font-medium">{formatCurrency(selected.salary)}</span>
                <span className="text-muted-foreground">Phone</span><span className="font-medium">{selected.phone || "-"}</span>
                <span className="text-muted-foreground">Status</span><span className="font-medium">{selected.status}</span>
              </div>

              <div className="border-t pt-4">
                <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <History className="h-4 w-4 text-blue-600" /> Edit History
                  {selected.editHistory?.length > 0 && <Badge variant="secondary">{selected.editHistory.length} edits</Badge>}
                </h4>
                {!selected.editHistory || selected.editHistory.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">No edits recorded for this employee.</p>
                ) : (
                  <div className="space-y-2">
                    {selected.editHistory.map((h: any, i: number) => (
                      <div key={i} className="flex items-start gap-3 p-3 rounded-lg border bg-muted/30">
                        <Badge variant="outline" className="mt-0.5 shrink-0">Edited</Badge>
                        <div className="flex-1">
                          <div className="text-sm font-medium">{h.field}</div>
                          <div className="text-xs text-muted-foreground">
                            {h.oldValue || "—"} → <span className="text-foreground font-medium">{h.newValue}</span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xs font-medium">{h.editedBy ? getFullName(h.editedBy.firstName, h.editedBy.lastName) + (h.editedBy.role ? ` (${h.editedBy.role})` : "") : "Unknown"}</div>
                          <div className="text-[10px] text-muted-foreground">{formatDate(h.editedAt, "MMM d, yyyy hh:mm a")}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setSelected(null)}>Close</Button>
                <Button variant="destructive" onClick={() => setDeleteTarget(selected)}>Delete Employee</Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Employee</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-medium text-foreground">
                {deleteTarget ? getFullName(deleteTarget.userId?.firstName || "", deleteTarget.userId?.lastName || "") : ""}
              </span>
              ? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</Button>
            <Button variant="destructive" onClick={() => deleteEmployee(deleteTarget._id)} disabled={deleting}>
              {deleting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
