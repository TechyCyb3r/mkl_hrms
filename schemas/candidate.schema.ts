import { z } from "zod";

export const createCandidateSchema = z.object({
  recruitmentId: z.string().min(1),
  firstName: z.string().trim().min(2).max(50),
  lastName: z.string().trim().min(2).max(50),
  email: z.string().trim().email().toLowerCase(),
  phone: z.string().trim().optional(),
  resumeUrl: z.string().trim().url().optional().or(z.literal("")),
  source: z.string().trim().max(100).optional(),
  stage: z.enum(["APPLIED", "SCREENING", "INTERVIEW", "OFFER", "HIRED", "REJECTED"]).default("APPLIED"),
  notes: z.string().trim().max(3000).optional(),
  interviewAt: z.string().optional(),
});

export const updateCandidateSchema = createCandidateSchema.omit({ recruitmentId: true }).partial();
export type CreateCandidateInput = z.infer<typeof createCandidateSchema>;
export type UpdateCandidateInput = z.infer<typeof updateCandidateSchema>;
