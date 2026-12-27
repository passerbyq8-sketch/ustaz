/* Baraem Ezik (KIDS2) - the prayer, step by step: Fajr in fifteen steps (q1..q15), then one board for the other prayers (q16).
   The figure is the section's own rig (rig.js): a boy or a girl on one skeleton, by the child's own choice at the entry.
   Every sentence comes from content.json; every dhikr is the exact slice the content file gives, checked against
   /adhkar.json before it is drawn; Al-Fatiha comes from the app's Quran file and is heard only from the app's reciter.
   No Arabic literal in this file. */
(function () {
  'use strict';
  var B = window.BRM, h = B.h, t = B.t, icon = B.icon, NS = 'http://www.w3.org/2000/svg';

  // where the figure stands on the painted stage (a square of 200 units): its ankle, the ground under it, its standing height
  var FIG = { x: 62, gy: 166, h: 104 };
  var POSE = { taslim: 'sit' };   // the step of the two salams starts from the sitting, hands flat on the thighs

  B.screens.prayer = function () {
    var PR = B.content.prayer, steps = PR.steps, F = PR.fatiha, child = B.child() || {}, skin = child.gender === 'girl' ? 'girl' : 'boy';
    var order = []; steps.forEach(function (s) { order.push(s.id); if (F && s.id === F.afterStep) order.push('fatiha'); });
    var P = B.P(), idx = 0;
    if (P.prayer.at && order.indexOf(P.prayer.at) > 0) idx = order.indexOf(P.prayer.at);

    // ----- the stage -----
    var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 200 200'); svg.setAttribute('class', 'pr-fig'); svg.setAttribute('aria-hidden', 'true');
    var board = h('div', { class: 'pr-board panel', hidden: true });
    var sq = h('div', { class: 'pr-sq', style: 'background-image:' + B.url('stage') }, B.img('mat', 'pr-mat'), svg, board);
    var stage = h('div', { class: 'pr-stage' }, sq, h('div', { class: 'pr-top' }, B.bar(t('prayer.title'))));
    var rig = B.Rig(svg, { skin: skin, x: FIG.x, gy: FIG.gy, h: FIG.h, pose: 'stand' });
    // ----- the card -----
    var num = h('b', { class: 'pr-n' }), ttl = h('h2', { class: 'pr-t' }), body = h('div', { class: 'pg-in' }), pagerBox = h('div', { class: 'pager' }, body), pager = new B.Pager(pagerBox, body), more = h('div', { class: 'pg-more' });
    var dots = h('div', { class: 'dots' }); steps.forEach(function () { dots.appendChild(h('i')); });
    function cb(act, ic, label, main) { return h('button', { class: 'cb' + (main ? ' main' : ''), type: 'button', 'data-act': act, 'aria-label': label, title: label }, icon(ic)); }
    var bPrev = cb('prev', 'prev', t('player.prev')), bMain = cb('pause', 'pause', t('player.pause'), true), bNext = cb('next', 'next', t('player.next')), bReplay = cb('replay', 'replay', t('player.replay'));
    var bAll = h('button', { class: 'label pr-all', type: 'button', 'data-act': 'playall', 'aria-pressed': 'false' }, icon('loop'), h('span', { text: t('player.playall') }));
    var card = h('div', { class: 'panel orn pr-card' }, h('div', { class: 'pr-head' }, num, ttl, bAll), pagerBox, more);
    var el = h('section', null, stage, card, h('div', { class: 'story-ctl' }, dots, h('div', { class: 'ctl-row' }, bPrev, bReplay, bMain, bNext)));
    el.setAttribute('data-skin', skin);

    var gone = false, token = 0, ctl = null, timer = null, nar = null, paused = false, all = false, ended = false, cues = [];
    function clear() { token++; clearTimeout(timer); if (ctl) { ctl.stop(); ctl = null; } cues = []; }
    function setMain(mode) {   // pause | resume | next
      bMain.textContent = ''; bMain.appendChild(icon(mode === 'pause' ? 'pause' : mode === 'resume' ? 'play' : 'next'));
      bMain.setAttribute('data-act', mode); bMain.setAttribute('aria-label', t(mode === 'pause' ? 'player.pause' : mode === 'resume' ? 'player.resume' : 'player.next')); bMain.title = bMain.getAttribute('aria-label');
      bMain.classList.toggle('pulse', mode === 'next');
    }
    function paintDots() {
      var id = order[idx], at = steps.map(function (s) { return s.id; }).indexOf(id === 'fatiha' ? F.afterStep : id);
      steps.forEach(function (s, n) { dots.children[n].className = n < at ? 'done' : (n === at ? 'now' : ''); });
    }
    function pages() { more.textContent = ''; if (pager.pages.length > 1) pager.pages.forEach(function (p, k) { more.appendChild(h('i', { class: k === pager.cur ? 'on' : '' })); }); }
    pager.onpage = function () { pages(); };

    // the board of the other prayers: each prayer's rak'ahs as dots, with a small mark where a tashahhud is sat
    function drawBoard() {
      board.textContent = ''; board.appendChild(h('h3', { class: 'pr-bt', text: t('prayer.rest.title') }));
      (PR.restBoard || []).forEach(function (r) {
        var row = h('div', { class: 'pr-rk' }), i;
        for (i = 1; i <= r.rakaat; i++) { row.appendChild(h('i', { class: 'rk' })); if (i === 2 || (i === r.rakaat && r.rakaat > 2)) row.appendChild(h('i', { class: 'ts' })); }
        board.appendChild(h('div', { class: 'pr-row', 'data-rakaat': String(r.rakaat) }, h('b', { text: r.name }), row, h('span', { text: r.label })));
      });
    }
    function showBoard(on) {
      if (on && !board.firstChild) drawBoard();
      board.hidden = !on; svg.style.opacity = on ? '0' : '1'; sq.querySelector('.pr-mat').style.opacity = on ? '0' : '1';
    }

    // one step: its sentences, and each dhikr as its exact slice in large coloured type (with a counter when it is repeated)
    function buildStep(st, my) {
      return Promise.all((st.showAdhkar || []).map(function (sl) { return B.slice(sl); })).then(function (texts) {
        if (my !== token || gone) return;   // the child has moved on: this draw writes nothing
        var left = (st.showAdhkar || []).map(function (sl, i) { return { sl: sl, text: texts[i] }; }), k = 0;
        body.textContent = ''; nar = new B.Narration();
        st.parts.forEach(function (part) {
          if (typeof part === 'string') { var p = h('p', { class: 'read pgk' }); body.appendChild(p); nar.speak(nar.block(p, part)); return; }
          var e = null, i; for (i = 0; i < left.length; i++) if (left[i] && left[i].sl.item === part.adhkar) { e = left[i]; left[i] = null; break; }
          if (!e) return;
          if (e.text == null) { nar.silent(e.sl.text); return; }                 // a slice that does not match its source is not drawn
          var box = h('div', { class: 'pgk pr-dh' }), d = h('p', { class: 'read dhikr' + (k % 3 ? ' k' + (k % 3 + 1) : ''), 'data-item': String(e.sl.item) }), cnt = e.sl.count > 1 ? B.counter(e.sl.count, { voice: 'all' }) : null;
          k++; box.appendChild(d); if (cnt) box.appendChild(cnt.el); body.appendChild(box);
          nar.speak(nar.block(d, e.text, { phrases: true, dots: cnt }));
        });
        nar.seal(); nar.none(); pager.cur = 0; pager.layout(); pages();
      });
    }
    function done(my) {   // a step has been read to its end
      if (my !== token) return; if (nar) nar.all();
      cues.forEach(function (c) { if (!c.done) { c.done = true; c.run(); } });
      if (idx >= order.length - 1) return finish();
      if (all && !paused) timer = setTimeout(function () { if (my === token) go(idx + 1); }, 1000);
      else setMain('next');
    }
    function finish() {
      ended = true; all = false; bAll.setAttribute('aria-pressed', 'false'); setMain('next'); bMain.classList.remove('pulse'); bMain.disabled = true;
      P.prayer.at = null; P.prayer.done = (P.prayer.done || 0) + 1; B.save(); B.count('prayer', 1);
      el.setAttribute('data-done', '1');
      var got = B.earn('prayer', 'walk', t('prayer.title'), { title: t('prayer.done') });   // the first whole walk plants its tree
      if (!got) B.sheet({ name: 'prayer-done', icon: 'star', title: t('prayer.done'), actions: [{ label: t('player.restart'), icon: 'restart', act: 'restart', run: function () { go(0); } }, { label: t('common.back'), cls: 'quiet', act: 'sheet-back', run: function () { B.back(); } }] });
    }
    function say(st, my) {
      // a step whose clip is not in the pack: no listen control, the words stay as they are, the walk goes on in reading time
      var has = B.hasClip(st.id); bReplay.hidden = !has; card.classList.toggle('silent', !has); if (!has) { setMain('next'); bMain.classList.remove('pulse'); }
      // the step of the two salams: the head turns to the right with the first, to the left with the second
      if (st.pose === 'taslim') {
        var ss = nar.sentenceStarts();
        if (ss.length >= 4) cues = [{ at: ss[1], run: function () { rig.to('taslim-right', 800); } }, { at: ss[3], run: function () { rig.to('taslim-left', 1100); } }];
        else cues = [{ at: 0.3, run: function () { rig.to('taslim-right', 800); } }, { at: 0.62, run: function () { rig.to('taslim-left', 1100); } }];
        cues.push({ at: 0.97, run: function () { timer = setTimeout(function () { if (my === token) rig.to('sit', 900); }, 1300); } });
      }
      ctl = B.sayNar(st.id, nar, {
        frac: function (f) { pager.follow(nar.currentEl()); cues.forEach(function (c) { if (!c.done && f >= c.at) { c.done = true; c.run(); } }); },
        end: function () { done(my); },
        blocked: function () { paused = true; setMain('resume'); }
      });
      if (paused && has && ctl) ctl.pause();
    }
    function fatiha(my) {
      num.textContent = ''; num.hidden = true; ttl.textContent = t('prayer.fatiha.label'); bReplay.hidden = false; card.classList.remove('silent');
      var ay = [], a; for (a = F.ayahFrom; a <= F.ayahTo; a++) ay.push(a);
      body.textContent = '';   // never the last step's words under this name
      B.verses([F]).then(function (vs) {
        if (my !== token || gone) return;
        body.textContent = ''; nar = null;
        var q = h('p', { class: 'quran pgk', 'data-surah': String(F.surah) }), spans = [];
        vs.forEach(function (v) {
          var s = h('span', { class: 'ay', 'data-ayah': v.s + ':' + v.a });
          v.text.split(' ').forEach(function (w, i) { if (i) s.appendChild(document.createTextNode(' ')); s.appendChild(h('span', { class: 'pg', text: w })); });   // the verse's own words, each in a span so a page breaks between lines
          q.appendChild(s); q.appendChild(h('span', { class: 'n pg', text: B.num(v.a) })); q.appendChild(document.createTextNode(' ')); spans.push(s);
        });
        body.appendChild(q); body.appendChild(h('p', { class: 'src-line pgk' + (B.netDown ? ' need' : '') }, icon(B.netDown ? 'nonet' : 'sound'), h('span', { class: 'pg', text: t(B.netDown ? 'offline.verse.needNet' : 'prayer.reciter') })));   // KIDS11: the words placed while the recitation cannot be had
        pager.cur = 0; pager.layout(); pages();
        ctl = B.recite(F.surah, ay, {
          est: function (i) { return Math.max(4, vs[i].text.length * 0.11); },
          ayah: function (i) { spans.forEach(function (s, k) { s.classList.toggle('now', k === i); }); pager.follow(spans[i].querySelector('.pg')); },
          end: function () { spans.forEach(function (s) { s.classList.remove('now'); }); pager.show(pager.pages.length - 1); done(my); },   // on a narrow screen the reciter's line stands alone on a last page that no verse leads to: it is shown when the reading ends
          blocked: function () { paused = true; setMain('resume'); }
        });
        if (paused && ctl) ctl.pause();
      }).catch(function () { if (my === token) done(my); });
    }
    function go(i) {
      if (gone) return; clear(); B.lineStop();
      idx = Math.max(0, Math.min(order.length - 1, i)); var id = order[idx], my = token;
      ended = false; paused = false; bMain.disabled = false; el.removeAttribute('data-done');
      P.prayer.at = id === 'fatiha' ? F.afterStep : id; B.save();
      el.setAttribute('data-step', id); paintDots(); bPrev.disabled = idx === 0; bNext.disabled = idx === order.length - 1; setMain('pause');
      if (id === 'fatiha') { showBoard(false); rig.to('qiyam', 500); return fatiha(my); }
      var st = steps.filter(function (s) { return s.id === id; })[0];
      num.hidden = false; num.textContent = B.num(st.n); ttl.textContent = st.title;
      if (st.pose === 'board') showBoard(true); else { showBoard(false); rig.to(POSE[st.pose] || st.pose, 1000); }
      body.textContent = '';   // never the last step's words under this step's name
      buildStep(st, my).then(function () { if (my !== token || gone) return; timer = setTimeout(function () { if (my === token) say(st, my); }, st.pose === 'board' ? 300 : 700); });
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
    bAll.addEventListener('click', function () {
      all = !all; bAll.setAttribute('aria-pressed', String(all));
      if (all && (ended || bMain.getAttribute('data-act') === 'next')) go(ended ? 0 : idx + 1);
      else if (all && paused) { paused = false; setMain('pause'); if (ctl && !ctl.done) ctl.resume(); }
    });
    card.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('button')) return; if (pager.pages.length > 1) { pager.show((pager.cur + 1) % pager.pages.length); pages(); } });
    var onResize = function () { if (!gone) { pager.layout(); pages(); } };
    window.addEventListener('resize', onResize);
    return {
      el: el, rig: rig,
      enter: function () { B.preload(['stage', 'mat']); go(idx); },
      leave: function () { gone = true; clear(); rig.stop(); window.removeEventListener('resize', onResize); },
      hide: function () { if (!paused && !ended) { paused = true; clearTimeout(timer); if (ctl && !ctl.done) ctl.pause(); setMain('resume'); } else B.stopVoice(); },
      // the checks' own way in: jump to a step, read where the walk is
      test: { go: function (id) { go(order.indexOf(id)); }, state: function () { return { idx: idx, id: order[idx], all: all, paused: paused, ended: ended, pose: rig.pose(), moving: rig.moving(), order: order }; } }
    };
  };
})();
