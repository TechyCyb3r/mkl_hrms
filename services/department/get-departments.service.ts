import Department from "@/models/Department";

interface GetDepartmentsServiceProps {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
  companyId?: string;
}

export async function getDepartmentsService({
  page = 1,
  limit = 10,
  search = "",
  isActive,
  companyId,
}: GetDepartmentsServiceProps) {
  const query: Record<string, unknown> = companyId
    ? { $or: [{ companyId }, { companyId: { $exists: false } }] }
    : {};

  if (search) {
    const searchQuery = [
      {
        name: {
          $regex: search,
          $options: "i",
        },
      },
      {
        code: {
          $regex: search,
          $options: "i",
        },
      },
    ];
    if (companyId) query.$and = [{ $or: [{ companyId }, { companyId: { $exists: false } }] }, { $or: searchQuery }];
    else query.$or = searchQuery;
  }

  if (typeof isActive === "boolean") {
    query.isActive = isActive;
  }

  const skip = (page - 1) * limit;

  const [departments, total] = await Promise.all([
    Department.find(query)
      .sort({
        createdAt: -1,
      })
      .skip(skip)
      .limit(limit),

    Department.countDocuments(query),
  ]);

  return {
    departments,

    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}
