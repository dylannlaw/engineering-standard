# Changelog

Repositories call the reusable workflow at the major tag (`@v1`). A breaking change to `standard.manifest.json`, `standard.schema.json` or the copied `STANDARD.md` contract is a new major version, and the old tag keeps working.

## Unreleased

- New: `scripts/adopt.mjs` copies the standard's missing files into a new or existing repository (`--dry-run`, `--json`) and lists the `<placeholders>` left to fill. It never overwrites a file. The README's adopt steps use it.
- New optional `records` field in `standard.json`: `docs` (the default) keeps plans and change notes in `docs/`; `none` keeps them out of the repository, and the change note goes in the pull request description. The check fails on any other value. Not breaking: repositories that already adopted the standard need no change. This becomes 1.1.0 when released; the owner moves `v1` after review.
- The tests run with `node --test "scripts/*.test.mjs"` (in `standard.json`, CI and `AGENTS.md`). `node --test scripts/` fails on Node 22 and later before any test runs.
- The `standard.yml` template has `workflow_dispatch:`, so a failed run can be started by hand. Repositories that already adopted it can add the line. The `v1` tag is annotated; major tags are created that way.

## 1.0.0 (2026-12-06)

- First public version, moved from the private `dylannlaw/agent-skills` (devkit 1.2.0): `STANDARD.md`, the templates, `standard.manifest.json`, `standard.schema.json`, `scripts/check-standard.mjs` and the reusable `standard-check.yml`.
- New: each repository keeps a verbatim copy of the standard in `docs/STANDARD.md`, and its `AGENTS.md` holds only what is specific to it. `--sync` writes the copy; the check warns when it is out of date.
- New: the check warns when a repository doesn't call the shared workflow, so a local copy of the check is visible.
- New rule in `STANDARD.md`: install the latest stable version of a package, library, tool, runtime or action (runtimes on the newest LTS line, such as Node 26, set in one place CI reads), looked up in the registry; the newest compatible version, with the reason in the change note, when the latest doesn't fit.
- Removed from the required files: `docs/WORKFLOW.md` (the flow is now in `STANDARD.md`). Repositories may keep their own.
- Removed from the templates: `.claude/settings.json`, which belongs to the private plugin.
