# 🛠️ Architecture & Technical Specification

The **Marvel Multiverse Roadmap** is engineered using pure Vanilla Web technologies with zero heavy dependencies, achieving sub-second load times, 100% SEO indexability, and clean mobile performance.

---

## 🏗️ Architecture Overview

```text
┌────────────────────────────────────────────────────────┐
│                     Client Browser                     │
│  ┌───────────────┐  ┌────────────────┐  ┌───────────┐  │
│  │ Semantic HTML │  │ Glassmorph CSS │  │ App State │  │
│  │ (Pre-rendered)│  │ (Custom Props) │  │  (app.js) │  │
│  └───────────────┘  └────────────────┘  └─────┬─────┘  │
│                                               │        │
│          ┌────────────────────────────────────┼──────┐ │
│          ▼                                    ▼      │ │
│   LocalStorage                        DOM Updates    │ │
│   - Watched / Watching / Skipped      - Sticky HUD   │ │
│   - Episode Progress & Roadmaps       - Focus/View   │ │
│   - Star Ratings & View Mode          - Modals       │ │
└───────────────────────────────────────────────┼────────┘
                                                │ fetch()
                                                ▼
                                    ┌───────────────────────┐
                                    │ Vercel Serverless API │
                                    │     /api/presence     │
                                    └───────────────────────┘
```

---

## 1. Zero-Dependency Vanilla Core

Instead of heavyweight frontend frameworks (React, Next.js, Vue) that ship megabytes of JavaScript runtime overhead, this application uses:
* **HTML5**: Fully semantic structure (`<header>`, `<main>`, `<article>`, `<details>`, `<ol>`).
* **Vanilla JavaScript (ES6+)**: Cached card DOM references (`cardRefsById`), `DocumentFragment` batch filtering, `O(1)` card state syncing, and reflow-free `IntersectionObserver` scroll tracking with 0 external npm dependencies.
* **Modern CSS3**: GPU-optimized dark surfaces (`content-visibility: auto`, layout/paint containment), crisp glassmorphism on chrome overlays, and CSS custom properties.

---

## 2. Static Pre-Rendering Pipeline (`scripts/prerender.js`)

To ensure search engines (Googlebot, Bing) and non-JavaScript clients can immediately parse all 303 title cards:
* **Build Step**: `npm run prerender` executes `node scripts/prerender.js`.
* **Output**:
  * Injects all 303 fully formed `<li class="timeline-item">` elements directly into `index.html` for search crawlability while `Core Timeline` (125 titles) loads as the active default view in client JavaScript.
  * Computes initial `Core Timeline` HUD values (`LEFT`, `PACE`) for instant first-paint display (targeting the section's next upcoming dated movie or December 31 of the current year when none exist).
  * Pre-renders the top-center upcoming release countdown capsule & morphing overlay card (`#upcomingCountdownShell`).
  * Injects 303-item Schema.org `ItemList`, `WebApplication`, and `FAQPage` JSON-LD structured data.

---

## 3. Responsive Multi-Device Architecture

The interface adapts seamlessly across all display form factors without layout distortion or horizontal overflow:

* **Desktop (> 1024px)**: Dual alternating timeline with central 600px gradient rail, 520px cards, and spacious ambient hero canvas.
* **Tablets (681px - 1024px)**: Single rail layout with cards constrained to `max-width: 580px` to maintain cinematic aspect ratio.
* **Mobile (≤ 680px)**: Header actions switch to symmetric touch-friendly rows, cards convert to vertical column banners with top-rounded media (`border-radius: var(--radius-lg) var(--radius-lg) 0 0`), and floating buttons integrate iOS safe-area insets (`env(safe-area-inset-bottom)`).
* **Compact Mobile (≤ 480px)**: Timeline rail shifts inward to `20px` and node to `28px`, saving `20px+` of width; action buttons (**Watched**, **Watching**, **Skip**, **Trailer**) align symmetrically at equal widths.
* **Ultra-Small Displays (≤ 360px)**: Timeline rail compacts to `15px`, and card action buttons wrap gracefully into balanced 2x2 rows.

---

## 4. Stacking Context & Z-Index Hierarchy

The application maintains a strict z-index stacking model to prevent card overlap while scrolling past sticky navigation:

| Layer | CSS Class / Selector | `z-index` | Purpose |
| :--- | :--- | :---: | :--- |
| **Cursor Smoke Canvas** | `#lokiSmokeCanvas` | `9999` | Non-interactive fixed green smoke cursor trail (disabled on touch/reduced-motion) |
| **Toast Notifications** | `.toast-container` | `1100` | Always on top of all modals and menus |
| **Shared Dialog Overlays** | `.modal-overlay` (`#trailerModal`, `#ratingModal`, `#episodeModal`, `#roadmapBuilderModal`, `#deleteRoadmapModal`) | `1000` | Fullscreen backdrop dialogs for trailers, compact star rating, episode tracking, custom roadmaps, and delete confirmations |
| **Online Presence Badge** | `.online-presence` | `100` | Fixed top-right live visitor indicator |
| **Floating Navigation** | `.floating-fab` | `95` | Bottom-left & bottom-right jump FABs |
| **Sticky HUD Rail** | `.sticky-hud-rail` | `90` | Floats cleanly above all scrolling cards |
| **Timeline Nodes** | `.timeline-node` | `10` | Central numbered milestone circles |
| **Central Rail Line** | `.timeline-central-rail` | `1` | Alternating gradient timeline spine |
| **Dynamic Hero Canvas** | `.hero-bg` | `0` | Crossfading ambient poster background |

---

## 5. Live Telemetry (`/api/presence`)

The online presence indicator at the top right displays active visitors without requiring continuous WebSockets:
* A lightweight Vercel Serverless Function tracks active sessions via ephemeral memory with expiration timestamps.
* The frontend heartbeats periodically using `fetch('/api/presence', { cache: 'no-store' })`.
* Graceful fallback defaults to `1 online` if offline or deployed locally.

---

## 6. Automated CI/CD & Testing Suite

Every pull request and push to `main` executes GitHub Actions (`.github/workflows/ci-cd.yml`):
* `npm run lint`: Verifies syntax across all JS files via `node --check`.
* `npm test`: Executes `test/validate-data.js`:
  * Validates sequential dataset integrity (1 to 303) across the 6 content categories.
  * Asserts all 606 portrait and landscape WebP images (plus JPEG fallbacks) exist on disk.
  * Asserts all community documents (`README.md`, `CONTRIBUTING.md`, `CONTRIBUTORS.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `CITATION.cff`) exist.
  * Enforces strict default section (`Core Timeline`), minimalist Sticky HUD, end-of-year pace calculation, asset cache versions, and zero prohibited dashes across all source, data, and `wiki/*.md` files.
