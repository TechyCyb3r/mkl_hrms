"use client";

import { useEffect, useMemo, useState } from "react";
import apiClient from "@/lib/api-client";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface AuditLog {
  _id: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt: string;
  actorId?: { firstName: string; lastName: string; email: string };
}

export default function AuditLogsPage() {
  const [items, setItems] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [entityType, setEntityType] = useState("");
  const [action, setAction] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    setLoading(true);
    apiClient.get("/audit-logs", { params: { limit: 100, entityType: entityType || undefined } })
      .then((response) => setItems(response.data.data.items ?? []))
      .catch(() => toast.error("Failed to load audit history."))
      .finally(() => setLoading(false));
  }, [entityType]);

  const visibleItems = useMemo(() => items.filter((item) =>
    (!action || item.action === action) &&
    `${item.summary} ${item.entityType} ${item.entityId} ${item.actorId?.firstName || ""} ${item.actorId?.lastName || ""}`.toLowerCase().includes(search.toLowerCase()),
  ), [items, action, search]);

  return <div className="space-y-6">
    <div><h1 className="text-3xl font-bold tracking-tight">Audit Log</h1><p className="text-muted-foreground">Review important changes and approvals.</p></div>
    <Card><CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><CardTitle>Recent Activity ({visibleItems.length})</CardTitle><div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row"><Input className="sm:w-56" placeholder="Filter by record type" value={entityType} onChange={(event) => setEntityType(event.target.value.toUpperCase())} /><Input className="sm:w-64" placeholder="Search activity..." value={search} onChange={(event) => setSearch(event.target.value)} /><select aria-label="Filter audit action" className="h-10 rounded-lg border bg-background px-3 text-sm" value={action} onChange={(event) => setAction(event.target.value)}><option value="">All actions</option><option value="CREATE">Create</option><option value="UPDATE">Update</option><option value="DELETE">Delete</option><option value="GENERATE">Generate</option><option value="CHECK_IN">Check-in</option><option value="CHECK_OUT">Check-out</option><option value="APPROVE">Approve</option><option value="REJECT">Reject</option></select></div></CardHeader><CardContent>
      {loading ? <div className="space-y-3">{[1, 2, 3].map((n) => <Skeleton key={n} className="h-12 w-full" />)}</div> : <Table><TableHeader><TableRow><TableHead>Time</TableHead><TableHead>Actor</TableHead><TableHead>Action</TableHead><TableHead>Record</TableHead><TableHead>Summary</TableHead></TableRow></TableHeader><TableBody>
        {visibleItems.map((item) => <TableRow key={item._id}><TableCell className="whitespace-nowrap">{new Date(item.createdAt).toLocaleString()}</TableCell><TableCell>{item.actorId ? `${item.actorId.firstName} ${item.actorId.lastName}` : "System"}</TableCell><TableCell><Badge variant="secondary">{item.action}</Badge></TableCell><TableCell>{item.entityType}</TableCell><TableCell>{item.summary}</TableCell></TableRow>)}
        {!visibleItems.length && <TableRow><TableCell colSpan={5} className="py-10 text-center text-muted-foreground">No audit events found.</TableCell></TableRow>}
      </TableBody></Table>}
    </CardContent></Card>
  </div>;
}
