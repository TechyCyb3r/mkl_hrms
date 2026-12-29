import { NextRequest } from "next/server";

import {
  createTaskSchema,
  updateTaskSchema,
  updateTaskStatusSchema,
  requestTaskExtensionSchema,
  reviewTaskExtensionSchema,
} from "@/schemas/module.schemas";
import {
  createTaskService,
  getTasksService,
  getTaskService,
  updateTaskService,
  deleteTaskService,
  updateTaskStatusService,
  requestTaskExtensionService,
  reviewTaskExtensionService,
} from "@/services/task/task.service";

import { successResponse } from "@/utils/api-response";
import { AppError } from "@/errors/appError";
import { requireAuth, requireRole } from "@/lib/auth";
import { UserRole } from "@/constants/role";
import { companyScope, requestedCompanyScope } from "@/lib/company-scope";

export async function createTaskController(req: NextRequest) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);
  const scope = companyScope(user);

  const body = await req.json();
  const validation = createTaskSchema.safeParse(body);

  if (!validation.success) {
    throw new AppError("Validation failed.", 400);
  }

  const task = await createTaskService(
    validation.data,
    user._id.toString(),
    scope
  );

  return successResponse("Task created successfully.", task, 201);
}

export async function getTasksController(req: NextRequest) {
  const user = await requireAuth();
  const { searchParams } = new URL(req.url);
  const scope = requestedCompanyScope(user, searchParams.get("companyId"));

  let assignedTo = searchParams.get("assignedTo") || undefined;

  // Employee can only view their own tasks
  if (user.role === UserRole.EMPLOYEE) {
    assignedTo = user._id.toString();
  }

  const result = await getTasksService({
    page: Number(searchParams.get("page")) || undefined,
    limit: Number(searchParams.get("limit")) || undefined,
    assignedTo,
    status: searchParams.get("status") || undefined,
    priority: searchParams.get("priority") || undefined,
    companyId: scope,
  });

  return successResponse("Tasks fetched successfully.", result);
}

export async function getTaskController(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const user = await requireAuth();

  const { id } = await props.params;
  const task = await getTaskService(id, requestedCompanyScope(user, new URL(req.url).searchParams.get("companyId")));
  const assignedUserId = typeof task.assignedTo === "object" && task.assignedTo !== null && "_id" in task.assignedTo
    ? String(task.assignedTo._id)
    : String(task.assignedTo);
  if (user.role === UserRole.EMPLOYEE && assignedUserId !== user._id.toString()) throw new AppError("Task not found.", 404);

  return successResponse("Task fetched successfully.", task);
}

export async function updateTaskController(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);
  const scope = companyScope(user);

  const { id } = await props.params;
  const body = await req.json();
  const validation = updateTaskSchema.safeParse(body);

  if (!validation.success) {
    throw new AppError("Validation failed.", 400);
  }

  const task = await updateTaskService(
    id,
    validation.data,
    user._id.toString(),
    scope
  );

  return successResponse("Task updated successfully.", task);
}

export async function updateTaskStatusController(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const user = await requireAuth();
  const { id } = await props.params;
  const validation = updateTaskStatusSchema.safeParse(await req.json());
  if (!validation.success) throw new AppError("Select a valid task status.", 400);
  const isEmployee = user.role === UserRole.EMPLOYEE;
  if (isEmployee && !["TODO", "DONE"].includes(validation.data.status)) {
    throw new AppError("Employees can only mark a task pending or work done.", 403);
  }
  if (!isEmployee && ![UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR, UserRole.USER_EMPLOYEE].includes(user.role as UserRole)) throw new AppError("Forbidden", 403);
  const task = await updateTaskStatusService(id, validation.data.status, user._id.toString(), companyScope(user), isEmployee ? user._id.toString() : undefined);
  return successResponse("Task status updated.", task);
}

export async function requestTaskExtensionController(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const user = await requireRole([UserRole.EMPLOYEE]);
  const { id } = await props.params;
  const validation = requestTaskExtensionSchema.safeParse(await req.json());
  if (!validation.success) throw new AppError(validation.error.issues[0]?.message || "Invalid deadline extension request.", 400);
  const task = await requestTaskExtensionService(id, validation.data.requestedDueDate, validation.data.reason, user._id.toString(), companyScope(user));
  return successResponse("Deadline extension request sent to your admin.", task, 201);
}

export async function reviewTaskExtensionController(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);
  const { id } = await props.params;
  const validation = reviewTaskExtensionSchema.safeParse(await req.json());
  if (!validation.success) throw new AppError("Select a valid extension request decision.", 400);
  const task = await reviewTaskExtensionService(id, validation.data.requestId, validation.data.status, validation.data.reviewNote, user._id.toString(), companyScope(user));
  return successResponse(`Deadline extension ${validation.data.status.toLowerCase()}.`, task);
}

export async function deleteTaskController(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);

  const { id } = await props.params;
  const result = await deleteTaskService(id, companyScope(user));

  return successResponse("Task deleted successfully.", result);
}
