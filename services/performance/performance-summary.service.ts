import Attendance from "@/models/Attendance";
import Employee from "@/models/Employee";
import Performance from "@/models/Performance";
import Task from "@/models/Task";
import { AppError } from "@/errors/appError";

const PERIOD_DAYS = 30;

function makeSummary(employee: any, attendanceRows: any[], taskRows: any[], review: any) {
  const attendanceCount = attendanceRows
    .filter((row) => row._id !== "LEAVE")
    .reduce((sum, row) => sum + row.count, 0);
  const present = attendanceRows.find((row) => row._id === "PRESENT")?.count || 0;
  const halfDays = attendanceRows.find((row) => row._id === "HALF_DAY")?.count || 0;
  const absent = attendanceRows.find((row) => row._id === "ABSENT")?.count || 0;
  const late = attendanceRows.reduce((sum, row) => sum + row.late, 0);
  const completed = taskRows.find((row) => row._id === "DONE")?.count || 0;
  const taskCount = taskRows.reduce((sum, row) => sum + row.count, 0);
  const attendanceScore = attendanceCount
    ? Math.round(((((present + halfDays * 0.5) / attendanceCount) * (1 - (present ? (late / present) * 0.15 : 0))) * 100))
    : null;
  const taskScore = taskCount ? Math.round((completed / taskCount) * 100) : null;
  const scoreParts = [
    ...(attendanceScore === null ? [] : [{ score: attendanceScore, weight: 0.4 }]),
    ...(taskScore === null ? [] : [{ score: taskScore, weight: 0.6 }]),
  ];
  const totalWeight = scoreParts.reduce((sum, part) => sum + part.weight, 0);
  const overallScore = totalWeight
    ? Math.round(scoreParts.reduce((sum, part) => sum + part.score * part.weight, 0) / totalWeight)
    : null;

  return {
    employee: {
      _id: employee._id.toString(),
      employeeId: employee.employeeId,
      name: [employee.userId?.firstName, employee.userId?.lastName].filter(Boolean).join(" "),
      email: employee.userId?.email || "",
      designation: employee.designation,
      department: employee.departmentId?.name || "",
      status: employee.status,
      profileImage: employee.userId?.profileImage || "",
    },
    periodDays: PERIOD_DAYS,
    attendance: {
      records: attendanceCount,
      present,
      halfDays,
      absent,
      late,
      score: attendanceScore,
    },
    tasks: { assigned: taskCount, completed, score: taskScore },
    overallScore,
    overallRating: overallScore === null ? null : Math.round((overallScore / 20) * 10) / 10,
    review: { count: review?.count || 0, averageRating: review?.averageRating ? Math.round(review.averageRating * 10) / 10 : null },
  };
}

export async function getPerformanceSummaries(companyId?: string, employeeId?: string) {
  const employeeQuery: Record<string, unknown> = {};
  if (companyId) employeeQuery.companyId = companyId;
  if (employeeId) employeeQuery._id = employeeId;

  const employees = await Employee.find(employeeQuery)
    .select("employeeId userId companyId designation departmentId status")
    .populate("userId", "firstName lastName email profileImage")
    .populate("departmentId", "name")
    .lean();
  if (employeeId && employees.length === 0) throw new AppError("Employee not found.", 404);
  if (!employees.length) return [];

  const employeeIds = employees.map((employee) => employee._id);
  const userIds = employees.map((employee: any) => employee.userId?._id).filter(Boolean);
  const from = new Date();
  from.setDate(from.getDate() - PERIOD_DAYS);
  from.setHours(0, 0, 0, 0);

  const [attendance, tasks, reviews] = await Promise.all([
    Attendance.aggregate([
      { $match: { employeeId: { $in: employeeIds }, date: { $gte: from } } },
      { $group: { _id: { employeeId: "$employeeId", status: "$status" }, count: { $sum: 1 }, late: { $sum: { $cond: ["$isLate", 1, 0] } } } },
      { $group: { _id: "$_id.employeeId", rows: { $push: { status: "$_id.status", count: "$count", late: "$late" } } } },
    ]),
    Task.aggregate([
      { $match: { assignedTo: { $in: userIds }, createdAt: { $gte: from } } },
      { $group: { _id: { userId: "$assignedTo", status: "$status" }, count: { $sum: 1 } } },
      { $group: { _id: "$_id.userId", rows: { $push: { status: "$_id.status", count: "$count" } } } },
    ]),
    Performance.aggregate([
      { $match: { employeeId: { $in: employeeIds }, status: { $in: ["SUBMITTED", "APPROVED"] } } },
      { $group: { _id: "$employeeId", count: { $sum: 1 }, averageRating: { $avg: "$rating" } } },
    ]),
  ]);

  const attendanceMap = new Map(attendance.map((row: any) => [row._id.toString(), row.rows.map((item: any) => ({ _id: item.status, count: item.count, late: item.late }))]));
  const taskMap = new Map(tasks.map((row: any) => [row._id.toString(), row.rows.map((item: any) => ({ _id: item.status, count: item.count }))]));
  const reviewMap = new Map(reviews.map((row: any) => [row._id.toString(), row]));

  return employees.map((employee: any) => {
    const id = employee._id.toString();
    const userId = employee.userId?._id?.toString();
    return makeSummary(employee, attendanceMap.get(id) || [], taskMap.get(userId) || [], reviewMap.get(id));
  });
}
