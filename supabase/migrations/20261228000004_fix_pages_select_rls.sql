-- Inline pages SELECT policy so INSERT ... RETURNING * sees the newly inserted row
drop policy if exists "Users can read accessible pages" on public.pages;

create policy "Users can read accessible pages"
  on public.pages for select to authenticated
  using (
    (visibility = 'workspace' and public.is_workspace_member(workspace_id))
    or (visibility = 'private' and created_by = auth.uid())
  );
