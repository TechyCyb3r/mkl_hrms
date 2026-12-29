import mongoose from "mongoose";
import fs from "node:fs";
import path from "node:path";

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

const MONTH = "DECEMBER";
const YEAR = 2026;

async function main() {
  await mongoose.connect(process.env.MONGODB_URI, { dbName: "hrms" });
  console.log("✅ Connected to MongoDB");

  const Payroll = mongoose.model("Payroll", new mongoose.Schema({}, { strict: false }));
  const Employee = mongoose.model("Employee", new mongoose.Schema({}, { strict: false }));

  const employees = await Employee.find({ status: "ACTIVE" }).lean();
  console.log(`📊 Found ${employees.length} active employees`);

  let generated = 0;
  let skipped = 0;

  for (const emp of employees) {
    const existing = await Payroll.findOne({ employeeId: emp._id, month: MONTH, year: YEAR });
    if (existing) {
      console.log(`⏭️  Skipped ${emp.employeeId} - already exists`);
      skipped++;
      continue;
    }

    if (!emp.companyId) {
      console.log(`⏭️  Skipped ${emp.employeeId} - no company`);
      skipped++;
      continue;
    }

    const basicSalary = Math.round(emp.salary / 12);
    const grossSalary = basicSalary + (emp.monthlyBonus || 0) + (emp.attendanceBonus || 0);
    const tax = Math.round(grossSalary * 0.1);
    const providentFund = Math.round(basicSalary * 0.12);
    const insurance = Math.round(500);
    const netSalary = grossSalary - tax - providentFund - insurance;

    await Payroll.create({
      employeeId: emp._id,
      companyId: emp.companyId,
      month: MONTH,
      year: YEAR,
      basicSalary,
      allowances: { houseRent: 0, medical: 0, travel: 0, special: 0 },
      deductions: { tax, providentFund, insurance, other: 0 },
      bonus: { monthly: emp.monthlyBonus || 0, attendance: emp.attendanceBonus || 0 },
      grossSalary,
      netSalary,
      status: "GENERATED",
      generationSource: "MANUAL",
      generatedBy: emp.createdBy || null,
    });

    console.log(`✅ Generated payroll for ${emp.employeeId} - Net: ₹${netSalary}`);
    generated++;
  }

  console.log(`\n🎉 Done! Generated: ${generated}, Skipped: ${skipped}`);
  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });