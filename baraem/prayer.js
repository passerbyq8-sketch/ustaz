/* Baraem Ezik (KIDS1) - the prayer, complete: fourteen steps and Al-Fatiha.
   The figure is the vector rig of rig.js. Each step's words come from content.json; each dhikr is shown from
   adhkar.json by its id, letter for letter; Al-Fatiha is shown from the app's Quran file and heard only from the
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
    var num = h('span', { class: 'pr-num' }), title = h('h2', { class: 'pr-title' }), chipBox = h('span'), inner = h('div', { class: 'pr-inner' }), pagerBox = h('div', { class: 'pager pr-pager' }, inner), pager = new B.Pager(pagerBox, inner);
    function cb(act, ic, label, main) { return h('button', { class: 'cb' + (main ? ' main' : ''), type: 'button', 'data-act': act, 'aria-label': label, title: label }, icon(ic)); }
    var bPrev = cb('prev', 'prev', t('player.prev')), bMain = cb('listen', 'play', t('player.listen'), true), bNext = cb('next', 'next', t('player.next')), bReplay = cb('replay', 'replay', t('player.replay'));
    var bAll = h('button', { class: 'btn leaf', type: 'button', 'data-act': 'playall', 'aria-pressed': 'false' }, icon('play'), h('span', { text: t('player.playall') }));
    var top = h('div', { class: 'scene-top' }, B.bar(t('prayer.title')));
    var el = h('section', null, stage, top,
      h('div', { class: 'story-text pr-text' }, h('div', { class: 'pr-head' }, num, title, chipBox), pagerBox),
      h('div', { class: 'story-ctl' }, dots, h('div', { class: 'ctl-row' }, bReplay, bPrev, bMain, bNext), bAll));
    var gone = false, idx = 0, ctl = null, timer = null, token = 0, all = false, state = 'idle', adhkar = null, quran = null, nar = null, cues = [];

    function paintMain() {
      var playing = state === 'playing'; bMain.textContent = ''; bMain.appendChild(icon(playing ? 'pause' : 'play'));
      bMain.setAttribute('data-act', playing ? 'pause' : (state === 'paused' ? 'resume' : 'listen'));
      bMain.setAttribute('aria-label', t(playing ? 'player.pause' : (state === 'paused' ? 'player.resume' : 'player.listen')));
      bAll.setAttribute('aria-pressed', String(all)); bAll.classList.toggle('quiet', !all); bAll.classList.toggle('leaf', all);
    }
    function paintDots() { var si = 0; steps.forEach(function (s, n) { var oi = order.indexOf(s.id); dots.children[n].className = oi < idx ? 'done' : ((oi === idx || (order[idx] === 'fatiha' && s.id === F.afterStep)) ? 'now' : ''); si++; }); }
    function clear() { token++; clearTimeout(timer); if (ctl) { ctl.stop(); ctl = null; } cues = []; }
    function dhikrText(id) { var r = (adhkar.adhkar || []).filter(function (x) { return x.id === id; })[0]; return r ? r.text : ''; }
    function stepNumber(i) { var n = 0, k; for (k = 0; k <= i; k++) if (order[k] !== 'fatiha') n++; return n; }

    function render(i) {
      var id = order[i]; inner.textContent = ''; chipBox.textContent = ''; nar = new B.Narration();
      if (id === 'fatiha') {
        num.textContent = ''; num.appendChild(icon('book')); title.textContent = t('prayer.fatiha.label');
        inner.appendChild(h('p', { class: 'rec-line pg', style: 'justify-content:center;display:flex;margin:0 0 4px' }, icon('sound'), h('span', { text: t('prayer.reciter') })));
        var q = h('p', { class: 'quran', 'data-surah': String(F.surah) }), a;
        for (a = F.ayahFrom; a <= F.ayahTo; a++) {
          q.appendChild(h('span', { class: 'ay pg', 'data-ayah': F.surah + ':' + a, text: quran[F.surah + ':' + a] || '' }));
          q.appendChild(h('span', { class: 'n', text: B.num(a) })); q.appendChild(document.createTextNode(' '));
        }
        inner.appendChild(q);
        return;
      }
      var s = steps.filter(function (x) { return x.id === id; })[0], blocks = {}, colour = 0;
      num.textContent = B.num(stepNumber(i)); title.textContent = s.title;
      s.parts.forEach(function (part) {
        if (typeof part === 'string') { var p = h('p', { class: 'read small track' }); inner.appendChild(p); nar.speak(nar.block(p, part)); }
        else if (part && part.adhkar != null) {
          var b = blocks[part.adhkar];
          if (!b) { var d = h('p', { class: 'read dhikr track c' + (++colour), 'data-dhikr': String(part.adhkar) }); inner.appendChild(d); b = blocks[part.adhkar] = nar.block(d, dhikrText(part.adhkar), { inside: true, oneSentence: true }); }
          nar.speak(b);
        }
      });
      (s.showAdhkar || []).forEach(function (aid) {   // a dhikr the step shows without the voice saying it again
        if (blocks[aid]) return; var d = h('p', { class: 'read dhikr c' + (++colour), 'data-dhikr': String(aid) }); inner.appendChild(d); blocks[aid] = nar.block(d, dhikrText(aid), { inside: true, oneSentence: true });
      });
      nar.seal();
    }
    function poseFor(id) { if (id === 'fatiha') return 'qiyam'; var s = steps.filter(function (x) { return x.id === id; })[0]; return s.pose === 'taslim' ? 'tashahhud' : s.pose; }
    function show(i, play) {
      if (gone) return; clear(); idx = Math.max(0, Math.min(order.length - 1, i));
      var id = order[idx]; render(idx); pager.cur = 0; pager.layout(); paintDots();
      bPrev.disabled = idx === 0; bNext.disabled = idx === order.length - 1;
      rig.to(poseFor(id), B.reduced() ? 500 : 1300);
      el.setAttribute('data-step', id); el.setAttribute('data-pose', poseFor(id));
      if (play) speak(); else { state = 'idle'; nar.all(); paintMain(); }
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
        var ays = inner.querySelectorAll('.ay'), list = [], a; for (a = F.ayahFrom; a <= F.ayahTo; a++) list.push(a);
        ctl = B.recite(F.surah, list, {
          est: function (k) { return Math.max(4, (ays[k] ? ays[k].textContent.length : 30) * 0.11); },
          ayah: function (k) { ays.forEach(function (n, j) { n.classList.toggle('now', j === k); }); pager.follow(ays[k]); },
          end: function () { ays.forEach(function (n) { n.classList.remove('now'); }); after(my); },
          missing: missing, blocked: function () { state = 'paused'; paintMain(); }
        });
        return;
      }
      var s = steps.filter(function (x) { return x.id === id; })[0];
      nar.none(); pager.show(0, true);
      if (s.pose === 'taslim') {   // the two salams: the head turns right with the first, left with the second, then back
        var st = nar.sentenceStarts();
        cues = [{ at: 0, pose: 'taslim-right' }, { at: st.length > 2 ? st[2] : 0.4, pose: 'taslim-left' }, { at: st.length > 4 ? st[4] : 0.8, pose: 'julus' }].map(function (c) { return { at: c.at, pose: c.pose, done: false }; });
      }
      ctl = B.say(id, nar.seconds(), {
        time: function (tt, d) {
          var f = d ? tt / d : 0; nar.set(f); pager.follow(nar.currentEl());
          cues.forEach(function (c) { if (!c.done && f >= c.at && (f > 0 || c.at === 0)) { c.done = true; rig.to(c.pose, 1100); el.setAttribute('data-pose', c.pose); } });
        },
        end: function () { nar.all(); after(my); },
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
    pagerBox.addEventListener('click', function () { if (pager.pages.length > 1) pager.show((pager.cur + 1) % pager.pages.length); });
    var onResize = function () { if (!gone && adhkar) pager.layout(); };
    window.addEventListener('resize', onResize);
    return {
      el: el,
      enter: function () {
        rig = new B.Rig(svg, { h: 400, gy: 368 }); paintMain();
        Promise.all([B.data('adhkar'), B.data('quran')]).then(function (r) { if (gone) return; adhkar = r[0]; quran = r[1]; show(0, false); })
          .catch(function () { if (gone) return; inner.textContent = ''; inner.appendChild(h('button', { class: 'btn quiet', type: 'button', onclick: function () { B.go('prayer', null, { replace: true }); } }, icon('replay'))); });
      },
      leave: function () { gone = true; clear(); if (rig) cancelAnimationFrame(rig.raf); window.removeEventListener('resize', onResize); },
      hide: function () { all = false; if (ctl && state === 'playing') { ctl.pause(); state = 'paused'; } clearTimeout(timer); paintMain(); }
    };
  };
})();
