import { NextRequest } from "next/server";

import { getDepartmentsService } from "@/services/department/get-departments.service";

import { successResponse } from "@/utils/api-response";
import { requireAuth } from "@/lib/auth";
import { requestedCompanyScope } from "@/lib/company-scope";

export async function getDepartmentsController(
  req: NextRequest
) {
  const user = await requireAuth();
  const { searchParams } = new URL(req.url);
  const companyId = requestedCompanyScope(user, searchParams.get("companyId"));

  const page = Number(searchParams.get("page")) || 1;
  const limit = Number(searchParams.get("limit")) || 10;

  const search =
    searchParams.get("search") || "";

  const isActiveParam =
    searchParams.get("isActive");

  const isActive =
    isActiveParam === null
      ? undefined
      : isActiveParam === "true";

  const result =
    await getDepartmentsService({
      page,
      limit,
      search,
      isActive,
      companyId,
    });

  return successResponse(
    "Departments fetched successfully.",
    result
  );
}
