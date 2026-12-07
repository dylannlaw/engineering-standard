# Optional records field in standard.json

## Summary

`standard.json` can now set `records` to `docs` (the default) or `none`, to say where agents keep plans and change notes. The check fails on any other value.

## Why

Agent tooling, such as Dylan's agent plugin (devkit), needs to know whether to write plans and change notes to `docs/`. A repository that follows the standard keeps them there by default, but had no way to opt out. Plan: [records-field](../plans/records-field.md).

## Design

An optional field with a default, so repositories that already adopted the standard need no edit. A required field would have broken them; no field would leave no way to opt out. `none` means the records stay out of the repository and the change note goes in the pull request description. `STANDARD.md` and `templates/standard.json` are unchanged.

## Files

- `standard.schema.json`: adds `records`.
- `scripts/check-standard.mjs`: fails when `records` is not `docs` or `none`.
- `scripts/check-standard.test.mjs`: tests for `docs`, `none`, absent and an invalid value.
- `README.md`: the `standard.json` bullet mentions `records`, and a new `standard.json` section describes every field, with an example.
- `CHANGELOG.md`, `docs/README.md`, `docs/plans/records-field.md`: records.

## Docs updated

`README.md` (the `standard.json` bullet and a new section on every field), `CHANGELOG.md`, the docs index. The templates need no change: the default is `docs`.

## Verified / not verified

- ✅ The tests pass (10 of 10) and `node scripts/check-standard.mjs .` passes. The schema parses as JSON.
- ❌ On Node 22, `node --test scripts/` fails with "Cannot find module" before any test runs, with or without this change. `node --test scripts/*.test.mjs` and plain `node --test` run them.
- ❌ Not run against a real repository that follows the standard, and no agent tooling reads `records` yet.

## Follow-ups

- Release as 1.1.0; the owner moves `v1` after review.
- Agent tooling reads `records`.
- Make the verify command work on Node 22 and later (`node --test` with a file pattern), in `AGENTS.md` and `ci.yml`.
