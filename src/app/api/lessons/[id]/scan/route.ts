import { getStore } from "@/lib/store";
import { readPaper } from "@/lib/ai";
import { body, fail, handle, ok } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };
export const maxDuration = 60;

const TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;

// Read a photo of a paper field guide. Nothing is saved here: the teacher reviews the text first.
export const POST = handle(async (req: Request, { params }: Ctx) => {
  const { id } = await params;
  const lesson = await getStore().getLesson(id);
  if (!lesson) return fail("Lesson not found.", 404);
  const b = await body<{ image?: string }>(req);
  const m = /^data:(image\/[a-z]+);base64,(.+)$/.exec(b.image ?? "");
  if (!m || !TYPES.includes(m[1] as (typeof TYPES)[number])) return fail("Please send a JPEG, PNG, WebP or GIF photo.");
  if (m[2].length > 6_000_000) return fail("That photo is too large. Try again with a smaller photo.");
  const read = await readPaper({ mediaType: m[1] as (typeof TYPES)[number], data: m[2] }, lesson.stops);
  return ok({
    studentName: read.studentName,
    answers: read.answers.map((a) => ({ stopId: lesson.stops[a.stopNumber - 1].id, text: a.text, unclearWords: a.unclearWords })),
  });
});
