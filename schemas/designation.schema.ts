import { z } from "zod";

export const createDesignationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Designation name must be at least 2 characters.")
    .max(100, "Designation name cannot exceed 100 characters."),

  code: z
    .string()
    .trim()
    .min(2, "Designation code must be at least 2 characters.")
    .max(10, "Designation code cannot exceed 10 characters.")
    .transform((value) => value.toUpperCase()),

  departmentId: z.string().min(1, "Department is required."),

  description: z
    .string()
    .trim()
    .max(500, "Description cannot exceed 500 characters.")
    .optional(),

  isActive: z.boolean().optional(),
});

export const updateDesignationSchema =
  createDesignationSchema.partial();

export type CreateDesignationInput =
  z.infer<typeof createDesignationSchema>;

export type UpdateDesignationInput =
  z.infer<typeof updateDesignationSchema>;