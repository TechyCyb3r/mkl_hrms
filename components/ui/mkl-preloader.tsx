export function MklPreloader({ label = "Loading your workspace" }: { label?: string }) {
  return <div role="status" aria-live="polite" className="flex min-h-[45vh] flex-col items-center justify-center gap-5 px-6 text-center">
    <div className="relative grid size-28 place-items-center">
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full animate-[spin_2.4s_linear_infinite]" aria-hidden="true">
        <circle cx="50" cy="50" r="43" fill="none" stroke="currentColor" strokeOpacity=".12" strokeWidth="3" />
        <path d="M50 7a43 43 0 0 1 42 34" fill="none" stroke="#0756a4" strokeLinecap="round" strokeWidth="4" />
        <path d="M92 59a43 43 0 0 1-27 34" fill="none" stroke="#f5ae00" strokeLinecap="round" strokeWidth="4" />
      </svg>
      <svg viewBox="0 0 128 128" className="size-16 animate-[pulse_1.8s_ease-in-out_infinite]" aria-hidden="true">
        <path d="M13 104c27-9 48-2 69 6 15 6 26 3 37-4-14 15-30 18-48 11-20-8-38-18-58-13Z" fill="#0756A4" />
        <path d="M31 82V19h36v49h13v16" stroke="#0756A4" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M70 42c8-17 30-23 42-12 11 10 10 27 0 38 3-15-5-27-16-32-9-4-17-2-26 6Z" fill="#F5AE00" />
        <path d="m67 87 15-13 14 13M91 87l11-10 13 10" stroke="#101820" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
    <div><p className="font-semibold text-slate-800">MKL C&amp;S</p><p className="mt-1 text-sm text-slate-500">{label}</p></div>
  </div>;
}
