# AGENTS.md

This file provides guidance to AI coding agents when working with code in this repository.

## Commands

- `npm run dev` — start the dev server at http://localhost:3000
- `npm run build` — production build (standalone server output in `.next/standalone/`)
- `npm run start` — run the standalone production server locally (`HOSTNAME=127.0.0.1 PORT=3000 npm run start`)
- `npm run typecheck` — run `tsc --noEmit`
- `npm run new-demo -- <slug> ...` — scaffold a new isolated client demo (React or static HTML bundle) and register it in `src/lib/demos.ts`
- `npm run check-demos` — validate the client demo registry, routes, and static bundles and print shareable URLs
- `npm run hash-password` — generate a Docker-safe scrypt `ADMIN_PASSWORD_HASH` and `SESSION_SECRET` for the private `/admin` dashboard
- `npm run lint` — defined in package.json, but ESLint is **not installed** as a dependency, so this command currently errors

There is no working linter and no test framework in this project.

`next build` and `next dev` share `.next/`, so a build while the dev server is running will break the running server. Stop the server, build, then start it again.

## Deployment

Production runs on a VPS (`serve.sharansuri.in` -> `sharansuri.in` / `www.sharansuri.in`) as a Dockerized Next.js standalone Node.js server (`sharansuri-web`, bound only to `127.0.0.1:3000`) behind Nginx with Let's Encrypt TLS. See `DEPLOY.md` for full setup and operations.

- Pushes to `main` trigger `.github/workflows/nextjs.yml`, which runs `npm run check-demos`, `npm run typecheck`, `npm run build`, and (with `VPS_DEPLOY_ENABLED=true`) SSHes to the VPS to run `/opt/sharansuri/deploy/deploy.sh`.
- There is no staging environment — treat pushes to `main` as production releases.
- `deploy/nginx/sharansuri.in.conf` holds the canonical Nginx reverse proxy config; `deploy/enable-https.sh` automates Let's Encrypt issuance and HTTPS cutover once DNS points to the VPS.
- SEO/OpenGraph metadata lives in `src/app/(portfolio)/layout.tsx`.

## Architecture

Personal portfolio and client demo host built with Next.js 16 (App Router, Turbopack), React 19, TypeScript, and Tailwind CSS v4, configured with `output: "standalone"` (`compress: false` so Nginx owns gzip, Next.js Image Optimization enabled).

`src/lib/content.ts` is the single source of truth for every fact the portfolio states — roles, projects, stats, contact details, nav items. Pages are layout only. Change copy there, not in a page.

Routes are split into three isolated App Router root layouts via route groups:

- `src/app/(portfolio)/` — personal portfolio routes: `/` (home), `/work`, `/projects`, `/blog`, and `not-found.tsx`. Its root layout (`src/app/(portfolio)/layout.tsx`) loads `src/app/(portfolio)/globals.css`, Jersey 10 + Silkscreen + IBM Plex Mono fonts, fixed `ScrollProgress`/`Marquee`/`Nav`, `SiteFooter`, `PageWipe`, and `RevealObserver`. `src/app/(portfolio)/template.tsx` drives the `.route-enter` transition.
- `src/app/(demos)/` — standalone client project demos at `/demos/<slug>`, dynamic DB-managed demos/redirects at `/demos/[slug]` and `/go/[slug]`, plus a live privacy-safe `/demos` index. Its root layout (`src/app/(demos)/layout.tsx`) sets `dynamic = "force-dynamic"`, loads only clean Tailwind CSS v4 (`src/app/(demos)/demos.css`) with zero portfolio chrome, fonts, or `DESIGN.md` overrides, and defaults to `noindex, nofollow`.
- `src/app/(admin)/` — hidden owner authentication (`/login`) and private SQLite-backed admin dashboard (`/admin`) for live demo/link management. Isolated root layout (`src/app/(admin)/layout.tsx` + `admin.css`), `noindex, nofollow`, never linked from public portfolio chrome.
- `src/lib/server/` — SQLite persistence using Node.js built-in `node:sqlite` (`db.ts`, WAL mode, auto-migrations, `DATABASE_PATH` defaulting to `./data/portfolio.db` locally and `/app/data/portfolio.db` in Docker), scrypt/HMAC crypto (`crypto.ts`), CSRF/rate-limit/session auth (`security.ts`, `auth.ts`), and auto-synced demo store + visit tracking (`demos-store.ts`).
- `src/app/api/` — `/api/health` (Docker/deploy healthcheck), `/api/auth/{login,logout,password,session}`, `/api/admin/demos` + `/api/admin/demos/[slug]`, and `/api/demos/[slug]/{unlock,content}`.
- `src/app/sitemap.ts` (`dynamic = "force-dynamic"`) and `src/app/robots.ts` (`dynamic = "force-static"`) generate live `sitemap.xml` (portfolio + active public indexable demos from SQLite) and `robots.txt` (disallowing `/demo-bundles/`, `/login`, `/admin`, `/api/admin/`, `/api/auth/`, `/api/demos/`).

Environment variables for `/admin` (documented in `.env.example` and `DEPLOY.md`): `DATABASE_PATH`, `ADMIN_PASSWORD_HASH` (generated via `npm run hash-password`; used as the initial/fallback password until changed inside `/admin` via `POST /api/auth/password`, which stores the updated scrypt hash in SQLite `admin_settings`), `SESSION_SECRET`, optional `ADMIN_PASSWORD` (local dev fallback only), and optional `ADMIN_COOKIE_SECURE`.

## Design system

The portfolio (`src/app/(portfolio)/`) implements **DESIGN.md (Reissue 04 — Pixel Cartridge Sheet)** — preserving the 1440px full-bleed editorial sheet structure painted in the four existing colors, re-authored in crisp 1-bit/16-bit pixel art. Read `DESIGN.md` before changing anything visual; below are the parts that are easy to break by accident.

- **Four colors, no more.** Void Black `#000000` (ink, 2px borders, hard pixel shadows, filled CTAs), Bone Cream `#ebe4d8` (paper, card fills, text on black), Ash Taupe `#c3bdb3` (secondary band, sticker fill, dark-band hard shadows), Alarm Red `#ff4034` (stepped pixel ribbon, sprite tile fill, tiny 6–8px hardware pips only).
- **Red is a surface and hardware pip, never an action.** It fills the ribbon, sprites, and small status/folio pips. Never a CTA, a link, or a background behind body text.
- **No fifth color, no gradients, no blurred shadows.** Elevation is a crisp 2px border plus a zero-blur integer pixel drop shadow (`3px`/`5px`/`7px` offset) and 3-row 4px-pixel ordered Bayer dithered band seams (`.dither-seam`).
- **Strict pixel grid (`border-radius: 0px`).** Zero soft curves on cards, buttons, tags, or sprites. Pixel art sprites and cards stay orthogonal (`0deg`) so SVG pixel edges stay razor sharp.
- **Frame is 1440px, left-aligned, full-bleed bands.** Cream → taupe → black, joined by `.dither-seam`. Display type is a short word; sentences stay in technical monospace.
- **Three pixel-editorial type voices.** **Jersey 10** (`--stack-display`) for monumental display headlines, card titles, and stat figures (never faux-bolded); **Silkscreen** (`--stack-pixel`) for crisp 8-bit uppercase UI (nav, buttons, marquee, eyebrows, tags); **IBM Plex Mono** (`--stack-body`) for clean, legible body copy and role details.

### Tokens and classes

Tokens live in `src/app/(portfolio)/globals.css` (scoped away from `(demos)`). Three things there are load-bearing and non-obvious:

1. **The font stacks are declared in a plain `:root` block, not in `@theme`.** Tailwind only emits a theme variable some *utility* references, and the hand-written component classes reach these through raw `var()` — declared inside `@theme` they get tree-shaken and every face silently falls back.
2. **The `next/font` variable classes go on `<html>`, not `<body>`.** A custom property whose value references an undefined variable computes to guaranteed-invalid, and descendants inherit the invalid value rather than re-resolving it — so `--stack-display`, `--stack-pixel`, and `--stack-body` at `:root` need `--font-jersey`, `--font-silkscreen`, and `--font-plex-mono` at `:root` too.
3. **`cn()` extends tailwind-merge with the custom font sizes** (`src/lib/utils.ts`). Without that registration tailwind-merge reads `text-heading` as a text *colour*, so `cn("text-heading", "text-bone-cream")` silently drops the size and the element falls back to the body size. Add any new `--text-*` token to that list.

Display sizes ramp with `clamp()` and ceiling at 224px / 288px; the spec values are the desktop end. Spacing tokens are literal — `--spacing-24` is 24px, so `gap-24` is 24px.

Hand-written classes: `.display-type`, `.display-pixel-lift`, `.card-display`, `.pixel-figure`, `.pixel-label`, `.eyebrow`, `.page-frame`, `.pixel-rule`, `.pixel-titlebar-stripes`, `.pixel-canvas-dots`, `.dither-seam` / `.dither-seam-{cream,taupe,black}`, `.pixel-dialog-frame`, `.pixel-scrim`, `.pixel-crisp`, `.link-underline`, `.link-strike`, `.pill` / `.pill-outline`, `.tag`, `.logo-mark`, `.sticker-card` / `.sticker-card-elevated` / `.sticker-card-ink`, `.marquee-track`.

### Motion

The pixel sheet uses stepped frame-based motion (Reissue 04 in DESIGN.md) — only `transform` and `opacity` animate (plus hard shadow press travel on buttons/cards), on the same four colours, with zero gradients or blurs.

- **Load-in / route turn:** `PageWipe` pulls a flat black curtain away in 10 discrete steps (`steps(10, end)`). `template.tsx` remounts per navigation; `.route-enter` and the hero's `.intro-rise` stagger play in stepped frames underneath. `marquee.tsx` drops in with `.intro-marquee`.
- **Loops:** `sticker.tsx` bobs every 16×16 sprite vertically in crisp `steps(4, end)` pixel increments; `ribbon.tsx` shifts in stepped 4px pixel ticks; `sheet-index.tsx` blinks its status LED with `.pixel-blink`. The marquee loops continuously and pauses on hover.
- **Reveals:** `section-band.tsx` marks content `.reveal`; `RevealObserver` adds `is-visible` from a scroll/resize listener. The hidden state is gated on `@media (scripting: enabled)`, so a JS-less render never hides a band.
- **Feedback:** 90ms stepped cream↔black inversions plus tactile 2px press-in collapse on buttons and linked cards. `ScrollProgress` draws a 4px segmented pixel-block bar tracking scroll 1:1.
- `prefers-reduced-motion` disables every loop/entrance/curtain/reveal/blink and hides the progress bar; colour feedback stays instant.
- Motion is CSS-driven; `framer-motion`, `@number-flow/react`, `react-intersection-observer` and `skiper37.tsx` are unused leftovers — do not revive them.

### Components

- `hero.tsx` — Bone Cream pixel dot-matrix poster. Stepped Alarm Red pixel ribbon behind the `Jersey 10` display word, orthogonal 16×16 pixel sprites in the margins, RPG-style `SheetIndex` lower-right, tagline and pixel buttons as children.
- `ribbon.tsx` — stepped pixel-block Alarm Red banner with a 1-bit Void Black dithered underside fringe and Bone Cream specular pixels (`shapeRendering="crispEdges"`).
- `sticker.tsx` — hand-crafted 16×16 integer-grid SVG pixel sprites (`rocket`, `coin`, `wallet`, `check`) in crisp 2px pixel stamp frames with hard 4px offset shadows.
- `marquee.tsx` — Silkscreen scrolling strip separated by Alarm Red 6px square pixels.
- `section-band.tsx` — full-bleed cream / taupe / black ground opening with a 3-row 4px-pixel ordered Bayer `.dither-seam` and a pixel-dashed folio rail. Neighbours must differ, and the footer is taupe, so no page ends on a taupe band.
- `stat-ledger.tsx` — four cartridge scoreboard cards with `Jersey 10` numerals rolling up once on `--ease-count` / `--dur-count`; the final value is server-rendered.
- `email-dialog.tsx` — 1-bit double-bordered system dialog (`.pixel-dialog-frame`) over a 50% checkerboard `.pixel-scrim`.

### Assets

`public/` holds the resume PDF, project screenshots, and static demo bundles under `public/demo-bundles/`. Portfolio screenshots appear inside crisp 2px pixel-bezel evidence cards topped by a 1-bit pinstriped titlebar strip.

## Client Demos (AI-Agent Shipping Playbook)

This repository also hosts standalone, isolated client project demos under `https://sharansuri.in/demos/<slug>`. **Do NOT apply `DESIGN.md` rules or portfolio components to client demos unless explicitly asked** — each demo owns its own brand, layout, fonts, and styles. See `src/app/(demos)/demos/README.md` for full details.

### End-to-End Steps to Ship a New Client Demo

1. **Scaffold and register the demo** (preferred):
   - React / Next.js demo:
     `npm run new-demo -- <slug> --client "<Client>" --title "<Title>" --description "<Summary>"`
   - Self-contained static HTML/CSS/JS bundle:
     `npm run new-demo -- <slug> --client "<Client>" --title "<Title>" --type static`
   - Optional flags: `--status active|draft` (default `active`), `--visibility unlisted|public` (default `unlisted`).
2. **Build in the demo's isolated folder**:
   - **React demo**: edit `src/app/(demos)/demos/<slug>/page.tsx`, optional `layout.tsx` (load demo-specific `next/font` faces here), optional `styles.css`, and helper components inside `_components/` (underscore prefix keeps them out of routing). Put demo images/files in `public/demos/<slug>/` and reference them as `/demos/<slug>/<file>`. Standard Tailwind CSS v4 spacing (`p-4`, `gap-8`, etc.) works normally here.
   - **Static bundle demo**: place `index.html` and relative assets (`./styles.css`, `./app.js`, `./images/...`) in `public/demo-bundles/<slug>/`, include `<meta name="robots" content="noindex, nofollow" />` in `index.html` when unlisted, and keep `src/app/(demos)/demos/<slug>/page.tsx` rendering `<StaticDemoFrame demo={demo} />`.
   - Keep `export const metadata = buildDemoMetadata(demo);`, `export const viewport = buildDemoViewport(demo);`, and `<DemoShell demo={demo}>...</DemoShell>` wired to `getDemoBySlugOrThrow(slug)` from `src/lib/demos.ts`.
3. **Verify privacy & metadata in `src/lib/demos.ts`**:
   - Default is `visibility: "unlisted"` — excluded from portfolio nav, `/demos`, and `sitemap.xml`, and emits `robots: { index: false, follow: false }`.
   - Set `visibility: "public"` (with `status: "active"`) only when explicitly asked to publish a demo to `/demos` and `sitemap.xml`.
   - Set `status: "archived"` to replace a live preview with a neutral archived screen without deleting its code.
4. **Verify locally before finishing**:
   - Run `npm run check-demos && npm run typecheck && npm run build`.
   - If checking in a browser, run `npm run dev` (stop it before running `npm run build`) and visit `http://localhost:3000/demos/<slug>`.
   - Confirm portfolio routes (`/`, `/work`, `/projects`, `/blog`) remain untouched and visually identical.
5. **Derive the final shareable URL**:
   - Production URL is always `https://sharansuri.in/demos/<slug>` (also printed by `npm run check-demos`).
   - Reference implementations: `src/app/(demos)/demos/kanso-studio/` (React/Next.js) and `src/app/(demos)/demos/verve-static/` + `public/demo-bundles/verve-static/` (static bundle).
