import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';

const __dirname = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(
  readFileSync(join(__dirname, '..', 'data', 'hooks.json'), 'utf8'),
);

function hasCommand(cmd, args = ['--version']) {
  try {
    execFileSync(cmd, args, { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

// `sh -c true` exits 0 iff a working POSIX shell is present.
const shAvailable = hasCommand('sh', ['-c', 'true']);

// The spec's headline correctness claim: every bash hook must pass `sh -n`.
test('every bash hook passes `sh -n` (POSIX syntax check)', (t) => {
  if (!shAvailable) {
    t.skip('sh not available on this platform');
    return;
  }
  const dir = mkdtempSync(join(tmpdir(), 'ghk-sh-'));
  try {
    const bash = data.hooks.filter((h) => h.language === 'bash');
    assert.ok(bash.length >= 50, 'expected a substantial bash corpus');
    for (const hook of bash) {
      const file = join(dir, `${hook.id}.sh`);
      writeFileSync(file, hook.script);
      // sh -n parses without executing. Throws on syntax error.
      execFileSync('sh', ['-n', file], { stdio: 'pipe' });
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('every node hook passes `node --check`', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ghk-node-'));
  try {
    const nodeHooks = data.hooks.filter((h) => h.language === 'node');
    for (const hook of nodeHooks) {
      const file = join(dir, `${hook.id}.mjs`);
      writeFileSync(file, hook.script);
      execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('every python hook compiles (py_compile) when python3 is available', (t) => {
  if (!hasCommand('python3')) {
    t.skip('python3 not available');
    return;
  }
  const dir = mkdtempSync(join(tmpdir(), 'ghk-py-'));
  try {
    const py = data.hooks.filter((h) => h.language === 'python');
    for (const hook of py) {
      const file = join(dir, `${hook.id}.py`);
      writeFileSync(file, hook.script);
      execFileSync('python3', ['-m', 'py_compile', file], { stdio: 'pipe' });
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
