export const ORG_URL = 'https://github.com/Konam-Automation-Platform';
export const REPO_URL = `${ORG_URL}/konam-automation-platform-portal`;

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Only absolute https URLs are ever rendered as links.
export function safeUrl(u) {
  if (typeof u !== 'string') return null;
  try {
    const x = new URL(u);
    return x.protocol === 'https:' ? x.href : null;
  } catch {
    return null;
  }
}

export const href = (base, route) => base + route.replace(/^\//, '');

export const NAV = [
  ['Overview', '/'],
  ['Projects', '/projects/'],
  ['Repositories', '/repositories/'],
  ['Artefacts', '/artefacts/'],
  ['Developer Hub', '/developer-hub/'],
  ['Collaborate', '/collaborate/'],
  ['Sponsors', '/sponsors/'],
  ['Search', '/search/']
];

const LOGO = '<svg class="logo" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><rect x="1" y="1" width="30" height="30" rx="8" fill="#101B30"/><path d="M9 22V10l7 4 7-4v12" fill="none" stroke="#06B6D4" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="9" cy="10" r="2.2" fill="#2563EB"/><circle cx="23" cy="10" r="2.2" fill="#2563EB"/><circle cx="16" cy="14" r="2.2" fill="#F1F5F9"/></svg>';

export function layout({ base, route, title, description, body }) {
  const full = route === '/' ? 'Konam Automation Platform' : `${title} · Konam Automation Platform`;
  const nav = NAV.map(([label, r]) => {
    const current = r === route || (r !== '/' && route.startsWith(r));
    return `<a href="${href(base, r)}"${current ? ' aria-current="page"' : ''}>${esc(label)}</a>`;
  }).join('');
  return `<!doctype html>
<html lang="en" data-base="${esc(base)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description)}">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="${href(base, 'assets/logo.svg')}" type="image/svg+xml">
<link rel="stylesheet" href="${href(base, 'assets/site.css')}">
<script>try{var t=localStorage.getItem('theme');if(t)document.documentElement.dataset.theme=t}catch(e){}</script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header"><div class="wrap bar">
<a class="brand" href="${href(base, '')}">${LOGO}<span class="wordmark">Konam <b>Automation</b> Platform</span></a>
<button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
<nav id="nav" aria-label="Main">${nav}</nav>
<button class="theme-btn" type="button" aria-label="Toggle light and dark theme">&#9680;</button>
</div></header>
<main id="main">${body}</main>
<footer class="site-footer"><div class="wrap">
<p><strong>Build. Automate. Innovate.</strong></p>
<p>Konam Automation Platform is one structure within the wider Konam organisation.</p>
<p class="links"><a href="${href(base, 'docs/')}">Documentation</a> <a href="${ORG_URL}" rel="noopener noreferrer">GitHub organisation</a> <a href="${REPO_URL}" rel="noopener noreferrer">Portal source</a></p>
</div></footer>
<script src="${href(base, 'assets/app.js')}" defer></script>
</body>
</html>
`;
}
