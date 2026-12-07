# adopt.mjs copies missing files into a repository

## Summary

New `scripts/adopt.mjs`: one command adds the standard's missing files to a new or existing repository, never overwrites a file, and lists the `<placeholders>` left to fill. The README's adopt steps use it.

## Why

Adopting meant copying templates by hand, which each person and agent did differently. An agent command (for example devkit's `/adopt`) needs a fixed, mechanical step to call before it fills the placeholders. Plan: [adopt-script](../plans/adopt-script.md).

## Design

`node scripts/adopt.mjs [repo-dir] [--dry-run] [--json]`. It copies each manifest path that has a `template` or `copyOf` and is missing, plus the CI job unless a workflow already calls the shared check. Existing files are skipped; `AGENTS.md` and `CLAUDE.md` also say which `contains` lines they lack. It only writes inside the repository, never through a symlink (`lstat` on the target and each folder on the way), and writes with `wx` so it can't overwrite. Exit 0 on success, 1 on bad arguments or a refused path (including the standard itself), 2 when the folder doesn't exist.

Text output: `add   path`, `skip  path  (reason)`, then `Placeholders to fill:` with `path:line  <text>`, then `N added, N skipped, N placeholders.` `--json` prints `{repo, dryRun, added, skipped: [{path, reason, missing?}], placeholders: [{path, line, text}]}`.

Not picked: agents copying by hand (inconsistent), and overwriting or merging automatically (loses a repository's own content).

Two choices the plan didn't fix at first:

- Placeholders are only listed for templates. `docs/STANDARD.md` is a verbatim copy, and its `<package>` and `<short-name>` are examples, not gaps.
- It refuses any folder with `standard.manifest.json` at its root, not only this checkout, so a clone of the standard is refused too.

## Files

- `scripts/adopt.mjs`: the script.
- `scripts/adopt.test.mjs`: tests in temp folders.
- `README.md`: the adopt steps use it; listed with the other scripts.
- `AGENTS.md`: the "stays inside the repository" rule covers `adopt.mjs`.
- `CHANGELOG.md`, `docs/README.md`, `docs/plans/adopt-script.md`: records.

## Docs updated

`README.md`, `AGENTS.md`, `CHANGELOG.md`, the docs index. No template or manifest change, so repositories that already follow the standard need to do nothing.

## Verified / not verified

- ✅ `node --test scripts/*.test.mjs` (17 pass) and `node scripts/check-standard.mjs .` pass on Node 22. `node --test scripts/` (the folder form CI uses) fails the same way on `main` with Node 22 and 24 here, before this change, so I ran the files instead.
- ✅ Dry run on an empty folder: 12 files to add, `README.md` to write, 20 placeholders. After a real run, the check fails only on `README.md` and `commands.verify`.
- ✅ On a clone of this repository: refused with exit 1. With `standard.manifest.json` removed: only `docs/STANDARD.md` to add, `CLAUDE.md` flagged as lacking `@docs/STANDARD.md`, the workflow skipped because `ci.yml` already calls the shared check.
- ❌ Not run in a real repository adopting the standard, or from an agent command.
- ❌ Not tried on Windows; symlink tests need a system that allows them.

## Follow-ups

- The agent command that calls it, in its own repository.
- If templates gain new placeholder styles, update the regex and its comment in `adopt.mjs`.
