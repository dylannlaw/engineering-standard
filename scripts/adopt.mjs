#!/usr/bin/env node
// Copies the standard's missing files into a repository. No dependencies; Node 18+.
// Usage: node scripts/adopt.mjs [repo-dir] [--dry-run] [--json]
//   --dry-run  write nothing; print what would be added.
//   --json     print {repo, dryRun, added, skipped, placeholders} instead of text.
// It never changes a file that exists, only writes inside repo-dir, and never writes through a symlink.
// It doesn't run git: branches and commits are the caller's job.
// Exit code: 0 on success, 1 on bad arguments or a refused path, 2 when repo-dir is not a directory.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const standardRoot = path.resolve(here, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(standardRoot, 'standard.manifest.json'), 'utf8'));
const fromStandard = (p) => fs.readFileSync(path.join(standardRoot, p), 'utf8');

const usage = 'usage: node scripts/adopt.mjs [repo-dir] [--dry-run] [--json]';
const fail = (code, message) => {
  console.error(message);
  process.exit(code);
};

const args = process.argv.slice(2);
const flags = args.filter((a) => a.startsWith('--'));
const positional = args.filter((a) => !a.startsWith('--'));
const unknown = flags.filter((f) => f !== '--dry-run' && f !== '--json');
if (unknown.length > 0 || positional.length > 1) fail(1, `${unknown.length ? `unknown option: ${unknown[0]}` : 'only one repo-dir'}\n${usage}`);
const dryRun = flags.includes('--dry-run');
const asJson = flags.includes('--json');

let repo = path.resolve(positional[0] ?? '.');
if (!fs.existsSync(repo) || !fs.statSync(repo).isDirectory()) fail(2, `not a directory: ${repo}`);
repo = fs.realpathSync(repo);
if (repo === fs.realpathSync(standardRoot) || fs.existsSync(path.join(repo, 'standard.manifest.json'))) {
  fail(1, `refusing to adopt the standard into the standard itself: ${repo}`);
}

// Only ever writes inside the repository, to a path named in the manifest.
const inside = (p) => {
  const target = path.resolve(repo, p);
  if (!target.startsWith(repo + path.sep)) fail(1, `refusing to write outside the repository: ${p}`);
  return target;
};

// Why a target can't be written, or null when it is free. Checks the target and every folder
// between it and the repository with lstat, so a symlink anywhere on the way is never followed.
function blocked(rel) {
  const target = inside(rel);
  const parts = path.relative(repo, target).split(path.sep);
  let at = repo;
  for (const [i, part] of parts.entries()) {
    at = path.join(at, part);
    let st;
    try { st = fs.lstatSync(at); } catch { return null; } // missing from here down
    const shown = parts.slice(0, i + 1).join('/');
    if (st.isSymbolicLink()) return `symlink at ${shown}; not followed`;
    if (i === parts.length - 1) return 'exists';
    if (!st.isDirectory()) return `${shown} is not a folder`;
  }
  return null;
}

// Every manifest path once, with what it should contain and where its content comes from.
const entries = new Map();
for (const entry of [...manifest.required, ...(manifest.recommended ?? [])]) {
  const e = entries.get(entry.path) ?? { path: entry.path, contains: [] };
  if (entry.contains) e.contains.push(entry.contains);
  e.source ??= entry.template ?? entry.copyOf;
  if (entry.copyOf) e.verbatim = true; // a copy of the standard: never edited, so not scanned
  entries.set(entry.path, e);
}

// The CI job, unless a workflow already calls the shared check.
const wfRel = '.github/workflows';
const workflowCallsShared = () => {
  if (blocked(wfRel) !== 'exists') return false;
  const dir = inside(wfRel);
  return fs.readdirSync(dir).filter((f) => /\.ya?ml$/.test(f)).some((f) => {
    const file = path.join(dir, f);
    return fs.lstatSync(file).isFile() && fs.readFileSync(file, 'utf8').includes(manifest.workflows.callsShared);
  });
};
const workflow = { path: `${wfRel}/standard.yml`, contains: [], source: 'templates/.github/workflows/standard.yml' };

const added = [];
const skipped = [];
const placeholders = [];

// A placeholder is <text> on one line, at least two characters, not an HTML comment or closing tag.
// So <project> and <one command that runs everything CI runs> count; <!-- note --> doesn't.
// Only added templates are scanned, not docs/STANDARD.md, whose <examples> stay as they are.
const placeholder = /<(?![!/])[^<>\n]{2,}>/g;
const scan = (rel, text) => text.split('\n').forEach((line, i) => {
  for (const m of line.matchAll(placeholder)) placeholders.push({ path: rel, line: i + 1, text: m[0] });
});

for (const e of [...entries.values(), workflow]) {
  const why = blocked(e.path);
  if (why === 'exists') {
    const text = fs.readFileSync(inside(e.path), 'utf8');
    const missing = e.contains.filter((c) => !text.includes(c));
    skipped.push(missing.length ? { path: e.path, reason: 'exists', missing } : { path: e.path, reason: 'exists' });
  } else if (why) {
    skipped.push({ path: e.path, reason: why });
  } else if (!e.source) {
    skipped.push({ path: e.path, reason: 'missing; no template, write it by hand' });
  } else if (e === workflow && workflowCallsShared()) {
    skipped.push({ path: e.path, reason: 'a workflow already calls the shared check' });
  } else {
    const text = fromStandard(e.source);
    if (!dryRun) {
      const target = inside(e.path);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, text, { flag: 'wx' }); // wx: fails rather than overwrite
    }
    added.push(e.path);
    if (!e.verbatim) scan(e.path, text);
  }
}

if (asJson) {
  console.log(JSON.stringify({ repo, dryRun, added, skipped, placeholders }, null, 2));
} else {
  console.log(`Adopt the standard: ${repo}${dryRun ? '  (dry run, nothing written)' : ''}\n`);
  for (const p of added) console.log(`add   ${p}`);
  for (const s of skipped) {
    const merge = s.missing ? `; should contain ${s.missing.map((m) => `"${m}"`).join(' and ')}, merge by hand` : '';
    console.log(`skip  ${s.path}  (${s.reason}${merge})`);
  }
  if (placeholders.length) {
    console.log('\nPlaceholders to fill:');
    for (const p of placeholders) console.log(`  ${p.path}:${p.line}  ${p.text}`);
  }
  console.log(`\n${added.length} ${dryRun ? 'to add' : 'added'}, ${skipped.length} skipped, ${placeholders.length} placeholders.`);
}
