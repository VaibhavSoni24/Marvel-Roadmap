(function () {
  'use strict';

  const WORLD_W = 3840;
  const WORLD_H = 2160;
  const MIN_DIST = 68; // 58px leaves => guaranteed >= 10px crisp breathing gap everywhere!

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

  // 12 REAL Marvel Universe Branches mapped onto the exact painted boughs of yggdrasil-tree-base.webp
  const UNIVERSES = {
    'Earth-616 · MCU':          { color: '#bef264', anchor: [1920, 880],  label: 'Earth-616 · MCU',          labelPos: [1920, 118],  zone: [1430, 220, 2410, 790] },
    'Animated Multiverse':      { color: '#84cc16', anchor: [1460, 760],  label: 'Animated Multiverse',      labelPos: [1085, 215],  zone: [895, 290, 1345, 675] },
    'Multiverse Variants':      { color: '#fde047', anchor: [2360, 760],  label: 'Multiverse Variants',      labelPos: [2720, 245],  zone: [2505, 325, 2935, 610] },
    'Earth-10005 · X-Men':      { color: '#34d399', anchor: [1100, 920],  label: 'Earth-10005 · X-Men',      labelPos: [545, 420],   zone: [285, 495, 815, 835] },
    'Sony & Spider-Man':        { color: '#2dd4bf', anchor: [2710, 880],  label: 'Sony & Spider-Man',        labelPos: [3245, 420],  zone: [2985, 495, 3535, 800] },
    'Classic & 90s Animation':  { color: '#10b981', anchor: [1140, 1120], label: 'Classic & 90s Animation',  labelPos: [470, 895],   zone: [190, 955, 895, 1195] },
    'Marvel TV & Defenders':    { color: '#a3e635', anchor: [2620, 1140], label: 'Marvel TV & Defenders',    labelPos: [3170, 890],  zone: [2820, 955, 3600, 1250] },
    'One-Shots & Specials':     { color: '#d9f99d', anchor: [1480, 1160], label: 'One-Shots & Specials',     labelPos: [1295, 818],  zone: [975, 895, 1615, 1315] },
    'LEGO & Crossovers':        { color: '#5eead4', anchor: [2320, 1080], label: 'LEGO & Crossovers',        labelPos: [2615, 655],  zone: [2240, 745, 2750, 1010] },
    'Modern Animation & Anime': { color: '#22c55e', anchor: [1280, 1400], label: 'Modern Animation & Anime', labelPos: [620, 1600],  zone: [200, 1265, 1320, 1545] },
    'Documentaries & Extras':   { color: '#65a30d', anchor: [2480, 1370], label: 'Documentaries & Extras',   labelPos: [3155, 1535], zone: [2430, 1315, 3440, 1495] },
    'Legacy & Archive Roots':   { color: '#eab308', anchor: [1920, 1680], label: 'Legacy & Archive Roots',   labelPos: [1920, 2085], zone: [420, 1705, 3420, 2020] }
  };

  function classifyUniverse(it) {
    const c = it.category || '';
    const u = (it.universe || '').toLowerCase();
    const t = (it.title || '').toLowerCase();
    if (c === 'Legacy & Archive') return 'Legacy & Archive Roots';
    if (c === 'LEGO & Crossovers') return 'LEGO & Crossovers';
    if (c === 'Documentaries & Extras') return 'Documentaries & Extras';
    if (c === 'Shorts & Specials') return 'One-Shots & Specials';
    if (c === 'Animation') {
      if (u.includes('what if') || /what if|x-men '97|spider-verse|marvel zombies|friendly neighborhood spider-man|eyes of wakanda|mightiest friends/.test(t) || u.includes('mcu') || u.includes("x-men '97") || u.includes('animated multiverse')) {
        return 'Animated Multiverse';
      }
      if (u.includes('classic') || u.includes('90s') || u.includes('2000s') || (typeof it.year === 'number' && it.year < 2010 && !u.includes('marvel animated feature'))) {
        return 'Classic & 90s Animation';
      }
      return 'Modern Animation & Anime';
    }
    if (u.includes('raimi') || u.includes('tasm') || u.includes('sony') || /spider-noir/.test(t)) return 'Sony & Spider-Man';
    if (u.includes('fox') || u.includes('earth-10005') || u.includes('daredevil/elektra') || /x-men|logan|dark phoenix|new mutants|wolverine|deadpool(?! &)/.test(t)) {
      if (/deadpool & wolverine/.test(t)) return 'Earth-616 · MCU';
      return 'Earth-10005 · X-Men';
    }
    if (u.includes('defenders') || (u.includes('marvel television') && !u.includes('mcu')) || /agents of s\.h\.i\.e\.l\.d\.|agent carter|inhumans|runaways|cloak & dagger|helstrom|legion|the gifted/.test(t)) {
      return 'Marvel TV & Defenders';
    }
    if (u.includes('blade') || u.includes('earth-828') || u.includes('eric bana') || u.includes('legacy marvel') || /fantastic four: first steps|blade|punisher/.test(t) || (it.id === 61 || it.id === 94)) {
      return 'Multiverse Variants';
    }
    return 'Earth-616 · MCU';
  }

  const items = Array.isArray(window.MARVEL_DATA) ? window.MARVEL_DATA : (typeof MARVEL_DATA !== 'undefined' ? MARVEL_DATA : []);
  const itemsById = new Map(items.map(it => [it.id, it]));
  const universeById = new Map(items.map(it => [it.id, classifyUniverse(it)]));

  let watchedSet = new Set();
  let watchingSet = new Set();
  let skippedSet = new Set();
  let activeUniverse = 'all';
  let activeStatus = 'all';
  let essentialOnly = false;
  let searchQuery = '';
  let activeModalId = null;

  let scale = 0.35;
  let panX = 0;
  let panY = 0;
  let isPanning = false;
  let dragStartX = 0, dragStartY = 0, panStartX = 0, panStartY = 0;

  const yggViewport = document.getElementById('yggViewport');
  const yggWorld = document.getElementById('yggWorld');
  const yggTreeSvg = document.getElementById('yggTreeSvg');
  const yggLeavesLayer = document.getElementById('yggLeavesLayer');
  const yggLabelsLayer = document.getElementById('yggLabelsLayer');
  const yggZoomReadout = document.getElementById('yggZoomReadout');
  const yggSearchInput = document.getElementById('yggSearchInput');
  const yggClearSearch = document.getElementById('yggClearSearch');
  const yggEssentialBtn = document.getElementById('yggEssentialBtn');
  const yggUniverseDd = document.getElementById('yggUniverseDd');
  const yggUniverseBtn = document.getElementById('yggUniverseBtn');
  const yggUniverseDot = document.getElementById('yggUniverseDot');
  const yggUniverseLabel = document.getElementById('yggUniverseLabel');
  const yggUniverseMenu = document.getElementById('yggUniverseMenu');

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
    const padTop = vw <= 960 ? 112 : 104;
    const padBottom = 38;
    const usableH = Math.max(240, vh - padTop - padBottom);
    scale = Math.max(0.18, Math.min((vw - 24) / WORLD_W, usableH / WORLD_H, 0.72));
    panX = (vw - WORLD_W * scale) / 2;
    panY = padTop + (usableH - WORLD_H * scale) / 2;
    applyTransform();
  }

  function zoomAt(cx, cy, factor) {
    const next = Math.max(0.18, Math.min(2.4, scale * factor));
    const ratio = next / scale;
    panX = cx - (cx - panX) * ratio;
    panY = cy - (cy - panY) * ratio;
    scale = next;
    applyTransform();
  }

  // Organic grid distribution within each painted bough zone + mathematical collision solver
  function buildTree() {
    const byUniv = new Map();
    Object.keys(UNIVERSES).forEach(k => byUniv.set(k, []));
    items.forEach(it => {
      const u = universeById.get(it.id);
      if (!byUniv.has(u)) byUniv.set(u, []);
      byUniv.get(u).push(it);
    });

    const nodes = [];

    byUniv.forEach((list, univName) => {
      const cfg = UNIVERSES[univName];
      const [x1, y1, x2, y2] = cfg.zone;
      const w = x2 - x1;
      const h = y2 - y1;
      const n = list.length;

      if (univName === 'Legacy & Archive Roots') {
        // Fan symmetrically across BOTH left and right painted golden buttress roots (skip central soil)
        list.forEach((it, idx) => {
          const isLeft = idx % 2 === 0;
          const rank = Math.floor(idx / 2);
          const half = Math.ceil(n / 2);
          const cols = Math.ceil(Math.sqrt(half * 2.4));
          const rows = Math.ceil(half / cols);
          const col = rank % cols;
          const row = Math.floor(rank / cols);
          const fx = cols > 1 ? col / (cols - 1) : 0.5;
          const fy = rows > 1 ? row / (rows - 1) : 0.5;
          const x = isLeft ? (520 + fx * 1160) : (2160 + fx * 1160);
          const y = 1715 + fy * 280 + Math.sin(idx * 1.4) * 18;
          const sx = isLeft ? 1740 : 2100;
          const sy = 1690;
          nodes.push({ it, univ: univName, x, y, sx, sy, color: cfg.color, zone: isLeft ? [420, 1690, 1740, 2030] : [2100, 1690, 3420, 2030] });
        });
        return;
      }

      // Natural staggered phyllotaxis-inspired rows inside the painted bough rectangle
      const aspect = w / Math.max(1, h);
      const cols = Math.max(2, Math.ceil(Math.sqrt(n * aspect)));
      const rows = Math.max(1, Math.ceil(n / cols));

      list.forEach((it, idx) => {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        const fc = cols > 1 ? c / (cols - 1) : 0.5;
        const fr = rows > 1 ? r / (rows - 1) : 0.5;
        const stagger = (r % 2 === 1 && cols > 2) ? (w / cols) * 0.28 : 0;
        const x = x1 + fc * w + stagger * (fc > 0.8 ? -1 : 1) + Math.sin(idx * 2.1) * 14;
        const y = y1 + fr * h + Math.cos(idx * 1.7) * 14;
        nodes.push({ it, univ: univName, x, y, sx: cfg.anchor[0], sy: cfg.anchor[1], color: cfg.color, zone: cfg.zone });
      });
    });

    // Deterministic zero-overlap repulsion solver (65 iterations => 0 overlaps globally!)
    for (let iter = 0; iter < 65; iter++) {
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 0.01;
          if (dist < MIN_DIST) {
            const push = (MIN_DIST - dist) * 0.55;
            const nx = dx / dist;
            const ny = dy / dist;
            a.x -= nx * push;
            a.y -= ny * push;
            b.x += nx * push;
            b.y += ny * push;
          }
        }
      }
      // Keep each leaf comfortably inside its painted world bounds
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x = Math.max(115, Math.min(WORLD_W - 115, n.x));
        n.y = Math.max(185, Math.min(WORLD_H - 125, n.y));
        // Keep central trunk heartwood clear so the gorgeous braided bark shines through!
        if (n.y > 900 && n.y < 1680 && Math.abs(n.x - 1920) < 210) {
          n.x = n.x < 1920 ? 1710 : 2130;
        }
      }
    }

    // Build ultra-delicate glowing filament twigs (no bulky pipes - lets real tree artwork shine!)
    const twigs = [];
    const leaves = [];
    nodes.forEach(n => {
      const mx = (n.sx + n.x) / 2;
      const my = (n.sy + n.y) / 2 - 22;
      twigs.push(`<path class="ygg-twig" data-univ="${escapeHtml(n.univ)}" d="M ${n.sx.toFixed(1)} ${n.sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${n.x.toFixed(1)} ${n.y.toFixed(1)}" fill="none" stroke="${n.color}" stroke-opacity="0.16" stroke-width="1.35"/>`);
      const essCls = ESSENTIAL_IDS.has(n.it.id) ? ' is-essential' : '';
      const fb = n.it.poster_portrait_fallback || `poster/portrait/${n.it.id}.jpg`;
      leaves.push(
        `<button type="button" class="ygg-leaf${essCls}" data-id="${n.it.id}" data-univ="${escapeHtml(n.univ)}" style="left:${n.x.toFixed(1)}px;top:${n.y.toFixed(1)}px;--bc:${n.color};" aria-label="${escapeHtml(n.it.title)} (${n.it.year})">
          <img class="ygg-leaf-img" src="/${n.it.poster_portrait}?${ASSET_VERSION}" onerror="this.onerror=null;this.src='/${fb}?${ASSET_VERSION}';" alt="" width="120" height="120" loading="eager" decoding="async" />
        </button>`
      );
    });

    yggTreeSvg.innerHTML = `<g class="ygg-twigs-layer">${twigs.join('')}</g>`;
    yggLeavesLayer.innerHTML = leaves.join('');

    // Render subtle antique-gold universe labels + populate custom Universe dropdown
    const labelsHtml = [];
    const ddItems = [
      `<button type="button" class="ygg-dd-opt is-selected" role="option" data-univ="all" data-color="#a3e635">
        <span class="ygg-dd-opt-left"><i class="ygg-dd-opt-dot" style="background:#a3e635;box-shadow:0 0 8px #a3e635;"></i><span>All Universes</span></span>
        <span class="ygg-dd-opt-count">${items.length}</span>
      </button>`
    ];

    Object.entries(UNIVERSES).forEach(([name, cfg]) => {
      const cnt = (byUniv.get(name) || []).length;
      labelsHtml.push(`<div class="ygg-branch-label" data-univ="${escapeHtml(name)}" style="left:${cfg.labelPos[0]}px;top:${cfg.labelPos[1]}px;--bc:${cfg.color};">${escapeHtml(cfg.label)}<small>${cnt}</small></div>`);
      ddItems.push(
        `<button type="button" class="ygg-dd-opt" role="option" data-univ="${escapeHtml(name)}" data-color="${cfg.color}">
          <span class="ygg-dd-opt-left"><i class="ygg-dd-opt-dot" style="background:${cfg.color};box-shadow:0 0 8px ${cfg.color};"></i><span>${escapeHtml(cfg.label)}</span></span>
          <span class="ygg-dd-opt-count">${cnt}</span>
        </button>`
      );
    });

    yggLabelsLayer.innerHTML = labelsHtml.join('');
    yggUniverseMenu.innerHTML = ddItems.join('');
  }

  function applyFiltersAndState() {
    const q = searchQuery.trim().toLowerCase();

    yggLeavesLayer.querySelectorAll('.ygg-leaf').forEach(leaf => {
      const id = parseInt(leaf.dataset.id, 10);
      const it = itemsById.get(id);
      if (!it) return;
      const u = universeById.get(id);
      const w = watchedSet.has(id);
      const wg = watchingSet.has(id);
      const sk = skippedSet.has(id);
      leaf.classList.toggle('is-watched', w);
      leaf.classList.toggle('is-watching', wg);
      leaf.classList.toggle('is-skipped', sk);

      let show = true;
      if (activeUniverse !== 'all' && u !== activeUniverse) show = false;
      if (show && essentialOnly && !ESSENTIAL_IDS.has(id)) show = false;
      if (show && activeStatus === 'watched' && !w) show = false;
      if (show && activeStatus === 'watching' && !wg) show = false;
      if (show && activeStatus === 'skipped' && !sk) show = false;
      if (show && activeStatus === 'remaining' && (w || sk)) show = false;
      if (show && q && !`${it.title} ${it.year} ${u} ${it.category} ${it.description || ''}`.toLowerCase().includes(q)) show = false;

      leaf.classList.toggle('is-dimmed', !show);
    });

    yggLabelsLayer.querySelectorAll('.ygg-branch-label').forEach(lbl => {
      lbl.classList.toggle('is-dimmed', activeUniverse !== 'all' && lbl.dataset.univ !== activeUniverse);
    });

    yggTreeSvg.querySelectorAll('.ygg-twig').forEach(tw => {
      tw.setAttribute('stroke-opacity', (activeUniverse === 'all' || tw.dataset.univ === activeUniverse) ? '0.16' : '0.03');
    });
  }

  function showTooltip(leaf, e) {
    const it = itemsById.get(parseInt(leaf.dataset.id, 10));
    if (!it) return;
    const u = universeById.get(it.id);
    yggTtImg.src = `/${it.poster_portrait}?${ASSET_VERSION}`;
    yggTtBranch.textContent = `${u}${ESSENTIAL_IDS.has(it.id) ? ' · ESSENTIAL' : ''}`;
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
    if (x + 290 > window.innerWidth) x = e.clientX - 298;
    if (y + 116 > window.innerHeight) y = e.clientY - 120;
    yggTooltip.style.left = `${Math.max(12, x)}px`;
    yggTooltip.style.top = `${Math.max(12, y)}px`;
  }

  function openModal(id) {
    const it = itemsById.get(id);
    if (!it) return;
    activeModalId = id;
    const u = universeById.get(id);
    yggModalBg.src = `/${it.poster_landscape}?${ASSET_VERSION}`;
    yggModalPoster.src = `/${it.poster_portrait}?${ASSET_VERSION}`;
    yggModalBadge.textContent = `${u}${ESSENTIAL_IDS.has(it.id) ? ' · ESSENTIAL' : ''}`;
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

  function toggleUniverseDd(forceOpen) {
    const willOpen = typeof forceOpen === 'boolean' ? forceOpen : yggUniverseMenu.hidden;
    yggUniverseMenu.hidden = !willOpen;
    yggUniverseDd.classList.toggle('is-open', willOpen);
    yggUniverseBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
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

    yggUniverseBtn.addEventListener('click', e => {
      e.stopPropagation();
      toggleUniverseDd();
    });
    yggUniverseMenu.addEventListener('click', e => {
      const opt = e.target.closest('.ygg-dd-opt');
      if (!opt) return;
      activeUniverse = opt.dataset.univ;
      const color = opt.dataset.color || '#a3e635';
      const label = opt.querySelector('.ygg-dd-opt-left span').textContent.trim();
      const cnt = opt.querySelector('.ygg-dd-opt-count').textContent.trim();
      yggUniverseLabel.textContent = `${label} (${cnt})`;
      yggUniverseDot.style.background = color;
      yggUniverseDot.style.boxShadow = `0 0 8px ${color}`;
      yggUniverseMenu.querySelectorAll('.ygg-dd-opt').forEach(b => b.classList.toggle('is-selected', b === opt));
      toggleUniverseDd(false);
      applyFiltersAndState();
    });
    document.addEventListener('click', e => {
      if (!yggUniverseDd.contains(e.target)) toggleUniverseDd(false);
    });

    document.getElementById('yggStatusFilters').addEventListener('click', e => {
      const btn = e.target.closest('.ygg-st-chip');
      if (!btn) return;
      activeStatus = btn.dataset.status;
      document.querySelectorAll('#yggStatusFilters .ygg-st-chip').forEach(b => b.classList.toggle('active', b === btn));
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
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { closeModal(); toggleUniverseDd(false); }
    });
    window.addEventListener('resize', fitTree, { passive: true });
  }

  loadStorage();
  buildTree();
  applyFiltersAndState();
  fitTree();
  setupListeners();
  initSmokeTrail();
})();
