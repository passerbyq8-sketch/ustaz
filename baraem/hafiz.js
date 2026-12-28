/* Baraem Ezik (KIDS2) - the little memorizer: the map of the thirty parts on the night sky, a part's units from its
   last surah to its first, a unit verse by verse with the app's reciter, the sheet of a locked part and its test.
   Every verse is the app's own Quran file, shown as it is there (never typed here); surah names and verse counts are the
   app's own tables; a part begins where the app's quarters table says. The child's voice never recites: the reciter
   does. Everything is kept on this device, for this child. No Arabic literal in this file. */
(function () {
  'use strict';
  var B = window.BRM, h = B.h, t = B.t, icon = B.icon;
  var TB = null, Q = null;

  function HZ() { return B.content.hafiz || {}; }
  function ready() { return (TB && Q) ? Promise.resolve() : Promise.all([B.data('tables'), B.data('quran')]).then(function (r) { TB = r[0]; Q = r[1]; }); }
  function plate() { return h('div', { class: 'plate', style: 'background-image:' + B.url('hafiz') }); }
  function cb(act, ic, label, main) { return h('button', { class: 'cb' + (main ? ' main' : ''), type: 'button', 'data-act': act, 'aria-label': label, title: label }, icon(ic)); }
  function goneBack() { return { el: h('section'), enter: function () { B.back(); } }; }
  function X() { var x = B.P().hafiz; ['open', 'k', 'at', 'done'].forEach(function (k) { if (!x[k] || typeof x[k] !== 'object') x[k] = {}; }); if (x.loop !== 3 && x.loop !== 5) x.loop = 1; return x; }

  // ---------- the parts, their units, and what the child has memorized ----------
  function juzStart(n) { return TB.quarters[(n - 1) * 8]; }
  function units(n) {   // from the part's last surah to its first
    var a = juzStart(n), b = n < 30 ? juzStart(n + 1) : [115, 1], out = [], s, from, to;
    for (s = a[0]; s <= Math.min(114, b[0]); s++) {
      from = s === a[0] ? a[1] : 1; to = s === b[0] ? b[1] - 1 : TB.nAyah[s - 1];
      if (to >= from) out.push({ juz: n, s: s, from: from, to: to, whole: from === 1 && to === TB.nAyah[s - 1] });
    }
    return out.reverse();
  }
  function juzVerses(n) { var out = []; units(n).reverse().forEach(function (u) { for (var a = u.from; a <= u.to; a++) out.push({ s: u.s, a: a, text: Q[u.s + ':' + a] }); }); return out; }
  function juzName(n) { var k = (HZ().names || {})[n]; return k ? t(k) : B.fill(t('hafiz.juz.n'), { n: B.num(n) }); }
  function isKnown(s, a) { var k = X().k[s]; return !!k && k.charAt(a - 1) === '1'; }
  function setKnown(s, a) { var x = X(), k = x.k[s] || '', n = TB.nAyah[s - 1]; while (k.length < n) k += '0'; x.k[s] = k.slice(0, a - 1) + '1' + k.slice(a); }
  function unitCount(u) { var c = 0, a; for (a = u.from; a <= u.to; a++) if (isKnown(u.s, a)) c++; return c; }
  function unitDone(u) { return unitCount(u) === u.to - u.from + 1; }
  function surahDone(s) { var a, n = TB.nAyah[s - 1]; for (a = 1; a <= n; a++) if (!isKnown(s, a)) return false; return true; }
  function juzDone(n) { return units(n).every(unitDone); }
  function isOpen(n) { return (HZ().openAtStart || [30]).indexOf(n) >= 0 || !!X().open[n]; }
  function openParts() { var out = [], n; for (n = 30; n >= 1; n--) if (isOpen(n)) out.push(n); return out; }
  // locked | open | done. A part whose every verse is marked is finished, and the part after it in the child's road is open.
  function state(n) {
    if (!isOpen(n)) return 'locked';
    if (!juzDone(n)) return 'open';
    var x = X(); if (!x.done[n]) { x.done[n] = 1; if (n > 1) x.open[n - 1] = 1; B.save(); }
    return 'done';
  }
  // ORDER KIDS15, R: the verses that learning asks of the app's reciter, not of the teacher: at the host the teacher's file of these does not hold that verse
  // alone (it holds a neighbour's sound, or its own and then the next one's; 39:6: about 41 minutes of sound). Surah:verse to who reads it. The offline builder
  // reads this table, so a part lists the file that is asked. The app's own memorizer holds the same verses (app.jsx, MEM86_KIDS_BY_RECITER).
  var READ_BY = { '2:18': 'reciter', '2:286': 'reciter', '5:117': 'reciter', '39:6': 'reciter', '41:3': 'reciter', '43:26': 'reciter', '43:27': 'reciter', '48:3': 'reciter', '48:4': 'reciter', '51:22': 'reciter', '51:23': 'reciter', '51:24': 'reciter', '56:86': 'reciter', '56:87': 'reciter', '89:29': 'reciter', '89:30': 'reciter' };
  function passMark() { return ((HZ().test || {}).pass) || 8; }
  function testSize() { return ((HZ().test || {}).questions) || 10; }

  // ---------- ORDER KIDS14, H4: the open part (part 30) comes to the device by itself ----------
  // When the map opens on a browser that can store, with the network on, and the part is neither whole nor stopped or deleted before:
  // on a mobile connection (or with "save data", or on a browser that names no connection: ORDER KIDS15, R) one row offers it and nothing is asked for before the tap; on any other it begins by
  // itself. While it runs one small line stands under the title with its percentage and a stop button; at its end a line for a few
  // seconds. No voice, no sound, nothing over the map. The download is the keeper's (off.auto): in the slow lane, after every sound.
  var starting = false;
  function keepStrip() {
    var n = (HZ().openAtStart || [30])[0], id = 'hz.' + n, name = juzName(n), box = h('div', { class: 'hz-keep', 'data-state': 'none', hidden: true }), later = false, may = false, gone = false, over = 0, un = null, pct = null;
    function held() { var r = B.LS.get(B.KEY.off, null) || {}; return !!(r.hold && r.hold[id]); }
    function now() {
      if (over) return 'done';
      var A = B.off && B.off.autoOf ? B.off.autoOf(id) : null, s;
      if (A && (A.consent || !B.netAsks())) return 'busy';
      if (!may || later || B.netDown || held() || !B.netAsks() || !B.marksOn()) return 'none';
      s = B.off.state(id); return s.state === 'done' || (s.state === 'busy' && !s.auto) ? 'none' : 'offer';
    }
    function words(key) { return B.fill(t(key), { juz: name }); }
    function paint() {
      if (gone) return;
      var s = now(), i;
      if (box.getAttribute('data-state') !== s) {
        box.setAttribute('data-state', s); box.hidden = s === 'none'; box.textContent = ''; pct = null;
        if (s === 'busy') { pct = h('bdi', { class: 'hz-k-p' });
          box.appendChild(h('p', { class: 'hz-k-line' }, h('span', { text: words('hafiz.offline.auto.busy') }), pct));
          box.appendChild(h('button', { class: 'btn s quiet', type: 'button', 'data-act': 'auto-stop', onclick: function () { B.off.drop(id); paint(); } }, h('span', { text: t('parents.offline.stop') }))); }
        if (s === 'done') box.appendChild(h('p', { class: 'hz-k-line', role: 'status' }, icon('check'), h('span', { text: words('hafiz.offline.auto.done') })));
        if (s === 'offer') { i = B.off.state(id);
          box.appendChild(h('p', { class: 'hz-k-line' }, h('span', { text: words('hafiz.offline.auto.offer') }), h('small', { class: 'hz-k-size' }, B.off.size(i.bytes - i.kept))));
          box.appendChild(h('p', { class: 'hz-k-note', text: t(B.netNamed() ? 'hafiz.offline.auto.offerNote' : 'hafiz.offline.auto.offerNoteUnknown') }));
          box.appendChild(h('div', { class: 'hz-k-acts' }, h('button', { class: 'btn s leaf', type: 'button', 'data-act': 'auto-get', onclick: function () { run(true); } }, h('span', { text: t('parents.offline.get') })),
            h('button', { class: 'btn s quiet', type: 'button', 'data-act': 'auto-later', onclick: function () { later = true; paint(); } }, h('span', { text: t('hafiz.offline.auto.later') })))); }
      }
      if (pct) pct.textContent = B.pct(B.off.state(id).p);
    }
    function run(consent) {
      B.off.auto(id, { consent: consent }).then(function (out) {
        if (gone) return;
        if (out.ok) { clearTimeout(over); over = setTimeout(function () { over = 0; paint(); }, 5000); }
        paint();
      });
      paint();
    }
    function begin() {
      if (starting || !B.canKeep() || !window.AbortController || B.netDown || held()) return;
      if (B.off && B.off.autoOf && B.off.autoOf(id)) { may = true; run(false); return; }   // it is on its way since an earlier entry
      starting = true;
      B.keptReady.then(B.offCalm).then(function (off) {
        var s = off.state(id);
        if (B.netDown || held() || s.state === 'done' || (s.state === 'busy' && !s.auto)) return null;
        return off.fits(id).then(function (ok) { if (!ok) return; may = true; if (!B.netAsks()) run(false); paint(); });
      }).catch(function () {}).then(function () { starting = false; });
    }
    un = B.onKeep(paint);
    return { el: box, begin: begin, leave: function () { gone = true; clearTimeout(over); if (un) un(); } };
  }

  // ---------- the map: thirty parts on the night sky, part 30 at the top ----------
  var mapTop = 0, mapFocus = 0;
  B.screens.hafiz = function () {
    var body = h('div', { class: 'body hz-map' }), strip = keepStrip(), el = h('section', null, plate(), B.bar(t('hafiz.title')), strip.el, body), gone = false, nodes = {}, marks = [], unKeep = null;
    function focus(n) {
      var b = nodes[n]; if (!b) return;
      body.scrollTop = Math.max(0, b.offsetTop - body.clientHeight / 2);
      b.classList.remove('hint'); void b.offsetWidth; b.classList.add('hint');
    }
    function toPart(m) { if (state(m) !== 'locked') { mapTop = body.scrollTop; B.go('juz', { n: m }); } else focus(m); }
    function lockedSheet(n) {
      var prev = juzName(n + 1);
      var sh = B.sheet({ name: 'locked', art: B.img('lock'), title: t('hafiz.locked.title'), body: B.fill(t('hafiz.locked.body'), { prev: prev }), onclose: function () { B.stopVoice(); },
        actions: [{ label: t('hafiz.locked.test'), cls: 'leaf', act: 'start-test', run: function () { mapTop = body.scrollTop; B.go('test', { juz: n }); } },
          { label: B.fill(t('hafiz.locked.learn'), { prev: prev }), cls: 'quiet', act: 'go-learn', run: function () { toPart(n + 1); } }] });
      sh.card.setAttribute('data-juz', String(n));
      var line = (HZ().lines || {}).locked; if (line && B.hasClip(line)) B.say(line, 6, {});
    }
    // ORDER KIDS14, H5: with no network a part that is not kept opens nothing: its words, and its place on the map stays
    function tap(n) { B.lineStop(); if (state(n) !== 'locked' && B.keepKnown() && B.shut('juz', { n: n })) { B.note(B.shutWords('juz')); B.netProbe(); return; } if (state(n) === 'locked') { B.sfx.wood(); lockedSheet(n); } else { mapTop = body.scrollTop; B.sfx.pop(); B.go('juz', { n: n }); } }
    function paintMarks() { marks.forEach(function (x) { x[0].setAttribute('aria-label', x[2].hidden || x[2].getAttribute('data-state') !== 'done' ? x[1] : x[1] + ' (' + t('hafiz.offline.juz.kept') + ')'); }); }
    // the "needs internet" sign on every part that is not kept, while the network is down
    function paintNet() {
      if (gone) return; var known = B.keepKnown(), n, b, need, sg;
      paintMarks();
      for (n in nodes) { b = nodes[n]; need = known && B.shut('juz', { n: n }); sg = b.querySelector('.kneed'); b.classList.toggle('need', need);
        if (need && !sg) b.firstChild.appendChild(B.needSign()); else if (!need && sg) sg.parentNode.removeChild(sg); }
    }
    function build() {
      var N = 30, STEP = 116, TOP = 62, HH = TOP + N * STEP + 30, NS = 'http://www.w3.org/2000/svg', pts = [], i, d = '';
      var sky = h('div', { class: 'hz-sky', style: 'height:calc(' + HH + ' * var(--u))' });
      for (i = 0; i < N; i++) pts.push([Math.round(195 + 98 * Math.sin(i * 1.92 + 0.6) + 22 * Math.cos(i * 0.83)), TOP + i * STEP + 52]);
      pts.forEach(function (q, k) { if (!k) { d = 'M' + q[0] + ' ' + q[1]; return; } var a = pts[k - 1], my = (a[1] + q[1]) / 2; d += ' C' + a[0] + ' ' + my + ' ' + q[0] + ' ' + my + ' ' + q[0] + ' ' + q[1]; });
      var svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
      svg.setAttribute('viewBox', '0 0 390 ' + HH); svg.setAttribute('class', 'hz-path'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('preserveAspectRatio', 'none'); path.setAttribute('d', d); svg.appendChild(path); sky.appendChild(svg);
      for (i = 0; i < 46; i++) sky.appendChild(h('i', { class: 'hz-st', 'aria-hidden': 'true', style: 'left:' + ((i * 137) % 90 + 4) + '%;top:calc(' + Math.round(16 + i * (HH - 60) / 46 + ((i * 53) % 44)) + ' * var(--u));--s:' + (0.45 + ((i * 29) % 10) / 16).toFixed(2) }));
      pts.forEach(function (q, k) {
        var n = N - k, st = state(n), name = juzName(n), tot = 0, got = 0;
        if (st === 'open') units(n).forEach(function (u) { tot += u.to - u.from + 1; got += unitCount(u); });
        var b = h('button', { class: 'hz-node', type: 'button', 'data-juz': String(n), 'data-state': st, 'aria-label': name, style: 'left:calc(' + q[0] + ' * var(--u));top:calc(' + q[1] + ' * var(--u))', onclick: function () { tap(n); } },
          h('span', { class: 'hz-disc', style: st === 'open' ? '--p:' + (tot ? Math.round(got / tot * 100) : 0) : null }, B.img(st === 'locked' ? 'node-locked' : 'node-open'), h('b', { text: B.num(n) }),
            st === 'locked' ? B.img('lock', 'hz-lock') : null, st === 'done' ? B.img('star', 'hz-star') : null),
          (HZ().names || {})[n] ? h('span', { class: 'label hz-name', text: name }) : null);
        nodes[n] = b; sky.appendChild(b);
        // ORDER KIDS14, H6: the kept mark, where neither the star nor the lock nor the name stands; a button's own name covers what is in
        // it, so the part's name carries the mark's words while it is kept
        if ((HZ().names || {})[n]) b.style.zIndex = String(Object.keys(HZ().names).filter(function (k) { return +k <= n; }).length);   // a part's name stands over the disc of the part below it
        var mk = B.kmark('hz.' + n, 'span', 'hafiz.offline.juz.kept'); if (mk) { b.firstChild.appendChild(mk); marks.push([b, name, mk]); }
      });
      body.appendChild(sky); paintNet(); unKeep = B.onKeep(paintNet); el.setAttribute('data-ready', '1'); el.setAttribute('data-open', openParts().join(','));
      body.scrollTop = mapTop; if (mapFocus) { var f = mapFocus; mapFocus = 0; focus(f); }
    }
    ready().then(function () { if (!gone) { build(); strip.begin(); } });   // the map's own data first
    return { el: el, enter: function () { B.firstLine('sec.hafiz', 'sec.hafiz'); }, leave: function () { gone = true; if (unKeep) unKeep(); strip.leave(); mapTop = body.scrollTop; } };
  };

  // ---------- a part: its units, from the last surah to the first ----------
  var unitTop = {};
  B.screens.juz = function (p) {
    var n = Number(p && p.n); if (!(n >= 1 && n <= 30)) return goneBack();
    var body = h('div', { class: 'body hz-units' }), el = h('section', null, plate(), B.bar(juzName(n)), body), gone = false;
    el.setAttribute('data-juz', String(n));
    ready().then(function () {
      if (gone) return; if (!isOpen(n)) { B.back(); return; }
      var list = units(n);
      list.forEach(function (u) {
        var tot = u.to - u.from + 1, k = unitCount(u), done = k === tot;
        var sub = u.whole ? B.plural('ayah', tot) : B.fill(t('hafiz.surah.part'), { from: B.num(u.from), to: B.num(u.to) });
        body.appendChild(h('button', { class: 'panel hz-unit', type: 'button', 'data-s': String(u.s), 'data-from': String(u.from), 'data-to': String(u.to), 'data-state': done ? 'done' : k ? 'on' : 'new',
          onclick: function () { unitTop[n] = body.scrollTop; B.sfx.paper(); B.go('learn', { juz: n, s: u.s }); } },
          h('span', { class: 'hz-u-n', text: B.num(u.s) }),
          h('span', { class: 'hz-u-tt' }, h('b', { text: TB.names[u.s - 1] }), h('small', { text: sub })),
          done ? h('span', { class: 'label honey hz-u-done' }, icon('check'), h('span', { text: t('hafiz.surah.done') })) : null,
          h('span', { class: 'hz-u-go' + (done ? ' quiet' : '') }, h('span', { text: t(done ? 'hafiz.learn.review' : k ? 'hafiz.learn.continue' : 'hafiz.learn.start') })),
          h('span', { class: 'ad-prog hz-u-prog' }, h('i', { style: 'width:' + (k / tot * 100).toFixed(1) + '%' }))));
      });
      el.setAttribute('data-ready', '1'); el.setAttribute('data-units', String(list.length)); el.setAttribute('data-state', state(n));
      body.scrollTop = unitTop[n] || 0;
    });
    return { el: el, leave: function () { gone = true; } };
  };

  // the file read before a verse: the basmala (surah 1, verse 1) before verse 1 of every surah but the first and the ninth
  B.leadBefore = function (surah, ayah) { return Number(ayah) === 1 && Number(surah) !== 1 && Number(surah) !== 9 ? '001001' : 'none'; };

  // ---------- memorizing a unit, verse by verse ----------
  B.screens.learn = function (p) {
    var n = Number(p && p.juz), s = Number(p && p.s); if (!(n >= 1 && n <= 30) || !(s >= 1 && s <= 114)) return goneBack();
    var L = HZ().lines || {}, x = X(), u = null, key = '', cur = 0, total = 0, gone = false, ctl = null, token = 0, heard = false, hidden = false, waiting = false, closing = false, tm = null;
    var lab = h('span', { class: 'label hz-ay' }), place = h('span', { class: 'label hz-place' }), bar = h('i'), prog = h('div', { class: 'ad-prog' }, bar);
    var bas = h('p', { class: 'quran hz-bas', hidden: true }), ay = h('span', { class: 'ay' }), num = h('span', { class: 'n' }), verse = h('p', { class: 'quran hz-q' }, ay, num);
    var cover = h('div', { class: 'hz-cover', hidden: true, 'aria-hidden': 'true' }, icon('eyeoff'));
    var vbox = h('div', { class: 'hz-vbox' }, h('div', { class: 'hz-vin' }, bas, verse)), vwrap = h('div', { class: 'hz-vwrap' }, vbox, cover);
    var loopBox = h('div', { class: 'hz-loop', role: 'group', 'aria-label': t('hafiz.learn.loop') }, icon('loop'));
    [1, 3, 5].forEach(function (k) { loopBox.appendChild(h('button', { type: 'button', 'data-loop': String(k), 'aria-pressed': String(x.loop === k), text: B.num(k), onclick: function () { x.loop = k; B.save(); paintLoop(); } })); });
    var hideB = h('button', { class: 'btn s quiet hz-hide', type: 'button', 'data-act': 'hide' });
    var knowB = h('button', { class: 'btn leaf hz-know', type: 'button', 'data-act': 'know', disabled: true }, icon('check'), h('span', { text: t('hafiz.learn.know') }));
    var bPrev = cb('prev', 'prev', t('player.prev')), bMain = cb('listen', 'sound', t('hafiz.learn.listen'), true), bNext = cb('next', 'next', t('hafiz.learn.next'));
    var card = h('div', { class: 'panel orn hz-card' }, h('div', { class: 'hz-head' }, lab, h('span', { class: 'sp' }), place), prog, vwrap, h('div', { class: 'hz-tools' }, loopBox, hideB), knowB);
    // ORDER KIDS14, H5: a verse whose file is not on the device while the network is down says so; its time passes and the unit goes on
    var need = h('p', { class: 'src-line hz-need', role: 'status', hidden: true }, icon('nonet'), h('span', { text: t('offline.verse.needNet') })); card.insertBefore(need, vwrap.nextSibling);
    var titleEl = B.bar(' '), el = h('section', null, plate(), titleEl, card, h('div', { class: 'story-ctl' }, h('div', { class: 'ctl-row' }, bPrev, bMain, bNext)));
    el.setAttribute('data-juz', String(n)); el.setAttribute('data-s', String(s));

    function paintLoop() { var b = loopBox.querySelectorAll('button'), i; for (i = 0; i < b.length; i++) b[i].setAttribute('aria-pressed', String(Number(b[i].getAttribute('data-loop')) === x.loop)); }
    function paintHide() {
      hideB.textContent = ''; hideB.appendChild(icon(hidden ? 'eye' : 'eyeoff')); hideB.appendChild(h('span', { text: t(hidden ? 'hafiz.learn.show' : 'hafiz.learn.hide') }));
      hideB.setAttribute('aria-pressed', String(hidden)); vwrap.classList.toggle('hid', hidden); cover.hidden = !hidden;
    }
    function mainMode(m) {   // listen | pause | resume
      bMain.textContent = ''; bMain.appendChild(icon(m === 'pause' ? 'pause' : m === 'resume' ? 'play' : 'sound'));
      bMain.setAttribute('data-act', m); bMain.setAttribute('aria-label', t(m === 'pause' ? 'player.pause' : m === 'resume' ? 'player.resume' : 'hafiz.learn.listen')); bMain.title = bMain.getAttribute('aria-label');
    }
    function paintKnow() {
      var known = isKnown(s, cur);
      knowB.disabled = !(known || heard); knowB.classList.toggle('done', known); knowB.setAttribute('aria-pressed', String(known));
      el.setAttribute('data-heard', heard ? '1' : '0'); el.setAttribute('data-known', known ? '1' : '0');
    }
    function paintProg() { var k = unitCount(u); bar.style.width = (k / total * 100).toFixed(1) + '%'; el.setAttribute('data-marked', String(k)); }
    function stop() { token++; clearTimeout(tm); if (ctl) { ctl.stop(); ctl = null; } ay.classList.remove('now'); bas.classList.remove('now'); waiting = false; }
    function wake() { if (!heard) { heard = true; paintKnow(); if (!isKnown(s, cur)) { knowB.classList.remove('wake'); void knowB.offsetWidth; knowB.classList.add('wake'); } } }
    // first: the reading that opens a verse (not "listen" again). Before verse 1 of a surah that opens with the basmala, the
    // basmala is read once from the same folder and its line is the lit line; it is not a verse and nothing counts it.
    function play(first) {
      stop(); need.hidden = true; if (gone || closing) return; var my = token, list = [], i, text = Q[s + ':' + cur], lead = null;
      for (i = 0; i < x.loop; i++) list.push(cur);
      if (first && B.leadBefore(s, cur) !== 'none') lead = { surah: 1, ayah: 1,
        on: function () { if (my === token) { ay.classList.remove('now'); bas.classList.add('now'); } },
        off: function () { bas.classList.remove('now'); if (my === token) ay.classList.add('now'); } };
      mainMode('pause'); if (!lead) ay.classList.add('now');
      ctl = B.recite(s, list, {
        kept: true, missing: function () { if (my === token && B.netDown) need.hidden = false; },
        lead: lead,
        base: READ_BY[s + ':' + cur] === 'reciter' ? B.RECITER : B.TEACHER,   // learning: the sheikh with children repeating; a verse whose file does not come is read by the app's reciter
        // ORDER KIDS16, C2: the sheikh's file has the children's repetition inside it; the reciter's has none, so between two readings of such a verse the child
        // is given the time to repeat it: the pause of the app's memorizer (app.jsx ADNAN_PAUSE_*: the reading's own time by 1.15, from 1.5 to 9 seconds)
        gap: READ_BY[s + ':' + cur] === 'reciter' ? function (ms) { if (my === token) wake(); return Math.min(9000, Math.max(1500, ms * 1.15)); } : null,
        est: function () { return Math.max(3, text.length * 0.1); },
        ayah: function (k) { if (my === token && k > 0) wake(); },   // the first reading has ended
        end: function () { if (my !== token) return; ay.classList.remove('now'); mainMode('listen'); wake(); },
        blocked: function () { if (my === token) mainMode('resume'); }
      });
    }
    function show(a, auto) {
      stop(); need.hidden = true; B.lineStop(); cur = Math.max(u.from, Math.min(u.to, a)); x.at[key] = cur; B.save();
      heard = false; hidden = false; paintHide();
      var text = Q[s + ':' + cur];
      el.setAttribute('data-ayah', s + ':' + cur);
      lab.textContent = B.fill(t('hafiz.learn.ayah'), { n: B.num(cur) });
      place.textContent = B.fill(t('hafiz.test.count'), { n: B.num(cur - u.from + 1), total: B.num(total) });
      ay.textContent = text; ay.setAttribute('data-ayah', s + ':' + cur); num.textContent = B.num(cur);
      bas.hidden = B.leadBefore(s, cur) === 'none'; bas.textContent = ''; if (!bas.hidden) bas.appendChild(h('span', { class: 'b', text: Q['1:1'] }));   // the opening line of a surah, from the same file
      vbox.scrollTop = 0; knowB.classList.remove('wake'); paintKnow(); paintProg(); mainMode('listen');
      bPrev.disabled = cur === u.from;
      if (auto === false) return;
      var my = token; waiting = true;
      var go = function () { if (my !== token || gone) return; waiting = false; tm = setTimeout(function () { if (my === token) play(true); }, 320); };
      if (!L.learnIntro || !B.firstLine('h.learn', L.learnIntro, { end: go })) go();
    }
    function nextUnknown(after) { var a; for (a = after + 1; a <= u.to; a++) if (!isKnown(s, a)) return a; for (a = u.from; a <= after; a++) if (!isKnown(s, a)) return a; return 0; }
    // the unit's last verse has been marked: the surah's line and tree when the whole surah is known, the part's when the part is
    function finish() {
      closing = true; stop(); el.setAttribute('data-done', '1'); [knowB, hideB, bPrev, bMain, bNext].forEach(function (b) { b.disabled = true; });
      var whole = surahDone(s), part = juzDone(n), name = TB.names[s - 1], back = function () { if (!gone) B.back(); };
      if (whole) B.count('surahs', 1);
      if (part) {
        x.done[n] = 1; if (n > 1) x.open[n - 1] = 1; B.save(); el.setAttribute('data-juz-done', '1');
        if (whole) B.earn('surah', 's' + s, name, { quiet: true });
        var title = n > 1 ? B.fill(t('hafiz.learn.juz.opened'), { juz: juzName(n - 1) }) : t('hafiz.learn.juz.done'), home = function () { if (gone) return; mapFocus = n > 1 ? n - 1 : 0; mapTop = 0; history.go(-2); };
        B.line(L.juzDone, { sure: true, end: function () { if (gone) return; if (!B.earn('juz', 'done' + n, juzName(n), { title: title, then: home })) home(); } });
        return;
      }
      if (whole) { B.line(L.surahDone, { sure: true, end: function () { if (gone) return; if (!B.earn('surah', 's' + s, name, { title: t('hafiz.learn.surah.done'), then: back })) back(); } }); return; }
      tm = setTimeout(back, 1300);
    }
    knowB.addEventListener('click', function () {
      if (closing) return;
      if (!isKnown(s, cur)) {
        setKnown(s, cur); B.save(); B.sfx.pop(); B.burst(card, 'stars', 7); knowB.classList.remove('wake'); paintKnow(); paintProg();
        if (unitDone(u)) return finish();
        var my = token; tm = setTimeout(function () { if (my === token && !gone) show(nextUnknown(cur) || cur); }, 750); return;
      }
      var nx = nextUnknown(cur); if (nx) show(nx);
    });
    hideB.addEventListener('click', function () { hidden = !hidden; paintHide(); B.sfx.paper(); });
    bMain.addEventListener('click', function () {
      if (closing) return; var m = bMain.getAttribute('data-act');
      if (waiting) { B.lineStop(); return play(true); }
      if (m === 'pause' && ctl && !ctl.done) { ctl.pause(); mainMode('resume'); }
      else if (m === 'resume' && ctl && !ctl.done) { ctl.resume(); mainMode('pause'); }
      else play();
    });
    bNext.addEventListener('click', function () { if (closing) return; B.sfx.paper(); if (cur < u.to) show(cur + 1); else { var nx = nextUnknown(cur); if (nx && nx !== cur) show(nx); else B.back(); } });
    bPrev.addEventListener('click', function () { if (closing) return; B.sfx.paper(); if (cur > u.from) show(cur - 1); });

    ready().then(function () {
      if (gone) return;
      u = units(n).filter(function (q) { return q.s === s; })[0]; if (!u || !isOpen(n)) { B.back(); return; }
      key = s + ':' + u.from; total = u.to - u.from + 1;
      var pill = titleEl.querySelector('.pill'); if (pill) pill.textContent = TB.names[s - 1];
      el.setAttribute('data-from', String(u.from)); el.setAttribute('data-to', String(u.to)); el.setAttribute('data-ready', '1');
      var at = Number(x.at[key]); paintLoop();
      show((at >= u.from && at <= u.to) ? at : (nextUnknown(u.to) || u.from));
    });
    return { el: el, leave: function () { gone = true; stop(); },
      hide: function () { if (ctl && !ctl.done) { ctl.pause(); mainMode('resume'); } },
      test: { state: function () { return { ayah: cur, heard: heard, known: u ? isKnown(s, cur) : false, marked: u ? unitCount(u) : 0, total: total, loop: x.loop, hidden: hidden, closing: closing }; } } };
  };

  // ---------- "complete the verse": one round of questions in a host (the test, and the free practice game) ----------
  // o: { questions: [...], end(right, total) }
  function Round(host, o) {
    var qs = o.questions, i = -1, right = 0, ctl = null, tm = null, answered = false, over = false;
    var count = h('span', { class: 'label hz-qn' }), dots = h('div', { class: 'hz-qdots', 'aria-hidden': 'true' });
    var verse = h('p', { class: 'quran hz-qv' }), from = h('p', { class: 'src-line hz-from', hidden: true }), scroll = h('div', { class: 'hz-qscroll' }, h('div', { class: 'hz-qin' }, verse, from));
    var choices = h('div', { class: 'hz-choices' });
    var nextB = h('button', { class: 'btn leaf hz-nextq off', type: 'button', 'data-act': 'next-q', disabled: true }, h('span', { text: t('player.next') }), icon('next'));
    var card = h('div', { class: 'panel orn hz-qcard' }, h('div', { class: 'hz-qhead' }, count, h('span', { class: 'sp' }), dots), h('p', { class: 'read small hz-ask', text: t('hafiz.test.ask') }), scroll, choices, nextB);
    qs.forEach(function () { dots.appendChild(h('i')); });
    host.textContent = ''; host.appendChild(card);
    function stop() { clearTimeout(tm); if (ctl) { ctl.stop(); ctl = null; } }
    function show(k) {
      stop(); i = k; answered = false; var q = qs[i];
      card.setAttribute('data-q', String(i)); card.setAttribute('data-ayah', q.s + ':' + q.a); card.removeAttribute('data-answer');
      count.textContent = B.fill(t('hafiz.test.count'), { n: B.num(i + 1), total: B.num(qs.length) });
      // the verse up to its ending (a slice of the source), then an empty place drawn as a shape, never as letters
      verse.textContent = ''; verse.appendChild(h('span', { class: 'ay', 'data-part': 'prompt', text: q.prompt })); verse.appendChild(document.createTextNode(' ')); verse.appendChild(h('span', { class: 'hz-gap', 'aria-hidden': 'true' }));
      from.hidden = true; from.textContent = ''; nextB.disabled = true; nextB.classList.add('off'); nextB.classList.remove('wake'); scroll.scrollTop = 0; choices.textContent = '';
      q.choices.forEach(function (c, ci) { choices.appendChild(h('button', { class: 'hz-ch quran', type: 'button', 'data-act': 'choice', 'data-k': String(ci), text: c.text, onclick: function () { answer(ci); } })); });
    }
    function answer(ci) {
      if (answered || over) return; answered = true; var q = qs[i], ok = !!q.choices[ci].right, btns = choices.children, k;
      for (k = 0; k < btns.length; k++) { btns[k].disabled = true; if (q.choices[k].right) btns[k].classList.add('right', 'yes'); }
      if (ok) { right++; B.sfx.pop(); B.burst(card, 'stars', 6); } else { btns[ci].classList.add('wrong', 'nope'); B.sfx.wood(); }
      dots.children[i].className = ok ? 'ok' : 'no'; card.setAttribute('data-answer', ok ? 'right' : 'wrong'); card.setAttribute('data-right', String(right));
      // the whole verse as the source has it, with its surah's name; the reciter reads it
      var ay = h('span', { class: 'ay', 'data-ayah': q.s + ':' + q.a, text: q.text });
      verse.textContent = ''; verse.appendChild(ay); verse.appendChild(h('span', { class: 'n', text: B.num(q.a) }));
      from.textContent = ''; from.appendChild(icon('book')); from.appendChild(h('span', { text: TB.names[q.s - 1] })); from.hidden = false;
      nextB.disabled = false; nextB.classList.remove('off'); scroll.scrollTop = 0;
      tm = setTimeout(function () {
        ay.classList.add('now');
        ctl = B.recite(q.s, [q.a], { kept: true, missing: function () { if (B.netDown) from.appendChild(h('span', { class: 'src-line hz-need' }, icon('nonet'), h('span', { text: t('offline.verse.needNet') }))); }, est: function () { return Math.max(3, q.text.length * 0.1); },
          end: function () { ay.classList.remove('now'); nextB.classList.add('wake'); },
          blocked: function (c) { ay.classList.remove('now'); if (ctl) ctl.stop(); nextB.classList.add('wake'); } });
      }, 520);
    }
    nextB.addEventListener('click', function () { if (over) return; B.sfx.paper(); if (i + 1 < qs.length) show(i + 1); else { over = true; stop(); o.end(right, qs.length); } });
    show(0);
    return { stop: function () { over = true; stop(); }, state: function () { return { i: i, n: qs.length, right: right, answered: answered, over: over }; } };
  }

  // ---------- the test that opens part n: ten questions on part n+1 ----------
  B.screens.test = function (p) {
    var n = Number(p && p.juz); if (!(n >= 1 && n <= 29)) return goneBack();
    var L = HZ().lines || {}, host = h('div', { class: 'body hz-test' }), el = h('section', null, plate(), B.bar(t('hafiz.test.title')), host), gone = false, round = null, tries = 0;
    el.setAttribute('data-juz', String(n)); el.setAttribute('data-on', String(n + 1));
    function toPrev() { if (isOpen(n + 1)) B.go('juz', { n: n + 1 }, { replace: true }); else { mapFocus = n + 1; B.back(); } }
    function result(right, total) {
      if (gone) return; round = null;
      var need = Math.min(passMark(), total), pass = right >= need, name = juzName(n), prev = juzName(n + 1), score = h('p', { class: 'label honey hz-score', text: B.fill(t('hafiz.test.score'), { score: B.num(right), total: B.num(total) }) });
      var acts = h('div', { class: 'hz-res-acts' }), card;
      el.setAttribute('data-result', pass ? 'pass' : 'fail'); el.setAttribute('data-score', String(right));
      if (pass) {
        X().open[n] = 1; B.save();
        acts.appendChild(h('button', { class: 'btn leaf', type: 'button', 'data-act': 'open-juz', text: B.fill(t('hafiz.test.open'), { juz: name }), onclick: function () { var go = function () { if (!gone) B.go('juz', { n: n }, { replace: true }); }; B.lineStop(true); if (!B.earn('juz', 'open' + n, name, { then: go })) go(); } }));
        card = h('div', { class: 'panel orn hz-result' }, h('div', { class: 'hz-res-art' }, B.img('star')), h('h2', { text: B.fill(t('hafiz.test.pass.title'), { juz: name }) }), score, acts);
      } else {
        acts.appendChild(h('button', { class: 'btn', type: 'button', 'data-act': 'retry', text: t('hafiz.test.retry'), onclick: function () { B.lineStop(); begin(); } }));
        acts.appendChild(h('button', { class: 'btn quiet', type: 'button', 'data-act': 'go-learn', text: B.fill(t('hafiz.locked.learn'), { prev: prev }), onclick: function () { toPrev(); } }));
        card = h('div', { class: 'panel orn hz-result' }, h('div', { class: 'hz-res-art' }, B.img('star-pale')), h('h2', { text: t('hafiz.test.fail.title') }),
          h('p', { class: 'sheet-body', text: B.fill(t('hafiz.test.fail.body'), { need: B.num(need), total: B.num(total), prev: prev }) }), score, acts);
      }
      host.textContent = ''; host.appendChild(card);
      if (pass) { B.burst(card, 'stars', 12); B.sfx.leaves(); B.line(L.pass, { sure: true, end: function () { if (!gone) B.earn('juz', 'open' + n, name, {}); } }); }
      else B.line(L.fail);
    }
    function begin() {
      if (gone) return; tries++; el.removeAttribute('data-result'); el.setAttribute('data-try', String(tries));
      var qs = B.Quiz.attempt(juzVerses(n + 1), testSize());
      if (!qs.length) { B.back(); return; }
      round = Round(host, { questions: qs, end: result });
    }
    ready().then(function () {
      if (gone) return; if (isOpen(n)) { B.go('juz', { n: n }, { replace: true }); return; }
      el.setAttribute('data-ready', '1');
      host.appendChild(h('div', { class: 'panel orn hz-result hz-wait' }, h('div', { class: 'hz-res-art' }, B.img('node-open')), h('h2', { text: t('hafiz.test.ask') })));
      B.line(L.testIntro, { sure: true, end: function () { if (!round && !el.hasAttribute('data-result')) begin(); }, hold: 500 });
    });
    return { el: el, leave: function () { gone = true; if (round) round.stop(); }, test: { state: function () { return round ? round.state() : null; } } };
  };

  // what the free practice game takes from here
  B.Hafiz = { ready: ready, openParts: openParts, juzName: juzName, juzVerses: juzVerses, Round: Round, units: units, state: state, plate: plate };
})();
