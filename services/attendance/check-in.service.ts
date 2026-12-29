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

export async function checkInService(employeeId: string | undefined, userId: string, proof: AttendanceProof) {
  validateProof(proof);
  const place = await reverseGeocode(proof.latitude, proof.longitude);
  const location = { latitude: proof.latitude, longitude: proof.longitude, accuracy: proof.accuracy, ...place };
  const employee = await Employee.findOne({ userId });
  if (!employee) {
    throw new AppError("Employee record not found.", 404);
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const existing = await Attendance.findOne({
    employeeId: employee._id,
    date: today,
  });

  if (existing?.checkIn) {
    throw new AppError("Already checked in today.", 400);
  }

  const now = new Date();
  const policy = await WorkplacePolicy.findOne({}).lean();
  const [startHour, startMinute] = (policy?.checkInTime || WORK_HOURS.START).split(":").map(Number);
  const startTime = new Date(today);
  startTime.setHours(startHour, startMinute, 0, 0);

  const isLate =
    now.getTime() - startTime.getTime() >
    (policy?.lateGraceMinutes ?? WORK_HOURS.LATE_THRESHOLD_MINUTES) * 60 * 1000;

  if (existing) {
    existing.checkIn = now;
    existing.checkInLocation = location;
    existing.checkInPhoto = proof.photo;
    existing.isLate = isLate;
    existing.status = "PRESENT";
    existing.updatedBy = userId;
    await existing.save();
    await writeAuditLog({ companyId: employee.companyId?.toString(), actorId: userId, action: "CHECK_IN", entityType: "ATTENDANCE", entityId: existing._id.toString(), summary: "Employee checked in.", after: { checkIn: now.toISOString(), isLate } });
    return existing;
  }

  const attendance = await Attendance.create({
    employeeId: employee._id,
    date: today,
    checkIn: now,
    checkInLocation: location,
    checkInPhoto: proof.photo,
    isLate,
    isEarlyExit: false,
    status: "PRESENT",
    createdBy: userId,
    updatedBy: userId,
  });
  await writeAuditLog({ companyId: employee.companyId?.toString(), actorId: userId, action: "CHECK_IN", entityType: "ATTENDANCE", entityId: attendance._id.toString(), summary: "Employee checked in.", after: { checkIn: now.toISOString(), isLate } });

  return attendance;
}
