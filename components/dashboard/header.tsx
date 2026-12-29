"use client";

import { useState, useEffect, useCallback } from "react";
import { Bell, Search, Menu, CheckCheck, X } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProfileImage } from "@/components/ui/profile-image";
import { useAuthStore } from "@/store/auth-store";
import apiClient from "@/lib/api-client";

interface HeaderProps {
  onMenuClick?: () => void;
}

interface HeaderNotification { _id: string; title: string; message: string; type: string; isRead: boolean; createdAt: string }

export function Header({ onMenuClick }: HeaderProps) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<HeaderNotification[]>([]);
  const { user } = useAuthStore();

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
          <div className="relative hidden w-full max-w-md min-[420px]:block">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search..."
              className="h-10 rounded-xl border-slate-200 bg-slate-50/80 pl-10"
            />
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
