"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth-store";
import { Sidebar } from "@/components/dashboard/sidebar";
import { Header } from "@/components/dashboard/header";
import { Breadcrumbs } from "@/components/dashboard/breadcrumbs";
import { MklPreloader } from "@/components/ui/mkl-preloader";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuthStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, isLoading, router]);

  if (isLoading) {
    return <MklPreloader label="Checking your secure session" />;
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
      <div className="flex h-dvh bg-[radial-gradient(ellipse_at_top_left,_rgba(255,255,255,0.85),_transparent_38%),radial-gradient(ellipse_at_bottom_right,_rgba(219,234,254,0.55),_transparent_40%),#e8edf4]">
      {mobileMenuOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-slate-950/30 lg:hidden"
          aria-label="Close navigation"
          onClick={() => setMobileMenuOpen(false)}
        />
      ) : null}
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onMobileClose={() => setMobileMenuOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header onMenuClick={() => setMobileMenuOpen(true)} />
        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-transparent">
          <div className="mx-auto w-full max-w-[1680px] flex-1 p-4 sm:p-6 xl:p-8 max-[399px]:p-3">
            <Breadcrumbs />
            {children}
          </div>
          <footer className="group shrink-0 border-t border-slate-200 bg-white px-2 py-3 text-center text-[11px] leading-4 text-slate-500 sm:px-6 sm:text-sm">
            <span>MKL Civil Consultant Services <span className="mx-1 text-amber-500">•</span> People &amp; Operations</span>
            <a href="https://thehimanshu.me" target="_blank" rel="noopener noreferrer" className="ml-2 text-[10px] text-slate-400 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100 focus:opacity-100">Designed &amp; developed by Himanshu Agarwal</a>
          </footer>
        </main>
      </div>
    </div>
  );
}
