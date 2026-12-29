import { NextRequest } from "next/server";
import { requireRole } from "@/lib/auth";
import { UserRole } from "@/constants/role";
import { requestedCompanyScope } from "@/lib/company-scope";
import { successResponse } from "@/utils/api-response";
import { getAuditLogsService } from "@/services/audit/audit.service";

export async function getAuditLogsController(req: NextRequest) {
  const user = await requireRole([UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR]);
  const { searchParams } = new URL(req.url);
  const companyId = requestedCompanyScope(user, searchParams.get("companyId"));
  const result = await getAuditLogsService({
    companyId,
    page: Number(searchParams.get("page")) || undefined,
    limit: Number(searchParams.get("limit")) || undefined,
    entityType: searchParams.get("entityType") || undefined,
    action: searchParams.get("action") || undefined,
  });
  return successResponse("Audit logs fetched successfully.", result);
}
