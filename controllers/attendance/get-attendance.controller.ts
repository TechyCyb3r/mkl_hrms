import { NextRequest } from "next/server";

import { getAttendanceService } from "@/services/attendance/get-attendance.service";
import Attendance from "@/models/Attendance";
import Employee from "@/models/Employee";
import { successResponse } from "@/utils/api-response";
import { requireAuth } from "@/lib/auth";
import { AppError } from "@/errors/appError";
import { UserRole } from "@/constants/role";
import { requestedCompanyScope } from "@/lib/company-scope";

export async function getAttendanceController(req: NextRequest) {
  const user = await requireAuth();
  const { searchParams } = new URL(req.url);
  const scopedCompanyId = requestedCompanyScope(user, searchParams.get("companyId"));

  const proofId = searchParams.get("proofId");
  if (proofId) {
    const isAdmin = [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.HR, UserRole.USER_EMPLOYEE, UserRole.MANAGER].includes(user.role as UserRole);
    if (!isAdmin && user.role !== UserRole.EMPLOYEE) throw new AppError("You are not allowed to view attendance photos.", 403);
    if (!/^[a-f\d]{24}$/i.test(proofId)) throw new AppError("Invalid attendance record.", 400);
    const attendance = await Attendance.findById(proofId).select("+checkInPhoto +checkOutPhoto").lean();
    if (!attendance) throw new AppError("Attendance record not found.", 404);
    if (user.role === UserRole.EMPLOYEE) {
      const employee = await Employee.findOne({ userId: user._id }).select("_id").lean();
      if (!employee || attendance.employeeId.toString() !== employee._id.toString()) throw new AppError("Attendance record not found.", 404);
    }
    if (scopedCompanyId && !(await Employee.exists({ _id: attendance.employeeId, companyId: scopedCompanyId }))) throw new AppError("Attendance record not found.", 404);
    return successResponse("Attendance photos fetched successfully.", { checkInPhoto: attendance.checkInPhoto || null, checkOutPhoto: attendance.checkOutPhoto || null });
  }

  let employeeId = searchParams.get("employeeId") || undefined;

  // Employee can only view their own attendance
  if (user.role === UserRole.EMPLOYEE) {
    const emp = await Employee.findOne({ userId: user._id }).select("_id");
    if (!emp) throw new AppError("Employee profile not found.", 404);
    employeeId = emp._id.toString();
  }

  const result = await getAttendanceService({
    page: Number(searchParams.get("page")) || undefined,
    limit: Number(searchParams.get("limit")) || undefined,
    employeeId,
    date: searchParams.get("date") || undefined,
    month: searchParams.get("month") || undefined,
    year: searchParams.get("year") || undefined,
    status: searchParams.get("status") || undefined,
    companyId: scopedCompanyId,
  });

  // Include today's record for dashboard
  let today = null;
  const todayEmployeeId = (await Employee.findOne({ userId: user._id }).select("_id").lean())?._id.toString();
  if (todayEmployeeId) {
    if (scopedCompanyId && !(await Employee.exists({ _id: todayEmployeeId, companyId: scopedCompanyId }))) {
      return successResponse("Attendance fetched successfully.", { ...result, today: null });
    }
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    today = await Attendance.findOne({ employeeId: todayEmployeeId, date: { $gte: start, $lte: end } }).lean();
  }

  return successResponse("Attendance fetched successfully.", { ...result, today });
}
