// Validates registry metadata against JSON Schemas and checks relationships.
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import Ajv from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const ajv = new Ajv({ allErrors: true, strict: true });
addFormats(ajv);
const errors = [];
const readJson = async (p) => JSON.parse(await readFile(p, 'utf8'));

const DIRS = { projects: 'project', tools: 'tool', artefacts: 'artefact' };

async function jsonFiles(dir) {
  try { return (await readdir(dir)).filter((f) => f.endsWith('.json')).map((f) => path.join(dir, f)); } catch { return []; }
}

const validators = {};
for (const name of ['project', 'tool', 'artefact', 'repository-approvals']) {
  validators[name] = ajv.compile(await readJson(`registry/schema/${name}.schema.json`));
}

function check(kind, file, data) {
  if (!validators[kind](data)) {
    for (const e of validators[kind].errors) errors.push(`${file}: ${e.instancePath || '/'} ${e.message}`);
  }
}

const policyFile = 'registry/policies/repository-approvals.json';
const policy = await readJson(policyFile);
check('repository-approvals', policyFile, policy);

const ids = new Set();
const names = new Set();
for (const r of policy.repositories ?? []) {
  if (ids.has(r.id)) errors.push(`${policyFile}: duplicate repository id ${r.id}`);
  if (names.has(r.name)) errors.push(`${policyFile}: duplicate repository name ${r.name}`);
  ids.add(r.id); names.add(r.name);
}

const projectIds = new Set();
const records = {};
for (const [dir, kind] of Object.entries(DIRS)) {
  records[dir] = [];
  for (const file of await jsonFiles(`registry/${dir}`)) {
    const data = await readJson(file);
    check(kind, file, data);
    records[dir].push({ file, data });
    if (kind === 'project') {
      if (projectIds.has(data.id)) errors.push(`${file}: duplicate project id ${data.id}`);
      projectIds.add(data.id);
    }
  }
}

// Relationship checks: nothing may reference something that does not exist.
for (const r of policy.repositories ?? []) {
  if (r.project && !projectIds.has(r.project)) errors.push(`${policyFile}: ${r.name} references unknown project ${r.project}`);
}
for (const { file, data } of records.projects) {
  for (const repoId of data.repositories ?? []) if (!ids.has(repoId)) errors.push(`${file}: unknown repository id ${repoId}`);
  for (const dep of data.dependencies ?? []) if (!projectIds.has(dep.target)) errors.push(`${file}: dependency on unknown project ${dep.target}`);
}
for (const { file, data } of records.artefacts) {
  if (data.project && !projectIds.has(data.project)) errors.push(`${file}: unknown project ${data.project}`);
  if (data.sourceRepository && !ids.has(data.sourceRepository)) errors.push(`${file}: unknown repository id ${data.sourceRepository}`);
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('Registry valid.');
