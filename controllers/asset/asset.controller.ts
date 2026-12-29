import { NextRequest } from "next/server";

import {
  createAssetSchema,
  updateAssetSchema,
} from "@/schemas/module.schemas";
import {
  createAssetService,
  getAssetsService,
  getAssetService,
  updateAssetService,
  deleteAssetService,
} from "@/services/asset/asset.service";

import { successResponse } from "@/utils/api-response";
import { AppError } from "@/errors/appError";
import { requireAuth, requireRole } from "@/lib/auth";
import { UserRole } from "@/constants/role";
import Employee from "@/models/Employee";
import { companyScope, requestedCompanyScope } from "@/lib/company-scope";

export async function createAssetController(req: NextRequest) {
  const user = await requireRole([
    UserRole.SUPER_ADMIN,
    UserRole.ADMIN,
    UserRole.HR,
  ]);

  const body = await req.json();
  const scope = companyScope(user);
  const validation = createAssetSchema.safeParse(body);
  if (!validation.success) {
    throw new AppError("Validation failed.", 400);
  }

  const asset = await createAssetService(
    validation.data,
    user._id.toString(),
    scope
  );

  return successResponse("Asset created successfully.", asset, 201);
}

export async function getAssetsController(req: NextRequest) {
  const user = await requireAuth();
  const { searchParams } = new URL(req.url);
  const scope = requestedCompanyScope(user, searchParams.get("companyId"));

  let employeeId = searchParams.get("employeeId") || undefined;

  // Employee can only view their own assets
  if (user.role === UserRole.EMPLOYEE) {
    const emp = await Employee.findOne({ userId: user._id }).select("_id");
    if (!emp) throw new AppError("Employee profile not found.", 404);
    employeeId = emp._id.toString();
  }

  const result = await getAssetsService({
    page: Number(searchParams.get("page")) || undefined,
    limit: Number(searchParams.get("limit")) || undefined,
    search: searchParams.get("search") || undefined,
    status: searchParams.get("status") || undefined,
    condition: searchParams.get("condition") || undefined,
    employeeId,
    companyId: scope,
  });

  return successResponse("Assets fetched successfully.", result);
}

export async function getAssetController(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const user = await requireAuth();
  const { id } = await props.params;
  const asset = await getAssetService(id, requestedCompanyScope(user, new URL(req.url).searchParams.get("companyId")));

  // Employee can only view their own assigned assets
  if (user.role === UserRole.EMPLOYEE) {
    const emp = await Employee.findOne({ userId: user._id }).select("_id");
    if (!emp || !asset.assignedTo || asset.assignedTo.toString() !== emp._id.toString()) {
      throw new AppError("Forbidden", 403);
    }
  }

  return successResponse("Asset fetched successfully.", asset);
}

export async function updateAssetController(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const user = await requireRole([
    UserRole.SUPER_ADMIN,
    UserRole.ADMIN,
    UserRole.HR,
  ]);

  const { id } = await props.params;
  const body = await req.json();
  const scope = companyScope(user);
  const validation = updateAssetSchema.safeParse(body);
  if (!validation.success) {
    throw new AppError("Validation failed.", 400);
  }

  const asset = await updateAssetService(
    id,
    validation.data,
    user._id.toString(),
    scope
  );

  return successResponse("Asset updated successfully.", asset);
}

export async function deleteAssetController(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const user = await requireRole([
    UserRole.SUPER_ADMIN,
    UserRole.ADMIN,
    UserRole.HR,
  ]);

  const { id } = await props.params;
  const result = await deleteAssetService(id, companyScope(user));

  return successResponse("Asset deleted successfully.", result);
}
