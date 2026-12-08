import { getStore } from "@/lib/store";
import { body, fail, handle, ok, str } from "@/lib/http";

type Ctx = { params: Promise<{ sessionId: string }> };

// R4: save a student's answer (and optional sketch photo) for one stop.
export const POST = handle(async (req: Request, { params }: Ctx) => {
  const { sessionId } = await params;
  const b = await body<{ stopId?: string; answer?: string; imageDataUrl?: string | null }>(req);
  const store = getStore();
  const session = await store.getSession(sessionId);
  if (!session) return fail("Join again with your class code.", 404);
  const lesson = await store.getLesson(session.lessonId);
  if (!lesson?.stops.some((s) => s.id === b.stopId)) return fail("That stop isn't part of this trail.", 404);
  const img = typeof b.imageDataUrl === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(b.imageDataUrl) ? b.imageDataUrl : null;
  if (img && img.length > 1_500_000) return fail("That photo is too large.");
  const entry = await store.upsertEntry({
    sessionId, lessonId: session.lessonId, stopId: b.stopId!, answer: str(b.answer), imageDataUrl: img, source: "app",
  });
  return ok({ saved: true, submittedAt: entry.submittedAt });
});
