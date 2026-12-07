# Working on engineering-standard

This file is the working agreement for anyone changing this repository, human or AI agent. (`CLAUDE.md` just points here.)

This repository **is** the shared standard: [`STANDARD.md`](STANDARD.md) is the original that other repositories copy to `docs/STANDARD.md`. Follow it for every change here. This file only adds what is specific to this repository.

Every change here runs in other repositories, so treat all of it as sensitive: every change is in the planned lane and needs a plan in `docs/plans/`, except typo fixes.

## Rules for this repository

- **Agent-neutral and private-free.** Nothing here may need a particular agent, plugin or private repository. It is public: no personal data, no links to private repositories.
- **No dependencies.** Scripts use Node 18+ built-ins only.
- **The workflow stays safe to call:** `permissions: contents: read`, no secrets, no input passed to a shell unquoted, actions pinned to a major version that Dependabot keeps current.
- **The scripts stay inside the repository they work on.** `check-standard.mjs` only reads there, and `--sync` only writes the files the manifest names. `adopt.mjs` only writes files that are missing, inside it, never through a symlink, and never overwrites one.
- **Templates are starting points.** Anything a repository must rewrite is marked `<like this>`.
- **Versioning:** `CHANGELOG.md` gets an entry for every change. A breaking change to the manifest, the schema or what `STANDARD.md` requires is a new major version (`v2`); move `v1` only to a reviewed, non-breaking commit on `main`. Create major tags as annotated tags: a lightweight `v1` made every caller fail at startup.

## Verify

```sh
node --test "scripts/*.test.mjs" && node scripts/check-standard.mjs .
```

Then run the check against a real repository that follows the standard, with and without `--sync`, and say in the change note which one.

## Docs to keep current

- **`README.md`**: what is here and how to adopt it.
- **`CHANGELOG.md`**: every change.
- **The templates**, when `STANDARD.md` or the manifest changes. Say in the change note what each repository needs to do.
