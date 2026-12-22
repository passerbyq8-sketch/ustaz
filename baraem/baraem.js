/* Baraem Ezik (KIDS1) - core: data, the child's profile, the voice, plain sound effects, screens, the reading marker.
   Rules this file keeps:
   - No Arabic literal: every word on a screen comes from content.json, adhkar.json or the Quran file at run time.
   - The child's name, age and choice stay in this device's storage. No request, no address and no log ever carries them.
   - One clip at a time, from the pack's files only. Nothing is synthesised as speech. The Quran is only the app's reciter.
   - Sound effects are plain noise (water, wind, rain, a soft tap): no tone, no melody. */
(function () {
  'use strict';
  var B = window.BRM = {};
  B.V = 'k1b';
  B.BASE = '/baraem/';
  B.RECITER = 'https://everyayah.com/data/Hudhaify_64kbps/';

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
  B.t = function (key) { var c = B.content && B.content.copy; return (c && c[key] != null) ? c[key] : ''; };
  var now = function () { return performance.now(); };
  B.reduced = function () { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

  var LS = B.LS = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  B.KEY = { child: 'baraem_child_v1', seen: 'baraem_welcomed_v1', yunus: 'baraem_story_yunus_v1', mute: 'baraem_mute_v1' };
  B.child = function () { var c = LS.get(B.KEY.child, null); return (c && typeof c.name === 'string' && c.name && (c.gender === 'boy' || c.gender === 'girl')) ? c : null; };
  B.companion = function () { var c = B.child(); return (c && c.gender === 'girl') ? 'hind' : 'hamza'; };

  // ---------- icons (vector, drawn for this section) ----------
  var I = {
    back: '<path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>',
    close: '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>',
    sound: '<path d="M4 9.5h3.2L12 5.6v12.8L7.2 14.5H4z" fill="currentColor"/><path d="M15.2 8.6a4.8 4.8 0 010 6.8M17.9 6a8.4 8.4 0 010 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    mute: '<path d="M4 9.5h3.2L12 5.6v12.8L7.2 14.5H4z" fill="currentColor"/><path d="M15.5 9.2l5 5.6M20.5 9.2l-5 5.6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    play: '<path d="M8 5.2v13.6a1 1 0 001.5.86l11-6.8a1 1 0 000-1.72l-11-6.8A1 1 0 008 5.2z" fill="currentColor" transform="translate(-1.5 0)"/>',
    pause: '<rect x="6" y="5" width="4.4" height="14" rx="1.6" fill="currentColor"/><rect x="13.6" y="5" width="4.4" height="14" rx="1.6" fill="currentColor"/>',
    replay: '<path d="M18.4 8.2A7.6 7.6 0 104.6 13" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" transform="rotate(200 12 12)"/><path d="M4.2 4.4v5h5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
    next: '<path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.5 6v12" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>',
    prev: '<path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M17.5 6v12" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>',
    restart: '<path d="M11 6l-6 6 6 6M19 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" transform="rotate(180 12 12)"/>',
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
    var urls = { adhkar: '/adhkar.json', quran: '/quran-uthmani.json', tables: '/mushaf-lab/data/tables.json' };
    if (!lazy[name]) lazy[name] = getJSON(urls[name]).catch(function (e) { lazy[name] = null; throw e; });
    return lazy[name];
  };
  // ADDENDUM 1. The nine adhkar this build shows are drawn as the characters between their enclosing brackets, outer
  // spaces trimmed: no brackets, no trailing full stop, no note. The cut is made here, at display time, from the unchanged
  // string of adhkar.json. The shape is checked, never guessed: one text inside one pair of brackets (single or double),
  // no bracket inside it, and after it nothing, or one full stop, or (items 33 and 41) the note that says how many times.
  // An item of another shape, or another item, gives null and is not drawn. This is no general cleaner.
  var NINE = [1, 27, 33, 38, 39, 41, 48, 52, 53];
  B.dhikrInner = function (id, text) {
    if (NINE.indexOf(id) < 0 || typeof text !== 'string') return null;
    var m = /^\s*(\(\(?)([^()]*)(\)\)?)([^()]*)$/.exec(text);
    if (!m || m[1].length !== m[3].length) return null;
    var tail = m[4].trim();
    if (tail && tail !== '.' && id !== 33 && id !== 41) return null;
    var inner = m[2].trim();
    return inner || null;
  };
  B.dhikrOf = function (data, id) {
    var r = ((data && data.adhkar) || []).filter(function (x) { return x.id === id; })[0], inner = r ? B.dhikrInner(id, r.text) : null;
    if (inner == null) { try { console.warn('baraem: dhikr ' + id + ' is not of the expected shape and is not drawn'); } catch (e) {} return null; }
    return { id: id, text: inner, repeat: Number(r.repeat) > 1 ? Number(r.repeat) : 1 };
  };
  B.dhikr = function (id) { return B.data('adhkar').then(function (a) { var d = B.dhikrOf(a, id); if (!d) throw new Error('no dhikr ' + id); return d; }); };
  // the dots that count a dhikr said more than once: they fill one by one as the voice says it
  B.repDots = function (n) { var box = h('span', { class: 'rep pg', 'data-rep': String(n), 'aria-hidden': 'true' }), i; for (i = 0; i < n; i++) box.appendChild(h('i')); return box; };
  B.ayah = function (s, a) { return B.data('quran').then(function (q) { var v = q[s + ':' + a]; if (typeof v !== 'string') throw new Error('no ayah'); return v; }); };

  // a typed name against the content file's list: diacritics, tatweel and spaces out; alef forms, ta marbuta/ha, alef maqsura/ya folded
  B.foldName = function (s) {
    return String(s || '').normalize('NFC').replace(/[\u064B-\u065F\u0670\u0640\u200C-\u200F\s]/g, '')
      .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627').replace(/\u0629/g, '\u0647').replace(/\u0649/g, '\u064A');
  };
  B.nameSlug = function (name, gender) {
    var list = (B.content.names && B.content.names[gender]) || [], f = B.foldName(name), i;
    for (i = 0; i < list.length; i++) if (B.foldName(list[i].written) === f) return list[i].slug;
    return null;
  };

  // ---------- the audio pack ----------
  B.clips = {};       // voice -> id -> { url, seconds }
  B.packIn = false;
  function readManifest(m) {
    var rows = Array.isArray(m) ? m : (m && (m.clips || m.files || m.items)) || [];
    B.clips = {}; B.packIn = false;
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
  function readMarks(m) { B.marks = (m && m.clips) || {}; }
  B.clipMarks = function (id) { var c = B.clip(id), m = c && B.marks[c.key]; return m && c.sha && m.sha === c.sha ? m : null; };
  B.clip = function (id) {
    // the companion's own voice, or nothing: a clip the manifest does not list for this voice is a missing clip
    // (the words still show, with the audio.missing chip); the other voice never stands in, its words may differ
    var v = B.companion(); return (B.clips[v] && B.clips[v][id]) || null;
  };

  // ---------- the voice: one element, one clip at a time ----------
  var audio = null, cur = null;
  B.audioLog = [];
  function alog(ev, id, extra, sim) { var a = audio || {}; B.audioLog.push({ ev: ev, id: id, sim: !!sim, t: sim ? null : Math.round((a.currentTime || 0) * 100) / 100, dur: sim ? null : (isFinite(a.duration) ? Math.round(a.duration * 100) / 100 : null), muted: !!a.muted, at: Math.round(now()), x: extra || null }); if (B.audioLog.length > 600) B.audioLog.shift(); }
  B.muted = !!LS.get(B.KEY.mute, false);
  B.setMuted = function (m) { B.muted = !!m; LS.set(B.KEY.mute, B.muted); if (audio) audio.muted = B.muted; B.sfx.sync(); document.documentElement.classList.toggle('is-muted', B.muted); };
  B.stopVoice = function () { if (cur) { var c = cur; cur = null; c.done = true; cancelAnimationFrame(c.raf); } if (audio) { try { audio.pause(); } catch (e) {} audio.onended = audio.onerror = audio.onplaying = null; } };

  // play(src) where src = { id, url, est } ; cb = { time(t,dur), end(ctl), missing(ctl), blocked(ctl) }
  function play(src, cb) {
    B.stopVoice(); cb = cb || {};
    var ctl = { id: src.id, paused: false, done: false, sim: false, missing: false, blocked: false, t: 0, dur: src.seconds || src.est || 3, acc: 0, t0: 0 };
    cur = ctl;
    function finish() { if (ctl.done) return; ctl.done = true; cancelAnimationFrame(ctl.raf); if (cur === ctl) cur = null; alog('ended', ctl.id, ctl.sim ? 'simulated' : null, ctl.sim); if (cb.time) cb.time(ctl.dur, ctl.dur); if (cb.end) cb.end(ctl); }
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
    ctl.pause = function () { if (ctl.done || ctl.paused) return; ctl.paused = true; if (ctl.sim) ctl.acc = ctl.t; else { try { audio.pause(); } catch (e) {} } alog('pause', ctl.id); };
    ctl.resume = function () {
      if (ctl.done || !ctl.paused) return; ctl.paused = false; ctl.blocked = false;
      if (ctl.sim) ctl.t0 = now(); else { var p = audio.play(); if (p && p.catch) p.catch(function () { simulate('play-rejected'); }); }
      alog('resume', ctl.id);
    };
    ctl.stop = function () { if (ctl.done) return; ctl.done = true; cancelAnimationFrame(ctl.raf); if (cur === ctl) { cur = null; if (!ctl.sim) { try { audio.pause(); } catch (e) {} } } alog('stop', ctl.id); };
    if (!src.url) simulate('no-file');
    else {
      audio.muted = B.muted;
      audio.onended = function () { if (cur === ctl) finish(); };
      audio.onerror = function () { if (cur === ctl) simulate('load-error'); };
      audio.onplaying = function () { if (cur === ctl) alog('playing', ctl.id); };
      audio.src = src.url;
      var p = audio.play();
      if (p && p.catch) p.catch(function (e) {
        if (ctl.done || cur !== ctl || ctl.sim) return;
        if (e && e.name === 'NotAllowedError') { ctl.paused = true; ctl.blocked = true; alog('blocked', ctl.id); if (cb.blocked) cb.blocked(ctl); }
        else if (!e || e.name !== 'AbortError') simulate('play-error');
      });
    }
    ctl.raf = requestAnimationFrame(tick);
    return ctl;
  }
  B.say = function (clipId, est, cb) { var c = B.clip(clipId); return play({ id: clipId, url: c && c.url, seconds: c && c.seconds, est: est }, cb); };
  // a clip read against its words: the marker follows the clip's real pauses when they are known
  // cb = { frac(f, t, dur), end, missing, blocked }
  B.sayNar = function (clipId, nar, cb) {
    cb = cb || {}; nar.warp(B.clipMarks(clipId)); B.lastNar = nar;
    var ctl = B.say(clipId, nar.seconds(), {
      time: function (t, d) { var f = (nar.anch && ctl && !ctl.sim) ? (t >= d ? 1 : nar.fracAt(t)) : (d ? t / d : 0); nar.set(f); if (cb.frac) cb.frac(f, t, d); },
      end: cb.end, missing: cb.missing, blocked: cb.blocked
    });
    return ctl;
  };
  // the app's reciter, verse after verse; cb = { ayah(i), time, end, missing }
  B.recite = function (surah, ayahs, cb) {
    cb = cb || {}; var i = -1, ctl = { done: false, inner: null, paused: false };
    function p3(n) { return ('00' + n).slice(-3); }
    function next() {
      if (ctl.done) return; i++;
      if (i >= ayahs.length) { ctl.done = true; if (cb.end) cb.end(ctl); return; }
      if (cb.ayah) cb.ayah(i);
      ctl.inner = play({ id: 'quran.' + surah + '.' + ayahs[i], url: B.RECITER + p3(surah) + p3(ayahs[i]) + '.mp3', est: cb.est ? cb.est(i) : 8 }, {
        time: cb.time, end: next,
        missing: function (c) { ctl.missing = true; if (cb.missing) cb.missing(c); },
        blocked: function (c) { ctl.paused = true; if (cb.blocked) cb.blocked(c); }
      });
      if (ctl.paused && !ctl.inner.blocked) ctl.inner.pause();
    }
    ctl.pause = function () { ctl.paused = true; if (ctl.inner) ctl.inner.pause(); };
    ctl.resume = function () { ctl.paused = false; if (ctl.inner) ctl.inner.resume(); };
    ctl.stop = function () { if (ctl.done) return; ctl.done = true; if (ctl.inner) ctl.inner.stop(); };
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
      tap: function () {
        if (B.muted || !ensure() || ctx.state !== 'running') return;
        var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
        s.buffer = noise; f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.8;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
        s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 1.5, 0.09);
      },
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
      if (!opts.oneSentence && /[.!?\u061F:\u2026]$/.test(word) && re.lastIndex < text.length) open();
    }
    return units;
  }
  // A narration: blocks on the screen, and the order in which the voice goes through them (a block may be spoken more than once).
  B.Narration = function () { this.blocks = []; this.line = []; this.total = 0; this.cum = []; };
  B.Narration.prototype.block = function (el, text, opts) { var b = { el: el, text: text, units: buildWords(el, text, opts), passes: 0, dots: (opts && opts.dots) || null }; this.blocks.push(b); return b; };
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
      if (b.dots) { var pn = 0; if (idx >= n) pn = b.passes; else if (idx >= 0) { for (k = idx; k >= 0; k--) if (this.line[k].b === b) { pn = this.line[k].pass + 1; break; } } for (k = 0; k < b.dots.children.length; k++) b.dots.children[k].classList.toggle('on', k < pn); }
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
  B.Narration.prototype.rest = function () { this.all(); this.blocks.forEach(function (b) { if (b.dots) for (var k = 0; k < b.dots.children.length; k++) b.dots.children[k].classList.remove('on'); }); };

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
  var stage = null, live = null, liveName = null, sheetEl = null, sheetOpen = false;
  B.screens = {};
  function show(name, params, fromPop) {
    if (!B.screens[name]) name = 'home';
    B.stopVoice(); B.sfx.stop();
    var old = live;
    if (old) { old.el.classList.remove('on'); old.el.classList.add('off'); if (old.leave) { try { old.leave(); } catch (e) {} } setTimeout(function () { if (old.el.parentNode) old.el.parentNode.removeChild(old.el); }, 420); }
    var s = B.screens[name](params || {});
    s.el.classList.add('scr', 'scr-' + name); s.el.setAttribute('data-scr', name);
    stage.appendChild(s.el); live = s; liveName = name;
    document.getElementById('app').setAttribute('data-screen', name);
    void s.el.offsetWidth; s.el.classList.add('on');
    if (s.enter) s.enter();
  }
  B.go = function (name, params, opt) {
    closeSheet(true);
    var st = { k: name, p: params || null };
    if (opt && opt.replace) history.replaceState(st, ''); else history.pushState(st, '');
    show(name, params);
  };
  B.back = function () { history.back(); };
  // go back one step, then show another screen in that step's place (changing the child from the home)
  var afterPop = null;
  B.backThen = function (name, params) { afterPop = { k: name, p: params || null }; history.back(); };
  B.current = function () { return liveName; };
  window.addEventListener('popstate', function (e) {
    if (sheetOpen) { closeSheet(true); if (e.state && e.state.k === liveName && !e.state.sheet) return; }
    if (afterPop) { var ap = afterPop; afterPop = null; history.replaceState(ap, ''); show(ap.k, ap.p, true); return; }
    var st = e.state;
    if (!st || !st.k) { show(B.child() ? 'home' : 'entry', null, true); return; }
    if (st.sheet) return;
    if ((st.k === 'entry' && B.child() && !(st.p && st.p.change)) || (st.k !== 'entry' && !B.child())) { show(B.child() ? 'home' : 'entry', null, true); return; }
    show(st.k, st.p, true);
  });
  B.backToEzik = function () {
    try { if (!sessionStorage.getItem('ezik_resume_thread_v1')) sessionStorage.setItem('ezik_resume_section_v1', 'home'); } catch (e) {}
    location.href = '/';
  };

  function closeSheet(silent) {
    if (!sheetOpen) return; sheetOpen = false; sheetEl.classList.remove('on');
    var el = sheetEl; setTimeout(function () { if (!sheetOpen) { el.hidden = true; el.textContent = ''; } }, 380);
    if (!silent) history.back();
  }
  // the one sheet for everything that is not built yet, and for the lock's rule
  B.sheet = function (o) {
    o = o || {};
    sheetEl.textContent = ''; sheetEl.hidden = false;
    var card = h('div', { class: 'sheet-card', role: 'dialog', 'aria-modal': 'true' },
      h('div', { class: 'sheet-art' }, o.art || B.icon(o.icon || 'sprout')),
      o.chip !== false ? h('span', { class: 'chip', text: o.chip || B.t('soon.chip') }) : null,
      h('h2', { text: o.title || B.t('soon.title') }),
      h('p', { text: o.body || B.t('soon.body') }),
      h('button', { class: 'btn', type: 'button', 'data-act': 'sheet-ok', onclick: function () { closeSheet(false); } }, B.icon('close'))
    );
    card.addEventListener('click', function (e) { e.stopPropagation(); });
    sheetEl.appendChild(card);
    sheetEl.onclick = function () { closeSheet(false); };
    history.pushState({ k: liveName, sheet: 1 }, '');
    sheetOpen = true; void sheetEl.offsetWidth; sheetEl.classList.add('on');
  };
  B.soon = function (o) { B.sheet(o || {}); };
  B.sheetIsOpen = function () { return sheetOpen; };

  // the top bar every inner screen shares
  B.bar = function (title, opt) {
    opt = opt || {};
    var m = h('button', { class: 'ib', type: 'button', 'data-act': 'mute', 'aria-pressed': String(B.muted) });
    function paint() { m.textContent = ''; m.appendChild(B.icon(B.muted ? 'mute' : 'sound')); m.setAttribute('aria-pressed', String(B.muted)); }
    m.addEventListener('click', function () { B.setMuted(!B.muted); paint(); }); paint();
    return h('header', { class: 'bar' },
      h('button', { class: 'ib', type: 'button', 'data-act': 'back', 'aria-label': 'back', onclick: function () { B.back(); } }, B.icon('back')),
      h('span', { class: 'sp' }), title ? h('h1', { class: 'pill', text: title, style: 'margin:0' }) : null, h('span', { class: 'sp' }), m);
  };
  B.muteButton = function (cls) {
    var m = h('button', { class: 'ib ' + (cls || ''), type: 'button', 'data-act': 'mute' });
    function paint() { m.textContent = ''; m.appendChild(B.icon(B.muted ? 'mute' : 'sound')); m.setAttribute('aria-pressed', String(B.muted)); }
    m.addEventListener('click', function () { B.setMuted(!B.muted); paint(); }); paint(); return m;
  };
  B.missingChip = function () { return h('span', { class: 'chip soft', 'data-chip': 'audio-missing' }, B.icon('mute'), B.t('audio.missing')); };

  // ---------- start ----------
  // The words (content.json) and the clips (the manifest, by id) are data read at run time: replacing a line of the
  // content file, or a clip file with its manifest row, changes what the child reads and hears with no change here.
  var rawWords = {};
  function getText(url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.text(); }); }
  // The words (content.json) come first: the first screen needs nothing else. The clip list and its pause marks are
  // read beside them and are awaited only where a clip is first played (the welcome), so they never hold the first screen.
  function loadContent() { return getText(B.BASE + 'content.json?v=' + B.V).then(function (x) { if (x !== rawWords.c) { B.content = JSON.parse(x); rawWords.c = x; } }); }
  function loadPack() {
    return Promise.all([
      getText(B.BASE + 'audio/AUDIO-MANIFEST.json?v=' + B.V).then(function (x) { if (x !== rawWords.m) { readManifest(JSON.parse(x)); rawWords.m = x; } }).catch(function () { if (!rawWords.m) B.packIn = false; }),
      getText(B.BASE + 'audio/marks.json?v=' + B.V).then(function (x) { if (x !== rawWords.k) { readMarks(JSON.parse(x)); rawWords.k = x; } }).catch(function () {})
    ]);
  }
  B.packReady = Promise.resolve();
  function boot() {
    stage = document.getElementById('stage'); sheetEl = document.getElementById('sheet'); audio = document.getElementById('voice');
    var veil = document.getElementById('veil');
    document.documentElement.classList.toggle('is-muted', B.muted);
    // every tap answers with the section's own soft tap, and wakes the effects
    document.addEventListener('pointerdown', function (e) { B.sfx.unlock(); var t = e.target && e.target.closest && e.target.closest('button, a, [data-tap]'); if (t) B.sfx.tap(); }, true);
    // leaving the page or hiding it stops every sound
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'visible') { B.sfx.hush(true); if (live && live.hide) live.hide(); else B.stopVoice(); }
      else { B.sfx.hush(false); if (live && live.unhide) live.unhide(); }
    });
    window.addEventListener('pagehide', function () { B.stopVoice(); B.sfx.stop(); });
    var first = B.child() ? 'welcome' : 'entry';
    var pics = first === 'entry' ? ['entry', 'comp-hamza', 'comp-hind'] : ['entry', 'comp-' + B.companion()];
    var t0 = now();
    B.packReady = loadPack();
    loadContent().then(function () {
      // the words and the clip list are the owner's to replace: read them once more a little later, so a copy the app's
      // service worker answered from its store is overtaken by the one it fetched behind it
      setTimeout(function () { loadContent().catch(function () {}); loadPack(); }, 4000);
      document.title = B.t('kids.door.title') || document.title;
      var fonts = (document.fonts && document.fonts.load) ? Promise.race([document.fonts.load('700 20px "Baloo Bhaijaan 2"', B.t('kids.door.title')), new Promise(function (r) { setTimeout(r, 1500); })]) : Promise.resolve();
      return Promise.race([Promise.all([B.preload(pics), fonts]), new Promise(function (r) { setTimeout(r, 2200); })]);
    }).then(function () {
      history.replaceState({ k: first, p: null }, '');
      show(first, {});
      B.bootMs = Math.round(now() - t0);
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
