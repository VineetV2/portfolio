(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── theme ── */
  var themeBtn = document.getElementById('themeBtn');
  function setThemeLabel() {
    var next = root.dataset.theme === 'light' ? 'dark' : 'light';
    themeBtn.setAttribute('aria-label', 'Switch to ' + next + ' theme');
  }
  setThemeLabel();
  themeBtn.addEventListener('click', function () {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('vv-theme', root.dataset.theme); } catch (e) {}
    setThemeLabel();
  });

  /* ── nav: background on scroll + active section ── */
  var nav = document.getElementById('nav');
  var dock = document.querySelector('.dock');
  function onScroll() {
    nav.classList.toggle('scrolled', window.scrollY > 12);
    if (dock) dock.classList.toggle('show', window.scrollY > window.innerHeight * 0.8);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  var links = Array.prototype.slice.call(document.querySelectorAll('.nav-links a'));
  if ('IntersectionObserver' in window) {
    var secObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(function (a) {
      var s = document.querySelector(a.getAttribute('href'));
      if (s) secObs.observe(s);
    });
  }

  /* ── reveal on scroll (staggered within a group) ── */
  var reveals = document.querySelectorAll('.reveal');
  if (reduce || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('in'); });
  } else {
    var revObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var sibs = Array.prototype.filter.call(e.target.parentElement.children, function (c) { return c.classList.contains('reveal'); });
        e.target.style.setProperty('--d', Math.min(sibs.indexOf(e.target), 5) * 0.07 + 's');
        e.target.classList.add('in');
        revObs.unobserve(e.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (el) { revObs.observe(el); });
  }

  /* ── card spotlight follows the cursor ── */
  document.querySelectorAll('.card').forEach(function (card) {
    card.addEventListener('pointermove', function (ev) {
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (ev.clientX - r.left) + 'px');
      card.style.setProperty('--my', (ev.clientY - r.top) + 'px');
    });
  });

  /* ── magnetic buttons (fine pointers only) ── */
  if (!reduce && window.matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('.magnetic').forEach(function (b) {
      b.addEventListener('pointermove', function (ev) {
        var r = b.getBoundingClientRect();
        var x = (ev.clientX - r.left - r.width / 2) * 0.18;
        var y = (ev.clientY - r.top - r.height / 2) * 0.28;
        b.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  }

  /* ── count-up for the big stat ── */
  var counters = document.querySelectorAll('.count');
  function runCount(el) {
    var to = +el.dataset.to;
    if (reduce) { el.textContent = to; return; }
    var t0 = null, dur = 1400;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / dur, 1);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 4)));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window) {
    var cObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { runCount(e.target); cObs.unobserve(e.target); } });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { cObs.observe(c); });
  } else { counters.forEach(runCount); }

  /* ── copy email ── */
  var copyBtn = document.getElementById('copyBtn');
  copyBtn.addEventListener('click', function () {
    var label = copyBtn.querySelector('.copy-label');
    var done = function (ok) {
      label.textContent = ok ? 'Copied ✓' : copyBtn.dataset.email;
      setTimeout(function () { label.textContent = 'Copy address'; }, 1800);
    };
    if (navigator.clipboard) navigator.clipboard.writeText(copyBtn.dataset.email).then(function () { done(true); }, function () { done(false); });
    else done(false);
  });

  /* ── hero console: scripted TRIDENT SQL replay ── */
  var qEl = document.getElementById('cQuestion');
  var sqlEl = document.getElementById('cSql');
  var doneEl = document.getElementById('cDone');
  var phases = document.querySelectorAll('#cPhases li');
  var QUESTION = 'Which three Alameda County schools have the highest free-meal rate for K-12 students?';
  var SQL = [
    ['k', 'SELECT'], ['', ' s.School, f.`Free Meal Count (K-12)` * 1.0 / f.`Enrollment (K-12)` AS rate\n'],
    ['k', 'FROM'], ['', ' frpm f '], ['k', 'JOIN'], ['', ' schools s '], ['k', 'ON'], ['', ' f.CDSCode = s.CDSCode\n'],
    ['k', 'WHERE'], ['', ' s.County = '], ['s', "'Alameda'"], ['', '\n'],
    ['k', 'ORDER BY'], ['', ' rate '], ['k', 'DESC'], ['', ' '], ['k', 'LIMIT'], ['', ' 3;']
  ];
  var timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clearAll() { timers.forEach(clearTimeout); timers = []; }

  function renderSql(n) { // render first n characters with highlighting
    sqlEl.textContent = '';
    var left = n;
    for (var i = 0; i < SQL.length && left > 0; i++) {
      var part = SQL[i][1].slice(0, left);
      left -= part.length;
      if (SQL[i][0]) { var sp = document.createElement('span'); sp.className = SQL[i][0]; sp.textContent = part; sqlEl.appendChild(sp); }
      else sqlEl.appendChild(document.createTextNode(part));
    }
  }
  var SQL_LEN = SQL.reduce(function (a, p) { return a + p[1].length; }, 0);

  function play() {
    clearAll();
    qEl.textContent = ''; sqlEl.textContent = ''; doneEl.classList.remove('show');
    phases.forEach(function (p) { p.classList.remove('run', 'done'); });
    if (reduce) {
      qEl.textContent = QUESTION; renderSql(SQL_LEN);
      phases.forEach(function (p) { p.classList.add('done'); }); doneEl.classList.add('show');
      return;
    }
    var t = 300;
    for (var i = 1; i <= QUESTION.length; i++) {
      (function (i) { later(function () { qEl.textContent = QUESTION.slice(0, i); }, t + i * 26); })(i);
    }
    t += QUESTION.length * 26 + 400;
    phases.forEach(function (p, idx) {
      later(function () { if (idx) phases[idx - 1].classList.replace('run', 'done'); p.classList.add('run'); }, t + idx * 750);
    });
    t += phases.length * 750;
    later(function () { phases[phases.length - 1].classList.replace('run', 'done'); }, t);
    for (var c = 1; c <= SQL_LEN; c += 3) {
      (function (c) { later(function () { renderSql(c); }, t + c * 9); })(c);
    }
    t += SQL_LEN * 9 + 60;
    later(function () { renderSql(SQL_LEN); doneEl.classList.add('show'); }, t);
  }
  document.getElementById('replayBtn').addEventListener('click', play);
  var consoleEl = document.querySelector('.console');
  if ('IntersectionObserver' in window) {
    var kObs = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { play(); kObs.disconnect(); } }, { threshold: 0.35 });
    kObs.observe(consoleEl);
  } else play();
})();
