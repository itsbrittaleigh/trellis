# Notion Clone

A responsive, non-AI collaborative Notion-style workspace built with **React**, **Vite**, **TypeScript**, **Tailwind CSS**, and **Supabase**.

## Features
- **Authentication**: Email/Password + Google & GitHub OAuth via Supabase Auth
- **Workspaces & Permissions**: `Owner`, `Admin`, `Member` roles, Private vs. Workspace-shared pages, and Public read-only `share_token` links enforced by Postgres RLS
- **Navigation**: Responsive collapsible sidebar, nested page hierarchy, Favorites, Trash/Restore, and `Cmd/Ctrl + K` full-text search
- **Block Editor & Live Collaboration**: BlockNote slash-command editor + Yjs CRDT over Supabase Realtime Broadcast/Presence + Supabase Storage media uploads
- **Databases**: Row-as-page databases with Table, Board, List, Calendar, and Gallery views, typed properties, filtering/sorting, Relations, and Rollups
- **Comments**: Page-level and block-anchored comment threads with resolve/reopen and live Realtime sync

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your Supabase project credentials:
   ```bash
   cp .env.example .env
   ```
3. Apply SQL migrations in `supabase/migrations/` to your Supabase project (via `supabase db push` or the Supabase SQL Editor):
   - `supabase/migrations/20261228000001_initial_schema.sql`
   - `supabase/migrations/20261228000002_rls_and_storage.sql`
4. (Optional) Run `supabase/tests/rls_policies.sql` against your local Postgres instance to verify RLS isolation.
5. Start the dev server:
   ```bash
   npm run dev
   ```

## Scripts
- `npm run dev` — Start Vite dev server
- `npm run build` — Type-check and build production bundle
- `npm test` — Run Vitest unit & component tests
