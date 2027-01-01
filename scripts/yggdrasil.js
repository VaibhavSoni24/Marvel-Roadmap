(function () {
  'use strict';

  const WORLD_W = 2800;
  const WORLD_H = 2050;
  const STORAGE_KEY_WATCHED = 'marvel_roadmap_watched_v1';
  const STORAGE_KEY_WATCHING = 'marvel_roadmap_watching_v1';
  const STORAGE_KEY_SKIPPED = 'marvel_roadmap_skipped_v1';
  const ASSET_VERSION = 'v=20261218_5';

  const ESSENTIAL_IDS = new Set([
    125, 153, 175, 189, 196,
    215, 217, 219, 223, 224, 229, 232,
    242, 246, 249, 250, 252, 255, 257, 261,
    264, 265, 266, 268, 274, 277, 279, 282, 284, 288, 290
  ]);

  const BRANCH_COLORS = {
    'Core Timeline': '#a3e635',
    'Animation': '#10b981',
    'Shorts & Specials': '#d9f99d',
    'LEGO & Crossovers': '#2dd4bf',
    'Documentaries & Extras': '#34d399',
    'Legacy & Archive': '#eab308'
  };

  // Organic Yggdrasil cubic Bezier curves for each Universe/Section branch
  const BRANCH_PATHS = {
    'Core Timeline': {
      color: '#a3e635', width: 10, labelPos: [1400, 175], label: 'Core Timeline',
      p0: [1400, 1380], p1: [1370, 960], p2: [1430, 560], p3: [1400, 245]
    },
    'Animation': {
      color: '#10b981', width: 9, labelPos: [305, 315], label: 'Animation',
      p0: [1385, 1080], p1: [1100, 920], p2: [790, 740], p3: [430, 470]
    },
    'Shorts & Specials': {
      color: '#d9f99d', width: 6.5, labelPos: [405, 1065], label: 'Shorts & Specials',
      p0: [1382, 1290], p1: [1150, 1210], p2: [900, 1190], p3: [610, 1070]
    },
    'LEGO & Crossovers': {
      color: '#2dd4bf', width: 6, labelPos: [2230, 520], label: 'LEGO & Crossovers',
      p0: [1416, 980], p1: [1680, 810], p2: [1950, 680], p3: [2190, 600]
    },
    'Documentaries & Extras': {
      color: '#34d399', width: 6, labelPos: [2385, 1055], label: 'Documentaries & Extras',
      p0: [1418, 1240], p1: [1680, 1140], p2: [1950, 1130], p3: [2230, 1125]
    },
    'Legacy & Archive': {
      color: '#eab308', width: 8, labelPos: [1400, 1955], label: 'Legacy & Archive Roots',
      p0: [1400, 1480], p1: [1400, 1620], p2: [1400, 1740], p3: [1400, 1860]
    }
  };

  function bezierPoint(p0, p1, p2, p3, t) {
    const u = 1 - t;
    return [
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]
    ];
  }

  function bezierNormal(p0, p1, p2, p3, t) {
    const u = 1 - t;
    const dx = 3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]);
    const dy = 3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]);
    const len = Math.hypot(dx, dy) || 1;
    return [-dy / len, dx / len];
  }

  const items = Array.isArray(window.MARVEL_DATA) ? window.MARVEL_DATA : (typeof MARVEL_DATA !== 'undefined' ? MARVEL_DATA : []);
  const itemsById = new Map(items.map(it => [it.id, it]));

  let watchedSet = new Set();
  let watchingSet = new Set();
  let skippedSet = new Set();
  let activeBranch = 'all';
  let activeStatus = 'all';
  let essentialOnly = false;
  let searchQuery = '';
  let activeModalId = null;

  // Pan & zoom state
  let scale = 0.55;
  let panX = 0;
  let panY = 0;
  let isPanning = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let panStartX = 0;
  let panStartY = 0;

  const yggViewport = document.getElementById('yggViewport');
  const yggWorld = document.getElementById('yggWorld');
  const yggTreeSvg = document.getElementById('yggTreeSvg');
  const yggLabelsLayer = document.getElementById('yggLabelsLayer');
  const yggLeavesLayer = document.getElementById('yggLeavesLayer');
  const yggMatchCount = document.getElementById('yggMatchCount');
  const yggWatchedCount = document.getElementById('yggWatchedCount');
  const yggZoomReadout = document.getElementById('yggZoomReadout');
  const yggSearchInput = document.getElementById('yggSearchInput');
  const yggClearSearch = document.getElementById('yggClearSearch');
  const yggEssentialBtn = document.getElementById('yggEssentialBtn');

  const yggTooltip = document.getElementById('yggTooltip');
  const yggTtImg = document.getElementById('yggTtImg');
  const yggTtBranch = document.getElementById('yggTtBranch');
  const yggTtTitle = document.getElementById('yggTtTitle');
  const yggTtMeta = document.getElementById('yggTtMeta');
  const yggTtStatus = document.getElementById('yggTtStatus');

  const yggDetailModal = document.getElementById('yggDetailModal');
  const yggModalBg = document.getElementById('yggModalBg');
  const yggModalPoster = document.getElementById('yggModalPoster');
  const yggModalBadge = document.getElementById('yggModalBadge');
  const yggModalTitle = document.getElementById('yggModalTitle');
  const yggModalMeta = document.getElementById('yggModalMeta');
  const yggModalDesc = document.getElementById('yggModalDesc');
  const yggModalClose = document.getElementById('yggModalClose');
  const yggActWatched = document.getElementById('yggActWatched');
  const yggActWatching = document.getElementById('yggActWatching');
  const yggActSkip = document.getElementById('yggActSkip');
  const yggActLink = document.getElementById('yggActLink');

  function loadStorage() {
    try {
      watchedSet = new Set(JSON.parse(localStorage.getItem(STORAGE_KEY_WATCHED) || '[]').map(Number));
      watchingSet = new Set(JSON.parse(localStorage.getItem(STORAGE_KEY_WATCHING) || '[]').map(Number));
      skippedSet = new Set(JSON.parse(localStorage.getItem(STORAGE_KEY_SKIPPED) || '[]').map(Number));
    } catch (e) {}
  }

  function saveStorage() {
    try {
      localStorage.setItem(STORAGE_KEY_WATCHED, JSON.stringify([...watchedSet]));
      localStorage.setItem(STORAGE_KEY_WATCHING, JSON.stringify([...watchingSet]));
      localStorage.setItem(STORAGE_KEY_SKIPPED, JSON.stringify([...skippedSet]));
    } catch (e) {}
  }

  function getLocalTodayIso() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }

  function isUnreleased(it) {
    const d = it.watchable_from_date || it.release_date || '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return true;
    return d > getLocalTodayIso();
  }

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function applyTransform() {
    yggWorld.style.transform = `translate3d(${panX.toFixed(1)}px, ${panY.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
    if (yggZoomReadout) yggZoomReadout.textContent = `${Math.round(scale * 100)}%`;
  }

  function fitTree() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const padTop = vw <= 900 ? 140 : 120;
    const padBottom = 46;
    const usableH = Math.max(260, vh - padTop - padBottom);
    scale = Math.min((vw - 36) / WORLD_W, usableH / WORLD_H, 0.92);
    scale = Math.max(0.22, scale);
    panX = (vw - WORLD_W * scale) / 2;
    panY = padTop + (usableH - WORLD_H * scale) / 2;
    applyTransform();
  }

  function zoomAt(clientX, clientY, factor) {
    const newScale = Math.max(0.22, Math.min(2.4, scale * factor));
    const ratio = newScale / scale;
    panX = clientX - (clientX - panX) * ratio;
    panY = clientY - (clientY - panY) * ratio;
    scale = newScale;
    applyTransform();
  }

  // Deterministic organic layout of all 303 leaves around the Yggdrasil branches
  function buildTree() {
    const svgParts = [];
    // Soft SVG glow filter
    svgParts.push(`
      <defs>
        <filter id="yggGlow" x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="5" result="blur"/>
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <linearGradient id="trunkGrad" x1="50%" y1="100%" x2="50%" y2="0%">
          <stop offset="0%" stop-color="#ca8a04"/>
          <stop offset="28%" stop-color="#059669"/>
          <stop offset="68%" stop-color="#84cc16"/>
          <stop offset="100%" stop-color="#ecfccb"/>
        </linearGradient>
      </defs>
    `);

    // Subtle cosmic orbit rings behind the canopy
    svgParts.push('<circle cx="1400" cy="780" r="680" fill="none" stroke="#84cc16" stroke-opacity="0.06" stroke-width="2" stroke-dasharray="8 14"/>');
    svgParts.push('<circle cx="1400" cy="780" r="460" fill="none" stroke="#10b981" stroke-opacity="0.08" stroke-width="1.5"/>');

    // Braided Loki Yggdrasil Heartwood Trunk
    svgParts.push('<g filter="url(#yggGlow)" fill="none" stroke-linecap="round">');
    svgParts.push('<path d="M 1365 1560 C 1345 1290, 1435 1040, 1380 760 C 1350 560, 1390 410, 1400 245" stroke="url(#trunkGrad)" stroke-width="22" opacity="0.9"/>');
    svgParts.push('<path d="M 1435 1560 C 1455 1290, 1365 1040, 1420 760 C 1450 560, 1410 410, 1400 245" stroke="url(#trunkGrad)" stroke-width="18" opacity="0.72"/>');
    svgParts.push('<path d="M 1400 1560 C 1415 1250, 1385 950, 1400 245" stroke="#ecfccb" stroke-width="6" opacity="0.65"/>');

    // Sweeping Gnarled Base Roots (visual tree foundation)
    const rootCurves = [
      'M 1365 1510 C 1220 1560, 960 1630, 650 1760',
      'M 1378 1530 C 1260 1620, 1080 1720, 880 1830',
      'M 1435 1510 C 1580 1560, 1840 1630, 2150 1760',
      'M 1422 1530 C 1540 1620, 1720 1720, 1920 1830',
      'M 1400 1540 C 1390 1680, 1410 1760, 1400 1890'
    ];
    rootCurves.forEach((d, i) => {
      svgParts.push(`<path d="${d}" stroke="#ca8a04" stroke-width="${12 - i * 1.1}" opacity="0.46"/>`);
    });
    svgParts.push('</g>');

    // Major Universe / Section Boughs
    const labelsHtml = [];
    const byBranch = new Map();
    items.forEach(it => {
      if (!byBranch.has(it.category)) byBranch.set(it.category, []);
      byBranch.get(it.category).push(it);
    });

    svgParts.push('<g filter="url(#yggGlow)" fill="none" stroke-linecap="round">');
    Object.entries(BRANCH_PATHS).forEach(([name, bp]) => {
      const { p0, p1, p2, p3, color, width, label, labelPos } = bp;
      svgParts.push(`<path d="M ${p0[0]} ${p0[1]} C ${p1[0]} ${p1[1]}, ${p2[0]} ${p2[1]}, ${p3[0]} ${p3[1]}" stroke="${color}" stroke-width="${width}" opacity="0.62"/>`);
      const count = (byBranch.get(name) || []).length;
      labelsHtml.push(`<div class="ygg-branch-label" style="left:${labelPos[0]}px;top:${labelPos[1]}px;--bc:${color};">${escapeHtml(label)}<small>${count}</small></div>`);
    });
    svgParts.push('</g>');

    // Place every single one of the 303 movie/series leaves along its branch with twigs!
    const leafHtml = [];
    const twigParts = [];

    byBranch.forEach((list, branchName) => {
      const bp = BRANCH_PATHS[branchName] || BRANCH_PATHS['Core Timeline'];
      const n = list.length;

      list.forEach((it, idx) => {
        let x, y, sx, sy;

        if (branchName === 'Core Timeline') {
          // Dense lush double-sided crown canopy wrapping the central trunk
          const t = 0.06 + (idx / Math.max(1, n - 1)) * 0.9;
          [sx, sy] = bezierPoint(bp.p0, bp.p1, bp.p2, bp.p3, t);
          const side = idx % 2 === 0 ? -1 : 1;
          const rowBand = (idx % 12) / 11;
          const spread = 56 + rowBand * 320 * Math.sin(t * Math.PI * 0.9 + 0.18);
          x = sx + side * spread;
          y = sy + Math.sin(idx * 1.9) * 16;
        } else if (branchName === 'Animation') {
          // Sweeping lush emerald canopy on the left
          const t = 0.12 + (idx / Math.max(1, n - 1)) * 0.88;
          [sx, sy] = bezierPoint(bp.p0, bp.p1, bp.p2, bp.p3, t);
          const [nx, ny] = bezierNormal(bp.p0, bp.p1, bp.p2, bp.p3, t);
          const layer = ((idx % 9) - 4) * 52;
          const jitter = Math.sin(idx * 2.3) * 18;
          x = sx + nx * layer + jitter;
          y = sy + ny * layer + Math.cos(idx * 1.7) * 18;
        } else if (branchName === 'Legacy & Archive') {
          // Sprawling underground golden roots fanning left and right
          const side = idx % 2 === 0 ? -1 : 1;
          const rank = Math.floor(idx / 2);
          const frac = rank / Math.max(1, Math.ceil(n / 2) - 1);
          sx = 1400 + side * (20 + frac * 110);
          sy = 1525 + frac * 80;
          const spreadX = 110 + frac * 680;
          const spreadY = 1570 + frac * 255 + Math.sin(rank * 1.8) * 32;
          x = 1400 + side * spreadX;
          y = spreadY;
        } else {
          // Clean fan clusters along Shorts, LEGO, and Documentaries boughs
          const t = 0.18 + (idx / Math.max(1, n - 1)) * 0.82;
          [sx, sy] = bezierPoint(bp.p0, bp.p1, bp.p2, bp.p3, t);
          const [nx, ny] = bezierNormal(bp.p0, bp.p1, bp.p2, bp.p3, t);
          const side = idx % 2 === 0 ? -1 : 1;
          const dist = 54 + (idx % 4) * 52;
          x = sx + nx * side * dist;
          y = sy + ny * side * dist;
        }

        // Curved twig connecting branch spine straight to the leaf gem
        const mx = (sx + x) / 2;
        const my = (sy + y) / 2 - 8;
        twigParts.push(`<path class="ygg-twig" data-id="${it.id}" data-branch="${escapeHtml(branchName)}" d="M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}" fill="none" stroke="${bp.color}" stroke-opacity="0.28" stroke-width="1.35"/>`);

        const essCls = ESSENTIAL_IDS.has(it.id) ? ' is-essential' : '';
        leafHtml.push(
          `<button type="button" class="ygg-leaf${essCls}" data-id="${it.id}" data-branch="${escapeHtml(branchName)}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;" aria-label="${escapeHtml(it.title)} (${it.year})">
            <img class="ygg-leaf-img" src="/${it.poster_portrait}?${ASSET_VERSION}" alt="" width="40" height="40" loading="lazy" decoding="async" />
          </button>`
        );
      });
    });

    svgParts.push(`<g class="ygg-twigs-group">${twigParts.join('')}</g>`);
    yggTreeSvg.innerHTML = svgParts.join('');
    yggLabelsLayer.innerHTML = labelsHtml.join('');
    yggLeavesLayer.innerHTML = leafHtml.join('');
  }

  function applyFiltersAndState() {
    const q = searchQuery.trim().toLowerCase();
    let matched = 0;

    yggLeavesLayer.querySelectorAll('.ygg-leaf').forEach(leaf => {
      const id = parseInt(leaf.dataset.id, 10);
      const it = itemsById.get(id);
      if (!it) return;

      const watched = watchedSet.has(id);
      const watching = watchingSet.has(id);
      const skipped = skippedSet.has(id);
      leaf.classList.toggle('is-watched', watched);
      leaf.classList.toggle('is-watching', watching);
      leaf.classList.toggle('is-skipped', skipped);

      let show = true;
      if (activeBranch !== 'all' && it.category !== activeBranch) show = false;
      if (show && essentialOnly && !ESSENTIAL_IDS.has(id)) show = false;
      if (show && activeStatus === 'watched' && !watched) show = false;
      if (show && activeStatus === 'watching' && !watching) show = false;
      if (show && activeStatus === 'skipped' && !skipped) show = false;
      if (show && activeStatus === 'remaining' && (watched || skipped)) show = false;
      if (show && q) {
        const hay = `${it.title} ${it.year} ${it.category} ${it.description || ''}`.toLowerCase();
        if (!hay.includes(q)) show = false;
      }

      leaf.classList.toggle('is-dimmed', !show);
      if (show) matched++;
    });

    yggMatchCount.textContent = matched;
    yggWatchedCount.textContent = items.filter(it => watchedSet.has(it.id)).length;
  }

  function showTooltip(leaf, e) {
    const it = itemsById.get(parseInt(leaf.dataset.id, 10));
    if (!it) return;
    yggTtImg.src = `/${it.poster_portrait}?${ASSET_VERSION}`;
    yggTtBranch.textContent = `${it.category}${ESSENTIAL_IDS.has(it.id) ? ' · ESSENTIAL' : ''}`;
    yggTtTitle.textContent = it.title;
    yggTtMeta.textContent = `${it.year} · ${it.watch_time || `${it.runtime_mins}m`} · ${it.rating}`;
    yggTtStatus.textContent = watchedSet.has(it.id) ? 'Watched' : (watchingSet.has(it.id) ? 'Watching' : (skippedSet.has(it.id) ? 'Skipped' : 'Click for full details'));
    yggTooltip.hidden = false;
    moveTooltip(e);
  }

  function moveTooltip(e) {
    if (yggTooltip.hidden) return;
    let x = e.clientX + 18;
    let y = e.clientY + 14;
    if (x + 276 > window.innerWidth) x = e.clientX - 284;
    if (y + 104 > window.innerHeight) y = e.clientY - 108;
    yggTooltip.style.left = `${Math.max(12, x)}px`;
    yggTooltip.style.top = `${Math.max(12, y)}px`;
  }

  function openModal(id) {
    const it = itemsById.get(id);
    if (!it) return;
    activeModalId = id;
    yggModalBg.src = `/${it.poster_landscape}?${ASSET_VERSION}`;
    yggModalPoster.src = `/${it.poster_portrait}?${ASSET_VERSION}`;
    yggModalBadge.textContent = `${it.category}${ESSENTIAL_IDS.has(it.id) ? ' · ESSENTIAL' : ''}`;
    yggModalTitle.textContent = it.title;
    yggModalMeta.textContent = `${it.release_date} · ${it.watch_time || `${it.runtime_mins}m`}${it.episodes ? ` (${it.episodes} eps)` : ''} · ${it.rating}`;
    yggModalDesc.textContent = it.description || '';
    yggActLink.href = it.trailer || it.official_url || 'https://www.marvel.com/';
    yggActLink.textContent = it.trailer ? 'Watch Trailer' : 'Official Page';
    syncModalButtons(it);
    yggDetailModal.classList.add('open');
    yggDetailModal.setAttribute('aria-hidden', 'false');
  }

  function syncModalButtons(it) {
    const locked = isUnreleased(it);
    yggActWatched.disabled = locked;
    yggActWatching.disabled = locked;
    yggActWatched.classList.toggle('is-active', watchedSet.has(it.id));
    yggActWatching.classList.toggle('is-active', watchingSet.has(it.id));
    yggActSkip.classList.toggle('is-active', skippedSet.has(it.id));
  }

  function closeModal() {
    yggDetailModal.classList.remove('open');
    yggDetailModal.setAttribute('aria-hidden', 'true');
    activeModalId = null;
  }

  function initSmokeTrail() {
    const canvas = document.getElementById('lokiSmokeCanvas');
    if (!canvas || !window.matchMedia) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let vw = window.innerWidth, vh = window.innerHeight;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      vw = window.innerWidth; vh = window.innerHeight;
      canvas.width = Math.floor(vw * dpr); canvas.height = Math.floor(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });
    const wisps = [];
    const pal = [[132, 204, 22], [34, 197, 94], [16, 185, 129]];
    let raf = null, lx = null, ly = null;
    const tick = () => {
      ctx.clearRect(0, 0, vw, vh);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = wisps.length - 1; i >= 0; i--) {
        const w = wisps[i];
        w.life -= w.decay;
        if (w.life <= 0) { wisps.splice(i, 1); continue; }
        w.x += w.vx; w.y += w.vy; w.r += 0.45;
        const a = Math.pow(w.life, 1.55) * 0.16;
        const g = ctx.createRadialGradient(w.x, w.y, 0, w.x, w.y, w.r);
        g.addColorStop(0, `rgba(${w.rgb}, ${a.toFixed(3)})`);
        g.addColorStop(1, `rgba(${w.rgb}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      raf = wisps.length > 0 ? requestAnimationFrame(tick) : null;
    };
    document.addEventListener('pointermove', e => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      if (lx !== null && Math.hypot(e.clientX - lx, e.clientY - ly) > 2) {
        const rgb = pal[Math.floor(Math.random() * pal.length)].join(',');
        wisps.push({ x: e.clientX, y: e.clientY, vx: (Math.random() - 0.5) * 0.5, vy: -0.3 - Math.random() * 0.35, r: 7 + Math.random() * 5, life: 1, decay: 0.025, rgb });
        if (wisps.length > 52) wisps.shift();
        if (!raf) raf = requestAnimationFrame(tick);
      }
      lx = e.clientX; ly = e.clientY;
    }, { passive: true });
  }

  function setupListeners() {
    // Drag-to-pan viewport
    yggViewport.addEventListener('pointerdown', e => {
      if (e.target.closest('.ygg-leaf')) return;
      isPanning = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      panStartX = panX;
      panStartY = panY;
      yggViewport.classList.add('is-panning');
      yggViewport.setPointerCapture(e.pointerId);
    });

    yggViewport.addEventListener('pointermove', e => {
      if (!isPanning) return;
      panX = panStartX + (e.clientX - dragStartX);
      panY = panStartY + (e.clientY - dragStartY);
      applyTransform();
    });

    const endPan = () => {
      isPanning = false;
      yggViewport.classList.remove('is-panning');
    };
    yggViewport.addEventListener('pointerup', endPan);
    yggViewport.addEventListener('pointercancel', endPan);

    // Smooth wheel zoom toward cursor
    yggViewport.addEventListener('wheel', e => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      zoomAt(e.clientX, e.clientY, factor);
    }, { passive: false });

    document.getElementById('yggZoomIn').addEventListener('click', () => zoomAt(window.innerWidth / 2, window.innerHeight / 2, 1.24));
    document.getElementById('yggZoomOut').addEventListener('click', () => zoomAt(window.innerWidth / 2, window.innerHeight / 2, 0.8));
    document.getElementById('yggZoomFit').addEventListener('click', fitTree);

    // Leaf hover & click
    yggLeavesLayer.addEventListener('mouseover', e => {
      const leaf = e.target.closest('.ygg-leaf');
      if (leaf && !leaf.classList.contains('is-dimmed')) showTooltip(leaf, e);
    });
    yggLeavesLayer.addEventListener('mousemove', moveTooltip);
    yggLeavesLayer.addEventListener('mouseout', e => {
      if (e.target.closest('.ygg-leaf')) yggTooltip.hidden = true;
    });
    yggLeavesLayer.addEventListener('click', e => {
      const leaf = e.target.closest('.ygg-leaf');
      if (!leaf || leaf.classList.contains('is-dimmed')) return;
      yggTooltip.hidden = true;
      openModal(parseInt(leaf.dataset.id, 10));
    });

    // Filters
    document.getElementById('yggBranchFilters').addEventListener('click', e => {
      const btn = e.target.closest('.ygg-chip');
      if (!btn) return;
      activeBranch = btn.dataset.branch;
      document.querySelectorAll('#yggBranchFilters .ygg-chip').forEach(b => b.classList.toggle('active', b === btn));
      applyFiltersAndState();
    });

    document.getElementById('yggStatusFilters').addEventListener('click', e => {
      const btn = e.target.closest('.ygg-chip');
      if (!btn) return;
      activeStatus = btn.dataset.status;
      document.querySelectorAll('#yggStatusFilters .ygg-chip').forEach(b => b.classList.toggle('active', b === btn));
      applyFiltersAndState();
    });

    yggEssentialBtn.addEventListener('click', () => {
      essentialOnly = !essentialOnly;
      yggEssentialBtn.classList.toggle('active', essentialOnly);
      yggEssentialBtn.setAttribute('aria-pressed', essentialOnly ? 'true' : 'false');
      applyFiltersAndState();
    });

    let timer = null;
    yggSearchInput.addEventListener('input', () => {
      searchQuery = yggSearchInput.value;
      yggClearSearch.hidden = !searchQuery;
      if (timer) clearTimeout(timer);
      timer = setTimeout(applyFiltersAndState, 60);
    });
    yggClearSearch.addEventListener('click', () => {
      yggSearchInput.value = ''; searchQuery = ''; yggClearSearch.hidden = true;
      applyFiltersAndState();
    });

    // Modal state sync
    yggActWatched.addEventListener('click', () => {
      if (!activeModalId) return;
      const it = itemsById.get(activeModalId);
      if (!it || isUnreleased(it)) return;
      if (watchedSet.has(it.id)) watchedSet.delete(it.id);
      else { watchedSet.add(it.id); watchingSet.delete(it.id); skippedSet.delete(it.id); }
      saveStorage(); syncModalButtons(it); applyFiltersAndState();
    });
    yggActWatching.addEventListener('click', () => {
      if (!activeModalId) return;
      const it = itemsById.get(activeModalId);
      if (!it || isUnreleased(it)) return;
      if (watchingSet.has(it.id)) watchingSet.delete(it.id);
      else { watchingSet.add(it.id); watchedSet.delete(it.id); skippedSet.delete(it.id); }
      saveStorage(); syncModalButtons(it); applyFiltersAndState();
    });
    yggActSkip.addEventListener('click', () => {
      if (!activeModalId) return;
      const it = itemsById.get(activeModalId);
      if (!it) return;
      if (skippedSet.has(it.id)) skippedSet.delete(it.id);
      else { skippedSet.add(it.id); watchedSet.delete(it.id); watchingSet.delete(it.id); }
      saveStorage(); syncModalButtons(it); applyFiltersAndState();
    });

    yggModalClose.addEventListener('click', closeModal);
    yggDetailModal.addEventListener('click', e => { if (e.target === yggDetailModal) closeModal(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
    window.addEventListener('resize', fitTree, { passive: true });
  }

  loadStorage();
  buildTree();
  applyFiltersAndState();
  fitTree();
  setupListeners();
  initSmokeTrail();
})();
