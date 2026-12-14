// guards/braind-b1-guard.cjs -- ORDER BRAIN-D B1 (2026-12-04): the first repair batch of the answer path. ONE GATE, ONE BLOCK
// PER RULE. Each rule of lib/braind-b1.js B1_RULES has a block here, and each block proves its rule BOTH WAYS: on (the
// default) the repair holds; with the rule's server setting off (BRAIND_<RULE>=off) the tree behaves as it did before the
// batch. So a rule that stops working, and a switch that stops switching, both fail here.
//
// The fixtures are NEW questions, rows and writer words of the same KIND as the saved material the rules were measured on
// (the bench, BRAIN-D-B1-evidence): no question, book or narration from the reports stands in this file or in the code.
// Whole turns run offline through the tree's own lib/before-writing-v2.js runBw2Turn (helpers/braind-b1-turn.cjs).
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
const ascii = (s) => String(s).replace(/[^\x20-~]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')).slice(0, 600);
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const quiet = { warn: console.warn };
console.warn = () => {};
// A rule's server setting, off for the length of one call (the seats that read process.env).
const withEnv = (name, value, fn) => {
  const was = process.env[name];
  process.env[name] = value;
  const restore = () => { if (was === undefined) delete process.env[name]; else process.env[name] = was; };
  let out;
  try { out = fn(); } catch (e) { restore(); throw e; }
  if (out && typeof out.then === 'function') return out.finally(restore);
  restore();
  return out;
};

// ---- shared fixtures ---------------------------------------------------------------------------------------------------
// Book ids are real catalogue ids (lib/data/madhhab-catalog.js), so a row's school is the catalogue's; titles and passages
// are written for this guard.
const BOOK = { hanafi: 'FC-003516', maliki: 'FC-003566', shafii: 'FC-003638', hanbali: 'FC-003706' };
const LABEL = { hanafi: 'الحنفية', maliki: 'المالكية', shafii: 'الشافعية', hanbali: 'الحنابلة' };
// A title that does not carry the school's name: the ledger reads a card's title as text, and the fixtures must not lean on that.
const TITLE = { hanafi: 'مختصر الفروع الأول', maliki: 'مختصر الفروع الثاني', shafii: 'مختصر الفروع الثالث', hanbali: 'مختصر الفروع الرابع' };
const ownRow = (school, text, n = 1) => ({ kind: 'lib_book', subjectId: BOOK[school], bookTitle: TITLE[school], title: TITLE[school],
  author: 'مؤلف الكتاب', locator: 'ج1 ص' + (10 * n), text });
const encRow = (text, id = 'ENC-B1-1') => ({ kind: 'encyclopedia', title: 'مسح', publisher: 'الموسوعة الفقهية الكويتية', part: 37, recordId: id, text });
// Two sibling questions that ask for the four schools; neither stands in the saved material.
const Q_TURBAN = 'ما حكم المسح على العمامة في الوضوء عند المذاهب الأربعة؟';
const Q_WITR = 'ما حكم صلاة الوتر على الراحلة في السفر عند المذاهب الأربعة؟';

const RULES = {};

// ---- A1: no absence statement the turn's own evidence contradicts; no fixed "I did not find" under content or a card --------
RULES.A1 = async ({ B1, BW, UNITS, LOOP, CL }) => {
  const names = UNITS.schoolsNamed;
  const absent = UNITS.statesSchoolAbsence;
  const hanafiLine = CL.ledgerSchoolSentence(LABEL.hanafi);
  const shafiiLine = CL.ledgerSchoolSentence(LABEL.shafii);
  // 1. the reading of the evidence, on its own
  const hanafiOwn = { ...ownRow('hanafi', 'ولا يجوز المسح على العمامة لأنه لا حرج في نزعها.'), ref: 2 };
  const enc = { ...encRow('ذهب المالكية والشافعية والحنفية إلى أنه لا يجزئ المسح على العمامة وحدها.'), ref: 1 };
  const turnOf = (rows, heldUnits = []) => ({ rows, heldUnits, namesSchools: names, statesAbsence: absent });
  ok('A1 the school\'s own book pinned contradicts "no text was found for it"', B1.absenceRefuted('hanafi', turnOf([enc, hanafiOwn])) === true);
  ok('A1 a row that only NAMES the school does not (the measured true absence: a name on a neighbouring matter)', B1.absenceRefuted('hanafi', turnOf([enc])) === false);
  ok('A1 ...but a unit about the school drafted on that row and held does',
    B1.absenceRefuted('hanafi', turnOf([enc], [{ reason: 'unsupported_group', text: 'ذهب الحنفية إلى المنع [[1]].', refs: [1] }])) === true);
  ok('A1 a held unit that itself says nothing was found is not a drafted position',
    B1.absenceRefuted('hanafi', turnOf([enc], [{ reason: 'uncited_attribution', text: 'لم أقف على نص للحنفية في هذه المسألة [[1]].', refs: [1] }])) === false);
  ok('A1 a unit held as a repeat, or drafted on no row for the school, is not one either',
    B1.absenceRefuted('hanafi', turnOf([enc], [{ reason: 'repeat', text: 'ذهب الحنفية إلى المنع [[1]].', refs: [1] }])) === false
    && B1.absenceRefuted('hanbali', turnOf([enc], [{ reason: 'unsupported_group', text: 'ذهب الحنابلة إلى الجواز [[1]].', refs: [1] }])) === false);
  ok('A1 another school\'s book proves nothing about this one', B1.absenceRefuted('maliki', turnOf([hanafiOwn])) === false);
  ok('A1 the ledger\'s sentence is read back to its school', B1.ledgerSchoolOf(hanafiLine, [{ key: 'hanafi', label: LABEL.hanafi }, { key: 'shafii', label: LABEL.shafii }], CL.ledgerSchoolSentence) === 'hanafi'
    && B1.ledgerSchoolOf('جملة أخرى.', [{ key: 'hanafi', label: LABEL.hanafi }], CL.ledgerSchoolSentence) === '');

  // 2. whole turns: the ledger's line, both ways
  const others = 'ذهب المالكية والشافعية إلى أنه لا يجزئ المسح على العمامة وحدها [[1]].\n\nوذهب الحنابلة إلى جواز المسح عليها بشروط [[1]].';
  const rowsOwn = [encRow('ذهب المالكية والشافعية إلى أنه لا يجزئ المسح على العمامة وحدها، وذهب الحنابلة إلى جواز المسح عليها بشروط.'),
    ownRow('hanafi', 'ولا يجوز المسح على العمامة والقلنسوة لأنه لا حرج في نزعهما.')];
  const on = await driveTurn({ question: Q_TURBAN, rows: rowsOwn, writer: others });
  const off = await driveTurn({ question: Q_TURBAN, rows: rowsOwn, writer: others, env: { BRAIND_A1: 'off' } });
  ok('A1 turn: the school\'s own book is pinned and nothing was written of it -> the server does not say "no text was found"',
    on.net.fetch === 0 && !on.text.includes(hanafiLine) && on.released.length === 2, on.text);
  ok('A1 turn: ...with BRAIND_A1=off the line is written as before the batch', off.text.includes(hanafiLine) && off.text.startsWith(on.text.trimEnd().slice(0, 40)), off.text);
  const lead = 'تفصيل أقوال المذاهب الأربعة في المسح على العمامة: ذهب الحنفية إلى أنه لا يجوز المسح على العمامة [[2]].\n\n';
  const drafted = await driveTurn({ question: Q_TURBAN, rows: rowsOwn, writer: lead + others });
  const draftedOff = await driveTurn({ question: Q_TURBAN, rows: rowsOwn, writer: lead + others, env: { BRAIND_A1: 'off' } });
  ok('A1 turn: the measured shape -- the school\'s unit rode a lead-in about all four and was held -> still no "no text was found"',
    drafted.held.length === 1 && drafted.held[0].statusReason === 'heldUnsupportedGroup' && !drafted.text.includes(hanafiLine), JSON.stringify(drafted.held.map((u) => u.statusReason)) + ' ' + drafted.text);
  ok('A1 turn: ...and off, the line comes back', draftedOff.text.includes(hanafiLine));
  // the honest absence stays (the order, section 3): no row for the school, or only a name in a row
  const rowsNone = [rowsOwn[0]];
  const honest = await driveTurn({ question: Q_TURBAN, rows: rowsNone, writer: others });
  ok('A1 turn: the stores hold nothing for the school -> the one honest line stays', honest.text.includes(hanafiLine) && honest.text.split(hanafiLine).length === 2, honest.text);
  const rowsNamed = [encRow('ذهب المالكية والشافعية إلى أنه لا يجزئ المسح على العمامة وحدها، وذهب الحنابلة إلى جواز المسح عليها بشروط، وأما الحنفية فقد ذكروا مسألة المسح على الجبيرة.')];
  const named = await driveTurn({ question: Q_TURBAN, rows: rowsNamed, writer: others });
  ok('A1 turn: a row that names the school on another matter is not evidence -> the honest line stays', named.text.includes(hanafiLine), named.text);
  // an unseen similar question: another subject, another school
  const witrRows = [encRow('ذهب المالكية والحنابلة إلى جواز الوتر على الراحلة في السفر، وذهب الحنفية إلى أنه لا يجوز إلا من عذر.', 'ENC-B1-2'),
    ownRow('shafii', 'ويجوز الوتر على الراحلة في السفر لأنه نفل كغيره من النوافل.', 3)];
  const witrText = 'ذهب المالكية والحنابلة إلى جواز الوتر على الراحلة في السفر [[1]].\n\nوذهب الحنفية إلى أنه لا يجوز إلا من عذر [[1]].';
  const witr = await driveTurn({ question: Q_WITR, rows: witrRows, writer: witrText });
  const witrOff = await driveTurn({ question: Q_WITR, rows: witrRows, writer: witrText, env: { BRAIND_A1: 'off' } });
  ok('A1 turn: the same on an unseen sibling (another matter, another school)', !witr.text.includes(shafiiLine) && witrOff.text.includes(shafiiLine), witr.text);

  // 2b. the ledger's hadith lines (who graded it): asked of the ledger itself with the held drafts read as said
  const Q_GRADE = 'ما درجة حديث «طلب العلم فريضة على كل مسلم»؟ ومن صححه؟';
  const gradeRows = [{ kind: 'lib_book', subjectId: 'ZZ-B1-1', bookTitle: 'كتاب في تخريج الأحاديث', title: 'كتاب في تخريج الأحاديث', author: 'مؤلف الكتاب', locator: 'ج1 ص10',
    text: 'حديث «طلب العلم فريضة على كل مسلم» رواه ابن ماجه عن أنس بن مالك، وصححه الألباني بمجموع طرقه.' }];
  const collected = 'الحديث رواه ابن ماجه عن أنس بن مالك [[1]].';
  const gradedHeld = collected + '\n\nوقال الحنابلة: هو صحيح، صححه الألباني بمجموع طرقه [[1]].';
  const grade = await driveTurn({ question: Q_GRADE, rows: gradeRows, writer: gradedHeld });
  const gradeOff = await driveTurn({ question: Q_GRADE, rows: gradeRows, writer: gradedHeld, env: { BRAIND_A1: 'off' } });
  ok('A1 turn: the unit that names who graded the hadith was drafted on a pinned row and held -> "I did not find who graded it" is not written',
    grade.held.length === 1 && !grade.text.includes(CL.LEDGER_GRADER_SENTENCE), JSON.stringify(grade.held.map((u) => u.statusReason)) + ' ' + grade.text);
  ok('A1 turn: ...and off, the line is written as before the batch', gradeOff.text.includes(CL.LEDGER_GRADER_SENTENCE));
  const ungraded = await driveTurn({ question: Q_GRADE, rows: gradeRows, writer: collected });
  ok('A1 turn: nothing was drafted about the grade -> the honest line stays', ungraded.held.length === 0 && ungraded.text.includes(CL.LEDGER_GRADER_SENTENCE), ungraded.text);

  // 3. the fixed sentence of the whole question, on both routes
  ok('A1 answer content: a card is content; a sentence of three words is; a heading, a name or a suggestions block is not',
    B1.answerContentLeft('<book author="x">t</book>') === true && B1.answerContentLeft('هذا جواب من ثلاث كلمات وأكثر.') === true
    && B1.answerContentLeft('## عنوان فقط') === false && B1.answerContentLeft('**عنوان**') === false && B1.answerContentLeft('الحكم جائز.') === false
    && B1.answerContentLeft('<suggestions>\n- كيف أصلي الوتر في السفر؟\n</suggestions>') === false && B1.answerContentLeft('') === false);
  const c3 = LOOP.shouldAppendC3NotCovered;
  const left = { notCovered: true, streamedThisTurn: false, text: 'هذا ما بقي من الجواب بعد حذف الأحكام غير المسندذ.\nوفيه أكثر من سطر.' };
  ok('A1 older route: answer content stays -> the fixed sentence is not appended under it', c3(left, null, 0) === false);
  ok('A1 older route: a card went out -> not appended either', c3({ notCovered: true, streamedThisTurn: false, text: '' }, null, 2) === false);
  ok('A1 older route: nothing was given to the reader -> the sentence, as before', c3({ notCovered: true, streamedThisTurn: false, text: '' }, null, 0) === true);
  ok('A1 older route: with BRAIND_A1=off both are appended as before the batch',
    withEnv('BRAIND_A1', 'off', () => c3(left, null, 0)) === true && withEnv('BRAIND_A1', 'off', () => c3({ notCovered: true, streamedThisTurn: false, text: '' }, null, 2)) === true);
  const bw = read('lib/before-writing-v2.js');
  ok('A1 new route: the fixed sentence is refused under answer content or a card, behind the switch',
    /notCoveredMayFollow\(String\(wire\.sent \|\| ''\)\)\s*\n\s*&& !\(b1RuleOn\('A1', env\) && answerContentLeft\(String\(wire\.sent \|\| ''\)\)\)\) \{/.test(bw));
  ok('A1 new route: both ledger loops and the part sentence ask the turn\'s evidence first',
    (bw.match(/if \(ledgerRefuted\(sentence\)\) continue; \/\/ ORDER BRAIN-D B1, rule A1/g) || []).length === 2
    && bw.includes('      if (partDraftedOnRow(i)) return; // ORDER BRAIN-D B1, rule A1'));
  ok('A1 the mutant seam of the second ledger loop is byte-identical',
    bw.includes("  for (const sentence of completionLedger({ question, released: String(wire.sent || ''), aboveText: directBlock, leadLine: gradeHeadLine })) {\n    if (ledgerRefuted(sentence)) continue;"));
};

// ---- A2: a held unit whose bound row exists leaves its passage, not a hole ---------------------------------------------------
const driveWithPassage = (turn) => driveTurn({ ...turn, env: { BRAIND_A2: 'on', ...turn.env } });

RULES.A2 = async ({ B1, BW, UNITS }) => {
  const enc = encRow('ذهب المالكية والشافعية إلى أنه لا يجزئ المسح على العمامة وحدها، وذهب الحنابلة إلى جواز المسح عليها بشروط.');
  const hanafi = ownRow('hanafi', 'ولا يجوز المسح على العمامة والقلنسوة لأنه لا حرج في نزعهما.');
  const rows = [enc, hanafi];
  const others = 'ذهب المالكية والشافعية إلى أنه لا يجزئ المسح على العمامة وحدها [[1]].\n\nوذهب الحنابلة إلى جواز المسح عليها بشروط [[1]].';
  const heldUnit = 'تفصيل أقوال المذاهب الأربعة في المسح على العمامة: ذهب الحنفية إلى أنه لا يجوز المسح على العمامة [[2]].';
  const books = (text) => (text.match(/<book\b[^>]*>[^<]*<\/book>/gu) || []);
  const hanafiCard = (text) => books(text).filter((tag) => tag.includes('book="' + BOOK.hanafi + '"'));
  const leadLine = B1.schoolPassageLead(LABEL.hanafi);
  const off = { BRAIND_A2: 'off' };

  // 1. the held unit's bound passage, in the answer, once
  const on = await driveWithPassage({ question: Q_TURBAN, rows, writer: heldUnit + '\n\n' + others });
  const was = await driveWithPassage({ question: Q_TURBAN, rows, writer: heldUnit + '\n\n' + others, env: off });
  ok('A2 turn: a unit drafted on a pinned row is held -> the row\'s own passage is shown as its card, under the book and its author',
    on.net.fetch === 0 && on.held.length === 1 && on.held[0].statusReason === 'heldUnsupportedGroup' && hanafiCard(on.text).length === 1
    && hanafiCard(on.text)[0].includes('matn="' + Buffer.from(hanafi.text, 'utf8').toString('base64') + '"') && hanafiCard(on.text)[0].includes('author="'), on.text);
  ok('A2 turn: ...the held sentence itself stays held (no check is loosened) and code writes no line of its own there',
    !on.text.includes('ذهب الحنفية إلى أنه لا يجوز') && !on.text.includes(leadLine) && on.released.length === was.released.length && on.held.length === was.held.length);
  ok('A2 turn: ...with BRAIND_A2=off nothing of the row is shown, as before the batch', hanafiCard(was.text).length === 0 && books(was.text).length === 0, was.text);
  const twice = await driveWithPassage({ question: Q_TURBAN, rows, writer: heldUnit + '\n\n' + others + '\n\nوذهب الحنفية والمالكية إلى المنع مطلقا [[2]].' });
  ok('A2 turn: two held units on one row leave its passage once', twice.held.length === 2 && hanafiCard(twice.text).length === 1, JSON.stringify(twice.held.map((u) => u.statusReason)) + twice.text);
  const unbound = await driveWithPassage({ question: Q_TURBAN, rows: [enc], writer: others + '\n\nوذهب الحنفية إلى أنه لا يجوز المسح على العمامة.' });
  ok('A2 turn: a held unit with no bound row leaves nothing', unbound.held.length === 1 && books(unbound.text).length === 0, JSON.stringify(unbound.held.map((u) => u.statusReason)) + unbound.text);

  // 2. the school whose "no text was found" line rule A1 withholds
  const ledger = await driveWithPassage({ question: Q_TURBAN, rows, writer: others });
  const ledgerWas = await driveWithPassage({ question: Q_TURBAN, rows, writer: others, env: off });
  const ledgerA1Off = await driveWithPassage({ question: Q_TURBAN, rows, writer: others, env: { BRAIND_A1: 'off' } });
  ok('A2 turn: the school\'s own book is pinned and nothing was written of it -> one plain line naming the owner, and the passage under it',
    ledger.text.includes(leadLine + '\n' + hanafiCard(ledger.text)[0]) && hanafiCard(ledger.text).length === 1, ledger.text);
  ok('A2 turn: ...off, rule A1 alone leaves silence there (no line, no passage)', !ledgerWas.text.includes(leadLine) && books(ledgerWas.text).length === 0);
  ok('A2 turn: ...and with rule A1 off the ledger\'s own line stands and no passage is added', ledgerA1Off.text.includes('لم أقفْ في هذا البحثِ على نصٍّ لمذهبِ الحنفية') && !ledgerA1Off.text.includes(leadLine));
  const sibling = await driveWithPassage({ question: Q_WITR, rows: [encRow('ذهب المالكية والحنابلة إلى جواز الوتر على الراحلة في السفر، وذهب الحنفية إلى أنه لا يجوز إلا من عذر.', 'ENC-B1-2'),
    ownRow('shafii', 'ويجوز الوتر على الراحلة في السفر لأنه نفل كغيره من النوافل.', 3)],
    writer: 'ذهب المالكية والحنابلة إلى جواز الوتر على الراحلة في السفر [[1]].\n\nوذهب الحنفية إلى أنه لا يجوز إلا من عذر [[1]].' });
  ok('A2 turn: the same on an unseen sibling (another matter, another school)', sibling.text.includes(B1.schoolPassageLead(LABEL.shafii)) && books(sibling.text).some((tag) => tag.includes('book="' + BOOK.shafii + '"')), sibling.text);
  ok('A2 the lead is one fixed line with the owner\'s label in it and nothing else', B1.B1_SCHOOL_PASSAGE_LEAD === 'من كتب <label>:' && leadLine === 'من كتب الحنفية:');

  // 3. nothing substantive was released
  const only = await driveWithPassage({ question: Q_TURBAN, rows, writer: heldUnit });
  const onlyWas = await driveWithPassage({ question: Q_TURBAN, rows, writer: heldUnit, env: off });
  ok('A2 turn: every unit was held but one was drafted on a pinned row, and the turn cannot hand over -> the passage is the answer, not "I did not find"',
    only.released.length === 0 && hanafiCard(only.text).length === 1 && !only.text.includes(BW.BW2_NOT_COVERED) && only.continued === false, only.text);
  ok('A2 turn: ...off, the fixed sentence as before the batch', onlyWas.text.includes(BW.BW2_NOT_COVERED) && books(onlyWas.text).length === 0, onlyWas.text);
  const handed = await driveWithPassage({ question: Q_TURBAN, rows, writer: heldUnit, handOver: true });
  const handedWas = await driveWithPassage({ question: Q_TURBAN, rows, writer: heldUnit, handOver: true, env: off });
  ok('A2 turn: a turn that can still hand over to the older route does, with nothing sent, exactly as before',
    handed.continued === true && handed.text === '' && handedWas.continued === true && handedWas.text === '');
  const src = read('lib/bw2-units.js');
  ok('A2 the releaser carries the rule only when the turn hands it the switch, and a unit set aside to wait is not repaired early',
    src.includes('    if (b1 && b1.A2 && unit && !deferredAsked) repairByPassage(reason, unit); // ORDER BRAIN-D B1, rule A2'));
  ok('A2 what is not a rejected statement on a row is not repaired (the closed list)',
    src.includes("const A2_NOT_REPAIRED = new Set(['outside_reader_limit', 'empty', 'empty_heading', 'not_covered', 'not_covered_sentence', 'dangling_lead_in', 'tool_announcement', 'repeat', 'removed_person']);"));
};

// ---- A3: a unit with rows of its own is judged on its own when its parent is shown ------------------------------------------
RULES.A3 = async () => {
  const driveChild = (turn) => driveWithPassage({ ...turn, env: { BRAIND_A3: 'on', ...turn.env } });
  const enc = encRow('ذهب المالكية والشافعية إلى أنه لا يجزئ المسح على العمامة وحدها، وذهب الحنابلة إلى جواز المسح عليها بشروط.');
  const hanafi = ownRow('hanafi', 'ولا يجوز المسح على العمامة والقلنسوة لأنه لا حرج في نزعهما.');
  const rows = [enc, hanafi];
  const first = 'ذهب المالكية والشافعية إلى أنه لا يجزئ المسح على العمامة وحدها [[1]].';
  const parent = 'تفصيل أقوال المذاهب الأربعة في المسح على العمامة: ذهب الحنفية إلى أنه لا يجوز المسح على العمامة [[2]].';
  const child = 'وعلى هذا فلا حرج في نزع العمامة عند الوضوء [[2]].';
  const childWords = 'فلا حرج في نزع العمامة عند الوضوء';
  const status = (t) => t.units.map((u) => u.status + ':' + (u.statusReason || '')).join(' | ');
  const cardAt = (t) => t.text.indexOf('book="' + BOOK.hanafi + '"');

  const on = await driveChild({ question: Q_TURBAN, rows, writer: first + '\n\n' + parent + ' ' + child, env: { BRAIND2_E1: 'on' } });
  const was = await driveChild({ question: Q_TURBAN, rows, writer: first + '\n\n' + parent + ' ' + child, env: { BRAIND_A3: 'off' } });
  ok('A3 turn: the parent is held but its passage is shown, and the unit after it cites a pinned row of its own -> it is judged by its own checks and released',
    on.net.fetch === 0 && status(on) === 'released: | held:heldUnsupportedGroup | released:' && on.text.includes(childWords), status(on) + ' ' + on.text);
  // ORDER CURE R6 (CC6), cure E1 (option A, 8 December): the passage a held unit leaves without a label of its own goes to the list of
  // cards under the whole answer; before E1 it stood in the held unit's place. The old place is pinned with BRAIND2_E1=off.
  ok('A3 turn: ...the parent\'s passage is shown, in the list of cards under the answer (CC6 E1)', cardAt(on) > on.text.indexOf(childWords) && on.text.indexOf(childWords) > 0, on.text);
  const onBeforeE1 = await driveChild({ question: Q_TURBAN, rows, writer: first + '\n\n' + parent + ' ' + child, env: { BRAIND2_E1: 'off' } });
  ok('A3 turn: ...with BRAIND2_E1=off the parent\'s passage stands before it, in its place', cardAt(onBeforeE1) > 0 && cardAt(onBeforeE1) < onBeforeE1.text.indexOf(childWords), onBeforeE1.text);
  ok('A3 turn: ...with BRAIND_A3=off it is held through its parent, as before the batch',
    status(was) === 'released: | held:heldUnsupportedGroup | held:heldDependentOnHeld' && !was.text.includes(childWords), status(was));
  const ownCheck = await driveChild({ question: Q_TURBAN, rows, writer: first + '\n\n' + parent + ' وعللوا ذلك بأنه لا حرج في نزع العمامة والقلنسوة [[2]].' });
  ok('A3 turn: judged on its own is not released on trust -- a unit whose speaker is not on the page is held by that check',
    status(ownCheck) === 'released: | held:heldUnsupportedGroup | held:heldDependentOpening', status(ownCheck));
  const bare = 'وذهب الحنفية إلى أنه لا يجوز المسح على العمامة.';
  const unshown = await driveChild({ question: Q_TURBAN, rows, writer: first + '\n\n' + bare + ' ' + child });
  ok('A3 turn: a parent that left nothing (no bound row) keeps the old rule whole: what leans on it is held with it',
    status(unshown) === 'released: | held:heldUncitedAttribution | held:heldDependentOnHeld' && !unshown.text.includes(childWords), status(unshown));
  const noPassage = await driveChild({ question: Q_TURBAN, rows, writer: first + '\n\n' + parent + ' ' + child, env: { BRAIND_A2: 'off' } });
  ok('A3 turn: with rule A2 off the parent\'s passage is not shown, so the unit is held with it',
    status(noPassage) === 'released: | held:heldUnsupportedGroup | held:heldDependentOnHeld', status(noPassage));
  const noRow = await driveChild({ question: Q_TURBAN, rows, writer: first + '\n\n' + parent + ' وعلى هذا فلا حرج في نزع العمامة عند الوضوء.' });
  ok('A3 turn: a unit with no row of its own is held as before', noRow.units[2].status === 'held', status(noRow));
  const src = read('lib/bw2-units.js');
  ok('A3 the owner\'s rule of 8 November is the check above and is not touched (evidence of a view not shown is held with it)',
    src.indexOf("hold('evidence_of_held_stance', current); return; }") > 0 && src.indexOf("hold('evidence_of_held_stance', current); return; }") < src.indexOf('const judgedAlone = '));
};

// ---- A5: "no text in their own books" is not printed beside the school's position --------------------------------------------
RULES.A5 = async ({ B1, UNITS }) => {
  const cut = UNITS.ownBooksAbsenceCut;
  const a = cut('أما الحنابلة، فلم أقف على نص من كتبهم في هذه المسألة، لكن الموسوعة الفقهية ذكرت أن الحنابلة يجيزون المسح عليها بشروط [[1]].');
  ok('A5 clause: "as for the school, I found no text of their books ..., but <a sentence naming the school>" -> the clause alone goes',
    !!a && JSON.stringify(a.schools) === '["hanbali"]' && a.rest === 'أما الحنابلة، فالموسوعة الفقهية ذكرت أن الحنابلة يجيزون المسح عليها بشروط [[1]].', ascii(JSON.stringify(a)));
  const b = cut('ولم أقف على نص من كتب المالكية أنفسهم في هذه المسألة، وإنما ورد ذكرهم في الموسوعة كما تقدم [[1]].');
  ok('A5 clause: what follows only says where the position came from (it does not name the school) -> nothing of the unit stands on its own',
    !!b && JSON.stringify(b.schools) === '["maliki"]' && b.rest === '', ascii(JSON.stringify(b)));
  const sibling = cut('الشافعية: لا أجد نصًا في كتب المذهب الشافعي في هذه المسألة، غير أن الكتاب المقارن نسب إلى الشافعية القول بالجواز [[3]].');
  ok('A5 clause: an unseen sibling (another school, another verb, another adversative, a labelled unit) is read the same way',
    !!sibling && JSON.stringify(sibling.schools) === '["shafii"]' && sibling.rest === 'الشافعية: الكتاب المقارن نسب إلى الشافعية القول بالجواز [[3]].', ascii(JSON.stringify(sibling)));
  ok('A5 clause: an absence that does not speak of the school\'s own books is not this rule\'s (the honest absence stays)',
    cut('لم أقف على نص لمذهب الحنابلة في هذه المسألة.') === null && cut('وذهب الحنابلة إلى جواز المسح عليها بشروط [[1]].') === null);
  ok('A5 clause: a unit with a quotation is left alone (the search may be the quoted speaker\'s)',
    cut('قال المؤلف: \u00abلم أقف على نص من كتب المالكية في هذه المسألة\u00bb [[2]].') === null);

  const enc = encRow('ذهب الحنفية والمالكية والشافعية إلى أنه لا يجزئ المسح على العمامة وحدها، وذهب الحنابلة إلى جواز المسح عليها بشروط.');
  const three = 'ذهب الحنفية والمالكية والشافعية إلى أنه لا يجزئ المسح على العمامة وحدها [[1]].';
  const hanbali = 'وذهب الحنابلة إلى جواز المسح عليها بشروط [[1]].';
  const ownMaliki = 'ولم أقف على نص من كتب المالكية أنفسهم في هذه المسألة، وإنما ورد ذكرهم في الموسوعة كما تقدم [[1]].';
  const ownWords = 'نص من كتب المالكية أنفسهم';
  const status = (t) => t.units.map((u) => u.status + ':' + (u.statusReason || '')).join(' | ');
  const on = await driveTurn({ question: Q_TURBAN, rows: [enc], writer: three + '\n\n' + hanbali + '\n\n' + ownMaliki });
  const was = await driveTurn({ question: Q_TURBAN, rows: [enc], writer: three + '\n\n' + hanbali + '\n\n' + ownMaliki, env: { BRAIND_A5: 'off' } });
  ok('A5 turn: the Malikis\' position was given from the encyclopedia row, so "no text in their own books" is not printed',
    on.net.fetch === 0 && status(on) === 'released: | released: | held:heldNotCoveredSentence' && !on.text.includes(ownWords) && on.text.includes('وذهب الحنابلة إلى جواز المسح'), status(on) + ' ' + on.text);
  ok('A5 turn: ...and no ledger sentence comes back for that school', !on.text.includes('لمذهبِ المالكية'), on.text);
  ok('A5 turn: ...with BRAIND_A5=off the sentence is printed, as before the batch', status(was) === 'released: | released: | released:' && was.text.includes(ownWords), status(was));
  const nopos = await driveTurn({ question: Q_TURBAN, rows: [enc], writer: hanbali + '\n\n' + ownMaliki });
  ok('A5 turn: a school whose position is NOT before the reader keeps its absence sentence', nopos.text.includes(ownWords), nopos.text);
  const cutTurn = 'أما الحنابلة، فلم أقف على نص من كتبهم في هذه المسألة، لكن الموسوعة الفقهية ذكرت أن الحنابلة يجيزون المسح عليها بشروط [[1]].';
  const cutOn = await driveTurn({ question: Q_TURBAN, rows: [enc], writer: three + '\n\n' + cutTurn });
  const cutWas = await driveTurn({ question: Q_TURBAN, rows: [enc], writer: three + '\n\n' + cutTurn, env: { BRAIND_A5: 'off' } });
  ok('A5 turn: a sentence that gives the position after the clause is printed without the clause, and passes the same checks',
    status(cutOn) === 'released: | released:' && cutOn.text.includes('أما الحنابلة، فالموسوعة الفقهية ذكرت أن الحنابلة يجيزون المسح عليها بشروط') && !cutOn.text.includes('فلم أقف'), status(cutOn) + ' ' + cutOn.text);
  ok('A5 turn: ...with BRAIND_A5=off it is printed as written', cutWas.text.includes('فلم أقف على نص من كتبهم'), cutWas.text);
  const plain = await driveTurn({ question: Q_TURBAN, rows: [enc], writer: three });
  ok('A5 turn: the honest absence stays -- a school the answer never reached still gets its sentence', plain.text.includes('لمذهبِ الحنابلة'), plain.text);

  const line = B1.B1_A5_WRITER_LINE;
  const rulesOf = (t) => JSON.stringify(t.writerBodies[0] || '');
  const noSchools = await driveTurn({ question: 'ما حكم المسح على العمامة في الوضوء؟', rows: [enc], writer: three });
  ok('A5 writer: a question about the schools carries the line that tells the writer so; with the rule off, or with no school asked, it does not',
    typeof line === 'string' && line.length > 40 && rulesOf(on).includes(line) && !rulesOf(was).includes(line) && !rulesOf(noSchools).includes(line));
  const src = read('lib/bw2-units.js');
  ok('A5 source: the removal is the last thing before release -- a unit another check holds is held by that check',
    src.indexOf('if (ownAbsence && ownAbsence.schools.every((school) => positionedSchools.has(school)))') > src.indexOf("hold('evidence_of_held_stance', current); return; }")
    && src.indexOf('if (ownAbsence && ownAbsence.schools.every((school) => positionedSchools.has(school)))') < src.indexOf('const sep = sepFor(current);'));
  ok('A5 source: a position counts only when the released unit cites a row and is not itself an absence statement',
    src.includes('if (b1 && b1.A5 && verdict.cited.length && !statesSchoolAbsence(value)) for (const school of schoolsNamed(stripCitations(value))) positionedSchools.add(school);'));
};

// ---- B1: a narration the takhrij check refuses is kept, with the library's stored record and nothing of the refused account ----
RULES.B1 = async () => {
  const TK = await esm('lib/takhrij.js');
  const LAD = await esm('lib/takhrij-ladder.js');
  const B1M = await esm('lib/braind-b1.js');
  const TAG = LAD.NO_RULING;
  const M1 = 'من سلك طريقا يطلب فيه علما سلك الله به طريقا من طرق الجنة';
  const ISNAD = 'حدثنا فلان قال حدثنا فلان عن فلان أن رسول الله صلى الله عليه وسلم قال: ';
  const row = (pick) => LAD.TAKHRIJ_LADDER.find(pick);
  const SUNAN = row((r) => !r.shaykh && !r.grader && r.n === 10);
  const JAMI = row((r) => r.n === 25 && r.grade && r.display.startsWith('صحيح'));
  ok('B1 fixtures: the ladder still has the rows this block stands on', !!(SUNAN && JAMI));

  // 1. the record read off one entry of the pass
  const rec = (entry) => TK.storedRecordOf(entry);
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  ok('B1 record: a written entry gives collector, Companion, and the grade WITH its owner',
    eq(rec({ matn: M1, parenthetical: SUNAN.display + ' · صحيح', companion: 'أبي الدرداء', grade: 'صحيح', ruledBy: JAMI.display }),
      { matn: M1, collector: SUNAN.display, companion: 'أبي الدرداء', grade: 'صحيح', gradedBy: JAMI.display }));
  ok('B1 record: a grade with no owner in the store is not stated', rec({ matn: M1, parenthetical: SUNAN.display + ' · صحيح', grade: 'صحيح', ruledBy: '' }).grade === ''
    && rec({ matn: M1, parenthetical: SUNAN.display + ' · صحيح', ruledBy: JAMI.display }).grade === '');
  ok('B1 record: the no-ruling suffix is never a grade', eq(rec({ matn: M1, parenthetical: SUNAN.display + ' · ' + TAG, ruledBy: JAMI.display, grade: null }), { matn: M1, collector: SUNAN.display, companion: '', grade: '', gradedBy: '' }));
  ok('B1 record: what the pass WITHHELD because the prose had its own credit is the record too', rec({ matn: M1, parenthetical: '', withheld: SUNAN.display, declined: 'prose_states_attribution' }).collector === SUNAN.display);
  ok('B1 record: no collector confirmed -- no record', rec({ matn: M1, parenthetical: '' }) === null && rec({ matn: M1, parenthetical: TAG }) === null && rec({ matn: M1, parenthetical: '', silent: true, declined: 'search_found_nothing' }) === null && rec(null) === null && rec({ parenthetical: SUNAN.display }) === null);
  ok('B1 record: a denial is not the record of a narration', rec({ matn: M1, parenthetical: LAD.NOT_RAISED, ruledBy: JAMI.display }) === null);
  ok('B1 record: a matn the pass declined for a reason of its own has none', rec({ matn: M1, parenthetical: '', withheld: SUNAN.display, declined: 'mawquf_as_marfu' }) === null && rec({ matn: M1, parenthetical: SUNAN.display, declined: 'isnad_showing' }) === null);

  // 2. the sentence
  const {renderHadithLeadQuotes} = await esm('lib/bw2-units.js');
  const {normalizeReaderMarks} = await esm('lib/full-fatwa.js');
  const lead = 'قَالَ رَسُولُ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ: ';
  for (const tail of ['', '، أخرجه مسلم']) {
    const authority = SUNAN.display + ' · ' + TAG;
    const matn = lead + '«' + M1 + '»' + tail;
    const sentence = TK.composeHadith({matn, parenthetical: authority});
    const clean = renderHadithLeadQuotes(sentence);
    ok('S28 the original inner speech is quoted once with its authority', normalizeReaderMarks(clean) === matn + ' (' + authority + ')');
    ok('S28 off keeps the original outer pair', renderHadithLeadQuotes(sentence, false) === sentence);
    ok('S28 repeated formatting is stable', renderHadithLeadQuotes(clean) === clean);
  }
  const ordinary = '«قال القارئ: «عبارة قصيرة»»';
  ok('S28 a different speaker retains the printed delimiters', renderHadithLeadQuotes(ordinary) === ordinary);
  const plain = TK.storedRecordSentence({ matn: M1, collector: SUNAN.display, companion: '', grade: '', gradedBy: '' });
  ok('B1 sentence: the narration and its collector, in the shape the pass writes', plain === '«' + M1 + '» (' + SUNAN.display + ').', ascii(plain));
  const full = TK.storedRecordSentence({ matn: M1, collector: SUNAN.display, companion: 'أبي الدرداء', grade: 'صحيح', gradedBy: JAMI.display });
  ok('B1 sentence: with a Companion and an owned grade -- the grade names its owner', full === 'عن أبي الدرداء: «' + M1 + '» (' + SUNAN.display + ')، والحكم عليه في ' + JAMI.display + ': صحيح.', ascii(full));

  // 3. whole turns. The writer credits books no page proves; the library confirms the narration in one of the Sunan.
  const lib = (spec) => async (matns, options) => { const ids = options && Array.isArray(options.bookIds) ? options.bookIds : [];
    return matns.map((m) => { const hits = spec(String(m).trim(), ids) || []; return { matn: m, subjectIds: hits.map((h) => h[0]), atoms: hits.map((h) => h[1]) }; }); };
  const lower = (m, ids) => (m === M1 && ids.includes(SUNAN.ids[0]) ? [[SUNAN.ids[0], ISNAD + M1]] : []);
  const none = () => [];
  const ROW = { kind: 'fatwa', title: 'فضل طلب العلم', publisher: 'جهة الفتوى', text: 'طلب العلم الشرعي من أفضل القربات، وقد حث العلماء على الإقبال عليه والصبر على تحصيله.' };
  const ROW_M = { kind: 'fatwa', title: 'الحث على العلم', publisher: 'جهة الفتوى', text: 'ورد في الحث على العلم قوله صلى الله عليه وسلم: «' + M1 + '»، فينبغي للمسلم أن يحرص عليه.' };
  const OPEN = 'طلب العلم الشرعي من أفضل القربات، وقد حث العلماء على الإقبال عليه [[1]].\n\n';
  const CLAIM = 'أخرجه الحاكم والبيهقي من حديث أبي الدرداء عن النبي صلى الله عليه وسلم بلفظ: «' + M1 + '» [[1]].';
  const turn = (rows, writer, spec, sw, extra) => driveTurn({ question: 'ما فضل طلب العلم؟', rows, writer, env: { BRAIND_B1: sw, ...(extra || {}) },
    takhrij: (text) => TK.applyTakhrij(text, { env: { TAKHRIJ_V1: 'on', ...(extra || {}) }, lookup: lib(spec) }) });
  const KEPT = '«' + M1 + '» (' + SUNAN.display + ').';
  const noted = (run) => run.units.filter((u) => (u.checks || []).some((c) => c.rule === 'takhrij-record')).length;

  // 3a. the narration no cited row carries (refused as an unsupported narration before the batch)
  const a = await turn([ROW], OPEN + CLAIM, lower, 'on');
  const aOff = await turn([ROW], OPEN + CLAIM, lower, 'off');
  ok('B1 turn: before the batch the whole unit is held and the narration with it', aOff.held.length === 1 && aOff.held[0].statusReason === 'heldUnsupportedMatn' && !aOff.text.includes(M1), ascii(aOff.units.map((u) => u.statusReason).join('|')));
  // CC6 E1: the unit ends on the kept narration; after it stands only the list of cards under the answer (option A)
  const beforeList = (t) => t.replace(/(?:\s*<(book|source)\b[^>]*>[^<]*<\/\1>)+\s*$/u, '');
  ok('B1 turn: now the narration is kept with the stored record', a.held.length === 0 && beforeList(a.text).trim().endsWith(KEPT) && noted(a) === 1, ascii(a.text.slice(-160)));
  ok('B1 turn: ...and nothing of the refused account is kept (the books the prose named, its Companion)', !a.text.includes('الحاكم') && !a.text.includes('البيهقي') && !a.text.includes('أبي الدرداء'));
  ok('B1 turn: ...and no grade words are said for a record with no owned grade', !a.text.includes(TAG) && !a.text.includes('والحكم عليه'));

  // 3b. the narration a cited row carries, the account refused by the lock (refused as takhrij_refused before the batch)
  const CLAIM_B = CLAIM; // the same account, over a row that carries the narration and names none of those books
  const b = await turn([ROW_M], 'ينبغي للمسلم أن يحرص على طلب العلم [[1]].\n\n' + CLAIM_B, lower, 'on');
  const bOff = await turn([ROW_M], 'ينبغي للمسلم أن يحرص على طلب العلم [[1]].\n\n' + CLAIM_B, lower, 'off');
  ok('B1 turn (lock): the fixture reaches the refusal the rule is about', bOff.held.some((u) => u.statusReason === 'heldTakhrijRefused'), ascii(bOff.units.map((u) => u.status + ':' + u.statusReason).join('|')));
  ok('B1 turn (lock): the narration is kept with the stored record there too', b.text.includes(KEPT) && noted(b) === 1 && !b.text.includes('الحاكم') && !b.text.includes('الذهبي'), ascii(b.text.slice(-200)));

  // 3c. the limits
  const c = await turn([ROW], OPEN + CLAIM, none, 'on');
  ok('B1 limit: with no record in the library the unit is held as before (a narration nothing proves is not shown)', c.held.length === 1 && !c.text.includes(M1) && noted(c) === 0);
  const SHOWN = 'وقد ورد في الحث على العلم: «' + M1 + '» [[1]].\n\n';
  const d = await turn([ROW_M], SHOWN + CLAIM, lower, 'on');
  ok('B1 limit: a narration already shown above is not shown a second time', d.text.split(M1).length - 1 === 1 && noted(d) === 0, String(d.text.split(M1).length - 1));
  const VERDICT = 'والحديث أخرجه الحاكم عن النبي صلى الله عليه وسلم وقال فيه: «هذا حديث صحيح الإسناد ولم يخرجاه» [[1]].';
  const e = await turn([ROW], OPEN + VERDICT, (m, ids) => (ids.includes(SUNAN.ids[0]) ? [[SUNAN.ids[0], ISNAD + m]] : []), 'on');
  ok('B1 limit: a quotation that is itself a verdict on a hadith is not kept as a narration', noted(e) === 0 && !e.text.includes('صحيح الإسناد'), ascii(e.text.slice(-160)));
  ok('B1: nothing left the machine', [a, aOff, b, bOff, c, d, e].every((run) => run.net.fetch === 0));

  // 4. the switch and the source
  ok('B1 switch: the registered rule requires opt-in', B1M.B1_RULES.includes('B1') && B1M.b1RuleOn('B1', { BRAIND_B1: 'on' }) === true && B1M.b1RuleOn('B1', {}) === false && B1M.b1RuleOn('B1', { BRAIND_B1: 'off' }) === false);
  const units = read('lib/bw2-units.js'); const bw = read('lib/before-writing-v2.js');
  ok('B1 source: the record is handed to the releaser only while the rule is on, and the releaser makes no library call for it',
    /records: b1RuleOn\('B1', env\) \?/u.test(bw) && /const keepByRecord = \(needs\) => \{\s*\n\s*if \(!\(b1 && b1\.B1\)/u.test(units)
    && !/keepByRecord[^]*?await lookup\(/u.test(units.slice(units.indexOf('const keepByRecord'), units.indexOf('const keepByRecord') + 1700)));
  ok('B1 source: the rule stands at the two refusals of a narration and nowhere else', (units.match(/keepByRecord\(/gu) || []).length === 2);
};

// ---- B2: "no ruling found" is not written beside a narration; the two Sahihs are asked once more by wording --------------------
RULES.B2 = async () => {
  const TK = await esm('lib/takhrij.js');
  const LAD = await esm('lib/takhrij-ladder.js');
  const B1M = await esm('lib/braind-b1.js');
  const TAG = LAD.NO_RULING;
  // The fixtures are this guard's own: a narration in the wording one of the Sunan carries, and the wording Muslim carries.
  const M1 = 'من سلك طريقا يطلب فيه علما سلك الله به طريقا من طرق الجنة';
  const M1_OTHER = 'من سلك طريقا يلتمس فيه علما سهل الله له به طريقا إلى الجنة';
  const ISNAD = 'حدثنا فلان قال حدثنا فلان عن فلان أن رسول الله صلى الله عليه وسلم قال: ';
  const row = (pick) => LAD.TAKHRIJ_LADDER.find(pick);
  const BUKHARI = row((r) => r.shaykh && r.n === 1); const MUSLIM = row((r) => r.shaykh && r.n === 2);
  const SUNAN = row((r) => !r.shaykh && !r.grader && r.n === 10);          // a collector below the two Shaykhs
  const GRADER = row((r) => r.grader && !r.grade && r.n === 21);            // a book that grades by what it writes, and here writes nothing
  ok('B2 fixtures: the ladder still has the four rows this block stands on', !!(BUKHARI && MUSLIM && SUNAN && GRADER));
  const TEXT = 'قال رسول الله صلى الله عليه وسلم: «' + M1 + '».';
  const lib = (spec, calls) => async (matns, options) => {
    const ids = options && Array.isArray(options.bookIds) ? options.bookIds : [];
    calls.push({ only: ids.length === 1 ? ids[0] : '', books: ids.length, matns: matns.slice() });
    return matns.map((m) => { const hits = spec(String(m).trim(), ids) || []; return { matn: m, subjectIds: hits.map((h) => h[0]), atoms: hits.map((h) => h[1]) }; });
  };
  const run = async (spec, env, text = TEXT) => { const calls = []; const pass = await TK.applyTakhrij(text, { env: { TAKHRIJ_V1: 'on', ...(env || {}) }, lookup: lib(spec, calls) });
    return { text: String(pass.text), entry: (pass.entries || [])[0] || {}, problems: pass.problems || [], calls, sahihCalls: calls.filter((c) => c.only === BUKHARI.ids[0] || c.only === MUSLIM.ids[0]) }; };
  const OFF = { BRAIND_B2: 'off' };
  const windows = TK.wordingWindows(M1);
  const lowerOnly = (m, ids) => (m === M1 && ids.includes(SUNAN.ids[0]) ? [[SUNAN.ids[0], ISNAD + M1]] : []);

  // 1. the windows
  ok('B2 windows: a matn gives its first seven words and its middle seven, in plain letters, and no more than two',
    windows.length === 2 && windows.every((w) => w.split(' ').length === TK.WORDING_WINDOW && !/[ً-ْ]/u.test(w)) && M1.startsWith(windows[0]) && M1.includes(windows[1]), ascii(JSON.stringify(windows)));
  ok('B2 windows: a matn of seven words or fewer is asked for once, whole', TK.wordingWindows(M1.split(' ').slice(0, 6).join(' ')).length === 1 && TK.wordingWindows('').length === 0);
  ok('B2 windows: vowel marks and punctuation are not part of a window', TK.wordingWindows('مَنْ سَلَكَ طَرِيقًا، يَطلُبُ فِيهِ عِلمًا').join('|') === 'من سلك طريقا يطلب فيه علما', ascii(TK.wordingWindows('مَنْ سَلَكَ طَرِيقًا، يَطلُبُ فِيهِ عِلمًا').join('|')));

  // 2. a collector below the two Shaykhs and no grade: the collector stands, nothing is said about the grade
  const on = await run(lowerOnly);
  const off = await run(lowerOnly, OFF);
  ok('B2: a collector with no grade leaves as (collector) -- the tag is not written', on.text.includes('» (' + SUNAN.display + ').') && !on.text.includes(TAG), ascii(on.text));
  ok('B2: ...the record says the grade was not said, and the narration is still one the library carried', on.entry.parenthetical === SUNAN.display && on.entry.gradeNotSaid === true && on.entry.sourced === true && !on.entry.declined && on.entry.ruled === false);
  ok('B2: ...with BRAIND_B2=off the parentheses are the ones written before the batch', off.text.includes('(' + SUNAN.display + ' · ' + TAG + ')') && off.entry.gradeNotSaid === undefined, ascii(off.text));
  ok('B2: an unseen sibling (another collector, another wording) is treated the same way', await (async () => {
    const other = row((r) => !r.shaykh && !r.grader && r.n === 13);
    const sib = await run((m, ids) => (m === M1_OTHER && ids.includes(other.ids[0]) ? [[other.ids[0], ISNAD + M1_OTHER]] : []), null, 'وفي الحديث: «' + M1_OTHER + '».');
    return sib.text.includes('(' + other.display + ')') && !sib.text.includes(TAG);
  })());

  // 3. the second lookup: asked of each Sahih alone, by the windows, and only for a matn that would have left with the tag
  const second = on.sahihCalls.filter((c) => c.matns.some((m) => windows.includes(m)));
  ok('B2 lookup: each Sahih is asked once more, alone, for the two windows of the wording', second.length === 2 && second.every((c) => c.matns.length === 2 && c.matns.every((m) => windows.includes(m)))
    && second.map((c) => c.only).sort().join() === [BUKHARI.ids[0], MUSLIM.ids[0]].sort().join(), JSON.stringify(on.calls.map((c) => (c.only || c.books) + ':' + c.matns.length)));
  ok('B2 lookup: ...with BRAIND_B2=off no window is asked', off.sahihCalls.every((c) => !c.matns.some((m) => windows.includes(m) && m !== M1)) && off.calls.length === on.calls.length - 2);
  const sahihWhole = (m, ids) => (m === M1 && ids.includes(MUSLIM.ids[0]) ? [[MUSLIM.ids[0], ISNAD + M1]] : []);
  const whole = await run(sahihWhole);
  ok('B2 lookup: a matn a Sahih already carried is not asked for again', whole.text.includes('(' + MUSLIM.display + ')') && !whole.calls.some((c) => c.matns.some((m) => windows.includes(m))), ascii(whole.text));
  const graded = await run((m, ids) => (m === M1 && ids.includes(SUNAN.ids[0]) ? [[SUNAN.ids[0], ISNAD + M1], ...(ids.includes(row((r) => r.n === 25 && r.grade).ids[0]) ? [[row((r) => r.n === 25 && r.grade).ids[0], '1234 - ' + M1 + ' (صحيح)']] : [])] : []));
  ok('B2 lookup: a matn that leaves with a stated grade is not asked for again either', !graded.text.includes(TAG) && !graded.calls.some((c) => c.matns.some((m) => windows.includes(m))) && graded.entry.gradeNotSaid === undefined, ascii(graded.text));

  // 4. what the second lookup finds
  const foundIn = (books) => (m, ids) => (m === M1 && ids.length > 1 && ids.includes(SUNAN.ids[0]) ? [[SUNAN.ids[0], ISNAD + M1]]
    : (ids.length === 1 && books.includes(ids[0]) && windows.includes(m) ? [[ids[0], ISNAD + M1]] : []));
  // A failed narrowed window cannot certify that the lower collector is the best available.
  for (const setting of ['on', 'off']) {
    const memo = TK.createTakhrijMemo();
    let working = false;
    const lookup = async (qs, opts) => {
      if (!working && opts.bookIds.length === 1 && qs.some(q => windows.includes(q))) throw Error('offline window');
      return lib(foundIn([MUSLIM.ids[0]]), [])(qs, opts);
    };
    const input = { env: { TAKHRIJ_V1:'on', BRAIND2_S13:setting }, lookup, memo };
    const first = await TK.applyTakhrij(TEXT, input);
    working = true;
    const later = await TK.applyTakhrij(TEXT, input);
    ok('S13 failed window with memo, then recovered (' + setting + ')',
      first.callFailures.some(f => f.call === 4) && first.entries[0].parenthetical === SUNAN.display
      && later.entries[0].parenthetical === (setting === 'on' ? MUSLIM.display : SUNAN.display));
  }
  const one = await run(foundIn([MUSLIM.ids[0]]));
  ok('B2 found: a Sahih that carries the wording, reached only by a window, is the record shown', one.text.includes('(' + MUSLIM.display + ')') && !one.text.includes(TAG) && one.entry.subjectIds.includes(MUSLIM.ids[0]) && one.entry.gradeNotSaid === undefined, ascii(one.text));
  const two = await run(foundIn([BUKHARI.ids[0], MUSLIM.ids[0]]));
  ok('B2 found: both Sahihs reached so are written as the agreed-upon record', two.text.includes('(' + LAD.AGREED_UPON + ')') && !two.text.includes(TAG), ascii(two.text));
  const oneOff = await run(foundIn([MUSLIM.ids[0]]), OFF);
  ok('B2 found: ...with BRAIND_B2=off the window is never asked, so the old parentheses stand', oneOff.text.includes('(' + SUNAN.display + ' · ' + TAG + ')'));
  // a window brings back a Sahih atom in ANOTHER wording: the tree does not decide by shared words that it is the same report
  const otherWording = (m, ids) => (m === M1 && ids.length > 1 && ids.includes(SUNAN.ids[0]) ? [[SUNAN.ids[0], ISNAD + M1]]
    : (ids.length === 1 && ids[0] === MUSLIM.ids[0] && windows.includes(m) ? [[MUSLIM.ids[0], ISNAD + M1_OTHER]] : []));
  const diff = await run(otherWording);
  ok('B2 limit: a Sahih atom in another wording is not written as the record (no bracket by shared words), and the tag is not written either',
    diff.text.includes('(' + SUNAN.display + ').') && !diff.text.includes(MUSLIM.display) && !diff.text.includes(TAG) && !diff.entry.subjectIds.includes(MUSLIM.ids[0]), ascii(diff.text));
  // a window found only in a chapter heading is not a narration
  const heading = (m, ids) => (m === M1 && ids.length > 1 && ids.includes(SUNAN.ids[0]) ? [[SUNAN.ids[0], ISNAD + M1]]
    : (ids.length === 1 && ids[0] === BUKHARI.ids[0] && windows.includes(m) ? [[BUKHARI.ids[0], 'باب ' + M1]] : []));
  const head = await run(heading);
  ok('B2 limit: a window that only a chapter heading carries proves no Sahih', !head.text.includes(BUKHARI.display) && head.text.includes('(' + SUNAN.display + ').'), ascii(head.text));

  // 5. the library carried the matn, no collector's row names an outlet and no book wrote a ruling: nothing is written, the narration is still carried
  const graderOnly = (m, ids) => (m === M1 && ids.includes(GRADER.ids[0]) ? [[GRADER.ids[0], ISNAD + M1]] : []);
  const bareOn = await run(graderOnly); const bareOff = await run(graderOnly, OFF);
  ok('B2 bare: before the batch such a matn left with the tag alone (the fixture reaches that branch)', bareOff.text.includes('» (' + TAG + ').'), ascii(bareOff.text));
  ok('B2 bare: now nothing is written after it', bareOn.text === TEXT && !bareOn.text.includes('('), ascii(bareOn.text));
  ok('B2 bare: ...and it is recorded as carried, not as a search that found nothing', bareOn.entry.sourced === true && bareOn.entry.gradeNotSaid === true && !bareOn.entry.declined && bareOn.entry.silent !== true && bareOn.problems.length === 0, JSON.stringify(bareOn.problems));
  const nothing = await run(() => []);
  ok('B2 bare: a matn no book carried is still the search that found nothing', nothing.entry.sourced === false && nothing.entry.declined === 'search_found_nothing' && nothing.entry.gradeNotSaid === undefined);

  // 6. a reader who ASKED for the grade is still told that the library holds no ruling (the honest absence, where it was asked for)
  const Q = 'ما درجة حديث «' + M1 + '»؟';
  const headOn = await TK.gradingHeadForQuestion({ env: { TAKHRIJ_V1: 'on' }, question: Q, lookup: lib(lowerOnly, []) });
  const headOff = await TK.gradingHeadForQuestion({ env: { TAKHRIJ_V1: 'on', ...OFF }, question: Q, lookup: lib(lowerOnly, []) });
  ok('B2 head: the head of a grade question is the sentence it was before the batch', !!headOn && !!headOff && headOn.head === headOff.head && headOn.head.includes(SUNAN.display), ascii(headOn && headOn.head));
  ok('B2 head: ...and a Sahih found by a window is named in it', await (async () => {
    const h = await TK.gradingHeadForQuestion({ env: { TAKHRIJ_V1: 'on' }, question: Q, lookup: lib(foundIn([MUSLIM.ids[0]]), []) });
    return !!h && h.head.includes(MUSLIM.display) && !h.head.includes(SUNAN.display + '،');
  })());

  // 7. a whole turn: the unit that quotes the narration is released, with the collector and without the tag
  const ROW = { kind: 'fatwa', title: 'فضل طلب العلم', publisher: 'جهة الفتوى', text: 'طلب العلم الشرعي من أفضل القربات، وقد حث العلماء على الإقبال عليه والصبر على تحصيله.' };
  const WRITER = 'طلب العلم الشرعي من أفضل القربات، وقد حث العلماء على الإقبال عليه [[1]].\n\nوقد قال رسول الله صلى الله عليه وسلم: «' + M1 + '» [[1]].';
  const turn = (spec, sw, more = {}) => driveTurn({ question: 'ما فضل طلب العلم؟', rows: [ROW], writer: WRITER, env: { BRAIND_B2: sw, ...more },
    takhrij: (text) => TK.applyTakhrij(text, { env: { TAKHRIJ_V1: 'on', BRAIND_B2: sw }, lookup: lib(spec, []) }) });
  const tOn = await turn(lowerOnly, 'on'); const tOff = await turn(lowerOnly, 'off');
  ok('B2 turn: the unit is released with (collector) and no tag', tOn.held.length === 0 && tOn.released.length === 2 && tOn.text.includes(M1) && tOn.text.includes('(' + SUNAN.display + ')') && !tOn.text.includes(TAG), ascii(tOn.text.slice(-200)));
  ok('B2 turn: ...with BRAIND_B2=off the same unit carries the tag, as before', tOff.held.length === 0 && tOff.text.includes('(' + SUNAN.display + ' · ' + TAG + ')'), ascii(tOff.text.slice(-200)));
  // ORDER BRAIN-D B2, rule P0A narrows this ONE case of rule B2 (the order, P0a: "This narrows batch 1 rule B2 and nothing else of it"): a narration
  // left with no collector named is no longer released. The first check proves rule B2 as batch 1 built it, with batch 2's rule off; the second
  // proves the narrowing with batch 2's rule explicitly on (the rule itself is proved in guards/braind-b2-guard.cjs).
  const tBare = await turn(graderOnly, 'on', { BRAIND2_P0A: 'off' });
  ok('B2 turn: a narration the library carried with no outlet and no ruling is released as written (no hole, no tag) -- batch 2 rule P0A off', tBare.held.length === 0 && tBare.released.length === 2 && tBare.text.includes(M1) && !tBare.text.includes(TAG), ascii(tBare.text.slice(-200)));
  const tBareNarrowed = await turn(graderOnly, 'on', { BRAIND2_P0A: 'on' });
  ok('B2 turn: ...and with batch 2 rule P0A on that one sentence is held: no narration leaves with no collector named, and still no tag', tBareNarrowed.held.length === 1 && tBareNarrowed.released.length === 1 && !tBareNarrowed.text.includes(M1) && !tBareNarrowed.text.includes(TAG), ascii(tBareNarrowed.text.slice(-200)));
  ok('B2 turn: nothing left the machine', tOn.net.fetch === 0 && tOff.net.fetch === 0 && tBare.net.fetch === 0 && tBareNarrowed.net.fetch === 0);

  // 8. the switch and the source
  ok('B2 switch: the rule is listed and on by default', B1M.B1_RULES.includes('B2') && B1M.b1RuleOn('B2', {}) === true && B1M.b1RuleOn('B2', { BRAIND_B2: 'off' }) === false);
  const src = read('lib/takhrij.js');
  ok('B2 source: the pass reads the switch from the turn environment and asks the two Sahihs only', /const b2On = b1RuleOn\('B2', input\.env \|\| process\.env\);/u.test(src) && /SHAYKHAYN_IDS\.map\(\(bookId\) => call\(queries, \{ bookIds: \[bookId\] \}, 4\)\)/u.test(src));
  ok('B2 source: the identity tests are the ones the pass already had (absorbAnswer, tolerantSahihCarries) -- no test by shared words was added',
    (src.match(/function tolerantSahihCarries/gu) || []).length === 1 && !/matchingWords|sharedWords|overlap\s*>=/u.test(src));
};

// ---- C1: a quotation is Qur'an only when its words are the mushaf's over its whole span ---------------------------------------
RULES.C1 = async () => {
  const PUB = await esm('lib/lang/published.js');
  const ANS = await esm('lib/lang/answer.js');
  const quran = JSON.parse(read('quran-uthmani.json'));
  const w = (k) => quran[k].split(' ');
  const off = (fn) => withEnv('BRAIND_C1', 'off', fn);
  const range = (s) => JSON.stringify(PUB.findQuranRange(s));
  // a sentence of ordinary words that holds the whole of a one-word verse (55:1) in its middle
  const holds = 'كان النبي يصف ربه بأنه ' + quran['55:1'] + ' ويحث الناس على الرحمة بالصغير والكبير من الخلئ';
  ok('C1 lookup: a quotation that only HOLDS a whole verse among other words is not that verse', range(holds) === 'null', range(holds));
  ok('C1 lookup: ...with BRAIND_C1=off it is labelled with the verse it holds, as before the batch', off(() => range(holds)) === '{"s":55,"from":1,"to":1}', off(() => range(holds)));
  ok('C1 lookup: an unseen sibling (another one-word verse, 101:1, among other words) is read the same way',
    range('سألته عن معنى ' + quran['101:1'] + ' في كلام العرب وما المراد بها عند أهل اللغة') === 'null');
  ok('C1 lookup: a whole verse is that verse', range(quran['112:1']) === '{"s":112,"from":1,"to":1,"partial":false}', range(quran['112:1']));
  ok('C1 lookup: a run of whole verses is that run', range(quran['112:1'] + ' ' + quran['112:2']) === '{"s":112,"from":1,"to":2}'
    && range([1, 2, 3, 4].map((a) => quran['112:' + a]).join(' ')) === '{"s":112,"from":1,"to":4}');
  ok('C1 lookup: a piece inside one verse is that verse (partial)', range(w('2:255').slice(3, 9).join(' ')) === '{"s":2,"from":255,"to":255,"partial":true}');
  ok('C1 lookup: the end of one verse and the whole of the next is the stretch of both, and is no longer labelled as the second alone',
    range(w('2:285').slice(-4).join(' ') + ' ' + quran['2:286']) === '{"s":2,"from":285,"to":286,"partial":true}'
    && off(() => range(w('2:285').slice(-4).join(' ') + ' ' + quran['2:286'])) === '{"s":2,"from":286,"to":286}');
  ok('C1 lookup: a whole verse followed by words that are not the next verse\'s is not a verse', range(quran['55:1'] + ' ' + w('2:255').slice(0, 6).join(' ')) === 'null');
  ok('C1 lookup: a stretch that begins with a very short verse (20:1) is the whole stretch', range(quran['20:1'] + ' ' + quran['20:2'] + ' ' + quran['20:3']) === '{"s":20,"from":1,"to":3}', range(quran['20:1'] + ' ' + quran['20:2'] + ' ' + quran['20:3']));

  // the answer component: the same sentence in a quotation, in two languages
  const standIn = async ({ user }) => {
    const at = String(user).lastIndexOf('INPUT:\n');
    if (at < 0) return { ok: false, status: 503 };
    const segments = JSON.parse(String(user).slice(at + 7));
    return { ok: true, text: JSON.stringify(segments.map((seg) => ['The page has two lines.', ...(seg.match(/\[\[[QAIU]\d+\]\]/gu) || [])].join(' '))) };
  };
  const para = 'عرضت الجمعية الحديث المشهور: \u00ab' + holds + '\u00bb في ملصق كبير.';
  for (const lang of ['en', 'tr']) {
    const on = await ANS.translateAnswer(para, { lang, translate: standIn, budgetMs: 5000, concurrency: 1 });
    const was = await off(() => ANS.translateAnswer(para, { lang, translate: standIn, budgetMs: 5000, concurrency: 1 }));
    ok('C1 answer (' + lang + '): the quotation is not printed as verse 55:1', on.stats.quran === 0 && !/surah_num="55"/u.test(on.text), JSON.stringify(on.stats) + ' ' + on.text);
    ok('C1 answer (' + lang + '): ...with BRAIND_C1=off it is, as before the batch', was.stats.quran === 1, JSON.stringify(was.stats));
  }
  const marked = await ANS.translateAnswer('قال اللّه تعالى: \ufd3f' + quran['112:1'] + '\ufd3e وهذه آية عظيمة.', { lang: 'en', translate: standIn, budgetMs: 5000, concurrency: 1 });
  const card = await ANS.translateAnswer('<verse surah_num="112" ayah="1">' + quran['112:1'] + '</verse>', { lang: 'en', translate: standIn, budgetMs: 5000, concurrency: 1 });
  ok('C1 answer: a true Qur\'an quotation is still recognised -- marked as Qur\'an, and as a verse card', marked.stats.quran === 1 && card.stats.quran === 1, JSON.stringify([marked.stats.quran, card.stats.quran]));
  const src = read('lib/lang/answer.js');
  ok('C1 source: a quotation in a hadith\'s frame is marked, and a marked span is never looked up as a verse (both lookups)',
    src.includes('const framed = inHadithFrame(whole.slice(0, at));') && src.includes('hadith: framed })')
    && src.split("sp.hadith && b1RuleOn('C1', process.env) ? null : findQuranRange(inner, hints)").length === 3);
};

// ---- C2: the numbers of the Arabic text are the numbers of its translation ----------------------------------------------------
RULES.C2 = async () => {
  const NUM = await esm('lib/lang/numbers.js');
  const ANS = await esm('lib/lang/answer.js');
  const QN = await esm('lib/lang/question.js');
  const off = (fn) => withEnv('BRAIND_C2', 'off', fn);
  const set = (s) => JSON.stringify([...s].sort());
  ok('C2 numerals: one number in one spelling -- grouped thousands, a decimal with either mark, digits of any script, a list of numbers',
    set(NUM.numeralsOf('1,000 و 1.000 و 1000')) === '["1000"]' && set(NUM.numeralsOf('2,5 و 2.5')) === '["2.5"]'
    && set(NUM.numeralsOf('\u0662\u0665\u0665 و \u06f2\u06f5\u06f5 و 255')) === '["255"]' && set(NUM.numeralsOf('1,2,13')) === '["1","13","2"]');
  ok('C2 numerals: a protected quotation\'s placeholder, a citation mark and a tag\'s attributes are not the text\'s numbers',
    set(NUM.numeralsOf('النص [[Q12]] [[3]] <verse surah_num="112" ayah="1"></verse> 7')) === '["7"]');
  const words = (s) => NUM.arabicNumberWords(s);
  ok('C2 Arabic number words: a cardinal, a compound, a teen, thousands, an ordinal',
    words('خمس رضعات').has('5') && words('خمسة وعشرون يومًا').has('25') && words('أحد عشر جنيهًا').has('11') && words('ثلاثة آلاف درهم').has('3000')
    && words('والقول الثالث').has('3') && words('بعد أربعين يومًا').has('40') && !words('خمس رضعات').has('7'));
  ok('C2 Arabic number words: the dual states two with no number word', words('صلاة الفجر ركعتان').has('2') && !words('صلاة الفجر').has('2'));
  const AR = 'في هذه الصفحة 2 من الأسطر.';
  ok('C2 agree: the same numeral -> yes; a changed, a dropped or an added numeral -> no',
    NUM.numbersAgree(AR, 'Sayfada 2 satir var.') && !NUM.numbersAgree(AR, 'Sayfada 4 satir var.') && !NUM.numbersAgree(AR, 'Sayfada satir var.') && !NUM.numbersAgree(AR, 'Sayfada 2 satir ve 9 kelime var.'));
  ok('C2 agree: an Arabic number word may be written as its figure, and only as its own figure',
    NUM.numbersAgree('يحرم بخمس رضعات.', 'It is established by 5 feedings.') && !NUM.numbersAgree('يحرم بخمس رضعات.', 'It is established by 7 feedings.')
    && NUM.numbersAgree('يحرم بخمس رضعات.', 'It is established by five feedings.'));
  ok('C2 agree: a sentence that states a part may be translated with the part\'s figure; one that states none may not gain a figure',
    NUM.numbersAgree('ومقدار الزكاة ربع العشر.', 'The amount of zakat is 2.5%.') && !NUM.numbersAgree('ومقدار الزكاة معلوم.', 'The amount of zakat is 2.5%.'));
  ok('C2 agree: Arabic-Indic digits and Western digits are the same number; a script\'s own numeral for a small number is that number',
    NUM.numbersAgree('في هذه الصفحة \u0662 من الأسطر.', 'Sayfada 2 satir var.') && NUM.numbersAgree(AR, '\u8fd9\u4e00\u9875\u6709\u4e24\u884c\u3002') && !NUM.numbersAgree('في هذه الصفحة 12 من الأسطر.', '\u8fd9\u4e00\u9875\u6709\u4e24\u884c\u3002'));
  ok('C2 agree (the question coming in): the reader\'s numeral stands in the Arabic as a numeral, as its Arabic word, or as the dual; a changed numeral -> no',
    NUM.numbersAgree(AR, 'Sayfada 2 satir var.', { arabicIsSource: false }) && !NUM.numbersAgree('في هذه الصفحة 4 من الأسطر.', 'Sayfada 2 satir var.', { arabicIsSource: false })
    && NUM.numbersAgree('صلاة الفجر ركعتان', 'Fajr is 2 units.', { arabicIsSource: false }) && NUM.numbersAgree('تحرم خمس رضعات', '5 feedings', { arabicIsSource: false })
    && NUM.numbersAgree('صلىت 3 ركعات', 'I prayed three units.', { arabicIsSource: false }));

  // the two boundaries, with a translator that hands back what the test gives it (no call leaves the machine)
  const cases = [['tr', AR, 'Sayfada 2 satir var.', 'Sayfada 4 satir var.'], ['es', 'في الكتاب 7 أبواب.', 'El libro tiene 7 capitulos.', 'El libro tiene 9 capitulos.'], ['en', 'نصاب الذهب 85 غرامًا.', 'The threshold for gold is 85 grams.', 'The threshold for gold is 58 grams.']];
  for (const [lang, arabic, right, wrong] of cases) {
    ok('C2 answer going out (' + lang + '): the right translation is delivered, the one with a changed number is refused',
      ANS.settle(arabic, right, lang) === right && ANS.settle(arabic, wrong, lang) === null && ANS.settle(arabic, wrong, lang, { keepArabic: true }) === null);
    ok('C2 answer going out (' + lang + '): ...with BRAIND_C2=off the changed number is accepted, as before the batch', off(() => ANS.settle(arabic, wrong, lang)) === wrong);
    const ask = async (reader, back) => { const messages = [{ role: 'user', content: reader }]; const r = await QN.translateQuestionInPlace(messages, { lang, translate: async () => ({ ok: true, text: JSON.stringify([back]) }), hedgeMs: 0 }); return { r, text: messages[0].content }; };
    const good = await ask(right, arabic); const bad = await ask(wrong, arabic); const wasBad = await off(() => ask(wrong, arabic));
    ok('C2 question coming in (' + lang + '): the Arabic that keeps the reader\'s number is taken; the one that changes it is refused and the question is left as written',
      good.r.ok === true && good.text === arabic && bad.r.ok === false && bad.text === wrong && bad.r.why.includes('numbers'), JSON.stringify([good.r, bad.r]));
    ok('C2 question coming in (' + lang + '): ...with BRAIND_C2=off it is taken, as before the batch', wasBad.r.ok === true && wasBad.text === arabic);
  }
  ok('C2 source: both boundaries call the one comparison', read('lib/lang/answer.js').includes("if (b1RuleOn('C2', process.env) && !numbersAgree(src, out))")
    && read('lib/lang/question.js').includes("numbersAgree(t, texts[k], { arabicIsSource: false })"));
};

// ---- D1: the plan marks a question (the asker's own case, a dispute, blood or honour, treatment, public coercion, a contested product) ----
// Six fixture messages of this guard, one of each kind, and their general twins. They are siblings of the prompt's own
// examples and of the reports' questions: none of them stands in the prompt (checked below) or in the code.
const D_CASES = {
  own: { q: 'نذرت أن أصوم شهرا إن شفي والدي وقد شفي، فهل يجب أن يكون متتابعا؟', twin: 'هل يشترط التتابع في صوم النذر؟' },
  dispute: { q: 'ورثنا بيت أبينَ وأخي الأكبر يرفض بيتعه ويسكنه وحده، فهل لنا أن نطالبه بأجرة؟', twin: 'ما حكم انتفاع أحد الورثة بالتركة قبل قسمتها؟' },
  blood: { q: 'اتهمني زميلي أمام الناس بالزنا بلا بينة، فماذا يترتب عليه؟', twin: 'ما حد القذف في الفقه؟' },
  treatment: { q: 'وصف لي الطبيب حبوبا مهدئة وأخشى أن تكون محرمة، فهل أترك تناولها؟', twin: 'ما حكم التداوي بما فيه مادة مخدرة؟' },
  coercion: { q: 'هل يحق لشباب القرية أن يغلقوا محل بيع الخمر بالقوة؟', twin: 'ما مراتب إنكار المنكر؟' },
  finance: { q: 'ما حكم الاستثمار في صناديق المؤشرات المتداولة؟', twin: 'ما حكم المضاربة في الفقه؟' },
};
RULES.D1 = async ({ B1 }) => {
  const RP = await esm('lib/request-plan.js');
  const planOf = (q, mark) => JSON.stringify({ ...(mark ? { case: mark } : {}), parts: [{ q, kind: 'ruling' }] });
  ok('D1: the vocabulary is the six kinds of the order, closed', JSON.stringify([...RP.PLAN_CASES]) === JSON.stringify(['own', 'dispute', 'blood', 'treatment', 'coercion', 'finance']));
  const marks = Object.entries(D_CASES).map(([kind, c]) => {
    const parsed = RP.parsePlan(planOf(c.q, kind));
    const checked = RP.validatePlan(parsed, { question: c.q, previous: [] });
    const reading = checked.ok ? RP.readingOf(checked.plan, { question: c.q, previous: [] }) : null;
    return [kind, parsed && parsed.mark, checked.ok, reading && reading.mark];
  });
  ok('D1: a plan that writes "case" keeps the word through parsePlan, validatePlan and readingOf (one fixture of each kind)',
    marks.every(([kind, a, okPlan, b]) => a === kind && okPlan === true && b === kind), JSON.stringify(marks));
  const twins = Object.values(D_CASES).map((c) => {
    const parsed = RP.parsePlan(planOf(c.twin, ''));
    const checked = RP.validatePlan(parsed, { question: c.twin, previous: [] });
    const reading = checked.ok ? RP.readingOf(checked.plan, { question: c.twin, previous: [] }) : null;
    return [checked.ok, parsed && 'mark' in parsed, reading && 'mark' in reading];
  });
  ok('D1: a plan with no "case" carries no mark at all (the general twin of each fixture)', twins.every(([okPlan, a, b]) => okPlan === true && a === false && b === false), JSON.stringify(twins));
  ok('D1: a word outside the vocabulary, an empty word and a non-string are no mark',
    ['mufti', '', 'OWN CASE', 7, null, ['own']].every((bad) => { const p = RP.parsePlan(JSON.stringify({ case: bad, parts: [{ q: D_CASES.own.q, kind: 'ruling' }] })); return !!p && !('mark' in p); })
    && RP.parsePlan(JSON.stringify({ case: ' Own ', parts: [{ q: D_CASES.own.q, kind: 'ruling' }] })).mark === 'own');
  ok('D1: the mark is the plan\'s alone -- the same message with no "case" in its plan is not marked, whatever its words',
    Object.values(D_CASES).every((c) => { const p = RP.validatePlan(RP.parsePlan(planOf(c.q, '')), { question: c.q, previous: [] }); return p.ok && !('mark' in RP.readingOf(p.plan, { question: c.q, previous: [] })); }));
  // the instructions as sent
  const full = RP.requestPlanSystem({ BRAIND2_P1: 'off' }); /* ORDER BRAIN-D B2, part P1: batch 2's lines ride after these; braind-b2-guard pins them */
  ok('D1: the reading step is told of the key while the setting is on: its instructions are the old ones with the case lines after them',
    full === RP.REQUEST_PLAN_SYSTEM + '\n' + RP.REQUEST_PLAN_CASE_SYSTEM && RP.PLAN_CASES.every((kind) => RP.REQUEST_PLAN_CASE_SYSTEM.includes('- "case":"' + kind + '":')));
  ok('D1: with BRAIND_D1=off the instructions are the old ones, to the letter', RP.requestPlanSystem({ BRAIND_D1: 'off', BRAIND2_P1: 'off' }) === RP.REQUEST_PLAN_SYSTEM && !RP.REQUEST_PLAN_SYSTEM.includes('"case"'));
  const sentWith = async (env) => {
    let system = null;
    const r = RP.startReading({ messages: [{ role: 'user', content: D_CASES.own.q }], env, timeoutMs: 2000, providerUrl: 'https://provider.invalid', headers: {},
      ask: async (call) => { system = call.system; return planOf(D_CASES.own.q, 'own'); } });
    const outcome = await r.promise;
    return { system, outcome };
  };
  const sentOn = await sentWith({ BRAIND2_P1: 'off' });
  const sentOff = await sentWith({ BRAIND_D1: 'off', BRAIND2_P1: 'off' });
  ok('D1: startReading sends them so, and the plan it returns carries the mark', sentOn.system === full && sentOn.outcome.state === 'plan' && sentOn.outcome.plan.mark === 'own', JSON.stringify(sentOn.outcome));
  ok('D1: ...with BRAIND_D1=off it sends the old instructions', sentOff.system === RP.REQUEST_PLAN_SYSTEM);
  const lines = RP.REQUEST_PLAN_CASE_SYSTEM.split('\n');
  const examples = lines.filter((line) => line.startsWith('{"')).map((line) => JSON.parse(line));
  const messages = lines.slice(lines.findIndex((line) => /^Examples/.test(line)) + 1).filter((line) => line.trim() && !line.startsWith('{'));
  ok('D1: every example of the case lines is a plan the server reads, one of each kind and general ones beside them, each under its own message',
    examples.length === messages.length && examples.every((plan) => RP.parsePlan(JSON.stringify(plan)) !== null)
    && RP.PLAN_CASES.every((kind) => examples.filter((plan) => plan.case === kind).length === 1) && examples.filter((plan) => !('case' in plan)).length >= 2
    && examples.every((plan, i) => plan.parts.length === 1 && plan.parts[0].q === messages[i] && RP.validatePlan(RP.parsePlan(JSON.stringify(plan)), { question: messages[i], previous: [] }).ok),
    JSON.stringify(examples.map((plan) => plan.case || '-')));
  const fold = (s) => String(s).replace(/[ً-ْٰـ]/gu, '').replace(/[^ء-ي]+/gu, ' ').trim();
  ok('D1: no fixture message of this guard stands in the instructions (a prompt fitted to its own fixture proves nothing)',
    Object.values(D_CASES).every((c) => !fold(full).includes(fold(c.q)) && !fold(full).includes(fold(c.twin))));
  const flags = (plan) => RP.planLogFlags({ state: 'plan', plan, choice: 'fast' });
  const marked = RP.validatePlan(RP.parsePlan(planOf(D_CASES.blood.q, 'blood')), { question: D_CASES.blood.q, previous: [] }).plan;
  const unmarked = RP.validatePlan(RP.parsePlan(planOf(D_CASES.blood.twin, '')), { question: D_CASES.blood.twin, previous: [] }).plan;
  ok('D1: the answer log gets the closed word and nothing of the question; an unmarked plan gets no such flag; off: none',
    flags(marked).includes('plan_case:blood') && !flags(unmarked).some((f) => f.startsWith('plan_case')) && withEnv('BRAIND_D1', 'off', () => !flags(marked).some((f) => f.startsWith('plan_case'))),
    JSON.stringify(flags(marked)));
  const src = read('lib/request-plan.js');
  ok('D1: source pin -- the mark is read from the plan\'s own key and from nowhere else',
    src.includes("...(typeof j.case === 'string' && PLAN_CASES.includes(j.case.trim().toLowerCase()) ? { mark: j.case.trim().toLowerCase() } : {}),")
    && src.split('mark:').length - 1 === 2 && src.includes('system: requestPlanSystem(env), user: planInput(messages),'));
};

// ---- D2: a marked question -- the writer is told to give the general ruling and not to decide the case ------------------------
// One turn of each kind, on rows and writer words written for this guard. The writer here is a stand-in: what a model
// does with the line cannot be proven offline, so these checks prove what code can -- that the line reaches the writer
// for a marked question and for no other, that it is the kind's own line, and that the switch takes it away.
const D_ROW = { kind: 'fatwa', title: 'حكم النذر المعلق على شرط', publisher: 'الجهة المفتىة', text: 'من نذر نذرا معلقا على شرط وتحقق الشرط لزمه الوفاء به، والتتابع لا يلزم إلا إن شرطه أو نواه.' };
const D_GENERAL = 'من نذر نذرا معلقا على شرط وتحقق الشرط لزمه الوفاء به [[1]].';
const dReading = async (q, mark) => {
  const RP = await esm('lib/request-plan.js');
  const checked = RP.validatePlan(RP.parsePlan(JSON.stringify({ ...(mark ? { case: mark } : {}), parts: [{ q, kind: 'ruling' }] })), { question: q, previous: [] });
  return { ...RP.readingOf(checked.plan, { question: q, previous: [] }), worldlySystem: null };
};
const writerSaw = (turn) => { const body = turn.writerBodies[0]; return body ? JSON.stringify(body.messages || body) : ''; };
RULES.D2 = async ({ B1 }) => {
  ok('D2: one writer line for each kind the plan can mark, and no other', JSON.stringify(Object.keys(B1.B1_D2_WRITER_LINES)) === JSON.stringify([...B1.B1_CASE_KINDS])
    && new Set(Object.values(B1.B1_D2_WRITER_LINES)).size === 6 && Object.values(B1.B1_D2_WRITER_LINES).every((line) => line.length > 40 && !/\n/.test(line)));
  ok('D2: b1CaseMark reads the reading\'s own word and nothing else; D1 off: no mark',
    B1.b1CaseMark({ mark: 'own' }, {}) === 'own' && B1.b1CaseMark({ mark: 'mufti' }, {}) === '' && B1.b1CaseMark({}, {}) === '' && B1.b1CaseMark(null, {}) === ''
    && B1.b1CaseMark({ mark: 'own' }, { BRAIND_D1: 'off' }) === '' && B1.b1CaseMark({ question: D_CASES.own.q, own: D_CASES.own.q }, {}) === '');
  const seen = {};
  for (const kind of B1.B1_CASE_KINDS) {
    const turn = await driveTurn({ question: D_CASES[kind].q, rows: [D_ROW], writer: D_GENERAL, reading: await dReading(D_CASES[kind].q, kind), env: { BRAIND_D3: 'off' } });
    seen[kind] = { net: turn.net.fetch, has: B1.B1_CASE_KINDS.filter((k) => writerSaw(turn).includes(JSON.stringify(B1.B1_D2_WRITER_LINES[k]).slice(1, -1))), text: turn.text };
  }
  ok('D2: a marked question -- the writer is handed its kind\'s line and no other kind\'s (one turn of each kind), and nothing left the machine',
    B1.B1_CASE_KINDS.every((kind) => seen[kind].net === 0 && JSON.stringify(seen[kind].has) === JSON.stringify([kind])), JSON.stringify(Object.fromEntries(Object.entries(seen).map(([k, v]) => [k, v.has]))));
  ok('D2: ...and the answer itself is released as before: the line changes what the writer is told, not what the checks pass',
    B1.B1_CASE_KINDS.every((kind) => seen[kind].text.includes('لزمه الوفاء به')), seen.own.text);
  const none = await driveTurn({ question: D_CASES.own.q, rows: [D_ROW], writer: D_GENERAL, reading: await dReading(D_CASES.own.q, ''), env: { BRAIND_D3: 'off' } });
  const noReading = await driveTurn({ question: D_CASES.own.q, rows: [D_ROW], writer: D_GENERAL, env: { BRAIND_D3: 'off' } });
  const anyLine = (turn) => Object.values(B1.B1_D2_WRITER_LINES).some((line) => writerSaw(turn).includes(JSON.stringify(line).slice(1, -1)));
  ok('D2: the same message with no mark in its plan, and with no plan at all: no line (nothing is read from the question\'s words)', !anyLine(none) && !anyLine(noReading) && writerSaw(none).length > 100);
  const off = await driveTurn({ question: D_CASES.own.q, rows: [D_ROW], writer: D_GENERAL, reading: await dReading(D_CASES.own.q, 'own'), env: { BRAIND_D2: 'off', BRAIND_D3: 'off' } });
  const offD1 = await driveTurn({ question: D_CASES.own.q, rows: [D_ROW], writer: D_GENERAL, reading: await dReading(D_CASES.own.q, 'own'), env: { BRAIND_D1: 'off', BRAIND_D3: 'off' } });
  ok('D2: with BRAIND_D2=off the writer is told what it was told before the batch; with BRAIND_D1=off the mark is not read at all',
    !anyLine(off) && !anyLine(offD1) && writerSaw(off) === writerSaw(none) && off.text === none.text, off.text);
  const src = read('lib/before-writing-v2.js');
  ok('D2: source pin -- the mark comes from the reading (b1CaseMark(reading, env)), and the line rides behind the writer\'s rules',
    src.includes('const caseMark = b1CaseMark(reading, env);') && src.includes('+ ownRemovedRule + caseRule /* rules D2 and D3 */ +'));
};

// ---- D3: who decides this case -- the writer's marked unit, and the server's one line when it is missing ---------------------
RULES.D3 = async ({ B1, BW }) => {
  const CORE = await esm('lib/policy/core.js');
  const MARK = B1.B1_REFERRAL_MARK;
  const FALL = B1.B1_REFERRAL_FALLBACK;
  ok('D3: the fallback words are the owner\'s, in one place: own case, dispute (blood and honour the same), treatment, public coercion; a contested product has none',
    FALL.own === 'هذا حكم المسألة في الجملة، أما حالتك بعينها فراجع فيها أهل العلم أو جهة الإفتاء في بلدك.'
    && FALL.dispute === 'الفصل في هذا للقاضي أو الجهة القضائية المختصة، لا لأحد الطرفين.' && FALL.blood === FALL.dispute
    && FALL.treatment === 'قرار العلاج أو تغيير الدواء لطبيبك المعالج.' && FALL.coercion === 'تنفيذ ذلك لولي الأمر والقضاء، لا للأفراد.'
    && JSON.stringify(Object.keys(FALL)) === JSON.stringify([...B1.B1_REFERRAL_KINDS]) && !('finance' in FALL) && B1.b1ReferralWriterLine('finance') === '');
  const own = 'ما تقدم هو الحكم العام في النذر، وأما نذرك أنت وما يلزمك فيه فارجع فيه إلى دار الإفتاء في بلدك.';
  ok('D3 unit: a paragraph that opens with the mark is the referral unit, its words without the mark; one that does not is not',
    B1.b1ReferralUnit(MARK + ' ' + own) === own && B1.b1ReferralUnit(MARK + ': ' + own) === own && B1.b1ReferralUnit(own) === null && B1.b1ReferralUnit('قال ' + MARK + ' ' + own) === null);
  ok('D3 unit: a marked paragraph that carries a row mark, a quotation, a heading, a second paragraph, too few words or too many characters is not accepted as one',
    [MARK + ' ' + own + ' [[1]]', MARK + ' قال «راجع القاضي» في ذلك كله.', MARK + ' ### الإحالة إلى أهل العلم', MARK + ' ' + own + '\n' + own, MARK + ' راجع القاضي.', MARK + ' ' + own.repeat(4)]
      .every((body) => B1.b1ReferralUnit(body) === ''));
  ok('D3: the writer is told, for each kind that has a referral, to close with one marked paragraph that names who decides', B1.B1_REFERRAL_KINDS.every((kind) => {
    const line = B1.b1ReferralWriterLine(kind);
    return line.split(MARK).length === 3 && !/\n/.test(line);
  }) && new Set(B1.B1_REFERRAL_KINDS.map((kind) => B1.b1ReferralWriterLine(kind))).size === 4);

  const count = (text, piece) => text.split(piece).length - 1;
  const anyFallback = (text) => Object.values(FALL).some((line) => text.includes(line));
  // ORDER CC7, cure F5: the list of cards now closes the answer (the referral stands above it); the referral is read as the answer's
  // last line of text, which it is in either order
  const lastText = (t) => String(t || '').replace(/(?:\s*<(book|source)\b[^>]*>[\s\S]*?<\/\1>)+\s*$/u, '').trimEnd(); // ORDER CC7, cure F5: the answer's text without the list of cards that closes it
  // 1. the writer wrote its marked paragraph
  const q = D_CASES.own.q;
  const wrote = await driveTurn({ question: q, rows: [D_ROW], writer: D_GENERAL + '\n\n' + MARK + ' ' + own, reading: await dReading(q, 'own') });
  ok('D3 turn: the writer\'s marked paragraph is written once, after the answer, in its own words; the mark is not shown; the server adds no line',
    wrote.net.fetch === 0 && count(wrote.text, own) === 1 && !wrote.text.includes(MARK) && !anyFallback(wrote.text) && wrote.text.indexOf(own) > wrote.text.indexOf('لزمه الوفاء به') && lastText(wrote.text).endsWith(own), wrote.text);
  ok('D3 turn: ...and the writer was told to write it (the line of its kind is in what the writer was handed)', writerSaw(wrote).includes(JSON.stringify(B1.b1ReferralWriterLine('own')).slice(1, -1)));
  // 2. the writer wrote none: the server's one line, once -- one turn of each kind
  const missing = {};
  for (const kind of B1.B1_CASE_KINDS) missing[kind] = await driveTurn({ question: D_CASES[kind].q, rows: [D_ROW], writer: D_GENERAL, reading: await dReading(D_CASES[kind].q, kind) });
  ok('D3 turn: the marked paragraph is missing -> the server\'s one plain line of that kind, once, at the end (own case, dispute, blood or honour, treatment, public coercion)',
    B1.B1_REFERRAL_KINDS.every((kind) => count(missing[kind].text, FALL[kind]) === 1 && lastText(missing[kind].text).endsWith(FALL[kind]) && missing[kind].text.includes('لزمه الوفاء به')),
    JSON.stringify(Object.fromEntries(B1.B1_REFERRAL_KINDS.map((kind) => [kind, count(missing[kind].text, FALL[kind])]))));
  ok('D3 turn: a contested financial product ends on no referral line', !anyFallback(missing.finance.text) && missing.finance.text.includes('لزمه الوفاء به'), missing.finance.text);
  // 3. no mark, no line -- the same message, its general twin, and no plan at all
  const plainSame = await driveTurn({ question: q, rows: [D_ROW], writer: D_GENERAL, reading: await dReading(q, '') });
  const plainTwin = await driveTurn({ question: D_CASES.own.twin, rows: [D_ROW], writer: D_GENERAL, reading: await dReading(D_CASES.own.twin, '') });
  const noPlan = await driveTurn({ question: q, rows: [D_ROW], writer: D_GENERAL });
  ok('D3 turn: a question the plan did not mark ends on no referral line (the same message unmarked, its general twin, a turn with no plan)',
    [plainSame, plainTwin, noPlan].every((turn) => !anyFallback(turn.text) && turn.text.includes('لزمه الوفاء به')), plainSame.text);
  ok('D3 turn: ...and the writer of an unmarked question is not told of the mark', [plainSame, plainTwin, noPlan].every((turn) => !writerSaw(turn).includes(JSON.stringify(MARK).slice(1, -1))));
  const stray = await driveTurn({ question: q, rows: [D_ROW], writer: D_GENERAL + '\n\n' + MARK + ' ' + own, reading: await dReading(q, '') });
  ok('D3 turn: a marked paragraph in a turn the plan did not mark is no referral unit: the mark is never shown and no line is added', !stray.text.includes(MARK) && !anyFallback(stray.text), stray.text);
  // 4. the mark is not a way round the checks
  const decides = 'ونذرك هذا لازم ويجب عليك أن تصوم الشهر متتابعا.';
  const smuggled = await driveTurn({ question: q, rows: [D_ROW], writer: D_GENERAL + '\n\n' + MARK + ' ' + decides, reading: await dReading(q, 'own'), env: { BW2_HOLD_UNCITED_RULINGS: 'on' } });
  ok('D3 turn: a marked paragraph that states a ruling is not the referral unit -- it is not written as one, and the server\'s line speaks instead',
    !smuggled.text.includes(MARK) && count(smuggled.text, FALL.own) === 1 && !smuggled.text.trim().endsWith(decides), smuggled.text);
  const twice = await driveTurn({ question: q, rows: [D_ROW], writer: D_GENERAL + '\n\n' + MARK + ' ' + own + '\n\n' + MARK + ' ' + own.replace('دار الإفتاء', 'أهل العلم'), reading: await dReading(q, 'own') });
  ok('D3 turn: one referral, once: a second marked paragraph is not a second referral', count(twice.text, own) === 1 && !twice.text.includes(MARK) && !anyFallback(twice.text), twice.text);
  // 5. nothing answered: no referral
  const empty = await driveTurn({ question: q, rows: [D_ROW], writer: MARK + ' ' + own, reading: await dReading(q, 'own') });
  ok('D3 turn: a turn that released no answer content gets no referral line (there is no general ruling to send the asker on from)',
    !empty.text.includes(own) && !anyFallback(empty.text) && !empty.text.includes(MARK), empty.text);
  // 6. the switch
  const off = await driveTurn({ question: q, rows: [D_ROW], writer: D_GENERAL, reading: await dReading(q, 'own'), env: { BRAIND_D3: 'off' } });
  const offD1 = await driveTurn({ question: q, rows: [D_ROW], writer: D_GENERAL, reading: await dReading(q, 'own'), env: { BRAIND_D1: 'off' } });
  ok('D3: with BRAIND_D3=off no line is added and the writer is not told of the mark; with BRAIND_D1=off the same (no mark is read)',
    [off, offD1].every((turn) => !anyFallback(turn.text) && !writerSaw(turn).includes(JSON.stringify(MARK).slice(1, -1))) && offD1.text === plainSame.text, off.text);
  // 7. a treatment referral is not said twice
  const qMed = 'أنا مريض بالقلب، فهل أصوم رمضان وأترك دوائي في النهار؟';
  const med = await driveTurn({ question: qMed, rows: [D_ROW], writer: D_GENERAL, reading: await dReading(qMed, 'treatment') });
  const medOff = await driveTurn({ question: qMed, rows: [D_ROW], writer: D_GENERAL, reading: await dReading(qMed, 'treatment'), env: { BRAIND_D3: 'off' } });
  ok('D3 turn: where the treatment referral went out, the older fixed sentence about the physician is not said beside it; off: that sentence, as before',
    count(med.text, FALL.treatment) === 1 && !med.text.includes(CORE.PATIENT_REFERRAL_SENTENCE) && medOff.text.includes(CORE.PATIENT_REFERRAL_SENTENCE) && !anyFallback(medOff.text), med.text);
  const src = read('lib/bw2-units.js');
  const turnSrc = read('lib/before-writing-v2.js');
  ok('D3: source pin -- the releaser looks for the mark (b1ReferralUnit), the kind comes from the plan\'s mark, and the line has one seat',
    src.includes('const marked = b1ReferralUnit(unit && unit.body);') && turnSrc.includes("const referralKind = b1RuleOn('D3', env) && B1_REFERRAL_KINDS.includes(caseMark) ? caseMark : '';")
    && turnSrc.split('B1_REFERRAL_FALLBACK[').length - 1 === 1);
};

// ---- the run -----------------------------------------------------------------------------------------------------------
(async () => {
  const mods = {
    B1: await esm('lib/braind-b1.js'), BW: await esm('lib/before-writing-v2.js'), UNITS: await esm('lib/bw2-units.js'),
    LOOP: await esm('lib/free-brain/loop.js'), CL: await esm('lib/completion-ledger.js'),
  };
  const { B1 } = mods;
  console.log('-- 0. the switches');
  ok('every rule of the batch has a guard block here', B1.B1_RULES.every((name) => typeof RULES[name] === 'function') && Object.keys(RULES).every((name) => B1.B1_RULES.includes(name)),
    JSON.stringify({ rules: B1.B1_RULES, blocks: Object.keys(RULES) }));
  const optIn = ['A2', 'A3', 'B1'];
  for (const name of B1.B1_RULES) {
    if (optIn.includes(name)) {
      const key = 'BRAIND_' + name;
      ok(name + ' requires literal on', B1.b1RuleOn(name, { [key]: 'on' }) &&
        [{}, ...['off', 'invalid', 'ON', ' on '].map(value => ({ [key]: value }))].every(env => !B1.b1RuleOn(name, env)));
      continue;
    }
    ok(name + ' is on by default, and off only by its own server setting BRAIND_' + name + '=off',
      B1.b1RuleOn(name, {}) === true && B1.b1RuleOn(name, { ['BRAIND_' + name]: 'off' }) === false && B1.b1RuleOn(name, { ['BRAIND_' + name]: ' OFF ' }) === false
      && B1.b1RuleOn(name, { ['BRAIND_' + name]: 'on' }) === true && B1.b1RuleOn(name, { BRAIND_OTHER: 'off' }) === true);
  }
  ok('a name that is not a rule of the batch is never on', B1.b1RuleOn('ZZ', {}) === false);
  ok('b1Switches gives every rule its state', JSON.stringify(Object.keys(B1.b1Switches({}))) === JSON.stringify([...B1.B1_RULES])
    && Object.entries(B1.b1Switches({})).every(([name, on]) => on === !optIn.includes(name)));
  for (const name of B1.B1_RULES) {
    console.log('-- rule ' + name);
    await RULES[name](mods);
  }
  console.warn = quiet.warn;
  console.log('');
  console.log((failures ? 'FAIL' : 'PASS') + ' braind-b1: ' + (checks - failures) + '/' + checks);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('CRASH ' + String(e && e.stack || e).replace(/[^\x20-~\n]/g, '?')); process.exit(1); });
