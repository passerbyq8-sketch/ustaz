/* Baraem Ezik (KIDS1) - the prayer, complete: fourteen steps and Al-Fatiha.
   The figure is the vector rig of rig.js. Each step's words come from content.json; each dhikr is drawn from
   adhkar.json by its id, as the characters between its enclosing brackets and nothing else (ADDENDUM 1), cut at
   display time from the unchanged string. On a step the dhikr is the largest text, right under the figure; the
   sentence that describes the movement stays whole, quiet, in a caption of three lines at most that follows the voice; Al-Fatiha is shown from the app's Quran file and heard only from the
   app's reciter. Two ways: step by step by taps, and play-all from the first step to the salam.
   No Arabic literal in this file. */
(function () {
  'use strict';
  var B = window.BRM, h = B.h, t = B.t, icon = B.icon, NS = 'http://www.w3.org/2000/svg';

  B.screens.prayer = function () {
    var PR = B.content.prayer, steps = PR.steps, F = PR.fatiha;
    var order = []; steps.forEach(function (s) { order.push(s.id); if (s.id === F.afterStep) order.push('fatiha'); });
    var svg = document.createElementNS(NS, 'svg'), rig = null;
    var stage = h('div', { class: 'scene pr-scene' }, h('div', { class: 'pl pr-room', style: 'position:absolute;inset:0;background:' + B.url('prayer') + ' 50% 62% / cover no-repeat' }));
    stage.appendChild(svg);
    var dots = h('div', { class: 'dots pr-dots' }); steps.forEach(function () { dots.appendChild(h('i')); });
    var num = h('span', { class: 'pr-num' }), title = h('span', { class: 'pr-title' }), chipBox = h('span', { class: 'pr-chips' });
    var main = h('div', { class: 'pr-main-in' }), mainBox = h('div', { class: 'pager pr-main' }, main), mainPager = new B.Pager(mainBox, main);
    var cap = h('div', { class: 'pr-cap-in' }), capBox = h('div', { class: 'pager pr-cap' }, cap), capPager = new B.Pager(capBox, cap);
    function cb(act, ic, label, main) { return h('button', { class: 'cb' + (main ? ' main' : ''), type: 'button', 'data-act': act, 'aria-label': label, title: label }, icon(ic)); }
    var bPrev = cb('prev', 'prev', t('player.prev')), bMain = cb('listen', 'play', t('player.listen'), true), bNext = cb('next', 'next', t('player.next')), bReplay = cb('replay', 'replay', t('player.replay'));
    var bAll = h('button', { class: 'btn leaf', type: 'button', 'data-act': 'playall', 'aria-pressed': 'false' }, icon('play'), h('span', { text: t('player.playall') }));
    // the bar carries the step's number and its title, so that nothing stands between the figure and the dhikr
    var bar = B.bar(t('prayer.title')), pill = bar.querySelector('.pill');
    if (pill) { pill.textContent = ''; pill.classList.add('pr-head'); pill.setAttribute('aria-label', t('prayer.title')); pill.appendChild(num); pill.appendChild(title); }
    var top = h('div', { class: 'scene-top' }, bar);
    var el = h('section', null, stage, top,
      h('div', { class: 'story-text pr-text' }, chipBox, mainBox, capBox),
      h('div', { class: 'story-ctl' }, dots, h('div', { class: 'ctl-row' }, bReplay, bPrev, bMain, bNext), bAll));
    B.pagers = { main: mainPager, cap: capPager };   // read by the session's checks
    var gone = false, idx = 0, ctl = null, timer = null, token = 0, all = false, state = 'idle', adhkar = null, quran = null, nar = null, cues = [], tracked = [];

    function paintMain() {
      var playing = state === 'playing'; bMain.textContent = ''; bMain.appendChild(icon(playing ? 'pause' : 'play'));
      bMain.setAttribute('data-act', playing ? 'pause' : (state === 'paused' ? 'resume' : 'listen'));
      bMain.setAttribute('aria-label', t(playing ? 'player.pause' : (state === 'paused' ? 'player.resume' : 'player.listen')));
      bAll.setAttribute('aria-pressed', String(all)); bAll.classList.toggle('quiet', !all); bAll.classList.toggle('leaf', all);
    }
    function paintDots() { var si = 0; steps.forEach(function (s, n) { var oi = order.indexOf(s.id); dots.children[n].className = oi < idx ? 'done' : ((oi === idx || (order[idx] === 'fatiha' && s.id === F.afterStep)) ? 'now' : ''); si++; }); }
    function clear() { token++; clearTimeout(timer); if (ctl) { ctl.stop(); ctl = null; } cues = []; }
    function stepNumber(i) { var n = 0, k; for (k = 0; k <= i; k++) if (order[k] !== 'fatiha') n++; return n; }

    function track(on) { tracked.forEach(function (n) { n.classList.toggle('track', on); }); }
    function layout() { mainPager.cur = 0; capPager.cur = 0; mainPager.layout(); capPager.layout(); }
    function follow() { var e = nar && nar.currentEl(); if (e) { mainPager.follow(e); capPager.follow(e); } }
    function render(i) {
      var id = order[i]; main.textContent = ''; cap.textContent = ''; chipBox.textContent = ''; nar = new B.Narration(); tracked = [];
      el.classList.toggle('pr-quran', id === 'fatiha');
      if (id === 'fatiha') {
        num.textContent = B.num(stepNumber(i)); title.textContent = t('prayer.fatiha.label');
        var q = h('p', { class: 'quran', 'data-surah': String(F.surah) }), a;
        for (a = F.ayahFrom; a <= F.ayahTo; a++) {
          q.appendChild(h('span', { class: 'ay pg', 'data-ayah': F.surah + ':' + a, text: quran[F.surah + ':' + a] || '' }));
          q.appendChild(h('span', { class: 'n', text: B.num(a) })); q.appendChild(document.createTextNode(' '));
        }
        main.appendChild(q);
        cap.appendChild(h('p', { class: 'rec-line pg pgk' }, icon('sound'), h('span', { text: t('prayer.reciter') })));
        el.classList.remove('pr-nodhikr');
        return;
      }
      var s = steps.filter(function (x) { return x.id === id; })[0], blocks = {}, colour = 0;
      num.textContent = B.num(stepNumber(i)); title.textContent = s.title;
      // a dhikr: its inner string, large, each run up to a comma on its own line; dots when it is said more than once
      function dhikrBlock(aid) {
        if (blocks[aid] !== undefined) return blocks[aid];
        var d = B.dhikrOf(adhkar, aid); if (!d) { blocks[aid] = null; return null; }
        var pEl = h('p', { class: 'read dhikr c' + (++colour) + (d.text.length <= 40 ? ' big' : ''), 'data-dhikr': String(aid) }), wrap = h('div', { class: 'dh pgk' }, pEl), dotsEl = null;
        if (d.repeat > 1) { dotsEl = B.repDots(d.repeat); wrap.appendChild(dotsEl); }
        main.appendChild(wrap); tracked.push(pEl);
        blocks[aid] = nar.block(pEl, d.text, { oneSentence: true, clauses: true, dots: dotsEl });
        return blocks[aid];
      }
      (s.showAdhkar || []).forEach(dhikrBlock);   // drawn in the step's own order, said or not
      (s.parts || []).forEach(function (part) {
        if (typeof part === 'string') { var c = h('p', { class: 'read small pgk' }); cap.appendChild(c); tracked.push(c); nar.speak(nar.block(c, part)); }
        else if (part && part.adhkar != null) { var b = dhikrBlock(part.adhkar); if (b) nar.speak(b); }
      });
      el.classList.toggle('pr-nodhikr', !main.firstChild);
      nar.seal();
    }
    function poseFor(id) { if (id === 'fatiha') return 'qiyam'; var s = steps.filter(function (x) { return x.id === id; })[0]; return s.pose === 'taslim' ? 'tashahhud' : s.pose; }
    function show(i, play) {
      if (gone) return; clear(); idx = Math.max(0, Math.min(order.length - 1, i));
      var id = order[idx]; render(idx); layout(); paintDots();
      bPrev.disabled = idx === 0; bNext.disabled = idx === order.length - 1;
      rig.to(poseFor(id), B.reduced() ? 500 : 1300);
      el.setAttribute('data-step', id); el.setAttribute('data-pose', poseFor(id));
      if (play) speak(); else { state = 'idle'; track(false); nar.rest(); paintMain(); }
    }
    function after(my) {
      if (my !== token) return; state = 'idle'; paintMain();
      if (!all) return;
      if (idx >= order.length - 1) { all = false; paintMain(); chipBox.textContent = ''; chipBox.appendChild(h('span', { class: 'chip', 'data-chip': 'done' }, icon('star'), t('prayer.done'))); return; }
      timer = setTimeout(function () { if (my === token) show(idx + 1, true); }, 900);
    }
    function speak() {
      clear(); var my = token, id = order[idx]; state = 'playing'; paintMain(); chipBox.textContent = '';
      var missing = function () { if (!chipBox.querySelector('[data-chip="audio-missing"]')) chipBox.appendChild(B.missingChip()); };
      if (id === 'fatiha') {
        var ays = main.querySelectorAll('.ay'), list = [], a; for (a = F.ayahFrom; a <= F.ayahTo; a++) list.push(a);
        ctl = B.recite(F.surah, list, {
          est: function (k) { return Math.max(4, (ays[k] ? ays[k].textContent.length : 30) * 0.11); },
          ayah: function (k) { ays.forEach(function (n, j) { n.classList.toggle('now', j === k); }); mainPager.follow(ays[k]); },
          end: function () { ays.forEach(function (n) { n.classList.remove('now'); }); after(my); },
          missing: missing, blocked: function () { state = 'paused'; paintMain(); }
        });
        return;
      }
      var s = steps.filter(function (x) { return x.id === id; })[0];
      track(true); nar.none(); mainPager.show(0, true); capPager.show(0, true);
      if (s.pose === 'taslim') {   // the two salams: the head turns right with the first, left with the second, then back
        var st = nar.sentenceStarts();
        cues = [{ at: 0, pose: 'taslim-right' }, { at: st.length > 2 ? st[2] : 0.4, pose: 'taslim-left' }, { at: st.length > 4 ? st[4] : 0.8, pose: 'julus' }].map(function (c) { return { at: c.at, pose: c.pose, done: false }; });
      }
      ctl = B.sayNar(id, nar, {
        frac: function (f) {
          follow();
          cues.forEach(function (c) { if (!c.done && f >= c.at && (f > 0 || c.at === 0)) { c.done = true; rig.to(c.pose, 1100); el.setAttribute('data-pose', c.pose); } });
        },
        end: function () { nar.all(); track(false); after(my); },
        missing: missing, blocked: function () { state = 'paused'; paintMain(); }
      });
    }
    bMain.addEventListener('click', function () {
      if (state === 'playing') { if (ctl) ctl.pause(); clearTimeout(timer); state = 'paused'; paintMain(); }
      else if (state === 'paused' && ctl && !ctl.done) { ctl.resume(); state = 'playing'; paintMain(); }
      else speak();
    });
    bNext.addEventListener('click', function () { show(idx + 1, true); });
    bPrev.addEventListener('click', function () { show(idx - 1, true); });
    bReplay.addEventListener('click', function () { show(idx, true); });
    bAll.addEventListener('click', function () {
      if (all) { all = false; if (ctl && state === 'playing') ctl.pause(); clearTimeout(timer); state = (ctl && !ctl.done) ? 'paused' : 'idle'; paintMain(); return; }
      all = true; show(0, true);   // from the first step to the salam, with no more taps
    });
    mainBox.addEventListener('click', function () { if (mainPager.pages.length > 1) mainPager.show((mainPager.cur + 1) % mainPager.pages.length); });
    capBox.addEventListener('click', function () { if (capPager.pages.length > 1) capPager.show((capPager.cur + 1) % capPager.pages.length); });
    var onResize = function () { if (!gone && adhkar) { mainPager.layout(); capPager.layout(); } };
    window.addEventListener('resize', onResize);
    return {
      el: el,
      enter: function () {
        rig = new B.Rig(svg, { h: 400, gy: 368 }); paintMain();
        Promise.all([B.data('adhkar'), B.data('quran')]).then(function (r) { if (gone) return; adhkar = r[0]; quran = r[1]; show(0, false); })
          .catch(function () { if (gone) return; main.textContent = ''; main.appendChild(h('button', { class: 'btn quiet', type: 'button', onclick: function () { B.go('prayer', null, { replace: true }); } }, icon('replay'))); });
      },
      leave: function () { gone = true; clear(); if (rig) cancelAnimationFrame(rig.raf); window.removeEventListener('resize', onResize); },
      hide: function () { all = false; if (ctl && state === 'playing') { ctl.pause(); state = 'paused'; } clearTimeout(timer); paintMain(); }
    };
  };
})();
