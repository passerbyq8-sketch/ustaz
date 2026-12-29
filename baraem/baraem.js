/* Baraem Ezik (KIDS2) - core: data, the child's profile and progress, the voice, plain sound effects, screens, the
   reading marker, rewards, the day's clock.
   Rules this file keeps:
   - No Arabic literal: every word on a screen comes from content.json, adhkar.json or the Quran file at run time.
   - The child's name, age, choice, progress and settings stay in this device's storage. No request, no address and no
     log ever carries them.
   - One clip at a time, from the pack's files only. Nothing is synthesised as speech. The Quran is only the app's reciter.
   - A clip that is not in the pack leaves no mark on the screen: its listen control is absent, the words still show.
   - Sound effects are plain filtered noise (wood, paper, water, a soft pop): no tone, no melody. */
(function () {
  'use strict';
  var B = window.BRM = {};
  B.V = 'k3b';
  B.BASE = '/baraem/';
  B.RECITER = 'https://everyayah.com/data/Hudhaify_64kbps/';
  // the sheikh with children repeating after him: the folder the app's memorizer plays for its listening mode mem86.opt.kids
  // (app.jsx MEM86_KIDS_RECITER), on the same host and with the same file names. Only the little memorizer's learning asks for it.
  B.TEACHER = 'https://everyayah.com/data/Minshawy_Teacher_128kbps/';
  // KIDS11: what a parent chose to keep on the device sits in a store of the section's own; the same name is declared in sw.js
  // and in offline.js. keptAny turns true once that store exists (the start reads it once, the downloader sets it); until then
  // the store is never asked for anything, and the section does exactly what it did before there was one.
  B.STORE = 'ezik-baraem-offline-v1';
  B.keptAny = false;
  B.kept = function (url) {   // the stored answer's bytes, or null; reads only, and never makes the store
    try { return caches.match(url, { cacheName: B.STORE }).then(function (r) { return r ? r.blob() : null; }).catch(function () { return null; }); }
    catch (e) { return Promise.resolve(null); }
  };
  // Ezik's own root worker (/sw.js) is what answers a kept file and opens the section with no network. Ezik's page registers it
  // for whoever came through Ezik; this registers it, with the app's own call (index.html: after the window's load, in an idle
  // moment), for a child who opens the section directly - and only once something is kept here: the start calls it when the
  // store exists, the downloader when a download begins (now: true). A visit with nothing kept registers nothing. A page the
  // worker already answers asks for nothing more.
  B.worker = function (now) {
    try {
      if (!('serviceWorker' in navigator) || navigator.serviceWorker.controller || B.workerAsked) return;
      B.workerAsked = true;
      var go = function () { try { navigator.serviceWorker.register('/sw.js').then(function () {}, function () { B.workerAsked = false; }); } catch (e) { B.workerAsked = false; } };
      var idle = function () { if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: 5000 }); else setTimeout(go, 2000); };
      if (now) go(); else if (document.readyState === 'complete') idle(); else window.addEventListener('load', idle);
    } catch (e) {}
  };

  // ---------- small helpers ----------
  B.h = function (tag, attrs) {
    var el = document.createElement(tag), k, i, c;
    if (attrs) for (k in attrs) {
      var v = attrs[k]; if (v == null || v === false) continue;
      if (k === 'class') el.className = v; else if (k === 'text') el.textContent = v;
      else if (k === 'style') el.style.cssText = v; else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (i = 2; i < arguments.length; i++) {
      c = arguments[i]; if (c == null || c === false) continue;
      if (Array.isArray(c)) c.forEach(function (x) { if (x != null && x !== false) el.appendChild(x.nodeType ? x : document.createTextNode(String(x))); });
      else el.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
    }
    return el;
  };
  var h = B.h;
  B.img = function (name, cls, alt) { var i = h('img', { src: B.BASE + 'img/' + name + '.webp?v=' + B.V, alt: alt || '', class: cls || null, draggable: 'false', decoding: 'async' }); return i; };
  B.url = function (name) { return 'url(' + B.BASE + 'img/' + name + '.webp?v=' + B.V + ')'; };
  B.preload = function (names) { return Promise.all(names.map(function (n) { return new Promise(function (res) { var i = new Image(); i.onload = i.onerror = function () { res(); }; i.src = B.BASE + 'img/' + n + '.webp?v=' + B.V; }); })); };
  B.num = function (n) { return String(n).replace(/[0-9]/g, function (d) { return String.fromCharCode(0x0660 + Number(d)); }); };
  B.pct = function (n) { return B.num(Math.round(n)) + String.fromCharCode(0x066A); };   // KIDS11: a percentage, in the same digits, with the Arabic percent sign
  B.t = function (key) { var c = B.content && B.content.copy; return (c && c[key] != null) ? c[key] : ''; };
  var now = function () { return performance.now(); };
  B.reduced = function () { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

  var LS = B.LS = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  // Everything the section keeps on the device. Every key starts with baraem_ ; the one database is B.DB. Erasing the
  // child's data (the parents' corner, and Ezik's own "delete all my data") removes every one of them.
  B.KEY = { child: 'baraem_child_v1', seen: 'baraem_welcomed_v1', mute: 'baraem_mute_v1', prog: 'baraem_prog_v2', set: 'baraem_set_v2', days: 'baraem_days_v2', color: 'baraem_color_v2', voice: 'baraem_voice_v2', off: 'baraem_offline_v1' };
  B.OLD_KEYS = ['baraem_story_yunus_v1'];
  B.DB = 'baraem-voice-v1';
  B.child = function () { var c = LS.get(B.KEY.child, null); return (c && typeof c.name === 'string' && c.name && (c.gender === 'boy' || c.gender === 'girl')) ? c : null; };
  B.companion = function () { var c = B.child(); return (c && c.gender === 'girl') ? 'hind' : 'hamza'; };
  B.dayKey = function (d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
  B.today = function () { return B.dayKey(new Date()); };
  // the child's progress: one object, read once, written on every change
  var prog = null;
  B.P = function () {
    if (!prog) {
      prog = LS.get(B.KEY.prog, null);
      if (!prog || prog.v !== 2) prog = { v: 2 };
      ['first', 'story', 'prayer', 'chap', 'door', 'hafiz', 'games', 'got', 'lessons', 'asma', 'yawmi', 'seerah'].forEach(function (k) { if (!prog[k] || typeof prog[k] !== 'object') prog[k] = {}; });
      if (!Array.isArray(prog.trees)) prog.trees = []; if (typeof prog.stars !== 'number') prog.stars = 0;
      var old = LS.get('baraem_story_yunus_v1', null); if (old && old.at && !prog.story.s17) prog.story.s17 = { at: old.at };
      B.OLD_KEYS.forEach(function (k) { LS.del(k); });
    }
    return prog;
  };
  B.save = function () { if (prog) LS.set(B.KEY.prog, prog); };
  B.settings = function () { var s = LS.get(B.KEY.set, null); if (!s || typeof s !== 'object') s = {}; if (!s.hidden || typeof s.hidden !== 'object') s.hidden = {}; s.limit = Number(s.limit) || 0; return s; };
  B.setSettings = function (s) { LS.set(B.KEY.set, s); };
  // the days: seconds of use and what was done, kept for the week's report and the daily limit
  B.days = function () { var d = LS.get(B.KEY.days, null); return (d && typeof d === 'object') ? d : {}; };
  B.dayRow = function (days, key) { var r = days[key]; if (!r || typeof r !== 'object') r = days[key] = {}; ['sec', 'surahs', 'adhkar', 'stories', 'prayer', 'games'].forEach(function (k) { r[k] = Number(r[k]) || 0; }); return r; };
  B.count = function (kind, n) { var days = B.days(), r = B.dayRow(days, B.today()); r[kind] += (n == null ? 1 : n); var keys = Object.keys(days).sort(); while (keys.length > 14) delete days[keys.shift()]; LS.set(B.KEY.days, days); return r; };
  // erase everything of the child: every key of the section and its one database; resolves when nothing is left
  B.eraseAll = function () {
    prog = null; var i, k, del = [];
    try { for (i = 0; i < localStorage.length; i++) { k = localStorage.key(i); if (k && k.indexOf('baraem_') === 0) del.push(k); } del.forEach(function (x) { localStorage.removeItem(x); }); } catch (e) {}
    try { for (i = sessionStorage.length - 1; i >= 0; i--) { k = sessionStorage.key(i); if (k && k.indexOf('baraem_') === 0) sessionStorage.removeItem(k); } } catch (e) {}
    B.muted = false; document.documentElement.classList.remove('is-muted');
    return new Promise(function (res) { try { var r = indexedDB.deleteDatabase(B.DB); r.onsuccess = r.onerror = r.onblocked = function () { res(); }; } catch (e) { res(); } });
  };
  // words with a number: the content file's plural forms, by the Arabic rules; {n} is the number in the section's numerals
  B.plural = function (kind, n) {
    var f = (B.content.plurals || {})[kind] || {}, form = 'other';
    try { form = new Intl.PluralRules('ar').select(n); } catch (e) { form = n === 0 ? 'zero' : n === 1 ? 'one' : n === 2 ? 'two' : (n % 100 >= 3 && n % 100 <= 10) ? 'few' : (n % 100 >= 11) ? 'many' : 'other'; }
    var s = f[form] != null ? f[form] : (f.other != null ? f.other : '{n}');
    return s.replace('{n}', B.num(n));
  };
  B.fill = function (s, map) { return String(s == null ? '' : s).replace(/\{([a-zA-Z]+)\}/g, function (m, k) { return map[k] != null ? map[k] : m; }); };

  // ---------- icons (vector, drawn for this section) ----------
  // ---------- KIDS11, O5: with no network ----------
  // B.netDown: the page believes the network is gone. It starts from the browser's own word (navigator.onLine), and is then set by
  // the browser's online/offline events and by one small question to the site (B.netProbe: a HEAD past the worker), asked only when
  // something says the network may be gone or back: at the start when something is kept, when a clip's loading failed, when a
  // shut door is tapped, when the page is seen again, and every 15 seconds while the network is down. A visit with nothing kept and
  // the network up asks nothing of this.
  B.netDown = navigator.onLine === false;
  var keepSubs = [], probing = null, probeAt = 0, downTm = 0, offP = null;
  B.onKeep = function (fn) { keepSubs.push(fn); return function () { keepSubs = keepSubs.filter(function (x) { return x !== fn; }); }; };
  B.keepTick = function () { keepSubs.slice().forEach(function (fn) { try { fn(); } catch (e) {} }); };
  // the keeper (offline.js) and its index, fetched once when they are needed; its every change is told to B.onKeep
  B.offReady = function () {
    if (!offP) offP = B.need('offline').then(function () { return B.off.ready(); }).then(function (o) { o.on(B.keepTick); B.keepTick(); return o; }).catch(function (e) { offP = null; throw e; });
    return offP;
  };
  function netSet(down) {
    if (B.netDown === down) return;
    B.netDown = down; try { document.documentElement.setAttribute('data-net', down ? 'down' : 'up'); } catch (e) {}
    clearInterval(downTm); downTm = 0;
    if (down) { downTm = setInterval(function () { if (document.visibilityState === 'visible') B.netProbe(); }, 15000); if (B.keptAny) B.offReady().catch(function () {}); }
    else if (B.nameKeep) B.nameKeep();   // ORDER KIDS16, N1
    B.keepTick();
  }
  // The question: a HEAD of one small file of the section, past the worker and past every cache. Any answer of the site = the
  // network is there; a refusal = it is gone; no word within ten seconds = nothing is changed (a slow line is not a dead one).
  B.netProbe = function () {
    if (probing) return probing;
    if (navigator.onLine === false) { netSet(true); return Promise.resolve(false); }   // the browser's own word: nothing to ask
    var hd = {}, ac = null, late = false, tm = 0, p; hd['x-ezik-download'] = '1'; probeAt = Date.now();
    try { ac = new AbortController(); } catch (e) {}
    try { p = fetch(B.BASE + 'offline-index.json?v=' + B.V + '&t=' + probeAt, { method: 'HEAD', headers: hd, cache: 'no-store', signal: ac ? ac.signal : undefined }).then(function () { return 1; }, function () { return late ? -1 : 0; }); }
    catch (e) { p = Promise.resolve(0); }
    tm = setTimeout(function () { late = true; if (ac) ac.abort(); }, 10000);
    probing = p.then(function (v) { clearTimeout(tm); probing = null; if (v >= 0) netSet(!v); return v > 0; });
    return probing;
  };
  // ORDER KIDS14, C1: a page that STARTS with the flag on never passes netSet(true) (the flag already says so), so the 15-second
  // question was never started for it and the network's return went unnoticed. The same question as a turn-on starts, from the start.
  if (B.netDown) downTm = setInterval(function () { if (document.visibilityState === 'visible') B.netProbe(); }, 15000);
  // a clip's loading failed: ask, at most once in five seconds, and only on a device that keeps something (with nothing kept the
  // page asks nothing it did not ask before; the browser's own offline event still tells it)
  B.netDoubt = function () { if (B.keptAny && Date.now() - probeAt > 5000) B.netProbe(); };
  // what is kept is known: the start has read whether the store exists, and, when it does, the keeper has read it. Before that
  // no sign is drawn (a kept piece must never wear the sign for a moment)
  B.keepKnown = function () { return !!B.keptSettled && (!B.keptAny || !!(B.off && B.off.isReady())); };
  try {
    window.addEventListener('offline', function () { netSet(true); });
    window.addEventListener('online', function () { B.netProbe(); });
    document.addEventListener('visibilitychange', function () { if (B.netDown && document.visibilityState === 'visible') B.netProbe(); });
  } catch (e) {}
  // the piece a screen belongs to: null = the core (always there when the section opened), else a piece of the offline index
  // ORDER KIDS14, H5: the memorizer's map is a piece of its own ('sec.hafiz'); a part's units, a unit and a test belong to the part
  // whose recitation they play (the test that opens part n is on part n+1)
  var PIECE = { asma: 'sec.asma', ism: 'sec.asma', alesson: 'sec.alessons', adhkar: 'sec.adhkar', daily: 'sec.adhkar', chapter: 'sec.adhkar', door: 'sec.adhkar', salah: 'sec.prayer', prayer: 'sec.prayer', durus: 'sec.durus',
    games: 'sec.games', game: 'sec.games', garden: 'sec.garden', yawmi: 'sec.yawmi', hafiz: 'sec.hafiz' };
  var OF_PART = { juz: function (p) { return Number(p.n); }, learn: function (p) { return Number(p.juz); }, test: function (p) { return Number(p.juz) + 1; } };
  B.pieceOf = function (name, params) {
    if (name === 'story') return 'st.' + (params && params.id);
    if (name === 'sira') return 'sr.ch' + B.srChapter(Number(String((params && params.id) || '').slice(3)));   // ORDER KIDS18: a story of the seerah belongs to its chapter's piece
    if (name === 'lesson') { var d = B.DOOR_OF && B.DOOR_OF[params && params.k]; return d === 'salah' ? 'sec.prayer' : d === 'durus' ? 'sec.durus' : null; }
    if (OF_PART[name]) return 'hz.' + OF_PART[name](params || {});
    return PIECE[name] || null;
  };
  B.pieceKept = function (piece) { if (!piece) return true; return !!(B.off && B.off.isReady() && B.off.state(piece).state === 'done'); };
  // the line for a shut door: the memorizer's part has its own words
  B.shutWords = function (name) { return B.t(OF_PART[name] ? 'hafiz.offline.juz.needNet' : 'offline.needNet'); };
  // a screen that cannot be finished now: the network is down and its piece is not kept whole
  // ORDER KIDS15, O1: a Name's lesson is judged by its own files when its group is not whole (a landing brought lessons this device has not taken yet)
  B.shut = function (name, params) { return B.netDown && !B.pieceKept(B.pieceOf(name, params)) && !(name === 'alesson' && B.off && B.off.itemKept('sec.alessons', params && params.n)) && !(name === 'sira' && B.off && B.off.itemKept(B.pieceOf(name, params), Number(String((params && params.id) || '').slice(3)))); };
  // a short line shown for a moment at the foot of the screen (the answer to a tap on a shut door)
  var noteEl = null, noteTm = 0;
  B.note = function (text) {
    var app = document.getElementById('app'); if (!app || !text) return;
    if (!noteEl) { noteEl = B.h('div', { class: 'knote', role: 'status', 'aria-live': 'polite' }); app.appendChild(noteEl); }
    noteEl.textContent = ''; noteEl.appendChild(B.icon('nonet')); noteEl.appendChild(B.h('span', { text: text }));
    void noteEl.offsetWidth; noteEl.classList.add('on'); clearTimeout(noteTm); noteTm = setTimeout(function () { noteEl.classList.remove('on'); }, 2800);
  };
  // the "needs internet" sign a fruit or a cover carries while the network is down and its piece is not kept
  B.needSign = function () { return B.h('span', { class: 'kneed', role: 'img', 'aria-label': B.t('offline.needNet') }, B.icon('nonet')); };

  // ---------- KIDS11, O4: the child's mark ----------
  // A small round mark with three states: not saved (an arrow), saving (a ring that fills), saved (a tick). No number and no
  // sentence; its name for a reader is one of the words placed. A tap on "not saved" keeps the piece (and the core with it);
  // a tap on the other two does nothing. It is not made at all when the parents turned it off or the browser cannot store, and
  // "not saved" is not shown while the network is down. tag: 'span' inside a story's cover (a button cannot hold a button).
  B.marksOn = function () { var r = B.LS.get(B.KEY.off, null); return !(r && r.marks === false); };
  B.canKeep = function () { try { return !!(window.caches && caches.open && window.crypto && crypto.subtle && window.fetch); } catch (e) { return false; } };
  // every living mark and its way out. A mark's listener holds the mark, and the mark holds its whole screen: a mark whose screen
  // was dropped must stop listening at once, or that screen and its pictures stay in memory until the keeper's next word - which
  // never comes while nothing is kept. B.kmarkSweep is called when a screen is dropped.
  var kmarks = [];
  B.kmarkSweep = function () { kmarks = kmarks.filter(function (x) { if (x.m.isConnected) return true; x.un(); return false; }); };
  // still (ORDER KIDS14, H6): a sign and not a button, on a part of the memorizer: the ring while it comes, the tick once it is kept,
  // and nothing at all before; still: the name it carries when kept.
  B.kmark = function (piece, tag, still) {
    if (!piece || !B.canKeep() || !B.marksOn()) return null;
    var R = 9.5, C = 2 * Math.PI * R, NS = 'http://www.w3.org/2000/svg', busy = false, un = null, was = false;
    var m = B.h(tag || 'button', { class: 'kmark', 'data-piece': piece, 'data-state': 'none' });
    if (still) { m.setAttribute('role', 'img'); m.classList.add('still'); }
    else if (tag === 'span') { m.setAttribute('role', 'button'); m.setAttribute('tabindex', '0'); } else m.setAttribute('type', 'button');
    var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true');
    function el(n, at) { var e = document.createElementNS(NS, n), k; for (k in at) e.setAttribute(k, at[k]); svg.appendChild(e); return e; }
    el('circle', { cx: 12, cy: 12, r: R, 'class': 'km-track' });
    var arc = el('circle', { cx: 12, cy: 12, r: R, 'class': 'km-arc', 'stroke-dasharray': C.toFixed(2), 'stroke-dashoffset': C.toFixed(2), transform: 'rotate(-90 12 12)' });
    el('path', { d: 'M12 7.2v8M8.6 12.200l3.400 3.400 3.400-3.400', 'class': 'km-get' });
    el('path', { d: 'M7.8 12.4l2.900 2.900 5.500-6', 'class': 'km-done' });
    m.appendChild(svg);
    function read() {
      if (B.off && B.off.isReady()) { var S = B.off.state(piece); if (S.auto === 'all') return { s: S.rest === 'done' ? 'done' : busy ? 'busy' : 'none', p: 0 };   // ORDER KIDS14, T1: the top-up of everything is not shown to the child
        return S.state === 'done' ? { s: 'done', p: 100 } : S.state === 'busy' ? { s: 'busy', p: S.p } : { s: busy ? 'busy' : 'none', p: 0 }; }
      return { s: busy ? 'busy' : 'none', p: 0, unknown: B.keptAny };   // something is kept and the keeper is not read yet: not known
    }
    function paint() {
      // a mark that was on a screen and is gone from it stops listening; one not yet placed is painted all the same
      if (m.isConnected) was = true; else if (was) { if (un) { un(); un = null; } return; }
      var st = read();
      m.hidden = !B.marksOn() || !!st.unknown || (st.s === 'none' && (still || B.netDown));
      m.setAttribute('data-state', st.s); m.setAttribute('aria-label', B.t(still && st.s === 'done' ? still : 'offline.mark.' + (st.s === 'none' ? 'get' : st.s)));
      arc.setAttribute('stroke-dashoffset', (C * (1 - (st.s === 'done' ? 1 : st.p / 100))).toFixed(2));
    }
    function tap(e) {
      e.stopPropagation(); e.preventDefault();
      if (read().s !== 'none') return;
      busy = true; paint(); B.sfx.pop();
      B.offReady().then(function (o) { return o.get(piece); }).then(function () { busy = false; paint(); }, function () { busy = false; paint(); });
    }
    if (!still) m.addEventListener('click', tap);
    if (!still) m.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') tap(e); });
    if (!still) m.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    un = B.onKeep(paint); kmarks.push({ m: m, un: function () { if (un) { un(); un = null; } } }); paint();
    if (B.keptAny) B.offReady().then(paint, paint);
    return m;
  };

  var I = {
    back: '<path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>',
    close: '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>',
    // KIDS11: keep on the device, kept, and no network
    keep: '<path d="M12 4.5v9.5M7.6 10.2L12 14.6l4.4-4.4M5.5 19.2h13" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
    kept: '<path d="M6.2 11.2l4 4 7.600-8.400M5.5 19.2h13" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
    nonet: '<path d="M3.6 9.6a12.4 12.4 0 0116.8 0M7 13.2a7.4 7.4 0 0110 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="17.4" r="1.7" fill="currentColor"/><path d="M5 4.4l14 15.2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
    sound: '<path d="M4 9.5h3.2L12 5.6v12.8L7.2 14.5H4z" fill="currentColor"/><path d="M15.2 8.6a4.8 4.8 0 010 6.8M17.9 6a8.4 8.4 0 010 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    mute: '<path d="M4 9.5h3.2L12 5.6v12.8L7.2 14.5H4z" fill="currentColor"/><path d="M15.5 9.2l5 5.6M20.5 9.2l-5 5.6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    play: '<path d="M8 5.2v13.6a1 1 0 001.5.86l11-6.8a1 1 0 000-1.72l-11-6.8A1 1 0 008 5.2z" fill="currentColor" transform="translate(-1.5 0)"/>',
    pause: '<rect x="6" y="5" width="4.4" height="14" rx="1.6" fill="currentColor"/><rect x="13.6" y="5" width="4.4" height="14" rx="1.6" fill="currentColor"/>',
    // again: one plain round arrow with a solid head, for the games' "play again". replay (the control rows' "say again", and
    // the reload control of the error screen) is the same arrow: the lead's decision in order KIDS4, A8.2.
    again: '<path d="M17.7 7.2A7.4 7.4 0 1 1 9.5 5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><path d="M14.2 3.4L9.9 8.6 8 1.9z" fill="currentColor" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>',
    replay: '<path d="M17.7 7.2A7.4 7.4 0 1 1 9.5 5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><path d="M14.2 3.4L9.9 8.6 8 1.9z" fill="currentColor" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>',
    // next and previous: one plain rounded arrow-head each, no bar beside it. Arabic order: forward points left, back points right.
    // restart: an arrow that turns back, a shape of its own beside the arrow-heads and the round arrow of "say again".
    next: '<path d="M14.8 5.2L8 12l6.8 6.8" fill="none" stroke="currentColor" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>',
    prev: '<path d="M9.2 5.2L16 12l-6.8 6.8" fill="none" stroke="currentColor" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>',
    restart: '<path d="M16.4 17.2H9.6a4.6 4.6 0 010-9.2h6.8" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M13.4 4.5L17.2 8l-3.8 3.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="3" fill="currentColor"/><path d="M8 10.5V8a4 4 0 018 0v2.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
    star: '<path d="M12 3.2l2.5 5.4 5.9.7-4.4 4 1.2 5.8L12 16.3 6.8 19.1 8 13.3l-4.4-4 5.9-.7z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>',
    shield: '<path d="M12 3l7.5 2.8v5.6c0 4.4-3 8-7.5 9.6-4.5-1.6-7.5-5.2-7.5-9.6V5.8z" fill="currentColor"/><path d="M8.6 12.2l2.5 2.5 4.5-5" fill="none" style="stroke:var(--ic2,#fff)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    door: '<path d="M13 4h5a2 2 0 012 2v12a2 2 0 01-2 2h-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M15 12H4m0 0l4-4m-4 4l4 4" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    pencil: '<path d="M4 20l1-4.5L16.2 4.3a1.8 1.8 0 012.6 0l.9.9a1.8 1.8 0 010 2.6L8.5 19z" fill="currentColor"/>',
    plus: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>',
    minus: '<path d="M5 12h14" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>',
    sun: '<circle cx="12" cy="12" r="4.6" fill="currentColor"/><path d="M12 2.6v2.6M12 18.8v2.6M2.6 12h2.6M18.8 12h2.6M5.3 5.3l1.9 1.9M16.8 16.8l1.9 1.9M18.7 5.3l-1.9 1.9M7.2 16.8l-1.9 1.9" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    sunrise: '<path d="M5.5 16.5a6.5 6.5 0 0113 0z" fill="currentColor"/><path d="M3 19.5h18M12 4v3M5 8l1.8 1.8M19 8l-1.8 1.8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    moon: '<path d="M19.5 14.6A8 8 0 019.4 4.5a8 8 0 1010.1 10.1z" fill="currentColor"/>',
    bed: '<path d="M3 17v-9M3 13h18v4M21 17v2M3 17v2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><rect x="5.6" y="9" width="5.4" height="3.2" rx="1.4" fill="currentColor"/>',
    bowl: '<path d="M3.5 11h17a8.5 8.5 0 01-17 0z" fill="currentColor"/><path d="M8 20h8" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M9 7.5c0-1.4 1.2-1.4 1.2-2.8M13.4 7.5c0-1.4 1.2-1.4 1.2-2.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    home: '<path d="M4 11.2L12 4l8 7.2V19a1.5 1.5 0 01-1.5 1.5H14v-5.6h-4v5.6H5.500A1.5 1.5 0 014 19z" fill="currentColor"/>',
    mosque: '<path d="M6 20v-7.2a6 6 0 0112 0V20z" fill="currentColor"/><path d="M12 3.2v3.2M3.5 20h17M19 9v11M5 9v11" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M10.2 20v-3a1.8 1.8 0 013.6 0v3z" style="fill:var(--ic2,#fff)" opacity=".85"/>',
    drop: '<path d="M12 3.2c3.4 4.3 6 7.4 6 10.6a6 6 0 01-12 0c0-3.2 2.6-6.300 6-10.600z" fill="currentColor"/>',
    book: '<path d="M3 6.2c3-1.5 6.2-1.3 9 .9 2.8-2.2 6-2.4 9-.9v12.3c-3-1.3-6.2-1-9 1.2-2.8-2.2-6-2.5-9-1.2z" fill="currentColor"/><path d="M12 7.4v12.2M5.6 9.6c1.500-.4 3-.2 4.400.5M5.600 12.600c1.500-.4 3-.2 4.400.5M14 10.100c1.400-.7 2.900-.9 4.400-.5M14 13.100c1.400-.7 2.900-.9 4.400-.5" style="stroke:var(--ic2,#fff)" stroke-width="1.200" fill="none" stroke-linecap="round" opacity=".9"/>',
    lantern: '<path d="M9 6.500h6l2 4.300v6.400l-2 2.300H9l-2-2.300v-6.400z" fill="currentColor"/><path d="M12 2.500v4M9.500 21h5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M12 11v5" style="stroke:var(--ic2,#fff)" stroke-width="2" stroke-linecap="round" opacity=".85"/>',
    palm: '<path d="M12 21c-.5-4 0-7 .6-10" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M12.600 11C10 7.500 6.500 7 3.500 8.500c3-.2 5 .6 6.300 2.200M12.600 11c.4-4 3.200-6.400 7.400-6.300-2.700.9-4.400 2.600-5 4.600M12.600 11c3-1.600 6-1 8 1.600-2.400-1-4.600-.9-6.400.4M12.600 11c-1.800-3.400-1-6.300.9-8.400-.4 2.600.1 4.600 1.300 6" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>',
    flag: '<path d="M6 21V4" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M6 5h11.500l-2.400 3.700 2.400 3.800H6z" fill="currentColor"/>',
    heart: '<path d="M12 20.300C6.500 16 3.500 13 3.500 9.300A4.300 4.300 0 0112 7.700a4.300 4.300 0 018.500 1.600c0 3.700-3 6.700-8.500 11z" fill="currentColor"/>',
    puzzle: '<path d="M9 4.500a2 2 0 014 0V6h4.500v4.500H19a2 2 0 010 4h-1.500V19H13v-1.500a2 2 0 00-4 0V19H4.500v-4.500H6a2 2 0 000-4H4.500V6H9z" fill="currentColor"/>',
    shapes: '<circle cx="7.500" cy="7.500" r="4" fill="currentColor"/><rect x="13" y="3.500" width="7.500" height="7.500" rx="1.800" fill="currentColor"/><path d="M7.500 13.500l4.300 7H3.200zM16.800 13.200l3.600 3.600-3.600 3.600-3.600-3.600z" fill="currentColor"/>',
    letters: '<rect x="3.500" y="4.500" width="17" height="15" rx="3.500" fill="currentColor"/><path d="M8 15.500c0-2 1.200-3 3-3h5M12 9.200h.01" style="stroke:var(--ic2,#fff)" stroke-width="2.200" stroke-linecap="round" fill="none"/>',
    match: '<rect x="3.500" y="5" width="7.500" height="14" rx="2.200" fill="currentColor"/><rect x="13" y="5" width="7.500" height="14" rx="2.200" fill="currentColor" opacity=".7"/><circle cx="7.200" cy="12" r="1.800" style="fill:var(--ic2,#fff)"/><circle cx="16.800" cy="12" r="1.800" style="fill:var(--ic2,#fff)"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-8M21 20H3" stroke="currentColor" stroke-width="3" stroke-linecap="round" fill="none"/>',
    clock: '<circle cx="12" cy="12" r="8.500" fill="currentColor"/><path d="M12 7.500V12l3 2" style="stroke:var(--ic2,#fff)" stroke-width="2.200" stroke-linecap="round" fill="none"/>',
    gear: '<path d="M12 8.200a3.800 3.800 0 100 7.600 3.800 3.800 0 000-7.600zm8.300 3.800l-1.900-.5a6.600 6.600 0 00-.6-1.500l1-1.700-1.600-1.600-1.700 1a6.600 6.600 0 00-1.500-.6l-.5-1.900h-2.200l-.5 1.900c-.5.100-1 .3-1.500.6l-1.700-1-1.600 1.600 1 1.700c-.3.500-.5 1-.6 1.500l-1.900.5v2.200l1.900.5c.1.500.3 1 .6 1.500l-1 1.700 1.600 1.600 1.700-1c.5.3 1 .5 1.500.6l.5 1.900h2.200l.5-1.900c.5-.1 1-.3 1.500-.6l1.700 1 1.600-1.600-1-1.700c.3-.5.5-1 .6-1.500l1.900-.5z" fill="currentColor" fill-rule="evenodd"/>',
    sprout: '<path d="M12 21v-9" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/><path d="M12 13C12 9 9 6.500 4.500 6.500 4.500 10.500 7.500 13 12 13zM12 11c0-3.500 2.600-6 7-6 0 3.800-2.600 6-7 6z" fill="currentColor"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>',
    eye: '<path d="M2.5 12c2.6-4.4 5.800-6.600 9.500-6.600s6.900 2.200 9.500 6.600c-2.600 4.400-5.800 6.600-9.500 6.600S5.100 16.400 2.500 12z" fill="none" stroke="currentColor" stroke-width="2.400"/><circle cx="12" cy="12" r="3.200" fill="currentColor"/>',
    eyeoff: '<path d="M2.5 12c2.6-4.4 5.800-6.600 9.500-6.600s6.900 2.200 9.500 6.600c-2.600 4.400-5.800 6.600-9.500 6.600S5.100 16.400 2.500 12z" fill="none" stroke="currentColor" stroke-width="2.400"/><path d="M4.500 4.500l15 15" stroke="currentColor" stroke-width="2.800" stroke-linecap="round"/>',
    loop: '<path d="M17 3.500l3 3-3 3M20 6.500H8.500a4.500 4.500 0 00-4.500 4.500v.500M7 20.500l-3-3 3-3M4 17.500h11.500a4.500 4.500 0 004.500-4.500v-.500" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.500 11.500a6.500 6.500 0 0013 0M12 18v3" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2.500" fill="currentColor"/>',
    trash: '<path d="M5 7h14M10 7V4.500h4V7M7 7l.800 12a1.500 1.500 0 001.500 1.400h5.400a1.500 1.500 0 001.500-1.400L17 7" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>',
    tree: '<path d="M12 21v-6" stroke="currentColor" stroke-width="2.800" stroke-linecap="round"/><path d="M12 3c3.600 0 6.500 2.700 6.500 6.200 0 3.300-2.900 6-6.500 6s-6.500-2.700-6.500-6C5.500 5.700 8.400 3 12 3z" fill="currentColor"/>',
    brush: '<path d="M14.500 4l5.500 5.500-8 8-5.500-5.500z" fill="currentColor"/><path d="M5.500 13.500c-2 1-2.500 3.500-2 6.500 3 .500 5.500 0 6.500-2z" fill="currentColor"/>',
    path: '<path d="M7 21c-3.500-5 9-6.500 9-11.500C16 6 11.500 6.500 11 3" fill="none" stroke="currentColor" stroke-width="4.200" stroke-linecap="round"/><path d="M7 21c-3.500-5 9-6.500 9-11.500C16 6 11.500 6.500 11 3" fill="none" style="stroke:var(--ic2,#fff)" stroke-width="1.200" stroke-linecap="round" stroke-dasharray="1.800 2.600"/>',
    info: '<circle cx="12" cy="12" r="9" fill="currentColor"/><path d="M12 11v6M12 7.300h.010" style="stroke:var(--ic2,#fff)" stroke-width="2.600" stroke-linecap="round"/>',
    hand: '<path d="M8 12V6.500a1.500 1.500 0 013 0V11m0 0V5a1.500 1.500 0 013 0v6m0 0V6.500a1.500 1.500 0 013 0V14c0 4-2.500 7-6.500 7-3 0-4.600-1.400-6-4l-2-3.800a1.500 1.500 0 012.500-1.600L8 14" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  // the icon table above is this file's own constant text, never a visitor's: it is parsed as an SVG document, not written into the page as HTML
  var iconCache = {};
  B.icon = function (name) {
    if (!iconCache[name]) iconCache[name] = new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">' + (I[name] || '') + '</svg>', 'image/svg+xml').documentElement;
    return document.importNode(iconCache[name], true);
  };

  // ---------- data ----------
  function getJSON(url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); }); }
  var lazy = {};
  B.data = function (name) {
    var urls = { adhkar: '/adhkar.json', split: '/adhkar-split-27.json', quran: '/quran-uthmani.json', tables: '/mushaf-lab/data/tables.json' };
    // KIDS11: these are the app's own files. When one cannot be asked for (no network, and the app's own store no longer holds it),
    // the copy a parent kept with the section's core is read instead (offline.js keeps it under /baraem/_app/<its path>).
    // While the network is down the kept copy is read first, so nothing is asked of a network that is not there.
    function keptCopy(e) { if (!B.keptAny) throw e; return B.kept(B.BASE + '_app' + urls[name]).then(function (b) { if (!b) throw e; return b.text().then(JSON.parse); }); }
    if (!lazy[name]) lazy[name] = (B.netDown && B.keptAny ? keptCopy(new Error('no network')).catch(function () { return getJSON(urls[name]); }) : getJSON(urls[name]).catch(keptCopy))
      .catch(function (e) { lazy[name] = null; throw e; });
    return lazy[name];
  };
  // ---------- the additions (order KIDS4): lessons, the Names, the deed of the day, the sources page ----------
  // add.json is read when one of their screens is first opened (or a little after the home is drawn), never for the first screen.
  // The doors and their cards are named here too, so the home knows what hangs on the tree before that file is read; a card
  // whose lesson the file does not hold is not drawn.
  var addP = null;
  B.ADD = null;
  B.add = function () { if (!addP) addP = getJSON(B.BASE + 'add.json?v=' + B.V).then(function (x) { B.ADD = x; return x; }).catch(function (e) { addP = null; throw e; }); return addP; };
  // ---------- the Names' lessons (order KIDS13) ----------
  // asma-lessons.json holds the lessons that are whole (the build leaves out a lesson that lacks a clip, a picture or its verse).
  // It is read when a Name's card or a lesson is first opened, never for the first screen. B.alessonOf(n): the lesson of Name n, or null.
  var alP = null;
  B.AL = null;
  B.alessons = function () { if (!alP) alP = getJSON(B.BASE + 'asma-lessons.json?v=' + B.V).then(function (x) { var by = {}, ns = []; (x.lessons || []).forEach(function (l) { by[l.n] = l; ns.push(l.n); }); x.by = by; x.ns = ns.sort(function (a, b) { return a - b; }); B.AL = x; return x; }).catch(function (e) { alP = null; throw e; }); return alP; };
  // ---------- the seerah (ORDER KIDS18) ----------
  // seerah/index.json holds the road: eight chapters and 63 stories in their order, and for each whether it is whole (open: 1). It is read when
  // the road or one of its stories is opened, never for the first screen. B.SR_ENDS: the last story of each chapter (the build of the
  // offline index checks it against the file), so that a story's piece is known before the file is read.
  B.SR = null; B.SR_ENDS = [7, 21, 27, 37, 47, 55, 60, 63];
  B.srChapter = function (n) { var c = 0; while (c < B.SR_ENDS.length - 1 && n > B.SR_ENDS[c]) c++; return c + 1; };
  var srP = null;
  B.seerah = function () { if (!srP) srP = Promise.all([getJSON(B.BASE + 'seerah/index.json?v=' + B.V), getJSON(B.BASE + 'seerah/audio.json?v=' + B.V)]).then(function (r) { var x = r[0]; srRows = r[1]; addClips(srRows.clips); addMarks(); x.by = {}; x.stories.forEach(function (s) { x.by[s.id] = s; }); B.SR = x; return x; }).catch(function (e) { srP = null; throw e; }); return srP; };
  B.alessonOf = function (n) { return (B.AL && B.AL.by[n]) || null; };
  B.DOORS = { salah: ['wudu', 'nawaqid', 'shurut', 'sifa', 'mubtilat'], durus: ['birr', 'ramadan', 'nima', 'libas'] };
  B.DOOR_OF = {}; Object.keys(B.DOORS).forEach(function (d) { B.DOORS[d].forEach(function (k) { if (k !== 'sifa') B.DOOR_OF[k] = d; }); });
  B.LESSON_KEYS = Object.keys(B.DOOR_OF);
  // a lesson is shown unless the parents switched it off; the dress lesson is a girl's by default (the parents may switch it on for a boy)
  B.lessonShown = function (k) {
    if (!B.DOOR_OF[k]) return false;
    var v = B.settings().hidden['l.' + k]; if (v === 0 || v === 1) return !v;
    var c = B.child(); return !(k === 'libas' && !(c && c.gender === 'girl'));
  };
  // the cards a door shows now: the prayer walk is the prayer door's own card; a card of a lesson the build left out is not drawn
  B.doorCards = function (d) { return (B.DOORS[d] || []).filter(function (k) { return k === 'sifa' ? true : (B.lessonShown(k) && (!B.ADD || !!(B.ADD.lessons || {})[k])); }); };
  // the deed of the day: today's line is line ((the day of the year by the device's own date) mod 30) + 1; its two marks are
  // kept for that day only, a new day starts with none
  B.dayOfYear = function (d) { d = d || new Date(); return Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(d.getFullYear(), 0, 0)) / 86400000); };
  B.yawmiState = function () { var P = B.P(), y = P.yawmi; if (!y || y.d !== B.today()) P.yawmi = y = { d: B.today() }; return y; };
  B.yawmiDone = function () { var y = B.yawmiState(); return !!(y.deed && y.birr); };
  // ORDER KIDS14, Y: the deed of the day made visible. Beside today's two marks the progress keeps, on this device only: yw.done, the
  // dates on which the deed was marked done (the last 14 at most: the week's flowers), and three dates that say what this day has already
  // seen: yw.in (its first entry), yw.rose (the sign's rise), yw.bloom (the opening of its flower). A mark made today before this record
  // was kept counts.
  B.yawmiRec = function () {
    var P = B.P(), r = P.yw, y = B.yawmiState(); if (!r || typeof r !== 'object') r = P.yw = {}; if (!Array.isArray(r.done)) r.done = [];
    if (y.deed && r.done.indexOf(y.d) < 0) { r.done.push(y.d); r.done.sort(); while (r.done.length > 14) r.done.shift(); B.save(); }
    return r;
  };
  B.yawmiLine = function (k) { var D = B.ADD && B.ADD.daily, L = D && D[k]; return L ? L.lines[B.dayOfYear() % 30] : null; };
  // marks a card of today ('deed' | 'birr'): the star, once for that card today; no tree. False when it was marked already.
  B.yawmiMark = function (k) { var y = B.yawmiState(), a = B.ach('yawmi'); if (y[k]) return false; y[k] = 1; if (a) B.P().stars += a.stars; B.yawmiRec(); B.save(); return true; };
  // the week the device's date stands in, Saturday to Friday: { at: today's place, on: [seven times: was the deed marked done] }; a day ahead is never one
  B.yawmiWeek = function () {
    var d = new Date(), at = (d.getDay() + 1) % 7, r = B.yawmiRec(), on = [], i;
    for (i = 0; i < 7; i++) on.push(i <= at && r.done.indexOf(B.dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - at + i))) >= 0);
    return { at: at, on: on };
  };
  // A dhikr is shown only as the exact slice the content file gives, and only after the slice has been found, letter for
  // letter, at its place in the source file. A slice that does not match is not drawn (and is named in the console).
  // source: { file: 'adhkar.json' | 'adhkar-split-27.json', door, item }
  var byId = null;
  B.sourceText = function (source) {
    if (source.file === 'adhkar-split-27.json') return B.data('split').then(function (sp) {
      var d = (sp.doors || []).filter(function (x) { return x.key === source.door; })[0], it = d && (d.items || []).filter(function (x) { return x.id === source.item; })[0];
      return it && typeof it.text === 'string' ? it.text : null;
    });
    return B.data('adhkar').then(function (a) {
      if (!byId) { byId = {}; (a.adhkar || []).forEach(function (r) { byId[r.id] = r; }); }
      var r = byId[source.item]; return r && typeof r.text === 'string' ? r.text : null;
    });
  };
  B.slice = function (sl, source) {
    return B.sourceText(source || { file: 'adhkar.json', item: sl.item }).then(function (src) {
      var ok = typeof src === 'string' && typeof sl.text === 'string' && sl.text.length > 0 && src.substr(sl.start, sl.text.length) === sl.text;
      if (!ok) { try { console.warn('baraem: a slice of item ' + ((source && source.item) || sl.item) + ' does not match its source and is not drawn'); } catch (e) {} return null; }
      return sl.text;
    }).catch(function () { return null; });
  };
  B.ayah = function (s, a) { return B.data('quran').then(function (q) { var v = q[s + ':' + a]; if (typeof v !== 'string') throw new Error('no ayah'); return v; }); };
  // verses of a list of ranges [{surah, ayahFrom, ayahTo}], from the app's own Quran file
  B.verses = function (ranges) {
    return B.data('quran').then(function (q) {
      var out = []; ranges.forEach(function (r) { for (var a = r.ayahFrom; a <= r.ayahTo; a++) { var v = q[r.surah + ':' + a]; if (typeof v !== 'string') throw new Error('no ayah'); out.push({ s: r.surah, a: a, text: v }); } });
      return out;
    });
  };
  B.surahName = function (n) { return B.data('tables').then(function (t) { return t.names[n - 1]; }); };

  // a typed name against the content file's list: diacritics, tatweel and spaces out; alef forms, ta marbuta/ha, alef maqsura/ya folded
  B.foldName = function (s) {
    return String(s || '').normalize('NFC').replace(/[\u064B-\u065F\u0670\u0640\u200C-\u200F\s]/g, '')
      .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627').replace(/\u0629/g, '\u0647').replace(/\u0649/g, '\u064A');
  };
  // ORDER KIDS16, N1: first every 'written' of the list, then every 'also' (other spellings of the same spoken name), with the same folding.
  // A name that is in neither is not guessed at: it gets the general greeting.
  function nameRow(name, gender) {
    var list = (B.content.names && B.content.names[gender]) || [], f = B.foldName(name), i;
    for (i = 0; i < list.length; i++) if (B.foldName(list[i].written) === f) return list[i];
    for (i = 0; i < list.length; i++) if ((list[i].also || []).some(function (w) { return B.foldName(w) === f; })) return list[i];
    return null;
  }
  B.nameSlug = function (name, gender) { var r = nameRow(name, gender); return r ? r.slug : null; };

  // ---------- the audio pack ----------
  B.clips = {};       // voice -> id -> { url, seconds }
  B.packIn = false;
  function readManifest(m) {
    var rows = Array.isArray(m) ? m : (m && (m.clips || m.files || m.items)) || [];
    B.clips = {}; B.packIn = false; addClips(rows); addClips(srRows.clips);
  }
  var srRows = { clips: [], marks: {} };   // ORDER KIDS18: the seerah's clips and their pauses are a file of its own (seerah/audio.json), read with the road
  function addClips(rows) {
    rows.forEach(function (r) {
      if (!r || !r.id || !r.file) return;
      var f = String(r.file).replace(/\\/g, '/').replace(/^\.?\//, '').replace(/^audio\//, '');
      if (f.indexOf('/') < 0 && r.voice) f = r.voice + '/' + f;
      var voice = r.voice || f.split('/')[0];
      (B.clips[voice] = B.clips[voice] || {})[r.id] = { url: B.BASE + 'audio/' + f + '?v=' + (String(r.sha256 || '').slice(0, 12).toLowerCase() || B.V), seconds: Number(r.seconds) || 0, key: f.replace(/\.[a-z0-9]+$/i, ''), sha: String(r.sha256 || '').slice(0, 12).toLowerCase() };
      B.packIn = true;
    });
  }
  // the real pauses of each clip (audio/marks.json, made from the files themselves); used only while a clip's sha256 still matches
  B.marks = {};
  function readMarks(m) { B.marks = (m && m.clips) || {}; addMarks(); }
  function addMarks() { for (var k in srRows.marks) B.marks[k] = srRows.marks[k]; }
  B.clipMarks = function (id) { var c = B.clip(id), m = c && B.marks[c.key]; return m && c.sha && m.sha === c.sha ? m : null; };
  B.clip = function (id) {
    // the companion's own voice, or nothing: a clip the manifest does not list for this voice is a missing clip
    // (the words still show; no listen control is drawn for it); the other voice never stands in, its words may differ
    var v = B.companion(); return (B.clips[v] && B.clips[v][id]) || null;
  };

  B.hasClip = function (id) { return !!B.clip(id); };

  // ---------- the greeting by name (ORDER KIDS16, N1) ----------
  // The child's name stays on the device. The address of a name's clip says the name, so such a clip is never asked for alone: the clips of
  // its block (ten names or eleven that stand together in the list, fixed in content.json and never made around a child) are asked for
  // together, all of them, in the list's order, by one kind of request, and the child's is then played from the bytes that came. Whatever
  // is asked again is the whole block again. No name, slug or block is written anywhere that leaves the device.
  // B.nameBlock(child): the clips of the child's block, [{ url, sha, mine }] in the list's order; [] for a name with no clip.
  B.nameBlock = function (child) {
    var row = child && nameRow(child.name, child.gender), v = child && (child.gender === 'girl' ? 'hind' : 'hamza'), mine = B.clips[v] || {}, id = 'w.greet.';
    if (!row || !mine[id + row.slug]) return [];
    return B.content.names[child.gender].filter(function (r) { return r.block === row.block && mine[id + r.slug]; }).map(function (r) { var c = mine[id + r.slug]; return { url: c.url, sha: c.sha, mine: r === row }; });
  };
  var blockIn = null, blockLate = null;   // { key, bytes }: the block whose bytes are in this page's hands; the asking under way (for a greeting, or behind a general one)
  // all of a block, or nothing: resolves the blobs in the block's order, or null. head: { headers } of the downloader's own asking.
  B.askBlock = function (rows, sig, head) {
    return Promise.all(rows.map(function (r) { return fetch(r.url, { signal: sig || undefined, headers: head || undefined }).then(function (x) { if (!x || x.status !== 200) throw new Error('http'); return x.blob(); }); }));
  };
  function blockKey(rows) { return rows.map(function (r) { return r.url; }).join(' '); }
  function keptBlock(rows) { return (B.keptReady || Promise.resolve(false)).then(function (x) { return x ? Promise.all(rows.map(function (r) { return B.kept(r.url); })) : null; }); }
  // ORDER KIDS17, C1: the parent has left the name box and is still choosing the age: the block of the name just written is asked for now, so that
  // the first opening greets the child by name on a slow line too. The whole block, as ever. A name that stands in both lists is left for the
  // welcome, which knows the companion: asking for both its blocks would show the one name they share.
  var early = null;   // { key, ac, p }: that asking, while it is under way
  B.nameEarly = function (name) {
    B.packReady.then(function () {
      var gs = ['boy', 'girl'].filter(function (g) { return nameRow(name, g); }), rows = gs.length === 1 && !B.netDown ? B.nameBlock({ name: name, gender: gs[0] }) : [], key = blockKey(rows), me;
      if (!rows.length || (blockIn && blockIn.key === key) || (early && early.key === key)) return;
      if (early && early.ac) early.ac.abort();   // another name was written before
      me = early = { key: key, ac: window.AbortController ? new AbortController() : null };
      function over() { if (early === me) early = null; }
      me.p = keptBlock(rows).then(function (kept) { return kept && kept.every(Boolean) ? kept : B.askBlock(rows, me.ac && me.ac.signal); }).then(function (b) { if (early === me) blockIn = { key: key, bytes: b }; over(); return b; }, function (e) { over(); throw e; });
      me.p.catch(function () {});
    });
  };
  // the child's clip as bytes, or null when it is not in within ms: then what is still on its way is let go of (the general greeting goes
  // first on a slow line), and the whole block is asked for once more in the calm, so that the browser has it for the next time.
  B.nameVoice = function (child, ms) {
    var rows = B.nameBlock(child), at = rows.map(function (r) { return r.mine; }).indexOf(true), key = blockKey(rows);
    if (at < 0) return Promise.resolve(null);
    if (blockIn && blockIn.key === key) return Promise.resolve(blockIn.bytes[at]);
    function got(b) { blockIn = { key: key, bytes: b }; return b; }
    return new Promise(function (res) {
      var was = early && early.key === key ? early : null, ac = was ? was.ac : window.AbortController ? new AbortController() : null, late = false, done = false, tm = setTimeout(function () { late = true; if (ac) ac.abort(); end(null); later(); }, ms);
      function end(x) { if (done) return; done = true; clearTimeout(tm); res(x); }
      function later() { if (B.netDown) return; var p = blockLate = B.inCalm(function (sig) { return B.askBlock(rows, sig).then(got); }).catch(function () {}).then(function () { if (blockLate === p) blockLate = null; }); }
      if (was) { blockLate = was.p.then(function (b) { end(b[at]); }, function () { end(null); }); return; }   // asked for while the entry was being filled in: the same asking, not a second one
      keptBlock(rows).then(function (kept) {
        if (late) return;
        if (kept && kept.every(Boolean)) return end(got(kept)[at]);   // kept on this device: nothing is asked
        var p = B.askBlock(rows, ac && ac.signal).then(function (b) { end(got(b)[at]); });
        blockLate = p.catch(function () {}); return p;
      }).catch(function () { end(null); });
    });
  };
  // on a device that keeps something of the section: its child's block is kept too, and no other (offline.js); told when the child is named
  // anew and when the network is back
  B.nameKeep = function () { if (B.keptAny && !B.netDown) B.offReady().then(function (o) { return o.keepBlock(); }).catch(function () {}); };
  B.blockWait = function () { return blockLate || Promise.resolve(); };
  B.blockHeld = function (rows) { return blockIn && blockIn.key === blockKey(rows) ? blockIn.bytes : null; };

  // ---------- the voice: one element, one clip at a time ----------
  var audio = null, cur = null;
  var keptUrl = null;   // KIDS11: the object address of a stored clip being played from its own bytes; one at a time, released by the next
  function keptDrop() { if (keptUrl) { try { URL.revokeObjectURL(keptUrl); } catch (e) {} keptUrl = null; } }
  B.audioLog = [];
  function alog(ev, id, extra, sim) { var a = audio || {}; B.audioLog.push({ ev: ev, id: id, sim: !!sim, t: sim ? null : Math.round((a.currentTime || 0) * 100) / 100, dur: sim ? null : (isFinite(a.duration) ? Math.round(a.duration * 100) / 100 : null), muted: !!a.muted, at: Math.round(now()), x: extra || null }); if (B.audioLog.length > 600) B.audioLog.shift(); }
  B.muted = !!LS.get(B.KEY.mute, false);
  B.setMuted = function (m) { B.muted = !!m; LS.set(B.KEY.mute, B.muted); if (audio) audio.muted = B.muted; B.sfx.sync(); document.documentElement.classList.toggle('is-muted', B.muted); };
  // ORDER KIDS14, H4: the sound comes first. The page is calm when no voice is being loaded or played and a moment has passed since the
  // last one; the opening of a screen stirs it for longer (its pictures and its first clip are on their way). A download that began by
  // itself asks for a file only in the calm, and lets go of the file on its way the moment the page stirs: it is asked for again in the
  // next calm. A download a person asked for does not wait here.
  var calmAt = 0, stirSubs = [], CALM = 1500, OPENS = 3000;
  function voiced() { calmAt = Math.max(calmAt, now() + CALM); }
  B.stir = function (ms) { calmAt = Math.max(calmAt, now() + (ms || CALM)); stirSubs.slice().forEach(function (fn) { try { fn(); } catch (e) {} }); };
  B.onStir = function (fn) { stirSubs.push(fn); return function () { stirSubs = stirSubs.filter(function (x) { return x !== fn; }); }; };
  B.calm = function () { if (cur && !cur.done && !cur.paused) { voiced(); return false; } return now() >= calmAt; };
  // one asking in the calm. ask(signal) makes it; o: { may(): is it allowed now, gone(): given up, landing(): what was asked for has
  // come and is being written (never let go of), sig: the job's own signal }. Resolves null when it was given up.
  B.inCalm = function (ask, o) {
    o = o || {};
    var lost = function () { return !!(o.gone && o.gone()); };
    return new Promise(function (res) { (function look() { if (lost() || (B.calm() && (!o.may || o.may()))) res(); else setTimeout(look, 200); })(); }).then(function () {
      if (lost()) return null;
      var ac = new AbortController(), cut = function () { ac.abort(); }, un = B.onStir(function () { if (!(o.landing && o.landing())) cut(); });
      function end() { un(); if (o.sig) o.sig.removeEventListener('abort', cut); }
      if (o.sig) o.sig.addEventListener('abort', cut);
      return ask(ac.signal).then(function (x) { end(); return x; }, function (e) { end(); if (ac.signal.aborted && !lost()) { B.letGo++; return B.inCalm(ask, o); } throw e; });
    });
  };
  B.letGo = 0;   // how many files were let go of for a sound or a screen
  // the connection the browser names: true = a download must be asked for first (a mobile connection, or its "save data" is on). ORDER
  // KIDS15, R: a browser that names none (an iPhone's) may be on a mobile connection too, so there a download is asked for first as well. A change to such a connection stirs the page: what is on its way is let go of.
  B.netNamed = function () { return !!navigator.connection; };
  B.netAsks = function () { var c = navigator.connection; return !c || c.saveData === true || c.type === 'cellular'; };
  try { if (navigator.connection && navigator.connection.addEventListener) navigator.connection.addEventListener('change', function () { if (B.netAsks()) B.stir(); B.keepTick(); }); } catch (e) {}
  // the keeper and its lists for a download that begins by itself: on a device that keeps nothing they are brought in the calm first
  // (the script, the index, the parts' lists), so that B.offReady then finds them in the browser's own cache
  B.offCalm = function () {
    if (B.keptAny || (B.off && B.off.isReady())) return B.offReady();
    var hd = {}; hd['x-ezik-download'] = '1';
    return ['offline.js', 'offline-index.json', 'offline-hafiz.json'].reduce(function (p, f) { return p.then(function () { return B.inCalm(function (sig) { return fetch(B.BASE + f + '?v=' + B.V, { headers: hd, signal: sig }).then(function (r) { if (!r.ok) throw new Error('http'); return r.arrayBuffer(); }); }); }); }, Promise.resolve()).then(B.offReady);
  };
  // everything kept here came by itself and is not whole yet (a part on its way): Ezik's worker is registered when it is whole, never
  // before - its first install takes the line for its own files, and a child is listening
  B.lone = function () { var r = LS.get(B.KEY.off, null); return !!(r && r.lone); };
  B.stopVoice = function () { if (cur) { var c = cur; cur = null; c.done = true; voiced(); cancelAnimationFrame(c.raf); } if (audio) { try { audio.pause(); } catch (e) {} audio.onended = audio.onerror = audio.onplaying = null; } };

  // play(src) where src = { id, url, est } ; cb = { time(t,dur), end(ctl), missing(ctl), blocked(ctl), again: [ms, ms] }
  // cb.again (a story part gives it): a clip whose loading failed was never asked for again, and its part passed in silence. With
  // this list the clip is asked for again after each wait, counted from the failure before it, while this run is still the one
  // playing: never more askings than the list is long (two), and none once the run has ended or been stopped. Until the clip
  // comes the run goes on as it always did after a failed load (its time estimated, its words shown, no sound), and if every
  // asking fails it ends as it always did. When the clip comes it is played from its beginning and the run is the clip's again:
  // it ends when the clip has ended. The asking is made on the one element, so two voices never sound at once; while the child
  // holds the story nothing is asked for and nothing begins to sound: what was due is done when the story goes on.
  function play(src, cb) {
    B.stopVoice(); cb = cb || {};
    var waits = src.url && cb.again ? cb.again.slice(0, 2) : [], againT = 0, flying = false, held = false, owed = false;
    function quit() { clearTimeout(againT); againT = 0; owed = false; held = false; if (flying) { flying = false; try { audio.pause(); } catch (e) {} } }
    function again() {
      againT = 0; if (ctl.done || cur !== ctl || !ctl.sim) return;
      if (ctl.paused) { owed = true; return; }
      flying = true; alog('again', ctl.id, null, true);
      audio.muted = B.muted; audio.src = src.url;
      var p = audio.play(); if (p && p.catch) p.catch(function () {});
    }
    function failed() { flying = false; held = false; if (B.netDoubt) B.netDoubt(); if (!ctl.sim) simulate('load-error'); if (!ctl.done && cur === ctl && waits.length) againT = setTimeout(again, waits.shift()); }
    // KIDS11. A clip whose loading failed is looked for, once, among what a parent chose to keep (B.STORE). The worker answers a
    // stored clip by itself in the engines whose audio element asks it; in an engine whose element fetches its file past the
    // worker, and for the reciter's files (another host, which the worker leaves alone), the stored bytes are read here and
    // played from an object address on the same element. Found: the clip plays from its beginning and no failure is ever
    // shown. Not found: failed() runs as it always did. keeping: 0 not looked, 1 looking, 2 playing the stored bytes, 3 not there.
    // V1. A story's recitation (src.kept1st) is looked for in the store FIRST, before anything is asked: kept, it is played from its
    // stored bytes and the reciter's host is asked nothing; not kept, it is asked of the host as it always was (and, while the
    // network is down, the verse keeps its time in silence).
    var keeping = 0;
    function fromKept(blob) {
      keeping = 2; keptDrop(); keptUrl = URL.createObjectURL(blob); alog('kept', ctl.id);
      audio.muted = B.muted; audio.src = keptUrl;
      if (ctl.paused) return;   // the child holds the screen: resume() plays it
      var p = audio.play();
      if (p && p.catch) p.catch(function (e) {
        if (ctl.done || cur !== ctl || ctl.sim) return;
        if (e && e.name === 'NotAllowedError') { ctl.paused = true; ctl.blocked = true; alog('blocked', ctl.id); if (cb.blocked) cb.blocked(ctl); }
        else if (!e || e.name !== 'AbortError') failed();
      });
    }
    function lost() {
      if (keeping === 1) return;   // the second of the two signals of one failure (the error event and the refused play)
      if (keeping !== 0 || !B.keptAny || !src.url) return failed();
      keeping = 1;
      B.kept(src.url).then(function (blob) {
        if (ctl.done || cur !== ctl) return;
        if (!blob) { keeping = 3; return failed(); }
        fromKept(blob);
      });
    }
    function came() { flying = false; ctl.sim = false; ctl.missing = false; ctl.t = 0; ctl.dur = src.seconds || src.est || 3; alog('came', ctl.id); }
    var ctl = { id: src.id, paused: false, done: false, sim: false, missing: false, blocked: false, t: 0, dur: src.seconds || src.est || 3, acc: 0, t0: 0 };
    cur = ctl; B.stir();
    function finish() { if (ctl.done) return; ctl.done = true; voiced(); cancelAnimationFrame(ctl.raf); quit(); if (cur === ctl) cur = null; alog('ended', ctl.id, ctl.sim ? 'simulated' : null, ctl.sim); if (cb.time) cb.time(ctl.dur, ctl.dur); if (cb.end) cb.end(ctl); }
    function simulate(why) { if (ctl.sim || ctl.done) return; ctl.sim = true; ctl.missing = true; ctl.dur = src.est || 3; ctl.acc = 0; ctl.t0 = now(); alog('missing', ctl.id, why, true); if (cb.missing) cb.missing(ctl); }
    function tick() {
      if (ctl.done || cur !== ctl) return;
      if (!ctl.paused) {
        if (ctl.sim) { ctl.t = ctl.acc + (now() - ctl.t0) / 1000; if (ctl.t >= ctl.dur) return finish(); }
        else { ctl.t = audio.currentTime || 0; if (isFinite(audio.duration) && audio.duration > 0) ctl.dur = audio.duration; }
        if (cb.time) cb.time(ctl.t, ctl.dur);
      }
      ctl.raf = requestAnimationFrame(tick);
    }
    ctl.pause = function () { if (ctl.done || ctl.paused) return; ctl.paused = true; if (ctl.sim) { ctl.acc = ctl.t; if (flying) { flying = false; held = true; try { audio.pause(); } catch (e) {} } } else { try { audio.pause(); } catch (e) {} } alog('pause', ctl.id); };
    ctl.resume = function () {
      if (ctl.done || !ctl.paused) return; ctl.paused = false; ctl.blocked = false; B.stir();
      if (ctl.sim) { ctl.t0 = now(); if (held) { held = false; flying = true; var q = audio.play(); if (q && q.catch) q.catch(function () {}); } else if (owed) { owed = false; again(); } }
      else { var p = audio.play(); if (p && p.catch) p.catch(function () { simulate('play-rejected'); }); }
      alog('resume', ctl.id);
    };
    ctl.stop = function () { if (ctl.done) return; ctl.done = true; cancelAnimationFrame(ctl.raf); quit(); if (cur === ctl) { cur = null; if (!ctl.sim) { try { audio.pause(); } catch (e) {} } } alog('stop', ctl.id); };
    if (!src.url && !src.blob) simulate('no-file');
    else {
      audio.muted = B.muted;
      audio.onended = function () { if (cur === ctl) finish(); };
      audio.onerror = function () { if (cur === ctl) lost(); };
      audio.onplaying = function () { if (cur === ctl) { if (ctl.sim && flying) came(); alog('playing', ctl.id); } };
      var ask = function () {
        audio.src = src.url; keptDrop();
        if (ctl.paused) return;   // held while the store was looked in: resume() plays it
        var p = audio.play();
        if (p && p.catch) p.catch(function (e) {
          if (ctl.done || cur !== ctl || ctl.sim) return;
          if (e && e.name === 'NotAllowedError') { ctl.paused = true; ctl.blocked = true; alog('blocked', ctl.id); if (cb.blocked) cb.blocked(ctl); }
          else if (!e || e.name !== 'AbortError') { if (keeping === 1 || keeping === 2) return; if (keeping === 0 && B.keptAny) return lost(); simulate('play-error'); }
        });
      };
      if (src.blob) fromKept(src.blob);   // ORDER KIDS16, N1: the bytes are in hand; nothing is asked, and a sound that cannot be played is told as missing
      else if (src.kept1st && B.keptAny) {
        keeping = 1;
        B.kept(src.url).then(function (blob) {
          if (ctl.done || cur !== ctl) return;
          if (blob) return fromKept(blob);
          keeping = 3; if (B.netDown) simulate('no-file'); else ask();
        });
      } else ask();
    }
    ctl.raf = requestAnimationFrame(tick);
    return ctl;
  }
  B.say = function (clipId, est, cb) { var c = B.clip(clipId), b = (cb && cb.blob) || null; return play({ id: clipId, url: b ? null : c && c.url, blob: b, seconds: c && c.seconds, est: est }, cb); };
  // a clip read against its words: the marker follows the clip's real pauses when they are known
  // cb = { frac(f, t, dur), end, missing, blocked }
  B.sayNar = function (clipId, nar, cb) {
    cb = cb || {}; nar.warp(B.clipMarks(clipId)); B.lastNar = nar;
    var ctl = B.say(clipId, nar.seconds(), {
      time: function (t, d) { var f = (nar.anch && ctl && !ctl.sim) ? (t >= d ? 1 : nar.fracAt(t)) : (d ? t / d : 0); nar.set(f); if (cb.frac) cb.frac(f, t, d); },
      end: cb.end, missing: cb.missing, blocked: cb.blocked, again: cb.again, blob: cb.blob
    });
    return ctl;
  };
  // the app's reciter, verse after verse; cb = { ayah(i), time, end, missing, base }
  // cb.base: another folder of the same host to try first; a verse whose file does not load there is read by the app's reciter instead
  // cb.lead: { surah, ayah, on(), off() } one verse read once before the list (the basmala before a surah's first verse), from the
  // same folder with the same fallback; it is not one of the verses: cb.ayah is not called for it, and a lead that cannot be loaded is passed over
  // the line under a verse: the reciter's name, or the words placed while the network is down (the recitation needs it)
  // held: this card's recitation is kept on the device (V1), so the card is as it is with the network on
  B.reciterLine = function (cls, held) { var down = B.netDown && !held; return B.h('span', { class: 'src-line' + (cls ? ' ' + cls : '') + (down ? ' need' : ''), 'data-net': down ? 'down' : 'up' }, B.icon(down ? 'nonet' : 'sound'), B.h('span', { text: B.t(down ? 'offline.verse.needNet' : 'prayer.reciter') })); };
  // cb.kept (V1, a story's verse card and end verse): a verse whose file is kept on the device is played from there
  function p3(n) { return ('00' + n).slice(-3); }
  // are the reciter's files of these verses all kept on this device (known once the keeper has read the store)
  B.reciteHeld = function (surah, from, to) {
    if (!B.keptAny || !B.off || !B.off.isReady()) return false;
    for (var a = from; a <= to; a++) if (!B.off.holds(B.RECITER + p3(surah) + p3(a) + '.mp3')) return false;
    return true;
  };
  // ORDER KIDS16, C2: cb.gap(ms), when it is given, is told how long a reading took and answers the silence that stands before the next one. That silence
  // is part of the reading: a pause holds it, a resume goes on with what was left of it, a stop ends it. After the last reading there is none.
  B.recite = function (surah, ayahs, cb) {
    cb = cb || {}; var i = -1, ctl = { done: false, inner: null, paused: false }, lead = cb.lead || null, led = false, gap = null;
    function gapGo() { gap.at = now(); gap.tm = setTimeout(function () { gap = null; next(); }, gap.left); }
    function after(c) {   // a reading has ended
      if (ctl.done || !cb.gap || i >= ayahs.length - 1) return next();
      var own = c && !c.sim && audio && isFinite(audio.duration) && audio.duration > 0 ? audio.duration : (cb.est ? cb.est(i) : 8);
      gap = { left: cb.gap(own * 1000), at: 0, tm: 0 }; ctl.gaps = (ctl.gaps || []).concat(Math.round(gap.left)); if (!ctl.paused) gapGo();
    }
    function leadOff() { if (ctl.lead) { ctl.lead = false; if (lead.off) lead.off(); } }
    function next() {
      if (ctl.done) return;
      if (lead && !led) { led = true; ctl.lead = true; if (lead.on) lead.on(); one(cb.base || B.RECITER, lead); return; }
      leadOff(); i++;
      if (i >= ayahs.length) { ctl.done = true; if (cb.end) cb.end(ctl); return; }
      if (cb.ayah) cb.ayah(i);
      one(cb.base || B.RECITER);
    }
    function one(base, L) {
      var su = L ? L.surah : surah, a = L ? L.ayah : ayahs[i];
      // KIDS11: while the network is down a recitation that is not kept (another host's) is not asked for: the verse keeps its time in
      // silence. V1: a story's recitation may be kept; the player looks in the store first (kept1st), with the network or without.
      // ORDER KIDS14, H5: the memorizer's two folders the same way (a part keeps both; the teacher's file first, then the reciter's, as ever).
      var K = !!cb.kept && B.keptAny;
      ctl.inner = play({ id: 'quran.' + su + '.' + a, url: (B.netDown && !K) ? null : base + p3(su) + p3(a) + '.mp3', kept1st: K, est: L ? 6 : (cb.est ? cb.est(i) : 8) }, {
        time: L ? null : cb.time, end: L ? next : after,
        missing: function (c) {
          if (base !== B.RECITER && !ctl.done) { c.stop(); ctl.fell = (ctl.fell || 0) + 1; one(B.RECITER, L); return; }
          if (L) { c.stop(); if (!ctl.done) next(); return; }
          ctl.missing = true; if (cb.missing) cb.missing(c);
        },
        blocked: function (c) { ctl.paused = true; if (cb.blocked) cb.blocked(c); }
      });
      if (ctl.paused && !ctl.inner.blocked) ctl.inner.pause();
    }
    ctl.pause = function () { if (gap) { if (!ctl.paused) { clearTimeout(gap.tm); gap.left = Math.max(0, gap.left - (now() - gap.at)); } ctl.paused = true; return; } ctl.paused = true; if (ctl.inner) ctl.inner.pause(); };
    ctl.resume = function () { if (gap) { if (ctl.paused) { ctl.paused = false; gapGo(); } return; } ctl.paused = false; if (ctl.inner) ctl.inner.resume(); };
    ctl.stop = function () { if (ctl.done) return; ctl.done = true; if (gap) { clearTimeout(gap.tm); gap = null; } leadOff(); if (ctl.inner) ctl.inner.stop(); };
    next(); return ctl;
  };

  // ---------- plain sound effects: filtered noise only ----------
  B.sfx = (function () {
    var ctx = null, master = null, noise = null, amb = null, ambName = null;
    function ensure() {
      if (ctx) return true;
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      try { ctx = new AC(); } catch (e) { return false; }
      master = ctx.createGain(); master.gain.value = B.muted ? 0 : 1; master.connect(ctx.destination);
      var len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0), i, last = 0;
      for (i = 0; i < len; i++) { var w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; d[i] = last * 2.6 + w * 0.12; }   // soft brown-ish noise
      noise = buf; return true;
    }
    function src() { var s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; return s; }
    function layer(type, freq, q, gain, lfoHz, lfoDepth) {
      var s = src(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = gain; s.connect(f); f.connect(g);
      var nodes = [s, f, g];
      if (lfoHz) { var l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = lfoHz; lg.gain.value = gain * lfoDepth; l.connect(lg); lg.connect(g.gain); l.start(); nodes.push(l, lg); }   // a slow swell, far below hearing: not a tone
      s.start(); return { out: g, nodes: nodes };
    }
    var recipes = {
      'sea-calm': [['lowpass', 420, 0.4, 0.05, 0.13, 0.7]],
      'day-wind': [['bandpass', 520, 0.6, 0.035, 0.09, 0.8]],
      'day-calm': [['bandpass', 640, 0.5, 0.022, 0.07, 0.7]],
      'harbour': [['lowpass', 520, 0.4, 0.045, 0.16, 0.7], ['bandpass', 900, 0.7, 0.012, 0.31, 0.9]],
      'storm': [['lowpass', 380, 0.5, 0.075, 0.21, 0.6], ['highpass', 2600, 0.3, 0.018, 0, 0], ['bandpass', 300, 1.1, 0.05, 0.08, 0.9]],
      'deep': [['lowpass', 150, 0.7, 0.085, 0.07, 0.5]],
      'deep-quiet': [['lowpass', 110, 0.7, 0.05, 0.05, 0.5]],
      'shore-dawn': [['lowpass', 620, 0.4, 0.045, 0.11, 0.85]]
    };
    function stopAmb() { if (!amb) return; var a = amb; amb = null; ambName = null; try { a.bus.gain.cancelScheduledValues(ctx.currentTime); a.bus.gain.setTargetAtTime(0, ctx.currentTime, 0.25); } catch (e) {} setTimeout(function () { a.layers.forEach(function (L) { L.nodes.forEach(function (n) { try { if (n.stop) n.stop(); n.disconnect(); } catch (e) {} }); }); try { a.bus.disconnect(); } catch (e) {} }, 1200); }
    return {
      unlock: function () { if (!ensure()) return; if (ctx.state === 'suspended') ctx.resume().catch(function () {}); },
      sync: function () { if (master) master.gain.value = B.muted ? 0 : 1; },
      // one short burst of filtered noise: type, centre, Q, peak gain, attack s, decay s
      hit: function (type, freq, q, gain, att, dec) {
        if (B.muted || !ensure() || ctx.state !== 'running') return;
        var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
        s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + att + dec);
        s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 1.5, att + dec + 0.05);
      },
      pop: function () { this.hit('lowpass', 520, 0.7, 0.3, 0.004, 0.11); },                 // a soft pop
      wood: function () { this.hit('bandpass', 330, 2.2, 0.42, 0.002, 0.09); },             // one damped knock
      paper: function () { this.hit('highpass', 2400, 0.5, 0.07, 0.03, 0.22); },            // a sheet moving
      leaves: function () { this.hit('bandpass', 3200, 0.6, 0.06, 0.08, 0.5); },            // a brush of leaves
      water: function () { this.hit('bandpass', 900, 1.4, 0.16, 0.01, 0.2); },              // a drop
      tap: function () {
        if (B.muted || !ensure() || ctx.state !== 'running') return;
        var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
        s.buffer = noise; f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.8;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
        s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 1.5, 0.09);
      },
      knows: function (name) { return !!recipes[name]; },
      amb: function (name) {
        if (name === ambName) return; stopAmb(); if (!name || !recipes[name] || !ensure()) return;
        var bus = ctx.createGain(); bus.gain.value = 0; bus.connect(master); bus.gain.setTargetAtTime(1, ctx.currentTime, 0.8);
        amb = { bus: bus, layers: recipes[name].map(function (r) { var L = layer.apply(null, r); L.out.connect(bus); return L; }) }; ambName = name;
      },
      stop: stopAmb,
      hush: function (on) { if (ctx) { if (on) ctx.suspend().catch(function () {}); else if (document.visibilityState === 'visible') ctx.resume().catch(function () {}); } },
      state: function () { return { ctx: ctx ? ctx.state : 'none', amb: ambName, muted: B.muted }; }
    };
  })();

  // ---------- the reading marker ----------
  var MARKS = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
  function weightOf(word) {
    var base = word.replace(MARKS, '').replace(/[^\u0621-\u064A\u0671-\u06D3A-Za-z0-9\u0660-\u0669\uFDF0-\uFDFF]/g, '').length;
    var w = base;
    if (/[\u060C,\u061B;]/.test(word)) w += 3;
    if (/[.!?\u061F:\u2026]/.test(word)) w += 6;
    return w;
  }
  // Builds word spans inside `el` for `text` without changing a single character: el.textContent === text afterwards.
  // spoken(i, len) says whether character i belongs to what the voice reads (for a dhikr: only what stands inside its brackets).
  function buildWords(el, text, opts) {
    opts = opts || {}; el.textContent = '';
    var units = [], re = /(\s+)|([^\s]+)/g, m, sent = null, cl = null, fresh = true;
    function open() { sent = h('span', { class: 's' }); el.appendChild(sent); cl = null; fresh = true; }
    open();
    while ((m = re.exec(text))) {
      if (m[1]) { (opts.clauses && fresh ? sent : (cl || sent)).appendChild(document.createTextNode(m[1])); continue; }
      var word = m[2], w = h('span', { class: 'w', text: word });
      // opts.clauses: each run up to a comma is its own line (a block inside the sentence); the characters do not change
      if (opts.clauses && fresh) { cl = h('span', { class: 'cl' }); sent.appendChild(cl); fresh = false; }
      (cl || sent).appendChild(w);
      units.push({ el: w, sent: sent, w: weightOf(word) });
      if (opts.clauses && /\u060C$/.test(word)) fresh = true;
      if (re.lastIndex < text.length && (opts.phrases ? /[\u060C\u061B.!?\u061F:\u2026]$/.test(word) : (!opts.oneSentence && /[.!?\u061F:\u2026]$/.test(word)))) open();
    }
    return units;
  }
  // A narration: blocks on the screen, and the order in which the voice goes through them (a block may be spoken more than once).
  B.Narration = function () { this.blocks = []; this.line = []; this.total = 0; this.cum = []; };
  B.Narration.prototype.block = function (el, text, opts) { var b = { el: el, text: text, units: buildWords(el, text, opts), passes: 0, dots: (opts && opts.dots) || null }; this.blocks.push(b); return b; };
  // words the voice says that are not on the screen (a lead-in between two slices): they take their time, they mark nothing
  B.Narration.prototype.silent = function (text) { var b = this.block(document.createElement('p'), text); this.speak(b); return b; };
  B.Narration.prototype.speak = function (b) { var self = this, pass = b.passes++; b.units.forEach(function (u, i) { self.line.push({ b: b, i: i, pass: pass, w: u.w }); }); };
  B.Narration.prototype.seal = function () { var t = 0, c = []; this.line.forEach(function (x) { t += x.w; c.push(t); }); this.total = t; this.cum = c; this.at = -2; return this; };
  B.Narration.prototype.seconds = function () { return Math.max(2.4, this.total * 0.085 + 0.6); };
  // index of the first unit of sentence k (in spoken order), for cues
  B.Narration.prototype.sentenceStarts = function () { var out = [], last = null; var self = this; this.line.forEach(function (x, i) { var s = x.b.units[x.i].sent; if (s !== last) { out.push(i ? self.cum[i - 1] / (self.total || 1) : 0); last = s; } }); return out; };
  B.Narration.prototype.set = function (frac) {
    var n = this.line.length; if (!n) return -1;
    var target = Math.max(0, Math.min(1, frac)) * this.total, lo = 0, hi = n - 1;
    while (lo < hi) { var mid = (lo + hi) >> 1; if (this.cum[mid] < target) lo = mid + 1; else hi = mid; }
    var idx = frac <= 0 ? -1 : (frac >= 1 ? n : lo);
    if (idx === this.at) return idx; this.at = idx;
    var curUnit = idx >= 0 && idx < n ? this.line[idx] : null, nowSent = curUnit ? curUnit.b.units[curUnit.i].sent : null;
    this.blocks.forEach(function (b) {
      var upTo = -1, k;
      if (idx >= n) upTo = b.passes ? b.units.length - 1 : -1;
      else if (idx >= 0) { for (k = idx; k >= 0; k--) if (this.line[k].b === b) { upTo = this.line[k].i; break; } }
      b.units.forEach(function (u, i) { var said = i <= upTo; if (u.said !== said) { u.said = said; u.el.classList.toggle('said', said); } });
      if (b.dots && b.dots.fill) { var pf = 0, bn = b.units.length; if (idx >= n) pf = b.passes ? 1 : 0; else if (idx >= 0) { for (k = idx; k >= 0; k--) if (this.line[k].b === b) { pf = (this.line[k].i + 1) / bn; break; } } b.dots.fill(pf); }
      var seen = [];
      b.units.forEach(function (u) { if (seen.indexOf(u.sent) < 0) { seen.push(u.sent); u.sent.classList.toggle('now', u.sent === nowSent); } });
    }, this);
    return idx;
  };
  // Real pauses: each sentence boundary is tied to the pause of the clip that falls where the words say it should, so the
  // marker cannot drift further than one sentence. Without marks the marker runs in proportion to the letters.
  // every place the voice may breathe: a sentence's end, a repeat of a dhikr, and a comma, colon or full stop inside a sentence
  B.Narration.prototype.breaks = function () {
    var out = [], self = this, n = this.line.length;
    this.line.forEach(function (x, i) {
      if (i >= n - 1 || !x.w) return;
      var u = x.b.units[x.i], nx = self.line[i + 1], end = nx.b !== x.b || nx.pass !== x.pass || nx.b.units[nx.i].sent !== u.sent;
      if (end || /[\u060C\u061B\u061F:.!)]\s*$/.test(u.el.textContent)) { var f = self.cum[i] / (self.total || 1); if (f > 0 && f < 1 && out[out.length - 1] !== f) out.push(f); }
    });
    return out;
  };
  // ties boundaries (fractions inside f0..f1) to pauses (inside t0..t1), in order, each to the pause nearest to where the
  // letters say it falls, measured in voiced time; a boundary with no pause in reach stays untied
  function tie(fr, f0, f1, t0, t1, P, tolMax) {
    var n = fr.length, m = P.length, k, j, none = fr.map(function () { return null; }); if (!n || !m) return none;
    var gone = 0, u = P.map(function (p) { var x = p[0] - t0 - gone; gone += p[1] - p[0]; return x; }), V = Math.max(0.1, t1 - t0 - gone), tol = Math.max(0.6, Math.min(tolMax, V * 0.16)), SKIP = tol * 0.75, f = [], from = [];
    for (k = 0; k <= n; k++) { f.push([]); from.push([]); for (j = 0; j <= m; j++) { f[k].push(Infinity); from[k].push(null); } }
    for (j = 0; j <= m; j++) f[0][j] = 0;
    for (k = 0; k < n; k++) for (j = 0; j <= m; j++) {
      var base = f[k][j]; if (base === Infinity) continue;
      if (base + SKIP < f[k + 1][j]) { f[k + 1][j] = base + SKIP; from[k + 1][j] = [j, -1]; }
      for (var q = j; q < m; q++) { var dv = Math.abs((fr[k] - f0) / (f1 - f0) * V - u[q]); if (dv > tol) continue; var c = base + dv - 0.5 * Math.min(0.8, P[q][1] - P[q][0]); if (c < f[k + 1][q + 1]) { f[k + 1][q + 1] = c; from[k + 1][q + 1] = [j, q]; } }
    }
    var bj = 0; for (j = 1; j <= m; j++) if (f[n][j] < f[n][bj]) bj = j;
    for (k = n, j = bj; k > 0; k--) { var fr2 = from[k][j]; if (!fr2) break; if (fr2[1] >= 0) none[k - 1] = P[fr2[1]]; j = fr2[0]; }
    return none;
  }
  // Real pauses: first each sentence's end is tied to its pause in the clip, then the commas between two tied ends, so
  // the marker cannot drift further than one phrase. Without marks the marker runs in proportion to the letters.
  B.Narration.prototype.warp = function (mk) {
    this.anch = null; if (!mk || !mk.d) return this;
    var P = mk.p || [], s0 = mk.s0 || 0, s1 = mk.s1 || mk.d, sb = this.sentenceStarts().slice(1), all = this.breaks(), A = [{ a: s0, b: s0, f: 0 }], i;
    tie(sb, 0, 1, s0, s1, P, 4).forEach(function (p, k) { if (p) A.push({ a: p[0], b: p[1], f: sb[k] }); });
    A.push({ a: s1, b: s1, f: 1 });
    var more = [];
    for (i = 1; i < A.length; i++) {
      var L = A[i - 1], R = A[i], fr = all.filter(function (x) { return x > L.f + 1e-9 && x < R.f - 1e-9; }), Pin = P.filter(function (p) { return p[0] > L.b - 1e-9 && p[1] < R.a + 1e-9 && p !== undefined && !(p[0] === L.a && p[1] === L.b) && !(p[0] === R.a && p[1] === R.b); });
      tie(fr, L.f, R.f, L.b, R.a, Pin, 1.2).forEach(function (p, k) { if (p) more.push({ a: p[0], b: p[1], f: fr[k] }); });
    }
    A = A.concat(more).sort(function (x, y) { return x.a - y.a; });
    var out = []; A.forEach(function (x) { out.push([x.a, x.f]); if (x.b > x.a) out.push([x.b, x.f]); });
    this.anch = out; this.tied = A.length - 2; return this;
  };
  B.Narration.prototype.fracAt = function (t) {
    var a = this.anch, i; if (!a) return 0;
    if (t <= a[0][0]) return t <= 0 ? 0 : 1e-6; if (t >= a[a.length - 1][0]) return 1;
    for (i = 1; i < a.length; i++) if (t <= a[i][0]) { var w = a[i][0] - a[i - 1][0]; return Math.max(1e-6, w > 0 ? a[i - 1][1] + (a[i][1] - a[i - 1][1]) * (t - a[i - 1][0]) / w : a[i][1]); }
    return 1;
  };
  B.Narration.prototype.all = function () { this.at = -2; this.set(1); };
  B.Narration.prototype.none = function () { this.at = -2; this.set(0); };
  B.Narration.prototype.rest = function () { this.at = -2; this.set(0); this.blocks.forEach(function (b) { b.units.forEach(function (u) { u.sent.classList.remove('now'); }); }); };

  // ---------- pages of reading: long text is shown a page at a time, never scrolled under the child's eyes ----------
  // box: a fixed-height window; inner: the text inside it. A page is a run of whole lines. The page changes only
  // between lines, when the voice (or a tap) moves on.
  B.Pager = function (box, inner) { this.box = box; this.inner = inner; this.pages = [{ top: 0, bottom: 0 }]; this.cur = 0; this.items = []; inner.style.willChange = 'transform'; };
  B.Pager.prototype.layout = function () {
    var H = this.box.clientHeight, ir = this.inner.getBoundingClientRect(), els = this.inner.querySelectorAll('.w, .pg'), lines = [], i, pad = 6;
    this.items = []; clearTimeout(this.tm); this.inner.style.opacity = '1';
    for (i = 0; i < els.length; i++) {
     var rs = els[i].getClientRects(), ri, firstLine = null;
     for (ri = 0; ri < rs.length; ri++) {
      var r = rs[ri]; if (!r.height || !r.width) continue;
      var top = r.top - ir.top, bottom = r.bottom - ir.top, last = lines[lines.length - 1];
      if (last && top < last.bottom - (bottom - top) * 0.6) { last.top = Math.min(last.top, top); last.bottom = Math.max(last.bottom, bottom); } else { last = { top: top, bottom: bottom, key: els[i].closest ? els[i].closest('.cl, .pgk') : null }; lines.push(last); }
      if (!firstLine) firstLine = last;
     }
     if (firstLine) this.items.push({ el: els[i], line: firstLine });
    }
    // lines that belong to one clause of a dhikr, or to one part of a step, stay together on a page when they fit
    var chunks = [], lastKey = null;
    lines.forEach(function (ln) { var key = ln.key || ln; if (!chunks.length || key !== lastKey) chunks.push([]); chunks[chunks.length - 1].push(ln); lastKey = key; });
    var groups = [], cur = null;
    function fits(first, lastL) { return lastL.bottom - first.top + 2 * pad <= H; }
    chunks.forEach(function (ch) {
      if (cur && fits(cur[0], ch[ch.length - 1])) { ch.forEach(function (ln) { cur.push(ln); }); return; }
      if (fits(ch[0], ch[ch.length - 1])) { cur = ch.slice(); groups.push(cur); return; }
      ch.forEach(function (ln) { if (!cur || !fits(cur[0], ln)) { cur = [ln]; groups.push(cur); } else cur.push(ln); });
    });
    groups.forEach(function (g, k) { g.forEach(function (ln) { ln.page = k; }); });
    // a page is cut half-way between its last line and the next page's first line, so no sliver of a neighbour shows
    var pages = groups.map(function (g, k) {
      var first = g[0], lastL = g[g.length - 1], prev = k ? groups[k - 1][groups[k - 1].length - 1] : null, next = k < groups.length - 1 ? groups[k + 1][0] : null;
      return { top: prev ? (prev.bottom + first.top) / 2 : first.top - pad, bottom: next ? (lastL.bottom + next.top) / 2 : lastL.bottom + pad };
    });
    if (!pages.length) pages.push({ top: 0, bottom: 0 });
    this.lines = lines; this.pages = pages; this.H = H; if (this.cur >= pages.length) this.cur = pages.length - 1; this.show(this.cur, true);
    return pages.length;
  };
  B.Pager.prototype.show = function (k, now) {
    k = Math.max(0, Math.min(this.pages.length - 1, k)); var p = this.pages[k], h = p.bottom - p.top, off = Math.max(0, (this.H - h) / 2), self = this, changed = k !== this.cur;
    this.cur = k; clearTimeout(this.tm);
    function place() { self.inner.style.transform = 'translateY(' + Math.round(off - p.top) + 'px)'; self.box.style.clipPath = 'inset(' + Math.max(0, Math.floor(off)) + 'px 0 ' + Math.max(0, Math.floor(self.H - off - h)) + 'px 0)'; }
    if (now || !changed) { this.inner.style.opacity = '1'; place(); return; }
    this.inner.style.opacity = '0';
    this.tm = setTimeout(function () { place(); self.inner.style.opacity = '1'; }, 260);
    if (this.onpage) this.onpage(k);
  };
  B.Pager.prototype.pageOf = function (el) { for (var i = 0; i < this.items.length; i++) if (this.items[i].el === el) return this.items[i].line.page; return -1; };
  B.Pager.prototype.follow = function (el) { if (!el) return; var k = this.pageOf(el); if (k >= 0 && k !== this.cur) this.show(k); };
  // the word the voice is on, for a pager to follow
  B.Narration.prototype.currentEl = function () { var n = this.line.length, i = this.at; if (i == null || i < 0) i = 0; if (i >= n) i = n - 1; var x = this.line[i]; return x ? x.b.units[x.i].el : null; };

  // ---------- screens and the phone's back ----------
  var stage = null, live = null, liveName = null, sheetEl = null, sheetOpen = false, sheetClosing = false, afterSheet = null, iris = null, showTok = 0;
  B.screens = {};
  // a section opens from its fruit and closes back into it: the home screen says where each fruit hangs (px inside #app)
  B.fruitAt = {};
  var ROOTS = { hafiz: 1, adhkar: 1, prayer: 1, stories: 1, games: 1, garden: 1, salah: 1, durus: 1, asma: 1, lesson: 1, seerah: 1 };
  var OPENING = { asma: 'sec.asma', adhkar: 'sec.adhkar', salah: 'sec.prayer', durus: 'sec.durus', games: 'sec.games', garden: 'sec.garden', yawmi: 'sec.yawmi' };   // KIDS11: a section's opening screen, and its piece
  function mount(name, params, inst) {
    if (!B.screens[name]) name = 'home';
    var g = B.gate(name, params); if (g) { name = g; params = null; }
    if (NEEDS_ADD[name] && !B.ADD) { name = 'home'; params = null; }   // the additions' file did not arrive: the home, never a dead screen
    B.stopVoice(); B.sfx.stop(); B.lineStop(true);
    var old = live;
    if (old) { old.el.classList.remove('on'); old.el.classList.add('off'); if (inst) old.el.classList.add('inst'); if (old.leave) { try { old.leave(); } catch (e) {} } setTimeout(function () { if (old.el.parentNode) old.el.parentNode.removeChild(old.el); B.kmarkSweep(); }, inst ? 30 : 460); }
    var s = B.screens[name](params || {});
    if (OPENING[name]) { var ttl = s.el.querySelector('.bar .pill'), km = ttl && B.kmark(OPENING[name]); if (km) ttl.parentNode.insertBefore(km, ttl.nextSibling); }   // KIDS11: the child's mark beside the section's title
    s.el.classList.add('scr', 'scr-' + name); s.el.setAttribute('data-scr', name); if (inst) s.el.classList.add('inst');
    stage.appendChild(s.el); live = s; liveName = name;
    document.getElementById('app').setAttribute('data-screen', name);
    void s.el.offsetWidth; s.el.classList.add('on');
    if (inst) setTimeout(function () { s.el.classList.remove('inst'); }, 60);
    if (s.enter) s.enter();
    B.wakeCheck();
  }
  // the circle that grows out of a fruit (open) or closes into it (close); with reduced motion the screens only fade
  function irisRun(at, open, swap) {
    if (!at || !iris || B.reduced()) { swap(false); return; }
    var c = Math.round(at.x) + 'px ' + Math.round(at.y) + 'px', big = 'circle(150% at ' + c + ')', small = 'circle(0px at ' + c + ')';
    iris.style.transition = 'none'; iris.style.background = at.color; iris.hidden = false;
    if (open) {
      iris.style.opacity = '1'; iris.style.clipPath = iris.style.webkitClipPath = small; void iris.offsetWidth;
      iris.style.transition = 'clip-path .42s cubic-bezier(.5,0,.3,1), -webkit-clip-path .42s cubic-bezier(.5,0,.3,1)'; iris.style.clipPath = iris.style.webkitClipPath = big;
      setTimeout(function () { swap(true); iris.style.transition = 'opacity .24s ease'; iris.style.opacity = '0'; setTimeout(function () { iris.hidden = true; }, 260); }, 440);
    } else {
      iris.style.clipPath = iris.style.webkitClipPath = big; iris.style.opacity = '0'; void iris.offsetWidth;
      iris.style.transition = 'opacity .2s ease'; iris.style.opacity = '1';
      setTimeout(function () { swap(true); iris.style.transition = 'clip-path .42s cubic-bezier(.5,0,.3,1), -webkit-clip-path .42s cubic-bezier(.5,0,.3,1)'; iris.style.clipPath = iris.style.webkitClipPath = small; setTimeout(function () { iris.hidden = true; }, 450); }, 215);
    }
  }
  // a section's code is fetched when the section is first opened (or a little after the home is drawn), never before the first screen
  B.FILES = { prayer: ['rig', 'prayer'], hafiz: ['quiz', 'hafiz'], juz: ['quiz', 'hafiz'], learn: ['quiz', 'hafiz'], test: ['quiz', 'hafiz'], adhkar: ['adhkar'], daily: ['adhkar'], chapter: ['adhkar'], door: ['adhkar'],
    stories: ['story'], story: ['story'], games: ['games'], game: ['quiz', 'hafiz', 'color-pages', 'games'], garden: ['garden'], parents: ['parents'], timeup: ['parents'],
    salah: ['lessons'], durus: ['lessons'], lesson: ['lessons'], asma: ['more'], ism: ['more'], yawmi: ['more'], sources: ['more'], alesson: ['agames', 'alesson'],
    seerah: ['seerah'], sira: ['story', 'seerah'],   // ORDER KIDS18: the road, and a story of it in the stories' own player
    offline: ['offline'] };   // KIDS11: the keeper of what is kept on the device; fetched only when it is needed
  var NEEDS_ADD = { salah: 1, durus: 1, lesson: 1, asma: 1, ism: 1, yawmi: 1, sources: 1, alesson: 1 };
  var loaded = {};
  B.need = function (name) {
    return Promise.all((B.FILES[name] || []).map(function (f) {
      if (!loaded[f]) loaded[f] = new Promise(function (res, rej) { var s = document.createElement('script'); s.src = B.BASE + f + '.js?v=' + B.V; s.onload = function () { res(); }; s.onerror = function () { loaded[f] = null; rej(new Error('script ' + f)); }; document.head.appendChild(s); });
      return loaded[f];
    }).concat(NEEDS_ADD[name] ? [B.add()] : []).concat(name === 'alesson' ? [B.alessons().catch(function () { return null; })] : name === 'seerah' || name === 'sira' || (name === 'sources' && B.has('seerah')) ? [B.seerah().catch(function () { return null; })] : []));   // KIDS13: a Name's lesson needs the lessons' file; without it the screen steps back
  };
  function show(name, params, fromPop, opt) {
    B.stir(OPENS);   // ORDER KIDS14, H4
    var tok = ++showTok, at = null, open = true, ready = B.need(B.gate(name, params) || name).catch(function () {});
    if (opt && opt.iris) at = opt.iris;
    else if (fromPop && name === 'home' && ROOTS[liveName] && B.fruitAt[liveName]) { at = B.fruitAt[liveName]; open = false; }
    if (at) irisRun(at, open, function (inst) { ready.then(function () { if (tok === showTok) mount(name, params, inst); }); });
    else ready.then(function () { if (tok === showTok) mount(name, params); });
  }
  B.go = function (name, params, opt) {
    if (sheetOpen) { closeSheet(false, function () { B.go(name, params, opt); }); return; }
    // KIDS11: no network and this screen's piece is not kept: the line placed, at once, and the screen stays where it is
    if (B.netDown && !B.keepKnown()) { B.keptReady.then(function (x) { return x ? B.offReady() : null; }).then(function () { B.keptSettled = true; B.go(name, params, opt); }, function () { B.note(B.t('offline.needNet')); }); return; }
    if (B.shut(name, params)) { B.note(B.shutWords(name)); B.netProbe(); return; }
    var st = { k: name, p: params || null };
    if (opt && opt.replace) history.replaceState(st, ''); else history.pushState(st, '');
    show(name, params, false, opt);
  };
  // A step back the child asked for (the section's own back button) is marked, so it is never mistaken for one the browser
  // made by itself. A live screen may name a test (B.holdPop): when it says a step back was not asked for - the browser
  // turning a sideways drag into its own 'back' - the section steps forward again at once and the screen never leaves.
  var askedPop = false, popHold = null, popSkip = 0, popSkipT = null;
  B.heldPops = [];
  B.holdPop = function (fn) { popHold = fn || null; };
  B.back = function () { askedPop = true; history.back(); };
  B.backBy = function (n) { askedPop = true; history.go(-Math.max(1, n | 0)); };   // KIDS13: a Name's lesson steps back over the Name's card to the Names
  // go back one step, then show another screen in that step's place (changing the child from the home)
  var afterPop = null;
  B.backThen = function (name, params) { afterPop = { k: name, p: params || null }; history.back(); };
  B.current = function () { return liveName; };
  B.live = function () { return live; };
  window.addEventListener('popstate', function (e) {
    var asked = askedPop; askedPop = false;
    if (popSkip) { popSkip = 0; clearTimeout(popSkipT); return; }   // the step forward that undid a step nobody asked for
    if (!asked && popHold && !sheetOpen && !sheetClosing && !afterPop) {
      var why = null; try { why = popHold(e); } catch (x) {}
      if (why) { B.heldPops.push(why); popSkip = 1; clearTimeout(popSkipT); popSkipT = setTimeout(function () { popSkip = 0; }, 1500); history.forward(); return; }
    }
    if (sheetClosing) { sheetClosing = false; var f = afterSheet; afterSheet = null; if (f) f(); return; }
    if (sheetOpen) { var af = sheetEl._after; sheetEl._after = null; closeSheet(true); if (e.state && e.state.k === liveName && !e.state.sheet) { if (af) af(); return; } }
    if (afterPop) { var ap = afterPop; afterPop = null; history.replaceState(ap, ''); show(ap.k, ap.p, true); return; }
    var st = e.state;
    if (!st || !st.k) { show(B.child() ? 'home' : 'entry', null, true); return; }
    if (st.sheet) { history.back(); return; }   // a sheet's own step with no sheet open: step over it
    if ((st.k === 'entry' && B.child() && !(st.p && st.p.change)) || (st.k !== 'entry' && !B.child())) { show(B.child() ? 'home' : 'entry', null, true); return; }
    show(st.k, st.p, true);
  });
  B.backToEzik = function () {
    B.clock.flush();
    // the door stands in the chat's top line: with no record Ezik lands on the chat, so none is written; a 'home' record this
    // tab still holds from the days of the menu page's card is dropped
    try { if (sessionStorage.getItem('ezik_resume_section_v1') === 'home') sessionStorage.removeItem('ezik_resume_section_v1'); } catch (e) {}
    location.href = '/';
  };

  // ---------- sheets: one paper sheet that rises from the bottom ----------
  function closeSheet(silent, then) {
    if (!sheetOpen) { if (then) then(); return; }
    sheetOpen = false; sheetEl.classList.remove('on');
    var el = sheetEl, oc = el._onclose; el._onclose = null; setTimeout(function () { if (!sheetOpen) { el.hidden = true; el.textContent = ''; } }, 320);
    if (oc) { try { oc(); } catch (e) {} }
    if (!silent) { sheetClosing = true; afterSheet = then || null; history.back(); } else if (then) then();
  }
  // o: { art (a node) | icon, title, body (text or a node), actions: [{ label, icon, cls, act, run }], onclose, sticky }
  B.sheet = function (o) {
    o = o || {};
    if (sheetOpen) { sheetOpen = false; sheetEl._onclose = null; history.replaceState({ k: liveName, sheet: 1 }, ''); } else history.pushState({ k: liveName, sheet: 1 }, '');
    sheetEl.textContent = ''; sheetEl.hidden = false;
    var acts = h('div', { class: 'sheet-acts' });
    (o.actions || []).forEach(function (a) {
      acts.appendChild(h('button', { class: 'btn ' + (a.cls || ''), type: 'button', 'data-act': a.act || 'sheet-act', onclick: function () { closeSheet(false, a.run); } }, a.icon ? B.icon(a.icon) : null, a.label ? h('span', { text: a.label }) : null));
    });
    var card = h('div', { class: 'sheet-card paper', role: 'dialog', 'aria-modal': 'true', 'data-sheet': o.name || '' },
      o.sticky ? null : h('button', { class: 'ib sheet-x', type: 'button', 'data-act': 'sheet-close', 'aria-label': B.t('common.close'), onclick: function () { closeSheet(false, o.after || null); } }, B.icon('close')),
      (o.art || o.icon) ? h('div', { class: 'sheet-art' + (o.art ? ' pic' : '') }, o.art || B.icon(o.icon)) : null,
      o.title ? h('h2', { text: o.title }) : null,
      o.body ? (o.body.nodeType ? o.body : h('p', { class: 'sheet-body', text: o.body })) : null,
      acts.firstChild ? acts : null);
    card.addEventListener('click', function (e) { e.stopPropagation(); });
    sheetEl.appendChild(card);
    sheetEl.onclick = function () { if (!o.sticky) closeSheet(false, o.after || null); };
    sheetEl._onclose = o.onclose || null; sheetEl._after = o.after || null;
    sheetOpen = true; void sheetEl.offsetWidth; sheetEl.classList.add('on'); B.sfx.paper();
    return { close: function (then) { closeSheet(false, then); }, card: card };
  };
  B.sheetIsOpen = function () { return sheetOpen; };

  // the top bar every inner screen shares
  B.muteButton = function (cls) {
    var m = h('button', { class: 'ib ' + (cls || ''), type: 'button', 'data-act': 'mute' });
    function paint() { m.textContent = ''; m.appendChild(B.icon(B.muted ? 'mute' : 'sound')); m.setAttribute('aria-pressed', String(B.muted)); }
    m.addEventListener('click', function () { B.setMuted(!B.muted); paint(); }); paint(); return m;
  };
  B.bar = function (title, opt) {
    opt = opt || {};
    return h('header', { class: 'bar' },
      h('button', { class: 'ib', type: 'button', 'data-act': 'back', 'aria-label': B.t('common.back'), onclick: function () { B.back(); } }, B.icon('back')),
      h('span', { class: 'sp' }), title ? h('h1', { class: 'pill', text: title, style: 'margin:0' }) : null, h('span', { class: 'sp' }),
      opt.end || B.muteButton());
  };

  // ---------- the companion's lines: a small paper bubble, the words marked while the voice says them ----------
  // The bubble is not laid over the screen. It stands in a strip of the screen's own column (above the bottom controls when the
  // screen has them, before a child the screen marks with say-before, else at its foot), so the section is laid out outside it
  // from the first frame. When the line is over the
  // strip folds to the small companion, who says the line again on a tap. The section takes the freed room only when that moves
  // nothing a finger could be aiming at; otherwise the strip keeps its height until the screen is left.
  var lineEl = null, lineCtl = null, lineTm = null;
  function slotFor() {
    var host = live && live.el, k, i, s = null, ctl = null; if (!host) return null;
    for (k = host.children, i = 0; i < k.length; i++) { if (k[i].classList.contains('say-slot')) s = k[i]; if (!ctl && (k[i].classList.contains('story-ctl') || k[i].classList.contains('say-before'))) ctl = k[i]; }
    if (s) return s;
    var mini = h('button', { class: 'say-mini', type: 'button', 'data-act': 'say-again', 'aria-label': B.t('player.replay'), title: B.t('player.replay') }, B.img('face-' + B.companion()), B.icon('sound'));
    s = h('div', { class: 'say-slot' + (ctl ? '' : ' foot') }, mini);
    mini.addEventListener('click', function (e) { e.stopPropagation(); var id = s.getAttribute('data-line'); if (id) B.line(id); });
    if (ctl) host.insertBefore(s, ctl); else host.appendChild(s);
    host.classList.add('has-say');
    return s;
  }
  function foldSlot(s) {
    var host = s.parentNode; if (!host) return;
    var H = s.offsetHeight, els = host.querySelectorAll('button, a, input, [role="button"]'), at = [], i, r, moved = false;
    for (i = 0; i < els.length; i++) { if (s.contains(els[i])) { at.push(null); continue; } r = els[i].getBoundingClientRect(); at.push([r.left, r.top]); }
    s.classList.remove('saying', 'held'); s.classList.add('folded'); s.style.minHeight = '';
    for (i = 0; i < els.length && !moved; i++) { if (!at[i]) continue; r = els[i].getBoundingClientRect(); if (Math.abs(r.left - at[i][0]) > 0.5 || Math.abs(r.top - at[i][1]) > 0.5) moved = true; }
    if (moved) { s.style.minHeight = H + 'px'; s.classList.add('held'); }
  }
  B.lineText = function (id) { var L = (B.content.lines || {})[id]; return L ? (L[B.companion()] || '') : ''; };
  // leaving: the screen is going, its strip goes with it. again: another line takes the bubble's place at once.
  function stopLine(leaving, again) {
    var sure = lineSure; lineSure = null; if (leaving) lineHeld = null; else if (sure) { if (document.visibilityState === 'visible') setTimeout(sure, 0); else lineHeld = sure; }
    clearTimeout(lineTm); if (lineCtl) { var c = lineCtl; lineCtl = null; c.stop(); }
    if (lineEl) {
      var e = lineEl, s = e.parentNode, inSlot = !!(s && s.classList && s.classList.contains('say-slot')); lineEl = null;
      if (again && inSlot) { s.removeChild(e); return; }
      e.classList.remove('on'); if (inSlot && !leaving) foldSlot(s);
      setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, 320);
    }
  }
  B.lineStop = function (leaving) { stopLine(leaving, false); };
  // opt: { end(), hold ms, sure: the end runs even when the line is stopped from outside, unless its screen has left }
  var lineSure = null, lineHeld = null;
  B.lineResume = function () { var s = lineHeld; lineHeld = null; if (s) setTimeout(s, 0); };
  B.line = function (id, opt) {
    opt = opt || {}; var text = B.lineText(id); if (!text) { stopLine(false, false); if (opt.end) opt.end(); return null; }
    stopLine(false, true);
    var p = h('p', { class: 'read' }), box = h('div', { class: 'say paper', 'data-line': id, role: 'status' }, B.img('face-' + B.companion(), 'say-face'), p), ended = false, slot = slotFor(), old, i;
    function end() { if (ended) return; ended = true; if (lineSure === end) lineSure = null; if (lineEl === box) B.lineStop(); if (opt.end) opt.end(); }
    if (opt.sure) lineSure = end;
    box.addEventListener('click', function (e) { e.stopPropagation(); end(); });
    if (slot) {
      for (old = slot.querySelectorAll('.say'), i = 0; i < old.length; i++) slot.removeChild(old[i]);   // a bubble that was still fading
      slot.setAttribute('data-line', id); slot.classList.remove('folded'); slot.classList.add('saying'); slot.insertBefore(box, slot.firstChild);
    } else { box.classList.add('float'); document.getElementById('app').appendChild(box); }
    lineEl = box; void box.offsetWidth; box.classList.add('on');
    var nar = new B.Narration(); nar.speak(nar.block(p, text)); nar.seal(); nar.none();
    lineCtl = B.sayNar(id, nar, {
      end: function () { nar.rest(); lineTm = setTimeout(end, opt.hold == null ? 1300 : opt.hold); },
      missing: function () { nar.rest(); lineTm = setTimeout(end, Math.max(3400, text.length * 85)); },
      blocked: function (c) { c.stop(); nar.rest(); lineTm = setTimeout(end, 3400); }
    });
    return lineCtl;
  };
  // a line said only the first time (a section's greeting, a door's opening line)
  B.firstLine = function (key, id, opt) { var P = B.P(); if (P.first[key]) return false; P.first[key] = 1; B.save(); B.line(id, opt); return true; };

  // ---------- rewards: the world answers an achievement; a tree is planted ----------
  B.ach = function (kind) { return ((B.content.garden || {}).achievements || []).filter(function (a) { return a.key === kind; })[0] || null; };
  // little paper pieces that rise or fall once from a place: kind 'stars' | 'leaves'
  B.burst = function (host, kind, n) {
    if (!host) return; var box = h('div', { class: 'burst ' + kind, 'aria-hidden': 'true' }), i;
    for (i = 0; i < (n || 9); i++) box.appendChild(h('i', { style: '--a:' + (i / (n || 9)).toFixed(3) + ';--r:' + ((i * 37) % 100 / 100).toFixed(2) + ';--k:' + (i % 3) }));
    host.appendChild(box); setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 2300);
  };
  B.earn = function (kind, id, label, opt) {
    var a = B.ach(kind); if (!a) return false;
    var P = B.P(), key = kind + ':' + id + (a.oncePer === 'day' ? ':' + B.today() : '');
    if (P.got[key]) return false;
    P.got[key] = 1; P.trees.push({ k: kind, l: label || '', d: B.today() }); P.stars += a.stars; B.save();
    if (!(opt && opt.quiet)) B.reward({ kind: kind, label: label || '', stars: a.stars, then: opt && opt.then, title: opt && opt.title });
    return true;
  };
  B.reward = function (r) {
    var said = h('p', { class: 'read' }), art = h('div', { class: 'grow-tree' }, B.img('tree-' + (1 + (B.P().trees.length - 1) % 6))), text = B.lineText((B.content.garden || {}).line || 'fb.tree');
    var body = h('div', { class: 'reward' }, h('p', { class: 'stars-line' }, B.icon('star'), h('span', { text: B.plural('star', r.stars) })), said);
    var nar = new B.Narration(); nar.speak(nar.block(said, text)); nar.seal(); nar.none();
    var sh = B.sheet({ name: 'reward', art: art, title: r.title || B.fill(B.t('garden.tree'), { what: r.label }), body: body, onclose: function () { B.stopVoice(); }, after: r.then || null,
      actions: (B.has && B.has('garden') && !B.settings().hidden.garden ? [{ label: B.t('home.garden'), icon: 'tree', cls: 'leaf', act: 'to-garden', run: function () { B.go('garden'); } }] : []).concat([{ label: B.t('common.close'), cls: 'quiet', act: 'reward-close', run: r.then || null }]) });
    B.sfx.leaves(); B.burst(sh.card, 'stars', 9);
    setTimeout(function () { if (B.sheetIsOpen() && text) B.sayNar((B.content.garden || {}).line || 'fb.tree', nar, { end: function () { nar.rest(); }, missing: function () { nar.rest(); }, blocked: function (c) { c.stop(); nar.rest(); } }); }, 700);
  };
  // a short word of praise or of comfort, now and then (the games and the test)
  var fbTurn = { right: 0, wrong: 0 };
  B.fb = function (kind) { var ids = Object.keys(B.content.lines || {}).filter(function (k) { return k.indexOf('fb.' + kind + '.') === 0; }).sort(); if (!ids.length) return; B.line(ids[fbTurn[kind]++ % ids.length], { hold: 600 }); };

  // ---------- the day's clock: the time the section was on the screen today, and the parents' limit ----------
  B.clock = (function () {
    var tm = null, pend = 0;
    function counts() { return document.visibilityState === 'visible' && !!B.child() && !!liveName && liveName !== 'entry' && liveName !== 'parents' && liveName !== 'timeup' && liveName !== 'sources'; }
    function flush() { if (pend > 0) { var p = pend; pend = 0; B.count('sec', p); } }
    function used() { var d = B.days()[B.today()]; return ((d && Number(d.sec)) || 0) + pend; }
    function over() { var lim = B.settings().limit; return lim > 0 && used() >= lim * 60; }
    function check() { if (over() && liveName && liveName !== 'timeup' && liveName !== 'parents' && liveName !== 'entry' && liveName !== 'sources') { flush(); B.go('timeup', null, { replace: true }); } }
    function tick() { if (!counts()) return; pend++; if (pend >= 5) flush(); check(); }
    return { start: function () { if (!tm) tm = setInterval(function () { tick(); B.wakeCheck(); }, 1000); }, flush: flush, used: used, over: over, check: check,
      add: function (sec) { pend += sec; flush(); check(); } };   // add(): the hook of the checks; no control of the section calls it
  })();
  // ---------- story after story (ORDER KIDS18, N1) ----------
  // The stories of the shelves, of the Names and of the seerah's road play one after another by themselves. Each kind gives its list once (B.lists):
  // scr, the screen it plays in; all(part), its stories in the order of play, [{ id, title, done, p }], p being what B.go is given; ahead(x), what to
  // ask for a little before x opens. The switch is on unless a child or a parent turned it off (chain: false, kept with the other settings). Off, a last
  // card is what it was before this order, with the small switch under it.
  B.lists = {};
  B.chainOn = function () { return B.settings().chain !== false; };
  B.setChain = function (on) { var s = B.settings(); if (on) delete s.chain; else s.chain = false; B.setSettings(s); };
  function canPlay(L, x) { return !(B.netDown && (!B.keepKnown() || B.shut(L.scr, x.p))); }
  // what follows a story: first, the one after it in its list; to, the first after it that can be played now (with no network: one that is kept). null: it is the last
  B.chainNext = function (kind, id) {
    var L = B.lists[kind], all = L.all(), i = 0; while (i < all.length && String(all[i].id) !== String(id)) i++;
    var rest = all.slice(i + 1); return rest.length ? { first: rest[0], to: rest.filter(function (x) { return canPlay(L, x); })[0] || null } : null;
  };
  // "play all" of a list, or of one part of it (a shelf): the first story not finished yet, else the first; with no network, of those that are kept
  B.chainStart = function (kind, part) {
    var L = B.lists[kind], all = L.all(part), can = all.filter(function (x) { return canPlay(L, x); }), x = can.filter(function (y) { return !y.done; })[0] || can[0] || all[0];
    B.setChain(true); if (x) B.go(L.scr, x.p);   // none is kept: B.go gives the line placed and opens nothing
  };
  B.chainBtn = function (kind, part, before) {
    return h('button', { class: 'btn leaf ch-all', type: 'button', 'data-act': 'chain-all', 'data-list': part || kind, onclick: function () { if (before) before().then(function () { B.chainStart(kind, part); }).catch(function () {}); else B.chainStart(kind, part); } }, B.icon('play'), h('span', { text: B.t('chain.all') }));
  };
  // a little before a story ends: the next one's first picture and first clip, once; nothing of it on "save data", with no network, or when the day's time is over
  B.chainAhead = function (kind, id) {
    var c = navigator.connection, q = !B.chainOn() || B.netDown || (c && c.saveData === true) || B.clock.over() ? null : B.chainNext(kind, id);
    if (q && q.to) B.lists[kind].ahead(q.to);
  };
  B.warm = function (id) { var c = B.clip(id); if (c && c.url) try { fetch(c.url, { priority: 'low' }).then(function (r) { return r.ok ? r.arrayBuffer() : null; }).catch(function () {}); } catch (e) {} };
  B.lists.alesson = { scr: 'alesson',
    all: function () { var S = (B.ADD || {}).asma, done = B.P().asma.lessons || {}; return S && B.AL ? (B.AL.ns || []).map(function (n) { return { id: n, title: S.lines[n - 1].name, done: !!done[n], p: { n: n, from: 'asma' } }; }) : []; },
    ahead: function (x) { var L = B.alessonOf(x.id), s = L && L.segs && L.segs[0]; if (s) { B.preload([s.pic]); B.warm(s.id); } } };
  // the seven seconds. They stand still while the page is hidden or a sheet is over it. tick(the part left, the whole seconds left); zero(): they are over
  B.CHAIN_MS = 7000;
  B.sevens = function (tick, zero) {
    var left = B.CHAIN_MS, last = now(), on = true, tm = setInterval(function () {
      var n = now(), d = Math.min(400, n - last); last = n; if (document.visibilityState !== 'visible' || sheetOpen) return;
      left -= d; if (left > 0) { tick(left / B.CHAIN_MS, Math.ceil(left / 1000)); return; }
      on = false; clearInterval(tm); zero();
    }, 100);
    tick(1, Math.ceil(left / 1000));
    return { on: function () { return on; }, stop: function () { on = false; clearInterval(tm); } };
  };
  // the ring that empties, with the seconds left in its middle (num) or none (around a button)
  B.ring = function (num) {
    var NS = 'http://www.w3.org/2000/svg', R = 10.2, C = 2 * Math.PI * R, svg = document.createElementNS(NS, 'svg'), arc, b = num ? h('b') : null;
    svg.setAttribute('viewBox', '0 0 24 24');
    ['t', 'a'].forEach(function (k) { arc = document.createElementNS(NS, 'circle'); arc.setAttribute('cx', 12); arc.setAttribute('cy', 12); arc.setAttribute('r', R); arc.setAttribute('class', k); svg.appendChild(arc); });
    arc.setAttribute('stroke-dasharray', C.toFixed(2)); arc.setAttribute('stroke-dashoffset', '0');
    return { el: h('i', { class: 'ch-r', 'aria-hidden': 'true' }, svg, b), set: function (f, sec) { arc.setAttribute('stroke-dashoffset', (C * (1 - f)).toFixed(2)); if (b && b.textContent !== B.num(sec)) b.textContent = B.num(sec); } };
  };
  // The last card's way on. o: kind and id (whose last card), host (the card's layer), acts (the card's own row of buttons), plain() (the way on as it is with
  // the switch off, or null) and before (the button it stands before), act and attr (the names the way on carries), go(x) (what a tap on it does), tail
  // { el, run } (the button that counts when nothing follows: the road), fit(), stopped() (the child ended the count here). begin() is called when the card's own
  // voice is over: it starts the count and says whether it runs. Any touch of the card that is not the way on, the stop or the switch ends the count.
  B.chainCard = function (o) {
    var L = B.lists[o.kind], st = 'wait', asked = false, dead = false, c7 = null, sig = '', nextEl = null, stopEl = null, ring = null, late = 0;
    var row = h('div', { class: 'ch-row' }), sw = h('button', { class: 'ch-sw', type: 'button', role: 'switch', 'data-act': 'chain-switch', onclick: flip }, h('span', { text: B.t('chain.title') }), h('i', { class: 'pr-sw', 'aria-hidden': 'true' }, h('i')));
    var box = h('div', { class: 'ch' }, row, sw), C = { el: box };
    function out(e) { if (e && e.parentNode) e.parentNode.removeChild(e); }
    function mark() { var q = B.chainNext(o.kind, o.id), x = q && (q.to || q.first); return [B.chainOn(), st === 'stopped', x ? x.id : '', !!(q && q.to), B.netDown && B.keepKnown()].join('|'); }
    function paint() {
      if (dead) return; var on = B.chainOn(), q = B.chainNext(o.kind, o.id), x = q && (q.to || q.first), runs = on && st !== 'stopped' && (q ? !!q.to : !!o.tail), shutId;
      sig = mark(); out(nextEl); out(stopEl); out(ring && ring.el); nextEl = stopEl = ring = null;
      sw.setAttribute('aria-checked', String(on));
      if (runs) { ring = B.ring(true); ring.set(1, Math.ceil(B.CHAIN_MS / 1000)); }
      if (!on) { nextEl = o.plain(); if (nextEl) o.acts.insertBefore(nextEl, o.before || null); }
      else if (x) { nextEl = h('button', { class: 'btn s ch-next', type: 'button', 'data-act': o.act, onclick: function () { o.go(x); } }, ring && ring.el, h('span', { class: 'ch-t', text: x.title }), B.icon('next')); nextEl.setAttribute(o.attr, String(x.id)); row.appendChild(nextEl); }
      else if (runs) o.tail.el.insertBefore(ring.el, o.tail.el.firstChild);
      if (runs) { stopEl = h('button', { class: 'btn quiet s ch-stop', type: 'button', 'data-act': 'chain-stop', text: B.t('chain.stop'), onclick: function () { halt(); if (o.stopped) o.stopped(); } }); row.appendChild(stopEl); }
      // KIDS11's sign: with no network, a way on that is not kept carries it; a tap then gives the line placed and opens nothing
      shutId = nextEl && nextEl.getAttribute(o.attr); if (nextEl && B.keepKnown() && L.all().some(function (y) { return String(y.id) === shutId && B.shut(L.scr, y.p); })) { nextEl.classList.add('need'); nextEl.appendChild(B.needSign()); }
      row.hidden = !row.firstChild; box.setAttribute('data-count', c7 && c7.on() ? 'run' : runs ? 'wait' : 'none'); o.fit();
    }
    function halt() { if (c7) c7.stop(); st = 'stopped'; clearTimeout(late); paint(); }
    function flip() { var on = !B.chainOn(); B.setChain(on); if (c7) c7.stop(); c7 = null; clearTimeout(late); st = on ? 'wait' : 'stopped'; paint(); if (on) { if (asked) C.begin(); } else if (o.stopped) o.stopped(); }
    function zero() {
      if (dead) return; var q = B.chainNext(o.kind, o.id);
      if (q && q.to) o.go(q.to); else if (!q && o.tail) o.tail.run(); else { halt(); none(); }
    }
    function none() { B.note(B.shutWords(L.scr)); }   // nothing that follows is kept on the device: the usual line, and the card stays
    C.begin = function () {
      asked = true; if (dead || st !== 'wait' || !B.chainOn() || B.clock.over()) return false;
      var q = B.chainNext(o.kind, o.id); if (B.netDown && !B.keepKnown()) return false;   // what is kept is not read yet: the keeper's word starts it
      if (q && !q.to) { st = 'stopped'; paint(); none(); return false; }
      if (!q && !o.tail) return false;
      st = 'run'; c7 = B.sevens(function (f, s) { if (ring) ring.set(f, s); }, zero); box.setAttribute('data-count', 'run'); B.wakeCheck(); return true;
    };
    C.busy = function () { return !!(c7 && c7.on()); };
    C.show = paint;
    C.leave = function () { dead = true; if (c7) c7.stop(); clearTimeout(late); un(); o.host.removeEventListener('pointerdown', touch, true); };
    function touch(e) {
      var t = e.target, b = t && t.closest && t.closest('button'); if (st === 'stopped' || !B.chainOn()) return;
      if (b && (b === nextEl || b === stopEl || b === sw || (o.tail && b === o.tail.el))) return;
      if (st === 'run' || b) { if (c7) c7.stop(); st = 'stopped'; late = setTimeout(paint, 420); }   // drawn anew a moment later, so that nothing moves under the finger
    }
    o.host.addEventListener('pointerdown', touch, true);
    var un = B.onKeep(function () { if (dead) return; if (mark() !== sig) paint(); if (asked && st === 'wait') C.begin(); });
    return C;
  };
  // the screen stays awake while a story plays and while the seven seconds run, where the browser can hold it (Wake Lock). A live screen says so by awake();
  // it is asked every second and at each change. The browser lets go by itself when the page is hidden; a refusal is not asked again for half a minute.
  (function () {
    var lock = null, asking = false, no = 0;
    function want() { var on = false; try { on = document.visibilityState === 'visible' && !!(live && live.awake && live.awake()); } catch (e) {} return on; }
    B.wakeCheck = function () {
      var w = want(), l;
      if (!w) { if (lock) { l = lock; lock = null; try { l.release().catch(function () {}); } catch (e) {} } return; }
      if (lock || asking || !navigator.wakeLock || Date.now() - no < 30000) return; asking = true;
      try { navigator.wakeLock.request('screen').then(function (x) { asking = false; lock = x; try { x.addEventListener('release', function () { if (lock === x) lock = null; }); } catch (e) {} if (!want()) B.wakeCheck(); }, function () { asking = false; no = Date.now(); }); }
      catch (e) { asking = false; no = Date.now(); }
    };
    B.wakeHeld = function () { return !!lock; };
  })();
  var SEC_OF = { hafiz: 'hafiz', juz: 'hafiz', learn: 'hafiz', test: 'hafiz', adhkar: 'adhkar', daily: 'adhkar', chapter: 'adhkar', door: 'adhkar', prayer: 'prayer', stories: 'stories', story: 'stories', seerah: 'seerah', sira: 'seerah', games: 'games', game: 'games', garden: 'garden' };
  B.gate = function (name, params) {
    if (name === 'offline') return B.offOpen ? null : 'parents';
    if (SEC_OF[name] && !B.has(SEC_OF[name])) return 'home';   // ORDER KIDS18, N1: a section the build holds back (content.json, sectionsHeld) is not there by any way
    if (B.keepKnown() && B.shut(name, params)) return name === 'story' ? 'stories' : name === 'sira' ? 'seerah' : OF_PART[name] && !B.shut('hafiz') ? 'hafiz' : 'home';   // KIDS11: never a screen that cannot be finished (a step of the phone's history, a direct call)   // KIDS11: the sheet of what is kept opens only from the parents' corner, behind its gate
    if (name !== 'timeup' && name !== 'parents' && name !== 'entry' && name !== 'sources' && B.child() && B.clock.over()) return 'timeup';   // the sources page is the parents' reading: outside the limit
    var hid = B.settings().hidden;
    if (name === 'salah') return hid.prayer ? 'home' : null;
    if (name === 'durus') return B.doorCards('durus').length ? null : 'home';
    if (name === 'lesson') { var k = params && params.k; return (B.DOOR_OF[k] && B.lessonShown(k) && !(B.DOOR_OF[k] === 'salah' && hid.prayer)) ? null : 'home'; }
    if (name === 'asma' || name === 'ism') return hid.asma ? 'home' : null;
    if (name === 'yawmi') return hid.yawmi ? 'home' : null;
    return (SEC_OF[name] && hid[SEC_OF[name]]) ? 'home' : null;   // a section the parents hid is never opened
  };

  // ---------- start ----------
  // The words (content.json) and the clips (the manifest, by id) are data read at run time: replacing a line of the
  // content file, or a clip file with its manifest row, changes what the child reads and hears with no change here.
  var rawWords = {};
  function getText(url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.text(); }); }
  // The words come first: the first screen needs nothing else. The clip list and its pause marks are read beside them
  // and are awaited only where a clip is first played (the welcome), so they never hold the first screen.
  function loadContent() { return getText(B.BASE + 'content.json?v=' + B.V).then(function (x) { if (x !== rawWords.c) { B.content = JSON.parse(x); rawWords.c = x; } }); }
  function loadPack() {
    return Promise.all([
      getText(B.BASE + 'audio/AUDIO-MANIFEST.json?v=' + B.V).then(function (x) { if (x !== rawWords.m) { readManifest(JSON.parse(x)); rawWords.m = x; } }).catch(function () { if (!rawWords.m) B.packIn = false; }),
      getText(B.BASE + 'audio/marks.json?v=' + B.V).then(function (x) { if (x !== rawWords.k) { readMarks(JSON.parse(x)); rawWords.k = x; } }).catch(function () {})
    ]);
  }
  // KIDS11: two faces of the stylesheet come from the app's own font folder (/fonts/: the verses' face and the signs' face); a copy
  // of each is kept with the core under /baraem/_app. When something is kept, each is given to the page from its kept bytes, with
  // its rule's own descriptors, so the verses keep their face with no network even when the app's own store has lost the file.
  // Once the kept face has loaded, the stylesheet's own rule for it is taken out, so the browser never asks the network for the
  // same bytes again (with no network that asking would fail, though nothing would show it).
  function keptFonts() {
    if (!document.fonts || !window.FontFace) return;
    try {
      [].forEach.call(document.styleSheets, function (sh) {
        var rs; try { rs = sh.cssRules; } catch (e) { return; }
        [].forEach.call(rs || [], function (r) {
          if (!r || r.type !== 5 || !r.style) return;
          var m = /url\(\s*["']?(\/fonts\/[^"')\s]+)/.exec(r.style.getPropertyValue('src') || ''); if (!m) return;
          var d = { style: r.style.getPropertyValue('font-style') || 'normal', weight: r.style.getPropertyValue('font-weight') || 'normal', display: 'swap' }, ur = r.style.getPropertyValue('unicode-range');
          if (ur) d.unicodeRange = ur;
          var fam = (r.style.getPropertyValue('font-family') || '').replace(/^\s*["']|["']\s*$/g, '');
          B.kept(B.BASE + '_app' + m[1]).then(function (b) { if (!b) return null; return b.arrayBuffer().then(function (buf) { var f = new FontFace(fam, buf, d); document.fonts.add(f); return f.load(); }).then(function () { try { var i, cr = sh.cssRules; for (i = 0; i < cr.length; i++) if (cr[i] === r) { sh.deleteRule(i); break; } } catch (e) {} }); }).catch(function () {});
        });
      });
    } catch (e) {}
  }
  B.packReady = Promise.resolve();
  // the story packs that are in the build (stories/index.json); a story is shown only when its pack is listed here
  B.packs = []; B.packWords = {}; B.packsReady = Promise.resolve();
  function loadPacks() { return getJSON(B.BASE + 'stories/index.json?v=' + B.V).then(function (x) { B.packs = (x && x.packs) || []; B.packWords = (x && x.words) || {}; }).catch(function () { B.packs = []; }); }   // words: strings the stories' build copied in (the listen button's three forms)
  function boot() {
    stage = document.getElementById('stage'); sheetEl = document.getElementById('sheet'); audio = document.getElementById('voice'); iris = document.getElementById('iris');
    var veil = document.getElementById('veil');
    document.documentElement.classList.toggle('is-muted', B.muted);
    // every tap answers with the section's own soft tap, and wakes the effects
    document.addEventListener('pointerdown', function (e) { B.sfx.unlock(); var t = e.target && e.target.closest && e.target.closest('button, a, [data-tap]'); if (t) B.sfx.tap(); }, true);
    // leaving the page or hiding it stops every sound
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'visible') { B.clock.flush(); B.sfx.hush(true); B.lineStop(); if (live && live.hide) live.hide(); else B.stopVoice(); }
      else { B.sfx.hush(false); if (live && live.unhide) live.unhide(); B.lineResume(); }
      B.wakeCheck();
    });
    window.addEventListener('pagehide', function () { B.clock.flush(); B.stopVoice(); B.sfx.stop(); });
    var first = B.child() ? 'welcome' : 'entry';
    var pics = first === 'entry' ? ['entry', 'comp-hamza', 'comp-hind'] : ['entry', 'comp-' + B.companion()];
    var t0 = now();
    // KIDS11: is anything kept on this device? Then Ezik's worker is registered for it, and a little after the first screen the
    // keeper is fetched to settle the store (after a landing, or a file replaced since). With nothing kept: none of this.
    B.keptReady = Promise.resolve(false);
    try { if (window.caches && caches.has) B.keptReady = caches.has(B.STORE).then(function (x) { if (x) { B.keptAny = true; if (!B.lone()) B.worker(); keptFonts(); if (B.netDown) B.offReady().catch(function () {}); else B.netProbe(); } return !!x; }).catch(function () { return false; }); } catch (e) {}
    B.keptReady.then(function () { B.keptSettled = true; B.keepTick(); });
    B.packReady = loadPack(); B.packsReady = loadPacks();
    loadContent().then(function () {
      // the words and the clip list are the owner's to replace: read them once more a little later, so a copy the app's
      // service worker answered from its store is overtaken by the one it fetched behind it
      setTimeout(function () { loadContent().catch(function () {}); loadPack(); loadPacks(); }, 4000);
      document.title = B.t('kids.door.title') || document.title;
      var fonts = (document.fonts && document.fonts.load) ? Promise.race([document.fonts.load('700 20px "Baloo Bhaijaan 2"', B.t('kids.door.title')), new Promise(function (r) { setTimeout(r, 1500); })]) : Promise.resolve();
      return Promise.race([Promise.all([B.preload(pics), fonts]), new Promise(function (r) { setTimeout(r, 2200); })]);
    }).then(function () {
      history.replaceState({ k: first, p: null }, '');
      show(first, {});
      B.clock.start();
      B.bootMs = Math.round(now() - t0);
      B.keptReady.then(function (x) { if (x) setTimeout(function () { B.offReady().then(function (o) { return o.settle(); }).catch(function () {}); }, 2500); });
      requestAnimationFrame(function () { veil.classList.add('open'); setTimeout(function () { veil.classList.add('gone'); }, 800); });
    }).catch(function (e) {
      try { console.error('baraem: the first screen could not open', e); } catch (x) {}
      // the content file did not arrive: leave the way back open, never a dead screen
      veil.classList.add('open'); setTimeout(function () { veil.classList.add('gone'); }, 800);
      stage.appendChild(h('div', { class: 'scr on', style: 'align-items:center;justify-content:center;gap:16px' },
        h('button', { class: 'btn', type: 'button', onclick: function () { location.reload(); } }, B.icon('replay')),
        h('button', { class: 'btn quiet', type: 'button', onclick: B.backToEzik }, B.icon('door'))));
    });
  }
  B.boot = boot;
  // The page's scripts are deferred: this file runs while the document is still 'interactive', BEFORE the screens' files
  // behind it. So the start waits for DOMContentLoaded (which comes after every deferred script has run), never for a
  // timer: a timer could fire between two deferred scripts and open a screen that does not exist yet.
  var started = false;
  function start() { if (started) return; started = true; if (B.autoBoot !== false) boot(); }
  if (document.readyState === 'complete') setTimeout(start, 0);
  else { document.addEventListener('DOMContentLoaded', start); window.addEventListener('load', start); }
})();
