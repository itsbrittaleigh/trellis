# Tasks

## 1. Project Scaffolding & Tooling

- [x] 1.1 Scaffold React + Vite + TypeScript + Tailwind CSS project with React Router, TanStack Query, Zustand, Supabase JS client, BlockNote, and Yjs dependencies; verify `npm run build` and `npm run dev` succeed.
- [x] 1.2 Configure Vitest + React Testing Library and environment variable template (`.env.example` for `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`); verify `npm test` runs cleanly.

## 2. Supabase Schema, RLS & Storage

- [x] 2.1 Create SQL migration for `profiles`, `workspaces`, `workspace_members`, `pages` (with `yjs_state`, `search_text`, `search_vector` GIN index, `share_token`, `visibility`, `is_trashed`), `page_favorites`, `databases`, `database_properties`, `database_views`, `database_property_values`, `database_relations`, and `comments`; verify migration applies cleanly on Supabase local/remote.
- [x] 2.2 Implement `SECURITY DEFINER` RLS helper functions (`is_workspace_member`, `can_read_page`, `can_edit_page`), table RLS policies, `get_shared_page(token)` RPC, and `workspace-media` Storage bucket policies; verify private/shared/public isolation with SQL policy tests.
- [x] 2.3 Generate TypeScript database types from the Supabase schema and document local Supabase setup in `README.md`; verify `tsc --noEmit` passes.

## 3. Authentication & User Profiles

- [x] 3.1 Implement Supabase Auth client wrapper, auth context/session listener, and protected route wrapper preserving post-login redirect URLs; verify unit tests cover unauthenticated redirect and session persistence.
- [x] 3.2 Build Sign In / Sign Up UI supporting Email/Password and Google/GitHub OAuth buttons plus error handling; verify auth flow and profile auto-provisioning work end-to-end.
- [x] 3.3 Build user profile settings modal for updating `display_name` and `avatar_url`; verify updated profile reflects in member lists and tests pass.

## 4. Workspaces, Permissions & Public Sharing

- [x] 4.1 Implement workspace creation, workspace switcher, and member management (`Owner`, `Admin`, `Member` invite/role update); verify role-gated actions with unit/integration tests.
- [x] 4.2 Build page Share modal for toggling `private` vs. `workspace` visibility and generating/revoking public read-only `share_token` links; verify `/share/:token` renders read-only view and revoking blocks access.

## 5. Responsive Shell, Page Hierarchy & Quick Search

- [x] 5.1 Build responsive workspace shell with collapsible desktop sidebar and mobile drawer toggle; verify layout responsiveness across desktop and mobile viewports.
- [x] 5.2 Implement nested page tree (`parent_id`, expand/collapse, create subpage, move/reorder), Favorites section, and Trash/Restore/Permanent Delete views; verify tree operations persist and unit tests cover hierarchy state.
- [x] 5.3 Implement `Cmd/Ctrl + K` Quick Search modal querying Postgres full-text search across accessible pages; verify title and body-text matches navigate to the target page.

## 6. BlockNote Editor, Media & Yjs Live Collaboration

- [x] 6.1 Build `SupabaseYjsProvider` syncing `Y.Doc` updates and Awareness (cursors/presence) over Supabase Realtime Broadcast + Presence, with initial Postgres `yjs_state` hydration and state-vector sync; verify two-tab sync and presence unit/integration tests pass.
- [x] 6.2 Integrate BlockNote editor with slash commands, page header (editable title, emoji icon, cover image), and Supabase Storage media upload handler; verify image upload and block editing persist across reloads.
- [x] 6.3 Implement debounced snapshot & plain-text extraction persistence to `pages.yjs_state` and `pages.search_text`; verify edited text becomes searchable via Quick Search.

## 7. Databases, Views, Relations & Rollups

- [x] 7.1 Implement database creation, property schema editor (`title`, `text`, `number`, `select`, `multi_select`, `checkbox`, `date`, `person`, `relation`, `rollup`), and row-as-page opening; verify property CRUD and row page editing.
- [x] 7.2 Implement shared view query/filter/sort engine plus Rollup aggregation (`count`, `sum`, `avg`, `list`) over `database_relations`; verify unit tests cover filtering, multi-column sorting, and rollup calculations.
- [x] 7.3 Build Table, Board (Kanban with drag-and-drop status updates), List, Calendar (month grid), and Gallery views with per-view saved config; verify switching views and mutating items updates all views in realtime.

## 8. Comments & Realtime Sync

- [x] 8.1 Build page-level and block-anchored comment threads panel with reply, resolve/reopen, and open/resolved filter; verify comment lifecycle and unit tests pass.
- [x] 8.2 Subscribe comment queries to Supabase Realtime Postgres Changes for live updates across collaborators; verify new replies and resolutions appear without page refresh.

## 9. End-to-End Integration Verification

- [x] 9.1 Run full `npm run build`, `tsc --noEmit`, and `npm test` suite and verify all checks pass with zero errors.
- [x] 9.2 Perform end-to-end smoke verification across auth, workspace RLS, live collaborative editing, all 5 database views + relations/rollups, public share links, and comments.
