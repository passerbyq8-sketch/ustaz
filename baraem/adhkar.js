/* Baraem Ezik (KIDS2) - adhkar: the home with its three doors (morning, evening, daily), the daily groups as rows of
   small picture cards, one chapter on its screen, and the two doors read one item per screen.
   Every dhikr is the exact slice the content file gives, checked letter for letter against its source file before it is
   drawn (a slice that does not match is not drawn). A count is a tap counter, never words inside the dhikr. The verses
   of a Quran item come from the app's own Quran file and are heard only from the app's reciter; the child's voice says
   only the hint line. The chapter the content file holds back is never listed. No Arabic literal in this file. */
(function () {
  'use strict';
  var B = window.BRM, h = B.h, t = B.t, icon = B.icon;

  function AD() { return B.content.adhkar || {}; }
  function isHeld(c) { return (AD().held || []).some(function (x) { return x.chapter === c.chapter; }); }
  function groups() {
    return (AD().groups || []).map(function (g) { return { key: g.key, title: g.title, chapters: (g.chapters || []).filter(function (c) { return !isHeld(c); }) }; }).filter(function (g) { return g.chapters.length; });
  }
  function chapterOf(n) { var out = null; groups().forEach(function (g) { g.chapters.forEach(function (c) { if (c.chapter === n) out = { ch: c, g: g }; }); }); return out; }
  function doorOf(key) { return (AD().doors || []).filter(function (d) { return d.key === key; })[0] || null; }
  function noColon(s) { return String(s == null ? '' : s).replace(/\s*:\s*$/, ''); }
  function cb(act, ic, label, main) { return h('button', { class: 'cb' + (main ? ' main' : ''), type: 'button', 'data-act': act, 'aria-label': label, title: label }, icon(ic)); }
  function plate() { return h('div', { class: 'plate', style: 'background-image:' + B.url('adhkar') }); }
  function srcLine() { return h('p', { class: 'src-line ad-src' }, icon('book'), h('span', { text: t('adhkar.source') })); }
  // the voice's one reading of a counted dhikr counts one; the other times are the child's own taps
  function voiceOne(cnt) { var was = 0; return { fill: function (f) { if (f >= 1 && was < 1) cnt.set(cnt.on() + 1); was = f; } }; }
  // each phrase between commas takes a reading ink in turn, through the whole screen (a word is never split)
  function ink(root) { var n = 0, list = root.querySelectorAll('.read.dhikr .s'), i; for (i = 0; i < list.length; i++) list[i].classList.add('c' + (1 + (n++ % 6))); }
  function mainMode(b, m) {   // pause | resume | listen | next
    b.textContent = ''; b.appendChild(icon(m === 'pause' ? 'pause' : m === 'resume' ? 'play' : m === 'next' ? 'next' : 'sound'));
    b.setAttribute('data-act', m); b.setAttribute('aria-label', t(m === 'pause' ? 'player.pause' : m === 'resume' ? 'player.resume' : m === 'next' ? 'adhkar.next' : 'player.listen')); b.title = b.getAttribute('aria-label');
    b.classList.toggle('pulse', m === 'next');
  }
  function gone404() { return { el: h('section'), enter: function () { B.back(); } }; }

  // ---------- the home: three doors ----------
  B.screens.adhkar = function () {
    var P = B.P(), today = B.today(), body = h('div', { class: 'body' });
    var DOOR = { morning: { pic: 'door-morning', label: 'adhkar.morning', key: 'adhkar_sabah', ic: 'sunrise' }, evening: { pic: 'door-evening', label: 'adhkar.evening', key: 'adhkar_masaa', ic: 'moon' }, daily: { pic: 'door-daily', label: 'adhkar.daily', ic: 'sun' } };
    (AD().home || []).forEach(function (k) {
      var d = DOOR[k]; if (!d || (d.key && !doorOf(d.key))) return;
      var done = d.key && P.door[d.key] && P.door[d.key].done === today;
      body.appendChild(h('button', { class: 'door-card', type: 'button', 'data-door': k, onclick: function () { B.sfx.wood(); if (d.key) B.go('door', { key: d.key }); else B.go('daily'); } },
        B.img(d.pic, 'door-pic'), h('span', { class: 'door-tag' }, icon(d.ic), h('b', { text: t(d.label) })), done ? h('span', { class: 'seen' }, icon('check')) : null));
    });
    var el = h('section', null, plate(), B.bar(t('adhkar.title')), body);
    return { el: el, enter: function () { B.firstLine('sec.adhkar', 'sec.adhkar'); } };
  };

  // ---------- the daily adhkar: seven groups, each a row of small picture cards ----------
  var dailyTop = 0;
  B.screens.daily = function () {
    var P = B.P(), body = h('div', { class: 'body' }), n = 0;
    groups().forEach(function (g) {
      var row = h('div', { class: 'grp-row' });
      g.chapters.forEach(function (c) {
        n++;
        row.appendChild(h('button', { class: 'ccard', type: 'button', 'data-ch': String(c.chapter), onclick: function () { dailyTop = body.scrollTop; B.sfx.paper(); B.go('chapter', { ch: c.chapter }); } },
          h('span', { class: 'pic' }, B.img('c' + c.chapter)), P.chap[c.chapter] ? h('span', { class: 'seen' }, icon('check')) : null, h('b', { text: c.title })));
      });
      body.appendChild(h('div', { class: 'grp', 'data-group': g.key }, h('h2', { class: 'label grp-t', text: g.title }), row));
    });
    var el = h('section', null, plate(), B.bar(t('adhkar.daily')), body);
    el.setAttribute('data-chapters', String(n));
    return { el: el, enter: function () { if (dailyTop) body.scrollTop = dailyTop; } };
  };

  // ---------- one chapter: its title, the lead line, the dhikr in large coloured type, the listen control ----------
  B.screens.chapter = function (p) {
    var f = chapterOf(Number(p && p.ch)); if (!f) return gone404();
    var ch = f.ch, P = B.P(), has = B.hasClip(ch.clip);
    var lead = h('p', { class: 'read small ad-lead' }), body = h('div', { class: 'pg-in' }), pagerBox = h('div', { class: 'pager' }, body), pager = new B.Pager(pagerBox, body), more = h('div', { class: 'pg-more' });
    var bMain = cb('pause', 'pause', t('player.pause'), true), bReplay = cb('replay', 'replay', t('player.replay'));
    var head = h('div', { class: 'ad-head' }, h('span', { class: 'ad-pic' }, B.img('c' + ch.chapter)), h('div', { class: 'ad-tt' }, h('h2', { class: 'ad-t', text: ch.title }), lead), ch.kind === 'hadith' ? h('span', { class: 'label honey ad-kind', text: t('adhkar.hadith') }) : null);
    var card = h('div', { class: 'panel orn ad-card' + (has ? '' : ' silent') }, head, pagerBox, more, srcLine());
    var ctlBox = h('div', { class: 'story-ctl', hidden: !has }, h('div', { class: 'ctl-row' }, bReplay, bMain));
    var el = h('section', null, plate(), B.bar(f.g.title), card, ctlBox);
    el.setAttribute('data-ch', String(ch.chapter)); el.setAttribute('data-clip', has ? '1' : '0');
    var gone = false, token = 0, ctl = null, nar = null, paused = false, timer = null;
    function pages() { more.textContent = ''; if (pager.pages.length > 1) pager.pages.forEach(function (pg, k) { more.appendChild(h('i', { class: k === pager.cur ? 'on' : '' })); }); }
    pager.onpage = function () { pages(); };
    function clear() { token++; clearTimeout(timer); if (ctl) { ctl.stop(); ctl = null; } }
    function build() {
      return Promise.all((ch.show || []).map(function (sl) { return B.slice({ text: sl.text, start: sl.start, item: ch.item }); })).then(function (texts) {
        var blocks = [], drawn = 0, k = 0, first = true;
        nar = new B.Narration(); body.textContent = '';
        if (ch.join != null) {
          // several slices that read as one: joined by the content file's own joiner, each still its own exact slice
          var pj = h('p', { class: 'read dhikr' });
          ch.show.forEach(function (sl, i) {
            if (texts[i] == null) return;
            if (pj.firstChild) pj.appendChild(document.createTextNode(ch.join));
            var sp = h('span', { class: 'sl', 'data-slice': ch.chapter + ':' + i }); pj.appendChild(sp); blocks[i] = nar.block(sp, texts[i], { phrases: true }); drawn++;
          });
          if (drawn) body.appendChild(h('div', { class: 'pgk ad-dh' }, pj));
        } else ch.show.forEach(function (sl, i) {
          if (texts[i] == null) return;
          var box = h('div', { class: 'pgk ad-dh' }), d = h('p', { class: 'read dhikr', 'data-slice': ch.chapter + ':' + i }), cnt = sl.count > 1 ? B.counter(sl.count, {}) : null;
          if (sl.label) box.appendChild(h('span', { class: 'label ad-lbl pg', text: noColon(sl.label) }));
          box.appendChild(d);
          if (cnt) { box.appendChild(cnt.el); box.appendChild(h('span', { class: 'read small ad-hint pg', text: t('adhkar.count.hint') })); }
          body.appendChild(box); blocks[i] = nar.block(d, texts[i], { phrases: true, dots: cnt ? voiceOne(cnt) : null }); k++; drawn++;
        });
        if (ch.after && drawn) body.appendChild(h('p', { class: 'read small ad-after pgk' }, h('span', { class: 'pg', text: ch.after })));
        // the voice's order: the lead line (shown small above the dhikr, without its last colon), then the slices; words
        // the voice says between two slices are heard and not drawn
        (ch.speak || []).forEach(function (sp) {
          if (typeof sp === 'string') {
            if (first) {
              first = false; var m = /^([\s\S]*?[.!?\u061F:\u2026])(\s+[\s\S]+)?$/.exec(sp), a = m ? m[1] : sp, rest = m && m[2] ? m[2].replace(/^\s+/, '') : '';
              nar.speak(nar.block(lead, noColon(a), { oneSentence: true })); if (rest) nar.silent(rest);
            } else nar.silent(sp);
            return;
          }
          first = false;
          if (blocks[sp.show]) nar.speak(blocks[sp.show]); else if (ch.show[sp.show]) nar.silent(ch.show[sp.show].text);
        });
        nar.seal(); nar.none(); ink(body); pager.cur = 0; pager.layout(); pages();
        el.setAttribute('data-drawn', String(drawn));
        return drawn;
      });
    }
    function heard() {
      var first = !P.chap[ch.chapter]; P.chap[ch.chapter] = (P.chap[ch.chapter] || 0) + 1; B.save(); B.count('adhkar', 1);
      el.setAttribute('data-heard', '1');
      if (first) B.earn('dhikr', 'c' + ch.chapter, ch.title);
    }
    function play() {
      if (gone || !nar) return; clear(); var my = token; paused = false;
      if (!has) { nar.rest(); return; }
      mainMode(bMain, 'pause'); nar.none(); pager.show(0, true); pages();
      ctl = B.sayNar(ch.clip, nar, {
        frac: function () { pager.follow(nar.currentEl()); },
        end: function (c) { if (my !== token) return; nar.rest(); mainMode(bMain, 'listen'); if (!(c && c.sim)) heard(); },
        blocked: function () { paused = true; mainMode(bMain, 'resume'); }
      });
    }
    bMain.addEventListener('click', function () {
      var m = bMain.getAttribute('data-act');
      if (m === 'pause') { paused = true; if (ctl && !ctl.done) ctl.pause(); mainMode(bMain, 'resume'); }
      else if (m === 'resume' && ctl && !ctl.done) { paused = false; ctl.resume(); mainMode(bMain, 'pause'); }
      else play();
    });
    bReplay.addEventListener('click', play);
    card.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('button')) return; if (pager.pages.length > 1) { pager.show((pager.cur + 1) % pager.pages.length); pages(); } });
    var onResize = function () { if (!gone && nar) { pager.layout(); pages(); } };
    window.addEventListener('resize', onResize);
    return {
      el: el,
      enter: function () { build().then(function (drawn) { if (gone) return; if (!drawn) { B.back(); return; } timer = setTimeout(play, 650); }); },
      leave: function () { gone = true; clear(); window.removeEventListener('resize', onResize); },
      hide: function () { if (ctl && !ctl.done && !paused) { paused = true; ctl.pause(); mainMode(bMain, 'resume'); } }
    };
  };

  // the reciter over several ranges, one after another
  function reciteAll(ranges, vs, cb) {
    var k = -1, base = 0, ctl = { done: false, paused: false, inner: null };
    function next() {
      if (ctl.done) return; if (k >= 0) base += ranges[k].ayahTo - ranges[k].ayahFrom + 1; k++;
      if (k >= ranges.length) { ctl.done = true; cb.end(); return; }
      var r = ranges[k], list = [], a, b0 = base; for (a = r.ayahFrom; a <= r.ayahTo; a++) list.push(a);
      ctl.inner = B.recite(r.surah, list, { est: function (i) { return Math.max(4, vs[b0 + i].text.length * 0.11); }, ayah: function (i) { cb.ayah(b0 + i); }, end: next, blocked: function () { ctl.paused = true; cb.blocked(); } });
      if (ctl.paused && ctl.inner) ctl.inner.pause();
    }
    ctl.pause = function () { ctl.paused = true; if (ctl.inner) ctl.inner.pause(); };
    ctl.resume = function () { ctl.paused = false; if (ctl.inner) ctl.inner.resume(); };
    ctl.stop = function () { if (ctl.done) return; ctl.done = true; if (ctl.inner) ctl.inner.stop(); };
    next(); return ctl;
  }

  // ---------- a door (morning, evening): one item on a screen, next and previous, the place in the door ----------
  B.screens.door = function (p) {
    var D = doorOf(p && p.key); if (!D) return gone404();
    var key = D.key, items = D.items || [], P = B.P(), st = P.door[key] || (P.door[key] = {}), today = B.today(), kind = key === 'adhkar_sabah' ? 'morning' : 'evening', L = AD().doorLines || {};
    var idx = (st.day === today && st.at > 0 && st.at < items.length) ? st.at : 0;
    var place = h('span', { class: 'label ad-place' }), qline = h('p', { class: 'src-line ad-q-line', hidden: true }, icon('sound'), h('span', { text: t('adhkar.quran') }));
    var body = h('div', { class: 'pg-in' }), pagerBox = h('div', { class: 'pager' }, body), pager = new B.Pager(pagerBox, body), more = h('div', { class: 'pg-more' });
    var bPrev = cb('prev', 'prev', t('adhkar.prev')), bMain = cb('pause', 'pause', t('player.pause'), true), bNext = cb('next', 'next', t('adhkar.next'));
    var bar = h('i'), prog = h('div', { class: 'ad-prog' }, bar);
    var head = h('div', { class: 'ad-head door' }, h('span', { class: 'ad-pic' }, B.img(kind === 'morning' ? 'door-morning' : 'door-evening')), h('div', { class: 'ad-tt' }, place, qline));
    var card = h('div', { class: 'panel orn ad-card' }, head, prog, pagerBox, more, srcLine());
    var el = h('section', null, plate(), B.bar(D.title), card, h('div', { class: 'story-ctl' }, h('div', { class: 'ctl-row' }, bPrev, bMain, bNext)));
    el.setAttribute('data-door', key); el.setAttribute('data-items', String(items.length));
    var gone = false, token = 0, ctl = null, nar = null, paused = false, waiting = false, counter = null, ays = [], verses = [], ended = false;
    function pages() { more.textContent = ''; if (pager.pages.length > 1) pager.pages.forEach(function (pg, k) { more.appendChild(h('i', { class: k === pager.cur ? 'on' : '' })); }); }
    pager.onpage = function () { pages(); };
    function clear() { token++; if (ctl) { ctl.stop(); ctl = null; } waiting = false; }
    function counterBox(n) {
      counter = B.counter(n, { full: function () { if (ended) mainMode(bMain, 'next'); } });
      return h('div', { class: 'pgk ad-dh ad-cnt' }, counter.el, h('span', { class: 'read small ad-hint pg', text: t('adhkar.count.hint') }));
    }
    function buildDhikr(it, my) {
      return B.slice({ text: it.text, start: it.start, item: it.item }, it.source).then(function (text) {
        if (my !== token || gone) return false;   // the child has moved on: this draw writes nothing
        if (text == null) return false;
        var d = h('p', { class: 'read dhikr', 'data-slice': key + ':' + it.item });
        body.textContent = ''; body.appendChild(h('div', { class: 'pgk ad-dh' }, d));
        if (it.count > 1) body.appendChild(counterBox(it.count));
        nar = new B.Narration(); nar.speak(nar.block(d, text, { phrases: true, dots: counter ? voiceOne(counter) : null })); nar.seal(); nar.none(); ink(body);
        return true;
      });
    }
    function buildQuran(it, my) {
      var many = it.verses.length > 1;
      return Promise.all([B.verses(it.verses), many ? Promise.all(it.verses.map(function (r) { return B.surahName(r.surah).catch(function () { return ''; }); })) : Promise.resolve([])]).then(function (res) {
        if (my !== token || gone) return false;
        var vs = res[0], names = res[1], q = null, lastS = null;
        body.textContent = ''; ays = []; verses = vs;
        vs.forEach(function (v) {
          if (v.s !== lastS) {
            lastS = v.s; var ri = it.verses.map(function (r) { return r.surah; }).indexOf(v.s), grp = h('div', { class: 'pgk ad-qs' });
            if (names[ri]) grp.appendChild(h('span', { class: 'label ad-sura pg', text: names[ri] }));
            q = h('p', { class: 'quran', 'data-surah': String(v.s) }); grp.appendChild(q); body.appendChild(grp);
          }
          var s = h('span', { class: 'ay', 'data-ayah': v.s + ':' + v.a });
          v.text.split(' ').forEach(function (w, i) { if (i) s.appendChild(document.createTextNode(' ')); s.appendChild(h('span', { class: 'pg', text: w })); });   // the verse's own words, each in a span so a page breaks between lines
          q.appendChild(s); q.appendChild(h('span', { class: 'n pg', text: B.num(v.a) })); q.appendChild(document.createTextNode(' ')); ays.push(s);
        });
        if (it.count > 1) body.appendChild(counterBox(it.count));
        nar = null; return vs.length > 0;
      }).catch(function () { return false; });
    }
    function atEnd(my) {   // the item has been heard once
      if (my !== token) return; ended = true; el.setAttribute('data-heard', '1');
      var it = items[idx]; mainMode(bMain, (it.count > 1 && counter && counter.on() < counter.n) ? 'listen' : 'next');
    }
    function play(my) {
      if (my !== token || gone) return; waiting = false; paused = false; ended = false; el.removeAttribute('data-heard');
      var it = items[idx];
      if (it.kind === 'quran') {
        bMain.hidden = false; mainMode(bMain, 'pause'); pager.show(0, true); pages();
        ctl = reciteAll(it.verses, verses, {
          ayah: function (i) { ays.forEach(function (s, k) { s.classList.toggle('now', k === i); }); if (ays[i]) pager.follow(ays[i].querySelector('.pg')); },
          end: function () { ays.forEach(function (s) { s.classList.remove('now'); }); if (my !== token) return; if (counter) counter.set(counter.on() + 1); atEnd(my); },
          blocked: function () { paused = true; mainMode(bMain, 'resume'); }
        });
        return;
      }
      if (!B.hasClip(it.clip)) { card.classList.add('silent'); nar.rest(); ended = true; mainMode(bMain, 'next'); bMain.classList.remove('pulse'); return; }   // no clip: no listen control, the words stay, the door goes on
      mainMode(bMain, 'pause'); nar.none(); pager.show(0, true); pages();
      ctl = B.sayNar(it.clip, nar, {
        frac: function () { pager.follow(nar.currentEl()); },
        end: function () { if (my !== token) return; nar.rest(); atEnd(my); },
        blocked: function () { paused = true; mainMode(bMain, 'resume'); }
      });
    }
    function show(i, dir) {
      if (gone) return; clear(); B.lineStop();
      idx = Math.max(0, Math.min(items.length - 1, i)); var it = items[idx], my = token;
      st.at = idx; st.day = today; B.save();
      el.setAttribute('data-idx', String(idx)); el.setAttribute('data-item', String(it.item)); el.setAttribute('data-kind', it.kind); el.setAttribute('data-count', String(it.count || 1)); el.removeAttribute('data-heard');
      place.textContent = B.fill(t('adhkar.count.of'), { done: B.num(idx + 1), total: B.num(items.length) });
      bar.style.width = ((idx + 1) / items.length * 100).toFixed(1) + '%'; bPrev.disabled = idx === 0; qline.hidden = it.kind !== 'quran';
      if (it.kind === 'quran') { qline.classList.toggle('need', B.netDown); qline.replaceChild(icon(B.netDown ? 'nonet' : 'sound'), qline.firstChild); qline.lastChild.textContent = t(B.netDown ? 'offline.verse.needNet' : 'adhkar.quran'); }   // KIDS11
      card.classList.remove('silent'); counter = null; ended = false; mainMode(bMain, 'resume');
      body.textContent = ''; ays = []; more.textContent = ''; el.removeAttribute('data-drawn');   // never the last item's words under this item's number
      (it.kind === 'quran' ? buildQuran(it, my) : buildDhikr(it, my)).then(function (ok) {
        if (my !== token || gone) return;
        if (!ok) {   // not drawn: step over it, in the direction of travel
          if (dir < 0 && idx > 0) return show(idx - 1, -1);
          if (idx < items.length - 1) return show(idx + 1, 1);
          return finish();
        }
        el.setAttribute('data-drawn', '1'); pager.cur = 0; pager.layout(); pages();
        // the lines said only the first time: the door's own, the Quran hint, the counter's hint; then the item itself
        var q = [[key, L[key]]]; if (it.kind === 'quran') { if (!B.netDown) q.push(['a.quran', L.quran]); } else if (it.count > 1) q.push(['a.count', L.count]);   // KIDS11: no invitation to listen while the recitation cannot be had
        waiting = true;
        (function run() { if (my !== token || gone || !waiting) return; var x = q.shift(); if (!x) return setTimeout(function () { play(my); }, 350); if (!x[1] || !B.firstLine(x[0], x[1], { end: run })) run(); })();
      });
    }
    function finish() {
      clear(); B.lineStop(); st.at = 0; st.done = today; st.n = (st.n || 0) + 1; B.save(); B.count('adhkar', 1);
      el.setAttribute('data-done', '1');
      var title = B.fill(t('adhkar.door.done'), { door: D.title }), back = function () { B.back(); };
      if (!B.earn(kind, 'door', D.title, { title: title, then: back })) B.sheet({ name: 'door-done', icon: 'check', title: title, actions: [{ label: t('common.back'), cls: 'leaf', act: 'sheet-back', run: back }] });
    }
    function next() { if (idx >= items.length - 1) finish(); else show(idx + 1, 1); }
    bMain.addEventListener('click', function () {
      var m = bMain.getAttribute('data-act'), my;
      if (m === 'next') return next();
      if (waiting) { B.lineStop(); my = token; return play(my); }
      if (m === 'pause') { paused = true; if (ctl && !ctl.done) ctl.pause(); mainMode(bMain, 'resume'); }
      else if (m === 'resume' && ctl && !ctl.done) { paused = false; ctl.resume(); mainMode(bMain, 'pause'); }
      else { clear(); my = token; play(my); }
    });
    bNext.addEventListener('click', next);
    bPrev.addEventListener('click', function () { show(idx - 1, -1); });
    card.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('button')) return; if (pager.pages.length > 1) { pager.show((pager.cur + 1) % pager.pages.length); pages(); } });
    var onResize = function () { if (!gone) { pager.layout(); pages(); } };
    window.addEventListener('resize', onResize);
    return {
      el: el,
      enter: function () { ['split', 'quran', 'tables'].forEach(function (k) { B.data(k).catch(function () {}); }); show(idx, 1); },   // the door's files are asked for as it opens
      leave: function () { gone = true; clear(); window.removeEventListener('resize', onResize); },
      hide: function () { if (ctl && !ctl.done && !paused) { paused = true; ctl.pause(); mainMode(bMain, 'resume'); } },
      // the checks' own way in
      test: { go: function (i) { show(i, 1); }, state: function () { return { idx: idx, n: items.length, item: items[idx].item, kind: items[idx].kind, count: items[idx].count || 1, on: counter ? counter.on() : null, ended: ended, pages: pager.pages.length }; } }
    };
  };
})();
