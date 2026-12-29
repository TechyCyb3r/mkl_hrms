import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";

// Keep this standalone verification script runnable with Node without relying
// on Next.js' internal @next/env package.
const envPath = path.join(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const separator = trimmed.indexOf("=");
    if (separator < 1) continue;
    const key = trimmed.slice(0, separator).trim();
    const value = trimmed.slice(separator + 1).trim().replace(/^(['"])(.*)\1$/, "$2");
    process.env[key] ??= value;
  }
}

const MONGODB_URI = process.env.MONGODB_URI?.trim();
const DB_NAME = process.env.MONGODB_DB_NAME?.trim() || "hrms";

if (!MONGODB_URI) {
  throw new Error("MONGODB_URI is not configured in .env.local.");
}

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, required: true },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: "Company" },
  isVerified: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  isFirstLogin: { type: Boolean, default: true },
}, { timestamps: true, collection: "users" });

const employeeSchema = new mongoose.Schema({
  employeeId: { type: String, required: true, unique: true, trim: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },
  departmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Department", required: true },
  designation: { type: String, required: true, trim: true },
  status: { type: String, enum: ["ACTIVE", "INACTIVE", "ON_LEAVE", "TERMINATED"], default: "ACTIVE" },
}, { timestamps: true, collection: "employees" });

const attendanceSchema = new mongoose.Schema({
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: "Employee", required: true },
  date: { type: Date, required: true },
  status: { type: String, enum: ["PRESENT", "ABSENT", "HALF_DAY", "LEAVE"], default: "PRESENT" },
}, { timestamps: true, collection: "attendances" });

const leaveSchema = new mongoose.Schema({
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: "Employee", required: true },
  status: { type: String, enum: ["PENDING", "GRANTED", "UNGRANTED", "GRANTED_AFTER_DAYS", "CANCELLED"], default: "PENDING" },
}, { timestamps: true, collection: "leaves" });

const taskSchema = new mongoose.Schema({
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  status: { type: String, enum: ["TODO", "IN_PROGRESS", "REVIEW", "DONE"], default: "TODO" },
}, { timestamps: true, collection: "tasks" });

const User = mongoose.models.User || mongoose.model("User", userSchema);
const Employee = mongoose.models.Employee || mongoose.model("Employee", employeeSchema);
const Attendance = mongoose.models.Attendance || mongoose.model("Attendance", attendanceSchema);
const Leave = mongoose.models.Leave || mongoose.model("Leave", leaveSchema);
const Task = mongoose.models.Task || mongoose.model("Task", taskSchema);

async function main() {
  await mongoose.connect(MONGODB_URI, { dbName: DB_NAME, bufferCommands: false, serverSelectionTimeoutMS: 10000 });

  const testUsers = await User.find({
    role: "EMPLOYEE",
    isActive: true,
    email: /@test\.worksphere\.com$/i,
  }).select("email").lean();
  const testUserIds = testUsers.map((user) => user._id);
  const testEmployees = await Employee.find({ userId: { $in: testUserIds } }).lean();
  const testEmployeeIds = testEmployees.map((employee) => employee._id);
  const [presentCount, absentCount, pendingLeave, grantedLeave, ungrantedLeave, taskCount] = await Promise.all([
    Attendance.countDocuments({ employeeId: { $in: testEmployeeIds }, status: "PRESENT" }),
    Attendance.countDocuments({ employeeId: { $in: testEmployeeIds }, status: "ABSENT" }),
    Leave.countDocuments({ employeeId: { $in: testEmployeeIds }, status: "PENDING" }),
    Leave.countDocuments({ employeeId: { $in: testEmployeeIds }, status: "GRANTED" }),
    Leave.countDocuments({ employeeId: { $in: testEmployeeIds }, status: "UNGRANTED" }),
    Task.countDocuments({ assignedTo: { $in: testUserIds } }),
  ]);
  const attendanceCount = presentCount + absentCount;

  const uniqueIds = new Set(testEmployees.map((employee) => employee.employeeId));
  const uniqueEmails = new Set(testUsers.map((user) => user.email.toLowerCase()));

  console.log("=== HRMS Test Data Verification ===");
  console.log(`Active Dummy Employee Users: ${testUsers.length} (expected 10)`);
  console.log(`Dummy Employee Records: ${testEmployees.length} (expected 10)`);
  console.log(`Unique Employee IDs: ${uniqueIds.size} (expected 10)`);
  console.log(`Unique Emails: ${uniqueEmails.size} (expected 10)`);
  console.log(`Attendance Records: ${attendanceCount} (expected 100)`);
  console.log(`Present Days: ${presentCount}`);
  console.log(`Absent Days: ${absentCount}`);
  console.log(`Pending Leaves: ${pendingLeave} (expected 10)`);
  console.log(`Granted Leaves: ${grantedLeave}`);
  console.log(`Rejected Leaves: ${ungrantedLeave}`);
  console.log(`Tasks: ${taskCount} (expected 10)`);

  const allOk =
    testUsers.length === 10 &&
    testEmployees.length === 10 &&
    uniqueIds.size === 10 &&
    uniqueEmails.size === 10 &&
    attendanceCount === 100 &&
    pendingLeave === 10 &&
    taskCount === 10;

  console.log(allOk ? "\nALL CHECKS PASSED" : "\nSOME CHECKS FAILED - review output above");

  await mongoose.disconnect();
  process.exit(allOk ? 0 : 1);
}

main().catch((error) => {
  console.error("Verification failed:", error);
  process.exit(1);
});
