"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Camera, Map as MapIcon } from "lucide-react";
import { Landscape } from "@/components/trail-map";
import { api, compressImage } from "@/lib/client";
import { cn } from "@/lib/utils";
import { useTrail, type TrailStop } from "../../use-trail";

export default function StudentStop() {
  const { sessionId, stopId } = useParams<{ sessionId: string; stopId: string }>();
  const { data, err } = useTrail(sessionId);

  useEffect(() => {
    api(`/api/trail/${sessionId}/here`, { json: { stopId } }).catch(() => {});
  }, [sessionId, stopId]);

  if (!data) {
    return (
      <div className="mx-auto flex min-h-screen max-w-[480px] items-center justify-center bg-cornsilk p-8 text-center">
        <p className="m-0 text-lg font-semibold">{err || "Loading this stop…"}</p>
      </div>
    );
  }

  const stops = data.lesson.stops;
  const i = stops.findIndex((s) => s.id === stopId);
  if (i < 0) {
    return (
      <div className="mx-auto flex min-h-screen max-w-[480px] flex-col items-center justify-center gap-3 bg-cornsilk p-8 text-center">
        <p className="m-0 text-lg font-semibold">This stop isn&apos;t on your trail anymore.</p>
        <Link href={`/trail/${sessionId}`} className="font-semibold">Back to the map</Link>
      </div>
    );
  }
  const saved = data.entries.find((e) => e.stopId === stopId)?.answer ?? "";
  return <StopForm key={stopId} sessionId={sessionId} stops={stops} index={i} saved={saved} />;
}

function readDraft(key: string) {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function StopForm({ sessionId, stops, index, saved }: { sessionId: string; stops: TrailStop[]; index: number; saved: string }) {
  const router = useRouter();
  const stop = stops[index];
  const draftKey = `trailside-draft-${sessionId}-${stop.id}`;
  // Start from a draft kept on this phone if there is one, else the saved answer.
  const [answer, setAnswer] = useState(() => readDraft(draftKey) || saved);
  const [photo, setPhoto] = useState<string | null>(null);
  const [status, setStatus] = useState(saved ? "Saved. You can still change it." : "");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const onChange = (v: string) => {
    setAnswer(v);
    setStatus("Draft saved on this phone");
    try {
      localStorage.setItem(draftKey, v);
    } catch {
      /* storage unavailable */
    }
  };

  async function save() {
    setBusy(true);
    try {
      await api(`/api/trail/${sessionId}/entry`, { json: { stopId: stop.id, answer, imageDataUrl: photo } });
      try {
        localStorage.removeItem(draftKey);
      } catch {
        /* storage unavailable */
      }
      router.push(`/trail/${sessionId}`);
    } catch (e) {
      setStatus((e as Error).message + " Your answer is still saved on this phone.");
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-[480px] flex-col overflow-hidden bg-cornsilk text-indigo">
      <div className="flex flex-col gap-1 bg-icy pt-4">
        <div className="flex items-center justify-between px-4">
          <Link href={`/trail/${sessionId}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white px-3 text-sm font-semibold text-indigo no-underline">
            <MapIcon className="size-[18px]" aria-hidden="true" /> Map
          </Link>
          <div className="flex items-center gap-1.5" aria-label={`Stop ${index + 1} of ${stops.length}`}>
            {stops.map((s, j) => (
              <span key={s.id} className={cn("h-2 rounded-full", j === index ? "w-6.5 bg-indigo" : "w-2 bg-white")} />
            ))}
          </div>
        </div>
        <div className="px-5.5 pt-1.5">
          <div className="text-[13px] font-semibold tracking-wider uppercase">Stop {index + 1} of {stops.length}</div>
          <h1 className="mt-0.5 mb-0 text-[32px] leading-tight font-bold">{stop.title}</h1>
        </div>
        <Landscape />
      </div>

      <div className="flex flex-1 flex-col gap-3 px-5 pt-3.5 pb-5">
        <div className="flex flex-col gap-2 rounded-[14px] bg-white p-3.5 text-[15px] leading-relaxed">
          <div><strong>Look for:</strong> {stop.look}</div>
          <div><strong>Observe:</strong> {stop.observe}</div>
        </div>
        <div className="rounded-[14px] bg-indigo px-4 py-3.5 font-display text-xl leading-snug font-semibold text-white">{stop.ask}</div>

        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor="ans" className="text-[15px] font-semibold">Your answer</label>
          <span className="text-[13px] font-semibold" aria-live="polite">{status}</span>
        </div>
        <textarea
          id="ans" rows={4} value={answer} onChange={(e) => onChange(e.target.value)} placeholder="Write what you noticed…"
          className="-mt-1 resize-none rounded-xl border-2 border-sea bg-white p-3 text-base leading-relaxed text-indigo placeholder:text-[#6b6e80]"
        />
        {photo && (
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo} alt="Your sketch photo" className="size-16 rounded-lg object-cover" />
            <button onClick={() => setPhoto(null)} className="min-h-11 cursor-pointer bg-transparent text-sm text-indigo underline">Remove photo</button>
          </div>
        )}

        <input
          ref={fileRef} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1}
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              setPhoto(await compressImage(f, 1000, 0.7));
              setStatus("Sketch photo added");
            } catch (er) {
              setStatus((er as Error).message);
            }
          }}
        />
        <div className="mt-auto flex gap-2.5">
          <button
            onClick={() => fileRef.current?.click()}
            aria-label={photo ? "Retake sketch photo" : "Take a photo of your sketch"}
            className={cn(
              "flex size-14 flex-none cursor-pointer items-center justify-center rounded-[14px]",
              photo ? "bg-sea text-white" : "border-2 border-indigo bg-white text-indigo",
            )}
          >
            <Camera className="size-6" aria-hidden="true" />
          </button>
          <button
            onClick={save} disabled={busy || !answer.trim()}
            className="min-h-14 flex-1 cursor-pointer rounded-[14px] bg-evergreen text-[17px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? "Saving…" : "Save and go to next stop →"}
          </button>
        </div>
      </div>
    </div>
  );
}
