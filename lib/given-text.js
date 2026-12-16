// CC21 F1 (2026-12-16): THE READER'S TEXT, END TO END.
// A text given for correction comes back with every sentence it had. MEASURED (LIVE6 message 5): a letter to a landlord came back without its
// opening, and nothing between the writer and the reader had compared the two. What is asked here is read from the words of the two
// texts and from nothing else: each piece of the given text (a sentence, a line, a clause between two commas that is long enough) is looked
// for in the result, word by word, where a corrected word still counts as the word it corrects. No word is named here and no subject.
//   partsMissing   the pieces of the given text the result does not hold;
//   withPartsBack  the result with those pieces put back in their places, in the reader's own words.
// The work is written once more when a piece is missing (api/ask.js runTask), and only what is missing from that version too is put back.
import { normalizeArabic } from './route-classify.js';

const SENTENCE_END = /[.!?\u061F\u2026\u061B;]+["'\u00BB\u201D)\]]*(?=\s|$)|[\r\n]+/gu;
const CLAUSE_END = /[\u060C,]+(?=\s|$)/gu;
const CLAUSE_WORDS_MIN = 4; // a shorter clause is read with the rest of its sentence
// Of the letters of a piece. MEASURED (CC21-work/cal21b.mjs: the 15 given texts of CC17 and CC18, each with each of its pieces dropped and its words corrected
// at random): a dropped sentence finds less than 0.25 of itself in what is left, a corrected one keeps more than 0.4. Under the first share the work is
// asked for once more; only a piece under the second is put back by the server, so that no corrected sentence stands twice.
export const PART_KEPT_SHARE = 0.4;
export const PART_LOST_SHARE = 0.25;
const PAIRS_MAX = 4_000_000; // words of one text by words of the other; above it nothing is said

const wordsOf = (text, at = 0) => {
  const out = [];
  for (const m of String(text).matchAll(/[\p{L}\p{N}\p{M}\u0640]+/gu)) {
    const w = normalizeArabic(m[0]).replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
    if (w) out.push({ w, from: at + m.index, to: at + m.index + m[0].length });
  }
  return out;
};
const pairsOf = (w) => { const s = '^' + w + '$'; const out = []; for (let i = 0; i + 2 <= s.length; i += 1) out.push(s.slice(i, i + 2)); return out; };
/** Is `b` the word `a` corrected? The same word, or one that shares at least half of its pairs of letters. */
function sameOrCorrected(a, b) {
  if (a.w === b.w) return true;
  if (Math.abs(a.w.length - b.w.length) > 3) return false;
  const left = a.pairs || (a.pairs = pairsOf(a.w)); const right = [...(b.pairs || (b.pairs = pairsOf(b.w)))];
  const total = left.length + right.length; let shared = 0;
  for (const pair of left) { const i = right.indexOf(pair); if (i >= 0) { shared += 1; right.splice(i, 1); } }
  return shared * 2 >= total / 2;
}
/** The pieces of a text: where each stands and its words. */
export function piecesOf(text) {
  const value = String(text == null ? '' : text); const out = [];
  const cut = (from, to, marks) => { const spans = []; let at = from; for (const m of value.slice(from, to).matchAll(marks)) { spans.push([at, from + m.index + m[0].length]); at = from + m.index + m[0].length; } if (at < to) spans.push([at, to]); return spans; };
  for (const [from, to] of cut(0, value.length, SENTENCE_END)) {
    const clauses = [];
    for (const [a, b] of cut(from, to, CLAUSE_END)) {
      const words = wordsOf(value.slice(a, b), a); const last = clauses[clauses.length - 1];
      if (last && (words.length < CLAUSE_WORDS_MIN || last.words.length < CLAUSE_WORDS_MIN)) { last.to = b; last.words.push(...words); } else clauses.push({ from: a, to: b, words });
    }
    for (const clause of clauses) if (clause.words.length) out.push(clause);
  }
  return out;
}
/**
 * Where each piece of `given` stands in `result` (the places of its words there), and how much of it is there. The pieces that stand there
 * nearly whole take their words first, and a piece that is less sure is looked for only in what they left: the words of one subject come
 * back in every sentence of a text, and a sentence that was dropped would otherwise be found in its neighbours.
 */
function alignPieces(given, result) {
  const pieces = piecesOf(given); const there = wordsOf(result); const used = new Set();
  if (pieces.reduce((n, piece) => n + piece.words.length, 0) * there.length > PAIRS_MAX) return null;
  const all = pieces.map((piece) => ({ ...piece, text: String(given).slice(piece.from, piece.to).trim(), share: 0, found: 0, start: 0, end: 0,
    size: piece.words.reduce((n, { w }) => n + w.length, 0), places: piece.words.map((word) => there.reduce((list, other, i) => { if (sameOrCorrected(word, other)) list.push(i); return list; }, [])) }));
  for (const sure of [0.8, 0.6, PART_KEPT_SHARE]) for (const piece of all) {
    if (piece.share >= PART_KEPT_SHARE) continue;
    const width = Math.ceil(piece.words.length * 1.4) + 2; let best = { letters: 0, hits: [], spread: Infinity };
    for (const start of new Set(piece.places.flat())) {
      if (used.has(start)) continue;
      const taken = new Set(); let letters = 0; let next = start;
      piece.words.forEach(({ w }, i) => {
        const near = piece.places[i].filter((p) => p >= start && p < start + width && !taken.has(p) && !used.has(p));
        if (!near.length) { next += 1; return; }
        const at = near.reduce((x, y) => (Math.abs(y - next) < Math.abs(x - next) ? y : x)); // (the nearest of several: a small word stands everywhere)
        taken.add(at); letters += w.length; next = at + 1;
      });
      const spread = Math.max(...taken) - Math.min(...taken);
      if (letters > best.letters || (letters === best.letters && spread < best.spread)) best = { letters, hits: [...taken].sort((x, y) => x - y), spread };
    }
    piece.found = best.letters / piece.size;
    if (piece.found < sure) continue;
    // (a short sentence that was dropped finds words LIKE its own in any line of the same length, and not one that IS its own)
    if (piece.found < 0.6 && !best.hits.some((hit) => piece.words.some(({ w }) => w === there[hit].w))) continue;
    Object.assign(piece, { share: piece.found, start: there[best.hits[0]].from, end: there[best.hits[best.hits.length - 1]].to });
    best.hits.forEach((hit, k) => { used.add(hit); if (k && hit - best.hits[k - 1] <= 3) for (let i = best.hits[k - 1] + 1; i < hit; i += 1) used.add(i); }); // (a word or two between them: the piece's own, corrected into others)
  }
  return all;
}
/**
 * The pieces of the given text the result does not hold, in the order of the text.
 * @param {string[]} asks  questions the reader asked beside the work whose place could not be told: such a sentence is not owed by the work
 */
export function partsMissing(given, result, { asks = [] } = {}) {
  if (!String(result || '').trim()) return [];
  const aligned = alignPieces(given, result); if (!aligned) return [];
  const asked = asks.map((ask) => wordsOf(ask)).filter((words) => words.length);
  const isAsked = (piece) => asked.some((words) => piece.words.filter((word) => words.some((other) => sameOrCorrected(word, other))).length * 2 >= piece.words.length);
  return aligned.filter((piece) => piece.share < PART_KEPT_SHARE && !isAsked(piece)).map(({ from, to, text, found }) => ({ from, to, text, found }));
}
/** Of the missing pieces, those of which nothing that could be a correction is there. */
export const partsLost = (missing) => missing.filter((piece) => piece.found < PART_LOST_SHARE);
/** Is what came back a version of the given text at all? Not when most of its words are in pieces of which nothing is there. */
export const holdsMost = (given, missing) => { const size = (list) => list.reduce((n, piece) => n + wordsOf(piece.text).length, 0); return size(partsLost(missing)) * 2 <= wordsOf(given).length; };
/** The result with the missing pieces put back, each after the piece that stands before it in the given text (or before all of it). */
export function withPartsBack(given, result, missing) {
  const aligned = alignPieces(given, result); if (!aligned || !missing.length) return String(result || '');
  const lost = new Set(missing.map((piece) => piece.from)); const puts = new Map();
  let after = -1;
  for (const piece of aligned) {
    if (!lost.has(piece.from)) { if (piece.share >= PART_KEPT_SHARE) after = piece.end; continue; }
    puts.set(after, [...(puts.get(after) || []), { text: piece.text, line: /[\r\n]/u.test(String(given).slice(piece.from, piece.to)) || piece.from === 0 || /[\r\n]\s*$/u.test(String(given).slice(0, piece.from)) }]);
  }
  let value = String(result);
  for (const [at, list] of [...puts.entries()].sort((a, b) => b[0] - a[0])) {
    const own = list.map((piece) => piece.text).join(' ');
    if (at < 0) {
      const first = aligned.filter((piece) => piece.share >= PART_KEPT_SHARE).reduce((n, piece) => Math.min(n, piece.start), value.length);
      const head = value.lastIndexOf('\n', first) + 1; // (before the first line that holds the reader's text: an introduction or a heading stays above it)
      value = value.slice(0, head) + own + (/[\r\n]/u.test(value.trim()) ? '\n' : ' ') + value.slice(head);
      continue;
    }
    const row = value.slice(value.lastIndexOf('\n', at - 1) + 1, (value.indexOf('\n', at) + 1 || value.length + 1) - 1);
    const listed = /^\s*(?:\||[-*\u2022]\s|\d+[.)-]\s|#{1,6}\s)/u.exec(row); // (a row of a table, a point of a list, a heading: the piece goes on a line of its own after it)
    const close = value.slice(at).match(/^[\p{M}*_"'\u00BB\u201D)\]]*[.!?\u061F\u2026\u061B;:\u060C,]*["'\u00BB\u201D)\]*_]*/u)[0].length;
    if (listed) { const end = value.indexOf('\n', at) < 0 ? value.length : value.indexOf('\n', at); const mark = /^\s*([-*\u2022])\s/u.exec(row); value = value.slice(0, end) + '\n' + (mark ? mark[0] : '') + own + value.slice(end); continue; }
    const ownLine = list[0].line && /[\r\n]/u.test(String(given)) && /^\s*(?:\n|$)/u.test(value.slice(at + close));
    value = value.slice(0, at + close) + (ownLine ? '\n' : ' ') + own + value.slice(at + close);
  }
  return value;
}
