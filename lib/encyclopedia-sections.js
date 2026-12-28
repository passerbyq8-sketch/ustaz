// lib/encyclopedia-sections.js
// CC30 E2 (2026-12-22): THE ENCYCLOPEDIA'S ARTICLES CUT INTO THEIR OWN NUMBERED SECTIONS.
// MEASURED (CC29, lines 25 and 27 of its ladder): the search file holds 8.3 M of the articles' 34.1 M characters (24.4%); an article is
// thousands of characters (median 6,893; 2,071 of 2,102 longer than the judge's window) and the judge was shown 900 of them around the
// asker's words -- the ruling was inside what the judge was shown for 3 questions of 32.
// This module cuts an article (the text lib/data/fiqh-articles.bin holds, read as lib/case-excerpt.js reads it) by the article's OWN
// marks and by nothing else: its paragraphs (a blank line), and its numbered sections -- a paragraph that opens with the NEXT number of
// the article's own run (1, 2, 3 ...) and a dash; a number that is not the next one is a list inside a section and opens nothing. A short
// line that ends in a colon right before a numbered section is that section's heading and goes with it. A section longer than the
// judge's window is cut into the least number of pieces that holds it, each near its even share: at the end of a paragraph where one is
// near, else at a sentence end, else at a space; never right after a heading and never leaving a piece too short to stand alone. No word list, no entry title, no record id: the marks are the encyclopedia's.
// A unit is { n, k, start, end }: section n (0: the text before the first numbered section, or an article with none), piece k of it
// (from 1), and the characters [start, end) of the article -- nothing of the text is copied: the reader slices the article.
import { openSync, readSync, statSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
/** About the judge's window (lib/before-writing-v2.js BW2_WINDOW_CHARS): the size a piece is cut to. */
export const SECTION_CHARS = 900;
/** No cut leaves a piece shorter than this. */
export const SECTION_TAIL_CHARS = 200;
/** A heading is a paragraph of one line no longer than this that ends in a colon. */
export const SECTION_HEADING_CHARS = 120;

export function resolveArticlesPath() {
  const candidates = [join(process.cwd(), 'lib', 'data', 'fiqh-articles.bin'), join(HERE, 'data', 'fiqh-articles.bin')];
  for (const p of candidates) if (existsSync(p)) return p;
  return candidates[0];
}
let archive = null;
let archiveSlots = 0;
/** The article of entry number `number` (F00100 is 100), whole; '' where the archive holds none. Never throws. */
export function articleByNumber(number) {
  try {
    if (archive === null) { const file = resolveArticlesPath(); archive = openSync(file, 'r'); archiveSlots = statSync(file).size; }
    if (!Number.isInteger(number) || number < 0 || (number + 2) * 4 > archiveSlots) return '';
    const offsets = Buffer.alloc(8);
    if (readSync(archive, offsets, 0, 8, number * 4) !== 8) return '';
    const start = offsets.readUInt32LE(0); const length = offsets.readUInt32LE(4) - start;
    if (length <= 0 || length > 4_000_000) return '';
    const compressed = Buffer.allocUnsafe(length);
    if (readSync(archive, compressed, 0, length, start) !== length) return '';
    return inflateSync(compressed).toString('utf8');
  } catch { return ''; }
}

/** CC50 A: the sizes of the entries `first` to `last` in the archive, as it holds them (0: no article) -- what tells how far into its volume an entry stands. [] where it cannot be read. */
export function articleSizes(first, last) {
  try {
    if (archive === null) { const file = resolveArticlesPath(); archive = openSync(file, 'r'); archiveSlots = statSync(file).size; }
    if (!Number.isInteger(first) || !Number.isInteger(last) || first < 0 || last < first || last - first > 5000 || (last + 2) * 4 > archiveSlots) return [];
    const slots = Buffer.alloc((last - first + 2) * 4);
    if (readSync(archive, slots, 0, slots.length, first * 4) !== slots.length) return [];
    return Array.from({ length: last - first + 1 }, (_one, i) => Math.max(0, slots.readUInt32LE((i + 1) * 4) - slots.readUInt32LE(i * 4)));
  } catch { return []; }
}

/** The same article read from the archive's own bytes (the tool that writes the sections file and the guard read it so). */
export function articleFromBytes(bytes, number) {
  try {
    if (!Number.isInteger(number) || number < 0 || (number + 2) * 4 > bytes.length) return '';
    const start = bytes.readUInt32LE(number * 4); const length = bytes.readUInt32LE(number * 4 + 4) - start;
    if (length <= 0 || length > 4_000_000 || start + length > bytes.length) return '';
    return inflateSync(bytes.subarray(start, start + length)).toString('utf8');
  } catch { return ''; }
}

// the paragraphs of a text: [start, end) of each run of lines between blank lines
function paragraphsOf(text) {
  const out = [];
  const re = /[^\n]+(?:\n(?![ \t\r]*\n)[^\n]*)*/gu;
  for (const m of text.matchAll(re)) {
    const raw = m[0]; const lead = raw.length - raw.trimStart().length; const body = raw.trim();
    if (body) out.push({ start: m.index + lead, end: m.index + lead + body.length });
  }
  return out;
}
const NUMBERED = /^(\d{1,4})[ \t]*[-\u2013\u2014][ \t]/u;
const isHeading = (text, p) => { const s = text.slice(p.start, p.end); return s.length <= SECTION_HEADING_CHARS && !s.includes('\n') && /[:\uFE55]$/u.test(s) && !NUMBERED.test(s); };

// the pieces of one section (a run of paragraphs): the section whole where it is no longer than the window; else as many pieces as the
// window asks (the least number that holds it), each cut near its even share -- at the end of a paragraph where one is near, else at a
// sentence end, else at a space -- never right after a heading, never leaving a piece too short to stand alone
function piecesOf(source, paragraphs, size, tail) {
  const start = paragraphs[0].start;
  const end = paragraphs[paragraphs.length - 1].end;
  if (end - start <= size) return [[start, end]];
  const bounds = [];
  for (let i = 1; i < paragraphs.length; i += 1) if (!isHeading(source, paragraphs[i - 1])) bounds.push({ end: paragraphs[i - 1].end, next: paragraphs[i].start });
  const pieces = [];
  let at = start;
  while (end - at > size) {
    const left = end - at;
    const target = at + Math.round(left / Math.ceil(left / size));
    const lo = at + Math.max(tail, Math.floor(size / 3));
    const hi = Math.max(lo, Math.min(at + size, end - tail));
    let cut = null;
    let cost = Infinity;
    // (the end of a paragraph is worth a quarter of a window of distance from the even share)
    for (const b of bounds) { if (b.end < lo || b.end > hi) continue; const c = Math.abs(b.end - target) - size / 4; if (c < cost) { cost = c; cut = { end: b.end, next: b.next }; } }
    const slice = source.slice(at, hi);
    for (const m of slice.matchAll(/[.\u061F!\u06D4\u061B](?=\s)/gu)) { const p = at + m.index + 1; if (p < lo) continue; const c = Math.abs(p - target); if (c < cost) { cost = c; cut = { end: p, next: p }; } }
    if (cut === null) { const sp = slice.lastIndexOf(' '); const p = sp > 0 && at + sp >= lo ? at + sp : hi; cut = { end: p, next: p }; }
    let next = cut.next;
    while (next < end && /\s/u.test(source[next])) next += 1;
    pieces.push([at, cut.end]);
    at = next;
  }
  if (end > at) pieces.push([at, end]);
  return pieces;
}

/** The units of one article, in the article's order. Pure: the same text gives the same units. */
export function cutArticle(text, { size = SECTION_CHARS, tail = SECTION_TAIL_CHARS } = {}) {
  const source = String(text || '');
  const paragraphs = paragraphsOf(source);
  if (!paragraphs.length) return [];
  // 1. the sections: each a run of paragraphs
  const sections = [{ n: 0, paragraphs: [] }];
  let expected = 1;
  for (const p of paragraphs) {
    const m = NUMBERED.exec(source.slice(p.start, Math.min(p.end, p.start + 12)));
    if (m && Number(m[1]) === expected) {
      const opened = { n: expected, paragraphs: [] };
      // (the headings right before it are its own)
      const before = sections[sections.length - 1];
      const moved = [];
      while (before.paragraphs.length && isHeading(source, before.paragraphs[before.paragraphs.length - 1])) moved.unshift(before.paragraphs.pop());
      opened.paragraphs.push(...moved, p);
      sections.push(opened);
      expected += 1;
    } else sections[sections.length - 1].paragraphs.push(p);
  }
  // (what stands before the first numbered section, where it is too short to stand alone -- the entry's own title line -- is that section's)
  if (sections.length >= 2 && sections[0].paragraphs.length) {
    const first = sections[0].paragraphs;
    if (first[first.length - 1].end - first[0].start < tail) { sections[1].paragraphs.unshift(...first); sections[0].paragraphs = []; }
  }
  // 2. the pieces of each section
  const units = [];
  for (const section of sections) {
    if (!section.paragraphs.length) continue;
    piecesOf(source, section.paragraphs, size, tail).forEach(([start, end], k) => units.push({ n: section.n, k: k + 1, start, end }));
  }
  return units;
}
