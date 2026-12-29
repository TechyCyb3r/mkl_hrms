import { z } from "zod";

export const createDepartmentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Department name must be at least 2 characters.")
    .max(100, "Department name cannot exceed 100 characters."),

  code: z
    .string()
    .trim()
    .min(2, "Department code must be at least 2 characters.")
    .max(10, "Department code cannot exceed 10 characters.")
    .transform((value) => value.toUpperCase()),

  description: z
    .string()
    .trim()
    .max(500, "Description cannot exceed 500 characters.")
    .optional(),

  isActive: z.boolean().optional(),
});

export const updateDepartmentSchema =
  createDepartmentSchema.partial();

export type CreateDepartmentInput =
  z.infer<typeof createDepartmentSchema>;

export type UpdateDepartmentInput =
  z.infer<typeof updateDepartmentSchema>;