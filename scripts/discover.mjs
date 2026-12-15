// Discovers eligible public repositories and writes data/repositories.json.
// Idempotent; keeps the last successful output if anything fails.
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { buildCatalogue } from '../lib/filter.mjs';

const ORG = 'Konam-Automation-Platform';
const OUT = 'data/repositories.json';
const token = process.env.GITHUB_TOKEN;

async function gh(url) {
  const headers = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'konam-portal-discovery' };
  if (token) headers.Authorization = `Bearer ${token}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, { headers });
    if (res.status === 403 || res.status === 429) {
      const reset = Number(res.headers.get('x-ratelimit-reset'));
      const remaining = res.headers.get('x-ratelimit-remaining');
      const waitMs = reset ? Math.max(0, reset * 1000 - Date.now()) + 1000 : 30000;
      if (remaining === '0' && waitMs <= 120000) { await new Promise((r) => setTimeout(r, waitMs)); continue; }
      throw new Error(`GitHub rate limit or access error (${res.status}); not retrying`);
    }
    if (!res.ok) throw new Error(`GitHub API ${res.status} for ${url}`);
    return res;
  }
  throw new Error('GitHub API retries exhausted');
}

async function listPublicRepos() {
  const all = [];
  let url = `https://api.github.com/orgs/${ORG}/repos?type=public&per_page=100`;
  while (url) {
    const res = await gh(url);
    all.push(...(await res.json()));
    const next = (res.headers.get('link') || '').split(',').find((p) => p.includes('rel="next"'));
    url = next ? next.match(/<([^>]+)>/)[1] : null;
  }
  return all;
}

async function main() {
  const policy = JSON.parse(await readFile('registry/policies/repository-approvals.json', 'utf8'));
  const repos = await listPublicRepos();
  const { published, unreviewed, missing } = buildCatalogue(repos, policy);

  let previous = null;
  try { previous = JSON.parse(await readFile(OUT, 'utf8')); } catch { /* first run */ }
  const unchanged = previous && JSON.stringify(previous.repositories) === JSON.stringify(published);
  const output = {
    organisation: ORG,
    syncedAt: unchanged ? previous.syncedAt : new Date().toISOString(),
    repositories: published
  };

  await mkdir('data', { recursive: true });
  await writeFile(`${OUT}.tmp`, JSON.stringify(output, null, 2) + '\n');
  await rename(`${OUT}.tmp`, OUT);

  console.log(`Published ${published.length} repositories${unchanged ? ' (no changes)' : ''}.`);
  if (unreviewed.length) console.log(`Unreviewed public repositories (not published): ${unreviewed.join(', ')}`);
  if (missing.length) console.log(`Approval entries with no matching public repository: ${missing.join(', ')}`);
}

main().catch((err) => { console.error(`Discovery failed: ${err.message}. Previous data kept.`); process.exit(1); });
