"use client";

import { useState } from "react";
import { ShieldCheck, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import axios from "axios";
import apiClient from "@/lib/api-client";
import { AuthPageShell } from "@/components/auth/auth-page-shell";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [unverifiedEmail, setUnverifiedEmail] = useState("");
  const [loginMode, setLoginMode] = useState<"employee" | "admin">(() =>
    typeof window !== "undefined" && new URLSearchParams(window.location.search).get("mode") === "admin" ? "admin" : "employee"
  );
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { setUser, setIsAuthenticated } = useAuthStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await apiClient.post("/auth/login", {
        email,
        password,
        loginMode,
      });

      const user = response.data.data;

      setUser(user);
      setIsAuthenticated(true);
      setUnverifiedEmail("");

      toast.success("Login successful!");

      if (user.isFirstLogin) {
        router.push("/change-password");
      } else {
        router.push("/dashboard");
      }
    } catch (error: unknown) {
      const message = axios.isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message || "Login failed"
        : error instanceof Error
          ? error.message
          : "Login failed";
      if (axios.isAxiosError(error) && error.response?.status === 403) {
        setUnverifiedEmail(email);
      }
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPageShell
      badge="Sign in to continue"
      title="HRMS Pro"
      description="Access attendance, payroll, performance, and employee records from one focused workspace."
      icon={ShieldCheck}
      footer={
        <>
          <Link href="/forgot-password" className="font-medium text-blue-700 hover:text-blue-800">Forgot password?</Link>
        </>
      }
    >
      <Card className="border-slate-200 bg-white shadow-xl shadow-slate-200/70">
        <CardHeader className="space-y-1 border-b border-slate-200/80 pb-6">
          <CardTitle className="text-center text-2xl font-semibold text-slate-950">Welcome back</CardTitle>
          <CardDescription className="text-center text-slate-500">Enter your credentials to access your account.</CardDescription>
        </CardHeader>
        <CardContent className="p-4 max-[399px]:p-3 sm:p-6">
          {/* Mode Toggle */}
          <div className="mb-6 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 max-[399px]:gap-0.5">
            <button
              type="button"
              onClick={() => setLoginMode("employee")}
              className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-2 text-sm font-medium transition-all max-[399px]:px-1.5 max-[399px]:text-xs ${
                loginMode === "employee"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              <UserRound className="h-4 w-4" />
              Employee
            </button>
            <button
              type="button"
              onClick={() => setLoginMode("admin")}
              className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-2 text-sm font-medium transition-all max-[399px]:px-1.5 max-[399px]:text-xs ${
                loginMode === "admin"
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              Admin
            </button>
          </div>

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
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
              />
            </div>

            <Button type="submit" className="w-full bg-blue-600 text-white hover:bg-blue-700" disabled={loading}>
              {loading ? "Signing in..." : loginMode === "admin" ? "Sign in as Admin" : "Sign in"}
            </Button>

            {unverifiedEmail ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                <div className="font-medium">Email verification pending</div>
                <p className="mt-1 text-amber-800">Please verify your email to continue.</p>
              </div>
            ) : null}
          </form>
        </CardContent>
      </Card>
    </AuthPageShell>
  );
}
