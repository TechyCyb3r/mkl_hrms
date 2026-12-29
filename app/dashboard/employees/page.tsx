"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  Plus,
  Search,
  Loader2,
  Eye,
  Trash2,
  Ban,
  CheckCircle,
  MoreHorizontal,
  Pencil,
  Filter,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ProfileImage } from "@/components/ui/profile-image";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import apiClient from "@/lib/api-client";
import { formatDate, getInitials, getFullName, formatCurrency } from "@/utils/format";
import { UserRole } from "@/constants/role";

interface Employee {
  _id: string;
  employeeId: string;
  userId: {
    firstName: string;
    lastName: string;
    email: string;
    profileImage?: string;
    role?: UserRole;
  } | null;
  departmentId: {
    _id?: string;
    name: string;
    code: string;
  };
  managerId?: string;
  designation: string;
  employmentType?: string;
  employmentStage?: string;
  probationEndDate?: string;
  joiningDate: string;
  salary: number;
  monthlyBonus?: number;
  attendanceBonus?: number;
  status: string;
  phone?: string;
  address?: string;
  emergencyContact?: string;
  dateOfBirth?: string;
  gender?: string;
}

interface Department {
  _id: string;
  name: string;
  code: string;
}

const emptyForm = {
  firstName: "",
  lastName: "",
  email: "",
  role: UserRole.EMPLOYEE as UserRole.EMPLOYEE | UserRole.USER_EMPLOYEE | "",
  departmentId: "",
  managerId: "",
  designation: "",
  employmentType: "FULL_TIME",
  employmentStage: "ONBOARDING",
  probationEndDate: "",
  joiningDate: "",
  salary: "",
  monthlyBonus: "0",
  attendanceBonus: "0",
  phone: "",
  address: "",
  emergencyContact: "",
  dateOfBirth: "",
  gender: "",
};

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [viewEmployee, setViewEmployee] = useState<Employee | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchEmployees = useCallback(async () => {
    try {
      const response = await apiClient.get("/employees", {
        params: { limit: 100, page: 1 },
      });
      const firstPage = response.data.data;
      const remainingPages = Number(firstPage.pagination?.totalPages || 1) > 1
        ? await Promise.all(Array.from({ length: Number(firstPage.pagination.totalPages) - 1 }, (_, index) => apiClient.get("/employees", { params: { limit: 100, page: index + 2 } })))
        : [];
      setEmployees([...(firstPage.items || []), ...remainingPages.flatMap((page) => page.data.data.items || [])]);
    } catch {
      toast.error("Failed to fetch employees.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(fetchEmployees, 300);
    return () => clearTimeout(timer);
  }, [fetchEmployees]);

  const fetchDepartments = useCallback(async () => {
    try {
      const response = await apiClient.get("/departments", {
        params: { limit: 100 },
      });
      const data = response.data.data;
      setDepartments(data.departments ?? data.items ?? []);
    } catch {
      // Silently fail — departments will show empty
    }
  }, []);

  useEffect(() => {
    fetchDepartments();
  }, [fetchDepartments]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const payload = {
      firstName: form.firstName,
      lastName: form.lastName,
      email: form.email,
      ...(editId ? (form.role ? { role: form.role } : {}) : { role: form.role || UserRole.EMPLOYEE }),
      departmentId: form.departmentId,
      ...(editId ? { managerId: form.managerId } : form.managerId ? { managerId: form.managerId } : {}),
      designation: form.designation,
      employmentType: form.employmentType,
      employmentStage: form.employmentStage,
      probationEndDate: form.probationEndDate || undefined,
      joiningDate: form.joiningDate,
      salary: Number(form.salary),
      monthlyBonus: Number(form.monthlyBonus),
      attendanceBonus: Number(form.attendanceBonus),
      phone: form.phone || undefined,
      address: form.address || undefined,
      emergencyContact: form.emergencyContact || undefined,
      dateOfBirth: form.dateOfBirth || undefined,
      gender: form.gender ? (form.gender as "MALE" | "FEMALE" | "OTHER") : undefined,
    };

    try {
      if (editId) {
        await apiClient.put(`/employees/${editId}`, payload);
        toast.success("Employee updated successfully.");
      } else {
        await apiClient.post("/employees", payload);
        toast.success("Employee created. Credentials sent to their email.");
      }
      setIsOpen(false);
      setEditId(null);
      setForm(emptyForm);
      fetchEmployees();
    } catch {
      toast.error(editId ? "Failed to update employee." : "Failed to create employee.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (employee: Employee) => {
    if (!employee.userId) {
      toast.error("This employee record has no linked account, so its profile cannot be edited.");
      return;
    }
    setEditId(employee._id);
    setForm({
      firstName: employee.userId.firstName,
      lastName: employee.userId.lastName,
      email: employee.userId.email,
      role: employee.userId.role === UserRole.USER_EMPLOYEE ? UserRole.USER_EMPLOYEE : employee.userId.role === UserRole.EMPLOYEE ? UserRole.EMPLOYEE : "",
      departmentId: typeof employee.departmentId === "string" ? employee.departmentId : (employee.departmentId._id || ""),
      managerId: typeof employee.managerId === "string" ? employee.managerId : "",
      designation: employee.designation,
      employmentType: employee.employmentType || "FULL_TIME",
      employmentStage: employee.employmentStage || "ONBOARDING",
      probationEndDate: employee.probationEndDate ? employee.probationEndDate.slice(0, 10) : "",
      joiningDate: employee.joiningDate ? employee.joiningDate.slice(0, 10) : "",
      salary: String(employee.salary),
      monthlyBonus: String(employee.monthlyBonus ?? 0),
      attendanceBonus: String(employee.attendanceBonus ?? 0),
      phone: employee.phone || "",
      address: employee.address || "",
      emergencyContact: employee.emergencyContact || "",
      dateOfBirth: employee.dateOfBirth ? employee.dateOfBirth.slice(0, 10) : "",
      gender: employee.gender || "",
    });
    setIsOpen(true);
  };

  const handleToggleStatus = async (employee: Employee) => {
    try {
      const newStatus = employee.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
      await apiClient.put(`/employees/${employee._id}`, { status: newStatus });
      toast.success(
        newStatus === "ACTIVE"
          ? "Employee activated successfully."
          : "Employee deactivated successfully."
      );
      setViewEmployee(null);
      fetchEmployees();
    } catch {
      toast.error("Failed to update employee status.");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiClient.delete(`/employees/${deleteTarget._id}`);
      toast.success("Employee deleted successfully.");
      setDeleteTarget(null);
      fetchEmployees();
    } catch {
      toast.error("Failed to delete employee.");
    } finally {
      setDeleting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      ACTIVE: "default",
      INACTIVE: "secondary",
      ON_LEAVE: "outline",
      TERMINATED: "destructive",
    };
    return <Badge variant={variants[status] || "default"}>{status}</Badge>;
  };

  const isActive = (status: string) => status === "ACTIVE";

  const visibleEmployees = employees.filter((employee) =>
    (!statusFilter || employee.status === statusFilter) &&
    (!departmentFilter || employee.departmentId?._id === departmentFilter) &&
    (!search || `${employee.userId?.firstName || ""} ${employee.userId?.lastName || ""} ${employee.employeeId} ${employee.userId?.email || ""} ${employee.designation || ""}`.toLowerCase().includes(search.toLowerCase())),
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Employees</h1>
          <p className="text-muted-foreground">
            Manage your workforce and employee information
          </p>
        </div>
        <Button onClick={() => setIsOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Employee
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-2">
              <div className="min-w-0"><h2 className="truncate text-lg font-semibold">Employee Directory ({visibleEmployees.length})</h2><p className="text-xs text-muted-foreground">View and manage all employees</p></div>
            </div>
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search employees..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <select aria-label="Filter employees by status" className="h-10 rounded-lg border bg-background px-3 text-sm" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">All statuses</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option><option value="ON_LEAVE">On leave</option><option value="TERMINATED">Terminated</option></select>
            <select aria-label="Filter employees by department" className="h-10 rounded-lg border bg-background px-3 text-sm" value={departmentFilter} onChange={(event) => setDepartmentFilter(event.target.value)}><option value="">All departments</option>{departments.map((department) => <option key={department._id} value={department._id}>{department.name}</option>)}</select>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : visibleEmployees.length === 0 ? <div className="py-12 text-center text-muted-foreground">No employees found.</div> : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Employee ID</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Designation</TableHead>
                  <TableHead>Joining Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleEmployees.map((employee, index) => (
                  <motion.tr
                    key={employee._id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="group hover:bg-muted/50"
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <ProfileImage
                          src={employee.userId?.profileImage}
                          firstName={employee.userId?.firstName || ""}
                          lastName={employee.userId?.lastName || ""}
                          fallback="initials"
                        />
                        <div>
                          <Link href={`/dashboard/employee-file/${employee._id}?module=profile`} className="font-medium text-primary hover:underline">
                            {employee.userId
                              ? getFullName(employee.userId.firstName, employee.userId.lastName)
                              : "Account not linked"}
                          </Link>
                          <div className="text-sm text-muted-foreground">
                            {employee.userId?.email || employee.employeeId}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {employee.employeeId}
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{employee.departmentId.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {employee.departmentId.code}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{employee.designation}</TableCell>
                    <TableCell>{formatDate(employee.joiningDate)}</TableCell>
                    <TableCell>{getStatusBadge(employee.status)}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger className="flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-accent focus:outline-none">
                          <MoreHorizontal className="h-4 w-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuGroup>
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => setViewEmployee(employee)}>
                              <Eye className="h-4 w-4" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleEdit(employee)}>
                              <Pencil className="h-4 w-4" />
                              Edit Details
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleToggleStatus(employee)}
                            >
                              {isActive(employee.status) ? (
                                <>
                                  <Ban className="h-4 w-4" />
                                  Deactivate
                                </>
                              ) : (
                                <>
                                  <CheckCircle className="h-4 w-4" />
                                  Activate
                                </>
                              )}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              variant="destructive"
                              onClick={() => setDeleteTarget(employee)}
                            >
                              <Trash2 className="h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </motion.tr>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* View Employee Dialog */}
      <Dialog open={Boolean(viewEmployee)} onOpenChange={(open) => !open && setViewEmployee(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Employee Details</DialogTitle>
            <DialogDescription>
              Complete employee information
            </DialogDescription>
          </DialogHeader>

          {viewEmployee && (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <ProfileImage
                  src={viewEmployee.userId?.profileImage}
                  firstName={viewEmployee.userId?.firstName || ""}
                  lastName={viewEmployee.userId?.lastName || ""}
                  className="h-14 w-14"
                  fallback="initials"
                />
                <div>
                  <div className="text-lg font-semibold">
                    {viewEmployee.userId
                      ? getFullName(viewEmployee.userId.firstName, viewEmployee.userId.lastName)
                      : "Account not linked"}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-sm text-muted-foreground font-mono">
                      {viewEmployee.employeeId}
                    </span>
                    {getStatusBadge(viewEmployee.status)}
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="p-3 border rounded-lg">
                  <div className="text-sm text-muted-foreground">Email</div>
                  <div className="font-medium break-all">{viewEmployee.userId?.email || "No linked account"}</div>
                </div>
                <div className="p-3 border rounded-lg">
                  <div className="text-sm text-muted-foreground">Phone</div>
                  <div className="font-medium">{viewEmployee.phone || "Not provided"}</div>
                </div>
                <div className="p-3 border rounded-lg">
                  <div className="text-sm text-muted-foreground">Department</div>
                  <div className="font-medium">
                    {viewEmployee.departmentId.name} ({viewEmployee.departmentId.code})
                  </div>
                </div>
                <div className="p-3 border rounded-lg">
                </div>
                <div className="p-3 border rounded-lg">
                  <div className="text-sm text-muted-foreground">Designation</div>
                  <div className="font-medium">{viewEmployee.designation}</div>
                </div>
                <div className="p-3 border rounded-lg">
                  <div className="text-sm text-muted-foreground">Employment</div>
                  <div className="font-medium">{(viewEmployee.employmentType || "FULL_TIME").replace(/_/g, " ")} · {(viewEmployee.employmentStage || "ONBOARDING").replace(/_/g, " ")}</div>
                </div>
                <div className="p-3 border rounded-lg">
                  <div className="text-sm text-muted-foreground">Joining Date</div>
                  <div className="font-medium">{formatDate(viewEmployee.joiningDate)}</div>
                </div>
                <div className="p-3 border rounded-lg">
                  <div className="text-sm text-muted-foreground">Annual Salary</div>
                  <div className="font-medium">{formatCurrency(viewEmployee.salary)}</div>
                </div>
                {viewEmployee.dateOfBirth && (
                  <div className="p-3 border rounded-lg">
                    <div className="text-sm text-muted-foreground">Date of Birth</div>
                    <div className="font-medium">{formatDate(viewEmployee.dateOfBirth)}</div>
                  </div>
                )}
                {viewEmployee.gender && (
                  <div className="p-3 border rounded-lg">
                    <div className="text-sm text-muted-foreground">Gender</div>
                    <div className="font-medium">{viewEmployee.gender}</div>
                  </div>
                )}
                {viewEmployee.emergencyContact && (
                  <div className="p-3 border rounded-lg sm:col-span-2">
                    <div className="text-sm text-muted-foreground">Emergency Contact</div>
                    <div className="font-medium">{viewEmployee.emergencyContact}</div>
                  </div>
                )}
                {viewEmployee.address && (
                  <div className="p-3 border rounded-lg sm:col-span-2">
                    <div className="text-sm text-muted-foreground">Address</div>
                    <div className="font-medium">{viewEmployee.address}</div>
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setViewEmployee(null)}
                >
                  Close
                </Button>
                <Button
                  variant={isActive(viewEmployee.status) ? "outline" : "default"}
                  onClick={() => handleToggleStatus(viewEmployee)}
                >
                  {isActive(viewEmployee.status) ? "Deactivate" : "Activate"}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Employee</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              {deleteTarget
                ? deleteTarget.userId
                  ? getFullName(deleteTarget.userId.firstName, deleteTarget.userId.lastName)
                  : deleteTarget.employeeId
                : ""}
              ? This will deactivate their account permanently.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Employee Dialog */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-2xl">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>{editId ? "Edit Employee" : "Add Employee"}</DialogTitle>
              <DialogDescription>
                {editId
                  ? "Update employee details."
                  : "Fill in the employee details. Employee ID and temporary credentials will be auto-generated and sent to their email."}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto pr-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name *</Label>
                  <Input
                    id="firstName"
                    placeholder="e.g. John"
                    value={form.firstName}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name *</Label>
                  <Input
                    id="lastName"
                    placeholder="e.g. Doe"
                    value={form.lastName}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Work Email *</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="e.g. john.doe@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>

              {form.role && <div className="space-y-2">
                <Label htmlFor="employeeAccess">Account Access</Label>
                <select id="employeeAccess" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as UserRole.EMPLOYEE | UserRole.USER_EMPLOYEE })} className="flex h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
                  <option value={UserRole.EMPLOYEE}>Limited Employee</option>
                  <option value={UserRole.USER_EMPLOYEE}>User Employee · HR access</option>
                </select>
                <p className="text-xs text-muted-foreground">You can change this access later by editing the employee profile.</p>
              </div>}

              <div className="space-y-2">
                <Label htmlFor="managerId">Reports To</Label>
                <select id="managerId" value={form.managerId} onChange={(e) => setForm({ ...form, managerId: e.target.value })} className="flex h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
                  <option value="">No manager assigned</option>
                  {employees.filter((candidate) => candidate._id !== editId).map((candidate) => (
                    <option key={candidate._id} value={candidate._id}>
                      {candidate.userId
                        ? `${candidate.userId.firstName} ${candidate.userId.lastName} (${candidate.employeeId})`
                        : `${candidate.employeeId} (account not linked)`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="employmentType">Employment Type</Label>
                  <select id="employmentType" value={form.employmentType} onChange={(e) => setForm({ ...form, employmentType: e.target.value })} className="flex h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
                    <option value="FULL_TIME">Full Time</option><option value="PART_TIME">Part Time</option><option value="CONTRACT">Contract</option><option value="INTERNSHIP">Internship</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="employmentStage">Lifecycle Stage</Label>
                  <select id="employmentStage" value={form.employmentStage} onChange={(e) => setForm({ ...form, employmentStage: e.target.value })} className="flex h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
                    <option value="ONBOARDING">Onboarding</option><option value="PROBATION">Probation</option><option value="CONFIRMED">Confirmed</option><option value="NOTICE_PERIOD">Notice Period</option>{editId && <option value="EXITED">Exited</option>}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="probationEndDate">Probation End Date</Label>
                  <Input id="probationEndDate" type="date" value={form.probationEndDate} onChange={(e) => setForm({ ...form, probationEndDate: e.target.value })} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="departmentId">Department *</Label>
                  <select
                    id="departmentId"
                    value={form.departmentId}
                    onChange={(e) => {
                      const deptId = e.target.value;
                      setForm({
                        ...form,
                        departmentId: deptId,
                        designation: "",
                      });
                    }}
                    required
                    className="flex h-8 w-full rounded-lg border border-slate-200 bg-white/60 px-3 py-1.5 text-sm font-medium text-slate-900 shadow-sm shadow-slate-900/5 backdrop-blur-xl backdrop-saturate-150 outline-none transition-colors focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="">Select department</option>
                    {departments.map((dept) => (
                      <option key={dept._id} value={dept._id}>
                        {dept.name} ({dept.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="designation">Designation *</Label>
                  <Input
                    id="designation"
                    placeholder={form.departmentId ? "e.g. Software Engineer" : "Select department first"}
                    value={form.designation}
                    onChange={(e) => setForm({ ...form, designation: e.target.value })}
                    required
                    disabled={!form.departmentId}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="joiningDate">Joining Date *</Label>
                  <Input
                    id="joiningDate"
                    type="date"
                    value={form.joiningDate}
                    onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="salary">Salary (Annual) *</Label>
                  <Input
                    id="salary"
                    type="number"
                    placeholder="e.g. 600000"
                    min="0"
                    value={form.salary}
                    onChange={(e) => setForm({ ...form, salary: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="monthlyBonus">Monthly Bonus</Label>
                  <Input id="monthlyBonus" type="number" min="0" value={form.monthlyBonus} onChange={(e) => setForm({ ...form, monthlyBonus: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="attendanceBonus">Full Attendance Bonus</Label>
                  <Input id="attendanceBonus" type="number" min="0" value={form.attendanceBonus} onChange={(e) => setForm({ ...form, attendanceBonus: e.target.value })} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="dateOfBirth">Date of Birth</Label>
                  <Input
                    id="dateOfBirth"
                    type="date"
                    value={form.dateOfBirth}
                    onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gender">Gender</Label>
                  <select
                    id="gender"
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value })}
                    className="flex h-8 w-full rounded-lg border border-slate-200 bg-white/60 px-3 py-1.5 text-sm font-medium text-slate-900 shadow-sm shadow-slate-900/5 backdrop-blur-xl backdrop-saturate-150 outline-none transition-colors focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="">Select gender</option>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    placeholder="e.g. +91 98765 43210"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emergencyContact">Emergency Contact</Label>
                  <Input
                    id="emergencyContact"
                    placeholder="Name & phone"
                    value={form.emergencyContact}
                    onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  placeholder="e.g. 123 Main Street, City"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsOpen(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {editId ? "Save Changes" : "Create Employee"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
