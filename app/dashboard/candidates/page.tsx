"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import apiClient from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface Candidate {
  _id: string;
  recruitmentId: { _id: string; jobTitle: string };
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  stage: string;
  source?: string;
  interviewAt?: string;
}
interface Job { _id: string; jobTitle: string }

const STAGES = ["APPLIED", "SCREENING", "INTERVIEW", "OFFER", "HIRED", "REJECTED"];
const EMPTY = { recruitmentId: "", firstName: "", lastName: "", email: "", phone: "", resumeUrl: "", source: "", notes: "" };

export default function CandidatesPage() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [search, setSearch] = useState("");
  const [stage, setStage] = useState("");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY);

  const fetchRows = useCallback(async () => {
    try {
      const params = { search, stage: stage || undefined, limit: 100 };
      const [candidateResponse, jobResponse] = await Promise.all([
        apiClient.get("/candidates", { params }),
        apiClient.get("/recruitment", { params: { limit: 100, status: "OPEN" } }),
      ]);
      setCandidates(candidateResponse.data.data.items ?? []);
      setJobs(jobResponse.data.data.items ?? []);
    } catch {
      toast.error("Failed to load candidates.");
    } finally { setLoading(false); }
  }, [search, stage]);

  useEffect(() => { fetchRows(); }, [fetchRows]);

  const addCandidate = async (event: React.FormEvent) => {
    event.preventDefault(); setSaving(true);
    try {
      await apiClient.post("/candidates", form);
      toast.success("Candidate added to the hiring pipeline."); setOpen(false); setForm(EMPTY); fetchRows();
    } catch (error) {
      const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(message || "Failed to add candidate.");
    } finally { setSaving(false); }
  };

  const changeStage = async (candidate: Candidate, nextStage: string) => {
    try {
      await apiClient.patch(`/candidates/${candidate._id}`, { stage: nextStage });
      fetchRows();
    } catch { toast.error("Failed to update candidate stage."); }
  };

  const removeCandidate = async (candidate: Candidate) => {
    try {
      await apiClient.delete(`/candidates/${candidate._id}`);
      toast.success("Candidate removed."); fetchRows();
    } catch { toast.error("Failed to remove candidate."); }
  };

  return <div className="space-y-6">
    <div className="flex items-center justify-between gap-4">
      <div><h1 className="text-3xl font-bold tracking-tight">Candidates</h1><p className="text-muted-foreground">Track applicants from application through offer and hire.</p></div>
      <Button onClick={() => setOpen(true)}><Plus className="mr-2 h-4 w-4" />Add Candidate</Button>
    </div>
    <Card>
      <CardHeader><CardTitle>Hiring Pipeline</CardTitle></CardHeader>
      <CardContent>
        <div className="mb-4 flex flex-wrap gap-3">
          <div className="relative min-w-48 flex-1"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pl-9" placeholder="Search candidate..." value={search} onChange={(event) => setSearch(event.target.value)} /></div>
          <select className="h-9 rounded-md border bg-background px-3 text-sm" value={stage} onChange={(event) => setStage(event.target.value)}><option value="">All stages</option>{STAGES.map((item) => <option key={item} value={item}>{item}</option>)}</select>
        </div>
        {loading ? <div className="space-y-3">{[1, 2, 3].map((item) => <Skeleton key={item} className="h-12 w-full" />)}</div> : <Table><TableHeader><TableRow><TableHead>Candidate</TableHead><TableHead>Opening</TableHead><TableHead>Source</TableHead><TableHead>Stage</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader><TableBody>
          {candidates.map((candidate) => <TableRow key={candidate._id}><TableCell><div className="font-medium">{candidate.firstName} {candidate.lastName}</div><div className="text-sm text-muted-foreground">{candidate.email}{candidate.phone ? ` · ${candidate.phone}` : ""}</div></TableCell><TableCell>{candidate.recruitmentId?.jobTitle ?? "—"}</TableCell><TableCell>{candidate.source || "—"}</TableCell><TableCell><div className="flex items-center gap-2"><Badge variant="secondary">{candidate.stage}</Badge><select className="h-8 rounded border bg-background px-2 text-xs" value={candidate.stage} onChange={(event) => changeStage(candidate, event.target.value)}>{STAGES.map((item) => <option key={item} value={item}>{item}</option>)}</select></div></TableCell><TableCell className="text-right"><Button variant="ghost" size="sm" onClick={() => removeCandidate(candidate)} aria-label="Delete candidate"><Trash2 className="h-4 w-4" /></Button></TableCell></TableRow>)}
          {!candidates.length && <TableRow><TableCell colSpan={5} className="py-10 text-center text-muted-foreground">No candidates in this pipeline yet.</TableCell></TableRow>}
        </TableBody></Table>}
      </CardContent>
    </Card>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-w-xl"><form onSubmit={addCandidate}><DialogHeader><DialogTitle>Add Candidate</DialogTitle><DialogDescription>Save the applicant to a job opening.</DialogDescription></DialogHeader><div className="grid gap-4 py-4 sm:grid-cols-2">
      <div className="space-y-2 sm:col-span-2"><Label>Job opening *</Label><select className="h-9 w-full rounded-md border bg-background px-3 text-sm" required value={form.recruitmentId} onChange={(event) => setForm({ ...form, recruitmentId: event.target.value })}><option value="">Select opening</option>{jobs.map((job) => <option key={job._id} value={job._id}>{job.jobTitle}</option>)}</select></div>
      <div className="space-y-2"><Label>First name *</Label><Input required value={form.firstName} onChange={(event) => setForm({ ...form, firstName: event.target.value })} /></div><div className="space-y-2"><Label>Last name *</Label><Input required value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.target.value })} /></div>
      <div className="space-y-2"><Label>Email *</Label><Input type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></div><div className="space-y-2"><Label>Phone</Label><Input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></div>
      <div className="space-y-2"><Label>Resume URL</Label><Input type="url" value={form.resumeUrl} onChange={(event) => setForm({ ...form, resumeUrl: event.target.value })} /></div><div className="space-y-2"><Label>Source</Label><Input placeholder="Referral, LinkedIn..." value={form.source} onChange={(event) => setForm({ ...form, source: event.target.value })} /></div>
      <div className="space-y-2 sm:col-span-2"><Label>Notes</Label><textarea className="min-h-20 w-full rounded-md border bg-background p-3 text-sm" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></div>
    </div><DialogFooter><Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={saving}>Cancel</Button><Button type="submit" disabled={saving || !jobs.length}>Add to Pipeline</Button></DialogFooter></form></DialogContent></Dialog>
  </div>;
}
