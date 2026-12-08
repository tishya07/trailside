"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Camera, RefreshCw, Sparkles } from "lucide-react";
import { AppHeader, ErrorNote, PageShell } from "@/components/app-header";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { api, timeAgo } from "@/lib/client";
import type { Analysis, Feedback, GroupKind, JournalEntry, Lesson, StudentSession } from "@/lib/types";
import { cn } from "@/lib/utils";

type Results = { lesson: Lesson; sessions: StudentSession[]; entries: JournalEntry[]; analyses: Analysis[]; feedback: Feedback[] };

const BAR: Record<GroupKind, string> = { correct: "bg-sea", partial: "bg-icy", misconception: "bg-indigo", off_topic: "bg-[#9A9A9A]" };

export default function ResultsPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<Results | null>(null);
  const [stopId, setStopId] = useState<string | null>(null);
  const [groupIdx, setGroupIdx] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [fbIdx, setFbIdx] = useState(0);

  const load = useCallback(
    () =>
      api<Results>(`/api/lessons/${id}/results`)
        .then((d) => {
          setData(d);
          setStopId((s) => s ?? d.lesson.stops[0]?.id ?? null);
        })
        .catch((e) => setErr(e.message)),
    [id],
  );
  useEffect(() => {
    load();
  }, [load]);

  const name = useMemo(() => {
    const m = new Map(data?.sessions.map((s) => [s.id, s.displayName]));
    return (sid: string) => m.get(sid) ?? "Student";
  }, [data]);

  if (!data) {
    return (
      <>
        <AppHeader />
        <PageShell>{err ? <ErrorNote>{err}</ErrorNote> : <p>Loading results…</p>}</PageShell>
      </>
    );
  }

  const { lesson, sessions, entries, analyses, feedback } = data;
  const stop = lesson.stops.find((s) => s.id === stopId) ?? lesson.stops[0];
  const stopEntries = entries.filter((e) => e.stopId === stop?.id);
  const analysis = analyses.find((a) => a.stopId === stop?.id);
  const stale = analysis && stopEntries.some((e) => e.submittedAt > analysis.runAt);
  const group = analysis?.groups[groupIdx];
  const entryById = new Map(entries.map((e) => [e.id, e]));

  async function run<T>(key: string, fn: () => Promise<T>) {
    setBusy(key);
    setErr("");
    try {
      await fn();
      await load();
    } catch (e) {
      setErr((e as Error).message);
    }
    setBusy(null);
  }

  const fbSession = sessions[fbIdx];
  const fb = feedback.find((f) => f.sessionId === fbSession?.id);
  const released = feedback.length > 0 && feedback.filter((f) => f.final).every((f) => f.released);

  return (
    <>
      <AppHeader right={<div className="text-sm">{lesson.trailName} · {entries.length} answers from {sessions.length} students</div>} />
      <PageShell>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link href="/" className="text-sm no-underline">← Back to lessons</Link>
            <h1 className="mt-2 mb-0 text-[36px] leading-tight font-bold">What your class understood</h1>
            <p className="mt-1 mb-0 text-[15px]">{lesson.title}</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link href={`/lessons/${id}/publish`} className={buttonVariants({ variant: "outline" })}>Live trail map</Link>
            <Link href={`/lessons/${id}/scan`} className={buttonVariants({ variant: "outline" })}>
              <Camera className="size-4" aria-hidden="true" /> Add paper responses
            </Link>
          </div>
        </div>
        <ErrorNote>{err}</ErrorNote>

        <nav aria-label="Stops" className="flex flex-wrap gap-2">
          {lesson.stops.map((s, i) => (
            <button
              key={s.id}
              aria-current={s.id === stop?.id}
              onClick={() => {
                setStopId(s.id);
                setGroupIdx(0);
              }}
              className={cn(
                "min-h-11 cursor-pointer rounded-[10px] px-4 text-sm",
                s.id === stop?.id ? "bg-indigo font-semibold text-white" : "bg-white text-indigo",
              )}
            >
              {i + 1} · {s.title}
            </button>
          ))}
        </nav>

        <div className="flex flex-wrap items-start gap-5.5">
          <section className="flex min-w-0 flex-[999_1_520px] flex-col gap-4 rounded-2xl bg-white p-6.5">
            <h2 className="m-0 text-xl font-bold">{stop?.ask}</h2>
            <div className="flex flex-wrap items-center gap-3">
              <p className="m-0 text-sm">
                {stopEntries.length} answers
                {analysis ? ` · sorted ${timeAgo(analysis.runAt)}` : ""}
                {stale ? " · new answers since then" : ""}
              </p>
              <Button
                size="sm"
                variant={analysis && !stale ? "outline" : "default"}
                disabled={!stopEntries.length || !!busy}
                onClick={() => run("analyze", () => api(`/api/lessons/${id}/analyze`, { json: { stopId: stop.id } }))}
              >
                {analysis ? <RefreshCw className="size-4" aria-hidden="true" /> : <Sparkles className="size-4 text-mint" aria-hidden="true" />}
                {busy === "analyze" ? "Sorting answers…" : analysis ? "Sort again" : "Sort answers into groups"}
              </Button>
            </div>

            {!stopEntries.length && <p className="m-0 rounded-xl bg-cornsilk p-4">No answers for this stop yet. They appear here as students save them.</p>}

            {analysis && (
              <>
                <div className="flex flex-col gap-2.5">
                  {analysis.groups.map((g, i) => (
                    <button
                      key={i}
                      aria-pressed={groupIdx === i}
                      onClick={() => setGroupIdx(i)}
                      className={cn(
                        "flex w-full cursor-pointer flex-col gap-2 rounded-xl bg-white px-4 py-3.5 text-left text-indigo",
                        groupIdx === i ? "border-[2.5px] border-indigo" : "border-[1.5px] border-[#D8D8D8]",
                      )}
                    >
                      <span className="flex justify-between gap-3 text-[15px] font-semibold">
                        <span>{g.label}</span>
                        <span className="whitespace-nowrap">{g.entryIds.length} {g.entryIds.length === 1 ? "student" : "students"}</span>
                      </span>
                      <span className="block h-3.5 overflow-hidden rounded-full bg-[#F2F2F2]">
                        <span className={cn("block h-full rounded-full", BAR[g.kind])} style={{ width: `${Math.round((g.entryIds.length / stopEntries.length) * 100)}%` }} />
                      </span>
                    </button>
                  ))}
                </div>
                {group && (
                  <div className="flex flex-col gap-2.5 rounded-xl bg-cornsilk p-4.5">
                    <div className="text-[13px] font-semibold tracking-wider uppercase">{group.label} · what students wrote</div>
                    <div className="text-[15px] leading-relaxed">{group.description}</div>
                    {group.entryIds.map((eid) => {
                      const e = entryById.get(eid);
                      if (!e) return null;
                      return (
                        <blockquote key={eid} className="m-0 flex gap-3 rounded-lg bg-white px-3.5 py-3 text-[15px] leading-snug">
                          {e.imageDataUrl && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={e.imageDataUrl} alt={`Sketch by ${name(e.sessionId)}`} className="size-16 flex-none rounded-md object-cover" />
                          )}
                          <span>
                            “{e.answer || "(blank)"}” <span className="text-[13px]">— {name(e.sessionId)}{e.source === "paper" ? " · paper" : ""}</span>
                          </span>
                        </blockquote>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </section>

          <aside className="flex flex-[1_1_320px] flex-col gap-4">
            {analysis?.nextStep && (
              <div className="rounded-2xl bg-indigo p-5.5 text-[15px] leading-relaxed text-white">
                <div className="mb-1.5 font-semibold text-mint">Plan for next class</div>
                {analysis.nextStep}
              </div>
            )}
            <div className="flex flex-col gap-3 rounded-2xl bg-white p-5.5">
              <h2 className="m-0 text-lg font-bold">Student feedback</h2>
              {sessions.length === 0 ? (
                <p className="m-0 text-sm">Feedback appears once students have joined.</p>
              ) : (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!!busy}
                    onClick={() => run("draft", () => api(`/api/lessons/${id}/feedback`, { json: { action: "draft" } }))}
                  >
                    <Sparkles className="size-4" aria-hidden="true" />
                    {busy === "draft" ? "Drafting…" : feedback.length ? "Draft for students without feedback" : "Draft feedback for every student"}
                  </Button>
                  {fbSession && (
                    <FeedbackEditor
                      key={fbSession.id + (fb?.final ?? "")}
                      studentName={fbSession.displayName}
                      initial={fb?.final ?? ""}
                      released={!!fb?.released}
                      onSave={(final) => api(`/api/lessons/${id}/feedback`, { json: { action: "save", sessionId: fbSession.id, final } }).then(load)}
                    />
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <Button variant="outline" size="sm" disabled={fbIdx === 0} onClick={() => setFbIdx(fbIdx - 1)}>Previous</Button>
                    <Button variant="outline" size="sm" disabled={fbIdx >= sessions.length - 1} onClick={() => setFbIdx(fbIdx + 1)}>Next student</Button>
                    <span className="text-[13px]">{fbIdx + 1} of {sessions.length}</span>
                  </div>
                  <Button
                    variant={released ? "icy" : "default"}
                    disabled={!feedback.some((f) => f.final) || !!busy}
                    onClick={() => run("release", () => api(`/api/lessons/${id}/feedback`, { json: { action: "release", release: !released } }))}
                  >
                    {released ? "Released to students · Take back" : "Release feedback to class"}
                  </Button>
                </>
              )}
            </div>
          </aside>
        </div>
      </PageShell>
    </>
  );
}

function FeedbackEditor({
  studentName, initial, released, onSave,
}: { studentName: string; initial: string; released: boolean; onSave: (t: string) => Promise<unknown> }) {
  const [text, setText] = useState(initial);
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor="fb" className="text-[15px] font-semibold">{studentName}</label>
        {released && <Badge variant="mint">Released</Badge>}
      </div>
      <Textarea
        id="fb" rows={5} value={text} placeholder="Draft feedback, or write your own."
        onChange={(e) => {
          setText(e.target.value);
          setState("idle");
        }}
        onBlur={async () => {
          if (text === initial) return;
          setState("saving");
          await onSave(text);
          setState("saved");
        }}
      />
      <span className="text-[13px]" aria-live="polite">{state === "saving" ? "Saving…" : state === "saved" ? "Saved" : "Saves when you click away."}</span>
    </div>
  );
}
