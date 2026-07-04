# Xperts⁴ Recruit — Developer Handoff

A design-handoff prototype for an **AI-powered, international recruitment ATS**. The interactive mockup lives in `Xperts4 Recruit.dc.html`. This document maps the 40-page functional spec (`uploads/detailed_modules_specs.md`) to what is **designed in the prototype** vs. what is **backend / build-only** for Claude Code.

---

## 1. What the prototype covers (build the UI from this)

| Spec module | Prototype surface |
|---|---|
| **M1.3** Candidate Profile management | **Candidate Profile** screen — header, completeness score, experience, skills, documents + **CV version history**, comms log |
| **M1.1/1.2** Mass CV import & parsing | **Import CVs → Upload** tab — drag-drop, batch stats, per-file states |
| **M6.1 / M4.5** API & connected-source import | **Import CVs → Connected sources** tab (LinkedIn/Indeed/Bayt/email/HRIS auto-import) + **API access** tab (REST endpoints, key, webhooks, curl example) |
| **M1.4** Deduplication | **Import CVs** → dedup review card (side-by-side field compare, confidence %, merge / keep-separate) |
| **M3.1** AI email generation | **AI email composer** modal (tone switch: Warm / Formal / Direct, regenerate, editable body) |
| **M3.2** Chatbot pre-screen | Profile → **AI pre-screen** Q&A panel |
| **M3.3** AI video interview | Profile → **AI video interview** scorecard (per-dimension scores) |
| **M2.2** Interview scorecards | Profile → **Interview scorecards** — multi-interviewer human ratings + recommendation synthesis (Strong hire / Hire / No hire) |
| **M2.1/2.3** Internal collaboration | Profile → **Team notes** — recruiter-only comment thread with @mentions (clients never see it) |
| **M3.4 / 5.x** Matching & discovery | **AI Sourcing** screen — NL query, ranked recommendations, match breakdown, risk flags; **match explainability** ("Why N?") on every pipeline card |
| **M4.4** Application tracking | **Pipeline** screen — Kanban (drag-drop) + Table, 6 stages, filters |
| **M2.2** Feedback / client review | **Client Review** portal (external, comment + shortlist/flag), reached via *Preview client portal* from a client record |
| **M2.x** Client relationship mgmt | **Clients** screen (internal) — company list → client detail with missions, primary contact, portal access |
| **M4.1/4.2** JD builder & job distribution | **Jobs** screen — job list (Published / Pending approval / Draft), AI-drafted JD (summary, responsibilities, requirements, benefits), multi-channel distribution toggles (LinkedIn/Indeed/Glassdoor/Bayt/site) + approval workflow stepper |
| **M5.3** Saved searches & alerts | **Saved searches** screen — saved queries with filter chips, match counts, new-match badges, per-search alert frequency (Instant/Daily/Weekly/Off) + recent-alerts feed |
| **M8 / IAM** Security, privacy, audit | **Settings** screen — 6 tabs: **Roles & users** (5 roles, **users list + invite**, permission matrix), **Integrations** (HRIS connectors — Workday / SuccessFactors / BambooHR — + REST API key & webhooks), **Notifications** (per-event app/email/SMS matrix + quiet hours), **Data privacy · GDPR** (consent stats, RTBF/access/export request queue, retention policy), **Audit log**, **Security** (encryption, SSO/MFA, access control, backup/DR) |
| **CRUD** Create / edit records | **Modal forms** — New/Edit **candidate** (adds to current mission), New **job** (saved as draft), New/Edit **saved search**. All persist to in-memory state during the session. |ue, retention policy), **Audit log**, **Security** (encryption, SSO/MFA, access control, backup/DR) |
| **M7.1** Exec dashboard & KPIs | **Dashboard** — 3 role-scoped views via toggle: **Recruiter** (individual), **Manager** (own team), **Director** (global aggregate) |

Cross-cutting design: light/dark theming (CSS vars), Inter type, reusable component set (see §4), full RTL mirroring for Arabic, mobile/responsive frame, freelancer-mode variant.

---

## 2. What is backend / build-only (NOT in the mockup — implement from the spec)

These have little or no design surface; build directly from the spec sections noted.

- **M1.2** CV parsing internals — OCR, NER, normalization, skills taxonomy mapping.
- **M1.4** Dedup *algorithms* — email/phone/name fuzzy matching, confidence scoring (UI shows the result only).
- **M2.4/2.5** Real-time chat infra, workflow engine, notification delivery, collaboration analytics. *(Candidate-level comment threads + @mentions ARE designed on the profile; build the realtime/notification backend.)*
- **M3.1–3.5** AI model serving, A/B testing, performance monitoring (UI consumes outputs only).
- **M4.1–4.2/4.5** Multi-channel job-board distribution *runtime* and posting analytics. *(The JD builder, distribution toggles and approval workflow ARE now designed on the **Jobs** screen; build the board connectors + analytics behind them.)*
- **M5.x** Search engine internals (semantic/boolean). *(Saved-search management + alert frequency UI are now designed on the **Saved searches** screen; build the matching/alert-delivery pipeline behind them.)*
- **M6** Integration & API layer — REST gateway *internals*, HRIS/job-board connector *backends*, sync engine, webhook *delivery*. *(The recruiter/integrator-facing surface — connected-source list, **HRIS connect/disconnect cards (Settings → Integrations)**, API key + webhook config — is now designed; build the connector backends behind it.)*, API keys, endpoint reference, webhook config — IS now designed on the Import CVs screen; build the runtime behind it.)*
- **M7.2–7.5** Predictive analytics, custom report builder, market intelligence.
- **M8** All Security/Compliance *runtime* — encryption, GDPR rights processing, IAM/RBAC enforcement, audit capture, DLP/backup. *(The admin-facing surface — roles & permission matrix, GDPR request queue, retention policy, audit trail, security posture — IS now designed on the **Settings** screen; build the enforcement + processing behind it.)*

---

## 3. Core data model (as reflected in the UI)

- **Candidate** lives in a **global talent pool**, independent of any mission. Fields used: name, role, country (+flag), location, **visa/work-authorization** (`GCC National` / `Visa: Sponsored` / `Work permit: EU` / `Requires sponsorship` / `Citizen`), expected salary + **local currency code** (AED/SAR/EUR/USD), skills[], experience[], availability, documents[].
- **Mission** = a client mandate. Fields: title, client, country (+flag), location, fee + currency, openings, filled.
- **Attachment** (join): a candidate ↔ mission relationship carrying an **independent pipeline stage per mission** and a **match score**. One candidate can be on several missions at different stages simultaneously.
- **Pipeline stages** (ordered): `New → Screening → Interview → Client Review → Offer → Hired`.
- **Match score** is per candidate-per-mission, with a breakdown (Skills / Experience / Location & mobility / Compensation) — see AI Sourcing & the "Why N?" popover.

---

## 4. Reusable component inventory

Named components used across every screen (see the in-app **Component library** screen for live states):

`Button` (primary / secondary / ghost / danger / disabled) · `VisaPill` · `StageBadge` · `Tag` / `SkillTag` / `CountryTag` · `MatchScore` (+ AI breakdown popover) · `Avatar` (monogram, 4 sizes) · `Card` · `TableRow` · `SideNav` · `TopBar` (search, language switcher, AI copilot, theme, notifications, user) · `EmptyState` · `SkeletonLoader` · `AIChip` (gradient) · `Toast`.

AI elements share one visual language: gradient `linear-gradient(135deg,#5B8CDB,#7C63D6)` + sparkle icon.

### Color tokens (theme-aware CSS vars)
`--brand #5B8CDB` · `--brand-deep #1C3F6E` · `--bg` · `--surface` · `--surface-2/3` · `--border` · `--text / -2 / -3`. Dark mode overrides all. Type: **Inter**.

---

## 5. Screens & routing (prototype state → routes to build)

`dashboard` · `sourcing` (AI Sourcing) · `pool` (Talent Pool) · `saved` (Saved searches & alerts) · `pipeline` (Missions, Kanban/Table) · `jobs` (Jobs / JD builder) · `profile` · `import` · `clients` (internal client management) · `client` (external portal — reached only via *Preview client portal*) · `settings` (roles/privacy/audit/security) · `mobile` (responsive reference) · `designsystem` (component library).

**Clients vs. client portal — keep these distinct in the build:** `clients` is the recruiter-only management screen (company records, their missions, contacts). `client` is the external-facing portal the *client* logs into. The recruiter reaches the portal only through a labelled *Preview client portal* action; the portal shows a persistent "preview" banner. The external portal must never expose internal pipeline mechanics, other clients' data, or recruiter controls.

Role/variant behavior: **3 internal tiers** — **Recruiter** (own desk), **Manager** (own team, team-scoped KPIs + workload), **Director** (global aggregate: fees by country, leaderboard) — plus **Freelancer** (single-user, no team hierarchy, Billing replaces the role toggle). In production these are **permission-driven**, not a user-facing toggle (the toggle here is for demo/preview). Client portal is external-only and must never expose internal pipeline mechanics, other clients' data, or recruiter controls.

---

## 6. Notes for implementation

- All interactions in the mockup are front-end stubs (drag-drop, filters, theme, AI email, dedup actions, attach-to-mission). Wire these to the M1–M8 services above.
- Currency/visa/flags are first-class — keep them in the data model, not as display strings.
- Localization: copy stays English in the mockup; production strings localize, and the app must support RTL (Arabic) — the layout already mirrors via `dir`.
