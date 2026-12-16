// Discovers eligible public repositories and writes data/repositories.json.
// Idempotent; keeps the last successful output if anything fails.
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { buildCatalogue, indexApprovals, isEligible } from '../lib/filter.mjs';

const ORG = 'Konam-Automation-Platform';
const OUT = 'data/repositories.json';
const token = process.env.GITHUB_TOKEN;

async function gh(url, allow404 = false) {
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
    if (res.status === 404 && allow404) return null;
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

// Release and CI data are fetched only for repositories that are already public AND approved.
async function fetchExtras(repo) {
  const rel = await gh(`https://api.github.com/repos/${repo.full_name}/releases/latest`, true);
  let latestRelease = null;
  if (rel) {
    const j = await rel.json();
    latestRelease = { tag: j.tag_name, name: j.name ?? null, publishedAt: j.published_at ?? null, url: j.html_url };
  }
  const runsRes = await gh(`https://api.github.com/repos/${repo.full_name}/actions/runs?branch=${encodeURIComponent(repo.default_branch)}&status=completed&per_page=1`, true);
  let ci = null;
  if (runsRes) {
    const run = (await runsRes.json()).workflow_runs?.[0];
    if (run) ci = { conclusion: run.conclusion, updatedAt: run.updated_at, url: run.html_url };
  }
  return { latestRelease, ci };
}

async function main() {
  const policy = JSON.parse(await readFile('registry/policies/repository-approvals.json', 'utf8'));
  const repos = await listPublicRepos();
  const approvals = indexApprovals(policy);
  const extras = new Map();
  for (const repo of repos.filter((r) => isEligible(r, approvals))) extras.set(repo.id, await fetchExtras(repo));
  const { published, unreviewed, missing } = buildCatalogue(repos, policy, extras);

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
