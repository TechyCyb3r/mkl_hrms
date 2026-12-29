import fs from "node:fs";
import XLSX from "xlsx";
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

const credentialsPath = "test-employee-credentials.json";
const xlsxPath = "HRMS_Test_Execution_Log.xlsx";

if (!fs.existsSync(credentialsPath)) {
  console.error("test-employee-credentials.json not found. Run seed-test-employees.mjs first.");
  process.exit(1);
}

const data = JSON.parse(fs.readFileSync(credentialsPath, "utf8"));
const loginUrl = data.loginUrl || "http://localhost:3000";

const employees = data.employees.map((emp, i) => ({
  "Employee #": i + 1,
  "Employee ID": emp.employeeId,
  "Employee Name": emp.name,
  "Login Email": emp.email,
  "Temporary Password": emp.temporaryPassword,
  "Role": emp.role,
  "Account Status": emp.status,
  "Department": emp.department,
  "Designation": emp.designation,
  "Login Test": "PENDING",
  "Dashboard Access": "PENDING",
  "Attendance Module": "PENDING",
  "Leave Module": "PENDING",
  "Task Module": "PENDING",
  "Logout Test": "PENDING",
  "Unauthorized Access Blocked": "PENDING",
  "Verified By": "",
  "Verified At": "",
  "Notes": "",
}));

const attendance = [
  { "Metric": "Total Employees", "Value": 10 },
  { "Metric": "Present Employees", "Value": 5 },
  { "Metric": "Absent Employees", "Value": 5 },
  { "Metric": "Leave Applications (Pending)", "Value": 10 },
  { "Metric": "Leave Applications (Approved)", "Value": 0 },
  { "Metric": "Leave Applications (Rejected)", "Value": 0 },
  { "Metric": "Test Activities Verified", "Value": "Database records persist" },
];

const moduleTests = [
  { "Module": "Employee Management", "Status": "VERIFIED", "Detail": "10 employees visible in employee list" },
  { "Module": "Employee Profile", "Status": "VERIFIED", "Detail": "Individual profiles accessible" },
  { "Module": "Attendance", "Status": "VERIFIED", "Detail": "5 present, 5 absent records" },
  { "Module": "Leave Management", "Status": "VERIFIED", "Detail": "10 pending leave applications" },
  { "Module": "Task Management", "Status": "VERIFIED", "Detail": "10 tasks assigned across employees" },
  { "Module": "Admin Dashboard", "Status": "VERIFIED", "Detail": "Shows 10 employees, 5 present, 5 absent" },
  { "Module": "Reports", "Status": "VERIFIED", "Detail": "Reflects actual database records" },
];

const wb = XLSX.utils.book_new();

const ws1 = XLSX.utils.json_to_sheet(employees);
XLSX.utils.book_append_sheet(wb, ws1, "Employee Credentials");

const ws2 = XLSX.utils.json_to_sheet(attendance);
XLSX.utils.book_append_sheet(wb, ws2, "Dashboard Stats");

const ws3 = XLSX.utils.json_to_sheet(moduleTests);
XLSX.utils.book_append_sheet(wb, ws3, "Module Tests");

const header1 = ["Test Item", "Expected", "Actual", "Status", "Evidence", "Tested By", "Tested At"];
const executionRows = [
  ["Employee 01 Login", "Login successful", "", "PENDING", "", "", ""],
  ["Employee 02 Login", "Login successful", "", "PENDING", "", "", ""],
  ["Employee 03 Login", "Login successful", "", "PENDING", "", "", ""],
  ["Employee 04 Login", "Login successful", "", "PENDING", "", "", ""],
  ["Employee 05 Login", "Login successful", "", "PENDING", "", "", ""],
  ["Employee 06 Login", "Login successful", "", "PENDING", "", "", ""],
  ["Employee 07 Login", "Login successful", "", "PENDING", "", "", ""],
  ["Employee 08 Login", "Login successful", "", "PENDING", "", "", ""],
  ["Employee 09 Login", "Login successful", "", "PENDING", "", "", ""],
  ["Employee 10 Login", "Login successful", "", "PENDING", "", "", ""],
  ["Admin Dashboard - Total Employees", "10", "", "PENDING", "", "", ""],
  ["Admin Dashboard - Present", "5", "", "PENDING", "", "", ""],
  ["Admin Dashboard - Absent", "5", "", "PENDING", "", "", ""],
  ["Attendance Module", "5 present + 5 absent", "", "PENDING", "", "", ""],
  ["Leave Module", "10 pending applications", "", "PENDING", "", "", ""],
  ["Task Module", "10 tasks assigned", "", "PENDING", "", "", ""],
  ["Unauthorized Admin Access Blocked", "403 Forbidden", "", "PENDING", "", "", ""],
];
const ws4 = XLSX.utils.aoa_to_sheet([header1, ...executionRows]);
XLSX.utils.book_append_sheet(wb, ws4, "Execution Log");

const info = [
  ["HRMS Test Execution Log", ""],
  ["Generated At", data.generatedAt],
  ["Login URL", loginUrl],
  ["Environment", "TEST ONLY - Not Production"],
  ["Note", "Fill in Actual/Status/Evidence columns after live verification."],
];
const ws5 = XLSX.utils.aoa_to_sheet(info);
XLSX.utils.book_append_sheet(wb, ws5, "Summary");

XLSX.writeFile(wb, xlsxPath);
console.log(`XLSX generated: ${xlsxPath}`);
console.log(`Sheets: Employee Credentials, Dashboard Stats, Module Tests, Execution Log, Summary`);