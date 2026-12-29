"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Plus, Wallet, Loader2, RefreshCw, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import apiClient from "@/lib/api-client";
import { formatCurrency } from "@/utils/format";
import { useAuthStore } from "@/store/auth-store";
import { EmployeeRecordFolders, EmployeeFolderPerson } from "@/components/dashboard/employee-record-folders";
import { downloadPayslipPdf } from "@/utils/payslip-pdf";

interface Payroll {
  _id: string;
  createdAt: string;
  employeeId: {
    _id: string;
    userId: { firstName: string; lastName: string; email?: string; role?: string };
    employeeId: string;
    designation?: string;
    phone?: string;
    departmentId?: { name: string } | null;
  };
  month: string;
  year: number;
  basicSalary: number;
  allowances: { houseRent: number; medical: number; travel: number; special: number };
  deductions: { tax: number; providentFund: number; insurance: number; other: number };
  grossSalary: number;
  netSalary: number;
  status: string;
  bonus?: { monthly: number; attendance: number };
  additionalEarnings?: { label: string; amount: number }[];
  additionalDeductions?: { label: string; amount: number }[];
  attendanceSummary?: { calendarDays: number; workingDays: number; employedWorkingDays?: number; payableDays: number; presentDays: number; halfDays: number; absentDays: number; preJoinAbsentDays?: number; postExitAbsentDays?: number; paidLeaveDays: number; unpaidLeaveDays: number; unrecordedDays: number };
  generationSource?: string;
}

interface Employee {
  _id: string;
  employeeId: string;
  salary: number;
  userId: {
    firstName: string;
    lastName: string;
    email: string;
    role?: string;
  } | null;
}

const MONTH_OPTIONS = ["JANUARY","FEBRUARY","MARCH","APRIL","MAY","JUNE","JULY","AUGUST","SEPTEMBER","OCTOBER","NOVEMBER","DECEMBER"];

function currentPayrollPeriod() {
  const now = new Date();
  return { year: now.getFullYear(), monthIndex: now.getMonth() };
}

function getAvailableMonths(year: number) {
  const current = currentPayrollPeriod();
  if (year < current.year) return MONTH_OPTIONS;
  if (year > current.year) return [];
  return MONTH_OPTIONS.slice(0, current.monthIndex + 1);
}

function emptyForm() {
  const currentPeriod = currentPayrollPeriod();
  return {
    employeeId: "",
    month: MONTH_OPTIONS[currentPeriod.monthIndex],
    year: String(currentPeriod.year),
    basicSalary: "",
    earningLabel: "",
    earningAmount: "0",
    deductionLabel: "",
    deductionAmount: "0",
  };
}

interface PayrollPreview {
  basicSalary: number;
  bonus: { monthly: number; attendance: number };
  additionalEarnings: { label: string; amount: number }[];
  additionalDeductions: { label: string; amount: number }[];
  attendanceSummary: { calendarDays: number; workingDays: number; employedWorkingDays: number; payableDays: number; presentDays: number; halfDays: number; absentDays: number; preJoinAbsentDays: number; postExitAbsentDays: number; paidLeaveDays: number; unpaidLeaveDays: number; unrecordedDays: number };
  grossSalary: number;
  deductions: { tax: number; providentFund: number; insurance: number; other: number };
  netSalary: number;
}

export default function PayrollPage() {
  const { user } = useAuthStore();
  const [payrolls, setPayrolls] = useState<Payroll[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [personType, setPersonType] = useState<"EMPLOYEE" | "ADMIN">("EMPLOYEE");
  const [loading, setLoading] = useState(true);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [earningTarget, setEarningTarget] = useState<Payroll | null>(null);
  const [earningLabel, setEarningLabel] = useState("");
  const [earningAmount, setEarningAmount] = useState("0");
  const [adjustmentKind, setAdjustmentKind] = useState<"EARNING" | "DEDUCTION">("EARNING");
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [preview, setPreview] = useState<PayrollPreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [editingBasePay, setEditingBasePay] = useState(false);
  const [yearFilter, setYearFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const availableMonths = getAvailableMonths(Number(form.year));
  const currentPeriod = currentPayrollPeriod();

  const selectableEmployees = employees.filter((employee) => {
    if (!employee.userId) return false;
    const role = employee.userId.role?.toUpperCase();
    const isAdminAccount = role !== "EMPLOYEE";
    return personType === "ADMIN" ? isAdminAccount : !isAdminAccount;
  });

  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN" || user?.role === "HR";
  const isEmployee = user?.role === "EMPLOYEE";
  const filteredPayrolls = payrolls.filter((payroll) => (!yearFilter || String(payroll.year) === yearFilter) && (!statusFilter || payroll.status === statusFilter));
  const payrollFolderEmployees: EmployeeFolderPerson[] = employees
    .filter((employee) => (employee.userId?.role || "EMPLOYEE").toUpperCase() === "EMPLOYEE")
    .map((employee) => ({ _id: employee._id, employeeId: employee.employeeId, userId: employee.userId }));

  const fetchPayrolls = useCallback(async () => {
    try {
      const response = await apiClient.get("/payroll", { params: { limit: 100, page: 1 } });
      const firstPage = response.data.data;
      const otherPages = await Promise.all(Array.from({ length: Math.max(0, firstPage.pagination.totalPages - 1) }, (_, index) =>
        apiClient.get("/payroll", { params: { limit: 100, page: index + 2 } })
      ));
      setPayrolls([...firstPage.items, ...otherPages.flatMap((page) => page.data.data.items)]);
    } catch (error) {
      console.error("Failed to fetch payrolls:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchEmployees = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const response = await apiClient.get("/employees", { params: { limit: 100, page: 1 } });
      const firstPage = response.data.data;
      const otherPages = await Promise.all(Array.from({ length: Math.max(0, firstPage.pagination.totalPages - 1) }, (_, index) =>
        apiClient.get("/employees", { params: { limit: 100, page: index + 2 } })
      ));
      setEmployees([...firstPage.items, ...otherPages.flatMap((page) => page.data.data.items)]);
    } catch {
      // Silently fail
    }
  }, [isAdmin]);

  useEffect(() => {
    fetchPayrolls();
  }, [fetchPayrolls]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  useEffect(() => {
    if (!isAdmin || !form.employeeId || !form.month || !form.year) {
      setPreview(null);
      setPreviewLoading(false);
      return;
    }
    setPreview(null);
    setPreviewLoading(true);
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const response = await apiClient.post("/payroll/preview", {
          employeeId: form.employeeId,
          month: form.month,
          year: Number(form.year),
          basicSalary: form.basicSalary === "" ? undefined : Number(form.basicSalary),
          additionalEarnings: form.earningLabel.trim() && Number(form.earningAmount) > 0
            ? [{ label: form.earningLabel.trim(), amount: Number(form.earningAmount) }]
            : [],
          additionalDeductions: form.deductionLabel.trim() && Number(form.deductionAmount) > 0
            ? [{ label: form.deductionLabel.trim(), amount: Number(form.deductionAmount) }]
            : [],
        });
        if (cancelled) return;
        const estimate = response.data.data as PayrollPreview | null;
        setPreview(estimate);
        if (estimate) setForm((current) => current.basicSalary ? current : { ...current, basicSalary: String(estimate.basicSalary) });
      } catch (error: any) {
        if (!cancelled) {
          setPreview(null);
          console.error("Payroll preview could not be calculated:", error?.response?.data?.message || error);
        }
      } finally {
        if (!cancelled) setPreviewLoading(false);
      }
    }, 350);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [isAdmin, form.employeeId, form.month, form.year, form.basicSalary, form.earningLabel, form.earningAmount]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.employeeId || !form.month || !form.year) {
      toast.error("Select an employee and payroll period first.");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        employeeId: form.employeeId,
        month: form.month,
        year: Number(form.year),
        ...(form.basicSalary !== "" ? { basicSalary: Number(form.basicSalary) } : {}),
        additionalEarnings: form.earningLabel.trim() && Number(form.earningAmount) > 0
          ? [{ label: form.earningLabel.trim(), amount: Number(form.earningAmount) }]
          : [],
        additionalDeductions: form.deductionLabel.trim() && Number(form.deductionAmount) > 0
          ? [{ label: form.deductionLabel.trim(), amount: Number(form.deductionAmount) }]
          : [],
      };
      const response = await apiClient.post("/payroll/run", payload);
      const result = response.data.data;
      if (result.generated > 0) toast.success("Attendance-based payslip generated.");
      else if (result.alreadyGenerated > 0) toast.error("Payroll already exists for this employee and month.");
      else toast.error("No attendance or approved leave data found for this month. Payroll was not generated.");
      setGenerateOpen(false);
      setForm(emptyForm());
      fetchPayrolls();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Payroll generation failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const runMonthlyPayroll = async () => {
    const period = new Date();
    period.setMonth(period.getMonth() - 1);
    setSubmitting(true);
    try {
      const response = await apiClient.post("/payroll/run", {
        month: MONTH_OPTIONS[period.getMonth()],
        year: period.getFullYear(),
        additionalEarnings: [],
      });
      const result = response.data.data;
      toast.success(`${result.generated} payslips generated for ${result.month} ${result.year}; ${result.alreadyGenerated} already existed, ${result.skippedNoAttendance} skipped without attendance.`);
      fetchPayrolls();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Automatic payroll run failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const addEarning = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!earningTarget || !earningLabel.trim() || Number(earningAmount) <= 0) return;
    setSubmitting(true);
    try {
      await apiClient.patch(`/payroll/${earningTarget._id}`, { label: earningLabel.trim(), amount: Number(earningAmount), kind: adjustmentKind });
      toast.success(adjustmentKind === "EARNING" ? "Earning added to this payroll." : "Deduction added to this payroll.");
      setEarningTarget(null);
      setEarningLabel("");
      setEarningAmount("0");
      fetchPayrolls();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Could not add earning to payroll.");
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      DRAFT: "secondary",
      GENERATED: "default",
      PAID: "outline",
    };
    return <Badge variant={variants[status] || "default"}>{status}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{isEmployee ? "My Payslips" : "Payroll"}</h1>
          <p className="text-muted-foreground">
            {isEmployee ? "Your monthly salary slips, attendance, bonuses and deductions." : "Generate payroll from attendance, approved leave and workplace policy."}
          </p>
        </div>
        {isAdmin && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={runMonthlyPayroll} disabled={submitting}>
              {submitting ? <Loader2 className="mr-2 size-4 animate-spin" /> : <RefreshCw className="mr-2 size-4" />}
              Run Previous Month
            </Button>
            <Button onClick={() => { setForm(emptyForm()); setPersonType("EMPLOYEE"); setPreview(null); setEditingBasePay(false); setGenerateOpen(true); }}>
              <Plus className="h-4 w-4 mr-2" />Generate Payroll
            </Button>
          </div>
        )}
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>{isEmployee ? "Payslip History" : `Payroll Records (${filteredPayrolls.length})`}</CardTitle>
          <div className="flex gap-2"><select aria-label="Filter payroll by year" className="h-10 rounded-lg border bg-background px-3 text-sm" value={yearFilter} onChange={(event) => setYearFilter(event.target.value)}><option value="">All years</option>{[...new Set(payrolls.map((payroll) => payroll.year))].sort((a, b) => b - a).map((year) => <option key={year} value={year}>{year}</option>)}</select><select aria-label="Filter payroll by status" className="h-10 rounded-lg border bg-background px-3 text-sm" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">All statuses</option><option value="DRAFT">Draft</option><option value="GENERATED">Generated</option><option value="PAID">Paid</option></select></div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : isAdmin ? (
            <EmployeeRecordFolders
              employees={payrollFolderEmployees}
              records={filteredPayrolls.filter((payroll) => payroll.employeeId?.userId?.role === "EMPLOYEE")}
              getEmployeeId={(payroll) => payroll.employeeId?._id}
              getRecordSearchText={(payroll) => `${payroll.month} ${payroll.year} ${payroll.status} ${payroll.netSalary} ${payroll.employeeId?.employeeId || ""}`}
              recordLabel="payslips"
              emptyRecordText="No payslips match the selected filters."
              renderRecord={(payroll) => <div className="flex flex-col gap-3 rounded-lg border bg-white p-4 sm:flex-row sm:items-start sm:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><strong>{payroll.month} {payroll.year}</strong>{getStatusBadge(payroll.status)}<span className="text-sm font-semibold">Net {formatCurrency(payroll.netSalary)}</span></div><p className="mt-2 text-sm text-muted-foreground">Basic {formatCurrency(payroll.basicSalary)} · Gross {formatCurrency(payroll.grossSalary)} · Deductions {formatCurrency(payroll.deductions.tax + payroll.deductions.providentFund + payroll.deductions.insurance + payroll.deductions.other)}</p>{payroll.attendanceSummary && <p className="mt-1 text-xs text-muted-foreground">Payable days {payroll.attendanceSummary.payableDays} · {payroll.attendanceSummary.presentDays} present · {payroll.attendanceSummary.absentDays ?? 0} absent</p>}<p className="mt-1 text-xs text-muted-foreground">Generated {new Date(payroll.createdAt).toLocaleDateString()}</p></div><div className="flex shrink-0 flex-wrap gap-2"><Button variant="outline" size="sm" onClick={() => downloadPayslipPdf(payroll)}><Download className="mr-1.5 size-4"/>Download PDF</Button>{payroll.status !== "PAID" && <Button variant="outline" size="sm" onClick={() => { setEarningTarget(payroll); setEarningLabel(""); setEarningAmount("0"); setAdjustmentKind("EARNING"); }}><Plus className="mr-1 size-3.5"/>Adjust payroll</Button>}</div></div>}
            />
          ) : (
            <div className="space-y-3">
              {filteredPayrolls.map((payroll, index) => (
                <motion.div
                  key={payroll._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <Wallet className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <div className="font-medium">
                        {isEmployee ? `Payslip · ${payroll.month} ${payroll.year}` : `${payroll.employeeId?.userId?.firstName} ${payroll.employeeId?.userId?.lastName}`}
                      </div>
                      <div className="space-y-0.5 text-sm text-muted-foreground">
                        <div>{payroll.month}/{payroll.year} · {payroll.employeeId?.employeeId || ""} · {payroll.employeeId?.designation || ""}</div>
                        <div>{payroll.employeeId?.userId?.email || ""}{payroll.employeeId?.phone ? ` · ${payroll.employeeId.phone}` : ""}</div>
                        <div>Generated {new Date(payroll.createdAt).toLocaleDateString()} · Basic: {formatCurrency(payroll.basicSalary)} · Gross: {formatCurrency(payroll.grossSalary)} · Deductions: {formatCurrency(payroll.deductions.tax + payroll.deductions.providentFund + payroll.deductions.insurance + payroll.deductions.other)}</div>
                        {payroll.allowances && <div>Allowances: {Object.entries(payroll.allowances).filter(([, amount]) => amount > 0).map(([label, amount]) => `${label} ${formatCurrency(amount)}`).join(" · ") || "None"}</div>}
                        {payroll.bonus && (payroll.bonus.monthly + payroll.bonus.attendance > 0) && <div>Bonus: Monthly {formatCurrency(payroll.bonus.monthly)} · Attendance {formatCurrency(payroll.bonus.attendance)}</div>}
                        {payroll.additionalEarnings?.map((earning, earningIndex) => <div key={`${earning.label}-${earningIndex}`}>{earning.label}: +{formatCurrency(earning.amount)}</div>)}
                        {payroll.additionalDeductions?.map((deduction, deductionIndex) => <div key={`${deduction.label}-${deductionIndex}`}>{deduction.label}: −{formatCurrency(deduction.amount)}</div>)}
                        {payroll.attendanceSummary && <div>Payable days: {payroll.attendanceSummary.payableDays}/{payroll.attendanceSummary.calendarDays || payroll.attendanceSummary.workingDays} {payroll.attendanceSummary.calendarDays ? "calendar" : "working"} days · {payroll.attendanceSummary.presentDays} present · {payroll.attendanceSummary.absentDays ?? 0} absent{payroll.attendanceSummary.preJoinAbsentDays ? ` (${payroll.attendanceSummary.preJoinAbsentDays} before joining)` : ""}</div>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium">{formatCurrency(payroll.netSalary)}</span>
                    {getStatusBadge(payroll.status)}
                    <Button variant="outline" size="sm" onClick={() => downloadPayslipPdf(payroll)}><Download className="mr-1.5 size-4"/>PDF</Button>
                    {isAdmin && payroll.status !== "PAID" && <Button variant="outline" size="sm" onClick={() => { setEarningTarget(payroll); setEarningLabel(""); setEarningAmount("0"); setAdjustmentKind("EARNING"); }}><Plus className="mr-1 size-3.5" />Adjust payroll</Button>}
                  </div>
                </motion.div>
              ))}
              {filteredPayrolls.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  No payroll records found
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Generate Payroll Dialog */}
      <Dialog open={generateOpen} onOpenChange={setGenerateOpen}>
        <DialogContent className="sm:max-w-lg">
          <form onSubmit={handleGenerate}>
            <DialogHeader>
              <DialogTitle>Generate Payroll</DialogTitle>
              <DialogDescription>
                Generate salary slip for an employee.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto pr-1">
              <div className="space-y-2">
                <Label htmlFor="personType">Account type *</Label>
                <select id="personType" value={personType} onChange={(e) => { setPersonType(e.target.value as "EMPLOYEE" | "ADMIN"); setForm({ ...form, employeeId: "", basicSalary: "" }); }} className="flex h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
                  <option value="EMPLOYEE">Employees</option><option value="ADMIN">Admins / sub-admins</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="employeeId">Employee *</Label>
                <select
                  id="employeeId"
                  value={form.employeeId}
                  onChange={(e) => setForm({ ...form, employeeId: e.target.value, basicSalary: "" })}
                  disabled={selectableEmployees.length === 0}
                  required
                  className="flex h-8 w-full rounded-lg border border-slate-200 bg-white/60 px-3 py-1.5 text-sm font-medium text-slate-900 shadow-sm shadow-slate-900/5 backdrop-blur-xl backdrop-saturate-150 outline-none transition-colors focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="">Select employee</option>
                  {selectableEmployees.map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.userId
                        ? `${emp.userId.firstName} ${emp.userId.lastName} (${emp.employeeId})${personType === "ADMIN" ? ` · ${emp.userId.role}` : ""}`
                        : `${emp.employeeId} (account not linked)`}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="month">Month *</Label>
                  <select
                    id="month"
                    value={form.month}
                    onChange={(e) => setForm({ ...form, month: e.target.value, basicSalary: "" })}
                    required
                    className="flex h-8 w-full rounded-lg border border-slate-200 bg-white/60 px-3 py-1.5 text-sm font-medium text-slate-900 shadow-sm shadow-slate-900/5 backdrop-blur-xl backdrop-saturate-150 outline-none transition-colors focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="">Select month</option>
                    {availableMonths.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="year">Year *</Label>
                  <Input
                    id="year"
                    type="number"
                    min="2000"
                    max={currentPeriod.year}
                    value={form.year}
                    onChange={(e) => {
                      const requestedYear = Number(e.target.value);
                      if (!e.target.value) {
                        setForm({ ...form, year: "", month: "", basicSalary: "" });
                        return;
                      }
                      const selectedYear = Math.min(requestedYear, currentPeriod.year);
                      const allowedMonths = getAvailableMonths(selectedYear);
                      const selectedMonth = allowedMonths.includes(form.month) ? form.month : allowedMonths[allowedMonths.length - 1] || "";
                      setForm({ ...form, year: String(selectedYear), month: selectedMonth, basicSalary: "" });
                    }}
                    required
                  />
                </div>
              </div>
              <div className="flex items-center justify-between rounded-lg border bg-white px-4 py-3">
                <span className="text-sm text-muted-foreground">Base pay</span>
                {editingBasePay ? (
                  <Input id="basicSalary" aria-label="Base pay amount" autoFocus className="h-8 w-36 text-right font-semibold" type="number" min="0" step="1" value={form.basicSalary} onChange={(e) => setForm({ ...form, basicSalary: e.target.value })} onBlur={() => setEditingBasePay(false)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); setEditingBasePay(false); } }} />
                ) : (
                  <button type="button" aria-label="Edit base pay amount" onClick={() => setEditingBasePay(true)} className="rounded px-1 text-right text-lg font-semibold tabular-nums text-slate-900 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                    {form.basicSalary === "" ? "—" : formatCurrency(Number(form.basicSalary))}
                  </button>
                )}
              </div>
              {previewLoading && <Skeleton className="h-24 w-full" />}
              {!previewLoading && preview && <div className="rounded-lg border border-blue-100 bg-blue-50/60 p-4 text-sm">
                <div className="flex items-center justify-between font-semibold"><span>Payroll estimate</span><span>{formatCurrency(preview.netSalary)} net</span></div>
                <div className="mt-2 grid grid-cols-2 gap-y-1 text-xs text-slate-600"><span>Calendar days</span><span className="text-right">{preview.attendanceSummary.calendarDays}</span><span>Payable days</span><span className="text-right">{preview.attendanceSummary.payableDays}</span><span>Present / absent</span><span className="text-right">{preview.attendanceSummary.presentDays} / {preview.attendanceSummary.absentDays}</span><span>Gross pay</span><span className="text-right">{formatCurrency(preview.grossSalary)}</span><span>Deductions</span><span className="text-right">{formatCurrency(preview.deductions.tax + preview.deductions.providentFund + preview.deductions.insurance + preview.deductions.other)}</span></div>
                {(preview.attendanceSummary.preJoinAbsentDays > 0 || preview.attendanceSummary.postExitAbsentDays > 0) && <div className="mt-2 border-t border-blue-100 pt-2 text-xs text-slate-600">Absent outside employment: {preview.attendanceSummary.preJoinAbsentDays} before joining · {preview.attendanceSummary.postExitAbsentDays} after exit</div>}
              </div>}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="earningLabel">Bonus / additional earning name</Label>
                  <Input id="earningLabel" placeholder="e.g. Project incentive" value={form.earningLabel} onChange={(e) => setForm({ ...form, earningLabel: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="earningAmount">Amount</Label>
                  <Input id="earningAmount" type="number" min="0" value={form.earningAmount} onChange={(e) => setForm({ ...form, earningAmount: e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="deductionLabel">Additional deduction</Label>
                  <Input id="deductionLabel" placeholder="e.g. Advance recovery" value={form.deductionLabel} onChange={(e) => setForm({ ...form, deductionLabel: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="deductionAmount">Deduction amount</Label>
                  <Input id="deductionAmount" type="number" min="0" step="1" value={form.deductionAmount} onChange={(e) => setForm({ ...form, deductionAmount: e.target.value })} />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setGenerateOpen(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Generate Payroll
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!earningTarget} onOpenChange={(open) => !open && setEarningTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={addEarning}>
            <DialogHeader>
              <DialogTitle>{adjustmentKind === "EARNING" ? "Add earning" : "Add deduction"}</DialogTitle>
              <DialogDescription>
                This adjustment will be recorded in the {earningTarget?.month} {earningTarget?.year} payslip.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2"><Label htmlFor="adjustmentKind">Adjustment type</Label><select id="adjustmentKind" value={adjustmentKind} onChange={(e) => setAdjustmentKind(e.target.value as "EARNING" | "DEDUCTION")} className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm shadow-sm"><option value="EARNING">Additional earning</option><option value="DEDUCTION">Deduction</option></select></div>
              <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label htmlFor="extraLabel">Description</Label><Input id="extraLabel" value={earningLabel} onChange={(e) => setEarningLabel(e.target.value)} placeholder="e.g. Project bonus" required maxLength={80} /></div>
                <div className="space-y-2"><Label htmlFor="extraAmount">Amount</Label><Input id="extraAmount" type="number" min="1" step="1" value={earningAmount} onChange={(e) => setEarningAmount(e.target.value)} required /></div>
              </div>
            </div>
            <DialogFooter><Button type="button" variant="outline" onClick={() => setEarningTarget(null)} disabled={submitting}>Cancel</Button><Button type="submit" disabled={submitting || Number(earningAmount) <= 0}>{submitting && <Loader2 className="mr-2 size-4 animate-spin" />}Add to payslip</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
