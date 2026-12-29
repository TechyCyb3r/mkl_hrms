export const APP = {
  NAME: "MKL Civil Consultant Services",
  DESCRIPTION: "People and operations workspace for MKL Civil Consultant Services",
  VERSION: "1.0.0",
};

export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
};

export const EMPLOYEE_STATUS = {
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
  ON_LEAVE: "ON_LEAVE",
  TERMINATED: "TERMINATED",
} as const;

export const LEAVE_TYPES = {
  CASUAL: "CASUAL",
  SICK: "SICK",
  EARNED: "EARNED",
  MATERNITY: "MATERNITY",
  PATERNITY: "PATERNITY",
  UNPAID: "UNPAID",
} as const;

export const LEAVE_STATUS = {
  PENDING: "PENDING",
  GRANTED: "GRANTED",
  UNGRANTED: "UNGRANTED",
  GRANTED_AFTER_DAYS: "GRANTED_AFTER_DAYS",
  CANCELLED: "CANCELLED",
} as const;

export const ATTENDANCE_STATUS = {
  PRESENT: "PRESENT",
  ABSENT: "ABSENT",
  HALF_DAY: "HALF_DAY",
  LEAVE: "LEAVE",
} as const;

export const PAYROLL_STATUS = {
  DRAFT: "DRAFT",
  GENERATED: "GENERATED",
  PAID: "PAID",
} as const;

export const TASK_STATUS = {
  TODO: "TODO",
  IN_PROGRESS: "IN_PROGRESS",
  REVIEW: "REVIEW",
  DONE: "DONE",
} as const;

export const TASK_PRIORITY = {
  LOW: "LOW",
  MEDIUM: "MEDIUM",
  HIGH: "HIGH",
  URGENT: "URGENT",
} as const;

export const NOTIFICATION_TYPE = {
  LEAVE: "LEAVE",
  PAYROLL: "PAYROLL",
  ATTENDANCE: "ATTENDANCE",
  ANNOUNCEMENT: "ANNOUNCEMENT",
  TASK: "TASK",
  SYSTEM: "SYSTEM",
} as const;

export const DOCUMENT_TYPE = {
  OFFER_LETTER: "OFFER_LETTER",
  EXPERIENCE_LETTER: "EXPERIENCE_LETTER",
  RESUME: "RESUME",
  CERTIFICATE: "CERTIFICATE",
  OTHER: "OTHER",
} as const;

export const HOLIDAY_TYPE = {
  PUBLIC: "PUBLIC",
  OPTIONAL: "OPTIONAL",
  COMPANY: "COMPANY",
} as const;

export const ANNOUNCEMENT_PRIORITY = {
  LOW: "LOW",
  MEDIUM: "MEDIUM",
  HIGH: "HIGH",
  URGENT: "URGENT",
} as const;

export const ANNOUNCEMENT_AUDIENCE = {
  ALL: "ALL",
  DEPARTMENT: "DEPARTMENT",
  ROLE: "ROLE",
} as const;

export const ASSET_CONDITION = {
  NEW: "NEW",
  GOOD: "GOOD",
  FAIR: "FAIR",
  POOR: "POOR",
} as const;

export const ASSET_STATUS = {
  AVAILABLE: "AVAILABLE",
  ASSIGNED: "ASSIGNED",
  MAINTENANCE: "MAINTENANCE",
  RETIRED: "RETIRED",
} as const;

export const PERFORMANCE_STATUS = {
  DRAFT: "DRAFT",
  SUBMITTED: "SUBMITTED",
  APPROVED: "APPROVED",
} as const;

export const WORK_HOURS = {
  START: "09:00",
  END: "18:00",
  LATE_THRESHOLD_MINUTES: 15,
  EARLY_EXIT_THRESHOLD_MINUTES: 15,
  MIN_HALF_DAY_HOURS: 4,
} as const;

export const LEAVE_BALANCE = {
  CASUAL: 12,
  SICK: 10,
  EARNED: 15,
  MATERNITY: 90,
  PATERNITY: 15,
} as const;
