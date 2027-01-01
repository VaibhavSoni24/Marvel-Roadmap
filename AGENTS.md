# 🤖 AGENTS.md - AI Coding Assistant & Contributor Guide

Welcome! This document provides operating instructions, architectural guidelines, and strict rules for AI assistants (Antigravity, Claude Code, Cursor, GitHub Copilot, Gemini CLI, etc.) and human contributors working on the **Marvel Multiverse Roadmap** repository.

---

## 🧭 Project Overview

The **Marvel Multiverse Roadmap** is an interactive, zero-dependency release-order Marvel screen tracker across **303** curated Marvel productions (spanning **1944 to the present, plus confirmed 2027-2029 & TBA announcements**) organized into **7 primary sections**.

- **Production URL**: [https://marvelroadmap.gravitontva.dev/](https://marvelroadmap.gravitontva.dev/)
- **Repository**: [https://github.com/VaibhavSoni24/Marvel-Roadmap](https://github.com/VaibhavSoni24/Marvel-Roadmap)
- **Maintainer & Creator**: Vaibhav Soni ([@VaibhavSoni24](https://github.com/VaibhavSoni24))

---

## 🛠️ Architecture & Tech Stack

This project deliberately avoids heavyweight frameworks (React, Next.js, Vue, Tailwind) to maintain maximum speed, zero build-step fragility, and complete transparency.

| Component | Technology | Description |
| :--- | :--- | :--- |
| **Frontend Layout** | Semantic HTML5 | Pre-rendered SSR for instant crawlability and zero-JS accessibility |
| **Styling** | Vanilla CSS3 | Custom dark glassmorphic design, CSS variables, responsive timeline rail |
| **Interactivity** | Vanilla ES6+ | State management, LocalStorage synchronization (with legacy v1 ID migration), section-scoped HUD pace calculator |
| **Dataset** | JSON / JS | 303 curated titles across 7 sections in `data/data.json` and mirrored in `data/data.js` |
| **SSR Pre-Renderer** | Node.js | `scripts/prerender.js` generates static cards, SEO tags, and JSON-LD |
| **Telemetry** | Vercel Serverless | Lightweight presence heartbeat endpoint (`api/presence.js`) |
| **CI/CD** | GitHub Actions | Automated linting, test suite, Vercel deployment, and production smoke tests |

---

## 📁 Repository Directory Structure

```text
Marvel Roadmap/
├── .github/
│   └── workflows/
│       └── ci-cd.yml          # GitHub Actions automated CI/CD pipeline
├── api/
│   └── presence.js            # Vercel serverless live presence heartbeat endpoint
├── assets/                    # Static branding, vector icons, provider badges & payment assets
│   └── providers/             # High-resolution vector badges for streaming platforms
├── data/
│   ├── data.js                # JavaScript dataset of all 303 Marvel titles
│   └── data.json              # JSON export of the 303-title roadmap dataset
├── pages/
│   ├── privacy-policy.html    # Zero-tracking privacy and data policy documentation
│   ├── support.html           # Dedicated Buy Me a Coffee & direct transfer page
│   └── supporters.html        # Community Hall of Supporters & Contributors hall of fame
├── poster/                    # High-resolution media repository
│   ├── portrait/              # Compressed portrait posters (.webp & .jpg)
│   └── landscape/             # Compressed landscape backdrops (.webp & .jpg)
├── scripts/
│   ├── app.js                 # Application state, HUD calculations & interactivity
│   ├── prerender.js           # Automated SSR generator for cards, SEO & schema
│   ├── support.js             # Toast notifications & one-click clipboard copy
│   ├── supporters.js          # Tab switching & dynamic GitHub avatar resolution
│   └── sync-wiki.js           # Project wiki synchronization script
├── style/
│   └── style.css              # Handcrafted modern Vanilla CSS with dark theme
├── test/
│   └── validate-data.js       # Automated dataset, media, and SEO test suite
├── wiki/                      # Markdown guides synced with GitHub Wiki
├── AGENTS.md                  # Unified AI coding assistant guidelines (this file)
├── CLAUDE.md                  # Anthropic Claude-specific instructions
├── CITATION.cff               # Academic and research citation metadata
├── CODE_OF_CONDUCT.md         # Community behavior standards and pledge
├── CONTRIBUTING.md            # Guidelines for contributors and PR submission
├── CONTRIBUTORS.md            # Recognition of project authors and contributors
├── google28ae9fc02e0b86f1.html # Google Search Console verification token
├── index.html                 # Semantic HTML5 layout with rich SEO & JSON-LD
├── LICENSE                    # MIT License
├── manifest.json              # Web App Manifest for PWA and discoverability
├── og-image.jpg               # High-resolution social media sharing preview card
├── package.json               # NPM scripts, test commands, and project metadata
├── README.md                  # Comprehensive project documentation
├── robots.txt                 # Search engine crawler instructions
├── SECURITY.md                # Security policy and vulnerability reporting
├── sitemap.xml                # XML sitemap for search engine indexing
└── vercel.json                # Vercel routing, rewrites, redirects & headers
```

---

## ⚡ Essential Commands

Always run these commands before submitting changes:

```bash
# Lint JavaScript syntax across all scripts
npm run lint

# Pre-render HTML and run full validation test suite
npm test

# Run SSR pre-renderer independently
npm run prerender

# Start local preview server at http://localhost:3000
npm start
```

---

## 🚨 Strict Non-Negotiable Rules for Agents

### 1. Zero Prohibited Dashes (Strict ASCII Hyphens Only)
- **NEVER** use unicode em-dashes (U+2014) or en-dashes (U+2013) anywhere in HTML, JavaScript, JSON, CSS, Markdown, or workflow files.
- Always use standard ASCII hyphens (`-`) or commas (`, `).
- CI/CD will strictly fail if any prohibited dash is detected.

### 2. Dataset Synchronization (`data.json` & `data.js`), 7 Primary Sections & Re-release Rule
- Whenever adding, editing, or correcting an entry in `data/data.json`, you **MUST** ensure `data/data.js` matches it identically.
- Every entry's `category` must belong to one of the 6 content sections: `Core Timeline`, `Animation`, `Shorts & Specials`, `LEGO & Crossovers`, `Documentaries & Extras`, or `Legacy & Archive` (all 6 combine in the 7th view, `All - Complete Catalogue`).
- After modifying either dataset file, always execute `npm test` so that `scripts/prerender.js` rebuilds `index.html`.
- Verified streaming titles include a `watch_providers` array (`['hotstar']`, `['vi']`, `['prime']`, etc.) with Amazon Associates tag `vaibhavson083-21`; obscure/archival releases unavailable on major OTT platforms and unreleased titles use `[]` so the UI renders honest `Not on major OTT / Archive` or `Upcoming / Not Released Yet` status badges instead of fallback links. Personal 1-10 ratings open in a single shared `#ratingModal` star picker (`openRatingModal`) with poster preview, progressive golden star highlights, and sentiment tier labels rather than inline 10-button popovers inside every card, and all 303 cards use concise custom 1-line synopses without trailing disambiguating `(YYYY)` year duplicates (`formatTitleWithYear`).
- **Quick Filters, Filter Menu & View Density**: Section (`Core Timeline` default), Focus (`All Focus` default), `#eraDropdown` (`Phase 1-6` / `1940s-TBA`), and Status (`All` default) controls reside inside a collapsible unified **Filters** menu (`#filterMenuToggleBtn` / `#filterMenuPanel`) below Search on the left, while **Detailed / Compact Grid** view controls (`marvel_roadmap_view_mode_v1`) sit on the right. Without a saved manual override, View defaults to **Detailed** on large landscape screens and **Compact Grid** on smaller/portrait screens (`getDefaultViewMode`), leaving the desktop Detailed alternating timeline (> 1024px) completely unchanged. Card action buttons (**Watched**, **Watching**, **Skip**, **Trailer**) are equal-sized with no tick/dot icons; marking a multi-episode series as **Watching** unlocks `#episodeModal` (custom dark scrollbar) while keeping ratings locked; the centered **+ Create Roadmap** button opens a single unified Custom Roadmap Builder (smooth GPU-composited custom dropdowns with deferred catalog rendering, HTML5 drag-and-drop reorder, **Organize in Watch Order** button) and stores saved roadmaps inside `#customRoadmapDropdown` (with inline Edit and custom `#deleteRoadmapModal` Delete confirmation); the site uses a global Yggdrasil lime-green custom scrollbar, custom Loki-inspired SVG cursors (`assets/loki-cursor.svg` / `assets/loki-cursor-pointer.svg`), and an idle-pausing green smoke cursor trail (`#lokiSmokeCanvas`, auto-disabled on touch/reduced-motion); **Export Progress** / **Import Progress** transfer every local state key (`watched`, `watching`, `skipped`, `ratings`, `episodes`, `customRoadmaps`) strictly in browser `localStorage`. All HUD counters, `Continue`, and `Go to Bottom` dynamically scope to the active Section, Focus, Era, or Custom Roadmap filters, backed by `cardRefsById` DOM caching, `content-visibility: auto`, and reflow-free `IntersectionObserver` updates for zero-lag performance.
- **Section-Scoped Tracking & Default View**: `Core Timeline` (125 titles) is the active default section on load. Switching between the 7 sections dynamically scopes the minimalist Sticky HUD (`LEFT`, `PACE`, `SKIPPED`, `DONE`, with no section capsule pill), `Continue`, and `Go to Bottom` calculations exclusively to the active section. `PACE` targets the next upcoming dated movie (`type: 'movie'` with exact `YYYY-MM-DD > today`, ignoring undated TBA entries) within the active section, or falls back to December 31 of the current year when the section has no upcoming dated movies.
- **Re-release / Extended Cut Movie Card Rule**: Whenever adding or updating a theatrical re-release or extended cut of a movie already present in the roadmap (such as *Avengers: Endgame Encore* or *Spider-Man: (Brand New) Brand New Day*), `runtime_mins` and `watch_time` **MUST** count only the duration of the newly added scenes (extended sequences, mid-credits, and post-credits stingers) rather than re-counting the original film's full runtime. The `description` must neutrally state that the card is a re-release / extended cut and summarize the extra minutes and added scenes (never use imperative commands like "Watch only").
- **Header Upcoming Countdown Capsule**: `.header-top-row` hosts a non-sticky top-center live second-by-second countdown capsule (`#upcomingCountdownShell`) targeting the next upcoming exact-dated release (`Avengers: Secret Wars` as of December 20, 2026). Hovering/tapping smoothly morphs the capsule into an overlay card featuring the title's landscape poster at 50% opacity, `UPCOMING` badge, expanded countdown numerals, short description, and Trailer or Official Website CTA button (`Trailer` when released, `Official Website` when trailer is unavailable).
- **Unreleased Lock Policy**: Titles whose `watchable_from_date` (or `release_date` when no earlier date is recorded) is after the current local date or uses an unconfirmed/non-exact release window (`Month YYYY`, `YYYY`, or `Date Not Released Yet`) are automatically locked from being marked as watched in both SSR pre-rendering and runtime JS (`isTitleUnreleased`). Keep the displayed `release_date` accurate, record an earlier `watchable_from_date` only when a verified territory release warrants it, and update `LAST_UPDATED_ISO` / `LAST_UPDATED_DISPLAY` in `scripts/prerender.js` whenever updating the dataset.

### 3. Clean URLs & Routing
- Never link to `.html` in internal hrefs or sitemaps. Use clean URLs:
  - Homepage: `/`
  - Support: `/support`
  - Supporters: `/supporters`
  - Privacy Policy: `/privacy-policy`
- The Google Site Verification file (`google28ae9fc02e0b86f1.html`) must remain accessible directly at its root path with an HTTP 200 status.
- Legacy `.html` extensions and legacy `*.vercel.app` production hosts redirect permanently (HTTP 308) to `https://marvelroadmap.gravitontva.dev` in `vercel.json`.

### 4. Contributor Recognition Protocol
- **Maintainer**: Vaibhav Soni is recognized as Project Creator and Lead Maintainer (Owner). He must **NOT** be included in the external code contributor cards on `pages/supporters.html`.
- **Open-Source Contributors**: External contributors (e.g., Saumya Soni) are celebrated on `pages/supporters.html`, `CONTRIBUTORS.md`, `README.md`, and `wiki/`.
- Real GitHub avatars are dynamically fetched using `https://github.com/<username>.png?size=96` with automatic fallback to GitHub's official logo SVG.

### 5. Windows Shell & Git Execution
- On Windows operating systems, execute git write operations (`git add`, `git commit`, `git push`, `git checkout`) with unsandboxed/elevated permissions (`BypassSandbox: true`).
- In PowerShell, avoid shell command substitutions like `&&` across different commands; prefer sequential `;` execution or separate tool calls.

### 6. Desktop UI Preservation & Responsive Standards
- **Desktop Layout (> 1024px) is Final**: Never alter the desktop timeline structure, alternating left/right layout, 520px card widths, or 600px centered rail.
- **Responsive Rules in Media Queries**: All tablet and mobile styling must reside strictly in `@media (max-width: 1024px)`, `@media (max-width: 680px)`, `@media (max-width: 480px)`, and `@media (max-width: 360px)`.
- Always verify that `scrollWidth <= innerWidth` (zero horizontal scroll) across all tested viewports (320px, 360px, 390px, 768px, 1024px).

---

## 🧪 Testing & Verification Checklist

Before pushing or completing any turn:
- [ ] Run `npm run lint` - 0 errors allowed.
- [ ] Run `npm test` - validates 303 titles, 606 WebP media files, 7 primary sections, clean URLs, JSON-LD schema, and zero em-dash policy.
- [ ] Verify `git diff --exit-code` - ensure no unintended drift or uncommitted pre-render outputs.
- [ ] Push to `main` and verify that the GitHub Actions CI/CD workflow passes all quality checks, Vercel deployment, and live production smoke tests.
