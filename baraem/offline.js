/* Baraem Ezik - what a parent keeps on the device, for use with no network (order KIDS11, part O2).
   Loaded only when it is needed: when the parents' corner opens its sheet, when a child's mark is touched, and at the start
   when something is already kept (to settle the store after a landing). Never for the first screen.

   One store of the section's own (B.STORE, the name sw.js spares). An entry is keyed by the address exactly as the page asks
   for it, query included. The app's own files that the section reads (those outside /baraem/) are kept under
   /baraem/_app/<their path>, so that no request outside the section is ever answered from this store; the page reads them
   itself when its own asking fails (B.data, the fonts). The index is kept beside them under its own address.

   A download is a plain GET of a public file of this site, with the header Ezik's worker steps aside for (x-ezik-download);
   nothing about the child is sent. Every body's sha256 is checked against the index (offline-index.json, made from the tree
   by tools/build-baraem-offline.cjs) before it is kept; a body that does not match is not stored. What is kept, and the
   parents' switch, stay on this device (localStorage baraem_offline_v1): { want: {piece: 1}, done: {piece: tag}, persist, marks }.

   A story's recitation (order KIDS11, part V1). A story's piece also lists the reciter's files of its verse cards and of its end
   verse: rows with no sha256 (the files are another host's; the index gives their bytes). Such a file is asked of the reciter's
   host as the page's own player asks it (a plain GET, no header added, nothing sent), its size is checked against the index
   (the header's and the body's real length), and the host's own answer is stored whole under its own address; the page plays it
   from there. These rows are an addition, never a condition: a piece is whole when its own files are, and a recitation file
   that cannot be had, or whose size is not the index's, is left out quietly (its verse card then says, with no network, that
   the recitation needs it) and is asked for again at a later start, at most once a day.

   The little memorizer (ORDER KIDS14, H2). 'hz.<n>' is a part of the memorizer: every file of the reciter's host that the
   memorizer asks while a child learns that part and while he is tested on it (both reciters, with the lead-in); 'hafiz' is all
   thirty. They are outside "everything". Here the recitation IS the piece: a part is whole only when every one of its files is
   kept, and a file refused for its size or not had leaves it partly downloaded. A part takes the core and the memorizer's own
   piece (idx.hafiz.own) along. The parts' lists are not in the index: they are a file of their own (idx.hafiz.file), read only
   when a part is asked for or deleted, or when this device's record or its store says that something of a part is kept.

   The seerah (ORDER KIDS18, O3). 'sr.ch<n>' is a chapter of it: its whole stories (the road and its lands are of the core); 'seerah' is all its
   chapters. They are apart: outside "everything", taken only when a parent asks for them on the sheet. A chapter names its stories one
   by one (items), as the Names' lessons do, so a landing that brings new stories does not fetch them by itself.

   Pieces: 'core'; 'sec.<key>' a section of the tree; 'st.<id>' a shown story; and three made of those: 'shelf.<key>' the
   stories of a shelf, 'stories' every shown story, 'all' everything. A piece other than the core takes the core with it.
   A piece's state: none, part, done, stale (it was whole and a landing or a changed file left it short), busy. */
(function () {
  'use strict';
  var B = window.BRM, LS = B.LS;
  if (!B || B.off) return;
  var STORE = B.STORE, APP = B.BASE + '_app', IDX = B.BASE + 'offline-index.json', HDR = 'x-ezik-download', SUM = 'x-baraem-sha', REC = B.KEY.off || 'baraem_offline_v1', PAR = 4;
  var off = B.off = {};
  var idx = null, idxP = null, have = null, haveP = null, sums = {}, subs = [], jobs = [], job = null, ctl = null, halted = false;
  var hz = null, hzP = null, hzKept = false;   // ORDER KIDS14, H2: the memorizer's parts once their lists are read; the lists' file is the one kept

  // ---------- what this browser can do, and the record on the device ----------
  off.can = function () { try { return !!(window.caches && caches.open && window.crypto && crypto.subtle && crypto.subtle.digest && window.fetch && window.Response); } catch (e) { return false; } };
  off.online = function () { return navigator.onLine !== false && !B.netDown; };
  function rec() { var r = LS.get(REC, null); if (!r || typeof r !== 'object') r = {}; if (!r.want || typeof r.want !== 'object') r.want = {}; if (!r.done || typeof r.done !== 'object') r.done = {}; return r; }
  function put(r) { LS.set(REC, r); }
  off.marks = function (v) { var r = rec(); if (v === undefined) return r.marks !== false; r.marks = !!v; put(r); emit(true); return r.marks; };
  off.on = function (fn) { subs.push(fn); return function () { subs = subs.filter(function (x) { return x !== fn; }); }; };
  var emitT = 0, emitD = 160;   // ORDER KIDS14, H3: the wait before the next painting: eight times what the last one took, 160 ms at least
  function emit(now) {
    if (emitT && !now) return;
    if (emitT) { clearTimeout(emitT); emitT = 0; }
    var go = function () { emitT = 0; var t0 = Date.now(); subs.slice().forEach(function (fn) { try { fn(); } catch (e) {} }); emitD = Math.min(2000, Math.max(160, 8 * (Date.now() - t0))); };
    if (now) go(); else emitT = setTimeout(go, emitD);
  }

  // ---------- addresses, sums ----------
  function isOwn(u) { return u.indexOf(B.BASE) === 0; }
  function far(u) { return /^https?:/.test(u); }   // a file of another host (the reciter's): kept under its own whole address
  function keyOf(u) { return far(u) || isOwn(u) ? u : APP + u; }
  function soft(row) { return !row[2]; }   // a row with no sha256: a recitation file
  function versioned(k) { return k.indexOf('?v=') > 0; }   // an address that changes when its bytes do; the others are told apart by their kept sum
  function hex(buf) { return crypto.subtle.digest('SHA-256', buf).then(function (d) { var a = new Uint8Array(d), s = '', i; for (i = 0; i < a.length; i++) s += (a[i] < 16 ? '0' : '') + a[i].toString(16); return s; }); }

  // ---------- the index ----------
  function shape(x, raw) {
    if (!x || !x.files || !x.pieces || x.tag !== B.V) throw new Error('index');
    x.at = {}; x.files.forEach(function (r, i) { x.at[r[0]] = i; });
    x.ids = Object.keys(x.pieces); x.raw = raw; return x;
  }
  off.index = function () {
    if (idx) return Promise.resolve(idx);
    if (!idxP) {
      var u = IDX + '?v=' + B.V, h = {}; h[HDR] = '1';
      var net = function () { return fetch(u, { headers: h }).then(function (r) { if (!r || r.status !== 200) throw new Error('http'); return r.text(); }); };
      var mine = function () { return B.kept(u).then(function (b) { if (!b) throw new Error('no index'); return b.text(); }); };
      // online: the site's index (so a file replaced since is seen); while the network is down: the kept one, and nothing is asked
      idxP = (B.netDown ? mine().catch(net) : net().catch(mine))
        .then(function (t) { idx = shape(JSON.parse(t), t); return idx; })
        .catch(function (e) { idxP = null; throw e; });
    }
    return idxP;
  };

  // ---------- what the store holds (read once; kept in step by every write here). Looking never makes the store. ----------
  function loadHave() {
    if (have) return Promise.resolve(have);
    if (!haveP) {
      haveP = caches.has(STORE).then(function (x) {
        if (!x) return {};
        return caches.open(STORE).then(function (c) {
          return c.keys().then(function (ks) {
            var hv = {}, plain = [];
            ks.forEach(function (q) { var a = new URL(q.url), k = a.origin === location.origin ? a.pathname + a.search : q.url; hv[k] = 1; if (!versioned(k) && !far(k)) plain.push(k); });
            return Promise.all(plain.map(function (k) { return c.match(k).then(function (r) { sums[k] = r ? r.headers.get(SUM) : null; }); })).then(function () { return hv; });
          });
        });
      }).catch(function () { return {}; }).then(function (hv) { have = hv; haveP = null; return hv; });
    }
    return haveP;
  }
  function has(row) { var k = keyOf(row[0]); return !!have[k] && (soft(row) || versioned(k) || sums[k] === row[2]); }
  off.ready = function () { if (!off.can()) return Promise.reject(new Error('unsupported')); return Promise.all([off.index(), loadHave()]).then(function () { return hzNeeded() ? off.parts().then(function () { return off; }, function () { return off; }) : off; }); };
  off.isReady = function () { return !!(idx && have); };
  off.anything = function () { return !!have && Object.keys(have).length > 0; };

  // ---------- the little memorizer's parts (ORDER KIDS14, H2) ----------
  function p3(n) { return ('00' + n).slice(-3); }
  function isHz(id) { return id === 'hafiz' || String(id).indexOf('hz.') === 0; }
  // does this device keep, or want, something of a part? Its record says so, or its store holds a file of the teacher's folder
  // (only a part keeps those). A device that keeps none never reads the lists.
  function hzNeeded() { return !hz && !!idx && !!idx.hafiz && hzUsed(); }
  function hzUsed() {
    var r = rec(), k;
    for (k in r.want) if (k.indexOf('hz.') === 0) return true;
    for (k in have) if (k.indexOf(B.TEACHER) === 0) return true;
    return false;
  }
  // The lists become pieces of the index in memory: a part's rows are appended to idx.files (a reciter's file that a story also
  // lists is the same row), in the memorizer's own order, the lead-in first.
  function hzAdd(P, raw) {
    var order = [], n;
    for (n = 30; n >= 1; n--) if (P.parts[n]) order.push(n);
    order.forEach(function (n) {
      var part = P.parts[n], list = [], seen = {}, bytes = 0;
      function row(b, name, size) {
        if (!(size > 0)) return;
        var u = P.bases[b] + name + '.mp3', i = idx.at[u];
        if (i == null) { i = idx.files.length; idx.files.push([u, size, '']); idx.at[u] = i; }
        if (seen[i]) return; seen[i] = 1; list.push(i); bytes += idx.files[i][1];
      }
      if (part.lead) row(P.lead[0], P.lead[1], P.lead[2]);
      part.units.forEach(function (u) { for (var a = u[1]; a <= u[2]; a++) { row(0, p3(u[0]) + p3(a), u[3][a - u[1]]); row(1, p3(u[0]) + p3(a), u[4][a - u[1]]); } });
      idx.pieces['hz.' + n] = { files: list, bytes: bytes, strict: 1 };
    });
    idx.ids = Object.keys(idx.pieces); hz = { order: order, raw: raw };
  }
  off.parts = function () {
    if (hz) return Promise.resolve(hz);
    if (!hzP) hzP = off.index().then(function () {
      var f = idx.hafiz && idx.hafiz.file, hd = {}; hd[HDR] = '1';
      if (!f) throw new Error('no parts');
      function check(buf) { return hex(buf).then(function (sum) { if (sum !== f[2]) throw new Error('sum'); return new TextDecoder('utf-8').decode(buf); }); }
      function net(again) { return fetch(f[0], { headers: hd, cache: again ? 'reload' : 'default' }).then(function (r) { if (!r || r.status !== 200) throw new Error('http'); return r.arrayBuffer(); }).then(check).catch(function (e) { if (again || !e || e.message !== 'sum') throw e; return net(true); }); }
      function mine() { return B.kept(f[0]).then(function (b) { if (!b) throw new Error('no parts file'); return b.arrayBuffer(); }).then(check).then(function (t) { hzKept = true; return t; }); }
      // the same rule as the index: online the site's file, while the network is down the kept one
      return (B.netDown ? mine().catch(function () { return net(false); }) : net(false).catch(mine)).then(function (t) { if (!hz) hzAdd(JSON.parse(t), t); return hz; });
    }).catch(function (e) { hzP = null; throw e; });
    return hzP;
  };
  off.partsRead = function () { return !!hz; };
  // the parts in the memorizer's own order (part 30 first), from the index alone
  off.partsOrder = function () { var out = [], n; if (idx && idx.hafiz) for (n = 30; n >= 1; n--) if (idx.hafiz.parts[n]) out.push(n); return out; };
  // how many parts are kept whole, of how many, and the bytes of the parts' files on this device (with no lists read: none are kept)
  off.partsKept = function () {
    var out = { n: 0, total: off.partsOrder().length, bytes: 0 }, seen = {};
    if (!hz || !have) return out;
    hz.order.forEach(function (n) { var P = idx.pieces['hz.' + n], s = off.state('hz.' + n).state; if (s === 'none') return; if (s === 'done') out.n++; P.files.forEach(function (i) { if (!seen[i] && has(idx.files[i])) { seen[i] = 1; out.bytes += idx.files[i][1]; } }); });
    return out;
  };
  // the pieces a piece takes along: the core always; with a part of the memorizer, the memorizer's own piece too
  function rides(ms) { var out = ['core']; if (idx.hafiz && ms.some(function (m) { return idx.pieces[m] && idx.pieces[m].strict; })) out.push(idx.hafiz.own); return out; }
  function keepParts(c) {
    if (!hz || !idx.hafiz || !hzUsed()) return Promise.resolve();
    var k = idx.hafiz.file[0]; if (have[k] && hzKept) return Promise.resolve();
    return c.put(k, new Response(hz.raw, { status: 200, headers: { 'content-type': 'application/json; charset=utf-8' } })).then(function () { have[k] = 1; hzKept = true; });
  }

  // ---------- pieces ----------
  function members(id) {
    if (!idx) return [];
    if (id === 'all') return idx.ids.filter(function (m) { return !idx.pieces[m].strict && !idx.pieces[m].apart; });   // ORDER KIDS14, H2: the memorizer's parts are outside "everything"; ORDER KIDS18, O3: and so are the seerah's chapters
    if (id === 'seerah') return off.chapters();
    if (id === 'hafiz') return hz ? hz.order.map(function (n) { return 'hz.' + n; }) : [];
    if (id === 'stories') return idx.ids.filter(function (m) { return m.indexOf('st.') === 0; });
    if (id.indexOf('shelf.') === 0) { var sh = idx.shelves[id.slice(6)]; return sh ? sh.stories.map(function (s) { return 'st.' + s; }).filter(function (m) { return !!idx.pieces[m]; }) : []; }
    return idx.pieces[id] ? [id] : [];
  }
  // ORDER KIDS18, O3: the seerah's chapters that have a whole story, in their order
  off.chapters = function () { return idx ? idx.ids.filter(function (m) { return m.indexOf('sr.ch') === 0; }) : []; };
  function rowsOf(ms) { var seen = {}, out = []; ms.forEach(function (m) { idx.pieces[m].files.forEach(function (i) { if (!seen[i]) { seen[i] = 1; out.push(idx.files[i]); } }); }); return out; }
  // whole: every file of the piece's own is kept. Its recitation rows are not counted: they never hold a piece back.
  // ORDER KIDS14, H2: a part of the memorizer (strict) is the opposite: its recitation is the piece, and every file counts.
  function whole(m) { var P = idx.pieces[m], f = P.files, i; for (i = 0; i < f.length; i++) if ((P.strict || !soft(idx.files[f[i]])) && !has(idx.files[f[i]])) return false; return true; }
  function softLack(m) { var P = idx.pieces[m], f = P.files, i; if (P.strict) return false; for (i = 0; i < f.length; i++) if (soft(idx.files[f[i]]) && !has(idx.files[f[i]])) return true; return false; }
  function base(m, r) { return whole(m) ? 'done' : (r.want[m] ? (r.done[m] ? 'stale' : 'part') : 'none'); }
  function inJob(id) {   // the running or waiting job that keeps this piece: the job asked for it, or the job covers every piece it is made of
    var all = (job ? [job] : []).concat(jobs), ms = members(id), i, k, cov;
    for (i = 0; i < all.length; i++) {
      if (all[i].id === id) return all[i];
      for (cov = ms.length > 0, k = 0; k < ms.length; k++) if (all[i].members.indexOf(ms[k]) < 0) { cov = false; break; }
      if (cov) return all[i];
    }
    return null;
  }
  // ORDER KIDS15, O1: a group that names its members one by one (P.items: the Names' lessons). Is this member kept, although the group is not whole: its own
  // files, those the group's members share, and the core. A recitation file is not counted, as everywhere.
  off.itemKept = function (m, k) {
    if (!off.isReady()) return false;
    var P = idx.pieces[m], I = P && P.items, mine = I && I[k], of = {};
    if (!mine || !whole('core')) return false;
    Object.keys(I).forEach(function (n) { I[n].forEach(function (i) { of[i] = 1; }); });
    function in1(i) { return soft(idx.files[i]) || has(idx.files[i]); }
    return mine.every(in1) && P.files.every(function (i) { return of[i] || in1(i); });
  };
  // state: the piece's state now. files and bytes: what it is made of (a piece other than the core: what it needs beyond the core).
  off.state = function (id) {
    var S = { id: id, state: 'none', files: 0, have: 0, bytes: 0, kept: 0, p: 0 };
    if (!off.isReady()) return S;
    // ORDER KIDS14, H2: the parts' lists are not read (this device keeps nothing of a part): its files and bytes are the index's own figures
    if (!hz && idx.hafiz && isHz(id)) { var c0 = id === 'hafiz' ? idx.hafiz.all : idx.hafiz.parts[id.slice(3)]; if (c0) { S.files = c0[0]; S.bytes = c0[1]; } return S; }
    var r = rec(), ms = members(id), all = ms.length > 0, stale = false, any = false, unkept = false;
    rowsOf(ms).forEach(function (row) { S.files++; S.bytes += row[1]; if (has(row)) { S.have++; S.kept += row[1]; } });
    ms.forEach(function (m) { var s = base(m, r); if (s !== 'done') all = false; if (s === 'stale') stale = true; if (s !== 'none') any = true; if (s === 'none' || s === 'part') unkept = true; });
    if (unkept) stale = false;   // ORDER KIDS15, R: a row of many pieces (the thirty parts, everything, a shelf) says "update" only when every piece of it was kept; else its update would bring pieces nobody asked for: it reads "downloaded in part"
    // ORDER KIDS12, C1: nothing reads kept while the core is not whole. A piece other than the core that is whole itself takes the core's
    // lack as its own: in its job it stays busy until the core's last file (the document, kept last) is in; with no job it reads as the core does.
    // ORDER KIDS14, H2: the same for the memorizer's own piece under a part.
    if (all) rides(ms).forEach(function (p) { if (ms.indexOf(p) >= 0) return; var b = base(p, r); if (b !== 'done') { all = false; if (b === 'stale') stale = true; } });
    S.state = all ? 'done' : stale ? 'stale' : any ? 'part' : 'none';
    if (r.left && S.state === 'part') S.left = ms.some(function (m) { return !!r.left[m]; });   // ORDER KIDS14, H2: its last download ended, and the host refused or did not have some of its files
    var j = inJob(id);
    if (j && S.state === 'done' && !(j === job && j.softOpen && rowsOf(ms).some(function (row) { return soft(row) && j.softOpen[keyOf(row[0])]; }))) j = null;   // whole, and none of its recitation is still on its way
    if (j && j.auto) { S.auto = j.auto.id; S.rest = S.state; }   // ORDER KIDS14, H4: busy with a download that began by itself; rest: what it reads without it
    if (j) { S.state = 'busy'; S.p = j.total ? Math.min(100, Math.floor(100 * j.done / j.total)) : 0; S.waiting = j !== job; }
    return S;
  };
  off.used = function () { var n = 0; if (off.isReady()) idx.files.forEach(function (row) { if (has(row)) n += row[1]; }); return n; };   // bytes kept on this device
  off.shelves = function () { return idx ? idx.shelves : {}; };
  off.sections = function () { return idx ? idx.sections.map(function (k) { return { key: k, id: 'sec.' + k, title: idx.pieces['sec.' + k].title }; }) : []; };
  off.total = function () { return idx ? idx.all : { files: 0, bytes: 0 }; };
  off.holds = function (u) { return !!have && !!have[keyOf(u)]; };   // is this address kept (as the page asks for it)

  // ---------- keeping one file ----------
  function store(c, row, got) {
    var k = keyOf(row[0]), hd = { 'content-type': got.type || 'application/octet-stream', 'content-length': String(got.buf.byteLength) }; hd[SUM] = row[2];
    return c.put(k, new Response(got.buf, { status: 200, headers: hd })).then(function () { have[k] = 1; if (!versioned(k)) sums[k] = row[2]; });
  }
  function fromOther(row) {   // a copy another store of this site already holds (the app's own): taken with no request, after the same check
    return caches.match(row[0]).then(function (r) {
      if (!r || r.status !== 200) return null;
      var type = r.headers.get('content-type');
      return r.arrayBuffer().then(function (buf) { if (buf.byteLength !== row[1]) return null; return hex(buf).then(function (s) { return s === row[2] ? { buf: buf, type: type } : null; }); });
    }).catch(function () { return null; });
  }
  function wait(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }
  // ORDER KIDS14, H2: a stop waits for the recitation files that are being written this moment (a cut write may be stored and still be told as failed)
  var landing = 0, cutDue = false;
  function cutNow() { if (landing) { cutDue = true; return; } cutDue = false; if (ctl) { try { ctl.abort(); } catch (e) {} } }
  function landed(x) { landing--; if (!landing && cutDue) cutNow(); return x; }
  function gone(sig) { return halted || !!(sig && sig.aborted); }
  function fromNet(row, sig, again, tries) {
    var h = {}; h[HDR] = '1';
    return fetch(row[0], { headers: h, signal: sig || undefined, cache: again ? 'reload' : 'default' }).then(function (r) {
      if (!r || r.status !== 200) { var e = new Error('http ' + (r && r.status)); e.http = r ? r.status : 0; throw e; }
      var type = r.headers.get('content-type');
      return r.arrayBuffer().then(function (buf) { return hex(buf).then(function (s) {
        if (s === row[2]) return { buf: buf, type: type };
        if (!again) return fromNet(row, sig, true, tries);   // a stale copy in the browser's own cache: asked once more past it
        var e2 = new Error('sum'); e2.sum = true; throw e2;   // not what the index names: never stored
      }); });
    }, function (e) {
      if (gone(sig) || (tries || 0) >= 2) throw e;
      return wait(tries ? 4000 : 1500).then(function () { if (gone(sig)) throw e; return fromNet(row, sig, again, (tries || 0) + 1); });
    });
  }
  // A recitation file: the reciter's host is asked as the page's player asks it (no header of ours: nothing to preflight, nothing
  // sent), and the host's own answer is stored whole under its own address, once its size is the index's: the header's
  // (when the page may read it) before the body is read, and the body's real length after. Resolves 'kept', or 'refused' (not the
  // size the index names: never stored); a failure of the network rejects.
  function keepSoft(c, row, sig) {
    return fetch(row[0], { mode: 'cors', credentials: 'omit', signal: sig || undefined }).then(function (r) {
      if (!r || r.status !== 200 || r.type !== 'cors') { var e = new Error('http ' + (r && r.status)); e.http = r ? r.status : 0; throw e; }
      var len = r.headers.get('content-length');
      if (len && Number(len) !== row[1]) { try { if (r.body && r.body.cancel) r.body.cancel(); } catch (e2) {} return 'refused'; }
      var copy = r.clone();
      return r.arrayBuffer().then(function (buf) {
        if (buf.byteLength !== row[1]) { try { if (copy.body && copy.body.cancel) copy.body.cancel(); } catch (e3) {} return 'refused'; }
        landing++; return c.put(row[0], copy).then(function () { have[row[0]] = 1; return landed('kept'); }, function (e4) { landed(); throw e4; });
      });
    });
  }
  // ORDER KIDS14, H2. A part's file: the recitation is the piece, so a failure of the network, or a host too busy to answer, is tried
  // again (as a file of this site is) before it counts; an answer that is not the file (the host does not have it) is not tried again.
  function keepSure(c, row, sig, tries) {
    return keepSoft(c, row, sig).catch(function (e) {
      if (gone(sig) || tries >= 2 || why(e) === 'noSpace' || (e && e.http && e.http !== 429 && e.http < 500)) throw e;
      return wait(tries ? 4000 : 1500).then(function () { if (gone(sig)) throw e; return keepSure(c, row, sig, tries + 1); });
    });
  }
  off.count = { asked: 0, taken: 0, recited: 0, refused: 0, missed: 0 };   // files asked of the network; files taken from another store of this site with no request; recitation files kept, refused for their size, not had
  function keep(c, row, sig) {
    return fromOther(row).then(function (got) { if (got) { off.count.taken++; return got; } return fromNet(row, sig, false, 0).then(function (g) { off.count.asked++; return g; }); }).then(function (got) { return store(c, row, got); });
  }
  var idxKept = false;   // the index this page read is the one kept (true after it is written, or found equal)
  function keepIndex(c) {
    var k = IDX + '?v=' + B.V; if (have[k] && idxKept) return Promise.resolve();
    return c.put(k, new Response(idx.raw, { status: 200, headers: { 'content-type': 'application/json; charset=utf-8' } })).then(function () { have[k] = 1; idxKept = true; });
  }
  function why(e) { return (e && (e.name === 'QuotaExceededError' || /quota/i.test(String(e.message || '')))) ? 'noSpace' : 'failed'; }
  function room(n) {
    try { if (navigator.storage && navigator.storage.estimate) return navigator.storage.estimate().then(function (e) { if (!e || !e.quota) return true; return (e.quota - (e.usage || 0)) >= n * 1.2; }, function () { return true; }); } catch (e) {}
    return Promise.resolve(true);
  }
  function persistOnce() { var r = rec(); if (r.persist) return; r.persist = 1; put(r); try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().then(function () {}, function () {}); } catch (e) {} }
  // after a job: a whole piece is marked done under this tag; a piece of which nothing at all is kept (a download that never began:
  // no network, no room) is not marked as wanted, so it reads 'not downloaded' and not 'partly downloaded'
  function settleRecord(ms, byItself) {
    var r = rec();
    ms.forEach(function (m) {
      if (whole(m)) { r.done[m] = idx.tag; return; }
      var f = idx.pieces[m].files, i, any = false; for (i = 0; i < f.length && !any; i++) any = has(idx.files[f[i]]);
      if (!any) { delete r.want[m]; delete r.done[m]; }
    });
    if (r.all !== 1 && !(byItself && r.all === 0) && members('all').every(whole)) r.all = 1;   // ORDER KIDS14, T1: everything is kept whole on this device (see off.topUp)
    put(r);
  }

  // ORDER KIDS14, H2: a part whose download ran to its end and is not whole had files refused for their size or not had: the record says so, for
  // the line under its row, until a download makes it whole or it is deleted
  function hzLeft(ms, ended) {
    var r = rec(), l = r.left || {}, ch = false;
    ms.forEach(function (m) { if (!idx.pieces[m] || !idx.pieces[m].strict) return; if (whole(m) || !r.want[m]) { if (l[m]) { delete l[m]; ch = true; } } else if (ended && !l[m]) { l[m] = 1; ch = true; } });
    if (ch) { r.left = l; put(r); }
  }

  // ORDER KIDS14, H4. A file of a download that began by itself (j.auto) is asked for only while the page is calm and the connection
  // allows it, and is let go of when a sound begins; every other download asks at once.
  function askFor(j, sig, ask) {
    if (!j.auto) return (j.gate ? j.gate() : Promise.resolve()).then(function () { return gone(sig) ? null : ask(sig); });
    return B.inCalm(ask, { sig: sig, gone: function () { return gone(sig); }, landing: function () { return landing > 0; }, may: function () { return j.auto.consent || !B.netAsks(); } });
  }

  // ---------- ORDER KIDS16, N1: the greeting by name, with no network ----------
  // A device that keeps something of the section keeps the clips of its child's block too (B.nameBlock), beside the pieces: they are in no
  // piece and in no row of the index (which every device reads, whatever its child's name), and no row of the sheet counts them. A block is
  // taken whole: from what this site's stores on the device hold, when they hold all of it, else every clip of it is asked for, in the list's
  // order. The block of a name that is no longer the child's goes when the new one is in.
  function isName(k) { return /\/audio\/[a-z]+\/w\.greet\.(?!generic\.)/.test(k); }
  var blockQ = Promise.resolve();   // one at a time: the second finds what the first brought
  function keepNames(c, sig) { var p = blockQ.then(function () { return blockIn(c, sig); }); blockQ = p.catch(function () {}); return p; }
  function blockIn(c, sig) {
    var rows = B.nameBlock(B.child()), mine = {}, hd = {}; hd[HDR] = '1';
    rows.forEach(function (r) { mine[r.url] = 1; });
    function sweep() { return Promise.all(Object.keys(have).filter(function (k) { return isName(k) && !mine[k]; }).map(function (k) { return c.delete(k).then(function () { delete have[k]; }); })); }
    function good(r, blob) { return blob.arrayBuffer().then(function (buf) { return hex(buf).then(function (s) { return r.sha && s.indexOf(r.sha) === 0 ? { buf: buf, type: blob.type || 'audio/mp4', sum: s } : null; }); }); }
    function mineOf(r) { return caches.match(r.url).then(function (x) { return x && x.status === 200 ? x.blob().then(function (b) { return good(r, b); }) : null; }).catch(function () { return null; }); }
    if (rows.every(function (r) { return have[r.url]; })) return sweep();
    var inHand = B.blockHeld(rows);   // the page asked for it a moment ago, for the greeting itself
    return Promise.all(rows.map(function (r, i) { return inHand ? good(r, inHand[i]) : mineOf(r); })).then(function (got) {
      if (got.every(Boolean)) return got;
      return B.askBlock(rows, sig, hd).then(function (bs) { return Promise.all(bs.map(function (b, i) { return good(rows[i], b); })); });
    }).then(function (got) {
      if (!got.every(Boolean)) return null;
      return Promise.all(rows.map(function (r, i) { return store(c, [r.url, got[i].buf.byteLength, got[i].sum], got[i]); })).then(sweep);
    });
  }
  // told at the start (settle), when the child is named anew and when the network is back
  off.keepBlock = function () {
    if (!off.isReady() || !whole('core') || !off.online() || job) return Promise.resolve(null);
    return B.blockWait().then(function () { return caches.open(STORE); }).then(function (c) { return B.inCalm(function (sig) { return keepNames(c, sig); }); }).catch(function () { return null; });   // in the calm: no sound of the page waits for it
  };

  // ---------- downloading: one job at a time, a few requests at a time; the document is kept last (a kept document means a whole core) ----------
  function run(j) {
    var rows = rowsOf(j.members), doc = idx.files[idx.at[idx.doc]], need = [], last = null, late = [];   // late (ORDER KIDS14, H2): the files of the memorizer's parts, asked after the document (see below)
    // what is missing, piece by piece, a piece's recitation before its own files (so that a piece is whole only after its recitation was tried)
    (function () { var seen = {}; j.softOpen = {}; j.sure = {}; j.members.forEach(function (m) { var f = idx.pieces[m].files.map(function (i) { return idx.files[i]; }).filter(function (row) { return !has(row); });
      f.filter(soft).concat(f.filter(function (row) { return !soft(row); })).forEach(function (row) { if (seen[row[0]]) return; seen[row[0]] = 1; (idx.pieces[m].strict ? late : need).push(row); if (soft(row)) { j.softOpen[keyOf(row[0])] = 1; if (idx.pieces[m].strict) j.sure[keyOf(row[0])] = 1; } }); }); })();
    if (need.indexOf(doc) >= 0) { need = need.filter(function (row) { return row !== doc; }); last = doc; }
    j.total = rows.reduce(function (a, row) { return a + row[1]; }, 0);
    j.done = j.total - need.concat(late).reduce(function (a, row) { return a + row[1]; }, 0) - (last ? last[1] : 0);
    j.asked = need.length + late.length + (last ? 1 : 0); emit(true);
    if (!need.length && !late.length && !last) { settleRecord(j.members, !!j.auto); return Promise.resolve({ ok: true, asked: 0 }); }
    if (!off.online()) { j.softOpen = {}; settleRecord(j.members); return Promise.resolve({ ok: false, why: 'needNet' }); }
    return room(j.total - j.done).then(function (ok) {
      if (!ok) return { ok: false, why: 'noSpace' };
      persistOnce(); halted = false;
      ctl = window.AbortController ? new AbortController() : null;
      var sig = ctl ? ctl.signal : null;
      B.keptAny = true; if (B.worker && !j.auto) B.worker(true);   // ORDER KIDS14, H4: for a download that began by itself, when it is whole (off.auto)
      return caches.open(STORE).then(function (c) {
        var list = need, i = 0, bad = null, pool = [], n = j.slow ? 1 : PAR, k;
        function one() {
          if (bad || gone(sig) || i >= list.length) return Promise.resolve();
          var row = list[i++];
          if (soft(row)) return askFor(j, sig, function (s) { return j.sure[keyOf(row[0])] ? keepSure(c, row, s, 0) : keepSoft(c, row, s); })
            .then(function (got) { if (got === 'kept') { off.count.recited++; j.done += row[1]; } else if (got === 'refused') { off.count.refused++; j.softLeft = (j.softLeft || 0) + 1; } },
              function (e) { if (gone(sig)) return; if (why(e) === 'noSpace') { bad = bad || 'noSpace'; return; }
                if (j.sure[keyOf(row[0])] && !(e && e.http)) { bad = bad || (off.online() ? 'failed' : 'needNet'); return; }   // a part's file and the network failed after its tries: the job ends and says so
                off.count.missed++; j.softLeft = (j.softLeft || 0) + 1; })   // not had: a story is not held back; a part stays partly downloaded
            .then(function () { delete j.softOpen[keyOf(row[0])]; emit(); return one(); });
          return askFor(j, sig, function (s) { return keep(c, row, s); }).then(function (x) { if (x === null) return; j.done += row[1]; emit(); })
            .then(one, function (e) { if (!gone(sig)) bad = bad || why(e); });
        }
        function lanes(rows) { list = rows; i = 0; pool = []; for (k = 0; k < n; k++) pool.push(one()); return Promise.all(pool); }
        function cut() { return gone(sig) ? { ok: false, why: 'stopped' } : bad ? { ok: false, why: bad } : null; }
        return keepIndex(c).then(function () { return keepParts(c); }).then(function () { return lanes(need); }).then(function () {
          var out = cut(); if (out) return out;
          // ORDER KIDS16, N1: the child's greeting is in before the document (a device that opens with no network greets its child); it never holds a download back
          return (off.online() ? keepNames(c, sig).catch(function () { return null; }) : Promise.resolve()).then(function () { return gone(sig) ? null : last ? askFor(j, sig, function (s) { return keep(c, last, s); }).then(function (x) { if (x !== null) j.done += last[1]; }) : null; }).then(function () {
            if (gone(sig)) return cut();
            // ORDER KIDS14, H2: a part of the memorizer is a hundred megabytes and more, all thirty some gigabytes: the core is made whole
            // (its document in) before they are asked for, so that each part reads downloaded, and works, as soon as its own last file is in
            if (!late.length) return { ok: true, asked: j.asked };
            emit(true); return lanes(late).then(function () { return cut() || { ok: true, asked: j.asked }; });
          });
        });
      });
    }).catch(function (e) { return { ok: false, why: gone(ctl && ctl.signal) ? 'stopped' : why(e) }; }).then(function (out) { j.softOpen = {}; if (j.softLeft) out.recitationLeft = j.softLeft; settleRecord(j.members, !!j.auto); hzLeft(j.members, out.ok); return out; });
  }
  function pump() {
    if (job || !jobs.length) return;
    job = jobs.shift();
    run(job).then(function (out) { var j = job; job = null; ctl = null; if (j.yielded && !out.ok) out = { ok: false, why: 'yield' }; off.last = { id: j.id, ok: out.ok, why: out.why || null, asked: j.asked || 0, recitationLeft: out.recitationLeft || 0 }; j.res(out); emit(true); pump(); });
  }
  var wiping = null;   // ORDER KIDS14, H2: a delete still at work (a part is a thousand files): a download asked for meanwhile begins after it
  // get(id): keeps a piece (with the core). Resolves { ok } or { ok: false, why: needNet | noSpace | failed | stopped | unsupported }.
  off.get = function (id, opt) {
    if (wiping) return wiping.then(function () { return off.get(id, opt); });
    return off.ready().then(function () {
      if (!isHz(id) || hz) return null;
      var c0 = id === 'hafiz' ? idx.hafiz && idx.hafiz.all : idx.hafiz && idx.hafiz.parts[id.slice(3)];
      return room(c0 ? c0[1] : 0).then(function (ok) { return ok ? off.parts() : 'noSpace'; });   // ORDER KIDS14, H2: no room: nothing is asked, not even the lists
    }).then(function (no) {
      if (no === 'noSpace') return { ok: false, why: 'noSpace' };
      var ms = members(id), all = (job ? [job] : []).concat(jobs), i;
      if (!ms.length) return { ok: false, why: 'failed' };
      var auto = (opt && opt.auto) || null, person = !(opt && opt.slow);
      if (auto && isHeld(id)) return { ok: false, why: 'stopped' };   // stopped between two turns
      for (i = 0; i < all.length; i++) if (all[i].id === id && (auto || !all[i].auto)) return all[i].promise;
      rides(ms).reverse().forEach(function (p) { if (ms.indexOf(p) < 0) ms = [p].concat(ms); });   // the core first; with a part, the memorizer's own piece after it
      var r = rec();
      // ORDER KIDS14, H2: the memorizer's own piece that came along with a part (and was not kept for itself) goes with the last part
      if (idx.hafiz) { if (isHz(id)) { if (!r.want[idx.hafiz.own] && !whole(idx.hafiz.own)) r.ride = 1; } else if (ms.indexOf(idx.hafiz.own) >= 0) delete r.ride; }
      if (auto) { if (!Object.keys(r.want).length) r.lone = 1; } else delete r.lone;
      if (person) free(r, id, ms);   // ORDER KIDS14, H4: asked for by a person: what was stopped or deleted before is at rest again
      ms.forEach(function (m) { r.want[m] = 1; }); put(r);
      var j = { auto: auto, id: id, members: ms, done: 0, total: 0, asked: 0, slow: !!(opt && opt.slow), gate: (opt && opt.gate) || null };
      j.promise = new Promise(function (res) { j.res = res; });
      // ORDER KIDS14, H4: a person's download goes before every one that began by itself: the running one gives way and goes on after it
      if (auto && id !== 'all') { for (i = 0; i < jobs.length && jobs[i].id !== 'all'; i++); jobs.splice(i, 0, j); if (job && job.auto && job.id === 'all') { job.yielded = true; halted = true; cutNow(); } }   // T1: the part the child is about to learn goes before the top-up
      else if (auto) jobs.push(j);
      else { for (i = 0; i < jobs.length && !jobs[i].auto; i++); jobs.splice(i, 0, j); if (job && job.auto) { job.yielded = true; halted = true; cutNow(); } }
      off.last = null; emit(true); pump();
      return j.promise;
    }, function () { return { ok: false, why: off.can() ? (off.online() ? 'failed' : 'needNet') : 'unsupported' }; });
  };
  off.stop = function () {
    // ORDER KIDS14, H4: what a person stops is the download that runs, and those a person asked for behind it; one that would begin by
    // itself stays in its place, unless it is what was stopped
    var q = jobs, r = rec(); jobs = [];
    if (job) hold(r, job.id, job.members);
    q.forEach(function (j) { if (!j.auto) held0(r, j.id); }); put(r);
    q.forEach(function (j) { if (j.auto && !isHeld(j.auto.id, r)) jobs.push(j); else j.res({ ok: false, why: 'stopped' }); });
    halted = true; cutNow();
    emit(true);
  };
  off.busy = function () { return job ? job.id : null; };

  // ---------- ORDER KIDS14, H4: a download that begins by itself ----------
  // Today: the memorizer's open part (part 30) when its map opens. It runs in the slow lane (one file at a time), in the calm only
  // (askFor), and gives way to a person's download. The record's hold says what a person stopped or deleted: that never begins by itself again
  // on this device, until a person downloads it.
  var autos = {};
  off.autoPart = function () { return 'hz.' + (((B.content || {}).hafiz || {}).openAtStart || [30])[0]; };
  function isHeld(id, r) { r = r || rec(); return id === 'all' ? r.all !== 1 : !!(r.hold && r.hold[id]); }
  off.isHeld = function (id) { return isHeld(id); };
  function held0(r, id) { if (!isHz(id) && r.all) r.all = 0; }   // T1: a stop or a delete of anything of "everything" ends the top-up on this device
  function hold(r, id, ms) { var a = off.autoPart(); held0(r, id); if (ms.indexOf(a) >= 0) { r.hold = r.hold || {}; r.hold[a] = 1; } }
  function free(r, id, ms) { var a = off.autoPart(); if (id === 'all' && r.all === 0) r.all = 1; if (r.hold && ms.indexOf(a) >= 0) delete r.hold[a]; }
  off.autoOf = function (id) { return autos[id] || null; };
  // drop(id): the stop on the child's map. It ends that part's own download and no other: when a parent's download runs before it, that one goes on.
  off.drop = function (id) {
    if (job && job.id === id) { off.stop(); return; }
    var r = rec(), q = jobs; hold(r, id, members(id)); put(r); jobs = [];
    q.forEach(function (j) { if (j.id === id) j.res({ ok: false, why: 'stopped' }); else jobs.push(j); });
    emit(true);
  };
  off.fits = function (id) { var S = off.state(id); return room(S.bytes - S.kept); };
  off.auto = function (id, opt) {
    var A = autos[id];
    if (A) { if (opt && opt.consent && !A.consent) { A.consent = true; emit(true); } return A.promise; }
    A = autos[id] = { id: id, consent: !!(opt && opt.consent) };
    function turn() { return isHeld(id) ? { ok: false, why: 'stopped' } : off.get(id, { slow: true, auto: A }).then(function (out) { return out.why === 'yield' ? turn() : out; }); }
    A.promise = Promise.resolve().then(turn).catch(function () { return { ok: false, why: 'failed' }; }).then(function (out) {
      delete autos[id];
      if (out.ok) { var r = rec(); if (r.lone) { delete r.lone; put(r); } B.inCalm(function () { B.worker(true); return Promise.resolve(); }).catch(function () {}); }
      emit(true); return out;
    });
    emit(true); return A.promise;
  };

  // ORDER KIDS14, T1: a device that had kept "everything" (the record's all: 1 once every piece of it was whole; 0 after a person's stop or
  // delete, until everything is downloaded again) and that a landing left short: the new files come by themselves, under the same table as
  // the memorizer's open part (never on mobile data or with "save data"), in the slow lane and the calm. Nothing of it is shown to the child.
  off.topUp = function () {
    if (!off.isReady() || rec().all !== 1 || B.netAsks() || members('all').every(whole)) return Promise.resolve(null);
    return off.fits('all').then(function (ok) { return ok && !B.netAsks() ? off.auto('all') : null; });
  };

  // ---------- deleting ----------
  // A piece's files go, except those another kept piece (or the core) needs. The core goes only with everything.
  // goes(): the rows of these pieces that neither the core nor another kept piece (asked for, or whole) lists.
  function goes(ms, r) {
    var stay = {}, out = [];
    idx.ids.forEach(function (m) { if (ms.indexOf(m) >= 0) return; if (m === 'core' || r.want[m] || whole(m)) idx.pieces[m].files.forEach(function (i) { stay[i] = 1; }); });
    ms.forEach(function (m) { idx.pieces[m].files.forEach(function (i) { if (!stay[i]) { stay[i] = 1; out.push(idx.files[i]); } }); });
    return out;
  }
  // ORDER KIDS14, C2: a kept row whose files are all held by another kept piece (today: the Names while the lessons are kept). Its
  // delete would take nothing from the device and leave the row reading as before, so the sheet offers none while that piece is kept.
  off.held = function (id) {
    if (!off.isReady() || id === 'all' || id === 'core') return false;
    var ms = members(id).filter(function (m) { return m !== 'core'; }), r = rec();
    if (!ms.length || !ms.every(function (m) { return whole(m); })) return false;
    return !goes(ms, r).some(function (row) { return has(row); });
  };
  function wipe(p) { var w = wiping = p.then(function () {}, function () {}).then(function () { if (wiping === w) wiping = null; }); return p; }
  off.del = function (id) {
    if (wiping) return wiping.then(function () { return off.del(id); });
    return wipe(del1(id));
  };
  function del1(id) {
    return off.ready().then(function () { return isHz(id) ? off.parts().catch(function () { return null; }) : null; }).then(function () {
      if (!isHz(id) || hz) { var r0 = rec(); hold(r0, id, members(id)); put(r0); }   // ORDER KIDS14, H4: what a person deletes does not come back by itself
      // a file on its way when the delete is asked for is let land (or is cut) first, so that nothing of the piece is written after it
      var run0 = inJob(id) && job ? job.promise : null; if (inJob(id)) off.stop();
      return run0 ? run0.then(function () {}, function () {}) : null;
    }).then(function () {
      if (isHz(id) && !hz) { emit(true); return; }   // the lists could not be read: nothing is touched
      var r = rec(), own = idx.hafiz ? idx.hafiz.own : null, out;
      // ORDER KIDS14, H2: is a part of the memorizer kept or asked for, other than those being deleted now?
      function partLeft(ms) { return idx.ids.some(function (m) { return idx.pieces[m].strict && ms.indexOf(m) < 0 && (r.want[m] || whole(m)); }) || hzNeeded(); }
      // ORDER KIDS18, O3: "everything" deleted while a chapter of the seerah is kept: the chapter stays, and the core with it
      function apartLeft() { return idx.ids.some(function (m) { return idx.pieces[m].apart && (r.want[m] || whole(m)); }); }
      if (id === 'core' || (id === 'all' && !partLeft([]) && !apartLeft())) return delAll1();
      var ms = members(id).filter(function (m) { return m !== 'core'; });
      // "everything" deleted while a part is kept: the part keeps what it rides on (the core stays anyway; the memorizer's own piece stays for it)
      if (id === 'all' && partLeft([])) { ms = ms.filter(function (m) { return m !== own; }); r.ride = 1; }
      // the last part goes: the memorizer's own piece that only came along goes with it
      if (isHz(id) && r.ride && own && !partLeft(ms)) { ms.push(own); delete r.ride; }
      out = goes(ms, r);
      ms.forEach(function (m) { delete r.want[m]; delete r.done[m]; if (r.left) delete r.left[m]; });
      put(r);
      if (!off.anything()) { emit(true); return; }
      return caches.open(STORE).then(function (c) {
        var at = 0;   // ORDER KIDS14, H2: forty at a time (all thirty parts are some twelve thousand files)
        function some() { if (at >= out.length) return Promise.resolve(); var part = out.slice(at, at + 40); at += 40; return Promise.all(part.map(function (row) { var k = keyOf(row[0]); return c.delete(k).then(function () { delete have[k]; delete sums[k]; }); })).then(some); }
        return some().then(function () { if (!idx.hafiz || hzUsed()) return null; var k = idx.hafiz.file[0]; hzKept = false; delete have[k]; return c.delete(k); });   // no part is kept any more: the lists' file goes too
      }).then(function () { emit(true); });
    });
  }
  // Everything kept goes: the section's store is deleted whole. The child's own data and every other store are not touched.
  off.delAll = function () { return wiping ? wiping.then(off.delAll) : wipe(delAll1()); };
  function delAll1() {
    var run0 = job ? job.promise : Promise.resolve(), rh = rec();   // ORDER KIDS14, H2: what is being written lands (or is cut) first
    hold(rh, 'all', [off.autoPart()]); put(rh);   // ORDER KIDS14, H4: and nothing of it comes back by itself
    off.stop();
    return run0.then(function () {}, function () {}).then(function () { var r = rec(); r.want = {}; r.done = {}; delete r.lone; delete r.ride; delete r.left; put(r); hzKept = false; return caches.delete(STORE); }).catch(function () {}).then(function () { have = {}; sums = {}; B.keptAny = false; off.last = null; emit(true); });
  }

  // ---------- after a landing ----------
  // The section's tag changes with a landing, and with it most addresses. On the first start with the network on, every kept
  // file whose bytes the new index still names is copied to its new address with no request; only files whose bytes really
  // changed are asked for; then the index and, last, the document are replaced, and only then are the old addresses removed.
  // Until all of that is done the old document and its old addresses are whole, so with no network the section still opens.
  function migrate(c, oldKey) {
    return c.match(oldKey).then(function (r) { return r ? r.json() : null; }).catch(function () { return null; }).then(function (old) {
      var r = rec(), bySum = {}, carry = [], halves = [], fetchRows = [], copies = [], was0 = 0, whole1 = 0, doc = idx.files[idx.at[idx.doc]], st = { copied: 0, asked: 0, removed: 0 };
      if (old && old.files) old.files.forEach(function (row) { var k = keyOf(row[0]); if (row[2] && have[k] && (versioned(k) || sums[k] === row[2])) bySum[row[2]] = k; });
      idx.ids.forEach(function (m) {
        var was = old && old.pieces && old.pieces[m], whole0 = !!was && was.files.every(function (i) { var row = old.files[i], k = keyOf(row[0]); return !row[2] || !!have[k]; });
        if (r.want[m] || whole0) carry.push(m);
        if (r.want[m] && !r.done[m] && !whole0) halves.push(m);
        if (was && !was.strict && !was.apart) { was0++; if (whole0) whole1++; }
      });
      if (r.all == null && was0 && whole1 === was0) r.all = 1;   // ORDER KIDS14, T1: kept whole before the record had a word for it
      if (carry.length && carry.indexOf('core') < 0) carry.unshift('core');
      // ORDER KIDS15, O1: a group that names its members (the Names' lessons) and grew. The files of a member this device never had are not asked for by this move,
      // whatever the connection: the top-up of "everything" brings them (never on mobile data, off.topUp), or one tap. The group reads "downloaded in part" until
      // then; the members it had are moved as before, and open with no network (off.itemKept). A file it had whose bytes changed is asked for as before.
      var held = {}, sure = {}, later = {}, grown = [];
      function plain(u) { return u.split('?')[0]; }
      if (old && old.files) {
        old.files.forEach(function (row) { if (have[keyOf(row[0])]) held[plain(row[0])] = 1; });
        rowsOf(carry.filter(function (m) { return !idx.pieces[m].items && halves.indexOf(m) < 0; })).forEach(function (row) { sure[row[0]] = 1; });
        carry.forEach(function (m) { var I = idx.pieces[m].items, n = 0; if (!I || halves.indexOf(m) >= 0) return; Object.keys(I).forEach(function (k) { I[k].forEach(function (i) { var row = idx.files[i]; if (soft(row) || has(row) || bySum[row[2]] || held[plain(row[0])] || sure[row[0]]) return; later[row[0]] = 1; n++; }); }); if (n) grown.push(m); });
      }
      // ORDER KIDS16, C1: a piece that was asked for and never whole (a person stopped its download, or the page was closed in the middle of it). What it has is moved to the
      // new addresses; what it lacks is not asked for by this move, whatever the connection, unless a piece that was whole needs it: one tap brings it, or, on
      // wifi, the slow lane (off.settle below). It reads "downloaded in part" until then.
      if (halves.length) {
        rowsOf(carry.filter(function (m) { return halves.indexOf(m) < 0; })).forEach(function (row) { if (!later[row[0]]) sure[row[0]] = 1; });
        rowsOf(halves).forEach(function (row) { if (!soft(row) && !has(row) && !bySum[row[2]] && !sure[row[0]]) later[row[0]] = 1; });
      }
      rowsOf(carry).forEach(function (row) { if (soft(row) || has(row) || row === doc || later[row[0]]) return; if (bySum[row[2]]) copies.push(row); else fetchRows.push(row); });   // a recitation file keeps its address across a landing: nothing to move; one that is missing is asked for below, quietly
      // a half of the core never brings the document: a kept document means a whole core
      var needDoc = carry.length && !has(doc) && !idx.pieces.core.files.some(function (i) { return later[idx.files[i][0]]; });
      function copyOne(i) {
        if (i >= copies.length) return Promise.resolve();
        var row = copies[i], from = bySum[row[2]];
        return c.match(from).then(function (res) { if (!res) { fetchRows.push(row); return null; } var type = res.headers.get('content-type'); return res.arrayBuffer().then(function (buf) {
          return store(c, row, { buf: buf, type: type }).catch(function (e) { if (why(e) !== 'noSpace') throw e; return c.delete(from).then(function () { delete have[from]; return store(c, row, { buf: buf, type: type }); }); });   // no room for both: moved
        }).then(function () { st.copied++; }); }).then(function () { return copyOne(i + 1); });
      }
      function fetchOne(i) { if (i >= fetchRows.length) return Promise.resolve(); return keep(c, fetchRows[i], null).then(function () { st.asked++; return fetchOne(i + 1); }); }
      return copyOne(0).then(function () { return fetchOne(0); }).then(function () { return keepIndex(c); }).then(function () { hzKept = false; return keepParts(c); })
        .then(function () { return needDoc ? keep(c, doc, null).then(function () { st.asked++; }) : null; })
        .then(function () {
          var live = {}; idx.files.forEach(function (row) { live[keyOf(row[0])] = 1; }); live[IDX + '?v=' + B.V] = 1; if (hz) live[idx.hafiz.file[0]] = 1; B.nameBlock(B.child()).forEach(function (r) { live[r.url] = 1; });
          // ORDER KIDS14, H2: while the parts' lists are not read, a file of another host is never taken for a dead one
          var dead = Object.keys(have).filter(function (k) { return !live[k] && !(far(k) && !hz && hzUsed()); });   // ORDER KIDS16, V1: on a device that keeps no part, a recitation no lesson and no story names any more goes too
          return Promise.all(dead.map(function (k) { return c.delete(k).then(function () { delete have[k]; delete sums[k]; st.removed++; }); }));
        }).then(function () { carry.forEach(function (m) { r.want[m] = 1; }); grown.forEach(function (m) { delete r.done[m]; }); put(r); settleRecord(carry, true); st.halves = halves.filter(function (m) { return !idx.pieces[m].strict; }); return st; });
    });
  }
  // The same tag, another index: a file was replaced with no change of tag (the owner's words, or one of the app's own files).
  // Every kept file whose address the new index gives other bytes, or no longer names, is removed; the pieces it leaves short
  // are made whole below.
  function sameTag(c, mine) {
    return c.match(mine).then(function (r) { return r ? r.text() : ''; }).catch(function () { return ''; }).then(function (t) {
      var st = { copied: 0, asked: 0, removed: 0 }, old = null, dead = [];
      if (t === idx.raw) { idxKept = true; if (idx.hafiz && have[idx.hafiz.file[0]]) hzKept = true; return keepParts(c).then(function () { return st; }); }   // the index names the lists' sum: the same index, the same lists
      try { old = JSON.parse(t); } catch (e) {}
      if (old && old.files) old.files.forEach(function (row) { var i = idx.at[row[0]], k = keyOf(row[0]); if (have[k] && versioned(k) && (i == null || idx.files[i][2] !== row[2])) dead.push(k); });
      return Promise.all(dead.map(function (k) { return c.delete(k).then(function () { delete have[k]; st.removed++; }); })).then(function () { idxKept = false; return keepIndex(c); }).then(function () { hzKept = false; return keepParts(c); }).then(function () { return st; });
    });
  }
  // ---------- the parents' sheet (order KIDS11, part O3): opened from a row of the parents' corner, behind its gate ----------
  // Every word is a string the lead placed (content.copy parents.offline.*). A size is megabytes, rounded to the nearest whole one and never less than 1; a
  // number or a percentage stands in a run of its own (bdi), never in the same run as the words around it.
  var h = B.h, t = B.t;
  function mb(n) { return B.num(Math.max(1, Math.round(n / 1048576))); }
  // ORDER KIDS14, H3: a size as the sheet writes it: megabytes, and from 1,024 megabytes gigabytes with one decimal (the Arabic decimal sign)
  function gb(n) { return B.num((n / 1073741824).toFixed(1).replace('.', String.fromCharCode(0x066B))); }
  off.size = function (n) { return n >= 1073741824 ? withNum(t('parents.offline.sizeGb'), 'n', gb(n)) : withNum(t('parents.offline.size'), 'n', mb(n)); };
  function withNum(str, key, val) {
    var parts = String(str == null ? '' : str).split('{' + key + '}'), s = h('span', { class: 'of-run' });
    parts.forEach(function (p, i) { if (i) s.appendChild(h('bdi', { class: 'of-n', text: val })); if (p) s.appendChild(document.createTextNode(p)); });
    return s;
  }
  B.screens.offline = function () {
    var body = h('div', { class: 'body pr-body of-body' }), el = h('section', null, h('div', { class: 'plate', style: 'background-image:' + B.url('entry') }), B.bar(t('parents.offline.title'), { end: h('span', { style: 'width:calc(46 * var(--u))' }) }), body);
    var rows = {}, usedEl = null, delAllBtn = null, sw = null, unsub = null, gone = false, msgs = {}, hzEl = null, hzOpen = false, hzAt = 0, srEl = null, srOpen = false;
    function card(title, cls) { var c = h('div', { class: 'panel pr-card of-card ' + (cls || '') }, title ? h('h2', { text: title }) : null); body.appendChild(c); return c; }
    function line(key, cls, ic) { return h('p', { class: 'read small of-line ' + (cls || '') }, ic ? B.icon(ic) : null, h('span', { text: t(key) })); }
    function act(id, what, cls, label, fn) { return h('button', { class: 'btn s ' + cls, type: 'button', 'data-act': 'of-' + what, 'data-piece': id, onclick: fn }, h('span', { text: label })); }
    function get(id) {
      delete msgs[id];
      off.get(id).then(function (out) {
        if (gone) return;
        if (!out.ok && out.why !== 'stopped') msgs[id] = t('parents.offline.' + (out.why === 'noSpace' ? 'noSpace' : out.why === 'needNet' ? 'needNet' : out.why === 'unsupported' ? 'unsupported' : 'failed'));
        paint();
      });
      paint();
    }
    function row(box, id, title, extra) {
      var r = { id: id, state: h('span', { class: 'of-state' }), size: h('span', { class: 'of-size' }), acts: h('div', { class: 'of-acts' }), bar: h('span', { class: 'of-bar', hidden: true }, h('i')), msg: h('p', { class: 'of-msg', role: 'status', hidden: true }) };
      r.el = h('div', { class: 'of-row', 'data-piece': id }, h('div', { class: 'of-what' }, h('b', null, h('span', { text: title }), extra || null), h('small', null, r.state, r.size)), r.acts, r.bar, r.msg);
      box.appendChild(r.el); rows[id] = r; return r;
    }
    function paintRow(r) {
      var S = off.state(r.id), mine = off.busy() === r.id, keptElse = false;
      r.el.setAttribute('data-state', S.state); r.el.setAttribute('data-bytes', String(S.bytes));
      r.state.textContent = '';
      if (S.state === 'busy') r.state.appendChild(withNum(t('parents.offline.state.busy'), 'p', B.pct(S.p))); else r.state.textContent = t('parents.offline.state.' + S.state);
      r.size.textContent = ''; r.size.appendChild(off.size(S.bytes));
      r.bar.hidden = S.state !== 'busy'; r.bar.firstChild.style.inlineSize = S.p + '%';
      r.acts.textContent = '';
      if (S.state === 'busy') { if (mine || !off.busy()) r.acts.appendChild(act(r.id, 'stop', 'quiet', t('parents.offline.stop'), function () { off.stop(); paint(); })); }
      else {
        if (S.state !== 'done') r.acts.appendChild(act(r.id, S.state === 'stale' ? 'update' : 'get', 'leaf', t('parents.offline.' + (S.state === 'stale' ? 'update' : 'get')), function () { get(r.id); }));
        // the core goes only with everything: its own delete button stands only while nothing else is kept
        if (r.id === 'core') idx.ids.forEach(function (m) { if (m !== 'core' && off.state(m).have > 0 && off.state(m).state !== 'none') keptElse = true; });
        // ORDER KIDS14, C2: nor does a row whose files another kept piece holds, while that piece is kept
        if (S.state !== 'none' && !(r.id === 'core' && keptElse) && !(S.state === 'done' && off.held(r.id))) r.acts.appendChild(act(r.id, 'delete', 'quiet', t('parents.offline.delete'), function () { delete msgs[r.id]; off.del(r.id).then(function () { if (!gone) paint(); }); }));
      }
      var said = msgs[r.id] || (S.left && !off.busy() ? t('parents.offline.hafiz.left') : '');   // ORDER KIDS14, H3: some of a part's files were refused or not had
      r.msg.hidden = !said; r.msg.textContent = said;
    }
    // ORDER KIDS14, H3. The little memorizer's parts: one row with how many are kept, closed at first; open, all of them and then the
    // thirty in the memorizer's own order, each named by the memorizer's own naming function. Closed it costs a count and nothing more:
    // the thirty rows are made at the first opening and painted only while they are open.
    function hzPaint() {
      if (!hzEl) return;
      var K = off.partsKept();
      hzEl.count.textContent = ''; hzEl.count.appendChild(hzCount(K.n, K.total));
      hzEl.size.textContent = ''; if (K.bytes) hzEl.size.appendChild(off.size(K.bytes));
      hzEl.row.setAttribute('data-kept', String(K.n)); hzEl.row.setAttribute('data-bytes', String(K.bytes));
      hzEl.btn.setAttribute('aria-expanded', String(hzOpen)); hzEl.btn.firstChild.textContent = t(hzOpen ? 'parents.offline.hafiz.hide' : 'parents.offline.hafiz.show');
      hzEl.list.hidden = !hzOpen; hzEl.row.setAttribute('data-open', hzOpen ? '1' : '0');
    }
    function hzCount(n, total) {   // two numbers in one line, each in its own run
      var s = h('span', { class: 'of-run' });
      t('parents.offline.hafiz.count').split(/(\{n\}|\{total\})/).forEach(function (p) { if (p === '{n}' || p === '{total}') s.appendChild(h('bdi', { class: 'of-n', text: B.num(p === '{n}' ? n : total) })); else if (p) s.appendChild(document.createTextNode(p)); });
      return s;
    }
    function hzToggle() {
      if (hzOpen) { hzOpen = false; paint(); return; }
      var my = ++hzAt; hzEl.btn.disabled = true;
      B.need('hafiz').then(function () {
        if (gone || my !== hzAt) return; hzEl.btn.disabled = false; hzOpen = true;
        if (!rows.hafiz) {
          row(hzEl.list, 'hafiz', t('parents.offline.hafiz.all'));
          off.partsOrder().forEach(function (n) {
            var r = row(hzEl.list, 'hz.' + n, B.Hafiz.juzName(n)); r.el.setAttribute('data-juz', String(n));
            if ('hz.' + n === off.autoPart()) r.el.appendChild(h('p', { class: 'read small of-auto', text: B.fill(t('parents.offline.hafiz.autoNote'), { juz: B.Hafiz.juzName(n) }) }));   // ORDER KIDS14, H4
          });
        }
        paint();
      }, function () { if (!gone) hzEl.btn.disabled = false; });
    }
    // the sentence of what is kept ends with the size's own words: from a gigabyte those are changed for the gigabytes' words
    function usedLine(n) {
      var s = t('parents.offline.used'), z = t('parents.offline.size'), i = s.indexOf(z), out;
      if (n < 1073741824 || i < 0) return withNum(s, 'n', n ? mb(n) : B.num(0));
      out = h('span', { class: 'of-run' }); out.appendChild(document.createTextNode(s.slice(0, i))); out.appendChild(off.size(n)); out.appendChild(document.createTextNode(s.slice(i + z.length))); return out;
    }
    function hzGroup() {
      if (!idx.hafiz) return;
      var b = card(t('parents.offline.hafiz.title'), 'of-hafiz'); b.appendChild(line('parents.offline.hafiz.body', 'of-note'));
      hzEl = { count: h('b'), size: h('span', { class: 'of-size' }), list: h('div', { class: 'of-hzlist', id: 'of-hzlist', hidden: true }), btn: h('button', { class: 'btn s quiet', type: 'button', 'data-act': 'of-parts', 'aria-controls': 'of-hzlist', 'aria-expanded': 'false', onclick: hzToggle }, h('span')) };
      hzEl.row = h('div', { class: 'of-row of-hzrow' }, h('div', { class: 'of-what' }, hzEl.count, h('small', null, hzEl.size)), h('div', { class: 'of-acts' }, hzEl.btn));
      b.appendChild(hzEl.row); b.appendChild(hzEl.list);
    }
    // ORDER KIDS18, O3. The seerah: one row with how many of its chapters are kept, closed at first; open, all of them and then each
    // chapter by its title, with its size written before the tap.
    function isSr(k) { return k === 'seerah' || k.indexOf('sr.') === 0; }
    function srPaint() {
      if (!srEl) return;
      var ids = off.chapters(), n = 0, bytes = 0;
      ids.forEach(function (m) { var S = off.state(m); if (S.state === 'done') n++; if (S.state !== 'none') bytes += S.kept; });
      srEl.count.textContent = ''; srEl.count.appendChild(hzCount(n, ids.length)); srEl.size.textContent = ''; if (bytes) srEl.size.appendChild(off.size(bytes));
      srEl.row.setAttribute('data-kept', String(n)); srEl.row.setAttribute('data-open', srOpen ? '1' : '0'); srEl.btn.setAttribute('aria-expanded', String(srOpen)); srEl.btn.firstChild.textContent = t(srOpen ? 'parents.offline.hafiz.hide' : 'parents.offline.hafiz.show'); srEl.list.hidden = !srOpen;
    }
    function srToggle() { srOpen = !srOpen; if (srOpen && !rows.seerah) { row(srEl.list, 'seerah', t('parents.offline.hafiz.all')); off.chapters().forEach(function (m) { row(srEl.list, m, idx.pieces[m].name); }); } paint(); }
    function srGroup() {
      if (!off.chapters().length) return;
      var b = card(t('home.seerah'), 'of-seerah');
      srEl = { count: h('b'), size: h('span', { class: 'of-size' }), list: h('div', { class: 'of-hzlist', id: 'of-srlist', hidden: true }), btn: h('button', { class: 'btn s quiet', type: 'button', 'data-act': 'of-chapters', 'aria-controls': 'of-srlist', 'aria-expanded': 'false', onclick: srToggle }, h('span')) };
      srEl.row = h('div', { class: 'of-row of-hzrow' }, h('div', { class: 'of-what' }, srEl.count, h('small', null, srEl.size)), h('div', { class: 'of-acts' }, srEl.btn)); b.appendChild(srEl.row); b.appendChild(srEl.list);
    }
    function paint() {
      if (gone || !off.isReady()) return;
      Object.keys(rows).forEach(function (k) { if (isSr(k) ? srOpen : hzOpen || !isHz(k)) paintRow(rows[k]); });
      hzPaint(); srPaint();
      var used = off.used();
      if (usedEl) { usedEl.textContent = ''; usedEl.appendChild(usedLine(used)); usedEl.setAttribute('data-bytes', String(used)); }
      if (delAllBtn) delAllBtn.hidden = !off.anything();
      if (sw) sw.setAttribute('aria-checked', String(off.marks()));
      el.setAttribute('data-busy', off.busy() || ''); el.setAttribute('data-used', String(used));
    }
    function build() {
      var b, ids;
      b = card(null, 'of-all'); row(b, 'all', t('parents.offline.all'));
      b = card(null, 'of-core'); row(b, 'core', t('parents.offline.core')); b.appendChild(line('parents.offline.coreNote', 'of-note'));
      b = card(t('parents.offline.sections'), 'of-secs'); off.sections().forEach(function (s) { row(b, s.id, t(s.title)); });
      b = card(t('parents.offline.shelves'), 'of-shelves'); ids = off.shelves();
      Object.keys(ids).forEach(function (k) { row(b, 'shelf.' + k, t(ids[k].title), h('bdi', { class: 'of-count', text: B.num(ids[k].stories.length) })); });
      srGroup(); hzGroup();
      b = card(null, 'of-used'); usedEl = h('p', { class: 'read small of-line' }); b.appendChild(usedEl);
      delAllBtn = h('button', { class: 'btn s coral', type: 'button', 'data-act': 'of-delete-all', onclick: function () {
        B.sheet({ name: 'of-delete-all', icon: 'trash', title: t('parents.offline.deleteAll'), body: t('parents.offline.deleteAllBody'),
          actions: [{ label: t('parents.offline.deleteAll'), cls: 'coral', act: 'of-delete-all-do', run: function () { msgs = {}; off.delAll().then(function () { if (!gone) paint(); }); } }, { label: t('common.cancel'), cls: 'quiet', act: 'of-delete-all-cancel' }] });
      } }, B.icon('trash'), h('span', { text: t('parents.offline.deleteAll') }));
      b.appendChild(delAllBtn);
      b = card(null, 'of-child');
      sw = h('button', { class: 'pr-line pr-swrow', type: 'button', role: 'switch', 'data-act': 'of-marks', onclick: function () { off.marks(!off.marks()); paint(); } }, h('span', { text: t('parents.offline.child.title') }), h('span', { class: 'pr-sw', 'aria-hidden': 'true' }, h('i')));
      b.appendChild(sw); b.appendChild(line('parents.offline.child.body', 'of-note'));
      paint(); unsub = off.on(paint);
    }
    var intro = card(null, 'of-intro');
    if (!off.can()) { intro.appendChild(line('parents.offline.unsupported', 'of-unsupported')); el.setAttribute('data-off', 'unsupported'); }
    else {
      intro.appendChild(line('parents.offline.body')); intro.appendChild(line('parents.offline.wifi', 'of-wifi'));
      off.ready().then(function () { if (gone) return; el.setAttribute('data-off', 'ready'); build(); }, function () { if (gone) return; el.setAttribute('data-off', 'no-index'); intro.appendChild(line('parents.offline.needNet', 'of-need')); });
    }
    return { el: el, leave: function () { gone = true; B.offOpen = false; if (unsub) unsub(); } };
  };

  // ORDER KIDS16, C1: after a landing, on a connection where a download may begin by itself (the table of the memorizer's open part: never on mobile data, with
  // "save data", or in a browser that names no connection), what stood half downloaded is completed in the slow lane, file by file and in the calm; a change
  // of the connection holds it (askFor). The top-up of "everything" covers it when that was kept whole.
  function goOn(ms) {
    if (!ms || B.netAsks() || rec().all === 1) return;
    ms.forEach(function (m) { if (!whole(m) && rec().want[m]) off.fits(m).then(function (ok) { if (ok && !B.netAsks()) off.auto(m); }).catch(function () {}); });
  }

  // settle(): called once at the start when something is kept and the network is on. Resolves what it did.
  off.settle = function () {
    if (!off.can() || !off.online()) return Promise.resolve(null);
    return off.ready().then(function () {
      if (!off.anything() || hzNeeded()) return null;   // ORDER KIDS14, H2: something of a part is kept and its lists could not be read now: nothing is moved, the next start tries again
      var mine = IDX + '?v=' + B.V, old = Object.keys(have).filter(function (k) { return k.indexOf(IDX) === 0 && k !== mine; }), same = !!have[mine];
      return caches.open(STORE).then(function (c) {
        return (old.length && !same ? migrate(c, old[0]) : same ? sameTag(c, mine) : keepIndex(c).then(function () { return null; })).then(function (st) {
          // a kept piece left short (a changed file of the app's under the same tag, or a landing's fetch that failed) is made whole quietly
          var r = rec(), short = idx.ids.filter(function (m) { return r.want[m] && r.done[m] && !whole(m); });
          off.settled = st || { copied: 0, asked: 0, removed: 0 };
          emit(true);
          // a kept piece whose recitation is not all there (it could not be had, or its story is new to this device's index) is asked
          // for again quietly, at most once a day on this device
          var lack = idx.ids.filter(function (m) { return r.want[m] && short.indexOf(m) < 0 && whole(m) && softLack(m); });
          if (lack.length && Date.now() - (r.softAt || 0) < 86400000) lack = [];
          if (lack.length) { r.softAt = Date.now(); put(r); }
          off.keepBlock();   // ORDER KIDS16, N1
          if (!short.length && !lack.length) { off.topUp(); goOn(st && st.halves); return off.settled; }   // ORDER KIDS14, T1
          return short.concat(lack).reduce(function (p, m) { return p.then(function () { return off.get(m, { slow: true }); }); }, Promise.resolve()).then(function () { off.topUp(); goOn(st && st.halves); return off.settled; });
        });
      });
    }).catch(function () { return null; });
  };
})();
