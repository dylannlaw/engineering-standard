# Run the tests with a glob

## Summary

The test command is now `node --test "scripts/*.test.mjs"` instead of `node --test scripts/`, in `standard.json`, CI and `AGENTS.md`.

## Why

On Node 22 and later, `node --test scripts/` fails before any test runs ("Cannot find module .../scripts"). CI runs on Node 26, so the tests weren't running there either. Found while building the `records` field and `adopt.mjs`. Plan: [node-test-glob](../plans/node-test-glob.md).

## Design

Node's test runner expands the quoted glob itself (Node 21 and later), so the command behaves the same in every shell. Not picked: a bare `node --test`, which would also pick up test files added anywhere later, and pinning an older Node in CI.

## Files

- `standard.json`: `commands.verify`.
- `.github/workflows/ci.yml`: the test step.
- `AGENTS.md`: the Verify block.
- `CHANGELOG.md`, `docs/README.md`, the plan: records.

## Docs updated

`AGENTS.md`, `CHANGELOG.md`, the docs index. `README.md` doesn't show the test command.

## Verified / not verified

- ✅ On Node 22: `node --test scripts/` fails (1 test, "Cannot find module"); the new command runs 8 tests and they pass, and `check-standard.mjs .` gives 0 failing. The full `commands.verify` passes when run through `sh`.
- ❌ Node 26 is checked only by the CI run on the pull request.
- Older notes that say `node --test scripts/` passed were run on an older Node; they are left as they are.

## Follow-ups

- The open branches for the `records` field and `adopt.mjs` use the same command in their notes; no change needed there, since their tests are picked up by the glob.
