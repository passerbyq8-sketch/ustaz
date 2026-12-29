/* Baraem Ezik (KIDS4) - the Names of Allah, the deed of the day, and the sources page.
   The Names: 99 tiles in the order of the app's own Names file (each name read from that file when add.json was built,
   nothing else of that file is shown); a tile opens the name's card, where the companion says the name's line.
   The deed of the day: two cards, today's line of each list; the day is the device's own.
   The sources page: built only from the lead's sources file; the stories' row takes the lines the stories' own sheet shows.
   ORDER KIDS18, D1: under the stories, the seerah's: chapter by chapter, each source once, of the stories that are whole (seerah/index.json).
   No Arabic literal in this file. */
(function () {
  'use strict';
  var B = window.BRM, h = B.h, t = B.t, icon = B.icon;
  function A() { return B.ADD || {}; }
  function goneBack() { return { el: h('section'), enter: function () { B.back(); } }; }
  function plate(name) { return h('div', { class: 'plate', style: 'background-image:' + B.url(name) }); }

  // ---------- the Names ----------
  function AS() { return A().asma || null; }
  function heardCount(P) { var n = 0, k; for (k in P.asma.heard || {}) if (P.asma.heard[k]) n++; return n; }
  var lastName = 0;   // the name the child looked at last, so the tiles open where the child was
  B.screens.asma = function () {
    var S = AS(); if (!S) return goneBack();
    var P = B.P(), heard = P.asma.heard || (P.asma.heard = {}), total = S.lines.length, ldone = P.asma.lessons || {};
    var said = h('p', { class: 'read as-said' }), bListen = h('button', { class: 'cb as-listen', type: 'button', 'data-act': 'asma-listen', 'aria-label': t('player.listen'), title: t('player.listen') }, icon('sound'));
    var count = h('span', { class: 'label honey as-count', 'data-done': String(heardCount(P)) }, icon('check'), h('span', { text: B.fill(t('asma.count'), { done: B.num(heardCount(P)), total: B.num(total) }) }));
    var grid = h('div', { class: 'as-grid' }), body = h('div', { class: 'body as-body' }, h('div', { class: 'panel as-intro' }, bListen, said), h('div', { class: 'as-bar' }, count, B.chainBtn('alesson', null, B.alessons)), grid);   // ORDER KIDS18, N1: "play all" beside the count
   
    var el = h('section', null, plate('adhkar'), B.bar(t('asma.title')), body), ctl = null, nar = null, gone = false;
    el.setAttribute('data-total', String(total)); el.setAttribute('data-heard', String(heardCount(P)));
    S.lines.forEach(function (l) {
      // KIDS13, D1: a Name whose lesson the child finished carries one more small mark, beside the heard mark and never instead of it
      grid.appendChild(h('button', { class: 'as-tile' + (heard[l.n] ? ' heard' : '') + (ldone[l.n] ? ' ldone' : ''), type: 'button', 'data-n': String(l.n), 'aria-label': l.name + (heard[l.n] ? ' - ' + t('asma.heard') : '') + (ldone[l.n] ? ' - ' + t('asma.lesson.done') : ''), onclick: function () { B.sfx.pop(); lastName = l.n; B.go('ism', { n: l.n }); } },
        h('b', { text: l.name }), heard[l.n] ? h('i', { class: 'as-tick' }, icon('check')) : null, ldone[l.n] ? h('i', { class: 'as-ldone' }, icon('star')) : null));
    });
    function intro() {
      if (gone) return; if (ctl) ctl.stop();
      nar = new B.Narration(); nar.speak(nar.block(said, S.intro.text)); nar.seal(); nar.none();
      ctl = B.sayNar(S.intro.id, nar, { end: function () { nar.rest(); }, missing: function () { nar.rest(); }, blocked: function (c) { c.stop(); nar.rest(); } });
    }
    said.textContent = S.intro.text;
    bListen.addEventListener('click', intro);
    return { el: el,
      enter: function () {
        var tile = lastName ? grid.querySelector('[data-n="' + lastName + '"]') : null;
        if (tile) body.scrollTop = Math.max(0, tile.offsetTop - body.clientHeight / 2);
        if (!P.first['asma.intro']) { P.first['asma.intro'] = 1; B.save(); B.packReady.then(function () { setTimeout(intro, 500); }); }   // said by itself the first time only
      },
      leave: function () { gone = true; if (ctl) ctl.stop(); },
      hide: function () { if (ctl && !ctl.done) ctl.stop(); if (nar) nar.rest(); } };
  };
  // one name: the name very large, its sentence lit while the companion says it; the next and the previous name
  B.screens.ism = function (p) {
    var S = AS(); if (!S) return goneBack();
    var n = Math.max(1, Math.min(S.lines.length, Number(p && p.n) || 1)), l = S.lines[n - 1], P = B.P(), heard = P.asma.heard || (P.asma.heard = {}), total = S.lines.length;
    lastName = n;
    var said = h('p', { class: 'read is-said' }), mark = h('span', { class: 'label honey is-heard', hidden: !heard[n] }, icon('check'), h('span', { text: t('asma.heard') }));
    var num = h('b', { class: 'pr-n is-num', text: B.num(n) });   // the name's own number in the file's order
    var bPrev = h('button', { class: 'btn quiet s is-prev', type: 'button', 'data-act': 'ism-prev', disabled: n <= 1, onclick: function () { B.go('ism', { n: n - 1 }, { replace: true }); } }, icon('prev'), h('span', { text: t('asma.prev') }));
    var bNext = h('button', { class: 'btn s is-next', type: 'button', 'data-act': 'ism-next', disabled: n >= total, onclick: function () { B.go('ism', { n: n + 1 }, { replace: true }); } }, h('span', { text: t('asma.next') }), icon('next'));
    var bAgain = h('button', { class: 'cb is-again', type: 'button', 'data-act': 'ism-listen', 'aria-label': t('player.listen'), title: t('player.listen') }, icon('sound'));
    // KIDS13: a Name whose lesson is whole has one more button on its card: the story and the game. It is made when the lessons' file has
    // come and names this Name; a Name with no lesson has no button.
    var bLesson = h('button', { class: 'btn leaf s is-lesson', type: 'button', 'data-act': 'ism-lesson', hidden: true, onclick: function () { B.go('alesson', { n: n, from: 'ism' }); } }, icon('book'), h('span', { text: t('asma.lesson.open') }));
    // KIDS13, D1: the lesson-done mark, beside the heard mark (the row may then take two lines)
    var isDone = !!(P.asma.lessons || {})[n], ldone = h('span', { class: 'label is-ldone', hidden: !isDone }, icon('star'), h('span', { text: t('asma.lesson.done') }));
    var card = h('div', { class: 'panel orn is-card' }, num, h('h2', { class: 'is-name', text: l.name }), said, h('div', { class: 'is-row' + (isDone ? ' two' : '') }, bAgain, mark, ldone), bLesson);
    var el = h('section', null, plate('adhkar'), B.bar(t('asma.title')), h('div', { class: 'body is-body' }, card, h('div', { class: 'is-nav' }, bPrev, bNext)));
    el.setAttribute('data-n', String(n)); el.setAttribute('data-heard', heard[n] ? '1' : '0'); el.setAttribute('data-ldone', isDone ? '1' : '0');
    var ctl = null, nar = null, gone = false, tm = null;
    function done() {
      if (gone) return; if (nar) nar.rest();
      if (!heard[n]) { heard[n] = 1; B.save(); mark.hidden = false; el.setAttribute('data-heard', '1'); }
      var c = 0, k; for (k in heard) if (heard[k]) c++;
      if (c >= total) tm = setTimeout(function () { if (!gone) B.earn('asma', 'all', t('home.asma')); }, 600);   // all the names heard: the garden's tree
    }
    function say() {
      if (gone) return; if (ctl) ctl.stop();
      nar = new B.Narration(); nar.speak(nar.block(said, l.text)); nar.seal(); nar.none();
      ctl = B.sayNar(l.id, nar, { end: done, blocked: function (c) { c.stop(); nar.rest(); } });
    }
    said.textContent = l.text;
    bAgain.addEventListener('click', say);
    // KIDS13, O1 with KIDS11's sign: while the network is down and the lessons are not kept, the lesson's button carries the sign a cover
    // carries; a tap then gives the line placed and opens nothing (B.go answers it).
    var unKeep = null;
    function paintLesson() { if (gone || bLesson.hidden) return; var need = B.keepKnown() && B.shut('alesson', { n: n }), sg = bLesson.querySelector('.kneed'); bLesson.classList.toggle('need', need); if (need && !sg) bLesson.appendChild(B.needSign()); if (!need && sg) bLesson.removeChild(sg); }
    return { el: el,
      enter: function () {
        B.packReady.then(function () { tm = setTimeout(say, 450); });
        B.alessons().then(function () { if (gone || !B.alessonOf(n)) return; bLesson.hidden = false; el.setAttribute('data-lesson', '1'); paintLesson(); unKeep = B.onKeep(paintLesson); }).catch(function () {});
      },
      leave: function () { gone = true; clearTimeout(tm); if (ctl) ctl.stop(); if (unKeep) unKeep(); },
      hide: function () { if (ctl && !ctl.done) { ctl.stop(); if (nar) nar.rest(); } } };
  };

  // ---------- the deed of the day ----------
  // today's line: line number ((the day of the year by the device's own date) mod 30) + 1 (B.dayOfYear and the day's two marks live in the core)
  B.screens.yawmi = function () {
    var D = A().daily; if (!D) return goneBack();
    var at = B.dayOfYear() % 30, gone = false, ctl = null, nar = {}, tm = null;
    var lists = { deed: D.deed, birr: D.birr }, boxes = {};
    var body = h('div', { class: 'body yw-body' }), el = h('section', null, plate('garden-bg'), B.bar(t('yawmi.title')), body);
    el.setAttribute('data-day', String(at + 1)); el.setAttribute('data-date', B.today());
    function paint(k) {
      var y = B.yawmiState(), b = boxes[k], on = !!y[k];
      b.done.hidden = on; b.mark.hidden = !on; b.card.classList.toggle('done', on); b.card.setAttribute('data-done', on ? '1' : '0');
      el.setAttribute('data-both', y.deed && y.birr ? '1' : '0');
    }
    function say(k, then) {
      if (gone) return; if (ctl) ctl.stop(); B.lineStop();
      var l = lists[k].lines[at], n = new B.Narration(); nar[k] = n; n.speak(n.block(boxes[k].said, l.text)); n.seal(); n.none();
      ctl = B.sayNar(l.id, n, { end: function () { n.rest(); if (then) then(); }, missing: function () { n.rest(); }, blocked: function (c) { c.stop(); n.rest(); } });
    }
    function verseBox(c) {   // the verse that follows a line (the last line of the parents' list): the app's Quran file, the app's reciter
      var box = h('div', { class: 'yw-verse', 'data-card': 'verse' });
      B.verses([c]).then(function (vs) {
        if (gone) return;
        var q = h('p', { class: 'quran', 'data-ayah': c.surah + ':' + c.ayahFrom }), ays = [];
        vs.forEach(function (v) { var s = h('span', { class: 'ay', text: v.text }); ays.push(s); q.appendChild(s); q.appendChild(document.createTextNode(' ')); });
        box.appendChild(q);
        box.appendChild(h('button', { class: 'btn leaf s', type: 'button', 'data-act': 'verse-listen', onclick: function () {
          if (B.netDown) { B.note(t('offline.verse.needNet')); return; }   // KIDS11: the recitation needs the network
          if (ctl) ctl.stop(); B.lineStop(); var list = [], a; for (a = c.ayahFrom; a <= c.ayahTo; a++) list.push(a);
          ctl = B.recite(c.surah, list, { est: function () { return 12; }, ayah: function (i) { ays.forEach(function (s, k) { s.classList.toggle('now', k === i); }); }, end: function () { ays.forEach(function (s) { s.classList.remove('now'); }); } });
        } }, icon('sound'), t('story.ayah.listen')));
      }).catch(function () {});
      return box;
    }
    ['deed', 'birr'].forEach(function (k) {
      var l = lists[k].lines[at], said = h('p', { class: 'read yw-said', text: l.text });
      var listen = h('button', { class: 'cb yw-listen', type: 'button', 'data-act': 'yawmi-listen', 'aria-label': t('player.listen'), title: t('player.listen'), onclick: function () { say(k); } }, icon('sound'));
      var done = h('button', { class: 'btn leaf s yw-done', type: 'button', 'data-act': 'yawmi-done', onclick: function () {
        if (!B.yawmiMark(k)) return;   // one star, once for this card today; no tree (ORDER KIDS14, Y: the record the home's sign shares)
        if (ctl) ctl.stop(); paint(k); B.sfx.leaves(); B.burst(boxes[k].card, 'stars', 7); B.fb('right');
      } }, icon('check'), h('span', { text: t('yawmi.done') }));
      var mark = h('span', { class: 'label honey yw-mark', hidden: true }, icon('star'), h('span', { text: t('yawmi.done.mark') }));
      var card = h('div', { class: 'panel orn yw-card', 'data-card': k, 'data-line': l.id }, h('h2', { class: 'yw-t', text: t('yawmi.' + k) }), said, h('div', { class: 'yw-row' }, listen, done, mark));
      (lists[k].cards || []).forEach(function (c) { if (c.after === l.id && c.kind === 'quran') card.appendChild(verseBox(c)); });
      boxes[k] = { card: card, said: said, done: done, mark: mark }; body.appendChild(card);
    });
    paint('deed'); paint('birr');
    return { el: el,
      enter: function () {
        // the door's line, then today's deed
        B.packReady.then(function () { if (gone) return; tm = setTimeout(function () { if (!gone) B.line('sec.yawmi', { hold: 500, end: function () { if (!gone) say('deed'); } }); }, 400); });
      },
      leave: function () { gone = true; clearTimeout(tm); if (ctl) ctl.stop(); },
      hide: function () { if (ctl && !ctl.done) ctl.stop(); ['deed', 'birr'].forEach(function (k) { if (nar[k]) nar[k].rest(); }); } };
  };

  // ---------- the sources page ----------
  B.screens.sources = function () {
    var S = A().sources; if (!S) return goneBack();
    var body = h('div', { class: 'body sr-body' }), el = h('section', null, B.bar(t('sources.title')), body), groups = [], last = null;
    body.appendChild(h('p', { class: 'read sr-intro', text: S.intro }));
    (S.rows || []).forEach(function (r) { if (!last || last.group !== r.group) { last = { group: r.group, rows: [] }; groups.push(last); } last.rows.push(r); });
    // ORDER KIDS18, D1
    var sr = ((B.SR && B.SR.sources) || []).map(function (l, k) { return { title: B.SR.chapters[k].title, books: l }; }).filter(function (r) { return r.books.length; });
    if (sr.length) { var at = groups.length; groups.forEach(function (g, i) { if (g.rows.some(function (r) { return r.fromLive; })) at = i + 1; }); groups.splice(at, 0, { group: t('home.seerah'), rows: sr }); }
    // the stories' row: the lines the stories' own sources sheet shows, one for each shown shelf
    function live() {
      var out = [], ST = B.content.stories || {}, SRC = ST.sources || {};
      (ST.shelves || []).forEach(function (sh) { if (sh && !sh.hidden && SRC[sh.key]) out.push({ title: t(sh.titleKey), books: [SRC[sh.key]] }); });
      return out;
    }
    groups.forEach(function (g) {
      var box = h('div', { class: 'panel sr-group', 'data-rows': String(g.rows.length) }, h('h2', { class: 'sr-g', text: g.group }));
      g.rows.forEach(function (r) {
        var items = r.fromLive ? live() : [{ title: r.title, books: r.books || [] }];
        items.forEach(function (it) {
          var row = h('div', { class: 'sr-row' + (r.fromLive ? ' live' : '') });
          if (it.title && it.title !== g.group) row.appendChild(h('b', { text: it.title }));
          (it.books || []).forEach(function (bk) { row.appendChild(h('span', { text: bk })); });
          box.appendChild(row);
        });
      });
      body.appendChild(box);
    });
    el.setAttribute('data-groups', String(groups.length));
    return { el: el };
  };
})();
