-- ============================================================
-- LaunchLoop Migration 003: Capital & Business Formation Upgrade
-- Extends existing profiles, projects, startup_workspaces with
-- Business Formation AI, Mandatory Compliance, and LaunchLoop Capital.
-- ============================================================

-- 1. BUSINESS FORMATIONS
create table if not exists public.business_formations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  workspace_id uuid references public.startup_workspaces(id) on delete set null,
  business_name text not null,
  business_activity text not null,
  location_state text,
  location_country text not null default 'India',
  founders_count integer not null default 1 check (founders_count >= 1),
  initial_capital_inr numeric(14,2) not null default 0 check (initial_capital_inr >= 0),
  recommended_structure text
    check (recommended_structure in ('sole_proprietorship','partnership','llp','opc','private_limited','public_limited','section_8')),
  selected_structure text
    check (selected_structure in ('sole_proprietorship','partnership','llp','opc','private_limited','public_limited','section_8')),
  registration_status text not null default 'draft'
    check (registration_status in ('draft','in_progress','portal_submitted','registered','post_reg_compliance')),
  applicable_registrations jsonb not null default '[]'::jsonb,
  missing_information jsonb not null default '[]'::jsonb,
  post_reg_compliance jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_formations_owner on public.business_formations(owner_id);
create trigger trg_formations_updated_at
  before update on public.business_formations
  for each row execute function public.set_updated_at();

create table if not exists public.formation_documents (
  id uuid primary key default gen_random_uuid(),
  formation_id uuid not null references public.business_formations(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  doc_type text not null
    check (doc_type in ('pan','tan','gst','aadhaar','moa_aoa','coi','financials','investment_agreement','board_resolution','other')),
  title text not null,
  status text not null default 'missing'
    check (status in ('missing','drafted','uploaded','verified','rejected')),
  storage_path text,
  file_name text,
  reviewer_notes text,
  verified_by uuid references public.profiles(id) on delete set null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_formation_docs_formation on public.formation_documents(formation_id);
create trigger trg_formation_docs_updated_at
  before update on public.formation_documents
  for each row execute function public.set_updated_at();

create table if not exists public.formation_messages (
  id uuid primary key default gen_random_uuid(),
  formation_id uuid not null references public.business_formations(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  structured_payload jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_formation_msgs_formation on public.formation_messages(formation_id, created_at);

-- 2. LAUNCHLOOP CAPITAL & MANDATORY COMPLIANCE
create table if not exists public.capital_investor_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  investor_tier text not null default 'mid_tier_community'
    check (investor_tier in ('high_tier','mid_tier_community')),
  ticket_min_inr numeric(14,2) not null default 500 check (ticket_min_inr >= 0),
  ticket_max_inr numeric(14,2) not null default 50000 check (ticket_max_inr >= 0),
  preferred_models text[] not null default array['equity','profit_sharing']::text[],
  preferred_sectors text[] not null default '{}',
  kyc_declared boolean not null default false,
  accreditation_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_capital_investor_updated_at
  before update on public.capital_investor_profiles
  for each row execute function public.set_updated_at();

create table if not exists public.capital_listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  formation_id uuid references public.business_formations(id) on delete set null,
  business_name text not null,
  summary text not null,
  industry text not null default 'Technology',
  investor_category text not null default 'both'
    check (investor_category in ('high_tier','community','both')),
  investment_model text not null default 'equity'
    check (investment_model in ('equity','profit_sharing','both')),
  target_amount_inr numeric(14,2) not null default 0 check (target_amount_inr >= 0),
  min_contribution_inr numeric(14,2) not null default 500 check (min_contribution_inr >= 100),
  equity_offered_pct numeric(5,2),
  profit_share_pct numeric(5,2),
  profit_share_definition text,
  compliance_status text not null default 'pre_launch'
    check (compliance_status in ('pre_launch','draft','submitted','document_review','professional_review','regulatory_clearance','approved','capital_ready')),
  is_capital_active boolean not null default false,
  transactions_enabled boolean not null default false,
  regulatory_requirements jsonb not null default '[]'::jsonb,
  compliance_checklist jsonb not null default '{}'::jsonb,
  reviewer_notes text,
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- MANDATORY COMPLIANCE GUARD: No compliance clearance = no investment activation
  constraint chk_capital_requires_clearance check (
    is_capital_active = false or compliance_status = 'capital_ready'
  ),
  -- Keep actual regulated transactions disabled until legal framework is established
  constraint chk_transactions_disabled check (transactions_enabled = false)
);

create index if not exists idx_capital_listings_owner on public.capital_listings(owner_id);
create index if not exists idx_capital_listings_status on public.capital_listings(compliance_status, is_capital_active);
create trigger trg_capital_listings_updated_at
  before update on public.capital_listings
  for each row execute function public.set_updated_at();

create table if not exists public.capital_commitments (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.capital_listings(id) on delete cascade,
  investor_id uuid not null references public.profiles(id) on delete cascade,
  investor_tier text not null check (investor_tier in ('high_tier','mid_tier_community')),
  investment_model text not null check (investment_model in ('equity','profit_sharing')),
  amount_inr numeric(14,2) not null check (amount_inr > 0),
  proposed_terms text,
  commitment_stage text not null default 'interest'
    check (commitment_stage in ('interest','negotiating','term_sheet_proposed','legally_completed','withdrawn')),
  is_legally_completed boolean not null default false,
  agreement_ref text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_capital_commitments_listing on public.capital_commitments(listing_id);
create index if not exists idx_capital_commitments_investor on public.capital_commitments(investor_id);
create trigger trg_capital_commitments_updated_at
  before update on public.capital_commitments
  for each row execute function public.set_updated_at();

create table if not exists public.capital_ownership_records (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.capital_listings(id) on delete cascade,
  investor_id uuid not null references public.profiles(id) on delete cascade,
  commitment_id uuid references public.capital_commitments(id) on delete set null,
  record_type text not null check (record_type in ('equity','profit_sharing')),
  ownership_pct numeric(6,3),
  profit_share_pct numeric(6,3),
  principal_inr numeric(14,2) not null check (principal_inr > 0),
  legal_document_ref text,
  status text not null default 'proposed'
    check (status in ('proposed','legally_executed','transferred','exited')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_ownership_investor on public.capital_ownership_records(investor_id);
create trigger trg_ownership_updated_at
  before update on public.capital_ownership_records
  for each row execute function public.set_updated_at();

create table if not exists public.capital_transfer_requests (
  id uuid primary key default gen_random_uuid(),
  ownership_record_id uuid not null references public.capital_ownership_records(id) on delete cascade,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  buyer_id uuid references public.profiles(id) on delete set null,
  transfer_pct numeric(6,3) not null check (transfer_pct > 0),
  asking_amount_inr numeric(14,2) not null check (asking_amount_inr > 0),
  reason text,
  status text not null default 'requested'
    check (status in ('requested','founder_review','compliance_review','approved','rejected','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_transfer_requests_updated_at
  before update on public.capital_transfer_requests
  for each row execute function public.set_updated_at();

-- ============================================================
-- 3. ROW LEVEL SECURITY
-- ============================================================
alter table public.business_formations enable row level security;
alter table public.formation_documents enable row level security;
alter table public.formation_messages enable row level security;
alter table public.capital_investor_profiles enable row level security;
alter table public.capital_listings enable row level security;
alter table public.capital_commitments enable row level security;
alter table public.capital_ownership_records enable row level security;
alter table public.capital_transfer_requests enable row level security;

create policy "formations_select" on public.business_formations for select using (
  owner_id = auth.uid() or public.is_admin(auth.uid())
);
create policy "formations_modify" on public.business_formations for all using (
  owner_id = auth.uid() or public.is_admin(auth.uid())
) with check (owner_id = auth.uid());

create policy "formation_docs_select" on public.formation_documents for select using (
  owner_id = auth.uid() or public.is_admin(auth.uid())
);
create policy "formation_docs_modify" on public.formation_documents for all using (
  owner_id = auth.uid() or public.is_admin(auth.uid())
) with check (owner_id = auth.uid());

create policy "formation_msgs_all" on public.formation_messages for all using (
  exists (
    select 1 from public.business_formations f
    where f.id = formation_id and (f.owner_id = auth.uid() or public.is_admin(auth.uid()))
  )
) with check (
  exists (
    select 1 from public.business_formations f
    where f.id = formation_id and f.owner_id = auth.uid()
  )
);

create policy "investor_profiles_all" on public.capital_investor_profiles for all using (
  user_id = auth.uid() or public.is_admin(auth.uid())
) with check (user_id = auth.uid());

create policy "capital_listings_select" on public.capital_listings for select using (
  owner_id = auth.uid()
  or public.is_admin(auth.uid())
  or (is_capital_active = true and compliance_status = 'capital_ready' and auth.uid() is not null)
);
create policy "capital_listings_insert" on public.capital_listings for insert with check (
  owner_id = auth.uid()
);
create policy "capital_listings_update" on public.capital_listings for update using (
  owner_id = auth.uid() or public.is_admin(auth.uid())
);

create policy "capital_commitments_select" on public.capital_commitments for select using (
  investor_id = auth.uid()
  or public.is_admin(auth.uid())
  or exists (select 1 from public.capital_listings l where l.id = listing_id and l.owner_id = auth.uid())
);
create policy "capital_commitments_insert" on public.capital_commitments for insert with check (
  investor_id = auth.uid()
  and exists (
    select 1 from public.capital_listings l
    where l.id = listing_id and l.is_capital_active = true and l.compliance_status = 'capital_ready'
  )
);
create policy "capital_commitments_update" on public.capital_commitments for update using (
  investor_id = auth.uid()
  or public.is_admin(auth.uid())
  or exists (select 1 from public.capital_listings l where l.id = listing_id and l.owner_id = auth.uid())
);

create policy "ownership_select" on public.capital_ownership_records for select using (
  investor_id = auth.uid()
  or public.is_admin(auth.uid())
  or exists (select 1 from public.capital_listings l where l.id = listing_id and l.owner_id = auth.uid())
);
create policy "ownership_modify" on public.capital_ownership_records for all using (
  public.is_admin(auth.uid())
  or exists (select 1 from public.capital_listings l where l.id = listing_id and l.owner_id = auth.uid())
) with check (
  public.is_admin(auth.uid())
  or exists (select 1 from public.capital_listings l where l.id = listing_id and l.owner_id = auth.uid())
);

create policy "transfers_select" on public.capital_transfer_requests for select using (
  seller_id = auth.uid()
  or buyer_id = auth.uid()
  or public.is_admin(auth.uid())
  or exists (
    select 1 from public.capital_ownership_records r
    join public.capital_listings l on l.id = r.listing_id
    where r.id = ownership_record_id and l.owner_id = auth.uid()
  )
);
create policy "transfers_insert" on public.capital_transfer_requests for insert with check (
  seller_id = auth.uid()
);
create policy "transfers_update" on public.capital_transfer_requests for update using (
  seller_id = auth.uid()
  or public.is_admin(auth.uid())
  or exists (
    select 1 from public.capital_ownership_records r
    join public.capital_listings l on l.id = r.listing_id
    where r.id = ownership_record_id and l.owner_id = auth.uid()
  )
);
