"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import Image from "next/image";
import { motion } from "framer-motion";

interface AuthPageShellProps {
  badge: string;
  title: string;
  description: string;
  icon: LucideIcon;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthPageShell({
  badge,
  title,
  description,
  icon: Icon,
  children,
  footer,
}: AuthPageShellProps) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#f3f6fa] text-slate-950">
      <div className="relative grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative hidden flex-col justify-between overflow-hidden border-r border-[#18365f] bg-[#071a36] px-10 py-10 text-white lg:flex">
          <div className="pointer-events-none absolute -right-32 top-16 size-[28rem] rounded-full border-[36px] border-amber-400/90 opacity-90" />
          <div className="pointer-events-none absolute -bottom-24 -left-20 h-48 w-[130%] -rotate-6 rounded-[50%] bg-[#0756a4]" />
          <div>
            <div className="flex items-center gap-3">
              <Image src="/mkl-logo.svg" alt="MKL Civil Consultant Services" width={56} height={48} className="h-12 w-14 object-contain" priority />
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-amber-400">MKL C&amp;S</p>
                <h1 className="text-2xl font-semibold text-white">{title}</h1>
              </div>
            </div>

            <div className="mt-12 max-w-xl space-y-6">
              <span className="inline-flex rounded-full border border-amber-300/30 bg-amber-300/10 px-4 py-2 text-sm text-amber-200">
                {badge}
              </span>
              <p className="text-5xl font-semibold tracking-tight text-balance text-white">
                {title}
              </p>
              <p className="max-w-lg text-lg leading-8 text-slate-300">
                {description}
              </p>
            </div>
          </div>

          <div className="grid max-w-xl gap-4 sm:grid-cols-3">
            {[
              ["Fast", "onboarding"],
              ["Clean", "workflow"],
              ["Secure", "by default"],
            ].map(([value, label]) => (
              <div key={label} className="rounded-xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm">
                <div className="text-2xl font-semibold text-white">{value}</div>
                <div className="text-sm text-slate-400">{label}</div>
              </div>
            ))}
          </div>
        </section>

        <main className="flex items-center justify-center px-3 py-8 sm:px-6 lg:px-10">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="w-full max-w-md"
          >
            <div className="mb-6 flex items-center justify-center gap-3 lg:hidden">
              <Image src="/mkl-logo.svg" alt="MKL Civil Consultant Services" width={48} height={44} className="h-11 w-12 object-contain" />
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">MKL C&amp;S</p>
                <p className="flex items-center gap-1.5 text-sm text-slate-500">{badge}<Icon className="h-3.5 w-3.5 text-primary" /></p>
              </div>
            </div>

            {children}

            {footer ? <div className="mt-6 text-center text-sm text-slate-600">{footer}</div> : null}
            <div className="mt-3 text-center text-[11px] leading-4 text-slate-500 sm:text-xs">
              Developed and designed by <a href="https://thehimanshu.me" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Himanshu Agarwal</a>
            </div>
          </motion.div>
        </main>
      </div>
    </div>
  );
}
