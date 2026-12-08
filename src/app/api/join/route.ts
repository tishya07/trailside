import { getStore } from "@/lib/store";
import { body, fail, handle, ok, str } from "@/lib/http";

// R3: a student joins with the class code and first name + last initial. No account.
export const POST = handle(async (req: Request) => {
  const b = await body(req);
  const code = str(b.code, 10).toUpperCase().replace(/[^A-Z0-9]/g, "");
  const name = str(b.name, 40);
  if (code.length !== 6) return fail("Class codes have 6 letters and numbers.");
  if (!name) return fail("Type your first name and last initial.");
  const store = getStore();
  const lesson = await store.getLessonByCode(code);
  if (!lesson) return fail("We couldn't find that class code. Check it with your teacher.", 404);
  const session = await store.createSession(lesson.id, name);
  return ok({ sessionId: session.id }, 201);
});
