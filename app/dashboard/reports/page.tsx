"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, FileText, Printer, Search, Users, CalendarCheck, Wallet, CalendarDays, UserRound, RefreshCw } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import apiClient from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { downloadReportDocx } from "@/utils/report-docx";

interface EmployeeReport {
  _id: string; employeeId: string; name: string; email: string; department: string;
  designation: string; employmentType: string; status: string; salary: number;
  accountRole?: string; employmentStage?: string; manager?: string; joiningDate?: string; terminationDate?: string | null; dateOfBirth?: string | null;
  probationEndDate?: string | null; monthlyBonus?: number; attendanceBonus?: number;
  profileImage?: string; employeeCreatedAt?: string; employeeUpdatedAt?: string;
  gender?: string; phone?: string; address?: string; emergencyContact?: string;
  attendance: { recordedDays: number; presentDays: number; halfDays: number; absentDays: number; leaveDays: number; lateDays: number; workingHours: number };
  leaves: Array<{ type: string; from: string; to: string; status: string; approvalStage?: string }>;
  payroll: { generatedAt?: string; basicSalary?: number; allowances?: Record<string, number>; bonus?: { monthly: number; attendance: number }; additionalEarnings?: Array<{ label: string; amount: number }>; gross: number; deductions: number; deductionBreakdown?: Record<string, number>; additionalDeductions?: Array<{ label: string; amount: number }>; net: number; status: string; generationSource: string; paidLeaveDays: number; unpaidLeaveDays: number; attendanceSummary?: Record<string, number> | null } | null;
}

const money = (amount: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount || 0);

export default function ReportsPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [search, setSearch] = useState("");
  const [reports, setReports] = useState<EmployeeReport[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [snapshotGeneratedAt, setSnapshotGeneratedAt] = useState("");

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const response = await apiClient.get("/reports", { params: { month, year } });
      const items = response.data.data.items as EmployeeReport[];
      setSnapshotGeneratedAt(response.data.data.generatedAt || "");
      setReports(items);
      setSelectedId((current) => items.some((item) => item._id === current) ? current : "");
    } catch (error) { console.error("Failed to generate employee reports:", error); }
    finally { setLoading(false); }
  }, [month, year]);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  const visible = useMemo(() => reports.filter((item) => `${item.name} ${item.employeeId} ${item.email} ${item.department}`.toLowerCase().includes(search.toLowerCase())), [reports, search]);
  const selected = reports.find((item) => item._id === selectedId) || reports[0];
  const totals = useMemo(() => ({
    employees: reports.length,
    present: reports.reduce((n, item) => n + item.attendance.presentDays, 0),
    leaves: reports.reduce((n, item) => n + item.leaves.filter((leave) => leave.status.startsWith("GRANTED")).length, 0),
    payroll: reports.reduce((n, item) => n + (item.payroll?.net || 0), 0),
  }), [reports]);
  const monthLabel = new Date(year, month - 1, 1).toLocaleString("en-US", { month: "long", year: "numeric" });

  const regenerateReport = async () => {
    setRefreshing(true);
    try {
      await apiClient.post("/reports", { month, year });
      await fetchReports();
    } catch (error) {
      console.error("Failed to save monthly report:", error);
    } finally {
      setRefreshing(false);
    }
  };

  const reportLines = (item: EmployeeReport) => [
    `Period: ${monthLabel}`, `Employee: ${item.name} (${item.employeeId})`, `Email: ${item.email}`,
    `Department: ${item.department}`, `Role: ${item.designation} | Employment: ${item.employmentType} | Status: ${item.status}`,
    `Employment stage: ${item.employmentStage || "—"} | Manager: ${item.manager || "—"} | Probation end: ${item.probationEndDate ? new Date(item.probationEndDate).toLocaleDateString() : "—"}`,
    `Employee record created: ${item.employeeCreatedAt ? new Date(item.employeeCreatedAt).toLocaleDateString() : "—"} | Last updated: ${item.employeeUpdatedAt ? new Date(item.employeeUpdatedAt).toLocaleDateString() : "—"} | Profile image: ${item.profileImage || "—"}`,
    `Account type: ${item.accountRole || "EMPLOYEE"} | Joining date: ${item.joiningDate ? new Date(item.joiningDate).toLocaleDateString() : "—"} | Exit date: ${item.terminationDate ? new Date(item.terminationDate).toLocaleDateString() : "—"}`,
    `Date of birth: ${item.dateOfBirth ? new Date(item.dateOfBirth).toLocaleDateString() : "—"} | Gender: ${item.gender || "—"} | Phone: ${item.phone || "—"} | Emergency contact: ${item.emergencyContact || "—"}`,
    `Address: ${item.address || "—"} | Base salary: ${money(item.salary)} | Monthly bonus: ${money(item.monthlyBonus || 0)} | Attendance bonus: ${money(item.attendanceBonus || 0)}`,
    `Attendance: ${item.attendance.presentDays} present, ${item.attendance.halfDays} half days, ${item.attendance.absentDays} absent, ${item.attendance.leaveDays} leave, ${item.attendance.lateDays} late`,
    `Recorded days: ${item.attendance.recordedDays} | Hours: ${item.attendance.workingHours}`,
    `Leaves: ${item.leaves.length ? item.leaves.map((leave) => `${leave.type} ${new Date(leave.from).toLocaleDateString()}–${new Date(leave.to).toLocaleDateString()} (${leave.status}${leave.approvalStage ? ` / ${leave.approvalStage}` : ""})`).join("; ") : "None"}`,
    `Salary slip: ${item.payroll ? `Generated ${item.payroll.generatedAt ? new Date(item.payroll.generatedAt).toLocaleString() : "date unavailable"} (${item.payroll.generationSource}), basic ${money(item.payroll.basicSalary || 0)}, gross ${money(item.payroll.gross)}, deductions ${money(item.payroll.deductions)}, net ${money(item.payroll.net)} (${item.payroll.status})` : "Not generated for this month"}`,
    ...(item.payroll ? [
      `Allowances: ${Object.entries(item.payroll.allowances || {}).map(([label, amount]) => `${label} ${money(amount)}`).join(", ") || "None"}`,
      `Bonus: monthly ${money(item.payroll.bonus?.monthly || 0)}, attendance ${money(item.payroll.bonus?.attendance || 0)}`,
      `Additional earnings: ${item.payroll.additionalEarnings?.length ? item.payroll.additionalEarnings.map((earning) => `${earning.label} ${money(earning.amount)}`).join(", ") : "None"}`,
      `Deduction breakdown: ${Object.entries(item.payroll.deductionBreakdown || {}).map(([label, amount]) => `${label} ${money(amount)}`).join(", ") || "None"}`,
      `Additional deductions: ${item.payroll.additionalDeductions?.length ? item.payroll.additionalDeductions.map((deduction) => `${deduction.label} ${money(deduction.amount)}`).join(", ") : "None"}`,
    ] : []),
  ];

  const exportPdf = (items: EmployeeReport[]) => {
    const pdf = new jsPDF();
    pdf.setFontSize(16); pdf.text(`Employee Monthly Report — ${monthLabel}`, 14, 18);
    autoTable(pdf, { startY: 26, head: [["Employee", "Department", "Present", "Half", "Absent", "Leaves", "Net Pay"]], body: items.map((item) => [ `${item.name} (${item.employeeId})`, item.department, item.attendance.presentDays, item.attendance.halfDays, item.attendance.absentDays, item.leaves.length, item.payroll ? money(item.payroll.net) : "Pending" ]) });
    for (const item of items) { pdf.addPage(); pdf.setFontSize(15); pdf.text(item.name, 14, 18); autoTable(pdf, { startY: 25, head: [["Monthly detail"]], body: reportLines(item).map((line) => [line]), theme: "grid" }); }
    pdf.save(`employee-report-${year}-${String(month).padStart(2, "0")}.pdf`);
  };
  const exportDocx = (items: EmployeeReport[]) => {
    const lines = items.flatMap((item, index) => [...(index ? [""] : []), ...reportLines(item)]);
    downloadReportDocx(`Employee Monthly Report — ${monthLabel}`, lines, `employee-report-${year}-${String(month).padStart(2, "0")}.docx`);
  };
  const printReport = (items: EmployeeReport[]) => {
    const popup = window.open("", "_blank", "width=900,height=700");
    if (!popup) return;
    const sections = items.map((item) => `<section><h2>${item.name} (${item.employeeId})</h2><pre>${reportLines(item).join("\n")}</pre></section>`).join("");
    popup.document.write(`<html><head><title>Employee Report ${monthLabel}</title><style>body{font:14px Arial;margin:36px;color:#111}h1{font-size:22px}section{page-break-after:always;border-top:1px solid #ddd;padding-top:16px}pre{white-space:pre-wrap;font:14px Arial;line-height:1.8}</style></head><body><h1>Employee Monthly Report — ${monthLabel}</h1>${sections}</body></html>`);
    popup.document.close(); popup.focus(); popup.print();
  };

  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-3xl font-bold tracking-tight">Monthly Employee Reports</h1><p className="text-muted-foreground">Attendance, leave and payroll details for each employee.{snapshotGeneratedAt ? ` Saved snapshot: ${new Date(snapshotGeneratedAt).toLocaleString()}` : ""}</p></div>
      <div className="flex flex-wrap gap-2"><Input type="month" value={`${year}-${String(month).padStart(2, "0")}`} onChange={(e) => { const [y, m] = e.target.value.split("-").map(Number); setYear(y); setMonth(m); }} className="w-44" />
        <Button variant="outline" onClick={regenerateReport} disabled={refreshing || loading}><RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? "animate-spin" : ""}`}/>{refreshing ? "Saving…" : "Regenerate & Save"}</Button>
        <Button variant="outline" disabled={!reports.length} onClick={() => exportPdf(reports)}><Download className="mr-2 h-4 w-4"/>PDF</Button><Button variant="outline" disabled={!reports.length} onClick={() => exportDocx(reports)}><FileText className="mr-2 h-4 w-4"/>DOCX</Button><Button variant="outline" disabled={!reports.length} onClick={() => printReport(reports)}><Printer className="mr-2 h-4 w-4"/>Print</Button></div>
    </div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[{Icon:Users,label:"Employees",value:totals.employees},{Icon:CalendarCheck,label:"Present days",value:totals.present},{Icon:CalendarDays,label:"Approved leave requests",value:totals.leaves},{Icon:Wallet,label:"Net payroll",value:money(totals.payroll)}].map(({Icon,label,value}) => <Card key={label}><CardContent className="flex items-center gap-3 p-5"><div className="rounded-lg bg-primary/10 p-2"><Icon className="h-5 w-5 text-primary"/></div><div><p className="text-sm text-muted-foreground">{label}</p><p className="text-xl font-semibold">{value}</p></div></CardContent></Card>)}</div>
    <div className="grid gap-6 xl:grid-cols-[340px_1fr]">
      <Card><CardHeader><CardTitle>Employees ({visible.length})</CardTitle><div className="relative pt-2"><Search className="absolute left-3 top-5 h-4 w-4 text-muted-foreground"/><Input className="pl-9" placeholder="Search employee..." value={search} onChange={(e) => setSearch(e.target.value)}/></div></CardHeader><CardContent className="max-h-[620px] space-y-2 overflow-auto">{loading ? <p className="text-sm text-muted-foreground">Generating reports…</p> : visible.map((item) => <button key={item._id} type="button" onClick={() => setSelectedId(item._id)} className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors ${selected?._id === item._id ? "border-primary/30 bg-primary/5" : "border-transparent bg-white hover:border-slate-200"}`}><span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600"><UserRound className="size-4"/></span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{item.name}</span><span className="block truncate text-xs text-muted-foreground">{item.employeeId} · {item.department}</span></span></button>)}{!loading && !visible.length && <p className="py-6 text-center text-sm text-muted-foreground">No employees found for this period.</p>}</CardContent></Card>
      <Card><CardHeader className="flex flex-wrap flex-row items-center justify-between gap-3"><CardTitle>Employee report</CardTitle><div className="flex flex-wrap items-center gap-2">{visible.length > 0 && <select aria-label="Filter employee report" value={selected?._id || ""} onChange={(e) => setSelectedId(e.target.value)} className="h-9 max-w-60 rounded-lg border border-slate-200 bg-white px-3 text-sm"><option value="" disabled>Select employee report</option>{visible.map((item) => <option key={item._id} value={item._id}>{item.name} · {item.employeeId}</option>)}</select>}{selected && <div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => exportPdf([selected])}>PDF</Button><Button size="sm" variant="outline" onClick={() => exportDocx([selected])}>DOCX</Button><Button size="sm" variant="outline" onClick={() => printReport([selected])}><Printer className="mr-2 h-4 w-4"/>Print</Button></div>}</div></CardHeader><CardContent>{selected ? <div className="space-y-5">
        <div><h2 className="text-2xl font-semibold">{selected.name}</h2><p className="text-sm text-muted-foreground">{selected.employeeId} · {selected.email}</p><p className="text-sm text-muted-foreground">{selected.designation} · {selected.department} · {selected.status} · {selected.accountRole || "EMPLOYEE"}</p></div>
        <div className="rounded-lg border p-4"><h3 className="mb-3 font-semibold">Employee details</h3><div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3"><div><span className="text-muted-foreground">Joining date</span><strong className="block">{selected.joiningDate ? new Date(selected.joiningDate).toLocaleDateString() : "—"}</strong></div><div><span className="text-muted-foreground">Date of birth</span><strong className="block">{selected.dateOfBirth ? new Date(selected.dateOfBirth).toLocaleDateString() : "—"}</strong></div><div><span className="text-muted-foreground">Gender</span><strong className="block">{selected.gender || "—"}</strong></div><div><span className="text-muted-foreground">Phone</span><strong className="block">{selected.phone || "—"}</strong></div><div><span className="text-muted-foreground">Emergency contact</span><strong className="block">{selected.emergencyContact || "—"}</strong></div><div><span className="text-muted-foreground">Exit date</span><strong className="block">{selected.terminationDate ? new Date(selected.terminationDate).toLocaleDateString() : "—"}</strong></div><div><span className="text-muted-foreground">Employment stage</span><strong className="block">{selected.employmentStage || "—"}</strong></div><div><span className="text-muted-foreground">Reporting manager</span><strong className="block">{selected.manager || "—"}</strong></div><div><span className="text-muted-foreground">Probation end</span><strong className="block">{selected.probationEndDate ? new Date(selected.probationEndDate).toLocaleDateString() : "—"}</strong></div><div><span className="text-muted-foreground">Base salary</span><strong className="block">{money(selected.salary)}</strong></div><div><span className="text-muted-foreground">Monthly bonus</span><strong className="block">{money(selected.monthlyBonus || 0)}</strong></div><div><span className="text-muted-foreground">Attendance bonus</span><strong className="block">{money(selected.attendanceBonus || 0)}</strong></div><div className="sm:col-span-2 lg:col-span-3"><span className="text-muted-foreground">Address</span><strong className="block">{selected.address || "—"}</strong></div></div></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[["Present",selected.attendance.presentDays],["Half days",selected.attendance.halfDays],["Absent",selected.attendance.absentDays],["Working hours",selected.attendance.workingHours],["Late",selected.attendance.lateDays],["Attendance records",selected.attendance.recordedDays]].map(([label,value]) => <div key={String(label)} className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">{label}</p><p className="text-lg font-semibold">{value}</p></div>)}</div>
        <div className="rounded-lg border p-4"><h3 className="mb-2 font-semibold">Leave records</h3>{selected.leaves.length ? <div className="space-y-2">{selected.leaves.map((leave,index) => <div key={`${leave.from}-${index}`} className="flex flex-wrap justify-between gap-2 border-b pb-2 text-sm last:border-0"><span>{leave.type} · {new Date(leave.from).toLocaleDateString()} – {new Date(leave.to).toLocaleDateString()}</span><span>{leave.status}{leave.approvalStage ? ` · ${leave.approvalStage}` : ""}</span></div>)}</div> : <p className="text-sm text-muted-foreground">No leave requests this month.</p>}</div>
        <div className="rounded-lg border p-4"><h3 className="mb-2 font-semibold">Generated salary slip</h3>{selected.payroll ? <><p className="mb-3 text-sm text-muted-foreground">Generated {selected.payroll.generatedAt ? new Date(selected.payroll.generatedAt).toLocaleString() : "date unavailable"} · {selected.payroll.generationSource}</p><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><div>Basic salary<strong className="block">{money(selected.payroll.basicSalary || 0)}</strong></div><div>Gross<strong className="block">{money(selected.payroll.gross)}</strong></div><div>Deductions<strong className="block">{money(selected.payroll.deductions)}</strong></div><div>Net pay<strong className="block">{money(selected.payroll.net)}</strong></div><div>Status<strong className="block">{selected.payroll.status}</strong></div><div>Paid leave<strong className="block">{selected.payroll.paidLeaveDays} day(s)</strong></div><div>Unpaid leave<strong className="block">{selected.payroll.unpaidLeaveDays} day(s)</strong></div><div>Monthly bonus<strong className="block">{money(selected.payroll.bonus?.monthly || 0)}</strong></div><div>Attendance bonus<strong className="block">{money(selected.payroll.bonus?.attendance || 0)}</strong></div>{Object.entries(selected.payroll.allowances || {}).map(([label, amount]) => <div key={label}>{label}<strong className="block">{money(amount)}</strong></div>)}{Object.entries(selected.payroll.deductionBreakdown || {}).map(([label, amount]) => <div key={label}>{label} deduction<strong className="block">{money(amount)}</strong></div>)}</div>{(selected.payroll.additionalEarnings?.length || selected.payroll.additionalDeductions?.length) ? <div className="mt-4 grid gap-3 sm:grid-cols-2">{selected.payroll.additionalEarnings?.map((item, index) => <div key={`earning-${index}`}>{item.label}<strong className="block">+{money(item.amount)}</strong></div>)}{selected.payroll.additionalDeductions?.map((item, index) => <div key={`deduction-${index}`}>{item.label}<strong className="block">−{money(item.amount)}</strong></div>)}</div> : null}</> : <p className="text-sm text-muted-foreground">Salary slip has not been generated for this month.</p>}</div>
      </div> : <p className="py-10 text-center text-muted-foreground">Select an employee to view their monthly details.</p>}</CardContent></Card>
    </div>
  </div>;
}
