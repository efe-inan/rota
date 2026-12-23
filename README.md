# Rota

**Rota** is a bilingual (**TR / EN**) multi-tenant B2B product feedback, public roadmap, and changelog SaaS built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, and **Supabase (PostgreSQL 17 + Auth + RLS)**.

It ships with a standalone, zero-React **Shadow DOM embed widget (`4.7 KB` gzipped)**, **SHA-256 hashed scoped API keys**, **SSRF-safe HMAC-SHA256 outgoing webhooks**, a **1-click live demo workspace**, and automated **Vitest + real-PostgreSQL RLS + Playwright E2E** test suites.

---

## Key Engineering Highlights

| Pillar | Implementation |
| --- | --- |
| **Multi-Tenant RLS & RBAC** | 13 PostgreSQL 17 tables with Row-Level Security enabled everywhere. `owner` / `admin` / `member` policies use non-exposed `private.*` `SECURITY DEFINER` helpers, `(select auth.uid())` initPlan caching, explicit `TO anon` / `TO authenticated` clauses, and `USING + WITH CHECK` on all `UPDATE`s. |
| **Standalone Shadow DOM SDK** | Pure TypeScript compiled with `esbuild` into `public/widget.js` (**12,529 bytes raw / 4,735 bytes gzipped**, CI-enforced `<= 15 KB`). Mounts inside an open Shadow Root with `:host { all: initial; }`, zero React runtime, inline `en`/`tr` dictionaries, CORS `allowed_origins` enforcement, and Postgres rate limiting. |
| **Scoped REST API Keys** | `rota_live_*` bearer tokens are hashed with SHA-256 before storage, displayed strictly once at creation, checked per scope (`feedback:read`, `feedback:write`, `changelog:read`, `changelog:write`), and rate-limited (`60 req/min`) via an atomic `service_role`-only PostgreSQL RPC. |
| **SSRF-Safe HMAC Webhooks** | Outbound deliveries sign raw JSON payloads with `X-Rota-Signature: t=...,v1=...` (HMAC-SHA256), enforce `https://`, resolve DNS and block IPv4 private/loopback/link-local/metadata (`169.254.169.254`), IPv6 local, and IPv4-mapped IPv6 (`::ffff:127.0.0.1`), disable redirects (`redirect: 'error'`), log responses (capped at 1 KB), and support manual retry. |
| **Zero-Friction Evaluation** | **1-Click Live Demo** signs into a seeded `Acme Cloud` workspace with a built-in HMAC-verifying webhook sink (`/api/demo/webhook-sink`) and reset button. `/playground` embeds the real `/widget.js` inside a simulated SaaS site with a live **CSS Stress Test** toggle proving Shadow DOM isolation. |
| **Bilingual TR / EN** | Typed dictionary parity enforced in CI, persisted via `NEXT_LOCALE` cookie without losing route context, and matched by `data-lang="en" \| "tr" \| "auto"` in the embed widget. |

---

## Architecture Overview

```text
Host SaaS Site ──<script src="/widget.js">──► Shadow DOM (#rota-widget-root, 4.7 KB gzip)
                                                  │ CORS allowlist + rate limit
                                                  ▼
Next.js 16 App Router (Server Actions + Route Handlers + Proxy)
  ├── /p/[projectSlug]              Public Portal (signed HttpOnly voter cookie)
  ├── /playground                   Simulated Host Site + CSS Stress Test
  ├── /app/[workspaceSlug]/*        Admin Dashboard (Feedback, Roadmap, Changelog,
  │                                 Widget Studio, Developers Console, Settings)
  ├── /api/v1/{feedback,changelog}  Scoped Bearer API (SHA-256 + 60/min)
  └── /api/demo/webhook-sink        Built-in HMAC-SHA256 Signature Verifier
                                                  │
                                                  ▼
Supabase PostgreSQL 17 (RLS + private.workspace_role + atomic vote trigger + rate_limits)
```

---

## Verification & Test Suites

| Command | What it verifies |
| --- | --- |
| `npm run lint` | ESLint across app, components, API routes, and tests |
| `npm run typecheck` | Strict TypeScript (`tsc --noEmit`) |
| `npm run build:widget` | Builds `public/widget.js` and fails if gzipped size `> 15,360` bytes |
| `npm run test` | Unit tests (i18n key parity, API keys, HMAC + SSRF, RBAC, XSS sanitizer, CORS/cookies, widget bundle budget) |
| `npm run test:rls` | Real PostgreSQL integration tests against Supabase (`anon`, `member`, `owner`, cross-tenant isolation, `vote_count` trigger, duplicate `23505`, `consume_rate_limit` permissions) |
| `npm run build` | Production Next.js 16 build |
| `npm run test:e2e` | Playwright E2E (bilingual persistence, full Demo → Feedback → Roadmap → Changelog → Signed Webhook `200 OK` flow, Playground CSS Stress Test + Shadow DOM widget submission) |

---

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and configure `NEXT_PUBLIC_APP_URL`, your Supabase project URL, publishable/anon key, service role key, `DEMO_USER_PASSWORD`, `VOTER_COOKIE_SECRET`, and `IP_HASH_SALT`.
3. Disable **Confirm email** in Supabase **Authentication → Providers → Email** so `/signup` establishes a session immediately without paid SMTP.
4. Apply the database migrations in order to your Supabase database:
   - `supabase/migrations/20261223000100_init_schema.sql`
   - `supabase/migrations/20261224000100_security_hardening.sql`
   - `supabase/migrations/20261224000200_deep_hardening.sql`
5. Build the standalone widget and start the dev server:
   ```bash
   npm run build:widget
   npm run dev
   ```

---

## Portfolio Note

Built by **Efe İnan** — designed as the flagship B2B SaaS engineering showcase for [efeinan.dev](https://efeinan.dev).
Runs entirely on **Vercel Free Tier** and **Supabase Free Tier**.
