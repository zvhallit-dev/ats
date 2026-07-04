# Xperts⁴ Recruit — Consolidated Spec (compact)

Source of truth = `uploads/detailed_modules_specs.md` (M1–M8, full detail) + `HANDOFF.md` (UI map).
This file = terse index + all change-requests from the build sessions. `[+]` = added/changed this engagement.

## 0. Architecture principle (binding)
Additive, non-destructive. New instructions ADD screens/modules; never delete working components or data.
- extend > replace (new states/props/routes/fields, backward-compatible shapes)
- preserve data; migrate additively (new optional fields)
- components reusable; new versions = extra screen or in-app switcher, not a fork.

## 1. Stack / cross-cutting
HTML Design Component (`Xperts4 Recruit.dc.html`) · runtime `support.js` · React-class logic · inline styles · Inter · light/dark via CSS vars · RTL (Arabic) via `dir` · in-memory state.
Tokens: `--brand #5B8CDB` `--brand-deep #1C3F6E` `--bg --surface --surface-2/3 --border --text/-2/-3`. AI = gradient `135deg,#5B8CDB,#7C63D6` + sparkle.

## 2. Existing modules (M1–M8) — designed surfaces
- M1 CV mgmt: Import CVs (upload/parse/dedup/connected-sources/API) · Candidate Profile (completeness, exp, skills, docs+CV history, comms).
- M2 Collab: Team notes (@mentions, recruiter-only) · Interview scorecards · Client review/feedback.
- M3 AI: email composer (Warm/Formal/Direct) · pre-screen chatbot · AI video scorecard · matching + "Why N?" explainability.
- M4 Jobs: Pipeline (Kanban+Table, 6 stages, filters) · Jobs/JD builder + multi-channel distribution + approval stepper.
- M5 Search: AI Sourcing (NL query, ranked, risk flags) · Saved searches + alert freq.
- M6 Integrations: HRIS connectors · REST API key/webhooks (Settings→Integrations, Import→Connected/API).
- M7 Analytics: Dashboard, 3 role views (Recruiter/Manager/Director) [internal].
- M8 Sec/IAM: Settings (Roles & users, Integrations, Notifications, GDPR, Audit, Security).
Backend-only (build from spec, no/low UI): parsing internals, dedup algos, realtime/workflow/notif delivery, AI serving, board connectors, search engine, API gateway, predictive analytics, security runtime.

## 3. Data model
- Candidate: global pool; name, role, country(+flag), location, visa(GCC/Sponsored/EU permit/Requires/Citizen), salary+cur(AED/SAR/EUR/USD), skills[], exp[], avail, docs[].
- Mission: title, client, country(+flag), location, fee+cur, openings, filled.
- Attachment (cand↔mission): independent stage per mission + match score{skills/exp/location/comp}.
- Stages: New→Screening→Interview→Client Review→Offer→Hired.

## 4. Roles & accounts
- Internal tiers: Recruiter < Manager < Director (+ Coordinator, Client = external). Permission-driven in prod (toggle = demo only).
- Account types: `xperts4` (employee/Director), `agency` (partner tenant/Director), `freelancer` (solo/Recruiter, Billing replaces toggle), `admin` (platform).
- Sign-in infers type from email domain heuristics.

## 5. [+] M9 Auth — quick-login for all profiles
Sign-in screen lists one-tap login for every created profile, each opening its correct workspace:
Xperts⁴ employee · Partner agency · Freelancer · Platform admin · External client (lead) · Client team members.
Method `loginAs(key)`; key `clm:<id>` → client team member login. Additive to email sign-in.

## 6. [+] M10 Client Portal (external, NEOM-scoped)
Landing = dashboard, not the bare shortlist. Two actor types: **principal/lead** (Khalid) and **client recruiters** (team members, own lightweight login each). Portal never exposes internal pipeline mechanics, other clients, or recruiter tools.

### 6.1 Principal dashboard (lead)
- KPIs: running missions · pending-your-feedback · in-interview · hires done · closed (90d).
- Running missions: progress bar, shortlisted/interviewing/awaiting counts, "Review shortlist" CTA.
- Pending your feedback: candidate list → drill to shortlist; `[+]` per-item **Delegate** (assign reviewer).
- Interviewing: candidate + slot/round; `[+]` **Assign interviewer**.
- Recruitment completed (placements) + Closed missions last 90d (days-to-hire, hires).
- `[+]` Charts: aggregate **recruitment funnel** (Applied→Hired w/ stage conversion %) + **team progress** (candidates-in-pipeline bar per recruiter, interviews/offers/hires, "View desk" → that recruiter's dashboard).
- `[+]` Your hiring team card: members + "Invite colleague"; each member has own secure login.

### 6.2 Shortlist Review (drill-in)
Per-candidate shortlist / flag / comment (existing). "Back to dashboard".

### 6.3 [+] Delegation
Lead delegates per candidate: **shortlist feedback** (`review`) and **interviews** (`interview`) to team members. State `clAssign[candId]={review,interview}`.

### 6.4 [+] Client recruiter dashboard (each member)
Own "recruitment desk" (manages many missions/candidates):
- KPIs: my missions · candidates · in interview · offers · hires.
- My funnel chart (own missions).
- Missions I manage: per-mission progress, interview/offer/hired counts, status (Active/Closed).
- Delegated tasks: **Shortlist feedback requested** (shortlist/flag/comment) + **Interviews assigned** (Advance/Hold/Reject recommendation + notes + submit). Feedback `clIntFb[candId]={rec,text}`.

### 6.5 [+] Portal data
- Client team: `{id,name,role,email,color,lead}`; members own missions.
- Portal missions: `{id,title,owner,openings,filled,status:active|closed,closed,days,funnel{applied,screening,interview,review,offer,hired}}`.

## 7. [+] Delivery
Standalone offline HTML export (`Xperts4 Recruit (standalone).html`) — single self-contained file, all roles/dashboards/charts/delegation intact.
