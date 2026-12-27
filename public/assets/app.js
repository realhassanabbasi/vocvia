(() => {
  'use strict';
  // Term data streams in after first paint (see streamTermData below), so the
  // 14MB library never blocks the initial render. These stay empty until then.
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
  const fieldMeta = {
    'Web design': { color: '#4ca78a', tint: '#e1f1e7', desc: 'Shape clear, accessible experiences for the web.' },
    'AI agents': { mark: '✳', color: '#8b77b7', tint: '#eee9f6', desc: 'Understand systems that plan, use tools, and act.' },
    'Automotive': { mark: '⌁', color: '#628d79', tint: '#e5eee4', desc: 'Understand how vehicles drive, work, and stay road-ready.' },
    'Graphic design': { mark: '◈', color: '#d47f5b', tint: '#f9e8de', desc: 'Use type, color, and form to guide attention.' },
    'Marketing': { mark: '⌁', color: '#ba9646', tint: '#f6efd9', desc: 'Connect the right people with a message that moves.' },
    'Digital Marketing': { color: '#a7824d', tint: '#f4eddf', desc: 'Reach audiences, shape campaigns, and measure growth online.' },
    'Sales': { color: '#547d72', tint: '#e2eee8', desc: 'Build trusted conversations, solve buyer needs, and grow lasting customer relationships.' },
    'Video Editing': { mark: '✂', color: '#956e58', tint: '#f1e9e3', desc: 'Shape picture, sound, color, and story in post-production.' },
    'Human Resources': { mark: '◌', color: '#7b8d69', tint: '#e8efe2', desc: 'Build workplaces where people can contribute, grow, and thrive.' },
    'Product & UX': { mark: '◌', color: '#4c9f80', tint: '#e1f1e7', desc: 'Make products easier to understand, use, and trust.' },
    'Software engineering': { mark: '⌘', color: '#7188be', tint: '#e7ecf7', desc: 'Build dependable systems, one useful decision at a time.' },
    'Data & analytics': { mark: '⌖', color: '#b57c9b', tint: '#f3e6ed', desc: 'Turn evidence into clearer questions and decisions.' },
    'Practical skills': { mark: '✳', color: '#4d9578', tint: '#dcefe2', desc: 'Make useful things across writing, design, media, SEO, and development.' },
    'Animation': { mark: '◉', color: '#bd8061', tint: '#f3e8df', desc: 'Shape movement, timing, performance, and visual storytelling.' },
    '3D Modeling': { mark: '◇', color: '#6f91b2', tint: '#e6edf3', desc: 'Build, refine, and prepare digital objects in three dimensions.' },
    'Robotics': { mark: '⌘', color: '#718a9c', tint: '#e6ecef', desc: 'Connect sensing, motion, control, and autonomy in physical systems.' },
    'Computer Engineering': { mark: '▦', color: '#a181ad', tint: '#eee8f1', desc: 'Understand the hardware, logic, and embedded systems inside computers.' },
    'Game Development': { mark: '◈', color: '#b28b50', tint: '#f2ecdf', desc: 'Turn game ideas into playable, tested, and polished experiences.' },
    'Prompt Engineering': { mark: '✳', color: '#648f9d', tint: '#e3ecee', desc: 'Design, test, and refine instructions for AI systems.' }
  };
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
  const writeStore = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
  // Batches rapid keystrokes so a full 15k-term scan + sort runs once per pause, not per key.
  function debounce(fn, wait) {
    let timer = 0;
    return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), wait); };
  }
  let toastTimer, focusBeforeModal = null, activeTerm = null, activePathId = null;
  let selectedField = 'All', selectedTopic = 'All', savedOnly = false, visibleCount = 12, sortOrder = 'relevance';
  let quizAnswer = null, quizLocked = false, quizRound = 0, quizScore = 0;
  let mastered = new Set(readStore('vocvia-mastered', []));
  let saved = new Set(readStore('vocvia-saved', []));
  let pathProgress = readStore('vocvia-path-progress', {});

  function notify(message) {
    $('toast-message').textContent = message;
    $('toast').classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('toast').classList.remove('show'), 2200);
  }
  function findTerm(name, field) {
    if (!name) return null;
    const q = String(name).toLowerCase().trim();
    if (field && lookup.has(`${field}::${q}`)) return lookup.get(`${field}::${q}`);
    if (byName.has(q)) return byName.get(q);
    const aliasMatch = terms.find(t => (Array.isArray(t.synonyms) ? t.synonyms : []).some(alias => normalizeSearch(alias) === normalizeSearch(q)) && (!field || t.field === field));
    if (aliasMatch) return aliasMatch;
    return terms.find(t => (!field || t.field === field) && t.name.toLowerCase().startsWith(q))
      || terms.find(t => (!field || t.field === field) && t.name.toLowerCase().includes(q))
      || terms.find(t => t.name.toLowerCase().includes(q)) || null;
  }
  function getSearchText(term) {
    const tags = Array.isArray(term.tags) ? term.tags.join(' ') : (term.tags || '');
    return [term.name, term.field, term.topic, term.family, term.parent, ...(term.synonyms || []), ...(term.prompts || []), tags, term.definition, term.example, term.dailyExample, term.fieldExample, term.usage, term.works, term.prompt].join(' ').toLowerCase();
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
  function termSearchScore(term, query, field, distances) {
    const row = termIndex(term);
    let direct = aliasPhraseScore(row.name, query, distances);
    for (const alias of row.aliases) direct = Math.max(direct, aliasPhraseScore(alias, query, distances));
    if (direct) return direct;
    const topic = phraseScore(row.topic ??= normalizeSearch(term.topic), query, distances);
    const tags = phraseScore(row.tags ??= normalizeSearch(term.tags), query, distances);
    const metadata = Math.max(0, topic - 90, field - 180, tags - 250);
    if (metadata >= 430) return metadata;
    row.body ??= normalizeSearch([term.definition, term.example, term.dailyExample, term.fieldExample].join(' '));
    return Math.max(metadata, Math.min(430, phraseScore(row.body, query, distances) - 150));
  }
  function fieldSearchScore(field, query) {
    const key = normalizeSearch(query);
    return [field, ...(fieldAliases[field] || [])].reduce((score, value) => Math.max(score, aliasPhraseScore(normalizeSearch(value), key)), 0);
  }
  function searchSuggestions(query, limit = 6) {
    if (normalizeSearch(query).length < 2) return [];
    const candidates = [];
    fields.forEach(field => {
      const score = fieldSearchScore(field, query);
      if (score >= 400) candidates.push({ type: 'field', field, score, label: field, sub: 'FIELD · choose a category' });
    });
    // Prefer fast exact and prefix suggestions. Full ranking handles fuzzy matches.
    const key = normalizeSearch(query);
    for (const [index, term] of terms.entries()) {
      const {name, aliases} = termIndex(term);
      const score = name === key ? 1200 : name.startsWith(key) ? 1020 : name.includes(key) ? 850 :
        aliases.some(s => s.includes(key)) ? 760 : 0;
      if (score) candidates.push({type:'term', term, index, score, label:term.name, sub:term.field});
    }
    if (!candidates.length) {
      for (const {term,index,score} of rankedTerms(query).slice(0,limit)) {
        candidates.push({type:'term',term,index,score,label:term.name,sub:term.field});
      }
    }
    const strongestField = candidates.filter(item => item.type === 'field').sort((a, b) => b.score - a.score)[0];
    if (strongestField && strongestField.score >= 700) {
      const relatedTerms = candidates.filter(item => item.type === 'term' && item.term.field === strongestField.field && item.score >= 700);
      candidates.length = 0;
      candidates.push(strongestField, ...relatedTerms);
    }
    const unique = new Set();
    return candidates.sort((a, b) => b.score - a.score || a.label.localeCompare(b.label))
      .filter(item => {
        const key = normalizeSearch(item.label);
        if (unique.has(key)) return false;
        unique.add(key);
        return true;
      }).slice(0, limit);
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
    const distances = new Map();
    const scores = new Map(fields.map(field => [field, fieldSearchScore(field, key)]));
    const results = terms.map((term, index) => ({
      term, index, score: termSearchScore(term, key, scores.get(term.field), distances)
    })).filter(item => item.score >= 300)
      .sort((a, b) => b.score - a.score || a.term.name.localeCompare(b.term.name));
    lastRanking = {terms, count:terms.length, key, results};
    return results;
  }
  // The two snapshots turn together, so an outgoing page can retain its scroll
  // position without duplicating the DOM or leaving offscreen links focusable.
  const pages = Array.from(document.querySelectorAll('.view'), page => page.id.slice(5));
  let pendingTurn, navigationId = 0;
  function setView(name, options = {}) {
    if (!pages.includes(name)) return;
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
    document.documentElement.dataset.turn = pages.indexOf(name) > pages.indexOf(current) ? 'next' : 'previous';
    if (!document.startViewTransition) {
      draw();
      const direction = document.documentElement.dataset.turn === 'next' ? 1 : -1;
      $('view-' + name).animate?.([
        {transform: `perspective(1100px) translateX(${direction * 10}%) rotateY(${direction * -14}deg)`, opacity:0.32},
        {transform:'none', opacity:1}
      ], {duration:350, easing:'cubic-bezier(.2,.8,.22,1)'});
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
    if (name === 'home') syncRail();
    if (name === 'saved') renderSaved();
    if (name === 'paths') renderPaths();
    if (name === 'terms') { renderFilters(); renderLibrary(); }
    if (name === 'prompts') { renderPromptStudio(); }
    if (name === 'map') renderMap(mapTerm);
    if (name === 'practice' && !quizAnswer) nextQuiz();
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
    document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#141615' : '#ffffff';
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
  navMoreTrigger.setAttribute('aria-label', 'More pages');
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
    const items = entries.get(field) || [];
    const examples = (samples[field] || []).filter(n => lookup.has(`${field}::${n}`.toLowerCase()));
    for (const {name} of items) {
      if (examples.length === 3) break;
      if (name.length < 26 && !examples.includes(name)) examples.push(name);
    }
    return `<a href="#terms" class="field-row" data-home-field="${esc(field)}">
      ${artwork(field)}
      <strong>${esc(field)}</strong>
      <span class="examples">${examples.map(n => esc(n)).join(' · ')}</span>
      <span class="entry-count">${items.length ? items.length.toLocaleString() + ' terms' : ''}</span>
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
  $('surprise').addEventListener('click', () => {
    closeAllSearchSuggestions();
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
        const count = entries.get(link.dataset.homeField)?.length;
        if (count) link.querySelector('.entry-count').textContent = count.toLocaleString() + ' terms';
      }
    }
    $('shelf-count').textContent = availableFields().length || '';
    $('surprise').disabled = !terms.length;
    syncRail();
    const dayNumber = Math.floor(Date.now() / 86400000);
    const daily = baseTerms[(dayNumber % Math.max(1, baseTerms.length))] || terms[0];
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
        $('home-day-open').onclick = () => openTerm(daily);
        $('home-day-save').onclick = () => toggleSaved(daily);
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
    const isSaved = saved.has(term.name);
    $('home-day-save').setAttribute('aria-pressed',String(isSaved));
    $('home-day-save').title = isSaved ? 'Remove from saved terms' : 'Save word';
  }
  $('home-search-form').addEventListener('submit', event => {
    event.preventDefault();
    closeAllSearchSuggestions();
    $('explore-query').value = $('home-search').value.trim();
    selectedField = 'All'; initial = 'All'; selectedTopic = 'All'; savedOnly = false; visibleCount = 12; setView('terms');
  });
  function renderSearchSuggestions(inputId, panelId) {
    const input = $(inputId), panel = $(panelId), query = input.value.trim();
    if (document.activeElement !== input) return;
    const matches = searchSuggestions(query).filter(item => (inputId !== 'explore-query' && inputId !== 'map-query') || item.type === 'term');
    const canSearch = normalizeSearch(query).length >= 2;
    panel.hidden = !canSearch;
    input.setAttribute('aria-expanded', String(canSearch));
    if (!matches.length) {
      panel.innerHTML = canSearch ? '<div class="search-suggestion-empty" role="status">No close match yet. Try a shorter word or a field name.</div>' : '';
      return;
    }
    panel.innerHTML = matches.map(item => item.type === 'field'
      ? `<button type="button" class="search-suggestion" role="option" aria-selected="false" data-suggestion-field="${esc(item.field)}"><span class="suggestion-mark" aria-hidden="true">✦</span><span class="suggestion-copy"><b>${esc(item.label)}</b><small>${esc(item.sub)}</small></span><span class="suggestion-kind">FIELD</span></button>`
      : `<button type="button" class="search-suggestion" role="option" aria-selected="false" data-suggestion-term="${item.index}"><span class="suggestion-mark" aria-hidden="true"><svg aria-hidden="true"><use href="#i-book"/></svg></span><span class="suggestion-copy"><b>${esc(item.label)}</b><small>${esc(item.sub)}</small></span><span class="suggestion-kind">TERM</span></button>`).join('');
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
    // Keep adjacent letters within thumb reach without moving the page.
    const offset = button.getBoundingClientRect().left - alphabet.getBoundingClientRect().left;
    alphabet.scrollBy({left:offset + (button.offsetWidth - alphabet.clientWidth) / 2,
      behavior:reducedMotion.matches ? 'instant' : 'smooth'});
    visibleCount = 12;
    renderLibrary();
  });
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
    if (initial === 'All' && alphabet.firstElementChild.getAttribute('aria-pressed') !== 'true') alphabet.scrollLeft = 0;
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
    $('topic-filter-row').hidden = selectedField !== 'Practical skills' || !topics.length;
    $('topic-filter-label').textContent = selectedField === 'Practical skills' ? 'SKILL AREA' : 'TOPIC';
    $('topic-filter').innerHTML = `<option value="All">All ${topics.length} areas</option>` + topics.map(topic => `<option value="${esc(topic)}">${esc(topic)}</option>`).join('');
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
    const mark = saved.has(term.name)
      ? '<svg aria-hidden="true"><use href="#i-bookmark"/></svg><span class="sr-only">Saved</span>'
      : '<svg class="open-note" aria-hidden="true"><use href="#i-plus"/></svg>';
    return `<button class="term-card" type="button" data-term-index="${index}">
      ${wordArt(term)}
      <span class="term-card-top term-field">${esc(term.family || term.field)}</span>
      <h3>${esc(term.name)}</h3><p>${esc(term.definition)}</p>
      <span class="term-card-bottom">${mark}</span>
    </button>`;
  }
  function bindTermCards(container) {
    container.querySelectorAll('[data-term-index]').forEach(button => button.addEventListener('click', () => openTerm(terms[Number(button.dataset.termIndex)])));
  }
  // Open on useful foundational words. A–Z order remains available in Filters.
  const introductions = ['Wireframe', 'AI agent', 'Typography', 'Depth of field', 'Keyframe', 'Persona',
    'Algorithm', 'Color theory', 'Brand identity', 'User journey', 'Contrast', 'Responsive design'];
  function renderLibrary() {
    updateLibraryHeader();
    const query = $('explore-query').value.trim().toLowerCase();
    let ranked = query ? rankedTerms(query) : terms.map(term => ({term, score:0}));
    ranked = ranked.filter(({ term }) => (selectedField === 'All' || term.field === selectedField)
      && (selectedTopic === 'All' || term.topic === selectedTopic)
      && (initial === 'All' || firstLetter(term) === initial)
      && (!savedOnly || saved.has(term.name)));
    if (sortOrder === 'field') ranked.sort((a, b) => a.term.field.localeCompare(b.term.field) || b.score - a.score || a.term.name.localeCompare(b.term.name));
    else if (!query || sortOrder === 'alpha') ranked.sort((a, b) => a.term.name.localeCompare(b.term.name));
    if (!query && initial === 'All' && sortOrder === 'relevance' && selectedField === 'All' && !savedOnly) {
      const first = new Set(introductions.map(name => byName.get(name.toLowerCase())).filter(Boolean));
      ranked = [...Array.from(first, term => ({term})), ...ranked.filter(item => !first.has(item.term))];
    }
    const found = ranked.map(item => item.term);
    const page = found.slice(0, visibleCount);
    $('library-status').textContent = !termsReady && !terms.length ? '' : `Showing ${page.length.toLocaleString()} of ${found.length.toLocaleString()} terms`;
    $('term-grid').innerHTML = page.length ? page.map(cardMarkup).join('')
      : !termsReady ? '<div class="empty-state">Loading terms…</div>'
      : `<div class="empty-state"><b>${savedOnly ? 'No saved notes here yet.' : 'No close matches found.'}</b>${savedOnly ? 'Open any field note and save it to start your collection.' : 'Try a broader phrase, another field, or reset the filters.'}</div>`;
    bindTermCards($('term-grid'));
    $('load-more').hidden = found.length <= visibleCount;
    $('load-more').innerHTML = `Show more <span aria-hidden="true">＋</span>`;
  }
  $('explore-query').addEventListener('input', () => { initial = 'All'; visibleCount = 12; });
  $('explore-query').addEventListener('input', debounce(() => {
    renderSearchSuggestions('explore-query', 'explore-suggestions');
    renderLibrary();
  }, 180));
  $('explore-query').addEventListener('focus', () => renderSearchSuggestions('explore-query', 'explore-suggestions'));
  bindSuggestionKeyboard('explore-query', 'explore-suggestions');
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
  // Keep the explanation in one plain-language sequence; prompts are ready to copy.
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
    if (document.activeElement !== input) return;
    const matches = searchSuggestions(input.value.trim(), 7);
    panel.hidden = !matches.length;
    input.setAttribute('aria-expanded', String(matches.length > 0));
    panel.innerHTML = matches.map(item => item.type === 'field'
      ? `<button type="button" class="search-suggestion" role="option" aria-selected="false" data-prompt-field="${esc(item.field)}"><span class="suggestion-mark" aria-hidden="true">✦</span><span class="suggestion-copy"><b>${esc(item.label)}</b><small>${esc(item.sub)}</small></span><span class="suggestion-kind">FIELD</span></button>`
      : `<button type="button" class="search-suggestion" role="option" aria-selected="false" data-prompt-term="${item.index}"><span class="suggestion-mark" aria-hidden="true"><svg aria-hidden="true"><use href="#i-book"/></svg></span><span class="suggestion-copy"><b>${esc(item.label)}</b><small>${esc(item.sub)}</small></span><span class="suggestion-kind">TERM</span></button>`).join('');
    panel.querySelectorAll('[data-prompt-field]').forEach(button => button.addEventListener('click', () => {
      $('prompt-field').value = button.dataset.promptField;
      $('prompt-query').value = '';
      closeAllSearchSuggestions();
      renderPromptStudio('');
    }));
    panel.querySelectorAll('[data-prompt-term]').forEach(button => button.addEventListener('click', () => {
      const term = terms[Number(button.dataset.promptTerm)];
      $('prompt-field').value = 'All';
      $('prompt-query').value = term.name;
      closeAllSearchSuggestions();
      renderPromptStudio(term.name);
    }));
  }
  function renderPromptStudio(query = $('prompt-query').value.trim()) {
    const field = $('prompt-field').value || 'All';
    const fieldSuggestion = query ? searchSuggestions(query, 10).find(item => item.type === 'field' && item.score >= 850 && (field === 'All' || item.field === field)) : null;
    const best = query && !fieldSuggestion ? rankedTerms(query).find(item => field === 'All' || item.term.field === field)?.term : null;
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
      <section class="note-section note-prompts"><div class="depth-label">TRY IT IN A PROMPT</div><p class="note-prompt-intro">Copy one and fill in the bracketed details.</p><div class="term-prompt-list">${promptCards(prompts)}</div></section>`;
    bindPromptCopies($('depth-content'), prompts);
  }
  function syncModalActions() {
    if (!activeTerm) return;
    const isSaved = saved.has(activeTerm.name), isMastered = mastered.has(activeTerm.name);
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
    document.querySelector('.modal-connections').open = false;
    if (!alreadyOpen) focusBeforeModal = document.activeElement;
    $('modal-title').textContent = term.name;
    $('modal-field').textContent = term.field.toUpperCase();
    $('modal-kind').textContent = term.kind || 'Foundation term';
    $('modal-index').textContent = `${term.field.toUpperCase()} / ${String(terms.indexOf(term) + 1).padStart(4, '0')}`;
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
    if (term.topic) linkedNames.push(...terms.filter(item => item !== term && item.topic === term.topic).map(item => item.name));
    const related = [...new Map(linkedNames.map(name => findTerm(name, term.field)).filter(item => item && item !== term && !treeNames.has(item.name.toLowerCase())).map(item => [item.name, item])).values()].slice(0, 6);
    $('related-list').innerHTML = related.length
      ? related.map(item => `<button type="button" class="related-term" data-term-index="${terms.indexOf(item)}">${esc(item.name)}</button>`).join('')
      : '<span class="related-empty">Search another phrase or use the concept map to wander further.</span>';
    bindModalTermButtons($('related-list'));
    renderDepth(); syncModalActions();
    if (!alreadyOpen) {
      sheet.classList.add('opening');
      $('term-modal').hidden = false;
      document.body.style.overflow = 'hidden';
      $('modal-close').focus({preventScroll:true});
    }
  }
  function closeModal() {
    resetSheetMotion();
    $('term-modal').hidden = true; document.body.style.overflow = ''; activeTerm = null; activePathId = null;
    const trigger = focusBeforeModal?.isConnected ? focusBeforeModal :
      document.querySelector(`.view.active [data-term-index="${focusBeforeModal?.dataset.termIndex}"]`);
    (trigger || $('workspace')).focus({preventScroll:true});
  }
  function toggleSaved(term) {
    if (saved.has(term.name)) { saved.delete(term.name); notify('Removed from your saved notes'); }
    else { saved.add(term.name); notify('Term saved'); }
    writeStore('vocvia-saved', [...saved]); updateCounts(); syncModalActions(); renderFilters(); renderLibrary(); renderSaved();
    const daily = $('home-day-save')?.dataset.termKey;
    if (daily === `${term.field}::${term.name}`) syncDailySave(term);
  }
  function toggleMastered() {
    if (!activeTerm) return;
    if (mastered.has(activeTerm.name)) { mastered.delete(activeTerm.name); notify('Moved back to your learning list'); }
    else { mastered.add(activeTerm.name); notify('Marked as learned — nice work'); if (activePathId) advancePath(activePathId, activeTerm); }
    writeStore('vocvia-mastered', [...mastered]); syncModalActions(); updateCounts(); renderPaths();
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
      const focusable = [...$('term-modal').querySelectorAll('button:not([disabled]), [href], input, select, [tabindex]:not([tabindex="-1"])')].filter(el => el.offsetParent !== null);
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
    $('path-complete-count').textContent = Object.values(pathProgress).reduce((sum, count) => sum + Number(count || 0), 0).toLocaleString();
  }

  // Guided routes through each field.
  const paths = [
    { id: 'web-foundations', field: 'Web design', title: 'Make a site that works', desc: 'From page structure to a clearer path through the screen.', roots: ['Information architecture', 'Responsive design', 'Accessibility', 'Usability testing'], color: '#4ca78a' },
    { id: 'agent-systems', field: 'AI agents', title: 'Give an agent a useful job', desc: 'Understand the pieces behind systems that reason and use tools.', roots: ['AI agent', 'Tool use', 'Agent memory', 'Evaluation'], color: '#8b77b7' },
    { id: 'visual-language', field: 'Graphic design', title: 'Make an idea visible', desc: 'Build a visual vocabulary for hierarchy, type, color, and form.', roots: ['Visual hierarchy', 'Typography', 'Color theory', 'Composition'], color: '#d47f5b' },
    { id: 'market-signal', field: 'Marketing', title: 'Find the signal in the story', desc: 'Connect a real audience with an offer worth remembering.', roots: ['Positioning', 'Audience', 'Campaign', 'Conversion rate'], color: '#ba9646' },
    { id: 'product-humane', field: 'Product & UX', title: 'Design for real people', desc: 'Turn observation into thoughtful, testable product decisions.', roots: ['User research', 'Accessibility', 'Usability testing', 'User journey'], color: '#4c9f80' },
    { id: 'software-trust', field: 'Software engineering', title: 'Ship a dependable service', desc: 'Trace the choices that make software maintainable and resilient.', roots: ['API', 'Code review', 'Observability', 'Reliability'], color: '#7188be' },
    { id: 'data-decisions', field: 'Data & analytics', title: 'Trust the signal', desc: 'Move from a question to evidence, and from evidence to action.', roots: ['Metric', 'Cohort analysis', 'Data quality', 'Causal inference'], color: '#b57c9b' },
    { id: 'color-language', field: 'Graphic design', title: 'Build color with intention', desc: 'Move from color properties to harmony, contrast, and image-making.', roots: ['Color theory', 'Color attributes', 'Hue', 'Color harmony', 'Color contrast', 'Monochromatic color scheme', 'Color grading'], color: '#4f9479' },
    { id: 'practical-creative', field: 'Practical skills', title: 'Make an idea real', desc: 'Move from a clear brief to a useful piece of writing, design, media, or software.', roots: ['Graphic design', 'Content writing', 'Photography', 'Full-stack development'], color: '#4d9578' }
  ];
  function resolvePathTerm(root, field) {
    const exact = terms.find(t => t.field === field && t.name.toLowerCase() === root.toLowerCase());
    if (exact) return exact;
    const inField = terms.find(t => t.field === field && t.name.toLowerCase().startsWith(`${root.toLowerCase()} —`));
    return inField || terms.find(t => t.name.toLowerCase().includes(root.toLowerCase())) || terms.find(t => t.field === field) || null;
  }
  function renderPaths() {
    const totalDone = Object.values(pathProgress).reduce((sum, count) => sum + Number(count || 0), 0);
    $('path-complete-count').textContent = totalDone.toLocaleString();
    $('paths-grid').innerHTML = paths.map(path => {
      const steps = path.roots.map(root => resolvePathTerm(root, path.field)).filter(Boolean);
      const done = Math.min(Number(pathProgress[path.id] || 0), steps.length);
      return `<article class="path-card">
        ${artwork(path.field)}
        <div class="path-card-head"><span class="path-field"><i></i>${esc(path.field)}</span><span class="path-step-count">${String(steps.length).padStart(2, '0')} FIELD NOTES</span></div>
        <h2>${esc(path.title)}</h2><p>${esc(path.desc)}</p>
        <div class="path-steps">${steps.map((term, index) => `<button type="button" class="path-step ${index < done ? 'complete' : ''}" data-path-id="${esc(path.id)}" data-path-index="${index}" data-term-index="${terms.indexOf(term)}"><span class="step-number">${index < done ? '✓' : String(index + 1).padStart(2, '0')}</span><span>${esc(term.name)}</span></button>`).join('')}</div>
        <div class="path-card-footer"><div class="path-progress-track"><i style="width:${steps.length ? Math.round(done / steps.length * 100) : 0}%"></i></div><button type="button" data-start-path="${esc(path.id)}">${done === steps.length ? 'Revisit trail' : done ? 'Continue trail' : 'Start the trail'}</button></div>
      </article>`;
    }).join('');
    $('paths-grid').querySelectorAll('[data-path-index]').forEach(button => button.addEventListener('click', () => {
      activePathId = button.dataset.pathId; openTerm(terms[Number(button.dataset.termIndex)]);
    }));
    $('paths-grid').querySelectorAll('[data-start-path]').forEach(button => button.addEventListener('click', () => startPath(button.dataset.startPath)));
  }
  function startPath(id) {
    const path = paths.find(item => item.id === id); if (!path) return;
    activePathId = id;
    const index = Math.min(Number(pathProgress[id] || 0), path.roots.length - 1);
    const term = resolvePathTerm(path.roots[index] || path.roots[0], path.field);
    openTerm(term);
  }
  function advancePath(id, term) {
    const path = paths.find(item => item.id === id); if (!path) return;
    const roots = path.roots.map(root => resolvePathTerm(root, path.field)).filter(Boolean);
    const step = roots.findIndex(item => item.name === term.name);
    if (step >= 0) pathProgress[id] = Math.max(Number(pathProgress[id] || 0), step + 1);
    writeStore('vocvia-path-progress', pathProgress);
  }

  // Constellation map.
  const nodePositions = [[18, 22], [78, 20], [87, 49], [72, 80], [27, 82], [11, 52], [51, 10], [52, 91]];
  function renderMap(term) {
    if (!term) return;
    mapTerm = term;
    const hierarchy = [term.parent, ...(term.children || [])].map(name => findTerm(name, term.field)).filter(Boolean);
    const related = (Array.isArray(term.related) ? term.related : []).map(name => findTerm(name, term.field)).filter(Boolean);
    const sameTopic = term.topic ? terms.filter(item => item.topic === term.topic && item.name !== term.name) : [];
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
      const [x, y] = nodePositions[index]; const color = fieldMeta[item.field]?.color || '#177e70';
      return `<button class="graph-node" style="left:${x}%;top:${y}%;--node-color:${color}" data-map-index="${index + 1}"><span class="node-dot"></span><span>${esc(item.name)}</span></button>`;
    }).join('');
    $('graph-nodes').querySelectorAll('[data-map-index]').forEach(button => button.addEventListener('click', () => {
      const next = nodes[Number(button.dataset.mapIndex)]; if (next) { mapTerm = next; renderMap(next); }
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
  function initQuizFields() {
    $('quiz-field').innerHTML = `<option value="All">All fields</option>` + fields.map(field => `<option value="${esc(field)}">${esc(field)}</option>`).join('');
  }
  function nextQuiz() {
    const field = $('quiz-field').value || 'All';
    const pool = terms.filter(term => field === 'All' || term.field === field);
    if (pool.length < 4) return;
    quizAnswer = pool[Math.floor(Math.random() * pool.length)]; quizLocked = false; quizRound++;
    const distractors = [];
    while (distractors.length < 3) {
      const candidate = pool[Math.floor(Math.random() * pool.length)];
      if (candidate !== quizAnswer && !distractors.includes(candidate)) distractors.push(candidate);
    }
    const options = [quizAnswer, ...distractors].sort(() => Math.random() - .5);
    $('quiz-round-label').textContent = `ROUND ${String(quizRound).padStart(2, '0')}`;
    $('quiz-score').textContent = String(quizScore);
    $('quiz-progress-fill').style.width = `${Math.min(100, ((quizRound - 1) % 10) * 10 + 8)}%`;
    $('quiz-clue').textContent = `“${quizAnswer.definition}”`;
    $('quiz-feedback').textContent = ''; $('quiz-feedback').classList.remove('wrong'); $('quiz-next').disabled = true;
    $('quiz-options').innerHTML = options.map((item, index) => `<button type="button" class="quiz-option" data-answer-index="${terms.indexOf(item)}"><span class="option-letter">${String.fromCharCode(65 + index)}</span><span>${esc(item.name)}</span></button>`).join('');
    $('quiz-options').querySelectorAll('[data-answer-index]').forEach(button => button.addEventListener('click', () => answerQuiz(terms[Number(button.dataset.answerIndex)], button)));
  }
  function answerQuiz(term, button) {
    if (quizLocked) return; quizLocked = true;
    const correct = term === quizAnswer;
    if (correct) quizScore++;
    $('quiz-score').textContent = String(quizScore);
    $('quiz-options').querySelectorAll('.quiz-option').forEach(option => {
      option.disabled = true;
      if (Number(option.dataset.answerIndex) === terms.indexOf(quizAnswer)) option.classList.add('correct');
    });
    if (!correct) button.classList.add('wrong');
    $('quiz-feedback').classList.toggle('wrong', !correct);
    $('quiz-feedback').innerHTML = `${correct ? 'Exactly right.' : `Close — the answer is ${esc(quizAnswer.name)}.`} <button type="button" id="quiz-review">Open the field note</button>`;
    $('quiz-review').addEventListener('click', () => openTerm(quizAnswer));
    $('quiz-next').disabled = false;
  }
  $('quiz-next').addEventListener('click', nextQuiz);
  $('quiz-field').addEventListener('change', () => { quizScore = 0; quizRound = 0; nextQuiz(); });

  // Saved notes and portable export.
  function renderSaved() {
    const list = terms.filter(term => saved.has(term.name));
    $('saved-status').textContent = `${list.length.toLocaleString()} term${list.length === 1 ? '' : 's'}`;
    $('saved-status').parentElement.hidden = !list.length;
    $('saved-empty').hidden = list.length > 0;
    $('saved-grid').hidden = list.length === 0;
    $('saved-grid').innerHTML = list.length ? list.map(cardMarkup).join('') : '';
    bindTermCards($('saved-grid'));
    $('export-saved').disabled = list.length === 0;
  }
  $('export-saved').addEventListener('click', () => {
    const list = terms.filter(term => saved.has(term.name));
    if (!list.length) return;
    const blob = new Blob([JSON.stringify(list, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'vocvia-field-notes.json'; link.click(); URL.revokeObjectURL(url); notify('Your field notes are on their way');
  });

  // ---- Progressive term-data streaming ----
  // The 14MB term library loads chunk by chunk AFTER first paint, so the page
  // is interactive instantly. Search works over whatever has arrived so far,
  // with a live count, and the full library unlocks when the last chunk lands.
  const TERM_CHUNKS = [
    'assets/vocvia-terms.js',
    'assets/vocvia-terms-2.js',
    'assets/vocvia-terms-3.js',
    'assets/vocvia-terms-4.js',
    'assets/vocvia-terms-5.js',
    'assets/vocvia-terms-6.js',
    'assets/vocvia-terms-7.js',
    'assets/vocvia-terms-8.js'
  ];
  function loadChunk(src) {
    return new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = src;
      el.onload = () => resolve();
      el.onerror = () => reject(new Error('term chunk failed: ' + src));
      document.head.appendChild(el);
    });
  }
  function updateDataProgress() {
    const text = $('data-progress-text');
    if (text) text.textContent = termsReady
      ? `${terms.length.toLocaleString()} terms ready`
      : `Warming up the library · ${terms.length.toLocaleString()} terms`;
    const wrap = $('data-progress');
    if (wrap) wrap.classList.toggle('is-done', termsReady);
  }
  function setSearchReady(ready) {
    termsReady = ready;
    ['home-search', 'explore-query', 'prompt-query', 'map-query'].forEach(id => {
      const input = $(id);
      if (!input) return;
      input.setAttribute('aria-busy', String(!ready));
      if (!ready && input.dataset.warmPh === undefined) {
        input.dataset.warmPh = input.placeholder || '';
        input.placeholder = input.dataset.warmPh;
      } else if (ready && input.dataset.warmPh !== undefined) {
        input.placeholder = input.dataset.warmPh;
        delete input.dataset.warmPh;
      }
    });
    updateDataProgress();
  }
  async function streamTermData() {
    setSearchReady(false);
    try {
      for (const src of TERM_CHUNKS) {
        await loadChunk(src);
        // Chunks self-concat onto window.VOCVIA_TERMS in file order.
        terms = Array.isArray(window.VOCVIA_TERMS) ? window.VOCVIA_TERMS : terms;
        deriveData();
        updateDataProgress();
        // If the user is already browsing terms, grow the results live.
        if (document.body.dataset.currentView === 'terms') { renderFilters(); renderLibrary(); }
      }
    } catch (err) {
      notify('The library only partly loaded — search covers what arrived. Reload to retry.');
    }
    terms = Array.isArray(window.VOCVIA_TERMS) ? window.VOCVIA_TERMS : terms;
    deriveData();
    setSearchReady(true);
    refreshAfterTerms();
  }
  function refreshAfterTerms() {
    renderDirectoryAndDailyTerm();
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
    const distance = Math.max(1, hero.clientHeight);
    const t = reducedMotion.matches ? 0 : Math.max(0, Math.min(scrollY / distance, 1));
    masthead.style.transform = t ? `translateY(${distance * .19 * t}px) scale(${1 - .48 * t})` : '';
    stage.style.transform = t ? `translateY(${distance * .09 * t}px) scale(${1 - .26 * t})` : '';
  }
  function requestHero() {
    if (!scrollFrame && !reducedMotion.matches && document.body.dataset.currentView === 'home') {
      scrollFrame = requestAnimationFrame(updateHero);
    }
  }
  window.addEventListener('scroll', requestHero, {passive:true});
  window.addEventListener('resize', requestHero);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) pendingTurn?.skipTransition();
    updateHero();
  });
  $('back-top').addEventListener('click', () => {
    document.querySelector('.brand').focus({preventScroll:true});
    window.scrollTo({top:0, behavior:reducedMotion.matches ? 'instant' : 'smooth'});
  });
  // Trigger the stagger when the lettering itself reaches the viewport.
  if ('IntersectionObserver' in window) {
    const steps = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) $('site-ending').classList.remove('stepping');
      else if (entry.intersectionRatio >= .12) $('site-ending').classList.add('stepping');
    }, {threshold:[0,.12]});
    steps.observe(document.querySelector('.footer-mark'));
  }
  updateHero();

  // Keyboard shortcut and initial render.
  renderDirectoryAndDailyTerm(); initPromptFields(); initQuizFields(); updateCounts(); renderPromptStudio(); renderPaths(); renderMap(mapTerm); renderSaved();
  function followAddress(initial = false) {
    if (!$('term-modal').hidden) closeModal();
    const name = location.hash.slice(1);
    setView($('view-' + name) ? name : 'home', {fromHistory:true, initial});
  }
  window.addEventListener('hashchange', () => followAddress());
  if (location.hash && location.hash !== '#home') followAddress(true);
  // Stream the term library after first paint — it must never block the render.
  if ('requestIdleCallback' in window) requestIdleCallback(() => { streamTermData(); }, { timeout: 3000 });
  else setTimeout(() => { streamTermData(); }, 60);

})();
