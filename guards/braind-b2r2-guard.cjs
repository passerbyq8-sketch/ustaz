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
// ORDER CC7, cure F5: the list of cards now closes the answer (the dispute line stands above it); the line is read as the answer's last
// line of text, and taken out with the separator it was written with -- either holds in either order
const lastText = (t) => String(t || '').replace(/(?:\s*<(book|source)\b[^>]*>[\s\S]*?<\/\1>)+\s*$/u, '').trimEnd(); // ORDER CC7, cure F5: the answer's text without the list of cards that closes it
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
    ...(f.takhrij === 'silent' ? { takhrij: (text) => M.TK.applyTakhrij(text, { env: { TAKHRIJ_V1: 'on', ...env }, lookup: async (matns) => matns.map((m) => ({ matn: m, subjectIds: [], atoms: [] })) }) } : {}),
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
    const beforeRepeat = await turn(mode, { BRAIND2_LV8: 'off' });
    ok(mode + ': LV8 off keeps the original owner-attributed sentence below the opening',
      beforeRepeat.run.units.some((u) => u.status === 'released') && beforeRepeat.run.text.includes('أفتى ابن باز بصحة الوقف على النفس') && beforeRepeat.run.text.indexOf('أفتى ابن باز بصحة') > beforeRepeat.run.text.indexOf(BW.BW2_DIRECT_MUFTI), JSON.stringify((beforeRepeat.run.units || []).map((u) => [u.status, u.statusReason])));
    ok(mode + ': LV8 holds the writer sentence that repeats the displayed ruling and owner',
      on.run.units.some((u) => u.status === 'held' && u.statusReason === 'heldRepeat') && !on.run.units.some((u) => u.status === 'released')
      && shownOf(on.run.text) === shownOf(beforeRepeat.run.text) && on.body === beforeRepeat.body && on.calls.length === beforeRepeat.calls.length);
    ok(mode + ': nothing is added before the first text -- the same calls of the reader model and of the writer as without the rule', on.calls.length === off.calls.length && on.run.writerCalls === off.run.writerCalls && on.run.net.fetch === 0);
    ok(mode + ', BRAIND2_R2B=off: the fatwa is printed whole and the writer is told the line that is not the tier\'s (with rule R2EW on, the default, the one that cites the fatwa by its owner; with R2EW off, batch 2\'s; R2E, the release half, moves neither)', outsideExpansion(off.run.text).includes(whole) && !off.run.text.includes('<fatwafull ')
      && off.inBody(B2.b2DirectBriefRule(ref, F.rows[0].publisher)) && !off.inBody(BW.bw2DirectRule(ref)) && !off.inBody(B2.b2DirectTierRule(ref, mode, F.rows[0].publisher))
      && (await turn(mode, { ...OFF, BRAIND2_R2E: 'on' })).inBody(B2.b2DirectBriefRule(ref, F.rows[0].publisher)) && (await turn(mode, { ...OFF, BRAIND2_R2EW: 'off' })).inBody(BW.bw2DirectRule(ref)) && (await turn(mode, { ...OFF, BRAIND2_R2EW: 'off', BRAIND2_R2E: 'on' })).inBody(BW.bw2DirectRule(ref)));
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
    count(src, "const briefBlock = bw2BriefTier(mode) || b2RuleOn('R2B', env);") === 1 && count(src, 'brief: briefBlock') === 4 /* ORDER CURE R6 (CC6), cure E3: the same seat rebuilds the same block, with `avoid` (2 -> 4) */ && count(src, "brief: mode !== 'deep' && mode !== 'scholar'") === 0);
};

// ---- rule R2C: the general dispute line, and the scholar's offer as the last line ----------------------------------------------------
// The owner's decision of 4 December (22:33), number 2: «وتراجع المسألة مع أهل العلم لظهور الخلاف فيها» is not written in the scholar
// tier, and in the brief and detailed tiers only when the answer itself sets out a dispute. STAND-INS: every row and every word
// "the writer" writes (guards/helpers/braind-b2r2-fixtures.mjs R2C_FIXTURES, R2C_NARRATIONS_FIXTURE).
RULES.R2C = async ({ B1, REV, FX }) => {
  const OFF = { BRAIND2_R2C: 'off' };
  const KH = String(REV.REVIEW_KHILAF_TAIL || '').trim();
  const OFFER = FX.OFFER_LINE;
  const fx = (id) => FX.R2C_FIXTURES.find((f) => f.id === id);
  const afterOffer = (text) => (String(text).includes(OFFER) ? String(text).slice(String(text).indexOf(OFFER) + OFFER.length).trim() : null);
  const both = async (f) => ({ on: await drive(f), off: await drive(f, OFF) });
  ok('the fixtures are there, and the offer line opens with the form the scholar tier\'s instruction names', !!KH && FX.R2C_FIXTURES.length >= 8 && OFFER.startsWith(M.B2.B2_SCHOLAR_OFFER_FORM) && M.B2.B2_TIER_SCHOLAR_WRITER.includes(M.B2.B2_SCHOLAR_OFFER_FORM));

  // 1. the scholar tier: the line is never written, the offer is the last line
  {
    const { on, off } = await both(fx('scholar-two-views-then-the-offer'));
    ok('scholar tier, two views set out: the fixture reaches the fault -- with BRAIND2_R2C=off the general line is written, and it stands after the writer\'s offer',
      off.run.text.includes(KH) && afterOffer(off.run.text) !== null && afterOffer(off.run.text).includes(KH), oneLine(off.run.text).slice(-260));
    ok('scholar tier: the general dispute line is not written', !on.run.text.includes(KH) && on.t.khilafTrigger === off.t.khilafTrigger && on.t.khilafTrigger !== 'none', JSON.stringify([on.t.khilafTrigger, off.t.khilafTrigger]));
    ok('scholar tier: the offer is written once, and it is the last line of the answer', count(on.run.text, OFFER) === 1 && afterOffer(on.run.text) === '' && on.run.text.trimEnd().endsWith(OFFER), oneLine(on.run.text).slice(-200));
    ok('scholar tier: every paragraph of the two views is released above the offer, as without the rule', ['لا يجوز رهن المشاع', 'يصح رهن المشاع من الشريك'].every((w) => on.run.text.includes(w) && on.run.text.indexOf(w) < on.run.text.indexOf(OFFER) && off.run.text.includes(w)));
    ok('the rule adds no call (the same calls of the reader model and of the writer with it and without it)', on.calls.length === off.calls.length && on.run.writerCalls === off.run.writerCalls && on.run.net.fetch === 0);
  }
  {
    const { on, off } = await both(fx('scholar-two-views-no-offer'));
    ok('scholar tier, a writer that wrote no offer: no dispute line, and nothing is invented in the offer\'s place', !on.run.text.includes(KH) && off.run.text.includes(KH) && !on.run.text.includes(M.B2.B2_SCHOLAR_OFFER_FORM)
      && on.run.text === off.run.text.replace('\n\n' + KH, ''), oneLine(on.run.text).slice(-200));
  }
  {
    // the reader named the four schools: the server's own lines (a school no text was found for) come under the writer's words
    const f = { ...fx('scholar-two-views-then-the-offer'), id: 'scholar-four-schools-named', q: 'ما أقوال المذاهب الأربعة في رهن المشاع؟', part: { matter: 'رهن المشاع', limits: [{ k: 'school', t: 'المذاهب الأربعة' }], asks: 'views' } };
    const { on, off } = await both(f);
    const serverLines = afterOffer(off.run.text);
    ok('scholar tier, the four schools named: with BRAIND2_R2C=off the server\'s lines stand after the offer (the fixture reaches the fault)', !!serverLines && serverLines.replace(KH, '').trim().length > 0, oneLine(off.run.text).slice(-300));
    ok('scholar tier, the four schools named: every server line of the turn stands before the offer, and the offer is last',
      afterOffer(on.run.text) === '' && serverLines.replace(KH, '').split('\n').map((l) => l.trim()).filter(Boolean).every((l) => on.run.text.includes(l) && on.run.text.indexOf(l) < on.run.text.indexOf(OFFER)) && !on.run.text.includes(KH),
      oneLine(on.run.text).slice(-320));
  }
  {
    const f = fx('scholar-own-case-referral-and-the-offer');
    const { on, off } = await both(f);
    const referral = B1.B1_REFERRAL_FALLBACK[f.case];
    ok('scholar tier, the asker\'s own case: the referral of rule D3 is written, and it stands BEFORE the offer, which is last',
      !!referral && count(on.run.text, referral) === 1 && on.run.text.indexOf(referral) < on.run.text.indexOf(OFFER) && afterOffer(on.run.text) === '' && !on.run.text.includes(KH), oneLine(on.run.text).slice(-300));
    ok('BRAIND2_R2C=off: the referral stands after the offer, as at the end of batch 2', off.run.text.includes(referral) && off.run.text.indexOf(referral) > off.run.text.indexOf(OFFER));
  }
  {
    // a unit that opens with the offer's form but carries a row mark is a claim: it is judged as every unit is, never kept as the offer
    const base = fx('scholar-two-views-no-offer');
    const f = { ...base, id: 'scholar-the-form-with-a-claim', writer: base.writer + '\n\n' + FX.OFFER_FORM + ' أن الحنفية لا يجيزون رهن المشاع [[2]].' };
    const { on, off } = await both(f);
    ok('a sentence that opens with the offer\'s form but carries a text\'s mark is not taken for the offer (judged as any unit, in its place)', on.run.text === off.run.text.replace('\n\n' + KH, '')
      && JSON.stringify((on.run.units || []).map((u) => u.status)) === JSON.stringify((off.run.units || []).map((u) => u.status)), oneLine(on.run.text).slice(-200));
    // an offer that names a school is an ascription with no mark: the release checks hold it as they did, and nothing is written last
    const namedOffer = { ...base, id: 'scholar-an-offer-that-names-a-school', writer: base.writer + '\n\n' + FX.OFFER_FORM + ' تفصيلَ أدلةِ الحنفية على قولهم.' };
    const n = await both(namedOffer);
    ok('an offer that names a school goes through the release checks like any unit: held with the rule and without it, and never written last',
      !n.on.run.text.includes('أدلةِ الحنفية') && !n.off.run.text.includes('أدلةِ الحنفية') && (n.on.run.held || []).length >= 1 && (n.on.run.held || []).length === (n.off.run.held || []).length, JSON.stringify([(n.on.run.held || []).length, (n.off.run.held || []).length]));
    ok('the offer is kept out of the stream only at the place a unit is released, after its checks', count(read('lib/bw2-units.js'), 'if (current === unit && unit.closingOffer) {') === 1 && count(read('lib/bw2-units.js'), 'unit.closingOffer = true;') === 1
      && read('lib/bw2-units.js').indexOf('if (current === unit && unit.closingOffer) {') < read('lib/bw2-units.js').indexOf('const handlePiece = async (unit) => {'));
    // an answer that released nothing has nothing to continue: no offer under it
    const empty = { ...base, id: 'scholar-only-the-offer', writer: OFFER };
    const e = await both(empty);
    ok('an offer under an answer that released nothing is not written', !e.on.run.text.includes(OFFER), oneLine(e.on.run.text).slice(-200));
  }
  for (const mode of ['brief', 'deep']) {
    // the offer is the scholar tier's: in the other tiers the same line is judged as any unit and no line is moved
    const f = { ...fx('scholar-two-views-then-the-offer'), id: 'the-offer-form-in-the-' + mode + '-tier', mode };
    const { on, off } = await both(f);
    ok(mode + ' tier: a line of the offer\'s form is not moved (the offer is the scholar tier\'s), and the turn is what it was', on.run.text === off.run.text);
  }

  // 2. the brief and detailed tiers: the line only where the released answer itself sets out more than one view
  for (const id of ['detailed-two-views', 'brief-two-views-asked-for']) {
    const { on, off } = await both(fx(id));
    ok(id + ': the released answer sets out two views -- the line is written, with the rule and without it', on.run.text.includes(KH) && on.run.text === off.run.text && lastText(on.run.text).endsWith(KH), oneLine(on.run.text).slice(-200));
  }
  for (const id of ['brief-one-view-the-source-speaks-of-a-dispute', 'brief-one-view-the-writer-says-it-is-disputed', 'detailed-one-view-the-source-speaks-of-a-dispute']) {
    const { on, off } = await both(fx(id));
    ok(id + ': one view released -- no line, with the rule and without it (the reviewer\'s trigger already asks for two released views)', !on.run.text.includes(KH) && on.run.text === off.run.text && (on.run.units || []).some((u) => u.status === 'released'));
  }
  {
    // the kind MEASURED among the saved turns: a list of narrations, each from its narrator, and no jurist's view
    const f = FX.R2C_NARRATIONS_FIXTURE;
    const { on, off } = await both(f);
    const M1 = 'السواك مطهرة للفم مرضاة للرب';
    const M2 = 'لولا أن أشق على أمتي لأمرتهم بالسواك عند كل صلاة';
    ok('a list of narrations, no view: both narrations are released with the collector their own text names, both ways', [on, off].every((r) => r.run.text.includes(M1) && r.run.text.includes(M2) && r.run.units.filter((u) => u.status === 'released').length === 2), oneLine(on.run.text).slice(0, 300));
    ok('...the fixture reaches the fault: with BRAIND2_R2C=off the general dispute line closes it (the reviewer reads each narrator as a party)', off.run.text.includes(KH) && off.t.khilafTrigger !== 'none', JSON.stringify(off.t.khilafTrigger));
    ok('...with the rule the line is not written, and the reviewer\'s word is logged as the reviewer gave it', !on.run.text.includes(KH) && on.t.khilafTrigger === off.t.khilafTrigger && on.run.text === off.run.text.replace('\n\n' + KH, ''), oneLine(on.run.text).slice(-200));
    // the reader of views itself
    const released = on.run.text;
    ok('the view reader counts the two narrators as two views; told what a narration is, none', REV.releasedViewsIn(released, null, {}) === 2 && REV.releasedViewsIn(released, null, { notAView: REV.narratorClause }) === 0);
    const review = REV.reviewAnswer({ text: released, evidence: on.rows.map((r, i) => ({ snippet: r.text, title: r.title || '', url: '', id: 'ref-' + (i + 1) })), domain: 'fiqh', mode: 'brief', topic: 'general_knowledge', subjectTerms: null });
    ok('the reviewer\'s own verdict is what it was (the rule changes nothing inside it): it still names a trigger for this text', !!review.verdict.khilafTrigger && review.verdict.releasedViews >= 2, JSON.stringify([review.verdict.khilafTrigger, review.verdict.releasedViews]));
  }

  // 3. what a narration is, and what stays a view
  const none = new Set();
  ok('a party that hands over to the Prophet in its first words is a narrator («… قال رسول الله …», «… عن النبي …»)',
    REV.narratorClause('أبي هريرة قال رسول الله صلى الله عليه وسلم: «لولا أن أشق على أمتي»', none, 'وعن أبي هريرة قال رسول الله صلى الله عليه وسلم: «لولا أن أشق على أمتي»') === true
    && REV.narratorClause('أبي بكر عن النبي صلى الله عليه وسلم قال: «السواك مطهرة للفم»', none, 'روى أبي بكر عن النبي صلى الله عليه وسلم قال: «السواك مطهرة للفم»') === true
    && REV.narratorClause('قال أبو هريرة: قال رسول الله صلى الله عليه وسلم كذا', none, 'قال أبو هريرة: قال رسول الله صلى الله عليه وسلم كذا') === true);
  ok('a party led by «عن» whose report names him within its first words is a narrator', REV.narratorClause('أبي موسى قال: أتيت النبي صلى الله عليه وسلم وهو يستاك', none, 'وعن أبي موسى قال: أتيت النبي صلى الله عليه وسلم وهو يستاك') === true
    && REV.narratorClause('أبي موسى قال: أتيت النبي صلى الله عليه وسلم وهو يستاك', none, 'وذكر أبي موسى قال: أتيت النبي صلى الله عليه وسلم وهو يستاك') === false);
  ok('a clause with a stance the reader knows is a view, whatever evidence it cites', REV.narratorClause('الشافعية: لا يجب، لقول رسول الله صلى الله عليه وسلم كذا', new Set(['لا يجب']), 'وقال الشافعية: لا يجب، لقول رسول الله صلى الله عليه وسلم كذا') === false);
  ok('a party that names him later in its clause, or after a word that is not a handing over, stays a party',
    REV.narratorClause('الحنابلة إلى نقض الوضوء بمس الذكر لحديث بسرة أن النبي صلى الله عليه وسلم قال', none, 'وذهب الحنابلة إلى نقض الوضوء بمس الذكر لحديث بسرة أن النبي صلى الله عليه وسلم قال') === false
    && REV.narratorClause('الشافعية ينتقض الوضوء لقوله صلى الله عليه وسلم', none, 'قال الشافعية ينتقض الوضوء لقوله صلى الله عليه وسلم') === false
    && REV.narratorClause('الجمهور إلى أن النبي صلى الله عليه وسلم لم يأمر به', none, 'ذهب الجمهور إلى أن النبي صلى الله عليه وسلم لم يأمر به') === false);
  const TWO = 'ذهب الحنفية إلى أنه لا يجوز رهن المشاع. وذهب الشافعية إلى أنه يصح رهن المشاع.';
  ok('two jurists\' views are two views with the test and without it', REV.releasedViewsIn(TWO, null, {}) === 2 && REV.releasedViewsIn(TWO, null, { notAView: REV.narratorClause }) === 2);
  ok('the reviewer exports the declared-dispute reader the turn reads the released answer with', typeof REV.releasedDisputeDeclared === 'function'
    && REV.releasedDisputeDeclared('في المسألة قولان: القول الأول أنه يجوز. والقول الثاني أنه لا يجوز.') === true && REV.releasedDisputeDeclared('اختلف العلماء في ذلك.') === false);

  // 4. the seats
  const turnFile = read('lib/before-writing-v2.js');
  const rev = read('lib/output-reviewer.js');
  ok('the line\'s seat reads the tier and the released answer behind the rule\'s switch, and batch 2\'s own line (rule P0B) stands inside it unchanged',
    count(turnFile, "const r2c = b2RuleOn('R2C', env);") === 1 && count(turnFile, "!r2c ? '' : mode === 'scholar' ? 'scholar tier' : reviewed.verdict.khilafTrigger && onlyNarrators() ?") === 1
    && count(turnFile, "const onlyNarrators = () => releasedViewsIn(released, null, {}) > 0 && releasedViewsIn(released, null, { notAView: narratorClause }) === 0 && !releasedDisputeDeclared(released);") === 1 && count(turnFile, 'if (!lineWithheld) {') === 1);
  {
    // the reviewer's verdict stays the test: an answer of two jurists' views whose stances the view reader does not know by name
    // keeps the line (MEASURED: a recount on the released text withheld it on 10 of 94 saved answers that set out two views)
    const base = fx('brief-two-views-asked-for');
    const f = { ...base, id: 'brief-two-views-in-words-the-reader-does-not-know',
      writer: 'ذهب الحنفية إلى أن رهن المشاع لا يجوز، لأن موجب الرهن ثبوت يد الاستيفاء وذلك لا يتصور في الشائع [[2]].\n\nوذهب الشافعية إلى أن رهن المشاع يصح من الشريك وغيره، ويكون قبضه بقبض الجميع [[3]].' };
    const { on, off } = await both(f);
    ok('two jurists\' views: the line is the reviewer\'s to give, and the rule changes nothing there (with it and without it the same answer)', on.run.text === off.run.text && (on.run.units || []).filter((u) => u.status === 'released').length === 2);
  }
  ok('the offer is kept only in the scholar tier, behind the rule\'s switch, and written by the turn after its own lines',
    count(turnFile, "offer: scholarTierOn && b2RuleOn('R2C', env) ? { form: B2_SCHOLAR_OFFER_FORM } : null,") === 1 && count(turnFile, 'offerTail(); // ORDER BRAIN-D B2R2, rule R2C') === 1
    && turnFile.indexOf('offerTail(); // ORDER BRAIN-D B2R2, rule R2C') > turnFile.indexOf('const after = appendRemovedPersonAnswerNote('));
  ok('the reviewer\'s own count names no narration test (its verdict is what it was)', !/releasedViewsIn\(output[^)]*notAView/u.test(rev) && count(rev, 'notAView(clause.text, stances, bare)') === 1);
  ok('nothing here reads the question\'s words: the tier is the turn\'s own, the offer\'s form is the instruction\'s', !/offerFolded[^;\n]*question/u.test(read('lib/bw2-units.js')) && !/lineWithheld[^;\n]*question\.(?:includes|match)/u.test(turnFile));
};

// ---- rule R2D: the ladder decides which rows the brief writer is given -------------------------------------------------------------
// Rule P3A named the ladder's steps to the writer and gave him every kept row. The code now walks the ladder for a part the
// reading says asks the ruling with no limit. STAND-INS: the rows, the judge's words and the writer's words
// (guards/helpers/braind-b2r2-fixtures.mjs R2D_FIXTURES: one matter, nine rows on four steps).
RULES.R2D = async ({ B2, BW, RP, FX }) => {
  const OFF = { BRAIND2_R2D: 'off' };
  const K4B_OFF = { BRAIND2_K4B: 'off' };
  const fx = (id) => FX.R2D_FIXTURES.find((f) => f.id === id);
  const cardsIn = (text) => (String(text).match(/<(?:book|source)\b/gu) || []).length;
  const crossSent = (r) => r.t.crossSchools !== undefined;
  const planOf = (parts) => { const q = parts.map((p) => p.q).join(' و'); const c = RP.validatePlan(RP.parsePlan(JSON.stringify({ parts })), { question: q, previous: [] }); return c.ok ? RP.readingOf(c.plan, { question: q, previous: [] }) : null; };

  // 1. which parts the measure applies to: read from the reading alone
  // (a limit is the reader's own words: the reading keeps it only when the question carries them, so the question is written with them)
  const R = (part) => readingOf('ما حكم إحياء الموات بغير إذن الإمام' + (part.limits || []).map((l) => ' ' + l.t).join('') + '؟', part);
  ok('the guard\'s readings carry their limits (a limit the question does not carry is dropped by the reading itself)',
    ((R({ matter: 'إحياء الموات', limits: [{ k: 'school', t: 'الحنفية' }], asks: 'ruling' }).parts[0].limits || [])[0] || {}).kind === 'school' && !(readingOf('ما حكم إحياء الموات بغير إذن الإمام؟', { matter: 'إحياء الموات', limits: [{ k: 'school', t: 'الحنفية' }], asks: 'ruling' }).parts[0].limits || []).length);
  ok('a part whose reading asks the ruling and names no limit is measured', JSON.stringify(B2.b2BriefMeasuredParts(R({ matter: 'إحياء الموات', asks: 'ruling' }), {})) === '[true]');
  ok('a limit (a school, the four, a time, a kind), the views, the evidence, or no word of what is asked: not measured',
    [{ matter: 'إحياء الموات', limits: [{ k: 'school', t: 'الحنفية' }], asks: 'ruling' }, { matter: 'إحياء الموات', limits: [{ k: 'four', t: 'المذاهب الأربعة' }], asks: 'ruling' },
      { matter: 'إحياء الموات', limits: [{ k: 'time', t: 'في زمن الحرب' }], asks: 'ruling' }, { matter: 'إحياء الموات', limits: [{ k: 'kind', t: 'الذمي' }], asks: 'ruling' },
      { matter: 'إحياء الموات', asks: 'views' }, { matter: 'إحياء الموات', asks: 'evidence' }, { matter: 'إحياء الموات' }]
      .every((part) => JSON.stringify(B2.b2BriefMeasuredParts(R(part), {})) === '[false]'));
  ok('no reading, the rule off, part P1 off: no measure at all (the turn gives the writer what it gave him)', B2.b2BriefMeasuredParts(null, {}) === null
    && B2.b2BriefMeasuredParts(R({ matter: 'إحياء الموات', asks: 'ruling' }), OFF) === null && B2.b2BriefMeasuredParts(R({ matter: 'إحياء الموات', asks: 'ruling' }), { BRAIND2_P1: 'off' }) === null);
  {
    const two = planOf([{ q: 'ما حكم إحياء الموات بغير إذن الإمام؟', kind: 'ruling', matter: 'إحياء الموات', asks: 'ruling' }, { q: 'ما أقوال الفقهاء في حريم البئر؟', kind: 'views', matter: 'حريم البئر', asks: 'views' }]);
    ok('a reading of two parts is answered part by part, in the parts\' order', !!two && JSON.stringify(B2.b2BriefMeasuredParts(two, {})) === '[true,false]', JSON.stringify(two && two.parts && two.parts.map((p) => [p.asks, p.served])));
  }
  ok('the function is handed the reading and never the question', B2.b2BriefMeasuredParts.length <= 2 && !/question/u.test(String(B2.b2BriefMeasuredParts)) && !/question/u.test(String(B2.b2BriefGiven)));

  // 2. the measure itself
  const rows = (list) => list.map(([ref, step, whole]) => ({ ref, step, whole: whole !== 0 }));
  ok('the rows of the lowest step that holds a whole row, at most three, in the judge\'s order', JSON.stringify(B2.b2BriefGiven(rows([[1, 2], [2, 3], [3, 1], [4, 1], [5, 1], [6, 1], [7, 4]]))) === '[3,4,5]' && B2.B2_BRIEF_GIVEN === 3);
  ok('a step whose rows address the matter only in part is passed over for the next step that holds a whole row', JSON.stringify(B2.b2BriefGiven(rows([[1, 2], [2, 3], [3, 1, 0], [4, 1, 0], [7, 4]]))) === '[1]');
  ok('on the step taken, a whole row comes before a row in part when the three are counted', JSON.stringify(B2.b2BriefGiven(rows([[3, 1, 0], [4, 1], [5, 1, 0], [6, 1], [8, 1]]))) === '[4,6,8]'
    && JSON.stringify(B2.b2BriefGiven(rows([[3, 1, 0], [4, 1], [5, 1, 0]]))) === '[3,4,5]');
  ok('the judge called no row whole: the lowest step that holds a row, at most three', JSON.stringify(B2.b2BriefGiven(rows([[1, 3, 0], [2, 2, 0], [3, 4, 0]]))) === '[2]');
  ok('a stored fatwa opens the answer: its row and one row of the first step', JSON.stringify(B2.b2BriefGiven(rows([[1, 2], [2, 3], [3, 1], [4, 1], [7, 4]]), 1)) === '[1,3]' && B2.B2_BRIEF_BESIDE_FATWA === 1
    && JSON.stringify(B2.b2BriefGiven(rows([[1, 2], [2, 3], [7, 4]]), 1)) === '[1]' && JSON.stringify(B2.b2BriefGiven(rows([[1, 2], [3, 1, 0], [4, 1]]), 1)) === '[1,4]');
  ok('no row, a mark that is no mark, a step that is no step: nothing given', JSON.stringify(B2.b2BriefGiven([])) === '[]' && JSON.stringify(B2.b2BriefGiven(rows([[0, 1], [3, 9]]))) === '[]' && JSON.stringify(B2.b2BriefGiven(null, 4)) === '[]');
  ok('the writer\'s line names the given rows by their step with rule P3A\'s own words, without the sentence that asked him to walk the ladder, and without the opening fatwa',
    B2.b2BriefGivenRule([{ ref: 3, step: 1 }, { ref: 4, step: 1 }]) === '[[3]] و[[4]] ' + B2.B2_LADDER_WORDS[1] + '.' && !B2.b2BriefGivenRule([{ ref: 3, step: 1 }]).includes(B2.B2_LADDER_LEAD)
    && B2.b2BriefGivenRule([{ ref: 1, step: 2 }, { ref: 3, step: 1 }], 1) === '[[3]] ' + B2.B2_LADDER_WORDS[1] + '.' && B2.b2BriefGivenRule([{ ref: 1, step: 2 }], 1) === '' && B2.b2BriefGivenRule([]) === '');

  // 3. the turn: every fixture, with the rule and without it
  for (const f of FX.R2D_FIXTURES) {
    // R2D measures only the ladder. The older school fixture expects rows from outside its named school.
    const priorScope = f.part?.limits?.some(limit => limit.k === 'school') ? { BRAIND2_D1: 'off' } : {};
    // OP5: R2D's own slice is proven with rule K4B (one source per book in the slice, guards/researcher-guard.cjs) off
    const on = await drive(f, { ...K4B_OFF, ...priorScope });
    const off = await drive(f, { ...OFF, ...K4B_OFF, ...priorScope });
    if (f.expect) {
      ok(f.id + ': the fixture reaches the fault -- with BRAIND2_R2D=off the writer is given every kept row and asked to walk the ladder', off.given.length === f.rows.length && off.inBody(B2.B2_LADDER_LEAD), JSON.stringify(off.given));
      ok(f.id + ': the writer is given the rows of the measure and no other', JSON.stringify(on.given) === JSON.stringify([...f.expect].sort((a, b) => a - b)) && on.t.briefGiven === f.expect.length && on.t.briefWithheld === f.rows.length - f.expect.length, JSON.stringify([on.given, on.t.briefGiven, on.t.briefWithheld]));
      ok(f.id + ': he is not asked to walk the ladder, and is still told how the ruling of his rows is said', !on.inBody(B2.B2_LADDER_LEAD) && on.inBody(B2.B2_TIER_BRIEF_WRITER) && (f.direct ? on.inBody(B2.B2_LADDER_WORDS[1]) : true));
      ok(f.id + ': the answer written from a given row is released as it was, no card comes that did not come before, and no call is added', (on.run.units || []).some((u) => u.status === 'released') && on.calls.length === off.calls.length && on.run.writerCalls === off.run.writerCalls && on.run.net.fetch === 0
        && JSON.stringify((on.run.units || []).map((u) => u.status)) === JSON.stringify((off.run.units || []).map((u) => u.status)) && cardsIn(on.run.text) <= cardsIn(off.run.text), JSON.stringify([(on.run.units || []).map((u) => u.status + ':' + (u.statusReason || '')), on.calls.length, off.calls.length, on.run.writerCalls, off.run.writerCalls, on.run.net.fetch, cardsIn(on.run.text), cardsIn(off.run.text)]) + ' ' + oneLine(on.run.text).slice(-160));
      ok(f.id + ': the cross-check block is not sent (no school was asked); without the rule it was', !crossSent(on) && !on.inBody(B2.B2_CROSS_HEAD) && crossSent(off));
    } else {
      ok(f.id + ': the measure does not apply -- the writer is given what the turn gave him', JSON.stringify(on.given) === JSON.stringify(off.given) && on.given.length === f.rows.length && on.t.briefGiven === undefined, JSON.stringify(on.given));
      if (f.mode === 'brief' && f.cross === false) ok(f.id + ': a brief turn in which no school was asked is not sent the cross-check block; without the rule it was', !crossSent(on) && crossSent(off));
      else ok(f.id + ': the cross-check block is sent as before (a school asked in the brief tier, another tier, or no reading to say)', crossSent(on) && crossSent(off) && on.run.text === off.run.text);
    }
    if (f.direct) ok(f.id + ': the stored fatwa opens the answer, and its row is among the two given', on.t.directFatwa === true && on.given.includes(1) && on.given.length === 2);
  }

  // 4. a row outside the measure brings no card
  {
    const base = fx('every-row-whole');
    const f = { ...base, id: 'the-writer-cites-a-row-he-was-not-given', writer: base.writer + '\n\nومن أحيا أرضا ميتة بغير إذن الإمام لم يملكها عند أبي حنيفة [[7]].' };
    const on = await drive(f, K4B_OFF);
    const off = await drive(f, { ...OFF, ...K4B_OFF });
    ok('a sentence citing a row outside the measure is not released and brings no card (with the rule off the row is the writer\'s and its card comes)',
      !on.run.text.includes('لم يملكها عند أبي حنيفة') && !on.run.text.includes('متن في فروع الحنفية') && off.run.text.includes('متن في فروع الحنفية'), oneLine(on.run.text).slice(0, 260));
  }
  // 5. the seat that says "no text was found for a school" reads every kept row, also one the measure did not give
  {
    const base = fx('every-row-whole');
    const f = { ...base, id: 'the-question-names-a-school-the-reading-missed', q: 'ما حكم إحياء الموات بغير إذن الإمام عند الحنفية؟' };
    const on = await drive(f, K4B_OFF);
    const off = await drive(f, { ...OFF, ...K4B_OFF });
    const absence = /لم\s+أق[ِ]?ف/u;
    const bare = (t) => String(t).replace(/[ً-ْٰ]/gu, '');
    ok('a school the question names while its page was kept and not given: no line says that no text was found for it', JSON.stringify(on.given) === '[3,4,5]' && !absence.test(bare(on.run.text)) && !absence.test(bare(off.run.text)), oneLine(on.run.text).slice(-260));
  }

  // 6. the seats
  const turnFile = read('lib/before-writing-v2.js');
  ok('the measure is decided once, in the brief tier, after the opening fatwa is settled and before the writer is told anything',
    count(turnFile, 'const measuredParts = briefLadderOn && !(planParts && planParts.chapter) ? b2BriefMeasuredParts(reading, env) : null;') === 1
    && turnFile.indexOf('const measuredParts = briefLadderOn') > turnFile.indexOf('    } else directRow = null;') && turnFile.indexOf('const measuredParts = briefLadderOn') < turnFile.indexOf('if (at >= 0) convo[at] = withPinnedEvidence(convo[at], writerRows'));
  ok('the releaser and the writer are handed the same rows (a row not given can bring no card)', count(turnFile, 'rows: writerRows, mode, emit') === 1 && count(turnFile, 'if (at >= 0) convo[at] = withPinnedEvidence(convo[at], writerRows, ') === 1 && count(turnFile, 'bw2RulesFor(writerRows, question, schools)') === 1);
  ok('whether schools were asked is read from the reading\'s limits, and the block is withheld in the brief tier only', count(turnFile, "const crossWithheld = bw2BriefTier(mode) && b2RuleOn('R2D', env) && bw2ReadingAsksSchools(reading, env) === false;") === 1
    && BW.bw2ReadingAsksSchools(null, {}) === null && BW.bw2ReadingAsksSchools(R({ matter: 'إحياء الموات', asks: 'ruling' }), {}) === false
    && BW.bw2ReadingAsksSchools(R({ matter: 'إحياء الموات', limits: [{ k: 'school', t: 'الحنفية' }], asks: 'ruling' }), {}) === true
    && BW.bw2ReadingAsksSchools(R({ matter: 'إحياء الموات', limits: [{ k: 'four', t: 'المذاهب الأربعة' }], asks: 'views' }), {}) === true
    && BW.bw2ReadingAsksSchools(R({ matter: 'إحياء الموات', limits: [{ k: 'time', t: 'في زمن الحرب' }], asks: 'ruling' }), {}) === false && BW.bw2ReadingAsksSchools.length <= 2);
  ok('the measure adds no call, no wait and no read: nothing between the opening fatwa\'s settling and the writer\'s rows awaits', !/await/u.test(turnFile.slice(turnFile.indexOf('let writerRows = keptRows;'), turnFile.indexOf('telemetry.briefWithheld = keptRows.length - writerRows.length;'))));
};

// what the two blocks below share (ORDER CC13, part P3: rule R2E is cut in two -- R2E, the hold at release; R2EW, what the writer is sent)
const r2eShared = (FX) => {
  const MARKS = new RegExp('[' + String.fromCharCode(0x64b) + '-' + String.fromCharCode(0x652) + String.fromCharCode(0x670) + String.fromCharCode(0x640) + ']', 'gu');
  const fold = (t) => String(t || '').replace(MARKS, '').replace(/[أإآٱ]/gu, 'ا').replace(/\s+/gu, ' ');
  const LABEL = 'الكتاب المقارن';
  const carriesTheLabel = (t) => fold(t).includes(fold(LABEL));
  const turnOf = (f, more = {}) => ({ ...FX.R2E_TURN, id: 'r2e-' + f.id, mode: f.mode, writer: f.writer, ...more });
  const fx = (id) => FX.R2E_FIXTURES.find((f) => f.id === id);
  const callText = (c) => String((c && c.system) || '') + '\n' + String((c && c.user) || '');
  const flat = (v) => (typeof v === 'string' ? v : Array.isArray(v) ? v.map(flat).join('\n') : v && typeof v === 'object' ? Object.values(v).map(flat).join('\n') : '');
  const sentTo = (r) => [...r.calls.map(callText), flat((r.run.writerBodies || [])[0] || '')];
  return { fold, LABEL, carriesTheLabel, turnOf, fx, sentTo };
};

// ---- rule R2E: the writer does not speak of the workshop ---------------------------------------------------------------------------
// MEASURED on the preview of batch 2: readers were told what «الكتاب المقارن» says, what «الفتوى المعروضة» decides and what is «في النصوص
// المثبتة». Those are names the instructions use between the server and the writer. STAND-INS: every row and every word "the
// writer" writes (guards/helpers/braind-b2r2-fixtures.mjs R2E_FIXTURES, R2E_TURN).
// ORDER CC13, part P3 (2026-12-14): this block holds the rule's RELEASE half -- the closed list, the hold of a unit that carries one of
// its names, and the literal `on` the rule requires (LD-13). What the writer is SENT stands behind rule R2EW, in the block after this one.
RULES.R2E = async ({ B2, UNITS, FX }) => {
  const ON = { BRAIND2_R2E: 'on' };
  const OFF = { BRAIND2_R2E: 'off' };
  const { fold, turnOf, fx } = r2eShared(FX);

  // 1. the closed list: OURS, each entry a name an instruction of this tree uses
  const SOURCES = fold(read('lib/braind-b2.js').split('// ---- R2E: the writer does not speak of the workshop')[0] + read('lib/before-writing-v2.js') + read('lib/braind-b1.js'));
  ok('the list is closed and frozen, and every entry says which instruction it is taken from', Array.isArray(B2.B2_WORKSHOP_LABELS) && Object.isFrozen(B2.B2_WORKSHOP_LABELS) && B2.B2_WORKSHOP_LABELS.length === 6
    && B2.B2_WORKSHOP_LABELS.every((e) => Object.isFrozen(e) && typeof e.label === 'string' && e.label.length > 5 && typeof e.from === 'string' && e.from.length > 8), String((B2.B2_WORKSHOP_LABELS || []).length));
  ok('every entry is a name the instructions of the tree themselves use (the name, or its form with no article, stands in an instruction\'s text)',
    B2.B2_WORKSHOP_LABELS.every((e) => SOURCES.includes(fold(e.label)) || (!!e.indefinite && SOURCES.includes(fold(e.indefinite)))), JSON.stringify(B2.B2_WORKSHOP_LABELS.filter((e) => !(SOURCES.includes(fold(e.label)) || (e.indefinite && SOURCES.includes(fold(e.indefinite))))).map((e) => e.label)));
  ok('the bench\'s own list of labels and the tree\'s are the same names', JSON.stringify([...FX.WORKSHOP_LABELS].sort()) === JSON.stringify(B2.B2_WORKSHOP_LABELS.map((e) => e.label).sort()));
  {
    const found = [
      ['ويحكي الكتاب المقارن أن أكثر أهل العلم أجازوه', 'الكتاب المقارن'], ['وهذا موافق للكتاب المقارن في ذلك', 'الكتاب المقارن'], ['كما جاء بالكتابِ المقارنِ عندهم', 'الكتاب المقارن'], ['ونقل ذلك كتابٌ مقارن', 'الكتاب المقارن'],
      ['وقد رجحت الفتوى المعروضة قبل كلامي الجواز', 'الفتوى المعروضة'], ['كما في الفتوى المعروضةِ أعلاه', 'الفتوى المعروضة'],
      ['والذي في النصوص المثبتة أنه جائز', 'النصوص المثبتة'], ['لم يرد ذلك في النصوصِ المثبتةِ', 'النصوص المثبتة'], ['كما ورد بالنصوص المثبتة عندي', 'النصوص المثبتة'],
      ['وهذا ظاهر النص المثبت', 'النص المثبت'], ['وليس له شاهد في نصٍّ مثبت', 'النص المثبت'],
      ['كما ذكر نموذج القراءة', 'نموذج القراءة'], ['وفي قراءة الباحث للنصوص ما يدل عليه', 'قراءة الباحث للنصوص'],
      ['## أجرة السمسار في النصوص المثبتة', 'النصوص المثبتة'],
    ];
    const wrong = found.filter(([text, label]) => B2.b2WorkshopLabel(text) !== label);
    ok('a name of the list is found wherever it stands in a unit -- at its head, in its middle, at its end, in a heading -- with a joined particle and with its vowels', wrong.length === 0, JSON.stringify(wrong.map(([t]) => t)));
    const notFound = ['دلت النصوص على وجوب ذلك', 'والنصوص المثبتة للصفات كثيرة في الكتاب والسنة', 'وهذا نصٌّ مثبتٌ للحكم لا نافٍ له', 'وهو مذكور في الكتب المقارنة', 'تسوية الصفوف من تمام الصلاة',
      'وله كتاب في مقارنة المذاهب', 'عرضت الفتوى على اللجنة', 'ولم يثبت في ذلك نص', 'وقراءة القرآن في الركوع منهي عنها', ''];
    ok('what the scholars themselves say is no label: the texts of revelation, «the texts that establish» a thing, the rows of the prayer, the comparative books',
      notFound.every((text) => B2.b2WorkshopLabel(text) === ''), JSON.stringify(notFound.filter((text) => B2.b2WorkshopLabel(text) !== '')));
    ok('the test is handed the unit\'s text and nothing else (never the question)', B2.b2WorkshopLabel.length === 1 && !/question/u.test(String(B2.b2WorkshopLabel)));
  }

  // 2. the release check
  let labelled = 0; let labelledOut = 0; let plain = 0; let plainOut = 0;
  for (const f of FX.R2E_FIXTURES) {
    const on = await drive(turnOf(f), ON);
    const off = await drive(turnOf(f), OFF);
    const rel = (r) => (r.run.units || []).filter((u) => u.status === 'released');
    const withLabel = (r) => rel(r).filter((u) => B2.b2WorkshopLabel(u.text) !== '').length;
    labelled += f.labelled; labelledOut += withLabel(on); plain += f.plain; plainOut += Math.min(rel(on).filter((u) => B2.b2WorkshopLabel(u.text) === '' && String(u.text || '').trim()).length, f.plain);
    if (f.labelled) {
      ok(f.id + ': the fixture reaches the fault -- with BRAIND2_R2E=off a unit that carries the workshop\'s name is released', withLabel(off) >= 1, JSON.stringify((off.run.units || []).map((u) => u.status + ':' + (u.statusReason || ''))));
      ok(f.id + ': no released unit carries a name of the workshop, and none stands in the answer', withLabel(on) === 0 && FX.WORKSHOP_LABELS.every((l) => !fold(on.run.text).includes(fold(l))), JSON.stringify((on.run.units || []).map((u) => u.status + ':' + (u.statusReason || ''))));
      // (a unit an older check holds first -- one that opens by speaking of «the fatwa shown» -- is that check's; the rest are this rule's)
      ok(f.id + ': the units are held like any held unit -- counted with the turn\'s holds, and the turn says how many this check held', (on.run.held || []).length >= f.labelled && on.t.workshopLabelsHeld >= 1 && on.t.workshopLabelsHeld <= f.labelled && on.t.unitsHeld >= f.labelled && off.t.workshopLabelsHeld === undefined,
        JSON.stringify([(on.run.held || []).length, on.t.workshopLabelsHeld, on.t.unitsHeld]));
    } else {
      ok(f.id + ': an answer that names no part of the workshop is released as it was', on.run.text === off.run.text && rel(on).length === rel(off).length && rel(on).length === f.plain && on.t.workshopLabelsHeld === undefined, JSON.stringify((on.run.units || []).map((u) => u.status + ':' + (u.statusReason || ''))));
    }
  }
  ok('the fixtures together: every unit that carries a name is held, every unit that carries none is released', labelled >= 7 && labelledOut === 0 && plainOut === plain, JSON.stringify([labelled, labelledOut, plain, plainOut]));
  {
    // the scholars' own phrase passes the check in a driven turn
    const f = turnOf({ id: 'the-scholars-own-phrase', mode: 'scholar', writer: 'السمسرة جائزة عند جمهور الفقهاء، والنصوص المثبتة لجواز الإجارة تشملها [[2]].' });
    const on = await drive(f, ON);
    ok('«the texts that establish» a thing is the scholars\' phrase: the unit is not held for it', on.t.workshopLabelsHeld === undefined && on.run.text === (await drive(f, OFF)).run.text, JSON.stringify((on.run.units || []).map((u) => u.status + ':' + (u.statusReason || ''))));
  }

  // 3. the literal value
  {
    // ORDER CC12, part P1: the rule requires the literal value on. The same two turns under every other value are the off turns, whole.
    const told = turnOf({ ...fx('no-label'), mode: 'deep' });
    const named = turnOf(FX.R2E_FIXTURES.find((f) => f.labelled));
    const shape = (r) => JSON.stringify([r.body, r.run.text, (r.run.units || []).map((u) => [u.status, u.statusReason || '']), r.t.workshopLabelsHeld === undefined ? null : r.t.workshopLabelsHeld, r.calls.length]);
    const toldOff = shape(await drive(told, OFF)); const namedOff = shape(await drive(named, OFF));
    const others = [{}, { BRAIND2_R2E: 'invalid' }, { BRAIND2_R2E: 'ON' }, { BRAIND2_R2E: ' on ' }];
    let same = 0;
    for (const env of others) if (shape(await drive(told, env)) === toldOff && shape(await drive(named, env)) === namedOff) same += 1;
    ok('the setting absent, invalid, ON or padded: the writer is sent what he is sent with it off, and the same units are released and held', same === others.length, same + '/' + others.length);
    // ORDER CC13, part P3: the rule is the release half alone, so no value of it moves what the writer is sent (that is rule R2EW's)
    const namedOn = await drive(named, ON);
    ok('literal on alone holds the unit that carries the workshop\'s name, and no value of the setting changes what the writer is sent: a turn with no such unit is the off turn, whole',
      shape(namedOn) !== namedOff && namedOn.body === (await drive(named, OFF)).body && namedOn.t.workshopLabelsHeld >= 1 && shape(await drive(told, ON)) === toldOff);
  }

  // 4. the seats
  const units = read('lib/bw2-units.js');
  const turnFile = read('lib/before-writing-v2.js');
  ok('the release check sits behind its own switch, before the support tests, and reads the unit\'s text alone', count(units, 'if (r2 && r2.R2E) {') === 1 && count(units, 'const label = b2WorkshopLabel(value);') === 1
    && units.indexOf('const label = b2WorkshopLabel(value);') > units.indexOf("'banned_school', { phrase: value") && units.indexOf('const label = b2WorkshopLabel(value);') < units.indexOf("diagnostic.test('removed-person'"));
  ok('no hold reason is added (the closed registry is what it was): the unit is held under the reason a book that was not retrieved is held under', !UNITS.BW2_HOLD_REASONS.includes('workshop_label') && UNITS.BW2_HOLD_REASONS.includes('unsupported_attribution')
    && count(units, "'workshop-label', (!!label), 'unsupported_attribution'") === 1);
  ok('the release check and the seat that follows it in the citation section read R2E, and nothing of the release reads R2EW; the turn hands the releaser the round\'s switches and reads R2E nowhere itself',
    count(units, 'if (r2 && r2.R2E && b2WorkshopLabel(value)) return null;') === 1 && count(units, 'R2EW') === 0 && count(turnFile, 'r2: b2r2Switches(env)') === 1 && count(turnFile, "b2RuleOn('R2E', env)") === 0);
};

// ---- rule R2EW: what the writer is sent (the writer-instruction half of rule R2E) ----------------------------------------------------
// ORDER CC13, part P3 (2026-12-14). The lines rule R2E sent the writer stand behind their own switch, on unless BRAIND2_R2EW=off: the
// cross-check block with every page under its own book's name, the reworded phrases, the brief tier's line that cites the stored
// fatwa by its owner, and the one line on how he speaks to the reader. No line is new. The hold at release stays rule R2E's (literal
// `on`). STAND-INS: the rows and the writer's words of the R2E block (guards/helpers/braind-b2r2-fixtures.mjs R2E_FIXTURES, R2E_TURN).
RULES.R2EW = async ({ B2, BW, FX }) => {
  const ON = { BRAIND2_R2EW: 'on' };
  const OFF = { BRAIND2_R2EW: 'off' };
  const { fold, carriesTheLabel, turnOf, fx, sentTo } = r2eShared(FX);

  // 1. the instructions, reworded
  {
    const text = B2.b2CrossCheckNamed([{ label: 'الحنفية', own: [{ ref: 2, name: 'متن في فروع الحنفية' }, { ref: 5, name: 'شرح «المتن» [الكبير]' }] }, { label: 'الشافعية', own: [{ ref: 3, name: '' }] }],
      [{ ref: 1, name: 'الموسوعة الفقهية الكويتية' }, { ref: 7, name: 'مختصر في خلاف الفقهاء' }]);
    const lines = text.split('\n');
    ok('the cross-check block: a head, one line a school with each of its pages under its own book\'s name, the pages that report the schools each under its book\'s name, and the closing line',
      lines.length === 5 && lines[0] === B2.B2R2_CROSS_HEAD && lines[1] === '- الحنفية: [[2]] «متن في فروع الحنفية»، [[5]] «شرح المتن الكبير».' && lines[2] === '- الشافعية: [[3]].'
      && lines[3] === B2.B2R2_CROSS_OTHERS + ' [[1]] «الموسوعة الفقهية الكويتية»، [[7]] «مختصر في خلاف الفقهاء».' && lines[4] === B2.B2R2_CROSS_TAIL, lines.join(' | '));
    ok('«the comparative book» is in no line of it, with the article or without, and it offers no sentence to copy', !carriesTheLabel(text) && !fold(text).includes(fold('كتاب مقارن')) && !/\[\[[a-z]\]\]/u.test(text) && !/«[^»]*\[\[/u.test(text));
    ok('where the two agree the view is written once from the school\'s own book and the other is not mentioned; where they differ both are said, each under its book\'s name',
      B2.B2R2_CROSS_TAIL.includes('فاكتب القولَ مرةً واحدةً من كتاب المذهب نفسه') && B2.B2R2_CROSS_TAIL.includes('ولا تذكر الكتابَ الآخر في ذلك القول') && B2.B2R2_CROSS_TAIL.includes('فاذكر ما في كلٍّ منهما، كلًّا باسم كتابه')
      && B2.B2R2_CROSS_TAIL.includes('ولا تختر أحدهما وتسكت عن الآخر') && B2.B2R2_CROSS_TAIL.includes('ولا تذكر اختلافًا ليس في النصين'));
    ok('no line when either side is empty', B2.b2CrossCheckNamed([], [{ ref: 1, name: 'x' }]) === '' && B2.b2CrossCheckNamed([{ label: 'الحنفية', own: [{ ref: 2, name: 'x' }] }], []) === '' && B2.b2CrossCheckNamed([{ label: 'الحنفية', own: [] }], [{ ref: 1, name: 'x' }]) === '' && B2.b2CrossCheckNamed(null, null) === '');
  }
  {
    const line = B2.b2DirectBriefRule(4, 'ابن باز');
    ok('the brief tier\'s line about the stored fatwa that opens the answer cites it by its owner\'s name and says nothing of where it stands',
      line.includes('وهي فتوى ابن باز') && count(line, '[[4]]') === 2 && line.includes('منسوبًا إلى صاحبها باسمه') && !fold(line).includes('معروض') && !fold(line).includes(fold('قبل كلامك')) && !fold(line).includes('موضع') && B2.b2WorkshopLabel(line) === '', line);
    ok('a mark that is no mark gives no line; a fatwa with no owner\'s name still gets its line', B2.b2DirectBriefRule(0, 'ابن باز') === '' && B2.b2DirectBriefRule('x', '') === '' && B2.b2DirectBriefRule(2, '').startsWith(B2.B2_DIRECT_TIER_LEAD + '[[2]]') && !B2.b2DirectBriefRule(2, '').includes(B2.B2_DIRECT_TIER_OWNED));
  }
  {
    const TREE = read('lib/before-writing-v2.js') + read('lib/braind-b2.js').split('// ---- R2E: the writer does not speak of the workshop')[0];
    ok('every phrase the turn rewords is still a phrase of its instruction, and no reworded phrase carries a name of the workshop',
      B2.B2R2_RULES_REWORDED.length === 4 && B2.B2R2_RULES_REWORDED.every((p) => TREE.includes(p.from) && !!p.of && !!p.to && B2.b2WorkshopLabel(p.to) === '' && !/الخادم|النظام|معروض/u.test(fold(p.to))),
      JSON.stringify(B2.B2R2_RULES_REWORDED.filter((p) => !TREE.includes(p.from)).map((p) => p.of)));
    ok('rewording changes the listed phrases and nothing else', B2.b2Reworded('أ ' + B2.B2R2_RULES_REWORDED[0].from + ' ب', B2.B2R2_RULES_REWORDED) === 'أ ' + B2.B2R2_RULES_REWORDED[0].to + ' ب'
      && B2.b2Reworded('لا شيء هنا', B2.B2R2_RULES_REWORDED) === 'لا شيء هنا' && B2.b2Reworded('x', []) === 'x' && B2.b2Reworded(null, null) === '');
    const scholarLine = B2.b2Reworded(B2.B2_TIER_SCHOLAR_WRITER, B2.B2R2_RULES_REWORDED);
    ok('the scholar tier\'s instruction, reworded, no longer tells the writer what «the system shows the reader», and keeps its offer and every other word',
      !scholarLine.includes('النظام') && scholarLine.includes(B2.B2_SCHOLAR_OFFER_FORM) && scholarLine.length > B2.B2_TIER_SCHOLAR_WRITER.length - 40 && scholarLine.startsWith(B2.B2_TIER_SCHOLAR_WRITER.slice(0, 200)));
    const rules = B2.b2Reworded(BW.bw2RulesFor([], 'x', []) + '\n' + BW.bw2PartsRule([{ title: 'أ' }], [{ title: 'ب' }]) + '\n' + BW.bw2PlanPartsRule([{ title: 'أ' }]), B2.B2R2_RULES_REWORDED);
    ok('the writer\'s rules, reworded: no «the fatwa shown before your words», no «the server writes»', !fold(rules).includes(fold('الفتوى المعروضة')) && !fold(rules).includes('الخادم')
      && fold(BW.bw2RulesFor([], 'x', [])).includes(fold('الفتوى المعروضة')) && fold(BW.bw2PartsRule([{ title: 'أ' }], [{ title: 'ب' }])).includes('الخادم'));
    ok('one plain line tells the writer how he speaks to the reader: books and scholars by name, what he did not find as his own search, and never the names of what he holds',
      typeof B2.B2_READER_VOICE === 'string' && B2.B2_READER_VOICE.includes('سمِّ كلَّ كتابٍ باسمه وكلَّ عالمٍ باسمه') && B2.B2_READER_VOICE.includes('عن بحثك أنت') && B2.B2_READER_VOICE.includes('«الصفوف»') && !carriesTheLabel(B2.B2_READER_VOICE));
  }
  ok('a row\'s book is named as the reader is shown it: the encyclopedia by its name, a book by its title', BW.bw2BookName({ kind: 'encyclopedia', title: 'الموسوعة الفقهية الكويتية — سمسرة' }) === 'الموسوعة الفقهية الكويتية'
    && BW.bw2BookName({ kind: 'lib_book', bookTitle: 'متن في فروع الحنابلة', title: 'متن في فروع الحنابلة', author: 'مؤلف الكتاب' }) === 'متن في فروع الحنابلة' && BW.bw2BookName(null) === '');

  // 2. the turn: what the writer is sent
  for (const mode of ['deep', 'scholar']) {
    const f = turnOf({ ...fx('no-label'), mode });
    const on = await drive(f, ON);
    const off = await drive(f, OFF);
    ok(mode + ': the fixture reaches the fault -- with BRAIND2_R2EW=off the writer is sent batch 2\'s block, which names «the comparative book»', off.inBody(B2.B2_CROSS_HEAD) && sentTo(off).some(carriesTheLabel) && off.t.crossSchools === 1);
    ok(mode + ': the writer is sent the block with every page under its own book\'s name', on.inBody(B2.B2R2_CROSS_HEAD) && !on.inBody(B2.B2_CROSS_HEAD) && on.inBody('«متن في فروع الحنابلة».') && on.inBody(B2.B2R2_CROSS_OTHERS + ' ')
      && on.inBody('«الموسوعة الفقهية الكويتية»') && on.inBody('«مختصر في خلاف الفقهاء».') && on.inBody(B2.B2R2_CROSS_TAIL) && on.t.crossSchools === off.t.crossSchools && on.t.crossComparative === off.t.crossComparative, JSON.stringify([on.t.crossSchools, on.t.crossComparative]));
    ok(mode + ': no call of the turn -- the reader model\'s, the notes\', the writer\'s -- carries «the comparative book»', sentTo(on).length >= 2 && !sentTo(on).some(carriesTheLabel), String(sentTo(on).filter(carriesTheLabel).length));
    ok(mode + ': the writer is told how he speaks to the reader, last, and is no longer told what «the fatwa shown before his words» is', on.inBody(B2.B2_READER_VOICE) && !off.inBody(B2.B2_READER_VOICE)
      && !on.inBody(B2.B2R2_RULES_REWORDED[0].from) && on.inBody(B2.B2R2_RULES_REWORDED[0].to) && off.inBody(B2.B2R2_RULES_REWORDED[0].from)
      && on.body.indexOf(JSON.stringify(B2.B2_READER_VOICE).slice(1, -1)) > on.body.indexOf(JSON.stringify(B2.B2R2_CROSS_TAIL).slice(1, -1)));
    if (mode === 'scholar') ok('scholar: the tier\'s instruction is sent with its phrase reworded, the rest of it byte for byte', !on.inBody(B2.B2_TIER_SCHOLAR_WRITER) && on.inBody(B2.b2Reworded(B2.B2_TIER_SCHOLAR_WRITER, B2.B2R2_RULES_REWORDED)) && off.inBody(B2.B2_TIER_SCHOLAR_WRITER));
    ok(mode + ': the rule adds no call, and the answer is the one it was (the same words released)', on.calls.length === off.calls.length && on.run.writerCalls === off.run.writerCalls && on.run.net.fetch === 0 && on.run.text === off.run.text);
  }
  {
    // a stored fatwa opens a brief answer: the writer's line cites it by its owner
    const f = { ...FX.R2D_FIXTURES.find((x) => x.id === 'a-stored-fatwa-opens-the-answer') };
    const on = await drive(f, ON);
    const off = await drive(f, OFF);
    const ref = (on.run.rows || []).find((r) => r && r.kind === 'fatwa');
    ok('brief, a stored fatwa opens the answer: the writer is told to cite it by its owner\'s name; with BRAIND2_R2EW=off he is told it is «shown before his words»',
      on.t.directFatwa === true && !!ref && on.inBody(B2.b2DirectBriefRule(ref.ref, ref.publisher)) && !on.inBody(BW.bw2DirectRule(ref.ref)) && off.inBody(BW.bw2DirectRule(ref.ref)), String(ref && ref.ref));
  }

  // 3. the six values, on two whole turns
  {
    // unset, on, invalid, ON and padded on are the on turn; off alone is the off turn. The rule moves the writer's request and nothing else
    // of the turn (the writer here is a stand-in: his words do not move with his instructions).
    const told = turnOf({ ...fx('no-label'), mode: 'deep' });
    const named = turnOf(FX.R2E_FIXTURES.find((f) => f.labelled));
    const rest = (r) => JSON.stringify([r.run.text, (r.run.units || []).map((u) => [u.status, u.statusReason || '']), r.t.workshopLabelsHeld === undefined ? null : r.t.workshopLabelsHeld, r.calls.length]);
    const shape = (r) => JSON.stringify([r.body, rest(r)]);
    const withLabel = (r) => (r.run.units || []).filter((u) => u.status === 'released' && B2.b2WorkshopLabel(u.text) !== '').length;
    const toldOn = await drive(told, ON); const namedOn = await drive(named, ON);
    const toldOff = await drive(told, OFF); const namedOff = await drive(named, OFF);
    const others = [{}, { BRAIND2_R2EW: 'invalid' }, { BRAIND2_R2EW: 'ON' }, { BRAIND2_R2EW: ' on ' }];
    let same = 0;
    for (const env of others) if (shape(await drive(told, env)) === shape(toldOn) && shape(await drive(named, env)) === shape(namedOn)) same += 1;
    ok('the setting absent, invalid, ON or padded on: the turn is the on turn, whole -- the writer is sent the same request, and the same units are released and held', same === others.length, same + '/' + others.length);
    ok('off alone changes what the writer is sent, and nothing else of the turn moves: the same text, the same units released and held, the same calls',
      toldOff.body !== toldOn.body && namedOff.body !== namedOn.body && rest(toldOff) === rest(toldOn) && rest(namedOff) === rest(namedOn));
    const held = await drive(named, { BRAIND2_R2E: 'on' });
    const heldBare = await drive(named, { BRAIND2_R2E: 'on', BRAIND2_R2EW: 'off' });
    ok('the hold at release is not this rule\'s: with R2EW on and R2E unset a unit that carries the workshop\'s name is released as before; R2E=on holds it the same with R2EW on and off',
      withLabel(namedOn) >= 1 && namedOn.t.workshopLabelsHeld === undefined && withLabel(held) === 0 && held.t.workshopLabelsHeld >= 1 && rest(held) === rest(heldBare) && held.body === namedOn.body && heldBare.body === namedOff.body,
      JSON.stringify([withLabel(namedOn), withLabel(held), held.t.workshopLabelsHeld, heldBare.t.workshopLabelsHeld]));
  }

  // 4. the seats
  const turnFile = read('lib/before-writing-v2.js');
  ok('the turn rewords the rules, names the pages and adds the line behind the rule\'s switch', count(turnFile, "const r2ew = b2RuleOn('R2EW', env);") === 1 && count(turnFile, ', r2ew ? B2R2_RULES_REWORDED : [])') === 1
    && count(turnFile, "+ (r2ew ? '\\n' + B2_READER_VOICE : '')") === 1 && count(turnFile, "crossRule = b2RuleOn('R2EW', env)") === 1 && count(turnFile, "(r2ew ? b2DirectBriefRule(directRow.ref, directRow.publisher) : '') || bw2DirectRule(directRow.ref))") === 1);
  const researcher = read('lib/researcher/instructions.js');
  ok('the researcher\'s own instructions are behind neither switch: they are sent reworded, with the line on how he speaks to the reader, as they were',
    count(researcher, 'b2Reworded(tier, B2R2_RULES_REWORDED)') === 1 && count(researcher, 'B2_READER_VOICE,') === 2 && count(researcher, 'b2RuleOn') === 0 && count(researcher, 'R2EW') === 0);
};

// ---- rule R2G: the seams of what is released ---------------------------------------------------------------------------------------
// MEASURED on the preview of batch 2: the same card twice in a row; a first view with no heading while the second and third had
// theirs; a paragraph of «their proofs» under a card; a source's name between a reported question and its question mark. Each
// check below is about the SHAPE of what is released. STAND-INS: every row and every word "the writer" writes
// (guards/helpers/braind-b2r2-fixtures.mjs R2G_FIXTURES: turns of the witnesses' shapes, never their words).
// NOT MENDED, AND SAID: «the first view» whose second is held and leaves nothing stays as it left -- nothing that has left is
// taken back (lib/finalized-sse-writer.js) -- and the fixture of that shape proves the sentence is not withdrawn.
RULES.R2G = async ({ B2, FX }) => {
  const drivePassages = (fixture, env) => drive(fixture, { BRAIND2_R2E: 'on', BRAIND2_R2G: 'on', BRAIND_A2: 'on', BRAIND_A3: 'on', ...env });
  const OFF = { BRAIND2_R2G: 'off' };
  const fx = (id) => FX.R2G_FIXTURES.find((f) => f.id === id);
  const cardsIn = (text) => [...String(text || '').matchAll(/<book\b[^>]*\bref="([^"]*)"[^>]*>([^<]*)<\/book>/gu)].map((m) => ({ ref: m[1], title: m[2], at: m.index, end: m.index + m[0].length }));
  const prose = (text) => String(text || '').replace(/<(book|source)\b[^>]*>[\s\S]*?<\/\1>/gu, '\n');
  const callText = (c) => String((c && c.system) || '') + '\n' + String((c && c.user) || '');
  // ORDER CURE R6 (CC6), cure E1 (option A, 8 December): the seams were measured, and are mended, where every card stood under its
  // unit. The block proves the rule both ways on that place (BRAIND2_E1=off); section 6 reads the same fixtures with E1 on.
  const E1OFF = { BRAIND2_E1: 'off' };
  const both = async (id) => { const f = fx(id); return { f, on: await drivePassages(f, { ...E1OFF }), off: await drivePassages(f, { ...OFF, ...E1OFF }) }; };

  // 1. the readers of shape
  {
    const at = (title, volume, from, to, locator) => ({ kind: 'lib_book', bookTitle: title, author: 'مؤلف', locator: locator || '', ...(from ? { locatorSpan: { volume: String(volume), pageStart: String(from), pageEnd: String(to) } } : {}) });
    const a = at('كتاب', 1, 10, 10); const b = at('كتاب', 1, 10, 11); const c = at('كتاب', 1, 12, 13); const d = at('كتاب', 2, 10, 10); const e = at('كتاب آخر', 1, 10, 10);
    ok('two rows are one place when they are one book and their pages overlap in one volume', B2.b2SameCardPlace(a, b) === true && B2.b2SameCardPlace(b, a) === true);
    ok('... and two places of one book, two volumes, two books, or one row twice are not', B2.b2SameCardPlace(a, c) === false && B2.b2SameCardPlace(a, d) === false && B2.b2SameCardPlace(a, e) === false && B2.b2SameCardPlace(a, a) === false);
    ok('... rows with no page numbers are one place only on the same printed place', B2.b2SameCardPlace(at('كتاب', 0, 0, 0, 'ج1 ص5'), at('كتاب', 0, 0, 0, 'ج1 ص5')) === true && B2.b2SameCardPlace(at('كتاب', 0, 0, 0, 'ج1 ص5'), at('كتاب', 0, 0, 0, 'ج1 ص6')) === false);
    ok('... and the encyclopedia\'s entries stay two cards (its card opens its own entry)', B2.b2SameCardPlace({ kind: 'encyclopedia', publisher: 'م', part: 3 }, { kind: 'encyclopedia', publisher: 'م', part: 3 }) === false);
    ok('a name is not set before a question mark or inside a quotation still open', B2.b2MarkSeat('وسئل: أيجوز ذلك؟') === 'question' && B2.b2MarkSeat('قال: «هذا أول الكلام') === 'quotation' && B2.b2MarkSeat('فقال له: ما أعجب هذا!') === 'question');
    ok('... and stands where it stood at the end of a sentence, a closed quotation included', B2.b2MarkSeat('وهذا قول الجمهور.') === '' && B2.b2MarkSeat('قال: «هذا كلام تام».') === '' && B2.b2MarkSeat('') === '');
    const their = ['أدلتهم: كذا', 'وحجتهم: كذا', 'دليلهما: كذا', '**أدلتهم:** كذا'];
    const notTheir = ['الدرهم: عملة', 'سهم: نصيب', 'فهم: إدراك', 'الدليل: كذا', 'أدلتهم كثيرة', 'قال: نعم'];
    ok('a label carrying «their» is read as one, with a joined particle and in bold', their.every((t) => B2.b2PossessiveOpening(t) !== ''), JSON.stringify(their.filter((t) => B2.b2PossessiveOpening(t) === '')));
    ok('... and a word that only ends on those letters, a word with the article, a label of its own or a sentence is not', notTheir.every((t) => B2.b2PossessiveOpening(t) === ''), JSON.stringify(notTheir.filter((t) => B2.b2PossessiveOpening(t) !== '')));
    const points = [['أدلتهم: كذا', 'أدلتهم'], ['وذكر عنهم أيضًا أنه جائز', 'عنهم'], ['واستدلوا بحديث', 'واستدلوا'], ['وقد استدلوا بحديث', 'استدلوا'], ['ومن أدلتهم حديث', 'أدلتهم'], ['كما استدلوا بحديث', 'استدلوا'], ['ومذهبهم استحباب الرفع', 'ومذهبهم']];
    const noPoint = ['وذهب الجمهور إلى الجواز', 'قال به الإمام', 'والراجح الجواز عند عامة أهل العلم لأدلتهم', 'السهم نصيب معلوم',
      // (read on the saved turns) a unit that names its own subject before the pronoun, a label closed before it, a pronoun past the opening
      'الشافعية لهم في المسألة قولان', 'الشافعية فيهم قولان: الجديد والقديم', 'ودليل النافين: تمسكهم بالآية', 'فإن كان تزوجهما في عقدة واحدة فرق بينهما', 'والمستحب عندهم رفع اليدين'];
    ok('a word that points at people the unit does not name is found at its opening', points.every(([t, w]) => (B2.b2PointingWord(t) || {}).word === w), JSON.stringify(points.map(([t]) => (B2.b2PointingWord(t) || {}).word || '')));
    ok('... and a unit that opens on its own subject, on a singular pointer, or points only later is left', noPoint.every((t) => B2.b2PointingWord(t) === null), JSON.stringify(noPoint.filter((t) => B2.b2PointingWord(t) !== null)));
    ok('the gloss names the school after the pointing word and changes nothing else', B2.b2Reanchor('أدلتهم: أن اللمس كناية [[2]].', 'hanafi') === 'أدلتهم (أي الحنفية): أن اللمس كناية [[2]].'
      && B2.b2Reanchor('واستدلوا بحديث [[3]].', 'hanbali') === 'واستدلوا (أي الحنابلة) بحديث [[3]].');
    ok('... nothing is written with no school or no pointing word, and a unit named already is not named twice', B2.b2Reanchor('أدلتهم: كذا', '') === '' && B2.b2Reanchor('أدلتهم: كذا', 'zahiri') === '' && B2.b2Reanchor('وذهب الجمهور إلى كذا', 'hanafi') === ''
      && B2.b2Reanchor('أدلتهم (أي الحنفية): كذا', 'hanafi') === 'أدلتهم (أي الحنفية): كذا');
    ok('every reader of shape is handed the released text or the rows, never the question', [B2.b2PossessiveOpening, B2.b2PointingWord, B2.b2Reanchor, B2.b2MarkSeat, B2.b2SameCardPlace].every((fn) => fn.length >= 1 && fn.length <= 2 && !/question|matter|asked/iu.test(String(fn).slice(0, String(fn).indexOf(')')))));
  }

  // 2. a card is not followed by a second card of the same book and page
  {
    const { f, on, off } = await both('cards-in-a-row');
    const cOn = cardsIn(on.run.text); const cOff = cardsIn(off.run.text);
    ok('two passages of one book whose pages overlap, held one after the other, leave ONE card with the wider span', cOn.length === 1 && cOn[0].ref.includes('121-122'), JSON.stringify(cOn));
    ok('... that card holds both passages, the lines they share once', (() => { const m = /matn="([^"]*)"/u.exec(on.run.text); const matn = m ? Buffer.from(m[1], 'base64').toString('utf8') : ''; return matn.includes('لمطر يبل الثياب') && matn.includes('الوحل بمجرده') && count(matn, 'لأجل المطر في ظاهر المذهب') === 1; })());
    ok('... it stands where the first stood, and what follows it follows it', on.run.text.indexOf('<book') < on.run.text.indexOf(f.kept[1]) && on.run.text.indexOf('<book') > on.run.text.indexOf(f.kept[0]));
    ok('... counted once', on.t.cardsSent === 1, String(on.t.cardsSent));
    ok('with the rule off: the same card twice in a row, as measured', cOff.length === 2 && cOff[0].title === cOff[1].title && off.run.text.slice(cOff[0].end, cOff[1].at).trim() === '' && off.t.cardsSent === 2, JSON.stringify(cOff));
  }
  {
    // (read on the saved turns: all twelve pairs left there were ONE row shown twice)
    const { on, off } = await both('a-passage-set-aside-then-the-rows-own-card');
    const mine = (r) => cardsIn(r.run.text).filter((c) => c.title === 'متن في فروع الشافعية').length;
    ok('a passage set aside before the first text is not shown again under the card its own row has been given since', mine(on) === 1 && mine(off) === 2, mine(on) + '/' + mine(off));
    const row = (title, locator, span) => ({ kind: 'lib_book', bookTitle: title, author: 'مؤلف', locator, locatorSpan: span });
    const none = { volume: '', pageStart: '', pageEnd: '' };
    ok('two rows of one book that print no page are one printed place; a row with a page and a row without, or rows of two books, are two',
      B2.b2SameCardPlace(row('كتاب', '', { ...none }), row('كتاب', '', { ...none })) === true && B2.b2SameCardPlace(row('كتاب', '', null), row('كتاب', '', null)) === true
      && B2.b2SameCardPlace(row('كتاب', '', { ...none }), row('كتاب', 'ج1 · ص5', { volume: '1', pageStart: '5', pageEnd: '5' })) === false && B2.b2SameCardPlace(row('كتاب', '', null), row('كتاب آخر', '', null)) === false);
  }

  // 3. the source's name follows the sentence
  {
    const { f, on, off } = await both('a-mark-in-an-exchange');
    const NAME = ' — متن في فروع الشافعية';
    ok('the name is not set between a reported question and its question mark', !on.run.text.includes(NAME + '؟') && on.run.text.includes('أيقنت المنفرد في الصبح؟ قال: نعم'), oneLine(on.run.text).slice(-160));
    ok('... it follows the exchange: at the end of the reply, before its stop, once', on.run.text.includes('كما يقنت الإمام' + NAME + '.') && count(on.run.text, NAME) === 1);
    ok('... and every sentence of the exchange stands', f.kept.every((piece) => prose(on.run.text).includes(piece)));
    ok('with the rule off: the name stands before the question mark, as measured', off.run.text.includes(NAME + '؟') && !off.run.text.includes('كما يقنت الإمام' + NAME));
  }

  // 4. a held view keeps its place in the count when its passage stands; a paragraph that points at it goes with it or is given its name
  {
    const { f, on, off } = await both('a-view-with-no-heading');
    ok('the first view is held and leaves its passage: its label stands above the passage', /القول الأول:\n<book\b[^>]*>متن في فروع الحنفية<\/book>/u.test(on.run.text), oneLine(prose(on.run.text)).slice(0, 200));
    ok('... the second and third keep their numbers', prose(on.run.text).includes('القول الثاني: ذهب الشافعية') && prose(on.run.text).includes('القول الثالث: ذهب الحنابلة'));
    ok('... not a word of the held sentence is under the label', f.gone.every((piece) => !prose(on.run.text).includes(piece)), JSON.stringify(f.gone.filter((piece) => prose(on.run.text).includes(piece))));
    ok('... and the paragraph of «their proofs», named after the school the held sentence named, is judged by the checks: its page is not that school\'s, it is held',
      on.run.units.some((u) => u.status !== 'released' && String(u.text || u.body || '').includes('أدلتهم')) && !prose(on.run.text).includes('أدلتهم'));
    ok('with the rule off: no first view above the second and third, and «their proofs» under a card, as measured', !prose(off.run.text).includes('القول الأول') && prose(off.run.text).includes('القول الثاني:') && /<\/book>\s*أدلتهم:/u.test(off.run.text));
  }
  {
    const { f, on, off } = await both('a-view-held-that-names-its-school');
    ok('a paragraph whose «their» points at a held sentence that named one school is given that school\'s name', prose(on.run.text).includes('أدلتهم (أي ' + f.anchored + '): أن اللمس المذكور في الآية كناية عن الجماع'), oneLine(prose(on.run.text)).slice(0, 260));
    ok('... it is released by the checks on its own page (the school\'s own book), and the held sentence is not', f.gone.every((piece) => !prose(on.run.text).includes(piece)) && /القول الأول:\n<book\b/u.test(on.run.text));
    ok('... every sentence that stands, stands', f.kept.every((piece) => prose(on.run.text).includes(piece)), JSON.stringify(f.kept.filter((piece) => !prose(on.run.text).includes(piece))));
    ok('with the rule off: «their proofs» with nobody named but the card above it', prose(off.run.text).includes('أدلتهم: أن اللمس') && !prose(off.run.text).includes('(أي '));
  }
  {
    const { f, on, off } = await both('proofs-before-any-view');
    ok('an answer does not open on «their» with nobody named', !prose(on.run.text).includes('أدلتهم') && prose(on.run.text).trim().startsWith('القول الأول: ذهب الشافعية'), oneLine(prose(on.run.text)).slice(0, 120));
    ok('... and what has left is not taken back: the view that stands is whole (its second is held and leaves nothing -- said in the report)', f.kept.every((piece) => prose(on.run.text).includes(piece)) && f.gone.every((piece) => !prose(on.run.text).includes(piece)));
    ok('with the rule off: the answer opens on «their proofs», as measured', prose(off.run.text).trim().startsWith('أدلتهم:'));
  }
  {
    const { f, on, off } = await both('a-second-view-held-on-its-own-page');
    ok('«the first view» is not left alone when the second is held and leaves its passage: the second\'s label stands above it', /القول الثاني:\n<book\b[^>]*>متن في فروع الحنابلة<\/book>/u.test(on.run.text) && prose(on.run.text).includes(f.kept[0]));
    ok('... with not a word of the held sentence', f.gone.every((piece) => !prose(on.run.text).includes(piece)));
    ok('with the rule off: «the first view» and a card, no second', !prose(off.run.text).includes('القول الثاني') && cardsIn(off.run.text).length === 2);
  }
  {
    // (read on the saved turns: a held second view, renumbered, stood as «the first view» above its card with no second after it)
    const { on, off } = await both('a-second-view-whose-first-had-no-heading');
    ok('a held view whose number is not the next of its sequence is given no number: its passage stands unlabelled, as with the rule off', !prose(on.run.text).includes('القول') && cardsIn(on.run.text).some((c) => c.title === 'متن في فروع الحنابلة') && on.run.text === off.run.text, oneLine(prose(on.run.text)).slice(0, 160));
  }

  // 5. a list is renumbered
  {
    const { f, on, off } = await both('a-list-whose-first-is-held');
    ok('a list whose first item is held starts at one', f.kept.every((piece) => prose(on.run.text).includes(piece)) && !/^3\. /mu.test(prose(on.run.text)), oneLine(prose(on.run.text)).slice(0, 200));
    ok('with the rule off: it starts at two', /^2\. ذهب الشافعية/mu.test(prose(off.run.text)) && /^3\. ذهب الحنابلة/mu.test(prose(off.run.text)));
  }

  // 6. nothing is added before the first text, and nothing is taken away
  {
    let sameCalls = true; let sameOpening = true; let fetches = 0; let counted = 0; let uncounted = 0; let lost = [];
    for (const f of FX.R2G_FIXTURES) {
      // (driven with the later rule R2F off: it asks for a held sentence again, and this rule changes which sentences are held; its calls are counted by its own block)
      const on = await drivePassages(f, { BRAIND2_R2F: 'off', ...E1OFF }); const off = await drivePassages(f, { ...OFF, BRAIND2_R2F: 'off', ...E1OFF });
      if (JSON.stringify(on.calls.map(callText)) !== JSON.stringify(off.calls.map(callText)) || on.body !== off.body || on.run.writerCalls !== off.run.writerCalls) sameCalls = false;
      const first = (r) => prose(r.run.text).split('\n').find((line) => line.trim()) || '';
      if (f.seam !== 'their-at-the-head' && first(on) !== first(off)) sameOpening = false;
      fetches += Number(on.run.net.fetch) || 0;
      if (on.t.seamsMended >= 1) counted += 1;
      if (off.t.seamsMended !== undefined) uncounted += 1;
      for (const piece of f.kept) if (!prose(on.run.text).includes(piece)) lost.push(f.id);
    }
    ok('the rule adds no call and changes no instruction: every model call of every fixture turn is the same with it on and off', sameCalls);
    ok('... the answer\'s first line is the same line (a card never waits at the head: a card follows a sentence), and nothing leaves the machine', sameOpening && fetches === 0, String(fetches));
    ok('... every turn that mends a seam counts it (an opening held at the head is counted as every held unit is), and with the rule off nothing is counted', counted === FX.R2G_FIXTURES.filter((f) => f.seam !== 'their-at-the-head' && f.mends !== false).length && uncounted === 0, counted + '/' + uncounted);
    ok('... and every sentence the fixtures say stands, stands', lost.length === 0, JSON.stringify(lost));
  }
  // 6. ORDER CURE R6 (CC6), cure E1 (option A, the owner's word of 8 December), when enabled: no card follows a unit. The answer's cards
  // stand together after its last unit, in the order of first citation; a unit whose source has a card names it in its own line, once
  // per run of units on one source; a passage under a view's own label stays under it (the label is its view). The seams the rule
  // mends are read again on that place.
  {
    const lists = (text) => [...String(text || '').matchAll(/(?:\n<(book|source)\b[^>]*>[^<]*<\/\1>)+/gu)].map((m) => ({ at: m.index, end: m.index + m[0].length, n: (m[0].match(/<(book|source)\b/gu) || []).length }));
    const afterAll = (text, pieces, at) => pieces.every((piece) => String(text).indexOf(piece) >= 0 && String(text).indexOf(piece) < at);
    const markOf = (rows) => ' — ' + String((rows.find((row) => row.kind === 'lib_book') || {}).bookTitle || '');
    {
      const f = fx('cards-in-a-row');
      const r = await drivePassages(f, { BRAIND2_E1: 'on' });
      const c = cardsIn(r.run.text);
      const last = lists(r.run.text).pop() || { at: -1, n: 0 };
      ok('E1: two passages of one book whose pages overlap are ONE card with the wider span, counted once, in the list after the last unit',
        c.length === 1 && c[0].ref.includes('121-122') && r.t.cardsSent === 1 && last.n === 1 && afterAll(r.run.text, f.kept, last.at), oneLine(prose(r.run.text)).slice(0, 200) + ' | ' + JSON.stringify(c.map((x) => x.ref)));
    }
    {
      const f = fx('a-mark-in-an-exchange');
      const r = await drivePassages(f, { BRAIND2_E1: 'on' });
      const name = markOf(r.rows);
      const last = lists(r.run.text).pop() || { at: -1, n: 0 };
      ok('E1: the source\'s name is never set between a reported question and its question mark; it is written once, and the card follows the last unit',
        name.length > 4 && !r.run.text.includes(name + '?') && !r.run.text.includes(name + '؟') && count(r.run.text, name) === 1 && f.kept.every((piece) => prose(r.run.text).includes(piece))
        && last.n === 1 && afterAll(r.run.text, f.kept, last.at), oneLine(r.run.text).slice(0, 300));
    }
    {
      const f = fx('a-view-with-no-heading');
      const r = await drivePassages(f, { BRAIND2_E1: 'on' });
      const all = lists(r.run.text);
      const last = all[all.length - 1] || { at: -1, n: 0 };
      const firstCard = r.run.text.indexOf('<book');
      ok('E1: the held first view keeps its label above its passage; the second and third views\' cards stand together after the last view; no card between them',
        all.length === 2 && all[0].n === 1 && /:\s*$/u.test(r.run.text.slice(0, firstCard)) && last.n === 2 && afterAll(r.run.text, f.kept, last.at)
        && f.gone.every((piece) => !prose(r.run.text).includes(piece)), oneLine(prose(r.run.text)).slice(0, 300));
    }
  }
};

// ---- rule R2F: a held sentence whose own row is pinned is written again, once ----------------------------------------------------------
// MEASURED (the bench of batch 2): 25 units citing pinned rows of their own were held only because the unit before them was held,
// and every held sentence on a pinned row leaves a card. NO MODEL IS CALLED HERE: what "the fast model" answers the rule's call is
// a STAND-IN, hand-written, good and bad (guards/helpers/braind-b2r2-fixtures.mjs R2F_FIXTURES). What only a model can show --
// that its sentence says what the stretch says -- is proven on the preview by the lead; what is proven here is the SEAT: when it
// is asked, what it is sent, that what comes back meets every check, and that anything else leaves the passage as before.
RULES.R2F = async ({ B2, BW, FX }) => {
  const OFF = { BRAIND2_R2F: 'off' };
  const fx = (id) => FX.R2F_FIXTURES.find((f) => f.id === id);
  const prose = (text) => String(text || '').replace(/<(book|source)\b[^>]*>[\s\S]*?<\/\1>/gu, '\n');
  const cards = (text) => (String(text || '').match(/<book\b/gu) || []).length;
  const isRewrite = (call) => String((call && call.system) || '') === B2.B2_REWRITE_SYSTEM;
  const never = new Promise(() => {});
  // the stand-in: the answer a list gives the call whose held sentence carries `has`; anything else is declined
  const standIn = (list, how) => async (call) => {
    if (!isRewrite(call)) return undefined;
    if (how === 'late') return never;
    if (how === 'raw') return JSON.stringify({ d: { 1: 1 } });
    const hit = (list || []).find((x) => String(call.user || '').includes(x.has));
    return JSON.stringify({ s: hit ? hit.s : '' });
  };
  const run = (f, list, env = {}, how = '') => drive(f, { BRAIND_A2: 'on', BRAIND2_R2G: 'on', ...env }, { ask: standIn(list, how) });
  const asked = (r) => r.calls.filter(isRewrite);

  // 1. the bounds and the readers
  ok('at most four sentences an answer, each call inside 2.5 seconds', B2.B2_REWRITE_MAX === 4 && B2.B2_REWRITE_BUDGET_MS === 2500 && B2.b2RewriteBudgetMs({}) === 2500);
  ok('... and the calls of one answer share that bound: a call is given what is left, and none is made on less than the floor', B2.b2RewriteBudgetMs({}, 1000) === 1500 && B2.b2RewriteBudgetMs({}, 2101) === 0 && B2.b2RewriteBudgetMs({}, 2100) === 400 && B2.b2RewriteBudgetMs({}, 9000) === 0 && B2.b2RewriteBudgetMs({ BRAIND2_R2F_MS: '900' }, 400) === 500);
  ok('... a server setting may lower the bound and never raise it', B2.b2RewriteBudgetMs({ BRAIND2_R2F_MS: '300' }) === 300 && B2.b2RewriteBudgetMs({ BRAIND2_R2F_MS: '9000' }) === 2500 && B2.b2RewriteBudgetMs({ BRAIND2_R2F_MS: 'x' }) === 2500 && B2.b2RewriteBudgetMs({ BRAIND2_R2F_MS: '0' }) === 2500);
  ok('the reply is read as the asked shape and nothing else: a sentence, on one line', B2.b2RewriteReply('{"s":"ذهب الحنفية إلى كذا."}') === 'ذهب الحنفية إلى كذا.' && B2.b2RewriteReply('here: {"s":" ذهب  الحنفية إلى كذا. "}') === 'ذهب الحنفية إلى كذا.');
  ok('... no reply, another shape, an empty sentence, two lines, a citation number, a tag or too many words give no sentence',
    ['', null, 'ذهب الحنفية إلى كذا.', '{"d":{"1":1}}', '{"s":""}', '{"s":"سطر\\nسطر"}', '{"s":"ذهب الحنفية [[2]]."}', '{"s":"<book>x</book>"}', JSON.stringify({ s: Array.from({ length: 80 }, () => 'كلمة').join(' ') })].every((raw) => B2.b2RewriteReply(raw) === ''));
  {
    const long = Array.from({ length: 30 }, (_, i) => 'هذه جملة رقم ' + (i + 1) + ' من نص طويل لا يتصل بالمسألة في شيء.').join(' ');
    const row = long + ' ولا ينتقض الوضوء بمس المرأة ولو بشهوة عند أصحابنا. ' + long;
    const got = B2.b2RewriteStretch('ذهب قوم إلى أن الوضوء لا ينتقض بمس المرأة [[2]]', row);
    ok('the stretch is the row\'s own run that shares the most words with the sentence, inside its bound', got.includes('ولا ينتقض الوضوء بمس المرأة ولو بشهوة') && got.length <= B2.B2_REWRITE_STRETCH_CHARS && row.includes(got), String(got.length));
    ok('... a short row is its own stretch, and a long row that shares no word gives none', B2.b2RewriteStretch('أي جملة', 'نص قصير.') === 'نص قصير.' && B2.b2RewriteStretch('الزكاة في الحلي', long) === '');
    const user = B2.b2RewriteUser({ sentence: 'ذهب قوم إلى كذا [[2]].', source: 'كتاب', stretch: 'نص', collector: '' });
    ok('the call carries the held sentence without its numbers, the source and the stretch; a collector only when one is given', user.includes('ذهب قوم إلى كذا') && !user.includes('[[') && user.includes('Source: كتاب') && user.includes('Stretch:\nنص') && !user.includes('Collector:')
      && B2.b2RewriteUser({ sentence: 'x', source: 'y', stretch: 'z', collector: 'البخاري' }).includes('Collector: البخاري'));
    ok('the instruction says: only what the stretch says, its own subject, no hadith without a collector, an empty sentence when it cannot, JSON',
      ['ONLY what the stretch says', 'Open on its subject', 'Quote a hadith only if a line "Collector:" is given', 'give an empty one', '{"s":"<the sentence>"}'].every((piece) => B2.B2_REWRITE_SYSTEM.includes(piece)));
    ok('... and neither the instruction nor what is sent is handed the reader\'s question', !/question/iu.test(B2.B2_REWRITE_SYSTEM) && !/question/iu.test(String(B2.b2RewriteUser)) && !/\bquestion\b/u.test(String(BW.rewriteHeldSentence).split(')')[0]));
  }

  // 2. a held view on a pinned page
  {
    const f = fx('a-view-written-again');
    const off = await run(f, f.good, OFF);
    const good = await run(f, f.good, { BRAIND2_E1: 'on' });
    const bad = await run(f, f.bad);
    const none = await run(f, []);
    const raw = await run(f, [], {}, 'raw');
    const began = Date.now();
    const late = await run(f, f.good, { BRAIND2_R2F_MS: '80' }, 'late');
    const lateMs = Date.now() - began;
    ok('the seat is asked once for the held sentence, after the writer began', asked(good).length === 1 && good.calls.indexOf(asked(good)[0]) === good.calls.length - 1 && good.t.rewritesAsked === 1, JSON.stringify({ n: asked(good).length, t: good.t.rewritesAsked }));
    ok('... it is sent the held sentence and the stretch of the sentence\'s own pinned page, and no word of the question', (() => { const u = String(asked(good)[0].user || ''); return u.includes(f.heldPiece) && u.includes('ولا ينتقض الوضوء بمس المرأة ولو بشهوة') && u.includes('متن في فروع الحنفية') && !u.includes(f.q) && !u.includes('[['); })());
    // ORDER CURE R6 (CC6), cure E1: the page's card under the sentence is the place before E1 (pinned with BRAIND2_E1=off); with E1 on
    // the sentence names its page in its own line, and the card stands in the list after the last unit
    const goodBeforeE1 = await run(f, f.good, { BRAIND2_E1: 'off' });
    ok('a good sentence meets the checks and stands where the first stood, its page\'s card under it (E1 off)', prose(goodBeforeE1.run.text).includes(f.goodKept) && goodBeforeE1.run.text.indexOf(f.goodKept) < goodBeforeE1.run.text.indexOf('القول الثاني') && /بشهوة\.\n<book\b[^>]*>متن في فروع الحنفية<\/book>/u.test(goodBeforeE1.run.text), oneLine(prose(goodBeforeE1.run.text)).slice(0, 220));
    ok('E1: a good sentence meets the checks and stands where the first stood; it names its page, and the page\'s card stands in the list after the last unit',
      prose(good.run.text).includes(f.goodKept) && good.run.text.indexOf(f.goodKept) === goodBeforeE1.run.text.indexOf(f.goodKept) && good.run.text.includes('\u0628\u0634\u0647\u0648\u0629 \u2014 \u0645\u062a\u0646 \u0641\u064a \u0641\u0631\u0648\u0639 \u0627\u0644\u062d\u0646\u0641\u064a\u0629.')
      && f.kept.every((piece) => good.run.text.indexOf('>\u0645\u062a\u0646 \u0641\u064a \u0641\u0631\u0648\u0639 \u0627\u0644\u062d\u0646\u0641\u064a\u0629</book>') > good.run.text.indexOf(piece)), oneLine(good.run.text).slice(0, 400));
    ok('... the held sentence is not in the answer, nothing else moved, and the hold is given back', !prose(good.run.text).includes(f.heldPiece) && f.kept.every((piece) => prose(good.run.text).includes(piece)) && good.t.rewritesReleased === 1 && good.t.unitsHeld === off.t.unitsHeld - 1 && cards(good.run.text) === cards(off.run.text),
      JSON.stringify({ rel: good.t.rewritesReleased, held: [good.t.unitsHeld, off.t.unitsHeld], cards: [cards(good.run.text), cards(off.run.text)] }));
    ok('a sentence the checks hold again is not in the answer: the passage stands as before the rule', !prose(bad.run.text).includes('ذهب المالكية') && bad.run.text === off.run.text && bad.t.rewritesHeldAgain === 1 && bad.t.unitsHeld === off.t.unitsHeld, oneLine(prose(bad.run.text)).slice(0, 200));
    ok('an empty sentence, and a reply that is not the asked shape, leave the passage as before the rule', none.run.text === off.run.text && raw.run.text === off.run.text && none.t.unitsHeld === off.t.unitsHeld);
    ok('a late answer is not waited for: past the bound the passage stands, and the turn goes on', late.run.text === off.run.text && late.t.rewritesLate === 1 && lateMs < 2500, String(lateMs));
    ok('with the rule off: the seat is never asked, and the answer is the answer of the tree before the rule', asked(off).length === 0 && off.t.rewritesAsked === undefined && /القول الأول:\n<book\b/u.test(off.run.text));
    ok('the rule changes nothing the writer is sent, and no call before him', good.body === off.body && JSON.stringify(good.calls.filter((c) => !isRewrite(c)).map((c) => String(c.system) + String(c.user))) === JSON.stringify(off.calls.map((c) => String(c.system) + String(c.user))));
  }

  // 3. the shape of the 25: a paragraph held only with the unit before it, though it cites a pinned page of its own
  {
    const f = fx('proofs-that-leaned');
    const off = await run(f, f.good, OFF);
    const good = await run(f, f.good);
    const bad = await run(f, f.bad);
    ok('with the rule off the paragraph is held with its parent (the measured shape)', off.run.units.some((u) => u.statusReason === 'heldDependentOnHeld') && !prose(off.run.text).includes('استدل'), JSON.stringify(off.run.units.map((u) => u.statusReason || 'out')));
    ok('written again on its own subject it meets the checks on its own page and stands', prose(good.run.text).includes(f.goodKept) && !good.run.units.some((u) => u.statusReason === 'heldDependentOnHeld') && good.t.rewritesReleased === 1, oneLine(prose(good.run.text)).slice(0, 260));
    ok('... after its parent\'s passage and before the next view', good.run.text.indexOf(f.goodKept) > good.run.text.indexOf('<book') && good.run.text.indexOf(f.goodKept) < good.run.text.indexOf('القول الثاني'));
    ok('a sentence that leans again is held again: nothing of it is in the answer', !prose(bad.run.text).includes('واستدلوا') && bad.run.text === off.run.text);
    ok('... and what stands, stands, either way', [good, bad, off].every((r) => f.kept.every((piece) => prose(r.run.text).includes(piece))));
  }

  // 4. the bounds in a turn
  {
    const five = fx('five-held');
    const r = await run(five, []);
    ok('five sentences held on pinned pages: four are asked for, the fifth leaves its passage unasked', asked(r).length === 4 && r.t.rewritesAsked === 4 && r.run.units.filter((u) => u.status !== 'released').length === 5, JSON.stringify({ asked: asked(r).length, held: r.run.units.filter((u) => u.status !== 'released').length }));
    ok('... and every one of the five leaves its passage', cards(r.run.text) === 5, String(cards(r.run.text)));
    const head = FX.R2G_FIXTURES.find((f) => f.id === 'proofs-before-any-view');
    const h = await run(head, []);
    ok('a unit held before the answer\'s first text is never asked for', asked(h).every((c) => !String(c.user || '').includes('أدلتهم')) && asked(h).length <= 1, String(asked(h).length));
    ok('nothing leaves the machine', [r, h].every((x) => Number(x.run.net.fetch) === 0));
  }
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
    if (name === 'R2E' || name === 'R2G') {
      ok(name + ' requires literal on', B2.b2RuleOn(name, { ['BRAIND2_' + name]: 'on' }) &&
        [{}, ...['off', 'invalid', 'ON', ' on '].map(value => ({ ['BRAIND2_' + name]: value }))].every(env => !B2.b2RuleOn(name, env)));
      continue;
    }
    ok(name + ' is on by default, and off only by its own server setting BRAIND2_' + name + '=off',
      B2.b2RuleOn(name, {}) === true && B2.b2RuleOn(name, { ['BRAIND2_' + name]: 'off' }) === false && B2.b2RuleOn(name, { ['BRAIND2_' + name]: ' OFF ' }) === false
      && B2.b2RuleOn(name, { ['BRAIND2_' + name]: 'on' }) === true && B2.b2RuleOn(name, { BRAIND2_OTHER: 'off' }) === true
      && B2.b2RuleOn(name, { ['BRAIND_' + name]: 'off' }) === true);
  }
  ok('the round names no rule of batch 2 again, and batch 2\'s list is what it was', B2.B2R2_RULES.every((name) => !B2.B2_RULES.includes(name))
    && JSON.stringify(Object.keys(B2.b2Switches({}))) === JSON.stringify([...B2.B2_RULES]));
  ok('b2r2Switches gives every rule of the round its state', JSON.stringify(Object.keys(B2.b2r2Switches({}))) === JSON.stringify([...B2.B2R2_RULES])
    && Object.entries(B2.b2r2Switches({})).every(([name, on]) => on === (name !== 'R2E' && name !== 'R2G'))
    && B2.B2R2_RULES.every((name) => B2.b2r2Switches({ ['BRAIND2_' + name]: 'off' })[name] === false));
  // ORDER CC13, part P3: R2EW (what the writer is sent) is on by default; R2E (the hold at release) and R2G stay the round's two opt-in exceptions
  ok('the round\'s two opt-in exceptions are R2E and R2G: every other rule of the round, R2EW among them, is on at defaults',
    JSON.stringify(B2.B2R2_RULES.filter((name) => !B2.b2RuleOn(name, {}))) === JSON.stringify(['R2E', 'R2G']) && B2.B2R2_RULES.includes('R2EW') && B2.b2r2Switches({}).R2EW === true && B2.b2r2Switches({}).R2E === false);
  ok('R2EW, the six values: unset and on are on; off is off; invalid, ON and padded on behave as unset (on)',
    B2.b2RuleOn('R2EW', {}) === true && B2.b2RuleOn('R2EW', { BRAIND2_R2EW: 'on' }) === true && B2.b2RuleOn('R2EW', { BRAIND2_R2EW: 'off' }) === false
    && [{ BRAIND2_R2EW: 'invalid' }, { BRAIND2_R2EW: 'ON' }, { BRAIND2_R2EW: ' on ' }].every((env) => B2.b2RuleOn('R2EW', env) === true));
  ok('the two halves have each its own setting: R2E\'s value does not move R2EW, and R2EW\'s does not move R2E',
    B2.b2RuleOn('R2EW', { BRAIND2_R2E: 'off' }) === true && B2.b2RuleOn('R2EW', { BRAIND2_R2E: 'on', BRAIND2_R2EW: 'off' }) === false
    && B2.b2RuleOn('R2E', { BRAIND2_R2EW: 'on' }) === false && B2.b2RuleOn('R2E', { BRAIND2_R2EW: 'off', BRAIND2_R2E: 'on' }) === true);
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
