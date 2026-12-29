// lib/cc55-grades.js -- CC55 T5 (2026-12-29): al-Albani's rulings on the Sunan, read beside the hadith's own words under its own number. Pure; it reads no state and no switch: the callers do
// (lib/cures.js CC55_T5_GRADES).
import { wordsAlone } from './cc52-irwa.js';

// MEASURED (CC55-evidence/T5-MEASURE.md): of 181 brackets in 308 replies seventy say that no ruling was found. The library holds al-Albani's rulings on every hadith of the four Sunan, hadith by hadith: the
// number, the narration, a heading with his name, the ruling. The ladder does not know these books and nobody asks them. Three of the four carry the ruling in the hadith's own passage; in the fourth (Abu
// Dawud's, FC-000802) the library's copy holds the narration alone, and it is not asked.
// THE LADDER DOES NOT MOVE: such a ruling is heard only where the brackets would say that none was found and no grader of the ladder wrote one for this hadith (lib/takhrij.js bracketsOf).
/** The books: the library's id -> the title with the grader's name, for the record beside the brackets (the brackets themselves carry no name, by the owner's form). */
export const SUNAN_GRADED = Object.freeze({
  'FC-000801': 'صحيح وضعيف سنن ابن ماجة للألباني',
  'FC-000803': 'صحيح وضعيف سنن الترمذي للألباني',
  'FC-000804': 'صحيح وضعيف سنن النسائي للألباني',
});
export const SUNAN_GRADED_IDS = Object.freeze(Object.keys(SUNAN_GRADED));

const OPENS = /^\s*(?:\(سنن [^()]*\)\s*)?\[?(\d{1,5})\]?\s+/u;
const HEADING = /تحقيق\s+الألباني\s*:?/gu;
// (the collector's own words after the narration quote other hadiths: a ruling is not theirs)
const COLLECTOR_SPEAKS = / (?:قال وفي الباب|وفي الباب عن|(?:و)?قال ابو (?:عيسي|عبد الرحمن|عبد الله ابن ماجه)|(?:قال )?(?:و)?هذا حديث|(?:و)?قال ابن ماجه) /u;
const FRAME = / (?:[وف]?قال|يقول|[وف]?قالت|ان|[وف]?قال (?:له|لها|لهم|لي)|(?:رسول|نبي) الله|النبي) $/u; // what stands right before the narrated words
// what a ruling is limited by after its first word: an exception, a wording, a part, a chain
const LIMITS = / (?:و|ف)?(?:لكن|دون|الا|غير|سوي|شاذ|شاذه|مدرج|مدرجه|موقوف|موقوفا|مقطوع|مرسل|مرسلا|بلفظ|لفظ|اللفظ|بهذا|الشطر|شطر|جمله|بجمله|زياده|بزياده|قوله|فقره|الصواب|الاصح|اصح|المحفوظ|محفوظ|حديث|الحديث|طرف|منه|بما|عدا|خلا|اوله|اخره|القصه|ذكر|الزياده|وهم|شطره|معناه|لفظه|سكت|معل|معلول|علته|انقطاع|منقطع|اضطراب|مضطرب|ادراج) /u;
const [SOUND, WEAK] = [/^(?:صحيح|حسن)/u, /^(?:ضعيف|موضوع|باطل|منكر|لا اصل له)/u];
const side = (word) => (SOUND.test(word) ? 'sound' : WEAK.test(word) ? 'weak' : '');

/** What one passage of these books rules on these words: { no, word, lead } -- `word` '' where the ruling is not a plain one -- or null where the passage is not this hadith's. */
export function numberedRuling(atomText, matn, { fold, alone }) {
  const raw = String(atomText || ''); const opens = OPENS.exec(raw); const heads = [...raw.matchAll(HEADING)];
  if (!opens || heads.length !== 1) return null;
  const told = ' ' + fold(raw.slice(opens[0].length, heads[0].index)) + ' '; const cut = told.search(COLLECTOR_SPEAKS);
  const hay = ' ' + wordsAlone(cut >= 0 ? told.slice(0, cut) : told) + ' '; const own = wordsAlone(fold(matn));
  if (!own || !hay.includes(' ' + own + ' ')) return null;
  const whole = hay.endsWith(' ' + own + ' ') && FRAME.test(hay.slice(0, hay.length - own.length - 1)); // the narrated words are these and no more
  const said = raw.slice(heads[0].index + heads[0][0].length).trim(); const first = said.split(/[،,.(:;\/\n]/u)[0]; const lead = side(fold(first)); const word = alone(first);
  const rest = ' ' + fold(said.slice(first.length)) + ' ';
  const other = rest.split(' ').some((one) => side(one.replace(/^[وف]/u, '')) !== '' && side(one.replace(/^[وف]/u, '')) !== lead);
  const good = word === 'صحيح' && rest.includes(' حسن '); // ("sound", and in another book of his "good": in doubt nothing is written)
  // a short quotation, and a weak ruling, are heard only where the narrated words are the quoted ones whole: a weak narration may hold a clause that is sound elsewhere
  const enough = whole || (lead === 'sound' && own.split(' ').length > 4);
  return { no: Number(opens[1]), word: word && enough && !other && !good && !LIMITS.test(rest) ? word : '', lead };
}

/** The one ruling these books give on these words, or null: every passage that holds them must lean the same way, and those that rule plainly must write the same word. */
export function rulingFromSunan(answer, matn, readers) {
  const ids = answer && Array.isArray(answer.subjectIds) ? answer.subjectIds : []; const atoms = answer && Array.isArray(answer.atoms) ? answer.atoms : []; const read = [];
  ids.forEach((id, i) => { if (SUNAN_GRADED[id]) { const one = numberedRuling(atoms[i], matn, readers); if (one) read.push({ ...one, id }); } });
  const plain = read.filter((one) => one.word); if (!plain.length || new Set(read.map((one) => one.lead)).size !== 1 || new Set(plain.map((one) => one.word)).size !== 1) return null;
  return { word: plain[0].word, no: plain[0].no, id: plain[0].id, by: SUNAN_GRADED[plain[0].id], lead: plain[0].lead };
}
