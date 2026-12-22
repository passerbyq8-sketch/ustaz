// lib/encyclopedia.js
// In-process candidate search over the Kuwaiti Fiqh Encyclopedia (3070 records).
// The artifact is immutable and local. This module may rank candidates; it never declares
// one relevant evidence. That decision belongs to lib/stored-deen.js and happens before a
// record is exposed to an answer model or a source card.

import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { gunzip, gunzipSync, gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';

const HERE = dirname(fileURLToPath(import.meta.url)); // .../lib
const STORED_RECORD_MARK = Symbol('ustaz.stored-fiqh-record');

export function isStoredCorpusRecord(record) {
  return !!(record && record[STORED_RECORD_MARK] === true);
}

// Normalize Arabic to EXACTLY match how the source `search` field was normalized:
// strip harakat + superscript-alef + tatweel; fold أ إ آ ٱ -> ا; ة -> ه; ى -> ي.
// Hamza forms (ء ئ ؤ) are PRESERVED, matching the source. Applied identically to the
// incoming query so query tokens line up with indexed tokens (silent-mismatch guard).
function normalizeArabic(s) {
  return (s || '')
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')       // ً ٌ ٍ َ ُ ِ ّ ْ + ٰ + ـ
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')  // أ إ آ ٱ -> ا
    .replace(/\u0629/g, '\u0647')                      // ة -> ه
    .replace(/\u0649/g, '\u064A')                      // ى -> ي
    .replace(/\s+/g, ' ')
    .trim();
}
function normalizeTerm(term) {
  return normalizeArabic(String(term)).toLowerCase();
}

function resolveGzPath() {
  const candidates = [
    join(process.cwd(), 'lib', 'data', 'fiqh-search.json.gz'), // Vercel (includeFiles) + local dev
    join(HERE, 'data', 'fiqh-search.json.gz'),                 // module-relative fallback
  ];
  for (const p of candidates) if (existsSync(p)) return p;
  return candidates[0]; // let read throw a clear ENOENT if truly absent
}

let _indexPromise = null;
// SPEED FIX 2, C2: true once a build has resolved in this process. Read by the before-writing path
// (lib/before-writing-v2.js gatherBw2), which must not hold retrieval on a cold build.
let _ready = false;

// ENCYC_V1 (sources order 2026-09-24) -- THE YIELDING BUILD, AND WHY IT EXISTS.
// The ordinary build below is ONE synchronous run: gunzip, JSON.parse and addAll over 3,045
// records, measured 1.6-2.8 s on the first call of a process. While it runs nothing else in the
// process runs -- not the reply to a network call it was meant to overlap, not a timer -- so a
// deadline raced against it can never fire. `warmEncyclopedia()` builds the SAME index from the
// SAME records in the SAME order with the SAME options, but gunzips off the main thread and adds
// the records in chunks that hand the event loop back between them (MiniSearch's own addAllAsync).
// The longest stall is then JSON.parse (~0.1 s). Nothing else changes: `yielding` defaults to
// false, so every caller that does not ask for it builds exactly as before.
const WARM_CHUNK_SIZE = 50;
const gunzipAsync = (buffer) => new Promise((resolve, reject) => {
  gunzip(buffer, (error, out) => (error ? reject(error) : resolve(out)));
});

// ---------------------------------------------------------------- CC30 E1 (2026-12-22): THE PREBUILT INDEX
// MEASURED (CC29 ACC-C-COLD; CC30 AC-E1, five fresh processes each way on one machine): the build takes 1,973 to 2,174 ms in one run and
// 2,314 to 2,421 ms yielding; the before-writing gather waited 300 ms for it and then asked the encyclopedia nothing (cold in 7 of 8 live
// lines). The SAME index written once as MiniSearch's own JSON and read back opens in 366 to 377 ms (gunzip 75, text 20, loadJSON 277);
// MiniSearch's loadJSONAsync took 2,959 to 2,992 ms and is not used.
// The file (lib/data/fiqh-search.index.json.gz, written by tools/build-encyc-index.mjs) is one line of JSON that names the records file it
// was built from -- { format, records: the SHA-256 of fiqh-search.json.gz, count } -- then the index. It is opened ONLY where the caller
// asks for it (`prebuilt`: the before-writing path of an adult's turn, lib/before-writing-v2.js) and ONLY if its head names the records
// file on disk and its count holds; otherwise -- no file, another records file, another format, a file that does not parse -- the index
// is built from the records exactly as before, in the same call. Every other caller builds as before.
export const ENCYC_INDEX_FORMAT = 1;
/** How this process opened its index: a closed word. */
export const ENCYC_OPENED = Object.freeze(['none', 'prebuilt', 'built']);
let _opened = 'none';
export function encyclopediaOpened() {
  return _opened;
}
const miniOptions = () => ({
  idField: 'id',
  fields: ['search', 'term'],
  storeFields: ['term', 'part', 'snippet', 'search'],
  processTerm: (term) => normalizeTerm(term) || null,
});
const sha256 = (buffer) => createHash('sha256').update(buffer).digest('hex');
function resolvePrebuiltPath() {
  const candidates = [
    join(process.cwd(), 'lib', 'data', 'fiqh-search.index.json.gz'),
    join(HERE, 'data', 'fiqh-search.index.json.gz'),
  ];
  for (const p of candidates) if (existsSync(p)) return p;
  return '';
}
/** CC30 E1: the prebuilt file's text for these records (the bytes of fiqh-search.json.gz): its head line, then the index as MiniSearch writes it. */
export async function encycIndexText(recordsGz) {
  const { default: MiniSearch } = await import('minisearch');
  const records = JSON.parse(gunzipSync(recordsGz).toString('utf8'));
  const mini = new MiniSearch(miniOptions());
  mini.addAll(records);
  return JSON.stringify({ format: ENCYC_INDEX_FORMAT, records: sha256(recordsGz), count: records.length }) + '\n' + JSON.stringify(mini);
}
/** CC30 E1: the prebuilt file itself (tools/build-encyc-index.mjs writes it). */
export async function encycIndexFile(recordsGz) {
  return gzipSync(Buffer.from(await encycIndexText(recordsGz), 'utf8'), { level: 9 });
}
async function openPrebuilt({ yielding }) {
  const file = resolvePrebuiltPath();
  if (!file) return null;
  const { default: MiniSearch } = await import('minisearch');
  const packed = readFileSync(file);
  const raw = yielding ? await gunzipAsync(packed) : gunzipSync(packed);
  const cut = raw.indexOf(10);
  if (cut < 0) return null;
  const head = JSON.parse(raw.subarray(0, cut).toString('utf8'));
  if (!head || head.format !== ENCYC_INDEX_FORMAT || head.records !== sha256(readFileSync(resolveGzPath()))) return null;
  const text = raw.subarray(cut + 1).toString('utf8');
  if (yielding) await new Promise((resolve) => { setImmediate(resolve); }); // (the event loop, once, before the one long step)
  const mini = MiniSearch.loadJSON(text, miniOptions());
  return mini.documentCount === head.count ? { mini, recordCount: head.count, opened: 'prebuilt' } : null;
}

async function buildIndex({ yielding = false, prebuilt = false } = {}) {
  if (prebuilt === true) {
    try {
      const opened = await openPrebuilt({ yielding });
      if (opened) return opened;
    } catch { /* the build below, as before */ }
  }
  const { default: MiniSearch } = await import('minisearch');
  const gzPath = resolveGzPath();
  const gz = readFileSync(gzPath);
  const records = JSON.parse((yielding ? await gunzipAsync(gz) : gunzipSync(gz)).toString('utf8'));
  const mini = new MiniSearch(miniOptions());
  if (yielding) await mini.addAllAsync(records, { chunkSize: WARM_CHUNK_SIZE });
  else mini.addAll(records);
  return { mini, recordCount: records.length, opened: 'built' };
}

function getIndex(options) {
  if (!_indexPromise) {
    _indexPromise = buildIndex(options).then((index) => {
      _ready = true;
      _opened = index.opened;
      return index;
    }, (e) => {
      _indexPromise = null; // allow a retry on the next call after a failed build
      throw e;
    });
  }
  return _indexPromise;
}

/** SPEED FIX 2, C2: is the index built, so that a search now costs only the search? Never builds. */
export function encyclopediaReady() {
  return _ready;
}

/**
 * ENCYC_V1 -- start the index build now, yielding, and do not make the caller wait for it.
 * Shares getIndex()'s one memo: if a build is already in flight (or done) this starts nothing,
 * and every search awaits whichever build exists. NEVER rejects: resolves true when the index is
 * ready and false when the build failed (the search that follows warns, as it always has).
 */
// (CC30 E1: `prebuilt` -- open the index from its prebuilt file where that file is this records file's; any other caller builds as before)
export function warmEncyclopedia({ prebuilt = false } = {}) {
  return getIndex(prebuilt === true ? { yielding: true, prebuilt: true } : { yielding: true }).then(() => true, () => false);
}

// Public API. Returns { text, sources }. NEVER throws: on any failure (missing artifact
// on Vercel, parse error, search error) it degrades to empty so the caller keeps the
// web-only result and the model is never handed fabricated context.
export async function retrieveEncyclopedia(query, { limit = 3 } = {}) {
  const found = await searchStoredCorpus(query, { limit });
  if (!found.records.length) return { text: '', sources: [] };

  const divider = '\n' + '─'.repeat(40) + '\n';
  const text = found.records
    .map((record) => `「الموسوعة الفقهية — ${record.term}」\n${record.snippet}`)
    .join(divider);
  return {
    text,
    sources: found.records.map((record) => ({
      id: record.id,
      term: record.term,
      part: record.part,
    })),
  };
}

/**
 * Return authentic local candidates only. MiniSearch scores, fuzzy matches and rank are not
 * evidence and are deliberately absent from the acceptance contract. The caller must run every
 * candidate through topical relevance/answerability before constructing an Evidence Pack.
 */
export async function searchStoredCorpus(query, { limit = 18 } = {}) {
  const norm = normalizeArabic(query || '');
  if (!norm) return { records: [], queryTokens: [], recordCount: 0 };

  let store;
  try {
    store = await getIndex();
  } catch (e) {
    console.warn('[encyclopedia] index unavailable:', e.message);
    return { records: [], queryTokens: norm.split(/\s+/u).filter(Boolean), recordCount: 0 };
  }

  let hits;
  try {
    const cap = Math.max(1, Math.min(40, Number.isFinite(limit) ? Math.floor(limit) : 18));
    hits = store.mini.search(norm, {
      prefix: true,
      fuzzy: 0.2,
      combineWith: 'OR',
      boost: { term: 4 },
    }).slice(0, cap);
  } catch (e) {
    console.warn('[encyclopedia] search failed:', e.message);
    return { records: [], queryTokens: norm.split(/\s+/u).filter(Boolean), recordCount: store.recordCount };
  }
  const records = hits.map((hit) => {
    const record = {
      id: String(hit.id || ''),
      term: String(hit.term || ''),
      part: Number(hit.part),
      snippet: String(hit.snippet || ''),
      text: String(hit.search || ''),
      sourceType: 'stored_fiqh_encyclopedia_record',
      publisher: 'الموسوعة الفقهية الكويتية',
      attributedTo: null,
    };
    Object.defineProperty(record, STORED_RECORD_MARK, {
      value: true,
      enumerable: false,
      configurable: false,
      writable: false,
    });
    return Object.freeze(record);
  });
  return {
    records,
    queryTokens: norm.split(/\s+/u).filter(Boolean),
    recordCount: store.recordCount,
  };
}
