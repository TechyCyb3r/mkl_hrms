import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import XLSX from "xlsx";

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
  User: mongoose.model("User", new mongoose.Schema({}, { strict: false })),
  Employee: mongoose.model("Employee", new mongoose.Schema({}, { strict: false })),
  Company: mongoose.model("Company", new mongoose.Schema({}, { strict: false })),
  Department: mongoose.model("Department", new mongoose.Schema({}, { strict: false })),
  Payroll: mongoose.model("Payroll", new mongoose.Schema({}, { strict: false })),
  Attendance: mongoose.model("Attendance", new mongoose.Schema({}, { strict: false })),
  Leave: mongoose.model("Leave", new mongoose.Schema({}, { strict: false })),
  Notification: mongoose.model("Notification", new mongoose.Schema({}, { strict: false })),
  Document: mongoose.model("Document", new mongoose.Schema({}, { strict: false })),
  Task: mongoose.model("Task", new mongoose.Schema({}, { strict: false })),
  Performance: mongoose.model("Performance", new mongoose.Schema({}, { strict: false })),
  Holiday: mongoose.model("Holiday", new mongoose.Schema({}, { strict: false })),
  Announcement: mongoose.model("Announcement", new mongoose.Schema({}, { strict: false })),
  AuditLog: mongoose.model("AuditLog", new mongoose.Schema({}, { strict: false })),
};

const REPORT_DIR = path.join(process.cwd(), "hr-reports");
if (!fs.existsSync(REPORT_DIR)) fs.mkdirSync(REPORT_DIR, { recursive: true });

const MONTH = "DECEMBER";
const YEAR = 2026;

async function main() {
  await mongoose.connect(MONGODB_URI, { dbName: DB_NAME });
  console.log("✅ Connected to MongoDB");

  await generateEmployeeReport();
  await generatePayrollReport();
  await generateAttendanceReport();
  await generateLeaveReport();
  await generateTaskReport();
  await generatePerformanceReport();
  await generateDocumentReport();
  await generateNotificationReport();
  await generateHolidayReport();
  await generateAnnouncementReport();
  await generateDepartmentReport();
  await generateAuditReport();
  await generateCombinedExcel();

  await mongoose.disconnect();
  console.log("\n🎉 All reports generated successfully in hr-reports/ folder!");
}

async function generateEmployeeReport() {
  const employees = await MODELS.Employee.find().lean();
  const users = await MODELS.User.find().lean();
  const companies = await MODELS.Company.find().lean();
  const departments = await MODELS.Department.find().lean();

  const userMap = new Map(users.map(u => [u._id.toString(), u]));
  const companyMap = new Map(companies.map(c => [c._id.toString(), c]));
  const deptMap = new Map(departments.map(d => [d._id.toString(), d]));

  const lines = [];
  lines.push("=".repeat(80));
  lines.push("EMPLOYEE REPORT - worksphere HRMS");
  lines.push("=".repeat(80));
  lines.push("Simple meaning: This report shows all employees working in the company.");
  lines.push("Total Employees: " + employees.length);
  lines.push("-".repeat(80));
  lines.push("");
  lines.push("ID | Name | Email | Designation | Department | Salary | Status");
  lines.push("-".repeat(80));

  for (const emp of employees) {
    const user = userMap.get(emp.userId?.toString());
    const company = companyMap.get(emp.companyId?.toString());
    const dept = deptMap.get(emp.departmentId?.toString());
    const name = user ? `${user.firstName} ${user.lastName}` : "Unknown";
    const email = user ? user.email : "N/A";
    const desig = emp.designation || "N/A";
    const deptName = dept ? dept.name : "N/A";
    const companyName = company ? company.name : "N/A";
    const salary = emp.salary ? `₹${emp.salary.toLocaleString()}` : "N/A";
    const status = emp.status || "N/A";
    lines.push(`${emp.employeeId} | ${name} | ${email} | ${desig} | ${deptName} | ${salary} | ${status}`);
  }

  lines.push("");
  lines.push("-".repeat(80));
  lines.push("End of Employee Report");
  fs.writeFileSync(path.join(REPORT_DIR, "01_Employee_Report.txt"), lines.join("\n"));
  console.log("✅ Employee report generated");
}

async function generatePayrollReport() {
  const payrolls = await MODELS.Payroll.find({ month: MONTH, year: YEAR }).lean();
  const employees = await MODELS.Employee.find().lean();
  const users = await MODELS.User.find().lean();
  const userMap = new Map(users.map(u => [u._id.toString(), u]));
  const empMap = new Map(employees.map(e => [e._id.toString(), e]));

  const lines = [];
  lines.push("=".repeat(80));
  lines.push("PAYROLL / SALARY REPORT - " + MONTH + " " + YEAR);
  lines.push("=".repeat(80));
  lines.push("Simple meaning: This report shows how much salary each employee gets.");
  lines.push("Total Payrolls: " + payrolls.length);
  lines.push("-".repeat(80));
  lines.push("");
  lines.push("Emp ID | Name | Basic | Allowances | Deductions | Gross | Net Take-Home");
  lines.push("-".repeat(80));

  let totalGross = 0;
  let totalNet = 0;

  for (const p of payrolls) {
    const emp = empMap.get(p.employeeId?.toString());
    const user = emp && userMap.get(emp.userId?.toString());
    const name = user ? `${user.firstName} ${user.lastName}` : "Unknown";
    const empId = emp ? emp.employeeId : "N/A";
    const basic = p.basicSalary || 0;
    const allowances = p.allowances ? Object.values(p.allowances).reduce((a, b) => a + b, 0) : 0;
    const deductions = p.deductions ? Object.values(p.deductions).reduce((a, b) => a + b, 0) : 0;
    const gross = p.grossSalary || 0;
    const net = p.netSalary || 0;
    totalGross += gross;
    totalNet += net;
    lines.push(`${empId} | ${name} | ₹${basic} | ₹${allowances} | ₹${deductions} | ₹${gross} | ₹${net}`);
  }

  lines.push("-".repeat(80));
  lines.push(`TOTAL | | | | | ₹${totalGross.toLocaleString()} | ₹${totalNet.toLocaleString()}`);
  lines.push("");
  lines.push("What this means:");
  lines.push("- Gross Salary: Total money before deducting tax and PF");
  lines.push("- Net Salary: Money that actually comes to employee's bank account");
  lines.push("- End of Payroll Report");
  fs.writeFileSync(path.join(REPORT_DIR, "02_Payroll_Report.txt"), lines.join("\n"));
  console.log("✅ Payroll report generated");
}

async function generateAttendanceReport() {
  const attendance = await MODELS.Attendance.find().lean();
  const employees = await MODELS.Employee.find().lean();
  const users = await MODELS.User.find().lean();
  const userMap = new Map(users.map(u => [u._id.toString(), u]));
  const empMap = new Map(employees.map(e => [e._id.toString(), e]));

  const lines = [];
  lines.push("=".repeat(80));
  lines.push("ATTENDANCE REPORT");
  lines.push("=".repeat(80));
  lines.push("Simple meaning: This shows who came to office and who was absent.");
  lines.push("Total Attendance Records: " + attendance.length);
  lines.push("-".repeat(80));
  lines.push("");
  lines.push("Emp ID | Name | Date | Status");
  lines.push("-".repeat(80));

  for (const a of attendance) {
    const emp = empMap.get(a.employeeId?.toString());
    const user = emp && userMap.get(emp.userId?.toString());
    const name = user ? `${user.firstName} ${user.lastName}` : "Unknown";
    const empId = emp ? emp.employeeId : "N/A";
    const date = a.date ? new Date(a.date).toLocaleDateString() : "N/A";
    const status = a.status || "N/A";
    lines.push(`${empId} | ${name} | ${date} | ${status}`);
  }

  lines.push("");
  lines.push("Status meaning:");
  lines.push("- PRESENT: Employee came to office");
  lines.push("- ABSENT: Employee did not come");
  lines.push("- HALF_DAY: Employee came for half day");
  lines.push("- LEAVE: Employee was on approved leave");
  lines.push("End of Attendance Report");
  fs.writeFileSync(path.join(REPORT_DIR, "03_Attendance_Report.txt"), lines.join("\n"));
  console.log("✅ Attendance report generated");
}

async function generateLeaveReport() {
  const leaves = await MODELS.Leave.find().lean();
  const employees = await MODELS.Employee.find().lean();
  const users = await MODELS.User.find().lean();
  const userMap = new Map(users.map(u => [u._id.toString(), u]));
  const empMap = new Map(employees.map(e => [e._id.toString(), e]));

  const lines = [];
  lines.push("=".repeat(80));
  lines.push("LEAVE REPORT");
  lines.push("=".repeat(80));
  lines.push("Simple meaning: This shows leave applications and their status.");
  lines.push("Total Leave Records: " + leaves.length);
  lines.push("-".repeat(80));
  lines.push("");
  lines.push("Emp ID | Name | Leave Type | From | To | Status | Days");
  lines.push("-".repeat(80));

  for (const l of leaves) {
    const emp = empMap.get(l.employeeId?.toString());
    const user = emp && userMap.get(emp.userId?.toString());
    const name = user ? `${user.firstName} ${user.lastName}` : "Unknown";
    const empId = emp ? emp.employeeId : "N/A";
    const type = l.leaveType || "N/A";
    const from = l.fromDate ? new Date(l.fromDate).toLocaleDateString() : "N/A";
    const to = l.toDate ? new Date(l.toDate).toLocaleDateString() : "N/A";
    const status = l.status || "N/A";
    const days = l.grantedDays || 0;
    lines.push(`${empId} | ${name} | ${type} | ${from} | ${to} | ${status} | ${days}`);
  }

  lines.push("");
  lines.push("Status meaning:");
  lines.push("- PENDING: Waiting for manager approval");
  lines.push("- APPROVED: Leave is approved");
  lines.push("- REJECTED: Leave is not approved");
  lines.push("- CANCELLED: Leave was cancelled");
  lines.push("End of Leave Report");
  fs.writeFileSync(path.join(REPORT_DIR, "04_Leave_Report.txt"), lines.join("\n"));
  console.log("✅ Leave report generated");
}

async function generateTaskReport() {
  const tasks = await MODELS.Task.find().lean();
  const employees = await MODELS.Employee.find().lean();
  const users = await MODELS.User.find().lean();
  const userMap = new Map(users.map(u => [u._id.toString(), u]));
  const empMap = new Map(employees.map(e => [e._id.toString(), e]));

  const lines = [];
  lines.push("=".repeat(80));
  lines.push("TASK REPORT");
  lines.push("=".repeat(80));
  lines.push("Simple meaning: This shows work assigned to employees and completion status.");
  lines.push("Total Tasks: " + tasks.length);
  lines.push("-".repeat(80));
  lines.push("");
  lines.push("Emp ID | Name | Task Title | Priority | Status | Due Date");
  lines.push("-".repeat(80));

  for (const t of tasks) {
    const emp = empMap.get(t.employeeId?.toString() || t.assignedTo?.toString());
    const user = emp && userMap.get(emp.userId?.toString());
    const name = user ? `${user.firstName} ${user.lastName}` : "Unknown";
    const empId = emp ? emp.employeeId : "N/A";
    const title = t.title || "N/A";
    const priority = t.priority || "N/A";
    const status = t.status || "N/A";
    const due = t.dueDate ? new Date(t.dueDate).toLocaleDateString() : "N/A";
    lines.push(`${empId} | ${name} | ${title} | ${priority} | ${status} | ${due}`);
  }

  lines.push("");
  lines.push("Status meaning:");
  lines.push("- TODO: Not started yet");
  lines.push("- IN_PROGRESS: Working on it");
  lines.push("- DONE: Completed");
  lines.push("End of Task Report");
  fs.writeFileSync(path.join(REPORT_DIR, "05_Task_Report.txt"), lines.join("\n"));
  console.log("✅ Task report generated");
}

async function generatePerformanceReport() {
  const performances = await MODELS.Performance.find().lean();
  const employees = await MODELS.Employee.find().lean();
  const users = await MODELS.User.find().lean();
  const userMap = new Map(users.map(u => [u._id.toString(), u]));
  const empMap = new Map(employees.map(e => [e._id.toString(), e]));

  const lines = [];
  lines.push("=".repeat(80));
  lines.push("PERFORMANCE REPORT");
  lines.push("=".repeat(80));
  lines.push("Simple meaning: This shows how well employees are doing their work.");
  lines.push("Total Performance Records: " + performances.length);
  lines.push("-".repeat(80));
  lines.push("");
  lines.push("Emp ID | Name | Rating | Review Period | Comments");
  lines.push("-".repeat(80));

  for (const p of performances) {
    const emp = empMap.get(p.employeeId?.toString());
    const user = emp && userMap.get(emp.userId?.toString());
    const name = user ? `${user.firstName} ${user.lastName}` : "Unknown";
    const empId = emp ? emp.employeeId : "N/A";
    const rating = p.rating || p.score || "N/A";
    const period = p.reviewPeriod || p.period || "N/A";
    const comments = p.comments || p.feedback || "N/A";
    lines.push(`${empId} | ${name} | ${rating} | ${period} | ${comments}`);
  }

  lines.push("");
  lines.push("Rating meaning:");
  lines.push("- 1 = Needs Improvement");
  lines.push("- 2 = Average");
  lines.push("- 3 = Good");
  lines.push("- 4 = Very Good");
  lines.push("- 5 = Excellent");
  lines.push("End of Performance Report");
  fs.writeFileSync(path.join(REPORT_DIR, "06_Performance_Report.txt"), lines.join("\n"));
  console.log("✅ Performance report generated");
}

async function generateDocumentReport() {
  const documents = await MODELS.Document.find().lean();
  const employees = await MODELS.Employee.find().lean();
  const users = await MODELS.User.find().lean();
  const userMap = new Map(users.map(u => [u._id.toString(), u]));
  const empMap = new Map(employees.map(e => [e._id.toString(), e]));

  const lines = [];
  lines.push("=".repeat(80));
  lines.push("DOCUMENT REPORT");
  lines.push("=".repeat(80));
  lines.push("Simple meaning: This shows files uploaded by employees (ID, certificates, etc).");
  lines.push("Total Documents: " + documents.length);
  lines.push("-".repeat(80));
  lines.push("");
  lines.push("Emp ID | Name | Document Name | Type | Upload Date");
  lines.push("-".repeat(80));

  for (const d of documents) {
    const emp = empMap.get(d.employeeId?.toString() || d.uploadedBy?.toString());
    const user = emp && userMap.get(emp.userId?.toString());
    const name = user ? `${user.firstName} ${user.lastName}` : "Unknown";
    const empId = emp ? emp.employeeId : "N/A";
    const docName = d.name || d.title || d.originalName || "N/A";
    const type = d.type || d.category || "N/A";
    const date = d.createdAt || d.uploadDate ? new Date(d.createdAt || d.uploadDate).toLocaleDateString() : "N/A";
    lines.push(`${empId} | ${name} | ${docName} | ${type} | ${date}`);
  }

  lines.push("");
  lines.push("End of Document Report");
  fs.writeFileSync(path.join(REPORT_DIR, "07_Document_Report.txt"), lines.join("\n"));
  console.log("✅ Document report generated");
}

async function generateNotificationReport() {
  const notifications = await MODELS.Notification.find().lean();
  const users = await MODELS.User.find().lean();
  const userMap = new Map(users.map(u => [u._id.toString(), u]));

  const lines = [];
  lines.push("=".repeat(80));
  lines.push("NOTIFICATION REPORT");
  lines.push("=".repeat(80));
  lines.push("Simple meaning: This shows messages sent to employees (salary alerts, leave approvals, etc).");
  lines.push("Total Notifications: " + notifications.length);
  lines.push("-".repeat(80));
  lines.push("");
  lines.push("User | Title | Message | Type | Read Status");
  lines.push("-".repeat(80));

  for (const n of notifications) {
    const user = userMap.get(n.userId?.toString());
    const name = user ? `${user.firstName} ${user.lastName}` : "Unknown";
    const title = n.title || "N/A";
    const message = n.message || "N/A";
    const type = n.type || "N/A";
    const read = n.isRead ? "Read" : "Unread";
    lines.push(`${name} | ${title} | ${message} | ${type} | ${read}`);
  }

  lines.push("");
  lines.push("End of Notification Report");
  fs.writeFileSync(path.join(REPORT_DIR, "08_Notification_Report.txt"), lines.join("\n"));
  console.log("✅ Notification report generated");
}

async function generateHolidayReport() {
  const holidays = await MODELS.Holiday.find().lean();

  const lines = [];
  lines.push("=".repeat(80));
  lines.push("HOLIDAY REPORT");
  lines.push("=".repeat(80));
  lines.push("Simple meaning: This shows company holidays when office is closed.");
  lines.push("Total Holidays: " + holidays.length);
  lines.push("-".repeat(80));
  lines.push("");
  lines.push("Holiday Name | Date | Type");
  lines.push("-".repeat(80));

  for (const h of holidays) {
    const name = h.name || h.title || "N/A";
    const date = h.date ? new Date(h.date).toLocaleDateString() : "N/A";
    const type = h.type || "N/A";
    lines.push(`${name} | ${date} | ${type}`);
  }

  lines.push("");
  lines.push("End of Holiday Report");
  fs.writeFileSync(path.join(REPORT_DIR, "09_Holiday_Report.txt"), lines.join("\n"));
  console.log("✅ Holiday report generated");
}

async function generateAnnouncementReport() {
  const announcements = await MODELS.Announcement.find().lean();

  const lines = [];
  lines.push("=".repeat(80));
  lines.push("ANNOUNCEMENT REPORT");
  lines.push("=".repeat(80));
  lines.push("Simple meaning: This shows important messages from company to all employees.");
  lines.push("Total Announcements: " + announcements.length);
  lines.push("-".repeat(80));
  lines.push("");
  lines.push("Title | Message | Date | Priority");
  lines.push("-".repeat(80));

  for (const a of announcements) {
    const title = a.title || "N/A";
    const message = a.message || a.content || "N/A";
    const date = a.createdAt ? new Date(a.createdAt).toLocaleDateString() : "N/A";
    const priority = a.priority || "N/A";
    lines.push(`${title} | ${message} | ${date} | ${priority}`);
  }

  lines.push("");
  lines.push("End of Announcement Report");
  fs.writeFileSync(path.join(REPORT_DIR, "10_Announcement_Report.txt"), lines.join("\n"));
  console.log("✅ Announcement report generated");
}

async function generateDepartmentReport() {
  const departments = await MODELS.Department.find().lean();

  const lines = [];
  lines.push("=".repeat(80));
  lines.push("DEPARTMENT REPORT");
  lines.push("=".repeat(80));
  lines.push("Simple meaning: This shows different departments in the company.");
  lines.push("Total Departments: " + departments.length);
  lines.push("-".repeat(80));
  lines.push("");
  lines.push("Department Name | Description");
  lines.push("-".repeat(80));

  for (const d of departments) {
    const name = d.name || "N/A";
    const desc = d.description || "N/A";
    lines.push(`${name} | ${desc}`);
  }

  lines.push("");
  lines.push("End of Department Report");
  fs.writeFileSync(path.join(REPORT_DIR, "11_Department_Report.txt"), lines.join("\n"));
  console.log("✅ Department report generated");
}

async function generateAuditReport() {
  const audits = await MODELS.AuditLog.find().lean();

  const lines = [];
  lines.push("=".repeat(80));
  lines.push("AUDIT LOG REPORT");
  lines.push("=".repeat(80));
  lines.push("Simple meaning: This shows who did what changes in the system.");
  lines.push("Total Audit Records: " + audits.length);
  lines.push("-".repeat(80));
  lines.push("");
  lines.push("Date | Action | Entity | Entity ID | Summary");
  lines.push("-".repeat(80));

  for (const a of audits) {
    const date = a.createdAt ? new Date(a.createdAt).toLocaleDateString() : "N/A";
    const action = a.action || "N/A";
    const entity = a.entityType || "N/A";
    const entityId = a.entityId || "N/A";
    const summary = a.summary || "N/A";
    lines.push(`${date} | ${action} | ${entity} | ${entityId} | ${summary}`);
  }

  lines.push("");
  lines.push("End of Audit Report");
  fs.writeFileSync(path.join(REPORT_DIR, "12_Audit_Report.txt"), lines.join("\n"));
  console.log("✅ Audit report generated");
}

async function generateCombinedExcel() {
  const employees = await MODELS.Employee.find().lean();
  const users = await MODELS.User.find().lean();
  const payrolls = await MODELS.Payroll.find({ month: MONTH, year: YEAR }).lean();
  const attendance = await MODELS.Attendance.find().lean();
  const leaves = await MODELS.Leave.find().lean();

  const userMap = new Map(users.map(u => [u._id.toString(), u]));
  const empMap = new Map(employees.map(e => [e._id.toString(), e]));

  const wb = XLSX.utils.book_new();

  const empData = employees.map(emp => {
    const user = userMap.get(emp.userId?.toString());
    return {
      "Employee ID": emp.employeeId,
      "Name": user ? `${user.firstName} ${user.lastName}` : "Unknown",
      "Email": user ? user.email : "N/A",
      "Designation": emp.designation || "N/A",
      "Salary": emp.salary || 0,
      "Status": emp.status || "N/A",
    };
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(empData), "Employees");

  const payrollData = payrolls.map(p => {
    const emp = empMap.get(p.employeeId?.toString());
    const user = emp && userMap.get(emp.userId?.toString());
    return {
      "Employee ID": emp ? emp.employeeId : "N/A",
      "Name": user ? `${user.firstName} ${user.lastName}` : "Unknown",
      "Month": p.month,
      "Year": p.year,
      "Gross Salary": p.grossSalary || 0,
      "Net Salary": p.netSalary || 0,
      "Status": p.status || "N/A",
    };
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(payrollData), "Payroll");

  const attData = attendance.map(a => {
    const emp = empMap.get(a.employeeId?.toString());
    const user = emp && userMap.get(emp.userId?.toString());
    return {
      "Employee ID": emp ? emp.employeeId : "N/A",
      "Name": user ? `${user.firstName} ${user.lastName}` : "Unknown",
      "Date": a.date ? new Date(a.date).toLocaleDateString() : "N/A",
      "Status": a.status || "N/A",
    };
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(attData), "Attendance");

  const leaveData = leaves.map(l => {
    const emp = empMap.get(l.employeeId?.toString());
    const user = emp && userMap.get(emp.userId?.toString());
    return {
      "Employee ID": emp ? emp.employeeId : "N/A",
      "Name": user ? `${user.firstName} ${user.lastName}` : "Unknown",
      "Leave Type": l.leaveType || "N/A",
      "From": l.fromDate ? new Date(l.fromDate).toLocaleDateString() : "N/A",
      "To": l.toDate ? new Date(l.toDate).toLocaleDateString() : "N/A",
      "Status": l.status || "N/A",
    };
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(leaveData), "Leave");

  const excelPath = path.join(REPORT_DIR, "HRMS_Complete_Report.xlsx");
  XLSX.writeFile(wb, excelPath);
  console.log("✅ Combined Excel report generated");
}

main().catch((error) => {
  console.error("❌ Report generation failed:", error);
  process.exit(1);
});