import test from 'node:test';
import assert from 'node:assert/strict';
import { isEligible, indexApprovals, buildCatalogue, toPublicRecord, PUBLIC_FIELDS } from '../lib/filter.mjs';

const policy = { repositories: [
  { id: 1, name: 'ok', status: 'approved', project: 'demo' },
  { id: 2, name: 'pending', status: 'proposed' },
  { id: 3, name: 'private-approved', status: 'approved' }
] };
const base = { visibility: 'public', private: false, disabled: false, default_branch: 'main', html_url: 'https://github.com/o/r', has_issues: true };
const approvals = indexApprovals(policy);

test('approved public repository is eligible', () => {
  assert.equal(isEligible({ ...base, id: 1, name: 'ok' }, approvals), true);
});

test('proposed repository is not eligible', () => {
  assert.equal(isEligible({ ...base, id: 2, name: 'pending' }, approvals), false);
});

test('private repository is never eligible even if approved', () => {
  assert.equal(isEligible({ ...base, id: 3, private: true, visibility: 'private' }, approvals), false);
});

test('unknown public repository is reported as unreviewed, not published', () => {
  const { published, unreviewed } = buildCatalogue([{ ...base, id: 9, name: 'new-repo' }], policy);
  assert.equal(published.length, 0);
  assert.deepEqual(unreviewed, ['new-repo']);
});

test('public records contain only allow-listed fields and no secrets', () => {
  const rec = toPublicRecord({ ...base, id: 1, name: 'ok', full_name: 'o/ok', owner: { login: 'x' }, clone_url: 'secret', permissions: { admin: true } }, policy.repositories[0]);
  assert.deepEqual(Object.keys(rec).sort(), [...PUBLIC_FIELDS].sort());
  assert.equal(JSON.stringify(rec).includes('secret'), false);
});

test('duplicate ids from the API are rejected', () => {
  assert.throws(() => buildCatalogue([{ ...base, id: 1, name: 'ok' }, { ...base, id: 1, name: 'ok' }], policy));
});
