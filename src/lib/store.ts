import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Analysis, Feedback, JournalEntry, Lesson, StudentSession } from "./types";

/**
 * One storage interface, two backends:
 *  - Supabase (Postgres) when SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set. Data persists.
 *  - A local JSON file otherwise (for `npm run dev` and demos). On Vercel without Supabase
 *    this falls back to /tmp, which does NOT persist between requests reliably.
 * All database access happens in server route handlers, never in the browser.
 */
export interface Store {
  listLessons(): Promise<Lesson[]>;
  getLesson(id: string): Promise<Lesson | null>;
  getLessonByCode(code: string): Promise<Lesson | null>;
  createLesson(l: Omit<Lesson, "id" | "createdAt" | "updatedAt">): Promise<Lesson>;
  updateLesson(id: string, patch: Partial<Lesson>): Promise<Lesson | null>;
  deleteLesson(id: string): Promise<void>;

  createSession(lessonId: string, displayName: string): Promise<StudentSession>;
  getSession(id: string): Promise<StudentSession | null>;
  listSessions(lessonId: string): Promise<StudentSession[]>;
  setCurrentStop(sessionId: string, stopId: string): Promise<void>;

  upsertEntry(e: Omit<JournalEntry, "id" | "submittedAt">): Promise<JournalEntry>;
  listEntries(lessonId: string): Promise<JournalEntry[]>;
  listEntriesForSession(sessionId: string): Promise<JournalEntry[]>;

  saveAnalysis(a: Analysis): Promise<void>;
  listAnalyses(lessonId: string): Promise<Analysis[]>;

  upsertFeedback(f: Feedback): Promise<void>;
  listFeedback(lessonId: string): Promise<Feedback[]>;
  getFeedback(sessionId: string): Promise<Feedback | null>;
}

const now = () => new Date().toISOString();

// ---------------- local JSON file ----------------
type DB = {
  lessons: Lesson[];
  sessions: StudentSession[];
  entries: JournalEntry[];
  analyses: Analysis[];
  feedback: Feedback[];
};

class FileStore implements Store {
  private file = process.env.VERCEL ? "/tmp/trailside-db.json" : path.join(process.cwd(), ".data", "db.json");
  private queue: Promise<unknown> = Promise.resolve();

  private async read(): Promise<DB> {
    try {
      return JSON.parse(await fs.readFile(this.file, "utf8")) as DB;
    } catch {
      return { lessons: [], sessions: [], entries: [], analyses: [], feedback: [] };
    }
  }
  private async write(db: DB) {
    await fs.mkdir(path.dirname(this.file), { recursive: true });
    const tmp = this.file + "." + randomUUID() + ".tmp";
    await fs.writeFile(tmp, JSON.stringify(db));
    await fs.rename(tmp, this.file);
  }
  /** Serialize read-modify-write so concurrent requests don't overwrite each other. */
  private mutate<T>(fn: (db: DB) => T): Promise<T> {
    const run = this.queue.then(async () => {
      const db = await this.read();
      const out = fn(db);
      await this.write(db);
      return out;
    });
    this.queue = run.catch(() => undefined);
    return run;
  }

  async listLessons() {
    return (await this.read()).lessons.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }
  async getLesson(id: string) {
    return (await this.read()).lessons.find((l) => l.id === id) ?? null;
  }
  async getLessonByCode(code: string) {
    return (await this.read()).lessons.find((l) => l.classCode === code && l.status === "published") ?? null;
  }
  createLesson(l: Omit<Lesson, "id" | "createdAt" | "updatedAt">) {
    return this.mutate((db) => {
      const lesson: Lesson = { ...l, id: randomUUID(), createdAt: now(), updatedAt: now() };
      db.lessons.push(lesson);
      return lesson;
    });
  }
  updateLesson(id: string, patch: Partial<Lesson>) {
    return this.mutate((db) => {
      const i = db.lessons.findIndex((l) => l.id === id);
      if (i < 0) return null;
      db.lessons[i] = { ...db.lessons[i], ...patch, id, updatedAt: now() };
      return db.lessons[i];
    });
  }
  async deleteLesson(id: string) {
    await this.mutate((db) => {
      db.lessons = db.lessons.filter((l) => l.id !== id);
      db.sessions = db.sessions.filter((s) => s.lessonId !== id);
      db.entries = db.entries.filter((e) => e.lessonId !== id);
      db.analyses = db.analyses.filter((a) => a.lessonId !== id);
      db.feedback = db.feedback.filter((f) => f.lessonId !== id);
    });
  }
  createSession(lessonId: string, displayName: string) {
    return this.mutate((db) => {
      const s: StudentSession = { id: randomUUID(), lessonId, displayName, currentStopId: null, joinedAt: now() };
      db.sessions.push(s);
      return s;
    });
  }
  async getSession(id: string) {
    return (await this.read()).sessions.find((s) => s.id === id) ?? null;
  }
  async listSessions(lessonId: string) {
    return (await this.read()).sessions.filter((s) => s.lessonId === lessonId);
  }
  async setCurrentStop(sessionId: string, stopId: string) {
    await this.mutate((db) => {
      const s = db.sessions.find((x) => x.id === sessionId);
      if (s) s.currentStopId = stopId;
    });
  }
  upsertEntry(e: Omit<JournalEntry, "id" | "submittedAt">) {
    return this.mutate((db) => {
      const i = db.entries.findIndex((x) => x.sessionId === e.sessionId && x.stopId === e.stopId);
      const entry: JournalEntry = { ...e, id: i >= 0 ? db.entries[i].id : randomUUID(), submittedAt: now() };
      if (i >= 0) db.entries[i] = entry;
      else db.entries.push(entry);
      return entry;
    });
  }
  async listEntries(lessonId: string) {
    return (await this.read()).entries.filter((e) => e.lessonId === lessonId);
  }
  async listEntriesForSession(sessionId: string) {
    return (await this.read()).entries.filter((e) => e.sessionId === sessionId);
  }
  async saveAnalysis(a: Analysis) {
    await this.mutate((db) => {
      db.analyses = db.analyses.filter((x) => !(x.lessonId === a.lessonId && x.stopId === a.stopId));
      db.analyses.push(a);
    });
  }
  async listAnalyses(lessonId: string) {
    return (await this.read()).analyses.filter((a) => a.lessonId === lessonId);
  }
  async upsertFeedback(f: Feedback) {
    await this.mutate((db) => {
      db.feedback = db.feedback.filter((x) => x.sessionId !== f.sessionId);
      db.feedback.push(f);
    });
  }
  async listFeedback(lessonId: string) {
    return (await this.read()).feedback.filter((f) => f.lessonId === lessonId);
  }
  async getFeedback(sessionId: string) {
    return (await this.read()).feedback.find((f) => f.sessionId === sessionId) ?? null;
  }
}

// ---------------- Supabase ----------------
/* eslint-disable @typescript-eslint/no-explicit-any */
const lessonFromRow = (r: any): Lesson => ({
  id: r.id,
  title: r.title,
  trailName: r.trail_name,
  trailDescription: r.trail_description,
  grade: r.grade,
  topic: r.topic,
  standard: r.standard,
  minutes: r.minutes,
  status: r.status,
  classCode: r.class_code,
  checklist: r.checklist ?? [],
  stops: r.stops ?? [],
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});
const lessonToRow = (l: Partial<Lesson>) => {
  const map: Record<string, string> = {
    title: "title", trailName: "trail_name", trailDescription: "trail_description", grade: "grade",
    topic: "topic", standard: "standard", minutes: "minutes", status: "status", classCode: "class_code",
    checklist: "checklist", stops: "stops",
  };
  const row: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(l)) if (map[k] !== undefined) row[map[k]] = v;
  return row;
};
const sessionFromRow = (r: any): StudentSession => ({
  id: r.id, lessonId: r.lesson_id, displayName: r.display_name, currentStopId: r.current_stop_id, joinedAt: r.joined_at,
});
const entryFromRow = (r: any): JournalEntry => ({
  id: r.id, sessionId: r.session_id, lessonId: r.lesson_id, stopId: r.stop_id, answer: r.answer,
  imageDataUrl: r.image_data_url, source: r.source, submittedAt: r.submitted_at,
});
const analysisFromRow = (r: any): Analysis => ({
  lessonId: r.lesson_id, stopId: r.stop_id, groups: r.groups ?? [], nextStep: r.next_step ?? "", runAt: r.run_at,
});
const feedbackFromRow = (r: any): Feedback => ({
  sessionId: r.session_id, lessonId: r.lesson_id, draft: r.draft ?? "", final: r.final ?? "",
  released: !!r.released, releasedAt: r.released_at,
});

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error("Database error: " + res.error.message);
  return res.data;
}
function rows<T>(res: { data: T[] | null; error: { message: string } | null }): T[] {
  return check(res) ?? [];
}

class SupabaseStore implements Store {
  constructor(private db: SupabaseClient) {}
  async listLessons() {
    return rows(await this.db.from("lessons").select("*").order("updated_at", { ascending: false })).map(lessonFromRow);
  }
  async getLesson(id: string) {
    const r = check(await this.db.from("lessons").select("*").eq("id", id).maybeSingle());
    return r ? lessonFromRow(r) : null;
  }
  async getLessonByCode(code: string) {
    const r = check(await this.db.from("lessons").select("*").eq("class_code", code).eq("status", "published").maybeSingle());
    return r ? lessonFromRow(r) : null;
  }
  async createLesson(l: Omit<Lesson, "id" | "createdAt" | "updatedAt">) {
    return lessonFromRow(check(await this.db.from("lessons").insert(lessonToRow(l)).select("*").single()));
  }
  async updateLesson(id: string, patch: Partial<Lesson>) {
    const r = check(
      await this.db.from("lessons").update({ ...lessonToRow(patch), updated_at: now() }).eq("id", id).select("*").maybeSingle(),
    );
    return r ? lessonFromRow(r) : null;
  }
  async deleteLesson(id: string) {
    check(await this.db.from("lessons").delete().eq("id", id));
  }
  async createSession(lessonId: string, displayName: string) {
    return sessionFromRow(
      check(await this.db.from("student_sessions").insert({ lesson_id: lessonId, display_name: displayName }).select("*").single()),
    );
  }
  async getSession(id: string) {
    const r = check(await this.db.from("student_sessions").select("*").eq("id", id).maybeSingle());
    return r ? sessionFromRow(r) : null;
  }
  async listSessions(lessonId: string) {
    return rows(await this.db.from("student_sessions").select("*").eq("lesson_id", lessonId)).map(sessionFromRow);
  }
  async setCurrentStop(sessionId: string, stopId: string) {
    check(await this.db.from("student_sessions").update({ current_stop_id: stopId }).eq("id", sessionId));
  }
  async upsertEntry(e: Omit<JournalEntry, "id" | "submittedAt">) {
    const row = {
      session_id: e.sessionId, lesson_id: e.lessonId, stop_id: e.stopId, answer: e.answer,
      image_data_url: e.imageDataUrl, source: e.source, submitted_at: now(),
    };
    return entryFromRow(
      check(await this.db.from("journal_entries").upsert(row, { onConflict: "session_id,stop_id" }).select("*").single()),
    );
  }
  async listEntries(lessonId: string) {
    return rows(await this.db.from("journal_entries").select("*").eq("lesson_id", lessonId)).map(entryFromRow);
  }
  async listEntriesForSession(sessionId: string) {
    return rows(await this.db.from("journal_entries").select("*").eq("session_id", sessionId)).map(entryFromRow);
  }
  async saveAnalysis(a: Analysis) {
    check(
      await this.db.from("analyses").upsert(
        { lesson_id: a.lessonId, stop_id: a.stopId, groups: a.groups, next_step: a.nextStep, run_at: a.runAt },
        { onConflict: "lesson_id,stop_id" },
      ),
    );
  }
  async listAnalyses(lessonId: string) {
    return rows(await this.db.from("analyses").select("*").eq("lesson_id", lessonId)).map(analysisFromRow);
  }
  async upsertFeedback(f: Feedback) {
    check(
      await this.db.from("feedback").upsert(
        { session_id: f.sessionId, lesson_id: f.lessonId, draft: f.draft, final: f.final, released: f.released, released_at: f.releasedAt },
        { onConflict: "session_id" },
      ),
    );
  }
  async listFeedback(lessonId: string) {
    return rows(await this.db.from("feedback").select("*").eq("lesson_id", lessonId)).map(feedbackFromRow);
  }
  async getFeedback(sessionId: string) {
    const r = check(await this.db.from("feedback").select("*").eq("session_id", sessionId).maybeSingle());
    return r ? feedbackFromRow(r) : null;
  }
}

let store: Store | null = null;
export function getStore(): Store {
  if (store) return store;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  store = url && key ? new SupabaseStore(createClient(url, key, { auth: { persistSession: false } })) : new FileStore();
  return store;
}

export const storageMode = () =>
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY ? "supabase" : "local-file";
