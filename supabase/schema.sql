-- TerminScan: persistence + RLS (run in Supabase SQL Editor)
-- Requires: Auth (auth.users) enabled

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  agent_id text not null default 'browser-local',
  target_ip text not null,
  share_enabled boolean not null default false,
  shared_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.findings (
  id uuid primary key default gen_random_uuid(),
  scan_id uuid not null references public.scans (id) on delete cascade,
  port integer not null,
  service text,
  version text,
  severity text not null check (severity in ('Critical', 'High', 'Medium', 'Low')),
  cve_id text,
  description text,
  cvss_score numeric
);

create index if not exists findings_scan_id_idx on public.findings (scan_id);

create table if not exists public.cve_cache (
  query_key text primary key,
  cpe_name text,
  cve_id text,
  description text,
  cvss_score numeric,
  severity text not null default 'Low' check (severity in ('Critical', 'High', 'Medium', 'Low')),
  cached_at timestamptz not null default now(),
  payload jsonb
);

create table if not exists public.agent_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null default 'Default agent',
  agent_id text not null,
  key_hash text not null unique,
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists agent_keys_user_id_created_at_idx
  on public.agent_keys (user_id, created_at desc);
create unique index if not exists agent_keys_user_agent_id_idx
  on public.agent_keys (user_id, agent_id);

alter table public.findings drop constraint if exists findings_severity_check;
alter table public.findings
  add constraint findings_severity_check
  check (severity in ('Critical', 'High', 'Medium', 'Low'));

alter table public.cve_cache add column if not exists query_key text;
alter table public.cve_cache add column if not exists cpe_name text;
alter table public.cve_cache add column if not exists cve_id text;
alter table public.cve_cache add column if not exists severity text;
alter table public.cve_cache add column if not exists cached_at timestamptz default now();
alter table public.cve_cache add column if not exists payload jsonb;

alter table public.findings add column if not exists description text;
alter table public.findings add column if not exists cvss_score numeric;
alter table public.scans add column if not exists agent_id text default 'browser-local';
alter table public.scans add column if not exists share_enabled boolean default false;
alter table public.scans add column if not exists shared_at timestamptz;

update public.scans
set agent_id = coalesce(nullif(agent_id, ''), 'browser-local')
where agent_id is null or agent_id = '';

create index if not exists scans_user_id_created_at_idx
  on public.scans (user_id, created_at desc);
create index if not exists scans_user_id_agent_id_idx
  on public.scans (user_id, agent_id, created_at desc);
create index if not exists scans_share_enabled_idx
  on public.scans (share_enabled, created_at desc);

update public.cve_cache
set query_key = coalesce(query_key, cve_id, gen_random_uuid()::text)
where query_key is null;

alter table public.cve_cache drop constraint if exists cve_cache_pkey;
alter table public.cve_cache add constraint cve_cache_pkey primary key (query_key);

create unique index if not exists cve_cache_query_key_idx on public.cve_cache (query_key);
create index if not exists cve_cache_cve_id_idx on public.cve_cache (cve_id);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.scans enable row level security;
alter table public.findings enable row level security;
alter table public.cve_cache enable row level security;
alter table public.agent_keys enable row level security;

alter table public.scans replica identity full;
alter table public.findings replica identity full;

do $$
begin
  begin
    alter publication supabase_realtime add table public.scans;
  exception
    when duplicate_object then null;
  end;

  begin
    alter publication supabase_realtime add table public.findings;
  exception
    when duplicate_object then null;
  end;
end
$$;

-- scans: per-user ownership
drop policy if exists "scans_select_own" on public.scans;
create policy "scans_select_own"
  on public.scans for select
  using (auth.uid() = user_id);

drop policy if exists "scans_insert_own" on public.scans;
create policy "scans_insert_own"
  on public.scans for insert
  with check (auth.uid() = user_id);

drop policy if exists "scans_update_own" on public.scans;
create policy "scans_update_own"
  on public.scans for update
  using (auth.uid() = user_id);

drop policy if exists "scans_delete_own" on public.scans;
create policy "scans_delete_own"
  on public.scans for delete
  using (auth.uid() = user_id);

-- findings: only if parent scan belongs to user
drop policy if exists "findings_select_via_scan" on public.findings;
create policy "findings_select_via_scan"
  on public.findings for select
  using (
    exists (
      select 1
      from public.scans s
      where s.id = findings.scan_id
        and s.user_id = auth.uid()
    )
  );

drop policy if exists "findings_insert_via_scan" on public.findings;
create policy "findings_insert_via_scan"
  on public.findings for insert
  with check (
    exists (
      select 1
      from public.scans s
      where s.id = scan_id
        and s.user_id = auth.uid()
    )
  );

drop policy if exists "findings_update_via_scan" on public.findings;
create policy "findings_update_via_scan"
  on public.findings for update
  using (
    exists (
      select 1
      from public.scans s
      where s.id = findings.scan_id
        and s.user_id = auth.uid()
    )
  );

drop policy if exists "findings_delete_via_scan" on public.findings;
create policy "findings_delete_via_scan"
  on public.findings for delete
  using (
    exists (
      select 1
      from public.scans s
      where s.id = findings.scan_id
        and s.user_id = auth.uid()
    )
  );

-- cve_cache: shared read for signed-in users; upsert for scanner to populate
drop policy if exists "cve_cache_select_authenticated" on public.cve_cache;
create policy "cve_cache_select_authenticated"
  on public.cve_cache for select
  to authenticated
  using (true);

drop policy if exists "cve_cache_insert_authenticated" on public.cve_cache;
create policy "cve_cache_insert_authenticated"
  on public.cve_cache for insert
  to authenticated
  with check (true);

drop policy if exists "cve_cache_update_authenticated" on public.cve_cache;
create policy "cve_cache_update_authenticated"
  on public.cve_cache for update
  to authenticated
  using (true);

-- agent_keys: each user manages only their own remote-agent credentials
drop policy if exists "agent_keys_select_own" on public.agent_keys;
create policy "agent_keys_select_own"
  on public.agent_keys for select
  using (auth.uid() = user_id);

drop policy if exists "agent_keys_insert_own" on public.agent_keys;
create policy "agent_keys_insert_own"
  on public.agent_keys for insert
  with check (auth.uid() = user_id);

drop policy if exists "agent_keys_update_own" on public.agent_keys;
create policy "agent_keys_update_own"
  on public.agent_keys for update
  using (auth.uid() = user_id);

drop policy if exists "agent_keys_delete_own" on public.agent_keys;
create policy "agent_keys_delete_own"
  on public.agent_keys for delete
  using (auth.uid() = user_id);
