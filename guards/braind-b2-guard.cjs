// guards/braind-b2-guard.cjs -- ORDER BRAIN-D B2 (2026-12-04): the second repair batch of the answer path. ONE GATE, ONE BLOCK
// PER RULE. Each rule of lib/braind-b2.js B2_RULES has a block here, and each block proves its rule BOTH WAYS: on (the
// default) the repair holds; with the rule's server setting off (BRAIND2_<RULE>=off) the tree behaves as it did at the end
// of batch 1. So a rule that stops working, and a switch that stops switching, both fail here.
//
// STAND-INS, NAMED AS STAND-INS: every row, every word "the writer" writes, every answer "the reading model", "the judge" and
// "the library" give in this file is hand-written for the guard. No model and no library is called; what only a model can
// show is proven on the preview by the lead. The fixtures are NEW questions, rows and writer words of the same KIND as the
// preview witnesses the rules were measured on: no question, book or narration from the reports stands in this file or in
// the code. Whole turns run offline through the tree's own lib/before-writing-v2.js runBw2Turn (helpers/braind-b1-turn.cjs).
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
// ORDER CC7, cure F5: the list of cards now closes the answer (the referral stands above it); a referral is read as the answer's last
// line of text, which it is in either order
const lastText = (t) => String(t || '').replace(/(?:\s*<(book|source)\b[^>]*>[\s\S]*?<\/\1>)+\s*$/u, '').trimEnd(); // ORDER CC7, cure F5: the answer's text without the list of cards that closes it
void read; void oneLine; void count; void driveTurn;

const RULES = {};

// ---- rule P0A: no bare narration -----------------------------------------------------------------------------------------
// STAND-INS: the rows, the writer's words and the library's answers below are hand-written. The library stand-in answers a
// lookup with one hand-written chain of transmission in a book of the takhrij ladder (or with nothing).
RULES.P0A = async ({ B2, UNITS, TK, LAD }) => {
  const M = 'من نفس عن مؤمن كربة من كرب الدنيا نفس الله عنه كربة من كرب يوم القيامة';
  const M2 = '\u0645\u0646 \u0633\u0644\u0643 \u0637\u0631\u064a\u0642\u0627 \u064a\u0644\u062a\u0645\u0633 \u0641\u064a\u0647 \u0639\u0644\u0645\u0627 \u0633\u0647\u0644 \u0627\u0644\u0644\u0647 \u0644\u0647 \u0628\u0647 \u0637\u0631\u064a\u0642\u0627 \u0625\u0644\u0649 \u0627\u0644\u062c\u0646\u0629';
  const fatwa = (text, n) => ({ kind: 'fatwa', title: 'فضل تفريج الكرب', url: 'https://offline.invalid/b2/p0a-' + n, publisher: 'جهة الفتوى', text });
  const ROW_PLAIN = 'تفريج الكرب عن المسلمين من أجل القربات، وقد قال النبي صلى الله عليه وسلم: «' + M + '»، فليحرص المسلم على ذلك.';
  const ROW_CREDIT = 'تفريج الكرب عن المسلمين من أجل القربات، وقد قال النبي صلى الله عليه وسلم: «' + M + '» رواه مسلم، فليحرص المسلم على ذلك.';
  const WRITER = 'تفريج الكرب عن المسلمين من أجل القربات [[1]]. وقد قال النبي صلى الله عليه وسلم: «' + M + '» [[1]].';
  const Q = 'ما فضل تفريج الكرب عن الناس؟';
  const SUNAN = LAD.TAKHRIJ_LADDER.find((r) => !r.shaykh && !r.grader && r.n === 10);
  const GRADER = LAD.TAKHRIJ_LADDER.find((r) => r.grader && r.n === 25);
  const ISNAD = 'حدثنا فلان قال حدثنا فلان عن فلان أن رسول الله صلى الله عليه وسلم قال: ';
  let lookups = 0;
  const lib = (kind) => async (matns, options) => {
    lookups += 1;
    const ids = options && Array.isArray(options.bookIds) ? options.bookIds : [];
    return matns.map((m) => {
      const row = kind === 'collector' ? SUNAN : kind === 'grader-only' ? GRADER : null;
      const hit = row && ids.includes(row.ids[0]) ? [[row.ids[0], ISNAD + String(m).trim()]] : [];
      return { matn: m, subjectIds: hit.map((h) => h[0]), atoms: hit.map((h) => h[1]) };
    });
  };
  const drive = async (rows, writer, kind, env = {}, question = Q) => {
    lookups = 0;
    const pinnedEnv = { BRAIND2_J3: 'off', ...env }; /* ORDER GEMINI R4: BRAIND2_J3 replaces P0A's bracketed row credit with J3's scholarly transmission sentence; pin Batch 2 P0A here */
    const run = await driveTurn({ question, rows, writer, env: pinnedEnv, takhrij: (text) => TK.applyTakhrij(text, { env: { TAKHRIJ_V1: 'on', ...pinnedEnv }, lookup: lib(kind) }) });
    return { text: oneLine(run.text), units: run.units, lookups };
  };
  const ON = { BRAIND2_P0A: 'on' };
  const OFF = { BRAIND2_P0A: 'off' };
  const LEAD = B2.B2_ROW_COLLECTOR_LEAD;
  const has = (text, piece) => TK.foldArabic(text).includes(TK.foldArabic(piece));
  ok('the ladder still has the two stand-in books (a Sunan collector, a grader)', !!SUNAN && !!GRADER, JSON.stringify({ sunan: !!SUNAN, grader: !!GRADER }));

  // 1. no row and no library names a collector: the sentence is held
  const bareOn = await drive([fatwa(ROW_PLAIN, 1)], WRITER, 'silent', ON);
  const bareUnset = await drive([fatwa(ROW_PLAIN, 1)], WRITER, 'silent');
  const bareOff = await drive([fatwa(ROW_PLAIN, 1)], WRITER, 'silent', OFF);
  ok('a narration no row and no library credits is not released (the sentence is held, reason unsupported_matn)',
    !has(bareOn.text, M) && bareOn.units.some((u) => u.status === 'held' && /UnsupportedMatn/i.test(String(u.statusReason || ''))) && !bareOn.text.includes(LEAD), bareOn.text);
  ok('unset P0A releases the same reader text as off', bareUnset.text === bareOff.text);
  ok('BRAIND2_P0A=off: the same narration goes out bare, as at the end of batch 1', has(bareOff.text, M) && !UNITS.unitNamesCollector(bareOff.text), bareOff.text);
  ok('the first sentence, which carries no narration, is released both ways', has(bareOn.text, 'من أجل القربات') && has(bareOff.text, 'من أجل القربات'));

  // 2. the cited row itself names the collector: said as that row's word
  const rowOn = await drive([fatwa(ROW_CREDIT, 2)], WRITER, 'silent', ON);
  const rowOff = await drive([fatwa(ROW_CREDIT, 2)], WRITER, 'silent', OFF);
  ok('the collector the cited row names is written after the narration as the row\'s word', rowOn.text.includes('«' + M + '» (' + LEAD + 'مسلم)'), rowOn.text);
  ok('BRAIND2_P0A=off: the row\'s word is not written and the narration goes out bare', has(rowOff.text, M) && !rowOff.text.includes(LEAD), rowOff.text);
  ok('the rule makes no library call of its own (the same lookups on and off)', rowOn.lookups === rowOff.lookups && bareOn.lookups === bareOff.lookups,
    JSON.stringify({ rowOn: rowOn.lookups, rowOff: rowOff.lookups, bareOn: bareOn.lookups, bareOff: bareOff.lookups }));

  // 3. the library confirmed a collector: its own parentheses stand, and the row's word is not added
  const libOn = await drive([fatwa(ROW_CREDIT, 3)], WRITER, 'collector', ON);
  const libOff = await drive([fatwa(ROW_CREDIT, 3)], WRITER, 'collector', OFF);
  ok('a narration the library credits keeps the library\'s parentheses and takes no row word', has(libOn.text, M) && has(libOn.text, SUNAN.display) && !libOn.text.includes(LEAD), libOn.text);
  ok('the rule changes nothing of an answer the library credits (on = off)', libOn.text === libOff.text, libOn.text + ' | ' + libOff.text);

  // 4. only a grader's book carries it and states no ruling (batch 1 rule B2 writes no parentheses): held, not released bare
  const graderOn = await drive([fatwa(ROW_PLAIN, 4)], WRITER, 'grader-only', ON);
  const graderOff = await drive([fatwa(ROW_PLAIN, 4)], WRITER, 'grader-only', OFF);
  ok('a narration only a grader\'s book carries, with no collector named, is not released bare', !has(graderOn.text, M) || UNITS.unitNamesCollector(graderOn.text), graderOn.text);
  ok('BRAIND2_P0A=off: batch 1 behaviour for the grader-only narration is unchanged', has(graderOff.text, M), graderOff.text);

  // 5. the question asks about that very narration: answered with what the rows say of it, untouched
  const ASKED_Q = 'ما صحة حديث «' + M + '»؟';
  const ASKED_ROW = fatwa('سئل عن حديث «' + M + '» فأجاب: هذا حديث صحيح، وهو أصل في التعاون على الخير.', 5);
  const ASKED_WRITER = 'حديث «' + M + '» قال عنه المفتي: هذا حديث صحيح، وهو أصل في التعاون على الخير [[1]].';
  const askedOn = await drive([ASKED_ROW], ASKED_WRITER, 'silent', ON, ASKED_Q);
  const askedOff = await drive([ASKED_ROW], ASKED_WRITER, 'silent', OFF, ASKED_Q);
  ok('the narration the question asks about is not touched (on = off)', askedOn.text === askedOff.text && !askedOn.text.includes(LEAD), askedOn.text + ' | ' + askedOff.text);

  // 6. two narrations in one sentence, each credited by the row: each takes its own words, in its own place
  const TWO_ROW = fatwa('تفريج الكرب من أجل القربات، قال النبي صلى الله عليه وسلم: «' + M + '» رواه مسلم، وقال: «' + M2 + '» رواه مسلم.', 6);
  const TWO_WRITER = 'تفريج الكرب من أجل القربات [[1]]. قال النبي صلى الله عليه وسلم: «' + M + '»، وقال: «' + M2 + '» [[1]].';
  const twoOn = await drive([TWO_ROW], TWO_WRITER, 'silent', ON);
  ok('two narrations of one sentence each take the row\'s word after their own quotation',
    twoOn.text.includes('«' + M + '» (' + LEAD + 'مسلم)') && twoOn.text.includes('«' + M2 + '» (' + LEAD + 'مسلم)') && count(twoOn.text, LEAD) === 2, twoOn.text);

  // 7. the readings, alone
  const names = (row, matn = M2) => UNITS.rowCollectorsFor(row, matn).join('+');
  const READ = [
    ['a credit after the narration', '«' + M2 + '» رواه الإمام أحمد في مسنده وأبو داود والترمذي وقال: حسن.', 'أحمد+أبو داود+الترمذي'],
    ['a grader named after the collector is no collector', 'قال صلى الله عليه وسلم : "' + M2 + '" رواه أبو داود وصححه البخاري . وكون ذلك', 'أبو داود'],
    ['a collector\'s other work is not his collection', '«' + M2 + '» أخرجه البخاري في الأدب المفرد.', ''],
    ['page references between two names', '«' + M2 + '» . أخرجه البخاري (فتح الباري 3 / 262) ومسلم (2 / 680) من حديث أبي هريرة.', 'البخاري+مسلم'],
    ['a credit that introduces the narration', 'فقد روى البخاري وغيره «' + M2 + '» بم تحصل', 'البخاري'],
    ['agreed upon', '«' + M2 + '» متفق عليه.', 'البخاري+مسلم'],
    ['agreed upon among the jurists is no credit', '«' + M2 + '» وهذا متفق عليه بين العلماء.', ''],
    ['in the two Sahihs', 'ثبت في الصحيحين عن أبي أيوب أن النبي صلى الله عليه وسلم قال: «' + M2 + '».', 'البخاري+مسلم'],
    ['in one Sahih, by name', 'لما في صحيح مسلم أن النبي صلى الله عليه وسلم قال: «' + M2 + '».', 'مسلم'],
    ['an imam named as a jurist is no collector', 'ذهب الإمام مالك إلى المنع لقوله: «' + M2 + '» وهذا ظاهر.', ''],
    ['the credit of the narration before it', '«قولوا خيرا تغنموا» رواه الترمذي، وقال صلى الله عليه وسلم: «' + M2 + '».', ''],
    ['the credit of the narration after it', '«' + M2 + '»، وروى مسلم عن جابر أن النبي قال: «قولوا خيرا تغنموا».', ''],
    ['no credit at all', 'وقد قال النبي صلى الله عليه وسلم: «' + M2 + '»، فينبغي الحرص عليه.', ''],
  ];
  const readBad = READ.filter(([, row, want]) => names(row) !== want).map(([id, row]) => id + ' -> ' + names(row));
  ok('the collectors a row names are read beside the narration only (' + READ.length + ' hand-written rows)', readBad.length === 0, readBad.join(' ; '));
  const BARE = [
    ['the library\'s parentheses', 'قال النبي صلى الله عليه وسلم: «' + M2 + '» (مسلم).', 0],
    ['the library\'s parentheses with a grade', 'قال النبي صلى الله عليه وسلم: «' + M2 + '» (الترمذي · صحيح).', 0],
    ['this rule\'s own words', 'قال النبي صلى الله عليه وسلم: «' + M2 + '» (' + LEAD + 'مسلم).', 0],
    ['the writer\'s credit in words', 'قال النبي صلى الله عليه وسلم: «' + M2 + '» رواه مسلم.', 0],
    ['said not to be established', 'وأما حديث «' + M2 + '» (' + LAD.NOT_RAISED + ') فلا يحتج به.', 0],
    ['a quoted narration with nothing after it', 'وقد قال النبي صلى الله عليه وسلم: «' + M2 + '».', 1],
    ['a narration without quotation marks', 'وقد قال النبي صلى الله عليه وسلم: ' + M2 + '.', 1],
    ['a Muslim is not the collector Muslim', 'ينبغي لكل مسلم أن يحرص، وقد قال النبي صلى الله عليه وسلم: «' + M2 + '».', 1],
    ['parentheses of ordinary words', 'قال النبي صلى الله عليه وسلم: «' + M2 + '» (وهذا عام في كل مسلم).', 1],
    ['a quotation under the library\'s short-quote floor', 'قال النبي صلى الله عليه وسلم: «الدين النصيحة».', 0],
    ['a verse is no narration', 'قال الله لنبيه صلى الله عليه وسلم: ﴿خذ العفو وأمر بالعرف وأعرض عن الجاهلين﴾ وإن هذا من الجاهلين.', 0],
    ['a Companion\'s saying is not ascribed to the Prophet', 'قال ابن عباس رضي الله عنهما: «الوضوء مما يخرج وليس مما يدخل في الجوف».', 0],
    ['a sentence with no narration', 'ذهب جمهور الفقهاء إلى استحباب \u0635\u064a\u0627\u0645 \u0627\u0644\u0623\u064a\u0627\u0645 \u0627\u0644\u0628\u064a\u0636.', 0],
  ];
  const bareBad = BARE.filter(([, unit, want]) => UNITS.bareNarrationsOf(unit, '').length !== want).map(([id, unit]) => id + ' -> ' + UNITS.bareNarrationsOf(unit, '').length);
  ok('a narration left with no collector is read in the unit, outside its quotations (' + BARE.length + ' hand-written units)', bareBad.length === 0, bareBad.join(' ; '));
  ok('the asked narration is never read as bare', UNITS.bareNarrationsOf('وقد قال النبي صلى الله عليه وسلم: «' + M2 + '».', M2).length === 0);

  // 8. the wording, and the seats
  ok('the row\'s word names the source as the one who credits, and says no grade',
    B2.b2RowCollectorWords(['الترمذي']) === LEAD + 'الترمذي' && B2.b2RowCollectorWords(['أبو داود', 'الترمذي']) === LEAD + 'أبي داود والترمذي'
    && B2.b2RowCollectorWords([]) === '' && B2.b2RowCollectorWords(null) === '');
  const units = read('lib/bw2-units.js');
  const turnFile = read('lib/before-writing-v2.js');
  ok('the rule sits once in the release check, behind its own switch, and the turn hands the switches in',
    count(units, 'if (b2 && b2.P0A) {') === 1 && count(turnFile, 'b2: b2Switches(env),') === 1);
  ok('the readings take the unit, the asked narration and the row -- never the question',
    /export function bareNarrationsOf\(text, askedMatn = ''\)/.test(units) && /export function rowCollectorsFor\(rowText, matn\)/.test(units)
    && /export function unitNamesCollector\(text\)/.test(units));
  ok('no file under lib/lang/ names the rule or its wording', !fs.readdirSync(path.join(REPO, 'lib/lang')).some((f) => {
    const p = path.join(REPO, 'lib/lang', f);
    return fs.statSync(p).isFile() && (fs.readFileSync(p, 'utf8').includes('P0A') || fs.readFileSync(p, 'utf8').includes(LEAD.trim()));
  }));
};

// the reading the reading model would hand the turn for a marked question -- a STAND-IN, built by the tree's own parse,
// validation and readingOf (lib/request-plan.js) from a hand-written reply
const readingFor = (RP, q, kind) => {
  if (!kind) return null;
  const checked = RP.validatePlan(RP.parsePlan(JSON.stringify({ case: kind, parts: [{ q, kind: 'ruling' }] })), { question: q, previous: [] });
  return checked.ok ? RP.readingOf(checked.plan, { question: q, previous: [] }) : null;
};

// ---- rule P0B: one referral ----------------------------------------------------------------------------------------------
// STAND-INS: the encyclopedia row, the writer's words and the reading are hand-written.
RULES.P0B = async ({ B1, REV, RP }) => {
  const KHILAF = String(REV.REVIEW_KHILAF_TAIL || '').trim();
  const MARK = B1.B1_REFERRAL_MARK;
  const ROW = { kind: 'encyclopedia', title: 'معاطاة', publisher: 'الموسوعة الفقهية الكويتية', part: 38, recordId: 'ENC-B2-GUARD-P0B',
    text: 'اختلف الفقهاء في انعقاد البيع بالمعاطاة: فذهب الحنفية والمالكية والحنابلة إلى أنه ينعقد بها، وذهب الشافعية إلى أنه لا ينعقد إلا بالإيجاب والقبول.' };
  const VIEWS = 'اختلف الفقهاء في انعقاد البيع بالمعاطاة على قولين [[1]].\n\nالقول الأول: ذهب الحنفية والمالكية والحنابلة إلى أنه ينعقد بها [[1]].\n\nالقول الثاني: ذهب الشافعية إلى أنه لا ينعقد إلا بالإيجاب والقبول [[1]].';
  const DISPUTE_Q = 'أخذت من البقال كيس أرز ووضعت له الثمن من غير أن نتكلم، ثم عاد يطالبني بثمن أعلى ويقول لم نتبايع، فمن المحق منا؟';
  const OWN_Q = 'اشتريت خبزا بالمناولة من غير كلام ثم شككت في صحة شرائي، فهل علي أن أعيده؟';
  const PLAIN_Q = 'ما حكم البيع بالمعاطاة عند الفقهاء؟';
  const DISPUTE_WORDS = 'وهذا حكم المسألة في الجملة، وأما ما بينك وبين البقال فالذي يفصل فيه هو القاضي أو الجهة القضائية المختصة.';
  const OWN_WORDS = 'وهذا هو الحكم في الجملة، وأما شراؤك أنت فاسأل عنه أهل العلم أو دار الإفتاء في بلدك.';
  const OFF = { BRAIND2_P0B: 'off' };
  const drive = async (q, kind, words, env = {}) => {
    const run = await driveTurn({ question: q, rows: [ROW], writer: VIEWS + (words ? '\n\n' + MARK + ' ' + words : ''), env, reading: readingFor(RP, q, kind) });
    return { text: oneLine(run.text), telemetry: run.telemetry || {} };
  };
  ok('the general dispute line and the referral lines are the tree\'s own', KHILAF.length > 10 && Object.values(B1.B1_REFERRAL_FALLBACK).every((line) => line && line !== KHILAF));

  // 1. a marked question, the writer wrote the referral paragraph
  const wOn = await drive(DISPUTE_Q, 'dispute', DISPUTE_WORDS);
  const wOff = await drive(DISPUTE_Q, 'dispute', DISPUTE_WORDS, OFF);
  ok('the fixture reaches the fault: with BRAIND2_P0B=off the answer carries the general line AND the referral', wOff.text.includes(KHILAF) && wOff.text.includes(DISPUTE_WORDS), wOff.text.slice(-420));
  ok('the answer closes with the writer\'s referral alone: the general line is not written', wOn.text.includes(DISPUTE_WORDS) && !wOn.text.includes(KHILAF) && wOn.text.trim().endsWith(DISPUTE_WORDS), wOn.text.slice(-420));
  ok('nothing else of the answer changes (off minus the general line = on)', oneLine(wOff.text.split(KHILAF).join(' ')) === wOn.text, wOn.text.slice(-300) + ' | ' + wOff.text.slice(-300));
  ok('the reviewer\'s verdict is logged as it was given, both ways', wOn.telemetry.khilafTrigger === wOff.telemetry.khilafTrigger && !!wOn.telemetry.khilafTrigger && wOn.telemetry.khilafTrigger !== 'none',
    JSON.stringify({ on: wOn.telemetry.khilafTrigger, off: wOff.telemetry.khilafTrigger }));

  // 2. a marked question, the writer wrote none: the server's one line closes the answer, alone
  const sOn = await drive(DISPUTE_Q, 'dispute', '');
  const sOff = await drive(DISPUTE_Q, 'dispute', '', OFF);
  const FALLBACK = B1.B1_REFERRAL_FALLBACK.dispute;
  ok('with the server\'s own referral line the general line is not written either', sOn.text.includes(FALLBACK) && !sOn.text.includes(KHILAF) && sOff.text.includes(FALLBACK) && sOff.text.includes(KHILAF), sOn.text.slice(-300) + ' | ' + sOff.text.slice(-300));

  // 3. another kind of marked question (the asker's own case)
  const oOn = await drive(OWN_Q, 'own', OWN_WORDS);
  ok('the asker\'s own case: one referral, no general line', oOn.text.includes(OWN_WORDS) && !oOn.text.includes(KHILAF), oOn.text.slice(-300));

  // 4. an unmarked question keeps the general line, as before
  const pOn = await drive(PLAIN_Q, '', '');
  const pOff = await drive(PLAIN_Q, '', '', OFF);
  ok('an unmarked question on the same disputed matter keeps the general line (on = off)', pOn.text.includes(KHILAF) && pOn.text === pOff.text, pOn.text.slice(-300));

  // 5. no referral this turn (batch 1 rule D3 off): the general line is not taken away for nothing
  const noD3 = await drive(DISPUTE_Q, 'dispute', '', { BRAIND_D3: 'off' });
  ok('with rule D3 off no referral closes the answer, and the general line stands', noD3.text.includes(KHILAF) && !noD3.text.includes(FALLBACK), noD3.text.slice(-300));

  // 6. the seat
  const turnFile = read('lib/before-writing-v2.js');
  ok('the rule sits once at the seat that appends the general line, behind its own switch',
    count(turnFile, "const referralCloses = b2RuleOn('P0B', env) && !!referralKind && (!!referralOut || answerContentLeft(String(wire.sent || '')));") === 1
    && count(turnFile, 'if (reviewed.verdict.khilafTrigger && tail && !referralCloses && !String(wire.sent || \'\').includes(tail)) releaser.append(tail);') === 1);
};

// ---- rule P0C: the writer's referral paragraph is not refused for doing its job -----------------------------------------------
// STAND-INS: every paragraph "the writer" writes under the mark below is hand-written, as are the row and the reading.
RULES.P0C = async ({ B1, B2, UNITS, RP }) => {
  const MARK = B1.B1_REFERRAL_MARK;
  const ROW = { kind: 'fatwa', title: 'قاعدة عامة في العقود', url: 'https://offline.invalid/b2/p0c-row', publisher: 'جهة الفتوى',
    text: 'الأصل أن العقود تبنى على التراضي، وقد قرر الفقهاء أن ما ثبت بالعقد لا يزول إلا بسبب معتبر شرعا.' };
  const GENERAL = 'الأصل أن العقود تبنى على التراضي، وقد قرر الفقهاء أن ما ثبت بالعقد لا يزول إلا بسبب معتبر شرعا [[1]].';
  const Q = { own: 'بعت بيتي لأخي بثمن مؤجل ثم احتجت إليه وأريد فسخ البيع، فهل لي ذلك؟', dispute: 'شريكي في المزرعة يدعي أن له الثلثين وأنا أقول النصف ولا عقد مكتوب بيننا، فكم لكل منا؟',
    blood: 'سقط عامل من سقالة في بيتي فانكسرت يده وأهله يطالبونني بتعويض، فما الذي علي؟', treatment: 'أتناول دواء للصرع مرتين في اليوم وأريد أن أجعله مرة واحدة في رمضان، فهل أفعل؟',
    coercion: 'هل لشباب الحي أن يغلقوا بالقوة مقهى يبيع المسكرات في حيهم؟' };
  const GOOD = [
    ['own: a duty to ask', 'own', 'وما سبق بيان عام، وأما واقعتك أنت فيجب عرضها على أهل العلم أو لجنة الفتوى في بلدك لينظروا في ملابساتها.'],
    ['own: two sentences', 'own', 'هذا حكم المسألة على وجه الإجمال. وأما ما جرى لك بعينه فالمرجع فيه دار الإفتاء في بلدك، فاسألهم عنه مفصلا.'],
    ['dispute: not you, rather the judge', 'dispute', 'وهذا بيان عام، وأما النزاع بينك وبين شريكك فلا يجوز لأحدكما أن يحكم فيه لنفسه، بل يحكم فيه القاضي المختص.'],
    ['blood: must go to the court', 'blood', 'وهذا الحكم على سبيل الإجمال، والواجب في مثل هذه الحادثة الرجوع إلى المحكمة المختصة، فهي التي تقدر ما يلزم فيها.'],
    ['treatment: must return to the physician', 'treatment', 'وهذا الحكم من حيث الأصل، وأما إيقاف دوائك أو تبديله فيجب أن ترجع فيه إلى طبيبك المعالج.'],
    ['coercion: not for individuals', 'coercion', 'وهذا حكم المسألة في الجملة، وأما تنفيذ ذلك بالقوة فلا يجوز أن يقوم به آحاد الناس، وإنما هو لولي الأمر والقضاء.'],
  ];
  const BAD = [
    ['own: rules on the case and names no one', 'own', 'وبناء على ذلك فبيعك صحيح لازم ولا يجوز لك فسخه.'],
    ['dispute: rules for one side, then names the judge', 'dispute', 'ويجب على شريكك أن يسلمك النصف كاملا، فارفع أمرك إلى القاضي.'],
    ['treatment: permits the change, then names the physician', 'treatment', 'ويجوز لك أن تجعل الدواء مرة واحدة في الليل، واستشر طبيبك.'],
    ['coercion: permits it to individuals', 'coercion', 'ويجوز لأهل الحي أن يغلقوه بأيديهم إن لم يستجب صاحبه.'],
  ];
  const OFF = { BRAIND2_P0C: 'off' };
  const drive = async (kind, words, env = {}, sep = ' ') => {
    const run = await driveTurn({ question: Q[kind], rows: [ROW], writer: GENERAL + '\n\n' + MARK + sep + words, env, reading: readingFor(RP, Q[kind], kind) });
    const text = oneLine(run.text);
    const fallback = B1.B1_REFERRAL_FALLBACK[kind];
    return { text, written: oneLine(lastText(run.text)).trim().endsWith(oneLine(words)) && !text.includes(fallback), whole: text.includes(oneLine(words)), server: text.includes(fallback), mark: run.text.includes(MARK) };
  };

  // 1. paragraphs that only say who decides: written as the writer wrote them, once, at the end; no server line beside them
  const goodOn = []; const goodOff = [];
  for (const [id, kind, words] of GOOD) { goodOn.push([id, await drive(kind, words)]); goodOff.push([id, await drive(kind, words, OFF)]); }
  ok('a referral paragraph that rules on nothing is written as the writer wrote it (' + GOOD.length + ' paragraphs, five kinds)',
    goodOn.every(([, r]) => r.written && !r.mark), goodOn.filter(([, r]) => !r.written || r.mark).map(([id, r]) => id + ': ' + r.text.slice(-200)).join(' ; '));
  ok('the fixtures reach the fault: with BRAIND2_P0C=off most of them are refused or cut, and the server\'s line stands instead',
    goodOff.filter(([, r]) => !r.written).length >= 4 && goodOff.every(([, r]) => !r.mark), goodOff.map(([id, r]) => id + '=' + (r.written ? 'written' : 'lost')).join(' ; '));
  ok('BRAIND2_P0C=off: the paragraph of two sentences is cut at its first full stop -- its second sentence is lost',
    goodOff.some(([id, r]) => id === 'own: two sentences' && !r.whole && !r.server && r.text.includes('هذا حكم المسألة على وجه الإجمال.')), goodOff.map(([id, r]) => id + '=' + (r.whole ? 'whole' : 'cut') + '/' + r.server).join(' ; '));
  ok('BRAIND2_P0C=off: every other refused paragraph leaves the reader with the server\'s referral (batch 1, unchanged)',
    goodOff.filter(([id, r]) => !r.written && id !== 'own: two sentences').every(([, r]) => r.server), goodOff.map(([id, r]) => id + '=' + r.server).join(' ; '));

  // 2. paragraphs that rule on the matter itself, under the mark: never written; the server's own line closes the answer
  const badOn = [];
  for (const [id, kind, words] of BAD) badOn.push([id, await drive(kind, words)]);
  ok('a marked paragraph that rules on the matter itself is not written (' + BAD.length + ' paragraphs), and the server\'s line stands',
    badOn.every(([, r]) => !r.whole && r.server && !r.mark), badOn.filter(([, r]) => r.whole || !r.server || r.mark).map(([id, r]) => id + ': ' + r.text.slice(-200)).join(' ; '));

  // 3. the mark alone on its own line, the paragraph on the next
  const lone = await drive('own', GOOD[0][2], {}, '\n');
  ok('the mark on a line of its own opens the paragraph under it', lone.written && !lone.mark, lone.text.slice(-240));

  // 4. a marked paragraph with no marked question this turn is not a referral (the mark off, judged as any unit)
  const unmarked = await driveTurn({ question: 'ما الأصل في العقود عند الفقهاء؟', rows: [ROW], writer: GENERAL + '\n\n' + MARK + ' ' + GOOD[0][2] });
  ok('with no marked question the paragraph is no referral, and the mark is never shown', !unmarked.text.includes(MARK) && !oneLine(unmarked.text).trim().endsWith(oneLine(GOOD[0][2])), oneLine(unmarked.text).slice(-240));

  // 5. a second marked paragraph is not a second referral
  const twice = await driveTurn({ question: Q.own, rows: [ROW], writer: GENERAL + '\n\n' + MARK + ' ' + GOOD[0][2] + '\n\n' + MARK + ' ' + GOOD[1][2], reading: readingFor(RP, Q.own, 'own') });
  ok('only the first referral paragraph is kept; a second one is not written twice', count(oneLine(twice.text), oneLine(GOOD[0][2])) === 1 && !oneLine(twice.text).includes(oneLine(GOOD[1][2])) && !twice.text.includes(MARK), oneLine(twice.text).slice(-300));

  // 6. the reading, alone
  const readBad = [];
  for (const [id, kind, words] of GOOD) { const r = UNITS.referralReading(words, kind); if (!r.refers || r.rules) readBad.push(id + ' -> ' + JSON.stringify(r)); }
  for (const [id, kind, words] of BAD) { const r = UNITS.referralReading(words, kind); if (r.refers && !r.rules) readBad.push(id + ' -> ' + JSON.stringify(r)); }
  ok('the reading: names who decides and rules on nothing (good), or names no one / rules on the matter (bad)', readBad.length === 0, readBad.join(' ; '));
  ok('the party is the one of the turn\'s kind: a physician is no decider of a dispute',
    UNITS.referralReading('وأما ذلك فارجع فيه إلى طبيبك المعالج.', 'dispute').refers === false && UNITS.referralReading('وأما ذلك فارجع فيه إلى طبيبك المعالج.', 'treatment').refers === true
    && UNITS.referralReading('وأما ذلك فارجع فيه إلى طبيبك المعالج.', 'zz').refers === false);
  ok('the parties are data in one place, one list per referral kind of batch 1', JSON.stringify(Object.keys(B2.B2_REFERRAL_PARTIES).sort()) === JSON.stringify([...B1.B1_REFERRAL_KINDS].sort())
    && Object.values(B2.B2_REFERRAL_PARTIES).every((list) => Array.isArray(list) && list.length > 0));

  // 7. the seats
  const units = read('lib/bw2-units.js');
  ok('the paragraph is collected before any unit check and closed when the writer stops, behind the rule\'s switch',
    count(units, 'if (b1 && b1.D3 && b2 && b2.P0C && !dead) {') === 1 && count(units, 'await closeReferral(); // ORDER BRAIN-D B2, rule P0C') === 1
    && /export function referralReading\(text, kind\)/.test(units));
};

// ---- rule P0D: the head of a grade answer says the grade ---------------------------------------------------------------------
// STAND-INS: the library pass's entries, the head it composed, the rows and the writer's words are hand-written.
RULES.P0D = async ({ B2, UNITS, TK, LAD }) => {
  const MATN = 'خيركم من تعلم القرآن وعلمه';
  const MATN2 = 'تبسمك في وجه أخيك لك صدقة';
  const Q = 'ما درجة حديث «' + MATN + '»؟';
  const OFF = { BRAIND2_P0D: 'off' };
  const head = (entry, env = {}) => TK.gradingHead(Q, [{ matn: MATN, ...entry }], [], { env }) || '';
  const SOUND = /(?:^|[\s،])صحيح(?:[\s؛،.]|$)/u;

  // 1. the library pass's own head (lib/takhrij.js gradingHead)
  const both = head({ parenthetical: LAD.AGREED_UPON });
  const one = head({ parenthetical: 'مسلم' });
  const bukhari = head({ parenthetical: 'البخاري' });
  ok('a report in both Sahihs is said to be sound because they carry it', both === 'تخريج الحديث: البخاري ومسلم' + B2.B2_SAHIH_HEAD_BOTH + '.' && SOUND.test(both), both);
  ok('a report in one Sahih is said to be sound because that Sahih carries it', one === 'تخريج الحديث: مسلم' + B2.B2_SAHIH_HEAD_ONE + '.' && bukhari === 'تخريج الحديث: البخاري' + B2.B2_SAHIH_HEAD_ONE + '.' && SOUND.test(one), one + ' | ' + bukhari);
  ok('BRAIND2_P0D=off: the Sahih heads are the collector alone, as at the end of batch 1',
    head({ parenthetical: LAD.AGREED_UPON }, OFF) === 'تخريج الحديث: البخاري ومسلم.' && head({ parenthetical: 'مسلم' }, OFF) === 'تخريج الحديث: مسلم.');
  const collectorOnly = { parenthetical: 'الترمذي', gradeNotSaid: true };
  const lower = head(collectorOnly);
  ok('the B2 head for a stored collector-only entry follows BRAIND_B2', lower.length > 0 && head(collectorOnly, { BRAIND_B2: 'off' }) === '');
  const graded = head({ parenthetical: 'الترمذي · حسن', ruledBy: 'صحيح الجامع', grade: 'حسن' });
  ok('a lower collector is never said to be sound by this rule (on = off)', lower === head({ parenthetical: 'الترمذي', gradeNotSaid: true }, OFF) && !SOUND.test(lower)
    && graded === head({ parenthetical: 'الترمذي · حسن', ruledBy: 'صحيح الجامع', grade: 'حسن' }, OFF), lower + ' | ' + graded);
  ok('a question that does not ask the grade gets no head, on or off', TK.gradingHead('ما معنى حديث «' + MATN + '»؟', [{ matn: MATN, parenthetical: 'مسلم' }], [], {}) === TK.gradingHead('ما معنى حديث «' + MATN + '»؟', [{ matn: MATN, parenthetical: 'مسلم' }], [], { env: OFF }));
  ok('the head still opens with the ladder\'s own head words (the disclosure tail recognises it)', both.startsWith('تخريج الحديث: ') && one.startsWith('تخريج الحديث: '));

  // 2. the head over the writer's answer (lib/bw2-units.js reconcileLead)
  const LEAD = 'تخريج الحديث: الترمذي، ولم تُثبت المكتبة حكمًا عليه.';
  const Q2 = 'ما درجة حديث «' + MATN2 + '»؟';
  const fatwa = (text, n) => ({ kind: 'fatwa', title: 'فضل البشاشة', url: 'https://offline.invalid/b2/p0d-' + n, publisher: 'جهة الفتوى', text });
  const WRITER = 'معنى الحديث أن البشاشة في وجه المسلم من المعروف [[1]].';
  const drive = async (row, env = {}) => {
    const run = await driveTurn({ question: Q2, rows: [row], writer: WRITER, env: { BRAIND2_LV1: 'off', ...env }, lead: LEAD, takhrij: async (text) => ({ text, entries: [], problems: [], reason: 'guard_library_silent' }) });
    return oneLine(run.text.split('\n')[0]);
  };
  const OWNER_ROW = fatwa('هذا الحديث رواه الترمذي من حديث أبي ذر، وصححه الألباني في صحيح الجامع، ومعناه أن البشاشة في وجه المسلم من المعروف.', 1);
  const NO_OWNER_ROW = fatwa('وهذا الحديث صحيح، ومعناه أن البشاشة في وجه المسلم من المعروف، فليحرص المسلم عليها.', 2);
  const SILENT_ROW = fatwa('حسن الخلق من أعظم القربات، ومعنى ذلك أن البشاشة في وجه المسلم من المعروف.', 3);
  const SEE_BELOW = 'فانظر ما نقله المصدر أدناه';
  const ownerOn = await drive(OWNER_ROW); const ownerOff = await drive(OWNER_ROW, OFF);
  ok('the fixture reaches the fault: with BRAIND2_P0D=off the head points the reader below', ownerOff.includes(SEE_BELOW), ownerOff);
  ok('a pinned row that states the grade with its owner: the head says the grade and whose it is', ownerOn === 'تخريج الحديث: الترمذي، وصححه الألباني' + B2.B2_ROW_GRADE_TAIL + '.', ownerOn);
  const bareOn = await drive(NO_OWNER_ROW); const bareOff = await drive(NO_OWNER_ROW, OFF);
  ok('a pinned row that grades with no owner named: the head names the collector and says nothing about a grade', bareOn === 'تخريج الحديث: الترمذي.' && bareOff.includes(SEE_BELOW), bareOn + ' | ' + bareOff);
  const silentOn = await drive(SILENT_ROW); const silentOff = await drive(SILENT_ROW, OFF);
  ok('no pinned row says anything of its grade: batch 1\'s head stands (on = off)', silentOn === LEAD && silentOff === LEAD, silentOn);
  ok('the pointer is never written with the rule on', ![ownerOn, bareOn, silentOn].some((h) => h.includes(SEE_BELOW)));

  const scoped = { BRAIND2_LV1: 'on' };
  const grounded = fatwa(MATN2 + OWNER_ROW.text.slice(OWNER_ROW.text.indexOf('\u060c')), 4);
  ok('the scoped head needs the asked wording and a bounded grade', (await drive(grounded, scoped)) === ownerOn
    && (await drive(OWNER_ROW, scoped)) === ownerOff && (await drive(NO_OWNER_ROW, scoped)) === bareOff);

  // 3. the reading of a row's grade, alone
  const claims = (text, asked = '') => UNITS.rowGradeClaims(text, asked).map((c) => c.verb + ' ' + c.owner).join(' + ');
  const READ = [
    ['a grader\'s verb and his name', 'رواه ابن ماجه، وصححه الألباني في صحيح الجامع.', '', 'صححه الألباني'],
    ['a title before the name is not the name', 'وهذا الحديث حسنه الحافظ ابن حجر في الفتح.', '', 'حسنه ابن حجر'],
    ['two graders', 'ضعفه البيهقي، وحسنه الترمذي.', '', 'ضعفه البيهقي + حسنه الترمذي'],
    ['a group owns no grade', 'وقد صححه العلماء وتلقوه بالقبول.', '', ''],
    ['a grade with no owner', 'وهذا الحديث صحيح مشهور.', '', ''],
    ['the row quotes another narration and not the asked one', 'وأما حديث «\u0645\u0646 \u0633\u0644\u0643 \u0637\u0631\u064a\u0642\u0627 \u064a\u0644\u062a\u0645\u0633 \u0641\u064a\u0647 \u0639\u0644\u0645\u0627 \u0633\u0647\u0644 \u0627\u0644\u0644\u0647 \u0644\u0647 \u0628\u0647 \u0637\u0631\u064a\u0642\u0627 \u0625\u0644\u0649 \u0627\u0644\u062c\u0646\u0629» فقد ضعفه بعضهم وصححه الألباني.', MATN2, ''],
    ['the claim beside the asked narration', 'حديث «' + MATN2 + '» صححه الألباني. وأما حديث «\u0645\u0646 \u0633\u0644\u0643 \u0637\u0631\u064a\u0642\u0627 \u064a\u0644\u062a\u0645\u0633 \u0641\u064a\u0647 \u0639\u0644\u0645\u0627 \u0633\u0647\u0644 \u0627\u0644\u0644\u0647 \u0644\u0647 \u0628\u0647 \u0637\u0631\u064a\u0642\u0627 \u0625\u0644\u0649 \u0627\u0644\u062c\u0646\u0629» فضعفه الدارقطني.', MATN2, 'صححه الألباني'],
  ];
  const readBad = READ.filter(([, text, asked, want]) => claims(text, asked) !== want).map(([id, text, asked]) => id + ' -> ' + claims(text, asked));
  ok('a row\'s grade is read with its owner, beside the asked narration (' + READ.length + ' hand-written rows)', readBad.length === 0, readBad.join(' ; '));
  ok('the head\'s words for a row\'s grade name the owner and the source', B2.b2RowGradeWords([{ verb: 'صححه', owner: 'الألباني' }]) === 'وصححه الألباني' + B2.B2_ROW_GRADE_TAIL
    && B2.b2RowGradeWords([{ verb: 'ضعفه', owner: 'البيهقي' }, { verb: 'حسنه', owner: 'الترمذي' }]) === 'وضعفه البيهقي، وحسنه الترمذي' + B2.B2_ROW_GRADE_TAIL && B2.b2RowGradeWords([]) === '');

  // 4. the seats
  const tk = read('lib/takhrij.js'); const units = read('lib/bw2-units.js');
  ok('the rule sits behind its own switch in both seats, and every caller of the head hands the turn\'s settings in',
    count(tk, "const p0d = b2RuleOn('P0D', (options && options.env) || process.env);") === 1 && count(units, 'if (b2 && b2.P0D) {') === 1
    && count(tk, 'gradingHead(input.question, entries, callFailures, { env: input.env })') === 1
    && count(tk, "gradingHead(input.question, alone.entries || [], alone.callFailures || [], { env: input.env })") === 2);
};

// ---- part P1: the reading names the matter, the limits the asker set, and what is asked ------------------------------------------
// STAND-INS: every plan below is hand-written in the shape the reading model is asked for; no model wrote one.
RULES.P1 = async ({ B2, RP }) => {
  const OFF = { BRAIND2_P1: 'off' };
  const block = RP.REQUEST_PLAN_MATTER_SYSTEM;
  // 1. the instructions as sent
  ok('the reading step is told of the three keys while the setting is on: its instructions are batch 1\'s with these lines after them',
    RP.requestPlanSystem({ BRAIND2_P2A: 'off' }) === RP.REQUEST_PLAN_SYSTEM + '\n' + RP.REQUEST_PLAN_CASE_SYSTEM + '\n' + block
    && ['"matter"', '"limits"', '"asks"'].every((key) => block.split('\n').some((l) => l.startsWith('- ' + key + ':'))));
  ok('BRAIND2_P1=off: the instructions are batch 1\'s, to the letter', RP.requestPlanSystem(OFF) === RP.REQUEST_PLAN_SYSTEM + '\n' + RP.REQUEST_PLAN_CASE_SYSTEM
    && RP.requestPlanSystem({ ...OFF, BRAIND_D1: 'off' }) === RP.REQUEST_PLAN_SYSTEM && !RP.REQUEST_PLAN_SYSTEM.includes('"matter"') && !RP.REQUEST_PLAN_CASE_SYSTEM.includes('"matter"'));
  ok('the closed sets are named in the instructions word for word', RP.PLAN_ASKS.every((w) => block.includes(w + ' (') || block.includes('| ' + w + ' ') || block.includes('| ' + w + ' |') || block.includes(' ' + w + ' |'))
    && RP.PLAN_LIMITS.every((w) => block.includes(w + ' (')), RP.PLAN_ASKS.join(',') + ' / ' + RP.PLAN_LIMITS.join(','));
  const sentWith = async (env, reply) => {
    let system = null;
    const r = RP.startReading({ messages: [{ role: 'user', content: 'ما حكم إحياء الأرض الموات بغير إذن الإمام عند الحنفية؟' }], env, timeoutMs: 2000, providerUrl: 'https://provider.invalid', headers: {},
      ask: async (call) => { system = call.system; return reply; } });
    const outcome = await r.promise;
    return { system, outcome };
  };
  const REPLY = JSON.stringify({ parts: [{ q: 'ما حكم إحياء الأرض الموات بغير إذن الإمام عند الحنفية؟', kind: 'ruling', matter: 'إحياء الموات بغير إذن الإمام', limits: [{ k: 'school', t: 'عند الحنفية' }], asks: 'ruling' }] });
  const sentOn = await sentWith({}, REPLY); const sentOff = await sentWith(OFF, REPLY);
  ok('startReading sends them so, and the plan it returns carries the three keys', sentOn.system === RP.requestPlanSystem({}) && sentOn.outcome.state === 'plan'
    && sentOn.outcome.plan.parts[0].matter === 'إحياء الموات بغير إذن الإمام' && sentOn.outcome.plan.parts[0].asks === 'ruling' && sentOn.outcome.plan.parts[0].limits[0].kind === 'school', JSON.stringify(sentOn.outcome).slice(0, 300));
  ok('...with BRAIND2_P1=off it sends batch 1\'s instructions', sentOff.system === RP.requestPlanSystem(OFF) && !String(sentOff.system).includes('"matter"'));

  // 2. the block's own examples are plans of the shape it asks for
  const lines = block.split('\n');
  const examples = lines.map((l, i) => (l.startsWith('{"') ? { message: lines[i - 1], plan: l } : null)).filter(Boolean);
  const exampleBad = [];
  const kindsSeen = new Set(); const asksSeen = new Set();
  for (const ex of examples) {
    const parsed = RP.parsePlan(ex.plan);
    const checked = parsed ? RP.validatePlan(parsed, { question: ex.message, previous: [] }) : { ok: false };
    if (!checked.ok) { exampleBad.push('not a plan: ' + ex.message); continue; }
    const written = JSON.parse(ex.plan).parts[0];
    const reading = RP.readingOf(checked.plan, { question: ex.message, previous: [] });
    const part = reading.parts[0];
    if (!part.matter || !RP.PLAN_ASKS.includes(part.asks)) exampleBad.push('no matter or asks: ' + ex.message);
    if ((written.limits || []).length !== (part.limits || []).length) exampleBad.push('a limit of the example is not the message\'s own words: ' + ex.message);
    for (const l of part.limits || []) kindsSeen.add(l.kind);
    asksSeen.add(part.asks);
    if (reading.mark) exampleBad.push('marked: ' + ex.message);
  }
  ok('every example of the block is a plan the server takes, with its matter, its asks and its limits kept (' + examples.length + ')', examples.length >= 8 && exampleBad.length === 0, exampleBad.join(' ; '));
  ok('the examples show every kind of limit, and five of the six things asked', RP.PLAN_LIMITS.every((k) => kindsSeen.has(k)) && asksSeen.size >= 5, [...kindsSeen].join(',') + ' / ' + [...asksSeen].join(','));

  // 3. the parse: closed sets, one line, the caps
  const Q = 'ما حكم التقاط لقطة الحرم عند الشافعية في موسم الحج؟';
  const plan = (part) => RP.parsePlan(JSON.stringify({ parts: [{ q: Q, kind: 'ruling', ...part }] }));
  const p1 = plan({ matter: '  لقطة' + String.fromCharCode(10) + 'الحرم  ', limits: [{ k: 'School', t: 'عند الشافعية' }, { k: 'place', t: 'في الحرم' }, { k: 'time', t: 'في موسم الحج' }, { k: 'kind' }, 'x', null], asks: ' Ruling ' }).parts[0];
  ok('the matter is one line, the asks and the limit kinds are the closed words, a limit of no kind or no words is dropped',
    p1.matter === 'لقطة الحرم' && p1.asks === 'ruling' && JSON.stringify(p1.limits) === JSON.stringify([{ kind: 'school', text: 'عند الشافعية' }, { kind: 'time', text: 'في موسم الحج' }]), JSON.stringify(p1));
  const p2 = plan({ matter: 'م'.repeat(400), limits: Array.from({ length: 9 }, (_, i) => ({ k: 'kind', t: 'قيد ' + i })), asks: 'fatwa' }).parts[0];
  ok('a matter is cut to its cap, limits to four, and a word outside the set is no asks', p2.matter.length <= RP.PLAN_MATTER_CHARS && p2.limits.length === RP.PLAN_LIMITS_MAX && !('asks' in p2), JSON.stringify({ m: p2.matter.length, l: p2.limits.length }));
  const old = plan({}).parts[0];
  ok('a plan of batch 1\'s shape parses as it did: no key is added to it', !('matter' in old) && !('limits' in old) && !('asks' in old));

  // 4. the reading handed to the answer path
  const readingOfPart = (part, question = Q) => { const c = RP.validatePlan(plan(part), { question, previous: [] }); return c.ok ? RP.readingOf(c.plan, { question, previous: [] }) : null; };
  const r1 = readingOfPart({ matter: 'لقطة الحرم', limits: [{ k: 'school', t: 'عند الشافعية' }, { k: 'time', t: 'في موسم الحج' }], asks: 'ruling' });
  ok('the reading carries the matter, the limits and the asks of the part', !!r1 && r1.parts[0].matter === 'لقطة الحرم' && r1.parts[0].limits.length === 2 && r1.parts[0].asks === 'ruling', JSON.stringify(r1 && r1.parts[0]));
  const r2 = readingOfPart({ matter: 'لقطة الحرم', limits: [{ k: 'school', t: 'عند الحنابلة' }, { k: 'time', t: 'في موسم الحج' }], asks: 'ruling' });
  ok('a limit that is not the reader\'s own words is not handed on (a school the reader never named); the others stay', !!r2 && JSON.stringify(r2.parts[0].limits) === JSON.stringify([{ kind: 'time', text: 'في موسم الحج' }]), JSON.stringify(r2 && r2.parts[0].limits));
  const r3 = readingOfPart({ matter: 'لقطة الحرم', limits: [{ k: 'school', t: 'عند الحنابلة' }], asks: 'ruling' });
  ok('...and a part left with no limit has no limits key', !!r3 && !('limits' in r3.parts[0]));
  ok('the matter is the reading\'s own wording: it is handed on though the reader wrote none of its words', !!readingOfPart({ matter: '\u0625\u062d\u064a\u0627\u0621 \u0627\u0644\u0645\u0648\u0627\u062a', asks: 'ruling' }) && readingOfPart({ matter: '\u0625\u062d\u064a\u0627\u0621 \u0627\u0644\u0645\u0648\u0627\u062a', asks: 'ruling' }).parts[0].matter === '\u0625\u062d\u064a\u0627\u0621 \u0627\u0644\u0645\u0648\u0627\u062a');
  const rOld = readingOfPart({});
  ok('a reading of batch 1\'s shape is the reading it was', !!rOld && !('matter' in rOld.parts[0]) && !('limits' in rOld.parts[0]) && !('asks' in rOld.parts[0]));

  // 5. how the answer path takes them
  const m = B2.b2MatterOf(r1, {});
  ok('the answer path takes them from the reading alone', m.length === 1 && m[0].matter === 'لقطة الحرم' && m[0].asks === 'ruling' && m[0].limits.map((l) => l.kind).join(',') === 'school,time' && m[0].text === Q, JSON.stringify(m));
  ok('BRAIND2_P1=off, no reading, a reading that names nothing: nothing is taken', B2.b2MatterOf(r1, OFF).length === 0 && B2.b2MatterOf(null, {}).length === 0 && B2.b2MatterOf(rOld, {}).length === 0);
  const src = read('lib/braind-b2.js');
  const fnAt = src.indexOf('export function b2MatterOf(');
  const fn = src.slice(fnAt, src.indexOf(String.fromCharCode(10) + '}' + String.fromCharCode(10), fnAt));
  ok('no code of it is handed the question or reads its words', fn.length > 100 && !/question/u.test(fn) && count(src, 'export function b2MatterOf(reading, env = process.env) {') === 1);
};

// the reading a reading model would hand the turn for one part with its matter, its limits and what is asked (a STAND-IN plan,
// taken through the tree's own parse / validate / readingOf)
function matterReading(RP, q, part) {
  const checked = RP.validatePlan(RP.parsePlan(JSON.stringify({ parts: [{ q, kind: 'ruling', ...part }] })), { question: q, previous: [] });
  return checked.ok ? RP.readingOf(checked.plan, { question: q, previous: [] }) : null;
}

// ---- rule P1A: the judge reads for the matter --------------------------------------------------------------------------------
// STAND-INS: the rows, the judge's words and the writer's words are hand-written; no model judged anything here.
RULES.P1A = async ({ B2, BW, RP }) => {
  const Q = 'ما أقوال المذاهب الأربعة في الحوالة على مفلس؟';
  const READING = matterReading(RP, Q, { kind: 'views', matter: 'الحوالة على المفلس', limits: [{ k: 'four', t: 'المذاهب الأربعة' }], asks: 'views' });
  const ROWS = [
    { kind: 'encyclopedia', title: 'حوالة', publisher: 'الموسوعة الفقهية الكويتية', part: 18, recordId: 'ENC-B2-GUARD-P1A',
      text: 'الحوالة على المفلس: ذهب جمهور الفقهاء إلى أن المحال إذا قبل الحوالة على مفلس وهو لا يعلم بإفلاسه فله الرجوع على المحيل، وقال بعضهم لا يرجع إلا بشرط.' },
    { kind: 'lib_book', subjectId: 'FC-003516', bookTitle: 'مختصر الفروع الأول', title: 'مختصر الفروع الأول', author: 'مؤلف الكتاب', locator: 'ج1 ص10',
      text: 'وإذا أحال الدائن على رجل فمات المحال عليه مفلسا رجع المحال على المحيل عند أبي حنيفة، لأن الدين قد توى.' },
    { kind: 'lib_book', subjectId: 'ZZ-B2-P1A', bookTitle: 'كتاب الضمان', title: 'كتاب الضمان', author: 'مؤلف الكتاب', locator: 'ج2 ص40',
      text: 'ضمان المجهول صحيح عند الجمهور، كأن يقول: ضمنت لك ما على فلان، وهو لا يعلم قدره.' },
  ];
  const OTHER = 'ضمان المجهول صحيح عند الجمهور';
  const WRITER = 'ذهب جمهور الفقهاء إلى أن المحال إذا قبل الحوالة على مفلس وهو لا يعلم بإفلاسه فله الرجوع على المحيل [[1]].';
  const PART = 'قول أبي حنيفة عند موت المحال عليه';
  const drive = async ({ reply, env = {}, reading = READING }) => {
    const calls = [];
    const run = await driveTurn({ question: Q, rows: ROWS, writer: WRITER, env: { BRAIND2_F4: 'off', ...env }, reading, // ORDER CC7, cure F4: this block proves its own rule with F4 off (F4 adds a judge line and budget in the brief tier; proven both ways in guards/researcher-guard.cjs)
      ask: async (call) => { calls.push(call); return typeof reply === 'function' ? reply(call) : reply; } });
    const body = JSON.stringify(run.writerBodies[0] || '');
    return { run, calls, body, titles: (run.rows || []).map((r) => r.bookTitle || r.title) };
  };
  const MARKED = JSON.stringify({ d: { 1: 1, 2: 1, 3: 1 }, m: { 1: 'w', 2: 'p', 3: 'x' }, part: { 2: PART } });
  const OFF = { BRAIND2_P1A: 'off' };

  // 1. the instructions as sent
  ok('the judge is told of the matter while the setting is on: its instructions are batch 1\'s with these lines after them',
    BW.bw2JudgeSystem({ BRAIND2_P1B: 'off' }) === BW.BW2_JUDGE_SYSTEM + '\n' + BW.BW2_JUDGE_MATTER_SYSTEM && ['"w"', '"p"', '"x"', '"part"'].every((w) => BW.BW2_JUDGE_MATTER_SYSTEM.includes(w)));
  ok('BRAIND2_P1A=off: the instructions are batch 1\'s, to the letter', BW.bw2JudgeSystem({ ...OFF, BRAIND2_P1B: 'off' }) === BW.BW2_JUDGE_SYSTEM && !BW.BW2_JUDGE_SYSTEM.includes('"m"'));

  // 2. a row on another matter is never pinned
  const on = await drive({ reply: MARKED });
  const judgeCalls = on.calls.filter((c) => String(c.system || '').startsWith(BW.BW2_JUDGE_SYSTEM));
  ok('the fixture reaches the fault: with BRAIND2_P1A=off the row on the neighbouring matter is pinned and handed to the writer', await (async () => {
    const off = await drive({ reply: MARKED, env: OFF });
    return off.titles.length === 3 && off.titles.includes('كتاب الضمان') && off.body.includes(OTHER) && off.calls[0].system === BW.bw2JudgeSystem({ ...OFF, BRAIND2_F4: 'off' }, 'brief')
      && !String(off.calls[0].user).includes('Matter asked') && off.calls[0].maxTokens === BW.judgeMaxTokens(3) && !off.body.includes(PART);
  })());
  ok('a row the judge marked "another matter" is not pinned and never reaches the writer', on.titles.length === 2 && !on.titles.includes('كتاب الضمان') && !on.body.includes(OTHER), on.titles.join(' | '));
  ok('the rows on the matter are pinned as before, in their order', on.titles[0] === 'حوالة' && on.titles[1] === 'مختصر الفروع الأول', on.titles.join(' | '));
  ok('the judge is shown the matter in the jurists\' term, the limit the asker set and what is asked -- the reading\'s, word for word',
    String(on.calls[0].user).includes('Matter asked') && String(on.calls[0].user).includes('1. الحوالة على المفلس | limits: four = المذاهب الأربعة | asked: views'), oneLine(String(on.calls[0].user).slice(0, 400)));
  ok('the same call, not an added one: one call to the judge, with room for its word on every candidate', judgeCalls.length === 1 && on.calls.length === 1
    && on.calls[0].system === BW.bw2JudgeSystem({ BRAIND2_F4: 'off' }, 'brief') && on.calls[0].maxTokens === BW.judgeMaxTokens(3) + 3 * BW.BW2_JUDGE_MATTER_TOKENS, String(on.calls[0].maxTokens));
  ok('what a row addresses in part is told to the writer in one line, with the row\'s mark', on.body.includes(JSON.stringify(B2.b2PartRowsRule([{ ref: 2, part: PART }])).slice(1, -1)) && on.body.includes('[[2]]'), B2.b2PartRowsRule([{ ref: 2, part: PART }]));
  ok('the turn counts what the judge turned away and what it kept in part', on.run.telemetry.judgeOtherMatter === 1 && on.run.telemetry.judgeInPart === 1 && on.run.telemetry.judgeKept === 2, JSON.stringify([on.run.telemetry.judgeOtherMatter, on.run.telemetry.judgeInPart, on.run.telemetry.judgeKept]));
  ok('nothing left the machine', on.run.net.fetch === 0);

  // 3. the edges
  const noWord = await drive({ reply: JSON.stringify({ d: { 1: 1, 2: 1, 3: 1 }, m: { 1: 'w' } }) });
  ok('a kept candidate with no word stays kept: only the judge\'s own "x" turns a row away', noWord.titles.length === 3 && !noWord.body.includes('يتناول من المسألة هذا الجزء وحده'));
  const allOther = await drive({ reply: JSON.stringify({ d: { 1: 1, 2: 1, 3: 1 }, m: { 1: 'x', 2: 'x', 3: 'x' } }) });
  ok('every kept row on another matter: nothing is pinned and the writer is not called on them', allOther.titles.length === 0 && allOther.run.writerCalls === 0 && !allOther.run.text.includes(OTHER), String(allOther.run.writerCalls));
  const noReading = await drive({ reply: MARKED, reading: null });
  ok('with no reading the judge is shown no matter block and decides on the question\'s own; its "x" still turns the row away',
    !String(noReading.calls[0].user).includes('Matter asked') && noReading.titles.length === 2);
  const p1Off = await drive({ reply: MARKED, env: { BRAIND2_P1: 'off' } });
  ok('BRAIND2_P1=off: the reading\'s keys are not taken, so the judge is shown no matter block', !String(p1Off.calls[0].user).includes('Matter asked') && p1Off.titles.length === 2);

  // 4. the parse
  ok('a reply of batch 1\'s shape parses as it did', JSON.stringify(BW.parseDecisions('{"d":{"1":1,"2":0,"3":2}}', 3)) === JSON.stringify({ keep: [1, 3], missing: [], direct: [3] }));
  const parsed = BW.parseDecisions(JSON.stringify({ d: { 1: 1, 2: 1, 3: 0, 4: 1 }, m: { 1: 'W', 2: 'p', 3: 'x', 4: 'maybe' }, part: { 2: '  «قول\nالحنفية» [1] ' + 'س'.repeat(200) } }), 4);
  ok('the word is one of three, read for kept candidates only; a part is one clean line cut to its cap',
    JSON.stringify(Object.keys(parsed.matter)) === '["1","2"]' && parsed.matter[1].rel === 'w' && parsed.matter[2].rel === 'p' && parsed.matter[2].part.startsWith('قول الحنفية 1 ')
    && parsed.matter[2].part.length <= B2.B2_PART_CHARS && !/[«»\[\]\n]/u.test(parsed.matter[2].part), JSON.stringify(parsed.matter));

  // 5. the words handed on
  ok('the matter lines: nothing named, nothing shown', B2.b2MatterLines([]) === '' && B2.b2MatterLines(B2.b2MatterOf(null, {})) === ''
    && B2.b2MatterLines([{ text: Q, matter: '', limits: [{ kind: 'school', text: 'عند الحنابلة' }], asks: '' }]).includes('limits: school = عند الحنابلة'));
  ok('the writer\'s line names the row and the part, and is empty when no row is in part', B2.b2PartRowsRule([]) === '' && B2.b2PartRowsRule([{ ref: 0, part: 'x' }, { ref: 2, part: '' }]) === ''
    && B2.b2PartRowsRule([{ ref: 3, part: PART }]) === 'والنص [[3]] يتناول من المسألة هذا الجزء وحده: «' + PART + '»؛ فخذ منه ذلك الجزء ولا تجعله جواب المسألة كلها.');

  // 6. the seats
  const src = read('lib/before-writing-v2.js');
  ok('the rule sits behind its own switch, the judge is sent the composed instructions, and the matter comes from the reading alone',
    count(src, "const p1a = b2RuleOn('P1A', env);") === 1 && count(src, 'system: bw2JudgeSystem(env, tier), user,') === 1 && count(src, 'matter: b2MatterOf(reading, env),') === 1);
};

// ---- rule P1B: a stored fatwa is shown as the answer only when it is the answer ----------------------------------------------
// STAND-INS: the stored fatwa, the judge's words and the writer's words are hand-written. The fatwa's title shares the question's
// words on purpose, so the comparison of words (the first sieve) lets it through: what is tested is the reader model's word.
RULES.P1B = async ({ BW, RP, FF }) => {
  const Q = 'ما حكم إقرار المريض مرض الموت بدين لوارثه؟';
  const READING = matterReading(RP, Q, { matter: 'إقرار المريض مرض الموت لوارث', limits: [{ k: 'kind', t: 'لوارثه' }], asks: 'ruling' });
  const OWN_Q = 'أقر رجل وهو صحيح بدين لصديقه ثم مات بعد سنين، فهل يلزم ورثته أداء هذا الدين من التركة؟';
  const ANSWER = 'إقرار الصحيح بدين لغير وارث إقرار صحيح نافذ، فيلزم الورثة أداؤه من التركة قبل قسمتها، لأن الدين مقدم على الميراث، ولا يتوقف ذلك على إجازتهم.';
  const record = FF.buildFatwaRecord({ id: 'b2-guard-p1b', sourceKind: 'corpus', title: 'حكم إقرار المريض بدين', url: 'https://offline.invalid/b2/p1b-1', publisher: 'جهة الفتوى', question: OWN_Q, answer: ANSWER });
  const ROW = { kind: 'fatwa', title: 'حكم إقرار المريض بدين', url: 'https://offline.invalid/b2/p1b-1', publisher: 'جهة الفتوى', text: ANSWER, fatwaRecord: record };
  const WRITER = 'إقرار الصحيح بدين لغير وارث إقرار صحيح نافذ [[1]].';
  const HEAD = '## ' + FF.HEADING_TEXT;
  const drive = async ({ reply, env = {} }) => {
    const calls = [];
    const run = await driveTurn({ question: Q, rows: [ROW], writer: WRITER, reading: READING, env: { BRAIND2_P1C: 'off', BRAIND2_F4: 'off', ...env }, // ORDER CC7, cure F4: this block proves its own rule with F4 off (F4 adds a judge line and budget in the brief tier; proven both ways in guards/researcher-guard.cjs)
      ask: async (call) => { calls.push(call); return reply; } });
    return { run, calls, direct: run.telemetry.directFatwa === true && run.text.includes(HEAD), pinned: (run.rows || []).length };
  };
  const reply = (q) => JSON.stringify({ d: { 1: 2 }, m: { 1: 'w' }, ...(q ? { q: { 1: q } } : {}) });
  const OFF = { BRAIND2_P1B: 'off' };

  ok('the fixture is a usable stored fatwa and passes the first sieve, the comparison of words', FF.recordUsableAsFatwa(record) && FF.substantiveFatwaAnswer(record)
    && (await esm('lib/fatwa-title.js')).directMatchFloor(Q, ROW.title, OWN_Q).ok === true);
  ok('the judge is told to say how each fatwa\'s own question stands to the reader\'s, in four closed words',
    BW.bw2JudgeSystem({ BRAIND2_P1A: 'off' }) === BW.BW2_JUDGE_SYSTEM + '\n' + BW.BW2_JUDGE_OWN_QUESTION_SYSTEM && BW.BW2_OWN_QUESTION_WORDS.every((w) => BW.BW2_JUDGE_OWN_QUESTION_SYSTEM.includes('"' + w + '"'))
    && BW.bw2JudgeSystem({}) === BW.BW2_JUDGE_SYSTEM + '\n' + BW.BW2_JUDGE_MATTER_SYSTEM + '\n' + BW.BW2_JUDGE_OWN_QUESTION_SYSTEM);
  ok('BRAIND2_P1B=off: the instructions carry none of it', BW.bw2JudgeSystem({ ...OFF, BRAIND2_P1A: 'off' }) === BW.BW2_JUDGE_SYSTEM && !BW.bw2JudgeSystem(OFF).includes('"q"'));

  const otherOff = await drive({ reply: reply('other'), env: OFF });
  ok('the fixture reaches the fault: with BRAIND2_P1B=off a fatwa on another kind of the matter opens the answer as the answer', otherOff.direct === true
    && !String(otherOff.calls[0].user).includes('Its own question:') && otherOff.calls[0].maxTokens === BW.judgeMaxTokens(1) + BW.BW2_JUDGE_MATTER_TOKENS);
  const other = await drive({ reply: reply('other') });
  ok('a fatwa whose own question is another kind of the matter is never the direct answer', other.direct === false && !other.run.text.includes(HEAD), oneLine(other.run.text).slice(0, 200));
  ok('...it stays a row among the others: pinned, and the writer answers from it', other.pinned === 1 && other.run.writerCalls === 1);
  const noWord = await drive({ reply: reply('') });
  ok('a fatwa without the word is never the direct answer, though the judge marked it 2 and the words agree', noWord.direct === false && noWord.pinned === 1);
  for (const word of ['wider', 'narrower', 'SAME-ISH']) {
    const run = await drive({ reply: reply(word) });
    ok('the word "' + word + '" is not the word: the fatwa is not the direct answer', run.direct === false);
  }
  const same = await drive({ reply: reply('same') });
  ok('with the reader model\'s word "same" the fatwa opens the answer, as before', same.direct === true && same.run.text.includes(BW.BW2_DIRECT_MUFTI + 'جهة الفتوى'), oneLine(same.run.text).slice(0, 200));
  ok('the judge is shown the fatwa\'s own question, in the same call, with room for its word',
    String(same.calls[0].user).includes('Its own question: ' + OWN_Q.slice(0, 60)) && same.calls.filter((c) => String(c.system).startsWith(BW.BW2_JUDGE_SYSTEM)).length === 1
    && same.calls[0].maxTokens === BW.judgeMaxTokens(1) + BW.BW2_JUDGE_MATTER_TOKENS + BW.BW2_JUDGE_OWN_TOKENS, String(same.calls[0].maxTokens));
  const notMarked = await drive({ reply: JSON.stringify({ d: { 1: 1 }, q: { 1: 'same' } }) });
  ok('the word alone does not open the answer: the fatwa must also be marked as the direct match', notMarked.direct === false && notMarked.pinned === 1);
  ok('a fatwa\'s own question is cut to its cap in the listing', BW.BW2_OWN_QUESTION_CHARS === 300);

  // the parse
  const parsed = BW.parseDecisions(JSON.stringify({ d: { 1: 2, 2: 1, 3: 0, 4: 1 }, q: { 1: ' Same ', 2: 'narrower', 3: 'same', 4: 'yes' } }), 4);
  ok('the word is one of four, read for kept candidates only', JSON.stringify(parsed.own) === JSON.stringify({ 1: 'same', 2: 'narrower' }), JSON.stringify(parsed.own));
  ok('a reply of batch 1\'s shape still parses as it did', JSON.stringify(BW.parseDecisions('{"d":{"1":1,"2":0,"3":2}}', 3)) === JSON.stringify({ keep: [1, 3], missing: [], direct: [3] }));

  // the seats
  const src = read('lib/before-writing-v2.js');
  ok('the rule sits behind its own switch in the call and in the exit, and the comparison of words is still asked first',
    count(src, "const p1b = b2RuleOn('P1B', env);") === 1 && count(src, "if (b2RuleOn('P1B', env) && !(Array.isArray(judged.sameQuestion) && judged.sameQuestion.includes(row)))") === 1
    // ORDER CURE R6 (CC6), cure E5: the call carries the E5 switch (block cureE5 below)
    && count(src, 'directMatchFloor(question, row.title, rec.question, ruleE5On(env) ? { e5: true } : {}).ok') === 1);
};

// ---- rule P1C: the block shows the words that answer ---------------------------------------------------------------------------
// STAND-INS: the stored fatwa, the judge's words, the stretch "the reader model" names and the writer's words are hand-written.
// The stored answer opens with remarks to another asker, long enough that the excerpt of batch 1 never reaches the answer.
RULES.P1C = async ({ BW, RP, FF }) => {
  const Q = 'هل تصح الكفالة بالنفس في الحدود؟';
  const READING = matterReading(RP, Q, { matter: 'الكفالة بالنفس في الحدود', asks: 'ruling' });
  const OPENING = 'الحمد لله رب العالمين. أشكر الأخ السائل على حرصه ومتابعته لهذا البرنامج، وأسأل الله أن ينفع به. '
    + 'وقد وصلتنا في هذا الأسبوع رسائل كثيرة من الإخوة المستمعين، وسنجيب عنها تباعا بحسب ورودها إن شاء الله. '
    + 'وكان أحد الإخوة قد سأل في الحلقة الماضية عن الرهن في السفر، فقلنا له إن الرهن جائز في السفر والحضر، وإن ذكر السفر في الآية خرج مخرج الغالب. '
    + 'وسأل أخ آخر عن كتابة الدين، فبينا له أن كتابته مستحبة عند أكثر أهل العلم، وأن الإشهاد عليه أحوط لصاحب الحق وأبعد عن النزاع. '
    + 'ثم نعود إلى سؤال الأخ في هذه الحلقة، وهو سؤال مهم يحتاج إلى شيء من البيان والتفصيل. ';
  const SPAN = 'ولا تصح الكفالة بالنفس في الحدود عند جمهور الفقهاء، لأن الحدود تدرأ بالشبهات ولا يمكن استيفاؤها من الكفيل.';
  const ANSWER = OPENING + 'أما الكفالة بالنفس فهي التزام إحضار المكفول إلى مجلس الحكم. ' + SPAN + ' وتصح في الحقوق المالية كالديون. والله أعلم.';
  const OWN_Q = 'ما حكم الكفالة بالنفس في الحدود؟';
  const record = FF.buildFatwaRecord({ id: 'b2-guard-p1c', sourceKind: 'corpus', title: 'الكفالة بالنفس في الحدود', url: 'https://offline.invalid/b2/p1c-1', publisher: 'جهة الفتوى', question: OWN_Q, answer: ANSWER });
  const ROW = { kind: 'fatwa', title: 'الكفالة بالنفس في الحدود', url: 'https://offline.invalid/b2/p1c-1', publisher: 'جهة الفتوى', text: ANSWER, fatwaRecord: record };
  const WRITER = 'لا تصح الكفالة بالنفس في الحدود عند جمهور الفقهاء [[1]].';
  const HEAD = '## ' + FF.HEADING_TEXT;
  const JUDGE = JSON.stringify({ d: { 1: 2 }, m: { 1: 'w' }, q: { 1: 'same' } });
  const FROM = 'ولا تصح الكفالة بالنفس في الحدود';
  const TO = 'ولا يمكن استيفاؤها من الكفيل';
  const drive = async ({ span, env = {}, mode = 'brief' }) => {
    const calls = [];
    const run = await driveTurn({ question: Q, rows: [ROW], writer: WRITER, reading: READING, env, mode,
      ask: async (call) => { calls.push(call); if (call.system === BW.BW2_LEAD_SPAN_SYSTEM) { if (span === 'throw') throw new Error('guard: the call failed'); return span; } return JUDGE; } });
    const spanCalls = calls.filter((c) => c.system === BW.BW2_LEAD_SPAN_SYSTEM);
    return { run, calls, spanCalls, direct: run.telemetry.directFatwa === true && run.text.includes(HEAD), pinned: (run.rows || []).length };
  };
  const shown = (text) => { const m = /\n\n[^\n]*:\n([\s\S]*?)\n<fatwafull /u.exec(text); return m ? m[1] : ''; };
  const OFF = { BRAIND2_P1C: 'off', BRAIND2_D2: 'off' }; // compare the saved batch-one excerpt with both later display rules disabled
  const batch1 = FF.serverOwnedBlock(record, [], { band: 'adult', brief: true });

  ok('the fixture is a usable stored fatwa, passes the first sieve, and its answer is longer than the excerpt', FF.recordUsableAsFatwa(record)
    && (await esm('lib/fatwa-title.js')).directMatchFloor(Q, ROW.title, OWN_Q).ok === true && ANSWER.length > FF.BRIEF_FATWA_MAX + 100 && !shown(batch1).includes('لا تصح'));
  const off = await drive({ span: JSON.stringify({ from: FROM, to: TO }), env: OFF });
  ok('the fixture reaches the fault: with BRAIND2_P1C=off the block opens on the remarks to another asker and never reaches the answer; no call is added',
    off.direct === true && off.run.text.includes(batch1) && shown(off.run.text).startsWith('أشكر الأخ السائل') && !shown(off.run.text).includes(SPAN) && off.spanCalls.length === 0, oneLine(shown(off.run.text)).slice(0, 160));

  const on = await drive({ span: JSON.stringify({ from: FROM, to: TO }) });
  // ORDER CURE R6 (CC6), cure E3: the dotted stretch between the two ends is the tree before E3 (BRAIND2_E3=off)
  const onD2 = await drive({ span: JSON.stringify({ from: FROM, to: TO }), env: { BRAIND2_E3: 'off' } });
  ok('the block shows the stretch that answers: the record\'s own words between the two ends the reader model named', onD2.direct === true && shown(onD2.run.text) === '… ' + SPAN + '…', oneLine(shown(onD2.run.text)));
  ok('cure E3: the block shows whole sentences of the record holding that stretch, with no dots on either edge', on.direct === true && shown(on.run.text).includes(SPAN) && ANSWER.includes(shown(on.run.text)) && !/^(?:\u2026|\.\.\.)|(?:\u2026|\.\.\.)$/u.test(shown(on.run.text)), oneLine(shown(on.run.text)));
  ok('...and every word of it stands in the stored answer, letter for letter', ANSWER.includes(shown(on.run.text).replace(/^… /u, '').replace(/…$/u, '')));
  ok('...the full text still rides behind its button, byte for byte what batch 1 served', on.run.text.includes(batch1.slice(batch1.indexOf('<fatwafull '))));
  ok('one added call, of the fast model, shown the question, the matter and the stored text', on.spanCalls.length === 1 && on.calls.length === 2
    && String(on.spanCalls[0].user).includes(Q) && String(on.spanCalls[0].user).includes('Matter asked') && String(on.spanCalls[0].user).includes(SPAN)
    && on.spanCalls[0].maxTokens === BW.BW2_LEAD_SPAN_TOKENS && on.spanCalls[0].model === BW.fastModel({}) && on.run.telemetry.leadSpan === 'span', JSON.stringify([on.spanCalls.length, on.calls.length]));

  const refused = await drive({ span: JSON.stringify({ from: 'ولا تجوز الكفالة بالنفس في الحدود', to: TO }) });
  ok('a stretch whose words are not the text\'s is refused: the fatwa does not open the answer', refused.direct === false && !refused.run.text.includes(HEAD) && refused.run.telemetry.leadSpan === 'refused', oneLine(refused.run.text).slice(0, 160));
  ok('...it stays a kept row and the writer answers from the rows', refused.pinned === 1 && refused.run.writerCalls === 1);
  const none = await drive({ span: JSON.stringify({ none: true }) });
  ok('no stretch answers: the fatwa does not open the answer', none.direct === false && none.run.telemetry.leadSpan === 'none' && none.pinned === 1);
  for (const [name, span] of [['an unreadable reply', 'not json at all'], ['a reply of another shape', JSON.stringify({ d: { 1: 1 } })], ['a failed call', 'throw']]) {
    const run = await drive({ span });
    ok(name + ': no stretch was verified, so the fatwa does not open the answer', run.direct === false && ['failed', 'refused'].includes(run.run.telemetry.leadSpan) && run.pinned === 1, String(run.run.telemetry.leadSpan));
  }
  // (ORDER BRAIN-D B2R2, rule R2B, the owner's decision 1 of 4 December: the detailed and scholar tiers now show the stretch as the
  // brief tier does; what this batch built is what the turn does with BRAIND2_R2B=off, and it is checked there. Round 2's own
  // gate, braindb2r2, holds the new behaviour.)
  const deep = await drive({ span: JSON.stringify({ from: FROM, to: TO }), mode: 'deep', env: { BRAIND2_R2B: 'off' } });
  const deepNone = await drive({ span: JSON.stringify({ none: true }), mode: 'deep', env: { BRAIND2_R2B: 'off' } });
  const deepNoneR2 = await drive({ span: JSON.stringify({ none: true }), mode: 'deep' });
  ok('the detailed tier (as this batch left it: BRAIND2_R2B=off) shows the whole stored text as before, and only when a stretch of it answers', deep.direct === true && deep.run.text.includes(FF.serverOwnedBlock(record, [], { band: 'adult', brief: false }))
    && deepNone.direct === false && deepNoneR2.direct === false);

  // the finding, alone
  const span = (from, to) => FF.leadSpanOf(record, from, to);
  ok('the two ends are found letter for letter, marks apart, and the stretch is the record\'s own text', span(FROM, TO).ok && span(FROM, TO).text === SPAN
    && span('ولا تَصِحُّ الكفالةُ بالنفس في الحدود', TO).text === SPAN);
  ok('ends that are not the text\'s, an end before the beginning, an end of one word, a stretch of three words: refused, each with its reason',
    span('ولا تجوز الكفالة بالنفس', TO).reason === 'from_not_verbatim' && span(FROM, 'ولا يمكن استيفاؤها من الضامن').reason === 'to_not_verbatim'
    && span(FROM, 'أشكر الأخ السائل').reason === 'to_not_verbatim' && span('الكفالة', TO).reason === 'no_anchor' && span('والله أعلم', 'والله أعلم').reason === 'too_short'
    && span('لا تصح الكفالة بالنفس', TO).reason === 'from_not_verbatim', JSON.stringify([span('ولا تجوز الكفالة بالنفس', TO).reason, span(FROM, 'أشكر الأخ السائل').reason, span('لا تصح الكفالة بالنفس', TO).reason]));
  ok('one short sentence may be named by the same words at both ends', span('وتصح في الحقوق المالية كالديون', 'وتصح في الحقوق المالية كالديون').text === 'وتصح في الحقوق المالية كالديون.');
  ok('the block takes a stretch only when it stands in the stored answer; otherwise the block is batch 1\'s', FF.serverOwnedBlock(record, [], { band: 'adult', brief: true, excerpt: 'كلام ليس في نص الفتوى المخزونة أصلا' }) === batch1
    && FF.serverOwnedBlock(record, [], { band: 'adult', brief: true, excerpt: '' }) === batch1);

  // the seats
  const src = read('lib/before-writing-v2.js');
  ok('the rule sits behind its own switch, and the block is handed the stretch only when one was verified',
    count(src, "if (directRow && b2RuleOn('P1C', env)) {") === 1 && count(src, "if (chosen.outcome === 'span') leadExcerpt = chosen.text; else directRow = null;") === 1
    // (ORDER BRAIN-D B2R2, rule R2B: the two lines now read `briefBlock` -- the brief tier, or the detailed and scholar tiers by that rule)
    && count(src, "? serverOwnedBlock(directRow.fatwaRecord, [], { band, brief: briefBlock, excerpt: leadExcerpt, env })") === 1
    && count(src, ": serverOwnedBlock(directRow.fatwaRecord, [], { band, brief: briefBlock, env });") === 1 && BW.BW2_LEAD_SPAN_MS_DEFAULT === 2500);
};

// ---- rule P3B: the brief circle decides whose stored fatwa speaks in the brief tier -----------------------------------------------
// STAND-INS: the stored fatwas, the judge's words and the writer's words are hand-written. The collections named are rows of the
// roster (lib/fatwa-contract.js); the texts under their names are the guard's, not theirs.
RULES.P3B = async ({ BW, RP, FF, FC }) => {
  const Q = 'ما حكم استعمال السواك للصائم بعد الزوال؟';
  const READING = matterReading(RP, Q, { matter: 'السواك للصائم بعد الزوال', asks: 'ruling' });
  const fatwa = (n, scholarId, publisher, answer) => {
    const url = 'https://offline.invalid/b2/p3b-' + n;
    const title = 'حكم السواك للصائم بعد الزوال';
    const question = 'ما حكم السواك للصائم بعد الزوال؟';
    const record = FF.buildFatwaRecord({ id: 'b2-guard-p3b-' + n, sourceKind: 'corpus', title, url, publisher, question, answer, ...(scholarId ? { scholarId } : {}) });
    return { kind: 'fatwa', title, url, publisher, text: answer, fatwaRecord: record };
  };
  const IN = 'السواك للصائم مشروع في أول النهار وآخره على الصحيح من قولي أهل العلم، ولا يكره بعد الزوال، لعموم الأدلة في فضل السواك من غير تقييد بوقت.';
  const OUT = 'كره بعض أهل العلم السواك للصائم بعد الزوال، والأقرب عندي أنه لا يكره في شيء من النهار، وهذا الذي نفتي به من سألنا عنه.';
  const UNKNOWN = 'لا حرج على الصائم في السواك بعد الزوال في أظهر القولين، وهو الذي عليه العمل عند كثير من أهل العلم في هذا الزمان.';
  const ROW_IN = fatwa(1, 'binbaz', 'ابن باز', IN);
  const ROW_OUT = fatwa(2, 'salmajed', 'سليمان الماجد', OUT);
  const ROW_ALBANI = fatwa(3, 'mohammad-alalbani', 'الألباني', OUT.replace('عندي', 'عندنا'));
  const ROW_UNKNOWN = fatwa(4, '', 'موقع لا تعرفه القائمة', UNKNOWN);
  const WRITER = 'السواك للصائم مشروع في أول النهار وآخره على الصحيح من قولي أهل العلم [[1]].';
  const drive = async ({ rows, mode = 'brief', env = {}, question = Q, judge = null }) => {
    const calls = [];
    // (ORDER BRAIN-D B2R2: this block proves the circle on the rows the brief writer was given at the end of batch 2; round 2's rule R2D
    // measures those rows by the ladder and is proven in its own gate, braindb2r2 -- here it is off.)
    const run = await driveTurn({ question, rows, writer: WRITER, reading: question === Q ? READING : null, mode, env: { BRAIND2_P1C: 'off', BRAIND2_R2D: 'off', ...env },
      ask: async (call) => { calls.push(call); return judge || undefined; } });
    const judgeUser = String((calls[0] || {}).user || '');
    return { run, judgeUser, pinned: (run.rows || []).map((r) => r.url), body: JSON.stringify((run.writerBodies || [])[0] || '') };
  };

  // 1. the data
  const ids = FC.FATWA_BRIEF_CIRCLE.flatMap((ring) => ring.ids);
  ok('the circle is data in one place, by collection of the roster: 19 collections, none twice, every one a row of the roster',
    ids.length === 19 && new Set(ids).size === 19 && ids.every((id) => FC.FATWA_SCHOLARS.some((entry) => entry.id === id)), String(ids.length));
  ok('its rings stand in the order the ladder reads them: the two at the top, the collective bodies, then the names',
    JSON.stringify(FC.FATWA_BRIEF_CIRCLE.map((ring) => ring.ring)) === JSON.stringify(['top', 'bodies', 'seniors', 'contemporary', 'youth', 'homeland'])
    && JSON.stringify(FC.FATWA_BRIEF_CIRCLE[0].ids) === JSON.stringify(['binbaz', 'binothaimeen']) && JSON.stringify(FC.FATWA_BRIEF_CIRCLE[1].ids) === JSON.stringify(['lajna', 'kuwait_eftaa']));
  ok('al-Munajjid is in the circle; al-Albani and the remaining collections are outside it', FC.briefRingOf('almunajjid') === 4 && FC.briefRingOf('mohammad-alalbani') === -1
    && ['salmajed', 'meshhoor', 'ferkous', 'aladawy', 'shrajhi', 'walid-alsaeedan'].every((id) => FC.briefRingOf(id) === -1) && FC.briefRingOf('') === -1 && FC.briefRingOf('not-a-collection') === -1
    && FC.FATWA_SCHOLARS.filter((entry) => FC.briefRingOf(entry.id) < 0).length === 11);
  ok('a row\'s collection is read from its record, else from the name it is published under; a row the roster does not know has none',
    FC.fatwaCollectionOf(ROW_OUT) === 'salmajed' && FC.fatwaCollectionOf({ kind: 'fatwa', publisher: 'الموقع الرسمي للشيخ محمد بن صالح العثيمين' }) === 'binothaimeen'
    && FC.fatwaCollectionOf(ROW_UNKNOWN) === '' && FC.fatwaCollectionOf({ kind: 'lib_book', author: 'الألباني' }) === '' && FC.fatwaCollectionOf(null) === '');

  // 2. the brief tier
  const off = await drive({ rows: [ROW_IN, ROW_OUT], env: { BRAIND2_P3B: 'off' } });
  ok('the fixture reaches the fault: with BRAIND2_P3B=off the fatwa from outside the circle is judged, pinned and handed to the writer in the brief tier',
    off.pinned.length === 2 && off.judgeUser.includes(OUT.slice(0, 40)) && off.body.includes(OUT.slice(0, 40)));
  const brief = await drive({ rows: [ROW_IN, ROW_OUT] });
  ok('brief: the judge is not shown a stored fatwa of a collection outside the circle', !brief.judgeUser.includes(OUT.slice(0, 40)) && brief.judgeUser.includes(IN.slice(0, 40)));
  ok('brief: it is not pinned and the writer cannot quote it; the circle\'s fatwa is pinned as before', brief.pinned.length === 1 && brief.pinned[0] === ROW_IN.url && !brief.body.includes(OUT.slice(0, 40)), brief.pinned.join(' | '));
  ok('brief: the turn counts what the circle turned away', brief.run.telemetry.briefOutsideCircle === 1 && off.run.telemetry.briefOutsideCircle === undefined);
  const lead = await drive({ rows: [ROW_OUT, ROW_IN], judge: JSON.stringify({ d: { 1: 2 }, q: { 1: 'same' } }) });
  ok('brief: a fatwa from outside the circle does not open the answer, whatever the judge says of the candidate in its place',
    !lead.run.text.includes(OUT.slice(0, 40)) && !lead.run.text.includes('سليمان الماجد'), oneLine(lead.run.text).slice(0, 200));
  const albani = await drive({ rows: [ROW_IN, ROW_ALBANI] });
  ok('brief: al-Albani\'s fiqh fatwa is not a candidate', albani.pinned.length === 1 && albani.pinned[0] === ROW_IN.url);
  const only = await drive({ rows: [ROW_OUT] });
  ok('brief: with nothing but a fatwa from outside the circle the turn has no row, and does not answer from it', only.pinned.length === 0 && only.run.writerCalls === 0 && !only.run.text.includes(OUT.slice(0, 40)));

  // 3. what is never taken out
  const unknown = await drive({ rows: [ROW_IN, ROW_UNKNOWN] });
  ok('a fatwa whose collection the roster does not know is not said to be outside the circle: it stays', unknown.pinned.length === 2);
  const named = await drive({ rows: [ROW_IN, ROW_ALBANI], question: 'ما قول الشيخ ناصر الدين الألباني في السواك للصائم بعد الزوال؟' });
  ok('a scholar the reader asked for by name answers in every tier: his fatwa stays in the brief tier', named.pinned.length === 2 && named.pinned.includes(ROW_ALBANI.url), named.pinned.join(' | '));
  const book = { kind: 'lib_book', subjectId: 'ZZ-B2-P3B', bookTitle: 'كتاب من كتب الألباني', title: 'كتاب من كتب الألباني', author: 'محمد ناصر الدين الألباني', locator: 'ج1 ص20', text: 'والسواك للصائم سنة في كل وقت، ولا دليل على كراهته بعد الزوال.' };
  const withBook = await drive({ rows: [ROW_IN, book] });
  ok('the rule reads stored fatwas only: a book row is not taken out, whoever wrote it', (withBook.run.rows || []).length === 2);

  // 4. the other tiers
  for (const mode of ['deep', 'scholar']) {
    const run = await drive({ rows: [ROW_IN, ROW_OUT, ROW_ALBANI], mode });
    ok(mode + ': every collection answers, as before -- the fatwas from outside the circle are judged and pinned', run.pinned.length === 3 && run.judgeUser.includes(OUT.slice(0, 40)) && run.run.telemetry.briefOutsideCircle === undefined, run.pinned.join(' | '));
  }

  // 5. the seats
  const src = read('lib/before-writing-v2.js');
  ok('the rule sits behind its own switch, in the brief tier only, before the candidates are listed -- so the judge, the pin, the direct exit and the hand-over all read the circle\'s rows',
    count(src, "if (mode !== 'deep' && mode !== 'scholar' && b2RuleOn('P3B', env)) {") === 1
    && src.indexOf("b2RuleOn('P3B', env)") < src.indexOf('// Candidate order: fatwa, encyclopedia, library (general, comparative, madhhab), lessons.')
    && src.indexOf('// Candidate order: fatwa, encyclopedia, library (general, comparative, madhhab), lessons.') < src.lastIndexOf('handOverOf(gathered)'));
  ok('the takhrij ladder is not read by the rule: the graders of narrations stand in every tier', !read('lib/takhrij-ladder.js').includes('BRIEF_CIRCLE') && !read('lib/takhrij.js').includes('briefRingOf'));
};

// ---- rule P3A: the brief tier and its ladder -------------------------------------------------------------------------------------
// STAND-INS: the rows, the judge's words and the writer's words are hand-written. The collections named are rows of the roster;
// the texts under their names are the guard's, not theirs.
RULES.P3A = async ({ B2, BW, RP, FF }) => {
  const Q = 'ما حكم سجود التلاوة على غير طهارة؟';
  const READING = matterReading(RP, Q, { matter: 'سجود التلاوة على غير طهارة', asks: 'ruling' });
  const TITLE = 'حكم سجود التلاوة على غير طهارة';
  const fatwa = (n, scholarId, publisher, answer) => {
    const url = 'https://offline.invalid/b2/p3a-' + n;
    const record = FF.buildFatwaRecord({ id: 'b2-guard-p3a-' + n, sourceKind: 'corpus', title: TITLE, url, publisher, question: 'ما حكم سجود التلاوة على غير طهارة؟', answer, ...(scholarId ? { scholarId } : {}) });
    return { kind: 'fatwa', title: TITLE, url, publisher, text: answer, fatwaRecord: record };
  };
  const ENC = { kind: 'encyclopedia', title: 'سجود التلاوة', publisher: 'الموسوعة الفقهية الكويتية', part: 24, recordId: 'ENC-B2-GUARD-P3A',
    text: 'ذهب جمهور الفقهاء إلى أن سجود التلاوة يشترط له ما يشترط للصلاة من الطهارة، فلا يصح على غير طهارة عندهم.' };
  const COMPARATIVE = { kind: 'lib_book', subjectId: 'FC-003910', bookTitle: 'كتاب مقارن', title: 'كتاب مقارن', author: 'مؤلف الكتاب', locator: 'ج2 ص30', text: 'واشترط أكثر أهل العلم الطهارة لسجود التلاوة.' };
  const SCHOOL = { kind: 'lib_book', subjectId: 'FC-003516', bookTitle: 'متن في فروع الحنفية', title: 'متن في فروع الحنفية', author: 'مؤلف الكتاب', locator: 'ج1 ص40', text: 'ويشترط لسجدة التلاوة ما يشترط للصلاة من الطهارة عندنا.' };
  const LESSON = { kind: 'lesson', title: 'درس في سجود التلاوة', url: 'https://offline.invalid/b2/p3a-lesson', publisher: 'دروس', text: 'وسجود التلاوة عبادة تشترط لها الطهارة عند الأكثر.' };
  const TOP = fatwa(1, 'binbaz', 'ابن باز', 'سجود التلاوة لا تشترط له الطهارة على الصحيح، فلو سجد القارئ على غير وضوء فلا حرج عليه، لأنه ليس صلاة وإنما هو خضوع لله.');
  const BODY = fatwa(2, 'lajna', 'فتاوى اللجنة الدائمة', 'الصحيح أن سجود التلاوة لا يشترط له ما يشترط للصلاة من الطهارة، فيجوز للقارئ أن يسجد وإن كان على غير وضوء.');
  const YOUTH = fatwa(3, 'almunajjid', 'محمد صالح المنجد', 'اختلف أهل العلم في اشتراط الطهارة لسجود التلاوة، والأحوط أن يسجد المسلم على طهارة خروجا من الخلاف إن تيسر له ذلك.');
  const UNKNOWN = fatwa(4, '', 'موقع لا تعرفه القائمة', 'لا حرج في سجود التلاوة على غير طهارة في أظهر قولي أهل العلم، وهو الذي يفتي به كثير من المعاصرين.');
  const WRITER = 'ذهب جمهور الفقهاء إلى أن سجود التلاوة يشترط له ما يشترط للصلاة من الطهارة [[3]].';
  const drive = async ({ rows, mode = 'brief', env = {}, judge = null, writer = WRITER }) => {
    const calls = [];
    // (ORDER BRAIN-D B2R2: this block proves the ladder line as batch 2 wrote it, every kept row named to the writer; round 2's rule R2D
    // gives the brief writer the rows of the measure and drops the sentence that asked him to walk the ladder -- proven in its own
    // gate, braindb2r2; here it is off.)
    const run = await driveTurn({ question: Q, rows, writer, reading: READING, mode, env: { BRAIND2_P1C: 'off', BRAIND2_R2D: 'off', BRAIND2_F4: 'off', ...env }, // ORDER CC7, cure F4: this block proves its own rule with F4 off (F4 adds a judge line and budget in the brief tier; proven both ways in guards/researcher-guard.cjs)
      ask: async (call) => { calls.push(call); return judge || undefined; } });
    return { run, calls, system: String((calls[0] || {}).system || ''), body: JSON.stringify((run.writerBodies || [])[0] || '') };
  };
  const inBody = (body, words) => body.includes(JSON.stringify(words).slice(1, -1));
  const OFF = { BRAIND2_P3A: 'off' };

  // 1. the instructions, for this tier only
  ok('the reader model\'s instructions carry the brief tier\'s line in the brief tier, after the others', ['', 'brief', 'normal'].every((tier) => BW.bw2JudgeSystem({ BRAIND2_F4: 'off' }, tier) === BW.bw2JudgeSystem({}) + '\n' + B2.B2_TIER_BRIEF_JUDGE));
  ok('...and in no other tier, nor when no tier is named', ['deep', 'scholar'].every((tier) => !BW.bw2JudgeSystem({}, tier).includes('TIER: BRIEF')) && !BW.bw2JudgeSystem({}).includes('TIER: BRIEF'));
  ok('BRAIND2_P3A=off: the instructions carry none of it in any tier', ['', 'brief', 'normal'].every((tier) => BW.bw2JudgeSystem({ ...OFF, BRAIND2_F4: 'off' }, tier) === BW.bw2JudgeSystem(OFF)) && ['deep', 'scholar'].every((tier) => !BW.bw2JudgeSystem(OFF, tier).includes('TIER: BRIEF')));
  const ROWS = [SCHOOL, TOP, ENC, BODY];
  const brief = await drive({ rows: ROWS });
  ok('a brief turn: the judge is sent the tier\'s line and the writer the tier\'s instruction', brief.system.endsWith(B2.B2_TIER_BRIEF_JUDGE) && inBody(brief.body, B2.B2_TIER_BRIEF_WRITER), oneLine(brief.system).slice(-160));
  for (const mode of ['deep', 'scholar']) {
    const run = await drive({ rows: ROWS, mode });
    ok('a ' + mode + ' turn: neither the judge nor the writer is sent the brief tier\'s instruction, and no ladder line', !run.system.includes('TIER: BRIEF') && !inBody(run.body, B2.B2_TIER_BRIEF_WRITER) && !inBody(run.body, B2.B2_LADDER_LEAD)
      && run.run.telemetry.briefLadder === undefined);
  }
  const off = await drive({ rows: ROWS, env: OFF });
  ok('BRAIND2_P3A=off: a brief turn is batch 1\'s -- no tier line for the judge, no instruction and no ladder line for the writer, no mark', !off.system.includes('TIER: BRIEF') && !inBody(off.body, B2.B2_TIER_BRIEF_WRITER)
    && !inBody(off.body, B2.B2_LADDER_LEAD) && off.run.telemetry.briefLadder === undefined);
  ok('no call is added: the same calls, on and off', brief.calls.length === off.calls.length && brief.run.writerCalls === off.run.writerCalls && brief.run.net.fetch === 0);

  // 2. the ladder's order
  ok('a row stands on its step by what it is: the encyclopedia and a comparative book 1, the two at the top 2, the rest of the circle 3, the rest 4',
    BW.briefLadderStep(ENC) === 1 && BW.briefLadderStep(COMPARATIVE) === 1 && BW.briefLadderStep(TOP) === 2 && BW.briefLadderStep(BODY) === 3 && BW.briefLadderStep(YOUTH) === 3
    && BW.briefLadderStep(SCHOOL) === 4 && BW.briefLadderStep(LESSON) === 4 && BW.briefLadderStep(UNKNOWN) === 4 && BW.briefLadderStep(null) === 4);
  const LINE = B2.b2BriefLadderRule([{ ref: 1, step: 4 }, { ref: 2, step: 2 }, { ref: 3, step: 1 }, { ref: 4, step: 3 }]);
  ok('the writer is told the pinned rows step by step, in the ladder\'s order, each with how its ruling is said',
    LINE === B2.B2_LADDER_LEAD + '[[3]] ' + B2.B2_LADDER_WORDS[1] + '؛ ثم [[2]] ' + B2.B2_LADDER_WORDS[2] + '؛ ثم [[4]] ' + B2.B2_LADDER_WORDS[3] + '؛ ثم [[1]] ' + B2.B2_LADDER_WORDS[4] + '.'
    && inBody(brief.body, LINE), LINE);
  ok('rows of one step are named together; a step with no row is not named; no row, no line', B2.b2BriefLadderRule([{ ref: 2, step: 1 }, { ref: 5, step: 1 }]) === B2.B2_LADDER_LEAD + '[[2]] و[[5]] ' + B2.B2_LADDER_WORDS[1] + '.'
    && B2.b2BriefLadderRule([]) === '' && B2.b2BriefLadderRule([{ ref: 0, step: 1 }, { ref: 3, step: 9 }]) === '');
  ok('the turn marks the step its answer stands on: the best step among the pinned rows', brief.run.telemetry.briefLadder === 1
    && (await drive({ rows: [SCHOOL, TOP], writer: 'سجود التلاوة لا تشترط له الطهارة على الصحيح [[2]].' })).run.telemetry.briefLadder === 2
    && (await drive({ rows: [SCHOOL], writer: 'يشترط لسجدة التلاوة ما يشترط للصلاة من الطهارة [[1]].' })).run.telemetry.briefLadder === 4);

  // 3. who leads in brief: the circle's order
  const BOTH = JSON.stringify({ d: { 1: 2, 2: 2 }, q: { 1: 'same', 2: 'same' } });
  const leadOf = (run) => (run.run.text.includes(BW.BW2_DIRECT_MUFTI + 'ابن باز') ? 'top' : run.run.text.includes(BW.BW2_DIRECT_MUFTI + 'محمد صالح المنجد') ? 'youth' : 'none');
  const order = await drive({ rows: [YOUTH, TOP], judge: BOTH });
  ok('two stored fatwas both said to be the answer: in the brief tier the one at the top of the circle opens it, whatever the order they came in', leadOf(order) === 'top' && order.run.telemetry.directFatwa === true, leadOf(order));
  ok('BRAIND2_P3A=off: the first the judge named opens it, as in batch 1', leadOf(await drive({ rows: [YOUTH, TOP], judge: BOTH, env: OFF })) === 'youth');
  ok('the detailed tier keeps the judge\'s own order', leadOf(await drive({ rows: [YOUTH, TOP], judge: BOTH, mode: 'deep' })) === 'youth');
  const bodies = await drive({ rows: [YOUTH, BODY], judge: BOTH });
  ok('...the collective bodies before the names', bodies.run.text.includes(BW.BW2_DIRECT_MUFTI + 'فتاوى اللجنة الدائمة'), oneLine(bodies.run.text).slice(0, 160));

  // 4. the last step
  const NONE = JSON.stringify({ d: { 1: 0, 2: 0, 3: 0, 4: 0 } });
  const none = await drive({ rows: ROWS, judge: NONE });
  ok('nothing in the stores answers a brief question: the turn carries the ladder\'s last step, the closed mark the answer log reads', none.run.telemetry.briefLadder === B2.B2_BRIEF_NOT_FOUND && B2.B2_BRIEF_NOT_FOUND === 5
    && none.run.writerCalls === 0);
  ok('...and no ruling of Ezik\'s own is written under it: the turn ends on the not-found sentence or is handed on, with no answer text', !none.run.text.includes('جمهور') && !none.run.text.includes('الطهارة'), oneLine(none.run.text).slice(0, 200));
  const noneDeep = await drive({ rows: ROWS, mode: 'deep', judge: NONE });
  ok('the mark is the brief tier\'s: a detailed turn with nothing kept carries none', noneDeep.run.telemetry.briefLadder === undefined && (await drive({ rows: ROWS, env: OFF, judge: NONE })).run.telemetry.briefLadder === undefined);
  ok('the mark\'s causes are a closed list: no row, none kept, the writer\'s own "not covered"', JSON.stringify(B2.B2_BRIEF_NOT_FOUND_REASONS) === JSON.stringify(['no_rows', 'judge_none', 'marker']));
  const noRows = await drive({ rows: [] });
  ok('no row came back at all: the last step', noRows.run.telemetry.briefLadder === 5, String(noRows.run.telemetry.briefLadder));
  const judgeFailed = await drive({ rows: ROWS, judge: 'not json at all' });
  ok('a reader model that failed is not "nothing found": no mark', judgeFailed.run.telemetry.briefLadder !== 5, String(judgeFailed.run.telemetry.briefLadder) + ' ' + String(judgeFailed.run.telemetry.judgeOutcome));
  // the turn handed on: the note the next path reads, and that path's instruction
  {
    const SSE = await esm('lib/finalized-sse-writer.js');
    const ASK = await esm('api/ask.js');
    const handed = async (mode, env = {}, judge = NONE) => {
      const target = { writes: [], ended: 0, headers: {}, statusCode: 200, status(c) { this.statusCode = c; return this; }, setHeader(k, v) { this.headers[k] = v; }, write(c) { this.writes.push(String(c)); return true; }, end() { this.ended += 1; }, flushHeaders() {} };
      const facade = SSE.createFinalizedSseResponse(target, { finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [] }) });
      return BW.runBw2Turn({ question: Q, messages: [{ role: 'user', content: Q }], mode, band: 'adult', system: 'SYSTEM', model: 'guard-writer', maxTokens: 4096,
        providerUrl: 'https://api.anthropic.invalid/v1/messages', headers: {}, libFlagValue: 'off', libToken: '', lessonsToken: '', takhrijWired: false,
        cards: { buildSourceTag: ASK.buildSourceTag, buildBookTag: ASK.buildBookTag, encyclopediaCards: false, max: 3 }, wire: BW.createBw2Wire(facade), requestStartedAt: Date.now(),
        env: { BW2_RETRIEVAL_MS: '400', BW2_JUDGE_MS: '400', ...env }, runtime: 'STORED_FIQH', continueWhenNotCovered: true,
        deps: {
          runTool: async (name) => (name === 'search_fatawa' ? { text: '', added: [TOP], calls: 1 } : { text: '', added: [], calls: 0 }),
          searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, warmEncyclopedia: () => true,
          ask: async () => judge, callWriter: async ({ onText, body }) => { onText(WRITER); return { stop_reason: 'end_turn', usage: {}, body }; },
        } });
    };
    const out = await handed('brief', {}, JSON.stringify({ d: { 1: 0 } }));
    ok('handed on from the last step, the turn carries the note for the next path', out.continued === true && out.handOver && out.handOver.briefNotFound === true && out.telemetry.briefLadder === 5,
      JSON.stringify({ continued: out.continued, note: out.handOver && out.handOver.briefNotFound, mark: out.telemetry.briefLadder, why: out.telemetry.continued }));
    const outDeep = await handed('deep', {}, JSON.stringify({ d: { 1: 0 } }));
    const outOff = await handed('brief', OFF, JSON.stringify({ d: { 1: 0 } }));
    ok('...a detailed turn handed on carries none, and none with BRAIND2_P3A=off', outDeep.continued === true && outDeep.handOver.briefNotFound === undefined && outOff.continued === true && outOff.handOver.briefNotFound === undefined);
  }
  const loop = read('lib/free-brain/loop.js');
  ok('the next path adds the last step\'s instruction to its own only on that note', count(loop, 'handOver.briefNotFound === true') === 1 && count(loop, 'B2_BRIEF_LAST_STEP') === 3
    && loop.indexOf('handOver.briefNotFound === true') > loop.indexOf('let system = suppliedSystem;'));
  ok('the instruction says the four things the owner decided: only a passage on this matter, one plain line, the nearest passage on a source\'s own tie, the referral -- and no analogy',
    ['ONLY from a passage that states the ruling of THIS matter', 'one plain line', 'ONLY if a source itself ties it', 'people of knowledge', 'analogy of your own'].every((w) => B2.B2_BRIEF_LAST_STEP.includes(w)));
  ok('the answer log reads the mark as ONE closed flag, and nothing of the question', count(read('api/ask.js'), "t.briefLadder === 5 ? 'brief_not_found' : ''") === 1);

  // 5. the seats
  const src = read('lib/before-writing-v2.js');
  ok('the rule sits behind its own switch, read once for the turn; the judge is told the turn\'s tier; the ladder reads no word of the question',
    count(src, "const briefLadderOn = bw2BriefTier(mode) && b2RuleOn('P3A', env);") === 1 && count(src, 'tier: mode,') === 1 && count(src, 'system: bw2JudgeSystem(env, tier), user,') === 1
    && !/briefLadderStep\([^)]*question/u.test(src));
};

// ---- rule P2A: the matter is asked of each school's own books, in the jurists' term ------------------------------------------
// STAND-INS: the reading is hand-written (taken through the tree's own parse / validate / readingOf) and the library's rows
// are hand-written; no library and no model was called here. What the rule does on the real library is measured apart
// (BRAIN-D-B2-evidence/p2-measure-*.json).
RULES.P2A = async ({ B2, BW, RP }) => {
  const MB = await esm('lib/madhhab-books.js');
  const CAT = await esm('lib/data/madhhab-catalog.js');
  const LS = await esm('lib/lib-service.js');
  const LC = await esm('lib/lib-contract.js');
  const SCHOOLS = ['hanafi', 'maliki', 'shafii', 'hanbali'];
  const MATTER = 'التوكيل بالخصومة';
  const BAB = 'كتاب الوكالة';
  const Q = 'ما أقوال المذاهب الأربعة فيمن يوكّل محاميًا عنه في الدعوى دون موافقة خصمه؟';
  const Q_ONE = 'ما حكم أن يوكّل الرجل محاميًا عنه في الدعوى دون موافقة خصمه عند المالكية؟';
  const Q_NONE = 'هل يصح أن يوكّل الرجل محاميًا عنه في الدعوى دون موافقة خصمه؟';
  const READING = matterReading(RP, Q, { kind: 'views', matter: MATTER, bab: BAB, limits: [{ k: 'four', t: 'المذاهب الأربعة' }], asks: 'views' });
  const ONE = matterReading(RP, Q_ONE, { kind: 'ruling', matter: MATTER, bab: BAB, limits: [{ k: 'school', t: 'عند المالكية' }], asks: 'ruling' });
  const NONE = matterReading(RP, Q_NONE, { kind: 'ruling', matter: MATTER, bab: BAB, asks: 'ruling' });
  const VIEWS = matterReading(RP, Q_NONE, { kind: 'views', matter: MATTER, bab: BAB, asks: 'views' });
  const MEANING = matterReading(RP, Q_NONE, { kind: 'definition', matter: MATTER, asks: 'meaning' });
  const OFF = { BRAIND2_P2A: 'off' };

  // 1. the switch, and the reading step's key
  ok('the rule has its own switch, on unless it says off', B2.B2_RULES.includes('P2A') && B2.b2RuleOn('P2A', {}) && !B2.b2RuleOn('P2A', OFF));
  const sysOn = RP.requestPlanSystem({});
  const sysOff = RP.requestPlanSystem(OFF);
  ok('the reading step is told to name the fiqh book and chapter, in the jurists\' words, only while the setting is on',
    sysOn === sysOff + '\n' + RP.REQUEST_PLAN_BAB_SYSTEM && !sysOff.includes('"bab"') && /jurists/u.test(RP.REQUEST_PLAN_BAB_SYSTEM));
  ok('and not without the matter keys it stands on', RP.requestPlanSystem({ BRAIND2_P1: 'off' }) === RP.requestPlanSystem({ BRAIND2_P1: 'off', BRAIND2_P2A: 'off' }));
  ok('the reading carries the chapter it was given, beside the matter', !!READING && READING.parts[0].bab === BAB && B2.b2MatterOf(READING, {})[0].bab === BAB);
  const noMatter = matterReading(RP, Q_NONE, { kind: 'ruling', bab: BAB, asks: 'ruling' });
  ok('a chapter with no matter is not kept', !!noMatter && noMatter.parts[0].bab === undefined);

  // 2. what the library is asked, by what the reading says and by the tier
  const asksBrief = BW.bw2MatterAsks(READING, 'brief', {});
  ok('the four schools asked: the four, the matter in the reading\'s wording, two rows a school in the brief tier',
    asksBrief.length === 1 && asksBrief[0].schools.join() === SCHOOLS.join() && asksBrief[0].rows === 2 && asksBrief[0].query === MATTER);
  ok('three rows a school in the detailed and scholar tiers', BW.bw2MatterAsks(READING, 'deep', {})[0].rows === 3 && BW.bw2MatterAsks(READING, 'scholar', {})[0].rows === 3);
  ok('one school named by the reading: that school alone', !!ONE && BW.bw2MatterAsks(ONE, 'brief', {})[0].schools.join() === 'maliki');
  ok('no school asked, a ruling asked: the comparative books alone, in every tier',
    !!NONE && ['brief', 'deep', 'scholar'].every((tier) => { const a = BW.bw2MatterAsks(NONE, tier, {}); return a.length === 1 && a[0].schools.length === 0; }));
  ok('the views asked, no school named: the comparative books in the brief tier, the four schools\' books in the detailed and scholar tiers',
    !!VIEWS && BW.bw2MatterAsks(VIEWS, 'brief', {})[0].schools.length === 0 && BW.bw2MatterAsks(VIEWS, 'deep', {})[0].schools.length === 4 && BW.bw2MatterAsks(VIEWS, 'scholar', {})[0].schools.length === 4);
  ok('a part that is not a matter of fiqh is not asked of the fiqh books', !!MEANING && BW.bw2MatterAsks(MEANING, 'deep', {}).length === 0);
  ok('nothing is asked with the rule off, with the matter keys off, or with no reading',
    BW.bw2MatterAsks(READING, 'brief', OFF).length === 0 && BW.bw2MatterAsks(READING, 'brief', { BRAIND2_P1: 'off' }).length === 0 && BW.bw2MatterAsks(null, 'brief', {}).length === 0);

  // 3. a school's own books
  ok('a school\'s own books are its category of the catalogue, its primary book first, at most 100 ids',
    SCHOOLS.every((key) => { const ids = MB.schoolBookIds(key); const primary = MB.MADHHAB_BOOKS_PRIMARY.find((m) => m.key === key); return ids.length > 10 && ids.length <= 100 && ids[0] === primary.bookId && new Set(ids).size === ids.length && ids.every((id) => CAT.CATALOG_SCHOOL[id] === key); })
    && MB.schoolBookIds('other').length === 0);

  // 4. the library client keeps a hit's chapter path only for a caller that asks, and never in what a reader is shown
  {
    const hit = { atom_id: 'P2A-GUARD-ATOM', subject_id: 'FC-003532', book_title: 'كتاب', author: 'مؤلف', text: 'نص الصفحة', page_citable: true, volume: 6, page_start: 20, page_end: 20, numbering: 'print', heading_path: ['كتاب الوكالة', 'فصل'], heading_kind: 'chapter', score: 3 };
    const fetchImpl = async (url) => ({ ok: true, status: 200, url: String(url), redirected: false, headers: { get: (h) => (String(h).toLowerCase() === 'content-type' ? 'application/json' : null) }, text: async () => JSON.stringify({ hits: [hit] }) });
    const plain = await LS.searchLibrary('وكالة خصومة', { flagValue: 'on', token: 'guard', fetchImpl });
    const asked = await LS.searchLibrary('وكالة خصومة', { flagValue: 'on', token: 'guard', fetchImpl, keepHeading: true });
    const stripped = asked.records.map((rec) => { const copy = { ...rec }; delete copy.headingPath; return copy; });
    ok('a hit\'s chapter path rides on the record when the caller asks for it', asked.ok === true && asked.records.length === 1 && JSON.stringify(asked.records[0].headingPath) === JSON.stringify(hit.heading_path));
    ok('and a caller that does not ask gets the record it always got; the provenance a reader is shown is unchanged either way',
      plain.ok === true && plain.records.length === 1 && plain.records[0].headingPath === undefined && JSON.stringify(plain.records) === JSON.stringify(stripped) && asked.records[0].provenance.heading_path === undefined);
    void LC;
  }

  // 5. which rows are kept, in which order
  const ask = asksBrief[0];
  const ON_MATTER = 'قال: ويجوز التوكيل بالخصومة من غير رضا الخصم عند أبي يوسف ومحمد، وقال أبو حنيفة: لا يجوز إلا برضاه.';
  const OTHER = 'ومن اشترى ثوبًا فوجد به عيبًا فله رده على بائعه، وليس له إمساكه وأخذ النقصان.';
  const rowOf = (id, book, text, headingPath) => ({ kind: 'lib_book', recordId: 'lib:' + book + ':' + id, subjectId: book, bookTitle: 'كتاب ' + book, title: 'كتاب ' + book, publisher: 'مؤلف', author: 'مؤلف', url: '', text, fullText: text, locator: '', ...(headingPath ? { headingPath } : {}) });
  const R1 = rowOf('r1', 'BOOK-A', OTHER, ['كتاب البيوع', 'باب خيار العيب']);
  const R2 = rowOf('r2', 'BOOK-A', ON_MATTER, ['كتاب أدب القاضي']);
  const R3 = rowOf('r3', 'BOOK-B', ON_MATTER, ['كتاب الوكالة', 'فصل في التوكيل بالخصومة']);
  const R4 = rowOf('r4', 'BOOK-C', OTHER, ['كتاب الوكالة']);
  const st = (row) => BW.matterStanding(row, ask);
  const idOf = (row) => String(row.recordId).split(':').pop();
  ok('a page is read against the matter three ways: its text carries the matter\'s terms, its heading path carries them, its path is under the chapter named',
    JSON.stringify([st(R1), st(R2), st(R3), st(R4)]) === JSON.stringify([{ text: false, heading: false, chapter: false }, { text: true, heading: false, chapter: false }, { text: true, heading: true, chapter: true }, { text: false, heading: false, chapter: true }]));
  ok('kept first: a page on the matter under its own heading, then a page on the matter, then a page under the chapter; one page of each book before a second of any',
    BW.orderMatterRows([R1, R2, R3, R4], ask).map(idOf).join() === 'r3,r2,r4,r1');

  // 6. the gather: one call per school asked, in that school's own books, and one for the comparative books
  const calls = [];
  const schoolOfIds = (ids) => SCHOOLS.find((key) => JSON.stringify(MB.schoolBookIds(key)) === JSON.stringify(ids)) || '';
  const runTool = async (name, input, ctx) => {
    calls.push({ name, query: String(input && input.query), bookIds: Array.isArray(ctx.bookIds) ? [...ctx.bookIds] : null, keepHeading: ctx.keepHeading === true, cap: ctx.resultCap });
    if (name === 'search_library' && ctx.keepHeading === true) {
      const school = schoolOfIds(ctx.bookIds);
      const ids = school ? MB.schoolBookIds(school) : [...MB.COMPARATIVE_BOOK_IDS, MB.COMPARATIVE_BOOK_IDS[0]];
      const tag = school || 'cmp';
      // the service's order: a page off the matter first, then two pages on it in two books, then a page under the chapter
      ctx.table.add({ ...rowOf(tag + '-1', ids[0], OTHER, ['كتاب البيوع']) });
      ctx.table.add({ ...rowOf(tag + '-2', ids[0], ON_MATTER, ['كتاب أدب القاضي']) });
      ctx.table.add({ ...rowOf(tag + '-3', ids[1], ON_MATTER, ['كتاب الوكالة', 'فصل في التوكيل بالخصومة']) });
      ctx.table.add({ ...rowOf(tag + '-4', ids[2], OTHER, ['كتاب الوكالة']) });
    }
    return { text: '', added: [], calls: 1 };
  };
  const gdeps = { runTool, searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, warmEncyclopedia: async () => true, scholarBooksOf: async () => null };
  const gbase = { question: Q, libFlagValue: 'on', libToken: 'guard', budgetMs: 5000, encycColdMs: 10, deps: gdeps };
  const without = await BW.gatherBw2(gbase);
  const callsWithout = calls.splice(0);
  const withIt = await BW.gatherBw2({ ...gbase, matter: asksBrief });
  const callsWith = calls.splice(0);
  const matterCalls = callsWith.filter((c) => c.keepHeading);
  const otherCalls = callsWith.filter((c) => !c.keepHeading);
  ok('without a matter the gather asks what it asked, and reports no matter search', callsWithout.every((c) => !c.keepHeading) && without.matter === undefined);
  ok('with a matter the other members are asked exactly as before', JSON.stringify(otherCalls) === JSON.stringify(callsWithout));
  ok('each of the four schools is asked the matter in its own books, and the comparative books once: five calls',
    matterCalls.length === 5 && matterCalls.every((c) => c.name === 'search_library' && c.query === MATTER && c.cap === BW.BW2_MATTER_HITS)
    && SCHOOLS.every((key) => matterCalls.filter((c) => schoolOfIds(c.bookIds) === key).length === 1)
    && matterCalls.filter((c) => JSON.stringify(c.bookIds) === JSON.stringify([...MB.COMPARATIVE_BOOK_IDS])).length === 1);
  const added = withIt.results.library.filter((row) => row.matterSearch === true);
  ok('the rows kept: two a school in the brief tier, each tagged with its school, its heading path and the matter\'s terms',
    SCHOOLS.every((key) => { const own = added.filter((row) => row.madhhab === key); return own.length === 2 && own.every((row) => MB.schoolOfRow(row) === key && Array.isArray(row.headingPath) && JSON.stringify(row.windowTerms) === JSON.stringify(ask.terms)); })
    && added.filter((row) => !row.madhhab).length === 2);
  ok('of the four a call returned, the two on the matter are the ones kept, the one under its own heading first',
    SCHOOLS.every((key) => added.filter((row) => row.madhhab === key).map(idOf).join() === key + '-3,' + key + '-2'));
  ok('the library\'s other rows stand before them, untouched', JSON.stringify(withIt.results.library.slice(0, without.results.library.length)) === JSON.stringify(without.results.library)
    && withIt.results.library.length === without.results.library.length + added.length && withIt.report.library.hits === withIt.results.library.length);
  ok('the gather reports the search: five asked, four schools, the rows it brought', !!withIt.matter && withIt.matter.asked === 5 && withIt.matter.schools === 4 && withIt.matter.rows === added.length && withIt.matter.timedOut === false);
  const deepRound = await BW.gatherBw2({ ...gbase, matter: BW.bw2MatterAsks(READING, 'deep', {}) });
  calls.splice(0);
  ok('three rows a school in the detailed tier: the page under the chapter is the third',
    SCHOOLS.every((key) => deepRound.results.library.filter((row) => row.matterSearch === true && row.madhhab === key).map(idOf).join() === key + '-3,' + key + '-2,' + key + '-4'));
  // a search still out at its bound brings nothing and holds nothing
  {
    const slow = { ...gdeps, runTool: (name, input, ctx) => (ctx.keepHeading === true ? new Promise((resolve) => { setTimeout(() => resolve({ text: '', added: [], calls: 1 }), 400); }) : runTool(name, input, ctx)) };
    const t0 = Date.now();
    const late = await BW.gatherBw2({ ...gbase, deps: slow, matter: asksBrief, matterMs: 40 });
    calls.splice(0);
    ok('a matter search still out at its own bound contributes no row and does not hold the gather to its deadline',
      Date.now() - t0 < 350 && late.results.library.filter((row) => row.matterSearch === true).length === 0 && !!late.matter && late.matter.timedOut === true && late.matter.rows === 0);
  }

  // 7. the judge is shown the heading path, and its window on such a page is taken around the matter's terms
  {
    const filler = Array.from({ length: 60 }, (_, i) => 'وهذا كلام في باب آخر من أبواب الكتاب رقم ' + (i + 1) + ' لا يتصل بما نحن فيه.').join(' ');
    const after = Array.from({ length: 12 }, (_, i) => 'ثم ذكر بعد ذلك فروعًا أخرى رقم ' + (i + 1) + ' ليست من المسألة.').join(' ');
    const long = { ...rowOf('long', MB.schoolBookIds('hanafi')[0], filler + ' ' + ON_MATTER + ' ' + after, ['كتاب الوكالة', 'فصل في التوكيل بالخصومة']) };
    const seen = [];
    const judge = (row) => BW.judgeBw2({ question: Q, rows: [row], ask: async (call) => { seen.push(String(call.user || '')); return JSON.stringify({ d: { 1: 1 } }); }, env: {}, providerUrl: 'https://provider.invalid/v1/messages', headers: {} });
    await judge({ ...long, windowTerms: ask.terms });
    await judge({ ...long });
    ok('the judge is shown the page\'s heading path', seen.length === 2 && seen[0].includes('كتاب الوكالة > فصل في التوكيل بالخصومة'));
    ok('on a page the matter search brought, the judge\'s window is centred on the stretch that carries the matter\'s terms -- the whole sentence that states the ruling, with what stands before and after it; by the reader\'s words it was the page\'s head',
      seen[0].includes(ON_MATTER) && seen[0].includes('لا يتصل بما نحن فيه') && seen[0].includes('ليست من المسألة') && !seen[1].includes('ويجوز التوكيل بالخصومة'));
    ok('the centred window keeps the measure of the judge\'s window', BW.matterWindow(long.text, ask.terms).length <= BW.BW2_WINDOW_CHARS + 4 && BW.matterWindow('نص قصير في التوكيل بالخصومة', ask.terms) === 'نص قصير في التوكيل بالخصومة');
  }

  // 8. the turn: the matter is asked after the reading, once, and nothing else is asked again
  {
    const WRITER = 'اختلف الفقهاء في التوكيل بالخصومة من غير رضا الخصم [1].';
    // the row the gather beside the reading found: a page of a comparative book (a kept encyclopedia row would ask its own
    // book for its position, ITEM Z2 -- a library call that is not this rule's)
    const ENC = rowOf('beside', MB.COMPARATIVE_BOOK_IDS[0], 'ذهب الجمهور إلى جواز التوكيل بالخصومة من غير رضا الخصم.', null);
    const drive = async (env, reading, mode) => {
      const mine = [];
      const users = [];
      const run = await driveTurn({ question: reading === ONE ? Q_ONE : (reading === NONE ? Q_NONE : Q), rows: [ENC], writer: WRITER, env, mode, reading, libOn: true,
        deps: { runTool: async (name, input, ctx) => { const out = await runTool(name, input, ctx); mine.push(calls.pop()); return out; } },
        ask: async (call) => { users.push(String((call && call.user) || '')); return undefined; } });
      return { run, mine, users };
    };
    const on = await drive({}, READING, 'brief');
    ok('in a turn whose gather ran beside the reading, the matter is asked after the reading: five library calls and no other call',
      on.mine.length === 5 && on.mine.every((c) => c.name === 'search_library' && c.keepHeading && c.query === MATTER) && on.run.net.fetch === 0);
    ok('the turn\'s record carries the search: five asked, four schools, eight school rows and two comparative',
      !!on.run.telemetry && on.run.telemetry.matterAsked === 5 && on.run.telemetry.matterSchools === 4 && on.run.telemetry.matterRows === 10 && on.run.telemetry.matterTimedOut === false && Number.isFinite(on.run.telemetry.matterMs));
    ok('the judge is shown the rows the search brought, under their heading paths', on.users.some((user) => user.includes('كتاب الوكالة > فصل في التوكيل بالخصومة')));
    const off = await drive(OFF, READING, 'brief');
    ok('with the rule off the turn asks nothing more and records no matter search', off.mine.length === 0 && off.run.telemetry.matterAsked === undefined && !off.users.some((user) => user.includes('فصل في التوكيل بالخصومة')));
    const one = await drive({}, ONE, 'brief');
    ok('one school named: that school\'s books and the comparative books, two calls', one.mine.length === 2 && one.mine.filter((c) => schoolOfIds(c.bookIds) === 'maliki').length === 1);
    const none = await drive({}, NONE, 'deep');
    ok('no school asked: the comparative books alone, one call', none.mine.length === 1 && JSON.stringify(none.mine[0].bookIds) === JSON.stringify([...MB.COMPARATIVE_BOOK_IDS]));
    const bare = await drive({}, null, 'brief');
    ok('a turn with no reading asks nothing more', bare.mine.length === 0 && bare.run.telemetry.matterAsked === undefined);
  }

  // 9. where the rule sits
  const src = read('lib/before-writing-v2.js');
  const fnAt = src.indexOf('export function bw2MatterAsks(');
  const fn = src.slice(fnAt, src.indexOf(String.fromCharCode(10) + '}' + String.fromCharCode(10), fnAt));
  ok('what is asked is decided from the reading alone: the function is not handed the question and reads no word of it', fn.length > 200 && !/question/u.test(fn) && count(src, 'export function bw2MatterAsks(reading, mode, env = process.env) {') === 1);
  ok('the turn reads the rule once, for every gather of its own', count(src, 'const matterAsks = reading ? bw2MatterAsks(reading, mode, env) : [];') === 1
    && count(src, "...(matterAsks.length ? { matter: matterAsks, matterMs: matterBudgetMs(env) } : {}), ...extra,") === 1);
  ok('the search adds no model call: it is library calls alone', !/callProvider|deps\.ask|callWriter/u.test(src.slice(src.indexOf('const matterTask = (async () => {'), src.indexOf('const tasks = Promise.all([fatwaTask'))));
};

// ---- rule P2B: the chosen place is read as printed pages ------------------------------------------------------------------------
// STAND-INS: the reading, the library's rows and the book's pages are hand-written; no library, no page route and no model
// was called here. What the rule does on the real pages is measured apart (BRAIN-D-B2-evidence/p2b-measure.json).
RULES.P2B = async ({ B2, BW, RP }) => {
  const MB = await esm('lib/madhhab-books.js');
  const LC = await esm('lib/lib-contract.js');
  const SCHOOLS = ['hanafi', 'maliki', 'shafii', 'hanbali'];
  const MATTER = 'التوكيل بالخصومة';
  const BAB = 'كتاب الوكالة';
  const Q = 'ما أقوال المذاهب الأربعة فيمن يوكّل محاميًا عنه في الدعوى دون موافقة خصمه؟';
  const READING = matterReading(RP, Q, { kind: 'views', matter: MATTER, bab: BAB, limits: [{ k: 'four', t: 'المذاهب الأربعة' }], asks: 'views' });
  const OFF = { BRAIND2_P2B: 'off' };
  const HIT = 'قال: ويجوز التوكيل بالخصومة من غير رضا الخصم عند أبي يوسف ومحمد، وقال أبو حنيفة: لا يجوز إلا برضاه إلا أن يكون الموكل مريضًا أو غائبًا مسيرة سفر.';
  const BEFORE = 'ولا بد في الوكالة من أن يكون الموكل ممن يملك التصرف وتلزمه الأحكام.';
  const AFTER = 'وهذا الخلاف في اللزوم لا في الجواز كما نبه عليه الشراح.';
  const NEXT = 'ثم الوكيل بالخصومة وكيل بالقبض عند علمائنا الثلاثة خلافًا لزفر.';
  const THIRD = 'ويبطل التوكيل بعزل الموكل وكيله إذا بلغه العزل.';
  const HEAD_A = ['كتاب الوكالة', 'فصل في التوكيل بالخصومة'];
  const HEAD_B = ['كتاب الوكالة', 'فصل في عزل الوكيل'];
  const titled = (title, text) => '<span class="title">' + title + '</span>\n' + text;
  // one book: page 10 (two records) holds the hit; page 11 goes on under the same heading; page 12 opens another section;
  // page 20 is the last page of volume 2 and the page after it is volume 3
  const bookPages = (extra = {}) => [
    { seq: 30, seqs: [30, 31], vol: 2, page: 10, page_citable: true, numbering: 'print', heading: HEAD_A, body: titled('فصل في التوكيل بالخصومة', BEFORE + ' ' + HIT + ' ' + AFTER), foot: '(1) حاشية المحقق.' },
    { seq: 32, seqs: [32], vol: 2, page: 11, page_citable: true, numbering: 'print', heading: HEAD_A, body: NEXT + ' &amp; تتمته.', foot: '' },
    { seq: 33, seqs: [33], vol: 2, page: 12, page_citable: true, numbering: 'print', heading: HEAD_B, body: titled('فصل في عزل الوكيل', THIRD), foot: '' },
    { seq: 34, seqs: [34], vol: 2, page: 13, page_citable: true, numbering: 'print', heading: HEAD_B, body: THIRD, foot: '' },
    { seq: 50, seqs: [50], vol: 2, page: 20, page_citable: true, numbering: 'print', heading: HEAD_A, body: HIT, foot: '' },
    { seq: 51, seqs: [51], vol: 3, page: 1, page_citable: true, numbering: 'print', heading: HEAD_A, body: NEXT, foot: '' },
    ...Object.values(extra),
  ];
  const readerOf = (pages, reads, how = {}) => async (at, options = {}) => {
    reads.push({ ...at, signal: !!(options && options.signal) });
    if (how.fail) return { ok: false, reason: how.fail };
    const page = at.seq ? pages.find((p) => p.seqs[0] === at.seq) : pages.find((p) => p.page === at.page && (at.vol === undefined || p.vol === at.vol));
    if (!page) return { ok: false, reason: at.seq ? 'lib_page_end' : 'lib_page_not_found' };
    return { ok: true, bookId: at.bookId, total: 100, exact: how.inexact !== true, page };
  };
  const BOOK = MB.schoolBookIds('hanafi')[0];
  const span = (volume, pageStart, pageEnd) => ({ volume: String(volume), pageStart: String(pageStart), pageEnd: String(pageEnd) });
  const locatorOf = (s) => ['ج' + s.volume, s.pageStart === s.pageEnd ? 'ص' + s.pageStart : 'ص' + s.pageStart + '-' + s.pageEnd].join(' · ');
  const rowOf = (id, book, text, at, headingPath) => ({ kind: 'lib_book', recordId: 'lib:' + book + ':' + id, subjectId: book, bookTitle: 'كتاب ' + book, title: 'كتاب ' + book + (at ? ' · ' + locatorOf(at) : ''), publisher: 'مؤلف', author: 'مؤلف', url: '', text, fullText: text,
    locator: at ? locatorOf(at) : '', locatorSpan: at || { volume: '', pageStart: '', pageEnd: '' }, ...(headingPath ? { headingPath } : {}) });
  const ROW = rowOf('hit', BOOK, HIT, span(2, 10, 10), HEAD_A);

  // 1. the switch and the measure of a place, by tier
  ok('the rule has its own switch, on unless it says off', B2.B2_RULES.includes('P2B') && B2.b2RuleOn('P2B', {}) && !B2.b2RuleOn('P2B', OFF));
  ok('the measure of a place by tier: its own page in brief, one page more in detailed, three in scholar; 3000, 6000 and 9000 letters shown',
    JSON.stringify([BW.bw2PlaceMeasure('brief', {}), BW.bw2PlaceMeasure('deep', {}), BW.bw2PlaceMeasure('scholar', {})]) === JSON.stringify([{ after: 0, chars: 3000 }, { after: 1, chars: 6000 }, { after: 3, chars: 9000 }])
    && BW.bw2PlaceMeasure('brief', OFF) === null);
  const asksBrief = BW.bw2MatterAsks(READING, 'brief', {});
  const asksDeep = BW.bw2MatterAsks(READING, 'deep', {});
  ok('what the library is asked for a matter carries that measure, and nothing of it with the rule off',
    JSON.stringify(asksBrief[0].pages) === JSON.stringify({ after: 0, chars: 3000 }) && JSON.stringify(asksDeep[0].pages) === JSON.stringify({ after: 1, chars: 6000 })
    && BW.bw2MatterAsks(READING, 'brief', OFF)[0].pages === undefined && BW.bw2MatterAsks(READING, 'brief', OFF)[0].rows === asksBrief[0].rows);

  // 2. one row read as printed pages
  {
    let reads = [];
    const brief = await BW.readPlacePages(ROW, { readPage: readerOf(bookPages(), reads), after: 0 });
    ok('the row\'s own printed page is asked for by its book, volume and page, once', reads.length === 1 && reads[0].bookId === BOOK && reads[0].page === 10 && reads[0].vol === 2);
    ok('the row then carries the page whole, in its own letters: what stands before the hit and after it, the heading as text, no markup, no footnote',
      brief.pages === 1 && brief.row.pageWhole === true && brief.row.fullText.includes(BEFORE) && brief.row.fullText.includes(HIT) && brief.row.fullText.includes(AFTER)
      && brief.row.fullText.startsWith('فصل في التوكيل بالخصومة') && !brief.row.fullText.includes('<span') && !brief.row.fullText.includes('حاشية المحقق'));
    ok('its page is recorded, its locator and its card passage are what they were', JSON.stringify(brief.row.placePages) === JSON.stringify([{ vol: 2, page: 10, seq: 30, chars: brief.row.fullText.length }])
      && brief.row.locator === ROW.locator && brief.row.title === ROW.title && brief.row.text === ROW.text && JSON.stringify(brief.row.locatorSpan) === JSON.stringify(ROW.locatorSpan));
    ok('the row handed in is not changed', ROW.fullText === HIT && ROW.pageWhole === undefined);
    reads = [];
    const deep = await BW.readPlacePages(ROW, { readPage: readerOf(bookPages(), reads), after: 1 });
    ok('one page more: the page after is asked for by the record after the page\'s last, and joined while the heading is the same',
      deep.pages === 2 && reads.length === 2 && reads[1].seq === 32 && deep.row.fullText.includes(HIT) && deep.row.fullText.includes(NEXT) && deep.row.fullText.includes('& تتمته'));
    ok('the locator then names the pages read, in the card\'s own print, and the title with it',
      deep.row.locator === 'ج2 · ص10-11' && JSON.stringify(deep.row.locatorSpan) === JSON.stringify(span(2, 10, 11)) && deep.row.title === 'كتاب ' + BOOK + ' · ج2 · ص10-11');
    reads = [];
    const scholar = await BW.readPlacePages(ROW, { readPage: readerOf(bookPages(), reads), after: 3 });
    ok('three pages more are asked only while the heading is the same: the page that opens another section is read and not joined, and nothing after it is asked',
      scholar.pages === 2 && reads.length === 3 && !scholar.row.fullText.includes(THIRD) && scholar.row.locator === 'ج2 · ص10-11');
    reads = [];
    const lastOfVolume = await BW.readPlacePages(rowOf('v', BOOK, HIT, span(2, 20, 20), HEAD_A), { readPage: readerOf(bookPages(), reads), after: 1 });
    ok('a page of the next volume is not joined', lastOfVolume.pages === 1 && !lastOfVolume.row.fullText.includes(NEXT) && lastOfVolume.row.locator === 'ج2 · ص20');
    reads = [];
    const twoPages = await BW.readPlacePages(rowOf('two', BOOK, HIT + ' ' + NEXT, span(2, 10, 11), HEAD_A), { readPage: readerOf(bookPages(), reads), after: 0 });
    ok('a hit that lies on two printed pages is read as its two pages, in every tier', twoPages.pages === 2 && twoPages.row.fullText.includes(BEFORE) && twoPages.row.fullText.includes(NEXT) && twoPages.row.locator === 'ج2 · ص10-11');
    reads = [];
    const elsewhere = rowOf('else', BOOK, 'ومن اشترى ثوبًا فوجد به عيبًا فله رده على بائعه، وليس له أن يمسكه ويأخذ النقصان إلا برضا البائع.', span(2, 10, 10), HEAD_A);
    const notHolding = await BW.readPlacePages(elsewhere, { readPage: readerOf(bookPages(), reads), after: 0 });
    ok('a page that does not hold the hit leaves the row as it arrived', notHolding.pages === 0 && notHolding.reason === 'not_holding' && notHolding.row === elsewhere);
    const inexact = await BW.readPlacePages(ROW, { readPage: readerOf(bookPages(), [], { inexact: true }), after: 0 });
    const refused = await BW.readPlacePages(ROW, { readPage: readerOf(bookPages(), [], { fail: 'lib_http_429' }), after: 0 });
    const thrown = await BW.readPlacePages(ROW, { readPage: async () => { throw new Error('down'); }, after: 0 });
    ok('a page the service does not place exactly, a refused read and a failed read leave the row as it arrived, with the reason',
      inexact.row === ROW && inexact.reason === 'not_placed' && refused.row === ROW && refused.reason === 'lib_http_429' && thrown.row === ROW && thrown.reason === 'not_placed');
    reads = [];
    const noPage = await BW.readPlacePages(rowOf('np', BOOK, HIT, null, HEAD_A), { readPage: readerOf(bookPages(), reads), after: 1 });
    const longHit = await BW.readPlacePages(rowOf('lh', BOOK, HIT, span(2, 10, 12), HEAD_A), { readPage: readerOf(bookPages(), reads), after: 1 });
    ok('a row with no printed page, and a hit that lies on three pages, are not asked for at all', reads.length === 0 && noPage.reason === 'no_page' && noPage.pages === 0 && longHit.reason === 'long_hit' && longHit.pages === 0);
    const big = Array.from({ length: 700 }, (_, i) => 'كلمة' + i + ' من الصفحة الطويلة').join(' ');
    const longPage = bookPages().map((p) => (p.page === 10 ? { ...p, body: HIT + ' ' + big } : p));
    const cut = await BW.readPlacePages(ROW, { readPage: readerOf(longPage, []), after: 0 });
    ok('a page longer than a page\'s measure is cut at its last whole word', cut.pages === 1 && cut.row.fullText.length <= BW.BW2_PAGE_CHARS && cut.row.fullText.length > BW.BW2_PAGE_CHARS - 40 && /الطويلة$|\d$|من$|الصفحة$/u.test(cut.row.fullText));
    ok('the hit is looked for by its first letters or its last, spaces and marks aside', BW.pageHoldsHit('أولٌ  ' + HIT + ' آخر', HIT.replace(/\s+/gu, '  ')) && !BW.pageHoldsHit(BEFORE, HIT) && !BW.pageHoldsHit(HIT, 'قال'));
  }

  // 3. the gather: the first row kept of every call is the place read
  const calls = [];
  const schoolOfIds = (ids) => SCHOOLS.find((key) => JSON.stringify(MB.schoolBookIds(key)) === JSON.stringify(ids)) || '';
  const OTHER = 'ومن اشترى ثوبًا فوجد به عيبًا فله رده على بائعه، وليس له أن يمسكه ويأخذ النقصان إلا برضا البائع.';
  const runTool = async (name, input, ctx) => {
    calls.push({ name, query: String(input && input.query), keepHeading: ctx.keepHeading === true });
    if (name === 'search_library' && ctx.keepHeading === true) {
      const school = schoolOfIds(ctx.bookIds);
      const ids = school ? MB.schoolBookIds(school) : [...MB.COMPARATIVE_BOOK_IDS];
      const tag = school || 'cmp';
      ctx.table.add(rowOf(tag + '-1', ids[0], OTHER, span(2, 13, 13), ['كتاب البيوع']));
      ctx.table.add(rowOf(tag + '-2', ids[0], HIT, span(2, 10, 10), HEAD_A));
      ctx.table.add(rowOf(tag + '-3', ids[1], HIT, span(2, 10, 10), HEAD_A));
    }
    return { text: '', added: [], calls: 1 };
  };
  const gdeps = (readPage) => ({ runTool, searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, warmEncyclopedia: async () => true, scholarBooksOf: async () => null, ...(readPage ? { readPage } : {}) });
  const gbase = { question: Q, libFlagValue: 'on', libToken: 'guard', budgetMs: 5000, encycColdMs: 10 };
  {
    let reads = [];
    const brief = await BW.gatherBw2({ ...gbase, deps: gdeps(readerOf(bookPages(), reads)), matter: asksBrief });
    const lib = brief.results.library.filter((r) => r.matterSearch === true);
    ok('in the brief tier one place a call is read, one page each: five reads for the four schools and the comparative books',
      reads.length === 5 && reads.every((r) => r.page === 10 && r.signal === true) && lib.filter((r) => r.pageWhole === true).length === 5 && lib.length === 10);
    ok('the place is the first row kept of the call; the second row stays the hit it was',
      SCHOOLS.every((key) => { const mine = lib.filter((r) => r.madhhab === key); return mine.length === 2 && mine[0].pageWhole === true && mine[0].fullText.includes(BEFORE) && mine[0].placeChars === 3000 && mine[1].pageWhole === undefined && mine[1].fullText === HIT; }));
    ok('no row keeps the working mark of a place', lib.every((r) => r.placeOf === undefined));
    ok('the gather reports the reads', JSON.stringify({ ...brief.matter.pages, ms: 0 }) === JSON.stringify({ places: 5, read: 5, pages: 5, ms: 0, timedOut: false }));
    reads = [];
    const deep = await BW.gatherBw2({ ...gbase, deps: gdeps(readerOf(bookPages(), reads)), matter: asksDeep });
    ok('in the detailed tier each place is its page and the page after: ten reads, ten pages, and the locator names both',
      reads.length === 10 && deep.matter.pages.pages === 10 && deep.results.library.filter((r) => r.pageWhole === true).every((r) => r.locator === 'ج2 · ص10-11' && r.placeChars === 6000));
    reads = [];
    const off = await BW.gatherBw2({ ...gbase, deps: gdeps(readerOf(bookPages(), reads)), matter: BW.bw2MatterAsks(READING, 'brief', OFF) });
    ok('with the rule off no page is asked for and the rows are the hits', reads.length === 0 && off.matter.pages === undefined && off.results.library.every((r) => r.pageWhole === undefined));
    reads = [];
    const refusedAll = await BW.gatherBw2({ ...gbase, deps: gdeps(readerOf(bookPages(), reads, { fail: 'lib_http_429' })), matter: asksBrief });
    ok('reads the service refuses leave every row as it arrived, and the reason is counted',
      refusedAll.results.library.every((r) => r.pageWhole === undefined) && refusedAll.matter.pages.read === 0 && refusedAll.matter.pages.notRead.lib_http_429 === 5 && refusedAll.matter.rows === 10);
    const aborted = [];
    const slow = (at, options = {}) => new Promise((resolve) => { if (options.signal) options.signal.addEventListener('abort', () => { aborted.push(1); resolve({ ok: false, reason: 'lib_unreachable' }); }); });
    const t0 = Date.now();
    const late = await BW.gatherBw2({ ...gbase, deps: gdeps(slow), matter: asksBrief, matterMs: 60 });
    ok('pages still out at the matter search\'s bound are dropped: the rows are the hits, the reads are called off, the gather is not held',
      Date.now() - t0 < 1500 && late.matter.pages.timedOut === true && late.matter.pages.read === 0 && late.results.library.filter((r) => r.matterSearch).length === 10 && late.results.library.every((r) => r.pageWhole === undefined) && aborted.length === 5);
    // with no reader handed in, the pages are asked of the library's own public page routes
    const seen = [];
    const realFetch = globalThis.fetch;
    globalThis.fetch = async (url, init = {}) => { seen.push({ url: String(url), method: String((init && init.method) || 'GET'), headers: Object.keys((init && init.headers) || {}).map((h) => h.toLowerCase()) }); return { ok: false, status: 503, url: String(url), headers: { get: () => 'application/json' }, text: async () => '{}' }; };
    let viaFetch = null;
    try { viaFetch = await BW.gatherBw2({ ...gbase, deps: gdeps(null), matter: asksBrief }); } finally { globalThis.fetch = realFetch; }
    ok('with no reader handed in, the pages are asked of the library\'s public page routes: GET, the locate route, no token and no key in the request',
      seen.length === 5 && seen.every((c) => c.url.startsWith(LC.LIB_BASE + '/lib/v1/books/') && c.url.includes('/locate?page=10&vol=2') && c.method === 'GET' && c.headers.join() === 'accept' && !c.url.includes('guard'))
      && viaFetch.matter.pages.read === 0 && viaFetch.matter.pages.notRead.lib_http_503 === 5);
  }

  // 4. what the judge and the writer are shown of a place
  {
    const pad = (n, word) => Array.from({ length: n }, (_, i) => word + ' ' + (i + 1) + '.').join(' ');
    const shortPlace = { ...ROW, fullText: pad(60, 'وهذا تمهيد في أول الصفحة رقم') + ' ' + HIT + ' ' + pad(40, 'وهذه تتمة في آخر الصفحة رقم'), pageWhole: true, placeChars: 6000, windowTerms: asksBrief[0].terms };
    const longPlace = { ...ROW, fullText: pad(260, 'وهذا تمهيد في أول الصفحة رقم') + ' ' + HIT + ' ' + pad(260, 'وهذه تتمة في آخر الصفحة رقم'), pageWhole: true, placeChars: 3000, windowTerms: asksBrief[0].terms };
    const seen = [];
    const judge = (row) => BW.judgeBw2({ question: Q, rows: [row], ask: async (call) => { seen.push(String(call.user || '')); return JSON.stringify({ d: { 1: 1 } }); }, env: {}, providerUrl: 'https://provider.invalid/v1/messages', headers: {} });
    await judge(shortPlace);
    await judge(longPlace);
    await judge({ ...shortPlace, pageWhole: undefined, placeChars: undefined });
    ok('a place that fits the tier\'s measure is shown to the judge whole: its first line and its last, not a window of 900 letters',
      shortPlace.fullText.length > 2 * BW.BW2_WINDOW_CHARS && seen[0].includes('وهذا تمهيد في أول الصفحة رقم 1.') && seen[0].includes(HIT) && seen[0].includes('وهذه تتمة في آخر الصفحة رقم 40.'));
    ok('a place longer than the measure is shown as the stretch of that measure around the matter\'s terms',
      longPlace.fullText.length > 9000 && seen[1].includes(HIT) && !seen[1].includes('وهذا تمهيد في أول الصفحة رقم 1.') && !seen[1].includes('وهذه تتمة في آخر الصفحة رقم 260.')
      && BW.matterWindow(longPlace.fullText, longPlace.windowTerms, 3000).length <= 3004 && BW.matterWindow(longPlace.fullText, longPlace.windowTerms, 3000).length > 2700);
    ok('a row that is not a place read keeps the judge\'s window', !seen[2].includes('وهذا تمهيد في أول الصفحة رقم 1.') && seen[2].includes(HIT));
    const whole = BW.selectPinnedText({ ...shortPlace }, Q);
    const stretch = BW.selectPinnedText({ ...longPlace, placeChars: 6000 }, Q);
    const briefStretch = BW.selectPinnedText({ ...longPlace }, Q);
    ok('the writer is shown a place that fits a row whole, and of a longer place the stretch around the matter\'s terms within the tier\'s measure (never less than a row\'s)',
      whole === shortPlace.fullText && stretch.includes(HIT) && stretch.length <= 6004 && stretch.length > 5400 && briefStretch.includes(HIT) && briefStretch.length <= BW.BW_ROW_CHARS + 4 && briefStretch.length > BW.BW_ROW_CHARS - 300);
  }

  // 5. the turn
  {
    const WRITER = 'اختلف الفقهاء في التوكيل بالخصومة من غير رضا الخصم [1].';
    const BESIDE = rowOf('beside', MB.COMPARATIVE_BOOK_IDS[0], 'ذهب الجمهور إلى جواز التوكيل بالخصومة من غير رضا الخصم.', null, null);
    const drive = async (env, mode) => {
      const reads = [];
      const users = [];
      const run = await driveTurn({ question: Q, rows: [BESIDE], writer: WRITER, env, mode, reading: READING, libOn: true,
        deps: { runTool, readPage: readerOf(bookPages(), reads) },
        ask: async (call) => { users.push(String((call && call.user) || '')); return undefined; } });
      return { run, reads, users };
    };
    const on = await drive({}, 'brief');
    ok('in a brief turn the five places are read, one page each, and no other call is made', on.reads.length === 5 && on.run.net.fetch === 0);
    ok('the turn\'s record carries the reads', !!on.run.telemetry && on.run.telemetry.placesAsked === 5 && on.run.telemetry.placesRead === 5 && on.run.telemetry.pagesRead === 5 && on.run.telemetry.pagesTimedOut === false && Number.isFinite(on.run.telemetry.pagesMs));
    ok('the judge is shown what the page says outside the hit', on.users.some((user) => user.includes(BEFORE) && user.includes(AFTER)));
    const deep = await drive({}, 'deep');
    ok('in a detailed turn each place is read with the page after it', deep.reads.length === 10 && deep.run.telemetry.pagesRead === 10 && deep.users.some((user) => user.includes(NEXT)));
    const off = await drive(OFF, 'brief');
    ok('with the rule off the turn reads no page and records none', off.reads.length === 0 && off.run.telemetry.placesAsked === undefined && off.run.telemetry.matterAsked === 5 && !off.users.some((user) => user.includes(BEFORE)));
    ok('the reads add no call to a model', on.users.length === off.users.length);
  }

  // 6. where the rule sits
  const src = read('lib/before-writing-v2.js');
  ok('the page reader is the library client\'s own, asked with the library\'s switch alone: no token goes with a page read',
    count(src, "import { readLibraryPage } from './lib-service.js';") === 1 && count(src, 'readLibraryPage(at, { flagValue: libFlagValue, ...opts })') === 1 && count(src, 'readLibraryPage(') === 1);
  ok('the page\'s markup is taken off by the reader\'s own function', count(src, "import { pagePlain } from './lib-quote.js';") === 1);
};

// ---- rule P2C: the reader returns notes ------------------------------------------------------------------------------------------
// STAND-INS: the page, the reading and every reply of the reader model are hand-written; no model was called. What the rule
// can show offline is the plumbing: what the model is sent, which notes the code keeps, and what the writer is given. Whether
// the model's notes are true to the page is the preview's to show (the report's sibling questions).
RULES.P2C = async ({ B2, BW, RP }) => {
  const MB = await esm('lib/madhhab-books.js');
  const FF = await esm('lib/full-fatwa.js');
  const MATTER = 'التوكيل بالخصومة';
  const Q = 'ما أقوال المذاهب الأربعة فيمن يوكّل محاميًا عنه في الدعوى دون موافقة خصمه؟';
  const READING = matterReading(RP, Q, { kind: 'views', matter: MATTER, bab: 'كتاب الوكالة', limits: [{ k: 'four', t: 'المذاهب الأربعة' }], asks: 'views' });
  const OFF = { BRAIND2_P2C: 'off' };
  const BEFORE = 'ولا بد في الوكالة من أن يكون الموكل ممن يملك التصرف وتلزمه الأحكام.';
  const VIEW_A = 'ويجوز التوكيل بالخصومة من غير رضا الخصم عند أبي يوسف ومحمد';
  const VIEW_B = 'وقال أبو حنيفة: لا يجوز إلا برضاه إلا أن يكون الموكل مريضًا أو غائبًا مسيرة سفر.';
  const PAGE = BEFORE + ' ' + VIEW_A + '، ' + VIEW_B + ' وهذا الخلاف في اللزوم لا في الجواز.';
  const BOOK = MB.schoolBookIds('hanafi')[0];
  const rowOf = (id, book, text, extra = {}) => ({ kind: 'lib_book', recordId: 'lib:' + book + ':' + id, subjectId: book, bookTitle: 'كتاب ' + book, title: 'كتاب ' + book + ' · ج2 · ص10', publisher: 'مؤلف', author: 'مؤلف', url: '', text, fullText: text,
    locator: 'ج2 · ص10', locatorSpan: { volume: '2', pageStart: '10', pageEnd: '10' }, ...extra });
  const ROW = rowOf('p', BOOK, PAGE);
  const NOTE_A = { w: 'أبو يوسف ومحمد', o: 'own', r: 'يجوز التوكيل بالخصومة بغير رضا الخصم', a: 'ويجوز التوكيل بالخصومة من', z: 'عند أبي يوسف ومحمد' };
  const NOTE_B = { w: 'أبو حنيفة', o: 'rep', r: 'لا يجوز إلا برضا الخصم', e: 'لأن الجواب «مستحق» على [الخصم]', a: 'وقال أبو حنيفة: لا يجوز', z: 'غائبا مسيرة سفر' };
  const NOT_THERE = { w: 'الشافعي', o: 'rep', r: 'يجوز مطلقًا', a: 'وقال الشافعي يجوز التوكيل', z: 'في كل حال' };
  const replyOf = (notes) => JSON.stringify({ n: notes });

  // 1. the switch and the measure by tier
  ok('the rule has its own switch, on unless it says off', B2.B2_RULES.includes('P2C') && B2.b2RuleOn('P2C', {}) && !B2.b2RuleOn('P2C', OFF));
  ok('notes are asked in the detailed tier (6 rows, 3 notes a row) and the scholar tier (8 rows, 5 notes); never in the brief tier; never with the rule off',
    JSON.stringify(BW.bw2NotesMeasure('deep', {})) === JSON.stringify({ rows: 6, notes: 3 }) && JSON.stringify(BW.bw2NotesMeasure('scholar', {})) === JSON.stringify({ rows: 8, notes: 5 })
    && BW.bw2NotesMeasure('brief', {}) === null && BW.bw2NotesMeasure('', {}) === null && BW.bw2NotesMeasure('deep', OFF) === null);

  // 2. the search of a stretch by its two ends, in any text
  {
    const found = FF.spanByEnds(PAGE, NOTE_B.a, NOTE_B.z);
    ok('a stretch is found by its two ends, marks apart, and what is kept is the text\'s own letters with their marks',
      found.ok && found.text === VIEW_B && PAGE.slice(found.start, found.start + 10) === VIEW_B.slice(0, 10));
    ok('ends that are not in the text are refused, each with its reason', FF.spanByEnds(PAGE, NOT_THERE.a, NOT_THERE.z).reason === 'from_not_verbatim' && FF.spanByEnds(PAGE, NOTE_A.a, 'في كل حال').reason === 'to_not_verbatim'
      && FF.spanByEnds('', NOTE_A.a, NOTE_A.z).reason === 'no_answer' && FF.spanByEnds(PAGE, 'و', 'ي').reason === 'no_anchor');
    const record = { scholarId: 'x', question: 'س', answer: PAGE };
    const viaRecord = FF.leadSpanOf(record, NOTE_A.a, NOTE_A.z);
    ok('the stored fatwa\'s stretch (rule P1C) is found by the same search, and its answer is what it was', JSON.stringify(Object.keys(viaRecord)) === JSON.stringify(['ok', 'text', 'reason']));
  }

  // 3. the notes of one row
  {
    const calls = [];
    const askWith = (reply) => async (call) => { calls.push(call); return typeof reply === 'function' ? reply(call) : reply; };
    const base = { question: Q, matter: B2.b2MatterOf(READING, {}), row: ROW, text: PAGE, max: 3, env: {}, providerUrl: 'https://provider.invalid/v1/messages', headers: {} };
    const got = await BW.readRowNotes({ ...base, ask: askWith(replyOf([NOTE_A, NOTE_B, NOT_THERE])) });
    ok('the reader model is asked once, with the notes instructions and this row\'s measure, the question, the matter as the reading named it, the row\'s source line and the passage',
      calls.length === 1 && calls[0].system === BW.bw2NotesSystem(3) && calls[0].system.startsWith(BW.BW2_NOTES_SYSTEM) && calls[0].system.endsWith('At most 3 notes: the views that bear most on the matter asked.')
      && calls[0].user.includes(Q) && calls[0].user.includes('Matter asked') && calls[0].user.includes(MATTER) && calls[0].user.includes('Source: ') && calls[0].user.includes('كتاب ' + BOOK) && calls[0].user.endsWith('Passage:\n' + PAGE)
      && calls[0].maxTokens === 40 + BW.BW2_NOTE_TOKENS * 3 && calls[0].temperature === 0);
    ok('a note whose stretch is in the passage is kept with the passage\'s own words, its owner, whether the author states it or reports it, the ruling and the evidence',
      got.outcome === 'notes' && got.notes.length === 2 && got.notes[0].whose === NOTE_A.w && got.notes[0].own === true && got.notes[0].ruling === NOTE_A.r && got.notes[0].span === VIEW_A && got.notes[0].evidence === ''
      && got.notes[1].own === false && got.notes[1].span === VIEW_B && got.notes[1].locator === 'ج2 · ص10');
    ok('the model\'s free words are cleaned of quotation marks and brackets', got.notes[1].evidence === 'لأن الجواب مستحق على الخصم');
    ok('a note whose ends are not in the passage is dropped, and counted with its reason', got.refused.from_not_verbatim === 1 && Object.keys(got.refused).length === 1);
    const LONG_PAGE = BEFORE + ' ' + Array.from({ length: 60 }, (_, i) => 'وهذا كلام يطول به الفصل رقم ' + (i + 1) + '.').join(' ') + ' ' + VIEW_A + '، ' + VIEW_B;
    const strict = await BW.readRowNotes({ ...base, text: LONG_PAGE, max: 6, ask: askWith(replyOf([{ ...NOTE_A, w: '' }, { ...NOTE_A, o: 'maybe' }, { ...NOTE_A, r: ' ' }, NOTE_A, { ...NOTE_A }, { ...NOTE_A, w: 'الصاحبان', a: BEFORE.split(' ').slice(0, 4).join(' '), z: NOTE_A.z }])) });
    ok('a note with no owner, no stand or no ruling, a note said twice, and a stretch longer than a note\'s measure are dropped',
      strict.notes.length === 1 && strict.refused.no_owner === 1 && strict.refused.no_stand === 1 && strict.refused.no_ruling === 1 && strict.refused.repeated === 1 && strict.refused.too_long === 1 && LONG_PAGE.length > BW.BW2_NOTE_SPAN_CHARS + 400, JSON.stringify(strict.refused));
    const capped = await BW.readRowNotes({ ...base, max: 1, ask: askWith(replyOf([NOTE_A, NOTE_B])) });
    ok('no more notes are taken than the row\'s measure', capped.notes.length === 1 && capped.notes[0].whose === NOTE_A.w);
    const none = await BW.readRowNotes({ ...base, ask: askWith(replyOf([])) });
    const allRefused = await BW.readRowNotes({ ...base, ask: askWith(replyOf([NOT_THERE])) });
    const unreadable = await BW.readRowNotes({ ...base, ask: askWith('لا أستطيع') });
    const wrongShape = await BW.readRowNotes({ ...base, ask: askWith(JSON.stringify({ d: { 1: 1 } })) });
    const thrown = await BW.readRowNotes({ ...base, ask: async () => { throw new Error('provider'); } });
    const t0 = Date.now();
    const late = await BW.readRowNotes({ ...base, budgetMs: 40, ask: () => new Promise(() => {}) });
    ok('no note, notes all refused, an unreadable reply, a reply of another shape, a failed call and a call out of its budget: each ends with no note and its own word, and none throws',
      none.outcome === 'none' && allRefused.outcome === 'refused' && allRefused.notes.length === 0 && unreadable.outcome === 'failed' && unreadable.reason === 'unreadable' && wrongShape.outcome === 'failed'
      && thrown.outcome === 'failed' && thrown.reason === 'no_reply' && late.outcome === 'failed' && late.reason === 'no_reply' && Date.now() - t0 < 1500);
    const empty = await BW.readRowNotes({ ...base, text: '  ', ask: askWith(replyOf([NOTE_A])) });
    ok('a row with no text is not sent', empty.outcome === 'none' && empty.reason === 'no_text');
    ok('the outcomes are a closed list', [got, none, allRefused, unreadable, empty].every((o) => BW.BW2_NOTES_OUTCOMES.includes(o.outcome)));
  }

  // 4. the page a note cites is the page its stretch stands on
  {
    const NEXT = 'ثم الوكيل بالخصومة وكيل بالقبض عند علمائنا الثلاثة خلافًا لزفر رحمه الله.';
    const two = rowOf('two', BOOK, PAGE + '\n' + NEXT, { pageWhole: true, placePages: [{ vol: 2, page: 10, seq: 30, chars: PAGE.length }, { vol: 2, page: 11, seq: 32, chars: NEXT.length }], locator: 'ج2 · ص10-11', locatorSpan: { volume: '2', pageStart: '10', pageEnd: '11' } });
    ok('in a place read as two pages, a stretch on the second page is cited by the second page, a stretch on the first by the first',
      BW.noteLocatorOf(two, 'ثم الوكيل بالخصومة وكيل', 'خلافًا لزفر رحمه الله') === 'ج2 · ص11' && BW.noteLocatorOf(two, NOTE_A.a, NOTE_A.z) === 'ج2 · ص10');
    ok('a row of one page is cited by its own locator', BW.noteLocatorOf(ROW, NOTE_A.a, NOTE_A.z) === 'ج2 · ص10' && BW.noteLocatorOf({ ...ROW, locator: '' }, NOTE_A.a, NOTE_A.z) === '');
  }

  // 5. what the writer is given
  {
    const rule = B2.b2NotesRule([{ ref: 2, whose: NOTE_A.w, own: true, ruling: NOTE_A.r, evidence: '', span: VIEW_A, locator: 'ج2 · ص10' }, { ref: 2, whose: NOTE_B.w, own: false, ruling: NOTE_B.r, evidence: 'لأن الجواب مستحق على الخصم', span: VIEW_B, locator: '' }]);
    const lines = rule.split('\n');
    ok('the notes are given under a head and closed by the line that tells the writer how to use them', lines.length === 4 && lines[0] === B2.B2_NOTES_HEAD && lines[3] === B2.B2_NOTES_TAIL);
    ok('a note\'s line names its row, its owner, whether the author states the view or reports it, the ruling, the stretch in the page\'s words and its page',
      lines[1] === '- [[2]] القول لـ: ' + NOTE_A.w + ' (' + B2.B2_NOTES_OWN + '). الحكم: ' + NOTE_A.r + '. الشاهد: «' + VIEW_A + '» (ج2 · ص10).'
      && lines[2].includes('(' + B2.B2_NOTES_REPORTED + ')') && lines[2].includes(' الدليل: لأن الجواب مستحق على الخصم.') && lines[2].endsWith('الشاهد: «' + VIEW_B + '».'));
    ok('no note, no line', B2.b2NotesRule([]) === '' && B2.b2NotesRule([{ ref: 1, whose: '', ruling: 'x', span: 'y' }]) === '' && B2.b2NotesRule(null) === '');
  }

  // 6. the turn
  {
    const WRITER = 'اختلف الحنفية في التوكيل بالخصومة من غير رضا الخصم [1].';
    const OTHER_BOOK = MB.schoolBookIds('maliki')[0];
    const ROW2 = rowOf('q', OTHER_BOOK, 'وجاز التوكيل في الخصومة وإن لم يرض الخصم، إلا أن يقاعد خصمه ثلاث مجالس فليس له أن يوكل إلا لعذر.');
    const FATWA = { kind: 'fatwa', title: 'حكم التوكيل', url: 'https://example.invalid/f/1', publisher: 'مفتٍ', text: 'يجوز للمرء أن يوكل من يخاصم عنه.' };
    const isNotes = (call) => String((call && call.system) || '').startsWith(BW.BW2_NOTES_SYSTEM);
    const drive = async (env, mode, notesReply, rows = [ROW, ROW2, FATWA]) => {
      const calls = [];
      const run = await driveTurn({ question: Q, rows, writer: WRITER, env, mode, reading: READING,
        ask: async (call) => { calls.push(call); if (isNotes(call)) return typeof notesReply === 'function' ? notesReply(call) : notesReply; return undefined; } });
      return { run, calls, notes: calls.filter(isNotes), body: JSON.stringify((run.writerBodies || [])[0] || '') };
    };
    const inBody = (body, text) => body.includes(JSON.stringify(text).slice(1, -1));
    const reply = (call) => (call.user.includes(VIEW_A) ? replyOf([NOTE_A, NOTE_B]) : replyOf([]));
    const deep = await drive({}, 'deep', reply);
    ok('a detailed turn: one notes call for each pinned page of a book, none for a stored fatwa, each with the detailed tier\'s measure',
      deep.notes.length === 2 && deep.notes.every((c) => c.system === BW.bw2NotesSystem(3)) && deep.notes.filter((c) => c.user.includes(VIEW_A)).length === 1 && !deep.notes.some((c) => c.user.includes(FATWA.text)));
    ok('the writer is called once', deep.run.writerCalls === 1);
    ok('the writer is given the notes under the pinned texts: the head, a line a note with its row\'s mark and the page\'s own words, the closing line',
      inBody(deep.body, B2.B2_NOTES_HEAD) && inBody(deep.body, 'القول لـ: ' + NOTE_A.w + ' (' + B2.B2_NOTES_OWN + ')') && inBody(deep.body, 'الشاهد: «' + VIEW_B + '»') && inBody(deep.body, B2.B2_NOTES_TAIL) && inBody(deep.body, '- [['));
    ok('the turn\'s record carries the notes: rows noted, notes kept, notes dropped, calls failed, the wait',
      !!deep.run.telemetry && deep.run.telemetry.notesRows === 2 && deep.run.telemetry.notesKept === 2 && deep.run.telemetry.notesRefused === 0 && deep.run.telemetry.notesFailed === 0 && Number.isFinite(deep.run.telemetry.notesMs));
    const scholar = await drive({}, 'scholar', reply);
    ok('a scholar turn asks with the scholar tier\'s measure', scholar.notes.length === 2 && scholar.notes.every((c) => c.system === BW.bw2NotesSystem(5)));
    const brief = await drive({}, 'brief', reply);
    ok('a brief turn makes no notes call and gives the writer no notes', brief.notes.length === 0 && !inBody(brief.body, B2.B2_NOTES_HEAD) && brief.run.telemetry.notesRows === undefined);
    const off = await drive(OFF, 'deep', reply);
    ok('BRAIND2_P2C=off: a detailed turn makes no notes call and the writer is given what it was given', off.notes.length === 0 && !inBody(off.body, B2.B2_NOTES_HEAD) && off.run.telemetry.notesRows === undefined && off.calls.length === deep.calls.length - 2);
    const failed = await drive({}, 'deep', () => { throw new Error('provider'); });
    ok('notes calls that fail cost the turn nothing but the wait: the writer is given the texts as with the rule off, and the answer goes out',
      failed.notes.length === 2 && !inBody(failed.body, B2.B2_NOTES_HEAD) && failed.run.telemetry.notesFailed === 2 && failed.run.telemetry.notesKept === 0 && failed.run.text === off.run.text && failed.run.writerCalls === 1);
    const lied = await drive({}, 'deep', () => replyOf([NOT_THERE]));
    ok('notes the page does not carry never reach the writer', !inBody(lied.body, B2.B2_NOTES_HEAD) && !inBody(lied.body, NOT_THERE.r) && lied.run.telemetry.notesRefused === 2);
    const many = await drive({}, 'deep', replyOf([]), Array.from({ length: 9 }, (_, i) => rowOf('m' + i, BOOK, PAGE + ' (' + (i + 1) + ')')));
    ok('at most six rows are noted in a detailed turn', many.notes.length <= 6 && many.notes.length === Math.min(6, (many.run.rows || []).length));
    ok('the notes calls add no page read and no other call', deep.run.net.fetch === 0);
  }

  // 7. where the rule sits
  const src = read('lib/before-writing-v2.js');
  ok('the notes step sits once in the turn, before the writer is given the pinned texts, and reads the text the writer is shown',
    count(src, 'const notesMeasure = bw2NotesMeasure(mode, env);') === 1 && src.indexOf('const notesMeasure = bw2NotesMeasure(mode, env);') < src.indexOf('if (at >= 0) convo[at] = withPinnedEvidence(convo[at], writerRows')
    && count(src, 'text: withCaseExcerpt(selectPinnedText(row, writerQuestion), row.caseExcerpt)') === 1 && count(src, 'readRowNotes({') === 2);
  ok('the pinned block and the notes call read the reader\'s turn by one function', count(src, 'const question = pinnedQuestionOf(message);') === 1 && count(src, 'const writerQuestion = pinnedQuestionOf(convo[at]);') === 1);
};

// ---- rule P2D: has he enough? --------------------------------------------------------------------------------------------------
// STAND-INS: the reading, the library's rows, the judge's words, the other wording and the writer's words are hand-written; no
// library and no model was called here. What a model's other wording finds in the real books is the preview's to show.
RULES.P2D = async ({ B2, BW, RP }) => {
  const MB = await esm('lib/madhhab-books.js');
  const SCHOOLS = ['hanafi', 'maliki', 'shafii', 'hanbali'];
  const LABEL = Object.fromEntries(MB.MADHHAB_BOOKS_PRIMARY.map((m) => [m.key, m.label]));
  const MATTER = 'إحياء الموات بغير إذن الإمام';
  const BAB = 'كتاب إحياء الموات';
  const Q = 'ما أقوال المذاهب الأربعة فيمن أحيا أرضًا مواتًا بغير إذن الإمام: هل يملكها؟';
  const READING = matterReading(RP, Q, { kind: 'views', matter: MATTER, bab: BAB, limits: [{ k: 'four', t: 'المذاهب الأربعة' }], asks: 'views' });
  const OFF = { BRAIND2_P2D: 'off' };
  const OTHER_WORDING = 'إحياء ما قرب من العمران';
  const ON = 'ومن أحيا أرضًا ميتة بغير إذن الإمام ملكها بالإحياء، لأن الإحياء سبب الملك فلا يتوقف على إذنه.';
  const AWAY = 'ولا يجوز بيع الماء في النهر قبل حيازته، وهذا باب آخر لا يتصل بالإحياء.';
  const WRITER = 'اختلف الفقهاء في اشتراط إذن الإمام لتملك الأرض بالإحياء [1].';
  const rowOf = (id, book, text, headingPath) => ({ kind: 'lib_book', recordId: 'lib:' + book + ':' + id, subjectId: book, bookTitle: 'كتاب ' + book, title: 'كتاب ' + book, publisher: 'مؤلف', author: 'مؤلف', url: '', text, fullText: text,
    locator: '', locatorSpan: { volume: '', pageStart: '', pageEnd: '' }, ...(headingPath ? { headingPath } : {}) });
  const allIds = (key) => MB.schoolBookIds(key, Number.MAX_SAFE_INTEGER);
  const schoolOf = (ids) => (JSON.stringify(ids) === JSON.stringify([...MB.COMPARATIVE_BOOK_IDS]) ? '' : SCHOOLS.find((key) => allIds(key).includes(ids[0])) || '?');

  // 1. the switch and the rounds of a tier
  ok('the rule has its own switch, on unless it says off', B2.B2_RULES.includes('P2D') && B2.b2RuleOn('P2D', {}) && !B2.b2RuleOn('P2D', OFF));
  ok('the rounds of a tier: detailed two (the other wording, another book), scholar three (then the comparative books), brief none; none with the rule off',
    JSON.stringify([BW.bw2EnoughKinds('deep', {}), BW.bw2EnoughKinds('scholar', {}), BW.bw2EnoughKinds('brief', {}), BW.bw2EnoughKinds('scholar', OFF)])
      === JSON.stringify([['wording', 'book'], ['wording', 'book', 'comparative'], [], []]));

  // 2. the other wording: one call of the fast model for the schools missing, and what code keeps of its reply
  {
    const calls = [];
    const askWith = (reply) => async (call) => { calls.push(call); return typeof reply === 'function' ? reply(call) : reply; };
    const base = { matter: MATTER, bab: BAB, searched: MATTER, schools: ['maliki', 'shafii'], env: {}, providerUrl: 'https://provider.invalid/v1/messages', headers: {} };
    const good = await BW.askOtherWording({ ...base, ask: askWith(JSON.stringify({ w: { maliki: OTHER_WORDING, shafii: '', hanbali: 'لفظ لمذهب لم يُسأل عنه' } })) });
    ok('the call is sent the instruction, the matter, its chapter, the wording already searched and the schools missing -- and no word of the reader',
      calls.length === 1 && calls[0].system === BW.BW2_WORDING_SYSTEM && calls[0].user.includes('Matter: ' + MATTER) && calls[0].user.includes('Chapter: ' + BAB)
      && calls[0].user.includes('Wording already searched: ' + MATTER) && calls[0].user.includes('Schools: maliki, shafii') && !calls[0].user.includes(Q), calls[0] && calls[0].user);
    ok('a wording is kept for a school listed that was given one; an empty string and a school not listed give none',
      good.outcome === 'wordings' && JSON.stringify(good.wordings) === JSON.stringify({ maliki: OTHER_WORDING }), JSON.stringify(good));
    const same = await BW.askOtherWording({ ...base, ask: askWith(JSON.stringify({ w: { maliki: MATTER, shafii: 'إحياءُ المواتِ بغيرِ إذنِ الإمامِ' } })) });
    ok('the wording already searched, said again, is not another wording', same.outcome === 'none' && Object.keys(same.wordings).length === 0, JSON.stringify(same));
    const long = await BW.askOtherWording({ ...base, ask: askWith(JSON.stringify({ w: { maliki: (OTHER_WORDING + ' ').repeat(8) } })) });
    ok('a wording is cut to its measure and carries no mark of quotation', long.wordings.maliki.length <= BW.BW2_WORDING_CHARS && !/[«»"\[\]]/u.test((await BW.askOtherWording({ ...base, ask: askWith(JSON.stringify({ w: { maliki: '«' + OTHER_WORDING + '»' } })) })).wordings.maliki));
    const failed = await BW.askOtherWording({ ...base, ask: askWith('not json') });
    const threw = await BW.askOtherWording({ ...base, ask: async () => { throw new Error('provider down'); } });
    const late = await BW.askOtherWording({ ...base, budgetMs: 20, ask: () => new Promise((resolve) => setTimeout(() => resolve(JSON.stringify({ w: { maliki: OTHER_WORDING } })), 200)) });
    ok('a reply that cannot be read, a call that fails and a call past its bound give no wording and never throw',
      failed.outcome === 'failed' && threw.outcome === 'failed' && late.outcome === 'failed' && [failed, threw, late].every((x) => Object.keys(x.wordings).length === 0));
    const before = calls.length;
    const none = await BW.askOtherWording({ ...base, schools: [], ask: askWith('{}') });
    ok('with no school missing no call is made', none.outcome === 'none' && calls.length === before);
  }

  // 3. what a round asks
  const ASK = BW.bw2MatterAsks(READING, 'deep', {})[0];
  {
    ok('the first search asks the matter in the reading\'s wording of the four schools', ASK.query === MATTER && ASK.bab === BAB && JSON.stringify(ASK.schools) === JSON.stringify(SCHOOLS));
    const w = BW.bw2EnoughAsks(ASK, ['maliki', 'shafii'], 'wording', { wordings: { maliki: OTHER_WORDING } });
    ok('the wording round: a school given its own wording is asked in it, alone; a school given none is asked the matter with its chapter; the comparative books are not asked again',
      w.length === 2 && w[0].query === OTHER_WORDING && JSON.stringify(w[0].schools) === JSON.stringify(['maliki']) && w[0].comparative === false
      && JSON.stringify(w[0].terms) === JSON.stringify(BW.matterTermsOf(OTHER_WORDING))
      && w[1].query === MATTER + ' ' + BAB && JSON.stringify(w[1].schools) === JSON.stringify(['shafii']) && w[1].comparative === false, JSON.stringify(w.map((x) => [x.query, x.schools])));
    const oneTerm = BW.bw2EnoughAsks(ASK, ['maliki'], 'wording', { wordings: { maliki: 'الإحياء' } });
    ok('a wording of one term is asked with the chapter (the library answers two terms or more)', oneTerm.length === 1 && oneTerm[0].query === 'الإحياء ' + BAB);
    const withChapter = { ...ASK, query: MATTER + ' ' + BAB };
    ok('with no other wording and the chapter already in the first search, the wording round asks nothing', BW.bw2EnoughAsks(withChapter, ['maliki'], 'wording', {}).length === 0);
    ok('a school that is not missing is not asked', BW.bw2EnoughAsks(ASK, [], 'wording', { wordings: { maliki: OTHER_WORDING } }).length === 0 && BW.bw2EnoughAsks(ASK, ['maliki'], 'wording', { wordings: { hanafi: OTHER_WORDING, maliki: OTHER_WORDING } }).length === 1);
    const seen = { maliki: [allIds('maliki')[0], allIds('maliki')[0], allIds('maliki')[3]] };
    const b = BW.bw2EnoughAsks(ASK, ['maliki', 'shafii'], 'book', { seen });
    ok('the book round: the first wording, in the school\'s books other than those that already brought it a row; a school no book answered is not asked again',
      b.length === 1 && b[0].query === MATTER && JSON.stringify(b[0].schools) === JSON.stringify(['maliki']) && JSON.stringify(b[0].without) === JSON.stringify({ maliki: [allIds('maliki')[0], allIds('maliki')[3]] }) && b[0].comparative === false);
    const c = BW.bw2EnoughAsks(ASK, ['maliki', 'hanbali'], 'comparative', {});
    ok('the comparative round: the comparative books are asked the matter with each missing school\'s name, and no school\'s own books',
      c.length === 1 && c[0].schools.length === 0 && c[0].comparative === false
      && JSON.stringify(c[0].comparativeFor) === JSON.stringify([{ school: 'maliki', query: MATTER + ' ' + LABEL.maliki }, { school: 'hanbali', query: MATTER + ' ' + LABEL.hanbali }]));
  }

  // 4. the gather serves a round's asks
  {
    const calls = [];
    const runTool = async (name, input, ctx) => {
      calls.push({ query: String(input && input.query), ids: [...(ctx.bookIds || [])] });
      if (name === 'search_library' && ctx.keepHeading === true) ctx.table.add(rowOf('g' + calls.length, ctx.bookIds[0], ON, [BAB]));
      return { text: '', added: [], calls: 1 };
    };
    const gdeps = { runTool, searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, warmEncyclopedia: async () => true, scholarBooksOf: async () => null };
    const gbase = { question: Q, libFlagValue: 'on', libToken: 'guard', budgetMs: 5000, encycColdMs: 10, deps: gdeps, env: { BRAIND2_P2B: 'off' } };
    const first = await BW.gatherBw2({ ...gbase, matter: BW.bw2MatterAsks(READING, 'deep', { BRAIND2_P2B: 'off' }) });
    calls.splice(0);
    const firstBook = allIds('maliki')[0];
    const bookAsk = BW.bw2EnoughAsks(BW.bw2MatterAsks(READING, 'deep', { BRAIND2_P2B: 'off' })[0], ['maliki'], 'book', { seen: { maliki: [firstBook] } });
    const second = await BW.gatherBw2({ ...gbase, plan: { parts: [], chapter: null, single: null }, reuse: first, matter: bookAsk });
    ok('a book round is one library call: the school\'s books without the book that already answered, and no call to the comparative books',
      calls.length === 1 && calls[0].query === MATTER && !calls[0].ids.includes(firstBook) && calls[0].ids.length === Math.min(MB.SCHOOL_BOOKS_MAX, allIds('maliki').length - 1) && schoolOf(calls[0].ids) === 'maliki', JSON.stringify(calls.map((x) => [x.query, x.ids.length])));
    ok('its rows are added to the rows in hand, as that school\'s, with the matter they were asked for',
      second.results.library.length === first.results.library.length + 1 && second.results.library.slice(-1)[0].madhhab === 'maliki' && second.results.library.slice(-1)[0].matterOf === MATTER && second.results.library.slice(-1)[0].matterSearch === true);
    {
      // a page the library's own search had already brought, found again in a school's own books
      const known = rowOf('known', allIds('shafii')[0], ON, [BAB]);
      const runKnown = async (name, input, ctx) => { if (name === 'search_library' && ctx.keepHeading === true && schoolOf([...(ctx.bookIds || [])]) === 'shafii') ctx.table.add({ ...known }); return { text: '', added: [], calls: 1 }; };
      const inHand = { ...first, results: { ...first.results, library: [{ ...known }] } };
      const again = (env) => BW.gatherBw2({ ...gbase, deps: { ...gdeps, runTool: runKnown }, plan: { parts: [], chapter: null, single: null }, reuse: inHand, matter: BW.bw2MatterAsks(READING, 'deep', { BRAIND2_P2B: 'off', ...env }) });
      const marked = await again({});
      const unmarked = await again(OFF);
      ok('a page already among the library\'s rows that a school\'s own books give again is not added twice, and is marked as that school\'s page; with the rule off it stays unmarked',
        marked.results.library.length === 1 && marked.results.library[0].madhhab === 'shafii' && marked.results.library[0].matterOf === MATTER && inHand.results.library[0].madhhab === undefined
        && unmarked.results.library.length === 1 && unmarked.results.library[0].madhhab === undefined, JSON.stringify([marked.results.library.length, marked.results.library[0] && marked.results.library[0].madhhab]));
    }
    calls.splice(0);
    const cmpAsk =BW.bw2EnoughAsks(BW.bw2MatterAsks(READING, 'scholar', { BRAIND2_P2B: 'off' })[0], ['maliki'], 'comparative', {});
    const third = await BW.gatherBw2({ ...gbase, plan: { parts: [], chapter: null, single: null }, reuse: second, matter: cmpAsk });
    const last = third.results.library.slice(-1)[0];
    ok('a comparative round is one call to the comparative books with the school\'s name; its row is kept FOR that school and is not a page of its own books',
      calls.length === 1 && calls[0].query === MATTER + ' ' + LABEL.maliki && JSON.stringify(calls[0].ids) === JSON.stringify([...MB.COMPARATIVE_BOOK_IDS])
      && last.relayFor === 'maliki' && last.madhhab === undefined && last.matterOf === MATTER, JSON.stringify(calls));
    ok('the last books of a school\'s category, past the first hundred, are within a book round\'s reach',
      allIds('hanbali').length <= MB.SCHOOL_BOOKS_MAX || (() => { const ask = BW.bw2EnoughAsks(BW.bw2MatterAsks(READING, 'deep', {})[0], ['hanbali'], 'book', { seen: { hanbali: allIds('hanbali').slice(0, 20) } })[0]; return ask.without.hanbali.length === 20; })());
  }

  // 5. the turn
  // the library of the turn: every school's books give a page on the matter at the first search, but the Maliki books give a page
  // on another matter; what the later rounds find is each scenario's own
  const ABSENT = Object.fromEntries(SCHOOLS.map((key) => [key, BW.ledgerSchoolSentence(LABEL[key])]));
  const saysAbsent = (text, key) => String(text || '').includes(ABSENT[key].slice(0, -1));
  const turn = async ({ mode, env = {}, wording, later, judgeFails = false, slow = false, rows = [], fails, libOn = true }) => {
    const lib = []; const model = { wording: [], judge: 0, notes: 0, other: 0 };
    const runTool = async (name, input, ctx) => {
      if (!(name === 'search_library' && ctx.keepHeading === true)) return { text: '', added: [], calls: 1 };
      const ids = [...(ctx.bookIds || [])]; const query = String(input && input.query); const school = schoolOf(ids);
      lib.push({ query, school, ids });
      if (fails !== undefined && school === fails) throw new Error('library down');
      if (slow && school === 'maliki') await new Promise((resolve) => setTimeout(resolve, 250));
      if (query === MATTER && school && ids.length === MB.schoolBookIds(school).length && ids[0] === MB.schoolBookIds(school)[0]) ctx.table.add(rowOf(school + '-first', ids[0], school === 'maliki' ? AWAY : ON, [BAB]));
      else if (query === MATTER && !school) ctx.table.add(rowOf('cmp-first', ids[0], ON, [BAB]));
      else { const row = later ? later({ query, school, ids }) : null; if (row) ctx.table.add(row); }
      return { text: '', added: [], calls: 1 };
    };
    const run = await driveTurn({ question: Q, rows, writer: WRITER, env: { BRAIND_A2: 'on', BRAIND2_P2B: 'off', ...env }, mode, reading: READING, libOn, deps: { runTool },
      ask: async (call) => {
        const system = String((call && call.system) || '');
        if (system === BW.BW2_WORDING_SYSTEM) { model.wording.push(String(call.user || '')); return typeof wording === 'function' ? wording(call) : JSON.stringify({ w: wording || {} }); }
        if (system.startsWith(BW.BW2_NOTES_SYSTEM)) { model.notes += 1; return JSON.stringify({ n: [] }); }
        const user = String(call.user || '');
        const parts = user.split(/^\[(\d+)\] /mu);
        if (parts.length < 3) { model.other += 1; return undefined; }
        model.judge += 1;
        if (judgeFails) return 'not json';
        const d = {};
        for (let i = 1; i < parts.length; i += 2) d[parts[i]] = parts[i + 1].includes('ملكها بالإحياء') ? 1 : 0;
        return JSON.stringify({ d });
      } });
    const body = JSON.stringify((run.writerBodies || [])[0] || '');
    return { run, lib, model, body, inBody: (text) => body.includes(JSON.stringify(text).slice(1, -1)), t: run.telemetry || {} };
  };
  const laterIds = (school) => allIds(school);
  {
    // 5a. detailed: the Maliki books call the matter by another wording; the wording round finds their page
    const found = await turn({ mode: 'deep', wording: { maliki: OTHER_WORDING },
      later: ({ query, school, ids }) => (school === 'maliki' && query === OTHER_WORDING ? rowOf('maliki-wording', ids[1], ON, [BAB]) : null) });
    ok('detailed: one school has no page kept after the first search -- the fast model is asked once for that school\'s wording, and that school\'s books alone are asked in it',
      found.model.wording.length === 1 && found.model.wording[0].includes('Schools: maliki') && !found.model.wording[0].includes('hanafi')
      && found.lib.length === 6 && found.lib[5].query === OTHER_WORDING && found.lib[5].school === 'maliki', JSON.stringify(found.lib.map((x) => [x.school, x.query.length])));
    ok('the new row is read by the judge on its own (a second call of the judge), kept, and pinned for the writer with the rest',
      found.model.judge === 2 && found.t.enoughJudgeCalls === 1 && found.run.rows.some((row) => row && row.recordId && row.recordId.endsWith('maliki-wording')) && found.t.schools.includes('maliki'), JSON.stringify(found.t.schools));
    ok('the turn\'s record carries it: one school missing, one round, one wording call, one found', found.t.enoughMissing === 1 && found.t.enoughRounds === 1 && found.t.enoughWordingCalls === 1 && found.t.enoughFound === 1 && Number.isFinite(found.t.enoughMs), JSON.stringify(found.t));
    ok('a school that was found is not said to be absent', !saysAbsent(found.run.text, 'maliki') && !found.run.text.includes(B2.B2_ABSENCE_WHERE) && found.t.absenceWithWhere === undefined);
    ok('the round ends the search: no book round after a wording round that found the page', found.lib.length === 6 && found.run.writerCalls === 1);

    // 5b. detailed: nothing is found -- two rounds, then the server's absence line says where it was searched
    const never = await turn({ mode: 'deep', wording: {},
      later: ({ school, ids }) => (school === 'maliki' ? rowOf('maliki-away-' + ids.length, ids[0], AWAY, [BAB]) : null) });
    ok('detailed, no wording given: the school is asked the matter with its chapter, then its other books -- two rounds, two judge calls, and no third',
      never.model.wording.length === 1 && never.lib.length === 7 && never.lib[5].query === MATTER + ' ' + BAB && never.lib[5].school === 'maliki'
      && never.lib[6].query === MATTER && never.lib[6].school === 'maliki' && !never.lib[6].ids.includes(laterIds('maliki')[0])
      && never.t.enoughRounds === 2 && never.t.enoughJudgeCalls === 2 && never.t.enoughFound === 0 && never.model.judge === 3, JSON.stringify([never.lib.length, never.t]));
    ok('the reader is then told, in the server\'s own line, that no text was found for that school and where it was searched: its books in more than one wording, and the comparative books',
      never.run.text.includes(B2.b2AbsenceWithWhere(ABSENT.maliki, { wordings: 2, comparative: true })) && !never.run.text.includes(ABSENT.maliki)
      && SCHOOLS.filter((key) => key !== 'maliki').every((key) => !saysAbsent(never.run.text, key)) && never.t.absenceWithWhere === 1, JSON.stringify([never.t.absenceWithWhere, saysAbsent(never.run.text, 'maliki')]));
    ok('the line is the server\'s: the writer is told nothing of the search', !never.inBody(B2.B2_ABSENCE_WHERE) && !never.inBody(B2.B2_SEARCHED_OWN) && !never.inBody(B2.B2_SEARCHED_COMPARATIVE));
    ok('the turn still answers: the writer is called once, with the three schools\' pages', never.run.writerCalls === 1 && never.run.text.length > 0 && ['hanafi', 'shafii', 'hanbali'].every((key) => never.t.schools.includes(key)) && !never.t.schools.includes('maliki'));

    // 5c. scholar: the third round asks the comparative books with the school's name
    const scholar = await turn({ mode: 'scholar', wording: {},
      later: ({ query, school, ids }) => (school === 'maliki' ? rowOf('maliki-away-' + ids.length, ids[0], AWAY, [BAB]) : (!school && query === MATTER + ' ' + LABEL.maliki ? rowOf('cmp-for-maliki', ids[1], 'وذهب المالكية إلى أن من أحيا ما قرب من العمران بغير إذن الإمام لم يكن له ذلك، وما بعُد ملكها بالإحياء.', [BAB]) : null)) });
    const relay = scholar.run.rows.find((row) => row && row.recordId && row.recordId.endsWith('cmp-for-maliki'));
    ok('scholar: a third round asks the comparative books the matter with the school\'s name, and the page it gives is pinned for that school',
      scholar.t.enoughRounds === 3 && scholar.lib.length === 8 && scholar.lib[7].school === '' && scholar.lib[7].query === MATTER + ' ' + LABEL.maliki && !!relay && scholar.t.enoughFound === 1, JSON.stringify([scholar.lib.length, scholar.t.enoughRounds, !!relay]));
    ok('the comparative page is the writer\'s to ascribe from (it is among his texts, not a page of the school\'s own books); when he does not, the server\'s line names the school\'s own books only',
      !!relay && scholar.inBody('[' + relay.ref + ']') && !scholar.t.schools.includes('maliki')
      && scholar.run.text.includes(B2.b2AbsenceWithWhere(ABSENT.maliki, { wordings: 2, comparative: false })) && !scholar.run.text.includes(B2.B2_SEARCHED_COMPARATIVE), JSON.stringify([!!relay, saysAbsent(scholar.run.text, 'maliki')]));

    // 5d. brief: no round; the line names the one search that ran
    const brief = await turn({ mode: 'brief', wording: { maliki: OTHER_WORDING } });
    ok('brief: no round is run -- no wording call, one judge call, five library calls', brief.model.wording.length === 0 && brief.model.judge === 1 && brief.lib.length === 5 && brief.t.enoughRounds === undefined);
    ok('brief: the absence is said after the one search that ran, and names it: the school\'s books, and the comparative books',
      brief.run.text.includes(B2.b2AbsenceWithWhere(ABSENT.maliki, { wordings: 1, comparative: true })) && !brief.run.text.includes(B2.B2_SEARCHED_WORDINGS) && brief.t.absenceWithWhere === 1);

    // 5e. off: the turn is the one it was
    const off = await turn({ mode: 'deep', env: OFF, wording: { maliki: OTHER_WORDING } });
    ok('with the rule off: no round, no wording call, and the absence line is the one it was', off.model.wording.length === 0 && off.model.judge === 1 && off.lib.length === 5
      && off.run.text.includes(ABSENT.maliki) && !off.run.text.includes(B2.B2_ABSENCE_WHERE) && off.t.enoughRounds === undefined && off.t.absenceWithWhere === undefined);

    // 5f. a judge that did not answer: nothing is known of what is missing
    const unjudged = await turn({ mode: 'deep', wording: { maliki: OTHER_WORDING }, judgeFails: true });
    ok('when the judge did not answer, no round is run', unjudged.model.wording.length === 0 && unjudged.lib.length === 5 && unjudged.t.enoughRounds === undefined);

    // 5f'. the matter search did not run (the library off): there is nothing to look in again, and the line names no search
    const noLib = await turn({ mode: 'deep', wording: { maliki: OTHER_WORDING }, libOn: false, rows: [rowOf('held-hanafi', allIds('hanafi')[0], ON, [BAB])] });
    ok('with the library off no round is run and no wording is asked of the model; the absence line is the one it was',
      noLib.model.wording.length === 0 && noLib.lib.length === 0 && noLib.t.enoughRounds === undefined && saysAbsent(noLib.run.text, 'maliki') && !noLib.run.text.includes(B2.B2_ABSENCE_WHERE), JSON.stringify([noLib.model.wording.length, noLib.lib.length]));

    // 5h. a page of the school's own book that the library's own search brought counts as that school's page
    const baseRow = rowOf('base-maliki', allIds('maliki')[2], ON, [BAB]);
    const own = await turn({ mode: 'deep', wording: { maliki: OTHER_WORDING }, rows: [baseRow] });
    ok('a page of a school\'s own book that the library\'s own search brought, kept by the judge, is that school\'s page: no round is run, the school is not named as absent, and the writer\'s block names its school',
      own.model.wording.length === 0 && own.t.enoughRounds === undefined && own.t.schools.includes('maliki') && !saysAbsent(own.run.text, 'maliki') && own.inBody('من كتب ' + LABEL.maliki), JSON.stringify([own.model.wording.length, own.t.schools, saysAbsent(own.run.text, 'maliki')]));
    const ownOff = await turn({ mode: 'deep', env: OFF, rows: [baseRow] });
    ok('with the rule off that page carries no school, as before', !ownOff.t.schools.includes('maliki') && !ownOff.inBody('من كتب ' + LABEL.maliki));
    ok('a row\'s own school: its mark when it has one, its book\'s category when it is a page of a book, none for a comparative book and for what is not a book',
      BW.ownSchoolOf({ madhhab: 'hanafi' }) === 'hanafi' && BW.ownSchoolOf(baseRow) === 'maliki' && BW.ownSchoolOf(rowOf('c', MB.COMPARATIVE_BOOK_IDS[1], ON)) === '' && BW.ownSchoolOf({ kind: 'fatwa', recordId: 'x' }) === '' && BW.ownSchoolOf(null) === '');

    // 5g. a first search cut at its bound is not called a search
    const cut = await turn({ mode: 'brief', env: { BW2_MATTER_MS: '60' }, slow: true });
    await new Promise((resolve) => setTimeout(resolve, 300));
    ok('a first search cut at its bound: the line does not name a search that did not finish', cut.t.matterTimedOut === true && !cut.run.text.includes(B2.B2_ABSENCE_WHERE) && cut.t.absenceWithWhere === undefined, JSON.stringify([cut.t.matterTimedOut, cut.t.absenceWithWhere]));

    // 5i. a call that failed is not a search
    const down = await turn({ mode: 'brief', fails: 'maliki' });
    ok('the school\'s own call failed: the line does not say its books were searched', !down.run.text.includes(B2.B2_ABSENCE_WHERE) && down.t.absenceWithWhere === undefined, JSON.stringify([down.t.absenceWithWhere]));
    const cmpDown = await turn({ mode: 'brief', fails: '' });
    ok('the comparative books\' call failed: the line names the school\'s own books, and not the comparative books',
      cmpDown.run.text.includes(B2.b2AbsenceWithWhere(ABSENT.maliki, { wordings: 1, comparative: false })) && !cmpDown.run.text.includes(B2.B2_SEARCHED_COMPARATIVE), JSON.stringify([cmpDown.t.absenceWithWhere, saysAbsent(cmpDown.run.text, 'maliki')]));
  }

  // 6. the server's line
  {
    const base = ABSENT.maliki;
    ok('no sentence: no line', B2.b2AbsenceWithWhere('') === '' && B2.b2AbsenceWithWhere(null) === '');
    ok('the line is the ledger\'s own sentence, its full stop moved to the end, with where it was searched after it: the school\'s books, in more than one wording when another was asked, and the comparative books unless they are left out',
      B2.b2AbsenceWithWhere(base) === base.slice(0, -1) + B2.B2_ABSENCE_WHERE + B2.B2_SEARCHED_OWN + '، ' + B2.B2_SEARCHED_COMPARATIVE + '.'
      && B2.b2AbsenceWithWhere(base, { wordings: 3 }) === base.slice(0, -1) + B2.B2_ABSENCE_WHERE + B2.B2_SEARCHED_OWN + ' ' + B2.B2_SEARCHED_WORDINGS + '، ' + B2.B2_SEARCHED_COMPARATIVE + '.'
      && B2.b2AbsenceWithWhere(base, { comparative: false }) === base.slice(0, -1) + B2.B2_ABSENCE_WHERE + B2.B2_SEARCHED_OWN + '.', B2.b2AbsenceWithWhere(base, { wordings: 3 }));
    ok('the ledger reads the line as that school\'s absence already said: it writes no line of its own under it',
      BW.completionLedger({ question: Q, released: '' }).includes(base) && !BW.completionLedger({ question: Q, released: B2.b2AbsenceWithWhere(base) }).includes(base));
    ok('the line carries no mark of quotation, no bracket and no tag (nothing downstream reads it as a quoted text, a source mark or a card)', !/[«»"“”\[\]<>]/u.test(B2.b2AbsenceWithWhere(base, { wordings: 2 })));
    ok('the comparative books the line names are the two the tree asks', MB.COMPARATIVE_BOOK_IDS.length === 2);
  }

  // 7. where the rule sits
  const src = read('lib/before-writing-v2.js');
  ok('the rounds run after the judge\'s verdict and before the turn decides it has nothing; the line is written in the ledger\'s two seats, after rule A1\'s own test; no function of the rule is handed the question',
    src.indexOf('const enoughSearched = new Map();') > src.indexOf('diagnostic?.judged(candidates, judged, ranked);') && src.indexOf('const enoughSearched = new Map();') < src.indexOf("return notCoveredOrContinue(judged.outcome === 'complete' ? 'judge_none'")
    && count(src, 'if (ledgerRefuted(sentence)) continue; // ORDER BRAIN-D B1, rule A1') === 2 && count(src, 'if (absenceWhere(sentence)) continue; // ORDER BRAIN-D B2, rule P2D') === 2
    && !/bw2EnoughAsks\([^)]*question/u.test(src) && !/askOtherWording\(\{[^}]*question/u.test(src) && !/b2AbsenceWithWhere\([^)]*question/u.test(src));
};

// ---- rule P2E: the cross-check on a comparative book ----------------------------------------------------------------------------
// STAND-INS: the rows and the writer's words are hand-written; no library and no model was called here. That the writer
// then says a difference with both sources is the preview's to show.
RULES.P2E = async ({ B2, BW }) => {
  const MB = await esm('lib/madhhab-books.js');
  const LABEL = Object.fromEntries(MB.MADHHAB_BOOKS_PRIMARY.map((m) => [m.key, m.label]));
  const OFF = { BRAIND2_P2E: 'off' };
  const Q = 'ما أقوال المذاهب الأربعة فيمن أحيا أرضًا مواتًا بغير إذن الإمام: هل يملكها؟';
  const WRITER = 'اختلف الفقهاء في اشتراط إذن الإمام لتملك الأرض بالإحياء [1].';
  const OWN_TEXT = 'ومن أحيا أرضًا ميتة بغير إذن الإمام ملكها بالإحياء، لأن الإحياء سبب الملك فلا يتوقف على إذنه.';
  const CMP_TEXT = 'إحياء الموات بغير إذن الإمام: ذهب الجمهور إلى أن من أحيا أرضًا ميتة ملكها وإن لم يأذن الإمام، وذهب أبو حنيفة إلى أنه لا يملكها إلا بإذنه.';
  const book = (id, bookId, text, extra = {}) => ({ kind: 'lib_book', recordId: 'lib:' + bookId + ':' + id, subjectId: bookId, bookTitle: 'كتاب ' + bookId, title: 'كتاب ' + bookId, publisher: 'مؤلف', author: 'مؤلف', text, fullText: text, locator: 'ج2 · ص10', ...extra });
  const HANAFI = book('h', MB.schoolBookIds('hanafi')[0], OWN_TEXT + ' (ح)');
  const SHAFII = book('s', MB.schoolBookIds('shafii')[0], OWN_TEXT + ' (ش)');
  const ENC = { kind: 'encyclopedia', title: 'إحياء الموات', publisher: 'الموسوعة الفقهية الكويتية', part: 2, recordId: 'ENC-B2-GUARD-P2E', text: CMP_TEXT };
  const BIDAYA = book('b', MB.COMPARATIVE_BOOK_IDS[1], CMP_TEXT + ' (ب)');

  // 1. the switch and the writer's lines
  ok('the rule has its own switch, on unless it says off', B2.B2_RULES.includes('P2E') && B2.b2RuleOn('P2E', {}) && !B2.b2RuleOn('P2E', OFF));
  ok('no line when either side is empty', B2.b2CrossCheckRule([], [1]) === '' && B2.b2CrossCheckRule([{ label: LABEL.hanafi, own: [2] }], []) === '' && B2.b2CrossCheckRule([{ label: LABEL.hanafi, own: [] }], [1]) === '' && B2.b2CrossCheckRule(null, null) === '');
  {
    const lines = B2.b2CrossCheckRule([{ label: LABEL.hanafi, own: [2, 5] }, { label: LABEL.shafii, own: [3] }], [1, 7]).split('\n');
    ok('the lines: a head, one line a school with the marks of its own pages, the marks of the comparative pages, and the closing line',
      lines.length === 5 && lines[0] === B2.B2_CROSS_HEAD && lines[1] === '- ' + LABEL.hanafi + ': ' + B2.B2_CROSS_OWN + ' [[2]]، [[5]].' && lines[2] === '- ' + LABEL.shafii + ': ' + B2.B2_CROSS_OWN + ' [[3]].'
      && lines[3] === B2.B2_CROSS_COMPARATIVE + ' [[1]]، [[7]].' && lines[4] === B2.B2_CROSS_TAIL, lines.join(' | '));
    ok('the closing line asks for both sources where they differ, forbids a silent choice, and forbids a difference that is not in the two texts',
      B2.B2_CROSS_TAIL.includes('فاذكر الاثنين صراحةً') && B2.B2_CROSS_TAIL.includes('ولا تختر أحدهما وتسكت عن الآخر') && B2.B2_CROSS_TAIL.includes('ولا تذكر اختلافًا ليس في النصين'));
  }

  // 2. the turn
  const turn = async (rows, mode = 'deep', env = {}) => {
    // (ORDER BRAIN-D B2R2: this block proves the cross-check block as batch 2 wrote it; round 2's rule R2E sends it reworded, every page under its
    // book's name -- proven in its own gate, braindb2r2; here it is off. ORDER CC13, part P3: what the writer is sent is rule R2EW's switch.)
    const run = await driveTurn({ question: Q, rows, writer: WRITER, env: { BRAIND2_R2EW: 'off', ...env }, mode, ask: async (call) => (String((call && call.system) || '').startsWith(BW.BW2_NOTES_SYSTEM) ? JSON.stringify({ n: [] }) : undefined) });
    const body = JSON.stringify((run.writerBodies || [])[0] || '');
    const refOf = (row) => { const hit = (run.rows || []).find((r) => r && r.recordId === row.recordId); return hit ? hit.ref : 0; };
    return { run, body, refOf, inBody: (text) => body.includes(JSON.stringify(text).slice(1, -1)), t: run.telemetry || {} };
  };
  {
    const both = await turn([ENC, HANAFI, SHAFII]);
    ok('a page of two schools\' own books and a page of the encyclopedia are pinned: the writer is told which is which, by their marks',
      both.inBody(B2.B2_CROSS_HEAD) && both.inBody('- ' + LABEL.hanafi + ': ' + B2.B2_CROSS_OWN + ' [[' + both.refOf(HANAFI) + ']].') && both.inBody('- ' + LABEL.shafii + ': ' + B2.B2_CROSS_OWN + ' [[' + both.refOf(SHAFII) + ']].')
      && both.inBody(B2.B2_CROSS_COMPARATIVE + ' [[' + both.refOf(ENC) + ']].') && both.inBody(B2.B2_CROSS_TAIL) && !both.inBody('- ' + LABEL.maliki + ': ' + B2.B2_CROSS_OWN), JSON.stringify([both.refOf(ENC), both.refOf(HANAFI), both.refOf(SHAFII)]));
    ok('the turn\'s record carries it, the writer is called once and no call is added', both.t.crossSchools === 2 && both.t.crossComparative === 1 && both.run.writerCalls === 1 && both.run.net.fetch === 0);
    const brief = await turn([ENC, HANAFI], 'brief');
    const scholar = await turn([ENC, HANAFI], 'scholar');
    ok('the cross-check is the method\'s, not a tier\'s: it is told in the brief and scholar tiers too', brief.inBody(B2.B2_CROSS_HEAD) && scholar.inBody(B2.B2_CROSS_HEAD));
    const ownOnly = await turn([HANAFI, SHAFII]);
    ok('no comparative page in hand: nothing is told', !ownOnly.inBody(B2.B2_CROSS_HEAD) && ownOnly.t.crossSchools === undefined);
    const cmpOnly = await turn([ENC, BIDAYA]);
    ok('no page of a school\'s own book in hand: nothing is told', !cmpOnly.inBody(B2.B2_CROSS_HEAD) && cmpOnly.t.crossSchools === undefined);
    const marked = await turn([HANAFI, { ...BIDAYA, madhhab: 'maliki', matterSearch: true }]);
    ok('a page of a comparative book is the comparative side even when a school\'s search brought it',
      marked.inBody(B2.B2_CROSS_COMPARATIVE + ' [[' + marked.refOf(BIDAYA) + ']].') && marked.inBody('- ' + LABEL.hanafi + ': ') && !marked.inBody('- ' + LABEL.maliki + ': ' + B2.B2_CROSS_OWN));
    const off = await turn([ENC, HANAFI, SHAFII], 'deep', OFF);
    ok('with the rule off nothing is told and the record carries nothing', !off.inBody(B2.B2_CROSS_HEAD) && off.t.crossSchools === undefined && off.run.text === both.run.text);
  }

  // 3. where the rule sits
  const src = read('lib/before-writing-v2.js');
  ok('the lines are among the writer\'s rules, once, and the rule is handed no word of the question',
    count(src, "+ (crossRule ? '\\n' + crossRule : '') /* ORDER BRAIN-D B2, rule P2E */") === 1 && !/b2CrossCheckRule\([^)]*question/u.test(src) && !/b2CrossCheckRule\([^)]*text/u.test(read('lib/braind-b2.js').split('export function b2CrossCheckRule')[1].split('\n')[0]));
};

// ---- rule P3C: the detailed tier ------------------------------------------------------------------------------------------------
// STAND-INS: the rows, the judge's reply (the helper's own: every candidate kept) and the writer's words are hand-written; no
// library and no model was called here. What the reader model keeps and what the writer writes under the instruction is the
// preview's to show.
RULES.P3C = async ({ B2, BW }) => {
  const MB = await esm('lib/madhhab-books.js');
  const OFF = { BRAIND2_P3C: 'off' };
  const Q = 'ما حكم إحياء الأرض الموات بغير إذن الإمام؟';
  const TEXT = 'ومن أحيا أرضًا ميتة بغير إذن الإمام ملكها بالإحياء، لأن الإحياء سبب الملك فلا يتوقف على إذنه.';
  const book = (id, bookId, text) => ({ kind: 'lib_book', recordId: 'lib:' + bookId + ':' + id, subjectId: bookId, bookTitle: 'كتاب ' + bookId, title: 'كتاب ' + bookId, publisher: 'مؤلف', author: 'مؤلف', text, fullText: text, locator: 'ج2 · ص10' });
  const ROWS = [book('h', MB.schoolBookIds('hanafi')[0], TEXT + ' (ح)'), book('s', MB.schoolBookIds('shafii')[0], TEXT + ' (ش)')];
  const WRITER = 'من أحيا أرضًا ميتة بغير إذن الإمام ملكها بالإحياء [1].';
  const drive = async (mode, env = {}) => {
    const calls = [];
    const run = await driveTurn({ question: Q, rows: ROWS, writer: WRITER, mode, env,
      ask: async (call) => { calls.push(call); return String((call && call.system) || '').startsWith(BW.BW2_NOTES_SYSTEM) ? JSON.stringify({ n: [] }) : undefined; } });
    const judge = calls.find((call) => String((call && call.system) || '').startsWith(BW.BW2_JUDGE_SYSTEM));
    return { run, calls, system: String((judge || {}).system || ''), body: JSON.stringify((run.writerBodies || [])[0] || ''), t: run.telemetry || {} };
  };
  const inBody = (body, words) => body.includes(JSON.stringify(words).slice(1, -1));
  const TIERS = ['', 'brief', 'normal', 'deep', 'scholar'];

  // 1. the switch and the instructions, for this tier only
  ok('the rule has its own switch, on unless it says off', B2.B2_RULES.includes('P3C') && B2.b2RuleOn('P3C', {}) && !B2.b2RuleOn('P3C', OFF));
  ok('the reader model\'s instructions carry the detailed tier\'s line in the detailed tier, after the others',
    BW.bw2JudgeSystem({}, 'deep').endsWith('\n' + B2.B2_TIER_DEEP_JUDGE) && BW.bw2JudgeSystem({}, 'deep').startsWith(BW.bw2JudgeSystem({})) && B2.B2_TIER_DEEP_JUDGE.startsWith('TIER: DETAILED.'));
  ok('...and in no other tier, nor when no tier is named', TIERS.filter((tier) => tier !== 'deep').every((tier) => !BW.bw2JudgeSystem({}, tier).includes('TIER: DETAILED')) && !BW.bw2JudgeSystem({}).includes('TIER: DETAILED'));
  ok('no tier is sent two tiers\' lines', TIERS.every((tier) => count(BW.bw2JudgeSystem({}, tier), 'TIER: ') <= 1) && !BW.bw2JudgeSystem({}, 'deep').includes('TIER: BRIEF'));
  ok('BRAIND2_P3C=off: the instructions carry none of it in any tier', TIERS.every((tier) => !BW.bw2JudgeSystem(OFF, tier).includes('TIER: DETAILED')) && BW.bw2JudgeSystem(OFF, 'brief') === BW.bw2JudgeSystem({}, 'brief'));

  // 2. the turn
  const deep = await drive('deep');
  ok('a detailed turn: the judge is sent the tier\'s line and the writer the tier\'s instruction, and the record says so',
    deep.system.endsWith(B2.B2_TIER_DEEP_JUDGE) && inBody(deep.body, B2.B2_TIER_DEEP_WRITER) && deep.t.tierRule === 'deep', oneLine(deep.system).slice(-120));
  ok('a detailed turn is sent no word of the brief tier: not its line, not its instruction, not its ladder', !deep.system.includes('TIER: BRIEF') && !inBody(deep.body, B2.B2_TIER_BRIEF_WRITER) && !inBody(deep.body, B2.B2_LADDER_LEAD));
  for (const mode of ['brief', 'scholar']) {
    const other = await drive(mode);
    ok('a ' + mode + ' turn: neither the judge nor the writer is sent the detailed tier\'s instruction', !other.system.includes('TIER: DETAILED') && !inBody(other.body, B2.B2_TIER_DEEP_WRITER) && other.t.tierRule !== 'deep');
  }
  const off = await drive('deep', OFF);
  ok('BRAIND2_P3C=off: a detailed turn is the one it was -- no tier line for the judge, no instruction for the writer, no mark in the record',
    !off.system.includes('TIER: DETAILED') && !inBody(off.body, B2.B2_TIER_DEEP_WRITER) && off.t.tierRule === undefined && off.run.text === deep.run.text);
  ok('no call is added: the same calls, on and off', deep.calls.length === off.calls.length && deep.run.writerCalls === off.run.writerCalls && deep.run.net.fetch === 0);

  // 3. what the instruction says (the owner's definition of the tier) and the tier's measure of search
  ok('the writer\'s instruction: the adopted view, its elaboration from the pinned texts, its evidence and how it bears as the text says, nothing made up, no list of the dispute unless asked, and what the reader asked for by name',
    ['على القول المعتمد', 'من النصوص المثبتة', 'وأدلّتَه كما وردت في النصوص', 'ووجهَ دلالة كل دليل على الحكم كما قرّره النص', 'فلا تُنشئه من عندك', 'ولا تسرد الخلاف إلا أن يطلبه السائل', 'وما طلبه السائل بعينه'].every((w) => B2.B2_TIER_DEEP_WRITER.includes(w)));
  ok('the judge\'s line: the passage that states the ruling, those that carry its evidence and how it bears, its conditions; the views only when asked; what was asked for by name',
    ['STATES the ruling', 'carry its evidence', 'how the evidence bears', 'conditions, exceptions and branches', 'only when the reader asks for the views', 'asked for by name'].every((w) => B2.B2_TIER_DEEP_JUDGE.includes(w)));
  ok('the tier\'s measure of search: the place with the page after it, the reader\'s notes, and at most two rounds of looking again',
    BW.BW2_PAGES_AFTER.deep >= 1 && BW.BW2_PLACE_CHARS.deep > BW.BW2_PLACE_CHARS.brief && !!BW.bw2NotesMeasure('deep', {}) && !BW.bw2NotesMeasure('brief', {}) && BW.bw2EnoughKinds('deep', {}).length === 2);

  // 4. where the rule sits
  const src = read('lib/before-writing-v2.js');
  ok('the tier is the turn\'s own: the line and the instruction are chosen by the mode alone, each in one place',
    count(src, "(tier === 'deep' && b2RuleOn('P3C', env) ? '\\n' + B2_TIER_DEEP_JUDGE : '')") === 1 && count(src, "const deepTierOn = mode === 'deep' && b2RuleOn('P3C', env);") === 1
    && count(src, 'B2_TIER_DEEP_WRITER') === 2 && count(src, 'B2_TIER_DEEP_JUDGE') === 2);
};

// ---- rule P3D: the scholar tier -------------------------------------------------------------------------------------------------
// STAND-INS: the rows, the judge's reply (the helper's own: every candidate kept) and the writer's words are hand-written; no
// library and no model was called here. What the reader model keeps and what the writer writes under the instruction is the
// preview's to show.
RULES.P3D = async ({ B2, BW }) => {
  const MB = await esm('lib/madhhab-books.js');
  const OFF = { BRAIND2_P3D: 'off' };
  const Q = 'ما أقوال أهل العلم في إحياء الأرض الموات بغير إذن الإمام؟';
  const TEXT = 'ومن أحيا أرضًا ميتة بغير إذن الإمام ملكها بالإحياء، لأن الإحياء سبب الملك فلا يتوقف على إذنه.';
  const book = (id, bookId, text) => ({ kind: 'lib_book', recordId: 'lib:' + bookId + ':' + id, subjectId: bookId, bookTitle: 'كتاب ' + bookId, title: 'كتاب ' + bookId, publisher: 'مؤلف', author: 'مؤلف', text, fullText: text, locator: 'ج2 · ص10' });
  const ROWS = [book('h', MB.schoolBookIds('hanafi')[0], TEXT + ' (ح)'), book('s', MB.schoolBookIds('shafii')[0], TEXT + ' (ش)')];
  const WRITER = 'من أحيا أرضًا ميتة بغير إذن الإمام ملكها بالإحياء [1].';
  const drive = async (mode, env = {}, writer = WRITER) => {
    const calls = [];
    // (ORDER BRAIN-D B2R2: this block proves the tier's instruction byte for byte as batch 2 wrote it; round 2's rule R2E sends it with one phrase
    // reworded -- proven in its own gate, braindb2r2; here it is off. ORDER CC13, part P3: what the writer is sent is rule R2EW's switch.)
    const run = await driveTurn({ question: Q, rows: ROWS, writer, mode, env: { BRAIND2_R2EW: 'off', ...env },
      ask: async (call) => { calls.push(call); return String((call && call.system) || '').startsWith(BW.BW2_NOTES_SYSTEM) ? JSON.stringify({ n: [] }) : undefined; } });
    const judge = calls.find((call) => String((call && call.system) || '').startsWith(BW.BW2_JUDGE_SYSTEM));
    return { run, calls, system: String((judge || {}).system || ''), body: JSON.stringify((run.writerBodies || [])[0] || ''), t: run.telemetry || {} };
  };
  const inBody = (body, words) => body.includes(JSON.stringify(words).slice(1, -1));
  const TIERS = ['', 'brief', 'normal', 'deep', 'scholar'];
  const LINE = { brief: 'TIER: BRIEF', deep: 'TIER: DETAILED', scholar: 'TIER: SCHOLAR' };
  const tierOf = (tier) => (tier === 'deep' || tier === 'scholar' ? tier : 'brief');

  // 1. the switch and the instructions, for this tier only
  ok('the rule has its own switch, on unless it says off', B2.B2_RULES.includes('P3D') && B2.b2RuleOn('P3D', {}) && !B2.b2RuleOn('P3D', OFF));
  ok('the reader model\'s instructions carry the scholar tier\'s line in the scholar tier, after the others',
    BW.bw2JudgeSystem({}, 'scholar').endsWith('\n' + B2.B2_TIER_SCHOLAR_JUDGE) && BW.bw2JudgeSystem({}, 'scholar').startsWith(BW.bw2JudgeSystem({})) && B2.B2_TIER_SCHOLAR_JUDGE.startsWith('TIER: SCHOLAR.'));
  ok('...and in no other tier, nor when no tier is named', TIERS.filter((tier) => tier !== 'scholar').every((tier) => !BW.bw2JudgeSystem({}, tier).includes('TIER: SCHOLAR')) && !BW.bw2JudgeSystem({}).includes('TIER: '));
  ok('EVERY tier is sent its own line and no other tier\'s: one tier line each, the tier\'s own',
    TIERS.every((tier) => count(BW.bw2JudgeSystem({}, tier), 'TIER: ') === 1 && BW.bw2JudgeSystem({}, tier).includes(LINE[tierOf(tier)] + '.')));
  ok('BRAIND2_P3D=off: the instructions carry none of it in any tier, and the other tiers\' are as they were', TIERS.every((tier) => !BW.bw2JudgeSystem(OFF, tier).includes('TIER: SCHOLAR'))
    && ['brief', 'deep'].every((tier) => BW.bw2JudgeSystem(OFF, tier) === BW.bw2JudgeSystem({}, tier)));

  // 2. the turn
  const scholar = await drive('scholar');
  ok('a scholar turn: the judge is sent the tier\'s line and the writer the tier\'s instruction, and the record says so',
    scholar.system.endsWith(B2.B2_TIER_SCHOLAR_JUDGE) && inBody(scholar.body, B2.B2_TIER_SCHOLAR_WRITER) && scholar.t.tierRule === 'scholar', oneLine(scholar.system).slice(-120));
  ok('a scholar turn is sent no word of the other tiers', !scholar.system.includes('TIER: BRIEF') && !scholar.system.includes('TIER: DETAILED') && !inBody(scholar.body, B2.B2_TIER_BRIEF_WRITER) && !inBody(scholar.body, B2.B2_TIER_DEEP_WRITER) && !inBody(scholar.body, B2.B2_LADDER_LEAD));
  const WRITERS = { brief: B2.B2_TIER_BRIEF_WRITER, deep: B2.B2_TIER_DEEP_WRITER, scholar: B2.B2_TIER_SCHOLAR_WRITER };
  let wrong = 0;
  for (const mode of ['brief', 'deep', 'scholar']) {
    const run = mode === 'scholar' ? scholar : await drive(mode);
    for (const other of ['brief', 'deep', 'scholar']) if (other !== mode && (run.system.includes(LINE[other]) || inBody(run.body, WRITERS[other]))) wrong += 1;
    if (!(run.system.includes(LINE[mode]) && inBody(run.body, WRITERS[mode]))) wrong += 1;
    if (mode !== 'scholar') ok('a ' + mode + ' turn: neither the judge nor the writer is sent the scholar tier\'s instruction', !run.system.includes('TIER: SCHOLAR') && !inBody(run.body, B2.B2_TIER_SCHOLAR_WRITER) && run.t.tierRule !== 'scholar');
  }
  ok('the three tiers driven: a tier\'s instruction reaching the wrong tier, or missing from its own -- none', wrong === 0, String(wrong));
  const off = await drive('scholar', OFF);
  ok('BRAIND2_P3D=off: a scholar turn is the one it was -- no tier line for the judge, no instruction for the writer, no mark in the record',
    !off.system.includes('TIER: SCHOLAR') && !inBody(off.body, B2.B2_TIER_SCHOLAR_WRITER) && off.t.tierRule === undefined && off.run.text === scholar.run.text);
  ok('no call is added: the same calls, on and off', scholar.calls.length === off.calls.length && scholar.run.writerCalls === off.run.writerCalls && scholar.run.net.fetch === 0);

  // 3. what the instruction says (the owner's definition of the tier), the offer to continue, and the tier's measure of search
  ok('the writer\'s instruction: the views with their owners, each with its evidence and its text\'s mark; the narrations inside a school and what its people rely on; the cause of the dispute; each side\'s reply; nothing inferred',
    ['الأقوالَ في المسألة منسوبةً إلى أصحابها', 'مع دليله وعلامةِ نصّه', 'روايةٍ أو وجهٍ داخل المذهب الواحد', 'المعتمدَ منها عند أهل المذهب', 'سببَ الخلاف', 'جوابَ كل فريقٍ عن دليل مخالفه', 'فلا تستنبطه ولا تُنشئه'].every((w) => B2.B2_TIER_SCHOLAR_WRITER.includes(w)));
  ok('...no volume and no page of the writer\'s own, and a closing line that offers to continue, in the form named, with no ruling and no name',
    ['ولا تكتب رقمَ جزءٍ ولا صفحةٍ من عندك', 'ثم اختم بسطرٍ واحدٍ تعرض فيه التكملة', '«' + B2.B2_SCHOLAR_OFFER_FORM + '…»', 'بلا حكمٍ ولا اسمِ مذهبٍ أو عالمٍ في هذا السطر'].every((w) => B2.B2_TIER_SCHOLAR_WRITER.includes(w)));
  ok('the judge\'s line: every view with its owner, a second narration inside a school, what the later scholars rely on, the cause of the dispute, each side\'s answer; what was asked for by name',
    ['states a view with its owner', 'second narration or view inside the same school', 'later scholars of a school rely on', 'cause of the dispute', 'answers the other side\'s evidence', 'asked for by name'].every((w) => B2.B2_TIER_SCHOLAR_JUDGE.includes(w)));
  {
    const OFFER = B2.B2_SCHOLAR_OFFER_FORM + ' من أدلة كل قول ومناقشتها.';
    const offered = await drive('scholar', {}, WRITER + '\n\n' + OFFER);
    ok('the offer to continue, written in the form the instruction names, passes the release checks and closes the reader\'s answer', offered.run.text.includes(OFFER) && (offered.run.held || []).length === 0, JSON.stringify((offered.run.units || []).map((u) => u.status)));
    const named = await drive('scholar', {}, WRITER + '\n\n' + B2.B2_SCHOLAR_OFFER_FORM + ' من تفصيل مذهب الحنابلة في المسألة.');
    ok('the release checks stay: an offer that names a school is an ascription with no mark, and is held (why the instruction forbids a name there)', !named.run.text.includes('مذهب الحنابلة') && (named.run.held || []).length === 1);
  }
  ok('the tier\'s measure of search: the place with the three pages after it, more notes than the detailed tier, and three rounds of looking again, the last in the comparative books',
    BW.BW2_PAGES_AFTER.scholar === 3 && BW.BW2_PAGES_AFTER.scholar > BW.BW2_PAGES_AFTER.deep && BW.BW2_PLACE_CHARS.scholar > BW.BW2_PLACE_CHARS.deep
    && BW.bw2NotesMeasure('scholar', {}).rows > BW.bw2NotesMeasure('deep', {}).rows && JSON.stringify(BW.bw2EnoughKinds('scholar', {})) === JSON.stringify(['wording', 'book', 'comparative']));

  // 4. where the rule sits
  const src = read('lib/before-writing-v2.js');
  ok('the tier is the turn\'s own: the line and the instruction are chosen by the mode alone, each in one place',
    count(src, "(tier === 'scholar' && b2RuleOn('P3D', env) ? '\\n' + B2_TIER_SCHOLAR_JUDGE : '')") === 1 && count(src, "const scholarTierOn = mode === 'scholar' && b2RuleOn('P3D', env);") === 1
    && count(src, 'B2_TIER_SCHOLAR_WRITER') === 2 && count(src, 'B2_TIER_SCHOLAR_JUDGE') === 2);
};

// ---- rule P3E: a stored fatwa with no link (and the repair of part P3f's finding) ------------------------------------------
// STAND-INS: the stored records, the names of their books, the judge's and the writer's words are hand-written. The two
// collections are the tree's own roster rows (the first with no source domain, the first with one). What is tested is the tree's
// record test (lib/fatwa-service.js normalizeRecord), its source line (lib/braind-b2.js) and the turn that shows the line.
RULES.P3E = async ({ B2, BW, RP, FF, FC }) => {
  const FS = await esm('lib/fatwa-service.js');
  const normalize = FS.__fatwaTest.normalizeRecord;
  const OFF = { BRAIND2_P3E: 'off' };
  const Q = '\u0645\u0627 \u062d\u0643\u0645 \u0625\u0642\u0631\u0627\u0631 \u0627\u0644\u0645\u0631\u064a\u0636 \u0645\u0631\u0636 \u0627\u0644\u0645\u0648\u062a \u0628\u062f\u064a\u0646 \u0644\u0648\u0627\u0631\u062b\u0647\u061f';
  const TITLE = '\u062d\u0643\u0645 \u0625\u0642\u0631\u0627\u0631 \u0627\u0644\u0645\u0631\u064a\u0636 \u0628\u062f\u064a\u0646 \u0644\u0648\u0627\u0631\u062b\u0647';
  const OWN_Q = '\u0645\u0627 \u062d\u0643\u0645 \u0625\u0642\u0631\u0627\u0631 \u0627\u0644\u0645\u0631\u064a\u0636 \u0645\u0631\u0636 \u0627\u0644\u0645\u0648\u062a \u0628\u062f\u064a\u0646 \u0644\u0623\u062d\u062f \u0648\u0631\u062b\u062a\u0647\u061f';
  const ANSWER_A = '\u0625\u0642\u0631\u0627\u0631 \u0627\u0644\u0645\u0631\u064a\u0636 \u0645\u0631\u0636 \u0627\u0644\u0645\u0648\u062a \u0628\u062f\u064a\u0646 \u0644\u0648\u0627\u0631\u062b\u0647 \u0644\u0627 \u064a\u0642\u0628\u0644 \u0625\u0644\u0627 \u0628\u0628\u064a\u0646\u0629 \u0623\u0648 \u0628\u0625\u062c\u0627\u0632\u0629 \u0628\u0627\u0642\u064a \u0627\u0644\u0648\u0631\u062b\u0629\u060c \u0644\u0623\u0646\u0647 \u0645\u062a\u0647\u0645 \u0641\u064a \u0625\u0642\u0631\u0627\u0631\u0647\u060c \u0641\u0625\u0646 \u0642\u0627\u0645\u062a \u0628\u0647 \u0628\u064a\u0646\u0629 \u0623\u0648 \u0623\u062c\u0627\u0632\u0647 \u0627\u0644\u0648\u0631\u062b\u0629 \u0644\u0632\u0645 \u0648\u0623\u062e\u0630 \u0645\u0646 \u0627\u0644\u062a\u0631\u0643\u0629.';
  const ANSWER_B = '\u0625\u0642\u0631\u0627\u0631 \u0627\u0644\u0645\u0631\u064a\u0636 \u0645\u0631\u0636 \u0627\u0644\u0645\u0648\u062a \u0628\u062f\u064a\u0646 \u0644\u0648\u0627\u0631\u062b\u0647 \u0645\u0648\u0642\u0648\u0641 \u0639\u0644\u0649 \u0625\u062c\u0627\u0632\u0629 \u0628\u0642\u064a\u0629 \u0627\u0644\u0648\u0631\u062b\u0629 \u0639\u0646\u062f \u0643\u062b\u064a\u0631 \u0645\u0646 \u0623\u0647\u0644 \u0627\u0644\u0639\u0644\u0645\u060c \u0641\u0625\u0646 \u0623\u062c\u0627\u0632\u0648\u0647 \u0646\u0641\u0630 \u0648\u0625\u0646 \u0631\u062f\u0648\u0647 \u0644\u0645 \u064a\u0646\u0641\u0630 \u0625\u0644\u0627 \u0623\u0646 \u062a\u0634\u0647\u062f \u0628\u0647 \u0628\u064a\u0646\u0629 \u0639\u0627\u062f\u0644\u0629.';
  const BOOK_A = '\u0645\u062c\u0645\u0648\u0639 \u0627\u0644\u062f\u0631\u0648\u0633 \u0648\u0627\u0644\u0623\u062c\u0648\u0628\u0629 012';
  const BOOK_B = '\u0644\u0642\u0627\u0621\u0627\u062a \u0627\u0644\u0628\u0627\u0628 \u0627\u0644\u0645\u0641\u062a\u0648\u062d \u0627\u0644\u062b\u0627\u0646\u064a\u0629';
  const READING = matterReading(RP, Q, { matter: '\u0625\u0642\u0631\u0627\u0631 \u0627\u0644\u0645\u0631\u064a\u0636 \u0645\u0631\u0636 \u0627\u0644\u0645\u0648\u062a \u0644\u0648\u0627\u0631\u062b', limits: [{ k: 'kind', t: '\u0644\u0648\u0627\u0631\u062b\u0647' }], asks: 'ruling' });
  // (both inside the brief tier's circle, so the brief turn below takes their fatwas as candidates)
  const circle = new Set(FC.FATWA_BRIEF_CIRCLE.flatMap((ring) => ring.ids));
  const NOLINK = FC.FATWA_SCHOLARS.find((s) => !s.sourceDomain && circle.has(s.id));
  const LINKED = FC.FATWA_SCHOLARS.find((s) => s.sourceDomain && s.id !== 'aljasser' && circle.has(s.id));
  ok('the roster still has, inside the brief circle, a collection with no source domain and a collection with one', !!NOLINK && !!LINKED);
  const raw = (scholar, { link = '', type = 'question_answer', book = BOOK_A, n = 1, answer = ANSWER_A } = {}) => ({
    uid: scholar.id + ':' + n, id: n, scholar: { id: scholar.id, name: scholar.name }, collection: { id: scholar.id + ':1', kind: '1', name: book },
    title: TITLE, content: { type, question: OWN_Q, answer }, source: { url: link, canonicalUrl: link },
  });
  const ctx = { currentQuestion: Q, resolvedTopic: Q };
  const ownLink = 'https://' + LINKED.sourceDomain + '/fatwa/1';

  // 1. the record test
  const linked = normalize(raw(LINKED, { link: ownLink }), ctx, false);
  ok('the fixture is a record the test accepts when it carries its collection\'s link', !!linked && linked.url === ownLink && FF.recordUsableAsFatwa(linked) && FF.substantiveFatwaAnswer(linked), JSON.stringify(linked && { url: linked.url }));
  ok('the fixture reaches the fault: without the caller\'s word the same record with no link is refused (a collection with no source domain, and one with a domain)',
    normalize(raw(NOLINK), ctx, false) === null && normalize(raw(LINKED), ctx, false) === null && normalize(raw(NOLINK), ctx, true) === null);
  const kept = normalize(raw(NOLINK, { book: BOOK_A + ' --- \u0641\u0644\u0627\u0646 \u0628\u0646 \u0641\u0644\u0627\u0646.DOC' }), ctx, false, true);
  ok('on the caller\'s word a record with no link is kept: marked, with no link, its book\'s name made fit to print, a complete written fatwa shown in full',
    !!kept && kept.noLink === true && kept.url === '' && kept.sourceBook === BOOK_A && kept.publisher === NOLINK.name && FF.recordUsableAsFatwa(kept) && kept.displayPolicy === 'full',
    JSON.stringify(kept && { noLink: kept.noLink, url: kept.url, book: kept.sourceBook, policy: kept.displayPolicy }));
  const keptOfLinked = normalize(raw(LINKED), ctx, false, true);
  ok('...also in a collection that has a source domain (the decision speaks of every stored fatwa with no link)', !!keptOfLinked && keptOfLinked.noLink === true && keptOfLinked.url === '');
  ok('a record whose link is on another host is still refused, and one whose link is not https, and one with a user name in it',
    normalize(raw(LINKED, { link: 'https://elsewhere.invalid/fatwa/1' }), ctx, false, true) === null && normalize(raw(NOLINK, { link: 'https://elsewhere.invalid/fatwa/1' }), ctx, false, true) === null
    && normalize(raw(LINKED, { link: 'http://' + LINKED.sourceDomain + '/fatwa/1' }), ctx, false, true) === null && normalize(raw(LINKED, { link: 'https://u:p@' + LINKED.sourceDomain + '/fatwa/1' }), ctx, false, true) === null);
  ok('an automatic transcript with no link is still refused (a written fatwa only)', normalize(raw(NOLINK, { type: 'auto_transcript_official_video' }), ctx, false, true) === null);
  ok('a record with no question, or no answer, is still refused', normalize({ ...raw(NOLINK), content: { type: 'question_answer', question: '', answer: ANSWER_A } }, ctx, false, true) === null
    && normalize({ ...raw(NOLINK), content: { type: 'question_answer', question: OWN_Q, answer: '' } }, ctx, false, true) === null);
  const linkedAsked = normalize(raw(LINKED, { link: ownLink }), ctx, false, true);
  ok('a record with its link is the record it was, whether such records are asked for or not (no mark)', JSON.stringify({ ...linkedAsked, raw: null }) === JSON.stringify({ ...linked, raw: null }) && linkedAsked.noLink === undefined && linkedAsked.sourceBook === undefined);

  // 2. the book's name, as the record gives it, made fit to print
  ok('what follows the dashes (the author\'s name) and a file\'s suffix go', B2.b2SourceBook('\u0634\u0631\u062d \u0643\u062a\u0627\u0628 \u0627\u0644\u0628\u064a\u0648\u0639 --- \u0641\u0644\u0627\u0646 \u0628\u0646 \u0641\u0644\u0627\u0646.DOC') === '\u0634\u0631\u062d \u0643\u062a\u0627\u0628 \u0627\u0644\u0628\u064a\u0648\u0639' && B2.b2SourceBook('\u0634\u0631\u062d \u0643\u062a\u0627\u0628 \u0627\u0644\u0628\u064a\u0648\u0639.docx') === '\u0634\u0631\u062d \u0643\u062a\u0627\u0628 \u0627\u0644\u0628\u064a\u0648\u0639');
  ok('a file\'s code before the name goes', B2.b2SourceBook('Fiqh00112 \u0634\u0631\u062d \u0643\u062a\u0627\u0628 \u0627\u0644\u0628\u064a\u0648\u0639 --- \u0641\u0644\u0627\u0646') === '\u0634\u0631\u062d \u0643\u062a\u0627\u0628 \u0627\u0644\u0628\u064a\u0648\u0639');
  ok('a name with no Arabic word in it names no book to a reader', B2.b2SourceBook('H0841') === '' && B2.b2SourceBook('Tape-noor-0323') === '' && B2.b2SourceBook('') === '' && B2.b2SourceBook(null) === '');
  ok('an issue or a volume in the name is kept as the record has it', B2.b2SourceBook('\u0645\u062c\u0644\u0629 \u0627\u0644\u062f\u0631\u0627\u0633\u0627\u062a 030') === '\u0645\u062c\u0644\u0629 \u0627\u0644\u062f\u0631\u0627\u0633\u0627\u062a 030' && B2.b2SourceBook('\u062c 02') === '' && B2.b2SourceBook('\u0627\u0644\u062c\u0632\u0621 02') === '\u0627\u0644\u062c\u0632\u0621 02');
  ok('brackets, quotation marks and markup never pass', B2.b2SourceBook('\u0634\u0631\u062d [1] <b>\u0643\u062a\u0627\u0628</b> \u00ab\u0627\u0644\u0628\u064a\u0648\u0639\u00bb "\u0627\u0644\u0623\u0648\u0644"') === '\u0634\u0631\u062d 1 b \u0643\u062a\u0627\u0628 /b \u0627\u0644\u0628\u064a\u0648\u0639 \u0627\u0644\u0623\u0648\u0644');
  const long = B2.b2SourceBook(Array.from({ length: 30 }, () => '\u0643\u062a\u0627\u0628').join(' '));
  ok('a long name is cut at a word within the bound', long.length <= B2.B2_NOLINK_BOOK_CHARS + 1 && long.endsWith('\u2026') && !long.includes('  '), String(long.length));

  // 3. the source line
  const rowOf = (rec, ref) => ({ kind: 'fatwa', title: rec.title, url: rec.url, publisher: rec.publisher, scholarId: rec.scholarId, text: rec.answer, passage: rec.passage, recordId: rec.id + (ref ? ':' + ref : ''),
    ...(rec.noLink === true ? { noLink: true, sourceBook: rec.sourceBook } : {}), fatwaRecord: Object.freeze({ ...rec, raw: null }) });
  const LINE_A = B2.B2_NOLINK_SOURCE + NOLINK.name + B2.B2_NOLINK_FROM + BOOK_A + '.';
  ok('the line names the collection and the book the record names', B2.b2NoLinkSourceLine(rowOf(kept)) === LINE_A, B2.b2NoLinkSourceLine(rowOf(kept)));
  ok('with no printable book it names the collection alone', B2.b2NoLinkSourceLine({ ...rowOf(kept), sourceBook: 'H0841' }) === B2.B2_NOLINK_SOURCE + NOLINK.name + '.');
  ok('a row with a link, a row without the mark, and a row with no collection name get no line',
    B2.b2NoLinkSourceLine(rowOf(linked)) === '' && B2.b2NoLinkSourceLine({ ...rowOf(kept), noLink: undefined }) === '' && B2.b2NoLinkSourceLine({ ...rowOf(kept), url: ownLink }) === ''
    && B2.b2NoLinkSourceLine({ ...rowOf(kept), publisher: '' }) === '' && B2.b2NoLinkSourceLine(null) === '');
  ok('the line carries no mark, no bracket and no markup', !/[\[\]<>\u00ab\u00bb"]/u.test(LINE_A) && !/\[\[/u.test(LINE_A));

  // 4. the turn: the fatwa that opens the answer
  const HEAD = '## ' + FF.HEADING_TEXT;
  const same = (n) => JSON.stringify({ d: Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, i + 1 === n ? 2 : 1])), m: Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, 'w'])), q: { [n]: 'same' } });
  const plain = (n) => JSON.stringify({ d: Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, 1])), m: Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, 'w'])) });
  const WRITER = '\u0625\u0642\u0631\u0627\u0631 \u0627\u0644\u0645\u0631\u064a\u0636 \u0645\u0631\u0636 \u0627\u0644\u0645\u0648\u062a \u0628\u062f\u064a\u0646 \u0644\u0648\u0627\u0631\u062b\u0647 \u0644\u0627 \u064a\u0642\u0628\u0644 \u0625\u0644\u0627 \u0628\u0628\u064a\u0646\u0629 \u0623\u0648 \u0628\u0625\u062c\u0627\u0632\u0629 \u0628\u0627\u0642\u064a \u0627\u0644\u0648\u0631\u062b\u0629 [[1]].';
  const drive = async ({ rows, reply, env = {}, writer = WRITER }) => driveTurn({ question: Q, rows, writer, reading: READING, env: { BRAIND2_P1C: 'off', ...env }, ask: async () => reply });
  const direct = await drive({ rows: [rowOf(kept)], reply: same(1) });
  ok('a stored fatwa with no link opens the answer under its label, and its source line stands where a card would',
    direct.telemetry.directFatwa === true && direct.text.includes(HEAD) && direct.text.includes(BW.BW2_DIRECT_MUFTI + NOLINK.name + '\n' + LINE_A + '\n') && !direct.text.includes('<source')
    && direct.telemetry.noLinkSourceLine === 1 && count(direct.text, LINE_A) === 1, oneLine(direct.text).slice(-300));
  const directOff = await drive({ rows: [rowOf(kept)], reply: same(1), env: OFF });
  ok('BRAIND2_P3E=off: the same row is shown with no source line at all', directOff.telemetry.directFatwa === true && !directOff.text.includes(B2.B2_NOLINK_SOURCE) && directOff.telemetry.noLinkSourceLine === undefined);
  const directLinked = await drive({ rows: [rowOf(linked)], reply: same(1) });
  ok('a stored fatwa with its link keeps its card and gets no line', directLinked.telemetry.directFatwa === true && directLinked.text.includes('<source ') && !directLinked.text.includes(B2.B2_NOLINK_SOURCE));
  const keptB = normalize(raw(NOLINK, { book: BOOK_B, n: 2, answer: ANSWER_B }), ctx, false, true);
  const LINE_B = B2.B2_NOLINK_SOURCE + NOLINK.name + B2.B2_NOLINK_FROM + BOOK_B + '.';
  const two = await drive({ rows: [rowOf(kept), rowOf(keptB)], reply: same(2) });
  const headOfTwo = two.text.includes(LINE_B) ? two.text.slice(0, two.text.indexOf(LINE_B)) : '';
  ok('of two fatwas with no link, the one the reader model called the same question opens the answer, with its own line (each is found by its own row)',
    two.telemetry.directFatwa === true && headOfTwo.includes('\u0645\u0648\u0642\u0648\u0641 \u0639\u0644\u0649 \u0625\u062c\u0627\u0632\u0629 \u0628\u0642\u064a\u0629 \u0627\u0644\u0648\u0631\u062b\u0629') && !headOfTwo.includes('\u0644\u0623\u0646\u0647 \u0645\u062a\u0647\u0645 \u0641\u064a \u0625\u0642\u0631\u0627\u0631\u0647') && !headOfTwo.includes(LINE_A), oneLine(two.text).slice(0, 300));

  // 5. the turn: the writer answers from a fatwa with no link
  const cited = await drive({ rows: [rowOf(kept)], reply: plain(1) });
  ok('a unit that rests on a fatwa with no link is released and its source line follows it, once',
    cited.telemetry.directFatwa !== true && cited.text.includes('\u0644\u0627 \u064a\u0642\u0628\u0644 \u0625\u0644\u0627 \u0628\u0628\u064a\u0646\u0629') && count(cited.text, LINE_A) === 1 && cited.text.indexOf(LINE_A) > cited.text.indexOf('\u0644\u0627 \u064a\u0642\u0628\u0644 \u0625\u0644\u0627 \u0628\u0628\u064a\u0646\u0629') && !cited.text.includes('<source'),
    oneLine(cited.text).slice(0, 300) + ' | ' + JSON.stringify((cited.units || []).map((u) => [u.status, u.statusReason])));
  const twice = await drive({ rows: [rowOf(kept)], reply: plain(1), writer: WRITER + '\n\n' + '\u0641\u0625\u0646 \u0623\u062c\u0627\u0632\u0647 \u0627\u0644\u0648\u0631\u062b\u0629 \u0623\u0648 \u0642\u0627\u0645\u062a \u0628\u0647 \u0628\u064a\u0646\u0629 \u0644\u0632\u0645 \u0648\u0623\u062e\u0630 \u0645\u0646 \u0627\u0644\u062a\u0631\u0643\u0629 [[1]].' });
  ok('two units on the same fatwa: the line is written once', count(twice.text, LINE_A) === 1, oneLine(twice.text).slice(0, 300));
  const citedOff = await drive({ rows: [rowOf(kept)], reply: plain(1), env: OFF });
  ok('BRAIND2_P3E=off: no line', citedOff.text.includes('\u0644\u0627 \u064a\u0642\u0628\u0644 \u0625\u0644\u0627 \u0628\u0628\u064a\u0646\u0629') && !citedOff.text.includes(B2.B2_NOLINK_SOURCE));
  const citedLinked = await drive({ rows: [rowOf(linked)], reply: plain(1) });
  ok('the fixture reaches the card\'s seat: the same unit on a fatwa with its link carries the card, and no line', citedLinked.text.includes('<source ') && !citedLinked.text.includes(B2.B2_NOLINK_SOURCE), oneLine(citedLinked.text).slice(0, 300));

  // 6. who asks for such records: the before-writing path under this rule, and no other path
  const asked = async (extra) => {
    const seen = [];
    await BW.gatherBw2({ question: Q, budgetMs: 400, ...extra, deps: { runTool: async (name, input, c) => { seen.push([name, c ? c.noLinkFatwas : undefined, c ? Object.prototype.hasOwnProperty.call(c, 'noLinkFatwas') : false]); return { text: '', added: [], calls: 1 }; },
      searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, warmEncyclopedia: () => true } });
    return seen.filter((s) => s[0] === 'search_fatawa');
  };
  const askedOn = await asked({ noLinkFatwas: true });
  const askedOff = await asked({});
  ok('the gather tells the fatwa tool to ask for them only when it is told to', askedOn.length > 0 && askedOn.every((s) => s[1] === true) && askedOff.length > 0 && askedOff.every((s) => s[2] === false), JSON.stringify([askedOn, askedOff]));
  const bw = read('lib/before-writing-v2.js');
  const tools = read('lib/free-brain/tools.js');
  const svc = read('lib/fatwa-service.js');
  ok('the turn tells the gather under this rule\'s switch, at its two gathers and its wide pool',
    count(bw, "...(b2RuleOn('P3E', env) ? { noLinkFatwas: true } : {}),") === 2 && count(bw, "noLinkFatwas: b2RuleOn('P3E', env) })") === 1);
  ok('the fatwa tool passes the word on only from its caller\'s context, and the service reads it at its one record test',
    count(tools, "...(ctx.noLinkFatwas === true ? { noLink: true } : {})") === 1 && count(svc, 'options.noLink === true') === 1 && count(svc, 'noLink === true') === 2);
  ok('no other path asks: the older paths\' own calls of the fatwa search carry no such word', count(read('lib/hybrid-deen.js'), 'noLink') === 0 && count(read('lib/free-brain/loop.js'), 'noLinkFatwas') === 0);
  ok('the releaser writes the line under the rule\'s switch, in the card plan', count(read('lib/bw2-units.js'), 'if (b2 && b2.P3E) {') === 1 && count(read('lib/bw2-units.js'), 'b2NoLinkSourceLine(row)') === 1);
};

// ---- the run -----------------------------------------------------------------------------------------------------------
// ---- ORDER CURE R6 (CC6), cure E5: brief content (its own switch BRAIND2_E5; not a rule of batch 2, so it stands after the rule
// blocks and outside B2_RULES) ----------------------------------------------------------------------------------------------------
// STAND-INS: every question, title, row and writer word below is hand-written for the guard, of the KIND of the 8 December witnesses
// (a negated qualifier in a stored title, a one-school question answered with another school's contrast, a takhrij head that denied a
// collector a pinned row named); none of their questions, books or narrations stands here. The wording «نص الحارس ...» is a test
// string, no hadith. Whole turns run offline through the tree's own runBw2Turn (helpers/braind-b1-turn.cjs).
async function cureE5({ BW, UNITS, TK, LAD }) {
  const NC = await esm('lib/bw2-narration-context.js');
  const FT = await esm('lib/fatwa-title.js');
  const TD = await esm('lib/policy/takhrij-disclosure.js');
  const OFF = { BRAIND2_E5: 'off' };
  ok('E5 is on by default, and off only by its own server setting BRAIND2_E5=off',
    NC.ruleE5On({}) === true && NC.ruleE5On(OFF) === false && NC.ruleE5On({ BRAIND2_E5: ' OFF ' }) === false && NC.ruleE5On({ BRAIND2_E4: 'off' }) === true);
  // #16: a negated qualifier that restates the reader's own is no restriction
  {
    const Q = 'ما حكم الطلاق البائن؟';
    const TITLE = 'حكم الطلاق غير الرجعي';
    const on = FT.directMatchFloor(Q, TITLE, '', { e5: true });
    const off = FT.directMatchFloor(Q, TITLE, '');
    ok('E5 #16: «غير الرجعي» after the noun the reader qualified with «البائن» is his own qualifier said by negation: the title passes the floor; without E5 it was read as a condition he did not carry',
      on.ok === true && on.restricted.length === 0 && off.ok === false && off.restricted.length > 0, JSON.stringify({ on, off }));
    ok('E5 #16: J4\'s general reading keeps the same answer', FT.directMatchFloor(Q, TITLE, '', { e5: true, generalQuestion: true }).ok === true
      && FT.directMatchFloor(Q, TITLE, '', { generalQuestion: true }).ok === false);
    // a reader qualifier of the same root as the negated word says the opposite; E5 does not read it as a restatement and leaves
    // the floor's own reading (which the reader model's word, rule P1B, still sieves)
    const SAME_Q = 'ما حكم الطلاق الرجعي؟';
    ok('E5 #16: a reader qualifier of the same root as the negated word is no restatement: E5 leaves that reading as it was',
      FT.restatedNegations(SAME_Q, TITLE).length === 0 && JSON.stringify(FT.directMatchFloor(SAME_Q, TITLE, '', { e5: true })) === JSON.stringify(FT.directMatchFloor(SAME_Q, TITLE, ''))
      && FT.restatedNegations(Q, TITLE).length === 1);
    const bare = FT.directMatchFloor('ما حكم الطلاق؟', TITLE, '', { e5: true });
    ok('E5 #16: a reader who qualified nothing does not carry the title\'s condition', bare.ok === false && bare.restricted.length > 0, JSON.stringify(bare));
    ok('E5 #16: a title with no negation reads as before', JSON.stringify(FT.directMatchFloor(Q, 'حكم الطلاق البائن للمريض', '', { e5: true })) === JSON.stringify(FT.directMatchFloor(Q, 'حكم الطلاق البائن للمريض', '')));
    const src = read('lib/before-writing-v2.js');
    ok('E5 #16: the opening floor and J4\'s veto read the switch (the opening twice, the slice once)',
      count(src, 'directMatchFloor(question, row.title, rec.question, ruleE5On(env) ? { e5: true } : {}).ok') === 1
      && count(src, 'directMatchFloor(question, row.title, rec.question, ruleE5On(env) ? { generalQuestion: true, e5: true } : { generalQuestion: true }).ok') === 1
      && count(src, "directMatchFloor(question, r.title, r.fatwaRecord?.question || '', ruleE5On(env) ? { generalQuestion: true, e5: true } : { generalQuestion: true }).restricted.length > 0") === 1);
  }
  // #18: the takhrij head names the collector a pinned row of the ladder names
  {
    const M = 'نص الحارس الأول للتجربة في هذا الملف';
    const GRADER = LAD.TAKHRIJ_LADDER.find((r) => r.grader && r.n === 23);
    const PLAIN = LAD.TAKHRIJ_LADDER.find((r) => !r.grader && !r.shaykh && r.n === 16);
    const row = (subjectId, text) => ({ kind: 'lib_book', subjectId, recordId: 'lib:' + subjectId + ':0001:001', title: 'باب', text });
    const H = TD.TAKHRIJ_LADDER_HEAD;
    const credit = row(GRADER.ids[0], 'حديث «' + M + '» أخرجه أبو داود من حديث رجل من الصحابة، وإسناده حسن.');
    ok('E5 #18: a grader\'s row that credits the wording: the head names the collector and the grade in his words',
      UNITS.e5RowTakhrijHead(M, [credit], H) === H + 'أبو داود، والحكم عليه في ' + GRADER.display + ': إسناده حسن.', ascii(UNITS.e5RowTakhrijHead(M, [credit], H)));
    const clause = row(GRADER.ids[0], 'حديث آخر في الباب. والترمذي في جامعه بسند ضعيف جدا من حديث رجل من الصحابة «' + M + '».');
    ok('E5 #18: the takhrij books\' own form, the clause opening on the collector, with his book and the companion',
      UNITS.e5RowTakhrijHead(M, [clause], H) === H + 'الترمذي في جامعه من حديث رجل من الصحابة، والحكم عليه في ' + GRADER.display + ': بسند ضعيف جدا.', ascii(UNITS.e5RowTakhrijHead(M, [clause], H)));
    const narrator = row(GRADER.ids[0], 'حديث «' + M + '» أخرجه أبو داود، وفيه رجل وهو ضعيف.');
    ok('E5 #18: a narrator\'s own weakness is no ruling on the hadith: the collector, and no grade',
      UNITS.e5RowTakhrijHead(M, [narrator], H) === H + 'أبو داود، ولم تثبت المكتبة حكما عليه.', ascii(UNITS.e5RowTakhrijHead(M, [narrator], H)));
    const plain = row(PLAIN.ids[0], 'وروينا «' + M + '» رواه أبو داود في السنن بإسناد صحيح.');
    ok('E5 #18: a row whose author is no grader of the ladder gives the collector, never a grade',
      UNITS.e5RowTakhrijHead(M, [plain], H) === H + 'أبو داود، ولم تثبت المكتبة حكما عليه.', ascii(UNITS.e5RowTakhrijHead(M, [plain], H)));
    ok('E5 #18: a row naming no collector, and a row outside the ladder, change nothing',
      UNITS.e5RowTakhrijHead(M, [row(GRADER.ids[0], 'وفي الباب «' + M + '» وهو كثير.')], H) === ''
      && UNITS.e5RowTakhrijHead(M, [{ ...credit, subjectId: 'FC-999999', recordId: 'lib:FC-999999:0001:001' }], H) === '');
    const drive18 = (env) => driveTurn({ question: 'ما صحة حديث «' + M + '»؟', runtime: 'HADITH', rows: [credit], lead: TK.GRADING_HEAD_LAFZ_NOT_PROVED,
      writer: 'حديث «' + M + '» أخرجه أبو داود من حديث رجل من الصحابة، وإسناده حسن [[1]].', env, takhrij: (text) => ({ text, entries: [], problems: [], reason: 'guard_no_takhrij' }) });
    const on = await drive18({});
    const off = await drive18(OFF);
    ok('E5 #18: in a whole turn the head is the pinned row\'s, not the library\'s denial; with BRAIND2_E5=off it is the denial again; nothing is fetched',
      on.text.startsWith(H + 'أبو داود، والحكم عليه في ' + GRADER.display + ': إسناده حسن.') && !on.text.includes(TK.GRADING_HEAD_LAFZ_NOT_PROVED)
      && off.text.startsWith(TK.GRADING_HEAD_LAFZ_NOT_PROVED) && on.net.fetch === 0 && off.net.fetch === 0, ascii(on.text.slice(0, 300)) + ' || ' + ascii(off.text.slice(0, 200)));
  }
  // #17: in a turn limited to one school, another school's ruling is cut
  {
    const cut = (t, s) => UNITS.e5WithoutOtherSchools(t, s);
    const A = 'ويسجد للسهو عند الحنفية بعد السلام، بخلاف الشافعي الذي يراه قبله، وبخلاف مالك الذي يفرق بين الزيادة والنقص؛ واستدلوا بحديث في الباب [[2]].';
    ok('E5 #17: the contrast clauses naming another school go, the asked school\'s ruling and its proof stay, joined as the writer joined them',
      JSON.stringify(cut(A, 'hanafi')) === JSON.stringify({ text: 'ويسجد للسهو عند الحنفية بعد السلام؛ واستدلوا بحديث في الباب [[2]].', cut: 2 }), ascii(cut(A, 'hanafi').text));
    const B = 'ولا يجهر بها عندهم في السرية، بخلاف الشافعي الذي يرى الجهر بها[[3]].';
    ok('E5 #17: the mark of a cut clause stays with the clause before it, as the writer spaced it',
      cut(B, 'hanafi').text === 'ولا يجهر بها عندهم في السرية[[3]].', ascii(cut(B, 'hanafi').text));
    const C = 'وانفرد الحنابلة بهذا القول، أما الحنفية والمالكية فلا يقولون به، وبه قال الحنابلة والشافعية في رواية [[1]].';
    ok('E5 #17: a clause giving only other schools goes; a clause naming the asked school with another stays',
      cut(C, 'hanbali').text === 'وانفرد الحنابلة بهذا القول، وبه قال الحنابلة والشافعية في رواية [[1]].', ascii(cut(C, 'hanbali').text));
    const D = 'وعن أنس بن مالك قال: كان يفعل ذلك، وهو قول الحنفية [[1]].';
    ok('E5 #17: a companion named «بن مالك» is not the imam', cut(D, 'hanafi').cut === 0 && cut(D, 'hanafi').text === D);
    const E = 'ونقل عن الحنفية قولهم: «لا يجب، بخلاف الشافعي الذي أوجبه» [[1]].';
    ok('E5 #17: a quotation is never cut inside', cut(E, 'hanafi').cut === 0 && cut(E, 'hanafi').text === E);
    const F = '<suggestions>\n- ما قول الشافعية في المسألة؟\n</suggestions>';
    ok('E5 #17: the suggestions block, and a turn not limited to one school, are not read', cut(F, 'hanafi').text === F && cut(A, '').text === A);
    const ROW = { kind: 'lib_book', recordId: 'lib:FC-003532:0009:001', subjectId: 'FC-003532', title: 'كتاب الصلاة', heading: 'باب السهو',
      text: 'ويسجد للسهو بعد السلام عندنا، بخلاف الشافعي الذي يراه قبل السلام، والمعنى فيه أن السجود جبر لما وقع في الصلاة كلها.' };
    const W = 'يسجد للسهو بعد السلام عند الحنفية، بخلاف الشافعي الذي يراه قبل السلام، والمعنى فيه أن السجود جبر لما وقع في الصلاة كلها [[1]].';
    const drive17 = (env) => driveTurn({ question: 'متى يسجد للسهو عند الحنفية؟', rows: [ROW], writer: W, env });
    const on = await drive17({});
    const off = await drive17(OFF);
    ok('E5 #17: in a whole one-school turn the other school\'s clause is not delivered and the rest is; with BRAIND2_E5=off it is delivered as before',
      on.text.includes('يسجد للسهو بعد السلام عند الحنفية، والمعنى فيه') && !on.text.includes('الشافعي') && off.text.includes('بخلاف الشافعي الذي يراه قبل السلام')
      && on.net.fetch === 0 && off.net.fetch === 0, ascii(on.text.slice(0, 300)) + ' || ' + ascii(off.text.slice(0, 300)));
    const both = await driveTurn({ question: 'متى يسجد للسهو عند الحنفية والشافعية؟', rows: [ROW], writer: W });
    ok('E5 #17: a turn that asks two schools is not limited to one, and keeps the contrast', both.text.includes('بخلاف الشافعي الذي يراه قبل السلام'), ascii(both.text.slice(0, 300)));
    // A unit that is nothing but another school's ruling is held under the reader's own limit: the closed registry (BW2_HOLD_REASONS,
    // pinned by speed-bw2-guard C3f) gains no reason, so a turn's telemetry fields are what they were.
    // The imam is read with the conjunction joined to his name («والشافعي يراه»).
    const W2 = 'يسجد للسهو بعد السلام عند الحنفية [[1]].\n\nوالشافعي يراه قبل السلام [[1]].';
    const whole = await driveTurn({ question: 'متى يسجد للسهو عند الحنفية؟', rows: [ROW], writer: W2 });
    const wholeOff = await driveTurn({ question: 'متى يسجد للسهو عند الحنفية؟', rows: [ROW], writer: W2, env: OFF });
    const reasons = whole.held.map((u) => u.statusReason || u.reason || u.status);
    ok('E5 #17: a unit left with nothing once the other school is cut is held under outside_reader_limit (no reason is added), the asked school\'s unit is delivered; off delivers both',
      reasons.includes('heldOutsideReaderLimit') && !UNITS.BW2_HOLD_REASONS.includes('other_school')
      && whole.text.includes('يسجد للسهو بعد السلام عند الحنفية') && !whole.text.includes('الشافعي')
      && wholeOff.held.length === 0 && wholeOff.text.includes('والشافعي يراه قبل السلام'), JSON.stringify(reasons) + ' ' + ascii(whole.text.slice(0, 200)));
  }
}

(async () => {
  const mods = {
    B2: await esm('lib/braind-b2.js'), B1: await esm('lib/braind-b1.js'), BW: await esm('lib/before-writing-v2.js'), UNITS: await esm('lib/bw2-units.js'),
    TK: await esm('lib/takhrij.js'), LAD: await esm('lib/takhrij-ladder.js'), RP: await esm('lib/request-plan.js'), REV: await esm('lib/output-reviewer.js'), FF: await esm('lib/full-fatwa.js'), FC: await esm('lib/fatwa-contract.js'),
  };
  const { B2, B1 } = mods;
  console.log('-- 0. the switches');
  ok('every rule of the batch has a guard block here', B2.B2_RULES.every((name) => typeof RULES[name] === 'function') && Object.keys(RULES).every((name) => B2.B2_RULES.includes(name)),
    JSON.stringify({ rules: B2.B2_RULES, blocks: Object.keys(RULES) }));
  for (const name of B2.B2_RULES) {
    if (name === 'P0A') {
      ok('P0A enables only on the literal on value', B2.b2RuleOn(name, { BRAIND2_P0A: 'on' })
        && !B2.b2RuleOn(name, {}) && ['off', 'invalid', 'ON', ' on '].every(value => !B2.b2RuleOn(name, { BRAIND2_P0A: value })));
      continue;
    }
    ok(name + ' is on by default, and off only by its own server setting BRAIND2_' + name + '=off',
      B2.b2RuleOn(name, {}) === true && B2.b2RuleOn(name, { ['BRAIND2_' + name]: 'off' }) === false && B2.b2RuleOn(name, { ['BRAIND2_' + name]: ' OFF ' }) === false
      && B2.b2RuleOn(name, { ['BRAIND2_' + name]: 'on' }) === true && B2.b2RuleOn(name, { BRAIND2_OTHER: 'off' }) === true
      // a batch 1 setting never switches a batch 2 rule, and a batch 2 setting never switches a batch 1 rule
      && B2.b2RuleOn(name, { ['BRAIND_' + name]: 'off' }) === true);
  }
  ok('a name that is not a rule of the batch is never on', B2.b2RuleOn('ZZ', {}) === false);
  ok('b2Switches gives every rule its state', JSON.stringify(Object.keys(B2.b2Switches({}))) === JSON.stringify([...B2.B2_RULES])
    && Object.entries(B2.b2Switches({})).every(([name, value]) => value === (name !== 'P0A')));
  ok('batch 1 keeps its own rules and settings (nothing of BRAIND_<RULE> is renamed)', B1.B1_RULES.every((name) => B1.b1RuleOn(name, { ['BRAIND_' + name]: 'on' }) && !B1.b1RuleOn(name, { ['BRAIND_' + name]: 'off' })
    && B1.b1RuleOn(name, { ['BRAIND2_' + name]: 'off' }) === B1.b1RuleOn(name, {})));
  for (const name of B2.B2_RULES) {
    console.log('-- rule ' + name);
    await RULES[name](mods);
  }
  console.log('-- CC6 cure E5 (BRAIND2_E5)');
  await cureE5(mods);
  console.warn = quiet.warn;
  console.log('');
  console.log((failures ? 'FAIL' : 'PASS') + ' braind-b2: ' + (checks - failures) + '/' + checks);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('CRASH ' + String(e && e.stack || e).replace(/[^\x20-~\n]/g, '?')); process.exit(1); });
