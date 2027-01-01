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
import { seniorMemberOf } from './senior-scholars.js';
import { comparativeBook } from './madhhab-books.js';
import { ladderRowFor } from './takhrij-ladder.js';
import { clausesOf, withoutAddress, speaksOfAnswer, isRulingWord } from './cc57-matter.js';

export const BRIEF_ORDER = Object.freeze((Array.isArray(DATA.order) ? DATA.order : []).map((e) => Object.freeze({
  place: Number(e.place), name: String(e.name), store: Object.freeze((e.store || []).map(String)), books: Object.freeze((e.books || []).map(String)),
})));
/** The place outside the order, as the log says it: the man who answered is not of the list. */
export const BRIEF_OUTSIDE = BRIEF_ORDER.length + 1;
/** Is this row one of his? By the page's own id: the release is handed copies of the rows (MEASURED, CC55-evidence/U4-MEASURE.md: by the object itself no row of thirty whole turns was his, and no name was written). */
export function briefRowsHis(rows) { const idOf = (row) => String((row && (row.recordId || row.url)) || ''); const his = new Set((rows || []).map(idOf).filter(Boolean)); return (row) => (rows || []).includes(row) || his.has(idOf(row)); }
/** The name a chosen man is told of by: the list's own (a site that is one man's word: the man), or his the roster has, or his row's. */
export function briefNameOf(place, sayer = '') { const e = BRIEF_ORDER.find((x) => x.place === place); if (e) return (/\(([^()]+)\)\s*$/u.exec(e.name) || ['', e.name])[1]; return String(sayer || '').trim(); }
/** The men of the list who are asked by themselves: those the fatwa store holds, in the owner's order: [{ place, id }]. */
export const BRIEF_MEN = Object.freeze(BRIEF_ORDER.flatMap((e) => e.store.filter((id) => FATWA_SCHOLARS.some((s) => s.id === id)).map((id) => Object.freeze({ place: e.place, id }))));
/** The books of the library that are the word of one of the list: [{ place, ids }]. */
export const BRIEF_BOOKS = Object.freeze(BRIEF_ORDER.filter((e) => e.books.length).map((e) => Object.freeze({ place: e.place, ids: e.books })));

// CC55 U3 (2026-12-29): WHOSE PAGE IS IT? MEASURED (LIVE43 question 5; CC55-evidence/U3-MEASURE.md): the page the Committee was chosen by is filed under the Committee and signed at its end by the shaykh al-Munajjid: it brings Ibn
// Qudama's, al-Nawawi's and Ibn `Uthaymin's words, and the Committee's in one line on another matter. Of 1,666 pages filed under the Committee 116 stand in books that are not its own, and 48 of them are not signed by it; five each of Ibn Baz's
// and Ibn `Uthaymin's stand in another man's lessons. THE RULE: a page that stands in a book of somebody else (a man of the roster, or the site of questions and answers) is his it is filed under only where it closes on his name; else it is nobody's here:
// it chooses no man, and is not handed over as his.
const SITE = normalizeArabic('الإسلام سؤال وجواب'); const SITE_OF = 'almunajjid'; // (the one book of the store that is named by no man's name; the site is its own shaykh's)
const CLOSE = /(?:(?:الاسلام )?س[وؤ]ال وجواب|(?:فضيله )?(?:الشيخ )?محمد (?:بن )?صالح المنجد|جميع الحقوق محفوظه(?: لموقع)?|فتاوي اسلاميه|https?\S*|www\S*|والله اعلم|[\s\p{N}\p{P}\p{S}])+$/u;
const MEMBERS = /(?:عضو|الرييس|رييس|نايب)[\s\S]{0,220}$/u;
const spaced = (text) => ' ' + normalizeArabic(String(text || '').replace(/[\u064b-\u0652\u0640]/gu, '')).replace(/\s+/gu, ' ').trim() + ' ';
/** Is this fatwa the word of the man it is filed under, by the book it stands in and by whom it closes on? */
export function hisOwnPage(row) {
  if (!row || row.kind !== 'fatwa' || !row.collectionName) return true;
  const id = String(row.scholarId || ''); const book = spaced(row.collectionName); const named = FATWA_SCHOLARS.filter((one) => one.aliases.some((alias) => book.includes(' ' + alias + ' ')));
  if (named.some((one) => one.id === id) || !(named.length || (book.includes(SITE) && id !== SITE_OF))) return true;
  const him = FATWA_SCHOLARS.find((one) => one.id === id); if (!him) return false;
  const text = spaced(row.fullText || row.text).replace(CLOSE, ' ').replace(MEMBERS, ' ').replace(/(?:[\s\p{N}\p{P}\p{S}]|(?<!\p{L})(?:ج|ص|المجلد|الصفحه|رقم)(?!\p{L}))+$/gu, ' ').trimEnd();
  return him.aliases.some((alias) => { const at = text.lastIndexOf(' ' + alias); return at >= 0 && /^(?: للبحوث(?: العلميه)?(?: و?الافتاء)*)?$/u.test(text.slice(at + 1 + alias.length)); });
}

/**
 * The place in the list of the man whose word a row is, by the row's own fields (a fatwa's scholar id; a library passage's book: one the list names, or one the owner's roster joins to him as its AUTHOR,
 * lib/senior-scholars.js, never as the compiler of other men's fatwas); 0: of none of them. MEASURED (CC55-evidence/B-MEASURE.md): on four of the 282 judged turns Ibn Baz has the matter in his own collected fatwas alone.
 */
export function briefPlaceOf(row) {
  if (!row || typeof row !== 'object') return 0;
  if (!hisOwnPage(row)) return 0;
  if (row.kind === 'fatwa') { const id = String(row.scholarId || ''); const e = id ? BRIEF_ORDER.find((x) => x.store.includes(id)) : null; return e ? e.place : 0; }
  if (row.kind === 'lib_book') {
    const id = bookIdOf(row.recordId); const e = id ? BRIEF_ORDER.find((x) => x.books.includes(id)) : null; if (e) return e.place;
    const man = seniorMemberOf(row); const own = man ? BRIEF_ORDER.find((x) => x.store.some((one) => man.fatwa.includes(one))) : null; return own ? own.place : 0;
  }
  return 0;
}

/**
 * CC55 B: THE FIRST WHO HAS THE MATTER. `rows`: the rows the judge kept for ONE question, in the judge's order (without one, the gathering's); `isDirect`: did the judge call it direct -- the words of the row ask or answer the
 * very question; `sayerOf`: one key a sayer (lib/bw2-units.js sayerKeyOf). A row that is only kept is near and chooses nobody. Down the list, the first man with a direct row; the order is the owner's and not the judge's.
 * Where none of them has one: outside the order, the first direct row, in the judge's order, that is ONE MAN'S WORD -- a fatwa, or a book of a named author -- and its sayer. Not the encyclopedia and not a comparative
 * book (they tell the views of many: to be told one of them would be the writer's own choice between them), not a book of hadith, not a collection of many men's fatwas, not a lesson (its row is a title).
 * -> { place, rows, first } | null: his rows, the direct first and then those that explain or restrict them, each in the judge's order; `first`: his first row in the judge's order. null: nobody -- the turn is as it was.
 */
export function briefChoice(rows, { isDirect = () => false, sayerOf = () => '' } = {}) {
  // (a lesson goes with its man's rows where it hands a passage of his to be understood by, and chooses nobody)
  const lessonOf = (row) => { const man = row.kind === 'lesson' && row.use === 'understanding' && String(row.fullText || row.text || '').trim() ? seniorMemberOf(row) : null; const own = man ? BRIEF_ORDER.find((x) => x.store.some((one) => man.fatwa.includes(one))) : null; return own ? own.place : 0; };
  const all = (Array.isArray(rows) ? rows : []).filter((row) => row && (row.kind === 'fatwa' || row.kind === 'lib_book' || lessonOf(row) > 0)); const direct = all.filter((row) => row.kind !== 'lesson' && isDirect(row));
  const place = Math.min(BRIEF_OUTSIDE, ...direct.map(briefPlaceOf).filter((n) => n > 0));
  let own = [];
  if (place < BRIEF_OUTSIDE) own = all.filter((row) => (briefPlaceOf(row) || lessonOf(row)) === place);
  else {
    const oneMans = (row) => hisOwnPage(row) && /^man:/u.test(sayerOf(row)) && !comparativeBook(row) && !ladderRowFor(row.subjectId || bookIdOf(row.recordId));
    const one = direct.find(oneMans); if (!one) return null;
    own = all.filter((row) => row.kind !== 'lesson' && oneMans(row) && sayerOf(row) === sayerOf(one));
  }
  return { place, rows: [...own.filter((row) => direct.includes(row)), ...own.filter((row) => !direct.includes(row))], first: own[0] };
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
export const BRIEF_GATES = Object.freeze(['off', 'setting', 'turn', 'reading', 'followup', 'kind', 'needs', 'length', 'scholar', 'school', 'book', 'views', 'evidence', 'hadith', 'tafsir', 'meaning', 'person', 'unjudged', 'nobody']);
/**
 * CC55 E: WHAT THE LOG SAYS OF THE LIST, in closed words and numbers alone. `gate`: a word of BRIEF_GATES, or '' -- the list was gone down; `places`: of each question of the turn the place of the man who answers it (1 to 10; 11: from
 * outside the order; 0: nobody, the question is as it was); `kept`, `direct`: the judge's whole word, before the choice. -> briefPlace (a number for each question; [0] where the gate was open), briefGate (where it was open: why), and where
 * the list was gone down briefKept and briefDirect: how many of the ten had a row he kept, and how many one he called direct. Never a name, an id, a title or a word of the question.
 */
export function briefLog({ gate = '', places = [], kept = [], direct = [] } = {}) {
  const men = (rows) => new Set((Array.isArray(rows) ? rows : []).map(briefPlaceOf).filter((n) => n > 0)).size;
  const at = (Array.isArray(places) ? places : []).map((n) => (Number.isInteger(n) && n >= 0 && n <= BRIEF_OUTSIDE ? n : 0)); const word = BRIEF_GATES.includes(gate) ? gate : (at.some((n) => n > 0) ? '' : 'nobody');
  const counts = word === '' || word === 'nobody' ? { briefKept: men(kept), briefDirect: men(direct) } : {};
  return { briefPlace: word === '' ? at : [0], ...(word ? { briefGate: word } : {}), ...counts };
}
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
// A MAN OF NO LIST (CC55-evidence/D-GATES.md: ten men of the books by six forms: 12 of 60 opened it before, 60 after; none of the 282 judged turns nor of the ninety-two questions of the bench moved): read by the form alone.
// "the saying of", "according to" and a name of descent (al-...i); "the view of" and anybody but the religion; and one set before the question ("so-and-so, what does he say of ...").
const DESCENT = /(?:^|\s)[\u0648\u0641]?(?:\u0642\u0648\u0644|\u0641\u062a\u0648\u0649|\u0641\u062a\u0627\u0648\u0649|\u0643\u0644\u0627\u0645|\u0627\u062e\u062a\u064a\u0627\u0631|\u062a\u0631\u062c\u064a\u062d|\u0645\u0648\u0642\u0641|\u0639\u0646\u062f)\s+(?:\u0627\u0644[\u0625\u0627]\u0645\u0627\u0645\s+)?\u0627\u0644[^\s]{3,}\u064a(?=\s|$)/u;
const HIS_VIEW = re('(?:راي)\\s+(?!(?:ال)?(?:دين|شرع|اسلام|شريع|سنه))\\S+');
const SET_BEFORE = new RegExp('^\\S+(?:\\s+\\S+){0,3}?\\s+(?:وش|ايش|شنو|شو|ماذا|ما)\\s+(?:يقول|قال|راي|رايه|قوله|يري|افتي|يفتي)\\s+(?:في|عن|ب\\S+|بخصوص|حول)' + E, 'u');
const SCHOOL = re(AL + '(?:مذهب|مذاهب|مذهبي|حنفيه|احناف|مالكيه|شافعيه|حنابله|ظاهريه|جعفري|جعفريه|اباضيه|زيديه)');
const SCHOOL_WORD = re('ال(?:قول|راي|مذهب|فقه|حكم)\\s+(?:ال)(?:شافعي|مالكي|حنفي|حنبلي|ظاهري)');
const BOOK = re('(?:ال|ب|بال|لل)?(?:كتاب|كتابه)|(?:فتاوي\\s+)?نور علي الدرب|(?:ال)?موسوعه|(?:ال)?صحيحين');
const BOOK_COMMON = new Set(['المجموع', 'الفروع', 'المنهاج', 'الأذكار', 'الإنصاف', 'المبسوط', 'المدونة'].map((n) => normalizeArabic(n))); // (names that are ordinary words: only a frame makes them a book -- attributedBooks)
const SHORT = SHORT_NAMES.map((n) => normalizeArabic(n)).filter((n) => !BOOK_COMMON.has(n));
const PEOPLE = '(?:اهل العلم|العلماء|علماء|الفقهاء|فقهاء|الايمه|ايمه|السلف|الصحابه|الجمهور|جمهور|المفتين|المفتون|المشايخ|الشيوخ|المجامع|المعاصرين)';
const VIEWS = re('(?:ال|ب|بال|لل)?(?:خلاف|اختلاف|خلافات|اقوال|اراء|ارا|راجح|ارجح|قولان|قولين|رايان|رايين)|راجحه|اختلف|اختلفوا|يختلف العلماء|مختلف فيه[ا]?|مختلف|جمهور|الجمهور|اجماع|الاجماع|اجمعوا|اجمع\\s+(?:عليه|عليها|علي|العلماء|علماء|اهل\\s+(?:العلم|السنه|الاسلام|المله|القبله|التفسير|الحديث|الفقه)|الفقهاء|الايمه|الصحابه|السلف|المفسرون|المحدثون|المسلمون|المسلمين|الناس)'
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
export function briefOpenByWords(question, { requested = '', matter = false } = {}) {
  const raw = String(question || ''); const q = normalizeArabic(raw.replace(/[«»"“”'‘’()[\]{}،؛:.؟?!…\-–—/\\*#]+/gu, ' ')); if (!q) return 'turn';
  if (matter === true) return openByWordsOfAnswer(raw, q, requested); // CC57 G
  const spaced = ' ' + q + ' '; const holds = (n) => spaced.includes(' ' + n + ' ') || spaced.includes(' و' + n + ' ') || spaced.includes(' ل' + n + ' ') || spaced.includes(' ف' + n + ' ');
  if (SCHOOL_WORD.test(q)) return 'school'; // («أعطني القول الشافعي»: the school, and no man)
  if (String(requested || '').trim() || NAMES.some(holds) || menAskedAbout(raw, { request: true }).length || TITLED.test(q) || VIEW_OF.test(q)) return 'scholar';
  if (madhhabsAsked(raw).length || SCHOOL.test(q)) return 'school';
  const bare = raw.replace(/\p{M}+/gu, ''); const plain = bare.replace(/[^\p{L}\s]+/gu, ' ').trim();
  const ofMan = DESCENT.test(plain) || HIS_VIEW.test(q) || SET_BEFORE.test(q);
  // («كتابة» the act of writing, which the folded letters read as «كتابه» "his book")
  const written = bare.replace(/[^\s]*\u0643\u062a\u0627\u0628\u0629(?=[^\p{L}]|$)/gu, ' ').replace(/[^\p{L}\s]+/gu, ' ');
  if (BOOK.test(normalizeArabic(written)) || SHORT.some(holds) || attributedBooks(raw).length) return 'book';
  const clauses = normalizeArabicClauses(raw);
  if (ofMan && !VIEWS.test(q)) return 'scholar';
  if (VIEWS.test(q) || clauses.some((c) => WHO_SAID.test(c))) return 'views';
  if (HADITH.test(q) || asksGradeWord(raw)) return 'hadith';
  if (TAFSIR.test(q)) return 'tafsir';
  const proof = PROOF.exec(q); if (proof && !RULING.test(q.slice(0, proof.index))) return 'evidence';
  if (LENGTH.test(q)) return 'length';
  if (MEANING.test(q)) return 'meaning';
  if (PERSON.test(q)) return 'person';
  return '';
}
// CC57 G (2027-01-01): THE SAME GATES, EACH WORD READ BY THE FRAME IT STANDS IN (lib/cc57-matter.js). MEASURED (CC57-evidence/G-MEASURE.md): the words above are right where they speak of the answer asked for and wrong where they
// are words of the matter («طلق زوجته بالثلاث بكلمة واحدة», «طعام أهل الكتاب», «الحديث مع خطيبي», «حدث خلاف بينه وبين زوجته») or a bare address («فضيلة الشيخ، ما حكم ...»). The order of the gates, their patterns and their words are
// those above; a gate opens here only where it opens above AND one of its words is not a word of the matter. So this reading only ever shuts a gate; it opens none, and it changes no gate's word but to a later gate's or to ''.
// What is read by its frame: a title (a name must follow it), «رأي» (the noun, not «رأى» the verb, and not «رأي فضيلتكم»), the bare words of a school, a book, the views, a hadith, tafsir, a length, a meaning, a person, and «حجة».
// What is not: a man's name, a school's own name (lib/completion-ledger.js madhhabsAsked), a book's title, the framed forms («قول العلماء», «ما الفرق», «من هو», «قوله تعالى»), a grade asked of a hadith, and the words of manner
// («بالتفصيل», «باختصار»).
const GL = (body) => new RegExp(P + '(?:' + body + ')' + E, 'gu');
const LED_BY = (words) => new Set(words.split(' ').map((w) => normalizeArabic(w)));
const SCHOOL_LED = LED_BY('عند حسب بحسب لدى على في وفق');
const VIEWS_LED = LED_BY('عند لدى حسب');
const MANNER_LED = LED_BY('بشكل بصورة بصيغة بطريقة بأسلوب بعبارة جواب جوابا إجابة رد ردا');
const GRADE_LED = LED_BY('يصح تصح صح صحيح ثبت يثبت'); // («هل يصح حديث ...»: its grade is asked)
const RULED_LED = LED_BY('حكم'); // («ما حكم حديث ...»: the hadith's own standing; «ما حكم الحديث مع ...» is the matter)
const SCHOOL_T = GL(AL + '(?:مذهب|مذاهب|مذهبي|حنفيه|احناف|مالكيه|شافعيه|حنابله|ظاهريه|جعفري|جعفريه|اباضيه|زيديه)');
const BOOK_T = GL('(?:ال|ب|بال|لل)?(?:كتاب|كتابه)');
const VIEWS_T = GL('(?:ال|ب|بال|لل)?(?:خلاف|اختلاف|خلافات|اقوال|اراء|ارا|راجح|ارجح|قولان|قولين|رايان|رايين)|راجحه|اختلف|اختلفوا|يختلف العلماء|مختلف فيه[ا]?|مختلف|جمهور|الجمهور|اجماع|الاجماع|اجمعوا|(?:احد|بعض|اكثر|معظم)\\s+(?:من\\s+)?' + PEOPLE);
const HADITH_T = GL('(?:ال|ب|بال|لل|ل)?(?:حديث|حديثا|احاديث)|رواه|رواها|راويه|راوي|الراوي|(?:ال)?(?:سند|اسناد|تخريج)|سنده|اسناده|خرجه|اخرجه');
const TAFSIR_T = GL('(?:ال|ب|بال|لل|ل)?تفسير|فسر|فسروا|تفسر');
const LENGTH_T = GL('مفصل|مفصله|مختصر|مختصره|موجز|موجزه|بشرح|شرح|بكلمه|بسطر|بسطرين');
const MEANING_T = GL('(?:ال)?معني|معناه|معناها|تعريف|(?:ال)?فرق|(?:ال)?فروق|الحكمه');
const PERSON_T = GL('(?:ال)?(?:غزوه|معركه)|فضل|فضايل|فضيله');
// the words by which a hadith's grade is asked (lib/completion-ledger.js GRADE_WORD_RE, the same words): «... فلماذا لم يأخذ المذي نفس الحكم؟» asks no grade
const GRADE_BODY = '(?:ما\\s+)?(?:صحه|صحيح|درجه|ضعيف|ضعف|موضوع|يصح|تصح|ثابت|يثبت|حكم|الحكم|صحته|درجته)';
const GRADE_T = GL(GRADE_BODY); const GRADE_ANY = re(GRADE_BODY); const NOTHING = /(?!)/u;
const SAW = LED_BY('من إذا لو قد لما حين حينما عندما ثم'); // («من رأى ...», «إذا رأى ...»: the verb)
const YOURS = LED_BY('سماحتكم فضيلتكم حضرتكم سعادتكم معاليكم سماحتك فضيلتك'); // («ما رأي فضيلتكم»: the one who answers, and no man named)
const VIEW_LED = LED_BY('في على حسب ما وما فما'); // («ما رأي ...», «في رأي ...»: a view asked for, or laid on a man)
const BEING_FOR_PROOF = LED_BY('هناك يوجد توجد ورد وردت ثبت صح جاء ثمة من في فيه لديك لديكم عندك عندكم على');
/** Is some «رأي X» of the question the view of a man (and not the verb "saw", nor the answerer's own view, nor a thing ruled on)? */
function viewOfSomebody(clauses, raw) {
  const letters = raw.replace(/\p{M}+/gu, '');
  const verbSpelt = /ر[أا]ى(?=\s|$|[^\p{L}])/u.test(letters) && !/ر[أا]ي(?=\s|$|[^\p{L}])/u.test(letters); // («رأى», written with its own last letter, and no «رأي» anywhere)
  for (const { words } of clauses) for (let i = 0; i < words.length - 1; i += 1) {
    const w = words[i]; if (w !== 'راي' && w !== 'فراي' && w !== 'وراي') continue;
    if (!HIS_VIEW.test(words.slice(i).join(' '))) continue;
    if (w === 'فراي' || verbSpelt || (i > 0 && SAW.has(words[i - 1])) || YOURS.has(words[i + 1])) continue;
    if (!(i > 0 && VIEW_LED.has(words[i - 1])) && words.some((x, k) => k < i && isRulingWord(x))) continue; // («ما الحكم لو تعارض رأي الراوي وروايته»)
    return true;
  }
  return false;
}
/** Does a request for evidence speak of the answer? «هل تجوز الحجة عنه» (the pilgrimage, ruled on) and «هل السنة حجة» (whether it is a proof: the matter) do not. */
function proofAsked(q) {
  const proof = PROOF.exec(q); if (!proof || RULING.test(q.slice(0, proof.index))) return false;
  const words = proof[0].trim().split(' '); if (!/^(?:ال)?حجه$/u.test(words[words.length - 1])) return true;
  const between = words.slice(1, -1);
  if (between.some(isRulingWord)) return false;
  return !(/^[وف]?هل$/u.test(words[0]) && between.some((w) => !BEING_FOR_PROOF.has(w)));
}
function openByWordsOfAnswer(raw, q, requested) {
  const spaced = ' ' + q + ' '; const holds = (n) => spaced.includes(' ' + n + ' ') || spaced.includes(' و' + n + ' ') || spaced.includes(' ل' + n + ' ') || spaced.includes(' ف' + n + ' ');
  const clauses = withoutAddress(clausesOf(raw)); // (a bare address is taken out of what every gate below reads)
  const speaks = (pattern, tested, opts) => pattern.test(q) && speaksOfAnswer(clauses, pattern, tested, opts);
  if (SCHOOL_WORD.test(q)) return 'school';
  if (String(requested || '').trim() || NAMES.some(holds) || menAskedAbout(raw, { request: true }).length || (TITLED.test(q) && clauses.some((c) => TITLED.test(c.text))) || VIEW_OF.test(q)) return 'scholar';
  if (madhhabsAsked(raw).length || speaks(SCHOOL, SCHOOL_T, { led: SCHOOL_LED })) return 'school';
  const bare = raw.replace(/\p{M}+/gu, ''); const plain = bare.replace(/[^\p{L}\s]+/gu, ' ').trim();
  const ofMan = DESCENT.test(plain) || (HIS_VIEW.test(q) && viewOfSomebody(clauses, raw)) || SET_BEFORE.test(q);
  const unwritten = bare.replace(/[^\s]*\u0643\u062a\u0627\u0628\u0629(?=[^\p{L}]|$)/gu, ' '); // («كتابة» is taken out, as above)
  if ((BOOK.test(normalizeArabic(unwritten.replace(/[^\p{L}\s]+/gu, ' '))) && speaksOfAnswer(withoutAddress(clausesOf(unwritten)), BOOK, BOOK_T)) || SHORT.some(holds) || attributedBooks(raw).length) return 'book';
  const views = speaks(VIEWS, VIEWS_T, { led: VIEWS_LED });
  if (ofMan && !views) return 'scholar';
  if (views || normalizeArabicClauses(raw).some((c) => WHO_SAID.test(c))) return 'views';
  if (speaks(HADITH, HADITH_T, { led: GRADE_LED, ledWord: /^[وف]?حديث$/u, alsoLed: RULED_LED })) return 'hadith';
  if (asksGradeWord(raw) && (!clauses.some((c) => GRADE_ANY.test(c.text)) || speaksOfAnswer(clauses, NOTHING, GRADE_T))) return 'hadith';
  if (speaks(TAFSIR, TAFSIR_T)) return 'tafsir';
  if (proofAsked(q)) return 'evidence';
  if (speaks(LENGTH, LENGTH_T, { led: MANNER_LED })) return 'length';
  if (speaks(MEANING, MEANING_T)) return 'meaning';
  if (speaks(PERSON, PERSON_T)) return 'person';
  return '';
}
/** CC55 R5: do the reader's words ask for others beside the man they name -- a school, a disagreement, who else said it? Then what another says is asked for. */
export function asksForOthers(question) {
  const raw = String(question || ''); const q = normalizeArabic(raw.replace(/[«»"“”'‘’()[\]{}،؛:.؟?!…\-–—/\\*#]+/gu, ' '));
  return SCHOOL_WORD.test(q) || SCHOOL.test(q) || madhhabsAsked(raw).length > 0 || VIEWS.test(q) || normalizeArabicClauses(raw).some((c) => WHO_SAID.test(c));
}
const normalizeArabicClauses = (raw) => String(raw || '').split(/[.؟?!،؛\n]+/u).map((c) => normalizeArabic(c)).filter(Boolean);

// CC55 U6 (2026-12-29, LIVE44): "how long is the waiting time of a widow?", "how much is due on ...", "when does ... end?" ask what the religion fixed, and one man's word tells it; the reading files them as `definition` (what a thing is). True definitions ("what does it mean",
// "the difference between") are read by the words first (MEANING). In a message of two or three each question is known by ITS OWN words: "what are the pillars of the prayer? and how many rak'ahs is Witr?" is a definition and an amount (CC55-evidence/U6-MEASURE.md).
const HOW_MUCH = re('كم|بكم|متي|مقدار|قدر|مده|عدد|نصاب');
const KINDS = new Set(['ruling', 'manner']); // «what is ruled», «how is it done»: lib/request-plan.js PLAN_KINDS
const NEEDS = new Set(['ruling', 'evidence', 'reason', 'steps', 'conditions', 'list', 'count', 'text', 'virtue']); // what a question on a ruling may need beside it, from one man's word: PLAN_NEEDS
/**
 * What the reading's closed words say against it: a word of BRIEF_GATES, or ''. `parts`: what it wrote of each part the writer answers ({ kind, needs }); none: the reading was lost, and the turn is the turn of before.
 * `words`: the question as the search asks it; `asked`: of a message of two or three, the completed question of each part, in the order of `parts` (U6).
 * `followup`: the message cannot be understood without what stands before it. `c`: the plan's constraints where they are known (schools, a scholar, a book, collections). `forms`: the form it named.
 */
export function briefOpenByReading({ parts = null, followup = false, c = null, forms = [], words = '', asked = null } = {}) {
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
  const amount = (i) => HOW_MUCH.test(normalizeArabic(String((parts.length < 2 ? words : Array.isArray(asked) && asked.length === parts.length ? asked[i] : '') || '').replace(/[^\p{L}\p{M}\s]+/gu, ' ')));
  if (parts.some((p, i) => list.includes(p) && !KINDS.has(p.kind) && !(p.kind === 'definition' && amount(i)))) return 'kind';
  if (list.some((p) => (Array.isArray(p.needs) ? p.needs : []).some((need) => !NEEDS.has(need)) || (Array.isArray(p.source) ? p.source : []).some((s) => s === 'school' || s === 'takhrij'))) return 'needs';
  return '';
}
