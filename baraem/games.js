/* Baraem Ezik (KIDS2) - the six games: the wudu order, the pairs, the colouring pages, complete-the-verse as free
   practice, the dhikr and its time, the tasbih counter. Very simple, each playable to its end by a small child: no
   clock, no losing, no score that shames; each says its line at the start and ends calmly (a tree the first time).
   A dhikr on a card is the exact slice the content file gives, checked against its source before it is drawn. The
   pictures are objects, water, hands and feet only. No Arabic literal in this file. */
(function () {
  'use strict';
  var B = window.BRM, h = B.h, t = B.t, icon = B.icon, NS = 'http://www.w3.org/2000/svg';

  function G() { return B.content.games || {}; }
  function plate() { return h('div', { class: 'plate', style: 'background-image:' + B.url('games') }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1, j, x; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function title(k) { return t((G()[k] || {}).titleKey || ('games.' + k)); }
  function noColon(s) { return String(s == null ? '' : s).replace(/\s*:\s*$/, ''); }
  function goneBack() { return { el: h('section'), enter: function () { B.back(); } }; }

  // the frame every game shares: the plate, the bar with the game's name, a body
  function frame(k, cls) {
    var body = h('div', { class: 'body gm-body ' + (cls || '') }), el = h('section', null, plate(), B.bar(title(k)), body);
    el.setAttribute('data-game', k);
    body.addEventListener('pointerdown', function () { B.lineStop(); }, true);   // a finger on the game ends the companion's line
    return { el: el, body: body };
  }
  function intro(k, end) { var id = (G()[k] || {}).intro; if (id) B.line(id, { hold: 600, sure: !!end, end: end }); else if (end) end(); }
  // the calm end of a game: its name, a star, "play again" and the way back; counted for the week's report, a tree the first time
  function finish(F, k, again) {
    var P = B.P(); P.games[k] = (P.games[k] || 0) + 1; B.save(); B.count('games', 1); F.el.setAttribute('data-done', String(P.games[k]));
    var card = h('div', { class: 'panel orn gm-end' }, h('div', { class: 'gm-end-art' }, B.img('star')), h('h2', { text: title(k) }),
      h('div', { class: 'gm-end-acts' },
        h('button', { class: 'btn leaf', type: 'button', 'data-act': 'again', onclick: function () { B.lineStop(); F.el.removeAttribute('data-done'); again(); } }, icon('again'), h('span', { text: t('games.again') })),
        h('button', { class: 'btn quiet', type: 'button', 'data-act': 'end-back', text: t('common.back'), onclick: function () { B.back(); } })));
    F.body.textContent = ''; F.body.appendChild(card); B.burst(card, 'stars', 10); B.sfx.leaves();
    if (!B.earn('game', k, title(k))) B.fb('right');
  }

  // ---------- the games' home ----------
  B.screens.games = function () {
    var body = h('div', { class: 'body gm-home' }), el = h('section', null, plate(), B.bar(t('games.title')), body), P = B.P();
    (G().order || []).forEach(function (k) {
      if (!GAMES[k]) return;
      body.appendChild(h('button', { class: 'gm-card', type: 'button', 'data-game': k, onclick: function () { B.sfx.pop(); B.go('game', { k: k }); } },
        h('span', { class: 'pic' }, B.img('gm-' + k)), P.games[k] ? h('span', { class: 'seen' }, icon('check')) : null, h('b', { text: title(k) })));
    });
    return { el: el, enter: function () { B.firstLine('sec.games', 'sec.games'); } };
  };
  B.screens.game = function (p) { var k = p && p.k; return GAMES[k] ? GAMES[k]() : goneBack(); };
  var GAMES = {};

  // ---------- 1. the wudu: seven cards to put in order, three in a row ----------
  // a girl's own cards (KIDS4, A8.4): the pictures the wudu lesson shows her; the head step has no figure.
  var WUDU_GIRL = { wu1: 1, wu3: 1, wu4: 1, wu5: 1, wu6: 1, wu7: 1 };
  GAMES.wudu = function () {
    var F = frame('wudu', 'gm-wudu'), girl = (B.child() || {}).gender === 'girl', steps = (G().wudu || {}).steps || [], N = steps.length, gone = false, order = [], sel = -1, locked = false, ctl = null, tm = null, slots = [], dh = {}, drag = null, skipClick = false;
    var grid = h('div', { class: 'wu-grid' }), capP = h('p', { class: 'read wu-text' }), capD = h('p', { class: 'read dhikr wu-dh', hidden: true }), cap = h('div', { class: 'panel wu-cap idle' }, capP, capD);
    var check = h('button', { class: 'btn leaf wu-check', type: 'button', 'data-act': 'check' }, icon('check'), h('span', { text: t('games.check') }));
    var hint = h('p', { class: 'label gm-hint', text: t('games.wudu.hint') });
    function caption(si) {   // the words of a step under the cards; returns their narration
      var st = steps[si], nar = new B.Narration(), d = dh[st.id];
      cap.classList.remove('idle'); capD.hidden = !d; capP.textContent = ''; capD.textContent = '';
      nar.speak(nar.block(capP, d ? noColon(st.text) : st.text)); if (d) nar.speak(nar.block(capD, d, { phrases: true }));
      nar.seal(); nar.rest(); cap.setAttribute('data-step', st.id); return nar;
    }
    function paint() {
      slots.forEach(function (s, pos) { s.classList.toggle('sel', pos === sel); });
      F.el.setAttribute('data-order', order.map(function (si) { return steps[si].id; }).join(','));
    }
    function draw() {
      grid.textContent = ''; slots = [];
      order.forEach(function (si, pos) {
        var st = steps[si], slot = h('div', { class: 'wu-slot', 'data-pos': String(pos) }, h('button', { class: 'wu-card', type: 'button', 'data-step': st.id, 'aria-label': st.text }, B.img('g-' + st.id + (girl && WUDU_GIRL[st.id] ? 'g' : ''))), h('span', { class: 'wu-n', text: B.num(pos + 1) }));
        slots.push(slot); grid.appendChild(slot);
      });
      grid.appendChild(check);   // beside the seventh card, in the room the third row leaves
      paint();
    }
    function swap(a, b) {
      var x = order[a]; order[a] = order[b]; order[b] = x; sel = -1; draw(); B.sfx.wood();
      [a, b].forEach(function (p) { slots[p].firstChild.classList.add('yes'); });
    }
    function win() {
      locked = true; sel = -1; paint(); slots.forEach(function (s) { s.classList.add('ok'); }); check.hidden = true; hint.style.visibility = 'hidden'; B.sfx.leaves(); B.burst(F.body, 'stars', 9);
      F.el.setAttribute('data-won', '1'); tm = setTimeout(function () { read(0); }, 900);
    }
    // the order is right: the companion reads the seven steps, one after another
    function read(i) {
      if (gone) return; slots.forEach(function (s, pos) { s.classList.toggle('now', pos === i); });
      if (i >= N) { tm = setTimeout(function () { if (!gone) finish(F, 'wudu', start); }, 600); return; }
      var st = steps[i], nar = caption(i), go = function (ms) { tm = setTimeout(function () { read(i + 1); }, ms); };
      F.el.setAttribute('data-reading', st.id);
      if (!B.hasClip(st.id)) { cap.classList.add('silent'); go(2300); return; }
      cap.classList.remove('silent'); nar.none();
      ctl = B.sayNar(st.id, nar, { end: function () { nar.rest(); go(420); }, blocked: function (c) { c.stop(); nar.rest(); go(2300); } });
    }
    grid.addEventListener('pointerdown', function (e) {
      var c = e.target.closest ? e.target.closest('.wu-card') : null; if (!c || locked) return;
      drag = { card: c, pos: Number(c.parentNode.getAttribute('data-pos')), x: e.clientX, y: e.clientY, on: false, id: e.pointerId };
    });
    grid.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on && Math.abs(dx) + Math.abs(dy) > 10) { drag.on = true; drag.card.classList.add('drag'); try { grid.setPointerCapture(e.pointerId); } catch (x) {} }
      if (drag.on) drag.card.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(1.06)';
    });
    function drop(e) {
      if (!drag || e.pointerId !== drag.id) return; var d = drag, best = -1, i, r; drag = null;
      d.card.classList.remove('drag'); d.card.style.transform = ''; if (!d.on) return;
      skipClick = true; setTimeout(function () { skipClick = false; }, 80);
      for (i = 0; i < slots.length; i++) { r = slots[i].getBoundingClientRect(); if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) best = i; }
      if (best >= 0 && best !== d.pos && e.type === 'pointerup') swap(d.pos, best);
    }
    grid.addEventListener('pointerup', drop); grid.addEventListener('pointercancel', drop);
    grid.addEventListener('click', function (e) {
      if (skipClick || locked) return; var c = e.target.closest ? e.target.closest('.wu-card') : null; if (!c) return;
      var pos = Number(c.parentNode.getAttribute('data-pos'));
      if (sel < 0) { sel = pos; paint(); caption(order[pos]); B.sfx.paper(); } else if (sel === pos) { sel = -1; paint(); } else swap(sel, pos);
    });
    check.addEventListener('click', function () {
      if (locked) return; var wrong = 0;
      order.forEach(function (si, pos) { var ok = si === pos, s = slots[pos]; s.classList.remove('no', 'ok'); void s.offsetWidth; s.classList.add(ok ? 'ok' : 'no'); if (!ok) wrong++; });
      if (!wrong) return win();
      B.sfx.wood(); B.fb('wrong'); clearTimeout(tm); tm = setTimeout(function () { slots.forEach(function (s) { s.classList.remove('no', 'ok'); }); }, 1900);
    });
    function start() {
      clearTimeout(tm); if (ctl) { ctl.stop(); ctl = null; } locked = false; sel = -1; F.el.removeAttribute('data-won'); F.el.removeAttribute('data-reading');
      do { order = shuffle(steps.map(function (s, i) { return i; })); } while (N > 1 && order.every(function (si, pos) { return si === pos; }));
      check.hidden = false; hint.style.visibility = ''; capP.textContent = ''; capD.textContent = ''; capD.hidden = true; cap.classList.remove('silent'); cap.classList.add('idle');
      F.body.textContent = ''; F.body.appendChild(hint); F.body.appendChild(grid); F.body.appendChild(cap); draw();
    }
    return { el: F.el,
      enter: function () {
        // a step's dhikr is drawn only when it equals its source
        Promise.all(steps.map(function (st) { return st.dhikr ? B.slice(st.dhikr).catch(function () { return null; }) : Promise.resolve(null); })).then(function (r) {
          if (gone) return; steps.forEach(function (st, i) { if (r[i] != null) dh[st.id] = r[i]; }); start(); intro('wudu');
        });
      },
      leave: function () { gone = true; clearTimeout(tm); if (ctl) ctl.stop(); } };
  };

  // ---------- 2. the pairs: six, then eight ----------
  GAMES.match = function () {
    var F = frame('match', 'gm-match'), names = (G().match || {}).pairs || [], IMG = ['mosque', 'mushaf', 'crescent', 'fanous', 'palm', 'dates', 'rug', 'beads', 'ewer', 'star', 'kaaba', 'lamp'];
    var rounds = [6, 8], r = 0, cards = [], open = [], busy = false, left = 0, gone = false, tm = null, grid = h('div', { class: 'mt-grid' }), marks = h('div', { class: 'gm-rounds', 'aria-hidden': 'true' });
    function down(c) { c.up = false; c.el.classList.remove('up'); c.el.setAttribute('aria-pressed', 'false'); c.el.setAttribute('aria-label', title('match')); }
    function deal() {
      if (gone) return; var n = rounds[r], pick = shuffle(IMG.map(function (x, i) { return i; })).slice(0, n), deck = shuffle(pick.concat(pick));
      grid.textContent = ''; grid.setAttribute('data-n', String(n)); cards = []; open = []; left = n; busy = false;
      deck.forEach(function (pi, k) {
        var b = h('button', { class: 'mt-card', type: 'button', 'data-k': String(k), 'aria-pressed': 'false', 'aria-label': title('match'), onclick: function () { flip(k); } },
          h('span', { class: 'mt-in' }, h('span', { class: 'mt-back' }), h('span', { class: 'mt-face' }, B.img('m-' + IMG[pi]))));
        cards.push({ el: b, p: pi, up: false, done: false }); grid.appendChild(b);
      });
      marks.textContent = ''; rounds.forEach(function (x, i) { marks.appendChild(h('i', { class: i < r ? 'ok' : i === r ? 'on' : '' })); });
      F.el.setAttribute('data-round', String(r + 1)); F.el.setAttribute('data-left', String(left)); F.el.setAttribute('data-cards', String(deck.length));
    }
    function roundEnd() {
      if (gone) return;
      if (r < rounds.length - 1) { r++; B.burst(F.body, 'stars', 8); B.fb('right'); tm = setTimeout(deal, 1700); }
      else finish(F, 'match', start);
    }
    function flip(k) {
      var c = cards[k]; if (busy || !c || c.up || c.done) return;
      c.up = true; c.el.classList.add('up'); c.el.setAttribute('aria-pressed', 'true'); c.el.setAttribute('aria-label', names[c.p] || ''); B.sfx.paper(); open.push(k);
      if (open.length < 2) return;
      var a = cards[open[0]], b = cards[open[1]]; open = [];
      if (a.p === b.p) {
        a.done = b.done = true; left--; F.el.setAttribute('data-left', String(left));
        setTimeout(function () { a.el.classList.add('done', 'yes'); b.el.classList.add('done', 'yes'); B.sfx.pop(); }, 420);
        if (!left) tm = setTimeout(roundEnd, 1400);
      } else { busy = true; tm = setTimeout(function () { down(a); down(b); busy = false; }, 1050); }
    }
    function start() { clearTimeout(tm); r = 0; F.body.textContent = ''; F.body.appendChild(marks); F.body.appendChild(grid); deal(); }
    return { el: F.el, enter: function () { start(); intro('match'); }, leave: function () { gone = true; clearTimeout(tm); },
      test: { peek: function () { return cards.map(function (c) { return c.done ? -1 : c.p; }); } } };   // the checks' hook: no control of the game calls it
  };

  // ---------- 3. the colouring pages ----------
  GAMES.color = function () {
    var F = frame('color', 'gm-color'), C = G().color || {}, PAGES = B.COLOR_PAGES || {}, ORDER = (B.COLOR_ORDER || []).filter(function (k) { return PAGES[k]; });
    var PAL = ['#EE6C5B', '#F58A3C', '#F6C445', '#8CCB7A', '#2E9E63', '#5FB7C4', '#3E8FC2', '#7B55B5', '#E77FA6', '#A9744B', '#FFFDF6', '#4F4E78'], BLANK = '#FFFDF6';
    var st = B.LS.get(B.KEY.color, null); if (!st || typeof st !== 'object') st = {}; if (!st.fills || typeof st.fills !== 'object') st.fills = {}; if (!st.done || typeof st.done !== 'object') st.done = {};
    var page = ORDER.indexOf(st.page) >= 0 ? st.page : ORDER[0], col = PAL.indexOf(st.col) >= 0 ? st.col : PAL[0];
    var board = h('div', { class: 'panel cl-board' }), pages = h('div', { class: 'cl-pages', role: 'group', 'aria-label': t('games.color.pick') }), pal = h('div', { class: 'cl-pal' });
    var clear = h('button', { class: 'btn s quiet cl-clear', type: 'button', 'data-act': 'clear' }, icon('trash'), h('span', { text: t('games.color.clear') }));
    function keep() { st.page = page; st.col = col; B.LS.set(B.KEY.color, st); }
    function svgOf(key) {
      var svg = document.createElementNS(NS, 'svg'), f = st.fills[key] || {}; svg.setAttribute('viewBox', '0 0 300 300'); svg.setAttribute('class', 'cl-svg');
      PAGES[key].forEach(function (sh, i) { var e = document.createElementNS(NS, sh[0]), a; for (a in sh[1]) e.setAttribute(a, sh[1][a]); e.setAttribute('fill', f[i] || BLANK); e.setAttribute('data-r', String(i)); svg.appendChild(e); });
      return svg;
    }
    // a place too small for a finger is widened along its own outline: an unseen, wide edge above the drawing, the smallest on top
    function halos(svg, tries) {
      var WIDE = 44, list = [], blank = false;
      [].forEach.call(svg.querySelectorAll('[data-r]'), function (e) { var b = null; try { b = e.getBBox(); } catch (x) {} if (!b || (!b.width && !b.height)) { blank = true; return; } var m = Math.min(b.width, b.height); if (m < WIDE) list.push({ e: e, m: m, a: b.width * b.height, r: Math.max(3, Math.min(10, (WIDE - m) / 2)) }); });
      if (blank) { if ((tries || 0) < 20) setTimeout(function () { if (svg.parentNode === board) halos(svg, (tries || 0) + 1); }, 90); return; }   // not on the screen yet: measured when it is
      list.sort(function (x, y) { return y.a - x.a; });
      list.forEach(function (x) { var c = x.e.cloneNode(false); c.removeAttribute('fill'); c.setAttribute('class', 'cl-halo'); c.style.strokeWidth = (2 * x.r).toFixed(1) + 'px'; if (x.m < 30) x.e.setAttribute('data-thin', '1'); svg.appendChild(c); });
      svg.setAttribute('data-halos', String(list.length));
    }
    // the place a finger means
    function at(svg, x, y, target) {
      var stack = [], i, e, halo = null, shape = null; try { stack = document.elementsFromPoint(x, y) || []; } catch (x2) {}
      for (i = 0; i < stack.length; i++) { e = stack[i]; if (e === svg || !svg.contains(e) || !e.getAttribute || e.getAttribute('data-r') == null) continue; if (e.getAttribute('class') === 'cl-halo') { if (!halo) halo = e; } else { shape = e; break; } }
      if (shape && shape.hasAttribute('data-thin')) return shape.getAttribute('data-r');
      if (halo) return halo.getAttribute('data-r');
      if (shape) return shape.getAttribute('data-r');
      return target && target.getAttribute ? target.getAttribute('data-r') : null;
    }
    function count(key) { return Object.keys(st.fills[key] || {}).length; }
    function drawPages() {
      pages.textContent = '';
      ORDER.forEach(function (k, i) {
        pages.appendChild(h('button', { class: 'cl-page', type: 'button', 'data-page': k, 'aria-pressed': String(k === page), 'aria-label': (C.pages || [])[i] || '', onclick: function () { if (k === page) return; page = k; keep(); B.sfx.paper(); drawPages(); drawBoard(); } },
          svgOf(k), st.done[k] ? h('span', { class: 'seen' }, icon('check')) : null));
      });
    }
    function drawBoard() {
      board.textContent = ''; var svg = svgOf(page); board.appendChild(svg); halos(svg);
      F.el.setAttribute('data-page', page); F.el.setAttribute('data-regions', String(PAGES[page].length)); F.el.setAttribute('data-filled', String(count(page)));
      svg.addEventListener('click', function (e) {
        var r = at(svg, e.clientX, e.clientY, e.target); if (r == null) return;
        var f = st.fills[page] || (st.fills[page] = {}), was = count(page), shape = svg.querySelector('[data-r="' + r + '"]:not(.cl-halo)'); f[r] = col; if (shape) shape.setAttribute('fill', col); keep(); B.sfx.pop();
        F.el.setAttribute('data-filled', String(count(page)));
        var th = pages.querySelector('[data-page="' + page + '"] [data-r="' + r + '"]'); if (th) th.setAttribute('fill', col);
        if (was < PAGES[page].length && count(page) === PAGES[page].length) whole();
      });
    }
    // every place of the page has a colour: the page stays to be looked at
    function whole() {
      var first = !st.done[page]; st.done[page] = 1; keep(); drawPages(); B.burst(board, 'stars', 10); B.sfx.leaves();
      var P = B.P(); P.games.color = (P.games.color || 0) + 1; B.save(); B.count('games', 1); F.el.setAttribute('data-done', String(P.games.color));
      if (!B.earn('game', 'color', title('color')) && first) B.fb('right');
    }
    PAL.forEach(function (c, i) {
      pal.appendChild(h('button', { class: 'cl-sw', type: 'button', 'data-col': c, 'aria-pressed': String(c === col), 'aria-label': B.num(i + 1), style: 'background-color:' + c,
        onclick: function () { col = c; keep(); B.sfx.paper(); var b = pal.children, k; for (k = 0; k < b.length; k++) b[k].setAttribute('aria-pressed', String(b[k].getAttribute('data-col') === col)); } }));
    });
    clear.addEventListener('click', function () { delete st.fills[page]; delete st.done[page]; keep(); B.sfx.paper(); drawPages(); drawBoard(); });
    F.body.appendChild(pages); F.body.appendChild(board); F.body.appendChild(pal); F.body.appendChild(clear);
    if (!ORDER.length) return goneBack();
    drawPages(); drawBoard();
    return { el: F.el, enter: function () { intro('color'); } };
  };

  // ---------- 4. complete the verse, as free practice on the parts open for this child (it opens nothing) ----------
  GAMES.ayah = function () {
    var F = frame('ayah', 'gm-ayah hz-test'), gone = false, round = null, H = B.Hafiz, SIZE = 5;
    function start() {
      if (gone || !H) return;
      H.ready().then(function () {
        if (gone) return; var parts = H.openParts(), n = parts[Math.floor(Math.random() * parts.length)], qs = B.Quiz.attempt(H.juzVerses(n), SIZE);
        if (!qs.length) { B.back(); return; }
        F.el.setAttribute('data-juz', String(n)); F.el.setAttribute('data-ready', '1');
        round = H.Round(F.body, { questions: qs, end: function () { round = null; if (!gone) finish(F, 'ayah', start); } });
      });
    }
    F.body.appendChild(h('div', { class: 'panel orn hz-result hz-wait' }, h('div', { class: 'hz-res-art' }, B.img('gm-ayah')), h('h2', { text: t('hafiz.test.ask') })));
    return { el: F.el, enter: function () { intro('ayah', start); }, leave: function () { gone = true; if (round) round.stop(); }, test: { state: function () { return round ? round.state() : null; } } };
  };

  // ---------- 5. the dhikr and its time ----------
  GAMES.link = function () {
    var F = frame('link', 'gm-link'), Lk = G().link || {}, gone = false, tm = null, selT = null, selD = null, left = 0, pairs = [];
    var times = h('div', { class: 'lk-times' }), list = h('div', { class: 'lk-list' }), hint = h('p', { class: 'label gm-hint', text: t('games.link.hint') });
    function chapter(n) { var out = null; ((B.content.adhkar || {}).groups || []).forEach(function (g) { (g.chapters || []).forEach(function (c) { if (c.chapter === n) out = c; }); }); return out; }
    // a chapter's dhikr for its card: its slices joined by the content file's joiner when it gives one, otherwise its first slice
    function textOf(ch) {
      var sl = ch.join != null ? ch.show : [ch.show[0]];
      return Promise.all(sl.map(function (s) { return B.slice({ text: s.text, start: s.start, item: ch.item }).catch(function () { return null; }); })).then(function (tx) { return tx.some(function (x) { return x == null; }) ? null : tx; });
    }
    function paint() {
      pairs.forEach(function (p) { p.tb.classList.toggle('sel', selT === p); p.db.classList.toggle('sel', selD === p); });
      F.el.setAttribute('data-left', String(left));
    }
    function tryPair() {
      if (!selT || !selD) return paint();
      var a = selT, d = selD; selT = selD = null;
      if (a === d) {
        a.done = true; left--; a.tb.disabled = a.db.disabled = true; a.tb.classList.add('done', 'yes'); a.db.classList.add('done', 'yes'); a.tb.classList.add('k' + a.k); a.db.classList.add('k' + a.k);
        a.db.appendChild(h('span', { class: 'lk-badge' }, B.img('c' + a.ch.chapter))); B.sfx.pop(); B.burst(a.db, 'stars', 5); paint();
        if (!left) tm = setTimeout(function () { if (!gone) finish(F, 'link', start); }, 1500);
      } else { d.db.classList.remove('nope'); void d.db.offsetWidth; d.db.classList.add('nope'); B.sfx.wood(); B.fb('wrong'); paint(); }
    }
    function start() {
      clearTimeout(tm); selT = selD = null; F.body.textContent = '';
      var all = (Lk.chapters || []).map(chapter).filter(Boolean);
      Promise.all(all.map(textOf)).then(function (texts) {
        if (gone) return;
        var ok = all.map(function (ch, i) { return { ch: ch, tx: texts[i], len: texts[i] ? texts[i].join(' ').length : 0 }; }).filter(function (x) { return x.tx; });
        // four of them: two short and two long when there are enough, so the four cards fit a small screen
        var by = ok.slice().sort(function (a, b) { return a.len - b.len; }), half = Math.floor(by.length / 2), shorts = shuffle(by.slice(0, half)), longs = shuffle(by.slice(half));
        pairs = shuffle(shorts.slice(0, 2).concat(longs.slice(0, 2))); if (pairs.length < 2) { B.back(); return; }
        left = pairs.length; times.textContent = ''; list.textContent = '';
        pairs.forEach(function (p, k) {
          p.k = k + 1; p.done = false;
          p.tb = h('button', { class: 'lk-time', type: 'button', 'data-ch': String(p.ch.chapter), onclick: function () { if (p.done) return; selT = selT === p ? null : p; B.sfx.paper(); tryPair(); } }, h('span', { class: 'pic' }, B.img('c' + p.ch.chapter)), h('b', { text: p.ch.title }));
        });
        shuffle(pairs).forEach(function (p) {
          var d = h('p', { class: 'read dhikr' });
          p.tx.forEach(function (x, i) { if (i) d.appendChild(document.createTextNode(p.ch.join)); d.appendChild(h('span', { class: 'sl', 'data-slice': p.ch.chapter + ':' + i, text: x })); });
          p.db = h('button', { class: 'panel lk-dhikr', type: 'button', 'data-ch': String(p.ch.chapter), onclick: function () { if (p.done) return; selD = selD === p ? null : p; B.sfx.paper(); tryPair(); } }, d);
          list.appendChild(p.db);
        });
        pairs.forEach(function (p) { times.appendChild(p.tb); });
        F.body.appendChild(hint); F.body.appendChild(times); F.body.appendChild(list); F.el.setAttribute('data-ready', '1'); paint();
      });
    }
    return { el: F.el, enter: function () { start(); intro('link'); }, leave: function () { gone = true; clearTimeout(tm); } };
  };

  // ---------- 6. the tasbih counter ----------
  GAMES.tasbih = function () {
    var F = frame('tasbih', 'gm-tasbih'), phrases = (G().tasbih || {}).phrases || [], texts = [], gone = false, idx = 0, on = 0, ctl = null, tm = null, moving = false, CIRC = 2 * Math.PI * 88;
    var say = h('p', { class: 'read dhikr tb-text' }), card = h('div', { class: 'panel orn tb-card' }, say), steps = h('div', { class: 'gm-rounds tb-steps', 'aria-hidden': 'true' });
    var svg = document.createElementNS(NS, 'svg'), tr = document.createElementNS(NS, 'circle'), arc = document.createElementNS(NS, 'circle'), num = h('b'), of = h('small');
    svg.setAttribute('viewBox', '0 0 200 200'); [tr, arc].forEach(function (c, k) { c.setAttribute('cx', '100'); c.setAttribute('cy', '100'); c.setAttribute('r', '88'); c.setAttribute('class', k ? 'fl' : 'tr'); svg.appendChild(c); });
    arc.setAttribute('stroke-dasharray', CIRC.toFixed(1));
    var btn = h('button', { class: 'tb-btn', type: 'button', 'data-act': 'count' }, svg, h('span', { class: 'tb-face' }, num, of));
    var reset = h('button', { class: 'btn s quiet tb-reset', type: 'button', 'data-act': 'reset' }, icon('restart'), h('span', { text: t('games.tasbih.reset') }));
    function paint() {
      var p = phrases[idx], n = p.count || 1;
      num.textContent = B.num(on); of.textContent = B.num(n); arc.setAttribute('stroke-dashoffset', (CIRC * (1 - on / n)).toFixed(1));
      btn.setAttribute('data-on', String(on)); btn.setAttribute('data-count', String(n)); btn.setAttribute('aria-label', B.fill(t('adhkar.count.of'), { done: B.num(on), total: B.num(n) }));
      F.el.setAttribute('data-phrase', p.id); F.el.setAttribute('data-idx', String(idx));
      var d = steps.children, k; for (k = 0; k < d.length; k++) d[k].className = k < idx ? 'ok' : k === idx ? 'on' : '';
    }
    // a phrase's turn starts: its words (the exact slice), and the companion says it once
    var nar = null;
    function speak() {
      var p = phrases[idx]; if (gone || !nar) return; if (ctl) { ctl.stop(); ctl = null; }
      if (!B.hasClip(p.id)) { card.classList.add('silent'); return; }
      card.classList.remove('silent'); nar.none(); var my = nar; ctl = B.sayNar(p.id, nar, { end: function () { my.rest(); }, blocked: function (c) { c.stop(); my.rest(); } });
    }
    function turn(i, quiet) {
      if (gone) return; idx = i; on = 0; moving = false; if (ctl) { ctl.stop(); ctl = null; }
      var p = phrases[idx]; nar = new B.Narration(); say.textContent = ''; say.setAttribute('data-slice', 'ts:' + p.id);
      nar.speak(nar.block(say, texts[idx], { phrases: true })); nar.seal(); nar.rest(); card.classList.toggle('long', texts[idx].length > 40); paint();
      if (!quiet) speak();
    }
    btn.addEventListener('click', function () {
      if (moving || gone) return; var p = phrases[idx], n = p.count || 1; if (on >= n) return;
      on++; B.sfx.tap ? B.sfx.tap() : B.sfx.pop(); paint();
      if (on < n) return;
      moving = true; B.burst(F.body, 'stars', 6);
      if (idx < phrases.length - 1) tm = setTimeout(function () { turn(idx + 1); }, 900);
      else tm = setTimeout(function () { if (!gone) finish(F, 'tasbih', start); }, 1300);
    });
    reset.addEventListener('click', function () { clearTimeout(tm); B.sfx.paper(); turn(0); });
    function start(quiet) {
      clearTimeout(tm); F.body.textContent = ''; steps.textContent = ''; phrases.forEach(function () { steps.appendChild(h('i')); });
      F.body.appendChild(steps); F.body.appendChild(card); F.body.appendChild(btn); F.body.appendChild(reset); turn(0, quiet === true);
    }
    return { el: F.el,
      enter: function () {
        Promise.all(phrases.map(function (p) { return B.slice({ text: p.text, start: p.start, item: p.item }).catch(function () { return null; }); })).then(function (r) {
          if (gone) return; if (!phrases.length || r.some(function (x) { return x == null; })) { B.back(); return; }   // a phrase that is not its source: the game is not shown
          texts = r; start(true); F.el.setAttribute('data-ready', '1'); intro('tasbih', function () { if (!gone && idx === 0 && on === 0) speak(); });
        });
      },
      leave: function () { gone = true; clearTimeout(tm); if (ctl) ctl.stop(); } };
  };
})();
