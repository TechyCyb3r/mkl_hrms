import { z } from "zod";

export const checkInSchema = z.object({
  employeeId: z.string().optional(),
});

export const checkOutSchema = z.object({
  employeeId: z.string().optional(),
});

export const getAttendanceSchema = z.object({
  employeeId: z.string().optional(),
  date: z.string().optional(),
  month: z.string().optional(),
  year: z.string().optional(),
  status: z.enum(["PRESENT", "ABSENT", "HALF_DAY", "LEAVE"]).optional(),
  page: z.coerce.number().optional(),
  limit: z.coerce.number().optional(),
});

export type CheckInInput = z.infer<typeof checkInSchema>;
export type CheckOutInput = z.infer<typeof checkOutSchema>;