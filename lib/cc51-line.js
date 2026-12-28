// CC51 L (2026-12-28): A HADITH ON A LINE OF ITS OWN.
// MEASURED (CC51-evidence/L-MEASURE.txt; the 308 captured replies): the writer sets a hadith on a line of its own and puts his source mark on the sentence before it or after it; a line with no mark was held, though the row beside
// it holds those words from the first to the last.
//   - which line: a hadith tag, alone or behind a short lead-in that ends on a colon, and no mark anywhere on it;
//   - which row: one cited by the unit just before it or just after it in the writer's text (a lead-in between them is of the hadith), whose text holds the hadith's words WHOLE, one after another. The prayers on the Prophet and
//     on a Companion are set aside on both sides: a book writes them or leaves them out. Who the tag says narrated it must stand beside them in that row too (`NEAR` words), or be its book.
//   - a tag that states a GRADE borrows no row: a grade needs the writer's own mark. (MEASURED: "weak" stood on the page near another hadith.)
// That row is then the line's citation, and the line is judged as any marked line is. Pure.
import { normalizeArabic } from './route-classify.js';

const LEAST = 3; const NEAR = 25;
const plain = (text) => normalizeArabic(String(text || '').replace(/\[\[[^\]]*\]\]/gu, ' ').replace(/\ufdfa/gu, ' صلى الله عليه وسلم ').replace(/[\u064b-\u0652\u0670\u0640\u0610-\u061a]/gu, '')).replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/gu, ' ').trim();
const PRAYER = / (?:(?:صلي|وصلي) الله (?:تعالي )?عليه(?: وعلي اله)?(?: وصحبه)?(?: وسلم)?|عليه (?:الصلاه والسلام|السلام)|رضي الله (?:تعالي )?عن(?:ه|ها|هما|هم))(?= )/gu;
const wordsOf = (text) => (' ' + plain(text) + ' ').replace(PRAYER, ' ').split(' ').filter(Boolean);
const TAG = /<hadith\b([^>]*)>([\s\S]*?)<\/hadith>/u;
const LINKS = new Set(['في', 'من', 'عن', 'علي', 'رواه', 'اخرجه', 'وغيره', 'وغيرهم', 'قال', 'حديث']);

/** The hadith's words where this unit is a hadith alone and carries no mark: { words, beside }; else null. */
export function hadithAlone(body) {
  const said = String(body || ''); if (/\[\[\s*\d+/u.test(said)) return null;
  const tag = TAG.exec(said); if (!tag) return null;
  const lead = said.slice(0, tag.index).trim(); const tail = said.slice(tag.index + tag[0].length);
  if (/[\p{L}\p{N}]/u.test(tail) || (lead && !/[:\uff1a]$/u.test(lead))) return null;
  const words = wordsOf(tag[2]); if (words.length < LEAST) return null;
  if (/\bruling\s*=\s*"[^"]*\p{L}/u.test(tag[1])) return null;
  const beside = [...tag[1].matchAll(/\bnarrator\s*=\s*"([^"]*)"/gu)].flatMap((attr) => wordsOf(attr[1])).filter((word) => word.length > 2 && !LINKS.has(word));
  return { words, beside };
}

/** Is this unit a lead-in with no mark («and among them his word:»)? What stands before it stands before what it leads into. */
export const leadsIn = (body) => /[:\uff1a]\s*$/u.test(String(body || '')) && !/\[\[\s*\d+/u.test(String(body || '')) && !/^\s*[#<]/u.test(String(body || ''));

/** Does this row's text hold the words whole, and stand beside them, or in the name of the row's own book (`title`), whom the tag says narrated it? */
export function rowHoldsHadith(text, { words, beside }, title = '') {
  const all = wordsOf(text); const own = new Set(wordsOf(title)); const joined = ' ' + all.join(' ') + ' ';
  // (a page may join an «and» or a «so» to its first word as it runs it into its own sentence)
  for (const sought of ['', '\u0648', '\u0641'].map((letter) => ' ' + letter + words.join(' ') + ' ')) for (let at = joined.indexOf(sought); at >= 0; at = joined.indexOf(sought, at + 1)) {
    if (!beside.length) return true;
    const from = joined.slice(0, at).split(' ').filter(Boolean).length; const near = new Set(all.slice(Math.max(0, from - NEAR), from + words.length + NEAR).flatMap((word) => [word, word.replace(/^[وفبل]/u, '')]));
    if (beside.every((word) => own.has(word) || near.has(word) || near.has(word.replace(/^[وفبل]/u, '')))) return true;
  }
  return false;
}
