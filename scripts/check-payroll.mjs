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

async function main() {
  await mongoose.connect(process.env.MONGODB_URI, { dbName: "hrms" });
  const Payroll = mongoose.model("Payroll", new mongoose.Schema({}));
  const payrolls = await Payroll.find({}, { month: 1, year: 1, employeeId: 1, grossSalary: 1, netSalary: 1 }).lean();
  console.log("Payrolls:", JSON.stringify(payrolls, null, 2));
  await mongoose.disconnect();
}
main();