-- Databasschema för Husbilskollen i Supabase (PostgreSQL).
-- Klistra in och kör denna fil en gång i Supabase -> SQL Editor.

-- 1. Publicerade kommunala husbilsregler (läses av appen och synkas offline)
create table if not exists public.municipality_rules (
  code text primary key,
  status text not null check (status in ('standard', 'restricted_zones', 'strict_ban')),
  summary_sv text not null,
  summary_en text not null,
  verdicts jsonb not null,
  ordinance_quote_sv text,
  ordinance_quote_en text,
  parking_overnight_sv text not null,
  parking_overnight_en text not null,
  camping_public_space_sv text not null,
  camping_public_space_en text not null,
  zones jsonb not null default '[]'::jsonb,
  source_url text not null,
  source_label_sv text not null,
  source_label_en text not null,
  source_content_hash text,
  last_verified date not null default current_date,
  last_checked_at timestamptz,
  updated_at timestamptz not null default now()
);

-- 2. Bevakningskö för upptäckta ändringar på kommunernas webbplatser/PDF:er
create table if not exists public.rule_drafts (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  source_url text not null,
  previous_hash text,
  new_hash text not null,
  proposed_rule jsonb,
  status text not null default 'pending' check (status in ('pending', 'approved', 'dismissed')),
  notes text,
  detected_at timestamptz not null default now()
);

-- 3. Användartips från "Rapportera ändring"-knappen i appen
create table if not exists public.change_reports (
  id uuid primary key default gen_random_uuid(),
  municipality_code text not null,
  municipality_name text not null,
  category text not null check (category in ('new_ban', 'lifted_ban', 'new_zone', 'wrong_info', 'other')),
  description text not null check (char_length(description) between 5 and 2000),
  source_url text,
  app_language text not null default 'sv' check (app_language in ('sv', 'en')),
  status text not null default 'new' check (status in ('new', 'reviewed', 'resolved')),
  created_at timestamptz not null default now()
);

-- Aktiverar Row Level Security (säkerhetsregler per tabell)
alter table public.municipality_rules enable row level security;
alter table public.rule_drafts enable row level security;
alter table public.change_reports enable row level security;

-- Appen (alla besökare) får läsa publicerade regler
drop policy if exists "Alla får läsa publicerade kommunregler" on public.municipality_rules;
create policy "Alla får läsa publicerade kommunregler"
  on public.municipality_rules
  for select
  to anon, authenticated
  using (true);

-- Appen får skicka in nya användartips men inte läsa eller ändra andras tips
drop policy if exists "Alla får skicka in ändringsrapporter" on public.change_reports;
create policy "Alla får skicka in ändringsrapporter"
  on public.change_reports
  for insert
  to anon, authenticated
  with check (true);

-- Obs: rule_drafts samt skrivning till municipality_rules kräver service_role-nyckeln
-- (används bara i våra server-/GitHub Actions-skript och i Supabase-panelen).
