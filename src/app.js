// Thin DOM glue. All logic lives in the pure modules; this wires them to the page.
import { queryHooks, facetCounts, findById } from './search.js';
import { allInstalls, INSTALL_METHODS } from './install.js';

const FACETS = [
  { key: 'event', el: 'facet-event' },
  { key: 'language', el: 'facet-language' },
  { key: 'category', el: 'facet-category' },
];

const state = {
  hooks: [],
  query: '',
  events: new Set(),
  languages: new Set(),
  categories: new Set(),
  installMethod: 'raw',
};

const $ = (sel, root = document) => root.querySelector(sel);

async function boot() {
  const results = $('#results');
  let data;
  try {
    const res = await fetch('data/hooks.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    data = await res.json();
  } catch (err) {
    results.replaceChildren(
      errorState(
        'Could not load the hook library.',
        'Open this page over HTTP (a local server or GitHub Pages), not directly from the filesystem.',
      ),
    );
    return;
  }

  state.hooks = Array.isArray(data.hooks) ? data.hooks : [];
  $('#hook-count').textContent = String(state.hooks.length);
  document.querySelector('.tagline').textContent =
    `A searchable library of ${state.hooks.length} ready-to-install git hooks.`;

  buildFacets();
  wireControls();
  readHash();
  render();
}

function buildFacets() {
  for (const { key, el } of FACETS) {
    const counts = facetCounts(state.hooks, key);
    const container = $(`#${el} .facet-options`);
    const values = Object.keys(counts).sort();
    const frag = document.createDocumentFragment();
    for (const value of values) {
      const id = `f-${key}-${value}`;
      const label = document.createElement('label');
      label.className = 'facet-option';
      label.htmlFor = id;

      const input = document.createElement('input');
      input.type = 'checkbox';
      input.id = id;
      input.value = value;
      input.dataset.facet = key;

      const text = document.createElement('span');
      text.className = 'facet-text';
      text.textContent = value;

      const badge = document.createElement('span');
      badge.className = 'facet-count';
      badge.textContent = String(counts[value]);

      label.append(input, text, badge);
      frag.append(label);
    }
    container.append(frag);
  }
}

function selectedSet(key) {
  if (key === 'event') return state.events;
  if (key === 'language') return state.languages;
  return state.categories;
}

function wireControls() {
  const search = $('#search');
  search.addEventListener('input', () => {
    state.query = search.value;
    render();
    writeHash();
  });

  document.querySelectorAll('input[data-facet]').forEach((input) => {
    input.addEventListener('change', () => {
      const set = selectedSet(input.dataset.facet);
      if (input.checked) set.add(input.value);
      else set.delete(input.value);
      render();
      writeHash();
    });
  });

  document.querySelectorAll('.chip[data-example]').forEach((chip) => {
    chip.addEventListener('click', () => {
      search.value = chip.dataset.example;
      state.query = chip.dataset.example;
      render();
      writeHash();
      search.focus();
    });
  });

  $('#clear-filters').addEventListener('click', () => {
    state.query = '';
    state.events.clear();
    state.languages.clear();
    state.categories.clear();
    search.value = '';
    document
      .querySelectorAll('input[data-facet]')
      .forEach((i) => (i.checked = false));
    render();
    writeHash();
    search.focus();
  });

  window.addEventListener('hashchange', () => {
    // Only respond to filter-state hashes, not anchor jumps we set ourselves.
    if (location.hash.startsWith('#q=') || location.hash === '') {
      readHash();
      render();
    }
  });
}

function render() {
  const results = $('#results');
  const summary = $('#result-summary');

  const matches = queryHooks(state.hooks, {
    query: state.query,
    events: [...state.events],
    languages: [...state.languages],
    categories: [...state.categories],
  });

  summary.textContent = `${matches.length} of ${state.hooks.length} hooks`;

  if (matches.length === 0) {
    results.replaceChildren(
      errorState(
        'No hooks match your search.',
        'Try a broader term, or clear the filters.',
      ),
    );
    return;
  }

  const frag = document.createDocumentFragment();
  for (const hook of matches) frag.append(renderCard(hook));
  results.replaceChildren(frag);

  // If the URL targets a specific hook anchor, bring it into view.
  const target = location.hash.replace(/^#/, '');
  if (target && !target.startsWith('q=')) {
    const card = document.getElementById(target);
    if (card) card.scrollIntoView({ block: 'start' });
  }
}

function renderCard(hook) {
  const tpl = $('#hook-card-template').content.cloneNode(true);
  const card = tpl.querySelector('.card');
  card.id = hook.id;

  $('.card-title', card).textContent = hook.name;
  $('.card-oneliner', card).textContent = hook.oneliner;
  $('.card-notes', card).textContent = hook.notes;

  const anchor = $('.anchor', card);
  anchor.href = `#${hook.id}`;
  anchor.addEventListener('click', (e) => {
    e.preventDefault();
    location.hash = hook.id;
    copyText(`${location.origin}${location.pathname}#${hook.id}`, 'Link copied');
  });

  const badges = $('.card-badges', card);
  badges.append(
    badge(hook.event, 'badge-event'),
    badge(hook.language, 'badge-lang'),
    badge(hook.category, 'badge-cat'),
  );

  // Script (textContent — never innerHTML with data).
  $('.script-code', card).textContent = hook.script;
  $('.btn-copy[data-copy="script"]', card).addEventListener('click', () =>
    copyText(hook.script, 'Script copied'),
  );

  // Install methods.
  const installs = allInstalls(hook);
  const tabs = $('.install-tabs', card);
  const label = $('.install-method-label', card);
  const code = $('.install-code', card);

  const setMethod = (method) => {
    state.installMethod = method;
    const m = INSTALL_METHODS.find((x) => x.id === method) || INSTALL_METHODS[0];
    label.textContent = `Install: ${m.label}`;
    code.textContent = installs[method];
    tabs.querySelectorAll('button').forEach((b) => {
      const active = b.dataset.method === method;
      b.setAttribute('aria-selected', active ? 'true' : 'false');
      b.classList.toggle('active', active);
    });
  };

  for (const m of INSTALL_METHODS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'install-tab';
    b.dataset.method = m.id;
    b.setAttribute('role', 'tab');
    b.textContent = m.label;
    b.addEventListener('click', () => setMethod(m.id));
    tabs.append(b);
  }

  $('.btn-copy[data-copy="install"]', card).addEventListener('click', () =>
    copyText(installs[state.installMethod], 'Install snippet copied'),
  );

  setMethod(
    INSTALL_METHODS.some((m) => m.id === state.installMethod)
      ? state.installMethod
      : 'raw',
  );

  return card;
}

function badge(text, cls) {
  const span = document.createElement('span');
  span.className = `badge ${cls}`;
  span.textContent = text;
  return span;
}

function errorState(title, detail) {
  const div = document.createElement('div');
  div.className = 'empty-state';
  const h = document.createElement('p');
  h.className = 'empty-title';
  h.textContent = title;
  const p = document.createElement('p');
  p.className = 'empty-detail';
  p.textContent = detail;
  div.append(h, p);
  return div;
}

// --- clipboard + toast -----------------------------------------------------

async function copyText(text, message) {
  let ok = false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      ok = true;
    }
  } catch {
    ok = false;
  }
  if (!ok) ok = legacyCopy(text);
  showToast(ok ? message : 'Copy failed — select the text manually.');
}

function legacyCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.append(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  ta.remove();
  return ok;
}

let toastTimer = null;
function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.hidden = false;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    toastTimer = setTimeout(() => (toast.hidden = true), 200);
  }, 1600);
}

// --- URL state -------------------------------------------------------------

function writeHash() {
  const params = new URLSearchParams();
  if (state.query) params.set('q', state.query);
  if (state.events.size) params.set('event', [...state.events].join(','));
  if (state.languages.size) params.set('lang', [...state.languages].join(','));
  if (state.categories.size) params.set('cat', [...state.categories].join(','));
  const str = params.toString();
  const newHash = str ? `#q=${str}` : '';
  if (newHash !== location.hash) {
    history.replaceState(null, '', newHash || location.pathname);
  }
}

function readHash() {
  const raw = location.hash.replace(/^#/, '');
  if (!raw.startsWith('q=')) return; // could be a bare hook anchor
  const params = new URLSearchParams(raw.slice(2));
  state.query = params.get('q') || '';
  state.events = new Set(splitParam(params.get('event')));
  state.languages = new Set(splitParam(params.get('lang')));
  state.categories = new Set(splitParam(params.get('cat')));

  $('#search').value = state.query;
  syncFacetCheckboxes();
}

function splitParam(v) {
  return v ? v.split(',').filter(Boolean) : [];
}

function syncFacetCheckboxes() {
  document.querySelectorAll('input[data-facet]').forEach((i) => {
    i.checked = selectedSet(i.dataset.facet).has(i.value);
  });
}

boot();
