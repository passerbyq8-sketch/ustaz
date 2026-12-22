/* Baraem Ezik (KIDS1) - the story of Yunus, complete: nine parts, nine moving scenes, the Quran moment, the last card.
   Nobody is drawn in any scene: no prophet, no person, no face. The whale is a dark shape with no eye and no mouth line.
   The narration's words come from content.json; the verse comes from the app's Quran file and is heard only from the
   app's reciter. No Arabic literal in this file. */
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

  B.screens.story = function () {
    var ST = B.content.story, segs = ST.segments, QM = ST.quranMoment;
    var order = []; segs.forEach(function (s) { order.push(s.id); if (s.id === QM.after) order.push('verse'); }); order.push('end');
    var saved = B.LS.get(B.KEY.yunus, null), idx = 0;
    if (saved && saved.at && order.indexOf(saved.at) >= 0 && saved.at !== 'end') idx = order.indexOf(saved.at);
    var scene = h('div', { class: 'scene' }), darks = h('div', { class: 'darks' }, h('b', { text: t('story.dark.1') }), h('b', { text: t('story.dark.2') }), h('b', { text: t('story.dark.3') }));
    var lblB = h('b'), chipBox = h('span'), read = h('p', { class: 'read track' }), pagerBox = h('div', { class: 'pager' }, read), pager = new B.Pager(pagerBox, read);
    var dots = h('div', { class: 'dots' }); segs.forEach(function () { dots.appendChild(h('i')); });
    function cb(act, ic, label, main) { return h('button', { class: 'cb' + (main ? ' main' : ''), type: 'button', 'data-act': act, 'aria-label': label, title: label }, icon(ic)); }
    var bRestart = cb('restart', 'restart', t('player.restart')), bPrev = cb('prev', 'prev', t('player.prev')), bMain = cb('pause', 'pause', t('player.pause'), true), bNext = cb('next', 'next', t('player.next')), bReplay = cb('replay', 'replay', t('player.replay'));
    var vcard = h('div', { class: 'vcard' }), top = h('div', { class: 'scene-top' }, B.bar(t('story.yunus.title')));
    var el = h('section', null, scene, top,
      h('div', { class: 'story-text' }, h('div', { class: 'lbl' }, lblB, chipBox), pagerBox),
      h('div', { class: 'story-ctl' }, dots, h('div', { class: 'ctl-row' }, bRestart, bPrev, bMain, bNext, bReplay)), vcard);
    scene.appendChild(darks);
    var gone = false, ctl = null, timer = null, nar = null, cur = null, paused = false, cues = [], sceneEl = null, verseText = null, token = 0;

    function travel(sw) { return Math.max(0, sw.offsetHeight - scene.clientHeight); }
    function setPaused(p) {
      paused = p; scene.classList.toggle('paused', p); bMain.textContent = ''; bMain.appendChild(icon(p ? 'play' : 'pause')); bMain.setAttribute('data-act', p ? 'resume' : 'pause'); bMain.setAttribute('aria-label', t(p ? 'player.resume' : 'player.pause'));
      // freeze everything that moves in the scene, the camera's slow travel included, and let it go on from the same place
      var held = false;
      try { scene.getAnimations({ subtree: true }).forEach(function (an) { if (p) an.pause(); else if (an.playState === 'paused') an.play(); }); held = true; } catch (e) {}
      if (!held) scene.querySelectorAll('*').forEach(function (n) { n.style.animationPlayState = p ? 'paused' : ''; });
      B.sfx.hush(p);
    }
    function paintDots(i) { var k = 0; segs.forEach(function (s, n) { var d = dots.children[n], si = order.indexOf(s.id); d.className = si < i ? 'done' : (si === i ? 'now' : ''); k++; }); if (order[i] === 'verse') dots.children[segs.map(function (s) { return s.id; }).indexOf(QM.after)].className = 'now'; if (order[i] === 'end') dots.children[segs.length - 1].className = 'done'; }
    function clear() { token++; clearTimeout(timer); if (ctl) { ctl.stop(); ctl = null; } cues = []; }
    function buildScene(id) {
      var def = SCENES[id] || PLAIN, sc = h('div', { class: 'sc' }), sw = h('div', { class: 'sw' }), R = {};
      sc.appendChild(sw); def.build(sw, R);
      var api = { darks: darks, cam: function (f, sec) { var tr = travel(sw), y = f <= 1 ? f * tr : tr + (f - 1) * sw.offsetHeight * 0.6; sw.style.transition = sec ? 'transform ' + sec + 's cubic-bezier(.4,0,.3,1)' : 'none'; if (sec) void sw.offsetWidth; sw.style.transform = 'translateY(' + (-y).toFixed(1) + 'px)'; } };
      return { el: sc, def: def, R: R, api: api };
    }
    function showScene(id) {
      var old = sceneEl, s = buildScene(id);
      scene.insertBefore(s.el, darks); sceneEl = s;
      darks.querySelectorAll('b').forEach(function (b) { b.classList.remove('on'); });
      s.def.start(s.api, s.R);
      void s.el.offsetWidth; s.el.classList.add('on');
      if (old) { old.el.classList.remove('on'); setTimeout(function () { if (old.el.parentNode) old.el.parentNode.removeChild(old.el); }, 950); }
      return s;
    }
    function go(i, keepSaved) {
      if (gone) return; clear(); hideCard();
      idx = Math.max(0, Math.min(order.length - 1, i)); var id = order[idx], my = token;
      B.LS.set(B.KEY.yunus, { at: id === 'end' ? order[0] : id });
      el.setAttribute('data-part', id); paintDots(idx); bPrev.disabled = idx === 0; bNext.disabled = id === 'end'; setPaused(false);
      if (id === 'verse') return verseMoment(my);
      if (id === 'end') return endCard(my);
      var seg = segs.filter(function (s) { return s.id === id; })[0];
      cur = seg; lblB.textContent = seg.label; chipBox.textContent = '';
      var s = showScene(id); B.sfx.amb(seg.ambience);
      var nx = order[idx + 1]; if (nx === 'verse' || nx === 'end') B.data('quran').catch(function () {}); else if (nx) B.preload((SCENES[nx] || PLAIN).pics);
      nar = new B.Narration(); nar.speak(nar.block(read, seg.narration)); nar.seal(); nar.none();
      pager.cur = 0; pager.layout();
      cues = (s.def.cues ? s.def.cues(s.api, s.R, nar.sentenceStarts(), nar.breaks()) : []).map(function (c) { return { at: c.at, run: c.run, done: false }; });
      ctl = B.sayNar(seg.id, nar, {
        frac: function (f) {
          pager.follow(nar.currentEl());
          cues.forEach(function (c) { if (!c.done && f >= c.at) { c.done = true; c.run(); } });
        },
        end: function () { if (my !== token) return; nar.all(); cues.forEach(function (c) { if (!c.done) { c.done = true; c.run(); } }); timer = setTimeout(function () { if (my === token && !paused) go(idx + 1); }, 1100); },
        missing: function () { if (!chipBox.firstChild) chipBox.appendChild(B.missingChip()); },
        blocked: function () { setPaused(true); }
      });
    }
    function verseEl() { var q = h('p', { class: 'quran', 'data-ayah': QM.surah + ':' + QM.ayah }); q.appendChild(h('span', { class: 'ay', text: verseText || '' })); return q; }
    function withVerse(fn) { if (verseText != null) return fn(); B.ayah(QM.surah, QM.ayah).then(function (v) { verseText = v; fn(); }).catch(function () { verseText = ''; fn(); }); }
    function hideCard() { vcard.classList.remove('on'); }
    function recite(my, onEnd, chipHost) {
      var q = vcard.querySelector('.ay'); if (q) q.classList.add('now');
      ctl = B.recite(QM.surah, [QM.ayah], {
        est: function () { return 14; },
        end: function () { if (q) q.classList.remove('now'); if (my === token && onEnd) onEnd(); },
        missing: function () { if (chipHost && !chipHost.firstChild) chipHost.appendChild(B.missingChip()); },
        blocked: function () { setPaused(true); }
      });
    }
    // the Quran moment: the verse on a quiet card, the app's reciter; the story waits for its end or for "next"
    function verseMoment(my) {
      B.sfx.amb('deep-quiet');
      withVerse(function () {
        if (my !== token || gone) return;
        var chips = h('span');
        vcard.textContent = '';
        vcard.appendChild(h('div', { class: 'card', 'data-card': 'verse' },
          h('span', { class: 'chip', text: t(QM.labelKey) }), verseEl(),
          h('span', { class: 'rec-line' }, icon('sound'), h('span', { text: t('prayer.reciter') })), chips,
          h('div', { class: 'acts' }, h('button', { class: 'btn', type: 'button', 'data-act': 'verse-next', onclick: function () { go(idx + 1); } }, t('player.next'), icon('next')))));
        void vcard.offsetWidth; vcard.classList.add('on');
        timer = setTimeout(function () { if (my !== token) return; recite(my, function () { timer = setTimeout(function () { if (my === token && !paused) go(idx + 1); }, 1500); }, chips); }, 900);
      });
    }
    // the last card: the line to keep, the verse again, a button for the reciter, and replay
    function endCard(my) {
      B.sfx.amb('sea-calm');
      withVerse(function () {
        if (my !== token || gone) return;
        var chips = h('span');
        vcard.textContent = '';
        vcard.appendChild(h('div', { class: 'card', 'data-card': 'end' },
          h('p', { class: 'keep', text: t('story.end.keep') }), h('span', { class: 'chip', text: t(QM.labelKey) }), verseEl(), chips,
          h('div', { class: 'acts' },
            h('button', { class: 'btn leaf', type: 'button', 'data-act': 'end-listen', onclick: function () { clear(); var m = token; recite(m, null, chips); } }, icon('sound'), t('prayer.reciter')),
            h('button', { class: 'btn', type: 'button', 'data-act': 'end-restart', onclick: function () { go(0); } }, icon('restart'), t('player.restart')))));
        void vcard.offsetWidth; vcard.classList.add('on');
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
    pagerBox.addEventListener('click', function () { if (pager.pages.length > 1) pager.show((pager.cur + 1) % pager.pages.length); });
    var onResize = function () { if (!gone && sceneEl) { pager.layout(); } };
    window.addEventListener('resize', onResize);
    return {
      el: el,
      enter: function () { var first = order[idx]; B.preload((SCENES[first] || (first === 'verse' || first === 'end' ? SCENES.y6 : PLAIN)).pics).then(function () { if (!gone) go(idx); }); },
      leave: function () { gone = true; clear(); window.removeEventListener('resize', onResize); },
      hide: function () { if (!paused && order[idx] !== 'end') { setPaused(true); if (ctl && !ctl.done) ctl.pause(); clearTimeout(timer); } else B.stopVoice(); }
    };
  };
})();
