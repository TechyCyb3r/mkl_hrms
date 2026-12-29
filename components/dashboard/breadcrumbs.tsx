"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Home } from "lucide-react";
import { getNavigationForRole } from "@/constants/navigation";
import { UserRole } from "@/constants/role";
import { useAuthStore } from "@/store/auth-store";

const titleFromSegment = (segment: string) =>
  segment
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

export function Breadcrumbs() {
  const pathname = usePathname();
  const { user } = useAuthStore();
  const role = (user?.role || UserRole.EMPLOYEE) as UserRole;
  const navigation = getNavigationForRole(role).flatMap((section) => section.items);
  const segments = pathname.split("/").filter(Boolean);
  const crumbs = segments.map((segment, index) => {
    const href = `/${segments.slice(0, index + 1).join("/")}`;
    const item = navigation.find((entry) => entry.href === href);
    const isEmployeeFolder = segments[index - 1] === "performance" && /^[a-f\d]{24}$/i.test(segment);
    return { href, title: item?.title || (isEmployeeFolder ? "Employee Performance" : titleFromSegment(segment)) };
  });

  if (crumbs.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className="mb-5 flex min-w-0 items-center">
      <ol className="flex min-w-0 items-center gap-1.5 rounded-xl border border-slate-200/70 bg-white/75 px-3 py-2 text-[11px] shadow-sm shadow-slate-900/[0.025] backdrop-blur sm:px-3.5">
        {crumbs.map((crumb, index) => {
          const isCurrent = index === crumbs.length - 1;
          const isDashboard = index === 0;
          return (
            <li key={crumb.href} className="flex min-w-0 items-center gap-1.5">
              {index > 0 && <ChevronRight aria-hidden="true" className="size-3 shrink-0 text-slate-300" />}
              {isCurrent ? (
                <span aria-current="page" className="flex min-w-0 items-center gap-1.5 truncate font-semibold text-slate-700">
                  {isDashboard && <Home aria-hidden="true" className="size-3.5 shrink-0 text-blue-600" />}
                  {crumb.title}
                </span>
              ) : (
                <Link href={crumb.href} className="flex shrink-0 items-center gap-1.5 font-medium text-slate-500 transition-colors hover:text-blue-600">
                  {isDashboard && <Home aria-hidden="true" className="size-3.5 text-slate-400" />}
                  {crumb.title}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
