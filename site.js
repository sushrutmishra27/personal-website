/* Shared behaviour for every page: nav, the "get in touch" chooser,
   scroll reveal, and the writing filter. No dependencies. */
(function () {
  var CONTACT = {
    linkedin: 'https://www.linkedin.com/in/sushrutkm/',
    x: 'https://x.com/SushrutKM',
    email: 'sushrut@vcmedialabs.com'
  };

  // mobile nav
  var toggle = document.getElementById('navToggle'), links = document.getElementById('navLinks');
  if (toggle && links) {
    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    links.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { links.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); });
    });
  }

  // "Get in touch": three ways to reach me, in one small dialog.
  // Without JS (or without <dialog>) the buttons just jump to the same three options in the footer.
  var triggers = document.querySelectorAll('[data-contact]');
  if (triggers.length && window.HTMLDialogElement) {
    var ICON = {
      li: '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M4.5 3.5a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zM3 8.2h3V20H3zM9 8.2h2.85v1.6h.04c.4-.74 1.45-1.52 2.98-1.52 3.2 0 3.78 2.06 3.78 4.74V20h-3v-5.2c0-1.24-.02-2.84-1.74-2.84-1.74 0-2 1.35-2 2.75V20H9z"/></svg>',
      x: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M3 3l7 8.5L3.5 21H6l5.2-6.3L16 21h5l-7.4-9L20.5 3H18l-4.8 5.8L8.8 3z"/></svg>',
      mail: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>'
    };
    var opt = function (href, icon, title, sub, ext) {
      return '<a class="copt" href="' + href + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '>' +
        '<span class="ico">' + icon + '</span><span><b>' + title + '</b><small>' + sub + '</small></span><i aria-hidden="true">' + (ext ? '↗' : '→') + '</i></a>';
    };
    var dlg = document.createElement('dialog');
    dlg.className = 'cdlg';
    dlg.setAttribute('aria-labelledby', 'cdlgTitle');
    dlg.innerHTML =
      '<form method="dialog"><button class="cdlg-x" aria-label="Close">×</button></form>' +
      '<h2 id="cdlgTitle">Get in touch</h2>' +
      '<p class="cdlg-sub">Pick whichever is easiest. I reply fastest on LinkedIn.</p>' +
      opt(CONTACT.linkedin, ICON.li, 'DM me on LinkedIn', 'linkedin.com/in/sushrutkm', true) +
      opt(CONTACT.x, ICON.x, 'DM me on X', '@SushrutKM', true) +
      opt('mailto:' + CONTACT.email, ICON.mail, 'Drop me an email', CONTACT.email, false);
    document.body.appendChild(dlg);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });   // click on the backdrop
    dlg.querySelectorAll('.copt').forEach(function (a) { a.addEventListener('click', function () { dlg.close(); }); });
    triggers.forEach(function (el) {
      el.addEventListener('click', function (e) { e.preventDefault(); dlg.showModal(); });
    });
  }

  // scroll reveal
  var targets = document.querySelectorAll('[data-reveal], .work-card, .talk-card, .wr-card, .rt, .praise-grid figure, .section-head, .prow, .q-card, .q-feature, .krow, .tl-row, .feat-main, .group-head, .band');
  if ('IntersectionObserver' in window && targets.length) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(function (el) { el.classList.add('reveal'); io.observe(el); });
  }

  // screenshot and quote walls: spread the cards over columns so every column ends on the same line.
  // Images go to the shortest column, biggest first; every column also gets one text card, which stretches to take up the slack.
  [].slice.call(document.querySelectorAll('.praise-grid')).forEach(function (grid) {
    var items = [].slice.call(grid.children), cur = 0;
    function layout() {
      var n = window.innerWidth <= 600 ? 1 : window.innerWidth <= 860 ? 2 : 3;
      if (n === cur) return;
      cur = n;
      grid.classList.add('balanced');
      grid.style.setProperty('--n', n);
      while (grid.firstChild) grid.removeChild(grid.firstChild);
      var cols = [], i;
      for (i = 0; i < n; i++) { var d = document.createElement('div'); d.className = 'pcol'; grid.appendChild(d); cols.push(d); }
      items.forEach(function (it) { cols[0].appendChild(it); });
      var h = items.map(function (it) { return it.offsetHeight + 18; });
      var isText = items.map(function (it) { return it.classList.contains('grow'); });
      // one text card per column first (they can stretch), then everything else, tallest first, into the shortest column
      var byHeight = function (a, b) { return h[b] - h[a]; };
      var all = items.map(function (_, k) { return k; });
      var seeds = all.filter(function (k) { return isText[k]; }).sort(byHeight).slice(0, n);
      var rest = all.filter(function (k) { return seeds.indexOf(k) < 0; }).sort(byHeight);
      var tot = [], where = [];
      for (i = 0; i < n; i++) tot.push(0);
      seeds.forEach(function (k, c) { where[k] = c; tot[c] += h[k]; });
      rest.forEach(function (k) {
        var best = 0;
        for (var c = 1; c < n; c++) if (tot[c] < tot[best]) best = c;
        where[k] = best; tot[best] += h[k];
      });
      items.forEach(function (it, k) { cols[where[k]].appendChild(it); });
    }
    layout();
    window.addEventListener('resize', layout);
  });

  // writing page: filter rows by source, and keep long lists folded until asked
  var chips = document.querySelectorAll('.chip[data-filter]');
  if (chips.length) {
    var rows = [].slice.call(document.querySelectorAll('.wrow[data-src]')), groups = [].slice.call(document.querySelectorAll('.wgroup'));
    var LIMIT = 10, filter = 'all';
    groups.forEach(function (g) {
      [].slice.call(g.querySelectorAll('.wrow')).forEach(function (r, k) { if (k >= LIMIT) r.setAttribute('data-extra', ''); });
      var btn = g.querySelector('.show-all');
      if (btn) btn.addEventListener('click', function () { g.setAttribute('data-open', ''); apply(); });
    });
    function apply() {
      groups.forEach(function (g) {
        var open = g.hasAttribute('data-open'), shown = 0, folded = 0;
        [].slice.call(g.querySelectorAll('.wrow')).forEach(function (r) {
          var match = filter === 'all' || r.getAttribute('data-src') === filter;
          var fold = filter === 'all' && !open && r.hasAttribute('data-extra');
          r.hidden = !match || fold;
          if (match && !fold) shown++;
          if (match && fold) folded++;
        });
        g.hidden = !shown;
        var btn = g.querySelector('.show-all');
        if (btn) btn.hidden = !folded;
      });
    }
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        filter = chip.getAttribute('data-filter');
        chips.forEach(function (c) { var on = c === chip; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        apply();
      });
    });
    apply();
  }
})();
