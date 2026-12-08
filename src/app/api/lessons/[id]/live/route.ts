import { getStore } from "@/lib/store";
import { fail, handle, ok } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

// Live trip view: how many students have joined and how many are at each stop.
export const GET = handle(async (_req: Request, { params }: Ctx) => {
  const { id } = await params;
  const store = getStore();
  const lesson = await store.getLesson(id);
  if (!lesson) return fail("Lesson not found.", 404);
  const [sessions, entries] = await Promise.all([store.listSessions(id), store.listEntries(id)]);
  const atStop: Record<string, number> = {};
  for (const s of sessions) if (s.currentStopId) atStop[s.currentStopId] = (atStop[s.currentStopId] ?? 0) + 1;
  return ok({
    joined: sessions.length,
    atStop,
    answers: entries.filter((e) => e.answer.trim()).length,
    students: sessions.map((s) => ({ id: s.id, name: s.displayName, currentStopId: s.currentStopId })),
  });
});
