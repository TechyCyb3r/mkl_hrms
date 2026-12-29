import { z } from "zod";
import { UserRole } from "@/constants/role";

export const createEmployeeSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(2, "First name must be at least 2 characters.")
    .max(50, "First name cannot exceed 50 characters."),

  lastName: z
    .string()
    .trim()
    .min(2, "Last name must be at least 2 characters.")
    .max(50, "Last name cannot exceed 50 characters."),

  email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .toLowerCase(),

  role: z.enum([UserRole.EMPLOYEE, UserRole.USER_EMPLOYEE]).default(UserRole.EMPLOYEE),

  departmentId: z.string().min(1, "Department is required."),
  managerId: z.string().optional(),


  designation: z
    .string()
    .trim()
    .min(2, "Designation must be at least 2 characters.")
    .max(100, "Designation cannot exceed 100 characters."),

  employmentType: z.enum(["FULL_TIME", "PART_TIME", "CONTRACT", "INTERNSHIP"]).default("FULL_TIME"),
  employmentStage: z.enum(["ONBOARDING", "PROBATION", "CONFIRMED", "NOTICE_PERIOD", "EXITED"]).default("ONBOARDING"),
  probationEndDate: z.string().optional(),

  joiningDate: z.string().min(1, "Joining date is required."),

  salary: z.coerce.number().min(0, "Salary must be a positive number."),

  monthlyBonus: z.coerce.number().min(0).default(0),
  attendanceBonus: z.coerce.number().min(0).default(0),

  phone: z.string().trim().optional(),

  address: z.string().trim().optional(),

  emergencyContact: z.string().trim().optional(),

  dateOfBirth: z.string().optional(),

  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),

  status: z
    .enum(["ACTIVE", "INACTIVE", "ON_LEAVE", "TERMINATED"])
    .default("ACTIVE"),
});

export const updateEmployeeSchema = createEmployeeSchema.partial();

export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
