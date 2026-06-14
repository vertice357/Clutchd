# Ops Control — Build Plan (Simplified Stack)

Tactical event management platform + tactical social feed. Replacement for PractiScore focused on USPSA, IDPA, 2-GUN, 3-GUN, PCSL, STEEL, UML. Three roles: **Event Owner**, **Admin**, **Competitor**. Mobile-first, dashboard-rich, tactical UI aesthetic.

---

## Simplification Rationale

The original stack carried several libraries whose jobs are already done by Next.js 15 App Router:

| Removed | Replaced by |
|---|---|
| TanStack Query | RSC data fetching + `revalidatePath` / `revalidateTag` |
| Zustand | `useState` / `useReducer` + URL search params |
| TanStack Table | Plain `<table>` + server-side sort/filter params |
| Framer Motion | Tailwind transitions + CSS `@keyframes` |
| Mapbox GL | Location stored as text; map deferred post-v1 |
| MJML | React Email renders HTML directly — no transpiler needed |
| Anthropic SDK | Deferred to post-v1 (captions only, not core) |

Rule: add a library only when the built-in approach demonstrably breaks. Three similar workarounds justify adding a library; one does not.

---

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router) + React 19 + TypeScript strict |
| Styling | Tailwind v4 + shadcn/ui (themed) |
| Animations | CSS `@keyframes` + Tailwind `transition-*` utilities |
| Backend | Next.js Server Actions (mutations) + RSC (reads) |
| Database | PostgreSQL via Supabase + Supabase JS SDK |
| Auth | Supabase Auth — Google OAuth + Apple OAuth + magic link |
| Client state | `useState` / `useReducer` / URL search params |
| Forms | React Hook Form + Zod |
| Realtime | Supabase Realtime (live scoring + leaderboard only) |
| Charts | Recharts |
| Tables | Native `<table>` + server sort params; no table library |
| File storage | Supabase Storage (S3-compatible) |
| Payments | Stripe |
| Email | Resend + React Email |
| Social sharing | `@vercel/og` / Satori + Web Share API |
| Image pipeline | Sharp |
| Testing | Vitest + Playwright |
| Deployment | Vercel + Supabase |
| Package manager | pnpm |

---

## Design System — "Tactical Modern"

Aesthetic reference: ARC'TERYX LEAF / Crye Precision / Magpul. Dense, technical. No camo, no skulls, no flag overlays. Looks like mission-control.

### Color Tokens (`globals.css`)

```css
:root {
  --color-base:     #0A0B0D;
  --color-panel:    #13151A;
  --color-elevated: #1C1F26;
  --color-border:   #262932;

  --color-fg-primary:   #E5E7EB;
  --color-fg-secondary: #9CA3AF;
  --color-fg-tertiary:  #4B5563;

  --color-accent:   #FF4D1F;   /* live / critical ONLY */
  --color-success:  #10B981;
  --color-warn:     #F59E0B;
  --color-danger:   #EF4444;
  --color-tactical: #3D5A3A;

  --font-display: "Geist Mono", monospace;
  --font-ui: "Inter", system-ui, sans-serif;
  --font-micro: "JetBrains Mono", monospace;

  --grid-base: 8px;
}
```

### Typography

| Use | Font |
|---|---|
| Scores / timers / stage IDs | `Geist Mono` |
| Body / UI | `Inter` |
| Telemetry micro-labels | `JetBrains Mono` |

### UI Motifs

- 1px hairline borders only (`--color-border`)
- MIL-spec labels: `[STG-04 / COF-PRO]` — uppercase, `tracking-wider`, `text-[11px]`
- Stencil section headers: uppercase, `tracking-widest`, `text-[10px]`
- Bracket corners at panel edges (CSS `::before`/`::after`, no images)
- Pulsing dot for live stages (`@keyframes pulse` in `globals.css`)
- 8px grid background on dashboards

### Rules

- Accent orange = live / critical state only. Never decorative.
- Animations: CSS only. No animation library.
- All custom tactical components → `components/tactical/`
- shadcn primitives → `components/ui/` (always themed, never default)
- Min tap target: 56px on scoring console (glove-safe)

---

## Architecture

```
app/
├── (marketing)/          # public: landing, event browse, /events/[slug]
├── (auth)/               # login, register, password reset
├── feed/                 # social feed (public read)
│   └── [postId]/
├── (competitor)/
│   ├── dashboard/
│   ├── events/[id]/      # registration, payment, rules, share
│   ├── results/
│   └── social/
├── (owner)/
│   └── manage/events/[id]/
│       ├── overview/
│       ├── stages/
│       ├── squads/
│       ├── registrations/
│       ├── packages/
│       ├── rules/
│       ├── email/
│       ├── raffle/
│       ├── scoring/
│       ├── leaderboard/
│       ├── media/
│       ├── social/
│       └── settings/
├── (admin)/
│   ├── overview/
│   ├── events/
│   ├── users/
│   ├── disputes/
│   ├── audit/
│   └── system/
├── auth/
│   └── callback/
└── api/
    ├── social/
    └── stripe/

components/
├── ui/                   # shadcn primitives (themed)
├── tactical/             # DataPanel, TelemetryStat, RangeCard, LiveTimer,
│                         # HitFactorGauge, LiveBadge, StatusChip,
│                         # HairlineDivider, BracketCorners, MilSpecLabel, StatTile
├── social/               # FeedContainer, PostCard, PostComposer, CommentThread,
│                         # MediaGrid, LikeButton, ShareButton, TopicTag, AuthPrompt
├── media/                # MediaUploader, MediaGrid, LightboxViewer
├── social-sharing/       # ShareTemplateEditor, ShareCardPreview, PlatformLinks
├── rules/                # RuleEditor, VersionDiff, AckTracker
├── packages/             # PackageBuilder, TierCard, CheckoutSummary
├── email/                # CampaignComposer, SegmentBuilder, TemplateGallery
├── raffle/               # PrizeTableEditor, DrawConsole, WinnerBoard, SpinAnimation
├── charts/
└── tables/               # thin wrappers around <table> — no library

lib/
├── supabase/             # server.ts, client.ts, types.ts
├── auth/                 # RBAC helpers
├── scoring/              # USPSA / IDPA / 2-gun pure functions
├── social/               # OG card generator, deep links
├── media/                # upload pipeline, sharp transforms, exif strip
├── email/                # resend client, segment evaluator
├── raffle/               # ticket allocation, auditable RNG, draw engine
├── realtime/
└── validation/           # zod schemas (shared client + server)
```

---

## Database Schema

All migrations in `supabase/migrations/`. One file per major phase.

### Core Tables

```sql
profiles
  id uuid pk → auth.users
  full_name text
  username text unique
  avatar_url text
  bio text
  role text default 'competitor'  -- 'competitor' | 'owner' | 'admin'
  uspsa_number text
  idpa_number text
  created_at timestamptz
  updated_at timestamptz

organizations
  id, owner_id → profiles, name, slug, logo_url, website, created_at

events
  id, org_id → organizations
  name, slug unique
  discipline  -- USPSA | IDPA | 2GUN | 3GUN | PCSL | STEEL | UML
  status      -- draft | published | registration | live | completed | archived
  start_date, end_date, location
  registration_opens_at, registration_closes_at
  capacity, entry_fee_cents, currency
  match_director_id → profiles
  cover_image_url
  waiver_title, waiver_body
  created_at, updated_at

stages
  id, event_id → events
  number, name
  type        -- standard | standards | classifier
  round_count, scoring  -- comstock | virginia | fixed_time
  par_time, target_count
  walkthrough_pdf_url, diagram_url
  sequence_order
  created_at, updated_at

squads
  id, event_id → events
  number, capacity, start_time
  ro_id → profiles

event_divisions
  id, event_id → events, name, capacity, fee_modifier_cents

event_categories
  id, event_id → events, name  -- Lady | Senior | Junior | LE/Mil

registrations
  id, event_id → events, user_id → profiles
  division_id → event_divisions
  category_id → event_categories
  squad_id → squads
  status      -- pending | confirmed | waitlist | withdrawn | checked_in
  payment_intent_id, package_id, total_paid_cents
  refund_status
  created_at, updated_at
  UNIQUE(user_id, event_id)

scores
  id, registration_id → registrations, stage_id → stages
  raw_time, alphas, charlies, deltas, mikes, no_shoots, procedurals
  hit_factor, stage_points
  scored_by_ro_id → profiles
  scored_at, locked bool
  UNIQUE(stage_id, registration_id)

ro_assignments
  id, event_id → events, user_id → profiles
  role  -- CRO | RO | stats

audit_log
  id, actor_id → profiles, action, target_table, target_id
  diff jsonb, created_at

announcements
  id, event_id → events, body, severity, published_at
```

### Packages / Tiers

```sql
event_packages
  id, event_id, name, description
  price_cents, currency, capacity, sold_count
  includes jsonb
  available_from, available_until
  requires_approval bool
  visibility  -- public | invite_only
  stripe_price_id

package_addons
  id, package_id, name, price_cents, max_per_registration, inventory
```

### Rules

```sql
rule_sections
  id, event_id, order, title, body_markdown, version int
  required_ack bool, updated_at, updated_by → profiles

rule_acknowledgments
  id, user_id, event_id, rule_version, acknowledged_at, ip

rule_changes
  id, event_id, section_id, diff text
  changed_by → profiles, changed_at, notify_sent bool
```

### Email Campaigns

```sql
email_campaigns
  id, event_id, sender_id → profiles
  subject, body_html
  segment_filter jsonb
  status  -- draft | scheduled | sending | sent
  scheduled_at, sent_at, recipient_count, open_count, click_count

email_templates
  id, org_id, name, type, subject, body_html

email_sends
  id, campaign_id, user_id
  status  -- queued | sent | opened | clicked | bounced
  sent_at, opened_at, clicked_at
```

### Media

```sql
event_media
  id, event_id, uploader_id → profiles
  type  -- hero | gallery | stage_diagram | action_shot
  url, thumb_url, width, height
  taken_at, stage_id, squad_id, registration_id
  exif_data jsonb, processing_status, public bool

media_tags
  id, media_id, tag
```

### Raffle

```sql
raffle_prizes
  id, event_id, name, description, donor
  value_cents, image_url, quantity
  tier  -- grand | major | standard | door
  display_order

raffle_tickets
  id, event_id, registration_id, ticket_number
  source  -- package | addon | manual | bonus
  created_at

raffle_draws
  id, event_id, prize_id, winning_ticket_id
  drawn_at, drawn_by_admin_id
  claimed bool, claimed_at
  redrawn bool, redraw_reason

raffle_settings
  id, event_id
  mode  -- per_prize_draw | grand_finale | squad_round_robin
  allow_redraw bool, require_presence bool, rng_seed text
```

### Social Feed

```sql
social_posts
  id, author_id → profiles
  body text  -- max 500 chars
  media_urls jsonb, media_type  -- none | image | video
  topic_tags text[]
  is_sponsored bool, sponsor_name text
  like_count, comment_count, share_count, engagement_score
  status  -- published | removed | flagged
  created_at, updated_at

social_comments
  id, post_id, author_id, parent_id (nullable)
  body text  -- max 280 chars
  like_count, status, created_at

social_likes
  id, user_id, post_id XOR comment_id, created_at
  UNIQUE(user_id, post_id)
  UNIQUE(user_id, comment_id)

social_reports
  id, reporter_id, post_id XOR comment_id
  reason  -- spam | harassment | off_topic | misinformation | other
  notes, resolved, created_at
```

### Key Indexes

```sql
CREATE INDEX ON registrations (event_id, status);
CREATE UNIQUE INDEX ON scores (stage_id, registration_id);
CREATE UNIQUE INDEX ON registrations (user_id, event_id);
CREATE INDEX ON social_posts (created_at DESC) WHERE status = 'published';
CREATE INDEX ON social_posts (engagement_score DESC, created_at DESC) WHERE status = 'published';
CREATE INDEX ON social_posts USING GIN (topic_tags);
```

---

## Roles & RBAC

| Role | Route prefix | Access |
|---|---|---|
| `competitor` | `/(competitor)/` | Register, score view, media, share |
| `owner` | `/(owner)/manage/` | Full event management for their orgs |
| `admin` | `/(admin)/` | Platform-wide — all events, all users |

Middleware enforces role on route prefix. Client-side role checks are display-only; never trusted for writes.

---

## Data Fetching Model

No client-side data cache library. Follow this decision tree:

1. **RSC (default)** — fetch in the Server Component, pass as props. Cache with `unstable_cache` or segment-level `revalidate`.
2. **Server Action** — mutations only. Call from `<form action={}>` or `startTransition`. Invalidate with `revalidatePath` / `revalidateTag`.
3. **`fetch` in a Client Component** — only for truly user-triggered, non-cached reads (e.g. type-ahead search). Raw `fetch`, no library.
4. **Supabase Realtime** — live scoring channel + leaderboard channel only. Subscribe in a `useEffect`, clean up on unmount.

Never add TanStack Query or SWR. If you find yourself duplicating loading/error state in three places, extract a small `useAsync` hook — not a library.

## Client State Model

No global state library. Follow this decision tree:

1. **URL search params** — filters, active tab, pagination. Survives refresh, shareable.
2. **`useState`** — ephemeral UI: modal open, form step, optimistic toggle.
3. **`useReducer`** — local multi-field state (form wizard, multi-step flow).
4. **React Context** — shared UI state for a subtree (e.g. scoring console layout). Scope tightly; do not make it global.

Never add Zustand or Jotai. If context becomes unwieldy, the component tree is probably wrong — fix the structure.

---

## Environment Variables

Declared and validated in `env.ts` using `@t3-oss/env-nextjs`. App refuses to start if required vars are missing.

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY

# Stripe
STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY

# Email
RESEND_API_KEY

# Error tracking
SENTRY_DSN
NEXT_PUBLIC_SENTRY_DSN
SENTRY_ORG
SENTRY_PROJECT
```

Deferred (post-v1): `NEXT_PUBLIC_MAPBOX_TOKEN`, `ANTHROPIC_API_KEY`.

---

## Build Phases

Each phase is one focused session. Diffs stay reviewable — do not combine phases.

---

### Phase 0 — Foundation

**Goal:** Bare Next.js app that starts and responds to `/healthz`.

- [ ] `pnpm create next-app` with TypeScript, App Router, Tailwind v4
- [ ] Install: `zod`, `@t3-oss/env-nextjs`, `server-only`, `clsx`, `tailwind-merge`, `lucide-react`
- [ ] Install Supabase: `@supabase/supabase-js`, `@supabase/ssr`
- [ ] `env.ts` — typed env validation, fails fast on missing vars
- [ ] `lib/supabase/server.ts` — SSR client (cookie-based)
- [ ] `lib/supabase/client.ts` — browser client (singleton)
- [ ] `globals.css` — all color tokens, font vars, base reset, Tailwind v4 `@theme` block, `@keyframes` for pulse dot
- [ ] `app/layout.tsx` — load Inter + Geist Mono via `next/font/google`
- [ ] `app/api/healthz/route.ts` — returns `{ ok: true }`
- [ ] First Supabase migration: `pgcrypto` extension, `set_updated_at()` trigger function

---

### Phase 1 — Design System

**Goal:** `components/tactical/` fully built and visible in an isolated dev page.

**Components to build:**

| Component | Description |
|---|---|
| `BracketCorners` | CSS corner brackets, configurable size/color |
| `HairlineDivider` | 1px horizontal rule using `--color-border` |
| `MilSpecLabel` | Uppercase stencil label `[LIKE THIS]`, optional brackets |
| `DataPanel` | Panel container: dark bg, 1px border, optional bracket corners |
| `StatTile` | Label + mono value, optional delta/trend indicator |
| `TelemetryStat` / `TelemetryRow` | Dense data row (label left, value right) |
| `StatusChip` | Small inline badge: `published` / `live` / `DQ` / `waitlist` |
| `LiveBadge` | `● LIVE` with pulsing dot (CSS `@keyframes`, accent orange) |
| `LiveTimer` / `CountdownTimer` | Monospace digit timer, ticks via `setInterval` in `useEffect` |
| `HitFactorGauge` | Horizontal bar gauge for USPSA hit factor — CSS width only |
| `RangeCard` | Card previewing a range/stage |
| `SponsorShelf` | Sponsor logo display by tier |
| `StageGuidePreview` | Stage rules, penalties, round counts in compact form |

- [ ] `components/tactical/index.ts` — barrel export all
- [ ] `app/dev/design-system/page.tsx` — visual showcase of every component (dev-only route)

No animation library. Pulse dot: CSS `@keyframes`. Gauge fill: CSS `width` transition. Countdown: `setInterval`. If a motion need arises that plain CSS cannot satisfy, document it and evaluate adding Framer Motion at that point.

---

### Phase 2 — Auth + RBAC + Layout Shells

**Goal:** Login works. Three route groups have protected shells. Middleware enforces roles.

- [ ] Supabase Auth — enable Google OAuth + Apple OAuth in Supabase dashboard
- [ ] `app/auth/callback/route.ts` — exchange code, upsert profile, redirect
- [ ] `app/(auth)/login/page.tsx` — Google + Apple buttons (social users); email/password for owner/admin
- [ ] `middleware.ts` — read Supabase session, redirect unauthenticated users, enforce role prefix
- [ ] Migration: `profiles` table with `role` enum, `username`, `avatar_url`
- [ ] `components/layouts/CompetitorShell.tsx` — bottom nav (mobile-first)
- [ ] `components/layouts/OwnerShell.tsx` — sidebar nav (desktop), collapsible on tablet
- [ ] `components/layouts/AdminShell.tsx` — sidebar + danger-zone palette accent
- [ ] `components/layouts/SignOutButton.tsx`
- [ ] `app/(competitor)/layout.tsx`, `app/(owner)/layout.tsx`, `app/(admin)/layout.tsx`

---

### Phase 3 — Public Marketing + Event Browse

**Goal:** Anonymous user can land, browse events, and view an event detail page.

- [ ] `app/(marketing)/page.tsx` — landing: hero, feature bullets, CTA to browse
- [ ] `app/(marketing)/events/page.tsx` — event list: filter by discipline/status/date via URL search params; server-rendered
- [ ] `app/(marketing)/events/[slug]/page.tsx` — event detail: cover, description, stages overview, registration CTA
- [ ] `generateMetadata` on event detail for OG tags
- [ ] Migration: `events`, `organizations`, `sponsors`, `stages` tables

Filters live in the URL. The page is a Server Component that reads `searchParams` — no client state needed.

---

### Phase 4 — Event Owner: Event CRUD + Stage Builder

**Goal:** Owner can create events, add stages, upload diagrams.

- [ ] `app/(owner)/manage/events/page.tsx` — event list for this owner's orgs
- [ ] `app/(owner)/manage/events/new/page.tsx` — create event form
- [ ] `app/(owner)/manage/events/[id]/overview/page.tsx` — event dashboard (stat tiles, quick links)
- [ ] `app/(owner)/manage/events/[id]/details/page.tsx` — edit event metadata
- [ ] `app/(owner)/manage/events/[id]/stages/page.tsx` — stage list + drag-to-reorder (HTML5 drag API, no library)
- [ ] `app/(owner)/manage/events/[id]/stages/new/page.tsx` — create stage
- [ ] `app/(owner)/manage/events/[id]/stages/[stageId]/edit/page.tsx` — edit stage: rounds, rules, penalties, diagram upload
- [ ] Server Actions for all mutations; `revalidatePath` to invalidate cache
- [ ] `lib/validation/event.ts`, `lib/validation/stage.ts` — shared Zod schemas

---

### Phase 5 — Packages + Squad Management + Registration Flow

**Goal:** Owner sets up packages/addons. Competitor can register, pay, pick squad.

- [ ] Migration: `event_packages`, `package_addons`, `squads`, `event_divisions`, `event_categories`, `registrations`
- [ ] `app/(owner)/manage/events/[id]/packages/page.tsx` — package builder
- [ ] `app/(owner)/manage/events/[id]/squads/page.tsx` — squad capacity management
- [ ] `app/(owner)/manage/events/[id]/registrations/page.tsx` — registrations table (plain `<table>`, server sort via URL params)
- [ ] `app/(competitor)/events/[id]/register/page.tsx` — registration flow: package → division → squad → payment (multi-step with `useState` for step)
- [ ] Stripe Checkout: create payment intent server-side via Server Action
- [ ] `app/api/stripe/webhook/route.ts` — idempotent webhook: confirm payment, update registration status
- [ ] Waitlist logic: auto-promote when spot opens

---

### Phase 6 — Live Scoring Console

**Goal:** RO on a tablet can score a competitor stage in real-time, offline-capable.

- [ ] Migration: `scores`, `penalties`, `ro_assignments`
- [ ] `app/(owner)/manage/events/[id]/scoring/page.tsx` — console: select stage + competitor, enter hits
- [ ] Numpad component (56px min tap targets, glove-safe)
- [ ] `lib/scoring/uspsa.ts` — `computeHitFactor()`, `computeStagePoints()` (pure functions)
- [ ] `lib/scoring/idpa.ts` — IDPA calculation
- [ ] `lib/scoring/two-gun.ts` — 2-GUN aggregate
- [ ] IndexedDB queue for offline scoring; sync on reconnect
- [ ] Score locking after RO submits
- [ ] Supabase Realtime: broadcast score updates to leaderboard channel

Scoring console is the only screen that truly needs client state complexity. Use `useReducer` for local score state; Supabase Realtime for push; IndexedDB for offline queue.

---

### Phase 7 — Dashboards

**Goal:** Event owners, competitors, and admins each have a rich data dashboard.

- [ ] `app/(owner)/manage/events/[id]/leaderboard/page.tsx` — live leaderboard (Recharts), Supabase Realtime push
- [ ] `app/(competitor)/dashboard/page.tsx` — upcoming events, recent scores, division standing
- [ ] `app/(competitor)/results/page.tsx` — historical match results
- [ ] `app/(admin)/overview/page.tsx` — platform-wide stats (events, users, revenue)
- [ ] `components/charts/` — StagePointsChart, HitFactorTrend, DivisionBreakdown

Recharts is the only charting library; keep it. Everything else is a Server Component with server-fetched data.

---

### Phase 8 — Admin Panel

**Goal:** Admin can manage users, review disputes, read audit log.

- [ ] `app/(admin)/users/page.tsx` — user list, search, role change
- [ ] `app/(admin)/events/page.tsx` — all events, force-status override
- [ ] `app/(admin)/disputes/page.tsx` — flagged scores, competitor complaints
- [ ] `app/(admin)/audit/page.tsx` — immutable audit log viewer
- [ ] Migration: `audit_log` table (append-only, no delete RLS)
- [ ] All admin writes append to `audit_log` automatically via DB trigger

Tables are plain `<table>` with URL-driven sort and pagination. No table library.

---

### Phase 9 — Rules Management

**Goal:** Owner writes match rules. Competitors must acknowledge before competing.

- [ ] Migration: `rule_sections`, `rule_acknowledgments`, `rule_changes`
- [ ] `app/(owner)/manage/events/[id]/rules/page.tsx` — markdown editor (per section), version control, notify competitors on change
- [ ] `app/(competitor)/events/[id]/rules/page.tsx` — rules viewer + acknowledge button
- [ ] `components/rules/RuleEditor.tsx` — textarea with markdown preview (no editor library; add one only if formatting UX proves inadequate)
- [ ] `components/rules/VersionDiff.tsx` — diff between versions
- [ ] `components/rules/AckTracker.tsx` — table of who has acknowledged

---

### Phase 10 — Email Campaigns

**Goal:** Owner can compose, segment, schedule, and send email campaigns.

- [ ] Migration: `email_campaigns`, `email_templates`, `email_sends`
- [ ] `app/(owner)/manage/events/[id]/email/page.tsx` — campaign list
- [ ] `app/(owner)/manage/events/[id]/email/new/page.tsx` — campaign composer
- [ ] `components/email/CampaignComposer.tsx` — React Email components rendered server-side to HTML
- [ ] `components/email/SegmentBuilder.tsx` — filter by registration status, division, payment
- [ ] `lib/email/resend.ts` — Resend client, suppression list applied before every send
- [ ] CAN-SPAM: unsubscribe link in every campaign email
- [ ] `app/api/email/unsubscribe/route.ts` — one-click unsubscribe handler

No MJML. React Email renders HTML directly via `render()`. Same output, zero transpiler dependency.

---

### Phase 11 — Media Gallery

**Goal:** Owner uploads event photos. Competitors discover photos of themselves.

- [ ] Migration: `event_media`, `media_tags`
- [ ] `app/(owner)/manage/events/[id]/media/page.tsx` — bulk upload, tagging interface
- [ ] `app/(competitor)/media/page.tsx` — photos of me (face-match opt-in)
- [ ] `components/media/MediaUploader.tsx` — drag-and-drop, progress bar
- [ ] `components/media/MediaGrid.tsx` — responsive photo grid with lazy load
- [ ] `components/media/LightboxViewer.tsx` — full-screen viewer (CSS + `dialog` element)
- [ ] `lib/media/pipeline.ts` — Sharp resize, EXIF strip, upload to Supabase Storage
- [ ] Signed URLs for originals; public URLs for thumbnails only

Lightbox uses native `<dialog>` + CSS transitions. No overlay library.

---

### Phase 12 — Social Sharing

**Goal:** Competitor can share their results/registration with a branded card.

- [ ] `lib/social/og.ts` — `@vercel/og` template generator
- [ ] `app/api/og/result/route.tsx` — OG image endpoint: division, score, event name, branding
- [ ] `app/(competitor)/events/[id]/share/page.tsx` — share page: preview card, Web Share API, copy-link
- [ ] `components/social-sharing/ShareCardPreview.tsx` — live preview of OG card
- [ ] `components/social-sharing/PlatformLinks.tsx` — deep links for X, Instagram, Facebook (copy-only, no OAuth posting)
- [ ] Every share link has unique ID for click attribution

---

### Phase 13 — Raffle

**Goal:** Owner sets up prizes, tickets auto-allocated from packages. Draw console runs live.

- [ ] Migration: `raffle_prizes`, `raffle_tickets`, `raffle_draws`, `raffle_settings`
- [ ] `app/(owner)/manage/events/[id]/raffle/page.tsx` — prize table editor + draw console
- [ ] `components/raffle/PrizeTableEditor.tsx`
- [ ] `components/raffle/DrawConsole.tsx` — big "DRAW" button, winner reveal
- [ ] `components/raffle/WinnerBoard.tsx` — live winner display (Supabase Realtime)
- [ ] `components/raffle/SpinAnimation.tsx` — CSS `@keyframes` spin animation (no Framer Motion)
- [ ] `lib/raffle/rng.ts` — auditable seeded RNG, seed stored in `raffle_settings`
- [ ] Modes: per-prize draw | grand finale | squad round-robin

---

### Phase 14 — Social Feed

**Goal:** Read-public tactical social feed with posts, comments, likes, shares.

- [ ] `app/feed/page.tsx` — Latest tab (chronological) + Popular tab (7-day engagement score), tab controlled by URL param
- [ ] `app/feed/[postId]/page.tsx` — single post + threaded comments, OG metadata
- [ ] `FeedContainer` — sticky toolbar (Latest / Popular / tag filter / + POST button), cursor-based pagination via URL
- [ ] `PostCard` — avatar, body, media grid, topic tags, `[S]` sponsored badge, like/comment/share actions
- [ ] `PostComposer` — text (500 chars), up to 4 image URLs or 1 video URL, topic tags (min 1, max 5)
- [ ] `CommentThread` — threaded to 1 level, optimistic reply with `useOptimistic`
- [ ] `LikeButton` — optimistic toggle via `useOptimistic`, auth gate
- [ ] `ShareButton` — Web Share API → copy-link fallback, increments share_count
- [ ] `TopicTag` — `#USPSA` chip, click sets URL param to filter feed
- [ ] `AuthPrompt` — login overlay (no auth = can view, cannot post/comment/like)
- [ ] Engagement score: `likes + comments×2 + shares×3`, maintained by DB trigger
- [ ] Sponsored posts: poster self-discloses at compose time

Optimistic UI via React 19 `useOptimistic` — no TanStack Query mutation layer needed.

---

### Phase 15 — Polish, Responsive QA, Hardening

- [ ] **Mobile (375–767px):** Competitor flows primary. Owner = read-only monitor. Bottom tab nav.
- [ ] **Tablet (768–1279px):** Scoring console optimized. Landscape layout. 56px tap targets.
- [ ] **Desktop (1280px+):** Dashboards, admin, stats office. Multi-panel layouts.
- [ ] Upstash Redis rate limiting on auth routes + scoring endpoints
- [ ] Sentry error tracking wired to all route handlers and client error boundaries
- [ ] Posthog analytics (page views, registration funnel, share click-through)
- [ ] Playwright E2E tests: registration flow, scoring flow, social post flow
- [ ] Vitest unit tests: every scoring engine function with published USPSA/IDPA examples

---

## Key Conventions

### TypeScript

- Strict mode always (`"strict": true`)
- No `any` — use `unknown` and narrow
- `lib/validation/` — Zod schemas shared client + server
- Never hand-write DB row types — infer from `Database["public"]["Tables"]`

### File Structure

- Page-specific components → co-locate inside the route folder as `_components/`
- Reusable components → `components/`
- Server-only code (DB, secrets) — guard with `import 'server-only'`

### Data Fetching

- Server Components fetch directly via Supabase SDK
- `revalidatePath` / `revalidateTag` after mutations
- Client fetches: raw `fetch` only, no library
- Supabase Realtime: live scoring + leaderboard only

### Forms

- React Hook Form + Zod resolver on every form
- Server Actions for mutations; `useOptimistic` for optimistic UI
- Always validate server-side even when client already validated

### Errors

- `Result<T, E>` pattern in lib functions — never throw
- Route handlers return typed error responses
- Never expose internal error details to client

### Realtime

- Leaderboard pushes throttled to 2-second windows
- Scoring console offline-first (IndexedDB queue, sync on reconnect)

### Payments

- All Stripe webhooks idempotent — check `payment_intent_id` before acting

### Email

- Every campaign includes unsubscribe (CAN-SPAM)
- Resend suppression list applied before every send
- React Email for all HTML email — never hand-write HTML email

### Security

- Rate limit auth + scoring endpoints (Upstash)
- All uploads: strip EXIF before public serving
- S3 originals via signed URLs only
- `SUPABASE_SERVICE_ROLE_KEY` server-only — never in `NEXT_PUBLIC_*`

### Social Feed Rules

- No OAuth to social platforms
- No managed/scheduled posting
- Latest = pure chronological, Popular = 7-day engagement window
- Topic tag required on every post
- Sponsored = creator self-disclosure only

---

## Library Evaluation Checklist

Before adding any new library, answer all three:

1. Can Next.js 15 App Router handle this natively? (RSC, Server Actions, `useOptimistic`, `useFormStatus`)
2. Can it be solved with 20 lines of code instead?
3. Is this library maintained, typed, and under 50 kB gzipped (or server-only)?

If you answer "no" to 1 and 2, and "yes" to 3, add the library.

---

## Out of Scope (v1)

- Native mobile apps (PWA only)
- Multi-language (English only)
- Non-tactical disciplines
- Equipment marketplace
- Coaching / training content
- Managed social posting
- Follower graph / DMs
- Algorithmic feed ranking
- Mapbox integration (location is text)
- AI caption generation (Anthropic SDK)

---

## Commands

```bash
pnpm dev            # dev server
pnpm build          # production build
pnpm test           # vitest unit tests
pnpm test:e2e       # playwright e2e
pnpm lint           # eslint
pnpm typecheck      # tsc --noEmit
pnpm format         # prettier --write .

# Supabase
supabase start
supabase migration new <name>
supabase db push
supabase db reset
supabase gen types typescript
```
