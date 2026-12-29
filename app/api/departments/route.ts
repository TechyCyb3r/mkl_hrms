import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import { getDepartmentsController } from "@/controllers/department/get-departments.controller";
import { createDepartmentController } from "@/controllers/department/create-department.controller";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    return await getDepartmentsController(req);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    return await createDepartmentController(req);
  } catch (error) {
    return handleApiError(error);
  }
}