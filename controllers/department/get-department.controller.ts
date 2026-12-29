import { NextRequest } from "next/server";

import { getDepartmentService } from "@/services/department/get-department.service";

import { successResponse } from "@/utils/api-response";
import { requireAuth } from "@/lib/auth";
import { companyScope } from "@/lib/company-scope";

interface Props {
  params: Promise<{
    id: string;
  }>;
}

export async function getDepartmentController(
  req: NextRequest,
  { params }: Props
) {
  const user = await requireAuth();
  const { id } = await params;

  const department =
    await getDepartmentService({
      id,
      companyId: companyScope(user),
    });

  return successResponse(
    "Department fetched successfully.",
    department
  );
}
