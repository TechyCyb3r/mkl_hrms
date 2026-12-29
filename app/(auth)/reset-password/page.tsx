"use client";

import { Suspense, useState } from "react";
import { KeyRound } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import apiClient from "@/lib/api-client";
import { AuthPageShell } from "@/components/auth/auth-page-shell";

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordContent />
    </Suspense>
  );
}

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const [formData, setFormData] = useState(() => ({
    email:
      searchParams.get("email") ??
      (typeof window !== "undefined"
        ? window.localStorage.getItem("worksphere-reset-email") || ""
        : ""),
    otp: "",
    password: "",
    confirmPassword: "",
  }));
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (formData.password !== formData.confirmPassword) {
      toast.error("Passwords do not match");
      setLoading(false);
      return;
    }

    try {
      await apiClient.post("/auth/reset-password", {
        email: formData.email,
        otp: formData.otp,
        password: formData.password,
        confirmPassword: formData.confirmPassword,
      });
      toast.success("Password reset successful!");
      router.push("/login");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to reset password";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPageShell
      badge="Password reset"
      title="HRMS Pro"
      description="Use the OTP sent to your email to confirm the password reset and set a new password."
      icon={KeyRound}
      footer={
        <>
          Need to go back? <Link href="/forgot-password" className="font-medium text-blue-700 hover:text-blue-800">Request a new code</Link>
        </>
      }
    >
      <Card className="border-slate-200 bg-white shadow-xl shadow-slate-200/70">
        <CardHeader className="space-y-1 border-b border-slate-200/80 pb-6">
          <CardTitle className="text-center text-2xl font-semibold text-slate-950">Reset password</CardTitle>
          <CardDescription className="text-center text-slate-500">Confirm your email, enter the OTP, then choose a new password.</CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email address</Label>
              <Input id="email" type="email" placeholder="name@example.com" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required disabled={loading} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="otp">OTP code</Label>
              <Input id="otp" type="text" placeholder="123456" value={formData.otp} onChange={(e) => setFormData({ ...formData, otp: e.target.value })} required disabled={loading} maxLength={6} className="text-center text-2xl tracking-[0.45em]" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">New password</Label>
              <Input id="password" type="password" placeholder="••••••••" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} required disabled={loading} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm password</Label>
              <Input id="confirmPassword" type="password" placeholder="••••••••" value={formData.confirmPassword} onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })} required disabled={loading} />
            </div>

            <Button type="submit" className="w-full bg-blue-600 text-white hover:bg-blue-700" disabled={loading}>
              {loading ? "Resetting..." : "Reset password"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </AuthPageShell>
  );
}
