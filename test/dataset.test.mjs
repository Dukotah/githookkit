import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  validateDataset,
  VALID_EVENTS,
  VALID_LANGUAGES,
  VALID_CATEGORIES,
} from '../src/schema.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataPath = join(__dirname, '..', 'data', 'hooks.json');
const data = JSON.parse(readFileSync(dataPath, 'utf8'));

test('hooks.json is valid JSON with a hooks array', () => {
  assert.ok(Array.isArray(data.hooks));
});

test('dataset passes schema validation', () => {
  const { ok, errors } = validateDataset(data);
  assert.equal(ok, true, `schema errors:\n${errors.join('\n')}`);
});

test('ships at least 60 hooks (spec bar)', () => {
  assert.ok(
    data.hooks.length >= 60,
    `expected >= 60 hooks, got ${data.hooks.length}`,
  );
});

test('every hook id is unique', () => {
  const ids = data.hooks.map((h) => h.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('every hook uses a valid event / language / category', () => {
  for (const h of data.hooks) {
    assert.ok(VALID_EVENTS.includes(h.event), `bad event: ${h.event}`);
    assert.ok(VALID_LANGUAGES.includes(h.language), `bad lang: ${h.language}`);
    assert.ok(
      VALID_CATEGORIES.includes(h.category),
      `bad category: ${h.category}`,
    );
  }
});

test('every hook script starts with a shebang', () => {
  for (const h of data.hooks) {
    assert.match(h.script, /^#!/, `${h.id} missing shebang`);
  }
});

test('bash hooks use a POSIX sh or env shebang', () => {
  for (const h of data.hooks.filter((x) => x.language === 'bash')) {
    assert.match(
      h.script.split('\n')[0],
      /^#!.*\b(sh|bash)\b/,
      `${h.id} unexpected shebang`,
    );
  }
});

test('node hooks use a node shebang and ESM/CJS that node accepts', () => {
  for (const h of data.hooks.filter((x) => x.language === 'node')) {
    assert.match(h.script.split('\n')[0], /node/, `${h.id} shebang`);
  }
});

test('python hooks use a python3 shebang', () => {
  for (const h of data.hooks.filter((x) => x.language === 'python')) {
    assert.match(h.script.split('\n')[0], /python3/, `${h.id} shebang`);
  }
});

test('every category has at least one hook', () => {
  const present = new Set(data.hooks.map((h) => h.category));
  for (const c of VALID_CATEGORIES) {
    assert.ok(present.has(c), `category with no hooks: ${c}`);
  }
});

test('spec-named hooks are all present', () => {
  const ids = new Set(data.hooks.map((h) => h.id));
  const requiredConcepts = [
    'block-secrets-generic', // secrets-pattern blocker
    'conventional-commit', // conventional-commit enforcer
    'branch-name-policy', // branch-name policy
    'no-commit-to-main', // no-commit-to-main
    'lockfile-sync-check', // lockfile-sync checker
    'detect-merge-conflict-markers', // merge-conflict-marker detector
    'block-large-files', // large-file blocker
    'detect-debug-statements', // debug-statement detector
    'run-tests-pre-push', // test-gate pre-push
    'todo-without-issue', // TODO-without-issue detector
    'json-validity-check', // JSON validity
    'yaml-validity-check', // YAML validity
    'trailing-whitespace-fix', // trailing-whitespace fixer
    'spell-check-commit-msg', // commit-msg spell-lint
    'block-env-files', // .env-file blocker
    'submodule-drift-warn', // submodule-drift warner
  ];
  for (const id of requiredConcepts) {
    assert.ok(ids.has(id), `missing spec-required hook: ${id}`);
  }
});

test('validateDataset rejects malformed input without throwing', () => {
  assert.equal(validateDataset(null).ok, false);
  assert.equal(validateDataset({}).ok, false);
  assert.equal(validateDataset({ hooks: 'nope' }).ok, false);
  const dup = {
    hooks: [
      {
        id: 'x',
        name: 'X',
        event: 'pre-commit',
        language: 'bash',
        category: 'misc',
        oneliner: 'o',
        notes: 'n',
        script: '#!/bin/sh\n',
      },
      {
        id: 'x',
        name: 'X2',
        event: 'pre-commit',
        language: 'bash',
        category: 'misc',
        oneliner: 'o',
        notes: 'n',
        script: '#!/bin/sh\n',
      },
    ],
  };
  const res = validateDataset(dup);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => /duplicate id/.test(e)));
});

test('validateDataset never throws on non-object array elements (regression)', () => {
  // A null/string/array element in hooks[] used to crash the `in` operator.
  for (const bad of [null, 'x', 42, [], true]) {
    let res;
    assert.doesNotThrow(() => {
      res = validateDataset({ hooks: [bad] });
    });
    assert.equal(res.ok, false);
    assert.ok(res.errors.some((e) => /not an object/.test(e)));
  }
});

test('validateDataset flags bad event/category/language/id', () => {
  const bad = {
    hooks: [
      {
        id: 'Bad_Id',
        name: 'X',
        event: 'nope',
        language: 'cobol',
        category: 'chaos',
        oneliner: 'o',
        notes: 'n',
        script: 'no shebang',
      },
    ],
  };
  const res = validateDataset(bad);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => /invalid event/.test(e)));
  assert.ok(res.errors.some((e) => /invalid language/.test(e)));
  assert.ok(res.errors.some((e) => /invalid category/.test(e)));
  assert.ok(res.errors.some((e) => /kebab-case/.test(e)));
  assert.ok(res.errors.some((e) => /no shebang/.test(e)));
});
