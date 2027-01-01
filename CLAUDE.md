# CLAUDE.md - Instructions for Claude Code

## Project Context
The Marvel Multiverse Roadmap is a zero-dependency Vanilla HTML5/CSS3/ES6+ web application tracking **303** curated Marvel screen productions in release order from **1944 to the present (including announced 2027-2029 and TBA titles)** across **7 primary sections** (`All`, `Core Timeline`, `Animation`, `Shorts & Specials`, `LEGO & Crossovers`, `Documentaries & Extras`, and `Legacy & Archive`).

- Live Production: https://marvelroadmap.gravitontva.dev/
- Maintainer: Vaibhav Soni (@VaibhavSoni24)

## Commands
```bash
npm run lint      # Check JS syntax across scripts/, api/, data/, test/
npm test          # Run prerender.js and validate-data.js suite
npm run prerender # Rebuild index.html timeline cards, stats, and JSON-LD
npm start         # Local development server at http://localhost:3000
```

## Critical Rules & Guidelines

1. **Strict ASCII Hyphen Policy**:
   - Zero unicode em-dashes (U+2014) or en-dashes (U+2013) anywhere in the repo.
   - Always use standard ASCII hyphens (`-`) or commas (`, `).

2. **Dataset Synchronization & Re-release Movie Card Rule**:
   - `data/data.json` and `data/data.js` must remain 100% synchronized.
   - Always run `npm test` after editing dataset files to rebuild `index.html`.
   - Verified streaming titles use `watch_providers` (`hotstar`, `vi`, `prime`) with Amazon Associates tag `vaibhavson083-21`, while archival/unstreamed and unreleased titles use `[]` (rendering `Not on major OTT / Archive` or `Upcoming / Not Released Yet` badges). Card ratings use one compact button per card opening a sleek shared `#ratingModal` star picker (poster thumbnail, tier sentiment readout, SVG stars), all 303 cards carry standardized 1-line custom synopses without trailing disambiguating `(YYYY)` year duplicates, Section/Focus/Era/Status controls sit inside a collapsible Filters menu (`Core Timeline` / `All Focus` / `All` Status defaults) beside the View toggle (**Detailed** default on large/landscape screens, **Compact Grid** default on small/portrait screens, persisted in `marvel_roadmap_view_mode_v1`), cards use equal-size **Watched** / **Watching** / **Skip** / **Trailer** buttons (no tick/dot markers; rating locked while watching), multi-episode series unlock **Episode Progress** (`#episodeModal`, custom dark scrollbar) when marked **Watching**, the centered `+ Create Roadmap` button opens a unified Custom Roadmap Builder (smooth custom dark dropdown filters with deferred rendering, HTML5 drag-and-drop reorder, **Organize in Watch Order** button) and lists saved roadmaps in `#customRoadmapDropdown` (with inline edit and custom `#deleteRoadmapModal` confirmation), the UI uses a global Yggdrasil lime-green custom scrollbar, Loki-inspired SVG cursors (`assets/loki-cursor.svg`), and an idle-pausing green smoke cursor trail (`#lokiSmokeCanvas`), **Export Progress** / **Import Progress** transfer all `localStorage` keys (`watched`, `watching`, `skipped`, `ratings`, `episodes`, `customRoadmaps`), card state/filtering uses `cardRefsById` DOM caching + `content-visibility: auto` + reflow-free `IntersectionObserver` tracking, and `vercel.json` redirects legacy `.html` and `.vercel.app` production hosts to `https://marvelroadmap.gravitontva.dev`.
   - **Re-release / Extended Cut Rule**: For re-releases or extended cuts of an already listed movie (e.g., *Avengers: Endgame Encore*, *Spider-Man: (Brand New) Brand New Day*), record ONLY the duration of the newly added scenes/credits in `runtime_mins` and `watch_time`, and describe it neutrally as a re-release noting the extra minutes and scenes (never "Watch only").
   - **Unreleased Lock & Last Updated**: Titles whose `watchable_from_date` (or `release_date` when no earlier date is recorded) is after today or uses a non-exact/unconfirmed release label (`Month YYYY`, `YYYY`, or `Date Not Released Yet`) cannot be marked as watched. Keep the displayed release date accurate, record an earlier `watchable_from_date` only for a verified earlier territory opening, and update `LAST_UPDATED_ISO` / `LAST_UPDATED_DISPLAY` (`DD|MM|YYYY`) in `scripts/prerender.js` on dataset updates.
   - **Default Section, Header Countdown & HUD Pace**: `Core Timeline` is the active default section on load (`index.html` pre-renders all 303 cards for SEO while HUD defaults to `Core Timeline` and `app.js` renders it cleanly). The non-sticky top-center header displays a live second-by-second countdown capsule to the next upcoming dated release (*Avengers: Secret Wars* today) that morphs on hover/tap into an expanded card with a 50% landscape backdrop, `UPCOMING` badge, and conditional Trailer/Official Website CTA. Keep the minimalist Sticky HUD (`LEFT`, `PACE`, `SKIPPED`, `DONE` without a section capsule). `PACE` targets the next upcoming dated movie (`type: 'movie'` with exact `YYYY-MM-DD > today`, ignoring undated TBA entries) in the active section, or December 31 of the current year when no upcoming dated movies exist.

3. **Clean URLs & Routing**:
   - Never use `.html` extensions in internal links. Use `/`, `/support`, `/supporters`, and `/privacy-policy`.
   - Legacy `.html` routes must redirect via HTTP 308 in `vercel.json`.
   - Google verification file (`google28ae9fc02e0b86f1.html`) must return HTTP 200 directly.

4. **Code Architecture**:
   - Zero external frontend frameworks (no React, Next.js, Vue, or Tailwind).
   - Core files:
     - `index.html`: Pre-rendered roadmap layout with SSR cards and JSON-LD graph.
     - `pages/privacy-policy.html`: Zero-tracking privacy and data policy.
     - `pages/support.html`: Buy Me a Coffee direct transfer page.
     - `pages/supporters.html`: Hall of Supporters & Contributors directory.
     - `scripts/app.js`: Main roadmap state, HUD pace calculator, filtering, modals.
     - `scripts/support.js`: Toast notifications & one-click clipboard copy.
     - `scripts/supporters.js`: Tab switching & dynamic GitHub avatar resolution.
     - `scripts/prerender.js`: Automated pre-render generator.
     - `style/style.css`: Handcrafted modern Vanilla CSS.

5. **Contributor Protocol**:
   - Project Owner (Vaibhav Soni) is Lead Maintainer and not listed in external contributor cards on `pages/supporters.html`.
   - Contributor avatars are dynamically loaded via `https://github.com/<username>.png?size=96` with SVG fallback.

6. **Windows Git Execution**:
   - When executing git write operations (`commit`, `push`, `checkout`) on Windows, use elevated/unsandboxed execution (`BypassSandbox: true`).

7. **Responsive & Multi-Device Standards**:
   - Desktop layout (> 1024px) is complete and must not be modified.
   - All mobile and tablet styling must reside strictly within media queries (`max-width: 1024px`, `max-width: 680px`, `max-width: 480px`, `max-width: 360px`).
   - Ensure zero horizontal scroll (`scrollWidth <= innerWidth`) across all viewports.
