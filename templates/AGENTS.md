# Working on <project>

This file is the working agreement for anyone changing this repository, human or AI agent. (`CLAUDE.md` just points here.)

<One paragraph: what the project is, its stack, and where it runs. Link README.md and any product or design source of truth.>

**Read [`docs/STANDARD.md`](docs/STANDARD.md) first.** It is the shared engineering standard (from [dylannlaw/engineering-standard](https://github.com/dylannlaw/engineering-standard)): read the history, triage, plan, build, verify, document, record, pull request. This file only adds what is specific to this repository, and wins where the two differ. Commands and sensitive paths are in [`standard.json`](standard.json).

<Delete any section below that has nothing specific to add. Don't repeat the standard.>

## Source of truth

- <The product or design docs to read after docs/README.md, if any.>

## What needs a plan here

<What counts as more than a small fix in this repository: a new screen, a schema change, ...>

## Rules for this repository

- <Stack rule: where content, tokens, translations, settings live.>
- <Schema and migration rules.>
- <Security rules: what is untrusted input here, what runs with privileges, what is secret.>

## Verify

```sh
<verify command, the same one as commands.verify in standard.json>
```

- **Logic:** <where tests live and what they may not depend on>.
- **UI:** <how to look at the change>.

## Docs to keep current

- <Docs besides README.md, and when each changes.>

## Releases

<Only if releasing is unusual here: version bumps, tags, what a merge deploys.>
