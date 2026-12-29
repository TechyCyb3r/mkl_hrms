"use client";

import { useState } from "react";
import { KeyRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import apiClient from "@/lib/api-client";
import { AuthPageShell } from "@/components/auth/auth-page-shell";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await apiClient.post("/auth/forgot-password", { email });
      if (typeof window !== "undefined") {
        window.localStorage.setItem("worksphere-reset-email", email);
      }
      toast.success("Password reset link sent to your email!");
      router.push(`/reset-password?email=${encodeURIComponent(email)}`);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to send reset link";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPageShell
      badge="Password recovery"
      title="HRMS Pro"
      description="Request the reset code, then continue on the next screen to set a new password."
      icon={KeyRound}
      footer={
        <>
          Remember your password? <Link href="/login" className="font-medium text-blue-700 hover:text-blue-800">Sign in</Link>
        </>
      }
    >
      <Card className="border-slate-200 bg-white shadow-xl shadow-slate-200/70">
        <CardHeader className="space-y-1 border-b border-slate-200/80 pb-6">
          <CardTitle className="text-center text-2xl font-semibold text-slate-950">Forgot password?</CardTitle>
          <CardDescription className="text-center text-slate-500">Enter your email and we&apos;ll continue the reset flow.</CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email address</Label>
              <Input id="email" type="email" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required disabled={loading} />
            </div>

            <Button type="submit" className="w-full bg-blue-600 text-white hover:bg-blue-700" disabled={loading}>
              {loading ? "Sending..." : "Continue"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </AuthPageShell>
  );
}
