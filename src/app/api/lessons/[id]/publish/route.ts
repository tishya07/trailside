import { getStore } from "@/lib/store";
import { classCode, fail, handle, ok } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

// R3 + R8: publishing needs every safety item checked, then assigns a unique 6-character class code.
export const POST = handle(async (_req: Request, { params }: Ctx) => {
  const { id } = await params;
  const store = getStore();
  const lesson = await store.getLesson(id);
  if (!lesson) return fail("Lesson not found.", 404);
  if (!lesson.checklist.every(Boolean)) return fail("Check every safety item before publishing.");
  if (lesson.stops.length === 0) return fail("Add at least one stop before publishing.");
  let code = lesson.classCode;
  for (let i = 0; !code && i < 10; i++) {
    const c = classCode();
    if (!(await store.getLessonByCode(c))) code = c;
  }
  if (!code) return fail("Could not create a class code. Try again.", 500);
  const updated = await store.updateLesson(id, { status: "published", classCode: code });
  return ok({ lesson: updated });
});
