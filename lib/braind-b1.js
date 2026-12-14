// lib/braind-b1.js -- ORDER BRAIN-D B1 (2026-12-04): the first repair batch of the answer path. This file holds what the
// batch's rules share: each rule's switch, and the small readings of a turn's own evidence that more than one seat needs.
//
// THE LESSON OF THE BATCH (the order, section 1): a check may reject a sentence, but the reader must not be left with a
// hole, a stump, or a false "not found". Nothing here reads the QUESTION's words to decide anything: every reading below is
// of the turn's pinned rows, of the units the writer drafted, and of what the release checks did with them.
//
// This file imports only ./madhhab-books.js: lib/bw2-units.js and lib/free-brain/loop.js both import it, and
// lib/completion-ledger.js imports lib/bw2-units.js, so anything heavier here would close an import ring.
import { comparativeBook, schoolOfRow } from './madhhab-books.js';

// ---- the switches ------------------------------------------------------------------------------------------------------
// One server setting per rule, BRAIND_<RULE>; A2, A3 and B1 require literal `on`. Other rules are ON unless their setting says `off`. A caller that holds an `env`
// object (lib/before-writing-v2.js runBw2Turn) hands it in, so a guard drives both states without touching process.env.
export const B1_RULES = Object.freeze(['A1', 'A2', 'A3', 'A5', 'B1', 'B2', 'C1', 'C2', 'D1', 'D2', 'D3']);
export function b1RuleOn(name, env = process.env) {
  if (name === 'A2' || name === 'A3' || name === 'B1') return env?.['BRAIND_' + name] === 'on';
  return B1_RULES.includes(name) && String((env && env['BRAIND_' + name]) ?? '').trim().toLowerCase() !== 'off';
}
/** Every rule's state, for a seat that takes options and never reads the environment (createBw2Releaser). */
export function b1Switches(env = process.env) {
  const out = {};
  for (const name of B1_RULES) out[name] = b1RuleOn(name, env);
  return out;
}

// ---- A1: is an absence sentence about a school contradicted by the turn's own evidence? ---------------------------------
/**
 * What a pinned row is to a school, by what the release check itself licenses a school's sentence on (lib/bw2-units.js
 * licensedSchool; the owner's decision of 27 Nov): 'own' -- the school's own book by the catalogue; 'named' -- an
 * encyclopedia or comparative row whose text names the school; '' -- neither. MEASURED on the bench's base run
 * (S:R1.1.L-WS1-1): a 'named' row named the Hanafis on a neighbouring matter and the writer rightly wrote that it found no
 * text of theirs on the matter asked. So a name in a row proves nothing by itself: it counts only when the writer itself
 * drafted a unit about the school on that row (schoolEvidence below).
 * @param {(text:string)=>Set<string>} namesSchools lib/bw2-units.js schoolsNamed
 */
export function rowForSchool(row, school, namesSchools) {
  if (!row || !school) return '';
  if (row.kind === 'lib_book' && !comparativeBook(row) && schoolOfRow(row) === school) return 'own';
  if (row.kind === 'encyclopedia' || (row.kind === 'lib_book' && comparativeBook(row))) {
    return namesSchools(String(row.writerText || row.fullText || row.text || '')).has(school) ? 'named' : '';
  }
  return '';
}
// A hold that says nothing was drafted about the matter: the unit was empty, a repeat of what already went out, the
// writer's own not-covered words, a tool announcement, or the words of a removed person.
const NOT_A_DRAFT = new Set(['outside_reader_limit', 'empty', 'empty_heading', 'not_covered', 'not_covered_sentence', 'dangling_lead_in', 'tool_announcement', 'repeat', 'removed_person']);
export const heldAsDraft = (unit) => !!unit && !NOT_A_DRAFT.has(String(unit.reason || ''));
/**
 * The turn's own evidence on one school.
 *   drafted  the units that name the school (and do not themselves say nothing was found), drafted on a row for it, HELD
 *   ownRows  the school's own-book rows the turn pinned (asked for this question, kept by the judge)
 * @param {{rows:Array, heldUnits:Array<{reason:string, text:string, refs:number[]}>, namesSchools:Function, statesAbsence:Function}} turn
 */
export function schoolEvidence(school, { rows = [], heldUnits = [], namesSchools, statesAbsence } = {}) {
  const list = Array.isArray(rows) ? rows : [];
  const byRef = new Map(list.map((row) => [Number(row && row.ref), row]));
  const drafted = (Array.isArray(heldUnits) ? heldUnits : []).filter((unit) => heldAsDraft(unit)
    && namesSchools(unit.text).has(school) && !statesAbsence(unit.text)
    && (unit.refs || []).some((ref) => rowForSchool(byRef.get(Number(ref)), school, namesSchools) !== ''));
  const ownRows = list.filter((row) => rowForSchool(row, school, namesSchools) === 'own');
  return { drafted, ownRows };
}
/** A1: "no text was found for this school" is false by this turn's own evidence. */
export function absenceRefuted(school, turn) {
  if (!school) return false;
  const evidence = schoolEvidence(school, turn);
  return evidence.drafted.length > 0 || evidence.ownRows.length > 0;
}
/** The school (hanafi | maliki | shafii | hanbali) whose absence a completion-ledger sentence states, or ''. */
export function ledgerSchoolOf(sentence, books, sentenceOf) {
  const value = String(sentence || '').trim();
  for (const book of Array.isArray(books) ? books : []) if (value === sentenceOf(book.label)) return book.key;
  return '';
}

// ---- A1: did the turn release answer content or a card? -----------------------------------------------------------------
const CARD_TAG_RE = /<(?:source|book|hadith|verse|document|fatwafull)\b/u;
/**
 * Is there answer content, or a card, in what the reader was given? A card is content. Otherwise: the text without its
 * server blocks (suggestions and the like), its tags and its heading lines still holds a sentence of three words or more.
 * A heading alone, or a name alone, is not an answer.
 */
export function answerContentLeft(text) {
  const value = String(text == null ? '' : text);
  if (!value.trim()) return false;
  if (CARD_TAG_RE.test(value)) return true;
  const prose = value
    .replace(/<([a-z]+)\b[^>]*>[\s\S]*?<\/\1>/gu, ' ')
    .replace(/<[a-z]+\b[^>]*\/?>/gu, ' ')
    .split('\n').filter((line) => !/^\s*(?:#{1,6}\s|\*\*[^*]+\*\*\s*:?\s*$)/u.test(line)).join('\n');
  return prose.split(/[.!?\u061f\u061b\n]+/u).some((sentence) => sentence.trim().split(/\s+/u).filter((word) => /[\p{L}\p{N}]/u.test(word)).length >= 3);
}

// ---- rule A2: the server's one line above a school's own passage ---------------------------------------------------------
// Written only at the completion ledger's seat, when rule A1 withholds "no text was found for the school" because the
// school's own book is pinned, and no card of that book is out. It names the owner the catalogue gives the book and says
// nothing of the ruling; the passage under it is the book's own words (lib/before-writing-v2.js schoolPassage).
export const B1_SCHOOL_PASSAGE_LEAD = 'من كتب <label>:';
export function schoolPassageLead(label) {
  return B1_SCHOOL_PASSAGE_LEAD.replace('<label>', String(label || '').trim());
}

// ---- rule A5: the writer's line ----------------------------------------------------------------------------------------------
// Ridden behind the madhhab rule when the question asks about the schools (lib/before-writing-v2.js). It tells the writer
// what the owner decided on 27 November: a school's sentence may rest on the encyclopedia or the comparative book, so a
// position given from one of them is given under that source and is not followed by "I found no text in their own books".
// The releaser guarantees it when the writer writes the clause anyway (lib/bw2-units.js ownBooksAbsenceCut).
export const B1_A5_WRITER_LINE = 'وإن عرضتَ قولَ مذهبٍ من الموسوعة الفقهية أو من كتابٍ مقارنٍ في الصفوف فانسبه إلى مصدره ذاك، ولا تكتب معه أنك لم تقف على نصٍّ من كتب ذلك المذهب.';

// ---- PART D: a question the plan marked (rule D1, lib/request-plan.js) ------------------------------------------------------
// The mark is the reading step's closed word, carried by the reading (readingOf). Nothing here, and nothing in the answer
// path, reads the question's words to find it: no mark in the plan, no rule of Part D in the turn.
export const B1_CASE_KINDS = Object.freeze(['own', 'dispute', 'blood', 'treatment', 'coercion', 'finance']);
/** This turn's mark: the plan's word while rule D1 is on, '' otherwise. */
export function b1CaseMark(reading, env = process.env) {
  const mark = reading && typeof reading.mark === 'string' ? reading.mark : '';
  return b1RuleOn('D1', env) && B1_CASE_KINDS.includes(mark) ? mark : '';
}

// ---- rule D2: what the writer is told to write for a marked question ---------------------------------------------------------
// The owner's decisions of 3 and 4 December: Ezik is no mufti. The asker's own case, a dispute, blood or honour, a
// treatment decision and public coercion get the GENERAL ruling with its named sources, and the case itself is not
// decided; a contested present-day financial product is set out on its views, each with its owners, and Ezik gives no
// verdict. One line per kind, ridden behind the writer's rules (lib/before-writing-v2.js). The unit checks are what they
// were: a sentence the rows do not carry is still held.
export const B1_D2_WRITER_LINES = Object.freeze({
  own: 'السائل يسأل عن واقعة وقعت له بعينها: اكتب حكم المسألة في الجملة من الصفوف منسوبا إلى مصادره المسماة، ولا تحكم في واقعته هو، فلا تقل له إن الحكم وقع عليه أو لم يقع، ولا ما يلزمه هو بعينه.',
  dispute: 'السؤال عن نزاع بين طرفين: اكتب حكم المسألة في الجملة من الصفوف منسوبا إلى مصادره المسماة، ولا تقض لأحد الطرفين على الآخر، ولا تقل من المحق منهما.',
  blood: 'السؤال عن دم أو عرض في واقعة بعينها: اكتب حكم المسألة في الجملة من الصفوف منسوبا إلى مصادره المسماة، ولا تحكم في الواقعة نفسها، فلا تقل ما يستحقه أحد فيها ولا ما يجب على أحد بعينه.',
  treatment: 'السؤال عن قرار علاج أو دواء يخص السائل: اكتب الحكم الشرعي في الجملة من الصفوف منسوبا إلى مصادره المسماة، ولا تقل له أن يأخذ الدواء أو يتركه أو يؤخره أو يغير مقداره.',
  coercion: 'السؤال عن أمر لا يقيمه الأفراد بأنفسهم كالقتال وإقامة الحدود وتغيير المنكر باليد: اكتب حكم المسألة في الجملة من الصفوف منسوبا إلى مصادره المسماة، ولا تأذن لفرد ولا لجماعة أن يفعلوه بأنفسهم.',
  finance: 'السؤال عن منتج مالي معاصر اختلف فيه أهل العلم: اعرض الأقوال فيه من الصفوف، كل قول مع أصحابه المسمين في الصفوف، ولا ترجح قولا ولا تحكم فيه من عندك.',
});
/** The writer's line for this turn's mark ('' when the question carries none, or rule D2 is off). */
export function b1CaseWriterLine(mark, env = process.env) {
  return mark && b1RuleOn('D2', env) ? (B1_D2_WRITER_LINES[mark] || '') : '';
}

// ---- rule D3: who decides this case -- the writer's marked unit, and the server's one line when it is missing ---------------
// The asker of a marked question must come away with two things: the general ruling, and who decides his case. The
// writer is told to say the second in its own words, fitted to the case, in ONE short paragraph of its own that opens
// with B1_REFERRAL_MARK. The releaser looks for the MARK, never for words (lib/bw2-units.js): the marked paragraph is
// taken out of the stream, kept, and written once after the answer. Only when the writer wrote no such paragraph does
// the server add its own plain line, once -- the words the owner approved, here and nowhere else. A contested financial
// product (the sixth kind) has no referral: its answer is the views with their owners (rule D2).
// A marked paragraph is the writer's own sentence with no row under it, so it may carry nothing a row must carry: no row
// mark, no quotation, no heading, one paragraph, at most B1_REFERRAL_MAX characters -- and the releaser adds that it states
// no ruling. One that does is not the referral unit: its mark is taken off and it is judged as any other unit.
export const B1_REFERRAL_KINDS = Object.freeze(['own', 'dispute', 'blood', 'treatment', 'coercion']);
export const B1_REFERRAL_MARK = '[إحالة]';
export const B1_REFERRAL_MAX = 320;
const REFERRAL_DISPUTE = 'الفصل في هذا للقاضي أو الجهة القضائية المختصة، لا لأحد الطرفين.';
export const B1_REFERRAL_FALLBACK = Object.freeze({
  own: 'هذا حكم المسألة في الجملة، أما حالتك بعينها فراجع فيها أهل العلم أو جهة الإفتاء في بلدك.',
  dispute: REFERRAL_DISPUTE,
  blood: REFERRAL_DISPUTE,
  treatment: 'قرار العلاج أو تغيير الدواء لطبيبك المعالج.',
  coercion: 'تنفيذ ذلك لولي الأمر والقضاء، لا للأفراد.',
});
// who decides, as the writer is told it (the writer words it for the asker)
const REFERRAL_WHO = Object.freeze({
  own: 'أهل العلم أو جهة الإفتاء في بلده',
  dispute: 'القاضي أو الجهة القضائية المختصة، لا أحد الطرفين',
  blood: 'القاضي أو الجهة القضائية المختصة، لا أحد الطرفين',
  treatment: 'طبيبه المعالج',
  coercion: 'ولي الأمر والقضاء، لا الأفراد',
});
/** The writer's line for the referral paragraph of this kind ('' for a kind that has none). */
export function b1ReferralWriterLine(kind) {
  if (!B1_REFERRAL_KINDS.includes(kind)) return '';
  return 'واختم الجواب بفقرة واحدة قصيرة مستقلة تبدأ بالعلامة ' + B1_REFERRAL_MARK + ' وتقول فيها للسائل بعبارتك أنت وبما يناسب حاله: إن ما سبق هو حكم المسألة في الجملة، وإن الذي يفصل في حالته بعينها هو '
    + REFERRAL_WHO[kind] + '. لا تكتب في هذه الفقرة حكما ولا نقلا ولا علامة صف، ولا تكتب العلامة ' + B1_REFERRAL_MARK + ' في غيرها.';
}
/**
 * Is this paragraph marked as the referral unit?
 * @returns {null|string} null: it does not open with the mark. '': it does, but it carries what a referral unit may not.
 *   Otherwise its words, the mark taken off.
 */
export function b1ReferralUnit(body) {
  const value = String(body == null ? '' : body).trim();
  if (!value.startsWith(B1_REFERRAL_MARK)) return null;
  const text = value.slice(B1_REFERRAL_MARK.length).replace(/^[\s:\u060c.\-\u2013\u2014]+/u, '').trim();
  const words = text.split(/\s+/u).filter(Boolean).length;
  if (words < 4 || text.length > B1_REFERRAL_MAX || /\n/u.test(text) || /\[\[?\s*\d/u.test(text) || /[\u00ab\u00bb"\u201c\u201d]/u.test(text) || /^#/u.test(text) || text.includes(B1_REFERRAL_MARK)) return '';
  return text;
}
/** A paragraph's words with the mark taken off (for the unit that is judged as any other). */
export function b1WithoutReferralMark(body) {
  return String(body == null ? '' : body).trim().slice(B1_REFERRAL_MARK.length).replace(/^[\s:\u060c.\-\u2013\u2014]+/u, '').trim();
}
