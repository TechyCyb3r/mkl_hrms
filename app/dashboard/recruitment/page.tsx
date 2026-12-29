"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Plus,
  Briefcase,
  Pencil,
  Trash2,
  Search,
  MapPin,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import apiClient from "@/lib/api-client";
import { formatDate } from "@/utils/format";
import { toast } from "sonner";

interface Recruitment {
  _id: string;
  jobTitle: string;
  departmentId: { _id: string; name: string };
  employmentType: string;
  experienceLevel: string;
  location: string;
  salaryRange: { min: number; max: number };
  description: string;
  requirements: string[];
  status: string;
  postedBy?: { _id: string; firstName: string; lastName: string };
  createdAt: string;
}

interface Department {
  _id: string;
  name: string;
  code: string;
  isActive: boolean;
}

const emptyForm = {
  jobTitle: "",
  departmentId: "",
  employmentType: "FULL_TIME",
  experienceLevel: "ENTRY",
  location: "",
  salaryMin: "",
  salaryMax: "",
  description: "",
  requirementsText: "",
  status: "OPEN",
};

const statusVariants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  OPEN: "default",
  IN_PROGRESS: "secondary",
  CLOSED: "destructive",
  ON_HOLD: "outline",
};

const employmentTypeVariants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  FULL_TIME: "default",
  PART_TIME: "secondary",
  CONTRACT: "outline",
  INTERNSHIP: "secondary",
};

function splitLines(value: string): string[] {
  return value
    .split("\n")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export default function RecruitmentPage() {
  const [recruitments, setRecruitments] = useState<Recruitment[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRec, setEditingRec] = useState<Recruitment | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchRecruitments = useCallback(async () => {
    try {
      const response = await apiClient.get("/recruitment", {
        params: { search, limit: 100 },
      });
      setRecruitments(response.data.data.items);
    } catch (error) {
      console.error("Failed to fetch job postings:", error);
    } finally {
      setLoading(false);
    }
  }, [search]);

  const fetchDepartments = useCallback(async () => {
    try {
      const response = await apiClient.get("/departments", {
        params: { limit: 100 },
      });
      const data = response.data.data;
      setDepartments(data.departments ?? data.items ?? []);
    } catch (error) {
      console.error("Failed to fetch departments:", error);
    }
  }, []);

  useEffect(() => {
    fetchRecruitments();
  }, [fetchRecruitments]);

  useEffect(() => {
    fetchDepartments();
  }, [fetchDepartments]);

  const openCreate = () => {
    setEditingRec(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (rec: Recruitment) => {
    setEditingRec(rec);
    setForm({
      jobTitle: rec.jobTitle,
      departmentId: rec.departmentId?._id || "",
      employmentType: rec.employmentType,
      experienceLevel: rec.experienceLevel,
      location: rec.location,
      salaryMin: rec.salaryRange?.min != null ? String(rec.salaryRange.min) : "",
      salaryMax: rec.salaryRange?.max != null ? String(rec.salaryRange.max) : "",
      description: rec.description,
      requirementsText: (rec.requirements || []).join("\n"),
      status: rec.status,
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        jobTitle: form.jobTitle,
        departmentId: form.departmentId,
        employmentType: form.employmentType,
        experienceLevel: form.experienceLevel,
        location: form.location,
        salaryRange: {
          min: form.salaryMin ? Number(form.salaryMin) : 0,
          max: form.salaryMax ? Number(form.salaryMax) : 0,
        },
        description: form.description,
        requirements: splitLines(form.requirementsText),
        status: form.status,
      };
      if (editingRec) {
        await apiClient.put(`/recruitment/${editingRec._id}`, payload);
      } else {
        await apiClient.post("/recruitment", payload);
      }
      setDialogOpen(false);
      fetchRecruitments();
    } catch (error) {
      console.error("Failed to save job posting:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await apiClient.delete(`/recruitment/${deleteId}`);
      setDeleteId(null);
      fetchRecruitments();
    } catch (error) {
      console.error("Failed to delete job posting:", error);
    }
  };

  const formatSalary = (min: number, max: number) => {
    if (!min && !max) return "Salary not disclosed";
    if (min === max) return `$${min.toLocaleString()}`;
    return `$${min.toLocaleString()} - $${max.toLocaleString()}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Recruitment</h1>
          <p className="text-muted-foreground">
            Manage job postings and hiring workflow
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Add Job Posting
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search job postings..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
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
              {recruitments.map((rec, index) => (
                <motion.div
                  key={rec._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="p-4 border rounded-lg hover:bg-muted/50"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <div className="p-2 bg-primary/10 rounded-lg">
                        <Briefcase className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <div className="font-medium text-lg">{rec.jobTitle}</div>
                        <div className="text-sm text-muted-foreground">
                          {rec.departmentId?.name}
                        </div>
                        <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {rec.location}
                        </div>
                        <div className="text-sm text-muted-foreground mt-1">
                          {formatSalary(rec.salaryRange?.min, rec.salaryRange?.max)} •{" "}
                          {rec.experienceLevel} • Posted {formatDate(rec.createdAt)}
                        </div>
                        <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                          {rec.description}
                        </p>
                        {rec.requirements.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {rec.requirements.slice(0, 3).map((req, i) => (
                              <span
                                key={i}
                                className="text-xs bg-muted px-2 py-0.5 rounded-full"
                              >
                                {req}
                              </span>
                            ))}
                            {rec.requirements.length > 3 && (
                              <span className="text-xs text-muted-foreground px-1 py-0.5">
                                +{rec.requirements.length - 3} more
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={employmentTypeVariants[rec.employmentType] || "default"}>
                        {rec.employmentType.replace(/_/g, " ")}
                      </Badge>
                      <Badge variant={statusVariants[rec.status] || "default"}>
                        {rec.status.replace(/_/g, " ")}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => openEdit(rec)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setDeleteId(rec._id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </motion.div>
              ))}
              {recruitments.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  No job postings found
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingRec ? "Edit Job Posting" : "Add New Job Posting"}
            </DialogTitle>
            <DialogDescription>
              {editingRec
                ? "Update the job posting details below."
                : "Fill in the details to create a new job posting."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="jobTitle">Job Title</Label>
                <Input
                  id="jobTitle"
                  value={form.jobTitle}
                  onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
                  placeholder="e.g. Senior Frontend Developer"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="departmentId">Department</Label>
                <Select
                  value={form.departmentId}
                  onValueChange={(value) => setForm({ ...form, departmentId: value || "" })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((dept) => (
                      <SelectItem key={dept._id} value={dept._id}>
                        {dept.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="employmentType">Employment Type</Label>
                <Select
                  value={form.employmentType}
                  onValueChange={(value) => setForm({ ...form, employmentType: value || "" })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FULL_TIME">Full Time</SelectItem>
                    <SelectItem value="PART_TIME">Part Time</SelectItem>
                    <SelectItem value="CONTRACT">Contract</SelectItem>
                    <SelectItem value="INTERNSHIP">Internship</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="experienceLevel">Experience Level</Label>
                <Select
                  value={form.experienceLevel}
                  onValueChange={(value) => setForm({ ...form, experienceLevel: value || "" })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ENTRY">Entry Level</SelectItem>
                    <SelectItem value="JUNIOR">Junior</SelectItem>
                    <SelectItem value="MID">Mid Level</SelectItem>
                    <SelectItem value="SENIOR">Senior</SelectItem>
                    <SelectItem value="LEAD">Lead</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="location">Location</Label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="location"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="e.g. Remote"
                    className="pl-9"
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="salaryMin">Min Salary</Label>
                <Input
                  id="salaryMin"
                  type="number"
                  value={form.salaryMin}
                  onChange={(e) => setForm({ ...form, salaryMin: e.target.value })}
                  placeholder="0"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="salaryMax">Max Salary</Label>
                <Input
                  id="salaryMax"
                  type="number"
                  value={form.salaryMax}
                  onChange={(e) => setForm({ ...form, salaryMax: e.target.value })}
                  placeholder="0"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="status">Status</Label>
              <Select
                value={form.status}
                onValueChange={(value) => setForm({ ...form, status: value || "OPEN" })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="OPEN">Open</SelectItem>
                  <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                  <SelectItem value="CLOSED">Closed</SelectItem>
                  <SelectItem value="ON_HOLD">On Hold</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Job description..."
                rows={4}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="requirementsText">Requirements (one per line)</Label>
              <Textarea
                id="requirementsText"
                value={form.requirementsText}
                onChange={(e) => setForm({ ...form, requirementsText: e.target.value })}
                placeholder={"e.g.\n3+ years of React experience\nBachelor's degree in CS"}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : editingRec ? "Save Changes" : "Create Posting"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Job Posting</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this job posting? This action cannot be undone.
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
