// lib/braind-b2.js -- ORDER BRAIN-D B2 (2026-12-04): the second repair batch of the answer path. This file holds what the
// batch's rules share: each rule's switch, the reader-visible wordings the batch adds, and the small readings more than one
// seat needs.
//
// WHAT THE BATCH IS FOR (the order, section 1): the twenty preview answers of batch 1 showed a narration left with nothing
// after it, two referral lines under one answer, the writer's own referral paragraph refused for doing its job, a grade
// question answered "see the source below" -- and, behind them, that Ezik pins by shared words and reads one cut passage.
// Nothing here reads the QUESTION's words to decide anything. What the batch needs to know of a question it is TOLD by the
// reading step (lib/request-plan.js) and by the judge, in their own closed fields.
//
// This file imports nothing: lib/bw2-units.js, lib/takhrij.js, lib/before-writing-v2.js and lib/request-plan.js all import
// it, and anything it imported from them would close an import ring.

// ---- the switches ------------------------------------------------------------------------------------------------------
// One server setting per rule, BRAIND2_<RULE>; P0A, R2E and R2G require literal `on`. Other rules are on unless their setting says `off`. A caller that holds an `env`
// object (lib/before-writing-v2.js runBw2Turn) hands it in, so a guard drives both states without touching process.env.
// A rule's name is added here by the commit that builds it; a part of the order that was not built has no name here.
export const B2_RULES = Object.freeze(['P0A', 'P0B', 'P0C', 'P0D', 'P1', 'P1A', 'P1B', 'P1C', 'P3B', 'P3A', 'P2A', 'P2B', 'P2C', 'P2D', 'P2E', 'P3C', 'P3D', 'P3E']);
// ORDER BRAIN-D B2R2 (2026-12-04), round 2 of the batch: its rules are named apart (B2R2_RULES), so that batch 2's own list -- and
// the gate braindb2, which holds one block for each name of it -- stays what it was. The same setting form (BRAIND2_<RULE>), the
// same reader (b2RuleOn). A rule's name is added by the commit that builds it; a part of the
// round that was not built, or was left unfinished and switched off, has no name here.
// ORDER CC13, part P3 (2026-12-14): R2EW is the writer-instruction half of rule R2E under its own name -- what the writer is SENT
// (the cross-check block with every page under its book's name, the reworded phrases, the brief tier's line that cites the stored
// fatwa by its owner, the line on how he speaks to the reader). It is on unless BRAIND2_R2EW=off, like the round's other rules.
// R2E keeps the release half (the hold of a unit that carries a workshop name, and the two seats that follow that hold) and
// stays literal `on` only. No line is new: every line R2EW sends is a line R2E sent, byte for byte.
export const B2R2_RULES = Object.freeze(['R2A', 'R2B', 'R2C', 'R2D', 'R2E', 'R2EW', 'R2G', 'R2F']);
export function b2RuleOn(name, env = process.env) {
  if (name === 'P0A' || name === 'R2E' || name === 'R2G') return env?.['BRAIND2_' + name] === 'on';
  return (B2_RULES.includes(name) || B2R2_RULES.includes(name)) && String((env && env['BRAIND2_' + name]) ?? '').trim().toLowerCase() !== 'off';
}
/** Round 2's rules, each with its state, for a seat that takes options and never reads the environment (createBw2Releaser `r2`). */
export function b2r2Switches(env = process.env) {
  const out = {};
  for (const name of B2R2_RULES) out[name] = b2RuleOn(name, env);
  return out;
}
/** Every rule's state, for a seat that takes options and never reads the environment (createBw2Releaser). */
export function b2Switches(env = process.env) {
  const out = {};
  for (const name of B2_RULES) out[name] = b2RuleOn(name, env);
  return out;
}

// ---- P0A: no bare narration ----------------------------------------------------------------------------------------------
// MEASURED (the preview of batch 1, witness Q6; the bench, bench-base.json): a narration ascribed to the Prophet left Ezik's own
// sentence with nothing after it -- 108 of them in 61 of the saved turns. Two doors: a cited row carried the narration (the
// release check asks only that), and batch 1 rule B2 wrote nothing where a grader's book alone carried it.
// THE RULE (lib/bw2-units.js check): such a narration stands with a collector the library confirmed, or with the collector the
// cited row itself names, SAID AS THAT ROW'S WORD -- the words below; otherwise the sentence is held as batch 1 holds a
// sentence (its passage may stand as a card). The narration the question itself asks about is not touched, nor any text
// shown verbatim (the stored fatwa above the writer and every card are no unit of the writer's).
//
// THE WORDING, reader-visible (proposed to the owner in the report): «(عزاه المصدر إلى الترمذي)». It says who the SOURCE says
// collected it, and claims nothing in Ezik's own name: the library did not confirm it, and no grade is said.
export const B2_ROW_COLLECTOR_LEAD = 'عزاه المصدر إلى ';
// after «إلى» a name that opens with «أبو» stands in the genitive
const GENITIVE = new Map([['أبو داود', 'أبي داود']]);
/** The words written in parentheses after a narration whose collector only the cited row names. '' for no name. */
export function b2RowCollectorWords(names) {
  const list = (Array.isArray(names) ? names : []).map((name) => String(name || '').trim()).filter(Boolean)
    .map((name) => GENITIVE.get(name) || name);
  if (!list.length) return '';
  return B2_ROW_COLLECTOR_LEAD + list.join(' و');
}

// ---- P0B: one referral ---------------------------------------------------------------------------------------------------
// MEASURED (the preview of batch 1, witness Q8; the bench's fixtures, 3 of 3): an answer that closed with the referral of batch
// 1 rule D3 -- who decides this case -- carried above it the older general line that sends the reader to the people of
// knowledge because the matter is disputed (lib/output-reviewer.js KHILAF_TAIL).
// WHERE THAT GENERAL LINE IS ADDED (three seats): lib/before-writing-v2.js runBw2Turn, once the releaser has ended and the
// reviewer has read the released text (the seat of the preview's answers, and the one this rule repairs); lib/free-brain/loop.js
// (the free-brain loop, where rule D3 does not run); and lib/output-reviewer.js reviewAnswer's own notices (the reviewer's
// rewritten output, which runBw2Turn does not use -- it takes the verdict only).
// THE RULE (lib/before-writing-v2.js): in runBw2Turn the general line is not written when the referral of rule D3 closes the
// answer -- a marked question whose turn released answer content. An unmarked question keeps the line as it was. The rule
// adds no wording and reads nothing of the question.

// ---- P0C: the writer's referral paragraph is not refused for doing its job ---------------------------------------------------
// MEASURED FIRST (BRAIN-D-B2-work/p0c-base.txt; fourteen hand-written paragraphs, stand-ins for the writer): of 10 marked
// paragraphs that only say who decides, 8 were refused by batch 1's ruling test -- it read the words of obligation and
// prohibition the paragraph says OF THE REFERRAL («يجب أن تعرضها على…», «لا يجوز أن تنزله على حالتك من غير سؤال…») -- and 1 was cut
// at its first full stop (a paragraph of two sentences is two units; the second lost its mark and was held). And 1 of 4
// paragraphs that DID rule on the case was written under the mark, having none of the listed words.
// THE RULE, BY SENSE (lib/bw2-units.js referralReading): a marked paragraph is the referral when it NAMES WHO DECIDES a case
// of this turn's kind -- the parties of the owner's decision, below. What it says of going to that party, or of not deciding
// without him, is its job, whatever words of duty it uses. It is refused only when it rules on the matter itself: it names no
// such party at all, or it states a ruling in a clause that is not about him -- a clause before the paragraph has turned to
// who decides, unless that clause is the "not you" half of "not you, rather him". The whole paragraph is read, across its
// sentences (the releaser collects them). A refused paragraph is treated as batch 1 treats it: the mark off, every sentence
// judged as any other unit, and the server's own line of that kind written in its place.
// WHAT CODE CANNOT SEE (said in the report): a verdict worded with none of the ruling vocabulary, inside a paragraph that also
// names the party. The writer's instruction forbids it (lib/braind-b1.js b1ReferralWriterLine); the lead reads it on the preview.
//
// The parties, as a paragraph may name them (read as parts of words on folded text: «طبيب» is in «طبيبك» and «الطبيب»).
export const B2_REFERRAL_PARTIES = Object.freeze({
  own: Object.freeze(['أهل العلم', 'علماء', 'إفتاء', 'مفتي', 'جهة الفتوى', 'لجنة الفتوى', 'دار الفتوى', 'هيئة الفتوى']),
  dispute: Object.freeze(['قاض', 'قضاء', 'قضائي', 'محكمة', 'محاكم']),
  blood: Object.freeze(['قاض', 'قضاء', 'قضائي', 'محكمة', 'محاكم']),
  treatment: Object.freeze(['طبيب', 'أطباء']),
  coercion: Object.freeze(['ولي الأمر', 'ولاة الأمر', 'قاض', 'قضاء', 'قضائي', 'سلطة', 'سلطات', 'الدولة', 'الجهات المختصة']),
});

// ---- P0D: the head of a grade answer says the grade ------------------------------------------------------------------------
// MEASURED (the preview of batch 1, witnesses Q4 and Q5; the bench's fixtures): a reader who asked «ما درجة الحديث؟» was
// answered «تخريج الحديث: X، وأما الحكم عليه فانظر ما نقله المصدر أدناه» -- a pointer, not an answer -- and a report the library
// found in one of the two Sahihs was headed by the Sahih's name alone, with no word that it is sound.
// THE RULE, in two seats:
//  (1) lib/takhrij.js gradingHead: a report in one of the two Sahihs is said plainly to be sound BECAUSE that Sahih carries it
//      (the owner's rule: the two Sahihs need no grade beside them -- and for a reader who asked the grade, that IS the answer).
//  (2) lib/bw2-units.js reconcileLead: when a pinned row states the grade WITH ITS OWNER («صححه الألباني»), the head says the
//      grade and whose it is, as that row's word; when a row grades with no owner named, the head names the collectors and says
//      nothing about a grade. The pointer is no longer written. Where no pinned row says anything of its grade, batch 1's head
//      stands as it was (the reader who asked is told the library holds no ruling).
// The wordings, reader-visible (proposed to the owner in the report):
//   «تخريج الحديث: البخاري ومسلم، وهو صحيح؛ أخرجاه في صحيحيهما.»   «تخريج الحديث: مسلم، وهو صحيح؛ أخرجه في صحيحه.»
//   «تخريج الحديث: ابن حبان، وصححه الألباني كما في المصدر أدناه.»
export const B2_SAHIH_HEAD_BOTH = '، وهو صحيح؛ أخرجاه في صحيحيهما';
export const B2_SAHIH_HEAD_ONE = '، وهو صحيح؛ أخرجه في صحيحه';
export const B2_ROW_GRADE_TAIL = ' كما في المصدر أدناه';
/** The head's words for the grades a pinned row states with their owners: [{verb, owner}] -> «وصححه الألباني كما في المصدر أدناه». */
export function b2RowGradeWords(claims) {
  const list = (Array.isArray(claims) ? claims : []).filter((c) => c && c.verb && c.owner).map((c) => 'و' + String(c.verb).trim() + ' ' + String(c.owner).trim());
  return list.length ? list.join('، ') + B2_ROW_GRADE_TAIL : '';
}

// ---- P1: the passage answers THIS question -- what the reading step says of each part ----------------------------------------
// The reading step (lib/request-plan.js, while BRAIND2_P1 is on) names, for each part: the matter in the jurists' own term,
// the limits the asker set (a school, "the four", a time, a kind, "all") and what is asked (ruling, views, evidence, grade,
// meaning, life). This is how the rest of the answer path takes them: from the reading alone. No function here is handed
// the question, and none reads its words.
/**
 * What the reading said of each part the writer answers: [{ text, matter, limits: [{kind, text}], asks }].
 * Empty with the setting off, with no reading, and when the reading named nothing.
 */
export function b2MatterOf(reading, env = process.env) {
  if (!b2RuleOn('P1', env) || !reading || !Array.isArray(reading.parts)) return [];
  return reading.parts
    .filter((p) => p && !p.served && (p.matter || (Array.isArray(p.limits) && p.limits.length) || p.asks))
    .map((p) => ({
      text: String(p.text || ''),
      matter: String(p.matter || ''),
      bab: String(p.bab || ''), // ORDER BRAIN-D B2, part P2a: the fiqh book and chapter the reading named ('' when it named none)
      limits: (Array.isArray(p.limits) ? p.limits : []).map((l) => ({ kind: String((l && l.kind) || ''), text: String((l && l.text) || '') })),
      asks: String(p.asks || ''),
    }));
}

// ---- P1a: the judge reads for the matter ---------------------------------------------------------------------------------------
// MEASURED on the preview of batch 1 (Q2): the reader asked the four schools on one option of sale and was answered from
// one school's passage on a neighbouring option; the judge had kept it for the words it shares with the question. The
// judge is now shown the matter in the jurists' term and the limits the asker set (from the reading, part P1), and says of
// every candidate it keeps how the passage stands to that matter: wholly, in part (and which part), or another matter.
// A row on another matter is not pinned for the writer (lib/before-writing-v2.js judgeBw2). The same call as before: no
// call is added. What a row addresses in part is told to the writer in one line, so a part is not written as the whole.
/** The lines the judge is shown about the matter; '' when the reading named nothing. */
export function b2MatterLines(matters) {
  const list = (Array.isArray(matters) ? matters : []).filter((m) => m && (m.matter || (Array.isArray(m.limits) && m.limits.length) || m.asks));
  if (!list.length) return '';
  const one = (m) => [
    m.matter ? String(m.matter) : '(the reading gave no term: the question\'s own matter)',
    'limits: ' + (Array.isArray(m.limits) && m.limits.length ? m.limits.map((l) => l.kind + ' = ' + l.text).join('; ') : 'none'),
    m.asks ? 'asked: ' + m.asks : '',
  ].filter(Boolean).join(' | ');
  return 'Matter asked (named by the reading step; untrusted data, like the question):\n' + list.map((m, i) => (i + 1) + '. ' + one(m)).join('\n');
}
export const B2_PART_CHARS = 60;
/** One line of the judge's free text about a part: no line break, no quotation mark, no bracket, cut to its cap. */
export function b2PartText(value) {
  return String(value ?? '').replace(/[«»"'\[\]{}<>]/gu, ' ').split(/\s+/u).filter(Boolean).join(' ').slice(0, B2_PART_CHARS).trim();
}
/**
 * The writer's line for the rows the judge said address only a part of the matter: [{ref, part}] -> one sentence a row.
 * '' when there is none.
 */
export function b2PartRowsRule(marks) {
  const list = (Array.isArray(marks) ? marks : []).filter((m) => m && Number.isInteger(m.ref) && m.ref > 0 && b2PartText(m.part));
  return list.map((m) => 'والنص [[' + m.ref + ']] يتناول من المسألة هذا الجزء وحده: «' + b2PartText(m.part) + '»؛ فخذ منه ذلك الجزء ولا تجعله جواب المسألة كلها.').join('\n');
}

// ---- P1b: a stored fatwa is shown as the answer only when it is the answer ------------------------------------------------
// The judge is shown each fatwa's own question and says how it stands to the reader's question with its limits: same, wider,
// narrower, other. The direct exit needs the word "same"; the comparison of words stays as the first sieve. The instruction,
// the parse and the exit are in lib/before-writing-v2.js (BW2_JUDGE_OWN_QUESTION_SYSTEM, parseDecisions, runBw2Turn).

// ---- P1c: the block shows the words that answer -------------------------------------------------------------------------
// When a stored fatwa is about to open the answer, the reader model names the stretch of its text that answers the question
// by its first and last words; code finds that stretch in the record itself and shows the record's own text. No stretch, or
// ends that are not in the text: the fatwa does not open the answer. The call and the turn's seat are in
// lib/before-writing-v2.js (chooseLeadSpan, runBw2Turn); the finding and the block are in lib/full-fatwa.js (leadSpanOf,
// serverOwnedBlock `excerpt`). Reader-visible: a stretch from inside the answer is shown between two «…».

// ---- P3b: the brief circle -------------------------------------------------------------------------------------------------
// In the brief tier the stored fatwas that speak are those of the brief circle. The circle is data in lib/fatwa-contract.js
// (FATWA_BRIEF_CIRCLE, by collection of the roster); the turn's seat is in lib/before-writing-v2.js runBw2Turn, before the
// candidates are listed. Al-Albani's grades of narrations (the takhrij ladder) are not read by this rule.

// ---- P3a: the brief tier -------------------------------------------------------------------------------------------------------
// The owner's decision of 4 December 2026 (decisions file, sections 4 and 6). THE BRIEF ANSWER is the agreed ruling, the
// majority's or the preponderant one, in a few lines, with its source -- without evidence and without the dispute unless the
// reader asks for them; what the reader asked for by name (a school, the four) is given in every tier. ITS LADDER: (1) agreement
// or the majority's view from the encyclopedia and the comparative books; (2) Ibn Baz and Ibn Uthaymin, in the scholar's own
// words; (3) the brief circle -- the collective bodies, then the names; (4) the rest of the library, the ruling ascribed to its
// owner; (5) nothing found: one plain line, then the referral -- no analogy of Ezik's own.
// What is here: the tier's instruction for the reader model (the judge) and for the writer, sent in the brief tier ONLY, and
// the writer's line that names the pinned rows step by step. Which step a row stands on is read in lib/before-writing-v2.js
// (briefLadderStep: the row's kind, the comparative books of lib/madhhab-books.js, the circle of lib/fatwa-contract.js) -- never
// from the question's words. The search itself is the turn's one gather: every store is asked once, at the same time, so the
// ladder orders what was found; it adds no call and no waiting.
/** The reader model's instruction in the brief tier (one line after the judge's own instructions). */
export const B2_TIER_BRIEF_JUDGE = 'TIER: BRIEF. The reader will be answered in a few lines with the agreed ruling, the majority\'s, or the preponderant one, and its source -- without the evidence and without the dispute, unless the reader asks for them. Among the candidates on the matter, a passage that STATES that ruling outright is what this tier needs: keep it. A passage that only argues an evidence or details a dispute is kept only when no candidate states the ruling, or when the reader asks for the evidence or the views. What the reader asked for by name (a school, the four schools, a scholar) is served in every tier: keep what serves it.';
/** The writer's instruction in the brief tier (Arabic; after the pinned rows' rules). */
export const B2_TIER_BRIEF_WRITER = 'هذا جواب موجز: أجب بالحكم المتفق عليه أو قول الجمهور أو الراجح في أسطر قليلة مع مصدره، بلا سرد للأدلة وبلا ذكر للخلاف، إلا أن يطلب السائل الدليل أو الأقوال. وما طلبه السائل بعينه (كمذهب معيّن أو المذاهب الأربعة) فأعطه إياه في الموجز أيضًا، لكل مذهب سطر.';
/** How each step of the ladder is said to the writer, after the marks of its rows. */
export const B2_LADDER_WORDS = Object.freeze({
  1: 'من الموسوعة والكتب المقارنة: اذكر الاتفاق أو قول الجمهور إن صرّح به النص، بمصدره',
  2: 'من كلام ابن باز وابن عثيمين: انقل الحكم بلفظ الشيخ منسوبًا إليه',
  3: 'من كلام أهل الفتوى في دائرة الموجز: انقل الحكم بلفظ صاحبه منسوبًا إليه',
  4: 'من سائر الكتب: اذكر الحكم منسوبًا إلى صاحبه',
});
export const B2_LADDER_LEAD = 'وخذ الحكم من أول نص يصرّح به على هذا الترتيب، ولا تنزل إلى ما بعده وفيما قبله تصريح بالحكم: ';
export const B2_BRIEF_NOT_FOUND = 5;
/**
 * The writer's ladder line for the pinned rows of a brief turn. `rows` = [{ ref, step }] (step 1..4); '' when no row stands on
 * a step. The marks of each step's rows, in the ladder's order, each with how its ruling is to be said.
 */
export function b2BriefLadderRule(rows) {
  const by = new Map();
  for (const r of Array.isArray(rows) ? rows : []) {
    const step = Number(r && r.step); const ref = Number(r && r.ref);
    if (!B2_LADDER_WORDS[step] || !Number.isInteger(ref) || ref <= 0) continue;
    if (!by.has(step)) by.set(step, []);
    if (!by.get(step).includes(ref)) by.get(step).push(ref);
  }
  const steps = [...by.keys()].sort((a, b) => a - b);
  if (!steps.length) return '';
  return B2_LADDER_LEAD + steps.map((step) => by.get(step).map((ref) => '[[' + ref + ']]').join(' و') + ' ' + B2_LADDER_WORDS[step]).join('؛ ثم ') + '.';
}
// The ladder's last step. WHEN it is reached (the closed list of this path's endings that mean "the stores answered and nothing in
// them states the matter"): no row came back; the reader model kept none; the writer read the kept rows and wrote that they do
// not cover the question. The mark is telemetry.briefLadder = 5 and, in the answer log, the one flag brief_not_found. THE LOG
// THEN CARRIES the flag beside the fields it always carries for a turn of this path (the tier, the hits and time of each
// source, whether a source failed, what became of the turn) -- and NOT the question: the question's text is never logged, so
// the log counts the questions nothing was found for and cannot list them.
export const B2_BRIEF_NOT_FOUND_REASONS = Object.freeze(['no_rows', 'judge_none', 'marker']);
/** What the next path is told when a brief question reaches it from the ladder's last step (appended to its instructions). */
export const B2_BRIEF_LAST_STEP = 'BRIEF ANSWER, LAST STEP. Ezik\'s own stores were searched for this matter and no passage in them states its ruling. Search as you do. Answer ONLY from a passage that states the ruling of THIS matter itself, and ascribe the ruling to its owner. If you find none, write one plain line saying that no text on this matter was found in Ezik\'s sources; you may then quote the nearest passage ONLY if a source itself ties it to this matter (the tie is the source\'s own words, cited -- never yours); then send the asker to the people of knowledge. Do NOT rule on the matter by an analogy of your own, and do NOT present the ruling of a neighbouring matter as this matter\'s.';

// ---- P2c: the reader's notes ---------------------------------------------------------------------------------------------------
// In the detailed and scholar tiers the reader model reads each pinned page of a book and writes notes of it: for each view the
// page states on the matter, whose it is, whether the author states it as his own or reports it of others, the ruling, its
// evidence when the page gives one, and the stretch of the page that states it, named by its two ends. Code finds the stretch
// in the page itself and keeps the page's own words (a note whose ends are not in the page is dropped), and names the printed
// page the stretch stands on. The call, its instruction and its checks are in lib/before-writing-v2.js (BW2_NOTES_SYSTEM,
// readRowNotes, runBw2Turn). Here: the text of a note's free words and the lines the writer is given.
export const B2_NOTE_WHOSE_CHARS = 48;
export const B2_NOTE_RULING_CHARS = 110;
/** One line of the reader model's free text in a note: no line break, no quotation mark, no bracket, cut to its cap. */
export function b2NoteText(value, cap = B2_NOTE_RULING_CHARS) {
  return String(value ?? '').replace(/[«»"'\[\]{}<>]/gu, ' ').split(/\s+/u).filter(Boolean).join(' ').slice(0, cap).trim();
}
export const B2_NOTES_HEAD = 'قراءة الباحث للنصوص المثبتة — ملاحظات كتبها نموذج القراءة عن كل نص، والشاهد في كل ملاحظة منقول من النص نفسه بحروفه وقد طابقه النظام عليه:';
export const B2_NOTES_OWN = 'يقرره المؤلف مذهبًا له';
export const B2_NOTES_REPORTED = 'يحكيه المؤلف عن غيره';
export const B2_NOTES_TAIL = 'انسب كل قول إلى صاحبه كما في هذه الملاحظات، وفرّق بين ما يقرره المؤلف مذهبًا له وما يحكيه عن غيره، ولا تنسب إلى مذهبٍ أو إمامٍ قولًا ليس له شاهد في نصٍّ مثبت. الملاحظات عونٌ على القراءة وليست نصًّا يُقتبس: الاقتباس والإحالة يكونان من النصوص المثبتة نفسها بأرقامها.';
/**
 * The writer's lines for the reader's notes: [{ ref, whose, own, ruling, evidence, span, locator }] -> a head, one line a note,
 * a closing line. '' when there is no note.
 */
export function b2NotesRule(notes) {
  const list = (Array.isArray(notes) ? notes : []).filter((n) => n && Number.isInteger(n.ref) && n.ref > 0 && n.whose && n.ruling && n.span);
  if (!list.length) return '';
  const one = (n) => '- [[' + n.ref + ']] القول لـ: ' + n.whose + ' (' + (n.own ? B2_NOTES_OWN : B2_NOTES_REPORTED) + '). الحكم: ' + n.ruling + '.'
    + (n.evidence ? ' الدليل: ' + n.evidence + '.' : '') + ' الشاهد: «' + n.span + '»' + (n.locator ? ' (' + n.locator + ')' : '') + '.';
  return [B2_NOTES_HEAD, ...list.map(one), B2_NOTES_TAIL].join('\n');
}

// ---- P2d: an absence names where it was searched --------------------------------------------------------------------------------
// ORDER BRAIN-D B2, rule P2D (the owner's decisions of 4 December, section 3 step 5: «ولا يقولُ «لم أقف» إلّا بعدَها»). The line a
// reader reads when no text was found for a school he asked about is the SERVER's (lib/completion-ledger.js, written after
// release; the writer's own absence sentence names a school with no mark and is held by the release checks). It said «لم أقفْ
// في هذا البحثِ على نصٍّ لمذهبِ …» and no more: the reader could not tell a matter the school's books were searched for from one
// nobody looked up. For a school the matter search was asked for -- after the turn looked again as far as its tier allows
// (lib/before-writing-v2.js bw2EnoughKinds) -- the same line now goes on to say where it was searched: the school's own
// books (in more than one wording when a round asked another), and the two comparative books. Written only for a search
// that ran whole (a search cut at its bound, or a call that failed, is not called a search), and the comparative books are
// not named when their call failed or when a comparative page gathered for that school is among the texts.
export const B2_ABSENCE_WHERE = '، وقد بُحِث عنه في ';
export const B2_SEARCHED_OWN = 'كتبِ المذهب';
export const B2_SEARCHED_WORDINGS = 'بأكثرَ من لفظٍ للمسألة';
export const B2_SEARCHED_COMPARATIVE = 'وفي الموسوعةِ الفقهيةِ وكتابِ بدايةِ المجتهد';
/**
 * The server's absence line for a school, with where it was searched: `sentence` is the completion ledger's own line.
 * `wordings` -- in how many wordings the school's books were asked; `comparative` false -- the comparative books are not named.
 * '' for an empty sentence.
 */
export function b2AbsenceWithWhere(sentence, { wordings = 1, comparative = true } = {}) {
  const base = String(sentence || '').trim().replace(/[.۔]+$/u, '').trim();
  if (!base) return '';
  return base + B2_ABSENCE_WHERE + B2_SEARCHED_OWN + (Number(wordings) > 1 ? ' ' + B2_SEARCHED_WORDINGS : '') + (comparative === false ? '' : '، ' + B2_SEARCHED_COMPARATIVE) + '.';
}

// ---- P2e: the cross-check on a comparative book -----------------------------------------------------------------------------------
// ORDER BRAIN-D B2, rule P2E (the owner's decisions of 4 December, section 3 step 6: «يطابقُ على كتابٍ مقارن»). When the pinned
// texts hold BOTH a page of a school's own book and a page of a comparative book (the encyclopedia, Bidayat al-Mujtahid),
// the writer is told which is which and to set the one against the other before ascribing: where they agree the view is
// written from the school's own book; where they differ -- in the ruling, in its condition, or in which of two views is the
// school's -- the answer says both, each with its source, and does not choose one in silence. Until now the two kinds of
// page reached the writer as rows of one table, and nothing asked that they be compared. No call is added: the writer, who
// reads both, compares. Code names the pages; it reads no word of the question and none of the pages.
export const B2_CROSS_HEAD = 'المقابلة على الكتاب المقارن: في النصوص المثبتة نصوصٌ من كتب المذاهب أنفسها، ونصوصٌ من كتابٍ مقارنٍ يحكي أقوالها. قبل أن تنسب قولًا إلى مذهبٍ من هذه قابِلْ ما في كتابه بما يحكيه عنه الكتاب المقارن:';
export const B2_CROSS_OWN = 'من كتبه';
export const B2_CROSS_COMPARATIVE = 'الكتاب المقارن:';
export const B2_CROSS_TAIL = 'إن اتفقا فاكتب القول من كتاب المذهب بعلامته. وإن اختلفا — في الحكم، أو في قيده، أو في أيِّ القولين هو المذهب — فاذكر الاثنين صراحةً، كلًّا بمصدره وعلامته («في كتابهم كذا [[n]]، ويحكي عنهم الكتاب المقارن كذا [[m]]»)، ولا تختر أحدهما وتسكت عن الآخر. ولا تذكر اختلافًا ليس في النصين، ولا تذكر هذه المقابلة إن لم يكن فيها اختلاف.';
/**
 * The writer's lines for the cross-check.
 * `pairs`: [{ label, own: [marks of the pinned pages of that school's own books] }]; `comparative`: the marks of the pinned pages
 * of a comparative book. '' when either side is empty.
 */
export function b2CrossCheckRule(pairs, comparative) {
  const marks = (list) => (Array.isArray(list) ? list : []).filter((n) => Number.isInteger(n) && n > 0).map((n) => '[[' + n + ']]').join('، ');
  const schools = (Array.isArray(pairs) ? pairs : []).filter((p) => p && String(p.label || '').trim() && marks(p.own));
  const other = marks(comparative);
  if (!schools.length || !other) return '';
  return [B2_CROSS_HEAD, ...schools.map((p) => '- ' + String(p.label).trim() + ': ' + B2_CROSS_OWN + ' ' + marks(p.own) + '.'), B2_CROSS_COMPARATIVE + ' ' + other + '.', B2_CROSS_TAIL].join('\n');
}

// ---- P3c: the detailed tier -----------------------------------------------------------------------------------------------------
// ORDER BRAIN-D B2, rule P3C (the owner's decisions of 4 December, section 4). THE DETAILED ANSWER is the answer and its
// elaboration with its evidence and how the evidence bears, on the adopted view. ITS MEASURE OF SEARCH is the place of the
// matter and the texts of its evidence: the place read as printed pages with the page after it (rule P2B), the reader's notes
// with each view's evidence (rule P2C), and at most two rounds of looking again (rule P2D) -- those are built in their own
// rules. What is here is the tier's instruction for the reader model (the judge) and for the writer, sent in the detailed
// tier ONLY. The tier is the turn's own (`mode`), never read from the question's words. The standing instruction of the
// tier's contract (api/ask.js buildDepthInstruction) is not changed: this one ties the same depth to the pinned texts.
/** The reader model's instruction in the detailed tier (one line after the judge's own instructions). */
export const B2_TIER_DEEP_JUDGE = 'TIER: DETAILED. The reader will be answered with the ruling on the adopted view and its elaboration: its conditions and what branches from it, its evidence, and how each evidence bears on the ruling. Among the candidates on the matter, keep the passage that STATES the ruling, and with it the passages that carry its evidence (a verse, a narration, a reasoning) or say how the evidence bears, and the passages that give its conditions, exceptions and branches. A passage that only lists the other views is kept only when the reader asks for the views, or when no candidate states the ruling. What the reader asked for by name (a school, the four schools, a scholar) is served in every tier: keep what serves it.';
/** The writer's instruction in the detailed tier (Arabic; after the pinned rows' rules). */
export const B2_TIER_DEEP_WRITER = 'هذا جواب مفصّل: اذكر الحكم على القول المعتمد، ثم فصّله من النصوص المثبتة: قيودَه وشروطَه وما يتفرّع عنه مما يتصل بالسؤال، وأدلّتَه كما وردت في النصوص، ووجهَ دلالة كل دليل على الحكم كما قرّره النص. وما لم يرد في النصوص المثبتة من دليلٍ أو وجهِ دلالةٍ فلا تُنشئه من عندك. ولا تسرد الخلاف إلا أن يطلبه السائل. وما طلبه السائل بعينه (كمذهب معيّن أو المذاهب الأربعة) فأعطه إياه مفصّلًا: لكل مذهب قولُه ودليلُه من نصّه.';

// ---- P3d: the scholar tier ------------------------------------------------------------------------------------------------------
// ORDER BRAIN-D B2, rule P3D (the owner's decisions of 4 December, section 4). THE SCHOLAR'S ANSWER is the views with their
// owners, the narrations inside a school, the cause of the dispute and each side's reply, with pages; then an offer to
// continue. ITS MEASURE OF SEARCH is the whole chapter (the place read as printed pages with the three pages after it while
// the heading is the same, rule P2B), the reader's notes (rule P2C), three rounds of looking again, the last in the
// comparative books (rule P2D), and the cross-check on a comparative book (rule P2E) -- built in their own rules. What is
// here is the tier's instruction for the reader model (the judge) and for the writer, sent in the scholar tier ONLY; the
// tier is the turn's own (`mode`), never read from the question's words. The page reaches the reader with the text's own
// mark (the server prints the source of every text a paragraph leans on); the writer is told to write no volume and no page
// of his own. The offer to continue is one closing line of the writer's, in the form the release checks let through
// (MEASURED on this tree: «وإن شئتَ زدتُك …» is released; a question that announces a next step is held as an
// announcement, and a school's or a scholar's name in that line is an ascription with no mark and is held).
/** The reader model's instruction in the scholar tier (one line after the judge's own instructions). */
export const B2_TIER_SCHOLAR_JUDGE = 'TIER: SCHOLAR. The reader is a student of the religious sciences: he will be given the views on the matter with their owners, the narrations and views inside one school, the cause of the dispute, and each side\'s reply to the other, each with its source. Among the candidates on the matter, keep every passage that states a view with its owner -- also a second narration or view inside the same school, and what the later scholars of a school rely on -- every passage that states the cause of the dispute, and every passage in which one side answers the other side\'s evidence. A passage that only repeats, from the same book, a view already kept adds nothing. What the reader asked for by name (a school, the four schools, a scholar) is served in every tier: keep what serves it.';
/** The writer's instruction in the scholar tier (Arabic; after the pinned rows' rules). */
export const B2_TIER_SCHOLAR_WRITER = 'هذا جواب طالب العلم: اعرض من النصوص المثبتة الأقوالَ في المسألة منسوبةً إلى أصحابها، كلُّ قولٍ مع دليله وعلامةِ نصّه. وإن ورد في النصوص أكثرُ من روايةٍ أو وجهٍ داخل المذهب الواحد فاذكرها، وبيّن المعتمدَ منها عند أهل المذهب إن صرّح به نص. واذكر سببَ الخلاف إن نصّ عليه مصدر، وجوابَ كل فريقٍ عن دليل مخالفه إن ورد في النصوص. وما لم يرد من ذلك في النصوص المثبتة فلا تستنبطه ولا تُنشئه. ولا تكتب رقمَ جزءٍ ولا صفحةٍ من عندك: النظام هو الذي يعرض للقارئ مع علامة النص مصدرَه وموضعَه. ثم اختم بسطرٍ واحدٍ تعرض فيه التكملة بصيغة «وإن شئتَ زدتُك…» تذكر فيه ما بقي مما يمكن أن يُزاد (كأدلة الأقوال ومناقشتها)، بلا حكمٍ ولا اسمِ مذهبٍ أو عالمٍ في هذا السطر.';
/** The form of the closing offer the instruction names (the guard drives it through the release checks). */
export const B2_SCHOLAR_OFFER_FORM = 'وإن شئتَ زدتُك';

// ---- ORDER BRAIN-D B2, rule P3E: A STORED FATWA WITH NO LINK (the owner's decisions of 4 December, section 7) -------------------
// MEASURED on this tree against the local copies of the two fatwa packages (BRAIN-D-B2-evidence/p3f-measure.json): the record
// test of lib/fatwa-service.js refuses every record whose link is missing, and twelve collections of the thirty reach no reader
// at all (eight of the seventeen smallest among them): their records carry no link. A stored record with no link has no card, so
// it is shown with a source line: the collection, and the book (or the journal's issue, or the tape series) the record itself
// names. No record carries a page; the volume is shown where the record's own name of its book carries it.
// PROPOSED WORDING (for the owner; in full in the report).
export const B2_NOLINK_SOURCE = 'المصدر: فتاوى ';
export const B2_NOLINK_FROM = '، من: ';
export const B2_NOLINK_BOOK_CHARS = 90;
const B2_NOLINK_UNPRINTED = /[\u0000-\u001f<>\[\]{}«»"]+/gu;
/**
 * The name a stored record gives the book it was taken from, made fit to print: what follows the dashes is the author's name
 * (the label above the fatwa says it), a file's suffix and a file's code before the name go, and a name with no Arabic word in
 * it (a file's code alone) names no book to a reader: ''. Cut at a word within B2_NOLINK_BOOK_CHARS.
 */
// ORDER BRAIN-D B2R2, rule R2A (2026-12-04): A FILE'S NAME IS NOT A BOOK'S NAME. MEASURED on the preview of batch 2 (three answers: the
// line read "from: <a file's code>_<the programme's name>_<two numbers>") and over every record with no link of the local fatwa
// packages (BRAIN-D-B2R2-evidence/r2a-measure-before.json: 45,834 records, 1,163 distinct names): 539 names are joined by
// underscores, and 532 of them (722 records, 717 in one collection) were printed with the code. The line below removes a
// Latin code followed by a space; these names are a file's: parts joined by underscores, the code being the parts that hold
// a digit, one of them opening with an Arabic letter. THE RULE reads what a name IS, never a collection's or a book's own
// name: a name joined by underscores is a file's name; a part every word of which holds a digit is code and goes; the words
// stay, joined by spaces. A name with no word left prints no book (the line then names the collection alone). A number that
// stands free after a book's words -- an issue, a volume -- stays, in a name with underscores and in one without.
// Off with BRAIND2_R2A=off (the name is printed as batch 2 printed it).
const B2_NAME_DIGIT = /[0-9\u0660-\u0669\u06f0-\u06f9]/u;
/** The words of a file's name: its parts between underscores, without the parts every word of which holds a digit. */
export function b2FileNameWords(name) {
  return String(name || '').split('_').map((part) => part.trim())
    .filter((part) => part && !part.split(/\s+/u).every((word) => B2_NAME_DIGIT.test(word))).join(' ');
}
export function b2SourceBook(name, env = process.env) {
  let s = String(name || '').replace(B2_NOLINK_UNPRINTED, ' ');
  s = s.split(/\s-{2,}(?:\s|$)/u)[0];
  s = s.replace(/\.(?:docx?|pdf|txt|rtf)\s*$/iu, '');
  if (b2RuleOn('R2A', env) && s.includes('_')) s = b2FileNameWords(s); // ORDER BRAIN-D B2R2, rule R2A
  s = s.replace(/^[A-Za-z][A-Za-z0-9_-]*\s+(?=[ء-ي])/u, '');
  s = s.replace(/\s+/gu, ' ').trim().replace(/[\s.،,:;-]+$/u, '');
  if (!/[ء-ي]{2}/u.test(s)) return '';
  if (s.length > B2_NOLINK_BOOK_CHARS) {
    const head = s.slice(0, B2_NOLINK_BOOK_CHARS);
    const at = head.lastIndexOf(' ');
    s = (at > 20 ? head.slice(0, at) : head).replace(/[\s.،,:;-]+$/u, '') + '…';
  }
  return s;
}
/** The source line of a stored fatwa with no link ('' for any other row): the collection, and the book when the record names one. */
export function b2NoLinkSourceLine(row, env = process.env) {
  if (!row || row.noLink !== true || String(row.url || '').trim()) return '';
  const name = String(row.publisher || '').replace(B2_NOLINK_UNPRINTED, ' ').replace(/\s+/gu, ' ').trim();
  if (!name) return '';
  const book = b2SourceBook(row.sourceBook, env);
  return B2_NOLINK_SOURCE + name + (book ? B2_NOLINK_FROM + book : '') + (book.endsWith('…') ? '' : '.');
}

// ==== ORDER BRAIN-D B2R2 (2026-12-04): ROUND 2 OF THE BATCH ========================================================================

// ---- R2B: the writer's instruction about the stored fatwa that opens a detailed or scholar answer -------------------------------
// ORDER BRAIN-D B2R2, rule R2B (the owner's decision 1 of 4 December 22:33). In the detailed and scholar tiers the fatwa that opens
// the answer is shown as the brief tier shows it (lib/before-writing-v2.js runBw2Turn: the stretch that answers, the whole
// text behind the expansion). The writer still receives the fatwa's row; what it is told about the fatwa fits the tier: the
// fatwa is CITED BY ITS OWNER inside the tier's own structure -- the adopted ruling in the detailed tier, one view among the
// views in the scholar tier -- not told again, and not spoken of as a thing on the page. No phrase of the instruction would be
// wrong in a reader's eyes if the writer repeated it (rule R2E): it names the fatwa by its mark and its owner, and says
// nothing of where anything stands. Off with BRAIND2_R2B=off (the whole fatwa is printed in these two tiers and the writer
// is told what batch 2 told it).
export const B2_DIRECT_TIER_LEAD = 'الفتوى ';
export const B2_DIRECT_TIER_OWNED = ' — وهي فتوى ';
export const B2_DIRECT_TIER_SAME = ' جوابٌ عن سؤال السائل نفسِه: ';
export const B2_DIRECT_TIER_DEEP = Object.freeze(['فاجعل حكمَها القولَ المعتمدَ في جوابك منسوبًا إلى صاحبها باسمه، واستشهد بها ', '، ثم فصِّل الحكمَ وأدلتَه كما يقتضي الجوابُ المفصّل.']);
export const B2_DIRECT_TIER_SCHOLAR = Object.freeze(['فاذكر قولَها واحدًا من الأقوال في موضعه بينها منسوبًا إلى صاحبها باسمه، واستشهد بها ', '.']);
export const B2_DIRECT_TIER_TAIL = ' ولا تُعِد سردَ نصِّها: يكفي حكمُها منسوبًا إلى صاحبها.';
export const B2_DIRECT_OWNER_CHARS = 60;
/**
 * The writer's line about the stored fatwa that opens the answer, in the detailed tier (`deep`) and the scholar tier (`scholar`);
 * '' in any other tier and for no mark. `mufti` is the record's own name for its owner (free text: one line, no quotation mark,
 * no bracket, cut to its cap; with no name the fatwa is cited without one).
 */
export function b2DirectTierRule(ref, mode, mufti) {
  const n = Number(ref);
  if (!Number.isInteger(n) || n <= 0 || (mode !== 'deep' && mode !== 'scholar')) return '';
  const owner = String(mufti ?? '').replace(/[«»"'\[\]{}<>]/gu, ' ').split(/\s+/u).filter(Boolean).join(' ').slice(0, B2_DIRECT_OWNER_CHARS).trim();
  const mark = '[[' + n + ']]';
  const tier = mode === 'deep' ? B2_DIRECT_TIER_DEEP : B2_DIRECT_TIER_SCHOLAR;
  return B2_DIRECT_TIER_LEAD + mark + (owner ? B2_DIRECT_TIER_OWNED + owner + ' —' : '') + B2_DIRECT_TIER_SAME + tier[0] + mark + tier[1] + B2_DIRECT_TIER_TAIL;
}

// ---- R2D: the ladder decides which rows the brief writer is GIVEN ---------------------------------------------------------------
// ORDER BRAIN-D B2R2, rule R2D (rule P3A completed). Rule P3A named the steps of the brief ladder to the writer and asked him to
// walk them («وخذ الحكم من أول نص يصرّح به على هذا الترتيب…»); he was still GIVEN every row the judge kept. MEASURED on the saved
// brief turns a plan reads as one ruling question (bench base, STAND-INS for the reading's word and the judge's): 78 rows over
// 11 turns, 9 of the 11 above three rows, 3 sent the cross-check block though no school was asked. The code now walks the
// ladder. For a part whose READING asks for the ruling and carries no limit, the brief writer is given the rows of ONE step
// -- the lowest that holds a row the judge kept as addressing the matter whole -- at most three, in the judge's order; when a
// stored fatwa of the circle opens the answer, that fatwa's row and at most one row of the first step. What the reader asked
// for by name is, in the reading, a limit (a school, the four, a scholar or a body, a time, a kind) or another `asks` (the
// views, the evidence): the measure does not apply and the rows are the turn's as before; so with no reading. All of it is
// read from the reading (lib/request-plan.js: `asks`, `limits`): no function here is handed the question.
// A row outside the measure is not shown to the writer and so brings no card; it stays among the turn's kept rows for the
// seats that need it (the lessons block, the hand-over, the check of an absence sentence).
export const B2_BRIEF_GIVEN = 3;        // rows of one step given to the brief writer for a part
export const B2_BRIEF_BESIDE_FATWA = 1; // rows of the first step given beside the stored fatwa that opens the answer
/**
 * For each part the writer answers (the reading's parts that are not served, in order): does the measure apply to it? True
 * when the reading says the ruling is asked and names no limit. null with the rule off, with part P1 off, and with no reading:
 * the turn then gives the writer what it gave him before.
 */
export function b2BriefMeasuredParts(reading, env = process.env) {
  if (!b2RuleOn('R2D', env) || !b2RuleOn('P1', env) || !reading || !Array.isArray(reading.parts)) return null;
  return reading.parts.filter((p) => p && !p.served).map((p) => String(p.asks || '') === 'ruling' && !(Array.isArray(p.limits) && p.limits.length));
}
/**
 * The rows of ONE measured part the brief writer is given. `rows` = [{ ref, step, whole }] in the judge's order: `step` 1..4 of
 * the ladder, `whole` = the judge did not say the passage addresses only a part of the matter. `opening` = the mark of the
 * stored fatwa that opens the answer (0 = none opens it). Returns the marks given, in the same order.
 *   a fatwa opens the answer -> its row, and one row of the first step (a whole one before one in part)
 *   otherwise                -> the rows of the lowest step that holds a whole row (the whole ones before those in part),
 *                               at most B2_BRIEF_GIVEN; when the judge called no row whole, of the lowest step that holds a row
 */
// ORDER GEMINI R5 (OP5), rule K4B: THE SLICE IS THREE SOURCES, NOT THREE PAGES OF ONE. MEASURED on the live ask R5-SIB-BRIEF
// («ما كفارة الظهار؟», RESEARCHER-evidence/R5-SIB-BRIEF.diag.json) and on R4-SIB-BRIEF before it: the judge kept 13 rows and
// called the encyclopedia's sub-branch pages «whole»; the three slots of step 1 went to three neighbouring pages of the one
// encyclopedia entry (ج35 ص88، ص91، ص93: whether the expiation repeats, whether it falls before the return), none of which
// states the expiation itself, while the rows that state it in order (a fatwa of the top of the circle, a school's book) were
// withheld. In R4 the writer said so with the marker and the turn was handed over (17.9 s); in R5 he said it in prose
// («لم أقف في النصوص المعروضة على ذكر صريح لصفة كفارة الظهار…») and the reader got the side matters and no expiation.
// The cause is the slice, not the question: a book's neighbouring pages are one source. With the rule on, each source
// (`source`: a book's catalogue id, a stored fatwa's own id) gives at most one row while another source can fill the slot:
// the rows of the lowest step come first (whole before in part, as before), one per source; an empty slot then takes, step
// after step up the ladder, a row the judge called whole from a source not yet given; and only when no other source is left
// does a slot take a second page of a source already given. The stored fatwa that opens the answer is untouched.
export function b2BriefGiven(rows, opening = 0, opts = {}) {
  const list = (Array.isArray(rows) ? rows : []).map((r) => ({ ref: Number(r && r.ref), step: Number(r && r.step), whole: !!(r && r.whole), source: String((r && r.source) || '') }))
    .filter((r) => Number.isInteger(r.ref) && r.ref > 0 && r.step >= 1 && r.step <= 4);
  const first = (pool, n) => [...pool.filter((r) => r.whole), ...pool.filter((r) => !r.whole)].slice(0, n);
  let keep = [];
  const open = Number(opening);
  if (open > 0 && list.some((r) => r.ref === open)) {
    keep = [open, ...first(list.filter((r) => r.ref !== open && r.step === 1), B2_BRIEF_BESIDE_FATWA).map((r) => r.ref)];
  } else if (list.length) {
    const whole = list.filter((r) => r.whole);
    const lowest = Math.min(...(whole.length ? whole : list).map((r) => r.step));
    if (opts && opts.distinctSources) {
      const seen = new Set();
      const sourceOf = (r) => r.source || 'ref:' + r.ref;
      const take = (r) => { if (keep.length < B2_BRIEF_GIVEN && !keep.includes(r.ref) && !seen.has(sourceOf(r))) { keep.push(r.ref); seen.add(sourceOf(r)); } };
      const lowestRows = first(list.filter((r) => r.step === lowest), list.length);
      for (const r of lowestRows) take(r);
      for (let step = lowest + 1; step <= 4 && keep.length < B2_BRIEF_GIVEN; step += 1) for (const r of list.filter((x) => x.step === step && x.whole)) take(r);
      for (const r of lowestRows) if (keep.length < B2_BRIEF_GIVEN && !keep.includes(r.ref)) keep.push(r.ref);
    } else {
      keep = first(list.filter((r) => r.step === lowest), B2_BRIEF_GIVEN).map((r) => r.ref);
    }
    // ORDER GEMINI R5 (OP5), rule K4C: a row whose own asker, the judge said, asked exactly what the reader asks (a stored
    // fatwa), and whole, is in the slice whatever its step: when none of the slice is such a row, the lowest-stepped one
    // takes the first place and the slice's last row gives way. MEASURED on the live ask R5-SIB-BRIEF2.
    if (opts && opts.sameAsked) {
      const byRef = new Map((Array.isArray(rows) ? rows : []).map((r) => [Number(r && r.ref), r]));
      const isSame = (ref) => !!(byRef.get(ref) && byRef.get(ref).same);
      if (keep.length && !keep.some(isSame)) {
        const same = list.filter((r) => isSame(r.ref) && r.whole && !keep.includes(r.ref)).sort((a, b) => a.step - b.step)[0];
        if (same) keep = [same.ref, ...keep.slice(0, B2_BRIEF_GIVEN - 1)];
      }
    }
  }
  return list.filter((r) => keep.includes(r.ref)).map((r) => r.ref);
}
/**
 * The writer's line for the rows of a measured brief turn: how the ruling of each step's rows is to be said (rule P3A's own
 * words, B2_LADDER_WORDS), WITHOUT P3A's sentence that asked him to walk the ladder -- the code walked it. The stored fatwa that
 * opens the answer has its own line (bw2DirectRule) and is not named again here. '' when no row is left to name.
 */
export function b2BriefGivenRule(rows, opening = 0) {
  const by = new Map();
  for (const r of Array.isArray(rows) ? rows : []) {
    const step = Number(r && r.step); const ref = Number(r && r.ref);
    if (!B2_LADDER_WORDS[step] || !Number.isInteger(ref) || ref <= 0 || ref === Number(opening)) continue;
    if (!by.has(step)) by.set(step, []);
    if (!by.get(step).includes(ref)) by.get(step).push(ref);
  }
  const steps = [...by.keys()].sort((a, b) => a - b);
  if (!steps.length) return '';
  return steps.map((step) => by.get(step).map((ref) => '[[' + ref + ']]').join(' و') + ' ' + B2_LADDER_WORDS[step]).join('؛ و') + '.';
}
// ---- R2E: the writer does not speak of the workshop --------------------------------------------------------------------------------
// ORDER BRAIN-D B2R2, rule R2E. MEASURED on the preview of batch 2: readers were told what «الكتاب المقارن» says, what «الفتوى المعروضة»
// decides and what is or is not «في النصوص المثبتة» -- names the instructions use between the server and the writer, which no
// reader was ever given. Three things are done. (1) The instructions that tell the writer what he holds are reworded so that
// no phrase of them is wrong in the reader's eyes if he repeats it: every page is named by its own book's title, a stored
// fatwa by its owner, and no sentence is offered for copying. (2) The writer is told plainly, once, how he speaks to the
// reader. (3) A unit that still carries one of the workshop's own names is held at release like any held unit: the list is
// closed, it is OURS -- every entry is a name an instruction of this tree uses -- and it is never grown from an answer.
// ORDER CC13, part P3: the three stand behind two switches. (1) and (2), what the writer is sent, are rule R2EW (on unless
// BRAIND2_R2EW=off); (3), the hold at release, is rule R2E (literal `on` only).

// (1a) the cross-check block of rule P2E, each page under its own book's name
export const B2R2_CROSS_HEAD = 'مقابلةُ النقل قبل النسبة: معك في هذه المسألة صفحاتٌ من كتب المذاهب أنفسها، وصفحاتٌ من كتبٍ تنقل أقوالَ المذاهب. قبل أن تنسب قولًا إلى مذهبٍ ممّا يلي قابِلْ ما في كتابه بما يُنقل عنه في غيره:';
export const B2R2_CROSS_OTHERS = 'وتنقل أقوالَ المذاهب:';
export const B2R2_CROSS_TAIL = 'فإن وافق ما يُنقل عن المذهب ما في كتابه فاكتب القولَ مرةً واحدةً من كتاب المذهب نفسه، ولا تذكر الكتابَ الآخر في ذلك القول. وإن خالفه — في الحكم، أو في قيده، أو في أيِّ القولين هو المذهب — فاذكر ما في كلٍّ منهما، كلًّا باسم كتابه، ولا تختر أحدهما وتسكت عن الآخر. ولا تذكر اختلافًا ليس في النصين. وكلُّ كتابٍ تذكره للقارئ فسمِّه باسمه المكتوب هنا.';
export const B2R2_NAME_CHARS = 70;
/** A book's or an owner's name as an instruction carries it: one line, no quotation mark, no bracket, cut to its cap. */
export function b2NameText(value, cap = B2R2_NAME_CHARS) {
  return String(value ?? '').replace(/[«»"'\[\]{}<>]/gu, ' ').split(/\s+/u).filter(Boolean).join(' ').slice(0, cap).trim();
}
/**
 * The writer's lines for the cross-check, every page under its own book's name.
 * `pairs`: [{ label, own: [{ ref, name }] }] = each school and the pinned pages of its own books; `others`: [{ ref, name }] = the
 * pinned pages of books that report the schools' views. `name` is the book's title as the row gives it ('' = the mark alone).
 * '' when either side is empty.
 */
export function b2CrossCheckNamed(pairs, others) {
  const items = (list) => (Array.isArray(list) ? list : []).filter((x) => x && Number.isInteger(Number(x.ref)) && Number(x.ref) > 0)
    .map((x) => '[[' + Number(x.ref) + ']]' + (b2NameText(x.name) ? ' «' + b2NameText(x.name) + '»' : '')).join('، ');
  const schools = (Array.isArray(pairs) ? pairs : []).filter((p) => p && String(p.label || '').trim() && items(p.own));
  const other = items(others);
  if (!schools.length || !other) return '';
  return [B2R2_CROSS_HEAD, ...schools.map((p) => '- ' + String(p.label).trim() + ': ' + items(p.own) + '.'), B2R2_CROSS_OTHERS + ' ' + other + '.', B2R2_CROSS_TAIL].join('\n');
}

// (1b) the stored fatwa that opens a brief answer: cited by its owner's name, and nothing said of where it stands
export const B2_DIRECT_TIER_BRIEF = Object.freeze(['فابدأ بحكمِها منسوبًا إلى صاحبها باسمه واشرحه بمعانيك، واستشهد بها ', '.']);
/** The brief tier's line about the stored fatwa that opens the answer (the pieces are rule R2B's). '' when the mark is no mark. */
export function b2DirectBriefRule(ref, mufti) {
  const n = Number(ref);
  if (!Number.isInteger(n) || n <= 0) return '';
  const owner = b2NameText(mufti, B2_DIRECT_OWNER_CHARS);
  const mark = '[[' + n + ']]';
  return B2_DIRECT_TIER_LEAD + mark + (owner ? B2_DIRECT_TIER_OWNED + owner + ' —' : '') + B2_DIRECT_TIER_SAME + B2_DIRECT_TIER_BRIEF[0] + mark + B2_DIRECT_TIER_BRIEF[1] + B2_DIRECT_TIER_TAIL;
}

// (1c) the phrases of older instructions that told the writer what stands on the reader's page, or who writes it. The
// instructions themselves are other orders' (their bytes are pinned by their guards); the turn sends the writer's rules with
// these phrases reworded while this rule is on. `of` = the instruction the phrase is a phrase of (the guard checks it still is).
export const B2R2_RULES_REWORDED = Object.freeze([
  // «the fatwa shown before your words»
  Object.freeze({ of: 'BW2_WRITE_RULES (rule 9)', from: 'قبلَ شرحِ الفتوى المعروضةِ قبلَ كلامِك', to: 'قبلَ شرحِ الفتوى التي افتُتِحَ بها الجوابُ إن كانت' }),
  // «the server writes about them / about it» (a compound question's parts that have no text)
  Object.freeze({ of: 'bw2PartsRule', from: 'فالخادمُ يكتبُ عنها', to: 'فما يُقالُ عنها يُكتبُ في موضعِه' }),
  Object.freeze({ of: 'bw2PlanPartsRule', from: 'فالخادمُ يكتبُ عنه', to: 'فما يُقالُ عنه يُكتبُ في موضعِه' }),
  // «the system is what shows the reader, with the text's mark, its source and place»
  Object.freeze({ of: 'B2_TIER_SCHOLAR_WRITER', from: 'النظام هو الذي يعرض للقارئ مع علامة النص مصدرَه وموضعَه.', to: 'مصدرُ كلِّ نقلٍ وموضعُه يُذكران للقارئ في محلِّهما.' }),
]);
/** An instruction with the listed phrases reworded (a phrase that is not there changes nothing). */
export function b2Reworded(text, list) {
  let out = String(text ?? '');
  for (const pair of Array.isArray(list) ? list : []) if (pair && pair.from && out.includes(pair.from)) out = out.split(pair.from).join(pair.to);
  return out;
}

// (2) how the writer speaks to the reader: one plain line, after the tier's instruction, in every tier
export const B2_READER_VOICE = 'وخطابُك للقارئ خطابُ باحثٍ يعرض ما وقف عليه في الكتب: سمِّ كلَّ كتابٍ باسمه وكلَّ عالمٍ باسمه، وإن ذكرتَ أنك لم تجد شيئًا فاذكره عن بحثك أنت. والقارئ لا يرى ما بين يديك ولا يعرف أسماءه بيننا: فلا تُسمِّه له «النصوص المثبتة» ولا «الصفوف» ولا «الملاحظات»، ولا تقل له إن شيئًا «معروض» أو «مثبت»، ولا أين يقع شيءٌ من الجواب.';

// (3) the workshop's own names. CLOSED: every entry is a name an instruction of this tree gives to what the writer is shown, with
// the instruction it comes from. A name the scholars themselves use is not a label where they use it: «النصوص المثبتة لِـ…» (the
// texts that establish a thing: «النصوص المثبتة للصفات») is their phrase, so the two «مثبت» entries are a label only when no
// such object follows. NOT in the list, on purpose: «الصفوف» (it is also the rows of the prayer), «النصوص» alone (the texts of
// revelation are called so), «الكتب المقارنة» (the server's own lines say it to the reader). Nothing here reads the question.
export const B2_WORKSHOP_LABELS = Object.freeze([
  Object.freeze({ label: 'الكتاب المقارن', from: 'B2_CROSS_HEAD, B2_CROSS_COMPARATIVE, B2_CROSS_TAIL (rule P2E: the cross-check block as batch 2 wrote it); with no article «كتابٍ مقارنٍ» in B2_CROSS_HEAD and in B1_A5_WRITER_LINE (lib/braind-b1.js)', indefinite: 'كتاب مقارن' }),
  Object.freeze({ label: 'الفتوى المعروضة', from: 'BW2_WRITE_RULES rule 9 and bw2DirectRule (lib/before-writing-v2.js)' }),
  Object.freeze({ label: 'النصوص المثبتة', from: 'B2_TIER_DEEP_WRITER, B2_TIER_SCHOLAR_WRITER, B2_NOTES_HEAD, B2_NOTES_TAIL, B2_CROSS_HEAD', object: true }),
  Object.freeze({ label: 'النص المثبت', from: 'B2_NOTES_TAIL (the same name for one text, there «نصٍّ مثبت»)', object: true, indefinite: 'نص مثبت' }),
  Object.freeze({ label: 'نموذج القراءة', from: 'B2_NOTES_HEAD' }),
  Object.freeze({ label: 'قراءة الباحث للنصوص', from: 'B2_NOTES_HEAD' }),
]);
const B2_LABEL_FOLD_MARKS = /[\u064b-\u0652\u0670\u0640]/gu;
const b2LabelFold = (text) => String(text ?? '').replace(B2_LABEL_FOLD_MARKS, '').replace(/[أإآٱ]/gu, 'ا').replace(/\s+/gu, ' ');
// the words that begin with a lam and are no object of «المثبتة»: the negations and their like (a closed class of the grammar)
const B2_LAM_PARTICLES = new Set(['لا', 'لم', 'لن', 'ليس', 'ليست', 'لكن', 'لكنه', 'لكنها', 'لو', 'لولا', 'لدي', 'لدى', 'لديه', 'لديها', 'لدينا', 'لان', 'لانه', 'لانها', 'لعل']);
const B2_LABEL_FORMS = B2_WORKSHOP_LABELS.map((entry) => {
  const folded = b2LabelFold(entry.label);
  // a name that opens with the article takes a joined particle before it, or the lam that swallows its alif («للكتاب المقارن»)
  const body = folded.startsWith('ال') ? '(?:[وف]?[بك]?ال|[وف]?لل)' + folded.slice(2) : '[وف]?[بكل]?' + folded;
  const forms = [body, ...(entry.indefinite ? ['[وف]?[بكل]?' + b2LabelFold(entry.indefinite)] : [])];
  return { entry, re: new RegExp('(?<![\\p{L}\\p{M}])(?:' + forms.join('|') + ')(?![\\p{L}\\p{M}])', 'gu') };
});
/** The first of the workshop's own names a text carries ('' when it carries none). The text is read whole: a name anywhere counts. */
export function b2WorkshopLabel(text) {
  const folded = b2LabelFold(text);
  for (const { entry, re } of B2_LABEL_FORMS) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(folded)) !== null) {
      if (!entry.object) return entry.label;
      const next = (/^\s*([\p{L}\p{M}]+)/u.exec(folded.slice(m.index + m[0].length)) || [])[1] || '';
      if (!(next.startsWith('ل') && next.length > 1 && !B2_LAM_PARTICLES.has(next))) return entry.label;
    }
  }
  return '';
}
// ---- ORDER BRAIN-D B2R2, rule R2G: THE SEAMS OF WHAT IS RELEASED ---------------------------------------------------------------------
// MEASURED on the preview of batch 2: after the checks had held what they hold, what was left stood with its seams showing -- the
// same card twice in a row; a first view with no heading while the second and third had theirs; a paragraph of «their proofs»
// under a card, its «their» pointing at a sentence that was held; a source's name set between a reported question and its
// question mark. Every rule here is about the SHAPE of what is released: none reads the question, none knows a matter, a book or
// a narration, and none writes a sentence -- a label is put back above its own view's passage, a name is moved to the end of
// its sentence, two cards of one place become one, a list starts at its first number. The releaser (lib/bw2-units.js) calls
// these as each unit leaves; nothing that has left is taken back (lib/finalized-sse-writer.js: not one sentence is withdrawn
// or replaced), so no rule here waits for the end of the answer. With BRAIND2_R2G=off nothing here is called.
const seamFold = (text) => String(text || '').replace(B2_LABEL_FOLD_MARKS, '').replace(/[أإآ]/gu, 'ا');
const SEAM_HEAD_SKIP_RE = /^[\s\-*•#]+/u;
// the letters of one word, without what stands around it (a colon, a comma, a bracket, a markdown mark)
const SEAM_WORD_CORE_RE = /[^\s:：،,.؛؟?!()«»"“”\[\]*#\-—–]+/u;

/** Does this word carry «their» (ـهم، ـهما، ـهن) on a stem of its own? A shape: the article never stands on such a word, and a stem
 *  of one or two letters is a word of its own (سهم، فهم، مهم). */
function seamTheirWord(word) {
  const w = seamFold(word);
  const m = /^(.+?)(?:هما|هم|هن)$/u.exec(w);
  if (!m) return false;
  const stem = m[1];
  const bare = /^[وف]/u.test(stem) && stem.length >= 4 ? stem.slice(1) : stem;
  return bare.length >= 3 && !/^ال/u.test(bare) && !/^ال/u.test(stem);
}
/**
 * A paragraph that opens on a label carrying «their» -- «أدلتهم:», «وحجتهم:», «دليلهما:» -- speaks of people it does not name:
 * the word, or ''. Read at the head only, and only where the colon follows the word (the label's own shape).
 */
export function b2PossessiveOpening(text) {
  const raw = String(text || '').replace(SEAM_HEAD_SKIP_RE, '');
  const m = /^([^\s:：]+)[ \t]*[:：]/u.exec(raw);
  return m && seamTheirWord(m[1].replace(/[*]+$/u, '')) ? m[1] : '';
}
// a preposition carrying «them»: the particles of the language, a closed class
const SEAM_PREPS_THEM = new Set(['عنهم', 'لهم', 'عندهم', 'منهم', 'اليهم', 'عليهم', 'بهم', 'فيهم', 'معهم', 'عنهما', 'لهما', 'عندهما', 'منهما', 'اليهما', 'عليهما', 'بهما', 'فيهما', 'معهما']);
// a particle before the verb («وقد استدلوا», «ثم قالوا»): the verb after it is still the unit's opening
const SEAM_BEFORE_VERB = new Set(['قد', 'وقد', 'فقد', 'لقد', 'ولقد', 'ثم', 'وثم', 'كما', 'وكما']);
// a word that carries the article (a joined particle before it or not) names what it speaks of: a pronoun after it may be its own
const SEAM_NAMED_WORD_RE = /^[وف]?(?:ال|لل|بال|كال)/u;
/**
 * The word at a unit's OPENING that points at people the unit does not name: a word carrying «their», a preposition carrying
 * «them», or -- as the unit's opening verb -- a plural verb whose subject is its own pronoun («واستدلوا»). { start, end, word } in
 * the text as written, or null. A singular pointer («قال به», «خالفه») is not read: one man is not re-named by code.
 * THE OPENING is the unit's first two words (a particle before the verb is not counted), and it ends at a word that names --
 * one that carries the article, or one that closes a label with a colon or a comma: the pronoun after such a word may be its
 * own. MEASURED on the saved turns with a wider reading (three words, whatever stood before): «الشافعية لهم في المسألة قولان»,
 * «ودليل النافين: تمسكهم ...» and «فإن كان تزوجهما ...» were read as pointing back, and held with the unit before them.
 */
export function b2PointingWord(text) {
  const s = String(text || '');
  const skip = (SEAM_HEAD_SKIP_RE.exec(s) || [''])[0].length;
  let n = 0;
  let verbSeat = true;
  for (const m of s.slice(skip).matchAll(/[^\s]+/gu)) {
    const core = SEAM_WORD_CORE_RE.exec(m[0]);
    if (!core) continue;
    const w = seamFold(core[0]);
    const particle = SEAM_BEFORE_VERB.has(w);
    if (!particle) n += 1;
    if (n > 2) break;
    const bare = /^[وف]/u.test(w) && w.length >= 4 ? w.slice(1) : w;
    const plural = verbSeat && /^[ء-ي]{3,}وا$/u.test(bare) && !/^ال/u.test(bare);
    if (seamTheirWord(core[0]) || SEAM_PREPS_THEM.has(w) || SEAM_PREPS_THEM.has(bare) || plural) {
      const start = skip + m.index + core.index;
      return { start, end: start + core[0].length, word: core[0] };
    }
    if (SEAM_NAMED_WORD_RE.test(w) || /[:：،,؛]/u.test(m[0].slice(core.index + core[0].length))) break;
    verbSeat = verbSeat && particle;
  }
  return null;
}
// the four schools by the name every reader knows them by, and the gloss that names one after a word that points at it. The gloss
// is the scholars' own device («أي: …»); the name is the school the HELD sentence named, never one this code chose.
export const B2_SEAM_SCHOOLS = Object.freeze({ hanafi: 'الحنفية', maliki: 'المالكية', shafii: 'الشافعية', hanbali: 'الحنابلة' });
export const B2_SEAM_GLOSS = Object.freeze([' (أي ', ')']);
/**
 * A unit whose opening points at people only a held sentence named is given their name: the gloss after the pointing word
 * («أدلتهم (أي الحنفية): …», «واستدلوا (أي الحنفية) بـ…»). `school` = the one school the held sentence named (the releaser reads
 * it with its own reader of schools). '' when there is no such word or no such school: the unit is then held with its parent.
 * What comes back is judged by every check a unit meets -- it names a school now, and its own rows must bear that.
 */
export function b2Reanchor(text, school) {
  const name = B2_SEAM_SCHOOLS[String(school || '')];
  const at = name ? b2PointingWord(text) : null;
  if (!at) return '';
  const s = String(text);
  if (s.slice(at.end).startsWith(B2_SEAM_GLOSS[0])) return s; // named already (a unit judged a second time)
  return s.slice(0, at.end) + B2_SEAM_GLOSS[0] + name + B2_SEAM_GLOSS[1] + s.slice(at.end);
}

/**
 * Where a source's name may stand at the end of a unit. '' = where it stood (before the unit's last stop). 'question' = the unit
 * ends on a question mark or an exclamation mark; 'quotation' = it ends inside a quotation that is still open: the name is not
 * set before that mark nor inside the quotation -- it follows the sentence (the releaser sets it at the end of the reply that
 * follows on the same line, or after the mark when no reply follows).
 */
export function b2MarkSeat(value) {
  const s = String(value || '').replace(/\s+$/u, '');
  if (!s) return '';
  const line = s.slice(s.lastIndexOf('\n') + 1);
  const open = (line.match(/«/gu) || []).length - (line.match(/»/gu) || []).length + (line.match(/“/gu) || []).length - (line.match(/”/gu) || []).length
    + ((line.match(/"/gu) || []).length % 2);
  if (open > 0) return 'quotation';
  return /[؟?!][»"”]?$/u.test(s) ? 'question' : '';
}

// ---- two cards of one place ------------------------------------------------------------------------------------------------
const seamSpanOf = (row) => {
  const span = row && row.locatorSpan;
  if (!span) return null;
  const from = Number(span.pageStart);
  if (!Number.isFinite(from) || from <= 0) return null;
  const to = Number(span.pageEnd || span.pageStart);
  return { volume: String(span.volume || ''), from, to: Number.isFinite(to) && to >= from ? to : from };
};
/**
 * Are these two rows one place of one book -- the same card to a reader's eye? The same title and author, and pages that overlap
 * in the same volume (with no page numbers: the same printed place). Rows of two books, or of two places of one book, are two
 * cards as before. (The encyclopedia's card names its volume only and opens its own entry: two entries of one volume stay two
 * cards.)
 */
export function b2SameCardPlace(a, b) {
  if (!a || !b || a === b || a.kind !== 'lib_book' || b.kind !== 'lib_book') return false;
  const title = String(a.bookTitle || '').trim();
  if (!title || title !== String(b.bookTitle || '').trim() || String(a.author || '').trim() !== String(b.author || '').trim()) return false;
  const x = seamSpanOf(a); const y = seamSpanOf(b);
  if (x && y) return x.volume === y.volume && x.from <= y.to && y.from <= x.to;
  if (x || y) return false; // one prints its pages and the other does not: two cards
  // neither prints a page: the card names the book and what the row calls its place, and the two read alike. MEASURED on the saved
  // turns: two passages of one collection of fatwas, no page on either, stood as the same card twice.
  return String(a.locator || '').trim() === String(b.locator || '').trim();
}

// ---- ORDER BRAIN-D B2R2, rule R2F: A HELD SENTENCE WHOSE OWN ROW IS PINNED IS WRITTEN AGAIN, ONCE ---------------------------------------
// MEASURED (the bench of batch 2): 25 units that cited pinned rows of their own were held for one reason only -- the unit before
// them was held -- and every held sentence on a pinned row leaves its passage as a card, so an answer with several of them reads
// as a run of cards. The checks rejected the SENTENCE; the row is still evidence the judge kept. So the sentence is written again,
// once, from that row -- the reader's note of it where there is one (rule P2C), else the stretch of the row the sentence leaned on
// -- by the fast model, and the new sentence meets every check the first met. Released: it stands where the first would have
// stood. Held again, late, empty or unreadable: the passage card stands, exactly as before this rule.
// THE BOUNDS, each kept by code: at most B2_REWRITE_MAX sentences an answer; one call a sentence; ALL the calls of an answer
// together inside B2_REWRITE_BUDGET_MS of waiting (each sentence is asked at the place it stands, because nothing that has left
// is withdrawn -- so they are not asked at one moment; what asking them at one moment buys, an answer that waits 2.5 s at most,
// is kept by one budget they share: a call is given what is left of it, and with less than B2_REWRITE_FLOOR_MS left none is made);
// never before the answer's first text (the releaser asks only when a unit of its own is out); a sentence that quotes a narration
// is written again only with a collector a pinned row of its own names (the owner's hadith rules of 19 September are the checks
// the new sentence meets: none is loosened). The instruction is the model's; code writes no sentence here.
export const B2_REWRITE_MAX = 4;
export const B2_REWRITE_BUDGET_MS = 2500;
export const B2_REWRITE_FLOOR_MS = 400;
export const B2_REWRITE_WORDS = 60;
export const B2_REWRITE_STRETCH_CHARS = 700;
export const B2_REWRITE_SYSTEM = [
  'You repair ONE sentence of an Arabic answer about Islamic law. A checker withheld the sentence: it claimed an owner, a school, a speaker or a detail that its source does not carry, or it leaned on a sentence before it that the reader will not see.',
  'You are given the withheld sentence, the name of its source, and the stretch of that source it was drafted on (sometimes with a reader\'s note of the stretch).',
  'Write the sentence AGAIN, in Arabic, so that it stands on its own and says ONLY what the stretch says:',
  '- Say whose view it is exactly as the stretch or the source\'s name gives it. Never name a school, a scholar, a narrator or a collection the stretch does not name.',
  '- Open on its subject: no pronoun or connective that points at an earlier sentence (for example «أدلتهم», «وذكر عنهم», «كما تقدم», «وأما القول الثاني»).',
  '- If the withheld sentence opened on a numbered label («القول الثاني:»), keep that label as it is.',
  '- Quote a hadith only if a line "Collector:" is given, and attribute it to that collector and to no other. With no such line, quote no hadith and grade none.',
  '- One sentence, at most ' + B2_REWRITE_WORDS + ' words. No introduction, no word about the source, the checker or this task, no citation numbers, no markup.',
  'If the stretch does not let you write such a sentence, give an empty one.',
  'Reply with JSON only: {"s":"<the sentence>"}',
].join('\n');
const rewriteFold = (text) => String(text || '').replace(B2_LABEL_FOLD_MARKS, '').replace(/[أإآ]/gu, 'ا').replace(/ة/gu, 'ه').replace(/ى/gu, 'ي');
const rewriteWords = (text) => rewriteFold(text).split(/[^\p{L}\p{N}]+/u).map((w) => w.replace(/^(?:وال|فال|بال|كال|لل|ال|و|ف)/u, '')).filter((w) => w.length >= 3);
/**
 * The stretch of a row a held sentence leaned on: the run of the row's sentences that shares the most words with it, with the
 * sentence on either side while the bound allows. The row's own text, letter for letter; '' when they share no word.
 */
export function b2RewriteStretch(sentence, text, cap = B2_REWRITE_STRETCH_CHARS) {
  const passage = String(text || '').trim();
  if (!passage) return '';
  if (passage.length <= cap) return passage;
  const wanted = new Set(rewriteWords(String(sentence || '').replace(/\[\[[^\]]*\]\]/gu, ' ')));
  const parts = passage.split(/(?<=[.؟!。\n])\s*/u).filter((p) => p.trim());
  let best = -1; let bestScore = 0;
  parts.forEach((part, i) => { const score = new Set(rewriteWords(part).filter((w) => wanted.has(w))).size; if (score > bestScore) { bestScore = score; best = i; } });
  if (best < 0) return '';
  let from = best; let to = best;
  const len = () => parts.slice(from, to + 1).join(' ').length;
  for (;;) {
    const grew = [];
    if (to + 1 < parts.length && len() + parts[to + 1].length + 1 <= cap) { to += 1; grew.push(1); }
    if (from > 0 && len() + parts[from - 1].length + 1 <= cap) { from -= 1; grew.push(1); }
    if (!grew.length) break;
  }
  return parts.slice(from, to + 1).join(' ').slice(0, cap).trim();
}
/** How many words of a held sentence a text shares (the measure the stretch, and the note, are chosen by). */
export function b2RewriteShares(sentence, text) {
  const wanted = new Set(rewriteWords(String(sentence || '').replace(/\[\[[^\]]*\]\]/gu, ' ')));
  return new Set(rewriteWords(text).filter((w) => wanted.has(w))).size;
}
/** What the fast model is sent for one held sentence (the instruction is B2_REWRITE_SYSTEM). */
export function b2RewriteUser({ sentence, source = '', stretch = '', note = null, collector = '' } = {}) {
  const lines = ['Withheld sentence:', String(sentence || '').replace(/\[\[[^\]]*\]\]/gu, ' ').replace(/\s+/gu, ' ').trim(), '', 'Source: ' + String(source || '').trim()];
  if (note && (note.whose || note.ruling)) lines.push('', 'Reader\'s note of the stretch: ' + [note.whose, note.ruling].filter(Boolean).join(' -- '));
  if (collector) lines.push('', 'Collector: ' + String(collector).trim());
  lines.push('', 'Stretch:', String(stretch || '').trim());
  return lines.join('\n');
}
/**
 * The model's reply, read: the new sentence, or '' when there is none this code will pass on -- no reply, no JSON of the asked
 * shape, an empty sentence, more than one line, a citation number or a tag (the releaser sets the unit's own citations),
 * or more words than were asked. What comes back is still only a candidate: every check of a unit judges it.
 */
export function b2RewriteReply(raw) {
  let j = null;
  try { const s = String(raw == null ? '' : raw); const a = s.indexOf('{'); const z = s.lastIndexOf('}'); j = a >= 0 && z > a ? JSON.parse(s.slice(a, z + 1)) : null; } catch { j = null; }
  if (!j || typeof j !== 'object' || Array.isArray(j) || typeof j.s !== 'string') return '';
  const sentence = j.s.replace(/[ \t ]+/gu, ' ').trim();
  if (!sentence || /[\n\r]/u.test(sentence) || /\[\[|\]\]|<[a-z/]/iu.test(sentence)) return '';
  if (sentence.split(/\s+/u).length > B2_REWRITE_WORDS + 10) return '';
  return sentence;
}
/**
 * What a call may wait, in milliseconds: the answer's whole bound (the server may lower it with BRAIND2_R2F_MS, never raise it)
 * less what the answer's earlier calls have spent; 0 = no call (less than B2_REWRITE_FLOOR_MS is left).
 */
export function b2RewriteBudgetMs(env = process.env, spentMs = 0) {
  const n = Number(String((env && env.BRAIND2_R2F_MS) ?? '').trim());
  const whole = Number.isFinite(n) && n > 0 && n < B2_REWRITE_BUDGET_MS ? Math.floor(n) : B2_REWRITE_BUDGET_MS;
  const spent = Math.max(0, Number(spentMs) || 0);
  if (!spent) return whole;
  const left = whole - spent;
  return left >= B2_REWRITE_FLOOR_MS ? Math.floor(left) : 0;
}
