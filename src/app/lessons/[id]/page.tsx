"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Printer, Trash2 } from "lucide-react";
import { AppHeader, ErrorNote, PageShell } from "@/components/app-header";
import { TrailMap } from "@/components/trail-map";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { api } from "@/lib/client";
import type { Lesson, Stop } from "@/lib/types";

type SaveState = "saved" | "saving" | "error";

export default function FieldGuideEditor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [err, setErr] = useState("");
  const [save, setSave] = useState<SaveState>("saved");
  const [editing, setEditing] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<Partial<Lesson> | null>(null);

  useEffect(() => {
    api<{ lesson: Lesson }>(`/api/lessons/${id}`).then((d) => setLesson(d.lesson)).catch((e) => setErr(e.message));
  }, [id]);

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    const patch = pending.current;
    pending.current = null;
    if (!patch) return;
    setSave("saving");
    try {
      await api(`/api/lessons/${id}`, { method: "PATCH", json: patch });
      setSave("saved");
    } catch (e) {
      setSave("error");
      setErr((e as Error).message);
    }
  }, [id]);

  // R2: every change autosaves after a short pause.
  const update = (patch: Partial<Lesson>) => {
    setLesson((l) => (l ? { ...l, ...patch } : l));
    pending.current = { ...(pending.current ?? {}), ...patch };
    setSave("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, 700);
  };

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (pending.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  if (!lesson) {
    return (
      <>
        <AppHeader step={2} />
        <PageShell>{err ? <ErrorNote>{err}</ErrorNote> : <p>Loading your field guide…</p>}</PageShell>
      </>
    );
  }

  const stops = lesson.stops;
  const setStops = (s: Stop[]) => update({ stops: s });
  const setStop = (sid: string, patch: Partial<Stop>) => setStops(stops.map((s) => (s.id === sid ? { ...s, ...patch } : s)));
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= stops.length) return;
    const s = [...stops];
    [s[i], s[j]] = [s[j], s[i]];
    setStops(s);
  };
  const add = () => {
    const sid = crypto.randomUUID();
    setStops([...stops, { id: sid, title: "New stop", look: "", observe: "", ask: "", keyConcepts: "", x: 300, y: 220 }]);
    setEditing(sid);
  };

  return (
    <>
      <AppHeader step={2} />
      <PageShell>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0 flex-[1_1_480px]">
            <div className="mb-2.5 flex flex-wrap gap-2">
              <Badge>{lesson.standard}</Badge>
              <Badge variant="plain">Grade {lesson.grade} · {lesson.minutes} min</Badge>
              <Badge variant={save === "error" ? "default" : "plain"} aria-live="polite">
                {save === "saving" ? "Saving…" : save === "error" ? "Not saved" : "Saved"}
              </Badge>
              {lesson.status === "published" && <Badge variant="mint">Published · {lesson.classCode}</Badge>}
            </div>
            <label htmlFor="title" className="sr-only">Lesson title</label>
            <input
              id="title" value={lesson.title} onChange={(e) => update({ title: e.target.value })}
              className="w-full rounded-lg border-0 bg-transparent p-0 font-display text-[36px] leading-tight font-bold text-indigo hover:bg-white/60"
            />
            <p className="mt-1.5 mb-0 text-[15px]">AI draft. Review each stop: you know the trail better than the AI does.</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link href="/lessons/new" className={buttonVariants({ variant: "outline" })}>Start over</Link>
            <Button
              onClick={async () => {
                await flush();
                router.push(`/lessons/${id}/publish`);
              }}
              disabled={stops.length === 0}
            >
              Continue to safety check →
            </Button>
          </div>
        </div>
        <ErrorNote>{err}</ErrorNote>

        <section aria-label="Trail map" className="flex flex-wrap items-center gap-6 rounded-2xl bg-white p-5">
          <div className="min-w-0 flex-[999_1_520px]">
            <TrailMap stops={stops} editable onMove={(sid, x, y) => setStop(sid, { x, y })} />
          </div>
          <div className="flex flex-[1_1_240px] flex-col gap-3 text-[15px] leading-relaxed">
            <h2 className="m-0 text-[22px] font-bold">Trail map</h2>
            <p className="m-0">Pins start in a loop from the trailhead. <strong>Drag a pin</strong> to where the stop really is.</p>
            <p className="m-0">On the trip, students see this map with a <strong>You are here</strong> marker, and you see how many students are at each stop.</p>
            <Button variant="outline" size="sm" className="self-start" onClick={() => window.print()}>
              <Printer className="size-4" aria-hidden="true" /> Print map with guide
            </Button>
          </div>
        </section>

        <ol aria-label="Stops" className="m-0 flex list-none flex-col gap-3.5 p-0">
          {stops.map((s, i) => (
            <li key={s.id} className="flex items-stretch gap-4.5">
              <div className="flex w-12 flex-none flex-col items-center">
                <div className="flex size-11 items-center justify-center rounded-full bg-sea font-display text-xl font-bold text-white">{i + 1}</div>
                {i < stops.length - 1 && <div className="mt-1.5 w-0 flex-1 border-l-[3px] border-dashed border-sea" />}
              </div>
              <div className="flex min-w-0 flex-1 flex-wrap gap-4 rounded-[14px] bg-white p-5">
                {editing === s.id ? (
                  <div className="flex min-w-0 flex-[999_1_420px] flex-col gap-3">
                    <Field label="Stop name" id={`t-${s.id}`}>
                      <Input id={`t-${s.id}`} value={s.title} onChange={(e) => setStop(s.id, { title: e.target.value })} />
                    </Field>
                    <Field label="Look for" id={`l-${s.id}`}>
                      <Textarea id={`l-${s.id}`} rows={2} value={s.look} onChange={(e) => setStop(s.id, { look: e.target.value })} />
                    </Field>
                    <Field label="Observe" id={`o-${s.id}`}>
                      <Textarea id={`o-${s.id}`} rows={2} value={s.observe} onChange={(e) => setStop(s.id, { observe: e.target.value })} />
                    </Field>
                    <Field label="Question students answer" id={`a-${s.id}`}>
                      <Textarea id={`a-${s.id}`} rows={2} value={s.ask} onChange={(e) => setStop(s.id, { ask: e.target.value })} />
                    </Field>
                    <Field label="Answer key (only you see this; the AI uses it to sort answers)" id={`k-${s.id}`}>
                      <Textarea id={`k-${s.id}`} rows={2} value={s.keyConcepts} onChange={(e) => setStop(s.id, { keyConcepts: e.target.value })} />
                    </Field>
                  </div>
                ) : (
                  <div className="flex min-w-0 flex-[999_1_420px] flex-col gap-2">
                    <h2 className="m-0 text-xl font-bold">{s.title}</h2>
                    <div className="text-[15px] leading-relaxed"><strong>Look for:</strong> {s.look || <em>Add what to look for</em>}</div>
                    <div className="text-[15px] leading-relaxed"><strong>Observe:</strong> {s.observe || <em>Add an observation prompt</em>}</div>
                    <div className="rounded-lg bg-icy px-3 py-2 text-[15px] leading-relaxed"><strong>Ask:</strong> {s.ask || <em>Add a question</em>}</div>
                    {s.keyConcepts && <div className="text-sm"><strong>Answer key:</strong> {s.keyConcepts}</div>}
                  </div>
                )}
                <div className="flex flex-[1_1_140px] flex-col gap-2">
                  <Button variant="outline" size="sm" onClick={() => setEditing(editing === s.id ? null : s.id)}>
                    <Pencil className="size-4" aria-hidden="true" /> {editing === s.id ? "Done" : "Edit"}
                  </Button>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="flex-1" aria-label={`Move ${s.title} up`} onClick={() => move(i, -1)} disabled={i === 0}>
                      <ArrowUp className="size-4" aria-hidden="true" />
                    </Button>
                    <Button variant="outline" size="sm" className="flex-1" aria-label={`Move ${s.title} down`} onClick={() => move(i, 1)} disabled={i === stops.length - 1}>
                      <ArrowDown className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setStops(stops.filter((x) => x.id !== s.id))}>
                    <Trash2 className="size-4" aria-hidden="true" /> Delete stop
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ol>
        <Button variant="outline" className="ml-16.5 self-start border-2 border-dashed border-sea" onClick={add} disabled={stops.length >= 12}>
          <Plus className="size-4" aria-hidden="true" /> Add a stop
        </Button>
      </PageShell>
    </>
  );
}

function Field({ label, id, children }: { label: string; id: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}
