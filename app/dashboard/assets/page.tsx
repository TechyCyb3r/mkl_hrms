"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Plus, Package, Pencil, Trash2, Search } from "lucide-react";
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
import { useAuthStore } from "@/store/auth-store";
import { UserRole } from "@/constants/role";
import { EmployeeRecordFolders, EmployeeFolderPerson } from "@/components/dashboard/employee-record-folders";

interface Asset {
  _id: string;
  name: string;
  type: string;
  serialNumber?: string;
  assignedTo?:
    | { _id: string; firstName?: string; lastName?: string; userId?: { firstName: string; lastName: string; email?: string } }
    | null;
  condition: string;
  status: string;
  purchaseDate?: string;
  purchasePrice?: number;
}

interface Employee {
  _id: string;
  employeeId: string;
  userId: { firstName: string; lastName: string };
}

const emptyForm = {
  name: "",
  type: "",
  serialNumber: "",
  assignedTo: "",
  condition: "NEW",
  status: "AVAILABLE",
  purchaseDate: "",
  purchasePrice: "",
};

const statusVariants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  AVAILABLE: "default",
  ASSIGNED: "secondary",
  MAINTENANCE: "outline",
  RETIRED: "destructive",
};

const conditionVariants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  NEW: "default",
  GOOD: "secondary",
  FAIR: "outline",
  POOR: "destructive",
};

function getAssigneeName(asset: Asset): string {
  if (!asset.assignedTo) return "Unassigned";
  const a = asset.assignedTo as any;
  if (a.userId) return `${a.userId.firstName || ""} ${a.userId.lastName || ""}`.trim() || "Assigned";
  return `${a.firstName || ""} ${a.lastName || ""}`.trim() || "Assigned";
}

export default function AssetsPage() {
  const { user } = useAuthStore();
  const isEmployee = user?.role === UserRole.EMPLOYEE;

  const [assets, setAssets] = useState<Asset[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchAssets = useCallback(async () => {
    try {
      const response = await apiClient.get("/assets", {
        params: { search, limit: 100, page: 1 },
      });
      const firstPage = response.data.data;
      const remainingPages = await Promise.all(Array.from({ length: Math.max(0, Number(firstPage.pagination?.totalPages || 1) - 1) }, (_, index) => apiClient.get("/assets", { params: { search, limit: 100, page: index + 2 } })));
      setAssets([...(firstPage.items || []), ...remainingPages.flatMap((page) => page.data.data.items || [])]);
    } catch (error) {
      console.error("Failed to fetch assets:", error);
    } finally {
      setLoading(false);
    }
  }, [search]);

  const fetchEmployees = useCallback(async () => {
    if (isEmployee) return;
    try {
      const response = await apiClient.get("/employees", {
        params: { limit: 100, page: 1 },
      });
      const firstPage = response.data.data;
      const remainingPages = await Promise.all(Array.from({ length: Math.max(0, Number(firstPage.pagination?.totalPages || 1) - 1) }, (_, index) => apiClient.get("/employees", { params: { limit: 100, page: index + 2 } })));
      setEmployees([...(firstPage.items || []), ...remainingPages.flatMap((page) => page.data.data.items || [])]);
    } catch (error) {
      console.error("Failed to fetch employees:", error);
    }
  }, [isEmployee]);

  useEffect(() => {
    fetchAssets();
  }, [fetchAssets]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const openCreate = () => {
    setEditingAsset(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (asset: Asset) => {
    setEditingAsset(asset);
    const a = asset.assignedTo as any;
    setForm({
      name: asset.name,
      type: asset.type,
      serialNumber: asset.serialNumber || "",
      assignedTo: asset.assignedTo?._id || "",
      condition: asset.condition,
      status: asset.status,
      purchaseDate: asset.purchaseDate ? asset.purchaseDate.slice(0, 10) : "",
      purchasePrice: asset.purchasePrice != null ? String(asset.purchasePrice) : "",
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        type: form.type,
        serialNumber: form.serialNumber || undefined,
        assignedTo: form.assignedTo || undefined,
        condition: form.condition,
        status: form.status,
        purchaseDate: form.purchaseDate || undefined,
        purchasePrice: form.purchasePrice ? Number(form.purchasePrice) : undefined,
      };
      if (editingAsset) {
        await apiClient.put(`/assets/${editingAsset._id}`, payload);
      } else {
        await apiClient.post("/assets", payload);
      }
      setDialogOpen(false);
      fetchAssets();
    } catch (error) {
      console.error("Failed to save asset:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await apiClient.delete(`/assets/${deleteId}`);
      setDeleteId(null);
      fetchAssets();
    } catch (error) {
      console.error("Failed to delete asset:", error);
    }
  };

  const filteredAssets = assets.filter((asset) => (!statusFilter || asset.status === statusFilter) && `${asset.name} ${asset.type} ${asset.serialNumber || ""} ${getAssigneeName(asset)}`.toLowerCase().includes(search.toLowerCase()));
  const folderEmployees: EmployeeFolderPerson[] = employees.map((employee) => ({ _id: employee._id, employeeId: employee.employeeId || employee._id, userId: employee.userId }));
  const renderAsset = (asset: Asset) => <div key={asset._id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-white p-4"><div className="flex min-w-0 items-center gap-3"><div className="rounded-lg bg-primary/10 p-2"><Package className="size-5 text-primary"/></div><div className="min-w-0"><p className="font-medium">{asset.name}</p><p className="text-sm text-muted-foreground">{asset.type} · S/N: {asset.serialNumber || "N/A"}</p><p className="text-xs text-muted-foreground">{getAssigneeName(asset)}{asset.purchaseDate ? ` · Purchased ${new Date(asset.purchaseDate).toLocaleDateString()}` : ""}</p></div></div><div className="flex items-center gap-2"><Badge variant={conditionVariants[asset.condition] || "default"}>{asset.condition}</Badge><Badge variant={statusVariants[asset.status] || "default"}>{asset.status}</Badge>{!isEmployee && <><Button variant="ghost" size="icon-sm" onClick={() => openEdit(asset)}><Pencil className="size-4"/></Button><Button variant="ghost" size="icon-sm" onClick={() => setDeleteId(asset._id)}><Trash2 className="size-4 text-destructive"/></Button></>}</div></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {isEmployee ? "My Assets" : "Assets"}
          </h1>
          <p className="text-muted-foreground">
            {isEmployee
              ? "Assets assigned to you"
              : "Manage workplace assets and equipment"}
          </p>
        </div>
        {!isEmployee && (
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4 mr-2" />
            Add Asset
          </Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search assets..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <select aria-label="Filter assets by status" className="h-10 rounded-lg border bg-background px-3 text-sm sm:w-48" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">All statuses</option><option value="AVAILABLE">Available</option><option value="ASSIGNED">Assigned</option><option value="MAINTENANCE">Maintenance</option><option value="RETIRED">Retired</option></select>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : !isEmployee ? (
            <div className="space-y-5"><EmployeeRecordFolders employees={folderEmployees} records={filteredAssets.filter((asset) => asset.assignedTo)} getEmployeeId={(asset) => typeof asset.assignedTo === "object" ? asset.assignedTo?._id : asset.assignedTo} getRecordSearchText={(asset) => `${asset.name} ${asset.type} ${asset.serialNumber || ""} ${asset.status} ${asset.condition}`} renderRecord={renderAsset} recordLabel="assets" emptyRecordText="No assets assigned to this employee."/><div><h3 className="mb-2 font-semibold">Unassigned assets ({filteredAssets.filter((asset) => !asset.assignedTo).length})</h3><div className="space-y-2">{filteredAssets.filter((asset) => !asset.assignedTo).map(renderAsset)}</div></div></div>
          ) : (
            <div className="space-y-3">
              {filteredAssets.map((asset, index) => (
                <motion.div
                  key={asset._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <Package className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <div className="font-medium">{asset.name}</div>
                      <div className="text-sm text-muted-foreground">
                        {asset.type} • S/N: {asset.serialNumber || "N/A"}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {isEmployee ? "" : `Assigned to: ${getAssigneeName(asset)}`}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={conditionVariants[asset.condition] || "default"}>
                      {asset.condition}
                    </Badge>
                    <Badge variant={statusVariants[asset.status] || "default"}>
                      {asset.status}
                    </Badge>
                    {!isEmployee && (
                      <>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => openEdit(asset)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => setDeleteId(asset._id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </>
                    )}
                  </div>
                </motion.div>
              ))}
              {filteredAssets.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  {isEmployee ? "No assets assigned to you" : "No assets found"}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog (Admin Only) */}
      {!isEmployee && (
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>
                {editingAsset ? "Edit Asset" : "Add New Asset"}
              </DialogTitle>
              <DialogDescription>
                {editingAsset
                  ? "Update the asset details below."
                  : "Fill in the details to register a new asset."}
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Asset Name</Label>
                <Input
                  id="name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Dell Latitude Laptop"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="type">Type</Label>
                <Input
                  id="type"
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  placeholder="e.g. Laptop, Phone, Furniture"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="serialNumber">Serial Number</Label>
                <Input
                  id="serialNumber"
                  value={form.serialNumber}
                  onChange={(e) => setForm({ ...form, serialNumber: e.target.value })}
                  placeholder="Optional"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="assignedTo">Assigned To</Label>
                <Select
                  value={form.assignedTo}
                  onValueChange={(value) => setForm({ ...form, assignedTo: value || "" })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select employee (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    {employees.map((emp) => (
                      <SelectItem key={emp._id} value={emp._id}>
                        {emp.userId?.firstName} {emp.userId?.lastName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="condition">Condition</Label>
                  <Select
                    value={form.condition}
                    onValueChange={(value) => setForm({ ...form, condition: value || "" })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NEW">New</SelectItem>
                      <SelectItem value="GOOD">Good</SelectItem>
                      <SelectItem value="FAIR">Fair</SelectItem>
                      <SelectItem value="POOR">Poor</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="status">Status</Label>
                  <Select
                    value={form.status}
                    onValueChange={(value) => setForm({ ...form, status: value || "" })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="AVAILABLE">Available</SelectItem>
                      <SelectItem value="ASSIGNED">Assigned</SelectItem>
                      <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
                      <SelectItem value="RETIRED">Retired</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="purchaseDate">Purchase Date</Label>
                  <Input
                    id="purchaseDate"
                    type="date"
                    value={form.purchaseDate}
                    onChange={(e) =>
                      setForm({ ...form, purchaseDate: e.target.value })
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="purchasePrice">Purchase Price</Label>
                  <Input
                    id="purchasePrice"
                    type="number"
                    value={form.purchasePrice}
                    onChange={(e) =>
                      setForm({ ...form, purchasePrice: e.target.value })
                    }
                    placeholder="0.00"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? "Saving..." : editingAsset ? "Save Changes" : "Create Asset"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Delete Confirmation Dialog (Admin Only) */}
      {!isEmployee && (
        <Dialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>Delete Asset</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete this asset? This action cannot be undone.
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
      )}
    </div>
  );
}
