import { z } from "zod";

export const createAdminSchema = z.object({
  firstName: z.string().trim().min(2, "First name is required."),
  lastName: z.string().trim().min(2, "Last name is required."),
  email: z.string().trim().email("Please enter a valid email address.").toLowerCase(),
  role: z.enum(["ADMIN", "HR", "MANAGER"]).default("ADMIN"),
  departmentId: z.string().optional(),
  designation: z.string().trim().min(2).max(100).optional(),
  joiningDate: z.string().optional(),
  salary: z.coerce.number().min(0).optional(),
});

export const updateAdminSchema = z.object({
  firstName: z.string().trim().min(2).optional(),
  lastName: z.string().trim().min(2).optional(),
  email: z.string().trim().email("Please enter a valid email address.").toLowerCase().optional(),
  role: z.enum(["ADMIN", "HR", "MANAGER"]).optional(),
  isActive: z.boolean().optional(),
});

export type CreateAdminInput = z.infer<typeof createAdminSchema>;
export type UpdateAdminInput = z.infer<typeof updateAdminSchema>;
