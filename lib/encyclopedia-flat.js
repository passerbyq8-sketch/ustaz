// lib/encyclopedia-flat.js
// CC52 E (2026-12-28): THE ENCYCLOPEDIA'S SECTIONS INDEX IN A FORM THAT IS READ AS IT LIES ON THE DISK.
// MEASURED (CC51-evidence/C-MEASURE.txt; CC52-evidence/E-MEASURE.txt): opening lib/data/fiqh-sections.index.json.gz takes 1.8 s on a free core and
// 5.5 s on a slow one -- a twentieth of it gunzip, a quarter JSON.parse, two thirds MiniSearch building its own maps out of what was parsed -- and
// the process then holds some 700 MB for it. In a fresh process a turn's first searches wait for that, and the ones the gather's limit cuts are lost.
// This file holds the SAME index -- MiniSearch's own tree of words, node for node and edge for edge in the order it stands in after a load, and the
// same places -- as whole numbers in arrays and one block of letters: opening it is reading it, nothing is built. The search below is MiniSearch's
// own search (minisearch 7.2.0: executeQuery, executeQuerySpec, termResults, calcBM25Score, fuzzySearch) over those arrays, for the one way this
// module searches: every word also as a beginning (`prefix`) and with its slips (`fuzzy`), any word is enough (OR), a weight a field. The same sums
// are done in the same order, so the scores are the same numbers to the last bit and units of one score stand in the same order.
// Written by tools/build-encyc-flat.mjs from the sections file that is there; lib/encyclopedia.js opens it (openSections) where CC52_E_INDEX is on.
//
// THE FILE: one line of JSON, padded with spaces to a multiple of eight bytes -- { format, records, articles, size, count, entries (as in the sections
// file's own head), of: the SHA-256 of the sections file it was made from, average: the two fields' mean lengths, words, arrays: [[name, kind, length]] }
// -- then the arrays in that order, each from a multiple of eight bytes, in the byte order of the machines it runs on (little end first).
//   letters     u16  the letters of the edges, one block
//   nodeEdge    u32  a node's first edge; the next node's is its end        nodeWord / nodeEnd  u32  the first word under a node, and the first after them
//   edgeAt      u32  an edge's first letter in the block                    edgeLen  u16  how many (0: the node is itself the end of a word)
//   edgeTo      u32  the node it leads to (for an edge of no letters: the word's number)
//   wordLen     u16  a word's letters                                       (words are numbered in the order the tree is walked)
//   place0/1    u32  where a word's places in the text / in the title begin (its text's end where its title's begin; those end where the next word's text's begin)
//   unit        u16  the unit of a place                                    times    u8   how often the word stands in it
//   length0/1   u16  a unit's lengths                                       a n k s e      a unit's article, section, piece, first letter and end
export const ENCYC_FLAT_FORMAT = 1;

const KINDS = Object.freeze({ u8: Uint8Array, u16: Uint16Array, u32: Uint32Array });
const up8 = (n) => Math.ceil(n / 8) * 8;
const LITTLE = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;

/** The arrays of a loaded index (`mini`: MiniSearch with the sections' own fields, text first and title second), as the file holds them. Throws where one does not fit. */
export function flatArrays(mini) {
  if (mini._fieldIds.search !== 0 || mini._fieldIds.term !== 1) throw new Error('other fields');
  const letters = []; const nodeEdge = []; const nodeWord = []; const nodeEnd = []; const edgeAt = []; const edgeLen = []; const edgeTo = [];
  const wordLen = []; const place0 = []; const place1 = []; const unit = []; const times = [];
  const placesOf = (data) => { if (!data) return; for (const [id, n] of data) { unit.push(id); times.push(n); } };
  const walk = (tree, depth) => {
    const node = nodeWord.length;
    nodeWord.push(wordLen.length); nodeEnd.push(0); nodeEdge.push(edgeAt.length);
    const first = edgeAt.length;
    for (const key of tree.keys()) { edgeAt.push(letters.length); edgeLen.push(key.length); edgeTo.push(0); for (let i = 0; i < key.length; i += 1) letters.push(key.charCodeAt(i)); }
    let edge = first;
    for (const [key, value] of tree) {
      if (key === '') {
        edgeTo[edge] = wordLen.length;
        wordLen.push(depth);
        place0.push(unit.length); placesOf(value.get(0));
        place1.push(unit.length); placesOf(value.get(1));
      } else edgeTo[edge] = walk(value, depth + key.length);
      edge += 1;
    }
    nodeEnd[node] = wordLen.length;
    return node;
  };
  walk(mini._index._tree, 0);
  nodeEdge.push(edgeAt.length); place0.push(unit.length);
  const count = mini._documentCount;
  const col = (of) => Array.from({ length: count }, (_one, id) => of(id));
  const length0 = col((id) => mini._fieldLength.get(id)[0]); const length1 = col((id) => mini._fieldLength.get(id)[1]);
  const kept = (key) => col((id) => mini._storedFields.get(id)[key]);
  const made = [
    ['letters', 'u16', letters], ['nodeEdge', 'u32', nodeEdge], ['nodeWord', 'u32', nodeWord], ['nodeEnd', 'u32', nodeEnd], ['edgeAt', 'u32', edgeAt], ['edgeLen', 'u16', edgeLen], ['edgeTo', 'u32', edgeTo],
    ['wordLen', 'u16', wordLen], ['place0', 'u32', place0], ['place1', 'u32', place1], ['unit', 'u16', unit], ['times', 'u8', times], ['length0', 'u16', length0], ['length1', 'u16', length1],
    ['a', 'u32', kept('a')], ['n', 'u16', kept('n')], ['k', 'u16', kept('k')], ['s', 'u32', kept('s')], ['e', 'u32', kept('e')],
  ];
  return made.map(([name, kind, values]) => {
    const array = KINDS[kind].from(values);
    for (let i = 0; i < values.length; i += 1) if (array[i] !== values[i]) throw new Error('a number of ' + name + ' does not fit ' + kind);
    return [name, kind, array];
  });
}

/** The file's bytes: `head` as the sections file has it, `of` the SHA-256 of that file, `mini` the index it holds. */
export function flatFile({ head, of, mini }) {
  if (!LITTLE) throw new Error('written on a machine of the other byte order');
  const arrays = flatArrays(mini);
  const words = arrays.find(([name]) => name === 'wordLen')[2].length;
  const { format: _format, ...told } = head;
  const line = JSON.stringify({ format: ENCYC_FLAT_FORMAT, ...told, of, average: [mini._avgFieldLength[0], mini._avgFieldLength[1]], words, arrays: arrays.map(([name, kind, array]) => [name, kind, array.length]) });
  const bytes = Buffer.byteLength(line, 'utf8') + 1;
  const parts = [Buffer.from(line + ' '.repeat(up8(bytes) - bytes) + '\n', 'utf8')];
  for (const [, , array] of arrays) { parts.push(Buffer.from(array.buffer, array.byteOffset, array.byteLength)); parts.push(Buffer.alloc(up8(array.byteLength) - array.byteLength)); }
  return Buffer.concat(parts);
}

/** The head line of a file's bytes and where its arrays begin; null where it is not such a file. */
export function flatHead(bytes) {
  const cut = bytes.indexOf(10);
  if (cut < 0) return null;
  const head = JSON.parse(bytes.subarray(0, cut).toString('utf8'));
  return head && head.format === ENCYC_FLAT_FORMAT && Array.isArray(head.arrays) && (cut + 1) % 8 === 0 ? { head, at: cut + 1 } : null;
}

/** The store of a file's bytes: views of them, nothing copied (but where the bytes themselves do not lie on a multiple of eight). null where the file is not whole. */
export function openFlat(bytes, told = flatHead(bytes)) {
  if (!LITTLE || !told) return null;
  const whole = bytes.byteOffset % 8 === 0 ? bytes : new Uint8Array(bytes);
  const store = { head: told.head, average: told.head.average, count: told.head.count };
  let at = told.at;
  for (const [name, kind, length] of told.head.arrays) {
    const Kind = Object.prototype.hasOwnProperty.call(KINDS, kind) ? KINDS[kind] : null;
    if (!Kind || at + length * Kind.BYTES_PER_ELEMENT > whole.length) return null;
    store[name] = new Kind(whole.buffer, whole.byteOffset + at, length);
    at = up8(at + length * Kind.BYTES_PER_ELEMENT);
  }
  if (at !== whole.length || !store.a || store.a.length !== store.count || !store.wordLen || store.wordLen.length !== told.head.words) return null;
  return store;
}

// minisearch 7.2.0's own numbers (defaultSearchOptions, defaultBM25params)
const WEIGHT_PREFIX = 0.375; const WEIGHT_FUZZY = 0.45; const MAX_FUZZY = 6;
const BM_K = 1.2; const BM_B = 0.7; const BM_D = 0.5;

/** Where the walk of `word` ends: { node, from, to } -- the node it reaches, and the words that begin with it, [from, to) (word: the number of the word itself, -1 where it is none). */
function reach(store, word) {
  const { letters, nodeEdge, nodeWord, nodeEnd, edgeAt, edgeLen, edgeTo } = store;
  let node = 0; let pos = 0;
  walk: while (pos < word.length) {
    for (let edge = nodeEdge[node]; edge < nodeEdge[node + 1]; edge += 1) {
      const long = edgeLen[edge];
      if (!long || letters[edgeAt[edge]] !== word.charCodeAt(pos)) continue;
      const left = Math.min(long, word.length - pos);
      let i = 1;
      while (i < left && letters[edgeAt[edge] + i] === word.charCodeAt(pos + i)) i += 1;
      if (i < left) return { from: 0, to: 0, word: -1 };
      node = edgeTo[edge];
      if (left < long) return { from: nodeWord[node], to: nodeEnd[node], word: -1 }; // (the word ends inside this edge)
      pos += long;
      continue walk;
    }
    return { from: 0, to: 0, word: -1 };
  }
  for (let edge = nodeEdge[node]; edge < nodeEdge[node + 1]; edge += 1) if (edgeLen[edge] === 0) return { from: nodeWord[node], to: nodeEnd[node], word: edgeTo[edge] };
  return { from: nodeWord[node], to: nodeEnd[node], word: -1 };
}

/** The words within `most` slips of `word`, in the tree's order: [[number, slips], ...] (MiniSearch's fuzzySearch: the same matrix, the same stops). */
function near(store, word, most) {
  const { letters, nodeEdge, edgeAt, edgeLen, edgeTo } = store;
  const n = word.length + 1; const rows = n + most;
  const matrix = new Uint8Array(rows * n).fill(most + 1);
  for (let j = 0; j < n; j += 1) matrix[j] = j;
  for (let i = 1; i < rows; i += 1) matrix[i * n] = i;
  const codes = Array.from({ length: word.length }, (_one, i) => word.charCodeAt(i));
  const out = [];
  const step = (node, m) => {
    edges: for (let edge = nodeEdge[node]; edge < nodeEdge[node + 1]; edge += 1) {
      const long = edgeLen[edge];
      if (long === 0) { const slips = matrix[m * n - 1]; if (slips <= most) out.push([edgeTo[edge], slips]); continue; }
      let i = m;
      for (let pos = 0; pos < long; pos += 1, i += 1) {
        const letter = letters[edgeAt[edge] + pos];
        const row = n * i; const before = row - n;
        let least = matrix[row];
        const lo = Math.max(0, i - most - 1); const hi = Math.min(n - 1, i + most);
        for (let j = lo; j < hi; j += 1) {
          const slips = matrix[row + j + 1] = Math.min(matrix[before + j] + (letter !== codes[j] ? 1 : 0), matrix[before + j + 1] + 1, matrix[row + j] + 1);
          if (slips < least) least = slips;
        }
        if (least > most) continue edges;
      }
      step(edgeTo[edge], i);
    }
  };
  step(0, 1);
  return out;
}

/**
 * The units that answer `words` (the query's words as the index writes its own), best first: [{ unit, score }].
 * `fuzzy`: the share of a word's letters that may be slips; `boost`: the weight of the two fields, the text's and the title's.
 */
export function searchFlat(store, words, { fuzzy = 0.2, boost = [1, 4] } = {}) {
  const { wordLen, place0, place1, unit, times, length0, length1, average, count } = store;
  const total = new Float64Array(count); const met = new Uint16Array(count); const order = [];
  const score = new Float64Array(count); const mark = new Uint32Array(count);
  const asked = [];
  let turn = 0;
  for (const word of words) {
    turn += 1;
    const found = [];
    const add = (from, to, lengths, mean, weight) => {
      const matching = to - from;
      for (let p = from; p < to; p += 1) {
        const id = unit[p]; const often = times[p];
        const rare = Math.log(1 + (count - matching + 0.5) / (matching + 0.5));
        const raw = rare * (BM_D + often * (BM_K + 1) / (often + BM_K * (1 - BM_B + BM_B * lengths[id] / mean)));
        if (mark[id] === turn) score[id] += weight * raw;
        else { mark[id] = turn; score[id] = weight * raw; found.push(id); }
      }
    };
    const places = (number, weight) => {
      add(place0[number], place1[number], length0, average[0], weight * boost[0]);
      add(place1[number], place0[number + 1], length1, average[1], weight * boost[1]);
    };
    const begun = reach(store, word);
    if (begun.word >= 0) places(begun.word, 1);
    const most = Math.min(MAX_FUZZY, Math.round(word.length * fuzzy));
    const slipped = most ? near(store, word, most) : [];
    // (the words that begin with it, as MiniSearch's iterator gives them: the last of the tree first)
    for (let number = begun.to - 1; number >= begun.from; number -= 1) {
      const more = wordLen[number] - word.length;
      if (more) places(number, WEIGHT_PREFIX * wordLen[number] / (wordLen[number] + 0.3 * more));
    }
    for (const [number, slips] of slipped) {
      if (!slips || (number >= begun.from && number < begun.to)) continue;
      places(number, WEIGHT_FUZZY * wordLen[number] / (wordLen[number] + slips));
    }
    const again = asked.includes(word); asked.push(word);
    for (const id of found) {
      if (met[id] === 0) { order.push(id); total[id] = score[id]; met[id] = 1; }
      else { total[id] += score[id]; if (!again) met[id] += 1; }
    }
  }
  return order.map((id) => ({ unit: id, score: total[id] * met[id] })).sort((x, y) => y.score - x.score);
}
