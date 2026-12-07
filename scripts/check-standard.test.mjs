// Tests for check-standard.mjs. Run with: node --test scripts/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const script = path.join(root, 'scripts', 'check-standard.mjs');

function run(dir, ...flags) {
  try {
    const out = execFileSync(process.execPath, [script, dir, '--json', ...flags], { encoding: 'utf8' });
    return { code: 0, ...JSON.parse(out.slice(out.indexOf('{'))) };
  } catch (e) {
    return { code: e.status, ...JSON.parse(e.stdout.slice(e.stdout.indexOf('{'))) };
  }
}
const item = (res, name) => res.results.find((r) => r.item === name);

function tempRepo() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'standard-test-'));
}

// A repository made from the templates, with the placeholders a person must fill filled in.
function adoptedRepo() {
  const dir = tempRepo();
  fs.cpSync(path.join(root, 'templates'), dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'README.md'), '# Example\n');
  const std = JSON.parse(fs.readFileSync(path.join(dir, 'standard.json'), 'utf8'));
  std.commands = { verify: 'npm test' };
  std.sensitivePaths = ['src/auth/'];
  fs.writeFileSync(path.join(dir, 'standard.json'), JSON.stringify(std));
  return dir;
}

test('an empty folder fails and names what is missing', () => {
  const res = run(tempRepo());
  assert.equal(res.code, 1);
  assert.equal(item(res, 'AGENTS.md').ok, false);
  assert.match(item(res, 'docs/STANDARD.md').detail, /--sync/);
});

test('a repository adopted from the templates passes after --sync', () => {
  const dir = adoptedRepo();
  assert.equal(run(dir).code, 1, 'fails before docs/STANDARD.md is copied');
  const res = run(dir, '--sync');
  assert.equal(res.code, 0, JSON.stringify(res.results.filter((r) => !r.ok)));
  assert.equal(fs.readFileSync(path.join(dir, 'docs/STANDARD.md'), 'utf8'), fs.readFileSync(path.join(root, 'STANDARD.md'), 'utf8'));
  assert.equal(item(res, '.github/workflows: calls the shared standard check').ok, true);
});

test('an edited copy of the standard only warns', () => {
  const dir = adoptedRepo();
  run(dir, '--sync');
  fs.appendFileSync(path.join(dir, 'docs/STANDARD.md'), '\nlocal edit\n');
  const res = run(dir);
  assert.equal(res.code, 0);
  const copy = item(res, 'docs/STANDARD.md: matches this version of the standard');
  assert.equal(copy.ok, false);
  assert.equal(copy.level, 'recommended');
});

test('an AGENTS.md that does not point at the standard fails', () => {
  const dir = adoptedRepo();
  run(dir, '--sync');
  fs.writeFileSync(path.join(dir, 'AGENTS.md'), '# Rules\n\nAll the rules, repeated here.\n');
  const res = run(dir);
  assert.equal(res.code, 1);
  assert.match(item(res, 'AGENTS.md').detail, /docs\/STANDARD\.md/);
});

test('a repository with its own check and not the shared one gets a warning', () => {
  const dir = adoptedRepo();
  run(dir, '--sync');
  const wf = path.join(dir, '.github/workflows/standard.yml');
  fs.writeFileSync(wf, 'name: Standard\non: [pull_request]\npermissions:\n  contents: read\nconcurrency:\n  group: x\njobs:\n  check:\n    runs-on: ubuntu-latest\n    steps:\n      - run: ./my-own-check.sh\n');
  const res = run(dir);
  assert.equal(res.code, 0);
  assert.equal(item(res, '.github/workflows: calls the shared standard check').ok, false);
});

test('a workflow without permissions or concurrency fails', () => {
  const dir = adoptedRepo();
  run(dir, '--sync');
  fs.writeFileSync(path.join(dir, '.github/workflows/tests.yml'), 'name: Tests\non: [pull_request]\njobs: {}\n');
  const res = run(dir);
  assert.equal(res.code, 1);
  assert.equal(item(res, '.github/workflows/tests.yml: permissions').ok, false);
});

test('a placeholder verify command fails', () => {
  const dir = adoptedRepo();
  run(dir, '--sync');
  fs.copyFileSync(path.join(root, 'templates/standard.json'), path.join(dir, 'standard.json'));
  const res = run(dir);
  assert.equal(res.code, 1);
  assert.equal(item(res, 'standard.json: commands.verify').ok, false);
});

test('records may be "docs", "none" or absent', () => {
  for (const records of ['docs', 'none', undefined]) {
    const dir = adoptedRepo();
    run(dir, '--sync');
    const file = path.join(dir, 'standard.json');
    const std = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (records === undefined) delete std.records; else std.records = records;
    fs.writeFileSync(file, JSON.stringify(std));
    const res = run(dir);
    assert.equal(res.code, 0, `records: ${records}`);
    assert.equal(item(res, 'standard.json: records'), undefined);
  }
});

test('any other records value fails', () => {
  const dir = adoptedRepo();
  run(dir, '--sync');
  const file = path.join(dir, 'standard.json');
  const std = JSON.parse(fs.readFileSync(file, 'utf8'));
  std.records = 'doc';
  fs.writeFileSync(file, JSON.stringify(std));
  const res = run(dir);
  assert.equal(res.code, 1);
  assert.match(item(res, 'standard.json: records').detail, /"docs" or "none"/);
});

test('this repository passes its own check', () => {
  const res = run(root);
  assert.equal(res.code, 0, JSON.stringify(res.results.filter((r) => !r.ok)));
});
