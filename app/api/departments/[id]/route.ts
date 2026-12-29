import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import { getDepartmentController } from "@/controllers/department/get-department.controller";
import { updateDepartmentController } from "@/controllers/department/update-department.controller";
import { deleteDepartmentController } from "@/controllers/department/delete-department.controller";

interface Props {
  params: Promise<{
    id: string;
  }>;
}

export async function GET(
  req: NextRequest,
  props: Props
) {
  try {
    await connectDB();

    return await getDepartmentController(
      req,
      props
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  req: NextRequest,
  props: Props
) {
  try {
    await connectDB();

    return await updateDepartmentController(
      req,
      props
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  req: NextRequest,
  props: Props
) {
  try {
    await connectDB();

    return await deleteDepartmentController(
      req,
      props
    );
  } catch (error) {
    return handleApiError(error);
  }
}