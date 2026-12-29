# Tasks

## 1. Schema & Data Hooks

- [x] 1.1 Add migration `supabase/migrations/20261229000001_inline_database_views.sql` adding `block_instance_id uuid` and index `(database_id, block_instance_id)` to `public.database_views`, and verify existing RLS policies on `database_views` remain valid.
- [x] 1.2 Update `DatabaseView` in `src/types/database.ts` with `block_instance_id: string | null`, and update `src/hooks/useDatabase.ts` so `useCreateDatabase` supports `parentId`, `useDatabaseById(databaseId, blockInstanceId)` loads instance-scoped views (filtering `block_instance_id IS NULL` for main views and `block_instance_id = instanceId` for inline embeds), `useWorkspaceDatabases` lists existing workspace databases, and `createView` accepts `blockInstanceId`; verify TypeScript compiles cleanly with `npm run build`.

## 2. Inline Database Block & Shared Editor Schema

- [x] 2.1 Create `src/components/database/InlineDatabaseBlock.tsx` to render an embedded `<DatabaseViews />` with a header (icon, title, "Open as full page" link), an inline database picker when `databaseId` is empty, lazy default `Table` view seeding for `instanceId`, and a read-only placeholder when unauthenticated; add component tests in `src/components/database/InlineDatabaseBlock.test.tsx` and verify they pass with `npm test`.
- [x] 2.2 Create a shared BlockNote schema in `src/components/editor/editorSchema.ts` registering the `inlineDatabase` custom block (`databaseId`, `instanceId`), and wire it into both `src/components/editor/CollaborativeEditor.tsx` and `src/pages/SharedPageView.tsx`; verify `npm run build` succeeds.

## 3. Slash Commands & Editor Integration

- [x] 3.1 Add `Database - Inline` (creates a child database under `page.id` and inserts `inlineDatabase` block) and `Linked view of database` (inserts `inlineDatabase` block with empty `databaseId` and fresh `instanceId`) slash menu items via `SuggestionMenuController` in `src/components/editor/CollaborativeEditor.tsx`; verify `npm test` and `npm run build` pass.

## 4. Verification

- [x] 4.1 Run `npm test` and `npm run build` across the full repository and verify all tests and production bundle build pass without errors.
