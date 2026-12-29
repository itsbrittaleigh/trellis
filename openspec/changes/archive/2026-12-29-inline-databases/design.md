# Design

## Context

See `proposal.md` for motivation. Today `databases.page_id` is `NOT NULL UNIQUE` and `PageView.tsx` renders either `<DatabaseViews />` or `<CollaborativeEditor />`. `database_views` stores `config` (`filters`, `sorts`, `groupByPropertyId`, `datePropertyId`, `coverPropertyId`) scoped only by `database_id`. `CollaborativeEditor.tsx` and `SharedPageView.tsx` use `@blocknote/react` (`useCreateBlockNote`) with Yjs.

## Goals / Non-Goals

**Goals:**
- Support creating a new inline database (as a child page of the host page) and embedding any existing workspace database as a linked view via BlockNote custom blocks.
- Persist per-instance view tabs, filters, sorts, and layout config independently from the main database and other inline instances.
- Reuse `<DatabaseViews />`, existing property/row/relation hooks, and Supabase Realtime invalidation.
- Keep `SharedPageView` safe and error-free when rendering pages with inline database blocks.

**Non-Goals:**
- Public/unauthenticated read access to workspace databases on `SharedPageView` (a read-only placeholder is rendered instead).
- Automatic garbage collection of `database_views` rows when an inline block is deleted from a Yjs document.

## Decisions

1. **Per-instance view storage via `database_views.block_instance_id`**
   - Add nullable `block_instance_id uuid` to `public.database_views` with an index on `(database_id, block_instance_id)`.
   - Main full-page database views query `block_instance_id IS NULL`. Each inline block generates a UUID `instanceId` stored in its BlockNote block props and queries/mutates `database_views` where `block_instance_id = instanceId`.
   - *Alternative considered*: Serializing views/filters/sorts as JSON in BlockNote block props (Yjs). Rejected because `database_views` already supports multiple view tabs, Realtime subscriptions, and typed mutations without JSON-stringified state in Yjs props.

2. **New inline databases backed by child pages**
   - `useCreateDatabase` accepts an optional `parentId`. Creating an inline database from `/database` creates a `pages` row with `parent_id = currentPage.id` and a `databases` row pointing to it.
   - *Rationale*: Preserves the `databases.page_id NOT NULL UNIQUE` constraint, automatically surfaces the database in the sidebar tree, and makes "Open as full page" a direct route navigation to `/page/:pageId`.

3. **Shared BlockNote schema (`inlineDatabase` custom block)**
   - Define a shared `BlockNoteSchema` (with `createReactBlockSpec` for `inlineDatabase`, props `databaseId: ''`, `instanceId: ''`) used by both `CollaborativeEditor.tsx` and `SharedPageView.tsx`.
   - Register two custom `/` slash menu items in `CollaborativeEditor.tsx` via `SuggestionMenuController` (`getDefaultReactSlashMenuItems` + custom items): `Database - Inline` and `Linked view of database`.
   - When `databaseId` is empty (newly inserted linked view), `InlineDatabaseBlock` renders an inline database selector listing workspace databases; once selected, it updates the block's `databaseId` prop and seeds an initial `Table` view for `instanceId`.

4. **Lazy/initial view seeding per `instanceId`**
   - When an inline block renders for a `databaseId` + `instanceId` and has zero `database_views` rows for that `block_instance_id`, it seeds a default `Table` view scoped to `instanceId` (idempotent / guarded against duplicate inserts).

## Risks / Trade-offs

- **Orphaned `database_views` rows on block deletion** → Acceptable for now; rows are small and scoped by `block_instance_id` so they never affect the main database or other embeds.
- **Unauthenticated `SharedPageView`** → Supabase RLS blocks `databases` queries for anon users; `InlineDatabaseBlock` checks auth/workspace context (or `editable={false}` / guest mode) and renders a clean placeholder instead of firing failing queries.
- **Wide tables inside editor column** → Wrap `<DatabaseViews />` inside `InlineDatabaseBlock` in a bordered container with `overflow-x-auto` and `contentEditable={false}` so table interactions don't fight BlockNote's text selection.

## Migration Plan

1. Add Supabase migration `supabase/migrations/20261229000001_inline_database_views.sql` adding `block_instance_id uuid` and index `(database_id, block_instance_id)` to `public.database_views`.
2. Existing `database_views` rows have `block_instance_id = NULL` and continue functioning as main database views with zero data backfill.
