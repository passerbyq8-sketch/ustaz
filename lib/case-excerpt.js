import { openSync, readSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

let archive;
function articleText(id) {
  if (!/^F\d{5}$/.test(id)) return '';
  try {
    archive ??= openSync(new URL('./data/fiqh-articles.bin', import.meta.url), 'r');
    const offsets = Buffer.alloc(8);
    if (readSync(archive, offsets, 0, 8, Number(id.slice(1)) * 4) !== 8) return '';
    const start = offsets.readUInt32LE(0), length = offsets.readUInt32LE(4) - start;
    if (length <= 0 || length > 4_000_000) return '';
    const compressed = Buffer.allocUnsafe(length);
    if (readSync(archive, compressed, 0, length, start) !== length) return '';
    return inflateSync(compressed).toString('utf8');
  } catch { return ''; }
}

// A judge decision selects the source. Locate the passage the judge actually read in the
// authentic text, then widen both sides without scoring sections by question vocabulary.
const WINDOW = 12000;
const fold = value => value.replace(/[\u064b-\u0652\u0670\u0640]/gu, '')
  .replace(/[\u0623\u0625\u0622\u0671]/gu, '\u0627').replace(/\u0629/gu, '\u0647')
  .replace(/\u0649/gu, '\u064a').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function authenticWindow(row, window) {
  const original = row.kind === 'encyclopedia' ? articleText(row.recordId || row.id) : row.fullText;
  if (!original || !window) return '';
  if (original.length <= WINDOW) return original;
  const needle = fold(window).split(/\s+/u);
  const words = [], offsets = [];
  for (const match of original.matchAll(/[^\s]+/gu)) {
    for (const word of fold(match[0]).split(' ').filter(Boolean)) {
      words.push(word);
      offsets.push(match.index);
    }
  }
  const haystack = ' ' + words.join(' ') + ' ';
  // Match verbatim groups only. The retrieval window can contain ellipses or disjoint atoms.
  // Try its middle first, then its edges. An unlocatable passage must keep its original citation.
  for (const at of [Math.floor(needle.length / 2), 0, Math.max(0, needle.length - 9)]) {
    const group = needle.slice(at, at + 9);
    if (group.length < 4) continue;
    const hit = haystack.indexOf(' ' + group.join(' ') + ' ');
    if (hit < 0) continue;
    const index = hit === 0 ? 0 : haystack.slice(1, hit).split(' ').length;
    const start = Math.max(0, Math.min(original.length - WINDOW, offsets[index] - WINDOW / 2));
    const lo = start ? original.indexOf(' ', start) + 1 || start : 0;
    const end = lo + WINDOW;
    const hi = end < original.length ? Math.max(lo, original.lastIndexOf(' ', end)) : original.length;
    return original.slice(lo, hi);
  }
  return '';
}

/**
 * CC45 L1: the window the judge was shown, found in the article's own letters, and what the article holds on both sides of it, `max` letters at most, cut at spaces;
 * the article whole where it is no longer than that; '' where the window is not found in it (the row is then handed over as before).
 */
export function windowWithin(row, window, max) {
  const original = row && row.kind === 'encyclopedia' ? articleText(row.recordId || row.id) : '';
  const needle = fold(String(window || '')).split(/\s+/u).filter(Boolean);
  if (!original || needle.length < 9 || !(max > 0)) return '';
  if (original.length <= max) return original;
  const words = [], starts = [], ends = [];
  for (const match of original.matchAll(/[^\s]+/gu)) for (const word of fold(match[0]).split(' ').filter(Boolean)) { words.push(word); starts.push(match.index); ends.push(match.index + match[0].length); }
  const haystack = ' ' + words.join(' ') + ' ';
  const placeOf = (at) => { const hit = haystack.indexOf(' ' + needle.slice(at, at + 9).join(' ') + ' '); return hit < 0 ? -1 : hit === 0 ? 0 : haystack.slice(1, hit).split(' ').length; };
  const tail = needle.length - 9; const mid = Math.floor(tail / 2);
  const first = placeOf(0); const last = placeOf(tail); let from = -1; let to = -1;
  if (first >= 0 && last >= first && last - first <= tail + 9) { from = first; to = last + 8; }
  else { const at = placeOf(mid); if (at >= 0) { from = Math.max(0, at - mid); to = Math.min(words.length - 1, from + needle.length - 1); } }
  if (from < 0) return '';
  const lo = starts[from]; const room = max - (ends[to] - lo);
  const left = room > 0 ? Math.max(0, Math.min(lo, Math.max(Math.floor(room / 2), room - (original.length - ends[to])))) : 0;
  const start = left > 0 && left < lo ? original.indexOf(' ', lo - left) + 1 || lo : lo - left;
  const stop = Math.min(original.length, start + max);
  return original.slice(start, stop < original.length ? Math.max(start, original.lastIndexOf(' ', stop)) : stop).trim();
}

/**
 * CC49 C: the passage the judge was shown, in the article's own letters: the paragraphs it stands in, whole, with the one before them and the one after them. '' where the article does not hold
 * the window word for word, but for a word cut at its edge (the row is then handed over as before).
 */
export function passageWithin(row, window) {
  const original = row && row.kind === 'encyclopedia' ? articleText(row.recordId || row.id) : '';
  const said = fold(String(window || '')).split(' ').filter(Boolean);
  if (!original || said.length < 6) return '';
  const words = [], starts = [], ends = [];
  for (const match of original.matchAll(/[^\s]+/gu)) for (const word of fold(match[0]).split(' ').filter(Boolean)) { words.push(word); starts.push(match.index); ends.push(match.index + match[0].length); }
  const haystack = ' ' + words.join(' ') + ' ';
  // (a stored text may be cut inside a word: the window's first word or its last may be a piece of one, and its paragraph is given whole)
  let hit = -1; let size = 0;
  for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 1]]) { const part = said.slice(a, said.length - b); hit = haystack.indexOf(' ' + part.join(' ') + ' '); if (hit >= 0) { size = part.length; break; } }
  if (hit < 0) return '';
  const from = hit === 0 ? 0 : haystack.slice(1, hit).split(' ').length;
  const before = original.slice(0, original.lastIndexOf('\n', starts[from]) + 1).trimEnd();
  const stop = original.indexOf('\n', ends[from + size - 1]);
  const after = stop < 0 ? null : /[^\s][^\n]*/u.exec(original.slice(stop));
  return original.slice(before.lastIndexOf('\n') + 1, stop < 0 ? original.length : after ? stop + after.index + after[0].length : stop).trim();
}

/**
 * CC49 C: the passage first, then what the row holds today beside it, in its own order and no paragraph twice, up to the letters the row holds today: the passage is never cut and nothing else is
 * added, so the row is longer than today only where the passage with its two paragraphs is.
 */
export function passageBeside(passage, today) {
  const most = String(today || '').length; const bare = (text) => String(text).replace(/\p{N}+/gu, ' '); let out = passage;
  for (const part of String(today || '').split(/\n+/u).map((one) => one.trim()).filter((one) => /\p{L}/u.test(one))) {
    if (holdsAllOf(bare(passage), bare(part))) continue;
    const room = most - out.length - 2;
    if (part.length <= room) { out += '\n\n' + part; continue; }
    const cut = part.slice(0, Math.max(0, room)); const at = cut.lastIndexOf(' ');
    if (at > 0) out += '\n\n' + cut.slice(0, at).trimEnd();
    break;
  }
  return out;
}

/** CC45 L1: does the window hold every word of the text (their letters folded)? The judge was then shown it whole. */
export const holdsAllOf = (window, text) => (' ' + fold(String(window || '')) + ' ').includes(' ' + fold(String(text || '')) + ' ');

// CC45 L1: the window each kept encyclopedia row was judged on, beside the row and never in it (read by the turn only where its switch is on)
const KEPT_WINDOWS = new WeakMap();
export const keptWindowOf = (row) => KEPT_WINDOWS.get(row) || '';

export function expandKeptSource(candidates, decided) {
  const included = new Set(decided.keep);
  for (const n of included) { const item = candidates[n - 1]; if (item && item.row.kind === 'encyclopedia') KEPT_WINDOWS.set(item.row, item.window); }
  const ordered = [...new Set([...(decided.direct || []), ...decided.keep])];
  for (const n of ordered) {
    const item = candidates[n - 1];
    if (!included.has(n) || !item || item.row.kind !== 'encyclopedia') continue;
    const selected = authenticWindow(item.row, item.window);
    if (!selected) continue;
    item.row.caseExcerpt = selected;
    return;
  }
}

export function withCaseExcerpt(previous, selected) {
  if (!selected || previous.includes(selected)) return previous;
  if (!previous || selected.includes(previous)) return selected;
  return selected + '\n\n' + previous;
}
