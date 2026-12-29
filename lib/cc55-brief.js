// lib/cc55-brief.js -- ORDER CC55 (2026-12-29): THE BRIEF SETTING ANSWERS FROM THE FIRST OF THE OWNER'S LIST WHO HAS THE MATTER. Pure; it reads no switch: the caller does (lib/cures.js CC55_BRIEF_ORDER, off where
// it is not set). THE ONE SEAT of the list (lib/data/brief-order.json: the owner's order, with the ids). Nothing here is read by "detailed", by "scholar", by a spoken turn or by any band but the adult's.
//
// THE OWNER (28 Dec 2026, 19:45 and 23:15 Kuwait): in the brief setting Ezik goes down the list and answers from the first who has the matter; where none has it, it goes outside the order to the rest of its sources; one
// ruling, and no disagreement is told; and THE GATES ARE NOT SHUT: a reader who asks for a scholar by name, a school, a book or the scholars' views gets what he asked for.
//
// WHICH TURNS (briefGate). The question's own words and the reading's closed words both speak, and where they differ the gate stays OPEN: the turn is the turn of before. The words can open it (briefOpenByWords: a scholar,
// a school, a book, the views, the evidence alone, a hadith, tafsir, a length named, a meaning, a person or an event); only the reading can say that a ruling is asked, or how a thing is done (kind `ruling` or `manner`).
import DATA from './data/brief-order.json' with { type: 'json' };
import { FATWA_SCHOLARS } from './fatwa-contract.js';
import { ROSTER } from './policy/entities.js';
import { normalizeArabic } from './route-classify.js';
import { madhhabsAsked, asksGradeWord } from './completion-ledger.js';
import { attributedBooks, SHORT_NAMES } from './named-books.js';
import { bookIdOf } from './free-brain/compiled-fatwa-books.js';
import { menAskedAbout } from './cc52b-asked.js';

export const BRIEF_ORDER = Object.freeze((Array.isArray(DATA.order) ? DATA.order : []).map((e) => Object.freeze({
  place: Number(e.place), name: String(e.name), store: Object.freeze((e.store || []).map(String)), books: Object.freeze((e.books || []).map(String)),
})));
/** The place outside the order, as the log says it: the man who answered is not of the list. */
export const BRIEF_OUTSIDE = BRIEF_ORDER.length + 1;
/** The men of the list who are asked by themselves: those the fatwa store holds, in the owner's order: [{ place, id }]. */
export const BRIEF_MEN = Object.freeze(BRIEF_ORDER.flatMap((e) => e.store.filter((id) => FATWA_SCHOLARS.some((s) => s.id === id)).map((id) => Object.freeze({ place: e.place, id }))));
/** The books of the library that are the word of one of the list: [{ place, ids }]. */
export const BRIEF_BOOKS = Object.freeze(BRIEF_ORDER.filter((e) => e.books.length).map((e) => Object.freeze({ place: e.place, ids: e.books })));

/** The place in the list of the man whose word a row is, by the row's own fields (a fatwa's scholar id, a library passage's book); 0: of none of them. */
export function briefPlaceOf(row) {
  if (!row || typeof row !== 'object') return 0;
  if (row.kind === 'fatwa') { const id = String(row.scholarId || ''); const e = id ? BRIEF_ORDER.find((x) => x.store.includes(id)) : null; return e ? e.place : 0; }
  if (row.kind === 'lib_book') { const id = bookIdOf(row.recordId); const e = id ? BRIEF_ORDER.find((x) => x.books.includes(id)) : null; return e ? e.place : 0; }
  return 0;
}

// -- HOW DEEP EACH IS READ (CC55-evidence/A-MEASURE.md; eighty-two questions, every page counted was read) --
// A man's one search hands twelve pages in the service's order: depth costs no request. The page that answers is among Ibn Baz's first two on 55 of the 62 questions he answers and among his first four on 60; Ibn
// Uthaymin's 43 and 49 of 52; the Committee's two books 35 and 46 of 47. The request's own measure is its letters (18,000): a first page of every man, then the first three of the list down to BRIEF_DEEP, then the second
// page of the others, down the list, until it is full -- so whoever loses a page to the measure is the lowest.
export const BRIEF_DEEP = 4;
export const BRIEF_DEPTH = 2;
const DEEP_PLACES = 3;
/** The order in which the pages of the list are put before the judge: [{ list, at }], `lists`: [{ place, book }] in the owner's order (`book`: a list of a book's passages). */
export function briefPageOrder(lists) {
  const all = lists.map((l, i) => ({ ...l, i })); const out = all.map(({ i }) => ({ list: i, at: 0 }));
  const deep = all.filter((l) => l.place <= DEEP_PLACES);
  for (let at = 1; at < BRIEF_DEEP; at += 1) for (const l of deep) if (at < (l.short ? BRIEF_DEPTH : BRIEF_DEEP)) out.push({ list: l.i, at });
  for (let at = 1; at < BRIEF_DEPTH; at += 1) for (const l of all) if (l.place > DEEP_PLACES) out.push({ list: l.i, at });
  return out;
}

// -- THE GATE --
/** Why a turn is the turn of before: the closed words of the log ('' : it is not -- the list is gone down). */
export const BRIEF_GATES = Object.freeze(['off', 'setting', 'turn', 'reading', 'followup', 'kind', 'needs', 'length', 'scholar', 'school', 'book', 'views', 'evidence', 'hadith', 'tafsir', 'meaning', 'person', 'unjudged']);
const P = '(?:^|\\s)(?:[وف])?'; const E = '(?=\\s|$)';
const re = (body) => new RegExp(P + '(?:' + body + ')' + E, 'u');
const AL = '(?:ال|لل|بال|وال)?';
// a man's name: two words or more anywhere in the question; one word where it is no other noun
const NAMES = (() => {
  const all = new Set(); const add = (a) => { const n = normalizeArabic(a); if (n) all.add(n); };
  for (const s of FATWA_SCHOLARS) for (const a of [...s.aliases, s.name, s.formalName]) add(a);
  for (const r of ROSTER) if (r.targetType === 'person' || r.targetType === 'institution') for (const a of [...(r.aliases || []), r.display]) add(a);
  const NOUNS = new Set(['مسلم', 'مالك', 'السبت', 'الخميس', 'العباد', 'المصلح'].map((w) => normalizeArabic(w)));
  return [...all].filter((n) => !NOUNS.has(n));
})();
const TITLED = re('(?:الشيخ|شيخنا|شيخ الاسلام|العلامه|فضيله|سماحه|الدكتور|الداعيه|المفتي|الحافظ|المحدث|الفقيه)\\s+(?!الكبير|الهرم|المسن|العاجز|الفاني|المريض)\\S+');
const VIEW_OF = re('(?:راي|قول|فتوي|مذهب|كلام|اختيار|ترجيح)\\s+(?:الامام\\s+|الصحابي\\s+|سيدنا\\s+)?(?:ابن|ابي|ابو|ابا|عمر|عايشه|عايشه|علي بن|عثمان بن|معاذ|انس)');
const SCHOOL = re(AL + '(?:مذهب|مذاهب|مذهبي|حنفيه|احناف|مالكيه|شافعيه|حنابله|ظاهريه|جعفري|جعفريه|اباضيه|زيديه)');
const SCHOOL_WORD = re('ال(?:قول|راي|مذهب|فقه|حكم)\\s+(?:ال)(?:شافعي|مالكي|حنفي|حنبلي|ظاهري)');
const BOOK = re('(?:ال|ب|بال|لل)?(?:كتاب|كتابه)|(?:فتاوي\\s+)?نور علي الدرب|(?:ال)?موسوعه|(?:ال)?صحيحين');
const BOOK_COMMON = new Set(['المجموع', 'الفروع', 'المنهاج', 'الأذكار', 'الإنصاف', 'المبسوط', 'المدونة'].map((n) => normalizeArabic(n))); // (names that are ordinary words: only a frame makes them a book -- attributedBooks)
const SHORT = SHORT_NAMES.map((n) => normalizeArabic(n)).filter((n) => !BOOK_COMMON.has(n));
const PEOPLE = '(?:اهل العلم|العلماء|علماء|الفقهاء|فقهاء|الايمه|ايمه|السلف|الصحابه|الجمهور|جمهور|المفتين|المفتون|المشايخ|الشيوخ|المجامع|المعاصرين)';
const VIEWS = re('(?:ال|ب|بال|لل)?(?:خلاف|اختلاف|خلافات|اقوال|اراء|ارا|راجح|ارجح|قولان|قولين|رايان|رايين)|راجحه|اختلف|اختلفوا|يختلف العلماء|مختلف فيه[ا]?|مختلف|جمهور|الجمهور|اجماع|الاجماع|اجمع|اجمعوا'
  + '|(?:راي|قول|كلام|فتاوي|موقف|ماذا قال|ماذا يقول|قال|يقول|ذكر|افتي|عند)\\s+(?:بعض\\s+|اكثر\\s+|كبار\\s+|احد\\s+(?:من\\s+)?)?' + PEOPLE + '|' + '(?:احد|بعض|اكثر|معظم)\\s+(?:من\\s+)?' + PEOPLE
  + '|(?:ال)?(?:راي|قول)\\s+(?:ال)?(?:اخر|ثاني|ثان|مخالف|مقابل|اخري)|اراء اخري|غير هذا (?:ال)?(?:راي|قول)|(?:هل\\s+)?(?:هناك|يوجد|فيه|في)\\s+(?:راي|قول)');
const WHO_SAID = new RegExp('(?:^|[.؟?!،؛]\\s*)(?:[وف])?من\\s+(?:هو\\s+)?(?:الذي\\s+|الذين\\s+)?(?:قال|يقول|قالوا|افتي|اجاز|يجيز|اجازه|اباح|حرم|حرمه|منع|يمنع|خالف|خالفه|يخالف)' + E, 'u');
const PROOF_ASKED = '(?:ما|هات|هاتوا|اذكر|اذكروا|اعطني|اعطيني|عطني|عطيني|ابي|ابغي|اريد|بين|وش|شنو|ايش|اين|وين|هل|لدي)\\s+(?:\\S+\\s+){0,2}?(?:ال)?(?:دليل|ادله|دليلكم|دليلهم|دليله|دليلها|حجه|براهين|برهان)';
const PROOF = re(PROOF_ASKED);
const RULING = re('(?:ما|وش|ايش|شنو|الحكم|حكم|احكام|يجوز|تجوز|جايز|جايزه|حلال|حرام|يحرم|تحرم|محرم|يصح|تصح|صحيحه|يجب|تجب|يلزم|تلزم|يلزمني|واجب)(?:\\s+حكم)?');
const HADITH = re('(?:ال|ب|بال|لل|ل)?(?:حديث|حديثا|احاديث)|رواه|رواها|راويه|راوي|الراوي|(?:ال)?(?:سند|اسناد|تخريج)|سنده|اسناده|خرجه|اخرجه');
const TAFSIR = re('(?:ال|ب|بال|لل|ل)?تفسير|فسر|فسروا|تفسر|سبب نزول|اسباب (?:ال)?نزول|قوله تعالي|قال تعالي|(?:معني|المراد ب|اعراب)\\s*(?:ايه|الايه|سوره|ايات)');
const LENGTH = re('(?:ب|بال|ال)?(?:تفصيل|تفاصيل|اختصار|ايجاز)|مفصل|مفصله|مفصلا|فصل لي|مختصر|مختصره|مختصرا|اختصر|موجز|موجزه|موجزا|اشرح|اشرحوا|بشرح|شرح|بكلمه|بسطر|بسطرين|توسع|استفض');
const MEANING = re('(?:ال)?معني|معناه|معناها|(?:ما|ماذا)\\s+(?:المقصود|المراد|يقصد|يعني)|المقصود ب\\S+|تعريف|عرف لي|عرفوا|(?:ال)?فرق|(?:ال)?فروق|(?:ال)?حكمه من|الحكمه');
const PERSON = re('من هو|من هي|من هما|من كان|من كانت|متي (?:ولد|توفي|مات|وقعت|حدثت|نزلت|كانت|اسلم)|اين (?:ولد|دفن|وقعت)|(?:ال)?(?:غزوه|معركه)|(?:اذكر|احك|احكي|حدثني|ما|هات|اسرد|سولف)\\s+(?:\\S+\\s+)?(?:قصه|سيره|قصص)|(?:ما\\s+)?(?:فضل|فضايل|فضيله)|ما ثواب|وش فضل');

/**
 * What the reader's own words say against going down the list: a closed word of BRIEF_GATES, or ''. They never say that a ruling is asked: the reading does. `requested`: the names a caller found by another road
 * (the plan's: api/ask.js) -- any name opens the gate.
 */
export function briefOpenByWords(question, { requested = '' } = {}) {
  const raw = String(question || ''); const q = normalizeArabic(raw.replace(/[«»"“”'‘’()[\]{}،؛:.؟?!…\-–—/\\*#]+/gu, ' ')); if (!q) return 'turn';
  const spaced = ' ' + q + ' '; const holds = (n) => spaced.includes(' ' + n + ' ') || spaced.includes(' و' + n + ' ') || spaced.includes(' ل' + n + ' ') || spaced.includes(' ف' + n + ' ');
  if (SCHOOL_WORD.test(q)) return 'school'; // («أعطني القول الشافعي»: the school, and no man)
  if (String(requested || '').trim() || NAMES.some(holds) || menAskedAbout(raw, { request: true }).length || TITLED.test(q) || VIEW_OF.test(q)) return 'scholar';
  if (madhhabsAsked(raw).length || SCHOOL.test(q)) return 'school';
  if (BOOK.test(q) || SHORT.some(holds) || attributedBooks(raw).length) return 'book';
  const clauses = normalizeArabicClauses(raw);
  if (VIEWS.test(q) || clauses.some((c) => WHO_SAID.test(c))) return 'views';
  if (HADITH.test(q) || asksGradeWord(raw)) return 'hadith';
  if (TAFSIR.test(q)) return 'tafsir';
  const proof = PROOF.exec(q); if (proof && !RULING.test(q.slice(0, proof.index))) return 'evidence';
  if (LENGTH.test(q)) return 'length';
  if (MEANING.test(q)) return 'meaning';
  if (PERSON.test(q)) return 'person';
  return '';
}
const normalizeArabicClauses = (raw) => String(raw || '').split(/[.؟?!،؛\n]+/u).map((c) => normalizeArabic(c)).filter(Boolean);

const KINDS = new Set(['ruling', 'manner']); // «what is ruled», «how is it done»: lib/request-plan.js PLAN_KINDS
const NEEDS = new Set(['ruling', 'evidence', 'reason', 'steps', 'conditions', 'list', 'count', 'text', 'virtue']); // what a question on a ruling may need beside it, from one man's word: PLAN_NEEDS
/**
 * What the reading's closed words say against it: a word of BRIEF_GATES, or ''. `parts`: what it wrote of each part the writer answers ({ kind, needs }); none: the reading was lost, and the turn is the turn of before.
 * `followup`: the message cannot be understood without what stands before it. `c`: the plan's constraints where they are known (schools, a scholar, a book, collections). `forms`: the form it named.
 */
export function briefOpenByReading({ parts = null, followup = false, c = null, forms = [] } = {}) {
  const list = (Array.isArray(parts) ? parts : []).filter((p) => p && typeof p === 'object' && p.kind);
  if (!list.length) return 'reading';
  if (followup) return 'followup';
  if (c && typeof c === 'object') {
    if (String(c.scholar || '').trim()) return 'scholar';
    if (Array.isArray(c.schools) && c.schools.length) return 'school';
    if (String(c.book || '').trim()) return 'book';
    if ((Array.isArray(c.coll) && c.coll.length) || c.sahih === true || c.all === true) return 'hadith';
  }
  const named = [...(Array.isArray(forms) ? forms : []), ...(c && Array.isArray(c.form) ? c.form : [])];
  if (named.includes('brief') || named.includes('detailed')) return 'length';
  if (list.some((p) => !KINDS.has(p.kind))) return 'kind';
  if (list.some((p) => (Array.isArray(p.needs) ? p.needs : []).some((need) => !NEEDS.has(need)) || (Array.isArray(p.source) ? p.source : []).some((s) => s === 'school' || s === 'takhrij'))) return 'needs';
  return '';
}
