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

  // ---------- what this browser can do, and the record on the device ----------
  off.can = function () { try { return !!(window.caches && caches.open && window.crypto && crypto.subtle && crypto.subtle.digest && window.fetch && window.Response); } catch (e) { return false; } };
  off.online = function () { return navigator.onLine !== false && !B.netDown; };
  function rec() { var r = LS.get(REC, null); if (!r || typeof r !== 'object') r = {}; if (!r.want || typeof r.want !== 'object') r.want = {}; if (!r.done || typeof r.done !== 'object') r.done = {}; return r; }
  function put(r) { LS.set(REC, r); }
  off.marks = function (v) { var r = rec(); if (v === undefined) return r.marks !== false; r.marks = !!v; put(r); emit(true); return r.marks; };
  off.on = function (fn) { subs.push(fn); return function () { subs = subs.filter(function (x) { return x !== fn; }); }; };
  var emitT = 0;
  function emit(now) {
    if (emitT && !now) return;
    if (emitT) { clearTimeout(emitT); emitT = 0; }
    var go = function () { emitT = 0; subs.slice().forEach(function (fn) { try { fn(); } catch (e) {} }); };
    if (now) go(); else emitT = setTimeout(go, 160);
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
  off.ready = function () { if (!off.can()) return Promise.reject(new Error('unsupported')); return Promise.all([off.index(), loadHave()]).then(function () { return off; }); };
  off.isReady = function () { return !!(idx && have); };
  off.anything = function () { return !!have && Object.keys(have).length > 0; };

  // ---------- pieces ----------
  function members(id) {
    if (!idx) return [];
    if (id === 'all') return idx.ids.slice();
    if (id === 'stories') return idx.ids.filter(function (m) { return m.indexOf('st.') === 0; });
    if (id.indexOf('shelf.') === 0) { var sh = idx.shelves[id.slice(6)]; return sh ? sh.stories.map(function (s) { return 'st.' + s; }).filter(function (m) { return !!idx.pieces[m]; }) : []; }
    return idx.pieces[id] ? [id] : [];
  }
  function rowsOf(ms) { var seen = {}, out = []; ms.forEach(function (m) { idx.pieces[m].files.forEach(function (i) { if (!seen[i]) { seen[i] = 1; out.push(idx.files[i]); } }); }); return out; }
  // whole: every file of the piece's own is kept. Its recitation rows are not counted: they never hold a piece back.
  function whole(m) { var f = idx.pieces[m].files, i; for (i = 0; i < f.length; i++) if (!soft(idx.files[f[i]]) && !has(idx.files[f[i]])) return false; return true; }
  function softLack(m) { var f = idx.pieces[m].files, i; for (i = 0; i < f.length; i++) if (soft(idx.files[f[i]]) && !has(idx.files[f[i]])) return true; return false; }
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
  // state: the piece's state now. files and bytes: what it is made of (a piece other than the core: what it needs beyond the core).
  off.state = function (id) {
    var S = { id: id, state: 'none', files: 0, have: 0, bytes: 0, kept: 0, p: 0 };
    if (!off.isReady()) return S;
    var r = rec(), ms = members(id), all = ms.length > 0, stale = false, any = false;
    rowsOf(ms).forEach(function (row) { S.files++; S.bytes += row[1]; if (has(row)) { S.have++; S.kept += row[1]; } });
    ms.forEach(function (m) { var s = base(m, r); if (s !== 'done') all = false; if (s === 'stale') stale = true; if (s !== 'none') any = true; });
    // ORDER KIDS12, C1: nothing reads kept while the core is not whole. A piece other than the core that is whole itself takes the core's
    // lack as its own: in its job it stays busy until the core's last file (the document, kept last) is in; with no job it reads as the core does.
    if (all && ms.indexOf('core') < 0 && base('core', r) !== 'done') { all = false; if (base('core', r) === 'stale') stale = true; }
    S.state = all ? 'done' : stale ? 'stale' : any ? 'part' : 'none';
    var j = inJob(id);
    if (j && S.state === 'done' && !(j === job && j.softOpen && rowsOf(ms).some(function (row) { return soft(row) && j.softOpen[keyOf(row[0])]; }))) j = null;   // whole, and none of its recitation is still on its way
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
        return c.put(row[0], copy).then(function () { have[row[0]] = 1; return 'kept'; });
      });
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
  function settleRecord(ms) {
    var r = rec();
    ms.forEach(function (m) {
      if (whole(m)) { r.done[m] = idx.tag; return; }
      var f = idx.pieces[m].files, i, any = false; for (i = 0; i < f.length && !any; i++) any = has(idx.files[f[i]]);
      if (!any) { delete r.want[m]; delete r.done[m]; }
    });
    put(r);
  }

  // ---------- downloading: one job at a time, a few requests at a time; the document is kept last (a kept document means a whole core) ----------
  function run(j) {
    var rows = rowsOf(j.members), doc = idx.files[idx.at[idx.doc]], need = [], last = null;
    // what is missing, piece by piece, a piece's recitation before its own files (so that a piece is whole only after its recitation was tried)
    (function () { var seen = {}; j.softOpen = {}; j.members.forEach(function (m) { var f = idx.pieces[m].files.map(function (i) { return idx.files[i]; }).filter(function (row) { return !has(row); });
      f.filter(soft).concat(f.filter(function (row) { return !soft(row); })).forEach(function (row) { if (seen[row[0]]) return; seen[row[0]] = 1; need.push(row); if (soft(row)) j.softOpen[keyOf(row[0])] = 1; }); }); })();
    if (need.indexOf(doc) >= 0) { need = need.filter(function (row) { return row !== doc; }); last = doc; }
    j.total = rows.reduce(function (a, row) { return a + row[1]; }, 0);
    j.done = j.total - need.reduce(function (a, row) { return a + row[1]; }, 0) - (last ? last[1] : 0);
    j.asked = need.length + (last ? 1 : 0); emit(true);
    if (!need.length && !last) { settleRecord(j.members); return Promise.resolve({ ok: true, asked: 0 }); }
    if (!off.online()) { j.softOpen = {}; settleRecord(j.members); return Promise.resolve({ ok: false, why: 'needNet' }); }
    return room(j.total - j.done).then(function (ok) {
      if (!ok) return { ok: false, why: 'noSpace' };
      persistOnce(); halted = false;
      ctl = window.AbortController ? new AbortController() : null;
      var sig = ctl ? ctl.signal : null;
      B.keptAny = true; if (B.worker) B.worker(true);
      return caches.open(STORE).then(function (c) {
        var i = 0, bad = null, pool = [], n = j.slow ? 1 : PAR, k;
        function one() {
          if (bad || gone(sig) || i >= need.length) return Promise.resolve();
          var row = need[i++];
          if (soft(row)) return (j.gate ? j.gate() : Promise.resolve()).then(function () { if (gone(sig)) return null; return keepSoft(c, row, sig); })
            .then(function (got) { if (got === 'kept') { off.count.recited++; j.done += row[1]; } else if (got === 'refused') { off.count.refused++; j.softLeft = (j.softLeft || 0) + 1; } },
              function (e) { if (gone(sig)) return; if (why(e) === 'noSpace') { bad = bad || 'noSpace'; return; } off.count.missed++; j.softLeft = (j.softLeft || 0) + 1; })   // not had: the piece is not held back
            .then(function () { delete j.softOpen[keyOf(row[0])]; emit(); return one(); });
          return (j.gate ? j.gate() : Promise.resolve()).then(function () { if (gone(sig)) return null; return keep(c, row, sig).then(function () { j.done += row[1]; emit(); }); })
            .then(one, function (e) { if (!gone(sig)) bad = bad || why(e); });
        }
        return keepIndex(c).then(function () { for (k = 0; k < n; k++) pool.push(one()); return Promise.all(pool); }).then(function () {
          if (gone(sig)) return { ok: false, why: 'stopped' };
          if (bad) return { ok: false, why: bad };
          return (last ? keep(c, last, sig).then(function () { j.done += last[1]; }) : Promise.resolve()).then(function () { return { ok: true, asked: j.asked }; });
        });
      });
    }).catch(function (e) { return { ok: false, why: gone(ctl && ctl.signal) ? 'stopped' : why(e) }; }).then(function (out) { j.softOpen = {}; if (j.softLeft) out.recitationLeft = j.softLeft; settleRecord(j.members); return out; });
  }
  function pump() {
    if (job || !jobs.length) return;
    job = jobs.shift();
    run(job).then(function (out) { var j = job; job = null; ctl = null; off.last = { id: j.id, ok: out.ok, why: out.why || null, asked: j.asked || 0, recitationLeft: out.recitationLeft || 0 }; j.res(out); emit(true); pump(); });
  }
  // get(id): keeps a piece (with the core). Resolves { ok } or { ok: false, why: needNet | noSpace | failed | stopped | unsupported }.
  off.get = function (id, opt) {
    return off.ready().then(function () {
      var ms = members(id), all = (job ? [job] : []).concat(jobs), i;
      if (!ms.length) return { ok: false, why: 'failed' };
      for (i = 0; i < all.length; i++) if (all[i].id === id) return all[i].promise;
      if (ms.indexOf('core') < 0) ms = ['core'].concat(ms);
      var r = rec(); ms.forEach(function (m) { r.want[m] = 1; }); put(r);
      var j = { id: id, members: ms, done: 0, total: 0, asked: 0, slow: !!(opt && opt.slow), gate: (opt && opt.gate) || null };
      j.promise = new Promise(function (res) { j.res = res; });
      jobs.push(j); off.last = null; emit(true); pump();
      return j.promise;
    }, function () { return { ok: false, why: off.can() ? (off.online() ? 'failed' : 'needNet') : 'unsupported' }; });
  };
  off.stop = function () {
    var q = jobs; jobs = []; q.forEach(function (j) { j.res({ ok: false, why: 'stopped' }); });
    halted = true; if (ctl) { try { ctl.abort(); } catch (e) {} }
    emit(true);
  };
  off.busy = function () { return job ? job.id : null; };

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
  off.del = function (id) {
    return off.ready().then(function () {
      if (id === 'all' || id === 'core') return off.delAll();
      var ms = members(id).filter(function (m) { return m !== 'core'; }), r = rec(), out;
      if (inJob(id)) off.stop();
      out = goes(ms, r);
      ms.forEach(function (m) { delete r.want[m]; delete r.done[m]; });
      put(r);
      if (!off.anything()) { emit(true); return; }
      return caches.open(STORE).then(function (c) { return Promise.all(out.map(function (row) { var k = keyOf(row[0]); return c.delete(k).then(function () { delete have[k]; delete sums[k]; }); })); }).then(function () { emit(true); });
    });
  };
  // Everything kept goes: the section's store is deleted whole. The child's own data and every other store are not touched.
  off.delAll = function () {
    off.stop();
    var r = rec(); r.want = {}; r.done = {}; put(r);
    return caches.delete(STORE).catch(function () {}).then(function () { have = {}; sums = {}; B.keptAny = false; off.last = null; emit(true); });
  };

  // ---------- after a landing ----------
  // The section's tag changes with a landing, and with it most addresses. On the first start with the network on, every kept
  // file whose bytes the new index still names is copied to its new address with no request; only files whose bytes really
  // changed are asked for; then the index and, last, the document are replaced, and only then are the old addresses removed.
  // Until all of that is done the old document and its old addresses are whole, so with no network the section still opens.
  function migrate(c, oldKey) {
    return c.match(oldKey).then(function (r) { return r ? r.json() : null; }).catch(function () { return null; }).then(function (old) {
      var r = rec(), bySum = {}, carry = [], fetchRows = [], copies = [], doc = idx.files[idx.at[idx.doc]], st = { copied: 0, asked: 0, removed: 0 };
      if (old && old.files) old.files.forEach(function (row) { var k = keyOf(row[0]); if (row[2] && have[k] && (versioned(k) || sums[k] === row[2])) bySum[row[2]] = k; });
      idx.ids.forEach(function (m) {
        var was = old && old.pieces && old.pieces[m], whole0 = !!was && was.files.every(function (i) { var row = old.files[i], k = keyOf(row[0]); return !row[2] || !!have[k]; });
        if (r.want[m] || whole0) carry.push(m);
      });
      if (carry.length && carry.indexOf('core') < 0) carry.unshift('core');
      rowsOf(carry).forEach(function (row) { if (soft(row) || has(row) || row === doc) return; if (bySum[row[2]]) copies.push(row); else fetchRows.push(row); });   // a recitation file keeps its address across a landing: nothing to move; one that is missing is asked for below, quietly
      var needDoc = carry.length && !has(doc);
      function copyOne(i) {
        if (i >= copies.length) return Promise.resolve();
        var row = copies[i], from = bySum[row[2]];
        return c.match(from).then(function (res) { if (!res) { fetchRows.push(row); return null; } var type = res.headers.get('content-type'); return res.arrayBuffer().then(function (buf) {
          return store(c, row, { buf: buf, type: type }).catch(function (e) { if (why(e) !== 'noSpace') throw e; return c.delete(from).then(function () { delete have[from]; return store(c, row, { buf: buf, type: type }); }); });   // no room for both: moved
        }).then(function () { st.copied++; }); }).then(function () { return copyOne(i + 1); });
      }
      function fetchOne(i) { if (i >= fetchRows.length) return Promise.resolve(); return keep(c, fetchRows[i], null).then(function () { st.asked++; return fetchOne(i + 1); }); }
      return copyOne(0).then(function () { return fetchOne(0); }).then(function () { return keepIndex(c); })
        .then(function () { return needDoc ? keep(c, doc, null).then(function () { st.asked++; }) : null; })
        .then(function () {
          var live = {}; idx.files.forEach(function (row) { live[keyOf(row[0])] = 1; }); live[IDX + '?v=' + B.V] = 1;
          var dead = Object.keys(have).filter(function (k) { return !live[k]; });
          return Promise.all(dead.map(function (k) { return c.delete(k).then(function () { delete have[k]; delete sums[k]; st.removed++; }); }));
        }).then(function () { carry.forEach(function (m) { r.want[m] = 1; }); put(r); settleRecord(carry); return st; });
    });
  }
  // The same tag, another index: a file was replaced with no change of tag (the owner's words, or one of the app's own files).
  // Every kept file whose address the new index gives other bytes, or no longer names, is removed; the pieces it leaves short
  // are made whole below.
  function sameTag(c, mine) {
    return c.match(mine).then(function (r) { return r ? r.text() : ''; }).catch(function () { return ''; }).then(function (t) {
      var st = { copied: 0, asked: 0, removed: 0 }, old = null, dead = [];
      if (t === idx.raw) { idxKept = true; return st; }
      try { old = JSON.parse(t); } catch (e) {}
      if (old && old.files) old.files.forEach(function (row) { var i = idx.at[row[0]], k = keyOf(row[0]); if (have[k] && versioned(k) && (i == null || idx.files[i][2] !== row[2])) dead.push(k); });
      return Promise.all(dead.map(function (k) { return c.delete(k).then(function () { delete have[k]; st.removed++; }); })).then(function () { idxKept = false; return keepIndex(c); }).then(function () { return st; });
    });
  }
  // ---------- the parents' sheet (order KIDS11, part O3): opened from a row of the parents' corner, behind its gate ----------
  // Every word is a string the lead placed (content.copy parents.offline.*). A size is megabytes, rounded to the nearest whole one and never less than 1; a
  // number or a percentage stands in a run of its own (bdi), never in the same run as the words around it.
  var h = B.h, t = B.t;
  function mb(n) { return B.num(Math.max(1, Math.round(n / 1048576))); }
  function withNum(str, key, val) {
    var parts = String(str == null ? '' : str).split('{' + key + '}'), s = h('span', { class: 'of-run' });
    parts.forEach(function (p, i) { if (i) s.appendChild(h('bdi', { class: 'of-n', text: val })); if (p) s.appendChild(document.createTextNode(p)); });
    return s;
  }
  B.screens.offline = function () {
    var body = h('div', { class: 'body pr-body of-body' }), el = h('section', null, h('div', { class: 'plate', style: 'background-image:' + B.url('entry') }), B.bar(t('parents.offline.title'), { end: h('span', { style: 'width:calc(46 * var(--u))' }) }), body);
    var rows = {}, usedEl = null, delAllBtn = null, sw = null, unsub = null, gone = false, msgs = {};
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
      r.size.textContent = ''; r.size.appendChild(withNum(t('parents.offline.size'), 'n', mb(S.bytes)));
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
      r.msg.hidden = !msgs[r.id]; r.msg.textContent = msgs[r.id] || '';
    }
    function paint() {
      if (gone || !off.isReady()) return;
      Object.keys(rows).forEach(function (k) { paintRow(rows[k]); });
      var used = off.used();
      if (usedEl) { usedEl.textContent = ''; usedEl.appendChild(withNum(t('parents.offline.used'), 'n', used ? mb(used) : B.num(0))); usedEl.setAttribute('data-bytes', String(used)); }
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
      b = card(null, 'of-used'); usedEl = h('p', { class: 'read small of-line' }); b.appendChild(usedEl);
      delAllBtn = h('button', { class: 'btn s coral', type: 'button', 'data-act': 'of-delete-all', onclick: function () {
        B.sheet({ name: 'of-delete-all', icon: 'trash', title: t('parents.offline.deleteAll'), body: t('parents.offline.deleteAllBody'),
          actions: [{ label: t('parents.offline.deleteAll'), cls: 'coral', act: 'of-delete-all-do', run: function () { msgs = {}; off.delAll().then(function () { if (!gone) paint(); }); } }, { label: t('common.cancel'), cls: 'quiet', act: 'of-delete-all-cancel' }] });
      } }, B.icon('trash'), h('span', { text: t('parents.offline.deleteAll') }));
      b.appendChild(delAllBtn);
      b.appendChild(line('parents.offline.recitation.hafiz', 'of-rec'));   // V1: a story's recitation is kept with it; the memorizer's is not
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

  // settle(): called once at the start when something is kept and the network is on. Resolves what it did.
  off.settle = function () {
    if (!off.can() || !off.online()) return Promise.resolve(null);
    return off.ready().then(function () {
      if (!off.anything()) return null;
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
          if (!short.length && !lack.length) return off.settled;
          return short.concat(lack).reduce(function (p, m) { return p.then(function () { return off.get(m, { slow: true }); }); }, Promise.resolve()).then(function () { return off.settled; });
        });
      });
    }).catch(function () { return null; });
  };
})();
