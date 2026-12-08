import { getStore } from "@/lib/store";
import { draftFeedback } from "@/lib/ai";
import { body, fail, handle, ok, str } from "@/lib/http";
import type { Feedback } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };
export const maxDuration = 60;

/**
 * R6 feedback, three actions:
 *  { action: "draft", sessionIds?: string[] }  -> AI drafts for those students (default: all without feedback)
 *  { action: "save", sessionId, final }        -> teacher's edited text
 *  { action: "release", release: boolean }     -> release (or take back) all feedback that has text
 */
export const POST = handle(async (req: Request, { params }: Ctx) => {
  const { id } = await params;
  const b = await body<{ action?: string; sessionIds?: string[]; sessionId?: string; final?: string; release?: boolean }>(req);
  const store = getStore();
  const lesson = await store.getLesson(id);
  if (!lesson) return fail("Lesson not found.", 404);
  const [sessions, entries, analyses, existing] = await Promise.all([
    store.listSessions(id), store.listEntries(id), store.listAnalyses(id), store.listFeedback(id),
  ]);

  if (b.action === "draft") {
    const targets = sessions.filter((s) =>
      b.sessionIds?.length ? b.sessionIds.includes(s.id) : !existing.some((f) => f.sessionId === s.id && f.final),
    );
    const groupOf = (entryId: string, stopId: string) =>
      analyses.find((a) => a.stopId === stopId)?.groups.find((g) => g.entryIds.includes(entryId))?.label;
    // Draft a few at a time to stay within API rate limits.
    const out: Feedback[] = [];
    for (let i = 0; i < targets.length; i += 4) {
      const batch = await Promise.all(
        targets.slice(i, i + 4).map(async (s) => {
          const items = lesson.stops.map((stop) => {
            const e = entries.find((x) => x.sessionId === s.id && x.stopId === stop.id);
            return { stop, answer: e?.answer ?? "", groupLabel: e ? groupOf(e.id, stop.id) : undefined };
          });
          const text = await draftFeedback(s.displayName, items);
          const f: Feedback = { sessionId: s.id, lessonId: id, draft: text, final: text, released: false, releasedAt: null };
          await store.upsertFeedback(f);
          return f;
        }),
      );
      out.push(...batch);
    }
    return ok({ feedback: out });
  }

  if (b.action === "save") {
    const s = sessions.find((x) => x.id === b.sessionId);
    if (!s) return fail("Student not found.", 404);
    const prev = existing.find((f) => f.sessionId === s.id);
    const f: Feedback = {
      sessionId: s.id, lessonId: id, draft: prev?.draft ?? "", final: str(b.final, 1200),
      released: prev?.released ?? false, releasedAt: prev?.releasedAt ?? null,
    };
    await store.upsertFeedback(f);
    return ok({ feedback: f });
  }

  if (b.action === "release") {
    const release = b.release !== false;
    const at = new Date().toISOString();
    const changed = existing
      .filter((f) => f.final.trim())
      .map((f) => ({ ...f, released: release, releasedAt: release ? at : null }));
    await Promise.all(changed.map((f) => store.upsertFeedback(f)));
    return ok({ released: release, count: changed.length });
  }

  return fail("Unknown action.");
});
