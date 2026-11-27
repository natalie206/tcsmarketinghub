-- Marketing Hub: initial schema.
--
-- Every tenant-owned row carries workspace_id, and Row Level Security only lets members of that
-- workspace read or write it. Mirrors src/lib/types.ts. Apply with `supabase db push`
-- (or paste into the Supabase SQL editor) once the project is connected.

create extension if not exists "pgcrypto";

-- ---------- Identity ----------

create type public.member_role as enum ('studio', 'owner', 'editor');

create table public.workspaces (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  subdomain     text not null unique check (subdomain ~ '^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$'),
  origin        text not null check (origin in ('custom', 'template', 'blank')),
  template_id   text,
  brand         jsonb not null,             -- BrandKit (fonts reference Storage URLs, not data URLs)
  live_release_id uuid,
  created_at    timestamptz not null default now()
);

create table public.workspace_members (
  workspace_id  uuid not null references public.workspaces(id) on delete cascade,
  user_id       uuid not null references auth.users(id) on delete cascade,
  role          public.member_role not null,
  created_at    timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

-- Exactly one owner per workspace.
create unique index one_owner_per_workspace on public.workspace_members (workspace_id) where role = 'owner';

create or replace function public.has_role(ws uuid, roles public.member_role[])
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = ws and m.user_id = auth.uid() and m.role = any(roles)
  );
$$;

create or replace function public.is_member(ws uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role(ws, array['studio','owner','editor']::public.member_role[]);
$$;

-- ---------- Website ----------

create table public.pages (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces(id) on delete cascade,
  title         text not null,
  slug          text not null,              -- '' = home
  draft         jsonb not null,             -- Puck Data, validated against the component registry server-side
  updated_at    timestamptz not null default now(),
  updated_by    uuid references auth.users(id),
  unique (workspace_id, slug)
);

-- Immutable snapshots. Publishing inserts one; rollback re-points workspaces.live_release_id.
create table public.site_releases (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces(id) on delete cascade,
  note          text not null default '',
  brand         jsonb not null,
  pages         jsonb not null,             -- [{slug, title, data}]
  created_at    timestamptz not null default now(),
  created_by    uuid references auth.users(id)
);

alter table public.workspaces
  add constraint workspaces_live_release_fk foreign key (live_release_id) references public.site_releases(id) on delete set null;

create table public.domains (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces(id) on delete cascade,
  hostname      text not null unique,       -- unique across ALL tenants: prevents two sites claiming one domain
  status        text not null default 'pending'
                check (status in ('pending','verifying','ssl_provisioning','active','misconfigured','verification_failed','disconnected')),
  is_primary    boolean not null default false,
  created_at    timestamptz not null default now()
);

-- ---------- Content Studio ----------

create table public.destinations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null, country text not null default '', region text not null default '',
  summary text not null default '', best_time text not null default '', image_url text not null default '',
  featured boolean not null default false, updated_at timestamptz not null default now()
);

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null, excerpt text not null default '', body text not null default '',
  category text not null default '', destination_id uuid references public.destinations(id) on delete set null,
  image_url text not null default '', status text not null default 'draft' check (status in ('idea','draft','ready','published')),
  disclosure text not null default '', publish_date timestamptz, updated_at timestamptz not null default now()
);

create table public.affiliate_links (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null, merchant text not null default '', url text not null check (url ~ '^https?://'),
  image_url text not null default '', category text not null default '', blurb text not null default '',
  destination_id uuid references public.destinations(id) on delete set null
);

create table public.social_posts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  channel text not null check (channel in ('instagram','tiktok','pinterest','youtube','newsletter')),
  caption text not null default '', post_date date,
  status text not null default 'idea' check (status in ('idea','draft','ready','published')),
  linked_article_id uuid references public.articles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  storage_path text not null,               -- {workspace_id}/... in the "media" bucket
  kind text not null check (kind in ('image','font','logo')),
  alt text not null default '', bytes integer not null, created_at timestamptz not null default now()
);

-- ---------- AI & governance ----------

create table public.ai_change_requests (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid references auth.users(id),
  task text not null, instruction text not null default '',
  proposed jsonb, status text not null default 'proposed' check (status in ('proposed','applied','rejected')),
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  workspace_id uuid references public.workspaces(id) on delete set null,
  user_id uuid references auth.users(id),
  action text not null, detail jsonb, created_at timestamptz not null default now()
);

-- ---------- Row Level Security ----------

alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.pages enable row level security;
alter table public.site_releases enable row level security;
alter table public.domains enable row level security;
alter table public.destinations enable row level security;
alter table public.articles enable row level security;
alter table public.affiliate_links enable row level security;
alter table public.social_posts enable row level security;
alter table public.media_assets enable row level security;
alter table public.ai_change_requests enable row level security;
alter table public.audit_logs enable row level security;

-- Workspaces: members read; studio/owner update. Creation goes through a server function
-- that also inserts the first membership row.
create policy ws_read on public.workspaces for select using (public.is_member(id));
create policy ws_update on public.workspaces for update using (public.has_role(id, array['studio','owner']::public.member_role[]));

create policy members_read on public.workspace_members for select using (public.is_member(workspace_id));
create policy members_manage on public.workspace_members for all
  using (public.has_role(workspace_id, array['studio','owner']::public.member_role[]))
  with check (public.has_role(workspace_id, array['studio','owner']::public.member_role[]));

-- Pages: every member can edit drafts; only studio/owner create or delete pages.
create policy pages_read on public.pages for select using (public.is_member(workspace_id));
create policy pages_update on public.pages for update using (public.is_member(workspace_id)) with check (public.is_member(workspace_id));
create policy pages_insert on public.pages for insert with check (public.has_role(workspace_id, array['studio','owner']::public.member_role[]));
create policy pages_delete on public.pages for delete using (public.has_role(workspace_id, array['studio','owner']::public.member_role[]));

-- Releases: members read; studio/owner publish. No update/delete policy = immutable.
create policy releases_read on public.site_releases for select using (public.is_member(workspace_id));
create policy releases_insert on public.site_releases for insert with check (public.has_role(workspace_id, array['studio','owner']::public.member_role[]));

create policy domains_read on public.domains for select using (public.is_member(workspace_id));
create policy domains_manage on public.domains for all
  using (public.has_role(workspace_id, array['studio','owner']::public.member_role[]))
  with check (public.has_role(workspace_id, array['studio','owner']::public.member_role[]));

-- Content: any member can manage content.
create policy dest_all on public.destinations for all using (public.is_member(workspace_id)) with check (public.is_member(workspace_id));
create policy art_all on public.articles for all using (public.is_member(workspace_id)) with check (public.is_member(workspace_id));
create policy aff_all on public.affiliate_links for all using (public.is_member(workspace_id)) with check (public.is_member(workspace_id));
create policy soc_all on public.social_posts for all using (public.is_member(workspace_id)) with check (public.is_member(workspace_id));
create policy media_all on public.media_assets for all using (public.is_member(workspace_id)) with check (public.is_member(workspace_id));

create policy ai_read on public.ai_change_requests for select using (public.is_member(workspace_id));
create policy ai_insert on public.ai_change_requests for insert with check (public.is_member(workspace_id) and user_id = auth.uid());
create policy audit_read on public.audit_logs for select using (public.has_role(workspace_id, array['studio','owner']::public.member_role[]));

-- The public renderer reads published releases with the service role on the server,
-- never with visitor credentials, so there is deliberately no public select policy here.
