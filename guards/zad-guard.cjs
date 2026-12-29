// ORDER ZAD: no browser, network, filesystem writes or personal data. Run with node.
// Optional first argument is the repository root when this file is kept with the session proof.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { createHash } = require('node:crypto');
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
function checkDr1() {
  const books = JSON.parse(top.get('EZ_ZAD_DOCTOR_BOOKS').replace(/^const EZ_ZAD_DOCTOR_BOOKS = /, '').replace(/;$/, ''));
  assert.equal(createHash('sha256').update(JSON.stringify(books)).digest('hex'), 'd7b44088eb1ebbea030fc09eca1f8494d44ee0af6f974b7cbe50d272198f5dfc', 'the verified deck and its resource decisions');
  assert.equal(books.filter(book=>!Object.hasOwn(book,'author')).length,8);
  const menu = top.get('EzZadDay').split('const tiles=[')[1].split('];')[0];
  const sections = Array.from(menu.matchAll(/\['([a-z-]+)','[^']+',/g), match=>match[1]);
  assert.deepEqual(sections,['adhkar','wirdi','sunan-day','ayah-tafsir','prayer','calc','tasbih','lib','memorize','compass','calendar','arbaeen','asmaa','yahimmak','fatwa','lessons','articles','women']);
  assert(top.get('EzZadDay').includes("ezwSeen(v,'dima') && <EzZadDimaLand"));
  const locales=JSON.parse(fs.readFileSync(path.join(root,'config/enabled-languages.json'),'utf8')).enabled;
  const dictionaryCode=lift(['EZ_I18N']);
  const context={};
  vm.runInNewContext(dictionaryCode+'\nthis.dict=EZ_I18N;',context);
  for(const locale of locales) {
    const dict=context.dict[locale] || JSON.parse(fs.readFileSync(path.join(root,'lang',locale+'.json'),'utf8'));
    for(const key of ['chat.standingNotice','chat.standingNoticeAdult']) assert(typeof dict[key]==='string' && dict[key].length>0, locale+' '+key);
  }
  assert(source.includes('const standingNotice = ezT(standingNoticeKey(caps.band));'));
  assert(top.get('EzZadComposerMeta').includes('<span className="ezc-note">{notice}</span>'));
  const css=fs.readFileSync(path.join(root,'tools/ez110/css/71-zad.css'),'utf8');
  assert(css.includes('.ezc-meta {position:relative;grid-column:1 / -1;display:flex;align-items:center;gap:8px 6px;min-inline-size:0;margin-inline:1px;'));
  assert(css.includes('.ezc-meta > button {height:28px !important;flex:none !important;padding-inline:10px !important;'));
  assert(css.includes('.ezc-meta:not([data-fit=single]) > .ezc-note {font-size:11px;}'));
  assert(css.includes('.ez-path-book-chips {display:flex;flex-wrap:wrap;') && css.includes('flex:none;max-inline-size:100%;white-space:nowrap;}'));
  assert(top.get('ezZadFitBookChips').includes('if (size === 11 && ezZadTextWidth('), 'only a pill that exceeds the row at 11 px may wrap inside');
  // At 353 px, the longer Arabic adult chip is Detailed (34.42 px at 13 px).
  // The adult notice is 253.47 px at 11 px in the app's loaded font.
  assert(353-2*(12+4+1)-6-2*(10+1)-34.42>=253.47, 'Arabic adult Brief and Detailed fit the 353 px row');
}
function checkDoctorCertificateMarks() {
  const code=lift(['EZ_ZAD_DOCTOR_TRACKS','ezZadDoctorExamKey','ezZadDoctorAward','EzZadDoctorCertificateMark']);
  const babel=fromRoot('@babel/core');
  const compiled=babel.transformSync(code,{
    babelrc:false,configFile:false,presets:[[fromRoot('@babel/preset-react'),{runtime:'classic'}]]
  }).code;
  const {award,mark}=vm.runInNewContext(compiled+'\n({award:ezZadDoctorAward,mark:EzZadDoctorCertificateMark});',{
    ezDr1T:key=>key,
    EzZadDoctorSeal:()=>{},
    React:{createElement:(type,props,...children)=>({type,props,children})}
  });
  const passed={passed:true,lastScore:{correct:8,total:10}};
  const none={matn:{T01:{read:true,listen:true,exam:true,lastScore:{correct:10,total:10}}}};
  const year1={doctorExams:{'1':passed}};
  for(const track of ['tafsir','hadith','fiqh','aqeedah']){
    const all={doctorExams:{'1':passed,'2':passed,['3-'+track]:passed}};
    for(const [record,expected] of [[none,[false,false,false,false]],[year1,[true,false,false,false]],[all,[true,true,true,true]]]){
      for(const [i,earned] of expected.entries()){
        const year=Math.min(i+1,3), graduation=i===3, station=award(year,track,graduation,record);
        assert.equal(station.earned,earned);
        const onOpen=()=>station.key;
        const element=mark({award:station,style:{top:50},onOpen});
        assert.equal(element.type,earned?'button':'div');
        assert.equal(element.props.onClick,earned?onOpen:undefined);
        assert.equal(element.props.tabIndex,undefined);
        assert.equal(element.props['data-lit'],earned?'1':'0');
        assert.equal(element.children[0].children[1].children[0],station.title);
        assert.equal(element.children[0].children.length,2);
      }
    }
    const awardKey='doctor-graduation-'+track;
    assert.equal(award(3,track,true,{certificates:{[awardKey]:{name:'Stored Reader'}}}).earned,true);
    assert.equal(award(3,track,true,{doctorExams:{'1':passed,'2':passed,'3-other':passed}}).earned,false);
  }
}
const SKY_CITATION_START = {
  ar: '10cd02b51f4a99d428dd41dc8dd5bfd084aff667fcf8178362540e6e709114bc',
  en: '7e9d2104798b8b05e0499cd0f27c8e5ab859356be46f66bd425c44330e91534b',
  fr: 'a476cae0fccef3be33acf5a823ab91d48a8f4a4276ce9bf19bca0d6b74e54854',
  fa: '55e0937ea126ca8889f0f0aa7bf087f9d88ff5e16717c8d618e81782ee4660df',
  ur: 'cb2959d89bc470b202b3cc0a39ad9d810c99c8a24a3b3437481b216a15def46d',
  id: '47c36fcb4a486fd07105db4a668121c8024f6e16247e46d10c0b4d792b2c0efe',
  ha: 'bd4a5a2f403fde9033a5aa427d312c4de373904ddbdd19c3218d1e8c7cdf3b6b',
  sw: '56c32a02648eed362344afbbe632acf24fa7541ecf73c9d692d57aaf52b15e36',
  zh: '268575b7dab1798a53d2cd70918d309fbf4dcd98c18ffb57c3d10cca44a46cda',
  de: '22a488c1d7adfc928197b307dac0e8b9c88d9d92e9f24279c22cf635f359bead',
  hi: '44d65a5da66945dfc954f386ba5e0a9facb750a894f549974fff5c1aa163b824',
  ps: '1637d667544896f8444720d1b3e2059aafa0715845e9bf51e9bda3483af4b532',
  uz: '4fd61ffb15ddd7ed41fe870dca224be689eaea9eac480aee6e08b0d592a5c59f',
  am: 'b2db0d8e30591fecb4c3c0b11627851d720c0290b78ec53eb35c16675296d46d',
  om: '22c29b081557ec1fc61f09a87da6549bbe77468c99cc827a6783a3ddeda3d0b9',
  tr: '8a9ab4be517bc5290b30434553ea2760df193f8c9e9ddacbf87e059f8e40dd1e',
  es: '6ab932e0179d9419b1eaddfeed748230820f071ee62354421e0b399cbbbee833'
};
function checkSkyCitation() {
  // Pin the one-line render using the current app dictionaries and digit rules.
  const start = SKY_CITATION_START;
  const code = lift(['EZ_LANGUAGE_TABLE', 'EZ_LANG_FALLBACK', 'EZ_I18N', 'EZ_DIGIT_BASE', 'ezLangEntry', 'ezNum', 'ezT', 'ezZadT',
    'ezZadJoinedLines', 'EzZadJoined', 'ezZadHadithCiteText', 'EzZadHadithCite']);
  const renderSource = fromRoot('@babel/core').transformSync(code, {
    presets: [[fromRoot('@babel/preset-react'), { runtime: 'classic' }]], configFile: false, babelrc: false
  }).code;
  const React = fromRoot('react');
  let fit;
  const env = vm.createContext({ React, useRef: () => ({}), useState: () => [fit, value => { fit = value(fit); }],
    useEzZadFit: (ref, update) => update({ clientWidth: 292 }), getComputedStyle: () => ({ fontSize: '12px' }),
    ezZadTextWidth: text => text.length * 6 });
  vm.runInContext(renderSource + `\nconst EZ_LANGUAGES = EZ_LANGUAGE_TABLE;
    const EZ_LANG_DIR = Object.fromEntries(EZ_LANGUAGES.map(row => [row.code, row.dir]));
    this.dictionaries = EZ_I18N;
    this.direction = code => EZ_LANG_DIR[code];
    this.render = () => EzZadHadithCite();`, env);
  const server = fromRoot('react-dom/server');
  for (const [locale, hash] of Object.entries(start)) {
    if (locale !== 'ar' && locale !== 'en') {
      env.dictionaries[locale] = JSON.parse(fs.readFileSync(path.join(root, 'lang', locale + '.json'), 'utf8'));
    }
    env.EZ_LANG = locale;
    fit = null;
    server.renderToStaticMarkup(env.render()); // Measure once before rendering the fitted citation.
    const markup = server.renderToStaticMarkup(env.render());
    assert(markup.startsWith(`<cite dir="${env.direction(locale)}">`), locale + ' citation direction');
    const content = markup.replace(/<[^>]+>/g, '').replace(/&#x27;/g, "'").replace(/\s*\u00b7\s*/g, '\u00b7');
    assert.equal(createHash('sha256').update(content).digest('hex'), hash, locale + ' start-head citation');
  }
  assert.equal(Object.keys(start).length, 17);
  assert(top.get('EzZadRoad').includes('<EzZadHadithCite/>'), 'the visible road uses the pinned citation');
}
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
    ezZadDailyVerse: () => ({ surah: 'sample', ayah: 1 }), ezZadClock: () => '', ezZadT: k => k,
    ezNum: String, readAdhkarProgress: () => ({}), adhkarCatDone: () => 0
  });
  vm.runInContext(lift(['ezZadClip', 'EZ_ZAD_NOT_STATEMENTS', 'ezZadModel']), env);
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

// ---- PATHFILL2-E: the extension report's fixes (items 1, 3, 4, 5, 6, 9, 11, 12, 13) ----
function extSource() { return lift(['EZ_ZAD_BACK', 'ezZadSectionTimes', 'ezZadSectionClock', 'ezZadSample', 'ezZadBackArm', 'ezZadLayerRoute', 'ezZadGo', 'EZ_ZAD_PARKED', 'ezZadParkHost', 'ezZadBackHost', 'ezZadBackAfterLayer', 'EZ_ZAD_DEEP', 'ezZadDeepArm', 'ezZadDeepBack']); }
function checkSectionTimes(code = extSource(), header = top.get('EzZadHeader'), day = top.get('EzZadDay'), done = top.get('EzZadDone')) {
  // item 4: three dates x three places; the section's own formula is the expectation
  const places = [{ lat: 29.37, lng: 47.98 }, { lat: 21.42, lng: 39.83 }, { lat: 51.51, lng: -0.13 }];
  for (const [i, loc] of places.entries()) for (const d of [0, 1, 2]) {
    const t = { fajr: 300.6 + i + d, sunrise: 390.2, dhuhr: 700.5 + d, asr: 900.4, maghrib: 1060.49, isha: 1180.51 };
    for (const nextFajr of [true, false]) {
      const env = vm.createContext({
        EZW_ZAD: { prayers: phases }, readPrayerPrefs: () => preferences,
        ezwPrayerNow: () => ({ ok: true, times: t, loc }),
        prayerStatus: (now, l) => { assert.equal(l, loc); return { next: { key: nextFajr ? 'fajr' : 'dhuhr', at: 'next-fajr-instant' } }; },
        prayerInstantMinutes: (at, l) => { assert.equal(at, 'next-fajr-instant'); assert.equal(l, loc); return 301.4 + d; },
        prayerClockUi: m => 'clock:' + m,
      });
      vm.runInContext(code, env);
      const got = env.ezZadSectionTimes(new Date(base));
      const want = { fajr: nextFajr ? 301.4 + d : t.fajr, dhuhr: t.dhuhr, asr: t.asr, maghrib: t.maghrib, isha: t.isha };
      assert.deepEqual(js(got), want, 'the five Zad times are the prayer section values');
      assert.equal(env.ezZadSectionClock(got, 'friday'), 'clock:' + want.dhuhr, 'Friday noon prints the section Dhuhr');
    }
  }
  assert(/<bdi>\{ezZadSectionClock\(T,p\.id\)\}<\/bdi>/.test(header) && /T=ezZadSectionTimes\(\)/.test(header), 'home strip reads the section times');
  assert(/<bdi>\{ezZadSectionClock\(T,p\.id\)\}<\/bdi>/.test(day) && /T=ezZadSectionTimes\(now\)/.test(day), 'daily page reads the section times');
  assert(/ezZadSectionClock\(ezZadSectionTimes\(\),nextId\)/.test(done), 'the next prayer line reads the section times');
  for (const [name, body] of [['EzZadHeader', header], ['EzZadDay', day], ['EzZadDone', done]])
    assert(!/ezZadClock\((p|next)\b/.test(body), name + ' prints a Zad-window time for a prayer');
}
function checkDayGreeting(day = top.get('EzZadDay'), worldsDay = top.get('EzwDay'), menu = top.get('ezZadDayMenu')) {
  // item 1: no second greeting (its menu button and Dima card) in the Zad daily page; Dima keeps its tile
  assert(!/EzistTopNav|className="ezw-dima"/.test(day), 'second greeting inside the Zad daily page');
  assert(day.includes("ezwSeen(v,'dima') && <EzZadDimaLand onOpen={v.onOpenDima}") && !/\['dima',/.test(day), 'Dima stays reachable from its land above the daily grid');
  assert(/EzistTopNav/.test(worldsDay), 'the switched-off daily page is unchanged');
  // a reader who declined the AI notice has no chat: the daily page's sky carries the menu for that reader alone
  assert(/\{ezZadDayMenu\(\)\?<button className="ezw-glassbtn" data-zad-daymenu="" onClick=\{v\.onOpenMenu\} aria-label=\{EZH_NAV_MENU\}>/.test(day), 'the menu control on the daily page sky');
  for (const [status, want] of [['declined', true], ['granted', false], [null, false]]) {
    const env = vm.createContext({ EZ_AI_CONSENT_DECLINED: 'declined', aiConsentStatus: () => status });
    vm.runInContext(menu + '\nthis.r = ezZadDayMenu();', env);
    assert.equal(env.r, want, 'the daily page menu for consent ' + status);
  }
}
function checkSample(code = extSource(), page = top.get('EzZadReminders')) {
  // item 3: the sample is the next prayer's own notification, in the scheduler's words
  const rows = { fajr: ['f1', 'f2'], dhuhr: ['d1'], asr: ['a1'], maghrib: ['m1', 'm2'], isha: ['i1'], friday: ['fr1'] };
  const env = vm.createContext({ EZW_ZAD: { rows }, ezZadPrayer: id => 'P:' + id, ezZadT: (k, o) => k + (o ? '(' + o.prayer + ')' : '') });
  vm.runInContext(code, env);
  const z = { periods: ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].map((id, i) => ({ id, start: 1000 * (i + 1) })) };
  for (const [now, id] of [[500, 'fajr'], [1500, 'dhuhr'], [3500, 'maghrib'], [4500, 'isha'], [9000, 'fajr']]) {
    const s = env.ezZadSample(z, now);
    assert.deepEqual(js(s), { id, title: 'title(P:' + id + ')', body: rows[id].join(' \u00b7 ') }, 'sample for ' + now);
  }
  assert.equal(env.ezZadSample(null, 0).id, 'fajr');
  const fri = { periods: [{ id: 'fajr', start: 1 }, { id: 'friday', start: 2000 }] };
  assert.equal(env.ezZadSample(fri, 1500).body, 'fr1');
  assert(/ezZadSample\(z\)/.test(page) && !/sampleTitle|'msg\.asr'/.test(page), 'the sample is fixed to one prayer');
  const sched = top.get('ezZadScheduleTiers');
  assert(sched.includes("title:ezZadT('title',{prayer:ezZadPrayer(id)}),body:rows.map(row=>ezZadT(row)).join(' \u00b7 ')"), 'the scheduler words the sample copies');
}
function backScene(code = extSource(), zad = true) {
  const calls = { notes: [], hist: 0, timers: [] };
  const sandbox = {
    EZ_WORLDS: true, EZ_ZAD: zad, EZIK_RESUME_APP_LAYERS: { dima: 1, asmaa: 1, 'sunan-day': 1, yahimmak: 1 },
    EZIK_RESUME_HOME_LAYERS: { prayer: 1, wirdi: 1, tasbih: 1, calc: 1, compass: 1, articles: 1, women: 1 },
    ezikBackLayers: [], ezikHistBack: () => { calls.hist++; return true; },
    ez110Go: r => calls.notes.push('go:' + r), setTimeout: (f) => calls.timers.push(f),
  };
  // the opener record (EZW_OPENER, the one the mushaf's rule keeps) is written directly; every write is noted
  let opener = null;
  Object.defineProperty(sandbox, 'EZW_OPENER', { get: () => opener, set: (v) => { opener = v; if (v) calls.notes.push(v.screen + '<' + v.from); } });
  const env = vm.createContext(sandbox);
  vm.runInContext(code + '\nthis.read = () => EZ_ZAD_BACK;', env);
  const flush = (k = 5) => { let n = 0; while (calls.timers.length && n++ < k) calls.timers.shift()(); };
  return { env, calls, flush };
}
function checkBackHome(code = extSource(), header = top.get('EzZadHeader'), home = top.get('EzZadHome'), host = top.get('ezwHostScreen'), native = top.get('ezZadNative')) {
  // item 5: a layer door (prayer): the layer's back also spends the screen's entry, once, after the layer is gone
  let { env, calls, flush } = backScene(code);
  env.ezZadGo('prayer'); env.ezZadBackHost('home');
  assert.deepEqual(calls.notes, ['go:prayer', 'home<chat'], 'the screen a home door opens names the chat as its opener');
  env.ezikBackLayers.push('prayer');
  assert.equal(env.ezZadBackAfterLayer('home'), true); flush();
  assert.equal(calls.hist, 0, 'no second back while the closing layer is still registered');
  env.ezikBackLayers.length = 0; flush();
  assert.equal(calls.hist, 1, 'one back from the door layer reaches the Zad home');
  // a deeper layer the reader opened inside closes alone
  ({ env, calls, flush } = backScene(code));
  env.ezZadGo('dima'); env.ezZadBackHost('home'); env.ezikBackLayers.push('dima', 'inner');
  assert.equal(env.ezZadBackAfterLayer('home'), false); flush(); assert.equal(calls.hist, 0, 'a deeper layer closes alone');
  // a screen door (fatwa, lessons): only the opener, never an extra back
  ({ env, calls, flush } = backScene(code));
  env.ezZadBackArm(false); env.ezZadBackHost('fatwa'); env.ezikBackLayers.push('detail');
  assert.deepEqual(calls.notes, ['fatwa<chat']); assert.equal(env.ezZadBackAfterLayer('fatwa'), false);
  // the record is spent by any other screen, and never armed with the switch off
  env.ezZadBackHost('lessons'); assert.equal(env.read(), null, 'another screen spends the record');
  ({ env, calls, flush } = backScene(code, false));
  env.ezZadGo('prayer'); assert.equal(env.read(), null, 'switch off arms nothing'); assert.deepEqual(calls.notes, ['go:prayer']);
  // the doors of the Zad home are the ones that arm it
  assert(!/ez110Go\('(prayer|dima|home)'\)/.test(header), 'a Zad home door opens without naming the home as its return');
  assert.equal((header.match(/ezZadGo\('(prayer|dima|home)'\)/g) || []).length, 4, 'countdown, strip, compact strip and Dima door');
  assert(/ezZadBackArm\(false\);if\(sg\.id==='mushaf'\)ezwNoteOpener\('mushaf','chat'\);sg\.go\(\)/.test(home), 'suggestions on the Zad home');
  assert(/ezZadBackHost\(s\)/.test(host), 'the host spends and notes the record');
  assert(/origin === 'chat'\) ezZadBackArm\(!!detail\.group \|\| ezZadLayerRoute\(route\)\)/.test(native), 'rows on the Zad home');
  assert(/if \(EZ_ZAD\) ezZadBackAfterLayer\(cur\);\s*return true;/.test(source), 'the resolver spends the door screen after its layer');
}
function deepScene(code = extSource(), zad = true) {
  const calls = { hist: 0, timers: [] };
  const env = vm.createContext({
    EZ_WORLDS: true, EZ_ZAD: zad, EZIK_RESUME_APP_LAYERS: {}, EZIK_RESUME_HOME_LAYERS: { prayer: 1 }, ezikBackLayers: [], EZW_OPENER: null,
    ezikHistBack: () => { calls.hist++; return true; }, ez110Go: () => {}, setTimeout: (f) => calls.timers.push(f),
  });
  vm.runInContext(code + '\nthis.deep = () => EZ_ZAD_DEEP;', env);
  const flush = (k = 5) => { let n = 0; while (calls.timers.length && n++ < k) calls.timers.shift()(); };
  return { env, calls, flush };
}
function checkDeepDoors(code = extSource(), day = top.get('EzZadDay'), native = top.get('ezZadNative')) {
  // item 5, the daily page: the prayer section opened AT its settings sheet; one back closes the sheet and the section
  let { env, calls, flush } = deepScene(code);
  env.ezZadDeepArm(); env.ezikBackLayers.push('prayer', 'settings'); flush();
  assert.equal(env.deep() && env.deep().inner, 'settings', 'the inner sheet is noted once it registers');
  assert.equal(env.ezZadBackAfterLayer('home'), true, 'the back that closes the inner sheet is taken');
  flush(); assert.equal(calls.hist, 0, 'no second back while the sheet is still registered');
  env.ezikBackLayers.pop(); flush();
  assert.equal(calls.hist, 1, 'one back from the inner sheet leaves the section too');
  assert.equal(env.deep(), null, 'the record is spent');
  // the sheet gone by another way: the section's own back is plain, and the record is dropped
  ({ env, calls, flush } = deepScene(code));
  env.ezZadDeepArm(); env.ezikBackLayers.push('prayer', 'settings'); flush(); env.ezikBackLayers.pop();
  assert.equal(env.ezZadBackAfterLayer('home'), false); flush();
  assert.equal(calls.hist, 0, 'the section alone closes alone'); assert.equal(env.deep(), null, 'a sheet gone by another way drops the record');
  // a deeper sheet opened inside the inner one closes alone
  ({ env, calls, flush } = deepScene(code));
  env.ezZadDeepArm(); env.ezikBackLayers.push('prayer', 'settings'); flush(); env.ezikBackLayers.push('picker');
  assert.equal(env.ezZadBackAfterLayer('home'), false); flush(); assert.equal(calls.hist, 0, 'a deeper sheet closes alone');
  // no inner sheet ever registers: no record; and nothing is armed with the switch off
  ({ env, calls, flush } = deepScene(code));
  env.ezZadDeepArm(); env.ezikBackLayers.push('prayer'); flush(50); assert.equal(env.deep(), null, 'no inner sheet, no record');
  ({ env, calls, flush } = deepScene(code, false));
  env.ezZadDeepArm(); env.ezikBackLayers.push('prayer', 'settings'); flush(); assert.equal(env.deep(), null, 'switch off arms nothing');
  // the doors that arm it
  assert.equal((day.match(/ezZadDeepArm\(\);ezwPrayerStartSet\('(settings|calendar)'\)/g) || []).length, 2, 'the place, settings and calendar doors of the daily page');
  // an adhkar group opened from the daily page: its back also leaves adhkar, to the daily page
  assert(/else if \(detail\.group\) ezZadBackArm\(true, 'home'\)/.test(native), 'an adhkar group from the daily page arms the record');
  ({ env, calls, flush } = backScene(code));
  env.ezZadBackArm(true, 'home'); env.ezZadBackHost('home'); env.ezZadBackHost('adhkar');
  assert.deepEqual(calls.notes, ['adhkar<home'], 'adhkar opened from the daily page names it as its opener');
  env.ezikBackLayers.push('group'); assert.equal(env.ezZadBackAfterLayer('adhkar'), true); env.ezikBackLayers.length = 0; flush();
  assert.equal(calls.hist, 1, 'the group\'s back also leaves adhkar');
}
function checkRailMark(sky = top.get('EzZadSky'), chat = top.get('EzwChatHead') || source, css = fs.readFileSync(path.join(root, 'tools/ez110/css/71-zad.css'), 'utf8')) {
  // PATHFILL4 F (was PATHFILL2-E item 6): in the chat header the sun and the moon stand in their own mark beside the info
  // button (44px at 14px from the edge, 10px from the top), never under it nor beside the Dima door (from 60px down),
  // and the greeting keeps clear of the band they stand in, so no greeting in any language reaches them
  assert(/<svg className="ez-zad-sky" aria-hidden="true">\{rail\?null:night\?<svg x="9%" y="22%" width="39" height="39" viewBox="32 37 39 39">\{EZ_ZAD_MOON\}<\/svg>:<circle cx="17%" cy="57%" r="17" fill="#ffdf8c"\/>\}/.test(sky), 'the day page keeps its own sun and moon; the header draws none in the scene');
  assert(/return rail\?<><svg className="ez-zad-railmark" aria-hidden="true"/.test(sky), 'the header draws its mark on its own');
  assert(/<EzZadSky period=\{P\.period\} rail\/>/.test(chat), 'the chat header draws the rail mark');
  const rule = /html\[data-ez-zad\] \.ezw-chatsky \.ez-zad-railmark \{position:absolute;top:(\d+)px;inset-inline-end:(\d+)px;width:(\d+)px;height:(\d+)px;\}/.exec(css);
  const greet = /html\[data-ez-zad\] \.ezc-rail:has\(\.ez-zad-head\) \.ezw-greet \{box-sizing:border-box;padding-inline-end:(\d+)px;\}/.exec(css);
  assert(rule && greet, 'the mark and the greeting\'s clear band are placed by the stylesheet');
  const [top_, end, w_, h_] = rule.slice(1).map(Number), pad = Number(greet[1]);
  const info = { end: 14, w: 44, top: 10, h: 44 }, door = { top: 60 };
  assert(end >= info.end + info.w + 4, 'the mark under the info button');
  assert(top_ + h_ <= door.top - 4, 'the mark beside the Dima door');
  assert(pad >= end + w_ - (info.end + info.w), 'a long greeting reaches the mark');
  assert(css.includes('html[data-ez-zad] .ezc-rail .ez-zad-head {margin-block-start:10px;}'), 'the info button crowds the Dima door');
}
function checkStationNames(code = source, station = top.get('ezZadStation'), title = top.get('useEzZadLessonTitle'), home = top.get('EzZadHome')) {
  // PATHFILL4 F: the station names are labels (a key per station, in every language); a lesson's title is content and
  // takes the app's own TRANSLATE4 form where one exists, Arabic where none does
  const y = JSON.parse(fs.readFileSync(path.join(root, 'yahimmak.json'), 'utf8'));
  assert.equal(station, "const ezZadStation = st => ezZadT('station.' + st.id) || st.title;");
  assert(code.includes('{ezZadStation(item.station)}</span>') && code.includes('<b>{station && ezZadStation(station)}</b>') && !/\{(item\.)?station\??\.title\}/.test(code), 'a station by its Arabic title');
  for (const st of y.stations) {
    assert(code.includes("'zad.station." + st.id + "': " + JSON.stringify(st.title) + ','), 'ar zad.station.' + st.id + ' is the lead\'s title');
    assert(/'zad\.station\.[a-z]+': "[^"\u0600-\u06ff]+",/.test(code.slice(code.indexOf("'zad.station." + st.id + "': ", code.indexOf("'zad.station." + st.id + "': ") + 5))), 'en zad.station.' + st.id);
    for (const f of fs.readdirSync(path.join(root, 'lang')).filter(f => /^[a-z]{2}\.json$/.test(f))) {
      const v = JSON.parse(fs.readFileSync(path.join(root, 'lang', f), 'utf8'))['zad.station.' + st.id];
      assert(typeof v === 'string' && v.trim() && v !== st.title, f + ' zad.station.' + st.id);
      if (!['fa.json', 'ur.json', 'ps.json', 'ku.json'].includes(f)) assert(!/\p{Script=Arabic}/u.test(v), f + ' zad.station.' + st.id + ' in Arabic');
    }
  }
  assert(/if \(!ar \|\| !\(TR4_SECTION_FILES\[lang\] \|\| \[\]\)\.includes\('yahimmak'\)\) return undefined;/.test(title) &&
    /x\.kind === 'title' && x\.ar === ar/.test(title) && /return form && form\.ar === ar && form\.lang === lang \? form\.tr : ar;/.test(title), 'the lesson title\'s form');
  assert(home.includes('lessonTitle=useEzZadLessonTitle(m?.lesson?.title)') && home.includes("{ezZadT('chipLesson',{title:lessonTitle})}"), 'the chip\'s lesson title');
}
function checkTourCounter(code = source) {
  // item 9: the tour counts as the Zad strip counts (step, the word for "of", total) in every locale
  assert(code.includes("ezT(EZ_WORLDS ? (EZ_ZAD ? 'zad.ratio' : 'ezw.tour.counter') : 'tour.counter', {"), 'tour counter reads backwards');
  const files = fs.readdirSync(path.join(root, 'lang')).filter(f => f.endsWith('.json'));
  assert(/'zad\.ratio': "\{n\} \u0645\u0646 \{total\}"/.test(source), 'ar zad.ratio');
  for (const f of files) {
    const v = JSON.parse(fs.readFileSync(path.join(root, 'lang', f), 'utf8'))['zad.ratio'];
    assert(typeof v === 'string' && v.split('{n}').length === 2 && v.split('{total}').length === 2, f + ' zad.ratio');
    // a bare slash between the two numbers reads backwards in a right-to-left line (the report's 7/1): a word stands there
    if (['fa.json', 'ur.json', 'ps.json', 'ku.json'].includes(f)) assert(!/^\{(n|total)\}\s*\/\s*\{(n|total)\}$/.test(v) && /\p{L}/u.test(v), f + ' zad.ratio in a right-to-left line');
  }
}
function checkBackShape(page = top.get('EzZadPage')) {
  // item 11: the Zad pages draw the older pages' chevron, turned the same way in each direction
  assert(page.includes("aria-label={ezT('common.back')}>{A2_ICON_BACK}</button>") && !/EzwIcon n="back"/.test(page), 'Zad back control has its own shape');
  const css = fs.readFileSync(path.join(root, 'tools/ez110/css/71-zad.css'), 'utf8');
  assert(css.includes('html[dir="ltr"][data-ez-zad] .ez-zad-pagehead > button svg {transform:scaleX(-1);}'), 'Zad back chevron does not turn in LTR');
  assert(fs.readFileSync(path.join(root, 'index.html'), 'utf8').includes('[dir="ltr"] .ezsh-nav-side:not(.is-end) > button:first-child svg'), 'the older rule it follows');
}
function checkRemaining(sheet = top.get('EzikFeedbackSheet')) {
  // item 12: the remaining-characters count in the page's digits (Zad on; the switch-off build is left as it was)
  assert(sheet.includes("ezT('feedback.remaining', { n: EZ_ZAD ? ezNum(remaining) : remaining })"), 'Latin digits in the counter');
}
function checkSheetClose(sheet = top.get('EzwSheet'), menu = top.get('EzwDrawerMenu')) {
  // item 13: a visible close control, the dimming layer and Escape all reach a close that works on the root chat
  assert(/EZ_ZAD \? <button type="button" className="ezw-sheet-x" data-ezw-sheet-close="" onClick=\{onClose\}/.test(sheet), 'no visible close control');
  assert(/<div className="ezw-dim" onClick=\{onClose\} \/>/.test(sheet) && /e\.key === 'Escape'\) onClose\(\)/.test(sheet), 'dim and Escape');
  assert(menu.includes("const closeSheet = EZ_ZAD ? () => { if (!ezikGoBack() && !ezikHistBack()) setSheet(''); } : ezikGoBack;"), 'the root-screen close');
  for (const k of ['EzwLangSheet', 'EzwFontSheet', 'EzwNotifSheet']) assert(new RegExp('<' + k + ' onClose=\\{closeSheet\\}').test(menu), k + ' closes through the root-screen close');
  // the close itself, driven: ezikGoBack resolves nothing on the chat; the sheet's own entry is spent instead
  const fn = menu.match(/const closeSheet = (EZ_ZAD \? [^\n]*?: ezikGoBack);/)[1];
  for (const [goBack, histBack, want] of [[false, true, 'hist'], [false, false, 'direct'], [true, true, 'back']]) {
    const seen = [];
    const close = vm.runInNewContext('(' + fn + ')', { EZ_ZAD: true, ezikGoBack: () => { seen.push('back'); return goBack; }, ezikHistBack: () => { if (histBack) seen.push('hist'); return histBack; }, setSheet: () => seen.push('direct') });
    close();
    assert.equal(seen[seen.length - 1], want, 'close path ' + want);
  }
}
function loaderScene(code = lift(['EZ_ZAD_CONTENT', 'EZ_ZAD_INFLIGHT', 'EZ_ZAD_FAILED', 'ezZadLoad'])) {
  // the real loader, with fetch answering from a script: the first exams request fails, the second succeeds
  const plan = { exams: [false, true] }, seen = { notify: 0, fetch: [] };
  const box = { Promise, Error, ezZadNotify: () => { seen.notify++; },
    fetch: async url => { seen.fetch.push(url); const ok = (plan.exams || []).shift(); return { ok, json: async () => ({ sets: {} }) }; } };
  vm.runInNewContext(code + '\nthis.api={EZ_ZAD_CONTENT,EZ_ZAD_FAILED,ezZadLoad};', box);
  return { api: box.api, seen };
}
async function checkStepStates(state = top.get('ezZadStepState'), page = top.get('EzZadMatn'), tracks = { structured: top.get('EzPathStructured'), selective: top.get('EzPathSelective') }, loader = loaderScene()) {
  // PATHFILL3 A, on SIMPLE1 G's text page: a step that will be lit never says "added later" while its data is on its way
  const f = vm.runInNewContext('(' + state + ')');
  const exam = { key: 'exam', active: false, wait: ['exams'] }, audio = { key: 'audioStep', active: false, wait: ['recordings'] };
  assert.equal(f({ ...exam, active: true }, {}, {}), 'lit', 'an active step is lit');
  assert.equal(f(exam, {}, {}), 'loading', 'a step whose data has not arrived is loading, not later');
  assert.equal(f(audio, { exams: {} }, {}), 'loading', 'each step waits for its own data');
  assert.equal(f(exam, {}, { exams: true }), 'retry', 'a failed load offers a retry');
  assert.equal(f(exam, { exams: { sets: {} } }, {}), 'later', 'later only once the data has arrived without this text');
  assert.equal(f({ key: 'matn', active: false }, {}, {}), 'later', 'a step with no data to wait for is final');
  // the page: both data-decided steps name what they wait for, every card carries its state, later only in its own state
  assert(/\{key:'audioStep',active:!!recording,wait:\[forty\?'sharh':'recordings'\],/.test(page), 'recording step waits for its data');
  assert(/\{key:'exam',active:!!exam,wait:\['exams'\],/.test(page), 'test step waits for its data');
  assert(page.includes('const stepState=step=>ezZadStepState(step,source,EZ_ZAD_FAILED);') && page.includes('{steps.map(step=>{const st=stepState(step);') && page.includes('data-zad-step-state={st}'), 'card state from the shared rule');
  assert(page.includes(`<small dir="auto" role={st==='loading'?'status':undefined}>{step.active?step.sub:st==='loading'?ezT('common.loading'):st==='later'?ezZadT('later'):''}</small>`), 'loading as a status, later only when final, nothing written beside a retry');
  assert(page.includes(`:st==='retry'?<button type="button" data-zad-step-retry={step.key} onClick={retry}>{ezT('common.retry')}</button>:null}`), 'retry branch');
  assert.equal(page.split("ezZadT('later')").length, 3, 'later is used by the core steps and the separate written commentary row');
  assert(/\{!written && item\.doctorBook && <div[^>]+data-zad-written-later="">\s*<div[^>]+><h2>\{ezZadT\('writtenStep'\)\}<\/h2><small>\{ezZadT\('later'\)\}<\/small>/.test(page), 'the doctor’s written commentary shows later when unavailable');
  assert(page.includes('const retry=()=>{steps.forEach(s=>(s.wait||[]).forEach(k=>ezZadLoad(k).catch(()=>{})));ezZadNotify();};'), 'one retry asks again for every file the page waits for');
  // the two tracks load the path data before a text page is opened from them
  assert(source.includes("const EZ_PATH_SRC = ['recordings', 'exams', 'sharh'];") && tracks.structured.includes('const src = useZadSources(EZ_PATH_SRC);') && tracks.selective.includes('const src = useZadSources(EZ_PATH_SRC);'), 'both tracks preload the path data');
  // the loader records a failure, tells the page, and clears it when asked again
  const { api, seen } = loader;
  await api.ezZadLoad('exams').then(() => assert.fail('first load should fail'), () => {});
  assert.equal(api.EZ_ZAD_FAILED.exams, true, 'failure recorded');
  assert.equal(seen.notify, 1, 'page told of the failure');
  const again = api.ezZadLoad('exams');
  assert(!api.EZ_ZAD_FAILED.exams, 'a new request clears the failure at once');
  await again;
  assert(api.EZ_ZAD_CONTENT.exams && !api.EZ_ZAD_FAILED.exams && seen.notify === 2, 'second load arrives');
}
function checkLocalShown(shown = top.get('ezZadMatnShown'), reader = top.get('EzZadLocalMatn')) {
  // PATHFILL3 B: the local reader drops the page's leading blank lines in display only; the shipped text is unchanged
  const f = vm.runInNewContext('(' + shown + ')');
  let pages = 0;
  for (const t of ['T09', 'T11', 'T17']) {
    const doc = JSON.parse(fs.readFileSync(path.join(root, 'path-data/matn/' + t + '.json'), 'utf8'));
    for (const page of doc.pages) {
      const out = f(page.text), cut = page.text.slice(0, page.text.length - out.length);
      assert(page.text.endsWith(out) && /^\s*$/.test(cut), t + ' shown text is the source text less leading space');
      assert(!/^\s*\n/.test(out) && out.trim() === page.text.trim(), t + ' no blank line before the first line');
      pages++;
    }
  }
  assert.equal(pages, 192 + 6 + 31, 'every local page checked');
  assert.equal(f('  first line\n'), '  first line\n', 'the first line keeps its own indent');
  assert(reader.includes('<small>{page.printed_label}</small><p>{ezZadMatnShown(page.text)}</p>'), 'the reader draws the shown text');
}
function checkCounts(sheet = top.get('EzZadRecordings'), plural = top.get('ez110PluralCount'), hours = top.get('EZ_ZAD_SCRIPT') + '\n' + top.get('ezZadHours')) {
  // PATHFILL3 C: the recorded sheet counts its lessons with the language's number forms and gives its hours in the
  // locale's own unit forms, or the app's own duration words where the platform does not hold the language
  assert(sheet.includes("{ez110PluralCount('lesson',series.lessons.length)} \u00b7 {hours}") && sheet.includes('const hours=ezZadHours(totalSeconds);'), 'the sheet counts through the plural forms');
  assert(!sheet.includes("lessons.countLessons"), 'one form for every number');
  const ar = {};
  for (const m of source.matchAll(/'(fix\.count\.lesson\.\w+)': '([^']*)'/g)) if (!(m[1] in ar)) ar[m[1]] = JSON.parse('"' + m[2] + '"');
  const scene = (lang, held = true) => {
    const table = { ar: { locale: 'ar', digits: 'arab-indic', script: 'arab' }, en: { locale: 'en', digits: 'latn', script: 'latn' },
      ps: { locale: 'ps', digits: 'arab-ext', script: 'arab' }, uz: { locale: 'uz-Cyrl', digits: 'latn', script: 'cyrl' } };
    const NumberFormat = function (l, o) { return new Intl.NumberFormat(held ? l : 'ar', o); };
    NumberFormat.supportedLocalesOf = l => (held ? l : []);
    const env = { Intl: { PluralRules: Intl.PluralRules, NumberFormat }, Number, Math, EZ_LANG: lang, ezLangEntry: () => table[lang],
      ezikBrowseNum: v => String(v), ezNum: v => String(v), ezwLeft: ms => 'dictionary ' + ms, ezT: (k, vars) => (ar[k] || k).replace('{n}', vars && vars.n) };
    vm.runInNewContext(plural + '\n' + hours + '\nthis.count = ez110PluralCount; this.hour = ezZadHours;', env);
    return env;
  };
  const { count, hour } = scene('ar');
  const form = k => ar['fix.count.lesson.' + k];
  const want = { 1: form('1'), 2: form('2'), 3: form('few').replace('{n}', '3'), 8: form('few').replace('{n}', '8'), 11: form('many').replace('{n}', '11'),
    14: form('many').replace('{n}', '14'), 25: form('many').replace('{n}', '25'), 100: form('other').replace('{n}', '100') };
  for (const [n, text] of Object.entries(want)) assert.equal(count('lesson', Number(n)), text, 'lesson count ' + n);
  assert.notEqual(want[3], want[11], 'three to ten and eleven and above differ');
  // hours in Arabic: the unit's own forms (\u0633\u0627\u0639\u0627\u062a for three to ten, \u0633\u0627\u0639\u062a\u0627\u0646 for two, \u0633\u0627\u0639\u0629 for eleven and above and for fractions)
  assert(hour(3 * 3600).endsWith('\u0633\u0627\u0639\u0627\u062a') && hour(8 * 3600).endsWith('\u0633\u0627\u0639\u0627\u062a'), 'three and eight hours');
  assert.equal(hour(2 * 3600), '\u0633\u0627\u0639\u062a\u0627\u0646', 'two hours');
  assert(hour(11 * 3600).endsWith('\u0633\u0627\u0639\u0629') && hour(3.7 * 3600).endsWith('\u0633\u0627\u0639\u0629'), 'eleven and a fraction');
  assert(/[\u0660-\u0669]/.test(hour(3.7 * 3600)), 'the page digits');
  assert.equal(scene('en').hour(3.7 * 3600), '3.7 hours', 'English');
  // a language the platform does not hold, and one whose unit comes out in another script, read the app's own words
  assert.equal(scene('ps', false).hour(13320), 'dictionary 13320000', 'Pashto not held');
  const uz = scene('uz').hour(13320);
  assert(uz === 'dictionary 13320000' || /\p{Script=Cyrillic}/u.test(uz), 'Uzbek in its own script');
}
function checkRecordedCredit(sheet = top.get('EzZadRecordings'), title = top.get('ezZadLessonTitle'), written = top.get('ezZadHijriWritten')) {
  // PATHFILL3 D: the lead's credit and series title (S\path-audio-credits.json, sha256 26620d24...) and T02's dated sittings
  const doc = JSON.parse(fs.readFileSync(path.join(root, 'path-data/recordings.json'), 'utf8')).series;
  const daily = JSON.parse(fs.readFileSync(path.join(root, 'yahimmak.json'), 'utf8')).audio_credit.text;
  const prefix = daily.slice(0, daily.indexOf(': ') + 2);
  assert(prefix.length > 2, 'the daily sitting credit names its kind before a colon');
  for (const [t, s] of Object.entries(doc)) {
    assert(s.series_title && s.series_title.trim() === s.series_title, t + ' series title');
    assert(s.audio_credit && s.audio_credit.text.startsWith(prefix) && s.audio_credit.text.length > prefix.length + 4, t + ' credit follows the daily sitting');
    assert(!s.audio_credit.url, t + ' no source link was supplied');
  }
  assert(sheet.includes('<h2 dir="rtl" lang="ar">{series.series_title}</h2>') && sheet.includes('const credit=series.audio_credit,creditParts=ezZadCreditParts(credit);'), 'the sheet shows the supplied title and credit');
  assert(sheet.includes('<p dir="rtl" lang="ar">{credit.text}</p>') && /<EzZadAudio[^>]*credit=\{credit\}/.test(sheet), 'credit in the header and in the player');
  assert(!/\{series\.title\}|series\.scholar/.test(sheet), 'the folder name and the short name are not shown');
  const ar = {};
  for (const m of source.matchAll(/'(yahimmak\.lessonOrd)': '([^']*)'/g)) if (!(m[1] in ar)) ar[m[1]] = JSON.parse('"' + m[2] + '"');
  // PATHFILL4 H8: T02's dated sittings read as a written Hijri date (hijriLabel in the page's digits), the digits kept
  // only for a language without its own month names
  const env = { ezNum: v => String(v).replace(/[0-9]/g, d => String.fromCharCode(0x660 + Number(d))), ezT: (k, vars) => ar[k].replace('{ord}', vars.ord),
    EZ_LANG: 'ar', EZ_I18N: { xx: {}, fr: { 'hijri.m2': 'Safar' } }, prayerDigits: v => '<' + v + '>', hijriLabel: h => h.d + ' m' + h.m + ' ' + h.y + ' H' };
  vm.runInNewContext(written + '\nthis.ezZadHijriWritten = ezZadHijriWritten;', env);
  const run = vm.runInNewContext('(' + title + ')', env);
  const ord = n => ar['yahimmak.lessonOrd'].replace('{ord}', env.ezNum(n));
  const dated = doc.T02.lessons;
  assert.equal(dated.length, 5);
  for (const row of dated) { const [y, m, d] = row.title.split('-').map(Number); assert.equal(run(row), ord(row.n) + ' (<' + d + ' m' + m + ' ' + y + ' H>)', 'T02 lesson ' + row.n); }
  assert.equal(run(dated[0]), ord(1) + ' (<13 m2 1435 H>)', 'the first sitting, 13 Safar 1435');
  env.EZ_LANG = 'fr'; assert.equal(run(dated[0]), ord(1) + ' (<13 m2 1435 H>)', 'a language with its month names');
  env.EZ_LANG = 'xx'; assert.equal(run(dated[0]), ord(1) + ' (\u0661\u0664\u0663\u0665-\u0660\u0662-\u0661\u0663)', 'a language without month names keeps the digits');
  env.EZ_LANG = 'ar';
  for (const row of doc.T11.lessons) assert.equal(run(row), row.title, 'T11 titles stay');
  assert.equal(run(doc.T01.lessons[2]), ord(3), 'untitled lessons read lesson N');
  for (const [t, s] of Object.entries(doc)) for (const row of s.lessons) if (t !== 'T02') assert(!row.title || run(row) === row.title, t + ' title');
}
function checkDailyVerse(code = [top.get('DAILY_VERSES'), top.get('getDailyVerse'), top.get('EZ_ZAD_VERSES'), top.get('ezZadDailyVerse')].join('\n'),
  readers = { model: top.get('ezZadModel'), page: top.get('AyahTafsirScreen'), widget: top.get('EzWidgetVerse') }) {
  // PATHFILL3 F: under the Zad the daily verse is a verse by its own data, and the rotation runs over the verses alone
  const day = n => { const base = new Date(2026, 0, 1, 12).getTime() + n * 86400000;
    return class extends Date { constructor(...a) { super(...(a.length ? a : [base])); } static now() { return base; } }; };
  const run = (n, on) => { const env = { Date: day(n), EZ_WORLDS: on, EZ_ZAD: on };
    vm.runInNewContext(code + '\nthis.pick = ezZadDailyVerse(); this.legacy = getDailyVerse(); this.pool = EZ_ZAD_VERSES; this.all = DAILY_VERSES;', env); return env; };
  const first = run(0, true);
  assert.equal(first.all.length, 30, 'DAILY_VERSES keeps its thirty rows');
  assert.equal(first.pool.length, 29, 'twenty-nine verses');
  const left = first.all.filter(v => !first.pool.includes(v));
  assert.equal(left.length, 1, 'one row left out');
  assert.equal(left[0].kind, 'other', 'the row left out is the one that is not a verse');
  assert(first.pool.every(v => v.kind === 'ayah' && v.ref && v.surah && v.ayah && first.all.includes(v)), 'verses only, the rows themselves');
  const seen = new Set(); let hadithOff = 0;
  for (let n = 0; n < 366; n++) {
    const on = run(n, true), off = run(n, false);
    assert(on.pick.kind === 'ayah' && on.pick.ref, 'day ' + n + ' shows a verse');
    seen.add(on.pick.ref);
    assert.equal(JSON.stringify(off.pick), JSON.stringify(off.legacy), 'with the Zad off the day reads as before');
    if (off.pick.kind === 'other') hadithOff++;
    const next = run(n + 1, true).pick, at = on.pool.findIndex(v => v.ref === on.pick.ref);
    if (new Date(2026, 0, 1, 12 + 24 * (n + 1)).getFullYear() === 2026) assert.equal(next.ref, on.pool[(at + 1) % 29].ref, 'the rotation steps through the verses');
  }
  assert.equal(seen.size, 29, 'every verse comes round');
  assert(hadithOff > 0, 'off the Zad the thirty rows still turn');
  assert(/const verse=ezZadDailyVerse\(\)/.test(readers.model), 'the Zad row reads the verses');
  assert(/const v = ezZadDailyVerse\(\);/.test(readers.page) && /const v = ezZadDailyVerse\(\);/.test(readers.widget), 'the verse page and the widget read the verses');
  for (const [name, text] of top) if (/^(ez|Ez)Zad/.test(name)) assert(!/getDailyVerse\(\)/.test(text) || name === 'ezZadDailyVerse', name + ' reads the thirty rows');
}
// SIMPLE1 H (replaces PATHFILL4 A and J, the fork's labels): the fork, the short test, the years screen and the map left the
// code. Nothing draws them, nothing opens them, no stylesheet rule names them, a stored short-test result is read by
// nothing; a page that still names one (an entry kept from an older build, an old link) lands on its new place.
function checkOldScreensGone(code = source, css = fs.readFileSync(path.join(root, 'tools/ez110/css/71-zad.css'), 'utf8'), page = top.get('ezZadNewPage')) {
  for (const name of ['EzZadFork', 'EzZadPlacement', 'EzZadStudy', 'EZ_ZAD_YEARS', 'ezZadMapRows', 'ezZadUnlocked', 'EzZadTextEntry', 'EZ_ZAD_TEXT_STATES', 'EzZadTextState'])
    assert(!new RegExp('\\b' + name + '\\b').test(code), name + ' left the code');
  assert(!/data-zad-placement|data-zad-mutun-map|data-zad-level=|className="ez-zad-years"|className="ez-zad-forkbox"|className="ez-zad-shelf"/.test(code), 'no old screen is drawn');
  for (const cls of ['.ez-zad-fork', '.ez-zad-forkart', '.ez-zad-forkbox', '.ez-zad-junction', '.ez-zad-start', '.ez-zad-branches', '.ez-zad-trunk', '.ez-zad-years', '.ez-zad-shelf', '.ez-zad-levels', '.ez-zad-matrixrow', '[data-zad-text]'])
    assert(!new RegExp(cls.replace(/[.[\]]/g, '\\$&') + '(?![\\w-])').test(css), cls + ' has no rule left');
  assert(!/ezZadRead\(\)\.placement|\.placement\s*[=!]==?|placement:true/.test(code), 'a stored short-test result is read by nothing');
  const env = { EZ_PATH_YEAR: { small: 1, middle: 2, large: 3 } };
  vm.runInNewContext(page + '\nthis.f = ezZadNewPage;', env);
  const f = p => js(env.f(p));
  assert.equal(f({ id: 'roads' }), null, 'the fork: the Path\'s first page');
  assert.equal(f({ id: 'placement' }), null, 'the short test: the Path\'s first page');
  assert.deepEqual(f({ id: 'method' }), { id: 'structured' }, 'the years: the structured track');
  assert.deepEqual(f({ id: 'method', level: 'large' }), { id: 'structured', year: 3 }, 'the years at a level: that year');
  assert.deepEqual(f({ id: 'method', map: true, level: 'small' }), { id: 'selective' }, 'the map: the selective track');
  assert.deepEqual(f({ id: 'elective' }), { id: 'selective' }, 'the shelf: the selective track');
  assert.deepEqual(f({ id: 'matn', key: 'T01' }), { id: 'matn', key: 'T01' }, 'a text page stays');
  const show = top.get('ezZadShow'), push = top.get('ezZadPush'), put = top.get('ezZadChainPut'), road = top.get('EzZadRoad');
  assert(show.includes('const page = ezZadNewPage({ id, ...options });') && show.includes('if (!page) { ezZadToPath(); return; }'), 'a show lands on the new place');
  assert(push.includes('const page = ezZadNewPage({ id, ...options });') && push.includes('if (!page) { ezZadToPath(); return; }'), 'a push lands on the new place');
  assert(put.includes('chain = chain.map(ezZadNewPage).filter(Boolean);'), 'a chain kept from an older build lands on the new places');
  assert(road.includes("onClick={()=>id==='roads'?(back?back():ezZadToPath()):ezZadShow(id,{name:v.name})}"), 'the road\'s door to the other roads returns to the three cards');
}
// PATHFILL5 E: outside Arabic the credit line's label is the app's word for the recorded commentary and the scholar's name
// stays Arabic (sheet, player, daily sitting); the count's noun is the noun of the lesson titles (French and Urdu).
function checkCredit(code = source, parts = top.get('ezZadCreditParts')) {
  const credit = { text: 'LABEL: NAME', url: 'x' };
  const run = lang => { const env = { EZ_LANG: lang, ezZadT: k => 'T:' + k };
    vm.runInNewContext(parts + '\nthis.p = ezZadCreditParts;', env); return env; };
  assert.equal(run('ar').p(credit), null, 'Arabic keeps the data\'s line');
  assert.deepEqual(JSON.parse(JSON.stringify(run('ur').p(credit))), { label: 'T:audioStep', name: 'NAME' }, 'the label translated, the name as written');
  assert.equal(run('en').p({ text: 'no colon' }), null, 'a line without a label stays');
  assert(code.includes('function EzZadCreditLine({parts}) { return <>{parts.label} \u00b7 <bdi lang="ar" dir="rtl">{parts.name}</bdi></>; }'), 'the name in Arabic, isolated');
  assert(code.includes('<small dir="auto">{creditParts?<EzZadCreditLine parts={creditParts}/>:credit?.text}</small>'), 'the player and the daily sitting');
  assert(code.includes('{creditParts?<p data-zad-credit=""><EzZadCreditLine parts={creditParts}/></p>:<p dir="rtl" lang="ar">{credit.text}</p>}'), 'the sheet');
  // the count's noun is the noun of the lesson titles: French and Urdu counted with another word (M5); their count forms
  // now take the title's noun, every placeholder kept
  for (const lang of ['ur', 'fr']) {
    const j = JSON.parse(fs.readFileSync(path.join(root, 'lang', lang + '.json'), 'utf8')), noun = j['yahimmak.lessonOrd'].replace('{ord}', '').trim().toLowerCase();
    for (const k of ['1', 'oneN', 'few', 'many', 'other', '0', '2']) assert(j['fix.count.lesson.' + k].toLowerCase().includes(noun), lang + ' ' + k + ' counts with the lesson noun');
    for (const k of ['oneN', 'few', 'many', 'other']) assert(j['fix.count.lesson.' + k].includes('{n}'), lang + ' ' + k + ' keeps its number');
  }
}
// PATHFILL5 I: the heading and the fragment are asked nowhere: the short test takes the lesson's first statement (six
// questions, l1-q2 for the first station), and the challenge deck, the lesson page and the older daily challenge leave
// them out. With the switch off every reader keeps the whole quiz, as before.
function checkStatementsEverywhere(code = source, helper = top.get('ezZadStatements'), list = top.get('EZ_ZAD_NOT_STATEMENTS')) {
  const P = JSON.parse(fs.readFileSync(path.join(root, 'yahimmak.json'), 'utf8'));
  const view = lift(['EZ_ZAD_OFF_ROAD', 'EZ_ZAD_ROADS', 'ezZadRoad']);
  const run = (zad, expr, onRoad) => { const env = { EZ_ZAD: zad, P }; vm.runInNewContext(list + '\n' + helper + '\n' + view + '\nthis.f = ' + (onRoad ? '(P => ' + expr + ')(ezZadRoad(P))' : expr) + ';', env); return env.f; };
  // SIMPLE1 H: the short test left the code (it asked one statement per road station); nothing asks its questions now
  assert(!/const questions=P\.stations\.map|data-zad-placement-pass|const pass=Math\.max\(1,questions\.length-1\)/.test(code), 'the short test left the code');
  const every = run(true, 'P.lessons.flatMap(L=>ezZadStatements(L.quiz))').map(q => q.id);
  assert(!every.includes('l1-q1') && !every.includes('l9-q2') && every.length === P.lessons.flatMap(L => L.quiz).length - 2, 'the rest of every quiz stays');
  assert(code.includes('const deck=yahimmakShuffle(P.lessons.filter(L=>approved.includes(L.n)).flatMap(L=>ezZadStatements(L.quiz)),date).slice(0,10);'), 'the challenge deck');
  assert(code.includes("    ezZadStatements(L.quiz).forEach((q) => out.push({ id: q.id, prompt: '', label: q.q,"), 'the older daily challenge');
  const lesson = top.get('EzwYhLesson');
  assert(lesson.includes('const asks = ezZadStatements(L.quiz);') && !lesson.includes('L.quiz.'), 'the lesson page');
  assert(P.lessons[0].quiz.some(q => q.id === 'l1-q1') && P.lessons[8].quiz.some(q => q.id === 'l9-q2'), 'the data keeps both');
}
// PATHFILL6 A: the Quran station is not a station of the simple road (the owner's note of 12 Dec). The view leaves out
// its station and its lessons and keeps the rest, the same objects in the same order; every road screen reads it; the
// lamps are numbered from one; the day's lesson begins at the creed station. Outside the road nothing is removed: the
// daily question, the challenge, a lesson's gift and the data keep every lesson. With the switch off the view is the data.
function checkRoadWithoutQuran(code = source, view = lift(['EZ_ZAD_OFF_ROAD', 'EZ_ZAD_ROADS', 'ezZadRoad', 'ezZadRoadNo']), model = top.get('ezZadModel')) {
  const P = JSON.parse(fs.readFileSync(path.join(root, 'yahimmak.json'), 'utf8'));
  const run = zad => { const env = { EZ_ZAD: zad, P }; vm.runInNewContext(view + '\nthis.R = ezZadRoad(P); this.again = ezZadRoad(P); this.no = ezZadRoadNo;', env); return env; };
  const on = run(true), R = on.R, quran = P.stations.find(st => st.id === 'quran');
  assert.ok(quran && quran.lessons.length, 'the data keeps the Quran station');
  assert.equal(R.stations[0].id, 'aqeeda', 'the road begins at the creed station');
  assert.ok(!R.stations.some(st => st.id === 'quran') && !R.lessons.some(L => L.station === 'quran' || quran.lessons.includes(L.n)), 'no Quran station and none of its lessons on the road');
  assert.deepEqual(R.stations.map(st => st.id), P.stations.filter(st => st.id !== 'quran').map(st => st.id), 'every other station, in order');
  assert.deepEqual(R.lessons.map(L => L.n), P.lessons.filter(L => !quran.lessons.includes(L.n)).map(L => L.n), 'every other lesson, in order');
  assert.ok(R.lessons.every(L => P.lessons.includes(L)) && on.again === R, 'the same lesson objects, one view per data');
  assert.ok(R.stations.every(st => st.lessons.every(n => R.lessons.some(L => L.n === n))), 'every road station\'s lessons are on the road');
  assert.deepEqual(R.lessons.map(L => on.no(R, L.n)), R.lessons.map((L, i) => i + 1), 'the lamps are numbered from one');
  assert.equal(P.lessons.length, 18, 'the data keeps every lesson');
  assert.equal(run(false).R, P, 'the switch off: the data itself');
  // every road screen reads the view; what lies outside the road reads the data
  const reads = [['EzZadRoad', 'P=ezZadRoad(data.lesson), state=useEzwPath()'], ['EzZadRoad', '<b>{ezNum(ezZadRoadNo(P,L.n))}</b>'],
    // SIMPLE1 H: the fork and the short test left; the road is drawn as its own page, and it reads the view itself
    ['EzZadSkyPath', '<EzZadRoad v={{...v,station:view?.station}} sky={{track,specialCount,body}}/>'],
    ['EzZadDetail', '<EzZadCertificate P={ezZadRoad(data.lesson)} name={view.name}/>'], ['EzZadDetail', 'const P=ezZadRoad(data.lesson), L=P?.lessons.find(x=>x.n===view.n)||m?.lesson;'],
    ['EzZadDetail', '<EzZadGift key={view.id+view.n} view={view} P={data.lesson}/>'], ['EzZadDetail', '<EzZadChallenge P={data.lesson}/>'],
    ['useZadAppointment', 'ezZadModel(z,period,{...data,road:ezZadRoad(data.lesson)},record)'],
    ['EzZadLesson', "ezZadT('lessonNo',{n:ezNum(index+1),total:ezNum(P.lessons.length)})"], ['EzZadLesson', '{ezNum(ezZadRoadNo(P,n))}'],
    ['EzZadQuestion', "data.road?.lessons.includes(L)===false?ezZadNative('yahimmak',{n:L.n}):ezZadShow('majlis',{n:L.n})"]];
  const piece = name => { const at = code.indexOf('function ' + name + '('); assert(at >= 0, name); return code.slice(at, code.indexOf('\nfunction ', at + 10)); };
  for (const [name, needle] of reads) assert(piece(name).includes(needle), name + ' reads ' + needle.slice(0, 70));
  // the day's lesson follows the road; the daily question still reads every lesson
  const box = sandbox(), { env } = box, progress = { done: [] };
  Object.assign(env, {
    yahimmakRead: () => progress, readWirdTarget: () => 1, readDailyWird: () => ({ mushaf: {} }), readMushafLastPage: () => ({ p: 12 }), readWirdDay: () => ({ pages: [] }),
    dimaReadStore: () => ({}), dimaCivilDate: () => new Date(base), dimaDateKey: () => dateKey(new Date(base)), dimaResolveForDate: () => null, dimaLogFor: () => ({ l: 0, q: 0, j: 0 }),
    ezwPrayerNow: () => ({}), ezwSunnahPhase: () => 0, EZW_SUNAN_CLOCK: [], ezwDayNumber: () => 0, ezZadDailyVerse: () => ({ surah: 'sample', ayah: 1 }), ezZadClock: () => '', ezZadT: k => k,
    ezNum: String, readAdhkarProgress: () => ({}), adhkarCatDone: () => 0
  });
  vm.runInContext(lift(['ezZadClip', 'EZ_ZAD_NOT_STATEMENTS']) + '\n' + model, env);
  const z = box.now(instant(0, 'asr')), data = { lesson: P, road: R }, at = (done, day) => { progress.done = done; return env.ezZadModel(z, z.current, data, { days: day ? { [z.day]: day } : {}, answers: {} }); };
  assert.equal(at([]).lesson.n, R.lessons[0].n, 'a clean profile\'s lesson of the day is the creed station\'s first');
  const old = at([1]);
  assert.equal(old.lesson.n, R.lessons[0].n, 'an approved Quran lesson moves the road nowhere');
  assert.equal(old.last && old.last.n, 1, 'and the daily question still asks from it');
  assert.ok(old.quiz && P.lessons[0].quiz.includes(old.quiz) && old.quiz.id !== 'l1-q1', 'a statement of that lesson');
  assert.equal(at([2, 1]).lesson.n, 3, 'the next lesson on the road');
  const stale = at([2], { lesson: 1, quizLesson: 1 });
  assert.equal(stale.lesson.n, 3, 'a day that named the Quran lesson takes the road\'s next lesson');
  assert.equal(stale.last && stale.last.n, 1, 'and keeps its question');
  assert.equal(env.ezZadModel(z, z.current, { lesson: P }, { days: {}, answers: {} }).lesson.n, 1, 'without the view the model reads the data as before');
}
// PATHFILL6 B: a tap on a pillar leaves every pillar standing. The pillars card is mounted (React in linkedom) inside the
// road sheet's own card wrapper, each pillar is tapped in turn, and after every tap: five pillars, each with its digit;
// every a3 colour the card names resolves in the scope the wrapper gives it, light and dark, as index.html declares it;
// and each pillar's digit reads on its own fill at 3:1 or more. The lessons section's page is held to the same rule.
// React in linkedom for the guard's mounted checks: one window, put in place as the global only while a check runs
let guardDom = null;
function guardReact() {
  if (guardDom) return guardDom;
  const { parseHTML } = fromRoot('linkedom');
  const { window } = parseHTML('<!doctype html><html><body></body></html>');
  const saved = [global.window, global.document];
  global.window = window; global.document = window.document;
  try { guardDom = { window, React: fromRoot('react'), client: fromRoot('react-dom/client') }; } finally { global.window = saved[0]; global.document = saved[1]; }
  return guardDom;
}
async function withGuardDom(run) {
  const dom = guardReact(), saved = [global.window, global.document];
  global.window = dom.window; global.document = dom.window.document;
  try { return await run(dom); } finally { global.window = saved[0]; global.document = saved[1]; }
}
function checkPillarsTap(lesson = top.get('EzZadLesson'), page = top.get('EzwYhLesson'), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')) {
  return withGuardDom(async ({ window, React, client }) => {
  const wrap = lesson.match(/\{Card && <div className="([^"]*)"><h3>\{c\.title\}<\/h3><Card key=\{c\.id\} c=\{c\} go=\{go\}\/><\/div>\}/);
  assert(wrap, 'the road sheet draws the lesson card in one wrapper');
  const own = page.match(/<div className="(ezw-yh[^"]*)"/);
  assert(own, 'the lessons section page has its root');
  const block = sel => { const i = html.indexOf(sel); assert(i >= 0, 'token block ' + sel); return html.slice(i + sel.length, html.indexOf('}', i)); };
  const pairs = text => Object.fromEntries([...text.matchAll(/(--a3-[a-z-]+):\s*(#[0-9A-Fa-f]{6})/g)].map(m => [m[1], m[2]]));
  const scoped = { light: pairs(block('.adhkar3,.ezhome{')), dark: pairs(block(':root[data-theme="dark"] .adhkar3,:root[data-theme="dark"] .ezhome{')) };
  const onBlue = [...html.matchAll(/--a3-on-blue:(#[0-9A-Fa-f]{6});/g)].map(m => m[1]);
  assert.equal(onBlue.length, 2, 'the on-colour is declared on the root, light and dark');
  const rooted = { light: { '--a3-on-blue': onBlue[0] }, dark: { '--a3-on-blue': onBlue[1] } };
  const lum = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  // the card, as the app draws it: s's yh entries, the reveal card and its helpers
  let sNode = null; for (const node of ast.program.body) if (node.type === 'VariableDeclaration') for (const d of node.declarations) if (d.id.name === 's') sNode = d.init;
  const yh = sNode.properties.filter(p => p.key && /^yh/.test(p.key.name || '')).map(p => source.slice(p.start, p.end));
  const babel = fromRoot('@babel/core');
  const code = babel.transformSync('const s = {\n' + yh.join(',\n') + '\n};\n' + lift(['YH_ICONS', 'YhIcon', 'yhBtn', 'YhReveal', 'toArabicDigits']),
    { presets: [[fromRoot.resolve('@babel/preset-react'), { runtime: 'classic' }]], configFile: false, babelrc: false }).code;
  const ctx = vm.createContext({ React, useState: React.useState, useEffect: React.useEffect, useRef: React.useRef, EZ_ZAD: true, ezT: k => k });
  vm.runInContext(code + '\nthis.YhReveal = YhReveal;', ctx);
  const P = JSON.parse(fs.readFileSync(path.join(root, 'yahimmak.json'), 'utf8'));
  const card = P.lessons.flatMap(L => L.cards || []).find(c => c.type === 'reveal' && c.visual === 'pillars');
  assert(card && card.items.length === 5, 'the pillars card');
  const turn = () => new Promise(r => setTimeout(r, 0)), settle = async () => { for (let i = 0; i < 12; i++) await turn(); };
  for (const [where, classes] of [['the road sheet', 'ez-zad-page|' + wrap[1]], ['the lessons section page', own[1]]]) {
    const doc = window.document; doc.body.innerHTML = '';
    let host = doc.body; for (const cls of classes.split('|')) { const el = doc.createElement('div'); el.className = cls; host.appendChild(el); host = el; }
    const mount = client.createRoot(host);
    mount.render(React.createElement(ctx.YhReveal, { c: card })); await settle();
    const pillars = () => [...host.querySelectorAll('button')].filter(b => /height:112px/.test(b.getAttribute('style') || ''));
    const resolve = (el, value, theme) => value.replace(/var\((--a3-[a-z-]+)\)/g, (all, name) => {
      let scope = false; for (let n = el; n && n.classList; n = n.parentNode) if (n.classList.contains('ezhome') || n.classList.contains('adhkar3')) scope = true;
      const v = (scope && scoped[theme][name]) || rooted[theme][name];
      assert(v, where + ': ' + name + ' resolves to nothing (' + theme + ')');
      return v;
    });
    try {
      for (let i = 0; i <= 5; i++) {
        if (i) { pillars()[i - 1].dispatchEvent(new window.Event('click', { bubbles: true })); await settle(); }
        const row = pillars();
        assert.equal(row.length, 5, where + ': five pillars after ' + i + ' taps');
        for (const el of host.querySelectorAll('[style]')) for (const theme of ['light', 'dark']) resolve(el, el.getAttribute('style'), theme);
        row.forEach((b, k) => {
          assert.ok(b.textContent.trim(), where + ': pillar ' + (k + 1) + ' keeps its digit');
          const st = b.getAttribute('style'), fg = st.match(/(?:^|;)color:([^;]+)/)[1], bg = st.match(/background:([^;]+)/)[1];
          for (const theme of ['light', 'dark']) {
            const cr = ratio(resolve(b, fg, theme), resolve(b, bg, theme));
            assert(cr >= 3, where + ': pillar ' + (k + 1) + ' after ' + i + ' taps reads at ' + cr.toFixed(2) + ' (' + theme + ')');
          }
        });
        assert.equal(row.filter(b => /background:var\(--a3-blue\)/.test(b.getAttribute('style'))).length, i, where + ': ' + i + ' pillars raised');
      }
    } finally { mount.unmount(); await settle(); }
  }
  });
}
// PATHFILL6 C and D: the lessons section mounted (React in linkedom) with its neighbours stubbed, its back layers
// recorded as the app's registry keeps them, and the phone's back taken as the app takes it: the deepest layer closes.
async function sectionScene(code, { zad = true, door = null, lab = true } = {}) {
  const babel = fromRoot('@babel/core');
  const js = babel.transformSync(code, { presets: [[fromRoot.resolve('@babel/preset-react'), { runtime: 'classic' }]], configFile: false, babelrc: false }).code;
  const { window, React, client } = guardReact();
  const P = JSON.parse(fs.readFileSync(path.join(root, 'yahimmak.json'), 'utf8')); P.book = P.book || { title: 'b', author: 'a' };
  const layers = [], seen = { props: {}, calls: [] };
  const stub = name => props => { seen.props[name] = props; return React.createElement('div', { 'data-stub': name, 'data-n': props && props.L ? props.L.n : undefined }, props && props.children); };
  const env = {
    React, useState: React.useState, useEffect: React.useEffect, useRef: React.useRef, Array, Boolean, Math, Number, Object,
    EZ_WORLDS: true, EZ_ZAD: zad, EZIK_ART_LOADING: 'loading', EZIK_ART_DONE: 'done', EZIK_ART_FAILED: 'failed', EZH_NAV_COMPASS: 'compass', MUSHAF_LAB_ON: lab,
    loadYahimmak: () => Promise.resolve({ data: P, book: P.book }), yahimmakPrepare: data => data,
    ezZadDoorValue: (route, key) => (zad && door && door.route === route && door[key] != null ? door[key] : null),
    useEzikBackLayer: (open, close) => { const ref = React.useRef(close); ref.current = close; React.useEffect(() => { if (!open) return undefined; const entry = () => ref.current(); layers.push(entry); return () => { const i = layers.indexOf(entry); if (i >= 0) layers.splice(i, 1); }; }, [open]); },
    ezikHistBack: () => { const close = layers[layers.length - 1]; if (!close) return false; close(); return true; },
    yahimmakRead: () => ({ done: [] }), yahimmakWrite: x => ({ done: [], ...x }), ezZadApprove: () => ({ done: [] }), ezwPathMark() {}, yahimmakDay: () => 'day',
    ezT: k => k, toArabicDigits: String, ez110Name: k => k, ez110Go() {}, yhOrd: () => 'o', yhBtn: () => ({}), yahimmakDailyPool: () => [], yahimmakSortPool: () => [],
    s: new Proxy({}, { get: () => ({}) }),
    EzShell: stub('EzShell'), EzwYhLesson: stub('EzwYhLesson'), YhAudio: stub('YhAudio'), YhIcon: () => null, YhLesson: stub('YhLesson'), YhMap: stub('YhMap'),
    YhQuiz: stub('YhQuiz'), YhSheet: stub('YhSheet'), MushafLabFrame: stub('MushafLabFrame'), PagedMushaf: stub('PagedMushaf')
  };
  env.ezikGoBack = () => env.ezikHistBack();
  vm.runInContext(js + '\nthis.Section = EzikYahimmakSection;', vm.createContext(env));
  const doc = window.document; doc.body.innerHTML = ''; const host = doc.createElement('div'); doc.body.appendChild(host);
  const mount = client.createRoot(host);
  const turn = () => new Promise(r => setTimeout(r, 0)), settle = async () => { for (let i = 0; i < 15; i++) await turn(); };
  mount.render(React.createElement(env.Section || vm.runInContext('this.Section', env), { onBack: () => seen.calls.push('leave'), onOpenSurah: n => seen.calls.push('surah ' + n) })); await settle();
  const shown = () => [...host.querySelectorAll('[data-stub]')].map(x => x.getAttribute('data-stub') + (x.getAttribute('data-n') ? '#' + x.getAttribute('data-n') : '')).filter(x => x !== 'YhSheet').join(',');
  const tap = async el => { el.dispatchEvent(new window.Event('click', { bubbles: true })); await settle(); };
  const act = async f => { f(); await settle(); };
  const back = async () => { env.ezikHistBack(); await settle(); };
  return { P, layers, seen, shown, tap, act, back, host, close: async () => { mount.unmount(); await settle(); } };
}
// PATHFILL6 C: the road's lesson page returns to the road; a map or sort opened from a lesson returns to it; the road
// sheet's map and sort open the map and the sort. A lesson opened from the list keeps the list as its back.
function checkSectionBack(code = top.get('EzikYahimmakSection'), lesson = top.get('EzZadLesson')) {
  return withGuardDom(async () => {
    assert(lesson.includes("view:v=>ezZadNative('yahimmak',{n:L.n,view:v})"), 'the road sheet hands a card\'s view to the section');
    let t = await sectionScene(code, { door: { route: 'yahimmak', n: 7 } });
    try {
      assert.equal(t.shown(), 'EzwYhLesson#7', 'the road opens the lesson');
      assert.equal(t.layers.length, 0, 'the road\'s lesson takes no entry of its own: its back is the section\'s, to the road');
      await t.act(() => t.seen.props.EzwYhLesson.go.view('map'));
      assert.equal(t.shown(), 'EzShell,YhMap', 'the map'); assert.equal(t.layers.length, 1, 'the map takes one entry');
      await t.act(() => t.seen.props.YhMap.onSort());
      assert.equal(t.layers.length, 1, 'the sort opened from that map keeps the one entry');
      await t.back(); assert.equal(t.shown(), 'EzwYhLesson#7', 'back from the map or sort: the lesson it was opened from'); assert.equal(t.layers.length, 0);
    } finally { await t.close(); }
    t = await sectionScene(code, { door: { route: 'yahimmak', n: 7, view: 'map' } });
    try { assert.equal(t.shown(), 'EzShell,YhMap', 'the road sheet\'s map opens the map'); assert.equal(t.layers.length, 0, 'and its back returns to the road'); }
    finally { await t.close(); }
    // the list: a lesson opened there keeps the list as its back; a map from that lesson returns to the lesson
    for (const zad of [true, false]) {
      t = await sectionScene(code, { zad });
      try {
        const L = t.P.lessons.find(x => x.n === 7);
        const row = [...t.host.querySelectorAll('button')].find(b => b.textContent.includes(L.title)); assert(row, 'the list row of lesson 7');
        await t.tap(row);
        const start = [...t.host.querySelectorAll('button')].find(b => b.textContent.includes('yahimmak.start')); assert(start, 'the preview sheet\'s start');
        await t.tap(start);
        assert.equal(t.shown(), 'EzwYhLesson#7'); assert.equal(t.layers.length, 1, 'a lesson opened from the list takes one entry');
        await t.act(() => t.seen.props.EzwYhLesson.go.view('map'));
        assert.equal(t.layers.length, zad ? 2 : 1, zad ? 'the map opened from it takes its own' : 'switch off: as before');
        await t.back();
        assert.equal(t.shown(), zad ? 'EzwYhLesson#7' : 'EzShell', zad ? 'back from the map: the lesson' : 'switch off: back from the map is the list, as before');
        if (zad) { await t.back(); assert.equal(t.shown(), 'EzShell', 'and then the list'); }
        assert.equal(t.layers.length, 0);
      } finally { await t.close(); }
    }
  });
}
// PATHFILL6 C5-C6: the cards that fill a choice holding a second line (lesson 12's checklist, lesson 13's order card),
// mounted and tapped through: a filled choice's line takes the choice's own colour and reads on its fill at 4.5:1 in
// light and dark; a stack is one grid column (no equal heights). With the Zad off both are as they were.
function checkChoiceCards(code = source, html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')) {
  return withGuardDom(async ({ window, React, client }) => {
    const tree = parser.parse(code, { sourceType: 'script', plugins: ['jsx'] });
    let sNode = null; for (const node of tree.program.body) if (node.type === 'VariableDeclaration') for (const d of node.declarations) if (d.id.name === 's') sNode = d.init;
    const yh = sNode.properties.filter(p => p.key && /^yh/.test(p.key.name || '')).map(p => code.slice(p.start, p.end));
    const fns = {};
    for (const node of tree.program.body) {
      const id = node.id ? node.id.name : node.declarations && node.declarations[0].id.name;
      if (['YH_ICONS', 'YhIcon', 'yhBtn', 'YhChecklist', 'YhOrder'].includes(id)) fns[id] = code.slice(node.start, node.end);
    }
    const babel = fromRoot('@babel/core');
    const js = babel.transformSync('const s = {\n' + yh.join(',\n') + '\n};\n' + Object.values(fns).join('\n') + '\nthis.s = s; this.YhChecklist = YhChecklist; this.YhOrder = YhOrder;',
      { presets: [[fromRoot.resolve('@babel/preset-react'), { runtime: 'classic' }]], configFile: false, babelrc: false }).code;
    const block = sel => { const i = html.indexOf(sel); assert(i >= 0, 'token block ' + sel); return html.slice(i + sel.length, html.indexOf('}', i)); };
    const pairs = text => Object.fromEntries([...text.matchAll(/(--a3-[a-z-]+):\s*(#[0-9A-Fa-f]{6})/g)].map(m => [m[1], m[2]]));
    const scoped = { light: pairs(block('.adhkar3,.ezhome{')), dark: pairs(block(':root[data-theme="dark"] .adhkar3,:root[data-theme="dark"] .ezhome{')) };
    const onBlue = [...html.matchAll(/--a3-on-blue:(#[0-9A-Fa-f]{6});/g)].map(m => m[1]);
    assert.equal(onBlue.length, 2, 'the on-colour is declared on the root, light and dark');
    const tok = (theme, name) => name === '--a3-on-blue' ? onBlue[theme === 'light' ? 0 : 1] : scoped[theme][name];
    const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    const lum = c => { const v = c.map(x => x / 255).map(x => x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
    const P = JSON.parse(fs.readFileSync(path.join(root, 'yahimmak.json'), 'utf8'));
    const cardOf = (n, type) => { const c = P.lessons.find(L => L.n === n).cards.find(x => x.type === type); assert(c, 'lesson ' + n + ' ' + type); return c; };
    const turn = () => new Promise(r => setTimeout(r, 0)), settle = async () => { for (let i = 0; i < 12; i++) await turn(); };
    for (const zad of [true, false]) {
      const ctx = vm.createContext({ React, useState: React.useState, useEffect: React.useEffect, useRef: React.useRef, useMemo: React.useMemo, EZ_ZAD: zad, ezT: k => k, toArabicDigits: String,
        yahimmakDay: () => 'd', yahimmakRead: () => ({}), yahimmakWrite: () => ({}), yahimmakShuffle: a => a.slice().reverse() });
      vm.runInContext(js, ctx);
      const st = ctx.s.yhStack;
      if (zad) {
        assert.equal(st.display, 'grid', 'C6: a stack is a grid, so a choice\'s flex 1 cannot make its items equal');
        assert.equal(st.gridTemplateColumns, 'minmax(0, 1fr)', 'C6: of one column no wider than its card');
      } else assert.deepEqual({ ...st }, { display: 'flex', flexDirection: 'column', gap: 12 }, 'the Zad off: the stack as it was');
      for (const [n, type, Comp] of [[12, 'checklist', ctx.YhChecklist], [13, 'order', ctx.YhOrder]]) {
        const c = cardOf(n, type), lines = c.items.filter(x => x.gloss || x.sub).length;
        assert(lines > 0, 'lesson ' + n + ': a choice with a second line');
        const doc = window.document; doc.body.innerHTML = ''; const host = doc.createElement('div'); host.className = 'ezhome'; doc.body.appendChild(host);
        const mount = client.createRoot(host);
        try {
          mount.render(React.createElement(Comp, { c })); await settle();
          for (const x of c.items) {
            const b = [...host.querySelectorAll('button')].find(e => e.textContent.includes(x.label));
            assert(b, 'lesson ' + n + ': the choice of ' + x.id);
            b.dispatchEvent(new window.Event('click', { bubbles: true })); await settle();
          }
          const filled = [...host.querySelectorAll('button')].filter(b => /background:var\(--a3-blue\)/.test(b.getAttribute('style') || ''));
          assert.equal(filled.length, c.items.length, 'lesson ' + n + ': every choice filled');
          let seen = 0;
          for (const b of filled) for (const line of b.querySelectorAll('span span')) {
            seen++; const lineStyle = String(line.getAttribute('style'));
            if (!zad) { assert(/color:var\(--a3-muted\)/.test(lineStyle), 'the Zad off: the line as it was'); continue; }
            assert(/color:inherit/.test(lineStyle), 'C5: lesson ' + n + ': a filled choice\'s line takes the choice\'s colour');
            const op = Number((lineStyle.match(/opacity:([0-9.]+)/) || [0, 1])[1]);
            for (const theme of ['light', 'dark']) {
              const fg = rgb(tok(theme, '--a3-on-blue')), bg = rgb(tok(theme, '--a3-blue')), mix = fg.map((v, i) => v * op + bg[i] * (1 - op));
              const cr = ratio(mix, bg);
              assert(cr >= 4.5, 'C5: lesson ' + n + ': the line reads at ' + cr.toFixed(2) + ' (' + theme + ')');
            }
          }
          assert.equal(seen, lines, 'lesson ' + n + ': every second line drawn');
        } finally { mount.unmount(); await settle(); }
      }
    }
  });
}
// PATHFILL6 D: the lessons section's lesson page mounted (React in linkedom). Every name it reads from outside is found
// in its own syntax tree: the hooks and helpers it needs are given, components are drawn as named stubs, and a card
// is a surah row. The back layers are recorded as the app's registry keeps them; the phone's back closes the deepest.
async function lessonScene(code, { zad = true, lab = true, n = 1, page = {} } = {}) {
  const babel = fromRoot('@babel/core');
  const ast = babel.parseSync(code, { presets: [[fromRoot.resolve('@babel/preset-react'), { runtime: 'classic' }]], configFile: false, babelrc: false });
  const free = new Set();
  babel.traverse(ast, { ReferencedIdentifier(p) { if (!p.scope.hasBinding(p.node.name) && p.node.name !== 'undefined') free.add(p.node.name); } });
  const js = babel.transformFromAstSync(ast, code, { presets: [[fromRoot.resolve('@babel/preset-react'), { runtime: 'classic' }]], configFile: false, babelrc: false }).code;
  const { window, React, client } = guardReact();
  const data = JSON.parse(fs.readFileSync(path.join(root, 'yahimmak.json'), 'utf8'));
  const L = data.lessons.find(x => x.n === n), P = { ...data, pages: {}, notes: {}, book: { title: 'b', author: 'a' } };
  const layers = [], seen = { props: {}, calls: [] };
  const stub = name => props => { seen.props[name] = props; return React.createElement('div', { 'data-stub': name }, props && props.children); };
  const Row = ({ c, go }) => React.createElement('button', { type: 'button', 'data-surah': '1', onClick: () => go.surah(1) }, c.title);
  const given = {
    React, useState: React.useState, useEffect: React.useEffect, useRef: React.useRef, EZ_WORLDS: true, EZ_ZAD: zad, MUSHAF_LAB_ON: lab,
    useEzikBackLayer: (open, close) => { const ref = React.useRef(close); ref.current = close; React.useEffect(() => { if (!open) return undefined; const entry = () => ref.current(); layers.push(entry); return () => { const i = layers.indexOf(entry); if (i >= 0) layers.splice(i, 1); }; }, [open]); },
    ezikHistBack: () => { const close = layers[layers.length - 1]; if (!close) return false; close(); return true; },
    YH_CARD: new Proxy({}, { get: () => Row }), ezZadStatements: q => q || [], ezikFatwaPublicUrl: u => u, ezT: k => k, ezZadT: k => k, toArabicDigits: String,
    yhOrd: () => 'o', ezZadClip: () => null, MushafLabFrame: stub('MushafLabFrame'), PagedMushaf: stub('PagedMushaf')
  };
  given.ezikGoBack = () => given.ezikHistBack();
  // SIMPLE1 K: the page's window, document and frame clock, as fakes the check drives (page.frame is what the reader's
  // frame shows; page.listeners receives the window's message listeners)
  const listeners = page.listeners || [];
  Object.assign(given, {
    window: { location: { origin: 'https://o' }, addEventListener: (t, f) => { if (t === 'message') listeners.push(f); }, removeEventListener: (t, f) => { const i = listeners.indexOf(f); if (i !== -1) listeners.splice(i, 1); } },
    document: { querySelector: sel => (/^iframe\[src\^="\/mushaf-lab\/"\]$/.test(sel) ? page.frame || null : null) },
    requestAnimationFrame: f => setTimeout(f, 0), setTimeout, clearTimeout, SURAH_NAMES: ['', 'surah-one', 'surah-two']
  });
  const env = { ...given };
  const ctx = vm.createContext(env);
  for (const name of free) if (!(name in given) && vm.runInContext('typeof ' + name, ctx) === 'undefined') env[name] = /^[A-Z][a-z]/.test(name) ? stub(name) : /^[A-Z_0-9]+$/.test(name) ? {} : () => undefined;
  vm.runInContext(js + '\nthis.Lesson = EzwYhLesson;', ctx);
  const doc = window.document; doc.body.innerHTML = ''; const host = doc.createElement('div'); doc.body.appendChild(host);
  const mount = client.createRoot(host);
  const turn = () => new Promise(r => setTimeout(r, 0)), settle = async () => { for (let i = 0; i < 15; i++) await turn(); };
  const go = { lesson: n => seen.calls.push('lesson ' + n), view: v => seen.calls.push('view ' + v), surah: n => seen.calls.push('surah ' + n) };
  mount.render(React.createElement(env.Lesson, { L, P, next: null, done: [], onDone() {}, go, onBack() {}, byN: n => data.lessons.find(x => x.n === n) })); await settle();
  const shown = () => [host.querySelector('[data-ezw-screen="yahimmak-lesson"]') ? 'lesson' : '', ...[...host.querySelectorAll('[data-stub="MushafLabFrame"],[data-stub="PagedMushaf"]')].map(x => x.getAttribute('data-stub'))].filter(Boolean).join(',');
  const tap = async el => { el.dispatchEvent(new window.Event('click', { bubbles: true })); await settle(); };
  const back = async () => { given.ezikHistBack(); await settle(); };
  return { L, layers, seen, shown, tap, back, host, settle, close: async () => { mount.unmount(); await settle(); } };
}
// PATHFILL6 D: a surah opened from a lesson page is read over the lesson; the phone's back and the reader's own arrow
// return to the lesson it was opened from, on the card it was on. With the Zad off the row opens the mushaf screen.
function checkSurahBack(code = top.get('EzwYhLesson')) {
  return withGuardDom(async () => {
    for (const lab of [true, false]) for (const n of [1, 2]) {
      const t = await lessonScene(code, { lab, n });
      const reader = lab ? 'MushafLabFrame' : 'PagedMushaf';
      try {
        assert.equal(t.shown(), 'lesson', 'the lesson page of lesson ' + n);
        const step = () => [...t.host.querySelectorAll('.ezw-yh-steps span')].findIndex(x => x.className === 'is-on');
        const at = t.L.cards.length > 1 ? 1 : 0;
        if (at === 1) { await t.tap(t.host.querySelector('.ezw-yh-nav .is-on')); assert.equal(step(), 1, 'on its second card'); }
        if (n === 2) assert.equal(at, 1, 'lesson 2 has more than one card');
        await t.tap(t.host.querySelector('[data-surah]'));
        assert.equal(t.shown(), lab ? 'lesson,' + reader : reader, 'the surah in the mushaf\'s own reader' + (lab ? ', over the lesson' : ''));
        assert.equal(t.seen.props[reader].startSurah, 1, 'at that surah');
        assert.deepEqual(t.seen.calls, [], 'the section is not asked to leave');
        assert.equal(t.layers.length, 1, 'the reader takes one entry');
        await t.back();
        assert.equal(t.shown(), 'lesson', 'the phone\'s back: the lesson it was opened from'); assert.equal(t.layers.length, 0);
        assert.equal(step(), at, 'on the card it was on');
        await t.tap(t.host.querySelector('[data-surah]'));
        t.seen.props[reader].onExit(); await t.settle();
        assert.equal(t.shown(), 'lesson', 'the reader\'s own arrow: the lesson'); assert.equal(t.layers.length, 0);
      } finally { await t.close(); }
    }
    const off = await lessonScene(code, { zad: false });
    try {
      await off.tap(off.host.querySelector('[data-surah]'));
      assert.deepEqual(off.seen.calls, ['surah 1'], 'the Zad off: the row opens the mushaf screen through the section, as before');
      assert.equal(off.shown(), 'lesson', 'and no reader of its own'); assert.equal(off.layers.length, 0);
    } finally { await off.close(); }
  });
}
// SIMPLE1 J: nothing moves after it is drawn. The night road draws its lamps and gates once its header is final: the
// quote and its face are in, or 3 s have passed, after which a quote (or a face) still on its way waits for the next
// visit. The face is the Amiri one at the quote's weight that holds the Arabic letters, read by its own status.
function checkRoadStill(fontIn = top.get('ezZadQuoteFontIn'), ready = top.get('useEzZadRoadReady'), road = top.get('EzZadRoad'), home = top.get('EzZadPathHome')) {
  const run = fonts => vm.runInNewContext(fontIn + '\nezZadQuoteFontIn()', { document: { fonts } });
  const face = (status, unicodeRange = 'U+600-6FF, U+750-77F', weight = '400') => ({ family: 'Amiri', weight, unicodeRange, status });
  assert.equal(run([face('unloaded'), face('loaded', 'U+0-FF, U+131')]), false, 'J: the Latin face loaded is not the quote\'s');
  assert.equal(run([face('unloaded', 'U+600-6FF', '700'), face('loaded')]), true, 'J: the Arabic face at the quote\'s weight loaded');
  assert.equal(run([face('loaded', 'U+600-6FF', '700'), face('loading')]), false, 'J: the bold face is not the quote\'s');
  assert.equal(run([]), true, 'J: no Amiri face at all: nothing to wait for');
  assert(/const \[font, setFont\] = useState\(ezZadQuoteFontIn\);/.test(ready) && /setTimeout\(\(\) => live && setLate\(true\), 3000\)/.test(ready), 'J: the face read on entry; the wait ends at 3 s');
  assert(ready.includes('if (shown.current === null && ((quote && font) || late)) shown.current = !!(quote && font);'), 'J: decided once; past the wait a quote without its face waits for the next visit');
  assert(road.includes("style={{height,visibility:ready?undefined:'hidden'}}") && road.includes('if(ready && el && root)root.scrollTop='), 'J: the lamps are drawn and placed once the header is final');
  assert(home.includes('useEffect(() => { ezZadQuoteFont(); }, []);'), 'J: the three cards ask for the face before card 1 is tapped');
}
// SIMPLE1 K: no white wait before a surah. From the tap until the lab reader has drawn the page it shows, the lesson
// page's own layer stands over the frame: a top line with the back arrow and the surah's name, and a loading mark. It
// steps away once that page's image has drawn (or the page is a list page); its back returns to the lesson; the paged
// reader (the lab off) draws itself and gets no layer.
// SIMPLE1 ADDENDUM-3: five faults of craft, drawing only. 1 the field's pill on the Zad line's edges, its placeholder on
// one line (fitted once the field's ref exists; the controls drawn at 40 px under 340); 2 the focus ring the pill's own
// border, 2 px, the pixel it adds taken from the padding beside it; 3 a tile's name breaks only at a space or a hyphen and
// steps down, never under 11 px, the grid stepping from four columns to three, then two, where 11 px is too wide; 4 the
// wide "today's page" button stands aside while the card's own row button is on screen; 5 the city's name shortens with
// an ellipsis, the title and the round buttons keep their size.
function checkAdd3(day = top.get('EzZadDay'), fitSize = top.get('ezZadFitSize'), names = top.get('ezZadFitNames'), css = fs.readFileSync(path.join(root, 'tools/ez110/css/71-zad.css'), 'utf8'), app = source, bar = top.get('EzwBar'), tabs = top.get('ezZadFitTabs')) {
  assert(css.includes('.ez-zad-line {margin-inline:calc(max(12px, (100% - var(--ezc-measure, 880px)) / 2) + 4px);}') && css.includes('.ezc-dock-inner {padding-inline:4px;}'), 'ADD3 1: the pill and the Zad line stand on one edge');
  const decl = app.indexOf('const inputElRef = useRef(null);'), call = app.indexOf('useEzZadFit(inputElRef, EZ_WORLDS && EZ_ZAD ? ezZadFitPlaceholder : null');
  assert(decl > 0 && call > decl, 'ADD3 1: the placeholder is fitted, after the field\'s ref exists');
  assert(css.includes('textarea::placeholder {font-size:var(--ezc-ph,17px);white-space:nowrap;}'), 'ADD3 1: the placeholder on one line');
  assert(/@media \(max-width:340px\) \{[^@]*\{width:40px !important;height:40px !important;\}/.test(css), 'ADD3 1: the controls drawn at 40 px under 340');
  assert(css.includes(':has(textarea:focus) > .ez-hit > div:first-child {border-block-width:2px;}') && css.includes('{border-inline-start-width:2px;padding-inline-start:5px;}') && css.includes('{border-inline-end-width:2px;padding-inline-end:5px;}'), 'ADD3 2: the ring is the pill\'s border, 2 px, nothing moves');
  assert(css.includes('textarea:focus-visible {outline:none;box-shadow:none !important;}'), 'ADD3 2: the field draws no outline of its own');
  assert(css.includes('.ezw-day .ez-zad-tiles button b {overflow-wrap:normal;word-break:normal;hyphens:manual;}') && !css.includes('.ez-zad-tiles button b {hyphens:auto;}'), 'ADD3 3: a name breaks only at a space or a hyphen');
  assert(day.includes("aria-label={ezT('ez110.nav.menu')} ref={tilesRef}>") && day.includes('useEzZadFit(tilesRef,ezZadFitNames,'), 'ADD3 3: the names are fitted');
  const ctx = { Math, parseFloat, document: { createElement: () => ({ getContext: () => ({ font: '', measureText(t) { return { width: t.length * parseFloat(/(\d+(?:\.\d+)?)px/.exec(this.font)[1]) * 0.6 }; } }) }) } };
  vm.runInNewContext(top.get('ezZadTextWidth') + '\n' + fitSize + '\nthis.fit = ezZadFitSize;', ctx);
  const cs = { fontSize: '15px', fontStyle: 'normal', fontWeight: '700', fontFamily: 'x' };
  assert.equal(ctx.fit('abc', cs, 100, false), 0, 'ADD3 3: a name that fits keeps its size');
  assert.equal(ctx.fit('ab cd-ef gh', cs, 30, false), 0, 'ADD3 3: only the longest word counts (spaces and hyphens break)');
  const s = ctx.fit('abcdefghij', cs, 70, false);
  assert(s >= 11 && s < 15 && 10 * s * 0.6 <= 69, 'ADD3 3: a word wider than its tile steps down until it fits');
  assert.equal(ctx.fit('abcdefghijklmnopqrstuvwxyz', cs, 70, false), 11, 'ADD3 3: never under 11 px');
  assert(bar && bar.includes('useEzZadFit(navRef, EZ_ZAD ? ezZadFitTabs : null, el => el.textContent);') && bar.includes("aria-label={ezT('ez110.nav.aria')} ref={navRef}>"), 'ADD3 3 (Z): the bar\'s labels are fitted where the Zad is lit');
  assert(tabs && tabs.includes("ezZadFitSize(l.textContent || '', cs, room, false)") && tabs.includes('const room = t.clientWidth - '), 'ADD3 3 (Z): a bar label steps down to its tab\'s width, by its longest word');
  assert(names.includes('ezZadFitSize(label.textContent, getComputedStyle(label), room, false)') && names.includes('while (count > 2 &&') && names.includes('getComputedStyle(label), 11, false'), 'DR1 F: tile labels stop at 11 px and columns step down as needed');
  assert(css.includes('.ez-zad-tiles {grid-template-columns:repeat(8,minmax(0,1fr));}') && css.includes('.ez-zad-tiles > button {grid-column:span 2;}') && css.includes('[data-zad-columns="3"] {grid-template-columns:repeat(6,minmax(0,1fr));}') && css.includes('[data-zad-columns="2"] {grid-template-columns:repeat(4,minmax(0,1fr));}'), 'DR1 F: the menu can center a partial row at every supported column count');
  assert(day.includes("rows.some(r=>r.id==='sahifa' && !r.complete)") && day.includes('z.active.some(a=>a.id===p.id)') && day.includes("{pageRow?null:<button type=\"button\" onClick={()=>ezZadShow('sahifa')}>{ezZadT('sahifa')}</button>}"), 'ADD3 4: the wide button stands aside while the row\'s own is on screen');
  assert(day.includes('place=prayerCityName(P.loc||readQiblaLoc())') && day.includes('<EzwIcon n="pin" size={17}/><span>{place}</span></button>') && css.includes('.ez-zad-day .ezw-loc > span {min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;') && css.includes('.ez-zad-day .ezw-daysky-acts {flex:none;}'), 'ADD3 5: named cities keep their one-line ellipsis and the title and buttons keep their space');
  assert(day.includes("defaultPlace?' is-default-place':''") && day.includes("place===ezT('place.default') || place===ezT('place.here')") && css.includes('.ezw-loc.is-default-place > span {overflow:visible;white-space:normal;text-overflow:clip;'), 'SKY3 ADD2: the default location can wrap without ellipsis');
}
// SIMPLE1 ADDENDUM-4: the page's buttons (white ground, border, 12 px corners) are not the night road's: since the road is
// card 1's page the page-button rule outweighed the lamp's own; both page-button rules stand aside inside the road. The
// header's Path icon, which did what the arrow does, is drawn only where the road has no arrow.
function checkAdd4(css = fs.readFileSync(path.join(root, 'tools/ez110/css/71-zad.css'), 'utf8'), road = top.get('EzZadRoad')) {
  const NOT = ':not(:where(.ez-zad-road *))';
  assert(css.includes('html[data-ez-zad] .ez-zad-page button' + NOT + ' {font:700 15px/1.4') && css.includes('html[data-ez-zad] .ez-zad-page button' + NOT + ':disabled {'), 'ADD4: the page-button rules stand aside inside the road');
  assert(!/\.ez-zad-page button(?!:not\(:where\(\.ez-zad-road \*\)\))[\s,{:]/.test(css), 'ADD4: no page-button rule reaches the road');
  assert(/html\[data-ez-zad\] \.ez-zad-lamp \{[^}]*border:0;background:transparent;/.test(css), 'ADD4: the lamp draws no ground of its own');
  assert(road.includes(".filter(([id])=>!((back || sky) && id==='roads')).map(") && road.includes('className="ez-zad-roadback" onClick={back}'), 'ADD4: the arrow stays, the header\'s Path icon leaves where the arrow is');
}
// SIMPLE1 Z: the night road is card 1's page. A lesson, the map or the sort opened on it parks the road (not a lamp's
// sheet); the lesson page is a layer over the home screen, so ezZadVisit (the layer-aware place) puts the park back; and an
// app layer is opened with no history call between the tap and its entry (Chrome's back button skips such an entry).
function checkParkRoad(park = top.get('ezZadParkChain'), visit = top.get('ezZadVisit'), native = top.get('ezZadNative')) {
  const ctx = {}; vm.runInNewContext(park + '\nthis.park = ezZadParkChain;', ctx);
  const ids = c => ctx.park(c.map(id => ({ id }))).map(p => p.id).join(',');
  assert.equal(ids(['road', 'majlis']), 'road', 'Z: the road is parked without its lamp\'s sheet');
  assert.equal(ids(['road']), 'road', 'Z: the road alone stays');
  assert.equal(ids(['structured', 'matn']), 'structured,matn', 'Z: a text page\'s chain is parked whole, as before');
  assert(native.includes('? { route, chain: ezZadParkChain(chain) } : null;'), 'Z: what is parked is ezZadParkChain\'s');
  assert(/^function ezZadVisit\(screen\) \{\n  ezZadParkHost\(screen\);/.test(visit), 'Z: the layer-aware place puts the park back');
  assert(native.includes("if (EZ_ZAD_PARKED && !EZIK_RESUME_APP_LAYERS[route]) { try { window.history.replaceState("), 'Z: no history call before an app layer\'s entry');
}
// SIMPLE1 Z: the forty opened straight into a reader by a text page's commentary step (T08's listen): one back returns to
// the text page; the reader arms no inner back layer of its own then (the list of the forty was never shown)
function checkFortyDirect(code = top.get('ArbaeenScreen')) {
  assert.match(code, /const \[direct\] = useState\(\(\)=>selIdx === 0\);/, 'Z: the forty knows it was opened straight into a reader (its first state)');
  assert.match(code, /useEzikBackLayer\(open && !!cur && !direct, \(\) => setSelIdx\(null\)\);/, 'Z: then its reader arms no inner back layer');
  assert.match(code, /const \[selIdx, setSelIdx\] = useState\(\(\)=>ezZadDoorValue\('arbaeen','sharh'\)\?0:null\);/, 'Z: the commentary door still opens hadith 1');
}
function checkSurahWait(code = top.get('EzwYhLesson')) {
  return withGuardDom(async () => {
    const page = { listeners: [], frame: null };
    const t = await lessonScene(code, { lab: true, n: 1, page });
    const wait = () => t.host.querySelector('div.ezw-yh-wait[data-ezw-wait]');
    const later = ms => new Promise(r => setTimeout(r, ms));
    try {
      await t.tap(t.host.querySelector('[data-surah]'));
      assert.ok(wait(), 'K: the layer stands from the tap');
      assert.equal(t.shown(), 'lesson,MushafLabFrame', 'K: over the reader, which loads under it');
      assert.ok(wait().querySelector('button[aria-label="common.back"]'), 'K: the layer has its back arrow');
      assert.equal(wait().querySelector('.ezw-yh-t').textContent, 'surah-one', 'K: and the surah\'s name');
      assert.ok(wait().querySelector('[role="status"]'), 'K: and a loading mark');
      await later(250); await t.settle();
      assert.ok(wait(), 'K: the layer stays while the frame has drawn nothing');
      // the reader says which page it shows; that page's image draws
      let release = null; const img = { complete: false, naturalWidth: 0, decode: () => new Promise(r => { release = r; }) }, stage = { classList: { contains: () => false }, querySelector: () => img };
      page.frame = { contentDocument: { querySelector: sel => (sel === '.stage[data-p="7"]' ? stage : null) } };
      page.listeners.forEach(f => f({ origin: 'https://o', data: { type: 'mushaf-lab:page', page: 7 } }));
      await later(250); await t.settle();
      assert.ok(wait(), 'K: an image still loading keeps the layer');
      img.complete = true; img.naturalWidth = 900;
      await later(250); await t.settle();
      assert.ok(wait(), 'SIMPLE1 Z: a loaded image the reader has not decoded yet keeps the layer');
      assert.ok(release, 'SIMPLE1 Z: the layer asks the image to decode'); release();
      await later(250); await t.settle();
      assert.ok(!wait(), 'K: the layer steps away once the page has drawn');
      assert.equal(t.shown(), 'lesson,MushafLabFrame', 'K: the reader stays');
      await t.back();
      assert.equal(t.shown(), 'lesson'); assert.ok(!wait());
      // a message from another origin is not the reader's
      page.frame = null;
      await t.tap(t.host.querySelector('[data-surah]'));
      assert.ok(wait(), 'K: the layer stands again on the next tap');
      const listImg = { complete: true, naturalWidth: 900 }, list = { classList: { contains: c => c === 'list-only' }, querySelector: () => listImg };
      page.frame = { contentDocument: { querySelector: sel => (sel === '.stage[data-p="3"]' ? list : null) } };
      page.listeners.forEach(f => f({ origin: 'https://other', data: { type: 'mushaf-lab:page', page: 3 } }));
      await later(250); await t.settle();
      assert.ok(wait(), 'K: a message from another origin is not read');
      listImg.complete = false; listImg.naturalWidth = 0;
      page.listeners.forEach(f => f({ origin: 'https://o', data: { type: 'mushaf-lab:page', page: 3 } }));
      await later(250); await t.settle();
      assert.ok(wait(), 'SIMPLE1 Z: pages 1 and 2 (list-only) draw an image too: the layer waits for it');
      listImg.complete = true; listImg.naturalWidth = 900;
      await later(250); await t.settle();
      assert.ok(!wait(), 'K: a list page steps the layer away once its image is in');
      await t.back();
      // the layer's own back returns to the lesson
      page.frame = null;
      await t.tap(t.host.querySelector('[data-surah]'));
      await t.tap(wait().querySelector('button[aria-label="common.back"]'));
      assert.equal(t.shown(), 'lesson', 'K: the layer\'s back: the lesson'); assert.ok(!wait()); assert.equal(t.layers.length, 0);
    } finally { await t.close(); }
    const paged = await lessonScene(code, { lab: false, n: 1, page: { listeners: [] } });
    try {
      await paged.tap(paged.host.querySelector('[data-surah]'));
      assert.equal(paged.shown(), 'PagedMushaf'); assert.ok(!paged.host.querySelector('[data-ezw-wait]'), 'K: no layer over the paged reader');
    } finally { await paged.close(); }
    assert(/let ok = Date\.now\(\) - t0 > 12000;/.test(code), 'K: a frame that never answers frees the reader after 12 s');
  });
}
function checkDailyPool(model = top.get('ezZadModel'), list = top.get('EZ_ZAD_NOT_STATEMENTS')) {
  // PATHFILL4 B: the lesson heading and the fragment stay in yahimmak.json and never come as the daily question
  const out = ['l1-q1', 'l9-q2'];
  const box = sandbox(), { env } = box, progress = { done: [] };
  const corpus = JSON.parse(fs.readFileSync(path.join(root, 'yahimmak.json'), 'utf8'));
  Object.assign(env, {
    yahimmakRead: () => progress, readWirdTarget: () => 1, readDailyWird: () => ({ mushaf: {} }),
    readMushafLastPage: () => ({ p: 12 }), readWirdDay: () => ({ pages: [] }),
    dimaReadStore: () => ({}), dimaCivilDate: () => new Date(base), dimaDateKey: () => dateKey(new Date(base)),
    dimaResolveForDate: () => null, dimaLogFor: () => ({ l: 0, q: 0, j: 0 }),
    ezwPrayerNow: () => ({}), ezwSunnahPhase: () => 0, EZW_SUNAN_CLOCK: [], ezwDayNumber: () => 0,
    ezZadDailyVerse: () => ({ surah: 'sample', ayah: 1 }), ezZadClock: () => '', ezZadT: k => k,
    ezNum: String, readAdhkarProgress: () => ({}), adhkarCatDone: () => 0
  });
  vm.runInContext(lift(['ezZadClip']) + '\n' + list + '\n' + model, env);
  const data = { lesson: { lessons: corpus.lessons } }, z = box.now(instant(0, 'asr'));
  const all = corpus.lessons.flatMap(l => l.quiz.map(q => q.id)), asked = new Set();
  for (const id of out) assert(all.includes(id), id + ' stays in yahimmak.json');
  for (const L of corpus.lessons) {
    progress.done = corpus.lessons.filter(x => x.n <= L.n).map(x => x.n);
    const answers = {};
    for (let i = 0; i <= L.quiz.length; i++) {
      const q = env.ezZadModel(z, z.current, data, { days: {}, answers }).quiz;
      if (!q) break;
      assert(L.quiz.includes(q), 'the question comes from the last approved lesson');
      asked.add(q.id); answers[q.id] = true;
    }
    for (const id of out) {
      const named = env.ezZadModel(z, z.current, data, { days: { [z.day]: { quizLesson: L.n, quizId: id } }, answers: {} }).quiz;
      assert(!named || !out.includes(named.id), id + ' named by a stored day is not asked');
    }
  }
  for (const id of out) assert(!asked.has(id), id + ' is never the daily question');
  assert.equal(asked.size, all.length - out.length, 'every other entry still comes');
}
function checkPathStack(code = lift(['EZ_ZAD_SKY_TRACKS', 'ezZadSkyTrack', 'ezZadNewPage', 'ezZadShow', 'ezZadClose', 'ezZadPush', 'ezZadUp', 'ezZadChain', 'ezZadChainPut', 'ezZadEntry']),
  pages = { study: top.get('EzPathRow') + '\n' + top.get('EzZadPathHome') + '\n' + top.get('EzPathStructured') + '\n' + top.get('EzPathSelective'), matn: top.get('EzZadMatn'), recorded: top.get('EzZadRecordings'), local: top.get('EzZadLocalMatn'),
    exam: top.get('EzZadMatnExam'), detail: top.get('EzZadDetail'), host: top.get('EzZadHost'), hook: top.get('useEzZadBackLayer'),
    ret: top.get('ezZadReturn'), native: top.get('ezZadNative'), hostScreen: top.get('ezZadBackHost'), app: source }) {
  // PATHFILL4 C: a Path page opened from another keeps it and takes one entry; the arrow and the back both go one page up
  const env = { pushes: 0, toPath: 0, EZ_ZAD_VIEW: null, EZ_ZAD_HELD: false, ezZadAfterSkyBack: null, EZ_PATH_YEAR: { small: 1, middle: 2, large: 3 }, histDepthRef: { current: 0 }, ezZadNotify() {},
    ezZadToPath() { env.toPath++; }, ezikHistPush() { env.pushes++; return true; } };
  vm.runInNewContext(code + '\nthis.view = () => EZ_ZAD_VIEW; this.held = () => EZ_ZAD_HELD; this.reset = () => { EZ_ZAD_VIEW = null; };', env);
  const at = () => { const v = env.view(); return v ? v.id + (v.year ? ':' + v.year : '') : 'first'; };
  // SIMPLE1 D-G: a track opened from the Path's first page, a text page from the track, its test from the text page
  env.ezZadShow('selective');
  env.ezZadPush('matn', { key: 'T01' }); env.ezZadPush('matnExam', { key: 'T01' });
  assert.equal(env.pushes, 2, 'one entry for each page opened from another');
  const chain = env.ezZadChain();
  assert.deepEqual(js(chain.map(p => p.id)), ['selective', 'matn', 'matnExam'], 'the chain from the first page');
  assert(chain.every(p => !('back' in p)), 'the chain written down holds no links');
  const walk = [];
  for (let i = 0; i < 3; i++) { env.ezZadUp(); walk.push(at()); }
  assert.deepEqual(walk, ['matn', 'selective', 'first'], 'each closer goes one page up, the last to the three cards');
  env.ezZadChainPut(chain, true);
  assert.equal(at(), 'matnExam'); assert.equal(env.held(), true, 'a chain put back takes no new entry');
  env.ezZadUp(); assert.equal(at(), 'matn');
  // JUZ1: the ladder's book and its lesson stand on the road, each with one entry, and a chain of them is put back whole
  env.reset(); env.pushes = 0; env.ezZadShow('structured', { ladder: true }); env.ezZadPush('juzBook', {}); env.ezZadPush('juzLesson', { n: 114 });
  assert.equal(env.pushes, 2); const ladder = env.ezZadChain(); env.reset(); env.ezZadChainPut(ladder, true); assert.equal(at(), 'juzLesson');
  env.ezZadUp(); assert.equal(at(), 'juzBook'); env.ezZadUp(); assert.equal(at(), 'structured'); env.ezZadUp(); assert.equal(at(), 'first');
  // the road is card 1's page: a sheet opened over it is pushed on it, and the road's back returns to the three cards
  env.reset(); env.pushes = 0;
  env.ezZadShow('road'); env.ezZadShow('majlis', { n: 3 });
  assert.deepEqual(js(env.ezZadChain().map(p => p.id)), ['road', 'majlis'], 'a sheet over the road keeps the road under it');
  assert.equal(env.pushes, 1, 'the sheet takes one entry');
  env.ezZadUp(); assert.equal(at(), 'road'); env.ezZadUp(); assert.equal(at(), 'first');
  // a page an older build named lands on its new place
  env.reset(); env.ezZadShow('roads'); assert.equal(env.toPath, 1, 'the fork: the three cards'); assert.equal(at(), 'first');
  env.ezZadShow('method', { level: 'middle' }); assert.equal(at(), 'structured:2', 'the years at a level: that year of the structured track');
  // the pages that open the stack, and the arrows that spend it
  assert(/const openText = \(\) => \{ ezPathKeepScroll\(\); ezZadPush\('matn', \{ key: item\.t \}\); \};/.test(pages.study) && (pages.study.match(/onClick=\{openText\}/g)||[]).length===2, 'a track\'s text row opens the text page on the stack');
  assert(/const open = \(id, o = \{\}\) => ezZadShow\(id, \{ name: v\.name, \.\.\.o \}\);/.test(pages.study), 'the three cards open the first page of a stack');
  assert(!/close=/.test(pages.study), 'the tracks keep the default arrow');
  for (const id of ['localMatn', 'recordedMatn', 'matnExam']) assert(new RegExp("ezZadPush\\('" + id + "',\\{key:item\\.t,doctor:view\\.doctor\\}\\)").test(pages.matn), id + ' opens on the stack with the structured book identity');
  assert(!/close=/.test(pages.recorded) && !/close=/.test(pages.local), 'the recorded sheet and the local reader keep the default arrow');
  assert(/finish=\{\(\)=>ezZadReturn\(\)\}/.test(pages.exam), 'the test returns by the arrow');
  assert(!/close=\{\(\)=>ezZadShow\('matn'/.test(pages.detail), 'no page jumps to the text page past its entry');
  assert(/useEzZadBackLayer\(!!view\);/.test(pages.host) && /const entry = \(\) => \{ ezZadUp\(\); return true; \};/.test(pages.hook) &&
    /if \(EZ_ZAD_HELD\) EZ_ZAD_HELD = false; else ezikHistPush\(\{ layer: true, \.\.\.ezZadEntry\(ezZadChain\(\)\) \}\);/.test(pages.hook), 'the layer closes one page at a time');
  assert(/if \(!ezikGoBack\(\)\) ezZadUp\(\);/.test(pages.ret), 'the arrow without an entry still goes one page up');
  // the library and the forty put the text page back
  assert(/ez110NoteReturn\('home'\);\s*location\.href='\/library\.html/.test(pages.matn), 'the library is left from the entry that already holds the chain');
  assert(/EZ_ZAD_PARKED = chain\.some\(p => p\.id === 'matn' \|\| p\.id === 'road'\)/.test(pages.native) && /ezZadParkHost\(s\);/.test(pages.hostScreen), 'an app section opened on a text page puts it back');
  const restore = pages.app.indexOf('const rec = ezZadTakeChain();'), history = pages.app.indexOf('if (!rooted) ezikHistPush({ screen });');
  assert(restore > history && history > 0, 'the boot restore runs after the screen entry effect');
  assert(/histReplaceRef\.current = true;\s*ezZadChainPut\(rec\.chain, true\);/.test(pages.app.slice(restore, restore + 400)), 'the restored world takes the entry it stands on');
}
// PATHFILL5 A: every Path entry is written, when it is pushed, with the chain of the page it holds and the app's count of
// entries; the Read tap makes no history call between the press and the navigation (a replaceState there let Chrome's back
// button skip the text page's entry); the boot that comes back keeps the record on its entry for the next trip.
function checkEntryChains(code = lift(['EZ_ZAD_SKY_TRACKS', 'ezZadSkyTrack', 'ezZadNewPage', 'ezZadShow', 'ezZadPush', 'ezZadUp', 'ezZadChain', 'ezZadEntry']),
  pages = { matn: top.get('EzZadMatn'), hook: top.get('useEzZadBackLayer'), take: top.get('ezZadTakeChain') }) {
  const env = { EZ_ZAD_VIEW: null, EZ_PATH_YEAR: { small: 1, middle: 2, large: 3 }, histDepthRef: { current: 0 }, states: [], ezZadNotify() {}, ezZadToPath() {},
    ezikHistPush(state) { env.states.push(state); env.histDepthRef.current++; return true; } };
  vm.runInNewContext(code, env);
  env.ezZadShow('selective'); env.ezZadShow('structured', { year: 1 });
  env.ezZadPush('matn', { key: 'T01' }); env.ezZadPush('recordedMatn', { key: 'T01' }); env.ezZadPush('matnExam', { key: 'T01' });
  const names = st => (st && st.ezZadChain ? st.ezZadChain.chain.map(p => p.id + (p.map ? '+map' : '') + (p.key ? ':' + p.key : '')) : null);
  assert.deepEqual(js(env.states.map(names)), [['structured', 'matn:T01'], ['structured', 'matn:T01', 'recordedMatn:T01'], ['structured', 'matn:T01', 'recordedMatn:T01', 'matnExam:T01']],
    'each entry pushed holds the chain of the page it opens');
  assert.deepEqual(env.states.map(st => st.ezZadChain.depth), [1, 2, 3], 'each entry holds the count of entries after its push');
  assert(env.states.every(st => st.layer === true), 'each is still a layer entry');
  assert.deepEqual(js(env.ezZadEntry([])), {}, 'no chain, no record');
  assert(/else ezikHistPush\(\{ layer: true, \.\.\.ezZadEntry\(ezZadChain\(\)\) \}\);/.test(pages.hook), 'the layer\'s first entry holds its page too');
  const book = (pages.matn.match(/const openBook=\(id,seq\)=>\{([^]*?)\};/) || [])[1];
  assert(book && /location\.href='\/library\.html#\/read\/'/.test(book), 'the Read tap leaves for the reader');
  assert(!/history|ezZadNoteChain|ezikHist/.test(book), 'the Read tap makes no history call of its own');
  assert(/window\.history\.state && window\.history\.state\.ezZadChain/.test(pages.take) && !/replaceState|pushState/.test(pages.take), 'the boot reads the record and leaves it on its entry');
  assert(/nav\.type !== 'back_forward'/.test(pages.take), 'a reload still lands as before');
}
// PATHFILL5 B: a refused play() is not a file that cannot load; the could-not-load line and the disabled button come only
// from a source the browser cannot play or the element's own error, and an error after the stored position was applied
// tries once more from the start.
function checkContinue(code = lift(['ezZadPlayFailed']), audio = top.get('EzZadAudio')) {
  const env = {}; vm.runInNewContext(code, env);
  for (const name of ['NotAllowedError', 'AbortError']) assert.equal(env.ezZadPlayFailed({ name }), false, name + ' is not a load failure');
  assert.equal(env.ezZadPlayFailed({ name: 'NotSupportedError' }), true, 'no playable source is a load failure');
  assert.equal(env.ezZadPlayFailed(undefined), false);
  assert(/const play=\(\)=>audio\.current\?\.play\(\)\.catch\(e=>\{if\(ezZadPlayFailed\(e\)\)bad\(true\);\}\);/.test(audio), 'the press asks the decision, it does not fail outright');
  assert(!/\.catch\(\(\)=>bad\(true\)\)/.test(audio), 'no refusal marks the file as unloadable');
  assert(/onError=\{failedLoad\}/.test(audio) && /const failedLoad=e=>\{if\(resumed\.current && !fromStart\.current\)fromTheStart\(e\.currentTarget\);else bad\(true\);\};/.test(audio), 'an error after the stored position tries once from the start');
  assert(/fromStart\.current=true;resumed\.current=false;time\(0\);\s*try\{el\.load\(\);el\.play\(\)/.test(audio), 'from the start: a fresh load, then play');
  assert(/if\(!fromStart\.current && canResume && [^\n]*\{\s*el\.currentTime=Math\.min\(el\.duration,resume\.time\);resumed\.current=true;\s*clearTimeout\(seekWait\.current\);seekWait\.current=setTimeout\(\(\)=>\{if\(resumed\.current && el\.seeking\)fromTheStart\(el\);\},8000\);/.test(audio), 'a seek that finds no data for 8 s goes back to the start, and the retry does not seek again');
  assert(/onSeeked=\{e=>\{if\(resumed\.current\)\{resumed\.current=false;clearTimeout\(seekWait\.current\);\}/.test(audio), 'a reached position ends the fallback');
  assert(/disabled=\{failed\}/.test(audio) && /\{recording && failed && <p role="alert">\{ezT\('lessons\.browseError'\)\}<\/p>\}/.test(audio), 'a true failure still says so');
}
// PATHFILL5 C: every lessons count of the lessons section groups its thousands as the fatwas count does, with the Zad on;
// with it off the count prints as before (DESIGN-CHECK-3 flaw 4: the scholar rows, the series rows, the page line, the
// library world's scholar page).
function checkLessonCounts(code = lift(['ez110PluralCount', 'ez110CountLessons']), app = source) {
  const run = zad => { const env = { EZ_ZAD: zad, EZ_LANG: 'en', ezLangEntry: () => ({ locale: 'en' }), ezT: (k, v) => k + ':' + v.n,
    ezikFatwaNumber: v => 'grouped' + v, ezikBrowseNum: v => 'plain' + v }; vm.runInNewContext(code + '\nthis.count = ez110CountLessons;', env); return env.count(35543); };
  assert.equal(run(true), 'fix.count.lesson.other:grouped35543', 'the Zad on: grouped');
  assert.equal(run(false), 'fix.count.lesson.other:plain35543', 'the Zad off: as before');
  assert.equal(app.split("ezT('lessons.countLessons', { n: EZ_ZAD ? ezikFatwaNumber(row.count) : ezikBrowseNum(row.count) })").length - 1, 2, 'the scholar and series rows');
  assert(app.includes("{ezT('lessons.pageOf', { n: EZ_ZAD ? ezikFatwaNumber(pageNo) : ezikBrowseNum(pageNo), of: EZ_ZAD ? ezikFatwaNumber(pages) : ezikBrowseNum(pages) })}"), 'the page line');
  assert(app.includes("const lsnCount = (n) => (ez110FixLit() ? ez110CountLessons(n) : ezT('lessons.countLessons', { n: EZ_ZAD ? ezikFatwaNumber(n) : ezikBrowseNum(n) }));"), 'the library world\'s scholar page');
  assert(!/ezT\('lessons\.countLessons', \{ n: ezikBrowseNum\(/.test(app), 'no count left ungrouped');
}
// PATHFILL5 H.2: the bar's unselected labels in the light theme read at 4.5:1 or more on the bar, through the worlds' own
// token; the selected tab, the pearl and the dark theme keep theirs (one rule, light only).
function checkBarLabels(css = fs.readFileSync(path.join(root, 'tools/ez110/css/71-zad.css'), 'utf8'), worlds = fs.readFileSync(path.join(root, 'tools/ez110/css/70-worlds.css'), 'utf8')) {
  const rule = 'html[data-ez-worlds][data-ez-zad]:not([data-theme="dark"]) .ezw-tab:not(.is-on):not(.ezw-tab-pearl) .ezw-tab-label {color:var(--ezw-muted);}';
  assert(css.includes(rule), 'the light bar\'s unselected labels take the muted ink');
  // SIMPLE1 N (ADDENDUM-1): the reference's bar is drawn by its own block; outside it, no other Zad rule touches the bar
  const nAt = css.indexOf("/* N (ADDENDUM-1): the reference's bar"), nEnd = css.indexOf('/* A: the empty conversation', nAt);
  assert(nAt > 0 && nEnd > nAt, 'the bar\'s SIMPLE1 N block');
  const nBlock = css.slice(nAt, nEnd);
  assert.equal((css.slice(0, nAt) + css.slice(nEnd)).split('.ezw-tab').length - 1, 3, 'no other Zad rule touches the bar');
  assert(/\.ezw-tab \{[^}]*color:var\(--s1-muted\);/.test(nBlock) && nBlock.includes('.ezw-tab-label {font-size:calc(13px * var(--ez-fs, 1));font-weight:500;color:inherit;}'), 'the reference bar\'s unselected tabs take the muted ink');
  const light = worlds.slice(0, worlds.indexOf('--ezw-off:') + 40);
  const token = name => (light.match(new RegExp('--ezw-' + name + ':\\s*(#[0-9A-Fa-f]{6})')) || [])[1];
  const lum = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  assert(ratio(token('muted'), token('surface')) >= 4.5, 'muted on the bar: ' + ratio(token('muted'), token('surface')).toFixed(2));
  assert(ratio(token('off'), token('surface')) < 4.5, 'the token it replaces was the low one');
  const s1 = name => (css.match(new RegExp('--s1-' + name + ':(#[0-9A-Fa-f]{6})')) || [])[1];
  assert(s1('muted') && s1('surface') && ratio(s1('muted'), s1('surface')) >= 4.5, 'the reference bar\'s muted ink on its surface: ' + (s1('muted') && ratio(s1('muted'), s1('surface')).toFixed(2)));
}
// SIMPLE1 E and F (replace PATHFILL5 N's years and map). The structured track: three years, year one open on entry and the
// chosen year kept while the app is open; under it the nine sciences, numbered, always all nine, in the sheikh's order;
// under each, the texts whose level is the year's (small, middle, large to one, two, three) in the data's order, a science
// with none showing one "added later" row. The selective track: the nine as rows, all closed on entry, one open at a time;
// inside, its texts small then middle then large; a search over every title, Arabic folded (marks, alef and ya forms).
function checkTracks(code = source, structured = top.get('EzPathStructured'), selective = top.get('EzPathSelective'), fold = top.get('ezPathFold'), texts = top.get('ezPathTexts')) {
  const doc = JSON.parse(fs.readFileSync(path.join(root, 'path-mutun-fill-1.json'), 'utf8'));
  const lit = name => { const m = code.match(new RegExp('\\nconst ' + name + ' = ([^\\n]*);\\n')); assert(m, name); return vm.runInNewContext('(' + m[1] + ')'); };
  const SC = lit('EZ_PATH_SCIENCES'), YEAR = lit('EZ_PATH_YEAR');
  assert.deepEqual(js(SC.map(s => s.n)), [1, 2, 3, 4, 5, 6, 7, 8, 9], 'nine sciences, numbered 1 to 9');
  const keys = js(SC.flatMap(s => s.keys));
  assert.deepEqual([...keys].sort(), doc.sciences.map(s => s.key).sort(), 'every science of the data under exactly one of the nine');
  assert.deepEqual(js(YEAR), { small: 1, middle: 2, large: 3 }, 'a text\'s year is its level\'s');
  const env = { doc }; vm.runInNewContext(texts + '\nthis.f = ezPathTexts;', env);
  for (const y of [1, 2, 3]) {
    const got = js(SC.flatMap(sc => env.f(doc, sc).filter(t => YEAR[t.level] === y).map(t => t.t)));
    const want = doc.sciences.flatMap(sc => sc.texts.filter(t => YEAR[t.level] === y).map(t => t.t));
    assert.deepEqual([...got].sort(), [...want].sort(), 'year ' + y + ': every text of its level, once');
  }
  assert.deepEqual(js(env.f(doc, SC.find(s => s.keys.includes('hadith'))).map(t => t.sci).filter((v, i, a) => a.indexOf(v) === i)), ['hadith', 'mustalah'], 'hadith holds the texts of both its keys');
  assert(code.includes('let EZ_PATH_YEAR_KEPT = 1;') && structured.includes('const [year, setYear] = useState(view.year || EZ_PATH_YEAR_KEPT);') && structured.includes('const pick = y => { EZ_PATH_YEAR_KEPT = y;'), 'year one on entry; the chosen year kept while the app is open');
  assert(structured.includes('[1, 2, 3].map(y => <button key={y} type="button" role="tab" aria-selected={y === year} data-path-year={y} onClick={() => pick(y)}>'), 'three year tabs');
  assert(structured.includes('EZ_PATH_SCIENCES.map(sc => {') && structured.includes('const texts = ezPathTexts(doc, sc).filter(t => EZ_PATH_YEAR[t.level] === year);'), 'all nine, each with its texts of the chosen year');
  assert(structured.includes('<div className="ez-path-row is-later" data-state="none">'), 'a science with none: one added-later row');
  assert(selective.includes('const [open, setOpen] = useState(view.open || 0)') && selective.includes('const toggle = n => { const to = open === n ? 0 : n;'), 'all closed on entry; one open at a time');
  assert(selective.includes('const sorted = texts => EZ_PATH_LEVELS.flatMap(l => texts.filter(t => t.level === l));') && code.includes("const EZ_PATH_LEVELS = ['small', 'middle', 'large'];"), 'small, then middle, then large');
  assert(selective.includes('.filter(t => ezPathFold(t.ar).includes(want))') && selective.includes('<p className="ez-path-none" role="status">'), 'the search over every title, and its no-result line');
  const fenv = {}; vm.runInNewContext(fold + '\nthis.f = ezPathFold;', fenv);
  assert.equal(fenv.f('\u0623\u064e\u062d\u0652\u0645\u064e\u062f'), fenv.f('\u0627\u062d\u0645\u062f'), 'marks dropped, the hamza alef folded');
  assert.equal(fenv.f('\u0625\u0644\u0649'), fenv.f('\u0627\u0644\u064a'), 'the lower alef and the alef maqsura folded');
  assert.equal(fenv.f('\u0622\u062e\u0631'), fenv.f('\u0627\u062e\u0631'), 'the madda alef folded');
}
function checkDarkBlock(css = fs.readFileSync(path.join(root, 'tools/ez110/css/71-zad.css'), 'utf8')) {
  // PATHFILL4 D: the dark theme reaches the Zad surfaces through the worlds' own tokens, and only in the dark theme
  const at = css.indexOf('/* PATHFILL4 D:');
  assert(at > 0, 'the dark block is present');
  const rules = [...css.slice(at).replace(/\/\*[^]*?\*\//g, '').matchAll(/([^{}]+)\{([^}]*)\}/g)];
  assert(rules.length >= 25, 'the dark block holds its rules');
  for (const [, sel, body] of rules) {
    const head = sel.trim();
    assert(head.startsWith('html[data-ez-worlds][data-ez-zad][data-theme="dark"]'), 'gated on the dark theme: ' + head.slice(0, 60));
    assert(!/#[0-9a-f]{3,8}\b|rgba?\(/i.test(body), 'no colour of its own: ' + head.slice(0, 60));
    for (const v of body.match(/var\(--[a-z-]+\)/g) || []) assert(/^var\(--ezw-/.test(v), 'only the worlds tokens: ' + v);
    if (/\.ez-zad-page/.test(head)) assert(/\.ez-zad-page:not\(\.is-night \*\)|is-sheet \.ez-zad-page/.test(head), 'the night pages keep their drawing: ' + head.slice(0, 60));
  }
}
function checkLocalPageLine(reader = top.get('EzZadLocalMatn'), name = top.get('ezZadPageName')) {
  // PATHFILL4 E: the book's card once, on the first page; a page named by its print, the sequence shown as progress
  assert(/\{index===0 && <div lang="ar" dir="rtl" className="ez-zad-matn-source">/.test(reader), 'the card shows on the first page only');
  assert(/<label>\{ezT\('ezw\.tour\.counter',\{n:ezNum\(index\+1\),total:ezNum\(data\.pages\.length\)\}\)\}/.test(reader), 'the place in the sequence as progress');
  assert(/<option key=\{p\.seq\} value=\{i\}>\{ezZadPageName\(p,data\.pages\.length\)\}<\/option>/.test(reader), 'the pages by their names');
  const env = { ezT: (k, v) => k + JSON.stringify(v), ezNum: String };
  vm.runInNewContext(name, env);
  assert.equal(env.ezZadPageName({ seq: 3, printed_page: 4 }, 192), 'yahimmak.page{"n":"4"}', 'a printed page is named by its print');
  assert.equal(env.ezZadPageName({ seq: 1, printed_page: null }, 192), 'ezw.tour.counter{"n":"1","total":"192"}', 'a page the print does not number, by its place');
  const hashes = { T09: '55f277a7fb9b71e0ce4202fc35768378d5a9f14cb96a407575791fbd9b8fa11f', T11: 'cdf8fb3854e313b5f7c01744de50c0d334716a48a0947fb1fc8e5816c07c8510', T17: '87f9cef22d227cadcf2f33ded8a25a5303775d87b11293fc75558d2ae3107ec4' };
  for (const [t, h] of Object.entries(hashes)) assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(root, 'path-data/matn', t + '.json'))).digest('hex'), h, t + ' keeps its text');
}
function checkAuthorsShort(table = top.get('EZ_ZAD_AUTHOR_SHORT'), author = top.get('ezZadAuthor'), page = top.get('EzZadMatn')) {
  // PATHFILL4 G, PATHFILL5 J: the lead's short author lines (path-authors-short-v2.json, sha256 of its sorted authors ddaa88f3...) on the
  // text page; the local reader keeps the source's card. SIMPLE1: the shelf left (the tracks' rows carry the title and
  // the level), and with it the shelf card's author line and its clamps.
  const t = JSON.parse(table.replace(/^const EZ_ZAD_AUTHOR_SHORT = /, '').replace(/;$/, ''));
  const sorted = JSON.stringify(Object.fromEntries(Object.keys(t).sort().map(k => [k, t[k]])));
  assert.equal(require('node:crypto').createHash('sha256').update(sorted).digest('hex'), 'ddaa88f3b5eb8b7c48e6199e387ee8e3dc64f2c37aac1ea0c69cf4664ffbb9ec', 'the lead\'s short forms (v2), unchanged');
  assert.deepEqual(Object.keys(t).sort(), ['T09', 'T11', 'T17', 'T24'], 'the three lines and T24\'s');
  const showAuthor=vm.runInNewContext(author+'\nezZadAuthor', {EZ_ZAD_AUTHOR_SHORT:t});
  assert.equal(showAuthor({t:'T09'},{author:'catalog'}),t.T09);
  assert.equal(showAuthor({t:'T08'},{author:'catalog'}),'catalog');
  assert.equal(showAuthor({t:'T09',doctorBook:{author:'deck'}},{author:'catalog'}),'deck');
  assert.equal(showAuthor({t:'D02',doctorBook:{}},{author:'catalog'}),undefined);
  assert(page.includes('{ezZadAuthor(item,matn) && <p className="ez-path-author" dir="rtl" lang="ar">{ezZadAuthor(item,matn)}</p>}'), 'the text page');
  assert(top.get('EzZadLocalMatn').includes('{data.source.card_lines.map((line,i)=><div key={i}>{line.label}{line.value}</div>)}'), 'the reader keeps the source\'s card');
}
function checkSmallPoints(code = source, back = top.get('ezZadBackLabel'), tour = top.get('ezZadTourTitle'), tafsir = top.get('ezZadTafsirShown')) {
  // PATHFILL4 H: (1) the new design's countdown in the prayer page's format; (2) the lessons' total grouped as the
  // fatwas'; (3) the wird card's and the masbaha's back arrow names where it goes; (4) the tour's menu and info symbols
  // drawn, not typed; (7) the verse's explanation without its own number in front. (8) is checkRecordedCredit.
  assert(code.includes('<bdi dir="ltr" aria-hidden="true">{EZ_ZAD ? prayerCountdownUi(P.remainingMs) : prayerDigits(ez110Countdown(P.remainingMs))}</bdi>'), '1: the countdown format');
  assert(code.includes('function ez110PluralCount(kind, n, num = ezikBrowseNum) {') && code.includes("return ezT('fix.count.' + kind + '.' + form, { n: num(v) });") &&
    code.includes("ez110CountForLevel(level, total, EZ_ZAD ? ezikFatwaNumber : undefined) : ezT('lessons.countLessons', { n: EZ_ZAD ? ezikFatwaNumber(total) : ezikBrowseNum(total) })"), '2: the lessons count grouped');
  assert(code.includes('backLabel={ezZadBackLabel(DW_SEC_BACK)}') && code.includes("backLabel={ezZadBackLabel(ezT('tasbih.back'))}"), '3: both sections ask for their label');
  assert(code.includes("backLabel={ezZadBackLabel(ezT('calc.back'))}"), '3 (PATHFILL5 K): the calculator asks by the same rule');
  const env = { EZ_WORLDS: true, EZ_ZAD: true, EZ_ZAD_BACK: null, EZW_WORLD: 'day', ezZadT: k => 'zad.' + k, ezT: k => k };
  vm.runInNewContext(back + '\nthis.f = ezZadBackLabel;', env);
  assert.equal(env.f('own'), 'ez110.nav.menu', '3 (SIMPLE1 P): from the main page, the page\'s name');
  env.EZ_ZAD_BACK = { from: 'chat' }; assert.equal(env.f('own'), 'zad.backChat', '3: from the chat, the chat');
  env.EZ_ZAD_BACK = null; env.EZW_WORLD = 'path'; assert.equal(env.f('own'), 'own', '3: elsewhere its own label');
  env.EZ_ZAD = false; env.EZW_WORLD = 'day'; assert.equal(env.f('own'), 'own', '3: switch off, unchanged');
  // PATHFILL4 J: one switch read in the tour (the worlds-bar guard counts it as a Zad seam); the heading is built in the block
  assert(code.includes('{EZ_WORLDS && EZ_ZAD ? ezZadTourHead(ezT(titleKey)) : <h2 id="ez-tour-title">{ezT(titleKey)}</h2>}<p id="ez-tour-text">{ezT(textKey)}</p>'), '4: the tour title, plain with a switch off');
  assert(/<h2 id="ez-tour-title" \{\.\.\.\(\/\[\\u2261\\u24d8\]\/\.test\(text\) \? \{ 'aria-label': text \} : null\)\}>\{ezZadTourTitle\(text\)\}<\/h2>/.test(top.get('ezZadTourHead') || ''), '4: the drawn title keeps the whole title as its name');
  const parts = vm.runInNewContext('(' + tour.replace(/<svg[\s\S]*?<\/svg>/, "'ICON'") + ')')('The \u24d8 button');
  assert(Array.isArray(parts) && parts.join('|') === 'The|ICON|button', '4: the symbol becomes the icon, the words stay');
  assert.equal(vm.runInNewContext('(' + tour.replace(/<svg[\s\S]*?<\/svg>/, "'ICON'") + ')')('Daily worship'), 'Daily worship', '4: other titles as they are');
  const shown = vm.runInNewContext('(' + tafsir.replace(/^function ezZadTafsirShown/, 'function') + ')');
  assert.equal(shown({ ayah: 3, tafsir_text: '3 - text' }), 'text', '7: the verse\'s own number goes');
  assert.equal(shown({ ayah: 4, tafsir_text: '3 - text' }), '3 - text', '7: another number stays');
  assert(code.includes('<p style={s.asmaaPara}>{EZ_ZAD ? ezZadTafsirShown(rec) : rec.tafsir_text}</p>'), '7: display only');
  const daily = JSON.parse(fs.readFileSync(path.join(root, 'daily-tafsir.json'), 'utf8')).verses;
  assert(daily.length === 29 && daily.every(v => /^\d+ - /.test(v.tafsir_text)), '7: the data keeps its numbers');
}
// SIMPLE1 P (ADDENDUM-2 section 2): the main page opens on its sections grid, under the header, with no heading over it;
// the grid's accessible name is the page's own (live's ez110.nav.menu, which is also the page's title); the gap from the
// header to the grid equals the gap from the grid to the card after it (the day page's flex gap against the body's flex
// gap plus the grid's end margin, read from the stylesheets); the day body's lean fix stands.
function checkMainGrid(day = top.get('EzZadDay'), zcss = fs.readFileSync(path.join(root, 'tools/ez110/css/71-zad.css'), 'utf8'), wcss = fs.readFileSync(path.join(root, 'tools/ez110/css/70-worlds.css'), 'utf8')) {
  assert(day.includes('<div className="ez-zad-page ez-zad-daybody"><div className="ez-zad-tiles" role="group" aria-label={ezT(\'ez110.nav.menu\')} ref={tilesRef}>'), 'P: the grid is the day body\'s first child, named by the page\'s name');
  assert(!/<h[1-6][ >]/.test(day) && !day.includes("ezZadT('sections')") && !day.includes("'ez110.sections'"), 'P: no heading over the grid (zad.sections is not drawn)');
  assert(day.includes("<b>{ezT('ez110.nav.menu')}</b>") && !day.includes("ezT('ezw.w.day')"), 'P: the page\'s title is live\'s name');
  const grid = day.indexOf('className="ez-zad-tiles"'), card = day.indexOf('ez-zad-timeline');
  assert(grid > 0 && card > grid, 'P: the grid before the timeline card');
  const num = (re, text, what) => { const m = text.match(re); assert(m, 'P: ' + what + ' not found'); return parseFloat(m[1]); };
  const dayGap = num(/html\[data-ez-worlds\] \.ezw-day \{[^}]*\bgap: (\d+(?:\.\d+)?)px/, wcss, 'the day page\'s gap');
  const pageGap = num(/html\[data-ez-zad\] \.ez-zad-page \{[^}]*;gap:(\d+(?:\.\d+)?)px/, zcss, 'the body\'s gap');
  const tilesEnd = num(/\.ezw-day > \.ez-zad-daybody > \.ez-zad-tiles \{margin-block-end:(\d+(?:\.\d+)?)px;/, zcss, 'the grid\'s end margin');
  assert(/\.ezw-day > \.ez-zad-daybody \{margin-block:0;padding-top:0;\}/.test(zcss), 'P: the body adds nothing above the grid');
  assert.equal(dayGap, pageGap + tilesEnd, 'P: the header-to-grid gap equals the grid-to-card gap');
  assert(zcss.includes('html[data-ez-worlds][data-ez-zad] .ez-zad-daybody {width:auto;}'), 'P: the lean fix (the body follows the room between its margins)');
}

// ---- SIMPLE1 ADDENDUM-1 D and R: the Path's first page; light means finished and nothing else ----
function checkPathHome(home = top.get('EzZadPathHome'), done = top.get('ezPathTextDone'), station = top.get('ezPathStationDone'), sci = top.get('ezPathSciDone'),
  road = top.get('EzZadRoad'), exam = top.get('EzZadMatnExam'), catchUp = top.get('ezZadExamCatchUp'), passed = top.get('ezPathPassed'), css = fs.readFileSync(path.join(root, 'tools/ez110/css/71-zad.css'), 'utf8')) {
  // D: one page -- the lead, the start point, three road cards in order, card 1's chips the stations, card 2's the nine
  // sciences, card 3 the search and no chips; no year chips and no note line; nothing locked
  assert(home.includes("ezT('path.home.lead')") && home.includes("ezT('path.home.start')"), 'D1: the lead and the start point');
  const cards = [...home.matchAll(/\{ n: (\d), id: '(\w+)'/g)].map(m => m[1] + m[2]);
  assert.deepEqual(cards, ['1road', '2structured', '3selective'], 'D2: three road cards, in order');
  assert(/chips: stations,/.test(home) && /const stations = P\.stations\.map\(/.test(home), 'D3: card 1 chips are the road\'s stations');
  assert(/chips: sciences,/.test(home) && /const sciences = EZ_PATH_SCIENCES\.map\(/.test(home), 'D3: card 2 chips are the nine sciences');
  const third = home.slice(home.indexOf("{ n: 3, id: 'selective'"), home.indexOf('];', home.indexOf("{ n: 3, id: 'selective'")));
  assert(third.includes('search: true') && !third.includes('chips:'), 'D3: card 3 has the search and no chips');
  assert(!/path\.home\.note|card2\.chip|path\.text\.chip\.year|disabled|ezZadUnlocked|locked/.test(home), 'D4: no year chips, no note, nothing locked');
  assert(/className=\{'ez-path-chip' \+ \(ch\.lit \? ' is-lit' : ''\)\}/.test(home) && home.includes('<EzPathLamp lit={ch.lit} />'), 'D5: a chip\'s one lamp, lit by its section');
  assert(/!ready \? <p className="ez-path-wait"/.test(home), 'J: the cards are drawn once their data is in');
  // R: what finished is, run on a fixture (ADDENDUM-2)
  const run = (code, name, extra = {}) => vm.runInNewContext(passed + '\n' + code + '\n' + name, { ezZadRead: () => ({}), ...extra });
  const textDone = run(done, 'ezPathTextDone'), both = { exams: { sets: { T1: {} } }, recordings: { series: { T1: { lessons: [{ n: 1 }, { n: 2 }] } } } };
  const noTest = { exams: { sets: {} }, recordings: { series: { T1: { lessons: [{ n: 1 }, { n: 2 }] } } } }, neither = { exams: { sets: {} }, recordings: { series: {} } };
  const rec = m => ({ matn: { T1: m } }), sc = (correct, total) => rec({ lastScore: { correct, total } });
  assert.equal(textDone({ t: 'T1' }, both, sc(8, 10)), true, 'R1: 8 of 10 is the mark');
  assert.equal(textDone({ t: 'T1' }, both, sc(7, 10)), false, 'R1: 7 of 10 is not');
  assert.equal(textDone({ t: 'T1' }, both, sc(4, 5)), true, 'R1: 4 of 5 is 80 percent');
  assert.equal(textDone({ t: 'T1' }, both, sc(12, 15)), true, 'R1: 12 of 15 is 80 percent (no rounding past it)');
  assert.equal(textDone({ t: 'T1' }, both, sc(4, 6)), false, 'R1: 4 of 6 is under 80 percent');
  assert.equal(textDone({ t: 'T1' }, both, rec({ exam: true, lastScore: { correct: 3, total: 10 } })), true, 'R1: the marker stands over a later lower score');
  assert.equal(textDone({ t: 'T1' }, both, rec({ heard: { 1: true, 2: true } })), false, 'R1: with a test, the test decides (heard is not enough)');
  assert.equal(textDone({ t: 'T1' }, noTest, rec({ heard: { 1: true, 2: true } })), true, 'R2: no test: every recorded lesson heard');
  assert.equal(textDone({ t: 'T1' }, noTest, rec({ heard: { 1: true }, recording: { n: 2, time: 100 } })), false, 'R2: one lesson not heard, or only opened');
  assert.equal(textDone({ t: 'T1' }, neither, rec({ exam: true, heard: { 1: true } })), false, 'R2: a text with neither cannot be finished');
  assert.equal(textDone({ t: 'T1' }, both, rec({})), false, 'R5: opening lights nothing');
  assert.equal(textDone({ t: 'T1' }, {}, sc(10, 10)), false, 'R5: nothing is lit before the tests are loaded');
  const stDone = run(station, 'ezPathStationDone');
  assert.equal(stDone({ lessons: [1, 2] }, [1, 2, 3]), true, 'R3: a station with all its lessons approved');
  assert.equal(stDone({ lessons: [1, 2] }, [1]), false, 'R3: one lesson left');
  assert.equal(stDone({ lessons: [] }, [1]), false, 'R3: an empty station is not finished');
  const sciDone = run(sci, 'ezPathSciDone', { ezPathTexts: (doc, sc) => sc.texts, ezPathFinishable: t => t.can, ezPathTextDone: t => t.done });
  assert.equal(sciDone({ texts: [{ can: false, done: false }] }, {}, {}, {}), false, 'R4: a science with no finishable text is not finished');
  assert.equal(sciDone({ texts: [{ can: true, done: true }, { can: true, done: false }] }, {}, {}, {}), false, 'R4: one finishable text left');
  assert.equal(sciDone({ texts: [{ can: true, done: true }, { can: false, done: false }] }, {}, {}, {}), true, 'R4: every finishable text finished; one that cannot be holds nothing back');
  // R: the marker -- an attempt at the mark writes it through the app's own writer, once, after the score; old scores are caught up
  const marks = [], shelf = { A: { lastScore: { correct: 8, total: 10 } }, B: { lastScore: { correct: 7, total: 10 } }, C: { exam: true, lastScore: { correct: 9, total: 10 } } };
  vm.runInNewContext(passed + '\n' + catchUp + '\nezZadExamCatchUp();', { ezZadRead: () => ({ matn: shelf }), ezZadMatnMark: (t, k) => marks.push(t + ':' + k) });
  assert.deepEqual(marks, ['A:exam'], 'R7: a stored score at the mark is caught up once; under it, or marked already, is left');
  assert(/ezZadWriteProfile\(profile=>\{[\s\S]*slot\.lastScore=\{correct,total\};\n  \}\);\n[^\n]*\n    if\(ezPathPassed\(\{correct,total\}\) && ezZadRead\(\)\.matn\?\.\[item\.t\]\?\.exam!==true\)ezZadMatnMark\(item\.t,'exam'\);\};/.test(exam), 'R7: an attempt at the mark writes the marker after the score, once');
  assert(!/\.exam\s*=\s*(false|undefined|null)|delete [^;]*\.exam|exam:\s*false/.test(exam + catchUp), 'R7: the marker is never cleared');
  assert(/if \(EZ_WORLDS && EZ_ZAD\) \{ try \{ ezZadExamCatchUp\(\); \} catch \(e\) \{\} \}/.test(source), 'R7: the catch-up runs at load, with both switches on');
  // R: the night road -- a gate lights only for a finished station; the next lamp keeps no ring
  assert(road.includes("const done=ezPathStationDone(item.station,approved)") && road.includes("className={'ez-zad-gate'+(done?' is-lit':'')}") && !road.includes('entered'), 'R6: the road\'s gate lights only for a finished station');
  assert(/html\[data-ez-worlds\]\[data-ez-zad\] \.ez-zad-lamp\.is-next \{outline:0;\}/.test(css), 'R6: the next lamp has no gold ring');
  // R: the text rows' commentary and test chips are availability, never gold
  assert(/\.ez-zad-page \.ez-path-chips\.is-row i\.is-on \{background:var\(--s1-lit-bg\);color:var\(--s1-lit\);\}/.test(css) && !/\.ez-path-chips\.is-row i\.is-on \{[^}]*gold/.test(css), 'R8: availability chips are not gold');
}

// JUZ1: the ladder (23 books in the deck's order, one open) and its first book (the shown words are the lesson file's words,
// a verse is the mushaf's own text, nothing a machine heard is in the app). The fixture is one published lesson file, byte for
// byte; with JUZ1_DATA=<folder> the same checks run over every lesson file in that folder.
const JUZ_LESSON_KEYS = ['audio','dur','key','n','record','section','text','untold','untoldAt','v'], JUZ_TEXT_KEYS = ['e','gaps','k','notes','para','parts','point','s','verses','w'];
function checkLadder(data = JSON.parse(fs.readFileSync(path.join(root, 'path-data/ladder.json'), 'utf8')), road = top.get('EzZadSkyLadder'), put = lift(['EZ_ZAD_SKY_TRACKS', 'ezZadSkyTrack', 'ezZadNewPage', 'ezZadChainPut'])) {
  assert.equal(data.base, 'https://lib.ezik.app/audio/path/juz-amma/v1/', 'the recordings\' address stands in this file');
  assert.equal(data.texts, 'https://lib.ezik.app/audio/path/juz-amma/v4/', 'and the address of the lesson files\' present edition');
  assert(!/lib\.ezik\.app/.test(source), 'and never in app.jsx');
  assert.deepEqual(data.books.map(b => b.n), Array.from({ length: 23 }, (_, i) => i + 1), 'twenty-three books, in order');
  assert.equal(createHash('sha256').update(JSON.stringify(data.books.map(b => [b.n, b.stage, b.title, b.author ?? null]))).digest('hex'), 'c67f1a57be2a60d81f5de0be22b6625f10ac2f7c39129929fc2c6bfd96e43424', 'the deck\'s titles, authors and stages, letter by letter');
  assert.deepEqual(data.books.filter(b => b.open).map(b => b.n), [1], 'one book is open');
  assert.deepEqual([1, 2, 3].map(s => data.books.filter(b => b.stage === s).length), [6, 8, 9], 'the three stages');
  assert.deepEqual(data.lessons.map(L => L.n), Array.from({ length: 37 }, (_, i) => 78 + i), 'the thirty-seven surahs, in the mushaf\'s order');
  assert(data.lessons.every(L => L.seconds > 60), 'each with its length');
  assert.deepEqual(data.lessons.filter(L => !L.text).map(L => L.n), [93], 'one lesson without a transcript');
  assert.equal((road.match(/ezZad(?:Push|Show|Close)\(|location|https?:/g) || []).length, 1, 'the ladder opens one place');
  assert(/if \(book\.open\) ezZadPush\('juzBook', \{\}\); else tell\(/.test(road), 'and only for the open book; another tells its name');
  const env = { EZ_ZAD_VIEW: null, EZ_ZAD_HELD: false, EZ_PATH_YEAR: { small: 1, middle: 2, large: 3 }, ezZadNotify() {} };
  vm.runInNewContext(put + '\nthis.view = () => EZ_ZAD_VIEW;', env);
  for (const old of [{ year: 2 }, { science: 'fiqh' }, {}]) {
    env.ezZadChainPut([{ id: 'structured', name: 'r', ...old }, { id: 'matn', key: 'T01' }], true);
    assert.deepEqual(js(env.view()), { id: 'structured', name: 'r', ladder: true }, 'a stored view of the earlier plan opens the ladder at its top');
  }
}
function juzLessonFiles(dir = process.env.JUZ1_DATA) {
  const files = dir ? fs.readdirSync(dir).filter(f => /^\d{3}\.lesson\.json$/.test(f)).map(f => path.join(dir, f)) : ['114', '084-part', '082-part'].map(x => path.join(root, 'guards/fixtures-juz1-' + x + '.lesson.json'));
  assert.equal(files.length, dir ? 37 : 3, 'the lesson files');
  return files.map(f => JSON.parse(fs.readFileSync(f, 'utf8')));
}
function checkJuzWords(code = lift(['ezJuzWord', 'ezJuzNumber', 'ezJuzFlow']), lessons = juzLessonFiles()) {
  const quran = JSON.parse(fs.readFileSync(path.join(root, 'quran-uthmani.json'), 'utf8')), env = {};
  vm.runInNewContext(code + '\nthis.flow = ezJuzFlow; this.word = ezJuzWord; this.number = ezJuzNumber;', env);
  let words = 0;
  for (const d of lessons) {
    assert(Object.keys(d).every(k => JUZ_LESSON_KEYS.includes(k)), 'a lesson file holds nothing but the published lesson: ' + Object.keys(d));
    if (!d.text) { assert.equal(d.n, 93); continue; }
    const t = d.text, inVerse = new Set(), at = d.n + ' ';
    assert.deepEqual(Object.keys(t).sort(), JUZ_TEXT_KEYS, at + 'the text\'s keys');
    assert([t.k, t.s, t.e].every(a => a.length === t.w.length), at + 'one kind and one time for each word');
    for (const v of t.verses) {
      const ayahs = []; for (let a = v.a; a <= v.b; a++) { assert(quran[v.s + ':' + a], at + 'the verse exists'); ayahs.push(quran[v.s + ':' + a].split(/\s+/).filter(x => x !== '\u06de').join(' ')); }
      assert((' ' + ayahs.join(' ') + ' ').includes(' ' + v.text + ' '), at + 'a verse is the mushaf\'s own text: ' + [v.s, v.a, v.b]);
      for (let i = v.from; i <= v.to; i++) inVerse.add(i);
    }
    const { rows, at: lit } = js(env.flow(t, d.untoldAt)), flat = rows.filter(r => r.untold === undefined).flatMap(r => r);
    assert.deepEqual(rows.filter(r => r.untold !== undefined).map(r => r.untold), (d.untold || []).map((_, i) => i), at + 'one card for each span without a transcript');
    assert.deepEqual(flat.filter(x => x.note !== undefined).map(x => x.note).sort((a, b) => a - b), t.notes.map((_, i) => i), at + 'each note once');
    const shown = flat.filter(x => x.note === undefined), plain = shown.filter(x => !inVerse.has(x.i)), text = i => (t.k[i] === 'q' && env.number(t.w[i])) || t.w[i];
    assert.deepEqual(plain.map(x => [x.i, x.t]), t.w.map((_, i) => i).filter(i => !inVerse.has(i)).map(i => [i, text(i)]), at + 'every word outside a verse is shown once, in its place, as published');
    const drawn = shown.filter(x => inVerse.has(x.i) && x.c === 'q').map(x => x.t).join(' ');
    assert.equal(drawn, t.verses.map(v => v.text.split(/\s+/).filter(Boolean).join(' ')).join(' '), at + 'every verse is shown whole, in the mushaf\'s words');
    assert.deepEqual(shown.filter(x => inVerse.has(x.i) && x.c === 'vn').map(x => x.t), t.w.map((_, i) => i).filter(i => inVerse.has(i) && env.number(t.w[i])).map(i => env.number(t.w[i])), at + 'and its numbers');
    const byId = new Map(shown.map(x => [x.id, x]));
    t.s.forEach((s, i) => { if (s === null) return; words++; const x = byId.get(lit[i]); assert(x, at + 'a word with a time lights something'); if (!inVerse.has(i)) assert.equal(x.i, i, at + 'its own word'); });
    let last = 0; t.s.forEach((s, i) => { if (s === null) return; assert(s >= last && t.e[i] >= s, at + 'times never go back'); last = s; assert(!(d.untold || []).some(([a, b]) => s >= a && s < b), at + 'no word is lit where there is no transcript'); });
    const own = []; for (let a = 1; quran[d.n + ':' + a]; a++) own.push(...quran[d.n + ':' + a].split(/\s+/).filter(env.word));
    assert(t.point.every(([i, w]) => own[w] !== undefined && t.s[i] !== null), at + 'a word lit above is a word of the surah');
  }
  return words;
}
function checkJuzPage(lesson = top.get('EzZadJuzLesson'), text = top.get('EzJuzText'), detail = top.get('EzZadDetail'), all = source) {
  assert(/fetch\(texts\+String\(n\)\.padStart\(3,'0'\)\+'\.lesson\.json'/.test(lesson) && /<audio ref=\{audio\} src=\{base\+data\.audio\.file\}/.test(lesson), 'the lesson asks for its file and its recording, each at its own address');
  assert(/base=\{data\.ladder\?\.base\} texts=\{data\.ladder\?\.texts\}/.test(detail), 'both addresses are the ladder\'s');
  assert.equal(all.split('.lesson.json').length - 1, 1, 'and by nothing else');
  assert(!/\bdoubts?\b|\.heard_text|\bsecond\b|\bwhisper\b/i.test(lesson + text), 'the page reads nothing a machine heard');
  assert(!fs.readdirSync(path.join(root, 'path-data')).some(f => /doubt|sweep|juz/i.test(f)), 'and no such file is in the app');
  assert(/text\?<div dir="rtl" lang="ar" data-ez-keep=""><EzJuzText flow=\{flow\}\/><\/div>:<p className="ez-juz-none">\{ezJuzT\('noText'\)\}<\/p>/.test(lesson), 'a lesson without a transcript says so');
  assert(/ref=\{surah\} dir="rtl" lang="ar" data-ez-keep=""/.test(lesson) && /<p dir="rtl" lang="ar" data-ez-keep="" className="ez-juz-note">/.test(lesson), 'the surah and the notes are kept from the page translator');
  assert(/<EzJuzSurah verses=\{verses\}\/>/.test(lesson) && /out\.push\(quran\[n\+':'\+a\]\)/.test(lesson), 'the surah above is the mushaf\'s text');
  assert(/href=\{ezJuzSource\(data\)\}/.test(lesson) && /'ar\/voice_library\/'/.test(top.get('ezJuzSource')) && /ezJuzT\('about'\)/.test(lesson), 'the source is named');
  assert(/requestAnimationFrame\(tick\)/.test(lesson) && /x-text\.e\[token\]>120\) token = -1/.test(lesson), 'the word follows the recording\'s clock and goes out after 1.2 s');
  assert(/if \(at!==null\) goTo\(at\/100\)/.test(lesson), 'a word without a time does nothing');
  assert(/view\.id==='juzLesson'/.test(detail) && /view\.id==='juzBook'/.test(detail), 'both pages are the Path\'s own');
  const buttons = [...lesson.matchAll(/ezJuzT\('(speed|back15|forward15|parts)'\)\}|(data-juz-play)=/g)].map(m => m[1] || m[2]);
  assert.deepEqual(buttons, ['speed', 'back15', 'data-juz-play', 'forward15', 'parts'], 'time runs to the left: from the right, back 15 stands before play and forward 15 after it');
  assert(/<div className="ez-juz-controls" dir="rtl">/.test(lesson) && /<div className="ez-juz-bar" dir="rtl">/.test(lesson), 'and it runs so in every language');
  assert(/\{count>0 && <p data-juz-heard="">/.test(top.get('EzZadJuzBook')), 'the heard line appears with the first heard lesson');
  const css = fs.readFileSync(path.join(root, 'tools/ez110/css/71-zad.css'), 'utf8');
  assert(/\.ez-juz-lesson i\.is-on::before \{[^}]*z-index:-1;[^}]*background:#FFD84D;\}/.test(css) && /\.ez-juz-mushaf i\.is-on::before,html\[data-ez-zad\] \.ez-juz-talk i\.q\.is-on::before \{inset-block:\.466em -\.268em;\}/.test(css), 'the light is a layer under the text and takes the mushaf word\'s full height');
}
// ADDENDUM-2 A: which words the mushaf's text may stand for, and which verse a phrase the surah says more than once lights.
// Read here from the shown words alone, not from the maker's notes: every last vowel is compared, every place is looked up again.
const JUZ_LETTER = /[\u0621-\u064a\u0671-\u06d3]/;
const juzBones = w => w.replace(/[^\u0621-\u064a]/g, '').replace(/\u0629/g, '\u062a').replace(/[\u0621-\u0627\u0648-\u064a\u0640]/g, '').replace(/\u0644\u0644/g, '\u0644');
function juzEnd(w) {
  const m = /([\u0621-\u064a\u0671])([^\u0621-\u064a\u0671]*)$/.exec(w); if (!m) return '';
  const name = { '\u064e': 'a', '\u064f': 'u', '\u0650': 'i', '\u0652': 'o', '\u06e1': 'o', '\u064b': 'an', '\u08f0': 'an', '\u064c': 'un', '\u08f1': 'un', '\u064d': 'in', '\u08f2': 'in' };
  const at = [...m[2]].map(c => name[c]).filter(Boolean); if (at.length) return at.pop();
  return /[\u0627\u0649]/.test(m[1]) && /[\u064b\u08f0]/.test(w) ? 'an' : '';
}
function juzEndsAgree(said, mushaf) {
  let pairs = said.map((w, i) => [w, mushaf[i]]);
  if (said.length !== mushaf.length) {   // two spellings with another number of words: compared where their letters meet
    const meet = list => { let n = 0; const out = new Map(); for (const w of list) if (juzBones(w)) out.set(n += juzBones(w).length, w); return out; };
    const a = meet(said), b = meet(mushaf); pairs = [...a].filter(([n]) => b.has(n)).map(([n, w]) => [w, b.get(n)]); assert(pairs.length, 'two spellings of one passage meet somewhere');
  }
  return pairs.every(([a, b]) => !juzEnd(a) || !juzEnd(b) || juzEnd(a) === juzEnd(b));
}
function juzNumbers(x) {
  const out = new Set(), s = x.replace(/[\u0660-\u0669]/g, c => String(c.charCodeAt(0) - 0x660));
  for (const [, a, b] of s.matchAll(/(\d+)(?:\s*[-\u2013\u2014]\s*(\d+))?/g)) for (let n = Number(a); n <= Number(b || a) && n <= Number(a) + 300; n++) out.add(n);
  return out;
}
function checkJuzPlaces(lessons = juzLessonFiles()) {
  const quran = JSON.parse(fs.readFileSync(path.join(root, 'quran-uthmani.json'), 'utf8'));
  const plain = x => x.replace(/[^\u0621-\u064a]/g, '').replace(/[\u0622\u0623\u0625]/g, '\u0627').replace(/\u0629/g, '\u0647').replace(/\u0649/g, '\u064a');
  const names = new Map(Object.entries(vm.runInNewContext(lift(['SURAH_NUMBERS']) + '\nSURAH_NUMBERS;')).map(([k, n]) => [plain(k), n]));
  let kept = 0, single = 0, repeated = 0;
  for (const d of lessons.filter(x => x.text)) {
    const t = d.text, own = [], where = 'lesson ' + d.n + ' word ';
    for (let a = 1; quran[d.n + ':' + a]; a++) for (const w of quran[d.n + ':' + a].split(/\s+/)) if (JUZ_LETTER.test(w)) own.push([a, w]);
    const point = new Map(t.point), inRow = new Set(), items = [];
    for (const v of t.verses) {
      const said = t.w.slice(v.from, v.to + 1).filter(w => JUZ_LETTER.test(w)); kept++;
      assert(said.length > 1 || v.s === d.n, where + v.from + ': one word quoted from another surah stays as the foundation wrote it');
      assert(juzEndsAgree(said, v.text.split(/\s+/).filter(w => JUZ_LETTER.test(w))), where + v.from + ': every word ends with the same vowel in both texts');
      for (let i = v.from; i <= v.to; i++) inRow.add(i);
      if (v.s === d.n) items.push([v.from, v.to, said, [v.a, v.b], false]);
      const up = []; for (let i = v.from; i <= v.to; i++) if (JUZ_LETTER.test(t.w[i])) up.push(point.get(i));
      if (v.s === d.n && said.length === v.text.split(/\s+/).filter(w => JUZ_LETTER.test(w)).length) assert(up.every((x, k) => x === undefined || x === up.find(y => y !== undefined) + k - up.findIndex(y => y !== undefined)), where + v.from + ': each word lights its own place above, never its neighbour\'s');
    }
    for (const [i, w] of t.point) if (!inRow.has(i)) { single++; items.push([i, i, [t.w[i]], [own[w][0], own[w][0]], true]); }
    for (const [from, to, said, lit, alone] of items) {
      const bones = said.map(juzBones).join(''), places = [];
      for (let a = 0; bones && a < own.length; a++) {
        let s = '', b = a; if (!juzBones(own[a][1])) continue;
        while (b < own.length && s.length < bones.length + (alone ? 3 : 0)) { s += juzBones(own[b][1]); if (s === bones || alone && s.endsWith(bones) && /^\u0641?[\u0628\u0644\u0643]?\u0644?$/.test(s.slice(0, s.length - bones.length))) { places.push([a, b]); break; } b++; if (alone) break; }
      }
      const good = places.filter(([a, b]) => juzEndsAgree(said, own.slice(a, b + 1).map(x => x[1]))).map(([a, b]) => [own[a][0], own[b][0]]);
      if (good.length < 2) continue; repeated++;
      let j = to + 1; while (j < t.w.length && t.k[j] === 'q') j++;
      const plainly = /\}$/.test(t.w[to]) && /^\[/.test(t.w[j] || '');   // after a passage in braces the reference is plain text too
      let x = ''; while (j < t.w.length && (t.k[j] === 'r' || plainly && j < to + 9) && !x.includes(']')) x += ' ' + t.w[j++];
      const m = /^\s*\[?([^:\d\u0660-\u0669]+):([^\]]*)/.exec(x), ref = m && names.get(plain(m[1])) === d.n ? juzNumbers(m[2]) : null; if (m && !ref) continue;
      const part = t.parts.filter(p => p[0] <= from).pop(), range = part ? juzNumbers(part[2]) : new Set();
      const holds = (set, [a, b]) => { for (let n = a; n <= b; n++) if (set.has(n)) return true; return false; };
      const say = where + from + ' lights verse ' + lit;
      if (ref && good.some(p => holds(ref, p))) assert(holds(ref, lit), say + ', its reference says ' + [...ref]);
      else if (good.some(p => holds(range, p))) assert(holds(range, lit), say + ', its part explains ' + [...range]);
    }
  }
  return { kept, single, repeated };
}
// ADDENDUM-4 A: a verse the foundation printed between braces is a verse. Read again here, sound by sound: each consonant and
// hamza with its vowel, and whether it is doubled. The same sounds in the lesson's own surah -> the surah above is lit, and from
// two words on the mushaf's text stands in their place, the two braces with them. Other sounds are another reading: no light.
function juzSounds(words) {
  const vowel = { '\u064e': 'a', '\u064f': 'u', '\u0650': 'i', '\u064b': 'an', '\u08f0': 'an', '\u064c': 'un', '\u08f1': 'un', '\u064d': 'in', '\u08f2': 'in' }, out = [];
  for (const w of words) {
    let first = true;
    const x = w.replace(/\u0622/g, '\u0621\u064e').replace(/[\u0623\u0625\u0624\u0626\u0654\u0655]/g, '\u0621').replace(/\u0649(?=[\u064e-\u0651])/g, '\u064a').replace(/\u0629/g, '\u062a').replace(/[^\u0621\u0628-\u063a\u0641-\u0647\u0627\u0671\u0648-\u0652\u06e1\u08f0-\u08f2]/g, '');
    for (const [, c, marks] of x.matchAll(/([\u0621-\u064a\u0671])([^\u0621-\u064a\u0671]*)/g)) {
      if (/[\u0627\u0671\u0649]/.test(c) || /[\u0648\u064a]/.test(c) && !/[\u064b-\u0651\u08f0-\u08f2]/.test(marks)) continue;   // waw and ya count where they are sounded: the two readings of 89:3 differ there alone
      const s = { c, v: [...marks].map(m => vowel[m]).find(Boolean) || '', marked: /[\u064b-\u0650\u0652\u06e1\u08f0-\u08f2]/.test(marks), twice: marks.includes('\u0651'), first }, last = out[out.length - 1]; first = false;
      if (c === '\u0644' && last && !s.first && last.c === c && !last.marked && !last.twice) { out[out.length - 1] = { ...s, twice: true, first: last.first }; continue; }
      out.push(s);
    }
  }
  return out;
}
const juzSounded = (a, b) => a.length === b.length && a.every((x, i) => { const y = b[i], joined = i && !b[i - 1].marked && !b[i - 1].twice;
  return x.c === y.c && (!x.v || !y.v || x.v === y.v) && (x.c === '\u0644' || x.first || y.first || joined || !(x.twice && !y.twice && y.marked || y.twice && !x.twice && x.marked)); });
function checkJuzBraces(lessons = juzLessonFiles()) {
  const quran = JSON.parse(fs.readFileSync(path.join(root, 'quran-uthmani.json'), 'utf8')), seen = { shown: 0, lit: 0, other: 0, words: 0 };
  for (const d of lessons.filter(x => x.text)) {
    const t = d.text, own = [], point = new Map(t.point), starts = new Set(t.para);
    for (let a = 1; quran[d.n + ':' + a]; a++) for (const w of quran[d.n + ':' + a].split(/\s+/)) if (JUZ_LETTER.test(w)) own.push([w, juzSounds([w]).length]);
    for (let i = 0; i < t.w.length; i++) {
      if (!t.w[i].startsWith('{')) continue;
      let j = i; while (!t.w[j].includes('}')) { j++; assert(j < t.w.length && !starts.has(j) && !t.w[j].includes('{'), 'a passage in braces is closed in its paragraph'); }
      const at = []; for (let k = i; k <= j; k++) if (JUZ_LETTER.test(t.w[k])) at.push(k);
      const said = at.map(k => t.w[k]), sounds = juzSounds(said), say = 'lesson ' + d.n + ' word ' + i + ' in braces', places = [];
      for (let a = 0; a < own.length; a++) for (let b = a, n = 0; b < own.length && n <= sounds.length + 3; b++) {
        n += own[b][1]; const words = own.slice(a, b + 1).map(x => x[0]);
        if (juzSounded(sounds, juzSounds(words))) places.push([a, b, false]);
        else if (n > sounds.length && [1, 2, 3].some(k => juzSounded(sounds, juzSounds([words[0].replace(new RegExp('^(?:[\\u0648\\u0641\\u0628\\u0643\\u0644\\u0671\\u0627][\\u064b-\\u0652]*){' + k + '}'), ''), ...words.slice(1)])) && JUZ_LETTER.test(words[0]))) places.push([a, b, true]);
      }
      const v = t.verses.filter(x => x.from <= j && x.to >= i), lit = at.filter(k => point.has(k)), whole = places.filter(p => !p[2]);
      if (!places.length) { seen.other++; assert(!lit.length && !v.some(x => x.s === d.n), say + ': not the surah\'s words, so nothing above is lit'); continue; }
      const timed = at.filter(k => t.s[k] !== null); assert(timed.length && timed.every(k => point.has(k)), say + ' is recited and the surah above stays dark');
      assert(places.some(([a, b]) => timed.every((k, n) => point.get(k) >= a && point.get(k) <= b && (!n || point.get(k) >= point.get(timed[n - 1])))), say + ': the light goes over the words he recites');
      if (at.length > 1 && whole.length && /\}$/.test(t.w[j])) { seen.shown++; assert(v.length === 1 && v[0].from === i && v[0].to === j && v[0].s === d.n, say + ': the mushaf\'s text stands for the words and their two braces'); }
      else { seen.lit++; assert(!v.length, say + ' stays as published, braces too'); }
      seen.words += timed.length; i = j;
    }
  }
  return seen;
}
// ADDENDUM-2 B: a lesson is heard when the pieces really played, over all sittings, cover nine tenths of it.
function checkJuzHeard(code = lift(['ezJuzSpans', 'ezJuzSave']), lesson = top.get('EzZadJuzLesson')) {
  const record = { days: {} }, env = { EZ_ZAD_BOOK_ID: 'J30', ezZadWriteProfile: f => f(record) };
  vm.runInNewContext(code + '\nthis.save = ezJuzSave;', env);
  const ranges = (...r) => ({ length: r.length, start: i => r[i][0], end: i => r[i][1] }), item = () => js(record.matn.J30);
  env.save(80, 40.3, 100, ranges([0, 40.3]));
  assert.deepEqual(item(), { recording: { n: 80, time: 40.3 }, played: { 80: [[0, 40]] } }, 'the position and what was played, in one record');
  env.save(80, 40.4, 100, ranges([0, 40.3]));
  env.save(80, 98, 100, ranges([90, 98]));
  assert.deepEqual(item().played, { 80: [[0, 40], [90, 98]] }, 'a part he jumped over is in no span, and one sitting saved twice counts once');
  env.save(81, 5, 10, ranges([0, 5]));
  env.save(80, 80, 100, ranges([38.6, 80.2]));
  assert.deepEqual(item(), { recording: { n: 80, time: 80 }, played: { 80: [[0, 80], [90, 98]], 81: [[0, 5]] } }, 'pieces that meet become one; each lesson has its own');
  env.save(80, 84, 100, ranges([80, 82.1]));
  assert.deepEqual(item(), { recording: { n: 80, time: 84 }, played: { 81: [[0, 5]] }, heard: { 80: true } }, 'nine tenths over the sittings: heard, and the spans give way to the mark');
  env.save(80, 3, 100, ranges([0, 3]));
  assert.deepEqual(item(), { recording: { n: 80, time: 3 }, played: { 81: [[0, 5]] }, heard: { 80: true } }, 'the mark stays');
  assert((lesson.match(/ezJuzSave\(/g) || []).length === 1 && !/ezZadSaveRecording/.test(lesson) && /window\.addEventListener\('pagehide',save\)/.test(lesson), 'the lesson saves in one place, and once more when it is left');
  return true;
}
// JUZ1 checks end
async function main() {
  await test('FIX1: section navigation, headings, recordings, progress and reader controls',
    require(path.join(root, 'guards/fix1-guard.cjs')));
  await test('DR1: the notice uses its locale key, the menu keeps its sections, and the curriculum matches the deck', checkDr1);
  await test('CERT1: road marks reflect passed year exams, the chosen track, and previously stored certificates', checkDoctorCertificateMarks);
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
      /<svg className="ez-zad-sky" aria-hidden="true">\{[^]*? r="17" fill="#ffdf8c"\/>\}<svg width="100%" height="100%" viewBox="0 0 390 176" preserveAspectRatio="none">/.test(top.get('EzZadSky')), 'A6 unscaled celestial disc');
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
    // PATHFILL5 L: T20 opens where its text begins, its heading's place kept; T01 and T02 open at their headings
    const T = id => texts.find(text=>text.t===id);
    assert.equal(T('T20').heading_seq,26); assert.equal(T('T20').open_seq,27);
    assert.equal(T('T01').heading_seq,6); assert.equal(T('T02').heading_seq,40);
    assert.deepEqual(texts.filter(text=>'open_seq' in text).map(text=>text.t),['T20'],'one opening page, T20\'s');
    assert(top.get('EzZadMatn').includes('openBook(item.matn_book_id,item.open_seq || item.heading_seq)'),'Read takes the opening page first');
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
    // SIMPLE1 G: three steps, read, listen, test; the written commentary is one link under them
    assert.deepEqual([...page.matchAll(/\{key:'(\w+)',(?:n:\d,)?active:/g)].map(match=>match[1]),['matn','audioStep','exam'],'three steps, in order');
    assert(page.indexOf('data-zad-step="writtenStep"') > page.indexOf('{steps.map('),'the written commentary is a link under the steps');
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

  await test('extension item 4: one source for the five prayer times', () => checkSectionTimes());
  await test('extension item 1: no second greeting in the Zad daily page', () => checkDayGreeting());
  await test('extension item 3: the sample is the next prayer of the moment', () => checkSample());
  await test('extension item 5: a page opened from the Zad home returns to it', () => checkBackHome());
  await test('extension item 5: a page opened from the daily page returns to it', () => checkDeepDoors());
  await test('extension item 6: the sky mark and the Dima door stand clear of the info button', () => checkRailMark());
  await test('extension item 9: the tour counter reads as the Zad strip counts', () => checkTourCounter());
  await test('extension item 11: the Zad back control is the older chevron', () => checkBackShape());
  await test('extension item 12: the remaining count in the page digits', () => checkRemaining());
  await test('extension item 13: the drawer sheets close on the root chat', () => checkSheetClose());
  await test('mutant killed: Zad windows printed as prayer times', () => {
    assert.throws(() => checkSectionTimes(extSource(), change(top.get('EzZadHeader'), /ezZadSectionClock\(T,p\.id\)/, 'ezZadClock(p.start)')), { name: 'AssertionError' });
    assert.throws(() => checkSectionTimes(change(extSource(), /k === 'fajr' && status/, "k === 'never' && status")), { name: 'AssertionError' });
  });
  await test('mutant killed: the second greeting put back', () => {
    const bad = change(top.get('EzZadDay'), /<div className="ez-zad-tiles" role="group"/, "{ezwSeen(v,'dima') && <div className=\"ezw-dima\"><EzistTopNav onOpenDima={v.onOpenDima} onOpenMenu={v.onOpenMenu} name={v.name}/></div>}<div className=\"ez-zad-tiles\" role=\"group\"");
    assert.throws(() => checkDayGreeting(bad), { name: 'AssertionError' });
    assert.throws(() => checkDayGreeting(change(top.get('EzZadDay'), /\{ezZadDayMenu\(\)\?<button[^}]*\}[^}]*\}><EzwIcon n="menu"\/><\/button>:null\}/, '')), { name: 'AssertionError' });
    assert.throws(() => checkDayGreeting(top.get('EzZadDay'), top.get('EzwDay'), change(top.get('ezZadDayMenu'), /=== EZ_AI_CONSENT_DECLINED/, '!== EZ_AI_CONSENT_DECLINED')), { name: 'AssertionError' });
  });
  await test('mutant killed: the sample fixed to Asr again', () => {
    assert.throws(() => checkSample(change(extSource(), /x\.start > now/, 'x.id === "asr"')), { name: 'AssertionError' });
    assert.throws(() => checkSample(extSource(), change(top.get('EzZadReminders'), /\(ezZadSample\(z\)\)/, "({id:'asr',title:ezZadT('sampleTitle'),body:ezZadT('msg.asr')})")), { name: 'AssertionError' });
  });
  await test('mutant killed: the Zad home doors lose their return', () => {
    assert.throws(() => checkBackHome(extSource(), change(top.get('EzZadHeader'), /ezZadGo\('dima'\)/, "ez110Go('dima')")), { name: 'AssertionError' });
    assert.throws(() => checkBackHome(change(extSource(), /ezikHistBack\(\); \};/, '};')), { name: 'AssertionError' });
    assert.throws(() => checkBackHome(change(extSource(), /ezikBackLayers\.length > 1\) return false/, 'false) return false')), { name: 'AssertionError' });
    assert.throws(() => checkBackHome(change(extSource(), /EZW_OPENER = \{ screen: s, from: b\.from \};/, '')), { name: 'AssertionError' });
  });
  await test('mutant killed: the daily page deep doors lose their return', () => {
    assert.throws(() => checkDeepDoors(extSource(), change(top.get('EzZadDay'), /ezZadDeepArm\(\);ezwPrayerStartSet\('settings'\)/, "ezwPrayerStartSet('settings')")), { name: 'AssertionError' });
    assert.throws(() => checkDeepDoors(change(extSource(), /if \(ezikBackLayers\.length === d\.base \+ 1\) ezikHistBack\(\);/, '')), { name: 'AssertionError' });
    assert.throws(() => checkDeepDoors(change(extSource(), /if \(ezZadDeepBack\(\)\) return true;\n/, '')), { name: 'AssertionError' });
    assert.throws(() => checkDeepDoors(extSource(), top.get('EzZadDay'), change(top.get('ezZadNative'), /else if \(detail\.group\) ezZadBackArm\(true, 'home'\);/, '')), { name: 'AssertionError' });
  });
  await test('mutant killed: the moon back under the info button, or the greeting into its band', () => {
    const css = fs.readFileSync(path.join(root, 'tools/ez110/css/71-zad.css'), 'utf8');
    assert.throws(() => checkRailMark(top.get('EzZadSky'), source, change(css, /top:9px;inset-inline-end:66px;/, 'top:9px;inset-inline-end:20px;')), { name: 'AssertionError' });
    assert.throws(() => checkRailMark(top.get('EzZadSky'), source, change(css, /box-sizing:border-box;padding-inline-end:47px;/, 'box-sizing:border-box;padding-inline-end:12px;')), { name: 'AssertionError' });
    assert.throws(() => checkRailMark(change(top.get('EzZadSky'), /\{rail\?null:night\?/, '{night?')), { name: 'AssertionError' });
  });
  await test('PATHFILL4 F: station names by key in every language, the chip\'s title in the app\'s own form', () => checkStationNames());
  await test('mutant killed: a gate by its Arabic title, or the chip by the Arabic title', () => {
    assert.throws(() => checkStationNames(change(source, /\{ezZadStation\(item\.station\)\}<\/span>/, '{item.station.title}</span>')), { name: 'AssertionError' });
    assert.throws(() => checkStationNames(source, top.get('ezZadStation'), top.get('useEzZadLessonTitle'), change(top.get('EzZadHome'), /\{title:lessonTitle\}/, '{title:m.lesson.title}')), { name: 'AssertionError' });
  });
  await test('mutant killed: the tour counter reversed again', () => {
    assert.throws(() => checkTourCounter(change(source, /\(EZ_ZAD \? 'zad\.ratio' : 'ezw\.tour\.counter'\)/, "'ezw.tour.counter'")), { name: 'AssertionError' });
  });
  await test('mutant killed: the arrow back control again', () => {
    assert.throws(() => checkBackShape(change(top.get('EzZadPage'), /\{A2_ICON_BACK\}/, '<EzwIcon n="back" size={21}/>')), { name: 'AssertionError' });
  });
  await test('mutant killed: Latin digits in the remaining count', () => {
    assert.throws(() => checkRemaining(change(top.get('EzikFeedbackSheet'), /n: EZ_ZAD \? ezNum\(remaining\) : remaining/, 'n: remaining')), { name: 'AssertionError' });
  });
  await test('mutant killed: the language sheet that cannot close', () => {
    assert.throws(() => checkSheetClose(top.get('EzwSheet'), change(top.get('EzwDrawerMenu'), /<EzwLangSheet onClose=\{closeSheet\}/, '<EzwLangSheet onClose={ezikGoBack}')), { name: 'AssertionError' });
    assert.throws(() => checkSheetClose(change(top.get('EzwSheet'), /EZ_ZAD \? <button type="button" className="ezw-sheet-x"[^\n]*?: null\}/, 'null')), { name: 'AssertionError' });
    assert.throws(() => checkSheetClose(top.get('EzwSheet'), change(top.get('EzwDrawerMenu'), /!ezikHistBack\(\)/, 'false')), { name: 'AssertionError' });
  });
  await test('PATHFILL3 A: a text page shows loading, then lit, never later on the way; retry when the data failed', () => checkStepStates());
  await test('mutant killed: the text page says later while it loads, or beside a retry', async () => {
    await assert.rejects(() => checkStepStates(change(top.get('ezZadStepState'), /if\(wait\.some\(k=>!source\[k\]\)\)return [^;]*;/, '')), { name: 'AssertionError' });
    await assert.rejects(() => checkStepStates(top.get('ezZadStepState'), change(top.get('EzZadMatn'), /wait:\['exams'\],/, '')), { name: 'AssertionError' });
    await assert.rejects(() => checkStepStates(top.get('ezZadStepState'), top.get('EzZadMatn'), { structured: change(top.get('EzPathStructured'), /useZadSources\(EZ_PATH_SRC\)/, 'useZadSources([])'), selective: top.get('EzPathSelective') }), { name: 'AssertionError' });
    await assert.rejects(() => checkStepStates(top.get('ezZadStepState'), change(top.get('EzZadMatn'), /st==='later'\?ezZadT\('later'\):''/, "ezZadT('later')")), { name: 'AssertionError' });
    await assert.rejects(() => checkStepStates(top.get('ezZadStepState'), top.get('EzZadMatn'), undefined,
      loaderScene(change(lift(['EZ_ZAD_CONTENT', 'EZ_ZAD_INFLIGHT', 'EZ_ZAD_FAILED', 'ezZadLoad']), /error => \{ EZ_ZAD_FAILED\[kind\] = true; ezZadNotify\(\); throw error; \}/, 'undefined'))), { name: 'AssertionError' });
  });
  await test('PATHFILL3 B: no blank band between the page line and the first line of a local text', () => checkLocalShown());
  await test('mutant killed: the local reader draws the leading blank lines again', () => {
    assert.throws(() => checkLocalShown(top.get('ezZadMatnShown'), change(top.get('EzZadLocalMatn'), /<p>\{ezZadMatnShown\(page\.text\)\}<\/p>/, '<p>{page.text}</p>')), { name: 'AssertionError' });
    assert.throws(() => checkLocalShown(change(top.get('ezZadMatnShown'), /\.replace\([^)]*\)/, '')), { name: 'AssertionError' });
  });
  await test('PATHFILL3 C: the recorded sheet counts lessons and hours in the number forms of the language', () => checkCounts());
  await test('mutant killed: one counted form for every number again', () => {
    assert.throws(() => checkCounts(change(top.get('EzZadRecordings'), /\{ez110PluralCount\('lesson',series\.lessons\.length\)\}/, "{ezT('lessons.countLessons',{n:ezNum(series.lessons.length)})}")), { name: 'AssertionError' });
    assert.throws(() => checkCounts(top.get('EzZadRecordings'), change(top.get('ez110PluralCount'), /\(cat === 'few' \|\| cat === 'many'\) \? cat : /, '')), { name: 'AssertionError' });
  });
  await test('PATHFILL3 D: the recorded sheet credits the supplied name like the daily sitting and dates T02 lesson by lesson', () => checkRecordedCredit());
  await test('mutant killed: the recorded sheet shows the folder name and loses the dated sittings', () => {
    const sheet = top.get('EzZadRecordings'), title = top.get('ezZadLessonTitle');
    for (const [bad, fn] of [[change(sheet, /\{series\.series_title\}/, '{series.title}'), title],
      [change(sheet, /const credit=series\.audio_credit,/, 'const credit={text:series.scholar},'), title],
      [sheet, change(title, /ord\+' \('\+ezZadHijriWritten\(row\.title\)\+'\)'/, 'row.title')],
      [sheet, change(title, /ezZadHijriWritten\(row\.title\)/, 'ezNum(row.title)')]])
      assert.throws(() => checkRecordedCredit(bad, fn), { name: 'AssertionError' });
  });
  await test('PATHFILL3 F: under the Zad the daily verse shows verses only and turns over the twenty-nine', () => checkDailyVerse());
  await test('mutant killed: the hadith row comes back into the Zad daily verse', () => {
    const base = [top.get('DAILY_VERSES'), top.get('getDailyVerse')];
    const readers = { model: top.get('ezZadModel'), page: top.get('AyahTafsirScreen'), widget: top.get('EzWidgetVerse') };
    for (const [code, r] of [
      [[...base, change(top.get('EZ_ZAD_VERSES'), /DAILY_VERSES\.filter\([^;]*\)/, 'DAILY_VERSES'), top.get('ezZadDailyVerse')].join('\n'), readers],
      [[...base, top.get('EZ_ZAD_VERSES'), change(top.get('ezZadDailyVerse'), /EZ_ZAD_VERSES\[dayOfYear % EZ_ZAD_VERSES\.length\]/, 'DAILY_VERSES[dayOfYear % DAILY_VERSES.length]')].join('\n'), readers],
      [[...base, top.get('EZ_ZAD_VERSES'), top.get('ezZadDailyVerse')].join('\n'), { ...readers, model: change(readers.model, /const verse=ezZadDailyVerse\(\)/, 'const verse=getDailyVerse()') }],
      [[...base, top.get('EZ_ZAD_VERSES'), top.get('ezZadDailyVerse')].join('\n'), { ...readers, page: change(readers.page, /const v = ezZadDailyVerse\(\);/, 'const v = getDailyVerse();') }]])
      assert.throws(() => checkDailyVerse(code, r), { name: 'AssertionError' });
  });
  await test('SIMPLE1 H: the fork, the short test, the years and the map left the code; an old page lands on its new place', () => checkOldScreensGone());
  await test('mutant killed: an old screen back, its stylesheet back, a stored test read, or an old page let through', () => {
    const css = fs.readFileSync(path.join(root, 'tools/ez110/css/71-zad.css'), 'utf8'), page = top.get('ezZadNewPage');
    assert.throws(() => checkOldScreensGone(source + '\nfunction EzZadFork({P}) { return null; }'), { name: 'AssertionError' });
    assert.throws(() => checkOldScreensGone(source, css + '\nhtml[data-ez-zad] .ez-zad-forkbox {position:relative;width:100%;}'), { name: 'AssertionError' });
    assert.throws(() => checkOldScreensGone(source + '\nconst done = ezZadRead().placement;'), { name: 'AssertionError' });
    assert.throws(() => checkOldScreensGone(source, css, change(page, /if \(page\.id === 'roads' \|\| page\.id === 'placement'\) return null;/, '')), { name: 'AssertionError' });
    assert.throws(() => checkOldScreensGone(source, css, change(page, /\.\.\.\(EZ_PATH_YEAR\[page\.level\] \? \{ year: EZ_PATH_YEAR\[page\.level\] \} : \{\}\)/, '')), { name: 'AssertionError' });
  });
  await test('PATHFILL5 E: the credit label in the reader\'s language, the name in Arabic; the count noun is the lesson noun', () => checkCredit());
  await test('mutant killed: the credit stays Arabic outside Arabic', () => {
    assert.throws(() => checkCredit(source, change(top.get('ezZadCreditParts'), /if \(EZ_LANG === 'ar' \|\| at < 1\) return null;/, 'return null;')), { name: 'AssertionError' });
    assert.throws(() => checkCredit(change(source, /<small dir="auto">\{creditParts\?<EzZadCreditLine parts=\{creditParts\}\/>:credit\?\.text\}<\/small>/, '<small dir="auto">{credit?.text}</small>')), { name: 'AssertionError' });
  });
  await test('PATHFILL4 B: the daily question asks only statements', () => checkDailyPool());
  await test('PATHFILL6 D: a surah from a lesson is read over it; back and the reader\'s arrow return to the lesson', () => checkSurahBack());
  await test('mutant killed: the reader without its own entry, or the surah row leaving the lesson again', async () => {
    await assert.rejects(() => checkSurahBack(change(top.get('EzwYhLesson'), /useEzikBackLayer\(reading != null, /, 'useEzikBackLayer(false, ')), { name: 'AssertionError' });
    await assert.rejects(() => checkSurahBack(change(top.get('EzwYhLesson'), /const go = EZ_ZAD \? \{ \.\.\.given, surah: \(k\) => setReading\(k\) \} : given;/, 'const go = given;')), { name: 'AssertionError' });
  });
  await test('PATHFILL6 C5-C6: a filled choice\'s second line reads on its fill; a stack keeps each item\'s own height', () => checkChoiceCards());
  await test('mutant killed: the muted line on a filled choice, or the stack back to a flex column', async () => {
    await assert.rejects(() => checkChoiceCards(change(source, /yhSubOn: \{ display: 'block', fontSize: 13, lineHeight: 1\.8, color: 'inherit'/, "yhSubOn: { display: 'block', fontSize: 13, lineHeight: 1.8, color: 'var(--a3-muted)'")), { name: 'AssertionError' });
    await assert.rejects(() => checkChoiceCards(change(source, /yhStack: EZ_ZAD \? \{ display: 'grid', gridTemplateColumns: 'minmax\(0, 1fr\)', gap: 12 \}/, "yhStack: EZ_ZAD ? { display: 'flex', flexDirection: 'column', gap: 12 }")), { name: 'AssertionError' });
  });
  await test('PATHFILL6 C: the road\'s lesson page returns to the road; a map or sort returns to its lesson; the sheet\'s map opens the map', () => checkSectionBack());
  await test('mutant killed: the road\'s lesson taking the list as its back, or a map from a lesson returning to the list', async () => {
    await assert.rejects(() => checkSectionBack(change(top.get('EzikYahimmakSection'), /useEzikBackLayer\(view !== 'home' && !door, /, "useEzikBackLayer(view !== 'home', ")), { name: 'AssertionError' });
    await assert.rejects(() => checkSectionBack(change(top.get('EzikYahimmakSection'), /useEzikBackLayer\(!!from && view !== 'lesson' && view !== 'home', /, 'useEzikBackLayer(false, ')), { name: 'AssertionError' });
    await assert.rejects(() => checkSectionBack(top.get('EzikYahimmakSection'), change(top.get('EzZadLesson'), /view:v=>ezZadNative\('yahimmak',\{n:L\.n,view:v\}\)/, 'view:full')), { name: 'AssertionError' });
  });
  await test('PATHFILL6 B: every pillar tapped in turn stays standing and readable, on the road sheet and the lessons page', () => checkPillarsTap());
  await test('mutant killed: the road sheet card outside the token scope', async () => {
    await assert.rejects(() => checkPillarsTap(change(top.get('EzZadLesson'), /<div className="ez-zad-card ezhome"><h3>/, '<div className="ez-zad-card"><h3>')), { name: 'AssertionError' });
  });
  await test('PATHFILL6 A: the Quran station is off the simple road; every road screen reads the road; the rest keeps every lesson', () => checkRoadWithoutQuran());
  await test('mutant killed: the station put back, a road screen reading the data, or the day\'s lesson taken off the road', () => {
    const view = lift(['EZ_ZAD_OFF_ROAD', 'EZ_ZAD_ROADS', 'ezZadRoad', 'ezZadRoadNo']);
    assert.throws(() => checkRoadWithoutQuran(source, change(view, /const EZ_ZAD_OFF_ROAD = \['quran'\];/, 'const EZ_ZAD_OFF_ROAD = [];')), { name: 'AssertionError' });
    assert.throws(() => checkRoadWithoutQuran(change(source, /P=ezZadRoad\(data\.lesson\), state=useEzwPath\(\)/, 'P=data.lesson, state=useEzwPath()')), { name: 'AssertionError' });
    assert.throws(() => checkRoadWithoutQuran(change(source, /<EzZadCertificate P=\{ezZadRoad\(data\.lesson\)\} name=\{view\.name\}\/>/, '<EzZadCertificate P={data.lesson} name={view.name}/>')), { name: 'AssertionError' });
    assert.throws(() => checkRoadWithoutQuran(source, view, change(top.get('ezZadModel'), /const lesson = road\.find\(l=>l\.n===day\.lesson\) \|\| road\.find\(/, 'const lesson = lessons.find(l=>l.n===day.lesson) || lessons.find(')), { name: 'AssertionError' });
  });
  await test('PATHFILL5 I: no place asks the heading or the fragment (SIMPLE1 H: the short test left the code)', () => checkStatementsEverywhere());
  await test('mutant killed: the short test back in the code, or a heading asked again', () => {
    assert.throws(() => checkStatementsEverywhere(source + "\n  const questions=P.stations.map(st=>ezZadStatements(P.lessons.find(l=>l.n===st.lessons[0])?.quiz || [])[0]).filter(Boolean);"), { name: 'AssertionError' });
    assert.throws(() => checkStatementsEverywhere(source, change(top.get('ezZadStatements'), /!EZ_ZAD_NOT_STATEMENTS\.includes\(q\.id\)/, 'true')), { name: 'AssertionError' });
    assert.throws(() => checkStatementsEverywhere(change(source, /flatMap\(L=>ezZadStatements\(L\.quiz\)\),date\)/, 'flatMap(L=>L.quiz),date)')), { name: 'AssertionError' });
  });
  await test('mutant killed: the lesson heading asked as the daily question again', () => {
    assert.throws(() => checkDailyPool(change(top.get('ezZadModel'), /const asked = last\?\.quiz\.filter\([^;]*\);/, 'const asked = last?.quiz;')), { name: 'AssertionError' });
    assert.throws(() => checkDailyPool(top.get('ezZadModel'), change(top.get('EZ_ZAD_NOT_STATEMENTS'), /, 'l9-q2'/, '')), { name: 'AssertionError' });
  });
  await test('PATHFILL4 C: a Path page returns to the page that opened it, by the arrow and by the back alike', () => checkPathStack());
  await test('mutant killed: the Path pages forget where they came from', () => {
    const code = lift(['EZ_ZAD_SKY_TRACKS', 'ezZadSkyTrack', 'ezZadNewPage', 'ezZadShow', 'ezZadClose', 'ezZadPush', 'ezZadUp', 'ezZadChain', 'ezZadChainPut', 'ezZadEntry']);
    assert.throws(() => checkPathStack(change(code, /if \(ezZadSkyTrack\(\) && !EZ_ZAD_SKY_TRACKS\.includes\(page\.id\)\) \{ const \{ id: to, \.\.\.rest \} = page; ezZadPush\(to, rest\); return; \}/, '')), { name: 'AssertionError' });
    assert.throws(() => checkPathStack(change(code, /if \(from && !ezikHistPush\(\{ layer: true, \.\.\.ezZadEntry\(ezZadChain\(\)\.concat\(\{ id, \.\.\.options \}\)\) \}\)\)/, 'if (false)')), { name: 'AssertionError' });
    assert.throws(() => checkPathStack(change(code, /EZ_ZAD_VIEW = \(v && v\.back\) \|\| null;/, 'EZ_ZAD_VIEW = null;')), { name: 'AssertionError' });
    const pages = { study: top.get('EzPathRow') + '\n' + top.get('EzZadPathHome') + '\n' + top.get('EzPathStructured') + '\n' + top.get('EzPathSelective'), matn: top.get('EzZadMatn'), recorded: top.get('EzZadRecordings'), local: top.get('EzZadLocalMatn'),
      exam: top.get('EzZadMatnExam'), detail: top.get('EzZadDetail'), host: top.get('EzZadHost'), hook: top.get('useEzZadBackLayer'),
      ret: top.get('ezZadReturn'), native: top.get('ezZadNative'), hostScreen: top.get('ezZadBackHost'), app: source };
    for (const [k, re, by] of [['study', /ezZadPush\('matn', \{ key: item\.t \}\)/, "ezZadShow('matn', { key: item.t })"],
      ['recorded', /titleLang="ar" sheet>/, "titleLang=\"ar\" sheet close={()=>ezZadShow('matn',{key:item.t})}>"],
      ['exam', /finish=\{\(\)=>ezZadReturn\(\)\}/, "finish={()=>ezZadShow('matn',{key:item.t})}"],
      ['hook', /ezZadUp\(\); return true;/, 'ezZadClose(); return true;'],
      ['matn', /ez110NoteReturn\('home'\);/, "ez110NoteReturn('home');x();"],
      ['matn', /ezZadPush\('matnExam'/, "ezZadShow('matnExam'"]])
      assert.throws(() => checkPathStack(code, { ...pages, [k]: change(pages[k], re, by) }), { name: 'AssertionError' }, k);
  });
  await test('PATHFILL5 A: every Path entry holds its own page; the Read tap makes no history call', () => checkEntryChains());
  await test('mutant killed: the Read tap writes its entry again, an entry pushed bare, or the record spent at the boot', () => {
    const code = lift(['EZ_ZAD_SKY_TRACKS', 'ezZadSkyTrack', 'ezZadNewPage', 'ezZadShow', 'ezZadPush', 'ezZadUp', 'ezZadChain', 'ezZadEntry']);
    const pages = { matn: top.get('EzZadMatn'), hook: top.get('useEzZadBackLayer'), take: top.get('ezZadTakeChain') };
    assert.throws(() => checkEntryChains(code, { ...pages, matn: change(pages.matn, /ez110NoteReturn\('home'\);/, "ez110NoteReturn('home');try{window.history.replaceState({...window.history.state,ezZadChain:{chain:ezZadChain()}},'');}catch(e){}") }), { name: 'AssertionError' });
    assert.throws(() => checkEntryChains(change(code, /, \.\.\.ezZadEntry\(ezZadChain\(\)\.concat\(\{ id, \.\.\.options \}\)\)/, '')), { name: 'AssertionError' });
    assert.throws(() => checkEntryChains(change(code, /ezZadChain\(\)\.concat\(\{ id, \.\.\.options \}\)/, 'ezZadChain()')), { name: 'AssertionError' });
    assert.throws(() => checkEntryChains(code, { ...pages, hook: change(pages.hook, /, \.\.\.ezZadEntry\(ezZadChain\(\)\)/, '') }), { name: 'AssertionError' });
    assert.throws(() => checkEntryChains(code, { ...pages, take: change(pages.take, /if \(!rec\) return null;/, "if (!rec) return null; window.history.replaceState({}, '');") }), { name: 'AssertionError' });
  });
  await test('PATHFILL5 B: the continue button plays; only a file that cannot load says so', () => checkContinue());
  await test('mutant killed: a refused play() marks the file as unloadable again, or the resume has no way back to the start', () => {
    const audio = top.get('EzZadAudio');
    assert.throws(() => checkContinue(lift(['ezZadPlayFailed']), change(audio, /\.catch\(e=>\{if\(ezZadPlayFailed\(e\)\)bad\(true\);\}\);\n/, '.catch(()=>bad(true));\n')), { name: 'AssertionError' });
    assert.throws(() => checkContinue(change(lift(['ezZadPlayFailed']), /e\.name === 'NotSupportedError'/, "e.name !== 'x'")), { name: 'AssertionError' });
    assert.throws(() => checkContinue(lift(['ezZadPlayFailed']), change(audio, /onError=\{failedLoad\}/, 'onError={()=>bad(true)}')), { name: 'AssertionError' });
    assert.throws(() => checkContinue(lift(['ezZadPlayFailed']), change(audio, /seekWait\.current=setTimeout\([^;]*;/, '')), { name: 'AssertionError' });
  });
  await test('PATHFILL5 C: every lessons count groups its thousands with the Zad on', () => checkLessonCounts());
  await test('mutant killed: a lessons count printed ungrouped again', () => {
    assert.throws(() => checkLessonCounts(change(lift(['ez110PluralCount', 'ez110CountLessons']), /, EZ_ZAD \? ezikFatwaNumber : undefined\)/, ')')), { name: 'AssertionError' });
    assert.throws(() => checkLessonCounts(undefined, change(source, /\{ n: EZ_ZAD \? ezikFatwaNumber\(row\.count\) : ezikBrowseNum\(row\.count\) \}/, '{ n: ezikBrowseNum(row.count) }')), { name: 'AssertionError' });
  });
  await test('PATHFILL5 H.2: the light bar\'s unselected labels read at 4.5:1 or more; selected and dark unchanged', () => checkBarLabels());
  await test('mutant killed: the rule reaches the dark theme or the selected tab', () => {
    const css = fs.readFileSync(path.join(root, 'tools/ez110/css/71-zad.css'), 'utf8');
    assert.throws(() => checkBarLabels(change(css, /:not\(\[data-theme="dark"\]\) \.ezw-tab:not\(\.is-on\)/, ' .ezw-tab:not(.is-on)')), { name: 'AssertionError' });
    assert.throws(() => checkBarLabels(change(css, /\.ezw-tab:not\(\.is-on\):not\(\.ezw-tab-pearl\) \.ezw-tab-label \{color:var\(--ezw-muted\);\}/, '.ezw-tab .ezw-tab-label {color:var(--ezw-off);}')), { name: 'AssertionError' });
    // SIMPLE1 N: the reference bar's labels in another ink, or a bar rule outside its block
    assert.throws(() => checkBarLabels(change(css, /(\.ezw-tab-label \{font-size:calc\(13px \* var\(--ez-fs, 1\)\);font-weight:500;)color:inherit;/, '$1color:var(--ezw-off);')), { name: 'AssertionError' });
    assert.throws(() => checkBarLabels(change(css, /(\/\* N \(ADDENDUM-1\): the reference's bar)/, 'html[data-ez-zad] .ezw-tab {opacity:.6;}\n$1')), { name: 'AssertionError' });
    assert.throws(() => checkBarLabels(change(css, /--s1-muted:#44506B;/, '--s1-muted:#9AA3B8;')), { name: 'AssertionError' });
  });
  await test('SIMPLE1 E, F (replaces PATHFILL5 N): the structured track by year over the nine sciences; the selective track and its search', () => checkTracks());
  await test('mutant killed: a level in the wrong year, a science left out, year two first, one opened beside another, a search unfolded', () => {
    const st = top.get('EzPathStructured'), se = top.get('EzPathSelective'), fold = top.get('ezPathFold');
    assert.throws(() => checkTracks(change(source, /const EZ_PATH_YEAR = \{"small": 1, "middle": 2, "large": 3\};/, 'const EZ_PATH_YEAR = {"small": 1, "middle": 3, "large": 2};')), { name: 'AssertionError' });
    assert.throws(() => checkTracks(change(source, /"keys": \["tafsir"\]/, '"keys": ["tafsir", "fiqh"]')), { name: 'AssertionError' });
    assert.throws(() => checkTracks(source, change(st, /EZ_PATH_SCIENCES\.map\(sc => \{/, 'EZ_PATH_SCIENCES.filter(sc => ezPathTexts(doc, sc).length).map(sc => {')), { name: 'AssertionError' });
    assert.throws(() => checkTracks(change(source, /let EZ_PATH_YEAR_KEPT = 1;/, 'let EZ_PATH_YEAR_KEPT = 2;')), { name: 'AssertionError' });
    assert.throws(() => checkTracks(source, st, change(se, /const to = open === n \? 0 : n;/, 'const to = n;')), { name: 'AssertionError' });
    assert.throws(() => checkTracks(source, st, se, change(fold, /\.replace\(\/\[\\u0622\\u0623\\u0625\\u0671\]\/g, '\\u0627'\)/, '')), { name: 'AssertionError' });
  });
  await test('PATHFILL4 G: short author lines on the text page (SIMPLE1: the shelf left), the reader keeps the source', () => checkAuthorsShort());
  await test('mutant killed: a reworded short form, or the full form back on the text page', () => {
    assert.throws(() => checkAuthorsShort(change(top.get('EZ_ZAD_AUTHOR_SHORT'), /"T11": "/, '"T11": "x')), { name: 'AssertionError' });
    assert.throws(() => checkAuthorsShort(top.get('EZ_ZAD_AUTHOR_SHORT'), top.get('ezZadAuthor'), change(top.get('EzZadMatn'), /\{ezZadAuthor\(item,matn\)\}<\/p>/, '{matn?.author}</p>')), { name: 'AssertionError' });
  });
  await test('PATHFILL4 H: countdown format, grouped count, back labels, tour icons, the verse without its number', () => checkSmallPoints());
  await test('mutant killed: the old countdown, a back label to the wrong place, a typed symbol, a number kept, digits kept', () => {
    assert.throws(() => checkSmallPoints(change(source, /\{EZ_ZAD \? prayerCountdownUi\(P\.remainingMs\) : /, '{EZ_ZAD ? prayerDigits(ez110Countdown(P.remainingMs)) : ')), { name: 'AssertionError' });
    assert.throws(() => checkSmallPoints(source, change(top.get('ezZadBackLabel'), /if \(to === 'chat'\) return ezZadT\('backChat'\);/, '')), { name: 'AssertionError' });
    assert.throws(() => checkSmallPoints(change(source, /backLabel=\{ezZadBackLabel\(ezT\('calc\.back'\)\)\}/, "backLabel={ezT('calc.back')}")), { name: 'AssertionError' });
    assert.throws(() => checkSmallPoints(source, top.get('ezZadBackLabel'), change(top.get('ezZadTourTitle'), /\[\\u2261\\u24d8\]/, '[\\u2261]')), { name: 'AssertionError' });
    assert.throws(() => checkSmallPoints(source, top.get('ezZadBackLabel'), top.get('ezZadTourTitle'), change(top.get('ezZadTafsirShown'), /Number\(m\[1\]\) === Number\(rec\.ayah\)/, 'true')), { name: 'AssertionError' });
    assert.throws(() => checkRecordedCredit(top.get('EzZadRecordings'), top.get('ezZadLessonTitle'), change(top.get('ezZadHijriWritten'), /return own && /, 'return ')), { name: 'AssertionError' });
  });
  await test('SKY3: Dima land inherits its light palette and exactly matches its dark palette at night', () => {
    const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
    const css=fs.readFileSync(path.join(root,'tools/ez110/css/71-zad.css'),'utf8');
    const land=top.get('EzZadDimaLand');
    const pairs=rules=>Object.fromEntries([...rules.matchAll(/(--dima-home-[\w-]+):([^;}\n]+)/g)].map(x=>[x[1],x[2]]));
    const light=html.match(/(?:^|\n)\.dimaHomeBanner\{([^}]+)\}/);
    const dark=html.match(/:root\[data-theme="dark"\] \.dimaHomeBanner\{([^}]+)\}/);
    const night=css.match(/\.ez-zad-dima\.is-night \{([^}]+)\}/);
    assert(light && dark && night && land.includes('dimaHomeBanner ez-zad-dima'));
    assert.equal(Object.keys(pairs(light[1])).length,13);
    assert.deepEqual(pairs(night[1]),pairs(dark[1]));
    assert.equal(Object.keys(pairs(night[1])).length,13);
    assert(!/\.ez-zad-dima(?!\.is-night)[^\n{]*\{[^}]*--dima-home-[\w-]+:/.test(css),'implicit light palette inherited');
    assert(land.includes('dimaReadStore()') && land.includes('dimaLogFor(store,key)') && land.includes('<DimaPlant'));
  });
  await test('SKY3 T1: the visible hadith citation matches the start head in all 17 locales', checkSkyCitation);
  await test('SIMPLE1 ADDENDUM-2 P: the main page opens on its grid, no heading, named by the page, equal gaps', () => checkMainGrid());
  await test('mutant killed: a heading back, the grid after the card, the name gone, an uneven gap, the lean back', () => {
    const day = top.get('EzZadDay'), zcss = fs.readFileSync(path.join(root, 'tools/ez110/css/71-zad.css'), 'utf8');
    assert.throws(() => checkMainGrid(change(day, /<div className="ez-zad-tiles" role="group"/, "<h2>{ezZadT('sections')}</h2><div className=\"ez-zad-tiles\" role=\"group\"")), { name: 'AssertionError' });
    assert.throws(() => checkMainGrid(change(day, / role="group" aria-label=\{ezT\('ez110\.nav\.menu'\)\}/, '')), { name: 'AssertionError' });
    assert.throws(() => checkMainGrid(change(day, /<b>\{ezT\('ez110\.nav\.menu'\)\}<\/b>/, "<b>{ezT('ezw.w.day')}</b>")), { name: 'AssertionError' });
    const moved = day.replace(/(<div className="ez-zad-tiles"[^\n]*<\/div>)\n(    \{m\?<section className="ez-zad-card ez-zad-timeline">[^\n]*)/, '$2\n$1');
    assert.notEqual(moved, day, 'mutant anchor missing: the grid and the card');
    assert.throws(() => checkMainGrid(moved), { name: 'AssertionError' });
    assert.throws(() => checkMainGrid(day, change(zcss, /\.ezw-day > \.ez-zad-daybody \{margin-block:0;padding-top:0;\}/, '.ezw-day > .ez-zad-daybody {margin-block:0;padding-top:12px;}')), { name: 'AssertionError' });
    assert.throws(() => checkMainGrid(day, change(zcss, /(\.ez-zad-tiles \{margin-block-end:)2px;/, '$10px;')), { name: 'AssertionError' });
    assert.throws(() => checkMainGrid(day, change(zcss, /html\[data-ez-worlds\]\[data-ez-zad\] \.ez-zad-daybody \{width:auto;\}/, '')), { name: 'AssertionError' });
  });
  await test('SIMPLE1 ADDENDUM-1 D, R: the Path\'s first page, three road cards with their sections as lamps; lit means finished only', () => checkPathHome());
  await test('mutant killed: a note or a year chip back, card 3 with chips, a fourth card, a lock', () => {
    const home = top.get('EzZadPathHome');
    assert.throws(() => checkPathHome(change(home, /<p className="ez-path-lead">\{ezT\('path\.home\.lead'\)\}<\/p>/, "<p className=\"ez-path-lead\">{ezT('path.home.lead')}</p><p>{ezT('path.home.note')}</p>")), { name: 'AssertionError' });
    assert.throws(() => checkPathHome(change(home, /search: true, done:/, 'search: true, chips: stations, done:')), { name: 'AssertionError' });
    assert.throws(() => checkPathHome(change(home, /chips: sciences,/, 'chips: stations,')), { name: 'AssertionError' });
    assert.throws(() => checkPathHome(change(home, /onClick=\{ch\.open\}/, 'onClick={ch.open} disabled={!ch.lit}')), { name: 'AssertionError' });
  });
  await test('mutant killed: lit when opened, at another mark, by part of the lessons; a station or a science lit early', () => {
    const [home, done, station, sci] = ['EzZadPathHome', 'ezPathTextDone', 'ezPathStationDone', 'ezPathSciDone'].map(n => top.get(n));
    const [road, exam, catchUp, passed] = ['EzZadRoad', 'EzZadMatnExam', 'ezZadExamCatchUp', 'ezPathPassed'].map(n => top.get(n));
    const with_ = (i, code) => { const a = [home, done, station, sci, road, exam, catchUp, passed]; a[i] = code; return a; };
    assert.throws(() => checkPathHome(...with_(1, change(done, /lessons\.every\(L => !!m\.heard\?\.\[L\.n\]\)/, 'lessons.some(L => !!m.heard?.[L.n])'))), { name: 'AssertionError' });
    assert.throws(() => checkPathHome(...with_(7, change(passed, /sc\.correct \* 5 >= sc\.total \* 4/, 'sc.correct >= Math.floor(sc.total * 0.8)'))), { name: 'AssertionError' });
    assert.throws(() => checkPathHome(...with_(7, change(passed, /sc\.correct \* 5 >= sc\.total \* 4/, 'sc.correct >= Math.max(1, sc.total - 1)'))), { name: 'AssertionError' });
    assert.throws(() => checkPathHome(...with_(7, change(passed, /sc\.correct \* 5 >= sc\.total \* 4/, 'sc.correct * 5 > sc.total * 4'))), { name: 'AssertionError' });
    assert.throws(() => checkPathHome(...with_(1, change(done, /return m\.exam === true \|\| ezPathPassed\(m\.lastScore\);/, 'return ezPathPassed(m.lastScore);'))), { name: 'AssertionError' });
    assert.throws(() => checkPathHome(...with_(1, change(done, /const m = \(rec \|\| ezZadRead\(\)\)\.matn\?\.\[item\.t\] \|\| \{\};/, 'const m = (rec || ezZadRead()).matn?.[item.t] || {}; if (m.recording) return true;'))), { name: 'AssertionError' });
    assert.throws(() => checkPathHome(...with_(2, change(station, /st\.lessons\.every\(/, 'st.lessons.some('))), { name: 'AssertionError' });
    assert.throws(() => checkPathHome(...with_(3, change(sci, /can\.length > 0 && /, ''))), { name: 'AssertionError' });
    assert.throws(() => checkPathHome(...with_(3, change(sci, /\.filter\(t => ezPathFinishable\(t, src\)\)/, ''))), { name: 'AssertionError' });
  });
  await test('mutant killed: the gate lit on entering, the next lamp ringed, the marker not written, written twice or cleared', () => {
    const args = ['EzZadPathHome', 'ezPathTextDone', 'ezPathStationDone', 'ezPathSciDone', 'EzZadRoad', 'EzZadMatnExam', 'ezZadExamCatchUp', 'ezPathPassed'].map(n => top.get(n));
    const css = fs.readFileSync(path.join(root, 'tools/ez110/css/71-zad.css'), 'utf8');
    const at = (i, code) => { const a = args.slice(); a[i] = code; return a; };
    assert.throws(() => checkPathHome(...at(4, change(args[4], /const done=ezPathStationDone\(item\.station,approved\)/, 'const done=item.station.lessons.some(n=>approved.includes(n))'))), { name: 'AssertionError' });
    assert.throws(() => checkPathHome(...args, change(css, /(\.ez-zad-lamp\.is-next \{)outline:0;/, '$1outline:2px solid #E9B93B;')), { name: 'AssertionError' });
    assert.throws(() => checkPathHome(...at(5, change(args[5], /\n[^\n]*\n    if\(ezPathPassed\(\{correct,total\}\)[^\n]*\};/, '};'))), { name: 'AssertionError' });
    assert.throws(() => checkPathHome(...at(6, change(args[6], /m\.exam !== true && /, ''))), { name: 'AssertionError' });
    assert.throws(() => checkPathHome(...at(6, change(args[6], /ezZadMatnMark\(t, 'exam'\);/, "ezZadMatnMark(t, 'exam'); else if (m && m.exam === true && !ezPathPassed(m.lastScore)) m.exam = false;"))), { name: 'AssertionError' });
    assert.throws(() => checkPathHome(...args, change(css, /(\.ez-path-chips\.is-row i\.is-on \{)background:var\(--s1-lit-bg\);color:var\(--s1-lit\);/, '$1background:var(--s1-warm-bg);color:var(--s1-gold);')), { name: 'AssertionError' });
  });
  await test('SKY3: the Path world draws one night landscape with its navigation bar', () => {
    assert(top.get('EzwHome').includes('<EzZadSkyPath v={v}/>'));
    assert(top.get('EzwHome').includes('<EzwBar active={world} onMushaf={v.onOpenMushaf} />'));
    assert(!top.get('EzZadDetail').includes('<EzPathStructured') && !top.get('EzZadDetail').includes('<EzPathSelective'));
    assert(top.get('EzZadRoad').includes('data-sky-root={sky?.track}'));
    assert(top.get('EzZadSkyTabs').includes('aria-current={id===track?'));
    assert(top.get('ezZadSwitchSky').includes('history.replaceState'));
    assert(top.get('EzZadSkyOverview').includes('path.home.progress.aria'));
    assert(top.get('EzZadSkyOverview').includes('ezPathStationDone'));
    assert(top.get('EzZadSkyOverview').includes('(data.ladder?.books || []).map(book=>'));
    assert(top.get('EzZadSkyStructured').includes('ezPathTextDone(item,data,record)'));
    assert(top.get('EzZadSkyScienceSheet').includes('<EzPathRow'));
    assert(top.get('EzZadSkySelective').includes('ezPathFold(t.ar).includes(want)'));
  });
  await test('SIMPLE1 J: the night road draws its lamps once its header is final; the quote\'s face read by its own status', () => checkRoadStill());
  await test('mutant killed: the face taken as loaded, a quote shown without its face past the wait, the lamps drawn before the header', () => {
    const fontIn = top.get('ezZadQuoteFontIn'), ready = top.get('useEzZadRoadReady'), road = top.get('EzZadRoad');
    assert.throws(() => checkRoadStill(change(fontIn, /return !faces\.length \|\| faces\.some\(f => f\.status === 'loaded'\);/, 'return true;')), { name: 'AssertionError' });
    assert.throws(() => checkRoadStill(change(fontIn, /String\(f\.weight\) === '400' && /, '')), { name: 'AssertionError' });
    assert.throws(() => checkRoadStill(fontIn, change(ready, /shown\.current = !!\(quote && font\);/, 'shown.current = !!quote;')), { name: 'AssertionError' });
    assert.throws(() => checkRoadStill(fontIn, ready, change(road, /,visibility:ready\?undefined:'hidden'/, '')), { name: 'AssertionError' });
  });
  await test('SIMPLE1 K: a surah from a lesson: the lesson page\'s layer stands until the reader has drawn, with its back and the surah\'s name', () => checkSurahWait());
  await test('mutant killed: the layer that never steps away, the layer without its back, the layer over the paged reader', async () => {
    const code = top.get('EzwYhLesson');
    await assert.rejects(() => checkSurahWait(change(code, /const done = \(\) => requestAnimationFrame\(\(\) => requestAnimationFrame\(\(\) => \{ if \(live\) setDrawn\(true\); \}\)\);/, 'const done = () => {};')), { name: 'AssertionError' });
    await assert.rejects(() => checkSurahWait(change(code, /(<div className="ezw-yh-wait" data-ezw-wait="">[\s\S]*?)<button type="button" className="ezw-softbtn" onClick=\{ezikGoBack\}[^>]*><EzwIcon n="back" size=\{20\} \/><\/button>/, '$1')), { name: 'AssertionError' });
    await assert.rejects(() => checkSurahWait(change(code, /if \(reading != null && !MUSHAF_LAB_ON\) return <PagedMushaf startSurah=\{reading\} startPage=\{null\} onExit=\{ezikGoBack\} \/>;/, "if (reading != null && !MUSHAF_LAB_ON) return <div><PagedMushaf startSurah={reading} startPage={null} onExit={ezikGoBack} /><div data-ezw-wait=\"\" /></div>;")), { name: 'AssertionError' });
    await assert.rejects(() => checkSurahWait(change(code, /e\.origin === window\.location\.origin && /, '')), { name: 'AssertionError' });
    await assert.rejects(() => checkSurahWait(change(code, /Promise\.resolve\(im\.decode \? im\.decode\(\) : null\)\.then\(done, done\);/, 'done();')), { name: 'AssertionError' });
    await assert.rejects(() => checkSurahWait(change(code, /im = st && st\.querySelector\('img'\);/, "im = st && (st.classList.contains('list-only') ? { complete: true, naturalWidth: 1 } : st.querySelector('img'));")), { name: 'AssertionError' });
  });
  await test('SIMPLE1 Z: the forty opened by a text page\'s commentary step returns to the text page in one back', () => checkFortyDirect());
  await test('mutant killed: the inner back layer armed on a direct entry', () => {
    assert.throws(() => checkFortyDirect(change(top.get('ArbaeenScreen'), / && !direct, \(\) => setSelIdx/, ', () => setSelIdx')), { name: 'AssertionError' });
  });
  await test('SIMPLE1 ADDENDUM-3 and SKY3 ADDENDUM-2: labels fit, today has one door and location labels follow their own wrapping rules', () => checkAdd3());
  await test('mutant killed: a tab size under 11, words broken anywhere, wide button beside the row, city wrapping, a 1 px ring, the line on its own edge, or an unfitted placeholder or tile', () => {
    const day = top.get('EzZadDay'), fit = top.get('ezZadFitSize'), names = top.get('ezZadFitNames'), css = fs.readFileSync(path.join(root, 'tools/ez110/css/71-zad.css'), 'utf8');
    assert.throws(() => checkAdd3(day, change(fit, /Math\.max\(11, /, 'Math.max(6, ')), { name: 'AssertionError' });
    assert.throws(() => checkAdd3(day, fit, names, change(css, /hyphens:manual;\}/, 'hyphens:auto;}')), { name: 'AssertionError' });
    assert.throws(() => checkAdd3(change(day, / && !r\.complete\)/, ')')), { name: 'AssertionError' });
    assert.throws(() => checkAdd3(day, fit, names, change(css, /(\.ezw-loc > span \{[^}]*?)white-space:nowrap;/, '$1white-space:normal;')), { name: 'AssertionError' });
    assert.throws(() => checkAdd3(change(day, /defaultPlace\?' is-default-place':''/, "defaultPlace?'':''")), { name: 'AssertionError' });
    assert.throws(() => checkAdd3(day, fit, names, change(css, /(:has\(textarea:focus\) > \.ez-hit > div:first-child \{)border-block-width:2px;/, '$1border-block-width:1px;')), { name: 'AssertionError' });
    assert.throws(() => checkAdd3(day, fit, names, change(css, /\.ez-zad-line \{margin-inline:calc\(max\(12px, \(100% - var\(--ezc-measure, 880px\)\) \/ 2\) \+ 4px\);\}/, '.ez-zad-line {margin-inline:16px;}')), { name: 'AssertionError' });
    assert.throws(() => checkAdd3(day, fit, names, css, change(source, /\n  useEzZadFit\(inputElRef, [^\n]*/, '')), { name: 'AssertionError' });
    assert.throws(() => checkAdd3(day, fit, change(names, /while \(count > 2 &&/, 'while (count > 4 &&')), { name: 'AssertionError' });
    assert.throws(() => checkAdd3(day, fit, names, css, source, change(top.get('EzwBar'), / useEzZadFit\(navRef, [^\n]*/, '')), { name: 'AssertionError' });
    assert.throws(() => checkAdd3(day, fit, names, css, source, top.get('EzwBar'), change(top.get('ezZadFitTabs'), /cs, room, false\)/, 'cs, room, true)')), { name: 'AssertionError' });
  });
  await test('SIMPLE1 ADDENDUM-4: the night road\'s lamps on the sky (no page-button ground), three header buttons beside the arrow', () => checkAdd4());
  await test('mutant killed: the page-button rule back on the road, its disabled rule back, the Path icon beside the arrow', () => {
    const css = fs.readFileSync(path.join(root, 'tools/ez110/css/71-zad.css'), 'utf8'), road = top.get('EzZadRoad');
    assert.throws(() => checkAdd4(change(css, /\.ez-zad-page button:not\(:where\(\.ez-zad-road \*\)\) \{font/, '.ez-zad-page button {font')), { name: 'AssertionError' });
    assert.throws(() => checkAdd4(change(css, /\.ez-zad-page button:not\(:where\(\.ez-zad-road \*\)\):disabled/, '.ez-zad-page button:disabled')), { name: 'AssertionError' });
    assert.throws(() => checkAdd4(css, change(road, /\.filter\(\(\[id\]\)=>!\(\(back \|\| sky\) && id==='roads'\)\)/, '')), { name: 'AssertionError' });
  });
  await test('SIMPLE1 Z: back from a lesson, the map or the sort opened on the night road lands on the road, by one entry each', () => checkParkRoad());
  await test('mutant killed: the sheet parked with the road, the park never put back after a layer, the history call back before a layer', () => {
    const park = top.get('ezZadParkChain'), visit = top.get('ezZadVisit'), native = top.get('ezZadNative');
    assert.throws(() => checkParkRoad(change(park, /chain\.slice\(0, i \+ 1\)/, 'chain')), { name: 'AssertionError' });
    assert.throws(() => checkParkRoad(park, change(visit, /\n  ezZadParkHost\(screen\);[^\n]*/, '')), { name: 'AssertionError' });
    assert.throws(() => checkParkRoad(park, visit, change(native, / && !EZIK_RESUME_APP_LAYERS\[route\]/, '')), { name: 'AssertionError' });
  });
  await test('JUZ1 D: the ladder has the deck\'s 23 books in order with one open; an old view opens it at its top', () => checkLadder());
  await test('JUZ1 C: a lesson shows exactly its file\'s words, its verses are the mushaf\'s text, its times never go back', () => { assert(checkJuzWords() > 0); });
  await test('JUZ1 C: the lesson page reads its own file only, names the source, and shows nothing a machine heard', () => checkJuzPage());
  await test('JUZ1 A2: the mushaf\'s words stand only where every last vowel agrees, and a phrase the surah repeats lights the verse its reference or its part names', () => {
    const seen = checkJuzPlaces(); assert(seen.kept > 0 && seen.single > 0 && seen.repeated > 1);
  });
  await test('JUZ1 A4: a verse printed between braces lights the surah above and is shown in the mushaf\'s words; another reading does neither', () => {
    const seen = checkJuzBraces(); assert(seen.shown > 1 && seen.other > 0 && seen.words > 6);
  });
  await test('mutant killed: a verse in braces left dark, half replaced, or another reading lit', () => {
    const cut = juzLessonFiles('').filter(x => x.n === 82), fault = (f, word) => { const d = js(cut); f(d[0].text); assert.throws(() => checkJuzBraces(d), e => e.name === 'AssertionError' && e.message.includes(word)); };
    assert.equal(cut.length, 1); const v = cut[0].text.verses.find(x => x.a === 8), other = cut[0].text.w.findIndex(w => w.startsWith('{'));
    assert(v && other >= 0 && other < v.from);
    fault(t => { t.point = t.point.filter(([i]) => i < v.from || i > v.to); t.verses = t.verses.filter(x => x.a !== 8); }, 'stays dark');   // the second edition
    fault(t => { t.point = t.point.filter(([i]) => i !== v.to); }, 'stays dark');
    fault(t => { t.point.find(([i]) => i === v.from + 2)[1] -= 6; }, 'over the words he recites');
    fault(t => { t.verses.find(x => x.a === 8).from++; }, 'their two braces');
    fault(t => { t.point.push([other, t.point[0][1]]); }, 'nothing above is lit');
  });
  await test('JUZ1 B: what was played adds up over the sittings', () => { assert(checkJuzHeard()); });
  await test('mutant killed: a word with another surah\'s vowel, another verse\'s light, a jump counted as heard, the spans lost, the buttons turned', () => {
    const cut = juzLessonFiles('').filter(x => x.n === 84), quran = JSON.parse(fs.readFileSync(path.join(root, 'quran-uthmani.json'), 'utf8')), code = lift(['ezJuzSpans', 'ezJuzSave']), lesson = top.get('EzZadJuzLesson');
    const fault = (f, word) => { const d = js(cut); f(d[0].text); assert.throws(() => checkJuzPlaces(d), e => e.name === 'AssertionError' && e.message.includes(word)); };
    assert.equal(cut.length, 1);
    const other = quran['9:43'].split(' ')[4];   // the first edition put this word of 9:43 over the word of 84:2
    fault(t => t.verses.push({ from: 5, to: 5, s: 9, a: 43, b: 43, text: other }), 'one word quoted from another surah');
    fault(t => { t.w[4] = 'x'; t.verses.push({ from: 5, to: 6, s: 9, a: 43, b: 43, text: other + ' ' + t.w[6] }); }, 'ends with the same vowel');
    fault(t => { const v = t.verses.find(x => x.a === 5); v.a = v.b = 2; }, 'its reference says 5');
    fault(t => { const v = t.verses.find(x => x.a === 5), p = t.point.find(([i]) => i === v.from + 1); p[1]++; }, 'never its neighbour');
    fault(t => { const v = t.verses.find(x => x.a === 5); for (let i = v.to + 1; t.k[i] === 'r'; i++) t.k[i] = ''; }, 'its part explains 2');
    assert.throws(() => checkJuzHeard(change(code, /a<=last\[1\]/, 'true')), { name: 'AssertionError' });
    assert.throws(() => checkJuzHeard(change(code, /ezJuzSpans\(all\[n\],played\)/, 'ezJuzSpans([],played)')), { name: 'AssertionError' });
    assert.throws(() => checkJuzHeard(change(code, />=\.9/, '>=.8')), { name: 'AssertionError' });
    assert.throws(() => checkJuzPage(change(change(lesson, /ezJuzT\('back15'\)/, "ezJuzT('swap')"), /ezJuzT\('forward15'\)/, "ezJuzT('back15')")), { name: 'AssertionError' });
  });
  await test('mutant killed: a second open book, a book out of order, a soon book that opens, an old view kept', () => {
    const data = JSON.parse(fs.readFileSync(path.join(root, 'path-data/ladder.json'), 'utf8')), road = top.get('EzZadSkyLadder'), books = data.books;
    assert.throws(() => checkLadder({ ...data, base: 'https://lib.ezik.app/audio/path/juz-amma/' }), { name: 'AssertionError' });
    assert.throws(() => checkLadder({ ...data, texts: data.base }), { name: 'AssertionError' });
    assert.throws(() => checkLadder({ ...data, books: books.map(b => b.n === 2 ? { ...b, open: true } : b) }), { name: 'AssertionError' });
    assert.throws(() => checkLadder({ ...data, books: [books[1], books[0]].concat(books.slice(2)) }), { name: 'AssertionError' });
    assert.throws(() => checkLadder(data, change(road, /if \(book\.open\) ezZadPush\('juzBook', \{\}\); else tell\(/, "if (book) ezZadPush('juzBook', {}); else tell(")), { name: 'AssertionError' });
    assert.throws(() => checkLadder(data, road, change(lift(['EZ_ZAD_SKY_TRACKS', 'ezZadSkyTrack', 'ezZadNewPage', 'ezZadChainPut']), /if \(chain\[0\]\?\.id === 'structured' && !chain\[0\]\.ladder\)/, 'if (false)')), { name: 'AssertionError' });
  });
  await test('mutant killed: a word left out, a verse drawn from the transcript, a changed verse, a word lit without a transcript, a machine\'s text in the file', () => {
    const code = lift(['ezJuzWord', 'ezJuzNumber', 'ezJuzFlow']), files = juzLessonFiles(), again = f => { const d = js(files); f(d.find(x => x.text)); return d; };
    assert.throws(() => checkJuzWords(change(code, /const v = first\.get\(j\);/, 'const v = first.get(j); if (j === 2) continue;'), files), { name: 'AssertionError' });
    assert.throws(() => checkJuzWords(change(code, /const v = first\.get\(j\);/, 'const v = null;'), files), { name: 'AssertionError' });
    assert.throws(() => checkJuzWords(code, again(d => { const v = d.text.verses[0]; v.text = v.text.split(' ').reverse().join(' '); })), { name: 'AssertionError' });
    assert.throws(() => checkJuzWords(code, again(d => { d.untold = [[0, d.dur * 100]]; d.untoldAt = [0]; })), { name: 'AssertionError' });
    assert.throws(() => checkJuzWords(code, again(d => { d.text.heard = []; })), { name: 'AssertionError' });
    assert.throws(() => checkJuzPage(change(top.get('EzZadJuzLesson'), /if \(at!==null\) goTo/, 'goTo')), { name: 'AssertionError' });
  });
  console.log('Zad regression: ' + passes + ' passed, ' + failures + ' failed.');
  if (failures) process.exitCode = 1;
}
main().catch(e => { console.error(String(e.message).replace(/[^\x20-\x7e]/g, '?')); process.exitCode = 1; });

