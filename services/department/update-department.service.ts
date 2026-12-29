import Department from "@/models/Department";

import { AppError } from "@/errors/appError";

import { UpdateDepartmentInput } from "@/schemas/department.schema";

interface UpdateDepartmentServiceProps {
  id: string;
  data: UpdateDepartmentInput;
  companyId?: string;
}

export async function updateDepartmentService({
  id,
  data,
  companyId,
}: UpdateDepartmentServiceProps) {
  const query: Record<string, unknown> = { _id: id };
  if (companyId) query.companyId = companyId;
  const department = await Department.findOne(query);

  if (!department) {
    throw new AppError(
      "Department not found.",
      404
    );
  }

  if (data.name) {
    const existingDepartment =
      await Department.findOne({
        _id: { $ne: id },
        ...(companyId ? { companyId } : {}),
        name: {
          $regex: new RegExp(
            `^${data.name}$`,
            "i"
          ),
        },
      });

    if (existingDepartment) {
      throw new AppError(
        "Department name already exists.",
        409
      );
    }

    department.name = data.name;
  }

  if (data.code) {
    const existingDepartment =
      await Department.findOne({
        _id: { $ne: id },
        ...(companyId ? { companyId } : {}),
        code: data.code,
      });

    if (existingDepartment) {
      throw new AppError(
        "Department code already exists.",
        409
      );
    }

    department.code = data.code;
  }

  if (data.description !== undefined) {
    department.description =
      data.description;
  }

  if (typeof data.isActive === "boolean") {
    department.isActive = data.isActive;
  }

  await department.save();

  return department;
}
