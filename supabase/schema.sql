-- Trailside Lessons database schema (Supabase / Postgres)
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- The app talks to these tables only from server route handlers with the
-- service role key, so Row Level Security is enabled with no public policies:
-- browsers cannot read or write the tables directly.

create extension if not exists pgcrypto;

create table if not exists lessons (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  trail_name text not null,
  trail_description text not null default '',
  grade text not null,
  topic text not null,
  standard text not null,
  minutes int not null default 90,
  status text not null default 'draft' check (status in ('draft', 'published')),
  class_code text unique,
  checklist jsonb not null default '[]',
  stops jsonb not null default '[]',      -- [{id,title,look,observe,ask,keyConcepts,x,y}]
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists student_sessions (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references lessons(id) on delete cascade,
  display_name text not null,              -- first name + last initial only
  current_stop_id text,
  joined_at timestamptz not null default now()
);

create table if not exists journal_entries (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references student_sessions(id) on delete cascade,
  lesson_id uuid not null references lessons(id) on delete cascade,
  stop_id text not null,
  answer text not null default '',
  image_data_url text,
  source text not null default 'app' check (source in ('app', 'paper')),
  submitted_at timestamptz not null default now(),
  unique (session_id, stop_id)
);

create table if not exists analyses (
  lesson_id uuid not null references lessons(id) on delete cascade,
  stop_id text not null,
  groups jsonb not null default '[]',
  next_step text not null default '',
  run_at timestamptz not null default now(),
  primary key (lesson_id, stop_id)
);

create table if not exists feedback (
  session_id uuid primary key references student_sessions(id) on delete cascade,
  lesson_id uuid not null references lessons(id) on delete cascade,
  draft text not null default '',
  final text not null default '',
  released boolean not null default false,
  released_at timestamptz
);

create index if not exists journal_entries_lesson_idx on journal_entries (lesson_id);
create index if not exists student_sessions_lesson_idx on student_sessions (lesson_id);

alter table lessons enable row level security;
alter table student_sessions enable row level security;
alter table journal_entries enable row level security;
alter table analyses enable row level security;
alter table feedback enable row level security;

-- The server key must be allowed to use these tables (some new Supabase
-- projects don't grant this automatically).
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
