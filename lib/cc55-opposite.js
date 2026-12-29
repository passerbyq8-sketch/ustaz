// lib/cc55-opposite.js -- CC55 T7 (addendum 3 to CC55, 2026-12-29): THE PAGE SAYS THE OPPOSITE. Pure; it reads no switch: the callers do (lib/cures.js CC55_T7_OPPOSITE).
//
// A sentence is laid beside the stretch of the page nearest to it, word against word in the same order. It is TURNED ROUND where a word both have is denied by the one and not by the other, or where in the same place the one permits
// and the other forbids; it is GIVEN TO ANOTHER where the page has these words under other schools than the one named. MEASURED (CC55-evidence/T7-MEASURE.md): of 1,355 sentences of the 308 saved replies none is turned round or given to
// another; five false ones made by hand went out. So it is a net for what was not seen, and it errs to letting go: it is read only where the two are nearly the same words; a man's page is his answer and not what he was asked; a page that
// tells the thing both ways (a view told to be refused, two views of one man) is not the opposite; «not ... except» affirms; and no sentence is held that another page it cites may carry.
import { normalizeArabic } from './route-classify.js';
import { halvesOfRow, sidesOf } from './cc51-ruled.js';

const plain = (text) => normalizeArabic(String(text || '').replace(/\[\[\s*\d+\s*\]\]/gu, ' ').replace(/(?<![\p{L}\p{M}])([\u0648\u0641]?)\u0623\u064e?\u0644[\u0651\u064e]*\u0627(?![\p{L}\p{M}])/gu, '$1\u0623\u0646 \u0644\u0627')
  .replace(/[\u064b-\u0652\u0670\u0640\u0610-\u061a]/gu, '').replace(/(?<![\p{L}\p{M}])([\u0648\u0641]?\u0644\u0627)(?=\s*[.\u060c\u061b:\u061f!)])/gu, '$1\u0621')).replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/gu, ' ').trim(); // («ألا» is «أن لا»; a «لا» that closes its clause denies nothing after it)
const DENIES = /^[وف]?(?:لا|ليس|ليست|غير|لم|لن|عدم|بعدم|لعدم|بلا|بدون|دون)$/u;
const SAME = 0.7; const LEAST = 5; const HALF = 0.5;

/** The page's stretch nearest to these words, and the pairs of places where the two have the same word in the same order: { mine, near, pairs, share, all } or null. */
export function laidBeside(said, page) {
  const mine = plain(said).split(' ').filter(Boolean); const all = plain(page).split(' ').filter(Boolean); if (mine.length < LEAST || !all.length) return null;
  const words = new Set(mine); const size = Math.ceil(mine.length * 1.6) + 6; let best = 0, at = 0, n = 0; const seen = all.map((word) => (words.has(word) ? 1 : 0));
  for (let i = 0; i < all.length; i += 1) { n += seen[i]; if (i >= size) n -= seen[i - size]; if (n > best) { best = n; at = Math.max(0, i - size + 1); } }
  const near = all.slice(at, at + size); const table = Array.from({ length: mine.length + 1 }, () => new Uint16Array(near.length + 1));
  for (let i = mine.length - 1; i >= 0; i -= 1) for (let j = near.length - 1; j >= 0; j -= 1) table[i][j] = mine[i] === near[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
  const pairs = []; let i = 0, j = 0; while (i < mine.length && j < near.length) { if (mine[i] === near[j]) { pairs.push([i, j]); i += 1; j += 1; } else if (table[i + 1][j] >= table[i][j + 1]) i += 1; else j += 1; }
  return { mine, near, pairs, share: pairs.length / mine.length, all };
}

const denied = (list, k) => k > 0 && DENIES.test(list[k - 1]) && !list.slice(k + 1, k + 4).includes('الا'); // (by the word just before it and no other: MEASURED, a denial two words back belongs nearly always to the clause before)
const asked = (list, k) => list.slice(Math.max(0, k - 6), k).some((word) => /^[وف]?هل$/u.test(word));
/** Where the two part in a denial or in a ruling: [{ word, mine, page }]; [] where they do not, or where the page tells the thing in the sentence's own way too. */
export function partings({ mine, near, pairs, all }) {
  const out = []; const words = new Set(mine);
  // the words on both sides stand too: the one after it, and the one before it (or before its denial), are the same here and there -- else the two only share a word
  const tight = (i, j) => { const [a, b] = [denied(mine, i) ? i - 2 : i - 1, denied(near, j) ? j - 2 : j - 1]; return (i + 1 >= mine.length || mine[i + 1] === near[j + 1]) && (a < 0 || mine[a] === near[b]); };
  const toldSo = (word, no) => all.some((other, k) => other === word && denied(all, k) === no && !asked(all, k) && new Set(all.slice(Math.max(0, k - mine.length), k + mine.length).filter((w) => words.has(w))).size >= HALF * words.size);
  for (const [i, j] of pairs) {
    if (DENIES.test(mine[i]) || mine[i].length < 3 || mine[i] === 'الا' || denied(mine, i) === denied(near, j) || asked(near, j) || asked(mine, i) || !tight(i, j) || toldSo(mine[i], denied(mine, i))) continue;
    out.push({ word: mine[i], mine: mine.slice(Math.max(0, i - 3), i + 3).join(' '), page: near.slice(Math.max(0, j - 3), j + 3).join(' ') });
  }
  for (let k = 0; k + 1 < pairs.length; k += 1) {
    const [[i, j], [i2, j2]] = [pairs[k], pairs[k + 1]]; if (i2 - i < 2 || j2 - j < 2 || i2 - i > 3 || j2 - j > 3) continue; // (one word or two in the place of one or two, between the same neighbours)
    const [a, b] = [mine.slice(i + 1, i2).join(' '), near.slice(j + 1, j2).join(' ')]; const [x, y] = [sidesOf(a), sidesOf(b)];
    if (x.size === 1 && y.size === 1 && [...x][0] !== [...y][0] && !asked(near, j2) && !all.join(' ').includes(a)) out.push({ word: a, mine: mine.slice(i, i2 + 1).join(' '), page: near.slice(j, j2 + 1).join(' ') });
  }
  return out;
}

export const sentencesOf = (text) => String(text || '').split(/(?<=[.\u061b!\u061f])\s+|\n+/u);
const pageOf = (row, textOf) => { const halves = row.kind === 'fatwa' ? halvesOfRow(row) : null; return halves ? halves.answer : textOf(row); };
/** Is this sentence nearly the page's own words, and parted from them in nothing? */
export function nearlyItsWords(said, row, textOf) { const one = laidBeside(said, pageOf(row, textOf)); return !!one && one.share >= SAME && !partings(one).length; }
/**
 * Do the pages this stretch cites tell the opposite of it? -> { turned: word } | { school: key } | null.
 * `textOf(row)`: the page's words; `carries(row, said)`: may this page carry it, by the release's own test of support; `schoolsNamed(text)`, `schoolOfRow(row)`, `saidUnder(said, row, schools)`: the release's own readers.
 */
export function saysOpposite(stretch, rows, readers) {
  for (const said of sentencesOf(stretch)) { const found = ofOne(said, rows, readers); if (found) return found; } // (sentence by sentence: in a long stretch one word stands in more places than one)
  return null;
}
function ofOne(said, rows, { textOf, carries, schoolsNamed, schoolOfRow, saidUnder }) {
  if (!rows.length) return null;
  const laid = rows.map((row) => { const one = laidBeside(said, pageOf(row, textOf)); return one && one.share >= SAME ? one : null; });
  if (!laid.some(Boolean)) return null; const other = rows.some((row, i) => !laid[i] && carries(row, said)); if (other) return null;
  const parted = laid.filter(Boolean).map(partings); if (parted.every((list) => list.length)) return { turned: parted[0][0].word };
  const schools = [...schoolsNamed(said)]; if (schools.length !== 1 || rows.some((row) => schoolOfRow(row))) return null;
  const near = rows.filter((row, i) => laid[i]); const under = near.map((row) => saidUnder(said, row)); if (!under.every((list) => list.length > 0 && !list.includes(schools[0]))) return null;
  return { school: schools[0] };
}
