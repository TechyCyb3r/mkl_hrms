"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Plus, PartyPopper, Pencil, Trash2, Loader2, Search } from "lucide-react";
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
import { formatDate } from "@/utils/format";
import { useAuthStore } from "@/store/auth-store";

interface Holiday {
  _id: string;
  name: string;
  date: string;
  type: string;
  description?: string;
  isActive: boolean;
}

const emptyForm = {
  name: "",
  date: "",
  type: "PUBLIC",
  description: "",
  isActive: true,
};

export default function HolidaysPage() {
  const { user } = useAuthStore();
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const filteredHolidays = holidays.filter((holiday) =>
    (!typeFilter || holiday.type === typeFilter) &&
    `${holiday.name} ${holiday.description || ""}`.toLowerCase().includes(search.toLowerCase()),
  );

  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN" || user?.role === "HR";

  const fetchHolidays = useCallback(async () => {
    try {
      const response = await apiClient.get("/holidays", {
        params: { limit: 100 },
      });
      setHolidays(response.data.data.items);
    } catch (error) {
      console.error("Failed to fetch holidays:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHolidays();
  }, [fetchHolidays]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (holiday: Holiday) => {
    setEditingId(holiday._id);
    setForm({
      name: holiday.name,
      date: holiday.date ? String(holiday.date).slice(0, 10) : "",
      type: holiday.type,
      description: holiday.description || "",
      isActive: holiday.isActive,
    });
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        date: form.date,
        type: form.type,
        description: form.description || undefined,
        isActive: form.isActive,
      };
      if (editingId) {
        await apiClient.put(`/holidays/${editingId}`, payload);
        toast.success("Holiday updated successfully.");
      } else {
        await apiClient.post("/holidays", payload);
        toast.success("Holiday created successfully.");
      }
      setDialogOpen(false);
      setForm(emptyForm);
      fetchHolidays();
    } catch {
      toast.error(editingId ? "Failed to update holiday." : "Failed to create holiday.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await apiClient.delete(`/holidays/${deleteId}`);
      toast.success("Holiday deleted successfully.");
      setDeleteId(null);
      fetchHolidays();
    } catch {
      toast.error("Failed to delete holiday.");
    }
  };

  const getTypeBadge = (type: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      PUBLIC: "default", GOVERNMENT: "default", NATIONAL: "default", INTERNATIONAL: "outline",
      OPTIONAL: "secondary",
      CUSTOM: "outline",
    };
    return <Badge variant={variants[type] || "default"}>{type}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Holidays</h1>
          <p className="text-muted-foreground">
            Manage holidays and events
          </p>
        </div>
        {isAdmin && (
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4 mr-2" />
            Add Holiday
          </Button>
        )}
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>Holiday Calendar ({filteredHolidays.length})</CardTitle>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row"><div className="relative sm:w-64"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><Input className="pl-9" placeholder="Search holidays..." value={search} onChange={(event) => setSearch(event.target.value)}/></div><select aria-label="Filter holidays by type" className="h-10 rounded-lg border bg-background px-3 text-sm" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}><option value="">All types</option><option value="PUBLIC">Public / Government</option><option value="GOVERNMENT">Government</option><option value="NATIONAL">National</option><option value="INTERNATIONAL">International</option><option value="OPTIONAL">Optional</option><option value="CUSTOM">Workplace</option></select></div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredHolidays.map((holiday, index) => (
                <motion.div
                  key={holiday._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <PartyPopper className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <div className="font-medium">{holiday.name}</div>
                      <div className="text-sm text-muted-foreground">
                        {formatDate(holiday.date)} • {holiday.description || "No description"}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {getTypeBadge(holiday.type)}
                    <Badge variant={holiday.isActive ? "default" : "secondary"}>
                      {holiday.isActive ? "Active" : "Inactive"}
                    </Badge>
                    {isAdmin && (
                      <>
                        <Button variant="ghost" size="icon-sm" onClick={() => openEdit(holiday)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon-sm" onClick={() => setDeleteId(holiday._id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </>
                    )}
                  </div>
                </motion.div>
              ))}
              {filteredHolidays.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  No holidays found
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
              <DialogTitle>{editingId ? "Edit Holiday" : "Add Holiday"}</DialogTitle>
              <DialogDescription>
                {editingId ? "Update holiday details." : "Create a new workplace holiday."}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Holiday Name *</Label>
                <Input
                  id="name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Independence Day"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="date">Date *</Label>
                  <Input
                    id="date"
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="type">Type *</Label>
                  <select
                    id="type"
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="flex h-8 w-full rounded-lg border border-slate-200 bg-white/60 px-3 py-1.5 text-sm font-medium text-slate-900 shadow-sm shadow-slate-900/5 backdrop-blur-xl backdrop-saturate-150 outline-none transition-colors focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="PUBLIC">Public / Government</option>
                    <option value="NATIONAL">National</option>
                    <option value="INTERNATIONAL">International</option>
                    <option value="OPTIONAL">Optional</option>
                    <option value="CUSTOM">Workplace</option>
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Optional description"
                  rows={2}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {editingId ? "Save Changes" : "Create Holiday"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Holiday</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this holiday? This action cannot be undone.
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
