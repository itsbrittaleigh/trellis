# Copilot instructions

## Project overview

Trellis is a responsive Notion-style collaborative workspace built with React, TypeScript, Vite, Tailwind CSS, and Supabase. It uses React Query for server state, Zustand for UI state, BlockNote/Yjs for the editor and collaboration, and Supabase Auth, Realtime, Storage, and Postgres for backend services.

## Project structure

- `src/App.tsx` wires providers and routes; `src/main.tsx` is the browser entry point.
- `src/pages/` contains route-level screens and layouts.
- `src/components/` contains reusable UI, organized by feature (`auth`, `comments`, `database`, `editor`, `search`, `sidebar`, and `workspace`).
- `src/contexts/`, `src/hooks/`, and `src/store/` contain auth context, data/feature hooks, and Zustand UI state.
- `src/lib/` contains shared services and domain logic, including Supabase access, persistence, database logic, page-tree utilities, and collaboration.
- `src/types/` contains shared TypeScript types; `src/index.css` contains global styles.
- `src/test/` contains Vitest setup.
- `supabase/migrations/` contains database migrations; `supabase/tests/` contains SQL policy tests.
- `openspec/` contains feature specifications and change proposals.

## Coding conventions

- Use TypeScript and React function components; keep types strict and avoid `any`.
- Follow the existing formatting: single-quoted imports/strings, no semicolons, and two-space indentation.
- Keep feature-specific UI in its corresponding `src/components/` subdirectory, and put shared domain logic in `src/lib/` or reusable data behavior in `src/hooks/`.
- Use the existing Supabase client and feature hooks rather than creating separate backend access paths. Preserve existing authentication, workspace permissions, and row-level security expectations when changing data behavior.
- Use the existing Tailwind CSS and Mantine patterns for styling and components.
- Keep tests close to their implementation as `*.test.ts` or `*.test.tsx` files.

## Build, run, and test

Use Node.js with npm; `package-lock.json` is committed. Install dependencies with `npm ci`.

- `npm run dev` starts the Vite development server.
- `npm run build` runs the TypeScript project build and creates the production bundle.
- `npm run preview` serves the built bundle locally.
- `npm test` runs the Vitest suite once; `npm run test:watch` runs it interactively.

Tests use Vitest with the `jsdom` environment, Testing Library for React interactions, and `src/test/setup.ts` to load jest-dom matchers. Mock external Supabase behavior in tests where appropriate. There is no lint script configured in `package.json`.

For changes requiring backend schema updates, add a migration under `supabase/migrations/` and update or add relevant SQL policy tests. Copy `.env.example` to `.env` and configure Supabase credentials for local app development; never commit `.env` or credentials.

## Interaction preferences

- Always ask one question at a time when requesting clarification or input from the user.
- Always provide selectable options for responses, with an option to provide a custom response whenever appropriate.