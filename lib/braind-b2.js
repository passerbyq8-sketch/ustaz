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
// One server setting per rule, BRAIND2_<RULE>; a rule is ON unless its setting says `off`. A caller that holds an `env`
// object (lib/before-writing-v2.js runBw2Turn) hands it in, so a guard drives both states without touching process.env.
// A rule's name is added here by the commit that builds it; a part of the order that was not built has no name here.
export const B2_RULES = Object.freeze(['P0A', 'P0B', 'P0C', 'P0D', 'P1', 'P1A', 'P1B', 'P1C', 'P3B']);
export function b2RuleOn(name, env = process.env) {
  return B2_RULES.includes(name) && String((env && env['BRAIND2_' + name]) ?? '').trim().toLowerCase() !== 'off';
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
