"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Plus, Waves, Trees, MountainSnow } from "lucide-react";
import { AppHeader, ErrorNote, PageShell } from "@/components/app-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { api, timeAgo } from "@/lib/client";

type Row = {
  id: string; title: string; trailName: string; grade: string; standard: string; status: "draft" | "published";
  stopCount: number; checklistDone: number; updatedAt: string; responses: number; students: number; feedbackToReview: number;
};

const ICONS = [Waves, Trees, MountainSnow];
const TILE = ["bg-sea text-white", "bg-icy text-indigo", "bg-indigo text-icy"];

export default function Dashboard() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    api<{ lessons: Row[] }>("/api/lessons").then((d) => setRows(d.lessons)).catch((e) => setErr(e.message));
  }, []);

  const published = rows?.filter((r) => r.status === "published").length ?? 0;
  const responses = rows?.reduce((a, r) => a + r.responses, 0) ?? 0;
  const toReview = rows?.reduce((a, r) => a + r.feedbackToReview, 0) ?? 0;

  return (
    <>
      <AppHeader
        right={
          <nav className="flex flex-wrap gap-2" aria-label="Main">
            <Link href="/" className="rounded-lg bg-icy px-4 py-2.5 text-sm font-semibold text-indigo no-underline">Lessons</Link>
            <Link href="/join" className="rounded-lg px-4 py-2.5 text-sm text-white no-underline hover:underline">Student join page</Link>
          </nav>
        }
      />
      <PageShell>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="m-0 text-[40px] leading-tight font-bold">Your field lessons</h1>
            <p className="mt-2 mb-0 text-base">Turn a local trail into a standards-aligned lesson in one prep period.</p>
          </div>
          <Link href="/lessons/new" className={buttonVariants({ size: "lg" })}>
            <Plus className="size-5" aria-hidden="true" />
            New lesson
          </Link>
        </div>

        <ErrorNote>{err}</ErrorNote>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Stat label="Lessons published" value={published} />
          <Stat label="Student responses" value={responses} />
          <Stat label="Feedback waiting for review" value={toReview} tone="bg-icy" />
        </div>

        <section aria-label="Lessons" className="flex flex-col gap-3">
          <h2 className="m-0 text-[22px] font-bold">Recent lessons</h2>
          {rows === null && !err && <p>Loading lessons…</p>}
          {rows?.length === 0 && (
            <div className="rounded-2xl border-2 border-dashed border-sea bg-white p-8 text-center">
              <p className="m-0 text-lg font-semibold">No lessons yet</p>
              <p className="mt-1 mb-4">Describe a trail near your school and get a field guide in under a minute.</p>
              <Link href="/lessons/new" className={buttonVariants()}>Create your first lesson</Link>
            </div>
          )}
          {rows?.map((r, i) => {
            const Icon = ICONS[i % 3];
            const href = r.status === "published" ? (r.responses ? `/lessons/${r.id}/results` : `/lessons/${r.id}/publish`) : `/lessons/${r.id}`;
            return (
              <Link
                key={r.id}
                href={href}
                className="flex flex-wrap items-center gap-5 rounded-2xl bg-white p-5 text-indigo no-underline outline-sea hover:outline-2"
              >
                <div className={`flex size-13 items-center justify-center rounded-xl ${TILE[i % 3]}`}>
                  <Icon className="size-6" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-[1_1_300px]">
                  <div className="text-lg font-semibold">{r.title}</div>
                  <div className="mt-1 text-sm">
                    {r.trailName} · Grade {r.grade} · {r.stopCount} stops · {r.standard}
                  </div>
                </div>
                <div className="text-sm">
                  {r.status === "published" ? `${r.responses} responses from ${r.students} students` : `Edited ${timeAgo(r.updatedAt)}`}
                </div>
                {r.status === "published" ? (
                  r.feedbackToReview ? <Badge variant="icy">Feedback to review</Badge> : <Badge variant="mint">Published</Badge>
                ) : (
                  <Badge variant="muted">Draft · safety {r.checklistDone}/5</Badge>
                )}
              </Link>
            );
          })}
        </section>
      </PageShell>
    </>
  );
}

function Stat({ label, value, tone = "bg-white" }: { label: string; value: number; tone?: string }) {
  return (
    <div className={`rounded-[14px] px-5.5 py-5 ${tone}`}>
      <div className="text-[13px] font-semibold tracking-wider uppercase">{label}</div>
      <div className="mt-1.5 font-display text-[40px] font-bold">{value}</div>
    </div>
  );
}
