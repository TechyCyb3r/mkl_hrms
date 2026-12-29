import { NextRequest } from "next/server";
import {
  createAssetSchema,
  createDocumentSchema,
  createPerformanceSchema,
  createRecruitmentSchema,
  updateAssetSchema,
  updatePerformanceSchema,
  updateRecruitmentSchema,
} from "@/schemas/module.schemas";
import {
  createModuleItem,
  deleteModuleItem,
  getModuleItem,
  getReportsService,
  listModuleItems,
  updateModuleItem,
} from "@/services/module.service";
import { AppError } from "@/errors/appError";
import { requireAuth, requireRole } from "@/lib/auth";
import { successResponse } from "@/utils/api-response";
import { companyScope } from "@/lib/company-scope";
import { UserRole } from "@/constants/role";

const createSchemas = {
  assets: createAssetSchema,
  documents: createDocumentSchema,
  performance: createPerformanceSchema,
  recruitment: createRecruitmentSchema,
};

const updateSchemas = {
  assets: updateAssetSchema,
  performance: updatePerformanceSchema,
  recruitment: updateRecruitmentSchema,
};

type ModuleName = keyof typeof createSchemas;
type UpdatableModuleName = keyof typeof updateSchemas;

function validationMessage(error: { issues: { message: string }[] }) {
  return error.issues[0]?.message || "Validation failed.";
}

export async function listModuleController(req: NextRequest, module: ModuleName) {
  await requireAuth();
  const { searchParams } = new URL(req.url);

  const result = await listModuleItems(module, {
    page: Number(searchParams.get("page")) || undefined,
    limit: Number(searchParams.get("limit")) || undefined,
    status: searchParams.get("status") || undefined,
    type: searchParams.get("type") || undefined,
  });

  return successResponse("Records fetched successfully.", result);
}

export async function createModuleController(req: NextRequest, module: ModuleName) {
  const user = await requireAuth();
  const body = await req.json();
  const validation = createSchemas[module].safeParse(body);

  if (!validation.success) {
    throw new AppError(validationMessage(validation.error), 400);
  }

  const item = await createModuleItem(module, validation.data, user._id.toString());
  return successResponse("Record created successfully.", item, 201);
}

export async function getModuleController(
  module: ModuleName,
  props: { params: Promise<{ id: string }> }
) {
  await requireAuth();
  const { id } = await props.params;
  const item = await getModuleItem(module, id);

  return successResponse("Record fetched successfully.", item);
}

export async function updateModuleController(
  req: NextRequest,
  module: UpdatableModuleName,
  props: { params: Promise<{ id: string }> }
) {
  const user = await requireAuth();
  const { id } = await props.params;
  const body = await req.json();
  const validation = updateSchemas[module].safeParse(body);

  if (!validation.success) {
    throw new AppError(validationMessage(validation.error), 400);
  }

  const item = await updateModuleItem(module, id, validation.data, user._id.toString());
  return successResponse("Record updated successfully.", item);
}

export async function deleteModuleController(
  module: UpdatableModuleName,
  props: { params: Promise<{ id: string }> }
) {
  await requireAuth();
  const { id } = await props.params;
  const result = await deleteModuleItem(module, id);

  return successResponse("Record deleted successfully.", result);
}

export async function getReportsController(req: NextRequest) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);
  const { searchParams } = new URL(req.url);
  const scope = companyScope(user) || searchParams.get("companyId") || undefined;
  const month = Number(searchParams.get("month")) || new Date().getMonth() + 1;
  const year = Number(searchParams.get("year")) || new Date().getFullYear();
  if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(year) || year < 2000 || year > 9999) {
    throw new AppError("A valid report month and year are required.", 400);
  }
  const result = await getReportsService({ companyId: scope, employeeId: searchParams.get("employeeId") || undefined, month, year, generatedBy: user._id.toString() });

  return successResponse("Reports fetched successfully.", result);
}

export async function refreshReportsController(req: NextRequest) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);
  const body = await req.json();
  const month = Number(body.month);
  const year = Number(body.year);
  if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(year) || year < 2000 || year > 9999) {
    throw new AppError("A valid report month and year are required.", 400);
  }
  const scope = companyScope(user) || body.companyId || undefined;
  const result = await getReportsService({ companyId: scope, month, year, generatedBy: user._id.toString(), refresh: true });
  return successResponse("Monthly report snapshot regenerated successfully.", result);
}
