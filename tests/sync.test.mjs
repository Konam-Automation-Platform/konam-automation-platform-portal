import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { buildCatalogue } from '../lib/filter.mjs';

const api = { id: 1, name: 'r', full_name: 'o/r', private: false, visibility: 'public', default_branch: 'main', html_url: 'https://github.com/o/r', has_issues: true };
const policy = { repositories: [{ id: 1, name: 'r', status: 'approved' }] };

test('release and CI extras are attached to published records', () => {
  const extras = new Map([[1, { latestRelease: { tag: 'v1.0.0', name: null, publishedAt: '2026-02-01T00:00:00Z', url: 'https://github.com/o/r/releases/tag/v1.0.0' }, ci: { conclusion: 'success', updatedAt: '2026-02-02T00:00:00Z', url: 'https://github.com/o/r/actions/runs/1' } }]]);
  const { published } = buildCatalogue([api], policy, extras);
  assert.equal(published[0].latestRelease.tag, 'v1.0.0');
  assert.equal(published[0].ci.conclusion, 'success');
});

test('missing extras default to null, never undefined', () => {
  const { published } = buildCatalogue([api], policy);
  assert.equal(published[0].latestRelease, null);
  assert.equal(published[0].ci, null);
});

test('extras are never attached to unapproved repositories', () => {
  const extras = new Map([[2, { latestRelease: { tag: 'v9', url: 'https://x' }, ci: null }]]);
  const { published } = buildCatalogue([{ ...api, id: 2, name: 'other' }], policy, extras);
  assert.equal(published.length, 0);
});

test('repository page shows release and CI information', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'portal-'));
  await mkdir(path.join(dir, 'registry'), { recursive: true });
  const rec = { id: 1, name: 'r', fullName: 'o/r', description: 'd', language: 'Python', license: 'MIT', defaultBranch: 'main', archived: false, htmlUrl: 'https://github.com/o/r', issuesUrl: null, pullsUrl: 'https://github.com/o/r/pulls', topics: [], pushedAt: '2026-02-01T00:00:00Z', project: null, category: null, lifecycle: null,
    latestRelease: { tag: 'v1.0.0', name: null, publishedAt: '2026-02-01T00:00:00Z', url: 'https://github.com/o/r/releases/tag/v1.0.0' },
    ci: { conclusion: 'success', updatedAt: '2026-02-02T00:00:00Z', url: 'https://github.com/o/r/actions/runs/1' } };
  await writeFile(path.join(dir, 'd.json'), JSON.stringify({ syncedAt: 'x', repositories: [rec] }));
  const out = path.join(dir, 'dist');
  execFileSync('node', ['scripts/build.mjs'], { env: { ...process.env, REGISTRY_DIR: path.join(dir, 'registry'), DATA_FILE: path.join(dir, 'd.json'), OUT_DIR: out }, stdio: 'pipe' });
  const html = await readFile(path.join(out, 'repositories', 'r', 'index.html'), 'utf8');
  assert.ok(html.includes('v1.0.0'));
  assert.ok(html.includes('success'));
  const list = await readFile(path.join(out, 'repositories', 'index.html'), 'utf8');
  assert.ok(list.includes('data-release="true"'));
});
