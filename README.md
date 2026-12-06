# engineering-standard

One shared engineering standard for all of Dylan's repositories, public and private: how a change goes from request to merged pull request, for people and for AI agents (Claude Code, Codex, Gemini, Grok or any other).

- [`STANDARD.md`](STANDARD.md): the process. Every repository keeps a verbatim copy in `docs/STANDARD.md`.
- [`templates/`](templates): starting files for a repository adopting it. Anything marked `<like this>` must be rewritten for the repository.
- [`scripts/check-standard.mjs`](scripts/check-standard.mjs): checks a repository against [`standard.manifest.json`](standard.manifest.json). Node 18+, no dependencies.
- [`.github/workflows/standard-check.yml`](.github/workflows/standard-check.yml): the reusable workflow every repository calls, so they all run the same check.
- [`standard.schema.json`](standard.schema.json): the format of each repository's `standard.json`.

## How a repository follows it

- **`docs/STANDARD.md`**: the shared process, copied verbatim. Don't edit it in the repository.
- **`AGENTS.md`**: says to read `docs/STANDARD.md` first, then holds only what is specific to that repository (what it is, source-of-truth docs, stack rules, verify command, docs it keeps, release rules). It wins where it differs from the standard.
- **`CLAUDE.md`**: `@AGENTS.md` and `@docs/STANDARD.md`, so Claude Code loads both.
- **`standard.json`**: the verify command and the sensitive paths.
- **CI**: a job that calls the shared workflow.

## Adopt it in a repository

```sh
git clone --depth 1 --branch v1 https://github.com/dylannlaw/engineering-standard /tmp/engineering-standard
node /tmp/engineering-standard/scripts/check-standard.mjs . --sync   # copies docs/STANDARD.md, then lists the gaps
```

Fill the gaps from `templates/`, merging into files that already exist rather than replacing them. Then add the CI job from [`templates/.github/workflows/standard.yml`](templates/.github/workflows/standard.yml), with `warn-only: true` until the repository passes:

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
