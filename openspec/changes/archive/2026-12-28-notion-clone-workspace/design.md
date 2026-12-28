# Design

## Context

This is a greenfield, responsive web application implementing a Notion-style collaborative workspace (see `proposal.md` for motivation and `specs/` for capability contracts). There is no existing codebase; we are designing the frontend architecture, Supabase Postgres schema, Row Level Security (RLS) policies, Realtime channels, and Storage buckets from scratch.

## Goals / Non-Goals

**Goals:**
- Provide a responsive React + Vite + TypeScript + Tailwind CSS web application that works cleanly on desktop and mobile viewports.
- Support conflict-free live collaborative editing (BlockNote + Yjs) over Supabase Realtime without running a separate custom WebSocket server.
- Enforce workspace roles, private/shared page visibility, and public `share_token` read-only access at the Postgres RLS layer.
- Support full Notion-style databases (Table, Board, List, Calendar, Gallery, Relations, Rollups) where every row is a page.

**Non-Goals:**
- Any AI features (writing assistants, summarization, semantic/vector search).
- Native desktop (Electron) or mobile (React Native) apps.
- Offline-first local IndexedDB multi-day sync queues (browser tab state + Yjs in-session sync + Postgres persistence is sufficient for v1).

## Decisions

### 1. Frontend Stack & State Management
- **Decision**: React 18+ with Vite, TypeScript, Tailwind CSS, React Router, and TanStack Query (for server state caching/invalidation of workspaces, page tree, databases, and comments) + Zustand (for lightweight UI state like sidebar collapse, active modals, and search palette).
- **Rationale**: TanStack Query pairs naturally with Supabase PostgREST queries and Realtime invalidation, keeping the page tree and database views responsive.
- **Alternative Considered**: Redux Toolkit or raw `useEffect` fetching. Redux adds boilerplate without matching PostgREST cache semantics; raw `useEffect` leads to stale tree/view state.

### 2. Core Postgres Data Model & RLS
- **Decision**: Unified `pages` table where both regular pages and database rows are rows in `pages`:
  - `profiles` (`id` -> `auth.users`, `display_name`, `avatar_url`)
  - `workspaces` (`id`, `name`, `icon`, `created_by`, `created_at`)
  - `workspace_members` (`workspace_id`, `user_id`, `role`: `owner | admin | member`)
  - `pages` (`id`, `workspace_id`, `parent_id`, `database_id` nullable, `title`, `icon`, `cover_url`, `visibility`: `private | workspace`, `share_token` nullable unique, `is_favorite` via `page_favorites`, `is_trashed`, `trashed_at`, `position`, `yjs_state` bytea, `search_text` text, `search_vector` tsvector, `created_by`, `updated_at`)
  - `databases` (`id`, `page_id` unique, `workspace_id`)
  - `database_properties` (`id`, `database_id`, `name`, `type`, `config` jsonb, `position`)
  - `database_views` (`id`, `database_id`, `name`, `type`: `table | board | list | calendar | gallery`, `config` jsonb for filters/sorts/groupBy/dateProperty, `position`)
  - `database_property_values` (`page_id`, `property_id`, `value` jsonb, primary key `(page_id, property_id)`)
  - `database_relations` (`source_page_id`, `source_property_id`, `target_page_id`)
  - `comments` (`id`, `page_id`, `block_id` nullable, `parent_comment_id` nullable, `author_id`, `body`, `resolved_at`, `created_at`)
- **RLS Strategy**:
  - Helper SQL functions (`is_workspace_member(workspace_id)`, `can_read_page(page_id)`, `can_edit_page(page_id)`) marked `SECURITY DEFINER` to avoid recursive RLS joins.
  - Public read-only access via `share_token` exposed through a dedicated `get_shared_page(token)` RPC or scoped `SELECT` policy matching an `x-share-token` header / query param.
- **Rationale**: Making every database row a `pages` record means comments, icons, covers, permissions, favorites, search, and BlockNote content work identically for both standalone pages and database items.

### 3. BlockNote + Yjs over Supabase Realtime
- **Decision**: Use `@blocknote/react` + `@blocknote/mantine` (or Tailwind-styled BlockNote) bound to a `Y.Doc` (`yjs`). Sync `Y.Doc` updates and Awareness (live cursors/presence) over a Supabase Realtime Broadcast & Presence channel (`page:<page_id>`) via a custom lightweight `SupabaseYjsProvider`.
- **Persistence**: Debounced save (e.g., every 2 seconds after local edits + on `visibilitychange`/unmount) encodes `Y.encodeStateAsUpdate(ydoc)` to `pages.yjs_state` and extracts plain text from BlockNote blocks to `pages.search_text` (updating `search_vector` via Postgres trigger).
- **Rationale**: Avoids hosting a separate Node/Hocuspocus WebSocket server while preserving conflict-free CRDT merging and live cursors.
- **Alternative Considered**: `y-websocket` / Hocuspocus server. Adds separate infrastructure and auth token plumbing beyond Supabase.

### 4. Databases, Relations, and Rollups
- **Decision**: Store typed property values in `database_property_values.value` (JSONB) and relation links in `database_relations` (indexed on both `source_page_id` and `target_page_id`). Compute `rollup` values in the client/query layer from the fetched related items and property values, with view-level filtering and sorting applied consistently across Table, Board, List, Calendar, and Gallery views.
- **Rationale**: Keeping relations normalized in `database_relations` makes bidirectional queries and rollup aggregation (`count`, `sum`, `avg`, `list`) fast and type-safe without brittle JSON array scans.

### 5. Media & Full-Text Search
- **Decision**: Use a private/authenticated Supabase Storage bucket (`workspace-media`) keyed by `<workspace_id>/<page_id>/<filename>`, with signed URLs or RLS-checked storage policies. Use Postgres `tsvector` + GIN index on `pages.title || ' ' || pages.search_text` for `Cmd/Ctrl + K` quick search.

## Risks / Trade-offs

- **[Risk] Simultaneous initial load race in Yjs Broadcast** → Mitigation: On joining `page:<page_id>`, load `pages.yjs_state` from Postgres first to initialize `Y.Doc`, then subscribe to Realtime Broadcast and exchange a Yjs state-vector sync step with active peers.
- **[Risk] Concurrent debounced snapshot overwrites** → Mitigation: Because `yjs_state` is a CRDT state update, clients can merge (`Y.applyUpdate`) before writing or use an RPC `merge_and_save_yjs_state` / optimistic version check; in addition, active peers already hold merged state in memory.
- **[Risk] RLS recursion on `workspace_members` / `pages`** → Mitigation: Use `SECURITY DEFINER` SQL helper functions with `SET search_path = public` for membership and page access checks.
- **[Risk] Complex Rollup/Relation chains** → Mitigation: Restrict v1 Rollups to direct 1-hop Relations (no recursive rollup-of-rollup loops) to guarantee predictable query performance.
