"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <path d="M2 23 L10 10 L15 17 L19 12 L26 23 Z" fill="none" stroke="#A4DEF9" strokeWidth={2} strokeLinejoin="round" />
      <circle cx={21} cy={6} r={2.5} fill="#FEF9D7" />
    </svg>
  );
}

const STEPS = ["Describe trail", "Edit guide", "Publish"];

export function AppHeader({ step, right }: { step?: 1 | 2 | 3; right?: React.ReactNode }) {
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4 bg-indigo px-6 py-3.5 text-white sm:px-8">
        <Link href="/" className="flex items-center gap-2.5 text-white no-underline">
          <Logo />
          <span className="font-display text-xl font-bold">Trailside Lessons</span>
        </Link>
        {step ? (
          <ol className="m-0 flex list-none flex-wrap gap-1.5 p-0 text-[13px]" aria-label="Steps">
            {STEPS.map((s, i) => (
              <li
                key={s}
                aria-current={step === i + 1 ? "step" : undefined}
                className={cn("rounded-full px-3 py-2", step === i + 1 && "bg-icy font-semibold text-indigo")}
              >
                {i + 1} {s}
              </li>
            ))}
          </ol>
        ) : (
          right
        )}
      </header>
      <ModeBanner />
    </>
  );
}

/** Tells the teacher when AI or storage are running in demo mode. */
function ModeBanner() {
  const [s, setS] = useState<{ ai: string; storage: string; onVercel: boolean } | null>(null);
  useEffect(() => {
    fetch("/api/status").then((r) => r.json()).then(setS).catch(() => {});
  }, []);
  if (!s || (s.ai === "claude" && s.storage === "supabase")) return null;
  const parts = [
    s.ai === "demo" && "AI is in demo mode (add ANTHROPIC_API_KEY)",
    s.storage !== "supabase" && (s.onVercel ? "data is temporary until Supabase is connected" : "data is saved in a local file"),
  ].filter(Boolean);
  return (
    <div role="status" className="bg-icy px-6 py-2 text-center text-sm font-medium text-indigo sm:px-8">
      Demo setup: {parts.join("; ")}.
    </div>
  );
}

export function PageShell({ children, className }: { children: React.ReactNode; className?: string }) {
  return <main className={cn("mx-auto flex max-w-[1120px] flex-col gap-6 px-6 pt-8 pb-14 sm:px-8", className)}>{children}</main>;
}

export function ErrorNote({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-[10px] border-[1.5px] border-indigo bg-white px-4 py-3 text-[15px] font-medium">
      {children}
    </p>
  );
}
