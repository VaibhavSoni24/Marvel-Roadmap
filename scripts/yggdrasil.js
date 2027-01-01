(function () {
  'use strict';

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
    'Core Timeline': '#84cc16',
    'Animation': '#10b981',
    'Shorts & Specials': '#d9f99d',
    'LEGO & Crossovers': '#2dd4bf',
    'Documentaries & Extras': '#34d399',
    'Legacy & Archive': '#eab308'
  };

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

  const yggRows = document.getElementById('yggRows');
  const yggBranchesSvg = document.getElementById('yggBranchesSvg');
  const yggTreeCanvas = document.getElementById('yggTreeCanvas');
  const yggEmpty = document.getElementById('yggEmpty');
  const yggShownCount = document.getElementById('yggShownCount');
  const yggWatchedCount = document.getElementById('yggWatchedCount');
  const yggSearchInput = document.getElementById('yggSearchInput');
  const yggClearSearch = document.getElementById('yggClearSearch');
  const yggEssentialBtn = document.getElementById('yggEssentialBtn');
  const yggResetBtn = document.getElementById('yggResetBtn');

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
    } catch (e) {
      watchedSet = new Set();
      watchingSet = new Set();
      skippedSet = new Set();
    }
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
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function isUnreleased(item) {
    const d = item.watchable_from_date || item.release_date || '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return true;
    return d > getLocalTodayIso();
  }

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getFilteredItems() {
    const q = searchQuery.trim().toLowerCase();
    return items.filter(it => {
      if (activeBranch !== 'all' && it.category !== activeBranch) return false;
      if (essentialOnly && !ESSENTIAL_IDS.has(it.id)) return false;
      if (activeStatus === 'watched' && !watchedSet.has(it.id)) return false;
      if (activeStatus === 'watching' && !watchingSet.has(it.id)) return false;
      if (activeStatus === 'skipped' && !skippedSet.has(it.id)) return false;
      if (activeStatus === 'remaining' && (watchedSet.has(it.id) || skippedSet.has(it.id))) return false;
      if (q) {
        const hay = `${it.title} ${it.year} ${it.category} ${it.description || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function leafHtml(it) {
    const cls = [
      'ygg-leaf',
      watchedSet.has(it.id) ? 'is-watched' : '',
      watchingSet.has(it.id) ? 'is-watching' : '',
      skippedSet.has(it.id) ? 'is-skipped' : ''
    ].filter(Boolean).join(' ');
    const essDot = ESSENTIAL_IDS.has(it.id) ? '<span class="ygg-leaf-essential" title="Essential"></span>' : '';
    return `
      <button type="button" class="${cls}" data-id="${it.id}" data-branch="${escapeHtml(it.category)}">
        <img class="ygg-leaf-thumb" src="/${it.poster_portrait}?${ASSET_VERSION}" alt="" width="24" height="34" loading="lazy" decoding="async" />
        <span class="ygg-leaf-label">${escapeHtml(it.title)}</span>
        ${essDot}
      </button>`;
  }

  function renderTree() {
    const filtered = getFilteredItems();
    yggShownCount.textContent = filtered.length;
    yggWatchedCount.textContent = items.filter(it => watchedSet.has(it.id)).length;

    if (filtered.length === 0) {
      yggRows.innerHTML = '';
      yggBranchesSvg.innerHTML = '';
      yggEmpty.hidden = false;
      return;
    }
    yggEmpty.hidden = true;

    const groups = new Map();
    filtered.forEach(it => {
      const key = String(it.year);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(it);
    });

    yggRows.innerHTML = [...groups.entries()].map(([year, list]) => {
      const left = [];
      const right = [];
      list.forEach((it, idx) => {
        if (it.category === 'Animation' || it.category === 'Shorts & Specials') {
          left.push(it);
        } else if (it.category === 'LEGO & Crossovers' || it.category === 'Documentaries & Extras') {
          right.push(it);
        } else {
          if (idx % 2 === 0) left.push(it);
          else right.push(it);
        }
      });

      return `
        <div class="ygg-year-row" data-year="${escapeHtml(year)}">
          <div class="ygg-branch-side ygg-branch-left">${left.map(leafHtml).join('')}</div>
          <div class="ygg-year-node">${escapeHtml(year)}</div>
          <div class="ygg-branch-side ygg-branch-right">${right.map(leafHtml).join('')}</div>
        </div>`;
    }).join('');

    requestAnimationFrame(drawBranches);
  }

  let drawRaf = null;
  function scheduleDrawBranches() {
    if (drawRaf) return;
    drawRaf = requestAnimationFrame(() => {
      drawRaf = null;
      drawBranches();
    });
  }

  function drawBranches() {
    if (!yggBranchesSvg || !yggTreeCanvas) return;
    if (window.innerWidth <= 820) {
      yggBranchesSvg.innerHTML = '';
      return;
    }
    const base = yggTreeCanvas.getBoundingClientRect();
    yggBranchesSvg.setAttribute('viewBox', `0 0 ${base.width} ${base.height}`);

    const paths = [];
    yggRows.querySelectorAll('.ygg-year-row').forEach(row => {
      const node = row.querySelector('.ygg-year-node');
      if (!node) return;
      const nr = node.getBoundingClientRect();
      const sx = nr.left + nr.width / 2 - base.left;
      const sy = nr.top + nr.height / 2 - base.top;

      row.querySelectorAll('.ygg-leaf').forEach(leaf => {
        const lr = leaf.getBoundingClientRect();
        const isLeft = (lr.left + lr.width / 2) < (nr.left + nr.width / 2);
        const ex = isLeft ? lr.right - base.left : lr.left - base.left;
        const ey = lr.top + lr.height / 2 - base.top;
        const cx = (sx + ex) / 2;
        const color = BRANCH_COLORS[leaf.dataset.branch] || '#84cc16';
        const op = leaf.classList.contains('is-watched') ? 0.68 : (leaf.classList.contains('is-skipped') ? 0.16 : 0.34);
        paths.push(`<path d="M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${cx.toFixed(1)} ${sy.toFixed(1)}, ${cx.toFixed(1)} ${ey.toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}" fill="none" stroke="${color}" stroke-opacity="${op}" stroke-width="${leaf.classList.contains('is-watched') ? 2.1 : 1.35}" />`);
      });
    });

    yggBranchesSvg.innerHTML = paths.join('');
  }

  function showTooltip(leaf, e) {
    const it = itemsById.get(parseInt(leaf.dataset.id, 10));
    if (!it) return;
    yggTtImg.src = `/${it.poster_portrait}?${ASSET_VERSION}`;
    yggTtBranch.textContent = it.category;
    yggTtTitle.textContent = it.title;
    yggTtMeta.textContent = `${it.year} · ${it.watch_time || `${it.runtime_mins}m`} · ${it.rating}`;
    const st = watchedSet.has(it.id) ? 'Watched' : (watchingSet.has(it.id) ? 'Watching' : (skippedSet.has(it.id) ? 'Skipped' : (ESSENTIAL_IDS.has(it.id) ? 'Essential · Click for details' : 'Click for details')));
    yggTtStatus.textContent = st;
    yggTooltip.hidden = false;
    moveTooltip(e);
  }

  function moveTooltip(e) {
    if (yggTooltip.hidden) return;
    const pad = 14;
    let x = e.clientX + 18;
    let y = e.clientY + 14;
    if (x + 270 > window.innerWidth) x = e.clientX - 280;
    if (y + 100 > window.innerHeight) y = e.clientY - 104;
    yggTooltip.style.left = `${Math.max(pad, x)}px`;
    yggTooltip.style.top = `${Math.max(pad, y)}px`;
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
    const href = it.trailer || it.official_url || 'https://www.marvel.com/';
    yggActLink.href = href;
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
        const a = Math.pow(w.life, 1.55) * 0.17;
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
        wisps.push({ x: e.clientX, y: e.clientY, vx: (Math.random() - 0.5) * 0.5, vy: -0.35 - Math.random() * 0.35, r: 7 + Math.random() * 5, life: 1, decay: 0.025, rgb });
        if (wisps.length > 56) wisps.shift();
        if (!raf) raf = requestAnimationFrame(tick);
      }
      lx = e.clientX; ly = e.clientY;
    }, { passive: true });
  }

  function setupListeners() {
    document.getElementById('yggBranchFilters').addEventListener('click', e => {
      const btn = e.target.closest('.ygg-chip');
      if (!btn) return;
      activeBranch = btn.dataset.branch;
      document.querySelectorAll('#yggBranchFilters .ygg-chip').forEach(b => b.classList.toggle('active', b === btn));
      renderTree();
    });

    document.getElementById('yggStatusFilters').addEventListener('click', e => {
      const btn = e.target.closest('.ygg-chip');
      if (!btn) return;
      activeStatus = btn.dataset.status;
      document.querySelectorAll('#yggStatusFilters .ygg-chip').forEach(b => b.classList.toggle('active', b === btn));
      renderTree();
    });

    yggEssentialBtn.addEventListener('click', () => {
      essentialOnly = !essentialOnly;
      yggEssentialBtn.classList.toggle('active', essentialOnly);
      yggEssentialBtn.setAttribute('aria-pressed', essentialOnly ? 'true' : 'false');
      renderTree();
    });

    let timer = null;
    yggSearchInput.addEventListener('input', () => {
      searchQuery = yggSearchInput.value;
      yggClearSearch.hidden = !searchQuery;
      if (timer) clearTimeout(timer);
      timer = setTimeout(renderTree, 60);
    });

    yggClearSearch.addEventListener('click', () => {
      yggSearchInput.value = '';
      searchQuery = '';
      yggClearSearch.hidden = true;
      renderTree();
    });

    yggResetBtn.addEventListener('click', () => {
      activeBranch = 'all'; activeStatus = 'all'; essentialOnly = false; searchQuery = '';
      yggSearchInput.value = ''; yggClearSearch.hidden = true;
      yggEssentialBtn.classList.remove('active');
      yggEssentialBtn.setAttribute('aria-pressed', 'false');
      document.querySelectorAll('#yggBranchFilters .ygg-chip').forEach(b => b.classList.toggle('active', b.dataset.branch === 'all'));
      document.querySelectorAll('#yggStatusFilters .ygg-chip').forEach(b => b.classList.toggle('active', b.dataset.status === 'all'));
      renderTree();
    });

    yggRows.addEventListener('mouseover', e => {
      const leaf = e.target.closest('.ygg-leaf');
      if (leaf) showTooltip(leaf, e);
    });
    yggRows.addEventListener('mousemove', moveTooltip);
    yggRows.addEventListener('mouseout', e => {
      if (e.target.closest('.ygg-leaf')) yggTooltip.hidden = true;
    });
    yggRows.addEventListener('click', e => {
      const leaf = e.target.closest('.ygg-leaf');
      if (leaf) { yggTooltip.hidden = true; openModal(parseInt(leaf.dataset.id, 10)); }
    });

    yggActWatched.addEventListener('click', () => {
      if (!activeModalId) return;
      const it = itemsById.get(activeModalId);
      if (!it || isUnreleased(it)) return;
      if (watchedSet.has(it.id)) watchedSet.delete(it.id);
      else { watchedSet.add(it.id); watchingSet.delete(it.id); skippedSet.delete(it.id); }
      saveStorage(); syncModalButtons(it); renderTree();
    });
    yggActWatching.addEventListener('click', () => {
      if (!activeModalId) return;
      const it = itemsById.get(activeModalId);
      if (!it || isUnreleased(it)) return;
      if (watchingSet.has(it.id)) watchingSet.delete(it.id);
      else { watchingSet.add(it.id); watchedSet.delete(it.id); skippedSet.delete(it.id); }
      saveStorage(); syncModalButtons(it); renderTree();
    });
    yggActSkip.addEventListener('click', () => {
      if (!activeModalId) return;
      const it = itemsById.get(activeModalId);
      if (!it) return;
      if (skippedSet.has(it.id)) skippedSet.delete(it.id);
      else { skippedSet.add(it.id); watchedSet.delete(it.id); watchingSet.delete(it.id); }
      saveStorage(); syncModalButtons(it); renderTree();
    });

    yggModalClose.addEventListener('click', closeModal);
    yggDetailModal.addEventListener('click', e => { if (e.target === yggDetailModal) closeModal(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(scheduleDrawBranches).observe(yggTreeCanvas);
    }
    window.addEventListener('resize', scheduleDrawBranches, { passive: true });
  }

  loadStorage();
  setupListeners();
  renderTree();
  initSmokeTrail();
})();
