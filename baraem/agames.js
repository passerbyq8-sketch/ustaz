/* Baraem Ezik (KIDS13) - the four small games of the Names' lessons.
     match  (pairs): three pairs; the child joins each tile of the first column to its tile in the second (tap one, then the
            other; a drag also works). A wrong join shakes gently and returns. The second column is shuffled.
     choose (items): three cases, one at a time: the case with its picture and two answers in random order (words only). The
            wrong answer shakes gently and stays; the right one moves on.
     order  (steps): three tiles in a random order; the child puts them in the order of the steps (tap one, then another, and
            the two change places; a drag also works).
     tap    (items, reveal): three tiles; a tap opens a tile and shows the reveal words on it; when all three are open the game is won.
   For all four: the game's title above it; no timer, no score, no losing, no sound effect; a wrong tap never ends or breaks a
   game; a game can always be finished; when it is won, the win words. Every tile has a small picture and its word under or
   beside it. Every word comes from asma-lessons.json (the lead's lessons file). No Arabic literal in this file.
   B.agame(game, { win }) -> { el, said, won(), layout() }   (said: the element where the lesson shows the win clip's words) */
(function () {
  'use strict';
  var B = window.BRM, h = B.h;
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  // a shuffle that is never the order given: a game is not handed over already solved
  function mixed(a) { var s, k = 0; do { s = shuffle(a); k++; } while (k < 30 && s.every(function (x, i) { return x === a[i]; })); return s; }
  function shake(el) { el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); setTimeout(function () { el.classList.remove('no'); }, 520); }
  function tile(x, cls) { return h('button', { class: 'ag-tile' + (cls ? ' ' + cls : ''), type: 'button' }, h('span', { class: 'ag-pic' }, B.img(x.pic)), h('b', { class: 'ag-w', text: x.text })); }
  // a drag that begins on a tile: move(x, y) while it lasts, drop(target tile or null) at its end; a press that did not move stays a tap
  function draggable(el, board, on) {
    var d = null;
    el.addEventListener('pointerdown', function (e) {
      if (e.button != null && e.button > 0) return; if (on.can && !on.can(el)) return;
      d = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }; try { el.setPointerCapture(e.pointerId); } catch (x) {}
    });
    el.addEventListener('pointermove', function (e) {
      if (!d || e.pointerId !== d.id) return;
      if (!d.moved && Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) < 12) return;
      if (!d.moved) { d.moved = true; el.classList.add('drag'); if (on.start) on.start(el); }
      if (on.move) on.move(el, e.clientX, e.clientY, e.clientX - d.x, e.clientY - d.y);
    });
    function finish(e, cancel) {
      if (!d || e.pointerId !== d.id) return; var was = d; d = null; try { el.releasePointerCapture(e.pointerId); } catch (x) {}
      if (!was.moved) return;
      el.classList.remove('drag'); el._dragged = Date.now();   // the click that follows a drag is not a tap
      var hit = null;
      if (!cancel) { el.style.pointerEvents = 'none'; var under = document.elementFromPoint(e.clientX, e.clientY); el.style.pointerEvents = '';   // what lies under the finger, not the tile it carries
        hit = under && under.closest ? under.closest('.ag-tile') : null; if (hit && (!board.contains(hit) || hit === el)) hit = null; }
      on.drop(el, hit);
    }
    el.addEventListener('pointerup', function (e) { finish(e, false); });
    el.addEventListener('pointercancel', function (e) { finish(e, true); });
  }
  function tapped(el) { return !(el._dragged && Date.now() - el._dragged < 400); }

  // ---------- match ----------
  function match(G, done) {
    var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'ag-lines'); svg.setAttribute('aria-hidden', 'true');
    var colA = h('div', { class: 'ag-col' }), colB = h('div', { class: 'ag-col' }), board = h('div', { class: 'ag-board ag-match' }, colA, colB, svg);
    var sel = null, joined = [], live = null;
    function side(el) { return el.getAttribute('data-side'); }
    function mk(x, s, i) { var el = tile(x); el.setAttribute('data-side', s); el.setAttribute('data-pair', String(i)); return el; }
    G.pairs.forEach(function (p, i) { colA.appendChild(mk(p[0], 'a', i)); });
    mixed([0, 1, 2]).forEach(function (i) { colB.appendChild(mk(G.pairs[i][1], 'b', i)); });
    // the point of a tile's edge that faces the other column, inside the board
    function edge(el) {
      var r = el.getBoundingClientRect(), b = board.getBoundingClientRect(), o = (side(el) === 'a' ? colB : colA).getBoundingClientRect();
      return { x: (o.left > r.left ? r.right : r.left) - b.left, y: r.top + r.height / 2 - b.top };
    }
    function path(p, q) { var mx = (p.x + q.x) / 2; return 'M' + p.x + ' ' + p.y + ' C' + mx + ' ' + p.y + ' ' + mx + ' ' + q.y + ' ' + q.x + ' ' + q.y; }
    function draw() {
      var b = board.getBoundingClientRect(); svg.setAttribute('viewBox', '0 0 ' + b.width + ' ' + b.height);
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      joined.forEach(function (j) { var l = document.createElementNS(NS, 'path'); l.setAttribute('d', path(edge(j[0]), edge(j[1]))); l.setAttribute('class', 'ag-link'); svg.appendChild(l); });
      if (live) { var l2 = document.createElementNS(NS, 'path'); l2.setAttribute('d', path(edge(live.el), { x: live.x - b.left, y: live.y - b.top })); l2.setAttribute('class', 'ag-link live'); svg.appendChild(l2); }
    }
    function unsel() { if (sel) sel.classList.remove('sel'); sel = null; }
    function join(x, y) {
      unsel();
      if (x.getAttribute('data-pair') === y.getAttribute('data-pair')) {
        x.classList.add('ok'); y.classList.add('ok'); joined.push(side(x) === 'a' ? [x, y] : [y, x]); draw();
        board.setAttribute('data-joined', String(joined.length)); if (joined.length === G.pairs.length) done();
      } else { shake(x); shake(y); }   // a wrong join shakes gently and returns
    }
    function open(el) { return !el.classList.contains('ok'); }
    Array.prototype.forEach.call(board.querySelectorAll('.ag-tile'), function (el) {
      el.addEventListener('click', function () {
        if (!tapped(el) || !open(el)) return;
        if (!sel) { sel = el; el.classList.add('sel'); return; }
        if (sel === el) { unsel(); return; }
        if (side(sel) === side(el)) { unsel(); sel = el; el.classList.add('sel'); return; }
        join(sel, el);
      });
      draggable(el, board, {
        can: open,
        start: function () { unsel(); },
        move: function (x, cx, cy) { live = { el: x, x: cx, y: cy }; draw(); },
        drop: function (x, hit) { live = null; draw(); if (hit && open(hit) && side(hit) !== side(x)) join(x, hit); }
      });
    });
    board.setAttribute('data-joined', '0'); board._layout = draw;
    return board;
  }

  // ---------- choose ----------
  function choose(G, done) {
    var dots = h('div', { class: 'ag-dots' }), box = h('div', { class: 'ag-case' }), ans = h('div', { class: 'ag-ans' }), board = h('div', { class: 'ag-board ag-choose' }, dots, box, ans), busy = false;
    G.items.forEach(function () { dots.appendChild(h('i')); });
    function paint(i) { Array.prototype.forEach.call(dots.children, function (d, k) { d.className = k < i ? 'done' : (k === i ? 'now' : ''); }); }
    function show(i) {
      var it = G.items[i]; box.textContent = ''; ans.textContent = ''; board.setAttribute('data-case', String(i)); paint(i);
      box.appendChild(h('span', { class: 'ag-pic' }, B.img(it.pic))); box.appendChild(h('b', { class: 'ag-w', text: it.text }));
      shuffle([{ text: it.right, right: true }, { text: it.wrong, right: false }]).forEach(function (o) {
        var b = h('button', { class: 'ag-opt', type: 'button', 'data-right': o.right ? '1' : '0' }, h('span', { text: o.text }));
        b.addEventListener('click', function () {
          if (busy) return;
          if (!o.right) { shake(b); return; }   // the wrong answer shakes gently and stays
          busy = true; b.classList.add('ok');
          setTimeout(function () { busy = false; if (i + 1 < G.items.length) show(i + 1); else sum(); }, 850);
        });
        ans.appendChild(b);
      });
    }
    // when the three cases are done: each case with its right answer, as a list
    function sum() {
      paint(G.items.length); board.classList.add('sum'); board.setAttribute('data-case', 'done'); box.textContent = ''; ans.textContent = '';
      G.items.forEach(function (it) { ans.appendChild(h('div', { class: 'ag-tile ag-row ok' }, h('span', { class: 'ag-pic' }, B.img(it.pic)), h('span', { class: 'ag-txt' }, h('b', { class: 'ag-w', text: it.text }), h('span', { class: 'ag-rv on', text: it.right })))); });
      done();
    }
    show(0);
    return board;
  }

  // ---------- order ----------
  function order(G, done) {
    var board = h('div', { class: 'ag-board ag-order' }), cur = mixed([0, 1, 2]), sel = null, over = false;
    var tiles = G.steps.map(function (x, i) { var el = tile(x, 'ag-row'); el.setAttribute('data-step', String(i)); return el; });
    var slots = [0, 1, 2].map(function (pos) { return h('div', { class: 'ag-slot', 'data-pos': String(pos) }, h('span', { class: 'ag-num', text: B.num(pos + 1) })); });
    slots.forEach(function (s) { board.appendChild(s); });
    function paint() {
      cur.forEach(function (si, pos) { slots[pos].appendChild(tiles[si]); tiles[si].setAttribute('data-pos', String(pos)); });
      board.setAttribute('data-order', cur.join(''));
    }
    function unsel() { if (sel) sel.classList.remove('sel'); sel = null; }
    function swap(x, y) {
      unsel(); var a = cur.indexOf(Number(x.getAttribute('data-step'))), b = cur.indexOf(Number(y.getAttribute('data-step'))), v = cur[a]; cur[a] = cur[b]; cur[b] = v; paint();
      if (cur.every(function (si, pos) { return si === pos; })) { over = true; tiles.forEach(function (el) { el.classList.add('ok'); }); done(); }
    }
    tiles.forEach(function (el) {
      el.addEventListener('click', function () {
        if (over || !tapped(el)) return;
        if (!sel) { sel = el; el.classList.add('sel'); return; }
        if (sel === el) { unsel(); return; }
        swap(sel, el);
      });
      draggable(el, board, {
        can: function () { return !over; },
        start: function () { unsel(); },
        move: function (x, cx, cy, dx, dy) { x.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; },
        drop: function (x, hit) { x.style.transform = ''; if (hit && !over) swap(x, hit); }
      });
    });
    paint();
    return board;
  }

  // ---------- tap ----------
  function tap(G, done) {
    var board = h('div', { class: 'ag-board ag-tap' }), open = 0;
    G.items.forEach(function (it, i) {
      var el = h('button', { class: 'ag-tile ag-row', type: 'button', 'data-open': '0', 'data-i': String(i) }, h('span', { class: 'ag-pic' }, B.img(it.pic)), h('span', { class: 'ag-txt' }, h('b', { class: 'ag-w', text: it.text }), h('span', { class: 'ag-rv', text: G.reveal })));
      el.addEventListener('click', function () {
        if (el.getAttribute('data-open') === '1') return;
        el.setAttribute('data-open', '1'); el.classList.add('ok'); el.querySelector('.ag-rv').classList.add('on'); open++;
        board.setAttribute('data-open', String(open)); if (open === G.items.length) done();
      });
      board.appendChild(el);
    });
    board.setAttribute('data-open', '0');
    return board;
  }

  var KINDS = { match: match, choose: choose, order: order, tap: tap };
  // the small pictures a game shows (fetched when its lesson opens)
  B.agamePics = function (G) {
    var out = [];
    if (G.type === 'match') G.pairs.forEach(function (p) { out.push(p[0].pic, p[1].pic); });
    else (G.items || G.steps || []).forEach(function (x) { out.push(x.pic); });
    return out;
  };
  B.agame = function (G, cb) {
    var won = false, said = h('p', { class: 'ag-said' }), winBox = h('div', { class: 'ag-win', role: 'status' }, h('b', { class: 'ag-winw', text: G.win }), said);
    var el = h('div', { class: 'ag', 'data-type': G.type, 'data-won': '0' });
    function done() {
      if (won) return; won = true;
      // a short breath, so the child sees the last move before the win words come
      setTimeout(function () { el.setAttribute('data-won', '1'); el.classList.add('won'); if (cb && cb.win) cb.win(); }, 450);
    }
    var board = (KINDS[G.type] || tap)(G, done);
    el.appendChild(h('h2', { class: 'ag-t', text: G.title })); el.appendChild(board); el.appendChild(winBox);
    return { el: el, said: said, won: function () { return won; }, layout: function () { if (board._layout) board._layout(); } };
  };
})();
