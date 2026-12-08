import { getStore } from "@/lib/store";
import { fail, handle, ok } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_req: Request, { params }: Ctx) => {
  const { id } = await params;
  const store = getStore();
  const lesson = await store.getLesson(id);
  if (!lesson) return fail("Lesson not found.", 404);
  const [sessions, entries, analyses, feedback] = await Promise.all([
    store.listSessions(id),
    store.listEntries(id),
    store.listAnalyses(id),
    store.listFeedback(id),
  ]);
  return ok({ lesson, sessions, entries, analyses, feedback });
});
