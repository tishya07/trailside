import { getStore } from "@/lib/store";
import { body, fail, handle, ok } from "@/lib/http";

type Ctx = { params: Promise<{ sessionId: string }> };

// Records which stop a student says they are at, for the teacher's live map.
export const POST = handle(async (req: Request, { params }: Ctx) => {
  const { sessionId } = await params;
  const b = await body<{ stopId?: string }>(req);
  const store = getStore();
  const session = await store.getSession(sessionId);
  if (!session || typeof b.stopId !== "string") return fail("Not found.", 404);
  await store.setCurrentStop(sessionId, b.stopId);
  return ok({ ok: true });
});
