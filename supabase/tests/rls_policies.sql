-- SQL policy verification script for private/shared/public isolation
-- Run against a local Supabase Postgres instance after applying migrations.

begin;

-- Create two test users in auth.users
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.com'),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.com')
on conflict (id) do nothing;

-- Create workspace owned by Alice, with Bob as Member
insert into public.workspaces (id, name, created_by)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Test WS', '11111111-1111-1111-1111-111111111111');

insert into public.workspace_members (workspace_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'member');

-- Create one private page (Alice), one workspace page, and one publicly shared page
insert into public.pages (id, workspace_id, title, visibility, share_token, created_by) values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alice Private', 'private', null, '11111111-1111-1111-1111-111111111111'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Team Shared', 'workspace', null, '11111111-1111-1111-1111-111111111111'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb3', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Public Doc', 'workspace', 'tok-public-123', '11111111-1111-1111-1111-111111111111');

-- Verify Bob cannot read Alice Private, but can read Team Shared
set local role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);

do $$
declare
  priv_count int;
  shared_count int;
begin
  select count(*) into priv_count from public.pages where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1';
  select count(*) into shared_count from public.pages where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2';
  if priv_count <> 0 then
    raise exception 'RLS violation: Bob could read Alice private page';
  end if;
  if shared_count <> 1 then
    raise exception 'RLS failure: Bob could not read workspace shared page';
  end if;
end $$;

-- Verify anon can fetch Public Doc via get_shared_page('tok-public-123')
set local role anon;
do $$
declare
  pub_count int;
begin
  select count(*) into pub_count from public.get_shared_page('tok-public-123');
  if pub_count <> 1 then
    raise exception 'Public share RPC failed';
  end if;
end $$;

rollback;
