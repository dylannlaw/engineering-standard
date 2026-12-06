# Plan: workflow_dispatch in the workflow template

Status: **approved and implemented** ([change note](../changes/2026-12-06-workflow-dispatch-template.md))

## Goal

A repository that adopts the standard can start its `Standard` run by hand. A run that fails at startup cannot be re-run, so without a manual trigger the only way to get a fresh run is an empty commit.

## Options considered

| Option | Why / why not |
|---|---|
| Add `workflow_dispatch:` to `templates/.github/workflows/standard.yml` (picked) | One line, no new permissions, new adopters get it. |
| Leave it out and push empty commits when needed | Pushes to default branches each time. |
| Add it to `standard-check.yml` | Not needed: `workflow_dispatch` belongs to the caller, not the reusable workflow. |

## Design

The template's `on:` gains `workflow_dispatch:`. Nothing else changes: the job, permissions and `warn-only` are as before. Repositories that already adopted the template add the one line themselves; nothing breaks if they don't.

Also record the cause of the `@v1` startup failure: a lightweight `v1` tag made every caller fail in 0s, and recreating it as an annotated tag fixed it. `AGENTS.md` now says major tags are annotated.

## Files expected to change

- `templates/.github/workflows/standard.yml`
- `AGENTS.md`, `CHANGELOG.md`, `docs/README.md`, this plan and its change note

## Verification

`node --test scripts/ && node scripts/check-standard.mjs .`, and the YAML still parses.

## Open questions

None.
