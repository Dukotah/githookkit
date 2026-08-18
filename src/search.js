// Pure search + filter logic for the hook library. No DOM, no I/O.

/** Normalise text for case-insensitive matching. */
function norm(s) {
  return String(s == null ? '' : s).toLowerCase();
}

/**
 * Score a single hook against a query. Higher is better; 0 means no match.
 * Weighting: id/name hits count most, then oneliner, then notes/script.
 * A multi-word query requires EVERY word to match somewhere (AND semantics).
 */
export function scoreHook(hook, query) {
  const q = norm(query).trim();
  if (!q) return 1; // empty query matches everything with a flat score

  const words = q.split(/\s+/).filter(Boolean);
  const fields = {
    id: norm(hook.id),
    name: norm(hook.name),
    oneliner: norm(hook.oneliner),
    event: norm(hook.event),
    language: norm(hook.language),
    category: norm(hook.category),
    notes: norm(hook.notes),
    script: norm(hook.script),
  };

  let total = 0;
  for (const word of words) {
    let wordScore = 0;
    if (fields.name.includes(word)) wordScore += 10;
    if (fields.id.includes(word)) wordScore += 8;
    if (fields.event.includes(word)) wordScore += 7;
    if (fields.category.includes(word)) wordScore += 6;
    if (fields.language.includes(word)) wordScore += 6;
    if (fields.oneliner.includes(word)) wordScore += 5;
    if (fields.notes.includes(word)) wordScore += 2;
    if (fields.script.includes(word)) wordScore += 1;
    // Exact word boundary bonus in name. Guard against pathologically long
    // words: a huge query would otherwise blow the regex-size limit and throw.
    if (word.length <= 100 && wordBoundaryMatch(word, fields.name)) {
      wordScore += 4;
    }
    if (wordScore === 0) return 0; // AND: this word matched nothing -> discard
    total += wordScore;
  }
  return total;
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Word-boundary containment, defensively. Never throws: even a malformed or
 * oversized word falls back to false rather than crashing the caller.
 */
function wordBoundaryMatch(word, haystack) {
  try {
    return new RegExp(`\\b${escapeRegExp(word)}\\b`).test(haystack);
  } catch {
    return false;
  }
}

/**
 * Filter + search hooks.
 * @param {Array} hooks
 * @param {Object} opts
 * @param {string} [opts.query]
 * @param {string[]} [opts.events]      keep only these events (empty = all)
 * @param {string[]} [opts.languages]   keep only these languages (empty = all)
 * @param {string[]} [opts.categories]  keep only these categories (empty = all)
 * @returns {Array} matching hooks sorted by score desc, then name asc
 */
export function queryHooks(hooks, opts = {}) {
  const {
    query = '',
    events = [],
    languages = [],
    categories = [],
  } = opts;

  const evSet = new Set(events);
  const langSet = new Set(languages);
  const catSet = new Set(categories);

  const scored = [];
  for (const hook of hooks) {
    if (evSet.size && !evSet.has(hook.event)) continue;
    if (langSet.size && !langSet.has(hook.language)) continue;
    if (catSet.size && !catSet.has(hook.category)) continue;
    const score = scoreHook(hook, query);
    if (score <= 0) continue;
    scored.push({ hook, score });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.hook.name.localeCompare(b.hook.name);
  });

  return scored.map((s) => s.hook);
}

/** Count hooks per facet value, over the full dataset (for filter badges). */
export function facetCounts(hooks, key) {
  const counts = {};
  for (const hook of hooks) {
    const v = hook[key];
    counts[v] = (counts[v] || 0) + 1;
  }
  return counts;
}

/** Look up a single hook by id (used for deep links / anchors). */
export function findById(hooks, id) {
  return hooks.find((h) => h.id === id) || null;
}
