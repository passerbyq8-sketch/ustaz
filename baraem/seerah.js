/* Baraem Ezik (ORDER KIDS18, F2) - the seerah: one road that climbs from the bottom of a tall land to its top, stop after stop, in eight
   chapters, each with its title on a wooden sign and a piece of land of its own. A stop is a story: its number and its title. A finished stop
   carries the section's star; the next one to hear moves softly and says "continue from here"; the screen opens at it. Every whole story
   is open; a story that is not whole yet stands as a closed stop with its word and opens nothing. The words are the content file's and the
   seerah's own file's (seerah/index.json); the stories play in the stories' own player (story.js), with ROAD in the shelves' place. */
(function () {
  'use strict';
  var B = window.BRM, h = B.h, icon = B.icon, t = B.t;

  // ---------- a story of the road, in the stories' player ----------
  var packs = {};
  var ROAD = {
    home: 'seerah', base: 'seerah/', first: 'sr.01', told: true,
    shown: function (id) { var s = B.SR && B.SR.by[id]; return !!(s && s.open); },
    load: function (id) { if (!packs[id]) packs[id] = fetch(B.BASE + 'seerah/' + id + '/story.json?v=' + B.V).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); }).catch(function (e) { packs[id] = null; throw e; }); return packs[id]; },
    next: function (id) { var s = B.SR && B.SR.by[id], n = s && B.SR.stories[s.n]; return n && n.open ? n : null; }   // stories[s.n] is the one after s: the list begins at 0, the numbers at 1
  };
  // ORDER KIDS18, N1: the order of play is the road's; a closed stop is passed over
  B.lists.sira = { scr: 'sira',
    all: function () { var P = B.P(); return ((B.SR && B.SR.stories) || []).filter(function (s) { return s.open; }).map(function (s) { return { id: s.id, title: s.title, done: !!(P.story[s.id] && P.story[s.id].done), p: { id: s.id } }; }); },
    ahead: function (x) { B.storyAhead(ROAD, x); } };
  B.screens.sira = function (p) {
    var id = (p && p.id) || ROAD.first, P = B.P();
    if (ROAD.shown(id) && P.seerah.last !== id) { P.seerah.last = id; B.save(); }
    var s = B.storyPlayer(p, ROAD); s.el.classList.add('scr-story'); return s;
  };

  // the story to hear next: the one last opened while it is not finished; else the first whole one after it that is not finished; else the first
  // whole one not finished anywhere; none when all are finished
  B.seerahNext = function () {
    var P = B.P(), all = (B.SR && B.SR.stories) || [], last = B.SR && B.SR.by[P.seerah.last], done = function (s) { return !!(P.story[s.id] && P.story[s.id].done); }, free = all.filter(function (s) { return s.open && !done(s); });
    if (last && last.open && !done(last)) return last;
    return (last && free.filter(function (s) { return s.n > last.n; })[0]) || free[0] || null;
  };

  // ---------- the road ----------
  // Every measure is in the stage's units (390 wide). The colours of a land: its ground (the picture's own, so that the picture's soft ends melt into it), and the ring of its stops.
  var LANDS = [['#E3D1B7', '#A8673F'], ['#E7C280', '#7E5F8C'], ['#ECD0B3', '#B5573C'], ['#BECEA2', '#3F8A4E'], ['#9AA884', '#4F6B45'], ['#DEBE86', '#A9702A'], ['#B8CDB2', '#C4577E'], ['#998BA4', '#4B4A8C']];
  var STEP = 124, SIGN = 112, HERE = 44, FOOT = 34, HEAD = 58, SIDE = 88, TILE = 693, LAP = 84;
  B.screens.seerah = function () {
    var NS = 'http://www.w3.org/2000/svg', body = h('div', { class: 'body sr-map' }), el = h('section', null, B.bar(t('home.seerah')), h('div', { class: 'sr-all' }, B.chainBtn('sira')), body), stops = {}, unKeep = null, up = true, at = null;
    function svg(cls, vb, d) { var s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', vb); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true'); s.setAttribute('preserveAspectRatio', 'none'); d.forEach(function (x) { var p = document.createElementNS(NS, 'path'); p.setAttribute('d', x[0]); p.setAttribute('class', x[1]); s.appendChild(p); }); return s; }
    function tap(s) { if (!s.open) { B.sfx.wood(); return; } B.sfx.pop(); B.go('sira', { id: s.id }); }
    function build() {
      var SR = B.SR, P = B.P(), next = B.seerahNext(), y = FOOT, side = 1, pts = [], lands = [], c, i;
      // from the foot upward: a chapter's sign, then its stops; y is the height above the foot of the road
      SR.chapters.forEach(function (ch, k) {
        var m = ch.to - ch.from + 1, waves = Math.max(1, Math.round((m - 1) / 2.4)), L = { k: k, title: ch.title, y0: k ? y : 0, side: side, sign: y };
        y += SIGN;
        for (i = 0; i < m; i++) {
          var s = SR.stories[ch.from - 1 + i];
          pts.push({ s: s, x: Math.round(195 + side * SIDE * Math.cos(Math.PI * waves * i / Math.max(1, m - 1))), y: y + 62, k: k });
          y += STEP + (next && s.id === next.id ? HERE : 0);
        }
        if (waves % 2) side = -side;
        L.y1 = y; lands.push(L);
      });
      var HH = y + HEAD; lands[lands.length - 1].y1 = HH;
      var road = h('div', { class: 'sr-road', style: 'height:calc(' + HH + ' * var(--u))' });
      // the lands, the nearer over the farther: each ends in a low hill that stands before the next one
      lands.slice().reverse().forEach(function (L) {
        var g = LANDS[L.k], ht = L.y1 - L.y0, box = h('div', { class: 'sr-land', style: '--g:' + g[0] + ';bottom:calc(' + L.y0 + ' * var(--u));height:calc(' + ht + ' * var(--u))' }), tiles = h('div', { class: 'sr-tiles' });
        for (c = 0, i = 0; c < ht; c += TILE - LAP, i++) tiles.appendChild(h('img', { src: B.BASE + 'img/sr-land' + (L.k + 1) + '.webp?v=' + B.V, alt: '', loading: 'lazy', decoding: 'async', draggable: 'false', class: i % 2 ? 'fl' : null, style: 'bottom:calc(' + (c - (L.k ? 0 : 20)) + ' * var(--u))' }));
        box.appendChild(tiles);
        if (L.k < lands.length - 1) box.appendChild(h('div', { class: 'sr-hill', 'aria-hidden': 'true' }, h('i')));
        road.appendChild(box);
      });
      // the road itself
      var d = 'M' + pts[0].x + ' ' + HH, py = HH, px = pts[0].x;
      pts.concat([{ x: 195, y: HH + 4 }]).forEach(function (q) { var qy = HH - q.y, my = (py + qy) / 2; d += ' C' + px + ' ' + my.toFixed(1) + ' ' + q.x + ' ' + my.toFixed(1) + ' ' + q.x + ' ' + qy; px = q.x; py = qy; });
      road.appendChild(svg('sr-way', '0 0 390 ' + HH, [[d, 'e'], [d, 'w'], [d, 'm']]));
      // the signs
      lands.forEach(function (L) { road.appendChild(h('div', { class: 'sr-sign ' + (L.side > 0 ? 'l' : 'r'), 'data-ch': String(L.k + 1), style: 'bottom:calc(' + (L.sign + 27) + ' * var(--u))' }, h('i', { 'aria-hidden': 'true' }), h('h2', { text: L.title }))); });
      // the stops
      pts.forEach(function (q) {
        var s = q.s, done = !!(P.story[s.id] && P.story[s.id].done), here = !!(next && next.id === s.id), st = !s.open ? 'soon' : here ? 'here' : done ? 'done' : 'open';
        var b = h('button', { class: 'sr-stop', type: 'button', 'data-sr': s.id, 'data-state': st, 'data-done': done ? '1' : null, 'aria-disabled': s.open ? null : 'true', 'aria-label': B.num(s.n) + ' ' + s.title + (st === 'soon' ? ' (' + t('seerah.soon') + ')' : st === 'here' ? ' (' + t('seerah.here') + ')' : ''), style: '--r:' + LANDS[q.k][1] + ';left:calc(' + q.x + ' * var(--u));bottom:calc(' + (q.y - 62) + ' * var(--u))', onclick: function () { tap(s); } },
          here ? h('span', { class: 'label honey sr-here', text: t('seerah.here') }) : null,
          h('span', { class: 'sr-disc' }, h('b', { text: B.num(s.n) }), done ? B.img('star', 'sr-star') : null, st === 'soon' ? h('span', { class: 'label sr-soon', text: t('seerah.soon') }) : null),
          h('span', { class: 'label sr-t', text: s.title }));
        stops[s.id] = b; road.appendChild(b);
      });
      body.textContent = ''; body.appendChild(road); el.setAttribute('data-ready', '1'); el.setAttribute('data-next', next ? next.id : '');
      at = next || SR.by[P.seerah.last] || SR.stories[0]; toStop(); paintNet();
    }
    // the stop to hear next stands a little under the middle of the screen, so the road ahead of it is seen
    function toStop() { var b = at && stops[at.id]; if (b) body.scrollTop = Math.max(0, b.offsetTop + b.offsetHeight / 2 - body.clientHeight * 0.58); }
    // while the network is down a stop whose chapter is not kept carries the sign
    function paintNet() {
      if (!up) return; el.setAttribute('data-net', B.netDown ? 'down' : 'up'); var known = B.keepKnown();
      Object.keys(stops).forEach(function (id) { var b = stops[id], need = known && ROAD.shown(id) && B.shut('sira', { id: id }), sg = b.querySelector('.kneed'); b.classList.toggle('need', need); if (need && !sg) b.querySelector('.sr-disc').appendChild(B.needSign()); if (!need && sg) sg.parentNode.removeChild(sg); });
    }
    return { el: el,
      enter: function () { if (!B.SR) { B.back(); return; } build(); unKeep = B.onKeep(paintNet); },
      leave: function () { up = false; if (unKeep) unKeep(); } };
  };
})();
