import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim().replace(/^"(.*)"$/, "$1");
    if (!process.env[key]) process.env[key] = value;
  }
}
loadEnvFile(path.join(process.cwd(), ".env.local"));

const MONGODB_URI = process.env.MONGODB_URI?.trim();
const DB_NAME = process.env.MONGODB_DB_NAME?.trim() || "hrms";

if (!MONGODB_URI) {
  throw new Error("MONGODB_URI is not configured in .env.local.");
}

const MODELS = {
  User: mongoose.model("User", new mongoose.Schema({})),
  Employee: mongoose.model("Employee", new mongoose.Schema({})),
  Company: mongoose.model("Company", new mongoose.Schema({})),
  Department: mongoose.model("Department", new mongoose.Schema({})),
  Payroll: mongoose.model("Payroll", new mongoose.Schema({})),
  Attendance: mongoose.model("Attendance", new mongoose.Schema({})),
  Leave: mongoose.model("Leave", new mongoose.Schema({})),
};

const MONTHS = [
  "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
  "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER",
];
async function main() {
  await mongoose.connect(MONGODB_URI, { dbName: DB_NAME });
  console.log("✅ Connected to MongoDB");

  const MODE = process.argv[2] || "admin";
  const EMPLOYEE_EMAIL = process.argv[3] || null;
  const MONTH = process.argv[4] || "DECEMBER";
  const YEAR = Number(process.argv[5]) || 2026;
  const OUTPUT_DIR = path.join(process.cwd(), "payslips");
  if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  let employeeId = null;
  let isAdminView = MODE === "admin";

  if (MODE === "employee") {
    if (!EMPLOYEE_EMAIL) {
      console.error("❌ Usage: node generate-payslip.mjs employee <email> <MONTH> <YEAR>");
      process.exit(1);
    }
    const user = await MODELS.User.findOne({ email: EMPLOYEE_EMAIL }).lean();
    if (!user) throw new Error(`User not found: ${EMPLOYEE_EMAIL}`);
    const emp = await MODELS.Employee.findOne({ userId: user._id }).lean();
    if (!emp) throw new Error(`Employee profile not found for: ${EMPLOYEE_EMAIL}`);
    employeeId = emp._id.toString();
  }

  const payrollQuery = { month: MONTH, year: YEAR };
  if (employeeId) payrollQuery.employeeId = employeeId;

  const payrolls = await MODELS.Payroll.find(payrollQuery).lean();

  if (payrolls.length === 0) {
    console.error(`❌ No payroll found for ${MONTH} ${YEAR}`);
    await mongoose.disconnect();
    process.exit(1);
  }

  for (const payroll of payrolls) {
    const emp = await MODELS.Employee.findById(payroll.employeeId).lean();
    const user = await MODELS.User.findById(emp.userId).lean();
    const company = await MODELS.Company.findById(emp.companyId).lean();
    const dept = emp.departmentId ? await MODELS.Department.findById(emp.departmentId).lean() : null;

    if (!user || !company) {
      console.log(`⏭️  Skipped payslip for ${emp.employeeId} - missing user/company data`);
      continue;
    }

    const fileName = `Payslip_${emp.employeeId}_${MONTH}_${YEAR}.pdf`;
    const filePath = path.join(OUTPUT_DIR, fileName);

    await generatePayslipPDF({
      filePath,
      employee: {
        employeeId: emp.employeeId,
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
        designation: emp.designation,
        department: dept ? dept.name : "N/A",
        joiningDate: emp.joiningDate,
        employmentType: emp.employmentType,
        employmentStage: emp.employmentStage,
      },
      company: {
        name: company.name,
        email: company.email,
        phone: company.phone,
        address: `${company.address}, ${company.city}, ${company.state}, ${company.country}`,
      },
      payroll: {
        month: payroll.month,
        year: payroll.year,
        basicSalary: payroll.basicSalary,
        allowances: payroll.allowances || { houseRent: 0, medical: 0, travel: 0, special: 0 },
        deductions: payroll.deductions || { tax: 0, providentFund: 0, insurance: 0, other: 0 },
        bonus: payroll.bonus || { monthly: 0, attendance: 0 },
        grossSalary: payroll.grossSalary,
        netSalary: payroll.netSalary,
        attendanceSummary: payroll.attendanceSummary || {},
        status: payroll.status,
      },
      isAdminView,
    });

    console.log(`✅ Payslip generated: ${fileName}`);
  }

  await mongoose.disconnect();
  console.log("🎉 All payslips generated!");
}

main().catch((error) => {
  console.error("❌ Payslip generation failed:", error);
  process.exit(1);
});

async function generatePayslipPDF({ filePath, employee, company, payroll, isAdminView }) {
  const jspdf = await import("jspdf");
  const { applyPlugin } = await import("jspdf-autotable");
  const { jsPDF } = jspdf;
  applyPlugin(jsPDF);
  const doc = new jsPDF();
  doc.setFontSize(22);
  doc.setTextColor(37, 99, 235);
  doc.text("SALARY SLIP / PAYSLIP", 20, 25);
  doc.setFontSize(12);
  doc.setTextColor(100, 100, 100);
  doc.text(`Company: ${company.name}`, 20, 38);
  doc.text(`Address: ${company.address}`, 20, 46);
  doc.text(`Period: ${payroll.month} ${payroll.year}`, 20, 54);

  const empTable = [
    ["Employee ID", employee.employeeId],
    ["Name", employee.name],
    ["Email", employee.email],
    ["Designation", employee.designation],
    ["Department", employee.department],
    ["Employment Type", employee.employmentType],
    ["Employment Stage", employee.employmentStage],
    ["Joining Date", new Date(employee.joiningDate).toLocaleDateString()],
  ];

  doc.autoTable({
    startY: 68,
    head: [["Employee Details", ""]],
    body: empTable,
    theme: "grid",
    headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255], fontStyle: "bold" },
    margin: { left: 20, right: 20 },
  });

  let y = doc.lastAutoTable.finalY + 15;

  const salaryRows = [
    ["Basic Salary", `₹${payroll.basicSalary.toLocaleString()}`],
    ["House Rent Allowance", `₹${(payroll.allowances.houseRent || 0).toLocaleString()}`],
    ["Medical Allowance", `₹${(payroll.allowances.medical || 0).toLocaleString()}`],
    ["Travel Allowance", `₹${(payroll.allowances.travel || 0).toLocaleString()}`],
    ["Special Allowance", `₹${(payroll.allowances.special || 0).toLocaleString()}`],
    ["Monthly Bonus", `₹${(payroll.bonus.monthly || 0).toLocaleString()}`],
    ["Attendance Bonus", `₹${(payroll.bonus.attendance || 0).toLocaleString()}`],
    ["Gross Salary", `₹${payroll.grossSalary.toLocaleString()}`],
    ["Tax Deduction", `₹${(payroll.deductions.tax || 0).toLocaleString()}`],
    ["Provident Fund", `₹${(payroll.deductions.providentFund || 0).toLocaleString()}`],
    ["Insurance", `₹${(payroll.deductions.insurance || 0).toLocaleString()}`],
    ["Other Deductions", `₹${(payroll.deductions.other || 0).toLocaleString()}`],
    ["Net Salary (Take Home)", `₹${payroll.netSalary.toLocaleString()}`],
  ];

  doc.autoTable({
    startY: y,
    head: [["Salary Component", "Amount (₹)"]],
    body: salaryRows,
    theme: "grid",
    headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255], fontStyle: "bold" },
    margin: { left: 20, right: 20 },
    styles: { fontSize: 11 },
  });

  y = doc.lastAutoTable.finalY + 15;

  const att = payroll.attendanceSummary || {};
  const attRows = [
    ["Present Days", att.presentDays || 0],
    ["Half Days", att.halfDays || 0],
    ["Absent Days", att.absentDays || 0],
    ["Paid Leave Days", att.paidLeaveDays || 0],
    ["Unpaid Leave Days", att.unpaidLeaveDays || 0],
    ["Working Days", att.workingDays || 0],
    ["Payable Days", att.payableDays || 0],
  ];

  doc.setFontSize(14);
  doc.setTextColor(20, 20, 20);
  doc.text("Attendance Summary", 20, y);
  doc.autoTable({
    startY: y + 8,
    head: [["Metric", "Days"]],
    body: attRows,
    theme: "grid",
    headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255], fontStyle: "bold" },
    margin: { left: 20, right: 20 },
  });

  y = doc.lastAutoTable.finalY + 15;

  doc.setFontSize(10);
  doc.setTextColor(150, 150, 150);
  doc.text(
    `Generated on: ${new Date().toLocaleDateString()} | Status: ${payroll.status} | ${isAdminView ? "Admin View" : "Employee View"}`,
    20,
    y + 10
  );
  doc.text(
    "This is a computer-generated payslip. No signature required.",
    20,
    y + 20
  );

  const pdfBuffer = Buffer.from(doc.output("arraybuffer"));
  fs.writeFileSync(filePath, pdfBuffer);
}