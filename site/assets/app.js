(function () {
  var d = document, root = d.documentElement;
  var tb = d.querySelector('.theme-btn');
  if (tb) tb.addEventListener('click', function () {
    var cur = root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    var n = cur === 'dark' ? 'light' : 'dark';
    root.dataset.theme = n;
    try { localStorage.setItem('theme', n); } catch (e) {}
  });
  var mb = d.querySelector('.menu-btn'), nav = d.getElementById('nav');
  if (mb && nav) mb.addEventListener('click', function () {
    var o = nav.classList.toggle('open');
    mb.setAttribute('aria-expanded', String(o));
  });
  var list = d.querySelector('[data-filter-list]');
  if (list) {
    var q = d.getElementById('q'), lang = d.getElementById('lang'), arch = d.getElementById('archived'), rel = d.getElementById('released'), count = d.getElementById('count');
    var apply = function () {
      var t = q.value.trim().toLowerCase(), n = 0;
      list.querySelectorAll('li').forEach(function (li) {
        var ok = (!t || li.dataset.text.indexOf(t) > -1) && (!lang.value || li.dataset.lang === lang.value) && (arch.checked || li.dataset.archived !== 'true') && (!rel.checked || li.dataset.release === 'true');
        li.hidden = !ok;
        if (ok) n++;
      });
      count.textContent = n + ' shown';
    };
    [q, lang, arch, rel].forEach(function (e) { e.addEventListener('input', apply); });
    apply();
  }
  var sq = d.getElementById('site-q');
  if (sq) {
    var res = d.getElementById('site-results'), idx = null;
    var run = function () {
      if (!idx) return;
      var t = sq.value.trim().toLowerCase();
      res.textContent = '';
      if (!t) return;
      var hits = idx.filter(function (e) { return (e.title + ' ' + e.text).toLowerCase().indexOf(t) > -1; }).slice(0, 50);
      if (!hits.length) { res.textContent = 'No results.'; return; }
      hits.forEach(function (e) {
        var li = d.createElement('li'), a = d.createElement('a'), s = d.createElement('span');
        a.textContent = e.title; a.href = e.url;
        s.className = 'tag'; s.textContent = e.type;
        li.appendChild(a); li.appendChild(d.createTextNode(' ')); li.appendChild(s);
        res.appendChild(li);
      });
    };
    fetch(root.dataset.base + 'search-index.json').then(function (r) { return r.json(); }).then(function (j) { idx = j; run(); }).catch(function () { res.textContent = 'Search is unavailable right now.'; });
    sq.addEventListener('input', run);
  }
})();
