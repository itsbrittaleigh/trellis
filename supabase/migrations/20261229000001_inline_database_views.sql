alter table public.database_views
  add column if not exists block_instance_id uuid;

create index if not exists database_views_database_instance_idx
  on public.database_views (database_id, block_instance_id);
