# Rota

**Bilingual (TR / EN) multi-tenant B2B product feedback, public roadmap, and changelog SaaS.**

**Live Demo:** [rota-efeinandev.vercel.app](https://rota-efeinandev.vercel.app) · **Public Portal:** [/p/acme-cloud](https://rota-efeinandev.vercel.app/p/acme-cloud) · **Widget Playground:** [/playground](https://rota-efeinandev.vercel.app/playground)

Built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, and **Supabase (PostgreSQL 17 + Auth + RLS)**. Designed as a production-grade engineering showcase running entirely on **Vercel Free Tier** and **Supabase Free Tier** — with zero mock billing, zero fake APIs, and real database-enforced tenant isolation.

`Next.js 16` · `React 19` · `TypeScript` · `Tailwind CSS v4` · `PostgreSQL 17 + RLS` · `Shadow DOM SDK (4.7 KB gzip)` · `Lighthouse 100/100/100/100`

---

## Evaluate in 60 Seconds

Every surface is designed to be tested live without creating an account or touching SMTP:

| Flow | Route | What to try |
| --- | --- | --- |
| **1-Click Live Demo** | [`/`](https://rota-efeinandev.vercel.app) → **Try Live Demo** | Signs straight into the seeded `Acme Cloud` workspace (Feedback Inbox, Roadmap, Changelog Studio, Widget Studio, Developers Console, Team Settings) with a built-in reset button. |
| **Public Customer Portal** | [`/p/acme-cloud`](https://rota-efeinandev.vercel.app/p/acme-cloud) | Browse, search, filter by status/category, upvote anonymously via signed `HttpOnly` voter cookies, inspect the public roadmap, and read sanitized Markdown release notes. |
| **Widget Playground** | [`/playground`](https://rota-efeinandev.vercel.app/playground) | Loads the real compiled `/widget.js` inside a simulated customer SaaS site. Toggle **Host CSS Stress Test** (`Comic Sans`, red text, `border-radius: 0` targeting `#rota-widget-root`) to verify Shadow DOM isolation live. |
| **Scoped REST API** | `/api/v1/feedback`, `/api/v1/changelog` | Create a `rota_live_*` key in **Developers → API Keys** and call the endpoints with `Authorization: Bearer <key>`. |
| **Signed Webhook Verifier** | `/api/demo/webhook-sink` | Trigger a test event or publish a changelog entry in the demo workspace and inspect the verified `200 OK` HMAC-SHA256 delivery log, signature header, payload, and manual retry flow. |

---

## Engineering & Security Architecture

| Pillar | Implementation Details |
| --- | --- |
| **Multi-Tenant RLS & RBAC** | 13 PostgreSQL 17 tables with Row-Level Security enabled everywhere. `owner`, `admin`, and `member` policies rely on non-exposed `private.*` `SECURITY DEFINER` helpers, `(select auth.uid())` initPlan caching, composite tenant foreign keys (`(workspace_id, project_id)`), and column-level `SELECT`/`INSERT`/`UPDATE` grants blocking `webhooks.secret`, `feedback_items.author_email`, forged `vote_count`, and `profiles.is_demo` tampering. |
| **Zero-React Shadow DOM SDK** | Pure TypeScript compiled with `esbuild` into `public/widget.js` (**12,529 bytes raw / 4,735 bytes gzipped**, CI-enforced `<= 15,360` bytes). Mounts inside an open Shadow Root with `:host { all: initial; }`, inline `en`/`tr` micro-dictionaries, `data-api-base` protocol validation, `aria-live` status updates, Escape focus restoration, CORS `allowed_origins` enforcement, and Postgres rate limiting. |
| **SHA-256 Scoped API Keys** | `rota_live_*` bearer tokens are hashed with SHA-256 before storage, shown strictly once at creation, verified per scope (`feedback:read`, `feedback:write`, `changelog:read`, `changelog:write`), and rate-limited (`60 req/min`) through an atomic `service_role`-only PostgreSQL RPC (`consume_rate_limit`). |
| **IP-Pinned SSRF-Safe Webhooks** | Outbound deliveries sign raw JSON bodies with `X-Rota-Signature: t=...,v1=...` (HMAC-SHA256), enforce `https://`, resolve DNS to block private/loopback/link-local/metadata (`169.254.169.254`) and IPv4-mapped IPv6 targets, pin the resolved IP via a custom `node:https` lookup supporting Node 20+/22/24 `autoSelectFamily` (`all: true`), enforce a hard request timeout (`hardTimer` + `AbortSignal.timeout`), cap response reading at 1 KB with UTF-8 safe truncation, and log retryable deliveries. |
| **Hardened HTTP Headers** | Production CSP (without `'unsafe-eval'`), HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Permissions-Policy`, `poweredByHeader: false`, `Referrer-Policy: no-referrer` on `/invite/:path*`, and `Cross-Origin-Resource-Policy: cross-origin` on `/widget.js` and `/api/v1/widget/:path*`. |
| **Demo Guardrails & Auth Safety** | Demo accounts (`is_demo`) are blocked server-side from creating persistent workspaces (`/onboarding`), accepting private invites, modifying the demo owner role, or targeting external webhook URLs. Demo resets run single-flight and restore workspace name, project settings, widget config, and seed data. |
| **Bilingual TR / EN & Dark Mode** | Complete typed `en`/`tr` dictionary parity enforced in unit tests, persisted via `NEXT_LOCALE` cookie without losing route context, paired with FOUC-free cookie-backed dark mode (`NEXT_THEME`). |

---

## System Architecture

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
Supabase PostgreSQL 17 (RLS + composite FKs + column grants + atomic vote trigger + rate_limits)
```

---

## Measured Performance & Verification

### Lighthouse Scores (Production Build)

Measured with headless Chromium against `next start`:

| Route | Performance | Accessibility | Best Practices | SEO | LCP | TBT | CLS |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `/` | **100** | **100** | **100** | **100** | `0.8 s` | `10 ms` | `0` |
| `/p/acme-cloud` | **100** | **100** | **100** | **100** | `0.6 s` | `10 ms` | `0` |
| `/playground` | **100** | **100** | **100** | **100** | `0.6 s` | `20 ms` | `0` |

### Automated Quality Gates

| Command | Verified coverage |
| --- | --- |
| `npm run lint` | ESLint across app, components, API routes, and tests (`0` errors, `0` warnings) |
| `npm run typecheck` | Strict TypeScript (`tsc --noEmit`, `0` errors) |
| `npm run build:widget` | Compiles `public/widget.js` and fails if gzipped size `> 15,360` bytes (`4,735` bytes) |
| `npm run test` | **21/21** Vitest unit tests (i18n parity, API keys, HMAC + SSRF + Node 20+ pinned lookup, RBAC, XSS sanitizer, CORS/cookies, theme, widget bundle budget) |
| `npm run test:rls` | **8/8** real PostgreSQL integration tests against Supabase (`anon`, `member`, `owner`, cross-tenant FK isolation, forged `vote_count`, `is_demo` tampering, `webhooks.secret` read revocation, atomic vote trigger, `consume_rate_limit` permissions) |
| `npm run build` | Production Next.js 16 build (`26/26` routes, including `/robots.txt` and `/sitemap.xml`) |
| `npm run test:e2e` | **5/5** Playwright E2E tests (TR/EN reload persistence, dark mode + footer links, Demo → Feedback → Roadmap → Changelog → verified `200 OK` webhook → real Bearer `/api/v1/feedback` `200 OK`, `375px` mobile landing + `/app/[slug]` redirect + `/p/<missing>` HTTP `404`, Playground CSS Stress Test + Shadow DOM submission) |

---

## Local Setup & Deployment (Vercel + Supabase Free Tier)

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and set all 7 variables:

- `NEXT_PUBLIC_APP_URL` — e.g. `http://localhost:3000` (or your Vercel production URL)
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `DEMO_USER_PASSWORD`
- `VOTER_COOKIE_SECRET` (random string, at least 16 characters)
- `IP_HASH_SALT` (random string)

### 3. Configure Supabase & apply migrations

1. In Supabase **Authentication → Providers → Email**, disable **Confirm email** so `/signup` establishes a session immediately without paid SMTP.
2. Apply all 3 SQL migrations in order:
   1. `supabase/migrations/20261223000100_init_schema.sql`
   2. `supabase/migrations/20261224000100_security_hardening.sql`
   3. `supabase/migrations/20261224000200_deep_hardening.sql`

### 4. Run locally

```bash
npm run build:widget
npm run dev
```

### 5. Deploy to Vercel Free Tier

1. Import `efe-inan/rota` at [vercel.com/new](https://vercel.com/new).
2. Add the same 7 environment variables above (set `NEXT_PUBLIC_APP_URL` to your deployed `https://...` URL).
3. Deploy — `npm run build` automatically runs `npm run build:widget && next build`.

---

## Author

Built by **Efe İnan** — Full-Stack / Product Engineer.

- Portfolio: [efeinan.dev](https://efeinan.dev)
- GitHub: [github.com/efe-inan](https://github.com/efe-inan)
