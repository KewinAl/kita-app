# Kita App — Staff-First Daily Workflow PWA

A Progressive Web App for Swiss Kitas built around the staff's daily workflow.

## Requirements

- **Node.js 18+** (Next.js 15 requires Node 18.18+)

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and click **View Prototype** to see the staff group overview mockup.

## Backend (Supabase + Prisma)

The product plan uses **PostgreSQL (Supabase)**, **Prisma**, **Supabase Auth**, and **Storage**. The prototype runs **without** these and keeps the day in memory (the nav shows **Mock**).

With a database, check-in, checkout, the day log, and the group meal plan are saved. The nav shows **Datenbank**. The child roster on screen is still the mock list. Open **3 August 2026** for the seeded demo day (Anna and Ben checked in, Clara absent). Other dates start empty. Calendar dates are `Europe/Zurich` keys (`YYYY-MM-DD`).

1. Copy [.env.example](.env.example) to `.env.local`.
2. Set `DATABASE_URL` and `DIRECT_URL` to the same Postgres URL for a local database. On Supabase, use the pooled URL and the direct URL from the dashboard.
3. Local Postgres has no Supabase auth schema. Create a stub **only** on that database (never on a Supabase project):

   ```bash
   npx tsx scripts/ensure-auth-stub.ts
   ```

4. Apply the migration and seed:

   ```bash
   npx prisma migrate deploy
   npm run db:seed
   ```

5. `npm run dev`. In local dev, writes are attributed to Maria S. (`s1`) until a real session exists. To attach a Supabase user, set `DEMO_AUTH_USER_ID` to their `auth.users.id` and seed again. Set `ALLOW_DEMO_ACTOR=false` in production so a missing session is rejected.
6. Optional: require login for `/prototype` by setting `NEXT_PUBLIC_REQUIRE_AUTH=true`, then use [/login](/login) (magic link or password).

`npm test` checks a child in and reads that attendance and day log back. It needs `DATABASE_URL` after migrate and seed. CI does this on every pull request, then lint and build. `npm run build` applies migrations when `DATABASE_URL` is set, and seeds the demo Kita only when the database is still empty. Day routes require the signed-in viewer.

Full deploy steps: [docs/DEPLOY.md](docs/DEPLOY.md).

## Work Session Commands (Agent-Friendly)

Use these commands so common workflows are one-liners:

```bash
npm run wf:sync
npm run wf:dev
npm run wf:dev:update
npm run wf:update:deps
npm run wf:update:system
npm run wf:verify
npm run wf:verify:build
```

What they do:

- `wf:sync`: fetches remote and reports ahead/behind/diverged state
- `wf:dev`: checks git sync and starts dev server
- `wf:dev:update`: checks git sync, updates deps, starts dev server
- `wf:update:deps`: runs `npm outdated` then `npm update`
- `wf:update:system`: runs `winget upgrade --all` and updates npm CLI
- `wf:verify`: runs lint checks
- `wf:verify:build`: runs lint and production build

## Phase 0 (Done)

- Next.js 15 + Tailwind + shadcn/ui scaffold
- `(prototype)` route group with mock data shaped like backend records
- Opening day **2026-08-03**; **Heute** = real local date (or next Monday on weekends); Mon–Fri day switcher (no ±14 clamp)
- Seeded day logs for July history plus **3.8.–14.8.** (sleep / activities / meals); days after the seed end are empty until you enter them
- Groups sized for spots: Schmetterlinge (≥18mo), Bären (mixed), Igel (<18mo)
- Group overview with switcher (Schmetterlinge, Bären, Igel)
- Morning / Lunch / Afternoon counts banner
- Entgegennehmen (check-in) with Info from parents
- Abgeben (check-out) with collapsible handover view
- No Send Reports page — follow `docs/PLAN.md`

## Project Structure

```
src/
  app/
    (prototype)/prototype/   # /prototype routes
      group/page.tsx         # Staff group overview mockup
    page.tsx                 # Home
  components/
    prototype/               # Prototype-only components
    ui/                      # shadcn/ui
  lib/
    mock/                    # Fake data for prototype
    db/                      # Prisma client singleton
    supabase/                # Supabase browser/server helpers
prisma/
  schema.prisma              # Database schema
  seed.ts                    # Demo seed data
```
