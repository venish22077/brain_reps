# BrainReps

A TypeScript career upskilling catalog and enrollment application for graduates, built with **Next.js (App Router)**, **Hono RPC**, **Zod**, and **Tailwind CSS**.

## Features
- **Home Page (`/`)** — Academic catalog overview, department navigation, and featured undergraduate courses.
- **Explore Courses (`/courses`)** — Live search by course code, title, department, or instructor, with department chips, level filter, sorting, pagination, and URL-synced query state.
- **Course Detail (`/courses/[slug]`)** — Course code, credit hours, learning outcomes, weekly syllabus preview, instructor info, and enrollment actions.
- **Authentication (`/register` & `/login`)** — Email and password registration and sign-in with per-user salted `scrypt` password hashing, server-side SHA-256 hashed session tokens, and HTTP-only `SameSite=Lax` cookies.
- **My Courses (`/my-courses`)** — Authenticated student view of enrolled courses with quick syllabus links and unenrollment.

## Architecture
- `src/server/auth/password.ts` — Salted `scrypt` password hashing, timing-safe verification, and opaque session token generation.
- `src/server/data/store.ts` — Persistent JSON-backed store (`.data/store.json`) with seeded undergraduate courses across 5 departments. Ready to swap for **Drizzle ORM + PostgreSQL (Neon / Supabase)** in the next phase.
- `src/server/repositories/catalog-repo.ts` — Repository layer isolating data access and auth/session logic.
- `src/server/index.ts` — Hono API app mounted at `/api/v1` via `src/app/api/[[...route]]/route.ts`.

## Running Locally

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000.

## Scripts
- `pnpm dev` — Start development server
- `pnpm typecheck` — Run TypeScript type checks
- `pnpm build` — Build for production
- `pnpm start` — Start production server
