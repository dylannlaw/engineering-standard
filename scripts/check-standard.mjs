#!/usr/bin/env node
// Checks a repository against standard.manifest.json. No dependencies; Node 18+.
// Usage: node scripts/check-standard.mjs [repo-dir] [--json] [--sync]
//   --sync  write the standard's copied files (docs/STANDARD.md) into the repository first.
// Exit code: 0 when every required item passes, 1 otherwise. Recommended items only warn.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const manifest = JSON.parse(fs.readFileSync(path.join(here, '..', 'standard.manifest.json'), 'utf8'));
const args = process.argv.slice(2);
const asJson = args.includes('--json');
const sync = args.includes('--sync');
const repo = path.resolve(args.find((a) => !a.startsWith('--')) ?? '.');
const standardRoot = path.resolve(here, '..');
const isStandardItself = repo === standardRoot;
const fromStandard = (p) => fs.readFileSync(path.join(standardRoot, p), 'utf8');

// Only ever writes inside the repository, to a path named in the manifest.
const inside = (p) => {
  const target = path.resolve(repo, p);
  if (!target.startsWith(repo + path.sep)) throw new Error(`refusing to write outside the repository: ${p}`);
  return target;
};
if (sync) {
  for (const entry of manifest.required.filter((e) => e.copyOf)) {
    const target = inside(entry.path);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, fromStandard(entry.copyOf));
    if (!asJson) console.log(`synced  ${entry.path}`);
  }
}

const results = [];
const add = (level, item, ok, detail = '') => results.push({ level, item, ok, detail });

const read = (p) => {
  try { return fs.readFileSync(path.join(repo, p), 'utf8'); } catch { return null; }
};

for (const [level, list] of [['required', manifest.required], ['recommended', manifest.recommended ?? []]]) {
  for (const entry of list) {
    const text = read(entry.path);
    const alsoRequired = level === 'recommended' && manifest.required.some((r) => r.path === entry.path);
    if (text === null && alsoRequired) continue; // already reported as required
    if (isStandardItself && (entry.copyOf || entry.contains === '@docs/STANDARD.md')) continue; // the standard holds the original
    if (text === null) {
      const how = entry.copyOf ? `missing; copy it with --sync` : entry.template ? `missing; template: ${entry.template}` : 'missing';
      add(level, entry.path, false, how);
    } else if (entry.copyOf) {
      add(level, entry.path, true);
      const same = text === fromStandard(entry.copyOf);
      add('recommended', `${entry.path}: matches this version of the standard`, same, same ? '' : 'out of date or edited; update it with --sync');
    } else if (entry.contains && !text.includes(entry.contains)) {
      add(level, entry.path, false, `should contain "${entry.contains}"`);
    } else {
      add(level, entry.path, true);
    }
  }
}

// standard.json must parse and name a verify command.
const std = read('standard.json');
if (std !== null) {
  try {
    const parsed = JSON.parse(std);
    const verify = parsed?.commands?.verify;
    const ok = typeof verify === 'string' && verify.trim() !== '' && !verify.includes('<');
    add('required', 'standard.json: commands.verify', ok, ok ? verify : 'set it to the one command that runs everything CI runs');
    if (parsed.sensitivePaths !== undefined && !Array.isArray(parsed.sensitivePaths)) {
      add('required', 'standard.json: sensitivePaths', false, 'must be an array of paths');
    }
    if (parsed.records !== undefined && parsed.records !== 'docs' && parsed.records !== 'none') {
      add('required', 'standard.json: records', false, 'must be "docs" or "none"');
    }
  } catch (e) {
    add('required', 'standard.json', false, `invalid JSON: ${e.message}`);
  }
}

// Every workflow declares the hardening keys.
const wfDir = path.join(repo, '.github', 'workflows');
const workflows = fs.existsSync(wfDir) ? fs.readdirSync(wfDir).filter((f) => /\.ya?ml$/.test(f)) : [];
if (workflows.length === 0) add('required', '.github/workflows', false, 'no CI workflows found');
for (const wf of workflows) {
  const text = fs.readFileSync(path.join(wfDir, wf), 'utf8');
  // A reusable workflow (only on: workflow_call) inherits concurrency from its caller.
  const reusableOnly = /\bworkflow_call\b/.test(text) && !/\b(pull_request|push|schedule|workflow_dispatch)\b/.test(text);
  for (const key of manifest.workflows.require) {
    if (reusableOnly && key === 'concurrency:') continue;
    const ok = new RegExp(`^\\s*${key}`, 'm').test(text);
    add('required', `.github/workflows/${wf}: ${key.replace(':', '')}`, ok, ok ? '' : `add a top-level ${key} block`);
  }
}

// The repository runs the shared check, not a copy of its own.
if (manifest.workflows.callsShared && !isStandardItself) {
  const calls = workflows.some((wf) => fs.readFileSync(path.join(wfDir, wf), 'utf8').includes(manifest.workflows.callsShared));
  add('recommended', '.github/workflows: calls the shared standard check', calls, calls ? '' : `add a job that uses ${manifest.workflows.callsShared}@v1 (template: templates/.github/workflows/standard.yml)`);
}

const failed = results.filter((r) => r.level === 'required' && !r.ok);
const warned = results.filter((r) => r.level === 'recommended' && !r.ok);

if (asJson) {
  console.log(JSON.stringify({ repo, ok: failed.length === 0, results }, null, 2));
} else {
  console.log(`Standard check: ${repo}\n`);
  for (const r of results) {
    const mark = r.ok ? 'ok  ' : r.level === 'required' ? 'FAIL' : 'warn';
    console.log(`${mark}  ${r.item}${r.detail ? `  (${r.detail})` : ''}`);
  }
  console.log(`\n${failed.length} failing, ${warned.length} warnings, ${results.length} checks.`);
}
process.exit(failed.length === 0 ? 0 : 1);
