import { loadEnvConfig } from "@next/env";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import fs from "node:fs";
import path from "node:path";

loadEnvConfig(process.cwd());

const MONGODB_URI = process.env.MONGODB_URI?.trim();
const DB_NAME = process.env.MONGODB_DB_NAME?.trim() || "hrms";

if (!MONGODB_URI) {
  throw new Error("MONGODB_URI is not configured in .env.local.");
}

const userSchema = new mongoose.Schema({
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, required: true },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: "Company" },
  isVerified: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  isFirstLogin: { type: Boolean, default: true },
  tokenVersion: { type: Number, default: 0 },
  phone: { type: String, trim: true },
  profileImage: { type: String, default: "" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true, collection: "users" });

const companySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  industry: { type: String, required: true, trim: true },
  website: { type: String, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  phone: { type: String, trim: true },
  address: { type: String, trim: true },
  city: { type: String, trim: true },
  state: { type: String, trim: true },
  country: { type: String, trim: true },
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true, collection: "companies" });

const departmentSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  code: { type: String, required: true, uppercase: true, trim: true },
  description: { type: String, default: "" },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: "Company", index: true },
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true, collection: "departments" });

const designationSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  code: { type: String, required: true, uppercase: true, trim: true },
  departmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Department", required: true },
  description: { type: String, default: "" },
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true, collection: "designations" });

const employeeSchema = new mongoose.Schema({
  employeeId: { type: String, required: true, unique: true, trim: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },
  departmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Department", required: true },
  managerId: { type: mongoose.Schema.Types.ObjectId, ref: "Employee" },
  designation: { type: String, required: true, trim: true },
  employmentType: { type: String, enum: ["FULL_TIME", "PART_TIME", "CONTRACT", "INTERNSHIP"], default: "FULL_TIME" },
  employmentStage: { type: String, enum: ["ONBOARDING", "PROBATION", "CONFIRMED", "NOTICE_PERIOD", "EXITED"], default: "ONBOARDING" },
  probationEndDate: { type: Date },
  joiningDate: { type: Date, required: true },
  terminationDate: { type: Date },
  salary: { type: Number, required: true, min: 0 },
  monthlyBonus: { type: Number, default: 0, min: 0 },
  attendanceBonus: { type: Number, default: 0, min: 0 },
  status: { type: String, enum: ["ACTIVE", "INACTIVE", "ON_LEAVE", "TERMINATED"], default: "ACTIVE" },
  phone: { type: String, trim: true },
  address: { type: String, trim: true },
  emergencyContact: { type: String, trim: true },
  dateOfBirth: { type: Date },
  gender: { type: String, enum: ["MALE", "FEMALE", "OTHER"] },
  profileImage: { type: String, default: "" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true, collection: "employees" });

const attendanceSchema = new mongoose.Schema({
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: "Employee", required: true },
  date: { type: Date, required: true },
  checkIn: { type: Date },
  checkOut: { type: Date },
  workingHours: { type: Number, min: 0 },
  isLate: { type: Boolean, default: false },
  isEarlyExit: { type: Boolean, default: false },
  status: { type: String, enum: ["PRESENT", "ABSENT", "HALF_DAY", "LEAVE"], default: "PRESENT" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true, collection: "attendances" });

const leaveSchema = new mongoose.Schema({
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: "Employee", required: true },
  leaveType: { type: String, enum: ["CASUAL", "SICK", "EARNED", "MATERNITY", "PATERNITY", "UNPAID"], required: true },
  fromDate: { type: Date, required: true },
  toDate: { type: Date, required: true },
  reason: { type: String, required: true, trim: true },
  status: { type: String, enum: ["PENDING", "GRANTED", "UNGRANTED", "GRANTED_AFTER_DAYS", "CANCELLED"], default: "PENDING" },
  grantedDays: { type: Number, min: 0 },
  requestedWorkingDays: { type: Number, min: 0 },
  paidDays: { type: Number, min: 0 },
  unpaidDays: { type: Number, min: 0 },
  salaryDeductionEstimate: { type: Number, min: 0, default: 0 },
  dailySalaryRate: { type: Number, min: 0, default: 0 },
  approvalStage: { type: String, enum: ["MANAGER", "HR", "COMPLETED"], default: "HR" },
  managerApprovedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  managerApprovedAt: { type: Date },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  approvedAt: { type: Date },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true, collection: "leaves" });

const taskSchema = new mongoose.Schema({
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: "Company", index: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  dueDate: { type: Date, required: true },
  priority: { type: String, enum: ["LOW", "MEDIUM", "HIGH", "URGENT"], default: "MEDIUM" },
  status: { type: String, enum: ["TODO", "IN_PROGRESS", "REVIEW", "DONE"], default: "TODO" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true, collection: "tasks" });

const User = mongoose.models.User || mongoose.model("User", userSchema);
const Company = mongoose.models.Company || mongoose.model("Company", companySchema);
const Department = mongoose.models.Department || mongoose.model("Department", departmentSchema);
const Designation = mongoose.models.Designation || mongoose.model("Designation", designationSchema);
const Employee = mongoose.models.Employee || mongoose.model("Employee", employeeSchema);
const Attendance = mongoose.models.Attendance || mongoose.model("Attendance", attendanceSchema);
const Leave = mongoose.models.Leave || mongoose.model("Leave", leaveSchema);
const Task = mongoose.models.Task || mongoose.model("Task", taskSchema);

async function hashPassword(password) {
  const saltRounds = 10;
  return await bcrypt.hash(password, saltRounds);
}

const TEST_EMPLOYEES = [
  {
    firstName: "Rahul",
    lastName: "Sharma",
    email: "rahul.sharma@test.worksphere.com",
    password: "TestPass123!",
    department: "Engineering",
    designation: "Software Engineer",
    joiningDate: "2024-01-15",
    salary: 75000,
    phone: "+91 98765 00001",
    attendance: "PRESENT",
    leaveType: "CASUAL",
    leaveReason: "Personal work",
  },
  {
    firstName: "Priya",
    lastName: "Patel",
    email: "priya.patel@test.worksphere.com",
    password: "TestPass123!",
    department: "Human Resources",
    designation: "HR Executive",
    joiningDate: "2024-02-01",
    salary: 60000,
    phone: "+91 98765 00002",
    attendance: "PRESENT",
    leaveType: "SICK",
    leaveReason: "Medical appointment",
  },
  {
    firstName: "Amit",
    lastName: "Singh",
    email: "amit.singh@test.worksphere.com",
    password: "TestPass123!",
    department: "Sales",
    designation: "Sales Executive",
    joiningDate: "2024-01-20",
    salary: 55000,
    phone: "+91 98765 00003",
    attendance: "PRESENT",
    leaveType: "EARNED",
    leaveReason: "Family function",
  },
  {
    firstName: "Neha",
    lastName: "Gupta",
    email: "neha.gupta@test.worksphere.com",
    password: "TestPass123!",
    department: "Finance",
    designation: "Accountant",
    joiningDate: "2024-03-10",
    salary: 58000,
    phone: "+91 98765 00004",
    attendance: "PRESENT",
    leaveType: "CASUAL",
    leaveReason: "Bank work",
  },
  {
    firstName: "Vikram",
    lastName: "Joshi",
    email: "vikram.joshi@test.worksphere.com",
    password: "TestPass123!",
    department: "Marketing",
    designation: "Marketing Executive",
    joiningDate: "2024-02-15",
    salary: 62000,
    phone: "+91 98765 00005",
    attendance: "PRESENT",
    leaveType: "SICK",
    leaveReason: "Health checkup",
  },
  {
    firstName: "Sneha",
    lastName: "Reddy",
    email: "sneha.reddy@test.worksphere.com",
    password: "TestPass123!",
    department: "Engineering",
    designation: "Frontend Developer",
    joiningDate: "2024-01-10",
    salary: 72000,
    phone: "+91 98765 00006",
    attendance: "ABSENT",
    leaveType: "CASUAL",
    leaveReason: "Urgent personal work",
  },
  {
    firstName: "Rohan",
    lastName: "Verma",
    email: "rohan.verma@test.worksphere.com",
    password: "TestPass123!",
    department: "Operations",
    designation: "Operations Executive",
    joiningDate: "2024-03-01",
    salary: 56000,
    phone: "+91 98765 00007",
    attendance: "ABSENT",
    leaveType: "EARNED",
    leaveReason: "Vacation",
  },
  {
    firstName: "Kavya",
    lastName: "Nair",
    email: "kavya.nair@test.worksphere.com",
    password: "TestPass123!",
    department: "Customer Support",
    designation: "Support Executive",
    joiningDate: "2024-02-20",
    salary: 50000,
    phone: "+91 98765 00008",
    attendance: "ABSENT",
    leaveType: "SICK",
    leaveReason: "Fever",
  },
  {
    firstName: "Arjun",
    lastName: "Malhotra",
    email: "arjun.malhotra@test.worksphere.com",
    password: "TestPass123!",
    department: "Product Management",
    designation: "Product Manager",
    joiningDate: "2024-01-05",
    salary: 85000,
    phone: "+91 98765 00009",
    attendance: "ABSENT",
    leaveType: "CASUAL",
    leaveReason: "Interview",
  },
  {
    firstName: "Ishita",
    lastName: "Desai",
    email: "ishita.desai@test.worksphere.com",
    password: "TestPass123!",
    department: "Finance",
    designation: "Finance Executive",
    joiningDate: "2024-02-28",
    salary: 59000,
    phone: "+91 98765 00010",
    attendance: "ABSENT",
    leaveType: "UNPAID",
    leaveReason: "Personal leave",
  },
];

const TODAY = new Date();
TODAY.setHours(0, 0, 0, 0);
const YESTERDAY = new Date(TODAY);
YESTERDAY.setDate(TODAY.getDate() - 1);

async function main() {
  await mongoose.connect(MONGODB_URI, { dbName: DB_NAME, bufferCommands: false, serverSelectionTimeoutMS: 10000 });

  let admin = await User.findOne({ role: "SUPER_ADMIN" }).lean();
  if (!admin) {
    const adminUser = await User.create({
      firstName: "Test",
      lastName: "Admin",
      email: "test-admin@test.worksphere.com",
      password: await hashPassword("TestAdmin123!"),
      role: "SUPER_ADMIN",
      isVerified: true,
      isActive: true,
      isFirstLogin: false,
    });
    admin = adminUser.toObject();
  }

  // Find or create a test company
  let company = await Company.findOne({ name: "Test Worksphere Company" }).lean();
  if (!company) {
    const created = await Company.create({
      name: "Test Worksphere Company",
      industry: "Technology",
      website: "https://test.worksphere.com",
      email: "admin@test.worksphere.com",
      phone: "+91 98765 00000",
      address: "Test Address",
      city: "Test City",
      state: "Test State",
      country: "India",
      isActive: true,
      createdBy: admin._id,
      updatedBy: admin._id,
    });
    company = created.toObject();
  }

  // Ensure departments exist
  const deptNames = [...new Set(TEST_EMPLOYEES.map((e) => e.department))];
  const departmentMap = {};
  for (const deptName of deptNames) {
    let dept = await Department.findOne({ name: deptName, companyId: company._id }).lean();
    if (!dept) {
      const codeMap = {
        Engineering: "ENG",
        "Human Resources": "HR",
        Sales: "SALES",
        Finance: "FIN",
        Marketing: "MKT",
        Operations: "OPS",
        "Customer Support": "CS",
        "Product Management": "PM",
      };
      const created = await Department.create({
        name: deptName,
        code: codeMap[deptName] || deptName.slice(0, 3).toUpperCase(),
        description: `Test ${deptName} department`,
        companyId: company._id,
        isActive: true,
        createdBy: admin._id,
        updatedBy: admin._id,
      });
      dept = created.toObject();
    }
    departmentMap[deptName] = dept;
  }

  // Ensure designations exist
  const designationMap = {};
  for (const emp of TEST_EMPLOYEES) {
    const dept = departmentMap[emp.department];
    let desig = await Designation.findOne({ name: emp.designation, departmentId: dept._id }).lean();
    if (!desig) {
      const created = await Designation.create({
        name: emp.designation,
        code: emp.designation.slice(0, 3).toUpperCase(),
        departmentId: dept._id,
        description: `Test ${emp.designation} designation`,
        isActive: true,
        createdBy: admin._id,
        updatedBy: admin._id,
      });
      desig = created.toObject();
    }
    designationMap[emp.email] = desig;
  }

  // Create 10 employees
  const createdEmployees = [];
  const credentials = [];

  for (const empData of TEST_EMPLOYEES) {
    const existingUser = await User.findOne({ email: empData.email }).lean();
    if (existingUser) {
      console.log(`Skipping ${empData.email} - user already exists.`);
      continue;
    }

    const hashedPassword = await hashPassword(empData.password);

    const user = await User.create({
      firstName: empData.firstName,
      lastName: empData.lastName,
      email: empData.email,
      password: hashedPassword,
      role: "EMPLOYEE",
      companyId: company._id,
      isVerified: true,
      isActive: true,
      isFirstLogin: true,
      phone: empData.phone,
      createdBy: admin._id,
      updatedBy: admin._id,
    });

    const employee = await Employee.create({
      employeeId: `EMP${String(createdEmployees.length + 1).padStart(4, "0")}`,
      userId: user._id,
      companyId: company._id,
      departmentId: departmentMap[empData.department]._id,
      designation: empData.designation,
      employmentType: "FULL_TIME",
      employmentStage: "CONFIRMED",
      joiningDate: new Date(empData.joiningDate),
      salary: empData.salary,
      monthlyBonus: 0,
      attendanceBonus: 0,
      status: "ACTIVE",
      phone: empData.phone,
      address: "Test Address",
      emergencyContact: "+91 98765 00000",
      dateOfBirth: new Date("1990-01-01"),
      gender: "OTHER",
      profileImage: "",
      createdBy: admin._id,
      updatedBy: admin._id,
    });

    createdEmployees.push({ user, employee, empData });
    credentials.push({
      employeeId: employee.employeeId,
      name: `${empData.firstName} ${empData.lastName}`,
      email: empData.email,
      temporaryPassword: empData.password,
      role: "EMPLOYEE",
      status: "ACTIVE",
      department: empData.department,
      designation: empData.designation,
    });

    console.log(`Created employee ${employee.employeeId}: ${empData.email}`);
  }
  // Create attendance records: 5 present, 5 absent
  const presentEmployees = createdEmployees.slice(0, 5);
  const absentEmployees = createdEmployees.slice(5, 10);

  for (const { employee } of presentEmployees) {
    await Attendance.create({
      employeeId: employee._id,
      date: YESTERDAY,
      checkIn: new Date(YESTERDAY.getTime() + 9 * 3600 * 1000),
      checkOut: new Date(YESTERDAY.getTime() + 18 * 3600 * 1000),
      workingHours: 9,
      isLate: false,
      isEarlyExit: false,
      status: "PRESENT",
      createdBy: admin._id,
      updatedBy: admin._id,
    });
  }

  for (const { employee } of absentEmployees) {
    await Attendance.create({
      employeeId: employee._id,
      date: YESTERDAY,
      status: "ABSENT",
      createdBy: admin._id,
      updatedBy: admin._id,
    });
  }

  // Create 10 leave applications (one per employee), all pending
  const leaveTypes = ["CASUAL", "SICK", "EARNED", "UNPAID"];
  for (let i = 0; i < createdEmployees.length; i++) {
    const { employee } = createdEmployees[i];
    const fromDate = new Date(TODAY);
    fromDate.setDate(TODAY.getDate() + 2 + i);
    const toDate = new Date(fromDate);
    toDate.setDate(fromDate.getDate() + 1);

    await Leave.create({
      employeeId: employee._id,
      leaveType: leaveTypes[i % leaveTypes.length],
      fromDate,
      toDate,
      reason: `Test leave application for ${employee.employeeId}`,
      status: "PENDING",
      requestedWorkingDays: 2,
      paidDays: 2,
      unpaidDays: 0,
      salaryDeductionEstimate: 0,
      dailySalaryRate: 0,
      approvalStage: "HR",
      createdBy: admin._id,
      updatedBy: admin._id,
    });
  }

  // Create tasks for employees
  for (let i = 0; i < createdEmployees.length; i++) {
    const { employee, user } = createdEmployees[i];
    const dueDate = new Date(TODAY);
    dueDate.setDate(TODAY.getDate() + 5 + i);

    await Task.create({
      companyId: company._id,
      title: `Test Task ${i + 1} for ${employee.employeeId}`,
      description: `This is a test task assigned to ${employee.employeeId}.`,
      assignedTo: user._id,
      assignedBy: admin._id,
      dueDate,
      priority: i % 2 === 0 ? "MEDIUM" : "HIGH",
      status: i % 3 === 0 ? "DONE" : i % 3 === 1 ? "IN_PROGRESS" : "TODO",
      createdBy: admin._id,
      updatedBy: admin._id,
    });
  }

  // Save credentials to JSON file
  const output = {
    generatedAt: new Date().toISOString(),
    loginUrl: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    note: "CONFIDENTIAL - Test credentials only. Do not commit to Git or publish publicly.",
    employees: credentials,
  };

  const outputPath = path.join(process.cwd(), "test-employee-credentials.json");
  fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));
  console.log(`\nCredentials saved to ${outputPath}`);
  console.log(`\nTotal employees created: ${createdEmployees.length}`);
  console.log(`Present: ${presentEmployees.length}, Absent: ${absentEmployees.length}`);

  await mongoose.disconnect();
}

main().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});


