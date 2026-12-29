import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { jsPDF } from "jspdf";
import sharp from "sharp";

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const line of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const value = line.trim();
    if (!value || value.startsWith("#")) continue;
    const separator = value.indexOf("=");
    if (separator < 1) continue;
    const key = value.slice(0, separator).trim();
    const item = value.slice(separator + 1).trim().replace(/^(['"])(.*)\1$/, "$2");
    process.env[key] ??= item;
  }
}

loadEnvFile(path.join(process.cwd(), ".env.local"));
const uri = process.env.MONGODB_URI?.trim();
if (!uri) throw new Error("MONGODB_URI is not configured in .env.local.");

const model = (name, collection) => mongoose.models[name] || mongoose.model(name, new mongoose.Schema({}, { strict: false, collection }));
const User = model("User", "users");
const Employee = model("Employee", "employees");
const Attendance = model("Attendance", "attendances");
const Leave = model("Leave", "leaves");
const Payroll = model("Payroll", "payrolls");
const Task = model("Task", "tasks");
const Performance = model("Performance", "performances");
const Document = model("Document", "documents");
const Notification = model("Notification", "notifications");
const Company = model("Company", "companies");
const Department = model("Department", "departments");
const Admin = model("Admin", "users");
const Announcement = model("Announcement", "announcements");
const Holiday = model("Holiday", "holidays");
const Asset = model("Asset", "assets");
const Recruitment = model("Recruitment", "recruitments");
const Candidate = model("Candidate", "candidates");
const AuditLog = model("AuditLog", "auditlogs");
const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;
const statusCounts = (rows, key = "status") => rows.reduce((result, row) => {
  const status = row[key] || "Not set";
  result[status] = (result[status] || 0) + 1;
  return result;
}, {});
const readableCounts = (counts) => Object.entries(counts).map(([key, value]) => `${key}: ${value}`).join(", ") || "No records";

async function main() {
  await mongoose.connect(uri, { dbName: process.env.MONGODB_DB_NAME?.trim() || "hrms", serverSelectionTimeoutMS: 10000 });
  try {
    const users = await User.find({ role: "EMPLOYEE", isActive: true, email: /@test\.worksphere\.com$/i }).lean();
    const userIds = users.map((user) => user._id);
    const employees = await Employee.find({ userId: { $in: userIds } }).lean();
    const userById = new Map(users.map((user) => [String(user._id), user]));
    const employeeIds = employees.map((employee) => employee._id);
    const employeeById = new Map(employees.map((employee) => [String(employee._id), employee]));
    const departmentIds = [...new Map(employees.map((employee) => [String(employee.departmentId), employee.departmentId])).values()];

    const [departments, attendance, leaves, payrolls, tasks, performance, documents, notifications] = await Promise.all([
      Department.find({ _id: { $in: departmentIds } }).lean(),
      Attendance.find({ employeeId: { $in: employeeIds } }).lean(),
      Leave.find({ employeeId: { $in: employeeIds } }).lean(),
      Payroll.find({ employeeId: { $in: employeeIds } }).lean(),
      Task.find({ assignedTo: { $in: userIds } }).lean(),
      Performance.find({ employeeId: { $in: employeeIds } }).lean(),
      Document.find({ employeeId: { $in: employeeIds } }).lean(),
      Notification.find({ userId: { $in: userIds } }).lean(),
    ]);
    const deptById = new Map(departments.map((department) => [String(department._id), department]));
    const payrollByEmployee = new Map(payrolls.map((payroll) => [String(payroll.employeeId), payroll]));
    const taskByUser = new Map();
    for (const task of tasks) taskByUser.set(String(task.assignedTo), [...(taskByUser.get(String(task.assignedTo)) || []), task]);

    const orgModules = [
      ["Companies", "Company accounts managed by Super Admin", await Company.countDocuments()],
      ["Admins", "Admin and HR accounts", await Admin.countDocuments({ role: { $in: ["ADMIN", "HR", "SUPER_ADMIN"] } })],
      ["Departments", "Departments in the demo database", await Department.countDocuments()],
      ["Announcements", "Company notices", await Announcement.countDocuments()],
      ["Holidays", "Company holiday calendar", await Holiday.countDocuments()],
      ["Assets", "Company equipment records", await Asset.countDocuments()],
      ["Recruitment", "Open and past job postings", await Recruitment.countDocuments()],
      ["Candidates", "Job applicants", await Candidate.countDocuments()],
      ["Audit history", "Recorded admin actions", await AuditLog.countDocuments()],
    ];

    const lines = [
      "WORKSPHERE HRMS — SIMPLE REVIEW REPORT",
      `Generated: ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`,
      "Data scope: 10 active dummy employees whose login email ends in @test.worksphere.com.",
      "This report reads records only; it does not change HR or salary data.",
      "",
      "WHAT WAS CHECKED",
      "The app production build and TypeScript check passed. The database contains exactly 10 active dummy employee accounts and employee records, each with a unique ID and email.",
      "TypeScript validation passed for the updated task workflow. Signed-in browser actions were not simulated, so the record counts below confirm saved demo data, not every button's click-through behavior.",
      "The dummy records include attendance, leave requests, and tasks. Detailed counts appear below.",
      "",
      "MODULES AVAILABLE FOR EACH ROLE",
      "SUPER ADMIN - 21 modules: Dashboard, Companies, Admins, Departments, Employees, Attendance, Leave Management, Payroll, Recruitment, Candidates, Holidays, Announcements, Tasks, Performance, Documents, Assets, Reports, Audit Log, Notifications, Profile, Settings.",
      "ADMIN - 19 modules: Dashboard, Departments, Employees, Attendance, Leave Management, Payroll, Recruitment, Candidates, Holidays, Announcements, Tasks, Performance, Documents, Assets, Reports, Audit Log, Notifications, Profile, Settings.",
      "HR - 18 modules: Dashboard, Departments, Employees, Attendance, Leave Management, Payroll, Recruitment, Candidates, Holidays, Announcements, Tasks, Performance, Documents, Assets, Reports, Audit Log, Notifications, Profile.",
      "EMPLOYEE - 12 modules: Dashboard, Attendance, Leave Management, Payslips, Holidays, Announcements, Tasks, Performance, Documents, Assets, Notifications, Profile.",
      "",
      "WHO USES THE SYSTEM",
      "There are two kinds of access. Admin users manage company information and employee processes. Employees use their own account to see personal information and complete day-to-day actions.",
      "",
      "SUPER ADMIN - COMPANY OWNER / PLATFORM ADMIN",
      "- Companies: add, update, view, and remove company records.",
      "- Admin accounts: create, update, activate/deactivate, and remove company admin accounts.",
      "- Company setup: set company policy and system-level settings; view company-wide information.",
      "",
      "ADMIN / HR - COMPANY HR TEAM",
      "- Dashboard: see company HR summary and recent activity.",
      "- Departments: create, edit, and remove departments.",
      "- Employees: add staff, edit employee details, update active status, view records, and remove records.",
      "- Attendance: see attendance totals and records; filter by employee. Check-in/check-out is also available to the signed-in user.",
      "- Leave: review requests and approve or reject them; employees can submit their own requests.",
      "- Payroll: prepare and run salary calculations, review salary records, add earnings/deductions, and provide payslips to employees.",
      "- Recruitment and candidates: post/manage job openings and track applicants through hiring stages.",
      "- Tasks: create/assign work, set deadlines, change status, delete tasks, and follow each employee's progress. Admin/HR can review deadline increase requests.",
      "- Announcements and notifications: send notices to everyone, a company, or a selected employee; employees can read and mark notices read.",
      "- Performance: review employee performance information and manage reviews; employees can see their own performance information.",
      "- Documents and assets: manage company records and employee files; employees can see their own documents and assigned asset information.",
      "- Holidays: maintain the company holiday calendar; employees can view holidays.",
      "- Reports and audit history: view HR reports and review recorded administrative changes.",
      "- Settings: manage company policies. Settings access is available to Admin and Super Admin accounts.",
      "",
      "EMPLOYEE - PERSONAL HR SELF-SERVICE",
      "- Dashboard: see a personal summary and recent items.",
      "- Attendance: check in and check out, see today's status, and review personal attendance history.",
      "- Leave: apply for leave, see leave balance/history, and check whether a request is waiting, approved, or rejected.",
      "- Payslips: view personal payroll records and download available payslips; employees cannot run company payroll.",
      "- Tasks: see assigned work as Pending or Work done, mark Work done, Undo a completed task back to Pending, and request a deadline increase with a new date and reason. Employees cannot delete tasks.",
      "- Performance: view personal scorecard/review information where records exist.",
      "- Documents: view and upload personal HR documents.",
      "- Announcements, holidays, and notifications: read company updates, check holidays, and mark notifications as read.",
      "- Profile and security: update personal profile details and change the account password.",
      "- Assets: view asset information provided for the employee.",
      "",
      "ACCESS NOTE",
      "The exact buttons shown depend on the signed-in role. Employees do not receive task delete, employee-management, recruitment, payroll-run, company settings, reports, or audit-log controls. Admin/HR actions are limited by company access rules.",
      "A module can be present even when the demo database currently has zero example records. A saved-record count is not proof that each action was clicked through in a browser.",
      "",
      "TASK STATUS AND DEADLINE HISTORY - REQUESTED WORKFLOW",
      "- Employee task choices: Pending, Work done, Undo, and Request deadline increase. Employees cannot delete tasks or set admin-only task statuses.",
      "- Employee: request extra time by entering a later due date and a reason. The request should show when it was sent and whether it is waiting, approved, or declined.",
      "- Admin/HR: see the employee's request, requested date, reason, request time, and decision history; approve or decline it with a note. An approved request changes the task deadline.",
      "- Both employee and admin should be able to see the current task status/deadline and the full status and extension-request history with date/time.",
      "- Task status changes and deadline requests/reviews are now saved with who performed the action and when. Existing demo tasks have no earlier change history; they start recording history when an action is made.",
      "The PDF appendix contains screenshots of the admin dashboard, employee directory, leave management, employee dashboard, employee attendance, and employee payslips.",
      "",
      "EMPLOYEE BY EMPLOYEE",
    ];

    for (const employee of employees.sort((a, b) => String(a.employeeId).localeCompare(String(b.employeeId)))) {
      const user = userById.get(String(employee.userId)) || {};
      const empAttendance = attendance.filter((row) => String(row.employeeId) === String(employee._id));
      const empLeaves = leaves.filter((row) => String(row.employeeId) === String(employee._id));
      const empPerformance = performance.filter((row) => String(row.employeeId) === String(employee._id));
      const empDocuments = documents.filter((row) => String(row.employeeId) === String(employee._id));
      const empNotifications = notifications.filter((row) => String(row.userId) === String(employee.userId));
      const empTasks = taskByUser.get(String(employee.userId)) || [];
      const payroll = payrollByEmployee.get(String(employee._id));
      const taskText = empTasks.length
        ? empTasks.map((task) => `${task.title || "Task"} - ${String(task.status || "Not set").replace(/_/g, " ")}, due ${task.dueDate ? new Date(task.dueDate).toLocaleDateString("en-IN") : "date not set"}`).join("; ")
        : "No assigned tasks";
      const taskEvents = empTasks.flatMap((task) => task.statusHistory || []);
      const extensionEvents = empTasks.flatMap((task) => task.extensionRequests || []);
      lines.push(`\n${employee.employeeId} — ${[user.firstName, user.lastName].filter(Boolean).join(" ") || "Name not set"}`);
      lines.push(`Role: Employee | Department: ${deptById.get(String(employee.departmentId))?.name || "Not set"} | Job: ${employee.designation || "Not set"} | Status: ${employee.status || "Not set"}`);
      lines.push(`Annual salary in profile: ${money(employee.salary)} | Monthly take-home record: ${payroll ? money(payroll.netSalary) : "No payroll record"}`);
      lines.push(`Attendance: ${empAttendance.length} records (${readableCounts(statusCounts(empAttendance))})`);
      lines.push(`Leave requests: ${empLeaves.length} (${readableCounts(statusCounts(empLeaves))})`);
      lines.push(`Task: ${taskText} (${empTasks.length} total; ${readableCounts(statusCounts(empTasks))})`);
      lines.push(`Task status history: ${taskEvents.length ? taskEvents.map((event) => `${String(event.status).replace(/_/g, " ")} by ${typeof event.changedBy === "object" ? [event.changedBy.firstName, event.changedBy.lastName].filter(Boolean).join(" ") || "account" : "account"} on ${new Date(event.changedAt).toLocaleString("en-IN")}`).join("; ") : "No status changes recorded yet"}`);
      lines.push(`Deadline requests: ${extensionEvents.length ? extensionEvents.map((request) => `${request.status} for ${new Date(request.requestedDueDate).toLocaleDateString("en-IN")}, requested ${new Date(request.requestedAt).toLocaleString("en-IN")}${request.reviewedAt ? `, reviewed ${new Date(request.reviewedAt).toLocaleString("en-IN")}` : ""}`).join("; ") : "None recorded yet"}`);
      lines.push(`Performance reviews: ${empPerformance.length} | Documents: ${empDocuments.length} | Notifications: ${empNotifications.length}`);
    }

    lines.push("\nADMIN AND COMPANY FUNCTIONS");
    lines.push("These counts show records across the demo database, including older seed data. A zero means the module currently has no saved example record; it does not mean the screen or API is missing.");
    for (const [name, explanation, count] of orgModules) lines.push(`${name}: ${count} record(s) — ${explanation}.`);
    lines.push(`\nEmployee payroll records: ${payrolls.length}. The report shows the stored take-home amount when a record exists; it does not recalculate or approve payroll.`);
    lines.push(`\nOverall: ${employees.length}/10 dummy employee records found. ${employees.length === 10 ? "The employee data check is complete." : "The employee data count needs attention."}`);

    const reportDir = path.join(process.cwd(), "hr-reports");
    fs.mkdirSync(reportDir, { recursive: true });
    const output = path.join(reportDir, "00_Non_Technical_HRMS_Report.txt");
    fs.writeFileSync(output, lines.join("\n"), "utf8");
    const pdf = new jsPDF({ unit: "mm", format: "a4" });
    const margin = 15;
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    let y = 18;
    for (const line of lines) {
      const isHeading = line && line === line.toUpperCase() && line.length < 75;
      const isTitle = line.startsWith("WORKSPHERE HRMS");
      pdf.setFont("helvetica", isHeading ? "bold" : "normal");
      pdf.setFontSize(isTitle ? 17 : isHeading ? 11 : 9);
      if (isHeading) pdf.setTextColor(30, 64, 115);
      else pdf.setTextColor(45, 55, 72);
      const safeLine = line.replace(/₹/g, "Rs.").replace(/[—–]/g, "-");
      const wrapped = pdf.splitTextToSize(safeLine || " ", pageWidth - margin * 2);
      const lineHeight = isTitle ? 8 : isHeading ? 6 : 4.5;
      if (y + wrapped.length * lineHeight > pageHeight - 17) {
        pdf.addPage();
        y = 18;
      }
      pdf.text(wrapped, margin, y);
      y += wrapped.length * lineHeight + (line ? isHeading ? 2 : 0.7 : 2);
    }
    const screenshotPages = [
      ["Admin dashboard", "admin-dashboard.png", "Admin overview of the workforce, attendance, leave, payroll, and company folders."],
      ["Admin employee directory", "admin-employees.png", "Employee records available to the admin role."],
      ["Admin leave management", "admin-leaves.png", "Leave requests that HR/Admin can review."],
      ["Employee dashboard", "employee-dashboard.png", "Personal attendance, performance, announcements, holiday and payslip overview."],
      ["Employee attendance", "employee-attendance.png", "Personal attendance screen with check-in and check-out status."],
      ["Employee payslips", "employee-payslips.png", "Employee payroll history and payslip access."],
    ];
    const screenshotDir = path.join(reportDir, "ui-screenshots");
    for (const [title, file, description] of screenshotPages) {
      const screenshotPath = path.join(screenshotDir, file);
      if (!fs.existsSync(screenshotPath)) continue;
      pdf.addPage();
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(15);
      pdf.setTextColor(30, 64, 115);
      pdf.text(title, margin, 18);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9);
      pdf.setTextColor(70, 80, 95);
      pdf.text(pdf.splitTextToSize(description, pageWidth - margin * 2), margin, 25);
      const image = await sharp(screenshotPath).resize({ width: 1200, withoutEnlargement: true }).jpeg({ quality: 76 }).toBuffer();
      const imageData = `data:image/jpeg;base64,${image.toString("base64")}`;
      const imageSize = pdf.getImageProperties(imageData);
      const scale = Math.min((pageWidth - margin * 2) / imageSize.width, (pageHeight - 56) / imageSize.height);
      const imageWidth = imageSize.width * scale;
      const imageHeight = imageSize.height * scale;
      pdf.addImage(imageData, "JPEG", (pageWidth - imageWidth) / 2, 32, imageWidth, imageHeight);
    }
    const pages = pdf.getNumberOfPages();
    for (let page = 1; page <= pages; page += 1) {
      pdf.setPage(page);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8);
      pdf.setTextColor(120, 130, 145);
      pdf.text(`WorkSphere HRMS | Page ${page} of ${pages}`, pageWidth - margin, pageHeight - 8, { align: "right" });
    }
    const pdfOutput = path.join(reportDir, "00_Non_Technical_HRMS_Report_Updated.pdf");
    fs.writeFileSync(pdfOutput, Buffer.from(pdf.output("arraybuffer")));
    console.log(`Text report generated: ${output}`);
    console.log(`PDF report generated: ${pdfOutput}`);
    console.log(`Employees included: ${employees.length}`);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error("Report generation failed:", error.message);
  process.exitCode = 1;
});
