"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Camera, Upload } from "lucide-react";
import { AppHeader, ErrorNote, PageShell } from "@/components/app-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { api, compressImage } from "@/lib/client";
import type { Lesson, StudentSession } from "@/lib/types";

type Read = { studentName: string; answers: { stopId: string; text: string; unclearWords: string[] }[] };

export default function ScanPaper() {
  const { id } = useParams<{ id: string }>();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [sessions, setSessions] = useState<StudentSession[]>([]);
  const [photo, setPhoto] = useState<string | null>(null);
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [unclear, setUnclear] = useState<Record<string, string[]>>({});
  const [who, setWho] = useState<string>("new");
  const [newName, setNewName] = useState("");
  const [busy, setBusy] = useState<"read" | "save" | null>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const camRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadSessions = () =>
    api<{ lesson: Lesson; sessions: StudentSession[] }>(`/api/lessons/${id}/results`).then((d) => {
      setLesson(d.lesson);
      setSessions(d.sessions);
    });
  useEffect(() => {
    loadSessions().catch((e) => setErr(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function onFile(f: File | undefined) {
    if (!f) return;
    setErr("");
    setMsg("");
    try {
      const data = await compressImage(f, 1600, 0.8);
      setPhoto(data);
      setBusy("read");
      const r = await api<Read>(`/api/lessons/${id}/scan`, { json: { image: data } });
      setTexts(Object.fromEntries(r.answers.map((a) => [a.stopId, a.text])));
      setUnclear(Object.fromEntries(r.answers.map((a) => [a.stopId, a.unclearWords])));
      const match = sessions.find((s) => s.displayName.toLowerCase() === r.studentName.trim().toLowerCase());
      if (match) setWho(match.id);
      else {
        setWho("new");
        setNewName(r.studentName);
      }
    } catch (e) {
      setErr((e as Error).message);
    }
    setBusy(null);
  }

  async function confirm() {
    setBusy("save");
    setErr("");
    try {
      const answers = Object.entries(texts).map(([stopId, text]) => ({ stopId, text }));
      const r = await api<{ studentName: string; saved: number }>(`/api/lessons/${id}/paper`, {
        json: { sessionId: who === "new" ? undefined : who, studentName: newName, answers },
      });
      setMsg(`Added ${r.saved} answers to ${r.studentName}'s journal. Take the next photo when you're ready.`);
      setTexts({});
      setUnclear({});
      setPhoto(null);
      setNewName("");
      setWho("new");
      await loadSessions();
    } catch (e) {
      setErr((e as Error).message);
    }
    setBusy(null);
  }

  const filled = Object.values(texts).filter((t) => t.trim()).length;

  return (
    <>
      <AppHeader right={<div className="text-sm">{lesson?.title}</div>} />
      <PageShell>
        <div>
          <Link href={`/lessons/${id}/results`} className="text-sm no-underline">← Back to results</Link>
          <h1 className="mt-2 mb-1 text-[36px] leading-tight font-bold">Add paper responses</h1>
          <p className="m-0 text-[15px]">
            Take a photo of a printed field guide. The app reads the handwriting and fills in the answers below for you to check.
          </p>
        </div>
        <ErrorNote>{err}</ErrorNote>
        {msg && <p role="status" className="m-0 rounded-[10px] bg-mint px-4 py-3 font-semibold text-evergreen">{msg}</p>}

        <div className="flex flex-wrap items-start gap-5.5">
          <section aria-label="Photo" className="flex min-w-0 flex-[1_1_360px] flex-col gap-4 rounded-2xl bg-white p-5.5">
            <div className="flex min-h-64 items-center justify-center overflow-hidden rounded-xl bg-indigo p-4">
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo} alt="Photo of the paper field guide" className="max-h-96 rounded object-contain" />
              ) : (
                <p className="m-0 max-w-60 text-center text-[15px] text-white">Lay the page flat in good light and fill the frame.</p>
              )}
            </div>
            <input ref={camRef} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} onChange={(e) => onFile(e.target.files?.[0])} />
            <input ref={fileRef} type="file" accept="image/*" className="sr-only" tabIndex={-1} onChange={(e) => onFile(e.target.files?.[0])} />
            <div className="flex flex-wrap gap-2.5">
              <Button className="flex-[1_1_140px]" disabled={!!busy} onClick={() => camRef.current?.click()}>
                <Camera className="size-[18px]" aria-hidden="true" /> {busy === "read" ? "Reading handwriting…" : "Take photo"}
              </Button>
              <Button variant="outline" className="flex-[1_1_140px]" disabled={!!busy} onClick={() => fileRef.current?.click()}>
                <Upload className="size-[18px]" aria-hidden="true" /> Upload a scan
              </Button>
            </div>
          </section>

          <section aria-label="What the app read" className="flex min-w-0 flex-[999_1_460px] flex-col gap-3.5 rounded-2xl bg-white p-5.5">
            <h2 className="m-0 text-[22px] font-bold">Check the answers</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="who">Student</Label>
                <Select id="who" value={who} onChange={(e) => setWho(e.target.value)}>
                  <option value="new">New student (type name)</option>
                  {sessions.map((s) => <option key={s.id} value={s.id}>{s.displayName}</option>)}
                </Select>
              </div>
              {who === "new" && (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="nm">Name as written</Label>
                  <Input id="nm" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="First name and last initial" />
                </div>
              )}
            </div>
            {lesson?.stops.map((s, i) => (
              <div key={s.id} className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>Stop {i + 1}</Badge>
                  <label htmlFor={`a-${s.id}`} className="text-sm font-semibold">{s.title}</label>
                  {(unclear[s.id] ?? []).map((w) => <Badge key={w} variant="cornsilk">Check: “{w}”</Badge>)}
                </div>
                <Textarea
                  id={`a-${s.id}`} rows={2} value={texts[s.id] ?? ""} placeholder="Blank on this page"
                  onChange={(e) => setTexts({ ...texts, [s.id]: e.target.value })}
                />
              </div>
            ))}
            <p className="m-0 text-sm leading-snug">Answers are saved exactly as you confirm them, then sorted with the rest of the class.</p>
            <Button size="lg" className="self-start" disabled={!filled || !!busy || (who === "new" && !newName.trim())} onClick={confirm}>
              {busy === "save" ? "Saving…" : `Confirm ${filled} ${filled === 1 ? "answer" : "answers"}`}
            </Button>
          </section>
        </div>
      </PageShell>
    </>
  );
}
