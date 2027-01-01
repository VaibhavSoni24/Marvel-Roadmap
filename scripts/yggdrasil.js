(function () {
  'use strict';

  const WORLD_W = 3600;
  const WORLD_H = 2480;
  const CX = 1800;
  const LEAF_SIZE = 54;
  const MIN_DIST = 64; // 54px circular medallions => >= 10px guaranteed crisp spacing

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

  // 12 REAL Marvel Universe Limbs - grown purely with organic Catmull-Rom botanical splines.
  // Left flank: 111 titles | Center crown: 61 titles | Right flank: 94 titles | Roots: 37 titles
  const UNIVERSES = {
    'Earth-616 · MCU': {
      color: '#bef264', vein: '#ecfccb', w0: 54, w1: 6, label: 'Earth-616 · MCU',
      mode: 'crown', side: 0,
      pts: [[1800, 1290], [1786, 1010], [1814, 720], [1794, 460], [1800, 245]],
      labelAnchor: [1800, 138],
      labelDir: [0, -1]
    },
    'Animated Multiverse': {
      color: '#84cc16', vein: '#d9f99d', w0: 36, w1: 5, label: 'Animated Multiverse',
      mode: 'bough', side: -1,
      pts: [[1796, 1180], [1660, 955], [1485, 730], [1265, 535], [1035, 425]],
      labelAnchor: [770, 345],
      labelDir: [-1, -0.35],
      subAngleBias: -0.22,
      spread: 118
    },
    'Multiverse Variants': {
      color: '#fde047', vein: '#fef9c3', w0: 30, w1: 4.5, label: 'Multiverse Variants',
      mode: 'bough', side: 1,
      pts: [[1804, 1180], [1945, 955], [2125, 730], [2340, 540], [2560, 435]],
      labelAnchor: [2820, 355],
      labelDir: [1, -0.35],
      subAngleBias: 0.22,
      spread: 98
    },
    'Earth-10005 · X-Men': {
      color: '#34d399', vein: '#a7f3d0', w0: 40, w1: 5, label: 'Earth-10005 · X-Men',
      mode: 'bough', side: -1,
      pts: [[1792, 1280], [1545, 1135], [1240, 945], [885, 770], [585, 675]],
      labelAnchor: [345, 595],
      labelDir: [-1, -0.25],
      subAngleBias: -0.18,
      spread: 120
    },
    'Sony & Spider-Man': {
      color: '#2dd4bf', vein: '#99f6e4', w0: 34, w1: 4.5, label: 'Sony & Spider-Man',
      mode: 'bough', side: 1,
      pts: [[1808, 1280], [2060, 1130], [2360, 945], [2715, 775], [3010, 680]],
      labelAnchor: [3245, 595],
      labelDir: [1, -0.25],
      subAngleBias: 0.18,
      spread: 105
    },
    'Classic & 90s Animation': {
      color: '#10b981', vein: '#6ee7b7', w0: 38, w1: 4.8, label: 'Classic & 90s Animation',
      mode: 'bough', side: -1,
      pts: [[1790, 1385], [1500, 1285], [1160, 1165], [785, 1065], [450, 1020]],
      labelAnchor: [235, 955],
      labelDir: [-0.85, -0.45],
      subAngleBias: -0.1,
      spread: 120
    },
    'Marvel TV & Defenders': {
      color: '#a3e635', vein: '#d9f99d', w0: 38, w1: 4.8, label: 'Marvel TV & Defenders',
      mode: 'bough', side: 1,
      pts: [[1810, 1385], [2100, 1280], [2440, 1155], [2815, 1055], [3145, 1015]],
      labelAnchor: [3365, 895],
      labelDir: [0.35, -1],
      subAngleBias: 0.1,
      spread: 118
    },
    'Modern Animation & Anime': {
      color: '#22c55e', vein: '#86efac', w0: 42, w1: 5, label: 'Modern Animation & Anime',
      mode: 'bough', side: -1,
      pts: [[1790, 1510], [1485, 1505], [1130, 1455], [755, 1390], [435, 1365]],
      labelAnchor: [290, 1650],
      labelDir: [-0.35, 1],
      subAngleBias: 0.12,
      spread: 145
    },
    'One-Shots & Specials': {
      color: '#d9f99d', vein: '#f7fee7', w0: 38, w1: 4.8, label: 'One-Shots & Specials',
      mode: 'bough', side: 1,
      pts: [[1810, 1500], [2110, 1480], [2455, 1418], [2825, 1350], [3140, 1320]],
      labelAnchor: [3345, 1285],
      labelDir: [0.9, 0.35],
      subAngleBias: -0.1,
      spread: 132
    },
    'LEGO & Crossovers': {
      color: '#5eead4', vein: '#ccfbf1', w0: 26, w1: 3.6, label: 'LEGO & Crossovers',
      mode: 'bough', side: 1,
      pts: [[1812, 1575], [2145, 1630], [2505, 1645], [2845, 1605], [3090, 1565]],
      labelAnchor: [3245, 1685],
      labelDir: [0.65, 1],
      subAngleBias: 0.18,
      spread: 86
    },
    'Documentaries & Extras': {
      color: '#84cc16', vein: '#d9f99d', w0: 24, w1: 3.4, label: 'Documentaries & Extras',
      mode: 'bough', side: 1,
      pts: [[1810, 1625], [2040, 1710], [2290, 1765], [2525, 1755], [2715, 1720]],
      labelAnchor: [2740, 1898],
      labelDir: [0.6, 0.8],
      subAngleBias: 0.22,
      spread: 82
    },
    'Legacy & Archive Roots': {
      color: '#eab308', vein: '#fef08a', w0: 58, w1: 6, label: 'Legacy & Archive Roots',
      mode: 'roots', side: 0,
      pts: [[1800, 1760], [1800, 1980], [1800, 2240]],
      labelAnchor: [1800, 2378],
      labelDir: [0, 1]
    }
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
    if (u.includes('blade') || u.includes('earth-828') || u.includes('eric bana') || u.includes('legacy marvel') || /fantastic four: first steps|blade|punisher/.test(t) || it.id === 61 || it.id === 94) {
      return 'Multiverse Variants';
    }
    return 'Earth-616 · MCU';
  }

  function hash(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  // Convert control waypoints to smooth Catmull-Rom cubic Bezier segments
  function catmullToCubicSegments(pts, tension = 0.5) {
    const segs = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      const c1 = [
        p1[0] + (p2[0] - p0[0]) * (tension / 3),
        p1[1] + (p2[1] - p0[1]) * (tension / 3)
      ];
      const c2 = [
        p2[0] - (p3[0] - p1[0]) * (tension / 3),
        p2[1] - (p3[1] - p1[1]) * (tension / 3)
      ];
      segs.push([p1, c1, c2, p2]);
    }
    return segs;
  }

  function cubicPoint(a, b, c, d, t) {
    const u = 1 - t;
    return [
      u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
      u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]
    ];
  }

  function cubicTan(a, b, c, d, t) {
    const u = 1 - t;
    const dx = 3 * u * u * (b[0] - a[0]) + 6 * u * t * (c[0] - b[0]) + 3 * t * t * (d[0] - c[0]);
    const dy = 3 * u * u * (b[1] - a[1]) + 6 * u * t * (c[1] - b[1]) + 3 * t * t * (d[1] - c[1]);
    const len = Math.hypot(dx, dy) || 1;
    return [dx / len, dy / len];
  }

  // Sample evenly parameterized points + tangents + normals along any smooth waypoint spline
  function sampleSpline(pts, totalSteps = 44) {
    const segs = catmullToCubicSegments(pts, 0.52);
    const samples = [];
    for (let i = 0; i <= totalSteps; i++) {
      const u = i / totalSteps;
      const scaled = u * segs.length;
      const idx = Math.min(segs.length - 1, Math.floor(scaled));
      const localT = idx === segs.length - 1 && u === 1 ? 1 : scaled - idx;
      const [a, b, c, d] = segs[idx];
      const [x, y] = cubicPoint(a, b, c, d, localT);
      const [tx, ty] = cubicTan(a, b, c, d, localT);
      samples.push({ x, y, tx, ty, nx: -ty, ny: tx, t: u });
    }
    return { segs, samples };
  }

  function splineStrokePath(segs) {
    if (!segs.length) return '';
    let d = `M ${segs[0][0][0].toFixed(1)} ${segs[0][0][1].toFixed(1)}`;
    for (let i = 0; i < segs.length; i++) {
      const [, c1, c2, p2] = segs[i];
      d += ` C ${c1[0].toFixed(1)} ${c1[1].toFixed(1)}, ${c2[0].toFixed(1)} ${c2[1].toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d;
  }

  // Generate an organic tapered bark polygon with base shoulder flare & subtle gnarl
  function taperedSplinePolygon(samples, w0, w1, flare = 0.32, gnarlSeed = 0) {
    const left = [];
    const right = [];
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      const baseCurve = Math.pow(1 - s.t, 0.8);
      const shoulder = flare * Math.pow(Math.max(0, 1 - s.t / 0.22), 2);
      const swell = gnarlSeed ? Math.sin(s.t * Math.PI * 5 + gnarlSeed) * 0.06 * (1 - s.t) : 0;
      const hw = Math.max(1.0, (w1 + (w0 - w1) * baseCurve) * (1 + shoulder + swell) * 0.5);
      left.push(`${(s.x + s.nx * hw).toFixed(1)},${(s.y + s.ny * hw).toFixed(1)}`);
      right.unshift(`${(s.x - s.nx * hw).toFixed(1)},${(s.y - s.ny * hw).toFixed(1)}`);
    }
    return `M ${left[0]} L ${left.slice(1).join(' L ')} L ${right.join(' L ')} Z`;
  }

  function botanicalLeafSvg(x, y, angDeg, scale, fill, op) {
    return `<path transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${angDeg.toFixed(1)}) scale(${scale.toFixed(2)})" d="M0,0 C6,-11 10,-24 0,-38 C-10,-24 -6,-11 0,0 Z" fill="${fill}" fill-opacity="${op}"/>`;
  }

  // Smooth trunk half-width silhouette (wide root flare, graceful waist, flared fork crown)
  function trunkHalfWidth(y) {
    if (y >= 1840) return 165;
    if (y >= 1560) {
      const t = (1840 - y) / 280;
      return 165 - 80 * Math.sin(t * Math.PI * 0.5);
    }
    if (y >= 1220) {
      const t = (1560 - y) / 340;
      return 85 + 22 * Math.sin(t * Math.PI * 0.72);
    }
    const t = Math.min(1, (1220 - y) / 480);
    return Math.max(22, 98 * (1 - 0.75 * t));
  }

  // Generate secondary forked sub-branch off a parent spline sample
  function createSubBranch(parentSample, side, length, bend, parentWidth, seed) {
    const baseAng = Math.atan2(parentSample.ty, parentSample.tx);
    const branchAng = baseAng + side * (0.52 + hash(seed) * 0.24);
    const p0 = [
      parentSample.x - parentSample.tx * 8,
      parentSample.y - parentSample.ty * 8
    ];
    const d1 = length * 0.36;
    const d2 = length * 0.72;
    const p1 = [
      p0[0] + Math.cos(branchAng) * d1,
      p0[1] + Math.sin(branchAng) * d1 - bend * 0.28
    ];
    const p2 = [
      p0[0] + Math.cos(branchAng + side * 0.14) * d2,
      p0[1] + Math.sin(branchAng + side * 0.14) * d2 - bend * 0.72
    ];
    const p3 = [
      p0[0] + Math.cos(branchAng + side * 0.26) * length,
      p0[1] + Math.sin(branchAng + side * 0.26) * length - bend
    ];
    const sp = sampleSpline([p0, p1, p2, p3], 22);
    return {
      ...sp,
      w0: Math.max(8, parentWidth * 0.56),
      w1: 2.2
    };
  }

  function nearestPointOnSkeleton(x, y, skeletonPoints) {
    let best = skeletonPoints[0];
    let bestD = Infinity;
    for (let i = 0; i < skeletonPoints.length; i++) {
      const p = skeletonPoints[i];
      const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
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

  let scale = 0.32, panX = 0, panY = 0;
  let isPanning = false, dragStartX = 0, dragStartY = 0, panStartX = 0, panStartY = 0;
  let transformRaf = null;
  let interactTimer = null;
  let lastZoomPct = -1;

  const yggViewport = document.getElementById('yggViewport');
  const yggWorld = document.getElementById('yggWorld');
  const yggTreeSvg = document.getElementById('yggTreeSvg');
  const yggTreeCanvas = document.getElementById('yggTreeCanvas');
  let lastBakedUniverse = null;
  let bakeSeq = 0;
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

  function flushTransform() {
    transformRaf = null;
    yggWorld.style.transform = `translate3d(${panX.toFixed(1)}px, ${panY.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
    const pct = Math.round(scale * 100);
    if (pct !== lastZoomPct) {
      lastZoomPct = pct;
      yggZoomReadout.textContent = `${pct}%`;
    }
  }

  function applyTransform(immediate) {
    if (immediate) {
      if (transformRaf) { cancelAnimationFrame(transformRaf); transformRaf = null; }
      flushTransform();
      return;
    }
    if (!transformRaf) transformRaf = requestAnimationFrame(flushTransform);
  }

  function markInteracting() {
    yggViewport.classList.add('is-interacting');
    if (interactTimer) clearTimeout(interactTimer);
    interactTimer = setTimeout(() => {
      if (!isPanning) yggViewport.classList.remove('is-interacting');
    }, 120);
  }

  function fitTree() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const padTop = vw <= 960 ? 225 : 118;
    const padBottom = vw <= 960 ? 64 : 26;
    const usableH = Math.max(220, vh - padTop - padBottom);
    const minScale = vw < 680 ? 0.095 : 0.18;
    scale = Math.max(minScale, Math.min((vw - 20) / WORLD_W, usableH / WORLD_H, 0.72));
    panX = (vw - WORLD_W * scale) / 2;
    panY = padTop + (usableH - WORLD_H * scale) / 2;
    applyTransform(true);
  }

  function zoomAt(cx, cy, factor) {
    const minScale = window.innerWidth < 680 ? 0.095 : 0.18;
    const next = Math.max(minScale, Math.min(2.6, scale * factor));
    const ratio = next / scale;
    panX = cx - (cx - panX) * ratio;
    panY = cy - (cy - panY) * ratio;
    scale = next;
    markInteracting();
    applyTransform(false);
  }

  function buildTree() {
    const byUniv = new Map();
    Object.keys(UNIVERSES).forEach(k => byUniv.set(k, []));
    items.forEach(it => {
      const u = universeById.get(it.id);
      if (!byUniv.has(u)) byUniv.set(u, []);
      byUniv.get(u).push(it);
    });

    // --- 1. Build Organic Primary Limbs, Forked Sub-Branches & Gnarled Roots ---
    const universeSkeletons = new Map();
    const barkPaths = [];
    const auraPaths = [];
    const veinPaths = [];
    const tendrilPaths = [];
    const foliage = [];

    // Gnarled winding primary roots flowing seamlessly downward from INSIDE the trunk waist!
    const rootWaypoints = [
      { w0: 68, w1: 7, pts: [[1775, 1615], [1740, 1745], [1565, 1860], [1295, 1938], [970, 2008], [610, 2110], [320, 2235]] },
      { w0: 56, w1: 6, pts: [[1782, 1635], [1748, 1770], [1565, 1898], [1340, 2026], [1050, 2125], [760, 2255]] },
      { w0: 46, w1: 5.5, pts: [[1790, 1650], [1762, 1790], [1640, 1940], [1480, 2055], [1285, 2190], [1120, 2295]] },
      { w0: 40, w1: 5, pts: [[1796, 1665], [1780, 1805], [1725, 1965], [1670, 2115], [1580, 2255], [1495, 2325]] },
      { w0: 46, w1: 6, pts: [[1800, 1665], [1802, 1810], [1782, 1965], [1822, 2115], [1795, 2265]] },
      { w0: 40, w1: 5, pts: [[1804, 1665], [1820, 1805], [1875, 1965], [1930, 2115], [2020, 2255], [2105, 2325]] },
      { w0: 46, w1: 5.5, pts: [[1810, 1650], [1838, 1790], [1960, 1940], [2120, 2055], [2315, 2190], [2480, 2295]] },
      { w0: 56, w1: 6, pts: [[1818, 1635], [1852, 1770], [2035, 1898], [2260, 2026], [2550, 2125], [2840, 2255]] },
      { w0: 68, w1: 7, pts: [[1825, 1615], [1860, 1745], [2035, 1860], [2305, 1938], [2630, 2008], [2990, 2110], [3280, 2235]] },
      { w0: 36, w1: 4.5, pts: [[1765, 1670], [1710, 1775], [1460, 1835], [1165, 1880], [860, 1945], [565, 1985]] },
      { w0: 36, w1: 4.5, pts: [[1835, 1670], [1890, 1775], [2140, 1835], [2435, 1880], [2740, 1945], [3035, 1985]] }
    ];

    const rootSkel = [];
    rootWaypoints.forEach((rd, idx) => {
      const sp = sampleSpline(rd.pts, 34);
      const poly = taperedSplinePolygon(sp.samples, rd.w0, rd.w1, 0.35, idx * 1.4);
      const stroke = splineStrokePath(sp.segs);
      barkPaths.push(`<path d="${poly}" fill="url(#rootBarkGrad)"/>`);
      auraPaths.push(`<path d="${stroke}" stroke="#ca8a04" stroke-width="${(rd.w0 * 0.62).toFixed(1)}" opacity="0.09"/>`);
      auraPaths.push(`<path d="${stroke}" stroke="#eab308" stroke-width="${(rd.w0 * 0.28).toFixed(1)}" opacity="0.16"/>`);
      veinPaths.push(`<path class="ygg-vein" data-univ="Legacy &amp; Archive Roots" d="${stroke}" stroke="url(#rootVeinGrad)" stroke-width="${(Math.max(2.2, 5.2 - idx * 0.25)).toFixed(1)}" opacity="0.72"/>`);
      sp.samples.forEach(s => { if (s.t >= 0.22 && s.t <= 0.94) rootSkel.push(s); });

      // Secondary curling rootlets splitting naturally off each primary root
      [0.36, 0.64].forEach((ft, k) => {
        const s = sp.samples[Math.round(ft * (sp.samples.length - 1))];
        const side = (idx + k) % 2 === 0 ? 1 : -1;
        const rLen = 115 + hash(idx * 17 + k) * 95;
        const rAng = Math.atan2(s.ty, s.tx) + side * (0.36 + hash(idx * 9 + k) * 0.2);
        const rPts = [
          [s.x, s.y],
          [s.x + Math.cos(rAng) * rLen * 0.45, s.y + Math.sin(rAng) * rLen * 0.45 + 14],
          [s.x + Math.cos(rAng + side * 0.16) * rLen, s.y + Math.sin(rAng + side * 0.16) * rLen + 22]
        ];
        const rsp = sampleSpline(rPts, 16);
        barkPaths.push(`<path d="${taperedSplinePolygon(rsp.samples, 16, 2, 0.15, idx + k)}" fill="url(#rootBarkGrad)"/>`);
        veinPaths.push(`<path class="ygg-vein" data-univ="Legacy &amp; Archive Roots" d="${splineStrokePath(rsp.segs)}" stroke="#eab308" stroke-width="1.8" opacity="0.5"/>`);
        rsp.samples.forEach(rs => { if (rs.t >= 0.3 && rs.t <= 0.95) rootSkel.push(rs); });
      });
    });
    universeSkeletons.set('Legacy & Archive Roots', rootSkel);

    // Massive seamless curved living trunk silhouette (flared root skirt -> graceful waist -> forked canopy)
    const trunkLeft = [];
    const trunkRight = [];
    for (let i = 0; i <= 36; i++) {
      const y = 1850 - (i / 36) * 1120;
      const hw = trunkHalfWidth(y);
      const sway = Math.sin((1850 - y) / 340) * 14;
      trunkLeft.push(`${(CX + sway - hw).toFixed(1)},${y.toFixed(1)}`);
      trunkRight.unshift(`${(CX + sway + hw).toFixed(1)},${y.toFixed(1)}`);
    }
    barkPaths.push(`<path d="M ${trunkLeft[0]} L ${trunkLeft.slice(1).join(' L ')} L ${trunkRight.join(' L ')} Z" fill="url(#trunkBarkGrad)"/>`);

    // 7 Intertwined Braided Living Trunk Strands (sweeping organically from root flare into upper canopy)
    const braidSpecs = [
      { pts: [[1675, 1855], [1710, 1630], [1828, 1380], [1755, 1110], [1808, 820], [1798, 490]], w: 58, vw: 5.4, c: '#a3e635' },
      { pts: [[1925, 1855], [1890, 1630], [1772, 1380], [1845, 1110], [1792, 820], [1802, 490]], w: 58, vw: 5.4, c: '#10b981' },
      { pts: [[1735, 1865], [1780, 1600], [1848, 1320], [1782, 1020], [1822, 690], [1800, 320]], w: 46, vw: 4.0, c: '#eab308' },
      { pts: [[1865, 1865], [1820, 1600], [1752, 1320], [1818, 1020], [1778, 690], [1800, 320]], w: 46, vw: 4.0, c: '#34d399' },
      { pts: [[1800, 1875], [1758, 1590], [1835, 1310], [1775, 980], [1812, 620], [1800, 240]], w: 38, vw: 2.8, c: '#fef9c3' }
    ];
    braidSpecs.forEach((bs, idx) => {
      const sp = sampleSpline(bs.pts, 46);
      const st = splineStrokePath(sp.segs);
      barkPaths.push(`<path d="${taperedSplinePolygon(sp.samples, bs.w, 8, 0.25, idx * 2.1)}" fill="url(#barkGrad)" opacity="0.88"/>`);
      auraPaths.push(`<path d="${st}" stroke="${bs.c}" stroke-width="${(bs.w * 0.68).toFixed(1)}" opacity="0.08"/>`);
      auraPaths.push(`<path d="${st}" stroke="${bs.c}" stroke-width="${(bs.w * 0.3).toFixed(1)}" opacity="0.15"/>`);
      veinPaths.push(`<path d="${st}" stroke="${bs.c}" stroke-width="${bs.vw}" opacity="${idx === 4 ? 0.78 : 0.68}"/>`);
    });

    // Primary Universe Boughs + Royal Forked Crown Arms + Secondary Sub-Branches
    const crownArms = [
      { pts: [[1792, 1140], [1695, 950], [1565, 765], [1465, 575], [1455, 420]], w0: 34, w1: 4.5 },
      { pts: [[1795, 1030], [1725, 815], [1635, 600], [1615, 415], [1665, 295]], w0: 28, w1: 4.0 },
      { pts: [[1808, 1140], [1905, 950], [2035, 765], [2135, 575], [2145, 420]], w0: 34, w1: 4.5 },
      { pts: [[1805, 1030], [1875, 815], [1965, 600], [1985, 415], [1935, 295]], w0: 28, w1: 4.0 }
    ];

    Object.entries(UNIVERSES).forEach(([univName, cfg], uIdx) => {
      if (cfg.mode === 'roots') return;
      const skel = [];
      const primarySp = sampleSpline(cfg.pts, 38);
      const primaryPoly = taperedSplinePolygon(primarySp.samples, cfg.w0, cfg.w1, 0.42, uIdx * 1.7 + 0.5);
      const primaryStroke = splineStrokePath(primarySp.segs);

      barkPaths.push(`<path d="${primaryPoly}" fill="url(#barkGrad)"/>`);
      auraPaths.push(`<path d="${primaryStroke}" stroke="${cfg.color}" stroke-width="${(cfg.w0 * 0.78).toFixed(1)}" opacity="0.09"/>`);
      auraPaths.push(`<path d="${primaryStroke}" stroke="${cfg.color}" stroke-width="${(cfg.w0 * 0.32).toFixed(1)}" opacity="0.16"/>`);
      veinPaths.push(`<path class="ygg-vein" data-univ="${escapeHtml(univName)}" d="${primaryStroke}" stroke="${cfg.color}" stroke-width="${Math.max(2.6, cfg.w1 * 0.75).toFixed(1)}" opacity="0.82"/>`);
      primarySp.samples.forEach(s => { if (s.t >= 0.2 && s.t <= 0.98) skel.push(s); });

      // Crown adds 4 graceful cathedral oak arms flanking the central apex spire
      const allLimbsForSubs = [primarySp];
      if (cfg.mode === 'crown') {
        crownArms.forEach((arm, ai) => {
          const asp = sampleSpline(arm.pts, 28);
          const ast = splineStrokePath(asp.segs);
          barkPaths.push(`<path d="${taperedSplinePolygon(asp.samples, arm.w0, arm.w1, 0.36, ai * 1.3)}" fill="url(#barkGrad)"/>`);
          auraPaths.push(`<path d="${ast}" stroke="${cfg.color}" stroke-width="${(arm.w0 * 0.78).toFixed(1)}" opacity="0.09"/>`);
          auraPaths.push(`<path d="${ast}" stroke="${cfg.color}" stroke-width="${(arm.w0 * 0.34).toFixed(1)}" opacity="0.16"/>`);
          veinPaths.push(`<path class="ygg-vein" data-univ="${escapeHtml(univName)}" d="${ast}" stroke="${cfg.vein}" stroke-width="3.0" opacity="0.72"/>`);
          asp.samples.forEach(s => { if (s.t >= 0.2 && s.t <= 0.98) skel.push(s); });
          allLimbsForSubs.push(asp);
        });
      }

      // Sprout organic secondary sub-branches along every limb + decorative cosmic tendrils
      allLimbsForSubs.forEach((limbSp, li) => {
        const subTs = cfg.mode === 'crown' ? [0.35, 0.62, 0.84] : [0.28, 0.46, 0.64, 0.82];
        subTs.forEach((st, si) => {
          const s = limbSp.samples[Math.round(st * (limbSp.samples.length - 1))];
          const side = (si + li) % 2 === 0 ? -1 : 1;
          const parentW = cfg.w1 + (cfg.w0 - cfg.w1) * (1 - st);
          const len = (cfg.mode === 'crown' ? 120 : 145) + hash(uIdx * 31 + li * 11 + si * 7) * 95;
          const bend = (cfg.subAngleBias || 0) * 90 + (si % 2 === 0 ? 22 : -14);
          const sub = createSubBranch(s, side, len, bend, parentW, uIdx * 100 + li * 20 + si);
          barkPaths.push(`<path d="${taperedSplinePolygon(sub.samples, sub.w0, sub.w1, 0.24, si)}" fill="url(#barkGrad)" opacity="0.95"/>`);
          veinPaths.push(`<path class="ygg-vein" data-univ="${escapeHtml(univName)}" d="${splineStrokePath(sub.segs)}" stroke="${cfg.color}" stroke-width="1.8" opacity="0.52"/>`);
          sub.samples.forEach(ss => { if (ss.t >= 0.18 && ss.t <= 0.98) skel.push(ss); });

          // Lush botanical leaf sprays sprouting softly off each secondary sub-branch!
          const leafCount = cfg.mode === 'crown' ? 8 : 7;
          for (let k = 0; k < leafCount; k++) {
            const lt = 0.25 + (k / leafCount) * 0.78;
            const lp = sub.samples[Math.min(sub.samples.length - 1, Math.round(lt * (sub.samples.length - 1)))];
            const ang = Math.atan2(lp.ty, lp.tx) * 180 / Math.PI + (k % 2 === 0 ? 45 : -45) + (hash(uIdx * 53 + si * 19 + k) - 0.5) * 40;
            const sc = 0.7 + hash(uIdx * 23 + k * 7 + si) * 0.85;
            const op = (0.1 + hash(uIdx * 13 + k + si) * 0.16).toFixed(2);
            const lc = k % 3 === 0 ? cfg.vein : (k % 2 === 0 ? cfg.color : '#10b981');
            foliage.push(botanicalLeafSvg(lp.x + (hash(k + si) - 0.5) * 26, lp.y + (hash(k * 3 + si) - 0.5) * 26, ang + 90, sc, lc, op));
          }
        });

        // Graceful Loki cosmic filaments trailing beyond each limb tip
        const tip = limbSp.samples[limbSp.samples.length - 1];
        const tipAng = Math.atan2(tip.ty, tip.tx);
        [-1, 1].forEach((side, ci) => {
          const flen = 110 + hash(uIdx * 41 + li * 17 + ci) * 120;
          const a1 = tipAng + side * (0.28 + hash(uIdx + ci) * 0.18);
          const a2 = tipAng + side * (0.58 + hash(uIdx * 3 + ci) * 0.2);
          const ex1 = tip.x + Math.cos(a1) * flen * 0.55;
          const ey1 = tip.y + Math.sin(a1) * flen * 0.55 - 12;
          const ex2 = tip.x + Math.cos(a2) * flen;
          const ey2 = tip.y + Math.sin(a2) * flen - 26;
          tendrilPaths.push(`<path d="M ${tip.x.toFixed(1)} ${tip.y.toFixed(1)} Q ${ex1.toFixed(1)} ${ey1.toFixed(1)} ${ex2.toFixed(1)} ${ey2.toFixed(1)}" stroke="${cfg.color}" stroke-width="${ci === 0 ? 1.8 : 1.3}" opacity="${ci === 0 ? 0.36 : 0.24}"/>`);
        });
      });

      universeSkeletons.set(univName, skel);
    });

    // --- 2. Organic Branch-Hugging Placement of All 303 Title Medallions ---
    const nodes = [];
    Object.entries(UNIVERSES).forEach(([univName, cfg]) => {
      const list = byUniv.get(univName) || [];
      const n = list.length;
      const skel = universeSkeletons.get(univName) || [];

      if (cfg.mode === 'crown') {
        // Golden-angle lush elliptical dome wrapping cleanly around the 5 royal crown arms
        const golden = 2.3999632297;
        list.forEach((it, idx) => {
          const rNorm = Math.sqrt((idx + 0.5) / Math.max(1, n));
          const theta = idx * golden;
          const x = CX + Math.cos(theta) * rNorm * 405;
          const y = 650 + Math.sin(theta) * rNorm * 355 - (1 - rNorm) * 20;
          nodes.push({ it, univ: univName, x, y, tx: x, ty: y, color: cfg.color, skel });
        });
      } else if (cfg.mode === 'roots') {
        // Symmetrical flowing double terrace hugging the gnarled winding golden roots
        list.forEach((it, idx) => {
          const isLeft = idx % 2 === 0;
          const rank = Math.floor(idx / 2);
          const half = Math.ceil(n / 2);
          const f = half > 1 ? rank / (half - 1) : 0.5;
          const row = rank % 3;
          const x = CX + (isLeft ? -1 : 1) * (250 + f * 1080 + (hash(it.id) - 0.5) * 45);
          const y = 1915 + row * 120 + Math.sin(f * Math.PI) * 95 + (hash(it.id * 3) - 0.5) * 24;
          nodes.push({ it, univ: univName, x, y, tx: x, ty: y, color: cfg.color, skel });
        });
      } else {
        // Distribute organically along the branch + its forked sub-branches!
        const sp = sampleSpline(cfg.pts, 36);
        list.forEach((it, idx) => {
          const f = (idx + 0.5) / Math.max(1, n);
          const u = 0.28 + Math.min(0.98, f * 0.72 + (hash(it.id * 5) - 0.5) * 0.08);
          const s = sp.samples[Math.max(0, Math.min(sp.samples.length - 1, Math.round(u * (sp.samples.length - 1))))];
          const side = idx % 2 === 0 ? -1 : 1;
          const wave = Math.sin(idx * 2.15 + hash(it.id) * 2) * 0.5 + 0.5;
          const spread = (cfg.spread || 110) * (0.35 + wave * 0.85);
          const x = s.x + s.nx * side * spread + (hash(it.id * 7) - 0.5) * 24;
          const y = s.y + s.ny * side * spread + (hash(it.id * 11) - 0.5) * 20;
          nodes.push({ it, univ: univName, x, y, tx: x, ty: y, color: cfg.color, skel });
        });
      }
    });

    // --- 3. Mathematical Zero-Overlap Solver (Gentle Spring + Rigid Separation) ---
    for (let iter = 0; iter < 95; iter++) {
      // First 40 iterations gently pull nodes back near their branch cluster
      if (iter < 40) {
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          n.x += (n.tx - n.x) * 0.025;
          n.y += (n.ty - n.y) * 0.025;
        }
      }
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i], b = nodes[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 0.01;
          if (dist < MIN_DIST) {
            const push = (MIN_DIST - dist) * 0.55;
            const nx = dx / dist, ny = dy / dist;
            a.x -= nx * push; a.y -= ny * push;
            b.x += nx * push; b.y += ny * push;
          }
        }
      }
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x = Math.max(125, Math.min(WORLD_W - 125, n.x));
        n.y = Math.max(210, Math.min(WORLD_H - 185, n.y));
        // Keep central braided trunk corridor unobstructed & regal!
        if (n.univ !== 'Earth-616 · MCU' && n.univ !== 'Legacy & Archive Roots' && n.y > 1060 && n.y < 1850) {
          const clearHW = trunkHalfWidth(n.y) + 46;
          if (Math.abs(n.x - CX) < clearHW) {
            n.x = CX + (n.x < CX ? -clearHW : clearHW);
          }
        }
        // Keep root medallions below root flare skirt so trunk stays sculptural
        if (n.univ === 'Legacy & Archive Roots' && n.y < 1885) {
          n.y = 1885;
        }
      }
    }

    // Add soft subtle botanical leaf clusters right behind every canopy leaf medallion
    nodes.forEach((n, idx) => {
      if (n.univ === 'Legacy & Archive Roots') return;
      for (let k = 0; k < 2; k++) {
        const ang = hash(idx * 17 + k * 5) * 360;
        const rad = 26 + hash(idx * 23 + k) * 24;
        const fx = n.x + Math.cos(ang * Math.PI / 180) * rad;
        const fy = n.y + Math.sin(ang * Math.PI / 180) * rad;
        const sc = 0.65 + hash(idx * 11 + k) * 0.72;
        foliage.push(botanicalLeafSvg(fx, fy, ang + 90, sc, n.color, (0.08 + hash(idx + k) * 0.08).toFixed(2)));
      }
    });

    // --- 4. Assemble Pure-Vector Botanical SVG World Tree ---
    const svg = [];
    svg.push(`
      <defs>
        <linearGradient id="trunkBarkGrad" x1="50%" y1="100%" x2="50%" y2="0%">
          <stop offset="0%" stop-color="#35260c"/>
          <stop offset="18%" stop-color="#14331f"/>
          <stop offset="56%" stop-color="#113c27"/>
          <stop offset="88%" stop-color="#1f5434"/>
          <stop offset="100%" stop-color="#3f6212"/>
        </linearGradient>
        <linearGradient id="barkGrad" x1="50%" y1="100%" x2="50%" y2="0%">
          <stop offset="0%" stop-color="#133824"/>
          <stop offset="48%" stop-color="#1a4e32"/>
          <stop offset="100%" stop-color="#2e6830"/>
        </linearGradient>
        <linearGradient id="rootBarkGrad" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stop-color="#23331a"/>
          <stop offset="42%" stop-color="#3f2d0f"/>
          <stop offset="100%" stop-color="#211806"/>
        </linearGradient>
        <linearGradient id="rootVeinGrad" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stop-color="#a3e635"/>
          <stop offset="38%" stop-color="#eab308"/>
          <stop offset="100%" stop-color="#ca8a04"/>
        </linearGradient>
        <radialGradient id="canopyNebulaL" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#10b981" stop-opacity="0.22"/>
          <stop offset="55%" stop-color="#065f46" stop-opacity="0.1"/>
          <stop offset="100%" stop-color="#020805" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="canopyNebulaR" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#84cc16" stop-opacity="0.19"/>
          <stop offset="55%" stop-color="#065f46" stop-opacity="0.09"/>
          <stop offset="100%" stop-color="#020805" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="canopyNebulaTop" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#bef264" stop-opacity="0.24"/>
          <stop offset="45%" stop-color="#10b981" stop-opacity="0.11"/>
          <stop offset="100%" stop-color="#020805" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="rootNebula" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#eab308" stop-opacity="0.22"/>
          <stop offset="55%" stop-color="#713f12" stop-opacity="0.09"/>
          <stop offset="100%" stop-color="#020805" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="apexStar" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#fefce8" stop-opacity="1"/>
          <stop offset="18%" stop-color="#bef264" stop-opacity="0.8"/>
          <stop offset="55%" stop-color="#10b981" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="#020805" stop-opacity="0"/>
        </radialGradient>
      </defs>
    `);

    // Layer 0: Painterly Multi-Lobed Cosmic World Tree Canopy Aura
    svg.push('<g class="ygg-nebula">');
    svg.push('<ellipse cx="1800" cy="680" rx="880" ry="520" fill="url(#canopyNebulaTop)"/>');
    svg.push('<ellipse cx="1020" cy="1160" rx="760" ry="480" fill="url(#canopyNebulaL)"/>');
    svg.push('<ellipse cx="2580" cy="1150" rx="760" ry="470" fill="url(#canopyNebulaR)"/>');
    svg.push('<ellipse cx="1800" cy="1970" rx="1150" ry="340" fill="url(#rootNebula)"/>');
    svg.push('</g>');

    // Subtle End-of-Time Starfield & Floating Magic Pollen Motes
    svg.push('<g class="ygg-stars">');
    for (let s = 0; s < 280; s++) {
      const sx = Math.round(hash(s + 3) * WORLD_W);
      const sy = Math.round(hash(s + 229) * WORLD_H);
      const sr = (0.7 + hash(s + 467) * 2.1).toFixed(1);
      const so = (0.14 + hash(s + 711) * 0.56).toFixed(2);
      const sc = s % 7 === 0 ? '#fef08a' : (s % 4 === 0 ? '#bef264' : '#a7f3d0');
      svg.push(`<circle cx="${sx}" cy="${sy}" r="${sr}" fill="${sc}" opacity="${so}"/>`);
    }
    svg.push('</g>');

    // Ultra-refined Citadel at the End of Time concentric timeline arcs
    svg.push('<g fill="none" stroke-linecap="round">');
    svg.push('<ellipse cx="1800" cy="1080" rx="1540" ry="860" stroke="#84cc16" stroke-opacity="0.045" stroke-width="1.8" stroke-dasharray="10 20"/>');
    svg.push('<ellipse cx="1800" cy="1020" rx="1120" ry="670" stroke="#10b981" stroke-opacity="0.06" stroke-width="1.5"/>');
    svg.push('<circle cx="1800" cy="700" r="460" stroke="#bef264" stroke-opacity="0.05" stroke-width="1.4" stroke-dasharray="6 14"/>');
    svg.push('</g>');

    // Layer 1: GPU-Free Layered Bioluminescent Back-Aura (zero feGaussianBlur lag!)
    svg.push(`<g class="ygg-aura" fill="none" stroke-linecap="round">${auraPaths.join('')}</g>`);

    // Layer 2: Delicate Layered Botanical Foliage Leaves
    svg.push(`<g class="ygg-foliage">${foliage.join('')}</g>`);

    // Layer 3: Sculpted Tapered Bark Polygons (Roots + Braided Trunk + Boughs + Sub-Branches)
    svg.push(`<g class="ygg-bark" stroke="#2c6f48" stroke-opacity="0.14" stroke-width="1" stroke-linejoin="round">${barkPaths.join('')}</g>`);

    // Layer 4: Luminous Loki Timeline Energy Veins + Outer Curling Cosmic Tendrils (filter-free!)
    svg.push(`<g class="ygg-veins-layer" fill="none" stroke-linecap="round">${veinPaths.join('')}${tendrilPaths.join('')}</g>`);

    // Crown Apex Star Burst (pure radial gradient - zero SVG filter overhead!)
    svg.push('<circle class="ygg-apex-pulse" cx="1800" cy="235" r="115" fill="url(#apexStar)"/>');
    svg.push('<path d="M 1800 194 L 1807 228 L 1842 235 L 1807 242 L 1800 276 L 1793 242 L 1758 235 L 1793 228 Z" fill="#fefce8"/>');

    // Layer 5: Short Curved Botanical Twigs Linking Each Medallion Straight to Its Branch!
    const twigs = [];
    const leaves = [];
    nodes.forEach(n => {
      const anchor = n.skel && n.skel.length ? nearestPointOnSkeleton(n.x, n.y, n.skel) : { x: n.tx, y: n.ty };
      const dx = n.x - anchor.x;
      const dy = n.y - anchor.y;
      const len = Math.hypot(dx, dy) || 1;
      const bend = Math.min(26, len * 0.24) * (hash(n.it.id * 19) > 0.5 ? 1 : -1);
      const mx = (anchor.x + n.x) * 0.5 - (dy / len) * bend;
      const my = (anchor.y + n.y) * 0.5 + (dx / len) * bend;
      twigs.push(`<path class="ygg-twig" data-univ="${escapeHtml(n.univ)}" d="M ${anchor.x.toFixed(1)} ${anchor.y.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${n.x.toFixed(1)} ${n.y.toFixed(1)}" fill="none" stroke="${n.color}" stroke-opacity="0.46" stroke-width="2.1" stroke-linecap="round"/>`);

      const essCls = ESSENTIAL_IDS.has(n.it.id) ? ' is-essential' : '';
      const fb = n.it.poster_portrait_fallback || `poster/portrait/${n.it.id}.jpg`;
      leaves.push(
        `<button type="button" class="ygg-leaf${essCls}" data-id="${n.it.id}" data-univ="${escapeHtml(n.univ)}" style="left:${n.x.toFixed(1)}px;top:${n.y.toFixed(1)}px;--bc:${n.color};" aria-label="${escapeHtml(n.it.title)} (${n.it.year})">
          <img class="ygg-leaf-img" src="/${n.it.poster_portrait}?${ASSET_VERSION}" onerror="this.onerror=null;this.src='/${fb}?${ASSET_VERSION}';" alt="" width="120" height="120" loading="eager" decoding="async" draggable="false" />
        </button>`
      );
    });
    svg.push(`<g class="ygg-twigs-layer">${twigs.join('')}</g>`);

    // Subtle rising cosmic firefly motes in foreground sky (filter-free!)
    svg.push('<g class="ygg-motes">');
    for (let m = 0; m < 44; m++) {
      const mx = Math.round(380 + hash(m * 13 + 7) * 2840);
      const my = Math.round(280 + hash(m * 29 + 11) * 1950);
      const mr = (1.6 + hash(m * 7 + 3) * 2.4).toFixed(1);
      const mc = m % 3 === 0 ? '#fef08a' : (m % 2 === 0 ? '#bef264' : '#6ee7b7');
      svg.push(`<circle cx="${mx}" cy="${my}" r="${mr}" fill="${mc}" opacity="${(0.32 + hash(m * 5) * 0.4).toFixed(2)}"/>`);
    }
    svg.push('</g>');

    // --- 5. Guaranteed Zero-Overlap Universe Branch Labels + Fine Tip Connectors ---
    const labelConnectors = [];
    const labelsHtml = [];
    const ddItems = [
      `<button type="button" class="ygg-dd-opt is-selected" role="option" data-univ="all" data-color="#a3e635">
        <span class="ygg-dd-opt-left"><i class="ygg-dd-opt-dot" style="background:#a3e635;box-shadow:0 0 8px #a3e635;"></i><span>All Universes</span></span>
        <span class="ygg-dd-opt-count">${items.length}</span>
      </button>`
    ];

    function rectHitsAnyNode(cx, cy, halfW, halfH) {
      const pad = LEAF_SIZE * 0.5 + 22;
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (Math.abs(n.x - cx) < halfW + pad && Math.abs(n.y - cy) < halfH + pad) return true;
      }
      return false;
    }

    Object.entries(UNIVERSES).forEach(([name, cfg]) => {
      const cnt = (byUniv.get(name) || []).length;
      const tipPt = cfg.pts[cfg.pts.length - 1];
      const estHalfW = (cfg.label.length * 14.5 + 98) * 0.5;
      const estHalfH = 34;
      let lx = cfg.labelAnchor[0];
      let ly = cfg.labelAnchor[1];
      const [dx, dy] = cfg.labelDir || [0, -1];
      const dLen = Math.hypot(dx, dy) || 1;
      const ux = dx / dLen, uy = dy / dLen;
      for (let tries = 0; tries < 30 && rectHitsAnyNode(lx, ly, estHalfW, estHalfH); tries++) {
        lx += ux * 28;
        ly += uy * 28;
      }
      // If horizontal edge clamped us while still overlapping a node, lift vertically clear!
      const clX = Math.max(estHalfW + 24, Math.min(WORLD_W - estHalfW - 24, lx));
      if (clX !== lx) {
        lx = clX;
        const vDir = ly > 1200 ? 1 : -1;
        for (let tries = 0; tries < 24 && rectHitsAnyNode(lx, ly, estHalfW, estHalfH); tries++) {
          ly += vDir * 24;
        }
      }
      ly = Math.max(66, Math.min(WORLD_H - 42, ly));

      if (cfg.mode !== 'crown' && cfg.mode !== 'roots') {
        labelConnectors.push(`<line class="ygg-label-link" data-univ="${escapeHtml(name)}" x1="${tipPt[0].toFixed(1)}" y1="${tipPt[1].toFixed(1)}" x2="${lx.toFixed(1)}" y2="${ly.toFixed(1)}" stroke="${cfg.color}" stroke-opacity="0.34" stroke-width="1.5" stroke-dasharray="4 6"/>`);
        labelConnectors.push(`<circle cx="${tipPt[0].toFixed(1)}" cy="${tipPt[1].toFixed(1)}" r="4" fill="${cfg.vein}" opacity="0.78"/>`);
      }

      labelsHtml.push(`<div class="ygg-branch-label" data-univ="${escapeHtml(name)}" style="left:${lx.toFixed(1)}px;top:${ly.toFixed(1)}px;--bc:${cfg.color};"><i class="ygg-lbl-dot"></i><span>${escapeHtml(cfg.label)}</span><small>${cnt}</small></div>`);
      ddItems.push(
        `<button type="button" class="ygg-dd-opt" role="option" data-univ="${escapeHtml(name)}" data-color="${cfg.color}">
          <span class="ygg-dd-opt-left"><i class="ygg-dd-opt-dot" style="background:${cfg.color};box-shadow:0 0 8px ${cfg.color};"></i><span>${escapeHtml(cfg.label)}</span></span>
          <span class="ygg-dd-opt-count">${cnt}</span>
        </button>`
      );
    });
    svg.push(`<g class="ygg-label-links">${labelConnectors.join('')}</g>`);

    yggTreeSvg.innerHTML = svg.join('');
    yggLeavesLayer.innerHTML = leaves.join('');
    yggLabelsLayer.innerHTML = labelsHtml.join('');
    yggUniverseMenu.innerHTML = ddItems.join('');
  }

  function bakeTreeToCanvas() {
    if (!yggTreeCanvas || !yggTreeSvg || typeof Blob === 'undefined' || typeof URL === 'undefined') return;
    const ctx = yggTreeCanvas.getContext('2d');
    if (!ctx) return;
    const seq = ++bakeSeq;
    const xml = new XMLSerializer().serializeToString(yggTreeSvg);
    const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      if (seq !== bakeSeq) { URL.revokeObjectURL(url); return; }
      ctx.clearRect(0, 0, WORLD_W, WORLD_H);
      ctx.drawImage(img, 0, 0, WORLD_W, WORLD_H);
      yggTreeSvg.classList.add('is-baked');
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  function applyFiltersAndState() {
    const q = searchQuery.trim().toLowerCase();
    yggLeavesLayer.querySelectorAll('.ygg-leaf').forEach(leaf => {
      const id = parseInt(leaf.dataset.id, 10);
      const it = itemsById.get(id);
      if (!it) return;
      const u = universeById.get(id);
      const w = watchedSet.has(id), wg = watchingSet.has(id), sk = skippedSet.has(id);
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

    // Only re-rasterize the single GPU tree texture when activeUniverse changes!
    if (lastBakedUniverse !== activeUniverse) {
      lastBakedUniverse = activeUniverse;
      yggTreeSvg.querySelectorAll('.ygg-label-link').forEach(ln => {
        ln.setAttribute('stroke-opacity', (activeUniverse === 'all' || ln.dataset.univ === activeUniverse) ? '0.34' : '0.05');
      });
      yggTreeSvg.querySelectorAll('.ygg-twig').forEach(tw => {
        tw.setAttribute('stroke-opacity', (activeUniverse === 'all' || tw.dataset.univ === activeUniverse) ? '0.46' : '0.05');
      });
      yggTreeSvg.querySelectorAll('.ygg-vein').forEach(v => {
        v.setAttribute('opacity', (activeUniverse === 'all' || v.dataset.univ === activeUniverse) ? '0.82' : '0.16');
      });
      bakeTreeToCanvas();
    }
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
    let x = e.clientX + 18, y = e.clientY + 14;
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
          ctx.strokeStyle = `rgba(34, 197, 94, ${(t * 0.22).toFixed(3)})`;
          ctx.lineWidth = Math.max(1.5, t * 11);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();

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

  function setupListeners() {
    yggViewport.addEventListener('pointerdown', e => {
      if (e.target.closest('.ygg-leaf')) return;
      isPanning = true;
      dragStartX = e.clientX; dragStartY = e.clientY;
      panStartX = panX; panStartY = panY;
      yggViewport.classList.add('is-panning', 'is-interacting');
      yggViewport.setPointerCapture(e.pointerId);
    });
    yggViewport.addEventListener('pointermove', e => {
      if (!isPanning) return;
      panX = panStartX + (e.clientX - dragStartX);
      panY = panStartY + (e.clientY - dragStartY);
      applyTransform(false);
    });
    const endPan = () => {
      isPanning = false;
      yggViewport.classList.remove('is-panning', 'is-interacting');
    };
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

    yggUniverseBtn.addEventListener('click', e => { e.stopPropagation(); toggleUniverseDd(); });
    yggUniverseMenu.addEventListener('click', e => {
      const opt = e.target.closest('.ygg-dd-opt');
      if (!opt) return;
      activeUniverse = opt.dataset.univ;
      const color = opt.dataset.color || '#a3e635';
      yggUniverseLabel.textContent = `${opt.querySelector('.ygg-dd-opt-left span').textContent.trim()} (${opt.querySelector('.ygg-dd-opt-count').textContent.trim()})`;
      yggUniverseDot.style.background = color;
      yggUniverseDot.style.boxShadow = `0 0 8px ${color}`;
      yggUniverseMenu.querySelectorAll('.ygg-dd-opt').forEach(b => b.classList.toggle('is-selected', b === opt));
      toggleUniverseDd(false);
      applyFiltersAndState();
    });
    document.addEventListener('click', e => { if (!yggUniverseDd.contains(e.target)) toggleUniverseDd(false); });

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
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); toggleUniverseDd(false); } });
    window.addEventListener('resize', fitTree, { passive: true });
  }

  loadStorage();
  buildTree();
  applyFiltersAndState();
  fitTree();
  setupListeners();
  initSmokeTrail();
})();
