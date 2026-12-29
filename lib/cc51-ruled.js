// CC51 S (2026-12-28): WHAT A SCHOLAR RULED IS READ IN HIS ANSWER, NOT IN THE QUESTION PUT TO HIM.
// MEASURED (CC51-evidence/S-MEASURE.txt): a fatwa's row carries the asker's question and the scholar's answer in one text, and the review of a credit and the test of a card read both as his: a saying turned to its
// opposite stood on the asker's own word («is it forbidden?»). The record tells the two apart in every fatwa row of the 308 captured turns (625 of 625: by its own label, or by its `answer`).
// This only ever ADDS a refusal (lib/bw2-units.js check and the card's test): the tests of before stand, and beside them the man's own answer must not have ruled the other way. Two sides are read, permitting and
// forbidding. It refuses only where the saying is wholly on one side and the answer wholly on the other, in a sentence of the saying's own matter; an answer that speaks for both sides, or for none, leaves all as before, and
// so does a word this reader is not sure of -- the ANSWER is read with more words than the saying, so that a doubt lets the sentence stand.
// A BOOK'S page is read the same way, whole: MEASURED, of the 18 released sentences of the 308 that give an author one side beside his own page it refuses none, and of the six of them a script could turn, three.
// NOT READ: obliging against not obliging. MEASURED: read as a third pair it held a true sentence of the 308 (turn 66: a long answer obliges in one matter, the saying tells of another).
import { authorRoleOf } from './free-brain/compiled-fatwa-books.js';

const ANSWER_LABEL = 'النص المنشور:'; // (lib/fatwa-service.js writes it before the answer, as «السؤال المنشور:» before the question)

/**
 * What of a row's text is the man's own: a fatwa's two halves as the writer read them, { question, answer }; the page of a book, the author's words whole (THE SECOND KIND: a man told the opposite of his own book. A page that
 * gathers other men's fatwas, or stands inside a quotation, is not his). null where the row does not tell it.
 */
export function halvesOfRow(row) {
  const text = String((row && (row.writerText || row.fullText || row.text)) || '');
  if (row && row.kind === 'lib_book') return row.innerQuote === true || row.authorRole === 'compiler' || authorRoleOf(row.recordId) === 'compiler' ? null : { question: '', answer: text };
  if (!row || row.kind !== 'fatwa') return null;
  const at = text.indexOf(ANSWER_LABEL);
  if (at >= 0) return { question: text.slice(0, at).trim(), answer: text.slice(at + ANSWER_LABEL.length).trim() };
  const answer = String((row.fatwaRecord && row.fatwaRecord.answer) || '').trim();
  const from = answer ? text.indexOf(answer.slice(0, 60)) : -1;
  return from >= 0 ? { question: text.slice(0, from).trim(), answer: text.slice(from).trim() } : null;
}

const MARKS_RE = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/gu;
const plain = (text) => String(text || '').replace(MARKS_RE, '').replace(/[أإآٱ]/gu, 'ا').replace(/ى/gu, 'ي').replace(/ة/gu, 'ه');
const LEAD = '^(?:[وف]?(?:ال|بال|لل|كال|ب|ل)?)';
const TAIL = '(?:ا|ه|ها|هما|هم|ين|ون|ات)?$';
const wordOf = (stems) => new RegExp(LEAD + '(?:' + stems + ')' + TAIL, 'u');
const NOT = /^[وف]?(?:ب)?(?:لا|ليس|ليست|غير|لم|لن|عدم|بلا|بدون|دون)$/u;
const MA = /^[وف]?ما$/u; // «ma yajuz» denies, «what is allowed» does not: both sides
const NO_HARM = /^(?:باس|باسا|حرج|حرجا|مانع|مانعا|يضر|يضرك|يضره)$/u; // where a denial stands before it: no harm, no objection
// the words of ruling a saying is read by (those of the reviewer's own reader of stances, lib/output-reviewer.js stanceSet, each in its forms), and the further words an answer is read by
const SAID = {
  plus: wordOf('جائز|يجوز|تجوز|جواز|يحل|تحل|حلال|مباح|يباح|تباح|اباح|اباحه|مشروع|يشرع|تشرع|مستحب|يستحب|تستحب|استحباب|مندوب'),
  minus: wordOf('حرام|يحرم|تحرم|تحريم|منع|يمنع|تمنع|ممنوع|حظر|محظور|مكروه|يكره|تكره|كراهه'),
};
const MORE = {
  plus: wordOf('مسنون|يصح|تصح|يسوغ|رخص|رخصه|ابيح|احل|جاز|يجزئ|تجزئ|يجزي|تجزي|مجزئ|اجزا|يكفي|تكفي'),
  minus: wordOf('حرم|حرمه|حرمت|نهي|ينهي|منهي|كره|بدعه|باطل|يبطل|اثم|ياثم|تاثم|معصيه|منكر|ذنب|ذنوب|خطا|غلط'),
};
const A_SUNNA = /^[وف]?سنه$/u; // («the Sunna» is a source, «a sunna» is a ruling; «a year» is read with it, and only leaves the answer unsure)
const HE_MAY = /^[وف]?(?:لك|له|لها|لهم|لكم)$/u; // «he may», with «an» after it
const LAWFUL = /^(?:ب)?(?:ال)?شرعي(?:ه|ا)?$/u; // read where it is denied alone («the evidence of the law» rules nothing)
const FORBIDDEN_THING = /^[وف]?(?:المحرم|المحرمه|محرمه)$/u; // («mahram», «muhrim» and «muharram» are written alike: bare, the word is read in an answer alone, and never after the words that speak of a mahram)
const MAHRAM_AFTER = /^[وف]?(?:بغير|بلا|بدون|دون|غير|مع|ذي|ذو|وجود|لها|معها)$/u;
const HOURS_OF = /^[وف]?(?:ب|في)?(?:ال)?(?:وقت|وقتي|اوقات|ساعات)$/u; // «the hours of the prohibition» names a time
const USURY = wordOf('ربا'); // where nothing before it in its clause denies it (« ... is not of the kind of usury»)
const OPENS_YES = /^(?:(?:ج|الجواب|جواب|الشيخ)\s*:?\s*)?(?:نعم|اجل|بلي)(?=[\s\u060c,.]|$)/u;
const OPENS_NO = /^(?:(?:ج|الجواب|جواب|الشيخ)\s*:?\s*)?لا(?=\s*[\u060c,.])/u;

/** The sides a text speaks for: '+' it permits, '-' it forbids. `wide`: read with the further words too. */
export function sidesOf(text, wide = false) {
  const found = new Set();
  for (const clause of plain(text).split(/[.\u060c\u061b\u061f!?:\n]+/u)) {
    const words = clause.replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/u).filter(Boolean);
    words.forEach((word, i) => {
      const last = i > 0 ? words[i - 1] : ''; const far = i > 1 ? words[i - 2] : '';
      if (NO_HARM.test(word)) { if ([last, far].some((w) => NOT.test(w) || MA.test(w))) found.add('+'); return; }
      if (wide && word === 'ان' && HE_MAY.test(last)) found.add(NOT.test(far) ? '-' : '+');
      if (LAWFUL.test(word)) { if (NOT.test(last)) found.add('-'); return; }
      // the word just before denies it: the other side. A denial two words off, or «ma»: this reader is not sure, and both stand
      const denied = NOT.test(last); const unsure = !denied && (MA.test(last) || NOT.test(far) || MA.test(far));
      const plus = SAID.plus.test(word) || (wide && (MORE.plus.test(word) || A_SUNNA.test(word)));
      const minus = (SAID.minus.test(word) || FORBIDDEN_THING.test(word) || (wide && (MORE.minus.test(word) || (wordOf('محرم').test(word) && !MAHRAM_AFTER.test(last))))) && !HOURS_OF.test(last);
      if (plus) { found.add(denied ? '-' : '+'); if (unsure) found.add('-'); }
      if (minus) { found.add(denied ? '+' : '-'); if (unsure) found.add('+'); }
      if (wide && USURY.test(word) && !words.slice(0, i).some((w) => NOT.test(w))) found.add('-');
    });
  }
  return found;
}
const FLIP = { '+': '-', '-': '+' };

// a saying's own matter: the words it shares with a sentence of the answer, each without its article and its joined letters; a word of ruling is no matter
export const matterOf = (text) => new Set(plain(text).replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/u)
  .map((w) => w.replace(/^[وف]?(?:بال|كال|لل|ال|ب|ل)?(?=\p{L}{3})/u, '').replace(/(?:هما|ها|هم|ه|ين|ون|ات)$/u, (tail, at) => (at >= 3 ? '' : tail)))
  .filter((w) => w.length >= 3 && !SAID.plus.test(w) && !SAID.minus.test(w)));
const SHARED = 2; const ONE_MATTER_WORDS = 40; // (an answer this short speaks of one matter)

const READ = new WeakMap();
/** What the man's own answer says: { sides, parts: [{ sides, matter, text, asked }] } (`asked`: the question's own words, answered yes or no). A «yes» or a «no» that opens it answers with the question's own matter. No sides: nothing is told, and nothing is refused. */
export function ruledOf(row) {
  if (!row || typeof row !== 'object') return { sides: new Set(), parts: [] };
  if (READ.has(row)) return READ.get(row);
  const halves = halvesOfRow(row); const sides = new Set(); const parts = [];
  const take = (text, own, asked = false) => { if (own.size) parts.push({ sides: own, matter: matterOf(text), text, asked }); for (const side of own) sides.add(side); };
  if (halves) {
    const short = halves.answer.split(/\s+/u).length <= ONE_MATTER_WORDS;
    for (const sentence of short ? [halves.answer] : halves.answer.split(/[.\u061f!?\n]+/u)) take(sentence, sidesOf(sentence, true));
    if (short) for (const part of parts) part.whole = true;
    const head = plain(halves.answer).trim(); const no = OPENS_NO.test(head);
    if (no || OPENS_YES.test(head)) take(halves.question, new Set([...sidesOf(halves.question)].map((side) => (no ? FLIP[side] : side))), true);
  }
  const read = { sides, parts }; READ.set(row, read);
  return read;
}

// A QUESTION RULES NOTHING. MEASURED (the gate speedpipes, 28 Dec): a sentence that only quotes what a man was asked («is it allowed to ...?») was read as his allowing it, and held where his answer is no. What a question mark
// closes is taken out of the SAYING before its sides are read: from its «is it» where it has one, else from the last stop or comma before it. A question with no mark of its own is read as before.
const ASKED = /(?:(?<![\p{L}\p{M}])[\u0648\u0641]?\u0647\u064e?\u0644\u0652?(?![\p{L}\p{M}])[^\u061f?.!\n]*|[^\u061f?.!\n:\u060c\u061b,;\u00ab"(]*)[\u061f?]/gu;
const saidAlone = (saying) => String(saying || '').replace(ASKED, ' . ');

/** Did the man rule the other way? */
export function answerRefuses(row, saying) {
  const { sides, parts } = ruledOf(row);
  if (sides.size !== 1) return false;
  const said = sidesOf(saidAlone(saying)); const [ruled] = sides;
  if (said.size !== 1 || said.has(ruled)) return false;
  const matter = matterOf(saying);
  return parts.some((part) => part.whole || [...matter].filter((word) => part.matter.has(word)).length >= SHARED);
}
