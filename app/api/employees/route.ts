import { NextRequest } from "next/server";

import { connectDB } from "@/lib/mongodb";
import { handleApiError } from "@/lib/error-handler";

import { getEmployeesController } from "@/controllers/employee/get-employees.controller";
import { createEmployeeController } from "@/controllers/employee/create-employee.controller";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    return await getEmployeesController(req);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    return await createEmployeeController(req);
  } catch (error) {
    return handleApiError(error);
  }
}