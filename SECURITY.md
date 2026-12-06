# Security policy

## Reporting a problem

Please **don't open a public issue** for a security problem. Report it privately instead:
[open a security advisory](https://github.com/dylannlaw/engineering-standard/security/advisories/new) on GitHub.

Include what you found and how to reproduce it. You'll get a reply as soon as the maintainer can, and a fix will be released before the details are made public.

## What's in scope

- `.github/workflows/standard-check.yml`: a reusable workflow that runs in other repositories' CI. It must keep `contents: read`, take no secrets, and pass no input to a shell unquoted.
- `scripts/check-standard.mjs`: runs in those repositories. It reads only inside the repository it checks, and `--sync` writes only the files the manifest names, inside that repository.
- Moving the `v1` tag changes what every calling repository runs, so it only ever points at a reviewed commit on `main`.

## Supported versions

Only the newest `v1` gets fixes.
