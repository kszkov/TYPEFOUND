/**
 * TYPEFOUND — Interactive Typography Encyclopedia Engine
 * Vanilla JavaScript · Zero Frameworks · GitHub Pages Subpath Ready
 */
(function () {
  'use strict';

  const DATA = window.TYPEFOUND_DATA || {};
  const TYPEFACES = DATA.TYPEFACES || [];
  const CLASSIFICATIONS = DATA.CLASSIFICATIONS || [];
  const GLOSSARY = DATA.GLOSSARY || [];
  const HISTORY = DATA.HISTORY || [];
  const ANATOMY = DATA.ANATOMY || [];

  /* Safe localStorage helpers (handles private browsing or restricted iframes) */
  function readStorage(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_err) {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (_err) {
      /* Ignore storage quota or sandbox restrictions silently */
    }
  }

  /* HTML escape helper to prevent XSS in dynamic templates */
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* Application State */
  const state = {
    view: 'home',
    lastListView: 'library',
    activeDetailId: null,
    heroIndex: 0,
    filterClass: 'All',
    searchQuery: '',
    sortBy: 'name-asc',
    favorites: readStorage('tf_favorites', []),
    compareIds: readStorage('tf_compare', ['eb-garamond', 'inter', 'arvo']).slice(0, 3),
    theme: readStorage('tf_theme', 'light'),
    activeAnatomyId: 'baseline',
    glossaryQuery: '',
    glossaryCategory: 'All',
    searchFocusIdx: -1,
    lab: {
      fontId: 'bodoni-moda',
      weight: '400',
      size: 48,
      spacing: 0,
      lineHeight: 1.2,
      align: 'center',
      italic: false,
      uppercase: false,
      decoration: 'none',
      textColor: '#211E19',
      bgColor: '#F1E9D8',
      text: 'The Art of Proportion & Ink'
    }
  };

  /* Ensure saved compare IDs correspond to valid records */
  state.compareIds = state.compareIds.filter(id => TYPEFACES.some(t => t.id === id));
  if (state.compareIds.length === 0 && TYPEFACES.length >= 3) {
    state.compareIds = [TYPEFACES[0].id, TYPEFACES[6].id, TYPEFACES[12].id];
  }

  /* Toast feedback helper */
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  /* Dynamically load all 36 specimen Google Fonts in clean batches */
  function loadSpecimenFonts() {
    const coreSkip = new Set(['bodoni-moda', 'crimson-pro', 'ibm-plex-mono', 'libre-baskerville', 'playfair-display', 'unifraktur-cook']);
    const families = TYPEFACES.filter(t => !coreSkip.has(t.id)).map(t => t.googleFamily);
    const chunkSize = 15;
    for (let i = 0; i < families.length; i += chunkSize) {
      const chunk = families.slice(i, i + chunkSize);
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?' + chunk.map(f => 'family=' + f).join('&') + '&display=swap';
      document.head.appendChild(link);
    }
  }

  /* Lookup helpers */
  function getTypeface(id) {
    return TYPEFACES.find(t => t.id === id) || null;
  }

  function formatYear(year) {
    return (typeof year === 'number' && !isNaN(year)) ? String(year) : 'Undocumented';
  }

  function updateBadges() {
    const favBadge = document.getElementById('fav-count-badge');
    const cmpBadge = document.getElementById('compare-count-badge');
    const libCmp = document.getElementById('library-cmp-inline');
    if (favBadge) favBadge.textContent = String(state.favorites.length);
    if (cmpBadge) cmpBadge.textContent = String(state.compareIds.length);
    if (libCmp) libCmp.textContent = String(state.compareIds.length);
  }

  /* Theme handling */
  function applyTheme(theme) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', state.theme);
    const lbl = document.getElementById('theme-toggle-label');
    if (lbl) lbl.textContent = state.theme === 'dark' ? 'Day Paper' : 'Night Press';
    writeStorage('tf_theme', state.theme);
  }

  /* Navigation & View Switching */
  function navigate(viewName, detailId) {
    if (viewName === 'detail' && detailId) {
      state.activeDetailId = detailId;
    } else if (viewName === 'library' || viewName === 'favorites' || viewName === 'home') {
      state.lastListView = viewName;
    }
    state.view = viewName;

    document.querySelectorAll('.view-section').forEach(sec => {
      sec.classList.toggle('active', sec.id === 'view-' + viewName);
    });
    document.querySelectorAll('.site-nav .nav-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.nav === viewName);
    });

    /* Close mobile menu after navigation */
    const navList = document.getElementById('primary-nav-list');
    const menuBtn = document.getElementById('mobile-menu-btn');
    if (navList && menuBtn) {
      navList.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
    }

    if (viewName === 'detail') renderDetailView();
    if (viewName === 'compare') renderCompareView();
    if (viewName === 'favorites') renderFavoritesView();
    if (viewName === 'lab') syncLabUI();
    if (viewName === 'library') renderLibraryGrid();

    /* Update URL hash safely without breaking subpath routing */
    const targetHash = viewName === 'detail' && state.activeDetailId
      ? '#detail/' + state.activeDetailId
      : '#' + viewName;
    try {
      if (window.location.hash !== targetHash) {
        window.history.replaceState(null, '', targetHash);
      }
    } catch (_e) {
      /* Ignore history restrictions inside sandboxed preview */
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* Toggle Favorite */
  function toggleFavorite(id) {
    const tf = getTypeface(id);
    if (!tf) return;
    const idx = state.favorites.indexOf(id);
    if (idx === -1) {
      state.favorites.push(id);
      showToast('Saved "' + tf.name + '" to favorites');
    } else {
      state.favorites.splice(idx, 1);
      showToast('Removed "' + tf.name + '" from favorites');
    }
    writeStorage('tf_favorites', state.favorites);
    updateBadges();
    if (state.view === 'library') renderLibraryGrid();
    if (state.view === 'favorites') renderFavoritesView();
    if (state.view === 'detail') renderDetailView();
  }

  /* Toggle Compare (up to 3) */
  function toggleCompare(id) {
    const tf = getTypeface(id);
    if (!tf) return;
    const idx = state.compareIds.indexOf(id);
    if (idx !== -1) {
      state.compareIds.splice(idx, 1);
      showToast('Removed "' + tf.name + '" from comparison');
    } else if (state.compareIds.length >= 3) {
      showToast('Comparison holds up to 3 typefaces. Remove one first.');
      return;
    } else {
      state.compareIds.push(id);
      showToast('Added "' + tf.name + '" to comparison (' + state.compareIds.length + '/3)');
    }
    writeStorage('tf_compare', state.compareIds);
    updateBadges();
    if (state.view === 'library') renderLibraryGrid();
    if (state.view === 'compare') renderCompareView();
    if (state.view === 'detail') renderDetailView();
  }

  /* ======================================================================
     A. HOME / NEWSPAPER FRONT PAGE
     ====================================================================== */
  const heroSamples = [
    { id: 'bodoni-moda', text: 'Hamburgefonstiv & the craft of proportion.' },
    { id: 'unifraktur-cook', text: 'Chronicles of Movable Lead & Ink' },
    { id: 'playfair-display', text: 'Enlightenment Elegance on Aged Paper' },
    { id: 'arvo', text: 'Industrial Clarity for Broadside Presses' },
    { id: 'plus-jakarta-sans', text: 'Geometric Balance for the Modern Page' },
    { id: 'ibm-plex-mono', text: 'VOL. 01 // ARCHIVE SPECIMEN NO. 001' }
  ];

  function renderHeroSpecimen() {
    const sample = heroSamples[state.heroIndex % heroSamples.length];
    const tf = getTypeface(sample.id) || TYPEFACES[0];
    const lbl = document.getElementById('hero-spec-label');
    const yr = document.getElementById('hero-spec-year');
    const disp = document.getElementById('hero-spec-text');
    if (!lbl || !yr || !disp || !tf) return;
    lbl.textContent = 'Specimen 0' + (state.heroIndex + 1) + ' · ' + tf.name + ' — ' + tf.classification;
    yr.textContent = 'Doc. ' + formatYear(tf.year);
    disp.style.opacity = '0.2';
    setTimeout(() => {
      disp.style.fontFamily = tf.family;
      disp.textContent = sample.text;
      disp.style.opacity = '1';
    }, 120);
  }

  function renderHomeContent() {
    const featuredIds = ['eb-garamond', 'libre-baskerville', 'abril-fatface', 'plus-jakarta-sans', 'zilla-slab', 'courier-prime'];
    const featWrap = document.getElementById('home-featured-specimens');
    if (featWrap) {
      featWrap.innerHTML = featuredIds.map(id => {
        const tf = getTypeface(id);
        if (!tf) return '';
        return '<article class="mini-specimen-card" tabindex="0" role="button" data-open-detail="' + esc(tf.id) + '" aria-label="Inspect ' + esc(tf.name) + '">' +
          '<span class="mono-label">' + esc(tf.classification) + ' · ' + esc(formatYear(tf.year)) + '</span>' +
          '<div class="mini-specimen-glyph" style="font-family:' + esc(tf.family) + ';">Aa Gg &amp;</div>' +
          '<strong style="font-family:var(--font-headline); font-size:1.05rem;">' + esc(tf.name) + '</strong>' +
          '<div class="mono-label" style="margin-top:4px; font-size:0.65rem;">' + esc(tf.designer) + '</div>' +
          '</article>';
      }).join('');
    }

    const classWrap = document.getElementById('home-class-grid');
    if (classWrap) {
      const sampleMap = {
        'Serif': { glyph: 'Ag', fam: "'EB Garamond', Georgia, serif" },
        'Sans Serif': { glyph: 'Ag', fam: "'Inter', sans-serif" },
        'Slab Serif': { glyph: 'Ag', fam: "'Arvo', Georgia, serif" },
        'Script': { glyph: 'Ag', fam: "'Great Vibes', cursive" },
        'Display': { glyph: 'Ag', fam: "'Abril Fatface', Georgia, serif" },
        'Monospace': { glyph: 'Ag', fam: "'IBM Plex Mono', monospace" }
      };
      classWrap.innerHTML = CLASSIFICATIONS.map(c => {
        const s = sampleMap[c.id] || { glyph: 'Aa', fam: 'Georgia, serif' };
        return '<button type="button" class="class-pill-card" data-jump-class="' + esc(c.id) + '">' +
          '<span class="class-pill-sample" style="font-family:' + esc(s.fam) + ';">' + esc(s.glyph) + '</span>' +
          '<span class="mono-label" style="font-weight:600; color:var(--ink-main);">' + esc(c.name) + '</span>' +
          '</button>';
      }).join('');
    }

    const histWrap = document.getElementById('home-history-highlights');
    if (histWrap) {
      const picks = [HISTORY[2], HISTORY[4], HISTORY[8], HISTORY[11]].filter(Boolean);
      histWrap.innerHTML = picks.map(m =>
        '<div style="border-bottom:1px dotted var(--border-rule); padding:8px 0;">' +
        '<div class="mono-label" style="color:var(--editorial-red);">' + esc(m.period) + '</div>' +
        '<strong style="font-size:0.95rem;">' + esc(m.title) + '</strong>' +
        '</div>'
      ).join('');
    }

    const glosWrap = document.getElementById('home-glossary-highlights');
    if (glosWrap) {
      const picks = GLOSSARY.filter(g => ['Kerning', 'Leading', 'Ligature', 'X-Height', 'Aperture'].includes(g.term));
      const fallback = picks.length ? picks : GLOSSARY.slice(0, 4);
      glosWrap.innerHTML = fallback.map(g =>
        '<div style="border-bottom:1px dotted var(--border-rule); padding:8px 0;">' +
        '<strong style="font-family:var(--font-headline);">' + esc(g.term) + '</strong> ' +
        '<span style="font-size:0.86rem; color:var(--ink-secondary);">— ' + esc(g.definition) + '</span>' +
        '</div>'
      ).join('');
    }

    const stT = document.getElementById('stat-typefaces');
    const stG = document.getElementById('stat-glossary');
    const stH = document.getElementById('stat-history');
    if (stT) stT.textContent = String(TYPEFACES.length);
    if (stG) stG.textContent = String(GLOSSARY.length);
    if (stH) stH.textContent = String(HISTORY.length);

    renderHeroSpecimen();
  }

  /* ======================================================================
     B. TYPE LIBRARY
     ====================================================================== */
  function renderLibraryFilters() {
    const wrap = document.getElementById('library-class-filters');
    if (!wrap) return;
    const cats = ['All', ...CLASSIFICATIONS.map(c => c.id)];
    wrap.innerHTML = cats.map(cat =>
      '<button type="button" class="filter-chip ' + (state.filterClass === cat ? 'active' : '') + '" data-filter-class="' + esc(cat) + '">' + esc(cat) + '</button>'
    ).join('');
  }

  function createSpecimenCardHTML(tf) {
    const isFav = state.favorites.includes(tf.id);
    const isCmp = state.compareIds.includes(tf.id);
    return '<article class="specimen-card">' +
      '<div>' +
        '<div class="specimen-card-head">' +
          '<div>' +
            '<h3 class="specimen-card-name">' + esc(tf.name) + '</h3>' +
            '<div class="specimen-card-meta">' + esc(tf.classification) + ' · ' + esc(formatYear(tf.year)) + '</div>' +
          '</div>' +
          '<span class="mono-label" style="font-size:0.65rem;">' + esc(tf.weights.length) + ' Wt</span>' +
        '</div>' +
        '<div class="specimen-preview" style="font-family:' + esc(tf.family) + ';" data-open-detail="' + esc(tf.id) + '" role="button" tabindex="0" aria-label="View specimen details for ' + esc(tf.name) + '">' +
          esc(tf.specimen) +
        '</div>' +
        '<p style="font-size:0.82rem; color:var(--ink-secondary); margin:4px 0 0;">' + esc(tf.designer || 'Designer undocumented') + '</p>' +
      '</div>' +
      '<div class="specimen-card-foot">' +
        '<button type="button" class="btn btn-sm" data-open-detail="' + esc(tf.id) + '">Inspect</button>' +
        '<div class="card-action-group">' +
          '<button type="button" class="btn btn-sm ' + (isCmp ? 'cmp-active' : '') + '" data-toggle-cmp="' + esc(tf.id) + '" title="Compare typeface">' + (isCmp ? '✓ Compare' : '+ Compare') + '</button>' +
          '<button type="button" class="btn btn-sm ' + (isFav ? 'fav-active' : '') + '" data-toggle-fav="' + esc(tf.id) + '" aria-label="' + (isFav ? 'Remove favorite' : 'Save favorite') + '">' + (isFav ? '★' : '☆') + '</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function getFilteredTypefaces() {
    const q = state.searchQuery.trim().toLowerCase();
    const filtered = TYPEFACES.filter(tf => {
      if (state.filterClass !== 'All' && tf.classification !== state.filterClass) return false;
      if (!q) return true;
      const hay = [tf.name, tf.designer, tf.foundry, tf.classification, tf.substyle, tf.description].join(' ').toLowerCase();
      return hay.includes(q);
    });

    filtered.sort((a, b) => {
      if (state.sortBy === 'name-asc') return a.name.localeCompare(b.name);
      if (state.sortBy === 'name-desc') return b.name.localeCompare(a.name);
      if (state.sortBy === 'year-asc') return (a.year || 9999) - (b.year || 9999);
      if (state.sortBy === 'year-desc') return (b.year || -1) - (a.year || -1);
      return 0;
    });
    return filtered;
  }

  function renderLibraryGrid() {
    const grid = document.getElementById('library-grid');
    const lbl = document.getElementById('library-count-label');
    if (!grid) return;
    const list = getFilteredTypefaces();
    if (lbl) lbl.textContent = 'Showing ' + list.length + ' of ' + TYPEFACES.length + ' typefaces';

    if (list.length === 0) {
      grid.innerHTML = '<div class="empty-state">' +
        '<h3 style="font-family:var(--font-headline); margin:0 0 8px;">No Matching Typefaces</h3>' +
        '<p style="color:var(--ink-secondary); margin:0 0 14px;">Try broadening your search phrase or selecting another classification tab.</p>' +
        '<button type="button" class="btn" id="empty-reset-btn">Reset Library Filters</button>' +
        '</div>';
      const rbtn = document.getElementById('empty-reset-btn');
      if (rbtn) rbtn.addEventListener('click', resetLibraryFilters);
      return;
    }

    grid.innerHTML = list.map(createSpecimenCardHTML).join('');
  }

  function resetLibraryFilters() {
    state.filterClass = 'All';
    state.searchQuery = '';
    state.sortBy = 'name-asc';
    const si = document.getElementById('library-search-input');
    const ss = document.getElementById('library-sort-select');
    if (si) si.value = '';
    if (ss) ss.value = 'name-asc';
    renderLibraryFilters();
    renderLibraryGrid();
  }

  /* ======================================================================
     C. TYPEFACE DETAIL
     ====================================================================== */
  function renderDetailView() {
    const tf = getTypeface(state.activeDetailId) || TYPEFACES[0];
    if (!tf) return;
    const isFav = state.favorites.includes(tf.id);
    const isCmp = state.compareIds.includes(tf.id);

    const favBtn = document.getElementById('detail-fav-btn');
    const cmpBtn = document.getElementById('detail-cmp-btn');
    const backBtn = document.getElementById('detail-back-btn');
    if (favBtn) {
      favBtn.textContent = isFav ? '★ Saved Favorite' : '☆ Save Favorite';
      favBtn.classList.toggle('fav-active', isFav);
    }
    if (cmpBtn) {
      cmpBtn.textContent = isCmp ? '✓ In Comparison' : '+ Add to Compare';
      cmpBtn.classList.toggle('cmp-active', isCmp);
    }
    if (backBtn) {
      backBtn.textContent = state.lastListView === 'favorites' ? '← Back to Favorites' : '← Back to Type Library';
    }

    const related = TYPEFACES.filter(t => t.classification === tf.classification && t.id !== tf.id).slice(0, 3);
    const weightRows = tf.weights.map(w =>
      '<div class="weight-row">' +
        '<span class="mono-label" style="min-width:90px;">Weight ' + w + '</span>' +
        '<span style="font-family:' + esc(tf.family) + '; font-weight:' + w + '; font-size:1.35rem; flex:1;">Sphinx of black quartz, judge my vow.</span>' +
      '</div>'
    ).join('');

    const content = document.getElementById('detail-content');
    if (!content) return;
    content.innerHTML =
      '<div class="detail-hero">' +
        '<div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:10px;">' +
          '<span class="eyebrow">' + esc(tf.classification) + ' · ' + esc(tf.substyle) + '</span>' +
          '<span class="mono-label">Release: ' + esc(formatYear(tf.year)) + ' · ' + esc(tf.license) + '</span>' +
        '</div>' +
        '<h2 id="detail-name-heading" style="font-family:var(--font-display); font-size:clamp(2rem,4.5vw,3.2rem); margin:4px 0 8px;">' + esc(tf.name) + '</h2>' +
        '<div class="detail-specimen-giant" style="font-family:' + esc(tf.family) + ';">' + esc(tf.specimen) + '</div>' +
        '<div style="display:flex; gap:18px; flex-wrap:wrap; border-top:1px solid var(--border-rule); padding-top:12px;" class="mono-label">' +
          '<span>Designer: ' + esc(tf.designer || 'Undocumented') + '</span>' +
          '<span>Foundry: ' + esc(tf.foundry || 'Independent') + '</span>' +
          '<a href="' + esc(tf.sourceUrl) + '" target="_blank" rel="noopener noreferrer">Official Reference ↗</a>' +
        '</div>' +
      '</div>' +

      '<div class="detail-grid">' +
        '<div>' +
          '<div class="detail-panel">' +
            '<h3>Weight Specimens</h3>' +
            weightRows +
            (tf.hasItalic ? '<div class="weight-row"><span class="mono-label" style="min-width:90px;">Italic 400</span><span style="font-family:' + esc(tf.family) + '; font-style:italic; font-size:1.35rem; flex:1;">Graceful cursive rhythm in running prose.</span></div>' : '') +
          '</div>' +
          '<div class="detail-panel">' +
            '<h3>Character Set &amp; Numerals</h3>' +
            '<div class="mono-label" style="margin-bottom:4px;">Uppercase</div>' +
            '<p class="charset-block" style="font-family:' + esc(tf.family) + '; margin:0 0 14px;">ABCDEFGHIJKLMNOPQRSTUVWXYZ</p>' +
            '<div class="mono-label" style="margin-bottom:4px;">Lowercase</div>' +
            '<p class="charset-block" style="font-family:' + esc(tf.family) + '; margin:0 0 14px;">abcdefghijklmnopqrstuvwxyz</p>' +
            '<div class="mono-label" style="margin-bottom:4px;">Numerals &amp; Punctuation</div>' +
            '<p class="charset-block" style="font-family:' + esc(tf.family) + '; margin:0;">0123456789 · !? &amp; § ¶ — “” ‘’ () []</p>' +
          '</div>' +
          '<div class="detail-panel">' +
            '<h3>Editorial Reading Sample</h3>' +
            '<p style="font-family:' + esc(tf.family) + '; font-size:1.08rem; line-height:1.72; margin:0;">Typography is the quiet architecture that makes language visible. When well set on warm paper, the eye glides across stems, counters, and crossbars effortlessly—registering meaning before noticing the steel punch or vector curve behind each letter.</p>' +
          '</div>' +
        '</div>' +
        '<div>' +
          '<div class="detail-panel">' +
            '<h3>Historical Background</h3>' +
            '<p style="font-size:0.93rem; margin:0 0 10px;">' + esc(tf.description) + '</p>' +
            '<p style="font-size:0.86rem; color:var(--ink-secondary); margin:0;"><strong>Origin Note:</strong> ' + esc(tf.historicalOrigin) + '</p>' +
          '</div>' +
          '<div class="detail-panel">' +
            '<h3>Visual Characteristics</h3>' +
            '<ul class="class-list">' + tf.characteristics.map(c => '<li>' + esc(c) + '</li>').join('') + '</ul>' +
          '</div>' +
          '<div class="detail-panel">' +
            '<h3>Notable Applications</h3>' +
            '<ul class="class-list">' + tf.useCases.map(u => '<li>' + esc(u) + '</li>').join('') + '</ul>' +
          '</div>' +
          '<div class="detail-panel">' +
            '<h3>Related ' + esc(tf.classification) + ' Typefaces</h3>' +
            '<div style="display:flex; flex-direction:column; gap:8px;">' +
              related.map(r =>
                '<button type="button" class="btn" style="justify-content:space-between;" data-open-detail="' + esc(r.id) + '">' +
                  '<span>' + esc(r.name) + '</span><span>' + esc(formatYear(r.year)) + ' →</span>' +
                '</button>'
              ).join('') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  /* ======================================================================
     D. CLASSIFICATIONS
     ====================================================================== */
  function renderClassifications() {
    const wrap = document.getElementById('classifications-container');
    if (!wrap) return;
    const sampleMap = {
      'Serif': "'EB Garamond', Georgia, serif",
      'Sans Serif': "'Inter', sans-serif",
      'Slab Serif': "'Arvo', Georgia, serif",
      'Script': "'Pinyon Script', cursive",
      'Display': "'Abril Fatface', Georgia, serif",
      'Monospace': "'IBM Plex Mono', monospace"
    };

    wrap.innerHTML = CLASSIFICATIONS.map((c, idx) =>
      '<article class="classification-article">' +
        '<div>' +
          '<span class="eyebrow">0' + (idx + 1) + ' · ' + esc(c.latinNote) + '</span>' +
          '<h3 style="font-family:var(--font-display); font-size:2rem; margin:0 0 10px;">' + esc(c.name) + '</h3>' +
          '<p style="margin:0 0 12px;">' + esc(c.definition) + '</p>' +
          '<div class="mono-label" style="font-weight:600; margin-top:10px;">Main Characteristics</div>' +
          '<ul class="class-list">' + c.characteristics.map(ch => '<li>' + esc(ch) + '</li>').join('') + '</ul>' +
          '<p style="font-size:0.9rem; color:var(--ink-secondary); margin:10px 0 6px;"><strong>Historical Context:</strong> ' + esc(c.historicalContext) + '</p>' +
          '<p style="font-size:0.9rem; color:var(--ink-secondary); margin:0;"><strong>Applications:</strong> ' + esc(c.applications) + '</p>' +
        '</div>' +
        '<div class="class-specimen-box">' +
          '<div>' +
            '<span class="mono-label">Visual Specimen · ' + esc(c.name) + '</span>' +
            '<div class="class-giant-letters" style="font-family:' + esc(sampleMap[c.id]) + ';">Aa Bb Gg</div>' +
            '<p style="font-family:' + esc(sampleMap[c.id]) + '; font-size:1.25rem; line-height:1.35; margin:6px 0 14px;">Typography preserves thought across centuries.</p>' +
          '</div>' +
          '<div>' +
            '<div class="mono-label" style="margin-bottom:6px;">Representative Examples</div>' +
            '<div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:12px;">' +
              c.examples.map(exName => {
                const match = TYPEFACES.find(t => t.name === exName);
                return match
                  ? '<button type="button" class="btn btn-sm" data-open-detail="' + esc(match.id) + '">' + esc(exName) + '</button>'
                  : '<span class="mono-label">' + esc(exName) + '</span>';
              }).join('') +
            '</div>' +
            '<button type="button" class="btn btn-primary btn-sm" data-jump-class="' + esc(c.id) + '">Filter ' + esc(c.name) + ' in Library →</button>' +
          '</div>' +
        '</div>' +
      '</article>'
    ).join('');
  }

  /* ======================================================================
     E. TYPE LABORATORY + PNG EXPORT
     ====================================================================== */
  function populateLabFonts() {
    const sel = document.getElementById('lab-font-select');
    if (!sel) return;
    sel.innerHTML = TYPEFACES.map(tf =>
      '<option value="' + esc(tf.id) + '">' + esc(tf.name) + ' (' + esc(tf.classification) + ')</option>'
    ).join('');
  }

  function syncLabUI() {
    const tf = getTypeface(state.lab.fontId) || TYPEFACES[0];
    if (!tf) return;
    const sel = document.getElementById('lab-font-select');
    const wt = document.getElementById('lab-weight-select');
    const sz = document.getElementById('lab-size-range');
    const sp = document.getElementById('lab-spacing-range');
    const lh = document.getElementById('lab-lineheight-range');
    const dec = document.getElementById('lab-decoration-select');
    const tc = document.getElementById('lab-text-color');
    const bc = document.getElementById('lab-bg-color');
    const itBtn = document.getElementById('lab-italic-btn');
    const upBtn = document.getElementById('lab-upper-btn');
    const canvas = document.getElementById('lab-preview-canvas');
    const meta = document.getElementById('lab-stage-meta');

    if (sel) sel.value = tf.id;
    if (wt) wt.value = state.lab.weight;
    if (sz) sz.value = String(state.lab.size);
    if (sp) sp.value = String(state.lab.spacing);
    if (lh) lh.value = String(state.lab.lineHeight);
    if (dec) dec.value = state.lab.decoration;
    if (tc) tc.value = state.lab.textColor;
    if (bc) bc.value = state.lab.bgColor;

    document.getElementById('lab-size-val').textContent = state.lab.size + 'px';
    document.getElementById('lab-spacing-val').textContent = Number(state.lab.spacing).toFixed(2) + 'em';
    document.getElementById('lab-lineheight-val').textContent = Number(state.lab.lineHeight).toFixed(2);

    document.querySelectorAll('[data-align]').forEach(b => {
      b.classList.toggle('active', b.dataset.align === state.lab.align);
    });
    if (itBtn) {
      itBtn.classList.toggle('active', state.lab.italic);
      itBtn.setAttribute('aria-pressed', String(state.lab.italic));
    }
    if (upBtn) {
      upBtn.classList.toggle('active', state.lab.uppercase);
      upBtn.setAttribute('aria-pressed', String(state.lab.uppercase));
    }

    if (canvas) {
      canvas.style.fontFamily = tf.family;
      canvas.style.fontWeight = state.lab.weight;
      canvas.style.fontSize = state.lab.size + 'px';
      canvas.style.letterSpacing = state.lab.spacing + 'em';
      canvas.style.lineHeight = String(state.lab.lineHeight);
      canvas.style.textAlign = state.lab.align;
      canvas.style.fontStyle = state.lab.italic ? 'italic' : 'normal';
      canvas.style.textTransform = state.lab.uppercase ? 'uppercase' : 'none';
      canvas.style.textDecoration = state.lab.decoration;
      canvas.style.color = state.lab.textColor;
      canvas.style.backgroundColor = state.lab.bgColor;
      if (canvas.textContent !== state.lab.text && document.activeElement !== canvas) {
        canvas.textContent = state.lab.text;
      }
    }
    if (meta) {
      meta.textContent = tf.name + ' · ' + state.lab.size + 'px · Wt ' + state.lab.weight + (state.lab.italic ? ' · Italic' : '');
    }
  }

  /* Pure client-side HTML5 Canvas PNG export — zero external library dependency */
  async function exportLabSpecimenPNG() {
    const tf = getTypeface(state.lab.fontId) || TYPEFACES[0];
    const preview = document.getElementById('lab-preview-canvas');
    const rawText = (preview ? preview.innerText : state.lab.text) || 'TYPEFOUND Specimen';
    const text = state.lab.uppercase ? rawText.toUpperCase() : rawText;

    const width = 1280;
    const height = 720;
    const padX = 96;
    const maxTextWidth = width - padX * 2;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      showToast('Canvas export is unavailable in this browser.');
      return;
    }

    /* Attempt to wait for selected web font before painting */
    const fontSpec = (state.lab.italic ? 'italic ' : 'normal ') + state.lab.weight + ' ' + state.lab.size + 'px ' + tf.family;
    try {
      if (document.fonts && document.fonts.load) {
        await document.fonts.load(fontSpec, text.slice(0, 40));
      }
    } catch (_err) {
      /* Graceful fallback to system font if network font unavailable */
    }

    ctx.fillStyle = state.lab.bgColor;
    ctx.fillRect(0, 0, width, height);

    /* Subtle archival border frame */
    ctx.strokeStyle = 'rgba(157, 144, 120, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, width - 56, height - 56);

    /* Header metadata stamp */
    ctx.fillStyle = state.lab.textColor;
    ctx.globalAlpha = 0.65;
    ctx.font = '500 16px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('TYPEFOUND SPECIMEN PLATE · ' + tf.name.toUpperCase() + ' (' + tf.classification.toUpperCase() + ')', 56, 68);
    ctx.textAlign = 'right';
    ctx.fillText(state.lab.size + 'PX · WT ' + state.lab.weight + (state.lab.italic ? ' · ITALIC' : ''), width - 56, 68);
    ctx.globalAlpha = 1;

    /* Main specimen text with word wrapping and letter-spacing */
    ctx.font = fontSpec;
    ctx.fillStyle = state.lab.textColor;
    ctx.textBaseline = 'middle';
    const pxSpacing = Number(state.lab.spacing) * Number(state.lab.size);
    const lhPx = Number(state.lab.size) * Number(state.lab.lineHeight);

    function measureLine(str) {
      if (!pxSpacing) return ctx.measureText(str).width;
      return ctx.measureText(str).width + Math.max(0, str.length - 1) * pxSpacing;
    }

    const lines = [];
    text.split('\n').forEach(paragraph => {
      const words = paragraph.split(/\s+/);
      let current = '';
      words.forEach(w => {
        const test = current ? current + ' ' + w : w;
        if (measureLine(test) > maxTextWidth && current) {
          lines.push(current);
          current = w;
        } else {
          current = test;
        }
      });
      lines.push(current);
    });

    const totalH = lines.length * lhPx;
    let y = (height - totalH) / 2 + lhPx / 2;

    lines.forEach(line => {
      const lw = measureLine(line);
      let startX = padX;
      if (state.lab.align === 'center') startX = (width - lw) / 2;
      if (state.lab.align === 'right') startX = width - padX - lw;

      ctx.textAlign = 'left';
      if (!pxSpacing) {
        ctx.fillText(line, startX, y);
      } else {
        let cx = startX;
        for (let i = 0; i < line.length; i++) {
          ctx.fillText(line[i], cx, y);
          cx += ctx.measureText(line[i]).width + pxSpacing;
        }
      }

      /* Decoration line if active */
      if (state.lab.decoration !== 'none' && line.trim()) {
        ctx.strokeStyle = state.lab.textColor;
        ctx.lineWidth = Math.max(1.5, state.lab.size * 0.045);
        let dy = y;
        if (state.lab.decoration === 'underline') dy = y + state.lab.size * 0.42;
        if (state.lab.decoration === 'overline') dy = y - state.lab.size * 0.48;
        ctx.beginPath();
        ctx.moveTo(startX, dy);
        ctx.lineTo(startX + lw, dy);
        ctx.stroke();
      }
      y += lhPx;
    });

    /* Footer watermark line */
    ctx.globalAlpha = 0.5;
    ctx.font = '400 14px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('TYPEFOUND — VOL. 01 · A JOURNAL OF LETTERFORMS, PRINT & TYPOGRAPHY', width / 2, height - 48);
    ctx.globalAlpha = 1;

    try {
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = 'TYPEFOUND-' + tf.id + '-specimen.png';
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('Exported PNG specimen for ' + tf.name);
    } catch (_e) {
      showToast('Could not trigger file download in this browser preview.');
    }
  }

  /* ======================================================================
     F. FONT COMPARISON
     ====================================================================== */
  function renderCompareView() {
    const slots = [0, 1, 2];
    slots.forEach(i => {
      const sel = document.getElementById('compare-slot-' + i);
      if (!sel) return;
      sel.innerHTML = '<option value="">— Empty Slot —</option>' + TYPEFACES.map(tf =>
        '<option value="' + esc(tf.id) + '" ' + (state.compareIds[i] === tf.id ? 'selected' : '') + '>' + esc(tf.name) + ' (' + esc(tf.classification) + ')</option>'
      ).join('');
    });

    const sampleEl = document.getElementById('compare-sample-input');
    const sampleText = sampleEl ? sampleEl.value : 'Typography gives voice to the silent printed page.';
    const colsWrap = document.getElementById('compare-columns');
    if (!colsWrap) return;

    colsWrap.innerHTML = slots.map(i => {
      const tf = getTypeface(state.compareIds[i]);
      if (!tf) {
        return '<div class="compare-col" style="justify-content:center; align-items:center; text-align:center; color:var(--ink-faded); min-height:240px;">' +
          '<p class="mono-label">Slot ' + (i + 1) + ' Empty</p>' +
          '<p style="font-size:0.86rem;">Choose a typeface above or click "+ Compare" in the Type Library.</p>' +
          '</div>';
      }
      return '<article class="compare-col">' +
        '<div style="display:flex; justify-content:space-between; align-items:baseline; gap:8px;">' +
          '<h3 style="font-family:var(--font-headline); margin:0;">' + esc(tf.name) + '</h3>' +
          '<span class="mono-label">' + esc(tf.classification) + '</span>' +
        '</div>' +
        '<div class="compare-specimen" style="font-family:' + esc(tf.family) + ';">' + esc(sampleText) + '</div>' +
        '<div class="compare-attr"><span class="mono-label">Designer:</span> ' + esc(tf.designer || 'Undocumented') + '</div>' +
        '<div class="compare-attr"><span class="mono-label">Year:</span> ' + esc(formatYear(tf.year)) + '</div>' +
        '<div class="compare-attr"><span class="mono-label">Substyle:</span> ' + esc(tf.substyle) + '</div>' +
        '<div class="compare-attr"><span class="mono-label">Weights:</span> ' + esc(tf.weights.join(', ')) + '</div>' +
        '<div class="compare-attr" style="border-bottom:none;"><span class="mono-label">Key Trait:</span> ' + esc(tf.characteristics[0]) + '</div>' +
        '<button type="button" class="btn btn-sm" style="margin-top:12px;" data-open-detail="' + esc(tf.id) + '">Full Specimen Plate →</button>' +
      '</article>';
    }).join('');
  }

  /* ======================================================================
     G. HISTORY TIMELINE
     ====================================================================== */
  function renderHistory() {
    const wrap = document.getElementById('history-timeline');
    if (!wrap) return;
    wrap.innerHTML = HISTORY.map(m =>
      '<article class="timeline-item">' +
        '<div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">' +
          '<span class="timeline-period">' + esc(m.period) + '</span>' +
          '<span class="mono-label">' + esc(m.era) + '</span>' +
        '</div>' +
        '<h3 class="timeline-title">' + esc(m.title) + '</h3>' +
        '<p style="margin:0; font-size:0.94rem;">' + esc(m.summary) + '</p>' +
        '<div class="timeline-sig"><strong>Historical Significance:</strong> ' + esc(m.significance) + '</div>' +
        '<div class="mono-label" style="margin-top:10px; font-size:0.65rem;">Source Ref: ' + esc(m.reference) + '</div>' +
      '</article>'
    ).join('');
  }

  /* ======================================================================
     H. ANATOMY OF TYPE
     ====================================================================== */
  function renderAnatomy() {
    const btns = document.getElementById('anatomy-buttons');
    const card = document.getElementById('anatomy-info-card');
    const layer = document.getElementById('anatomy-highlight-layer');
    if (!btns || !card || !layer) return;

    btns.innerHTML = ANATOMY.map(a =>
      '<button type="button" class="anatomy-btn ' + (state.activeAnatomyId === a.id ? 'active' : '') + '" data-anatomy-id="' + esc(a.id) + '">' + esc(a.name) + '</button>'
    ).join('');

    const item = ANATOMY.find(a => a.id === state.activeAnatomyId) || ANATOMY[0];
    if (!item) return;

    let svgHighlight = '';
    if (item.highlightType === 'line') {
      svgHighlight = '<line x1="20" y1="' + item.y + '" x2="760" y2="' + item.y + '" stroke="var(--editorial-red)" stroke-width="4" opacity="0.88"/>' +
        '<rect x="20" y="' + (item.y - 9) + '" width="740" height="18" fill="var(--editorial-red)" opacity="0.12"/>';
    } else if (item.highlightType === 'rect') {
      const r = item.rect;
      svgHighlight = '<rect x="' + r.x + '" y="' + r.y + '" width="' + r.width + '" height="' + r.height + '" fill="var(--editorial-red)" opacity="0.22" stroke="var(--editorial-red)" stroke-width="2.5"/>';
    } else if (item.highlightType === 'circle') {
      svgHighlight = '<circle cx="' + item.cx + '" cy="' + item.cy + '" r="' + item.r + '" fill="var(--editorial-red)" opacity="0.22" stroke="var(--editorial-red)" stroke-width="2.5"/>';
    }
    layer.innerHTML = svgHighlight;

    card.innerHTML =
      '<span class="eyebrow">' + esc(item.category) + '</span>' +
      '<h3 style="font-family:var(--font-display); font-size:2rem; margin:2px 0 12px;">' + esc(item.name) + '</h3>' +
      '<p style="margin:0 0 14px; font-size:0.95rem;">' + esc(item.definition) + '</p>' +
      '<div class="mono-label" style="border-top:1px solid var(--border-rule); padding-top:10px;">' +
        'Plate Metric ' + (ANATOMY.indexOf(item) + 1) + ' of ' + ANATOMY.length + ' · Specimen: Hbopenﬁ' +
      '</div>';
  }

  /* ======================================================================
     I. TYPOGRAPHY GLOSSARY
     ====================================================================== */
  function renderGlossary() {
    const wrap = document.getElementById('glossary-list');
    if (!wrap) return;
    const q = state.glossaryQuery.trim().toLowerCase();
    const list = GLOSSARY.filter(g => {
      if (state.glossaryCategory !== 'All' && g.category !== state.glossaryCategory) return false;
      if (!q) return true;
      return (g.term + ' ' + g.definition + ' ' + g.example).toLowerCase().includes(q);
    });

    if (list.length === 0) {
      wrap.innerHTML = '<div class="empty-state"><p>No glossary entries match "' + esc(state.glossaryQuery) + '".</p></div>';
      return;
    }

    wrap.innerHTML = list.map(g =>
      '<article class="glossary-entry">' +
        '<div><h3 class="glossary-term">' + esc(g.term) + '</h3><span class="glossary-cat">' + esc(g.category) + '</span></div>' +
        '<p style="margin:6px 0 4px; font-size:0.9rem;">' + esc(g.definition) + '</p>' +
        '<p style="margin:0; font-size:0.82rem; font-style:italic; color:var(--ink-secondary);">Example: ' + esc(g.example) + '</p>' +
      '</article>'
    ).join('');
  }

  /* ======================================================================
     J. FAVORITES
     ====================================================================== */
  function renderFavoritesView() {
    const wrap = document.getElementById('favorites-grid');
    if (!wrap) return;
    const list = state.favorites.map(getTypeface).filter(Boolean);
    if (list.length === 0) {
      wrap.innerHTML = '<div class="empty-state">' +
        '<h3 style="font-family:var(--font-headline); margin:0 0 8px;">Your Specimen Drawer Is Empty</h3>' +
        '<p style="color:var(--ink-secondary); margin:0 0 14px;">Click the star button on any typeface in the Type Library to build your personal reference collection.</p>' +
        '<button type="button" class="btn btn-primary" data-nav="library">Browse Type Library</button>' +
        '</div>';
      return;
    }
    wrap.innerHTML = list.map(createSpecimenCardHTML).join('');
  }

  /* ======================================================================
     GLOBAL SEARCH MODAL
     ====================================================================== */
  function openSearchModal() {
    const modal = document.getElementById('search-modal');
    const input = document.getElementById('global-search-input');
    if (!modal || !input) return;
    modal.classList.add('open');
    state.searchFocusIdx = -1;
    renderGlobalSearchResults(input.value);
    setTimeout(() => input.focus(), 40);
  }

  function closeSearchModal() {
    const modal = document.getElementById('search-modal');
    if (modal) modal.classList.remove('open');
    state.searchFocusIdx = -1;
  }

  function renderGlobalSearchResults(rawQuery) {
    const wrap = document.getElementById('global-search-results');
    if (!wrap) return;
    const q = (rawQuery || '').trim().toLowerCase();
    const results = [];

    TYPEFACES.forEach(tf => {
      if (!q || (tf.name + ' ' + tf.classification + ' ' + tf.designer).toLowerCase().includes(q)) {
        results.push({ type: 'Typeface', label: tf.name, meta: tf.classification + ' · ' + formatYear(tf.year), action: () => navigate('detail', tf.id) });
      }
    });
    if (q) {
      GLOSSARY.forEach(g => {
        if ((g.term + ' ' + g.definition).toLowerCase().includes(q)) {
          results.push({ type: 'Glossary', label: g.term, meta: g.category, action: () => { state.glossaryQuery = g.term; document.getElementById('glossary-search-input').value = g.term; renderGlossary(); navigate('glossary'); } });
        }
      });
      HISTORY.forEach(m => {
        if ((m.title + ' ' + m.summary).toLowerCase().includes(q)) {
          results.push({ type: 'History', label: m.title, meta: m.period, action: () => navigate('history') });
        }
      });
    }

    const sliced = results.slice(0, 12);
    window._tfSearchActions = sliced.map(r => r.action);
    if (sliced.length === 0) {
      wrap.innerHTML = '<p style="color:var(--ink-secondary); text-align:center; padding:18px;">No records found for "' + esc(rawQuery) + '".</p>';
      return;
    }

    wrap.innerHTML = sliced.map((r, idx) =>
      '<div class="search-result-row" role="option" tabindex="0" data-search-idx="' + idx + '">' +
        '<div><strong>' + esc(r.label) + '</strong><div class="mono-label" style="font-size:0.64rem;">' + esc(r.meta) + '</div></div>' +
        '<span class="mono-label" style="color:var(--editorial-red);">' + esc(r.type) + ' →</span>' +
      '</div>'
    ).join('');
  }

  /* ======================================================================
     EVENT BINDINGS & INITIALIZATION
     ====================================================================== */
  function bindEvents() {
    /* Delegated click handler for dynamic navigation and cards */
    document.addEventListener('click', (e) => {
      const navTarget = e.target.closest('[data-nav]');
      if (navTarget) {
        navigate(navTarget.dataset.nav);
        return;
      }

      const detailTarget = e.target.closest('[data-open-detail]');
      if (detailTarget) {
        navigate('detail', detailTarget.dataset.openDetail);
        return;
      }

      const jumpClass = e.target.closest('[data-jump-class]');
      if (jumpClass) {
        state.filterClass = jumpClass.dataset.jumpClass;
        renderLibraryFilters();
        navigate('library');
        return;
      }

      const filterBtn = e.target.closest('[data-filter-class]');
      if (filterBtn) {
        state.filterClass = filterBtn.dataset.filterClass;
        renderLibraryFilters();
        renderLibraryGrid();
        return;
      }

      const favBtn = e.target.closest('[data-toggle-fav]');
      if (favBtn) {
        toggleFavorite(favBtn.dataset.toggleFav);
        return;
      }

      const cmpBtn = e.target.closest('[data-toggle-cmp]');
      if (cmpBtn) {
        toggleCompare(cmpBtn.dataset.toggleCmp);
        return;
      }

      const anatBtn = e.target.closest('[data-anatomy-id]');
      if (anatBtn) {
        state.activeAnatomyId = anatBtn.dataset.anatomyId;
        renderAnatomy();
        return;
      }

      const presetBtn = e.target.closest('[data-preset]');
      if (presetBtn) {
        state.lab.text = presetBtn.dataset.preset;
        const cv = document.getElementById('lab-preview-canvas');
        if (cv) cv.textContent = state.lab.text;
        syncLabUI();
        return;
      }

      const alignBtn = e.target.closest('[data-align]');
      if (alignBtn) {
        state.lab.align = alignBtn.dataset.align;
        syncLabUI();
        return;
      }

      const searchRow = e.target.closest('[data-search-idx]');
      if (searchRow) {
        const idx = Number(searchRow.dataset.searchIdx);
        closeSearchModal();
        if (window._tfSearchActions && window._tfSearchActions[idx]) {
          window._tfSearchActions[idx]();
        }
      }
    });

    /* Mobile nav drawer */
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const navList = document.getElementById('primary-nav-list');
    if (mobileBtn && navList) {
      mobileBtn.addEventListener('click', () => {
        const open = navList.classList.toggle('open');
        mobileBtn.setAttribute('aria-expanded', String(open));
      });
    }

    /* Theme toggle */
    document.getElementById('theme-toggle-btn').addEventListener('click', () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    });

    /* Hero specimen controls */
    document.getElementById('hero-next-spec').addEventListener('click', () => {
      state.heroIndex = (state.heroIndex + 1) % heroSamples.length;
      renderHeroSpecimen();
    });
    document.getElementById('hero-open-detail').addEventListener('click', () => {
      navigate('detail', heroSamples[state.heroIndex % heroSamples.length].id);
    });
    document.getElementById('hero-open-lab').addEventListener('click', () => {
      state.lab.fontId = heroSamples[state.heroIndex % heroSamples.length].id;
      navigate('lab');
    });

    /* Library toolbar */
    document.getElementById('library-search-input').addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderLibraryGrid();
    });
    document.getElementById('library-sort-select').addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderLibraryGrid();
    });
    document.getElementById('library-clear-btn').addEventListener('click', resetLibraryFilters);
    document.getElementById('random-typeface-btn').addEventListener('click', () => {
      const pick = TYPEFACES[Math.floor(Math.random() * TYPEFACES.length)];
      if (pick) navigate('detail', pick.id);
    });

    /* Detail view actions */
    document.getElementById('detail-back-btn').addEventListener('click', () => navigate(state.lastListView || 'library'));
    document.getElementById('detail-fav-btn').addEventListener('click', () => toggleFavorite(state.activeDetailId));
    document.getElementById('detail-cmp-btn').addEventListener('click', () => toggleCompare(state.activeDetailId));
    document.getElementById('detail-lab-btn').addEventListener('click', () => {
      if (state.activeDetailId) state.lab.fontId = state.activeDetailId;
      navigate('lab');
    });

    /* Lab controls */
    document.getElementById('lab-font-select').addEventListener('change', (e) => { state.lab.fontId = e.target.value; syncLabUI(); });
    document.getElementById('lab-weight-select').addEventListener('change', (e) => { state.lab.weight = e.target.value; syncLabUI(); });
    document.getElementById('lab-size-range').addEventListener('input', (e) => { state.lab.size = Number(e.target.value); syncLabUI(); });
    document.getElementById('lab-spacing-range').addEventListener('input', (e) => { state.lab.spacing = Number(e.target.value); syncLabUI(); });
    document.getElementById('lab-lineheight-range').addEventListener('input', (e) => { state.lab.lineHeight = Number(e.target.value); syncLabUI(); });
    document.getElementById('lab-decoration-select').addEventListener('change', (e) => { state.lab.decoration = e.target.value; syncLabUI(); });
    document.getElementById('lab-text-color').addEventListener('input', (e) => { state.lab.textColor = e.target.value; syncLabUI(); });
    document.getElementById('lab-bg-color').addEventListener('input', (e) => { state.lab.bgColor = e.target.value; syncLabUI(); });
    document.getElementById('lab-italic-btn').addEventListener('click', () => { state.lab.italic = !state.lab.italic; syncLabUI(); });
    document.getElementById('lab-upper-btn').addEventListener('click', () => { state.lab.uppercase = !state.lab.uppercase; syncLabUI(); });
    document.getElementById('lab-preview-canvas').addEventListener('input', (e) => { state.lab.text = e.target.innerText; });
    document.getElementById('lab-export-btn').addEventListener('click', exportLabSpecimenPNG);

    document.getElementById('lab-randomize-btn').addEventListener('click', () => {
      const randFont = TYPEFACES[Math.floor(Math.random() * TYPEFACES.length)];
      const palettes = [
        { fg: '#211E19', bg: '#F1E9D8' },
        { fg: '#963F32', bg: '#E9DFC8' },
        { fg: '#F1E9D8', bg: '#211E19' },
        { fg: '#1F302B', bg: '#EAE2CF' },
        { fg: '#2D241E', bg: '#D8C9A9' }
      ];
      const pal = palettes[Math.floor(Math.random() * palettes.length)];
      state.lab.fontId = randFont.id;
      state.lab.weight = String(randFont.weights[Math.floor(Math.random() * randFont.weights.length)]);
      state.lab.size = 34 + Math.floor(Math.random() * 44);
      state.lab.spacing = Number(((Math.random() * 0.14) - 0.02).toFixed(2));
      state.lab.lineHeight = Number((1.05 + Math.random() * 0.45).toFixed(2));
      state.lab.italic = randFont.hasItalic && Math.random() > 0.55;
      state.lab.uppercase = Math.random() > 0.7;
      state.lab.textColor = pal.fg;
      state.lab.bgColor = pal.bg;
      syncLabUI();
      showToast('Randomized desk with ' + randFont.name);
    });

    document.getElementById('lab-reset-btn').addEventListener('click', () => {
      state.lab = {
        fontId: 'bodoni-moda', weight: '400', size: 48, spacing: 0, lineHeight: 1.2,
        align: 'center', italic: false, uppercase: false, decoration: 'none',
        textColor: '#211E19', bgColor: '#F1E9D8', text: 'The Art of Proportion & Ink'
      };
      const cv = document.getElementById('lab-preview-canvas');
      if (cv) cv.textContent = state.lab.text;
      syncLabUI();
      showToast('Type Laboratory reset');
    });

    /* Compare slots */
    [0, 1, 2].forEach(i => {
      document.getElementById('compare-slot-' + i).addEventListener('change', (e) => {
        state.compareIds[i] = e.target.value;
        state.compareIds = state.compareIds.filter(Boolean);
        writeStorage('tf_compare', state.compareIds);
        updateBadges();
        renderCompareView();
      });
    });
    document.getElementById('compare-sample-input').addEventListener('input', renderCompareView);
    document.getElementById('compare-clear-btn').addEventListener('click', () => {
      state.compareIds = [];
      writeStorage('tf_compare', state.compareIds);
      updateBadges();
      renderCompareView();
    });

    /* Glossary controls */
    document.getElementById('glossary-search-input').addEventListener('input', (e) => {
      state.glossaryQuery = e.target.value;
      renderGlossary();
    });
    document.getElementById('glossary-cat-select').addEventListener('change', (e) => {
      state.glossaryCategory = e.target.value;
      renderGlossary();
    });

    /* Favorites clear */
    document.getElementById('fav-clear-all-btn').addEventListener('click', () => {
      if (state.favorites.length === 0) return;
      state.favorites = [];
      writeStorage('tf_favorites', state.favorites);
      updateBadges();
      renderFavoritesView();
      showToast('Cleared saved specimen collection');
    });

    /* Global search modal */
    document.getElementById('open-search-btn').addEventListener('click', openSearchModal);
    document.getElementById('close-search-btn').addEventListener('click', closeSearchModal);
    document.getElementById('search-modal').addEventListener('click', (e) => {
      if (e.target.id === 'search-modal') closeSearchModal();
    });
    document.getElementById('global-search-input').addEventListener('input', (e) => {
      state.searchFocusIdx = -1;
      renderGlobalSearchResults(e.target.value);
    });

    /* Keyboard shortcuts (suppressed while typing inside form controls) */
    document.addEventListener('keydown', (e) => {
      const modalOpen = document.getElementById('search-modal').classList.contains('open');
      const tag = (document.activeElement && document.activeElement.tagName) || '';
      const isEditing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (document.activeElement && document.activeElement.isContentEditable);

      if (e.key === 'Escape' && modalOpen) {
        closeSearchModal();
        return;
      }

      if (e.key === '/' && !isEditing && !modalOpen) {
        e.preventDefault();
        openSearchModal();
        return;
      }

      if (modalOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        const rows = Array.from(document.querySelectorAll('#global-search-results .search-result-row'));
        if (!rows.length) return;
        e.preventDefault();
        state.searchFocusIdx = e.key === 'ArrowDown'
          ? (state.searchFocusIdx + 1) % rows.length
          : (state.searchFocusIdx - 1 + rows.length) % rows.length;
        rows[state.searchFocusIdx].focus();
      }

      if (e.key === 'Enter' && document.activeElement) {
        if (document.activeElement.matches('[data-search-idx]')) {
          document.activeElement.click();
        } else if (document.activeElement.matches('[data-open-detail]')) {
          document.activeElement.click();
        } else if (document.activeElement.matches('.masthead-title')) {
          navigate('home');
        }
      }
    });

    /* Scroll to top button */
    const scrollBtn = document.getElementById('scroll-top-btn');
    window.addEventListener('scroll', () => {
      scrollBtn.classList.toggle('visible', window.scrollY > 360);
    }, { passive: true });
    scrollBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* Initial Boot */
  function init() {
    applyTheme(state.theme);
    loadSpecimenFonts();
    updateBadges();
    renderHomeContent();
    renderLibraryFilters();
    renderLibraryGrid();
    renderClassifications();
    populateLabFonts();
    syncLabUI();
    renderCompareView();
    renderHistory();
    renderAnatomy();
    renderGlossary();
    renderFavoritesView();
    bindEvents();

    /* Format publication date */
    const dateEl = document.getElementById('current-date-label');
    if (dateEl) {
      dateEl.textContent = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    }

    /* Restore hash route if present */
    const h = window.location.hash.replace(/^#/, '');
    if (h.startsWith('detail/')) {
      const id = h.slice(7);
      if (getTypeface(id)) navigate('detail', id);
    } else if (['home', 'library', 'classifications', 'lab', 'compare', 'history', 'anatomy', 'glossary', 'favorites'].includes(h)) {
      navigate(h);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
