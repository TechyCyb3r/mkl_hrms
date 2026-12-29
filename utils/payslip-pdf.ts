import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export interface PayslipPdfRecord {
  month: string;
  year: number;
  createdAt: string;
  basicSalary: number;
  allowances?: Record<string, number>;
  deductions: Record<string, number>;
  grossSalary: number;
  netSalary: number;
  status: string;
  bonus?: { monthly: number; attendance: number };
  additionalEarnings?: Array<{ label: string; amount: number }>;
  additionalDeductions?: Array<{ label: string; amount: number }>;
  attendanceSummary?: {
    calendarDays?: number;
    workingDays?: number;
    payableDays?: number;
    presentDays?: number;
    halfDays?: number;
    absentDays?: number;
    paidLeaveDays?: number;
    unpaidLeaveDays?: number;
  };
  employeeId?: {
    employeeId?: string;
    designation?: string;
    phone?: string;
    departmentId?: { name?: string } | null;
    userId?: { firstName?: string; lastName?: string; email?: string } | null;
  };
}

const currency = (value: number) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 2,
}).format(Number(value) || 0);

const titleCase = (value: string) => value.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());

export function downloadPayslipPdf(payroll: PayslipPdfRecord) {
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const firstName = payroll.employeeId?.userId?.firstName || "Employee";
  const lastName = payroll.employeeId?.userId?.lastName || "";
  const employeeName = `${firstName} ${lastName}`.trim();
  const period = `${titleCase(payroll.month)} ${payroll.year}`;
  const deductions = Object.entries(payroll.deductions || {}).filter(([, value]) => Number(value) > 0);
  const earnings = [
    ["Basic salary", currency(payroll.basicSalary)],
    ...Object.entries(payroll.allowances || {}).filter(([, value]) => Number(value) > 0).map(([label, value]) => [titleCase(label.replace(/([A-Z])/g, " $1")), currency(value)]),
    ...(payroll.bonus?.monthly ? [["Monthly bonus", currency(payroll.bonus.monthly)]] : []),
    ...(payroll.bonus?.attendance ? [["Attendance bonus", currency(payroll.bonus.attendance)]] : []),
    ...(payroll.additionalEarnings || []).map((item) => [item.label, currency(item.amount)]),
  ];
  const deductionRows = [
    ...deductions.map(([label, value]) => [titleCase(label.replace(/([A-Z])/g, " $1")), currency(Number(value))]),
    ...(payroll.additionalDeductions || []).map((item) => [item.label, currency(item.amount)]),
  ];

  pdf.setFillColor(10, 53, 112);
  pdf.rect(0, 0, pageWidth, 48, "F");
  pdf.setFillColor(255, 174, 0);
  pdf.rect(0, 46, pageWidth, 2, "F");
  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(18);
  pdf.text("MKL", 16, 18);
  pdf.setFontSize(8);
  pdf.setFont("helvetica", "normal");
  pdf.text("CIVIL CONSULTANT SERVICES", 16, 25);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(20);
  pdf.text("SALARY SLIP", pageWidth - 16, 19, { align: "right" });
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.text(period, pageWidth - 16, 27, { align: "right" });

  pdf.setTextColor(30, 41, 59);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(13);
  pdf.text(employeeName, 16, 62);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  const details = [
    [`Employee ID: ${payroll.employeeId?.employeeId || "—"}`, `Department: ${payroll.employeeId?.departmentId?.name || "—"}`],
    [`Designation: ${payroll.employeeId?.designation || "—"}`, `Email: ${payroll.employeeId?.userId?.email || "—"}`],
    [`Phone: ${payroll.employeeId?.phone || "—"}`, `Generated: ${new Date(payroll.createdAt).toLocaleDateString("en-IN")}`],
  ];
  details.forEach((row, index) => {
    const y = 70 + index * 7;
    pdf.text(row[0], 16, y);
    pdf.text(row[1], pageWidth / 2 + 2, y, { maxWidth: pageWidth / 2 - 18 });
  });

  autoTable(pdf, {
    startY: 95,
    head: [["EARNINGS", "AMOUNT"]],
    body: earnings.length ? earnings : [["No earnings recorded", currency(0)]],
    foot: [["Gross earnings", currency(payroll.grossSalary)]],
    theme: "grid",
    styles: { font: "helvetica", fontSize: 9, cellPadding: 3, textColor: [51, 65, 85], lineColor: [226, 232, 240] },
    headStyles: { fillColor: [10, 53, 112], textColor: [255, 255, 255], fontStyle: "bold" },
    footStyles: { fillColor: [239, 246, 255], textColor: [10, 53, 112], fontStyle: "bold" },
    columnStyles: { 1: { halign: "right" } },
    margin: { left: 16, right: 16 },
  });
  const afterEarnings = (pdf as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 120;
  autoTable(pdf, {
    startY: afterEarnings + 7,
    head: [["DEDUCTIONS", "AMOUNT"]],
    body: deductionRows.length ? deductionRows : [["No deductions recorded", currency(0)]],
    foot: [["Total deductions", currency(deductions.reduce((sum, [, value]) => sum + Number(value), 0) + (payroll.additionalDeductions || []).reduce((sum, item) => sum + Number(item.amount), 0))]],
    theme: "grid",
    styles: { font: "helvetica", fontSize: 9, cellPadding: 3, textColor: [51, 65, 85], lineColor: [226, 232, 240] },
    headStyles: { fillColor: [71, 85, 105], textColor: [255, 255, 255], fontStyle: "bold" },
    footStyles: { fillColor: [248, 250, 252], textColor: [30, 41, 59], fontStyle: "bold" },
    columnStyles: { 1: { halign: "right" } },
    margin: { left: 16, right: 16 },
  });
  const afterDeductions = (pdf as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 190;
  if (afterDeductions + 45 > 278) pdf.addPage();
  const summaryTop = afterDeductions + 45 > 278 ? 20 : afterDeductions + 9;
  pdf.setFillColor(255, 247, 222);
  pdf.roundedRect(16, summaryTop, pageWidth - 32, 22, 3, 3, "F");
  pdf.setTextColor(100, 68, 0);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(10);
  pdf.text("NET PAY", 22, summaryTop + 9);
  pdf.setFontSize(17);
  pdf.text(currency(payroll.netSalary), pageWidth - 22, summaryTop + 15, { align: "right" });
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.text(`Payment status: ${payroll.status}`, 22, summaryTop + 17);

  if (payroll.attendanceSummary) {
    const attendanceY = summaryTop + 31;
    pdf.setTextColor(71, 85, 105);
    pdf.setFontSize(8);
    const attendanceText = `Attendance: ${payroll.attendanceSummary.presentDays ?? 0} present · ${payroll.attendanceSummary.halfDays ?? 0} half days · ${payroll.attendanceSummary.absentDays ?? 0} absent · ${payroll.attendanceSummary.paidLeaveDays ?? 0} paid leave · ${payroll.attendanceSummary.unpaidLeaveDays ?? 0} unpaid leave`;
    pdf.text(attendanceText, 16, Math.min(attendanceY, 280), { maxWidth: pageWidth - 32 });
  }
  const footerY = summaryTop + 48;
  pdf.setDrawColor(226, 232, 240);
  pdf.line(16, footerY, pageWidth - 16, footerY);
  pdf.setTextColor(100, 116, 139);
  pdf.setFontSize(8);
  pdf.text("This is a computer-generated salary slip.", 16, footerY + 6);
  pdf.text("MKL Civil Consultant Services", pageWidth - 16, footerY + 6, { align: "right" });

  const safeEmployeeId = (payroll.employeeId?.employeeId || "employee").replace(/[^a-z0-9-]/gi, "-");
  pdf.save(`MKL-Payslip-${safeEmployeeId}-${payroll.month}-${payroll.year}.pdf`);
}
