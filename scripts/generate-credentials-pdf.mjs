import fs from "node:fs";
import { jsPDF } from "jspdf";
import { applyPlugin } from "jspdf-autotable";

// Apply the autoTable plugin to jsPDF
applyPlugin(jsPDF);

const credentialsPath = "test-employee-credentials.json";
const pdfPath = "HRMS_Employee_Login_Credentials.pdf";

if (!fs.existsSync(credentialsPath)) {
  console.error("test-employee-credentials.json not found. Run seed-full-test-data.mjs first.");
  process.exit(1);
}

const data = JSON.parse(fs.readFileSync(credentialsPath, "utf8"));

const doc = new jsPDF();

doc.setFontSize(20);
doc.setTextColor(37, 99, 235);
doc.text("HRMS - Employee Login Credentials", 20, 20);

doc.setFontSize(12);
doc.setTextColor(100, 100, 100);
doc.text("Confidential Test Document - Do Not Publish or Commit to Git", 20, 32);
doc.text(`Generated: ${data.generatedAt}`, 20, 42);
doc.text(`Total Users: ${data.totalEmployees} (1 Admin + ${data.totalEmployees - 1} Employees)`, 20, 52);

// Table - map our actual credential fields
const tableData = data.credentials.map((emp, i) => [
  i + 1,
  emp.employeeId,
  emp.name,
  emp.email,
  emp.password,
  emp.role,
  emp.department,
  emp.designation,
]);

doc.autoTable({
  startY: 62,
  head: [["#", "Employee ID", "Employee Name", "Login Email", "Password", "Role", "Department", "Designation"]],
  body: tableData,
  theme: "grid",
  headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255], fontStyle: "bold" },
  alternateRowStyles: { fillColor: [240, 240, 245] },
  margin: { left: 20, right: 20 },
});

let finalY = doc.lastAutoTable.finalY + 20;

// Instructions
doc.setFontSize(14);
doc.setTextColor(20, 20, 20);
doc.text("Login Instructions", 20, finalY);
doc.setFontSize(11);
doc.setTextColor(80, 80, 80);
doc.text("1. Open http://localhost:3000/login in your browser.", 20, finalY + 8);
doc.text("2. Enter your Login Email and Password from the table above.", 20, finalY + 16);
doc.text("3. Admin: admin@test.worksphere.com | Employees: @test.worksphere.com", 20, finalY + 24);
doc.text("4. All passwords are stored as bcrypt hashes in MongoDB - never plaintext.", 20, finalY + 32);

doc.text("Security Notice", 20, finalY + 44);
doc.text("This PDF contains temporary test credentials only. Protect it as a confidential document.", 20, finalY + 52);
doc.text("Do not publish it on a publicly accessible website or commit it to Git.", 20, finalY + 60);

fs.writeFileSync(pdfPath, Buffer.from(doc.output("arraybuffer")));
console.log(`PDF generated: ${pdfPath}`);
console.log(`Employees in PDF: ${data.credentials.length}`);