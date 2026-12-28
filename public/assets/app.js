(() => {
  'use strict';
  // Only the shelf and daily selection are needed on the landing page.
  let shelf, shelfRequest, loading, failed = false;
  const termKey = term => term.field + '::' + term.name;
  let terms = [];
  let fields = [];
  function orderFields() {
    const marketingFieldIndex = fields.indexOf('Marketing');
    const digitalMarketingIndex = fields.indexOf('Digital Marketing');
    if (marketingFieldIndex >= 0 && digitalMarketingIndex >= 0 && digitalMarketingIndex !== marketingFieldIndex + 1) {
      const [digitalMarketingField] = fields.splice(digitalMarketingIndex, 1);
      fields.splice(fields.indexOf('Marketing') + 1, 0, digitalMarketingField);
    }
    const salesFieldIndex = fields.indexOf('Sales');
    if (salesFieldIndex >= 0 && fields.indexOf('Digital Marketing') >= 0 && salesFieldIndex !== fields.indexOf('Digital Marketing') + 1) {
      const [salesField] = fields.splice(salesFieldIndex, 1);
      fields.splice(fields.indexOf('Digital Marketing') + 1, 0, salesField);
    }
    const videoEditingFieldIndex = fields.indexOf('Video Editing');
    if (videoEditingFieldIndex >= 0 && fields.indexOf('Sales') >= 0 && videoEditingFieldIndex !== fields.indexOf('Sales') + 1) {
      const [videoEditingField] = fields.splice(videoEditingFieldIndex, 1);
      fields.splice(fields.indexOf('Sales') + 1, 0, videoEditingField);
    }
    const humanResourcesFieldIndex = fields.indexOf('Human Resources');
    if (humanResourcesFieldIndex >= 0 && fields.indexOf('Video Editing') >= 0 && humanResourcesFieldIndex !== fields.indexOf('Video Editing') + 1) {
      const [humanResourcesField] = fields.splice(humanResourcesFieldIndex, 1);
      fields.splice(fields.indexOf('Video Editing') + 1, 0, humanResourcesField);
    }
  }
  function deriveData() {
    fields = [...new Set(terms.map(t => t.field))];
    orderFields();
    baseTerms = terms.filter(t => !t.kind);
    lookup = new Map(terms.map(t => [`${t.field}::${t.name}`.toLowerCase(), t]));
    byName = new Map();
    for (const t of terms) {
      const key = t.name.toLowerCase();
      if (!byName.has(key)) byName.set(key, t);
    }
    if (!mapTerm) mapTerm = baseTerms[0] || terms[0] || null;
  }
  let baseTerms = [];
  let lookup = new Map();
  let byName = new Map();
  let mapTerm = null;
  let termsReady = false;
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const readStore = (key, fallback) => {
    try { const value = JSON.parse(localStorage.getItem(key)); return value ?? fallback; }
    catch { return fallback; }
  };
  function writeStore(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch { notify('Storage unavailable. Changes last only for this visit.'); return false; }
  }
  // Batches rapid keystrokes so a full 15k-term scan + sort runs once per pause, not per key.
  function debounce(fn, wait) {
    let timer = 0;
    return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), wait); };
  }
  let toastTimer, focusBeforeModal = null, activeTerm = null;
  let selectedField = 'All', selectedTopic = 'All', savedOnly = false, visibleCount = 12, sortOrder = 'relevance';
  let quizAnswer = null, quizLocked = false, quizRound = 0, quizScore = 0;
  let quizPool = [], quizMisses = [], quizTotal = 5;
  function readProgress(key) {
    const value = readStore(key, []);
    return new Set(Array.isArray(value) ? value.filter(k => typeof k === 'string') : []);
  }
  const mastered = readProgress('vocvia-mastered');
  const saved = readProgress('vocvia-saved');
  function migrateProgress(set, key) {
    // Legacy records only have a name. Match the catalogue's original first entry.
    const old = [...set];
    for (const name of old) {
      const term = byName.get(name.toLowerCase());
      if (!term || name.includes('::')) continue;
      set.delete(name);
      set.add(termKey(term));
    }
    if (old.some(name => !set.has(name))) writeStore(key, [...set]);
  }
  const legacyPaths = readStore('vocvia-path-progress', {});

  function notify(message) {
    $('toast-message').textContent = message;
    $('toast').classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('toast').classList.remove('show'), 2200);
  }
  function findTerm(name, field) {
    if (!name) return null;
    const q = String(name).toLowerCase().trim();
    if (field && lookup.has(`${field.toLowerCase()}::${q}`)) return lookup.get(`${field.toLowerCase()}::${q}`);
    if (byName.has(q)) return byName.get(q);
    const aliasMatch = terms.find(t => (Array.isArray(t.synonyms) ? t.synonyms : []).some(alias => normalizeSearch(alias) === normalizeSearch(q)) && (!field || t.field === field));
    if (aliasMatch) return aliasMatch;
    return terms.find(t => (!field || t.field === field) && t.name.toLowerCase().startsWith(q))
      || terms.find(t => (!field || t.field === field) && t.name.toLowerCase().includes(q))
      || terms.find(t => t.name.toLowerCase().includes(q)) || null;
  }
  const normalizeSearch = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
  const fieldAliases = {
    'Practical skills': ['practical skill', 'creative skills', 'creative and digital skills', 'digital skills', 'professional skills', 'skills', 'full stack development', 'full-stack development', 'fullstack development'],
    'Graphic design': ['graphic designing', 'graphics designing', 'graphics design', 'graphic designer'],
    'Web design': ['website design', 'website creation', 'web designing', 'web designer', 'frontend design', 'front end design', 'ui design'],
    'AI agents': ['ai assistant', 'ai assistants', 'ai agent', 'agentic ai', 'agentic systems', 'autonomous agent', 'ai automation'],
    'Automotive': ['automotive terms', 'automotive vocabulary', 'car vocabulary', 'car terminology', 'vehicle terminology', 'vehicle systems', 'auto repair', 'car repair', 'car repairs', 'vehicle repair', 'vehicle maintenance', 'car maintenance', 'car service', 'car mechanic', 'auto mechanic', 'automotive technician', 'mechanic work', 'what a mechanic works on', 'what does a mechanic work on', 'what does a mechanic do', 'what does a car mechanic do', 'work a car mechanic does', 'things a mechanic fixes', 'car handling', 'vehicle handling', 'how a car handles', 'how the car feels on the road', 'driving dynamics'],
    'Marketing': ['general marketing', 'marketing vocabulary', 'marketing basics'],
    'Digital Marketing': ['digital marketing terms', 'digital marketing vocabulary', 'online marketing', 'internet marketing', 'digital advertising', 'online advertising', 'internet advertising', 'content marketing', 'social media marketing', 'search engine optimization', 'seo', 'email marketing', 'performance marketing'],
    'Sales': ['sales terms', 'sales vocabulary', 'sales terminology', 'selling vocabulary', 'selling terms', 'sales process', 'professional selling'],
    'Video Editing': ['video editing terms', 'video editing vocabulary', 'video editing terminology', 'editing videos', 'video editor', 'video post production', 'post-production editing', 'editing footage'],
    'Human Resources': ['hr terms', 'hr vocabulary', 'human resources terms', 'human resources vocabulary', 'people operations', 'people ops', 'hr management', 'workforce administration'],
    'Product & UX': ['product design', 'ux design', 'user experience', 'user experience design', 'ui ux', 'ux ui', 'interaction design'],
    'Software engineering': ['software development', 'software developer', 'programming', 'coding', 'software engineering'],
    'Data & analytics': ['data analysis', 'data analytics', 'data science', 'business analytics', 'business intelligence', 'bi'],
    'Animation': ['2d animation', '3d animation', 'motion graphics', 'motion design', 'animated video'],
    '3D Modeling': ['3d modelling', 'mesh modeling', 'mesh modelling', 'digital sculpting'],
    'Robotics': ['robotics engineering', 'robot design'],
    'Computer Engineering': ['computer hardware engineering', 'hardware engineering'],
    'Game Development': ['game dev', 'video game development', 'videogame development'],
    'Prompt Engineering': ['prompt engineer', 'prompt design', 'prompting']
  };
  function editDistance(a, b, limit = 2) {
    if (Math.abs(a.length - b.length) > limit) return limit + 1;
    let prior = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const row = [i]; let best = i;
      for (let j = 1; j <= b.length; j++) {
        row[j] = Math.min(row[j - 1] + 1, prior[j] + 1, prior[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        best = Math.min(best, row[j]);
      }
      if (best > limit) return limit + 1;
      prior = row;
    }
    return prior[b.length];
  }
  // A full search compares many repeated words. Discard their distances after each query.
  function phraseScore(text, q, distances) {
    function near(word, candidate, limit) {
      if (Math.abs(candidate.length - word.length) > limit) return false;
      if (!distances) return editDistance(word, candidate, limit) <= limit;
      if (!distances.has(word)) distances.set(word, new Map());
      const cache = distances.get(word);
      if (!cache.has(candidate)) cache.set(candidate, editDistance(word, candidate, 2));
      return cache.get(candidate) <= limit;
    }
    if (!text || !q) return 0;
    if (text === q) return 1200;
    if (text.startsWith(q)) return 1020;
    if (text.includes(q)) return 850;
    const qWords = q.split(' '), words = text.split(' ');
    if (qWords.every(word => words.includes(word))) return 760;
    if (qWords.every(word => words.some(candidate => candidate.startsWith(word)))) return 650;
    if (qWords.length <= 5) {
      const matched = qWords.filter(word => words.some(candidate => {
        if (candidate.startsWith(word)) return true;
        const distanceLimit = word.length >= 6 ? 2 : word.length >= 4 ? 1 : 0;
        return distanceLimit > 0 && near(word, candidate, distanceLimit);
      })).length;
      if (matched === qWords.length) return 520;
      if (qWords.length > 1 && matched >= Math.ceil(qWords.length * 0.67)) return 360;
    }
    if (q.length >= 5 && words.some(word => near(q, word, 2))) return 430;
    return 0;
  }
  function aliasPhraseScore(text, q, distances) {
    if (!text || !q) return 0;
    if (q.includes(text)) return text === q ? 1200 : Math.max(660, 940 - (q.length - text.length) * 4);
    return phraseScore(text, q, distances);
  }
  const searchIndex = new WeakMap();
  function termIndex(term) {
    if (!searchIndex.has(term)) {
      searchIndex.set(term, {name:normalizeSearch(term.name), aliases:(term.synonyms || []).map(normalizeSearch)});
    }
    return searchIndex.get(term);
  }
  // First rank names and aliases, then topic and body text. Reserve edit
  // distance for misspellings rather than scanning every example on each key.
  function termSearchScore(term, key, field) {
    const row = termIndex(term);
    if (row.name === key) return 1600;
    if (row.aliases.includes(key)) return 1450;
    const penalty = term.kind ? 110 : 0;
    if (row.name.startsWith(key)) return 1250 - penalty + (field >= 700 ? 40 : 0);
    if (row.name.includes(' ' + key)) return 1150 - penalty;
    if (row.aliases.some(s => s.startsWith(key))) return 1000 - penalty;
    if (row.name.includes(key)) return 950 - penalty;
    if (row.aliases.some(s => s.includes(key))) return 900 - penalty;
    if (field >= 700) return Math.min(870, field - 90) - penalty;
    row.meta ??= normalizeSearch([term.topic, term.tags, term.family].join(' '));
    if (row.meta.includes(key)) return 610 - penalty;
    if (key.length < 3) return 0;
    row.body ??= normalizeSearch([term.definition, term.example, term.dailyExample, term.fieldExample].join(' '));
    if (row.body.includes(key)) return 425 - penalty;
    return 0;
  }
  function fieldSearchScore(field, query) {
    const key = normalizeSearch(query);
    return [field, ...(fieldAliases[field] || [])].reduce((score, value) => Math.max(score, aliasPhraseScore(normalizeSearch(value), key)), 0);
  }
  function inScope(term) {
    return (selectedField === 'All' || term.field === selectedField)
      && (selectedTopic === 'All' || term.topic === selectedTopic)
      && (initial === 'All' || firstLetter(term) === initial)
      && (!savedOnly || saved.has(termKey(term)));
  }
  function searchSuggestions(query, limit = 5, scope = 'home-search') {
    if (normalizeSearch(query).length < 2) return [];
    const allow = term => scope !== 'prompt-query' || $('prompt-field').value === 'All' || term.field === $('prompt-field').value;
    const rows = rankedTerms(query).filter(item => allow(item.term));
    const matches = [], represented = new Set();
    function add(item) {
      const {term,index,score} = item;
      matches.push({type:'term',term,index,score,label:term.name,sub:term.field});
      represented.add(term.field);
    }
    for (const item of rows) {
      if (item.score < 1450 || matches.length === limit) break;
      add(item);
    }
    if (scope !== 'map-query' && matches.length < limit) {
      const top = fields.filter(field => allow({field})).map(field => ({field, score:fieldSearchScore(field, query)}))
        .sort((a,b) => b.score - a.score)[0];
      if (top?.score >= 700) {
        matches.push({...top,type:'field',label:top.field,sub:entries.get(top.field).length.toLocaleString() + ' terms'});

      }
    }
    for (const item of rows) {
      if (matches.length >= limit || item.score < Math.min(800, rows[0].score - 250)) break;
      if (!represented.has(item.term.field)) add(item);
    }
    for (const item of rows) {
      if (matches.length === limit) break;
      if (!matches.some(m => m.term === item.term)) add(item);
    }
    return matches;
  }
  function closeAllSearchSuggestions() {
    document.querySelectorAll('.search-suggestions').forEach(panel => {
      panel.hidden = true;
      const input = document.querySelector(`[aria-controls="${panel.id}"]`);
      if (input) input.setAttribute('aria-expanded', 'false');
    });
  }
  function setMoreMenuOpen(open) {
    const group = $('nav-more-group'), trigger = $('nav-more-trigger');
    if (!group || !trigger) return;
    $('nav-more-menu').hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
  }
  function closeMoreMenu() {
    setMoreMenuOpen(false);
  }
  let lastRanking;
  function rankedTerms(query) {
    const key = normalizeSearch(query);
    if (lastRanking?.terms === terms && lastRanking.count === terms.length && lastRanking.key === key) {
      return lastRanking.results;
    }
    if (!key) return [];
    const scores = new Map(fields.map(field => [field, fieldSearchScore(field, key)]));
    const results = terms.map((term, index) => ({
      term, index, score: termSearchScore(term, key, scores.get(term.field))
    })).filter(item => item.score >= 300)
      .sort((a, b) => b.score - a.score || a.term.name.localeCompare(b.term.name));
    if (key.length >= 4 && key.length <= 64 && (!results.length || results[0].score < 900)) {
      const seen = new Set(results.map(r => r.term));
      const limit = key.length >= 7 ? 2 : 1;
      for (const [index,term] of terms.entries()) {
        const row = termIndex(term);
        if (!seen.has(term) && [row.name,...row.aliases].some(n => editDistance(n, key, limit) <= limit))
          results.push({term,index,score:890});
      }
      results.sort((a,b) => b.score - a.score);
    }
    lastRanking = {terms, count:terms.length, key, results};
    return results;
  }
  // A short crossfade keeps navigation anchored between views.
  const pages = Array.from(document.querySelectorAll('.view'), page => page.id.slice(5));
  let pendingTurn, navigationId = 0;
  function setView(name, options = {}) {
    if (!pages.includes(name)) return;
    const coversOnly = name === 'fields' && $('fields-grid').classList.contains('covers');
    if (name !== 'home' && !coversOnly) loadCatalogue();
    const current = document.body.dataset.currentView;
    const id = ++navigationId;
    pendingTurn?.skipTransition();
    const draw = () => {
      if (id !== navigationId) return;
      renderView(name, options);
      updateHero();
      if (options.focusSearch) $('explore-query').focus();
    };
    if (options.initial || name === current || reducedMotion.matches) return draw();
    if (!document.startViewTransition) {
      draw();
      const direction = pages.indexOf(name) > pages.indexOf(current) ? 1 : -1;
      $('view-' + name).animate?.([
        {transform: `translateX(${direction * 10}px)`, opacity:0.32},
        {transform:'none', opacity:1}
      ], {duration:180, easing:'cubic-bezier(.2,.8,.22,1)'});
      return;
    }
    closeMoreMenu();
    closeAllSearchSuggestions();
    const turn = document.startViewTransition(draw);
    // A new tap can cancel a pending snapshot before the old one is ready.
    turn.ready.catch(error => {
      if (error.name !== 'AbortError') console.warn('Page turn unavailable', error);
    });
    pendingTurn = turn;
    turn.finished.then(() => {
      if (pendingTurn === turn) pendingTurn = null;
    });
  }
  function renderView(name, options) {
    const target = $(`view-${name}`);
    if (!target) return;
    document.body.dataset.currentView = name;
    closeAllSearchSuggestions();
    closeMoreMenu();
    document.querySelectorAll('.view').forEach(view => { view.hidden = view !== target; view.classList.toggle('active', view === target); });
    document.querySelectorAll('.nav-tab').forEach(tab => {
      const active = tab.dataset.view === name;
      tab.classList.toggle('active', active);
      if (active) tab.setAttribute('aria-current', 'page'); else tab.removeAttribute('aria-current');
    });
    $('nav-more-trigger').classList.toggle('active', ['map', 'paths'].includes(name));
    if (!options.keepScroll) window.scrollTo({ top: 0, behavior: 'instant' });
    if (name === 'home') { syncRail(); renderStudy(); }
    if (name === 'saved') renderSaved();
    if (name === 'paths') renderPaths();
    if (name === 'terms') { renderFilters(); renderLibrary(); }
    if (name === 'prompts') { renderPromptStudio(); }
    if (name === 'map') renderMap(mapTerm);
    if (name === 'practice' && termsReady && !quizAnswer) nextQuiz();
    if (location.hash !== `#${name}` && !options.fromHistory) history.pushState(null, '', `#${name}`);
    if (!options.keepScroll) $('workspace').focus({preventScroll:true});
  }

  // Theme control
  let storedTheme;
  try { storedTheme = localStorage.getItem('vocvia-concept-theme'); } catch {}
  function applyTheme(theme, persist = true) {
    document.documentElement.dataset.theme = theme;
    $('theme-toggle').setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    $('theme-toggle').title = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
    document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#101010' : '#ffffff';
    if (persist) { try { localStorage.setItem('vocvia-concept-theme', theme); } catch {} }
  }
  applyTheme(storedTheme || document.documentElement.dataset.theme || 'light', false);
  $('theme-toggle').addEventListener('click', () => applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));

  // Repeat the hero gesture on arrival so a quick tap can still see it.
  for (const link of document.querySelectorAll('.side-link')) {
    const heading = $(link.dataset.view + '-title');
    const symbol = link.querySelector('svg').cloneNode(true);
    symbol.classList.add('arrival-icon');
    heading.before(symbol);
  }

  // Multi-view navigation
  document.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', event => {
    event.preventDefault();
    if (button.dataset.view === 'terms' && document.body.dataset.currentView !== 'terms') {
      initial = selectedField = selectedTopic = 'All';
      savedOnly = false;
      visibleCount = 12;
      $('explore-query').value = '';
    }
    if (button.dataset.view === 'fields') {
      $('field-query').value = '';
      filterFields();
    }
    setView(button.dataset.view);
  }));
  const navMoreGroup = $('nav-more-group'), navMoreTrigger = $('nav-more-trigger');
  navMoreTrigger.addEventListener('click', () => setMoreMenuOpen($('nav-more-menu').hidden));
  navMoreGroup.addEventListener('focusout', event => {
    if (event.relatedTarget && !navMoreGroup.contains(event.relatedTarget)) closeMoreMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !$('nav-more-menu').hidden) navMoreTrigger.focus();
    if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey ||
        !$('term-modal').hidden || event.target.matches('input,textarea,select,[contenteditable]')) return;
    event.preventDefault();
    if (document.body.dataset.currentView === 'home') $('home-search').focus();
    else { setView('terms', {focusSearch:true}); }
  });
  document.addEventListener('pointerdown', event => {
    if (!navMoreGroup.contains(event.target)) closeMoreMenu();
    document.querySelectorAll('.search-suggestions:not([hidden])').forEach(panel => {
      const input = document.querySelector(`[aria-controls="${panel.id}"]`);
      if (!panel.contains(event.target) && input !== event.target) {
        panel.hidden = true;
        if (input) input.setAttribute('aria-expanded', 'false');
      }
    });
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') { closeMoreMenu(); closeAllSearchSuggestions(); }
  });
  // Field rows use real examples and counts from the catalogue.
  const samples = {
    'Web design': ['Responsive design', 'Wireframe', 'Accessibility'],
    'AI agents': ['System prompt', 'Tool use', 'Context window'],
    'Graphic design': ['Typography', 'Kerning', 'Color harmony'],
    'Video Editing': ['Timeline', 'Cutaway', 'Sequence'],
    'Marketing': ['Target audience', 'Buyer persona', 'Positioning']
  };
  // Cover coordinates follow the artwork, independent of catalogue load order.
  const covers = [
    ['Web design','AI agents','Graphic design','Video Editing','3D Modeling','Marketing'],
    ['Software engineering','Prompt Engineering','Robotics','Automotive',
     'Product & UX','Sales','Human Resources','Digital Marketing',
     'Data & analytics','Practical skills','Animation','Computer Engineering','Game Development']
  ];
  function artwork(field) {
    const sheet = covers[0].includes(field) ? 0 : 1;
    const cols = sheet ? 4 : 3, rows = sheet ? 4 : 2;
    const cell = covers[sheet].indexOf(field);
    if (cell < 0) return '<span class="art" aria-hidden="true"></span>';
    const x = cell % cols * 100 / (cols - 1);
    const y = Math.floor(cell / cols) * 100 / (rows - 1);
    return `<span class="art sheet-${sheet}" aria-hidden="true" style="--x:${x}%;--y:${y}%"></span>`;
  }

  let entries = new Map();
  function fieldRow(field) {
    const items = entries.get(field) || shelf?.daily.filter(t => t.field === field) || [];
    const count = shelf?.counts[field] ?? items.length;
    const examples = (samples[field] || []).filter(n => lookup.has(`${field}::${n}`.toLowerCase()));
    for (const {name} of items) {
      if (examples.length === 3) break;
      if (name.length < 26 && !examples.includes(name)) examples.push(name);
    }
    return `<a href="#terms" class="field-row" data-home-field="${esc(field)}">
      ${artwork(field)}
      <strong>${esc(field)}</strong>
      <span class="examples">${examples.map(n => esc(n)).join(' · ')}</span>
      <span class="entry-count">${count ? count.toLocaleString() + ' terms' : ''}</span>
    </a>`;
  }
  function setLayout(layout) {
    $('fields-grid').classList.toggle('covers', layout === 'covers');
    for (const id of ['list', 'covers']) $(id).setAttribute('aria-pressed', String(layout === id));
  }
  setLayout(readStore('vocvia-layout', 'covers') === 'list' ? 'list' : 'covers');
  for (const id of ['list','covers']) $(id).addEventListener('click', () => {
    if ($(id).getAttribute('aria-pressed') === 'true') return;
    const grid = $('fields-grid');
    const art = Array.from(grid.querySelectorAll('.art'));
    const before = art.map(item => item.getBoundingClientRect());
    setLayout(id);
    if (id === 'list') loadCatalogue();
    if (!reducedMotion.matches && grid.animate) {
      const after = art.map(item => item.getBoundingClientRect());
      art.forEach((item, i) => {
        const a = before[i], b = after[i];
        if (!b.width || b.top > innerHeight || b.bottom < 0) return;
        const x = a.left - b.left, y = a.top - b.top;
        item.animate([
          { transform: `translate(${x}px,${y}px) scale(${a.width / b.width})` },
          { transform:'none' }
        ], {duration:360, easing:'cubic-bezier(.2,.8,.2,1)'});
      });
    }
    writeStore('vocvia-layout',id);
  });

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const rail = $('rail');
  const stops = $('guide-stops');
  let selectedGuide = 0;
  function syncRail() {
    const count = rail.childElementCount;
    if (!count) return;
    selectedGuide = (selectedGuide + count) % count;
    if (stops.childElementCount !== count) {
      stops.replaceChildren(...Array.from(rail.children, (link, i) => {
        const stop = document.createElement('button');
        stop.type = 'button';
        stop.setAttribute('aria-label', 'Show ' + link.dataset.homeField);
        stop.addEventListener('click', () => selectGuide(i));
        return stop;
      }));
    }
    for (let i = 0; i < count; i++) {
      const link = rail.children[i];
      let distance = (i - selectedGuide + count) % count;
      if (distance > count / 2) distance -= count;
      link.dataset.slot = String(distance);
      link.tabIndex = distance ? -1 : 0;
      link.setAttribute('aria-hidden', String(distance !== 0));
      link.draggable = false;
      stops.children[i].setAttribute('aria-pressed', String(!distance));
    }
    const label = rail.children[selectedGuide].dataset.homeField;
    $('guide-status').textContent = label + ', ' + (selectedGuide + 1) + ' of ' + count;
  }
  function selectGuide(index) {
    const refocus = rail.contains(document.activeElement);
    selectedGuide = index;
    syncRail();
    if (refocus) rail.children[selectedGuide].focus({preventScroll:true});
  }
  $('previous-guide').addEventListener('click', () => selectGuide(selectedGuide - 1));
  $('next-guide').addEventListener('click', () => selectGuide(selectedGuide + 1));
  document.querySelector('.shelf').addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest('.all-fields')) return;
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    selectGuide(selectedGuide + (event.key === 'ArrowRight' ? 1 : -1));
    if (stops.contains(event.target)) stops.children[selectedGuide].focus({preventScroll:true});
  });

  // Let the browser own vertical scrolling. Capture only an intentional horizontal drag.
  let swipe, dragged = false;
  rail.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    dragged = false;
    swipe = {id:event.pointerId, x:event.clientX, y:event.clientY, width:rail.clientWidth};
  });
  rail.addEventListener('pointermove', event => {
    if (swipe?.id !== event.pointerId) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    if (!dragged) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return;
      if (Math.abs(dy) > Math.abs(dx)) { swipe = null; return; }
      dragged = true;
      rail.setPointerCapture(event.pointerId);
      rail.classList.add('dragging');
    }
    if (!reducedMotion.matches) {
      const offset = Math.min(1,Math.max(-1,dx / (swipe.width * .35)));
      rail.style.setProperty('--pull', offset);
    }
  });
  function finishSwipe(event) {
    if (swipe?.id !== event.pointerId) return;
    const dx = event.clientX - swipe.x;
    const change = dragged && event.type === 'pointerup' && Math.abs(dx) > Math.min(64,swipe.width * .1);
    swipe = null;
    rail.classList.remove('dragging');
    rail.style.removeProperty('--pull');
    if (change) selectGuide(selectedGuide - Math.sign(dx));
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) rail.addEventListener(type,finishSwipe);
  rail.addEventListener('click', event => {
    const link = event.target.closest('[data-slot]');
    if (!link || (!Number(link.dataset.slot) && !(dragged && event.detail))) return;
    event.preventDefault();
    event.stopPropagation();
    if (!dragged || !event.detail) selectGuide(selectedGuide + Number(link.dataset.slot));
  });
  $('surprise').addEventListener('click', async () => {
    if (!await loadCatalogue()) return;
    closeAllSearchSuggestions();
    if (document.body.dataset.currentView !== 'home') return;
    const pool = baseTerms.length ? baseTerms : terms;
    openTerm(pool[Math.floor(Math.random() * pool.length)]);
  });
  // Show the cover index immediately, even while the term chunks are streaming.
  function availableFields() {
    const ordered = covers.flat();
    if (!termsReady) return ordered;
    // Keep the covers in place as counts load, and include any new fields.
    return ordered.filter(f => entries.has(f)).concat(fields.filter(f => !ordered.includes(f)));
  }
  function filterFields() {
    const q = normalizeSearch($('field-query').value);
    const matching = availableFields().filter(f => [f, ...(fieldAliases[f] || [])].some(name => normalizeSearch(name).includes(q)));
    $('fields-grid').innerHTML = matching.map(fieldRow).join('') ||
      `<p class="empty-state">${q ? 'No matching fields. Try a shorter search.' : 'Loading fields…'}</p>`;
  }
  $('field-query').addEventListener('input', filterFields);
  document.querySelector('.workspace').addEventListener('click', event => {
    const link = event.target.closest('[data-home-field]');
    if (!link) return;
    event.preventDefault();
    initial = 'All';
    selectedField = link.dataset.homeField;
    selectedTopic = 'All'; savedOnly = false; visibleCount = 12;
    $('explore-query').value = '';
    setView('terms');
  });
  function renderDirectoryAndDailyTerm() {
    entries = new Map(fields.map(field => [field, []]));
    for (const term of terms) entries.get(term.field).push(term);
    filterFields();
    const featured = covers[0].filter(field => !termsReady || entries.has(field));
    if (rail.childElementCount !== featured.length) {
      rail.innerHTML = featured.map(fieldRow).join('');
    } else {
      for (const link of rail.children) {
        const count = shelf?.counts[link.dataset.homeField];
        if (count) link.querySelector('.entry-count').textContent = count.toLocaleString() + ' terms';
      }
    }
    $('shelf-count').textContent = availableFields().length || '';
    $('surprise').disabled = false;
    syncRail();
    const dayNumber = Math.floor(Date.now() / 86400000);
    const daily = shelf?.daily[dayNumber % shelf.daily.length];
    if (daily) {
      document.querySelector('.daily').hidden = false;
      const dayName = $('home-day-name');
      if (dayName) {
        dayName.textContent = daily.name;
        dayName.toggleAttribute('data-long', daily.name.length > 12);
        $('home-day-field').querySelector('span').textContent = daily.field;
        $('home-day-definition').textContent = daily.definition;
        const example = daily.dailyExample || daily.example || daily.usage;
        $('home-day-example').textContent = example || '';
        $('home-day-flip').hidden = !example;
        $('home-day-open').onclick = () => withTerm(daily, openTerm);
        $('home-day-save').onclick = () => withTerm(daily, toggleSaved);
        syncDailySave(daily);
        $('home-day-save').dataset.termKey = `${daily.field}::${daily.name}`;
      }
    }
  }
  $('home-day-flip').addEventListener('click', event => {
    const button = event.currentTarget;
    const example = button.classList.toggle('showing');
    $('home-day-definition').setAttribute('aria-hidden',String(example));
    $('home-day-example').setAttribute('aria-hidden',String(!example));
    button.querySelector('span').textContent = example ? 'Show meaning' : 'Show example';
  });
  function syncDailySave(term) {
    const isSaved = saved.has(termKey(term)) || (!termsReady && saved.has(term.name));
    $('home-day-save').setAttribute('aria-pressed',String(isSaved));
    $('home-day-save').title = isSaved ? 'Remove from saved terms' : 'Save word';
  }
  $('home-search-form').addEventListener('submit', event => {
    event.preventDefault();
    closeAllSearchSuggestions();
    $('explore-query').value = $('home-search').value.trim();
    selectedField = 'All'; initial = 'All'; selectedTopic = 'All'; savedOnly = false; visibleCount = 12; setView('terms');
  });
  const topbar = document.querySelector('.topbar');
  function syncHeader() {
    topbar.classList.toggle('scrolled', window.scrollY > 4);
  }
  syncHeader();
  window.addEventListener('scroll', syncHeader, {passive:true});
  window.addEventListener('pageshow', syncHeader);

  // Leave room for the pinned navigation and the on-screen keyboard.
  function positionHomeSuggestions() {
    const panel = $('home-suggestions');
    if (panel.hidden) return;
    const bar = $('home-search-form').getBoundingClientRect();
    const viewport = window.visualViewport;
    const top = viewport?.offsetTop ?? 0;
    const above = bar.top - Math.max(top, topbar.getBoundingClientRect().bottom) - 16;
    const below = top + (viewport?.height ?? innerHeight) - bar.bottom - 16;
    const openAbove = below < 390 && above > below;
    panel.classList.toggle('above', openAbove);
    panel.style.setProperty('--available', Math.max(0, openAbove ? above : below) + 'px');
  }
  function renderSearchSuggestions(inputId, panelId) {
    const input = $(inputId), panel = $(panelId), query = input.value.trim();
    if (document.activeElement !== input || !termsReady) return;
    const matches = searchSuggestions(query, 5, inputId);
    const canSearch = normalizeSearch(query).length >= 2;
    panel.hidden = !canSearch;
    if (canSearch && panelId === 'home-suggestions') {
      positionHomeSuggestions();
      panel.scrollTop = 0;
    }
    input.setAttribute('aria-expanded', String(canSearch));
    if (!matches.length) {
      panel.innerHTML = canSearch ? '<div class="search-suggestion-empty" role="status">No close match yet. Try a shorter word or a field name.</div>' : '';
      return;
    }
    panel.innerHTML = matches.map(item => item.type === 'field'
      ? `<button type="button" class="search-suggestion" role="option" aria-selected="false" data-suggestion-field="${esc(item.field)}"><span class="suggestion-mark" aria-hidden="true">✦</span><span class="suggestion-copy"><b>${esc(item.label)}</b><small>${esc(item.sub)}</small></span><span class="suggestion-kind">FIELD</span></button>`
      : `<button type="button" class="search-suggestion" role="option" aria-selected="false" data-suggestion-term="${item.index}"><span class="suggestion-mark" aria-hidden="true"><svg aria-hidden="true"><use href="#i-type"/></svg></span><span class="suggestion-copy"><b>${esc(item.label)}</b><small>${esc(item.sub)}</small></span><span class="suggestion-kind">TERM</span></button>`).join('');
    if (inputId === 'home-search') {
      panel.insertAdjacentHTML('beforeend','<button type="button" class="search-suggestion all-results" role="option" aria-selected="false">See all results</button>');
      panel.querySelector('.all-results').onclick = () => input.form.requestSubmit();
    }
    panel.querySelectorAll('[data-suggestion-field]').forEach(button => button.addEventListener('click', () => {
      initial = 'All'; selectedField = button.dataset.suggestionField; selectedTopic = 'All'; savedOnly = false; visibleCount = 12;
      $('explore-query').value = ''; closeAllSearchSuggestions();
      $('saved-filter').setAttribute('aria-pressed', 'false'); setView('terms');
    }));
    panel.querySelectorAll('[data-suggestion-term]').forEach(button => button.addEventListener('click', () => {
      const term = terms[Number(button.dataset.suggestionTerm)];
      closeAllSearchSuggestions();
      if (inputId === 'map-query') { input.value = ''; renderMap(term); return; }
      input.focus({preventScroll:true}); closeAllSearchSuggestions();
      openTerm(term);
    }));
  }
  function bindSuggestionKeyboard(inputId, panelId) {
    const input = $(inputId), panel = $(panelId);
    input.addEventListener('keydown', event => {
      const options = panel.hidden ? [] : [...panel.querySelectorAll('.search-suggestion')];
      if (event.key === 'ArrowDown' && options.length) { event.preventDefault(); options[0].focus(); }
      if (event.key === 'Escape') { panel.hidden = true; input.setAttribute('aria-expanded', 'false'); }
    });
    panel.addEventListener('keydown', event => {
      const options = [...panel.querySelectorAll('.search-suggestion')], current = options.indexOf(document.activeElement);
      if (event.key === 'ArrowDown' && options.length) { event.preventDefault(); options[(current + 1) % options.length].focus(); }
      if (event.key === 'ArrowUp' && options.length) { event.preventDefault(); if (current <= 0) input.focus(); else options[current - 1].focus(); }
      if (event.key === 'Escape') { event.preventDefault(); input.focus(); panel.hidden = true; input.setAttribute('aria-expanded', 'false'); }
    });
  }
  $('home-search').addEventListener('input', debounce(() => renderSearchSuggestions('home-search', 'home-suggestions'), 180));
  $('home-search').addEventListener('focus', () => renderSearchSuggestions('home-search', 'home-suggestions'));
  bindSuggestionKeyboard('home-search', 'home-suggestions');

  // Explorer
  let initial = 'All';
  const alphabet = $('alphabet');
  alphabet.innerHTML = ['All', '#', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(letter =>
    `<button type="button" data-letter="${letter}" aria-pressed="false">${letter}</button>`
  ).join('');
  alphabet.addEventListener('click', event => {
    const button = event.target.closest('[data-letter]');
    if (!button) return;
    initial = button.dataset.letter;
    $('initial-select').value = initial;
    visibleCount = 12;
    renderLibrary();
  });
  $('initial-select').onchange = event => {
    initial = event.target.value;
    visibleCount = 12;
    renderLibrary();
  };
  $('filter-toggle').addEventListener('click', () => {
    const group = $('filter-group');
    group.hidden = !group.hidden;
    $('filter-toggle').setAttribute('aria-expanded', String(!group.hidden));
  });
  function firstLetter(term) {
    const letter = term.name[0]?.toUpperCase();
    return /^[A-Z]$/.test(letter) ? letter : '#';
  }
  function updateLibraryHeader() {
    const field = selectedField !== 'All';
    document.querySelector('#view-terms .arrival-icon').classList.toggle('scoped', field);
    $('terms-title').textContent = field ? selectedField : 'Terms';
    $('filter-toggle').classList.toggle('filtered', field || savedOnly || sortOrder !== 'relevance');
    $('initial-select').value = initial;
    for (const button of alphabet.children) {
      button.setAttribute('aria-pressed', String(button.dataset.letter === initial));
    }
  }
  function renderFilters() {
    $('saved-filter').setAttribute('aria-pressed', String(savedOnly));
    $('field-filter').innerHTML = '<option value="All">All fields</option>' + availableFields().map(f => `<option>${esc(f)}</option>`).join('');
    $('field-filter').value = selectedField;
    const topics = [...new Set(terms.filter(term => term.field === selectedField && term.topic).map(term => term.topic))].sort((a, b) => a.localeCompare(b));
    if (!topics.includes(selectedTopic)) selectedTopic = 'All';
    $('topic-filter-row').hidden = topics.length < 2;
    $('topic-filter-label').textContent = selectedField === 'Practical skills' ? 'SKILL AREA' : 'TOPIC';
    $('topic-filter').innerHTML = `<option value="All">All ${topics.length} topics</option>` + topics.map(topic => `<option value="${esc(topic)}">${esc(topic)}</option>`).join('');
    $('topic-filter').value = selectedTopic;
  }
  $('field-filter').addEventListener('change', () => {
    initial = 'All'; selectedField = $('field-filter').value;
    selectedTopic = 'All'; visibleCount = 12; renderFilters(); renderLibrary();
  });
  // Use the same word identity in the list, saved entries and the open note.
  function wordArt(term) {
    const key = term.name.toLowerCase();
    const symbol = window.vocviaSymbols?.get(key);
    const words = term.name.match(/[\p{L}\p{N}]+/gu) || [];
    const letters = words.length > 1 ? words[0][0] + words[1][0] : term.name.slice(0,2);
    const art = symbol ? `<svg viewBox="0 0 32 32">${symbol}</svg>` : esc(letters);
    return `<span aria-hidden="true" class="art word-art">${art}</span>`;
  }
  function cardMarkup(term) {
    const index = terms.indexOf(term);
    const label = esc(term.name + ' · ' + term.field);
    return `<article class="term-card">
      ${wordArt(term)}
      <span class="term-card-top term-field">${esc(term.field)}${mastered.has(termKey(term)) ? ' · Learned' : ''}</span>
      <h3><button type="button" data-term-index="${index}" aria-label="Open ${label}">${esc(term.name)}</button></h3>
      <p>${esc(term.definition)}</p>
      <button type="button" class="term-card-bottom" data-save="${index}" aria-label="Save ${label}" aria-pressed="${saved.has(termKey(term))}"><svg aria-hidden="true"><use href="#i-bookmark"/></svg></button>
    </article>`;
  }
  function bindTermCards(container) {
    bindModalTermButtons(container);
    container.querySelectorAll('[data-save]').forEach(button => button.onclick = () => {
      const row = button.closest('article');
      const next = row.nextElementSibling || row.previousElementSibling;
      toggleSaved(terms[Number(button.dataset.save)]);
      const replacement = container.querySelector('[data-save="' + button.dataset.save + '"]')
        || (next && container.querySelector('[data-save="' + next.querySelector('[data-save]').dataset.save + '"]'));
      (replacement || $('workspace')).focus({preventScroll:true});
    });
  }
  // Open on useful foundational words. A–Z order remains available in Filters.
  const introductions = ['Wireframe', 'AI agent', 'Typography', 'Depth of field', 'Keyframe', 'Persona',
    'Algorithm', 'Color theory', 'Brand identity', 'User journey', 'Contrast', 'Responsive design'];
  function renderLibrary() {
    updateLibraryHeader();
    const query = $('explore-query').value.trim().toLowerCase();
    let ranked = query ? rankedTerms(query) : terms.map(term => ({term, score:0}));
    ranked = ranked.filter(({term}) => inScope(term));
    if (query && selectedField === 'All' && sortOrder === 'relevance') {
      const seen = new Set();
      const featured = ranked.filter(item => {
        if (item.score < 900 || seen.has(item.term.field) || seen.size >= 4) return false;
        seen.add(item.term.field);
        return true;
      });
      ranked = [...featured, ...ranked.filter(item => !featured.includes(item))];
    }
    if (sortOrder === 'field') ranked.sort((a, b) => a.term.field.localeCompare(b.term.field) || b.score - a.score || a.term.name.localeCompare(b.term.name));
    else if (!query || sortOrder === 'alpha') ranked.sort((a, b) => a.term.name.localeCompare(b.term.name));
    if (!query && sortOrder === 'relevance' && !savedOnly) {
      ranked.sort((a,b) => Number(a.term.kind === 'applied subtopic') - Number(b.term.kind === 'applied subtopic'));
    }
    if (!query && initial === 'All' && sortOrder === 'relevance' && selectedField === 'All' && !savedOnly) {
      const first = new Set(introductions.map(name => byName.get(name.toLowerCase())).filter(Boolean));
      ranked = [...Array.from(first, term => ({term})), ...ranked.filter(item => !first.has(item.term))];
    }
    const found = ranked.map(item => item.term);
    const page = found.slice(0, visibleCount);
    $('clear-filters').hidden = !(query || savedOnly || selectedField !== 'All' || selectedTopic !== 'All' || initial !== 'All' || sortOrder !== 'relevance');
    $('library-status').textContent = !termsReady && !terms.length ? '' : `Showing ${page.length.toLocaleString()} of ${found.length.toLocaleString()} terms`;
    $('term-grid').innerHTML = page.length ? page.map(cardMarkup).join('')
      : !termsReady ? (failed ? '' : '<div class="empty-state">Loading terms…</div>')
      : `<div class="empty-state"><b>${savedOnly ? 'No saved notes here yet.' : 'No close matches found.'}</b>${savedOnly ? 'Use the bookmark beside a term to save it.' : 'Try a broader phrase, another field, or reset the filters.'}</div>`;
    bindTermCards($('term-grid'));
    $('load-more').hidden = found.length <= visibleCount;
    $('load-more').innerHTML = `Show more <span aria-hidden="true">＋</span>`;
  }
  $('explore-query').addEventListener('input', () => { initial = 'All'; visibleCount = 12; });
  let searchTimer;
  $('explore-query').addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(renderLibrary, 140);
  });
  $('explore-query').addEventListener('keydown', event => {
    if (event.key === 'Enter') { clearTimeout(searchTimer); renderLibrary(); $('term-grid').querySelector('h3 button')?.focus(); }
  });

  $('topic-filter').addEventListener('change', () => { selectedTopic = $('topic-filter').value; visibleCount = 12; renderLibrary(); });
  $('sort-order').addEventListener('change', () => { sortOrder = $('sort-order').value; renderLibrary(); });
  $('saved-filter').addEventListener('click', () => {
    savedOnly = !savedOnly; $('saved-filter').setAttribute('aria-pressed', String(savedOnly));
    visibleCount = 12; renderFilters(); renderLibrary();
  });
  $('load-more').addEventListener('click', () => { visibleCount += 12; renderLibrary(); });
  $('clear-filters').addEventListener('click', () => {
    selectedField = 'All'; initial = 'All'; selectedTopic = 'All'; savedOnly = false; visibleCount = 12;
    sortOrder = $('sort-order').value = 'relevance';
    $('explore-query').value = ''; closeAllSearchSuggestions();
    $('saved-filter').setAttribute('aria-pressed', 'false'); renderFilters(); renderLibrary();
  });
  // Show prompts only when the reader asks for them.
  function fallbackPrompts(term) {
    const name = term.name, field = term.field.toLowerCase();
    if (['graphic design', 'ai image creation', 'photography', 'lighting', 'brand design', 'social media content'].includes(field)) return [
      `Create a visual that clearly demonstrates ${name}. Specify the subject, composition, color, lighting, and intended style.`,
      `Make a beginner-friendly ${field} project using ${name}. Give a short brief, three steps, and a quality checklist.`,
      `Review this visual for ${name}: [describe or paste it]. Suggest two practical improvements and explain why they help.`
    ];
    if (['video production', 'video editing'].includes(field)) return [
      `Plan a 10-second video that uses ${name}. Specify shot size, camera angle, movement, lens in mm, lighting, and sound.`,
      `Create a short practice exercise for ${name}, with a shot list, editing steps, and a final quality checklist.`,
      `Review this clip plan for ${name}: [paste it]. Suggest two changes to make the scene easier to follow.`
    ];
    if (['content writing', 'search engine optimization', 'social media content'].includes(field)) return [
      `Write a short example that applies ${name}. State the reader, purpose, structure, and a clear next step.`,
      `Improve this draft using ${name}: [paste text]. Explain the changes and give me a reusable checklist.`,
      `Teach me ${name} with a realistic example, then give me a short writing task to practice it.`
    ];
    if (['full-stack development', 'web design', 'software engineering'].includes(field)) return [
      `Build a small beginner-friendly feature that demonstrates ${name}. Outline the UI, data flow, steps, and a test.`,
      `Review this implementation for ${name}: [paste code or describe it]. Find one risk and suggest a practical improvement.`,
      `Explain ${name} in plain English and show how I could use it in a small working project.`
    ];
    return [
      `Explain ${name} in plain language and show one useful example from ${field}.`,
      `Give me a small project to practice ${name}, with clear steps and a checklist for success.`,
      `Review this work for ${name}: [paste or describe it]. Name one strength and two specific improvements.`
    ];
  }
  function promptsForTerm(term) {
    const prompts = Array.isArray(term.prompts) ? term.prompts.filter(Boolean) : [];
    if (term.prompt && !prompts.includes(term.prompt)) prompts.push(term.prompt);
    return [...prompts, ...fallbackPrompts(term)].slice(0, 3);
  }
  let activePromptIdeas = [];
  function bindPromptCopies(container, prompts) {
    container.querySelectorAll('[data-copy-prompt]').forEach(button => {
      let reset;
      button.addEventListener('click', async () => {
        if (!await copyText(prompts[Number(button.dataset.copyPrompt)])) return;
        const icon = button.querySelector('use');
        clearTimeout(reset);
        icon.setAttribute('href', '#i-done');
        reset = setTimeout(() => icon.setAttribute('href', '#i-copy'), 1600);
      });
    });
  }
  function promptCards(prompts) {
    return prompts.map((prompt, index) => `<article class="prompt-idea"><span class="prompt-idea-number">PROMPT ${String(index + 1).padStart(2, '0')}</span><p>${esc(prompt)}</p><button type="button" class="copy-prompt" data-copy-prompt="${index}">Copy prompt <svg aria-hidden="true"><use href="#i-copy"/></svg></button></article>`).join('');
  }
  function fieldPrompts(field) {
    const name = field.toLowerCase();
    return [
      `Create a beginner-friendly ${name} project for [goal]. Give me a brief, practical steps, and a checklist for a strong result.`,
      `Review this ${name} work: [paste or describe it]. Identify one strength and two improvements, with examples.`,
      `Teach me the most useful concepts in ${name} through a small project I can finish today.`
    ];
  }
  function renderPromptSuggestions() {
    const input = $('prompt-query'), panel = $('prompt-suggestions');
    if (document.activeElement !== input || !termsReady) return;
    const matches = searchSuggestions(input.value.trim(), 6, 'prompt-query');
    panel.hidden = !matches.length;
    input.setAttribute('aria-expanded', String(matches.length > 0));
    panel.innerHTML = matches.map(item => item.type === 'field'
      ? `<button type="button" class="search-suggestion" role="option" aria-selected="false" data-prompt-field="${esc(item.field)}"><span class="suggestion-mark" aria-hidden="true">✦</span><span class="suggestion-copy"><b>${esc(item.label)}</b><small>${esc(item.sub)}</small></span><span class="suggestion-kind">FIELD</span></button>`
      : `<button type="button" class="search-suggestion" role="option" aria-selected="false" data-prompt-term="${item.index}"><span class="suggestion-mark" aria-hidden="true"><svg aria-hidden="true"><use href="#i-type"/></svg></span><span class="suggestion-copy"><b>${esc(item.label)}</b><small>${esc(item.sub)}</small></span><span class="suggestion-kind">TERM</span></button>`).join('');
    panel.querySelectorAll('[data-prompt-field]').forEach(button => button.addEventListener('click', () => {
      $('prompt-field').value = button.dataset.promptField;
      $('prompt-query').value = '';
      closeAllSearchSuggestions();
      renderPromptStudio('');
    }));
    panel.querySelectorAll('[data-prompt-term]').forEach(button => button.addEventListener('click', () => {
      const term = terms[Number(button.dataset.promptTerm)];
      $('prompt-field').value = term.field;
      $('prompt-query').value = term.name;
      closeAllSearchSuggestions();
      renderPromptStudio(term.name, term);
    }));
  }
  function renderPromptStudio(query = $('prompt-query').value.trim(), chosen = null) {
    const field = $('prompt-field').value || 'All';
    const fieldSuggestion = query && !chosen && !byName.has(query.toLowerCase()) ? searchSuggestions(query, 10, 'prompt-query').find(item => item.type === 'field' && item.score >= 850 && (field === 'All' || item.field === field)) : null;
    const best = chosen || (query && !fieldSuggestion ? rankedTerms(query).find(item => field === 'All' || item.term.field === field)?.term : null);
    let title, prompts;
    if (fieldSuggestion) {
      title = `${fieldSuggestion.field}`;
      prompts = fieldPrompts(fieldSuggestion.field);
    } else if (best) {
      title = `${best.name}`;
      prompts = promptsForTerm(best);
    } else if (!query && field !== 'All') {
      title = `${field}`;
      prompts = fieldPrompts(field);
    } else if (!query) {
      title = 'Web design';
      prompts = fieldPrompts('Web design');
    } else {
      const subject = query;
      title = `Start with “${subject}”`;
      prompts = [
        `Explain ${subject} in plain language and give me a practical example from [my field or project].`,
        `Create a beginner-friendly project using ${subject}. Give me a clear goal, steps, and a quality checklist.`,
        `Suggest three useful ways to apply ${subject} to [my goal], with one short prompt for each.`
      ];
    }
    $('prompt-studio-title').textContent = title;
    activePromptIdeas = prompts;
    $('prompt-studio').hidden = false;
    $('prompt-ideas').innerHTML = promptCards(prompts);
    bindPromptCopies($('prompt-ideas'), activePromptIdeas);
  }
  function initPromptFields() {
    const selected = $('prompt-field').value;
    $('prompt-field').innerHTML = `<option value="All">All fields</option>` + fields.map(field => `<option value="${esc(field)}">${esc(field)}</option>`).join('');
    if (fields.includes(selected)) $('prompt-field').value = selected;
  }
  $('prompt-query').addEventListener('input', debounce(() => { renderPromptSuggestions(); renderPromptStudio(); }, 180));
  $('prompt-query').addEventListener('focus', renderPromptSuggestions);
  bindSuggestionKeyboard('prompt-query', 'prompt-suggestions');
  $('prompt-query').addEventListener('keydown', event => {
    if (event.key === 'Escape') $('prompt-suggestions').hidden = true;
  });
  $('prompt-field').addEventListener('change', () => renderPromptStudio());
  function renderDepth() {
    if (!activeTerm) return;
    const term = activeTerm;
    const meaning = term.plainMeaning || term.definition || `A useful idea in ${term.field}.`;
    const everyday = term.dailyExample || term.example || term.usage || `A practical example of ${term.name} in everyday work.`;
    const fieldExample = term.fieldExample || term.usage || term.example || `In ${term.field}, ${term.name} helps make a clear choice.`;
    const hasDistinctFieldExample = normalizeSearch(everyday) !== normalizeSearch(fieldExample);
    const prompts = promptsForTerm(term);
    $('depth-content').innerHTML = `<section class="note-section note-meaning"><div class="depth-label">PLAIN MEANING</div><p>${esc(meaning)}</p></section>
      <section class="note-section"><div class="depth-label">EVERYDAY EXAMPLE</div><p>${esc(everyday)}</p></section>
      ${hasDistinctFieldExample ? `<section class="note-section"><div class="depth-label">IN ${esc(term.field.toUpperCase())}</div><p>${esc(fieldExample)}</p></section>` : ''}
      `;
    $('note-prompts').open = false;
    $('note-prompts').innerHTML = `<summary>Try it in a prompt</summary><div class="term-prompt-list">${promptCards(prompts)}</div>`;
    bindPromptCopies($('note-prompts'), prompts);
  }
  function syncModalActions() {
    if (!activeTerm) return;
    const isSaved = saved.has(termKey(activeTerm)), isMastered = mastered.has(termKey(activeTerm));
    $('modal-save-label').textContent = isSaved ? 'Saved' : 'Save';
    $('modal-save').setAttribute('aria-pressed',String(isSaved));
    $('modal-save').classList.toggle('active', isSaved);
    $('mastered-toggle').setAttribute('aria-pressed',String(isMastered));
    $('mastered-toggle').classList.toggle('mastered', isMastered);
    $('mastered-toggle').innerHTML = isMastered ? 'Learned <span>✓</span>' : 'Mark as learned <span>✓</span>';
  }
  function bindModalTermButtons(container) {
    container.querySelectorAll('[data-term-index]').forEach(button => button.addEventListener('click', () => openTerm(terms[Number(button.dataset.termIndex)])));
  }
  function renderTermHierarchy(term) {
    const ancestors = [], seen = new Set([term.name.toLowerCase()]);
    let cursor = term;
    while (cursor.parent) {
      const parent = findTerm(cursor.parent, cursor.field);
      if (!parent || seen.has(parent.name.toLowerCase())) break;
      ancestors.unshift(parent); seen.add(parent.name.toLowerCase()); cursor = parent;
    }
    const trail = [...ancestors, term];
    $('term-hierarchy').innerHTML = trail.map((item, index) => {
      const separator = index ? '<span class="trail-separator" aria-hidden="true">›</span>' : '';
      return `${separator}${index === trail.length - 1
        ? `<span class="trail-current" aria-current="step">${esc(item.name)}</span>`
        : `<button type="button" class="trail-link" data-term-index="${terms.indexOf(item)}">${esc(item.name)}</button>`}`;
    }).join('');
    const children = (Array.isArray(term.children) ? term.children : []).map(name => findTerm(name, term.field)).filter(item => item && item !== term);
    $('term-children-label').textContent = children.length ? (term.topic === term.name ? 'FOLLOW THIS SKILL CHAIN' : 'GO ONE LAYER DEEPER') : 'NO CHILD TERM IN THIS BRANCH';
    $('term-children').innerHTML = children.length
      ? children.map(item => `<button type="button" class="child-term" data-term-index="${terms.indexOf(item)}"><span>${esc(item.name)}</span></button>`).join('')
      : '<span class="related-empty">The next useful connection is in the related ideas below.</span>';
    bindModalTermButtons($('term-hierarchy')); bindModalTermButtons($('term-children'));
  }
  function openTerm(term) {
    if (!term) return;
    resetSheetMotion();
    const alreadyOpen = !$('term-modal').hidden;
    activeTerm = term;
    $('note-art').innerHTML = wordArt(term);
    document.querySelector('.term-modal').scrollTop = 0;

    if (!alreadyOpen) focusBeforeModal = document.activeElement;
    $('modal-title').textContent = term.name;
    $('modal-field').textContent = term.field.toUpperCase();
    $('modal-kind').textContent = term.kind || 'Foundation term';
    $('modal-index').textContent = term.topic && term.topic !== term.name ? term.topic : 'Field note';
    renderTermHierarchy(term);
    const aliases = [...new Set(Array.isArray(term.synonyms) ? term.synonyms : [])].filter(alias => alias && alias.toLowerCase() !== term.name.toLowerCase());
    $('term-synonyms').innerHTML = aliases.length
      ? aliases.map(alias => `<button type="button" class="related-term synonym-term" data-alias="${esc(alias)}">${esc(alias)}</button>`).join('')
      : '<span class="related-empty">No direct synonym recorded; try the related ideas beside it.</span>';
    $('term-synonyms').querySelectorAll('[data-alias]').forEach(button => button.addEventListener('click', () => {
      const alias = button.dataset.alias;
      closeModal(); selectedField = 'All'; initial = 'All'; selectedTopic = 'All'; savedOnly = false; visibleCount = 12;
      $('explore-query').value = alias; $('saved-filter').setAttribute('aria-pressed', 'false'); setView('terms', {focusSearch:true});
    }));
    const treeNames = new Set([term.parent, ...(term.children || [])].filter(Boolean).map(name => name.toLowerCase()));
    const linkedNames = [...(Array.isArray(term.related) ? term.related : [])];
    if (term.topic) linkedNames.push(...terms.filter(item => item !== term && item.field === term.field && item.topic === term.topic).slice(0,12).map(item => item.name));
    const related = [...new Map(linkedNames.map(name => findTerm(name, term.field)).filter(item => item && item !== term && !treeNames.has(item.name.toLowerCase())).map(item => [item.name, item])).values()].slice(0, 6);
    $('related-list').innerHTML = related.length
      ? related.map(item => `<button type="button" class="related-term" data-term-index="${terms.indexOf(item)}">${esc(item.name)}</button>`).join('')
      : '<span class="related-empty">Search another phrase or use the concept map to wander further.</span>';
    $('term-hierarchy').parentElement.hidden = !term.parent && !term.children?.length;
    $('term-children-label').hidden = $('term-children').hidden = !term.children?.length;
    $('term-synonyms').parentElement.hidden = !aliases.length;
    $('related-list').parentElement.hidden = !related.length;
    document.querySelector('.modal-connections').hidden = !related.length && !aliases.length && $('term-hierarchy').parentElement.hidden;
    bindModalTermButtons($('related-list'));
    renderDepth(); syncModalActions();
    if (alreadyOpen) $('modal-close').focus({preventScroll:true});
    if (!alreadyOpen) {
      sheet.classList.add('opening');
      $('term-modal').hidden = false;
      document.body.style.overflow = 'hidden';
      $('modal-close').focus({preventScroll:true});
    }
  }
  function closeModal() {
    resetSheetMotion();
    $('term-modal').hidden = true; document.body.style.overflow = ''; activeTerm = null;
    const trigger = focusBeforeModal?.isConnected ? focusBeforeModal :
      document.querySelector(`.view.active [data-term-index="${focusBeforeModal?.dataset.termIndex}"]`);
    (trigger || $('workspace')).focus({preventScroll:true});
  }
  function toggleSaved(term) {
    if (saved.has(termKey(term))) { saved.delete(termKey(term)); notify('Removed from your saved notes'); }
    else { saved.add(termKey(term)); notify('Term saved'); }
    writeStore('vocvia-saved', [...saved]); updateCounts(); syncModalActions(); initQuizFields(); renderFilters(); renderLibrary(); renderSaved();
    const daily = $('home-day-save')?.dataset.termKey;
    if (daily === `${term.field}::${term.name}`) syncDailySave(term);
  }
  function toggleMastered() {
    if (!activeTerm) return;
    if (mastered.has(termKey(activeTerm))) { mastered.delete(termKey(activeTerm)); notify('Moved back to your learning list'); }
    else { mastered.add(termKey(activeTerm)); notify('Marked as learned — nice work');  }
    writeStore('vocvia-mastered', [...mastered]); syncModalActions(); updateCounts(); renderPaths(); renderLibrary(); renderSaved(); renderStudy();
  }
  $('modal-save').addEventListener('click', () => activeTerm && toggleSaved(activeTerm));
  $('mastered-toggle').addEventListener('click', toggleMastered);
  // Keep native scrolling everywhere except the grip. The close button and
  // Escape are always available as alternatives to dragging.
  const sheet = document.querySelector('.term-modal');
  const grip = sheet.querySelector('.note-grip');
  let pull, closing;
  function resetSheetMotion() {
    pull = null;
    closing?.cancel();
    closing = null;
    sheet.style.transform = '';
    sheet.classList.remove('dragging', 'opening');
  }
  function dismissNote() {
    if (closing) return;
    if (reducedMotion.matches || !sheet.animate || !grip.offsetHeight) return closeModal();
    closing = sheet.animate([{transform:getComputedStyle(sheet).transform}, {transform:'translateY(100%)'}],
      {duration:210, easing:'cubic-bezier(.38,0,.85,.55)', fill:'forwards'});
    closing.onfinish = event => {
      if (event.target === closing) closeModal();
    };
  }
  grip.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || closing) return;
    grip.setPointerCapture(event.pointerId);
    pull = {id:event.pointerId, start:event.clientY, distance:0};
    sheet.classList.remove('opening');
    sheet.classList.add('dragging');
  });
  grip.addEventListener('pointermove', event => {
    if (pull?.id !== event.pointerId) return;
    pull.distance = Math.max(0, event.clientY - pull.start);
    if (!reducedMotion.matches) sheet.style.transform = `translateY(${pull.distance}px)`;
  });
  function releaseGrip(event) {
    if (pull?.id !== event.pointerId) return;
    const dismiss = event.type === 'pointerup' && pull.distance >= Math.min(96, sheet.clientHeight * .16);
    pull = null;
    if (dismiss) dismissNote();
    else resetSheetMotion();
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) grip.addEventListener(type, releaseGrip);
  $('modal-close').addEventListener('click', dismissNote);
  $('term-modal').addEventListener('click', event => { if (event.target === $('term-modal')) dismissNote(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Tab' && !$('term-modal').hidden) {
      const focusable = [...$('term-modal').querySelectorAll('summary, button:not([disabled]), [href], input, select, [tabindex]:not([tabindex="-1"])')].filter(el => el.offsetParent !== null);
      if (focusable.length) {
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    }
    if (event.key === 'Escape' && !$('term-modal').hidden) dismissNote();
    if ($('term-modal').hidden && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault(); setView('terms', {focusSearch:true});
    }
  });
  async function copyText(text) {
    let copied = false;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      const previous = document.activeElement;
      const area = document.createElement('textarea');
      area.value = text;
      area.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(area);
      area.select();
      try { copied = document.execCommand('copy'); } catch {}
      area.remove();
      previous?.focus({preventScroll:true});
    }
    notify(copied ? 'Prompt copied' : 'Select the text to copy it');
    return copied;
  }
  function updateCounts() {
    $('saved-nav-count').hidden = !saved.size;
    $('saved-nav-count').textContent = saved.size > 99 ? '99+' : String(saved.size);
    $('mastery-count').textContent = mastered.size.toLocaleString();
    $('home-progress-count').parentElement.hidden = !mastered.size;
    $('home-progress-count').textContent = mastered.size.toLocaleString();

  }

  // Guided routes through each field.
  const paths = [
    { id: 'web-foundations', field: 'Web design', title: 'Make a site that works', desc: 'From page structure to a clearer path through the screen.', roots: ['Information architecture', 'Responsive design', 'Accessibility', 'Usability'] },
    { id: 'agent-systems', field: 'AI agents', title: 'Give an agent a useful job', desc: 'Understand the pieces behind systems that reason and use tools.', roots: ['AI agent', 'Tool use', 'Agent memory', 'Evaluation (AI eval)'] },
    { id: 'visual-language', field: 'Graphic design', title: 'Make an idea visible', desc: 'Build a visual vocabulary for hierarchy, type, color, and form.', roots: ['Visual hierarchy', 'Layout', 'Color theory', 'Composition'] },
    { id: 'market-signal', field: 'Marketing', title: 'Find the signal in the story', desc: 'Connect a real audience with an offer worth remembering.', roots: ['Positioning', 'Target audience', 'Marketing campaign', 'Conversion rate'] },
    { id: 'product-humane', field: 'Product & UX', title: 'Design for real people', desc: 'Turn observation into thoughtful, testable product decisions.', roots: ['User research', 'Accessibility', 'Usability testing', 'User journey'] },
    { id: 'software-trust', field: 'Software engineering', title: 'Ship a dependable service', desc: 'Trace the choices that make software maintainable and resilient.', roots: ['API', 'Code review', 'Observability', 'Rollback'] },
    { id: 'data-decisions', field: 'Data & analytics', title: 'Trust the signal', desc: 'Move from a question to evidence, and from evidence to action.', roots: ['Metric', 'Cohort analysis', 'Data quality', 'Causal inference'] },
    { id: 'color-language', field: 'Graphic design', title: 'Build color with intention', desc: 'Move from color properties to harmony, contrast, and image-making.', roots: ['Color theory', 'Color attributes', 'Hue', 'Color harmony', 'Color contrast', 'Monochromatic color scheme', 'Color grading'] },
    { id: 'practical-creative', field: 'Practical skills', title: 'Make an idea real', desc: 'Move from a clear brief to a useful piece of writing, design, media, or software.', roots: ['Graphic design', 'Content writing', 'Photography', 'Full-stack development'] }
  ];
  function pathSteps(path) {
    return path.roots.map(name => lookup.get((path.field + '::' + name).toLowerCase())).filter(Boolean);
  }
  function migratePaths() {
    if (readStore('vocvia-path-version', 0) === 2) return;
    for (const path of paths) {
      const count = Number(legacyPaths?.[path.id]);
      if (count > 0) pathSteps(path).slice(0, count).forEach(t => mastered.add(termKey(t)));
    }
    if (writeStore('vocvia-mastered', [...mastered])) writeStore('vocvia-path-version', 2);
  }
  function renderPaths() {
    if (!termsReady) return;
    const totalDone = paths.flatMap(pathSteps).filter(t => mastered.has(termKey(t))).length;
    $('path-complete-count').textContent = totalDone.toLocaleString();
    $('paths-grid').innerHTML = paths.map(path => {
      const steps = pathSteps(path);
      const done = steps.filter(t => mastered.has(termKey(t))).length;
      return `<article class="path-card">
        ${artwork(path.field)}
        <div class="path-card-head"><span class="path-field"><i></i>${esc(path.field)}</span><span class="path-step-count">${done} / ${steps.length} learned</span></div>
        <h2>${esc(path.title)}</h2><p>${esc(path.desc)}</p>
        <div class="path-steps">${steps.map((term, index) => `<button type="button" class="path-step ${mastered.has(termKey(term)) ? 'complete' : ''}" data-path-id="${esc(path.id)}" data-path-index="${index}" data-term-index="${terms.indexOf(term)}"><span class="step-number">${mastered.has(termKey(term)) ? '✓' : String(index + 1).padStart(2, '0')}</span><span>${esc(term.name)}</span></button>`).join('')}</div>
        <div class="path-card-footer"><div class="path-progress-track"><i style="width:${steps.length ? Math.round(done / steps.length * 100) : 0}%"></i></div><button type="button" data-start-path="${esc(path.id)}">${done === steps.length ? 'Review' : done ? 'Continue' : 'Start path'}</button></div>
      </article>`;
    }).join('');
    $('paths-grid').querySelectorAll('[data-path-index]').forEach(button => button.addEventListener('click', () => {
      openTerm(terms[Number(button.dataset.termIndex)]);
    }));
    $('paths-grid').querySelectorAll('[data-start-path]').forEach(button => button.addEventListener('click', () => startPath(button.dataset.startPath)));
  }
  function startPath(id) {
    const path = paths.find(item => item.id === id); if (!path) return;
    const steps = pathSteps(path);
    openTerm(steps.find(t => !mastered.has(termKey(t))) || steps[0]);
  }

  // Constellation map.
  const nodePositions = [[16,20],[84,20],[84,50],[73,81],[27,81],[16,50],[50,13]];
  function renderMap(term) {
    if (!term) return;
    mapTerm = term;
    const hierarchy = [term.parent, ...(term.children || [])].map(name => findTerm(name, term.field)).filter(Boolean);
    const related = (Array.isArray(term.related) ? term.related : []).map(name => findTerm(name, term.field)).filter(Boolean);
    const sameTopic = term.topic ? terms.filter(item => item.field === term.field && item.topic === term.topic && item.name !== term.name) : [];
    const nearby = terms.filter(item => item.field === term.field && item.name !== term.name && item.kind === term.kind);
    const candidates = [], seen = new Set([term.name]);
    for (const item of [...hierarchy, ...related, ...sameTopic, ...nearby]) {
      if (!item || seen.has(item.name)) continue;
      candidates.push(item); seen.add(item.name);
      if (candidates.length === 7) break;
    }
    if (!candidates.length) candidates.push(...baseTerms.filter(item => item.name !== term.name).slice(0, 4));
    const nodes = [term, ...candidates];
    $('graph-title').textContent = term.name;
    $('graph-field').textContent = term.field.toUpperCase();
    $('map-side-title').textContent = term.name;
    $('map-side-copy').textContent = term.definition;
    $('map-open-term').onclick = () => openTerm(term);
    const lines = nodes.slice(1).map((_, index) => {
      const [x, y] = nodePositions[index]; return `<line x1="500" y1="260" x2="${x * 10}" y2="${y * 5.2}"/><circle cx="${x * 10}" cy="${y * 5.2}" r="3"/>`;
    }).join('');
    $('graph-lines').innerHTML = lines;
    $('graph-nodes').innerHTML = `<button class="graph-node central" style="left:50%;top:50%" data-map-index="0"><span class="node-dot"></span>${esc(term.name)}</button>` + nodes.slice(1).map((item, index) => {
      const [x, y] = nodePositions[index];
      return `<button class="graph-node" style="left:${x}%;top:${y}%" data-map-index="${index + 1}"><span class="node-dot"></span><span>${esc(item.name)}</span></button>`;
    }).join('');
    $('graph-nodes').querySelectorAll('[data-map-index]').forEach(button => button.addEventListener('click', () => {
      const next = nodes[Number(button.dataset.mapIndex)]; if (next === term) openTerm(term); else if (next) { renderMap(next); $('graph-nodes').firstElementChild.focus({preventScroll:true}); }
    }));
  }
  $('map-random').addEventListener('click', () => {
    mapTerm = baseTerms[Math.floor(Math.random() * baseTerms.length)] || terms[Math.floor(Math.random() * terms.length)]; renderMap(mapTerm);
  });
  $('map-query').addEventListener('input', debounce(() => renderSearchSuggestions('map-query', 'map-search-suggestions'), 180));
  $('map-query').addEventListener('focus', () => renderSearchSuggestions('map-query', 'map-search-suggestions'));
  $('map-query').addEventListener('keydown', event => {
    if (event.key !== 'Enter') return;
    const firstSuggestion = $('map-search-suggestions').querySelector('[data-suggestion-term]');
    if (firstSuggestion && !$('map-search-suggestions').hidden) { event.preventDefault(); firstSuggestion.click(); return; }
    const next = findTerm($('map-query').value);
    if (next) { event.preventDefault(); $('map-query').value = ''; closeAllSearchSuggestions(); renderMap(next); }
  });
  bindSuggestionKeyboard('map-query', 'map-search-suggestions');

  // A gentle field-matched retrieval round.
  function quizClue(term) {
    const escaped = term.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return term.definition.replace(new RegExp('\\b' + escaped + '\\b', 'gi'), '_____');
  }
  function initQuizFields() {
    const value = $('quiz-field').value;
    const review = saved.size ? '<option value="Saved">Saved words</option>' : '';
    $('quiz-field').innerHTML = '<option value="All">All fields</option>' + review + fields.map(field => `<option>${esc(field)}</option>`).join('');
    if (fields.includes(value) || value === 'Saved' && saved.size) $('quiz-field').value = value;
  }
  function shuffle(pool) {
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i],pool[j]] = [pool[j],pool[i]];
    }
    return pool;
  }
  function startQuiz(retry) {
    const field = $('quiz-field').value || 'All';
    const source = retry || terms.filter(t => field === 'Saved' ? saved.has(termKey(t))
      : t.kind !== 'applied subtopic' && (field === 'All' || field === t.field));
    if (!source.length) return;
    quizPool = shuffle(source).slice(0,5);
    quizTotal = quizPool.length;
    quizRound = quizScore = 0;
    quizMisses = [];
    nextQuiz();
  }
  function nextQuiz() {
    if (!quizTotal || !quizPool.length) return startQuiz();
    quizAnswer = quizPool.pop();
    quizLocked = false;
    quizRound++;
    const pool = entries.get(quizAnswer.field).filter(t => t !== quizAnswer && t.kind !== 'applied subtopic');
    const distractors = shuffle(pool).slice(0, 3);
    $('quiz-next').textContent = 'Next question';
    const options = shuffle([quizAnswer, ...distractors]);
    $('quiz-round-label').textContent = `Question ${quizRound} of ${quizTotal}`;
    $('quiz-score').textContent = String(quizScore);
    $('quiz-progress-fill').style.width = `${100 * (quizRound - 1) / quizTotal}%`;
    $('quiz-clue').textContent = `“${quizClue(quizAnswer)}”`;
    $('quiz-feedback').textContent = ''; $('quiz-feedback').classList.remove('wrong'); $('quiz-next').disabled = true;
    $('quiz-options').innerHTML = options.map((item, index) => `<button type="button" class="quiz-option" data-answer-index="${terms.indexOf(item)}"><span class="option-letter">${String.fromCharCode(65 + index)}</span><span>${esc(item.name)}</span></button>`).join('');
    $('quiz-options').querySelectorAll('[data-answer-index]').forEach(button => button.addEventListener('click', () => answerQuiz(terms[Number(button.dataset.answerIndex)], button)));
  }
  function answerQuiz(term, button) {
    if (quizLocked) return;
    quizLocked = true;
    const correct = term === quizAnswer;
    if (correct) quizScore++;
    else quizMisses.push(quizAnswer);
    $('quiz-progress-fill').style.width = (100 * quizRound / quizTotal) + '%';
    $('quiz-score').textContent = String(quizScore);
    $('quiz-options').querySelectorAll('.quiz-option').forEach(option => {
      option.disabled = true;
      if (Number(option.dataset.answerIndex) === terms.indexOf(quizAnswer)) {
        option.classList.add('correct');
        option.querySelector('.option-letter').textContent = '✓';
      }
    });
    if (!correct) {
      button.classList.add('wrong');
      button.querySelector('.option-letter').textContent = '×';
    }
    $('quiz-feedback').classList.toggle('wrong', !correct);
    $('quiz-feedback').innerHTML = `<strong>${correct ? 'Correct' : 'Answer'} · ${esc(quizAnswer.name)}</strong>
      <p>${esc(quizAnswer.dailyExample || quizAnswer.example || quizAnswer.usage || '')}</p>
      <button type="button" id="quiz-review">Read note</button>`;
    $('quiz-review').onclick = () => openTerm(quizAnswer);
    if (!quizPool.length) {
      $('quiz-round-label').textContent = 'Finished · ' + quizScore + '/' + quizTotal;
      $('quiz-next').textContent = 'New quiz';
      if (quizMisses.length) {
        $('quiz-feedback').insertAdjacentHTML('beforeend', '<button id="retry-misses">Retry missed (' + quizMisses.length + ')</button>');
        $('retry-misses').onclick = () => startQuiz(quizMisses);
      }
    }
    $('quiz-next').disabled = false;
  }
  $('quiz-next').addEventListener('click', nextQuiz);
  $('quiz-field').addEventListener('change', () => startQuiz());

  // Saved notes and portable export.
  function renderSaved() {
    const list = terms.filter(term => saved.has(termKey(term)));
    $('saved-status').textContent = `${list.length.toLocaleString()} term${list.length === 1 ? '' : 's'}`;
    $('saved-status').parentElement.hidden = !list.length;
    $('saved-empty').hidden = !termsReady || list.length > 0;
    $('saved-grid').hidden = list.length === 0;
    $('saved-grid').innerHTML = list.length ? list.map(cardMarkup).join('') : '';
    bindTermCards($('saved-grid'));
    $('export-saved').disabled = list.length === 0;
  }
  $('export-saved').addEventListener('click', () => {
    const list = terms.filter(term => saved.has(termKey(term)));
    if (!list.length) return;
    const blob = new Blob([JSON.stringify(list, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'vocvia-field-notes.json'; link.click(); URL.revokeObjectURL(url); notify('Your field notes are on their way');
  });

  // No partial catalogue is exposed. A retry reuses completed, validated parts.
  const parts = new Map();
  function loadShelf() {
    if (!shelfRequest) shelfRequest = fetch('/assets/shelf.json?v=12').then(async response => {
      if (!response.ok) throw Error('Shelf unavailable');
      const data = await response.json();
      if (!data.daily?.length || !data.chunks?.length || !data.counts) throw Error('Invalid shelf');
      shelf = data;
      renderDirectoryAndDailyTerm();
      renderStudy();
      return data;
    }).catch(error => { shelfRequest = null; throw error; });
    return shelfRequest;
  }
  async function unpack(part, index) {
    if (parts.has(index)) return parts.get(index);
    const res = await fetch('/assets/catalogue-' + index + '.bin?v=' + part.hash);
    if (!res.ok) throw Error('Missing terms');
    const raw = await res.arrayBuffer();
    if (crypto.subtle) {
      const digest = await crypto.subtle.digest('SHA-256', raw);
      const hash = Array.from(new Uint8Array(digest), x => x.toString(16).padStart(2, '0')).join('');
      if (hash !== part.hash) throw Error('Stale terms');
    }
    const stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'));
    const batch = await new Response(stream).json();
    if (!Array.isArray(batch) || batch.length !== part.count) throw Error('Incomplete terms');
    parts.set(index, batch);
    return batch;
  }
  async function unpackLegacy() {
    const batches = await Promise.all(Array.from({length:8}, async (_, i) => {
      const suffix = i ? '-' + (i + 1) : '';
      const result = await fetch('/assets/vocvia-terms' + suffix + '.js');
      if (!result.ok) throw Error('Missing terms');
      const text = await result.text();
      return JSON.parse(text.slice(text.indexOf('.concat(') + 8, text.lastIndexOf(')')));
    }));
    return batches.flat();
  }
  function showLoadState(error) {
    failed = error;
    $('data-progress').hidden = termsReady;
    $('data-progress-text').textContent = error ? 'Vocabulary unavailable.' : 'Loading vocabulary…';
    $('retry-data').hidden = !error;
    for (const id of ['home-search','explore-query','prompt-query','map-query']) {
      $(id).setAttribute('aria-busy', String(!error && !termsReady));
    }
    if (error) {
      closeAllSearchSuggestions();
      if (document.body.dataset.currentView === 'terms') renderLibrary();
    }
  }
  function loadCatalogue() {
    if (termsReady) return Promise.resolve(true);
    if (loading) return loading;
    showLoadState(false);
    loading = (async () => {
      const data = await loadShelf();
      const rows = 'DecompressionStream' in window
        ? (await Promise.all(data.chunks.map(unpack))).flat() : await unpackLegacy();
      if (rows.length !== Object.values(data.counts).reduce((a,b) => a + b, 0)) throw Error('Count mismatch');
      terms = rows;
      deriveData();
      migrateProgress(saved, 'vocvia-saved');
      migrateProgress(mastered, 'vocvia-mastered');
      migratePaths();
      termsReady = true;
      parts.clear();
      showLoadState(false);
      refreshAfterTerms();
      const input = document.activeElement;
      if (input.id === 'prompt-query') renderPromptSuggestions();
      else if (input.id === 'home-search' || input.id === 'map-query') renderSearchSuggestions(input.id, input.getAttribute('aria-controls'));
      return true;
    })().catch(() => {
      termsReady = false;
      showLoadState(true);
      return false;
    }).finally(() => { loading = null; });
    return loading;
  }
  async function withTerm(item, action) {
    const view = document.body.dataset.currentView;
    if (await loadCatalogue() && document.body.dataset.currentView === view) {
      const term = lookup.get(termKey(item).toLowerCase());
      if (term) action(term);
    }
  }
  $('retry-data').onclick = () => loadCatalogue();
  $('home-search').addEventListener('focus', loadCatalogue);
  $('home-search').addEventListener('input', loadCatalogue);
  function refreshAfterTerms() {
    renderDirectoryAndDailyTerm();
    renderStudy();
    initPromptFields();
    initQuizFields();
    updateCounts();
    if (document.body.dataset.currentView === 'terms') { renderFilters(); renderLibrary(); }
    renderPromptStudio();
    renderPaths();
    renderSaved();
    if (document.body.dataset.currentView === 'map') renderMap(mapTerm);
    if (document.body.dataset.currentView === 'practice' && !quizAnswer) nextQuiz();
  }

  // Only the hero needs JS scroll positioning. The masthead and the speaker
  // recede at different speeds, leaving the search controls in normal flow.
  const hero = document.querySelector('.hero');
  const masthead = $('home-title');
  const stage = hero.querySelector('.speaker-stage');
  let scrollFrame = 0;
  function updateHero() {
    scrollFrame = 0;
    if (document.body.dataset.currentView !== 'home') return;
    positionHomeSuggestions();
    const distance = Math.max(1, hero.clientHeight);
    const t = reducedMotion.matches ? 0 : Math.max(0, Math.min(scrollY / distance, 1));
    masthead.style.transform = t ? `translateY(${distance * .19 * t}px) scale(${1 - .48 * t})` : '';
    stage.style.transform = t ? `translateY(${distance * .09 * t}px) scale(${1 - .26 * t})` : '';
  }
  function requestHero() {
    if (!scrollFrame && document.body.dataset.currentView === 'home' &&
        (!reducedMotion.matches || !$('home-suggestions').hidden)) {
      scrollFrame = requestAnimationFrame(updateHero);
    }
  }
  window.addEventListener('scroll', requestHero, {passive:true});
  window.addEventListener('resize', requestHero);
  window.visualViewport?.addEventListener('resize', requestHero);
  window.visualViewport?.addEventListener('scroll', requestHero);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) pendingTurn?.skipTransition();
    updateHero();
  });
  $('back-top').addEventListener('click', () => {
    document.querySelector('.brand').focus({preventScroll:true});
    window.scrollTo({top:0, behavior:reducedMotion.matches ? 'instant' : 'smooth'});
  });
  updateHero();

  // Study tools use a single working preview. The quick question runs entirely
  // on the small shelf, even before a visitor opens the full library.
  let tool = 'practice', miniRound = 0, miniChoice = null;
  function renderStudy() {
    if (!shelf) return;
    const panel = $('tool-preview');
    const day = Math.floor(Date.now() / 86400000);
    const word = shelf.daily[day % shelf.daily.length];
    const go = $('tool-launch');
    const copy = $('tool-extra');
    const names = {practice:'Start quiz',paths:'All paths',map:'Open map',prompts:'Prompt studio'};
    go.textContent = names[tool];
    go.onclick = async () => {
      if (tool === 'map') return withTerm(word, t => { mapTerm = t; setView('map'); });
      if (tool === 'prompts') return withTerm(word, t => {
        $('prompt-query').value = t.name;
        $('prompt-field').value = t.field;
        setView('prompts');
      });
      setView(tool);
    };
    copy.hidden = false;
    if (tool === 'practice') {
      const answer = shelf.daily[(day + 7 + miniRound) % shelf.daily.length];
      const choices = [answer, ...shelf.daily.filter(t => t.field === answer.field && t.name !== answer.name).slice(0,2)];
      choices.sort((a,b) => a.name.localeCompare(b.name));
      panel.innerHTML = `<h3>Which term fits?</h3><p>${esc(quizClue(answer))}</p>
        <div class="mini-options">${choices.map((t,i) => `<button data-choice="${i}">${esc(t.name)}</button>`).join('')}</div>
        <p id="mini-result" role="status"></p>`;
      const mark = choice => {
        miniChoice = choice;
        for (const b of panel.querySelectorAll('[data-choice]')) {
          b.disabled = true;
          if (choices[b.dataset.choice] === answer) b.classList.add('answer');
        }
        $('mini-result').textContent = choice === answer ? 'Correct!' : 'Answer · ' + answer.name;
        copy.textContent = 'Next word';
      };
      if (miniChoice) mark(miniChoice);
      panel.querySelectorAll('button').forEach(b => b.onclick = () => mark(choices[b.dataset.choice]));
      copy.textContent = miniChoice ? 'Next word' : 'Skip word';
      copy.onclick = () => { miniRound++; miniChoice = null; renderStudy(); };
    } else if (tool === 'paths') {
      const path = paths.find(p => p.roots.some(n => !mastered.has(p.field + '::' + n))) || paths[0];
      panel.innerHTML = `<h3>${esc(path.title)}</h3><p>${esc(path.desc)}</p><ol>${path.roots.map(n =>
        `<li>${esc(n)}${mastered.has(path.field + '::' + n) ? ' ✓' : ''}</li>`).join('')}</ol>`;
      copy.textContent = 'Study next word';
      copy.onclick = async () => { if (await loadCatalogue()) startPath(path.id); };
    } else {
      const map = tool === 'map';
      panel.innerHTML = `<h3>${esc(word.name)}</h3><p>${esc(map ? word.definition : promptsForTerm(word)[0])}</p>`;
      copy.textContent = map ? 'Read note' : 'Copy prompt';
      copy.onclick = () => map ? withTerm(word, openTerm) : copyText(panel.querySelector('p').textContent);
    }
  }
  for (const btn of document.querySelectorAll('[data-tool]')) btn.onclick = () => {
    tool = btn.dataset.tool;
    for (const item of btn.parentElement.children) item.setAttribute('aria-pressed', String(btn === item));
    renderStudy();
  };

  // Keyboard shortcut and initial render.
  renderDirectoryAndDailyTerm(); initPromptFields(); initQuizFields(); updateCounts(); renderPromptStudio(); renderPaths(); renderMap(mapTerm); renderSaved();
  function followAddress(initial = false) {
    if (!$('term-modal').hidden) closeModal();
    const name = location.hash.slice(1);
    setView($('view-' + name) ? name : 'home', {fromHistory:true, initial});
  }
  window.addEventListener('hashchange', () => followAddress());
  if (location.hash && location.hash !== '#home') followAddress(true);
  loadShelf().catch(() => showLoadState(true));
})();
