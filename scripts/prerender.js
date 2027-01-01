/**
 * Pre-render Build Script for Marvel Multiverse Roadmap
 * 
 * 1. Pre-renders all title cards into index.html (#timelineList)
 * 2. Generates complete ItemList JSON-LD with exact #title-card-{id} anchors
 * 3. Injects visible FAQ section and matching FAQPage schema
 * 4. Ensures consistent titles and meta descriptions across HTML, OG, Twitter, and Schema
 * 5. Pre-populates initial HUD statistics for instant non-JS presentation
 */

const fs = require('fs');
const path = require('path');

const dataPath = path.resolve(__dirname, '../data/data.json');
const indexHtmlPath = path.resolve(__dirname, '../index.html');

const items = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

console.log(`🎬 Loaded ${items.length} titles from data.json.`);

const totalItems = items.length;
const categoryCounts = items.reduce((acc, it) => {
  acc[it.category] = (acc[it.category] || 0) + 1;
  return acc;
}, {});

// 1. Calculate HUD initial values (scoped to default section: Core Timeline)
const DEFAULT_SECTION = 'Core Timeline';
const defaultSectionItems = items.filter(it => it.category === DEFAULT_SECTION);
const activeInitialItems = defaultSectionItems.length > 0 ? defaultSectionItems : items;
const initialTotalCount = activeInitialItems.length;

let totalRuntimeMins = 0;
activeInitialItems.forEach(it => {
  totalRuntimeMins += (it.runtime_mins || 120);
});
const totalHours = Math.floor(totalRuntimeMins / 60);
const totalMins = totalRuntimeMins % 60;
const hudHoursFormatted = `${totalHours}h ${totalMins.toString().padStart(2, '0')}m`;

const LAST_UPDATED_ISO = '2027-01-01';
const LAST_UPDATED_DISPLAY = '01|01|2027';
const ASSET_VERSION = 'v=20261218_5';

const nextUpcomingMovieDate = activeInitialItems.reduce((nextDate, item) => {
  if (
    item.type === 'movie' &&
    /^\d{4}-\d{2}-\d{2}$/.test(item.release_date) &&
    item.release_date > LAST_UPDATED_ISO &&
    (!nextDate || item.release_date < nextDate)
  ) {
    return item.release_date;
  }
  return nextDate;
}, null);
const targetPaceDate = nextUpcomingMovieDate || `${LAST_UPDATED_ISO.slice(0, 4)}-12-31`;
const refDate = new Date(`${LAST_UPDATED_ISO}T00:00:00`);
const diffDays = Math.max(1, Math.ceil((new Date(`${targetPaceDate}T00:00:00`) - refDate) / (1000 * 60 * 60 * 24)));
const paceFormatted = `${((totalRuntimeMins / 60) / diffDays).toFixed(1)}h/d`;

const LOCK_ICON_SVG = `<svg class="watched-lock-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>`;

console.log(`📊 Initial HUD (${DEFAULT_SECTION}): ${hudHoursFormatted} left, ${paceFormatted} pace (target ${targetPaceDate}), ${initialTotalCount} section titles / ${items.length} total`);

function formatTitleWithYear(item) {
  if (!item) return '';
  const yr = item.year != null ? String(item.year) : '';
  if (!yr || (yr !== 'TBA' && new RegExp(`\\b${yr}\\b`).test(item.title))) {
    return item.title;
  }
  return `${item.title} (${yr})`;
}

// 2. Generate Compact Card Rating Trigger HTML (shared modal picker avoids 3,000+ inline buttons)
function getRatingWidgetHtml(item, title) {
  const isSeriesMulti = item.type === 'series' && (item.episodes || 1) > 1;
  const totalEps = item.episodes || 1;
  const epHtml = isSeriesMulti
    ? `
                  <button type="button" class="episode-tracker-btn is-locked" data-id="${item.id}" aria-disabled="true" title="Mark as watching to track episodes">
                    <svg class="rating-lock-icon" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                      <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                    </svg>
                    <span class="ep-tracker-value">Ep 1/${totalEps}</span>
                  </button>`
    : '';
  return `${epHtml}
                  <div class="user-rating-widget" data-id="${item.id}">
                    <button type="button" class="user-rating-btn is-locked" data-id="${item.id}" aria-disabled="true" title="Mark as watched to rate">
                      <svg class="rating-lock-icon" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                        <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                      </svg>
                      <span class="user-rating-value">Rate</span>
                    </button>
                  </div>`;
}

const AMAZON_ASSOCIATE_TAG = 'vaibhavson083-21';

function getWatchProvidersHtml(item, isUnreleased = false, isEager = false) {
  if (isUnreleased) {
    return `              <div class="card-watch-on">
                <span class="watch-on-label">WATCH ON</span>
                <div class="watch-provider-icons"><span class="watch-on-pill is-upcoming">Upcoming / Not Released Yet</span></div>
              </div>`;
  }

  const providers = Array.isArray(item.watch_providers) ? item.watch_providers : [];
  if (providers.length === 0) {
    return `              <div class="card-watch-on">
                <span class="watch-on-label">WATCH ON</span>
                <div class="watch-provider-icons"><span class="watch-on-pill is-archive">Not on major OTT / Archive</span></div>
              </div>`;
  }

  const providerMeta = {
    hotstar: {
      name: 'Disney+ Hotstar',
      title: 'Stream on Disney+ Hotstar',
      url: `https://www.hotstar.com/in/explore?search_query=${encodeURIComponent(item.title)}`,
      icon: '/assets/providers/hotstar.webp'
    },
    vi: {
      name: 'Vi Movies & TV',
      title: 'Watch on Vi Movies & TV',
      url: `https://www.vimoviesandtv.in/search?q=${encodeURIComponent(item.title)}`,
      icon: '/assets/providers/vi.webp'
    },
    prime: {
      name: 'Amazon Prime Video',
      title: 'Rent / Buy on Amazon Prime Video',
      url: `https://www.amazon.in/s?k=${encodeURIComponent(item.title)}+${item.type === 'series' ? 'series' : 'movie'}&i=instant-video&tag=${AMAZON_ASSOCIATE_TAG}`,
      icon: '/assets/providers/prime.webp'
    }
  };

  const badges = providers.map(p => {
    const meta = providerMeta[p];
    if (!meta) return '';
    return `<a href="${meta.url}" target="_blank" rel="noopener noreferrer" class="provider-badge" title="${meta.title}"><img src="${meta.icon}" alt="${meta.name}" width="34" height="34" loading="${isEager ? 'eager' : 'lazy'}" decoding="async" /></a>`;
  }).filter(Boolean).join('');

  if (!badges) {
    return `              <div class="card-watch-on">
                <span class="watch-on-label">WATCH ON</span>
                <div class="watch-provider-icons"><span class="watch-on-pill is-archive">Not on major OTT / Archive</span></div>
              </div>`;
  }

  return `              <div class="card-watch-on">
                <span class="watch-on-label">WATCH ON</span>
                <div class="watch-provider-icons">${badges}</div>
              </div>`;
}

// 3. Generate HTML for all title cards
const eagerCoreIds = new Set(activeInitialItems.slice(0, 4).map(it => it.id));
const cardsHtml = items.map((item, index) => {
  const sideClass = (index % 2 === 0) ? 'side-left' : 'side-right';
  const isEager = eagerCoreIds.has(item.id);
  const watchableDate = item.watchable_from_date || item.release_date;
  const isUnreleased = Boolean(!watchableDate || !/^\d{4}-\d{2}-\d{2}$/.test(watchableDate) || watchableDate > LAST_UPDATED_ISO);

  let badgeClass = 'badge-core';
  if (item.category === 'Animation') badgeClass = 'badge-animation';
  else if (item.category === 'Shorts & Specials') badgeClass = 'badge-shorts';
  else if (item.category === 'LEGO & Crossovers') badgeClass = 'badge-lego';
  else if (item.category === 'Documentaries & Extras') badgeClass = 'badge-docs';
  else if (item.category === 'Legacy & Archive') badgeClass = 'badge-legacy-archive';

  let watchTimeHtml = '';
  if (item.type === 'series') {
    watchTimeHtml = `
                    <div class="card-watch-stats">
                      <div class="series-stats-grid">
                        <div class="series-stat-col">
                          <span class="watch-stat-label">Total Time</span>
                          <span class="watch-stat-value">${item.total_watch_time || item.watch_time}</span>
                        </div>
                        <div class="series-stat-col">
                          <span class="watch-stat-label">Avg / Ep</span>
                          <span class="watch-stat-value">${item.avg_watch_time || '45m / ep'}</span>
                        </div>
                        <div class="series-stat-col">
                          <span class="watch-stat-label">Episodes</span>
                          <span class="watch-stat-value">${item.episodes || 1} eps</span>
                        </div>
                      </div>
                    </div>`;
  } else {
    watchTimeHtml = `
                    <div class="card-watch-stats">
                      <div class="watch-stat-row">
                        <span class="watch-stat-label">Watch Time:</span>
                        <span class="watch-stat-value">${item.watch_time}</span>
                      </div>
                    </div>`;
  }

  const ratingWidget = getRatingWidgetHtml(item, item.title.replace(/"/g, '&quot;'));

  return `        <li class="timeline-item ${sideClass}${isUnreleased ? ' is-unreleased' : ''}" id="title-card-${item.id}" data-id="${item.id}">
          <div class="timeline-node" aria-hidden="true">
            <span>${item.id}</span>
          </div>
          <article class="timeline-card">
            <div class="card-media">
              <img 
                class="card-poster-img"
                src="${item.poster_portrait}?${ASSET_VERSION}" 
                onerror="this.onerror=null; this.src='${item.poster_portrait_fallback || 'poster/portrait/' + item.id + '.jpg'}?${ASSET_VERSION}'"
                alt="${formatTitleWithYear(item)} poster" 
                loading="${isEager ? 'eager' : 'lazy'}" 
                decoding="async"
                ${isEager ? 'fetchpriority="high" ' : ''}width="145" 
                height="215"
              />
              <span class="card-runtime-pill">${item.type === 'series' ? (item.episodes + ' eps') : item.watch_time}</span>
            </div>

            <div class="card-body">
              <div class="card-topline">
                <span class="card-index">#${item.id} / ${totalItems}</span>
                <time class="card-date">${item.release_date}</time>
                <span class="card-universe-badge ${badgeClass}">${item.category}</span>
              </div>

              <h2 class="card-title">${item.title}</h2>
              ${item.description ? `<p class="card-summary">${item.description}</p>` : ''}

              ${watchTimeHtml}

              <div class="card-ratings-row">
                <div class="official-score" title="${item.rating_source || 'Score'}">
                  <span class="score-badge">★ ${item.rating}</span>
                  <span class="score-sub">${item.rating_source || 'Score'}${item.rating_secondary ? ` · ${item.rating_secondary}` : ''}</span>
                </div>
                <div class="card-tracker-pills">
${ratingWidget}
                </div>
              </div>

${getWatchProvidersHtml(item, isUnreleased, isEager)}

              <div class="card-actions">
                <button type="button" class="btn-card btn-watched${isUnreleased ? ' is-unreleased' : ''}" data-id="${item.id}" ${isUnreleased ? `disabled aria-disabled="true" title="Releases on ${item.release_date} - cannot mark as watched yet"` : 'title="Toggle watched status"'}>
                  ${isUnreleased ? `${LOCK_ICON_SVG} Unreleased` : 'Watched'}
                </button>
                <button type="button" class="btn-card btn-watching${isUnreleased ? ' is-unreleased' : ''}" data-id="${item.id}" ${isUnreleased ? `disabled aria-disabled="true" title="Releases on ${item.release_date} - cannot mark as watching yet"` : 'title="Mark as currently watching"'}>
                  ${isUnreleased ? `${LOCK_ICON_SVG} Watching` : 'Watching'}
                </button>
                <button type="button" class="btn-card btn-skip" data-id="${item.id}" title="Skip this title in watch time calculations">
                  Skip
                </button>
                ${item.trailer ? `<button type="button" class="btn-card btn-trailer" data-id="${item.id}" data-trailer="${item.trailer}" data-title="${item.title.replace(/"/g, '&quot;')}" title="Watch Official Trailer">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
                  Trailer
                </button>` : (item.official_url ? `<a class="btn-card btn-trailer" href="${item.official_url}" target="_blank" rel="noopener noreferrer" title="${item.type === 'series' ? 'Official Marvel series page' : 'Official Marvel movie page'}">Details</a>` : '')}
              </div>
            </div>
          </article>
        </li>`;
}).join('\n');

// 4. Generate JSON-LD Structured Data
const jsonLdItemListElements = items.map(item => ({
  '@type': 'ListItem',
  position: item.id,
  name: formatTitleWithYear(item),
  url: `https://marvelroadmap.gravitontva.dev/#title-card-${item.id}`,
  image: `https://marvelroadmap.gravitontva.dev/${item.poster_portrait}`,
  description: item.description || `${item.title} released in ${item.year} part of ${item.universe}.`
}));

const faqs = [
  {
    q: 'What is the Marvel Multiverse Roadmap?',
    a: `It is a complete release-order guide and personal watch tracker covering ${totalItems} Marvel screen productions from Captain America (1944) through the latest releases, organized into seven primary sections: All, Core Timeline (default view), Animation, Shorts & Specials, LEGO & Crossovers, Documentaries & Extras, and Legacy & Archive.`
  },
  {
    q: 'How are the seven roadmap sections organized?',
    a: `Core Timeline (${categoryCounts['Core Timeline'] || 0}, selected by default) tracks the main live-action movies and scripted series; All - Complete Catalogue (${totalItems}) displays every included Marvel screen production in chronological release order; Animation (${categoryCounts['Animation'] || 0}) unites animated films, TV series, anime, and Marvel Rising; Shorts & Specials (${categoryCounts['Shorts & Specials'] || 0}) covers One-Shots, web shorts, and Special Presentations; LEGO & Crossovers (${categoryCounts['LEGO & Crossovers'] || 0}) groups LEGO and franchise crossovers; Documentaries & Extras (${categoryCounts['Documentaries & Extras'] || 0}) collects behind-the-scenes specials; and Legacy & Archive (${categoryCounts['Legacy & Archive'] || 0}) preserves vintage serials, TV films, pilots, and motion comics.`
  },
  {
    q: 'Do watch-time calculations, Pace, Continue, and Go to Bottom adapt per section?',
    a: 'Yes. Selecting any section recalculates the Sticky HUD (LEFT, PACE, SKIPPED, DONE, and progress bar) as well as Continue and Go to Bottom strictly for that section in real time. Each section calculates daily PACE against its next upcoming dated movie (Core Timeline targets Avengers: Secret Wars on December 17, 2027; Animation and All target Spider-Man: Beyond the Spider-Verse on June 18, 2027), ignoring undated TBA entries; sections without a dated upcoming movie target December 31 of the current year.'
  },
  {
    q: 'What is the best Marvel and Avengers watch order?',
    a: `This Marvel Multiverse roadmap uses release order for its ${totalItems} curated screen titles. It includes the Avengers films alongside MCU movies and series, X-Men, Spider-Man, animation, shorts, specials, and legacy adaptations, preserving theatrical order, character introductions, and post-credits callbacks.`
  },
  {
    q: 'How do theatrical re-releases and extended cuts count toward watch time?',
    a: 'For theatrical re-releases or extended cuts of movies already on the roadmap (such as Avengers: Endgame Encore or Spider-Man: (Brand New) Brand New Day), the watch time reflects only the newly added footage, mid-credits, and post-credits scenes rather than re-counting the original film.'
  },
  {
    q: 'Why are upcoming titles like Avengers: Secret Wars, X-Men, and Shang-Chi 2 locked from being marked as watched?',
    a: 'Every confirmed upcoming movie and series (both dated releases and TBA titles marked Date Not Released Yet) stays locked until its watchable date arrives. Verified earlier territory openings can unlock watching without changing the displayed release date.'
  },
  {
    q: 'Can I track my watch progress, episode progress, custom roadmaps, and ratings privately?',
    a: 'Yes. The roadmap includes Watched, Watching (with per-episode tracking for multi-episode series), and Skip toggles, a section-aware daily watch pace calculator HUD, drag-and-drop Custom Roadmaps with an Organize in Watch Order button, and a compact 1-10 star rating modal unlocked after watching a title. All data stays strictly in this browser. Use Export Progress and Import Progress to back up or move everything (including episodes and custom roadmaps) between site addresses or browsers.'
  }
];

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': 'https://marvelroadmap.gravitontva.dev/#website',
      'url': 'https://marvelroadmap.gravitontva.dev/',
      'name': 'Marvel Multiverse Roadmap',
      'description': `Release-order Marvel and Avengers roadmap covering ${totalItems} movies, series, animation, shorts, specials, crossovers, documentaries, and archive titles.`,
      'dateModified': LAST_UPDATED_ISO,
      'inLanguage': 'en-US',
      'publisher': {
        '@type': 'Person',
        'name': 'Vaibhav Soni',
        'url': 'https://github.com/VaibhavSoni24'
      }
    },
    {
      '@type': 'WebApplication',
      '@id': 'https://marvelroadmap.gravitontva.dev/#app',
      'name': 'Marvel Multiverse Roadmap',
      'url': 'https://marvelroadmap.gravitontva.dev/',
      'description': `Explore the Marvel Multiverse and Avengers watch order across ${totalItems} curated screen titles, with release dates, predicted runtimes, ratings, trailers, and private progress tracking.`,
      'dateModified': LAST_UPDATED_ISO,
      'applicationCategory': 'EntertainmentApplication',
      'operatingSystem': 'All',
      'inLanguage': 'en',
      'author': {
        '@type': 'Person',
        'name': 'Vaibhav Soni',
        'url': 'https://github.com/VaibhavSoni24'
      },
      'image': 'https://marvelroadmap.gravitontva.dev/og-image.jpg?v=20261218_2',
      'offers': {
        '@type': 'Offer',
        'price': '0',
        'priceCurrency': 'USD'
      }
    },
    {
      '@type': 'ItemList',
      '@id': 'https://marvelroadmap.gravitontva.dev/#roadmap',
      'name': 'Marvel Multiverse Roadmap and Avengers Watch Order (1944-Present)',
      'description': `A release-order Marvel and Avengers watch order covering ${totalItems} curated films, series, animation, shorts, specials, documentaries, crossovers, and archive titles, with section-scoped watch-time and progress tracking.`,
      'dateModified': LAST_UPDATED_ISO,
      'numberOfItems': totalItems,
      'itemListOrder': 'https://schema.org/ItemListOrderAscending',
      'itemListElement': jsonLdItemListElements
    },
    {
      '@type': 'FAQPage',
      '@id': 'https://marvelroadmap.gravitontva.dev/#faq',
      'mainEntity': faqs.map(faq => ({
        '@type': 'Question',
        'name': faq.q,
        'acceptedAnswer': {
          '@type': 'Answer',
          'text': faq.a
        }
      }))
    }
  ]
};

// 5. Generate Visible FAQ Section HTML
const visibleFaqHtml = `<section class="faq-section" id="faq" aria-labelledby="faqHeading">
      <div class="faq-inner">
        <div class="faq-header">
          <span class="faq-kicker">KNOWLEDGE BASE</span>
          <h2 class="faq-heading" id="faqHeading">Frequently Asked Questions</h2>
          <p class="faq-sub">Essential guides, watch order clarifications, and Multiverse timeline facts.</p>
        </div>
        <div class="faq-list">
${faqs.map((faq, i) => `          <details class="faq-item"${i === 0 ? ' open' : ''}>
            <summary class="faq-question">
              <span>${faq.q}</span>
              <svg class="faq-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <polyline points="6 9 12 15 18 9"></polyline>
              </svg>
            </summary>
            <div class="faq-answer">
              <p>${faq.a}</p>
            </div>
          </details>`).join('\n')}
        </div>
      </div>
    </section>`;

// 6. Update index.html
let html = fs.readFileSync(indexHtmlPath, 'utf8');

// Title & Meta tags consistency
const consistentTitle = 'Marvel Multiverse Roadmap | MCU Watch Order &amp; Tracker';
const consistentDesc = `Explore ${totalItems} Marvel and Avengers titles in release order. Track MCU movies, Disney+ series, animation, and specials with a free interactive watchlist.`;
const consistentKeywords = 'Marvel roadmap, Marvel Multiverse roadmap, Avengers roadmap, Avengers watch order, Marvel watch order, Marvel release order, MCU timeline, Marvel movies and series, Marvel animation, X-Men 2028, Ghost Rider 2028, Black Panther 3, Beyond the Spider-Verse, multiverse watch order';

html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${consistentTitle}</title>`);

html = html.replace(
  /<meta\s+name="description"[\s\S]*?\/>/,
  `<meta name="description"\n    content="${consistentDesc}" />`
);

html = html.replace(
  /<meta\s+name="keywords"[\s\S]*?\/>/,
  `<meta name="keywords"\n    content="${consistentKeywords}" />`
);

html = html.replace(
  /<meta\s+property="og:title"[\s\S]*?\/>/,
  `<meta property="og:title" content="${consistentTitle}" />`
);

html = html.replace(
  /<meta\s+property="og:description"[\s\S]*?\/>/,
  `<meta property="og:description"\n    content="${consistentDesc}" />`
);

html = html.replace(
  /<meta\s+name="twitter:title"[\s\S]*?\/>/,
  `<meta name="twitter:title" content="${consistentTitle}" />`
);

html = html.replace(
  /<meta\s+name="twitter:description"[\s\S]*?\/>/,
  `<meta name="twitter:description"\n    content="${consistentDesc}" />`
);

// Brand subtitle & Last Updated consistency
html = html.replace(
  /<p class="brand-sub">[\s\S]*?<\/p>/,
  `<p class="brand-sub">Marvel &amp; Avengers Release-Order Watch Guide: Movies, Series, Animation, Shorts &amp; Archive (1944-Present)</p>`
);

html = html.replace(
  /<strong class="last-updated-date">[^<]*<\/strong>/g,
  `<strong class="last-updated-date">${LAST_UPDATED_DISPLAY}</strong>`
);

// Style & Script cache busters
html = html.replace(/(?:style\/)?style\.css(\?v=\d+)?/, 'style/style.css?v=24');
html = html.replace(/(?:data\/)?data\.js(\?v=\d+)?/, 'data/data.js?v=17');
html = html.replace(/(?:scripts\/)?app\.js(\?v=\d+)?/, 'scripts/app.js?v=28');

// Structured data replacement
const structuredDataJson = JSON.stringify(structuredData, null, 2);
html = html.replace(
  /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/,
  `<script type="application/ld+json">\n${structuredDataJson}\n  </script>`
);

// Pre-fill HUD values
html = html.replace(
  /<span class="hud-stat-value" id="hudHoursLeft">[\s\S]*?<\/span>/,
  `<span class="hud-stat-value" id="hudHoursLeft">${hudHoursFormatted}</span>`
);

html = html.replace(
  /<span class="hud-stat-value" id="hudPace">[\s\S]*?<\/span>/,
  `<span class="hud-stat-value" id="hudPace">${paceFormatted}</span>`
);

html = html.replace(
  /<span class="hud-stat-value" id="hudHoursSkipped">[\s\S]*?<\/span>/,
  `<span class="hud-stat-value" id="hudHoursSkipped">0h 00m</span>`
);

html = html.replace(
  /<span id="hudTotalCount">\d+<\/span>/,
  `<span id="hudTotalCount">${initialTotalCount}</span>`
);

// Update dynamic counts inside the 7 primary section navigation buttons
const sectionCountReplacements = [
  ['all', totalItems],
  ['Core Timeline', categoryCounts['Core Timeline'] || 0],
  ['Animation', categoryCounts['Animation'] || 0],
  ['Shorts & Specials', categoryCounts['Shorts & Specials'] || 0],
  ['LEGO & Crossovers', categoryCounts['LEGO & Crossovers'] || 0],
  ['Documentaries & Extras', categoryCounts['Documentaries & Extras'] || 0],
  ['Legacy & Archive', categoryCounts['Legacy & Archive'] || 0]
];
sectionCountReplacements.forEach(([secKey, cnt]) => {
  const escaped = secKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  html = html.replace(
    new RegExp(`(data-section="${escaped}"[^>]*>[\\s\\S]*?<span class="section-chip-count">)\\(\\d+\\)(<\\/span>)`),
    `$1(${cnt})$2`
  );
});

// Update top-center live upcoming countdown overlay card from dataset
const upcomingCountdownItem = activeInitialItems.reduce((nextItem, it) => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(it.release_date) && it.release_date > LAST_UPDATED_ISO) {
    if (!nextItem || it.release_date < nextItem.release_date) return it;
  }
  return nextItem;
}, null) || items.find(it => /^\d{4}-\d{2}-\d{2}$/.test(it.release_date) && it.release_date > LAST_UPDATED_ISO);

if (upcomingCountdownItem) {
  const escapeHtml = str => String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const targetMs = new Date(`${upcomingCountdownItem.release_date}T00:00:00`).getTime();
  const remMs = Math.max(0, targetMs - refDate.getTime());
  const d = Math.floor(remMs / 86400000);
  const h = Math.floor((remMs % 86400000) / 3600000);
  const m = Math.floor((remMs % 3600000) / 60000);
  const s = Math.floor((remMs % 60000) / 1000);
  const pad2 = n => String(n).padStart(2, '0');
  const typeLabel = upcomingCountdownItem.type === 'series' ? 'NEXT UPCOMING SERIES' : 'NEXT UPCOMING MOVIE';
  const safeTitle = escapeHtml(upcomingCountdownItem.title);
  const safeDesc = escapeHtml(upcomingCountdownItem.description);
  const bgUrl = `${upcomingCountdownItem.poster_landscape}?${ASSET_VERSION}`;
  const ctaHtml = upcomingCountdownItem.trailer
    ? `<button type="button" class="upcoming-card-cta is-trailer" id="upcomingCardTrailerBtn" data-trailer="${escapeHtml(upcomingCountdownItem.trailer)}" data-title="${safeTitle}">&#9654; Trailer</button>`
    : `<a href="${escapeHtml(upcomingCountdownItem.official_url || 'https://www.marvel.com/')}" target="_blank" rel="noopener noreferrer" class="upcoming-card-cta is-official">Official Website &#8599;</a>`;

  html = html.replace(
    /<div class="header-countdown-anchor" id="headerCountdownAnchor">[\s\S]*?<div class="header-actions-group">/,
    `<div class="header-countdown-anchor" id="headerCountdownAnchor">
          <div class="upcoming-countdown-shell" id="upcomingCountdownShell" tabindex="0" role="region" aria-label="Next upcoming release countdown">
            <div class="upcoming-card-bg" aria-hidden="true">
              <img class="upcoming-card-bg-img" id="upcomingCardBgImg" src="${bgUrl}" alt="${safeTitle} backdrop" />
              <div class="upcoming-card-scrim"></div>
            </div>
            <div class="upcoming-compact-bar">
              <span class="upcoming-compact-left">
                <span class="upcoming-pulse-dot" aria-hidden="true"></span>
                <span class="upcoming-compact-title" id="upcomingCompactTitle">${safeTitle}</span>
              </span>
              <span class="upcoming-compact-sep" aria-hidden="true">|</span>
              <span class="upcoming-compact-timer" id="upcomingCompactTimer">${d}d ${pad2(h)}h ${pad2(m)}m ${pad2(s)}s</span>
            </div>
            <div class="upcoming-expanded-body">
              <div class="upcoming-card-top">
                <div class="upcoming-card-heading">
                  <span class="upcoming-card-eyebrow" id="upcomingCardEyebrow">${typeLabel} · ${upcomingCountdownItem.release_date}</span>
                  <h2 class="upcoming-card-title" id="upcomingCardTitle">${safeTitle}</h2>
                </div>
                <span class="upcoming-status-badge" id="upcomingStatusBadge">UPCOMING</span>
              </div>
              <div class="upcoming-big-timer" aria-label="Live release countdown">
                <div class="upcoming-timer-unit"><span class="upcoming-timer-num" id="cdDays">${d}</span><span class="upcoming-timer-label">DAYS</span></div>
                <div class="upcoming-timer-unit"><span class="upcoming-timer-num" id="cdHours">${pad2(h)}</span><span class="upcoming-timer-label">HRS</span></div>
                <div class="upcoming-timer-unit"><span class="upcoming-timer-num" id="cdMins">${pad2(m)}</span><span class="upcoming-timer-label">MIN</span></div>
                <div class="upcoming-timer-unit"><span class="upcoming-timer-num" id="cdSecs">${pad2(s)}</span><span class="upcoming-timer-label">SEC</span></div>
              </div>
              <div class="upcoming-card-bottom">
                <p class="upcoming-card-desc" id="upcomingCardDesc">${safeDesc}</p>
                <div class="upcoming-card-action-slot" id="upcomingCardActionSlot">
                  ${ctaHtml}
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="header-actions-group">`
  );
}

const firstItem = activeInitialItems[0];
const lastItem = activeInitialItems[activeInitialItems.length - 1];
if (firstItem) {
  html = html.replace(
    /<span class="continue-title" id="continueTitle">[\s\S]*?<\/span>/,
    `<span class="continue-title" id="continueTitle">${formatTitleWithYear(firstItem)}</span>`
  );
}
if (lastItem) {
  html = html.replace(
    /<span class="bottom-title" id="bottomTitle">[\s\S]*?<\/span>/,
    `<span class="bottom-title" id="bottomTitle">${formatTitleWithYear(lastItem)}</span>`
  );
}

// Replace timelineList content
html = html.replace(
  /<ol class="timeline-list" id="timelineList">[\s\S]*?<\/ol>/,
  `<ol class="timeline-list" id="timelineList">\n${cardsHtml}\n      </ol>`
);

// Ensure visible FAQ section exists before <footer>
if (html.includes('<section class="faq-section"')) {
  html = html.replace(
    /<section class="faq-section"[\s\S]*?<\/section>/,
    visibleFaqHtml
  );
} else {
  html = html.replace(
    '<!-- Footer -->',
    `${visibleFaqHtml}\n\n    <!-- Footer -->`
  );
}

// Add legal disclaimer to footer if not already there
if (!html.includes('class="footer-disclaimer"')) {
  html = html.replace(
    /<div class="footer-links">/,
    `<p class="footer-disclaimer">Unofficial fan-created roadmap. All Marvel characters, posters, logos, and related media are © & ™ Marvel Studios, Disney, Sony, and 20th Century Studios. This site is not affiliated with or endorsed by Marvel or Disney. We participate in the Amazon Associates program; as an Amazon Associate, we earn from qualifying purchases at no extra cost to you.</p>\n        <div class="footer-links">`
  );
}

fs.writeFileSync(indexHtmlPath, html, 'utf8');

// Keep the dataset update stamp consistent across the supporting pages.
['pages/support.html', 'pages/supporters.html', 'pages/privacy-policy.html'].forEach(relativePath => {
  const pagePath = path.resolve(__dirname, '..', relativePath);
  const pageHtml = fs.readFileSync(pagePath, 'utf8').replace(
    /<strong class="last-updated-date">[^<]*<\/strong>/g,
    `<strong class="last-updated-date">${LAST_UPDATED_DISPLAY}</strong>`
  );
  fs.writeFileSync(pagePath, pageHtml, 'utf8');
});

console.log('✅ index.html successfully pre-rendered with:');
console.log('   - Consistent Title & Descriptions (HTML, OG, Twitter)');
console.log(`   - ${totalItems} pre-rendered title cards in #timelineList`);
console.log(`   - Complete ${totalItems}-item JSON-LD ItemList with matching #title-card-{id} links`);
console.log('   - Visible FAQ section + matching FAQPage schema');
console.log('   - Pre-populated HUD stats');
console.log('   - Fan legal disclaimer in footer');

const sitemapPath = path.resolve(__dirname, '../sitemap.xml');
let sitemap = fs.readFileSync(sitemapPath, 'utf8');
sitemap = sitemap.replace(/<lastmod>[^<]*<\/lastmod>/g, `<lastmod>${LAST_UPDATED_ISO}</lastmod>`);
sitemap = sitemap.replace(/<image:title>[^<]*<\/image:title>/, `<image:title>${consistentTitle}</image:title>`);
sitemap = sitemap.replace(/<image:caption>[^<]*<\/image:caption>/, `<image:caption>Release-order Marvel and Avengers roadmap with ${totalItems} films, series, animation, specials, and archive titles</image:caption>`);
fs.writeFileSync(sitemapPath, sitemap, 'utf8');
