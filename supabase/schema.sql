-- CEO 72: The Living Boardroom & Intelligence Ecosystem — Supabase PostgreSQL Schema
-- Preserves all base tables and adds additive tables for Auth/RBAC, DealMaster, Scenario Studio, and Teacher Command Center.

create table if not exists public.simulation_sessions (
  id text primary key,
  ceo_name text not null,
  stage integer not null default 1,
  hours_remaining integer not null default 72,
  stability_index integer not null default 51,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_simulation_sessions_updated_at
  on public.simulation_sessions (updated_at desc);

create table if not exists public.simulation_decisions (
  id text primary key,
  session_id text not null references public.simulation_sessions(id) on delete cascade,
  stage integer not null,
  hour_made integer not null,
  option_id text not null,
  option_title text not null,
  kpi_before jsonb not null,
  kpi_after jsonb not null,
  outcome_summary text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.leadership_assessments (
  id text primary key,
  session_id text not null references public.simulation_sessions(id) on delete cascade,
  overall_score integer not null,
  readiness_tier text not null,
  report jsonb not null,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- ADDITIVE UPGRADE TABLES (Auth/RBAC, DealMaster, Scenario Studio, Teacher Command)
-- ============================================================================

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

-- Enable Row Level Security for Supabase deployments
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
