"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Landscape, TrailMap } from "@/components/trail-map";
import { api } from "@/lib/client";
import { useTrail } from "./use-trail";

export default function StudentMap() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const router = useRouter();
  const { data, err } = useTrail(sessionId);

  if (!data) {
    return (
      <div className="mx-auto flex min-h-screen max-w-[480px] flex-col items-center justify-center gap-4 bg-cornsilk p-8 text-center">
        <p className="m-0 text-lg font-semibold">{err || "Loading your trail…"}</p>
        {err && <Link href="/join" className="font-semibold">Join with a class code</Link>}
      </div>
    );
  }

  const { lesson, entries, session, feedback } = data;
  const done = lesson.stops.filter((s) => entries.some((e) => e.stopId === s.id && e.answer.trim())).map((s) => s.id);
  const next = lesson.stops.find((s) => !done.includes(s.id));
  const nextNum = next ? lesson.stops.indexOf(next) + 1 : 0;
  const here = session.currentStopId ?? null;

  const go = async (stopId: string) => {
    api(`/api/trail/${sessionId}/here`, { json: { stopId } }).catch(() => {});
    router.push(`/trail/${sessionId}/stop/${stopId}`);
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-[480px] flex-col overflow-hidden bg-cornsilk text-indigo">
      <div className="flex flex-col gap-1.5 bg-icy pt-5.5">
        <div className="flex items-center justify-between px-5.5">
          <span className="text-sm font-semibold">Hi, {session.displayName}</span>
          <span className="rounded-full bg-white px-3 py-1.5 text-[13px] font-semibold">
            {done.length} of {lesson.stops.length} stops done
          </span>
        </div>
        <h1 className="mt-2 mb-0 px-5.5 text-[34px] leading-tight font-bold">Your trail map</h1>
        <p className="m-0 px-5.5 text-[15px]">{lesson.title}</p>
        <Landscape />
      </div>

      <div className="flex flex-1 flex-col gap-3.5 px-5 pt-4.5 pb-6">
        {feedback && (
          <div role="status" className="rounded-2xl bg-mint p-4 text-evergreen">
            <div className="text-[13px] font-semibold tracking-wider uppercase">Feedback from your teacher</div>
            <p className="mt-1 mb-0 text-base leading-relaxed">{feedback}</p>
          </div>
        )}
        <div className="rounded-2xl bg-white p-2">
          <TrailMap stops={lesson.stops} hereId={here} doneIds={done} labelSize={15} />
        </div>

        {next ? (
          <div className="flex items-center gap-3.5 rounded-2xl bg-white p-4">
            <div className="flex size-12 flex-none items-center justify-center rounded-full bg-evergreen font-display text-[22px] font-bold text-white">{nextNum}</div>
            <div>
              <div className="text-[13px] font-semibold tracking-wider uppercase">Next stop</div>
              <div className="font-display text-[22px] font-bold">{next.title}</div>
              <div className="text-sm">Follow the dotted trail. Stay with your buddy.</div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl bg-white p-4">
            <div className="font-display text-[22px] font-bold">You finished every stop!</div>
            <div className="text-sm">Head back to the trailhead. You can still change an answer below.</div>
          </div>
        )}

        <details className="rounded-2xl bg-white px-4 py-3">
          <summary className="min-h-8 cursor-pointer font-semibold">Go to a different stop</summary>
          <ul className="m-0 mt-2 flex list-none flex-col gap-2 p-0">
            {lesson.stops.map((s, i) => (
              <li key={s.id}>
                <button onClick={() => go(s.id)} className="flex min-h-11 w-full cursor-pointer items-center justify-between rounded-lg bg-cornsilk px-3 text-left text-[15px]">
                  <span>{i + 1} · {s.title}</span>
                  <span className="text-[13px] font-semibold">{done.includes(s.id) ? "Done" : ""}</span>
                </button>
              </li>
            ))}
          </ul>
        </details>

        {next && (
          <button
            onClick={() => go(next.id)}
            className="mt-auto min-h-14 cursor-pointer rounded-[14px] bg-evergreen text-lg font-semibold text-white"
          >
            I&apos;m at {next.title} →
          </button>
        )}
      </div>
    </div>
  );
}
