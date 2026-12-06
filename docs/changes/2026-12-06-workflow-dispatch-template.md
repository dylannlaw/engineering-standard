# workflow_dispatch in the workflow template

## Summary

The `standard.yml` template now has `workflow_dispatch:`, so a failed `Standard` run can be restarted by hand. `AGENTS.md` now says major tags are annotated.

## Why

After the `v1` tag was lightweight, every caller's run failed at startup (0s, no jobs). GitHub does not allow a run like that to be re-run, and the workflows had no manual trigger, so each repository needed an empty commit. Plan: [workflow-dispatch-template](../plans/workflow-dispatch-template.md).

## Design

One line in the template. Recreating `v1` as an annotated tag on the same commit fixed the startup failure (tested in a private repository: 0s failures became 13s passes). I don't know why GitHub rejected the lightweight tag, so the rule is stated as what worked.

## Files

- `templates/.github/workflows/standard.yml`: adds `workflow_dispatch:`.
- `AGENTS.md`: major tags are annotated.
- `CHANGELOG.md`, `docs/README.md`, `docs/plans/workflow-dispatch-template.md`: records.

## Docs updated

`CHANGELOG.md`, `AGENTS.md`, the docs index. `README.md` only links to the template, so it needed no change.

## Verified / not verified

- ✅ `node --test scripts/` and `node scripts/check-standard.mjs .` pass.
- ❌ Not run in a real repository: adopters add `workflow_dispatch:` themselves, and I did not add it to any.

## Follow-ups

Repositories that adopted the template can add `workflow_dispatch:` under `on:` in `.github/workflows/standard.yml`.
