// guards/braind-b2r2-guard.cjs -- ORDER BRAIN-D B2R2 (2026-12-04): round 2 of the second repair batch of the answer path. ONE GATE,
// ONE BLOCK PER RULE. Each rule of lib/braind-b2.js B2R2_RULES has a block here, and each block proves its rule BOTH WAYS: on
// (the default) the repair holds; with the rule's server setting off (BRAIND2_<RULE>=off) the tree behaves as it did at the
// end of batch 2. So a rule that stops working, and a switch that stops switching, both fail here.
//
// STAND-INS, NAMED AS STAND-INS: every row, every word "the writer" writes, every answer "the reading model", "the judge" and
// "the library" give in this file and in guards/helpers/braind-b2r2-fixtures.mjs is hand-written for the guard. No model and no
// library is called; what only a model can show is proven on the preview by the lead. The fixtures are NEW questions, rows and
// writer words of the same KIND as the preview witnesses the rules were measured on: no question, book or narration from the
// reports stands in this file, in the fixtures or in the code. Whole turns run offline through the tree's own
// lib/before-writing-v2.js runBw2Turn (helpers/braind-b1-turn.cjs).
'use strict';
const fs = require('fs');
const path = require('path');
const { driveTurn, esm, REPO } = require('./helpers/braind-b1-turn.cjs');

let failures = 0;
let checks = 0;
function ok(name, cond, detail) {
  checks += 1;
  if (cond) { console.log('  PASS  ' + name); return true; }
  failures += 1;
  console.log('  FAIL  ' + name + (detail ? '\n        ' + ascii(detail) : ''));
  return false;
}
const ascii = (s) => String(s).replace(/[^\x20-~]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')).slice(0, 900);
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const quiet = { warn: console.warn };
console.warn = () => {};
const oneLine = (t) => String(t || '').split(/\s+/u).join(' ');
const count = (text, piece) => (piece ? String(text || '').split(piece).length - 1 : 0);
const inBody = (body, words) => !!words && String(body).includes(JSON.stringify(String(words)).slice(1, -1));
const isSpanCall = (call) => String((call && call.system) || '').includes('ONE stored fatwa or lesson');
void read; void oneLine; void count; void driveTurn; void inBody;

// ---- what every block shares: the reading a reading model would hand the turn, a fixture's rows, one driven turn ----------------
let M = null; // the tree's modules, set by the run
const readingOf = (q, part, kase) => {
  if (!part && !kase) return null;
  try {
    const c = M.RP.validatePlan(M.RP.parsePlan(JSON.stringify({ ...(kase ? { case: kase } : {}), parts: [{ q, ...(part || { kind: 'ruling' }) }] })), { question: q, previous: [] });
    return c.ok ? M.RP.readingOf(c.plan, { question: q, previous: [] }) : null;
  } catch { return null; }
};
const rowOf = (f, spec, n) => {
  if (spec.kind) return { ...spec };
  if (spec.encyclopedia) return { kind: 'encyclopedia', title: spec.term, publisher: 'الموسوعة الفقهية الكويتية', part: spec.part, recordId: 'ENC-R2-GUARD-' + n, text: spec.text };
  const url = spec.url || 'https://offline.invalid/r2/guard-' + n;
  const record = M.FF.buildFatwaRecord({ id: 'r2-guard-' + n, sourceKind: 'corpus', title: f.title || f.q, url, publisher: spec.publisher, question: f.question || f.q, answer: spec.answer, scholarId: spec.scholarId });
  return { kind: 'fatwa', title: f.title || f.q, url, publisher: spec.publisher, text: spec.answer, fatwaRecord: record };
};
const answerOf = (row) => String((row.fatwaRecord && row.fatwaRecord.answer) || row.text || '');
const spanFor = (rows) => (call) => {
  const shown = rows.find((row) => row.kind === 'fatwa' && String((call && call.user) || '').includes(answerOf(row).slice(0, 30)));
  if (!shown) return JSON.stringify({ none: true });
  const words = answerOf(shown).split(/\s+/u).filter(Boolean);
  return JSON.stringify({ from: words.slice(0, 5).join(' '), to: words.slice(-5).join(' ') });
};
const keyOf = (row) => String(row.url || row.recordId || '') || (String(row.bookTitle || row.title || '') + '|' + String(row.locator || ''));
/** One fixture turn through the tree's own runBw2Turn. `env` = the server settings of the turn. */
async function drive(f, env = {}, more = {}) {
  const rows = (f.rows || []).map((spec, i) => rowOf(f, spec, f.id + '-' + (i + 1)));
  const calls = [];
  const run = await driveTurn({ question: f.q, rows, writer: f.writer, env, mode: f.mode, reading: f.noReading ? null : readingOf(f.q, f.part, f.case),
    ask: async (call) => { calls.push(call); if (typeof more.ask === 'function') { const own = await more.ask(call, rows); if (own !== undefined) return own; } return isSpanCall(call) ? spanFor(rows)(call) : JSON.stringify(f.judge); },
    ...(more.turn || {}) });
  const body = JSON.stringify((run.writerBodies || [])[0] || '');
  const given = (run.rows || []).map((r) => rows.findIndex((row) => keyOf(row) === keyOf(r)) + 1).sort((a, b) => a - b);
  return { run, rows, body, calls, given, t: run.telemetry || {}, inBody: (words) => inBody(body, words) };
}
void drive;

const RULES = {};

// ---- rule R2A: a file's name is not a book's name ---------------------------------------------------------------------------------
// MEASURED (r2a-measure.mjs over the 45,834 records with no link of the local fatwa packages): 539 of the 1,163 names the records
// give their book are FILES' names -- their parts joined by underscores, the parts that hold a digit being the file's code --
// and batch 2 printed 532 of them (722 records) with the code in the reader's line. The names below are the guard's own, of that shape.
RULES.R2A = async ({ B2, BW, FC }) => {
  const OFF = { BRAIND2_R2A: 'off' };
  const FILE = 'ش0311_دروس المسجد_021_004';
  const WORDS = 'دروس المسجد';
  ok('a name joined by underscores is a file\'s name: its parts that hold a digit go, its words stay', B2.b2SourceBook(FILE, {}) === WORDS, B2.b2SourceBook(FILE, {}));
  ok('the same with the code in other places, and with Arabic-Indic digits', B2.b2SourceBook('دروس المسجد_12', {}) === WORDS && B2.b2SourceBook('07_دروس المسجد', {}) === WORDS
    && B2.b2SourceBook('ش٠٣١١_دروس المسجد_٠٢١', {}) === WORDS && B2.b2SourceBook('ب12_3_دروس المسجد_4', {}) === WORDS);
  ok('words joined by underscores with no code among them are printed as words', B2.b2SourceBook('شرح_كتاب_الطهارة', {}) === 'شرح كتاب الطهارة' && B2.b2SourceBook('_دروس المسجد', {}) === WORDS);
  ok('a file\'s name with no word left names no book', B2.b2SourceBook('ش0311_021_004', {}) === '' && B2.b2SourceBook('D18_shr_gawap_fi_alieman', {}) === '' && B2.b2SourceBook('12_34', {}) === '');
  ok('a number standing free after a book\'s words (an issue, a volume) stays, as batch 2 kept it', B2.b2SourceBook('مجلة الدراسات 030', {}) === 'مجلة الدراسات 030'
    && B2.b2SourceBook('الجامع في الفقه 4', {}) === 'الجامع في الفقه 4' && B2.b2SourceBook('مجلة الدراسات 030', {}) === B2.b2SourceBook('مجلة الدراسات 030', OFF));
  ok('a part that holds words and a free number keeps both', B2.b2SourceBook('ش0311_مجلة الدراسات 030_7', {}) === 'مجلة الدراسات 030');
  ok('a name with no underscore is read as batch 2 read it', ['شرح كتاب البيوع --- فلان بن فلان.DOC', 'Fiqh00112 شرح كتاب البيوع --- فلان', 'H0841', 'فتاوى في الحج'].every((n) => B2.b2SourceBook(n, {}) === B2.b2SourceBook(n, OFF)));
  ok('reading a name twice changes nothing (the turn reads it twice: lib/fatwa-service.js, then the line)', [FILE, 'دروس المسجد_12', 'شرح_كتاب_الطهارة', 'ش0311_021_004', 'مجلة الدراسات 030'].every((n) => B2.b2SourceBook(B2.b2SourceBook(n, {}), {}) === B2.b2SourceBook(n, {})));
  const ROW = { noLink: true, url: '', publisher: 'عالم من العلماء', sourceBook: FILE };
  ok('the source line of a stored fatwa with no link names the book by its words', B2.b2NoLinkSourceLine(ROW, {}) === B2.B2_NOLINK_SOURCE + 'عالم من العلماء' + B2.B2_NOLINK_FROM + WORDS + '.', B2.b2NoLinkSourceLine(ROW, {}));
  ok('a file\'s name with no word left: the line names the collection alone', B2.b2NoLinkSourceLine({ ...ROW, sourceBook: 'ش0311_021_004' }, {}) === B2.B2_NOLINK_SOURCE + 'عالم من العلماء.');
  ok('no underscore and no file code is printed under the rule', !/_/u.test(B2.b2NoLinkSourceLine(ROW, {})) && !/[0-9]/u.test(B2.b2NoLinkSourceLine(ROW, {})));
  ok('BRAIND2_R2A=off: the name is printed as batch 2 printed it (the code in the line)', B2.b2SourceBook(FILE, OFF) === FILE && B2.b2NoLinkSourceLine(ROW, OFF).includes('ش0311_'));
  // the turn: the fatwa that opens the answer, and the fatwa the writer answers from (STAND-INS: the record, its book's name, the
  // judge's and the writer's words; the collection is the tree's own roster row with no source domain inside the brief circle)
  const FS = await esm('lib/fatwa-service.js');
  const Q = 'ما حكم الأذان للمنفرد؟';
  const ANSWER = 'الأذان للمنفرد مشروع مستحب وليس بواجب عليه، فإذا صلى الرجل وحده في بيته أو في سفره استحب له أن يؤذن ويقيم، وإن صلى بلا أذان فصلاته صحيحة ولا شيء عليه.';
  const circle = new Set(FC.FATWA_BRIEF_CIRCLE.flatMap((ring) => ring.ids));
  const NOLINK = FC.FATWA_SCHOLARS.find((s) => !s.sourceDomain && circle.has(s.id));
  ok('the roster still has, inside the brief circle, a collection with no source domain', !!NOLINK);
  const kept = FS.__fatwaTest.normalizeRecord({ uid: NOLINK.id + ':1', id: 1, scholar: { id: NOLINK.id, name: NOLINK.name }, collection: { id: NOLINK.id + ':1', kind: '1', name: FILE },
    title: 'حكم الأذان للمنفرد', content: { type: 'question_answer', question: Q, answer: ANSWER }, source: { url: '', canonicalUrl: '' } }, { currentQuestion: Q, resolvedTopic: Q }, false, true);
  ok('the record test hands the turn a stored fatwa with no link whose book is named by its words', !!kept && kept.noLink === true && kept.url === '' && kept.sourceBook === WORDS, JSON.stringify(kept && { book: kept.sourceBook }));
  // (the row as a tree with the rule off would have kept it: the file's name whole, so that the line's own reading is what is tested)
  const row = { kind: 'fatwa', title: kept.title, url: kept.url, publisher: kept.publisher, scholarId: kept.scholarId, text: kept.answer, passage: kept.passage, recordId: kept.id,
    noLink: true, sourceBook: FILE, fatwaRecord: Object.freeze({ ...kept, raw: null }) };
  const LINE = B2.B2_NOLINK_SOURCE + NOLINK.name + B2.B2_NOLINK_FROM + WORDS + '.';
  const CODED = B2.B2_NOLINK_SOURCE + NOLINK.name + B2.B2_NOLINK_FROM + FILE + '.';
  const WRITER = 'الأذان للمنفرد مشروع مستحب وليس بواجب عليه، وإن صلى بلا أذان فصلاته صحيحة [[1]].';
  const F = { id: 'r2a', q: Q, part: { matter: 'الأذان للمنفرد', asks: 'ruling' }, rows: [row], writer: WRITER };
  const direct = await drive({ ...F, judge: { d: { 1: 2 }, m: { 1: 'w' }, q: { 1: 'same' } } });
  ok('the fatwa that opens the answer: its source line names the book by its words, under the label of the mufti',
    direct.t.directFatwa === true && direct.run.text.includes(BW.BW2_DIRECT_MUFTI + NOLINK.name + '\n' + LINE + '\n') && !direct.run.text.includes('ش0311') && !direct.run.text.includes('_'), oneLine(direct.run.text).slice(-260));
  const directOff = await drive({ ...F, judge: { d: { 1: 2 }, m: { 1: 'w' }, q: { 1: 'same' } } }, OFF);
  ok('BRAIND2_R2A=off: the same turn prints the file\'s name whole, as batch 2 did', directOff.t.directFatwa === true && directOff.run.text.includes(CODED) && !directOff.run.text.includes(LINE));
  const cited = await drive({ ...F, judge: { d: { 1: 1 }, m: { 1: 'w' } } });
  ok('the fatwa the writer answers from: the line that follows the unit names the book by its words, once',
    cited.t.directFatwa !== true && count(cited.run.text, LINE) === 1 && !cited.run.text.includes('ش0311') && cited.run.text.indexOf(LINE) > cited.run.text.indexOf('مشروع مستحب'), oneLine(cited.run.text).slice(0, 300));
  const citedOff = await drive({ ...F, judge: { d: { 1: 1 }, m: { 1: 'w' } } }, OFF);
  ok('BRAIND2_R2A=off: that line too is the file\'s name whole', count(citedOff.run.text, CODED) === 1 && !citedOff.run.text.includes(LINE));
  ok('the rule adds no call and no read: the same calls with it and without it', direct.calls.length === directOff.calls.length && cited.calls.length === citedOff.calls.length && direct.run.net.fetch === 0 && cited.run.net.fetch === 0);
  const src = read('lib/braind-b2.js');
  ok('the rule reads what a name IS, nowhere a collection\'s or a book\'s own name', count(src, "if (b2RuleOn('R2A', env) && s.includes('_')) s = b2FileNameWords(s);") === 1 && !/b2FileNameWords\([^)]*question/u.test(src));
};

// ---- rule R2B: in the detailed and scholar tiers the stored fatwa that opens the answer is shown as the brief tier shows it ----------
// The owner's decision of 4 December (22:33), number 1. MEASURED on the preview of batch 2 (two answers): the opening fatwa was
// printed whole, its broadcast frame included, because the block was asked for with `brief` false in these two tiers, so the
// stretch rule P1C had chosen was not used. The client's expansion is drawn from the tag alone (app.jsx, read only: it does not
// read the answer's tier), so the rule is built in lib/ alone.
RULES.R2B = async ({ B2, BW, FF, FX }) => {
  const F = FX.R2B_FIXTURE;
  const OFF = { BRAIND2_R2B: 'off' };
  const spanAsk = async (call) => (isSpanCall(call) ? JSON.stringify(F.reply) : undefined);
  const turn = (mode, env) => drive({ ...F, mode }, env, { ask: spanAsk });
  const outsideExpansion = (text) => String(text).replace(/<fatwafull\b[^>]*>[\s\S]*?<\/fatwafull>/gu, ' ');
  const behind = (text) => { const m = /<fatwafull matn="([^"]*)"/u.exec(String(text)); return m ? Buffer.from(m[1], 'base64').toString('utf8') : ''; };
  const shownOf = (text) => (/\n\n[^\n]*:\n([\s\S]*?)\n<fatwafull /u.exec(String(text)) || [])[1] || '';
  for (const mode of ['deep', 'scholar']) {
    const on = await turn(mode, {});
    const off = await turn(mode, OFF);
    const record = on.rows[0].fatwaRecord;
    const whole = FF.serverOwnedBlock(record, [], { band: 'adult', brief: false });
    const ref = (on.run.rows.find((r) => r.url === on.rows[0].url) || {}).ref;
    ok(mode + ': the stored fatwa opens the answer, and what is shown is the stretch that answers under the brief block\'s head',
      on.t.directFatwa === true && on.run.text.includes(FF.BRIEF_ANSWER_HEAD) && shownOf(on.run.text).includes(F.span) && !outsideExpansion(on.run.text).includes(whole), oneLine(on.run.text).slice(0, 300));
    ok(mode + ': the fatwa\'s opening remarks and its closing advice are not printed outside the expansion', !outsideExpansion(on.run.text).includes(F.rows[0].answer.slice(0, 40)) && !outsideExpansion(on.run.text).includes(F.rows[0].answer.slice(-40)));
    ok(mode + ': the expansion keeps every byte of the fatwa (the whole block, question and answer)', behind(on.run.text) === whole && whole.includes(F.rows[0].answer) && whole.includes(F.question));
    ok(mode + ': the label of the mufti stands above the writer\'s words as before', on.run.text.includes(BW.BW2_DIRECT_MUFTI + F.rows[0].publisher));
    ok(mode + ': the writer still receives the fatwa\'s row, and its instruction about the fatwa is the tier\'s -- cited by its owner, not told again, not spoken of as a thing shown',
      Number.isInteger(ref) && on.inBody(F.rows[0].answer.slice(0, 60)) && on.inBody(B2.b2DirectTierRule(ref, mode, F.rows[0].publisher)) && !on.inBody(BW.bw2DirectRule(ref)), String(ref));
    ok(mode + ': a sentence of the writer that cites the fatwa by its owner\'s name is released under the block (the fatwa is not told again)',
      on.run.units.some((u) => u.status === 'released') && on.run.text.includes('أفتى ابن باز بصحة الوقف على النفس') && on.run.text.indexOf('أفتى ابن باز بصحة') > on.run.text.indexOf(BW.BW2_DIRECT_MUFTI), JSON.stringify((on.run.units || []).map((u) => [u.status, u.statusReason])));
    ok(mode + ': nothing is added before the first text -- the same calls of the reader model and of the writer as without the rule', on.calls.length === off.calls.length && on.run.writerCalls === off.run.writerCalls && on.run.net.fetch === 0);
    ok(mode + ', BRAIND2_R2B=off: the fatwa is printed whole and the writer is told what batch 2 told it', outsideExpansion(off.run.text).includes(whole) && !off.run.text.includes('<fatwafull ') && off.inBody(BW.bw2DirectRule(ref)) && !off.inBody(B2.b2DirectTierRule(ref, mode, F.rows[0].publisher)));
  }
  {
    const on = await turn('brief', {});
    const off = await turn('brief', OFF);
    ok('the brief tier is what it was, with the rule and without it', on.run.text === off.run.text && on.body === off.body && on.t.directFatwa === true && shownOf(on.run.text).includes(F.span));
  }
  const deep = B2.b2DirectTierRule(3, 'deep', 'ابن باز');
  const scholar = B2.b2DirectTierRule(3, 'scholar', 'ابن باز');
  ok('the instruction names the fatwa by its mark and its owner, and differs by tier: the adopted ruling in the detailed tier, one view among the views in the scholar tier',
    deep.includes('[[3]]') && scholar.includes('[[3]]') && deep.includes('ابن باز') && scholar.includes('ابن باز') && deep !== scholar && deep.includes('القولَ المعتمدَ') && scholar.includes('واحدًا من الأقوال'), deep + ' | ' + scholar);
  ok('no phrase of it speaks of what is on the page (nothing a reader would find wrong if the writer repeated it)',
    [deep, scholar].every((t) => !/معروض|أعلاه|قبل\s*كلام|المثبت|فوق/u.test(t.normalize('NFKD').replace(/[ً-ْ]/gu, ''))));
  ok('a fatwa with no owner named is cited without a name, and free text in a name cannot break the instruction',
    B2.b2DirectTierRule(3, 'deep', '').includes('[[3]]') && !B2.b2DirectTierRule(3, 'deep', '').includes('undefined') && !B2.b2DirectTierRule(3, 'deep', 'اسم «مقتبس» [[9]]\nسطر').includes('[[9]]') && !B2.b2DirectTierRule(3, 'deep', 'اسم\nسطر').includes('\n'));
  ok('the brief tier has no such instruction', B2.b2DirectTierRule(3, 'brief', 'ابن باز') === '' && B2.b2DirectTierRule(0, 'deep', 'ابن باز') === '');
  const src = read('lib/before-writing-v2.js');
  ok('the block is asked for in the brief shape by the tier or by the rule, at the one seat that writes it',
    count(src, "const briefBlock = bw2BriefTier(mode) || b2RuleOn('R2B', env);") === 1 && count(src, 'brief: briefBlock') === 2 && count(src, "brief: mode !== 'deep' && mode !== 'scholar'") === 0);
};

// ---- the run -----------------------------------------------------------------------------------------------------------
(async () => {
  const mods = {
    B2: await esm('lib/braind-b2.js'), B1: await esm('lib/braind-b1.js'), BW: await esm('lib/before-writing-v2.js'), UNITS: await esm('lib/bw2-units.js'),
    TK: await esm('lib/takhrij.js'), RP: await esm('lib/request-plan.js'), REV: await esm('lib/output-reviewer.js'), FF: await esm('lib/full-fatwa.js'),
    FC: await esm('lib/fatwa-contract.js'), FX: await esm('guards/helpers/braind-b2r2-fixtures.mjs'),
  };
  M = mods;
  const { B2 } = mods;
  console.log('-- 0. the switches');
  ok('every rule of the round has a guard block here', B2.B2R2_RULES.every((name) => typeof RULES[name] === 'function') && Object.keys(RULES).every((name) => B2.B2R2_RULES.includes(name)),
    JSON.stringify({ rules: B2.B2R2_RULES, blocks: Object.keys(RULES) }));
  for (const name of B2.B2R2_RULES) {
    ok(name + ' is on by default, and off only by its own server setting BRAIND2_' + name + '=off',
      B2.b2RuleOn(name, {}) === true && B2.b2RuleOn(name, { ['BRAIND2_' + name]: 'off' }) === false && B2.b2RuleOn(name, { ['BRAIND2_' + name]: ' OFF ' }) === false
      && B2.b2RuleOn(name, { ['BRAIND2_' + name]: 'on' }) === true && B2.b2RuleOn(name, { BRAIND2_OTHER: 'off' }) === true
      && B2.b2RuleOn(name, { ['BRAIND_' + name]: 'off' }) === true);
  }
  ok('the round names no rule of batch 2 again, and batch 2\'s list is what it was', B2.B2R2_RULES.every((name) => !B2.B2_RULES.includes(name))
    && JSON.stringify(Object.keys(B2.b2Switches({}))) === JSON.stringify([...B2.B2_RULES]));
  ok('b2r2Switches gives every rule of the round its state', JSON.stringify(Object.keys(B2.b2r2Switches({}))) === JSON.stringify([...B2.B2R2_RULES])
    && Object.values(B2.b2r2Switches({})).every((v) => v === true)
    && B2.B2R2_RULES.every((name) => B2.b2r2Switches({ ['BRAIND2_' + name]: 'off' })[name] === false));
  ok('a name that is a rule of neither list is never on', B2.b2RuleOn('ZZ', {}) === false && B2.b2RuleOn('R2Z', {}) === false);
  for (const name of B2.B2R2_RULES) {
    console.log('-- rule ' + name);
    await RULES[name](mods);
  }
  console.warn = quiet.warn;
  console.log('');
  console.log((failures ? 'FAIL' : 'PASS') + ' braind-b2r2: ' + (checks - failures) + '/' + checks);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('CRASH ' + String(e && e.stack || e).replace(/[^\x20-~\n]/g, '?')); process.exit(1); });
