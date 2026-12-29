import Employee from "@/models/Employee";
import Department from "@/models/Department";
import Attendance from "@/models/Attendance";
import Leave from "@/models/Leave";
import Payroll from "@/models/Payroll";
import { Types, type PipelineStage } from "mongoose";

export async function getDashboardStatsService(companyId?: string, employeeId?: string) {
  const employeeQuery: Record<string, unknown> = employeeId
    ? { _id: employeeId }
    : companyId ? { companyId } : {};
  const [scopedEmployees, scopedDepartments] = companyId
    ? await Promise.all([
        Employee.find(employeeQuery).select("_id").lean(),
        Department.find({ companyId, isActive: true }).select("_id").lean(),
      ])
    : [null, null];
  const employeeIds = scopedEmployees?.map((employee) => employee._id) || [];
  const departmentIds = scopedDepartments?.map((department) => department._id) || [];
  const departmentPipeline: PipelineStage[] = [
    { $match: { isActive: true, ...(companyId ? { $or: [{ _id: { $in: departmentIds } }, { companyId: { $exists: false } }] } : {}) } },
    {
      $lookup: {
        from: "employees",
        localField: "_id",
        foreignField: "departmentId",
        as: "employees",
      },
    },
  ];
  if (companyId) {
    departmentPipeline.push({
      $set: {
        employees: {
          $filter: {
            input: "$employees",
            as: "employee",
            cond: { $eq: ["$$employee.companyId", new Types.ObjectId(companyId)] },
          },
        },
      },
    });
  }
  departmentPipeline.push({
    $project: { name: 1, code: 1, count: { $size: "$employees" } },
  });
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const currentMonth = [
    "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
    "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER",
  ][today.getMonth()];
  const currentYear = today.getFullYear();

  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59, 999);

  const [
    totalEmployees,
    activeEmployees,
    totalDepartments,
    todayAttendance,
    pendingLeaves,
    monthlyPayroll,
    departmentDistribution,
    attendanceTrend,
  ] = await Promise.all([
    Employee.countDocuments(employeeQuery),
    Employee.countDocuments({ ...employeeQuery, status: "ACTIVE" }),
    employeeId ? Promise.resolve(0) : Department.countDocuments({ isActive: true, ...(companyId ? { $or: [{ companyId }, { companyId: { $exists: false } }] } : {}) }),
    Attendance.countDocuments({
      ...(companyId ? { employeeId: { $in: employeeIds } } : {}),
      date: { $gte: today, $lt: tomorrow },
      status: "PRESENT",
    }),
    Leave.countDocuments({ status: "PENDING", ...(companyId ? { employeeId: { $in: employeeIds } } : {}) }),
    Payroll.aggregate([
      { $match: { month: currentMonth, year: currentYear, ...(companyId ? { employeeId: { $in: employeeIds } } : {}) } },
      { $group: { _id: null, total: { $sum: "$netSalary" }, count: { $sum: 1 } } },
    ]),
    employeeId ? Promise.resolve([]) : Department.aggregate(departmentPipeline),
    Attendance.aggregate([
      {
        $match: {
          ...(companyId ? { employeeId: { $in: employeeIds } } : {}),
          date: { $gte: startOfMonth, $lte: endOfMonth },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
          present: { $sum: { $cond: [{ $eq: ["$status", "PRESENT"] }, 1, 0] } },
          absent: { $sum: { $cond: [{ $eq: ["$status", "ABSENT"] }, 1, 0] } },
          late: { $sum: { $cond: ["$isLate", 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 30 },
    ]),
  ]);

  const monthlyPayrollTotal =
    monthlyPayroll.length > 0 ? monthlyPayroll[0].total : 0;
  const monthlyPayrollCount =
    monthlyPayroll.length > 0 ? monthlyPayroll[0].count : 0;

  return {
    stats: {
      totalEmployees,
      activeEmployees,
      totalDepartments,
      todayAttendance,
      pendingLeaves,
      monthlyPayroll: monthlyPayrollTotal,
      payrollCount: monthlyPayrollCount,
    },
    departmentDistribution,
    attendanceTrend,
  };
}
