"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/client";

export type TrailStop = { id: string; title: string; look: string; observe: string; ask: string; x: number; y: number };
export type TrailData = {
  session: { id: string; displayName: string; currentStopId: string | null };
  lesson: { id: string; title: string; trailName: string; stops: TrailStop[] };
  entries: { stopId: string; answer: string; hasImage: boolean }[];
  feedback: string | null;
};

export function useTrail(sessionId: string) {
  const [data, setData] = useState<TrailData | null>(null);
  const [err, setErr] = useState("");
  const load = useCallback(
    () => api<TrailData>(`/api/trail/${sessionId}`).then(setData).catch((e) => setErr(e.message)),
    [sessionId],
  );
  useEffect(() => {
    load();
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [load]);
  return { data, err, reload: load };
}
