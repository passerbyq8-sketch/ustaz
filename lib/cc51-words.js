// CC51 X (2026-12-28): THE HADITH'S WORDS END WHERE THE HADITH ENDS.
// MEASURED (CC51-evidence/X-MEASURE.txt; the 308 captured replies, eight units held for want of a hadith's words in the cited row): what was looked for was not the hadith -- the bracket the takhrij itself had just
// written behind it, the writer's comment behind the closing mark, the next items of his list with their own marks, a book's title in quotation marks; and in one the page has the hadith whole with the book's own
// running title printed through the middle of it.
//   - the words told under a prophetic frame are those of the writer's own text, and they end at the closing mark of the quotation the frame stands in or opens, else at the source mark that closes the stretch;
//     every stretch that bears such a frame is asked for, each in the rows its own mark names (a stretch with no mark: in the unit's);
//   - a quotation that is the name of a cited row's own book is no hadith (never one that a colon leads into);
//   - a page's own running title in square brackets is no word of the page; and the words are compared letter for letter in one spelling (the frame's reader writes a hamza on its seat as the bare letter, and
//     the test of before did not write the page so);
//   - a hadith that any page of the turn puts aside in the words right behind it («this is a rejected hadith») is given back to no one here: MEASURED, turn 144, where the cited book of a man has the words alone and his
//     other book, gathered beside it, has them with that verdict; the reader had asked for sound hadiths, and the bracket said that no ruling was found.
// This only gives back: it is asked where the test of before did not find the words. Pure.
import { normalizeArabic } from './route-classify.js';
import { REJECTED_RULINGS } from './takhrij-ladder.js';

const MARKS = /(?:\[\[[^\]]*\]\]\s*)+/gu;
const QUOTED = /[«\u201c"]([^«»\u201c\u201d"]*)[»\u201d"]/gu;
const plain = (text) => normalizeArabic(String(text || '').replace(/[\u064b-\u0652\u0670\u0640]/gu, '')).replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/gu, ' ').trim();

/** The writer's text by the source mark that closes each stretch: [{ text, refs }] (the last may have none). */
function stretchesOf(body) {
  const said = String(body || '').replace(/<hadith\b[^>]*>/gu, '«').replace(/<\/hadith>/gu, '»').replace(/<[^>]*>/gu, ' ');
  const out = []; let from = 0;
  for (const mark of said.matchAll(MARKS)) { out.push({ text: said.slice(from, mark.index), refs: [...mark[0].matchAll(/\d+/gu)].map((d) => Number(d[0])) }); from = mark.index + mark[0].length; }
  if (/\p{L}/u.test(said.slice(from))) out.push({ text: said.slice(from), refs: [] });
  return out;
}

/** What each prophetic frame of the unit tells, ended where it ends: [{ words, refs }]. `ascribedOf`: the release's own reader of a frame (its words, '' for none, null for no frame). */
export function toldWords(body, ascribedOf) {
  const out = [];
  for (const { text, refs } of stretchesOf(body)) {
    let from = 0; let opened = false; // `opened`: a frame stands right before the quotation that comes next
    const outside = (piece, rest) => { const told = ascribedOf(piece); if (told === null) return false; if (told === '') { opened = true; return false; } out.push({ words: ascribedOf(rest) || told, refs }); return true; };
    let ended = false;
    for (const quote of text.matchAll(QUOTED)) {
      opened = false; if (outside(text.slice(from, quote.index), text.slice(from))) { ended = true; break; }
      if (opened || ascribedOf(quote[1]) !== null) out.push({ words: quote[1].trim(), refs });
      opened = false; from = quote.index + quote[0].length;
    }
    if (!ended && outside(text.slice(from), text.slice(from)) === false && opened) out.push({ words: '', refs });
  }
  return out;
}

/** Is this quotation, as the unit has it, the name of a cited row's own book? */
export function namesOwnBook(quoted, unit, rows) {
  const name = plain(quoted); if (name.split(' ').length < 2) return false;
  const text = String(unit || ''); const at = text.indexOf(String(quoted)); if (at < 0 || /[:\uff1a]\s*[«\u201c"(]?\s*$/u.test(text.slice(0, at))) return false;
  return (rows || []).some((row) => (row.kind === 'lib_book' || row.kind === 'encyclopedia') && (plain(row.bookTitle || row.title) + ' ').startsWith(name + ' '));
}

const BEHIND = 15; const REJECTED = REJECTED_RULINGS.map((word) => ' ' + plain(word) + ' ');
/** What this page says of these words: 'held' (they stand in it, one after another), 'aside' (and it puts them aside in what it says right behind them), '' (they do not stand in it). */
function pageSays(row, pageText, sought) {
  const page = ' ' + plain(withoutRunningTitle(pageText, row)) + ' '; let says = '';
  for (let at = page.indexOf(sought); at >= 0; at = page.indexOf(sought, at + 1)) {
    const behind = ' ' + page.slice(at + sought.length).split(' ').slice(0, BEHIND).join(' ') + ' ';
    if (REJECTED.some((word) => behind.includes(word))) return 'aside'; says = 'held';
  }
  return says;
}
/** Does one of these cited rows hold these words, and does no row of the turn put them aside? `textOf`: a row's text as the release reads it. */
export function pagesHold(words, cited, turnRows, textOf) {
  const sought = ' ' + plain(words) + ' '; if (sought.trim().length < 12) return false;
  return cited.some((row) => pageSays(row, textOf(row), sought) === 'held') && !turnRows.some((row) => pageSays(row, textOf(row), sought) === 'aside');
}

/** The page's text without its book's own running title: «... -[the book's title] ...». */
export function withoutRunningTitle(text, row) {
  const title = plain(row && (row.bookTitle || row.title)); if (!title || row.kind !== 'lib_book') return String(text || '');
  return String(text || '').replace(/-?\s*\[([^\]]{3,120})\]/gu, (all, inside) => (plain(inside) === title ? ' ' : all));
}
