import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import { getEmployeeController } from "@/controllers/employee/get-employee.controller";
import { updateEmployeeController } from "@/controllers/employee/update-employee.controller";
import { deleteEmployeeController } from "@/controllers/employee/delete-employee.controller";

interface Props {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, props: Props) {
  try {
    await connectDB();
    return await getEmployeeController(req, props);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(req: NextRequest, props: Props) {
  try {
    await connectDB();
    return await updateEmployeeController(req, props);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest, props: Props) {
  try {
    await connectDB();
    return await deleteEmployeeController(req, props);
  } catch (error) {
    return handleApiError(error);
  }
}