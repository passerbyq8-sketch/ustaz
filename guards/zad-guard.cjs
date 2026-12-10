// ORDER ZAD: no browser, network, filesystem writes or personal data. Run with node.
// Optional first argument is the repository root when this file is kept with the session proof.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createRequire } = require('node:module');
const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const fromRoot = createRequire(path.join(root, 'package.json'));
const parser = fromRoot('@babel/parser');
const source = fs.readFileSync(path.join(root, 'app.jsx'), 'utf8');
const ast = parser.parse(source, { sourceType: 'script', plugins: ['jsx'] });
const top = new Map(), inner = new Map();
function walk(node, visit) {
  if (!node || typeof node.type !== 'string') return;
  visit(node);
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.forEach(child => walk(child, visit));
    else if (value && typeof value.type === 'string') walk(value, visit);
  }
}
function item(node) { return source.slice(node.start, node.end); }
for (const node of ast.program.body) {
  if (node.type === 'FunctionDeclaration') top.set(node.id.name, item(node));
  if (node.type === 'VariableDeclaration') {
    for (const d of node.declarations) if (d.id.name) top.set(d.id.name, node.kind + ' ' + item(d) + ';');
  }
  if (node.type === 'FunctionDeclaration' && node.id.name === 'App') {
    walk(node.body, child => {
      if (child.type === 'VariableDeclarator' && ['sendMessage', 'callAI'].includes(child.id.name)) {
        assert(!inner.has(child.id.name), 'ambiguous App function ' + child.id.name);
        inner.set(child.id.name, child.init);
      }
    });
  }
}
function lift(names) {
  return names.map(name => {
    assert(top.has(name), 'required top-level declaration missing: ' + name);
    return top.get(name);
  }).join('\n');
}
function js(value) { return JSON.parse(JSON.stringify(value)); }
const dateKey = date => date.toISOString().slice(0, 10);
const base = Date.parse('2026-12-10T00:00:00Z'); // Thursday
const dayMs = 86400000;
const minuteMs = 60000;
const zoneMin = 180;
const rowIds = {
  fajr: ['tasbih', 'morning', 'dima'],
  dhuhr: ['tasbih', 'majlis', 'sunnah'],
  asr: ['tasbih', 'evening', 'question'],
  maghrib: ['tasbih', 'name', 'ayah'],
  isha: ['tasbih', 'wird', 'sleep', 'sahifa'],
  friday: ['kahf', 'salawat', 'response']
};
const baseTimes = { fajr: 301, dhuhr: 719, asr: 921, maghrib: 1065, isha: 1187 };
const phases = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const location = { lat: 29.3, lng: 48, by: 'place' };
const preferences = { method: 'fixture-method', asr: 'fixture-school', off: { fajr: 1 } };
function minuteFor(delta, prayer) { return baseTimes[prayer] + delta * (prayer === 'fajr' ? 2 : 1); }
function instant(delta, prayer) { return base + delta * dayMs + (minuteFor(delta, prayer) - zoneMin) * minuteMs; }
function parts(date) { return { y: date.getUTCFullYear(), m: date.getUTCMonth() + 1, d: date.getUTCDate() }; }
function storage() {
  const map = new Map();
  return {
    getItem: key => map.has(key) ? map.get(key) : null,
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: key => map.delete(key), keys: () => Array.from(map.keys())
  };
}
const engineNames = ['EZW_ZAD_KEY', 'EZW_ZAD', 'ezZadWindows', 'ezZadAt', 'ezZadRead', 'ezZadOrdinal', 'ezZadUpdate', 'ezZadMark', 'ezZadStar'];
// Keep private record validators (if factored out during hardening) with the exact code under test.
function engineSource() {
  const emitted = new Set();
  function add(name) {
    if (emitted.has(name)) return '';
    emitted.add(name);
    const code = lift([name]);
    const local = [...new Set(code.match(/\bezZad[A-Za-z0-9_]+/g) || [])].filter(n => n !== name && top.has(n));
    return local.map(add).join('\n') + '\n' + code;
  }
  return engineNames.map(add).join('\n');
}
function sandbox(code = engineSource()) {
  const state = { missing: '', swap: false };
  const env = vm.createContext({
    Date, Event, localStorage: storage(), window: { dispatchEvent() {} },
    prayerZoneOf: () => ({ tz: 'fixture' }), prayerTzOn: () => zoneMin,
    prayerTodayParts: now => parts(new Date(+now + zoneMin * minuteMs)),
    prayerShiftDay: (day, n) => parts(new Date(Date.UTC(day.y, day.m - 1, day.d + n))),
    prayerDayIso: day => dateKey(new Date(Date.UTC(day.y, day.m - 1, day.d))),
    prayerInstant: (y, m, d, minutes, place, zone) => Date.UTC(y, m - 1, d) + (minutes - zone) * minuteMs,
    prayerTimesFor: (y, m, d, lat, lng, zone, method, school, offset) => {
      assert.deepEqual([lat, lng, zone, method, school, offset.fajr], [location.lat, location.lng, zoneMin, preferences.method, preferences.asr, 1]);
      const delta = (Date.UTC(y, m - 1, d) - base) / dayMs;
      const times = Object.fromEntries(phases.map(p => [p, minuteFor(delta, p)]));
      if (state.missing) times[state.missing] = NaN;
      if (state.swap) times.asr = times.dhuhr;
      return times;
    }
  });
  vm.runInContext(code, env);
  return { env, state, now: ms => env.ezZadAt(new Date(ms), location, preferences) };
}
function checkClock(box) {
  for (const delta of [0, 1, 2]) {
    const friday = delta === 1;
    const day = dateKey(new Date(base + delta * dayMs));
    for (const [index, p] of phases.entries()) {
      const id = p === 'dhuhr' && friday ? 'friday' : p;
      const start = instant(delta, p);
      const end = id === 'friday' ? instant(delta, 'maghrib') : (p === 'isha' ? instant(delta + 1, 'fajr') : instant(delta, phases[index + 1]));
      const before = box.now(start - 1), at = box.now(start);
      assert.notEqual(before.current.id, id, day + ' owns its adhan, never a millisecond before');
      assert.equal(before.day, p === 'fajr' ? dateKey(new Date(base + (delta - 1) * dayMs)) : day);
      assert.equal(at.day, day);
      assert.equal(at.current.id, id);
      assert.equal(at.current.start, start);
      assert.equal(at.current.end, end);
      assert.deepEqual(js(at.current.rows), rowIds[id]);
      assert.deepEqual(js(at.active.map(x => x.id)), friday && p === 'asr' ? ['friday', 'asr'] : [id]);
      assert(box.now(end - 1).active.some(x => x.id === id));
      assert(!box.now(end).active.some(x => x.id === id));
    }
    assert.equal(box.now(base + delta * dayMs - zoneMin * minuteMs).current.id, 'isha');
    assert.equal(box.now(base + delta * dayMs - zoneMin * minuteMs).day, dateKey(new Date(base + (delta - 1) * dayMs)));
  }
  assert.equal(box.env.ezZadAt(new Date(base), { by: 'default' }, preferences), null);
  assert.equal(box.env.ezZadAt(new Date(base), null, preferences), null);
  box.state.missing = 'maghrib';
  assert.equal(box.now(instant(0, 'dhuhr')), null);
  box.state.missing = '';
  box.state.swap = true;
  assert.equal(box.now(instant(0, 'dhuhr')), null);
  box.state.swap = false;
}
function checkStars(star) {
  for (const rows of Object.values(rowIds)) {
    for (let mask = 0; mask < (1 << rows.length); mask++) {
      const done = { unrelated: 27 };
      const marked = rows.filter((_, index) => (mask & (1 << index)) !== 0);
      marked.forEach(id => { done[id] = 42; });
      const expected = marked.length === 0 ? 'empty' : marked.length === rows.length ? 'full' : 'half';
      assert.equal(star(rows, done), expected, rows.join('/') + ', completed=' + marked.join('/'));
    }
  }
  assert.equal(star([], {}), 'empty');
}
function checkStore(env) {
  const key = 'ezik_zad_v1';
  const marker = env.ezZadMark;
  assert.deepEqual(js(env.ezZadRead().days), {});
  env.localStorage.setItem(key, 'damaged JSON');
  assert.deepEqual(js(env.ezZadRead().days), {});
  for (let d = 0; d < 37; d++) marker(dateKey(new Date(base + d * dayMs)), 'fajr', 'tasbih', 111);
  const last = dateKey(new Date(base + 36 * dayMs));
  marker(last, 'fajr', 'tasbih', 222);
  const kept = env.ezZadRead().days;
  assert.deepEqual(Object.keys(kept).sort(), Array.from({ length: 30 }, (_, i) => dateKey(new Date(base + (i + 7) * dayMs))));
  assert.equal(kept[last].done.fajr.tasbih, 111, 'preserve first completion time');
  assert.deepEqual(env.localStorage.keys(), [key], 'one local record');
  env.localStorage = { getItem() { throw Error('blocked'); }, setItem() { throw Error('blocked'); } };
  assert.deepEqual(js(env.ezZadRead().days), {});
  assert.equal(marker(last, 'fajr', 'tasbih', 3), false);
}

function checkRows(box) {
  const { env } = box;
  const progress = { done: [1] };
  const corpus = JSON.parse(fs.readFileSync(path.join(root, 'yahimmak.json'), 'utf8'));
  const sample = {
    lesson: { lessons: corpus.lessons }, names: [{ n: 1, name: 'fixture-name' }],
    dima: true, sunan: [{ id: 'practice', rows: [{ title: 'title', citation: 'source' }] }],
    adhkar: { byCat: { adhkar_sabah: [{}], adhkar_masaa: [{}], 28: [{}] } },
    layout: { p: [{ n: 293, l: [{ w: ['18:1:1'] }] }, { n: 304, l: [{ w: ['18:110:1'] }] }] }
  };
  Object.assign(env, {
    yahimmakRead: () => progress, readWirdTarget: () => 1, readDailyWird: () => ({ mushaf: {} }),
    readMushafLastPage: () => ({ p: 12 }), readWirdDay: () => ({ pages: [] }),
    dimaReadStore: () => ({}), dimaCivilDate: () => new Date(base), dimaDateKey: () => dateKey(new Date(base)),
    dimaResolveForDate: () => ({ snapshot: { lisan: { text: 'sample' } } }), dimaLogFor: () => ({ l: 0, q: 0, j: 0 }),
    ezwPrayerNow: () => ({}), ezwSunnahPhase: () => 0, EZW_SUNAN_CLOCK: [['practice']], ezwDayNumber: () => 0,
    getDailyVerse: () => ({ surah: 'sample', ayah: 1 }), ezZadClock: () => '', ezZadT: k => k,
    ezNum: String, readAdhkarProgress: () => ({}), adhkarCatDone: () => 0
  });
  vm.runInContext(lift(['ezZadClip', 'ezZadModel']), env);
  function rowsAt(delta, prayer, data = sample, record = { days: {} }) {
    const z = box.now(instant(delta, prayer));
    return js(env.ezZadModel(z, z.current, data, record).rows.map(r => r.id));
  }
  for (const p of phases) assert.deepEqual(rowsAt(0, p), rowIds[p], 'rendered row order for ' + p);
  assert.deepEqual(rowsAt(1, 'dhuhr'), rowIds.friday);
  progress.done = [];
  assert.deepEqual(rowsAt(0, 'asr'), ['tasbih', 'evening', 'majlis']);
  progress.done = corpus.lessons.map(l => l.n);
  const answers = Object.fromEntries(corpus.lessons.at(-1).quiz.map(q => [q.id, true]));
  assert.deepEqual(rowsAt(0, 'asr', sample, { days: {}, answers }), ['tasbih', 'evening']);
  assert.deepEqual(rowsAt(0, 'fajr', { ...sample, dima: null }), ['tasbih', 'morning']);
}
function deletionHarness() {
  const file = path.join(root, 'tools', 'delete-truth-measure.cjs');
  const text = fs.readFileSync(file, 'utf8');
  const needle = 'const results = [];';
  const cut = text.indexOf(needle);
  assert(cut > 0 && cut === text.lastIndexOf(needle), 'delete-truth case-list anchor');
  // Reuse the audited key classification AND its scenario, including the real resetAll
  // closure, without spawning the standalone tool or triggering its other cases.
  const fixture = new Function('require', '__dirname', text.slice(0, cut) + '\nreturn {scene, GO, STAY, ALL_KEYS};');
  return fixture(createRequire(file), path.dirname(file));
}
function checkErase(harness, key) {
  assert(harness.ALL_KEYS.has(key) && harness.GO.has(key) && !harness.STAY.has(key), 'device deletion roster for ' + key);
  for (const answer of [false, true]) {
    const s = harness.scene({ answer });
    const sample = JSON.stringify({ days: { '2026-12-10': { folded: true, done: { isha: { sleep: 1 } } } } });
    s.storage.setItem(key, sample);
    s.h.resetAll();
    assert.equal(s.storage.getItem(key), answer ? null : sample, 'actual resetAll confirmed=' + answer);
  }
}
function checkChatBoundary() {
  for (const name of ['sendMessage', 'callAI']) {
    const node = inner.get(name);
    assert(node, 'App.' + name + ' missing');
    walk(node, n => {
      if (n.type === 'Identifier' || n.type === 'StringLiteral') {
        const v = n.type === 'Identifier' ? n.name : n.value;
        assert.equal(typeof v, 'string', 'Malformed AST value in App.' + name);
        assert(!/^(?:ezw?_?zad|zad[._]|ezik_zad)/i.test(v), 'Zad dependency in App.' + name + ': ' + v);
      }
    });
  }
  const start = source.indexOf('// ===== WORLDS START ====='), end = source.indexOf('// ===== WORLDS END =====');
  assert(start >= 0 && end > start, 'worlds block boundaries');
  const forbidden = new Set(['setMessages','saveMessages','ezikSaveChat','callAI','aiFetch']);
  for (const node of ast.program.body) {
    if (node.start < start || node.end > end) continue;
    const names = node.type === 'FunctionDeclaration' ? [node.id.name] : (node.declarations || []).map(d => d.id.name);
    if (!names.some(n => /zad/i.test(n))) continue;
    walk(node, n => {
      if (n.type === 'Identifier') assert(!forbidden.has(n.name), 'Zad presentation reaches chat machinery ' + n.name);
      if (n.type === 'StringLiteral') assert(!/^\/api\/ask(?:$|\?)/.test(n.value), 'Zad presentation calls ask');
    });
  }
}
async function captureAsk(code = item(inner.get('callAI'))) {
  const requests = [];
  const env = vm.createContext({
    TextEncoder, console: { error() {} }, hasValidAIConsent: () => true, aiConsentHeaders: () => ({}),
    EZ_LANG: 'en', spendGateRef: { current: true }, deriveCaps: () => ({ band: 'adult' }),
    depthMode: 'brief', capHeaders: () => ({}), ezikStripIncomplete: value => value, getFriendlyError: () => '',
    ezZadRead: () => ({ private: 'ZAD-PRIVATE-MARKER' }),
    fetch: async (url, init) => { requests.push({ url, init }); return { ok: false, status: 503, text: async () => '' }; }
  });
  const support = ['MAX_HISTORY_PAIRS', 'sliceHistoryForAPI', 'SERVER_MAX_CHAT_BODY_BYTES', 'CLIENT_BODY_HEADROOM', 'CLIENT_BUDGET', 'bodyByteSize', 'fitMessagesToBudget', 'aiFetch'];
  vm.runInContext(lift(support) + '\nconst call = ' + code + ';', env);
  const question = { role: 'user', content: 'fixture question' };
  env.history = [question];
  env.profile = { name: 'fixture', age: 24, gender: 'm' };
  await vm.runInContext('call(sliceHistoryForAPI(history), profile)', env);
  assert.equal(requests.length, 1, 'one in-memory intercepted request');
  const { url, init } = requests[0];
  assert.equal(url, '/api/ask');
  assert.equal(init.method, 'POST');
  assert.deepEqual(JSON.parse(init.body), {
    max_tokens: 4096, stream: true, name: 'fixture', age: 24, gender: 'm',
    mode: 'chat', messages: [question], band: 'adult'
  }, 'outgoing body contains just the user question and the established request fields');
  assert(!JSON.stringify(requests).includes('ZAD-PRIVATE-MARKER'), 'private state absent throughout request');
}
function giftScene(code = lift(['ezZadLampUrl'])) {
  const url = new URL('https://fixture.test/other/path?sender=PRIVATE-SENDER&profile=PRIVATE-ID#PRIVATE-FRAGMENT');
  const env = vm.createContext({
    URL, URLSearchParams, location: url, window: { location: url },
    localStorage: { getItem() { throw Error('gift URL used personal storage'); } }
  });
  vm.runInContext(code, env);
  return n => vm.runInContext('ezZadLampUrl(' + n + ')', env);
}
function checkGift(build) {
  const lessons = JSON.parse(fs.readFileSync(path.join(root, 'yahimmak.json'), 'utf8')).lessons;
  for (const { n } of lessons) {
    const target = build(n);
    assert.equal(typeof target, 'string');
    assert.equal(target, 'https://fixture.test/?lamp=y' + n, 'gift carries only the canonical lesson number');
  }
}
function change(code, re, replacement) {
  const after = code.replace(re, replacement);
  assert.notEqual(after, code, 'mutant anchor missing: ' + re);
  return after;
}
function checkVisibleStreaks() {
  const css = fs.readFileSync(path.join(root, 'ez110/ez110.css'), 'utf8');
  assert.match(css, /html\[data-ez-worlds\]\[data-ez-zad\] :is\(\[data-ezik-log="streak"\], \[data-ezik-streak\]\)\s*\{\s*display:\s*none\s*!important;/);
  const labels = [];
  function collect(node, covered) {
    if (node.type === 'JSXElement') {
      const names = node.openingElement.attributes.filter(a => a.type === 'JSXAttribute');
      covered = covered || names.some(a => a.name.name === 'data-ezik-streak' ||
        (a.name.name === 'data-ezik-log' && a.value?.value === 'streak'));
    }
    if (node.type === 'CallExpression' && node.callee.name === 'ezT') {
      const key = node.arguments[0]?.value;
      if (['mem86.q.streak', 'mem86.streak.title', 'mem86.streak.cur', 'mem86.streak.best', 'widget.adhkar.chain', 'log.streak'].includes(key)) {
        assert(covered, 'visible counter: ' + key);
        labels.push(key);
      }
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) value.forEach(child => { if (child?.type) collect(child, covered); });
      else if (value?.type) collect(value, covered);
    }
  }
  collect(ast.program, false);
  assert.equal(labels.length, 8);
}
let passes = 0, failures = 0;
async function test(label, run) {
  try { await run(); passes++; console.log('PASS ' + label); }
  catch (error) { failures++; console.error('FAIL ' + label + ': ' + String(error.message).replace(/[^\x20-\x7e]/g, '?').slice(0, 450)); }
}
async function main() {
  await test('weekday, Friday overlap, all inclusions and exclusions at the adhan, known prayer place', () => checkClock(sandbox()));
  await test('rendered rows, exact order, missing sources, Asr question substitution', () => checkRows(sandbox()));
  await test('reviewed Zad phone controls and completed card', () => {
    const css = fs.readFileSync(path.join(root,'tools/ez110/css/71-zad.css'),'utf8');
    assert(top.get('EzZadHome').includes('(folded || !done) &&'), 'A1 completed invitation');
    assert(top.get('EzZadHeader').includes("<span>{ezZadT('dima')}</span>"), 'A2 visible Dima label');
    assert(top.get('EzZadHeader').includes('<DimaDropMark size={20}/>') &&
      css.includes('.ez-zad-dimadoor svg {fill:currentColor;stroke:none;}'), 'A2 solid Dima mark');
    assert(top.get('ezZadModel').includes("'read','headph']"), 'A3 registered headphones icon');
    assert(top.get('EzZadAudio').includes("n={playing?'pause':'play'}"), 'A4 playback icons');
    assert(/\.ez-zad-offset select \{[^}]*appearance:none/.test(css), 'A5 styled native selector');
    assert(top.get('EzZadSky').includes('<svg className="ez-zad-sky" aria-hidden="true">') &&
      top.get('EzZadSky').includes('cy="57%" r="17"'), 'A6 unscaled celestial disc');
    assert(top.get('EzZadDone').includes('ref={actionsEnd}') &&
      top.get('EzZadDone').includes('actionsEnd.current?.scrollIntoView'), 'A7 completed actions in view');
    assert(css.includes('html[data-ez-worlds][data-ez-zad] .ezwm {display:none;}'), 'A8 watermark excluded from Zad chat layout');
  });
  await test('catalogue availability and ordered study steps', () => {
    const doc = JSON.parse(fs.readFileSync(path.join(root,'path-mutun-fill-1.json'),'utf8'));
    const state = vm.runInNewContext('('+top.get('ezZadTextState')+')');
    const texts = doc.sciences.flatMap(science => science.texts);
    assert.equal(new Set(texts.map(text=>text.t)).size,28);
    fromRoot('./guards/path-local-matn-guard.cjs').verifyLocalMatn(root);
    fromRoot('./guards/path-exam-guard.cjs').verifyPathExams(root);
    assert.equal(Object.keys(doc.books).length,44);
    assert.deepEqual(texts.filter(text=>state(text,doc.books)!=='matn').map(text=>text.t).sort(),['T03','T15','T16']);
    assert.equal(texts.find(text=>text.t==='T18').matn_book_id,'FC-005394');
    for(const t of ['T09','T11','T17']){
      const book=doc.books[texts.find(text=>text.t===t).matn_book_id];
      const data=JSON.parse(fs.readFileSync(path.join(root,book.asset.slice(1)),'utf8'));
      assert.equal(data.t,t);
      assert.equal(book.author,data.source.author);
      assert.equal(book.title,data.source.title);
    }
    for (const text of texts) assert.equal(state(text,doc.books),text.state);
    const matn = texts.find(text=>text.matn_book_id && text.sharh_book_id);
    assert.equal(state(matn,{[matn.sharh_book_id]:doc.books[matn.sharh_book_id]}),'sharh_only');
    assert.equal(state(matn,{}),'later');
    const shared = texts.filter(text=>text.matn_book_id==='FC-002632');
    assert.deepEqual(shared.map(text=>[text.t,text.heading_seq]),[['T01',6],['T02',40],['T20',26]]);
    const audio=JSON.parse(fs.readFileSync(path.join(root,'path-data/recordings.json'),'utf8')).series;
    const expected=['T01','T02','T03','T11','T13','T17','T20','T21','T27'];
    assert.deepEqual(Object.keys(audio).sort(),expected);
    let files=0,bytes=0;
    for(const t of expected){
      const series=audio[t];
      assert(series.scholar && series.title && series.lessons.length);
      for(const [i,lesson] of series.lessons.entries()){
        assert.equal(lesson.n,i+1);
        assert(lesson.seconds>0 && Number.isSafeInteger(lesson.bytes) && lesson.bytes>0 && lesson.original);
        const url=new URL(lesson.url);
        assert.equal(url.origin,'https://lib.ezik.app');
        const number=String(i+1).padStart(3,'0');
        assert.equal(url.pathname,'/audio/path/'+t+'/'+number+path.extname(lesson.original).toLowerCase());
        assert(!url.search && !url.hash);
        files++;bytes+=lesson.bytes;
      }
    }
    assert.equal(files,77);assert.equal(bytes,2116252387);
    const profile={matn:{T08:{exam:true}}};
    const save=vm.runInNewContext('('+top.get('ezZadSaveRecording')+')',{ezZadWriteProfile:fn=>fn(profile)});
    save('T01',1,12,true);save('T11',2,150);save('T01',3,78);save('T11',1,NaN);
    assert.deepEqual(js(profile),{matn:{T08:{exam:true},T01:{recording:{n:3,time:78},heard:{1:true}},T11:{recording:{n:2,time:150}}}});
    const page = top.get('EzZadMatn');
    assert.deepEqual([...page.matchAll(/\{key:'(\w+)',active:/g)].map(match=>match[1]),['matn','writtenStep','audioStep','exam']);
    assert(!/ezZadMatnMark|ezZadWriteProfile|EzZadCertificate/.test(page),'opening study steps grants no progress');
  });
  await test('recorded commentary streams bypass the offline cache', () => {
    const events = {};
    const self = {location:new URL('https://preview.example/'),addEventListener:(event,handle)=>{events[event]=handle;}};
    vm.runInNewContext(fs.readFileSync(path.join(root,'sw.js'),'utf8'),{self,URL,Request,Response,Headers});
    const manifest = JSON.parse(fs.readFileSync(path.join(root,'path-data/recordings.json'),'utf8'));
    for (const series of Object.values(manifest.series)) {
      for (const headers of [{},{Range:'bytes=65536-69631'}]) {
        const request = new Request(series.lessons[0].url,{headers});
        events.fetch({request,respondWith(){assert.fail('worker handled streaming audio');},
          waitUntil(){assert.fail('worker scheduled a media cache write');}});
      }
    }
  });
  await test('native streak labels hidden together only in active Zad', checkVisibleStreaks);
  await test('star grades for every subset of the offered rows', () => checkStars(sandbox().env.ezZadStar));
  await test('one record, thirty days, first completion times and storage denial', () => checkStore(sandbox().env));
  await test('classified device key, cancel and confirm actual Delete all my data', () => checkErase(deletionHarness(), 'ezik_zad_v1'));
  await test('separation of presentation from the send path and persisted conversation', checkChatBoundary);
  await test('actual ask request through an in-memory fetch', () => captureAsk());
  await test('anonymous lamp gift for each lesson', () => {
    checkGift(giftScene());
    let calls = 0;
    walk(ast.program, n => { if (n.type === 'CallExpression' && n.callee.name === 'ezZadLampUrl') calls++; });
    assert(calls >= 1, 'the shipped gift flow must call the URL builder');
  });
  await test('mutant killed: noon on Friday closes before Maghrib', () => {
    const bad = change(engineSource(), /(\?\s*)times\.maghrib(\s*:)/, '$1times.asr$2');
    assert.throws(() => checkClock(sandbox(bad)), { name: 'AssertionError' });
  });
  await test('mutant killed: a missing required Friday row', () => {
    const bad = change(engineSource(), /(['"]kahf['"]\s*,\s*)['"]salawat['"]\s*,\s*/, '$1');
    assert.throws(() => checkClock(sandbox(bad)), { name: 'AssertionError' });
  });
  await test('mutant killed: a partial appointment awarded a full star', () => {
    const bad = change(engineSource(), /(['"])half\1/, "'full'");
    assert.throws(() => checkStars(sandbox(bad).env.ezZadStar), { name: 'AssertionError' });
  });
  await test('mutant killed: a retained reading record', () => {
    const h = deletionHarness(), realScene = h.scene;
    h.scene = opts => {
      const s = realScene(opts), remove = s.storage.removeItem;
      s.storage.removeItem = k => { if (k !== 'ezik_zad_v1') remove(k); };
      return s;
    };
    assert.throws(() => checkErase(h, 'ezik_zad_v1'), { name: 'AssertionError' });
  });
  await test('mutant killed: private field inserted in ask', async () => {
    const bad = change(item(inner.get('callAI')), /messages:\s*msgs,\s*\.\.\.__extra/, 'messages: msgs, private: ezZadRead(), ...__extra');
    await assert.rejects(() => captureAsk(bad), { name: 'AssertionError' });
  });
  await test('mutant killed: sender identity in the gift', () => {
    const real = giftScene();
    assert.throws(() => checkGift(n => real(n) + '&sender=PRIVATE-SENDER'), { name: 'AssertionError' });
  });
  console.log('Zad regression: ' + passes + ' passed, ' + failures + ' failed.');
  if (failures) process.exitCode = 1;
}
main().catch(e => { console.error(String(e.message).replace(/[^\x20-\x7e]/g, '?')); process.exitCode = 1; });

