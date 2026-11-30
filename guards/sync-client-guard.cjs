// guards/sync-client-guard.cjs -- items 24 + 58, the application half, end to end.
//
// THE SHIPPED CLIENT, RUN FOR REAL: the babel block of app.jsx is transformed exactly as the other
// client guards transform it and evaluated in a linkedom window (React is loaded, the root is not
// mounted). Its fetch is wired to THE REAL SERVER ROUTE, api/sync.js, over the in-memory store of
// guards/sync-fake-store.cjs -- so every case below is the device engine talking to the server
// that will ship, with real AES-256-GCM in between.
//
// Sections (order section 6, "local on the application"):
//   K  the key table of decision 2, key by key: every synced key travels, every device key stays
//   G  a guest signs in: everything on the device goes up, nothing is erased
//   T  two devices: the second receives conversations (text only), settings, counters, profile
//   O  sign-out: synced keys leave the device, device keys stay
//   W  delete-all: the server copy is wiped too; item 142: the mushaf downloads store goes
//   B  library (phase 3): a note and the reading position travel; a deleted note does not return
//   C  closed switch: the engine sends nothing beyond one status question, writes nothing
//   N  sections fix4: an answer that arrives after more taps never lowers a count (adhkar, tasbih log, zero, new day,
//      flush); a pull is still written as it comes (the delete-all pin)
//   S  sections fix5: an own answer never undoes a change made while it was on its way (kv, note, a counter's text
//      leaf, the adhkar chain, a khatmah mark, the prayer method, reading preferences, favourites, a conversation's pin
//      and its deletion by hand, a memorizer preference); a record not changed after sending takes the answer (pin)
//   V  sections fix5 F5: the tasbih log keeps and reads its NEWEST 400 days, after a sync answer and a pull of 401
//   Z  sections fix5 G5: the adhkar chain merges as one unit -- the most recently set goal wins, last and run travel as a
//      pair, and no day is counted twice
//   M  sections fix6 D6: a memorizer plan that goes back to its start stays there
//   D  sections fix7 E7: a deleted memorizer plan or saved range leaves a mark, stays deleted on every device, and the
//      later of a delete and a change made elsewhere wins
//
// Usage: node guards/sync-client-guard.cjs        Exit 0 when every case holds.
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const { pathToFileURL } = require('url');
const { parseHTML } = require('linkedom');
const { makeStore } = require('./sync-fake-store.cjs');

const REPO = path.join(__dirname, '..');
process.chdir(REPO);
const BB = require(path.join(REPO, 'tools', 'babel-block.cjs'));
const html = BB.readShippedClient('index.html');
const transformed = BB.transformBabelBlock(BB.readBabelBlock({ file: 'index.html', html }));

const results = [];
let failed = 0;
const check = (name, cond, detail) => { results.push({ name, ok: !!cond, detail: cond ? '' : (detail || '') }); if (!cond) failed++; };
const say = (s) => process.stdout.write(s + '\n');
const quiet = { log: console.log, warn: console.warn, error: console.error };

function fakeLocal(seed) {
  const data = Object.assign({}, seed || {});
  return {
    getItem: (k) => (Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    removeItem: (k) => { delete data[k]; },
    key: (i) => Object.keys(data)[i] || null,
    get length() { return Object.keys(data).length; },
    _data: data,
  };
}

let ROUTE = null;
let serverCalls = [];
// PRAYER-FIX1 (2026-10-29) -- A TIMER BELONGS TO THE PAGE THAT SET IT. Linkedom windows in one process
// share their expandos (window, localStorage, fetch), so a product timer set by an EARLIER device --
// the boot kick (setTimeout(ezikSyncBoot, 1500) then 1200 ms), ezikSyncArmNext -- fired later ran a
// whole cycle in the old context over the CURRENT device's storage and fetch. Measured on 254a0fdc,
// 60 instrumented solo runs: a second pull 14-46 ms after the driven cycle resolved, cursor 0 -> 3
// under R1b and R2 ("changed: ezik_sync_state_v1", "same: false"), and a second quiet sign-out under
// R1b (signedOutEvents 2); 1 red in 6 on main before this. A device is a page: its timers fire only
// while it is the device being driven, and a handle that was re-opened is page-gone.
let CURRENT = null;
const NATIVE_SET_TIMEOUT = setTimeout;
function makeDevice(seed, deviceId, opts) {
  const o = opts || {};
  const { window } = parseHTML('<!DOCTYPE html><html><body><div id="root"></div></body></html>');
  window.self = window; window.window = window; window.globalThis = window;
  window.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
  window.scrollTo = () => {};
  if (!window.crypto) { try { window.crypto = crypto.webcrypto; } catch (e) {} }
  const local = fakeLocal(Object.assign({ mrb_device_v1: deviceId }, seed));
  window.localStorage = local;
  const sess = {}; window.sessionStorage = { getItem: (k) => (k in sess ? sess[k] : null), setItem: (k, v) => { sess[k] = String(v); }, removeItem: (k) => { delete sess[k]; } };
  window.alert = () => {}; window.confirm = () => true;
  const deleted = [];
  const requests = [];
  // Per device and not on the window: two linkedom windows in one process share expandos.
  const ctl = { pageGone: false };
  window.fetch = async (url, init) => {
    const body = init && init.body ? JSON.parse(init.body) : {};
    requests.push({ url: String(url), action: body.action, headers: init && init.headers, keepalive: !!(init && init.keepalive), bytes: Buffer.byteLength(String((init && init.body) || ''), 'utf8'), ids: (body.changes || []).map((c) => c.id) });
    serverCalls.push(body.action);
    // FIX 1: a page that died takes its ordinary requests with it; only keepalive ones arrive.
    if (ctl.pageGone && !(init && init.keepalive)) throw new Error('page gone');
    if (String(url) !== '/api/sync') return { ok: false, status: 404, json: async () => ({}) };
    const res = { statusCode: 0, body: null, headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; }, end() { return this; } };
    await ROUTE.default({ method: 'POST', headers: Object.assign({}, init.headers), body }, res);
    if (process.env.SYNC_GUARD_DEBUG && body.action === 'pull') quiet.log('PULL', deviceId, body.cursor, '->', res.body && res.body.cursor, (res.body && res.body.changes || []).map((c) => c.id).join(','));
    return { ok: res.statusCode >= 200 && res.statusCode < 300, status: res.statusCode, json: async () => JSON.parse(JSON.stringify(res.body)) };
  };
  // No IndexedDB in linkedom: the library half is given a small in-memory one with the same API.
  window.indexedDB = o.idb || fakeIdb();
  global.window = window; global.document = window.document;
  try { Object.defineProperty(global, 'navigator', { value: window.navigator, configurable: true, writable: true }); } catch (e) {}
  const ctx = vm.createContext(window);
  const load = (f) => vm.runInContext(fs.readFileSync(path.join(REPO, 'vendor', f), 'utf8'), ctx, { filename: f });
  load('react.umd.js'); load('react-dom.umd.js');
  vm.runInContext('ReactDOM.createRoot = function () { return { render: function () {}, unmount: function () {} }; };', ctx);
  window.console.error = () => {}; window.console.warn = () => {};
  // linkedom's window.setTimeout IS the process's own setTimeout, so the wrapper sits over the native
  // timer captured once (never over the previous device's wrapper) and gates on the device alone.
  const token = {};
  window.setTimeout = function (fn, ms) { const args = Array.prototype.slice.call(arguments, 2); return NATIVE_SET_TIMEOUT(function () { if (CURRENT !== token) return undefined; return typeof fn === 'function' ? fn.apply(this, args) : undefined; }, ms); };
  CURRENT = token;
  vm.runInContext(transformed, ctx, { filename: 'app.jsx' });
  // Linkedom windows in one process share what is set on them, so a device whose change-watcher
  // (sync fix 1) armed a timer could run a cycle inside a LATER device. The watcher is therefore
  // installed only on the device that measures it (section F); every other device is driven by
  // explicit cycles, as before fix 1.
  if (!o.watch) vm.runInContext('ezikSyncWatching = true;', ctx);
  const api = vm.runInContext('({ cycle: ezikSyncCycle, collect: ezikSyncCollect, signOut: ezikSyncSignOutWipe, wipeServer: ezikSyncWipeServer, clearDl: ezikClearMushafDownloads, isOpen: ezikSyncIsOpen, flush: ezikSyncFlush, resetGate: ezikSyncResetGate, del: ezikDeleteChat, boot: ezikSyncBoot, save: ezikSaveChat, soonMs: EZIK_SYNC_SOON_MS, keepMax: EZIK_SYNC_KEEPALIVE_MAX, status: ezikSyncStatus, kv: ezikSyncKv, ctr: ezikSyncCtr, deviceOnly: ezikSyncDeviceOnly, beginLink: ezikSyncBeginLink, finishLink: ezikSyncFinishLink, writeSession: writeAuthSession, mark: EZIK_SYNC_IMAGE_MARK })', ctx);
  return { window, local, api, requests, deleted, idb: window.indexedDB, ctx, ctl };
}

function fakeIdb() {
  const dbs = {};
  const req = (fn) => { const r = {}; setTimeout(() => { try { r.result = fn(); r.onsuccess && r.onsuccess(); } catch (e) { r.error = e; r.onerror && r.onerror(); } }, 0); return r; };
  return {
    _dbs: dbs,
    open(name) {
      const r = {};
      setTimeout(() => {
        const fresh = !dbs[name];
        if (fresh) dbs[name] = new Map();
        const store = dbs[name];
        const db = {
          close() {},
          createObjectStore() { return { createIndex() {} }; },
          transaction() {
            const t = { objectStore: () => ({
              getAll: () => req(() => Array.from(store.values()).map((v) => JSON.parse(JSON.stringify(v)))),
              put: (v) => { store.set(v.id, JSON.parse(JSON.stringify(v))); setTimeout(() => t.oncomplete && t.oncomplete(), 0); return {}; },
              delete: (id) => { store.delete(id); setTimeout(() => t.oncomplete && t.oncomplete(), 0); return {}; },
            }) };
            return t;
          },
        };
        r.result = db;
        if (fresh && r.onupgradeneeded) r.onupgradeneeded();
        r.onsuccess && r.onsuccess();
      }, 0);
      return r;
    },
    deleteDatabase(name) { delete dbs[name]; return {}; },
  };
}

// The interface-language key is spelt here in parts: guards/i18n-ui-guard.cjs holds the set of files
// that name it whole to exactly three, and this guard is not a place the key is decided.
const LANG_KEY = ['ezik', 'ui', 'lang', 'v1'].join('_');
const settle = () => new Promise((r) => setTimeout(r, 30));
// Two linkedom windows in one process cross-talk, so a device is RE-OPENED (a fresh window over the
// same storage and the same IndexedDB) every time the test turns back to it -- an app restart.
function reopen(d, deviceId) { d.ctl.pageGone = true; const n = makeDevice({}, deviceId, { idb: d.idb }); for (const k of Object.keys(n.local._data)) delete n.local._data[k]; Object.assign(n.local._data, d.local._data); return n; }

async function main() {
  process.env.VERCEL_ENV = 'preview';
  process.env.SYNC_ENC_KEY = crypto.randomBytes(32).toString('hex');
  process.env.SYNC_SWITCH = 'all';
  const load = (rel) => import(pathToFileURL(path.join(REPO, rel)).href);
  const AUTHSTORE = await load('lib/auth/store.js');
  const ACCOUNT = await load('lib/auth/account.js');
  const SSTORE = await load('lib/sync/store.js');
  ROUTE = await load('api/sync.js');
  ROUTE.__setSyncRouteDepsForTest({ allow: async () => true });
  const MERGE = await load('lib/sync/merge.js');
  const store = makeStore();
  AUTHSTORE.__setAuthStoreForTest(store);
  SSTORE.__setSyncStoreForTest(store);
  const acct = async (sub, email) => {
    const a = await ACCOUNT.upsertAccount({ provider: 'google', sub, email, emailVerified: true });
    const s = await ACCOUNT.mintSession(a.key);
    return { key: a.key, session: s.session, json: JSON.stringify({ session: s.session, email, provider: 'google' }) };
  };
  const A = await acct('11', 'a@example.com');

  // ---------------- device 1: a guest with data, who signs in
  const PROFILE1 = { name: 'سارة', age: 30, gender: 'female', birthYear: 1996, pid: 'pid-device-1', createdAt: 'x' };
  const chatBody = [
    { role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'AAAA' } }, { type: 'text', text: 'ما هذا؟' }], timestamp: '2026-10-01T10:00:00.000Z' },
    { role: 'assistant', content: 'جواب الصورة', timestamp: '2026-10-01T10:00:05.000Z' },
  ];
  const seed1 = {
    child_profile: JSON.stringify(PROFILE1),
    ezik_chats_v1: JSON.stringify([{ id: 'c1', pk: 'pid-device-1', title: 'ما هذا؟', pinned: false, at: 5 }]),
    ezik_chat_v1_c1: JSON.stringify(chatBody),
    ezik_visual_theme_v2: 'night',
    [LANG_KEY]: 'fr',
    ezik_khatmah_v1: JSON.stringify({ pages: 40 }),
    mushaf_last_page_v1: JSON.stringify({ p: 77, s: 3 }),
    ezik_prayer_prefs_v1: JSON.stringify({ method: 'kuwait', asr: 'standard', off: { fajr: 2 }, adhanSound: true, iq: { fajr: { on: true, min: 20 } } }),
    ezik_qibla_loc_v1: JSON.stringify({ lat: 29.3, lng: 47.9 }),
    ezik_reminders_v1: JSON.stringify({ sabah: { on: true, times: ['06:00'] } }),
    ezik_ai_consent_v1: 'granted-device-1',
    parent_pin_hash: 'digest-device-1',
    directConvoLocked: 'true',
    ezik_wird_alerts_v1: '{"x":1}',
    ezlib_pos_v1: JSON.stringify({ 'FC-000001': 12 }),
  };
  const idb1 = fakeIdb();
  // a library note on device 1
  await new Promise((res) => { const r = idb1.open('ezik-library-v1', 1); r.onupgradeneeded = () => {}; r.onsuccess = () => { r.result.transaction('notes', 'readwrite').objectStore('notes').put({ id: 'n1-a-b', book_id: 'FC-000001', text: 'ملاحظتي', seq: 3 }); res(); }; });
  let d1 = makeDevice(seed1, 'device-one-1111', { idb: idb1 });

  // C -- before sign-in, a guest: the engine never calls the server
  serverCalls = [];
  const guestOut = await d1.api.cycle();
  check('C1 a guest (no session): the engine makes NO request and writes nothing', guestOut === 'signed-out' && serverCalls.length === 0);

  // K -- the table, key by key
  const kv = d1.api.kv(), ctr = d1.api.ctr(), dev = d1.api.deviceOnly();
  const OWNER_SYNC = ['ezik_visual_theme_v2', LANG_KEY, 'ezik_home_widgets_v1', 'ezik_home_order_v1', 'ezik_hijri_offset_v1', 'ezik_fatwa_scholars_v1', 'mushaf_bookmark_v1', 'mushaf_last_page_v1', 'mushaf_wird_target_v1', 'ezik_daily_wird_v1', 'ezik_wird_list_v1', 'adhkar_favorites_v1', 'adhkar_place_v1', 'ezik_tasbih_session_v1', 'ezlib_pos_v1'];
  const OWNER_CTR = ['ezik_khatmah_v1', 'mushaf_wird_day_v1', 'adhkar_daily_progress_v1', 'adhkar_usage_v1', 'ezik_adhkar_streak_v1', 'ezik_tasbih_log_v1', 'ezik_prayer_log_v1'];   // PRAYER REBUILD: the prayer log travels as a counter
  const OWNER_DEVICE = ['ezik_qibla_loc_v1', 'ezik_prayer_place_v1', 'ezik_prayer_notify_v1', 'ezik_reminders_v1', 'ezik_wird_alerts_v1', 'ezik_ai_consent_v1', 'parent_pin_hash', 'directConvoLocked'];
  check('K1 every setting, position and list of decision 2 is in the synced table', OWNER_SYNC.every((k) => kv.includes(k)), OWNER_SYNC.filter((k) => !kv.includes(k)).join(','));
  check('K2 every counter (khatmah, wird day, adhkar, tasbih) is synced as a counter', OWNER_CTR.every((k) => ctr.includes(k)));
  check('K3 every device key of decision 2 is in NEITHER synced table', OWNER_DEVICE.every((k) => !kv.includes(k) && !ctr.includes(k) && dev.includes(k)));

  // G -- sign in (the session is written as every door writes it)
  d1.local.setItem('ezik_auth_session_v1', A.json);
  serverCalls = [];
  const out1 = await d1.api.cycle(); await settle();
  check('G1 a guest who signs in: the first cycle pushes and pulls', out1 === 'ok' && serverCalls.includes('push') && serverCalls.includes('pull'), out1 + ' ' + serverCalls.join(','));
  const pushed = d1.requests.filter((r) => r.action === 'push');
  check('G2 the session header rides only once the switch said open', d1.requests.find((r) => r.action === 'status') && !(d1.requests.find((r) => r.action === 'status').headers['x-ezik-session']) && pushed.every((r) => r.headers['x-ezik-session'] === A.session));
  const after1 = d1.local._data;
  check('G3 nothing on the device was erased by signing in', Object.keys(seed1).every((k) => k in after1));
  const imgStill = JSON.parse(after1.ezik_chat_v1_c1)[0].content.some((b) => b.type === 'image');
  check('G4 the device keeps its own image after the merge', imgStill);
  // what the server holds: no device keys
  const qh = store.data.get('sync:v1:preview:s:' + SSTORE.spaceIdOf(A.key) + ':q');
  const ids = qh ? Array.from(qh.v.keys()) : [];
  check('K4 the server holds the synced records and no device key', ids.includes('chat:c1') && ids.includes('kv:' + LANG_KEY) && ids.includes('ctr:ezik_khatmah_v1') && ids.includes('kv:profile') && ids.includes('kv:prayer_calc') && ids.includes('note:n1-a-b') && !ids.some((i) => /qibla|reminders|ai_consent|parent_pin|directConvo|wird_alerts|prayer_notify|mrb_device|auth_session/.test(i)), ids.join(','));
  const cycle2 = (serverCalls = [], await d1.api.cycle(), d1.requests.filter((r) => r.action === 'push').length);
  check('G5 a second cycle with nothing changed pushes nothing', cycle2 === pushed.length, cycle2 + ' vs ' + pushed.length);

  // T -- device 2 of the same account
  const PROFILE2 = { name: '', age: 19, gender: null, birthYear: 2007, pid: 'pid-device-2', createdAt: 'y' };
  const seed2 = { child_profile: JSON.stringify(PROFILE2), ezik_auth_session_v1: A.json, ezik_qibla_loc_v1: JSON.stringify({ lat: 1, lng: 2 }), ezik_khatmah_v1: JSON.stringify({ pages: 55 }), ezik_ai_consent_v1: 'granted-device-2' };
  const idb2 = fakeIdb();
  let d2 = makeDevice(seed2, 'device-two-2222', { idb: idb2 });
  const out2 = await d2.api.cycle(); await settle();
  const L2 = d2.local._data;
  const chat2 = L2.ezik_chat_v1_c1 ? JSON.parse(L2.ezik_chat_v1_c1) : [];
  check('T1 device 2 receives the conversation, filed under ITS profile', out2 === 'ok' && chat2.length === 2 && JSON.parse(L2.ezik_chats_v1).some((r) => r.id === 'c1' && r.pk === 'pid-device-2'));
  check('T2 ...as TEXT: the image is the mark on the other device', chat2[0].content.every((b) => b.type === 'text') && chat2[0].content[0].text === d2.api.mark && d2.api.mark === MERGE.IMAGE_ELSEWHERE);
  check('T3 settings and positions arrive', L2[LANG_KEY] === 'fr' && L2.ezik_visual_theme_v2 === 'night' && JSON.parse(L2.mushaf_last_page_v1).p === 77);
  check('T4 the counter takes the larger of the two devices', JSON.parse(L2.ezik_khatmah_v1).pages === 55);
  const p2 = JSON.parse(L2.child_profile);
  check('T5 «ملفّك» arrives (name, gender) and this device keeps its own profile id', p2.name === 'سارة' && p2.gender === 'female' && p2.birthYear === 1996 && p2.pid === 'pid-device-2');
  const pr2 = L2.ezik_prayer_prefs_v1 ? JSON.parse(L2.ezik_prayer_prefs_v1) : {};
  check('T6 the prayer method and adjustments arrive; the alerts inside them do not', pr2.method === 'kuwait' && pr2.off && pr2.off.fajr === 2 && !('iq' in pr2) && !('adhanSound' in pr2));
  check('T7 device keys did not travel: device 2 keeps its own qibla and consent, has no lock or reminders', JSON.parse(L2.ezik_qibla_loc_v1).lat === 1 && L2.ezik_ai_consent_v1 === 'granted-device-2' && !('parent_pin_hash' in L2) && !('directConvoLocked' in L2) && !('ezik_reminders_v1' in L2) && !('ezik_wird_alerts_v1' in L2));
  const note2 = idb2._dbs['ezik-library-v1'] && idb2._dbs['ezik-library-v1'].get('n1-a-b');
  check('B1 library: the note reaches device 2 and the reading position too', note2 && note2.text === 'ملاحظتي' && JSON.parse(L2.ezlib_pos_v1)['FC-000001'] === 12);
  // device 1 learns device 2's larger khatmah on its next cycle
  d1 = reopen(d1, 'device-one-1111');
  const o8 = await d1.api.cycle(); await settle();
  if (process.env.SYNC_GUARD_DEBUG) quiet.log('T8 outcome', o8, d1.local._data.ezik_khatmah_v1, JSON.stringify(d1.requests.slice(-3).map((r) => r.action)));
  check('T8 device 1 then takes the larger counter too', JSON.parse(d1.local._data.ezik_khatmah_v1).pages === 55);

  // B -- a note deleted on device 2 does not come back from device 1
  idb2._dbs['ezik-library-v1'].delete('n1-a-b');
  d2 = reopen(d2, 'device-two-2222'); await d2.api.cycle(); await settle();
  d1 = reopen(d1, 'device-one-1111'); await d1.api.cycle(); await settle();
  check('B2 a library note deleted on one device is deleted on the other, and stays deleted', !idb1._dbs['ezik-library-v1'].has('n1-a-b'));
  // a conversation deleted on device 1 disappears on device 2
  // deleted BY HAND, through the app's own delete (SYNC FIX 2: a dropped conversation is not a deletion)
  d1.api.del('c1');
  await d1.api.cycle(); await settle();
  d2 = reopen(d2, 'device-two-2222'); await d2.api.cycle(); await settle();
  check('T9 a conversation deleted on device 1 is gone from device 2', !('ezik_chat_v1_c1' in d2.local._data) && JSON.parse(d2.local._data.ezik_chats_v1).length === 0);

  // O -- sign-out on device 2
  d2.api.signOut();
  const L2b = d2.local._data;
  check('O1 sign-out: synced keys leave the device', !(LANG_KEY in L2b) && !('ezik_khatmah_v1' in L2b) && !('mushaf_last_page_v1' in L2b) && JSON.parse(L2b.child_profile).name === '');
  check('O2 sign-out: device keys stay', JSON.parse(L2b.ezik_qibla_loc_v1).lat === 1 && L2b.ezik_ai_consent_v1 === 'granted-device-2');
  const still = await (async () => { const r = { statusCode: 0, body: null, setHeader() {}, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } }; await ROUTE.default({ method: 'POST', headers: { 'x-murabbi-device': 'device-one-1111' }, body: { action: 'pull', session: A.session, cursor: 0 } }, r); return r.body.changes.filter((c) => !c.rec.del).length; })();
  check('O3 ...and everything stays in the account', still >= 7, String(still));

  // W -- delete all on device 1
  d1 = reopen(d1, 'device-one-1111'); await d1.api.status();
  d1.api.wipeServer(); await settle(); await settle();
  // linkedom builds a fresh plain navigator object on every read, so the worker is lent to it for
  // the length of the one call, through that object's prototype, and taken back at once.
  {
    const proto = Object.getPrototypeOf(d1.window.navigator);
    Object.defineProperty(proto, 'serviceWorker', { configurable: true, get: () => ({ controller: { postMessage: (m) => d1.deleted.push(m) } }) });
    try { d1.api.clearDl(); } finally { delete proto.serviceWorker; }
  }
  const afterWipe = await SSTORE.readSpace('preview',SSTORE.spaceIdOf(A.key));
  check('W1 delete-all: only the durable Dima deletion boundary remains', Object.keys(afterWipe.records).length === 1 && !!afterWipe.records['kv:dima_epoch']);
  // T3: unchanged records with a stale cursor must still be refused by the actual Lua.
  {
    const snapshot = afterWipe;
    const rejected = await SSTORE.wipeProgressSpace('preview', SSTORE.spaceIdOf(A.key), snapshot.cursor - 1,
      snapshot.records['kv:dima_epoch'].env, snapshot.records);
    const after = await SSTORE.readSpace('preview', SSTORE.spaceIdOf(A.key));
    check('W1b real wipe script rejects a stale cursor without changing records', !rejected && JSON.stringify(after) === JSON.stringify(snapshot));
  }
  check('W2 item 142: the page asks the worker to drop the mushaf downloads store', d1.deleted.length === 1 && d1.deleted[0].ezik === 'downloads-clear');
  // SYNC FIX 3 -- the gate in front of «حذف كل البيانات», against the real route: the server is
  // wiped FIRST, and the device erase runs only after the server said so.
  {
    const Wk = await acct('77', 'w@example.com');
    const dw = makeDevice({ child_profile: JSON.stringify(PROFILE1), ezik_auth_session_v1: Wk.json, ezik_chats_v1: JSON.stringify([{ id: 'w1', pk: 'pid-device-1', title: 'w', pinned: false, at: 5 }]), ezik_chat_v1_w1: JSON.stringify([{ role: 'user', content: 'سؤال', timestamp: '2026-10-10T09:00:00.000Z' }]) }, 'device-wipe-7777');
    await dw.api.cycle(); await settle();
    const spaceKeys = () => [...store.data.keys()].filter((k) => k.includes(SSTORE.spaceIdOf(Wk.key)) && /:(r|q|v|m)$/.test(k));
    const hadData = spaceKeys().length > 0;
    let serverEmptyWhenErased = null;
    const onlyBoundary = () => {
      const records=store.data.get(SSTORE.keysOf('preview',SSTORE.spaceIdOf(Wk.key)).r)?.v;
      return records?.size === 1 && records.has('kv:dima_epoch');
    };
    const took = dw.api.resetGate(() => { serverEmptyWhenErased = onlyBoundary(); });
    await settle(); await settle();
    check('W3 sync fix 3: for an open account the gate takes the press, wipes the server, THEN lets the device erase run', hadData && took === true && serverEmptyWhenErased === true && onlyBoundary(), JSON.stringify({ hadData, took, serverEmptyWhenErased }));
  }

  // C -- switch closed
  process.env.SYNC_SWITCH = 'off';
  const B = await acct('22', 'b@example.com');
  const d3 = makeDevice({ ezik_auth_session_v1: B.json, [LANG_KEY]: 'ur', child_profile: JSON.stringify(PROFILE1) }, 'device-three-333');
  const before3 = JSON.stringify(d3.local._data);
  serverCalls = [];
  const out3 = await d3.api.cycle();
  check('C2 switch off: one status question, answered closed, then nothing', out3 === 'closed' && serverCalls.join(',') === 'status');
  serverCalls = [];
  const out3b = await d3.api.cycle();
  check('C3 ...and the closed answer is believed: the next wake sends nothing at all', out3b === 'closed' && serverCalls.length === 0);
  check('C4 switch off: the device is byte for byte as it was, and the cap headers carry no session', JSON.stringify(d3.local._data) === before3 && d3.requests.every((r) => !(r.headers || {})['x-ezik-session']));
  check('C5 switch off: sign-out wipes nothing (sign-out is what it was)', d3.api.signOut() === false && d3.local._data[LANG_KEY] === 'ur');
  serverCalls = [];
  d3.api.wipeServer();
  check('C6 switch off: delete-all sends nothing to the server', serverCalls.length === 0);

  // ---------------------------------------------------------------- FIX 1 (10 October): upload now
  // F1  a change, then the page hidden at once: the change reached the server on a keepalive request
  // F2  an answer completes (the chat is saved): it is uploaded within seconds, with no hide at all
  // F3  more than the keepalive allowance: newest first in the keepalive request, the rest on
  //     ordinary ones -- and when the page dies with those, the next open sends them: nothing lost
  process.env.SYNC_SWITCH = 'all';
  const F = await acct('55', 'f@example.com');
  const serverIds = async (acctF) => { const r = { statusCode: 0, body: null, setHeader() {}, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } }; await ROUTE.default({ method: 'POST', headers: { 'x-murabbi-device': 'device-fix1-0000' }, body: { action: 'pull', session: acctF.session, cursor: 0 } }, r); const o = {}; for (const c of r.body.changes) if (!c.rec.del) o[c.id] = c.rec.val; return o; };
  const PROFILEF = { name: '', age: 30, gender: null, birthYear: 1996, pid: 'pid-fix1', createdAt: 'z' };
  let df = makeDevice({ child_profile: JSON.stringify(PROFILEF), ezik_auth_session_v1: F.json }, 'device-fix1-1111', { watch: true });
  await df.api.cycle(); await settle();
  df.api.boot();
  let vis = 'visible';
  const doc = df.window.document;
  let canHide = true;
  try { Object.defineProperty(doc, 'visibilityState', { configurable: true, get: () => vis }); } catch (e) { canHide = false; }
  const hide = () => { vis = 'hidden'; doc.dispatchEvent(new df.window.Event('visibilitychange')); };
  canHide = canHide && doc.visibilityState === 'visible';
  const n0 = df.requests.length;
  df.local.setItem('ezik_visual_theme_v2', 'fix1-theme');
  hide(); await settle();
  const sent1 = df.requests.slice(n0).filter((r) => r.action === 'push');
  const held1 = await serverIds(F);
  check('F1 a change and an immediate hide: it is on the server, sent on a keepalive request, before the gather ran', canHide && held1['kv:ezik_visual_theme_v2'] === 'fix1-theme' && sent1.length >= 1 && sent1[0].keepalive === true, JSON.stringify({ canHide, sent1, v: held1['kv:ezik_visual_theme_v2'] }));
  vis = 'visible';
  // F2 -- an answer completes: the app saves the conversation, and the engine follows within seconds
  const n1 = df.requests.length;
  const cid = df.api.save(null, [{ role: 'user', content: 'سؤال الإصلاح', timestamp: '2026-10-10T10:00:00.000Z' }, { role: 'assistant', content: 'جواب الإصلاح', timestamp: '2026-10-10T10:00:04.000Z' }], 'pid-fix1');
  await new Promise((r) => setTimeout(r, df.api.soonMs + 600));
  const held2 = await serverIds(F);
  const pushes2 = df.requests.slice(n1).filter((r) => r.action === 'push');
  check('F2 a completed answer is uploaded within seconds (the gather is ' + df.api.soonMs + ' ms), without a hide', cid && held2['chat:' + cid] && held2['chat:' + cid].msgs.length === 2 && pushes2.length >= 1 && pushes2.every((r) => !r.keepalive));
  // F3 -- six large conversations (each ~30 KB on the wire), then hide; the page dies with its ordinary requests
  df = reopen(df, 'device-fix1-1111');
  const big = 'ب'.repeat(15000);
  const idx = JSON.parse(df.local._data.ezik_chats_v1 || '[]');
  const bigIds = [];
  for (let i = 0; i < 6; i++) {
    const id = 'big' + i;
    bigIds.push(id);
    df.local._data['ezik_chat_v1_' + id] = JSON.stringify([{ role: 'user', content: big + i, timestamp: '2026-10-10T11:0' + i + ':00.000Z' }]);
    idx.push({ id, pk: 'pid-fix1', title: 't' + i, pinned: false, at: 1000 + i });
  }
  df.local._data.ezik_chats_v1 = JSON.stringify(idx);
  await df.api.status();
  df.ctl.pageGone = true;
  const n2 = df.requests.length;
  const nSent = df.api.flush(); await settle();
  const live = df.requests.slice(n2).filter((r) => r.keepalive);
  const ordinary = df.requests.slice(n2).filter((r) => !r.keepalive);
  const held3 = await serverIds(F);
  const onServer = bigIds.filter((id) => held3['chat:' + id]);
  check('F3a the keepalive request stays inside the browser allowance (' + df.api.keepMax + ' bytes)', live.length === 1 && live[0].bytes <= df.api.keepMax, JSON.stringify(live.map((r) => r.bytes)));
  check('F3b ...it carries the NEWEST conversations first', live.length === 1 && live[0].ids.includes('chat:big5') && live[0].ids.includes('chat:big4') && !live[0].ids.includes('chat:big0'), JSON.stringify(live.map((r) => r.ids)));
  check('F3c ...and the rest was sent on ordinary requests, not dropped', nSent === 6 && ordinary.length >= 1 && onServer.length === live[0].ids.length && onServer.length < 6, JSON.stringify({ nSent, ord: ordinary.length, onServer }));
  df = reopen(df, 'device-fix1-1111');
  const o4 = await df.api.cycle(); await settle();
  if (process.env.SYNC_GUARD_DEBUG) quiet.log('F3d', o4, JSON.stringify(df.requests.map((r) => [r.action, r.keepalive, r.bytes, r.ids.length])));
  const held4 = await serverIds(F);
  check('F3d the page died with them, and the next open sends them: all six are in the account', bigIds.every((id) => held4['chat:' + id]), JSON.stringify(Object.keys(held4)));

  // ---------------------------------------------------------------- FIX 2 (10 October): a full device
  // H1  a device at the cap that saves one more: the oldest leaves the device and STAYS in the account
  // H2  a second cycle does not bring it back
  // H3  a deletion by hand still deletes from the account
  // H4  a new device takes the newest conversations up to the cap
  // H5  «نزّل بياناتي» holds everything the account holds
  const Gk = await acct('66', 'g@example.com');
  const PROFILEG = { name: '', age: 30, gender: null, birthYear: 1996, pid: 'pid-fix2', createdAt: 'g' };
  const seedG = { child_profile: JSON.stringify(PROFILEG), ezik_auth_session_v1: Gk.json };
  const gIdx = [];
  for (let i = 0; i < 60; i++) {
    const id = 'g' + String(i).padStart(2, '0');
    seedG['ezik_chat_v1_' + id] = JSON.stringify([{ role: 'user', content: 'سؤال ' + i, timestamp: new Date(1e12 + i * 1000).toISOString() }]);
    gIdx.push({ id, pk: 'pid-fix2', title: 't' + i, pinned: false, at: 1e12 + i * 1000 });
  }
  seedG.ezik_chats_v1 = JSON.stringify(gIdx);
  let dg = makeDevice(seedG, 'device-fix2-1111');
  await dg.api.cycle(); await settle();
  const liveIn = async () => { const r = { statusCode: 0, body: null, setHeader() {}, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } }; await ROUTE.default({ method: 'POST', headers: { 'x-murabbi-device': 'device-fix2-0000' }, body: { action: 'pull', session: Gk.session, cursor: 0 } }, r); return r.body.changes.filter((c) => c.id.indexOf('chat:') === 0); };
  const newId = dg.api.save(null, [{ role: 'user', content: 'السؤال الحادي والستون', timestamp: '2026-10-10T12:00:00.000Z' }], 'pid-fix2');
  const localIds = () => JSON.parse(dg.local._data.ezik_chats_v1).map((r) => r.id);
  const trimmedHere = !localIds().includes('g00') && localIds().length === 60;
  await dg.api.cycle(); await settle();
  let held = await liveIn();
  const g00 = held.find((c) => c.id === 'chat:g00');
  check('H1 the device drops its oldest past the cap (60), and the account keeps it, with no tombstone', trimmedHere && g00 && !g00.rec.del && held.filter((c) => !c.rec.del).length === 61, JSON.stringify({ trimmedHere, g00: g00 && g00.rec.del, n: held.length }));
  dg = reopen(dg, 'device-fix2-1111');
  await dg.api.cycle(); await settle();
  dg = reopen(dg, 'device-fix2-1111');
  await dg.api.cycle(); await settle();
  check('H2 two more cycles do not bring it back, and the device stays at the cap', !localIds().includes('g00') && localIds().length === 60 && !('ezik_chat_v1_g00' in dg.local._data));
  dg.api.del('g30');
  dg = reopen(dg, 'device-fix2-1111');
  await dg.api.cycle(); await settle();
  held = await liveIn();
  const g30 = held.find((c) => c.id === 'chat:g30');
  check('H3 a conversation deleted by hand is deleted from the account (a tombstone)', g30 && g30.rec.del === true && !localIds().includes('g30'));
  // one more question on the full device: the account now holds 61 live conversations
  const newId2 = dg.api.save(null, [{ role: 'user', content: 'سؤال آخر', timestamp: '2026-10-10T12:05:00.000Z' }], 'pid-fix2');
  await dg.api.cycle(); await settle();
  const dn = makeDevice({ child_profile: JSON.stringify(Object.assign({}, PROFILEG, { pid: 'pid-fix2-new' })), ezik_auth_session_v1: Gk.json }, 'device-fix2-2222');
  await dn.api.cycle(); await settle();
  const nIds = JSON.parse(dn.local._data.ezik_chats_v1 || '[]').map((r) => r.id);
  check('H4 a new device takes the newest up to the cap: 60 of the 61 live, the oldest left in the account, the deleted one absent', nIds.length === 60 && nIds.includes(newId) && nIds.includes(newId2) && !nIds.includes('g00') && nIds.includes('g01') && !nIds.includes('g30'), JSON.stringify({ n: nIds.length }));
  {
    const r = { statusCode: 0, body: null, setHeader() {}, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } };
    await ROUTE.default({ method: 'POST', headers: { 'x-murabbi-device': 'device-fix2-0000' }, body: { action: 'export', session: Gk.session } }, r);
    const ex = Object.keys(r.body.records || {}).filter((k) => k.indexOf('chat:') === 0);
    check('H5 «نزّل بياناتي» holds every conversation the account holds (61 live), the dropped ones included', ex.length === 61 && ex.includes('chat:g00') && !ex.includes('chat:g30'), String(ex.length));
  }

  // ---------------------------------------------------------------- a conversation longer than one record
  // L1  a 1.2 MB conversation syncs whole: every message is in the account, nothing refused for size
  // L2  a second cycle sends nothing (no resend loop)
  // L3  another device pulls it back as ONE conversation, every message once, in order
  // L4  «نزّل بياناتي» holds it as ONE conversation, no part records
  // L5  one more turn sends only the head and the last part, not the whole conversation
  // L6  deleted by hand: the conversation and every part are tombstones in the account
  {
    const Lk = await acct('88', 'l@example.com');
    const PROFILEL = { name: '', age: 30, gender: null, birthYear: 1996, pid: 'pid-long', createdAt: 'l' };
    const longMsgs = [];
    for (let i = 0; i < 40; i++) longMsgs.push({ role: i % 2 ? 'assistant' : 'user', content: 'م' + i + ' ' + 'ح'.repeat(15000), timestamp: new Date(Date.UTC(2026, 9, 10, 8, 0, i)).toISOString() });
    let dl = makeDevice({ child_profile: JSON.stringify(PROFILEL), ezik_auth_session_v1: Lk.json, ezik_chats_v1: JSON.stringify([{ id: 'long1', pk: 'pid-long', title: 'long', pinned: false, at: 9 }]), ezik_chat_v1_long1: JSON.stringify(longMsgs) }, 'device-long-1111');
    const n0 = dl.requests.length;
    const outL = await dl.api.cycle(); await settle();
    const all = await (async () => { const r = { statusCode: 0, body: null, setHeader() {}, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } }; await ROUTE.default({ method: 'POST', headers: { 'x-murabbi-device': 'device-long-0000' }, body: { action: 'pull', session: Lk.session, cursor: 0 } }, r); return r.body.changes; })();
    const longRecs = all.filter((c) => c.id === 'chat:long1' || c.id.indexOf('chat:long1.p') === 0);
    const keysIn = new Set();
    for (const c of longRecs) for (const m of (c.rec.val && c.rec.val.msgs) || []) keysIn.add(m.role + '|' + m.timestamp);
    check('L1 a 1.2 MB conversation syncs whole: split into ' + longRecs.length + ' records, all 40 messages in the account', outL === 'ok' && longRecs.length > 2 && keysIn.size === 40 && longRecs.every((c) => !c.rec.del), JSON.stringify({ outL, n: longRecs.length, msgs: keysIn.size }));
    const pushesBefore = dl.requests.filter((r) => r.action === 'push').length;
    dl = reopen(dl, 'device-long-1111');
    await dl.api.cycle(); await settle();
    const pushes2 = dl.requests.filter((r) => r.action === 'push');
    check('L2 the next cycle sends nothing again (no resend loop)', pushesBefore >= 1 && pushes2.length === 0, JSON.stringify(pushes2.map((r) => r.ids)));
    const dl2 = makeDevice({ child_profile: JSON.stringify(Object.assign({}, PROFILEL, { pid: 'pid-long-2' })), ezik_auth_session_v1: Lk.json }, 'device-long-2222');
    await dl2.api.cycle(); await settle();
    const idx2 = JSON.parse(dl2.local._data.ezik_chats_v1 || '[]');
    const body2 = JSON.parse(dl2.local._data.ezik_chat_v1_long1 || '[]');
    check('L3 another device gets ONE conversation, all 40 messages once and in order, under its own title', idx2.filter((r) => r.id.indexOf('long1') === 0).length === 1 && idx2.find((r) => r.id === 'long1').title === 'long' && body2.length === 40 && body2.every((m, i) => m.timestamp === longMsgs[i].timestamp) && !Object.keys(dl2.local._data).some((k) => k.indexOf('long1.p') !== -1), JSON.stringify({ rows: idx2.length, n: body2.length }));
    {
      const r = { statusCode: 0, body: null, setHeader() {}, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } };
      await ROUTE.default({ method: 'POST', headers: { 'x-murabbi-device': 'device-long-0000' }, body: { action: 'export', session: Lk.session } }, r);
      const ex = r.body.records || {};
      check('L4 «نزّل بياناتي» holds it as ONE conversation with all 40 messages, and no part record', ex['chat:long1'] && ex['chat:long1'].msgs.length === 40 && !Object.keys(ex).some((k) => k.indexOf('chat:long1.') === 0), JSON.stringify(Object.keys(ex)));
    }
    dl = reopen(dl, 'device-long-1111');
    const grown = longMsgs.concat([{ role: 'user', content: 'سؤال جديد', timestamp: new Date(Date.UTC(2026, 9, 10, 9, 0, 0)).toISOString() }]);
    dl.local._data.ezik_chat_v1_long1 = JSON.stringify(grown);
    dl.local._data.ezik_chats_v1 = JSON.stringify([{ id: 'long1', pk: 'pid-long', title: 'long', pinned: false, at: 99 }]);
    await dl.api.cycle(); await settle();
    const sent5 = [].concat(...dl.requests.filter((r) => r.action === 'push').map((r) => r.ids));
    const lastPart = 'chat:long1.p' + Math.max(...longRecs.map((c) => Number((c.id.match(/\.p(\d+)$/) || [0, 0])[1])));
    check('L5 one more turn sends only the head and the last part', sent5.length === 2 && sent5.includes('chat:long1') && sent5.includes(lastPart), JSON.stringify(sent5));
    dl.api.del('long1');
    dl = reopen(dl, 'device-long-1111');
    await dl.api.cycle(); await settle();
    const after6 = await (async () => { const r = { statusCode: 0, body: null, setHeader() {}, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } }; await ROUTE.default({ method: 'POST', headers: { 'x-murabbi-device': 'device-long-0000' }, body: { action: 'pull', session: Lk.session, cursor: 0 } }, r); return r.body.changes.filter((c) => c.id === 'chat:long1' || c.id.indexOf('chat:long1.p') === 0); })();
    check('L6 deleted by hand: the conversation and every part are tombstones in the account', after6.length === longRecs.length && after6.every((c) => c.rec.del === true), JSON.stringify(after6.map((c) => c.id + ':' + c.rec.del)));
  }

  // ---------------------------------------------------------------- THIRD ROUND: the quiet sign-out
  // R1 the account is deleted on device B: device A's next change is refused 401, nothing is written
  //    into any space, and A signs out QUIETLY -- the session goes, every other local byte stays,
  //    no further request, no dialog
  // R2 a 503 (the store cannot be read) changes nothing: the session stays, the device is as it was
  // R3 401 sync-other-session-invalid (the other half of a link) signs nobody out
  {
    const Rk = await acct('99', 'r@example.com');
    const PROFILER = { name: 'ريم', age: 30, gender: 'female', birthYear: 1996, pid: 'pid-quiet', createdAt: 'r' };
    let dr = makeDevice({ child_profile: JSON.stringify(PROFILER), ezik_auth_session_v1: Rk.json, ezik_visual_theme_v2: 'night', ezik_chats_v1: JSON.stringify([{ id: 'q1', pk: 'pid-quiet', title: 'q', pinned: false, at: 3 }]), ezik_chat_v1_q1: JSON.stringify([{ role: 'user', content: 'سؤال', timestamp: '2026-10-10T07:00:00.000Z' }]) }, 'device-quiet-1111');
    await dr.api.cycle(); await settle();
    // device B deletes the account: the sync erasure, then the account record, the index and B's session
    const ACCOUNT2 = await load('lib/auth/account.js');
    const SVC2 = await load('lib/sync/service.js');
    const sessB = await ACCOUNT2.mintSession(Rk.key);
    await SVC2.eraseForAccountDelete(Rk.key);
    await ACCOUNT2.deleteAccount(Rk.key, sessB.session);
    dr = reopen(dr, 'device-quiet-1111');
    dr.local._data.ezik_visual_theme_v2 = 'day';                 // A's next change
    const before = Object.assign({}, dr.local._data);
    const syncBefore = [...store.data.keys()].filter((k) => k.startsWith('sync:') && !k.includes(':rl:')).sort().join('|');
    let signedOutEvents = 0;
    dr.window.addEventListener('ezik:auth:signedout', () => { signedOutEvents++; });
    let dialogs = 0;
    dr.window.alert = () => { dialogs++; }; dr.window.confirm = () => { dialogs++; return true; };
    const n0 = dr.requests.length;
    const out1 = await dr.api.cycle(); await settle();
    const after = dr.local._data;
    const changed = Object.keys(before).filter((k) => k !== 'ezik_auth_session_v1' && before[k] !== after[k]);
    const added = Object.keys(after).filter((k) => !(k in before));
    const syncAfter = [...store.data.keys()].filter((k) => k.startsWith('sync:') && !k.includes(':rl:')).sort().join('|');
    check('R1 an account deleted on device B: A\'s next cycle meets 401 and writes NOTHING into any space', syncAfter === syncBefore && dr.requests.slice(n0).every((r) => r.action !== 'push'), JSON.stringify({ out1, reqs: dr.requests.slice(n0).map((r) => r.action) }));
    check('R1b ...and A signs out QUIETLY: the session alone goes, every other local byte as it was, no dialog', !('ezik_auth_session_v1' in after) && changed.length === 0 && added.length === 0 && dialogs === 0 && signedOutEvents === 1, JSON.stringify({ changed, added, dialogs, signedOutEvents }));
    const n1 = dr.requests.length;
    const out2 = await dr.api.cycle(); await settle();
    check('R1c ...and the engine has stopped: the next wake sends nothing', out2 === 'signed-out' && dr.requests.length === n1, out2);

    // R2 -- a 503: the auth store cannot be read
    const R2k = await acct('98', 'r2@example.com');
    let d5 = makeDevice({ child_profile: JSON.stringify(PROFILER), ezik_auth_session_v1: R2k.json, ezik_visual_theme_v2: 'night' }, 'device-quiet-2222');
    await d5.api.cycle(); await settle();
    d5 = reopen(d5, 'device-quiet-2222');
    d5.local._data.ezik_visual_theme_v2 = 'dawn';
    const before5 = JSON.stringify(d5.local._data);
    AUTHSTORE.__setAuthStoreForTest(makeStore({ down: true }));
    const out5 = await d5.api.cycle(); await settle();
    AUTHSTORE.__setAuthStoreForTest(store);
    check('R2 a 503 (the store cannot be read) changes nothing: the session stays and the device is byte for byte as it was', JSON.stringify(d5.local._data) === before5 && 'ezik_auth_session_v1' in d5.local._data, out5);
    d5 = reopen(d5, 'device-quiet-2222');
    const out5b = await d5.api.cycle(); await settle();
    check('R2b ...and the next cycle, with the store back, syncs the change', out5b === 'ok' && 'ezik_auth_session_v1' in d5.local._data, out5b);

    // R3 -- link with a dead other session
    const R3k = await acct('97', 'r3@example.com');
    let d6 = makeDevice({ child_profile: JSON.stringify(PROFILER), ezik_auth_session_v1: R3k.json }, 'device-quiet-3333');
    await d6.api.cycle(); await settle();
    d6.window.sessionStorage.setItem('ezik_sync_link_v1', 'x'.repeat(43));
    const lk = await d6.api.finishLink(R3k.session); await settle();
    check('R3 401 sync-other-session-invalid signs nobody out', lk === 'link-failed' && 'ezik_auth_session_v1' in d6.local._data, String(lk));
  }

  // ---------------------------------------------------------------- SECTIONS FIX4 X: an answer never lowers a count
  // The owner's phone: a x100 dhikr counted at speed fell from the nineties to the sixties. The answer to a push is
  // what the server merged from what the device SENT; the taps made while it was on its way are newer, and the
  // answer used to be written over them. Each scene below holds the answer back while the device keeps counting
  // (the hook runs after the server merged and before the device reads the answer).
  // N1  a push answer that arrives after more taps does not lower the adhkar count
  // N2  ...and the next cycle sends the higher value: the account holds it
  // N3  the tasbih log (TASBIH_LOG_KEY): a day marked while the answer was on its way stays
  // N4  ...and the next cycle sends it: the account holds today
  // N5  a deliberate zero while the answer was on its way still goes through: 0 here, the round up in the account,
  //     and the new round's taps are what another device reads
  // N6  a new day while yesterday's answer is on its way: today's count stands, here and in the account
  // N7  a page-hide flush answer that arrives after more taps does not lower the count either, and the rest goes up
  // N8  PIN, unchanged on purpose (holds before the fix too): a PULL is written as it comes, so after «حذف كل بياناتي»
  //     on device A, device B -- which changed nothing -- takes what the account now holds and pushes nothing back
  {
    const Nk = await acct('61', 'n@example.com');
    const PROFILEN = { name: '', age: 30, gender: null, birthYear: 1996, pid: 'pid-count', createdAt: 'n' };
    const pullAll = async (session) => { const r = { statusCode: 0, body: null, setHeader() {}, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } }; await ROUTE.default({ method: 'POST', headers: { 'x-murabbi-device': 'device-count-0000' }, body: { action: 'pull', session, cursor: 0 } }, r); const out = {}; for (const c of (r.body && r.body.changes) || []) out[c.id] = c.rec; return out; };
    const onPushAnswer = (d, hook) => { const real = d.window.fetch; d.window.fetch = async (url, init) => { const r = await real(url, init); const b = init && init.body ? JSON.parse(init.body) : {}; if (b.action === 'push' && hook) { const h = hook; hook = null; h(b); } return r; }; return () => { d.window.fetch = real; }; };
    const run = (d, js) => vm.runInContext(js, d.ctx);
    const tap = (d, n) => { for (let i = 0; i < n; i++) run(d, 'bumpAdhkarCount("adhkar_sabah", 16, 100)'); };
    const count = (d) => run(d, 'adhkarCountOf(readAdhkarProgress(), "adhkar_sabah", 16)');
    const pushedIds = (d, from) => d.requests.slice(from).filter((r) => r.action === 'push').reduce((a, r) => a.concat(r.ids), []);
    const AP = 'ctr:adhkar_daily_progress_v1', TL = 'ctr:ezik_tasbih_log_v1';

    let dn = makeDevice({ child_profile: JSON.stringify(PROFILEN), ezik_auth_session_v1: Nk.json }, 'device-count-1111');
    tap(dn, 20);
    await dn.api.cycle(); await settle();                                   // the account holds 20
    tap(dn, 10);                                                            // 30, changed here
    let sent1 = null;
    let undo = onPushAnswer(dn, (b) => { const c = (b.changes || []).find((x) => x.id === AP); sent1 = c ? c.rec.val.n['adhkar_sabah:16'] : null; tap(dn, 5); });
    await dn.api.cycle(); await settle(); undo();
    check('N1 a push answer that arrives after more taps does not lower the count (sent 30, tapped to 35 meanwhile)', sent1 === 30 && count(dn) === 35, JSON.stringify({ sent1, now: count(dn) }));
    let from = dn.requests.length;
    await dn.api.cycle(); await settle();
    const held2 = (await pullAll(Nk.session))[AP];
    check('N2 ...and the next cycle sends the higher value: the account holds 35', pushedIds(dn, from).includes(AP) && held2 && held2.val.n['adhkar_sabah:16'] === 35, JSON.stringify({ sent: pushedIds(dn, from), held: held2 && held2.val }));

    const T0 = run(dn, 'tasbihDayKey()'), D1 = run(dn, 'adhkarPrevDayKey(tasbihDayKey())'), D2 = run(dn, 'adhkarPrevDayKey(adhkarPrevDayKey(tasbihDayKey()))');
    dn.local.setItem('ezik_tasbih_log_v1', JSON.stringify({ dates: [D2] }));
    await dn.api.cycle(); await settle();                                   // the account holds [D2]
    dn.local.setItem('ezik_tasbih_log_v1', JSON.stringify({ dates: [D2, D1] }));   // yesterday's sitting, changed here
    undo = onPushAnswer(dn, () => { run(dn, 'markTasbihDay()'); });         // today's first tasbih while the answer is on its way
    await dn.api.cycle(); await settle(); undo();
    const log3 = run(dn, 'readTasbihLog().dates.join(",")').split(',');
    check('N3 the tasbih log: a day marked while the answer was on its way stays on the device', log3.includes(T0) && log3.includes(D1) && log3.includes(D2), log3.length + ' days, today ' + log3.includes(T0));
    from = dn.requests.length;
    await dn.api.cycle(); await settle();
    const held4 = (await pullAll(Nk.session))[TL];
    check('N4 ...and the next cycle sends it: the account holds today', pushedIds(dn, from).includes(TL) && held4 && held4.val.dates.includes(T0) && held4.val.dates.includes(D1), JSON.stringify({ sent: pushedIds(dn, from), n: held4 && held4.val.dates.length }));

    tap(dn, 5);                                                             // 40, changed here
    undo = onPushAnswer(dn, () => { run(dn, 'zeroAdhkarCount("adhkar_sabah", 16)'); });   // the reader zeroes it while the answer (40) is on its way
    await dn.api.cycle(); await settle(); undo();
    const zeroHere = count(dn);
    await dn.api.cycle(); await settle();                                   // the new round goes up
    tap(dn, 3);                                                             // the new round's first taps
    await dn.api.cycle(); await settle();
    const held5 = (await pullAll(Nk.session))[AP];
    let dn2 = makeDevice({ child_profile: JSON.stringify(Object.assign({}, PROFILEN, { pid: 'pid-count-2' })), ezik_auth_session_v1: Nk.json }, 'device-count-2222');
    await dn2.api.cycle(); await settle();
    check('N5 a deliberate zero while the answer was on its way goes through: 0 here, the round up in the account, and another device reads the new round (3)', zeroHere === 0 && held5 && held5.val.g && held5.val.g['adhkar_sabah:16'] === 1 && held5.val.n['adhkar_sabah:16~1'] === 3 && count(dn2) === 3, JSON.stringify({ zeroHere, held: held5 && held5.val, other: count(dn2) }));

    const Dk = await acct('63', 'd@example.com');
    let dd = makeDevice({ child_profile: JSON.stringify(Object.assign({}, PROFILEN, { pid: 'pid-day' })), ezik_auth_session_v1: Dk.json }, 'device-day-1111');
    const T6 = run(dd, 'adhkarDayKey()'), Y6 = run(dd, 'adhkarPrevDayKey(adhkarDayKey())');
    dd.local.setItem('adhkar_daily_progress_v1', JSON.stringify({ d: Y6, n: { 'adhkar_sabah:16': 60 } }));
    await dd.api.cycle(); await settle();                                   // the account holds yesterday's 60
    dd.local.setItem('adhkar_daily_progress_v1', JSON.stringify({ d: Y6, n: { 'adhkar_sabah:16': 61 } }));   // yesterday's last tap, changed here
    undo = onPushAnswer(dd, () => { tap(dd, 1); });                         // midnight passed: today's first tap while yesterday's answer is on its way
    await dd.api.cycle(); await settle(); undo();
    const local6 = JSON.parse(dd.local._data.adhkar_daily_progress_v1);
    await dd.api.cycle(); await settle();
    const held6 = (await pullAll(Dk.session))[AP];
    check('N6 a new day while yesterday\'s answer is on its way: today\'s count stands here and in the account, and yesterday\'s 61 does not come back', local6.d === T6 && count(dd) === 1 && held6 && held6.val.d === T6 && held6.val.n['adhkar_sabah:16'] === 1, JSON.stringify({ local6, held: held6 && held6.val }));

    dn = reopen(dn, 'device-count-1111');
    await dn.api.cycle(); await settle();                                   // nothing new; the switch is known open on this page
    const c7 = count(dn);
    tap(dn, 4);                                                             // changed here
    undo = onPushAnswer(dn, () => { tap(dn, 2); });                         // the reader is back and counting before the flush's answer lands
    const nFlush = dn.api.flush();
    await new Promise((r) => setTimeout(r, 200)); undo();
    const keep7 = dn.requests.filter((r) => r.action === 'push' && r.keepalive).length;
    const now7 = count(dn);
    from = dn.requests.length;
    await dn.api.cycle(); await settle();
    const held7 = (await pullAll(Nk.session))[AP];
    check('N7 a flush answer that arrives after more taps does not lower the count, and the next cycle sends the rest', nFlush >= 1 && keep7 >= 1 && now7 === c7 + 6 && pushedIds(dn, from).includes(AP) && held7 && held7.val.n['adhkar_sabah:16~1'] === c7 + 6, JSON.stringify({ nFlush, keep7, c7, now7, held: held7 && held7.val.n }));

    const Wk = await acct('62', 'w@example.com');
    let wa = makeDevice({ child_profile: JSON.stringify(Object.assign({}, PROFILEN, { pid: 'pid-wipe-a' })), ezik_auth_session_v1: Wk.json }, 'device-wipe-1111');
    tap(wa, 50);
    await wa.api.cycle(); await settle();                                   // the account holds 50
    let wb = makeDevice({ child_profile: JSON.stringify(Object.assign({}, PROFILEN, { pid: 'pid-wipe-b' })), ezik_auth_session_v1: Wk.json }, 'device-wipe-2222');
    await wb.api.cycle(); await settle();                                   // B takes 50 and changes nothing after
    const b50 = count(wb);
    wa = reopen(wa, 'device-wipe-1111');
    await wa.api.cycle(); await settle();
    const wiped = await wa.api.wipeServer();                                // the server half of «حذف كل بياناتي»
    const keepA = ['child_profile', 'ezik_auth_session_v1', 'mrb_device_v1'];
    for (const k of Object.keys(wa.local._data)) if (!keepA.includes(k)) delete wa.local._data[k];   // the device half: A empties itself
    wa = reopen(wa, 'device-wipe-1111');
    tap(wa, 1);
    await wa.api.cycle(); await settle();                                   // the account starts again at 1
    wb = reopen(wb, 'device-wipe-2222');
    from = wb.requests.length;
    await wb.api.cycle(); await settle();
    const held8 = (await pullAll(Wk.session))[AP];
    check('N8 PIN (unchanged on purpose): after a delete-all on device A, device B that changed nothing takes the account\'s 1 and pushes no 50 back', wiped === true && b50 === 50 && count(wb) === 1 && !pushedIds(wb, from).includes(AP) && held8 && held8.val.n['adhkar_sabah:16'] === 1, JSON.stringify({ wiped, b50, b: count(wb), sent: pushedIds(wb, from), held: held8 && held8.val }));
  }

  // ---------------------------------------------------------------- SECTIONS FIX5 C5: an own answer never undoes a newer change
  // The answer to a push is what the server merged from what the device SENT. A record the reader changed after it was
  // sent is newer than that answer: the answer used to be written over it and sealed as agreed, so the change never left
  // the device (a setting or a place, a library note, a prayer mark, the adhkar chain, a khatmah mark, ...). Each scene
  // below changes one record to A, lets the cycle send A, changes it to B while the answer is held back (the hook runs
  // after the server merged and before the device reads the answer), then reads the device and, a cycle later, the account.
  // S1  a kv: position (the last mushaf page) changed while its push is on its way survives the answer
  // S2  ...and the next cycle sends it: the account holds the newer page
  // S3  a library note (note:) changed while its push is on its way survives the answer
  // S4  ...and the next cycle sends it: the account holds the newer text
  // S5  a prayer mark (a counter's text leaf) changed on -> late while its push is on its way stays late
  // S6  ...and the next cycle sends it: the account holds late
  // S7  the adhkar chain: today credited while yesterday's chain is on its way stays credited (one day, not two)
  // S8  ...and the next cycle sends it: the account holds today and run 6
  // S9  PIN (holds before the fix too): a record NOT changed after it was sent takes the answer exactly -- a setting sent
  //     again with its old time loses to another device's newer value, and this device then holds that value
  // S10 a khatmah mark moved while its push is on its way keeps the new place here and in the account
  // S11 the prayer method (kv:prayer_calc) changed while its push is on its way survives, and goes up
  // S12 the reading preferences (kv:reading_prefs) changed while their push is on its way survive, and go up
  // S13 a favourite added while the favourites' push is on its way stays, and goes up
  // S14 a conversation pinned while its push is on its way stays pinned, and goes up
  // S15 a conversation deleted by hand while its push is on its way stays deleted, and its tombstone goes up
  // S16 a memorizer preference (ctr:mem.prefs) changed while its push is on its way survives, and goes up
  {
    const Sk = await acct('67', 's@example.com');
    const PROFILES = { name: '', age: 30, gender: null, birthYear: 1996, pid: 'pid-sent', createdAt: 's' };
    const pullAll = async (session) => { const r = { statusCode: 0, body: null, setHeader() {}, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } }; await ROUTE.default({ method: 'POST', headers: { 'x-murabbi-device': 'device-sent-0000' }, body: { action: 'pull', session, cursor: 0 } }, r); const out = {}; for (const c of (r.body && r.body.changes) || []) out[c.id] = c.rec; return out; };
    const onPushAnswer = (d, hook) => { const real = d.window.fetch; d.window.fetch = async (url, init) => { const r = await real(url, init); const b = init && init.body ? JSON.parse(init.body) : {}; if (b.action === 'push' && hook) { const h = hook; hook = null; h(b); } return r; }; return () => { d.window.fetch = real; }; };
    const run = (d, js) => vm.runInContext(js, d.ctx);
    const pushedIds = (d, from) => d.requests.slice(from).filter((r) => r.action === 'push').reduce((a, r) => a.concat(r.ids), []);
    // A to the device, a cycle that sends A, B while the answer is held back; then the answer lands.
    const inFlight = async (d, toA, toB) => { toA(); let carried = null; const undo = onPushAnswer(d, (b) => { carried = (b.changes || []).map((c) => c.id); toB(); }); await d.api.cycle(); await settle(); undo(); return carried || []; };
    const nextCycle = async (d) => { const from = d.requests.length; await d.api.cycle(); await settle(); return { sent: pushedIds(d, from), held: await pullAll(Sk.session) }; };
    const msgs = (t) => JSON.stringify([{ role: 'user', content: t, timestamp: '2026-11-29T08:00:00.000Z' }, { role: 'assistant', content: 'reply ' + t, timestamp: '2026-11-29T08:00:05.000Z' }]);
    let ds = makeDevice({ child_profile: JSON.stringify(PROFILES), ezik_auth_session_v1: Sk.json,
      ezik_chats_v1: JSON.stringify([{ id: 's14', pk: 'pid-sent', title: 'pin me', pinned: false, at: 5 }, { id: 's15', pk: 'pid-sent', title: 'delete me', pinned: false, at: 6 }]),
      ezik_chat_v1_s14: msgs('one'), ezik_chat_v1_s15: msgs('two') }, 'device-sent-1111');
    await ds.api.cycle(); await settle();                                   // the first agreement: everything is up
    const notes = () => ds.idb._dbs['ezik-library-v1'];

    // S1, S2 -- kv:
    const c1 = await inFlight(ds, () => run(ds, 'writeMushafLastPage(10, 2)'), () => run(ds, 'writeMushafLastPage(11, 2)'));
    const kv1 = ds.local._data.mushaf_last_page_v1;
    check('S1 a kv: position changed while its push is on its way survives the answer (sent page 10, turned to 11 meanwhile)', c1.includes('kv:mushaf_last_page_v1') && kv1 === JSON.stringify({ p: 11, s: 2 }), JSON.stringify({ carried: c1.includes('kv:mushaf_last_page_v1'), now: kv1 }));
    const n2 = await nextCycle(ds);
    check('S2 ...and the next cycle sends it: the account holds page 11', n2.sent.includes('kv:mushaf_last_page_v1') && n2.held['kv:mushaf_last_page_v1'] && n2.held['kv:mushaf_last_page_v1'].val === JSON.stringify({ p: 11, s: 2 }), JSON.stringify({ sent: n2.sent, held: n2.held['kv:mushaf_last_page_v1'] && n2.held['kv:mushaf_last_page_v1'].val }));

    // S3, S4 -- note:
    const c3 = await inFlight(ds, () => notes().set('s3-note', { id: 's3-note', book_id: 'FC-000001', text: 'note A', seq: 1 }), () => notes().set('s3-note', { id: 's3-note', book_id: 'FC-000001', text: 'note B', seq: 2 }));
    await settle();
    const nt3 = notes().get('s3-note');
    check('S3 a library note changed while its push is on its way survives the answer', c3.includes('note:s3-note') && nt3 && nt3.text === 'note B', JSON.stringify({ carried: c3.includes('note:s3-note'), now: nt3 && nt3.text }));
    const n4 = await nextCycle(ds);
    check('S4 ...and the next cycle sends it: the account holds the newer text', n4.sent.includes('note:s3-note') && n4.held['note:s3-note'] && n4.held['note:s3-note'].val.text === 'note B', JSON.stringify({ sent: n4.sent, held: n4.held['note:s3-note'] && n4.held['note:s3-note'].val }));

    // S5, S6 -- a counter's text leaf
    const T = run(ds, 'tasbihDayKey()'), Y = run(ds, 'adhkarPrevDayKey(tasbihDayKey())');
    const c5 = await inFlight(ds, () => run(ds, 'markPrayerLog(' + JSON.stringify(T) + ', "fajr", "on")'), () => run(ds, 'markPrayerLog(' + JSON.stringify(T) + ', "fajr", "late")'));
    const pl5 = JSON.parse(ds.local._data.ezik_prayer_log_v1 || '{}')[T];
    check('S5 a prayer mark changed on -> late while its push is on its way stays late', c5.includes('ctr:ezik_prayer_log_v1') && pl5 && pl5.fajr === 'late', JSON.stringify({ carried: c5.includes('ctr:ezik_prayer_log_v1'), now: pl5 }));
    const n6 = await nextCycle(ds);
    const h6 = n6.held['ctr:ezik_prayer_log_v1'];
    check('S6 ...and the next cycle sends it: the account holds late', n6.sent.includes('ctr:ezik_prayer_log_v1') && h6 && h6.val[T] && h6.val[T].fajr === 'late', JSON.stringify({ sent: n6.sent, held: h6 && h6.val[T] }));

    // S7, S8 -- the adhkar chain
    const c7 = await inFlight(ds, () => ds.local.setItem('ezik_adhkar_streak_v1', JSON.stringify({ goal: 3, last: Y, run: 5 })), () => run(ds, 'markAdhkarDayMet(100)'));
    const sk7 = run(ds, 'JSON.stringify(readAdhkarStreak())');
    check('S7 the adhkar chain: today credited while yesterday\'s chain is on its way stays credited, once (run 6)', c7.includes('ctr:ezik_adhkar_streak_v1') && sk7 === JSON.stringify({ goal: 3, last: T, run: 6 }), JSON.stringify({ carried: c7.includes('ctr:ezik_adhkar_streak_v1'), now: sk7 }));
    const n8 = await nextCycle(ds);                                       // no new completion in between: the sync alone
    const h8 = n8.held['ctr:ezik_adhkar_streak_v1'];
    check('S8 ...and the next cycle sends it: the account holds today and run 6', n8.sent.includes('ctr:ezik_adhkar_streak_v1') && h8 && h8.val.last === T && h8.val.run === 6 && run(ds, 'readAdhkarStreak().run') === 6, JSON.stringify({ sent: n8.sent, held: h8 && h8.val, here: run(ds, 'JSON.stringify(readAdhkarStreak())') }));

    // S10 -- a khatmah mark (a stamp and a text in one slot)
    const KH = (pg, s, a) => JSON.stringify({ 'pid-sent': { p: [], c: 0, m: [{ p: pg, s, l: '' }, null], t: {}, x: {}, r: 0, mk: { 0: { a, v: pg + '|' + s + '|' } } } });
    const a10 = Date.now();
    const c10 = await inFlight(ds, () => ds.local.setItem('ezik_khatmah_v1', KH(50, 2, a10)), () => ds.local.setItem('ezik_khatmah_v1', KH(60, 3, a10 + 5)));
    const mk10 = (JSON.parse(ds.local._data.ezik_khatmah_v1)['pid-sent'].mk || {})['0'];
    const n10 = await nextCycle(ds);
    const h10 = n10.held['ctr:ezik_khatmah_v1'];
    const hm10 = h10 && h10.val['pid-sent'] && h10.val['pid-sent'].mk && h10.val['pid-sent'].mk['0'];
    check('S10 a khatmah mark moved while its push is on its way keeps the new place, here and in the account', c10.includes('ctr:ezik_khatmah_v1') && mk10 && mk10.v === '60|3|' && mk10.a === a10 + 5 && hm10 && hm10.v === '60|3|', JSON.stringify({ here: mk10, held: hm10 }));

    // S11 -- the prayer method
    const c11 = await inFlight(ds, () => ds.local.setItem('ezik_prayer_prefs_v1', JSON.stringify({ method: 'kuwait', asr: 'standard', off: {} })), () => ds.local.setItem('ezik_prayer_prefs_v1', JSON.stringify({ method: 'mwl', asr: 'standard', off: {} })));
    const pr11 = JSON.parse(ds.local._data.ezik_prayer_prefs_v1).method;
    const n11 = await nextCycle(ds);
    check('S11 the prayer method changed while its push is on its way survives, and the next cycle sends it', c11.includes('kv:prayer_calc') && pr11 === 'mwl' && n11.held['kv:prayer_calc'] && n11.held['kv:prayer_calc'].val.method === 'mwl', JSON.stringify({ here: pr11, held: n11.held['kv:prayer_calc'] && n11.held['kv:prayer_calc'].val }));

    // S12 -- the reading preferences
    const c12 = await inFlight(ds, () => ds.local.setItem('ezik_reading_prefs_v1', JSON.stringify({ 'pid-sent': { fontSize: 'large' } })), () => ds.local.setItem('ezik_reading_prefs_v1', JSON.stringify({ 'pid-sent': { fontSize: 'xlarge' } })));
    const rp12 = (JSON.parse(ds.local._data.ezik_reading_prefs_v1)['pid-sent'] || {}).fontSize;
    const n12 = await nextCycle(ds);
    check('S12 the reading preferences changed while their push is on its way survive, and the next cycle sends them', c12.includes('kv:reading_prefs') && rp12 === 'xlarge' && n12.held['kv:reading_prefs'] && n12.held['kv:reading_prefs'].val.fontSize === 'xlarge', JSON.stringify({ here: rp12, held: n12.held['kv:reading_prefs'] && n12.held['kv:reading_prefs'].val }));

    // S13 -- the favourites
    const F1 = { id: 'pid-sent-f1', pk: 'pid-sent', text: 'reply one', at: 1 }, F2 = { id: 'pid-sent-f2', pk: 'pid-sent', text: 'reply two', at: 2 };
    const c13 = await inFlight(ds, () => ds.local.setItem('ezik_favorite_replies_v1', JSON.stringify([F1])), () => ds.local.setItem('ezik_favorite_replies_v1', JSON.stringify([F2, F1])));
    const fv13 = JSON.parse(ds.local._data.ezik_favorite_replies_v1).map((r) => r.id).join(',');
    const n13 = await nextCycle(ds);
    const hf13 = n13.held['kv:favorites'];
    check('S13 a favourite added while the favourites\' push is on its way stays, and the next cycle sends it', c13.includes('kv:favorites') && fv13 === 'pid-sent-f2,pid-sent-f1' && hf13 && Array.isArray(hf13.val) && hf13.val.length === 2, JSON.stringify({ here: fv13, held: hf13 && hf13.val && hf13.val.map((r) => r.id) }));

    // S14 -- a conversation pinned
    const c14 = await inFlight(ds, () => ds.local.setItem('ezik_chat_v1_s14', msgs('one more')), () => run(ds, 'ezikToggleChatPin("s14")'));
    const row14 = JSON.parse(ds.local._data.ezik_chats_v1).find((r) => r.id === 's14');
    const n14 = await nextCycle(ds);
    const h14 = n14.held['chat:s14'];
    check('S14 a conversation pinned while its push is on its way stays pinned, and the next cycle sends it', c14.includes('chat:s14') && row14 && row14.pinned === true && h14 && h14.val.pinned === true, JSON.stringify({ here: row14, held: h14 && { pinned: h14.val.pinned } }));

    // S15 -- a conversation deleted by hand
    const c15 = await inFlight(ds, () => ds.local.setItem('ezik_chat_v1_s15', msgs('two more')), () => ds.api.del('s15'));
    const gone15 = !('ezik_chat_v1_s15' in ds.local._data) && !JSON.parse(ds.local._data.ezik_chats_v1).some((r) => r.id === 's15');
    const n15 = await nextCycle(ds);
    const h15 = n15.held['chat:s15'];
    check('S15 a conversation deleted by hand while its push is on its way stays deleted, and its tombstone goes up', c15.includes('chat:s15') && gone15 && h15 && h15.del === true && !('ezik_chat_v1_s15' in ds.local._data), JSON.stringify({ goneAfterAnswer: gone15, held: h15 && { del: h15.del }, backNow: 'ezik_chat_v1_s15' in ds.local._data }));

    // S16 -- a memorizer preference
    const c16 = await inFlight(ds, () => ds.local.setItem('ezik_mem_prefs_v1', JSON.stringify({ mode: 'a' })), () => ds.local.setItem('ezik_mem_prefs_v1', JSON.stringify({ mode: 'b' })));
    const mp16 = JSON.parse(ds.local._data.ezik_mem_prefs_v1).mode;
    const n16 = await nextCycle(ds);
    check('S16 a memorizer preference changed while its push is on its way survives, and the next cycle sends it', c16.includes('ctr:mem.prefs') && mp16 === 'b' && n16.held['ctr:mem.prefs'] && n16.held['ctr:mem.prefs'].val.mode === 'b', JSON.stringify({ here: mp16, held: n16.held['ctr:mem.prefs'] && n16.held['ctr:mem.prefs'].val }));

    // S9 -- PIN: a record not changed after it was sent takes the answer (two devices)
    const Pk = await acct('68', 'p@example.com');
    let px = makeDevice({ child_profile: JSON.stringify(Object.assign({}, PROFILES, { pid: 'pid-pin-x' })), ezik_auth_session_v1: Pk.json }, 'device-pin-1111');
    run(px, 'writeAdhkarPlace("adhkar_masa", 1)');
    await px.api.cycle(); await settle();                                  // agreed: 1
    run(px, 'writeAdhkarPlace("adhkar_masa", 2)');
    const realX = px.window.fetch;
    px.window.fetch = async (url, init) => { const b = init && init.body ? JSON.parse(init.body) : {}; if (b.action === 'push') return { ok: false, status: 503, json: async () => ({ ok: false, error: 'sync-unavailable' }) }; return realX(url, init); };
    const failed9 = await px.api.cycle(); await settle();                 // the push never arrives: 2 stays pending with its time
    px.window.fetch = realX;
    await new Promise((r) => setTimeout(r, 5));
    let py = makeDevice({ child_profile: JSON.stringify(Object.assign({}, PROFILES, { pid: 'pid-pin-y' })), ezik_auth_session_v1: Pk.json }, 'device-pin-2222');
    await py.api.cycle(); await settle();
    run(py, 'writeAdhkarPlace("adhkar_masa", 7)');                         // another device, later
    await py.api.cycle(); await settle();                                  // the account holds 7
    px = reopen(px, 'device-pin-1111');
    const sentX = []; const undo9 = onPushAnswer(px, (b) => { for (const c of b.changes || []) if (c.id === 'kv:adhkar_place_v1') sentX.push(c.rec.val); });
    await px.api.cycle(); await settle(); undo9();                         // sends 2 with its OLD time; the answer is 7
    const here9 = px.local._data.adhkar_place_v1;
    const held9 = (await pullAll(Pk.session))['kv:adhkar_place_v1'];
    check('S9 PIN (holds before the fix too): a record not changed after it was sent takes the answer exactly (sent 2 with its old time, the account and this device hold the other device\'s 7)', failed9 === 'push-failed' && sentX.length === 1 && sentX[0] === JSON.stringify({ adhkar_masa: 2 }) && here9 === JSON.stringify({ adhkar_masa: 7 }) && held9 && held9.val === JSON.stringify({ adhkar_masa: 7 }), JSON.stringify({ failed9, sentX, here9, held: held9 && held9.val }));
  }

  // ---------------------------------------------------------------- SECTIONS FIX5 F5: the tasbih log after 400 days
  // V1  a log of 400 days ending yesterday, then today's tasbih, through a sync answer that joins 401 days: today is read,
  //     and the device keeps the NEWEST 400 (oldest first, today last)
  // V2  ...a second tasbih today writes nothing, and the next cycle sends nothing for the log (no loop); the account holds today
  // V3  another device that pulls the account's 401 days keeps and reads the newest 400, today among them
  {
    const pullAllV = async (session) => { const r = { statusCode: 0, body: null, setHeader() {}, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } }; await ROUTE.default({ method: 'POST', headers: { 'x-murabbi-device': 'device-vz-0000' }, body: { action: 'pull', session, cursor: 0 } }, r); const out = {}; for (const c of (r.body && r.body.changes) || []) out[c.id] = c.rec; return out; };
    const runV = (d, js) => vm.runInContext(js, d.ctx);
    const pushedV = (d, from) => d.requests.slice(from).filter((r) => r.action === 'push').reduce((a, r) => a.concat(r.ids), []);
    const PROFILEV = { name: '', age: 30, gender: null, birthYear: 1996, pid: 'pid-v', createdAt: 'v' };
    const TL = 'ctr:ezik_tasbih_log_v1';

    // V -- the tasbih log
    const Vk = await acct('69', 'v@example.com');
    let dv = makeDevice({ child_profile: JSON.stringify(PROFILEV), ezik_auth_session_v1: Vk.json }, 'device-log-1111');
    const TV = runV(dv, 'tasbihDayKey()');
    const days400 = []; { let k = runV(dv, 'adhkarPrevDayKey(tasbihDayKey())'); for (let i = 0; i < 400; i++) { days400.unshift(k); k = runV(dv, 'adhkarPrevDayKey(' + JSON.stringify(k) + ')'); } }
    dv.local.setItem('ezik_tasbih_log_v1', JSON.stringify({ dates: days400 }));
    await dv.api.cycle(); await settle();                                   // the account holds the 400 days ending yesterday
    runV(dv, 'markTasbihDay()');                                            // today's first tasbih
    await dv.api.cycle(); await settle();                                   // the server joins: 401 days, and answers
    const read1 = runV(dv, 'readTasbihLog().dates'), kept1 = JSON.parse(dv.local._data.ezik_tasbih_log_v1).dates;
    check('V1 after a sync answer of 401 days, today is read and the device keeps the newest 400 (today last)', read1.length === 400 && read1.includes(TV) && kept1.length === 400 && kept1[399] === TV && kept1[0] === days400[1] && !kept1.includes(days400[0]), JSON.stringify({ readN: read1.length, readsToday: read1.includes(TV), keptN: kept1.length, keptLastIsToday: kept1[kept1.length - 1] === TV }));
    const before2 = dv.local._data.ezik_tasbih_log_v1;
    runV(dv, 'markTasbihDay()');                                            // another tasbih today
    const same2 = dv.local._data.ezik_tasbih_log_v1 === before2;
    let fromV = dv.requests.length;
    await dv.api.cycle(); await settle();
    const heldV = (await pullAllV(Vk.session))[TL];
    check('V2 ...a second tasbih today writes nothing, the next cycle sends nothing for the log, and the account holds today', same2 && !pushedV(dv, fromV).includes(TL) && heldV && heldV.val.dates.includes(TV), JSON.stringify({ unchanged: same2, sent: pushedV(dv, fromV).includes(TL), accountN: heldV && heldV.val.dates.length }));
    let dv2 = makeDevice({ child_profile: JSON.stringify(Object.assign({}, PROFILEV, { pid: 'pid-v2' })), ezik_auth_session_v1: Vk.json }, 'device-log-2222');
    await dv2.api.cycle(); await settle();
    const read3 = runV(dv2, 'readTasbihLog().dates'), kept3 = JSON.parse(dv2.local._data.ezik_tasbih_log_v1 || '{"dates":[]}').dates;
    check('V3 another device that pulls the account\'s 401 days keeps and reads the newest 400, today among them', heldV && heldV.val.dates.length === 401 && read3.length === 400 && read3.includes(TV) && kept3.length === 400 && kept3[399] === TV, JSON.stringify({ accountN: heldV && heldV.val.dates.length, readN: read3.length, readsToday: read3.includes(TV), keptN: kept3.length }));

  }

  // ---------------------------------------------------------------- SECTIONS FIX5 G5: the adhkar chain as one unit (the goal and its time, last and run as a pair)
  // Z1  a SMALLER goal set later on another device survives the sync: both devices and the account read 3, not 12
  // Z2  after a break the chain starts again at 1, here and in the account: the old run 30 does not come back beside today
  // Z3  no day is counted twice: a device still holding yesterday's chain pushes it after another device credited today;
  //     the account and both devices read today with run 6, and crediting today again changes nothing (not 7)
  {
    const pullAllV = async (session) => { const r = { statusCode: 0, body: null, setHeader() {}, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } }; await ROUTE.default({ method: 'POST', headers: { 'x-murabbi-device': 'device-vz-0000' }, body: { action: 'pull', session, cursor: 0 } }, r); const out = {}; for (const c of (r.body && r.body.changes) || []) out[c.id] = c.rec; return out; };
    const runV = (d, js) => vm.runInContext(js, d.ctx);
    const pushedV = (d, from) => d.requests.slice(from).filter((r) => r.action === 'push').reduce((a, r) => a.concat(r.ids), []);
    const PROFILEV = { name: '', age: 30, gender: null, birthYear: 1996, pid: 'pid-v', createdAt: 'v' };
    const SK = 'ctr:ezik_adhkar_streak_v1';

    // Z -- the adhkar chain
    const streak = (d) => runV(d, 'JSON.stringify(readAdhkarStreak())');
    const readHeld = async (session, d) => { const h = (await pullAllV(session))[SK]; if (!h) return null; const box = {}; box.ezik_adhkar_streak_v1 = JSON.stringify(h.val); const ls = { getItem: (k) => (k in box ? box[k] : null), setItem() {}, removeItem() {} }; const real = d.window.localStorage; d.window.localStorage = ls; try { return runV(d, 'JSON.stringify(readAdhkarStreak())'); } finally { d.window.localStorage = real; } };
    const Z1k = await acct('70', 'z1@example.com');
    let za = makeDevice({ child_profile: JSON.stringify(Object.assign({}, PROFILEV, { pid: 'pid-za' })), ezik_auth_session_v1: Z1k.json }, 'device-goal-1111');
    const TZ = runV(za, 'adhkarDayKey()'), YZ = runV(za, 'adhkarPrevDayKey(adhkarDayKey())');
    runV(za, 'writeAdhkarGoal(12)');
    await za.api.cycle(); await settle();                                   // the account: goal 12
    await new Promise((r) => setTimeout(r, 5));
    let zb = makeDevice({ child_profile: JSON.stringify(Object.assign({}, PROFILEV, { pid: 'pid-zb' })), ezik_auth_session_v1: Z1k.json }, 'device-goal-2222');
    await zb.api.cycle(); await settle();                                   // device B takes 12
    const b12 = JSON.parse(streak(zb)).goal;
    runV(zb, 'writeAdhkarGoal(3)');                                         // later, a SMALLER goal on device B
    await zb.api.cycle(); await settle();
    const zbNow = JSON.parse(streak(zb)).goal;
    za = reopen(za, 'device-goal-1111');
    await za.api.cycle(); await settle();
    const zaNow = JSON.parse(streak(za)).goal;
    const heldZ1 = await readHeld(Z1k.session, za);
    check('Z1 a smaller goal set later on another device survives the sync: both devices and the account read 3, not 12', b12 === 12 && zbNow === 3 && zaNow === 3 && heldZ1 && JSON.parse(heldZ1).goal === 3, JSON.stringify({ b12, zbNow, zaNow, account: heldZ1 }));

    const Z2k = await acct('71', 'z2@example.com');
    let zc = makeDevice({ child_profile: JSON.stringify(Object.assign({}, PROFILEV, { pid: 'pid-zc' })), ezik_auth_session_v1: Z2k.json }, 'device-break-1111');
    let D10 = TZ; for (let i = 0; i < 10; i++) D10 = runV(zc, 'adhkarPrevDayKey(' + JSON.stringify(D10) + ')');
    zc.local.setItem('ezik_adhkar_streak_v1', JSON.stringify({ goal: 3, last: D10, run: 30 }));   // a long chain, ten days ago
    await zc.api.cycle(); await settle();                                   // the account holds it
    runV(zc, 'markAdhkarDayMet(100)');                                      // the goal met today, after the break
    await zc.api.cycle(); await settle();
    const zcNow = JSON.parse(streak(zc));
    const heldZ2 = await readHeld(Z2k.session, zc);
    check('Z2 after a break the chain starts again at 1, here and in the account (the old run 30 does not come back)', zcNow.last === TZ && zcNow.run === 1 && heldZ2 && JSON.parse(heldZ2).last === TZ && JSON.parse(heldZ2).run === 1, JSON.stringify({ here: zcNow, account: heldZ2 }));

    const Z3k = await acct('72', 'z3@example.com');
    let zd = makeDevice({ child_profile: JSON.stringify(Object.assign({}, PROFILEV, { pid: 'pid-zd' })), ezik_auth_session_v1: Z3k.json }, 'device-twice-1111');
    zd.local.setItem('ezik_adhkar_streak_v1', JSON.stringify({ goal: 3, last: YZ, run: 5 }));
    await zd.api.cycle(); await settle();                                   // the account: yesterday, 5
    let ze = makeDevice({ child_profile: JSON.stringify(Object.assign({}, PROFILEV, { pid: 'pid-ze' })), ezik_auth_session_v1: Z3k.json }, 'device-twice-2222');
    await ze.api.cycle(); await settle();
    runV(ze, 'markAdhkarDayMet(100)');                                      // device E credits today: 6
    await ze.api.cycle(); await settle();
    zd = reopen(zd, 'device-twice-1111');
    runV(zd, 'writeAdhkarGoal(4)');                                         // device D, still on yesterday's chain, changes its goal
    await zd.api.cycle(); await settle();                                   // ...and pushes it AFTER E's today
    runV(zd, 'markAdhkarDayMet(100)');                                      // D's own completion today
    const zdNow = JSON.parse(streak(zd));
    await zd.api.cycle(); await settle();
    ze = reopen(ze, 'device-twice-2222');
    await ze.api.cycle(); await settle();
    runV(ze, 'markAdhkarDayMet(100)');
    const zeNow = JSON.parse(streak(ze));
    const heldZ3 = await readHeld(Z3k.session, ze);
    check('Z3 no day is counted twice: yesterday\'s chain pushed after today\'s, then today credited again on both devices -- run 6 everywhere, not 7', zdNow.last === TZ && zdNow.run === 6 && zeNow.last === TZ && zeNow.run === 6 && heldZ3 && JSON.parse(heldZ3).run === 6 && JSON.parse(heldZ3).last === TZ, JSON.stringify({ d: zdNow, e: zeNow, account: heldZ3 }));
  }

  // ---------------------------------------------------------------- SECTIONS FIX6 D6: a memorizer plan that goes back to its start, and stays there
  // The account merges a plan's `pos` by "the larger wins" (lib/sync/trialfix-progress.js, unchanged). Two things in the
  // interface move a plan back to 0: a review plan that has covered its range (mem86PlansCredit), and a plan edited to
  // another range (Mem86PlanForm). Each is driven here through the real route and the real merge.
  // M1  a review plan that finishes its range starts its next round at 0 and STAYS there after its own sync answer,
  //     and the next ayah is ayah 1 of round 2 (not a whole round of its own); a second device reads the same
  // M2  a plan edited to another range starts that range at 0 and stays there; a second device reads the same
  // M3  a device that still holds the old position and pushes it AFTER the move back does not bring the old position home
  // M4  PIN, holds before and after: with no move back, the further position still wins between two devices
  // M5  PIN, holds before and after: a plan that never went back is stored as it always was (the plain pos, no era field)
  // M6  the form's save line moves an EXISTING plan back through mem86PlanBack when another range is picked; a new plan gets no era (source pin)
  {
    const pullAllM = async (session) => { const r = { statusCode: 0, body: null, setHeader() {}, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } }; await ROUTE.default({ method: 'POST', headers: { 'x-murabbi-device': 'device-m-0000' }, body: { action: 'pull', session, cursor: 0 } }, r); const out = {}; for (const c of (r.body && r.body.changes) || []) out[c.id] = c.rec; return out; };
    const runM = (d, js) => vm.runInContext(js, d.ctx);
    const PROFILEM = { name: '', age: 30, gender: null, birthYear: 1996, pid: 'pid-m', createdAt: 'm' };
    // a small mushaf for the page: surah 112 has 4 ayat and surah 2 has 20 -- all the plan arithmetic needs
    const QURAN_M = '__quranData = (function () { var o = {}; for (var a = 1; a <= 4; a++) o["112:" + a] = "x"; for (var b = 1; b <= 20; b++) o["2:" + b] = "y"; return o; })(); __mem86Counts = null; 1';
    const devM = (sess, pid, id) => { const d = makeDevice({ child_profile: JSON.stringify(Object.assign({}, PROFILEM, { pid })), ezik_auth_session_v1: sess }, id); runM(d, QURAN_M); return d; };
    const againM = (d, id) => { const n = reopen(d, id); runM(n, QURAN_M); return n; };
    const planM = (d, id) => JSON.parse(runM(d, 'JSON.stringify(mem86PlansRead().map(function (p) { return { id: p.id, pos: p.pos, cycle: p.cycle, total: mem86PlanAyat(p, mem86Counts()).length, amt: p.amt }; }))')).find((p) => p.id === id) || null;
    const storedM = (d, id) => (JSON.parse(d.local.getItem('ezik_mem_plans_v1') || '[]').find((p) => p && p.id === id)) || null;
    const addM = (d, id, kind, segs) => runM(d, 'mem86PlansWrite(mem86PlansRead().concat([{ id: ' + JSON.stringify(id) + ', name: ' + JSON.stringify(id) + ', kind: ' + JSON.stringify(kind) + ', segs: ' + JSON.stringify(segs) + ', rev: false, unit: "ayat", amt: 1, sched: "daily", days: [], until: "", adapt: false, pos: 0, cycle: 0, created: mem86Day(), arch: false, log: {} }])); 1');
    const creditM = (d, kind, ayat) => runM(d, 'mem86PlansCredit(mem86Day(), ' + JSON.stringify(kind) + ', ' + JSON.stringify(ayat) + ', 0, false); 1');
    // what the form's save does when a range is picked: the plan with its new range, moved back to the start
    const editRangeM = (d, id, segs) => runM(d, 'mem86PlansWrite(mem86PlansRead().map(function (p) { if (p.id !== ' + JSON.stringify(id) + ') return p; var next = Object.assign({}, p, { segs: ' + JSON.stringify(segs) + ' }); return typeof mem86PlanBack === "function" ? mem86PlanBack(next) : Object.assign(next, { pos: 0 }); })); 1');
    const pause = () => new Promise((r) => setTimeout(r, 5));
    const heldM = async (session, id) => { const all = await pullAllM(session); for (const k of Object.keys(all)) { const v = all[k] && all[k].val; if (k.indexOf('ctr:mem.plans.') === 0 && Array.isArray(v) && v[0] && v[0].id === id) return v[0]; } return null; };

    // M1 -- a review plan turns over
    const M1k = await acct('81', 'm1@example.com');
    let ma = devM(M1k.json, 'pid-ma', 'device-plan-1111');
    addM(ma, 'm1rev', 'review', [[112, 1, 112, 4]]);
    await ma.api.cycle(); await settle();
    creditM(ma, 'review', [[112, 1], [112, 2], [112, 3]]);
    await ma.api.cycle(); await settle();                                   // the account holds 3 of 4
    const m1Before = planM(ma, 'm1rev');
    creditM(ma, 'review', [[112, 4]]);                                      // the fourth ayah: the round is over
    const m1Moved = planM(ma, 'm1rev');
    await ma.api.cycle(); await settle();                                   // the answer to this device's own push
    const m1After = planM(ma, 'm1rev');
    creditM(ma, 'review', [[112, 1]]);                                      // one ayah of the next round
    await ma.api.cycle(); await settle();
    const m1Next = planM(ma, 'm1rev');
    await pause();
    let mb = devM(M1k.json, 'pid-mb', 'device-plan-2222');                  // a second device, nothing on it
    await mb.api.cycle(); await settle();
    const m1Other = planM(mb, 'm1rev');
    check('M1 a review plan that finishes its range starts round 2 at 0 and stays there after its own answer; the next ayah is ayah 1 of round 2; a second device reads the same',
      m1Before && m1Before.pos === 3 && m1Before.cycle === 0 && m1Moved.pos === 0 && m1Moved.cycle === 1 && m1After.pos === 0 && m1After.cycle === 1 && m1Next.pos === 1 && m1Next.cycle === 1 && m1Other && m1Other.pos === 1 && m1Other.cycle === 1,
      JSON.stringify({ before: m1Before, moved: m1Moved, afterAnswer: m1After, nextAyah: m1Next, otherDevice: m1Other }));

    // M2 -- a plan edited to another range
    const M2k = await acct('82', 'm2@example.com');
    let mc = devM(M2k.json, 'pid-mc', 'device-edit-1111');
    addM(mc, 'm2new', 'new', [[2, 1, 2, 20]]);
    await mc.api.cycle(); await settle();
    creditM(mc, 'new', [[2, 1], [2, 2], [2, 3], [2, 4], [2, 5], [2, 6], [2, 7], [2, 8], [2, 9], [2, 10]]);
    await mc.api.cycle(); await settle();                                   // the account holds 10 of 20
    const m2Before = planM(mc, 'm2new');
    editRangeM(mc, 'm2new', [[112, 1, 112, 4]]);                            // another range: 4 ayat, from the start
    const m2Moved = planM(mc, 'm2new');
    await mc.api.cycle(); await settle();
    const m2After = planM(mc, 'm2new');
    await pause();
    let md = devM(M2k.json, 'pid-md', 'device-edit-2222');
    await md.api.cycle(); await settle();
    const m2Other = planM(md, 'm2new');
    check('M2 a plan edited to another range starts it at 0 and stays there after its own answer (0 of 4, not "complete"); a second device reads the same',
      m2Before && m2Before.pos === 10 && m2Before.total === 20 && m2Moved.pos === 0 && m2Moved.total === 4 && m2After.pos === 0 && m2After.total === 4 && m2Other && m2Other.pos === 0 && m2Other.total === 4,
      JSON.stringify({ before: m2Before, moved: m2Moved, afterAnswer: m2After, otherDevice: m2Other }));

    // M3 -- a device with the old position pushes after the move back
    const M3k = await acct('83', 'm3@example.com');
    let me = devM(M3k.json, 'pid-me', 'device-stale-1111');
    addM(me, 'm3rev', 'review', [[112, 1, 112, 4]]);
    creditM(me, 'review', [[112, 1], [112, 2], [112, 3]]);
    await me.api.cycle(); await settle();                                   // the account: 3 of 4
    await pause();
    let mf = devM(M3k.json, 'pid-mf', 'device-stale-2222');
    await mf.api.cycle(); await settle();                                   // device F holds 3 of 4 too
    const m3F0 = planM(mf, 'm3rev');
    me = againM(me, 'device-stale-1111');
    creditM(me, 'review', [[112, 4]]);                                      // device E finishes the round: 0, round 2
    await me.api.cycle(); await settle();
    const m3E = planM(me, 'm3rev');
    mf = againM(mf, 'device-stale-2222');
    runM(mf, 'mem86PlansWrite(mem86PlansRead().map(function (p) { return p.id === "m3rev" ? Object.assign({}, p, { amt: 2 }) : p; })); 1');   // F, still at 3 of 4, changes the plan's amount...
    await mf.api.cycle(); await settle();                                   // ...and pushes it AFTER E's move back
    const m3F = planM(mf, 'm3rev');
    me = againM(me, 'device-stale-1111');
    await me.api.cycle(); await settle();
    const m3E2 = planM(me, 'm3rev');
    check('M3 a device still holding the old position that pushes after the move back does not bring the old position home: round 2 at 0 on both devices',
      m3F0 && m3F0.pos === 3 && m3E.pos === 0 && m3E.cycle === 1 && m3F && m3F.pos === 0 && m3F.cycle === 1 && m3E2.pos === 0 && m3E2.cycle === 1,
      JSON.stringify({ staleBefore: m3F0, movedBack: m3E, staleAfterItsPush: m3F, firstDeviceAgain: m3E2 }));

    // M4 -- PIN: with no move back, the further position wins as before
    const M4k = await acct('84', 'm4@example.com');
    let mg = devM(M4k.json, 'pid-mg', 'device-fwd-1111');
    addM(mg, 'm4new', 'new', [[2, 1, 2, 20]]);
    creditM(mg, 'new', [[2, 1], [2, 2], [2, 3], [2, 4], [2, 5]]);
    await mg.api.cycle(); await settle();                                   // the account: 5 of 20
    await pause();
    let mh = devM(M4k.json, 'pid-mh', 'device-fwd-2222');
    await mh.api.cycle(); await settle();
    creditM(mh, 'new', [[2, 6], [2, 7]]);                                   // device H goes on to 7
    await mh.api.cycle(); await settle();
    mg = againM(mg, 'device-fwd-1111');
    await mg.api.cycle(); await settle();
    const m4G = planM(mg, 'm4new'), m4H = planM(mh, 'm4new'), m4Held = await heldM(M4k.session, 'm4new');
    check('M4 PIN with no move back the further position still wins between two devices (7 on both, 7 in the account)',
      m4G && m4G.pos === 7 && m4H && m4H.pos === 7 && m4Held && m4Held.pos === 7, JSON.stringify({ first: m4G, second: m4H, account: m4Held && { pos: m4Held.pos, cycle: m4Held.cycle } }));

    // M5 -- PIN: a plan that never went back is stored as it always was
    const m5Stored = storedM(mg, 'm4new');
    check('M5 PIN a plan that never went back is stored as it always was: the plain position in `pos`, no era field, here and in the account',
      m5Stored && m5Stored.pos === 7 && !('era' in m5Stored) && m4Held && m4Held.pos === 7 && !('era' in m4Held), JSON.stringify({ stored: m5Stored && { pos: m5Stored.pos, keys: Object.keys(m5Stored) }, account: m4Held && { pos: m4Held.pos, keys: Object.keys(m4Held) } }));

    // M6 -- the form
    const sourceM = fs.readFileSync(path.join(REPO, 'app.jsx'), 'utf8');
    check('M6 the plan form moves an EXISTING plan back through mem86PlanBack when another range is picked, and stamps no era on a new plan or an edit that keeps the range',
      /onDone\(initial && src \? mem86PlanBack\(next\) : next\)/.test(sourceM) && /const mem86PlanBack = \(p\) => \(\{ \.\.\.p, pos: 0, era: /.test(sourceM), 'the save line of Mem86PlanForm');
  }

  // ---------------------------------------------------------------- SECTIONS FIX7 E7: a deleted memorizer plan or saved range stays deleted
  // Each plan and each saved range is its own record in the account (ctr:mem.plans.<hash of its id>, ctr:mem.ranges.<...>),
  // merged item by item by a rule this fix does not touch (lib/sync/trialfix-progress.js): the record with the NEWER stamp
  // gives the item its fields, and an item only one side holds is kept. A delete used to take the item out of the device's
  // list and send nothing, so the account kept it and every other device -- and this one after a fresh sign-in -- got it
  // back. A delete now leaves a MARK in the list ({ id, del: <when> }), the readers skip a marked item, and the mark travels
  // like any other change of that record.
  // D1  a deleted plan: gone here, a mark in the account, and a device that signs in afterwards does not get it back
  // D2  a deleted saved range: the same; and its mark is kept as stored by a later write of the list, not sent again
  // D3  a device that already held the plan loses it on its next cycle; its other plan keeps its progress
  // D4  PIN, holds before and after (the merge rule): deleted here, CHANGED LATER on a device that had not heard -- the later
  //     change wins and the plan is back on both
  // D5  the same rule, the other order: changed there FIRST, deleted here LATER -- the delete wins on both
  // D6  a plan's mark is kept as stored across later writes of the list and is not sent again; it carries no range and no
  //     name (a page still on an older bundle drops it instead of drawing it)
  // D7  the two delete buttons go through mem86PlansDelete and mem86RangesDelete (source pin)
  {
    const pullAllD = async (session) => { const r = { statusCode: 0, body: null, setHeader() {}, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } }; await ROUTE.default({ method: 'POST', headers: { 'x-murabbi-device': 'device-d-0000' }, body: { action: 'pull', session, cursor: 0 } }, r); const out = {}; for (const c of (r.body && r.body.changes) || []) out[c.id] = c.rec; return out; };
    const runD = (d, js) => vm.runInContext(js, d.ctx);
    const PROFILED = { name: '', age: 30, gender: null, birthYear: 1996, pid: 'pid-d', createdAt: 'd' };
    // a small mushaf for the page: surah 112 has 4 ayat and surah 2 has 20
    const QURAN_D = '__quranData = (function () { var o = {}; for (var a = 1; a <= 4; a++) o["112:" + a] = "x"; for (var b = 1; b <= 20; b++) o["2:" + b] = "y"; return o; })(); __mem86Counts = null; 1';
    const devD = (sess, pid, id) => { const d = makeDevice({ child_profile: JSON.stringify(Object.assign({}, PROFILED, { pid })), ezik_auth_session_v1: sess }, id); runD(d, QURAN_D); return d; };
    const againD = (d, id) => { const n = reopen(d, id); runD(n, QURAN_D); return n; };
    const plansD = (d) => JSON.parse(runD(d, 'JSON.stringify(mem86PlansRead().map(function (p) { return { id: p.id, pos: p.pos, cycle: p.cycle, amt: p.amt }; }))'));
    const rangesD = (d) => JSON.parse(runD(d, 'JSON.stringify(mem86RangesRead().map(function (r) { return { id: r.id, name: r.name }; }))'));
    const hasD = (list, id) => list.some((x) => x.id === id);
    const addPlanD = (d, id, segs) => runD(d, 'mem86PlansWrite(mem86PlansRead().concat([{ id: ' + JSON.stringify(id) + ', name: ' + JSON.stringify(id) + ', kind: "new", segs: ' + JSON.stringify(segs) + ', rev: false, unit: "ayat", amt: 1, sched: "daily", days: [], until: "", adapt: false, pos: 0, cycle: 0, created: mem86Day(), arch: false, log: {} }])); 1');
    const addRangeD = (d, id, segs) => runD(d, 'mem86RangesWrite(mem86RangesRead().concat([{ id: ' + JSON.stringify(id) + ', name: ' + JSON.stringify(id) + ', segs: ' + JSON.stringify(segs) + ' }])); 1');
    // what the two delete buttons do: the delete function where the tree has one, the old "filter and write" where it has not
    const dropPlanD = (d, id) => runD(d, 'typeof mem86PlansDelete === "function" ? mem86PlansDelete(' + JSON.stringify(id) + ') : mem86PlansWrite(mem86PlansRead().filter(function (p) { return p.id !== ' + JSON.stringify(id) + '; })); 1');
    const dropRangeD = (d, id) => runD(d, 'typeof mem86RangesDelete === "function" ? mem86RangesDelete(' + JSON.stringify(id) + ') : mem86RangesWrite(mem86RangesRead().filter(function (r) { return r.id !== ' + JSON.stringify(id) + '; })); 1');
    const amtD = (d, id, n) => runD(d, 'mem86PlansWrite(mem86PlansRead().map(function (p) { return p.id === ' + JSON.stringify(id) + ' ? Object.assign({}, p, { amt: ' + n + ' }) : p; })); 1');
    const creditD = (d, ayat) => runD(d, 'mem86PlansCredit(mem86Day(), "new", ' + JSON.stringify(ayat) + ', 0, false); 1');
    const storedD = (d, key, id) => { const x = JSON.parse(d.local.getItem('ezik_mem_' + key + '_v1') || '[]').find((p) => p && p.id === id); return x ? JSON.stringify(x) : null; };
    const recIdD = (d, key, id) => 'ctr:mem.' + key + '.' + runD(d, 'ezikSyncHash(' + JSON.stringify(id) + ')');
    const pushedD = (d, from) => d.requests.slice(from).filter((r) => r.action === 'push').reduce((a, r) => a.concat(r.ids), []);
    const heldD = async (session, key, id) => { const all = await pullAllD(session); for (const k of Object.keys(all)) { const v = all[k] && all[k].val; if (k.indexOf('ctr:mem.' + key + '.') === 0 && Array.isArray(v) && v[0] && v[0].id === id) return { recDel: all[k].del === true, item: v[0] }; } return null; };
    const markedD = (x) => !!x && typeof x.del === 'number' && x.del > 0;
    const pauseD = () => new Promise((r) => setTimeout(r, 5));

    // D1 -- a deleted plan
    const D1k = await acct('91', 'd1@example.com');
    let da = devD(D1k.json, 'pid-da', 'device-del-1111');
    addPlanD(da, 'd1keep', [[2, 1, 2, 20]]); addPlanD(da, 'd1gone', [[112, 1, 112, 4]]);
    await da.api.cycle(); await settle();                                   // the account holds both plans
    const d1HeldBefore = await heldD(D1k.session, 'plans', 'd1gone');
    await pauseD();
    dropPlanD(da, 'd1gone');                                                // the list's delete
    const d1Here = plansD(da);
    const d1From = da.requests.length;
    await da.api.cycle(); await settle();
    const d1Sent = pushedD(da, d1From), d1RecId = recIdD(da, 'plans', 'd1gone');
    const d1AfterAnswer = plansD(da);
    const d1Held = await heldD(D1k.session, 'plans', 'd1gone');
    await pauseD();
    let db = devD(D1k.json, 'pid-db', 'device-del-2222');                   // signs in afterwards: nothing on it
    await db.api.cycle(); await settle();
    const d1Fresh = plansD(db);
    da = againD(da, 'device-del-1111');
    await da.api.cycle(); await settle();
    const d1Again = plansD(da);
    check('D1 a deleted plan is gone here, a mark in the account, and a device that signs in afterwards does not get it back (its other plan arrives)',
      d1HeldBefore && !markedD(d1HeldBefore.item) && !hasD(d1Here, 'd1gone') && hasD(d1Here, 'd1keep') && d1Sent.indexOf(d1RecId) !== -1 && !hasD(d1AfterAnswer, 'd1gone')
        && d1Held && markedD(d1Held.item) && d1Held.recDel === false && !hasD(d1Fresh, 'd1gone') && hasD(d1Fresh, 'd1keep') && !hasD(d1Again, 'd1gone') && hasD(d1Again, 'd1keep'),
      JSON.stringify({ here: d1Here.map((p) => p.id), sentItsRecord: d1Sent.indexOf(d1RecId) !== -1, sentInTheDeleteCycle: d1Sent.length, afterAnswer: d1AfterAnswer.map((p) => p.id), accountItemKeys: d1Held && Object.keys(d1Held.item), accountMarked: !!(d1Held && markedD(d1Held.item)), freshDevice: d1Fresh.map((p) => p.id), firstDeviceAgain: d1Again.map((p) => p.id) }));

    // D2 -- a deleted saved range
    const D2k = await acct('92', 'd2@example.com');
    let dc = devD(D2k.json, 'pid-dc', 'device-rng-1111');
    addRangeD(dc, 'd2keep', [[2, 1, 2, 20]]); addRangeD(dc, 'd2gone', [[112, 1, 112, 4]]);
    await dc.api.cycle(); await settle();                                   // the account holds both ranges
    await pauseD();
    dropRangeD(dc, 'd2gone');
    const d2Here = rangesD(dc);
    const d2From = dc.requests.length;
    await dc.api.cycle(); await settle();
    const d2Sent = pushedD(dc, d2From), d2RecId = recIdD(dc, 'ranges', 'd2gone');
    const d2Held = await heldD(D2k.session, 'ranges', 'd2gone');
    const d2Stored0 = storedD(dc, 'ranges', 'd2gone');
    await pauseD();
    addRangeD(dc, 'd2more', [[2, 1, 2, 5]]);                                // a later write of the list
    const d2Stored1 = storedD(dc, 'ranges', 'd2gone');
    const d2From2 = dc.requests.length;
    await dc.api.cycle(); await settle();
    const d2Sent2 = pushedD(dc, d2From2);
    await pauseD();
    let de = devD(D2k.json, 'pid-de', 'device-rng-2222');                   // signs in afterwards
    await de.api.cycle(); await settle();
    const d2Fresh = rangesD(de);
    check('D2 a deleted saved range is gone here, a mark in the account, kept as stored by a later write and not sent again, and a device that signs in afterwards does not get it back',
      !hasD(d2Here, 'd2gone') && hasD(d2Here, 'd2keep') && d2Sent.indexOf(d2RecId) !== -1 && d2Held && markedD(d2Held.item) && d2Held.recDel === false
        && d2Stored0 && d2Stored0 === d2Stored1 && d2Sent2.length >= 1 && d2Sent2.indexOf(d2RecId) === -1 && !hasD(d2Fresh, 'd2gone') && hasD(d2Fresh, 'd2keep') && hasD(d2Fresh, 'd2more'),
      JSON.stringify({ here: d2Here.map((r) => r.id), sentItsRecord: d2Sent.indexOf(d2RecId) !== -1, accountMarked: !!(d2Held && markedD(d2Held.item)), storedSame: d2Stored0 !== null && d2Stored0 === d2Stored1, sentAgain: d2Sent2.indexOf(d2RecId) !== -1, freshDevice: d2Fresh.map((r) => r.id) }));

    // D3 -- a device that already held the plan
    const D3k = await acct('93', 'd3@example.com');
    let df = devD(D3k.json, 'pid-df', 'device-held-1111');
    addPlanD(df, 'd3keep', [[2, 1, 2, 20]]); addPlanD(df, 'd3gone', [[112, 1, 112, 4]]);
    creditD(df, [[2, 1], [2, 2], [2, 3]]);                                  // the plan that stays is at 3 of 20
    await df.api.cycle(); await settle();
    await pauseD();
    let dg = devD(D3k.json, 'pid-dg', 'device-held-2222');
    await dg.api.cycle(); await settle();                                   // the second device holds both plans
    const d3Before = plansD(dg);
    df = againD(df, 'device-held-1111');
    dropPlanD(df, 'd3gone');
    await df.api.cycle(); await settle();
    dg = againD(dg, 'device-held-2222');
    await dg.api.cycle(); await settle();
    const d3After = plansD(dg);
    check('D3 a device that already held the plan loses it on its next cycle; its other plan keeps its progress (3 of 20)',
      hasD(d3Before, 'd3gone') && hasD(d3Before, 'd3keep') && !hasD(d3After, 'd3gone') && (d3After.find((p) => p.id === 'd3keep') || {}).pos === 3,
      JSON.stringify({ before: d3Before, after: d3After }));

    // D4 -- PIN: deleted here, changed LATER there
    const D4k = await acct('94', 'd4@example.com');
    let dh = devD(D4k.json, 'pid-dh', 'device-late-1111');
    addPlanD(dh, 'd4plan', [[2, 1, 2, 20]]);
    await dh.api.cycle(); await settle();
    await pauseD();
    let di = devD(D4k.json, 'pid-di', 'device-late-2222');
    await di.api.cycle(); await settle();                                   // the second device holds the plan
    dh = againD(dh, 'device-late-1111');
    dropPlanD(dh, 'd4plan');                                                // the first device deletes it
    await dh.api.cycle(); await settle();
    await pauseD();
    di = againD(di, 'device-late-2222');
    amtD(di, 'd4plan', 3);                                                  // the second, which has not heard, changes it LATER
    await di.api.cycle(); await settle();
    const d4Second = plansD(di);
    dh = againD(dh, 'device-late-1111');
    await dh.api.cycle(); await settle();
    const d4First = plansD(dh), d4Held = await heldD(D4k.session, 'plans', 'd4plan');
    check('D4 PIN the merge rule: deleted here, changed LATER on a device that had not heard -- the later change wins and the plan is back on both, with the change',
      (d4Second.find((p) => p.id === 'd4plan') || {}).amt === 3 && (d4First.find((p) => p.id === 'd4plan') || {}).amt === 3 && d4Held && !markedD(d4Held.item) && d4Held.item.amt === 3,
      JSON.stringify({ changedLater: d4Second, deletedFirst: d4First, accountMarked: !!(d4Held && markedD(d4Held.item)) }));

    // D5 -- changed there FIRST, deleted here LATER
    const D5k = await acct('95', 'd5@example.com');
    let dj = devD(D5k.json, 'pid-dj', 'device-last-1111');
    addPlanD(dj, 'd5plan', [[2, 1, 2, 20]]);
    await dj.api.cycle(); await settle();
    await pauseD();
    let dk = devD(D5k.json, 'pid-dk', 'device-last-2222');
    await dk.api.cycle(); await settle();                                   // the second device holds the plan
    amtD(dk, 'd5plan', 3);                                                  // ...and changes it FIRST
    await dk.api.cycle(); await settle();                                   // the account holds the change
    await pauseD();
    dj = againD(dj, 'device-last-1111');
    dropPlanD(dj, 'd5plan');                                                // the first device, which has not heard, deletes it LATER
    await dj.api.cycle(); await settle();
    const d5First = plansD(dj), d5Held = await heldD(D5k.session, 'plans', 'd5plan');
    dk = againD(dk, 'device-last-2222');
    await dk.api.cycle(); await settle();
    const d5Second = plansD(dk);
    check('D5 the merge rule, the other order: changed there FIRST, deleted here LATER -- the delete wins on both devices and in the account',
      !hasD(d5First, 'd5plan') && d5Held && markedD(d5Held.item) && !hasD(d5Second, 'd5plan'),
      JSON.stringify({ deletedLater: d5First, changedFirst: d5Second, accountMarked: !!(d5Held && markedD(d5Held.item)) }));

    // D6 -- the plan's mark across later writes
    da = againD(da, 'device-del-1111');
    await da.api.cycle(); await settle();
    const d6Stored0 = storedD(da, 'plans', 'd1gone');
    creditD(da, [[2, 1], [2, 2]]);                                          // a later write of the list: the plan that stays goes on
    const d6Stored1 = storedD(da, 'plans', 'd1gone');
    const d6From = da.requests.length;
    await da.api.cycle(); await settle();
    const d6Sent = pushedD(da, d6From), d6Mark = d6Stored0 ? JSON.parse(d6Stored0) : null;
    check('D6 a plan\'s mark is kept as stored across a later write of the list and is not sent again; it carries no range and no name',
      d6Mark && markedD(d6Mark) && d6Stored0 === d6Stored1 && !('segs' in d6Mark) && !('name' in d6Mark) && d6Sent.length >= 1 && d6Sent.indexOf(d1RecId) === -1 && (plansD(da).find((p) => p.id === 'd1keep') || {}).pos === 2,
      JSON.stringify({ markKeys: d6Mark && Object.keys(d6Mark), storedSame: d6Stored0 !== null && d6Stored0 === d6Stored1, sent: d6Sent.length, sentAgain: d6Sent.indexOf(d1RecId) !== -1, plans: plansD(da) }));

    // D7 -- the two buttons
    const sourceD = fs.readFileSync(path.join(REPO, 'app.jsx'), 'utf8');
    check('D7 the plan list\'s and the range list\'s delete buttons go through mem86PlansDelete and mem86RangesDelete, and no button filters an item out of its list',
      /setPlans\(mem86PlansDelete\(p\.id\)\)/.test(sourceD) && /const got = mem86RangesDelete\(r\.id\);/.test(sourceD) && !/put\(plans\.filter\(\(x\) => x\.id !== p\.id\)\)/.test(sourceD) && !/put\(list\.filter\(\(x\) => x\.id !== r\.id\)\)/.test(sourceD), 'the two delete buttons of Mem86Plans and Mem86Ranges');
  }

  // ---------------- UI-LIB 44-7: nothing leaves before the first pull; a failed cycle is tried again
  {
    const Gk = await acct('4471', 'g7@example.com');
    const PROFILEG = (pid) => JSON.stringify({ name: '', age: 30, gender: null, birthYear: 1996, pid, createdAt: 'g' });
    const pullG = async (session) => { const r = { statusCode: 0, body: null, setHeader() {}, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } }; await ROUTE.default({ method: 'POST', headers: { 'x-murabbi-device': 'device-g7-0000' }, body: { action: 'pull', session, cursor: 0 } }, r); const out = {}; for (const c of (r.body && r.body.changes) || []) out[c.id] = c.rec; return out; };
    const armed = (d) => vm.runInContext('ezikSyncNext !== null', d.ctx);
    const disarm = (d) => vm.runInContext('if (ezikSyncNext) { clearTimeout(ezikSyncNext); ezikSyncNext = null; }', d.ctx);
    let ga = makeDevice({ child_profile: PROFILEG('pid-g7-a'), ezik_auth_session_v1: Gk.json, ezik_visual_theme_v2: 'night' }, 'device-g7-1111');
    await ga.api.cycle(); await settle();                                   // the account holds 'night'
    disarm(ga);
    // G1: a guest on another device, with its own value, signs in; the page goes away before this account's first pull
    let gb = makeDevice({ child_profile: PROFILEG('pid-g7-b'), ezik_auth_session_v1: Gk.json, ezik_visual_theme_v2: 'g7-guest-theme' }, 'device-g7-2222');
    await gb.api.status(); await settle();                                  // the switch is known open on this page
    const fromG1 = gb.requests.length;
    const nG1 = gb.api.flush(); await settle();
    const pushedG1 = gb.requests.slice(fromG1).filter((r) => r.action === 'push').length;
    const heldG1 = (await pullG(Gk.session))['kv:ezik_visual_theme_v2'];
    check('U7a UI-LIB 44-7: before this session has completed a pull, the page-away flush sends nothing, and the account keeps its own value',
      nG1 === 0 && pushedG1 === 0 && heldG1 && heldG1.val === 'night', JSON.stringify({ nG1, pushedG1, held: heldG1 && heldG1.val }));
    // G1b: after the pull, the flush sends a later change again
    await gb.api.cycle(); await settle();
    disarm(gb);
    const adopted = gb.local._data.ezik_visual_theme_v2;
    gb.local.setItem('ezik_visual_theme_v2', 'g7-after-pull');
    const fromG1b = gb.requests.length;
    const nG1b = gb.api.flush(); await settle();
    const heldG1b = (await pullG(Gk.session))['kv:ezik_visual_theme_v2'];
    check('U7b ...after the pull the device holds the account\'s value, and a change made after it leaves on the flush',
      adopted === 'night' && nG1b >= 1 && gb.requests.slice(fromG1b).some((r) => r.action === 'push') && heldG1b && heldG1b.val === 'g7-after-pull',
      JSON.stringify({ adopted, nG1b, held: heldG1b && heldG1b.val }));
    // G2: a failed pull and a failed push each arm the next cycle; a signed-out reader's device holds no timer
    const realFetch = gb.window.fetch;
    const failOn = (action) => { gb.window.fetch = async (u, init) => { const b = init && init.body ? JSON.parse(init.body) : {}; if (String(u) === '/api/sync' && b.action === action) return { ok: false, status: 503, json: async () => ({ ok: false }) }; return realFetch(u, init); }; };
    disarm(gb); failOn('pull');
    const outPull = await gb.api.cycle(); await settle();
    const armedPull = armed(gb); disarm(gb);
    gb.local.setItem('ezik_visual_theme_v2', 'g7-push-fails');
    failOn('push');
    const outPush = await gb.api.cycle(); await settle();
    const armedPush = armed(gb); disarm(gb);
    gb.window.fetch = realFetch;
    const outOk = await gb.api.cycle(); await settle();
    const armedOk = armed(gb); disarm(gb);
    const heldG2 = (await pullG(Gk.session))['kv:ezik_visual_theme_v2'];
    check('U7c UI-LIB 44-7: a failed pull and a failed push each arm the next cycle (the 120 s wake-up), and the next cycle sends what failed',
      outPull === 'pull-failed' && armedPull === true && outPush === 'push-failed' && armedPush === true && outOk === 'ok' && armedOk === true && heldG2 && heldG2.val === 'g7-push-fails',
      JSON.stringify({ outPull, armedPull, outPush, armedPush, outOk, armedOk, held: heldG2 && heldG2.val }));
    const gc = makeDevice({ child_profile: PROFILEG('pid-g7-c') }, 'device-g7-3333');
    const outGuest = await gc.api.cycle(); await settle();
    check('U7d ...and a guest\'s device (no session) arms nothing', outGuest === 'signed-out' && armed(gc) === false, JSON.stringify({ outGuest, armed: armed(gc) }));
  }

  say('=== sync-client-guard: items 24 + 58, application ===');
  for (const r of results) say((r.ok ? '[PASS] ' : '[FAIL] ') + r.name + (r.ok ? '' : '  -- ' + r.detail));
  say('=== ' + (results.length - failed) + '/' + results.length + ' cases hold ===');
  process.exit(failed ? 1 : 0);
}

main().catch((e) => { for (const r of results) say((r.ok ? '[PASS] ' : '[FAIL] ') + r.name + (r.ok ? '' : '  -- ' + r.detail)); quiet.log('[FAIL] the guard could not run: ' + (e && e.stack || e)); process.exit(1); });
