// CC51 B (2026-12-28): A BOOK IS CARRIED WHERE THE CITED ROW NAMES IT BESIDE THE WORDS IT IS GIVEN.
// MEASURED (CC51-evidence/B-MEASURE.txt; the 308 captured replies): "al-Nawawi in al-Majmu': our school is ...", cited to the page of the encyclopedia that says "al-Nawawi said in al-Majmu': our school is ..." word for word, was
// held, because the test of a credit asks whether the cited row IS a book of that name; and a page of the encyclopedia was not asked for the encyclopedia's own name.
//   - a page of the encyclopedia answers to the encyclopedia's name (as a page of a book answers to its book's);
//   - any other book is carried by a cited row whose TEXT names it, where the man the sentence puts beside the book is the man that text puts beside it (named near it, where it puts none), where near that name (`BEFORE` words
//     before it, `AFTER` after it) stand most of the words the sentence gives it, and
//     where the review's own test of support (its numbers, the side of its ruling) passes on that stretch.
// It says nothing of what the sentence states: every other test of the release runs as before. Pure.
import { normalizeArabic } from './route-classify.js';

const BEFORE = 45; const AFTER = 90; const SHARE = 0.6; const FEW = 3;
const wordsOf = (text) => normalizeArabic(String(text || '').replace(/\[\[[^\]]*\]\]/gu, ' ').replace(/[\u064b-\u0652\u0670\u0640]/gu, '')).replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/u).filter(Boolean);
const bare = (word) => word.replace(/^[وف]?(?:بال|كال|لل|ال|ب|ل|ك)?(?=\p{L}{3})/u, '').replace(/(?:هما|ها|هم|ه|ا)$/u, (tail, at) => (at >= 3 ? '' : tail));
const ENCYCLOPEDIA = /^(?:ال)?موسوعه الفقهيه(?: الكويتيه)?$/u;
// the words of telling that may stand before «in <the book>» and name nobody
const TELLS = /^[وف]?(?:كما|ما|مما|وهو|هو|جاء|ورد|ثبت|نص|ذكر|ذكره|ذكرت|قال|قاله|يقول|نقل|نقله|حكي|وقع|عليه|عنه|به|بذلك|هذا|ذلك|حيث|فقد|قد|قوله|كلامه|صاحب|كتاب|كتابه|رحمه|رحمها|الله|في|من|عن)$/u;

const figuresOf = (words) => words.flatMap((word) => word.match(/\p{Nd}+/gu) || []).map((figure) => figure.replace(/[\u0660-\u0669]/gu, (d) => String(d.charCodeAt(0) - 0x660)));

/** Where the book's name stands in these words: each place's index. One joined letter may stand before its first word. */
function placesOf(words, name) {
  const at = [];
  for (let i = 0; i + name.length <= words.length; i += 1) if ((words[i] === name[0] || words[i].replace(/^[وفبلك]/u, '') === name[0]) && name.every((word, k) => k === 0 || words[i + k] === word)) at.push(i);
  return at;
}

/** The man beside the book, «<the man> in <the book>»: where that «in» stands (the book's own place where there is none), and his words, the last of them first. */
function besideOf(words, at) {
  const lead = at > 0 && /^كتابه?$/u.test(words[at - 1]) ? at - 1 : at; const in_ = lead > 0 && /^[وف]?في$/u.test(words[lead - 1]) ? lead - 1 : at;
  if (in_ === at) return [at, []];
  let i = in_ - 1; while (i >= 0 && /^(?:رحمه|رحمهما|الله|تعالي)$/u.test(words[i])) i -= 1;
  const man = []; for (const end = i - 3; i >= 0 && i > end && !TELLS.test(words[i]); i -= 1) man.push(words[i]);
  return [in_, man];
}

/**
 * Does this cited row carry the book for this sentence? `book`: its folded name; `sentence`: the sentence that credits it; `text`: the row's text as the writer read it;
 * `supported(words, stretch)`: the review's own test of support.
 */
export function rowCarriesBook(row, book, sentence, text, supported) {
  const name = wordsOf(book);
  if (!row || !name.length) return false;
  if (row.kind === 'encyclopedia' && ENCYCLOPEDIA.test(name.join(' '))) return true;
  const said = wordsOf(sentence); const here = placesOf(said, name)[0];
  if (here === undefined) return false;
  const [in_, beside] = besideOf(said, here);
  // the words it is given: what follows its name; where too little does, what stands before it
  const content = (words) => [...new Set(words.filter((word) => word.length > 2 && !TELLS.test(word)).map(bare))];
  let given = said.slice(here + name.length); let own = content(given);
  if (own.length < FEW) { given = said.slice(0, in_); own = content(given); }
  if (own.length < FEW) return false;
  const words = wordsOf(text);
  return placesOf(words, name).some((at) => {
    const stretch = words.slice(Math.max(0, at - BEFORE), at + name.length + AFTER); const near = new Set(stretch.map(bare));
    // the man the sentence puts beside the book is the man the row puts beside it; where the row puts none, he is named near it
    const his = besideOf(words, at)[1].map(bare);
    if (beside.length && !(his.length ? his.includes(bare(beside[0])) : near.has(bare(beside[0])))) return false;
    if (own.filter((word) => near.has(word)).length / own.length < SHARE) return false;
    // every figure it gives stands there (the review's own test passes over those of one or two digits)
    const figures = new Set(figuresOf(stretch));
    return figuresOf(given).every((figure) => figures.has(figure)) && supported(given.join(' '), stretch.join(' '));
  });
}
