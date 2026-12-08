"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Logo } from "@/components/app-header";
import { Landscape } from "@/components/trail-map";
import { api } from "@/lib/client";

const noop = () => () => {};
const readSaved = () => {
  try {
    return localStorage.getItem("trailside-session");
  } catch {
    return null;
  }
};

export default function Join() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const savedRaw = useSyncExternalStore(noop, readSaved, () => null);
  let resume: { id: string; name: string } | null = null;
  try {
    resume = savedRaw ? JSON.parse(savedRaw) : null;
  } catch {
    resume = null;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const { sessionId } = await api<{ sessionId: string }>("/api/join", { json: { code, name } });
      try {
        localStorage.setItem("trailside-session", JSON.stringify({ id: sessionId, name }));
      } catch {
        /* storage unavailable */
      }
      router.push(`/trail/${sessionId}`);
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-[480px] flex-col gap-5.5 overflow-hidden bg-indigo pt-10 pb-7 text-white">
      <div className="flex flex-col items-start gap-3.5 px-7">
        <Logo size={48} />
        <h1 className="m-0 text-[36px] leading-tight font-bold">Join your field trip</h1>
        <p className="m-0 text-base text-cornsilk">Your teacher has a 6-letter class code.</p>
      </div>

      <form id="join" onSubmit={submit} className="flex flex-col gap-4 px-7">
        <div className="flex flex-col gap-2">
          <label htmlFor="code" className="text-[15px] font-semibold">Class code</label>
          <input
            id="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={6}
            autoComplete="off" autoCapitalize="characters" spellCheck={false} required
            className="rounded-xl bg-cornsilk p-3 text-center font-display text-[30px] font-bold tracking-[0.18em] text-indigo"
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="nm" className="text-[15px] font-semibold">First name and last initial</label>
          <input
            id="nm" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required placeholder="e.g. Maya R."
            className="rounded-xl bg-white p-3.5 text-lg text-indigo placeholder:text-[#6b6e80]"
          />
        </div>
        {err && <p role="alert" className="m-0 rounded-xl bg-cornsilk px-4 py-3 font-semibold text-indigo">{err}</p>}
      </form>

      <div className="mt-auto"><Landscape dark height={130} /></div>

      <div className="flex flex-col gap-3 px-7">
        <button
          type="submit" form="join" disabled={busy || code.length !== 6 || !name.trim()}
          className="min-h-14 cursor-pointer rounded-[14px] bg-icy text-lg font-semibold text-indigo disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? "Joining…" : "Start the trail →"}
        </button>
        {resume ? (
          <button onClick={() => router.push(`/trail/${resume.id}`)} className="min-h-11 cursor-pointer bg-transparent text-[15px] text-white underline">
            Continue as {resume.name}
          </button>
        ) : (
          <p className="m-0 text-center text-[13px] text-icy">No account or email needed.</p>
        )}
      </div>
    </div>
  );
}
