"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  FileText,
  Folder,
  Upload,
  Trash2,
  Search,
  ExternalLink,
  Download,
  Printer,
  Loader2,
  CheckCircle2,
  XCircle,
  FileUp,
  Eye,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { formatDate, formatFileSize } from "@/utils/format";
import { useAuthStore } from "@/store/auth-store";
import { UserRole } from "@/constants/role";
import { toast } from "sonner";

const DOC_LABELS: Record<string, string> = {
  TENTH_MARKSHEET: "10th Marksheet",
  TWELFTH_MARKSHEET: "12th Marksheet",
  GRADUATION_MARKSHEET: "Graduation",
  POST_GRADUATION_MARKSHEET: "Post Graduation",
  RESUME: "Resume",
  PROFILE_IMAGE: "Profile Image",
  AADHAR_CARD: "Aadhar Card",
  PAN_CARD: "PAN Card",
  CERTIFICATE: "Certificates",
  EXPERIENCE_LETTER: "Experience",
  OTHER: "Other",
};

const REQUIRED = [
  "TENTH_MARKSHEET",
  "TWELFTH_MARKSHEET",
  "GRADUATION_MARKSHEET",
  "POST_GRADUATION_MARKSHEET",
  "RESUME",
  "PROFILE_IMAGE",
  "AADHAR_CARD",
  "PAN_CARD",
];

const OPTIONAL = ["CERTIFICATE", "EXPERIENCE_LETTER", "OTHER"];

const MAX_FILE_SIZE = 512_000; // 500 KB
const MAX_IMAGE_SIZE = 2_097_152; // 2 MB
const IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/jpg"];

interface DocumentItem {
  _id: string;
  employeeId?: {
    _id: string;
    employeeId: string;
    userId?: { firstName: string; lastName: string };
    designation?: string;
  };
  title: string;
  type: string;
  url?: string;
  publicId?: string;
  size?: number;
  mimeType?: string;
  category?: string;
  isRequired?: boolean;
  createdAt: string;
}

interface Employee {
  _id: string;
  employeeId: string;
  designation?: string;
  userId: { firstName: string; lastName: string };
}

export default function DocumentsPage() {
  const { user, setUser } = useAuthStore();
  const isEmployee = user?.role === UserRole.EMPLOYEE;

  // Reuse a single hook-based page with both views
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadType, setUploadType] = useState("");
  const [uploadEmployee, setUploadEmployee] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DocumentItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const selectedEmployee = employees.find((employee) => employee._id === employeeFilter);
  const employeeFolders = employees.filter((employee) => {
    const fullName = `${employee.userId?.firstName || ""} ${employee.userId?.lastName || ""} ${employee.employeeId} ${employee.designation || ""}`.toLowerCase();
    return !search || fullName.includes(search.toLowerCase());
  });
  const visibleDocuments = documents.filter((document) => !typeFilter || document.type === typeFilter);

  const fetchDocuments = useCallback(async () => {
    try {
      const response = await apiClient.get("/documents", {
        params: { search, limit: 100, employeeId: employeeFilter || undefined },
      });
      setDocuments(response.data.data.items || []);
    } catch (error) {
      console.error("Failed to fetch documents:", error);
      toast.error("Failed to load documents");
    } finally {
      setLoading(false);
    }
  }, [search, employeeFilter]);

  const fetchEmployees = useCallback(async () => {
    try {
      const response = await apiClient.get("/employees", {
        params: { limit: 100 },
      });
      setEmployees(response.data.data.items || []);
    } catch (error) {
      console.error("Failed to fetch employees:", error);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  useEffect(() => {
    if (!isEmployee) fetchEmployees();
  }, [isEmployee, fetchEmployees]);

  const openUpload = (type = "", employeeId = "") => {
    setUploadType(type);
    setUploadEmployee(employeeId);
    setFile(null);
    setFileError("");
    setUploadOpen(true);
    setTimeout(() => fileInputRef.current?.click(), 100);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] || null;
    setFileError("");
    setFile(null);

    if (!selected) return;

    // PROFILE_IMAGE accepts JPG/JPEG/PNG only (not PDF)
    if (uploadType === "PROFILE_IMAGE") {
      if (!IMAGE_MIME_TYPES.includes(selected.type)) {
        setFileError("Only JPG, JPEG and PNG images are allowed for Profile Image.");
        return;
      }
      if (selected.size > MAX_IMAGE_SIZE) {
        setFileError(
          `Image size exceeds 2MB limit. (${(selected.size / 1024 / 1024).toFixed(1)} MB)`
        );
        return;
      }
    } else {
      // All other documents are PDF-only
      if (selected.type !== "application/pdf") {
        setFileError("Only PDF files are allowed.");
        return;
      }
      if (selected.size > MAX_FILE_SIZE) {
        setFileError(
          `File size exceeds 500KB limit. (${(selected.size / 1024).toFixed(0)} KB)`
        );
        return;
      }
    }

    setFile(selected);
  };

  const handleUpload = async () => {
    if (!file) {
      toast.error("Please select a file");
      return;
    }
    if (!uploadType) {
      toast.error("Please select a document type");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("type", uploadType);
      if (uploadEmployee) formData.append("employeeId", uploadEmployee);

      await apiClient.post("/documents/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      toast.success("Document uploaded successfully!");
      setUploadOpen(false);
      setFile(null);
      setUploadType("");
      setUploadEmployee("");
      fetchDocuments();

      // If user uploaded their own PROFILE_IMAGE, refresh the avatar in the header/store immediately
      if (uploadType === "PROFILE_IMAGE" && !uploadEmployee) {
        try {
          const meRes = await apiClient.get("/auth/me");
          if (meRes.data?.data?.user) {
            setUser(meRes.data.data.user);
          } else if (meRes.data?.data) {
            setUser(meRes.data.data);
          }
        } catch {
          console.error("Failed to refresh profile image");
        }
      }
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || "Upload failed. Please try again."
      );
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiClient.delete(`/documents/${deleteTarget._id}`);
      toast.success("Document deleted");
      setDeleteTarget(null);
      fetchDocuments();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Delete failed");
    } finally {
      setDeleting(false);
    }
  };

  const uploadedTypes = new Set(
    documents
      .filter((d) => !isEmployee || (d.employeeId as any)?.userId || true)
      .map((d) => d.type)
  );

  // ============================================================
  // EMPLOYEE VIEW: "My Documents" same as dashboard widget
  // ============================================================
  if (isEmployee) {
    const myDocuments = documents;

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Documents</h1>
          <p className="text-muted-foreground">
            Upload and manage your HR documents — PDFs (max 500KB) & profile
            images (JPG/PNG, max 2MB).
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Required Documents */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-red-600" />
                Required Documents
              </CardTitle>
              <Badge variant="secondary">
                {REQUIRED.filter((t) => uploadedTypes.has(t)).length}/{REQUIRED.length} uploaded
              </Badge>
            </CardHeader>
            <CardContent className="space-y-2">
              {REQUIRED.map((type) => {
                const hasDoc = uploadedTypes.has(type);
                const doc = myDocuments.find((d) => d.type === type);
                return (
                  <div
                    key={type}
                    className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/40 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {hasDoc ? (
                        <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
                      ) : (
                        <XCircle className="h-5 w-5 text-red-400 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">
                          {DOC_LABELS[type]}
                        </div>
                        {doc?.size ? (
                          <div className="text-xs text-muted-foreground">
                            {formatFileSize(doc.size)}{" "}
                            {doc.url && (
                              <button
                                onClick={() => window.open(doc.url, "_blank")}
                                className="text-blue-600 hover:underline ml-1 inline-flex items-center gap-0.5"
                              >
                                View <ExternalLink className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="text-xs text-muted-foreground">
                            {type === "PROFILE_IMAGE"
                              ? "JPG/PNG • Max 2MB"
                              : "PDF • Max 500KB"}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {doc && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => window.open(doc.url, "_blank")}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      )}
                      {doc?.url && <Button variant="ghost" size="icon-sm" title="Download document" onClick={() => { const link = document.createElement("a"); link.href = doc.url!; link.download = doc.title; link.target = "_blank"; link.click(); }}><Download className="h-4 w-4"/></Button>}
                      {doc?.url && <Button variant="ghost" size="icon-sm" title="Print document" onClick={() => { const printWindow = window.open(doc.url, "_blank"); if (printWindow) setTimeout(() => printWindow.print(), 800); }}><Printer className="h-4 w-4"/></Button>}
                      <Button
                        variant={hasDoc ? "outline" : "default"}
                        size="sm"
                        onClick={() => openUpload(type)}
                      >
                        <Upload className="h-3.5 w-3.5 mr-1.5" />
                        {hasDoc ? "Update" : "Upload"}
                      </Button>
                      {doc && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => setDeleteTarget(doc)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Optional Documents */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Optional Documents</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {OPTIONAL.map((type) => {
                const hasDoc = uploadedTypes.has(type);
                const doc = myDocuments.find((d) => d.type === type);
                return (
                  <div
                    key={type}
                    className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/40 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {hasDoc ? (
                        <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
                      ) : (
                        <XCircle className="h-5 w-5 text-gray-300 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">
                          {DOC_LABELS[type]}
                        </div>
                        {doc?.size ? (
                          <div className="text-xs text-muted-foreground">
                            {formatFileSize(doc.size)}{" "}
                            {doc.url && (
                              <button
                                onClick={() => window.open(doc.url, "_blank")}
                                className="text-blue-600 hover:underline ml-1"
                              >
                                View
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="text-xs text-muted-foreground">
                            PDF • Max 500KB
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {doc && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => window.open(doc.url, "_blank")}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      )}
                      <Button
                        variant={hasDoc ? "outline" : "default"}
                        size="sm"
                        onClick={() => openUpload(type)}
                      >
                        <Upload className="h-3.5 w-3.5 mr-1.5" />
                        {hasDoc ? "Update" : "Upload"}
                      </Button>
                      {doc && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => setDeleteTarget(doc)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>

        {/* Upload Dialog */}
        <UploadDialog
          open={uploadOpen}
          onOpenChange={(o) => {
            if (!o && !uploading) setUploadOpen(false);
          }}
          uploadType={uploadType}
          file={file}
          fileError={fileError}
          uploading={uploading}
          onFileChosen={(f) => handleFileSelect({ target: { files: f } } as any)}
          onConfirm={handleUpload}
        />
      </div>
    );
  }

  // ============================================================
  // ADMIN/HR VIEW: All documents + upload for any employee
  // ============================================================
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Documents</h1>
          <p className="text-muted-foreground">Browse employee folders to view, download or print uploaded documents.</p>
        </div>
        <Button onClick={() => openUpload()}>
          <FileUp className="h-4 w-4 mr-2" />
          Add Document
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4 flex-wrap">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={employeeFilter ? "Search this employee’s documents..." : "Search employees..."}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            {employeeFilter && <select aria-label="Filter documents by type" className="h-10 rounded-lg border bg-background px-3 text-sm" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}><option value="">All document types</option>{[...new Set(documents.map((document) => document.type))].sort().map((type) => <option key={type} value={type}>{DOC_LABELS[type] || type}</option>)}</select>}
            {employeeFilter && <Button variant="outline" size="sm" onClick={() => { setEmployeeFilter(""); setSearch(""); }}><ExternalLink className="mr-2 h-4 w-4 rotate-180"/>All employee folders</Button>}
            <Badge variant="secondary">{employeeFilter ? `${visibleDocuments.length} documents` : `${employeeFolders.length} employees`}</Badge>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : !employeeFilter ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {employeeFolders.map((employee) => {
                const count = visibleDocuments.filter((doc) => doc.employeeId?._id === employee._id).length;
                return <Link key={employee._id} href={`/dashboard/employee-file/${employee._id}?module=documents`} className="rounded-xl border p-4 text-left transition hover:border-primary/50 hover:bg-primary/5 hover:shadow-sm">
                  <div className="flex items-start justify-between gap-3"><div className="min-w-0"><div className="truncate font-semibold">{employee.userId?.firstName} {employee.userId?.lastName}</div><div className="mt-1 text-sm text-muted-foreground">{employee.designation || "Employee"}</div></div><Folder className="h-5 w-5 shrink-0 text-primary"/></div>
                  <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground"><span>Employee ID</span><span className="font-medium text-foreground">{employee.employeeId}</span></div>
                  <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground"><span>Uploaded documents</span><Badge variant="secondary">{count}</Badge></div>
                </Link>;
              })}
              {!employeeFolders.length && <div className="col-span-full py-10 text-center text-sm text-muted-foreground">No employees match your search.</div>}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/40 p-3"><div><p className="font-semibold">{selectedEmployee?.userId?.firstName} {selectedEmployee?.userId?.lastName}</p><p className="text-sm text-muted-foreground">{selectedEmployee?.designation} · Employee ID: {selectedEmployee?.employeeId}</p></div><Button size="sm" onClick={() => openUpload("", employeeFilter)}>Add document to folder</Button></div>
              {visibleDocuments.map((doc, index) => (
                <motion.div
                  key={doc._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="p-2 bg-primary/10 rounded-lg shrink-0">
                      <FileText className="h-5 w-5 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-medium truncate">{doc.title}</div>
                      <div className="text-sm text-muted-foreground truncate">
                        {doc.employeeId?.userId?.firstName} {doc.employeeId?.userId?.lastName}
                        {doc.employeeId?.designation
                          ? ` • ${doc.employeeId.designation}`
                          : ""}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {formatDate(doc.createdAt)}
                        {doc.size ? ` • ${formatFileSize(doc.size)}` : ""}
                        <span className="ml-2 inline-block">
                          <Badge
                            variant={
                              doc.category === "REQUIRED"
                                ? "destructive"
                                : "secondary"
                            }
                            className="text-[10px]"
                          >
                            {doc.category === "REQUIRED" ? "Required" : "Optional"}
                          </Badge>
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant="outline" className="hidden sm:inline-flex">
                      {(DOC_LABELS[doc.type] || doc.type.replace(/_/g, " "))}
                    </Badge>
                    {doc.url && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => window.open(doc.url, "_blank")}
                        title="View document"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    )}
                    {doc.url && <Button variant="ghost" size="icon-sm" title="Download document" onClick={() => { const link = document.createElement("a"); link.href = doc.url!; link.download = doc.title; link.target = "_blank"; link.rel = "noopener noreferrer"; link.click(); }}><Download className="h-4 w-4"/></Button>}
                    {doc.url && <Button variant="ghost" size="icon-sm" title="Print document" onClick={() => { const printWindow = window.open(doc.url, "_blank"); if (printWindow) setTimeout(() => printWindow.print(), 800); }}><Printer className="h-4 w-4"/></Button>}
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => openUpload(doc.type, employeeFilter)}
                      title="Replace document"
                    >
                      <Upload className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setDeleteTarget(doc)}
                      title="Delete document"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </motion.div>
              ))}
              {visibleDocuments.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  No documents found
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Upload Dialog */}
      <UploadDialog
        open={uploadOpen}
        onOpenChange={(o) => {
          if (!o && !uploading) setUploadOpen(false);
        }}
        uploadType={uploadType}
        uploadEmployee={uploadEmployee}
        employees={employees}
        onEmployeeChange={setUploadEmployee}
        onTypeChange={setUploadType}
        file={file}
        fileError={fileError}
        uploading={uploading}
        onFileChosen={(f) => handleFileSelect({ target: { files: f } } as any)}
        onConfirm={handleUpload}
        showEmployeeSelect
      />

      {/* Delete Confirmation */}
      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Document</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{deleteTarget?.title}"? This
              action cannot be undone.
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
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============================================================
// Shared Upload Dialog
// ============================================================
function UploadDialog({
  open,
  onOpenChange,
  uploadType,
  uploadEmployee = "",
  employees = [],
  onEmployeeChange,
  onTypeChange,
  file,
  fileError,
  uploading,
  onFileChosen,
  onConfirm,
  showEmployeeSelect = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  uploadType: string;
  uploadEmployee?: string;
  employees?: Employee[];
  onEmployeeChange?: (v: string) => void;
  onTypeChange?: (v: string) => void;
  file: File | null;
  fileError: string;
  uploading: boolean;
  onFileChosen: (files: FileList | null) => void;
  onConfirm: () => void;
  showEmployeeSelect?: boolean;
}) {
  const allTypes = [...REQUIRED, ...OPTIONAL];
  const isProfileImage = uploadType === "PROFILE_IMAGE";
  const acceptAttr = isProfileImage ? "image/jpeg,image/png,image/jpg" : "application/pdf";
  const previewUrl = useMemo(
    () => (isProfileImage && file ? URL.createObjectURL(file) : null),
    [isProfileImage, file]
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileUp className="h-5 w-5 text-blue-600" />
            {isProfileImage ? "Upload Profile Image" : "Upload Document"}
          </DialogTitle>
          <DialogDescription>
            {isProfileImage
              ? "JPG, JPEG or PNG only • Maximum 2MB"
              : "PDF files only • Maximum 500KB"}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          {showEmployeeSelect && (
            <div className="grid gap-2">
              <Label>Employee</Label>
              <Select
                value={uploadEmployee}
                onValueChange={(v) => onEmployeeChange?.(v || "")}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select employee" />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((emp) => (
                    <SelectItem key={emp._id} value={emp._id}>
                      {emp.userId?.firstName} {emp.userId?.lastName} ({emp.employeeId})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="grid gap-2">
            <Label>Document Type</Label>
            <Select
              value={uploadType}
              onValueChange={(v) => onTypeChange?.(v || "")}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select document type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__placeholder" disabled>
                  — Required —
                </SelectItem>
                {REQUIRED.map((t) => (
                  <SelectItem key={t} value={t}>
                    {DOC_LABELS[t]}
                  </SelectItem>
                ))}
                <SelectItem value="__placeholder2" disabled>
                  — Optional —
                </SelectItem>
                {OPTIONAL.map((t) => (
                  <SelectItem key={t} value={t}>
                    {DOC_LABELS[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label>{isProfileImage ? "Image File" : "PDF File"}</Label>
            <div
              className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors hover:bg-muted/50 ${
                file ? "border-green-500 bg-green-50" : "border-muted"
              }`}
              onClick={() => document.getElementById("doc-file-input")?.click()}
            >
              <input
                id="doc-file-input"
                ref={undefined}
                type="file"
                accept={acceptAttr}
                className="hidden"
                onChange={(e) => onFileChosen(e.target.files)}
              />
              {file ? (
                <div className="space-y-1">
                  {isProfileImage ? (
                    previewUrl ? (
                      <img
                        src={previewUrl}
                        alt="Profile preview"
                        className="h-20 w-20 rounded-full object-cover mx-auto border-2 border-green-500"
                      />
                    ) : (
                      <CheckCircle2 className="h-8 w-8 text-green-600 mx-auto" />
                    )
                  ) : (
                    <CheckCircle2 className="h-8 w-8 text-green-600 mx-auto" />
                  )}
                  <div className="text-sm font-medium break-words">{file.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {formatFileSize(file.size)}
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  <FileText className="h-8 w-8 text-muted-foreground mx-auto" />
                  <div className="text-sm text-muted-foreground">
                    {isProfileImage
                      ? "Click to select a JPG/JPEG/PNG image"
                      : "Click to select a PDF file"}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {isProfileImage ? "Max size: 2MB" : "Max size: 500KB"}
                  </div>
                </div>
              )}
            </div>
            {fileError && (
              <p className="text-sm text-red-600 flex items-center gap-1">
                <XCircle className="h-4 w-4" /> {fileError}
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={uploading}>
            Cancel
          </Button>
          <Button onClick={onConfirm} disabled={uploading || !file || !!fileError || !uploadType}>
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                Upload
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
