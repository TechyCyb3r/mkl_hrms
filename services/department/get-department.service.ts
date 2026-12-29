import Department from "@/models/Department";

import { AppError } from "@/errors/appError";

interface GetDepartmentServiceProps {
  id: string;
  companyId?: string;
}

export async function getDepartmentService({
  id,
  companyId,
}: GetDepartmentServiceProps) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) query.$or = [{ companyId }, { companyId: { $exists: false } }];
  const department = await Department.findOne(query);

  if (!department) {
    throw new AppError(
      "Department not found.",
      404
    );
  }

  return department;
}
