import { getStore } from "@/lib/store";
import { body, fail, handle, ok, str } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

// Save answers the teacher confirmed from a paper journal, under an existing or new student.
export const POST = handle(async (req: Request, { params }: Ctx) => {
  const { id } = await params;
  const b = await body<{ sessionId?: string; studentName?: string; answers?: { stopId: string; text: string }[] }>(req);
  const store = getStore();
  const lesson = await store.getLesson(id);
  if (!lesson) return fail("Lesson not found.", 404);
  const answers = (b.answers ?? []).filter((a) => lesson.stops.some((s) => s.id === a.stopId) && str(a.text));
  if (answers.length === 0) return fail("There are no answers to save.");

  let session = b.sessionId ? await store.getSession(b.sessionId) : null;
  if (session && session.lessonId !== id) session = null;
  if (!session) {
    const name = str(b.studentName, 40);
    if (!name) return fail("Choose a student or type the student's name.");
    const sessions = await store.listSessions(id);
    session = sessions.find((s) => s.displayName.toLowerCase() === name.toLowerCase()) ?? (await store.createSession(id, name));
  }
  for (const a of answers) {
    await store.upsertEntry({ sessionId: session.id, lessonId: id, stopId: a.stopId, answer: str(a.text), imageDataUrl: null, source: "paper" });
  }
  return ok({ sessionId: session.id, studentName: session.displayName, saved: answers.length });
});
