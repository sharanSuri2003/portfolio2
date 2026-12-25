# Client Demos

Standalone client project previews hosted on `https://sharansuri.in/demos/<slug>`.

Every route under `src/app/(demos)/` uses its own Next.js root layout (`src/app/(demos)/layout.tsx`) and clean Tailwind v4 stylesheet (`src/app/(demos)/demos.css`). Client demos are **completely isolated** from the portfolio's fixed chrome (`ScrollProgress`, `Marquee`, `Nav`, `SiteFooter`, `PageWipe`, `RevealObserver`), portfolio fonts, and `DESIGN.md` tokens/spacing overrides.

## Quick Start (Ship a New Client Demo)

### 1. Scaffold the demo

**React / Next.js demo (recommended for custom interactive pages or multi-page flows):**

```bash
npm run new-demo -- acme-launch \
  --client "Acme Co" \
  --title "Acme Launch — Interactive Preview" \
  --description "Landing page and pricing configurator concept for Acme Co."
```

**Self-contained static HTML / CSS / JS bundle (plain HTML, Vite `base: './'` export, etc.):**

```bash
npm run new-demo -- acme-deck \
  --client "Acme Co" \
  --title "Acme Brand Deck" \
  --type static
```

Supported flags:
- `--type react|static` (default: `react`)
- `--status active|draft` (default: `active`)
- `--visibility unlisted|public` (default: `unlisted`)

### 2. Where files go

| Concern | React / Next.js Demo | Static HTML/CSS/JS Demo |
| --- | --- | --- |
| Registry entry | `src/lib/demos.ts` (`demos[]`) | `src/lib/demos.ts` (`demos[]` with `bundlePath`) |
| Route entry | `src/app/(demos)/demos/<slug>/page.tsx` | `src/app/(demos)/demos/<slug>/page.tsx` (wraps `<StaticDemoFrame />`) |
| Scoped layout & fonts | `src/app/(demos)/demos/<slug>/layout.tsx` (optional) | Inside bundle's `index.html` |
| Scoped styles | `src/app/(demos)/demos/<slug>/styles.css` (optional) | `public/demo-bundles/<slug>/styles.css` (referenced as `./styles.css`) |
| Demo-local components | `src/app/(demos)/demos/<slug>/_components/` (underscore prefix!) | `public/demo-bundles/<slug>/*.js` (referenced as `./...`) |
| Images / static assets | `public/demos/<slug>/` -> referenced as `/demos/<slug>/<file>` | `public/demo-bundles/<slug>/` -> referenced relatively (`./img.png`) |
| Sub-pages (optional) | `src/app/(demos)/demos/<slug>/<subpage>/page.tsx` | Additional `.html` files inside `public/demo-bundles/<slug>/` |

> **Important:** Prefix helper folders inside a demo route with an underscore (e.g. `_components/`, `_lib/`) so Next.js App Router does not treat them as URL segments.

### 3. Build the demo

- **React demos:**
  - Keep `export const metadata = buildDemoMetadata(demo);` and `export const viewport = buildDemoViewport(demo);` in `page.tsx`.
  - Wrap the rendered JSX in `<DemoShell demo={demo}>...</DemoShell>` (zero DOM overhead when `active` or `draft`; automatically renders a neutral archived screen when `status` is changed to `"archived"`).
  - Standard Tailwind CSS v4 spacing (`p-4`, `gap-8`, `px-6`, etc.) works normally inside `(demos)/`.
  - Load demo-specific Google/local fonts in `src/app/(demos)/demos/<slug>/layout.tsx` and attach their `.variable` classes to a wrapper `<div>`.
  - Put any custom CSS in a co-located `.css` file imported by that demo's `layout.tsx` or `page.tsx` so Next.js scopes the CSS chunk strictly to that demo.
- **Static bundle demos:**
  - Copy the bundle into `public/demo-bundles/<slug>/` with `index.html` at the root.
  - Use **relative asset paths** (`./styles.css`, `./app.js`, `./assets/hero.png`) so the bundle resolves cleanly inside the full-viewport `<iframe src="/demo-bundles/<slug>/index.html">`.
  - Include `<meta name="robots" content="noindex, nofollow" />` in `index.html` unless the demo is intentionally public.
  - Keep `src/app/(demos)/demos/<slug>/page.tsx` pointing to `<StaticDemoFrame demo={demo} />` so `/demos/<slug>` stays a clean, extensionless URL across both static export and Node/Nginx deployments.

### 4. Metadata, Privacy & Lifecycle Controls (`src/lib/demos.ts`)

Every demo is registered in `demos` in `src/lib/demos.ts`:

- `status`:
  - `"active"` — live preview rendered at `/demos/<slug>`.
  - `"draft"` — viewable at `/demos/<slug>` for review, always `noindex, nofollow`, never listed publicly or added to `sitemap.xml`.
  - `"archived"` — swaps the live demo for a neutral "Preview Archived" screen via `<DemoShell />`, always `noindex, nofollow`, never listed publicly.
- `visibility`:
  - `"unlisted"` (**default**) — excluded from main portfolio nav, excluded from `/demos`, excluded from `sitemap.xml`, and emits `robots: { index: false, follow: false }`.
  - `"public"` — opt-in public showcase. When `status === "active"`, appears on `/demos`, is added to `sitemap.xml`, and emits `robots: { index: true, follow: true }` (unless `indexable: false` is also set).
- `indexable` (optional boolean): explicit override for active demos.
- `ogImage`, `favicon`, `themeColor`, `colorScheme`: optional client-branded link preview and browser chrome metadata (portfolio OG image and title never leak into client demos).

### 5. Verify before deploying

```bash
npm run check-demos
npx tsc --noEmit
npm run build
```

To inspect interactively in the browser, run `npm run dev` (stop it before running `npm run build` because both share `.next/`) and open:

```text
http://localhost:3000/demos/<slug>
```

### 6. Shareable URL

Once deployed, send the clean URL directly to the client:

```text
https://sharansuri.in/demos/<slug>
```

## Reference Examples

- **React / Next.js example:** `src/app/(demos)/demos/kanso-studio/` -> `/demos/kanso-studio` (unlisted, custom dark palette, custom Google Fonts, interactive client state).
- **Static HTML/CSS/JS example:** `src/app/(demos)/demos/verve-static/` + `public/demo-bundles/verve-static/` -> `/demos/verve-static` (unlisted, vanilla HTML/CSS/JS bundle).
