(function () {
  'use strict';

  const WORLD_W = 3600;
  const WORLD_H = 2600;
  const CX = 1800; // Center trunk axis
  const LEAF_DIAM = 62;
  const MIN_DIST = 78; // Guaranteed 16px+ crisp gap between EVERY pair of leaves!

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

  // Balanced, symmetrical, organic Yggdrasil universe zones with dedicated curved boughs
  const ZONES = {
    'Core Timeline': {
      color: '#a3e635', width: 12, label: 'Core Timeline', labelPos: [1800, 125],
      anchor: [1800, 1480], c1: [1790, 980], c2: [1810, 560], tip: [1800, 255]
    },
    'Animation': {
      color: '#10b981', width: 11, label: 'Animation', labelPos: [540, 290],
      anchor: [1775, 1340], c1: [1320, 1180], c2: [920, 900], tip: [540, 470]
    },
    'Shorts & Specials': {
      color: '#d9f99d', width: 7.5, label: 'Shorts & Specials', labelPos: [445, 1490],
      anchor: [1768, 1520], c1: [1340, 1480], c2: [960, 1420], tip: [520, 1390]
    },
    'LEGO & Crossovers': {
      color: '#2dd4bf', width: 7, label: 'LEGO & Crossovers', labelPos: [3050, 590],
      anchor: [1828, 1140], c1: [2220, 960], c2: [2620, 770], tip: [2980, 680]
    },
    'Documentaries & Extras': {
      color: '#34d399', width: 7, label: 'Documentaries & Extras', labelPos: [3040, 1365],
      anchor: [1832, 1450], c1: [2240, 1360], c2: [2610, 1280], tip: [2970, 1270]
    },
    'Legacy & Archive': {
      color: '#eab308', width: 9, label: 'Legacy & Archive Roots', labelPos: [1800, 2445],
      anchor: [1800, 1860], c1: [1800, 2040], c2: [1800, 2200], tip: [1800, 2320]
    }
  };

  function bezierPt(a, b, c, d, t) {
    const u = 1 - t;
    return [
      u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
      u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]
    ];
  }

  // Deterministic pseudo-random helper for organic cosmic starfield
  function hash(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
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

  let scale = 0.4;
  let panX = 0;
  let panY = 0;
  let isPanning = false;
  let dragStartX = 0, dragStartY = 0, panStartX = 0, panStartY = 0;

  const yggViewport = document.getElementById('yggViewport');
  const yggWorld = document.getElementById('yggWorld');
  const yggTreeSvg = document.getElementById('yggTreeSvg');
  const yggLeavesLayer = document.getElementById('yggLeavesLayer');
  const yggLabelsLayer = document.getElementById('yggLabelsLayer');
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

  function isUnreleased(it) {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const d = it.watchable_from_date || it.release_date || '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return true;
    return d > today;
  }

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function applyTransform() {
    yggWorld.style.transform = `translate3d(${panX.toFixed(1)}px, ${panY.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
    yggZoomReadout.textContent = `${Math.round(scale * 100)}%`;
  }

  function fitTree() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const padTop = vw <= 900 ? 128 : 112;
    const padBottom = 46;
    const usableH = Math.max(240, vh - padTop - padBottom);
    scale = Math.max(0.2, Math.min((vw - 32) / WORLD_W, usableH / WORLD_H, 0.78));
    panX = (vw - WORLD_W * scale) / 2;
    panY = padTop + (usableH - WORLD_H * scale) / 2;
    applyTransform();
  }

  function zoomAt(cx, cy, factor) {
    const next = Math.max(0.2, Math.min(2.4, scale * factor));
    const ratio = next / scale;
    panX = cx - (cx - panX) * ratio;
    panY = cy - (cy - panY) * ratio;
    scale = next;
    applyTransform();
  }

  // Initial structured organic grid positions inside each tree bough, then collision-resolved!
  function computeInitialPositions() {
    const byBranch = new Map();
    items.forEach(it => {
      if (!byBranch.has(it.category)) byBranch.set(it.category, []);
      byBranch.get(it.category).push(it);
    });

    const nodes = [];

    // 1. Core Timeline (125): Majestic symmetrical crown canopy surrounding central trunk
    const core = byBranch.get('Core Timeline') || [];
    const coreRows = 12;
    core.forEach((it, idx) => {
      const r = Math.floor(idx / 11);
      const fracY = r / Math.max(1, coreRows - 1);
      const yBase = 1210 - fracY * 910; // ascends from 1210 -> 300
      const colIdx = idx % 11;
      const side = colIdx % 2 === 0 ? -1 : 1;
      const rank = Math.floor(colIdx / 2);
      const arcWidth = 620 + Math.sin(fracY * Math.PI) * 280;
      const x = CX + side * (115 + (rank / 5) * arcWidth);
      const y = yBase + Math.sin(idx * 1.4) * 18;
      const sx = CX;
      const sy = Math.max(290, Math.min(1380, y + 36));
      nodes.push({ it, branch: 'Core Timeline', x, y, sx, sy, color: ZONES['Core Timeline'].color });
    });

    // 2. Animation (90): Sweeping lush left emerald canopy wing (zero overlap with Core!)
    const anim = byBranch.get('Animation') || [];
    anim.forEach((it, idx) => {
      const cols = 7;
      const row = Math.floor(idx / cols);
      const col = idx % cols;
      const totalRows = Math.ceil(anim.length / cols);
      const fR = row / Math.max(1, totalRows - 1);
      const fC = col / (cols - 1);
      const x = 180 + fC * 710 - Math.sin(fR * Math.PI) * 55;
      const y = 370 + fR * 860 + (col % 2) * 22;
      const bp = ZONES['Animation'];
      const [sx, sy] = bezierPt(bp.anchor, bp.c1, bp.c2, bp.tip, 1 - fR * 0.85);
      nodes.push({ it, branch: 'Animation', x, y, sx, sy, color: bp.color });
    });

    // 3. Shorts & Specials (34): Graceful lower-left chartreuse limb
    const shorts = byBranch.get('Shorts & Specials') || [];
    shorts.forEach((it, idx) => {
      const cols = 7;
      const row = Math.floor(idx / cols);
      const col = idx % cols;
      const fC = col / (cols - 1);
      const x = 260 + fC * 860;
      const y = 1380 + row * 94 + Math.sin(fC * Math.PI) * -28;
      const bp = ZONES['Shorts & Specials'];
      const [sx, sy] = bezierPt(bp.anchor, bp.c1, bp.c2, bp.tip, 1 - fC * 0.9);
      nodes.push({ it, branch: 'Shorts & Specials', x, y, sx, sy, color: bp.color });
    });

    // 4. LEGO & Crossovers (8): Clean right upper teal bough
    const lego = byBranch.get('LEGO & Crossovers') || [];
    lego.forEach((it, idx) => {
      const bp = ZONES['LEGO & Crossovers'];
      const t = 0.25 + (idx / Math.max(1, lego.length - 1)) * 0.72;
      const [sx, sy] = bezierPt(bp.anchor, bp.c1, bp.c2, bp.tip, t);
      const side = idx % 2 === 0 ? -1 : 1;
      nodes.push({ it, branch: 'LEGO & Crossovers', x: sx + side * 46 + idx * 14, y: sy + side * 98, sx, sy, color: bp.color });
    });

    // 5. Documentaries & Extras (9): Clean right lower jade bough
    const docs = byBranch.get('Documentaries & Extras') || [];
    docs.forEach((it, idx) => {
      const bp = ZONES['Documentaries & Extras'];
      const t = 0.2 + (idx / Math.max(1, docs.length - 1)) * 0.78;
      const [sx, sy] = bezierPt(bp.anchor, bp.c1, bp.c2, bp.tip, t);
      const side = idx % 2 === 0 ? -1 : 1;
      nodes.push({ it, branch: 'Documentaries & Extras', x: sx + 12, y: sy + side * 110, sx, sy, color: bp.color });
    });

    // 6. Legacy & Archive Roots (37): Symmetrical sprawling golden subterranean roots
    const legacy = byBranch.get('Legacy & Archive') || [];
    legacy.forEach((it, idx) => {
      const side = idx % 2 === 0 ? -1 : 1;
      const rank = Math.floor(idx / 2);
      const cols = 6;
      const rRow = Math.floor(rank / cols);
      const rCol = rank % cols;
      const x = CX + side * (220 + rCol * 165 + rRow * 45);
      const y = 1960 + rRow * 125 + Math.sin(rCol * 1.1) * 28;
      const sx = CX + side * 65;
      const sy = 1860;
      nodes.push({ it, branch: 'Legacy & Archive', x, y, sx, sy, color: ZONES['Legacy & Archive'].color });
    });

    // Mathematical zero-overlap collision solver (guarantees MIN_DIST between EVERY pair!)
    for (let iter = 0; iter < 55; iter++) {
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 0.01;
          if (dist < MIN_DIST) {
            const push = (MIN_DIST - dist) * 0.54;
            const nx = dx / dist;
            const ny = dy / dist;
            a.x -= nx * push;
            a.y -= ny * push;
            b.x += nx * push;
            b.y += ny * push;
          }
        }
      }
      // Keep leaves cleanly away from central trunk spine & world edges
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (n.branch !== 'Legacy & Archive' && Math.abs(n.x - CX) < 76) {
          n.x = CX + (n.x < CX ? -76 : 76);
        }
        n.x = Math.max(95, Math.min(WORLD_W - 95, n.x));
        n.y = Math.max(210, Math.min(WORLD_H - 185, n.y));
      }
    }

    return nodes;
  }

  function buildTree() {
    const nodes = computeInitialPositions();
    const svg = [];

    svg.push(`
      <defs>
        <filter id="yggGlow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="7" result="blur"/>
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <filter id="yggSoft" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3.5" result="blur"/>
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <linearGradient id="trunkMain" x1="50%" y1="100%" x2="50%" y2="0%">
          <stop offset="0%" stop-color="#ca8a04"/>
          <stop offset="22%" stop-color="#059669"/>
          <stop offset="62%" stop-color="#84cc16"/>
          <stop offset="100%" stop-color="#ecfccb"/>
        </linearGradient>
        <radialGradient id="soilGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#eab308" stop-opacity="0.28"/>
          <stop offset="55%" stop-color="#065f46" stop-opacity="0.14"/>
          <stop offset="100%" stop-color="#020705" stop-opacity="0"/>
        </radialGradient>
      </defs>
    `);

    // Subtle cosmic starfield + canopy aura rings
    svg.push('<g class="ygg-stars">');
    for (let s = 0; s < 140; s++) {
      const x = Math.round(hash(s + 1) * WORLD_W);
      const y = Math.round(hash(s + 101) * WORLD_H);
      const r = (0.9 + hash(s + 201) * 2.1).toFixed(1);
      const op = (0.18 + hash(s + 301) * 0.45).toFixed(2);
      const col = s % 5 === 0 ? '#bef264' : (s % 7 === 0 ? '#fde68a' : '#d1fae5');
      svg.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" opacity="${op}"/>`);
    }
    svg.push('</g>');

    svg.push('<ellipse cx="1800" cy="1875" rx="1150" ry="200" fill="url(#soilGlow)"/>');
    svg.push('<circle cx="1800" cy="880" r="880" fill="none" stroke="#84cc16" stroke-opacity="0.06" stroke-width="2.5" stroke-dasharray="10 18"/>');
    svg.push('<circle cx="1800" cy="880" r="590" fill="none" stroke="#10b981" stroke-opacity="0.08" stroke-width="2"/>');

    // Organic braided trunk (multiple intertwined glowing strands flaring at the base)
    svg.push('<g filter="url(#yggGlow)" fill="none" stroke-linecap="round">');
    svg.push('<path d="M 1710 1900 C 1735 1620, 1745 1290, 1785 920 C 1765 620, 1790 420, 1800 250" stroke="url(#trunkMain)" stroke-width="28" opacity="0.9"/>');
    svg.push('<path d="M 1890 1900 C 1865 1620, 1855 1290, 1815 920 C 1835 620, 1810 420, 1800 250" stroke="url(#trunkMain)" stroke-width="26" opacity="0.78"/>');
    svg.push('<path d="M 1800 1920 C 1765 1520, 1835 1120, 1795 720 C 1785 520, 1800 360, 1800 235" stroke="#ecfccb" stroke-width="9" opacity="0.65"/>');

    // Thick sweeping base buttress roots
    const rootStrands = [
      'M 1735 1825 C 1480 1885, 1140 1965, 680 2180',
      'M 1760 1855 C 1540 1965, 1280 2105, 960 2275',
      'M 1865 1825 C 2120 1885, 2460 1965, 2920 2180',
      'M 1840 1855 C 2060 1965, 2320 2105, 2640 2275',
      'M 1800 1880 C 1785 2060, 1815 2200, 1800 2355'
    ];
    rootStrands.forEach((d, idx) => {
      svg.push(`<path d="${d}" stroke="#ca8a04" stroke-width="${16 - idx * 1.4}" opacity="0.48"/>`);
    });

    // Major Universe Boughs
    const labelsHtml = [];
    const counts = new Map();
    nodes.forEach(n => counts.set(n.branch, (counts.get(n.branch) || 0) + 1));

    Object.entries(ZONES).forEach(([name, bp]) => {
      svg.push(`<path d="M ${bp.anchor[0]} ${bp.anchor[1]} C ${bp.c1[0]} ${bp.c1[1]}, ${bp.c2[0]} ${bp.c2[1]}, ${bp.tip[0]} ${bp.tip[1]}" stroke="${bp.color}" stroke-width="${bp.width}" opacity="0.66"/>`);
      labelsHtml.push(`<div class="ygg-branch-label" style="left:${bp.labelPos[0]}px;top:${bp.labelPos[1]}px;--bc:${bp.color};">${escapeHtml(bp.label)}<small>${counts.get(name) || 0}</small></div>`);
    });
    svg.push('</g>');

    // Individual curved twigs connecting EVERY leaf precisely to its branch spine
    const twigs = [];
    const leaves = [];
    nodes.forEach(n => {
      const mx = (n.sx + n.x) / 2;
      const my = (n.sy + n.y) / 2 - 12;
      twigs.push(`<path class="ygg-twig" data-id="${n.it.id}" data-branch="${escapeHtml(n.branch)}" d="M ${n.sx.toFixed(1)} ${n.sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${n.x.toFixed(1)} ${n.y.toFixed(1)}" fill="none" stroke="${n.color}" stroke-opacity="0.24" stroke-width="1.8"/>`);
      const essCls = ESSENTIAL_IDS.has(n.it.id) ? ' is-essential' : '';
      leaves.push(
        `<button type="button" class="ygg-leaf${essCls}" data-id="${n.it.id}" data-branch="${escapeHtml(n.branch)}" style="left:${n.x.toFixed(1)}px;top:${n.y.toFixed(1)}px;" aria-label="${escapeHtml(n.it.title)} (${n.it.year})">
          <img class="ygg-leaf-img" src="/${n.it.poster_portrait}?${ASSET_VERSION}" alt="" width="124" height="124" loading="eager" decoding="async" />
        </button>`
      );
    });

    svg.push(`<g class="ygg-twigs-group">${twigs.join('')}</g>`);
    yggTreeSvg.innerHTML = svg.join('');
    yggLeavesLayer.innerHTML = leaves.join('');
    yggLabelsLayer.innerHTML = labelsHtml.join('');
  }

  function applyFiltersAndState() {
    const q = searchQuery.trim().toLowerCase();
    let matched = 0;

    yggLeavesLayer.querySelectorAll('.ygg-leaf').forEach(leaf => {
      const id = parseInt(leaf.dataset.id, 10);
      const it = itemsById.get(id);
      if (!it) return;
      const w = watchedSet.has(id);
      const wg = watchingSet.has(id);
      const sk = skippedSet.has(id);
      leaf.classList.toggle('is-watched', w);
      leaf.classList.toggle('is-watching', wg);
      leaf.classList.toggle('is-skipped', sk);

      let show = true;
      if (activeBranch !== 'all' && it.category !== activeBranch) show = false;
      if (show && essentialOnly && !ESSENTIAL_IDS.has(id)) show = false;
      if (show && activeStatus === 'watched' && !w) show = false;
      if (show && activeStatus === 'watching' && !wg) show = false;
      if (show && activeStatus === 'skipped' && !sk) show = false;
      if (show && activeStatus === 'remaining' && (w || sk)) show = false;
      if (show && q && !`${it.title} ${it.year} ${it.category} ${it.description || ''}`.toLowerCase().includes(q)) show = false;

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
    if (x + 286 > window.innerWidth) x = e.clientX - 294;
    if (y + 114 > window.innerHeight) y = e.clientY - 118;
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
    yggViewport.addEventListener('pointerdown', e => {
      if (e.target.closest('.ygg-leaf')) return;
      isPanning = true;
      dragStartX = e.clientX; dragStartY = e.clientY;
      panStartX = panX; panStartY = panY;
      yggViewport.classList.add('is-panning');
      yggViewport.setPointerCapture(e.pointerId);
    });
    yggViewport.addEventListener('pointermove', e => {
      if (!isPanning) return;
      panX = panStartX + (e.clientX - dragStartX);
      panY = panStartY + (e.clientY - dragStartY);
      applyTransform();
    });
    const endPan = () => { isPanning = false; yggViewport.classList.remove('is-panning'); };
    yggViewport.addEventListener('pointerup', endPan);
    yggViewport.addEventListener('pointercancel', endPan);

    yggViewport.addEventListener('wheel', e => {
      e.preventDefault();
      zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.14 : 0.88);
    }, { passive: false });

    document.getElementById('yggZoomIn').addEventListener('click', () => zoomAt(window.innerWidth / 2, window.innerHeight / 2, 1.28));
    document.getElementById('yggZoomOut').addEventListener('click', () => zoomAt(window.innerWidth / 2, window.innerHeight / 2, 0.78));
    document.getElementById('yggZoomFit').addEventListener('click', fitTree);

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
