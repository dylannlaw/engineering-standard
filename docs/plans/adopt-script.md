# Plan: one command to adopt the standard

Status: **approved and implemented** ([change note](../changes/2026-12-07-adopt-script.md)). Where it differs: it also refuses any folder with a `standard.manifest.json` at its root, not only this checkout, and it doesn't scan `docs/STANDARD.md` for placeholders.

## Goal

One command brings a new or existing repository to the standard: it adds every file the repository is missing and lists what a person or agent still has to fill in. An agent command (for example devkit's `/adopt`) runs it, then fills the placeholders.

## Options considered

| Option | Why / why not |
|---|---|
| A script copies missing files and never overwrites (picked) | The same result in every repository. Nothing a repository already has can be lost. What it can't do (merging into an existing `AGENTS.md`) it reports. |
| Agents copy the templates by hand | Inconsistent: files get missed, renamed or edited on the way, and each agent does it differently. |
| Overwrite or merge existing files automatically | Loses a repository's own content: its `AGENTS.md`, `SECURITY.md` and workflows are written for it. Merging Markdown by rule gets it wrong. |

## Design

`node scripts/adopt.mjs [repo-dir] [--dry-run] [--json]`

- Reads `standard.manifest.json`. Each `required` or `recommended` path with a `template` or `copyOf` is copied if the repository doesn't have it. `README.md` has no template, so it is reported for writing by hand.
- `templates/.github/workflows/standard.yml` goes to `.github/workflows/standard.yml` unless that exists or a workflow already contains `workflows.callsShared`.
- A file that exists is reported as `skip (exists)`. For one with a `contains` rule (`AGENTS.md`, `CLAUDE.md`), it also says which lines are missing, so they are merged by hand.
- After copying, it lists each `<placeholder>` in the added files, with its line. A placeholder is `<text>` on one line, at least two characters, not starting with `<!` or `</`. `docs/STANDARD.md` is a verbatim copy and not scanned.
- `--dry-run` writes nothing. `--json` prints `{repo, dryRun, added, skipped: [{path, reason, missing?}], placeholders: [{path, line, text}]}`.
- Exit 0 on success, 1 on bad arguments or a refused path, 2 when `repo-dir` isn't a folder.
- It doesn't run git or make branches; the caller does.

### Security

- It only writes inside `repo-dir`, resolved with `realpath`. Every target goes through the same `inside()` check as `check-standard.mjs`; a path outside is refused with exit 1.
- It never writes through a symlink: the target and each folder between it and the repository are checked with `lstat`, and a symlink anywhere is skipped with a reason. Workflow files are only read if they are regular files.
- It never overwrites: files are written with the `wx` flag, so a file created in the meantime makes it fail rather than replace it.
- It copies only files from this repository that the manifest names. No shell, no network, no dependencies, Node 18+ built-ins.
- It refuses to run on the standard itself (this checkout, or any folder with `standard.manifest.json`).

## Files expected to change

- `scripts/adopt.mjs`, `scripts/adopt.test.mjs`
- `README.md`, `AGENTS.md`, `CHANGELOG.md`, `docs/README.md`, this plan and its change note

## Verification

`node --test scripts/ && node scripts/check-standard.mjs .`. Tests in temp folders: an empty folder gets every file and passes the check once `README.md` and the verify command are filled in; an existing `AGENTS.md` is unchanged byte for byte; `--dry-run` writes nothing; a symlink is not followed; no workflow is added when one calls the shared check; the `--json` shape. Then a dry run on an empty folder and on a clone of this repository.

## Open questions

None.
