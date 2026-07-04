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

Git state: **2 commits on `main`**, nothing pushed to a remote yet (`d6ae1c6` design
handoff, `9884ef7` this implementation). No GitHub remote is configured.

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
- Dashboard (role-scoped), Talent Pool, Candidate profile, Clients list/detail

## Outstanding / known follow-ups

- **Not yet pushed to GitHub.** Target repo: `zvhallit-dev/ATS` (confirm exact name/owner — it was previously also referred to as `zvhallit-dev/xperts4`; clarify which is correct). The Claude Code GitHub connector was not completing authorization from this session (see conversation history) — a fresh session with the repo selected as a source at creation time should resolve this cleanly.
- No "move backward" / reject-candidate action on the pipeline board yet (only forward "Advance").
- No automated test suite (Playwright was used ad hoc for verification during the build, not left as a maintained suite).
- Settings/profile management, notifications, and everything under "explicitly deferred" above are not built.

## Suggested next steps

1. Get this pushed to GitHub from a properly-connected session.
2. Decide the next scope increment (harden current pass vs. pick up a deferred item).
