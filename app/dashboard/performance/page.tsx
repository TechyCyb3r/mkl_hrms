"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Plus,
  Star,
  Pencil,
  Trash2,
  Search,
  RefreshCw,
  Users,
  ClipboardCheck,
  TrendingUp,
  FileText,
  Clock,
  User,
  FolderOpen,
  ArrowUpRight,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import apiClient from "@/lib/api-client";
import { formatDate, getInitials } from "@/utils/format";
import { useAuthStore } from "@/store/auth-store";
import { UserRole } from "@/constants/role";

interface Performance {
  _id: string;
  employeeId: {
    _id: string;
    employeeId: string;
    userId?: { firstName: string; lastName: string };
    designation: string;
  };
  reviewerId?: {
    _id: string;
    firstName: string;
    lastName: string;
  };
  reviewPeriod: string;
  rating: number;
  goals: string[];
  achievements: string[];
  areasForImprovement: string[];
  comments?: string;
  status: string;
  createdAt: string;
}

interface Employee {
  _id: string;
  employeeId: string;
  userId: { firstName: string; lastName: string };
}

interface PerformanceSummary {
  employee: { _id: string; employeeId: string; name: string; designation: string; department: string };
  attendance: { score: number | null; records: number; present: number; halfDays: number; absent: number; late: number };
  tasks: { score: number | null; assigned: number; completed: number };
  overallScore: number | null;
  overallRating: number | null;
  review: { count: number; averageRating: number | null };
}

const emptyForm = {
  employeeId: "",
  reviewPeriod: "",
  rating: "3",
  goalsText: "",
  achievementsText: "",
  areasForImprovementText: "",
  comments: "",
  status: "DRAFT",
};

const STATUS_META: Record<
  string,
  { label: string; variant: "default" | "secondary" | "destructive" | "outline" }
> = {
  DRAFT: { label: "Draft", variant: "outline" },
  SUBMITTED: { label: "Submitted", variant: "secondary" },
  APPROVED: { label: "Approved", variant: "default" },
};

const STATUS_OPTIONS = ["DRAFT", "SUBMITTED", "APPROVED"];

// Helper to extract actual error message from API
function getErrorMessage(error: unknown, fallback: string) {
  const axiosError = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };
  return axiosError?.response?.data?.message || axiosError?.message || fallback;
}

function splitLines(value: string): string[] {
  return value
    .split("\n")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export default function PerformancePage() {
  const { user } = useAuthStore();
  const isEmployee = user?.role === UserRole.EMPLOYEE;
  const [performances, setPerformances] = useState<Performance[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPerf, setEditingPerf] = useState<Performance | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [summaries, setSummaries] = useState<PerformanceSummary[]>([]);
  const [summaryLoading, setSummaryLoading] = useState(true);

  const fetchPerformances = useCallback(async () => {
    try {
      setLoading(true);
      const response = await apiClient.get("/performance", {
        params: { search: debouncedSearch || undefined, limit: 100 },
      });
      setPerformances(response.data.data.items);
    } catch (error) {
      console.error("Failed to fetch performance reviews:", error);
      toast.error(getErrorMessage(error, "Failed to load performance reviews."));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch]);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchEmployees = useCallback(async () => {
    if (isEmployee) return;
    try {
      const response = await apiClient.get("/employees", {
        params: { limit: 100 },
      });
      setEmployees(response.data.data.items);
    } catch (error) {
      console.error("Failed to fetch employees:", error);
      toast.error(getErrorMessage(error, "Failed to load employees."));
    }
  }, [isEmployee]);

  const fetchSummaries = useCallback(async () => {
    try {
      setSummaryLoading(true);
      const response = await apiClient.get("/performance/summary");
      setSummaries(response.data.data || []);
    } catch (error) {
      console.error("Failed to fetch performance scorecards:", error);
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPerformances();
  }, [fetchPerformances]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  useEffect(() => {
    fetchSummaries();
  }, [fetchSummaries]);

  const openCreate = () => {
    setEditingPerf(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (perf: Performance) => {
    setEditingPerf(perf);
    setForm({
      employeeId: perf.employeeId._id,
      reviewPeriod: perf.reviewPeriod,
      rating: String(perf.rating),
      goalsText: (perf.goals || []).join("\n"),
      achievementsText: (perf.achievements || []).join("\n"),
      areasForImprovementText: (perf.areasForImprovement || []).join("\n"),
      comments: perf.comments || "",
      status: perf.status,
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    // Validate required fields
    if (!form.employeeId) {
      toast.error("Please select an employee.");
      return;
    }
    if (!form.reviewPeriod.trim()) {
      toast.error("Please enter a review period.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        employeeId: form.employeeId,
        reviewPeriod: form.reviewPeriod.trim(),
        rating: Number(form.rating),
        goals: splitLines(form.goalsText),
        achievements: splitLines(form.achievementsText),
        areasForImprovement: splitLines(form.areasForImprovementText),
        comments: form.comments.trim() || undefined,
        status: form.status,
      };
      if (editingPerf) {
        await apiClient.put(`/performance/${editingPerf._id}`, payload);
        toast.success("Performance review updated successfully.");
      } else {
        await apiClient.post("/performance", payload);
        toast.success("Performance review created successfully.");
      }
      setDialogOpen(false);
      fetchPerformances();
    } catch (error) {
      console.error("Failed to save performance review:", error);
      toast.error(getErrorMessage(error, "Failed to save performance review."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await apiClient.delete(`/performance/${deleteId}`);
      toast.success("Performance review deleted successfully.");
      setDeleteId(null);
      fetchPerformances();
    } catch (error) {
      console.error("Failed to delete performance review:", error);
      toast.error(getErrorMessage(error, "Failed to delete performance review."));
    } finally {
      setDeleting(false);
    }
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex items-center gap-0.5" aria-label={`Rated ${rating} out of 5`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-4 w-4 ${
              star <= rating
                ? "text-amber-500 fill-amber-500"
                : "text-muted-foreground/30"
            }`}
          />
        ))}
      </div>
    );
  };

  const stats = useMemo(() => {
    const total = performances.length;
    const avgRating = total
      ? performances.reduce((sum, p) => sum + p.rating, 0) / total
      : 0;
    const approved = performances.filter((p) => p.status === "APPROVED").length;
    const submitted = performances.filter((p) => p.status === "SUBMITTED").length;
    return { total, avgRating, approved, submitted };
  }, [performances]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{isEmployee ? "My Performance" : "Performance Reviews"}</h1>
          <p className="text-muted-foreground mt-1">{isEmployee ? "Review your submitted performance feedback and ratings." : "Manage employee performance reviews and ratings."}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={fetchPerformances} aria-label="Refresh">
            <RefreshCw className="h-4 w-4" />
          </Button>
          {!isEmployee && <Button onClick={openCreate}>
            <Plus className="h-4 w-4 mr-2" />
            Add Review
          </Button>}
        </div>
      </div>

      {isEmployee ? (
        <Card className="overflow-hidden border-blue-100 bg-gradient-to-br from-white to-blue-50/70">
          <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-base"><TrendingUp className="size-4 text-blue-600" />Automatic 30-day scorecard</CardTitle></CardHeader>
          <CardContent>
            {summaryLoading ? <Skeleton className="h-24 w-full" /> : summaries[0] ? <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border bg-white p-4"><p className="text-xs font-medium text-muted-foreground">Overall score</p><p className="mt-1 text-3xl font-bold text-blue-700">{summaries[0].overallScore === null ? "—" : `${summaries[0].overallScore}%`}</p><p className="mt-1 text-xs text-muted-foreground">{summaries[0].overallRating === null ? "Not enough data yet" : `${summaries[0].overallRating} / 5 rating`}</p></div>
              <div className="rounded-xl border bg-white p-4"><p className="text-xs font-medium text-muted-foreground">Attendance</p><p className="mt-1 text-2xl font-bold">{summaries[0].attendance.score === null ? "—" : `${summaries[0].attendance.score}%`}</p><p className="mt-1 text-xs text-muted-foreground">{summaries[0].attendance.present} present · {summaries[0].attendance.late} late · {summaries[0].attendance.absent} absent</p></div>
              <div className="rounded-xl border bg-white p-4"><p className="text-xs font-medium text-muted-foreground">Task completion</p><p className="mt-1 text-2xl font-bold">{summaries[0].tasks.score === null ? "—" : `${summaries[0].tasks.score}%`}</p><p className="mt-1 text-xs text-muted-foreground">{summaries[0].tasks.completed} of {summaries[0].tasks.assigned} tasks completed</p></div>
            </div> : <p className="text-sm text-muted-foreground">Your automatic scorecard will appear when attendance or task data is available.</p>}
          </CardContent>
        </Card>
      ) : (
        <section className="space-y-3">
          <div><h2 className="text-lg font-semibold">Employee performance folders</h2><p className="text-sm text-muted-foreground">Open an employee folder to see their automatic scorecard and review history.</p></div>
          {summaryLoading ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-32 w-full" />)}</div> : summaries.length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {summaries.map((summary) => <Link key={summary.employee._id} href={`/dashboard/employee-file/${summary.employee._id}?module=performance`} className="group rounded-xl border bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md">
              <div className="flex items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><span className="rounded-lg bg-blue-50 p-2.5 text-blue-600"><FolderOpen className="size-5" /></span><div className="min-w-0"><p className="truncate font-semibold">{summary.employee.name || "Employee"}</p><p className="truncate text-xs text-muted-foreground">{summary.employee.employeeId} · {summary.employee.designation}</p></div></div><ArrowUpRight className="size-4 shrink-0 text-slate-400 transition group-hover:text-blue-600" /></div>
              <div className="mt-4 flex items-end justify-between"><div><p className="text-[11px] uppercase tracking-wide text-muted-foreground">Automatic score</p><p className="text-xl font-bold">{summary.overallScore === null ? "—" : `${summary.overallScore}%`}</p></div><p className="text-xs text-muted-foreground">{summary.review.count} review{summary.review.count === 1 ? "" : "s"}</p></div>
            </Link>)}
          </div> : <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">No employees found.</CardContent></Card>}
        </section>
      )}

      {/* Stats cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-muted-foreground">Total Reviews</div>
                <div className="text-2xl font-bold mt-1">{stats.total}</div>
              </div>
              <div className="p-2 bg-primary/10 rounded-lg">
                <ClipboardCheck className="h-5 w-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-muted-foreground">Avg Rating</div>
                <div className="text-2xl font-bold mt-1 text-amber-600">
                  {stats.avgRating ? stats.avgRating.toFixed(1) : "—"}
                </div>
              </div>
              <div className="p-2 bg-amber-500/10 rounded-lg">
                <TrendingUp className="h-5 w-5 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-muted-foreground">Approved</div>
                <div className="text-2xl font-bold mt-1 text-green-600">{stats.approved}</div>
              </div>
              <div className="p-2 bg-green-500/10 rounded-lg">
                <Users className="h-5 w-5 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-muted-foreground">Submitted</div>
                <div className="text-2xl font-bold mt-1 text-sky-600">{stats.submitted}</div>
              </div>
              <div className="p-2 bg-sky-500/10 rounded-lg">
                <FileText className="h-5 w-5 text-sky-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search performance reviews..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <select aria-label="Filter performance reviews by status" className="h-10 rounded-md border bg-background px-3 text-sm" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option value="ALL">All statuses</option>{STATUS_OPTIONS.map((status) => <option key={status} value={status}>{STATUS_META[status]?.label || status.replace(/_/g, " ")}</option>)}</select>
          </div>
        </CardHeader>
        <CardContent>
          {loading && performances.length === 0 ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {performances.filter((perf) => statusFilter === "ALL" || perf.status === statusFilter).map((perf, index) => {
                const employeeName = perf.employeeId?.userId?.firstName
                  ? `${perf.employeeId.userId.firstName} ${perf.employeeId.userId.lastName || ""}`.trim()
                  : "Unknown Employee";
                const initials = getInitials(
                  perf.employeeId?.userId?.firstName || "?",
                  perf.employeeId?.userId?.lastName
                );
                const reviewerName = perf.reviewerId
                  ? `${perf.reviewerId.firstName} ${perf.reviewerId.lastName || ""}`.trim()
                  : "—";

                return (
                  <motion.div
                    key={perf._id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(index * 0.05, 0.5) }}
                    className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-start gap-4 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-sm">
                        {initials}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold truncate">{employeeName}</span>
                          <span className="text-xs text-muted-foreground">
                            {perf.employeeId?.employeeId}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
                          <Badge variant="outline" className="text-xs">
                            {perf.reviewPeriod}
                          </Badge>
                          <span className="flex items-center gap-1">
                            <User className="h-3.5 w-3.5" />
                            {perf.employeeId?.designation || "N/A"}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {formatDate(perf.createdAt)}
                          </span>
                        </div>
                        {perf.goals?.length > 0 && (
                          <div className="text-sm text-muted-foreground line-clamp-1">
                            <span className="font-medium text-foreground">Goals:</span>{" "}
                            {perf.goals.join(", ")}
                          </div>
                        )}
                        {isEmployee && perf.achievements?.length > 0 && <div className="text-sm text-muted-foreground"><span className="font-medium text-foreground">Achievements:</span> {perf.achievements.join(", ")}</div>}
                        {isEmployee && perf.areasForImprovement?.length > 0 && <div className="text-sm text-muted-foreground"><span className="font-medium text-foreground">Development areas:</span> {perf.areasForImprovement.join(", ")}</div>}
                        {isEmployee && perf.comments && <div className="text-sm text-muted-foreground"><span className="font-medium text-foreground">Feedback:</span> {perf.comments}</div>}
                        <div className="mt-1">{renderStars(perf.rating)}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right mr-2 hidden sm:block">
                        <div className="text-xs text-muted-foreground">Reviewer</div>
                        <div className="text-sm font-medium">{reviewerName}</div>
                      </div>
                      <Badge variant={STATUS_META[perf.status]?.variant || "default"}>
                        {STATUS_META[perf.status]?.label || perf.status.replace(/_/g, " ")}
                      </Badge>
                      {!isEmployee && <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => openEdit(perf)}
                        aria-label="Edit review"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>}
                      {!isEmployee && <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setDeleteId(perf._id)}
                        aria-label="Delete review"
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>}
                    </div>
                  </motion.div>
                );
              })}
              {performances.filter((perf) => statusFilter === "ALL" || perf.status === statusFilter).length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <Star className="h-10 w-10 mb-3 opacity-40" />
                  <p className="text-sm">
                    {debouncedSearch || statusFilter !== "ALL"
                      ? "No performance reviews match your search"
                      : "No performance reviews found"}
                  </p>
                  {!isEmployee && <Button variant="link" className="mt-2" onClick={openCreate}>
                    Create the first review
                  </Button>}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingPerf ? "Edit Performance Review" : "Add New Performance Review"}
            </DialogTitle>
            <DialogDescription>
              {editingPerf
                ? "Update the performance review details below."
                : "Fill in the details to create a new performance review."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="employeeId" className="after:content-['*'] after:ml-0.5 after:text-destructive">
                Employee
              </Label>
              <Select
                value={form.employeeId}
                onValueChange={(value) => setForm({ ...form, employeeId: value || "" })}
              >
                <SelectTrigger id="employeeId">
                  <SelectValue placeholder="Select employee" />
                </SelectTrigger>
                <SelectContent>
                  {employees.length === 0 && (
                    <div className="px-3 py-2 text-sm text-muted-foreground">
                      No employees available
                    </div>
                  )}
                  {employees.map((emp) => (
                    <SelectItem key={emp._id} value={emp._id}>
                      {emp.userId?.firstName} {emp.userId?.lastName || ""} ({emp.employeeId})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="reviewPeriod" className="after:content-['*'] after:ml-0.5 after:text-destructive">
                  Review Period
                </Label>
                <Input
                  id="reviewPeriod"
                  value={form.reviewPeriod}
                  onChange={(e) => setForm({ ...form, reviewPeriod: e.target.value })}
                  placeholder="e.g. Q1 2024"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="rating">Rating</Label>
                <Select
                  value={form.rating}
                  onValueChange={(value) => setForm({ ...form, rating: value || "3" })}
                >
                  <SelectTrigger id="rating">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 - Poor</SelectItem>
                    <SelectItem value="2">2 - Below Average</SelectItem>
                    <SelectItem value="3">3 - Average</SelectItem>
                    <SelectItem value="4">4 - Good</SelectItem>
                    <SelectItem value="5">5 - Excellent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="status">Status</Label>
              <Select
                value={form.status}
                onValueChange={(value) => setForm({ ...form, status: value || "DRAFT" })}
              >
                <SelectTrigger id="status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((status) => (
                    <SelectItem key={status} value={status}>
                      {STATUS_META[status]?.label || status}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="goalsText">Goals (one per line)</Label>
              <Textarea
                id="goalsText"
                value={form.goalsText}
                onChange={(e) => setForm({ ...form, goalsText: e.target.value })}
                placeholder={"e.g.\nComplete Q1 project milestone\nReduce response time"}
                rows={3}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="achievementsText">Achievements (one per line)</Label>
              <Textarea
                id="achievementsText"
                value={form.achievementsText}
                onChange={(e) => setForm({ ...form, achievementsText: e.target.value })}
                placeholder={"e.g.\nShipped new feature\nExceeded sales target"}
                rows={3}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="areasForImprovementText">Areas for Improvement (one per line)</Label>
              <Textarea
                id="areasForImprovementText"
                value={form.areasForImprovementText}
                onChange={(e) =>
                  setForm({ ...form, areasForImprovementText: e.target.value })
                }
                placeholder={"e.g.\nTime management\nTechnical skills"}
                rows={3}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="comments">Comments</Label>
              <Textarea
                id="comments"
                value={form.comments}
                onChange={(e) => setForm({ ...form, comments: e.target.value })}
                placeholder="Additional comments..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : editingPerf ? "Save Changes" : "Create Review"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(deleteId)} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Performance Review</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this performance review? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
