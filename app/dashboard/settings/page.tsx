"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import apiClient from "@/lib/api-client";
import { useEffect, useState as useReactState } from "react";
import { toast } from "sonner";

const defaultPolicy = {
  workWeekDays: [1, 2, 3, 4, 5],
  workHoursPerDay: 8,
  checkInTime: "09:00",
  checkOutTime: "18:00",
  lateGraceMinutes: 15,
  halfDayHours: 4,
  leaveBalances: { CASUAL: 12, SICK: 10, EARNED: 15, MATERNITY: 90, PATERNITY: 15 },
  payrollDeductions: { taxPercent: 0, providentFundPercent: 0, insuranceMonthly: 0 },
};
const DAYS = [{ n: 1, label: "Monday" }, { n: 2, label: "Tuesday" }, { n: 3, label: "Wednesday" }, { n: 4, label: "Thursday" }, { n: 5, label: "Friday" }, { n: 6, label: "Saturday" }, { n: 0, label: "Sunday" }];
export default function SettingsPage() {
  const [notifications, setNotifications] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [policy, setPolicy] = useReactState(defaultPolicy);
  const [savingPolicy, setSavingPolicy] = useReactState(false);

  useEffect(() => {
    apiClient.get("/admin/workplace-policy")
      .then((response) => setPolicy({ ...defaultPolicy, ...response.data.data }))
      .catch(() => toast.error("Failed to load workplace policy."));
  }, []);

  const savePolicy = async (event: React.FormEvent) => {
    event.preventDefault();
    setSavingPolicy(true);
    try {
      await apiClient.put("/admin/workplace-policy", policy);
      toast.success("Workplace policy saved.");
    } catch (error) {
      const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(message || "Failed to save workplace policy.");
    } finally { setSavingPolicy(false); }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Manage your account settings and preferences
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Notifications</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Push Notifications</Label>
              <p className="text-sm text-muted-foreground">
                Receive push notifications in the app
              </p>
            </div>
            <input
              type="checkbox"
              checked={notifications}
              onChange={(e) => setNotifications(e.target.checked)}
              className="w-5 h-5 cursor-pointer"
            />
          </div>
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Email Alerts</Label>
              <p className="text-sm text-muted-foreground">
                Receive email notifications for important updates
              </p>
            </div>
            <input
              type="checkbox"
              checked={emailAlerts}
              onChange={(e) => setEmailAlerts(e.target.checked)}
              className="w-5 h-5 cursor-pointer"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Workplace Policies</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={savePolicy} className="space-y-6">
            <div className="space-y-3"><Label>Working days</Label><div className="flex flex-wrap gap-4">{DAYS.map((day) => <label key={day.n} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={policy.workWeekDays.includes(day.n)} onChange={(event) => setPolicy({ ...policy, workWeekDays: event.target.checked ? [...policy.workWeekDays, day.n] : policy.workWeekDays.filter((n) => n !== day.n) })} />{day.label}</label>)}</div></div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-2"><Label>Work hours / day</Label><Input type="number" min="1" max="24" value={policy.workHoursPerDay} onChange={(e) => setPolicy({ ...policy, workHoursPerDay: Number(e.target.value) })} /></div>
              <div className="space-y-2"><Label>Shift start</Label><Input type="time" value={policy.checkInTime} onChange={(e) => setPolicy({ ...policy, checkInTime: e.target.value })} /></div>
              <div className="space-y-2"><Label>Shift end</Label><Input type="time" value={policy.checkOutTime} onChange={(e) => setPolicy({ ...policy, checkOutTime: e.target.value })} /></div>
              <div className="space-y-2"><Label>Late grace (minutes)</Label><Input type="number" min="0" value={policy.lateGraceMinutes} onChange={(e) => setPolicy({ ...policy, lateGraceMinutes: Number(e.target.value) })} /></div>
              <div className="space-y-2"><Label>Half-day threshold (hours)</Label><Input type="number" min="1" max="23" step="0.5" value={policy.halfDayHours} onChange={(e) => setPolicy({ ...policy, halfDayHours: Number(e.target.value) })} /></div>
              <div className="space-y-2"><Label>Tax rate (%)</Label><Input type="number" min="0" max="100" step="0.01" value={policy.payrollDeductions.taxPercent} onChange={(e) => setPolicy({ ...policy, payrollDeductions: { ...policy.payrollDeductions, taxPercent: Number(e.target.value) } })} /></div>
              <div className="space-y-2"><Label>Provident fund (%)</Label><Input type="number" min="0" max="100" step="0.01" value={policy.payrollDeductions.providentFundPercent} onChange={(e) => setPolicy({ ...policy, payrollDeductions: { ...policy.payrollDeductions, providentFundPercent: Number(e.target.value) } })} /></div>
              <div className="space-y-2"><Label>Monthly insurance</Label><Input type="number" min="0" value={policy.payrollDeductions.insuranceMonthly} onChange={(e) => setPolicy({ ...policy, payrollDeductions: { ...policy.payrollDeductions, insuranceMonthly: Number(e.target.value) } })} /></div>
              {Object.entries(policy.leaveBalances).map(([type, amount]) => <div key={type} className="space-y-2"><Label>{type} leave days / year</Label><Input type="number" min="0" value={amount} onChange={(e) => setPolicy({ ...policy, leaveBalances: { ...policy.leaveBalances, [type]: Number(e.target.value) } })} /></div>)}
            </div>
            <Button type="submit" disabled={savingPolicy}>{savingPolicy ? "Saving..." : "Save Policy"}</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Danger Zone</CardTitle>
        </CardHeader>
        <CardContent>
          <Button variant="destructive">Delete Account</Button>
        </CardContent>
      </Card>
    </div>
  );
}
