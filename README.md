# Trailside Lessons

An AI app that turns a local trail into an outdoor science lesson for middle-school teachers.
Built for TMP 463 from the Trailside Lessons PRD (v0.1).

**Stack:** Next.js (App Router) + React + Tailwind CSS + shadcn/ui, with Supabase (Postgres) for
data and the Claude API for AI. Hosted on Vercel.

## What it does

| PRD | Feature | Where |
|---|---|---|
| R1 (P0) | Lesson generator: trail, description, grade, topic, trip length → 4–6 stops | `/lessons/new` |
| R2 (P0) | Edit, reorder, delete and add stops; drag pins on the trail map; autosaves | `/lessons/[id]` |
| R3 (P0) | Publishing creates a 6-character class code; students join with code + name, no account | `/lessons/[id]/publish`, `/join` |
| R4 (P0) | Student field journal on a phone; drafts kept on the phone; answers reach the teacher right away | `/trail/[id]`, `/trail/[id]/stop/[stopId]` |
| R5 (P0) | AI sorts every answer into 2–5 labeled groups (correct, partial, named misconceptions, off-topic) | `/lessons/[id]/results` |
| R6 (P1) | AI-drafted feedback per student; teacher edits, then releases | `/lessons/[id]/results` |
| R7 (P1) | NGSS tag chosen from a stored list (`src/lib/ngss.ts`), never invented | editor badge |
| R8 (P1) | Pre-trip safety checklist must be complete before publishing | `/lessons/[id]/publish` |
| R9 (P1) | Lesson dashboard with response counts | `/` |
| R11 (P2) | Students attach a photo of their sketch | stop screen |
| New | Illustrated trail map: "You are here" for students, live head-count per stop for the teacher | editor, publish, student map |
| New | Scan paper journals: photo → Claude reads the handwriting → teacher checks and confirms | `/lessons/[id]/scan` |

## Run it on your computer

```bash
npm install
npm run dev
```

Open http://localhost:3000. With no keys set, it runs in **demo mode**: simple rule-based stand-ins
replace the AI and data is saved to `.data/db.json`. A blue bar at the top says so.
To use real AI locally, copy `.env.example` to `.env.local` and fill in the keys.

## Put it online (Vercel + Supabase + Claude API)

**1. Database (Supabase, free tier is enough)**
1. Create a project at supabase.com.
2. Open the SQL Editor, paste all of `supabase/schema.sql`, and run it.
3. In the project's API settings, copy the **Project URL** and the **service_role** secret key.

**2. AI key** — create an API key at console.anthropic.com.

**3. Code on GitHub** — create a new repository and upload this folder (everything except
`node_modules`, `.next` and `.data`, which this zip already leaves out).

**4. Deploy on Vercel**
1. At vercel.com, add a new project and import the GitHub repository. Vercel detects Next.js.
2. Before deploying, add these environment variables:
   `ANTHROPIC_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (optional: `ANTHROPIC_MODEL`).
3. Deploy. The project URL (`https://<name>.vercel.app`) is the shareable link for the assignment.
   If the blue "Demo setup" bar still shows, a variable is missing; add it and redeploy.

## How it is built

- `src/app/` — screens (teacher: `/`, `/lessons/...`; student: `/join`, `/trail/...`) and API routes under `src/app/api/`.
- `src/lib/ai.ts` — the four Claude calls (field guide, grouping, feedback, handwriting). Each forces a
  JSON tool response, validates it with zod, and treats student text as data, not instructions.
  Grouping is post-checked so every answer lands in exactly one group.
- `src/lib/store.ts` — one storage interface with a Supabase backend and a local-file backend.
- `src/components/trail-map.tsx` — the SVG trail map and landscape art.
- All database and AI access runs on the server. Students never receive the teacher's answer key.

## Prototype limits (open questions in the PRD)

- No teacher login yet: anyone with the site link can open the teacher screens. Fine for a class demo;
  add Supabase Auth before real use.
- The map is an illustration with draggable pins, not GPS. "You are here" is the stop the student
  taps "I'm at" for.
- Photos are stored inside the database row (compressed). Move them to Supabase Storage for scale.
- Student data: first name + last initial only, no email. COPPA/FERPA review still needed before schools use it.
