# Rota — Product & Architecture Design Document

> **Status:** Ready for User Approval (Builder Check Completed)  
> **Date:** 2026-12-23  
> **Author:** Efe İnan (with Antigravity)  
> **Target Repo Location (post-approval):** `C:\Users\Efe\Desktop\Yazılım\Vibe Coding\rota` (design doc copy at `docs/superpowers/specs/2026-12-23-rota-design.md`)

---

## 1. Intent & The Why

**Rota** is a bilingual (**TR / EN**) B2B SaaS platform for software teams to collect user feedback, share a public product roadmap, publish changelogs, and embed a lightweight **Shadow DOM feedback & changelog widget** onto any external website with a single `<script>` tag.

### Why this project exists
This is Efe İnan's **#01 flagship portfolio project** on `efeinan.dev`, built specifically to convert Full-Stack & Product Engineer job applications (both Turkish tech companies and global remote roles) into strong offers.

Efe's existing portfolio already proves creative frontend craft, 3D WebGL, local-first PWA engineering, and client-side crypto—but lacks a single flagship B2B product proving **production multi-tenant backend & SDK engineering**:
- Multi-tenant PostgreSQL schema with strict Row-Level Security (RLS) and role-based access control (RBAC)
- Standalone, zero-framework, CSS-isolated embeddable browser SDK (`<15KB` gzipped) with CORS domain allowlisting and rate limiting
- Production developer-platform security primitives: **SHA-256 hashed scoped API keys** and **SSRF-safe HMAC-SHA256 signed outgoing webhooks** with delivery logs and retries
- Frictionless 30-second recruiter evaluation via **1-click live demo login** and an interactive **Widget Playground**

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
1. **Production Multi-Tenant SaaS:** Workspaces, projects, role-based team membership (`owner`, `admin`, `member`), and database-enforced RLS isolation.
2. **Three Integrated Product Modules:** Feedback Board (submit, vote, comment, status triage), Public Roadmap (`planned`, `in_progress`, `shipped`), and Changelog (Markdown releases with tags).
3. **Standalone Shadow DOM Widget (`widget.js`):** Pure TypeScript bundle with zero React runtime, `<15KB` gzipped, isolated styling via Shadow DOM, bilingual (`data-lang="en" | "tr" | "auto"`), validated against per-project `allowed_origins` and rate-limited.
4. **Developer Platform Security:** Scoped REST API keys (prefix + SHA-256 hash stored, plaintext shown once) and outgoing webhooks signed with HMAC-SHA256 (`X-Rota-Signature`), SSRF protection, delivery history, test event trigger, and manual retry.
5. **Zero-Friction Recruiter Demo:** 1-click sign-in into a rich seeded demo workspace + `/playground` host page demonstrating the live embedded widget + built-in HMAC-verifying demo webhook receiver (`/api/demo/webhook-sink`) so every feature works live with zero setup.
6. **Bilingual (TR / EN):** Full Turkish and English UI across marketing landing, admin workspace, public portal, widget, and demo workspace seed content.
7. **Automated Verification:** Vitest unit/integration tests + Playwright E2E tests + GitHub Actions CI + bundle-size gate on `widget.js`.

### Non-Goals
- **No mock billing / fake Stripe checkout:** Real engineering primitives (API keys, webhooks, RLS) signal far more seniority than fake pricing gates.
- **No WebSocket / Realtime presence sync:** Optimistic UI + Next.js cache revalidation delivers instant UX without Realtime reconnection complexity.
- **No paid external services (SMTP, Redis, S3, paid monitoring):** Everything must run cleanly on **Vercel Free Tier + Supabase Free Tier**. Team invites use shareable signed invite links rather than paid transactional email.
- **No rich block WYSIWYG editor:** Clean Markdown input with live preview and sanitized HTML rendering is faster, safer, and cleaner.
- **No custom domain CNAME routing:** Public portals live under `/p/[projectSlug]` rather than wildcard subdomains.

### Anti-Goals (Failure Conditions)
- **Recruiter signup wall:** If a Tech Lead must register, verify email, and populate empty tables before seeing the product work, the project fails its primary purpose.
- **Bloated or leaky embed widget:** If `widget.js` ships React, exceeds `15KB` gzipped, or lets host-page CSS break widget typography/colors (or vice versa), it fails as SDK engineering.
- **UI-only access control:** Checking roles only in React while leaving Supabase tables or API routes weakly protected fails security credibility.
- **Generic AI-slop aesthetic:** Purple neon gradients, emoji clutter, or cookie-cutter SaaS templates would undermine Efe's established craft bar from `efeinan.dev`.

---

## 3. Constraints & Environment

- **Runtime & Package Manager:** Node.js `v24.16.0`, `npm` `11.13.0` (verified locally).
- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript (strict) + Tailwind CSS v4.
- **Database & Auth:** Supabase PostgreSQL 17 + Supabase Auth (`@supabase/ssr`), EU region (`eu-central-1` or `eu-west-1`) on user's Supabase org (`wymglrafechvgqyendca`, currently 2 inactive projects—room for active free-tier project).
- **Widget Bundler:** Dedicated `esbuild` (or Vite library mode) build producing `public/widget.js` as an IIFE bundle (`<15KB` gzipped).
- **Hosting:** Vercel (auto-deployed from GitHub `efe-inan/rota`).
- **Accessibility & Craft:** WCAG 2.2 AA contrast, keyboard navigation, `Cmd+K` command palette, `prefers-reduced-motion` support.

---

## 4. Approaches Considered

1. **Approach 1 — Tight Core + Shadow DOM Widget (~10–14 days):** Multi-tenant RLS/RBAC, Feedback/Roadmap/Changelog, standalone `<15KB` Shadow DOM widget, bilingual TR/EN, 1-click demo, Vitest + Playwright CI. *Trade-off:* Fastest to ship, but lacks deeper backend security showcase (webhooks/API keys).
2. **Approach 2 — Tight Core + Shadow DOM Widget + Developer Platform Security (CHOSEN, without mock billing):** Everything in Approach 1 plus SHA-256 hashed scoped API keys, SSRF-safe HMAC-SHA256 signed outgoing webhooks, delivery logs, retry, and a built-in demo webhook echo verifier. *Trade-off:* Adds ~2–3 days of focused backend work and test surface, but dramatically elevates backend/security credibility in Full-Stack & Product Engineer interviews.
3. **Approach 3 — Tight Core + Supabase Realtime:** Approach 1 plus live WebSocket sync and active presence. *Trade-off:* Flashy in live demos, but adds Realtime RLS/reconnection fragility with less backend engineering signal than Approach 2.

**Decision:** **Approach 2 (without mock billing)** — maximizes hiring signal per day spent, plays directly to Efe's AI-assisted rapid shipping workflow, and keeps every single feature genuinely testable by a recruiter in under 60 seconds.

---

## 5. Product Surface & User Flows

### 5.1 Routes Overview
- `/` — Marketing landing page (bilingual TR/EN) with concise architecture highlights, **1-Click Live Demo** CTA, and link to **Widget Playground**.
- `/login`, `/signup`, `/invite/[token]` — Standard Supabase Auth (Email + Password) + invite acceptance + **1-Click Demo Login** button. *(Architectural call: Supabase Auth email confirmation is disabled so `/signup` immediately establishes a session and routes straight to workspace onboarding or invite acceptance, avoiding Supabase Free Tier's 2-emails/hour SMTP cap. Password-reset emails are intentionally out of scope for v1.)*
- `/playground` — Interactive host-page simulator: a realistic mock SaaS website embedding the real `/widget.js` with controls to switch `data-lang` (`en`/`tr`), accent color, position (`bottom-right`/`bottom-left`), and toggle a **Host CSS Stress Test** (aggressive global `* { font-family: Comic Sans; color: red !important; }` rules) proving Shadow DOM isolation.
- `/p/[projectSlug]` — Public Customer Portal for any project:
  - Tabs: **Feedback** (list, search, category/status filters, sort by top/newest, submit new item, upvote, view comments), **Roadmap** (3 columns: `Planned`, `In Progress`, `Shipped`), **Changelog** (published Markdown releases chronologically).
  - Public voting & submission rules:
    - Logged-in users vote/submit under their user account (`voter_user_id`).
    - Anonymous public visitors can vote and submit feedback using a browser-generated `voter_fingerprint` stored in an `HttpOnly` cookie (issued by the API route) so visitors can interact immediately without creating an account, while preventing duplicate votes per item.
    - Commenting on the public portal requires sign-in (or demo login) to prevent spam; workspace members' comments display an `Official` / `Ekip` badge.
- `/app` — Redirects to the user's first workspace (or workspace onboarding if none).
- `/app/[workspaceSlug]` — Admin Dashboard shell (sidebar + top bar with workspace switcher, language toggle `TR/EN`, and `Cmd+K` command palette). *(Architectural call: Each workspace automatically owns **1 primary project** in the v1 UI, keeping admin routes clean at `/app/[workspaceSlug]/*` while preserving the normalized `workspaces` 1:N `projects` relation in PostgreSQL for multi-project extensibility. Users can create and switch between multiple workspaces.)*
  - `/app/[workspaceSlug]/feedback` — Triage table/list, bulk/quick status transitions (`open` → `planned` → `in_progress` → `shipped` → `closed`), category assignment, search/filter synced to URL query params, optimistic updates, side-drawer detail view with official comments.
  - `/app/[workspaceSlug]/roadmap` — 3-column Roadmap view (`Planned`, `In Progress`, `Shipped`) with quick status move actions (accessible buttons/menus + optional drag-and-drop).
  - `/app/[workspaceSlug]/changelog` — List of draft/published entries + Markdown editor with live sanitized preview, version tag (`v1.4.0`), release label (`new` / `improved` / `fixed`), and Publish action (triggers `changelog.published` webhook).
  - `/app/[workspaceSlug]/widget` — Widget Studio: live preview, accent color picker, theme (`light`/`dark`/`auto`), default language (`en`/`tr`/`auto`), position, `allowed_origins` list (e.g. `https://example.com`, `http://localhost:3000`), and 1-click copyable `<script>` snippet.
  - `/app/[workspaceSlug]/developers` —
    - **API Keys tab:** Create scoped key (`feedback:read`, `feedback:write`, `changelog:read`, `changelog:write`), copy plaintext once from modal, view active/revoked keys (prefix, scopes, last used), revoke key.
    - **Webhooks tab:** Register HTTPS endpoint, select subscribed events (`feedback.created`, `feedback.status_changed`, `changelog.published`), reveal/copy signing secret (`whsec_...`), toggle active/disabled, click **Send Test Event**, inspect **Delivery Logs** (event, status code, duration ms, signature header, request/response preview), and click **Retry** on any delivery.
  - `/app/[workspaceSlug]/settings` — Workspace details, project settings (public slug, project name), member list, role changes (`owner`/`admin`/`member`), and shareable invite links.

### 5.2 Bilingual Strategy (TR / EN)
- **Locale detection & persistence:** `NEXT_LOCALE` cookie (`en` | `tr`, default `en`, toggleable anywhere in header without losing current route).
- **UI Chrome:** 100% translated via typed dictionary modules (`src/i18n/en.ts`, `src/i18n/tr.ts`) with TypeScript compile-time key parity.
- **User-authored content:** Feedback titles/bodies, comments, and changelog entries are stored as single text strings authored in whichever language the user writes.
- **Seeded Demo Workspace:** Pre-populated with clean, realistic software-product items (with a note/mix demonstrating bilingual readiness—defaulting to crisp English product data, while all UI chrome, statuses, roadmap headers, and widget labels switch seamlessly between TR and EN).
- **Widget (`widget.js`):** Bundles both `en` and `tr` micro-dictionaries inline (adds `<1KB`); respects `data-lang="tr" | "en" | "auto"` (where `auto` inspects `navigator.language`).

---

## 6. Data Model & PostgreSQL RLS Design

All tables live in `public` schema with `uuid` primary keys (`gen_random_uuid()`), `timestamptz` audit columns, explicit foreign key indexes, and **Row-Level Security enabled on every table**.

### Core Tables
1. `profiles` (`id uuid PK references auth.users`, `full_name text`, `avatar_url text`, `is_demo boolean default false`, `created_at`)
2. `workspaces` (`id uuid PK`, `name text`, `slug text unique`, `is_demo boolean default false`, `created_at`)
3. `workspace_members` (`workspace_id uuid`, `user_id uuid`, `role text check (role in ('owner','admin','member'))`, `created_at`, PK `(workspace_id, user_id)`)
4. `workspace_invites` (`id uuid PK`, `workspace_id uuid`, `role text check (role in ('admin','member'))`, `token_hash text unique`, `expires_at timestamptz`, `accepted_by uuid null`, `created_by uuid`, `created_at`)
5. `projects` (`id uuid PK`, `workspace_id uuid`, `name text`, `slug text unique`, `public_key text unique`, `widget_config jsonb`, `allowed_origins text[]`, `created_at`)
6. `feedback_items` (`id uuid PK`, `project_id uuid`, `title text`, `description text`, `status text check (status in ('open','planned','in_progress','shipped','closed'))`, `category text check (category in ('feature','bug','improvement','integration'))`, `vote_count int default 0`, `author_user_id uuid null`, `author_name text null`, `author_email text null`, `source text check (source in ('portal','widget','admin','api'))`, `created_at`, `updated_at`)
7. `feedback_votes` (`id uuid PK`, `feedback_id uuid`, `user_id uuid null`, `voter_hash text null`, `created_at`, partial unique indexes: `(feedback_id, user_id) WHERE user_id IS NOT NULL` and `(feedback_id, voter_hash) WHERE voter_hash IS NOT NULL`). A Postgres trigger atomically increments/decrements `feedback_items.vote_count` on insert/delete.
8. `feedback_comments` (`id uuid PK`, `feedback_id uuid`, `author_user_id uuid`, `body text`, `is_official boolean default false`, `created_at`)
9. `changelog_entries` (`id uuid PK`, `project_id uuid`, `title text`, `version text null`, `label text check (label in ('new','improved','fixed'))`, `body_md text`, `status text check (status in ('draft','published'))`, `published_at timestamptz null`, `author_user_id uuid`, `created_at`, `updated_at`)
10. `api_keys` (`id uuid PK`, `workspace_id uuid`, `project_id uuid`, `name text`, `key_prefix text`, `key_hash text unique`, `scopes text[]`, `last_used_at timestamptz null`, `revoked_at timestamptz null`, `created_by uuid`, `created_at`)
11. `webhooks` (`id uuid PK`, `workspace_id uuid`, `project_id uuid`, `url text`, `secret text`, `events text[]`, `is_active boolean default true`, `is_demo_sink boolean default false`, `created_at`)
12. `webhook_deliveries` (`id uuid PK`, `webhook_id uuid`, `event_type text`, `payload jsonb`, `signature text`, `status_code int null`, `response_body text null`, `duration_ms int null`, `success boolean`, `attempt int default 1`, `created_at`)
13. `rate_limits` (`bucket_key text PK`, `count int`, `reset_at timestamptz`) — accessed via an atomic `SECURITY DEFINER` Postgres function `check_rate_limit(p_key text, p_limit int, p_window_seconds int)` so serverless Vercel functions enforce accurate sliding/fixed-window rate limits with zero external Redis.

### RLS & Authorization Matrix
- Helper function `public.workspace_role(p_workspace_id uuid)` (`STABLE`, `SECURITY DEFINER`, `SET search_path = ''`) reads `workspace_members` using `(select auth.uid())` for Postgres initPlan caching.
- **Public Read (`anon` + `authenticated`):** Allowed on `projects` (non-sensitive columns via dedicated public view or scoped policy), `feedback_items`, `feedback_comments`, and `changelog_entries WHERE status = 'published'`.
- **Workspace Members (`member`+):** Can read all workspace data including draft changelogs, triage feedback status, post official comments, and draft/publish changelogs.
- **Workspace Admins (`admin`, `owner`):** Everything `member` can do + configure widget settings/origins + manage API keys, webhooks, and team invites.
- **Workspace Owners (`owner`):** Everything `admin` can do + change member roles + remove admins + delete workspace.
- **API Keys & Webhooks tables:** Strictly readable/writable only by `admin`/`owner` via RLS; public REST API & Widget routes verify keys/origins server-side using the Supabase Service Role client inside Next.js Route Handlers with explicit tenant scoping.

---

## 7. Security, API & Widget Architecture

### 7.1 Standalone Shadow DOM Widget (`public/widget.js`)
- Source in `widget/src/` (pure TypeScript, zero React, zero runtime dependencies).
- Compiled via `esbuild` into `public/widget.js` (IIFE). **CI fails if gzipped size > 15KB.**
- Embed snippet:
  ```html
  <script
    src="https://YOUR_DOMAIN/widget.js"
    data-project-key="proj_pub_xxxxx"
    data-lang="auto"
    data-position="bottom-right"
    defer
  ></script>
  ```
- Creates a `<div id="rota-widget-root">` and attaches `attachShadow({ mode: 'open' })` with an internal `<style>` block (using `:host { all: initial; }` reset so host CSS cannot bleed in, and widget CSS cannot leak out).
- Fetches project config & latest 5 published changelog items from `GET /api/v1/widget/bootstrap?projectKey=...` and submits feedback to `POST /api/v1/widget/feedback`.
- **CORS & Origin Enforcement:** Server validates the `Origin` header against `projects.allowed_origins` (supporting exact origins; empty list denies cross-origin requests except same-origin `/playground`).
- **Rate Limiting:** `POST /api/v1/widget/feedback` rate-limited per `(project_id, hashed_ip)` (e.g., 10 requests / 10 minutes).

### 7.2 Scoped Public REST API (`/api/v1/*`)
- Endpoints:
  - `GET /api/v1/feedback` (`feedback:read`)
  - `POST /api/v1/feedback` (`feedback:write`)
  - `GET /api/v1/changelog` (`changelog:read`)
  - `POST /api/v1/changelog` (`changelog:write`)
- Auth: `Authorization: Bearer rota_live_<random32bytesBase64Url>`.
- Verification: Server hashes bearer token with `SHA-256`, looks up `api_keys` where `revoked_at IS NULL`, checks required scope, updates `last_used_at` (throttled/fire-and-forget), enforces rate limit (`60 req / min` per key), and scopes all DB queries strictly to `api_key.project_id`.

### 7.3 Outgoing Webhooks & SSRF Protection
- Events emitted: `feedback.created`, `feedback.status_changed`, `changelog.published`, `webhook.test`.
- **Signature Format:**
  - Timestamp `t = Math.floor(Date.now() / 1000)`
  - `v1 = HMAC_SHA256(secret, "${t}.${rawJsonBody}")`
  - Header: `X-Rota-Signature: t=${t},v1=${v1}`, plus `X-Rota-Event`, `X-Rota-Delivery-Id`.
- **SSRF Protection:** Before any outbound webhook fetch:
  - Require `https://` scheme (except internal same-app demo sink route).
  - Resolve DNS (`dns.lookup` with `{ all: true }`) and reject all IPv4/IPv6 private, loopback, link-local, multicast, and cloud metadata ranges (`127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, `::1`, `fc00::/7`, `fe80::/10`).
  - Enforce `5s` timeout, disable automatic redirects (`redirect: 'error'`), cap stored response body to 1KB.
- **Built-in Demo Webhook Sink (`/api/demo/webhook-sink`):**
  - Verifies the incoming `X-Rota-Signature` using the demo webhook's secret and timestamp tolerance (`±5 min`), returning `200 OK` with `{ verified: true, event, timestamp }`.
  - Allows recruiters in the demo workspace to trigger real signed deliveries and inspect verified `200 OK` logs immediately without external tools.

### 7.4 Demo Account Guardrails
- Dedicated seeded demo user (`demo@rota.app`) and workspace (`acme-cloud`) flagged `is_demo = true`.
- **1-Click Demo Login (`POST /api/auth/demo`):** Signs into the demo user on the server (using server-only env credential `DEMO_USER_PASSWORD`, never exposed in client bundle) and sets session cookies.
- **Guardrails in Demo Workspace:**
  - Cannot delete the demo workspace, change demo user credentials, or remove the demo owner.
  - Outgoing webhooks in the demo workspace are restricted to the built-in `/api/demo/webhook-sink` endpoint (preventing abuse of the live deployment as an SSRF/spam relay).
  - Includes a "Reset Demo Data" button (or scheduled/on-demand idempotent seed action) so the demo stays clean.

---

## 8. Visual Direction & UX Principles

- **Aesthetic:** Crisp, restrained editorial B2B software inspired by Linear / Stripe / Vercel — warm neutral paper/slate surfaces (`#fafaf9` light, `#0c0c0e` dark or clean light-first with crisp dark option—builder decides dark-mode toggle scope, default crisp light mode with high-contrast ink `#111113` and a single confident accent color).
- **Typography:** Clean geometric sans (`Geist` or `Plus Jakarta Sans`) paired with `JetBrains Mono` for API keys, webhook signatures, version badges, and `<script>` snippets.
- **Tactile Product Details:**
  - `Cmd+K` / `Ctrl+K` quick-jump command palette across admin views and feedback items.
  - Optimistic upvote and status transitions with rollback + toast on failure.
  - Explicit empty states, skeleton loaders, and inline validation messages in both TR and EN.

---

## 9. Testing, CI & Portfolio Verification

*(Architectural call: Keep GitHub Actions CI fast and Docker-free using pure TypeScript unit tests + widget bundle-size assertions, paired with a dedicated real-PostgreSQL RLS/trigger verification suite runnable against Supabase.)*

1. **Vitest Unit Tests (`npm run test` — runs in GitHub Actions CI, zero Docker required):**
   - HMAC-SHA256 signature generation & verification (including replay-window tolerance)
   - API key generation, SHA-256 hashing, prefix formatting, scope authorization
   - SSRF validator (IPv4 private, IPv6 loopback, metadata `169.254.169.254`, HTTP rejection)
   - Application-layer RBAC permission matrix & rate-limit header/window calculations
   - Markdown sanitizer XSS tests
   - Widget bundle size budget check (`gzipSync(widgetJs).length <= 15 * 1024`)
2. **Real PostgreSQL RLS & SQL Integration Tests (`npm run test:rls`):**
   - Runs against the Supabase Postgres database using distinct `anon`, `member`, `admin`, `owner`, and cross-tenant user sessions to prove tenant isolation, RLS policy enforcement, atomic `vote_count` triggers, and the `check_rate_limit()` SQL function. Executed locally/pre-deploy (and optionally in CI when test secrets are configured).
3. **Playwright E2E Tests (`npm run test:e2e`):**
   - 1-click demo login → navigate to Feedback → create item → move status on Roadmap → publish Changelog entry → verify signed `200 OK` delivery in Webhook Logs
   - Open `/playground` → toggle CSS Stress Test → open Shadow DOM widget → submit feedback → verify item appears in admin inbox
   - Language switch `EN` ↔ `TR` persistence across reload
4. **GitHub Actions CI (`.github/workflows/ci.yml`):**
   - `npm run lint` → `npm run typecheck` → `npm run build:widget` (+ `<15KB` gzip size assertion) → `npm run test` → `npm run build`

---

## 10. What's Left to the Builder

- Exact directory layout under `src/` and `widget/`
- Exact SQL migration file organization under `supabase/migrations/`
- Exact Tailwind CSS v4 design tokens and component decomposition
- Exact demo seed dataset (product name, 8–10 realistic feedback items, 3–4 changelog entries, sample comments)
- Exact Markdown rendering library choice (e.g., `marked` + `DOMPurify` or `remark` + `rehype-sanitize`)

