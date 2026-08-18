// Pure install-snippet generators. No DOM, no I/O.
// Given a hook record from data/hooks.json, produce copy-ready install
// instructions for each supported hook manager. One generator, many frontends.

/** Map a hook language to the interpreter line used when writing a raw hook file. */
export function interpreterFor(language) {
  switch (language) {
    case 'node':
      return 'node';
    case 'python':
      return 'python3';
    case 'bash':
    default:
      return 'sh';
  }
}

/** The filename a raw hook lives at inside .git/hooks (always the event name). */
export function rawHookPath(hook) {
  return `.git/hooks/${hook.event}`;
}

/**
 * Raw .git/hooks install: write the script to the hook file and mark executable.
 * We show a heredoc so it is copy-paste runnable in a terminal.
 */
export function rawInstall(hook) {
  const target = rawHookPath(hook);
  return [
    `# Write the hook and make it executable`,
    `cat > ${target} <<'GITHOOK_EOF'`,
    hook.script.replace(/\n$/, ''),
    `GITHOOK_EOF`,
    `chmod +x ${target}`,
  ].join('\n');
}

/**
 * Husky v9: hooks live in the .husky/ directory as plain files named after the
 * event. https://typicode.github.io/husky/
 */
export function huskyInstall(hook) {
  const file = `.husky/${hook.event}`;
  return [
    `# One-time setup (skip if Husky is already initialised):`,
    `#   npm install --save-dev husky && npx husky init`,
    ``,
    `cat > ${file} <<'GITHOOK_EOF'`,
    hook.script.replace(/\n$/, ''),
    `GITHOOK_EOF`,
    `chmod +x ${file}`,
  ].join('\n');
}

/**
 * Lefthook: declared in lefthook.yml. Commands run from the repo root.
 * We drop the script into .githooks/ and reference it, which keeps YAML clean
 * and works for every event. https://github.com/evilmartians/lefthook
 */
export function lefthookInstall(hook) {
  const scriptFile = `.githooks/${hook.id}`;
  const passArgs = needsArgs(hook.event);
  const runLine = passArgs
    ? `${interpreterFor(hook.language)} ${scriptFile} {0}`
    : `${interpreterFor(hook.language)} ${scriptFile}`;
  const yaml = [
    `# lefthook.yml`,
    `${hook.event}:`,
    `  commands:`,
    `    ${hook.id}:`,
    `      run: ${runLine}`,
  ].join('\n');
  const writeScript = [
    `mkdir -p .githooks`,
    `cat > ${scriptFile} <<'GITHOOK_EOF'`,
    hook.script.replace(/\n$/, ''),
    `GITHOOK_EOF`,
    `chmod +x ${scriptFile}`,
  ].join('\n');
  return `${yaml}\n\n# Then create the script it runs:\n${writeScript}\n\n# Activate: lefthook install`;
}

/**
 * simple-git-hooks: a "simple-git-hooks" object in package.json mapping event ->
 * command. Best for one-liners, so we reference an on-disk script for anything
 * multi-line. https://github.com/toplenboren/simple-git-hooks
 */
export function simpleGitHooksInstall(hook) {
  const scriptFile = `.githooks/${hook.id}`;
  const cmd = `${interpreterFor(hook.language)} ${scriptFile}${needsArgs(hook.event) ? ' "$1"' : ''}`;
  const pkg = [
    `// package.json`,
    `"simple-git-hooks": {`,
    `  "${hook.event}": "${cmd}"`,
    `}`,
  ].join('\n');
  const writeScript = [
    `mkdir -p .githooks`,
    `cat > ${scriptFile} <<'GITHOOK_EOF'`,
    hook.script.replace(/\n$/, ''),
    `GITHOOK_EOF`,
    `chmod +x ${scriptFile}`,
  ].join('\n');
  return `${pkg}\n\n# Then create the referenced script:\n${writeScript}\n\n# Apply: npx simple-git-hooks`;
}

/** Events whose hook script receives positional arguments from git. */
export function needsArgs(event) {
  return (
    event === 'commit-msg' ||
    event === 'prepare-commit-msg' ||
    event === 'post-checkout' ||
    event === 'pre-rebase'
  );
}

/** All install methods for a hook, keyed by manager id. */
export function allInstalls(hook) {
  return {
    raw: rawInstall(hook),
    husky: huskyInstall(hook),
    lefthook: lefthookInstall(hook),
    'simple-git-hooks': simpleGitHooksInstall(hook),
  };
}

export const INSTALL_METHODS = [
  { id: 'raw', label: '.git/hooks' },
  { id: 'husky', label: 'Husky v9' },
  { id: 'lefthook', label: 'Lefthook' },
  { id: 'simple-git-hooks', label: 'simple-git-hooks' },
];
