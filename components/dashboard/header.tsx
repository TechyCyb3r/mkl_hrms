"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Bell, Search, Menu, CheckCheck, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProfileImage } from "@/components/ui/profile-image";
import { useAuthStore } from "@/store/auth-store";
import apiClient from "@/lib/api-client";
import { getNavigationForRole } from "@/constants/navigation";
import { UserRole } from "@/constants/role";

interface HeaderProps {
  onMenuClick?: () => void;
}

interface HeaderNotification { _id: string; title: string; message: string; type: string; isRead: boolean; createdAt: string }
interface SearchEmployee { _id: string; employeeId?: string; designation?: string; userId?: { firstName?: string; lastName?: string; email?: string }; departmentId?: { name?: string } }

export function Header({ onMenuClick }: HeaderProps) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<HeaderNotification[]>([]);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [employeeResults, setEmployeeResults] = useState<SearchEmployee[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { user } = useAuthStore();
  const moduleResults = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term || !user?.role) return [];
    return getNavigationForRole(user.role).flatMap((section) => section.items)
      .filter((item) => item.title.toLowerCase().includes(term)).slice(0, 5);
  }, [query, user?.role]);
  const canSearchEmployees = user?.role === UserRole.SUPER_ADMIN || user?.role === UserRole.ADMIN || user?.role === UserRole.HR || user?.role === UserRole.USER_EMPLOYEE;

  useEffect(() => {
    const term = query.trim();
    if (!term || term.length < 2 || !canSearchEmployees) { setEmployeeResults([]); setSearchLoading(false); return; }
    let active = true;
    const timer = window.setTimeout(async () => {
      setSearchLoading(true);
      try {
        const response = await apiClient.get("/employees", { params: { search: term, limit: 5 } });
        if (active) setEmployeeResults(response.data.data.items || []);
      } catch (error) {
        if (active) setEmployeeResults([]);
        console.error("Failed to search employees:", error);
      } finally { if (active) setSearchLoading(false); }
    }, 250);
    return () => { active = false; window.clearTimeout(timer); };
  }, [query, canSearchEmployees]);

  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!searchRef.current?.contains(event.target as Node)) setSearchOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, []);

  const openFirstSearchResult = () => {
    if (moduleResults[0]) router.push(moduleResults[0].href);
    else if (employeeResults[0]) router.push(`/dashboard/employee-file/${employeeResults[0]._id}`);
    setSearchOpen(false);
  };

  const fetchUnreadCount = useCallback(async () => {
    try {
      const [count, recent] = await Promise.all([
        apiClient.get("/notifications/unread-count"),
        apiClient.get("/notifications", { params: { limit: 8 } }),
      ]);
      setUnreadCount(count.data.data.count);
      setNotifications(recent.data.data.items || []);
    } catch (error) {
      console.error("Failed to fetch unread count:", error);
    }
  }, []);

  const markRead = async (id: string) => {
    try {
      await apiClient.patch(`/notifications/${id}/read`);
      setNotifications((items) => items.map((item) => item._id === id ? { ...item, isRead: true } : item));
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (error) { console.error("Failed to mark notification as read:", error); }
  };

  const markAllRead = async () => {
    try {
      await apiClient.patch("/notifications");
      setNotifications((items) => items.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
    } catch (error) { console.error("Failed to mark notifications as read:", error); }
  };

  useEffect(() => {
    const initialFetch = window.setTimeout(() => void fetchUnreadCount(), 0);
    // Poll every 30 seconds to keep count fresh
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => {
      window.clearTimeout(initialFetch);
      clearInterval(interval);
    };
  }, [fetchUnreadCount]);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/95 px-3 py-2.5 shadow-[0_4px_20px_rgba(7,26,54,0.045)] backdrop-blur-xl sm:px-6 sm:py-3">
      <div className="flex items-center justify-between">
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={onMenuClick}
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </Button>
          <div ref={searchRef} className="relative hidden w-full max-w-md min-[420px]:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder={canSearchEmployees ? "Search modules or employees..." : "Search modules..."}
              value={query}
              onChange={(event) => { setQuery(event.target.value); setSearchOpen(true); }}
              onFocus={() => setSearchOpen(true)}
              onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); openFirstSearchResult(); } if (event.key === "Escape") setSearchOpen(false); }}
              aria-label="Search modules and employees"
              aria-expanded={searchOpen}
              className="h-10 rounded-xl border-slate-200 bg-slate-50/80 pl-10 pr-9"
            />
            {query && <button type="button" onClick={() => { setQuery(""); setEmployeeResults([]); }} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"><X className="size-4" /></button>}
            {searchOpen && query.trim() && <div className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
              {moduleResults.length > 0 && <div className="border-b border-slate-100 p-2"><p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Modules</p>{moduleResults.map((item) => <Link key={item.href} href={item.href} onClick={() => setSearchOpen(false)} className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700">{item.title}</Link>)}</div>}
              {canSearchEmployees && <div className="p-2"><p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Employees</p>{searchLoading ? <p className="px-3 py-2 text-xs text-slate-500">Searching...</p> : employeeResults.length ? employeeResults.map((employee) => { const name = [employee.userId?.firstName, employee.userId?.lastName].filter(Boolean).join(" ") || employee.employeeId || "Employee"; return <Link key={employee._id} href={`/dashboard/employee-file/${employee._id}`} onClick={() => setSearchOpen(false)} className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 hover:bg-blue-50"><span className="min-w-0"><span className="block truncate text-sm font-medium text-slate-700">{name}</span><span className="block truncate text-xs text-slate-500">{employee.designation || employee.departmentId?.name || employee.userId?.email || "Employee"}</span></span><span className="shrink-0 text-[10px] text-slate-400">{employee.employeeId}</span></Link>; }) : query.trim().length >= 2 ? <p className="px-3 py-2 text-xs text-slate-500">No employees found</p> : <p className="px-3 py-2 text-xs text-slate-500">Type at least 2 characters</p>}</div>}
              {!moduleResults.length && !canSearchEmployees && <p className="px-3 py-3 text-sm text-slate-500">No matching modules</p>}
            </div>}
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-3">
          <div className="relative">
            <Button variant="ghost" size="icon" className="relative" onClick={() => setNotificationsOpen((open) => !open)} aria-label="Notifications" aria-expanded={notificationsOpen}>
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-[#f2a900] px-1 text-[10px] font-bold text-[#071a36] shadow-sm">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </Button>
            {notificationsOpen && <div className="absolute right-0 top-12 z-50 w-[min(92vw,380px)] overflow-hidden rounded-xl border bg-white shadow-xl">
              <div className="flex items-center justify-between border-b px-4 py-3"><div><p className="font-semibold">Notifications</p><p className="text-xs text-muted-foreground">{unreadCount ? `${unreadCount} unread` : "You're all caught up"}</p></div><div className="flex gap-1">{unreadCount > 0 && <Button variant="ghost" size="icon-sm" title="Mark all read" onClick={markAllRead}><CheckCheck className="h-4 w-4"/></Button>}<Button variant="ghost" size="icon-sm" onClick={() => setNotificationsOpen(false)} aria-label="Close notifications"><X className="h-4 w-4"/></Button></div></div>
              <div className="max-h-[380px] overflow-y-auto">{notifications.length ? notifications.map((item) => <button key={item._id} onClick={() => !item.isRead && markRead(item._id)} className={`w-full border-b px-4 py-3 text-left last:border-0 hover:bg-amber-50/50 ${item.isRead ? "" : "bg-blue-50/70"}`}><div className="flex gap-3"><span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.isRead ? "bg-transparent" : "bg-[#f2a900]"}`}/><span className="min-w-0"><span className="block text-sm font-medium">{item.title}</span><span className="mt-0.5 block text-xs text-slate-600">{item.message}</span><span className="mt-1 block text-[11px] text-slate-400">{item.type} · {new Date(item.createdAt).toLocaleString()}</span></span></div></button>) : <div className="p-8 text-center text-sm text-muted-foreground">No notifications yet</div>}</div>
              <Link href="/dashboard/notifications" onClick={() => setNotificationsOpen(false)} className="block border-t px-4 py-3 text-center text-sm font-medium text-primary hover:bg-slate-50">View all notifications</Link>
            </div>}
          </div>

          <Link href="/dashboard/profile" className="flex items-center gap-2 rounded-xl px-2 py-1 transition-colors hover:bg-slate-100/80">
            <span className="hidden text-right sm:block"><span className="block max-w-36 truncate text-sm font-semibold text-slate-800">{user?.firstName} {user?.lastName}</span><span className="block text-[11px] font-medium uppercase tracking-wide text-slate-400">{user?.role?.replaceAll("_", " ")}</span></span>
            <Button variant="ghost" className="relative size-10 rounded-full p-0 hover:bg-white">
              <ProfileImage
                src={user?.profileImage}
                firstName={user?.firstName}
                lastName={user?.lastName}
                className="size-9 ring-2 ring-white shadow-sm"
              />
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}
