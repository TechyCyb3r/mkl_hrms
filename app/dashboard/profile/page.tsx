"use client";

import { useEffect, useState } from "react";
import {
  UserCircle,
  Mail,
  Phone,
  Calendar,
  Building2,
  Pencil,
  Loader2,
  KeyRound,
  ShieldCheck,
  Send,
} from "lucide-react";
import { ProfileImage } from "@/components/ui/profile-image";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useAuthStore } from "@/store/auth-store";
import { getFullName, formatDate } from "@/utils/format";
import apiClient from "@/lib/api-client";
import { useRouter } from "next/navigation";

export default function ProfilePage() {
  const { user, setUser, logout } = useAuthStore();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [passwordSubmitting, setPasswordSubmitting] = useState(false);
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    address: "",
    emergencyContact: "",
    dateOfBirth: "",
    gender: "",
  });

  const profileUser = user as
    | (typeof user & {
        phone?: string;
        department?: string;
        address?: string;
        emergencyContact?: string;
        dateOfBirth?: string;
        gender?: string;
        employeeId?: string;
        designation?: string;
        joiningDate?: string;
      })
    | undefined;

  useEffect(() => {
    setTimeout(() => setLoading(false), 300);
  }, []);

  useEffect(() => {
    if (profileUser) {
      setForm({
        firstName: profileUser.firstName || "",
        lastName: profileUser.lastName || "",
        phone: profileUser.phone || "",
        address: profileUser.address || "",
        emergencyContact: profileUser.emergencyContact || "",
        dateOfBirth: profileUser.dateOfBirth ? String(profileUser.dateOfBirth).slice(0, 10) : "",
        gender: profileUser.gender || "",
      });
    }
  }, [editOpen, profileUser]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const response = await apiClient.put("/auth/me", {
        firstName: form.firstName,
        lastName: form.lastName,
        phone: form.phone || undefined,
        address: form.address || undefined,
        emergencyContact: form.emergencyContact || undefined,
        dateOfBirth: form.dateOfBirth || undefined,
        gender: form.gender ? (form.gender as "MALE" | "FEMALE" | "OTHER") : undefined,
      });

      const updatedUser = response.data.data.user;
      setUser(updatedUser);

      toast.success("Profile updated successfully.");
      setEditOpen(false);
    } catch {
      toast.error("Failed to update profile.");
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (!passwordOpen) {
      setOtpSent(false);
      setOtp("");
      setNewPassword("");
      setConfirmPassword("");
    }
  }, [passwordOpen]);

  // Send OTP to user's email for password change
  const handleSendOtp = async () => {
    setSendingOtp(true);
    try {
      await apiClient.post("/auth/change-password-otp");
      setOtpSent(true);
      toast.success("OTP has been sent to your email.");
    } catch (e: unknown) {
      const message =
        (e as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to send OTP.";
      toast.error(message);
    } finally {
      setSendingOtp(false);
    }
  };

  // Verify OTP + change password
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    if (newPassword.length < 12) {
      toast.error("New password must be at least 12 characters.");
      return;
    }

    if (!otp) {
      toast.error("Please enter the OTP sent to your email.");
      return;
    }

    setPasswordSubmitting(true);
    try {
      await apiClient.put("/auth/change-password-otp", {
        otp,
        newPassword,
      });
      logout();
      toast.success("Password changed. Please sign in again.");
      setPasswordOpen(false);
      router.replace("/login");
    } catch (e: unknown) {
      const message =
        (e as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to change password.";
      toast.error(message);
    } finally {
      setPasswordSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <Skeleton className="h-44 w-44 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-32" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight max-[399px]:text-xl max-[399px]:leading-7">Profile</h1>
          <p className="text-muted-foreground max-[399px]:text-sm">
            View and manage your profile information
          </p>
        </div>
        <div className="flex flex-col gap-2 min-[380px]:flex-row sm:flex-row">
          <Button variant="outline" onClick={() => setPasswordOpen(true)} className="max-[379px]:w-full">
            <KeyRound className="h-4 w-4 mr-2" />
            Change Password
          </Button>
          <Button onClick={() => setEditOpen(true)} className="max-[379px]:w-full">
            <Pencil className="h-4 w-4 mr-2" />
            Edit Profile
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3 sm:gap-4">
            <ProfileImage
              src={profileUser?.profileImage}
              firstName={profileUser?.firstName}
              lastName={profileUser?.lastName}
              className={`${"h-44 w-44"} max-[399px]:h-28 max-[399px]:w-28`}
              fallback="icon"
            />
            <div className="min-w-0">
              <CardTitle className="text-2xl max-[399px]:text-lg max-[399px]:leading-6 truncate">
                {getFullName(profileUser?.firstName || "", profileUser?.lastName)}
              </CardTitle>
              <p className="text-muted-foreground truncate max-[399px]:text-xs">{profileUser?.email}</p>
              {profileUser?.employeeId && (
                <p className="text-sm font-mono text-muted-foreground max-[399px]:text-xs">
                  {profileUser.employeeId}
                </p>
              )}
              <Badge className="mt-1 max-[399px]:text-[10px]">{profileUser?.role}</Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex items-center gap-3 p-3 border rounded-lg">
              <Mail className="h-5 w-5 text-muted-foreground" />
              <div>
                <div className="text-sm text-muted-foreground">Email</div>
                <div className="font-medium">{profileUser?.email}</div>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 border rounded-lg">
              <Phone className="h-5 w-5 text-muted-foreground" />
              <div>
                <div className="text-sm text-muted-foreground">Phone</div>
                <div className="font-medium">{profileUser?.phone || "Not provided"}</div>
              </div>
            </div>

            {profileUser?.designation && (
              <div className="flex items-center gap-3 p-3 border rounded-lg">
                <UserCircle className="h-5 w-5 text-muted-foreground" />
                <div>
                  <div className="text-sm text-muted-foreground">Designation</div>
                  <div className="font-medium">{profileUser.designation}</div>
                </div>
              </div>
            )}

            <div className="flex items-center gap-3 p-3 border rounded-lg">
              <Building2 className="h-5 w-5 text-muted-foreground" />
              <div>
                <div className="text-sm text-muted-foreground">Department</div>
                <div className="font-medium">{profileUser?.department || "Not assigned"}</div>
              </div>
            </div>

            {profileUser?.joiningDate && (
              <div className="flex items-center gap-3 p-3 border rounded-lg">
                <Calendar className="h-5 w-5 text-muted-foreground" />
                <div>
                  <div className="text-sm text-muted-foreground">Joining Date</div>
                  <div className="font-medium">{formatDate(profileUser.joiningDate)}</div>
                </div>
              </div>
            )}

            {profileUser?.dateOfBirth && (
              <div className="flex items-center gap-3 p-3 border rounded-lg">
                <Calendar className="h-5 w-5 text-muted-foreground" />
                <div>
                  <div className="text-sm text-muted-foreground">Date of Birth</div>
                  <div className="font-medium">{formatDate(profileUser.dateOfBirth)}</div>
                </div>
              </div>
            )}

            {profileUser?.gender && (
              <div className="flex items-center gap-3 p-3 border rounded-lg">
                <UserCircle className="h-5 w-5 text-muted-foreground" />
                <div>
                  <div className="text-sm text-muted-foreground">Gender</div>
                  <div className="font-medium">{profileUser.gender}</div>
                </div>
              </div>
            )}

            {profileUser?.emergencyContact && (
              <div className="flex items-center gap-3 p-3 border rounded-lg">
                <Phone className="h-5 w-5 text-muted-foreground" />
                <div>
                  <div className="text-sm text-muted-foreground">Emergency Contact</div>
                  <div className="font-medium">{profileUser.emergencyContact}</div>
                </div>
              </div>
            )}
          </div>

          {profileUser?.address && (
            <div className="flex items-center gap-3 p-3 border rounded-lg">
              <div>
                <div className="text-sm text-muted-foreground">Address</div>
                <div className="font-medium">{profileUser.address}</div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Change Password Dialog (OTP verification) */}
      <Dialog open={passwordOpen} onOpenChange={setPasswordOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-blue-600" />
              Change Password
            </DialogTitle>
            <DialogDescription>
              {otpSent
                ? `Enter the OTP sent to ${profileUser?.email || "your email"} and set your new password.`
                : `We'll send a one-time OTP to ${profileUser?.email || "your email"} for verification.`}
            </DialogDescription>
          </DialogHeader>
          {!otpSent ? (
            <p className="py-4 text-sm text-blue-700 bg-blue-50 border border-blue-100 rounded-lg p-4 flex items-center gap-2">
              <Send className="h-5 w-5 shrink-0" />
              Click the button below and we'll send a 6-digit OTP to your registered email address.
            </p>
          ) : (
            <form onSubmit={handleChangePassword} className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="otp">Email OTP</Label>
                <Input
                  id="otp"
                  placeholder="Enter 6-digit OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  required
                  disabled={passwordSubmitting}
                  maxLength={6}
                  className="tracking-widest text-center font-mono text-lg"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="newPassword">New Password</Label>
                <Input
                  id="newPassword"
                  type="password"
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  disabled={passwordSubmitting}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm New Password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  disabled={passwordSubmitting}
                />
              </div>
            </form>
          )}
          <DialogFooter className="flex-col gap-2 sm:flex-row">
            <Button variant="outline" onClick={() => setPasswordOpen(false)} disabled={sendingOtp || passwordSubmitting}>
              Cancel
            </Button>
            {!otpSent ? (
              <Button onClick={handleSendOtp} disabled={sendingOtp}>
                {sendingOtp ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Sending OTP...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Send OTP
                  </>
                )}
              </Button>
            ) : (
              <Button type="submit" onClick={handleChangePassword} disabled={passwordSubmitting}>
                {passwordSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Changing Password...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4 mr-2" />
                    Change Password
                  </>
                )}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Profile Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-lg">
          <form onSubmit={handleSave}>
            <DialogHeader>
              <DialogTitle>Edit Profile</DialogTitle>
              <DialogDescription>
                Update your personal information.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name</Label>
                  <Input
                    id="firstName"
                    value={form.firstName}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input
                    id="lastName"
                    value={form.lastName}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  placeholder="e.g. +91 98765 43210"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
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

              <div className="space-y-2">
                <Label htmlFor="emergencyContact">Emergency Contact</Label>
                <Input
                  id="emergencyContact"
                  placeholder="Name & phone"
                  value={form.emergencyContact}
                  onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Textarea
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
                onClick={() => setEditOpen(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
