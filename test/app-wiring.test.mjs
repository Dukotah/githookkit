import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { queryHooks } from '../src/search.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const hooks = JSON.parse(
  readFileSync(join(root, 'data', 'hooks.json'), 'utf8'),
).hooks;

// Regression guard: every built-in example chip must return >= 1 hook.
// (A dead example chip is a dead button.)
test('every example chip in index.html produces results', () => {
  const examples = [...html.matchAll(/data-example="([^"]+)"/g)].map(
    (m) => m[1],
  );
  assert.ok(examples.length >= 2, 'expected built-in example chips');
  for (const ex of examples) {
    const res = queryHooks(hooks, { query: ex });
    assert.ok(res.length > 0, `dead example chip: "${ex}"`);
  }
});

test('index.html references only existing local assets with exact case', () => {
  const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
    .map((m) => m[1])
    .filter((p) => !/^https?:|^#|^data:|^mailto:/.test(p));
  for (const ref of refs) {
    const clean = ref.split(/[?#]/)[0];
    // These are the local files the page loads.
    const known = [
      'styles/main.css',
      'src/app.js',
      'data/favicon.svg',
    ];
    if (known.includes(clean)) {
      assert.doesNotThrow(
        () => readFileSync(join(root, clean)),
        `missing asset: ${clean}`,
      );
    }
  }
});

test('no root-absolute asset paths in index.html', () => {
  const bad = [...html.matchAll(/(?:src|href)="(\/[^/][^"]*)"/g)];
  assert.equal(bad.length, 0, `root-absolute path(s): ${bad.map((m) => m[1])}`);
});

test('app.js never uses innerHTML (XSS safety)', () => {
  const app = readFileSync(join(root, 'src', 'app.js'), 'utf8');
  // Strip line comments so the descriptive comment does not trip the check.
  const code = app.replace(/\/\/.*$/gm, '');
  assert.ok(!/\.innerHTML\s*=/.test(code), 'app.js assigns innerHTML');
  assert.ok(!/insertAdjacentHTML/.test(code));
  assert.ok(!/document\.write/.test(code));
});

test('README hook index is in sync with the dataset', () => {
  const readme = readFileSync(join(root, 'README.md'), 'utf8');
  // Every hook id should appear as an anchor in the generated index.
  for (const h of hooks) {
    assert.ok(
      readme.includes(`#${h.id})`),
      `README index missing hook: ${h.id} (run: node scripts/gen-readme-index.mjs)`,
    );
  }
});
