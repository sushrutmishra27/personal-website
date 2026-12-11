/* Shared behaviour for every page: nav, scroll reveal, copy email,
   local time, and the writing filter. No dependencies. */
(function () {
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

  // scroll reveal
  var targets = document.querySelectorAll('[data-reveal], .work-card, .talk-card, .wr-card, .rt, .praise-grid figure, .section-head, .prow, .q-card, .q-feature, .krow, .tl-row, .feat-main, .group-head, .band');
  if ('IntersectionObserver' in window && targets.length) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(function (el) { el.classList.add('reveal'); io.observe(el); });
  }

  // copy to clipboard buttons
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    var label = btn.querySelector('.clabel') || btn, original = label.textContent;
    btn.addEventListener('click', function () {
      var val = btn.getAttribute('data-copy');
      var done = function () { label.textContent = 'Copied'; setTimeout(function () { label.textContent = original; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(val).then(done, function () {});
      else { var ta = document.createElement('textarea'); ta.value = val; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) {} ta.remove(); }
    });
  });

  // my local time (Pune)
  var clocks = document.querySelectorAll('.js-time');
  if (clocks.length) {
    var tick = function () {
      var txt;
      try { txt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date()); }
      catch (e) { txt = ''; }
      clocks.forEach(function (el) { el.textContent = txt ? txt + ' in Pune right now' : 'Pune, India'; });
    };
    tick(); setInterval(tick, 30000);
  }

  // writing page: filter rows by source
  var chips = document.querySelectorAll('.chip[data-filter]');
  if (chips.length) {
    var rows = document.querySelectorAll('.wrow[data-src]'), groups = document.querySelectorAll('.wgroup');
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var f = chip.getAttribute('data-filter');
        chips.forEach(function (c) { var on = c === chip; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        rows.forEach(function (r) { r.hidden = !(f === 'all' || r.getAttribute('data-src') === f); });
        groups.forEach(function (g) { g.hidden = !g.querySelector('.wrow:not([hidden])'); });
      });
    });
  }
})();
