// i18n-ui-guard.cjs — S116, the interface-language gate.
//
// It proves the phase the way every other guard in this repo does: by RUNNING the shipped code.
// The text/babel block is extracted from index.html, transformed with the page's own pinned Babel
// major, and evaluated inside a linkedom window against a localStorage stub and a navigator stub
// this file controls. The <head> boot script is run separately, in its own window, because that
// is where the very first language decision is actually made.
//
// It IS a gate: gates.json registers it as `i18nui`, so `npm run gates` runs it with the rest.
// The roster is gates.json and the count is however many entries that file holds -- no number is
// repeated here, because a number written into a comment goes stale the next time a gate lands.
//
// Parts:
//   A. THE DICTIONARIES — two languages, identical keys, no empty value, no duplicate, no
//                         orphaned {placeholder}, and no translation fetched from anywhere.
//   B. THE DECISION     — the boot script, run for real, against a dozen devices that all report
//                         a language and none of which may move the answer: the first run is
//                         Arabic, and only a stored 'ar'/'en' is honoured.
//   C. THE DOCUMENT     — lang and dir, in both languages, from the boot script and from a switch.
//   D. THE CONTROLS     — the first-run card and the settings row, driven by real clicks in a
//                         mounted app: they exist THERE and nowhere else, they are not submits,
//                         they carry ARIA, Escape closes the menu, the typed profile fields
//                         survive a switch, and the choice is applied and persisted.
//   E. THE BLAST RADIUS — every store this phase must not touch, compared before and after a
//                         switch; the interface language proved to stay INSIDE the client, by
//                         scanning the server for it rather than by forbidding edits to it; and
//                         the two pages whose behaviour was just measured proved to be the two
//                         pages that are actually committed.
//
// The Arabic this file looks for is collected in S below; every DIAGNOSTIC prints codepoints,
// because a failure message carrying raw Arabic reorders under bidi and then lies about which
// value it names.
//
// Usage: node guards/i18n-ui-guard.cjs [htmlFile]   (default: index.html)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const vm = require('vm');
// THE GUARD'S DAY IS FIXED (item 110 R4A, 12 October 2026). The home's daily card is DAILY_VERSES[day-of-year % 30], and
// the card is a door (ITEM 27) only when its entry carries a tafsir reference -- one entry of the thirty, the hadith
// «إنما الأعمال بالنيات», has none, so on that day the app rightly draws a display, not a button. Read off the real
// clock, the two ITEM 27 checks below were therefore red one day in thirty on every tree (12 September, 12 October,
// ...), measured on 93e7e52, 9ae90283 and 81c544ae alike, and green the day before. Every context this file builds
// now runs on ONE calendar day, 10 October 2026, whose entry is a verse with its reference; the time of day and
// every timer still run on the real clock (the shift is a whole number of days, taken once). No check is dropped:
// the day's entry is asserted below to be one that HAS a reference, so the pin cannot drift onto the hadith unseen.
const GUARD_DAY = new Date(2026, 9, 10);
const GUARD_DAY_SHIFT = (() => { const n = new Date(); return GUARD_DAY.getTime() - new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime(); })();
function guardDayDate(RealDate) {
  function D(...a) {
    if (!new.target) return new RealDate(RealDate.now() + GUARD_DAY_SHIFT).toString();
    return a.length === 0 ? new RealDate(RealDate.now() + GUARD_DAY_SHIFT) : new RealDate(...a);
  }
  D.prototype = RealDate.prototype;
  D.now = () => RealDate.now() + GUARD_DAY_SHIFT;
  D.UTC = RealDate.UTC; D.parse = RealDate.parse;
  return D;
}
const cp = require('child_process');
const babel = require('@babel/core');
const { parseHTML } = require('linkedom');

// A CONSENTED reader, seeded the way the app itself stores the choice. Since the AI-consent
// screen (Apple 5.1.1(i)) sits between the profile and the chat, a harness that wants to reach
// the chat has to answer it first -- exactly as a real reader does. The refusal path is proved
// separately in tools/ai-consent-probe.cjs. Note that the old 'disclosureAck' key is kept in
// these seeds and is NOT what opens the app: it is not consent and is no longer read.
// SINCE THE PARENTAL-GATE ROUND THE CONSENT RECORD BELONGS TO A PROFILE, so this seed is built
// from the pid of the profile it is seeded beside rather than from a constant. A record whose pid
// does not match the seeded profile is NOT consent -- which is the right behaviour, and is exactly
// why it has to be threaded here: without it the app opens on the consent screen and every case
// below would be measuring the wrong screen while reporting green on the right one.
const AI_CONSENT_SEED = (pid) => JSON.stringify({ status: 'granted', version: '2026-11-02-1', pid: pid, grantedBy: 'user', at: '2026-08-06T00:00:00.000Z' });


// This guard lives in guards/ rather than in the repo root on purpose: recon-audit requires
// every ROOT .cjs to be classified either inside gates.json or inside recon-audit's own
// non-gate list, and the phase that first wrote this file was allowed to edit neither. A
// directory of its own kept that rule intact without weakening it. The registration came
// later, and it is where every gate's registration belongs: gates.json.
const REPO = path.resolve(__dirname, '..');
const htmlFile = process.argv[2] || 'index.html';
// ITEM 32. The application source moved out of index.html into app.jsx, which
// tools/build-app.cjs compiles into app.js before every commit. Everything this file
// searches for is IN that source, so it reads the shipped client -- the document plus the
// JSX it loads -- and not the shell alone. readShippedClient() throws if the page ships no
// JSX it can find, so this can never quietly become a search over the wrong file.
const html = require('../tools/babel-block.cjs').readShippedClient(path.join(REPO, htmlFile));

// There was a BASE commit id pinned here, and part E measured every "unchanged" assertion
// against it. It is gone, with its reasoning recorded at part E2: a fixed commit cannot anchor
// a permanent claim, and this one had drifted 52 commits behind HEAD and past its own
// description. Nothing in this file names a commit any more.

const S = {
  LANG_KEY: 'ezik_ui_lang_v1',
  AR: 'العربية',
  EN: 'English',
  // ITEM 20 / §1. The shelf's two section names, collected here with every other Arabic
  // literal this file looks for. ARTICLES is the name that MOVED on 8 September; WOMEN is the
  // one the same order left alone, and it is here so that «the name changed» and «the other
  // name did not» are both facts this file can state rather than one of them being an absence.
  ARTICLES: 'مقالات عزك',
  ARTICLES_EN: 'Ezik Articles',
  WOMEN: 'ركن النساء',
  // ITEM 75. The composer's send button had no accessible name at all -- no aria-label, no title
  // and no text, on the one control the whole application is about. These two are the name it
  // carries now, written out here rather than read from the dictionary the case is about: a
  // dictionary that lost the key must fail that case, not agree with it.
  SEND_AR: '\u0625\u0631\u0633\u0627\u0644',
  SEND_EN: 'Send',
};

let failures = 0, checks = 0, skipped = 0;
function ok(name, cond, detail) {
  checks++;
  if (cond) { console.log('  PASS  ' + name); return true; }
  failures++;
  console.log('  FAIL  ' + name + (detail ? '\n        ' + detail : ''));
  return false;
}
function eq(name, actual, expected) {
  const a = JSON.stringify(actual), e = JSON.stringify(expected);
  return ok(name, a === e, 'expected ' + e + '\n        actual   ' + a);
}
// A skipped check is NOT a check. It used to increment `checks`, which is how the last line came
// to read "OK: 232/232 checks passed" on a machine where a whole section had not run.
function skip(name, why) { skipped++; console.log('  SKIP  ' + name + '  (' + why + ')'); }
const plain = (v) => JSON.parse(JSON.stringify(v));
const cps = (x) => Array.prototype.map.call(String(x == null ? '' : x),
  (c) => 'U+' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')).join(' ');

/* ===================== the shipped block, transformed ===================== */
// ITEM 32-b. The block is cut, and the JSX runtime settled, in ONE place: ../tools/babel-block.cjs.
// This used to be a private copy of the same two regexes plus `: 8` -- a SILENT fallback that
// let this gate keep transforming, with the wrong runtime, after the CDN tag it reads was
// removed. The helper raises a named error instead. (Measured: the page pins 7.26.4, so the
// runtime is `classic`; the fallback would have chosen `automatic`.)
const BB = require('../tools/babel-block.cjs');
let block;
try { block = BB.readBabelBlock({ file: htmlFile, html: html }); }
catch (e) { console.error(e.message); process.exit(2); }
const rawCode = block.raw;
let transformed;
try { transformed = BB.transformBabelBlock(block); }
catch (e) { console.log('TRANSFORM ERROR:\n' + e.message); process.exit(1); }

function makeStore(seed) {
  const data = Object.assign({}, seed || {});
  return {
    getItem: (k) => (Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    removeItem: (k) => { delete data[k]; },
    clear: () => { for (const k in data) delete data[k]; },
    _dump: () => plain(data),
  };
}
function makeDeadStore() {
  const boom = () => { const e = new Error('SecurityError'); e.name = 'SecurityError'; throw e; };
  return { getItem: boom, setItem: boom, removeItem: boom, clear: boom, _dump: () => ({}) };
}

// ===================== THE CONTEXT LIFECYCLE =============================
// A context is BUILT, USED and TORN DOWN. It used to be only built, and that is why the four
// request counters in this file were unreliable ("...and not one network request was made",
// "...and without a request", "...and switching the language four times made no request at
// all", "...and every request the app did make is same-origin and local").
//
// THE MECHANISM, NAMED EXACTLY. linkedom's window is not an object beside the process, it is
// `new Proxy(globalThis, ...)` -- node_modules/linkedom/cjs/interface/document.js:78-92. So
// every `window.x = v` in buildContext writes to the PROCESS. Each context therefore
// overwrote the previous context's fetch, localStorage, history, alert and navigator, while
// the applications those previous contexts had mounted were still alive and still running
// their timers. All of them then issued their requests into the NEWEST context's recorder.
// The counter was not counting the context under test; there was only ever one recorder and
// every live application wrote into it.
//
// Three things are true now, and each of them is proved rather than asserted:
//   1. destroy() unmounts the application, cuts the timers the context scheduled, and gives
//      the process back every binding the context overwrote -- by descriptor, as found.
//   2. Contexts are built and destroyed one at a time. Part N asserts that no two were ever
//      alive together, which is what makes "this context's counter" mean anything at all.
//   3. settle() closes the boot BEFORE a measurement window opens, so what a counter sees
//      inside a window is what that window's own action caused. No window was widened: every
//      click-to-assertion interval in this file is the length it always was.
const NET_LEDGER = [];
const LIVE = new Set();
let liveAtOnce = 0;

// THE HARNESS'S OWN CLOCK, captured before any context can touch it. A context replaces
// globalThis.setTimeout for its lifetime (that is the point above), so a tick() that resolved
// through whatever setTimeout happened to be installed would be running on the application's
// clock -- and would be cancelled by the teardown that cancels the application's timers.
const RAW_SET_TIMEOUT = setTimeout;
// ADAPTIVE_TICK -- E4 (item 74, amendment 5). A fixed wait is a promise about how fast the machine is. This guard mounts the whole application in a sandbox (a
// 1.9 MB transform, then React), and its waits (tick(150) after a mount, then "nothing to click") were chosen on an idle machine. Inside a full run, with any other
// heavy process on the box, the same mount takes several times longer and the wait ends before the screen exists: the guard fails, and passes alone. So every wait
// is multiplied by how much slower than idle this process is running RIGHT NOW: a short busy loop is timed on the wall clock and on this process's own CPU time;
// the ratio is the share of a core the process is not getting (1 when idle; noise under 1.5 is ignored; capped at 12). It only ever lengthens a wait.
const ADAPTIVE_TICK = (() => {
  let scale = 1; let at = 0;
  const probe = () => {
    const w0 = process.hrtime.bigint(); const c0 = process.cpuUsage(); let x = 0;
    while (Number(process.hrtime.bigint() - w0) < 60e6) { for (let i = 0; i < 20000; i++) x += Math.sqrt(i); }
    const wall = Number(process.hrtime.bigint() - w0) / 1e3; const c = process.cpuUsage(c0); const cpu = Math.max(1, c.user + c.system);
    const r = wall / cpu; return r < 1.5 ? 1 : Math.min(12, r);
  };
  return (ms) => { const now = Date.now(); if (now - at > 2000) { scale = probe(); at = Date.now(); } return Math.ceil(ms * scale); };
})();
// A MOUNTED CONTEXT IS WAITED FOR, NOT GUESSED AT. The 150 ms after a mount is the wait that ends before the first screen exists on a slow moment; when the last built
// context is a mounted one whose root is still empty, the wait goes on (polling, up to a scaled 6 s) until the first screen is there.
let LAST_MOUNTED_ROOT = null;
const tick = async (ms) => {
  await new Promise((r) => RAW_SET_TIMEOUT(r, ADAPTIVE_TICK(ms || 40)));
  if (ms === 150 && LAST_MOUNTED_ROOT) {
    const cap = Date.now() + ADAPTIVE_TICK(6000);
    while (!LAST_MOUNTED_ROOT.childNodes.length && Date.now() < cap) await new Promise((r) => RAW_SET_TIMEOUT(r, 40));
  }
};

let liveGen = 0;
function buildContext(opts) {
  const o = opts || {};
  const gen = ++liveGen;
  let destroyed = false;
  const { window } = parseHTML('<!DOCTYPE html><html lang="ar" dir="rtl"><body><div id="root"></div></body></html>');

  // EVERY KEY THIS FUNCTION WRITES IS RECORDED AS IT IS FOUND. put() is the only way a value
  // is installed below, so the list of things to give back cannot drift from the list of
  // things taken.
  const borrowed = new Map();
  const keep = (k) => { if (!borrowed.has(k)) borrowed.set(k, Object.getOwnPropertyDescriptor(global, k)); };
  const put = (k, v) => { keep(k); window[k] = v; };

  put('self', window.self || window);
  put('window', window.window || window);
  put('globalThis', window.globalThis || window);
  put('matchMedia', function (q) {
    return { matches: false, media: String(q), addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} };
  });
  put('scrollTo', window.scrollTo || function () {});
  // the guard's fixed day (see GUARD_DAY): the application reads this Date, never the machine's calendar
  put('Date', guardDayDate(Date));

  // TIMERS BELONG TO THE CONTEXT THAT SCHEDULED THEM. Each is recorded with the moment it is
  // due, which is what lets settle() know whether this context still has work coming, and what
  // lets destroy() cut work that would otherwise fire into the next context.
  const pending = new Map();
  const intervals = new Set();
  const rawSetTimeout = window.setTimeout, rawClearTimeout = window.clearTimeout;
  const rawSetInterval = window.setInterval, rawClearInterval = window.clearInterval;
  put('setTimeout', function (fn, ms) {
    if (destroyed) return 0;
    const args = Array.prototype.slice.call(arguments, 2);
    const id = rawSetTimeout(function () {
      pending.delete(id);
      if (destroyed) return undefined;
      return typeof fn === 'function' ? fn.apply(null, args) : undefined;
    }, ms);
    pending.set(id, Date.now() + (Number(ms) || 0));
    return id;
  });
  put('clearTimeout', function (id) { pending.delete(id); return rawClearTimeout(id); });
  put('setInterval', function (fn, ms) {
    if (destroyed) return 0;
    const args = Array.prototype.slice.call(arguments, 2);
    const id = rawSetInterval(function () {
      if (destroyed) return undefined;
      return typeof fn === 'function' ? fn.apply(null, args) : undefined;
    }, ms);
    intervals.add(id);
    return id;
  });
  put('clearInterval', function (id) { intervals.delete(id); return rawClearInterval(id); });

  const EP = window.Element && window.Element.prototype;
  if (EP && !EP.scrollIntoView) EP.scrollIntoView = function () {};
  if (!window.crypto) { try { put('crypto', require('crypto').webcrypto); } catch (e) {} }
  put('localStorage', o.store || makeStore(o.seed));
  put('alert', function () {}); put('confirm', function () { return true; });
  const net = [];
  LAST_MOUNTED_ROOT = o.mount ? window.document.getElementById('root') : null;
  put('fetch', function (u) {
    // The ledger is shared and the array is not: `net` is THIS context's counter, and
    // NET_LEDGER is where a request issued by a context that was already torn down would
    // become visible instead of invisible. Part N asserts there are none.
    NET_LEDGER.push({ gen: gen, url: String(u), afterDestroy: destroyed });
    net.push(String(u));
    return Promise.resolve({ ok: false, status: 0, headers: { get: () => null }, text: () => Promise.resolve(''), json: () => Promise.resolve({}) });
  });
  // E4 (item 74, amendment 5). The app prefetches /quran-uthmani.json once after boot: through an idle callback, or where there is none a 1200 ms timer. That request is the
  // boot's, not a reaction to anything a check presses, but a check that waits long enough on a loaded machine (every wait is scaled by ADAPTIVE_TICK) met it inside its
  // window and counted it. The sandbox therefore offers an idle callback that runs at once (idle is exactly when nothing is pressed yet): the prefetch lands during the
  // mount, before any check takes its first count.
  put('requestIdleCallback', function (fn) { return window.setTimeout(fn, 0); }); put('cancelIdleCallback', function (h) { window.clearTimeout(h); });
  // The navigator the app is allowed to see. `undefined` means "this environment reports no
  // language", which is a different fact from "a language that is not Arabic".
  try {
    keep('navigator');
    Object.defineProperty(window, 'navigator', {
      configurable: true,
      value: ('nav' in o) ? o.nav : window.navigator,
    });
  } catch (e) {}
  try { if (!window.TextDecoder) put('TextDecoder', TextDecoder); } catch (e) {}
  try { if (!window.TextEncoder) put('TextEncoder', TextEncoder); } catch (e) {}
  try {
    const entries = [{}]; let at = 0;
    put('history', {
      get length() { return entries.length; }, get state() { return entries[at]; },
      pushState: (st) => { entries.splice(at + 1); entries.push(st); at = entries.length - 1; },
      replaceState: (st) => { entries[at] = st; },
      back: () => { if (at <= 0) return; at--; window.setTimeout(() => { try { window.dispatchEvent(new window.Event('popstate')); } catch (e) {} }, 0); },
    });
  } catch (e) {}
  keep('navigator'); keep('window'); keep('document');
  global.navigator = window.navigator; global.window = window; global.document = window.document;
  LIVE.add(gen);
  if (LIVE.size > liveAtOnce) liveAtOnce = LIVE.size;

  // WHAT THE APPLICATION ITSELF ADDS. A script run in a contextified sandbox declares its top
  // level ON the sandbox -- which here is the process. React, ReactDOM and every top-level
  // binding of the shipped block land on globalThis and would otherwise still be there, and
  // still answering, when the next context runs. The names present before the application is
  // evaluated are recorded so destroy() can remove the ones it added.
  const beforeKeys = new Set(Object.getOwnPropertyNames(global));

  require('./helpers/auth-dom-fixture.cjs').installAuthDomFixture(window, { put, href: 'https://localhost/' });
  const ctx = vm.createContext(window);
  const loadUMD = (f) => vm.runInContext(fs.readFileSync(path.join(REPO, 'vendor', f), 'utf8'), ctx, { filename: f });
  loadUMD('react.umd.js'); loadUMD('react-dom.umd.js');
  if (!window.React || !window.ReactDOM) { console.log('FAIL: React/ReactDOM did not load.'); process.exit(1); }
  vm.runInContext('globalThis.__ezRoots = [];', ctx);
  if (!o.mount) vm.runInContext('ReactDOM.createRoot = function () { return { render: function () {}, unmount: function () {} }; };', ctx);
  // A MOUNTED APPLICATION HAS TO BE UNMOUNTABLE, or destroy() can stop its timers but not its
  // effects. Every root it creates is kept so destroy() can hand it back to React.
  else vm.runInContext('(function () { var make = ReactDOM.createRoot; ReactDOM.createRoot = function () { var r = make.apply(this, arguments); globalThis.__ezRoots.push(r); return r; }; })();', ctx);
  window.addEventListener('error', () => {});
  window.console.error = () => {};
  // A MUTANT IS THE APPLICATION, CHANGED -- not a stub beside it. Part N rebuilds the shipped
  // source with one edit and drives the same steps as the case it defends, so a counter that
  // does not move under a mutant is a counter that has stopped looking.
  const code = o.mutate ? BB.transformBabelBlock(Object.assign({}, block, { raw: o.mutate(rawCode) })) : transformed;
  try { vm.runInContext(code, ctx, { filename: 'babel-block.jsx' }); }
  catch (e) { console.log('RUNTIME ERROR:\n' + String(e && e.stack ? e.stack : e)); process.exit(1); }
  const grab = (expr) => {
    if (destroyed) throw new Error('i18n-ui-guard: context ' + gen + ' used after it was destroyed');
    if (gen !== liveGen) throw new Error('i18n-ui-guard: context ' + gen + ' used after ' + liveGen + ' replaced it');
    try { return vm.runInContext('(' + expr + ')', ctx, { filename: 'i18n-guard-api' }); } catch (e) { return undefined; }
  };

  // SETTLE -- the boot has finished doing what the boot scheduled.
  // A mounted application prefetches the daily verse (app.jsx:9271-9287: requestIdleCallback,
  // absent under linkedom, with setTimeout(go, 1200) as the fallback) and loadQuran re-fetches
  // for every later caller, because its latch is cleared on a failed load (app.jsx:1698-1706)
  // and the double above fails every request. Measured on this tree, a mounted context issues
  // three requests, at roughly +100 ms, +300 ms and +1200 ms from its mount, and the counter
  // read at "...and without a request" fell between the second and the third about one run in
  // seven. THAT is the flake -- not a wait that was too short.
  //
  // settle() returns when this context has issued no request for QUIET ms AND has nothing it
  // scheduled itself falling due within the next QUIET ms. It is not a longer wait inside a
  // measurement window: it is what closes the boot before a window opens.
  const QUIET = 250, SETTLE_CAP = 8000;
  const settle = async () => {
    const cap = Date.now() + ADAPTIVE_TICK(SETTLE_CAP);
    let quietSince = Date.now(), seen = net.length;
    for (;;) {
      await tick(40);
      if (net.length !== seen) { seen = net.length; quietSince = Date.now(); }
      const due = Array.from(pending.values()).some((at) => at - Date.now() < QUIET);
      if (!due && Date.now() - quietSince >= QUIET) return true;
      if (Date.now() > cap) return false;
    }
  };

  // DESTROY -- and the order matters. React first, while its scheduler still has timers to
  // run: an unmount runs the effect cleanups, which is where the application lets go of its
  // own work. Then the timers are cut, then the process gets its bindings back.
  const destroy = () => {
    if (destroyed) return;
    try { vm.runInContext('(function () { (globalThis.__ezRoots || []).forEach(function (r) { try { r.unmount(); } catch (e) {} }); globalThis.__ezRoots = []; })();', ctx); } catch (e) {}
    destroyed = true;
    for (const id of pending.keys()) { try { rawClearTimeout(id); } catch (e) {} }
    pending.clear();
    for (const id of intervals) { try { rawClearInterval(id); } catch (e) {} }
    intervals.clear();
    for (const k of Object.getOwnPropertyNames(global)) {
      if (beforeKeys.has(k) || borrowed.has(k)) continue;
      try { delete global[k]; } catch (e) {}
    }
    for (const [k, d] of borrowed) {
      try { if (d) Object.defineProperty(global, k, d); else delete global[k]; } catch (e) {}
    }
    LIVE.delete(gen);
  };

  return { window, ctx, store: window.localStorage, grab, net: () => net.slice(), gen: gen, settle, destroy };
}

function driver(window) {
  const root = window.document.getElementById('root');
  const all = (sel) => Array.prototype.slice.call(root.querySelectorAll(sel));
  const click = async (el) => {
    if (!el) throw new Error('nothing to click');
    el.dispatchEvent(new window.Event('click', { bubbles: true }));
    await tick();
  };
  return { root, all, click, text: () => String(root.textContent || '') };
}

/* ===================== A. THE DICTIONARIES ================================ */
async function partA() {
  console.log('\n=== A. THE DICTIONARIES ===');
  const c = buildContext({ seed: {} });
  const langs = plain(c.grab('EZ_LANGS') || []);
  eq('the languages offered are the declared rows: ar, en, fa, fr, id, ur, bn, tr, ha, ms, sw, ru, zh, es, pt, de, hi, so, ps, ku, uz, am, ta, om (files, not inline)', langs, ['ar', 'en', 'fa', 'fr', 'id', 'ur', 'bn', 'tr', 'ha', 'ms', 'sw', 'ru', 'zh', 'es', 'pt', 'de', 'hi', 'so', 'ps', 'ku', 'uz', 'am', 'ta', 'om']);
  ok('...and no third language is declared anywhere in the block',
    !/EZ_I18N\s*\.\s*(?!ar\b|en\b)[a-z]{2}\b/.test(rawCode));

  const dict = plain(c.grab('EZ_I18N') || {});
  eq('the dictionary declares those two and nothing else', Object.keys(dict).sort(), ['ar', 'en']);
  const ar = dict.ar || {}, en = dict.en || {};
  const arK = Object.keys(ar), enK = Object.keys(en);
  ok('both dictionaries are non-empty', arK.length > 0 && enK.length > 0, 'ar=' + arK.length + ' en=' + enK.length);
  eq('every ar key exists in en', arK.filter((k) => !Object.prototype.hasOwnProperty.call(en, k)), []);
  eq('every en key exists in ar', enK.filter((k) => !Object.prototype.hasOwnProperty.call(ar, k)), []);
  eq('the two dictionaries are the same size', arK.length, enK.length);

  const emptyAr = arK.filter((k) => typeof ar[k] !== 'string' || ar[k].trim() === '');
  const emptyEn = enK.filter((k) => typeof en[k] !== 'string' || en[k].trim() === '');
  eq('no ar value is empty or non-string', emptyAr, []);
  eq('no en value is empty or non-string', emptyEn, []);

  // A duplicate key is invisible in the evaluated object — the later one silently wins — so it
  // has to be counted in the SOURCE, per dictionary half.
  const src = rawCode.slice(rawCode.indexOf('const EZ_I18N = {'));
  const enAt = src.indexOf('\n  en: {');
  const arHalf = src.slice(0, enAt), enHalf = src.slice(enAt, src.indexOf('\n};', enAt));
  const keysIn = (s) => (s.match(/^    '([^']+)':/gm) || []).map((x) => x.replace(/^\s*'/, '').replace(/':$/, ''));
  const dupes = (list) => list.filter((k, i) => list.indexOf(k) !== i);
  eq('no key is declared twice in the ar dictionary', dupes(keysIn(arHalf)), []);
  eq('no key is declared twice in the en dictionary', dupes(keysIn(enHalf)), []);
  eq('the ar source declares exactly the ar keys the object has', keysIn(arHalf).length, arK.length);
  eq('the en source declares exactly the en keys the object has', keysIn(enHalf).length, enK.length);

  // A placeholder that exists on one side only is a string that will render a literal {token}.
  const ph = (v) => (String(v).match(/\{[A-Za-z0-9_]+\}/g) || []).slice().sort();
  const mismatched = arK.filter((k) => JSON.stringify(ph(ar[k])) !== JSON.stringify(ph(en[k])));
  eq('every {placeholder} appears on both sides of a key', mismatched, []);

  // A fragment that the app joins to a number ("needs about " + n + " MB") keeps its outer spaces in every language: measured on the Spanish row, a file-writing tool had
  // dropped them in all eleven earlier language files ("necesita unos12 MB"). The English text decides which keys carry outer whitespace.
  {
    const wsBad = [];
    for (const code of langs.filter((l) => l !== 'ar' && l !== 'en')) {
      const file = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'lang', code + '.json'), 'utf8'));
      for (const k of enK) {
        const e = String(en[k]); const lead = e.match(/^\s*/)[0]; const trail = e.match(/\s*$/)[0]; if (!lead && !trail) continue;
        const v = String(file[k] == null ? '' : file[k]); if (v.slice(0, lead.length) !== lead || v.slice(v.length - trail.length) !== trail) wsBad.push(code + ':' + k);
      }
    }
    eq('every language file keeps the outer whitespace of the English fragments the app joins to numbers', wsBad, []);
  }

  // ITEM 20 / §1 -- THE SECTION IS NAMED «مقالات عزك», AND THE NAME IS A DISPLAY STRING.
  // The word the reader sees moved on 8 September; nothing a machine reads moved with it. Both
  // halves are asserted, and the second is the load-bearing one: a rename that also renamed the
  // key, the descriptor id or the section register would break every link already published and
  // every «seen» mark already stored on a device -- silently, because the screen would look
  // right. The women's corner keeps the name it had, by the same order.
  eq('the articles section is named «مقالات عزك»', ar['module.articles'], S.ARTICLES);
  eq('...with an English name beside it, so the other dictionary is not left behind',
    en['module.articles'], S.ARTICLES_EN);
  eq('...and the women’s corner is NOT renamed with it', ar['module.women'], S.WOMEN);
  ok('...and the name is still reached through the key it always was',
    Object.prototype.hasOwnProperty.call(ar, 'module.articles')
    && rawCode.indexOf('EZH_ARTICLES = ezT("module.articles")') !== -1);
  // NOT ONE IDENTIFIER MOVED WITH THE WORD. The id the shelf element is stamped with, the
  // register the two sections are listed in, and the value the writing form hands the server
  // are each the ASCII word they have always been.
  ok('...and no programmatic identifier was renamed with it',
    rawCode.indexOf("{ id: 'articles', label: EZH_ARTICLES,") !== -1
    && rawCode.indexOf("const EZIK_ART_SECTIONS = ['articles', 'women'];") !== -1
    && rawCode.indexOf("data-ezik-home-module={m.id}") !== -1);
  // AND IT IS WRITTEN ONCE. A display name repeated at a JSX site, in a route or in a stored
  // value is a name that can only be half-changed next time.
  eq('...and the new name is written in exactly one place, the dictionary',
    (rawCode.match(/مقالات عزك/g) || []).length, 1);

  // The lookup itself.
  const t = c.grab('ezT');
  ok('ezT substitutes a placeholder', String(c.grab("ezT('language.current', { lang: 'X' })")).indexOf('X') !== -1);
  ok('...and leaves an unsupplied one as authored rather than printing undefined',
    String(c.grab("ezT('language.current')")).indexOf('undefined') === -1);
  eq('...and a key that exists in neither dictionary returns empty, never the raw key',
    c.grab("ezT('no.such.key.at.all')"), '');
  ok('...and a non-string key cannot throw', c.grab('ezT(null)') === '' && c.grab('ezT(undefined)') === '');

  console.log('  ..  ' + arK.length + ' keys per language');

  // NO TRANSLATION IS FETCHED. Two independent facts: the page loads no new script, and the
  // i18n block contains no network call of any kind.
  const srcs = (html.match(/<script[^>]*src=["']([^"']+)["']/gi) || []);
  // THREE, not the five that shipped before: /_vercel/insights and /_vercel/speed-insights were
  // removed for the AI-consent release (both measured on page load, before the reader had
  // answered the consent screen). The exact count stays exact so "we dropped two" cannot become
  // "we dropped two and added one", and the companion check below names what must not come back.
  // ITEM 32 KEPT IT AT THREE and changed all three: react and react-dom moved from unpkg to
  // /vendor, and @babel/standalone was replaced by the bundle it used to produce in the reader's
  // browser. The count is the same number about a different page, so the assertion beside it is
  // what carries the change -- and it is stated positively, not by counting.
  eq('the page still loads exactly the three scripts it loads now', srcs.length, 3);
  ok('...and every one of them is local to this origin',
    srcs.length === 3 && !srcs.some((t) => /src=["']https?:/i.test(String(t))), srcs.join(' || '));
  ok('...and no analytics script is among them',
    !srcs.some((t) => /_vercel\/(insights|speed-insights)/.test(String(t))), srcs.join(' || '));
  // ITEM 106. THE ANCHORS ARE REQUIRED BEFORE THE REGION IS SEARCHED. This cut used to run
  // straight off two indexOf calls: move either anchor and indexOf returns -1, slice(-1, n)
  // returns an EMPTY STRING, and both negative checks below are satisfied by emptiness. The
  // two assertions passed at their loudest while reading nothing at all.
  const i18nAt = rawCode.indexOf('const EZ_LANG_KEY');
  const i18nEnd = rawCode.indexOf('function EzLangControl');
  const i18nBlock = (i18nAt !== -1 && i18nEnd > i18nAt) ? rawCode.slice(i18nAt, i18nEnd) : '';
  ok('the language layer was LOCATED before it was searched', i18nBlock.length > 200,
    'const EZ_LANG_KEY@' + i18nAt + '  function EzLangControl@' + i18nEnd);
  // ITEM 74 / AMENDMENT A3. A language that is not Arabic or English is ONE static file on the app
  // origin, fetched when it is chosen. So the layer makes exactly one network call, and it is that fetch.
  ok('the language layer makes one network call: the same-origin fetch of /lang/<code>.json, nothing else',
    i18nBlock.length > 0
    && (i18nBlock.match(/\bfetch\s*\(/g) || []).length === 1
    && /fetch\('\/lang\/' \+ code \+ '\.json'\)/.test(i18nBlock)
    && !/XMLHttpRequest|import\s*\(|EventSource|navigator\.sendBeacon/.test(i18nBlock));
  ok('...and no dictionary is loaded from a URL',
    i18nBlock.length > 0 && !/https?:\/\//.test(i18nBlock));
  // Five devDependencies, not four: @babel/parser was declared (D35) because classifier-guard.cjs
  // requires it directly and had been resolving on @babel/core's transitive copy. The count stays
  // exact, so a sanctioned declaration cannot become cover for an unsanctioned addition.
  ok('...and no dependency was added',
    (() => {
      const pkg = JSON.parse(fs.readFileSync(path.join(REPO, 'package.json'), 'utf8'));
      return Object.keys(pkg.dependencies || {}).length === 5 && Object.keys(pkg.devDependencies || {}).length === 5;
    })());
  c.destroy();
}

/* ===================== B. THE DECISION =================================== */
// The <head> boot script, run for real. This is where a first run is actually decided.
//
// It runs in a PLAIN sandbox rather than in a linkedom window, because a linkedom window exposes
// navigator through a hard getter that rebuilds the object on every read — it cannot be replaced,
// shadowed or assigned to, so no device language can be simulated inside one. Here the sandbox is
// built by hand, which means a navigator CAN be handed in — and the point of most of the cases
// below is that handing one in changes nothing.
function runBoot(stored, navLanguages) {
  const m = /<script>\(function\(\)\{try\{var K='ezik_ui_lang_v1'[\s\S]*?<\/script>/.exec(html);
  if (!m) return null;
  const body = m[0].replace(/^<script>/, '').replace(/<\/script>$/, '');
  const { document: doc } = parseHTML('<!DOCTYPE html><html lang="ar" dir="rtl"><head></head><body></body></html>');
  const written = {};
  const sandbox = {
    document: doc,
    localStorage: stored === '__DEAD__' ? makeDeadStore() : {
      getItem: () => (stored === undefined ? null : stored),
      setItem: (k, v) => { written[k] = v; }, removeItem() {}, clear() {},
    },
  };
  if (navLanguages !== undefined) sandbox.navigator = { languages: navLanguages, language: navLanguages[0] };
  sandbox.window = sandbox;
  vm.runInContext(body, vm.createContext(sandbox), { filename: 'lang-boot.js' });
  const d = doc.documentElement;
  return { lang: d.getAttribute('lang'), dir: d.getAttribute('dir'), data: d.getAttribute('data-ez-lang'), written };
}

function partB() {
  console.log('\n=== B. THE FIRST RUN: PRE-SELECTED BY THE DEVICE, DECIDED BY THE READER ===');
  // ITEM 74 PASS 2 (owner ruling 2026-10-05, contract 2-b): "the first-run card starts with the
  // device's language when it is one of the table's, and the decision is the reader's". This part
  // used to pin the older ruling -- "the first run is Arabic whatever the device says" -- and that
  // is the one thing it no longer says. What did NOT change, and is still pinned below: the
  // interface itself is a stored choice or Arabic, the <head> script never reads the device, and
  // nothing moves until the reader presses.
  // B1. Every row here hands the boot script a REAL navigator. None of them may move the answer:
  // the device is never an input to the INTERFACE language, only to the card's pre-selection.
  const cases = [
    ['a brand-new device reporting ar-KW', undefined, ['ar-KW'], 'ar'],
    ['a brand-new device reporting en-US', undefined, ['en-US'], 'ar'],
    ['a brand-new device reporting en-GB', undefined, ['en-GB'], 'ar'],
    ['a brand-new device reporting fr-FR', undefined, ['fr-FR'], 'ar'],
    ['a brand-new device reporting ur-PK', undefined, ['ur-PK'], 'ar'],
    ['a device reporting a whole English list', undefined, ['en-US', 'en', 'fr'], 'ar'],
    ['an environment reporting NO language at all', undefined, undefined, 'ar'],
    ['an environment reporting an empty tag', undefined, [''], 'ar'],
    ['a corrupt stored value on an English device', 'zz-not-a-language', ['en-US'], 'ar'],
    ['a stored empty string on a French device', '', ['fr-FR'], 'ar'],
    ['a stored JSON blob on an English device', '{"lang":"en"}', ['en-US'], 'ar'],
    ['a stored AR in the wrong case', 'AR', ['en-US'], 'ar'],
    // ...and the two that MUST still be honoured.
    ['a stored en on an Arabic device', 'en', ['ar-KW'], 'en'],
    ['a stored ar on an English device', 'ar', ['en-US'], 'ar'],
  ];
  for (const [name, stored, navs, want] of cases) {
    const r = runBoot(stored, navs);
    if (!r) { ok('the boot script is runnable', false); return; }
    eq(name + ' => ' + want, r.lang, want);
    eq('...direction ' + (want === 'ar' ? 'rtl' : 'ltr'), r.dir, want === 'ar' ? 'rtl' : 'ltr');
  }
  const dead = runBoot('__DEAD__', ['en-US']);
  ok('a storage that throws on every read still boots Arabic', !!dead && dead.lang === 'ar', JSON.stringify(dead));

  // The strongest form of the rule: neither the boot script nor the resolver can consult the
  // device, because neither names it. The device is read in exactly ONE function, below them.
  console.log('\n=== B2. THE DEVICE IS READ IN ONE PLACE, AND ONLY TO PRE-SELECT ===');
  const bootScript = (/<script>\(function\(\)\{try\{var K='ezik_ui_lang_v1'[\s\S]*?<\/script>/.exec(html) || [''])[0];
  // ITEM 116. Item 106 repaired `layer` twelve lines below for exactly this shape and left these
  // two standing: the regex above falls back to '', an empty string names navigator zero times,
  // and both assertions pass at their loudest with the boot script gone. They were found by the
  // gate rather than by a reader, because the `=== 0` an operator-shaped sweep looks for is not
  // in the source at all -- eq() owns the comparison.
  ok('the boot script was LOCATED before it was counted', bootScript.length > 100, 'len=' + bootScript.length);
  eq('the boot script names navigator nowhere',
    bootScript.length > 0 ? (bootScript.match(/navigator/g) || []).length : -1, 0);
  eq('...and names no language tag pattern either',
    bootScript.length > 0 ? (bootScript.match(/languages?\b/g) || []).length : -1, 0);
  // ITEM 106, THIRD SHAPE: a negative check wearing a COUNT. `(layer.match(/navigator/g) || []).length
  // === 0` is satisfied by an empty region exactly as `!/navigator/.test(layer)` would be, and it
  // reads like a measurement rather than an absence check -- which is why the first sweep for
  // this defect, written around `=== -1` and `!test`, walked straight past it.
  const layerAt = rawCode.indexOf('const EZ_LANG_KEY');
  const layerEnd = rawCode.indexOf('function ezLangDevice');
  const layer = (layerAt !== -1 && layerEnd > layerAt) ? rawCode.slice(layerAt, layerEnd) : '';
  ok('the language module was LOCATED before it was counted', layer.length > 200,
    'const EZ_LANG_KEY@' + layerAt + '  function ezLangDevice@' + layerEnd);
  eq('the language module (key, table, resolver, writer) names navigator nowhere',
    layer.length > 0 ? (layer.match(/navigator/g) || []).length : -1, 0);
  const devAt = rawCode.indexOf('function ezLangDevice');
  const devEnd = rawCode.indexOf('function EzFirstRunLang');
  const devFn = devAt !== -1 && devEnd > devAt ? rawCode.slice(devAt, devEnd) : '';
  ok('the device reader was LOCATED before it was counted', devFn.length > 100, 'len=' + devFn.length);
  ok('...ONE function reads the device: every mention of navigator.languages in app.jsx is inside it',
    (devFn.match(/navigator\.languages/g) || []).length > 0
    && (devFn.match(/navigator\.languages/g) || []).length === (rawCode.match(/navigator\.languages/g) || []).length);
  eq('...and exactly one function is called ezLangDevice',
    (rawCode.match(/function ezLangDevice\b/g) || []).length, 1);
  eq('...and only the first-run card calls it',
    (rawCode.match(/\bezLangDevice\b/g) || []).length, 2);   // the declaration and the card's useState
  ok('...so the resolver is a stored choice, or Arabic, and nothing else',
    /function ezLangResolve\(\) \{ const v = ezLangStored\(\); return \(v === 'ar' \|\| v === 'en'\) \? v : EZ_LANG_FALLBACK; \}/.test(rawCode));
  eq('and the journey does not read the device either',
    (fs.readFileSync(path.join(REPO, 'quest.html'), 'utf8')
      .replace(/<!--[\s\S]*?-->/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ')
      .match(/navigator\s*\.\s*languages?/g) || []).length, 0);

  // The module-level readers, driven directly.
  console.log('\n=== B3. THE STORED CHOICE, READ BACK ===');
  for (const stored of ['ar', 'en']) {
    const cc = buildContext({ seed: { [S.LANG_KEY]: stored } });
    eq('a stored ' + JSON.stringify(stored) + ' is honoured', cc.grab('ezLangStored()'), stored);
    eq('...and is not rewritten by the boot', cc.store.getItem(S.LANG_KEY), stored);
    eq('...and the app runs in it', cc.grab('ezLangGet()'), stored);
    cc.destroy();
  }
  for (const stored of ['', '   ', 'zz', 'AR', '{"lang":"en"}', 'null', 'undefined', '["ar"]']) {
    // a reader who HAS a profile is a returning reader: the slot is repaired, as it always was
    const cc = buildContext({ seed: { [S.LANG_KEY]: stored, child_profile: JSON.stringify({ name: 'x', gender: 'male', birthYear: 1990, age: 30, pid: 'B3' }) } });
    eq('a stored ' + JSON.stringify(stored) + ' on a returning reader is discarded and the slot repaired',
      cc.store.getItem(S.LANG_KEY), 'ar');
    eq('...and the app runs in Arabic', cc.grab('ezLangGet()'), 'ar');
    cc.destroy();
    // one with NO profile is on a first run: nothing is written until the first-run card goes
    const cf = buildContext({ seed: { [S.LANG_KEY]: stored } });
    eq('a stored ' + JSON.stringify(stored) + ' on a first run is not a choice, and is not written over at boot',
      cf.store.getItem(S.LANG_KEY), stored);
    eq('...and the app still runs in Arabic', cf.grab('ezLangGet()'), 'ar');
    cf.destroy();
  }
  const cDead = buildContext({ store: makeDeadStore() });
  eq('a storage that throws is not a stored choice', cDead.grab('ezLangStored()'), null);
  eq('...and the resolver still returns Arabic', cDead.grab('ezLangResolve()'), 'ar');
  cDead.destroy();
  const cFirst = buildContext({ seed: {} });
  eq('a first run writes NOTHING at boot: the first-run card is where the answer is taken',
    cFirst.store.getItem(S.LANG_KEY), null);
  eq('...and runs in Arabic until the reader presses', cFirst.grab('ezLangGet()'), 'ar');
  cFirst.destroy();
  const cRet = buildContext({ seed: { child_profile: JSON.stringify({ name: 'x', gender: 'male', birthYear: 1990, age: 30, pid: 'B3' }) } });
  eq('a returning reader with no language stored gets Arabic written down, so the journey can agree with the app',
    cRet.store.getItem(S.LANG_KEY), 'ar');
  cRet.destroy();
}

// B4. THE FIRST-RUN CARD, DRIVEN FOR REAL -- the states of the owner's ruling, each on the real mounted application with a
// navigator the guard hands it. The interface is read three ways each time (the app's own answer, <html lang>, <html dir>)
// and the store is read, because "nothing changes before the press" is a claim about all four.
async function partB4() {
  console.log('\n=== B4. THE FIRST-RUN LANGUAGE CARD ===');
  // linkedom's navigator cannot be replaced (see runBoot), so the ONE thing handed in here is the device reader's input: the word
  // `navigator` inside ezLangDevice() becomes a literal. Everything the card does with what the reader returns is the shipped code.
  const withDevice = (nav) => (src) => {
    const a = src.indexOf('function ezLangDevice'), b = src.indexOf('function EzFirstRunLang');
    if (a === -1 || b <= a) throw new Error('partB4: the device reader moved; the stub is stale');
    return src.slice(0, a) + src.slice(a, b).replace(/navigator/g, '(' + JSON.stringify(nav) + ')') + src.slice(b);
  };
  const state = (c, w) => ({
    ui: c.grab('ezLangGet()'), html: w.document.documentElement.getAttribute('lang'),
    dir: w.document.documentElement.getAttribute('dir'), stored: c.store.getItem(S.LANG_KEY),
  });
  const marks = (d) => { const o = {}; d.all('[data-ez-lang-pick]').forEach((b) => { o[b.getAttribute('data-ez-lang-pick')] = b.getAttribute('aria-pressed'); }); return o; };
  const cases = [
    ['an Arabic device', { languages: ['ar-KW'], language: 'ar-KW' }, { ar: 'true', en: 'false' }],
    ['an English device', { languages: ['en-US'], language: 'en-US' }, { ar: 'false', en: 'true' }],
    ['a device in a language the table does not have (Esperanto: it will never be a row)', { languages: ['eo'], language: 'eo' }, { ar: 'true', en: 'false' }],
    ['an Esperanto device that also lists English', { languages: ['eo', 'en-GB'], language: 'eo' }, { ar: 'false', en: 'true' }],
    ['an environment that reports no language at all', {}, { ar: 'true', en: 'false' }],
  ];
  for (const [name, nav, want] of cases) {
    const c = buildContext({ seed: {}, mount: true, mutate: withDevice(nav) });
    await tick(150);
    const w = c.window, d = driver(w);
    eq(name + ': the card offers BOTH languages side by side',
      d.all('[data-ez-lang-pick]').map((b) => b.getAttribute('data-ez-lang-pick')), ['ar', 'en']);
    eq('...with the device language pre-selected', marks(d), want);
    eq('...every choice a real button that submits nothing',
      d.all('[data-ez-lang-pick]').filter((b) => b.tagName !== 'BUTTON' || b.getAttribute('type') !== 'button').length, 0);
    eq('...and NOTHING has changed: the interface is Arabic, rtl, and nothing is stored',
      state(c, w), { ui: 'ar', html: 'ar', dir: 'rtl', stored: null });
    await c.settle();
    eq('...and still nothing after the boot has settled', state(c, w), { ui: 'ar', html: 'ar', dir: 'rtl', stored: null });
    c.destroy();
  }

  // a Sorani device says ckb (Android, Chrome ckb-IQ), the table's code is ku: the card must still offer and pre-select Kurdish
  for (const nav of [['ckb-IQ'], ['ckb'], ['ku-IQ']]) {
    const c = buildContext({ seed: {}, mount: true, mutate: withDevice({ languages: nav, language: nav[0] }) });
    await tick(150);
    const d = driver(c.window);
    eq('a Sorani device (' + nav[0] + ') is offered Kurdish, pre-selected', marks(d).ku, 'true');
    c.destroy();
  }
  // pressing English
  {
    const c = buildContext({ seed: {}, mount: true, mutate: withDevice({ languages: ['en-US'], language: 'en-US' }) });
    await tick(150);
    const w = c.window, d = driver(w);
    await d.click(d.all('[data-ez-lang-pick="en"]')[0]);
    await tick(90);
    eq('pressing the pre-selected English applies it at once', state(c, w), { ui: 'en', html: 'en', dir: 'ltr', stored: 'en' });
    eq('...and the card marks it', marks(d), { ar: 'false', en: 'true' });
    await d.click(d.all('[data-ez-lang-pick="ar"]')[0]);
    await tick(90);
    eq('...and the reader can still go back to Arabic from the same card', state(c, w), { ui: 'ar', html: 'ar', dir: 'rtl', stored: 'ar' });
    c.destroy();
  }
  // pressing the language the interface is already in records it
  {
    const c = buildContext({ seed: {}, mount: true, mutate: withDevice({ languages: ['ar-KW'], language: 'ar-KW' }) });
    await tick(150);
    const d = driver(c.window);
    await d.click(d.all('[data-ez-lang-pick="ar"]')[0]);
    await tick(60);
    eq('pressing Arabic on an Arabic device records the choice', c.store.getItem(S.LANG_KEY), 'ar');
    c.destroy();
  }
  // the card left without a choice: the guest door is the way out, on an English device
  {
    const c = buildContext({ seed: {}, mount: true, mutate: withDevice({ languages: ['en-US'], language: 'en-US' }) });
    await tick(150);
    const w = c.window, d = driver(w);
    const guest = d.all('.ezonb-card button').filter((b) => String(b.textContent || '').trim() === String(c.grab("ezT('entry.guest')")))[0];
    if (ok('(the guest door is there to leave the card by)', !!guest)) {
      await d.click(guest);
      await tick(300);
      eq('a card left without a choice keeps the app in Arabic, and records it so the next launch does not ask again',
        state(c, w), { ui: 'ar', html: 'ar', dir: 'rtl', stored: 'ar' });
      eq('...and the card is gone', d.all('[data-ez-lang-pick]').length, 0);
    }
    c.destroy();
  }
  // a reader whose language is already stored is not asked
  for (const [stored, navs] of [['ar', ['en-US']], ['en', ['ar-KW']]]) {
    const c = buildContext({ seed: { [S.LANG_KEY]: stored }, mount: true, mutate: withDevice({ languages: navs, language: navs[0] }) });
    await tick(150);
    const w = c.window, d = driver(w);
    eq('a stored ' + stored + ' on a device reporting ' + navs[0] + ': no language card', d.all('[data-ez-lang-pick]').length, 0);
    eq('...the interface is the stored choice, untouched', state(c, w).ui, stored);
    eq('...and the first-run pill is the control that is there instead', d.all('button[data-ez-lang-toggle]').length, 1);
    c.destroy();
  }
}


/* ===================== C. THE DOCUMENT =================================== */
async function partC() {
  console.log('\n=== C. lang, dir AND THE SWITCH ===');
  const c = buildContext({ seed: { [S.LANG_KEY]: 'en' }, mount: true });
  await tick(60);
  const d = c.window.document.documentElement;
  eq('a stored en settles the document as en without any boot script', d.getAttribute('lang'), 'en');
  eq('...ltr', d.getAttribute('dir'), 'ltr');
  eq('...and stamps the attribute the stylesheet keys off', d.getAttribute('data-ez-lang'), 'en');
  c.grab("ezLangSet('ar')");
  await tick(60);
  eq('switching to ar repaints the document lang', d.getAttribute('lang'), 'ar');
  eq('...and its direction', d.getAttribute('dir'), 'rtl');
  eq('...and the data attribute follows', d.getAttribute('data-ez-lang'), 'ar');
  eq('...and persists the choice under its own key', c.store.getItem(S.LANG_KEY), 'ar');
  c.grab("ezLangSet('en')");
  await tick(60);
  eq('and back again', [d.getAttribute('lang'), d.getAttribute('dir')], ['en', 'ltr']);
  eq('...persisted', c.store.getItem(S.LANG_KEY), 'en');
  c.grab("ezLangSet('eo')");
  eq('a language that is not offered is refused outright', c.grab('ezLangGet()'), 'en');
  eq('...and nothing was written for it', c.store.getItem(S.LANG_KEY), 'en');

  // The shipped document declares ar, so a run that never reaches the boot script still draws
  // the app the way it always drew it.
  ok('the shipped <html> still declares lang="ar" dir="rtl"', /<html lang="ar" dir="rtl">/.test(html));
  // Measured with HTML comments stripped: the prose above the theme boot QUOTES a stylesheet
  // link to explain this very rule, and a tag scanner reads its own explanation as a real tag.
  const head = html.slice(0, html.indexOf('</head>')).replace(/<!--[\s\S]*?-->/g, ' ');
  const iTheme = head.indexOf("localStorage.getItem('murabbi_theme_v1')");
  const iLang = head.indexOf("var K='ezik_ui_lang_v1'");
  const iSheet = head.search(/<link[^>]+rel=["']?stylesheet/i);
  ok('the language boot script runs inside <head>', iLang !== -1);
  ok('...and the THEME boot still runs first', iTheme !== -1 && iTheme < iLang);
  ok('...and both run before any external stylesheet can block them',
    iSheet === -1 || (iTheme < iSheet && iLang < iSheet),
    'theme@' + iTheme + ' lang@' + iLang + ' stylesheet@' + iSheet);

  // Logical properties only: a direction-specific rule would need a second block to serve ltr.
  const css = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));
  // ITEM 106: a ONE-ARGUMENT slice at a missing anchor is slice(-1), which returns the last
  // CHARACTER of the stylesheet -- one byte that satisfies every negative check below exactly
  // as an empty string would, and reads like a found region to anyone scanning the source.
  const langCssAt = css.indexOf('.ezlang-wrap{');
  const langCss = langCssAt === -1 ? '' : css.slice(langCssAt);
  ok('the language CSS was LOCATED before it was searched', langCss.length > 100,
    '.ezlang-wrap{@' + langCssAt + '  len=' + langCss.length);
  ok('the language CSS positions with logical inset, not a physical left/right',
    /inset-inline-(start|end)/.test(langCss) && !/(^|[;{])\s*(left|right)\s*:/m.test(langCss));
  // THE LAYOUT DIRECTION. body{direction:rtl} is declared in the shipped stylesheet, and a CSS
  // declaration beats the dir ATTRIBUTE the boot script writes on <html> — so without an explicit
  // override the English interface is English words inside a right-to-left layout, and every
  // logical margin, padding and inset in the app still resolves the Arabic way. This was measured
  // on a real browser (the first-run control computed direction:rtl with document.dir "ltr"), and
  // it is pinned here so it cannot come back.
  ok('body still declares the Arabic direction, so Arabic is unchanged', /body\s*\{[^}]*direction:\s*rtl/.test(css));
  ok('...and every left-to-right document (English, French, ...) turns the layout with it: the rule is keyed on the dir the boot script sets, not on one language',
    /:root\[dir="ltr"\]\s*body\s*\{[^}]*direction:\s*ltr/.test(css) && !/:root\[data-ez-lang="[a-z]+"\]\s*body\s*\{[^}]*direction:\s*ltr/.test(css));
  ok('...and declares no colour of its own — every value is an existing token',
    langCss.length > 0 && !/#[0-9a-fA-F]{3,8}\b/.test(langCss.replace(/rgba\(0,0,0,[0-9.]+\)/g, '')));
  ok('...and names no bare element or universal selector',
    langCss.length > 0 && !/(^|\})\s*(\*|div|button|span|body|input)\s*\{/.test(langCss));
  c.destroy();
}

/* ===================== D. THE CONTROLS =================================== */
/* D0. THE FIRST RUN.
   The language choice belongs to two places and no others: the card a reader meets BEFORE they
   have a profile, and Settings afterwards. It is deliberately not on the chat, the home, the
   drawer or any rail — a returning reader is not asked to pick a language every time they open
   the app. This part proves the first half of that rule by driving the real first-run card. */
async function partD0() {
  console.log('\n=== D0. THE FIRST RUN OFFERS THE CHOICE ===');
  // No profile at all: this is a device that has never been set up.
  const c = buildContext({ seed: {}, mount: true });
  await tick(150);
  const w = c.window, d = driver(w);

  ok('a device with no profile lands on the first-run card', d.all('.ezonb-card').length === 1);
  const t = d.all('button[data-ez-lang-toggle]')[0];
  if (!ok('...and that card carries the language control', !!t)) { c.destroy(); return; }
  ok('...INSIDE the card, not floating somewhere over the screen',
    !!(t.closest && t.closest('.ezonb-card')));
  eq('...as an explicit type="button", so it cannot submit the card', t.getAttribute('type'), 'button');
  ok('...with an accessible name', !!(t.getAttribute('aria-label') || '').trim());
  eq('...declaring its menu closed', t.getAttribute('aria-expanded'), 'false');
  eq('...and reading the language in use', String(t.textContent || '').trim(), S.AR);

  // ===== APPLE 4.0.0 TOOK THE SECOND STEP AWAY, AND THE CARD IS THE ENTRY DECISION ALONE =====
  // Submission e931435e-f171-4da4-b476-c33fd5dde452 was refused because a reader who had just
  // signed in with Apple was then asked for a name and a year -- values Authentication Services
  // already hands the application. So the step behind this card is GONE: the entry decision is
  // the whole of the first run, and making it puts the reader in the application. The name, the
  // form of address and the year did not go with it; they are in Settings, optional, and D1
  // below drives them there. The language control asserted above is unaffected -- it was always
  // drawn above the step rather than inside one.
  //
  // AND THE ORDER'S OWN REQUIREMENTS ARE MEASURED HERE, on the real mount, because this is the
  // one gate that drives the first run with a document under it. They are: nothing is asked at
  // all; the guest door is on that screen and reachable in ONE press with nothing to search
  // for; and the warning about the wird and the conversations is beside it.
  //
  // THE PROVIDER DOORS ARE NOT DRAWN HERE, AND THIS IS THE GATE THAT SAYS SO. There is no
  // window.ReactNativeWebView under this mount, which is what a browser tab is, and app.jsx
  // reads exactly that through ezikAuthBridge() before deciding whether the two doors exist.
  // api/auth-return.js answers on a scheme only the native shell receives, so on the web the
  // doors could never open -- and two dead controls are the first thing the reader would meet.
  // What stands in their seat instead is the sentence that says where signing in happens, and
  // that is asserted below too: the requirement is "hidden", not "hidden and a hole left".
  //
  // IT MEASURES THE WEB HALF ONLY, DELIBERATELY, AND SAYS SO. The shell half -- the same two
  // doors, live -- is not reachable from here without inventing a window.ReactNativeWebView,
  // and a bridge this file made up would prove that this file can make one up. tools/auth-
  // bridge-measure.cjs owns the seam behind the doors and keeps its own mutants over it.
  const label = (b) => String(b.textContent || '').trim();
  const held = (b) => !!(b && (b.hasAttribute('disabled') || b.disabled === true));
  const btn = (key) => d.all('.ezonb-card button')
    .filter((b) => label(b) === String(c.grab("ezT('" + key + "')")))[0];
  {
    eq('🔴 NOTHING is asked on the first run -- not a name, not a year, not anything',
      d.all('input').length, 0);
    ok('🔴 ...and the fields that were asked for are not merely hidden: no control of any kind',
      d.all('select').length === 0 && d.all('textarea').length === 0);
    const guest = btn('entry.guest');
    ok('the entry screen offers the guest door, inside the card, by its own name', !!guest);
    ok('...and it is LIVE in a browser tab', !!guest && !held(guest));
    ok('...with the warning about the wird and the conversations drawn beside it',
      d.text().indexOf(String(c.grab("ezT('entry.guestWarn')"))) !== -1);
    const google = btn('entry.google'), apple = btn('entry.apple');
    ok('🔴 ...and NEITHER provider door is drawn in a browser tab, where they could not open',
      !google && !apple);
    // A door removed is only removed if nothing of it is left behind: not the label somewhere
    // else in the card, not an empty control keeping its place. So the doors are counted, and
    // the count is the guest door and nothing beside it.
    ok('...leaving the guest door the only door on the entry screen, and no empty one beside it',
      d.all('.ezonb-card button').filter((b) => !b.hasAttribute('data-ez-lang-toggle')).length === 1
      && d.text().indexOf(String(c.grab("ezT('entry.google')"))) === -1
      && d.text().indexOf(String(c.grab("ezT('entry.apple')"))) === -1);
    ok('...with where signing in DOES happen said out loud in their seat, not a gap',
      d.text().indexOf(String(c.grab("ezT('entry.inApp')"))) !== -1);
    // THE SKIP AND THE OPTIONAL LINE WENT WITH THE STEP, in the dictionary as well as on the
    // screen: a string that is still declared is a string a later edit can put back by accident.
    eq('...and the step\'s own two sentences are gone from BOTH dictionaries',
      [c.grab("ezT('entry.skip')"), c.grab("ezT('entry.optional')")], ['', '']);
    eq('...and no profile exists yet', c.store.getItem('child_profile'), null);
  }

  // The language switch is driven on THIS card, before the one press that leaves it: what the
  // switch may not cost is now the card itself, since there is nothing typed left to lose.
  // The boot is closed BEFORE the window opens; the window itself is untouched.
  await c.settle();
  const beforeStore = JSON.stringify(c.store._dump());
  const beforeNet = c.net().length;

  await d.click(t);
  eq('pressing the control opens its own menu', t.getAttribute('aria-expanded'), 'true');
  const items = d.all('.ezlang-menu button');
  eq('...offering one row per declared language', items.length, plain(c.grab('EZ_LANGUAGES') || []).length);
  eq('...each a real button', items.filter((b) => b.tagName !== 'BUTTON').length, 0);
  eq('...none of them a submit', items.filter((b) => b.getAttribute('type') !== 'button').length, 0);
  eq('...each declaring option semantics', items.filter((b) => b.getAttribute('role') !== 'option').length, 0);
  eq('...with the current one marked selected', items.map((b) => b.getAttribute('aria-selected')), items.map((b, i) => i === 0 ? 'true' : 'false'));
  eq('...and no profile was created by opening it', c.store.getItem('child_profile'), null);

  // ar -> en
  await d.click(d.all('.ezlang-menu button')[1]);
  await tick(90);
  eq('choosing English applies it at once', c.grab('ezLangGet()'), 'en');
  eq('...and turns the document round', w.document.documentElement.getAttribute('dir'), 'ltr');
  ok('...and the CARD is in English now', d.text().indexOf('Continue as a guest') !== -1, d.text().slice(0, 60));
  ok('...including the warning that stands over the door',
    d.text().indexOf('you will lose your wird') !== -1);
  eq('...no profile was created', c.store.getItem('child_profile'), null);
  eq('...the screen did not move', d.all('.ezonb-card').length, 1);
  eq('...and it still asks for nothing', d.all('input').length, 0);
  eq('...and not one network request was made', c.net().length, beforeNet);
  eq('...the only thing written is the language itself',
    Object.keys(JSON.parse(beforeStore)).concat([S.LANG_KEY]).sort().filter((k, i, a) => a.indexOf(k) === i),
    Object.keys(c.store._dump()).sort());

  // en -> ar
  await d.click(d.all('button[data-ez-lang-toggle]')[0]);
  await d.click(d.all('.ezlang-menu button')[0]);
  await tick(90);
  eq('and back to Arabic, immediately', c.grab('ezLangGet()'), 'ar');
  eq('...rtl again', w.document.documentElement.getAttribute('dir'), 'rtl');
  eq('...with the card still standing and still asking nothing',
    [d.all('.ezonb-card').length, d.all('input').length], [1, 0]);

  // ===== ONE PRESS, WHICH IS THE WHOLE REQUIREMENT: A REVIEWER REACHES THE APPLICATION IN ONE.
  // This is the case Apple's refusal is about, driven end to end. Before this round the press
  // recorded the answer and handed the reader a second screen asking for a name and a year;
  // now it records the answer, mints the profile ITSELF and the first-run card is gone.
  await d.click(btn('entry.guest'));
  await tick(120);
  eq('one press on the guest door records the answer', c.store.getItem('ezik_entry_v1'), 'guest');
  eq('🔴 ...and the first-run card is GONE -- no second screen behind it', d.all('.ezonb-card').length, 0);
  const made = JSON.parse(c.store.getItem('child_profile') || 'null');
  ok('...because the press created the profile itself', !!made, JSON.stringify(made));
  eq('...with no name, because no name was asked for', made && made.name, '');
  eq('...and no form of address either', made && made.gender, null);
  eq('...and the adult default the owner ruled for, not a child band',
    made && made.age, plain(c.grab('ONBOARDING_DEFAULT_AGE')));
  ok('...and a birth year behind it, so the account ages instead of freezing',
    !!(made && Number.isInteger(made.birthYear) && new Date().getFullYear() - made.birthYear === made.age));
  c.destroy();
}

/* D1. AFTER THE PROFILE EXISTS.
   The other half of the rule, and the one that regressed once: a returning reader must not meet
   the control on any ordinary screen. Every screen below is reached through the app's own
   controls, and each is checked for the toggle by attribute, not by counting. */
async function partD() {
  console.log('\n=== D1. A RETURNING READER MEETS IT ONLY IN SETTINGS ===');
  // ORDER WORLDS (G2): this walk drives the old home grid, so it runs on the app with the worlds switch OFF.
  const c = buildContext({
    mutate: (src) => src.replace('const EZ_WORLDS = true;', 'const EZ_WORLDS = false;'),
    seed: {
      child_profile: JSON.stringify({ name: 'Noor', age: 30, gender: 'male', birthYear: 1996, birthYearProvided: true, pid: 'I18N-D1', createdAt: '2026-01-01T00:00:00.000Z' }),
      disclosureAck: '1', ezik_ai_consent_v1: AI_CONSENT_SEED('I18N-D1'),
    },
    mount: true,
  });
  await tick(150);
  const w = c.window, d = driver(w);
  const toggles = () => d.all('[data-ez-lang-toggle]').length;

  ok('the app opens on the chat, as it always has', d.all('.ezc-dock').length === 1);
  eq('the chat carries NO language control', toggles(), 0);
  eq('...and the first-run card is nowhere on screen', d.all('.ezonb-card').length, 0);

  await d.click(d.all('.ezc-rail button.ezc-icon')[0]);
  await tick(80);
  eq('the side menu carries none either', toggles(), 0);

  const homeEntry = d.all('button').filter((b) => String(b.textContent || '').trim() === 'القائمة')[0];
  if (ok('the side menu offers its home entry', !!homeEntry)) {
    await d.click(homeEntry);
    await tick(140);
    // R4A: which menu a guest has is the app's switch (EZ110_PARTS), and the guest has exactly that
    const LIT_B = (c.grab('EZ110_PARTS') || {}).b === 'public';
    ok('R4A the guest has b exactly as EZ110_PARTS says', LIT_B === (c.window.document.documentElement.getAttribute('data-ez110') === 'b'));
    if (LIT_B) ok('R4A ...and the menu of b was reached', d.all('.ez110-home').length === 1);
    else ok('...and the home screen was reached', d.all('.ezist-mosaic').length === 1);
    eq('the home carries none', toggles(), 0);

    // ONE WAY INTO THE CHAT. The home used to offer two — the small icon in the top nav, and a
    // large "ask Ezik" panel at the head of the mosaic — both calling the same onOpenChat. The
    // panel is gone. Measured on the live DOM, not on the source, because "deleted" and "hidden"
    // look identical in a file and different on a screen.
    eq('the home draws no chat panel at all', d.all('.ezist-ask').length, 0);
    eq('...and nothing is hiding where it was', d.all('[class*="ezist-ask"]').length, 0);
    if (LIT_B) {
      // R4A: the menu of b -- one grid, no group titles (owner, round 3 §3-1); the mushaf and the treasures are the bar's two
      // chosen slots (owner, round 3 §3-2); the default order is the owner's three groups, Quran and Sunnah first (round 2 §4-3)
      const grid = d.all('.ez110-grid')[0];
      if (ok('R4A the menu of b draws its one grid', !!grid)) {
        const tiles = Array.prototype.slice.call(grid.querySelectorAll('[data-ez110-tile]'));
        const ids = tiles.map((e) => e.getAttribute('data-ez110-tile'));
        eq('R4A ...with no empty tile left behind', tiles.filter((e) => !String(e.textContent || '').trim() && !e.querySelector('svg')).length, 0);
        const bar = c.grab('ez110ReadBar()') || [];
        ok('R4A ...and the four modules are all still there: memorize and adhkar on the grid, the mushaf and the treasures in the bar',
          ids.indexOf('memorize') !== -1 && ids.indexOf('adhkar') !== -1 && bar.indexOf('mushaf') !== -1 && bar.indexOf('treasure') !== -1 && d.all('.ez110-nav .ez110-tab').length === 4,
          JSON.stringify({ ids, bar }));
        eq('R4A ...and the memorizer is the FIRST tile (the owner groups: Quran and Sunnah first)', ids[0], 'memorize');
        eq('R4A ...and the women corner is NOT on his grid, because this account answered male', ids.indexOf('women'), -1);
        // YAHIMMAK (26 October): the owner's order puts «يهمّك» FIRST in the knowledge group -- thirteen tiles. Re-cut, not relaxed.
        eq('R4A ...and the fourteen tiles are these, in the order of the owner groups', ids, ["memorize","arbaeen","sunan-day","asmaa","wird","adhkar","tasbih","yahimmak","fatwa","lessons","library","articles","calc","dima"]);
        const artTile = grid.querySelector('[data-ez110-tile="articles"]');
        if (ok('R4A the articles section has a tile of its own on the grid', !!artTile)) {
          ok('R4A ...and the tile is titled with the articles name', String(artTile.textContent || '').indexOf(S.ARTICLES) !== -1, cps(String(artTile.textContent || '').slice(0, 40)));
        }
        eq('R4A ...and the daily verse is NOT one of its tiles', grid.querySelectorAll('.ezist-quran').length, 0);
        eq('R4A ...the daily verse stays out of the Dima banner', d.all('.ezist-quran').length, 0);
        eq('R4A ...and the Dima banner occupies the home header', d.all('.ezist-nav .dimaHomeBanner').length, 1);
      }
    } else {
    const mosaic = d.all('.ezist-mosaic')[0];
    if (ok('the home still draws its mosaic', !!mosaic)) {
      const kids = Array.prototype.slice.call(mosaic.children);
      eq('...with no empty cell left behind',
        kids.filter((e) => !String(e.textContent || '').trim() && !e.querySelector('svg')).length, 0);
      // S118: the daily verse left this grid for the top bar, so it is measured THERE. The
      // assertion is not weakened, it is moved with the thing it names: the verse must still be
      // on the screen, drawn exactly once, and it must no longer be a cell of the mosaic.
      ok('...and the four modules are all still in it',
        ['memorize', 'adhkar', 'mushaf', 'treasure']
          .every((id) => !!mosaic.querySelector('[data-ezik-home-module="' + id + '"]')),
        String(kids.length) + ' children');
      // ITEM 20 / §2 -- THE ORDER, READ OFF THE SHELF ITSELF. theme-coverage-guard drives the
      // builder and reads the array it returns; this reads the DOM the reader actually meets, so
      // an array in the right order rendered in some other one is caught here rather than
      // nowhere. The ids are taken in document order, which under this design IS the reading
      // order and the tab order -- the mosaic maps the owner's one array once and uses no CSS
      // `order` property.
      const shelfIds = Array.prototype.slice.call(mosaic.querySelectorAll('[data-ezik-home-module]'))
        .map((e) => e.getAttribute('data-ezik-home-module'));
      // ITEM 26 / SHIP §1-2 (9 September) -- and the head of the shelf is the NAMES section
      // now, not the articles one. Item 20 §2 put articles first; today's ruling puts
      // «أسماء الله الحسنى» ahead of it. The literal is re-cut, the check is not relaxed.
      eq('...and the names section is the FIRST tile on it', shelfIds[0], 'asmaa');
      // ITEM 20 / §3 -- TURNED OVER, ON THE SAME SHELF AND THE SAME ACCOUNT. This case used to
      // read the women's corner off the END of this shelf, because under D-10 the «male» this
      // account is seeded with changed nothing at all. The owner reversed that on 8 September:
      // the form of address decides, and «male» is the one answer that is not shown the section.
      // Nothing about the seed or the route moved -- the same reader, the same shelf, the
      // opposite answer, which is what a reversed rule is supposed to look like.
      eq('...and the women corner is NOT on his shelf, because this account answered «male»',
        shelfIds.indexOf('women'), -1);
      // ORDER 87D (14 September): the owner ruled that item 87 -- the day from waking to
      // sleeping -- is a SECTION of Ezik, sitting immediately after the adhkar, so it left the
      // side drawer for a tile on this shelf. The literal is re-cut, the check is not relaxed:
      // this is still the DOM in document order, and a shelf rendered in some other order than
      // the array holds still fails here.
      // ITEM 108 (ORDER-108C, 28 September): the owner's order adds the library section, placed
      // after the lessons. Re-cut the same way, not relaxed.
      eq('...and the twelve that remain are these, in the order the shelf rulings fixed', shelfIds,
        ['asmaa', 'articles', 'memorize', 'adhkar', 'sunan-day', 'arbaeen', 'mushaf', 'treasure', 'yahimmak', 'fatwa', 'lessons', 'library', 'prayer']);
      // ITEM 20 / §1 -- THE NAME, READ OFF THE TILE THAT DRAWS IT. A dictionary entry no card
      // renders is a string nobody sees, so the shelf itself is asked what it says.
      const artTile = mosaic.querySelector('[data-ezik-home-module="articles"]');
      if (ok('the articles section has a tile of its own on the shelf', !!artTile)) {
        ok('...and the tile is titled «مقالات عزك»',
          String(artTile.textContent || '').indexOf(S.ARTICLES) !== -1,
          cps(String(artTile.textContent || '').slice(0, 40)));
      }
      eq('...and the daily verse is NOT one of its cells any more', mosaic.querySelectorAll('.ezist-quran').length, 0);
      eq('...the daily verse stays out of the Dima banner', d.all('.ezist-quran').length, 0);
      eq('...and the Dima banner occupies the home header', d.all('.ezist-nav .dimaHomeBanner').length, 1);
    }
    }
    // S118 -- THE BAR HOLDS TWO ELEMENTS AND NO THIRD, and this drives the one that is a
    // control. It used to look for the chat icon by the accessible name «عزك»; that icon, the
    // home button, the settings button, the profile button and the centred brand were all
    // removed from the bar in the same commit, and their four actions moved into the menu the
    // button below opens. Each is walked to its destination further down this part, so nothing
    // is asserted to exist that is not also proved to WORK.
    // ITEM 66 (15 September 2026): BACK TO TWO, AND THIS IS THE TRUTH ABOUT WHY. A compass mark
    // was ruled into this bar and was the third member; on 15 September 2026 the owner ruled the
    // compass ONE entry instead -- in the head of the «الصلاة والقبلة» sheet -- and lifted the
    // bar's mark away. Re-pointed rather than relaxed: the count is still EXACT and never `>=`,
    // the verse is still driven as a control below, and the mark's ABSENCE is a claim of its own
    // further down, written by accessible name so it cannot return unnoticed.
    eq('the home header contains exactly the Dima banner', d.all('.ezist-nav-inner')[0].children.length, 1);
    // ITEM 27: BOTH OF THEM ARE CONTROLS NOW. The owner ruled the daily verse a door -- it opens
    // that verse's tafsir -- so the member that used to be the bar's one display is its second
    // control. The count is still exact and is not relaxed: two members, two controls, and each
    // of the two named on its own line below so a third cannot hide inside the number.
    eq('ITEM 27: the day this guard runs on is its fixed day, and that day\'s entry has a tafsir reference',
      [c.grab('new Date().toDateString()'), !!c.grab('getDailyVerse().ref')], [GUARD_DAY.toDateString(), true]);
    eq('ITEM 27: ...the banner carries exactly its menu and Dima controls', d.all('.ezist-nav button').length, 2);
    // ...AND THE VERSE IS A REAL BUTTON, not a div wearing a handler. What the old display
    // checks were protecting -- that this member is never a thing you can press without the
    // platform knowing -- is what these assert: it is a <button>, so it is focusable, in the
    // tab ring and announced as a control, and it states no role or tabindex of its own to
    // contradict that. It also still holds no SECOND control inside it.
    eq('...the menu remains a real button', d.all('.dimaHomeMenuButton')[0].tagName.toLowerCase(), 'button');
    eq('...the banner opener remains a real button', d.all('.dimaHomeOpen')[0].tagName.toLowerCase(), 'button');
    ok('...the greeting is inside the banner top row',
      !!d.all('.dimaHomeTopRow .dimaHomeMenuButton')[0] && !!d.all('.dimaHomeTopRow .dimaHomeGreeting')[0]);
    eq('...neither banner control nests another control',
      d.all('.dimaHomeMenuButton button, .dimaHomeOpen button, .dimaHomeMenuButton a, .dimaHomeOpen a').length, 0);
    eq('the four controls the bar used to carry are gone from it',
      d.all('.ezist-nav button').filter((b) => ['عزك', 'الرئيسية', 'الإعدادات', 'الحساب']
        .indexOf(String(b.getAttribute('aria-label') || '')) !== -1).length, 0);
    // ITEM 66 (15 September 2026) -- AND NO MEMBER OF THIS BAR IS THE COMPASS MARK. This stands
    // in the place of the block that used to drive the bar's compass control, and it is the claim
    // that proves the lift: the owner ruled on 15 September 2026 that the compass has ONE entry,
    // in the head of the «الصلاة والقبلة» sheet, and that the bar's mark comes out. A claim was
    // not deleted here -- it was REPLACED by one that proves the new state.
    //
    // AND IT IS WRITTEN THE WAY THE OLD BLOCK EXTRACTED ITS ELEMENT: by the accessible name
    // «البوصلة» over every button in the bar, never by index. So a mark that creeps back in under
    // ANY position -- first, last, or between the menu and the verse -- is still counted here and
    // still fails, which an index-shaped claim could not promise.
    eq('ITEM 66: ...and not one of them is the compass mark',
      d.all('.ezist-nav button')
        .filter((b) => String(b.getAttribute('aria-label') || '') === '\u0627\u0644\u0628\u0648\u0635\u0644\u0629').length, 0);
    const navMenu = d.all('.ezist-nav button')[0];
    if (ok('the top nav carries the menu button', !!navMenu)) {
      eq('...and IT is first in the banner top row -- the RTL leading edge, the visual right',
        Array.prototype.slice.call(d.all('.dimaHomeTopRow')[0].children).indexOf(navMenu), 0);
      eq('...as a type="button"', navMenu.getAttribute('type'), 'button');
      eq('...named «القائمة»', navMenu.getAttribute('aria-label'), 'القائمة');
      ok('...drawn as an icon, with no text of its own', !String(navMenu.textContent || '').trim() && !!navMenu.querySelector('svg'));
      // The boot is closed BEFORE the window opens; the window below is the same 180 ms
      // it always was, and the click is the same click.
      await c.settle();
      const before = { chats: c.store.getItem('ezik_chats_v1'), net: c.net().length };
      await d.click(navMenu);
      await tick(180);
      // THE CHAT'S OWN DRAWER, not a second one built for the home.
      eq('...and pressing it opens the menu', d.all('.ezc-drawer').length, 1);
      eq('...exactly one panel, not a parallel drawer', d.all('.ezc-drawer').length + d.all('.ezc-drawer-ov').length, 2);
      eq('...without filing a conversation', c.store.getItem('ezik_chats_v1'), before.chats);
      eq('...and without a request', c.net().length, before.net);
      // and the menu carries the two entries the bar used to hold as icons
      ok('...the menu offers the home entry the bar used to carry',
        !!d.all('.ezc-drawer button').filter((b) => String(b.textContent || '').trim() === 'القائمة')[0]);
      ok('...and the settings/account entry, by the name it always had',
        !!d.all('.ezc-drawer button').filter((b) => String(b.getAttribute('aria-label') || '').indexOf('الإعدادات') === 0)[0]);
      // close it again, so the rest of this part starts where it used to
      await d.click(d.all('.ezc-drawer-ov')[0]);
      await tick(140);
    }
    ok('...and the panel is gone from the source too, not merely unmounted',
      rawCode.indexOf('EzistAsk') === -1 && rawCode.indexOf('ezist-ask') === -1
      && rawCode.indexOf('EZIST_ASK_TITLE') === -1);
    // ...and the words themselves are still where they are needed. The menu writes them as
    // \\uXXXX escapes, so the source is read decoded — a raw search would find nothing and call
    // that a pass.
    const decoded = rawCode.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
    // S118: the menu is no longer written inside the chat's return -- it is one function above
    // the screen ladder, called by the chat AND by the home, so it is sliced from that.
    const drawerAt = decoded.indexOf('const ezikDrawer = () => drawerOpen && (');
    const drawerSrc = drawerAt === -1 ? '' : decoded.slice(drawerAt, decoded.indexOf('// S115: the boot mark', drawerAt));
    ok('the menu source was located', drawerSrc.length > 3000, 'len=' + drawerSrc.length);
    // S118: the handler changed by exactly one thing and it is named here. It was
    // closeDrawerWith(newChat), and newChat only RESETS the thread -- which was enough while
    // this menu could be opened from the chat and from nowhere else. The home opens the same
    // menu now, so the row had to land on the chat as well as reset it, or it would be a control
    // that silently does nothing. newChat itself is untouched and is still what does the reset.
    ok('the side menu still offers «a new conversation», on the app\'s one new-chat handler',
      /onClick=\{\(\) => closeDrawerWith\(startChatFromMenu\)\}/.test(drawerSrc)
      && /const startChatFromMenu = \(\) => \{ newChat\(\); setScreen\('chat'\); \};/.test(decoded)
      && /const newChat = \(\) => \{ resetThread\(\); \};/.test(decoded)
      && drawerSrc.indexOf('محادثة جديدة') !== -1);
    // Reached the way a reader reaches it NOW: home -> the bar's menu button -> the row.
    // Driven by the selector, never by an index into the bar's children.
    await d.click(d.all('.ezist-nav button')[0]);
    await tick(160);
    if (ok('...the menu is reachable from the home', d.all('.ezc-drawer').length === 1)) {
      const newChat = d.all('.ezc-drawer button').filter((b) => /محادثة جديدة|New conversation/.test(String(b.textContent || '')))[0];
      if (ok('...and the entry is really on the screen', !!newChat, d.text().slice(0, 60))) {
        await d.click(newChat);
        await tick(200);
        ok('...and pressing it lands on a chat, FROM THE HOME', d.all('.ezc-dock').length === 1);
        eq('...on an empty one', d.all('.ezc-turn').length, 0);
      }
    }
    // ...and back to the home, because the settings step below starts there.
    await d.click(d.all('.ezc-rail button.ezc-icon')[0]);
    await tick(120);
    const back = d.all('button').filter((b) => String(b.textContent || '').trim() === 'القائمة')[0];
    if (back) { await d.click(back); await tick(160); }
    ok('the home is reachable again', d.all('.ezist-nav').length === 1);
  }

  // Settings, through the app's own route. S118: that route is no longer an icon in the top
  // bar, so this no longer indexes into the bar's children -- `[3] || [2]` was a guess about
  // an arrangement, and it would have gone on passing against whatever button happened to land
  // at that position. The bar's ONE button opens the menu, and the menu's settings row is found
  // by the accessible name it has carried since D88.
  await d.click(d.all('.ezist-nav button')[0]);
  await tick(160);
  const setRow = d.all('.ezc-drawer button').filter((b) => String(b.getAttribute('aria-label') || '').indexOf('الإعدادات') === 0)[0];
  if (!ok('the menu carries the settings entry', !!setRow, d.text().slice(0, 80))) throw new Error('no settings row');
  await d.click(setRow);
  await tick(160);
  ok('settings was reached', d.all('.ezsh-group').length > 0, d.text().slice(0, 80));
  eq('...and THIS is where the control lives — exactly one', toggles(), 1);
  const st = d.all('button[data-ez-lang-toggle]')[0];
  ok('...inside a settings group, not floating', !!(st.closest && st.closest('.ezsh-group')));
  eq('...as a type="button"', st.getAttribute('type'), 'button');
  eq('...showing the current choice', String(st.textContent || '').trim().replace(/[\u25BE\s]+$/, ''), S.AR);

  // It is ONE compact row, not a pair of full-width buttons.
  // ITEM 106: same two-anchor cut, same empty string, and the negative check below is the
  // only one of the three assertions on `set` that emptiness would have satisfied.
  const setAt = html.indexOf('function SettingsSheet');
  const setEnd = html.indexOf('function ParentDashboard');
  const set = (setAt !== -1 && setEnd > setAt) ? html.slice(setAt, setEnd) : '';
  ok('SettingsSheet was LOCATED before it was searched', set.length > 200,
    'function SettingsSheet@' + setAt + '  function ParentDashboard@' + setEnd);
  ok('the settings entry is one compact row', /<div className="ezlang-row"><EzLangControl variant="settings" \/><\/div>/.test(set));
  ok('...inside the shell every other setting uses', /<EzShellGroup title=\{ezT\('settings\.language'\)\}>/.test(set));
  ok('...and it is no longer a radiogroup of full-width buttons',
    set.length > 0 && !/data-ez-lang-opt/.test(set));
  eq('...so the group draws exactly one control', d.all('.ezlang-row button').length, 1);

  // ===== APPLE 4.0.0 -- THE THREE FIELDS, WHERE THEY WENT, DRIVEN FOR REAL =====
  // D0 proves the first run asks NOTHING. This proves the other half of the same order, and it
  // is the half that stops "remove the screen" from meaning "delete the fields": the name, the
  // form of address and the year are HERE, optional, seeded from the account, and they work.
  // It runs on the profile seeded at the head of this part, so what is measured is an EDIT of
  // an account that exists -- pid and all -- and never a second account being minted.
  //
  // TYPING, THE WAY REACT CAN SEE IT — the same delivery chat-ux-guard documents and uses. The
  // DOM value is moved through the PROTOTYPE setter so React's value tracker is not advanced
  // (assigning el.value advances it, and React then drops the event as a keystroke it already
  // knows about); and because React's ChangeEventPlugin does not fire under linkedom at all,
  // the component's OWN registered onChange is then called with the node as its target. That is
  // the shipped handler, not a re-implementation — only the delivery differs.
  const typeInto = async (el, v) => {
    if (!el) throw new Error('nothing to type into');
    let wrote = false;
    try {
      const desc = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value');
      if (desc && typeof desc.set === 'function') { desc.set.call(el, v); wrote = true; }
    } catch (e) {}
    if (!wrote) el.value = v;
    el.dispatchEvent(new w.Event('input', { bubbles: true }));
    await tick(30);
    const key = Object.keys(el).filter((k) => k.indexOf('__reactProps$') === 0)[0];
    const props = key ? el[key] : null;
    if (props && typeof props.onChange === 'function') {
      props.onChange({ target: el, currentTarget: el, preventDefault() {}, stopPropagation() {} });
      await tick(30);
    }
  };
  {
    const title = String(c.grab("ezT('settings.profile')"));
    const group = d.all('.ezsh-group').filter((g) => String(g.textContent || '').indexOf(title) !== -1)[0];
    if (!ok('Settings carries the group the first-run card handed its three fields to', !!group,
      d.text().slice(0, 120))) throw new Error('no profile group in Settings');
    const q = (sel) => Array.prototype.slice.call(group.querySelectorAll(sel));
    const fields = q('input');
    eq('...and it asks for a name and a year, exactly the two the card asked for', fields.length, 2);
    const radios = q('button[role="radio"]');
    // ITEM 9 / F10 -- THREE, NOT TWO. The third answer is «prefer not to say», and it is not
    // decoration: without it a reader who does not want to answer must either name a word that
    // is not true of him or leave the whole block alone, and an abandoned block says nothing
    // about anybody. It writes the SAME null the account has always spelt «not stated» as, so
    // no value downstream of this row moved -- only the number of ways to reach it.
    const LIT_P = (c.grab('EZ110_PARTS') || {}).b === 'public';
    if (LIT_P) eq('R4A ...with the two forms of address of b between them, as a radiogroup (owner, round 3: two answers only)', radios.length, 2);
    else eq('...with the three forms of address between them, as a radiogroup', radios.length, 3);
    eq('...seeded from the account rather than blank', [fields[0].value, fields[1].value], ['Noor', '1996']);
    if (LIT_P) eq('R4A ...and the form of address it already holds is the one marked',
      radios.map((b) => b.getAttribute('aria-checked')), ['true', 'false']);
    else eq('...and the form of address it already holds is the one marked',
      radios.map((b) => b.getAttribute('aria-checked')), ['true', 'false', 'false']);
    // ITEM 20 / §3 -- TURNED OVER, ON THE SCREEN THAT OWNED THE OLD RULE. These two cases used
    // to say that the hide switch is in this same group, and that declaring a form of address
    // had NOT pressed it. That WAS D-10. The switch is gone now, because the row above it
    // decides in its place and a control that could disagree with the account would be a second
    // answer to a question that has one. Its mark is looked for on the WHOLE screen and not
    // merely in this group, so a switch moved rather than removed is still caught.
    eq('...and the switch that used to hide the women corner is GONE from the group',
      q('button[data-ezik-hide-women="switch"]').length, 0);
    eq('...and nothing anywhere on the screen carries its mark',
      d.all('[data-ezik-hide-women]').length, 0);
    // ...AND THE READER IS TOLD WHERE THE ANSWER NOW LIVES. §3 puts the way back in the reader's
    // hands at this very row; a rule nobody is told about is not a way back, it is a surprise.
    if (LIT_P) ok('R4A ...and the rule is stated in words at the row that decides it, naming the two answers of b',
      String(group.textContent || '').indexOf(String(c.grab("ezT('ez110.set.womenRule')"))) !== -1,
      cps(String(group.textContent || '').slice(0, 60)));
    else ok('...and the rule is stated in words at the row that decides it',
      String(group.textContent || '').indexOf(String(c.grab("ezT('settings.womenCornerRule')"))) !== -1,
      cps(String(group.textContent || '').slice(0, 60)));
    const save = () => q('button').filter((b) =>
      String(b.textContent || '').trim() === String(c.grab("ezT('settings.profileSave')")))[0];
    ok('...and a save control that is live to begin with', !!save() && !save().hasAttribute('disabled'));

    // A YEAR THAT IS TYPED AND WRONG STILL SAYS SO, AND STILL HOLDS ITS BUTTON -- the first-run
    // card's one refusal, kept, on a button that is now SAVE and no longer the way into the
    // application. A typo can cost a save; it can no longer cost anybody the app.
    await typeInto(fields[1], '1200');
    ok('a year outside 4..99 is refused, in words', d.text().indexOf(String(c.grab("ezT('onboarding.yearError')"))) !== -1);
    ok('...and it holds the save button', !!save() && save().hasAttribute('disabled'));
    eq('...and nothing was written while it was wrong',
      JSON.parse(c.store.getItem('child_profile')).birthYear, 1996);

    // AND THE THREE ARE WRITTEN, TOGETHER, ONTO THE ACCOUNT THAT ALREADY EXISTS.
    await typeInto(fields[0], 'Sami');
    await typeInto(fields[1], '2000');
    await d.click(q('button[role="radio"]')[1]);
    await tick(40);
    await d.click(save());
    await tick(120);
    const saved = JSON.parse(c.store.getItem('child_profile'));
    eq('the name reached the account', saved.name, 'Sami');
    eq('...the form of address with it', saved.gender, 'female');
    eq('...and the year', saved.birthYear, 2000);
    eq('...with the age DERIVED from it, as it always was',
      saved.age, new Date().getFullYear() - 2000);
    eq('🔴 ...on the SAME account -- the pid a reader\'s conversations are filed under survived',
      [saved.pid, saved.createdAt], ['I18N-D1', '2026-01-01T00:00:00.000Z']);
    ok('...and the reader is told it was saved',
      d.text().indexOf(String(c.grab("ezT('settings.profileSaved')"))) !== -1);

    // AN EMPTY YEAR IS NOT A REFUSAL: it is declining to say, and the answer is the adult the
    // owner ruled for on 25 August -- which is the same answer a reader who never opens this
    // group gets from the entry card.
    await typeInto(d.all('.ezsh-group').filter((g) => String(g.textContent || '').indexOf(title) !== -1)[0].querySelectorAll('input')[1], '');
    await tick(40);
    const save2 = d.all('.ezsh-group').filter((g) => String(g.textContent || '').indexOf(title) !== -1)[0]
      .querySelectorAll('button');
    await d.click(Array.prototype.slice.call(save2).filter((b) =>
      String(b.textContent || '').trim() === String(c.grab("ezT('settings.profileSave')")))[0]);
    await tick(120);
    const cleared = JSON.parse(c.store.getItem('child_profile'));
    eq('an empty year returns the account to the adult default',
      cleared.age, plain(c.grab('ONBOARDING_DEFAULT_AGE')));
    eq('...and to the birth year behind it, so it goes on ageing',
      cleared.birthYear, new Date().getFullYear() - plain(c.grab('ONBOARDING_DEFAULT_AGE')));
    eq('...and it is still the same account', cleared.pid, 'I18N-D1');
  }

  await d.click(st);
  await tick(60);
  eq('it opens its menu in place', d.all('.ezlang-menu').length, 1);
  await d.click(d.all('.ezlang-menu button')[1]);
  await tick(90);
  eq('choosing English from Settings applies it', c.grab('ezLangGet()'), 'en');
  eq('...and persists it', c.store.getItem(S.LANG_KEY), 'en');
  eq('...and still exactly one control on screen', toggles(), 1);

  console.log('\n=== D2. THE PLACEMENT, READ OFF THE SOURCE ===');
  // Not a count: WHERE. The toggle attribute is written once, inside the control, and the
  // control is rendered from exactly two components — the first-run card and Settings.
  const block = rawCode;
  eq('data-ez-lang-toggle is written exactly once, inside the control',
    (block.match(/data-ez-lang-toggle/g) || []).length, 1);
  const renders = [...block.matchAll(/<EzLangControl\b[^/>]*\/>/g)];
  eq('...and the control is rendered in exactly two places', renders.length, 2);
  const owner = (idx) => {
    const before = block.slice(0, idx);
    const m = [...before.matchAll(/^function ([A-Za-z0-9_]+)\s*\(/gm)].pop();
    return m ? m[1] : '(top level)';
  };
  eq('...and those two are the first-run card and the settings sheet',
    renders.map((m) => owner(m.index)).sort(), ['Onboarding', 'SettingsSheet']);
  for (const comp of ['App', 'Home', 'EzikIstanaHome', 'EzistTopNav', 'EzistMasthead', 'FavoritesScreen',
    'AdhkarScreen', 'MushafScreen', 'MemorizeScreen', 'CallScreen', 'ParentDashboard']) {
    const at = block.indexOf('function ' + comp + '(');
    if (at < 0) continue;
    const nxt = block.indexOf('\nfunction ', at + 1);
    const body = block.slice(at, nxt === -1 ? block.length : nxt);
    ok(comp + ' renders no language control', body.indexOf('EzLangControl') === -1);
  }
  ok('...and nothing hides one with CSS instead of not rendering it',
    !/\.ezlang-[a-z-]*\{[^}]*display\s*:\s*none/.test(html) && !/\.ezlang-[a-z-]*\{[^}]*visibility\s*:\s*hidden/.test(html));

  console.log('\n=== D3. THE LIST IS EXTENSIBLE ===');
  const list = plain(c.grab('EZ_LANGUAGES') || []);
  eq('the offer is a data list', list.map((l) => l.code), ['ar', 'en', 'fa', 'fr', 'id', 'ur', 'bn', 'tr', 'ha', 'ms', 'sw', 'ru', 'zh', 'es', 'pt', 'de', 'hi', 'so', 'ps', 'ku', 'uz', 'am', 'ta', 'om']);
  eq('...every entry carries a native name', list.filter((l) => !String(l.nativeName || '').trim()), []);
  eq('...a short label', list.filter((l) => !String(l.shortLabel || '').trim()), []);
  eq('...and a direction', list.filter((l) => ['rtl', 'ltr'].indexOf(l.dir) === -1), []);
  eq('...and EZ_LANGS is derived from it, not written twice',
    plain(c.grab('EZ_LANGS')), list.map((l) => l.code));
  eq('...as is the direction map', plain(c.grab('EZ_LANG_DIR')),
    list.reduce((m, l) => { m[l.code] = l.dir; return m; }, {}));
  ok('...and the menu is built by mapping the list, not by two hardcoded rows',
    /EZ_LANGUAGES\.map\(/.test(block));
  ok('no flag stands in for a language', !/\uD83C[\uDDE6-\uDDFF]/.test(block));

  console.log('\n=== D4. ITEM 20 / \u00a73 -- THE WAY BACK, IN THIS SAME SESSION ===');
  // THE WHOLE OF \u00a73's SECOND PROMISE, DRIVEN RATHER THAN ARGUED. This account opened part D
  // answering \u00abmale\u00bb and its shelf had no women's corner on it -- measured on the live mosaic
  // at D1. The profile block above then changed the answer to \u00abfemale\u00bb with a real press on
  // the real radio and a real press on the real save. The order says the section must come back
  // FOR THAT PRESS, at once, without the application being reopened -- and \u00a72 says it comes back
  // LAST rather than wherever it used to be.
  //
  // NOTHING IS REMOUNTED TO MAKE THIS TRUE. It is the same window, the same React root and the
  // same App that were mounted at the top of this part: the reader simply walks back out of
  // Settings the way the shell's own back control walks him. That is the difference between
  // this case and seeding a second context with \u00abfemale\u00bb -- a snapshot taken at mount would
  // pass the seeded version and fail this one, which is exactly the defect \u00a73 forbids.
  {
    const backBtn = d.all('.ezsh-nav button')[0];
    if (ok('the settings sheet offers the back control the reader leaves by', !!backBtn)) {
      await d.click(backBtn);
      await tick(240);
    }
    if ((c.grab('EZ110_PARTS') || {}).b === 'public') {
      if (ok('R4A ...and it lands him back on the menu of b', d.all('.ez110-home').length === 1, d.text().slice(0, 80))) {
        const backB = d.all('.ez110-grid [data-ez110-tile]').map((e) => e.getAttribute('data-ez110-tile'));
        ok('R4A §3: the women corner is BACK on his grid, for the answer he just saved', backB.indexOf('women') !== -1, JSON.stringify(backB));
        eq('R4A §2: ...and it is back where the owner groups put it -- after the articles, before the calculator', backB.indexOf('women'), backB.indexOf('articles') + 1);
        eq('R4A §3: ...and the fourteen it joins are the fourteen that were there, in their order', backB.filter((x) => x !== 'women'), ["memorize","arbaeen","sunan-day","asmaa","wird","adhkar","tasbih","yahimmak","fatwa","lessons","library","articles","calc","dima"]);
        eq('R4A §3: ...and the account it read is the one the save wrote', JSON.parse(c.store.getItem('child_profile')).gender, 'female');
        eq('R4A §3: ...and no hide key was read or written on the way', c.store.getItem('ezik_hide_women_v1'), null);
      }
    } else
    if (ok('...and it lands him back on the home', d.all('.ezist-mosaic').length === 1,
      d.text().slice(0, 80))) {
      const back = Array.prototype.slice.call(
        d.all('.ezist-mosaic')[0].querySelectorAll('[data-ezik-home-module]'))
        .map((e) => e.getAttribute('data-ezik-home-module'));
      ok('\u00a73: the women corner is BACK on his shelf, for the answer he just saved',
        back.indexOf('women') !== -1, JSON.stringify(back));
      eq('\u00a72: ...and it is back LAST, not where it used to be', back[back.length - 1], 'women');
      // ORDER 87D (14 September): eleven now, for the ruling recorded at the first of these two
      // literals. The property this case exists for is untouched -- the corner comes back LAST
      // and the rest keep their order.
      // ITEM 108 (ORDER-108C, 28 September): twelve, for the library section the owner's order
      // adds after the lessons. Re-cut, not relaxed.
      eq('\u00a73: ...and the twelve it joins are the twelve that were there, in their order',
        back.slice(0, -1),
        ['asmaa', 'articles', 'memorize', 'adhkar', 'sunan-day', 'arbaeen', 'mushaf', 'treasure', 'yahimmak', 'fatwa', 'lessons', 'library', 'prayer']);
      eq('\u00a73: ...and the account it read is the one the save wrote',
        JSON.parse(c.store.getItem('child_profile')).gender, 'female');
      // AND THE ABANDONED KEY PLAYED NO PART IN IT. The device never held one in this run, and
      // the shelf moved anyway -- so what moved it was the form of address and nothing else.
      eq('\u00a73: ...and no hide key was read or written on the way', 
        c.store.getItem('ezik_hide_women_v1'), null);
    }
  }
  c.destroy();
  // ORDER WORLDS (G2b): the same entry with the worlds lit lands on the day world, with the five-place bar.
  {
    const cw = buildContext({
      seed: {
        child_profile: JSON.stringify({ name: 'Noor', age: 30, gender: 'male', birthYear: 1996, birthYearProvided: true, pid: 'I18N-D1W', createdAt: '2026-01-01T00:00:00.000Z' }),
        disclosureAck: '1', ezik_ai_consent_v1: AI_CONSENT_SEED('I18N-D1W'),
      },
      mount: true,
    });
    await tick(150);
    const dw = driver(cw.window);
    ok('WORLDS: the switch is lit in the shipped source', cw.grab('EZ_WORLDS') === true);
    eq('WORLDS: the chat carries NO language control', dw.all('[data-ez-lang-toggle]').length, 0);
    await dw.click(dw.all('.ezc-rail button.ezc-icon')[0]);
    await tick(80);
    eq('WORLDS: ...nor the side menu', dw.all('[data-ez-lang-toggle]').length, 0);
    const homeW = dw.all('button').filter((b) => String(b.textContent || '').trim() === '\u0627\u0644\u0642\u0627\u0626\u0645\u0629')[0];
    if (ok('WORLDS: the side menu still holds its home entry', !!homeW)) {
      await dw.click(homeW);
      await tick(140);
      eq('WORLDS: ...which lands on the day world', dw.all('[data-ezw-world="day"]').length, 1);
      eq('WORLDS: ...with the five-place bar', dw.all('.ezw-bar .ezw-tab').length, 5);
      eq('WORLDS: ...and the old home grid is not drawn', dw.all('.ez110-grid').length, 0);
      eq('WORLDS: ...and no language control there either', dw.all('[data-ez-lang-toggle]').length, 0);
    }
    cw.destroy();
  }
  // ITEM 75 -- THE SEND BUTTON HAS A NAME, AND IT IS THE READER'S OWN LANGUAGE.
  //
  // It had none. The control that sends the question carried no aria-label, no title and no
  // visible text: a screen reader announced an unnamed button on the one screen this whole
  // application is about. The name is ezT('chat.send'), a key both dictionaries already held.
  //
  // IT IS FOUND STRUCTURALLY, and that is the whole point of the selector. The composer's control
  // row is the one .ez-hit inside .ezc-dock, and send is its FIRST button -- source order decides
  // that, and under body{direction:rtl} the first source child paints at the visual right.
  // Nothing here looks at the icon: chat-ux-guard already finds a button by its <polygon>, and an
  // icon is not a name. And nothing here reads the label off the dictionary it is asserting --
  // both values are written out in S above, so a dictionary that lost the key fails this case
  // instead of agreeing with it.
  //
  // TWO CONTEXTS, ONE AT A TIME. buildContext replaces the live generation, so the reader is
  // SEEDED with a language rather than switched inside one window, and each context is destroyed
  // before the next is built -- the rule every other pair in this file follows.
  {
    const SEND_PID = 'I18N-SEND';
    const SEND_PROFILE = JSON.stringify({ name: 'Noor', age: 30, gender: 'male', birthYear: 1996, pid: SEND_PID, createdAt: '2026-01-01T00:00:00.000Z' });
    const readSendName = async (lang) => {
      const seed = { child_profile: SEND_PROFILE, disclosureAck: '1', ezik_ai_consent_v1: AI_CONSENT_SEED(SEND_PID) };
      seed[S.LANG_KEY] = lang;
      const cc = buildContext({ seed: seed, mount: true });
      await tick(200);
      const dd = driver(cc.window);
      const row = dd.all('.ezc-dock .ez-hit')[0];
      const btn = row ? row.querySelector('button') : null;
      const out = {
        onChat: dd.all('.ezc-dock').length === 1,
        found: !!btn,
        label: btn ? String(btn.getAttribute('aria-label') || '') : '',
      };
      cc.destroy();
      return out;
    };
    const sAr = await readSendName('ar');
    const sEn = await readSendName('en');
    ok('ITEM 75: the composer send button carries its own accessible name, in the reader language',
      sAr.onChat && sEn.onChat && sAr.found && sEn.found
      && sAr.label === S.SEND_AR && sEn.label === S.SEND_EN,
      'ar: ' + cps(sAr.label) + '   expected ' + cps(S.SEND_AR)
      + '\n        en: ' + JSON.stringify(sEn.label) + '   expected ' + JSON.stringify(S.SEND_EN)
      + '\n        on the chat  ar=' + sAr.onChat + '  en=' + sEn.onChat
      + '   button found  ar=' + sAr.found + '  en=' + sEn.found);
  }
}


/* ===================== E. THE BLAST RADIUS =============================== */
async function partE() {
  console.log('\n=== E. THE BLAST RADIUS ===');

  // --- E1. the stores, across a real switch ---
  const seed = {
    ezik_chats_v1: JSON.stringify([{ id: 'c1', title: 'محفوظة', at: 1, pinned: true }, { id: 'c2', title: 'ثانية', at: 2 }]),
    ezik_favorite_replies_v1: JSON.stringify([{ id: 'f1', text: 'رد', chatId: 'c1', at: 1 }]),
    murabbi_theme_v1: 'dark',
    ezik_visual_theme_v2: 'istana_33',
    ezik_reading_prefs_v1: JSON.stringify({ 'I18N-A': { fontSize: 'large', reading: true, reduceMotion: true } }),
    tashkeel_v1: '1',
    mushaf_wird_target_v1: '5',
    child_profile: JSON.stringify({ name: 'ن', age: 30, gender: 'male', birthYear: 1996, pid: 'I18N-A', createdAt: '2026-01-01T00:00:00.000Z' }),
    disclosureAck: '1', ezik_ai_consent_v1: AI_CONSENT_SEED('I18N-A'),
  };
  const c = buildContext({ seed, nav: { languages: ['ar-KW'], language: 'ar-KW' }, mount: true });
  await tick(120);
  await c.settle();
  const beforeStore = c.store._dump();
  const beforeNet = c.net().length;
  for (const l of ['en', 'ar', 'en', 'ar']) { c.grab("ezLangSet('" + l + "')"); await tick(50); }
  const afterStore = c.store._dump();
  const changed = Object.keys(Object.assign({}, beforeStore, afterStore))
    .filter((k) => beforeStore[k] !== afterStore[k]);
  eq('switching the language four times touches no key but its own',
    changed.filter((k) => k !== S.LANG_KEY), []);
  eq('...and its own key holds the language actually in use', afterStore[S.LANG_KEY], c.grab('ezLangGet()'));
  for (const k of Object.keys(seed)) {
    eq('...' + k + ' is byte-for-byte what it was', afterStore[k], seed[k]);
  }
  // Not "the app made no request" -- it reads its own daily verse, as it always has. The claim is
  // that SWITCHING THE LANGUAGE makes none: no dictionary is fetched, nothing is reported.
  eq('...and switching the language four times made no request at all', c.net().slice(beforeNet), []);
  eq('...and every request the app did make is same-origin and local',
    c.net().filter((u) => !/^\//.test(u)), []);

  // --- E2. the language never leaves the client ---
  //
  // WHAT STOOD HERE, AND WHY IT DOES NOT ANY MORE.
  //
  // This section used to run `git diff --name-only <BASE>` against a commit id written into the
  // source of this file, and assert that api/**, lib/ledger/**, tools/**, gates.json,
  // recon-audit.cjs, the package manifests, the scripture data and the shipped guards were all
  // "untouched". Those are statements about ONE PHASE's diff. They can only be true for the
  // length of that phase; from the next commit onward they are false BY CONSTRUCTION -- not
  // because anything regressed, but because time passed.
  //
  // Measured, not assumed. The pin was 27112875 (2026-08-04). Fifty-two commits later it failed
  // ELEVEN of its own assertions, and every one of the eleven named work that had been authored,
  // gated and merged on purpose: api/** by D01/D02a/D05, lib/ledger/** and the sourcing modules
  // by the ledger batches, tools/** by the Apple-privacy phase, gates.json and recon-audit.cjs by
  // D14 -- fourteen commits between them. Not one was a regression.
  //
  // The pin had also stopped being what its own comment called it. "The commit this branch
  // started from" is `git merge-base main HEAD`, and main has since absorbed 27112875 entirely;
  // the real merge-base is a different commit. Re-anchoring there fixes nothing -- thirty-six of
  // the same files sit in that diff too. The defect was never which commit was named. It was the
  // QUESTION: a guard whose answer has to become "no" is not measuring a regression, it is
  // measuring the calendar. And because the whole block hung on git, a machine without git
  // turned all of it into a single SKIP and the last line still read "OK: n/n checks passed".
  //
  // So each expired scope seal is replaced by the permanent property it was standing in for --
  // true at every HEAD, false only on a real defect.
  //
  // The fear behind "the server is untouched" was that the interface language would leak out of
  // the client and start being decided, stored or translated on the server. Said that way, it is
  // checkable forever, and it needs no git at all.
  const SCAN_EXT = /\.(js|cjs|mjs|html)$/;
  const walk = (rel, out) => {
    let entries;
    try { entries = fs.readdirSync(path.join(REPO, rel), { withFileTypes: true }); } catch (e) { return out; }
    for (const e of entries) {
      const r = rel ? rel + '/' + e.name : e.name;
      if (e.isDirectory()) { if (e.name !== 'node_modules') walk(r, out); }
      else if (SCAN_EXT.test(e.name)) out.push(r);
    }
    return out;
  };
  const slurp = (f) => { try { return fs.readFileSync(path.join(REPO, f), 'utf8'); } catch (e) { return ''; } };

  const serverTree = ['api', 'lib'].reduce((acc, d) => walk(d, acc), []);
  const scanned = ['api', 'lib', 'tools', 'guards'].reduce((acc, d) => walk(d, acc), [])
    .concat(fs.readdirSync(REPO).filter((f) => SCAN_EXT.test(f)));
  ok('the leak scan reached a real corpus', scanned.length > 50 && serverTree.length > 20,
    scanned.length + ' files scanned, ' + serverTree.length + ' of them server-side');

  // Exact set equality, both directions -- the same discipline the authorisation block used, kept.
  // A new file naming the key fails; and if one of the four stops naming it, that fails too,
  // so this cannot rot into a check that passes because it stopped finding anything.
  //
  // ITEM 32 ADDED THE FOURTH, AND IT IS NOT A NEW PLACE THE KEY IS DECIDED. app.js is the built
  // bundle: index.html's own JSX, compiled ahead of time by tools/build-app.cjs instead of by
  // @babel/standalone in the reader's browser. It names the key because index.html names it, and
  // the gate 'babel' asserts byte equality between the two on every run -- so this entry cannot
  // drift away from the page it is a copy of. The set is WIDENED BY ONE NAMED FILE, not relaxed:
  // a fifth file, or app.js disappearing, still fails here.
  // ITEM 32 DID NOT MOVE index.html OUT OF THIS SET, and the attempt to say it had was caught
  // here: the pre-paint language boot script stays in the <head>, where it has to be, because it
  // sets lang/dir BEFORE the first paint and a bundle loaded at the end of <body> cannot. So the
  // page still names the key, and app.js -- the compiled form of the JSX that also names it --
  // joins it rather than replacing it. Exact in both directions still.
  eq('the interface-language key is named by exactly the page, the built bundle and this guard',
    scanned.filter((f) => slurp(f).indexOf(S.LANG_KEY) !== -1).sort(),
    ['app.js', 'guards/i18n-ui-guard.cjs', 'index.html']);
  // ITEM 10 (2026-09-17): quest.html LEFT this set. The treasure journey that read the key was
  // replaced by the Kunuz hub and its two modes, which are Arabic pages and name the key nowhere.
  // The key itself lives on -- the app still writes and reads it -- so the set narrows by exactly
  // that one file and stays exact in both directions.
  eq('...and no server module reads the device language',
    serverTree.filter((f) => /navigator\s*\.\s*languages?/.test(slurp(f))), []);
  eq('...and no server module carries an interface dictionary',
    serverTree.filter((f) => /\bUI_STRINGS\b|\bQUEST_I18N\b/.test(slurp(f))), []);

  // The theme, as a property of the page rather than as a diff against a dead commit. What the
  // old seal wanted was "this phase changed no colour"; what is true forever is that the token
  // set is complete -- every token the stylesheet USES is one the stylesheet DECLARES. A removed
  // or renamed token is exactly what that catches, and it catches it at any HEAD.
  const nowHtml = html.replace(/\r\n/g, '\n');
  const tokenBlock = nowHtml.slice(nowHtml.indexOf(':root {'), nowHtml.indexOf('</style>')).replace(/\/\*[\s\S]*?\*\//g, ' ');
  const declaredTokens = {};
  for (const m of tokenBlock.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;}]+)[;}]/g)) {
    if (!(m[1] in declaredTokens)) declaredTokens[m[1]] = m[2].trim();
  }
  const usedTokens = [...new Set([...tokenBlock.matchAll(/var\((--[a-z0-9-]+)/g)].map((m) => m[1]))];
  ok('the theme declares a real token set', Object.keys(declaredTokens).length > 40,
    Object.keys(declaredTokens).length + ' tokens declared, ' + usedTokens.length + ' used');
  eq('every theme token the stylesheet uses is one it declares',
    usedTokens.filter((t) => !(t in declaredTokens)), []);

  // The theme GATE, not the theme. theme-coverage-guard.cjs sat on the old allow-list under a
  // narrow, literal authorisation: a named list of exact lines could leave it and nothing else.
  // That authorisation is spent -- the lines went, the phase closed, main absorbed it, and the
  // block that policed it could only ever fire against the dead pin. What it was really guarding
  // is that the gate did not get SOFTENED while the permission was open, and THAT survives as a
  // property of the file itself: no warning, no skip, and a full board still standing.
  const tcg = slurp('theme-coverage-guard.cjs');
  const tcgAssertions = (tcg.match(/^\s*(ok|eq)\(/gm) || []).length;
  ok('the theme gate still runs a full board of assertions', tcgAssertions >= 880, tcgAssertions + ' assertions');
  ok('...and none of them was downgraded to a warning', tcg !== '' && !/\bwarn\(/.test(tcg));
  ok('...and none of them was downgraded to a skip', tcg !== '' && !/\bskip\(/.test(tcg));

  // --- E3. what was proved is what is committed ---
  // The behaviour asserted above was measured by RUNNING these pages off the disk. If they carry
  // uncommitted edits then the proof is about a working copy while the repository holds something
  // else, and the run is worth less than it looks. This is the same discipline attribution-guard
  // already applies to the same two files, and it is ALL that part E still needs git for.
  //
  // These are the git-dependent checks. The sole allowed edit to index.html is the exact, pinned
  // Dima viewport/home-card stylesheet; removing that block must restore the measured page byte
  // for byte. When git is absent the checks are SKIPPED BY NAME and counted.
  const GIT_DEPENDENT = [
    [htmlFile, 'the page whose behaviour was just measured has no unrelated uncommitted edit'],
    ['quest.html', '...and neither has the journey page'],
  ];
  const pending = (() => {
    try {
      return cp.execSync('git status --porcelain', { cwd: REPO, encoding: 'utf8' })
        .split(/\r?\n/).map((l) => l.slice(3).trim()).filter(Boolean)
        .map((p) => p.replace(/^"|"$/g, '').split(' -> ').pop());
    } catch (e) { return null; }
  })();
  for (const [file, name] of GIT_DEPENDENT) {
    if (pending === null) { skip(name, 'git unavailable'); continue; }
    let allowedDimaEdit = false;
    if (file === 'index.html' && pending.indexOf(file) !== -1) {
      try {
        const before = cp.execFileSync('git', ['show', 'HEAD:index.html'], { cwd: REPO, encoding: 'utf8' });
        const current = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
        const marker = '/* Dima layout: keep the section viewport-sized, let the practice card own any overflow, and pin the tomorrow action below it. */';
        const endMarker = '  .ezlang-wrap{position:relative;display:inline-block}';
        const start = current.indexOf(marker), end = current.indexOf(endMarker, start);
        const dimaCssBlock = start < 0 || end < start ? '' : current.slice(start, end);
        const restored = start < 0 || end < start ? '' : current.slice(0, start) + current.slice(end);
        allowedDimaEdit = !!dimaCssBlock && current.indexOf(marker, start + marker.length) === -1
          && crypto.createHash('sha256').update(dimaCssBlock).digest('hex') === '738d903a9b7ecdd771ba9a2d521f1766f06fcebc03b094dd42bf5f4b9521a842'
          && restored === before;
      } catch (e) { allowedDimaEdit = false; }
    }
    ok(name, pending.indexOf(file) === -1 || allowedDimaEdit,
      'uncommitted: ' + JSON.stringify(pending.filter((f) => f === file)) + (allowedDimaEdit ? ' (exact Dima layout block)' : ''));
  }

  // --- E4. the ledger is still off by default ---
  const flag = slurp('lib/ledger/flag.js');
  ok('the ledger env floor is still closed unless LEDGER_RAG is exactly "on"',
    /=== 'on'/.test(flag));

  // --- E5. no secret was introduced ---
  // Unconditional now. This used to scan only the files git reported as changed, so on a machine
  // without git -- and on any run where the diff came back empty -- it scanned nothing at all and
  // still passed.
  const surface = ['index.html', 'quest.html', 'guards/i18n-ui-guard.cjs'].map(slurp).join('\n');
  ok('the secret scan actually has something to read', surface.length > 10000, surface.length + ' chars');
  ok('no key, token or secret appears in the pages this phase owns',
    !/(sk-[A-Za-z0-9]{16,}|AIza[0-9A-Za-z_-]{20,}|xox[baprs]-|-----BEGIN [A-Z ]*PRIVATE KEY)/.test(surface));
  c.destroy();
}

/* ===================== F. WORSHIP SPEECH FAILURE ========================= */
// F-125. These cases execute the shipped loadWorship -> resolveWorshipTags -> formatForTTS
// pipeline with a local fetch double. The model's raw tag body must never be the fallback, and a
// failed canonical-data load must remain audible in the language the reader selected.
async function partWorshipFailure() {
  console.log('\n=== F. WORSHIP SPEECH FAILURE (F-125) ===');

  const run = async (lang, fetchDouble, band) => {
    const c = buildContext({ seed: { [S.LANG_KEY]: lang } });
    c.window.fetch = fetchDouble;
    const resolve = c.grab('resolveWorshipTags');
    const speak = c.grab('formatForTTS');
    const fallback = c.grab("ezT('errors.generic')");
    const raw = 'before <worship id="fixture">MODEL RAW MARKUP</worship> after';
    const resolved = await resolve(raw, band || 'adult');
    const out = { fallback, raw, resolved, spoken: speak(resolved).trim() };
    c.destroy();
    return out;
  };
  const rejectedFetch = async () => { throw new Error('local worship loader rejection'); };
  const malformedFetch = async () => ({ ok: true, json: async () => ({ cells: [] }) });
  const missingFetch = async () => ({ ok: true, json: async () => ({ cells: {} }) });

  for (const lang of ['ar', 'en']) {
    const r = await run(lang, rejectedFetch);
    ok('loader rejection is audible in ' + lang,
      r.spoken.includes(r.fallback) && r.spoken.length > 0,
      JSON.stringify({ fallback: r.fallback, resolved: r.resolved, spoken: r.spoken }));
    ok('loader rejection exposes no raw worship markup in ' + lang,
      !/<\/?worship\b/i.test(r.resolved) && !/MODEL RAW MARKUP/.test(r.resolved), r.resolved);
  }

  const malformed = await run('ar', malformedFetch);
  ok('malformed worship data uses the existing localized failure state',
    malformed.spoken.includes(malformed.fallback) && malformed.spoken.length > 0,
    JSON.stringify(malformed));
  const missing = await run('en', missingFetch);
  ok('a missing worship key uses the existing localized failure state',
    missing.spoken.includes(missing.fallback) && missing.spoken.length > 0,
    JSON.stringify(missing));

  const goldenText = 'GOLDEN  BYTES\nNEXT';
  const success = await run('en', async () => ({
    ok: true,
    json: async () => ({ cells: { 'fixture:adult': { text: goldenText } } }),
  }));
  eq('the current successful worship replacement stays byte-for-byte identical',
    success.resolved, 'before  ' + goldenText + '  after');
  ok('the successful path also exposes neither raw markup nor an empty utterance',
    success.spoken.length > 0 && !/<\/?worship\b/i.test(success.resolved)
      && !/MODEL RAW MARKUP/.test(success.resolved), JSON.stringify(success));
}

/* ===================== G. THE TREASURE JOURNEY =========================== */
// ITEM 10 (2026-09-17). The journey's own language layer (QUEST_I18N, qT, the pre-paint boot that
// read ezik_ui_lang_v1) left with the journey. What replaced it is three Arabic pages. They are
// checked for the two properties that still apply: each declares Arabic, right to left, in its
// markup, and none of them writes the app's language choice -- that choice belongs to the app.
function partF() {
  console.log('\n=== F. THE KUNUZ PAGES (item 10) ===');
  for (const f of ['quest.html', 'quest-ghaws.html', 'quest-harb.html', 'quest-test.html', 'quest-board.html']) {
    const page = fs.readFileSync(path.join(REPO, f), 'utf8');
    ok(f + ' declares Arabic, right to left, before anything paints', /<html lang="ar" dir="rtl">/.test(page));
    ok('...and writes nothing to the app\'s language slot', page.indexOf('ezik_ui_lang_v1') === -1);
  }
}

/* ===================== N. THE COUNTERS THEMSELVES ======================== */
// The four request counters in this file are the assertions the lifecycle at the top was
// written for, and a counter that has stopped looking passes exactly as loudly as one that is
// still watching. So each of them is driven again here against a MUTANT APPLICATION -- the
// shipped source with one real edit, transformed and mounted by the same buildContext, taking
// the same steps -- and the count must move. If a mutant leaves a counter still, that counter
// has stopped being a gate and this part says so.
//
// Nothing is stubbed and nothing is simulated: the edits put a fetch() into the language
// setter and into the home's menu button, which is precisely the thing each assertion forbids.
async function partN() {
  console.log('\n=== N. THE FOUR REQUEST COUNTERS, PROVED TO BITE ===');

  // The three edits, each a single insertion into the shipped source.
  const SETTER = 'function ezLangSet(v) {\n  if (!ezLangValid(v) || v === EZ_LANG) return;\n  EZ_LANG = v;';
  const MENU_BTN = 'className="dimaHomeMenuButton ezhome-focus" onClick={onOpenMenu}';
  const fetchOnSwitch = (url) => (src) => {
    if (src.indexOf(SETTER) === -1) throw new Error('partN: the language setter moved; the mutant is stale');
    return src.replace(SETTER, SETTER + "\n  fetch(" + url + ");");
  };
  const fetchOnMenu = (src) => {
    if (src.indexOf(MENU_BTN) === -1) throw new Error('partN: the home menu button moved; the mutant is stale');
    return src.replace(MENU_BTN, 'className="dimaHomeMenuButton ezhome-focus" onClick={(ev) => { fetch("/menu-open-ping"); return onOpenMenu(ev); }}');
  };
  const LOCAL_DICT = "'/i18n/' + v + '.json'";
  const REMOTE_DICT = "'https://i18n.example.test/' + v + '.json'";
  const HOME_ENTRY = '\u0627\u0644\u0642\u0627\u0626\u0645\u0629';
  const D1_SEED = () => ({
    child_profile: JSON.stringify({ name: 'Noor', age: 30, gender: 'male', birthYear: 1996, pid: 'I18N-N', createdAt: '2026-01-01T00:00:00.000Z' }),
    disclosureAck: '1', ezik_ai_consent_v1: AI_CONSENT_SEED('I18N-N'),
  });

  // --- N1. defends "...and not one network request was made" (D0, the first-run card) ---
  {
    const c = buildContext({ seed: {}, mount: true, mutate: fetchOnSwitch(LOCAL_DICT) });
    await tick(150);
    const d = driver(c.window);
    await c.settle();
    const before = c.net().length;
    const t = d.all('button[data-ez-lang-toggle]')[0];
    await d.click(t);
    await d.click(d.all('.ezlang-menu button')[1]);
    await tick(90);
    ok('MUTANT killed: a first-run card that fetches a dictionary on the switch is COUNTED',
      c.net().length > before, 'before=' + before + ' after=' + c.net().length);
    c.destroy();
  }

  // --- N2. defends "...and without a request" (D1, the home's menu button) ---
  {
    // PATHFILL2-E: the claim this defends is D1's, and D1 walks the old home with the worlds switch OFF. The Zad daily
    // page no longer draws that home's top nav (extension item 1), so the mutant runs where D1 runs.
    const c = buildContext({ seed: D1_SEED(), mount: true, mutate: (src) => fetchOnMenu(src.replace('const EZ_WORLDS = true;', 'const EZ_WORLDS = false;')) });
    await tick(150);
    const d = driver(c.window);
    await d.click(d.all('.ezc-rail button.ezc-icon')[0]);
    await tick(80);
    const homeEntry = d.all('button').filter((b) => String(b.textContent || '').trim() === HOME_ENTRY)[0];
    await d.click(homeEntry);
    await tick(140);
    const navMenu = d.all('.ezist-nav button')[0];
    await c.settle();
    const before = c.net().length;
    await d.click(navMenu);
    await tick(180);
    ok('MUTANT killed: a menu button that pings on the way to opening is COUNTED',
      c.net().length > before, 'before=' + before + ' after=' + c.net().length);
    c.destroy();
  }

  // --- N3. defends "...and switching the language four times made no request at all" (E1) ---
  {
    const c = buildContext({ seed: D1_SEED(), mount: true, mutate: fetchOnSwitch(LOCAL_DICT) });
    await tick(120);
    await c.settle();
    const before = c.net().length;
    for (const l of ['en', 'ar', 'en', 'ar']) { c.grab("ezLangSet('" + l + "')"); await tick(50); }
    ok('MUTANT killed: four switches that each fetch a dictionary are COUNTED',
      c.net().slice(before).length > 0, JSON.stringify(c.net().slice(before)));
    c.destroy();
  }

  // --- N4. defends "...and every request the app did make is same-origin and local" (E1) ---
  {
    const c = buildContext({ seed: D1_SEED(), mount: true, mutate: fetchOnSwitch(REMOTE_DICT) });
    await tick(120);
    await c.settle();
    for (const l of ['en', 'ar', 'en', 'ar']) { c.grab("ezLangSet('" + l + "')"); await tick(50); }
    ok('MUTANT killed: a dictionary fetched from another origin is SEEN as another origin',
      c.net().filter((u) => !/^\//.test(u)).length > 0, JSON.stringify(c.net().filter((u) => !/^\//.test(u))));
    c.destroy();
  }

  // --- and the lifecycle itself, which is what makes those four counts mean one context ---
  eq('no request was ever recorded against a context that had been torn down',
    NET_LEDGER.filter((r) => r.afterDestroy), []);
  eq('and no two contexts were ever alive at the same moment', liveAtOnce, 1);
  ok('...so every counter above counted one application and not a process',
    LIVE.size === 0, 'contexts still live at the end: ' + LIVE.size);
}

/* ===================== known defect 6 (sections fix, 28 Nov 2026) ========= */
// An unclosed @media (max-height:700px) in index.html (near line 1791) put every rule after it -- the language
// picker's own CSS among them -- under that query, so the first-run language card and the Settings language list
// were drawn as bare browser buttons on any screen taller than 700px. Every <style> block closes what it opens, and
// the picker's rule stands at the top level, under no query.
function partKd6() {
  console.log('\n--- known defect 6: index.html style blocks close every brace ---');
  const src = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8');
  const bare = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, '');
  const blocks = [...src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => bare(m[1]));
  const bad = blocks.map((css, i) => { let d = 0, min = 0; for (const ch of css) { if (ch === '{') d++; else if (ch === '}') { d--; if (d < min) min = d; } } return (d !== 0 || min < 0) ? i + ':' + d : ''; }).filter(Boolean);
  eq('every <style> block of index.html closes every brace it opens', bad.join(' '), '');
  const first = blocks[0] || '';
  const at = first.indexOf('.ezlang-wrap{');
  let depth = 0;
  for (const ch of first.slice(0, at < 0 ? 0 : at)) { if (ch === '{') depth++; else if (ch === '}') depth--; }
  ok('...and the language picker\'s rule (.ezlang-wrap) stands at the top level, under no media query', at > 0 && depth === 0, 'at ' + at + ' depth ' + depth);
}

/* ===================== TR4 section files (sections fix 02-3, 28 Nov 2026) ===== */
// The display layer asked every language for every section file and the missing ones answered 404. app.jsx now names,
// per language, the section files that exist; this keeps that table equal to the folders it describes.
function partTr4Files() {
  console.log('\n--- TR4: the per-language section table matches lang/content/<code>/sections ---');
  const src = fs.readFileSync(path.join(REPO, 'app.jsx'), 'utf8');
  const at = src.indexOf('const TR4_SECTION_FILES = {');
  // Named tableSrc, not body: guards/vacuous-assertion-guard.cjs keys an emptyable region by its NAME across the
  // file, so a conditional-empty `body` here made the unrelated `body` checks of partN read as vacuous.
  const tableSrc = at < 0 ? '' : src.slice(at, src.indexOf('};', at));
  const table = {};
  for (const m of tableSrc.matchAll(/^\s*([a-z]{2}): \[([^\]]*)\],?$/gm)) table[m[1]] = (m[2].match(/'([^']+)'/g) || []).map((x) => x.slice(1, -1)).sort();
  const disk = {};
  for (const code of ['am', 'en', 'fa', 'om']) {
    const dir = path.join(REPO, 'lang', 'content', code, 'sections');
    disk[code] = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.json$/.test(f) && f !== 'labels.json').map((f) => f.replace(/\.json$/, '')).sort() : [];
  }
  eq('the table names the four display languages', Object.keys(table).sort().join(','), 'am,en,fa,om');
  eq('...and for each one exactly the section files on disk', JSON.stringify(table), JSON.stringify({ am: disk.am, en: disk.en, fa: disk.fa, om: disk.om }));
}

/* ===================== main ============================================== */
(async function main() {
  console.log('=== i18n-ui-guard (S116) — ' + htmlFile + ' ===');
  await partA();
  partB();
  await partB4();
  await partC();
  await partD0();
  await partD();
  await partE();
  await partWorshipFailure();
  partF();
  partKd6();
  partTr4Files();
  await partN();
  console.log('');
  // The skipped count is stated on its own and never folded into the total. A run that could not
  // reach git covered fewer things than a run that could, and the last line has to say so: the
  // old line reported "OK: n/n checks passed" while a whole section had been skipped wholesale.
  const tail = skipped
    ? '  —  ' + skipped + ' check(s) SKIPPED and therefore NOT covered by this run.'
    : '';
  if (failures === 0) console.log('OK: ' + checks + '/' + checks + ' checks passed.' + tail);
  else console.log('FAILED: ' + failures + ' of ' + checks + ' checks failed.' + tail);
  process.exit(failures === 0 ? 0 : 1);
})().catch((e) => { console.log('GUARD ERROR:\n' + String(e && e.stack ? e.stack : e)); process.exit(1); });
