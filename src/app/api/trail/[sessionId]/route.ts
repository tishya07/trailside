import { getStore } from "@/lib/store";
import { fail, handle, ok, publicLesson } from "@/lib/http";

type Ctx = { params: Promise<{ sessionId: string }> };

// Everything a student's phone needs. The teacher's answer key is never included.
export const GET = handle(async (_req: Request, { params }: Ctx) => {
  const { sessionId } = await params;
  const store = getStore();
  const session = await store.getSession(sessionId);
  if (!session) return fail("This trail link has expired. Join again with your class code.", 404);
  const lesson = await store.getLesson(session.lessonId);
  if (!lesson) return fail("This lesson was removed by your teacher.", 404);
  const [entries, feedback] = await Promise.all([store.listEntriesForSession(sessionId), store.getFeedback(sessionId)]);
  return ok({
    session: { id: session.id, displayName: session.displayName, currentStopId: session.currentStopId },
    lesson: publicLesson(lesson),
    entries: entries.map((e) => ({ stopId: e.stopId, answer: e.answer, hasImage: !!e.imageDataUrl })),
    feedback: feedback?.released ? feedback.final : null,
  });
});
