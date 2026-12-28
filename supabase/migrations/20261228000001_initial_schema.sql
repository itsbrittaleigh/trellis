-- Initial schema for Notion Clone collaborative workspace (no AI features)

create extension if not exists pgcrypto;

-- Profiles (auto-provisioned from auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  avatar_url text,
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1), 'User'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Workspaces & Memberships
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  icon text,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

-- Pages (both standalone pages and database row pages)
create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  parent_id uuid references public.pages(id) on delete set null,
  database_id uuid,
  title text not null default 'Untitled',
  icon text,
  cover_url text,
  visibility text not null default 'workspace' check (visibility in ('private', 'workspace')),
  share_token text unique,
  is_trashed boolean not null default false,
  trashed_at timestamptz,
  position double precision not null default 0,
  yjs_state bytea,
  search_text text not null default '',
  search_vector tsvector generated always as (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(search_text, ''))
  ) stored,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists pages_workspace_parent_idx on public.pages (workspace_id, parent_id);
create index if not exists pages_database_id_idx on public.pages (database_id);
create index if not exists pages_share_token_idx on public.pages (share_token) where share_token is not null;
create index if not exists pages_search_vector_idx on public.pages using gin (search_vector);

create table if not exists public.page_favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  page_id uuid not null references public.pages(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, page_id)
);

-- Databases, Properties, Views, Values & Relations
create table if not exists public.databases (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null unique references public.pages(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.pages
  add constraint pages_database_id_fkey
  foreign key (database_id) references public.databases(id) on delete cascade;

create table if not exists public.database_properties (
  id uuid primary key default gen_random_uuid(),
  database_id uuid not null references public.databases(id) on delete cascade,
  name text not null,
  type text not null check (type in (
    'title', 'text', 'number', 'select', 'multi_select',
    'checkbox', 'date', 'person', 'relation', 'rollup'
  )),
  config jsonb not null default '{}'::jsonb,
  position double precision not null default 0
);

create table if not exists public.database_views (
  id uuid primary key default gen_random_uuid(),
  database_id uuid not null references public.databases(id) on delete cascade,
  name text not null,
  type text not null check (type in ('table', 'board', 'list', 'calendar', 'gallery')),
  config jsonb not null default '{}'::jsonb,
  position double precision not null default 0
);

create table if not exists public.database_property_values (
  page_id uuid not null references public.pages(id) on delete cascade,
  property_id uuid not null references public.database_properties(id) on delete cascade,
  value jsonb,
  primary key (page_id, property_id)
);

create table if not exists public.database_relations (
  source_page_id uuid not null references public.pages(id) on delete cascade,
  source_property_id uuid not null references public.database_properties(id) on delete cascade,
  target_page_id uuid not null references public.pages(id) on delete cascade,
  primary key (source_page_id, source_property_id, target_page_id)
);

create index if not exists database_relations_target_idx on public.database_relations (target_page_id);

-- Comments
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  block_id text,
  parent_comment_id uuid references public.comments(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists comments_page_id_idx on public.comments (page_id, created_at);

-- Updated_at trigger for pages
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists pages_touch_updated_at on public.pages;
create trigger pages_touch_updated_at
  before update on public.pages
  for each row execute function public.touch_updated_at();

-- Enable Supabase Realtime on collaborative tables
alter publication supabase_realtime add table public.pages;
alter publication supabase_realtime add table public.comments;
alter publication supabase_realtime add table public.database_properties;
alter publication supabase_realtime add table public.database_views;
alter publication supabase_realtime add table public.database_property_values;
alter publication supabase_realtime add table public.database_relations;
