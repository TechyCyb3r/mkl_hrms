"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Bell, CheckCheck, Plus, Loader2, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import apiClient from "@/lib/api-client";
import { useAuthStore } from "@/store/auth-store";

interface Notification {
  _id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

interface RecipientEmployee {
  _id: string;
  employeeId: string;
  userId: { _id: string; firstName: string; lastName: string; email: string } | null;
}

const emptyComposer = { title: "", message: "", type: "SYSTEM", targetType: "ALL_EMPLOYEES", targetUserId: "" };

export default function NotificationsPage() {
  const { user } = useAuthStore();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"ALL" | "UNREAD">("ALL");
  const [composerOpen, setComposerOpen] = useState(false);
  const [composer, setComposer] = useState(emptyComposer);
  const [recipients, setRecipients] = useState<RecipientEmployee[]>([]);
  const [sending, setSending] = useState(false);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const canCreate = user?.role === "SUPER_ADMIN" || user?.role === "ADMIN" || user?.role === "HR";

  useEffect(() => {
    if (!canCreate) return;
    void (async () => {
      try {
        const employeePages: RecipientEmployee[] = [];
        const first = await apiClient.get("/employees", { params: { page: 1, limit: 100 } });
        employeePages.push(...first.data.data.items);
        const totalPages = first.data.data.pagination?.totalPages || 1;
        for (let page = 2; page <= totalPages; page += 1) {
          const next = await apiClient.get("/employees", { params: { page, limit: 100 } });
          employeePages.push(...next.data.data.items);
        }
        setRecipients(employeePages);
      } catch (error) {
        console.error("Failed to load notification recipients:", error);
      }
    })();
  }, [canCreate]);

  const fetchNotifications = useCallback(async () => {
    try {
      const response = await apiClient.get("/notifications", {
        params: { limit: 100 },
      });
      setNotifications(response.data.data.items);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkAllRead = async () => {
    try {
      await apiClient.patch("/notifications");
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      toast.success("All notifications marked as read.");
    } catch {
      toast.error("Failed to mark notifications as read.");
    }
  };

  const handleMarkRead = async (id: string) => {
    try {
      await apiClient.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
    } catch {
      // Silently fail
    }
  };

  const handleSendNotification = async (event: React.FormEvent) => {
    event.preventDefault();
    setSending(true);
    try {
      const payload = {
        title: composer.title,
        message: composer.message,
        type: composer.type,
        targetType: composer.targetType,
        ...(composer.targetType === "EMPLOYEE" ? { targetUserId: composer.targetUserId } : {}),
      };
      const response = await apiClient.post("/notifications", payload);
      toast.success(response.data.message || "Notification sent.");
      setComposerOpen(false);
      setComposer(emptyComposer);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Could not send notification.");
    } finally {
      setSending(false);
    }
  };

  const filteredRecipients = recipients;

  const getTypeBadge = (type: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      LEAVE: "default",
      PAYROLL: "secondary",
      TASK: "outline",
      ANNOUNCEMENT: "destructive",
      ATTENDANCE: "secondary",
      SYSTEM: "outline",
    };
    return <Badge variant={variants[type] || "default"}>{type}</Badge>;
  };
  const visibleNotifications = notifications.filter((notification) =>
    (view === "ALL" || !notification.isRead) &&
    (!typeFilter || notification.type === typeFilter) &&
    `${notification.title} ${notification.message}`.toLowerCase().includes(search.toLowerCase()),
  );
  const unreadCount = notifications.filter((notification) => !notification.isRead).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Notifications</h1>
          <p className="text-muted-foreground">Your leave, payroll, attendance and HR updates · {unreadCount} unread</p>
        </div>
        <div className="flex gap-2">
          {canCreate && <Button onClick={() => { setComposer(emptyComposer); setComposerOpen(true); }}><Plus className="mr-2 size-4"/>Create notification</Button>}
          <Button variant="outline" onClick={handleMarkAllRead} disabled={unreadCount === 0}>
            <CheckCheck className="h-4 w-4 mr-2" />
            Mark All Read
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3"><div className="flex items-center justify-between gap-3"><CardTitle>Activity ({visibleNotifications.length})</CardTitle><div className="flex rounded-lg bg-muted p-1"><Button size="sm" variant={view === "ALL" ? "secondary" : "ghost"} onClick={() => setView("ALL")}>All</Button><Button size="sm" variant={view === "UNREAD" ? "secondary" : "ghost"} onClick={() => setView("UNREAD")}>Unread {unreadCount > 0 && `(${unreadCount})`}</Button></div></div><div className="flex flex-col gap-2 sm:flex-row"><div className="relative flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><Input className="pl-9" placeholder="Search notifications..." value={search} onChange={(event) => setSearch(event.target.value)}/></div><select aria-label="Filter notifications by type" className="h-10 rounded-lg border bg-background px-3 text-sm sm:w-48" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}><option value="">All types</option><option value="LEAVE">Leave</option><option value="PAYROLL">Payroll</option><option value="TASK">Task</option><option value="ANNOUNCEMENT">Announcement</option><option value="ATTENDANCE">Attendance</option><option value="SYSTEM">System</option></select></div></div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {visibleNotifications.map((notification, index) => (
                <motion.div
                  key={notification._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  onClick={() => !notification.isRead && handleMarkRead(notification._id)}
                  className={`p-4 border rounded-lg hover:bg-muted/50 cursor-pointer ${
                    !notification.isRead ? "bg-primary/5 border-primary/20" : ""
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <Bell className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <div className="font-medium">{notification.title}</div>
                        {!notification.isRead && (
                          <span className="h-2 w-2 bg-primary rounded-full"></span>
                        )}
                      </div>
                      <div className="text-sm text-muted-foreground mt-1">
                        {notification.message}
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        {getTypeBadge(notification.type)}
                        <span className="text-xs text-muted-foreground" title={new Date(notification.createdAt).toLocaleString()}>
                          {formatRelative(notification.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
              {visibleNotifications.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">{view === "UNREAD" ? "You are all caught up." : "No notifications found."}</div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={composerOpen} onOpenChange={setComposerOpen}>
        <DialogContent className="sm:max-w-lg">
          <form onSubmit={handleSendNotification}>
            <DialogHeader><DialogTitle>Create notification</DialogTitle><DialogDescription>Choose exactly who should receive this notification.</DialogDescription></DialogHeader>
            <div className="max-h-[65vh] space-y-4 overflow-y-auto py-4 pr-1">
              <div className="space-y-2"><Label htmlFor="notificationTitle">Title</Label><Input id="notificationTitle" value={composer.title} onChange={(e) => setComposer({ ...composer, title: e.target.value })} required maxLength={120}/></div>
              <div className="space-y-2"><Label htmlFor="notificationMessage">Message</Label><Textarea id="notificationMessage" value={composer.message} onChange={(e) => setComposer({ ...composer, message: e.target.value })} required maxLength={2000} rows={4}/></div>
              <div className="space-y-2"><Label htmlFor="notificationType">Type</Label><select id="notificationType" value={composer.type} onChange={(e) => setComposer({ ...composer, type: e.target.value })} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"><option value="SYSTEM">System</option><option value="ATTENDANCE">Attendance</option><option value="PAYROLL">Payroll</option><option value="ANNOUNCEMENT">Announcement</option></select></div>
              <div className="space-y-2"><Label htmlFor="notificationTarget">Recipients</Label><select id="notificationTarget" value={composer.targetType} onChange={(e) => setComposer({ ...composer, targetType: e.target.value, targetUserId: "" })} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"><option value="EMPLOYEE">One employee</option><option value="ALL_EMPLOYEES">All employees</option><option value="ALL_ADMINS">Admins</option></select></div>
              {composer.targetType === "EMPLOYEE" && <div className="space-y-2"><Label htmlFor="notificationEmployee">Employee</Label><select id="notificationEmployee" value={composer.targetUserId} onChange={(e) => setComposer({ ...composer, targetUserId: e.target.value })} required className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"><option value="">Select employee</option>{filteredRecipients.map((employee) => <option key={employee._id} value={employee.userId?._id || ""} disabled={!employee.userId}>{employee.userId ? `${employee.userId.firstName} ${employee.userId.lastName} (${employee.employeeId})` : `${employee.employeeId} (account not linked)`}</option>)}</select></div>}
            </div>
            <DialogFooter><Button type="button" variant="outline" onClick={() => setComposerOpen(false)} disabled={sending}>Cancel</Button><Button type="submit" disabled={sending || (composer.targetType === "EMPLOYEE" && !composer.targetUserId)}>{sending && <Loader2 className="mr-2 size-4 animate-spin"/>}Send notification</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function formatRelative(value: string) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return new Date(value).toLocaleDateString();
}
