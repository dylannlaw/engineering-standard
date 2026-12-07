# Plan: optional records field in standard.json

Status: **approved and implemented** ([change note](../changes/2026-12-07-records-field.md))

## Goal

A repository can say in `standard.json` where agents keep plans and change notes. Agent tooling, such as Dylan's agent plugin (devkit), reads `records` to decide whether to write them to `docs/`. A repository with a `standard.json` keeps them in `docs/` by default; `none` is the opt-out.

## Options considered

| Option | Why / why not |
|---|---|
| An optional `records` field with `docs` as the default (picked) | Adopted repositories need no edit, and a repository can still opt out. |
| A required `records` field | Would break every repository that already adopted the standard. |
| No field | A repository following the standard could not opt out of keeping records in `docs/`. |

## Design

`standard.schema.json` gains `records`: a string, `docs` or `none`, default `docs`. It is not required, and `additionalProperties` stays false.

- `docs`: plans in `docs/plans/` and change notes in `docs/changes/`, committed. This is what `STANDARD.md` already says.
- `none`: kept out of the repository; the change note goes in the pull request description.

The check fails when `records` is set to anything else, in the same way it checks `sensitivePaths`. `STANDARD.md` and `templates/standard.json` don't change: the default is already `docs`.

## Files expected to change

- `standard.schema.json`
- `scripts/check-standard.mjs`, `scripts/check-standard.test.mjs`
- `README.md`, `CHANGELOG.md`, `docs/README.md`, this plan and its change note

## Verification

`node --test scripts/ && node scripts/check-standard.mjs .`, with tests for `docs`, `none`, an absent field and an invalid value. The schema still parses as JSON.

## Open questions

None.
