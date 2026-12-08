import { getStore } from "@/lib/store";
import { analyzeStop } from "@/lib/ai";
import { body, fail, handle, ok } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };
export const maxDuration = 60;

// R5: group every answer for one stop (or all stops) into labeled groups. Re-running replaces the old analysis.
export const POST = handle(async (req: Request, { params }: Ctx) => {
  const { id } = await params;
  const b = await body<{ stopId?: string }>(req);
  const store = getStore();
  const lesson = await store.getLesson(id);
  if (!lesson) return fail("Lesson not found.", 404);
  const entries = await store.listEntries(id);
  const stops = b.stopId ? lesson.stops.filter((s) => s.id === b.stopId) : lesson.stops;
  if (stops.length === 0) return fail("Stop not found.", 404);

  const results = await Promise.all(
    stops.map(async (stop) => {
      const answers = entries.filter((e) => e.stopId === stop.id).map((e) => ({ id: e.id, text: e.answer }));
      if (answers.length === 0) return null;
      const r = await analyzeStop(stop, answers);
      const analysis = { lessonId: id, stopId: stop.id, groups: r.groups, nextStep: r.nextStep, runAt: new Date().toISOString() };
      await store.saveAnalysis(analysis);
      return analysis;
    }),
  );
  const analyses = results.filter(Boolean);
  if (analyses.length === 0) return fail("There are no answers to analyze yet.");
  return ok({ analyses });
});
