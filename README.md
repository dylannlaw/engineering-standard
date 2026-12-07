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
- **`standard.json`**: the verify command, the sensitive paths, and optionally `records`: where agents keep plans and change notes (`docs` by default, or `none` to keep them out of the repository).
- **CI**: a job that calls the shared workflow.

## standard.json

Each repository keeps a `standard.json` at its root. Its format is [`standard.schema.json`](standard.schema.json). No other top-level fields are allowed.

| Field | Required | Type and values | Read by | What it is for |
|---|---|---|---|---|
| `$schema` | optional | string: the schema URL | editors | Completion and validation while you edit the file. |
| `standard` | yes | string, such as `"1"` | people and agents | The major version of the standard the repository follows. The check does not read it. |
| `commands` | yes | object | see below | The repository's commands, so agents and people don't have to guess them. |
| `commands.verify` | yes | string | the check, agents, the PR template | One command that runs everything CI runs. The check fails if it is missing, empty or still a `<placeholder>`. |
| `commands.build` | optional | string | agents | How to build the project. |
| `commands.uiCheck` | optional | string: a command or plain instructions | agents | How to look at a UI change, since tests don't prove a screen looks right. |
| `commands.formatFile` | optional | array of strings, at least one | agent tooling | A formatter run on each file an agent edits. The file path is added as the last argument. |
| `commands.formatExtensions` | optional | array of strings that start with `.` | agent tooling | Which files `formatFile` runs on, such as `.ts`. |
| `commands.<other>` | optional | string | people and agents | Any other named command, such as `test` or `lint`. |
| `sensitivePaths` | optional | array of paths | agents, the PR template | Paths that always get the planned lane and a review of the whole diff. The check fails if it is not an array. |
| `records` | optional | `"docs"` (default) or `"none"` | the check, agents | Where agents keep plans and change notes. `docs`: in `docs/plans/` and `docs/changes/`, committed. `none`: kept out of the repository; the change note goes in the pull request description. The check fails on any other value. |

An example:

```json
{
  "$schema": "https://raw.githubusercontent.com/dylannlaw/engineering-standard/v1/standard.schema.json",
  "standard": "1",
  "commands": {
    "verify": "npm run lint && npm test",
    "build": "npm run build",
    "uiCheck": "npm run dev, then open the changed page",
    "formatFile": ["npx", "prettier", "--write"],
    "formatExtensions": [".ts", ".tsx"]
  },
  "sensitivePaths": ["src/auth/", ".github/workflows/"],
  "records": "docs"
}
```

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
