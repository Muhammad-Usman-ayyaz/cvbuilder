-- Full setup for a NEW, EMPTY Supabase project. Run once in the Supabase SQL Editor.
-- profiles and resumes are rebuilt from the backend code (the originals were not in the repo).
begin;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  professional_title text,
  email text,
  phone text,
  city text,
  country text,
  linkedin_url text,
  github_url text,
  portfolio_url text,
  education jsonb not null default '[]',
  experience jsonb not null default '[]',
  skills jsonb not null default '[]',
  projects jsonb not null default '[]',
  certifications jsonb not null default '[]',
  achievements jsonb not null default '[]',
  languages jsonb not null default '[]',
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "Users can view their own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users can update their own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
-- No insert policy on purpose: the backend creates the row with the secret key.

create table public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text,
  template_id text,
  theme_color text,
  content jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.resumes enable row level security;
create policy "Users can view their own resumes" on public.resumes for select using (auth.uid() = user_id);
create policy "Users can insert their own resumes" on public.resumes for insert with check (auth.uid() = user_id);
create policy "Users can update their own resumes" on public.resumes for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete their own resumes" on public.resumes for delete using (auth.uid() = user_id);
create index resumes_user_id_updated_at_idx on public.resumes (user_id, updated_at desc);

create function public.set_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
create trigger resumes_set_updated_at before update on public.resumes for each row execute function public.set_updated_at();

-- ===== ats_checks_migration.sql =====
create table public.ats_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  resume_id uuid not null references public.resumes(id) on delete cascade,
  job_description text not null,
  overall_score integer not null,
  result_json jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.ats_checks enable row level security;

create policy "Users can view their own ATS checks"
  on public.ats_checks for select
  using (auth.uid() = user_id);

create policy "Users can insert their own ATS checks"
  on public.ats_checks for insert
  with check (auth.uid() = user_id);

create policy "Users can delete their own ATS checks"
  on public.ats_checks for delete
  using (auth.uid() = user_id);

create index ats_checks_user_id_created_at_idx on public.ats_checks (user_id, created_at desc);


-- ===== ats_improvements_migration.sql =====
-- "Improve This Resume" usage log — one row per completed Improve run
-- (not per internal iteration; a run can do 1-3 iterations internally but
-- produces exactly one row here once it finishes). Deliberately separate
-- from ats_checks: it is NOT surfaced in ATS history / Dashboard Recent
-- Activity, and exists purely so improveResumeHandler can enforce a
-- per-user lifetime cap on this feature independently of ATS_CHECK_LIMIT.
create table public.ats_improvements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  resume_id uuid not null references public.resumes(id) on delete cascade,
  job_description text not null,
  initial_score integer not null,
  final_score integer not null,
  iterations integer not null,
  created_at timestamptz not null default now()
);

alter table public.ats_improvements enable row level security;

create policy "Users can view their own ATS improvements"
  on public.ats_improvements for select
  using (auth.uid() = user_id);

create policy "Users can insert their own ATS improvements"
  on public.ats_improvements for insert
  with check (auth.uid() = user_id);

create index ats_improvements_user_id_idx on public.ats_improvements (user_id);


-- ===== templates_migration.sql =====
-- Phase 2: uploaded-CV template detection/registration.
--
-- Two independent changes bundled in one file (both additive, both safe to
-- run together):
--
-- 1. `public.templates` — user-owned records for a document design that
--    was uploaded (via POST /api/resumes/upload) and did NOT match one of
--    the app's built-in rendering templates (classic/modern/minimal, which
--    remain plain frontend constants in templateMeta.js — they are not,
--    and do not need to become, rows in this table). Every row here is
--    implicitly category "Other"; there is no column for the built-in
--    category because built-ins never live in this table.
--
--    Ownership: user-owned (not global) — ownership/security matches
--    every other per-user table in this project (ats_checks,
--    ats_improvements): ownership is enforced by `user_id` + RLS, never a
--    client-supplied id. This is deliberate per-user scoping, not a
--    Supabase requirement — see backend/services/templateService.js for
--    the reasoning (mirrors the resume the template was detected from,
--    which is itself always private to its uploader).
--
--    Deduplication: `(user_id, fingerprint)` is UNIQUE — re-uploading a
--    document that produces the same fingerprint reuses the existing row
--    instead of creating a duplicate "Other" entry. See
--    backend/services/templateFingerprint.js for what the fingerprint is
--    built from (deliberately layout/structure signals only — never raw
--    resume content).
--
-- 2. `ats_checks.resume_id` becomes nullable. A CV uploaded directly to
--    the ATS Checker (never saved as a resume — see
--    controllers/atsController.js's temporaryResumeContent path) has no
--    resume to reference, but should still count toward a user's lifetime
--    ATS_CHECK_LIMIT the same way a saved-resume check does — the
--    project-wide daily Gemini quota already applies equally to both
--    paths, but the *lifetime* cap is enforced by counting rows in this
--    table, so a temporary check needs a row (with resume_id = null) to
--    be counted at all. Before this change, temporary checks were
--    silently exempt from the lifetime cap entirely.

create table public.templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  slug text not null,
  source text not null default 'user_upload',
  fingerprint text not null,
  is_system_template boolean not null default false,
  is_imported boolean not null default true,
  preview_meta jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.templates enable row level security;

create policy "Users can view their own imported templates"
  on public.templates for select
  using (auth.uid() = user_id);

create policy "Users can insert their own imported templates"
  on public.templates for insert
  with check (auth.uid() = user_id);

create policy "Users can delete their own imported templates"
  on public.templates for delete
  using (auth.uid() = user_id);

create unique index templates_user_fingerprint_idx on public.templates (user_id, fingerprint);
create index templates_user_id_idx on public.templates (user_id);

-- A saved resume MAY reference the "Other" template record it was
-- imported from, purely as provenance metadata — this does NOT change
-- which React component renders the resume (that's still governed by the
-- existing `resumes.template_id` text column, e.g. 'classic', because
-- only the 3 built-in components actually exist to render anything). Set
-- null (not cascaded to delete the resume) if the source template record
-- is ever removed, since the resume's own renderable content is
-- unaffected either way.
alter table public.resumes
  add column if not exists imported_template_id uuid references public.templates(id) on delete set null;

-- Lets a temporary (unsaved) ATS check be logged for lifetime-cap counting
-- purposes without a resume to reference — see point 2 above.
alter table public.ats_checks
  alter column resume_id drop not null;


-- Let signed-in users (still limited by the policies above) and the backend reach the tables.
grant select, insert, update, delete on public.profiles, public.resumes, public.ats_checks, public.ats_improvements, public.templates to authenticated, service_role;

commit;
