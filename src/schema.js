// Pure validation of the hooks dataset shape. No DOM, no I/O.

export const REQUIRED_FIELDS = [
  'id',
  'name',
  'event',
  'language',
  'category',
  'oneliner',
  'notes',
  'script',
];

export const VALID_EVENTS = [
  'pre-commit',
  'commit-msg',
  'prepare-commit-msg',
  'pre-push',
  'post-merge',
  'post-checkout',
  'post-commit',
  'pre-rebase',
];

export const VALID_LANGUAGES = ['bash', 'node', 'python'];

export const VALID_CATEGORIES = [
  'security',
  'formatting',
  'testing',
  'commit-hygiene',
  'branch-protection',
  'dependency-hygiene',
  'misc',
];

const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Validate a whole dataset. Returns { ok, errors } — never throws.
 * @param {Object} data parsed hooks.json
 */
export function validateDataset(data) {
  const errors = [];

  if (!data || typeof data !== 'object') {
    return { ok: false, errors: ['dataset is not an object'] };
  }
  if (!Array.isArray(data.hooks)) {
    return { ok: false, errors: ['dataset.hooks is not an array'] };
  }

  const seen = new Set();
  data.hooks.forEach((hook, i) => {
    if (!hook || typeof hook !== 'object' || Array.isArray(hook)) {
      errors.push(`hooks[${i}]: not an object`);
      return;
    }
    const where = `hooks[${i}]${hook.id ? ` (${hook.id})` : ''}`;

    for (const field of REQUIRED_FIELDS) {
      if (
        !(field in hook) ||
        typeof hook[field] !== 'string' ||
        hook[field].trim() === ''
      ) {
        errors.push(`${where}: missing or empty required field "${field}"`);
      }
    }

    if (hook.id) {
      if (!ID_RE.test(hook.id)) {
        errors.push(`${where}: id "${hook.id}" is not kebab-case`);
      }
      if (seen.has(hook.id)) {
        errors.push(`${where}: duplicate id "${hook.id}"`);
      }
      seen.add(hook.id);
    }

    if (hook.event && !VALID_EVENTS.includes(hook.event)) {
      errors.push(`${where}: invalid event "${hook.event}"`);
    }
    if (hook.language && !VALID_LANGUAGES.includes(hook.language)) {
      errors.push(`${where}: invalid language "${hook.language}"`);
    }
    if (hook.category && !VALID_CATEGORIES.includes(hook.category)) {
      errors.push(`${where}: invalid category "${hook.category}"`);
    }

    if (typeof hook.script === 'string') {
      if (!hook.script.startsWith('#!')) {
        errors.push(`${where}: script has no shebang`);
      }
    }
  });

  return { ok: errors.length === 0, errors };
}
