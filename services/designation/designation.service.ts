import Designation from "@/models/Designation";
import Department from "@/models/Department";

import { AppError } from "@/errors/appError";

import { CreateDesignationInput, UpdateDesignationInput } from "@/schemas/designation.schema";

interface CreateDesignationServiceProps extends CreateDesignationInput {
  createdBy: string;
}

export async function getDesignationsService({
  page = 1,
  limit = 10,
  search = "",
  departmentId,
  isActive,
}: {
  page?: number;
  limit?: number;
  search?: string;
  departmentId?: string;
  isActive?: boolean;
}) {
  const query: Record<string, unknown> = {};

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: "i" } },
      { code: { $regex: search, $options: "i" } },
    ];
  }

  if (departmentId) {
    query.departmentId = departmentId;
  }

  if (typeof isActive === "boolean") {
    query.isActive = isActive;
  }

  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Designation.find(query)
      .populate("departmentId", "name code")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Designation.countDocuments(query),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getDesignationService(id: string) {
  const designation = await Designation.findById(id)
    .populate("departmentId", "name code")
    .lean();

  if (!designation) {
    throw new AppError("Designation not found.", 404);
  }

  return designation;
}

export async function createDesignationService(data: CreateDesignationServiceProps) {
  const { name, code, departmentId, description, isActive, createdBy } = data;

  const department = await Department.findById(departmentId);
  if (!department) {
    throw new AppError("Department not found.", 404);
  }

  const existing = await Designation.findOne({
    $or: [
      { name: { $regex: new RegExp(`^${name}$`, "i") } },
      { code },
    ],
  });

  if (existing) {
    throw new AppError("Designation already exists.", 409);
  }

  const designation = await Designation.create({
    name,
    code,
    departmentId,
    description,
    isActive: isActive ?? true,
    createdBy,
    updatedBy: createdBy,
  });

  return designation;
}

export async function updateDesignationService(
  id: string,
  data: UpdateDesignationInput,
  updatedBy?: string
) {
  const designation = await Designation.findByIdAndUpdate(
    id,
    { $set: { ...data, ...(updatedBy ? { updatedBy } : {}) } },
    { new: true, runValidators: true }
  ).populate("departmentId", "name code");

  if (!designation) {
    throw new AppError("Designation not found.", 404);
  }

  return designation;
}

export async function deleteDesignationService(id: string) {
  const designation = await Designation.findByIdAndUpdate(
    id,
    { $set: { isActive: false } },
    { new: true }
  );

  if (!designation) {
    throw new AppError("Designation not found.", 404);
  }

  return designation;
}