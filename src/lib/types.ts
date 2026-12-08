export type Stop = {
  id: string;
  title: string;
  look: string; // what to look for
  observe: string; // observation prompt
  ask: string; // question students answer
  keyConcepts: string; // what a correct answer includes (teacher-only)
  x: number; // map position, 0-600
  y: number; // map position, 0-360
};

export type Lesson = {
  id: string;
  title: string;
  trailName: string;
  trailDescription: string;
  grade: string;
  topic: string;
  standard: string; // NGSS code from the stored list
  minutes: number;
  status: "draft" | "published";
  classCode: string | null;
  checklist: boolean[];
  stops: Stop[];
  createdAt: string;
  updatedAt: string;
};

export type StudentSession = {
  id: string;
  lessonId: string;
  displayName: string;
  currentStopId: string | null;
  joinedAt: string;
};

export type JournalEntry = {
  id: string;
  sessionId: string;
  lessonId: string;
  stopId: string;
  answer: string;
  imageDataUrl: string | null;
  source: "app" | "paper";
  submittedAt: string;
};

export type GroupKind = "correct" | "partial" | "misconception" | "off_topic";

export type AnswerGroup = {
  label: string;
  kind: GroupKind;
  description: string;
  entryIds: string[];
  exampleEntryIds: string[];
};

export type Analysis = {
  lessonId: string;
  stopId: string;
  groups: AnswerGroup[];
  nextStep: string;
  runAt: string;
};

export type Feedback = {
  sessionId: string;
  lessonId: string;
  draft: string;
  final: string;
  released: boolean;
  releasedAt: string | null;
};

export const CHECKLIST_ITEMS = [
  "Permission slips collected",
  "Water and sun protection for every student",
  "Buddy pairs assigned",
  "Emergency contact and first aid kit with a chaperone",
  "Trail conditions checked today",
];
