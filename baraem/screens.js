/* Baraem Ezik (KIDS2) - the entry, the welcome and the home tree.
   No Arabic literal here: titles and lines come from content.json (B.t). */
(function () {
  'use strict';
  var B = window.BRM, h = B.h, t = B.t, icon = B.icon;

  function digits(s) { // ASCII, Arabic-Indic and Eastern Arabic-Indic digits to a plain number string
    return String(s || '').replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); }).replace(/[^0-9]/g, '');
  }
  function clampAge(n) { n = Math.round(Number(n)); if (!isFinite(n)) return null; return Math.max(3, Math.min(18, n)); }
  B.digits = digits;

  // The sections that are built to their end in this build. A fruit that is not here is not drawn (the tree closes over
  // the gap); nothing in the section leads to a screen that is not here.
  B.BUILT = { prayer: 1, adhkar: 1, stories: 1, hafiz: 1, games: 1, garden: 1, parents: 1, asma: 1, durus: 1, yawmi: 1 };
  B.has = function (k) { return !!B.BUILT[k]; };

  // A counter for a dhikr that is said more than once: paper dots up to ten, above ten a ring with the number left.
  // A tap counts one. The voice counts too: opt.voice 'all' fills the whole counter as the voice says the dhikr (the
  // prayer's steps), otherwise the voice's one reading counts as one. A counter never goes back.
  B.counter = function (n, opt) {
    opt = opt || {}; var on = 0, el, i, num = null, arc = null, CIRC = 2 * Math.PI * 54;
    function label() { return B.fill(t('adhkar.count.of'), { done: B.num(on), total: B.num(n) }); }
    if (n <= 10) { el = h('button', { class: 'cnt pg', type: 'button', 'data-act': 'count' }); for (i = 0; i < n; i++) el.appendChild(h('i')); }
    else {
      var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), tr = document.createElementNS(NS, 'circle'); arc = document.createElementNS(NS, 'circle');
      svg.setAttribute('viewBox', '0 0 132 132'); [tr, arc].forEach(function (c, k) { c.setAttribute('cx', '66'); c.setAttribute('cy', '66'); c.setAttribute('r', '54'); c.setAttribute('class', k ? 'fl' : 'tr'); svg.appendChild(c); });
      arc.setAttribute('stroke-dasharray', CIRC.toFixed(1)); num = h('b');
      el = h('button', { class: 'ring pg' + (opt.small ? ' small' : ''), type: 'button', 'data-act': 'count' }, svg, num);
    }
    function paint() {
      el.setAttribute('data-count', String(n)); el.setAttribute('data-on', String(on)); el.setAttribute('aria-label', label());
      if (num) { num.textContent = B.num(n - on); arc.setAttribute('stroke-dashoffset', (CIRC * (1 - on / n)).toFixed(1)); }
      else for (i = 0; i < n; i++) el.children[i].classList.toggle('on', i < on);
    }
    function set(v, sound) { v = Math.max(on, Math.min(n, v)); if (v === on) return; on = v; paint(); if (sound) B.sfx.pop(); if (on === n) { el.classList.add('full'); if (opt.full) opt.full(); } if (opt.change) opt.change(on); }
    el.addEventListener('click', function (e) { e.stopPropagation(); set(on + 1, true); });
    paint();
    return { el: el, n: n, on: function () { return on; }, tap: function () { set(on + 1, true); }, set: function (v) { set(v, false); },
      fill: function (f) { set(opt.voice === 'all' ? Math.ceil(f * n - 1e-6) : (f >= 1 ? 1 : 0), false); } };
  };

  // a companion: three painted frames of one child (standing, and the hand raised two ways). It breathes and sways;
  // wave() raises the hand and waves it once. Never a tap target.
  B.comp = function (who, cls) {
    var inner = h('div', null, B.img('comp-' + who, 'w0'), B.img('comp-' + who + '-w1', 'w1'), B.img('comp-' + who + '-w2', 'w2'));
    var el = h('div', { class: 'cmp ' + (cls || ''), 'aria-hidden': 'true' }, h('span', { class: 'cmp-shadow' }), inner);
    el.wave = function () { if (B.reduced()) return; el.classList.remove('wave'); void el.offsetWidth; el.classList.add('wave'); };
    return el;
  };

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
      if (changing) B.backThen(p.to || 'welcome', { first: false }); else B.go('welcome', { first: true }, { replace: true });
    }
    var el = h('section', null,
      h('div', { class: 'plate', style: 'background-image:' + B.url('entry') }),
      changing ? h('div', { style: 'position:absolute;top:0;left:0;right:0;z-index:6' }, B.bar('')) : null,
      h('div', { class: 'body' },
        h('form', { class: 'panel orn entry-card', novalidate: true, onsubmit: function (e) { e.preventDefault(); start(); } },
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

  // ---------- the welcome: the companion waves and greets; the words are all there, the spoken sentence is marked ----------
  B.screens.welcome = function (p) {
    var child = B.child(); if (!child) return B.screens.entry({});
    var first = !!(p && p.first) || !B.LS.get(B.KEY.seen, false);
    var comp = B.companion(), w = B.content.welcome[comp], slug = B.nameSlug(child.name, child.gender);
    var lines = [];
    // the lines are chosen when the clip list has been read: a listed name whose clip is not in the pack gets the general greeting
    function choose() {
      if (slug && !B.clip('w.greet.' + slug)) slug = null;
      lines = [{ id: slug ? 'w.greet.' + slug : 'w.greet.generic', text: slug ? w.greetNamed.replace('{name}', child.name) : w.greetGeneric }];
      if (first) lines.push({ id: 'w.intro', text: w.intro });
      el.setAttribute('data-greet', lines[0].id);
    }
    var said = h('p', { class: 'read said', 'aria-live': 'polite' });
    var foot = h('div', { class: 'welcome-foot' }), fig = B.comp(comp);
    var el = h('section', { 'data-tap': 'skip' },
      h('div', { class: 'plate', style: 'background-image:' + B.url('entry') }),
      h('div', { class: 'body' }, h('div', { class: 'panel orn bubble' }, said, h('i', { class: 'tail' }))),
      fig, foot);
    var i = -1, ctl = null, timer = null, gone = false, nar = null;
    function leave() { if (gone) return; gone = true; clearTimeout(timer); if (ctl) ctl.stop(); if (B.voiceNote) B.voiceNote.stop(); B.LS.set(B.KEY.seen, true); B.go('home', null, { replace: true }); }
    function afterGreeting(then) {   // a message the parents recorded is played once, after the greeting (the parents' corner)
      if (i === 0 && B.voiceNote && B.voiceNote.pending()) B.voiceNote.playOnce(then); else then();
    }
    function next() {
      if (gone) return; i++;
      if (i >= lines.length) { timer = setTimeout(leave, 900); return; }
      nar = new B.Narration(); var b = nar.block(said, lines[i].text); nar.speak(b); nar.seal(); nar.none();
      if (i === 0) fig.wave();
      ctl = B.sayNar(lines[i].id, nar, {
        end: function () { nar.rest(); timer = setTimeout(function () { afterGreeting(next); }, 550); },
        missing: function () { nar.rest(); },
        blocked: function (c) {
          // the browser wants a tap before any sound: the words are there, and a tap on "listen" starts the voice
          nar.rest(); foot.textContent = '';
          foot.appendChild(h('button', { class: 'btn leaf', type: 'button', 'data-act': 'listen', onclick: function (e) { e.stopPropagation(); foot.textContent = ''; nar.none(); fig.wave(); c.resume(); } }, icon('sound'), t('player.listen')));
          foot.appendChild(h('button', { class: 'btn', type: 'button', 'data-act': 'start', onclick: function (e) { e.stopPropagation(); leave(); } }, t('entry.start')));
        }
      });
    }
    el.addEventListener('click', function () { leave(); });
    return { el: el, enter: function () { B.packReady.then(function () { if (!gone) { choose(); next(); } }); if (B.has('parents')) B.need('parents').catch(function () {}); }, leave: function () { gone = true; clearTimeout(timer); }, hide: function () { if (ctl && !ctl.done) ctl.pause(); }, unhide: function () { if (ctl && !ctl.done && !ctl.blocked) ctl.resume(); } };
  };

  // ---------- the home: one tree, its fruits ----------
  // each section's fruit, its picture and the colour its screen opens from
  var FRUITS = [
    { k: 'hafiz', img: 5, c: '#3E8FC2', d: 5.2, dl: 0 },
    { k: 'asma', img: 7, c: '#3FB5A3', d: 5, dl: -2.6 },
    { k: 'adhkar', img: 1, c: '#F6C445', d: 4.6, dl: -1.3 },
    { k: 'prayer', img: 3, c: '#E5594F', d: 5.6, dl: -2.1 },
    { k: 'durus', img: 8, c: '#9179C9', d: 4.8, dl: -0.9 },
    { k: 'stories', img: 4, c: '#7B4A9E', d: 4.9, dl: -0.6 },
    { k: 'games', img: 2, c: '#F58A3C', d: 5.4, dl: -3 },
    { k: 'garden', img: 6, c: '#E77FA6', d: 4.4, dl: -1.8 }
  ];
  // where the fruits hang, by how many are shown: a hidden fruit leaves no gap, the others take the crown between them.
  // ORDER KIDS12, F1: a fruit now carries its name on itself and is 23% of the world wide and 13.84% of it high (its picture's own
  // shape), so the spots are a fruit's width and height apart or more: no two boxes meet, for any count of shown fruits.
  var SPOTS = {
    // ORDER KIDS14, C3: eight fruits hang 3, 3 and 2 (the lowest row's middle stood on the trunk, off the crown's green), and with seven or
    // eight the rows hang 1.5% lower, so that on a 320x568 stage the top row stands under the child's chip. Every centre is on the green.
    8: [[26, 25.8], [74, 25.8], [75.5, 39.8], [50, 39.8], [24.5, 39.8], [27.5, 53.8], [50, 25.8], [76, 53.8]],
    7: [[35, 25.8], [65, 25.8], [75.5, 39.8], [50, 39.8], [24.5, 39.8], [27.5, 53.8], [76, 53.8]],
    6: [[24.5, 31], [50, 29.6], [75.5, 31], [24.5, 45.6], [50, 44.4], [75.5, 45.6]],
    5: [[36.5, 30], [63.5, 30], [24.5, 44.6], [50, 44.6], [75.5, 44.6]],
    4: [[36, 30.5], [64, 30.5], [36, 45.5], [64, 45.5]],
    3: [[50, 28], [34, 43.5], [66, 43.5]],
    2: [[35, 36], [65, 36]],
    1: [[50, 36]]
  };
  // the lessons' apple has no switch of its own: it hangs while one of its lessons is shown
  B.sections = function () { var hid = B.settings().hidden; return FRUITS.filter(function (f) { return B.has(f.k) && (f.k === 'durus' ? B.doorCards('durus').length > 0 : !hid[f.k]); }); };
  B.sectionKeys = FRUITS.map(function (f) { return f.k; });
  // where an apple leads: a door with one card is not a door, its card opens directly
  B.fruitTo = function (k) {
    var c;
    if (k === 'prayer') return B.doorCards('salah').length > 1 ? { n: 'salah', p: null } : { n: 'prayer', p: null };
    if (k === 'durus') { c = B.doorCards('durus'); return c.length === 1 ? { n: 'lesson', p: { k: c[0] } } : { n: 'durus', p: null }; }
    return { n: k, p: null };
  };
  B.screens.home = function () {
    var child = B.child(); if (!child) return B.screens.entry({});
    var world = h('div', { class: 'world', style: 'background-image:' + B.url('home') });
    var shown = B.sections(); if (!shown.length) shown = [FRUITS[0]];
    var spots = SPOTS[shown.length], btns = {};
    function place() {   // where each fruit hangs, in px inside #app, for the opening and closing circle
      var app = document.getElementById('app').getBoundingClientRect();
      shown.forEach(function (f) { var im = btns[f.k].querySelector('img'), r = im.getBoundingClientRect(); if (r.width) B.fruitAt[f.k] = B.fruitAt[B.fruitTo(f.k).n] = { x: r.left - app.left + r.width / 2, y: r.top - app.top + r.height / 2, color: f.c }; });
    }
    shown.forEach(function (f, i) {
      // KIDS12, F1: the name stands on the fruit itself, one word a line (the words are the content file's own, parted at their
      // spaces); the picture and the name sway together inside .fr; the button's name for a reader is the section's name
      var nm = t('home.' + f.k), nb = h('b');
      nm.split(' ').forEach(function (wd) { if (!wd) return; if (nb.firstChild) nb.appendChild(document.createTextNode(' ')); nb.appendChild(h('span', { text: wd })); });
      var b = h('button', { class: 'fruit', type: 'button', 'data-go': f.k, 'aria-label': nm, style: 'left:' + spots[i][0] + '%;top:' + spots[i][1] + '%;z-index:' + (2 + shown.length - 1 - i) + ';--d:' + f.d + 's;--dl:' + f.dl + 's',
        onclick: function () { place(); B.sfx.pop(); var to = B.fruitTo(f.k); B.go(to.n, to.p, { iris: B.fruitAt[f.k] }); } },
        h('span', { class: 'fr' }, B.img('fruit-' + f.img), nb));
      btns[f.k] = b; world.appendChild(b);
    });
    // KIDS11: while the network is down a fruit whose section is not kept carries the sign, and a chip says so on the tree
    var netChip = h('span', { class: 'label home-net', hidden: true }, icon('nonet'), h('span', { text: t('offline.chip') }));
    function paintNet() {
      netChip.hidden = !B.netDown; el.setAttribute('data-net', B.netDown ? 'down' : 'up');
      var known = B.keepKnown();
      shown.forEach(function (f) { var to = B.fruitTo(f.k), need = known && B.shut(to.n, to.p), b = btns[f.k], sg = b.querySelector('.kneed'); b.classList.toggle('need', need); if (need && !sg) b.appendChild(B.needSign()); if (!need && sg) b.removeChild(sg); });
      if (yw) { var ny = known && B.shut('yawmi'), ys = yw.querySelector('.kneed'); yw.classList.toggle('need', ny); if (ny && !ys) yw.appendChild(B.needSign()); if (!ny && ys) yw.removeChild(ys); }
    }
    var unKeep = null;
    var fig = B.comp(B.companion()); world.appendChild(fig);
    var P = B.P(), stars = P.stars > 0 ? h('span', { class: 'label honey home-stars', 'data-stars': String(P.stars) }, icon('star'), h('span', { text: B.num(P.stars) })) : null;
    // the deed of the day: a chip; its small mark shows when both of today's cards are done, and goes at midnight (the
    // mark is read again when the home comes back and twice a minute while it stays, so a screen left on overnight is right)
    var yw = null, ywTick = null, ywTm = null;
    function paintYw() { if (!yw) return; var ys = B.yawmiDone(); yw.setAttribute('data-done', ys ? '1' : '0'); yw.classList.toggle('done', ys); ywTick.hidden = !ys; }
    if (B.has('yawmi') && !B.settings().hidden.yawmi) {
      ywTick = h('i', { class: 'yw-tick', hidden: true }, icon('check'));
      yw = h('button', { class: 'mini home-yawmi', type: 'button', 'data-go': 'yawmi', 'data-done': '0', onclick: function () { B.go('yawmi'); } }, icon('sun'), h('span', { text: t('home.yawmi') }), ywTick);
      paintYw();
    }
    var el = h('section', null, world,
      B.muteButton('home-mute'), stars, yw, netChip,
      h('div', { class: 'home-top' },
        h('h1', { class: 'pill home-title', style: 'margin:0', text: t('kids.door.title') }),
        h('button', { class: 'home-who', type: 'button', 'data-act': 'change', 'aria-label': t('entry.change'), onclick: function () { B.go('entry', { change: true }); } }, h('span', { text: child.name }), icon('pencil'))),
      h('div', { class: 'home-foot' },
        B.has('parents') ? h('button', { class: 'mini', type: 'button', 'data-go': 'parents', onclick: function () { B.go('parents'); } }, icon('shield'), h('span', { text: t('home.parents') })) : h('span'),
        h('button', { class: 'mini', type: 'button', 'data-act': 'exit', onclick: function () { B.backToEzik(); } }, h('span', { text: t('home.exit') }), icon('door'))));
    var tm = null, onResize = function () { place(); };
    window.addEventListener('resize', onResize);
    return { el: el,
      enter: function () {
        requestAnimationFrame(place); tm = setTimeout(function () { place(); fig.wave(); }, 700);
        paintYw(); if (yw) ywTm = setInterval(paintYw, 30000);
        paintNet(); unKeep = B.onKeep(paintNet);
        // the sections' code is fetched now, behind the drawn home, so a fruit opens at once
        setTimeout(function () { shown.forEach(function (f) { B.need(B.fruitTo(f.k).n).catch(function () {}); if (f.k === 'prayer') B.need('prayer').catch(function () {}); }); if (yw) B.need('yawmi').catch(function () {}); if (B.has('parents')) B.need('parents').catch(function () {}); }, 1200);
      },
      unhide: function () { paintYw(); paintNet(); },
      leave: function () { if (unKeep) unKeep(); clearTimeout(tm); clearInterval(ywTm); window.removeEventListener('resize', onResize); } };
  };
})();
