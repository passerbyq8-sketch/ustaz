// lib/cc55-hadiths.js -- ORDER CC55 T4 (addenda 2, 3 and 4 to CC55, 2026-12-29): WHO ASKS FOR HADITHS IS TOLD HADITHS. Pure but for the one search below; it reads no switch: the caller does (lib/cures.js CC55_T4_HADITHS).
//
// MEASURED (CC55-evidence/T4-MEASURE.md; twelve siblings of the question it was seen on): the hadiths are lost at the FIRST step, the search. The one door of hadiths asks a hadith's own quoted words; a request for hadiths ON A MATTER
// has no door. Its general searches carry the words of asking ("mention", "hadiths"), which bring the books of narrators and defects: of 28 to 136 rows found the writer was handed none that holds a hadith on seven of the twelve.
//
// THE OWNER (29 Dec 2026, 11:47): he is told the hadith alone, with no explanation and no detail: the text of the hadith, or the hadiths that come near it.
import { normalizeArabic } from './route-classify.js';

const plainOf = (text) => normalizeArabic(String(text || '').replace(/[\u064b-\u0652\u0640]/gu, '')).replace(/[^\p{L}\p{N}\s]+/gu, ' ').replace(/\s+/gu, ' ').trim();

/** The two most sound books, asked together; and the books that gather hadiths by matter, with the four Sunan, asked together beside them. */
export const HADITH_SOUND_BOOKS = Object.freeze(['FC-000645', 'FC-000648']);
export const HADITH_MATTER_BOOKS = Object.freeze(['FC-004650', 'FC-002062', 'FC-000644', 'FC-000656', 'FC-000658', 'FC-000674', 'FC-000652']);
const BOOKS = new Set([...HADITH_SOUND_BOOKS, ...HADITH_MATTER_BOOKS]);
/** Is this row a page of one of those books? By its own id (a copy of the row says the same). */
export const isHadithPage = (row) => !!row && row.kind === 'lib_book' && BOOKS.has(String(row.subjectId || ''));

// WHO ASKS: a verb of asking or "what are", then the word itself, then its matter after "on / about / that urge to / that came in". Whatever stands outside that form -- is it sound, who narrated it, what does it mean, how many, a ruling
// in which the word stands -- is not a request for hadiths, and a request that names an explanation gets what it asks.
const ASK = '(?:(?:ممكن|لو سمحت|من فضلك|فضلا|يا شيخ|السلام عليكم|ابي|ابغي|ابغا|اريد|اود|احتاج|بدي|عايز|عاوز|نريد|نبي|هل يمكن ان|هل ممكن|تعطيني|تذكر|ان)\\s+)*';
const VERB = '(?:اذكر|اذكري|اذكروا|اعطني|اعطيني|عطني|عطيني|اعطنا|هات|هاتلي|هاتوا|اسرد|سرد|اجمع|اكتب|اورد|زودني|قل|ارني|وريني|ذكر|اعطاء|تعطيني|تذكر)(?:\\s+(?:لي|لنا|لي فضلا))?(?:\\s+(?:بعض|عددا من|عدد من|جمله من|شيئا من|مجموعه من|ما ورد من|ما جاء من|ما صح من|اهم|اشهر|اصح|ابرز|كل|جميع|[0-9\u0660-\u0669]+|ثلاثه|اربعه|خمسه|سته|سبعه|ثمانيه|تسعه|عشره|حديثين))?';
const WANT = '(?:ابي|ابغي|ابغا|اريد|اود|احتاج|بدي|عايز|عاوز|نريد|نبي)(?:\\s+(?:بعض|عددا من|عدد من))?';
const WHAT = '(?:ما|ماهي|ما هي|وش|ايش|شنو|شو)(?:\\s+(?:هي|هو))?(?:\\s+(?:بعض|اهم|اشهر|اصح|ابرز))?';
const WORD = '(?:ال)?(?:احاديث|حديثا|حديث|حديثين)(?:\\s+(?:ال)?(?:نبويه|نبوي|نبويا|شريفه|شريف|شريفا|صحيحه|صحيح|صحيحا|ثابته|ثابت|ثابتا|وارده|وارد|واردا|المرويه|مرويه|قدسيه|قدسي))*';
const LINK = '(?:(?:اللي|التي|الذي|والتي)\\s+)?(?:(?:وردت|ورد|جاءت|جاء|صحت|ثبتت|رويت)\\s+)?(?:في|عن|علي|حول|بخصوص|بشان|تتحدث عن|تتكلم عن|تحث علي|يحث علي|تدل علي|يدل علي|تبين|تذكر|ترغب في|تنهي عن|تامر ب|تحذر من)';
const ASKS = new RegExp('^' + ASK + '(?:' + VERB + '|' + WANT + '|' + WHAT + ')\\s+' + WORD + '\\s+(?:(?:في |من )?(الصحيحين|البخاري ومسلم)\\s+)?' + LINK + '\\s+(.+)$', 'u');
const MORE = /(?:^|\s)[وف]?(?:مع |و)?(?:ال)?(?:شرح|شرحها|شرحه|شروح|شروحات|معني|معناه|معناها|معانيها|تفسير|تفسيرها|بيان|توضيح|فوايد|فوائد|فوايدها|تخريج|تخريجها|تخريجه|درجتها|درجته|حكم|اقوال|راي|مذهب|مذاهب|باب|ابواب|كتاب(?!\s+الله)|كتب|صحه|سند|اسناد|راوي|رواه|رواته)(?=\s|$)/u;
const PRAISE = /^(?:(?:ال)?(?:فضل|فضايل|فضائل|اهميه|ثواب|اجر|الترغيب في|الحث علي|موضوع|مكانه|منزله|وجوب|النهي عن|التحذير من|ذم|تحريم)\s+)+/u;
// (their source and their standing are in the brackets of each: a request that adds "with its source" is a request for hadiths)
const WITH_SOURCE = /\s+(?:مع|و)\s*(?:ذكر\s+)?(?:ال)?(?:تخريج|تخريجها|تخريجه|مصدر|مصدرها|مصدره|مصادر|مصادرها|درجتها|درجته|درجه)$/u;
const SMALL = new Set(['في', 'عن', 'علي', 'الي', 'من', 'بين', 'مع', 'او', 'ثم', 'ان', 'بعد', 'قبل', 'عند', 'كل', 'ما', 'لا', 'ذي', 'ذو', 'هذا', 'هذه']);
/**
 * null, or what is asked: { matter, words, few, sound }. `merit`: its merit is what is asked of; `two`: the hadiths of the two sound books; `few`: a hadith is asked for and not hadiths. `matter`: the matter's words as they are asked of the hadith books; `words`: each of them alone, for where the books refuse or do not have them together; `sound`: only the sound
 * ones are asked. One question alone: a message with a second question mark, a quoted text or a line of its own is not read here.
 */
export function hadithsAsked(question) {
  const raw = String(question || '').replace(/\s+/gu, ' ').trim(); if (!raw || raw.length > 160 || /[«»"“”:]/u.test(raw) || (raw.match(/[؟?]/gu) || []).length > 1 || /[؟?.]\s*\S/u.test(raw.replace(/[؟?.!،\s]+$/u, ''))) return null;
  const plain = plainOf(raw).replace(WITH_SOURCE, ''); const got = ASKS.exec(plain); if (!got || MORE.test(' ' + got[2])) return null;
  const matter = got[2].replace(PRAISE, '').trim(); const words = [...new Set(matter.split(' ').filter((w) => w.length > 1 && !SMALL.has(w) && !/^و?(?:فضل|فضايل|ثواب|اجر|النهي|ذم)$/u.test(w)))];
  if (!words.length || words.length > 6) return null;
  const asked = plain.slice(0, plain.length - got[2].length);
  const merit = /^(?:(?:ال)?(?:فضل|فضايل|فضائل|ثواب|اجر|الترغيب في|الحث علي)\s)/u.test(got[2]);
  return { matter: words.join(' '), words, merit, two: !!got[1], few: !/(?:^|\s)(?:ال)?(?:احاديث|حديثين)(?=\s)/u.test(asked), sound: /(?:^|\s)(?:ال)?(?:صحيحه|صحيح|صحيحا|ثابته|ثابت|ثابتا|اصح|صحت|صح|ثبتت)(?=\s|$)/u.test(asked) };
}

export const HADITH_ROWS = 14;
const EACH = 8;
/**
 * The hadith books asked of the matter. `ask(query, bookIds, cap)` -> its rows, best first. The matter whole of both sets, side by side; a set that gives nothing -- the library refuses words it holds too often, and has no page
 * where the words do not stand together -- is asked each word alone, the rows that hold more of the matter first. -> the rows: the two sound books' and the others' in turn, HADITH_ROWS at the most.
 */
export async function hadithRowsOf({ matter, words, merit = false, two = false }, ask) {
  const once = (rows) => { const seen = new Set(); return rows.filter((row) => { const id = row && (row.recordId || row.text); if (!id || seen.has(id)) return false; seen.add(id); return true; }); };
  const inTurn = (lists) => once(Array.from({ length: EACH }, (_, i) => lists.map((list) => list[i])).flat());
  const of = async (books, chapter) => {
    // (the merit of a thing: the books' own chapters of it in turn with its pages -- MEASURED: "alms" alone brings who may take them)
    const [chapters, all] = await Promise.all([merit ? ask(chapter + ' ' + matter, books, EACH) : [], ask(matter, books, EACH)]); const whole = inTurn([chapters, all]).slice(0, EACH); if (whole.length || words.length < 2) return whole;
    const lists = await Promise.all(words.slice(0, 4).map((word) => ask(word, books, EACH)));
    const alone = inTurn(lists); // (each word's in turn: the commonest does not take every place)
    const holds = (row) => { const text = ' ' + plainOf(row.fullText || row.text) + ' '; return words.filter((word) => text.includes(word.replace(/^ال/u, ''))).length; };
    return alone.map((row, i) => ({ row, i, n: holds(row) })).sort((a, b) => b.n - a.n || a.i - b.i).map((one) => one.row).slice(0, EACH);
  };
  const [sound, others] = await Promise.all([of([...HADITH_SOUND_BOOKS], 'فضل'), two ? [] : of([...HADITH_MATTER_BOOKS], 'الترغيب')]); const out = [];
  for (let i = 0; i < EACH; i += 1) for (const list of [sound, others]) if (list[i] && out.length < HADITH_ROWS) out.push(list[i]);
  return out;
}

const WEAK = /(?:^|\s)(?:و|ف)?(?:ضعيف|ضعيفه|ضعفه|ضعفها|منكر|موضوع|باطل|لا يثبت|لا يصح|لا اصل له|واه|متروك|اسناده ضعيف)(?=\s|$)/u;
/** Do the brackets of a told hadith carry a weak ruling? Read of the round brackets alone, never of the hadith's own words. */
export function weakInBrackets(text) { return [...String(text || '').matchAll(/\(([^()]{2,400})\)/gu)].some((one) => WEAK.test(' ' + plainOf(one[1]))); }

/** The most hadiths of a run in the brief setting (addendum 3); 0: no count. */
export const HADITHS_MOST = 10;
/** ... and where one hadith was asked for, in every setting (addendum 4: "one or a few, nearest first"). */
export const HADITHS_FEW = 3;
const NARRATES = /(?:^|\s)(?:و|ف)?(?:عن|قال|قالت|سمعت|يقول|حدثنا|رضي|انه|انها)(?=\s|$)/u;
/** Does a line that ends on a colon lead into the hadith under it (who narrates it), rather than open the reply? */
export function leadsToHadith(line) { const plain = plainOf(line); return /[:\uff1a]\s*$/u.test(String(line || '')) && NARRATES.test(plain) && !/(?:^|\s)(?:ال)?احاديث(?=\s|$)/u.test(plain); }
