"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Calendar, Clock, CheckCircle, XCircle, LogIn, LogOut, Search, Folder, MapPin, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import apiClient from "@/lib/api-client";
import { formatDate, formatTime } from "@/utils/format";
import { useAuthStore } from "@/store/auth-store";
import { captureAttendanceProof } from "@/lib/attendance-proof";
import { Input } from "@/components/ui/input";
import Link from "next/link";

type AttendanceAction = "check-in" | "check-out";

interface AttendanceRecord {
  _id: string;
  date: string;
  checkIn?: string;
  checkOut?: string;
  workingHours?: number;
  isLate: boolean;
  isEarlyExit: boolean;
  status: string;
  checkInLocation?: { latitude: number; longitude: number; accuracy: number; name?: string; landmark?: string };
  checkOutLocation?: { latitude: number; longitude: number; accuracy: number; name?: string; landmark?: string };
  employeeId?: {
    _id: string;
    userId: {
      firstName: string;
      lastName: string;
      email: string;
    };
  };
}
interface EmployeeFolder {
  _id: string;
  employeeId: string;
  designation?: string;
  departmentId?: { name?: string } | string;
  userId?: { firstName?: string; lastName?: string; email?: string; profileImage?: string } | null;
}
type AttendancePhotos = { checkInPhoto: string | null; checkOutPhoto: string | null };

export default function AttendancePage() {
  const { user } = useAuthStore();
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [employees, setEmployees] = useState<EmployeeFolder[]>([]);
  const [loading, setLoading] = useState(true);
  const [todayRecord, setTodayRecord] = useState<AttendanceRecord | null>(null);
  const [stats, setStats] = useState({ present: 0, absent: 0, late: 0 });
  const [submitting, setSubmitting] = useState(false);
  const [openProofId, setOpenProofId] = useState<string | null>(null);
  const [recordPhotos, setRecordPhotos] = useState<Record<string, AttendancePhotos>>({});
  const [photosLoadingId, setPhotosLoadingId] = useState<string | null>(null);
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [recordStatusFilter, setRecordStatusFilter] = useState("");
  const [recordMonthFilter, setRecordMonthFilter] = useState("");

  const isAdmin =
    user?.role === "ADMIN" ||
    user?.role === "SUPER_ADMIN" ||
    user?.role === "HR";

  const isCheckedIn = !!todayRecord?.checkIn;
  const isCheckedOut = !!todayRecord?.checkOut;
  const filteredRecords = records.filter((record) =>
    (!recordStatusFilter || record.status === recordStatusFilter) &&
    (!recordMonthFilter || record.date.slice(0, 7) === recordMonthFilter),
  );

  const fetchAttendance = useCallback(async () => {
    try {
      const [attendanceResponse, employeeResponse] = await Promise.all([
        apiClient.get("/attendance", { params: { limit: 100, page: 1 } }),
        isAdmin ? apiClient.get("/employees", { params: { limit: 100, page: 1 } }) : Promise.resolve(null),
      ]);
      const attendanceData = attendanceResponse.data.data;
      const allRecords: AttendanceRecord[] = [...(attendanceData.items || [])];
      for (let page = 2; page <= Number(attendanceData.pagination?.totalPages || 1); page += 1) {
        const next = await apiClient.get("/attendance", { params: { limit: 100, page } });
        allRecords.push(...(next.data.data.items || []));
      }
      if (employeeResponse) {
        const allEmployees: EmployeeFolder[] = [...(employeeResponse.data.data.items || [])];
        for (let page = 2; page <= Number(employeeResponse.data.data.pagination?.totalPages || 1); page += 1) {
          const next = await apiClient.get("/employees", { params: { limit: 100, page } });
          allEmployees.push(...(next.data.data.items || []));
        }
        setEmployees(allEmployees);
      }
      setRecords(allRecords);
      setTodayRecord(attendanceData.today || null);

      const present = allRecords.filter((r) => r.status === "PRESENT").length;
      const absent = allRecords.filter((r) => r.status === "ABSENT").length;
      const late = allRecords.filter((r) => r.isLate).length;
      setStats({ present, absent, late });
    } catch (error) {
      console.error("Failed to fetch attendance:", error);
      toast.error("Failed to load attendance.");
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    // Fetch current-user attendance when the employee dashboard mounts.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchAttendance();
  }, [fetchAttendance, isAdmin]);

  const toggleRecordPhotos = async (record: AttendanceRecord) => {
    if (openProofId === record._id) { setOpenProofId(null); return; }
    setOpenProofId(record._id);
    if (recordPhotos[record._id]) return;
    setPhotosLoadingId(record._id);
    try {
      const response = await apiClient.get("/attendance", { params: { proofId: record._id } });
      setRecordPhotos((current) => ({ ...current, [record._id]: response.data.data }));
    } catch (error) {
      console.error("Failed to load attendance photos:", error);
      toast.error("Unable to load your attendance photos.");
      setOpenProofId(null);
    } finally { setPhotosLoadingId(null); }
  };

  const handleAttendanceAction = async (action: AttendanceAction) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const proof = await captureAttendanceProof();
      await apiClient.post(`/attendance/${action}`, { proof });
      toast.success(action === "check-in" ? "Checked in successfully." : "Checked out successfully.");
      await fetchAttendance();
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        (error instanceof Error ? error.message : "Could not submit attendance.");
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{isAdmin ? "Attendance Management" : "Attendance"}</h1>
          <p className="text-muted-foreground">
            {isAdmin ? "View all employees' attendance records" : "Track your daily attendance"}
          </p>
        </div>
        {!isAdmin && <div className="flex gap-2">
            <Button onClick={() => void handleAttendanceAction("check-in")} disabled={isCheckedIn || submitting}>
              <LogIn className="h-4 w-4 mr-2" />
              {isCheckedIn ? "Checked In" : submitting ? "Recording…" : "Check In"}
            </Button>
            <Button
              variant="outline"
              onClick={() => void handleAttendanceAction("check-out")}
              disabled={!isCheckedIn || isCheckedOut || submitting}
            >
              <LogOut className="h-4 w-4 mr-2" />
              {isCheckedOut ? "Checked Out" : submitting ? "Recording…" : "Check Out"}
            </Button>
        </div>}
      </div>

      {/* Today's status card for employees */}
      <Card className="bg-gradient-to-r from-primary/10 to-primary/5 border-primary/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              Today&apos;s Attendance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <div>
                <div className="text-xs text-muted-foreground">Status</div>
                <div className="text-lg font-bold">
                  {isCheckedOut ? "Completed" : isCheckedIn ? "Checked In" : "Not Checked In"}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Check In</div>
                <div className="text-lg font-bold">
                  {isCheckedIn ? formatTime(todayRecord.checkIn!) : "—"}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Check Out</div>
                <div className="text-lg font-bold">
                  {isCheckedOut ? formatTime(todayRecord.checkOut!) : "—"}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Working Hours</div>
                <div className="text-lg font-bold">
                  {todayRecord?.workingHours ? `${todayRecord.workingHours.toFixed(2)}h` : "—"}
                </div>
              </div>
            </div>
            {isCheckedIn && !isCheckedOut && (
              <p className="text-xs text-muted-foreground mt-3">
                You are currently checked in. Remember to check out at the end of your shift.
              </p>
            )}
          </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Present</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.present}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Absent</CardTitle>
            <XCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.absent}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Late Arrivals</CardTitle>
            <Clock className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.late}</div>
          </CardContent>
        </Card>
      </div>

      {isAdmin ? <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div><CardTitle>Employee Attendance Folders ({employees.length})</CardTitle><p className="mt-1 text-sm text-muted-foreground">Open an employee to review their attendance, proof photos, and recorded locations.</p></div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row"><div className="relative sm:w-56"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><Input className="pl-9" value={employeeSearch} onChange={(event) => setEmployeeSearch(event.target.value)} placeholder="Search employee..."/></div><Input aria-label="Filter attendance by month" type="month" className="sm:w-44" value={recordMonthFilter} onChange={(event) => setRecordMonthFilter(event.target.value)}/><select aria-label="Filter attendance by status" className="h-10 rounded-lg border bg-background px-3 text-sm" value={recordStatusFilter} onChange={(event) => setRecordStatusFilter(event.target.value)}><option value="">All statuses</option><option value="PRESENT">Present</option><option value="HALF_DAY">Half day</option><option value="ABSENT">Absent</option><option value="LEAVE">Leave</option></select></div>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading ? [...Array(5)].map((_, index) => <Skeleton key={index} className="h-16 w-full" />) : employees
            .filter((employee) => `${employee.userId?.firstName || ""} ${employee.userId?.lastName || ""} ${employee.employeeId} ${employee.userId?.email || ""}`.toLowerCase().includes(employeeSearch.toLowerCase()))
            .map((employee) => {
              const employeeRecords = filteredRecords.filter((record) => typeof record.employeeId === "object" && record.employeeId?._id === employee._id);
              const name = `${employee.userId?.firstName || ""} ${employee.userId?.lastName || ""}`.trim() || employee.employeeId;
              const department = typeof employee.departmentId === "object" ? employee.departmentId?.name : "";
              return <section key={employee._id} className="overflow-hidden rounded-xl border bg-white">
                <Link href={`/dashboard/employee-file/${employee._id}?module=attendance`} className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-muted/40">
                  <Folder className="size-5 shrink-0 text-primary"/>
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{name}</span><span className="block truncate text-xs text-muted-foreground">{employee.employeeId}{department ? ` · ${department}` : ""}{employee.designation ? ` · ${employee.designation}` : ""}</span></span>
                  <Badge variant="secondary">{employeeRecords.length} records</Badge>
                  <ArrowUpRight className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              </section>;
            })}
          {!loading && employees.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No employees found.</p>}
        </CardContent>
      </Card> : <Card>
        <CardHeader>
          <CardTitle>Attendance Records</CardTitle>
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
              {filteredRecords.map((record, index) => (
                <motion.div
                  key={record._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="rounded-lg border p-4 hover:bg-muted/50"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-4">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <Calendar className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      {isAdmin && record.employeeId?.userId && (
                        <div className="font-medium">
                          {record.employeeId.userId.firstName} {record.employeeId.userId.lastName}
                        </div>
                      )}
                      <div className={isAdmin ? "text-sm text-muted-foreground" : "font-medium"}>
                        {formatDate(record.date)}
                      </div>
                      <div className="text-sm text-muted-foreground flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1">
                          <LogIn className="h-3 w-3 text-green-600" />
                          {record.checkIn ? formatTime(record.checkIn) : "—"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <LogOut className="h-3 w-3 text-red-600" />
                          {record.checkOut ? formatTime(record.checkOut) : "—"}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {record.workingHours && (
                      <span className="text-sm text-muted-foreground">
                        {record.workingHours.toFixed(2)}h
                      </span>
                    )}
                    {record.isLate && (
                      <Badge variant="outline" className="text-yellow-600 border-yellow-600/50">
                        Late
                      </Badge>
                    )}
                    {record.isEarlyExit && (
                      <Badge variant="outline" className="text-orange-600 border-orange-600/50">
                        Early Exit
                      </Badge>
                    )}
                    <Badge variant={record.status === "PRESENT" ? "default" : "secondary"}>
                      {record.status}
                    </Badge>
                  </div>
                  </div>
                  <div className="mt-2 space-y-1">
                    {record.checkInLocation && <a className="block text-xs text-primary underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${record.checkInLocation.latitude},${record.checkInLocation.longitude}`}>Check-in GPS · ±{Math.round(record.checkInLocation.accuracy)} m{record.checkInLocation.name ? ` · ${record.checkInLocation.name}` : ""}{record.checkInLocation.landmark && record.checkInLocation.landmark !== record.checkInLocation.name ? ` · Near ${record.checkInLocation.landmark}` : ""}</a>}
                    {record.checkOutLocation && <a className="block text-xs text-primary underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${record.checkOutLocation.latitude},${record.checkOutLocation.longitude}`}>Check-out GPS · ±{Math.round(record.checkOutLocation.accuracy)} m{record.checkOutLocation.name ? ` · ${record.checkOutLocation.name}` : ""}{record.checkOutLocation.landmark && record.checkOutLocation.landmark !== record.checkOutLocation.name ? ` · Near ${record.checkOutLocation.landmark}` : ""}</a>}
                  </div>
                  {(record.checkIn || record.checkOut) && <Button variant="outline" size="sm" className="mt-3" onClick={() => void toggleRecordPhotos(record)}>{openProofId === record._id ? "Hide photos" : "View my check-in / check-out photos"}</Button>}
                  {openProofId === record._id && <div className="mt-3 grid gap-3 sm:grid-cols-2">{photosLoadingId === record._id && !recordPhotos[record._id] ? <Skeleton className="h-40 w-full" /> : <>{recordPhotos[record._id]?.checkInPhoto && <figure><img src={recordPhotos[record._id].checkInPhoto!} alt="Your check-in attendance photo" className="max-h-64 w-full rounded-lg border object-contain" /><figcaption className="mt-1 text-xs text-muted-foreground">Check-in photo</figcaption></figure>}{recordPhotos[record._id]?.checkOutPhoto && <figure><img src={recordPhotos[record._id].checkOutPhoto!} alt="Your check-out attendance photo" className="max-h-64 w-full rounded-lg border object-contain" /><figcaption className="mt-1 text-xs text-muted-foreground">Check-out photo</figcaption></figure>}{recordPhotos[record._id] && !recordPhotos[record._id].checkInPhoto && !recordPhotos[record._id].checkOutPhoto && <p className="text-sm text-muted-foreground">No attendance photos were saved for this record.</p>}</>}</div>}
                </motion.div>
              ))}
              {filteredRecords.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  No attendance records found
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>}

    </div>
  );
}
