"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Loader2, LogOut, ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { getNavigationForRole } from "@/constants/navigation";
import { useAuthStore } from "@/store/auth-store";
import { UserRole } from "@/constants/role";

interface SidebarProps {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export function Sidebar({
  mobileOpen = false,
  onMobileClose,
}: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const pathname = usePathname();
  const { user, logout } = useAuthStore();

  const role = user?.role || UserRole.EMPLOYEE;
  const navigation = getNavigationForRole(role);

  const handleNavClick = (href: string) => {
    setPendingHref(href);
    onMobileClose?.();
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      logout();
      window.location.href = "/login";
    } catch (error) {
      console.error("Logout failed:", error);
      setLoggingOut(false);
    }
  };

  return (
    <aside
      className={cn(
        "bg-[#071a36] text-white border-r border-[#18365f] transition-all duration-300 flex flex-col shadow-[12px_0_40px_rgba(7,26,54,0.16)]",
        "fixed inset-y-0 left-0 z-50 w-72 max-w-[88vw] lg:static lg:z-auto",
        mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        collapsed ? "lg:w-16" : "lg:w-64"
      )}
    >
      <div className="p-4 flex items-center justify-between border-b border-white/10">
        {!collapsed && (
          <Link href="/dashboard" className="flex min-w-0 items-center gap-2.5" aria-label="MKL Civil Consultant Services home"><Image src="/mkl-logo.svg" alt="" width={40} height={36} className="h-9 w-10 object-contain" priority /><span className="min-w-0"><span className="block truncate text-sm font-extrabold tracking-wide text-white">MKL C&S</span><span className="block truncate text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-400">People workspace</span></span></Link>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={onMobileClose}
          className="text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          className="hidden text-slate-300 hover:bg-white/10 hover:text-white lg:inline-flex"
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </Button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3">
        {navigation.map((section) => (
          <div key={section.title} className="mb-6">
            {!collapsed && (
              <h3 className="px-3 mb-2 text-[10px] font-bold tracking-[0.12em] text-slate-500 uppercase">
                {section.title}
              </h3>
            )}
            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                const isLoading = pendingHref === item.href && !pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => handleNavClick(item.href)}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150",
                      isActive
                        ? "bg-gradient-to-r from-[#0756a4] to-[#0b76bd] text-white shadow-md shadow-black/20 ring-1 ring-white/10"
                        : "text-slate-300 hover:bg-white/[0.07] hover:text-white"
                    )}
                  >
                    {isLoading ? (
                      <Loader2 className="h-5 w-5 shrink-0 animate-spin" />
                    ) : (
                      <Icon className="h-5 w-5 shrink-0" />
                    )}
                    {!collapsed && (
                      <span className="text-sm font-medium">{item.title}</span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-white/10">
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          className={cn(
            "flex items-center gap-3 px-3 py-2 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition-colors w-full disabled:opacity-60 disabled:cursor-not-allowed",
            collapsed && "justify-center"
          )}
        >
          {loggingOut ? (
            <Loader2 className="h-5 w-5 shrink-0 animate-spin" />
          ) : (
            <LogOut className="h-5 w-5 shrink-0" />
          )}
          {!collapsed && (
            <span className="text-sm font-medium">
              {loggingOut ? "Logging out..." : "Logout"}
            </span>
          )}
        </button>
      </div>
    </aside>
  );
}
