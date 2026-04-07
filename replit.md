# Quran Learning App - Workspace

## Overview

pnpm workspace monorepo using TypeScript. A comprehensive Quran Learning web application.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Auth**: Clerk (`@clerk/react` v6, `@clerk/express`)
- **Frontend**: React + Vite, Tailwind CSS, Wouter routing
- **State**: TanStack Query

## Artifacts

### `artifacts/quran-learning` (web) — PORT auto-assigned
- React + Vite frontend
- Clerk auth (`VITE_CLERK_PUBLISHABLE_KEY`, `VITE_CLERK_PROXY_URL`)
- Proxies `/api/*` to API server (localhost:8080) via vite dev proxy
- Islamic design: dark green primary, beige/parchment bg, gold accent
- Fonts: Playfair Display (serif), Noto Naskh Arabic, Inter

### `artifacts/api-server` (api) — port 8080
- Express 5 REST API
- Clerk JWT auth middleware (`CLERK_SECRET_KEY`)
- Routes: `/api/lessons`, `/api/progress`, `/api/quizzes`, `/api/users`

## Key Pages

- `/` — Landing page (public)
- `/sign-in`, `/sign-up` — Clerk auth pages
- `/dashboard` — Progress overview, streaks, recent activity
- `/lessons` — Lesson index with level filter (beginner/intermediate/advanced)
- `/lessons/:id` — Lesson detail: letter cards, harakat selector, tajweed, quiz CTA
- `/quiz/:id` — MCQ quiz with timer, instant feedback, result screen
- `/profile` — User stats, streak, display name edit
- `/admin` — Admin panel: lessons, quizzes, students tabs

## Database Schema (lib/db/src/schema/index.ts)

Tables: `users`, `lessons`, `lesson_contents`, `lesson_progress`, `bookmarks`, `user_streaks`, `quizzes`, `quiz_questions`, `quiz_attempts`

Seeded: 10 lessons (beginner/intermediate/advanced), lesson contents for lessons 1/4/7, quiz for lesson 1 with 5 questions

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/db run seed` — seed database

## Environment Variables

- `CLERK_SECRET_KEY` — Clerk secret (auto-provisioned)
- `VITE_CLERK_PUBLISHABLE_KEY` — Clerk publishable key (auto-provisioned)
- `SESSION_SECRET` — Session secret
- `DATABASE_URL` — PostgreSQL connection string (auto-provisioned)
