"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Plus, Megaphone, Pencil, Trash2, Loader2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import apiClient from "@/lib/api-client";
import { useAuthStore } from "@/store/auth-store";
import { UserRole } from "@/constants/role";

interface Announcement {
  _id: string;
  title: string;
  content: string;
  priority: string;
  audience: string;
  targetType?: string;
  targetUserId?: string;
  isActive: boolean;
  createdAt: string;
}

const emptyForm = {
  title: "",
  content: "",
  priority: "MEDIUM",
  audience: "ALL",
  targetType: "ALL_EMPLOYEES",
  targetUserId: "",
  isActive: true,
};

interface RecipientEmployee { _id: string; employeeId: string; userId: { _id: string; firstName: string; lastName: string } | null }

export default function AnnouncementsPage() {
  const { user } = useAuthStore();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [recipients, setRecipients] = useState<RecipientEmployee[]>([]);
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");

  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN" || user?.role === "HR";

  useEffect(() => {
    if (!isAdmin) return;
    void (async () => {
      try {
        const first = await apiClient.get("/employees", { params: { page: 1, limit: 100 } });
        const allEmployees: RecipientEmployee[] = [...first.data.data.items];
        const totalPages = first.data.data.pagination?.totalPages || 1;
        for (let page = 2; page <= totalPages; page += 1) {
          const next = await apiClient.get("/employees", { params: { page, limit: 100 } });
          allEmployees.push(...next.data.data.items);
        }
        setRecipients(allEmployees);
      } catch (error) {
        console.error("Failed to load announcement recipients:", error);
      }
    })();
  }, [isAdmin]);

  const fetchAnnouncements = useCallback(async () => {
    try {
      const response = await apiClient.get("/announcements", {
        params: { limit: 100 },
      });
      setAnnouncements(response.data.data.items);
    } catch (error) {
      console.error("Failed to fetch announcements:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (announcement: Announcement) => {
    setEditingId(announcement._id);
    setForm({
      title: announcement.title,
      content: announcement.content,
      priority: announcement.priority,
      audience: announcement.audience,
      targetType: announcement.targetType || "ALL_EMPLOYEES",
      targetUserId: announcement.targetUserId || "",
      isActive: announcement.isActive,
    });
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        content: form.content,
        priority: form.priority,
        audience: form.audience,
        targetType: form.targetType,
        ...(form.targetType === "EMPLOYEE" ? { targetUserId: form.targetUserId } : {}),
        isActive: form.isActive,
      };
      if (editingId) {
        await apiClient.put(`/announcements/${editingId}`, payload);
        toast.success("Announcement updated successfully.");
      } else {
        await apiClient.post("/announcements", payload);
        toast.success("Announcement created successfully.");
      }
      setDialogOpen(false);
      setForm(emptyForm);
      fetchAnnouncements();
    } catch {
      toast.error(editingId ? "Failed to update announcement." : "Failed to create announcement.");
    } finally {
      setSaving(false);
    }
  };

  const visibleRecipients = recipients;

  const targetLabel = (announcement: Announcement) => ({
    EMPLOYEE: "Single employee",
    ALL_EMPLOYEES: "All employees",
    ALL_ADMINS: "Admins",
  }[announcement.targetType || "ALL_EMPLOYEES"] || announcement.audience);
  const visibleAnnouncements = announcements.filter((item) =>
    (!priorityFilter || item.priority === priorityFilter) &&
    `${item.title} ${item.content} ${targetLabel(item)}`.toLowerCase().includes(search.toLowerCase()),
  );

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await apiClient.delete(`/announcements/${deleteId}`);
      toast.success("Announcement deleted successfully.");
      setDeleteId(null);
      fetchAnnouncements();
    } catch {
      toast.error("Failed to delete announcement.");
    }
  };

  const getPriorityBadge = (priority: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      LOW: "secondary",
      MEDIUM: "default",
      HIGH: "outline",
      URGENT: "destructive",
    };
    return <Badge variant={variants[priority] || "default"}>{priority}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Announcements</h1>
          <p className="text-muted-foreground">
            Create and manage workplace announcements
          </p>
        </div>
        {isAdmin && (
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4 mr-2" />
            New Announcement
          </Button>
        )}
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>Announcements ({visibleAnnouncements.length})</CardTitle>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <div className="relative sm:w-64"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><Input className="pl-9" placeholder="Search announcements..." value={search} onChange={(event) => setSearch(event.target.value)}/></div>
            <select aria-label="Filter announcements by priority" className="h-10 rounded-lg border bg-background px-3 text-sm" value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}><option value="">All priorities</option><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option><option value="URGENT">Urgent</option></select>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-24 w-full" />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {visibleAnnouncements.map((announcement, index) => (
                <motion.div
                  key={announcement._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="p-4 border rounded-lg hover:bg-muted/50"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <div className="p-2 bg-primary/10 rounded-lg">
                        <Megaphone className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1">
                        <div className="font-medium">{announcement.title}</div>
                        <div className="text-sm text-muted-foreground mt-1">
                          {announcement.content}
                        </div>
                        <div className="text-xs text-muted-foreground mt-2">
                          {new Date(announcement.createdAt).toLocaleDateString()} • Audience: {targetLabel(announcement)}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {getPriorityBadge(announcement.priority)}
                      {isAdmin && (
                        <>
                          <Button variant="ghost" size="icon-sm" onClick={() => openEdit(announcement)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon-sm" onClick={() => setDeleteId(announcement._id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
              {visibleAnnouncements.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  No announcements found
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleSave}>
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit Announcement" : "New Announcement"}</DialogTitle>
              <DialogDescription>
                {editingId ? "Update announcement details." : "Create a new workplace announcement."}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Team Meeting"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="content">Content *</Label>
                <Textarea
                  id="content"
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  placeholder="Announcement content"
                  rows={4}
                  required
                />
              </div>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="priority">Priority</Label>
                  <select
                    id="priority"
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value })}
                    className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="targetType">Recipients</Label>
                  <select
                    id="targetType"
                    value={form.targetType}
                    onChange={(e) => setForm({ ...form, targetType: e.target.value, targetUserId: "" })}
                    className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm"
                  >
                    <option value="EMPLOYEE">A employee</option>
                    <option value="ALL_EMPLOYEES">All employees</option>
                    <option value="ALL_ADMINS">Admins</option>
                  </select>
                </div>
                {form.targetType === "EMPLOYEE" && <div className="space-y-2"><Label htmlFor="targetUserId">Employee</Label><select id="targetUserId" value={form.targetUserId} onChange={(e) => setForm({ ...form, targetUserId: e.target.value })} required className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"><option value="">Select employee</option>{visibleRecipients.map((employee) => <option key={employee._id} value={employee.userId?._id || ""} disabled={!employee.userId}>{employee.userId ? `${employee.userId.firstName} ${employee.userId.lastName} (${employee.employeeId})` : `${employee.employeeId} (account not linked)`}</option>)}</select></div>}
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving || (form.targetType === "EMPLOYEE" && !form.targetUserId)}>
                {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {editingId ? "Save Changes" : "Create Announcement"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Announcement</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this announcement? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
