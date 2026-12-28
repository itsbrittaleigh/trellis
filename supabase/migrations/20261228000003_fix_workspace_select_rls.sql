-- Allow workspace creator to select their newly inserted workspace during INSERT ... RETURNING
drop policy if exists "Workspace members can view workspaces" on public.workspaces;

create policy "Workspace members or creator can view workspaces"
  on public.workspaces for select to authenticated
  using (public.is_workspace_member(id) or created_by = auth.uid());

create policy "Workspace creator can delete workspaces"
  on public.workspaces for delete to authenticated
  using (created_by = auth.uid());
