import { randomUUID } from "crypto";
import { getStore } from "@/lib/store";
import { body, fail, handle, ok, str } from "@/lib/http";
import { clamp } from "@/lib/maplayout";
import type { Lesson, Stop } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_req: Request, { params }: Ctx) => {
  const lesson = await getStore().getLesson((await params).id);
  return lesson ? ok({ lesson }) : fail("Lesson not found.", 404);
});

// R2: autosave edits to title, stops (text, order, map position) and the safety checklist.
export const PATCH = handle(async (req: Request, { params }: Ctx) => {
  const { id } = await params;
  const store = getStore();
  const current = await store.getLesson(id);
  if (!current) return fail("Lesson not found.", 404);
  const b = await body(req);
  const patch: Partial<Lesson> = {};
  if (typeof b.title === "string") patch.title = str(b.title, 120) || current.title;
  if (Array.isArray(b.stops)) {
    if (b.stops.length > 12) return fail("A lesson can have at most 12 stops.");
    patch.stops = (b.stops as Partial<Stop>[]).map((s) => ({
      id: typeof s.id === "string" && s.id ? s.id : randomUUID(),
      title: str(s.title, 80) || "Untitled stop",
      look: str(s.look, 600),
      observe: str(s.observe, 600),
      ask: str(s.ask, 600),
      keyConcepts: str(s.keyConcepts, 800),
      x: clamp(Number(s.x) || 300, 20, 580),
      y: clamp(Number(s.y) || 200, 20, 340),
    }));
  }
  if (Array.isArray(b.checklist)) {
    patch.checklist = current.checklist.map((_, i) => !!(b.checklist as unknown[])[i]);
    // Unchecking an item takes the lesson offline again (R8).
    if (current.status === "published" && !patch.checklist.every(Boolean)) patch.status = "draft";
  }
  const lesson = await store.updateLesson(id, patch);
  return ok({ lesson });
});

export const DELETE = handle(async (_req: Request, { params }: Ctx) => {
  await getStore().deleteLesson((await params).id);
  return ok({ deleted: true });
});
