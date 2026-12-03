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
// Lang-rest (2026-12-03, order ORDER-LANG-REST-AGENT-2026-12-03):
//   Q14 the board settings screen draws before the boot attaches the rooms (no read of boardRooms on null; journey.js AST)
//   Q15 each island name on both War maps (a room's, one device's) shows whole in the reader's language, words whole, in the
//       maps' line rules, or whole as it came; the overlay cuts name every category as solo play does; quest-i18n.js is the fold
//   Q16 the room admin card, its questions and the removed player's notice go through the page's translator; every cut
//       translates the eight words
//   Q17 each War message says its verb once; en, fa, am say it in all three; pink is the colour in en, fa, am
//   Q18 a picker name wraps only between words; the shared fitter fits a word wider than its button
//   Q19 the Tamil dive haul is sekarippu (a collection), never kollai (plunder)
// Lang-rest2 (2026-12-03, order ORDER-LANG-REST2-AGENT-2026-12-03):
//   Q20 the War room's admin card is folded to its title by default, opens and folds on a tap, keeps its state, covers no
//       map folded (its bar fits the gap under the header); Hanna's room card is unchanged
//   Q21 every one of the 23 language tables names all 73 categories (bank and packs) in its own script
//   Q22 the held War message says its verb once, after the island, in the 19 tables and en, fa, am (solo and room)
//   Q23 the English table names a team or a player as they (no he, his, him, she, her)
//   Q24 one name per category in every table (no second spelling with another name; am om en fa as solo play, Hanna too)
//   Q25 a clean short map name for each category in every language, given by the cuts; both War maps place a name whole
//       at the page's size (2 lines of 140 / 186), else by its short name; Arabic names change only where they have one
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
    // lang-rest 2 (2026-12-03): the English cut also holds the names of the pack categories its pack files translate (folded
    // from lang/content/en/packs); the 19 have no pack files, so those names are not English keys they must hold.
    const PACK12 = new Set(Object.keys(require('../tools/tr4-quest-i18n.cjs').packNames('en')));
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
        const all = Object.assign({}, base[L], line), keys = Object.keys(enAll).filter((k) => !PACK12.has(k));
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
  // ---------- lang-rest (2026-12-03): one cut of the tables run as it ships, for the checks below ----------
  const LR = (() => {
    const { split, languages, fold, packNames, coreNames } = require('../tools/tr4-quest-i18n.cjs');
    // the interface-language key, assembled as the localizer assembles it: i18nui allows exactly three files to name it
    const UI_KEY = ['ezik', 'ui', 'lang', 'v1'].join('_');
    // the cut's localizer in a sandbox; with no body it only builds its table, and KunuzUIText answers as on the page
    const uiText = (src, L) => {
      const store = Store(); store.setItem(LR.UI_KEY, L);
      const ctx = { localStorage: store, document: { body: null, documentElement: { setAttribute() {} }, addEventListener() {}, querySelector: () => null } };
      ctx.window = ctx; vm.createContext(ctx); vm.runInContext(split(src, L), ctx);
      return (s) => ctx.KunuzUIText(s);
    };
    const editLine = (src, L, fn) => src.split('\n').map((l) => { const m = new RegExp('^(\\s*STRINGS\\.' + L + ' = Object\\.assign\\(STRINGS\\.' + L + ' \\|\\| \\{\\}, )(\\{.*\\})(\\);)$').exec(l); if (!m) return l; const o = JSON.parse(m[2]); fn(o); return m[1] + JSON.stringify(o) + m[3]; }).join('\n');
    return { split, languages, fold, packNames, coreNames, uiText, editLine, UI_KEY };
  })();

  // ---------- Q14: lang-rest 1 (2026-12-03), the settings screen is drawn whatever the boot has reached ----------
  // "Next" tapped right after the bank arrives (a slow network) draws settings() before the boot attaches boardRooms, which
  // is null until then: on live the screen never came and the start button with it. Read on journey.js's own syntax tree,
  // every read of boardRooms in settings() is optional (?.) or sits under a test of boardRooms itself. Each guard taken away
  // is caught.
  {
    const parser = require('@babel/parser');
    const SKIP = { loc: 1, start: 1, end: 1, leadingComments: 1, trailingComments: 1, innerComments: 1, extra: 1 };
    const check14 = (J) => {
      let ast; try { ast = parser.parse(J, { sourceType: 'script' }); } catch (e) { return ['journey.js does not parse: ' + e.message]; }
      let fn = null;
      (function find(n) {
        if (!n || typeof n !== 'object' || fn) return;
        if (n.type === 'FunctionDeclaration' && n.id && n.id.name === 'settings') { fn = n; return; }
        for (const k in n) { if (SKIP[k]) continue; const v = n[k]; if (Array.isArray(v)) v.forEach(find); else if (v && typeof v.type === 'string') find(v); }
      })(ast.program);
      if (!fn) return ['journey.js has no settings()'];
      const f = [], isRooms = (n) => !!n && n.type === 'Identifier' && n.name === 'boardRooms';
      let reads = 0;
      (function walk(n, guarded) {
        if (!n || typeof n !== 'object') return;
        if (n.type === 'MemberExpression' && isRooms(n.object)) { reads++; if (!guarded) f.push('settings() reads boardRooms.' + ((n.property && n.property.name) || '?') + ' with no guard (line ' + n.loc.start.line + ')'); }
        if (n.type === 'OptionalMemberExpression' && isRooms(n.object)) reads++;
        for (const k in n) {
          if (SKIP[k]) continue;
          const v = n[k];
          const g = guarded || (n.type === 'ConditionalExpression' && k === 'consequent' && isRooms(n.test)) || (n.type === 'LogicalExpression' && n.operator === '&&' && k === 'right' && isRooms(n.left));
          if (Array.isArray(v)) v.forEach((x) => walk(x, g)); else if (v && typeof v.type === 'string') walk(v, g);
        }
      })(fn.body, false);
      if (reads < 3) f.push('settings() reads boardRooms ' + reads + ' times; the room card and the start button (twice) are expected');
      return f;
    };
    const J14 = read('quest-theme/journey.js'), f14 = check14(J14), missed14 = []; let n14 = 0;
    for (const [label, a, b] of [
      ['the start label reads busy on null', '? boardRooms?.busy ?', '? boardRooms.busy ?'],
      ['the start button state reads busy on null', "game === 'board' && boardRooms?.busy ? 'disabled'", "game === 'board' && boardRooms.busy ? 'disabled'"],
      ['the room card is asked of null', "(boardRooms ? boardRooms.card() : '')", 'boardRooms.card()'],
    ]) { n14++; const M = J14.replace(a, b); if (M === J14 || !check14(M).length) missed14.push(label); }
    report('Q14', 'the board settings screen and its start button are drawn before the boot attaches the rooms (no read of boardRooms on null)', f14.concat(missed14.map((m) => 'MUTANT SURVIVED: ' + m)), 'mutants=' + n14);
  }

  // ---------- Q15: lang-rest 2 (2026-12-03), an island name on the War maps is shown whole in the reader's language ----------
  // Two maps draw island names: a room's (quest-harb.html drawMap: <tspan> lines of <text class="nm"> in <g class="isle">,
  // cut by the page's nameLines(), 27 apart) and one device's (journey.js islandMap: one <text class="j-map-label"> per line
  // in <g class="j-map-island">, cut by the Journey's 16-letter word rule, 23 apart). Each line was translated alone, so a name
  // showed half translated ("Physics" above an Arabic word) or stayed Arabic. For each language cut, every category name
  // (the bank's 53 and the packs' of the manifest) is drawn the way each map draws it in linkedom and the cut runs as it
  // ships. A name with a whole translation (the cut's KunuzUIText) shows exactly it, words whole: on the room map cut by the
  // page's rule up to thirty letters and in three lines past that, on the one-device map in two lines at most (one up to
  // sixteen letters, else the page's middle cut); a name with none is left as it came, except a one-device name the bank
  // gave in the reader's language in more than two lines, which is cut to two. Every rewritten line takes the direction of
  // its script. The overlay cuts (am om en fa) name every bank and pack category as solo play does (core.json and the pack
  // files), and quest-i18n.js is the fold of its files. Each part taken back is caught.
  {
    const { parseHTML } = require('linkedom');
    const harb = read('quest-harb.html'), J15 = read('quest-theme/journey.js');
    const nlSrc = (/function nameLines\(nm\)\{[\s\S]*?\n\}/.exec(harb) || [])[0];
    const jRule = (/const words = name\.split\(' '\); let lines = \[''\]; words\.forEach\(word => \{[^\n]*?\}\);/.exec(J15) || [])[0];
    const f15base = [];
    if (!nlSrc) f15base.push('quest-harb.html has no nameLines()');
    if (!jRule) f15base.push('journey.js islandMap no longer cuts a name by its 16-letter word rule');
    const nlCtx = {}; vm.createContext(nlCtx);
    if (nlSrc) vm.runInContext(nlSrc + '\nthis.nameLines = nameLines;', nlCtx);
    if (jRule) vm.runInContext('this.journeyLines = function (name) { ' + jRule + ' return lines; };', nlCtx);
    const nameLines = nlCtx.nameLines || ((s) => [s]), journeyLines = nlCtx.journeyLines || ((s) => [s]);
    const bank = {}; vm.createContext(bank); vm.runInContext(read('quest-data/kunuz-bank-3147.js'), bank);
    const manifest = read('quest-data/kunuz-packs-manifest.js'), slugs = [...manifest.matchAll(/"slug": "([a-z0-9-]+)"/g)].map((m) => m[1]);
    const NAMES = bank.DATA.cats.map((c) => c[1]);
    slugs.forEach((s) => { let reg = null; vm.runInNewContext(read('quest-data/kunuz-pack-' + s + '.js'), { KZV: { register: (x) => { reg = x; } } }); ((reg && reg.cats) || []).forEach((c) => NAMES.push(c.name)); });
    const htmlEsc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
    const ARABIC = /[؀-ۿ]/;
    // the expected cut of a whole translation (independent of the localizer's code)
    const middle = (nm) => { let best = -1; const mid = nm.length / 2; for (let i = 0; i < nm.length; i++) if (nm[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i; return best < 0 ? [nm] : [nm.slice(0, best), nm.slice(best + 1)]; };
    const roomCut = (nm) => { if (nm.length <= 30) return nameLines(nm); let best = -1; const t = nm.length / 3; for (let i = 0; i < nm.length; i++) if (nm[i] === ' ' && (best < 0 || Math.abs(i - t) < Math.abs(best - t))) best = i; return best < 0 ? [nm] : [nm.slice(0, best)].concat(middle(nm.slice(best + 1))); };
    const deviceCut = (nm) => (nm.length <= 16 ? [nm] : middle(nm));
    const dirOf = (el) => (/direction:\s*(ltr|rtl)/.exec(el.getAttribute('style') || '') || [])[1] || '';
    const run = (src, L, html) => {
      const document = parseHTML(html).document, store = Store(); store.setItem(LR.UI_KEY, L);
      const ctx = { document, localStorage: store }; ctx.window = ctx; vm.createContext(ctx);
      vm.runInContext(LR.split(src, L), ctx); return { document, ctx };
    };
    const check15 = (src) => {
      const f = [], tally = { names: 0, whole: 0, kept: 0, device: 0 };
      for (const L of LR.languages(src)) {
        // the room map
        let r;
        try { r = run(src, L, '<html><body><div id="war"><svg>' + NAMES.map((n) => '<g class="isle"><text class="nm">' + nameLines(n).map((x, i) => '<tspan x="0" y="' + (40 + i * 27) + '">' + htmlEsc(x) + '</tspan>').join('') + '</text></g>').join('') + '</svg></div></body></html>'); } catch (e) { f.push(L + ': the cut does not run: ' + e.message); continue; }
        const isles = [...r.document.querySelectorAll('g.isle text.nm')], bad = [];
        NAMES.forEach((n, i) => {
          const spans = [...isles[i].childNodes].filter((c) => c.nodeType === 1 && /^tspan$/i.test(c.tagName));
          const shown = spans.map((s) => s.textContent), whole = r.ctx.KunuzUIText(n);
          tally.names++;
          if (whole === n) { if (norm(shown.join(' ')) !== norm(n)) bad.push(i); else tally.kept++; return; }
          const lines = roomCut(norm(whole));
          if (shown.length !== lines.length || shown.some((x, j) => norm(x) !== norm(lines[j]))) { bad.push(i); return; }
          if (spans.some((s, j) => j && Number(s.getAttribute('y')) !== Number(spans[0].getAttribute('y')) + 27 * j)) { bad.push(i); return; }
          if (dirOf(isles[i]) !== (ARABIC.test(whole) ? 'rtl' : 'ltr')) { bad.push(i); return; }
          tally.whole++;
        });
        if (bad.length) f.push(L + ': room map: ' + bad.length + ' island names not shown whole as their translation (first: category ' + bad[0] + ')');
        // the one-device map: the Arabic names, and for an overlay cut the names its bank gives (core.json) as the page holds them
        const core = LR.coreNames(L), sources = NAMES.concat(Object.values(core));
        let d;
        try { d = run(src, L, '<html><body><div class="journey-app"><svg class="j-island-map">' + sources.map((n) => '<g class="j-map-island"><text class="j-map-flag" y="13">1</text>' + journeyLines(n).map((x, i) => '<text class="j-map-label" x="95" y="' + (107 + i * 23) + '">' + htmlEsc(x) + '</text>').join('') + '</g>').join('') + '</svg></div></body></html>'); } catch (e) { f.push(L + ': the cut does not run on the one-device map: ' + e.message); continue; }
        const gs = [...d.document.querySelectorAll('g.j-map-island')], badD = [];
        sources.forEach((n, i) => {
          const labels = [...gs[i].childNodes].filter((c) => c.nodeType === 1 && /j-map-label/.test(c.getAttribute('class') || ''));
          const shown = labels.map((x) => x.textContent), whole = d.ctx.KunuzUIText(n), from = journeyLines(n);
          const want = whole !== n ? deviceCut(norm(whole)) : from.length <= 2 ? from : deviceCut(norm(n));
          if (shown.length !== want.length || shown.some((x, j) => norm(x) !== norm(want[j]))) { badD.push(i); return; }
          if (labels.some((x, j) => j && Number(x.getAttribute('y')) !== 107 + 23 * j)) { badD.push(i); return; }
          if (labels.some((x) => dirOf(x) !== (ARABIC.test(shown.join(' ')) ? 'rtl' : 'ltr'))) { badD.push(i); return; }
          tally.device++;
        });
        if (badD.length) f.push(L + ': one-device map: ' + badD.length + ' island names not shown whole in two lines at most (first: name ' + badD[0] + ')');
      }
      // the four overlay cuts name every bank and pack category as solo play does
      for (const L of ['am', 'om', 'en', 'fa']) {
        const tr = LR.uiText(src, L), names = Object.assign({}, LR.packNames(L), LR.coreNames(L));
        const hanna = JSON.parse(read('lang/content/' + L + '/hanna-ui.json')).keys || {};
        const miss = Object.keys(names).filter((ar) => !(ar in hanna) && tr(ar) !== names[ar]);
        if (miss.length) f.push(L + ': ' + miss.length + ' category names differ from the names solo play shows (pack files, core.json)');
      }
      return { f, tally };
    };
    const src15 = read('quest-i18n.js'), r15 = check15(src15), missed15 = []; let n15 = 0;
    if (LR.fold(src15) !== src15) r15.f.push('quest-i18n.js is not the fold of its files: run tools/tr4-quest-i18n.cjs');
    const firstPack = Object.keys(LR.packNames('en'))[0], firstCore = Object.keys(LR.coreNames('en'))[0];
    for (const [label, S] of [
      ['each room tspan translated alone again', src15.replace('    if (isleText(n)) { isleName(n); return; }\n', '').replace('var isle = isleOf(n.parentNode); if (isle) { isleName(isle); return; } ', '')],
      ['each one-device line translated alone again', src15.replace('    if (mapLabel(n)) { mapName(n.parentNode); return; }\n', '').replace(' if (mapLabel(n.parentNode)) { mapName(n.parentNode.parentNode); return; }', '')],
      ['a long room name kept in two lines', src15.replace('    if (nm.length <= 30) return halves(nm);', '    if (nm.length <= 300) return halves(nm);')],
      ['a one-device name in more than two lines', src15.replace('  function mapLines(nm) { return nm.length <= 16 ? [nm] : halves(nm); }', '  function mapLines(nm) { return nm.length <= 16 ? [nm] : nm.split(\' \'); }')],
      ['the direction of a line left to the page', src15.replace("function lineDir(el, line) { if (el.style) el.style.direction = ", "function lineDir(el, line) { if (0) el.style.direction = ")],
      ['an English pack name dropped', LR.editLine(src15, 'en', (o) => { delete o[firstPack]; })],
      ['an English bank name back to its long display form', LR.editLine(src15, 'en', (o) => { o[firstCore] = o[firstCore] + ' (gloss)'; })],
    ]) { n15++; if (S === src15 || !check15(S).f.length) missed15.push(label); }
    report('Q15', 'every island name on both War maps shows whole in the reader\'s language when its table translates it (words whole, the maps\' line rules), and whole as it came when not', f15base.concat(r15.f, missed15.map((m) => 'MUTANT SURVIVED: ' + m)), 'names=' + NAMES.length + ' checked=' + r15.tally.names + ' whole=' + r15.tally.whole + ' kept=' + r15.tally.kept + ' device=' + r15.tally.device + ' mutants=' + n15);
  }

  // ---------- Q16: lang-rest 3 (2026-12-03), the room admin card in the reader's language ----------
  // The card is built in the page (quest-theme/room-features.js), not by the room server. Each of its words goes through
  // the page's display translator (say(), the cut's KunuzUIText) before a player's or a team's name is joined to it; so do
  // the remove and deduct questions and the removed player's notice. Every language cut translates the eight words.
  {
    const W16 = ['النقاط', 'إدارة الغرفة', 'طرد', 'مشاهد', 'تطرد هذا اللاعب؟', 'خصم نقاط', 'كم نقطة تخصم؟', 'أخرجك صاحب الغرفة'];
    const check16 = (rf, src) => {
      const f = [];
      if (rf.indexOf("const say = (text) => {") < 0 || rf.indexOf("global.KunuzUIText(text)") < 0) f.push('room-features.js has no say() through KunuzUIText');
      W16.forEach((w, i) => {
        const lit = "'" + w + "'", all = rf.split(lit).length - 1, said = rf.split('say(' + lit + ')').length - 1;
        if (!all) f.push('room-features.js lost card word ' + i); else if (all !== said) f.push('card word ' + i + ' is shown untranslated in ' + (all - said) + ' of ' + all + ' places');
      });
      for (const L of LR.languages(src)) {
        const tr = LR.uiText(src, L), miss = W16.filter((w) => { const t = tr(w); return !t || t === w || !String(t).trim(); });
        if (miss.length) f.push(L + ': ' + miss.length + ' card words have no translation');
      }
      return f;
    };
    const RF = read('quest-theme/room-features.js'), src16 = read('quest-i18n.js'), f16 = check16(RF, src16), missed16 = []; let n16 = 0;
    for (const [label, rf, S] of [
      ['the remove button word shown as written', RF.replace("say('" + W16[2] + "')", "'" + W16[2] + "'"), src16],
      ['the deduct question shown as written', RF.replace("say('" + W16[6] + "')", "'" + W16[6] + "'"), src16],
      ['a card word dropped from German', RF, LR.editLine(src16, 'de', (o) => { delete o[W16[1]]; })],
      ['a card word dropped from English', RF, LR.editLine(src16, 'en', (o) => { delete o[W16[5]]; })],
    ]) { n16++; if ((rf === RF && S === src16) || !check16(rf, S).length) missed16.push(label); }
    report('Q16', 'the room admin card, its two questions and the removed player\'s notice are in the reader\'s language in every language', f16.concat(missed16.map((m) => 'MUTANT SURVIVED: ' + m)), 'words=' + W16.length + ' mutants=' + n16);
  }

  // ---------- Q17: lang-rest 4 (2026-12-03), the War messages say their verb once, and pink is a colour ----------
  // A War message is <lead verb> <island> <tail> (quest-harb.html, solo and room). The base rows leave the two lead verbs
  // empty and the tails carry the verb; a cut that fills a lead verb must start the tails of that verb with the dash, or the
  // verb is said twice (on live: en, fa and am). en, fa and am also say the verb in the third message (held) like Arabic.
  // The colour «pink» is a colour in en, fa and am (it read "My wird" and the like).
  {
    const V = { noQ: ['خمدت', '— نفدت أسئلة فئتها، ولم تتحرّك راية.'] };
    const harb = read('quest-harb.html');
    // the three tails as the page writes them (solo lines), read from the page itself
    const tails = [...harb.matchAll(/"(خمدت|صمدت) <b>"\+nm\+"<\/b> ([^"]+)"/g)].slice(0, 3).map((m) => [m[1], m[2]]);
    const PINK = { 'وردي': 1, 'ورديّ': 1 }, PINKV = { en: 'Pink', fa: 'صورتی', am: 'ሮዝ' };
    const check17 = (src) => {
      const f = [];
      if (tails.length !== 3) return ['quest-harb.html no longer writes its three War messages as verb, island, tail'];
      for (const L of LR.languages(src)) {
        const tr = LR.uiText(src, L);
        tails.forEach(([verb, tail], i) => {
          const v = tr(verb), t = String(tr(tail));
          if (v === verb && L !== 'ar') return; // no row for the verb: the page's Arabic stays (not this check)
          if (String(v).trim() && !t.trim().startsWith('—')) f.push(L + ': message ' + (i + 1) + ' says its verb twice');
          if (PINKV[L] && (String(v).trim() || t.trim().startsWith('—'))) f.push(L + ': message ' + (i + 1) + ' does not say its verb after the island once');
        });
        if (PINKV[L]) Object.keys(PINK).forEach((k) => { if (tr(k) !== PINKV[L]) f.push(L + ': pink is not the colour'); });
      }
      return f;
    };
    const src17 = read('quest-i18n.js'), f17 = check17(src17), missed17 = []; let n17 = 0;
    for (const [label, S] of [
      ['the English lead verb filled again', LR.editLine(src17, 'en', (o) => { o[tails[0][0]] = 'Went dormant'; })],
      ['the English held message loses its verb', LR.editLine(src17, 'en', (o) => { o[tails[2][1]] = '— the defender repelled the hit, and no flag moved.'; })],
      ['Persian pink back to my wird', LR.editLine(src17, 'fa', (o) => { o[Object.keys(PINK)[0]] = 'ورد من'; })],
      ['Amharic lead verb filled again', LR.editLine(src17, 'am', (o) => { o[tails[1][0]] = 'ጸንቷል'; })],
    ]) { n17++; if (S === src17 || !check17(S).length) missed17.push(label); }
    report('Q17', 'each War message says its verb once in every language (en, fa, am in all three), and pink is the colour in en, fa, am', f17.concat(missed17.map((m) => 'MUTANT SURVIVED: ' + m)), 'messages=' + tails.length + ' mutants=' + n17);
  }

  // ---------- Q18: lang-rest 5 (2026-12-03), a category name on the picker never breaks inside a word ----------
  // The picker (journey.js categories() and quizCategories(), on the board, War, test, dive and Hanna pages) cut names
  // anywhere (theme.css overflow-wrap:anywhere): 80 cuts on the board, 252 on Hanna on live. The rule now keeps words
  // whole and journey.js fits a name whose longest word is wider than its button (floor 8px, then half of each gap, floor
  // 7px) a frame after any change, on resize and when the fonts arrive; Hanna's own list keeps its page's fitter.
  {
    const css = read('quest-theme/theme.css'), J = read('quest-theme/journey.js');
    const RULE = /\.ezik-treasure-theme \.j-cat-pick b\{([^}]*)\}/;
    const check18 = (c, j) => {
      const f = [], r = (RULE.exec(c) || [])[1];
      if (r === undefined) f.push('theme.css has no picker name rule');
      else if (!/overflow-wrap:normal/.test(r) || !/word-break:normal/.test(r) || /anywhere|break-all/.test(r)) f.push('the picker name rule lets a word break');
      if (/\.j-cat-pick b\{[^}]*overflow-wrap:anywhere/.test(c)) f.push('a picker rule still breaks words anywhere');
      ['function fitPickNames() {', "doc.querySelectorAll('.j-category-picker .j-cat-pick b')", "if (name.closest('.j-hanna-list')) return;", "global.addEventListener('resize', schedulePickFit);",
        "doc.fonts.ready.then(schedulePickFit", ".observe(doc.documentElement, { childList: true, subtree: true, characterData: true });", 'floor = 8;', 'floor = 7; shrink();', "name.style.marginInline = -gap / 2 + 'px'; room += gap;"].forEach((m) => { if (j.indexOf(m) < 0) f.push('the picker fitter lost: ' + m.slice(0, 60)); });
      return f;
    };
    const f18 = check18(css, J), missed18 = []; let n18 = 0;
    for (const [label, c, j] of [
      ['the rule breaks words anywhere again', css.replace('.j-cat-pick b{font:700 15px/1.45 var(--k-display);overflow-wrap:normal;word-break:normal}', '.j-cat-pick b{font:700 15px/1.45 var(--k-display);overflow-wrap:anywhere}'), J],
      ['the fitter gone', css, J.replace('function fitPickNames() {', 'function fitPickNamesOff() {')],
      ['no fit on resize', css, J.replace("global.addEventListener('resize', schedulePickFit);", '')],
      ['a full gap taken', css, J.replace("name.style.marginInline = -gap / 2 + 'px'; room += gap;", "name.style.marginInline = -gap + 'px'; room += 2 * gap;")],
    ]) { n18++; if ((c === css && j === J) || !check18(c, j).length) missed18.push(label); }
    report('Q18', 'a category name on the picker wraps only between words and a word wider than its button is fitted, on every picker page', f18.concat(missed18.map((m) => 'MUTANT SURVIVED: ' + m)), 'mutants=' + n18);
  }

  // ---------- Q19: lang-rest 6 (2026-12-03), the Tamil dive haul is a collection, not plunder ----------
  // The Tamil word for the diver's haul was kollai (plunder, robbery loot) in eight texts and both tail templates; it is
  // sekarippu (a collection) in every form. The old word appears nowhere in the tables or their Tamil sources.
  {
    const OLD = 'கொள்ளை', NEW = 'சேகரிப்ப';
    const FILES19 = ['quest-i18n.js', 'quest-i18n/ta.js', 'lang/content/ta/quest-ui.json', 'lang/content/ta/quest-ui-extra.json', 'lang/content/ta/hanna-ui.json'];
    const check19 = (T) => {
      const f = [];
      FILES19.forEach((p) => { const n = T[p].split(OLD).length - 1; if (n) f.push(p + ' still says plunder (' + n + ')'); });
      const shown = T['quest-i18n/ta.js'].split(NEW).length - 1;
      if (shown < 20) f.push('quest-i18n/ta.js says the new word ' + shown + ' times (20 expected: every place the old one was)');
      return f;
    };
    const T19 = {}; FILES19.forEach((p) => { T19[p] = read(p); });
    const f19 = check19(T19), missed19 = []; let n19 = 0;
    for (const [label, p] of [['the old word back in the Tamil cut', 'quest-i18n/ta.js'], ['the old word back in the Tamil source', 'lang/content/ta/quest-ui.json']]) {
      n19++; const M = Object.assign({}, T19); M[p] = T19[p].replace(NEW + 'ு', OLD); if (M[p] === T19[p] || !check19(M).length) missed19.push(label);
    }
    report('Q19', 'the Tamil dive haul reads sekarippu (a collection) everywhere, never kollai (plunder)', f19.concat(missed19.map((m) => 'MUTANT SURVIVED: ' + m)), 'files=' + FILES19.length + ' mutants=' + n19);
  }
  // ---------- lang-rest2 (2026-12-03, order ORDER-LANG-REST2-AGENT-2026-12-03): Q20-Q25 ----------
  // The 73 categories (the bank's 53 and the 20 of the packs of the manifest) by their Arabic names, the cut of a language
  // run as it ships (KunuzUIText and KunuzUIMapName), and the line objects of quest-i18n.js.
  const LR_TOOL = require('../tools/tr4-quest-i18n.cjs');
  const LR2 = (() => {
    const bank = {}; vm.createContext(bank); vm.runInContext(read('quest-data/kunuz-bank-3147.js'), bank);
    const manifest = read('quest-data/kunuz-packs-manifest.js'), slugs = [...manifest.matchAll(/"slug": "([a-z0-9-]+)"/g)].map((m) => m[1]);
    const CATS = bank.DATA.cats.map((c) => ({ id: c[0], ar: c[1], pack: false }));
    slugs.forEach((s) => { let reg = null; vm.runInNewContext(read('quest-data/kunuz-pack-' + s + '.js'), { KZV: { register: (x) => { reg = x; } } }); ((reg && reg.cats) || []).forEach((c) => CATS.push({ id: c.id, ar: c.name, pack: true })); });
    const cut = (src, L) => {
      const store = Store(); store.setItem(LR.UI_KEY, L);
      const ctx = { localStorage: store, document: { body: null, documentElement: { setAttribute() {} }, addEventListener() {}, querySelector: () => null } };
      ctx.window = ctx; vm.createContext(ctx); vm.runInContext(LR.split(src, L), ctx);
      return ctx;
    };
    const lineObj = (src, L) => { const m = new RegExp('^\\s*STRINGS\\.' + L + ' = Object\\.assign\\(STRINGS\\.' + L + ' \\|\\| \\{\\}, (\\{.*\\})\\);$', 'm').exec(src); return m ? JSON.parse(m[1]) : null; };
    const baseRow = (src, L) => { const m = /^\s*var STRINGS = (\{.*\});.*$/m.exec(src); return m ? JSON.parse(m[1])[L] || {} : {}; };
    const editBase = (src, L, fn) => src.split('\n').map((l) => { const m = /^(\s*var STRINGS = )(\{.*\})(;.*)$/.exec(l); if (!m) return l; const o = JSON.parse(m[2]); fn(o[L] || {}); return m[1] + JSON.stringify(o) + m[3]; }).join('\n');
    const ARABIC = /[\u0600-\u06ff\u0750-\u077f\ufb50-\ufdff\ufe70-\ufeff]/;
    const ARABIC_SCRIPT = ['fa', 'ur', 'ps', 'ku'];
    const SCRIPT = { am: /[\u1200-\u137f]/, hi: /[\u0900-\u097f]/, bn: /[\u0980-\u09ff]/, ta: /[\u0b80-\u0bff]/, zh: /[\u4e00-\u9fff]/, ru: /[\u0400-\u04ff]/, uz: /[\u0400-\u04ff]/, fa: ARABIC, ur: ARABIC, ps: ARABIC, ku: ARABIC };
    return { CATS, cut, lineObj, baseRow, editBase, ARABIC, ARABIC_SCRIPT, SCRIPT, TABLES: LR_TOOL.TABLES };
  })();

  // ---------- Q20: lang-rest2 1, the War room's admin card folds to its title ----------
  // quest-theme/room-features.js run in linkedom with a stub room socket (kfxState of a host with two players): in the War
  // room (body.journey-room, .journey-app data-game=harb) the card stays in .journey-app (on top), folded by default: its
  // title is a button (aria-expanded false, aria-controls the card) holding the card's title as the reader's language gives
  // it, and its kick buttons are hidden (hidden, and the folded style hides them). A tap opens it with its buttons, a repaint
  // of the card keeps it open, a second tap folds it. Folded it is a bar whose margin, padding and tap height add up to
  // no more than 53px, the smallest gap between the War header and the map (390 wide: the map starts 53px under the header;
  // 1366 wide: 64px; lr2 measure: the folded card covers 0px of the map at both, the open card as before). Hanna's room
  // card is unchanged (no fold, every button shown).
  {
    const { parseHTML } = require('linkedom');
    const room = (rf, game) => {
      const { document } = parseHTML('<html><head></head><body class="ezik-treasure-theme journey-room"><div class="journey-app" data-game="' + game + '"><header class="j-header">h</header><main class="j-content"></main></div><div id="root"></div></body></html>');
      class FakeSocket {
        constructor(url) { this.url = url; this.readyState = 1; this.l = {}; this.sent = []; }
        addEventListener(t, fn) { (this.l[t] = this.l[t] || []).push(fn); }
        send(d) { this.sent.push(d); }
        fire(t, data) { const ev = { data: JSON.stringify(data), stopImmediatePropagation() {} }; (this.l[t] || []).forEach((fn) => fn(ev)); }
      }
      const ctx = { document, WebSocket: FakeSocket, fetch: () => Promise.resolve(null), MutationObserver: class { observe() {} }, setTimeout: () => 0, KunuzUIText: (s) => 'T:' + s, confirm: () => false, prompt: () => null };
      ctx.window = ctx; vm.createContext(ctx); vm.runInContext(rf, ctx);
      const ws = new ctx.WebSocket('wss://trial.example/ws/123456');
      const state = () => ws.fire('message', { t: 'kfxState', host: true, members: [{ id: 'm1', name: 'Team B' }, { id: 'm2', name: 'Team A' }], deduct: false });
      state();
      const other = () => { const w2 = new ctx.WebSocket('wss://trial.example/ws/654321'); w2.fire('message', { t: 'kfxState', host: true, members: [{ id: 'm1', name: 'Team B' }, { id: 'm2', name: 'Team A' }], deduct: false }); };
      return { document, state, other, card: () => document.querySelector('section[data-kfx-controls]') };
    };
    const buttons = (c) => Array.from(c.children).filter((b) => b.classList.contains('j-secondary'));
    const shown = (c) => buttons(c).filter((b) => !b.hidden).length;
    const check20 = (rf) => {
      const f = [];
      const W = room(rf, 'harb'), c0 = W.card();
      if (!c0) return ['War room: no admin card'];
      const tg = c0.querySelector('h2 > button.kfx-fold-toggle'), css = (W.document.getElementById('kfx-fold-style') || {}).textContent || '';
      if (!tg) return ['War room: the card title is not a toggle button'];
      if (!c0.closest('.journey-app')) f.push('War room: the card left the top of the page (.journey-app)');
      if (c0.getAttribute('data-kfx-fold') !== 'closed' || tg.getAttribute('aria-expanded') !== 'false') f.push('War room: the card is not folded by default');
      if (shown(c0) !== 0 || buttons(c0).length !== 2) f.push('War room: folded, the card shows ' + shown(c0) + ' of ' + buttons(c0).length + ' buttons');
      if (tg.textContent.trim() !== c0.getAttribute('aria-label') || !/^T:/.test(tg.textContent.trim())) f.push('War room: the folded title is not the card title in the reader\'s language');
      if (!c0.id || tg.getAttribute('aria-controls') !== c0.id) f.push('War room: the toggle does not name its card');
      if (!/\[data-kfx-fold=closed\]>\.j-secondary\{display:none\}/.test(css)) f.push('War room: the folded card\'s style does not hide its buttons');
      const bar = /\[data-kfx-fold=closed\]\{margin-top:(\d+)px;padding-top:(\d+)px;padding-bottom:(\d+)px\}/.exec(css), tap = /\[data-kfx-fold=closed\] \.kfx-fold-toggle\{min-height:(\d+)px\}/.exec(css);
      if (!bar || !tap) f.push('War room: the folded bar has no fixed margin, padding and tap height');
      else if (Number(bar[1]) + Number(bar[2]) + Number(bar[3]) + Number(tap[1]) > 53) f.push('War room: the folded bar is ' + (Number(bar[1]) + Number(bar[2]) + Number(bar[3]) + Number(tap[1])) + 'px, more than the 53px between the header and the map');
      if (typeof tg.onclick === 'function') tg.onclick();
      const c1 = W.card(), tg1 = c1 && c1.querySelector('.kfx-fold-toggle');
      if (!c1 || !tg1 || c1.getAttribute('data-kfx-fold') !== 'open' || tg1.getAttribute('aria-expanded') !== 'true' || shown(c1) !== 2) f.push('War room: a tap does not open the card with its buttons');
      W.state();
      const c2 = W.card(), tg2 = c2 && c2.querySelector('.kfx-fold-toggle');
      if (!c2 || c2.getAttribute('data-kfx-fold') !== 'open' || shown(c2) !== 2) f.push('War room: a repaint folds the opened card again');
      if (tg2 && typeof tg2.onclick === 'function') tg2.onclick();
      const c3 = W.card();
      if (!c3 || c3.getAttribute('data-kfx-fold') !== 'closed' || shown(c3) !== 0) f.push('War room: a second tap does not fold the card');
      // opened, then another room: its card starts folded
      const tg3 = c3 && c3.querySelector('.kfx-fold-toggle'); if (tg3 && typeof tg3.onclick === 'function') tg3.onclick();
      W.other();
      const c4 = W.card();
      if (!c4 || c4.getAttribute('data-kfx-fold') !== 'closed' || shown(c4) !== 0) f.push('War room: a new room\'s card starts open (the last room\'s open state carried over)');
      const H = room(rf, 'hanna'), h0 = H.card();
      if (!h0) f.push('Hanna room: no admin card');
      else if (h0.hasAttribute('data-kfx-fold') || h0.querySelector('.kfx-fold-toggle') || shown(h0) !== 2) f.push('Hanna room: the card changed (folded or a button hidden)');
      return f;
    };
    const RF20 = read('quest-theme/room-features.js'), f20 = check20(RF20), missed20 = []; let n20 = 0;
    for (const [label, M] of [
      ['opened by default', RF20.replace('  let foldOpen = false;\n', '  let foldOpen = true;\n').replace('foldRoom = this.url; foldOpen = false;', 'foldRoom = this.url; foldOpen = true;')],
      ['the open state carried into another room', RF20.replace(' if (foldRoom !== this.url) { foldRoom = this.url; foldOpen = false; }', '')],
      ['no fold in the War room', RF20.replace("document.querySelector('.journey-app')?.dataset.game === 'harb'", "document.querySelector('.journey-app')?.dataset.game === 'none'")],
      ['folded in every room', RF20.replace(" && document.querySelector('.journey-app')?.dataset.game === 'harb';", ';')],
      ['buttons shown while folded', RF20.replace("if (b.classList.contains('j-secondary')) b.hidden = !open;", "if (b.classList.contains('j-secondary')) b.hidden = false;").replace("      card + '[data-kfx-fold=closed]>.j-secondary{display:none}';", "      '';")],
      ['the open state lost on a repaint', RF20.replace('    set(foldOpen);\n', '    set(false);\n')],
      ['a tap does nothing', RF20.replace('    toggle.onclick = () => set(!foldOpen);\n', '')],
      ['a folded bar taller than the gap', RF20.replace('{margin-top:4px;padding-top:5px;padding-bottom:5px}', '{margin-top:14px;padding-top:5px;padding-bottom:5px}')],
    ]) { n20++; if (M === RF20 || !check20(M).length) missed20.push(label); }
    report('Q20', 'the War room\'s admin card is folded to its title by default, opens and folds on a tap, keeps its state, covers no map folded; Hanna\'s card unchanged', f20.concat(missed20.map((m) => 'MUTANT SURVIVED: ' + m)), 'mutants=' + n20);
  }

  // ---------- Q21: lang-rest2 2, every table names all 73 categories ----------
  // Each of the 23 language cuts translates the Arabic name of every category (the bank's 53 and the packs' 20): not the
  // Arabic name, not empty, and with no Arabic letter in a reader whose script is not Arabic. A reader in an Arabic script
  // (fa ur ps ku) may keep a name identical to the Arabic only when its own line holds it so (a deliberate same name).
  {
    const check21 = (src) => {
      const f = [];
      for (const L of LR.languages(src)) {
        const tr = LR.uiText(src, L), own = LR2.lineObj(src, L) || {}, miss = [], arab = [];
        LR2.CATS.forEach((c) => {
          const t = String(tr(c.ar) == null ? '' : tr(c.ar));
          if (!t.trim() || (t === c.ar && !(LR2.ARABIC_SCRIPT.includes(L) && own[c.ar] === c.ar))) miss.push(c.id);
          else if (!LR2.ARABIC_SCRIPT.includes(L) && LR2.ARABIC.test(t)) arab.push(c.id);
        });
        if (miss.length) f.push(L + ': ' + miss.length + ' of ' + LR2.CATS.length + ' category names untranslated (first: ' + miss[0] + ')');
        if (arab.length) f.push(L + ': ' + arab.length + ' category names hold Arabic letters (first: ' + arab[0] + ')');
      }
      return f;
    };
    const src21 = read('quest-i18n.js'), f21 = check21(src21), missed21 = []; let n21 = 0;
    const pack0 = LR2.CATS.find((c) => c.pack), bank0 = LR2.CATS[0];
    for (const [label, S] of [
      ['a German pack name dropped', LR.editLine(src21, 'de', (o) => { delete o[pack0.ar]; })],
      ['an Amharic bank name dropped', LR.editLine(src21, 'am', (o) => { delete o[bank0.ar]; })],
      ['an Arabic word in a Chinese name', LR.editLine(src21, 'zh', (o) => { o[pack0.ar] = String(o[pack0.ar]) + bank0.ar; })],
    ]) { n21++; if (S === src21 || !check21(S).length) missed21.push(label); }
    report('Q21', 'every one of the 23 language tables names all ' + LR2.CATS.length + ' categories in its own script', f21.concat(missed21.map((m) => 'MUTANT SURVIVED: ' + m)), 'categories=' + LR2.CATS.length + ' mutants=' + n21);
  }

  // ---------- Q22: lang-rest2 3, the held message says its verb once, after the island ----------
  // The War page writes "<lead verb> <b>island</b> <tail>"; the held message (the defender repelled the hit) is the third of
  // the three in resultText and in roomResultText, with the same two keys. In the 19 tables and in en, fa, am the lead verb
  // is empty and the tail says the verb before its dash (after the island), once: the verb is not said again after the dash.
  // (om says the verb of all three messages in the lead, once, before its dash-led tails: Q17.)
  {
    const harb = read('quest-harb.html'), DASH = '\u2014';
    const held = (fn) => { const at = harb.indexOf('function ' + fn + '('), end = harb.indexOf('\nfunction ', at + 1); const ms = [...harb.slice(at, end).matchAll(/return "([^"<]*) <b>"\+(?:esc\()?nm\)?\+"<\/b> ([^"]+)"(?:;|\})/g)]; return ms.length >= 3 ? [ms[ms.length - 1][1], ms[ms.length - 1][2].trim()] : null; };
    const solo22 = held('resultText'), room22 = held('roomResultText');
    const check22 = (src) => {
      const f = [];
      if (!solo22 || !room22) return ['quest-harb.html no longer writes its held message as verb, island, tail'];
      if (solo22[0] !== room22[0] || solo22[1] !== room22[1]) f.push('the room copy of the held message has other keys than the solo copy');
      const [V, T] = solo22;
      for (const L of LR2.TABLES.concat(['en', 'fa', 'am'])) {
        const tr = LR.uiText(src, L), lead = String(tr(V) == null ? '' : tr(V)).trim(), tail = String(tr(T) == null ? '' : tr(T)).trim();
        const i = tail.indexOf(DASH), verb = i > 0 ? tail.slice(0, i).trim() : '';
        if (tail === T) { f.push(L + ': the held message is not translated'); continue; }
        if (lead) f.push(L + ': the held message says a verb before the island');
        if (!verb) f.push(L + ': the held message says no verb after the island');
        else if (tail.slice(i + 1).indexOf(verb) >= 0) f.push(L + ': the held message says its verb twice');
      }
      return f;
    };
    const src22 = read('quest-i18n.js'), f22 = check22(src22), missed22 = []; let n22 = 0;
    const T22 = solo22 ? solo22[1] : '', V22 = solo22 ? solo22[0] : '';
    const verbOf = (L) => { const t = String(LR.uiText(src22, L)(T22)); const i = t.indexOf(DASH); return i > 0 ? t.slice(0, i).trim() : 'x'; };
    for (const [label, S] of [
      ['the German held message without its verb again', LR.editLine(src22, 'de', (o) => { const t = String(o[T22] || ''); o[T22] = t.slice(t.indexOf(DASH)); })],
      ['the Chinese verb said before the island too', LR.editLine(src22, 'zh', (o) => { o[V22] = verbOf('zh'); })],
      ['the Hindi verb said again after the dash', LR.editLine(src22, 'hi', (o) => { const t = String(o[T22] || ''); o[T22] = t + ' ' + verbOf('hi'); })],
    ]) { n22++; if (S === src22 || !check22(S).length) missed22.push(label); }
    report('Q22', 'the held War message says its verb once, after the island, in the 19 tables and en, fa, am (solo and room)', f22.concat(missed22.map((m) => 'MUTANT SURVIVED: ' + m)), 'languages=' + (LR2.TABLES.length + 3) + ' mutants=' + n22);
  }

  // ---------- Q23: lang-rest2 4, the English table names a team or a player as they ----------
  // No value of the English cut (its base row, its own line, its patterns, its LOC templates: the War deploy status line
  // is one) says he, his, him, himself, she, her, hers or
  // herself: a team or a player is "they" ("Team A spreads 12 flags over their islands").
  {
    const PRON = /\b(he|his|him|himself|she|her|hers|herself)\b/i;
    const check23 = (src) => {
      const f = [], c = LR.split(src, 'en'), pat = /^\s*var PATTERNS = (\{.*\});.*$/m.exec(c);
      const loc = /^\s*var LOC = (\{.*\});.*$/m.exec(c), locEn = loc ? JSON.parse(loc[1]).en : null, flat = (o) => (o && typeof o === 'object' ? Object.values(o).flatMap(flat) : [o]);
      if (!locEn) f.push('English LOC templates not found');
      const parts = [['base row', LR2.baseRow(c, 'en')], ['own line', LR2.lineObj(c, 'en') || {}], ['patterns', { all: pat ? JSON.stringify(JSON.parse(pat[1]).en || []) : '' }], ['LOC templates', flat(locEn || {}).filter((v) => typeof v === 'string')]];
      for (const [where, o] of parts) { const bad = Object.values(o).filter((v) => typeof v === 'string' && PRON.test(v)); if (bad.length) f.push('English ' + where + ': ' + bad.length + ' values say ' + PRON.exec(bad[0])[1]); }
      return f;
    };
    const src23 = read('quest-i18n.js'), f23 = check23(src23), missed23 = []; let n23 = 0;
    const theirOwn = Object.keys(LR2.lineObj(src23, 'en') || {}).find((k) => /\btheir islands\b/.test((LR2.lineObj(src23, 'en') || {})[k]));
    const theirBase = Object.keys(LR2.baseRow(src23, 'en')).find((k) => /\btheir\b/.test(LR2.baseRow(src23, 'en')[k]));
    for (const [label, S] of [
      ['over his islands again (own line)', LR.editLine(src23, 'en', (o) => { if (theirOwn) o[theirOwn] = o[theirOwn].replace('their islands', 'his islands'); })],
      ['his again in the base row', LR2.editBase(src23, 'en', (o) => { if (theirBase) o[theirBase] = o[theirBase].replace(/\btheir\b/, 'his'); })],
      ['his again in the War deploy template (LOC)', src23.replace('"deal":"spreads {1} over their islands"', '"deal":"spreads {1} over his islands"')],
    ]) { n23++; if (S === src23 || !check23(S).length) missed23.push(label); }
    report('Q23', 'the English table names a team or a player as they (no he, his, him, she, her)', f23.concat(missed23.map((m) => 'MUTANT SURVIVED: ' + m)), 'mutants=' + n23);
  }

  // ---------- Q24: lang-rest2 5, one name per category in every table ----------
  // A category has one name in each language: every key of a cut that names a category (its Arabic name, or the same name
  // with other hamza forms, ta marbuta, alif maqsura, marks or article) shows the name the cut gives the category itself;
  // in am, om, en and fa that name is the one solo play shows (the pack files and core.json), and hanna-ui.json gives no
  // other (the Hanna room and solo play share it).
  {
    const C = (a) => String.fromCharCode(a);
    const fold24 = (s) => String(s)
      .replace(new RegExp('[' + C(0x64b) + '-' + C(0x652) + C(0x670) + C(0x640) + ']', 'g'), '')
      .replace(new RegExp('[' + C(0x623) + C(0x625) + C(0x622) + C(0x671) + ']', 'g'), C(0x627))
      .replace(new RegExp(C(0x629), 'g'), C(0x647)).replace(new RegExp(C(0x649), 'g'), C(0x64a))
      .replace(new RegExp('(^|\\s)' + C(0x627) + C(0x644), 'g'), '$1').replace(/[\s:.,()\-]+/g, ' ').trim();
    const byFold = {}; LR2.CATS.forEach((c) => { byFold[fold24(c.ar)] = c; });
    const check24 = (src, hannaOf) => {
      const f = [];
      for (const L of LR.languages(src)) {
        const tr = LR.uiText(src, L), keys = Object.keys(Object.assign({}, LR2.baseRow(src, L), LR2.lineObj(src, L) || {})), two = [];
        keys.forEach((k) => { const c = byFold[fold24(k)]; if (c && k !== c.ar && tr(k) !== tr(c.ar)) two.push(c.id); });
        if (two.length) f.push(L + ': ' + two.length + ' categories have a second name under another spelling (first: ' + two[0] + ')');
      }
      for (const L of ['am', 'om', 'en', 'fa']) {
        const tr = LR.uiText(src, L), solo = Object.assign({}, LR.packNames(L), LR.coreNames(L)), hanna = hannaOf(L);
        const off = Object.keys(solo).filter((ar) => tr(ar) !== solo[ar]), offH = Object.keys(solo).filter((ar) => ar in hanna && hanna[ar] !== solo[ar]);
        if (off.length) f.push(L + ': ' + off.length + ' category names differ from the names solo play shows');
        if (offH.length) f.push(L + ': hanna-ui.json gives ' + offH.length + ' categories another name than solo play');
      }
      return f;
    };
    const H24 = {}; ['am', 'om', 'en', 'fa'].forEach((L) => { H24[L] = JSON.parse(read('lang/content/' + L + '/hanna-ui.json')).keys || {}; });
    const src24 = read('quest-i18n.js'), f24 = check24(src24, (L) => H24[L]), missed24 = []; let n24 = 0;
    const ih = LR2.CATS.find((c) => c.id === 'islamic-history') || LR2.CATS[0];
    for (const [label, S, H] of [
      ['English Islamic History back to its Hanna spelling', LR.editLine(src24, 'en', (o) => { o[ih.ar] = String(o[ih.ar]).toLowerCase(); }), H24],
      ['a German second name under another spelling', LR.editLine(src24, 'de', (o) => { o[ih.ar + C(0x64e)] = 'Islamische Geschichte (alt)'; }), H24],
      ['the Amharic Hanna table with another name', src24, Object.assign({}, H24, { am: Object.assign({}, H24.am, { [ih.ar]: 'x' + String(H24.am[ih.ar] || '') }) })],
    ]) { n24++; if ((S === src24 && H === H24) || !check24(S, (L) => H[L]).length) missed24.push(label); }
    report('Q24', 'one name per category in every table: no second spelling with another name, and am om en fa name each as solo play does (Hanna included)', f24.concat(missed24.map((m) => 'MUTANT SURVIVED: ' + m)), 'mutants=' + n24);
  }

  // ---------- Q25: lang-rest2 6, the short map names and the map placer ----------
  // (a) every language has a short map name for each of the 73 categories (lang/content/<lang>/map-names.json, and
  // lang/content/map-names-ar.json for Arabic): trimmed, no markup, digits 0-9, in the reader's script, with no Arabic letter
  // in a reader whose script is not Arabic, one line (no space) in Chinese; the cut answers each by the Arabic name and by
  // the reader's full name (KunuzUIMapName); journey.js holds the generated MAP_SHORT_AR line; quest-i18n.js places both
  // maps' names through KunuzMapFit. (b) KunuzMapFit (journey.js) run alone in linkedom, widths stubbed at 10 units a
  // letter: a name that fits its map (room 2 lines of 140, one device 2 of 186) is drawn whole at the page's size, in the
  // page's cut or another between whole words; else by its short name; a name with no fitting cut shrinks whole (floor
  // 12); lines are 27 / 23 apart, each takes its script's direction; an Arabic reader keeps a fitting drawing and uses
  // MAP_SHORT_AR for one that does not fit. The real fonts are measured in 24 languages by the lr2 Playwright measure.
  {
    const J25 = read('quest-theme/journey.js'), MARK = '// Lang-rest2 6 (2026-12-03): an island name';
    const MAPLANGS = LR_TOOL.OVERLAY.concat(LR_TOOL.TABLES);
    const files25 = {}; MAPLANGS.forEach((L) => { const p = 'lang/content/' + L + '/map-names.json'; files25[L] = fs.existsSync(path.join(REPO, p)) ? read(p) : null; });
    files25.ar = fs.existsSync(path.join(REPO, 'lang/content/map-names-ar.json')) ? read('lang/content/map-names-ar.json') : null;
    const valueFails = (L, v) => {
      const out = [];
      if (typeof v !== 'string' || !v.trim() || v !== v.replace(/\s+/g, ' ').trim()) out.push('not a trimmed name');
      else {
        if (/[<>&"`{}\\|]/.test(v)) out.push('markup');
        if (Array.from(v).some((ch) => /\p{Nd}/u.test(ch) && !/[0-9]/.test(ch))) out.push('a digit other than 0-9');
        if (L !== 'ar' && !LR2.ARABIC_SCRIPT.includes(L) && LR2.ARABIC.test(v)) out.push('Arabic letters');
        if (L === 'ar' && !LR2.ARABIC.test(v)) out.push('not Arabic');
        if (LR2.SCRIPT[L] && !LR2.SCRIPT[L].test(v)) out.push('not in the reader\'s script');
        if (L === 'zh' && / /.test(v)) out.push('two lines in Chinese');
      }
      return out;
    };
    const fitWorld = (src, arabic) => {
      const { parseHTML } = require('linkedom');
      const { document } = parseHTML('<html><head></head><body><svg id="room"></svg><svg id="solo"></svg></body></html>');
      const ce = document.createElement.bind(document);
      document.createElement = (t) => (t === 'canvas' ? { getContext: () => ({ font: '', measureText: (s) => ({ width: Array.from(s).length * 10 * (ctx.__k || 1), actualBoundingBoxDescent: 6 }) }) } : ce(t));
      const ctx = { document, MutationObserver: class { constructor(fn) { this.fn = fn; } observe() { ctx.__mo = this.fn; } }, getComputedStyle: () => ({ fontSize: '25px', fontStyle: 'normal', fontWeight: '600', fontFamily: 'x' }) };
      document.fonts = { ready: { then: (fn) => { (ctx.__fonts = ctx.__fonts || []).push(fn); } }, addEventListener: (t, fn) => { (ctx.__fonts = ctx.__fonts || []).push(fn); } };
      if (!arabic) ctx.KunuzQuestLang = 'en';
      ctx.window = ctx; vm.createContext(ctx); vm.runInContext(src.slice(src.indexOf(MARK)), ctx);
      const room = (lines) => { const svg = document.getElementById('room'); svg.textContent = ''; const g = document.createElement('g'); g.setAttribute('class', 'isle'); const t = document.createElement('text'); t.setAttribute('class', 'nm'); lines.forEach((l, i) => { const s = document.createElement('tspan'); s.setAttribute('x', '300'); s.setAttribute('y', String(60 + 27 * i)); s.textContent = l; t.appendChild(s); }); g.appendChild(t); svg.appendChild(g); return t; };
      const solo = (lines) => { const svg = document.getElementById('solo'); svg.textContent = ''; const g = document.createElement('g'); g.setAttribute('class', 'j-map-island'); lines.forEach((l, i) => { const s = document.createElement('text'); s.setAttribute('class', 'j-map-label'); s.setAttribute('x', '95'); s.setAttribute('y', String(107 + 23 * i)); s.textContent = l; g.appendChild(s); }); svg.appendChild(g); return g; };
      return { ctx, room, solo };
    };
    const linesOf = (h, kind) => Array.from(h.children).filter((e) => (kind === 'room' ? e.tagName.toLowerCase() === 'tspan' : /j-map-label/.test(e.getAttribute('class') || '')));
    const placer = (J) => {
      const f = [];
      if (J.indexOf(MARK) < 0) return ['journey.js has no KunuzMapFit block'];
      const W = fitWorld(J, false), F = W.ctx.KunuzMapFit;
      if (!F || typeof F.place !== 'function') return ['KunuzMapFit.place is missing'];
      for (const [kind, full, short, want, state] of [
        ['room', 'Geography', 'Geo', ['Geography'], 'full'],
        ['room', 'History of the Gulf region', 'Gulf history', ['History of the', 'Gulf region'], 'full'],
        ['room', 'General knowledge and culture of Kuwait', 'Kuwait culture', ['Kuwait', 'culture'], 'short'],
        ['room', 'Electromagnetism', 'Magnetism', ['Magnetism'], 'short'],
        ['solo', 'Stories of the prophets and messengers', 'Prophets stories', ['Prophets stories'], 'short'],
        ['solo', 'Islamic history of the Gulf', 'Gulf Islam', ['Islamic history', 'of the Gulf'], 'full'],
      ]) {
        const h = kind === 'room' ? W.room([full]) : W.solo([full]);
        F.place(kind, h, full, short);
        const els = linesOf(h, kind), got = els.map((e) => e.textContent);
        if (JSON.stringify(got) !== JSON.stringify(want)) { f.push(kind + ' "' + full + '": shown ' + JSON.stringify(got) + ', expected ' + JSON.stringify(want)); continue; }
        if (h.getAttribute('data-kz-map-name') !== state) f.push(kind + ' "' + full + '": marked ' + h.getAttribute('data-kz-map-name') + ', expected ' + state);
        const step = kind === 'room' ? 27 : 23, y0 = Number(els[0].getAttribute('y'));
        if (els.some((e, i) => Number(e.getAttribute('y')) !== y0 + i * step)) f.push(kind + ' "' + full + '": lines are not ' + step + ' apart');
        if (els.some((e) => e.style.fontSize)) f.push(kind + ' "' + full + '": a fitting name was shrunk');
        if (els.some((e) => !/direction:\s*ltr/.test(e.getAttribute('style') || ''))) f.push(kind + ' "' + full + '": a Latin line is not left to right');
      }
      const h = W.room(['Supercalifragilisticexpialidocious']);
      F.place('room', h, 'Supercalifragilisticexpialidocious', '');
      const els = linesOf(h, 'room'), px = parseFloat(els[0].style.fontSize || '0');
      if (h.getAttribute('data-kz-map-name') !== 'shrunk' || !(px >= 12 && px < 25) || els[0].textContent !== 'Supercalifragilisticexpialidocious') f.push('room: a name with no fitting cut is not shrunk whole (floor 12)');
      const A = fitWorld(J.replace(/(const MAP_SHORT_AR = )\{.*\};/, '$1{"aaaa bbbb cccc dddd eeee ffff gggg hhhh": "aaaa hhhh"};'), true);
      const r = A.room(['aaaa bbbb cccc', 'dddd eeee ffff gggg hhhh']); if (A.ctx.__mo) A.ctx.__mo();
      if (JSON.stringify(linesOf(r, 'room').map((e) => e.textContent)) !== '["aaaa hhhh"]') f.push('Arabic reader: a name that does not fit is not drawn by its short map name');
      const r2 = A.room(['abcd', 'efgh']); if (A.ctx.__mo) A.ctx.__mo();
      if (JSON.stringify(linesOf(r2, 'room').map((e) => e.textContent)) !== '["abcd","efgh"]') f.push('Arabic reader: a fitting name is not kept as the page drew it');
      if (r2.hasAttribute('data-kz-map-name') || linesOf(r2, 'room').some((e) => e.hasAttribute('style'))) f.push('Arabic reader: a fitting name was touched (it must stay exactly as the page drew it)');
      // the foot: a two-line one-device name on the bottom row of a 540-high map (last baseline 535, ink 6 below) is lifted
      // by its overflow (2 units), once, however often it is placed
      const FW = fitWorld(J, false), D = FW.ctx.document, svgF = D.createElement('svg'); svgF.setAttribute('viewBox', '0 0 600 540'); D.body.appendChild(svgF);
      const gF = D.createElement('g'); gF.setAttribute('class', 'j-map-island'); const tF = D.createElement('text'); tF.setAttribute('class', 'j-map-label'); tF.setAttribute('x', '95'); tF.setAttribute('y', '512'); tF.textContent = 'Islamic history of the Gulf'; gF.appendChild(tF); svgF.appendChild(gF);
      FW.ctx.KunuzMapFit.place('solo', gF, 'Islamic history of the Gulf', ''); FW.ctx.KunuzMapFit.place('solo', gF, 'Islamic history of the Gulf', '');
      if (JSON.stringify(linesOf(gF, 'solo').map((e) => Number(e.getAttribute('y')))) !== '[510,533]') f.push('foot: a bottom-row name is not lifted by its overflow, once');
      // placed again in one line (the fonts gave it room), the name returns to the page's own line, not the lifted one
      FW.ctx.KunuzMapFit.place('solo', gF, 'Gulf Islam', '');
      if (JSON.stringify(linesOf(gF, 'solo').map((e) => Number(e.getAttribute('y')))) !== '[512]') f.push('foot: a lifted name placed again in one line does not return to the page\'s own line');
      // an Arabic name that fits but whose last line's ink passes the foot (bottom row of a 540-high one-device map) keeps
      // its lines and text and is lifted by the overflow
      { const D = A.ctx.document, sv = D.createElement('svg'); sv.setAttribute('viewBox', '0 0 600 540'); D.body.appendChild(sv);
        const gA = D.createElement('g'); gA.setAttribute('class', 'j-map-island'); sv.appendChild(gA);
        ['abcd', 'efgh'].forEach((l, i) => { const t = D.createElement('text'); t.setAttribute('class', 'j-map-label'); t.setAttribute('x', '95'); t.setAttribute('y', String(512 + 23 * i)); t.textContent = l; gA.appendChild(t); });
        A.ctx.__mo && A.ctx.__mo();
        const ls = linesOf(gA, 'solo');
        if (JSON.stringify(ls.map((e) => e.textContent)) !== '["abcd","efgh"]' || JSON.stringify(ls.map((e) => Number(e.getAttribute('y')))) !== '[510,533]') f.push('Arabic: a fitting name past the foot of its map is not lifted, or its lines changed');
        sv.parentNode.removeChild(sv); }
      // a name with no fitting cut and no short name shrinks with every word kept, in two lines at most
      { const FULL = 'Geschichte der islamischen Zivilisation und Kultur', g = W.solo([FULL]); F.place('solo', g, FULL, '');
        const ls = linesOf(g, 'solo');
        if (g.getAttribute('data-kz-map-name') !== 'shrunk' || ls.length > 2 || ls.map((e) => e.textContent).join(' ') !== FULL) f.push('one-device: a shrunk name lost words or took more than two lines'); }
      // the fonts arrive wider and no form fits any more: an Arabic name is left as it is, never shrunk
      { const A2 = fitWorld(J.replace(/(const MAP_SHORT_AR = )\{.*\};/, '$1{"aaaa bbbb cccc dddd eeee ffff gggg hhhh": "aaaa hhhh"};'), true);
        const t = A2.room(['aaaa bbbb cccc', 'dddd eeee ffff gggg hhhh']); A2.ctx.__mo && A2.ctx.__mo();
        A2.ctx.__k = 4; (A2.ctx.__fonts || []).forEach((fn) => fn());
        const ls = linesOf(t, 'room');
        if (!(A2.ctx.__fonts || []).length || ls.some((e) => e.style.fontSize) || ls.map((e) => e.textContent).join(' ') !== 'aaaa hhhh') f.push('Arabic: a name was shrunk or changed when the fonts arrived'); }
      // a translated reader's names are the translator's: the Arabic pass never runs for them
      { const T2 = fitWorld(J.replace(/(const MAP_SHORT_AR = )\{.*\};/, '$1{"aaaa bbbb cccc dddd eeee ffff gggg hhhh": "aaaa hhhh"};'), false);
        const t = T2.room(['aaaa bbbb cccc', 'dddd eeee ffff gggg hhhh']); T2.ctx.__mo && T2.ctx.__mo();
        if (linesOf(t, 'room').map((e) => e.textContent).join('|') !== 'aaaa bbbb cccc|dddd eeee ffff gggg hhhh') f.push('a translated reader: the Arabic pass changed a name'); }
      // a room map's names sit in a group moved to their island: the map's foot is not theirs (no lift)
      { const D = W.ctx.document, sv = D.createElement('svg'); sv.setAttribute('viewBox', '0 0 600 100'); D.body.appendChild(sv);
        const g = D.createElement('g'); g.setAttribute('class', 'isle'); const t = D.createElement('text'); t.setAttribute('class', 'nm'); g.appendChild(t); sv.appendChild(g);
        const sp = D.createElement('tspan'); sp.setAttribute('x', '0'); sp.setAttribute('y', '130'); sp.textContent = 'Geography'; t.appendChild(sp);
        F.place('room', t, 'Geography', '');
        if (Number(linesOf(t, 'room')[0].getAttribute('y')) !== 130) f.push('room map: a name was lifted by the map\'s foot (its y is its island\'s)');
        sv.parentNode.removeChild(sv); }
      const r4 = A.room(['aaaa bbbb', 'cccc dddd', 'eeee']); if (A.ctx.__mo) A.ctx.__mo();
      if (JSON.stringify(linesOf(r4, 'room').map((e) => e.textContent)) !== '["aaaa bbbb cccc","dddd eeee"]') f.push('Arabic reader: a drawing over the budget that fits when cut again between words is not cut again');
      const r3 = A.room(['zzzz yyyy xxxx wwww', 'vvvv uuuu tttt ssss']); if (A.ctx.__mo) A.ctx.__mo();
      if (JSON.stringify(linesOf(r3, 'room').map((e) => e.textContent)) !== '["zzzz yyyy xxxx wwww","vvvv uuuu tttt ssss"]' || linesOf(r3, 'room').some((e) => e.style.fontSize)) f.push('Arabic reader: a name with no short map name of its own is not kept exactly as the page drew it');
      return f;
    };
    const check25 = (src, J, files) => {
      const f = [];
      for (const L of MAPLANGS.concat(['ar'])) {
        if (!files[L]) { f.push(L + ': no short map names file'); continue; }
        const keys = JSON.parse(files[L]).keys || {}, miss = LR2.CATS.filter((c) => !(c.ar in keys)), extra = Object.keys(keys).filter((k) => !LR2.CATS.some((c) => c.ar === k));
        if (miss.length) f.push(L + ': ' + miss.length + ' categories have no short map name (first: ' + miss[0].id + ')');
        if (extra.length) f.push(L + ': ' + extra.length + ' short map names name no category');
        const bad = LR2.CATS.filter((c) => c.ar in keys && valueFails(L, keys[c.ar]).length);
        if (bad.length) f.push(L + ': ' + bad.length + ' short map names are not clean (first: ' + bad[0].id + ' ' + valueFails(L, keys[bad[0].ar])[0] + ')');
        if (L === 'ar') continue;
        const ctx = LR2.cut(src, L);
        if (typeof ctx.KunuzUIMapName !== 'function') { f.push(L + ': the cut has no KunuzUIMapName'); continue; }
        const off = LR2.CATS.filter((c) => c.ar in keys && (ctx.KunuzUIMapName(c.ar) !== keys[c.ar] || (ctx.KunuzUIText(c.ar) !== c.ar && ctx.KunuzUIMapName(ctx.KunuzUIText(c.ar)) !== keys[c.ar] && LR2.CATS.filter((d) => ctx.KunuzUIText(d.ar) === ctx.KunuzUIText(c.ar)).length === 1)));
        if (off.length) f.push(L + ': the cut does not give ' + off.length + ' short map names (first: ' + off[0].id + ')');
      }
      if (LR_TOOL.mapShortArLine(J) !== J) f.push('journey.js MAP_SHORT_AR is not lang/content/map-names-ar.json: run tools/tr4-quest-i18n.cjs');
      if (src.indexOf("fit.place('room', el, whole0, mapShort(shown) || mapShort(whole0));") < 0) f.push('quest-i18n.js: the room map names are not placed by KunuzMapFit');
      if (src.indexOf("uiGlobal.KunuzMapFit.place('solo', g, whole, mapShort(shown) || mapShort(whole));") < 0) f.push('quest-i18n.js: the one-device map names are not placed by KunuzMapFit');
      return f.concat(placer(J));
    };
    const src25 = read('quest-i18n.js'), f25 = check25(src25, J25, files25), missed25 = []; let n25 = 0;
    const withFile = (L, fn) => { const o = JSON.parse(files25[L] || '{"keys":{}}'); fn(o.keys); return Object.assign({}, files25, { [L]: JSON.stringify(o) }); };
    const c0 = LR2.CATS[0], cP = LR2.CATS.find((c) => c.pack) || c0;
    for (const [label, S, J, F] of [
      ['a French short name dropped', src25, J25, withFile('fr', (k) => { delete k[cP.ar]; })],
      ['an Arabic word in a Hindi short name', src25, J25, withFile('hi', (k) => { k[c0.ar] = String(k[c0.ar]) + ' ' + c0.ar; })],
      ['a Russian short name in Latin letters', src25, J25, withFile('ru', (k) => { k[c0.ar] = 'Geografiya'; })],
      ['a Chinese short name in two lines', src25, J25, withFile('zh', (k) => { k[c0.ar] = String(k[c0.ar]) + ' ' + String(k[c0.ar]); })],
      ['the cut lost its short names', src25.replace(/^(\s*var MAPNAMES = )\{.*\};/m, '$1{};'), J25, files25],
      ['the Arabic short names edited by hand', src25, J25.replace(/(const MAP_SHORT_AR = )\{/, '$1{"x": "y", '), files25],
      ['the room map names no longer placed by the fitter', src25.replace("fit.place('room', el, whole0, mapShort(shown) || mapShort(whole0));", "void 0;"), J25, files25],
      ['the one-device names no longer placed by the fitter', src25.replace("uiGlobal.KunuzMapFit.place('solo', g, whole, mapShort(shown) || mapShort(whole));", "void 0;"), J25, files25],
      ['the short name never used', src25, J25.replace('    if (short && short !== full) tries.push(K.cut(short), bestCut(short, K.budget, width));\n', ''), files25],
      ['three lines allowed', src25, J25.replace('room: { budget: [140, 140], step: 27,', 'room: { budget: [140, 140, 140], step: 27,'), files25],
      ['a wider room line', src25, J25.replace('room: { budget: [140, 140], step: 27,', 'room: { budget: [400, 400], step: 27,'), files25],
      ['the line step lost', src25, J25.replace("      if (i || lift || yNow !== y0) t.setAttribute('y', String(y0 - lift + i * K.step));\n", ''), files25],
      ['every name shrunk', src25, J25.replace("    if (!lines) { lines = halves(short || full); how = 'shrunk'; }", "    lines = K.cut(full); how = 'shrunk';"), files25],
      ['the Arabic short names ignored', src25, J25.replace("    place(kind, h, shown, MAP_SHORT_AR[shown], drawn, true);", "    place(kind, h, shown, undefined, drawn, true);"), files25],
      ['an Arabic name past the foot left there', src25, J25.replace(' && !pastFoot(h, els, drawn, kind)) return;', ') return;'), files25],
      ['a shrunk name loses words', src25, J25.replace("lines = halves(short || full); how = 'shrunk'; }", "lines = K.cut(short || full).slice(0, K.budget.length); how = 'shrunk'; }"), files25],
      ['an Arabic name shrunk when the fonts arrive', src25, J25.replace('place(h.kzMapKind, h, h.kzMapFull, h.kzMapShort, undefined, h.kzKeep)', 'place(h.kzMapKind, h, h.kzMapFull, h.kzMapShort)'), files25],
      ['the Arabic pass run for a translated reader', src25, J25.replace('  if (global.KunuzQuestLang) return;\n', ''), files25],
      ['a room map name lifted by the map\'s foot', src25, J25.replace("    if (kind !== 'solo') return 0;\n", ''), files25],
      ['the foot of the map ignored', src25, J25.replace('    const lift = below > 0 ? Math.ceil(below) + 1 : 0;' + String.fromCharCode(10), '    const lift = 0;' + String.fromCharCode(10)), files25],
      ['the page\'s own line forgotten after a lift', src25, J25.replace("    const y0 = holder.kzYWritten === yNow && typeof holder.kzY0 === 'number' ? holder.kzY0 : yNow;", '    const y0 = yNow;'), files25],
      ['the direction left to the page', src25, J25.replace("t.style.direction = ARABIC.test(lines[i]) ? 'rtl' : 'ltr'; ", ''), files25],
      ['an Arabic name with no fitting form shrunk', src25, J25.replace('    place(kind, h, shown, MAP_SHORT_AR[shown], drawn, true);\n', '    place(kind, h, shown, MAP_SHORT_AR[shown], drawn);\n'), files25],
      ['every Arabic name placed again even when it fits', src25, J25.replace('    if (fits(drawn, K.budget, measurer(els[0])) && !pastFoot(h, els, drawn, kind)) return;\n', ''), files25],
    ]) { n25++; if ((S === src25 && J === J25 && F === files25) || !check25(S, J, F).length) missed25.push(label); }
    report('Q25', 'every language has a clean short map name for each of the ' + LR2.CATS.length + ' categories, the cuts give them, and both War maps place a name whole at the page\'s size, else by its short name', f25.concat(missed25.map((m) => 'MUTANT SURVIVED: ' + m)), 'languages=' + (MAPLANGS.length + 1) + ' mutants=' + n25);
  }
  const bad = results.filter((r) => !r.ok);
  console.log('SUMMARY ' + (results.length - bad.length) + '/' + results.length + ' pass' + (bad.length ? ' FAILED: ' + bad.map((r) => r.id).join(',') : ''));
  process.exit(bad.length ? 1 : 0);
})();
