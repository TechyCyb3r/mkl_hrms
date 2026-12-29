import { NextRequest } from "next/server";

import {
  createPerformanceSchema,
  updatePerformanceSchema,
} from "@/schemas/module.schemas";
import {
  createPerformanceService,
  getPerformancesService,
  getPerformanceService,
  updatePerformanceService,
  deletePerformanceService,
} from "@/services/performance/performance.service";

import { successResponse } from "@/utils/api-response";
import { AppError } from "@/errors/appError";
import { requireAuth, requireRole } from "@/lib/auth";
import { UserRole } from "@/constants/role";
import { companyScope, requestedCompanyScope } from "@/lib/company-scope";
import Employee from "@/models/Employee";

export async function createPerformanceController(req: NextRequest) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);
  const body = await req.json();
  const validation = createPerformanceSchema.safeParse(body);
  if (!validation.success) throw new AppError("Validation failed.", 400);
  const perf = await createPerformanceService(validation.data, user._id.toString(), companyScope(user));
  return successResponse("Performance review created successfully.", perf, 201);
}

export async function getPerformancesController(req: NextRequest) {
  const user = await requireAuth();
  const { searchParams } = new URL(req.url);
  const scope = requestedCompanyScope(user, searchParams.get("companyId"));
  let employeeId = searchParams.get("employeeId") || undefined;
  if (user.role === UserRole.EMPLOYEE) {
    const employee = await Employee.findOne({ userId: user._id }).select("_id");
    if (!employee) throw new AppError("Employee profile not found.", 404);
    employeeId = employee._id.toString();
  }
  const result = await getPerformancesService({
    page: Number(searchParams.get("page")) || undefined,
    limit: Number(searchParams.get("limit")) || undefined,
    employeeId,
    status: searchParams.get("status") || undefined,
    companyId: scope,
    includeDraft: user.role !== UserRole.EMPLOYEE,
  });
  return successResponse("Performance reviews fetched successfully.", result);
}

export async function getPerformanceController(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const user = await requireAuth();
  const { id } = await props.params;
  const perf = await getPerformanceService(id, requestedCompanyScope(user, new URL(req.url).searchParams.get("companyId")));
  if (user.role === UserRole.EMPLOYEE) {
    const employee = await Employee.findOne({ userId: user._id }).select("_id");
    const recordEmployee = (perf.employeeId as unknown as { _id?: { toString(): string } })._id?.toString();
    if (!employee || recordEmployee !== employee._id.toString() || perf.status === "DRAFT") {
      throw new AppError("Performance review not found.", 404);
    }
  }
  return successResponse("Performance review fetched successfully.", perf);
}

export async function updatePerformanceController(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);
  const { id } = await props.params;
  const body = await req.json();
  const validation = updatePerformanceSchema.safeParse(body);
  if (!validation.success) throw new AppError("Validation failed.", 400);
  const perf = await updatePerformanceService(id, validation.data, user._id.toString(), companyScope(user));
  return successResponse("Performance review updated successfully.", perf);
}

export async function deletePerformanceController(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);
  const { id } = await props.params;
  const result = await deletePerformanceService(id, companyScope(user));
  return successResponse("Performance review deleted successfully.", result);
}
