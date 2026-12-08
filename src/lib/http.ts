import "server-only";
import { NextResponse } from "next/server";
import type { Lesson, Stop } from "./types";

export const ok = (data: unknown, status = 200) => NextResponse.json(data, { status });
export const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

/** Wrap a route handler so thrown errors become a JSON error the screens can show. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A) => {
    try {
      return await fn(...args);
    } catch (e) {
      console.error(e);
      const msg = e instanceof Error ? e.message : "Something went wrong.";
      return fail(msg.startsWith("Database error") ? "Could not reach the database. Check the Supabase settings." : msg, 500);
    }
  };
}

export async function body<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    return {} as T;
  }
}

/** Students never receive the teacher's answer key. */
export const publicStop = (s: Stop) => ({ id: s.id, title: s.title, look: s.look, observe: s.observe, ask: s.ask, x: s.x, y: s.y });
export const publicLesson = (l: Lesson) => ({
  id: l.id, title: l.title, trailName: l.trailName, grade: l.grade, topic: l.topic, stops: l.stops.map(publicStop),
});

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I/L
export function classCode() {
  let s = "";
  for (let i = 0; i < 6; i++) s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return s;
}

export const str = (v: unknown, max = 2000) => (typeof v === "string" ? v.trim().slice(0, max) : "");
