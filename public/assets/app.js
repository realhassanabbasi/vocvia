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
    'Web design': { mark: '↗', color: '#4ca78a', tint: '#e1f1e7', desc: 'Shape clear, accessible experiences for the web.' },
    'AI agents': { mark: '✳', color: '#8b77b7', tint: '#eee9f6', desc: 'Understand systems that plan, use tools, and act.' },
    'Automotive': { mark: '⌁', color: '#628d79', tint: '#e5eee4', desc: 'Understand how vehicles drive, work, and stay road-ready.' },
    'Graphic design': { mark: '◈', color: '#d47f5b', tint: '#f9e8de', desc: 'Use type, color, and form to guide attention.' },
    'Marketing': { mark: '⌁', color: '#ba9646', tint: '#f6efd9', desc: 'Connect the right people with a message that moves.' },
    'Digital Marketing': { mark: '↗', color: '#a7824d', tint: '#f4eddf', desc: 'Reach audiences, shape campaigns, and measure growth online.' },
    'Sales': { mark: '↗', color: '#547d72', tint: '#e2eee8', desc: 'Build trusted conversations, solve buyer needs, and grow lasting customer relationships.' },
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
  const fieldIconPaths = {
    'Web design': '<rect x="3.2" y="4" width="17.6" height="16" rx="2.2"/><path d="M3.5 8h17M7 6h.01M10 6h.01M8 12l-2 2 2 2m4-4-2 4m5-4 2 2-2 2"/>',
    'AI agents': '<path d="M12 3.2 14.1 9l5.7 2.2-5.7 2.1-2.1 5.7-2.2-5.7-5.7-2.1L9.8 9z"/><path d="m19 3 .6 1.6 1.5.5-1.5.6L19 7.2l-.6-1.5-1.5-.6 1.5-.5z"/>',
    'Automotive': '<path d="m4 14 1.2-4.2A2.5 2.5 0 0 1 7.6 8h8.8a2.5 2.5 0 0 1 2.4 1.8L20 14v4h-2v-2H6v2H4z"/><path d="M5 13h14M7 11h.01M17 11h.01"/><circle cx="7.5" cy="14" r=".7"/><circle cx="16.5" cy="14" r=".7"/>',
    'Graphic design': '<path d="M12 3.5 20.5 12 12 20.5 3.5 12z"/><path d="M12 7v10m-5-5h10"/>',
    'Marketing': '<path d="M4 13V9a2 2 0 0 1 2-2h2l8-3v14l-8-3H6a2 2 0 0 1-2-2Z"/><path d="m8 15 1.3 4h3L11 15m7-7 2-2m-2 10 2 2"/>',
    'Digital Marketing': '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M7 15.5 10.5 12l2.5 2.5 4.5-5"/><path d="M14.8 9.5h2.7v2.7M7.5 8.5h3"/>',
    'Sales': '<path d="M4 7.5h16v12H4z"/><path d="M8 7.5V5h8v2.5M8 12h8m-8 3h5"/>',
    'Video Editing': '<circle cx="6.2" cy="6.2" r="2.4"/><circle cx="6.2" cy="17.8" r="2.4"/><path d="m8.4 7.5 12 11m-12-2 12-11"/>',
    'Human Resources': '<circle cx="9" cy="8" r="3"/><path d="M3.5 19v-1.2A4.8 4.8 0 0 1 8.3 13h1.4a4.8 4.8 0 0 1 4.8 4.8V19z"/><circle cx="17" cy="9" r="2.2"/><path d="M15.5 14h1.3a3.8 3.8 0 0 1 3.7 3.8V19h-3"/>',
    'Product & UX': '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 9h16M9 9v11m3-7h4m-4 3h2"/>',
    'Software engineering': '<path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-2 16"/>',
    'Data & analytics': '<path d="M4 19.5h16M5.5 17V11h3v6m3 0V6h3v11m3 0v-4h3v4"/><path d="m5.5 8 5-3 3.5 2 4.5-3"/>',
    'Practical skills': '<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2.3 4.7-4.7 2.3 2.3-4.7z"/><path d="M12 3.5v2m8.5 6.5h-2m-6.5 8.5v-2M3.5 12h2"/>',
    'Animation': '<rect x="3.5" y="5" width="6" height="6" rx="1.2"/><rect x="14.5" y="13" width="6" height="6" rx="1.2"/><path d="M10 8h2.2a2 2 0 0 1 2 2v3M12 5l2.5 3-2.5 3"/>',
    '3D Modeling': '<path d="m12 3 8.5 4.7v8.6L12 21l-8.5-4.7V7.7z"/><path d="m3.8 7.8 8.2 4.6 8.2-4.6M12 12.4V21"/>',
    'Robotics': '<rect x="5" y="8" width="14" height="11" rx="2"/><path d="M12 4v4m-3 5h.01M15 13h.01M9 16h6M3 11v5m18-5v5"/>',
    'Computer Engineering': '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 3v3m6-3v3M9 18v3m6-3v3M3 9h3m-3 6h3m12-6h3m-3 6h3M10 10h4v4h-4z"/>',
    'Game Development': '<path d="M7 8h10a4 4 0 0 1 3.8 5l-1 3.5a2 2 0 0 1-3.3.9L14 15h-4l-2.5 2.4a2 2 0 0 1-3.3-.9l-1-3.5A4 4 0 0 1 7 8Z"/><path d="M8 10v4m-2-2h4m7-1h.01m2 2h.01"/>',
    'Prompt Engineering': '<path d="M5 5h14v14H5z"/><path d="M8 9h8M8 12h5m-5 3h7M18 3v3m3-1.5h-6"/>'
  };
  function fieldIcon(field) {
    return `<svg class="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${fieldIconPaths[field] || fieldIconPaths['Practical skills']}</svg>`;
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
  const writeStore = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
  // Batches rapid keystrokes so a full 15k-term scan + sort runs once per pause, not per key.
  function debounce(fn, wait) {
    let timer = 0;
    return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), wait); };
  }
  let toastTimer, focusBeforeModal = null, activeTerm = null, activePathId = null;
  let selectedField = 'All', selectedTopic = 'All', savedOnly = false, visibleCount = 12, sortOrder = 'alpha';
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
  function phraseScore(value, query) {
    const text = normalizeSearch(value), q = normalizeSearch(query);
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
        return distanceLimit > 0 && Math.abs(candidate.length - word.length) <= distanceLimit
          && editDistance(word, candidate, distanceLimit) <= distanceLimit;
      })).length;
      if (matched === qWords.length) return 520;
      if (qWords.length > 1 && matched >= Math.ceil(qWords.length * 0.67)) return 360;
    }
    if (q.length >= 5 && words.some(word => editDistance(q, word, 2) <= 2)) return 430;
    return 0;
  }
  function aliasPhraseScore(value, query) {
    const text = normalizeSearch(value), q = normalizeSearch(query);
    if (!text || !q) return 0;
    if (q.includes(text)) return text === q ? 1200 : Math.max(660, 940 - (q.length - text.length) * 4);
    return phraseScore(value, query);
  }
  function termSearchScore(term, query) {
    const direct = [term.name, ...(term.synonyms || [])].reduce((score, value) => Math.max(score, aliasPhraseScore(value, query)), 0);
    if (direct) return direct;
    const topic = phraseScore(term.topic, query), field = fieldSearchScore(term.field, query);
    const tags = phraseScore(term.tags, query);
    const body = phraseScore([term.definition, term.example, term.dailyExample, term.fieldExample].join(' '), query);
    return Math.max(topic ? topic - 90 : 0, field ? field - 180 : 0, tags ? tags - 250 : 0, body ? Math.max(0, Math.min(430, body - 150)) : 0);
  }
  function fieldSearchScore(field, query) {
    return [field, ...(fieldAliases[field] || [])].reduce((score, value) => Math.max(score, aliasPhraseScore(value, query)), 0);
  }
  function termSuggestionScore(term, query) {
    const direct = [term.name, ...(term.synonyms || [])].reduce((score, value) => Math.max(score, aliasPhraseScore(value, query)), 0);
    if (direct) return direct;
    const topic = phraseScore(term.topic, query), tags = phraseScore(term.tags, query);
    const body = phraseScore([term.definition, term.example, term.dailyExample, term.fieldExample].join(' '), query);
    return Math.max(topic ? topic - 90 : 0, tags ? tags - 250 : 0, body ? Math.max(0, Math.min(430, body - 150)) : 0);
  }
  function searchSuggestions(query, limit = 6) {
    if (normalizeSearch(query).length < 2) return [];
    const candidates = [];
    fields.forEach(field => {
      const score = fieldSearchScore(field, query);
      if (score >= 400) candidates.push({ type: 'field', field, score, label: field, sub: 'FIELD · choose a category' });
    });
    terms.forEach((term, index) => {
      const score = termSuggestionScore(term, query);
      if (score >= 300) candidates.push({ type: 'term', term, index, score, label: term.name, sub: `TERM · ${term.field}${score < 700 ? ' · similar wording' : ''}` });
    });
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
    if (open) group.classList.remove('is-dismissed');
    group.classList.toggle('is-open', open);
    trigger.setAttribute('aria-expanded', String(open));
  }
  function closeMoreMenu() {
    const group = $('nav-more-group');
    if (group) group.classList.add('is-dismissed');
    setMoreMenuOpen(false);
  }
  function rankedTerms(query) {
    return terms.map((term, index) => ({ term, index, score: termSearchScore(term, query) }))
      .filter(item => item.score >= 300)
      .sort((a, b) => b.score - a.score || a.term.name.localeCompare(b.term.name));
  }
  function setView(name, options = {}) {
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
    $('nav-more-trigger').classList.toggle('active', ['map', 'paths', 'practice', 'saved'].includes(name));
    if (!options.keepScroll) window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    if (name === 'saved') renderSaved();
    if (name === 'paths') renderPaths();
    if (name === 'terms') { $('terms-page-count').textContent = terms.length.toLocaleString(); renderFilters(); renderLibrary(); }
    if (name === 'fields') { $('fields-page-count').textContent = String(fields.length).padStart(2, '0'); }
    if (name === 'prompts') { renderPromptStudio(); }
    if (name === 'map') renderMap(mapTerm);
    if (name === 'practice' && !quizAnswer) nextQuiz();
    if (location.hash !== `#${name}`) history.replaceState(null, '', `#${name}`);
  }

  // Theme control
  const storedTheme = localStorage.getItem('vocvia-concept-theme');
  function applyTheme(theme, persist = true) {
    document.documentElement.dataset.theme = theme;
    $('theme-toggle').setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    $('theme-toggle').title = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
    document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#091b19' : '#f2f4ee';
    if (persist) { try { localStorage.setItem('vocvia-concept-theme', theme); } catch {} }
  }
  applyTheme(storedTheme || document.documentElement.dataset.theme || 'light', false);
  $('theme-toggle').addEventListener('click', () => applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));

  // Multi-view navigation
  document.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', event => {
    event.preventDefault();
    setView(button.dataset.view);
  }));
  const navMoreGroup = $('nav-more-group'), navMoreTrigger = $('nav-more-trigger');
  navMoreTrigger.addEventListener('click', () => setMoreMenuOpen(true));
  navMoreGroup.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') { navMoreGroup.classList.remove('is-dismissed'); navMoreTrigger.setAttribute('aria-expanded', 'true'); }
  });
  navMoreGroup.addEventListener('pointerleave', () => {
    if (!navMoreGroup.classList.contains('is-open') && !navMoreGroup.matches(':focus-within')) { navMoreTrigger.setAttribute('aria-expanded', 'false'); navMoreGroup.classList.remove('is-dismissed'); }
  });
  navMoreGroup.addEventListener('focusin', () => { navMoreGroup.classList.remove('is-dismissed'); navMoreTrigger.setAttribute('aria-expanded', 'true'); });
  navMoreGroup.addEventListener('focusout', event => {
    if (!navMoreGroup.contains(event.relatedTarget) && !navMoreGroup.classList.contains('is-open')) navMoreTrigger.setAttribute('aria-expanded', 'false');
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
  const initialView = location.hash.replace('#', '');
  if (['home', 'terms', 'fields', 'prompts', 'map', 'paths', 'practice', 'saved'].includes(initialView)) setView(initialView, { keepScroll: true });

  // Landing desk and field cards
  const fieldDescriptions = fieldMeta;
  function initHomeFieldCarousel() {
    const track = $('home-fields');
    if (!track) return;
    const previous = $('home-fields-prev');
    const next = $('home-fields-next');
    const position = $('home-fields-position');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let wheelLocked = false;
    let wheelTimer;
    let updateFrame = 0;
    const stepSize = () => {
      const card = track.querySelector('.field-card');
      if (!card) return track.clientWidth;
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return card.getBoundingClientRect().width + gap;
    };
    const updateControls = () => {
      const step = stepSize();
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      const current = step ? Math.min(fields.length, Math.max(1, Math.round(track.scrollLeft / step) + 1)) : 1;
      position.textContent = `${String(current).padStart(2, '0')} / ${String(fields.length).padStart(2, '0')}`;
      previous.disabled = track.scrollLeft <= 1;
      next.disabled = fields.length < 2 || (track.clientWidth > 0 && track.scrollLeft >= maxScroll - 1);
    };
    const scheduleUpdate = () => {
      if (updateFrame) return;
      updateFrame = requestAnimationFrame(() => { updateFrame = 0; updateControls(); });
    };
    const move = direction => track.scrollBy({ left: direction * stepSize(), behavior: motionQuery.matches ? 'auto' : 'smooth' });

    previous.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    track.addEventListener('scroll', scheduleUpdate, { passive: true });
    track.addEventListener('wheel', event => {
      if (event.ctrlKey || (!event.deltaX && !event.deltaY)) return;
      const delta = Math.abs(event.deltaX) >= Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      event.preventDefault();
      if (wheelLocked) return;
      wheelLocked = true;
      move(Math.sign(delta));
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(() => { wheelLocked = false; }, 440);
    }, { passive: false });
    track.addEventListener('keydown', event => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        move(event.key === 'ArrowRight' ? 1 : -1);
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        track.scrollTo({ left: event.key === 'Home' ? 0 : track.scrollWidth, behavior: motionQuery.matches ? 'auto' : 'smooth' });
      }
    });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    updateControls();
  }
  function renderHomeFields() {
    const fieldCards = fields.map((field, index) => {
      const meta = fieldMeta[field] || { mark: '✳', color: '#589d83', tint: '#e1f1e7', desc: 'A field of useful ideas worth exploring.' };
      const count = terms.filter(t => t.field === field).length;
      const topicCount = new Set(terms.filter(t => t.field === field && t.topic).map(t => t.topic)).size;
      const cardMetric = field === 'Practical skills' ? `${topicCount} practical areas` : `${count.toLocaleString()} entries`;
      return `<button class="field-card" type="button" data-home-field="${esc(field)}" style="--field-accent:${meta.color};--field-bg:${meta.tint};--card-delay:${index * 42}ms">
        <span class="field-card-top"><span class="field-symbol">${fieldIcon(field)}</span><span class="field-number">FIELD / ${String(index + 1).padStart(2, '0')}</span></span>
        <h3>${esc(field)}</h3><p>${esc(meta.desc)}</p>
        <span class="field-card-bottom"><span class="field-count">${cardMetric}</span><span class="field-open-label">OPEN FIELD</span></span>
      </button>`;
    });
    $('fields-grid').innerHTML = fieldCards.join('');
    const fieldGrids = [$('fields-grid')];
    fieldGrids.forEach(grid => grid.classList.remove('is-visible'));
    if ('IntersectionObserver' in window) {
      const fieldReveal = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          fieldReveal.unobserve(entry.target);
        });
      }, { threshold: .08, rootMargin: '0px 0px -8% 0px' });
      fieldGrids.forEach(grid => fieldReveal.observe(grid));
    } else {
      fieldGrids.forEach(grid => grid.classList.add('is-visible'));
    }
    document.querySelectorAll('[data-home-field]').forEach(card => card.addEventListener('click', () => {
      selectedField = card.dataset.homeField; selectedTopic = 'All'; savedOnly = false; visibleCount = 12; $('explore-query').value = '';
      setView('terms'); renderFilters(); renderLibrary();
    }));
      $('terms-page-count').textContent = terms.length.toLocaleString();
      $('fields-page-count').textContent = String(fields.length).padStart(2, '0');
    const dayNumber = Math.floor(Date.now() / 86400000);
    const daily = baseTerms[(dayNumber % Math.max(1, baseTerms.length))] || terms[0];
    if (daily) {
      mapTerm ||= daily;
      const dayName = $('home-day-name');
      if (dayName) {
        dayName.textContent = daily.name;
        $('home-day-field').textContent = `${daily.field} · FIELD NOTE`;
        $('home-day-definition').textContent = daily.definition;
        $('home-day-open').onclick = () => openTerm(daily);
        $('home-day-save').onclick = () => toggleSaved(daily);
        syncDailySave(daily);
        $('home-day-save').dataset.termKey = `${daily.field}::${daily.name}`;
      }
    }
  }
  function syncDailySave(term) {
    const isSaved = saved.has(term.name);
    $('home-day-save').innerHTML = isSaved ? 'Saved <span>✓</span>' : 'Save note <span>＋</span>';
  }
  $('home-search-form').addEventListener('submit', event => {
    event.preventDefault();
    closeAllSearchSuggestions();
    $('explore-query').value = $('home-search').value.trim();
    selectedField = 'All'; selectedTopic = 'All'; savedOnly = false; visibleCount = 12; setView('terms'); renderFilters(); renderLibrary();
    $('explore-query').focus();
  });
  function renderSearchSuggestions(inputId, panelId) {
    const input = $(inputId), panel = $(panelId), query = input.value.trim();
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
      : `<button type="button" class="search-suggestion" role="option" aria-selected="false" data-suggestion-term="${item.index}"><span class="suggestion-mark" aria-hidden="true">↗</span><span class="suggestion-copy"><b>${esc(item.label)}</b><small>${esc(item.sub)}</small></span><span class="suggestion-kind">TERM</span></button>`).join('');
    panel.querySelectorAll('[data-suggestion-field]').forEach(button => button.addEventListener('click', () => {
      selectedField = button.dataset.suggestionField; selectedTopic = 'All'; savedOnly = false; visibleCount = 12;
      $('explore-query').value = ''; closeAllSearchSuggestions();
      $('saved-filter').setAttribute('aria-pressed', 'false'); setView('terms'); renderFilters(); renderLibrary();
    }));
    panel.querySelectorAll('[data-suggestion-term]').forEach(button => button.addEventListener('click', () => {
      const term = terms[Number(button.dataset.suggestionTerm)];
      closeAllSearchSuggestions();
      if (inputId === 'map-query') { input.value = ''; renderMap(term); return; }
      if (inputId === 'home-search') setView('terms');
      openTerm(term);
    }));
  }
  function bindSuggestionKeyboard(inputId, panelId) {
    const input = $(inputId), panel = $(panelId);
    input.addEventListener('keydown', event => {
      const options = [...panel.querySelectorAll('.search-suggestion')];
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
  document.querySelectorAll('[data-query]').forEach(button => button.addEventListener('click', () => {
    $('home-search').value = button.dataset.query;
    $('explore-query').value = button.dataset.query;
    selectedField = 'All'; selectedTopic = 'All'; savedOnly = false; visibleCount = 12; setView('terms'); renderFilters(); renderLibrary();
  }));

  // Explorer
  function renderFilters() {
    const filters = ['All', ...fields];
    $('field-filters').innerHTML = filters.map(field => `<button type="button" class="filter-chip ${selectedField === field && !savedOnly ? 'active' : ''}" data-filter="${esc(field)}" aria-pressed="${selectedField === field && !savedOnly}">${esc(field)}</button>`).join('');
    $('field-filters').querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
      selectedField = button.dataset.filter; selectedTopic = 'All'; savedOnly = false; $('saved-filter').setAttribute('aria-pressed', 'false'); visibleCount = 12; renderFilters(); renderLibrary();
    }));
    const topics = [...new Set(terms.filter(term => term.field === selectedField && term.topic).map(term => term.topic))].sort((a, b) => a.localeCompare(b));
    if (!topics.includes(selectedTopic)) selectedTopic = 'All';
    $('topic-filter-row').hidden = selectedField !== 'Practical skills' || !topics.length;
    $('topic-filter-label').textContent = selectedField === 'Practical skills' ? 'SKILL AREA' : 'TOPIC';
    $('topic-filter').innerHTML = `<option value="All">All ${topics.length} areas</option>` + topics.map(topic => `<option value="${esc(topic)}">${esc(topic)}</option>`).join('');
    $('topic-filter').value = selectedTopic;
    $('term-scope-note').hidden = selectedField === 'All';
    if (selectedField !== 'All') $('term-scope-label').textContent = `TERMS IN FIELD · ${selectedField}`;
  }
  function cardMarkup(term) {
    const index = terms.indexOf(term);
    const meta = fieldMeta[term.field] || {};
    const scope = term.family || term.field;
    const kindLabel = term.kind === 'skill area' ? 'PRACTICAL SKILL AREA' : term.kind === 'practical term' ? 'PRACTICAL TERM' : term.kind === 'topic root' ? 'TOPIC' : term.kind ? 'SUBTOPIC' : 'TERM';
    return `<button class="term-card" type="button" data-term-index="${index}" style="--card-accent:${meta.color || '#177e70'};--card-delay:${Math.min(index % 12, 9) * 45}ms">
      <span class="term-card-top"><span class="term-field">${esc(scope)}</span><span class="term-open-mark">TERM</span></span>
      <h3>${esc(term.name)}</h3><p>${esc(term.definition)}</p>
      <span class="term-card-bottom"><span>${kindLabel}</span><span>${saved.has(term.name) ? 'SAVED ⌑' : 'OPEN NOTE'}</span></span>
    </button>`;
  }
  function bindTermCards(container) {
    container.querySelectorAll('[data-term-index]').forEach(button => button.addEventListener('click', () => openTerm(terms[Number(button.dataset.termIndex)])));
  }
  function renderLibrary() {
    if (!$('term-grid')) return;
    const query = $('explore-query').value.trim().toLowerCase();
    const hasIntent = Boolean(query || selectedField !== 'All' || savedOnly);
    let ranked = hasIntent ? (query ? rankedTerms(query) : terms.map((term, index) => ({ term, index, score: 0 }))) : [];
    ranked = ranked.filter(({ term }) => (selectedField === 'All' || term.field === selectedField)
      && (selectedTopic === 'All' || term.topic === selectedTopic)
      && (!savedOnly || saved.has(term.name)));
    if (sortOrder === 'field') ranked.sort((a, b) => a.term.field.localeCompare(b.term.field) || b.score - a.score || a.term.name.localeCompare(b.term.name));
    else if (sortOrder === 'new') ranked.sort((a, b) => Number(Boolean(b.term.kind)) - Number(Boolean(a.term.kind)) || b.score - a.score || a.term.name.localeCompare(b.term.name));
    else ranked.sort((a, b) => b.score - a.score || a.term.name.localeCompare(b.term.name));
    const found = ranked.map(item => item.term);
    const page = found.slice(0, visibleCount);
    $('library-status').textContent = !hasIntent ? 'Search for a term, or browse Fields to choose an area.' : `Showing ${page.length.toLocaleString()} of ${found.length.toLocaleString()} matches${selectedField !== 'All' ? ` in ${selectedField}` : ''}${selectedTopic !== 'All' ? ` · ${selectedTopic}` : ''}${savedOnly ? ' in your saved notes' : ''}${query ? ` for “${query}”` : ''}`;
    $('term-grid').innerHTML = page.length ? page.map(cardMarkup).join('') : !hasIntent
      ? '<div class="empty-state empty-start"><b>Search for a term, or browse Fields.</b><span>Try “typography”, “50mm lens”, “SEO”, or “full stack development”.</span></div>'
      : `<div class="empty-state"><b>${savedOnly ? 'No saved notes here yet.' : 'No close matches found.'}</b>${savedOnly ? 'Open any field note and save it to start your collection.' : 'Try a broader phrase, another field, or reset the filters.'}</div>`;
    bindTermCards($('term-grid'));
    $('load-more').hidden = found.length <= visibleCount;
    $('load-more').innerHTML = `Show more matches <span>↓</span>`;
  }
  $('explore-query').addEventListener('input', debounce(() => { visibleCount = 12; renderSearchSuggestions('explore-query', 'explore-suggestions'); renderLibrary(); }, 180));
  $('explore-query').addEventListener('focus', () => renderSearchSuggestions('explore-query', 'explore-suggestions'));
  bindSuggestionKeyboard('explore-query', 'explore-suggestions');
  $('topic-filter').addEventListener('change', () => { selectedTopic = $('topic-filter').value; visibleCount = 12; renderLibrary(); });
  $('sort-order').addEventListener('change', () => { sortOrder = $('sort-order').value; renderLibrary(); });
  $('saved-filter').addEventListener('click', () => {
    savedOnly = !savedOnly; $('saved-filter').setAttribute('aria-pressed', String(savedOnly));
    if (savedOnly) { selectedField = 'All'; selectedTopic = 'All'; } renderFilters(); renderLibrary();
  });
  $('load-more').addEventListener('click', () => { visibleCount += 12; renderLibrary(); });
  $('clear-filters').addEventListener('click', () => {
    selectedField = 'All'; selectedTopic = 'All'; savedOnly = false; visibleCount = 12; $('explore-query').value = ''; $('explore-suggestions').hidden = true;
    $('saved-filter').setAttribute('aria-pressed', 'false'); renderFilters(); renderLibrary();
  });
  $('clear-field-scope').addEventListener('click', () => {
    selectedField = 'All'; selectedTopic = 'All'; visibleCount = 12; renderFilters(); renderLibrary();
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
    container.querySelectorAll('[data-copy-prompt]').forEach(button => button.addEventListener('click', () => copyText(prompts[Number(button.dataset.copyPrompt)])));
  }
  function promptCards(prompts) {
    return prompts.map((prompt, index) => `<article class="prompt-idea"><span class="prompt-idea-number">PROMPT ${String(index + 1).padStart(2, '0')}</span><p>${esc(prompt)}</p><button type="button" class="copy-prompt" data-copy-prompt="${index}">Copy prompt <span>↗</span></button></article>`).join('');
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
    const matches = searchSuggestions(input.value.trim(), 7);
    panel.hidden = !matches.length;
    input.setAttribute('aria-expanded', String(matches.length > 0));
    panel.innerHTML = matches.map(item => item.type === 'field'
      ? `<button type="button" class="search-suggestion" role="option" aria-selected="false" data-prompt-field="${esc(item.field)}"><span class="suggestion-mark" aria-hidden="true">✦</span><span class="suggestion-copy"><b>${esc(item.label)}</b><small>${esc(item.sub)}</small></span><span class="suggestion-kind">FIELD</span></button>`
      : `<button type="button" class="search-suggestion" role="option" aria-selected="false" data-prompt-term="${item.index}"><span class="suggestion-mark" aria-hidden="true">↗</span><span class="suggestion-copy"><b>${esc(item.label)}</b><small>${esc(item.sub)}</small></span><span class="suggestion-kind">TERM</span></button>`).join('');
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
    const best = query ? rankedTerms(query).find(item => field === 'All' || item.term.field === field)?.term : null;
    let title, copy, prompts;
    if (fieldSuggestion) {
      title = `Prompts for ${fieldSuggestion.field}`; copy = `Use these as a starting point, then add your audience, goal, and details.`;
      prompts = fieldPrompts(fieldSuggestion.field);
    } else if (best) {
      title = `Try “${best.name}” in a prompt`; copy = `Three ways to put this term to work in ${best.field}.`;
      prompts = promptsForTerm(best);
    } else if (!query && field !== 'All') {
      title = `Prompts for ${field}`; copy = `Use these as a starting point, then add your audience, goal, and details.`;
      prompts = fieldPrompts(field);
    } else if (!query) {
      title = 'Choose a field or term to begin.'; copy = 'Three practical starting points, ready to copy.';
      prompts = [];
    } else {
      const subject = query;
      title = `Start with “${subject}”`; copy = field === 'All' ? 'Add a little context to make these prompts more specific.' : `Ideas for “${subject}” in ${field}.`;
      prompts = [
        `Explain ${subject} in plain language and give me a practical example from [my field or project].`,
        `Create a beginner-friendly project using ${subject}. Give me a clear goal, steps, and a quality checklist.`,
        `Suggest three useful ways to apply ${subject} to [my goal], with one short prompt for each.`
      ];
    }
    $('prompt-studio-title').textContent = title;
    $('prompt-studio-copy').textContent = copy;
    activePromptIdeas = prompts;
    $('prompt-ideas').innerHTML = prompts.length ? promptCards(prompts)
      : '<div class="empty-state empty-start"><b>Start with a term or field.</b><span>Try “color contrast”, “SEO”, or select one of the fields above.</span></div>';
    bindPromptCopies($('prompt-ideas'), activePromptIdeas);
  }
  function initPromptFields() {
    $('prompt-field').innerHTML = `<option value="All">All fields</option>` + fields.map(field => `<option value="${esc(field)}">${esc(field)}</option>`).join('');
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
    $('modal-save-label').textContent = isSaved ? 'Saved to your pocket guide' : 'Save this note';
    $('modal-save').classList.toggle('active', isSaved);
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
      ? children.map(item => `<button type="button" class="child-term" data-term-index="${terms.indexOf(item)}"><span>${esc(item.name)}</span><b>↗</b></button>`).join('')
      : '<span class="related-empty">The next useful connection is in the related ideas below.</span>';
    bindModalTermButtons($('term-hierarchy')); bindModalTermButtons($('term-children'));
  }
  function openTerm(term) {
    if (!term) return;
    const alreadyOpen = !$('term-modal').hidden;
    activeTerm = term;
    if (!alreadyOpen) focusBeforeModal = document.activeElement;
    $('modal-title').textContent = term.name;
    $('modal-field').textContent = term.field.toUpperCase();
    $('modal-kind').textContent = term.kind || 'Foundation term';
    $('modal-index').textContent = `${term.field.toUpperCase()} / ${String(terms.indexOf(term) + 1).padStart(4, '0')}`;
    renderTermHierarchy(term);
    const aliases = [...new Set(Array.isArray(term.synonyms) ? term.synonyms : [])].filter(alias => alias && alias.toLowerCase() !== term.name.toLowerCase());
    $('term-synonyms').innerHTML = aliases.length
      ? aliases.map(alias => `<button type="button" class="related-term synonym-term" data-alias="${esc(alias)}">${esc(alias)} <span>↗</span></button>`).join('')
      : '<span class="related-empty">No direct synonym recorded; try the related ideas beside it.</span>';
    $('term-synonyms').querySelectorAll('[data-alias]').forEach(button => button.addEventListener('click', () => {
      const alias = button.dataset.alias;
      closeModal(); selectedField = 'All'; selectedTopic = 'All'; savedOnly = false; visibleCount = 12;
      $('explore-query').value = alias; $('saved-filter').setAttribute('aria-pressed', 'false'); setView('terms'); renderFilters(); renderLibrary(); $('explore-query').focus();
    }));
    const treeNames = new Set([term.parent, ...(term.children || [])].filter(Boolean).map(name => name.toLowerCase()));
    const linkedNames = [...(Array.isArray(term.related) ? term.related : [])];
    if (term.topic) linkedNames.push(...terms.filter(item => item !== term && item.topic === term.topic).map(item => item.name));
    const related = [...new Map(linkedNames.map(name => findTerm(name, term.field)).filter(item => item && item !== term && !treeNames.has(item.name.toLowerCase())).map(item => [item.name, item])).values()].slice(0, 6);
    $('related-list').innerHTML = related.length
      ? related.map(item => `<button type="button" class="related-term" data-term-index="${terms.indexOf(item)}">${esc(item.name)} <span>↗</span></button>`).join('')
      : '<span class="related-empty">Search another phrase or use the concept map to wander further.</span>';
    bindModalTermButtons($('related-list'));
    renderDepth(); syncModalActions();
    if (!alreadyOpen) { $('term-modal').hidden = false; document.body.style.overflow = 'hidden'; $('modal-close').focus(); }
  }
  function closeModal() { $('term-modal').hidden = true; document.body.style.overflow = ''; activeTerm = null; activePathId = null; if (focusBeforeModal?.focus) focusBeforeModal.focus(); }
  function toggleSaved(term) {
    if (saved.has(term.name)) { saved.delete(term.name); notify('Removed from your saved notes'); }
    else { saved.add(term.name); notify('Tucked into your pocket guide'); }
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
  $('modal-close').addEventListener('click', closeModal);
  $('term-modal').addEventListener('click', event => { if (event.target === $('term-modal')) closeModal(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Tab' && !$('term-modal').hidden) {
      const focusable = [...$('term-modal').querySelectorAll('button:not([disabled]), [href], input, select, [tabindex]:not([tabindex="-1"])')].filter(el => el.offsetParent !== null);
      if (focusable.length) {
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    }
    if (event.key === 'Escape' && !$('term-modal').hidden) closeModal();
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault(); setView('terms'); $('explore-query').focus();
    }
  });
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); notify('Copied — ready for your next thought'); }
    catch {
      const area = document.createElement('textarea'); area.value = text; area.style.position = 'fixed'; area.style.opacity = '0'; document.body.appendChild(area); area.select();
      try { document.execCommand('copy'); notify('Copied — ready for your next thought'); } catch { notify('Select the text to copy it'); }
      area.remove();
    }
  }
  function updateCounts() {
    $('saved-nav-count').textContent = saved.size > 99 ? '99+' : String(saved.size);
    $('mastery-count').textContent = mastered.size.toLocaleString();
    $('home-progress-count').textContent = mastered.size.toLocaleString();
    $('saved-total').textContent = saved.size.toLocaleString();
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
      return `<article class="path-card" style="--path-accent:${path.color}">
        <div class="path-card-head"><span class="path-field"><i></i>${esc(path.field)}</span><span class="path-step-count">${String(steps.length).padStart(2, '0')} FIELD NOTES</span></div>
        <h2>${esc(path.title)}</h2><p>${esc(path.desc)}</p>
        <div class="path-steps">${steps.map((term, index) => `<button type="button" class="path-step ${index < done ? 'complete' : ''}" data-path-id="${esc(path.id)}" data-path-index="${index}" data-term-index="${terms.indexOf(term)}"><span class="step-number">${index < done ? '✓' : String(index + 1).padStart(2, '0')}</span><span>${esc(term.name)}</span></button>`).join('')}</div>
        <div class="path-card-footer"><div class="path-progress-track"><i style="width:${steps.length ? Math.round(done / steps.length * 100) : 0}%"></i></div><button type="button" data-start-path="${esc(path.id)}">${done === steps.length ? 'Revisit trail' : done ? 'Continue trail' : 'Start the trail'} ↗</button></div>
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
    const candidates = [...hierarchy, ...related, ...sameTopic, ...nearby].filter((item, i, list) => item && item.name !== term.name && list.findIndex(other => other?.name === item.name) === i).slice(0, 7);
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
    $('quiz-feedback').innerHTML = `${correct ? 'Exactly right.' : `Close — the answer is ${esc(quizAnswer.name)}.`} <button type="button" id="quiz-review">Open the field note ↗</button>`;
    $('quiz-review').addEventListener('click', () => openTerm(quizAnswer));
    $('quiz-next').disabled = false;
  }
  $('quiz-next').addEventListener('click', nextQuiz);
  $('quiz-field').addEventListener('change', () => { quizScore = 0; quizRound = 0; nextQuiz(); });

  // Saved notes and portable export.
  function renderSaved() {
    const list = terms.filter(term => saved.has(term.name));
    $('saved-status').textContent = list.length ? `${list.length.toLocaleString()} note${list.length === 1 ? '' : 's'} tucked away` : 'Your collection is ready when you are.';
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

  function initCardSpotlight() {
    // a soft light follows the cursor across the start-here cards and the newsletter box (desktop only)
    if (!window.matchMedia || !matchMedia('(pointer:fine)').matches) return;
    document.querySelectorAll('#view-home .way-card, #view-home .continue-card, #view-home .practice-peek, #home-connect .newsletter-panel').forEach(function (card) {
      card.addEventListener('mousemove', function (event) {
        var box = card.getBoundingClientRect();
        card.style.setProperty('--mx', (event.clientX - box.left) + 'px');
        card.style.setProperty('--my', (event.clientY - box.top) + 'px');
      });
      card.addEventListener('mouseleave', function () {
        card.style.setProperty('--mx', '-500px');
        card.style.setProperty('--my', '-500px');
      });
    });
  }

  function initNewsletter() {
    const form = $('newsletter-form');
    if (!form) return;
    const status = $('newsletter-status');
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!form.elements.email.checkValidity()) {
        status.textContent = 'Enter a valid email address. This preview will not save or send it.';
        form.elements.email.focus();
        return;
      }
      if (!form.elements.updates.checked) {
        status.textContent = 'Choose site updates to continue; product news remains optional.';
        form.elements.updates.focus();
        return;
      }
      if (form.elements.website.value.trim()) {
        status.textContent = 'This preview does not submit forms. No email address was saved or sent.';
        return;
      }
      status.textContent = 'Your email and choices look valid. This preview does not store or send them.';
    });
  }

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
        input.placeholder = 'Warming up the library…';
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
    renderHomeFields();
    initPromptFields();
    initQuizFields();
    updateCounts();
    renderFilters();
    renderLibrary();
    renderPromptStudio();
    renderPaths();
    renderSaved();
    if (document.body.dataset.currentView === 'map') renderMap(mapTerm);
    if (document.body.dataset.currentView === 'practice' && !quizAnswer) nextQuiz();
  }

  // Keyboard shortcut and initial render.
  renderHomeFields(); initPromptFields(); initQuizFields(); updateCounts(); renderFilters(); renderLibrary(); renderPromptStudio(); renderPaths(); renderMap(mapTerm); renderSaved(); initNewsletter(); initCardSpotlight();
  // Stream the term library after first paint — it must never block the render.
  if ('requestIdleCallback' in window) requestIdleCallback(() => { streamTermData(); }, { timeout: 3000 });
  else setTimeout(() => { streamTermData(); }, 60);
  document.querySelectorAll('button[data-view="terms"]').forEach(button => button.addEventListener('keydown', event => { if (event.key === 'Enter') setView('terms'); }));
})();
