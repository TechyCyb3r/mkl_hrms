import AuditLog from "@/models/AuditLog";
import { getPagination, getPaginationMeta } from "@/utils/pagination";

export async function writeAuditLog(input: {
  companyId?: string;
  actorId?: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
}) {
  try {
    await AuditLog.create(input);
  } catch (error) {
    console.error("Failed to write audit log:", error);
  }
}

export async function getAuditLogsService(options: { companyId?: string; page?: number; limit?: number; entityType?: string; action?: string }) {
  const { companyId, page, limit, entityType, action } = options;
  const { skip, limit: pageLimit, page: pageValue } = getPagination({ page, limit });
  const query: Record<string, unknown> = companyId ? { companyId } : {};
  if (entityType) query.entityType = entityType;
  if (action) query.action = action;
  const [items, total] = await Promise.all([
    AuditLog.find(query).populate("actorId", "firstName lastName email role").sort({ createdAt: -1 }).skip(skip).limit(pageLimit).lean(),
    AuditLog.countDocuments(query),
  ]);
  return { items, pagination: getPaginationMeta(total, pageValue, pageLimit) };
}
