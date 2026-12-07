# engineering-standard

One shared engineering standard for all of Dylan's repositories, public and private: how a change goes from request to merged pull request, for people and for AI agents (Claude Code, Codex, Gemini, Grok or any other).

- [`STANDARD.md`](STANDARD.md): the process. Every repository keeps a verbatim copy in `docs/STANDARD.md`.
- [`templates/`](templates): starting files for a repository adopting it. Anything marked `<like this>` must be rewritten for the repository.
- [`scripts/check-standard.mjs`](scripts/check-standard.mjs): checks a repository against [`standard.manifest.json`](standard.manifest.json). Node 18+, no dependencies.
- [`scripts/adopt.mjs`](scripts/adopt.mjs): copies the files a repository is missing from `templates/`, and never changes one it already has. Node 18+, no dependencies.
- [`.github/workflows/standard-check.yml`](.github/workflows/standard-check.yml): the reusable workflow every repository calls, so they all run the same check.
- [`standard.schema.json`](standard.schema.json): the format of each repository's `standard.json`.

## How a repository follows it

- **`docs/STANDARD.md`**: the shared process, copied verbatim. Don't edit it in the repository.
- **`AGENTS.md`**: says to read `docs/STANDARD.md` first, then holds only what is specific to that repository (what it is, source-of-truth docs, stack rules, verify command, docs it keeps, release rules). It wins where it differs from the standard.
- **`CLAUDE.md`**: `@AGENTS.md` and `@docs/STANDARD.md`, so Claude Code loads both.
- **`standard.json`**: the verify command and the sensitive paths.
- **CI**: a job that calls the shared workflow.

## Adopt it in a repository

It works the same for a new repository and for one that already has files. On a branch, from the repository's root:

```sh
git clone --depth 1 --branch v1 https://github.com/dylannlaw/engineering-standard /tmp/engineering-standard
node /tmp/engineering-standard/scripts/adopt.mjs . --dry-run   # lists what it would add; writes nothing
node /tmp/engineering-standard/scripts/adopt.mjs .             # adds the missing files
node /tmp/engineering-standard/scripts/check-standard.mjs .    # lists what is still missing
```

`adopt.mjs` copies each missing file from `templates/`, `docs/STANDARD.md`, and the CI job unless a workflow already calls the shared check. It never overwrites a file: one that exists is listed as `skip`, and an `AGENTS.md` or `CLAUDE.md` that lacks the line pointing at the standard is flagged so you merge it by hand. Then:

1. Fill every `<placeholder>` it lists (file and line), and write `README.md` if there is none.
2. Run `check-standard.mjs` until it passes. Both scripts take `--json` for an agent.

An agent command (for example devkit's `/adopt`) can run these steps for you. The CI job from [`templates/.github/workflows/standard.yml`](templates/.github/workflows/standard.yml) starts with `warn-only: true`; remove it once the repository passes:

```yaml
jobs:
  standard:
    uses: dylannlaw/engineering-standard/.github/workflows/standard-check.yml@v1
    with:
      warn-only: true
```

## Keep it consistent

- Repositories call the workflow at `@v1`, so a fix to the check reaches all of them at once.
- When `STANDARD.md` changes, the check warns in each repository until its copy is updated with `--sync`.
- A breaking change is `v2`; `v1` keeps working until each repository moves.

## Working on this repository

See [`AGENTS.md`](AGENTS.md).
