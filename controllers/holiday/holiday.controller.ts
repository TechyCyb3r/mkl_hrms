import { NextRequest } from "next/server";

import {
  createHolidaySchema,
  updateHolidaySchema,
} from "@/schemas/module.schemas";
import {
  createHolidayService,
  getHolidaysService,
  getHolidayService,
  updateHolidayService,
  deleteHolidayService,
} from "@/services/holiday/holiday.service";

import { successResponse } from "@/utils/api-response";
import { AppError } from "@/errors/appError";
import { requireAuth, requireRole } from "@/lib/auth";
import { UserRole } from "@/constants/role";
import { companyScope, requestedCompanyScope } from "@/lib/company-scope";

export async function createHolidayController(req: NextRequest) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);
  const scope = companyScope(user);

  const body = await req.json();
  const validation = createHolidaySchema.safeParse(body);

  if (!validation.success) {
    throw new AppError("Validation failed.", 400);
  }

  const holiday = await createHolidayService(
    validation.data,
    user._id.toString(),
    scope,
  );

  return successResponse("Holiday created successfully.", holiday, 201);
}

export async function getHolidaysController(req: NextRequest) {
  const user = await requireAuth();

  const { searchParams } = new URL(req.url);
  const scope = requestedCompanyScope(user, searchParams.get("companyId"));

  const result = await getHolidaysService({
    page: Number(searchParams.get("page")) || undefined,
    limit: Number(searchParams.get("limit")) || undefined,
    search: searchParams.get("search") || undefined,
    year: Number(searchParams.get("year")) || undefined,
    companyId: scope,
  });

  return successResponse("Holidays fetched successfully.", result);
}

export async function getHolidayController(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const user = await requireAuth();

  const { id } = await props.params;
  const holiday = await getHolidayService(id, companyScope(user));

  return successResponse("Holiday fetched successfully.", holiday);
}

export async function updateHolidayController(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);
  const scope = companyScope(user);

  const { id } = await props.params;
  const body = await req.json();
  const validation = updateHolidaySchema.safeParse(body);

  if (!validation.success) {
    throw new AppError("Validation failed.", 400);
  }

  const holiday = await updateHolidayService(
    id,
    validation.data,
    user._id.toString(),
    scope,
  );

  return successResponse("Holiday updated successfully.", holiday);
}

export async function deleteHolidayController(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);

  const { id } = await props.params;
  const result = await deleteHolidayService(id, companyScope(user));

  return successResponse("Holiday deleted successfully.", result);
}
