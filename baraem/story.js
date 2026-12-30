/* Baraem Ezik (KIDS2) - the stories: shelves of painted covers, and one player for every story pack.
   A story is a pack (stories/<id>/STORY.json): segments with their narration, the Quran moments, the lesson. A story is
   on a shelf only when its pack is in the build (stories/index.json); a shelf with no story is not drawn. A shelf the
   content file marks as hidden is not in the section: it is not drawn and none of its stories can be opened. A story
   whose own entry carries the same mark is not in the section either: no cover, no way to open it, nothing asked of it.
   Nobody is drawn in any scene: no prophet, no companion, no person, no face. The whale of the story of Yunus is a dark
   shape with no eye and no mouth line. The narration's words come from the pack; a verse comes from the app's Quran
   file and is heard only from the app's reciter. No Arabic literal in this file. */
(function () {
  'use strict';
  var B = window.BRM, h = B.h, t = B.t, icon = B.icon;

  function ob(name, x, y, w, cls, inner) {   // a picture layer: left/top/width in % of the scene's world
    var img = B.img(name), d = h('div', { class: 'ob ' + (cls || ''), style: 'left:' + x + '%;top:' + y + '%;width:' + w + '%' }, inner ? h('div', { class: inner }, img) : img);
    return d;
  }
  function box(cls, x, y, w, hh, extra) { return h('div', { class: cls, style: 'position:absolute;left:' + x + '%;top:' + y + '%;width:' + w + '%;' + (hh ? 'height:' + hh + '%;' : 'aspect-ratio:1;') + (extra || '') }); }
  function wave(name, y, o) {
    o = o || {};
    return h('div', { class: 'wave', style: 'top:' + y + '%;--d:' + (o.d || 9) + 's;--dx:' + (o.dx || 5) + '%;--dl:' + (o.dl || 0) + 's;--dy:' + (o.dy || 4.5) + 's;--hv:' + (o.hv || 5) + '%' },
      h('div', null, h('img', { src: B.BASE + 'img/' + name + '.webp?v=' + B.V, alt: '', draggable: 'false', style: o.flip ? 'transform:scaleX(-1)' : null })));
  }
  function pl(name, cls) { var d = h('div', { class: 'pl', style: 'background-image:' + B.url(name) }); return cls ? h('div', { class: 'pl ' + cls, style: 'background:none' }, d) : d; }

  // A part that the content file names and this file has no scene for (a line the owner added): the calm night sea,
  // nothing drawn on it. The words and the clip still come from the content file and the manifest.
  var PLAIN = { pics: ['y1', 'wave-n1', 'wave-n3'], cam: 0.5, build: function (w) {
    w.appendChild(pl('y1')); w.appendChild(box('glow moonglow', 10, 19, 84));
    w.appendChild(wave('wave-n1', 49.2, { d: 11, dx: 4, hv: 3 })); w.appendChild(wave('wave-n3', 57, { d: 9, dx: 6, dl: -3, hv: 4, flip: true }));
  }, start: function (S) { S.cam(0.5, 0); S.cam(0.6, 24); } };

  // Each scene: pics to load, the camera's place (0 = top of the picture, 1 = bottom), layers, and what happens at cues.
  var SCENES = {
    y1: { pics: ['y1', 'ship', 'wave-n1', 'wave-n3'], cam: 0.5, build: function (w) {
      w.appendChild(pl('y1')); w.appendChild(box('glow moonglow', 10, 19, 84));
      w.appendChild(ob('ship', 60, 38.5, 25, '', 'bob'));
      w.appendChild(wave('wave-n1', 49.2, { d: 11, dx: 4, hv: 3 })); w.appendChild(wave('wave-n3', 57, { d: 9, dx: 6, dl: -3, hv: 4, flip: true })); w.appendChild(wave('wave-n1', 65.5, { d: 7.5, dx: 8, dl: -5, hv: 5 }));
    }, start: function (S) { S.cam(0.5, 0); S.cam(0.62, 24); } },
    y2: { pics: ['y2', 'palm-1', 'palm-2'], cam: 0.18, build: function (w) {
      w.appendChild(pl('y2', 'drift')); w.appendChild(box('glow sunrays', 30, -7, 64));
      w.appendChild(ob('palm-1', -9, 50, 36, 'palm', null)); w.appendChild(ob('palm-2', 73, 47, 34, 'palm', null)).style.setProperty('--dl', '-2.5s');
    }, start: function (S) { S.cam(0.18, 0); S.cam(0.46, 26); } },
    y3: { pics: ['y3', 'ship', 'wave-n3'], cam: 0.42, build: function (w, R) {
      w.appendChild(pl('y3')); w.appendChild(box('glow sunrays', 22, 12, 60));
      R.ship = ob('ship', 36, 36.5, 68, 'sail', 'bob'); w.appendChild(R.ship);
      var m = h('div', { style: 'position:absolute;inset:0;-webkit-mask-image:linear-gradient(to right,transparent 46%,#000 62%);mask-image:linear-gradient(to right,transparent 46%,#000 62%)' }, wave('wave-n3', 67.5, { d: 8, dx: 4, hv: 4 }));
      m.firstChild.style.filter = 'hue-rotate(-12deg) saturate(.62) brightness(1.42)';
      w.appendChild(m);
    }, start: function (S) { S.cam(0.42, 0); S.cam(0.5, 22); }, cues: function (S, R, st, br) { return [{ at: br.length ? br[br.length - 1] : 0.6, run: function () { R.ship.classList.add('on'); } }]; } },
    y4: { pics: ['y4', 'ship', 'wave-s1', 'wave-s2', 'wave-s3'], cam: 0.86, build: function (w, R) {
      w.appendChild(pl('y4')); w.appendChild(box('glow lightning', -8, 6, 84, 30)); w.appendChild(h('div', { class: 'deepext' }));
      w.appendChild(wave('wave-s1', 61.5, { d: 6.5, dx: 7, hv: 7, dy: 3.4 }));
      w.appendChild(ob('ship', 25, 49.5, 48, '', 'pitch'));
      w.appendChild(wave('wave-s2', 67.5, { d: 5.6, dx: 9, dl: -2, hv: 9, dy: 2.9, flip: true })); var w3 = wave('wave-s3', 74.5, { d: 4.8, dx: 11, dl: -3.5, hv: 10, dy: 2.6 }); w3.style.webkitMaskImage = w3.style.maskImage = 'linear-gradient(#000 62%, transparent 96%)'; w.appendChild(w3);
      R.rain = h('div', null, h('div', { class: 'rain' }), h('div', { class: 'rain r2' })); R.rain.style.cssText = 'position:absolute;inset:0;transition:opacity 5s ease'; w.appendChild(R.rain);
    }, start: function (S) { S.cam(0.86, 0); },
      // the last sentence: the camera only goes down, from the ship to the dark water
      cues: function (S, R, st, br) { var last = st[st.length - 1] || 0, inLast = br.filter(function (x) { return x > last + 0.01; }), at = inLast.length ? inLast[0] : last + (1 - last) * 0.45; return [{ at: at, run: function () { S.cam(2.15, 6.5); R.rain.style.opacity = '0'; } }]; } },
    y5: { pics: ['y5', 'whale'], cam: 0, build: function (w, R) {
      w.appendChild(pl('y5'));
      w.appendChild(h('div', { class: 'ob glide', style: 'left:0;top:36%;width:112%;animation-delay:-13s' }, h('div', null, B.img('whale'))));
      R.shade = h('div', { class: 'shade' }); w.appendChild(R.shade);
    }, start: function (S) { S.cam(0, 0); S.cam(0.9, 22); },
      cues: function (S, R, st, br) {
        // each darkness is named as the voice names it: the last sentence's start, then its two commas
        var a = st.length > 2 ? st[st.length - 1] : 0.55, span = 1 - a, darks = S.darks.children, o = [0.24, 0.42, 0.58], inLast = br.filter(function (x) { return x > a + 0.01; });
        var at = inLast.length >= 2 ? [a, inLast[0], inLast[1]] : [a, a + span / 3.1, a + span * 2 / 3.1];
        return [0, 1, 2].map(function (i) { return { at: at[i], run: function () { darks[i].classList.add('on'); R.shade.style.opacity = String(o[i]); } }; });
      }, overlay: 'darks' },
    y6: { pics: ['y6'], cam: 0.4, build: function (w, R) { w.appendChild(pl('y6')); R.warm = box('glow warm', 3, 17, 94); w.appendChild(R.warm); },
      start: function (S, R) { S.cam(0.4, 0); requestAnimationFrame(function () { requestAnimationFrame(function () { R.warm.classList.add('on'); }); }); } },
    y7: { pics: ['y7', 'whale-back', 'gourd-vine', 'gourd-leaf1', 'gourd-leaf2', 'gourd-leaf3', 'gourd-leaf4', 'gourd-leaf5', 'gourd-fruit1', 'gourd-fruit2'], cam: 0.46, build: function (w, R) {
      w.appendChild(pl('y7')); w.appendChild(box('glow sunrays', 22, 12, 60));
      R.back = ob('whale-back', 58, 38.6, 15, 'away', null); w.appendChild(R.back);
      R.shadePatch = h('div', { class: 'shadepatch', style: 'left:22%;top:79.5%;width:66%;height:9%' }); w.appendChild(R.shadePatch);
      R.grow = [];
      function g(name, x, y, wd, ox, oy, delay, dur, sway) {
        var d = h('div', { class: 'ob grow', style: 'left:' + x + '%;top:' + y + '%;width:' + wd + '%;transform-origin:' + ox + '% ' + oy + '%;--gl:' + delay + 's;--gd:' + dur + 's' },
          h('div', { class: sway ? 'leafsway' : '', style: 'transform-origin:' + ox + '% ' + oy + '%;--dl:-' + (delay % 3) + 's' }, B.img(name)));
        R.grow.push(d); w.appendChild(d);
      }
      g('gourd-vine', 47, 56.5, 17, 50, 100, 0, 2.7, false);
      g('gourd-leaf5', 26, 70.5, 23, 82, 96, 1.21, 1.08, true);
      g('gourd-leaf2', 55, 63, 28, 4, 22, 1.71, 1.14, true);
      g('gourd-leaf1', 31, 55, 27, 56, 98, 2.2, 1.14, true);
      g('gourd-leaf4', 58, 50.5, 23, 22, 96, 2.7, 1.08, true);
      g('gourd-leaf3', 43, 47.5, 25, 22, 97, 3.14, 1.14, true);
      g('gourd-fruit1', 57, 76.5, 12.5, 50, 100, 3.85, 1, false);
      g('gourd-fruit2', 44, 80.5, 8.5, 50, 100, 4.29, 1, false);
    }, start: function (S, R) { S.cam(0.46, 0); S.cam(0.62, 16); requestAnimationFrame(function () { requestAnimationFrame(function () { R.back.classList.add('on'); }); }); },
      cues: function (S, R, st, br) { return [{ at: br.length ? br[br.length - 1] : 0.4, run: function () { R.grow.forEach(function (d) { d.classList.add('on'); }); R.shadePatch.classList.add('on'); } }]; } },
    y8: { pics: ['y8', 'palm-1', 'palm-2'], cam: 0.22, build: function (w) {
      w.appendChild(pl('y8', 'drift')); w.appendChild(box('glow sunrays', 24, -8, 68));
      w.appendChild(ob('palm-1', -10, 51, 36, 'palm', null)); w.appendChild(ob('palm-2', 74, 48, 34, 'palm', null)).style.setProperty('--dl', '-2.5s');
    }, start: function (S) { S.cam(0.22, 0); S.cam(0.48, 24); } },
    y9: { pics: ['y1', 'ship', 'wave-n1', 'wave-n3'], cam: 0.56, build: function (w) {
      w.appendChild(pl('y1')); w.appendChild(box('glow moonglow', 10, 19, 84));
      w.appendChild(ob('ship', 16, 40.5, 20, '', 'bob'));
      w.appendChild(wave('wave-n1', 49.2, { d: 12, dx: 3, hv: 2.5 })); w.appendChild(wave('wave-n3', 57, { d: 10, dx: 5, dl: -3, hv: 3.5, flip: true })); w.appendChild(wave('wave-n1', 65.5, { d: 8.5, dx: 7, dl: -5, hv: 4.5 }));
    }, start: function (S) { S.cam(0.56, 0); S.cam(0.46, 26); } }
  };

  // A pack that brings its own pictures (stories/<id>/art.json): each segment is one painted plate that the camera
  // travels over slowly, with the layers the file lists. Kinds of layer: glow (a breathing light), fx (a drawn effect
  // named by its class), wave (a band of water), plate (a second painting over the first), live (words or a number in live
  // text), and a cut-out picture.
  // A picture named "img:<name>" is one of the section's own. A layer with "at" (a share of the part's narration,
  // 0 to 1) takes the class "on" at that moment. "taps" (from, to) knocks wood at uneven moments between two shares.
  // Live words over a picture, never painted into it: a large number in the section's own badge, or one shown line of an
  // adhkar chapter read from the content file (the chapter by its number, the line by its place).
  function liveLayer(l, style) {
    var txt = '';
    if (l.num != null) txt = B.num(l.num);
    else if (l.dhikr != null) (((B.content.adhkar || {}).groups) || []).forEach(function (g) { (g.chapters || []).forEach(function (c) { var sl = c.chapter === l.dhikr && c.show && c.show[l.line || 0]; if (sl && sl.text) txt = sl.text; }); });
    if (!txt) return null;
    return h('div', { class: 'live ' + (l.num != null ? 'num ' : 'line ') + (l.cls || ''), style: 'left:' + l.x + '%;top:' + l.y + '%;' + style }, h('b', { text: txt }));
  }
  function packScene(id, a, base) {
    a = a || {}; var cam = a.cam || [0.3, 0.6], pre = (base || 'stories/') + id + '/', layers = a.layers || [];
    function src(n) { return n.indexOf('img:') === 0 ? B.BASE + 'img/' + n.slice(4) + '.webp?v=' + B.V : B.BASE + pre + n + '.webp?v=' + B.V; }
    function st(l) { return (l.style ? l.style + ';' : '') + (l.dur ? '--gd:' + l.dur + 's;' : '') + (l.dl ? '--dl:' + l.dl + 's;' : ''); }
    return { urls: [src(a.pic)].concat(layers.filter(function (l) { return l.pic; }).map(function (l) { return src(l.pic); })), cam: cam[0], amb: a.amb || null,
      build: function (w, R) {
        R.timed = []; R.w = w;
        var p = h('div', { class: 'pl', style: 'background-image:url(' + src(a.pic) + ')' }); w.appendChild(a.still ? p : h('div', { class: 'pl drift', style: 'background:none' }, p));
        layers.forEach(function (l) {
          var e;
          if (l.kind === 'glow') e = box('glow ' + (l.cls || 'sunrays'), l.x, l.y, l.w, l.h, st(l));
          else if (l.kind === 'fx') e = l.x == null ? h('div', { class: l.cls || '', style: st(l) || null }) : box(l.cls || '', l.x, l.y, l.w, l.h, st(l));
          else if (l.kind === 'plate') e = h('div', { class: 'pl ' + (l.cls || ''), style: 'background-image:url(' + src(l.pic) + ');' + st(l) });
          else if (l.kind === 'live') e = liveLayer(l, st(l));
          else if (l.kind === 'wave') e = h('div', { class: 'wave ' + (l.cls || ''), style: 'top:' + l.y + '%;--d:' + (l.d || 9) + 's;--dx:' + (l.dx || 5) + '%;--dl:' + (l.dl || 0) + 's;--dy:' + (l.dy || 4.5) + 's;--hv:' + (l.hv || 5) + '%' }, h('div', null, h('img', { src: src(l.pic), alt: '', draggable: 'false', style: l.flip ? 'transform:scaleX(-1)' : null })));
          else if (l.pic) e = h('div', { class: 'ob ' + (l.cls || ''), style: 'left:' + l.x + '%;top:' + l.y + '%;width:' + l.w + '%;' + st(l) }, h('div', { class: l.inner || '' }, h('img', { src: src(l.pic), alt: '', draggable: 'false', style: l.flip ? 'transform:scaleX(-1)' : null })));
          if (!e) return; w.appendChild(e); if (typeof l.at === 'number') R.timed.push({ at: l.at, el: e });
        });
      },
      start: function (S) { S.cam(cam[0], 0); S.cam(cam[1], a.sec || 24); },
      cues: function (S, R) {
        var list = (R.timed || []).map(function (x) { return { at: x.at, run: function () { x.el.classList.add('on'); } }; });
        if (a.taps) {
          var on = false, w = R.w;
          var knock = function () {
            if (!on || !w.isConnected) return;
            if (!document.hidden && !(w.closest && w.closest('.paused'))) B.sfx.wood();
            setTimeout(knock, Math.random() < 0.3 ? 240 : 620 + Math.random() * 1100);
          };
          list.push({ at: a.taps[0], run: function () { if (!on) { on = true; knock(); } } });
          list.push({ at: a.taps[1], run: function () { on = false; } });
        }
        return list;
      } };
  }
  function loadUrls(urls) { return Promise.all(urls.map(function (u) { return new Promise(function (res) { var i = new Image(); i.onload = i.onerror = function () { res(); }; i.src = u; }); })); }

  var packCache = {};
  function getJSON(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); }); }
  function loadPack(id) {
    if (!packCache[id]) packCache[id] = getJSON(B.BASE + 'stories/' + id + '/STORY.json?v=' + B.V).then(function (pk) {
      if (pk.scenes === 'yunus') return pk;
      return getJSON(B.BASE + 'stories/' + id + '/art.json?v=' + B.V).then(function (art) { pk.art = art; return pk; });
    }).catch(function (e) { packCache[id] = null; throw e; });
    return packCache[id];
  }
  // The one switch of a shelf: "hidden": true on the shelf in the content file. A hidden shelf is not in the section at all: it is
  // not drawn, it has no row in the sheet of sources, and none of its stories is listed or opened, whatever the index holds.
  // The one switch of a story is the same key on the story's own entry of its shelf. A hidden story is not in the section at all,
  // whatever the index holds and whatever the device kept of it: shownPacks() leaves it out, so its cover is not drawn and the
  // row closes up, its route lands on the shelves, and its pack, pictures and clips are never asked for. Its files stay in the
  // build, and what a child earned for it stays on the device. Taking the key away shows it again.
  function shelves() { return ((B.content.stories || {}).shelves || []).filter(function (sh) { return sh && !sh.hidden; }); }
  function shownPacks() {
    var on = {}; shelves().forEach(function (sh) { (sh.stories || []).forEach(function (s) { if (s && !s.hidden) on[s.id] = 1; }); });
    return (B.packs || []).filter(function (p) { return p && p.id && on[p.id]; });
  }
  // ORDER KIDS12, N1: the story that follows this one on its own shelf, in the content file's order (a hidden story and a story with
  // no pack are passed over), and whether the two belong to one series (the ASCII key "series" on both entries of the content
  // file, never shown). The last story of a shelf has none.
  function nextOf(id) {
    var have = {}, out = null; shownPacks().forEach(function (p) { have[p.id] = 1; });
    shelves().forEach(function (sh) {
      var list = (sh.stories || []).filter(function (s) { return s && !s.hidden && have[s.id]; }), i;
      for (i = 0; i < list.length - 1; i++) if (list[i].id === id) out = { id: list[i + 1].id, part: !!(list[i].series && list[i].series === list[i + 1].series) };
    });
    return out;
  }

  // ORDER KIDS18, N1: the order of play: the shelves in the screen's order, each shelf's stories in its own; a shelf by its key is a part of it
  B.lists.story = { scr: 'story',
    all: function (shelf) {
      var have = {}, P = B.P(), out = []; shownPacks().forEach(function (p) { have[p.id] = 1; });
      shelves().forEach(function (sh) { if (!shelf || sh.key === shelf) (sh.stories || []).forEach(function (s) { if (s && !s.hidden && have[s.id]) out.push({ id: s.id, title: s.title, done: !!(P.story[s.id] && P.story[s.id].done), p: { id: s.id } }); }); });
      return out;
    },
    ahead: function (x) { B.storyAhead(SHELF, x); } };
  // what a story shows and says first (where the child left it, when he did): its picture and its clip, asked for before it opens
  B.storyAhead = function (K, x) {
    K.load(x.id).then(function (pk) {
      var sg = pk.segments || [], sv = B.P().story[x.id], s = sg.filter(function (g) { return sv && sv.at === g.id; })[0] || sg[0], a, def; if (!s) return;
      a = pk.art && pk.art.scenes && pk.art.scenes[s.id]; def = pk.scenes === 'yunus' ? SCENES[s.id] || PLAIN : a ? packScene(x.id, a, K.base) : PLAIN;
      if (def.urls) loadUrls(def.urls); else B.preload(def.pics || []);
      B.warm((pk.clipIds && pk.clipIds[s.id]) || ('st.' + x.id + '.' + s.id));
    }).catch(function () {});
  };

  // ---------- the shelves ----------
  B.screens.stories = function () {
    var body = h('div', { class: 'body' }), shownShelves = [];
    function sources() {
      var list = h('div', { class: 'src-list' }), SRC = (B.content.stories || {}).sources || {};
      shownShelves.forEach(function (sh) { if (SRC[sh.key]) list.appendChild(h('div', null, h('b', { text: t(sh.titleKey) }), h('span', { text: SRC[sh.key] }))); });
      B.sheet({ name: 'sources', icon: 'book', title: t('stories.sources.title'), body: list,
        actions: t('sources.open') ? [{ label: t('sources.open'), icon: 'book', cls: 'quiet s', act: 'sources-all', run: function () { B.go('sources'); } }] : [] });   // the whole section's sources page
    }
    var info = h('button', { class: 'ib', type: 'button', 'data-act': 'sources', 'aria-label': t('stories.sources.title'), onclick: sources }, icon('info'));
    var el = h('section', null, h('div', { class: 'plate', style: 'background-image:' + B.url('stories') }),
      B.bar(t('stories.title'), { end: info }), body);
    // A sideways drag on the shelves must never become the browser's own step back. Two holds: (1) a sideways drag that the
    // touched row cannot follow (the row is at that end, or it holds too few covers to move) is taken from the browser at its
    // first move, so the browser has no drag to turn into anything; an up-and-down drag is left alone. (2) If the browser
    // steps back all the same while a sideways drag is on, or just after it, the section steps forward again (B.holdPop).
    // When the phone itself takes the touch away for a gesture of its own (touchcancel), the step that follows is a real one
    // and is left alone.
    var drag = { on: false, x: 0, y: 0, mode: '', row: null, far: 0, end: 0 };
    function rowCan(row, dx) {
      if (!row) return false; var max = row.scrollWidth - row.clientWidth; if (max < 2) return false;
      var pos = Math.abs(row.scrollLeft), more = getComputedStyle(row).direction === 'rtl' ? dx > 0 : dx < 0;   // does this drag ask for more of the row?
      return more ? pos < max - 1 : pos > 1;
    }
    function dragEnd() { if (drag.on) { drag.on = false; drag.end = Date.now(); } }
    function dragLost() { drag.on = false; drag.end = 0; drag.mode = 'free'; el.setAttribute('data-drag', 'lost'); }
    body.addEventListener('touchstart', function (e) { var c = e.touches[0]; drag.on = true; drag.x = c.clientX; drag.y = c.clientY; drag.mode = ''; drag.far = 0; drag.row = e.target && e.target.closest ? e.target.closest('.shelf-row') : null; }, { passive: true });
    body.addEventListener('touchmove', function (e) {
      if (!drag.on) return; var c = e.touches[0], dx = c.clientX - drag.x, dy = c.clientY - drag.y;
      if (Math.abs(dx) > drag.far) drag.far = Math.abs(dx);
      if (!drag.mode) { if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return; drag.mode = Math.abs(dy) > Math.abs(dx) ? 'free' : (rowCan(drag.row, dx) ? 'row' : 'hold'); el.setAttribute('data-drag', drag.mode); }
      if (drag.mode === 'hold' && e.cancelable) e.preventDefault();
    }, { passive: false });
    body.addEventListener('touchend', dragEnd, { passive: true }); body.addEventListener('touchcancel', dragLost, { passive: true });
    function notAsked() {
      var since = drag.on ? 0 : Date.now() - drag.end;
      return (drag.on || since < 500) && drag.mode && drag.mode !== 'free' && drag.far > 24 ? { scr: 'stories', mode: drag.mode, ms: since, far: Math.round(drag.far) } : null;
    }
    function draw() {
      var have = {}, P = B.P(); shownPacks().forEach(function (p) { have[p.id] = p; });
      body.textContent = ''; shownShelves = [];
      shelves().forEach(function (sh) {
        var row = h('div', { class: 'shelf-row' }), n = 0;
        (sh.stories || []).forEach(function (s) {
          if (!have[s.id]) return; n++;
          var seen = P.story[s.id] && P.story[s.id].done;
          row.appendChild(h('button', { class: 'cover', type: 'button', 'data-story': s.id, onclick: function () { B.sfx.paper(); B.go('story', { id: s.id }); } },
            h('span', { class: 'pic', style: 'background-image:url(' + B.BASE + 'stories/' + s.id + '/cover.webp?v=' + B.V + ')' }), seen ? h('span', { class: 'seen' }, icon('check')) : null, h('b', { text: s.title }),
            B.kmark('st.' + s.id, 'span')));   // KIDS11: the child's mark, inside the picture's corner (a tap on it keeps the story and does not open it)
        });
        if (!n) return;   // a shelf with no story in the build is not drawn
        shownShelves.push(sh);
        body.appendChild(h('div', { class: 'shelf', 'data-shelf': sh.key }, h('div', { class: 'shelf-h' }, h('h2', { class: 'label shelf-t', text: t(sh.titleKey) }), B.chainBtn('story', sh.key)), row));
      });
      el.setAttribute('data-shelves', String(shownShelves.length)); info.hidden = !shownShelves.length;
      paintNet();
    }
    // KIDS11: while the network is down a cover whose story is not kept carries the sign
    function paintNet() {
      el.setAttribute('data-net', B.netDown ? 'down' : 'up');
      var known = B.keepKnown();
      [].forEach.call(body.querySelectorAll('.cover'), function (c) { var need = known && B.shut('story', { id: c.getAttribute('data-story') }), sg = c.querySelector('.kneed'); c.classList.toggle('need', need); if (need && !sg) c.appendChild(B.needSign()); if (!need && sg) c.removeChild(sg); });
    }
    var unKeep = null;
    return { el: el, enter: function () { B.holdPop(notAsked); unKeep = B.onKeep(paintNet); B.packsReady.then(function () { draw(); B.firstLine('sec.stories', 'sec.stories'); }); }, leave: function () { B.holdPop(null); if (unKeep) unKeep(); } };
  };

  // ---------- the player ----------
  // K says whose stories it plays (ORDER KIDS18, F2). The shelves' own: SHELF. The seerah's (seerah.js) differs by what K.told turns on: a hadith card
  // the companion reads, the lesson and the closing verse on cards of their own after the last line, and a last card with the sources and
  // two ways on. K: home (the screen it goes back to), base (the folder), first, shown(id), load(id), and for the seerah told and next(id).
  var SHELF = { home: 'stories', base: 'stories/', first: 's17', shown: function (id) { return shownPacks().some(function (x) { return x.id === id; }); }, load: loadPack };
  B.screens.story = function (p) { return player(p, SHELF); };
  B.storyPlayer = function (p, K) { return player(p, K); };
  function player(p, K) {
    var id = (p && p.id) || K.first, pack = null, segs = [], order = [], idx = 0, P = B.P();
    var scene = h('div', { class: 'scene' }), darks = h('div', { class: 'darks' });
    var lblB = h('b'), read = h('p', { class: 'read' }), pagerBox = h('div', { class: 'pager' }, read), pager = new B.Pager(pagerBox, read), more = h('div', { class: 'pg-more' });
    var dots = h('div', { class: 'dots' });
    function cb(act, ic, label, main) { return h('button', { class: 'cb' + (main ? ' main' : ''), type: 'button', 'data-act': act, 'aria-label': label, title: label }, icon(ic)); }
    var bRestart = cb('restart', 'restart', t('player.restart')), bPrev = cb('prev', 'prev', t('player.prev')), bMain = cb('pause', 'pause', t('player.pause'), true), bNext = cb('next', 'next', t('player.next')), bReplay = cb('replay', 'replay', t('player.replay'));
    var vcard = h('div', { class: 'vcard' }), bar = B.bar(''), top = h('div', { class: 'scene-top' }, bar);
    var el = h('section', null, scene, top,
      h('div', { class: 'story-text panel orn' }, h('div', { class: 'lbl' }, lblB), pagerBox, more),
      h('div', { class: 'story-ctl' }, dots, h('div', { class: 'ctl-row' }, bRestart, bPrev, bMain, bNext, bReplay)), vcard);
    el.setAttribute('data-story', id); scene.appendChild(darks);
    var gone = false, ctl = null, timer = null, nar = null, paused = false, cues = [], sceneEl = null, token = 0, verses = {}, chain = null, heard = null, cut = false, askedOn = false, KIND = K.told ? 'sira' : 'story';

    function clipOf(seg) { return (pack.clipIds && pack.clipIds[seg.id]) || ('st.' + id + '.' + seg.id); }
    function sceneOf(sid) { if (pack.scenes === 'yunus') return SCENES[sid] || PLAIN; var a = pack.art && pack.art.scenes && pack.art.scenes[sid]; return a ? packScene(id, a, K.base) : PLAIN; }
    function endScene() { return pack.scenes !== 'yunus' && !!(pack.art && pack.art.scenes && pack.art.scenes.end); }   // a pack may give the last card a picture of its own
    function picsOf(def) { return def.urls ? loadUrls(def.urls) : B.preload(def.pics || []); }
    function moment(k) { return (pack.quranMoments || [])[k]; }
    function endVerse() { return pack.endVerse === null ? null : (pack.endVerse || moment(0) || null); }   // a pack may say plainly that it ends with no verse
    // a hadith card: its words were cut by the build from one of the app's own files and checked there (stories/index.json)
    // a pack's own hadithCards (the story of Yusuf) are read by the companion: a clip, an opening, a source line, as in the seerah
    function hadiths() { if (K.told) return pack.hadiths || []; if (pack.hadithCards && pack.hadithCards.length) return pack.hadithCards; var p = shownPacks().filter(function (x) { return x.id === id; })[0]; return (p && p.hadith) || []; }
    // the last card's source lines: the pack's own entries, then a books line the build copied into the story's row of the index
    function sources() { var p = shownPacks().filter(function (x) { return x.id === id; })[0]; return (pack.source || []).concat((p && p.sourceMore) || []); }
    function isCard(k) { return k === 'lesson' || k === 'close' || k.indexOf('verse:') === 0 || k.indexOf('hadith:') === 0; }
    function cardOf(k) { return k.indexOf('verse:') === 0 ? moment(Number(k.slice(6))) : hadiths()[Number(k.slice(7))]; }
    function versesOf(m) { var key = m.surah + ':' + m.ayahFrom + '-' + m.ayahTo; if (!verses[key]) verses[key] = B.verses([m]).catch(function () { return []; }); return verses[key]; }
    function travel(sw) { return Math.max(0, sw.offsetHeight - scene.clientHeight); }
    function setPaused(v) {
      paused = v; B.wakeCheck(); scene.classList.toggle('paused', v); bMain.textContent = ''; bMain.appendChild(icon(v ? 'play' : 'pause')); bMain.setAttribute('data-act', v ? 'resume' : 'pause'); bMain.setAttribute('aria-label', t(v ? 'player.resume' : 'player.pause')); bMain.title = bMain.getAttribute('aria-label');
      // freeze everything that moves in the scene, the camera's slow travel included, and let it go on from the same place
      var held = false;
      try { scene.getAnimations({ subtree: true }).forEach(function (an) { if (v) an.pause(); else if (an.playState === 'paused') an.play(); }); held = true; } catch (e) {}
      if (!held) scene.querySelectorAll('*').forEach(function (n) { n.style.animationPlayState = v ? 'paused' : ''; });
      B.sfx.hush(v);
    }
    function paintDots(i) {
      var cur = order[i], at = cur === 'end' || cur === 'lesson' || cur === 'close' ? segs.length : segs.map(function (s) { return s.id; }).indexOf(isCard(cur) ? cardOf(cur).after : cur);
      segs.forEach(function (s, n) { dots.children[n].className = n < at ? 'done' : (n === at ? 'now' : ''); });
    }
    function pages() { more.textContent = ''; if (pager.pages.length > 1) pager.pages.forEach(function (pg, k) { more.appendChild(h('i', { class: k === pager.cur ? 'on' : '' })); }); }
    pager.onpage = function () { pages(); };
    function clear() { token++; clearTimeout(timer); if (ctl) { ctl.stop(); ctl = null; } cues = []; }
    function buildScene(sid) {
      var def = sceneOf(sid), sc = h('div', { class: 'sc' }), sw = h('div', { class: 'sw' }), R = {};
      sc.appendChild(sw); def.build(sw, R);
      var api = { darks: darks, cam: function (f, sec) { var tr = travel(sw), y = f <= 1 ? f * tr : tr + (f - 1) * sw.offsetHeight * 0.6; sw.style.transition = sec ? 'transform ' + sec + 's cubic-bezier(.4,0,.3,1)' : 'none'; if (sec) void sw.offsetWidth; sw.style.transform = 'translateY(' + (-y).toFixed(1) + 'px)'; } };
      return { el: sc, def: def, R: R, api: api };
    }
    function showScene(sid) {
      var old = sceneEl, s = buildScene(sid);
      scene.insertBefore(s.el, darks); sceneEl = s;
      darks.querySelectorAll('b').forEach(function (b) { b.classList.remove('on'); });
      s.def.start(s.api, s.R); watch(s);
      void s.el.offsetWidth; s.el.classList.add('on');
      if (old) { old.el.classList.remove('on'); setTimeout(function () { if (old.el.parentNode) old.el.parentNode.removeChild(old.el); }, 950); }
      return s;
    }
    // A picture of the scene on screen whose asking failed. The stage asks for its pictures by itself when a scene is built, and a
    // failed asking was never made again: on a line that dropped at that moment the part stood its whole time on an empty stage.
    // Each picture of the scene on screen is now watched (the watch rides on the stage's own asking; on a whole line it sends
    // nothing): when the asking fails, the picture is asked for again once, about 1.5 seconds later, and if that fails too once
    // more, about 4 seconds after that; never more, and never once the scene has been left. When it comes the stage takes it at
    // once. Nothing waits for a picture: the part and its voice go on as before.
    function watch(s) {
      var my = token, seen = {};
      (s.def.urls || (s.def.pics || []).map(function (n) { return B.BASE + 'img/' + n + '.webp?v=' + B.V; })).forEach(function (u) {
        if (seen[u]) return; seen[u] = 1; var again = 0;
        (function ask() {
          var im = new Image();
          im.onload = function () { if (again && my === token && sceneEl === s) redraw(s.el, u); };
          im.onerror = function () { if (again < 2 && my === token && sceneEl === s) setTimeout(function () { if (my === token && sceneEl === s && !gone) ask(); }, ++again === 1 ? 1500 : 4000); };
          im.src = u;
        })();
      });
    }
    function whole(u) { var a = document.createElement('a'); a.href = u; return a.href; }
    function redraw(root, u) {   // the picture has come: the plate or the cut-out that names it takes it now
      var want = whole(u);
      root.querySelectorAll('.pl').forEach(function (p) { var v = p.style.backgroundImage || '', m = /url\((['"]?)(.*?)\1\)/.exec(v); if (!m || whole(m[2]) !== want) return; p.style.backgroundImage = 'none'; void p.offsetWidth; p.style.backgroundImage = v; });
      root.querySelectorAll('img').forEach(function (i) { if (i.src === want) i.src = u; });
    }
    function hideCard() { vcard.classList.remove('on'); }
    // Looking past the cards. A part asks for the pictures of the item after it only when that item is a part, and a card asked
    // for none; so the pictures of a part that follows a card were first asked for when it began, and on a weak line it began
    // without them. A card now asks for them (the last card's own picture when the story ends there), once: a hadith card, which
    // is silent, at once; a verse card when the reciter's sound has begun, so that they never share the line with the beginning
    // of anything that plays. Nothing waits for these pictures.
    var past = -1;   // the place of the card that has asked
    function ahead() {
      if (past === idx) return; past = idx;
      for (var k = idx + 1; k < order.length; k++) { var x = order[k]; if (isCard(x)) continue; if (x !== 'end') picsOf(sceneOf(x)); else if (endScene()) picsOf(sceneOf('end')); return; }
    }
    // ORDER KIDS18, N1: the last card's way on lives as long as the card. In a story's last lines what follows it is asked for, once, a little after the line's own voice.
    function chainOff() { if (chain) chain.leave(); chain = null; heard = null; cut = false; got = false; }
    function askOn(my) { if (!askedOn && idx >= order.length - 3 && order[idx] !== 'end') setTimeout(function () { if (gone || askedOn || my !== token || paused) return; askedOn = true; B.chainAhead(KIND, id); }, 2500); }
    function go(i) {
      if (gone || !order.length) return;   // a tap on a control before the story's pack has come does nothing (it threw: there was no part yet to go to)
      clear(); hideCard(); chainOff(); B.lineStop();
      idx = Math.max(0, Math.min(order.length - 1, i)); var cur = order[idx], my = token; askOn(my);
      var st = P.story[id] || (P.story[id] = {}); st.at = cur === 'end' ? null : cur; B.save();
      el.setAttribute('data-part', cur); paintDots(idx); bPrev.disabled = idx === 0; bNext.disabled = cur === 'end'; setPaused(false);
      if (cur.indexOf('verse:') === 0) return verseMoment(my, moment(Number(cur.slice(6))));
      if (cur.indexOf('hadith:') === 0) return K.told || cardOf(cur).clip ? toldHadith(my, cardOf(cur)) : hadithMoment(my, cardOf(cur));
      if (cur === 'lesson') return toldLesson(my);
      if (cur === 'close') return verseMoment(my, endVerse());
      if (cur === 'end') return K.told ? lastCard(my) : endCard(my);
      var seg = segs.filter(function (s) { return s.id === cur; })[0];
      lblB.textContent = seg.label || '';
      var s = showScene(cur); B.sfx.amb(B.sfx.knows(seg.ambience) ? seg.ambience : (s.def.amb || 'day-calm'));   // a name the section has no sound for: the closest plain one
      // The pictures of the item after this part (the next part's, or the last card's own picture). They were asked for here, in the
      // same moment as the part's clip, and on a weak line the two shared the line: the voice began late. They are now asked for when
      // the clip has begun to sound, or 4 seconds after the part began if it has not begun by then, or at once when the part has no
      // clip. Nothing waits for them, and a card still looks past itself (ahead) as before.
      var nx = order[idx + 1], nextIsPart = !!nx && nx !== 'end' && !isCard(nx), asked = false;
      var askNext = function () { if (asked || gone || my !== token) return; asked = true; if (nextIsPart) picsOf(sceneOf(nx)); else if (nx === 'end' && endScene()) picsOf(sceneOf('end')); };
      if (!nextIsPart) B.data('quran').catch(function () {});
      nar = new B.Narration(); nar.speak(nar.block(read, seg.narration)); nar.seal(); nar.none();
      pager.cur = 0; pager.layout(); pages();
      cues = (s.def.cues ? s.def.cues(s.api, s.R, nar.sentenceStarts(), nar.breaks()) : []).map(function (c) { return { at: c.at, run: c.run, done: false }; });
      bReplay.hidden = !B.hasClip(clipOf(seg)); el.classList.toggle('silent', !B.hasClip(clipOf(seg)));
      if (!B.hasClip(clipOf(seg))) askNext(); else setTimeout(askNext, 4000);
      ctl = B.sayNar(clipOf(seg), nar, {
        frac: function (f, t) { if (t > 0) askNext(); pager.follow(nar.currentEl()); cues.forEach(function (c) { if (!c.done && f >= c.at) { c.done = true; c.run(); } }); },
        end: function () { if (my !== token) return; nar.rest(); cues.forEach(function (c) { if (!c.done) { c.done = true; c.run(); } }); timer = setTimeout(function () { if (my === token && !paused) go(idx + 1); }, 1100); },
        blocked: function () { setPaused(true); },
        // The part's clip, when its loading fails: asked for again once about 1.5 seconds after the failure and, if that fails too,
        // once more about 4 seconds later; never more, and never once the part has been left (the player stops this run then).
        // When it comes it is played from its beginning and the part lasts until it has ended, as on a whole line.
        again: [1500, 4000]
      });
    }
    function verseEl(vs, m) {
      var q = h('p', { class: 'quran', 'data-ayah': m.surah + ':' + m.ayahFrom + (m.ayahTo > m.ayahFrom ? '-' + m.ayahTo : '') });
      vs.forEach(function (v) { q.appendChild(h('span', { class: 'ay', text: v.text })); if (vs.length > 1) q.appendChild(h('span', { class: 'n', text: B.num(v.a) })); q.appendChild(document.createTextNode(' ')); });
      return q;
    }
    function recite(my, m, onEnd) {
      var ays = vcard.querySelectorAll('.ay'), list = [], a; for (a = m.ayahFrom; a <= m.ayahTo; a++) list.push(a);
      ctl = B.recite(m.surah, list, {
        kept: true,   // V1: a story's recitation is kept with the story; kept, it is played from the device
        est: function () { return 12; },
        time: function (t) { if (t > 0 && my === token && isCard(order[idx])) ahead(); },   // the reciter is heard: now the pictures of the part after this card
        ayah: function (i) { for (var k = 0; k < ays.length; k++) ays[k].classList.toggle('now', k === i); },
        end: function () { for (var k = 0; k < ays.length; k++) ays[k].classList.remove('now'); if (my === token && onEnd) onEnd(); },
        blocked: function () { setPaused(true); }
      });
    }
    // the Quran moment: the verse on a quiet card, the app's reciter; the story waits for its end or for "next"
    function verseMoment(my, m) {
      B.sfx.amb('deep-quiet');
      Promise.all([versesOf(m), K.told ? B.surahName(m.surah).catch(function () { return ''; }) : null]).then(function (r) {
        var vs = r[0]; if (my !== token || gone) return;
        vcard.textContent = '';
        vcard.appendChild(h('div', { class: 'panel orn', 'data-card': 'verse' },
          // a verse of the seerah stands under its place, in the app's own names and numbers (as in a Name's story)
          K.told ? h('span', { class: 'label ls-ref' }, icon('book'), r[1] ? h('span', { text: r[1] }) : null, h('span', { class: 'ls-ayn', text: B.num(m.ayahFrom) + (m.ayahTo > m.ayahFrom ? ' - ' + B.num(m.ayahTo) : '') })) : h('span', { class: 'label', text: m.label || '' }), verseEl(vs, m),
          B.reciterLine(null, B.reciteHeld(m.surah, m.ayahFrom, m.ayahTo)),   // KIDS11: the reciter's line, or the words placed while the recitation cannot be had
          h('div', { class: 'acts' }, h('button', { class: 'btn', type: 'button', 'data-act': 'verse-next', onclick: function () { go(idx + 1); } }, t('player.next'), icon('next')))));
        void vcard.offsetWidth; vcard.classList.add('on');
        // A verse card taller than its room (one long verse) steps down as the last card does, by the same two steps: its
        // spacing first, then its text size, so that the whole verse stands on the card with nothing clipped and nothing to
        // scroll. A card that fits is left as it is.
        var pn = vcard.firstChild;
        cardFit = function () {
          if (my !== token || gone || !pn.parentNode) return;
          pn.classList.remove('tight'); pn.classList.remove('tight2');
          if (pn.scrollHeight > pn.clientHeight + 1) { pn.classList.add('tight'); if (pn.scrollHeight > pn.clientHeight + 1) pn.classList.add('tight2'); }
        };
        cardFit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(cardFit);
        timer = setTimeout(function () { if (my !== token) return; recite(my, m, function () { timer = setTimeout(function () { if (my === token && !paused) go(idx + 1); }, 1500); }); }, 900);
      });
    }
    // the hadith card: the words on a quiet card for the child to read, with no voice at all; it stays for a reading time
    // that grows with its length, then the story goes on by itself (or at "next")
    function hadithMoment(my, m) {
      B.sfx.amb('deep-quiet');
      vcard.textContent = '';
      vcard.appendChild(h('div', { class: 'panel orn', 'data-card': 'hadith', 'data-sha': m.sha256 || '' },
        h('span', { class: 'label', text: m.label || '' }), h('p', { class: 'hadith' + (Array.from(m.text).length > 240 ? ' long' : ''), text: m.text }),
        h('div', { class: 'acts' }, h('button', { class: 'btn', type: 'button', 'data-act': 'hadith-next', onclick: function () { go(idx + 1); } }, t('player.next'), icon('next')))));
      void vcard.offsetWidth; vcard.classList.add('on'); ahead();   // a silent card: the pictures of the part after it, at once
      timer = setTimeout(function () { if (my === token && !paused) go(idx + 1); }, Math.max(8000, Math.min(34000, 4000 + 75 * Array.from(m.text).length)));
    }
    // ORDER KIDS18, F2: a card the companion reads (a hadith, a story's lesson). The words light up with the voice as a line does; the listen
    // button reads it again; after the voice it goes on by itself, as a line does, or at "next". The pictures of the part after it are asked for once the voice is heard.
    function told(my, o) {
      B.sfx.amb('deep-quiet'); if (!sceneEl) showScene(segs[segs.length - 1].id);
      nar = new B.Narration(); o.words.forEach(function (w) { nar.speak(nar.block(w[0], w[1])); }); nar.seal(); nar.none();
      var has = B.hasClip(o.clip), pn = h('div', { class: 'panel orn', 'data-card': o.card }, o.top || null, o.words.map(function (w) { return w[0]; }), o.foot || null,
        h('div', { class: 'acts' },
          has ? h('button', { class: 'btn leaf s', type: 'button', 'data-act': o.card + '-listen', onclick: function () { clear(); setPaused(false); say(token); } }, icon('sound'), t('player.listen')) : null,
          h('button', { class: 'btn s', type: 'button', 'data-act': o.card + '-next', onclick: function () { go(idx + 1); } }, t('player.next'), icon('next'))));
      function say(k) {
        nar.none();
        ctl = B.sayNar(o.clip, nar, { frac: function (f, tm) { if (tm > 0 && k === token) ahead(); }, end: function () { if (k !== token) return; nar.rest(); timer = setTimeout(function () { if (k === token && !paused) go(idx + 1); }, 1300); }, blocked: function () { setPaused(true); }, again: [1500, 4000] });
      }
      vcard.textContent = ''; vcard.appendChild(pn); void vcard.offsetWidth; vcard.classList.add('on'); fitTold(pn, my); if (!has) ahead();
      timer = setTimeout(function () { if (my === token) say(my); }, 900);
    }
    function fitTold(pn, my) {
      cardFit = function () {
        if (my !== token || gone || !pn.parentNode) return; var st = ['tight', 'tight2', 'tight3'];
        st.forEach(function (c) { pn.classList.remove(c); }); st.some(function (c) { if (pn.scrollHeight <= pn.clientHeight + 1) return true; pn.classList.add(c); return false; });
      };
      cardFit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (cardFit) cardFit(); });
    }
    function toldHadith(my, m) { told(my, { card: 'hadith', words: [[h('p', { class: 'read an-hop' }), m.opening], [h('p', { class: 'read hadith an-had' }), m.text]], foot: h('p', { class: 'an-src an-hsrc', text: m.source }), clip: m.clip }); }
    function toldLesson(my) { told(my, { card: 'lesson', top: h('span', { class: 'label honey', text: t('story.lesson') }), words: [[h('p', { class: 'keep read' }), pack.lesson.text]], clip: pack.lesson.clip }); }
    // the last card of a story of the seerah, with no voice: the sources, and two ways on: the next story by its title (only when it is whole), and
    // the road. While the switch of "story after story" is on, the next one (or, after the last, the road) comes by itself after seven seconds. A first finish earns its tree, as a story of the shelves does.
    function lastCard(my) {
      B.sfx.amb('day-calm'); if (!sceneEl) showScene(segs[segs.length - 1].id);
      var st = P.story[id] || (P.story[id] = {}), first = !st.done, nx = K.next(id);
      st.done = (st.done || 0) + 1; st.at = null; B.save(); if (first) B.count('stories', 1);
      vcard.textContent = '';
      var road = h('button', { class: 'btn leaf s', type: 'button', 'data-act': 'to-road', onclick: toRoad }, icon('path'), t('home.seerah')), acts = h('div', { class: 'acts' }, road);
      function toRoad() { if (first) B.earn('story', id, pack.title, { quiet: true }); B.back(); }
      function toNext(x) { if (first && !B.shut('sira', { id: x.id }) && !(B.netDown && !B.keepKnown())) B.earn('story', id, pack.title, { quiet: true }); B.go('sira', { id: x.id }, { replace: true }); }
      chain = B.chainCard({ kind: 'sira', id: id, host: vcard, acts: acts, before: road, act: 'next-story', attr: 'data-next', go: toNext, tail: { el: road, run: toRoad }, fit: function () { if (cardFit) cardFit(); }, stopped: owed,
        plain: function () { var b = nx && h('button', { class: 'btn s', type: 'button', 'data-act': 'next-story', onclick: function () { toNext(nx); } }, nx.title, icon('next')); if (b) b.setAttribute('data-next', nx.id); return b; } });
      var pn = h('div', { class: 'panel orn', 'data-card': 'end' }, h('span', { class: 'label honey' }, icon('star'), h('span', { text: pack.title })),
        h('p', { class: 'src-line sr-src' }, h('b', { text: t('story.source') }), (pack.source || []).map(function (s) { return h('span', { text: s }); })),
        acts, chain.el);
      vcard.appendChild(pn); void vcard.offsetWidth; vcard.classList.add('on'); fitTold(pn, my); chain.show();
      if (chain.begin()) { if (first) got = B.earn('story', id, pack.title, { quiet: true }); }
      else if (first) timer = setTimeout(function () { if (my === token) B.earn('story', id, pack.title); }, 1600);
    }
    // A story that goes on by itself gives its tree as one the child taps on from does: quietly, the garden holds it. When the child stops the count the card
    // stays as it was before this order, and so does the tree's sheet of a first finish.
    var got = false;
    function owed() { if (!got) return; got = false; B.reward({ kind: 'story', label: pack.title, stars: (B.ach('story') || {}).stars }); }
    // the listen button's words follow the number of verses its card shows: one verse, two verses, three or more (the stories' index
    // carries the three forms; without them the button keeps the one-verse words of the content file)
    function listenWords(n) { var w = (B.packWords || {}).listen || {}; return (n === 1 ? w.one : n === 2 ? w.two : w.many) || t('story.ayah.listen'); }
    // the last card: what we learned, the verse again with a button for the reciter, the sources, and the way back to the start
    function endCard(my) {
      B.sfx.amb(pack.scenes === 'yunus' ? 'sea-calm' : 'day-calm');
      if (endScene()) showScene('end');
      var m = endVerse(), st = P.story[id] || (P.story[id] = {}), first = !st.done;
      // ORDER KIDS12, N1: beside "again", the way on: the next story of this shelf, opened as a tap on its cover opens it (the same
      // checks, the same kept place), in this story's own step of the phone's history, so a step back from it lands on the shelves.
      // Its words say a part when the two stories are one series, else a story. With no words placed, or on the shelf's last story,
      // the card is as it was. No sound of its own: the page's tap is the one every button has.
      // A first finish earns its tree when the lesson has been heard to its end; a child who goes on before that would lose it for
      // good (a second finish earns none), so the way on gives it without the sheet (the garden holds it); a tap that opens nothing gives none.
      var nx = nextOf(id), nxWords = nx ? t(nx.part ? 'story.nextPart' : 'story.nextStory') : ''; if (!nxWords) nx = null;
      function toNext(x) { if (first && !B.shut('story', { id: x.id }) && !(B.netDown && !B.keepKnown())) B.earn('story', id, pack.title, { quiet: true }); B.go('story', { id: x.id }, { replace: true }); }
      st.done = (st.done || 0) + 1; st.at = null; B.save(); if (first) B.count('stories', 1);
      (m ? versesOf(m) : Promise.resolve([])).then(function (vs) {
        if (my !== token || gone) return;
        var said = h('p', { class: 'keep read' }), lesson = pack.lesson || '';
        var again = h('button', { class: 'btn quiet s', type: 'button', 'data-act': 'end-restart', onclick: function () { go(0); } }, icon('restart'), t('story.again'));
        var acts = h('div', { class: 'acts' },
          m && vs.length ? h('button', { class: 'btn leaf s', type: 'button', 'data-act': 'end-listen', onclick: function () { if (B.netDown && !B.reciteHeld(m.surah, m.ayahFrom, m.ayahTo)) { B.note(t('offline.verse.needNet')); return; } clear(); var k = token; recite(k, m, null); } }, icon('sound'), listenWords(vs.length)) : null,
          again);
        vcard.textContent = '';
        chain = B.chainCard({ kind: 'story', id: id, host: vcard, acts: acts, act: 'next-story', attr: 'data-next', go: toNext, stopped: owed,
          fit: function () { again.className = B.chainOn() || nx ? 'btn quiet s' : 'btn s'; if (endFit) endFit(); },
          plain: function () { var b = nx && h('button', { class: 'btn s', type: 'button', 'data-act': 'next-story', 'data-words': nx.part ? 'nextPart' : 'nextStory', onclick: function () { toNext(nx); } }, nxWords, icon('next')); if (b) b.setAttribute('data-next', nx.id); return b; } });
        vcard.appendChild(h('div', { class: 'panel orn', 'data-card': 'end' },
          h('span', { class: 'label honey', text: t('story.lesson') }), said,
          m && vs.length ? h('span', { class: 'label', text: m.label || '' }) : null, m && vs.length ? verseEl(vs, m) : null,
          acts, chain.el,
          sources().length ? h('p', { class: 'src-line', style: 'flex-direction:column;gap:0' }, h('b', { text: t('story.source') }), sources().map(function (s) { return h('span', { text: s }); })) : null));
        void vcard.offsetWidth; vcard.classList.add('on');
        var n2 = new B.Narration(); n2.speak(n2.block(said, lesson)); n2.seal(); n2.none();
        // a last card taller than its room (a long lesson with long closing verses) steps down: its spacing first, then its text
        // sizes, so the source lines stand on the screen without a scroll; a card that fits is left as it is
        var pn = vcard.firstChild;
        endFit = function () {
          if (my !== token || gone || !pn.parentNode) return;
          ['tight', 'tight2', 'tight3'].forEach(function (c) { pn.classList.remove(c); });
          ['tight', 'tight2', 'tight3'].some(function (c) { if (pn.scrollHeight <= pn.clientHeight + 1) return true; pn.classList.add(c); return false; });
        };
        chain.show(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(endFit);
        // the lesson has been heard (or its time has passed): the count begins; with none to begin, a first finish gives its tree as it did
        var lc = 'st.' + id + '.lesson';
        heard = function () { if (my !== token || !chain) return; heard = null; if (chain.begin()) { if (first) got = B.earn('story', id, pack.title, { quiet: true }); } else if (first) B.earn('story', id, pack.title); };
        if (B.hasClip(lc)) ctl = B.sayNar(lc, n2, { end: function () { n2.rest(); if (heard) heard(); }, blocked: function (c) { c.stop(); n2.rest(); } });
        else timer = setTimeout(function () { if (heard) heard(); }, 5200);
      });
    }
    bMain.addEventListener('click', function () {
      if (order[idx] === 'end') return;
      if (paused) { setPaused(false); if (ctl && !ctl.done) ctl.resume(); else go(idx + (ctl ? 1 : 0)); }
      else { setPaused(true); if (ctl && !ctl.done) ctl.pause(); clearTimeout(timer); }
    });
    bNext.addEventListener('click', function () { go(idx + 1); });
    bPrev.addEventListener('click', function () { go(idx - 1); });
    bReplay.addEventListener('click', function () { go(order[idx] === 'end' ? idx - 1 : idx); });
    bRestart.addEventListener('click', function () { go(0); });
    pagerBox.parentNode.addEventListener('click', function () { if (pager.pages.length > 1) { pager.show((pager.cur + 1) % pager.pages.length); pages(); } });
    var endFit = null, cardFit = null;
    var onResize = function () { if (!gone && sceneEl) { pager.layout(); pages(); } if (!gone && endFit) endFit(); if (!gone && cardFit) cardFit(); };
    window.addEventListener('resize', onResize);
    function start() {
      segs = pack.segments || []; order = [];
      segs.forEach(function (s) { order.push(s.id); (pack.quranMoments || []).forEach(function (m, k) { if (m.after === s.id) order.push('verse:' + k); }); hadiths().forEach(function (m, k) { if (m.after === s.id) order.push('hadith:' + k); }); });
      if (K.told) { order.push('lesson'); if (endVerse()) order.push('close'); }
      order.push('end');
      bar.querySelector('.pill') ? (bar.querySelector('.pill').textContent = pack.title) : bar.insertBefore(h('h1', { class: 'pill', text: pack.title, style: 'margin:0' }), bar.children[2]);
      ((pack.extra && pack.extra.darks) || []).forEach(function (d) { darks.appendChild(h('b', { text: d })); });
      segs.forEach(function () { dots.appendChild(h('i')); });
      var saved = P.story[id]; if (saved && saved.at && order.indexOf(saved.at) > 0) idx = order.indexOf(saved.at);
      var first = order[idx], def = first === 'end' || isCard(first) ? sceneOf(segs[0].id) : sceneOf(first);
      picsOf(def).then(function () { if (!gone) go(idx); });
    }
    return {
      el: el,
      // a story opens only when it stands on a shown shelf; any other way to it (a step of the phone's history, a call) lands on the shelves
      enter: function () {
        B.packsReady.then(function () {
          if (gone) return;
          if (!K.shown(id)) { B.go(K.home, null, { replace: true }); return; }
          return K.load(id).then(function (pk) { if (gone) return; pack = pk; start(); });
        }).catch(function () { if (!gone) B.back(); });
      },
      leave: function () { gone = true; clear(); chainOff(); window.removeEventListener('resize', onResize); },
      // the screen stays awake while the story plays, its last card speaks or its count runs
      awake: function () { return order.length > 0 && !gone && (order[idx] === 'end' ? !!(ctl && !ctl.done) || !!(chain && chain.busy()) : !paused); },
      get chain() { return chain; },
      // the last card's lesson that a hidden page cut short: when the page is seen again the count begins as if it had been heard
      unhide: function () { if (cut) { cut = false; if (heard && B.chainOn()) heard(); } },
      hide: function () { if (order[idx] === 'end' && heard && ctl && !ctl.done) cut = true; if (!paused && order[idx] !== 'end') { setPaused(true); if (ctl && !ctl.done) ctl.pause(); clearTimeout(timer); } else B.stopVoice(); }
    };
  }
})();
