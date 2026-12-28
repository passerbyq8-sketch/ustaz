// lib/cc50-school.js -- CC50 U (addendum 2, 2026-12-28): AN ASKED SCHOOL WHOSE VIEW STANDS IN THE ROWS AND NOT ON THE PAGE.
//
// MEASURED (LIVE38 question 7; 308 saved replies, CC50-evidence/U-MEASURE.txt): the reader asked for the schools, three were told, and of the
// fourth the reply said nothing, though the page it cites for another school opens on the fourth's own sentence. Where the answer has ended the
// server gives that sentence, word for word, with the page's card. No model, no list of words, no phrase of ours.
//
// A page treats many matters, so a sentence that names the school is not yet the answer. MEASURED on the 172 schools asked in 50 questions: by the
// question's words alone 41 sentences pass and about nine of them are of another matter (the time of witr for its ruling). Two things are asked together:
//   * it stands BESIDE a sentence of the same page that the answer has told another school from (NEAR sentences at most), and
//   * it holds half the question's own words or more, each weighed by how rare it is on the kept pages (HALF).
// Six sentences pass the two, all of the asked matter. The rest stays untold and is counted, as before.
// The school is the holder: it opens the sentence -- one word before it at most, and never behind a joined "for". The sentence stands alone by the
// release's own reader (dependentKind) and has the end mark of its page. The caller puts it through the release's own check before it is shown.
import { normalizeArabic } from './route-classify.js';
import { stemWord, subjectTermsOf } from './question-terms.js';
import { comparativeBook, schoolOfRow } from './madhhab-books.js';
import { dependentKind, schoolsNamed } from './bw2-units.js';

const NEAR = 8;
const HALF = 0.5;
const WORDS_MIN = 6;
const WORDS_MAX = 60;
const wordsOf = (text) => normalizeArabic(String(text || '').replace(/[^\p{L}\p{N}\p{M}\s]/gu, ' ')).split(/\s+/u).filter(Boolean);
/** A page's sentences: its own words, with the number of a paragraph before them and of a note behind them taken off. */
const sentencesOf = (text) => String(text || '').split(/(?<=[.\u061f!])\s+|\n+/u)
  .map((one) => one.replace(/^\s*(?:\(?\d+\)?\s*[-\u2013.]?\s*|[-\u2013\u2022*]\s*)+/u, '').replace(/\s*\(\d+\)\s*(?=[.\u060c\u061b]?\s*$)/u, '').trim()).filter(Boolean);
/** May this row speak for the school? The encyclopedia, a book of comparison, or the school's own book -- as the release licenses one. */
const speaksFor = (school, row) => row.kind === 'encyclopedia' || (row.kind === 'lib_book' && (comparativeBook(row) || schoolOfRow(row) === school));
const sameStem = (a, b) => a === b || (a.length > 3 && b.length > 3 && Math.abs(a.length - b.length) <= 2 && (a.startsWith(b) || b.startsWith(a)));
/** Does the sentence open on this school as its holder? */
export function opensOnSchool(words, school) {
  const at = words.findIndex((word) => schoolsNamed(word).has(school) && !/^[\u0648\u0641]?\u0644/u.test(word));
  return at >= 0 && at <= 4 && words.slice(0, at).filter((word) => !schoolsNamed(word).size).length <= 1;
}
/**
 * The page's own sentence of an untold school: { row, text } or null.
 * told: [{ text, rows }] the released units that name a school, each with the rows it cites; textOf(row): the row's page.
 */
export function schoolBeside({ school, question, rows, told, textOf }) {
  const terms = [...(subjectTermsOf(question) || [])].filter((term) => !schoolsNamed(term).size && !schoolsNamed('\u0627\u0644' + term).size);
  if (terms.length < 2) return null;
  const all = [];
  for (const row of Array.isArray(rows) ? rows : []) if (row && (row.kind === 'encyclopedia' || row.kind === 'lib_book')) sentencesOf(textOf(row)).forEach((text, at) => { const words = wordsOf(text); all.push({ row, at, text, words, stems: words.map(stemWord) }); });
  const weight = new Map(terms.map((term) => { const n = all.filter((one) => one.stems.some((stem) => sameStem(stem, term))).length; return [term, n ? Math.log(1 + all.length / n) : 0]; }));
  const whole = [...weight.values()].reduce((sum, n) => sum + n, 0); if (!(whole > 0)) return null;
  const spots = []; // where on its page the answer took another school's view from
  for (const unit of Array.isArray(told) ? told : []) {
    const named = schoolsNamed(unit.text); const said = new Set(wordsOf(unit.text).map(stemWord).filter((stem) => stem.length > 2));
    for (const row of unit.rows) {
      let best = null;
      for (const one of all) {
        if (one.row !== row || ![...schoolsNamed(one.text)].some((key) => named.has(key))) continue;
        const stems = new Set(one.stems.filter((stem) => stem.length > 2)); const share = [...stems].filter((stem) => said.has(stem)).length / Math.max(6, Math.min(stems.size, said.size)); // (of the shorter of the two: a writer cuts a long sentence down, or tells three in one)
        if (!best || share > best.share) best = { share, one };
      }
      if (best && best.share >= HALF && !schoolsNamed(best.one.text).has(school)) spots.push(best.one);
    }
  }
  let found = null;
  for (const one of all) {
    if (!speaksFor(school, one.row) || one.words.length < WORDS_MIN || one.words.length > WORDS_MAX || !/[.\u061f!]\s*$/u.test(one.text)) continue;
    if (!spots.some((spot) => spot.row === one.row && spot !== one && Math.abs(spot.at - one.at) <= NEAR)) continue;
    if (!opensOnSchool(one.words, school) || dependentKind(one.text) || /\(\s*(?:\d|\u0631\s*:)|[\u00ab\u00bb"\u201c\u201d]/u.test(one.text)) continue; // (a note's number or a reference inside it; a sentence that itself quotes cannot stand between quotation marks)
    const share = terms.filter((term) => one.stems.some((stem) => sameStem(stem, term))).reduce((sum, term) => sum + weight.get(term), 0) / whole;
    if (share >= HALF && (!found || share > found.share)) found = { share, row: one.row, text: one.text };
  }
  return found ? { row: found.row, text: found.text } : null;
}
