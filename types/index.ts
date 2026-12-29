import { UserRole } from "@/constants/role";

export interface User {
  _id: string;
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  companyId?: string;
  isVerified: boolean;
  isActive: boolean;
  isFirstLogin: boolean;
  profileImage?: string;
  phone?: string;
  employeeId?: string;
  departmentId?: string;
  department?: string;
  departmentCode?: string;
  designation?: string;
  joiningDate?: string;
  salary?: number;
  dateOfBirth?: string;
  gender?: "MALE" | "FEMALE" | "OTHER";
  emergencyContact?: string;
  address?: string;
  employeeStatus?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Department {
  _id: string;
  name: string;
  code: string;
  description?: string;
  isActive: boolean;
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Employee {
  _id: string;
  employeeId: string;
  userId: string;
  departmentId: string;
  designation: string;
  joiningDate: string;
  salary: number;
  status: "ACTIVE" | "INACTIVE" | "ON_LEAVE" | "TERMINATED";
  phone?: string;
  address?: string;
  emergencyContact?: string;
  dateOfBirth?: string;
  gender?: "MALE" | "FEMALE" | "OTHER";
  profileImage?: string;
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Attendance {
  _id: string;
  employeeId: string;
  date: string;
  checkIn?: string;
  checkOut?: string;
  workingHours?: number;
  isLate: boolean;
  isEarlyExit: boolean;
  status: "PRESENT" | "ABSENT" | "HALF_DAY" | "LEAVE";
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Leave {
  _id: string;
  employeeId: string;
  leaveType: "CASUAL" | "SICK" | "EARNED" | "MATERNITY" | "PATERNITY" | "UNPAID";
  fromDate: string;
  toDate: string;
  reason: string;
  status: "PENDING" | "GRANTED" | "UNGRANTED" | "GRANTED_AFTER_DAYS" | "CANCELLED";
  approvedBy?: string;
  approvedAt?: string;
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payroll {
  _id: string;
  employeeId: string;
  month: string;
  year: number;
  basicSalary: number;
  allowances: {
    houseRent: number;
    medical: number;
    travel: number;
    special: number;
  };
  deductions: {
    tax: number;
    providentFund: number;
    insurance: number;
    other: number;
  };
  grossSalary: number;
  netSalary: number;
  status: "DRAFT" | "GENERATED" | "PAID";
  generatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Holiday {
  _id: string;
  name: string;
  date: string;
  type: "PUBLIC" | "OPTIONAL" | "COMPANY";
  description?: string;
  isActive: boolean;
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Announcement {
  _id: string;
  title: string;
  content: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  audience: "ALL" | "DEPARTMENT" | "ROLE";
  departmentId?: string;
  role?: UserRole;
  isActive: boolean;
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  _id: string;
  title: string;
  description?: string;
  assignedTo: string;
  assignedBy: string;
  dueDate: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  status: "TODO" | "IN_PROGRESS" | "REVIEW" | "DONE";
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PerformanceReview {
  _id: string;
  employeeId: string;
  reviewerId: string;
  reviewPeriod: string;
  rating: number;
  goals: string[];
  achievements: string[];
  areasForImprovement: string[];
  comments: string;
  status: "DRAFT" | "SUBMITTED" | "APPROVED";
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Document {
  _id: string;
  employeeId: string;
  title: string;
  type: "OFFER_LETTER" | "EXPERIENCE_LETTER" | "RESUME" | "CERTIFICATE" | "OTHER";
  url: string;
  publicId: string;
  size: number;
  mimeType: string;
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Asset {
  _id: string;
  name: string;
  type: string;
  serialNumber?: string;
  assignedTo?: string;
  condition: "NEW" | "GOOD" | "FAIR" | "POOR";
  status: "AVAILABLE" | "ASSIGNED" | "MAINTENANCE" | "RETIRED";
  purchaseDate?: string;
  purchasePrice?: number;
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Notification {
  _id: string;
  userId: string;
  title: string;
  message: string;
  type: "LEAVE" | "PAYROLL" | "ATTENDANCE" | "ANNOUNCEMENT" | "TASK" | "SYSTEM";
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: PaginationMeta;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T | null;
  errors?: unknown;
}
