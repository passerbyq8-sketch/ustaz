/* Baraem Ezik (KIDS13, KIDS17) - a lesson for a Name of Allah: a short story, the verse or a hadith, a small game.
   It opens from the Name's card and is played one card at a time, as a story is: the child moves on by a tap, or the lesson
   moves on by itself when a clip ends. There are two orders of play; a lesson has the one or the other, never a mix.
   A NEW STORY (KIDS17; its row has "segs"):
     1. the Name, large, on its fruit, with no voice and no meaning line: two seconds, or a tap;
     2. the story, one line a card with its short title, over the story's own pictures (each line names its picture);
     3. after the line mid.after a card inside the story: the verse (the app's words, the app's reciter), or a hadith (its opening,
        its words and its source line; the companion reads the opening and the words, and they light up as he reads);
     4. the rest of the story;
     5. the end: the Name with its meaning line and the Names' own clip as.NNN; the verse card; the hadith card (one that the Name
        does not have is passed over). A verse or a hadith that comes twice is one file;
     6. the line that opens the game, the game, its win words, and the closing line if there is one;
     7. the last card, as below.
   AN OLDER LESSON (KIDS13; its row has "clips"):
     1. the Name, large, and its meaning - the Names' own clip as.NNN, unchanged - and the lesson's own word on the meaning, if it has one;
     2. the story, one line a card, over the lesson's two pictures (the second from the middle of the story to its end); on the
        story's last line the Name stands again, large, over the picture;
     3. the bridge clip, then the verse card: the verse from the app's Quran file, read by the app's reciter;
     4. the lines after the verse, if any;
     5. the line that opens the game, then the game (agames.js); when the child finishes it, the game's win words and their clip;
     6. the closing line, if any;
     7. the last card, with no voice: the parents' line, the source lines, the buttons, and the way on to the next Name (ORDER KIDS18, N1).
   Every sentence comes from asma-lessons.json (built from the lead's lessons file); the Name and its meaning line are the live
   Names' own (add.json). The children's voices read a hadith and say no verse. No Arabic literal in this file. */
(function () {
  'use strict';
  var B = window.BRM, h = B.h, t = B.t, icon = B.icon;
  function goneBack() { return { el: h('section'), enter: function () { B.back(); } }; }

  B.screens.alesson = function (p) {
    var n = Number(p && p.n) || 0, L = B.alessonOf(n), S = (B.ADD || {}).asma, live = S && S.lines[n - 1];
    if (!L || !live || !B.agame) return goneBack();
    var D = B.AL, P = B.P(), fromCard = !!(p && p.from === 'ism');
    // ----- the steps -----
    var steps = [], winClip = null;
    function newSteps() {
      var last = L.segs[L.segs.length - 1].pic, mid = L.mid || {};
      function shelf(kind, id, pic) { if (L[kind]) steps.push({ kind: kind, id: id, clip: kind === 'hadith' ? L.hadith.id : null, pic: pic }); }
      steps.push({ kind: 'name', id: 'name', pic: null });
      L.segs.forEach(function (c, i) { steps.push({ kind: 'line', id: 's' + (i + 1), clip: c.id, title: c.title, text: c.text, pic: c.pic }); if (mid.after === i + 1) shelf(mid.card, 'mid', c.pic); });
      steps.push({ kind: 'line', id: 'mean', clip: live.id, text: live.text, pic: null });
      shelf('verse', 'verse', null); shelf('hadith', 'hadith', null);
      steps.push({ kind: 'line', id: 'g', clip: L.g.id, text: L.g.text, pic: last }, { kind: 'game', id: 'game', pic: last }); winClip = L.w;
      if (L.e) steps.push({ kind: 'line', id: 'e', clip: L.e.id, text: L.e.text, pic: last });
    }
    function oldSteps() {
    var story = L.clips.filter(function (c) { return /^s\d+$/.test(c.k); }), half = Math.floor(story.length / 2);
    steps.push({ kind: 'line', id: 'name', clip: live.id, text: live.text, pic: null });
    L.clips.forEach(function (c) {
      if (c.k === 'm') steps.push({ kind: 'line', id: 'm', clip: c.id, text: c.text, pic: null });
      else if (/^s\d+$/.test(c.k)) {
        var i = Number(c.k.slice(1)) - 1, last = i === story.length - 1;
        steps.push({ kind: 'line', id: c.k, clip: c.id, text: c.text, pic: L.pics[i < half ? 0 : 1], over: last });
        if (last) { steps.push({ kind: 'line', id: 'bridge', clip: D.bridge.id, text: D.bridge.text, pic: L.pics[1] }); steps.push({ kind: 'verse', id: 'verse', pic: L.pics[1] }); }
      }
      else if (c.k === 'g') { steps.push({ kind: 'line', id: 'g', clip: c.id, text: c.text, pic: L.pics[1] }); steps.push({ kind: 'game', id: 'game', pic: L.pics[1] }); }
      else if (c.k === 'w') winClip = c;
      else steps.push({ kind: 'line', id: c.k, clip: c.id, text: c.text, pic: L.pics[1] });
    });
    }
    if (L.segs) newSteps(); else oldSteps();
    steps.push({ kind: 'end', id: 'end', pic: steps[steps.length - 1].pic });
    var idx = 0;
    // the next Name that has a lesson, in the Names' own order
    var nextN = 0; (D.ns || []).forEach(function (k) { if (!nextN && k > n) nextN = k; });

    // ----- the stage: the Name on its fruit, or one of the lesson's pictures, changed softly -----
    var layers = [h('img', { class: 'an-pic', alt: '', draggable: 'false' }), h('img', { class: 'an-pic', alt: '', draggable: 'false' })], top = -1, shownPic = null;
    var fruit = h('div', { class: 'an-fruit' }, h('b', { text: live.name })), over = h('div', { class: 'an-over' }, h('b', { text: live.name }));
    var sq = h('div', { class: 'an-sq' }, layers[0], layers[1], fruit, over);
    var stage = h('div', { class: 'an-stage' }, sq);
    function src(name) { return B.BASE + 'img/' + name + '.webp?v=' + B.V; }
    function showPic(name, withName) {   // a picture's name, or null: the Name on its fruit
      sq.classList.toggle('nm', !name); sq.classList.toggle('named', !!withName); sq.setAttribute('data-pic', name || 'name');
      if (!name || name === shownPic) return; shownPic = name;
      var nx = (top + 1) % 2, im = layers[nx], old = top >= 0 ? layers[top] : null; top = nx;
      im.onload = function () { if (shownPic !== name) return; im.classList.add('on'); if (old) old.classList.remove('on'); };
      im.src = src(name); if (im.complete && im.naturalWidth) im.onload();
    }
    // ----- the card, the controls, the cards over the screen, the game's room -----
    var body = h('div', { class: 'pg-in' }), pagerBox = h('div', { class: 'pager' }, body), pager = new B.Pager(pagerBox, body), more = h('div', { class: 'pg-more' });
    var titleEl = h('h3', { class: 'an-lt', hidden: true });   // a story line's short title (shown, not said)
    var dots = h('div', { class: 'dots' }); steps.forEach(function () { dots.appendChild(h('i')); });
    function cb(act, ic, label, main) { return h('button', { class: 'cb' + (main ? ' main' : ''), type: 'button', 'data-act': act, 'aria-label': label, title: label }, icon(ic)); }
    var bPrev = cb('prev', 'prev', t('player.prev')), bMain = cb('pause', 'pause', t('player.pause'), true), bNext = cb('next', 'next', t('player.next')), bReplay = cb('replay', 'replay', t('player.replay'));
    var card = h('div', { class: 'panel orn pr-card an-card' }, titleEl, pagerBox, more);
    var gameBox = h('div', { class: 'an-game' }), main = h('div', { class: 'an-main' }, stage, card, gameBox);
    var vcard = h('div', { class: 'vcard an-vcard' });
    var el = h('section', null, B.bar(t('asma.title')), main, h('div', { class: 'story-ctl' }, dots, h('div', { class: 'ctl-row' }, bPrev, bReplay, bMain, bNext)), vcard);
    el.setAttribute('data-lesson', L.id); el.setAttribute('data-n', String(n)); el.setAttribute('data-steps', String(steps.length)); el.setAttribute('data-game', L.game.type);

    var gone = false, token = 0, ctl = null, timer = null, nar = null, paused = false, ended = false, gm = null, cardFit = null, chain = null, wait7 = null, askedOn = false;
    function clear() { token++; clearTimeout(timer); if (ctl) { ctl.stop(); ctl = null; } gameKept(); }
    // ORDER KIDS18, N1: a game nobody touches is passed over after seven seconds (they are drawn as a ring round the "next" control); a finger on it, and it waits for the child as before
    function gameKept() { if (!wait7) return; wait7.c.stop(); if (wait7.r.el.parentNode) wait7.r.el.parentNode.removeChild(wait7.r.el); wait7 = null; }
    function gameWaits(my) {
      if (!B.chainOn() || B.clock.over()) return; var r = B.ring(false); bMain.appendChild(r.el);
      wait7 = { r: r, c: B.sevens(function (f) { r.set(f); }, function () { if (my !== token || gone) return; var q = B.chainNext('alesson', n); gameKept(); if (q && q.to) { finished(); onTo(q.to); } else go(steps.length - 1); }) };
      B.wakeCheck();
    }
    main.addEventListener('pointerdown', gameKept, true);
    function onTo(x) { B.go('alesson', { n: x.id, from: p && p.from }, { replace: true }); }
    function finished() { var st = P.asma.lessons || (P.asma.lessons = {}); st[n] = (st[n] || 0) + 1; B.save(); }   // kept on the device only
    // near the end, a little after the line's own voice, what follows is asked for, once
    function askOn(my) { if (!askedOn && steps[idx].id === 'g') setTimeout(function () { if (gone || askedOn || my !== token || paused) return; askedOn = true; B.chainAhead('alesson', n); }, 2500); }
    function setMain(mode) {   // pause | resume | next
      bMain.textContent = ''; bMain.appendChild(icon(mode === 'pause' ? 'pause' : mode === 'resume' ? 'play' : 'next'));
      bMain.setAttribute('data-act', mode); bMain.setAttribute('aria-label', t(mode === 'pause' ? 'player.pause' : mode === 'resume' ? 'player.resume' : 'player.next')); bMain.title = bMain.getAttribute('aria-label');
      bMain.classList.toggle('pulse', mode === 'next');
    }
    function paintDots() { steps.forEach(function (s, k) { dots.children[k].className = k < idx ? 'done' : (k === idx ? 'now' : ''); }); }
    function pages() { more.textContent = ''; if (pager.pages.length > 1) pager.pages.forEach(function (pg, k) { more.appendChild(h('i', { class: k === pager.cur ? 'on' : '' })); }); }
    pager.onpage = function () { pages(); };
    function closeCard() { vcard.classList.remove('on'); vcard.removeAttribute('data-card'); cardFit = null; }
    function closeGame() { main.classList.remove('game'); if (gm) { gameBox.textContent = ''; gm = null; } }
    function setPaused(on) { paused = on; setMain(on ? 'resume' : 'pause'); B.wakeCheck(); }
    function after(my, ms) { timer = setTimeout(function () { if (my === token && !paused && !gone) go(idx + 1); }, ms); }
    // the companion's clip of a line; a clip whose loading fails is asked for again as a story's part is (KIDS10)
    function say(id, my, onEnd) {
      var has = B.hasClip(id); bReplay.hidden = !has; el.classList.toggle('silent', !has);
      ctl = B.sayNar(id, nar, {
        frac: function () { if (main.classList.contains('game') || vcard.classList.contains('on')) return; pager.follow(nar.currentEl()); },
        end: function () { if (my !== token) return; if (nar) nar.rest(); onEnd(); },
        blocked: function () { setPaused(true); },
        again: [1500, 4000]
      });
      if (paused && has && ctl) ctl.pause();
    }
    // ----- one line: its words on the card, lit while the companion says them -----
    function line(s, my) {
      closeCard(); closeGame(); setMain('pause'); showPic(s.pic, !!s.over);
      titleEl.hidden = !s.title; titleEl.textContent = s.title || '';
      body.textContent = ''; nar = new B.Narration();
      var pr = h('p', { class: 'read pgk' + (s.clip === live.id ? ' an-mean' : '') }); body.appendChild(pr);
      nar.speak(nar.block(pr, s.text)); nar.seal(); nar.none(); pager.cur = 0; pager.layout(); pages();
      timer = setTimeout(function () { if (my === token) say(s.clip, my, function () { after(my, 1100); }); }, 600);
    }
    // ----- a new story's first card: the Name alone, large, on its fruit, with no voice; two seconds, or a tap -----
    function name(s, my) {
      closeCard(); closeGame(); setMain('pause'); bReplay.hidden = true; showPic(null, false); main.classList.add('solo');
      after(my, 2000);
    }
    stage.addEventListener('click', function () { if (steps[idx].kind === 'name') go(idx + 1); });
    // ----- the verse card: the verse from the app's Quran file, the app's reciter; the lesson waits for its end or for "next" -----
    function recite(my, c, onEnd) {
      var ays = vcard.querySelectorAll('.ay'), list = [], a, k; for (a = c.ayahFrom; a <= c.ayahTo; a++) list.push(a);
      ctl = B.recite(c.surah, list, {
        kept: true,   // a lesson's recitation is kept with the lessons; kept, it is played from the device
        est: function () { return 12; },
        ayah: function (i) { for (k = 0; k < ays.length; k++) ays[k].classList.toggle('now', k === i); },
        end: function () { for (k = 0; k < ays.length; k++) ays[k].classList.remove('now'); if (my === token && onEnd) onEnd(); },
        blocked: function () { setPaused(true); }
      });
      if (paused && ctl && ctl.pause) ctl.pause();
    }
    // a card taller than its room steps down, by its spacing first and then by its text size, so that it stands whole with nothing to scroll
    function fitCard(pn, my) {
      cardFit = function () {
        if (my !== token || gone || !pn.parentNode) return;
        ['tight', 'tight2', 'tight3'].forEach(function (c) { pn.classList.remove(c); });
        ['tight', 'tight2', 'tight3'].some(function (c) { if (pn.scrollHeight <= pn.clientHeight + 1) return true; pn.classList.add(c); return false; });
      };
      cardFit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (cardFit) cardFit(); });
    }
    function verse(s, my) {
      var c = L.verse; closeGame(); setMain('pause'); bReplay.hidden = false; showPic(s.pic, false);
      Promise.all([B.verses([c]), B.surahName(c.surah).catch(function () { return ''; })]).then(function (r) {
        if (my !== token || gone) return;
        var vs = r[0], q = h('p', { class: 'quran', 'data-ayah': c.surah + ':' + c.ayahFrom + (c.ayahTo > c.ayahFrom ? '-' + c.ayahTo : '') });
        vs.forEach(function (v) { q.appendChild(h('span', { class: 'ay', text: v.text })); if (vs.length > 1) q.appendChild(h('span', { class: 'n', text: B.num(v.a) })); q.appendChild(document.createTextNode(' ')); });
        vcard.textContent = ''; vcard.setAttribute('data-card', 'verse');
        var pn = h('div', { class: 'panel orn', 'data-card': 'verse' },
          // where the verse stands, in the app's own names and numbers
          h('span', { class: 'label ls-ref' }, icon('book'), r[1] ? h('span', { text: r[1] }) : null, h('span', { class: 'ls-ayn', text: B.num(c.ayahFrom) + (c.ayahTo > c.ayahFrom ? ' - ' + B.num(c.ayahTo) : '') })),
          q, B.reciterLine(null, B.reciteHeld(c.surah, c.ayahFrom, c.ayahTo)),
          h('div', { class: 'acts' },
            h('button', { class: 'btn leaf s', type: 'button', 'data-act': 'verse-listen', onclick: function () { clear(); paused = false; setMain('pause'); var k = token; recite(k, c, function () { after(k, 1500); }); } }, icon('sound'), t('story.ayah.listen')),
            h('button', { class: 'btn s', type: 'button', 'data-act': 'verse-next', onclick: function () { go(idx + 1); } }, t('player.next'), icon('next'))));
        vcard.appendChild(pn); void vcard.offsetWidth; vcard.classList.add('on'); fitCard(pn, my);
        timer = setTimeout(function () { if (my !== token) return; recite(my, c, function () { after(my, 1500); }); }, 900);
      }).catch(function () { if (my === token && !gone) go(idx + 1); });   // the Quran file did not arrive: the card is passed over
    }
    // ----- the hadith card: its opening, its words and its source line; the companion reads the opening and the words in one clip, and
    // the words light up with the voice as a story's line does; it moves on by itself after the clip, as a line does -----
    function hadith(s, my) {
      var H = L.hadith, op = h('p', { class: 'read an-hop' }), tx = h('p', { class: 'read hadith an-had' });
      closeGame(); setMain('pause'); bReplay.hidden = false; showPic(s.pic, false);
      nar = new B.Narration(); nar.speak(nar.block(op, H.opening)); nar.speak(nar.block(tx, H.text)); nar.seal(); nar.none();
      vcard.textContent = ''; vcard.setAttribute('data-card', 'hadith');
      var pn = h('div', { class: 'panel orn', 'data-card': 'hadith' }, op, tx, h('p', { class: 'an-src an-hsrc', text: H.source }),
        h('div', { class: 'acts' },
          h('button', { class: 'btn leaf s', type: 'button', 'data-act': 'hadith-listen', onclick: function () { clear(); paused = false; setMain('pause'); read(token); } }, icon('sound'), t('player.listen')),
          h('button', { class: 'btn s', type: 'button', 'data-act': 'hadith-next', onclick: function () { go(idx + 1); } }, t('player.next'), icon('next'))));
      function read(k) { nar.none(); say(H.id, k, function () { after(k, 1100); }); }
      vcard.appendChild(pn); void vcard.offsetWidth; vcard.classList.add('on'); fitCard(pn, my);
      timer = setTimeout(function () { if (my === token) read(my); }, 900);
    }
    // ----- the game: it waits for the child; when it is won, its win words stand on the screen and the companion says their clip -----
    function game(s, my) {
      closeCard(); closeGame(); setMain('next'); bMain.classList.remove('pulse'); bReplay.hidden = true; showPic(s.pic, false);
      gm = B.agame(L.game, { win: function () {
        if (my !== token || gone) return;
        el.setAttribute('data-won', '1');
        if (!winClip) { bMain.classList.add('pulse'); after(my, 2500); return; }
        nar = new B.Narration(); nar.speak(nar.block(gm.said, winClip.text)); nar.seal(); nar.none(); setMain('pause');
        timer = setTimeout(function () { if (my !== token) return; say(winClip.id, my, function () { setMain('next'); after(my, 1500); }); bReplay.hidden = true; }, 500);   // no 'again' here: it would begin the game anew
      } });
      gameBox.appendChild(gm.el); main.classList.add('game'); gameWaits(my);
    }
    // ----- the last card, with no voice: the parents' line, the source lines, and the three buttons -----
    function end(s, my) {
      closeGame(); ended = true; setMain('next'); bMain.classList.remove('pulse'); bMain.disabled = true; bReplay.hidden = true; showPic(s.pic, false);
      finished(); el.setAttribute('data-done', '1');
      vcard.textContent = ''; vcard.setAttribute('data-card', 'end');
      var all, srcs = h('div', { class: 'an-srcs' }); L.source.forEach(function (x) { srcs.appendChild(h('p', { class: 'an-src', text: x })); });
      var pn = h('div', { class: 'panel orn an-end', 'data-card': 'end' },
        h('h3', { class: 'an-h', text: t('asma.lesson.home') }), h('p', { class: 'an-home', text: L.home }),
        h('h3', { class: 'an-h an-h2', text: t('asma.lesson.sources') }), srcs,
        h('div', { class: 'acts' },
          h('button', { class: 'btn quiet s', type: 'button', 'data-act': 'alesson-again', onclick: function () { go(0); } }, icon('restart'), h('span', { text: t('asma.lesson.again') })),
          all = h('button', { class: 'btn leaf s', type: 'button', 'data-act': 'alesson-all', onclick: function () { if (fromCard) B.backBy(2); else if (p && p.from === 'asma') B.back(); else B.go('asma', null, { replace: true }); } }, h('span', { text: t('asma.lesson.all') }))));
      // the next Name and its story: by the child's tap, or by itself after seven seconds while the switch of "story after story" is on
      chain = B.chainCard({ kind: 'alesson', id: n, host: vcard, acts: pn.querySelector('.acts'), before: all, act: 'alesson-next', attr: 'data-n', go: onTo, fit: function () { if (cardFit) cardFit(); },
        plain: function () { var b = nextN && h('button', { class: 'btn s', type: 'button', 'data-act': 'alesson-next', onclick: function () { onTo({ id: nextN }); } }, h('span', { text: t('asma.lesson.next') }), icon('next')); if (b) b.setAttribute('data-n', String(nextN)); return b || null; } });
      pn.appendChild(chain.el); vcard.appendChild(pn); void vcard.offsetWidth; vcard.classList.add('on'); fitCard(pn, my); chain.show(); chain.begin();
    }
    function chainOff() { if (chain) chain.leave(); chain = null; }
    function go(k) {
      if (gone) return; clear(); chainOff(); B.lineStop();
      idx = Math.max(0, Math.min(steps.length - 1, k)); var s = steps[idx], my = token; askOn(my);
      ended = false; paused = false; bMain.disabled = false; el.removeAttribute('data-done'); el.removeAttribute('data-won'); el.classList.remove('silent'); main.classList.remove('solo');
      el.setAttribute('data-step', s.id); el.setAttribute('data-kind', s.kind);
      paintDots(); bPrev.disabled = idx === 0; bNext.disabled = idx === steps.length - 1;
      if (s.kind === 'name') return name(s, my);
      if (s.kind === 'line') return line(s, my);
      if (s.kind === 'verse') return verse(s, my);
      if (s.kind === 'hadith') return hadith(s, my);
      if (s.kind === 'game') return game(s, my);
      return end(s, my);
    }
    bMain.addEventListener('click', function () {
      var mode = bMain.getAttribute('data-act');
      if (mode === 'next') { if (!ended) go(idx + 1); return; }
      if (mode === 'pause') { paused = true; clearTimeout(timer); if (ctl && !ctl.done) ctl.pause(); setMain('resume'); }
      else { paused = false; setMain('pause'); if (ctl && !ctl.done) ctl.resume(); else go(idx); }
    });
    bNext.addEventListener('click', function () { go(idx + 1); });
    bPrev.addEventListener('click', function () { go(idx - 1); });
    bReplay.addEventListener('click', function () { go(idx); });
    card.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('button')) return; if (pager.pages.length > 1) { pager.show((pager.cur + 1) % pager.pages.length); pages(); } });
    var onResize = function () { if (gone) return; pager.layout(); pages(); if (cardFit) cardFit(); if (gm && gm.layout) gm.layout(); };
    window.addEventListener('resize', onResize);
    return {
      el: el,
      enter: function () {
        // the lesson's pictures are fetched now, when it opens: its own and the game's small ones; and the Quran file for the verse card
        var names = {}; L.pics.forEach(function (x) { names[x] = 1; }); (B.agamePics ? B.agamePics(L.game) : []).forEach(function (x) { names[x] = 1; });
        B.preload(Object.keys(names)); B.data('quran').catch(function () {});
        B.packReady.then(function () { if (!gone) go(0); });
      },
      leave: function () { gone = true; clear(); chainOff(); window.removeEventListener('resize', onResize); },
      // the screen stays awake while the story plays and while a count runs; a game the child is at does not hold it, as before
      awake: function () { return !gone && (ended ? !!(chain && chain.busy()) : steps[idx].kind === 'game' ? !!wait7 || !!(ctl && !ctl.done) : !paused); },
      get chain() { return chain; },
      hide: function () {
        if (ended || paused) { B.stopVoice(); return; }
        var playing = !!(ctl && !ctl.done);
        if (steps[idx].kind === 'game' && !playing) return;   // the game waits for the child: there is nothing to hold
        paused = true; clearTimeout(timer); if (playing) ctl.pause(); setMain('resume');
      },
      // the checks' own way in: jump to a step, read where the lesson is
      test: { go: function (id) { for (var k = 0; k < steps.length; k++) if (steps[k].id === id) return go(k); }, state: function () { return { n: n, idx: idx, id: steps[idx].id, kind: steps[idx].kind, paused: paused, ended: ended, story: !!L.segs, steps: steps.map(function (s) { return s.id; }), clips: steps.filter(function (s) { return s.clip; }).map(function (s) { return s.clip; }), win: winClip && winClip.id, pages: pager.pages.length, page: pager.cur, won: !!(gm && gm.won()), next: nextN }; } }
    };
  };
})();
