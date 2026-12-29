import { z } from "zod";

// ============================================================
// Leave Schemas
// ============================================================
export const applyLeaveSchema = z.object({
  leaveType: z.enum(["CASUAL", "SICK", "EARNED", "MATERNITY", "PATERNITY", "UNPAID"]),
  fromDate: z.string().min(1, "From date is required."),
  toDate: z.string().min(1, "To date is required."),
  reason: z.string().trim().min(5, "Reason must be at least 5 characters."),
});

export const updateLeaveStatusSchema = z
  .object({
    status: z.enum(["GRANTED", "UNGRANTED", "GRANTED_AFTER_DAYS", "CANCELLED"]),
    grantedDays: z.coerce.number().min(0).optional(),
  })
  .superRefine((data, ctx) => {
    // grantedDays is required when status is GRANTED_AFTER_DAYS
    if (data.status === "GRANTED_AFTER_DAYS") {
      if (data.grantedDays === undefined || data.grantedDays === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["grantedDays"],
          message: "Granted days is required when granting leave after specific days.",
        });
      }
    }
  });

export type ApplyLeaveInput = z.infer<typeof applyLeaveSchema>;
export type UpdateLeaveStatusInput = z.infer<typeof updateLeaveStatusSchema>;

// ============================================================
// Payroll Schemas
// ============================================================
export const generatePayrollSchema = z.object({
  employeeId: z.string().min(1, "Employee is required."),
  month: z.string().min(1, "Month is required."),
  year: z.coerce.number().min(2000, "Invalid year."),
  basicSalary: z.coerce.number().int().min(0),
  allowances: z.object({
    houseRent: z.coerce.number().int().min(0).default(0),
    medical: z.coerce.number().int().min(0).default(0),
    travel: z.coerce.number().int().min(0).default(0),
    special: z.coerce.number().int().min(0).default(0),
  }),
  deductions: z.object({
    tax: z.coerce.number().int().min(0).default(0),
    providentFund: z.coerce.number().int().min(0).default(0),
    insurance: z.coerce.number().int().min(0).default(0),
    other: z.coerce.number().int().min(0).default(0),
  }),
});

export const updatePayrollStatusSchema = z.object({
  status: z.enum(["GENERATED", "PAID"]),
});

export const runPayrollSchema = z.object({
  month: z.enum(["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"]),
  year: z.coerce.number().int().min(2000).max(2200),
  employeeId: z.string().optional(),
  basicSalary: z.coerce.number().int().min(0).optional(),
  additionalEarnings: z.array(z.object({ label: z.string().trim().min(1).max(80), amount: z.coerce.number().int().min(0) })).max(10).default([]),
  additionalDeductions: z.array(z.object({ label: z.string().trim().min(1).max(80), amount: z.coerce.number().int().positive() })).max(10).default([]),
});

export type RunPayrollInput = z.infer<typeof runPayrollSchema>;

export const addPayrollEarningSchema = z.object({
  label: z.string().trim().min(1).max(80),
  amount: z.coerce.number().int().positive(),
  kind: z.enum(["EARNING", "DEDUCTION"]).default("EARNING"),
});

export type GeneratePayrollInput = z.infer<typeof generatePayrollSchema>;
export type UpdatePayrollStatusInput = z.infer<typeof updatePayrollStatusSchema>;

// ============================================================
// Holiday Schemas
// ============================================================
export const createHolidaySchema = z.object({
  name: z.string().trim().min(2, "Holiday name must be at least 2 characters."),
  date: z.string().min(1, "Date is required."),
  type: z.enum(["PUBLIC", "GOVERNMENT", "NATIONAL", "INTERNATIONAL", "OPTIONAL", "CUSTOM"]).default("PUBLIC"),
  description: z.string().trim().optional(),
  isActive: z.boolean().default(true),
});

export const updateHolidaySchema = createHolidaySchema.partial();

export type CreateHolidayInput = z.infer<typeof createHolidaySchema>;
export type UpdateHolidayInput = z.infer<typeof updateHolidaySchema>;

// ============================================================
// Announcement Schemas
// ============================================================
export const notificationTargetSchema = z.object({
  targetType: z.enum(["EMPLOYEE", "ALL_EMPLOYEES", "ALL_ADMINS"]),
  targetUserId: z.string().optional(),
});

export const createNotificationSchema = notificationTargetSchema.extend({
  title: z.string().trim().min(2).max(120),
  message: z.string().trim().min(2).max(2000),
  type: z.enum(["LEAVE", "PAYROLL", "ATTENDANCE", "ANNOUNCEMENT", "TASK", "ASSET", "SYSTEM"]).default("SYSTEM"),
}).superRefine((value, ctx) => {
  if (value.targetType === "EMPLOYEE" && !value.targetUserId) {
    ctx.addIssue({ code: "custom", path: ["targetUserId"], message: "Select an employee." });
  }
});

export const createAnnouncementSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters."),
  content: z.string().trim().min(5, "Content must be at least 5 characters."),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
  audience: z.enum(["ALL", "DEPARTMENT", "ROLE"]).default("ALL"),
  targetType: z.enum(["EMPLOYEE", "ALL_EMPLOYEES", "ALL_ADMINS"]).default("ALL_EMPLOYEES"),
  targetUserId: z.string().optional(),
  departmentId: z.string().optional(),
  role: z.enum(["SUPER_ADMIN", "ADMIN", "HR", "EMPLOYEE"]).optional(),
  isActive: z.boolean().default(true),
});

export const updateAnnouncementSchema = createAnnouncementSchema.partial();

export type CreateAnnouncementInput = z.infer<typeof createAnnouncementSchema>;
export type UpdateAnnouncementInput = z.infer<typeof updateAnnouncementSchema>;
export type CreateNotificationInput = z.infer<typeof createNotificationSchema>;

// ============================================================
// Task Schemas
// ============================================================
export const createTaskSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters."),
  description: z.string().trim().optional(),
  assignedTo: z.string().min(1, "Assignee is required."),
  dueDate: z.string().min(1, "Due date is required."),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
  status: z.enum(["TODO", "IN_PROGRESS", "REVIEW", "DONE"]).default("TODO"),
});

export const updateTaskSchema = createTaskSchema.partial();

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export const updateTaskStatusSchema = z.object({
  status: z.enum(["TODO", "IN_PROGRESS", "REVIEW", "DONE"]),
});
export const requestTaskExtensionSchema = z.object({
  requestedDueDate: z.string().min(1, "Requested due date is required."),
  reason: z.string().trim().min(5, "Please explain why you need more time.").max(500),
});
export const reviewTaskExtensionSchema = z.object({
  requestId: z.string().min(1),
  status: z.enum(["APPROVED", "REJECTED"]),
  reviewNote: z.string().trim().max(500).optional(),
});

// ============================================================
// Performance Schemas
// ============================================================
export const createPerformanceSchema = z.object({
  employeeId: z.string().min(1, "Employee is required."),
  reviewPeriod: z.string().trim().min(2, "Review period is required."),
  rating: z.coerce.number().min(1).max(5),
  goals: z.array(z.string()).default([]),
  achievements: z.array(z.string()).default([]),
  areasForImprovement: z.array(z.string()).default([]),
  comments: z.string().trim().optional(),
  status: z.enum(["DRAFT", "SUBMITTED", "APPROVED"]).default("DRAFT"),
});

export const updatePerformanceSchema = createPerformanceSchema.partial();

export type CreatePerformanceInput = z.infer<typeof createPerformanceSchema>;
export type UpdatePerformanceInput = z.infer<typeof updatePerformanceSchema>;

// ============================================================
// Asset Schemas
// ============================================================
export const createAssetSchema = z.object({
  name: z.string().trim().min(2, "Asset name must be at least 2 characters."),
  type: z.string().trim().min(2, "Asset type is required."),
  serialNumber: z.string().trim().optional(),
  assignedTo: z.string().optional(),
  condition: z.enum(["NEW", "GOOD", "FAIR", "POOR"]).default("NEW"),
  status: z.enum(["AVAILABLE", "ASSIGNED", "MAINTENANCE", "RETIRED"]).default("AVAILABLE"),
  purchaseDate: z.string().optional(),
  purchasePrice: z.coerce.number().min(0).optional(),
});

export const updateAssetSchema = createAssetSchema.partial();

export type CreateAssetInput = z.infer<typeof createAssetSchema>;
export type UpdateAssetInput = z.infer<typeof updateAssetSchema>;

// ============================================================
// Recruitment Schemas
// ============================================================
export const createRecruitmentSchema = z.object({
  jobTitle: z.string().trim().min(2, "Job title must be at least 2 characters."),
  departmentId: z.string().min(1, "Department is required."),
  employmentType: z.enum(["FULL_TIME", "PART_TIME", "CONTRACT", "INTERNSHIP"]).default("FULL_TIME"),
  experienceLevel: z.enum(["ENTRY", "JUNIOR", "MID", "SENIOR", "LEAD"]).default("ENTRY"),
  location: z.string().trim().min(2, "Location is required."),
  salaryRange: z.object({
    min: z.coerce.number().min(0).default(0),
    max: z.coerce.number().min(0).default(0),
  }),
  description: z.string().trim().min(10, "Description must be at least 10 characters."),
  requirements: z.array(z.string()).default([]),
  status: z.enum(["OPEN", "IN_PROGRESS", "CLOSED", "ON_HOLD"]).default("OPEN"),
});

export const updateRecruitmentSchema = createRecruitmentSchema.partial();

export type CreateRecruitmentInput = z.infer<typeof createRecruitmentSchema>;
export type UpdateRecruitmentInput = z.infer<typeof updateRecruitmentSchema>;

// ============================================================
// Document Schemas
// ============================================================
export const DOCUMENT_TYPES = [
  "TENTH_MARKSHEET",
  "TWELFTH_MARKSHEET",
  "GRADUATION_MARKSHEET",
  "POST_GRADUATION_MARKSHEET",
  "RESUME",
  "PROFILE_IMAGE",
  "AADHAR_CARD",
  "PAN_CARD",
  "CERTIFICATE",
  "EXPERIENCE_LETTER",
  "OTHER",
] as const;

export const REQUIRED_DOCUMENT_TYPES = [
  "TENTH_MARKSHEET",
  "TWELFTH_MARKSHEET",
  "GRADUATION_MARKSHEET",
  "POST_GRADUATION_MARKSHEET",
  "RESUME",
  "PROFILE_IMAGE",
  "AADHAR_CARD",
  "PAN_CARD",
] as const;

export const OPTIONAL_DOCUMENT_TYPES = [
  "CERTIFICATE",
  "EXPERIENCE_LETTER",
  "OTHER",
] as const;

export const createDocumentSchema = z.object({
  employeeId: z.string().optional(),
  title: z.string().trim().min(2, "Title must be at least 2 characters."),
  type: z.enum(DOCUMENT_TYPES),
  url: z.string().optional(),
  publicId: z.string().optional(),
  size: z.coerce.number().min(0).optional(),
  mimeType: z.string().optional(),
  category: z.enum(["REQUIRED", "OPTIONAL"]).default("OPTIONAL"),
  isRequired: z.boolean().default(false),
});

export type CreateDocumentInput = z.infer<typeof createDocumentSchema>;
