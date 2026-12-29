// CC52 O (2026-12-28): AN OPENING THAT LOOKS BACK TO THE SENTENCE JUST BEFORE IT.
// MEASURED (CC52-evidence/O-MEASURE.txt; the 308 captured replies): 39 units were held for their opening. Nine of them stand right behind a sentence that went out, in its own paragraph, on the same page or the next page of the same book ("and
// they also argued from the hadith ..."), or open on a verb whose subject stands right after it ("some of the Shafi'is held that ..."): all nine are true, and what each looks back to is in front of the reader.
//   mayLean     the unit JUST BEFORE this one in the writer's text went out (never the last one that did: a held unit between them ends it), this one is in its paragraph, and both cite one row -- or two pages of one work, where the
//               later page is of the same people: it goes on from the earlier page, or is a book of a school the paragraph names, or says this under that school, or names no school but the paragraph's. (Another page of a book may be about another school: the plural verb would land on the wrong one.)
//   ownSubject  "some of", "most of", "a group of" with the group's own name right after the verb.
// Pure: the caller gives the release's own readers.
import { normalizeArabic } from './route-classify.js';

const ENCYCLOPEDIA = 'الموسوعة الفقهية الكويتية';
const letters = (text) => normalizeArabic(String(text || '')).replace(/[^\p{L}]/gu, '');
const SEAM = 20; const TAIL = 600;

/** One work: two articles of the encyclopedia, or two pages of one book by one author. A fatwa is a page of its own. */
export function oneWork(a, b, workOf) {
  const of = (row) => { if (!row) return ''; if (row.kind === 'encyclopedia') return ENCYCLOPEDIA; if (row.kind !== 'lib_book') return ''; const title = workOf(row.bookTitle || row.title); return title === ENCYCLOPEDIA ? title : title && title + '|' + String(row.author || ''); };
  return of(a) !== '' && of(a) === of(b);
}

/** Does this page go on from that one: its first letters stand at the other's end (the library's pages overlap at their seams)? */
export function goesOn(from, to, textOf) {
  const head = letters(textOf(to)).slice(0, TAIL); const tail = letters(textOf(from)).slice(-TAIL);
  for (let k = Math.min(head.length, tail.length); k >= SEAM; k -= 1) if (tail.endsWith(head.slice(0, k))) return true;
  return false;
}

export function mayLean({ before, sep, cited, body, schools, workOf, textOf, schoolOfRow, saidUnderSchool, schoolsNamed }) {
  if (!before || /\n/u.test(String(sep || '')) || !before.cited.length || !cited.length) return false;
  if (cited.some((row) => before.cited.includes(row))) return true;
  const named = [...schools];
  const ofThem = (row) => { if (!named.length) return false; if (named.includes(schoolOfRow(row)) || saidUnderSchool(body, row, named)) return true; const onPage = [...schoolsNamed(textOf(row))]; return onPage.length > 0 && onPage.every((school) => named.includes(school)); };
  return cited.some((row) => before.cited.some((prior) => oneWork(prior, row, workOf) && (goesOn(prior, row, textOf) || ofThem(row))));
}

const OF_THEM = new Set(['بعض', 'اكثر', 'جماعه']);
const GROUP = /^(?:من )?(?:ال)?(?:حنفيه|احناف|مالكيه|شافعيه|حنابله|ظاهريه|فقهاء|علماء|صحابه|تابعين|محدثين|سلف|ائمه|اصحاب|متاخرين|متقدمين|اهل العلم|اهل الحديث)(?= |$)/u;
/** The opening verb's subject stands right after it: "some of", "most of", "a group of" and the group's name. */
export function ownSubject(text) {
  const words = normalizeArabic(String(text || '').replace(/\[\[[^\]]*\]\]/gu, ' ').replace(/[\u064b-\u0652\u0670\u0640]/gu, '')).replace(/[^\p{L}\s]/gu, ' ').split(/\s+/u).filter(Boolean);
  return words.length > 3 && OF_THEM.has(words[1]) && GROUP.test(words.slice(2, 5).join(' '));
}
