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
      && on.run.text === off.run.text.replace(KH, '').trimEnd(), oneLine(on.run.text).slice(-200));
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
    ok('a sentence that opens with the offer\'s form but carries a text\'s mark is not taken for the offer (judged as any unit, in its place)', on.run.text === off.run.text.replace(KH, '').trimEnd()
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
    ok(id + ': the released answer sets out two views -- the line is written, with the rule and without it', on.run.text.includes(KH) && on.run.text === off.run.text && on.run.text.trimEnd().endsWith(KH), oneLine(on.run.text).slice(-200));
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
    ok('...with the rule the line is not written, and the reviewer\'s word is logged as the reviewer gave it', !on.run.text.includes(KH) && on.t.khilafTrigger === off.t.khilafTrigger && on.run.text === off.run.text.replace(KH, '').trimEnd(), oneLine(on.run.text).slice(-200));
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
    count(turnFile, "const r2c = b2RuleOn('R2C', env);") === 1 && count(turnFile, "const lineWithheld = !r2c ? '' : mode === 'scholar' ? 'scholar tier' : reviewed.verdict.khilafTrigger && onlyNarrators() ?") === 1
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
    const on = await drive(f);
    const off = await drive(f, OFF);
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
    const on = await drive(f);
    const off = await drive(f, OFF);
    ok('a sentence citing a row outside the measure is not released and brings no card (with the rule off the row is the writer\'s and its card comes)',
      !on.run.text.includes('لم يملكها عند أبي حنيفة') && !on.run.text.includes('متن في فروع الحنفية') && off.run.text.includes('متن في فروع الحنفية'), oneLine(on.run.text).slice(0, 260));
  }
  // 5. the seat that says "no text was found for a school" reads every kept row, also one the measure did not give
  {
    const base = fx('every-row-whole');
    const f = { ...base, id: 'the-question-names-a-school-the-reading-missed', q: 'ما حكم إحياء الموات بغير إذن الإمام عند الحنفية؟' };
    const on = await drive(f);
    const off = await drive(f, OFF);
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
