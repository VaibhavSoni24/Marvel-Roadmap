/**
 * Marvel Multiverse Roadmap - Main Application Logic
 * Complete chronological release-order tracker across all Marvel universes (1944-Present).
 */

(function () {
  'use strict';

  // Constants
  const STORAGE_KEY_WATCHED = 'marvel_roadmap_watched_v1';
  const STORAGE_KEY_WATCHING = 'marvel_roadmap_watching_v1';
  const STORAGE_KEY_SKIPPED = 'marvel_roadmap_skipped_v1';
  const STORAGE_KEY_RATINGS = 'marvel_roadmap_ratings_v1';
  const STORAGE_KEY_EPISODES = 'marvel_roadmap_episodes_v1';
  const STORAGE_KEY_CUSTOM_ROADMAPS = 'marvel_roadmap_custom_roadmaps_v1';
  const STORAGE_KEY_VIEW_MODE = 'marvel_roadmap_view_mode_v1';
  const STORAGE_KEY_MIGRATED_V2 = 'marvel_roadmap_migrated_v2_284';
  const ASSET_VERSION = 'v=20261218_5';

  // Maps legacy v1 IDs (1-122) to chronological v2 IDs (1-284) so returning users keep 100% of progress
  const LEGACY_ID_MAP = {1:37,2:40,3:43,4:44,5:45,6:46,7:47,8:49,9:50,10:51,11:52,12:54,13:56,14:61,15:62,16:63,17:66,18:67,19:70,20:74,21:80,22:86,23:88,24:91,25:94,26:98,27:99,28:105,29:108,30:115,31:122,32:123,33:125,34:127,35:133,36:134,37:135,38:136,39:139,40:141,41:142,42:143,43:144,44:146,45:148,46:153,47:155,48:157,49:159,50:161,51:166,52:167,53:172,54:174,55:175,56:176,57:180,58:181,59:183,60:186,61:187,62:189,63:191,64:194,65:196,66:198,67:199,68:200,69:210,70:215,71:217,72:219,73:220,74:223,75:224,76:225,77:226,78:228,79:229,80:230,81:231,82:232,83:233,84:235,85:236,86:237,87:238,88:239,89:240,90:242,91:245,92:246,93:247,94:248,95:249,96:250,97:252,98:253,99:254,100:255,101:257,102:258,103:259,104:260,105:261,106:262,107:264,108:265,109:266,110:267,111:268,112:269,113:271,114:273,115:274,116:275,117:277,118:279,119:281,120:282,121:283,122:284};

  const LOCK_ICON_SVG = `<svg class="watched-lock-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>`;
  const STAR_OUTLINE_SVG = `<svg class="rating-btn-star" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`;
  const STAR_FILLED_SVG = `<svg class="rating-btn-star is-filled" width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`;
  const MODAL_STAR_SVG = `<svg class="num-star-svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`;
  const RATING_TIER_LABELS = {
    1: '1/10 · Hard Pass',
    2: '2/10 · Weak',
    3: '3/10 · Below Par',
    4: '4/10 · Flawed',
    5: '5/10 · Mixed',
    6: '6/10 · Decent',
    7: '7/10 · Good Watch',
    8: '8/10 · Great',
    9: '9/10 · Must-Watch',
    10: '10/10 · Masterpiece'
  };

  function formatTitleWithYear(item) {
    if (!item) return '';
    const yr = item.year != null ? String(item.year) : '';
    if (!yr || (yr !== 'TBA' && new RegExp(`\\b${yr}\\b`).test(item.title))) {
      return item.title;
    }
    return `${item.title} (${yr})`;
  }

  // Curated Multiverse Saga / Secret Wars catch-up essentials (self-aware across all scopes)
  const ESSENTIAL_IDS = new Set([
    125, 153, 175, 189, 196,
    215, 217, 219, 223, 224, 229, 232,
    242, 246, 249, 250, 252, 255, 257, 261,
    264, 265, 266, 268, 274, 277, 279, 282, 284, 288, 290
  ]);

  let essentialOnly = false;
  const essentialOnlyBtn = document.getElementById('essentialOnlyBtn');

  function isMcuCanonicalItem(item) {
    if (!item || item.category !== 'Core Timeline') return false;
    const univ = item.universe || '';
    return /\bMCU\b|Major multiverse crossover/i.test(univ) && !/Defenders|S\.H\.I\.E\.L\.D\.|Agent Carter|Inhumans|Runaways|Cloak/i.test(item.title);
  }

  function matchesEraFilter(item, eraKey) {
    if (!eraKey || eraKey === 'all') return true;
    const d = item.release_date || '';
    const yr = typeof item.year === 'number' ? item.year : null;

    if (eraKey.startsWith('phase-')) {
      if (!isMcuCanonicalItem(item) || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
      if (eraKey === 'phase-1') return d >= '2008-05-02' && d <= '2012-05-04';
      if (eraKey === 'phase-2') return d >= '2013-05-03' && d <= '2015-07-17';
      if (eraKey === 'phase-3') return d >= '2016-05-06' && d <= '2019-07-02';
      if (eraKey === 'phase-4') return d >= '2021-01-15' && d <= '2022-12-31';
      if (eraKey === 'phase-5') return d >= '2023-01-01' && d <= '2025-07-01';
      if (eraKey === 'phase-6') return d >= '2025-07-25' && d <= '2027-12-31';
      return false;
    }

    if (eraKey === 'decade-upcoming') return item.year === 'TBA' || (yr !== null && yr >= 2027);
    if (yr === null) return false;
    if (eraKey === 'decade-classic') return yr >= 1940 && yr <= 1989;
    if (eraKey === 'decade-1990s') return yr >= 1990 && yr <= 1999;
    if (eraKey === 'decade-2000s') return yr >= 2000 && yr <= 2009;
    if (eraKey === 'decade-2010s') return yr >= 2010 && yr <= 2019;
    if (eraKey === 'decade-2020s') return yr >= 2020 && yr <= 2026;
    return true;
  }

  function matchesQuickFilter(item, quickKey) {
    if (!quickKey || quickKey === 'all') return true;
    const hay = `${item.title} ${item.universe || ''} ${item.description || ''}`.toLowerCase();
    if (quickKey === 'spider-man') {
      return /spider-man|spider-woman|spider-ham|spider-noir|spider-verse|venom|morbius|madame web|kraven|peter's to-do|spidey and his/.test(hay);
    }
    if (quickKey === 'x-men') {
      return /x-men|wolverine|logan|deadpool|new mutants|legion|the gifted|generation x|mutant x|dark phoenix/.test(hay);
    }
    if (quickKey === 'avengers') {
      return /avengers|iron man|captain america|thor\b|the incredible hulk|\bhulk\b|black widow|hawkeye|wandavision|falcon and the winter|loki|visionquest|ultron|endgame|doomsday|secret wars/.test(hay);
    }
    if (quickKey === 'defenders') {
      return /daredevil|jessica jones|luke cage|iron fist|defenders|punisher|echo|born again/.test(hay);
    }
    if (quickKey === 'phase-1-3') {
      return matchesEraFilter(item, 'phase-1') || matchesEraFilter(item, 'phase-2') || matchesEraFilter(item, 'phase-3');
    }
    if (quickKey === 'phase-4-6') {
      return matchesEraFilter(item, 'phase-4') || matchesEraFilter(item, 'phase-5') || matchesEraFilter(item, 'phase-6');
    }
    return true;
  }

  function getLocalTodayIso() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function isTitleUnreleased(item) {
    if (!item) return false;
    const watchableDate = item.watchable_from_date || item.release_date;
    if (!watchableDate || !/^\d{4}-\d{2}-\d{2}$/.test(watchableDate)) {
      return true;
    }
    return watchableDate > getLocalTodayIso();
  }

  function getSectionPaceTargetDate(scopeItems) {
    const source = Array.isArray(scopeItems) ? scopeItems : items;
    const today = getLocalTodayIso();
    const nextUpcomingMovie = source.reduce((nextDate, item) => {
      if (
        item.type === 'movie' &&
        /^\d{4}-\d{2}-\d{2}$/.test(item.release_date) &&
        item.release_date > today &&
        (!nextDate || item.release_date < nextDate)
      ) {
        return item.release_date;
      }
      return nextDate;
    }, null);
    if (nextUpcomingMovie) return nextUpcomingMovie;
    return `${new Date().getFullYear()}-12-31`;
  }

  // State
  let items = typeof MARVEL_DATA !== 'undefined'
    ? MARVEL_DATA
    : (typeof marvelData !== 'undefined'
      ? marvelData
      : (typeof window !== 'undefined' && (window.MARVEL_DATA || window.marvelData)
        ? (window.MARVEL_DATA || window.marvelData)
        : []));
  const itemsById = new Map(items.map(item => [item.id, item]));
  const cardRefsById = new Map();
  let watchedSet = new Set();
  let watchingSet = new Set();
  let skippedSet = new Set();
  let ratingsMap = {}; // { [id]: number }
  let episodesMap = {}; // { [id]: episodeNumber }
  let customRoadmaps = []; // [{ id, name, mode: 'custom'|'watch_order', itemIds: number[], createdAt }]
  let activeCustomRoadmapId = null;
  let activeSection = 'Core Timeline';
  let activeStatus = 'all';
  let activeQuick = 'all';
  let activeEra = 'all';
  let activeViewMode = 'detailed';
  let searchQuery = '';
  let activeHeroLayer = 'A';
  let currentActiveId = 1;
  let presenceInterval = null;
  let countdownInterval = null;
  let activeCountdownData = null;

  function getDefaultViewMode() {
    const isPortrait = window.matchMedia('(orientation: portrait)').matches || window.innerHeight > window.innerWidth;
    const isSmallScreen = window.innerWidth <= 768 || (isPortrait && window.innerWidth < 1024);
    return isSmallScreen ? 'compact' : 'detailed';
  }

  function hasManualViewPreference() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_VIEW_MODE);
      return saved === 'compact' || saved === 'detailed';
    } catch (_) {
      return false;
    }
  }

  function getSectionItems() {
    if (activeSection === 'all') return items;
    return items.filter(item => item.category === activeSection);
  }

  function matchesSearchQuery(item, query) {
    if (!query) return true;
    const q = query.toLowerCase();
    const matchTitle = item.title.toLowerCase().includes(q);
    const matchYear = item.year.toString().includes(q);
    const matchUniv = item.universe ? item.universe.toLowerCase().includes(q) : false;
    const matchCat = item.category.toLowerCase().includes(q);
    const matchDesc = item.description ? item.description.toLowerCase().includes(q) : false;
    return matchTitle || matchYear || matchUniv || matchCat || matchDesc;
  }

  function getActiveCustomRoadmap() {
    if (!activeCustomRoadmapId) return null;
    return customRoadmaps.find(r => r.id === activeCustomRoadmapId) || null;
  }

  function getScopedItems(includeSearch = false) {
    const customRm = getActiveCustomRoadmap();
    if (customRm) {
      const orderedIds = Array.isArray(customRm.itemIds) ? customRm.itemIds.slice() : [];
      return orderedIds
        .map(id => itemsById.get(id))
        .filter(item => {
          if (!item) return false;
          if (!matchesQuickFilter(item, activeQuick)) return false;
          if (!matchesEraFilter(item, activeEra)) return false;
          if (essentialOnly && !ESSENTIAL_IDS.has(item.id)) return false;
          if (includeSearch && !matchesSearchQuery(item, searchQuery)) return false;
          return true;
        });
    }

    return items.filter(item => {
      if (activeSection !== 'all' && item.category !== activeSection) return false;
      if (!matchesQuickFilter(item, activeQuick)) return false;
      if (!matchesEraFilter(item, activeEra)) return false;
      if (essentialOnly && !ESSENTIAL_IDS.has(item.id)) return false;
      if (includeSearch && !matchesSearchQuery(item, searchQuery)) return false;
      return true;
    });
  }

  function getEraOptionLabel(eraKey) {
    const optBtn = eraDropdownMenu ? eraDropdownMenu.querySelector(`.era-option[data-era="${eraKey}"]`) : null;
    if (!optBtn) return 'Phase / Decade: All';
    if (eraKey === 'all') return 'Phase / Decade: All';
    const titleSpan = optBtn.querySelector('span');
    return titleSpan ? `Era: ${titleSpan.textContent}` : optBtn.textContent.trim();
  }

  function setEraSelection(eraKey) {
    activeEra = eraKey || 'all';
    if (eraDropdownLabel) {
      eraDropdownLabel.textContent = getEraOptionLabel(activeEra);
    }
    if (eraDropdownBtn) {
      eraDropdownBtn.classList.toggle('is-filtered', activeEra !== 'all');
    }
    if (eraDropdownMenu) {
      eraDropdownMenu.querySelectorAll('.era-option').forEach(opt => {
        const isSelected = opt.dataset.era === activeEra;
        opt.classList.toggle('is-selected', isSelected);
        opt.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      });
    }
  }

  function toggleEraDropdown(forceOpen) {
    if (!eraDropdown || !eraDropdownBtn || !eraDropdownMenu) return;
    const willOpen = typeof forceOpen === 'boolean' ? forceOpen : !eraDropdown.classList.contains('is-open');
    eraDropdown.classList.toggle('is-open', willOpen);
    eraDropdownBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    eraDropdownMenu.hidden = !willOpen;
    if (roadmapControls) {
      roadmapControls.classList.toggle('has-open-dropdown', willOpen);
    }
  }

  // DOM Elements
  const timelineContainer = document.getElementById('timelineContainer');
  const timelineList = document.getElementById('timelineList');
  const roadmapControls = document.querySelector('.roadmap-controls');
  const filterMenuToggleBtn = document.getElementById('filterMenuToggleBtn');
  const filterMenuPanel = document.getElementById('filterMenuPanel');
  const filterSummaryPill = document.getElementById('filterSummaryPill');
  const filterPanelResetBtn = document.getElementById('filterPanelResetBtn');
  const eraDropdown = document.getElementById('eraDropdown');
  const eraDropdownBtn = document.getElementById('eraDropdownBtn');
  const eraDropdownLabel = document.getElementById('eraDropdownLabel');
  const eraDropdownMenu = document.getElementById('eraDropdownMenu');
  const noResultsMsg = document.getElementById('noResultsMsg');
  const heroBgA = document.getElementById('heroBgA');
  const heroBgB = document.getElementById('heroBgB');
  const onlineCount = document.getElementById('onlineCount');
  const continueBtn = document.getElementById('continueBtn');
  const continueTitle = document.getElementById('continueTitle');
  const bottomBtn = document.getElementById('bottomBtn');
  const bottomTitle = document.getElementById('bottomTitle');
  const searchInput = document.getElementById('searchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  const resetFiltersBtn = document.getElementById('resetFiltersBtn');

  // HUD Elements
  const hudHoursLeft = document.getElementById('hudHoursLeft');
  const hudPace = document.getElementById('hudPace');
  const hudHoursSkipped = document.getElementById('hudHoursSkipped');
  const hudDoneCount = document.getElementById('hudDoneCount');
  const hudTotalCount = document.getElementById('hudTotalCount');
  const hudDonePct = document.getElementById('hudDonePct');
  const hudProgressBar = document.getElementById('hudProgressBar');

  // Modals & Buttons
  const trailerModal = document.getElementById('trailerModal');
  const trailerModalTitle = document.getElementById('trailerModalTitle');
  const trailerIframe = document.getElementById('trailerIframe');
  const closeTrailerBtn = document.getElementById('closeTrailerBtn');
  const openExternalTrailerBtn = document.getElementById('openExternalTrailerBtn');

  const shareBtn = document.getElementById('shareBtn');
  const copyLinkBtn = document.getElementById('copyLinkBtn');
  const ratingModal = document.getElementById('ratingModal');
  const ratingModalPoster = document.getElementById('ratingModalPoster');
  const ratingModalTitle = document.getElementById('ratingModalTitle');
  const ratingModalSub = document.getElementById('ratingModalSub');
  const ratingModalTier = document.getElementById('ratingModalTier');
  const ratingModalGrid = document.getElementById('ratingModalGrid');
  const closeRatingBtn = document.getElementById('closeRatingBtn');
  const clearRatingModalBtn = document.getElementById('clearRatingModalBtn');
  let activeRatingItemId = null;

  // Episode Progress Modal Elements
  const episodeModal = document.getElementById('episodeModal');
  const episodeModalPoster = document.getElementById('episodeModalPoster');
  const episodeModalTitle = document.getElementById('episodeModalTitle');
  const episodeModalSub = document.getElementById('episodeModalSub');
  const episodeCurrentReadout = document.getElementById('episodeCurrentReadout');
  const episodeModalGrid = document.getElementById('episodeModalGrid');
  const closeEpisodeBtn = document.getElementById('closeEpisodeBtn');
  const epPrevBtn = document.getElementById('epPrevBtn');
  const epNextBtn = document.getElementById('epNextBtn');
  const clearEpisodeModalBtn = document.getElementById('clearEpisodeModalBtn');
  let activeEpisodeItemId = null;

  // Custom Roadmaps Elements
  const customRoadmapsStrip = document.getElementById('customRoadmapsStrip');
  const createRoadmapBtn = document.getElementById('createRoadmapBtn');
  const customRoadmapDropdown = document.getElementById('customRoadmapDropdown');
  const customRoadmapDropdownBtn = document.getElementById('customRoadmapDropdownBtn');
  const customRoadmapDropdownLabel = document.getElementById('customRoadmapDropdownLabel');
  const customRoadmapDropdownMenu = document.getElementById('customRoadmapDropdownMenu');
  const roadmapBuilderModal = document.getElementById('roadmapBuilderModal');
  const roadmapBuilderKicker = document.getElementById('roadmapBuilderKicker');
  const roadmapBuilderHeading = document.getElementById('roadmapBuilderHeading');
  const closeRoadmapBuilderBtn = document.getElementById('closeRoadmapBuilderBtn');
  const roadmapEditorStep = document.getElementById('roadmapEditorStep');
  const roadmapBuilderFooter = document.getElementById('roadmapBuilderFooter');
  const roadmapNameInput = document.getElementById('roadmapNameInput');
  const organizeWatchOrderBtn = document.getElementById('organizeWatchOrderBtn');
  const builderCatalogCount = document.getElementById('builderCatalogCount');
  const builderSearchInput = document.getElementById('builderSearchInput');
  const builderSectionDropdown = document.getElementById('builderSectionDropdown');
  const builderSectionBtn = document.getElementById('builderSectionBtn');
  const builderSectionLabel = document.getElementById('builderSectionLabel');
  const builderSectionMenu = document.getElementById('builderSectionMenu');
  const builderTypeDropdown = document.getElementById('builderTypeDropdown');
  const builderTypeBtn = document.getElementById('builderTypeBtn');
  const builderTypeLabel = document.getElementById('builderTypeLabel');
  const builderTypeMenu = document.getElementById('builderTypeMenu');
  const builderCatalogList = document.getElementById('builderCatalogList');
  const builderSelectedTitle = document.getElementById('builderSelectedTitle');
  const builderSelectedTime = document.getElementById('builderSelectedTime');
  const builderSelectedList = document.getElementById('builderSelectedList');
  const deleteRoadmapBtn = document.getElementById('deleteRoadmapBtn');
  const deleteRoadmapModal = document.getElementById('deleteRoadmapModal');
  const deleteRoadmapMsg = document.getElementById('deleteRoadmapMsg');
  const closeDeleteRoadmapBtn = document.getElementById('closeDeleteRoadmapBtn');
  const cancelDeleteRoadmapBtn = document.getElementById('cancelDeleteRoadmapBtn');
  const confirmDeleteRoadmapBtn = document.getElementById('confirmDeleteRoadmapBtn');
  let pendingDeleteRoadmapId = null;
  const builderBackOrCancelBtn = document.getElementById('builderBackOrCancelBtn');
  const saveRoadmapBtn = document.getElementById('saveRoadmapBtn');
  let builderState = { editingId: null, itemIds: [], section: 'all', type: 'all' };
  let draggedBuilderId = null;
  const exportProgressBtn = document.getElementById('exportProgressBtn');
  const importProgressBtn = document.getElementById('importProgressBtn');
  const importProgressFile = document.getElementById('importProgressFile');
  const resetProgressBtn = document.getElementById('resetProgressBtn');
  const toastContainer = document.getElementById('toastContainer');

  // Top Header Live Countdown Elements
  const upcomingCountdownShell = document.getElementById('upcomingCountdownShell');
  const upcomingCardBgImg = document.getElementById('upcomingCardBgImg');
  const upcomingCompactTitle = document.getElementById('upcomingCompactTitle');
  const upcomingCompactTimer = document.getElementById('upcomingCompactTimer');
  const upcomingCardEyebrow = document.getElementById('upcomingCardEyebrow');
  const upcomingCardTitle = document.getElementById('upcomingCardTitle');
  const upcomingCardDesc = document.getElementById('upcomingCardDesc');
  const upcomingCardActionSlot = document.getElementById('upcomingCardActionSlot');
  const cdDays = document.getElementById('cdDays');
  const cdHours = document.getElementById('cdHours');
  const cdMins = document.getElementById('cdMins');
  const cdSecs = document.getElementById('cdSecs');

  // Floating Action Navigation
  const backToTopBtn = document.getElementById('backToTopBtn');
  const floatingContinueBtn = document.getElementById('floatingContinueBtn');
  const floatingContinueIcon = document.getElementById('floatingContinueIcon');
  const floatingContinueLabel = document.getElementById('floatingContinueLabel');
  let currentContinueId = null;
  let currentContinueLabelIndex = null;

  // -------------------------------------------------------------------------
  // Initialization
  // -------------------------------------------------------------------------
  function applyViewMode(mode) {
    const resolved = mode === 'compact' ? 'compact' : 'detailed';
    activeViewMode = resolved;
    document.documentElement.dataset.view = resolved;
    if (timelineList) {
      timelineList.classList.toggle('is-compact-grid', resolved === 'compact');
    }
    if (timelineContainer) {
      timelineContainer.classList.toggle('is-compact-mode', resolved === 'compact');
    }
    document.querySelectorAll('#viewModeFilters .view-chip-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === resolved);
    });
  }

  function toggleFilterMenu(forceOpen) {
    if (!filterMenuToggleBtn || !filterMenuPanel) return;
    const willOpen = typeof forceOpen === 'boolean' ? forceOpen : filterMenuPanel.hidden;
    filterMenuPanel.hidden = !willOpen;
    filterMenuToggleBtn.classList.toggle('is-open', willOpen);
    filterMenuToggleBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    if (!willOpen) {
      toggleEraDropdown(false);
    }
  }

  function updateFilterSummaryUi() {
    const activeCustom = getActiveCustomRoadmap();
    const parts = [activeCustom ? activeCustom.name : (activeSection === 'all' ? 'All Sections' : activeSection)];
    if (activeQuick !== 'all') {
      const quickBtn = document.querySelector(`#quickFilters .chip-btn[data-quick="${activeQuick}"]`);
      parts.push(quickBtn ? quickBtn.textContent.trim() : activeQuick);
    }
    if (activeEra !== 'all') {
      parts.push(getEraOptionLabel(activeEra).replace(/^Era:\s*/, ''));
    }
    if (activeStatus !== 'all') {
      const statusBtn = document.querySelector(`#statusFilters .chip-btn[data-status="${activeStatus}"]`);
      parts.push(statusBtn ? statusBtn.textContent.trim() : activeStatus);
    }
    if (essentialOnly) {
      parts.push('Essential Only');
    }
    const isCustomized = Boolean(activeCustom) || essentialOnly || activeSection !== 'Core Timeline' || activeQuick !== 'all' || activeEra !== 'all' || activeStatus !== 'all';
    if (essentialOnlyBtn) {
      essentialOnlyBtn.classList.toggle('active', essentialOnly);
      essentialOnlyBtn.setAttribute('aria-pressed', essentialOnly ? 'true' : 'false');
    }
    if (filterSummaryPill) {
      filterSummaryPill.textContent = parts.join(' · ');
    }
    if (filterMenuToggleBtn) {
      filterMenuToggleBtn.classList.toggle('has-active-filters', isCustomized);
    }
    if (filterPanelResetBtn) {
      filterPanelResetBtn.hidden = !isCustomized;
    }
  }

  function init() {
    loadStorage();
    applyViewMode(activeViewMode);
    renderCustomRoadmapChips();
    updateFilterSummaryUi();
    setupEventListeners();
    hydrateInitialTimeline();
    renderTimeline();
    updateStats();
    updateContinueButton();
    updateBottomButton();
    startUpcomingCountdown();
    startOnlinePresence();

    // Set initial background to active scope's first item
    const initialSectionItems = getScopedItems(true);
    const initialItem = initialSectionItems[0] || items[0];
    if (initialItem) {
      setBackground(initialItem.id);
    }

    setupIntersectionObserver();
  }

  // -------------------------------------------------------------------------
  // LocalStorage Management
  // -------------------------------------------------------------------------
  function loadStorage() {
    try {
      const watched = localStorage.getItem(STORAGE_KEY_WATCHED);
      if (watched) {
        watchedSet = new Set(JSON.parse(watched));
      }
      const watching = localStorage.getItem(STORAGE_KEY_WATCHING);
      if (watching) {
        watchingSet = new Set(JSON.parse(watching));
      }
      const skipped = localStorage.getItem(STORAGE_KEY_SKIPPED);
      if (skipped) {
        skippedSet = new Set(JSON.parse(skipped));
      }
      const ratings = localStorage.getItem(STORAGE_KEY_RATINGS);
      if (ratings) {
        ratingsMap = JSON.parse(ratings);
      }
      const episodes = localStorage.getItem(STORAGE_KEY_EPISODES);
      if (episodes) {
        const parsedEps = JSON.parse(episodes);
        if (parsedEps && typeof parsedEps === 'object' && !Array.isArray(parsedEps)) {
          episodesMap = parsedEps;
        }
      }
      const savedRoadmaps = localStorage.getItem(STORAGE_KEY_CUSTOM_ROADMAPS);
      if (savedRoadmaps) {
        const parsedRm = JSON.parse(savedRoadmaps);
        if (Array.isArray(parsedRm)) {
          customRoadmaps = parsedRm
            .filter(r => r && typeof r.id === 'string' && typeof r.name === 'string' && (r.mode === 'custom' || r.mode === 'watch_order') && Array.isArray(r.itemIds))
            .map(r => ({
              id: r.id,
              name: r.name.trim().slice(0, 40),
              mode: r.mode,
              itemIds: [...new Set(r.itemIds.filter(id => Number.isInteger(id) && itemsById.has(id)))],
              createdAt: r.createdAt || new Date().toISOString()
            }));
        }
      }
      const savedView = localStorage.getItem(STORAGE_KEY_VIEW_MODE);
      if (savedView === 'compact' || savedView === 'detailed') {
        activeViewMode = savedView;
      } else {
        activeViewMode = getDefaultViewMode();
      }

      // One-time migration of legacy v1 IDs (1-122) to v2 chronological IDs (1-284)
      if (!localStorage.getItem(STORAGE_KEY_MIGRATED_V2)) {
        if (watchedSet.size > 0 || skippedSet.size > 0 || Object.keys(ratingsMap).length > 0) {
          watchedSet = new Set([...watchedSet].map(id => LEGACY_ID_MAP[id] || id));
          skippedSet = new Set([...skippedSet].map(id => LEGACY_ID_MAP[id] || id));
          const migratedRatings = {};
          for (const [k, v] of Object.entries(ratingsMap)) {
            const numK = parseInt(k, 10);
            migratedRatings[LEGACY_ID_MAP[numK] || numK] = v;
          }
          ratingsMap = migratedRatings;
          saveStorage();
        }
        localStorage.setItem(STORAGE_KEY_MIGRATED_V2, '1');
      }

      // Sanitize: unreleased titles cannot be marked as watched or watching
      let watchedCleaned = false;
      for (const id of [...watchedSet]) {
        const item = itemsById.get(id);
        if (isTitleUnreleased(item)) {
          watchedSet.delete(id);
          watchedCleaned = true;
        }
      }
      if (watchedCleaned) {
        localStorage.setItem(STORAGE_KEY_WATCHED, JSON.stringify([...watchedSet]));
      }
      let watchingCleaned = false;
      for (const id of [...watchingSet]) {
        const item = itemsById.get(id);
        if (isTitleUnreleased(item) || watchedSet.has(id) || skippedSet.has(id)) {
          watchingSet.delete(id);
          watchingCleaned = true;
        }
      }
      if (watchingCleaned) {
        localStorage.setItem(STORAGE_KEY_WATCHING, JSON.stringify([...watchingSet]));
      }
      // Sanitize: only watched, unskipped, non-watching titles may have personal ratings
      let ratingsCleaned = false;
      for (const idStr of Object.keys(ratingsMap)) {
        const idNum = parseInt(idStr, 10);
        if (!watchedSet.has(idNum) || skippedSet.has(idNum) || watchingSet.has(idNum)) {
          delete ratingsMap[idStr];
          ratingsCleaned = true;
        }
      }
      if (ratingsCleaned) {
        localStorage.setItem(STORAGE_KEY_RATINGS, JSON.stringify(ratingsMap));
      }
      // Sanitize: episode progress only kept while watching multi-episode series
      let episodesCleaned = false;
      for (const idStr of Object.keys(episodesMap)) {
        const idNum = parseInt(idStr, 10);
        const item = itemsById.get(idNum);
        const epVal = Number(episodesMap[idStr]);
        if (!item || item.type !== 'series' || (item.episodes || 1) <= 1 || !watchingSet.has(idNum) || !Number.isInteger(epVal) || epVal < 1 || epVal > item.episodes) {
          delete episodesMap[idStr];
          episodesCleaned = true;
        }
      }
      if (episodesCleaned) {
        localStorage.setItem(STORAGE_KEY_EPISODES, JSON.stringify(episodesMap));
      }
    } catch (e) {
      console.warn('Failed to load progress from localStorage:', e);
    }
  }

  function saveStorage() {
    try {
      localStorage.setItem(STORAGE_KEY_WATCHED, JSON.stringify([...watchedSet]));
      localStorage.setItem(STORAGE_KEY_WATCHING, JSON.stringify([...watchingSet]));
      localStorage.setItem(STORAGE_KEY_SKIPPED, JSON.stringify([...skippedSet]));
      localStorage.setItem(STORAGE_KEY_RATINGS, JSON.stringify(ratingsMap));
      localStorage.setItem(STORAGE_KEY_EPISODES, JSON.stringify(episodesMap));
      localStorage.setItem(STORAGE_KEY_CUSTOM_ROADMAPS, JSON.stringify(customRoadmaps));
    } catch (e) {
      console.warn('Failed to save progress to localStorage:', e);
    }
  }

  function exportProgress() {
    const backup = {
      schemaVersion: 1,
      dataVersion: 2,
      exportedAt: new Date().toISOString(),
      watched: [...watchedSet],
      watching: [...watchingSet],
      skipped: [...skippedSet],
      ratings: ratingsMap,
      episodes: episodesMap,
      customRoadmaps
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `marvel-roadmap-progress-${getLocalTodayIso()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
    showToast('Progress backup downloaded');
  }

  async function importProgress(file) {
    if (!file) return;
    if (file.size > 1024 * 1024) {
      showToast('Progress backup is too large to import');
      return;
    }

    try {
      const backup = JSON.parse(await file.text());
      if (
        !backup || backup.schemaVersion !== 1 || backup.dataVersion !== 2 ||
        !Array.isArray(backup.watched) || !Array.isArray(backup.skipped) ||
        !backup.ratings || typeof backup.ratings !== 'object' || Array.isArray(backup.ratings)
      ) {
        throw new Error('Unsupported progress backup format');
      }

      const knownIds = new Set(items.map(item => item.id));
      const validIds = values => new Set(values.filter(id => Number.isInteger(id) && knownIds.has(id)));
      const importedWatched = validIds(backup.watched);
      const importedWatching = Array.isArray(backup.watching) ? validIds(backup.watching) : new Set();
      const importedSkipped = validIds(backup.skipped);
      const importedRatings = {};
      const importedEpisodes = {};

      for (const [idString, value] of Object.entries(backup.ratings)) {
        const id = Number(idString);
        if (Number.isInteger(id) && knownIds.has(id) && Number.isInteger(value) && value >= 1 && value <= 10) {
          importedRatings[id] = value;
        }
      }

      const invalidWatchedIds = [...importedWatched].filter(id => isTitleUnreleased(itemsById.get(id)));
      invalidWatchedIds.forEach(id => importedWatched.delete(id));
      importedSkipped.forEach(id => importedWatched.delete(id));
      for (const id of [...importedWatching]) {
        if (isTitleUnreleased(itemsById.get(id)) || importedWatched.has(id) || importedSkipped.has(id)) {
          importedWatching.delete(id);
        }
      }
      for (const idString of Object.keys(importedRatings)) {
        const id = Number(idString);
        if (!importedWatched.has(id) || importedSkipped.has(id) || importedWatching.has(id)) delete importedRatings[idString];
      }

      if (backup.episodes && typeof backup.episodes === 'object' && !Array.isArray(backup.episodes)) {
        for (const [idString, value] of Object.entries(backup.episodes)) {
          const id = Number(idString);
          const item = itemsById.get(id);
          if (item && item.type === 'series' && (item.episodes || 1) > 1 && importedWatching.has(id) && Number.isInteger(value) && value >= 1 && value <= item.episodes) {
            importedEpisodes[id] = value;
          }
        }
      }

      let importedRoadmaps = customRoadmaps;
      if (Array.isArray(backup.customRoadmaps)) {
        importedRoadmaps = backup.customRoadmaps
          .filter(r => r && typeof r.id === 'string' && typeof r.name === 'string' && (r.mode === 'custom' || r.mode === 'watch_order') && Array.isArray(r.itemIds))
          .map(r => {
            const cleanIds = [...new Set(r.itemIds.filter(id => Number.isInteger(id) && knownIds.has(id)))];
            if (r.mode === 'watch_order') cleanIds.sort((a, b) => a - b);
            return {
              id: r.id,
              name: r.name.trim().slice(0, 40),
              mode: r.mode,
              itemIds: cleanIds,
              createdAt: r.createdAt || new Date().toISOString()
            };
          });
      }

      if (!window.confirm('Importing this backup will replace the progress currently saved on this domain. Continue?')) {
        return;
      }

      watchedSet = importedWatched;
      watchingSet = importedWatching;
      skippedSet = importedSkipped;
      ratingsMap = importedRatings;
      episodesMap = importedEpisodes;
      customRoadmaps = importedRoadmaps;
      if (activeCustomRoadmapId && !customRoadmaps.some(r => r.id === activeCustomRoadmapId)) {
        activeCustomRoadmapId = null;
      }
      localStorage.setItem(STORAGE_KEY_MIGRATED_V2, '1');
      saveStorage();
      renderCustomRoadmapChips();
      updateFilterSummaryUi();
      items.forEach(it => syncSingleCardState(it.id));
      renderTimeline();
      updateStats();
      updateContinueButton();
      updateBottomButton();
      showToast('Progress backup imported');
    } catch (e) {
      console.warn('Failed to import progress backup:', e);
      showToast('Could not import this progress backup');
    } finally {
      if (importProgressFile) importProgressFile.value = '';
    }
  }

  // -------------------------------------------------------------------------
  // Statistics & Pace Calculation (Scoped Dynamically to Active View Filters)
  // -------------------------------------------------------------------------
  function updateStats() {
    const scopedItems = getScopedItems(false);
    const totalItems = scopedItems.length;
    let watchedCount = 0;
    let skippedCount = 0;
    let skippedMinutes = 0;
    let remainingMinutes = 0;

    scopedItems.forEach(item => {
      const isWatched = watchedSet.has(item.id);
      const isSkipped = skippedSet.has(item.id);
      const runtime = (item.runtime_mins || 120);

      if (isWatched) {
        watchedCount++;
      } else if (isSkipped) {
        skippedCount++;
        skippedMinutes += runtime;
      } else {
        remainingMinutes += runtime;
      }
    });

    // Watch Time Left (unwatched & unskipped only within active scope)
    const hours = Math.floor(remainingMinutes / 60);
    const mins = remainingMinutes % 60;
    if (hudHoursLeft) {
      hudHoursLeft.textContent = `${hours}h ${mins.toString().padStart(2, '0')}m`;
    }

    // Pace targets the latest scheduled upcoming release within the active scope,
    // or December 31 of the current year if no upcoming dated movies are scheduled
    const targetReleaseDate = getSectionPaceTargetDate(scopedItems);
    const targetYear = parseInt(targetReleaseDate.slice(0, 4), 10);
    const todayIso = getLocalTodayIso();
    const diffDays = targetReleaseDate > todayIso
      ? Math.max(1, Math.ceil((new Date(`${targetReleaseDate}T00:00:00`) - new Date()) / (1000 * 60 * 60 * 24)))
      : Math.max(1, Math.ceil((new Date(`${targetYear}-12-31T00:00:00`) - new Date()) / (1000 * 60 * 60 * 24)));

    // Pace (hours/day needed) - based strictly on remaining unskipped watch time
    const hoursLeft = remainingMinutes / 60;
    const paceHPerDay = (hoursLeft / diffDays).toFixed(1);
    if (hudPace) {
      hudPace.textContent = `${paceHPerDay}h/d`;
    }

    // Skipped Watch Time
    const skippedHours = Math.floor(skippedMinutes / 60);
    const skippedMins = skippedMinutes % 60;
    if (hudHoursSkipped) {
      hudHoursSkipped.textContent = `${skippedHours}h ${skippedMins.toString().padStart(2, '0')}m`;
    }

    // Done Count & Percentage
    const donePct = totalItems > 0 ? Math.round((watchedCount / totalItems) * 100) : 0;
    if (hudDoneCount) hudDoneCount.textContent = watchedCount;
    if (hudTotalCount) hudTotalCount.textContent = totalItems;
    if (hudDonePct) hudDonePct.textContent = `${donePct}%`;
    if (hudProgressBar) hudProgressBar.style.width = `${donePct}%`;
  }

  // -------------------------------------------------------------------------
  // Next Unwatched "Continue" & Filtered "Go to Bottom" Navigation
  // -------------------------------------------------------------------------
  function getActiveScopeEmptyLabel() {
    if (activeSection === 'all' && activeQuick === 'all' && activeEra === 'all' && !searchQuery) {
      return 'All Completed! Up to Date';
    }
    return 'Active Filter Completed!';
  }

  function updateContinueButton() {
    const baseScoped = getScopedItems(false);
    const basePosMap = new Map();
    baseScoped.forEach((it, idx) => basePosMap.set(it.id, idx + 1));

    const visibleScoped = getScopedItems(true);
    const nextItem = visibleScoped.find(it => !watchedSet.has(it.id) && !skippedSet.has(it.id)) || null;
    if (nextItem) {
      currentContinueId = nextItem.id;
      currentContinueLabelIndex = basePosMap.get(nextItem.id) || nextItem.id;
      if (continueTitle) continueTitle.textContent = formatTitleWithYear(nextItem);
      if (continueBtn) {
        continueBtn.style.display = 'inline-flex';
        continueBtn.onclick = () => scrollToItem(nextItem.id);
      }
    } else {
      currentContinueId = null;
      currentContinueLabelIndex = null;
      if (continueTitle) {
        continueTitle.textContent = visibleScoped.length === 0 ? 'No matching titles' : getActiveScopeEmptyLabel();
      }
      if (continueBtn) {
        continueBtn.onclick = () => showToast(
          visibleScoped.length === 0
            ? 'No titles match the current filters'
            : (activeSection === 'all' && activeQuick === 'all' && activeEra === 'all'
              ? '🎉 You have completed the entire Multiverse Roadmap!'
              : '🎉 You have completed every title matching these filters!')
        );
      }
    }
    updateFloatingNavButtons();
  }

  function updateBottomButton() {
    if (!bottomBtn) return;
    const scopedItems = getScopedItems(true);
    const lastItem = scopedItems.length > 0 ? scopedItems[scopedItems.length - 1] : null;
    if (lastItem) {
      if (bottomTitle) {
        bottomTitle.textContent = formatTitleWithYear(lastItem);
      }
      bottomBtn.onclick = () => scrollToItem(lastItem.id);
    } else {
      if (bottomTitle) {
        bottomTitle.textContent = 'No matching titles';
      }
      bottomBtn.onclick = () => showToast('No titles match the current filters');
    }
  }

  function refreshScopedTimeline(updateAmbientBg = false) {
    updateFilterSummaryUi();
    updateStats();
    updateContinueButton();
    updateBottomButton();
    renderTimeline();
    if (updateAmbientBg) {
      const scoped = getScopedItems(true);
      if (scoped.length > 0) {
        setBackground(scoped[0].id);
      }
    }
  }

  function scrollToItem(id) {
    let el = document.getElementById(`title-card-${id}`);
    if (!el) {
      const targetItem = items.find(it => it.id === id);
      if (targetItem && activeSection !== 'all' && targetItem.category !== activeSection) {
        activeSection = 'all';
      }
      activeStatus = 'all';
      activeQuick = 'all';
      setEraSelection('all');
      toggleEraDropdown(false);
      searchQuery = '';
      if (searchInput) searchInput.value = '';
      if (clearSearchBtn) clearSearchBtn.style.display = 'none';
      document.querySelectorAll('.chip-btn').forEach(b => {
        if (b.dataset.section === activeSection || b.dataset.status === 'all' || b.dataset.quick === 'all' || b.dataset.view === activeViewMode) {
          b.classList.add('active');
        } else {
          b.classList.remove('active');
        }
      });
      updateStats();
      updateContinueButton();
      updateBottomButton();
      renderTimeline();
      el = document.getElementById(`title-card-${id}`);
    }

    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('is-active');
      setTimeout(() => el.classList.remove('is-active'), 2000);
      setBackground(id);
      setTimeout(updateFloatingNavButtons, 400);
    }
  }

  // -------------------------------------------------------------------------
  // Floating Action Navigation Buttons (Bottom-Left Continue & Bottom-Right Top)
  // -------------------------------------------------------------------------
  const ARROW_UP_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="18 15 12 9 6 15"></polyline></svg>`;
  const ARROW_DOWN_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>`;

  function updateFloatingNavButtons() {
    // 1. Back to Top Button: visible when scrolled past 350px
    if (backToTopBtn) {
      if (window.scrollY > 350) {
        backToTopBtn.classList.add('is-visible');
      } else {
        backToTopBtn.classList.remove('is-visible');
      }
    }

    // 2. Floating Continue Button: visible if continue card exists, user is NOT on top, and continue card is not in view
    if (floatingContinueBtn) {
      if (!currentContinueId) {
        floatingContinueBtn.classList.remove('is-visible');
        return;
      }

      // Do not display if user is on the top where the header continue button is already visible
      const isAtTop = window.scrollY < 260 || (continueBtn && continueBtn.getBoundingClientRect().bottom > 50);
      if (isAtTop) {
        floatingContinueBtn.classList.remove('is-visible');
        return;
      }

      const cardEl = (cardRefsById.get(currentContinueId) && cardRefsById.get(currentContinueId).li) || document.getElementById(`title-card-${currentContinueId}`);
      let inView = false;
      let isAbove = false;

      if (cardEl && cardEl.isConnected) {
        const knownEntry = visibleCardMetrics.get(currentContinueId);
        if (knownEntry) {
          inView = (knownEntry.bottom > window.innerHeight * 0.15 && knownEntry.top < window.innerHeight * 0.85);
          isAbove = (knownEntry.bottom <= window.innerHeight * 0.15);
        } else {
          const rect = cardEl.getBoundingClientRect();
          inView = (rect.bottom > window.innerHeight * 0.15 && rect.top < window.innerHeight * 0.85);
          isAbove = (rect.bottom <= window.innerHeight * 0.15);
        }
      }

      if (inView) {
        floatingContinueBtn.classList.remove('is-visible');
      } else {
        floatingContinueBtn.classList.add('is-visible');
        if (floatingContinueIcon) {
          floatingContinueIcon.innerHTML = isAbove ? ARROW_UP_SVG : ARROW_DOWN_SVG;
        }
        if (floatingContinueLabel) {
          floatingContinueLabel.textContent = `Continue #${currentContinueLabelIndex || currentContinueId}`;
        }
        floatingContinueBtn.title = isAbove
          ? `Scroll up to current continue card #${currentContinueLabelIndex || currentContinueId}`
          : `Scroll down to current continue card #${currentContinueLabelIndex || currentContinueId}`;
      }
    }
  }

  // -------------------------------------------------------------------------
  // Render Compact Card Rating Trigger (uses shared #ratingModal picker)
  // -------------------------------------------------------------------------
  function getRatingWidgetHtml(itemId, userRating, title, isWatched) {
    if (typeof isWatched === 'undefined') {
      isWatched = watchedSet.has(itemId) && !skippedSet.has(itemId);
    }

    if (!isWatched) {
      return `
        <div class="user-rating-widget" data-id="${itemId}">
          <button type="button" class="user-rating-btn is-locked" data-id="${itemId}" aria-disabled="true" title="Mark as watched to rate">
            <svg class="rating-lock-icon" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
            </svg>
            <span class="user-rating-value">Rate</span>
          </button>
        </div>
      `;
    }

    const ratingIcon = userRating ? STAR_FILLED_SVG : STAR_OUTLINE_SVG;
    const ratingLabel = userRating ? `${userRating}/10` : 'Rate';
    const hasRatingClass = userRating ? 'has-rating' : '';

    return `
      <div class="user-rating-widget" data-id="${itemId}">
        <button type="button" class="user-rating-btn ${hasRatingClass}" data-id="${itemId}" aria-haspopup="dialog" title="${userRating ? `Change rating for ${title} (${userRating}/10)` : `Rate ${title} (1-10)`}">
          ${ratingIcon}
          <span class="user-rating-value">${ratingLabel}</span>
        </button>
      </div>
    `;
  }

  function getEpisodeTrackerHtml(item, isWatching) {
    if (!item || item.type !== 'series' || (item.episodes || 1) <= 1) return '';
    const totalEps = item.episodes || 1;
    const currentEp = episodesMap[item.id] || 1;
    if (!isWatching) {
      return `
        <button type="button" class="episode-tracker-btn is-locked" data-id="${item.id}" aria-disabled="true" title="Mark as watching to track episodes">
          <svg class="rating-lock-icon" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
          <span class="ep-tracker-value">Ep 1/${totalEps}</span>
        </button>
      `;
    }
    return `
      <button type="button" class="episode-tracker-btn is-unlocked" data-id="${item.id}" aria-haspopup="dialog" title="Update episode progress (${currentEp} of ${totalEps})">
        <svg class="ep-tracker-icon" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polygon points="5 3 19 12 5 21 5 3"></polygon>
        </svg>
        <span class="ep-tracker-value">Ep ${currentEp}/${totalEps}</span>
      </button>
    `;
  }

  function updateSingleEpisodeTracker(id) {
    const ref = cardRefsById.get(id);
    const card = ref ? ref.li : document.getElementById(`title-card-${id}`);
    if (!card) return;
    const item = itemsById.get(id);
    if (!item || item.type !== 'series' || (item.episodes || 1) <= 1) return;
    const btn = card.querySelector('.episode-tracker-btn');
    if (!btn) return;
    const isWatching = watchingSet.has(id) && !watchedSet.has(id) && !skippedSet.has(id) && !isTitleUnreleased(item);
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = getEpisodeTrackerHtml(item, isWatching).trim();
    const newBtn = tempDiv.firstElementChild;
    if (newBtn) btn.replaceWith(newBtn);
  }

  // -------------------------------------------------------------------------
  // In-Place Card Cache & Sync (Zero Rebuild on Filter/Toggle)
  // -------------------------------------------------------------------------
  function syncSingleCardState(id) {
    const ref = cardRefsById.get(id);
    const card = ref ? ref.li : document.getElementById(`title-card-${id}`);
    if (!card) return;

    const item = itemsById.get(id);
    const isUnreleased = isTitleUnreleased(item);
    const isWatched = !isUnreleased && watchedSet.has(id) && !skippedSet.has(id);
    const isWatching = !isUnreleased && watchingSet.has(id) && !watchedSet.has(id) && !skippedSet.has(id);
    const isSkipped = skippedSet.has(id);
    const userRating = ratingsMap[id] || null;

    card.classList.toggle('is-unreleased', isUnreleased);
    card.classList.toggle('is-watched', isWatched);
    card.classList.toggle('is-watching', isWatching);
    card.classList.toggle('is-skipped', isSkipped);

    const btnWatched = ref ? ref.btnWatched : card.querySelector('.btn-watched');
    if (btnWatched) {
      if (isUnreleased) {
        btnWatched.classList.remove('is-active');
        btnWatched.classList.add('is-unreleased');
        btnWatched.disabled = true;
        btnWatched.setAttribute('aria-disabled', 'true');
        btnWatched.title = `Releases on ${item.release_date} - cannot mark as watched yet`;
        btnWatched.innerHTML = `${LOCK_ICON_SVG} Unreleased`;
      } else {
        btnWatched.classList.remove('is-unreleased');
        btnWatched.disabled = false;
        btnWatched.removeAttribute('aria-disabled');
        btnWatched.title = 'Toggle watched status';
        if (isWatched) {
          btnWatched.classList.add('is-active');
          btnWatched.textContent = 'Watched';
        } else {
          btnWatched.classList.remove('is-active');
          btnWatched.textContent = 'Watched';
        }
      }
    }

    const btnWatching = ref ? ref.btnWatching : card.querySelector('.btn-watching');
    if (btnWatching) {
      if (isUnreleased) {
        btnWatching.classList.remove('is-active');
        btnWatching.classList.add('is-unreleased');
        btnWatching.disabled = true;
        btnWatching.setAttribute('aria-disabled', 'true');
        btnWatching.title = `Releases on ${item.release_date} - cannot mark as watching yet`;
        btnWatching.innerHTML = `${LOCK_ICON_SVG} Watching`;
      } else {
        btnWatching.classList.remove('is-unreleased');
        btnWatching.disabled = false;
        btnWatching.removeAttribute('aria-disabled');
        btnWatching.title = isWatching ? 'Currently watching (click to clear)' : 'Mark as currently watching';
        if (isWatching) {
          btnWatching.classList.add('is-active');
          btnWatching.textContent = 'Watching';
        } else {
          btnWatching.classList.remove('is-active');
          btnWatching.textContent = 'Watching';
        }
      }
    }

    const btnSkip = ref ? ref.btnSkip : card.querySelector('.btn-skip');
    if (btnSkip) {
      if (isSkipped) {
        btnSkip.classList.add('is-active');
        btnSkip.textContent = 'Skipped';
      } else {
        btnSkip.classList.remove('is-active');
        btnSkip.textContent = 'Skip';
      }
    }

    updateSingleEpisodeTracker(id);
    updateSingleRatingWidget(id, isWatched, userRating);
  }

  function hydrateInitialTimeline() {
    const existingCards = timelineList.querySelectorAll('.timeline-item');
    if (existingCards.length !== items.length) {
      return;
    }

    existingCards.forEach(card => {
      const id = parseInt(card.dataset.id, 10);
      if (!id) return;
      cardRefsById.set(id, {
        li: card,
        nodeSpan: card.querySelector('.timeline-node span'),
        indexSpan: card.querySelector('.card-index'),
        btnWatched: card.querySelector('.btn-watched'),
        btnWatching: card.querySelector('.btn-watching'),
        btnSkip: card.querySelector('.btn-skip')
      });
      syncSingleCardState(id);
    });

    updateFloatingNavButtons();
  }

  function createCardElement(item) {
    const isUnreleased = isTitleUnreleased(item);
    const isWatched = !isUnreleased && watchedSet.has(item.id);
    const isSkipped = skippedSet.has(item.id);
    const userRating = ratingsMap[item.id] || null;

    const li = document.createElement('li');
    li.className = `timeline-item side-left ${isUnreleased ? 'is-unreleased' : ''} ${isWatched ? 'is-watched' : ''} ${isSkipped ? 'is-skipped' : ''}`;
    li.id = `title-card-${item.id}`;
    li.dataset.id = item.id;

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
        </div>
      `;
    } else {
      watchTimeHtml = `
        <div class="card-watch-stats">
          <div class="watch-stat-row">
            <span class="watch-stat-label">Watch Time:</span>
            <span class="watch-stat-value">${item.watch_time}</span>
          </div>
        </div>
      `;
    }

    const ratingWidgetMarkup = getRatingWidgetHtml(item.id, userRating, item.title, isWatched);

    li.innerHTML = `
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
            loading="lazy" 
            decoding="async"
            width="145" 
            height="215"
          />
          <span class="card-runtime-pill">${item.type === 'series' ? (item.episodes + ' eps') : item.watch_time}</span>
        </div>

        <div class="card-body">
          <div class="card-topline">
            <span class="card-index">#${item.id} / ${items.length}</span>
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
              ${getEpisodeTrackerHtml(item, !isUnreleased && watchingSet.has(item.id) && !isWatched && !isSkipped)}
              ${ratingWidgetMarkup}
            </div>
          </div>

          ${getWatchProvidersHtml(item, isUnreleased)}

          <div class="card-actions">
            <button type="button" class="btn-card btn-watched ${isWatched ? 'is-active' : ''} ${isUnreleased ? 'is-unreleased' : ''}" data-id="${item.id}" ${isUnreleased ? `disabled aria-disabled="true" title="Releases on ${item.release_date} - cannot mark as watched yet"` : 'title="Toggle watched status"'}>
              ${isUnreleased ? `${LOCK_ICON_SVG} Unreleased` : 'Watched'}
            </button>
            <button type="button" class="btn-card btn-watching ${watchingSet.has(item.id) && !isWatched && !isSkipped && !isUnreleased ? 'is-active' : ''} ${isUnreleased ? 'is-unreleased' : ''}" data-id="${item.id}" ${isUnreleased ? `disabled aria-disabled="true" title="Releases on ${item.release_date} - cannot mark as watching yet"` : 'title="Mark as currently watching"'}>
              ${isUnreleased ? `${LOCK_ICON_SVG} Watching` : 'Watching'}
            </button>
            <button type="button" class="btn-card btn-skip ${isSkipped ? 'is-active' : ''}" data-id="${item.id}" title="Skip this title in watch time calculations">
              ${isSkipped ? 'Skipped' : 'Skip'}
            </button>
            ${item.trailer ? `<button type="button" class="btn-card btn-trailer" data-id="${item.id}" data-trailer="${item.trailer}" data-title="${item.title}" title="Watch Official Trailer">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
              Trailer
            </button>` : (item.official_url ? `<a class="btn-card btn-trailer" href="${item.official_url}" target="_blank" rel="noopener noreferrer" title="${item.type === 'series' ? 'Official Marvel series page' : 'Official Marvel movie page'}">Details</a>` : '')}
          </div>
        </div>
      </article>
    `;

    const ref = {
      li,
      nodeSpan: li.querySelector('.timeline-node span'),
      indexSpan: li.querySelector('.card-index'),
      btnWatched: li.querySelector('.btn-watched'),
      btnWatching: li.querySelector('.btn-watching'),
      btnSkip: li.querySelector('.btn-skip')
    };
    cardRefsById.set(item.id, ref);
    return ref;
  }

  // -------------------------------------------------------------------------
  // Render Timeline
  // -------------------------------------------------------------------------
const AMAZON_ASSOCIATE_TAG = 'vaibhavson083-21';

function getWatchProvidersHtml(item, isUnreleased = false) {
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
    return `<a href="${meta.url}" target="_blank" rel="noopener noreferrer" class="provider-badge" title="${meta.title}"><img src="${meta.icon}" alt="${meta.name}" width="34" height="34" loading="lazy" /></a>`;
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

  function renderTimeline() {
    const scopedBaseItems = getScopedItems(false);
    const sectionTotal = scopedBaseItems.length;
    const sectionPosMap = new Map();
    scopedBaseItems.forEach((it, idx) => sectionPosMap.set(it.id, idx + 1));

    const filteredItems = scopedBaseItems.filter(item => {
      const isWatched = watchedSet.has(item.id);
      const isWatching = watchingSet.has(item.id) && !isWatched && !skippedSet.has(item.id);
      const isSkipped = skippedSet.has(item.id);
      if (activeStatus === 'remaining' && (isWatched || isSkipped)) return false;
      if (activeStatus === 'watching' && !isWatching) return false;
      if (activeStatus === 'watched' && !isWatched) return false;
      if (activeStatus === 'skipped' && !isSkipped) return false;
      if (!matchesSearchQuery(item, searchQuery)) return false;
      return true;
    });

    if (filteredItems.length === 0) {
      timelineList.replaceChildren();
      noResultsMsg.style.display = 'flex';
      visibleCardMetrics.clear();
      updateFloatingNavButtons();
      return;
    }

    noResultsMsg.style.display = 'none';
    const frag = document.createDocumentFragment();

    filteredItems.forEach((item, index) => {
      const ref = cardRefsById.get(item.id) || createCardElement(item);
      const displayPos = sectionPosMap.get(item.id) || item.id;
      const isLeft = index % 2 === 0;

      ref.li.classList.toggle('side-left', isLeft);
      ref.li.classList.toggle('side-right', !isLeft);
      if (ref.nodeSpan) ref.nodeSpan.textContent = displayPos;
      if (ref.indexSpan) ref.indexSpan.textContent = `#${displayPos} / ${sectionTotal}`;

      frag.appendChild(ref.li);
    });

    visibleCardMetrics.clear();
    timelineList.replaceChildren(frag);
    setupIntersectionObserver();
    updateFloatingNavButtons();
  }

  // -------------------------------------------------------------------------
  // Dynamic Background Crossfader (Debounced & Reflow-Free)
  // -------------------------------------------------------------------------
  let bgDebounceTimer = null;
  function scheduleBackground(id) {
    if (bgDebounceTimer) clearTimeout(bgDebounceTimer);
    bgDebounceTimer = setTimeout(() => setBackground(id), 75);
  }

  function setBackground(id) {
    if (currentActiveId === id && (heroBgA.classList.contains('active') || heroBgB.classList.contains('active'))) {
      return;
    }
    currentActiveId = id;
    const item = itemsById.get(id);
    if (!item) return;

    const landscapeUrl = `${item.poster_landscape}?${ASSET_VERSION}`;
    const fallbackUrl = `${item.poster_landscape_fallback || `poster/landscape/${id}.jpg`}?${ASSET_VERSION}`;

    const nextLayer = (activeHeroLayer === 'A') ? heroBgB : heroBgA;
    const prevLayer = (activeHeroLayer === 'A') ? heroBgA : heroBgB;
    const nextLayerName = (activeHeroLayer === 'A') ? 'B' : 'A';

    // Preload image so crossfade transition is smooth without flashes
    const img = new Image();
    function applyBg(url) {
      if (currentActiveId !== id) return;
      nextLayer.style.backgroundImage = `url('${url}')`;
      nextLayer.style.zIndex = '2';
      prevLayer.style.zIndex = '1';
      nextLayer.classList.add('active');
      prevLayer.classList.remove('active');
      activeHeroLayer = nextLayerName;
    }

    img.onload = () => applyBg(landscapeUrl);
    img.onerror = () => applyBg(fallbackUrl);
    img.src = landscapeUrl;
  }

  // -------------------------------------------------------------------------
  // Scroll Position & Zero-Reflow Visibility Tracking
  // -------------------------------------------------------------------------
  let observer = null;
  let scrollTicking = false;
  const visibleCardMetrics = new Map();

  function updateActiveCardFromScroll() {
    if (visibleCardMetrics.size === 0) {
      updateFloatingNavButtons();
      return;
    }

    const viewportCenter = window.innerHeight * 0.45;
    let closestId = null;
    let minDistance = Infinity;

    visibleCardMetrics.forEach((metrics, id) => {
      const cardCenter = (metrics.top + metrics.bottom) * 0.5;
      const dist = Math.abs(cardCenter - viewportCenter);
      if (dist < minDistance) {
        minDistance = dist;
        closestId = id;
      }
    });

    if (closestId) {
      scheduleBackground(closestId);
    }
    updateFloatingNavButtons();
  }

  function setupIntersectionObserver() {
    if (observer) {
      observer.disconnect();
    }

    observer = new IntersectionObserver((entries) => {
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const id = parseInt(entry.target.dataset.id, 10);
        if (!id) continue;
        if (entry.isIntersecting) {
          visibleCardMetrics.set(id, {
            top: entry.boundingClientRect.top,
            bottom: entry.boundingClientRect.bottom
          });
        } else {
          visibleCardMetrics.delete(id);
        }
      }
      updateActiveCardFromScroll();
    }, {
      rootMargin: '0px 0px 0px 0px',
      threshold: [0, 0.25, 0.5, 0.75, 1.0]
    });

    const renderedCards = timelineList.children;
    for (let i = 0; i < renderedCards.length; i++) {
      observer.observe(renderedCards[i]);
    }
  }

  // -------------------------------------------------------------------------
  // Event Listeners & Interaction Handlers
  // -------------------------------------------------------------------------
  function setupEventListeners() {
    // Timeline Card Actions Delegation
    timelineList.addEventListener('click', (e) => {
      // 1. Watched Button
      const watchedBtn = e.target.closest('.btn-watched');
      if (watchedBtn) {
        const id = parseInt(watchedBtn.dataset.id, 10);
        toggleWatched(id);
        return;
      }

      // 1b. Watching Button
      const watchingBtn = e.target.closest('.btn-watching');
      if (watchingBtn) {
        const id = parseInt(watchingBtn.dataset.id, 10);
        toggleWatching(id);
        return;
      }

      // 2. Skip Button
      const skipBtn = e.target.closest('.btn-skip');
      if (skipBtn) {
        const id = parseInt(skipBtn.dataset.id, 10);
        toggleSkip(id);
        return;
      }

      // 2b. Episode Progress Tracker Button
      const epBtn = e.target.closest('.episode-tracker-btn');
      if (epBtn) {
        e.stopPropagation();
        const id = parseInt(epBtn.dataset.id, 10);
        if (!watchingSet.has(id) || watchedSet.has(id) || skippedSet.has(id)) {
          showToast('Mark as watching first to track episodes');
          return;
        }
        openEpisodeModal(id);
        return;
      }

      // 3. Trailer Button
      const trailerBtn = e.target.closest('.btn-trailer');
      if (trailerBtn) {
        if (trailerBtn.tagName !== 'BUTTON') return;
        const url = trailerBtn.dataset.trailer;
        const title = trailerBtn.dataset.title;
        openTrailer(url, title);
        return;
      }

      // 4. Rating Trigger Button -> Opens Shared Compact Star Picker Modal
      const ratingBtn = e.target.closest('.user-rating-btn');
      if (ratingBtn) {
        e.stopPropagation();
        const id = parseInt(ratingBtn.dataset.id, 10);
        if (!watchedSet.has(id) || skippedSet.has(id) || watchingSet.has(id)) {
          showToast('Mark as watched first to rate');
          return;
        }
        openRatingModal(id);
        return;
      }
    });

    // Dynamic background update on card hover (debounced)
    timelineList.addEventListener('mouseover', (e) => {
      const itemEl = e.target.closest('.timeline-item');
      if (itemEl && itemEl.dataset.id) {
        scheduleBackground(parseInt(itemEl.dataset.id, 10));
      }
    });

    // Collapsible Unified Filter Menu Toggle
    if (filterMenuToggleBtn && filterMenuPanel) {
      filterMenuToggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFilterMenu();
      });
    }

    if (filterPanelResetBtn) {
      filterPanelResetBtn.addEventListener('click', () => {
        resetFiltersBtn.click();
      });
    }

    if (essentialOnlyBtn) {
      essentialOnlyBtn.addEventListener('click', () => {
        essentialOnly = !essentialOnly;
        refreshScopedTimeline(true);
        showToast(essentialOnly ? '⚡ Showing Essential Only (Secret Wars catch-up)' : 'Showing all titles in scope');
      });
    }

    // Primary 7 Section Navigation Filters
    const sectionFiltersEl = document.getElementById('sectionFilters');
    if (sectionFiltersEl) {
      sectionFiltersEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.chip-btn');
        if (btn && btn.dataset.section) {
          activeCustomRoadmapId = null;
          renderCustomRoadmapChips();
          document.querySelectorAll('#sectionFilters .chip-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          activeSection = btn.dataset.section;
          updateUpcomingCountdownTarget();
          refreshScopedTimeline(true);
        }
      });
    }

    // Custom Roadmaps Toolbar Events
    if (createRoadmapBtn) {
      createRoadmapBtn.addEventListener('click', () => {
        toggleCustomRoadmapDropdown(false);
        openRoadmapBuilder(null);
      });
    }
    if (customRoadmapDropdownBtn && customRoadmapDropdownMenu) {
      customRoadmapDropdownBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleCustomRoadmapDropdown();
      });
      customRoadmapDropdownMenu.addEventListener('click', (e) => {
        const editBtn = e.target.closest('.custom-rm-edit');
        if (editBtn) {
          e.stopPropagation();
          toggleCustomRoadmapDropdown(false);
          openRoadmapBuilder(editBtn.dataset.roadmapId);
          return;
        }
        const delBtn = e.target.closest('.custom-rm-delete');
        if (delBtn) {
          e.stopPropagation();
          deleteCustomRoadmap(delBtn.dataset.roadmapId);
          return;
        }
        const selectBtn = e.target.closest('.custom-rm-select');
        if (selectBtn) {
          const rid = selectBtn.dataset.roadmapId;
          if (activeCustomRoadmapId === rid) {
            activeCustomRoadmapId = null;
            document.querySelectorAll('#sectionFilters .chip-btn').forEach(b => {
              b.classList.toggle('active', b.dataset.section === activeSection);
            });
          } else {
            activeCustomRoadmapId = rid;
            document.querySelectorAll('#sectionFilters .chip-btn').forEach(b => b.classList.remove('active'));
          }
          toggleCustomRoadmapDropdown(false);
          renderCustomRoadmapChips();
          refreshScopedTimeline(true);
        }
      });
      document.addEventListener('click', (e) => {
        if (customRoadmapDropdown && !customRoadmapDropdown.contains(e.target)) {
          toggleCustomRoadmapDropdown(false);
        }
      });
    }

    // Episode Progress Modal Events
    if (closeEpisodeBtn) closeEpisodeBtn.addEventListener('click', closeEpisodeModal);
    if (episodeModal) {
      episodeModal.addEventListener('click', (e) => {
        if (e.target === episodeModal) closeEpisodeModal();
      });
    }
    if (episodeModalGrid) {
      episodeModalGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('.ep-num-btn');
        if (!btn || !activeEpisodeItemId) return;
        const ep = parseInt(btn.dataset.ep, 10);
        if (ep) setEpisodeProgress(activeEpisodeItemId, ep);
      });
    }
    if (epPrevBtn) {
      epPrevBtn.addEventListener('click', () => {
        if (!activeEpisodeItemId) return;
        const cur = episodesMap[activeEpisodeItemId] || 1;
        if (cur > 1) setEpisodeProgress(activeEpisodeItemId, cur - 1, false);
      });
    }
    if (epNextBtn) {
      epNextBtn.addEventListener('click', () => {
        if (!activeEpisodeItemId) return;
        const item = itemsById.get(activeEpisodeItemId);
        if (!item) return;
        const cur = episodesMap[activeEpisodeItemId] || 1;
        const maxEp = item.episodes || 1;
        if (cur < maxEp) setEpisodeProgress(activeEpisodeItemId, cur + 1, false);
      });
    }
    if (clearEpisodeModalBtn) {
      clearEpisodeModalBtn.addEventListener('click', () => {
        if (!activeEpisodeItemId) return;
        delete episodesMap[activeEpisodeItemId];
        saveStorage();
        updateSingleEpisodeTracker(activeEpisodeItemId);
        renderEpisodeModalContent(activeEpisodeItemId);
        showToast('Episode progress reset to Ep 1');
      });
    }

    // Custom Roadmap Builder Modal Events
    if (closeRoadmapBuilderBtn) closeRoadmapBuilderBtn.addEventListener('click', closeRoadmapBuilder);
    if (roadmapBuilderModal) {
      roadmapBuilderModal.addEventListener('click', (e) => {
        if (e.target === roadmapBuilderModal) closeRoadmapBuilder();
        if (builderSectionDropdown && !builderSectionDropdown.contains(e.target)) {
          toggleBuilderDropdown(builderSectionDropdown, builderSectionBtn, builderSectionMenu, false);
        }
        if (builderTypeDropdown && !builderTypeDropdown.contains(e.target)) {
          toggleBuilderDropdown(builderTypeDropdown, builderTypeBtn, builderTypeMenu, false);
        }
      });
    }
    if (organizeWatchOrderBtn) {
      organizeWatchOrderBtn.addEventListener('click', () => {
        if (builderState.itemIds.length < 2) {
          showToast('Add at least 2 titles to organize in watch order');
          return;
        }
        builderState.itemIds.sort((a, b) => a - b);
        renderBuilderSelected();
        showToast('Organized in actual release/watch order');
      });
    }
    if (builderSearchInput) {
      let builderSearchTimer = null;
      builderSearchInput.addEventListener('input', () => {
        if (builderSearchTimer) clearTimeout(builderSearchTimer);
        builderSearchTimer = setTimeout(renderBuilderCatalog, 60);
      });
    }
    if (builderSectionBtn && builderSectionMenu) {
      builderSectionBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleBuilderDropdown(builderTypeDropdown, builderTypeBtn, builderTypeMenu, false);
        toggleBuilderDropdown(builderSectionDropdown, builderSectionBtn, builderSectionMenu);
      });
      builderSectionMenu.addEventListener('click', (e) => {
        const opt = e.target.closest('.builder-dd-opt');
        if (!opt) return;
        setBuilderDropdownValue('section', opt.dataset.value, opt.textContent.trim());
        toggleBuilderDropdown(builderSectionDropdown, builderSectionBtn, builderSectionMenu, false);
        requestAnimationFrame(renderBuilderCatalog);
      });
    }
    if (builderTypeBtn && builderTypeMenu) {
      builderTypeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleBuilderDropdown(builderSectionDropdown, builderSectionBtn, builderSectionMenu, false);
        toggleBuilderDropdown(builderTypeDropdown, builderTypeBtn, builderTypeMenu);
      });
      builderTypeMenu.addEventListener('click', (e) => {
        const opt = e.target.closest('.builder-dd-opt');
        if (!opt) return;
        setBuilderDropdownValue('type', opt.dataset.value, opt.textContent.trim());
        toggleBuilderDropdown(builderTypeDropdown, builderTypeBtn, builderTypeMenu, false);
        requestAnimationFrame(renderBuilderCatalog);
      });
    }
    if (deleteRoadmapModal) {
      deleteRoadmapModal.addEventListener('click', (e) => {
        if (e.target === deleteRoadmapModal) closeDeleteRoadmapModal();
      });
    }
    if (closeDeleteRoadmapBtn) closeDeleteRoadmapBtn.addEventListener('click', closeDeleteRoadmapModal);
    if (cancelDeleteRoadmapBtn) cancelDeleteRoadmapBtn.addEventListener('click', closeDeleteRoadmapModal);
    if (confirmDeleteRoadmapBtn) confirmDeleteRoadmapBtn.addEventListener('click', confirmDeleteRoadmap);
    if (builderCatalogList) {
      builderCatalogList.addEventListener('click', (e) => {
        const btn = e.target.closest('.builder-add-btn');
        if (!btn) return;
        const id = parseInt(btn.dataset.id, 10);
        toggleBuilderItem(id);
      });
    }
    if (builderSelectedList) {
      builderSelectedList.addEventListener('click', (e) => {
        const rmBtn = e.target.closest('.builder-remove-btn');
        if (rmBtn) {
          toggleBuilderItem(parseInt(rmBtn.dataset.id, 10));
        }
      });

      // HTML5 Drag & Drop Reordering
      builderSelectedList.addEventListener('dragstart', (e) => {
        const row = e.target.closest('.is-selected-row');
        if (!row) return;
        draggedBuilderId = parseInt(row.dataset.id, 10);
        row.classList.add('is-dragging');
        document.body.classList.add('is-builder-dragging');
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', String(draggedBuilderId));
        }
      });
      builderSelectedList.addEventListener('dragover', (e) => {
        if (!draggedBuilderId) return;
        e.preventDefault();
        const row = e.target.closest('.is-selected-row');
        builderSelectedList.querySelectorAll('.is-drag-over').forEach(el => el.classList.remove('is-drag-over'));
        if (row && parseInt(row.dataset.id, 10) !== draggedBuilderId) {
          row.classList.add('is-drag-over');
        }
      });
      builderSelectedList.addEventListener('dragleave', (e) => {
        const row = e.target.closest('.is-selected-row');
        if (row && !row.contains(e.relatedTarget)) {
          row.classList.remove('is-drag-over');
        }
      });
      builderSelectedList.addEventListener('drop', (e) => {
        e.preventDefault();
        document.body.classList.remove('is-builder-dragging');
        const targetRow = e.target.closest('.is-selected-row');
        builderSelectedList.querySelectorAll('.is-drag-over').forEach(el => el.classList.remove('is-drag-over'));
        if (!draggedBuilderId || !targetRow) return;
        const targetId = parseInt(targetRow.dataset.id, 10);
        if (targetId === draggedBuilderId) return;
        const fromIdx = builderState.itemIds.indexOf(draggedBuilderId);
        const toIdx = builderState.itemIds.indexOf(targetId);
        if (fromIdx < 0 || toIdx < 0) return;
        const [moved] = builderState.itemIds.splice(fromIdx, 1);
        builderState.itemIds.splice(toIdx, 0, moved);
        renderBuilderSelected();
      });
      builderSelectedList.addEventListener('dragend', () => {
        draggedBuilderId = null;
        document.body.classList.remove('is-builder-dragging');
        builderSelectedList.querySelectorAll('.is-dragging, .is-drag-over').forEach(el => {
          el.classList.remove('is-dragging', 'is-drag-over');
        });
      });
    }
    if (builderBackOrCancelBtn) {
      builderBackOrCancelBtn.addEventListener('click', closeRoadmapBuilder);
    }
    if (saveRoadmapBtn) saveRoadmapBtn.addEventListener('click', saveCustomRoadmap);
    if (deleteRoadmapBtn) {
      deleteRoadmapBtn.addEventListener('click', () => {
        if (builderState.editingId) {
          const rid = builderState.editingId;
          closeRoadmapBuilder();
          deleteCustomRoadmap(rid);
        }
      });
    }

    // Quick Focus Filters
    const quickFiltersEl = document.getElementById('quickFilters');
    if (quickFiltersEl) {
      quickFiltersEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.chip-btn[data-quick]');
        if (btn && btn.dataset.quick) {
          document.querySelectorAll('#quickFilters .chip-btn[data-quick]').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          activeQuick = btn.dataset.quick;
          refreshScopedTimeline(true);
        }
      });
    }

    // Custom Phase & Decade Dropdown
    if (eraDropdownBtn && eraDropdownMenu) {
      eraDropdownBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleEraDropdown();
      });

      eraDropdownMenu.addEventListener('click', (e) => {
        const option = e.target.closest('.era-option');
        if (!option) return;
        setEraSelection(option.dataset.era || 'all');
        toggleEraDropdown(false);
        refreshScopedTimeline(true);
      });

      document.addEventListener('click', (e) => {
        if (eraDropdown && !eraDropdown.contains(e.target)) {
          toggleEraDropdown(false);
        }
      });
    }

    // Layout Density View Mode Toggle
    const viewModeFiltersEl = document.getElementById('viewModeFilters');
    if (viewModeFiltersEl) {
      viewModeFiltersEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.view-chip-btn');
        if (btn && btn.dataset.view) {
          applyViewMode(btn.dataset.view);
          try {
            localStorage.setItem(STORAGE_KEY_VIEW_MODE, activeViewMode);
          } catch (_) {
            // Ignore storage quota errors
          }
        }
      });
    }

    // Status Filters
    document.getElementById('statusFilters').addEventListener('click', (e) => {
      const btn = e.target.closest('.chip-btn');
      if (btn) {
        document.querySelectorAll('#statusFilters .chip-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeStatus = btn.dataset.status;
        updateFilterSummaryUi();
        renderTimeline();
      }
    });

    // Search Input with 150ms debounce
    let searchDebounceTimer = null;
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.trim();
      clearSearchBtn.style.display = searchQuery ? 'block' : 'none';
      if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
      searchDebounceTimer = setTimeout(() => {
        updateContinueButton();
        updateBottomButton();
        renderTimeline();
      }, 150);
    });

    clearSearchBtn.addEventListener('click', () => {
      if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
      searchInput.value = '';
      searchQuery = '';
      clearSearchBtn.style.display = 'none';
      updateContinueButton();
      updateBottomButton();
      renderTimeline();
      searchInput.focus();
    });

    resetFiltersBtn.addEventListener('click', () => {
      searchInput.value = '';
      searchQuery = '';
      clearSearchBtn.style.display = 'none';
      activeCustomRoadmapId = null;
      renderCustomRoadmapChips();
      activeSection = 'Core Timeline';
      activeStatus = 'all';
      activeQuick = 'all';
      essentialOnly = false;
      setEraSelection('all');
      toggleEraDropdown(false);
      document.querySelectorAll('.chip-btn').forEach(b => {
        if (b.dataset.section === 'Core Timeline' || b.dataset.status === 'all' || b.dataset.quick === 'all' || b.dataset.view === activeViewMode) {
          b.classList.add('active');
        } else {
          b.classList.remove('active');
        }
      });
      refreshScopedTimeline(true);
    });

    // Trailer Modal Close
    closeTrailerBtn.addEventListener('click', closeTrailer);
    trailerModal.addEventListener('click', (e) => {
      if (e.target === trailerModal) closeTrailer();
    });

    // Shared Compact Star Rating Modal Events
    if (closeRatingBtn) closeRatingBtn.addEventListener('click', closeAllRatingPopovers);
    if (ratingModal) {
      ratingModal.addEventListener('click', (e) => {
        if (e.target === ratingModal) closeAllRatingPopovers();
      });
    }
    if (ratingModalGrid) {
      ratingModalGrid.addEventListener('mouseover', (e) => {
        const btn = e.target.closest('.rating-num-btn');
        if (!btn) return;
        const hoverVal = parseInt(btn.dataset.rating, 10);
        ratingModalGrid.querySelectorAll('.rating-num-btn').forEach(b => {
          b.classList.toggle('is-preview', parseInt(b.dataset.rating, 10) <= hoverVal);
        });
        if (ratingModalTier) {
          ratingModalTier.textContent = RATING_TIER_LABELS[hoverVal] || `${hoverVal}/10`;
          ratingModalTier.classList.add('is-active');
        }
      });
      ratingModalGrid.addEventListener('mouseleave', () => {
        ratingModalGrid.querySelectorAll('.rating-num-btn.is-preview').forEach(b => b.classList.remove('is-preview'));
        if (ratingModalTier && activeRatingItemId) {
          const cur = ratingsMap[activeRatingItemId] || 0;
          ratingModalTier.textContent = cur ? (RATING_TIER_LABELS[cur] || `${cur}/10`) : 'Hover or tap a score from 1 to 10';
          ratingModalTier.classList.toggle('is-active', Boolean(cur));
        }
      });
      ratingModalGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('.rating-num-btn');
        if (!btn || !activeRatingItemId) return;
        const rating = parseInt(btn.dataset.rating, 10);
        if (rating) setPersonalRating(activeRatingItemId, rating);
      });
    }
    if (clearRatingModalBtn) {
      clearRatingModalBtn.addEventListener('click', () => {
        if (activeRatingItemId) clearPersonalRating(activeRatingItemId);
      });
    }

    // Share, copy, and private progress backup
    shareBtn.addEventListener('click', handleShare);
    copyLinkBtn.addEventListener('click', handleCopyLink);
    if (exportProgressBtn) exportProgressBtn.addEventListener('click', exportProgress);
    if (importProgressBtn && importProgressFile) {
      importProgressBtn.addEventListener('click', () => importProgressFile.click());
      importProgressFile.addEventListener('change', event => importProgress(event.target.files[0]));
    }

    // Reset All Progress
    resetProgressBtn.addEventListener('click', handleResetProgress);

    // Go to Bottom (Last Card in Active Section) Navigation
    updateBottomButton();

    // Close open popovers on scroll
    window.addEventListener('scroll', () => {
      if (document.querySelector('.user-rating-widget.is-open')) {
        closeAllRatingPopovers();
      }
    }, { passive: true });

    // Modal Tab Focus Trap
    trailerModal.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        const focusable = trailerModal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    // Toggle expandable upcoming countdown card on mobile/touch & close on outside click
    if (upcomingCountdownShell) {
      upcomingCountdownShell.addEventListener('click', (e) => {
        if (e.target.closest('.upcoming-card-cta')) return;
        upcomingCountdownShell.classList.toggle('is-expanded');
      });

      document.addEventListener('click', (e) => {
        if (!upcomingCountdownShell.contains(e.target)) {
          upcomingCountdownShell.classList.remove('is-expanded');
        }
      });
    }

    // Keyboard navigation (ESC + Arrow keys for rating popovers)
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (upcomingCountdownShell) upcomingCountdownShell.classList.remove('is-expanded');
        toggleEraDropdown(false);
        toggleCustomRoadmapDropdown(false);
        toggleFilterMenu(false);
        closeTrailer();
        closeEpisodeModal();
        closeDeleteRoadmapModal();
        closeRoadmapBuilder();
        closeAllRatingPopovers();
        return;
      }

      // Arrow navigation inside open star rating grid
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        const active = document.activeElement;
        if (active && active.classList.contains('rating-num-btn')) {
          e.preventDefault();
          const next = active.nextElementSibling || active.parentElement.firstElementChild;
          if (next) next.focus();
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        const active = document.activeElement;
        if (active && active.classList.contains('rating-num-btn')) {
          e.preventDefault();
          const prev = active.previousElementSibling || active.parentElement.lastElementChild;
          if (prev) prev.focus();
        }
      }
    });

    // Passive window scroll handler for active card detection & floating navigation
    window.addEventListener('scroll', () => {
      if (!scrollTicking) {
        window.requestAnimationFrame(() => {
          updateActiveCardFromScroll();
          scrollTicking = false;
        });
        scrollTicking = true;
      }
    }, { passive: true });

    // Floating Back to Top Button
    if (backToTopBtn) {
      backToTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    // Floating Jump to Continue Button
    if (floatingContinueBtn) {
      floatingContinueBtn.addEventListener('click', () => {
        if (currentContinueId) {
          scrollToItem(currentContinueId);
        }
      });
    }

    // Sync automatic responsive default view when user has not manually chosen one
    let resizeViewTimer = null;
    window.addEventListener('resize', () => {
      updateFloatingNavButtons();
      if (resizeViewTimer) clearTimeout(resizeViewTimer);
      resizeViewTimer = setTimeout(() => {
        if (!hasManualViewPreference()) {
          applyViewMode(getDefaultViewMode());
        }
      }, 120);
    }, { passive: true });
  }

  // -------------------------------------------------------------------------
  // Shared Compact Star Rating Modal Actions
  // -------------------------------------------------------------------------
  function openRatingModal(id) {
    if (!ratingModal || !ratingModalGrid) return;
    const item = items.find(it => it.id === id);
    if (!item) return;

    lastActiveElement = document.activeElement;
    activeRatingItemId = id;
    const currentRating = ratingsMap[id] || 0;

    if (ratingModalPoster) {
      ratingModalPoster.src = `${item.poster_portrait}?${ASSET_VERSION}`;
      ratingModalPoster.onerror = function () {
        this.onerror = null;
        this.src = `${item.poster_portrait_fallback || `poster/portrait/${item.id}.jpg`}?${ASSET_VERSION}`;
      };
      ratingModalPoster.alt = `${formatTitleWithYear(item)} poster`;
    }
    if (ratingModalTitle) ratingModalTitle.textContent = item.title;
    if (ratingModalSub) {
      ratingModalSub.textContent = `${item.release_date} · ${item.category}`;
    }
    if (ratingModalTier) {
      ratingModalTier.textContent = currentRating
        ? (RATING_TIER_LABELS[currentRating] || `${currentRating}/10`)
        : 'Hover or tap a score from 1 to 10';
      ratingModalTier.classList.toggle('is-active', Boolean(currentRating));
    }

    let html = '';
    for (let r = 1; r <= 10; r++) {
      const isSelected = currentRating === r ? ' is-selected' : '';
      const isFilled = currentRating > 0 && r <= currentRating ? ' is-filled' : '';
      html += `<button type="button" class="rating-num-btn${isSelected}${isFilled}" data-rating="${r}" title="Rate ${r} out of 10 (${RATING_TIER_LABELS[r]})">${MODAL_STAR_SVG}<span class="num-val">${r}</span></button>`;
    }
    ratingModalGrid.innerHTML = html;

    if (clearRatingModalBtn) {
      clearRatingModalBtn.hidden = !currentRating;
    }

    ratingModal.classList.add('open');
    ratingModal.setAttribute('aria-hidden', 'false');
    setTimeout(() => {
      const targetBtn = ratingModalGrid.querySelector('.rating-num-btn.is-selected') || ratingModalGrid.querySelector('.rating-num-btn');
      if (targetBtn) targetBtn.focus();
    }, 40);
  }

  function closeAllRatingPopovers() {
    if (!ratingModal) return;
    const wasOpen = ratingModal.classList.contains('open');
    ratingModal.classList.remove('open');
    ratingModal.setAttribute('aria-hidden', 'true');
    activeRatingItemId = null;
    if (wasOpen && lastActiveElement && typeof lastActiveElement.focus === 'function') {
      lastActiveElement.focus();
      lastActiveElement = null;
    }
  }

  function setPersonalRating(id, rating) {
    if (!watchedSet.has(id) || skippedSet.has(id) || watchingSet.has(id)) {
      closeAllRatingPopovers();
      showToast('Mark as watched first to rate');
      return;
    }
    ratingsMap[id] = rating;
    saveStorage();
    closeAllRatingPopovers();
    showToast(`★ Rated #${id} (${rating}/10)`);
    updateSingleRatingWidget(id);
  }

  function clearPersonalRating(id) {
    delete ratingsMap[id];
    saveStorage();
    closeAllRatingPopovers();
    showToast(`Cleared rating for #${id}`);
    updateSingleRatingWidget(id);
  }

  function updateSingleRatingWidget(id) {
    const card = document.getElementById(`title-card-${id}`);
    if (!card) return;
    const widget = card.querySelector('.user-rating-widget');
    if (!widget) return;

    const item = items.find(it => it.id === id);
    const userRating = ratingsMap[id] || null;
    const isWatched = watchedSet.has(id) && !skippedSet.has(id) && !watchingSet.has(id);
    const title = item ? item.title : `Title #${id}`;

    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = getRatingWidgetHtml(id, userRating, title, isWatched);
    const newWidget = tempDiv.firstElementChild;
    widget.replaceWith(newWidget);
  }

  // -------------------------------------------------------------------------
  // Episode Progress Modal Handlers
  // -------------------------------------------------------------------------
  function renderEpisodeModalContent(id) {
    const item = itemsById.get(id);
    if (!item) return;
    const totalEps = item.episodes || 1;
    const currentEp = episodesMap[id] || 1;
    if (episodeCurrentReadout) {
      episodeCurrentReadout.textContent = `Episode ${currentEp} of ${totalEps}`;
    }
    if (epPrevBtn) epPrevBtn.disabled = currentEp <= 1;
    if (epNextBtn) epNextBtn.disabled = currentEp >= totalEps;
    if (episodeModalGrid) {
      let html = '';
      for (let ep = 1; ep <= totalEps; ep++) {
        const cls = ep === currentEp ? ' is-current' : (ep < currentEp ? ' is-past' : '');
        html += `<button type="button" class="ep-num-btn${cls}" data-ep="${ep}" title="Episode ${ep}">Ep ${ep}</button>`;
      }
      episodeModalGrid.innerHTML = html;
    }
  }

  function openEpisodeModal(id) {
    if (!episodeModal) return;
    const item = itemsById.get(id);
    if (!item || item.type !== 'series' || (item.episodes || 1) <= 1) return;
    lastActiveElement = document.activeElement;
    activeEpisodeItemId = id;

    if (episodeModalPoster) {
      episodeModalPoster.src = `${item.poster_portrait}?${ASSET_VERSION}`;
      episodeModalPoster.onerror = function () {
        this.onerror = null;
        this.src = `${item.poster_portrait_fallback || `poster/portrait/${item.id}.jpg`}?${ASSET_VERSION}`;
      };
      episodeModalPoster.alt = `${formatTitleWithYear(item)} poster`;
    }
    if (episodeModalTitle) episodeModalTitle.textContent = item.title;
    if (episodeModalSub) episodeModalSub.textContent = `${item.release_date} · ${item.episodes} episodes`;
    renderEpisodeModalContent(id);

    episodeModal.classList.add('open');
    episodeModal.setAttribute('aria-hidden', 'false');
    setTimeout(() => {
      const targetBtn = episodeModalGrid && (episodeModalGrid.querySelector('.ep-num-btn.is-current') || episodeModalGrid.querySelector('.ep-num-btn'));
      if (targetBtn) targetBtn.focus();
    }, 40);
  }

  function closeEpisodeModal() {
    if (!episodeModal) return;
    const wasOpen = episodeModal.classList.contains('open');
    episodeModal.classList.remove('open');
    episodeModal.setAttribute('aria-hidden', 'true');
    activeEpisodeItemId = null;
    if (wasOpen && lastActiveElement && typeof lastActiveElement.focus === 'function') {
      lastActiveElement.focus();
      lastActiveElement = null;
    }
  }

  function setEpisodeProgress(id, epNum, closeAfter = true) {
    const item = itemsById.get(id);
    if (!item || !watchingSet.has(id)) return;
    const clamped = Math.max(1, Math.min(item.episodes || 1, epNum));
    episodesMap[id] = clamped;
    saveStorage();
    updateSingleEpisodeTracker(id);
    renderEpisodeModalContent(id);
    showToast(`Saved: ${item.title} - Ep ${clamped}/${item.episodes}`);
    if (closeAfter) {
      closeEpisodeModal();
    }
  }

  // -------------------------------------------------------------------------
  // Custom Roadmaps Management & Builder Modal
  // -------------------------------------------------------------------------
  function escapeHtmlText(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function formatRuntimeSummary(itemIds) {
    let mins = 0;
    itemIds.forEach(id => {
      const it = itemsById.get(id);
      if (it) mins += (it.runtime_mins || 120);
    });
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h}h ${String(m).padStart(2, '0')}m`;
  }

  function toggleCustomRoadmapDropdown(forceOpen) {
    if (!customRoadmapDropdown || !customRoadmapDropdownBtn || !customRoadmapDropdownMenu) return;
    const willOpen = typeof forceOpen === 'boolean' ? forceOpen : customRoadmapDropdownMenu.hidden;
    customRoadmapDropdown.classList.toggle('is-open', willOpen);
    customRoadmapDropdownBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    customRoadmapDropdownMenu.hidden = !willOpen;
    if (roadmapControls) {
      roadmapControls.classList.toggle('has-open-dropdown', willOpen);
    }
  }

  function toggleBuilderDropdown(wrap, btn, menu, forceOpen) {
    if (!wrap || !btn || !menu) return;
    const willOpen = typeof forceOpen === 'boolean' ? forceOpen : menu.hidden;
    wrap.classList.toggle('is-open', willOpen);
    btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    menu.hidden = !willOpen;
  }

  function setBuilderDropdownValue(kind, value, labelText) {
    const isSec = kind === 'section';
    const menu = isSec ? builderSectionMenu : builderTypeMenu;
    const label = isSec ? builderSectionLabel : builderTypeLabel;
    if (isSec) builderState.section = value || 'all';
    else builderState.type = value || 'all';
    if (label) label.textContent = labelText;
    if (menu) {
      menu.querySelectorAll('.builder-dd-opt').forEach(opt => {
        opt.classList.toggle('is-selected', opt.dataset.value === (value || 'all'));
      });
    }
  }

  function renderCustomRoadmapChips() {
    const hasCustom = customRoadmaps.length > 0;
    if (customRoadmapsStrip) {
      customRoadmapsStrip.classList.toggle('is-empty', !hasCustom);
    }
    if (customRoadmapDropdown) {
      customRoadmapDropdown.hidden = !hasCustom;
    }
    if (!hasCustom) {
      toggleCustomRoadmapDropdown(false);
      if (customRoadmapDropdownMenu) customRoadmapDropdownMenu.innerHTML = '';
      return;
    }
    const activeRm = getActiveCustomRoadmap();
    if (customRoadmapDropdownLabel) {
      customRoadmapDropdownLabel.textContent = activeRm ? activeRm.name : `My Roadmaps (${customRoadmaps.length})`;
    }
    if (customRoadmapDropdownBtn) {
      customRoadmapDropdownBtn.classList.toggle('is-filtered', Boolean(activeRm));
    }
    if (customRoadmapDropdownMenu) {
      customRoadmapDropdownMenu.innerHTML = customRoadmaps.map(rm => {
        const isActive = activeCustomRoadmapId === rm.id;
        const safeName = escapeHtmlText(rm.name);
        const safeId = escapeHtmlText(rm.id);
        return `
          <div class="custom-rm-dd-row${isActive ? ' active' : ''}" data-roadmap-id="${safeId}">
            <button type="button" class="custom-rm-select" role="option" aria-selected="${isActive ? 'true' : 'false'}" data-roadmap-id="${safeId}" title="${safeName} (${rm.itemIds.length} titles)">
              <span class="custom-rm-name">${safeName}</span>
              <span class="custom-rm-count">${rm.itemIds.length}</span>
            </button>
            <button type="button" class="custom-rm-icon-btn custom-rm-edit" data-roadmap-id="${safeId}" title="Edit ${safeName}" aria-label="Edit ${safeName}">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
            </button>
            <button type="button" class="custom-rm-icon-btn custom-rm-delete" data-roadmap-id="${safeId}" title="Delete ${safeName}" aria-label="Delete ${safeName}">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
        `;
      }).join('');
    }
  }

  function openRoadmapBuilder(editId) {
    if (!roadmapBuilderModal) return;
    lastActiveElement = document.activeElement;
    if (builderSearchInput) builderSearchInput.value = '';
    setBuilderDropdownValue('section', 'all', 'All Sections');
    setBuilderDropdownValue('type', 'all', 'All Types');
    toggleBuilderDropdown(builderSectionDropdown, builderSectionBtn, builderSectionMenu, false);
    toggleBuilderDropdown(builderTypeDropdown, builderTypeBtn, builderTypeMenu, false);

    if (editId) {
      const existing = customRoadmaps.find(r => r.id === editId);
      if (!existing) return;
      builderState.editingId = existing.id;
      builderState.itemIds = existing.itemIds.slice();
      if (roadmapNameInput) roadmapNameInput.value = existing.name;
      if (roadmapBuilderKicker) roadmapBuilderKicker.textContent = 'EDIT CUSTOM ROADMAP';
      if (roadmapBuilderHeading) roadmapBuilderHeading.textContent = 'Customize Roadmap';
      if (deleteRoadmapBtn) deleteRoadmapBtn.hidden = false;
    } else {
      builderState.editingId = null;
      builderState.itemIds = [];
      if (roadmapNameInput) roadmapNameInput.value = '';
      if (roadmapBuilderKicker) roadmapBuilderKicker.textContent = 'CUSTOM ROADMAP';
      if (roadmapBuilderHeading) roadmapBuilderHeading.textContent = 'Create Custom Roadmap';
      if (deleteRoadmapBtn) deleteRoadmapBtn.hidden = true;
    }

    renderBuilderCatalog();
    renderBuilderSelected();

    roadmapBuilderModal.classList.add('open');
    roadmapBuilderModal.setAttribute('aria-hidden', 'false');
    setTimeout(() => {
      if (roadmapNameInput) roadmapNameInput.focus();
    }, 40);
  }

  function closeRoadmapBuilder() {
    if (!roadmapBuilderModal) return;
    toggleBuilderDropdown(builderSectionDropdown, builderSectionBtn, builderSectionMenu, false);
    toggleBuilderDropdown(builderTypeDropdown, builderTypeBtn, builderTypeMenu, false);
    const wasOpen = roadmapBuilderModal.classList.contains('open');
    roadmapBuilderModal.classList.remove('open');
    roadmapBuilderModal.setAttribute('aria-hidden', 'true');
    if (wasOpen && lastActiveElement && typeof lastActiveElement.focus === 'function') {
      lastActiveElement.focus();
      lastActiveElement = null;
    }
  }

  function renderBuilderCatalog() {
    if (!builderCatalogList) return;
    const q = builderSearchInput ? builderSearchInput.value.trim() : '';
    const sec = builderState.section || 'all';
    const type = builderState.type || 'all';
    const selectedSet = new Set(builderState.itemIds);

    const matches = items.filter(it => {
      if (sec !== 'all' && it.category !== sec) return false;
      if (type !== 'all' && it.type !== type) return false;
      if (!matchesSearchQuery(it, q)) return false;
      return true;
    });

    if (builderCatalogCount) builderCatalogCount.textContent = `${matches.length}`;
    if (matches.length === 0) {
      builderCatalogList.innerHTML = '<div class="builder-empty">No matching titles.</div>';
      return;
    }

    builderCatalogList.innerHTML = matches.map(it => {
      const added = selectedSet.has(it.id);
      const safeTitle = escapeHtmlText(it.title);
      return `
        <div class="builder-item-row${added ? ' is-added' : ''}">
          <img class="builder-thumb" src="${it.poster_portrait}?${ASSET_VERSION}" alt="" width="28" height="40" loading="lazy" decoding="async" />
          <div class="builder-item-info">
            <span class="builder-item-title">${safeTitle}</span>
            <span class="builder-item-meta">${it.year} · ${it.type === 'series' ? `${it.episodes || 1} eps` : it.watch_time} · ${escapeHtmlText(it.category)}</span>
          </div>
          <button type="button" class="builder-add-btn${added ? ' is-added' : ''}" data-id="${it.id}">
            ${added ? 'Added' : '+ Add'}
          </button>
        </div>
      `;
    }).join('');
  }

  function renderBuilderSelected() {
    if (!builderSelectedList) return;
    if (builderSelectedTitle) {
      builderSelectedTitle.textContent = `Selected Titles (${builderState.itemIds.length})`;
    }
    if (builderSelectedTime) {
      builderSelectedTime.textContent = formatRuntimeSummary(builderState.itemIds);
    }
    if (builderState.itemIds.length === 0) {
      builderSelectedList.innerHTML = '<div class="builder-empty">Add movies or series from the left to build your roadmap.</div>';
      return;
    }

    builderSelectedList.innerHTML = builderState.itemIds.map((id, idx) => {
      const it = itemsById.get(id);
      if (!it) return '';
      const safeTitle = escapeHtmlText(it.title);
      return `
        <div class="builder-item-row is-selected-row" draggable="true" data-id="${id}">
          <span class="builder-drag-handle" title="Drag to reorder" aria-hidden="true">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="9" cy="6" r="1.8"></circle><circle cx="15" cy="6" r="1.8"></circle>
              <circle cx="9" cy="12" r="1.8"></circle><circle cx="15" cy="12" r="1.8"></circle>
              <circle cx="9" cy="18" r="1.8"></circle><circle cx="15" cy="18" r="1.8"></circle>
            </svg>
          </span>
          <span class="builder-order-num">${idx + 1}</span>
          <div class="builder-item-info">
            <span class="builder-item-title">${safeTitle}</span>
            <span class="builder-item-meta">${it.year} · ${it.watch_time}</span>
          </div>
          <div class="builder-row-actions">
            <button type="button" class="builder-ctrl-btn builder-remove-btn" data-id="${id}" title="Remove from roadmap">×</button>
          </div>
        </div>
      `;
    }).join('');
  }

  function toggleBuilderItem(id) {
    if (!itemsById.has(id)) return;
    const idx = builderState.itemIds.indexOf(id);
    if (idx >= 0) {
      builderState.itemIds.splice(idx, 1);
    } else {
      builderState.itemIds.push(id);
    }
    renderBuilderCatalog();
    renderBuilderSelected();
  }

  function saveCustomRoadmap() {
    const rawName = roadmapNameInput ? roadmapNameInput.value.trim() : '';
    if (!rawName) {
      showToast('Please enter a name for your roadmap');
      if (roadmapNameInput) roadmapNameInput.focus();
      return;
    }
    if (builderState.itemIds.length === 0) {
      showToast('Add at least one movie or series first');
      return;
    }
    const cleanName = rawName.slice(0, 40);
    const orderedIds = builderState.itemIds.slice();

    if (builderState.editingId) {
      const target = customRoadmaps.find(r => r.id === builderState.editingId);
      if (target) {
        target.name = cleanName;
        target.mode = 'custom';
        target.itemIds = orderedIds;
        activeCustomRoadmapId = target.id;
      }
      showToast(`Updated "${cleanName}"`);
    } else {
      const newId = `rm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      customRoadmaps.push({
        id: newId,
        name: cleanName,
        mode: 'custom',
        itemIds: orderedIds,
        createdAt: new Date().toISOString()
      });
      activeCustomRoadmapId = newId;
      document.querySelectorAll('#sectionFilters .chip-btn').forEach(b => b.classList.remove('active'));
      showToast(`Created "${cleanName}"`);
    }

    saveStorage();
    renderCustomRoadmapChips();
    closeRoadmapBuilder();
    refreshScopedTimeline(true);
  }

  function openDeleteRoadmapModal(rmId) {
    const target = customRoadmaps.find(r => r.id === rmId);
    if (!target) return;
    if (!deleteRoadmapModal) {
      pendingDeleteRoadmapId = rmId;
      confirmDeleteRoadmap();
      return;
    }
    toggleCustomRoadmapDropdown(false);
    pendingDeleteRoadmapId = rmId;
    if (deleteRoadmapMsg) {
      deleteRoadmapMsg.innerHTML = `Remove <strong>"${escapeHtmlText(target.name)}"</strong> (${target.itemIds.length} title${target.itemIds.length === 1 ? '' : 's'})? Your watched progress and ratings will stay safe.`;
    }
    deleteRoadmapModal.classList.add('open');
    deleteRoadmapModal.setAttribute('aria-hidden', 'false');
    if (confirmDeleteRoadmapBtn) {
      setTimeout(() => confirmDeleteRoadmapBtn.focus(), 40);
    }
  }

  function closeDeleteRoadmapModal() {
    if (!deleteRoadmapModal) return;
    deleteRoadmapModal.classList.remove('open');
    deleteRoadmapModal.setAttribute('aria-hidden', 'true');
    pendingDeleteRoadmapId = null;
  }

  function confirmDeleteRoadmap() {
    const rmId = pendingDeleteRoadmapId;
    if (!rmId) return;
    const target = customRoadmaps.find(r => r.id === rmId);
    closeDeleteRoadmapModal();
    if (!target) return;
    customRoadmaps = customRoadmaps.filter(r => r.id !== rmId);
    if (activeCustomRoadmapId === rmId) {
      activeCustomRoadmapId = null;
      document.querySelectorAll('#sectionFilters .chip-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.section === activeSection);
      });
    }
    saveStorage();
    renderCustomRoadmapChips();
    refreshScopedTimeline(true);
    showToast(`Deleted "${target.name}"`);
  }

  function deleteCustomRoadmap(rmId) {
    openDeleteRoadmapModal(rmId);
  }

  // -------------------------------------------------------------------------
  // State Toggle Handlers
  // -------------------------------------------------------------------------
  function toggleWatching(id) {
    closeAllRatingPopovers();
    closeEpisodeModal();
    const item = itemsById.get(id);
    if (isTitleUnreleased(item)) {
      showToast(`🔒 "${item.title}" releases on ${item.release_date} and cannot be marked as watching yet.`);
      return;
    }
    if (watchingSet.has(id)) {
      watchingSet.delete(id);
      delete episodesMap[id];
      showToast(`Removed #${id} from watching`);
    } else {
      watchingSet.add(id);
      watchedSet.delete(id);
      skippedSet.delete(id);
      let toastMsg = `Marked #${id} as watching`;
      if (ratingsMap[id]) {
        delete ratingsMap[id];
        toastMsg = `Marked #${id} as watching (rating removed)`;
      }
      showToast(toastMsg);
    }
    saveStorage();
    updateStats();
    updateContinueButton();
    syncSingleCardState(id);
    if (activeStatus !== 'all') {
      renderTimeline();
    }
  }

  function toggleWatched(id) {
    closeAllRatingPopovers();
    closeEpisodeModal();
    const item = itemsById.get(id);
    if (isTitleUnreleased(item)) {
      showToast(`🔒 "${item.title}" releases on ${item.release_date} and cannot be marked watched yet.`);
      return;
    }
    if (watchedSet.has(id)) {
      watchedSet.delete(id);
      let toastMsg = `Unmarked #${id} as watched`;
      if (ratingsMap[id]) {
        delete ratingsMap[id];
        toastMsg = `Unmarked #${id} as watched (rating removed)`;
      }
      showToast(toastMsg);
    } else {
      watchedSet.add(id);
      watchingSet.delete(id);
      delete episodesMap[id];
      skippedSet.delete(id); // cannot be both watched and skipped
      showToast(`Marked #${id} as watched`);
    }
    saveStorage();
    updateStats();
    updateContinueButton();
    syncSingleCardState(id);
    if (activeStatus !== 'all') {
      renderTimeline();
    }
  }

  function toggleSkip(id) {
    closeAllRatingPopovers();
    closeEpisodeModal();
    if (skippedSet.has(id)) {
      skippedSet.delete(id);
      showToast(`Removed skip on #${id}`);
    } else {
      skippedSet.add(id);
      watchedSet.delete(id);
      watchingSet.delete(id);
      delete episodesMap[id];
      let toastMsg = `Skipped #${id}`;
      if (ratingsMap[id]) {
        delete ratingsMap[id];
        toastMsg = `Skipped #${id} (rating removed)`;
      }
      showToast(toastMsg);
    }
    saveStorage();
    updateStats();
    updateContinueButton();
    syncSingleCardState(id);
    if (activeStatus !== 'all') {
      renderTimeline();
    }
  }

  // -------------------------------------------------------------------------
  // Trailer Modal
  // -------------------------------------------------------------------------
  let lastActiveElement = null;

  function openTrailer(url, title) {
    if (!url) {
      showToast('Trailer unavailable');
      return;
    }

    lastActiveElement = document.activeElement;

    let embedUrl = url;
    // Extract YouTube Video ID
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
    if (match && match[1]) {
      embedUrl = `https://www.youtube-nocookie.com/embed/${match[1]}?autoplay=1&rel=0`;
    }

    trailerModalTitle.textContent = `${title} - Official Trailer`;
    trailerIframe.src = embedUrl;
    openExternalTrailerBtn.href = url;
    trailerModal.classList.add('open');
    trailerModal.setAttribute('aria-hidden', 'false');

    // Accessibility: shift focus to close button
    setTimeout(() => {
      if (closeTrailerBtn) closeTrailerBtn.focus();
    }, 50);
  }

  function closeTrailer() {
    trailerIframe.src = '';
    trailerModal.classList.remove('open');
    trailerModal.setAttribute('aria-hidden', 'true');

    // Accessibility: restore focus to triggering element
    if (lastActiveElement && typeof lastActiveElement.focus === 'function') {
      lastActiveElement.focus();
      lastActiveElement = null;
    }
  }

  // -------------------------------------------------------------------------
  // Sharing & Copy Link
  // -------------------------------------------------------------------------
  function handleCopyLink() {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
      showToast('📋 Roadmap link copied to clipboard!');
    }).catch(() => {
      showToast('Could not copy link');
    });
  }

  function handleShare() {
    if (navigator.share) {
      const sectionItems = getSectionItems();
      const watchedInScope = sectionItems.filter(it => watchedSet.has(it.id)).length;
      const scopeLabel = activeSection === 'all' ? 'complete Marvel Multiverse Roadmap' : `${activeSection} section on Marvel Multiverse Roadmap`;
      navigator.share({
        title: 'Marvel Multiverse Roadmap',
        text: `I've watched ${watchedInScope}/${sectionItems.length} titles in the ${scopeLabel}!`,
        url: window.location.href
      }).catch(() => {});
    } else {
      handleCopyLink();
    }
  }

  // -------------------------------------------------------------------------
  // Reset Progress
  // -------------------------------------------------------------------------
  function handleResetProgress() {
    if (confirm('Are you sure you want to reset all your watched, watching, skipped, episode, and rating progress? Your custom roadmaps will be kept.')) {
      closeAllRatingPopovers();
      closeEpisodeModal();
      watchedSet.clear();
      watchingSet.clear();
      skippedSet.clear();
      ratingsMap = {};
      episodesMap = {};
      saveStorage();
      items.forEach(it => syncSingleCardState(it.id));
      updateStats();
      updateContinueButton();
      updateBottomButton();
      renderTimeline();
      showToast('Progress has been reset.');
    }
  }

  // -------------------------------------------------------------------------
  // Live Online Presence (Vercel Serverless Function + Fallback)
  // -------------------------------------------------------------------------
  async function fetchOnlinePresence() {
    try {
      const res = await fetch('/api/presence', { cache: 'no-store' });
      if (!res.ok) throw new Error('API status ' + res.status);
      const data = await res.json();
      if (data && typeof data.online === 'number') {
        onlineCount.textContent = data.online;
        return;
      }
    } catch (e) {
      // Local development or offline fallback
      fallbackPresence();
    }
  }

  function fallbackPresence() {
    onlineCount.textContent = '1';
  }

  function startOnlinePresence() {
    fetchOnlinePresence();
    if (presenceInterval) clearInterval(presenceInterval);
    presenceInterval = setInterval(fetchOnlinePresence, 15000);
  }

  // -------------------------------------------------------------------------
  // Header Top-Center Live Upcoming Release Countdown Capsule & Morph Card
  // -------------------------------------------------------------------------
  function getCountdownTargetData() {
    const today = getLocalTodayIso();
    const useSectionScope = activeSection === 'Animation' ? getSectionItems() : items.filter(it => it.category === 'Core Timeline');
    let scope = useSectionScope;
    let targetItem = scope.reduce((nextItem, item) => {
      if (/^\d{4}-\d{2}-\d{2}$/.test(item.release_date) && item.release_date > today) {
        if (!nextItem || item.release_date < nextItem.release_date) return item;
      }
      return nextItem;
    }, null);

    if (!targetItem) {
      scope = items;
      targetItem = items.reduce((nextItem, item) => {
        if (/^\d{4}-\d{2}-\d{2}$/.test(item.release_date) && item.release_date > today) {
          if (!nextItem || item.release_date < nextItem.release_date) return item;
        }
        return nextItem;
      }, null);
    }

    if (!targetItem) return null;

    const targetMs = new Date(`${targetItem.release_date}T00:00:00`).getTime();
    return { item: targetItem, targetMs };
  }

  function tickUpcomingCountdown() {
    if (!activeCountdownData || !upcomingCountdownShell) return;
    const now = Date.now();
    let remainingMs = activeCountdownData.targetMs - now;

    if (remainingMs <= 0) {
      updateUpcomingCountdownTarget();
      if (!activeCountdownData) return;
      remainingMs = Math.max(0, activeCountdownData.targetMs - now);
    }

    const totalSecs = Math.floor(remainingMs / 1000);
    const days = Math.floor(totalSecs / 86400);
    const hours = Math.floor((totalSecs % 86400) / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    const pad2 = n => String(n).padStart(2, '0');

    if (cdDays) cdDays.textContent = String(days);
    if (cdHours) cdHours.textContent = pad2(hours);
    if (cdMins) cdMins.textContent = pad2(mins);
    if (cdSecs) cdSecs.textContent = pad2(secs);
    if (upcomingCompactTimer) {
      upcomingCompactTimer.textContent = `${days}d ${pad2(hours)}h ${pad2(mins)}m ${pad2(secs)}s`;
    }
  }

  function updateUpcomingCountdownTarget() {
    if (!upcomingCountdownShell) return;
    const data = getCountdownTargetData();
    if (!data) {
      upcomingCountdownShell.style.display = 'none';
      return;
    }

    upcomingCountdownShell.style.display = '';
    activeCountdownData = data;
    const item = data.item;

    if (upcomingCompactTitle) upcomingCompactTitle.textContent = item.title;
    if (upcomingCardTitle) upcomingCardTitle.textContent = item.title;
    if (upcomingCardDesc) upcomingCardDesc.textContent = item.description || '';
    if (upcomingCardEyebrow) {
      const kindLabel = item.type === 'series' ? 'NEXT UPCOMING SERIES' : 'NEXT UPCOMING MOVIE';
      upcomingCardEyebrow.textContent = `${kindLabel} · ${item.release_date}`;
    }
    if (upcomingCardBgImg) {
      const landscapeFallback = item.poster_landscape_fallback || `poster/landscape/${item.id}.jpg`;
      upcomingCardBgImg.onerror = () => {
        upcomingCardBgImg.onerror = null;
        upcomingCardBgImg.src = `${landscapeFallback}?${ASSET_VERSION}`;
      };
      upcomingCardBgImg.src = `${item.poster_landscape}?${ASSET_VERSION}`;
      upcomingCardBgImg.alt = `${item.title} backdrop`;
    }

    if (upcomingCardActionSlot) {
      upcomingCardActionSlot.innerHTML = '';
      if (item.trailer) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'upcoming-card-cta is-trailer';
        btn.id = 'upcomingCardTrailerBtn';
        btn.title = 'Watch official trailer';
        btn.textContent = '\u25B6 Trailer';
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          upcomingCountdownShell.classList.remove('is-expanded');
          openTrailer(item.trailer, item.title);
        });
        upcomingCardActionSlot.appendChild(btn);
      } else {
        const link = document.createElement('a');
        link.href = item.official_url || 'https://www.marvel.com/';
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.className = 'upcoming-card-cta is-official';
        link.title = 'Open official page';
        link.textContent = 'Official Website \u2197';
        upcomingCardActionSlot.appendChild(link);
      }
    }

    tickUpcomingCountdown();
  }

  function startUpcomingCountdown() {
    updateUpcomingCountdownTarget();
    if (countdownInterval) clearInterval(countdownInterval);
    countdownInterval = setInterval(tickUpcomingCountdown, 1000);
  }

  // -------------------------------------------------------------------------
  // Toast Helper
  // -------------------------------------------------------------------------
  function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-10px)';
      toast.style.transition = 'all 0.25s ease-out';
      setTimeout(() => toast.remove(), 250);
    }, 2800);
  }

  // -------------------------------------------------------------------------
  // Loki Volumetric Green Magic Smoke Trail (continuous ribbon + wisps + sparks)
  // -------------------------------------------------------------------------
  function initLokiSmokeTrail() {
    const canvas = document.getElementById('lokiSmokeCanvas');
    if (!canvas || typeof window.matchMedia !== 'function') return;
    const isFine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isFine || reduced) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let vw = window.innerWidth;
    let vh = window.innerHeight;
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      vw = window.innerWidth;
      vh = window.innerHeight;
      canvas.width = Math.floor(vw * dpr);
      canvas.height = Math.floor(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const wisps = [];
    const sparks = [];
    const ribbon = [];
    const MAX_WISPS = 72;
    const MAX_SPARKS = 26;
    const MAX_RIBBON = 18;
    const smokePalette = [
      [132, 204, 22],  // lime
      [34, 197, 94],   // emerald
      [16, 185, 129],  // mystic jade
      [5, 150, 105]    // deep TVA green
    ];

    let rafId = null;
    let lastX = null;
    let lastY = null;
    let lastMoveTime = 0;

    function spawnWisp(x, y, vx, vy, speed) {
      const col = smokePalette[Math.floor(Math.random() * smokePalette.length)];
      const spread = Math.min(1, speed * 0.04);
      wisps.push({
        x: x + (Math.random() - 0.5) * 3,
        y: y + (Math.random() - 0.5) * 3,
        vx: vx * 0.14 + (Math.random() - 0.5) * (0.45 + spread * 0.4),
        vy: vy * 0.14 - 0.25 - Math.random() * 0.35,
        radius: 6 + Math.random() * 5.5,
        grow: 0.48 + Math.random() * 0.42,
        life: 1,
        decay: 0.022 + Math.random() * 0.014,
        phase: Math.random() * Math.PI * 2,
        swirl: (Math.random() - 0.5) * 0.08,
        rgb: col
      });
      if (wisps.length > MAX_WISPS) wisps.splice(0, wisps.length - MAX_WISPS);
    }

    function spawnSpark(x, y, vx, vy) {
      sparks.push({
        x: x + (Math.random() - 0.5) * 6,
        y: y + (Math.random() - 0.5) * 6,
        vx: vx * 0.08 + (Math.random() - 0.5) * 1.1,
        vy: vy * 0.08 - 0.4 - Math.random() * 0.9,
        size: 1.1 + Math.random() * 1.4,
        life: 1,
        decay: 0.028 + Math.random() * 0.02,
        gold: Math.random() > 0.62
      });
      if (sparks.length > MAX_SPARKS) sparks.splice(0, sparks.length - MAX_SPARKS);
    }

    function tick(now) {
      ctx.clearRect(0, 0, vw, vh);
      ctx.globalCompositeOperation = 'lighter';

      // 1. Decay & render smooth tapered Loki energy ribbon
      for (let i = ribbon.length - 1; i >= 0; i--) {
        ribbon[i].life -= 0.055;
        if (ribbon[i].life <= 0) ribbon.splice(i, 1);
      }
      if (ribbon.length >= 2) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < ribbon.length; i++) {
          const a = ribbon[i - 1];
          const b = ribbon[i];
          const t = (i / ribbon.length) * b.life;
          if (t <= 0.01) continue;
          // Soft outer emerald halo
          ctx.strokeStyle = `rgba(34, 197, 94, ${(t * 0.22).toFixed(3)})`;
          ctx.lineWidth = Math.max(1.5, t * 11);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
          // Crisp luminous chartreuse filament
          ctx.strokeStyle = `rgba(217, 249, 157, ${(t * 0.34).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.7, t * 2.6);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      // 2. Render volumetric curling green smoke wisps
      for (let i = wisps.length - 1; i >= 0; i--) {
        const w = wisps[i];
        w.life -= w.decay;
        if (w.life <= 0) {
          wisps.splice(i, 1);
          continue;
        }
        w.phase += w.swirl;
        w.x += w.vx + Math.sin(w.phase) * 0.38;
        w.y += w.vy + Math.cos(w.phase * 0.8) * 0.18;
        w.vx *= 0.96;
        w.vy *= 0.97;
        w.radius += w.grow;

        const alpha = Math.pow(w.life, 1.55) * 0.19;
        const [r, g, b] = w.rgb;
        const grad = ctx.createRadialGradient(w.x, w.y, 0, w.x, w.y, w.radius);
        grad.addColorStop(0, `rgba(${Math.min(255, r + 40)}, ${Math.min(255, g + 26)}, ${b}, ${alpha.toFixed(3)})`);
        grad.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, ${(alpha * 0.55).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Render tiny drifting lime-gold magic embers
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life -= s.decay;
        if (s.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.95;
        const a = Math.pow(s.life, 1.3) * 0.85;
        ctx.fillStyle = s.gold
          ? `rgba(254, 240, 138, ${a.toFixed(3)})`
          : `rgba(190, 242, 100, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * s.life, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalCompositeOperation = 'source-over';

      if (wisps.length > 0 || sparks.length > 0 || ribbon.length > 0 || (now - lastMoveTime < 120)) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
        lastX = null;
        lastY = null;
      }
    }

    document.addEventListener('pointermove', (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const x = e.clientX;
      const y = e.clientY;
      lastMoveTime = performance.now();

      if (lastX === null || lastY === null) {
        lastX = x;
        lastY = y;
      }

      const dx = x - lastX;
      const dy = y - lastY;
      const dist = Math.hypot(dx, dy);

      ribbon.push({ x, y, life: 1 });
      if (ribbon.length > MAX_RIBBON) ribbon.shift();

      if (dist > 1.5) {
        const steps = Math.min(6, Math.max(1, Math.floor(dist / 7)));
        for (let i = 1; i <= steps; i++) {
          const t = i / steps;
          spawnWisp(lastX + dx * t, lastY + dy * t, dx / steps, dy / steps, dist);
        }
        if (Math.random() < Math.min(0.65, dist * 0.035)) {
          spawnSpark(x, y, dx * 0.15, dy * 0.15);
        }
        lastX = x;
        lastY = y;
      }

      if (rafId === null) {
        rafId = requestAnimationFrame(tick);
      }
    }, { passive: true });
  }

  // Run on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { init(); initLokiSmokeTrail(); });
  } else {
    init();
    initLokiSmokeTrail();
  }

})();
