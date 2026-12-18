-- ============================================================
-- LaunchLoop Migration 001: Complete Core Schema
-- Safe to run in Supabase SQL Editor or via Supabase CLI.
-- ============================================================

create extension if not exists "pgcrypto";

-- Helper: updated_at timestamp trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================
-- 1. PROFILES & ROLES
-- ============================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  avatar_url text,
  headline text,
  bio text,
  primary_role text not null default 'student'
    check (primary_role in ('student','founder','developer','designer','marketer','mentor','investor','admin')),
  verified_roles text[] not null default array['student']::text[],
  location text,
  remote_preference text not null default 'remote'
    check (remote_preference in ('remote','hybrid','onsite')),
  availability_hours_per_week integer not null default 10
    check (availability_hours_per_week >= 0 and availability_hours_per_week <= 80),
  career_objectives text,
  interests text[] not null default '{}',
  github_url text,
  linkedin_url text,
  portfolio_url text,
  institution text,
  visibility text not null default 'ecosystem'
    check (visibility in ('public','ecosystem','private')),
  profile_completion integer not null default 15
    check (profile_completion >= 0 and profile_completion <= 100),
  onboarding_completed boolean not null default false,
  is_suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles(primary_role);
create index if not exists idx_profiles_visibility on public.profiles(visibility);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ============================================================
-- 2. INDIVIDUAL DNA (4-Tier Evidence-Based Skills & Metrics)
-- ============================================================
create table if not exists public.individual_dna_skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  skill_name text not null,
  category text not null default 'technical'
    check (category in ('technical','creative','business','communication')),
  tier text not null default 'self_declared'
    check (tier in ('self_declared','ai_assessed','practically_verified','project_demonstrated')),
  proficiency_score integer not null default 40
    check (proficiency_score >= 0 and proficiency_score <= 100),
  evidence_summary text not null default 'Self-declared in profile',
  evidence_url text,
  challenged_by_user boolean not null default false,
  challenge_note text,
  is_public boolean not null default true,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, skill_name, tier)
);

create index if not exists idx_dna_skills_user on public.individual_dna_skills(user_id);
create index if not exists idx_dna_skills_name on public.individual_dna_skills(skill_name);

create trigger trg_dna_skills_updated_at
  before update on public.individual_dna_skills
  for each row execute function public.set_updated_at();

create table if not exists public.individual_dna_metrics (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  reliability_score integer not null default 100 check (reliability_score >= 0 and reliability_score <= 100),
  collaboration_count integer not null default 0,
  tasks_completed integer not null default 0,
  contribution_points integer not null default 0,
  achievements jsonb not null default '[]'::jsonb,
  learning_progress jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- ============================================================
-- 3. PROJECTS & PROJECT DNA
-- ============================================================
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  tagline text,
  problem_statement text not null,
  proposed_solution text not null,
  industry text not null default 'Technology',
  stage text not null default 'idea'
    check (stage in ('idea','validation','mvp','prototype','launched','growth','pre-seed','seed')),
  business_model text,
  target_audience text,
  tech_stack text[] not null default '{}',
  required_skills text[] not null default '{}',
  objectives text[] not null default '{}',
  challenges text[] not null default '{}',
  location text,
  remote_friendly boolean not null default true,
  visibility text not null default 'ecosystem'
    check (visibility in ('public','ecosystem','private')),
  trust_score integer not null default 20 check (trust_score >= 0 and trust_score <= 100),
  readiness_score integer not null default 15 check (readiness_score >= 0 and readiness_score <= 100),
  funding_goal text,
  registration_checklist jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_owner on public.projects(owner_id);
create index if not exists idx_projects_industry on public.projects(industry);
create index if not exists idx_projects_stage on public.projects(stage);
create index if not exists idx_projects_visibility on public.projects(visibility);

create trigger trg_projects_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

create table if not exists public.project_positions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  role_type text not null default 'developer'
    check (role_type in ('student','founder','developer','designer','marketer','mentor','investor')),
  required_skills text[] not null default '{}',
  description text not null,
  commitment_type text not null default 'collaboration'
    check (commitment_type in ('equity','paid','internship','collaboration','volunteer')),
  hours_per_week integer not null default 10,
  is_remote boolean not null default true,
  status text not null default 'open' check (status in ('open','filled','closed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_positions_project on public.project_positions(project_id);
create index if not exists idx_positions_status on public.project_positions(status);

create table if not exists public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  member_role text not null default 'member'
    check (member_role in ('owner','lead','member','mentor')),
  title text,
  joined_at timestamptz not null default now(),
  unique (project_id, user_id)
);

create index if not exists idx_members_project on public.project_members(project_id);
create index if not exists idx_members_user on public.project_members(user_id);

-- ============================================================
-- 4. APPLICATIONS, INVITATIONS, CONNECTIONS, BOOKMARKS
-- ============================================================
create table if not exists public.project_applications (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  position_id uuid references public.project_positions(id) on delete set null,
  applicant_id uuid not null references public.profiles(id) on delete cascade,
  cover_note text not null,
  match_score integer check (match_score >= 0 and match_score <= 100),
  match_explanation jsonb,
  status text not null default 'pending'
    check (status in ('pending','accepted','rejected','withdrawn')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, position_id, applicant_id)
);

create index if not exists idx_applications_project on public.project_applications(project_id);
create index if not exists idx_applications_applicant on public.project_applications(applicant_id);

create trigger trg_applications_updated_at
  before update on public.project_applications
  for each row execute function public.set_updated_at();

create table if not exists public.project_invitations (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  invited_user_id uuid not null references public.profiles(id) on delete cascade,
  invited_by uuid not null references public.profiles(id) on delete cascade,
  role_title text not null,
  message text,
  status text not null default 'pending'
    check (status in ('pending','accepted','declined')),
  created_at timestamptz not null default now(),
  unique (project_id, invited_user_id)
);

create table if not exists public.connections (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  message text,
  status text not null default 'pending'
    check (status in ('pending','accepted','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requester_id <> recipient_id),
  unique (requester_id, recipient_id)
);

create table if not exists public.project_bookmarks (
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, project_id)
);

-- ============================================================
-- 5. COLLABORATION: TASKS, MILESTONES, FILES, CONTRIBUTIONS
-- ============================================================
create table if not exists public.project_milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  stage_number integer check (stage_number >= 1 and stage_number <= 12),
  title text not null,
  description text,
  checklist jsonb not null default '[]'::jsonb,
  status text not null default 'not_started'
    check (status in ('not_started','in_progress','at_risk','submitted','approved','completed')),
  due_date date,
  mentor_approved_by uuid references public.profiles(id) on delete set null,
  mentor_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_milestones_project on public.project_milestones(project_id);

create trigger trg_milestones_updated_at
  before update on public.project_milestones
  for each row execute function public.set_updated_at();

create table if not exists public.project_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  milestone_id uuid references public.project_milestones(id) on delete set null,
  title text not null,
  description text,
  assignee_id uuid references public.profiles(id) on delete set null,
  created_by uuid not null references public.profiles(id) on delete cascade,
  priority text not null default 'medium' check (priority in ('low','medium','high','urgent')),
  status text not null default 'todo' check (status in ('todo','in_progress','review','done')),
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tasks_project on public.project_tasks(project_id);
create index if not exists idx_tasks_assignee on public.project_tasks(assignee_id);

create trigger trg_tasks_updated_at
  before update on public.project_tasks
  for each row execute function public.set_updated_at();

create table if not exists public.task_comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.project_tasks(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.project_files (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  task_id uuid references public.project_tasks(id) on delete set null,
  uploaded_by uuid not null references public.profiles(id) on delete cascade,
  file_name text not null,
  file_size integer not null default 0,
  mime_type text,
  storage_path text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.contributions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  contribution_type text not null
    check (contribution_type in ('code','design','marketing','research','operations','milestone','mentorship')),
  title text not null,
  description text,
  evidence_url text,
  points integer not null default 10,
  verified_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_contributions_user on public.contributions(user_id);
create index if not exists idx_contributions_project on public.contributions(project_id);

-- ============================================================
-- 6. MESSAGING & NOTIFICATIONS
-- ============================================================
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'direct' check (kind in ('direct','project_group')),
  project_id uuid references public.projects(id) on delete cascade,
  title text,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.conversation_participants (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_convo on public.messages(conversation_id, created_at);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  link_url text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user on public.notifications(user_id, is_read, created_at desc);

create table if not exists public.notification_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  email_applications boolean not null default true,
  email_messages boolean not null default true,
  email_milestones boolean not null default true,
  in_app_ai_updates boolean not null default true,
  updated_at timestamptz not null default now()
);

-- ============================================================
-- 7. AI STARTUP ENGINE & BUSINESS INTELLIGENCE
-- ============================================================
create table if not exists public.startup_workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  name text not null,
  product_type text not null default 'saas'
    check (product_type in ('saas','mobile_app','website','digital_product','physical_product','service','business_model','early_startup')),
  idea_summary text not null,
  problem text not null default '',
  solution text not null default '',
  target_customer text not null default '',
  business_model text not null default '',
  stage text not null default 'idea',
  visibility text not null default 'private'
    check (visibility in ('private','mentors','investors','public')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_workspaces_owner on public.startup_workspaces(owner_id);

create trigger trg_workspaces_updated_at
  before update on public.startup_workspaces
  for each row execute function public.set_updated_at();

create table if not exists public.ai_analyses (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.startup_workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  analysis_type text not null
    check (analysis_type in ('angel','judge','guide','triangle','market_research','product_evaluation','mvp_plan')),
  structured_output jsonb not null,
  summary_markdown text,
  provider text not null,
  model text not null,
  tokens_used integer not null default 0,
  is_advisory boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_analyses_workspace on public.ai_analyses(workspace_id, created_at desc);

create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.startup_workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  mode text not null check (mode in ('angel','judge','guide','triangle')),
  created_at timestamptz not null default now(),
  unique (workspace_id, user_id, mode)
);

create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  provider text,
  model text,
  created_at timestamptz not null default now()
);

create table if not exists public.market_research_records (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.startup_workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  industry_analysis jsonb not null default '{}'::jsonb,
  customer_analysis jsonb not null default '{}'::jsonb,
  market_opportunity jsonb not null default '{}'::jsonb,
  verified_sources jsonb not null default '[]'::jsonb,
  explicit_assumptions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.competitors (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.startup_workspaces(id) on delete cascade,
  name text not null,
  competitor_type text not null default 'direct' check (competitor_type in ('direct','indirect','alternative')),
  positioning text,
  pricing_model text,
  strengths text,
  market_gap text,
  source_url text,
  is_manual boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.financial_models (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.startup_workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  revenue_model text not null default 'subscription'
    check (revenue_model in ('subscription','freemium','commission','marketplace','one_time','service','licensing','advertising')),
  assumptions jsonb not null,
  calculated_metrics jsonb not null,
  scenarios jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.validation_experiments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.startup_workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  problem_hypothesis text not null,
  experiment_design text not null,
  target_audience text not null,
  required_resources text,
  expected_evidence text not null,
  success_criteria text not null,
  interview_questions jsonb not null default '[]'::jsonb,
  interview_findings jsonb not null default '[]'::jsonb,
  willingness_to_pay text,
  objections text,
  result_summary text,
  next_decision text,
  status text not null default 'not_tested'
    check (status in ('not_tested','testing','evidence_collected','validated','needs_further_validation')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_validation_updated_at
  before update on public.validation_experiments
  for each row execute function public.set_updated_at();

create table if not exists public.mvp_roadmap_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.startup_workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  horizon text not null default '7_day' check (horizon in ('7_day','30_day','90_day')),
  feature_tier text not null default 'essential' check (feature_tier in ('essential','secondary','postponed')),
  title text not null,
  description text,
  assignee_name text,
  due_date date,
  status text not null default 'todo' check (status in ('todo','in_progress','done')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.startup_reports (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.startup_workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  report_payload jsonb not null,
  is_public_to_investors boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============================================================
-- 8. SKILLPROOF, MENTORS, INVESTORS, GOVERNANCE
-- ============================================================
create table if not exists public.skillproof_assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  skill_slug text not null
    check (skill_slug in ('html','css','javascript','python','sql','react','ui_ux','digital_marketing')),
  challenge_title text not null,
  challenge_prompt text not null,
  broken_artifact text,
  user_submission text,
  user_explanation text,
  status text not null default 'generated'
    check (status in ('generated','submitted','assessed')),
  score integer check (score >= 0 and score <= 100),
  passed boolean not null default false,
  assessment_feedback jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_skillproof_user on public.skillproof_assessments(user_id);

create table if not exists public.mentor_feedback (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  mentor_id uuid not null references public.profiles(id) on delete cascade,
  rating integer check (rating >= 1 and rating <= 5),
  feedback text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.investor_interests (
  id uuid primary key default gen_random_uuid(),
  investor_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  pipeline_stage text not null default 'screening'
    check (pipeline_stage in ('screening','diligence','term_sheet','closed','passed')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (investor_id, project_id)
);

create table if not exists public.abuse_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('user','project','message')),
  target_id uuid not null,
  reason text not null,
  status text not null default 'open' check (status in ('open','reviewed','resolved','dismissed')),
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  agent_name text not null,
  provider text not null,
  model text not null,
  status text not null check (status in ('success','error','rate_limited')),
  error_message text,
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_usage_user_time on public.ai_usage_logs(user_id, created_at desc);
