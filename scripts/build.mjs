import { readFile, readdir, writeFile, mkdir, rm, cp } from 'node:fs/promises';
import path from 'node:path';
import { PUBLIC_FIELDS } from '../lib/filter.mjs';
import { layout, esc, safeUrl, href, ORG_URL, REPO_URL } from '../lib/site.mjs';

const rawBase = process.env.BASE_PATH || '/';
const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
const OUT = process.env.OUT_DIR || 'dist';
const REG = process.env.REGISTRY_DIR || 'registry';
const DATA_FILE = process.env.DATA_FILE || 'data/repositories.json';

async function readJson(p, fallback) {
  try { return JSON.parse(await readFile(p, 'utf8')); } catch (e) {
    if (e.code === 'ENOENT' && fallback !== undefined) return fallback;
    throw e;
  }
}
async function loadDir(dir) {
  let files = [];
  try { files = (await readdir(dir)).filter((f) => f.endsWith('.json')).sort(); } catch { return []; }
  return Promise.all(files.map((f) => readJson(path.join(dir, f))));
}

// ---- data (public, approved only) ----
const repoData = await readJson(DATA_FILE, { repositories: [], syncedAt: null });
const repos = repoData.repositories;
for (const r of repos) {
  const extra = Object.keys(r).filter((k) => !PUBLIC_FIELDS.includes(k));
  if (extra.length) throw new Error(`Repository record has non-public fields: ${extra.join(', ')}`);
  if (!/^[A-Za-z0-9._-]+$/.test(r.name)) throw new Error(`Unsafe repository name: ${r.name}`);
}
const approved = (x) => x.publication === 'approved';
const projects = (await loadDir(`${REG}/projects`)).filter(approved);
const tools = (await loadDir(`${REG}/tools`)).filter(approved);
const artefacts = (await loadDir(`${REG}/artefacts`)).filter(approved);
const projectById = new Map(projects.map((p) => [p.id, p]));
const repoById = new Map(repos.map((r) => [r.id, r]));

// ---- helpers ----
const R = (route) => href(base, route);
const empty = (m) => `<p class="empty">${esc(m)}</p>`;
const tag = (t) => `<span class="tag">${esc(t)}</span>`;
const link = (u, label) => { const s = safeUrl(u); return s ? `<a href="${esc(s)}" rel="noopener noreferrer">${esc(label)}</a>` : ''; };
const grid = (items, msg) => (items.length ? `<ul class="grid">${items.join('')}</ul>` : empty(msg));
const sec = (id, title, intro, inner) => `<section class="band" id="${id}" aria-labelledby="${id}-h"><div class="wrap"><h2 id="${id}-h">${esc(title)}</h2>${intro ? `<p class="intro">${esc(intro)}</p>` : ''}${inner}</div></section>`;
const pageHead = (title, intro) => `<section class="page-head"><div class="wrap"><h1>${esc(title)}</h1><p class="lead">${esc(intro)}</p></div></section>`;
const content = (inner) => `<div class="wrap content">${inner}</div>`;

const projectCard = (p) => `<li class="card"><h3><a href="${R(`/projects/${p.id}/`)}">${esc(p.name)}</a></h3><p>${esc(p.description)}</p><p class="meta">${tag(p.lifecycle)}${p.category ? tag(p.category) : ''}</p></li>`;
const repoCard = (r) => `<li class="card" data-text="${esc(`${r.name} ${r.description ?? ''} ${r.language ?? ''}`.toLowerCase())}" data-lang="${esc(r.language ?? '')}" data-archived="${r.archived}" data-release="${r.latestRelease ? 'true' : 'false'}"><h3><a href="${R(`/repositories/${encodeURIComponent(r.name)}/`)}">${esc(r.name)}</a></h3><p>${esc(r.description ?? 'No description provided.')}</p><p class="meta mono">${[r.language, r.license, r.archived ? 'archived' : null].filter(Boolean).map(esc).join(' · ')}</p></li>`;
const toolCard = (t) => `<li class="card"><h3>${esc(t.name)}</h3><p>${esc(t.description)}</p><p class="meta">${tag(t.toolType)}${t.category ? tag(t.category) : ''}</p><p class="small">${[t.provider && `Provider: ${esc(t.provider)}`, t.licence && `Licence: ${esc(t.licence)}`, t.accessRequirements && `Access: ${esc(t.accessRequirements)}`, t.limitations && `Limitations: ${esc(t.limitations)}`].filter(Boolean).join(' · ')}</p><p>${link(t.documentationUrl, 'Documentation')}</p></li>`;
const artefactCard = (a) => `<li class="card"><h3>${esc(a.name)}</h3><p>${esc(a.description)}</p><p class="meta">${tag(a.category)}${tag(a.lifecycle)}${a.version ? tag(`v${a.version}`) : ''}</p><p>${link(a.publicationUrl, 'Open')} ${link(a.releaseNotesUrl, 'Release notes')}</p></li>`;

const pages = new Map();
const add = (route, title, description, body) => pages.set(route, layout({ base, route, title, description, body }));
const index = [];

// ---- Home ----
const latest = [...repos].filter((r) => r.pushedAt).sort((a, b) => b.pushedAt.localeCompare(a.pushedAt)).slice(0, 4);
const home = [
  `<section class="hero"><div class="wrap"><p class="eyebrow mono">Konam Automation Platform</p><h1>Build. Automate. Innovate.</h1><p class="lead">Discover software projects, developer tools, automation systems and opportunities to collaborate.</p><p class="actions"><a class="btn primary" href="${R('/projects/')}">Explore Projects</a> <a class="btn" href="${R('/developer-hub/')}">Developer Hub</a></p></div></section>`,
  sec('ecosystem', 'Ecosystem overview', 'This portal is the public entry point to Konam Automation Platform, one structure within the wider Konam organisation.', `<ul class="grid"><li class="card"><h3><a href="${R('/projects/')}">Projects</a></h3><p>Curated project profiles. One project can span several repositories.</p></li><li class="card"><h3><a href="${R('/repositories/')}">Repositories</a></h3><p>Public source repositories, listed only after publication approval.</p></li><li class="card"><h3><a href="${R('/artefacts/')}">Artefacts</a></h3><p>Applications, releases, libraries and documents, tracked separately from source code.</p></li><li class="card"><h3><a href="${R('/developer-hub/')}">Developer Hub</a></h3><p>Tools and resources for building and automating.</p></li></ul>`),
  sec('featured', 'Featured projects', '', grid(projects.slice(0, 3).map(projectCard), 'Project profiles are being verified and will appear here once approved for publication.')),
  sec('developer-hub', 'Developer Hub', 'External, integrated and Konam-built tools.', grid(tools.slice(0, 3).map(toolCard), 'The tool catalogue is being assembled. Nothing is listed until it has been reviewed.') + `<p><a href="${R('/developer-hub/')}">Open the Developer Hub</a></p>`),
  sec('artefact-library', 'Artefact Library', 'Lifecycle: in development, completed, verified, released.', grid(artefacts.slice(0, 3).map(artefactCard), 'No artefacts have been approved for publication yet.') + `<p><a href="${R('/artefacts/')}">Open the Artefact Library</a></p>`),
  sec('latest', 'Latest developments', repoData.syncedAt ? `Repository activity as of the last sync (${repoData.syncedAt}).` : '', grid(latest.map(repoCard), 'No approved repository activity to show yet.')),
  sec('collaboration', 'Collaboration opportunities', '', `<p>Want to contribute or partner with us? Start with <a href="${R('/collaborate/')}">how to collaborate</a>.</p>`),
  sec('sponsors', 'Sponsors and supporters', '', `<p>Public information about initiatives and ways to support them is on the <a href="${R('/sponsors/')}">sponsors page</a>.</p>`)
].join('\n');
add('/', 'Overview', 'Discover software projects, developer tools, automation systems and opportunities to collaborate.', home);

// ---- Projects ----
add('/projects/', 'Projects', 'Project catalogue for Konam Automation Platform.', pageHead('Projects', 'Approved project profiles. A project is not the same as a repository.') + content(grid(projects.map(projectCard), 'No projects have been approved for publication yet.')));
for (const p of projects) {
  const prepos = (p.repositories || []).map((id) => repoById.get(id)).filter(Boolean);
  const deps = (p.dependencies || []).filter((d) => d.status === 'verified' && projectById.has(d.target));
  const body = pageHead(p.name, p.description) + content(
    `<p class="meta">${tag(p.lifecycle)}${p.category ? tag(p.category) : ''}${(p.technologies || []).map(tag).join('')}</p>` +
    (p.maintainer ? `<p>Maintainer: ${esc(p.maintainer)}</p>` : '') +
    `<h2>Repositories</h2>${grid(prepos.map(repoCard), 'No approved public repositories are linked yet.')}` +
    `<h2>Dependencies</h2>${deps.length ? `<ul>${deps.map((d) => `<li><a href="${R(`/projects/${d.target}/`)}">${esc(projectById.get(d.target).name)}</a> (${esc(d.type)}, ${d.required ? 'required' : 'optional'}; verified ${esc(d.verifiedOn)})</li>`).join('')}</ul>` : empty('No verified dependencies published.')}` +
    ((p.documentation || []).length ? `<h2>Documentation</h2><ul>${p.documentation.map((u) => `<li>${link(u, u)}</li>`).join('')}</ul>` : '')
  );
  add(`/projects/${p.id}/`, p.name, p.description, body);
  index.push({ type: 'project', title: p.name, text: p.description, url: R(`/projects/${p.id}/`) });
}

// ---- Repositories ----
const langs = [...new Set(repos.map((r) => r.language).filter(Boolean))].sort();
add('/repositories/', 'Repositories', 'Public repositories approved for publication.', pageHead('Repositories', 'Public repositories in the Konam-Automation-Platform organisation that have been approved for publication.') + content(
  `<form class="filters" onsubmit="return false"><label>Search <input id="q" type="search"></label><label>Language <select id="lang"><option value="">All</option>${langs.map((l) => `<option>${esc(l)}</option>`).join('')}</select></label><label class="check"><input id="archived" type="checkbox"> Include archived</label><label class="check"><input id="released" type="checkbox"> Has a release</label><span id="count" class="small" aria-live="polite"></span></form>` +
  (repos.length ? `<ul class="grid" data-filter-list>${repos.map(repoCard).join('')}</ul>` : empty('No repositories have been approved for publication yet.')) +
  (repoData.syncedAt ? `<p class="small">Last synced: ${esc(repoData.syncedAt)}</p>` : '')
));
for (const r of repos) {
  const proj = projectById.get(r.project);
  const rows = [
    ['Project', proj ? `<a href="${R(`/projects/${proj.id}/`)}">${esc(proj.name)}</a>` : 'Not assigned'],
    ['Language', esc(r.language ?? 'Not detected')],
    ['Licence', esc(r.license ?? 'No licence detected')],
    ['Default branch', `<span class="mono">${esc(r.defaultBranch)}</span>`],
    ['Lifecycle', esc(r.lifecycle ?? 'Not set')],
    ['Status', r.archived ? 'Archived' : 'Active'],
    ['Latest release', r.latestRelease ? `${link(r.latestRelease.url, r.latestRelease.tag)}${r.latestRelease.publishedAt ? ` (${esc(r.latestRelease.publishedAt.slice(0, 10))})` : ''}` : 'No release published'],
    ['CI status', r.ci ? `${link(r.ci.url, r.ci.conclusion ?? 'unknown')} (${esc((r.ci.updatedAt ?? '').slice(0, 10))})` : 'No CI runs found'],
    ['Last push', esc(r.pushedAt ?? 'Unknown')]
  ];
  const body = pageHead(r.name, r.description ?? 'No description provided.') + content(
    `<dl class="facts">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl><p class="actions">${link(r.htmlUrl, 'View source')} ${link(r.issuesUrl, 'Issues')} ${link(r.pullsUrl, 'Pull requests')}</p><p class="small">Contribution instructions are in the repository's own README or CONTRIBUTING file, where available.</p>`
  );
  add(`/repositories/${encodeURIComponent(r.name)}/`, r.name, r.description ?? r.name, body);
  index.push({ type: 'repository', title: r.name, text: `${r.description ?? ''} ${r.language ?? ''}`, url: R(`/repositories/${encodeURIComponent(r.name)}/`) });
}

// ---- Artefacts ----
add('/artefacts/', 'Artefacts', 'Artefact library for Konam Automation Platform.', pageHead('Artefact Library', 'Applications, releases, libraries, documentation, automation, templates, demonstrations and verification reports. Distinct from source repositories.') + content(grid(artefacts.map(artefactCard), 'No artefacts have been approved for publication yet. Lifecycle status and publication approval are tracked separately.')));
for (const a of artefacts) index.push({ type: 'artefact', title: a.name, text: a.description, url: R('/artefacts/') });

// ---- Developer Hub ----
add('/developer-hub/', 'Developer Hub', 'Tools and resources for developers.', pageHead('Developer Hub', 'Development tools, API and integration tools, automation resources, templates and reusable components.') + content(
  grid(tools.map(toolCard), 'The tool catalogue is being assembled. Nothing is listed until it has been reviewed.') + `<p><a href="${R('/docs/')}">Documentation centre</a></p>`
));
for (const t of tools) index.push({ type: 'tool', title: t.name, text: t.description, url: R('/developer-hub/') });

// ---- Documentation ----
const docLinks = projects.flatMap((p) => (p.documentation || []).map((u) => ({ p, u }))).filter((d) => safeUrl(d.u));
add('/docs/', 'Documentation', 'Documentation centre.', pageHead('Documentation', 'Documentation organised by project. Markdown under version control is preferred.') + content(
  docLinks.length ? `<ul>${docLinks.map((d) => `<li>${esc(d.p.name)}: ${link(d.u, d.u)}</li>`).join('')}</ul>` : empty('No documentation has been approved for publication yet.')
));

// ---- Collaborate ----
add('/collaborate/', 'Collaborate', 'Contribute to or partner with Konam Automation Platform.', pageHead('Collaborate', 'Ways to contribute and to partner with us.') + content(
  `<h2>Contributing</h2><ol><li>Find a repository in the <a href="${R('/repositories/')}">repository explorer</a>.</li><li>Read its README and any CONTRIBUTING file.</li><li>Open an issue to discuss larger changes before starting.</li></ol>` +
  `<h2>Current opportunities</h2>${empty('No collaboration opportunities are listed yet.')}` +
  `<h2>Partnerships and enquiries</h2><p>For now, enquiries are handled through GitHub: <a href="${REPO_URL}/issues/new" rel="noopener noreferrer">open an issue</a>. Please do not include private or confidential information, as issues are public.</p>`
));

// ---- Sponsors ----
add('/sponsors/', 'Sponsors', 'Public sponsor information.', pageHead('Sponsors and supporters', 'Public information about our initiatives and how to support them.') + content(
  `<h2>Published outcomes and approved milestones</h2>${empty('None published yet.')}` +
  `<h2>Support opportunities and partnership enquiries</h2><p>To discuss supporting an initiative, <a href="${REPO_URL}/issues/new" rel="noopener noreferrer">open a public enquiry</a>.</p>` +
  `<h2>What is not published here</h2><p>Sponsor agreements, financial information and confidential reports are never published on this site. A restricted sponsor workspace is planned for a later phase and is not available today.</p>`
));

// ---- Search ----
add('/search/', 'Search', 'Search the portal.', pageHead('Search', 'Search approved projects, repositories, artefacts and tools.') + content('<label class="search">Search <input id="site-q" type="search" autocomplete="off"></label><ul id="site-results" class="results" aria-live="polite"></ul><noscript><p>Search needs JavaScript. You can browse the pages from the main menu instead.</p></noscript>'));

add('/404', 'Page not found', 'Page not found.', pageHead('Page not found', 'That page does not exist.') + content(`<p><a href="${R('/')}">Back to the overview</a></p>`));

// ---- write ----
await rm(OUT, { recursive: true, force: true });
for (const [route, html] of pages) {
  const file = route === '/404' ? path.join(OUT, '404.html') : path.join(OUT, route, 'index.html');
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, html);
}
await cp('site/assets', path.join(OUT, 'assets'), { recursive: true });
await writeFile(path.join(OUT, 'search-index.json'), JSON.stringify(index));
console.log(`Built ${pages.size} pages (${projects.length} projects, ${repos.length} repositories, ${artefacts.length} artefacts, ${tools.length} tools).`);
