-- Additive Migration 001: CEO 72 Intelligence Ecosystem Upgrade
-- Safe to run against existing CEO 72 databases without resetting or altering existing records.

alter table if exists public.simulation_sessions
  add column if not exists owner_user_id text,
  add column if not exists scenario_id text default 'bharatnext-retail',
  add column if not exists assignment_id text;

create table if not exists public.users (
  id text primary key,
  email text not null unique,
  name text not null,
  password_hash text not null,
  role text not null check (role in ('student', 'teacher', 'admin')),
  team_name text,
  created_at timestamptz not null default now()
);

create index if not exists idx_users_role on public.users (role);

create table if not exists public.custom_scenarios (
  id text primary key,
  title text not null,
  industry text not null,
  region text not null check (region in ('India', 'International')),
  difficulty text not null check (difficulty in ('standard', 'elevated', 'executive')),
  status text not null check (status in ('draft', 'published')),
  owner_id text references public.users(id) on delete set null,
  owner_name text not null,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_custom_scenarios_status_industry
  on public.custom_scenarios (status, industry);

create table if not exists public.scenario_versions (
  id text primary key,
  scenario_id text not null references public.custom_scenarios(id) on delete cascade,
  version_number integer not null,
  summary text not null,
  snapshot jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.scenario_shares (
  id text primary key,
  scenario_id text not null references public.custom_scenarios(id) on delete cascade,
  shared_with_user_id text not null references public.users(id) on delete cascade,
  shared_by_user_id text not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (scenario_id, shared_with_user_id)
);

create table if not exists public.negotiation_sessions (
  id text primary key,
  simulation_session_id text not null,
  user_id text references public.users(id) on delete set null,
  stakeholder_category text not null,
  stakeholder_name text not null,
  status text not null check (status in ('active', 'accepted', 'partial', 'rejected')),
  progress_score integer not null default 35,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_negotiation_sessions_sim
  on public.negotiation_sessions (simulation_session_id, updated_at desc);

create table if not exists public.negotiation_messages (
  id text primary key,
  negotiation_id text not null references public.negotiation_sessions(id) on delete cascade,
  sender text not null check (sender in ('ceo', 'stakeholder', 'system')),
  content text not null,
  proposal_payload jsonb,
  source text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.negotiation_outcomes (
  id text primary key,
  negotiation_id text not null references public.negotiation_sessions(id) on delete cascade,
  simulation_session_id text not null,
  outcome_status text not null,
  overall_score integer not null,
  kpi_deltas jsonb not null,
  evaluation jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.simulation_assignments (
  id text primary key,
  title text not null,
  scenario_id text not null,
  scenario_title text not null,
  teacher_id text not null references public.users(id) on delete cascade,
  teacher_name text not null,
  target_type text not null check (target_type in ('student', 'team')),
  difficulty text not null,
  deadline timestamptz not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_assignments_teacher
  on public.simulation_assignments (teacher_id, created_at desc);

create table if not exists public.assignment_submissions (
  id text primary key,
  assignment_id text not null references public.simulation_assignments(id) on delete cascade,
  student_id text not null references public.users(id) on delete cascade,
  student_name text not null,
  team_name text,
  simulation_session_id text,
  status text not null check (status in ('assigned', 'in_progress', 'completed')),
  hours_elapsed integer not null default 0,
  stability_index integer not null default 51,
  overall_score integer not null default 0,
  readiness_tier text not null default 'Pending',
  teacher_grade integer,
  teacher_evaluation_note text,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_submissions_assignment
  on public.assignment_submissions (assignment_id, status);
create index if not exists idx_submissions_student
  on public.assignment_submissions (student_id, updated_at desc);

alter table public.simulation_sessions enable row level security;
alter table public.simulation_decisions enable row level security;
alter table public.leadership_assessments enable row level security;
alter table public.users enable row level security;
alter table public.custom_scenarios enable row level security;
alter table public.scenario_versions enable row level security;
alter table public.scenario_shares enable row level security;
alter table public.negotiation_sessions enable row level security;
alter table public.negotiation_messages enable row level security;
alter table public.negotiation_outcomes enable row level security;
alter table public.simulation_assignments enable row level security;
alter table public.assignment_submissions enable row level security;

-- Clean RBAC policies for Supabase Auth-linked clients (Service Role bypasses RLS safely on backend)
do $$
begin
  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'custom_scenarios' and policyname = 'custom_scenarios_read_published_or_owned'
  ) then
    create policy custom_scenarios_read_published_or_owned
      on public.custom_scenarios for select
      using (
        status = 'published'
        or owner_id = auth.uid()::text
        or exists (
          select 1 from public.scenario_shares s
          where s.scenario_id = custom_scenarios.id and s.shared_with_user_id = auth.uid()::text
        )
      );
  end if;
end $$;
