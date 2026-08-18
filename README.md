# GitHookKit

**Filter 70+ ready-to-install git hooks by event, language, and use case — secrets prevention, commit-message enforcement, auto-formatting, test gating — with Husky, Lefthook, simple-git-hooks, and plain `.git/hooks` install snippets.**

[![CI](https://github.com/Dukotah/githookkit/actions/workflows/ci.yml/badge.svg)](https://github.com/Dukotah/githookkit/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**Live demo → https://dukotah.github.io/githookkit/**

GitHookKit is a searchable library of genuinely useful git hooks. Search by keyword, filter by event / language / category, and copy a ready-to-paste install snippet for whichever hook manager you use. It is a static single-page app plus a data file — nothing is uploaded, no build step, no account.

---

## Features

- **70+ real hooks**, not filler: secrets and private-key blockers, Conventional Commits enforcement, branch-name and no-commit-to-main protection, Prettier/ESLint/Black/Ruff/gofmt formatters, focused-test blockers, test/build gates on push, lockfile-sync and dependency-hygiene checks, merge-conflict-marker and large-file blockers, JSON/YAML validity checks, and more.
- **Four install targets per hook** — raw `.git/hooks`, [Husky v9](https://typicode.github.io/husky/), [Lefthook](https://github.com/evilmartians/lefthook), and [simple-git-hooks](https://github.com/toplenboren/simple-git-hooks) — generated from one source of truth.
- **Instant client-side search** with AND-word scoring and multi-select facet filters (event, language, category).
- **Honest notes on every hook**: what it catches and its false-positive caveats.
- **Deep links** — every hook has an anchor URL, and the search state is encoded in the URL hash so a filtered view is shareable.
- **Three languages** — portable POSIX `sh`, Node, and Python hooks.
- **Zero runtime dependencies.** No CDN, no fonts, no analytics. Everything runs offline in your browser.

## How it works

- `data/hooks.json` is the dataset: each hook has an `id`, `name`, `event`, `language`, `category`, a one-liner, honest `notes`, and the full `script`.
- `src/search.js` is the pure search/filter engine (scoring + facets). `src/install.js` turns any hook into the four install snippets. `src/schema.js` validates the dataset shape. None of these touch the DOM.
- `src/app.js` is thin glue that fetches the data and renders it. All hook content is written with `textContent` / DOM nodes, never `innerHTML`, so nothing in the data can inject markup.
- `scripts/gen-readme-index.mjs` generates the hook index below from the dataset, so the README can never drift from the data (CI enforces this).

## Correctness

The whole point of a hooks library is that the hooks actually run. The test suite enforces it:

- **Every bash hook passes `sh -n`** (POSIX syntax check) — the suite shells out to `sh -n` for each script, and skips cleanly where `sh` is unavailable.
- **Every Node hook passes `node --check`** and **every Python hook passes `py_compile`** (skipped if `python3` is absent).
- **The dataset is schema-validated**: all required fields present, unique kebab-case ids, valid events/languages/categories, and a shebang on every script.
- **The install generators are tested** for every hook and every manager, including that a bash script survives round-tripping through the raw-install heredoc and still passes `sh -n`.

Run it yourself: `node --test`.

## Honest limitations

- Hooks are provided **as-is**. Read each hook's `notes` for its false-positive caveats before wiring it into CI. The secrets and debug-statement detectors are pattern-based heuristics, not a substitute for a dedicated scanner like [gitleaks](https://github.com/gitleaks/gitleaks) (which is itself included as a hook).
- Language-specific hooks assume the relevant tool is installed (Prettier, ESLint, Black, Ruff, gofmt, mypy, shellcheck, hadolint, gitleaks). Where practical those hooks **skip cleanly** when the tool is missing rather than failing the commit; others require the tool.
- `sh -n` verifies **syntax**, not runtime behaviour. The hooks are written to be portable POSIX `sh`, but always test a hook against your own repo before relying on it.
- This is a snippet library, not a hook manager. It shows you the install snippet; the managers (Husky / Lefthook / simple-git-hooks) do the wiring.

## How GitHookKit compares

| | GitHookKit | [Husky](https://typicode.github.io/husky/) | [Lefthook](https://github.com/evilmartians/lefthook) | [pre-commit](https://pre-commit.com/) | GitHub Gists |
| --- | --- | --- | --- | --- | --- |
| What it is | Snippet **library** | Hook **runner** (JS) | Hook **runner** (Go) | Hook **framework** (Python) | Scattered snippets |
| Searchable/filterable catalogue | ✅ | ❌ | ❌ | Registry of repos, not snippets | ❌ |
| Copy-ready install for multiple managers | ✅ (4) | n/a | n/a | n/a | ❌ |
| Every snippet syntax-tested in CI | ✅ | n/a | n/a | Per-repo | ❌ |
| Runs the hooks for you | ❌ (pairs with them) | ✅ | ✅ | ✅ | ❌ |
| Install / account needed | None (browser) | npm | binary | pip | None |

GitHookKit is complementary to the runners: use it to **find and copy** a good hook, then let Husky / Lefthook / simple-git-hooks **run** it.

## Local development

```bash
git clone https://github.com/Dukotah/githookkit
cd githookkit

# Run the test suite (Node 18+; no dependencies to install)
node --test

# Regenerate the hook index in this README from data/hooks.json
node scripts/gen-readme-index.mjs

# Serve the static site locally (any static server works)
python3 -m http.server 8080
# then open http://localhost:8080
```

There are no runtime npm dependencies and no build step. The site is plain HTML, CSS, and ES modules served as-is.

## Hook index

<!-- HOOK_INDEX:START -->
**71 hooks** across 7 categories. Browse and copy install snippets at the [live demo](https://dukotah.github.io/githookkit/).

### Security (6)

| Hook | Event | Lang | What it does |
| --- | --- | --- | --- |
| [Block AWS access keys](https://dukotah.github.io/githookkit/#block-aws-keys) | `pre-commit` | bash | Specifically reject AWS AKIA/ASIA access key IDs in staged changes. |
| [Block committed secrets (generic patterns)](https://dukotah.github.io/githookkit/#block-secrets-generic) | `pre-commit` | bash | Reject a commit that adds anything looking like an API key, token, or private key. |
| [Block committing .env files](https://dukotah.github.io/githookkit/#block-env-files) | `pre-commit` | bash | Prevent staging real .env files (allows .env.example / .env.sample). |
| [Block large files](https://dukotah.github.io/githookkit/#block-large-files) | `pre-commit` | bash | Reject staging any file larger than a size limit (default 5 MB). |
| [Block private key material](https://dukotah.github.io/githookkit/#block-private-keys) | `pre-commit` | bash | Reject commits adding PEM private keys or common key filenames. |
| [Scan staged changes with gitleaks](https://dukotah.github.io/githookkit/#gitleaks-precommit) | `pre-commit` | bash | Run gitleaks in staged/protect mode as a heavy-duty secrets gate. |

### Formatting (12)

| Hook | Event | Lang | What it does |
| --- | --- | --- | --- |
| [Block CRLF line endings](https://dukotah.github.io/githookkit/#eol-normalize-check) | `pre-commit` | bash | Reject staged text files containing Windows CRLF line endings. |
| [Block tab indentation](https://dukotah.github.io/githookkit/#no-tabs-in-code) | `pre-commit` | bash | Reject staged files that use tab characters for indentation. |
| [Block UTF-8 BOM in staged files](https://dukotah.github.io/githookkit/#detect-bom) | `pre-commit` | bash | Reject staged text files that start with a UTF-8 byte-order mark. |
| [Check Black formatting on staged Python](https://dukotah.github.io/githookkit/#black-staged) | `pre-commit` | python | Block the commit when staged Python files are not Black-formatted. |
| [Check gofmt on staged Go files](https://dukotah.github.io/githookkit/#gofmt-staged) | `pre-commit` | bash | Block the commit if any staged Go file is not gofmt-clean. |
| [Format staged files with Prettier](https://dukotah.github.io/githookkit/#prettier-staged) | `pre-commit` | bash | Run Prettier on staged JS/TS/CSS/JSON/MD files and re-stage the results. |
| [Lint staged Dockerfiles with hadolint](https://dukotah.github.io/githookkit/#hadolint-dockerfile) | `pre-commit` | bash | Run hadolint on staged Dockerfiles and block on findings. |
| [Lint staged JS/TS with ESLint](https://dukotah.github.io/githookkit/#eslint-staged) | `pre-commit` | bash | Run ESLint on staged JavaScript/TypeScript files and block on errors. |
| [Lint staged Python with Ruff](https://dukotah.github.io/githookkit/#ruff-staged) | `pre-commit` | python | Run the Ruff linter on staged Python files and block on violations. |
| [Lint staged shell scripts with ShellCheck](https://dukotah.github.io/githookkit/#shellcheck-staged) | `pre-commit` | bash | Run ShellCheck on staged shell scripts and block on findings. |
| [Require final newline](https://dukotah.github.io/githookkit/#final-newline-check) | `pre-commit` | bash | Reject staged text files that do not end with a newline. |
| [Strip trailing whitespace (auto-fix)](https://dukotah.github.io/githookkit/#trailing-whitespace-fix) | `pre-commit` | bash | Remove trailing whitespace from staged text files and re-stage them. |

### Testing (10)

| Hook | Event | Lang | What it does |
| --- | --- | --- | --- |
| [Block console.log outside of tests](https://dukotah.github.io/githookkit/#no-console-log-in-src) | `pre-commit` | node | Reject staged console.log in source files while allowing it in tests and scripts. |
| [Block focused / skipped tests](https://dukotah.github.io/githookkit/#no-focused-tests) | `pre-commit` | bash | Reject .only / fdescribe / fit / xit and pytest focus markers in staged tests. |
| [Block print() in Python source](https://dukotah.github.io/githookkit/#block-print-statements-python) | `pre-commit` | python | Reject staged print() calls in Python source outside tests and scripts. |
| [Detect debug statements](https://dukotah.github.io/githookkit/#detect-debug-statements) | `pre-commit` | bash | Reject staged code containing console.log, debugger, pdb, or binding.pry. |
| [Run tests related to staged files](https://dukotah.github.io/githookkit/#vitest-related-precommit) | `pre-commit` | node | Run only the Vitest/Jest tests related to staged files for a fast pre-commit gate. |
| [Run the test suite before pushing](https://dukotah.github.io/githookkit/#run-tests-pre-push) | `pre-push` | bash | Auto-detect the project's test command and block the push if it fails. |
| [Type-check staged Python with mypy](https://dukotah.github.io/githookkit/#mypy-staged) | `pre-push` | python | Run mypy on the whole project before pushing and block on type errors. |
| [Validate staged JSON files](https://dukotah.github.io/githookkit/#json-validity-check) | `pre-commit` | bash | Block the commit if any staged .json file is not valid JSON. |
| [Validate staged YAML files](https://dukotah.github.io/githookkit/#yaml-validity-check) | `pre-commit` | python | Block the commit if any staged .yml/.yaml file fails to parse. |
| [Verify the build before pushing](https://dukotah.github.io/githookkit/#run-build-pre-push) | `pre-push` | bash | Run the project build and block the push if it fails. |

### Commit hygiene (16)

| Hook | Event | Lang | What it does |
| --- | --- | --- | --- |
| [Auto-prefix commit with branch issue number](https://dukotah.github.io/githookkit/#prepare-branch-issue-prefix) | `prepare-commit-msg` | bash | Prepend the issue id parsed from the branch name to the commit message. |
| [Block pushing fixup!/squash! commits](https://dukotah.github.io/githookkit/#block-fixup-commits-push) | `pre-push` | bash | Refuse to push commits whose subject still starts with fixup! or squash!. |
| [Block pushing lines marked DO NOT MERGE](https://dukotah.github.io/githookkit/#block-todo-fixme-push) | `pre-push` | bash | Refuse to push commits that introduce a 'DO NOT MERGE' / 'DO NOT COMMIT' marker. |
| [Block trailing period in commit subject](https://dukotah.github.io/githookkit/#commit-msg-trailing-period) | `commit-msg` | bash | Reject commit subjects that end with a period. |
| [Block WIP / fixup commit messages](https://dukotah.github.io/githookkit/#commit-msg-no-wip) | `commit-msg` | bash | Reject commit messages that are just 'wip', 'temp', or 'asdf'. |
| [Enforce a work email for commits](https://dukotah.github.io/githookkit/#protect-committer-identity) | `pre-commit` | bash | Block commits authored with an email outside your allowed domain(s). |
| [Enforce Conventional Commits](https://dukotah.github.io/githookkit/#conventional-commit) | `commit-msg` | bash | Require commit subjects like 'feat(scope): message' per the Conventional Commits spec. |
| [Limit commit subject length](https://dukotah.github.io/githookkit/#commit-subject-length) | `commit-msg` | bash | Reject commit subjects longer than 72 characters. |
| [Nudge imperative-mood commit subjects](https://dukotah.github.io/githookkit/#commit-imperative-mood) | `commit-msg` | bash | Warn (non-blocking) when a subject starts with a past-tense or gerund verb. |
| [Require a Signed-off-by trailer (DCO)](https://dukotah.github.io/githookkit/#sign-off-check) | `commit-msg` | bash | Enforce a Developer Certificate of Origin sign-off in the commit message. |
| [Require an issue reference in commit message](https://dukotah.github.io/githookkit/#commit-msg-issue-ref) | `commit-msg` | bash | Require the commit message to reference an issue like #123 or ABC-123. |
| [Spell-lint the commit subject](https://dukotah.github.io/githookkit/#spell-check-commit-msg) | `commit-msg` | bash | Warn on a small list of very common typos in the commit subject. |
| [TODO/FIXME without an issue reference](https://dukotah.github.io/githookkit/#todo-without-issue) | `pre-commit` | bash | Warn when a newly added TODO/FIXME has no issue link like (#123). |
| [Warn on empty or nearly-empty commits](https://dukotah.github.io/githookkit/#prevent-empty-commit) | `pre-commit` | bash | Warn if nothing meaningful is staged (only whitespace/blank changes). |
| [Warn on very large commits](https://dukotah.github.io/githookkit/#block-large-diff) | `pre-commit` | bash | Warn when a single commit changes more than N files. |
| [Wrap commit body at 72 columns](https://dukotah.github.io/githookkit/#commit-msg-line-length-body) | `commit-msg` | bash | Reject commit message body lines longer than 72 characters. |

### Branch protection (7)

| Hook | Event | Lang | What it does |
| --- | --- | --- | --- |
| [Block force-push to protected branches](https://dukotah.github.io/githookkit/#protect-force-push) | `pre-push` | bash | Refuse a push that would rewrite history on main/master. |
| [Discourage merge commits on feature branches](https://dukotah.github.io/githookkit/#block-merge-commits-on-feature) | `pre-rebase` | bash | Guard a rebase so you do not rebase the shared base branch by mistake. |
| [Enforce branch naming policy](https://dukotah.github.io/githookkit/#branch-name-policy) | `pre-commit` | bash | Require branch names to match a prefix pattern (feat/, fix/, chore/...). |
| [No direct commits to main / master](https://dukotah.github.io/githookkit/#no-commit-to-main) | `pre-commit` | bash | Refuse commits made directly on protected branches. |
| [Require pushing an upstream-tracked branch](https://dukotah.github.io/githookkit/#prevent-committing-to-wrong-remote-name) | `pre-push` | bash | Warn when pushing a branch that has no upstream configured yet. |
| [Warn on push to upstream fork remote](https://dukotah.github.io/githookkit/#block-push-to-upstream) | `pre-push` | bash | Block accidental pushes to a remote named 'upstream'. |
| [Warn when a checked-out branch is behind its upstream](https://dukotah.github.io/githookkit/#warn-branch-behind-checkout) | `post-checkout` | bash | After switching branches, warn if the branch is behind its remote tracking branch. |

### Dependency hygiene (10)

| Hook | Event | Lang | What it does |
| --- | --- | --- | --- |
| [Block committing node_modules or venv](https://dukotah.github.io/githookkit/#block-tracked-node-modules) | `pre-commit` | bash | Reject staging files inside node_modules, venv, or vendored dependency dirs. |
| [Block committing two competing lockfiles](https://dukotah.github.io/githookkit/#block-package-lock-and-yarn-lock) | `pre-commit` | bash | Reject a repo state where more than one package-manager lockfile is tracked. |
| [Block edits to already-applied migrations](https://dukotah.github.io/githookkit/#check-migrations-not-edited) | `pre-commit` | bash | Warn when an existing (non-new) migration file is modified. |
| [Lockfile out of sync with manifest](https://dukotah.github.io/githookkit/#lockfile-sync-check) | `pre-commit` | bash | Warn when package.json is staged but its lockfile is not (or vice versa). |
| [Reinstall deps when the lockfile changes](https://dukotah.github.io/githookkit/#install-after-lockfile-change) | `post-merge` | bash | After a merge/pull that changed the lockfile, run install automatically. |
| [requirements.txt / pyproject drift warning](https://dukotah.github.io/githookkit/#python-requirements-sync) | `pre-commit` | bash | Warn when pyproject.toml changed but requirements.txt was not re-exported. |
| [Run npm audit before pushing](https://dukotah.github.io/githookkit/#npm-audit-pre-push) | `pre-push` | bash | Block a push when npm audit finds high or critical vulnerabilities. |
| [Validate package.json parses](https://dukotah.github.io/githookkit/#package-json-validity) | `pre-commit` | node | Block the commit if a staged package.json is not parseable JSON. |
| [Warn on staged submodule pointer changes](https://dukotah.github.io/githookkit/#submodule-drift-warn) | `pre-commit` | bash | Warn when a commit moves a submodule pointer, which is easy to do by accident. |
| [Warn when migrations changed after a pull](https://dukotah.github.io/githookkit/#post-merge-schema-warn) | `post-merge` | bash | After a pull, warn if database migration files changed so you remember to migrate. |

### Misc (10)

| Hook | Event | Lang | What it does |
| --- | --- | --- | --- |
| [Block binary files in source directories](https://dukotah.github.io/githookkit/#block-binary-in-src) | `pre-commit` | bash | Reject binary files staged under src/ or lib/ where only code belongs. |
| [Block case-insensitive filename collisions](https://dukotah.github.io/githookkit/#block-case-conflict-filenames) | `pre-commit` | bash | Reject adding files that collide by case (README.md vs readme.md). |
| [Block committing log and temp files](https://dukotah.github.io/githookkit/#block-committed-log-files) | `pre-commit` | bash | Reject staging *.log, *.tmp, and *.bak files. |
| [Block non-ASCII filenames](https://dukotah.github.io/githookkit/#block-non-ascii-filenames) | `pre-commit` | bash | Reject staged filenames containing non-ASCII characters. |
| [Block OS junk files](https://dukotah.github.io/githookkit/#block-ds-store) | `pre-commit` | bash | Reject .DS_Store, Thumbs.db, and editor swap files. |
| [Detect hardcoded localhost URLs](https://dukotah.github.io/githookkit/#detect-hardcoded-localhost) | `pre-commit` | bash | Warn on newly added hardcoded localhost / 127.0.0.1 URLs in source. |
| [Detect leftover merge conflict markers](https://dukotah.github.io/githookkit/#detect-merge-conflict-markers) | `pre-commit` | bash | Reject commits containing <<<<<<<, =======, or >>>>>>> conflict markers. |
| [Print a friendly post-commit summary](https://dukotah.github.io/githookkit/#post-commit-summary) | `post-commit` | bash | After each commit, print files changed and insertions/deletions. |
| [Warn on committing Jupyter notebook outputs](https://dukotah.github.io/githookkit/#detect-nbstripout) | `pre-commit` | python | Warn when a staged .ipynb still contains cell outputs or execution counts. |
| [Warn on files that lost the executable bit](https://dukotah.github.io/githookkit/#restore-file-perms) | `pre-commit` | bash | Warn when a staged shell/script file is not marked executable. |
<!-- HOOK_INDEX:END -->

## License

MIT © 2026 Dukotah. See [LICENSE](LICENSE).

MIT · Built in the open · Part of the [Dukotah toolkit](https://github.com/Dukotah).
