#!/usr/bin/env node
// Generate the "Hook index" table for README.md, grouped by category.
// Run: node scripts/gen-readme-index.mjs
// It replaces the block between the two marker comments in README.md.

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { VALID_CATEGORIES } from '../src/schema.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

const data = JSON.parse(readFileSync(join(root, 'data', 'hooks.json'), 'utf8'));
const hooks = data.hooks;

const START = '<!-- HOOK_INDEX:START -->';
const END = '<!-- HOOK_INDEX:END -->';

const CATEGORY_TITLES = {
  security: 'Security',
  formatting: 'Formatting',
  testing: 'Testing',
  'commit-hygiene': 'Commit hygiene',
  'branch-protection': 'Branch protection',
  'dependency-hygiene': 'Dependency hygiene',
  misc: 'Misc',
};

function esc(s) {
  return String(s).replace(/\|/g, '\\|');
}

function buildIndex() {
  const lines = [];
  lines.push(`**${hooks.length} hooks** across ${VALID_CATEGORIES.length} categories. Browse and copy install snippets at the [live demo](https://dukotah.github.io/githookkit/).`);
  lines.push('');

  for (const cat of VALID_CATEGORIES) {
    const group = hooks
      .filter((h) => h.category === cat)
      .sort((a, b) => a.name.localeCompare(b.name));
    if (group.length === 0) continue;
    lines.push(`### ${CATEGORY_TITLES[cat] || cat} (${group.length})`);
    lines.push('');
    lines.push('| Hook | Event | Lang | What it does |');
    lines.push('| --- | --- | --- | --- |');
    for (const h of group) {
      const anchor = `https://dukotah.github.io/githookkit/#${h.id}`;
      lines.push(
        `| [${esc(h.name)}](${anchor}) | \`${h.event}\` | ${h.language} | ${esc(h.oneliner)} |`,
      );
    }
    lines.push('');
  }
  return lines.join('\n').trimEnd();
}

function main() {
  const readmePath = join(root, 'README.md');
  const index = buildIndex();
  const block = `${START}\n${index}\n${END}`;

  let readme;
  try {
    readme = readFileSync(readmePath, 'utf8');
  } catch {
    // No README yet: emit the index to stdout so the author can paste it.
    process.stdout.write(block + '\n');
    return;
  }

  if (readme.includes(START) && readme.includes(END)) {
    const re = new RegExp(`${START}[\\s\\S]*?${END}`);
    readme = readme.replace(re, block);
    writeFileSync(readmePath, readme);
    process.stdout.write(`Updated hook index in README.md (${hooks.length} hooks).\n`);
  } else {
    process.stdout.write(block + '\n');
    process.stderr.write(
      '\nNote: markers not found in README.md; printed the block above instead.\n',
    );
  }
}

main();
