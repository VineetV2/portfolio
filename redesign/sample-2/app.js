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

/* ═════════ v4.2 craft layer ═════════ */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(pointer: fine)').matches;
  var root = document.documentElement;

  /* scroll progress */
  var bar = document.getElementById('progress');
  function prog() {
    var max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? scrollY / max : 0) + ')';
  }
  prog(); addEventListener('scroll', prog, { passive: true }); addEventListener('resize', prog);

  /* interactive name: letters thicken near the cursor */
  var nameTxt = document.querySelector('.name-txt');
  var chars = [];
  if (nameTxt) {
    var s = nameTxt.textContent; nameTxt.textContent = '';
    for (var i = 0; i < s.length; i++) {
      var sp = document.createElement('span');
      sp.className = 'ch' + (s[i] === ' ' ? ' sp' : '');
      sp.textContent = s[i] === ' ' ? ' ' : s[i];
      nameTxt.appendChild(sp); chars.push(sp);
    }
    if (fine && !reduce) {
      var h1 = nameTxt.parentElement;
      h1.addEventListener('pointermove', function (e) {
        chars.forEach(function (c) {
          var r = c.getBoundingClientRect();
          var d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
          c.style.setProperty('--w', Math.round(300 + 600 * Math.max(0, 1 - d / 220)));
        });
      });
      h1.addEventListener('pointerleave', function () { chars.forEach(function (c) { c.style.removeProperty('--w'); }); });
    }
    if (!reduce) { // entrance: weight sweeps in letter by letter
      chars.forEach(function (c, i) {
        c.style.setProperty('--w', 100);
        setTimeout(function () { c.style.removeProperty('--w'); }, 250 + i * 55);
      });
    }
  }

  /* dot grid that lights up around the cursor */
  var cv = document.getElementById('dotgrid');
  if (cv && fine && !reduce) {
    var ctx = cv.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2), W, H, mx = -999, my = -999, tx = -999, ty = -999, raf = 0;
    var GAP = 26, R = 170;
    function size() { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw(); }
    function draw() {
      raf = 0;
      mx += (tx - mx) * 0.2; my += (ty - my) * 0.2;
      ctx.clearRect(0, 0, W, H);
      var rgb = getComputedStyle(root).getPropertyValue('--dot').trim();
      var x0 = Math.max(0, Math.floor((mx - R) / GAP) * GAP), x1 = Math.min(W, mx + R);
      var y0 = Math.max(0, Math.floor((my - R) / GAP) * GAP), y1 = Math.min(H, my + R);
      for (var x = x0; x <= x1; x += GAP) for (var y = y0; y <= y1; y += GAP) {
        var d = Math.hypot(x - mx, y - my); if (d > R) continue;
        var k = 1 - d / R;
        ctx.fillStyle = 'rgba(' + rgb + ',' + (k * 0.55).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(x, y, 0.8 + k * 1.4, 0, 6.283); ctx.fill();
      }
      if (Math.abs(tx - mx) > 0.5 || Math.abs(ty - my) > 0.5) raf = requestAnimationFrame(draw);
    }
    addEventListener('pointermove', function (e) { tx = e.clientX; ty = e.clientY; if (mx < -900) { mx = tx; my = ty; } if (!raf) raf = requestAnimationFrame(draw); }, { passive: true });
    document.addEventListener('pointerleave', function () { tx = ty = mx = my = -999; if (!raf) raf = requestAnimationFrame(draw); });
    addEventListener('resize', size); size();
  }

  /* gentle 3D tilt on project tiles */
  if (fine && !reduce) {
    document.querySelectorAll('.tile, .stack-card, .certs a').forEach(function (el) {
      el.classList.add('tilt');
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.classList.add('moving');
        el.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 5 + 'deg');
        el.style.setProperty('--rx', -((e.clientY - r.top) / r.height - .5) * 5 + 'deg');
      });
      el.addEventListener('pointerleave', function () { el.classList.remove('moving'); el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); });
    });
  }

  /* ⌘K command menu */
  var dlg = document.getElementById('cmdk'), input = document.getElementById('cmdkInput'), list = document.getElementById('cmdkList');
  if (!dlg || typeof dlg.showModal !== 'function') { var b = document.getElementById('cmdBtn'); if (b) b.hidden = true; return; }
  function go(id) { return function () { document.getElementById(id).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); }; }
  function open(url) { return function () { window.open(url, '_blank', 'noopener'); }; }
  var CMDS = [
    { g: 'Recruiter shortcuts', t: 'Download resume (PDF)', k: 'cv resume pdf', run: open('../assets/Vineet_Vora.pdf') },
    { g: 'Recruiter shortcuts', t: 'Copy email address', k: 'email mail contact copy', hint: 'vineetvora.work@gmail.com', run: function () { if (navigator.clipboard) navigator.clipboard.writeText('vineetvora.work@gmail.com'); } },
    { g: 'Recruiter shortcuts', t: 'Open LinkedIn', k: 'linkedin profile', run: open('https://www.linkedin.com/in/vineetv2/') },
    { g: 'Recruiter shortcuts', t: 'Open GitHub', k: 'github code', run: open('https://github.com/VineetV2') },
    { g: 'Go to', t: 'Selected work', k: 'projects trident', hint: '01', run: go('work') },
    { g: 'Go to', t: 'Right now', k: 'current working on', hint: '02', run: go('now') },
    { g: 'Go to', t: 'Experience', k: 'timeline education internship', hint: '03', run: go('experience') },
    { g: 'Go to', t: 'Skills', k: 'skills tools stack', hint: '04', run: go('stack') },
    { g: 'Go to', t: 'Research & certifications', k: 'ieee paper publication', hint: '05', run: go('research') },
    { g: 'Go to', t: 'Contact', k: 'hire', hint: '06', run: go('contact') },
    { g: 'Preferences', t: 'Toggle light / dark', k: 'theme dark light mode', run: function () { document.getElementById('themeBtn').click(); } }
  ];
  var shown = [], sel = 0;
  function render() {
    var q = input.value.trim().toLowerCase();
    shown = CMDS.filter(function (c) { return !q || (c.t + ' ' + c.k).toLowerCase().indexOf(q) > -1; });
    sel = Math.min(sel, Math.max(shown.length - 1, 0));
    list.textContent = '';
    if (!shown.length) { var e = document.createElement('li'); e.className = 'cmdk-empty'; e.textContent = 'No match. Try "resume" or "email".'; list.appendChild(e); return; }
    var last = '';
    shown.forEach(function (c, i) {
      if (c.g !== last) { var g = document.createElement('li'); g.className = 'grp'; g.setAttribute('role', 'presentation'); g.textContent = c.g; list.appendChild(g); last = c.g; }
      var li = document.createElement('li');
      li.setAttribute('role', 'option'); li.id = 'cmd-' + i; li.setAttribute('aria-selected', i === sel);
      li.textContent = c.t;
      if (c.hint) { var sm = document.createElement('small'); sm.textContent = c.hint; li.appendChild(sm); }
      li.addEventListener('pointermove', function () { if (sel !== i) { sel = i; mark(); } });
      li.addEventListener('click', function () { run(i); });
      list.appendChild(li);
    });
    input.setAttribute('aria-activedescendant', 'cmd-' + sel);
  }
  function mark() {
    list.querySelectorAll('[role="option"]').forEach(function (li, i) { li.setAttribute('aria-selected', i === sel); });
    var cur = document.getElementById('cmd-' + sel); if (cur) cur.scrollIntoView({ block: 'nearest' });
    input.setAttribute('aria-activedescendant', 'cmd-' + sel);
  }
  function run(i) { var c = shown[i]; dlg.close(); if (c) setTimeout(c.run, 60); }
  function show() { input.value = ''; sel = 0; render(); dlg.showModal(); input.focus(); }
  document.getElementById('cmdBtn').addEventListener('click', show);
  addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); dlg.open ? dlg.close() : show(); }
    else if (e.key === '/' && !dlg.open && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); show(); }
  });
  input.addEventListener('input', function () { sel = 0; render(); });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(shown.length, 1); mark(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + shown.length) % Math.max(shown.length, 1); mark(); }
    else if (e.key === 'Enter') { e.preventDefault(); run(sel); }
  });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
})();


/* ═════════ live GitHub activity (real data, hidden if unavailable) ═════════ */
(function () {
  'use strict';
  if (!window.fetch) return;
  function ago(iso) {
    var d = Math.max(0, (Date.now() - new Date(iso)) / 864e5);
    if (d < 1) return 'today'; if (d < 2) return 'yesterday';
    return Math.round(d) + ' days ago';
  }
  fetch('https://api.github.com/users/VineetV2').then(function (r) { return r.ok ? r.json() : null; }).then(function (u) {
    if (u && u.public_repos) document.getElementById('ghRepos').textContent = u.public_repos;
  }).catch(function () {});
  fetch('https://api.github.com/users/VineetV2/events/public?per_page=30').then(function (r) { return r.ok ? r.json() : null; }).then(function (ev) {
    if (!ev) return;
    var push = ev.filter(function (e) { return e.type === 'PushEvent'; })[0];
    if (!push) return;
    var repo = push.repo.name.split('/')[1];
    var box = document.getElementById('ghLive'), txt = document.getElementById('ghLiveText');
    txt.textContent = 'Last public commit ' + ago(push.created_at) + ' to ';
    var a = document.createElement('a');
    a.href = 'https://github.com/' + push.repo.name; a.target = '_blank'; a.rel = 'noopener'; a.textContent = repo;
    txt.appendChild(a);
    box.hidden = false;
    var last = document.getElementById('ghLast'); if (last) last.textContent = 'Last commit ' + ago(push.created_at) + ' ↗';
  }).catch(function () {});
})();
