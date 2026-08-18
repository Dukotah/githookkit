import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  interpreterFor,
  rawHookPath,
  rawInstall,
  huskyInstall,
  lefthookInstall,
  simpleGitHooksInstall,
  allInstalls,
  needsArgs,
  INSTALL_METHODS,
} from '../src/install.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(
  readFileSync(join(__dirname, '..', 'data', 'hooks.json'), 'utf8'),
);
const hooks = data.hooks;
const sample = hooks.find((h) => h.id === 'conventional-commit');
const preCommit = hooks.find((h) => h.id === 'block-secrets-generic');

test('interpreterFor maps languages correctly', () => {
  assert.equal(interpreterFor('bash'), 'sh');
  assert.equal(interpreterFor('node'), 'node');
  assert.equal(interpreterFor('python'), 'python3');
  assert.equal(interpreterFor('unknown'), 'sh');
});

test('rawHookPath uses the event name under .git/hooks', () => {
  assert.equal(rawHookPath(sample), '.git/hooks/commit-msg');
  assert.equal(rawHookPath(preCommit), '.git/hooks/pre-commit');
});

test('needsArgs is true for arg-receiving events only', () => {
  assert.equal(needsArgs('commit-msg'), true);
  assert.equal(needsArgs('prepare-commit-msg'), true);
  assert.equal(needsArgs('post-checkout'), true);
  assert.equal(needsArgs('pre-rebase'), true);
  assert.equal(needsArgs('pre-commit'), false);
  assert.equal(needsArgs('pre-push'), false);
});

test('every hook produces all four install methods (non-empty)', () => {
  for (const hook of hooks) {
    const installs = allInstalls(hook);
    for (const { id } of INSTALL_METHODS) {
      assert.ok(
        typeof installs[id] === 'string' && installs[id].length > 0,
        `${hook.id} missing install ${id}`,
      );
    }
  }
});

test('raw install embeds the full script and chmod +x', () => {
  const out = rawInstall(preCommit);
  assert.ok(out.includes('.git/hooks/pre-commit'));
  assert.ok(out.includes('chmod +x'));
  assert.ok(out.includes('AKIA'), 'script body should be embedded');
});

test('husky install targets .husky/<event>', () => {
  const out = huskyInstall(sample);
  assert.ok(out.includes('.husky/commit-msg'));
  assert.ok(out.includes('husky init'));
});

test('lefthook install references the correct interpreter and passes args when needed', () => {
  const cm = lefthookInstall(sample); // commit-msg -> needs args
  assert.ok(cm.includes('commit-msg:'));
  assert.ok(cm.includes('{0}'), 'commit-msg lefthook should pass {0}');
  assert.ok(cm.includes('lefthook install'));

  const pc = lefthookInstall(preCommit); // pre-commit -> no args
  assert.ok(!pc.includes('{0}'));
});

test('lefthook uses python3 for python hooks and node for node hooks', () => {
  const py = hooks.find((h) => h.language === 'python');
  const nd = hooks.find((h) => h.language === 'node');
  assert.match(lefthookInstall(py), /python3 \.githooks\//);
  assert.match(lefthookInstall(nd), /node \.githooks\//);
});

test('simple-git-hooks install writes a package.json snippet + script', () => {
  const out = simpleGitHooksInstall(sample);
  assert.ok(out.includes('"simple-git-hooks"'));
  assert.ok(out.includes('"commit-msg"'));
  assert.ok(out.includes('"$1"'), 'commit-msg should forward $1');
  assert.ok(out.includes('npx simple-git-hooks'));
});

test('simple-git-hooks does not forward args for pre-commit', () => {
  const out = simpleGitHooksInstall(preCommit);
  assert.ok(!out.includes('"$1"'));
});

test('no hook script contains the heredoc terminator (would corrupt raw/husky/lefthook install)', () => {
  // Every non-raw install also wraps the body in a <<'GITHOOK_EOF' heredoc.
  // A script line that is exactly GITHOOK_EOF would silently truncate the
  // generated snippet. Guard the whole corpus, not a sample.
  for (const hook of hooks) {
    assert.ok(
      !/^GITHOOK_EOF$/m.test(hook.script),
      `${hook.id} script contains a bare GITHOOK_EOF line`,
    );
  }
});

test('INSTALL_METHODS has stable ids/labels', () => {
  assert.deepEqual(
    INSTALL_METHODS.map((m) => m.id),
    ['raw', 'husky', 'lefthook', 'simple-git-hooks'],
  );
});

// The embedded script inside a raw-install heredoc must still be valid sh
// for bash hooks (i.e. our heredoc quoting does not corrupt the body).
test('bash script embedded in raw install still passes sh -n', (t) => {
  let shOk = true;
  try {
    execFileSync('sh', ['-c', 'true'], { stdio: 'ignore' });
  } catch {
    shOk = false;
  }
  if (!shOk) {
    t.skip('sh not available');
    return;
  }
  const dir = mkdtempSync(join(tmpdir(), 'ghk-embed-'));
  try {
    for (const hook of hooks.filter((h) => h.language === 'bash')) {
      // Extract the heredoc body back out and re-check it.
      const out = rawInstall(hook);
      const start = out.indexOf("<<'GITHOOK_EOF'\n") + "<<'GITHOOK_EOF'\n".length;
      const end = out.indexOf('\nGITHOOK_EOF');
      const body = out.slice(start, end);
      const file = join(dir, `${hook.id}.sh`);
      writeFileSync(file, body + '\n');
      execFileSync('sh', ['-n', file], { stdio: 'pipe' });
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
