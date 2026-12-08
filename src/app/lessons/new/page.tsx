"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Sparkles } from "lucide-react";
import { AppHeader, ErrorNote, PageShell } from "@/components/app-header";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { api } from "@/lib/client";
import { TOPICS } from "@/lib/ngss";
import { cn } from "@/lib/utils";

export default function NewLesson() {
  const router = useRouter();
  const [trailName, setTrailName] = useState("");
  const [trailDescription, setDesc] = useState("");
  const [grade, setGrade] = useState("7");
  const [topic, setTopic] = useState(TOPICS[0].label);
  const [minutes, setMinutes] = useState(90);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [touched, setTouched] = useState(false);

  const missingName = touched && !trailName.trim();
  const missingDesc = touched && !trailDescription.trim();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    setErr("");
    if (!trailName.trim() || !trailDescription.trim()) return; // R1: no request with blank required fields
    setBusy(true);
    try {
      const { lesson } = await api<{ lesson: { id: string } }>("/api/lessons", {
        json: { trailName, trailDescription, grade, topic, minutes },
      });
      router.push(`/lessons/${lesson.id}`);
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <>
      <AppHeader step={1} />
      <PageShell className="flex-row flex-wrap items-start gap-7">
        <form onSubmit={submit} noValidate className="flex min-w-0 flex-[999_1_560px] flex-col gap-5.5 rounded-2xl bg-white p-8">
          <div>
            <Link href="/" className="text-sm no-underline">← Back to lessons</Link>
            <h1 className="mt-2.5 mb-0 text-[34px] leading-tight font-bold">Where are you taking your class?</h1>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="trail">Trail or park</Label>
            <Input
              id="trail" value={trailName} onChange={(e) => setTrailName(e.target.value)}
              placeholder="e.g. Elings Park, south trail loop" aria-invalid={missingName} aria-describedby={missingName ? "trail-err" : undefined}
            />
            {missingName && <span id="trail-err" className="text-sm font-semibold">Name the trail or park.</span>}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="desc">What will students see there?</Label>
            <Textarea
              id="desc" rows={4} value={trailDescription} onChange={(e) => setDesc(e.target.value)}
              placeholder="e.g. Oak woodland, a seasonal creek with a sharp bend, exposed sandstone bluffs, a gully on the hillside"
              aria-invalid={missingDesc} aria-describedby="desc-help"
            />
            <span id="desc-help" className={cn("text-[13px]", missingDesc && "font-semibold")}>
              {missingDesc ? "Describe a few real features so the stops match your trail." : "The AI only knows what you type here, so name real features."}
            </span>
          </div>

          <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
            <legend className="mb-2 p-0 text-[15px] font-semibold">Grade</legend>
            <div className="flex flex-wrap gap-2.5">
              {["6", "7", "8"].map((g) => (
                <button
                  key={g} type="button" aria-pressed={grade === g} onClick={() => setGrade(g)}
                  className={cn(
                    "min-h-12 cursor-pointer rounded-[10px] border-[1.5px] px-5 text-[15px] font-semibold",
                    grade === g ? "border-indigo bg-indigo text-white" : "border-sea bg-white text-indigo",
                  )}
                >
                  Grade {g}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="topic">Science topic</Label>
              <Select id="topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
                {TOPICS.map((t) => <option key={t.label}>{t.label}</option>)}
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="len">Time on the trail</Label>
              <Select id="len" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
                <option value={60}>60 minutes (4 stops)</option>
                <option value={90}>90 minutes (5 stops)</option>
                <option value={120}>2 hours (6 stops)</option>
              </Select>
            </div>
          </div>

          <ErrorNote>{err}</ErrorNote>
          <Button type="submit" size="lg" className="self-start" disabled={busy}>
            <Sparkles className="size-[18px] text-mint" aria-hidden="true" />
            {busy ? "Writing your field guide…" : "Generate field guide"}
          </Button>
        </form>

        <aside className="flex flex-[1_1_280px] flex-col gap-4">
          <div className="rounded-2xl bg-icy p-6">
            <h2 className="mt-0 mb-3 text-xl font-bold">You&apos;ll get</h2>
            <ul className="m-0 flex flex-col gap-2 pl-5 text-[15px] leading-relaxed">
              <li>4 to 6 stops matched to your trail</li>
              <li>What to look for, one observation prompt and one question per stop</li>
              <li>A trail map you can adjust</li>
              <li>An NGSS standard tag and a pre-trip safety checklist</li>
            </ul>
          </div>
          <div className="rounded-2xl bg-white p-6 text-[15px] leading-relaxed">
            <h2 className="mt-0 mb-2 text-lg font-bold">You stay in charge</h2>
            Every stop can be edited, moved or deleted before anything reaches students.
          </div>
        </aside>
      </PageShell>
    </>
  );
}
