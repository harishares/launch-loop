-- ============================================================
-- LaunchLoop Migration 002: Triggers, Helper Functions, and RLS
-- ============================================================

-- 1. Auto-create profile + DNA metrics + notification prefs on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
begin
  requested_role := coalesce(new.raw_user_meta_data->>'primary_role', 'student');
  if requested_role not in ('student','founder','developer','designer','marketer','mentor','investor') then
    requested_role := 'student';
  end if;

  insert into public.profiles (id, email, full_name, primary_role, verified_roles)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    requested_role,
    array[requested_role]::text[]
  )
  on conflict (id) do nothing;

  insert into public.individual_dna_metrics (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  insert into public.notification_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Security helper functions (security definer avoids RLS recursion)
create or replace function public.is_admin(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = uid and ('admin' = any(verified_roles) or primary_role = 'admin')
  );
$$;

create or replace function public.is_project_member(pid uuid, uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.projects where id = pid and owner_id = uid
  ) or exists (
    select 1 from public.project_members where project_id = pid and user_id = uid
  );
$$;

create or replace function public.is_project_owner(pid uuid, uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.projects where id = pid and owner_id = uid
  );
$$;

create or replace function public.is_workspace_owner(wid uuid, uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.startup_workspaces where id = wid and owner_id = uid
  );
$$;

create or replace function public.is_conversation_participant(cid uuid, uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.conversation_participants where conversation_id = cid and user_id = uid
  );
$$;

-- Prevent non-admins from self-escalating to admin role
create or replace function public.guard_profile_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin(auth.uid()) then
    if new.primary_role = 'admin' and old.primary_role <> 'admin' then
      raise exception 'Only admins can assign admin role';
    end if;
    if 'admin' = any(new.verified_roles) and not ('admin' = any(old.verified_roles)) then
      raise exception 'Only admins can grant verified admin role';
    end if;
    if new.is_suspended <> old.is_suspended then
      raise exception 'Only admins can change suspension status';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_profile_roles on public.profiles;
create trigger trg_guard_profile_roles
  before update on public.profiles
  for each row execute function public.guard_profile_role_escalation();

-- Auto-add project owner as 'owner' in project_members
create or replace function public.add_project_owner_member()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.project_members (project_id, user_id, member_role, title)
  values (new.id, new.owner_id, 'owner', 'Founder')
  on conflict (project_id, user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_project_owner_member on public.projects;
create trigger trg_project_owner_member
  after insert on public.projects
  for each row execute function public.add_project_owner_member();

-- ============================================================
-- 3. ENABLE ROW LEVEL SECURITY ON ALL TABLES
-- ============================================================
alter table public.profiles enable row level security;
alter table public.individual_dna_skills enable row level security;
alter table public.individual_dna_metrics enable row level security;
alter table public.projects enable row level security;
alter table public.project_positions enable row level security;
alter table public.project_members enable row level security;
alter table public.project_applications enable row level security;
alter table public.project_invitations enable row level security;
alter table public.connections enable row level security;
alter table public.project_bookmarks enable row level security;
alter table public.project_milestones enable row level security;
alter table public.project_tasks enable row level security;
alter table public.task_comments enable row level security;
alter table public.project_files enable row level security;
alter table public.contributions enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_participants enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.startup_workspaces enable row level security;
alter table public.ai_analyses enable row level security;
alter table public.ai_conversations enable row level security;
alter table public.ai_messages enable row level security;
alter table public.market_research_records enable row level security;
alter table public.competitors enable row level security;
alter table public.financial_models enable row level security;
alter table public.validation_experiments enable row level security;
alter table public.mvp_roadmap_items enable row level security;
alter table public.startup_reports enable row level security;
alter table public.skillproof_assessments enable row level security;
alter table public.mentor_feedback enable row level security;
alter table public.investor_interests enable row level security;
alter table public.abuse_reports enable row level security;
alter table public.audit_logs enable row level security;
alter table public.ai_usage_logs enable row level security;

-- ============================================================
-- 4. POLICIES
-- ============================================================

-- PROFILES
create policy "profiles_select" on public.profiles for select using (
  auth.uid() = id
  or public.is_admin(auth.uid())
  or visibility = 'public'
  or (visibility = 'ecosystem' and auth.uid() is not null)
);
create policy "profiles_insert" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update" on public.profiles for update using (
  auth.uid() = id or public.is_admin(auth.uid())
);
create policy "profiles_delete" on public.profiles for delete using (
  auth.uid() = id or public.is_admin(auth.uid())
);

-- INDIVIDUAL DNA SKILLS & METRICS
create policy "dna_skills_select" on public.individual_dna_skills for select using (
  auth.uid() = user_id or (is_public = true and auth.uid() is not null) or public.is_admin(auth.uid())
);
create policy "dna_skills_insert" on public.individual_dna_skills for insert with check (auth.uid() = user_id);
create policy "dna_skills_update" on public.individual_dna_skills for update using (auth.uid() = user_id);
create policy "dna_skills_delete" on public.individual_dna_skills for delete using (auth.uid() = user_id);

create policy "dna_metrics_select" on public.individual_dna_metrics for select using (
  auth.uid() = user_id or auth.uid() is not null or public.is_admin(auth.uid())
);
create policy "dna_metrics_update" on public.individual_dna_metrics for update using (auth.uid() = user_id or public.is_admin(auth.uid()));

-- PROJECTS & POSITIONS & MEMBERS
create policy "projects_select" on public.projects for select using (
  owner_id = auth.uid()
  or public.is_project_member(id, auth.uid())
  or public.is_admin(auth.uid())
  or visibility = 'public'
  or (visibility = 'ecosystem' and auth.uid() is not null)
);
create policy "projects_insert" on public.projects for insert with check (auth.uid() = owner_id);
create policy "projects_update" on public.projects for update using (
  owner_id = auth.uid() or public.is_admin(auth.uid())
);
create policy "projects_delete" on public.projects for delete using (
  owner_id = auth.uid() or public.is_admin(auth.uid())
);

create policy "positions_select" on public.project_positions for select using (
  exists (
    select 1 from public.projects p
    where p.id = project_id and (
      p.visibility in ('public','ecosystem') or p.owner_id = auth.uid() or public.is_project_member(p.id, auth.uid())
    )
  )
);
create policy "positions_modify" on public.project_positions for all using (
  public.is_project_owner(project_id, auth.uid())
) with check (public.is_project_owner(project_id, auth.uid()));

create policy "members_select" on public.project_members for select using (
  auth.uid() is not null
);
create policy "members_insert" on public.project_members for insert with check (
  public.is_project_owner(project_id, auth.uid()) or auth.uid() = user_id
);
create policy "members_delete" on public.project_members for delete using (
  public.is_project_owner(project_id, auth.uid()) or auth.uid() = user_id
);

-- APPLICATIONS, INVITATIONS, CONNECTIONS, BOOKMARKS
create policy "applications_select" on public.project_applications for select using (
  applicant_id = auth.uid() or public.is_project_owner(project_id, auth.uid()) or public.is_admin(auth.uid())
);
create policy "applications_insert" on public.project_applications for insert with check (
  applicant_id = auth.uid()
);
create policy "applications_update" on public.project_applications for update using (
  applicant_id = auth.uid() or public.is_project_owner(project_id, auth.uid())
);

create policy "invitations_select" on public.project_invitations for select using (
  invited_user_id = auth.uid() or invited_by = auth.uid() or public.is_project_owner(project_id, auth.uid())
);
create policy "invitations_insert" on public.project_invitations for insert with check (
  public.is_project_owner(project_id, auth.uid()) and invited_by = auth.uid()
);
create policy "invitations_update" on public.project_invitations for update using (
  invited_user_id = auth.uid() or public.is_project_owner(project_id, auth.uid())
);

create policy "connections_all" on public.connections for all using (
  requester_id = auth.uid() or recipient_id = auth.uid()
) with check (
  requester_id = auth.uid() or recipient_id = auth.uid()
);

create policy "bookmarks_all" on public.project_bookmarks for all using (
  user_id = auth.uid()
) with check (user_id = auth.uid());

-- COLLABORATION: MILESTONES, TASKS, COMMENTS, FILES, CONTRIBUTIONS
create policy "milestones_select" on public.project_milestones for select using (
  public.is_project_member(project_id, auth.uid()) or public.is_admin(auth.uid())
);
create policy "milestones_modify" on public.project_milestones for all using (
  public.is_project_member(project_id, auth.uid())
) with check (public.is_project_member(project_id, auth.uid()));

create policy "tasks_select" on public.project_tasks for select using (
  public.is_project_member(project_id, auth.uid())
);
create policy "tasks_modify" on public.project_tasks for all using (
  public.is_project_member(project_id, auth.uid())
) with check (public.is_project_member(project_id, auth.uid()));

create policy "task_comments_all" on public.task_comments for all using (
  exists (
    select 1 from public.project_tasks t
    where t.id = task_id and public.is_project_member(t.project_id, auth.uid())
  )
) with check (
  author_id = auth.uid() and exists (
    select 1 from public.project_tasks t
    where t.id = task_id and public.is_project_member(t.project_id, auth.uid())
  )
);

create policy "project_files_all" on public.project_files for all using (
  public.is_project_member(project_id, auth.uid())
) with check (
  uploaded_by = auth.uid() and public.is_project_member(project_id, auth.uid())
);

create policy "contributions_select" on public.contributions for select using (
  user_id = auth.uid() or public.is_project_member(project_id, auth.uid()) or auth.uid() is not null
);
create policy "contributions_insert" on public.contributions for insert with check (
  public.is_project_member(project_id, auth.uid())
);

-- MESSAGING & NOTIFICATIONS
create policy "conversations_select" on public.conversations for select using (
  created_by = auth.uid() or public.is_conversation_participant(id, auth.uid())
);
create policy "conversations_insert" on public.conversations for insert with check (
  created_by = auth.uid()
);

create policy "participants_select" on public.conversation_participants for select using (
  user_id = auth.uid() or public.is_conversation_participant(conversation_id, auth.uid())
);
create policy "participants_insert" on public.conversation_participants for insert with check (
  exists (select 1 from public.conversations c where c.id = conversation_id and c.created_by = auth.uid())
  or user_id = auth.uid()
);

create policy "messages_select" on public.messages for select using (
  public.is_conversation_participant(conversation_id, auth.uid())
);
create policy "messages_insert" on public.messages for insert with check (
  sender_id = auth.uid() and public.is_conversation_participant(conversation_id, auth.uid())
);

create policy "notifications_all" on public.notifications for all using (
  user_id = auth.uid()
) with check (auth.uid() is not null);

create policy "notification_prefs_all" on public.notification_preferences for all using (
  user_id = auth.uid()
) with check (user_id = auth.uid());

-- STARTUP WORKSPACES & AI ENGINE
create policy "workspaces_select" on public.startup_workspaces for select using (
  owner_id = auth.uid()
  or public.is_admin(auth.uid())
  or visibility = 'public'
  or (visibility = 'investors' and exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role in ('investor','mentor')))
  or (visibility = 'mentors' and exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role = 'mentor'))
);
create policy "workspaces_insert" on public.startup_workspaces for insert with check (owner_id = auth.uid());
create policy "workspaces_update" on public.startup_workspaces for update using (owner_id = auth.uid());
create policy "workspaces_delete" on public.startup_workspaces for delete using (owner_id = auth.uid());

create policy "ai_analyses_all" on public.ai_analyses for all using (
  user_id = auth.uid() or public.is_workspace_owner(workspace_id, auth.uid())
) with check (user_id = auth.uid() and public.is_workspace_owner(workspace_id, auth.uid()));

create policy "ai_convos_all" on public.ai_conversations for all using (
  user_id = auth.uid()
) with check (user_id = auth.uid() and public.is_workspace_owner(workspace_id, auth.uid()));

create policy "ai_messages_all" on public.ai_messages for all using (
  exists (select 1 from public.ai_conversations c where c.id = conversation_id and c.user_id = auth.uid())
) with check (
  exists (select 1 from public.ai_conversations c where c.id = conversation_id and c.user_id = auth.uid())
);

create policy "market_research_all" on public.market_research_records for all using (
  public.is_workspace_owner(workspace_id, auth.uid())
) with check (user_id = auth.uid() and public.is_workspace_owner(workspace_id, auth.uid()));

create policy "competitors_all" on public.competitors for all using (
  public.is_workspace_owner(workspace_id, auth.uid())
) with check (public.is_workspace_owner(workspace_id, auth.uid()));

create policy "financial_models_all" on public.financial_models for all using (
  public.is_workspace_owner(workspace_id, auth.uid())
) with check (user_id = auth.uid() and public.is_workspace_owner(workspace_id, auth.uid()));

create policy "validation_all" on public.validation_experiments for all using (
  public.is_workspace_owner(workspace_id, auth.uid())
) with check (user_id = auth.uid() and public.is_workspace_owner(workspace_id, auth.uid()));

create policy "mvp_roadmap_all" on public.mvp_roadmap_items for all using (
  public.is_workspace_owner(workspace_id, auth.uid())
) with check (user_id = auth.uid() and public.is_workspace_owner(workspace_id, auth.uid()));

create policy "reports_select" on public.startup_reports for select using (
  user_id = auth.uid()
  or public.is_workspace_owner(workspace_id, auth.uid())
  or (is_public_to_investors = true and exists (select 1 from public.profiles p where p.id = auth.uid() and p.primary_role in ('investor','mentor','admin')))
);
create policy "reports_modify" on public.startup_reports for all using (
  user_id = auth.uid()
) with check (user_id = auth.uid() and public.is_workspace_owner(workspace_id, auth.uid()));

-- SKILLPROOF, MENTORS, INVESTORS, GOVERNANCE
create policy "skillproof_all" on public.skillproof_assessments for all using (
  user_id = auth.uid() or public.is_admin(auth.uid())
) with check (user_id = auth.uid());

create policy "mentor_feedback_select" on public.mentor_feedback for select using (
  mentor_id = auth.uid() or public.is_project_member(project_id, auth.uid())
);
create policy "mentor_feedback_insert" on public.mentor_feedback for insert with check (
  mentor_id = auth.uid()
);

create policy "investor_interests_select" on public.investor_interests for select using (
  investor_id = auth.uid() or public.is_project_owner(project_id, auth.uid())
);
create policy "investor_interests_modify" on public.investor_interests for all using (
  investor_id = auth.uid()
) with check (investor_id = auth.uid());

create policy "abuse_reports_insert" on public.abuse_reports for insert with check (reporter_id = auth.uid());
create policy "abuse_reports_select" on public.abuse_reports for select using (
  reporter_id = auth.uid() or public.is_admin(auth.uid())
);
create policy "abuse_reports_update" on public.abuse_reports for update using (public.is_admin(auth.uid()));

create policy "audit_logs_select" on public.audit_logs for select using (
  actor_id = auth.uid() or public.is_admin(auth.uid())
);
create policy "audit_logs_insert" on public.audit_logs for insert with check (auth.uid() is not null);

create policy "ai_usage_select" on public.ai_usage_logs for select using (
  user_id = auth.uid() or public.is_admin(auth.uid())
);
create policy "ai_usage_insert" on public.ai_usage_logs for insert with check (user_id = auth.uid());

-- ============================================================
-- 5. SUPABASE STORAGE BUCKET FOR PROJECT FILES
-- ============================================================
insert into storage.buckets (id, name, public)
values ('launchloop-files', 'launchloop-files', false)
on conflict (id) do nothing;

create policy "storage_project_files_select" on storage.objects for select using (
  bucket_id = 'launchloop-files' and auth.uid() is not null
);
create policy "storage_project_files_insert" on storage.objects for insert with check (
  bucket_id = 'launchloop-files' and auth.uid() is not null
);
create policy "storage_project_files_delete" on storage.objects for delete using (
  bucket_id = 'launchloop-files' and owner = auth.uid()
);
