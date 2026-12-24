/* Baraem Ezik (KIDS4) - the two doors (the prayer's and the lessons') and the lesson player.
   A door is a page of picture cards, as the games' door is. A lesson is read one line at a time: its title, its sentence in
   large type lit by the clip's own pauses, one picture in its own frame, the count of the lines, and the control row of the prayer walk; it
   goes on by itself. A card is a step of its own after its line: a verse from the app's Quran file read by the app's
   reciter, or a hadith shown in silence that waits for the child's tap.
   Every sentence comes from add.json (built from the lead's draft); a dhikr is the exact slice of /adhkar.json, checked
   before it is drawn; a hadith is the slice the build cut from the app's own file and checked by its sha256.
   No Arabic literal in this file. */
(function () {
  'use strict';
  var B = window.BRM, h = B.h, t = B.t, icon = B.icon;
  function A() { return B.ADD || {}; }
  function lessonOf(k) { return (A().lessons || {})[k] || null; }
  function goneBack() { return { el: h('section'), enter: function () { B.back(); } }; }

  // ---------- the doors ----------
  var DOOR = { salah: { title: 'salah.door.title', line: 'sec.salah' }, durus: { title: 'durus.title', line: 'sec.durus' } };
  function cardTitle(k) { return k === 'sifa' ? t('salah.sifa') : t(lessonOf(k).card); }
  function cardPic(k) { return k === 'sifa' ? (A().cards || {}).sifa : lessonOf(k).cover; }
  function openCard(k, opt) { if (k === 'sifa') B.go('prayer', null, opt); else B.go('lesson', { k: k }, opt); }
  function door(d) {
    return function () {
      var cards = B.doorCards(d), P = B.P();
      if (!cards.length) return goneBack();
      // a door with one card is not a door: its card opens in the door's place
      if (cards.length === 1) return { el: h('section'), enter: function () { openCard(cards[0], { replace: true }); } };
      var body = h('div', { class: 'body gm-home dr-home', 'data-n': String(cards.length) });
      var el = h('section', null, h('div', { class: 'plate', style: 'background-image:' + B.url('games') }), B.bar(t(DOOR[d].title)), body);
      el.setAttribute('data-door', d);
      cards.forEach(function (k) {
        var seen = k === 'sifa' ? !!P.prayer.done : !!(P.lessons[k] || {}).done;
        body.appendChild(h('button', { class: 'gm-card dr-card', type: 'button', 'data-card': k, onclick: function () { B.sfx.pop(); openCard(k); } },
          h('span', { class: 'pic' }, B.img(cardPic(k))), seen ? h('span', { class: 'seen' }, icon('check')) : null, h('b', { text: cardTitle(k) })));
      });
      return { el: el, enter: function () { B.firstLine(DOOR[d].line, DOOR[d].line); } };
    };
  }
  B.screens.salah = door('salah');
  B.screens.durus = door('durus');

  // ---------- a lesson ----------
  B.screens.lesson = function (p) {
    var key = p && p.k, L = lessonOf(key); if (!L) return goneBack();
    var child = B.child() || {}, who = child.gender === 'girl' ? 'girl' : 'boy';
    // the lines this child sees (a line may be a boy's or a girl's only); a card is a step of its own after its line
    var lines = L.lines.filter(function (l) { return !l.only || l.only === who; }), steps = [];
    lines.forEach(function (l, n) {
      steps.push({ kind: 'line', l: l, n: n, id: l.id });
      (L.cards || []).forEach(function (c, ci) { if (c.after === l.id) steps.push({ kind: c.kind, c: c, n: n, id: c.kind + ':' + l.id + ':' + ci }); });
    });
    steps.push({ kind: 'end', n: lines.length - 1, id: 'end' });
    var P = B.P(), st = P.lessons[key] || (P.lessons[key] = {}), idx = 0, i;
    if (st.at) for (i = 0; i < steps.length; i++) if (steps[i].kind === 'line' && steps[i].l.id === st.at) idx = i;
    function picOf(l) { return (who === 'girl' && l.picGirl) || l.pic || L.cover; }
    function dimOf(l) { return !l.pic || !!l.dim; }

    // ----- the stage: one picture, changed softly from line to line; a line with no picture of its own keeps the cover, dimmed -----
    var layers = [h('img', { class: 'ls-pic', alt: '', draggable: 'false' }), h('img', { class: 'ls-pic', alt: '', draggable: 'false' })], top = -1, shownPic = null;
    var sq = h('div', { class: 'ls-sq' }, layers[0], layers[1]);
    var stage = h('div', { class: 'ls-stage' }, sq);   // the picture stands whole under the top bar: nothing of it is ever covered
    function src(name) { return B.BASE + 'img/' + name + '.webp?v=' + B.V; }
    function showPic(name, dim) {
      sq.classList.toggle('dim', !!dim); sq.setAttribute('data-pic', name); sq.setAttribute('data-dim', dim ? '1' : '0');
      if (name === shownPic) return; shownPic = name;
      var nx = (top + 1) % 2, im = layers[nx], old = top >= 0 ? layers[top] : null; top = nx;
      im.onload = function () { if (shownPic !== name) return; im.classList.add('on'); if (old) old.classList.remove('on'); };
      im.src = src(name); if (im.complete && im.naturalWidth) im.onload();
    }
    // ----- the card -----
    var cnt = h('span', { class: 'label ls-n' }), ttl = h('h2', { class: 'pr-t' }), body = h('div', { class: 'pg-in' }), pagerBox = h('div', { class: 'pager' }, body), pager = new B.Pager(pagerBox, body), more = h('div', { class: 'pg-more' });
    var dots = h('div', { class: 'dots' }); lines.forEach(function () { dots.appendChild(h('i')); });
    function cb(act, ic, label, main) { return h('button', { class: 'cb' + (main ? ' main' : ''), type: 'button', 'data-act': act, 'aria-label': label, title: label }, icon(ic)); }
    var bPrev = cb('prev', 'prev', t('player.prev')), bMain = cb('pause', 'pause', t('player.pause'), true), bNext = cb('next', 'next', t('player.next')), bReplay = cb('replay', 'replay', t('player.replay'));
    var card = h('div', { class: 'panel orn pr-card ls-card' }, h('div', { class: 'pr-head' }, ttl, cnt), pagerBox, more);
    var vcard = h('div', { class: 'vcard ls-vcard' });
    var el = h('section', null, B.bar(t(L.card)), stage, card, h('div', { class: 'story-ctl' }, dots, h('div', { class: 'ctl-row' }, bPrev, bReplay, bMain, bNext)), vcard);
    el.setAttribute('data-lesson', key); el.setAttribute('data-who', who); el.setAttribute('data-lines', String(lines.length)); el.setAttribute('data-steps', String(steps.length));

    var gone = false, token = 0, ctl = null, timer = null, nar = null, paused = false, ended = false;
    function clear() { token++; clearTimeout(timer); if (ctl) { ctl.stop(); ctl = null; } }
    function setMain(mode) {   // pause | resume | next
      bMain.textContent = ''; bMain.appendChild(icon(mode === 'pause' ? 'pause' : mode === 'resume' ? 'play' : 'next'));
      bMain.setAttribute('data-act', mode); bMain.setAttribute('aria-label', t(mode === 'pause' ? 'player.pause' : mode === 'resume' ? 'player.resume' : 'player.next')); bMain.title = bMain.getAttribute('aria-label');
      bMain.classList.toggle('pulse', mode === 'next');
    }
    function paintDots(s) { lines.forEach(function (l, n) { dots.children[n].className = (s.kind === 'end' || n < s.n) ? 'done' : (n === s.n ? 'now' : ''); }); }
    function pages() { more.textContent = ''; if (pager.pages.length > 1) pager.pages.forEach(function (pg, k) { more.appendChild(h('i', { class: k === pager.cur ? 'on' : '' })); }); }
    pager.onpage = function () { pages(); };
    function head(s) { cnt.textContent = B.fill(t('lesson.step'), { n: B.num(s.n + 1), total: B.num(lines.length) }); ttl.textContent = lines[s.n].title || ''; }
    function closeCard() { vcard.classList.remove('on'); vcard.removeAttribute('data-card'); }
    function setPaused(on) { paused = on; setMain(on ? 'resume' : 'pause'); }

    // one line: its sentence; the two lines that end on a dhikr show their lead, then the dhikr as its exact slice in the dhikr's own type
    function build(l, my) {
      var need = l.dhikr ? B.slice({ item: l.dhikr.item, start: l.dhikr.start, text: l.dhikr.text }) : Promise.resolve(null);
      return need.then(function (dh) {
        if (my !== token || gone) return;
        body.textContent = ''; nar = new B.Narration();
        var pr = h('p', { class: 'read pgk' }); body.appendChild(pr);
        if (!l.dhikr) nar.speak(nar.block(pr, l.text));
        else {
          nar.speak(nar.block(pr, l.lead));
          if (dh == null) nar.silent(l.dhikr.text);   // a slice that does not match its source is not drawn; the clip still takes its time
          else { var box = h('div', { class: 'pgk pr-dh' }), d = h('p', { class: 'read dhikr', 'data-item': String(l.dhikr.item) }); box.appendChild(d); body.appendChild(box); nar.speak(nar.block(d, dh, { phrases: true })); }
        }
        nar.seal(); nar.none(); pager.cur = 0; pager.layout(); pages();
      });
    }
    function lineDone(my) {   // a line has been read to its end: the lesson goes on by itself
      if (my !== token) return; if (nar) nar.all();
      timer = setTimeout(function () { if (my === token && !paused) go(idx + 1); }, 1000);
    }
    function say(l, my) {
      // a line whose clip is not in the pack: no listen control, the words stay, the lesson goes on in reading time
      var has = B.hasClip(l.id); bReplay.hidden = !has; card.classList.toggle('silent', !has);
      ctl = B.sayNar(l.id, nar, {
        frac: function () { pager.follow(nar.currentEl()); },
        end: function () { lineDone(my); },
        blocked: function () { setPaused(true); }
      });
      if (paused && has && ctl) ctl.pause();
    }
    function line(s, my) {
      var l = s.l; closeCard(); setMain('pause'); bReplay.hidden = false; head(s); showPic(picOf(l), dimOf(l));
      st.at = l.id; B.save();
      body.textContent = '';   // never the last line's words under this line's title
      build(l, my).then(function () { if (my !== token || gone) return; timer = setTimeout(function () { if (my === token) say(l, my); }, 600); });
    }
    // ----- the verse card: the verse from the app's Quran file, the app's reciter; the lesson waits for its end or for "next" -----
    function recite(my, c, onEnd) {
      var ays = vcard.querySelectorAll('.ay'), list = [], a, k; for (a = c.ayahFrom; a <= c.ayahTo; a++) list.push(a);
      ctl = B.recite(c.surah, list, {
        est: function () { return 12; },
        ayah: function (n) { for (k = 0; k < ays.length; k++) ays[k].classList.toggle('now', k === n); },
        end: function () { for (k = 0; k < ays.length; k++) ays[k].classList.remove('now'); if (my === token && onEnd) onEnd(); },
        blocked: function () { setPaused(true); }
      });
      if (paused && ctl && ctl.pause) ctl.pause();
    }
    function verse(s, my) {
      var c = s.c; head(s); setMain('pause'); bReplay.hidden = false;
      Promise.all([B.verses([c]), B.surahName(c.surah).catch(function () { return ''; })]).then(function (r) {
        if (my !== token || gone) return;
        var vs = r[0], q = h('p', { class: 'quran', 'data-ayah': c.surah + ':' + c.ayahFrom + (c.ayahTo > c.ayahFrom ? '-' + c.ayahTo : '') });
        vs.forEach(function (v) { q.appendChild(h('span', { class: 'ay', text: v.text })); if (vs.length > 1) q.appendChild(h('span', { class: 'n', text: B.num(v.a) })); q.appendChild(document.createTextNode(' ')); });
        vcard.textContent = ''; vcard.setAttribute('data-card', 'verse');
        vcard.appendChild(h('div', { class: 'panel orn', 'data-card': 'verse' },
          // where the verse stands, in the app's own names and numbers (the lead's file gives this card no words of its own)
          h('span', { class: 'label ls-ref' }, icon('book'), r[1] ? h('span', { text: r[1] }) : null, h('span', { class: 'ls-ayn', text: B.num(c.ayahFrom) + (c.ayahTo > c.ayahFrom ? ' - ' + B.num(c.ayahTo) : '') })),
          q, h('span', { class: 'src-line' }, icon('sound'), h('span', { text: t('prayer.reciter') })),
          h('div', { class: 'acts' },
            h('button', { class: 'btn leaf s', type: 'button', 'data-act': 'verse-listen', onclick: function () { clear(); paused = false; setMain('pause'); var k = token; recite(k, c, function () { timer = setTimeout(function () { if (k === token && !paused) go(idx + 1); }, 1500); }); } }, icon('sound'), t('story.ayah.listen')),
            h('button', { class: 'btn s', type: 'button', 'data-act': 'verse-next', onclick: function () { go(idx + 1); } }, t('player.next'), icon('next')))));
        void vcard.offsetWidth; vcard.classList.add('on');
        timer = setTimeout(function () { if (my !== token) return; recite(my, c, function () { timer = setTimeout(function () { if (my === token && !paused) go(idx + 1); }, 1500); }); }, 900);
      }).catch(function () { if (my === token && !gone) go(idx + 1); });   // the Quran file did not arrive: the lesson goes on, the card is passed over
    }
    // ----- the hadith card: the words in silence, with their label; it waits for the child's tap -----
    function hadith(s, my) {
      var c = s.c; head(s); setMain('next'); bReplay.hidden = true;
      vcard.textContent = ''; vcard.setAttribute('data-card', 'hadith');
      vcard.appendChild(h('div', { class: 'panel orn', 'data-card': 'hadith', 'data-sha': c.sha256 || '' },
        h('span', { class: 'label', text: c.label || '' }), h('p', { class: 'hadith' + (Array.from(c.text).length > 240 ? ' long' : ''), text: c.text }),
        h('div', { class: 'acts' }, h('button', { class: 'btn', type: 'button', 'data-act': 'hadith-next', onclick: function () { go(idx + 1); } }, t('player.next'), icon('next')))));
      void vcard.offsetWidth; vcard.classList.add('on');
    }
    // ----- the last step: the lesson is done; the first time it was heard to its last line, its tree is planted -----
    function end(my) {
      ended = true; setMain('next'); bMain.classList.remove('pulse'); bMain.disabled = true; bReplay.hidden = true;
      var first = !st.done; st.done = (st.done || 0) + 1; st.at = null; B.save();
      el.setAttribute('data-done', '1'); showPic(L.cover, false);
      vcard.textContent = ''; vcard.setAttribute('data-card', 'end');
      vcard.appendChild(h('div', { class: 'panel orn', 'data-card': 'end' },
        h('span', { class: 'label honey' }, icon('star'), h('span', { text: t('lesson.done') })),
        h('span', { class: 'ls-endpic' }, B.img(L.cover)), h('p', { class: 'keep', text: t(L.card) }),
        h('div', { class: 'acts' },
          h('button', { class: 'btn s', type: 'button', 'data-act': 'lesson-again', onclick: function () { go(0); } }, icon('restart'), t('lesson.again')),
          h('button', { class: 'btn quiet s', type: 'button', 'data-act': 'lesson-back', 'aria-label': t('common.back'), onclick: function () { B.back(); } }, icon('back'), t('common.back')))));
      void vcard.offsetWidth; vcard.classList.add('on');
      if (first) timer = setTimeout(function () { if (my === token && !gone) B.earn('lesson', key, t(L.card)); }, 900);
    }
    function go(n) {
      if (gone) return; clear(); B.lineStop();
      idx = Math.max(0, Math.min(steps.length - 1, n)); var s = steps[idx], my = token;
      ended = false; paused = false; bMain.disabled = false; el.removeAttribute('data-done');
      el.setAttribute('data-step', s.id); el.setAttribute('data-kind', s.kind); el.setAttribute('data-n', String(s.n + 1));
      paintDots(s); bPrev.disabled = idx === 0; bNext.disabled = idx === steps.length - 1;
      if (s.kind === 'line') return line(s, my);
      if (s.kind === 'quran') return verse(s, my);
      if (s.kind === 'hadith') return hadith(s, my);
      return end(my);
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
    var onResize = function () { if (!gone) { pager.layout(); pages(); } };
    window.addEventListener('resize', onResize);
    return {
      el: el,
      enter: function () {
        // the lesson's pictures are fetched now, when it opens: this child's own, and the Quran file if a verse card is on the way
        var names = {}; names[L.cover] = 1; lines.forEach(function (l) { names[picOf(l)] = 1; });
        B.preload(Object.keys(names)); if ((L.cards || []).some(function (c) { return c.kind === 'quran'; })) B.data('quran').catch(function () {});
        go(idx);
      },
      leave: function () { gone = true; clear(); window.removeEventListener('resize', onResize); },
      hide: function () { if (!paused && !ended) { paused = true; clearTimeout(timer); if (ctl && !ctl.done) ctl.pause(); setMain('resume'); } else B.stopVoice(); },
      // the checks' own way in: jump to a step, read where the lesson is
      test: { go: function (id) { for (var k = 0; k < steps.length; k++) if (steps[k].id === id) return go(k); }, state: function () { return { idx: idx, id: steps[idx].id, kind: steps[idx].kind, paused: paused, ended: ended, steps: steps.map(function (s) { return s.id; }), lines: lines.map(function (l) { return l.id; }), pages: pager.pages.length, page: pager.cur }; } }
    };
  };
})();
