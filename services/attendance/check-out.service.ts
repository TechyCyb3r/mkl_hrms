import Attendance from "@/models/Attendance";
import Employee from "@/models/Employee";
import { AppError } from "@/errors/appError";
import { WORK_HOURS } from "@/constants/app";
import WorkplacePolicy from "@/models/WorkplacePolicy";
import { writeAuditLog } from "@/services/audit/audit.service";
import { reverseGeocode } from "@/services/attendance/reverse-geocode.service";

type AttendanceProof = { latitude: number; longitude: number; accuracy: number; photo: string };

function validateProof(proof: AttendanceProof) {
  if (!proof || !Number.isFinite(proof.latitude) || !Number.isFinite(proof.longitude) || !Number.isFinite(proof.accuracy) || proof.latitude < -90 || proof.latitude > 90 || proof.longitude < -180 || proof.longitude > 180 || proof.accuracy <= 0) throw new AppError("A valid GPS location is required.", 400);
  if (typeof proof.photo !== "string" || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/i.test(proof.photo) || Buffer.byteLength(proof.photo, "utf8") > 5 * 1024) throw new AppError("Attendance photo must be a valid JPEG no larger than 5 KB. Please retake it.", 400);
}

export async function checkOutService(employeeId: string | undefined, userId: string, proof: AttendanceProof) {
  validateProof(proof);
  const place = await reverseGeocode(proof.latitude, proof.longitude);
  const location = { latitude: proof.latitude, longitude: proof.longitude, accuracy: proof.accuracy, ...place };
  const employee = await Employee.findOne({ userId });
  if (!employee) {
    throw new AppError("Employee record not found.", 404);
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const attendance = await Attendance.findOne({
    employeeId: employee._id,
    date: today,
  });

  if (!attendance?.checkIn) {
    throw new AppError("Please check in first.", 400);
  }

  if (attendance.checkOut) {
    throw new AppError("Already checked out today.", 400);
  }

  const now = new Date();
  const policy = await WorkplacePolicy.findOne({}).lean();
  attendance.checkOut = now;
  attendance.checkOutLocation = location;
  attendance.checkOutPhoto = proof.photo;

  const workingMs = now.getTime() - attendance.checkIn.getTime();
  attendance.workingHours = workingMs / (1000 * 60 * 60);
  attendance.status = attendance.workingHours < (policy?.halfDayHours ?? WORK_HOURS.MIN_HALF_DAY_HOURS) ? "HALF_DAY" : "PRESENT";

  const [endHour, endMinute] = (policy?.checkOutTime || WORK_HOURS.END).split(":").map(Number);
  const endTime = new Date(today);
  endTime.setHours(endHour, endMinute, 0, 0);

  attendance.isEarlyExit =
    now.getTime() <
    endTime.getTime() - WORK_HOURS.EARLY_EXIT_THRESHOLD_MINUTES * 60 * 1000;

  attendance.updatedBy = userId;
  await attendance.save();
  await writeAuditLog({ companyId: employee.companyId?.toString(), actorId: userId, action: "CHECK_OUT", entityType: "ATTENDANCE", entityId: attendance._id.toString(), summary: "Employee checked out.", after: { checkOut: now.toISOString(), workingHours: attendance.workingHours, status: attendance.status } });

  return attendance;
}
