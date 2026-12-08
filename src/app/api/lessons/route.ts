import { randomUUID } from "crypto";
import { connection } from "next/server";
import { getStore } from "@/lib/store";
import { generateGuide } from "@/lib/ai";
import { body, fail, handle, ok, str } from "@/lib/http";
import { defaultPositions } from "@/lib/maplayout";
import { TOPICS } from "@/lib/ngss";
import { CHECKLIST_ITEMS } from "@/lib/types";

export const maxDuration = 60;

export const GET = handle(async () => {
  await connection();
  const store = getStore();
  const lessons = await store.listLessons();
  const withCounts = await Promise.all(
    lessons.map(async (l) => {
      const [entries, sessions, feedback] = await Promise.all([
        store.listEntries(l.id),
        store.listSessions(l.id),
        store.listFeedback(l.id),
      ]);
      return {
        id: l.id, title: l.title, trailName: l.trailName, grade: l.grade, standard: l.standard, status: l.status,
        stopCount: l.stops.length, checklistDone: l.checklist.filter(Boolean).length, updatedAt: l.updatedAt,
        responses: entries.filter((e) => e.answer.trim()).length, students: sessions.length,
        feedbackToReview: feedback.filter((f) => !f.released).length,
      };
    }),
  );
  return ok({ lessons: withCounts });
});

// R1: generate a field guide from the form, then save it as a draft lesson.
export const POST = handle(async (req: Request) => {
  const b = await body(req);
  const trailName = str(b.trailName, 120);
  const trailDescription = str(b.trailDescription, 1500);
  const grade = str(b.grade, 4);
  const topic = str(b.topic, 80);
  const minutes = Number(b.minutes) || 90;
  const missing = [
    !trailName && "trail or park",
    !trailDescription && "what students will see",
    !["6", "7", "8"].includes(grade) && "grade",
    !TOPICS.some((t) => t.label === topic) && "topic",
  ].filter(Boolean);
  if (missing.length) return fail(`Please fill in: ${missing.join(", ")}.`);

  const guide = await generateGuide({ trailName, trailDescription, grade, topic, minutes });
  const pos = defaultPositions(guide.stops.length);
  const lesson = await getStore().createLesson({
    title: guide.title,
    trailName, trailDescription, grade, topic, minutes,
    standard: guide.standard,
    status: "draft",
    classCode: null,
    checklist: CHECKLIST_ITEMS.map(() => false),
    stops: guide.stops.map((s, i) => ({ ...s, id: randomUUID(), ...pos[i] })),
  });
  return ok({ lesson }, 201);
});
