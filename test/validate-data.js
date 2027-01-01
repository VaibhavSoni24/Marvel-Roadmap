/**
 * Automated CI/CD Data & SEO Validation Suite
 * Verifies roadmap integrity, media paths, and SEO requirements.
 */

const fs = require('fs');
const path = require('path');

let errors = [];

function check(condition, message) {
  if (!condition) {
    errors.push(message);
    console.error(`❌ ${message}`);
  }
}

console.log('🧪 Starting Marvel Multiverse Roadmap automated verification...\n');

// 1. Validate data.json
const dataJsonPath = path.resolve(__dirname, '../data/data.json');
const dataJsPath = path.resolve(__dirname, '../data/data.js');
check(fs.existsSync(dataJsPath), 'data/data.js must exist');
check(fs.existsSync(dataJsonPath), 'data.json must exist');

let data = [];
try {
  data = JSON.parse(fs.readFileSync(dataJsonPath, 'utf8'));
  console.log(`✅ data.json is valid JSON with ${data.length} entries.`);
} catch (e) {
  errors.push(`data.json JSON parse error: ${e.message}`);
}

let dataJsEntries = [];
try {
  const dataJsSource = fs.readFileSync(dataJsPath, 'utf8');
  const dataJsMatch = dataJsSource.match(/const MARVEL_DATA\s*=\s*(\[[\s\S]*?\]);/);
  check(Boolean(dataJsMatch), 'data/data.js must export MARVEL_DATA as a JSON-compatible array');
  if (dataJsMatch) dataJsEntries = JSON.parse(dataJsMatch[1]);
} catch (e) {
  errors.push(`data/data.js parse error: ${e.message}`);
}
check(JSON.stringify(dataJsEntries) === JSON.stringify(data), 'data/data.js must remain identical to data/data.json');

check(data.length === 303, `Expected exactly 303 items in roadmap, found ${data.length}`);

const validCategories = new Set([
  'Core Timeline',
  'Animation',
  'Shorts & Specials',
  'LEGO & Crossovers',
  'Documentaries & Extras',
  'Legacy & Archive'
]);

data.forEach((item, index) => {
  const expectedId = index + 1;
  check(item.id === expectedId, `Item at index ${index} must have id ${expectedId}, got ${item.id}`);
  check(Boolean(item.title && item.title.trim()), `Item #${expectedId} missing title`);
  check(!/\(\d{4}(?:-\d{4})?(?: [^)]+)?\)$/.test(item.title), `Item #${expectedId} title must not end with disambiguating year suffix: ${item.title}`);
  check(/^\d{4}-\d{2}-\d{2}$/.test(item.release_date) || /^(?:March|June|October) 202[7-9]$|^202[7-9]$|^Date Not Released Yet$/.test(item.release_date), `Item #${expectedId} invalid release_date: ${item.release_date}`);
  if (item.watchable_from_date) {
    check(/^\d{4}-\d{2}-\d{2}$/.test(item.watchable_from_date), `Item #${expectedId} invalid watchable_from_date: ${item.watchable_from_date}`);
    check(item.watchable_from_date <= item.release_date, `Item #${expectedId} watchable_from_date must not follow the listed release_date`);
  }
  check((typeof item.year === 'number' && item.year >= 1944 && item.year <= 2029) || item.year === 'TBA', `Item #${expectedId} unexpected year: ${item.year}`);
  check(validCategories.has(item.category), `Item #${expectedId} invalid category: ${item.category}`);
  check(typeof item.runtime_mins === 'number' && item.runtime_mins > 0, `Item #${expectedId} invalid runtime_mins: ${item.runtime_mins}`);
  check(Boolean((item.trailer && item.trailer.startsWith('https://')) || (item.official_url && item.official_url.startsWith('https://'))), `Item #${expectedId} missing an official trailer or title page URL`);
  check(Boolean(item.description && item.description.length > 10), `Item #${expectedId} missing or too short description`);
  const allowedProviders = new Set(['hotstar', 'vi', 'prime']);
  check(Array.isArray(item.watch_providers) && item.watch_providers.every(p => allowedProviders.has(p)), `Item #${expectedId} invalid watch_providers`);
  check(!/\bis an? (?:American|20\d{2}|19\d{2}|upcoming)\b.*?(?:television series|animated|web series|superhero film|feature film|short film)/i.test(item.description), `Item #${expectedId} contains generic boilerplate description`);

  // Check that media exists on disk
  const portraitPath = path.resolve(__dirname, '..', item.poster_portrait);
  check(fs.existsSync(portraitPath), `Item #${expectedId} missing portrait poster on disk: ${item.poster_portrait}`);

  const landscapePath = path.resolve(__dirname, '..', item.poster_landscape);
  check(fs.existsSync(landscapePath), `Item #${expectedId} missing landscape backdrop on disk: ${item.poster_landscape}`);
});

// 2. Validate SEO Assets
const sitemapPath = path.resolve(__dirname, '../sitemap.xml');
check(fs.existsSync(sitemapPath), 'sitemap.xml must exist');

const robotsPath = path.resolve(__dirname, '../robots.txt');
check(fs.existsSync(robotsPath), 'robots.txt must exist');

const ogImagePath = path.resolve(__dirname, '../og-image.jpg');
check(fs.existsSync(ogImagePath), 'og-image.jpg must exist');
if (fs.existsSync(ogImagePath)) {
  const ogBuf = fs.readFileSync(ogImagePath);
  let pos = 2;
  let ogWidth = 0;
  let ogHeight = 0;
  let hasExif = false;
  while (pos + 4 < ogBuf.length && ogBuf[pos] === 0xff) {
    const marker = ogBuf[pos + 1];
    if (marker === 0xda || marker === 0xd9) break;
    const segLen = ogBuf.readUInt16BE(pos + 2);
    if (marker === 0xe1 && ogBuf.subarray(pos + 4, pos + 10).toString('ascii') === 'Exif\0\0') {
      hasExif = true;
    }
    if ((marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7) || (marker >= 0xc9 && marker <= 0xcb)) {
      ogHeight = ogBuf.readUInt16BE(pos + 5);
      ogWidth = ogBuf.readUInt16BE(pos + 7);
      break;
    }
    pos += 2 + segLen;
  }
  check(ogWidth > ogHeight && ogWidth >= 1200, `og-image.jpg physical pixels must be landscape (got ${ogWidth}x${ogHeight})`);
  check(!hasExif, 'og-image.jpg must strip EXIF orientation metadata so social crawlers never rotate it');
}

const iconSvgPath = path.resolve(__dirname, '../assets/icon.svg');
check(fs.existsSync(iconSvgPath), 'assets/icon.svg must exist');
if (fs.existsSync(iconSvgPath)) {
  const iconSvg = fs.readFileSync(iconSvgPath, 'utf8');
  check(!iconSvg.includes('>M<') && !iconSvg.includes('#e50914') && iconSvg.includes('#84cc16'), 'assets/icon.svg must use the lime Yggdrasil design with no letter emblem');
}
check(fs.existsSync(path.resolve(__dirname, '../assets/apple-touch-icon.png')), 'assets/apple-touch-icon.png must exist');
const manifestPath = path.resolve(__dirname, '../manifest.json');
check(fs.existsSync(manifestPath), 'manifest.json must exist');

const agentsPath = path.resolve(__dirname, '../AGENTS.md');
check(fs.existsSync(agentsPath), 'AGENTS.md must exist');

const claudePath = path.resolve(__dirname, '../CLAUDE.md');
check(fs.existsSync(claudePath), 'CLAUDE.md must exist');

const contributingPath = path.resolve(__dirname, '../CONTRIBUTING.md');
check(fs.existsSync(contributingPath), 'CONTRIBUTING.md must exist');

const contributorsPath = path.resolve(__dirname, '../CONTRIBUTORS.md');
check(fs.existsSync(contributorsPath), 'CONTRIBUTORS.md must exist');

const cocPath = path.resolve(__dirname, '../CODE_OF_CONDUCT.md');
check(fs.existsSync(cocPath), 'CODE_OF_CONDUCT.md must exist');

const securityPath = path.resolve(__dirname, '../SECURITY.md');
check(fs.existsSync(securityPath), 'SECURITY.md must exist');

const citationPath = path.resolve(__dirname, '../CITATION.cff');
check(fs.existsSync(citationPath), 'CITATION.cff must exist');

const wikiHomePath = path.resolve(__dirname, '../wiki/Home.md');
check(fs.existsSync(wikiHomePath), 'wiki/Home.md must exist');

const wikiSidebarPath = path.resolve(__dirname, '../wiki/_Sidebar.md');
check(fs.existsSync(wikiSidebarPath), 'wiki/_Sidebar.md must exist');

const gscFilePath = path.resolve(__dirname, '../google28ae9fc02e0b86f1.html');
check(fs.existsSync(gscFilePath), 'google28ae9fc02e0b86f1.html must exist');
if (fs.existsSync(gscFilePath)) {
  const gscContent = fs.readFileSync(gscFilePath, 'utf8');
  check(gscContent.includes('google-site-verification: google28ae9fc02e0b86f1.html'), 'google28ae9fc02e0b86f1.html has incorrect content');
}

// 3. Validate index.html SEO tags
const indexHtmlPath = path.resolve(__dirname, '../index.html');
check(fs.existsSync(indexHtmlPath), 'index.html must exist');
const indexHtml = fs.readFileSync(indexHtmlPath, 'utf8');

check(indexHtml.includes('href="/assets/icon.svg?v=2"') && indexHtml.includes('href="/assets/apple-touch-icon.png?v=2"'), 'index.html must reference the new Yggdrasil favicon and apple-touch-icon');
check(!indexHtml.includes("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='20' fill='%23e50914'"), 'index.html must not contain legacy red M favicon');

check(indexHtml.includes('<title>Marvel Multiverse Roadmap | MCU Watch Order &amp; Tracker</title>'), 'index.html missing targeted consistent SEO <title>');
check(indexHtml.includes('href="style/style.css?v=25"'), 'index.html must use style/style.css?v=25');
check(indexHtml.includes('src="data/data.js?v=17"'), 'index.html must use data/data.js?v=17');
check(indexHtml.includes('src="scripts/app.js?v=29"'), 'index.html must use scripts/app.js?v=29');
check(indexHtml.includes('id="essentialOnlyBtn"') && indexHtml.includes('href="/yggdrasil"'), 'index.html must include Essential Only preset and Yggdrasil Tree link');
check(fs.existsSync(path.resolve(__dirname, '../pages/yggdrasil.html')) && fs.existsSync(path.resolve(__dirname, '../style/yggdrasil.css')) && fs.existsSync(path.resolve(__dirname, '../scripts/yggdrasil.js')) && !fs.existsSync(path.resolve(__dirname, '../assets/yggdrasil-tree-base.webp')), 'Yggdrasil Tree page must use pure-vector procedural SVG without raster tree background');
check(indexHtml.includes('id="deleteRoadmapModal"') && indexHtml.includes('id="lokiSmokeCanvas"'), 'index.html must include custom #deleteRoadmapModal and #lokiSmokeCanvas');
check(['loki-cursor.svg', 'loki-cursor-pointer.svg', 'loki-cursor-text.svg', 'loki-cursor-grab.svg', 'loki-cursor-grabbing.svg', 'loki-cursor-not-allowed.svg'].every(f => fs.existsSync(path.resolve(__dirname, '../assets', f))), 'All 6 custom Loki SVG cursor assets must exist');
check(indexHtml.includes('id="episodeModal"') && indexHtml.includes('id="roadmapBuilderModal"') && indexHtml.includes('id="createRoadmapBtn"') && indexHtml.includes('id="customRoadmapDropdown"') && indexHtml.includes('id="organizeWatchOrderBtn"') && indexHtml.includes('id="builderSectionDropdown"') && indexHtml.includes('id="builderTypeDropdown"') && indexHtml.includes('class="btn-card btn-watching'), 'index.html must include Watching controls, Episode tracker modal, Custom Roadmap dropdown, Organize in Watch Order, and custom builder dropdowns');
check(!indexHtml.includes('pickWatchOrderModeBtn') && !indexHtml.includes('roadmapModeStep'), 'index.html must not contain removed Watch Order mode picker');
check(indexHtml.includes('data-status="watching"'), 'index.html must include Watching status filter chip');
check(indexHtml.includes('id="ratingModal"') && indexHtml.includes('id="ratingModalPoster"') && indexHtml.includes('id="ratingModalTier"') && !indexHtml.includes('class="rating-popover"'), 'index.html must use the upgraded shared #ratingModal instead of inline .rating-popover trees');
check(indexHtml.includes('id="filterMenuToggleBtn"') && indexHtml.includes('id="filterMenuPanel"') && indexHtml.includes('id="quickFilters"') && indexHtml.includes('id="eraDropdown"') && indexHtml.includes('id="viewModeFilters"'), 'index.html must include unified filter menu trigger, panel, focus/era dropdown, and view density toggle');
check(indexHtml.includes('class="chip-btn active" data-quick="all"') && indexHtml.includes('class="chip-btn active" data-status="all"'), 'index.html must default Focus to All Focus and Status to All');
check(!/\((\d{4})[^)]*\)\s*\(\1\)/.test(indexHtml), 'index.html must never duplicate the release year next to a title');
check(indexHtml.includes('Not on major OTT / Archive') && indexHtml.includes('Upcoming / Not Released Yet'), 'index.html must render honest Archive and Upcoming watch status badges instead of fallback OTT links');
check(indexHtml.includes('id="upcomingCountdownShell"') && indexHtml.includes('id="upcomingStatusBadge"') && !indexHtml.includes('upcoming-card-progress-track'), 'index.html top-center upcoming countdown card must not contain a countdown progress bar');
const ciWorkflowPath = path.resolve(__dirname, '../.github/workflows/ci-cd.yml');
const ciWorkflow = fs.readFileSync(ciWorkflowPath, 'utf8');
check(ciWorkflow.includes('Marvel Multiverse Roadmap | MCU Watch Order &amp; Tracker'), 'CI production smoke test title must match the generated homepage title');
check(ciWorkflow.includes('id="title-card-303"'), 'CI production smoke test final card assertion must check id="title-card-303"');
check(ciWorkflow.includes('data-section="Core Timeline"'), 'CI production smoke test must verify Core Timeline default active section');
check(ciWorkflow.includes('hudScopeLabel'), 'CI production smoke test must enforce removal of hudScopeLabel');
check(ciWorkflow.includes('/api/presence'), 'CI production smoke test must verify /api/presence endpoint');
check(ciWorkflow.includes('marvel_roadmap_migrated_v2_284'), 'CI production smoke test must verify v2 migration storage key in privacy-policy');
check(indexHtml.includes('name="description"'), 'index.html missing meta description');
check(indexHtml.includes('property="og:title" content="Marvel Multiverse Roadmap | MCU Watch Order &amp; Tracker"'), 'index.html missing consistent OpenGraph title');
check(indexHtml.includes('name="twitter:title" content="Marvel Multiverse Roadmap | MCU Watch Order &amp; Tracker"'), 'index.html missing consistent Twitter title');
check(indexHtml.includes('name="keywords"') && indexHtml.includes('Avengers roadmap') && indexHtml.includes('Marvel Multiverse roadmap'), 'index.html missing targeted Marvel and Avengers search phrases');
check(indexHtml.includes('rel="canonical" href="https://marvelroadmap.gravitontva.dev/"'), 'index.html missing custom-domain canonical URL');
check(indexHtml.includes('property="og:url" content="https://marvelroadmap.gravitontva.dev/"'), 'index.html missing custom-domain OpenGraph URL');
check(indexHtml.includes('property="og:image" content="https://marvelroadmap.gravitontva.dev/og-image.jpg?v=20261218_2"'), 'index.html missing versioned custom-domain OpenGraph image tag');
check(indexHtml.includes('property="og:image:width" content="1200"') && indexHtml.includes('property="og:image:height" content="675"'), 'index.html social image dimensions must match 1200x675');
check(indexHtml.includes('name="twitter:image:alt"'), 'index.html missing Twitter image alt text');
check(indexHtml.includes('id="exportProgressBtn"') && indexHtml.includes('id="importProgressBtn"'), 'index.html must provide progress export and import controls');

check(!indexHtml.includes('marvel-multiverse-roadmap.vercel.app'), 'index.html must use the custom domain as its canonical public origin');
check(indexHtml.includes('application/ld+json'), 'index.html missing JSON-LD structured data');
check(indexHtml.includes('name="google-site-verification"'), 'index.html missing google-site-verification meta tag');


const homepageUpdateDates = [...indexHtml.matchAll(/class="last-updated-date">([^<]+)</g)].map(match => match[1]);
check(homepageUpdateDates.length === 2, 'index.html must show Last Updated in both header and footer');
check(new Set(homepageUpdateDates).size === 1, 'index.html header and footer Last Updated dates must match');
check(/^\d{2}\|\d{2}\|\d{4}$/.test(homepageUpdateDates[0]), 'Last Updated date badge must use DD|MM|YYYY format');
const [updDay, updMonth, updYear] = homepageUpdateDates[0].split('|');
const expectedSitemapIso = `${updYear}-${updMonth}-${updDay}`;
check(indexHtml.includes(`"dateModified": "${expectedSitemapIso}"`), 'index.html structured data must use the current update date');

// 4. Validate Pre-rendered HTML Content, 7 Primary Sections & Visible FAQ Section
check(indexHtml.includes('id="title-card-1"'), 'index.html missing pre-rendered card #1');
check(indexHtml.includes('id="title-card-303"'), 'index.html missing pre-rendered card #303');
check(indexHtml.includes('id="sectionFilters"'), 'index.html missing #sectionFilters navigation');
check(!indexHtml.includes('id="universeFilters"'), 'index.html should remove legacy #universeFilters tags');
['all', 'Core Timeline', 'Animation', 'Shorts & Specials', 'LEGO & Crossovers', 'Documentaries & Extras', 'Legacy & Archive'].forEach(sec => {
  check(indexHtml.includes(`data-section="${sec}"`), `index.html missing section tab for ${sec}`);
});
check(indexHtml.includes('class="chip-btn section-chip-btn active" data-section="Core Timeline"'), 'Core Timeline must be the default active section chip in index.html');
check(!indexHtml.includes('class="chip-btn section-chip-btn active" data-section="all"'), 'All section chip must not be marked active by default in index.html');
check(!indexHtml.includes('id="hudScopeLabel"') && !indexHtml.includes('class="hud-scope-pill"'), 'index.html must not contain removed hudScopeLabel capsule pill');
const coreTimelineCount = data.filter(item => item.category === 'Core Timeline').length;
check(indexHtml.includes(`<span id="hudTotalCount">${coreTimelineCount}</span>`), `index.html #hudTotalCount must match Core Timeline count (${coreTimelineCount})`);
const firstCoreItem = data.find(item => item.category === 'Core Timeline');
check(Boolean(firstCoreItem) && indexHtml.includes(`<span class="continue-title" id="continueTitle">${firstCoreItem.title} (${firstCoreItem.year})</span>`), 'index.html #continueTitle must default to first Core Timeline entry');
const hudPaceMatch = indexHtml.match(/<span class="hud-stat-value" id="hudPace">([^<]+)<\/span>/);
check(Boolean(hudPaceMatch && /^\d+\.\dh\/d$/.test(hudPaceMatch[1])), 'index.html #hudPace must be pre-rendered as numeric X.Xh/d value');
check(indexHtml.includes('id="faq"'), 'index.html missing visible FAQ section');
check(indexHtml.includes('class="faq-item"'), 'index.html missing visible FAQ items');
check(indexHtml.includes('class="footer-disclaimer"'), 'index.html missing footer legal disclaimer');
check(indexHtml.includes('class="card-watch-on"'), 'index.html missing pre-rendered card-watch-on section');
check(indexHtml.includes('vaibhavson083-21'), 'index.html missing Amazon Associate tracking tag vaibhavson083-21');
check(indexHtml.includes('/assets/providers/hotstar.webp'), 'index.html missing Disney+ Hotstar provider badge icon');
check(indexHtml.includes('/assets/providers/prime.webp'), 'index.html missing Amazon Prime Video provider badge icon');
check(indexHtml.includes('/assets/providers/vi.webp'), 'index.html missing Vi Movies & TV provider badge icon');
check(!indexHtml.includes('netflix'), 'index.html must not contain obsolete netflix provider');
check(!indexHtml.includes('sonyliv'), 'index.html must not contain obsolete sonyliv provider');
check(!indexHtml.includes('jiocinema'), 'index.html must not contain obsolete jiocinema provider');

// 5. Validate JSON-LD contains all 285 items and matching anchor links
const jsonLdMatch = indexHtml.match(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/);
check(Boolean(jsonLdMatch && jsonLdMatch[1]), 'Failed to extract JSON-LD structured data script block');
if (jsonLdMatch && jsonLdMatch[1]) {
  try {
    const parsed = JSON.parse(jsonLdMatch[1]);
    const itemList = parsed['@graph'].find(g => g['@type'] === 'ItemList');
    check(Boolean(itemList), 'JSON-LD missing ItemList');
    if (itemList) {
      check(itemList.numberOfItems === 303, `ItemList declared ${itemList.numberOfItems} items instead of 303`);
      check(itemList.itemListElement.length === 303, `ItemList has ${itemList.itemListElement.length} elements instead of 303`);
      check(itemList.itemListElement[0].url.endsWith('#title-card-1'), `Card #1 URL anchor mismatch: ${itemList.itemListElement[0].url}`);
      check(itemList.itemListElement[302].url.endsWith('#title-card-303'), `Card #303 URL anchor mismatch: ${itemList.itemListElement[302].url}`);
    }

    const webApp = parsed['@graph'].find(g => g['@type'] === 'WebApplication');
    check(Boolean(webApp), 'JSON-LD missing WebApplication');
    if (webApp) {
      check(!webApp.aggregateRating, 'WebApplication must not claim unverified aggregate ratings');
      check(webApp.dateModified === expectedSitemapIso, 'WebApplication schema must reflect the current update date');
    }

    const faqPage = parsed['@graph'].find(g => g['@type'] === 'FAQPage');
    check(Boolean(faqPage && faqPage.mainEntity && faqPage.mainEntity.length >= 3), 'JSON-LD missing valid FAQPage schema');
  } catch (err) {
    errors.push(`JSON-LD parse error: ${err.message}`);
  }
}

// 6. Validate Rating Lock & Stacking Hierarchy
const cssPath = path.resolve(__dirname, '../style/style.css');
check(fs.existsSync(cssPath), 'style.css must exist');
if (fs.existsSync(cssPath)) {
  const css = fs.readFileSync(cssPath, 'utf8');
  const hudMatch = css.match(/\.sticky-hud-rail\s*\{[^}]*z-index:\s*(\d+)/s);
  check(Boolean(hudMatch && parseInt(hudMatch[1], 10) >= 90), '.sticky-hud-rail must have z-index >= 90 to prevent card overlap');
  check(css.includes('.user-rating-btn.is-locked'), 'style.css missing .user-rating-btn.is-locked rule');
  check(css.includes('.rating-lock-icon'), 'style.css missing .rating-lock-icon rule');
  check(!css.includes('.hud-scope-pill'), 'style.css must remove obsolete .hud-scope-pill rules');
}

check(indexHtml.includes('class="user-rating-btn is-locked"'), 'index.html missing locked rating button state');
check(indexHtml.includes('class="rating-lock-icon"'), 'index.html missing rating lock icon');
check(indexHtml.includes('class="btn-card btn-watched is-unreleased"'), 'index.html missing unreleased watched lock state');
const doomsdayItem = data.find(x => x.title === 'Avengers: Doomsday');
const yfnsmS2 = data.find(x => x.title === 'Your Friendly Neighborhood Spider-Man - Season 2');
const daredevilS3 = data.find(x => x.title === 'Daredevil: Born Again - Season 3');
const mightiestFriends = data.find(x => x.title === 'Avengers: Mightiest Friends');
const beyondSpiderVerse = data.find(x => x.title === 'Spider-Man: Beyond the Spider-Verse');
const zombiesWS = data.find(x => x.title === 'Marvel Zombies: The Winter Soldier');
const secretWarsItem = data.find(x => x.title === 'Avengers: Secret Wars');
const xmen97S3 = data.find(x => x.title === "X-Men '97 - Season 3");
const xmen2028 = data.find(x => x.title === 'X-Men' && x.year === 2028);
const ghostRider2028 = data.find(x => x.title === 'Ghost Rider' && x.year === 2028);
const zombiesFoK = data.find(x => x.title === 'Marvel Zombies: The Fist of Khonshu');
const blackPanther3 = data.find(x => x.title === 'Black Panther 3');
const zodiacSeries = data.find(x => x.title === 'Zodiac');
const yfnsmS3 = data.find(x => x.title === 'Your Friendly Neighborhood Spider-Man - Season 3');
const xmen97S4 = data.find(x => x.title === "X-Men '97 - Season 4");
const zombiesLG = data.find(x => x.title === 'Marvel Zombies: The Last Guardian');
const yfnsmS4 = data.find(x => x.title === 'Your Friendly Neighborhood Spider-Man - Season 4');
const shangChi2 = data.find(x => x.title === 'Shang-Chi 2');
const armorWars = data.find(x => x.title === 'Armor Wars');
const novaFilm = data.find(x => x.title === 'Nova');
check(Boolean(doomsdayItem), 'Avengers: Doomsday must exist in dataset');
[
  yfnsmS2, daredevilS3, mightiestFriends, beyondSpiderVerse, zombiesWS, secretWarsItem,
  xmen97S3, xmen2028, ghostRider2028, zombiesFoK, blackPanther3, zodiacSeries,
  yfnsmS3, xmen97S4, zombiesLG, yfnsmS4, shangChi2, armorWars, novaFilm
].forEach(it => check(Boolean(it), 'Missing one of the confirmed upcoming entries in dataset'));
if (doomsdayItem) {
  check(doomsdayItem.release_date === '2026-12-18' && doomsdayItem.watchable_from_date === '2026-12-16', 'Doomsday must keep its official listed release date and use its verified earlier theatrical opening for watched eligibility');
  check(indexHtml.includes(`class="btn-card btn-watched" data-id="${doomsdayItem.id}" title="Toggle watched status"`), 'Doomsday watched action must be enabled in the pre-rendered card');
  const doomsdayCardStart = indexHtml.indexOf(`id="title-card-${doomsdayItem.id}"`);
  const doomsdayCardEnd = indexHtml.indexOf('</li>', doomsdayCardStart);
  const doomsdayCardHtml = indexHtml.slice(doomsdayCardStart, doomsdayCardEnd);
  check(doomsdayCardHtml.includes('<span class="card-runtime-pill">2h 31m</span>'), 'Doomsday card must show its confirmed 2h 31m runtime');
  check(doomsdayCardHtml.includes('<span class="watch-stat-value">2h 31m</span>'), 'Doomsday watch-time details must show 2h 31m');
  check(doomsdayCardHtml.includes('<span class="score-badge">★ 6.8/10</span>'), 'Doomsday must show the requested 6.8/10 average rating');
  check(doomsdayCardHtml.includes('<span class="score-sub">Score</span>'), 'Doomsday rating must use the standard Score label only');
  check(doomsdayCardHtml.includes('<div class="official-score" title="Score">'), 'Doomsday score tooltip must not imply a specific rating source');
  check(!doomsdayItem.rating_source && !doomsdayItem.rating_secondary && !doomsdayItem.rating_updated, 'Doomsday must not show extra rating source details');
}
[
  { item: yfnsmS2, date: '2027-01-13', cat: 'Animation' },
  { item: daredevilS3, date: 'March 2027', cat: 'Core Timeline' },
  { item: mightiestFriends, date: 'June 2027', cat: 'Animation' },
  { item: beyondSpiderVerse, date: '2027-06-18', cat: 'Animation' },
  { item: zombiesWS, date: 'October 2027', cat: 'Animation' },
  { item: secretWarsItem, date: '2027-12-17', cat: 'Core Timeline' },
  { item: xmen97S3, date: '2027', cat: 'Animation' },
  { item: xmen2028, date: '2028-05-05', cat: 'Core Timeline' },
  { item: ghostRider2028, date: '2028-07-28', cat: 'Core Timeline' },
  { item: zombiesFoK, date: 'October 2028', cat: 'Animation' },
  { item: blackPanther3, date: '2028-12-15', cat: 'Core Timeline' },
  { item: zodiacSeries, date: '2028', cat: 'Core Timeline' },
  { item: yfnsmS3, date: '2028', cat: 'Animation' },
  { item: xmen97S4, date: '2028', cat: 'Animation' },
  { item: zombiesLG, date: 'October 2029', cat: 'Animation' },
  { item: yfnsmS4, date: '2029', cat: 'Animation' },
  { item: shangChi2, date: 'Date Not Released Yet', cat: 'Core Timeline' },
  { item: armorWars, date: 'Date Not Released Yet', cat: 'Core Timeline' },
  { item: novaFilm, date: 'Date Not Released Yet', cat: 'Core Timeline' }
].forEach(({ item, date, cat }) => {
  if (item) {
    check(item.release_date === date && item.category === cat, `${item.title} must use release_date "${date}" and category ${cat}`);
    check(item.rating === 'Anticipated', `${item.title} must have Anticipated rating`);
    check(indexHtml.includes(`btn-watched is-unreleased" data-id="${item.id}" disabled aria-disabled="true"`), `${item.title} must remain locked until its release`);
  }
});
check(indexHtml.includes('What is the Marvel Multiverse Roadmap?'), 'index.html FAQ must introduce the complete roadmap and watch tracker');
check(indexHtml.includes('class="last-updated-badge"'), 'index.html missing header last-updated badge');
check(indexHtml.includes('class="last-updated-badge footer-last-updated"'), 'index.html missing footer last-updated badge');

const eyesOfWakanda = data.find(x => x.title === 'Eyes of Wakanda');
const encore = data.find(x => x.title === 'Avengers: Endgame Encore');
const brandNewCut = data.find(x => x.title === 'Spider-Man: (Brand New) Brand New Day');
const spiderNoir = data.find(x => x.title === 'Spider-Noir');
check(Boolean(eyesOfWakanda && eyesOfWakanda.total_watch_time === '2h 04m'), 'Eyes of Wakanda watch time must not carry the predicted label');
check(!indexHtml.includes('2h 04m (Predicted)'), 'Eyes of Wakanda predicted label must not appear in the generated homepage');
check(Boolean(doomsdayItem && doomsdayItem.runtime_mins === 151 && doomsdayItem.watch_time === '2h 31m' && doomsdayItem.rating === '6.8/10'), 'Avengers: Doomsday must use its confirmed 151-minute runtime and requested average rating');
check(Boolean(beyondSpiderVerse && beyondSpiderVerse.trailer === 'https://www.youtube.com/watch?v=pDFKv81BxFU' && beyondSpiderVerse.watch_time === '2h 25m (Predicted)'), 'Spider-Man: Beyond the Spider-Verse must have its official trailer and 2h 25m predicted runtime');
const portraitBeyond = fs.readFileSync(path.resolve(__dirname, `../${beyondSpiderVerse.poster_portrait}`));
const portraitSecretWars = fs.readFileSync(path.resolve(__dirname, `../${secretWarsItem.poster_portrait}`));
check(Buffer.compare(portraitBeyond, portraitSecretWars) !== 0, 'Beyond the Spider-Verse and Avengers: Secret Wars portrait posters must be distinct binary assets');
check(indexHtml.includes(`src="${beyondSpiderVerse.poster_portrait}?v=`), 'Beyond the Spider-Verse portrait poster URL must include cache-buster query string');
const shangChi1 = data.find(x => x.title === 'Shang-Chi and the Legend of the Ten Rings');
const portraitShangChi1 = fs.readFileSync(path.resolve(__dirname, `../${shangChi1.poster_portrait}`));
const portraitShangChi2 = fs.readFileSync(path.resolve(__dirname, `../${shangChi2.poster_portrait}`));
const portraitYfnS2 = fs.readFileSync(path.resolve(__dirname, `../${yfnsmS2.poster_portrait}`));
const portraitYfnS3 = fs.readFileSync(path.resolve(__dirname, `../${yfnsmS3.poster_portrait}`));
const portraitYfnS4 = fs.readFileSync(path.resolve(__dirname, `../${yfnsmS4.poster_portrait}`));
const landscapeYfnS3 = fs.readFileSync(path.resolve(__dirname, `../${yfnsmS3.poster_landscape}`));
const landscapeYfnS4 = fs.readFileSync(path.resolve(__dirname, `../${yfnsmS4.poster_landscape}`));
check(Buffer.compare(portraitShangChi2, portraitShangChi1) !== 0, 'Shang-Chi 2 portrait poster must differ from the original 2021 Shang-Chi film');
check(Buffer.compare(portraitYfnS3, portraitYfnS4) !== 0 && Buffer.compare(portraitYfnS3, portraitYfnS2) !== 0, 'YFNSM Seasons 2, 3, and 4 portrait posters must be distinct binary assets');
check(Buffer.compare(landscapeYfnS3, landscapeYfnS4) !== 0 && Buffer.compare(landscapeYfnS3, portraitYfnS3) !== 0, 'YFNSM Seasons 3 and 4 landscape backdrops must be distinct binary assets');
check(indexHtml.includes(`src="${novaFilm.poster_portrait}?v=20261218_5"`), 'Nova portrait poster URL must include updated cache-buster query string');
check(indexHtml.includes('Title="Official Marvel series page"'.toLowerCase()) || indexHtml.includes('title="Official Marvel series page">Details</a>'), 'Upcoming confirmed series without trailers must expose Official Marvel series page link');
check(Boolean(secretWarsItem && secretWarsItem.runtime_mins === 180 && secretWarsItem.watch_time === '3h 00m (Predicted)' && secretWarsItem.rating === 'Anticipated'), 'Avengers: Secret Wars must have predicted watch time and no fabricated rating');
check(Boolean(secretWarsItem && !secretWarsItem.trailer && secretWarsItem.official_url === 'https://www.marvel.com/movies/avengers-secret-wars'), 'Avengers: Secret Wars must link to the official page until an official trailer exists');
check(Boolean(xmen2028 && !xmen2028.trailer && xmen2028.official_url.startsWith('https://www.marvel.com/')), 'X-Men (2028) must link to the official Marvel announcement until a trailer exists');
check(Boolean(ghostRider2028 && !ghostRider2028.trailer && ghostRider2028.official_url === 'https://www.marvel.com/movies/ghost-rider'), 'Ghost Rider (2028) must link to the official Marvel page until a trailer exists');
check(Boolean(blackPanther3 && !blackPanther3.trailer && blackPanther3.official_url === 'https://www.marvel.com/movies/black-panther-3'), 'Black Panther 3 (2028) must link to the official Marvel page until a trailer exists');
check(indexHtml.includes('3h 00m (Predicted)'), 'Avengers: Secret Wars predicted watch time must be present in the generated homepage');
check(indexHtml.includes('title="Official Marvel movie page">Details</a>'), 'Avengers: Secret Wars must have an official details link instead of a fake trailer');
check(Boolean(encore && encore.runtime_mins === 6 && encore.watch_time === '0h 06m'), 'Avengers: Endgame Encore must record only 6m added footage watch time');
check(Boolean(encore && /re-release/i.test(encore.description) && encore.description.length <= 125 && !/watch only/i.test(encore.description)), 'Avengers: Endgame Encore must have a concise, neutral re-release description');
check(indexHtml.includes(encore.description), 'Avengers: Endgame Encore description must be present in generated HTML and SEO data');
check(Boolean(brandNewCut && brandNewCut.runtime_mins === 10 && brandNewCut.watch_time === '0h 10m'), 'Spider-Man: (Brand New) Brand New Day must record only 10m added footage watch time');
check(Boolean(brandNewCut && /re-release/i.test(brandNewCut.description) && brandNewCut.description.length <= 125 && !/watch only/i.test(brandNewCut.description)), 'Spider-Man: (Brand New) Brand New Day must have a concise, neutral re-release description');
check(indexHtml.includes(brandNewCut.description), 'Spider-Man: (Brand New) Brand New Day description must be present in generated HTML and SEO data');
check(Boolean(brandNewCut && brandNewCut.poster_portrait !== brandNewCut.poster_landscape), 'Brand New Day extended cut portrait poster and landscape backdrop must use distinct assets');
check(Boolean(spiderNoir && spiderNoir.release_date <= '2026-12-07' && spiderNoir.category === 'Core Timeline'), 'Spider-Noir (2026) must be present as a released Core Timeline series');

const appJsPath = path.resolve(__dirname, '../scripts/app.js');
check(fs.existsSync(appJsPath), 'app.js must exist');
if (fs.existsSync(appJsPath)) {
  const appJs = fs.readFileSync(appJsPath, 'utf8');
  check(appJs.includes('!watchedSet.has(id) || skippedSet.has(id)'), 'app.js missing rating lock check');
  check(appJs.includes('schemaVersion: 1') && appJs.includes('function exportProgress()') && appJs.includes('async function importProgress(file)'), 'app.js must support validated progress backup export and import');
  check(appJs.includes("exportProgressBtn.addEventListener('click', exportProgress)") && appJs.includes("importProgressBtn.addEventListener('click', () => importProgressFile.click())"), 'app.js must connect the progress backup controls');
  check(appJs.includes('isTitleUnreleased'), 'app.js missing unreleased movie lock check');
  check(appJs.includes("trailerBtn.tagName !== 'BUTTON'"), 'app.js must allow official title-page links to open without launching the trailer modal');
  check(appJs.includes('item.watchable_from_date || item.release_date'), 'app.js must respect earlier verified watchable dates without changing listed release dates');
  check(appJs.includes('btnWatched.disabled = true'), 'app.js must disable the watched button for unreleased titles');
  check(appJs.includes('getSectionItems'), 'app.js must support section-scoped calculations and filtering');
  check(appJs.includes('updateBottomButton'), 'app.js must support section-scoped Go to Bottom navigation');
  check(appJs.includes('delete ratingsMap[id]'), 'app.js missing rating cleanup on unmark/skip');
  check(appJs.includes('STORAGE_KEY_WATCHING') && appJs.includes('STORAGE_KEY_EPISODES') && appJs.includes('STORAGE_KEY_CUSTOM_ROADMAPS') && appJs.includes('function toggleWatching(') && appJs.includes('function openEpisodeModal(') && appJs.includes('function saveCustomRoadmap(') && appJs.includes('draggable="true"'), 'app.js must implement Watching state, Episode tracker, Custom Roadmaps, and drag-and-drop reorder');
  check(appJs.includes('Not on major OTT / Archive') && appJs.includes('Upcoming / Not Released Yet'), 'app.js must render honest Archive and Upcoming badges when watch_providers is empty');
  check(appJs.includes("let activeSection = 'Core Timeline';"), 'app.js must default activeSection to Core Timeline');
  check(!appJs.includes('hudScopeLabel'), 'app.js must remove obsolete hudScopeLabel references');
  check(appJs.includes('getSectionPaceTargetDate') && appJs.includes("item.type === 'movie'") && appJs.includes('item.release_date < nextDate') && appJs.includes('-12-31'), 'app.js must target the next upcoming dated movie per section or December 31 of the current year');
  check(appJs.includes('${item.poster_portrait}?${ASSET_VERSION}'), 'app.js must cache-bust card portrait poster URLs');
  check(!appJs.includes("? '--' :"), 'app.js must never render "--" fallback for section pace');
}

// 7. Validate Floating Action Navigation Buttons
check(indexHtml.includes('id="backToTopBtn"'), 'index.html missing #backToTopBtn');
check(indexHtml.includes('id="floatingContinueBtn"'), 'index.html missing #floatingContinueBtn');
if (fs.existsSync(cssPath)) {
  const css = fs.readFileSync(cssPath, 'utf8');
  check(css.includes('.floating-fab'), 'style.css missing .floating-fab rule');
  check(css.includes('.fab-top'), 'style.css missing .fab-top rule');
  check(css.includes('.fab-continue'), 'style.css missing .fab-continue rule');
}
if (fs.existsSync(appJsPath)) {
  const appJs = fs.readFileSync(appJsPath, 'utf8');
  check(appJs.includes('updateFloatingNavButtons'), 'app.js missing updateFloatingNavButtons');
  check(appJs.includes('backToTopBtn'), 'app.js missing backToTopBtn reference');
  check(appJs.includes('floatingContinueBtn'), 'app.js missing floatingContinueBtn reference');
  check(appJs.includes('isAtTop'), 'app.js missing isAtTop check to suppress continue button on top');
}

// 8. Validate Header Quick Navigation & Go To Bottom Button
check(indexHtml.includes('id="bottomBtn"'), 'index.html missing #bottomBtn');
if (fs.existsSync(cssPath)) {
  const css = fs.readFileSync(cssPath, 'utf8');
  check(css.includes('.bottom-pill-btn'), 'style.css missing .bottom-pill-btn rule');
}
if (fs.existsSync(appJsPath)) {
  const appJs = fs.readFileSync(appJsPath, 'utf8');
  check(appJs.includes('bottomBtn'), 'app.js missing bottomBtn reference');
}

// 9. Validate Support & Supporters Pages, Clean URLs, Avatars, and Assets
const vercelJsonPath = path.resolve(__dirname, '../vercel.json');
check(fs.existsSync(vercelJsonPath), 'vercel.json must exist');
if (fs.existsSync(vercelJsonPath)) {
  const vcfg = JSON.parse(fs.readFileSync(vercelJsonPath, 'utf8'));
  const hasSupportRewrite = Array.isArray(vcfg.rewrites) && vcfg.rewrites.some(r => r.source === '/support' && r.destination === '/pages/support.html');
  const hasSupportersRewrite = Array.isArray(vcfg.rewrites) && vcfg.rewrites.some(r => r.source === '/supporters' && r.destination === '/pages/supporters.html');
  const hasPrivacyRewrite = Array.isArray(vcfg.rewrites) && vcfg.rewrites.some(r => r.source === '/privacy-policy' && r.destination === '/pages/privacy-policy.html');
  check(hasSupportRewrite && hasSupportersRewrite && hasPrivacyRewrite, 'vercel.json missing clean URL rewrites for /support, /supporters, or /privacy-policy');
}

const supportJsPath = path.resolve(__dirname, '../scripts/support.js');
check(fs.existsSync(supportJsPath), 'scripts/support.js must exist');
if (fs.existsSync(supportJsPath)) {
  const supportJs = fs.readFileSync(supportJsPath, 'utf8');
  check(supportJs.includes('showToast'), 'scripts/support.js missing showToast function');
  check(supportJs.includes('copyText'), 'scripts/support.js missing copyText function');
}

const supportersJsPath = path.resolve(__dirname, '../scripts/supporters.js');
check(fs.existsSync(supportersJsPath), 'scripts/supporters.js must exist');
if (fs.existsSync(supportersJsPath)) {
  const supportersJs = fs.readFileSync(supportersJsPath, 'utf8');
  check(supportersJs.includes('fetchContributorAvatars'), 'scripts/supporters.js missing fetchContributorAvatars function');
  check(supportersJs.includes('switchTab'), 'scripts/supporters.js missing switchTab function');
}

const supportPath = path.resolve(__dirname, '../pages/support.html');
check(fs.existsSync(supportPath), 'support.html must exist');
if (fs.existsSync(supportPath)) {
  const supportHtml = fs.readFileSync(supportPath, 'utf8');
  check(/all 303\s+Marvel screen productions/.test(supportHtml), 'support.html must state the roadmap contains 303 Marvel screen productions');
  check(!/all (284|285|289)\s+Marvel screen productions/.test(supportHtml), 'support.html must not show stale title counts');
  check(supportHtml.includes('6350366202-r52f@axl'), 'support.html missing UPI ID');
  check(supportHtml.includes('43330823145'), 'support.html missing Account Number');
  check(supportHtml.includes('SBIN0015336'), 'support.html missing IFSC Code');
  check(supportHtml.includes('SBININBB'), 'support.html missing SWIFT Code');
  check(supportHtml.includes('/assets/upi-qr.jpg'), 'support.html missing QR image path');
  check(supportHtml.includes('href="/supporters"'), 'support.html missing clean link to /supporters');
  check(supportHtml.includes('href="/"'), 'support.html missing clean link to / (base roadmap)');
  check(supportHtml.includes('src="/scripts/support.js"'), 'support.html missing script tag for /scripts/support.js');
  check(supportHtml.includes('application/ld+json'), 'support.html missing JSON-LD structured data');
  const supportUpdateDates = [...supportHtml.matchAll(/class="last-updated-date">([^<]+)</g)].map(match => match[1]);
  check(supportUpdateDates.length === 2, 'support.html must show Last Updated in both header and footer');
  check(supportUpdateDates.every(date => date === homepageUpdateDates[0]), 'support.html Last Updated dates must match the homepage');
  check(supportHtml.includes('href="/style/style.css?v=25"'), 'support.html must use /style/style.css?v=25');
  check(/303 Marvel screen productions/.test(supportHtml), 'support.html must reference 303 Marvel screen productions consistently in meta and copy');
  check(supportHtml.includes('"@type": "BreadcrumbList"') || supportHtml.includes('"@type":"BreadcrumbList"'), 'support.html missing BreadcrumbList JSON-LD');
}

const supportersPath = path.resolve(__dirname, '../pages/supporters.html');
check(fs.existsSync(supportersPath), 'supporters.html must exist');
if (fs.existsSync(supportersPath)) {
  const supportersHtml = fs.readFileSync(supportersPath, 'utf8');
  check(/curating 303 Marvel screen productions/.test(supportersHtml), 'supporters.html must state the roadmap contains 303 Marvel screen productions');
  check(!/curating (284|285|289) Marvel screen productions/.test(supportersHtml), 'supporters.html must not show stale title counts');
  check(supportersHtml.includes('Saumya Soni'), 'supporters.html missing Saumya Soni');
  check(supportersHtml.includes('https://github.com/saumyasoni051203-oss'), 'supporters.html missing correct GitHub URL for Saumya Soni');
  check(supportersHtml.includes('contributor-avatar-img'), 'supporters.html missing contributor avatar image');
  check(supportersHtml.includes('src="/scripts/supporters.js"'), 'supporters.html missing script tag for /scripts/supporters.js');
  check(supportersHtml.includes('contributor-avatar-fallback'), 'supporters.html missing contributor avatar fallback logo');
  check(supportersHtml.includes('href="/support"'), 'supporters.html missing clean link to /support');
  check(supportersHtml.includes('href="/"'), 'supporters.html missing clean link to / (base roadmap)');
  check(supportersHtml.includes('id="tabBtnSupporters"'), 'supporters.html missing tab switcher');
  check(supportersHtml.includes('podium-grid'), 'supporters.html missing podium ranking grid');
  check(supportersHtml.includes('supporters-table'), 'supporters.html missing supporters table');
  check(supportersHtml.includes('contributors-list'), 'supporters.html missing contributors list');
  check(supportersHtml.includes('application/ld+json'), 'supporters.html missing JSON-LD structured data');
  const supportersUpdateDates = [...supportersHtml.matchAll(/class="last-updated-date">([^<]+)</g)].map(match => match[1]);
  check(supportersUpdateDates.length === 2, 'supporters.html must show Last Updated in both header and footer');
  check(supportersUpdateDates.every(date => date === homepageUpdateDates[0]), 'supporters.html Last Updated dates must match the homepage');
  check(supportersHtml.includes('href="/style/style.css?v=25"'), 'supporters.html must use /style/style.css?v=25');
  check(supportersHtml.includes('"@type": "BreadcrumbList"') || supportersHtml.includes('"@type":"BreadcrumbList"'), 'supporters.html missing BreadcrumbList JSON-LD');
}

const privacyPolicyPath = path.resolve(__dirname, '../pages/privacy-policy.html');
check(fs.existsSync(privacyPolicyPath), 'pages/privacy-policy.html must exist');
if (fs.existsSync(privacyPolicyPath)) {
  const privacyHtml = fs.readFileSync(privacyPolicyPath, 'utf8');
  check(privacyHtml.includes('href="/privacy-policy"'), 'privacy-policy.html missing canonical/nav self link');
  check(privacyHtml.includes('href="/support"'), 'privacy-policy.html missing clean link to /support');
  check(privacyHtml.includes('href="/supporters"'), 'privacy-policy.html missing clean link to /supporters');
  check(privacyHtml.includes('href="/"'), 'privacy-policy.html missing clean link to /');
  check(privacyHtml.includes('application/ld+json'), 'privacy-policy.html missing JSON-LD structured data');
  const privacyUpdateDates = [...privacyHtml.matchAll(/class="last-updated-date">([^<]+)</g)].map(match => match[1]);
  check(privacyUpdateDates.length === 2, 'privacy-policy.html must show Last Updated in both header and footer');
  check(privacyUpdateDates.every(date => date === homepageUpdateDates[0]), 'privacy-policy.html Last Updated dates must match the homepage');
  check(privacyHtml.includes('href="/style/style.css?v=25"'), 'privacy-policy.html must use /style/style.css?v=25');
  check(privacyHtml.includes('marvel_roadmap_watching_v1') && privacyHtml.includes('marvel_roadmap_episodes_v1') && privacyHtml.includes('marvel_roadmap_custom_roadmaps_v1'), 'privacy-policy.html must document watching, episodes, and custom roadmaps storage keys');
  check(privacyHtml.includes('marvel_roadmap_view_mode_v1'), 'privacy-policy.html must document marvel_roadmap_view_mode_v1 storage key');
  check(privacyHtml.includes('marvel_roadmap_migrated_v2_284'), 'privacy-policy.html must document marvel_roadmap_migrated_v2_284 storage key');
  check(privacyHtml.includes('separated by website origin') && privacyHtml.includes('Export Progress') && privacyHtml.includes('Import Progress'), 'privacy-policy.html must explain origin-specific storage and progress transfer');
  check(privacyHtml.includes('"@type": "BreadcrumbList"') || privacyHtml.includes('"@type":"BreadcrumbList"'), 'privacy-policy.html missing BreadcrumbList JSON-LD');
}

const qrImgPath = path.resolve(__dirname, '../assets/upi-qr.jpg');
check(fs.existsSync(qrImgPath), 'assets/upi-qr.jpg must exist');
if (fs.existsSync(qrImgPath)) {
  const stats = fs.statSync(qrImgPath);
  check(stats.size > 1000, 'assets/upi-qr.jpg must be a valid non-empty image file');
}

const providerLogos = ['hotstar.webp', 'vi.webp', 'prime.webp'];
providerLogos.forEach(logo => {
  const logoPath = path.resolve(__dirname, '../assets/providers', logo);
  check(fs.existsSync(logoPath), `assets/providers/${logo} must exist`);
});

// Validate card hydration synchronizes is-skipped and is-watched classes
const appJsCode = fs.readFileSync(appJsPath, 'utf8');
check(appJsCode.includes("card.classList.toggle('is-watched', isWatched)"), 'scripts/app.js missing card is-watched sync in hydrateInitialTimeline');
check(appJsCode.includes("card.classList.toggle('is-skipped', isSkipped)"), 'scripts/app.js missing card is-skipped sync in hydrateInitialTimeline');

check(indexHtml.includes('href="/support"'), 'index.html missing clean link to /support');
check(indexHtml.includes('href="/supporters"'), 'index.html missing clean link to /supporters');
check(indexHtml.includes('href="/privacy-policy"'), 'index.html missing clean link to /privacy-policy');

// 10. Validate Contributor Recognition in Docs
if (fs.existsSync(contributingPath)) {
  const contribDoc = fs.readFileSync(contributingPath, 'utf8');
  check(contribDoc.includes('CONTRIBUTORS.md'), 'CONTRIBUTING.md missing link to CONTRIBUTORS.md');
  check(contribDoc.includes('https://marvelroadmap.gravitontva.dev/supporters#contributors'), 'CONTRIBUTING.md missing live Supporters page recognition link');
}

if (fs.existsSync(contributorsPath)) {
  const contribsDoc = fs.readFileSync(contributorsPath, 'utf8');
  check(contribsDoc.includes('https://marvelroadmap.gravitontva.dev/supporters#contributors'), 'CONTRIBUTORS.md missing live Supporters page link');
}

// 11. Zero Em-Dash & En-Dash Policy Verification
const wikiFiles = fs.existsSync(path.resolve(__dirname, '../wiki'))
  ? fs.readdirSync(path.resolve(__dirname, '../wiki'))
      .filter(f => f.endsWith('.md'))
      .map(f => `wiki/${f}`)
  : [];

const filesToCheckNoDashes = [
  'index.html',
  'pages/support.html',
  'pages/supporters.html',
  'pages/privacy-policy.html',
  'style/style.css',
  'data/data.json',
  'data/data.js',
  'scripts/app.js',
  'scripts/support.js',
  'scripts/supporters.js',
  'scripts/prerender.js',
  'api/presence.js',
  '.github/workflows/ci-cd.yml',
  'AGENTS.md',
  'CLAUDE.md',
  '.cursorrules',
  'README.md',
  'CONTRIBUTING.md',
  'CONTRIBUTORS.md',
  'CODE_OF_CONDUCT.md',
  'SECURITY.md',
  'CITATION.cff',
  ...wikiFiles
];

filesToCheckNoDashes.forEach(relPath => {
  const absPath = path.resolve(__dirname, '..', relPath);
  if (fs.existsSync(absPath)) {
    const content = fs.readFileSync(absPath, 'utf8');
    const hasEmDash = content.includes('\u2014');
    const hasEnDash = content.includes('\u2013');
    check(!hasEmDash, `${relPath} contains prohibited em-dash (U+2014)`);
    check(!hasEnDash, `${relPath} contains prohibited en-dash (U+2013)`);
  }
});

// 12. Complete SEO Audit Checks
// Verify Sitemap URLs
const sitemapContent = fs.readFileSync(sitemapPath, 'utf8');
check(sitemapContent.includes('<loc>https://marvelroadmap.gravitontva.dev/</loc>'), 'sitemap.xml missing root URL');
check(sitemapContent.includes('<loc>https://marvelroadmap.gravitontva.dev/support</loc>'), 'sitemap.xml missing /support URL');
check(sitemapContent.includes('<loc>https://marvelroadmap.gravitontva.dev/supporters</loc>'), 'sitemap.xml missing /supporters URL');
check(sitemapContent.includes('<loc>https://marvelroadmap.gravitontva.dev/privacy-policy</loc>'), 'sitemap.xml missing /privacy-policy URL');
check(sitemapContent.includes('<image:loc>https://marvelroadmap.gravitontva.dev/og-image.jpg?v=20261218_2</image:loc>'), 'sitemap.xml must expose the versioned social preview image URL');
check(!sitemapContent.includes('.html</loc>'), 'sitemap.xml should not contain legacy .html URLs');
const sitemapLastmods = [...sitemapContent.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map(m => m[1]);
check(sitemapLastmods.length === 5 && sitemapLastmods.every(d => d === expectedSitemapIso), `sitemap.xml <lastmod> dates must all equal ${expectedSitemapIso}`);

// Verify Image Alt Attributes Across All HTML Pages
[
  { file: 'index.html', content: indexHtml },
  { file: 'pages/support.html', content: fs.existsSync(supportPath) ? fs.readFileSync(supportPath, 'utf8') : '' },
  { file: 'pages/supporters.html', content: fs.existsSync(supportersPath) ? fs.readFileSync(supportersPath, 'utf8') : '' },
  { file: 'pages/privacy-policy.html', content: fs.existsSync(privacyPolicyPath) ? fs.readFileSync(privacyPolicyPath, 'utf8') : '' }
].forEach(({ file, content }) => {
  const imgMatches = content.match(/<img[^>]*>/g) || [];
  imgMatches.forEach(imgTag => {
    check(imgTag.includes('alt="') && !imgTag.includes('alt=""'), `${file} contains <img> without descriptive alt attribute: ${imgTag.substring(0, 50)}...`);
  });
});

// Report
console.log('');
if (errors.length > 0) {
  console.error(`❌ Validation failed with ${errors.length} error(s).`);
  process.exit(1);
} else {
  console.log(`🎉 All automated validation checks passed successfully! (${data.length}/${data.length} titles, SEO, and assets verified)\n`);
  process.exit(0);
}
