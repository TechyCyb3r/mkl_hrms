import {
  LayoutDashboard,
  Building2,
  Users,
  CalendarCheck,
  CalendarDays,
  Wallet,
  Briefcase,
  PartyPopper,
  Megaphone,
  CheckSquare,
  TrendingUp,
  FileText,
  Package,
  BarChart3,
  Settings,
  Bell,
  UserCircle,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

import { UserRole } from "@/constants/role";

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  roles?: UserRole[];
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const NAVIGATION: NavSection[] = [
  {
    title: "Overview",
    items: [
      {
        title: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "Access",
    items: [
      {
        title: "Admins",
        href: "/dashboard/admins",
        icon: ShieldCheck,
        roles: [UserRole.SUPER_ADMIN],
      },
    ],
  },
  {
    title: "Management",
    items: [
      {
        title: "Departments",
        href: "/dashboard/departments",
        icon: Building2,
        roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR],
      },
      {
        title: "Employees",
        href: "/dashboard/employees",
        icon: Users,
        roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR],
      },
      {
        title: "Attendance",
        href: "/dashboard/attendance",
        icon: CalendarCheck,
        roles: [UserRole.ADMIN, UserRole.HR, UserRole.MANAGER, UserRole.EMPLOYEE],
      },
      {
        title: "Leave Management",
        href: "/dashboard/leaves",
        icon: CalendarDays,
      },
      {
        title: "Payroll",
        href: "/dashboard/payroll",
        icon: Wallet,
      },
      {
        title: "Recruitment",
        href: "/dashboard/recruitment",
        icon: Briefcase,
        roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR],
      },
      {
        title: "Candidates",
        href: "/dashboard/candidates",
        icon: Users,
        roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR],
      },
    ],
  },
  {
    title: "Organization",
    items: [
      {
        title: "Holidays",
        href: "/dashboard/holidays",
        icon: PartyPopper,
      },
      {
        title: "Team Calendar",
        href: "/dashboard/calendar",
        icon: CalendarDays,
      },
      {
        title: "Announcements",
        href: "/dashboard/announcements",
        icon: Megaphone,
      },
      {
        title: "Tasks",
        href: "/dashboard/tasks",
        icon: CheckSquare,
      },
      {
        title: "Performance",
        href: "/dashboard/performance",
        icon: TrendingUp,
        roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR, UserRole.EMPLOYEE],
      },
      {
        title: "Documents",
        href: "/dashboard/documents",
        icon: FileText,
      },
      {
        title: "Assets",
        href: "/dashboard/assets",
        icon: Package,
      },
    ],
  },
  {
    title: "Insights",
    items: [
      {
        title: "Reports",
        href: "/dashboard/reports",
        icon: BarChart3,
        roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR],
      },
      {
        title: "Audit Log",
        href: "/dashboard/audit-logs",
        icon: FileText,
        roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.HR],
      },
    ],
  },
  {
    title: "System",
    items: [
      {
        title: "Notifications",
        href: "/dashboard/notifications",
        icon: Bell,
      },
      {
        title: "Profile",
        href: "/dashboard/profile",
        icon: UserCircle,
      },
      {
        title: "Settings",
        href: "/dashboard/settings",
        icon: Settings,
        roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN],
      },
    ],
  },
];

export const getNavigationForRole = (role: UserRole) => {
  const navigationRole = role === UserRole.USER_EMPLOYEE ? UserRole.HR : role;
  return NAVIGATION.map((section) => ({
    ...section,
    items: section.items.filter(
      (item) => !item.roles || item.roles.includes(navigationRole)
    ).map((item) => item.href === "/dashboard/payroll" && role === UserRole.EMPLOYEE
      ? { ...item, title: "Payslips" }
      : item),
  })).filter((section) => section.items.length > 0);
};
