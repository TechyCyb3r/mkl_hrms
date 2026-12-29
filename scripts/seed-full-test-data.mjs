import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import fs from "node:fs";
import path from "node:path";

// Load .env.local manually (Node.js doesn't auto-load it)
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

const userSchema = new mongoose.Schema({
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, required: true },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: "Company" },
  isVerified: { type: Boolean, default: true },
  isActive: { type: Boolean, default: true },
  isFirstLogin: { type: Boolean, default: false },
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

const TODAY = new Date();
TODAY.setHours(0, 0, 0, 0);

const TEST_EMPLOYEES = [
  {
    firstName: "Rahul", lastName: "Sharma",
    email: "rahul.sharma@test.worksphere.com",
    password: "TestPass123!",
    department: "Engineering", designation: "Software Engineer",
    joiningDate: "2024-01-15", salary: 75000,
    phone: "+91 98765 00001", attendance: "PRESENT",
    leaveType: "CASUAL", leaveReason: "Personal work",
  },
  {
    firstName: "Priya", lastName: "Patel",
    email: "priya.patel@test.worksphere.com",
    password: "TestPass123!",
    department: "Human Resources", designation: "HR Executive",
    joiningDate: "2024-02-01", salary: 60000,
    phone: "+91 98765 00002", attendance: "PRESENT",
    leaveType: "SICK", leaveReason: "Medical appointment",
  },
  {
    firstName: "Amit", lastName: "Singh",
    email: "amit.singh@test.worksphere.com",
    password: "TestPass123!",
    department: "Sales", designation: "Sales Executive",
    joiningDate: "2024-01-20", salary: 55000,
    phone: "+91 98765 00003", attendance: "PRESENT",
    leaveType: "EARNED", leaveReason: "Family function",
  },
  {
    firstName: "Neha", lastName: "Gupta",
    email: "neha.gupta@test.worksphere.com",
    password: "TestPass123!",
    department: "Finance", designation: "Accountant",
    joiningDate: "2024-03-10", salary: 58000,
    phone: "+91 98765 00004", attendance: "PRESENT",
    leaveType: "CASUAL", leaveReason: "Bank work",
  },
  {
    firstName: "Vikram", lastName: "Joshi",
    email: "vikram.joshi@test.worksphere.com",
    password: "TestPass123!",
    department: "Marketing", designation: "Marketing Executive",
    joiningDate: "2024-02-15", salary: 62000,
    phone: "+91 98765 00005", attendance: "PRESENT",
    leaveType: "SICK", leaveReason: "Health checkup",
  },
  {
    firstName: "Sneha", lastName: "Reddy",
    email: "sneha.reddy@test.worksphere.com",
    password: "TestPass123!",
    department: "Engineering", designation: "Frontend Developer",
    joiningDate: "2024-01-10", salary: 72000,
    phone: "+91 98765 00006", attendance: "ABSENT",
    leaveType: "CASUAL", leaveReason: "Urgent personal work",
  },
  {
    firstName: "Rohan", lastName: "Verma",
    email: "rohan.verma@test.worksphere.com",
    password: "TestPass123!",
    department: "Operations", designation: "Operations Executive",
    joiningDate: "2024-03-01", salary: 56000,
    phone: "+91 98765 00007", attendance: "ABSENT",
    leaveType: "EARNED", leaveReason: "Vacation",
  },
  {
    firstName: "Kavya", lastName: "Nair",
    email: "kavya.nair@test.worksphere.com",
    password: "TestPass123!",
    department: "Customer Support", designation: "Support Executive",
    joiningDate: "2024-02-20", salary: 50000,
    phone: "+91 98765 00008", attendance: "ABSENT",
    leaveType: "SICK", leaveReason: "Fever",
  },
  {
    firstName: "Arjun", lastName: "Malhotra",
    email: "arjun.malhotra@test.worksphere.com",
    password: "TestPass123!",
    department: "Product Management", designation: "Product Manager",
    joiningDate: "2024-01-05", salary: 85000,
    phone: "+91 98765 00009", attendance: "ABSENT",
    leaveType: "CASUAL", leaveReason: "Interview",
  },
  {
    firstName: "Ishita", lastName: "Desai",
    email: "ishita.desai@test.worksphere.com",
    password: "TestPass123!",
    department: "Finance", designation: "Finance Executive",
    joiningDate: "2024-02-28", salary: 59000,
    phone: "+91 98765 00010", attendance: "ABSENT",
    leaveType: "UNPAID", leaveReason: "Personal leave",
  },
];

const ADMIN_USER = {
  firstName: "Admin", lastName: "User",
  email: "admin@test.worksphere.com",
  password: "AdminPass123!",
  role: "SUPER_ADMIN",
  phone: "+91 98765 00000",
};

async function main() {
  await mongoose.connect(MONGODB_URI, { dbName: DB_NAME });
  console.log("✅ Connected to MongoDB");

  // 1️⃣ Create Company
  let company = await Company.findOne({ email: "hr@worksphere.com" });
  if (!company) {
    const adminUser = await User.create({
      ...ADMIN_USER,
      password: await hashPassword(ADMIN_USER.password),
    });
    company = await Company.create({
      name: "WorkSphere Technologies",
      industry: "Software",
      website: "https://worksphere.com",
      email: "hr@worksphere.com",
      phone: "+91 98765 00000",
      address: "123 Tech Park",
      city: "Bangalore",
      state: "Karnataka",
      country: "India",
      createdBy: adminUser._id,
      updatedBy: adminUser._id,
    });
    console.log("✅ Company created:", company.name);
  } else {
    console.log("ℹ️  Company already exists:", company.name);
  }

  // 2️⃣ Create Departments & Designations
  const deptMap = new Map();
  const desigMap = new Map();

  for (const emp of TEST_EMPLOYEES) {
    if (deptMap.has(emp.department)) continue;
    let dept = await Department.findOne({ name: emp.department, companyId: company._id });
    if (!dept) {
      dept = await Department.create({
        name: emp.department,
        code: emp.department.toUpperCase().replace(/\s+/g, ""),
        description: `${emp.department} Department`,
        companyId: company._id,
        createdBy: company.createdBy,
        updatedBy: company.updatedBy,
      });
      console.log("✅ Department created:", dept.name);
    }
    deptMap.set(emp.department, dept._id);
  }

  for (const emp of TEST_EMPLOYEES) {
    const key = `${emp.department}|${emp.designation}`;
    if (desigMap.has(key)) continue;
    const deptId = deptMap.get(emp.department);
    let desig = await Designation.findOne({ name: emp.designation, departmentId: deptId });
    if (!desig) {
      desig = await Designation.create({
        name: emp.designation,
        code: emp.designation.toUpperCase().replace(/\s+/g, ""),
        departmentId: deptId,
        description: `${emp.designation} role`,
        createdBy: company.createdBy,
        updatedBy: company.updatedBy,
      });
      console.log("✅ Designation created:", desig.name);
    }
    desigMap.set(key, desig._id);
  }

  // 3️⃣ Create Admin User & Employee
  let adminUser = await User.findOne({ email: ADMIN_USER.email });
  if (!adminUser) {
    adminUser = await User.create({
      ...ADMIN_USER,
      password: await hashPassword(ADMIN_USER.password),
      companyId: company._id,
      role: "SUPER_ADMIN",
      isVerified: true,
      isActive: true,
      isFirstLogin: false,
    });
    console.log("✅ Admin user created:", adminUser.email);
  }

  let adminEmployee = await Employee.findOne({ 
    $or: [{ userId: adminUser._id }, { employeeId: "ADMIN001" }] 
  });
  if (!adminEmployee) {
    adminEmployee = await Employee.create({
      employeeId: "ADMIN001",
      userId: adminUser._id,
      companyId: company._id,
      departmentId: deptMap.get("Engineering"),
      designation: "System Administrator",
      employmentType: "FULL_TIME",
      employmentStage: "CONFIRMED",
      joiningDate: new Date("2023-01-01"),
      salary: 150000,
      status: "ACTIVE",
      phone: ADMIN_USER.phone,
      createdBy: adminUser._id,
      updatedBy: adminUser._id,
    });
    console.log("✅ Admin employee record created:", adminEmployee.employeeId);
  }

  // 4️⃣ Create 10 Test Employees + Users
  const createdEmployees = [];
  const credentials = [];

  for (const empData of TEST_EMPLOYEES) {
    const existingUser = await User.findOne({ email: empData.email });
    if (existingUser) {
      console.log(`ℹ️  User already exists: ${empData.email}`);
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
      isFirstLogin: false,
      phone: empData.phone,
      createdBy: adminUser._id,
      updatedBy: adminUser._id,
    });

    const deptId = deptMap.get(empData.department);
    
    // Find next available employee ID
    const existingEmp = await Employee.findOne({ employeeId: /^EMP\d{4}$/ }).sort({ employeeId: -1 });
    let nextNum = 1;
    if (existingEmp) {
      const match = existingEmp.employeeId.match(/EMP(\d{4})/);
      if (match) nextNum = parseInt(match[1], 10) + 1;
    }
    const employeeId = `EMP${String(nextNum).padStart(4, "0")}`;
    
    const existingEmployee = await Employee.findOne({ 
      $or: [{ employeeId }, { userId: user._id }] 
    });
    if (existingEmployee) {
      console.log(`ℹ️  Employee already exists: ${empData.email} (${existingEmployee.employeeId})`);
      createdEmployees.push(existingEmployee);
      credentials.push({
        employeeId: existingEmployee.employeeId,
        name: `${empData.firstName} ${empData.lastName}`,
        email: empData.email,
        password: empData.password,
        department: empData.department,
        designation: empData.designation,
        role: "EMPLOYEE",
      });
      continue;
    }
    const employee = await Employee.create({
      employeeId,
      userId: user._id,
      companyId: company._id,
      departmentId: deptId,
      designation: empData.designation,
      employmentType: "FULL_TIME",
      employmentStage: "CONFIRMED",
      joiningDate: new Date(empData.joiningDate),
      salary: empData.salary,
      status: "ACTIVE",
      phone: empData.phone,
      createdBy: adminUser._id,
      updatedBy: adminUser._id,
    });

    // Attendance: last 10 days (skip if already exists)
    const existingAttendance = await Attendance.findOne({ employeeId: employee._id, date: TODAY });
    if (!existingAttendance) {
      for (let i = 0; i < 10; i++) {
        const date = new Date(TODAY);
        date.setDate(TODAY.getDate() - i);
        const isPresent = i < 5 || empData.attendance === "PRESENT";
        await Attendance.create({
          employeeId: employee._id,
          date,
          checkIn: isPresent ? new Date(date.setHours(9, 0, 0, 0)) : null,
          checkOut: isPresent ? new Date(date.setHours(18, 0, 0, 0)) : null,
          workingHours: isPresent ? 9 : 0,
          isLate: false,
          isEarlyExit: false,
          status: isPresent ? "PRESENT" : "ABSENT",
          createdBy: user._id,
          updatedBy: user._id,
        });
      }
    }

    // Leave application (skip if already exists)
    const leaveFrom = new Date(TODAY);
    leaveFrom.setDate(TODAY.getDate() + 5);
    const leaveTo = new Date(leaveFrom);
    leaveTo.setDate(leaveFrom.getDate() + 2);
    const existingLeave = await Leave.findOne({ employeeId: employee._id, leaveType: empData.leaveType, status: "PENDING" });
    if (!existingLeave) {
      await Leave.create({
      employeeId: employee._id,
      leaveType: empData.leaveType,
      fromDate: leaveFrom,
      toDate: leaveTo,
      reason: empData.leaveReason,
      status: "PENDING",
      requestedWorkingDays: 3,
      createdBy: user._id,
      updatedBy: user._id,
    });
    }

    // Task (skip if already exists)
    const existingTask = await Task.findOne({ assignedTo: user._id, title: `Complete ${empData.designation} onboarding tasks` });
    if (!existingTask) {
      await Task.create({
      companyId: company._id,
      title: `Complete ${empData.designation} onboarding tasks`,
      description: `Onboarding and setup tasks for ${empData.firstName} ${empData.lastName}`,
      assignedTo: user._id,
      assignedBy: adminUser._id,
      dueDate: new Date(TODAY.getTime() + 7 * 24 * 60 * 60 * 1000),
      priority: "MEDIUM",
      status: "TODO",
      createdBy: adminUser._id,
      updatedBy: adminUser._id,
    });
    }

    createdEmployees.push(employee);
    credentials.push({
      employeeId: employee.employeeId,
      name: `${empData.firstName} ${empData.lastName}`,
      email: empData.email,
      password: empData.password,
      department: empData.department,
      designation: empData.designation,
      role: "EMPLOYEE",
    });

    console.log(`✅ Employee created: ${empData.email} (${employee.employeeId})`);
  }

  // Admin credentials
  credentials.unshift({
    employeeId: "ADMIN001",
    name: "Admin User",
    email: ADMIN_USER.email,
    password: ADMIN_USER.password,
    department: "Engineering",
    designation: "System Administrator",
    role: "SUPER_ADMIN",
  });

  // Save credentials
  const outputPath = path.join(process.cwd(), "test-employee-credentials.json");
  fs.writeFileSync(outputPath, JSON.stringify({
    generatedAt: new Date().toISOString(),
    totalEmployees: createdEmployees.length + 1,
    credentials,
  }, null, 2));
  console.log(`\n📄 Credentials saved to ${outputPath}`);
  console.log(`👥 Total test users: ${credentials.length} (1 admin + ${createdEmployees.length} employees)`);

  await mongoose.disconnect();
  console.log("\n🎉 Seed complete!");
}

main().catch((error) => {
  console.error("❌ Seed failed:", error);
  process.exit(1);
});