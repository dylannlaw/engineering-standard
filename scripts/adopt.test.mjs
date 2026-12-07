// Tests for adopt.mjs. Run with: node --test scripts/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const adopt = path.join(root, 'scripts', 'adopt.mjs');
const check = path.join(root, 'scripts', 'check-standard.mjs');

function run(script, ...args) {
  try {
    return { code: 0, out: execFileSync(process.execPath, [script, ...args], { encoding: 'utf8', stdio: 'pipe' }) };
  } catch (e) {
    return { code: e.status, out: e.stdout, err: e.stderr };
  }
}
const adoptJson = (dir, ...flags) => {
  const res = run(adopt, dir, '--json', ...flags);
  return { code: res.code, ...JSON.parse(res.out) };
};

function tempRepo() {
  return fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'standard-adopt-')));
}

const templated = ['AGENTS.md', 'CLAUDE.md', 'SECURITY.md', 'standard.json', 'docs/README.md', 'docs/plans/TEMPLATE.md',
  'docs/changes/TEMPLATE.md', '.github/pull_request_template.md', '.github/CODEOWNERS', '.github/dependabot.yml', '.github/workflows/standard.yml'];

test('an empty folder gets every template and docs/STANDARD.md, then passes once filled in', () => {
  const dir = tempRepo();
  const res = adoptJson(dir);
  assert.equal(res.code, 0);
  assert.deepEqual([...res.added].sort(), [...templated, 'docs/STANDARD.md'].sort());
  assert.deepEqual(res.skipped, [{ path: 'README.md', reason: 'missing; no template, write it by hand' }]);
  for (const p of templated) {
    assert.equal(fs.readFileSync(path.join(dir, p), 'utf8'), fs.readFileSync(path.join(root, 'templates', p), 'utf8'), p);
  }
  assert.equal(fs.readFileSync(path.join(dir, 'docs/STANDARD.md'), 'utf8'), fs.readFileSync(path.join(root, 'STANDARD.md'), 'utf8'));

  // Before the placeholders are filled, only README.md and the verify command fail.
  const before = JSON.parse(run(check, dir, '--json').out);
  assert.deepEqual(before.results.filter((r) => !r.ok).map((r) => r.item).sort(), ['README.md', 'standard.json: commands.verify']);

  fs.writeFileSync(path.join(dir, 'README.md'), '# Example\n');
  const std = JSON.parse(fs.readFileSync(path.join(dir, 'standard.json'), 'utf8'));
  std.commands = { verify: 'npm test' };
  std.sensitivePaths = ['src/auth/'];
  fs.writeFileSync(path.join(dir, 'standard.json'), JSON.stringify(std));
  const after = run(check, dir);
  assert.equal(after.code, 0, after.out);
});

test('placeholders are listed with line numbers, and comments and docs/STANDARD.md are not', () => {
  const res = adoptJson(tempRepo());
  assert.deepEqual(res.placeholders.find((p) => p.path === 'AGENTS.md'), { path: 'AGENTS.md', line: 1, text: '<project>' });
  assert.ok(res.placeholders.some((p) => p.path === 'standard.json' && p.text === '<one command that runs everything CI runs>'));
  assert.ok(!res.placeholders.some((p) => p.text.startsWith('<!')));
  assert.ok(!res.placeholders.some((p) => p.path === 'docs/STANDARD.md'));
});

test('an existing AGENTS.md is left byte for byte, and reported for merging', () => {
  const dir = tempRepo();
  const own = Buffer.from('# Our rules\r\n\r\nNothing about the standard yet.\né');
  fs.writeFileSync(path.join(dir, 'AGENTS.md'), own);
  const res = adoptJson(dir);
  assert.equal(res.code, 0);
  assert.ok(fs.readFileSync(path.join(dir, 'AGENTS.md')).equals(own));
  assert.ok(!res.added.includes('AGENTS.md'));
  assert.deepEqual(res.skipped.find((s) => s.path === 'AGENTS.md'), { path: 'AGENTS.md', reason: 'exists', missing: ['docs/STANDARD.md'] });
  assert.ok(!res.placeholders.some((p) => p.path === 'AGENTS.md'));
});

test('an existing CLAUDE.md reports each line it lacks', () => {
  const dir = tempRepo();
  fs.writeFileSync(path.join(dir, 'CLAUDE.md'), '@AGENTS.md\n');
  const res = adoptJson(dir);
  assert.deepEqual(res.skipped.find((s) => s.path === 'CLAUDE.md'), { path: 'CLAUDE.md', reason: 'exists', missing: ['@docs/STANDARD.md'] });
});

test('--dry-run writes nothing but lists what it would add', () => {
  const dir = tempRepo();
  const res = adoptJson(dir, '--dry-run');
  assert.equal(res.code, 0);
  assert.equal(res.dryRun, true);
  assert.equal(res.added.length, templated.length + 1);
  assert.ok(res.placeholders.length > 0);
  assert.deepEqual(fs.readdirSync(dir), []);
  assert.match(run(adopt, dir, '--dry-run').out, /dry run, nothing written/);
});

test('a symlinked target or folder is not followed', () => {
  const dir = tempRepo();
  const outside = tempRepo();
  fs.symlinkSync(path.join(outside, 'agents.md'), path.join(dir, 'AGENTS.md')); // dangling
  fs.symlinkSync(outside, path.join(dir, 'docs'));
  const res = adoptJson(dir);
  assert.equal(res.code, 0);
  assert.deepEqual(fs.readdirSync(outside), []);
  assert.match(res.skipped.find((s) => s.path === 'AGENTS.md').reason, /symlink at AGENTS\.md/);
  assert.match(res.skipped.find((s) => s.path === 'docs/README.md').reason, /symlink at docs/);
  assert.ok(!res.added.some((p) => p.startsWith('docs/')));
});

test('no workflow is added when one already calls the shared check', () => {
  const dir = tempRepo();
  fs.mkdirSync(path.join(dir, '.github/workflows'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.github/workflows/ci.yml'), 'jobs:\n  standard:\n    uses: dylannlaw/engineering-standard/.github/workflows/standard-check.yml@v1\n');
  const res = adoptJson(dir);
  assert.ok(!res.added.includes('.github/workflows/standard.yml'));
  assert.deepEqual(res.skipped.find((s) => s.path === '.github/workflows/standard.yml'), { path: '.github/workflows/standard.yml', reason: 'a workflow already calls the shared check' });
  assert.equal(fs.existsSync(path.join(dir, '.github/workflows/standard.yml')), false);
});

test('--json has the documented shape', () => {
  const dir = tempRepo();
  const res = adoptJson(dir);
  assert.deepEqual(Object.keys(res).filter((k) => k !== 'code'), ['repo', 'dryRun', 'added', 'skipped', 'placeholders']);
  assert.equal(res.repo, dir);
  assert.equal(res.dryRun, false);
  for (const s of res.skipped) assert.equal(typeof s.reason, 'string');
  for (const p of res.placeholders) assert.deepEqual(Object.keys(p), ['path', 'line', 'text']);
});

test('bad arguments, a missing folder and the standard itself are refused', () => {
  assert.equal(run(adopt, '--force').code, 1);
  assert.equal(run(adopt, tempRepo(), tempRepo()).code, 1);
  assert.equal(run(adopt, path.join(tempRepo(), 'missing')).code, 2);
  const file = path.join(tempRepo(), 'file');
  fs.writeFileSync(file, '');
  assert.equal(run(adopt, file).code, 2);
  const self = run(adopt, root, '--dry-run');
  assert.equal(self.code, 1);
  assert.match(self.err, /standard itself/);
});
