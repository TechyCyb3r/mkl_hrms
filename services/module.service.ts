import Asset from "@/models/Asset";
import DocumentModel from "@/models/Document";
import Performance from "@/models/Performance";
import Recruitment from "@/models/Recruitment";
import Attendance from "@/models/Attendance";
import Leave from "@/models/Leave";
import Payroll from "@/models/Payroll";
import Employee from "@/models/Employee";
import ReportSnapshot from "@/models/ReportSnapshot";
import { AppError } from "@/errors/appError";
import { getPagination, getPaginationMeta } from "@/utils/pagination";
import type {
  CreateAssetInput,
  CreateDocumentInput,
  CreatePerformanceInput,
  CreateRecruitmentInput,
  UpdateAssetInput,
  UpdatePerformanceInput,
  UpdateRecruitmentInput,
} from "@/schemas/module.schemas";

type ModuleName = "assets" | "documents" | "performance" | "recruitment";

const models = {
  assets: Asset,
  documents: DocumentModel,
  performance: Performance,
  recruitment: Recruitment,
};

type ModuleInput =
  | CreateAssetInput
  | CreateDocumentInput
  | CreatePerformanceInput
  | CreateRecruitmentInput
  | UpdateAssetInput
  | UpdatePerformanceInput
  | UpdateRecruitmentInput;

function formatItem(item: Record<string, unknown>, module: ModuleName) {
  if (module === "documents") {
    return {
      ...item,
      name: item.title,
      uploadedBy: item.createdBy,
      size:
        typeof item.size === "number"
          ? `${Math.max(1, Math.round(item.size / 1024))} KB`
          : "0 KB",
    };
  }

  if (module === "performance") {
    return {
      ...item,
      feedback: item.comments || "",
    };
  }

  if (module === "recruitment") {
    const department = item.departmentId as { name?: string } | undefined;
    return {
      ...item,
      position: item.jobTitle,
      department: department?.name || "Unassigned",
      applicants: 0,
      postedDate: item.createdAt,
    };
  }

  return item;
}

function populateQuery(module: ModuleName, query: ReturnType<typeof Asset.find>) {
  if (module === "assets") {
    return query.populate({
      path: "assignedTo",
      populate: { path: "userId", select: "firstName lastName email" },
    });
  }

  if (module === "documents") {
    return query
      .populate({
        path: "employeeId",
        populate: { path: "userId", select: "firstName lastName email" },
      })
      .populate("createdBy", "firstName lastName email");
  }

  if (module === "performance") {
    return query
      .populate({
        path: "employeeId",
        populate: { path: "userId", select: "firstName lastName email" },
      })
      .populate("reviewerId", "firstName lastName email");
  }

  return query.populate("departmentId", "name").populate("postedBy", "firstName lastName email");
}

export async function listModuleItems(
  module: ModuleName,
  options: { page?: number; limit?: number; status?: string; type?: string }
) {
  const { skip, limit: limitValue, page: pageValue } = getPagination(options);
  const query: Record<string, unknown> = {};

  if (options.status) query.status = options.status;
  if (options.type) query.type = options.type;

  const model = models[module];
  const [items, total] = await Promise.all([
    populateQuery(
      module,
      model.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitValue)
    )
      .lean()
      .then((docs) =>
        docs.map((item) => formatItem(item as Record<string, unknown>, module))
      ),
    model.countDocuments(query),
  ]);

  return {
    items,
    pagination: getPaginationMeta(total, pageValue, limitValue),
  };
}

export async function getModuleItem(module: ModuleName, id: string) {
  const item = await populateQuery(module, models[module].findById(id))
    .lean()
    .then((doc) =>
      doc ? formatItem(doc as unknown as Record<string, unknown>, module) : null
    );

  if (!item) {
    throw new AppError("Record not found.", 404);
  }

  return item;
}

export async function createModuleItem(
  module: ModuleName,
  data: ModuleInput,
  userId: string
) {
  const payload: Record<string, unknown> = {
    ...data,
    createdBy: userId,
    updatedBy: userId,
  };

  if (module === "performance") {
    payload.reviewerId = userId;
  }

  if (module === "recruitment") {
    payload.postedBy = userId;
  }

  if (module === "documents") {
    payload.url = payload.url || "#";
    payload.publicId = payload.publicId || `manual-${Date.now()}`;
    payload.size = payload.size || 0;
    payload.mimeType = payload.mimeType || "application/octet-stream";
  }

  if ("purchaseDate" in payload && payload.purchaseDate) {
    payload.purchaseDate = new Date(payload.purchaseDate as string);
  }

  const item = await models[module].create(payload);
  return getModuleItem(module, item._id.toString());
}

export async function updateModuleItem(
  module: Exclude<ModuleName, "documents">,
  id: string,
  data: ModuleInput,
  userId: string
) {
  const payload: Record<string, unknown> = {
    ...data,
    updatedBy: userId,
  };

  if ("purchaseDate" in payload && payload.purchaseDate) {
    payload.purchaseDate = new Date(payload.purchaseDate as string);
  }

  const item = await models[module].findByIdAndUpdate(id, payload, { new: true });

  if (!item) {
    throw new AppError("Record not found.", 404);
  }

  return getModuleItem(module, id);
}

export async function deleteModuleItem(
  module: Exclude<ModuleName, "documents">,
  id: string
) {
  const item = await models[module].findByIdAndDelete(id);

  if (!item) {
    throw new AppError("Record not found.", 404);
  }

  return { id };
}

async function buildReports(options: { companyId?: string; employeeId?: string; month: number; year: number }) {
  const { companyId, employeeId, month, year } = options;
  const monthStart = new Date(year, month - 1, 1);
  const monthEnd = new Date(year, month, 0, 23, 59, 59, 999);
  const employees = await Employee.find({
    ...(companyId ? { companyId } : {}),
    ...(employeeId ? { _id: employeeId } : {}),
  }).populate("userId", "firstName lastName email role profileImage").populate("departmentId", "name").populate({ path: "managerId", populate: { path: "userId", select: "firstName lastName" } }).sort({ employeeId: 1 }).lean();
  const ids = employees.map((employee) => employee._id);
  const [attendance, leaves, payrolls] = await Promise.all([
    Attendance.find({ employeeId: { $in: ids }, date: { $gte: monthStart, $lte: monthEnd } }).lean(),
    Leave.find({ employeeId: { $in: ids }, fromDate: { $lte: monthEnd }, toDate: { $gte: monthStart }, status: { $in: ["PENDING", "GRANTED", "GRANTED_AFTER_DAYS"] } }).lean(),
    Payroll.find({ employeeId: { $in: ids }, year, month: new Date(year, month - 1, 1).toLocaleString("en-US", { month: "long" }).toUpperCase() }).lean(),
  ]);
  return {
    month, year, generatedAt: new Date().toISOString(), total: employees.length,
    items: employees.map((employee) => {
      const user = employee.userId as unknown as { firstName: string; lastName: string; email: string; role?: string; profileImage?: string };
      const department = employee.departmentId as unknown as { name: string } | null;
      const manager = employee.managerId as unknown as { userId?: { firstName?: string; lastName?: string } } | null;
      const employeeAttendance = attendance.filter((item) => item.employeeId.toString() === employee._id.toString());
      const employeeLeaves = leaves.filter((item) => item.employeeId.toString() === employee._id.toString());
      const payroll = payrolls.find((item) => item.employeeId.toString() === employee._id.toString());
      return {
        _id: employee._id.toString(), employeeId: employee.employeeId,
        name: `${user?.firstName || ""} ${user?.lastName || ""}`.trim(), email: user?.email || "",
        department: department?.name || "—", designation: employee.designation,
        employmentType: employee.employmentType, status: employee.status, salary: employee.salary,
        accountRole: user?.role || "EMPLOYEE",
        employmentStage: employee.employmentStage,
        monthlyBonus: employee.monthlyBonus, attendanceBonus: employee.attendanceBonus,
        probationEndDate: employee.probationEndDate || null,
        manager: manager?.userId ? `${manager.userId.firstName || ""} ${manager.userId.lastName || ""}`.trim() : "",
        profileImage: employee.profileImage || user?.profileImage || "",
        employeeCreatedAt: employee.createdAt, employeeUpdatedAt: employee.updatedAt,
        joiningDate: employee.joiningDate, terminationDate: employee.terminationDate || null,
        dateOfBirth: employee.dateOfBirth || null, gender: employee.gender || "",
        phone: employee.phone || "", address: employee.address || "", emergencyContact: employee.emergencyContact || "",
        attendance: {
          recordedDays: employeeAttendance.length,
          presentDays: employeeAttendance.filter((day) => day.status === "PRESENT").length,
          halfDays: employeeAttendance.filter((day) => day.status === "HALF_DAY").length,
          absentDays: employeeAttendance.filter((day) => day.status === "ABSENT").length,
          leaveDays: employeeAttendance.filter((day) => day.status === "LEAVE").length,
          lateDays: employeeAttendance.filter((day) => day.isLate).length,
          workingHours: Math.round(employeeAttendance.reduce((sum, day) => sum + (day.workingHours || 0), 0) * 100) / 100,
        },
        leaves: employeeLeaves.map((leave) => ({ type: leave.leaveType, from: leave.fromDate, to: leave.toDate, status: leave.status, approvalStage: leave.approvalStage })),
        payroll: payroll ? {
          generatedAt: payroll.createdAt,
          basicSalary: payroll.basicSalary,
          allowances: payroll.allowances,
          bonus: payroll.bonus,
          additionalEarnings: payroll.additionalEarnings || [],
          gross: payroll.grossSalary,
          deductions: Object.values(payroll.deductions || {}).reduce<number>((sum, amount) => sum + Number(amount || 0), 0),
          deductionBreakdown: payroll.deductions,
          additionalDeductions: payroll.additionalDeductions || [],
          net: payroll.netSalary, status: payroll.status, generationSource: payroll.generationSource,
          paidLeaveDays: payroll.attendanceSummary?.paidLeaveDays || 0,
          unpaidLeaveDays: payroll.attendanceSummary?.unpaidLeaveDays || 0,
          attendanceSummary: payroll.attendanceSummary || null,
        } : null,
      };
    }),
  };
}

export async function getReportsService(options: { companyId?: string; employeeId?: string; month: number; year: number; generatedBy?: string; refresh?: boolean }) {
  const { companyId, month, year, generatedBy, refresh } = options;
  const key = { companyId: companyId || null, month, year };
  if (!refresh) {
    const saved = await ReportSnapshot.findOne(key).lean();
    if (saved) return { month, year, generatedAt: saved.generatedAt.toISOString(), total: saved.total, items: saved.items, saved: true };
  }

  const report = await buildReports(options);
  const snapshot = await ReportSnapshot.findOneAndUpdate(
    key,
    { $set: { ...report, generatedAt: new Date(), ...(generatedBy ? { generatedBy } : {}) } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).lean();
  return { month, year, generatedAt: snapshot!.generatedAt.toISOString(), total: snapshot!.total, items: snapshot!.items, saved: true };
}

export async function refreshSavedReportSnapshotsForPayroll(month: number, year: number, generatedBy: string) {
  const hasSnapshot = await ReportSnapshot.exists({ month, year });
  if (!hasSnapshot) return;
  await getReportsService({ month, year, generatedBy, refresh: true });
}
