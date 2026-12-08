"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { AppHeader, ErrorNote, PageShell } from "@/components/app-header";
import { TrailMap } from "@/components/trail-map";
import { Button, buttonVariants } from "@/components/ui/button";
import { api } from "@/lib/client";
import { CHECKLIST_ITEMS, type Lesson } from "@/lib/types";
import { cn } from "@/lib/utils";

type Live = { joined: number; atStop: Record<string, number>; answers: number };

export default function Publish() {
  const { id } = useParams<{ id: string }>();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [live, setLive] = useState<Live | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => "",
  );

  useEffect(() => {
    api<{ lesson: Lesson }>(`/api/lessons/${id}`).then((d) => setLesson(d.lesson)).catch((e) => setErr(e.message));
  }, [id]);

  const published = lesson?.status === "published";
  // Live trip view refreshes every 5 seconds while the lesson is published.
  useEffect(() => {
    if (!published) return;
    const load = () => api<Live>(`/api/lessons/${id}/live`).then(setLive).catch(() => {});
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [id, published]);

  if (!lesson) {
    return (
      <>
        <AppHeader step={3} />
        <PageShell>{err ? <ErrorNote>{err}</ErrorNote> : <p>Loading…</p>}</PageShell>
      </>
    );
  }

  const done = lesson.checklist.filter(Boolean).length;
  const ready = done === CHECKLIST_ITEMS.length;

  async function toggle(i: number) {
    const checklist = lesson!.checklist.map((v, j) => (j === i ? !v : v));
    setLesson({ ...lesson!, checklist });
    try {
      const d = await api<{ lesson: Lesson }>(`/api/lessons/${id}`, { method: "PATCH", json: { checklist } });
      setLesson(d.lesson);
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  async function publish() {
    setBusy(true);
    setErr("");
    try {
      const d = await api<{ lesson: Lesson }>(`/api/lessons/${id}/publish`, { method: "POST" });
      setLesson(d.lesson);
    } catch (e) {
      setErr((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <>
      <AppHeader step={3} />
      <PageShell className="flex-row flex-wrap items-start gap-7">
        <section className="flex min-w-0 flex-[999_1_520px] flex-col gap-5 rounded-2xl bg-white p-8">
          <div>
            <Link href={`/lessons/${id}`} className="text-sm no-underline">← Back to field guide</Link>
            <h1 className="mt-2.5 mb-1.5 text-[34px] leading-tight font-bold">Before you head out</h1>
            <p className="m-0 text-[15px]">Check every item to publish. Students can&apos;t join until you do. Unchecking an item takes the lesson offline.</p>
          </div>
          <div className="flex flex-col gap-2.5">
            {CHECKLIST_ITEMS.map((label, i) => (
              <label
                key={label}
                className={cn(
                  "flex min-h-13 cursor-pointer items-center gap-3.5 rounded-[10px] px-4",
                  lesson.checklist[i] ? "bg-icy" : "border-[1.5px] border-sea bg-white",
                )}
              >
                <input type="checkbox" checked={lesson.checklist[i]} onChange={() => toggle(i)} className="size-5.5 flex-none accent-sea" />
                <span className="text-base">{label}</span>
              </label>
            ))}
          </div>
          <div className="text-sm font-semibold" aria-live="polite">{done} of {CHECKLIST_ITEMS.length} checked</div>
          <ErrorNote>{err}</ErrorNote>
          {!published && (
            <Button size="lg" className="self-start" disabled={!ready || busy} onClick={publish}>
              {busy ? "Publishing…" : "Publish lesson"}
            </Button>
          )}
        </section>

        <aside className="flex flex-[1_1_300px] flex-col gap-4">
          {published ? (
            <>
              <div className="flex flex-col gap-2.5 rounded-2xl bg-indigo p-7 text-white">
                <div className="text-sm font-semibold text-icy">Class code</div>
                <div className="font-display text-[52px] font-bold tracking-[0.12em]">{lesson.classCode}</div>
                <p className="m-0 text-[15px] leading-relaxed">
                  Students go to <strong className="break-all">{origin.replace(/^https?:\/\//, "")}/join</strong>, type this code and their first name with last initial.
                </p>
                <Link href={`/lessons/${id}/results`} className={buttonVariants({ variant: "icy", className: "mt-1.5" })}>
                  See answers and groups →
                </Link>
              </div>
              <div className="flex flex-col gap-2.5 rounded-2xl bg-white p-4.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="m-0 text-lg font-bold">On the trail now</h2>
                  <span className="text-[13px] font-semibold">{live ? `${live.joined} joined` : "…"}</span>
                </div>
                <TrailMap stops={lesson.stops} labels={false} counts={live?.atStop} title="Live trail map: number of students at each stop" />
                <p className="m-0 text-sm leading-snug">
                  Badges show how many students are at each stop. Updates every 5 seconds.
                  {live ? ` ${live.answers} answers so far.` : ""}
                </p>
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-2 rounded-2xl border-2 border-dashed border-sea bg-white p-7">
              <div className="text-sm font-semibold">Class code</div>
              <div className="font-display text-[52px] font-bold tracking-[0.12em] text-sea">------</div>
              <p className="m-0 text-[15px]">Appears after you publish.</p>
            </div>
          )}
          <div className="rounded-2xl bg-icy p-5.5 text-[15px] leading-relaxed">
            <strong>No signal on the trail?</strong> Print the field guide and collect answers on paper. Afterward,{" "}
            <Link href={`/lessons/${id}/scan`} className="font-semibold">snap a photo of each page</Link> and the app types the answers in.
          </div>
        </aside>
      </PageShell>
    </>
  );
}
