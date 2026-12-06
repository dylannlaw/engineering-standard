# First public version

## Summary

The shared engineering standard moves out of the private `agent-skills` repository into this public one, so public and private repositories can all call the same check and read the same process.

## Why

A public repository can't call a workflow in a private one, and copies of the check in each repository drift. Dylan wants every repository to refer to one public source and to keep only its own specifics in its `AGENTS.md`.

## Design

- **`STANDARD.md`** holds the full shared process, generalised from the `AGENTS.md` files of MacAwake, homebridge-daikin-air-purifier, monee and landing-page, which had each repeated it with small differences.
- **A verbatim copy in each repository** (`docs/STANDARD.md`) rather than a link, so agents without web access still read it and `CLAUDE.md` can import it. The check warns (doesn't fail) when the copy is out of date, so a change here doesn't break every repository's CI at once; `--sync` updates it.
- **The check warns when a repository doesn't call the shared workflow**, so a local copy of the check stands out.
- Options not picked: a link only (agents may not follow it); a git submodule (awkward in CI and for contributors); copying the script into each repository (drifts).
- **Latest versions:** a new rule that added or upgraded dependencies use the latest stable release, checked in the registry rather than remembered, with the newest compatible version (and the reason) as the fallback. Runtimes use their newest LTS line (Node 26 today), set in one file that CI reads, as landing-page already does with `engines.node`. Dylan asked for it so agents stop installing stale versions.
- `docs/WORKFLOW.md` is no longer required: the flow is in `STANDARD.md`.
- `.claude/settings.json` left out of the templates: it points at the private plugin and would reveal its repository's name in public repositories.

## Files

- `STANDARD.md`, `README.md`, `AGENTS.md`, `CLAUDE.md`, `SECURITY.md`, `CHANGELOG.md`, `standard.json`.
- `standard.manifest.json`, `standard.schema.json`, `scripts/check-standard.mjs`, `scripts/check-standard.test.mjs`.
- `.github/workflows/standard-check.yml` (reusable), `.github/workflows/ci.yml`, `.github/` templates.
- `templates/`.

## Docs updated

All new.

## Verified / not verified

- ✅ `node --test scripts/`: 8 tests (empty folder, adopted from templates with `--sync`, edited copy warns, AGENTS.md without the standard fails, own check warns, workflow hardening, placeholder verify, this repository).
- ✅ `node scripts/check-standard.mjs .`: 0 failing.
- ❌ The reusable workflow has not run from another repository; it can't until `v1` exists.
- ❌ Not yet run against MacAwake, homebridge-daikin-air-purifier, monee or landing-page.

## Follow-ups

- Tag `v1.0.0` and `v1` after merge; the repositories' standard jobs fail to resolve `@v1` until then.
- `scripts/adopt.mjs` (copy missing templates without overwriting), from the plan.
