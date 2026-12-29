import { NextRequest } from "next/server";

import { createDocumentSchema } from "@/schemas/module.schemas";
import {
  createDocumentService,
  getDocumentsService,
  getDocumentService,
  updateDocumentService,
  deleteDocumentService,
} from "@/services/document/document.service";

import { successResponse } from "@/utils/api-response";
import { AppError } from "@/errors/appError";
import { requireAuth, requireRole } from "@/lib/auth";
import { UserRole } from "@/constants/role";
import { companyScope, requestedCompanyScope } from "@/lib/company-scope";
import Employee from "@/models/Employee";

export async function createDocumentController(req: NextRequest) {
  const user = await requireAuth();
  const body = await req.json();
  const validation = createDocumentSchema.safeParse(body);
  if (!validation.success) throw new AppError("Validation failed.", 400);
  const doc = await createDocumentService(validation.data, user._id.toString(), user.role, companyScope(user));
  return successResponse("Document created successfully.", doc, 201);
}

export async function getDocumentsController(req: NextRequest) {
  const user = await requireAuth();
  const { searchParams } = new URL(req.url);
  const scope = requestedCompanyScope(user, searchParams.get("companyId"));
  const result = await getDocumentsService({
    page: Number(searchParams.get("page")) || undefined,
    limit: Number(searchParams.get("limit")) || undefined,
    search: searchParams.get("search") || undefined,
    type: searchParams.get("type") || undefined,
    employeeId: searchParams.get("employeeId") || undefined,
    userId: user._id.toString(),
    role: user.role,
    companyId: scope,
  });
  return successResponse("Documents fetched successfully.", result);
}

export async function getDocumentController(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const user = await requireAuth();
  const { id } = await props.params;
  const doc = await getDocumentService(id, requestedCompanyScope(user, new URL(req.url).searchParams.get("companyId")));
  if (user.role === UserRole.EMPLOYEE) {
    const employee = await Employee.findOne({ userId: user._id }).select("_id");
    const documentEmployeeId = (doc.employeeId as unknown as { _id?: { toString(): string } })._id?.toString();
    if (!employee || documentEmployeeId !== employee._id.toString()) throw new AppError("Document not found.", 404);
  }
  return successResponse("Document fetched successfully.", doc);
}

export async function updateDocumentController(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);
  const { id } = await props.params;
  const body = await req.json();
  const validation = createDocumentSchema.partial().safeParse(body);
  if (!validation.success) throw new AppError("Validation failed.", 400);
  const doc = await updateDocumentService(id, validation.data, user._id.toString(), companyScope(user));
  return successResponse("Document updated successfully.", doc);
}

export async function deleteDocumentController(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);
  const { id } = await props.params;
  const result = await deleteDocumentService(id, companyScope(user));
  return successResponse("Document deleted successfully.", result);
}
