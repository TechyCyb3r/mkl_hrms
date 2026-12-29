import Department from "@/models/Department";

import { AppError } from "@/errors/appError";

import { CreateDepartmentInput } from "@/schemas/department.schema";



interface CreateDepartmentServiceProps
    extends Omit<CreateDepartmentInput, "createdBy" | "updatedBy"> {
    createdBy: string;
    companyId?: string;
}

export async function createDepartmentService(
    data: CreateDepartmentServiceProps
) {
    const {
        name,
        code,
        companyId,
        description,
        isActive,
    } = data;

    const existingDepartment =
        await Department.findOne({
            ...(companyId ? { companyId } : {}),
            $or: [
                {
                    name: {
                        $regex: new RegExp(
                            `^${name}$`,
                            "i"
                        ),
                    },
                },
                {
                    code,
                },
            ],
        });

    if (existingDepartment) {
        throw new AppError(
            "Department already exists.",
            409
        );
    }

    const department = await Department.create({
        ...data,
        companyId,
        createdBy: data.createdBy,
        updatedBy: data.createdBy,
    });

    return department;
}
