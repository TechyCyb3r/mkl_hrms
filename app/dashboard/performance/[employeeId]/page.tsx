"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CalendarCheck, CheckCircle2, ClipboardList, Star, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import apiClient from "@/lib/api-client";
import { formatDate } from "@/utils/format";
import { toast } from "sonner";

type Summary = {
  employee: { _id: string; employeeId: string; name: string; email: string; designation: string; department: string; status: string };
  periodDays: number;
  attendance: { records: number; present: number; halfDays: number; absent: number; late: number; score: number | null };
  tasks: { assigned: number; completed: number; score: number | null };
  overallScore: number | null;
  overallRating: number | null;
  review: { count: number; averageRating: number | null };
};

type Review = { _id: string; reviewPeriod: string; rating: number; status: string; reviewerId?: { firstName: string; lastName: string }; goals: string[]; achievements: string[]; areasForImprovement: string[]; comments?: string; createdAt: string };

function MetricCard({ title, score, detail, icon: Icon }: { title: string; score: number | null; detail: string; icon: typeof TrendingUp }) {
  return <Card><CardContent className="p-5"><div className="flex items-start justify-between"><div><p className="text-sm text-muted-foreground">{title}</p><p className="mt-2 text-3xl font-bold">{score === null ? "—" : `${score}%`}</p></div><span className="rounded-lg bg-blue-50 p-2.5 text-blue-600"><Icon className="size-5" /></span></div><p className="mt-3 text-xs text-muted-foreground">{detail}</p></CardContent></Card>;
}

export default function EmployeePerformanceDetailPage() {
  const params = useParams<{ employeeId: string }>();
  const employeeId = params.employeeId;
  const [summary, setSummary] = useState<Summary | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!employeeId) return;
    Promise.all([
      apiClient.get("/performance/summary", { params: { employeeId } }),
      apiClient.get("/performance", { params: { employeeId, limit: 100 } }),
    ]).then(([scorecard, reviewList]) => {
      setSummary(scorecard.data.data?.[0] || null);
      setReviews(reviewList.data.data?.items || []);
    }).catch((error) => {
      toast.error(error?.response?.data?.message || "Failed to load employee performance.");
    }).finally(() => setLoading(false));
  }, [employeeId]);

  if (loading) return <div className="space-y-4"><Skeleton className="h-24 w-full" /><div className="grid gap-4 md:grid-cols-3">{[1, 2, 3].map((item) => <Skeleton key={item} className="h-36" />)}</div><Skeleton className="h-48 w-full" /></div>;

  if (!summary) return <Card><CardContent className="py-12 text-center"><p className="text-muted-foreground">Employee performance data could not be found.</p><Link href="/dashboard/performance" className="mt-4 inline-flex h-9 items-center justify-center rounded-md border border-input bg-background px-4 text-sm font-medium shadow-xs transition-colors hover:bg-accent">Back to performance</Link></CardContent></Card>;

  const { employee, attendance, tasks } = summary;
  return <div className="space-y-6">
    <Link href="/dashboard/performance" className="-ml-2 inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"><ArrowLeft className="mr-2 size-4" />All employee folders</Link>
    <Card className="overflow-hidden border-blue-100 bg-gradient-to-r from-blue-50/80 via-white to-white"><CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6"><div><div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-bold tracking-tight">{employee.name || "Employee"}</h1><Badge variant="outline">{employee.status}</Badge></div><p className="mt-1 text-sm text-muted-foreground">{employee.employeeId} · {employee.designation}{employee.department ? ` · ${employee.department}` : ""}</p><p className="mt-1 text-xs text-muted-foreground">{employee.email}</p></div><div className="rounded-xl border bg-white px-5 py-3 text-center shadow-sm"><p className="text-xs font-medium text-muted-foreground">Automatic score · last {summary.periodDays} days</p><p className="text-3xl font-bold text-blue-700">{summary.overallScore === null ? "—" : `${summary.overallScore}%`}</p><p className="text-xs text-muted-foreground">{summary.overallRating === null ? "Not enough data" : `${summary.overallRating} / 5`}</p></div></CardContent></Card>
    <p className="-mt-3 text-xs text-muted-foreground">Score combines attendance (40%) and task completion (60%). If only one metric has data, that metric is used by itself.</p>

    <div className="grid gap-4 md:grid-cols-3">
      <MetricCard title="Attendance" score={attendance.score} detail={`${attendance.present} present · ${attendance.halfDays} half days · ${attendance.absent} absent · ${attendance.late} late`} icon={CalendarCheck} />
      <MetricCard title="Task completion" score={tasks.score} detail={`${tasks.completed} completed out of ${tasks.assigned} tasks created in this period`} icon={CheckCircle2} />
      <MetricCard title="Approved review average" score={summary.review.averageRating === null ? null : Math.round(summary.review.averageRating * 20)} detail={`${summary.review.count} submitted or approved review${summary.review.count === 1 ? "" : "s"} · ${summary.review.averageRating === null ? "No published reviews" : `${summary.review.averageRating} / 5 average`}`} icon={Star} />
    </div>

    <Card><CardHeader><CardTitle className="flex items-center gap-2"><ClipboardList className="size-5 text-blue-600" />Review history</CardTitle></CardHeader><CardContent>
      {reviews.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">No manual reviews have been recorded yet. Automatic metrics above update as attendance and task activity changes.</p> : <div className="space-y-4">{reviews.map((review) => <article key={review._id} className="rounded-xl border p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold">{review.reviewPeriod}</h2><p className="mt-1 text-xs text-muted-foreground">{review.reviewerId ? `${review.reviewerId.firstName} ${review.reviewerId.lastName}` : "Reviewer"} · {formatDate(review.createdAt)}</p></div><div className="flex items-center gap-2"><Badge variant={review.status === "APPROVED" ? "default" : "secondary"}>{review.status}</Badge><span className="flex items-center gap-1 text-sm font-semibold text-amber-600"><Star className="size-4 fill-amber-400 text-amber-400" />{review.rating}/5</span></div></div>
        {review.goals?.length > 0 && <div className="mt-4"><h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Goals</h3><ul className="mt-1 list-inside list-disc space-y-1 text-sm">{review.goals.map((goal, i) => <li key={i}>{goal}</li>)}</ul></div>}
        {review.achievements?.length > 0 && <div className="mt-3"><h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Achievements</h3><ul className="mt-1 list-inside list-disc space-y-1 text-sm">{review.achievements.map((item, i) => <li key={i}>{item}</li>)}</ul></div>}
        {review.areasForImprovement?.length > 0 && <div className="mt-3"><h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Development areas</h3><ul className="mt-1 list-inside list-disc space-y-1 text-sm">{review.areasForImprovement.map((item, i) => <li key={i}>{item}</li>)}</ul></div>}
        {review.comments && <p className="mt-3 border-t pt-3 text-sm text-muted-foreground">{review.comments}</p>}</article>)}</div>}
    </CardContent></Card>
  </div>;
}
