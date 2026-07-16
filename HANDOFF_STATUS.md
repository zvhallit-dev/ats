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
- **Auth**: **Auth0** (Universal Login, JWKS verification, auto-provisioning) — see "Auth0" section below, **currently blocked on real tenant credentials**
- **Explicitly deferred**: AI features (matching/email/chatbot/video scoring), job-board/HRIS integrations, advanced analytics, cross-country candidate sharing, French localization (structure is i18n-ready, English only implemented), SSO/MFA beyond what Auth0 itself provides.

## Where things are

```
backend/     Fastify + Prisma + Postgres. See src/routes/*, prisma/schema.prisma, prisma/seed.ts
frontend/    Next.js 14 App Router + Tailwind, styled on the design's tokens
             (brand #5B8CDB / #1C3F6E, Inter, card/pill/badge components)
AUTH0_SETUP.md   Step-by-step tenant setup guide — the user needs to do this;
                 hand them this file if you're a fresh session picking this up.
```

Git state: **7 commits on `main`** so far this session (design handoff → initial
implementation → hardening pass + tests + CI → this Auth0 migration). GitHub
remote: `zvhallit-dev/ats`.

**Push topology, important**: this session (the one doing the coding) has
**read-only** access to `zvhallit-dev/ats` — `git fetch`/`ls-remote` work, `git push`
returns 403. A *separate* session, created with `zvhallit-dev/ats` selected as its
repo source at creation time, has working push access. The workflow that's been used
successfully: this session commits locally, packages a tarball (full repo incl.
`.git` history, excludes `node_modules`/`.env*`/build output), the user uploads that
tarball into the other session, and that session extracts + pushes. If you're a new
session reading this because you *are* that properly-sourced session: check whether
`origin/main` already has these commits before doing anything (`git log origin/main`)
to avoid duplicate work.

## Auth0 — CONFIRMED WORKING with a real tenant (live login tested)

The tenant is created (`dev-ihegrmrnrv03swr7.us.auth0.com`), the app + API are
registered, public sign-up is disabled, and all 3 seeded users have matching
Auth0 accounts. A real, live login was completed successfully: signed in as
`sami.tabet@xperts4.com` via Universal Login, redirected back correctly, and
landed on the BU-Manager-scoped dashboard ("Team overview") — i.e. the
provisioning-by-email-link logic correctly matched the real Auth0 account to
the seeded `BU_MANAGER` row, not just in mocked tests. No errors.

**Important environment wrinkle, unrelated to the app itself**: the sandbox
this was originally built in has a network-egress allowlist that blocks
Auth0's domain, and the "Edit environment → Allowed domains" UI to fix that
is currently broken (reported to Anthropic — fails unconditionally on save,
independent of the domain value). The live login test above was done from a
**separate environment** created fresh with network access set to Full. If
you're a session continuing this work and can't reach
`https://dev-ihegrmrnrv03swr7.us.auth0.com/.well-known/openid-configuration`
(check with curl — a 403 "Host not in allowlist" response means you're
hitting this), that's this same environment limitation, not a code issue —
either fix this environment's network policy (Full access is the reliable
option; Custom/allowlist editing has been unreliable) or coordinate with a
working one the way the git push topology already works.

Backend `.env` and frontend `.env.local` in *this* session still have the
real credentials filled in (from before the network block was hit) — the
frontend itself will still `500` here purely because of the network policy,
not because config is missing.

**When the user hands back Domain / Client ID / Client Secret / API Identifier**:
put them in `frontend/.env.local` (`AUTH0_DOMAIN`, `AUTH0_CLIENT_ID`,
`AUTH0_CLIENT_SECRET`, `AUTH0_AUDIENCE`) and `backend/.env` (`AUTH0_DOMAIN`,
`AUTH0_AUDIENCE` only — the backend never sees the client secret), restart both
servers, and the app should work end to end. Test by clicking "Sign in with
Auth0" on the login page.

**Architecture** (most-secure option chosen, not just default):
- **Universal Login** (redirect to Auth0's hosted page) — not the custom form,
  not Resource Owner Password Grant. Supports MFA, no local password storage.
- **Backend-for-frontend proxy** (`frontend/app/api/proxy/[...path]/route.ts`) —
  the Auth0 access token lives only in the Next.js server's encrypted session
  cookie (`@auth0/nextjs-auth0` v4, `lib/auth0.ts`); the browser never sees it.
  All frontend API calls (`lib/api.ts`) go through `/api/proxy/*`, which
  attaches the token server-side before forwarding to Fastify.
- **JWKS verification, no shared secret** — the backend (`src/plugins/auth.ts`)
  verifies every request's bearer token against Auth0's public keys
  (`https://{AUTH0_DOMAIN}/.well-known/jwks.json`) using `jose`. No JWT
  secret, no password hashes stored anywhere.
- **Auto-provisioning, Auth0-gated** — first successful login creates a local
  `User` row (defaulted to `RECRUITER`), or links to a pre-seeded row by
  matching email (preserving its role — this is how the 3 seeded demo users
  keep their roles once real Auth0 accounts are created for them). The real
  access-control boundary is Auth0 itself: the setup guide has the user
  disable public self-signup, so only accounts they've created can log in at
  all — `/api/auth/provision` never lets a client choose their own role.
- **Schema**: `User.passwordHash` is gone; `User.auth0Sub` (nullable, unique)
  holds the Auth0 `sub` claim once linked.

## How to run it

```bash
# Postgres (already configured for local dev in this container)
sudo service postgresql start

# Backend
cd backend
npm install
npx prisma migrate deploy   # if not already applied
npx tsx prisma/seed.ts      # seed sample data (3 users, unlinked — see Auth0 section)
npm run dev                 # http://localhost:4000

# Frontend
cd frontend
npm install
npm run dev                  # http://localhost:3000 — will 500 until Auth0 env vars are set, see above
```

Seeded users (unlinked until a matching Auth0 account logs in — see Auth0 section):
- Recruiter — `rana.elamin@xperts4.com`
- Recruiter — `karim.fares@xperts4.com`
- BU Manager — `sami.tabet@xperts4.com`

## Verified working (via real browser automation, not just typecheck)

- Create mission, create candidate, attach candidate to mission
- Advance a candidate through all 7 stages
- Consent modal correctly blocks entry to CV Sent until confirmed
- Recruiter is correctly blocked from Submitted to Client until a BU Manager approves the CV
- BU Manager's Approve CV unblocks the recruiter's next transition
- Reject/withdraw a candidate (with required reason) and reactivate them
- 404/error states on mission, candidate, and client detail pages (no more infinite spinners)
- Dashboard (role-scoped), Talent Pool, Candidate profile, Clients list/detail
- Team page (BU Manager only, hidden from nav + blocked server-side for
  Recruiters): lists all users, lets a BU Manager promote a Recruiter to BU
  Manager or demote one back, blocks changing your own role — this is the
  only way to change roles now that Auth0 has replaced local password auth
- **The entire Auth0 flow**, using a mocked session (see below) since no real
  tenant exists yet: route protection, role-scoped dashboards, first-login
  auto-provisioning (both "brand new email → Recruiter" and "matches a seeded
  row → keeps its role"), and the BFF proxy correctly attaching/forwarding
  tokens. This also caught and fixed a real bug (the proxy was sending an
  empty-but-`Content-Type: application/json` body on bodyless POSTs like
  `/consent`, which Fastify rejected).

## Automated test suites

- **Backend** (`backend/tests/`, vitest): `npm test` — **37 tests**. Unit tests
  for the pure compliance-gate logic, plus Fastify-`inject()` integration
  tests against a dedicated `xperts4_recruit_test` database covering auth
  (now Auth0/JWT-based: wrong audience/issuer, expired tokens, provisioning,
  role preservation on link), both compliance gates end to end, and role
  management (`users.integration.test.ts` — promote/demote, self-block,
  403 for recruiters, 404/400). Tokens are
  signed locally with a throwaway keypair generated at test-run time
  (`tests/helpers.ts` + the `setJwksForTesting` seam in `src/plugins/auth.ts`)
  — no real Auth0 tenant needed. Needs `backend/.env.test` (gitignored —
  recreate with `DATABASE_URL` pointing at a test database, `NODE_ENV=test`,
  `AUTH0_DOMAIN`/`AUTH0_AUDIENCE` set to any consistent dummy values, see
  `.env` for the pattern) and the test DB to exist (`CREATE DATABASE
  xperts4_recruit_test`).
- **Frontend** (`frontend/e2e/`, Playwright): `npm run test:e2e` — **12 tests**.
  Auth/provisioning, not-found handling, the full 7-stage pipeline through
  both gates, reject/withdraw/reactivate, and Team/role-management
  (`team.spec.ts` — recruiter blocked from the page/nav link, BU Manager
  promotes/demotes a teammate, BU Manager can't change their own role).
  **Bypasses real Universal
  Login** (can't be automated without a live tenant + test user) by injecting
  a validly-encrypted Auth0 session cookie directly
  (`e2e/auth-mock.ts` + `@auth0/nextjs-auth0/testing`'s `generateSessionCookie`),
  signed with a **fixed, checked-in throwaway keypair**
  (`e2e/fixtures/e2e-keypair.json`, identical copy at
  `backend/tests/fixtures/e2e-keypair.json` — not a real secret). For this to
  work, both servers must run with matching E2E test env vars (see
  `e2e/e2e-env.ts` and the CI workflow for the exact values) — critically,
  the **backend** needs `E2E_TEST_MODE=true` so it verifies against the fixed
  keypair instead of a real Auth0 JWKS endpoint. Locally, also set
  `PLAYWRIGHT_CHROMIUM_PATH` to a pre-installed browser if `npx playwright
  install` isn't practical in the sandbox (this container has one at
  `/opt/pw-browsers/chromium-1194/chrome-linux/chrome`).
  **Note**: `.local` TLDs are rejected by the Auth0 SDK's domain validation —
  use `.example` (RFC 2606) for fake test domains, not `.local`.

## CI

`.github/workflows/ci.yml` runs both suites on every push/PR to `main`:
- `backend-tests` — Postgres service container, `npm ci && npm test` (37 vitest tests).
- `frontend-e2e` — Postgres service container, migrates+seeds, starts the
  backend in `E2E_TEST_MODE`, installs Playwright's own browser, builds and
  starts the frontend in production mode (all with matching E2E Auth0 env
  vars — see the workflow file's top comment), then runs the 12 Playwright
  tests. Uploads the Playwright HTML report as an artifact on failure.

Every CI-specific code path (no `.env.test` file, the production build+start
path, the E2E-test-mode JWKS override, the mocked-session cookie injection)
was verified locally end-to-end before being written into the workflow, not
just written from YAML/API syntax.

## Outstanding / known follow-ups

- **Blocked on the user creating a real Auth0 tenant** (`AUTH0_SETUP.md`) —
  nothing else can be end-to-end tested against real login until then.
- No "move backward" (correcting a mistaken advance) on the pipeline board — only forward "Advance" and reject/withdraw.
- Settings/profile management (beyond the Team page's role toggle), notifications, and everything under "explicitly deferred" above are not built.
- This session's git push access is read-only (see "Push topology" above) — resolving that (or just always relaying through the properly-sourced session) remains open.

## Suggested next steps

1. ~~Get Auth0 credentials, wire them in, do a real live login.~~ **Done** —
   confirmed working (see Auth0 section above).
2. ~~Build an admin UI to promote a Recruiter to BU Manager.~~ **Done** — Team
   page + `/api/users/:id/role` endpoint, fully tested (see above).
3. Get this commit pushed to GitHub via the tarball relay (see "Push topology").
4. Consider fixing this session's own network-egress policy (switch to Full)
   so future live-Auth0 testing doesn't need a separate environment.
5. Decide the next scope increment (deferred item, or further hardening).
