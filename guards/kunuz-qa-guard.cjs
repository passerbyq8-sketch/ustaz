// kunuz-qa-guard.cjs -- the defects of the Kunuz mobile QA (order KUNUZ-FULL-QA-ORDER-2026-10-18) stay fixed. ASCII output only.
// usage: node guards/kunuz-qa-guard.cjs
//
// Every defect the QA proved on production and fixed in the five Kunuz pages is held here, so none comes back silently:
//   Q1 the fix of each defect is in its page: fragments that must be there (the fix) and fragments that must not (the defect)
//   Q2 the double tap of the board, run as it ships (the page's script in the mini DOM of guards/kunuz-sim): a second touch
//      within the settle time of a reveal, an award or a tile does nothing, a later one acts, and a tap with no event time
//      (the simulator's) is never refused
//   Q3 the grey of every Kunuz page reads at 4.5:1 on white
//   Q4 the gate bites: every "must" fragment removed, and every "must not" fragment put back, is caught by Q1; the board's settle
//      check removed is caught by Q2
// The four owner decisions of the QA (KUNUZ-QA-DECISIONS-ORDER-2026-10-19):
//   Q5 Ghaws: the Nokhtha's letter is the answer's first real letter, never a mark (KUNUZ-LEVELS-POETRY-ORDER-2026-10-19, A),
//      and it hides in every question that letter cannot help (the page's nokhBlind() over the whole bank against
//      this guard's own rule, and a dive where it hides and where it hints); the Seeb is a sign, not a control, and still saves
//      once. Harb on one device: «إنهاء اللعبة» asks on the first tap and ends on the second with the standing of that moment
//   Q6 Hanna Laha as shipped in hanna-laha/: no aria string carries a question count; the disc reads available / spent
//   Q7 the no-question-number scans of kunuztest, kunuzboard and kunuznorepeat read every attribute a screen reader speaks
//   Q8 each of these fixes taken back is caught
// Kunuz rest 55 (owner decision 8, 2026-12-02):
//   Q9 the board results show the suggestions button for an Arabic and an English reader; the sheet POSTs (stubbed) exactly
//      type, text, session and appv to /api/feedback, with the device header; each answer is told as what it is
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const { VER, El, Txt, parseInto } = require('./kunuz-sim/dom.cjs');
const REPO = path.join(__dirname, '..');
const ascii = (s) => String(s).replace(/[^\x00-\x7f]/g, '?');
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const PAGES = ['quest.html', 'quest-ghaws.html', 'quest-harb.html', 'quest-test.html', 'quest-board.html', 'quest-i18n.js'];
const TEXT = {}; PAGES.forEach((f) => { TEXT[f] = read(f); });

const results = [];
function report(id, name, fails, info) {
  results.push({ id, ok: !fails.length });
  console.log((fails.length ? 'FAIL ' : 'PASS ') + id + ' ' + name + (info ? ' :: ' + ascii(info) : ''));
  fails.slice(0, 12).forEach((m) => console.log('   - ' + ascii(m)));
}

// ---------- Q1: each fix in its page ----------
// { id, file, must: [fragments of the fix], not: [fragments of the defect] }
const FIXES = [
  { id: 'HUB-ru', file: 'quest-i18n.js', must: ['Пять игр из вопросов Ezik'], not: ['Пять игры'] },
  // the games' translations: per-language number patterns (they returned English to every reader), the three pearling terms
  // in their meaning (not cannonball / float / keeper), the back arrow of a left-to-right reader pointing left
  { id: 'I18N', file: 'quest-i18n.js', must: ['var LOC =', '"← Back"', '"The Hauler"', '"The Great Pearl"', '"The Homecoming"'],
    not: ['"The Cannonball"', '"The Float"', '"The Keeper"', '"→ Back"'] },
  { id: 'RESET-44', file: 'quest-ghaws.html', must: ['.seenfoot button{background:none;border:0;min-height:44px;'] },
  { id: 'RESET-44-harb', file: 'quest-harb.html', must: ['.seenfoot button{background:none;border:0;min-height:44px;'] },
  { id: 'VERDICT', file: 'quest-ghaws.html', must: ['x.className="chip"+(x===b?" on":"")', '.quick{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));'] },
  { id: 'VERDICT-harb', file: 'quest-harb.html', must: ['x.className="chip"+(x===b?" on":"")', '.quick{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));'] },
  { id: 'BOARD-01/02', file: 'quest-board.html', must: ['function tooSoon(e){return !!(e&&e.timeStamp)&&e.timeStamp-P.ts<SETTLE_MS}',
    'if(!G||G.cur||P.open||tooSoon(e))return;', 'if(!P.open||!P.revealed||!G||tooSoon(e))return;', 'P.revealed=true;stamp(e);paintQ();',
    'b.onclick=function(e){give(i,e)};', 'return function(e){openQ(s,e)}'] },
  { id: 'BOARD-03', file: 'quest-board.html', must: ['if(G&&!BE.over(G)&&BE.played(G)&&$("quit").dataset.arm!=="1"'] },
  { id: 'BOARD-04', file: 'quest-board.html', must: ['if(q==="rnd"&&S.cats.length<BE.MIN_CATS)$("tally").textContent=spentText()'] },
  { id: 'GHAWS-01', file: 'quest-ghaws.html', must: ['id!=="cfg"&&id!=="how";}', 'if(id==="how"){if(!atCfg){try{history.pushState({kz:"how"}', 'else if(k==="how"){'] },
  { id: 'GHAWS-02', file: 'quest-ghaws.html', must: ['td.textContent=v;'], not: ['body.innerHTML+="<tr><td>"+c.n'] },
  { id: 'GHAWS-03', file: 'quest-ghaws.html', must: ['margin:8px 0 4px;overflow-wrap:anywhere}', 'inp.placeholder="غوّاص "+ar(i+1);inp.maxLength=24;'] },
  { id: 'GHAWS-04', file: 'quest-ghaws.html', must: ['if(!$("dive").classList.contains("hidden")){stopB();clearT();S.lock=true;S.ending=true;deep(0)}'] },
  { id: 'GHAWS-05', file: 'quest-ghaws.html', must: ['#dive{flex-direction:row;max-width:none}'] },
  { id: 'GHAWS-06', file: 'quest-ghaws.html', must: ['.slice(0,Math.min(2,S.cur[4].length-2))'] },
  { id: 'GHAWS-09', file: 'quest-ghaws.html', must: ['.shell{flex:1 1 0;min-width:0;'] },
  { id: 'GHAWS-10', file: 'quest-ghaws.html', must: ['Array.from(p.n.trim())[0]'], not: ['p.n.trim().charAt(0)'] },
  { id: 'GHAWS-11', file: 'quest-ghaws.html', must: ['cursor:pointer;min-width:44px;min-height:44px}', '#verdict .chip{min-width:44px}'] },
  { id: 'GHAWS-14', file: 'quest-ghaws.html', must: ['inset-inline-start:14px', 'id="qtext" dir="auto"'], not: ['text-align:right', 'text-align:left'] },
  { id: 'GHAWS-15', file: 'quest-ghaws.html', must: ['textContent=seenLeft(null)<1?spentText().join(" — "):'] },
  { id: 'GHAWS-16', file: 'quest-ghaws.html', not: ['>الرئيسة<'] },
  { id: 'TEST-01', file: 'quest-test.html', must: ['SETTLE_MS', 'function tooSoon(e)'] },
  { id: 'TEST-02', file: 'quest-test.html', must: ['overflow-wrap:anywhere'] },
  { id: 'TEST-03', file: 'quest-test.html', must: ['if(history.state&&history.state.kz==="play")history.back()'] },
  { id: 'TEST-04', file: 'quest-test.html', must: ['"bdi"'] },
  { id: 'TEST-05', file: 'quest-test.html', must: ['spentText().join(" — ")'] },
  { id: 'HARB-01', file: 'quest-harb.html', must: ['ws.send("ping")', 'kaStop();ka=setInterval('] },
  { id: 'HARB-02', file: 'quest-harb.html', must: ['){quitFight();stopFx();stop()}', '  quitFight();stopFx();stop();T.lock=false;'] },
  { id: 'HARB-03', file: 'quest-harb.html', must: ['if(G.busy||tooSoon(e))return;', 'function tooSoon(e){return !!(e&&e.timeStamp)&&e.timeStamp-TURN_TS<SETTLE_MS}'] },
  { id: 'HARB-04', file: 'quest-harb.html', must: ['.winmap{overflow:hidden}', '.winmap .mapbox{height:100%}'] },
  { id: 'HARB-05', file: 'quest-harb.html', must: ['id!=="how"&&!isL1(id);}', 'window.kzHowBack=function(){'] },
  { id: 'HARB-06', file: 'quest-harb.html', must: ['$("winName").textContent="تعادل بين "+tn.join(" و");'] },
  { id: 'HARB-07', file: 'quest-harb.html', must: ['if(G.cats.length<3)preset("mix");'], not: ['if(G.cats.length!==12)preset("mix")'] },
  { id: 'HARB-08', file: 'quest-harb.html', must: ['<b>\'+esc(who.n)+"</b>'], not: ['<b>\'+who.n+"</b>'] },
  { id: 'HARB-11', file: 'quest-harb.html', must: ['#war.fight .mapbox{height:max(64px,20vh);'] },
  { id: 'HARB-12', file: 'quest-harb.html', must: ['.sw{height:44px;min-width:44px;', '#verdict .chip{min-width:44px}'] },
  { id: 'HARB-14', file: 'quest-harb.html', must: ['function mt(ms){return RMQ&&RMQ.matches?0:ms}'] },
  { id: 'HARB-15', file: 'quest-harb.html', must: ['$("catTally").textContent=spentText().join(". ")'] },
  // KUNUZ-QA-DECISIONS (2026-10-19): the four owner decisions of the QA
  { id: 'GHAWS-07', file: 'quest-ghaws.html', must: ['.tool.blind{display:none}', 'if(k==="nokh")t.classList.toggle("blind",nokhBlind())', 'if(k==="nokh"){if(nokhBlind())return;'] },
  { id: 'GHAWS-08', file: 'quest-ghaws.html', must: ['<div class="gear" id="seebGear">'], not: ['data-tool="seeb"'] },
  { id: 'HARB-09', file: 'quest-harb.html', must: ['<div class="wtop hidden" id="wTop"><button type="button" class="tbexit" id="endWar">إنهاء اللعبة</button></div>',
    'if($("endWar").dataset.arm!=="1"){armEnd(true);return}', 'victory(leader(),"أُنهيت اللعبة","quit")',
    // the row's height comes out of the map, never out of the question; on a short landscape screen it floats on the map corner
    '#war.solo.fight .mapbox{height:calc(max(200px,40vh) - 53px);', '#war.solo.fight .mapbox{height:calc(max(150px,30vh) - 53px);',
    '#war .wtop{position:absolute;top:0;left:0;'] },
  { id: 'HARB-09-i18n', file: 'quest-i18n.js', must: ['"End the game"', '"Sure? Tap to end"', '"The game was ended"'] },
  { id: 'HARB-16', file: 'quest-harb.html', must: ['" فاز بـ"+cntI(count(i))'], not: ['>الرئيسة<'] },
];
function checkQ1(T) {
  const f = [];
  for (const x of FIXES) {
    const t = T[x.file];
    (x.must || []).forEach((m) => { if (t.indexOf(m) < 0) f.push(x.id + ' fix missing: ' + m.slice(0, 70)); });
    (x.not || []).forEach((m) => { if (t.indexOf(m) > -1) f.push(x.id + ' defect back: ' + m.slice(0, 70)); });
  }
  return f;
}
const q1 = checkQ1(TEXT);
report('Q1', 'every QA fix is in its page and no fixed defect is back', q1, 'defects=' + FIXES.length + ' fragments=' + FIXES.reduce((n, x) => n + (x.must || []).length + (x.not || []).length, 0));

// ---------- Q1b: an Arabic reader loads no game table; every other reader loads exactly its own ----------
{
  const f = [];
  const { split, languages } = require('../tools/tr4-quest-i18n.cjs');
  const source = read('quest-i18n.js'), model = read('quest-theme/model.js'), sw = read('quest-sw.js');
  const codes = languages(source);
  codes.forEach((c) => { if (split(source, c) !== read('quest-i18n/' + c + '.js')) f.push('quest-i18n/' + c + '.js is not the cut of quest-i18n.js: run tools/tr4-quest-i18n.cjs'); });
  const list = /'ta am [a-z ]+'/.exec(model);
  if (!list || list[0].slice(1, -1).split(' ').sort().join() !== codes.slice().sort().join()) f.push('the list in model.js is not the languages of the table');
  ['quest.html', 'quest-ghaws.html', 'quest-harb.html', 'quest-test.html', 'quest-board.html'].forEach((p) => { if (read(p).includes('quest-i18n')) f.push(p + ' loads a table for every reader'); });
  if (/'\/quest-i18n/.test(sw.slice(sw.indexOf('const SHELL'), sw.indexOf('importScripts')))) f.push('the worker installs a table for every reader');
  const load = (code) => { const out = []; new Function('window', 'document', 'global', model.slice(model.indexOf('(function () {\n    if (typeof document'), model.indexOf("})();\n") + 5))(0, { write: (x) => out.push(x) }, { localStorage: { getItem: () => code }, location: { pathname: '/quest.html' } }); return out; };
  [null, '', 'ar', 'xx'].forEach((c) => { if (load(c).length) f.push('reader ' + c + ' loads a table'); });
  if (load('en').length !== 1 || !load('en')[0].includes('/quest-i18n/en.js')) f.push('an English reader does not load the English table');
  report('Q1b', 'an Arabic reader loads no game table and each other language loads its own cut', f, 'languages=' + codes.length);
}

// ---------- Q1c: the question translations write 0-9 (owner decision 13, 2026-12-01; Kunuz rest 54-A) ----------
// Every value of the translated question layer (core items: question, options, explanation; room-text values; pack q,
// choices, why) in am, en, fa and om holds no Arabic-Indic (U+0660-0669) or Persian (U+06F0-06F9) digit. Keys, ids and
// stamps are hashes or ids and are not read. A digit put back in one value is caught (the check bites).
function checkQ1c(readJson) {
  const f = []; let values = 0, files = 0;
  const BAD = /[\u0660-\u0669\u06f0-\u06f9]/;
  const see = (file, where, s) => { values++; if (typeof s === 'string' && BAD.test(s)) f.push(file + ' ' + where + ' holds a digit outside 0-9'); };
  for (const l of ['am', 'en', 'fa', 'om']) {
    const base = 'lang/content/' + l + '/';
    const list = ['core.json', 'room-text.json'].concat(fs.readdirSync(path.join(REPO, base, 'packs')).filter((x) => x.endsWith('.json')).map((x) => 'packs/' + x));
    for (const rel of list) {
      if (!fs.existsSync(path.join(REPO, base, rel))) continue;
      const j = readJson(base + rel); files++;
      if (j.items) for (const id of Object.keys(j.items)) { const r = j.items[id]; see(base + rel, id + ' q', r[0]); (r[1] || []).forEach((c, i) => see(base + rel, id + ' c' + i, c)); see(base + rel, id + ' why', r[2]); }
      if (j.keys) for (const k of Object.keys(j.keys)) see(base + rel, k, j.keys[k]);
      if (j.qs) for (const q of j.qs) { see(base + rel, q.id + ' q', q.q); (q.choices || []).forEach((c, i) => see(base + rel, q.id + ' c' + i, c)); see(base + rel, q.id + ' why', q.why); }
    }
  }
  return { f, values, files };
}
{
  const cache = {}; const readJson = (rel) => (cache[rel] = cache[rel] || JSON.parse(read(rel)));
  const r = checkQ1c(readJson);
  // the check bites: one digit put back in a pack option and in a core question
  const mut = (rel, edit) => checkQ1c((x) => { const j = JSON.parse(JSON.stringify(readJson(x))); if (x === rel) edit(j); return j; }).f.length;
  if (!mut('lang/content/en/packs/kunuz-pack-historical-events.json', (j) => { j.qs[0].choices[0] = j.qs[0].choices[0] + String.fromCharCode(0x661); })) r.f.push('MUTANT SURVIVED: a pack option with U+0661');
  if (!mut('lang/content/fa/core.json', (j) => { const k = Object.keys(j.items)[0]; j.items[k][0] = String.fromCharCode(0x6f2) + j.items[k][0]; })) r.f.push('MUTANT SURVIVED: a core question with U+06F2');
  report('Q1c', 'the question translations (core, room-text, packs; am en fa om) write 0-9', r.f, 'files=' + r.files + ' values=' + r.values + ' mutants=2');
}

// ---------- Q2: the board's double tap, run as it ships ----------
const G_SRC = fs.readFileSync(path.join(__dirname, 'kunuz-sim', 'world.cjs'), 'utf8');
const wa = G_SRC.indexOf('// ---------- world ----------'), wb = G_SRC.indexOf('// ---------- synthetic bank');
let WORLD = G_SRC.slice(wa, wb);
if (wa < 0 || wb < 0 || WORLD.split('DATA, Math: M,').length !== 2) throw new Error('kunuz-sim world section not as expected');
WORLD = WORLD.replace('DATA, Math: M,', 'DATA, localStorage: o.storage, Math: M,').replace(/\bM\.random = R\b/, 'M.random = getR()');
// a fixed seed, as the other kunuz guards use: the run is the same every time
function prng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const RND = prng(7);
const makeWorld = new Function('fs', 'vm', 'VER', 'El', 'Txt', 'parseInto', 'getR', WORLD + '\nreturn makeWorld;')(fs, vm, VER, El, Txt, parseInto, () => RND);
const DATA0 = new Function(read('quest-data/kunuz-bank-3147.js') + ';return DATA;')();
function Store() { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } }; }
function srcOf(t) {
  const sa = t.lastIndexOf('<script>'), sb = t.indexOf('</script>', sa), bs = t.indexOf('<body>') + 6, be = t.indexOf('<script', bs);
  return { DATA: JSON.parse(JSON.stringify(DATA0)), ENGINE: t.slice(sa + 8, sb), BODY: t.slice(bs, be) };
}
function checkQ2(pageText) {
  const f = [];
  const src = srcOf(pageText); const W = makeWorld(src, src.DATA, ['cfg', 'play', 'end'], { reduce: true, storage: Store() });
  const C = W.ctx, $ = W.$;
  W.tap(W.doc.querySelector('[data-q="rnd"]'), 'rnd'); W.tap($('startBtn'), 'start');
  const free = () => W.doc.querySelectorAll('#board .pt').filter((b) => W.shown(b) && !b.disabled);
  const ev = (ts) => ({ timeStamp: ts, type: 'click' });
  const score = () => C.G.teams.map((t) => t.score).join(',');
  free()[0].onclick(ev(1000));
  if (!C.P.open) f.push('a tile tap did not open its question');
  $('revealBtn').onclick(ev(2000));
  if (!C.P.revealed) f.push('reveal did not reveal');
  const s0 = score(); const award = () => W.doc.querySelector('#award button[data-t="0"]');
  award().onclick(ev(2090));
  if (!C.P.open || score() !== s0) f.push('the second touch of a double tap on reveal gave points (BOARD-02)');
  award().onclick(ev(2600));
  if (C.P.open || score() === s0) f.push('an award 600 ms after the reveal was refused');
  free()[0].onclick(ev(2690));
  if (C.P.open || (C.G && C.G.cur)) f.push('the second touch of a double tap on an award opened the next tile (BOARD-01)');
  free()[0].onclick(ev(3200));
  if (!C.P.open) f.push('a tile 600 ms after the award was refused');
  // the simulator's taps carry no event time: never refused
  W.tap($('backBtn'), 'back'); W.tap(free()[0], 'tile'); W.tap($('revealBtn'), 'reveal'); W.tap(W.doc.querySelector('#nobody'), 'nobody');
  if (C.P.open) f.push('a tap with no event time was refused');
  f.push(...W.fails, ...W.errors.map((e) => 'page error: ' + String(e && e.message || e).slice(0, 80)));
  return f;
}
const q2 = checkQ2(TEXT['quest-board.html']);
report('Q2', 'board: a double tap acts once, a later tap acts, a timeless tap is never refused', q2, 'settle=350ms');

// ---------- Q3: the grey reads ----------
function lum(h) { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
function checkQ3(T) {
  const f = [];
  for (const p of PAGES.filter((x) => x.endsWith('.html'))) {
    const m = T[p].match(/--muted:(#[0-9A-Fa-f]{6})/);
    if (!m) { f.push(p + ' has no --muted'); continue; }
    const r = 1.05 / (lum(m[1]) + 0.05);
    if (r < 4.5) f.push(p + ' --muted ' + m[1] + ' is ' + r.toFixed(2) + ':1 on white');
  }
  return f;
}
report('Q3', 'the grey of every Kunuz page reads at 4.5:1 on white', checkQ3(TEXT), 'pages=5');

// ---------- Q4: the gate bites ----------
{
  const missed = []; let n = 0;
  for (const x of FIXES) {
    for (const m of x.must || []) {
      n++; const T = Object.assign({}, TEXT); T[x.file] = T[x.file].split(m).join('');
      if (!checkQ1(T).length) missed.push(x.id + ' must ' + m.slice(0, 40));
    }
    for (const m of x.not || []) {
      n++; const T = Object.assign({}, TEXT); T[x.file] = T[x.file] + '\n' + m;
      if (!checkQ1(T).length) missed.push(x.id + ' not ' + m.slice(0, 40));
    }
  }
  n++; const nb = TEXT['quest-board.html'].replace('function tooSoon(e){return !!(e&&e.timeStamp)&&e.timeStamp-P.ts<SETTLE_MS}', 'function tooSoon(e){return false}');
  if (nb === TEXT['quest-board.html'] || !checkQ2(nb).length) missed.push('Q2 settle removed');
  n++; const T3 = Object.assign({}, TEXT); T3['quest.html'] = T3['quest.html'].replace(/--muted:#[0-9A-Fa-f]{6}/, '--muted:#5D8398');
  if (!checkQ3(T3).length) missed.push('Q3 old grey');
  report('Q4', 'the gate bites: each fix removed and each defect put back is caught', missed.map((m) => 'MUTANT SURVIVED: ' + m), 'mutants=' + n + ' missed=' + missed.length);
}

// ---------- Q5-Q8: the four owner decisions of the QA (KUNUZ-QA-DECISIONS-ORDER-2026-10-19), run as they ship ----------
const stripAl = (s) => String(s).replace(/^ال/, '');
// the guard's own rule, written apart from the page (by Unicode class, the page by a list): only letters and digits count,
// never a mark, the tatweel, a direction mark, a space or a sign, and «ٱ» reads «ا». The hint is the first of them after «ال»;
// it cannot help when there is none, or when no wrong option still standing can be ruled out by it (with or without «ال»)
const bare = (s) => Array.from(String(s)).filter((c) => /[\p{L}\p{N}]/u.test(c) && c !== '\u0640').join('').replace(/\u0671/g, '\u0627');
const hintOf = (q) => stripAl(bare(q[4][q[5]])).charAt(0);
function blindByRule(q, dimmed, noOpts) {
  const h = hintOf(q);
  if (!h) return true;
  if (noOpts) return false;
  return !q[4].some((o, i) => i !== q[5] && !(dimmed && dimmed.has(i)) && bare(o).charAt(0) !== h && stripAl(bare(o)).charAt(0) !== h);
}
const BLIND_N = DATA0.qs.filter((q) => blindByRule(q)).length;
const pageErrors = (W, tag) => W.fails.concat(W.errors.map((e) => tag + ' page error: ' + String(e && e.message || e).slice(0, 80)));
function checkQ5(T) {
  const f = []; const info = {};
  // (a) Ghaws: the Nokhtha hides in a question it cannot help and works in the others; the Seeb is a sign, not a button
  {
    const src = srcOf(T['quest-ghaws.html']);
    const W = makeWorld(src, src.DATA, ['home', 'how', 'cfg', 'dive', 'end', 'board'], { reduce: true, storage: Store() });
    const C = W.ctx, $ = W.$;
    // every question of the bank, through the page's own function, against the rule above
    let pageBlind = 0, differ = 0;
    if (typeof C.nokhBlind !== 'function') f.push('GHAWS-07 the page has no nokhBlind()');
    else for (const q of C.DATA.qs) { C.S.cur = q; C.S.noOpts = false; const b = !!C.nokhBlind(); if (b) pageBlind++; if (b !== blindByRule(q)) differ++; }
    C.S.cur = null;
    // the hint itself, over the whole bank: never a mark, a space or a sign, and the very letter of the rule
    if (typeof C.nokhChar !== 'function') f.push('GHAWS-07 the page has no nokhChar()');
    else {
      let marks = 0, other = 0, ex = '';
      for (const q of C.DATA.qs) { const h = String(C.nokhChar(q)); if (h && !/^[\p{L}\p{N}]$/u.test(h) || h === '\u0640') { marks++; ex = ex || q[8] + ' ' + h; } else if (h !== hintOf(q)) { other++; ex = ex || q[8] + ' ' + h + '/' + hintOf(q); } }
      if (marks || other) f.push('GHAWS-07 the hint is a mark in ' + marks + ' answers and not the first letter in ' + other + ' (' + ex + ')');
      info.marks = marks;
    }
    // an answer with no letter at all (only marks and a sign): nothing to hint, so the Nokhtha hides
    C.S.cur = [0, 0, 1, '?', ['\u0640\u064C\u061F', 'ب', 'ت', 'ث'], 0, '', '', 'letterless']; C.S.noOpts = false;
    if (!C.nokhBlind() || !blindByRule(C.S.cur)) f.push('GHAWS-07 a letterless answer shows the Nokhtha');
    C.S.cur = null;
    if (pageBlind !== BLIND_N || differ) f.push('GHAWS-07 the page hides the Nokhtha in ' + pageBlind + ' questions, the rule in ' + BLIND_N + ' (' + differ + ' differ)');
    info.blind = pageBlind;
    W.tap(W.doc.querySelector('[data-go="cfg1"]'), 'solo'); W.tap(W.doc.querySelector('[data-q="rel"]'), 'rel');
    C.S.cap = 80; C.S.breath = 0; C.S.noOpts = false; W.tap($('goDive'), 'goDive');
    const nokh = W.doc.querySelector('.tool[data-tool="nokh"]');
    let seenBlind = 0, seenUseful = 0, hinted = 0;
    for (let g = 0; g < 80 && W.screen() === 'dive'; g++) {
      const sh = W.doc.querySelectorAll('#shells .shell').filter((e) => W.shown(e) && !e.disabled); if (!sh.length) break;
      W.tap(sh[0], 'shell'); const q = C.S.cur; if (!q) { f.push('GHAWS-07 a shell opened no question'); break; }
      const blind = blindByRule(q);
      if (!nokh || nokh.classList.contains('blind') !== blind) { f.push('GHAWS-07 nokh ' + (blind ? 'shown in a question it cannot help' : 'hidden in a question it helps') + ': ' + q[4].join(' | ')); break; }
      if (blind) { seenBlind++; const t0 = C.S.tools.nokh; if (nokh.onclick) nokh.onclick(); if (C.S.tools.nokh !== t0) f.push('GHAWS-07 a hidden Nokhtha still spends itself'); }
      else {
        seenUseful++;
        if (C.S.tools.nokh) {
          nokh.onclick(); hinted++; const w = $('why').textContent;
          if (C.S.tools.nokh || w.indexOf('«' + hintOf(q) + '»') < 0) f.push('GHAWS-07 a useful Nokhtha did not give its letter: ' + w.slice(0, 40));
        }
      }
      W.tap(W.doc.querySelectorAll('#opts button.opt').find((b) => +b.dataset.k === q[5]), 'right'); W.advance(2600);
    }
    if (!seenBlind || !seenUseful || !hinted) f.push('GHAWS-07 the dive met blind=' + seenBlind + ' useful=' + seenUseful + ' hinted=' + hinted + ' (needs each)');
    info.dive = seenBlind + '/' + seenUseful;
    // the Seeb: no button, no role, no tab stop, not one of the tools; it still saves once and shows itself spent
    const gear = $('seebGear');
    if (!gear) f.push('GHAWS-08 no #seebGear');
    else {
      if (gear.localName === 'button' || gear.getAttribute('role') || gear.hasAttribute('tabindex') || gear.classList.contains('tool') || gear.onclick)
        f.push('GHAWS-08 the Seeb is still a control: <' + gear.localName + '> role=' + gear.getAttribute('role') + ' tabindex=' + gear.getAttribute('tabindex'));
      if (W.doc.querySelector('[data-tool="seeb"]')) f.push('GHAWS-08 a [data-tool=seeb] control is back');
      const css = T['quest-ghaws.html'];
      if (/\.gear[^{]*:(hover|focus|active)/.test(css)) f.push('GHAWS-08 the Seeb has a hover/focus/pressed state');
      if (!/\.gear\{[^}]*cursor:default;/.test(css) || /\.gear\{[^}]*(border|background|min-height)/.test(css)) f.push('GHAWS-08 the Seeb looks like a button again (a pointer, a frame, a fill or a touch size)');
      // a wrong answer: the Seeb saves the diver once, and the sign shows it spent
      const W2 = makeWorld(src, src.DATA, ['home', 'cfg', 'dive', 'end'], { reduce: true, storage: Store() });
      W2.tap(W2.doc.querySelector('[data-go="cfg1"]'), 'solo'); W2.tap(W2.doc.querySelector('[data-q="rel"]'), 'rel');
      W2.ctx.S.cap = 20; W2.ctx.S.breath = 0; W2.ctx.S.noOpts = false; W2.tap(W2.$('goDive'), 'goDive');
      W2.tap(W2.doc.querySelectorAll('#shells .shell').filter((e) => W2.shown(e) && !e.disabled)[0], 'shell');
      const q2 = W2.ctx.S.cur;
      if (q2) { W2.tap(W2.doc.querySelectorAll('#opts button.opt').find((b) => +b.dataset.k !== q2[5]), 'wrong'); W2.advance(2600); }
      if (!q2 || W2.screen() !== 'dive' || W2.ctx.S.tools.seeb || !W2.$('seebGear').classList.contains('used')) f.push('GHAWS-08 the Seeb no longer saves once and shows itself spent');
      f.push(...pageErrors(W2, 'ghaws'));
    }
    f.push(...pageErrors(W, 'ghaws'));
  }
  // (b) Harb, one device: «إنهاء اللعبة» at the top, the first tap asks, the second ends with the standing of that moment
  {
    const src = srcOf(T['quest-harb.html']);
    const W = makeWorld(src, src.DATA, ['home', 'how', 'cfg', 'room', 'join', 'lobby', 'war', 'win', 'verdict'], { reduce: true, storage: Store() });
    const C = W.ctx, $ = W.$;
    W.tap(W.doc.querySelector('#home [data-go="cfg"]'), 'cfg'); W.tap(W.doc.querySelector('[data-q="rnd"]'), 'rnd'); W.tap($('startWar'), 'start');
    const b = $('endWar');
    if (W.screen() !== 'war' || !b || !W.shown(b)) f.push('HARB-09 no «إنهاء اللعبة» on the one-device war screen');
    else {
      if (b.textContent !== 'إنهاء اللعبة') f.push('HARB-09 the button says ' + b.textContent);
      W.tap(b, 'end 1');
      if (W.screen() !== 'war' || b.textContent !== 'متأكّدون؟ اضغطوا للإنهاء') f.push('HARB-09 the first tap did not ask: ' + W.screen() + ' ' + b.textContent);
      W.advance(400); if (W.shown(b)) W.tap(b, 'end 2');
      const lead = C.leader();
      if (W.screen() !== 'win' || $('winWhy').textContent !== 'أُنهيت اللعبة') f.push('HARB-09 the second tap did not end the war: ' + W.screen() + ' ' + $('winWhy').textContent);
      else {
        const top = C.G.players.map((p, k) => k).filter((k) => C.count(k) === C.count(lead) && C.banners(k) === C.banners(lead));
        const want = top.length > 1 ? 'تعادل بين ' + top.map((k) => C.G.players[k].n).join(' و') : C.G.players[lead].n;
        if ($('winName').textContent !== want) f.push('HARB-09 the result is not the standing of the moment: ' + $('winName').textContent + ' / ' + want);
      }
      if (W.screen() === 'win') { W.tap($('rematch'), 'rematch'); W.tap($('startWar'), 'start again'); }
      if (W.screen() !== 'war' || $('endWar').textContent !== 'إنهاء اللعبة' || !W.shown($('endWar'))) f.push('HARB-09 a new war does not start clean');
      // a room hides it: the room has its own way out (خروج) and the server rules its end
      if (T['quest-harb.html'].indexOf('$("war").insertBefore($("turnBar"),$("mapBox"));$("wTop").classList.add("hidden");') < 0) f.push('HARB-09 a room war no longer hides the one-device button');
    }
    f.push(...pageErrors(W, 'harb'));
  }
  return { f, info };
}
const q5 = checkQ5(TEXT);
report('Q5', 'Ghaws: the Nokhtha hides where it cannot help, the Seeb is a sign; Harb ends in two taps on one device', q5.f,
  'nokhBlind=' + q5.info.blind + '/' + DATA0.qs.length + ' hintMarks=' + q5.info.marks + ' diveBlindUseful=' + q5.info.dive);

// Q6: Hanna Laha as shipped in hanna-laha/: no aria string of its copy carries a count of the questions (only the seconds of
// the timer and a team's own option reveals), and the category disc reads available / spent
const HL_DIR = path.join(REPO, 'hanna-laha', 'assets');
const HL_ALLOWED = new Set(['time_left_aria', 'show_options_aria']);
function checkQ6(js) {
  const f = []; let n = 0;
  const re = /([A-Za-z_]*aria[A-Za-z_]*):`([^`]*)`/g; let m;
  while ((m = re.exec(js))) { n++; if (!HL_ALLOWED.has(m[1]) && /\{(n|total|count|left|share)\}|[0-9٠-٩]/.test(m[2])) f.push('HANNA-ARIA ' + m[1] + ' reads a count: ' + m[2]); }
  if (js.indexOf('cat_open_aria:`{name}، متاح`') < 0 || js.indexOf('cat_spent_aria:`{name}، مستنفد`') < 0) f.push('HANNA-ARIA the disc no longer reads available / spent');
  if (js.indexOf('باقي له {n} من {total}') > -1) f.push('HANNA-ARIA "n of total left" is back');
  if (n < 5) f.push('HANNA-ARIA only ' + n + ' aria strings found: the bundle changed shape');
  return { f, n };
}
const HL_JS = fs.readdirSync(HL_DIR).filter((x) => x.endsWith('.js')).map((x) => fs.readFileSync(path.join(HL_DIR, x), 'utf8')).join('\n');
const q6 = checkQ6(HL_JS);
report('Q6', 'Hanna Laha: a screen reader hears no question count', q6.f, 'ariaStrings=' + q6.n);

// Q7: the no-question-number scans read what a screen reader reads: the shared reader takes every such attribute (and the
// property form), and the three scans (kunuztest T10, kunuzboard B7, kunuznorepeat D) read through it
const { READABLE_ATTRS, readable } = require('./kunuz-sim/readable.cjs');
function checkQ7(G) {
  const f = [];
  for (const a of ['aria-label', 'aria-description', 'aria-valuetext', 'aria-roledescription', 'title', 'alt', 'placeholder']) {
    const el = new El('span', null); el.setAttribute(a, '١٢ سؤال');
    if (READABLE_ATTRS.indexOf(a) < 0 || readable(el, '').indexOf('١٢ سؤال') < 0) f.push('the reader skips ' + a);
  }
  const p = new El('img', null); p.title = '١٢ سؤال'; if (readable(p, '').indexOf('١٢ سؤال') < 0) f.push('the reader skips a title set as a property');
  for (const [file, line] of [['kunuz-test-guard.cjs', 'for (const s of readable(el, own)) {'], ['kunuz-board-guard.cjs', 'for (const s of readable(el, own)) {'], ['kunuz-norepeat-guard.cjs', 'const strs = readable(el, own);']]) {
    const t = G[file];
    if (t.indexOf("const { readable } = require('./kunuz-sim/readable.cjs');") < 0 || t.indexOf(line) < 0) f.push(file + ' does not scan through the shared reader');
  }
  return f;
}
const GUARDS = {}; ['kunuz-test-guard.cjs', 'kunuz-board-guard.cjs', 'kunuz-norepeat-guard.cjs'].forEach((x) => { GUARDS[x] = fs.readFileSync(path.join(__dirname, x), 'utf8'); });
report('Q7', 'the no-question-number scans read every attribute a screen reader speaks', checkQ7(GUARDS), 'scans=3');

// Q8: the four decisions bite: each fix taken back is caught
{
  const missed = []; let n = 0;
  const mutQ5 = (name, file, from, to) => {
    n++; const T = Object.assign({}, TEXT);
    if (T[file].split(from).length !== 2) { missed.push(name + ' (seam moved)'); return; }
    T[file] = T[file].replace(from, () => to);
    let r; try { r = checkQ5(T).f; } catch (e) { r = ['thrown']; }
    if (!r.length) missed.push(name);
  };
  mutQ5('the Nokhtha never hides', 'quest-ghaws.html', 'if(k==="nokh")t.classList.toggle("blind",nokhBlind())', 'if(k==="nokh")t.classList.toggle("blind",false)');
  mutQ5('the hint takes a mark again', 'quest-ghaws.html', 'function nokhChar(q){return nokhBare(q[4][q[5]])', 'function nokhChar(q){return String(q[4][q[5]])');
  mutQ5('the hint keeps the Quranic alef', 'quest-ghaws.html', '.replace(/\\u0671/g,"ا")}', '}');
  mutQ5('the options read with their marks', 'quest-ghaws.html', 'o=nokhBare(o);return i!==q[5]', 'o=String(o);return i!==q[5]');
  mutQ5('a letterless answer shows the Nokhtha', 'quest-ghaws.html', 'var h=nokhChar(q);if(!h)return true;', 'var h=nokhChar(q);');
  mutQ5('the Seeb a button again', 'quest-ghaws.html', '<div class="gear" id="seebGear">', '<div class="gear" id="seebGear" role="button" tabindex="0">');
  mutQ5('the Seeb with a pressed state', 'quest-ghaws.html', '.gear.used svg{', '.gear:active{opacity:.6}\n.gear.used svg{');
  mutQ5('the Seeb framed as a tile', 'quest-ghaws.html', '.gear{width:52px;', '.gear{width:52px;border:1px solid var(--line);');
  mutQ5('the war ends in one tap', 'quest-harb.html', 'if($("endWar").dataset.arm!=="1"){armEnd(true);return}', '');
  mutQ5('the war ended for the first player', 'quest-harb.html', 'victory(leader(),"أُنهيت اللعبة","quit")', 'victory(0,"أُنهيت اللعبة","victory")');
  mutQ5('no button on one device', 'quest-harb.html', 'drawMap();beginDeploy();$("wTop").classList.remove("hidden");', 'drawMap();beginDeploy();');
  n++; if (!checkQ6(HL_JS.replace('cat_open_aria:`{name}، متاح`', 'cat_open_aria:`{name}، باقي له {n} من {total}`')).f.length) missed.push('Hanna Laha counts again');
  n++; { const G = Object.assign({}, GUARDS); G['kunuz-norepeat-guard.cjs'] = G['kunuz-norepeat-guard.cjs'].replace('const strs = readable(el, own);', "const strs = [own, el.attrs['aria-label']];"); if (!checkQ7(G).length) missed.push('a scan back to the visible text'); }
  report('Q8', 'the four decisions bite: each fix taken back is caught', missed.map((m) => 'MUTANT SURVIVED: ' + m), 'mutants=' + n + ' missed=' + missed.length);
}

// ---------- Q9: Kunuz rest 55, the suggestions on the board's results (owner decision 8, 2026-12-02) ----------
// journey.js's own functions (parsed out with @babel/parser) run in a vm: the results screen of the board shows the button
// for an Arabic and for an English reader (and the en table translates it), no other game shows it; the sheet sends exactly
// the four fields of Ezik's own form (type, text, session, appv) to /api/feedback with the device header, nothing without a
// session or a text; 200, 401, 429, another status and a network failure are each told as what they are. fetch is a stub:
// no request leaves this guard. Four mutants (a fifth field, the button gone, 429 told as a failure, typing keeps the line asking for a text) must be caught.
async function checkQ9(J) {
  const f = [];
  const parser = require('@babel/parser'), { parseHTML } = require('linkedom');
  let body; try { body = parser.parse(J, { sourceType: 'script' }).program.body[0].expression.callee.body.body; } catch (e) { return ['journey.js does not parse: ' + e.message]; }
  const pick = (name) => { const n = body.find((x) => (x.type === 'FunctionDeclaration' && x.id && x.id.name === name) || (x.type === 'VariableDeclaration' && x.declarations.some((d) => d.id && d.id.name === name))); return n ? J.slice(n.start, n.end) : null; };
  const names = ['esc', 'button', 'SUGGEST', 'SUGGEST_CAP', 'uiText', 'suggestButton', 'suggestSheet', 'suggestSession', 'suggestDevice', 'openSuggest', 'closeSuggest', 'suggestTyped', 'sendSuggestion', 'results'];
  const missing = names.filter((n) => !pick(n)); if (missing.length) return ['missing in journey.js: ' + missing.join(', ')];
  const code = names.map(pick).join('\n') + '\nglobalThis.__S = SUGGEST; globalThis.__send = sendSuggestion; globalThis.__results = results; globalThis.__sheet = suggestSheet; globalThis.__typed = suggestTyped;';
  const ver = (/const OFFLINE_VERSION = '([^']+)'/.exec(J) || [])[1] || '';
  const make = (arabicReader, store, game) => {
    const calls = [];
    const ctx = { game: game || 'board', arabicReader, OFFLINE_VERSION: ver, calls, localStorage: store, JSON, String, Math, Date, Object, Promise,
      M: { stage: 'results', result: { title: 'R', rows: [{ index: 0, score: 0 }] }, teams: [{ n: 'A', symbol: 0 }], suggest: null, suggestNote: '' },
      Icons: { icon: () => '' }, sym: () => '', ar: String, score: String, quizResults: () => '', render: () => {}, app: { querySelector: () => null },
      global: { KunuzUIText: (t) => 'tr(' + t + ')', crypto: { randomUUID: () => '11111111-2222-3333-4444-555555555555' } } };
    ctx.answer = () => Promise.resolve({ status: 200, ok: true });
    ctx.global.fetch = (url, init) => { calls.push({ url, init }); return ctx.answer(); };
    vm.createContext(ctx); vm.runInContext(code, ctx); return ctx;
  };
  const store = (session, device) => { const m = Store(); if (session !== null) m.setItem('ezik_auth_session_v1', JSON.stringify({ session })); if (device) m.setItem('mrb_device_v1', device); return m; };
  // the button, both readers
  for (const reader of [true, false]) {
    const c = make(reader, store('s-123', 'dev-12345678')); const S = c.__S;
    const dom = parseHTML('<html><body>' + c.__results() + '</body></html>').document;
    const b = dom.querySelector('.j-actions [data-action=suggest-open]');
    if (!b) { f.push('no suggestions button on the board results (' + (reader ? 'ar' : 'en') + ' reader)'); continue; }
    if (b.textContent !== S.title || !/j-secondary/.test(b.getAttribute('class') || '')) f.push('the button is not the outline button with its title');
    if (!dom.querySelector('.j-actions [data-action=again]') || !dom.querySelector('.j-actions a[href="/quest.html"]')) f.push('the button is not beside the two results buttons');
    c.M.suggest = { text: '', busy: false, msg: '' };
    const sheet = parseHTML('<html><body>' + c.__sheet() + '</body></html>').document, ta = sheet.querySelector('textarea[data-suggest-text]');
    if (!ta || ta.getAttribute('maxlength') !== '1200' || !sheet.querySelector('[data-action=suggest-send]') || !sheet.querySelector('[data-action=suggest-cancel]')) f.push('the sheet lacks its text box (max 1200), send or cancel');
    else if (ta.getAttribute('placeholder') !== (reader ? S.placeholder : 'tr(' + S.placeholder + ')')) f.push('the text box placeholder is not the reader\'s own (' + (reader ? 'ar' : 'en') + ')');
  }
  for (const g of ['harb', 'ghaws', 'hanna']) { const c = make(true, store('s', 'dev-12345678'), g); if (/suggest-open/.test(c.__results())) f.push('the button shows on the ' + g + ' results'); }
  const S = make(true, store('s', 'd')).__S;
  const en = JSON.parse(read('lang/content/en/hanna-ui.json')).keys[S.title];
  if (en !== 'Suggestions' || !read('quest-i18n/en.js').includes(JSON.stringify(S.title) + ':' + JSON.stringify('Suggestions'))) f.push('the en table does not translate the button (hanna-ui and quest-i18n/en.js)');
  // the request
  const run = async (text, opts = {}) => {
    const c = make(true, opts.store || store('s-123', 'dev-12345678'));
    if (opts.answer) c.answer = opts.answer;
    c.M.suggest = { text, busy: false, msg: '' }; await c.__send(); return c;
  };
  let c = await run('  hello  ');
  if (c.calls.length !== 1) f.push('one send made ' + c.calls.length + ' requests');
  else {
    const { url, init } = c.calls[0], b = JSON.parse(init.body);
    if (url !== '/api/feedback' || init.method !== 'POST') f.push('not a POST to /api/feedback');
    if (Object.keys(b).sort().join(',') !== 'appv,session,text,type') f.push('the body holds ' + Object.keys(b).sort().join(',') + ', not exactly appv,session,text,type');
    if (b.type !== 'suggestion' || b.text !== 'hello' || b.session !== 's-123') f.push('type, text or session is not as typed and held');
    if (b.appv !== 'kunuz-' + ver || !/^[A-Za-z0-9._-]{1,40}$/.test(b.appv)) f.push('appv is not kunuz- and the Kunuz token, or fails the route\'s rule: ' + b.appv);
    if (init.headers['x-murabbi-device'] !== 'dev-12345678' || init.headers['Content-Type'] !== 'application/json') f.push('the device header or the content type is wrong');
    if (c.M.suggest !== null || c.M.suggestNote !== c.__S.thanks) f.push('200 did not thank and close');
  }
  c = await run('x'.repeat(1300)); if (!c.calls[0] || JSON.parse(c.calls[0].init.body).text.length !== 1200) f.push('a long text is not cut at 1200');
  c = await run('hi', { store: store(null, 'dev-12345678') }); if (c.calls.length || c.M.suggest.msg !== c.__S.signin) f.push('no session: something was sent, or no sign-in line');
  c = await run('   '); if (c.calls.length || c.M.suggest.msg !== c.__S.empty) f.push('an empty text was sent, or no line asks for one');
  // typing after that line clears it (and removes it from the sheet); another line (sign-in) stays until the next send
  { let removed = 0; c.__typed({ value: 'abc', closest: () => ({ querySelector: () => ({ remove() { removed++; } }) }) }); if (c.M.suggest.msg !== '' || removed !== 1 || c.M.suggest.text !== 'abc') f.push('typing does not clear the line that asks for a text'); }
  c = await run('hi', { store: store(null, 'dev-12345678') }); c.__typed({ value: 'more', closest: () => null }); if (c.M.suggest.msg !== c.__S.signin) f.push('typing cleared the sign-in line');
  c = await run('hi', { store: store('s-1', null) }); if (!c.calls[0] || !/^[A-Za-z0-9_-]{8,64}$/.test(c.calls[0].init.headers['x-murabbi-device'] || '')) f.push('no device id: none was made for the header');
  for (const [label, answer, want] of [['401', () => Promise.resolve({ status: 401, ok: false }), 'signin'], ['429', () => Promise.resolve({ status: 429, ok: false }), 'capped'], ['500', () => Promise.resolve({ status: 500, ok: false }), 'failed'], ['a network failure', () => Promise.reject(new Error('offline')), 'failed']]) {
    c = await run('hi', { answer }); if (!c.M.suggest || c.M.suggest.msg !== c.__S[want] || c.M.suggestNote) f.push(label + ' is not told as ' + want);
  }
  return f;
}

(async () => {
  const J9 = read('quest-theme/journey.js');
  const q9 = await checkQ9(J9);
  let n9 = 0; const missed9 = [];
  for (const [label, from, to] of [
    ['a fifth field in the body', "appv: 'kunuz-' + OFFLINE_VERSION })", "appv: 'kunuz-' + OFFLINE_VERSION, score: 1 })"],
    ['the button gone from the results', "' + suggestButton() + '", "' + '"],
    ['429 told as a failure', 'else if (res && res.status === 429) s.msg = SUGGEST.capped;', ''],
    ['typing keeps the line that asks for a text', "if (s.msg === SUGGEST.empty && s.text.trim()) { s.msg = ''; el.closest('.j-suggest')?.querySelector('[role=alert]')?.remove(); }", ''],
  ]) { n9++; if (J9.split(from).length !== 2 || !(await checkQ9(J9.replace(from, to))).length) missed9.push(label); }
  report('Q9', 'board results: the suggestions button for ar and en readers; the POST (stubbed) holds exactly type, text, session, appv', q9.concat(missed9.map((m) => 'MUTANT SURVIVED: ' + m)), 'readers=2 answers=5 mutants=' + n9);
  // ---------- Q10: lang-voice 57-b (2026-12-02), a board category name never breaks inside a word ----------
  // Measured on live: "Religion" cut as "Religio|n" at 1366 and 390. The two pages that show the board (quest-board.html,
  // hanna-laha/index.html) carry the fix inline, so the shared theme.css and journey.js that quest-harb.html loads under
  // its own tokens stay byte for byte as they are: a rule after theme.css, stronger than its overflow-wrap:anywhere, that
  // keeps words whole, and a fitter that shrinks a name whose longest word is wider than its column, after every board
  // render (an observer), resize and font load.
  {
    const pages10 = ['quest-board.html', 'hanna-laha/index.html'], src10 = {};
    pages10.forEach((p) => { src10[p] = read(p); });
    const check10 = (P) => {
      const f = [];
      for (const p of pages10) {
        const h = P[p], at = h.indexOf('<style id="kz-board-name-fit">'), head = h.indexOf('</head>'), theme = h.indexOf('theme.css?v=');
        if (at < 0 || at > head) { f.push(p + ': the board name rule is gone'); continue; }
        if (theme < 0 || theme > at) f.push(p + ': the board name rule does not come after theme.css');
        const rule = (/<style id="kz-board-name-fit">([^<]*)<\/style>/.exec(h) || [])[1] || '';
        if (!/body\.ezik-treasure-theme \.j-board-category \.j-category-middle h3\{[^}]*overflow-wrap:normal/.test(rule)) f.push(p + ': no rule keeps a board name whole');
        if (/overflow-wrap:anywhere|word-break:break-(all|word)|hyphens:auto/.test(rule)) f.push(p + ': a board name may break inside a word');
        if (h.indexOf('function fitBoardNames() {') < 0) f.push(p + ': the name fitter is gone');
        if (h.indexOf('.observe(document.documentElement, { childList: true, subtree: true });') < 0 || h.indexOf("if (document.querySelector('.j-board-category')) scheduleBoardFit();") < 0) f.push(p + ': a board render does not fit the names');
        if (h.indexOf("addEventListener('resize', scheduleBoardFit);") < 0) f.push(p + ': a resize does not fit the names');
        if (h.indexOf('size = Math.max(floor, ') < 0 || h.indexOf(', floor = 8;') < 0) f.push(p + ': the fitter has no floor');
        if (p === 'hanna-laha/index.html') {
          // Hanna Laha's own board lists the categories as picture tiles, whose names theme.css lets break anywhere; measured
          // 2026-12-02: 1 to 21 names cut inside a word in en, om, fa, ta, so, de, ku, pt, uz. The same rule and fitter cover them.
          if (!/body\.ezik-treasure-theme \.j-hanna-list \.j-cat-pick b\{[^}]*overflow-wrap:normal/.test(rule)) f.push(p + ': no rule keeps a Hanna board tile name whole');
          if (h.indexOf("document.querySelectorAll('.j-hanna-list .j-cat-pick b').forEach(") < 0) f.push(p + ': the fitter does not fit the Hanna board tiles');
          if (h.indexOf("if (document.querySelector('.j-hanna-list .j-cat-pick')) scheduleBoardFit();") < 0) f.push(p + ': a Hanna board render does not fit the tile names');
        }
        // A page with a CSP meta (hanna-laha/index.html) must allow both inline parts by their sha256, or they never run.
        const csp = (/<meta http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(h) || [])[1];
        if (csp) for (const [tag, id] of [['style', 'kz-board-name-fit'], ['script', 'kz-board-name-fit-js']]) {
          const o = '<' + tag + ' id="' + id + '">', a = h.indexOf(o), b = h.indexOf('</' + tag + '>', a + o.length);
          const sha = "'sha256-" + require('node:crypto').createHash('sha256').update(h.slice(a + o.length, b)).digest('base64') + "'";
          if (a < 0 || !csp.split(';').some((d) => d.trim().startsWith(tag + '-src ') && d.includes(sha))) f.push(p + ': the page CSP blocks the ' + tag + ' of the fix');
        }
      }
      return f;
    };
    const f10 = check10(src10), missed10 = []; let n10 = 0;
    const with10 = (p, a, b) => Object.assign({}, src10, { [p]: src10[p].replace(a, b) });
    // The same change with the page CSP kept in step, so that only the check meant for it can catch it.
    const sha10 = (s) => "'sha256-" + require('node:crypto').createHash('sha256').update(s).digest('base64') + "'";
    const inner10 = (h, tag, id) => { const o = '<' + tag + ' id="' + id + '">', a = h.indexOf(o); return h.slice(a + o.length, h.indexOf('</' + tag + '>', a + o.length)); };
    const withCsp10 = (p, a, b) => {
      const P = with10(p, a, b); let h = P[p];
      for (const [tag, id] of [['style', 'kz-board-name-fit'], ['script', 'kz-board-name-fit-js']]) h = h.split(sha10(inner10(src10[p], tag, id))).join(sha10(inner10(h, tag, id)));
      P[p] = h; return P;
    };
    for (const [label, P] of [
      ['anywhere back on the board', with10('quest-board.html', 'overflow-wrap:normal;word-break:normal}', 'overflow-wrap:anywhere}')],
      ['the rule weaker than theme.css', with10('hanna-laha/index.html', 'body.ezik-treasure-theme .j-board-category .j-category-middle h3{', '.j-category-middle h3{')],
      ['a Hanna render does not fit', with10('hanna-laha/index.html', "if (document.querySelector('.j-board-category')) scheduleBoardFit();", '')],
      ['a resize does not fit', with10('quest-board.html', "addEventListener('resize', scheduleBoardFit);", '')],
      ['the board page block removed', with10('quest-board.html', '<style id="kz-board-name-fit">', '<style>')],
      ['the Hanna fitter changed, its CSP hash not', with10('hanna-laha/index.html', '  let frame = 0;', '  let frame = 0; ')],
      ['anywhere back on the Hanna tiles', withCsp10('hanna-laha/index.html', '.j-cat-pick b{overflow-wrap:normal;word-break:normal;', '.j-cat-pick b{overflow-wrap:anywhere;')],
      ['the fitter skips the Hanna tiles', withCsp10('hanna-laha/index.html', ".j-hanna-list .j-cat-pick b').forEach(", ".j-hanna-list .j-cat-pick i').forEach(")],
      ['a Hanna tile render does not fit', withCsp10('hanna-laha/index.html', " if (document.querySelector('.j-hanna-list .j-cat-pick')) scheduleBoardFit();", '')],
    ]) { n10++; if (pages10.every((p) => P[p] === src10[p]) || !check10(P).length) missed10.push(label); }
    report('Q10', 'a board category name never breaks inside a word: both board pages keep words whole and fit the names on render and resize', f10.concat(missed10.map((m) => 'MUTANT SURVIVED: ' + m)), 'pages=' + pages10.length + ' mutants=' + n10);
  }
  // ---------- Q11: lang-voice 57-a (2026-12-02), a pack question translated in solo is translated in a room too ----------
  // room-text.json (am en fa om) is exactly what tools/tr4-room-text.cjs builds from the core keys, the packs and the room
  // bank: so a pack changed without its room text, or a hand edit, is caught here. No room text is empty.
  {
    const RT = require('../tools/tr4-room-text.cjs');
    const built = await RT.build(), langs11 = Object.keys(built.out);
    const files11 = {}; langs11.forEach((l) => { files11[l] = read('lang/content/' + l + '/room-text.json'); });
    const check11 = (F) => {
      const f = [];
      for (const l of langs11) {
        if (F[l] !== built.out[l]) f.push(l + '/room-text.json is not what tools/tr4-room-text.cjs builds: run it');
        let keys = {}; try { keys = JSON.parse(F[l]).keys || {}; } catch (_) { f.push(l + '/room-text.json does not parse'); }
        if (Object.values(keys).some((v) => typeof v !== 'string' || !v.trim())) f.push(l + ' has an empty room text');
        if (!(built.report[l].packQuestions > 0)) f.push(l + ' has no pack question in rooms');
      }
      return f;
    };
    const f11 = check11(files11), missed11 = []; let n11 = 0;
    const edit = (l, fn) => { const o = JSON.parse(files11[l]); fn(o.keys); return Object.assign({}, files11, { [l]: JSON.stringify(o) + '\n' }); };
    for (const [label, F] of [
      ['a pack key dropped', edit('en', (k) => { delete k[Object.keys(k).pop()]; })],
      ['a room text emptied', edit('fa', (k) => { k[Object.keys(k)[0]] = ' '; })],
      ['the file of before (core only)', edit('om', (k) => { Object.keys(k).slice(built.report.om.coreKeys).forEach((x) => { delete k[x]; }); })],
    ]) { n11++; if (!check11(F).length) missed11.push(label); }
    report('Q11', 'a pack question that solo play shows translated is translated in a room too (room-text = tools/tr4-room-text.cjs)', f11.concat(missed11.map((m) => 'MUTANT SURVIVED: ' + m)), langs11.map((l) => l + '=' + built.report[l].packQuestions).join(' ') + ' pack questions; mutants=' + n11);
  }
  // ---------- Q12: lang-voice 57-c (2026-12-02), the display and Hanna tables of the 19 machine-translated languages ----------
  // For each of them, the table a reader gets (the base row with its display line over it) holds every key English holds, no
  // value is empty where English has a text (the two Harb lead words the English base row leaves empty on purpose aside), every value is in the language's own script (Sorani all Arabic script, Russian and
  // Uzbek Cyrillic, Hindi Devanagari, Bengali and Tamil their own, Chinese Han; a Latin-script language holds no Arabic or
  // Cyrillic letter) with digits 0-9, the option letters are A B C D, and the Hanna patterns are English's, placeholders kept.
  {
    const { TABLES } = require('../tools/tr4-quest-i18n.cjs');
    const cp12 = (a, b) => '[' + String.fromCodePoint(a) + '-' + String.fromCodePoint(b) + ']';
    const ARAB12 = new RegExp(cp12(0x600, 0x6ff)), CYR12 = new RegExp(cp12(0x400, 0x4ff));
    const OWN12 = { ku: ARAB12, ur: ARAB12, ps: ARAB12, ru: CYR12, uz: CYR12, hi: new RegExp(cp12(0x900, 0x97f)), bn: new RegExp(cp12(0x980, 0x9ff)), ta: new RegExp(cp12(0xb80, 0xbff)), zh: new RegExp(cp12(0x3400, 0x9fff)) };
    const DIG12 = new RegExp([[0x660, 0x669], [0x6f0, 0x6f9], [0x966, 0x96f], [0x9e6, 0x9ef], [0xbe6, 0xbef]].map(([a, b]) => cp12(a, b)).join('|'));
    const NOT_SORANI = new RegExp('[' + String.fromCodePoint(0x643, 0x64a, 0x629) + ']');
    const KEEP12 = { zh: /Ezik|Hanna|Laha|QR|iPhone|Android|WhatsApp|JavaScript/g, ru: /Ezik|QR|iPhone|Android|WhatsApp|JavaScript/g, uz: /Ezik|QR|iPhone|Android|WhatsApp|JavaScript/g };
    const LETTERS12 = [0x623, 0x628, 0x62c, 0x62f].map((c) => String.fromCodePoint(c));
    const tok12 = (s) => (String(s).match(/\{[A-Za-z0-9_]+\}/g) || []).sort().join('|');
    const inScript = (L, v) => {
      if (DIG12.test(v)) return false;
      if (/^[A-D]$/.test(v) || !/[^\s\d\p{P}\p{S}]/u.test(v)) return true;
      if (!OWN12[L]) return !ARAB12.test(v) && !CYR12.test(v);
      const rest = L === 'ku' ? v : v.replace(KEEP12[L] || /QR|iPhone|Android|WhatsApp|JavaScript/g, '');
      const bare = rest.replace(/\{[A-Za-z0-9_]+\}/g, '');
      if (/[A-Za-z]/.test(bare)) return false;
      if (!/\p{L}/u.test(bare)) return true;
      if (!OWN12[L].test(v)) return false;
      if (L !== 'ku' && L !== 'ur' && L !== 'ps' && ARAB12.test(v)) return false;
      return !(L === 'ku' && NOT_SORANI.test(v));
    };
    const check12 = (SRC) => {
      const f = [], lines = SRC.split('\n');
      const grab = (re) => { const l = lines.find((x) => re.test(x)); return l ? JSON.parse(re.exec(l)[1]) : null; };
      const base = grab(/^\s*var STRINGS = (\{.*\});/), pats = grab(/^\s*var PATTERNS = (\{.*\});/) || {};
      const lineOf = (L) => grab(new RegExp('^\\s*STRINGS\\.' + L + ' = Object\\.assign\\(STRINGS\\.' + L + ' \\|\\| \\{\\}, (\\{.*\\})\\);'));
      const enAll = Object.assign({}, base.en, lineOf('en'));
      for (const L of TABLES) {
        const line = lineOf(L); if (!line) { f.push(L + ' has no display line'); continue; }
        const all = Object.assign({}, base[L], line), keys = Object.keys(enAll);
        const miss = keys.filter((k) => !Object.prototype.hasOwnProperty.call(all, k)); if (miss.length) f.push(L + ' lacks ' + miss.length + ' keys English holds');
        const empty = keys.filter((k) => base.en[k] !== '' && enAll[k] && typeof all[k] === 'string' && !all[k].trim()); if (empty.length) f.push(L + ' has ' + empty.length + ' empty values where English has a text');
        const bad = Object.values(all).filter((v) => typeof v === 'string' && v.trim() && !inScript(L, v)); if (bad.length) f.push(L + ' has ' + bad.length + ' values out of its script or with digits other than 0-9');
        LETTERS12.forEach((k, i) => { if (Object.prototype.hasOwnProperty.call(enAll, k) && all[k] !== 'ABCD'[i]) f.push(L + ' option letter ' + 'ABCD'[i] + ' is not Latin'); });
        const p = pats[L] || [], pe = pats.en || [];
        if (p.length !== pe.length || p.some((x, i) => x[0] !== pe[i][0] || tok12(x[1]) !== tok12(x[0]) || !String(x[1]).trim())) f.push(L + ' Hanna patterns differ from English or lose a placeholder');
      }
      return f;
    };
    const src12 = read('quest-i18n.js'), f12 = check12(src12), missed12 = []; let n12 = 0;
    const editLine = (L, fn) => src12.split('\n').map((l) => { const m = new RegExp('^(\\s*STRINGS\\.' + L + ' = Object\\.assign\\(STRINGS\\.' + L + ' \\|\\| \\{\\}, )(\\{.*\\})(\\);)$').exec(l); if (!m) return l; const o = JSON.parse(m[2]); fn(o); return m[1] + JSON.stringify(o) + m[3]; }).join('\n');
    for (const [label, S] of [
      ['a German key dropped', editLine('de', (o) => { delete o[Object.keys(o)[0]]; })],
      ['Latin letters in a Sorani value', editLine('ku', (o) => { const k = Object.keys(o)[0]; o[k] = o[k] + ' Ezik'; })],
      ['an Arabic-Indic digit in Russian', editLine('ru', (o) => { const k = Object.keys(o)[0]; o[k] = o[k] + ' ' + String.fromCodePoint(0x663); })],
      ['a Latin-script Uzbek value', editLine('uz', (o) => { o[Object.keys(o)[0]] = 'Savollar'; })],
      ['option letter A written in Bengali', editLine('bn', (o) => { if (Object.prototype.hasOwnProperty.call(o, LETTERS12[0])) o[LETTERS12[0]] = String.fromCodePoint(0x985); })],
      ['a Chinese pattern loses its placeholder', src12.replace(/("zh":\[\[[^\]]*?",")([^"]*?)\{n\}/, '$1$2')],
    ]) { n12++; if (S === src12 || !check12(S).length) missed12.push(label); }
    report('Q12', 'the 19 machine-translated tables: every English key, own script and 0-9, letters A-D, Hanna patterns kept', f12.concat(missed12.map((m) => 'MUTANT SURVIVED: ' + m)), 'languages=' + TABLES.length + ' mutants=' + n12);
  }
  // ---------- Q13: lang-voice 57-d (2026-12-02, the owner's decision), Hanna Laha in every language of the game tables ----------
  // The locked model.js loads the table of am om en fa on the Hanna page; the inline loader right after it loads the table of
  // each of the 19 (tools/tr4-quest-i18n.cjs TABLES) from the same fixed address, and the page's CSP admits it by its hash.
  // The address is written relative ("../quest-i18n/", resolved by <base href="/hanna-laha/">) as hanna-laha-in-ezik H4 wants.
  {
    const { TABLES: T13 } = require('../tools/tr4-quest-i18n.cjs');
    const src13 = read('hanna-laha/index.html');
    const check13 = (h) => {
      const f = [], model = h.indexOf('<script src="../quest-theme/model.js?v='), o = '<script id="kz-hanna-langs">', a = h.indexOf(o);
      if (a < 0) return ['the Hanna language loader is gone'];
      if (model < 0 || model > a || /<script/.test(h.slice(h.indexOf('</script>', model) + 9, a).replace(/<!--[\s\S]*?-->/g, ''))) f.push('the loader does not come right after model.js');
      const b = h.indexOf('</script>', a + o.length), body = h.slice(a + o.length, b);
      const list = ((/' ([a-z ]+) '\.indexOf\(' ' \+ code \+ ' '\)/.exec(body) || [])[1] || '').split(' ').sort().join(' ');
      if (list !== T13.slice().sort().join(' ')) f.push('the loader list is not the 19 languages of the tables');
      if (body.indexOf("src=\"../quest-i18n/' + code + '.js?v=20261102-tr4\"") < 0 || h.indexOf('<base href="/hanna-laha/" />') < 0) f.push('the loader does not use the fixed table address');
      if (body.indexOf('if (window.KunuzQuestLang ||') < 0) f.push('the loader may load a table twice');
      const csp = (/<meta http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(h) || [])[1] || '';
      const sha = "'sha256-" + require('node:crypto').createHash('sha256').update(body).digest('base64') + "'";
      if (!csp.split(';').some((d) => d.trim().startsWith('script-src ') && d.includes(sha))) f.push('the page CSP blocks the loader');
      return f;
    };
    const f13 = check13(src13), missed13 = []; let n13 = 0;
    for (const [label, H] of [
      ['a language dropped', src13.replace(' ta uz ku ps so ', ' ta uz ps so ')],
      ['another address', src13.replace("/quest-i18n/' + code + '.js?v=20261102-tr4\"", "/quest-i18n/' + code + '.js\"")],
      ['a root-absolute address', src13.replace("src=\"../quest-i18n/' + code", "src=\"/quest-i18n/' + code")],
      ['loads twice', src13.replace('if (window.KunuzQuestLang ||', 'if (')],
      ['the loader removed', src13.replace('<script id="kz-hanna-langs">', '<script>')],
    ]) { n13++; if (H === src13 || !check13(H).length) missed13.push(label); }
    report('Q13', 'Hanna Laha loads the game table of each of the 19 languages, after model.js, from the fixed address, admitted by the CSP', f13.concat(missed13.map((m) => 'MUTANT SURVIVED: ' + m)), 'languages=' + T13.length + ' mutants=' + n13);
  }
  const bad = results.filter((r) => !r.ok);
  console.log('SUMMARY ' + (results.length - bad.length) + '/' + results.length + ' pass' + (bad.length ? ' FAILED: ' + bad.map((r) => r.id).join(',') : ''));
  process.exit(bad.length ? 1 : 0);
})();
