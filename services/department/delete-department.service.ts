import Department from "@/models/Department";

import { AppError } from "@/errors/appError";

export async function deleteDepartmentService(
  id: string,
  companyId?: string,
) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) query.companyId = companyId;
  const department = await Department.findOne(query);

  if (!department) {
    throw new AppError(
      "Department not found.",
      404
    );
  }

  if (!department.isActive) {
    throw new AppError(
      "Department is already inactive.",
      400
    );
  }

  department.isActive = false;

  await department.save();

  return department;
}
