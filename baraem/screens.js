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
  B.BUILT = { prayer: 1, adhkar: 1, stories: 1, hafiz: 1, games: 1, garden: 1, parents: 1, asma: 1, durus: 1, yawmi: 1, seerah: 1 };
  B.has = function (k) { return !!B.BUILT[k] && ((B.content || {}).sectionsHeld || []).indexOf(k) < 0; };   // ORDER KIDS18, N1: sectionsHeld names a section that is in the tree and not shown yet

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
    // ORDER KIDS17, C1: the name box is left (a phone may keep the box active while another control is tapped): the greeting's block is asked for
    function early() { var n = name.value.trim(); if (n && n !== c.name) B.nameEarly(n); }
    name.addEventListener('blur', early);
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
      if (changing && p.to && p.to !== 'welcome') B.nameKeep();   // ORDER KIDS16, N1: else the welcome tells the keeper, once its own asking is over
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
    el.addEventListener('pointerdown', function (e) { if (e.target !== name) early(); });
    return { el: el };
  };

  // ---------- the welcome: the companion waves and greets; the words are all there, the spoken sentence is marked ----------
  B.screens.welcome = function (p) {
    var child = B.child(); if (!child) return B.screens.entry({});
    var first = !!(p && p.first) || !B.LS.get(B.KEY.seen, false);
    var comp = B.companion(), w = B.content.welcome[comp], slug = B.nameSlug(child.name, child.gender);
    var lines = [], WAIT = 1500;
    // the lines are chosen when the clip list has been read. ORDER KIDS16, N1: the greeting by name is said when the clip is in hand within a
    // second and a half (B.nameVoice); a name with no clip, or a clip that is not in by then, gets the general greeting
    function choose(voice) {
      lines = [voice ? { id: 'w.greet.' + slug, text: w.greetNamed.replace('{name}', child.name), blob: voice } : { id: 'w.greet.generic', text: w.greetGeneric }];
      if (first) lines.push({ id: 'w.intro', text: w.intro });
      el.removeAttribute('data-wait'); el.setAttribute('data-greet', lines[0].id);
    }
    var said = h('p', { class: 'read said', 'aria-live': 'polite' });
    var foot = h('div', { class: 'welcome-foot' }), fig = B.comp(comp);
    var el = h('section', { 'data-tap': 'skip' },
      h('div', { class: 'plate', style: 'background-image:' + B.url('entry') }),
      h('div', { class: 'body' }, h('div', { class: 'panel orn bubble' }, said, h('i', { class: 'tail' }))),
      fig, foot);
    el.setAttribute('data-wait', '1');   // the paper bubble comes with its words
    var i = -1, ctl = null, timer = null, gone = false, nar = null;
    // ORDER KIDS14, Y3: the day's first entry (the date is kept on the device) says today's deed after the greeting. Never at the child's
    // first entry ever, nor when the deed is marked done, the parents' switch is off, or its clips cannot be played.
    var rec = B.yawmiRec(), dayFirst = rec.in !== B.today(), addTm = null;
    if (dayFirst) { rec.in = B.today(); B.save(); }
    var deedDue = dayFirst && !first && B.has('yawmi') && !B.settings().hidden.yawmi && !B.yawmiState().deed, addP = deedDue ? B.add().catch(function () { return null; }) : null;
    function deedCard() {
      if (gone) return; if (!deedDue || B.yawmiState().deed || B.shut('yawmi')) { timer = setTimeout(leave, 900); return; }
      var off = false, mute = false; addTm = setTimeout(function () { off = true; leave(); }, 2500);   // its words did not come: the home, as today
      addP.then(function () {
        if (off || gone) return; clearTimeout(addTm); var l = B.yawmiLine('deed'); if (!l) { timer = setTimeout(leave, 900); return; }
        var line = h('p', { class: 'read yn-line' }), n = new B.Narration(); n.speak(n.block(line, l.text)); n.seal(); n.none();
        el.querySelector('.body').appendChild(h('div', { class: 'yn', 'data-line': l.id }, h('div', { class: 'ys-head' }, icon('sun'), h('span', { text: t('home.yawmi') })), line,
          h('button', { class: 'btn leaf s', type: 'button', 'data-act': 'yawmi-go', onclick: function (e) { e.stopPropagation(); leave(); } }, h('span', { text: t('yawmi.go') }))));
        el.classList.add('has-deed'); el.setAttribute('data-deed', l.id);
        function quiet(c) { if (gone || mute) return; mute = true; if (c && c.stop) c.stop(); n.rest(); dn.rest(); el.setAttribute('data-voice', 'none'); clearTimeout(timer); timer = setTimeout(leave, 2500); }   // no voice: the words alone, a moment
        var door = B.lineText('sec.yawmi'), dn = new B.Narration(); if (!B.hasClip('sec.yawmi') || !B.hasClip(l.id)) return quiet();
        dn.speak(dn.block(said, door)); dn.seal(); dn.none();
        ctl = B.sayNar('sec.yawmi', dn, { missing: quiet, blocked: quiet, end: function () {
          if (mute) return; dn.rest(); timer = setTimeout(function () {
            if (gone) return; ctl = B.sayNar(l.id, n, { missing: quiet, blocked: quiet, end: function () { if (mute) return; n.rest(); timer = setTimeout(leave, 900); } });
          }, 450);
        } });
      });
    }
    function leave() { if (gone) return; gone = true; clearTimeout(timer); clearTimeout(addTm); if (ctl) ctl.stop(); if (B.voiceNote) B.voiceNote.stop(); B.LS.set(B.KEY.seen, true); B.go('home', null, { replace: true }); }
    function afterGreeting(then) {   // a message the parents recorded is played once, after the greeting (the parents' corner)
      if (i === 0 && B.voiceNote && B.voiceNote.pending()) B.voiceNote.playOnce(then); else then();
    }
    function next() {
      if (gone) return; i++;
      if (i >= lines.length) return deedCard();
      nar = new B.Narration(); var b = nar.block(said, lines[i].text); nar.speak(b); nar.seal(); nar.none();
      if (i === 0) fig.wave();
      ctl = B.sayNar(lines[i].id, nar, {
        blob: lines[i].blob,
        end: function () { nar.rest(); timer = setTimeout(function () { afterGreeting(next); }, 550); },
        missing: function (c) { nar.rest(); if (lines[i].blob && !gone) { c.stop(); choose(null); i = -1; next(); } },   // its bytes could not be played here: the general greeting
        blocked: function (c) {
          // the browser wants a tap before any sound: the words are there, and a tap on "listen" starts the voice
          nar.rest(); foot.textContent = '';
          foot.appendChild(h('button', { class: 'btn leaf', type: 'button', 'data-act': 'listen', onclick: function (e) { e.stopPropagation(); foot.textContent = ''; nar.none(); fig.wave(); c.resume(); } }, icon('sound'), t('player.listen')));
          foot.appendChild(h('button', { class: 'btn', type: 'button', 'data-act': 'start', onclick: function (e) { e.stopPropagation(); leave(); } }, t('entry.start')));
        }
      });
    }
    el.addEventListener('click', function () { leave(); });
    return { el: el, enter: function () { B.packReady.then(function () { return gone ? null : B.nameVoice(child, WAIT); }).then(function (voice) { if (!gone) { choose(voice); next(); } B.nameKeep(); }); if (B.has('parents')) B.need('parents').catch(function () {}); }, leave: function () { gone = true; clearTimeout(timer); clearTimeout(addTm); }, hide: function () { if (ctl && !ctl.done) ctl.pause(); }, unhide: function () { if (ctl && !ctl.done && !ctl.blocked) ctl.resume(); } };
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
    { k: 'seerah', img: 9, c: '#C0562F', d: 5.1, dl: -1.6 },
    { k: 'games', img: 2, c: '#F58A3C', d: 5.4, dl: -3 },
    { k: 'garden', img: 6, c: '#E77FA6', d: 4.4, dl: -1.8 }
  ];
  // where the fruits hang, by how many are shown: a hidden fruit leaves no gap, the others take the crown between them.
  // ORDER KIDS12, F1: a fruit now carries its name on itself and is 23% of the world wide and 13.84% of it high (its picture's own
  // shape), so the spots are a fruit's width and height apart or more: no two boxes meet, for any count of shown fruits.
  var SPOTS = {
    // ORDER KIDS18, F1: nine. Under the child's chip and off the trunk the crown holds eight; the ninth, the seerah's, hangs at the lower left on
    // a small bough of its own (BOUGH, drawn only with nine). It is clear of the trunk, of the board, of the flowers and of the child's head,
    // so the rows hang 0.3% higher than with eight; the other eight keep their places.
    9: [[26, 25.5], [74, 25.5], [75.5, 39.5], [50, 39.5], [24.5, 39.5], [27.5, 53.5], [22, 67.45], [50, 25.5], [76, 53.5]],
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
  // ---------- ORDER KIDS14, Y1: the sign of today's deed, planted beside the companion ----------
  // One board on a post: its head (the sun and home.yawmi; the done mark once the deed is marked), today's line, listen and done. The deed
  // marked: the parents' half stands under a dashed rule with its own listen and done, or, where the two cannot stand together, in the
  // first one's place. Both marked: it rests small. A tap on the head or on the words opens the deed screen. Every line is drawn as the
  // voice will mark it, so nothing moves when it is said. o: { room(): the px the whole sign may take, marked(k) }.
  function deedSign(o) {
    var inn = h('div', { class: 'ys-in' }), el = h('div', { class: 'ysign', hidden: true }, inn), key = '', ctl = null, nar = {}, board = null, state = '', at = 0;
    function stop() { if (ctl) { ctl.stop(); ctl = null; } Object.keys(nar).forEach(function (k) { nar[k].rest(); }); }
    function line(k) { var l = B.yawmiLine(k), p = h('p', { class: 'read ys-line', 'data-line': l.id }), n = new B.Narration(); n.speak(n.block(p, l.text)); n.seal(); n.none(); nar[k] = n; return p; }
    function say(k) {
      var l = B.yawmiLine(k), n = nar[k]; if (!l || !n) return; stop(); B.lineStop(); n.none();
      ctl = B.sayNar(l.id, n, { end: function () { n.rest(); }, missing: function () { n.rest(); }, blocked: function (c) { c.stop(); n.rest(); } });
    }
    function mark(k) { if (Date.now() - at < 900 || !B.yawmiMark(k)) return; at = Date.now();   // a double tap never marks the parents' half that has just come up under the finger
      stop(); paint(); B.sfx.leaves(); B.burst(board, 'stars', 7); o.marked(k); B.fb('right'); }
    function head(done) { return h('span', { class: 'ys-head' + (done ? ' done' : '') }, icon(done ? 'star' : 'sun'), h('span', { text: t(done ? 'yawmi.done.mark' : 'home.yawmi') })); }
    function acts(k) {
      return h('div', { class: 'ys-acts', 'data-card': k },
        h('button', { class: 'cb ys-listen', type: 'button', 'data-act': 'sign-listen', 'aria-label': t('player.listen'), title: t('player.listen'), onclick: function () { say(k); } }, icon('sound')),
        h('button', { class: 'btn leaf s ys-done', type: 'button', 'data-act': 'sign-done', onclick: function () { mark(k); } }, icon('check'), h('span', { text: t('yawmi.done') })));
    }
    // the largest reading size that stands in the room; never under 15.17 units, which is 14 px on a stage 360 wide
    var SIZES = [20, 19, 18, 17, 16, 15.17];
    function fit() {
      if (el.hidden || (state !== 'deed' && state !== 'birr')) return;
      var room = o.room(), ways = state === 'birr' ? ['two post', 'two', 'two tight', 'one post', 'one', 'one tight'] : ['one post', 'one', 'one tight'], w, i;
      for (w = 0; w < ways.length; w++) for (i = 0; i < SIZES.length; i++) {
        if (/post/.test(ways[w]) && SIZES[i] < 17) break;   // a longer post only while the words stay large
        el.className = 'ysign ' + ways[w] + (el.classList.contains('rise') ? ' rise' : ''); el.style.setProperty('--fz', String(SIZES[i]));
        if (el.offsetHeight <= room) { el.setAttribute('data-way', ways[w]); el.setAttribute('data-fz', String(SIZES[i])); el.setAttribute('data-fits', '1'); return; }
      }
      el.setAttribute('data-way', ways[ways.length - 1]); el.setAttribute('data-fz', '15.17'); el.setAttribute('data-fits', '0');
    }
    function paint() {
      var y = B.yawmiState(), need = B.keepKnown() && B.shut('yawmi'), st = need ? 'need' : y.deed && y.birr ? 'rest' : !B.yawmiLine('deed') ? 'wait' : y.deed ? 'birr' : 'deed', k = [st, y.d, y.deed ? 1 : 0].join('|'), go;
      if (k === key) return; key = k; state = st; stop(); nar = {}; el.hidden = st === 'wait'; el.setAttribute('data-state', st); el.setAttribute('data-date', y.d); el.className = 'ysign' + (el.classList.contains('rise') ? ' rise' : '');
      ['data-way', 'data-fz', 'data-fits'].forEach(function (a) { el.removeAttribute(a); }); inn.textContent = ''; if (st === 'wait') return;
      go = h('button', { class: 'ys-go', type: 'button', 'data-go': 'yawmi', onclick: function () { stop(); B.go('yawmi'); } }, head(!!y.deed));
      board = h('div', { class: 'ys-board' }, go);
      if (st === 'deed' || st === 'birr') {
        go.appendChild(h('span', { class: 'ys-half', 'data-card': 'deed' }, line('deed')));
        if (st === 'birr') go.appendChild(h('span', { class: 'ys-half', 'data-card': 'birr' }, h('b', { class: 'ys-t', text: t('yawmi.birr') }), line('birr')));
        board.appendChild(acts(st));
      }
      if (need) board.appendChild(B.needSign());
      inn.appendChild(h('i', { class: 'ys-post', 'aria-hidden': 'true' })); inn.appendChild(board); fit();
    }
    // the first home of the day with the deed not done: the sign rises from the ground, once
    function rise() { var r = B.yawmiRec(); if (state !== 'deed' || r.rose === B.today()) return; r.rose = B.today(); B.save(); el.classList.add('rise'); setTimeout(function () { el.classList.remove('rise'); }, 1400); }
    return { el: el, paint: paint, fit: fit, rise: rise, stop: stop };
  }
  // ---------- ORDER KIDS14, Y2: the week's flowers, Saturday to Friday: a day whose deed was marked done is in bloom, any other is a bud ----------
  var PETAL = [['#EE6C5B', '#D9574A'], ['#F58A3C', '#DE7328'], ['#8E68C6', '#7750B0'], ['#38A9B5', '#268E9A'], ['#E77FA6', '#D26690'], ['#F6C445', '#E0A925'], ['#5E9BE0', '#4783CB']];
  function flower(i) {
    var NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), k, c = PETAL[i];
    function add(g, n, at) { var e = document.createElementNS(NS, n), a; for (a in at) e.setAttribute(a, at[a]); g.appendChild(e); return e; }
    s.setAttribute('viewBox', '0 0 40 84'); s.setAttribute('aria-hidden', 'true');
    add(s, 'path', { d: 'M20 82C19 66 21 50 20 26', fill: 'none', stroke: '#2E7D5B', 'stroke-width': 3.6, 'stroke-linecap': 'round' });
    add(s, 'path', { d: 'M20 66C10 66 6 59 5 53C14 52 19 58 20 66Z', fill: '#4FB06D' }); add(s, 'path', { d: 'M20 58C29 57 33 51 34 45C26 44 21 50 20 58Z', fill: '#3F9E5E' });
    var bud = add(s, 'g', { 'class': 'yf-bud' }); add(bud, 'path', { d: 'M20 4C28 11 30 20 26 29C24 33 16 33 14 29C10 20 12 11 20 4Z', fill: '#8CCB7A' }); add(bud, 'path', { d: 'M20 10C24 15 25 22 23 29C22 32 18 32 17 29C15 22 16 15 20 10Z', fill: '#B9DE9C' }); add(bud, 'path', { d: 'M12 26C15 33 25 33 28 26C27 36 13 36 12 26Z', fill: '#3F9E5E' });
    var bl = add(s, 'g', { 'class': 'yf-bloom' });
    for (k = 0; k < 6; k++) add(bl, 'ellipse', { cx: 20, cy: 9.5, rx: 6.4, ry: 9, fill: c[k % 2], transform: 'rotate(' + (k * 60) + ' 20 20)' });
    add(bl, 'circle', { cx: 20, cy: 20, r: 6, fill: i === 5 ? '#C9601E' : '#F6C445' }); add(bl, 'circle', { cx: 21.4, cy: 18.6, r: 2.2, fill: '#FFF1C9', opacity: .8 });
    return h('span', { class: 'yf' }, s);
  }
  function deedFlowers() {
    var row = h('div', { class: 'yf-row' }), el = h('div', { class: 'yflowers', role: 'img', 'aria-label': t('yawmi.week') }, h('span', { class: 'label yf-l', text: t('yawmi.week') }), row), list = [], i, tm = null;
    for (i = 0; i < 7; i++) { list.push(flower(i)); row.appendChild(list[i]); }
    function open(f) { f.classList.remove('open'); void f.offsetWidth; f.classList.add('on', 'open'); }
    // now: the mark was made on the sign this moment (its own leaves are heard). Else a mark made on the deed screen opens its flower here, once.
    function paint(now) {
      var w = B.yawmiWeek(), r = B.yawmiRec(), d = B.today(), late = w.on[w.at] && r.bloom !== d;
      list.forEach(function (f, k) { var hold = k === w.at && late; f.classList.toggle('on', w.on[k] && !hold); if (!w.on[k]) f.classList.remove('open'); });
      el.setAttribute('data-week', w.on.map(function (x) { return x ? 1 : 0; }).join('')); el.setAttribute('data-at', String(w.at));
      if (!late) return; r.bloom = d; B.save(); clearTimeout(tm);
      if (now) open(list[w.at]); else tm = setTimeout(function () { open(list[w.at]); B.sfx.leaves(); }, 750);
    }
    return { el: el, paint: paint, stop: function () { clearTimeout(tm); } };
  }
  B.screens.home = function () {
    var child = B.child(); if (!child) return B.screens.entry({});
    var world = h('div', { class: 'world', style: 'background-image:' + B.url('home') });
    var shown = B.sections(); if (!shown.length) shown = [FRUITS[0]];
    var spots = SPOTS[shown.length], btns = {};
    if (shown.length === 9) world.appendChild(B.img('bough', 'bough'));
    function place() {   // where each fruit hangs, in px inside #app, for the opening and closing circle
      var app = document.getElementById('app').getBoundingClientRect();
      shown.forEach(function (f) { var im = btns[f.k].querySelector('img'), r = im.getBoundingClientRect(); if (r.width) B.fruitAt[f.k] = B.fruitAt[B.fruitTo(f.k).n] = { x: r.left - app.left + r.width / 2, y: r.top - app.top + r.height / 2, color: f.c }; });
    }
    shown.forEach(function (f, i) {
      // KIDS12, F1: the name stands on the fruit itself, one word a line (the words are the content file's own, parted at their
      // spaces); the picture and the name sway together inside .fr; the button's name for a reader is the section's name
      var nm = t('home.' + f.k), nb = h('b');
      nm.split(' ').forEach(function (wd) { if (!wd) return; if (nb.firstChild) nb.appendChild(document.createTextNode(' ')); nb.appendChild(h('span', { text: wd })); });
      var b = h('button', { class: 'fruit', type: 'button', 'data-go': f.k, 'aria-label': nm, style: '--x:' + spots[i][0] + ';top:' + spots[i][1] + '%;z-index:' + (2 + shown.length - 1 - i) + ';--d:' + f.d + 's;--dl:' + f.dl + 's',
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
      if (sign) sign.paint();
    }
    var unKeep = null;
    var fig = B.comp(B.companion()); world.appendChild(fig);
    var P = B.P(), starN = h('span'), stars = h('span', { class: 'label honey home-stars' }, icon('star'), starN);
    function paintStars() { stars.hidden = !(P.stars > 0); stars.setAttribute('data-stars', String(P.stars)); starN.textContent = B.num(P.stars); }
    paintStars();
    // the deed of the day (ORDER KIDS14, Y): the sign and the week's flowers. Their marks are read again when the home comes back and twice a
    // minute while it stays, so a screen left on overnight is right at midnight.
    var sign = null, buds = null, ywTm = null, up = false;
    // the room of the sign: from its foot up to the lowest fruit that hangs over its board
    function room() {
      var a = sign.el.getBoundingClientRect(), top = el.querySelector('.home-top').getBoundingClientRect().bottom;
      shown.forEach(function (f) { var r = btns[f.k].getBoundingClientRect(); if (r.right > a.left - 3 && r.left < a.right + 3) top = Math.max(top, r.bottom); });
      return a.bottom - top - 4;
    }
    function paintYw() { if (!sign) return; sign.paint(); buds.paint(false); }
    if (B.has('yawmi') && !B.settings().hidden.yawmi) {
      sign = deedSign({ room: room, marked: function (k) { paintStars(); if (k === 'deed') buds.paint(true); } }); buds = deedFlowers();
    }
    var el = h('section', { class: sign ? 'has-sign' : null }, world,
      B.muteButton('home-mute'), stars, buds && buds.el, sign && sign.el, netChip,
      h('div', { class: 'home-top' },
        h('h1', { class: 'pill home-title', style: 'margin:0', text: t('kids.door.title') }),
        h('button', { class: 'home-who', type: 'button', 'data-act': 'change', 'aria-label': t('entry.change'), onclick: function () { B.go('entry', { change: true }); } }, h('span', { text: child.name }), icon('pencil'))),
      h('div', { class: 'home-foot' },
        B.has('parents') ? h('button', { class: 'mini', type: 'button', 'data-go': 'parents', onclick: function () { B.go('parents'); } }, icon('shield'), h('span', { text: t('home.parents') })) : h('span'),
        h('button', { class: 'mini', type: 'button', 'data-act': 'exit', onclick: function () { B.backToEzik(); } }, h('span', { text: t('home.exit') }), icon('door'))));
    if (sign) el.appendChild(h('div', { class: 'say-slot home-say' }));   // the companion's word of praise stands over the title for its moment; no fruit, sign or flower is under it
    var tm = null, onResize = function () { place(); if (sign) sign.fit(); };
    window.addEventListener('resize', onResize);
    return { el: el,
      enter: function () {
        requestAnimationFrame(place); tm = setTimeout(function () { place(); fig.wave(); }, 700);
        up = true; paintYw(); if (sign) { ywTm = setInterval(paintYw, 30000); sign.rise(); if (!B.ADD) B.add().then(function () { if (!up) return; paintYw(); sign.rise(); }).catch(function () {}); }
        paintNet(); unKeep = B.onKeep(paintNet);
        // the sections' code is fetched now, behind the drawn home, so a fruit opens at once
        setTimeout(function () { shown.forEach(function (f) { B.need(B.fruitTo(f.k).n).catch(function () {}); if (f.k === 'prayer') B.need('prayer').catch(function () {}); }); if (sign) B.need('yawmi').catch(function () {}); if (B.has('parents')) B.need('parents').catch(function () {}); }, 1200);
      },
      unhide: function () { paintYw(); paintNet(); }, hide: function () { if (sign) sign.stop(); B.stopVoice(); },
      leave: function () { up = false; if (sign) { sign.stop(); buds.stop(); } if (unKeep) unKeep(); clearTimeout(tm); clearInterval(ywTm); window.removeEventListener('resize', onResize); } };
  };
})();
