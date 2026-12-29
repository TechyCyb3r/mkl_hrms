import Payroll from "@/models/Payroll";
import { AppError } from "@/errors/appError";

export async function getPayrollService(id: string) {
  const payroll = await Payroll.findById(id)
    .populate({
      path: "employeeId",
      populate: {
        path: "userId",
        select: "firstName lastName email profileImage",
      },
    })
    .populate("generatedBy", "firstName lastName")
    .lean();

  if (!payroll) {
    throw new AppError("Payroll not found.", 404);
  }

  return payroll;
}