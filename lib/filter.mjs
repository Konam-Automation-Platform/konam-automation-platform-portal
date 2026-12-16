// Single place that decides what may become public. Allow-list only.

export const PUBLIC_FIELDS = [
  'id', 'name', 'fullName', 'description', 'language', 'license',
  'defaultBranch', 'archived', 'htmlUrl', 'issuesUrl', 'pullsUrl',
  'topics', 'pushedAt', 'project', 'category', 'lifecycle', 'latestRelease', 'ci'
];

export function indexApprovals(policy) {
  const map = new Map();
  for (const entry of policy.repositories) map.set(entry.id, entry);
  return map;
}

// Eligible = verifiably public on GitHub AND explicitly approved by id.
export function isEligible(repo, approvals) {
  if (!repo || typeof repo.id !== 'number') return false;
  if (repo.private !== false) return false;
  if (repo.visibility !== 'public') return false;
  if (repo.disabled === true) return false;
  const approval = approvals.get(repo.id);
  return Boolean(approval && approval.status === 'approved');
}

export function toPublicRecord(repo, approval, extra = {}) {
  const record = {
    id: repo.id,
    name: repo.name,
    fullName: repo.full_name,
    description: repo.description ?? null,
    language: repo.language ?? null,
    license: repo.license?.spdx_id && repo.license.spdx_id !== 'NOASSERTION' ? repo.license.spdx_id : null,
    defaultBranch: repo.default_branch,
    archived: Boolean(repo.archived),
    htmlUrl: repo.html_url,
    issuesUrl: repo.has_issues ? `${repo.html_url}/issues` : null,
    pullsUrl: `${repo.html_url}/pulls`,
    topics: Array.isArray(repo.topics) ? [...repo.topics] : [],
    pushedAt: repo.pushed_at ?? null,
    project: approval.project ?? null,
    category: approval.category ?? null,
    lifecycle: approval.lifecycle ?? null,
    latestRelease: extra.latestRelease ?? null,
    ci: extra.ci ?? null
  };
  for (const key of Object.keys(record)) {
    if (!PUBLIC_FIELDS.includes(key)) throw new Error(`Field not on public allow-list: ${key}`);
  }
  return record;
}

export function buildCatalogue(apiRepos, policy, extras = new Map()) {
  const approvals = indexApprovals(policy);
  const published = [];
  const unreviewed = [];
  const seen = new Set();
  for (const repo of apiRepos) {
    if (seen.has(repo.id)) throw new Error(`Duplicate repository id from API: ${repo.id}`);
    seen.add(repo.id);
    if (isEligible(repo, approvals)) {
      published.push(toPublicRecord(repo, approvals.get(repo.id), extras.get(repo.id)));
    } else if (repo.private === false && !approvals.has(repo.id)) {
      unreviewed.push(repo.name);
    }
  }
  const missing = [...approvals.keys()].filter((id) => !seen.has(id));
  published.sort((a, b) => a.id - b.id);
  return { published, unreviewed, missing };
}
