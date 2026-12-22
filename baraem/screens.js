/* Baraem Ezik (KIDS1) - the entry, the welcome, the home tree, the shells and the one dhikr.
   No Arabic literal here: titles and lines come from content.json (B.t), names of surahs from the app's own table,
   the dhikr from adhkar.json by its id. */
(function () {
  'use strict';
  var B = window.BRM, h = B.h, t = B.t, icon = B.icon;

  function digits(s) { // ASCII, Arabic-Indic and Eastern Arabic-Indic digits to a plain number string
    return String(s || '').replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); }).replace(/[^0-9]/g, '');
  }
  function clampAge(n) { n = Math.round(Number(n)); if (!isFinite(n)) return null; return Math.max(3, Math.min(18, n)); }

  // ---------- first entry: name, age, boy or girl ----------
  B.screens.entry = function (p) {
    var c = B.child() || {}, gender = c.gender || null, age = clampAge(c.age) || 7, changing = !!(p && p.change);
    var name = h('input', { class: 'f-input', id: 'k-name', type: 'text', maxlength: '24', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'done', placeholder: t('entry.name.placeholder'), 'aria-label': t('entry.name.label') });
    name.value = c.name || '';
    var ageIn = h('input', { class: 'f-input age-val', id: 'k-age', type: 'text', inputmode: 'numeric', maxlength: '3', autocomplete: 'off', 'aria-label': t('entry.age.label') });
    function paintAge() { ageIn.value = B.num(age); }
    function settleAge() { var d = digits(ageIn.value); var n = d ? clampAge(d) : age; age = n == null ? age : n; paintAge(); }
    paintAge();
    ageIn.addEventListener('input', function () { var d = digits(ageIn.value).slice(0, 3); ageIn.value = d ? B.num(d) : ''; });
    ageIn.addEventListener('blur', settleAge);
    ageIn.addEventListener('focus', function () { try { ageIn.select(); } catch (e) {} });
    ageIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') ageIn.blur(); });
    name.addEventListener('keydown', function (e) { if (e.key === 'Enter') name.blur(); });
    name.addEventListener('input', function () { name.classList.remove('bad'); });
    function step(d) { settleAge(); age = clampAge(age + d); paintAge(); }
    var boy = h('button', { class: 'g-opt', type: 'button', 'data-gender': 'boy', 'aria-pressed': 'false' }, B.img('comp-hamza'), h('span', { text: t('entry.gender.boy') }));
    var girl = h('button', { class: 'g-opt', type: 'button', 'data-gender': 'girl', 'aria-pressed': 'false' }, B.img('comp-hind'), h('span', { text: t('entry.gender.girl') }));
    function pick(g) { gender = g; boy.setAttribute('aria-pressed', String(g === 'boy')); girl.setAttribute('aria-pressed', String(g === 'girl')); boy.classList.remove('bad'); girl.classList.remove('bad'); }
    boy.addEventListener('click', function () { pick('boy'); }); girl.addEventListener('click', function () { pick('girl'); });
    if (gender) pick(gender);
    function start() {
      settleAge();
      var n = name.value.replace(/\s+/g, ' ').trim().slice(0, 24), ok = true;
      if (!n) { name.classList.remove('bad'); void name.offsetWidth; name.classList.add('bad'); ok = false; }
      if (!gender) { [boy, girl].forEach(function (b) { b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad'); }); ok = false; }
      if (!ok) return;
      B.LS.set(B.KEY.child, { name: n, age: age, gender: gender });   // this device only
      if (changing) B.backThen('welcome', { first: false }); else B.go('welcome', { first: true }, { replace: true });
    }
    var el = h('section', null,
      h('div', { class: 'plate', style: 'background-image:' + B.url('entry') }),
      changing ? h('div', { style: 'position:absolute;top:0;left:0;right:0;z-index:6' }, B.bar('')) : null,
      h('div', { class: 'body' },
        h('form', { class: 'card entry-card', novalidate: true, onsubmit: function (e) { e.preventDefault(); start(); } },
          h('h1', { class: 'entry-title', text: t('entry.title') }),
          h('label', { class: 'f-label', for: 'k-name', text: t('entry.name.label') }), name,
          h('label', { class: 'f-label', for: 'k-age' }, t('entry.age.label'), h('small', { text: t('entry.age.hint') })),
          h('div', { class: 'age-row' },
            h('button', { class: 'age-btn', type: 'button', 'data-act': 'age-up', 'aria-label': '+', onclick: function () { step(1); } }, icon('plus')),
            ageIn,
            h('button', { class: 'age-btn', type: 'button', 'data-act': 'age-down', 'aria-label': '-', onclick: function () { step(-1); } }, icon('minus'))),
          h('p', { class: 'f-label', text: t('entry.gender.label') }),
          h('div', { class: 'gender-row' }, boy, girl),
          h('button', { class: 'btn', type: 'submit', 'data-act': 'start', style: 'margin-top:calc(4 * var(--u))', text: t('entry.start') }),
          h('p', { class: 'entry-privacy' }, icon('shield'), h('span', { text: t('entry.privacy') })))));
    return { el: el };
  };

  // ---------- the welcome: the companion greets, the words appear as they are spoken ----------
  B.screens.welcome = function (p) {
    var child = B.child(); if (!child) return B.screens.entry({});
    var first = !!(p && p.first) || !B.LS.get(B.KEY.seen, false);
    var comp = B.companion(), w = B.content.welcome[comp], slug = B.nameSlug(child.name, child.gender);
    var lines = [];
    // the lines are chosen when the clip list has been read: a listed name whose clip is not in the pack gets the general greeting
    function choose() {
      if (slug && B.packIn && !B.clip('w.greet.' + slug)) slug = null;
      lines = [{ id: slug ? 'w.greet.' + slug : 'w.greet.generic', text: slug ? w.greetNamed.replace('{name}', child.name) : w.greetGeneric }];
      if (first) lines.push({ id: 'w.intro', text: w.intro });
      el.setAttribute('data-greet', lines[0].id);
    }
    var said = h('p', { class: 'read reveal said', 'aria-live': 'polite' });
    var chipBox = h('div', { class: 'tap-hint' });
    var foot = h('div', { class: 'welcome-foot' });
    var el = h('section', { 'data-tap': 'skip' },
      h('div', { class: 'plate', style: 'background-image:' + B.url('entry') }),
      chipBox,
      h('div', { class: 'body' }, h('div', { class: 'card bubble' }, said)),
      B.img('comp-' + comp, 'comp'), foot);
    var i = -1, ctl = null, timer = null, gone = false, nar = null;
    function leave() { if (gone) return; gone = true; clearTimeout(timer); if (ctl) ctl.stop(); B.LS.set(B.KEY.seen, true); B.go('home', null, { replace: true }); }
    function next() {
      if (gone) return; i++;
      if (i >= lines.length) { timer = setTimeout(leave, 900); return; }
      nar = new B.Narration(); var b = nar.block(said, lines[i].text); nar.speak(b); nar.seal(); nar.none();
      ctl = B.sayNar(lines[i].id, nar, {
        end: function () { nar.all(); timer = setTimeout(next, 550); },
        missing: function () { if (!chipBox.firstChild) chipBox.appendChild(B.missingChip()); },
        blocked: function (c) {
          // the browser wants a tap before any sound: the words show at once, and a tap on "listen" starts the voice
          nar.all(); foot.textContent = '';
          foot.appendChild(h('button', { class: 'btn leaf', type: 'button', 'data-act': 'listen', onclick: function (e) { e.stopPropagation(); foot.textContent = ''; nar.none(); c.resume(); } }, icon('sound'), t('player.listen')));
          foot.appendChild(h('button', { class: 'btn', type: 'button', 'data-act': 'start', onclick: function (e) { e.stopPropagation(); leave(); } }, t('entry.start')));
        }
      });
    }
    el.addEventListener('click', function () { leave(); });
    return { el: el, enter: function () { B.packReady.then(function () { if (!gone) { choose(); next(); } }); }, leave: function () { gone = true; clearTimeout(timer); }, hide: function () { if (ctl && !ctl.done) ctl.pause(); }, unhide: function () { if (ctl && !ctl.done && !ctl.blocked) ctl.resume(); } };
  };

  // ---------- the home: one tree, six fruits ----------
  var FRUITS = [
    { k: 'hafiz', img: 5, x: 31, y: 24.6, d: 5.2, dl: 0 },
    { k: 'adhkar', img: 1, x: 68.5, y: 26.4, d: 4.6, dl: -1.3 },
    { k: 'prayer', img: 3, x: 26, y: 38.6, d: 5.6, dl: -2.1 },
    { k: 'stories', img: 4, x: 61, y: 39.8, d: 4.9, dl: -0.6 },
    { k: 'games', img: 2, x: 37.5, y: 52.2, d: 5.4, dl: -3 },
    { k: 'garden', img: 6, x: 72, y: 52.8, d: 4.4, dl: -1.8 }
  ];
  B.screens.home = function () {
    var child = B.child(); if (!child) return B.screens.entry({});
    var world = h('div', { class: 'world', style: 'background-image:' + B.url('home') });
    FRUITS.forEach(function (f) {
      world.appendChild(h('button', { class: 'fruit', type: 'button', 'data-go': f.k, style: 'left:' + f.x + '%;top:' + f.y + '%;--d:' + f.d + 's;--dl:' + f.dl + 's', onclick: function () { B.go(f.k); } },
        B.img('fruit-' + f.img), h('b', { text: t('home.' + f.k) })));
    });
    world.appendChild(B.img('comp-' + B.companion(), 'home-comp'));
    var el = h('section', null, world,
      B.muteButton('home-mute'),
      h('div', { class: 'home-top' },
        h('h1', { class: 'pill home-title', style: 'margin:0', text: t('kids.door.title') }),
        h('button', { class: 'home-who', type: 'button', 'data-act': 'change', 'aria-label': t('entry.change'), onclick: function () { B.go('entry', { change: true }); } }, h('span', { text: child.name }), icon('pencil'))),
      h('div', { class: 'home-foot' },
        h('button', { class: 'mini', type: 'button', 'data-go': 'parents', onclick: function () { B.go('parents'); } }, icon('shield'), h('span', { text: t('home.parents') })),
        h('button', { class: 'mini', type: 'button', 'data-act': 'exit', onclick: function () { B.backToEzik(); } }, h('span', { text: t('home.exit') }), icon('door'))));
    return { el: el };
  };

  // ---------- the memorizer: thirty parts, from the last down to the first, on a night sky ----------
  var ZIG = [50, 73, 58, 30, 22, 44, 70, 76, 52, 27];
  B.screens.hafiz = function () {
    var U = Math.min(window.innerWidth, 460) / 390, gap = 124 * U, top = 70 * U, n = 30, H = top + gap * (n - 1) + 110 * U;
    var map = h('div', { class: 'map', style: 'height:' + Math.round(H) + 'px' }), pts = [], i;
    for (i = 0; i < n; i++) pts.push({ x: ZIG[i % ZIG.length], y: top + gap * i });
    var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path'), d = '', W = Math.min(window.innerWidth, 460);
    pts.forEach(function (q, k) { var x = q.x / 100 * W; if (!k) d += 'M' + x + ' ' + q.y; else { var pr = pts[k - 1], px = pr.x / 100 * W, my = (pr.y + q.y) / 2; d += ' C' + px + ' ' + my + ' ' + x + ' ' + my + ' ' + x + ' ' + q.y; } });
    svg.setAttribute('class', 'path'); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + Math.round(H)); svg.setAttribute('preserveAspectRatio', 'none');
    path.setAttribute('d', d); path.setAttribute('fill', 'none'); path.setAttribute('stroke', '#FFF1C9'); path.setAttribute('stroke-opacity', '.5'); path.setAttribute('stroke-width', String(4 * U)); path.setAttribute('stroke-linecap', 'round'); path.setAttribute('stroke-dasharray', (2 * U) + ' ' + (13 * U));
    svg.appendChild(path); map.appendChild(svg);
    for (i = 0; i < 26; i++) map.appendChild(h('img', { class: 'twinkle', alt: '', src: B.BASE + 'img/star' + (i % 2 ? '-pale' : '') + '.webp?v=' + B.V, style: 'left:' + ((i * 37 + 11) % 92 + 2) + '%;top:' + Math.round(((i * 53 + 7) % 100) / 100 * H) + 'px;--d:' + (2.6 + (i % 5) * 0.7) + 's;--dl:-' + (i % 7) * 0.6 + 's;width:' + Math.round((10 + (i % 4) * 4) * U) + 'px' }));
    pts.forEach(function (q, k) {
      var juz = 30 - k, open = juz === 30;
      map.appendChild(h('button', { class: 'node ' + (open ? 'open' : 'locked'), type: 'button', 'data-juz': String(juz), style: 'left:' + q.x + '%;top:' + q.y + 'px',
        onclick: function () { if (open) B.go('juz'); else B.sheet({ art: B.img('lock'), chip: false, title: t('hafiz.locked.title'), body: t('hafiz.locked.body') }); } },
        h('span', { class: 'disc' }, B.img(open ? 'node-open' : 'node-locked'), h('b', { text: B.num(juz) }), open ? null : B.img('lock', 'lk')),
        h('span', { text: open ? t('hafiz.juz30') : (t('hafiz.juz') + ' ' + B.num(juz)) })));
    });
    var el = h('section', null, h('div', { class: 'plate', style: 'background-image:' + B.url('hafiz') }), B.bar(t('hafiz.title')), h('div', { class: 'map-scroll' }, map));
    return { el: el };
  };
  // part 30: its surahs from An-Nas up to An-Naba, names from the app's own table
  B.screens.juz = function () {
    var U = Math.min(window.innerWidth, 460) / 390, first = 114, last = 78, n = first - last + 1, gap = 84 * U, top = 52 * U, H = top + gap * (n - 1) + 90 * U;
    var map = h('div', { class: 'map', style: 'height:' + Math.round(H) + 'px' }), xs = [50, 66, 40, 60, 34, 56, 44, 68, 38], i;
    for (i = 0; i < 22; i++) map.appendChild(h('img', { class: 'twinkle', alt: '', src: B.BASE + 'img/star' + (i % 2 ? '-pale' : '') + '.webp?v=' + B.V, style: 'left:' + ((i * 41 + 5) % 92 + 2) + '%;top:' + Math.round(((i * 47 + 3) % 100) / 100 * H) + 'px;--d:' + (2.6 + (i % 5) * 0.7) + 's;--dl:-' + (i % 7) * 0.6 + 's;width:' + Math.round((10 + (i % 4) * 4) * U) + 'px' }));
    var nodes = [];
    for (i = 0; i < n; i++) (function (k) {
      var s = first - k, nameEl = h('b', { text: '' });
      var b = h('button', { class: 'snode', type: 'button', 'data-surah': String(s), style: 'left:' + xs[k % xs.length] + '%;top:' + (top + gap * k) + 'px',
        onclick: function () { B.sheet({ icon: 'book', title: t('hafiz.surah.soon'), body: t('soon.body') }); } }, h('i', { text: B.num(s) }), nameEl);
      nodes.push({ s: s, el: nameEl }); map.appendChild(b);
    })(i);
    B.data('tables').then(function (tb) { nodes.forEach(function (x) { var nm = tb && tb.names && tb.names[x.s - 1]; if (nm) x.el.textContent = nm; }); }).catch(function () {});
    var el = h('section', null, h('div', { class: 'plate', style: 'background-image:' + B.url('hafiz') }), B.bar(t('hafiz.juz30')), h('div', { class: 'map-scroll' }, map));
    return { el: el };
  };

  // ---------- adhkar: its home ----------
  B.screens.adhkar = function () {
    function occ(o) {
      return h('button', { class: 'occ' + (o.big ? ' big' : ''), type: 'button', 'data-occ': o.k, style: 'left:' + o.x + '%;top:' + o.y + '%;--c:' + o.c + ';--d:' + o.d + 's;--dl:' + o.dl + 's', onclick: o.go },
        h('span', { class: 'ball' }, icon(o.icon), o.soon ? h('span', { class: 'chip', text: t('soon.chip') }) : null), o.label ? h('b', { text: o.label }) : null);
    }
    var soon = function () { B.soon({ icon: 'sun' }); };
    var field = h('div', { class: 'adh-field' },
      occ({ k: 'morning', big: true, x: 30, y: 24, c: 'var(--apricot)', icon: 'sun', d: 5.2, dl: 0, soon: true, label: t('adhkar.morning'), go: soon }),
      occ({ k: 'sleep', x: 76, y: 17, c: 'var(--plum)', icon: 'moon', d: 4.6, dl: -1.2, soon: true, go: soon }),
      occ({ k: 'food', x: 70, y: 49, c: 'var(--coral)', icon: 'bowl', d: 5.6, dl: -2.2, soon: true, go: soon }),
      occ({ k: 'house', x: 24, y: 60, c: 'var(--teal)', icon: 'home', d: 4.9, dl: -0.7, soon: true, go: soon }),
      occ({ k: 'mosque', x: 60, y: 82, c: 'var(--leaf)', icon: 'mosque', d: 5.3, dl: -3, soon: true, go: soon }));
    var el = h('section', null, h('div', { class: 'plate', style: 'background-image:' + B.url('adhkar') }), B.bar(t('adhkar.title')),
      h('div', { class: 'body' },
        h('button', { class: 'card adh-banner', type: 'button', 'data-go': 'dhikr', onclick: function () { B.go('dhikr'); } },
          h('span', { class: 'ic' }, icon('sunrise')),
          h('span', null, h('b', { text: t('adhkar.wake') }), h('span', { class: 'chip' }, icon('sound'), t('player.listen')))),
        field));
    return { el: el };
  };

  // ---------- one dhikr, complete: the waking dhikr ----------
  B.screens.dhikr = function () {
    // ADDENDUM 1: the dhikr is drawn as the characters between its brackets and nothing else, first and largest on the card;
    // the sentence that introduces it stays whole and quiet under it
    var D = B.content.dhikr, intro = h('div', { class: 'dh-intro' }), body = h('p', { class: 'read dhikr', 'data-dhikr': String(D.adhkarId) }), bodyWrap = h('div', { class: 'dh' }, body), tracked = [body];
    function track(on) { tracked.forEach(function (n) { n.classList.toggle('track', on); }); }
    var chipBox = h('span'), acts = h('div', { class: 'dh-acts' }), nar = null, ctl = null, state = 'idle', gone = false;
    function paint() {
      acts.textContent = '';
      if (state === 'idle' || state === 'done') acts.appendChild(h('button', { class: 'btn leaf', type: 'button', 'data-act': 'listen', onclick: listen }, icon(state === 'done' ? 'replay' : 'sound'), t(state === 'done' ? 'player.replay' : 'player.listen')));
      else {
        acts.appendChild(h('button', { class: 'btn', type: 'button', 'data-act': state === 'playing' ? 'pause' : 'resume', onclick: toggle }, icon(state === 'playing' ? 'pause' : 'play'), t(state === 'playing' ? 'player.pause' : 'player.resume')));
        acts.appendChild(h('button', { class: 'btn quiet', type: 'button', 'data-act': 'replay', onclick: listen }, icon('replay'), t('player.replay')));
      }
      acts.appendChild(chipBox);
    }
    function listen() {
      if (!nar || gone) return;
      track(true); nar.none(); state = 'playing'; paint();
      ctl = B.sayNar(D.id, nar, {
        end: function () { nar.all(); track(false); state = 'done'; paint(); },
        missing: function () { if (!chipBox.firstChild) chipBox.appendChild(B.missingChip()); },
        blocked: function () { state = 'paused'; paint(); }
      });
    }
    function toggle() { if (!ctl || ctl.done) return; if (state === 'playing') { ctl.pause(); state = 'paused'; } else { ctl.resume(); state = 'playing'; } paint(); }
    B.dhikr(D.adhkarId).then(function (d) {
      if (gone) return;
      nar = new B.Narration(); var blk = null, dotsEl = d.repeat > 1 ? B.repDots(d.repeat) : null;
      if (dotsEl) bodyWrap.appendChild(dotsEl);
      (D.parts || []).forEach(function (part) {
        if (typeof part === 'string') { var c = h('p', { class: 'read small' }); intro.appendChild(c); tracked.push(c); nar.speak(nar.block(c, part)); }
        else if (part && part.adhkar === D.adhkarId) { if (!blk) blk = nar.block(body, d.text, { oneSentence: true, clauses: true, dots: dotsEl }); nar.speak(blk); }
      });
      if (!blk) nar.block(body, d.text, { oneSentence: true, clauses: true, dots: dotsEl });
      nar.seal(); nar.rest(); paint();
    }).catch(function () { if (!gone) { body.textContent = ''; acts.textContent = ''; acts.appendChild(h('button', { class: 'btn quiet', type: 'button', onclick: function () { B.go('dhikr', null, { replace: true }); } }, icon('replay'))); } });
    var el = h('section', null, h('div', { class: 'plate', style: 'background-image:' + B.url('adhkar') }), B.bar(t('adhkar.title')),
      h('div', { class: 'body' },
        h('div', { class: 'dh-head' }, h('span', { class: 'dh-ic' }, icon('sunrise')), h('h2', { class: 'pill', style: 'margin:0', text: t(D.titleKey) })),
        h('div', { class: 'card dh-card' }, bodyWrap, intro, h('p', { class: 'src-line' }, icon('book'), h('span', { text: t('adhkar.source') }))),
        acts));
    return { el: el, leave: function () { gone = true; }, hide: function () { if (ctl && !ctl.done && state === 'playing') { ctl.pause(); state = 'paused'; paint(); } } };
  };

  // ---------- stories: five shelves ----------
  B.screens.stories = function () {
    var shelves = [
      { k: 'prophets', icon: 'lantern', c: ['#7B55B5', '#2D9CA8', '#EE6C5B', '#4FB06D'], ics: ['palm', 'moon', 'star', 'drop'] },
      { k: 'quran', icon: 'book', c: ['#2D9CA8', '#F58A3C', '#7B55B5'], ics: ['book', 'star', 'sun'] },
      { k: 'sunnah', icon: 'palm', c: ['#4FB06D', '#E77FA6', '#2D9CA8'], ics: ['palm', 'heart', 'mosque'] },
      { k: 'heroes', icon: 'flag', c: ['#EE6C5B', '#7B55B5', '#F58A3C'], ics: ['flag', 'star', 'shield'] },
      { k: 'manners', icon: 'heart', c: ['#E77FA6', '#4FB06D', '#2D9CA8'], ics: ['heart', 'hand', 'sprout'] }
    ], tilt = [-3, 2.4, -1.6, 3, -2.2];
    var box = h('div', { class: 'shelves' });
    shelves.forEach(function (s, si) {
      var row = h('div', { class: 'row' });
      if (s.k === 'prophets') row.appendChild(h('button', { class: 'book ready', type: 'button', 'data-go': 'story', style: '--r:-2deg', onclick: function () { B.go('story'); } },
        h('span', { class: 'cov', style: 'background-image:' + B.url('y1') + ';background-position:50% 38%' }), h('b', { text: t('story.yunus.title') })));
      s.c.forEach(function (col, i) {
        row.appendChild(h('button', { class: 'book', type: 'button', 'data-soon': s.k + '-' + i, style: '--c:' + col + ';--r:' + tilt[(i + si) % tilt.length] + 'deg', onclick: function () { B.soon({ icon: s.icon }); } },
          h('span', { class: 'big' }, icon(s.ics[i % s.ics.length])), h('span', { class: 'chip', text: t('soon.chip') })));
      });
      box.appendChild(h('div', { class: 'shelf', 'data-shelf': s.k }, h('h3', null, icon(s.icon), h('span', { text: t('stories.' + s.k) })), row, h('div', { class: 'plank' })));
    });
    var el = h('section', null, h('div', { class: 'plate', style: 'background-image:' + B.url('stories') }), B.bar(t('stories.title')), box);
    return { el: el };
  };

  // ---------- games, the garden, the parents' corner: designed first screens, everything inside opens the coming-soon sheet ----------
  B.screens.games = function () {
    var balls = [['puzzle', 28, 22, '#EE6C5B'], ['shapes', 70, 30, '#2D9CA8'], ['letters', 34, 50, '#7B55B5'], ['match', 72, 60, '#F58A3C'], ['star', 40, 78, '#4FB06D']];
    var field = h('div', { class: 'field' });
    balls.forEach(function (b, i) {
      field.appendChild(h('button', { class: 'g-ball', type: 'button', 'data-soon': 'game-' + b[0], style: 'left:' + b[1] + '%;top:' + b[2] + '%;--c:' + b[3] + ';--d:' + (4.4 + i * 0.4) + 's;--dl:-' + i * 0.9 + 's', onclick: function () { B.soon({ icon: b[0] }); } },
        h('span', { class: 'ball' }, icon(b[0])), h('span', { class: 'chip', text: t('soon.chip') })));
    });
    return { el: h('section', null, h('div', { class: 'plate', style: 'background-image:' + B.url('games') }), B.bar(t('games.title')), field) };
  };
  B.screens.garden = function () {
    var field = h('div', { class: 'field' }), soon = function () { B.soon({ icon: 'sprout' }); };
    [[20, 47], [77, 44], [62, 70], [86, 82]].forEach(function (q, i) {
      field.appendChild(h('button', { class: 'spot', type: 'button', 'data-soon': 'spot-' + i, 'aria-label': t('soon.chip'), style: 'left:' + q[0] + '%;top:' + q[1] + '%;--dl:-' + i * 0.8 + 's', onclick: soon }));
    });
    var stars = h('span', { class: 'gd-stars' }); for (var i = 0; i < 5; i++) stars.appendChild(B.img('star'));
    field.appendChild(h('button', { class: 'card gd-card', type: 'button', 'data-soon': 'garden-card', onclick: soon }, stars, h('span', { class: 'chip', text: t('soon.chip') })));
    return { el: h('section', null, h('div', { class: 'plate', style: 'background-image:' + B.url('garden') }), B.bar(t('garden.title')), field) };
  };
  B.screens.parents = function () {
    var rows = [['chart', '#2D9CA8'], ['clock', '#F58A3C'], ['shield', '#4FB06D'], ['gear', '#7B55B5']], list = h('div', { class: 'p-list' });
    list.appendChild(h('p', { class: 'p-head' }, h('span', { class: 'chip', text: t('soon.chip') })));
    rows.forEach(function (r) {
      list.appendChild(h('button', { class: 'card p-row', type: 'button', 'data-soon': 'parents-' + r[0], style: '--c:' + r[1], onclick: function () { B.soon({ icon: r[0] }); } },
        h('span', { class: 'ic' }, icon(r[0])), h('span', { class: 'bars' }, h('i'), h('i')), h('span', { class: 'chip soft', text: t('soon.chip') })));
    });
    return { el: h('section', null, B.bar(t('parents.title')), list) };
  };
})();
