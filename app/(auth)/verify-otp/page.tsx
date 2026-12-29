"use client";

import { Suspense, useState } from "react";
import { MailCheck } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import apiClient from "@/lib/api-client";
import { AuthPageShell } from "@/components/auth/auth-page-shell";

export default function VerifyOTPPage() {
  return (
    <Suspense fallback={null}>
      <VerifyOTPContent />
    </Suspense>
  );
}

function VerifyOTPContent() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState(
    () =>
      searchParams.get("email") ??
      (typeof window !== "undefined"
        ? window.localStorage.getItem("worksphere-pending-email") || ""
        : "")
  );
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await apiClient.post("/auth/verify-otp", { email, otp });
      toast.success("Email verified successfully!");
      router.push("/login");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Invalid OTP";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPageShell
      badge="Email verification"
      title="HRMS Pro"
      description="Confirm your account with the one-time passcode sent to your email address."
      icon={MailCheck}
      footer={
        <>
          Didn&apos;t get the code?{" "}
          <button
            type="button"
            className="font-medium text-blue-700 hover:text-blue-800"
            onClick={async () => {
              if (!email) {
                toast.error("Enter your email first.");
                return;
              }

              try {
                await apiClient.post("/auth/resend-otp", { email });
                toast.success("OTP resent.");
              } catch (error: unknown) {
                const message =
                  error instanceof Error
                    ? error.message
                    : "Failed to resend OTP";
                toast.error(message);
              }
            }}
          >
            Resend OTP
          </button>
        </>
      }
    >
      <Card className="border-slate-200 bg-white shadow-xl shadow-slate-200/70">
        <CardHeader className="space-y-1 border-b border-slate-200/80 pb-6">
          <CardTitle className="text-center text-2xl font-semibold text-slate-950">
            Verify email
          </CardTitle>
          <CardDescription className="text-center text-slate-500">
            Enter the 6-digit code sent to your email.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email address</Label>
              <Input
                id="email"
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="otp">OTP code</Label>
              <Input
                id="otp"
                type="text"
                placeholder="123456"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                required
                disabled={loading}
                maxLength={6}
                className="text-center text-2xl tracking-[0.45em]"
              />
            </div>

            <Button
              type="submit"
              className="w-full bg-blue-600 text-white hover:bg-blue-700"
              disabled={loading}
            >
              {loading ? "Verifying..." : "Verify email"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </AuthPageShell>
  );
}
