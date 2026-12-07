# Plan: run the tests with a glob

Status: **approved and implemented** ([change note](../changes/2026-12-07-node-test-glob.md))

## Goal

The verify command and CI run the tests again. `node --test scripts/` fails on Node 22 and later with "Cannot find module .../scripts" before any test runs, because newer Node reads the argument as a file or glob, not a folder. CI runs it on Node 26.

## Options considered

| Option | Why / why not |
|---|---|
| `node --test "scripts/*.test.mjs"` (picked) | Node's test runner expands the glob itself (Node 21 and later), so it works the same in every shell. Quoted so the shell doesn't expand it first. |
| `node --test` with no argument | Finds the tests by its default pattern, but would also pick up test files added anywhere later. Less explicit. |
| Pin CI to an older Node | Goes against the rule to use the newest LTS, and the command still fails for anyone on a current Node. |

## Design

The same command in the three places that hold it: `standard.json` (`commands.verify`), `.github/workflows/ci.yml` and `AGENTS.md`. Running the tests now needs Node 21 or later; the scripts themselves still run on Node 18.

## Files expected to change

- `standard.json`, `.github/workflows/ci.yml`, `AGENTS.md`
- `CHANGELOG.md`, `docs/README.md`, this plan and its change note

## Verification

Run `commands.verify` from `standard.json` through a shell on Node 22, and check the CI run on the pull request (Node 26).
