import fs from "node:fs";
import path from "node:path";
import { jsPDF } from "jspdf";

const outDir = path.join(process.cwd(), "hrms-final-reports");
fs.mkdirSync(outDir, { recursive: true });

const roles = [
  {
    name: "Super Admin",
    count: 21,
    modules: ["Dashboard", "Companies", "Admins", "Departments", "Employees", "Attendance", "Leave Management", "Payroll", "Recruitment", "Candidates", "Holidays", "Announcements", "Tasks", "Performance", "Documents", "Assets", "Reports", "Audit Log", "Notifications", "Profile", "Settings"],
  },
  {
    name: "Admin",
    count: 19,
    modules: ["Dashboard", "Departments", "Employees", "Attendance", "Leave Management", "Payroll", "Recruitment", "Candidates", "Holidays", "Announcements", "Tasks", "Performance", "Documents", "Assets", "Reports", "Audit Log", "Notifications", "Profile", "Settings"],
  },
  {
    name: "HR",
    count: 18,
    modules: ["Dashboard", "Departments", "Employees", "Attendance", "Leave Management", "Payroll", "Recruitment", "Candidates", "Holidays", "Announcements", "Tasks", "Performance", "Documents", "Assets", "Reports", "Audit Log", "Notifications", "Profile"],
  },
  {
    name: "Employee",
    count: 12,
    modules: ["Dashboard", "Attendance", "Leave Management", "Payslips", "Holidays", "Announcements", "Tasks", "Performance", "Documents", "Assets", "Notifications", "Profile"],
  },
];

const descriptions = [
  ["Dashboard", "A home page with a quick summary and recent updates.", "All roles"],
  ["Companies", "Add and manage the organisations using the HR system.", "Super Admin"],
  ["Admins", "Create and manage administrator accounts.", "Super Admin"],
  ["Departments", "Create and maintain teams such as Finance or Engineering.", "Super Admin, Admin, HR"],
  ["Employees", "Add people, update their job information, and manage their active status.", "Super Admin, Admin, HR"],
  ["Attendance", "Record check-in/check-out and review attendance.", "All roles; Admin/HR can review company records"],
  ["Leave Management", "Employees request time off; Admin/HR review requests and decisions.", "All roles"],
  ["Payroll / Payslips", "Admin/HR prepare salary payments; employees view their own payslips.", "All roles, with different access"],
  ["Recruitment", "Create and manage job openings.", "Super Admin, Admin, HR"],
  ["Candidates", "Track applicants as they move through the hiring process.", "Super Admin, Admin, HR"],
  ["Holidays", "Maintain or view company holidays.", "All roles"],
  ["Announcements", "Share company news with staff.", "All roles; Admin/HR can publish"],
  ["Tasks", "Assign and follow work. Employees mark work done/undo and request a later deadline; Admin/HR manage tasks and review requests.", "All roles, with different access"],
  ["Performance", "Review goals, work progress, and performance feedback.", "All roles, with different access"],
  ["Documents", "Store and find employee HR documents.", "All roles, with different access"],
  ["Assets", "Keep track of work equipment and who it is assigned to.", "All roles, with different access"],
  ["Reports", "Prepare and view summaries about employees and HR activity.", "Super Admin, Admin, HR"],
  ["Audit Log", "See a record of important changes made in the system.", "Super Admin, Admin, HR"],
  ["Notifications", "Receive updates and mark them as read.", "All roles; Admin/HR can send"],
  ["Profile", "View and update personal account details.", "All roles"],
  ["Settings", "Manage company policies and HR system settings.", "Super Admin, Admin"],
];

function makePdf(title, subtitle) {
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const margin = 16;
  const width = pdf.internal.pageSize.getWidth();
  const height = pdf.internal.pageSize.getHeight();
  let y = 18;
  let sectionNo = 0;

  const addPage = () => {
    pdf.addPage();
    y = 18;
  };
  const needSpace = (needed) => {
    if (y + needed > height - 18) addPage();
  };
  const text = (value, options = {}) => {
    const { size = 10, bold = false, color = [50, 60, 75], gapAfter = 2, indent = 0 } = options;
    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setFontSize(size);
    pdf.setTextColor(...color);
    const lines = pdf.splitTextToSize(value, width - margin * 2 - indent);
    const lineHeight = size * 0.43;
    needSpace(lines.length * lineHeight + gapAfter);
    pdf.text(lines, margin + indent, y);
    y += lines.length * lineHeight + gapAfter;
  };
  const heading = (value) => {
    sectionNo += 1;
    y += 2;
    text(value, { size: 13, bold: true, color: [30, 64, 115], gapAfter: 3 });
  };

  pdf.setFillColor(28, 74, 160);
  pdf.rect(0, 0, width, 8, "F");
  text("WORKSPHERE HRMS", { size: 9, bold: true, color: [30, 64, 115], gapAfter: 5 });
  text(title, { size: 19, bold: true, color: [20, 35, 60], gapAfter: 3 });
  text(subtitle, { size: 10, color: [90, 105, 125], gapAfter: 7 });

  return {
    pdf,
    heading,
    text,
    finish() {
      const total = pdf.getNumberOfPages();
      for (let page = 1; page <= total; page += 1) {
        pdf.setPage(page);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);
        pdf.setTextColor(130, 140, 155);
        pdf.text(`WorkSphere HRMS | Page ${page} of ${total}`, width - margin, height - 8, { align: "right" });
      }
      return pdf;
    },
  };
}

function writePdf(name, pdf) {
  const target = path.join(outDir, name);
  fs.writeFileSync(target, Buffer.from(pdf.output("arraybuffer")));
  console.log(`Created ${target}`);
}

const counts = makePdf("01_Module_Counts_and_Names.pdf", "Which modules are available to each role?");
counts.heading("Role-wise module count");
counts.text("A module is one section of the HR system, such as Attendance or Payroll. Each role sees the sections needed for its work.");
for (const role of roles) {
  counts.heading(`${role.name}: ${role.count} modules`);
  counts.text(role.modules.join("  |  "), { indent: 2, gapAfter: 4 });
}
counts.text("The names and counts follow the role-based navigation configured in the application.", { size: 9, color: [90, 105, 125] });
writePdf("01_Module_Counts_and_Names.pdf", counts.finish());

const explanations = makePdf("02_Module_Explanations_for_Everyone.pdf", "Plain-language guide to the HRMS modules");
explanations.heading("How to read this guide");
explanations.text("Each item below explains what a module helps people do. Some modules have different buttons for Admin and Employee roles.");
for (const [name, description, access] of descriptions) {
  explanations.text(name, { size: 10.5, bold: true, color: [30, 64, 115], gapAfter: 0.5 });
  explanations.text(description, { indent: 2, gapAfter: 0.5 });
  explanations.text(`Available to: ${access}`, { size: 8.5, color: [100, 110, 125], indent: 2, gapAfter: 3 });
}
writePdf("02_Module_Explanations_for_Everyone.pdf", explanations.finish());

const differences = makePdf("03_Admin_and_Employee_Functionality_Difference.pdf", "What Admin, HR, and Employees can do");
differences.heading("In one sentence");
differences.text("Admin/HR run company people processes. Employees use their own account for personal HR tasks. Super Admin manages the wider platform and company accounts.");

differences.heading("Super Admin — 21 modules");
differences.text("Manages company records and administrator accounts across the platform, and can use company HR modules and system settings.");
differences.text("Can: create or update companies; manage Admin accounts; oversee departments, employees, payroll, hiring, reports, audit history, and settings.", { indent: 2 });

differences.heading("Admin — 19 modules");
differences.text("Manages day-to-day HR work for the company they are responsible for.");
differences.text("Can: maintain departments and employee records; review attendance and leave; prepare payroll; manage jobs/candidates; assign tasks; publish announcements; review reports and audit history; manage company policies.", { indent: 2 });

differences.heading("HR — 18 modules");
differences.text("Handles company HR operations like Admin, but does not get the Settings module or Super Admin company/account controls.");
differences.text("Can: manage employee records, attendance, leave, payroll, recruitment, candidates, tasks, announcements, and HR reports within company access.", { indent: 2 });

differences.heading("Employee — 12 modules");
differences.text("Sees personal work information and self-service options. Employee access is limited to the signed-in person's own records where the module contains private information.");
differences.text("Can: check in/out; apply for leave; view payslips; read notices; manage assigned tasks (mark work done/undo and request more time); view personal documents, performance, notifications, holidays, assets, and profile.", { indent: 2 });
differences.text("Cannot: add or delete employee records, run company payroll, manage recruitment, change company settings, see HR reports/audit logs, or delete assigned tasks.", { indent: 2 });

differences.heading("Main differences at a glance");
for (const line of [
  "Company scope: Super Admin can manage platform companies; Admin and HR work within their company; Employees see their own HR information.",
  "Employee records: Admin/HR can add and update employees. Employees cannot manage other people's accounts.",
  "Leave: Employees submit requests; Admin/HR review and decide them.",
  "Payroll: Admin/HR prepare and run salary work; Employees view their own payslips.",
  "Tasks: Admin/HR assign and manage tasks and review deadline requests; Employees mark their assigned work done/undone and request a deadline increase. Both sides can see action times.",
  "System controls: Settings are available to Admin and Super Admin. Reports and Audit Log are available to Admin, HR, and Super Admin.",
]) differences.text(`- ${line}`, { indent: 2, gapAfter: 2 });

writePdf("03_Admin_and_Employee_Functionality_Difference.pdf", differences.finish());
