"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Plus, CheckSquare, Pencil, Trash2, Loader2, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import axios from "axios";
import apiClient from "@/lib/api-client";
import { useAuthStore } from "@/store/auth-store";
import { EmployeeRecordFolders, EmployeeFolderPerson } from "@/components/dashboard/employee-record-folders";

interface Task {
  _id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  dueDate: string;
  assignedTo: { _id: string; firstName: string; lastName: string };
  createdAt: string;
  statusHistory?: { _id: string; status: string; changedAt: string; changedBy?: { firstName?: string; lastName?: string } | string }[];
  extensionRequests?: {
    _id: string;
    requestedDueDate: string;
    reason: string;
    status: "PENDING" | "APPROVED" | "REJECTED";
    requestedAt: string;
    requestedBy?: { firstName?: string; lastName?: string } | string;
    reviewedAt?: string;
    reviewedBy?: { firstName?: string; lastName?: string } | string;
    reviewNote?: string;
  }[];
}

interface Employee {
  _id: string;
  employeeId: string;
  userId: { _id: string; firstName: string; lastName: string; email: string };
}

const emptyForm = {
  title: "",
  description: "",
  assignedTo: "",
  dueDate: "",
  priority: "MEDIUM",
  status: "TODO",
};

export default function TasksPage() {
  const { user } = useAuthStore();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [extensionTask, setExtensionTask] = useState<Task | null>(null);
  const [requestedDueDate, setRequestedDueDate] = useState("");
  const [extensionReason, setExtensionReason] = useState("");
  const [extensionSubmitting, setExtensionSubmitting] = useState(false);
  const [reviewingRequestId, setReviewingRequestId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");

  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN" || user?.role === "HR";
  const filteredTasks = tasks.filter((task) => !priorityFilter || task.priority === priorityFilter);
  const taskFolderEmployees: EmployeeFolderPerson[] = employees.map((employee) => ({
    _id: employee._id,
    employeeId: employee.employeeId || employee._id,
    userId: employee.userId,
  }));

  const fetchTasks = useCallback(async () => {
    try {
      const response = await apiClient.get("/tasks", {
        params: { limit: 100, page: 1, ...(statusFilter ? { status: statusFilter } : {}) },
      });
      const firstPage = response.data.data;
      const remainingPages = await Promise.all(Array.from({ length: Math.max(0, Number(firstPage.pagination?.totalPages || 1) - 1) }, (_, index) =>
        apiClient.get("/tasks", { params: { limit: 100, page: index + 2, ...(statusFilter ? { status: statusFilter } : {}) } })
      ));
      setTasks([...(firstPage.items || []), ...remainingPages.flatMap((page) => page.data.data.items || [])]);
    } catch (error) {
      console.error("Failed to fetch tasks:", error);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  const fetchEmployees = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const response = await apiClient.get("/employees", { params: { limit: 100, page: 1 } });
      const firstPage = response.data.data;
      const remainingPages = await Promise.all(Array.from({ length: Math.max(0, Number(firstPage.pagination?.totalPages || 1) - 1) }, (_, index) => apiClient.get("/employees", { params: { limit: 100, page: index + 2 } })));
      setEmployees([...(firstPage.items || []), ...remainingPages.flatMap((page) => page.data.data.items || [])]);
    } catch {
      // Silently fail
    }
  }, [isAdmin]);

  useEffect(() => {
    const timer = setTimeout(() => void fetchTasks(), 0);
    return () => clearTimeout(timer);
  }, [fetchTasks]);

  useEffect(() => {
    const timer = setTimeout(() => void fetchEmployees(), 0);
    return () => clearTimeout(timer);
  }, [fetchEmployees]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (task: Task) => {
    setEditingId(task._id);
    setForm({
      title: task.title,
      description: task.description || "",
      assignedTo: typeof task.assignedTo === "string" ? task.assignedTo : (task.assignedTo?._id || ""),
      dueDate: task.dueDate ? String(task.dueDate).slice(0, 10) : "",
      priority: task.priority,
      status: task.status,
    });
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        description: form.description || undefined,
        assignedTo: form.assignedTo,
        dueDate: form.dueDate,
        priority: form.priority,
        status: form.status,
      };
      if (editingId) {
        await apiClient.put(`/tasks/${editingId}`, payload);
        toast.success("Task updated successfully.");
      } else {
        await apiClient.post("/tasks", payload);
        toast.success("Task created successfully.");
      }
      setDialogOpen(false);
      setForm(emptyForm);
      fetchTasks();
    } catch {
      toast.error(editingId ? "Failed to update task." : "Failed to create task.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await apiClient.delete(`/tasks/${deleteId}`);
      toast.success("Task deleted successfully.");
      setDeleteId(null);
      fetchTasks();
    } catch {
      toast.error("Failed to delete task.");
    }
  };

  const changeStatus = async (task: Task, status: "TODO" | "DONE") => {
    try {
      await apiClient.patch(`/tasks/${task._id}/status`, { status });
      toast.success(status === "DONE" ? "Task marked done." : "Task marked undone.");
      await fetchTasks();
    } catch (error: unknown) {
      toast.error(axios.isAxiosError<{ message?: string }>(error) ? error.response?.data?.message || "Could not update task status." : "Could not update task status.");
    }
  };

  const openExtensionRequest = (task: Task) => {
    const nextDay = new Date(task.dueDate);
    nextDay.setDate(nextDay.getDate() + 1);
    setRequestedDueDate(nextDay.toISOString().slice(0, 10));
    setExtensionReason("");
    setExtensionTask(task);
  };

  const submitExtensionRequest = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!extensionTask) return;
    setExtensionSubmitting(true);
    try {
      await apiClient.post(`/tasks/${extensionTask._id}/extensions`, { requestedDueDate, reason: extensionReason });
      toast.success("Deadline extension request sent to your admin.");
      setExtensionTask(null);
      await fetchTasks();
    } catch (error: unknown) {
      toast.error(axios.isAxiosError<{ message?: string }>(error) ? error.response?.data?.message || "Could not send deadline extension request." : "Could not send deadline extension request.");
    } finally {
      setExtensionSubmitting(false);
    }
  };

  const reviewExtension = async (task: Task, requestId: string, status: "APPROVED" | "REJECTED") => {
    setReviewingRequestId(requestId);
    try {
      await apiClient.patch(`/tasks/${task._id}/extensions`, { requestId, status });
      toast.success(status === "APPROVED" ? "New deadline approved." : "Deadline request declined.");
      await fetchTasks();
    } catch (error: unknown) {
      toast.error(axios.isAxiosError<{ message?: string }>(error) ? error.response?.data?.message || "Could not review the request." : "Could not review the request.");
    } finally {
      setReviewingRequestId(null);
    }
  };

  const actorName = (actor?: { firstName?: string; lastName?: string } | string) => {
    if (!actor) return "Unknown user";
    if (typeof actor === "string") return "Account";
    return `${actor.firstName || ""} ${actor.lastName || ""}`.trim() || "Account";
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      TODO: "secondary",
      IN_PROGRESS: "default",
      REVIEW: "outline",
      DONE: "default",
    };
    const label = !isAdmin ? (status === "DONE" ? "Work done" : "Pending") : status.replace(/_/g, " ");
    return <Badge variant={variants[status] || "default"}>{label}</Badge>;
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
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Tasks</h1>
          <p className="text-muted-foreground">
            Manage and track employee tasks
          </p>
        </div>
        {isAdmin && (
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4 mr-2" />
            New Task
          </Button>
        )}
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>{statusFilter === "DONE" ? "Completed Tasks" : statusFilter ? `${statusFilter.replace(/_/g, " ")} Tasks` : "All Tasks"}</CardTitle>
          <div className="flex flex-wrap items-center gap-2"><label className="text-sm text-muted-foreground">Status
            <select aria-label="Filter tasks by status" className="ml-2 h-9 rounded-md border bg-background px-3 text-foreground" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="">All tasks</option>
              <option value="TODO">To do</option>
              <option value="IN_PROGRESS">In progress</option>
              <option value="REVIEW">Under review</option>
              <option value="DONE">Completed</option>
            </select>
          </label><label className="text-sm text-muted-foreground">Priority<select aria-label="Filter tasks by priority" className="ml-2 h-9 rounded-md border bg-background px-3 text-foreground" value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}><option value="">All priorities</option><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option><option value="URGENT">Urgent</option></select></label></div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          ) : isAdmin ? (
            <EmployeeRecordFolders
              employees={taskFolderEmployees}
              records={filteredTasks}
              getEmployeeId={(task) => employees.find((employee) => employee.userId?._id === task.assignedTo?._id)?._id}
              getRecordSearchText={(task) => `${task.title} ${task.description} ${task.status} ${task.priority} ${task.assignedTo?.firstName || ""} ${task.assignedTo?.lastName || ""}`}
              recordLabel="tasks"
              emptyRecordText="No tasks assigned to this employee."
              renderRecord={(task) => <div className="flex flex-col gap-3 rounded-lg border bg-white p-4 sm:flex-row sm:items-start sm:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{task.title}</span>{getPriorityBadge(task.priority)}{getStatusBadge(task.status)}</div><p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{task.description || "No description"}</p><p className="mt-2 text-xs text-muted-foreground">Due {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "No due date"} · Created {new Date(task.createdAt).toLocaleDateString()}</p>{task.extensionRequests?.length ? <p className="mt-1 text-xs text-muted-foreground">{task.extensionRequests.length} deadline request(s)</p> : null}</div>{<div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => openEdit(task)}>Edit</Button><Button size="sm" variant="destructive" onClick={() => setDeleteId(task._id)}>Delete</Button></div>}</div>}
            />
          ) : (
            <div className="space-y-3">
              {tasks.map((task, index) => (
                <motion.div
                  key={task._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex flex-col gap-4 rounded-lg border p-4 hover:bg-muted/50 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3 sm:gap-4">
                    <div className="shrink-0 rounded-lg bg-primary/10 p-2">
                      <CheckSquare className="h-5 w-5 text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="break-words font-medium">{task.title}</div>
                      <div className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">
                        {task.description}
                      </div>
                      <div className="mt-1 break-words text-sm text-muted-foreground">
                        Assigned to: {task.assignedTo?.firstName} {task.assignedTo?.lastName} • Due: {new Date(task.dueDate).toLocaleDateString()}
                      </div>
                      <div className="mt-3 min-w-0 rounded-lg border bg-slate-50/70 p-3 text-xs text-slate-700 [overflow-wrap:anywhere]">
                        <div className="font-semibold">Task history</div>
                        {task.statusHistory?.length ? task.statusHistory.map((event) => (
                          <div key={event._id} className="mt-1">
                            {actorName(event.changedBy)} marked it <span className="font-medium">{event.status.replace(/_/g, " ")}</span> on {new Date(event.changedAt).toLocaleString()}
                          </div>
                        )) : <div className="mt-1">Created on {new Date(task.createdAt).toLocaleString()} · Current status: {task.status.replace(/_/g, " ")}</div>}
                        {task.extensionRequests?.map((request) => (
                          <div key={request._id} className="mt-2 border-t pt-2">
                            <div>
                              Deadline request: {actorName(request.requestedBy)} asked for {new Date(request.requestedDueDate).toLocaleDateString()} on {new Date(request.requestedAt).toLocaleString()} ({request.status.toLowerCase()})
                            </div>
                            <div className="mt-0.5 text-slate-500">Reason: {request.reason}</div>
                            {request.reviewedAt && <div className="mt-0.5">Reviewed by {actorName(request.reviewedBy)} on {new Date(request.reviewedAt).toLocaleString()}{request.reviewNote ? ` · ${request.reviewNote}` : ""}</div>}
                            {isAdmin && request.status === "PENDING" && (
                              <div className="mt-2 flex gap-2">
                                <Button size="sm" onClick={() => reviewExtension(task, request._id, "APPROVED")} disabled={reviewingRequestId === request._id}>
                                  {reviewingRequestId === request._id ? "Saving..." : "Approve new deadline"}
                                </Button>
                                <Button size="sm" variant="outline" onClick={() => reviewExtension(task, request._id, "REJECTED")} disabled={reviewingRequestId === request._id}>Decline</Button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:justify-end">
                    {getPriorityBadge(task.priority)}
                    {getStatusBadge(task.status)}
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        aria-label={`Task actions for ${task.title}`}
                        className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border bg-background text-foreground shadow-sm transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <MoreHorizontal className="size-4" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="min-w-52">
                        <DropdownMenuGroup>
                          <DropdownMenuLabel>{isAdmin ? "Manage task" : "Task actions"}</DropdownMenuLabel>
                        </DropdownMenuGroup>
                        <DropdownMenuSeparator />
                        {isAdmin ? (
                          <>
                            <DropdownMenuItem onClick={() => openEdit(task)}>
                              <Pencil className="size-4" /> Edit task
                            </DropdownMenuItem>
                            <DropdownMenuItem variant="destructive" onClick={() => setDeleteId(task._id)}>
                              <Trash2 className="size-4" /> Delete task
                            </DropdownMenuItem>
                          </>
                        ) : (
                          <>
                            <DropdownMenuItem onClick={() => changeStatus(task, task.status === "DONE" ? "TODO" : "DONE")}>
                              <CheckSquare className="size-4" /> {task.status === "DONE" ? "Undo work done" : "Mark work done"}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openExtensionRequest(task)} disabled={task.extensionRequests?.some((request) => request.status === "PENDING")}>
                              <Plus className="size-4" /> {task.extensionRequests?.some((request) => request.status === "PENDING") ? "Deadline request pending" : "Request deadline increase"}
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </motion.div>
              ))}
              {tasks.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  No tasks found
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
              <DialogTitle>{editingId ? "Edit Task" : "New Task"}</DialogTitle>
              <DialogDescription>
                {editingId ? "Update task details." : "Create a new task for an employee."}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Complete project report"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Task description"
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="assignedTo">Assign To *</Label>
                <select
                  id="assignedTo"
                  value={form.assignedTo}
                  onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                  required
                  className="flex h-8 w-full rounded-lg border border-slate-200 bg-white/60 px-3 py-1.5 text-sm font-medium text-slate-900 shadow-sm shadow-slate-900/5 backdrop-blur-xl backdrop-saturate-150 outline-none transition-colors focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="">Select employee</option>
                  {employees.map((emp) => (
                    <option key={emp._id} value={emp.userId?._id || emp._id}>
                      {emp.userId?.firstName} {emp.userId?.lastName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="dueDate">Due Date *</Label>
                  <Input
                    id="dueDate"
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="priority">Priority</Label>
                  <select
                    id="priority"
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value })}
                    className="flex h-8 w-full rounded-lg border border-slate-200 bg-white/60 px-3 py-1.5 text-sm font-medium text-slate-900 shadow-sm shadow-slate-900/5 backdrop-blur-xl backdrop-saturate-150 outline-none transition-colors focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <select
                  id="status"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="flex h-8 w-full rounded-lg border border-slate-200 bg-white/60 px-3 py-1.5 text-sm font-medium text-slate-900 shadow-sm shadow-slate-900/5 backdrop-blur-xl backdrop-saturate-150 outline-none transition-colors focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="TODO">To Do</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="REVIEW">Review</option>
                  <option value="DONE">Done</option>
                </select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {editingId ? "Save Changes" : "Create Task"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(extensionTask)} onOpenChange={(open) => !open && setExtensionTask(null)}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={submitExtensionRequest}>
            <DialogHeader>
              <DialogTitle>Request more time</DialogTitle>
              <DialogDescription>Choose a new deadline and explain why you need an extension. Your admin will review it.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="requestedDueDate">Requested new deadline</Label>
                <Input id="requestedDueDate" type="date" min={extensionTask ? new Date(extensionTask.dueDate).toISOString().slice(0, 10) : undefined} value={requestedDueDate} onChange={(event) => setRequestedDueDate(event.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="extensionReason">Reason</Label>
                <Textarea id="extensionReason" value={extensionReason} onChange={(event) => setExtensionReason(event.target.value)} minLength={5} maxLength={500} placeholder="Explain what is blocking the task" required />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setExtensionTask(null)} disabled={extensionSubmitting}>Cancel</Button>
              <Button type="submit" disabled={extensionSubmitting}>{extensionSubmitting ? "Sending..." : "Send request"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Task</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this task? This action cannot be undone.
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
