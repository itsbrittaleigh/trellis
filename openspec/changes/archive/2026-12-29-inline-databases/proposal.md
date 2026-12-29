# Proposal

## Why

Currently in Trellis, a page must be either a rich-text BlockNote document or a full-page database (`databases.page_id`). Users cannot mix prose and structured databases on the same page or embed filtered/sorted views of an existing database across multiple pages like Notion does.

## What Changes

- Add an `inlineDatabase` custom BlockNote block so databases can live inline inside any page's block editor.
- Add slash commands in the editor to:
  - **Database - Inline**: create a new database (backed by a child page of the current page) and embed it inline.
  - **Linked view of database**: embed an existing workspace database inline via a database picker.
- Extend `database_views` with an optional `block_instance_id` column so every inline database block instance stores its own views, filters, sorts, and layout config independently of the main database and all other inline instances.
- Render an inline database header with the database icon/title and an "Open as full page" action, plus a graceful read-only placeholder on unauthenticated public shared pages (`SharedPageView`).

## Capabilities

### New Capabilities

<!-- None: this extends existing database and block-editor capabilities. -->

### Modified Capabilities

- `databases`: Support inline database creation/embedding and per-instance independent view, filter, and sort configurations via `block_instance_id`.
- `block-editor`: Support inserting and rendering `inlineDatabase` custom blocks via slash commands (`Database - Inline` and `Linked view of database`).

## Impact

- **Database schema**: New migration adding `block_instance_id uuid null` (and index) to `database_views`; no breaking changes to existing `databases` or `database_views` rows.
- **Types & hooks**: `src/types/database.ts`, `src/hooks/useDatabase.ts` (`useDatabaseById` / `useWorkspaceDatabases` / `block_instance_id`-scoped queries and mutations).
- **Editor & components**: Shared BlockNote schema with `inlineDatabase` block, `src/components/editor/CollaborativeEditor.tsx`, `src/components/database/InlineDatabaseBlock.tsx` (or similar under `src/components/database/`), and `src/pages/SharedPageView.tsx`.
