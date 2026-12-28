-- Row Level Security helpers, policies, public share RPC, and Storage bucket

create or replace function public.is_workspace_member(ws_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = ws_id
      and wm.user_id = auth.uid()
  );
$$;

create or replace function public.is_workspace_admin(ws_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.workspace_members wm
    where wm.workspace_id = ws_id
      and wm.user_id = auth.uid()
      and wm.role in ('owner', 'admin')
  );
$$;

create or replace function public.can_read_page(p_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.pages p
    where p.id = p_id
      and (
        (p.visibility = 'workspace' and public.is_workspace_member(p.workspace_id))
        or (p.visibility = 'private' and p.created_by = auth.uid())
      )
  );
$$;

create or replace function public.can_edit_page(p_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.can_read_page(p_id);
$$;

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.pages enable row level security;
alter table public.page_favorites enable row level security;
alter table public.databases enable row level security;
alter table public.database_properties enable row level security;
alter table public.database_views enable row level security;
alter table public.database_property_values enable row level security;
alter table public.database_relations enable row level security;
alter table public.comments enable row level security;

-- Profiles policies
create policy "Profiles readable by authenticated users"
  on public.profiles for select to authenticated using (true);

create policy "Users can update own profile"
  on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Workspaces policies
create policy "Workspace members or creator can view workspaces"
  on public.workspaces for select to authenticated
  using (public.is_workspace_member(id) or created_by = auth.uid());

create policy "Authenticated users can create workspaces"
  on public.workspaces for insert to authenticated
  with check (created_by = auth.uid());

create policy "Workspace admins can update workspaces"
  on public.workspaces for update to authenticated
  using (public.is_workspace_admin(id));

create policy "Workspace creator can delete workspaces"
  on public.workspaces for delete to authenticated
  using (created_by = auth.uid());

-- Workspace members policies
create policy "Members can view workspace membership"
  on public.workspace_members for select to authenticated
  using (public.is_workspace_member(workspace_id));

create policy "Admins or workspace creator can add members"
  on public.workspace_members for insert to authenticated
  with check (
    public.is_workspace_admin(workspace_id)
    or (
      user_id = auth.uid()
      and exists (select 1 from public.workspaces w where w.id = workspace_id and w.created_by = auth.uid())
    )
  );

create policy "Admins can update member roles"
  on public.workspace_members for update to authenticated
  using (public.is_workspace_admin(workspace_id));

create policy "Admins can remove members"
  on public.workspace_members for delete to authenticated
  using (public.is_workspace_admin(workspace_id) or user_id = auth.uid());

-- Pages policies
create policy "Users can read accessible pages"
  on public.pages for select to authenticated
  using (
    (visibility = 'workspace' and public.is_workspace_member(workspace_id))
    or (visibility = 'private' and created_by = auth.uid())
  );

create policy "Workspace members can create pages"
  on public.pages for insert to authenticated
  with check (
    created_by = auth.uid()
    and public.is_workspace_member(workspace_id)
  );

create policy "Authorized users can update pages"
  on public.pages for update to authenticated
  using (public.can_edit_page(id))
  with check (public.can_edit_page(id));

create policy "Authorized users can delete pages"
  on public.pages for delete to authenticated
  using (public.can_edit_page(id));

-- Favorites policies
create policy "Users manage own favorites"
  on public.page_favorites for all to authenticated
  using (user_id = auth.uid() and public.can_read_page(page_id))
  with check (user_id = auth.uid() and public.can_read_page(page_id));

-- Databases & children policies
create policy "Members can view databases"
  on public.databases for select to authenticated
  using (public.is_workspace_member(workspace_id));

create policy "Members can manage databases"
  on public.databases for all to authenticated
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "Members can manage database properties"
  on public.database_properties for all to authenticated
  using (exists (select 1 from public.databases d where d.id = database_id and public.is_workspace_member(d.workspace_id)))
  with check (exists (select 1 from public.databases d where d.id = database_id and public.is_workspace_member(d.workspace_id)));

create policy "Members can manage database views"
  on public.database_views for all to authenticated
  using (exists (select 1 from public.databases d where d.id = database_id and public.is_workspace_member(d.workspace_id)))
  with check (exists (select 1 from public.databases d where d.id = database_id and public.is_workspace_member(d.workspace_id)));

create policy "Authorized users can manage property values"
  on public.database_property_values for all to authenticated
  using (public.can_edit_page(page_id))
  with check (public.can_edit_page(page_id));

create policy "Authorized users can manage relations"
  on public.database_relations for all to authenticated
  using (public.can_edit_page(source_page_id))
  with check (public.can_edit_page(source_page_id));

-- Comments policies
create policy "Users can read comments on accessible pages"
  on public.comments for select to authenticated
  using (public.can_read_page(page_id));

create policy "Users can create comments on accessible pages"
  on public.comments for insert to authenticated
  with check (author_id = auth.uid() and public.can_read_page(page_id));

create policy "Users can update comments on accessible pages"
  on public.comments for update to authenticated
  using (public.can_read_page(page_id));

-- Public read-only share RPC (accessible by anon & authenticated)
create or replace function public.get_shared_page(token text)
returns table (
  id uuid,
  title text,
  icon text,
  cover_url text,
  yjs_state bytea,
  search_text text,
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.title, p.icon, p.cover_url, p.yjs_state, p.search_text, p.updated_at
  from public.pages p
  where p.share_token = token
    and p.share_token is not null
    and p.is_trashed = false
  limit 1;
$$;

grant execute on function public.get_shared_page(text) to anon, authenticated;

-- Storage bucket for page covers and block media
insert into storage.buckets (id, name, public)
values ('workspace-media', 'workspace-media', false)
on conflict (id) do nothing;

create policy "Workspace members can upload media"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'workspace-media'
    and public.is_workspace_member((storage.foldername(name))[1]::uuid)
  );

create policy "Workspace members can read media"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'workspace-media'
    and public.is_workspace_member((storage.foldername(name))[1]::uuid)
  );

create policy "Workspace members can delete media"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'workspace-media'
    and public.is_workspace_member((storage.foldername(name))[1]::uuid)
  );
