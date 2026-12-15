import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, access } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

const repoRecord = {
  id: 1, name: 'repo-one', fullName: 'o/repo-one', description: 'First repo', language: 'Python', license: 'MIT',
  defaultBranch: 'main', archived: false, htmlUrl: 'https://github.com/o/repo-one',
  issuesUrl: 'https://github.com/o/repo-one/issues', pullsUrl: 'https://github.com/o/repo-one/pulls',
  topics: [], pushedAt: '2026-01-01T00:00:00Z', project: 'alpha', category: null, lifecycle: 'active'
};

async function fixture(repositories = [repoRecord]) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'portal-'));
  const reg = path.join(dir, 'registry');
  await mkdir(path.join(reg, 'projects'), { recursive: true });
  await writeFile(path.join(reg, 'projects', 'a.json'), JSON.stringify({ id: 'alpha', name: 'Alpha <b>', description: 'Approved project', lifecycle: 'active', publication: 'approved', repositories: [1] }));
  await writeFile(path.join(reg, 'projects', 'b.json'), JSON.stringify({ id: 'secret-draft', name: 'Draft Secret', description: 'Not approved', lifecycle: 'planning', publication: 'draft' }));
  const data = path.join(dir, 'repos.json');
  await writeFile(data, JSON.stringify({ syncedAt: '2026-01-01T00:00:00Z', repositories }));
  return { dir, reg, data, out: path.join(dir, 'dist') };
}
const build = (env) => execFileSync('node', ['scripts/build.mjs'], { env: { ...process.env, ...env }, stdio: 'pipe' });
const exists = (p) => access(p).then(() => true, () => false);

test('builds all core pages and assets', async () => {
  const f = await fixture();
  build({ REGISTRY_DIR: f.reg, DATA_FILE: f.data, OUT_DIR: f.out });
  for (const p of ['index.html', 'projects/index.html', 'projects/alpha/index.html', 'repositories/index.html', 'repositories/repo-one/index.html', 'artefacts/index.html', 'developer-hub/index.html', 'docs/index.html', 'collaborate/index.html', 'sponsors/index.html', 'search/index.html', '404.html', 'search-index.json', 'assets/site.css', 'assets/app.js', 'assets/logo.svg']) {
    assert.ok(await exists(path.join(f.out, p)), `missing ${p}`);
  }
});

test('homepage sections appear in the required order', async () => {
  const f = await fixture();
  build({ REGISTRY_DIR: f.reg, DATA_FILE: f.data, OUT_DIR: f.out });
  const html = await readFile(path.join(f.out, 'index.html'), 'utf8');
  const order = ['class="hero"', 'id="ecosystem"', 'id="featured"', 'id="developer-hub"', 'id="artefact-library"', 'id="latest"', 'id="collaboration"', 'id="sponsors"'];
  const positions = order.map((s) => html.indexOf(s));
  assert.ok(positions.every((p) => p > -1), 'a section is missing');
  assert.deepEqual([...positions].sort((a, b) => a - b), positions);
});

test('unapproved (draft) projects never reach any output', async () => {
  const f = await fixture();
  build({ REGISTRY_DIR: f.reg, DATA_FILE: f.data, OUT_DIR: f.out });
  assert.equal(await exists(path.join(f.out, 'projects', 'secret-draft')), false);
  for (const p of ['index.html', 'projects/index.html', 'search-index.json']) {
    const text = await readFile(path.join(f.out, p), 'utf8');
    assert.equal(text.includes('Draft Secret'), false, `${p} leaks a draft project`);
  }
});

test('content is HTML-escaped', async () => {
  const f = await fixture();
  build({ REGISTRY_DIR: f.reg, DATA_FILE: f.data, OUT_DIR: f.out });
  const html = await readFile(path.join(f.out, 'projects', 'index.html'), 'utf8');
  assert.ok(html.includes('Alpha &lt;b&gt;'));
  assert.equal(html.includes('Alpha <b>'), false);
});

test('build rejects repository records with non-public fields', async () => {
  const f = await fixture([{ ...repoRecord, cloneUrl: 'git@example.com:x.git' }]);
  assert.throws(() => build({ REGISTRY_DIR: f.reg, DATA_FILE: f.data, OUT_DIR: f.out }));
});

test('base path is applied to links', async () => {
  const f = await fixture();
  build({ REGISTRY_DIR: f.reg, DATA_FILE: f.data, OUT_DIR: f.out, BASE_PATH: '/portal' });
  const html = await readFile(path.join(f.out, 'index.html'), 'utf8');
  assert.ok(html.includes('href="/portal/projects/"'));
});

test('builds with no repository data at all', async () => {
  const f = await fixture();
  build({ REGISTRY_DIR: f.reg, DATA_FILE: path.join(f.dir, 'missing.json'), OUT_DIR: f.out });
  const html = await readFile(path.join(f.out, 'repositories', 'index.html'), 'utf8');
  assert.ok(html.includes('No repositories have been approved'));
});
