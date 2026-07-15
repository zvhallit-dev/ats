# Xperts⁴ ATS — Implementation Status & Handoff

_Written to help a new Claude Code session (or you) pick this up quickly._

## What this is

A **real, working implementation** (not a prototype) of the Xperts⁴ recruitment ATS
backoffice — the first pass, scoped down from the full `Xperts4 Recruit.dc.html`
design in `project/` to a lean, professional backoffice covering the core
workflow end to end.

Design source material (read these for full context/intent): `README.md`,
`chats/` (5 transcripts), `project/` (HTML prototypes + `HANDOFF.md` + `SPEC.md`).

## Scope of this pass (as directed)

- **Stack**: Next.js 14 (frontend) + Fastify (backend) + PostgreSQL 16 (Prisma ORM)
- **Entities**: Mission, Candidate, Client, User/Role
- **Pipeline** (7 stages): `Longlist → Shortlist → Interview → CV Sent → Submitted to Client → Offer → Placed`
- **Two mandatory compliance gates, enforced server-side**:
  - **Consent gate** — candidate consent (checkbox + timestamp) required before entering `CV_SENT`
  - **Two-stage CV submission** — a BU Manager must approve the CV before it can advance from `CV_SENT` to `SUBMITTED_TO_CLIENT` (full report release)
- **Roles**: Recruiter, BU Manager (BU Manager sees team-wide data + a pending-approvals queue; Recruiter sees own desk)
- **Auth**: simple email+password, bcrypt, JWT in httpOnly cookie (Auth0 deferred)
- **Explicitly deferred**: AI features (matching/email/chatbot/video scoring), job-board/HRIS integrations, advanced analytics, cross-country candidate sharing, French localization (structure is i18n-ready, English only implemented), SSO/MFA.

## Where things are

```
backend/     Fastify + Prisma + Postgres. See src/routes/*, prisma/schema.prisma, prisma/seed.ts
frontend/    Next.js 14 App Router + Tailwind, styled on the design's tokens
             (brand #5B8CDB / #1C3F6E, Inter, card/pill/badge components)
```

Git state: **4 commits on `main`** (`d6ae1c6` design handoff, `9884ef7` implementation,
`6ad88fc` this doc, `c5f4d31` hardening pass below). GitHub remote: `zvhallit-dev/ats`.

**Push topology, important**: this session (the one that did the actual coding) has
**read-only** access to `zvhallit-dev/ats` — `git fetch`/`ls-remote` work, `git push`
returns 403. A *separate* session, created with `zvhallit-dev/ats` selected as its
repo source at creation time, has working push access. The workflow that's been used
successfully: this session commits locally, packages a tarball (full repo incl.
`.git` history, excludes `node_modules`/`.env*`/build output), the user uploads that
tarball into the other session, and that session extracts + pushes. If you're a new
session reading this because you *are* that properly-sourced session: check whether
`origin/main` already has these commits before doing anything (`git log origin/main`)
to avoid duplicate work.

## How to run it

```bash
# Postgres (already configured for local dev in this container)
sudo service postgresql start

# Backend
cd backend
npm install
npx prisma migrate dev   # if not already applied
npx tsx prisma/seed.ts   # seed sample data
npm run dev              # http://localhost:4000

# Frontend
cd frontend
npm install
npm run dev               # http://localhost:3000
```

Demo logins (password `password123` for all, printed by the seed script):
- Recruiter — `rana.elamin@xperts4.com`
- Recruiter — `karim.fares@xperts4.com`
- BU Manager — `sami.tabet@xperts4.com`

## Verified working (via real browser automation, not just typecheck)

- Login for both roles
- Create mission, create candidate, attach candidate to mission
- Advance a candidate through all 7 stages
- Consent modal correctly blocks entry to CV Sent until confirmed
- Recruiter is correctly blocked from Submitted to Client until a BU Manager approves the CV
- BU Manager's Approve CV unblocks the recruiter's next transition
- Reject/withdraw a candidate (with required reason) and reactivate them
- 404/error states on mission, candidate, and client detail pages (no more infinite spinners)
- Dashboard (role-scoped), Talent Pool, Candidate profile, Clients list/detail

## Automated test suites

- **Backend** (`backend/tests/`, vitest): `npm test` — 25 tests. Unit tests for the pure
  compliance-gate logic, plus Fastify-`inject()` integration tests against a dedicated
  `xperts4_recruit_test` database, covering auth and both compliance gates end to end.
  Needs `backend/.env.test` (gitignored — recreate with `DATABASE_URL` pointing at a
  test database, `NODE_ENV=test`, see `.env` for the pattern) and the test DB to exist
  (`createdb`/`CREATE DATABASE xperts4_recruit_test`).
- **Frontend** (`frontend/e2e/`, Playwright): `npm run test:e2e` — 10 tests. Auth,
  not-found handling, the full 7-stage pipeline through both gates, and
  reject/withdraw/reactivate. Assumes both dev servers are already running and the
  dev database is seeded; tests create their own missions/candidates so they're safe
  to re-run without a DB reset. Locally, set `PLAYWRIGHT_CHROMIUM_PATH` to a
  pre-installed browser if `npx playwright install` isn't practical in the sandbox
  (this container has one at `/opt/pw-browsers/chromium-1194/chrome-linux/chrome`).

## CI

`.github/workflows/ci.yml` runs both suites on every push/PR to `main`:
- `backend-tests` — Postgres service container, `npm ci && npm test` (the 25 vitest tests).
- `frontend-e2e` — Postgres service container, migrates+seeds, starts the backend,
  installs Playwright's own browser (`npx playwright install --with-deps chromium`),
  builds and starts the frontend in production mode, then runs the 10 Playwright tests.
  Uploads the Playwright HTML report as an artifact on failure.

Both the "no `.env.test` file" path (backend) and the production build+start path
(frontend) that CI actually exercises were verified locally before this was written,
not just written from the YAML syntax.

## Outstanding / known follow-ups

- No "move backward" (correcting a mistaken advance) on the pipeline board — only forward "Advance" and reject/withdraw.
- Settings/profile management, notifications, and everything under "explicitly deferred" above are not built.
- This session's git push access is read-only (see "Push topology" above) — resolving that (or just always relaying through the properly-sourced session) remains open.

## Suggested next steps

1. Confirm the tarball-relay push landed and `origin/main` is at `c5f4d31` (or later).
2. Decide the next scope increment (deferred item, or further hardening — e.g. a "move backward" action).
