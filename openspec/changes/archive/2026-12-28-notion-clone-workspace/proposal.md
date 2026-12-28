# Proposal

## Why

We need a responsive, collaborative Notion-style workspace web application built on a modern TypeScript + React + Supabase stack without any AI features. Building a greenfield application gives us a clean, unified data model where pages, blocks, databases, permissions, and realtime collaboration work together seamlessly.

## What Changes

- Initialize a responsive web application using React, Vite, TypeScript, and Tailwind CSS backed by Supabase (Auth, Postgres with RLS, Realtime, and Storage).
- Implement authentication supporting Email/Password as well as Google and GitHub OAuth.
- Introduce workspaces with role-based membership (`Owner`, `Admin`, `Member`), Private vs. Shared pages, and public read-only `share_token` links enforced by Supabase Row Level Security.
- Build a responsive workspace shell with a collapsible sidebar, nested page tree, favorites, trash/archive, and full-text quick search.
- Integrate a Notion-style block editor using BlockNote + Yjs synced over Supabase Realtime Broadcast for conflict-free live editing and cursors, with snapshots and plain-text search indexing persisted in Postgres and media stored in Supabase Storage.
- Add full-featured databases (where each row is a page) supporting Table, Board (Kanban), List, Calendar, and Gallery views, core typed properties, plus Relations and Rollups.
- Add page-level and block-anchored comment threads with realtime updates.
- Explicitly exclude all AI features and native desktop/mobile clients.

## Capabilities

### New Capabilities
- `user-auth`: Supabase authentication (Email/Password, Google OAuth, GitHub OAuth), session persistence, and user profile management.
- `workspace-permissions`: Workspaces, member roles (`Owner`, `Admin`, `Member`), private/shared page visibility, public read-only share links, and Postgres RLS policies.
- `page-navigation`: Responsive sidebar navigation, nested page hierarchy, drag/move reordering, favorites, trash/restore, and full-text quick search.
- `block-editor`: BlockNote rich-text & slash-command editor, Supabase Storage media uploads, Yjs CRDT live collaboration over Supabase Realtime, and Postgres snapshot/plain-text persistence.
- `databases`: Full-page and row-backed databases with Table, Board, List, Calendar, and Gallery views, typed properties, filtering, sorting, Relations, and Rollups.
- `page-comments`: Page-level and block-anchored comment threads with resolve/reopen and realtime synchronization.

### Modified Capabilities
<!-- None (greenfield project) -->

## Impact

- **Frontend**: New React + Vite + TypeScript + Tailwind CSS application with BlockNote, Yjs, and Supabase JS client dependencies.
- **Backend / Database**: New Supabase project schema (Postgres tables, indexes, full-text search, RLS policies), Supabase Auth providers (Email, Google, GitHub), Realtime channels, and Storage buckets.
- **Scope Boundary**: Responsive web application only; zero AI integrations.
