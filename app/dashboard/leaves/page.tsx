"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Plus,
  CheckCircle2,
  XCircle,
  Clock,
  User,
  FileText,
  CalendarRange,
  RefreshCw,
  Ban,
  ShieldCheck,
  MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProfileImage } from "@/components/ui/profile-image";
import { toast } from "sonner";
import apiClient from "@/lib/api-client";
import { formatDate, formatDateTime, getInitials } from "@/utils/format";
import { useAuthStore } from "@/store/auth-store";
import { EmployeeRecordFolders, EmployeeFolderPerson } from "@/components/dashboard/employee-record-folders";

interface Leave {
  _id: string;
  leaveType: string;
  fromDate: string;
  toDate: string;
  reason: string;
  status: string;
  approvalStage?: "MANAGER" | "HR" | "COMPLETED";
  grantedDays?: number;
  requestedWorkingDays?: number;
  paidDays?: number;
  unpaidDays?: number;
  salaryDeductionEstimate?: number;
  dailySalaryRate?: number;
  approvedBy?: {
    _id: string;
    firstName: string;
    lastName: string;
  } | null;
  approvedAt?: string;
  employeeId: {
    _id: string;
    employeeId?: string;
    designation?: string;
    userId: {
      firstName: string;
      lastName: string;
      email: string;
      profileImage?: string;
    };
    salary?: number;
  };
}

const emptyForm = {
  leaveType: "CASUAL",
  fromDate: "",
  toDate: "",
  reason: "",
};

const STATUS_TABS = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "GRANTED", label: "Granted" },
  { value: "UNGRANTED", label: "Ungranted" },
  { value: "GRANTED_AFTER_DAYS", label: "After Days" },
  { value: "CANCELLED", label: "Cancelled" },
];

// Helper to extract actual error message from API
function getErrorMessage(error: unknown, fallback: string) {
  const axiosError = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };
  return axiosError?.response?.data?.message || axiosError?.message || fallback;
}

type ReviewAction = "GRANTED" | "UNGRANTED" | "GRANTED_AFTER_DAYS";

const LEAVE_TYPE_LABELS: Record<string, string> = {
  CASUAL: "Casual Leave",
  SICK: "Sick Leave",
  EARNED: "Earned Leave",
  MATERNITY: "Maternity Leave",
  PATERNITY: "Paternity Leave",
  UNPAID: "Unpaid Leave",
};

export default function LeavesPage() {
  const { user } = useAuthStore();
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [employees, setEmployees] = useState<EmployeeFolderPerson[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("ALL");
  const [applyOpen, setApplyOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [reviewTarget, setReviewTarget] = useState<Leave | null>(null);
  const [grantedDays, setGrantedDays] = useState("");
  const [showDaysInput, setShowDaysInput] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<Leave | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const isAdmin =
    user?.role === "ADMIN" ||
    user?.role === "SUPER_ADMIN" ||
    user?.role === "HR" ||
    user?.role === "MANAGER";
  const isManager = user?.role === "MANAGER";

  const fetchLeaves = useCallback(async () => {
    try {
      setLoading(true);
      const response = await apiClient.get("/leaves", {
        params: { limit: 100 },
      });
      setLeaves(response.data.data.items);
    } catch (error) {
      console.error("Failed to fetch leaves:", error);
      toast.error(getErrorMessage(error, "Failed to load leave requests."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaves();
  }, [fetchLeaves]);

  useEffect(() => {
    if (!isAdmin) return;
    void (async () => {
      try {
        const first = await apiClient.get("/employees", { params: { limit: 100, page: 1 } });
        const people: EmployeeFolderPerson[] = [...(first.data.data.items || [])];
        const totalPages = Number(first.data.data.pagination?.totalPages || 1);
        for (let page = 2; page <= totalPages; page += 1) {
          const next = await apiClient.get("/employees", { params: { limit: 100, page } });
          people.push(...(next.data.data.items || []));
        }
        setEmployees(people);
      } catch (error) {
        console.error("Failed to load employee folders for leave management:", error);
      }
    })();
  }, [isAdmin]);

  const openReview = useCallback((leave: Leave) => {
    setReviewTarget(leave);
    setGrantedDays("");
    setShowDaysInput(false);
  }, []);

  const closeReviewDialog = useCallback(() => {
    setReviewTarget(null);
    setGrantedDays("");
    setShowDaysInput(false);
  }, []);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const response = await apiClient.post("/leaves", form);
      const estimate = response.data.data;
      toast.success(`Request submitted. Estimated salary deduction: ₹${estimate.salaryDeductionEstimate ?? 0}.`);
      setApplyOpen(false);
      setForm(emptyForm);
      fetchLeaves();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to submit leave application."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusUpdate = async (status: ReviewAction) => {
    if (!reviewTarget) return;

    // Validate days before sending
    if (status === "GRANTED_AFTER_DAYS") {
      const days = Number(grantedDays);
      if (!grantedDays || isNaN(days) || days < 0) {
        toast.error("Please enter a valid number of days.");
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = { status };
      if (status === "GRANTED_AFTER_DAYS") {
        payload.grantedDays = Number(grantedDays);
      }
      await apiClient.put(`/leaves/${reviewTarget._id}/status`, payload);

      const messages: Record<string, string> = {
        GRANTED: "Leave granted successfully.",
        UNGRANTED: "Leave ungranted successfully.",
        GRANTED_AFTER_DAYS: `Leave granted after ${grantedDays} day(s).`,
      };
      toast.success(isManager && status !== "UNGRANTED" ? "Manager approval recorded; sent to HR for final approval." : messages[status] || "Leave status updated successfully.");
      closeReviewDialog();
      fetchLeaves();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to update leave status."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelLeave = async (leave: Leave) => {
    if (!leave) return;
    setCancelling(true);
    try {
      await apiClient.put(`/leaves/${leave._id}/status`, { status: "CANCELLED" });
      toast.success("Leave cancelled successfully.");
      setCancelTarget(null);
      fetchLeaves();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to cancel leave request."));
    } finally {
      setCancelling(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline" | "ghost"> = {
      PENDING: "outline",
      GRANTED: "default",
      UNGRANTED: "destructive",
      GRANTED_AFTER_DAYS: "secondary",
      CANCELLED: "ghost",
    };
    const labels: Record<string, string> = {
      PENDING: "Pending",
      GRANTED: "Granted",
      UNGRANTED: "Ungranted",
      GRANTED_AFTER_DAYS: "After Days",
      CANCELLED: "Cancelled",
    };
    return (
      <Badge variant={variants[status] || "default"} className="min-w-[90px] justify-center">
        {labels[status] || status.replace(/_/g, " ")}
      </Badge>
    );
  };

  const filteredLeaves = useMemo(() => {
    if (activeTab === "ALL") return leaves;
    return leaves.filter((leave) => leave.status === activeTab);
  }, [leaves, activeTab]);

  const pendingCount = useMemo(
    () => leaves.filter((leave) => leave.status === "PENDING").length,
    [leaves]
  );

  const grantedCount = useMemo(
    () => leaves.filter((leave) => leave.status === "GRANTED" || leave.status === "GRANTED_AFTER_DAYS").length,
    [leaves]
  );

  const ungrantedCount = useMemo(
    () => leaves.filter((leave) => leave.status === "UNGRANTED").length,
    [leaves]
  );

  const employeeName = (leave: Leave) =>
    `${leave.employeeId?.userId?.firstName || ""} ${leave.employeeId?.userId?.lastName || ""}`.trim() || "Unknown";

  const approverName = (leave: Leave) =>
    leave.approvedBy
      ? `${leave.approvedBy.firstName || ""} ${leave.approvedBy.lastName || ""}`.trim() || "Unknown"
      : null;

  const leaveFolderEmployees = employees;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Leave Management</h1>
          <p className="text-muted-foreground mt-1">
            {isAdmin
              ? "Review and manage employee leave requests"
              : "Apply for leave and track your requests"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={fetchLeaves} aria-label="Refresh">
            <RefreshCw className="h-4 w-4" />
          </Button>
          {!isAdmin && (
            <Button onClick={() => setApplyOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Apply Leave
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-sm text-muted-foreground">Total Requests</div>
            <div className="text-2xl font-bold mt-1">{leaves.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-sm text-muted-foreground text-amber-600">Pending</div>
            <div className="text-2xl font-bold mt-1 text-amber-600">{pendingCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-sm text-muted-foreground text-green-600">Granted</div>
            <div className="text-2xl font-bold mt-1 text-green-600">{grantedCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-sm text-muted-foreground text-red-600">Ungranted</div>
            <div className="text-2xl font-bold mt-1 text-red-600">{ungrantedCount}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <CardTitle>Leave Requests</CardTitle>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="flex-wrap h-auto">
                {STATUS_TABS.map((tab) => (
                  <TabsTrigger key={tab.value} value={tab.value} className="text-xs">
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          ) : isAdmin ? (
            <EmployeeRecordFolders
              employees={leaveFolderEmployees}
              records={filteredLeaves}
              getEmployeeId={(leave) => leave.employeeId?._id}
              getRecordSearchText={(leave) => `${leave.leaveType} ${leave.reason} ${leave.status} ${leave.fromDate} ${leave.toDate}`}
              recordLabel="leave requests"
              emptyRecordText="No leave requests for this employee under the selected status."
              renderRecord={(leave) => <div className="flex flex-col gap-3 rounded-lg border bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Badge variant="outline">{LEAVE_TYPE_LABELS[leave.leaveType] || leave.leaveType}</Badge>{getStatusBadge(leave.status)}<span className="text-sm text-muted-foreground">{formatDate(leave.fromDate)} – {formatDate(leave.toDate)}</span></div><p className="mt-2 text-sm">{leave.reason}</p><p className="mt-1 text-xs text-muted-foreground">{leave.paidDays ?? 0} paid · {leave.unpaidDays ?? 0} unpaid days · Estimated deduction ₹{Number(leave.salaryDeductionEstimate || 0).toLocaleString("en-IN")}</p>{leave.approvedAt && <p className="mt-1 text-xs text-muted-foreground">Reviewed {formatDateTime(leave.approvedAt)}{approverName(leave) ? ` by ${approverName(leave)}` : ""}</p>}</div>
                {leave.status === "PENDING" && <Button variant="outline" size="sm" onClick={() => openReview(leave)}>Review</Button>}
              </div>}
            />
          ) : (
            <div className="space-y-3">
              {filteredLeaves.map((leave, index) => (
                <motion.div
                  key={leave._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index * 0.05, 0.5) }}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <ProfileImage
                      src={leave.employeeId?.userId?.profileImage}
                      firstName={leave.employeeId?.userId?.firstName}
                      lastName={leave.employeeId?.userId?.lastName}
                      fallback="initials"
                    />
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold">{employeeName(leave)}</span>
                        <span className="text-xs text-muted-foreground">
                          {leave.employeeId?.userId?.email}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
                        <Badge variant="outline" className="text-xs">
                          {LEAVE_TYPE_LABELS[leave.leaveType] || leave.leaveType}
                        </Badge>
                        <span className="flex items-center gap-1">
                          <CalendarRange className="h-3.5 w-3.5" />
                          {formatDate(leave.fromDate)} - {formatDate(leave.toDate)}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2 break-words">
                        <span className="flex items-start gap-1">
                          <FileText className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                          {leave.reason}
                        </span>
                      </p>
                      <p className="text-xs font-medium text-amber-700">Estimated payroll: {leave.paidDays ?? 0} paid day(s), {leave.unpaidDays ?? 0} unpaid day(s) · possible deduction ₹{Number(leave.salaryDeductionEstimate || 0).toLocaleString("en-IN")}</p>
                      {/* Approver info + granted days */}
                      {(leave.status === "GRANTED" ||
                        leave.status === "UNGRANTED" ||
                        leave.status === "GRANTED_AFTER_DAYS") && (
                        <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                          <span className="flex items-center gap-1">
                            <ShieldCheck className="h-3.5 w-3.5 text-green-600" />
                            {approverName(leave) ? `by ${approverName(leave)}` : "by Admin"}
                            {leave.approvedAt ? ` · ${formatDateTime(leave.approvedAt)}` : ""}
                          </span>
                          {leave.status === "GRANTED_AFTER_DAYS" && leave.grantedDays !== undefined && (
                            <span className="flex items-center gap-1 text-amber-600 font-medium">
                              <Clock className="h-3.5 w-3.5" />
                              After {leave.grantedDays} day(s)
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="flex flex-col items-end gap-1">{getStatusBadge(leave.status)}{leave.status === "PENDING" && <span className="text-xs text-muted-foreground">{leave.approvalStage === "MANAGER" ? "Manager approval" : leave.approvalStage === "HR" ? "HR approval" : "Pending review"}</span>}</div>
                    {isAdmin && leave.status === "PENDING" && (
                      <Button variant="outline" size="sm" onClick={() => openReview(leave)}>
                        Review
                      </Button>
                    )}
                    {!isAdmin && leave.status === "PENDING" && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => setCancelTarget(leave)}
                      >
                        <Ban className="h-3.5 w-3.5 mr-1" />
                        Cancel
                      </Button>
                    )}
                  </div>
                </motion.div>
              ))}
              {filteredLeaves.length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <User className="h-10 w-10 mb-3 opacity-40" />
                  <p className="text-sm">
                    {activeTab === "ALL"
                      ? "No leave requests found"
                      : `No ${activeTab.replace(/_/g, " ").toLowerCase()} leave requests`}
                  </p>
                  {!isAdmin && (
                    <Button
                      variant="link"
                      className="mt-2"
                      onClick={() => setApplyOpen(true)}
                    >
                      Apply for leave
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ============ Apply Leave Dialog ============ */}
      <Dialog open={applyOpen} onOpenChange={setApplyOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleApply}>
            <DialogHeader>
              <DialogTitle>Apply for Leave</DialogTitle>
              <DialogDescription>
                Submit your leave request for approval.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="leaveType">Leave Type</Label>
                <select
                  id="leaveType"
                  value={form.leaveType}
                  onChange={(e) => setForm({ ...form, leaveType: e.target.value })}
                  className="flex h-9 w-full rounded-lg border border-slate-200 bg-white/60 px-3 py-1.5 text-sm font-medium text-slate-900 shadow-sm shadow-slate-900/5 backdrop-blur-xl backdrop-saturate-150 outline-none transition-colors focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="CASUAL">Casual Leave</option>
                  <option value="SICK">Sick Leave</option>
                  <option value="EARNED">Earned Leave</option>
                  <option value="MATERNITY">Maternity Leave</option>
                  <option value="PATERNITY">Paternity Leave</option>
                  <option value="UNPAID">Unpaid Leave</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="fromDate">From Date</Label>
                  <Input
                    id="fromDate"
                    type="date"
                    value={form.fromDate}
                    onChange={(e) => setForm({ ...form, fromDate: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="toDate">To Date</Label>
                  <Input
                    id="toDate"
                    type="date"
                    value={form.toDate}
                    onChange={(e) => setForm({ ...form, toDate: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="reason">Reason</Label>
                <Textarea
                  id="reason"
                  placeholder="Please provide a reason for your leave"
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  required
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setApplyOpen(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Submitting..." : "Submit Request"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ============ Review Leave Dialog ============ */}
      <Dialog open={Boolean(reviewTarget)} onOpenChange={(open) => !open && closeReviewDialog()}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Review Leave Request</DialogTitle>
            <DialogDescription>
              {reviewTarget ? employeeName(reviewTarget) : ""} requested{" "}
              {LEAVE_TYPE_LABELS[reviewTarget?.leaveType || ""]?.toLowerCase() || reviewTarget?.leaveType?.toLowerCase() || "leave"}
            </DialogDescription>
          </DialogHeader>

          {reviewTarget && (
            <div className="space-y-5">
              {/* Employee info */}
              <div className="flex items-center gap-3 p-3 rounded-lg border bg-muted/30">
                <ProfileImage
                  src={reviewTarget.employeeId?.userId?.profileImage}
                  firstName={reviewTarget.employeeId?.userId?.firstName}
                  lastName={reviewTarget.employeeId?.userId?.lastName}
                  fallback="initials"
                />
                <div className="min-w-0">
                  <div className="font-semibold">{employeeName(reviewTarget)}</div>
                  <div className="text-sm text-muted-foreground truncate">
                    {reviewTarget.employeeId?.userId?.email}
                  </div>
                </div>
                {getStatusBadge(reviewTarget.status)}
              </div>

              {/* Leave details */}
              <div className="rounded-lg border overflow-hidden">
                <div className="grid grid-cols-2 gap-px bg-muted">
                  <div className="bg-background p-3">
                    <div className="text-xs text-muted-foreground mb-1">Dates</div>
                    <div className="font-medium text-sm flex items-center gap-1.5">
                      <CalendarRange className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      {formatDate(reviewTarget.fromDate)} - {formatDate(reviewTarget.toDate)}
                    </div>
                  </div>
                  <div className="bg-background p-3">
                    <div className="text-xs text-muted-foreground mb-1">Leave Type</div>
                    <div className="font-medium text-sm">
                      {LEAVE_TYPE_LABELS[reviewTarget.leaveType] || reviewTarget.leaveType}
                    </div>
                  </div>
                  <div className="bg-background p-3 col-span-2">
                    <div className="text-xs text-muted-foreground mb-1">Reason</div>
                    <div className="font-medium text-sm break-words flex items-start gap-1.5">
                      <MessageSquare className="h-3.5 w-3.5 mt-0.5 text-muted-foreground shrink-0" />
                      {reviewTarget.reason}
                    </div>
                  </div>
                  <div className="bg-background p-3 col-span-2">
                    <div className="text-xs text-muted-foreground mb-1">Estimated salary impact (working days and leave policy)</div>
                    <div className="font-medium text-sm">{reviewTarget.paidDays ?? 0} paid day(s) · {reviewTarget.unpaidDays ?? 0} unpaid day(s) · estimated deduction ₹{Number(reviewTarget.salaryDeductionEstimate || 0).toLocaleString("en-IN")}</div>
                    <div className="text-xs text-muted-foreground mt-1">This is an estimate; final payroll deduction follows the approved leave days and configured workplace policy.</div>
                  </div>
                </div>
              </div>

              {/* Decision actions - all visible on one screen */}
              <div className="space-y-3">
                <div className="text-sm font-medium text-muted-foreground">Make a decision</div>

                {/* Primary actions */}
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="default"
                    className="h-11 bg-green-600 hover:bg-green-700 text-white"
                    onClick={() => handleStatusUpdate("GRANTED")}
                    disabled={submitting}
                  >
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    {submitting ? "Processing..." : "Approve Leave"}
                  </Button>
                  <Button
                    variant="destructive"
                    className="h-11"
                    onClick={() => handleStatusUpdate("UNGRANTED")}
                    disabled={submitting}
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    {submitting ? "Processing..." : "Reject Leave"}
                  </Button>
                </div>

                {/* Grant after days - inline toggle */}
                <div className="rounded-lg border border-amber-300/40 bg-amber-50/40 overflow-hidden">
                  <Button
                    variant="ghost"
                    className="w-full justify-between h-11 px-4 text-amber-800 hover:bg-amber-100/50"
                    onClick={() => setShowDaysInput((prev) => !prev)}
                    disabled={submitting}
                  >
                    <span className="flex items-center">
                      <Clock className="h-4 w-4 mr-2" />
                      Grant After Days
                    </span>
                    <span className="text-xs text-amber-600">
                      {showDaysInput ? "▾ Close" : "▸ Expand"}
                    </span>
                  </Button>

                  {showDaysInput && (
                    <div className="px-4 pb-4 space-y-3">
                      <div className="space-y-2">
                        <Label htmlFor="grantedDays">Grant After How Many Days?</Label>
                        <div className="flex gap-2">
                          <Input
                            id="grantedDays"
                            type="number"
                            min="0"
                            placeholder="e.g. 3"
                            value={grantedDays}
                            onChange={(e) => setGrantedDays(e.target.value)}
                            autoFocus
                            className="bg-white"
                          />
                          <Button
                            variant="outline"
                            className="border-amber-500/40 text-amber-700 hover:bg-amber-50 hover:text-amber-800 shrink-0"
                            onClick={() => handleStatusUpdate("GRANTED_AFTER_DAYS")}
                            disabled={submitting}
                          >
                            {submitting ? "..." : "Confirm"}
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Leave will be marked as <span className="font-medium text-amber-700">After Days</span> with the specified count.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ============ Cancel Leave Confirmation Dialog ============ */}
      <Dialog open={Boolean(cancelTarget)} onOpenChange={(open) => !open && setCancelTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Cancel Leave Request</DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel this pending leave request? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {cancelTarget && (
            <div className="p-3 rounded-lg border bg-muted/30 text-sm space-y-1">
              <div className="font-medium">
                {LEAVE_TYPE_LABELS[cancelTarget.leaveType] || cancelTarget.leaveType}
              </div>
              <div className="text-muted-foreground">
                {formatDate(cancelTarget.fromDate)} - {formatDate(cancelTarget.toDate)}
              </div>
              <div className="text-muted-foreground line-clamp-2">{cancelTarget.reason}</div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelTarget(null)} disabled={cancelling}>
              No, Keep It
            </Button>
            <Button
              variant="destructive"
              onClick={() => cancelTarget && handleCancelLeave(cancelTarget)}
              disabled={cancelling}
            >
              {cancelling ? "Cancelling..." : "Yes, Cancel Leave"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
