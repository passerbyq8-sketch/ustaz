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
import { articleByNumber, articleFromBytes, cutArticle, resolveArticlesPath, SECTION_CHARS } from './encyclopedia-sections.js';
import { flatFile, flatHead, openFlat, searchFlat } from './encyclopedia-flat.js';
import { cureOn } from './cures.js';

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
// (CC31 I: and the words of a caller that is answered apart -- apart_sections, apart_prebuilt, apart_built: the worker thread holds that index
// and answered; steps_unstarted, steps_died, steps_unanswered: it does not serve, and this thread's own records index, built in
// steps, answers; here_held: this thread already held the index asked for and answers, no second copy opened -- see startApart below)
export const ENCYC_OPENED = Object.freeze(['none', 'prebuilt', 'built', 'sections', 'apart_sections', 'apart_prebuilt', 'apart_built', 'steps_unstarted', 'steps_died', 'steps_unanswered', 'here_held']);
let _opened = 'none';
// (CC30 E2: a caller that asks for the sections is told `sections` where that index is the one it reads)
export function encyclopediaOpened({ sections = false, apart = false } = {}) {
  if (apart === true) return apartOpened(); // (CC31 I)
  return sections === true && _sectionsState === 'open' ? 'sections' : _opened;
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

// ---------------------------------------------------------------- CC30 E2 (2026-12-22): THE ARTICLES' OWN SECTIONS
// MEASURED (CC29, its ladder's line 25 and 27; CC30 AC-E2): the records above hold 8.3 M of the articles' 34.1 M characters (24.4%) and one
// record is an article's opening; the judge was shown 900 characters of it and the ruling was inside what it was shown for 3 questions of
// 32. The SECTIONS index holds every article whole: each article of lib/data/fiqh-articles.bin cut by its own numbered sections into
// units of about the judge's window (lib/encyclopedia-sections.js cutArticle) and each unit indexed by its own text and its entry's
// title, with the SAME options and the SAME search as the records above. A bare headword -- an entry with no article -- has no unit and
// is not searched. A unit stores no text: its article number, section, piece and the characters [s, e) of the article; the passage is
// sliced from the archive when a search returns it, so what the judge reads is the encyclopedia's text, letter for letter.
// The file (lib/data/fiqh-sections.index.json.gz, written by tools/build-encyc-sections.mjs) is one line of JSON -- { format, records and
// articles: the SHA-256 of the two files it was built from, size: the cutter's window, count, entries: [number, title, volume] of every
// article } -- then the index. It is opened ONLY where the caller asks for it (`sections`: the before-writing path of an adult's turn) and
// ONLY if its head names the two files on disk, the cutter's window of today and its own count; otherwise the caller is answered from the
// records above exactly as before, in the same call. A search returns ONE row an article: the unit that matched best.
export const ENCYC_SECTIONS_FORMAT = 1;
const ENCYC_PUBLISHER = 'الموسوعة الفقهية الكويتية';
const sectionOptions = () => ({
  idField: 'id',
  fields: ['search', 'term'],
  storeFields: ['a', 'n', 'k', 's', 'e'],
  processTerm: (term) => normalizeTerm(term) || null,
});
function resolveSectionsPath() {
  const candidates = [
    join(process.cwd(), 'lib', 'data', 'fiqh-sections.index.json.gz'),
    join(HERE, 'data', 'fiqh-sections.index.json.gz'),
  ];
  for (const p of candidates) if (existsSync(p)) return p;
  return '';
}
/** CC30 E2: the sections file's text for these two files (the bytes of fiqh-search.json.gz and of fiqh-articles.bin). */
export async function encycSectionsText(recordsGz, articlesBin) {
  const { default: MiniSearch } = await import('minisearch');
  const records = JSON.parse(gunzipSync(recordsGz).toString('utf8'));
  const mini = new MiniSearch(sectionOptions());
  const entries = [];
  let count = 0;
  for (const record of records) {
    const number = Number(String(record.id).slice(1));
    const text = articleFromBytes(articlesBin, number);
    const units = text ? cutArticle(text) : [];
    if (!units.length) continue; // (a bare headword: no article, no unit)
    entries.push([number, String(record.term || ''), Number(record.part)]);
    for (const unit of units) {
      mini.add({ id: number + ':' + unit.n + ':' + unit.k, term: record.term, search: normalizeArabic(text.slice(unit.start, unit.end)), a: number, n: unit.n, k: unit.k, s: unit.start, e: unit.end });
      count += 1;
    }
  }
  return JSON.stringify({ format: ENCYC_SECTIONS_FORMAT, records: sha256(recordsGz), articles: sha256(articlesBin), size: SECTION_CHARS, count, entries }) + '\n' + JSON.stringify(mini);
}
/** CC30 E2: the sections file itself (tools/build-encyc-sections.mjs writes it). */
export async function encycSectionsFile(recordsGz, articlesBin) {
  return gzipSync(Buffer.from(await encycSectionsText(recordsGz, articlesBin), 'utf8'), { level: 9 });
}
// CC52 E (2026-12-28; lib/encyclopedia-flat.js): the same index in a form that is read as it lies on the disk (lib/data/fiqh-sections.flat.bin, written by
// tools/build-encyc-flat.mjs from the sections file). Opened where CC52_E_INDEX is on and the file's own head names the two files on disk, the
// cutter's window and the count, exactly as the sections file is asked; where it is not there or is not theirs, the sections file is opened as before.
function resolveFlatPath() {
  const candidates = [
    join(process.cwd(), 'lib', 'data', 'fiqh-sections.flat.bin'),
    join(HERE, 'data', 'fiqh-sections.flat.bin'),
  ];
  for (const p of candidates) if (existsSync(p)) return p;
  return '';
}
/** CC52 E: the flat file's bytes for these sections (the bytes of fiqh-sections.index.json.gz). */
export async function encycFlatFile(sectionsGz) {
  const { default: MiniSearch } = await import('minisearch');
  const raw = gunzipSync(sectionsGz);
  const cut = raw.indexOf(10);
  const head = JSON.parse(raw.subarray(0, cut).toString('utf8'));
  return flatFile({ head, of: sha256(sectionsGz), mini: MiniSearch.loadJSON(raw.subarray(cut + 1).toString('utf8'), sectionOptions()) });
}
/** What `mini.search` is asked by searchSections, answered from the flat arrays: the query's words as MiniSearch cuts and writes them, and the units it stores. */
function flatSearch(flat, words) {
  return { search: (norm, options) => searchFlat(flat, words(norm), { fuzzy: options.fuzzy, boost: [1, options.boost.term] }).map(({ unit, score }) => ({ score, a: flat.a[unit], n: flat.n[unit], k: flat.k[unit], s: flat.s[unit], e: flat.e[unit] })) };
}
async function openFlatSections() {
  const file = resolveFlatPath();
  if (!file) return null;
  const { default: MiniSearch } = await import('minisearch');
  const bytes = readFileSync(file);
  const told = flatHead(bytes);
  const head = told && told.head;
  if (!head || head.size !== SECTION_CHARS || !Array.isArray(head.entries)
    || head.records !== sha256(readFileSync(resolveGzPath())) || head.articles !== sha256(readFileSync(resolveArticlesPath()))) return null;
  const flat = openFlat(bytes, told);
  if (!flat) return null;
  const tokenize = MiniSearch.getDefault('tokenize');
  const words = (norm) => tokenize(norm).map((term) => normalizeTerm(term)).filter(Boolean);
  return { mini: flatSearch(flat, words), recordCount: head.entries.length, entries: new Map(head.entries.map(([number, term, part]) => [number, { term, part }])), form: 'flat' };
}
// 'none': not asked for yet; 'open': the sections index is this process's; 'absent': it could not be opened (the records answer)
let _sectionsPromise = null;
let _sectionsState = 'none';
// (CC52 E: which of its two files it was opened from -- 'none', 'flat', 'parsed'; for the guards and the measures, written in no log)
let _sectionsForm = 'none';
export function encyclopediaSectionsForm() { return _sectionsForm; }
async function openSections({ yielding }) {
  if (cureOn('EI')) {
    try {
      const opened = await openFlatSections();
      if (opened) return opened;
    } catch { /* the sections file below, as before */ }
  }
  const file = resolveSectionsPath();
  if (!file) return null;
  const { default: MiniSearch } = await import('minisearch');
  const packed = readFileSync(file);
  const raw = yielding ? await gunzipAsync(packed) : gunzipSync(packed);
  const cut = raw.indexOf(10);
  if (cut < 0) return null;
  const head = JSON.parse(raw.subarray(0, cut).toString('utf8'));
  if (!head || head.format !== ENCYC_SECTIONS_FORMAT || head.size !== SECTION_CHARS || !Array.isArray(head.entries)
    || head.records !== sha256(readFileSync(resolveGzPath())) || head.articles !== sha256(readFileSync(resolveArticlesPath()))) return null;
  const text = raw.subarray(cut + 1).toString('utf8');
  if (yielding) await new Promise((resolve) => { setImmediate(resolve); }); // (the event loop, once, before the one long step)
  const mini = MiniSearch.loadJSON(text, sectionOptions());
  if (mini.documentCount !== head.count) return null;
  return { mini, recordCount: head.entries.length, entries: new Map(head.entries.map(([number, term, part]) => [number, { term, part }])) };
}
function getSections(options) {
  if (!_sectionsPromise) {
    _sectionsPromise = openSections(options || { yielding: false }).then((store) => {
      _sectionsState = store ? 'open' : 'absent';
      _sectionsForm = store ? store.form || 'parsed' : 'none';
      return store;
    }, () => {
      _sectionsState = 'absent';
      return null;
    });
  }
  return _sectionsPromise;
}
function searchSections(store, norm, limit) {
  const queryTokens = norm.split(/\s+/u).filter(Boolean);
  let hits;
  try {
    hits = store.mini.search(norm, {
      prefix: true,
      fuzzy: 0.2,
      combineWith: 'OR',
      boost: { term: 4 },
    });
  } catch (e) {
    console.warn('[encyclopedia] search failed:', e.message);
    return { records: [], queryTokens, recordCount: store.recordCount };
  }
  const cap = Math.max(1, Math.min(40, Number.isFinite(limit) ? Math.floor(limit) : 18));
  const records = [];
  const seen = new Set();
  for (const hit of hits) {
    if (records.length >= cap) break;
    if (seen.has(hit.a)) continue; // (one row an article: the unit that matched best)
    const entry = store.entries.get(hit.a);
    const passage = entry ? articleByNumber(hit.a).slice(hit.s, hit.e) : '';
    if (!passage.trim()) continue;
    seen.add(hit.a);
    const record = {
      id: 'F' + String(hit.a).padStart(5, '0'),
      term: String(entry.term || ''),
      part: Number(entry.part),
      snippet: passage,
      text: passage,
      section: Number(hit.n),
      piece: Number(hit.k),
      sourceType: 'stored_fiqh_encyclopedia_record',
      publisher: ENCYC_PUBLISHER,
      attributedTo: null,
    };
    Object.defineProperty(record, STORED_RECORD_MARK, {
      value: true,
      enumerable: false,
      configurable: false,
      writable: false,
    });
    records.push(Object.freeze(record));
  }
  return { records, queryTokens, recordCount: store.recordCount };
}

// ---------------------------------------------------------------- CC31 I (2026-12-22): THE INDEXES ARE OPENED APART FROM THE SERVING THREAD
// MEASURED (LIVE15, three cold instances; the lead's clone, a fresh process): MiniSearch.loadJSON holds the thread it runs on -- the prebuilt
// records index for 661 to 707 ms in one stretch, the sections index for about 1,580 ms. On the thread that serves the turn, a provider reply
// that arrived in that stretch is not read and a timer that is due does not fire; when it ends the timer is served first and the reply that
// came in time is thrown away as late (the phrases, twice of two; the reading at 2,859 and 3,294 ms of 3,500).
// A caller that asks `apart` (the before-writing path of an adult's turn, lib/before-writing-v2.js encyclopediaApartAsked) is answered by ONE
// worker thread of Node (lib/encyclopedia-worker.js; node:worker_threads, no native module): it opens what that caller asks (`prebuilt`,
// `sections`) in its own copy of this module and answers each search by message. For such a caller this thread opens NO prebuilt and NO
// sections index. Every other caller is answered on this thread exactly as before.
// THE FALL BACK: a worker that cannot be started (`unstarted`: no file, no thread), that died or said it could not open (`died`), or that had
// not said it was open when the gather stopped waiting for it (`unanswered`: encyclopediaLate) -- the records' index is built on this thread in
// steps, as 24617ce9 built it (getIndex yielding), and such a caller is answered from it; the turn goes on as it did then. A worker that opens
// after it was called late serves from then on.
// A worker is started ONCE in a process: one that is gone is not started again (the index built in steps answers from then on).
// A search the worker does not answer before the gather's own deadline is a source that timed out in that turn, as any source is.
// NO INDEX IS HELD TWICE: where this thread already holds the index such a caller asks for (another caller opened it here: the records' index
// for a caller that asks no sections, or where the worker holds the records' index because no sections file opened), the worker is not
// started, or is ended, and this thread answers (`held`).
// The worker's file is found the way the data files are found (resolvePrebuiltPath's two candidates) and is one of the function's files
// (vercel.json includeFiles). The thread never keeps the process from ending (unref).
export const ENCYC_APART_FELL = Object.freeze(['unstarted', 'died', 'unanswered', 'held']);
let _apart = null;
function resolveWorkerPath() {
  const candidates = [
    join(process.cwd(), 'lib', 'encyclopedia-worker.js'),
    join(HERE, 'encyclopedia-worker.js'),
  ];
  for (const p of candidates) if (existsSync(p)) return p;
  return '';
}
/** The records' index built on this thread in steps (the yielding build of 24617ce9); one memo with every other caller's. Never rejects. */
const stepsBuild = () => getIndex({ yielding: true }).then(() => true, () => false);
/** Can this thread answer such a caller from an index it already holds, opening nothing? */
const hereAnswers = (sections) => (sections === true && _sectionsState === 'open') || _ready;
/**
 * CC31 I (the repair): THE WORKER HOLDS THE PROCESS ONLY WHILE THIS THREAD WAITS FOR ITS WORD -- while it opens and the gather has not stopped
 * waiting, and while a search it was sent is unanswered. At every other moment it is released, so a process that asked apart ends by itself.
 * (Node holds a worker for as long as the worker has a listener of its messages, whatever was said before the listener was set: the first
 * build released it BEFORE its listeners and was held for good -- a script that ended its work never ended. Said again here at every change.)
 */
function apartHold(apart) {
  const worker = apart.worker;
  if (!worker) return;
  try {
    if ((apart.state === 'opening' && !apart.fell) || apart.waiting.size > 0) worker.ref();
    else worker.unref();
  } catch { /* its thread has ended */ }
}
function apartGone(apart, why) {
  if (apart.state === 'gone') return;
  apart.state = 'gone';
  apart.fell = why;
  for (const give of apart.waiting.values()) give(null);
  apart.waiting.clear();
  apart.settle(false);
  apartHold(apart);
}
function apartEnd(apart, why) {
  try { if (apart.worker) apart.worker.terminate(); } catch { /* it is gone already */ }
  apartGone(apart, why);
}
function startApart({ prebuilt, sections, deps = {} }) {
  if (_apart) return _apart;
  let settle = () => {};
  const apart = { worker: null, state: 'opening', opened: 'none', fell: '', waiting: new Map(), asked: 0, exited: false, ready: new Promise((resolve) => { settle = resolve; }), settle: (v) => settle(v) };
  _apart = apart;
  // (this thread holds the index this caller asks for: no second copy is opened)
  if (sections === true ? _sectionsState === 'open' : _ready) { apartGone(apart, 'held'); return apart; }
  (async () => {
    const file = typeof deps.workerFile === 'string' ? deps.workerFile : resolveWorkerPath();
    if (!file) throw new Error('no worker file');
    const { Worker } = await import('node:worker_threads');
    const worker = new Worker(file, { workerData: { prebuilt: prebuilt === true, sections: sections === true } });
    apart.worker = worker;
    worker.on('message', (message) => {
      if (message && message.type === 'ready') {
        if (apart.state !== 'opening') return;
        if (message.ok !== true || !['prebuilt', 'built', 'sections'].includes(message.opened)) { apartEnd(apart, 'died'); return; }
        apart.opened = message.opened;
        apart.state = 'open';
        apartHold(apart);
        apart.settle(true);
      } else if (message && message.type === 'found') {
        const give = apart.waiting.get(message.id);
        if (give) { apart.waiting.delete(message.id); apartHold(apart); give(message); }
      }
    });
    worker.on('error', () => { apartGone(apart, 'died'); });
    worker.on('exit', () => { apart.exited = true; apartGone(apart, 'died'); });
    apartHold(apart);
  })().catch(() => { apartGone(apart, apart.worker ? 'died' : 'unstarted'); });
  return apart;
}
/** Does the worker answer an `apart` caller now? (Ends a worker whose index this thread has come to hold itself: one copy.) */
function apartServes() {
  const apart = _apart;
  if (!apart || apart.state !== 'open') return false;
  if (apart.opened === 'sections' ? _sectionsState === 'open' : _ready) { apartEnd(apart, 'held'); return false; }
  return true;
}
function apartOpened() {
  if (!_apart) return 'none';
  if (apartServes()) return 'apart_' + _apart.opened;
  if (_apart.fell === 'held') return 'here_held';
  return _apart.fell ? 'steps_' + _apart.fell : 'none';
}
function apartAsk(apart, message) {
  return new Promise((resolve) => {
    apart.asked += 1;
    const id = apart.asked;
    apart.waiting.set(id, resolve);
    try { apart.worker.postMessage({ ...message, id }); apartHold(apart); } catch { apart.waiting.delete(id); apartHold(apart); resolve(null); }
  });
}
/** A record the worker found, as this thread's own search returns one: the same keys in the same order, marked and frozen. */
function apartRecord(found) {
  const record = { ...found };
  Object.defineProperty(record, STORED_RECORD_MARK, {
    value: true,
    enumerable: false,
    configurable: false,
    writable: false,
  });
  return Object.freeze(record);
}
/** CC31 I: the worker's state in closed words and counts (state: none, opening, open, gone; searches it was sent; has its thread ended). */
export function encyclopediaApartState() {
  return _apart ? { state: _apart.state, opened: _apart.opened, fell: _apart.fell, asked: _apart.asked, exited: _apart.exited }
    : { state: 'none', opened: 'none', fell: '', asked: 0, exited: false };
}
/**
 * CC31 I: the gather stopped waiting for the worker before it said it was open. The records' index is built on this thread in steps, for the
 * turns that follow; the worker is left to finish and serves once it is open. True when this call is the one that made it so.
 */
export function encyclopediaLate() {
  const apart = _apart;
  if (!apart || apart.state !== 'opening' || apart.fell) return false;
  apart.fell = 'unanswered';
  apartHold(apart);
  stepsBuild();
  return true;
}

/** SPEED FIX 2, C2: is the index built, so that a search now costs only the search? Never builds. */
// (CC30 E2: `sections` -- is the index a caller that asks for the sections would be answered from open: the sections index, or, where
// that could not be opened, the records' own)
// (CC31 I: `apart` -- does the worker answer now, or, where it does not serve, is this thread's own records index built)
export function encyclopediaReady({ sections = false, apart = false } = {}) {
  if (apart === true) return apartServes() || (!!_apart && _apart.fell !== '' && hereAnswers(sections));
  if (sections === true) return _sectionsState === 'open' || (_sectionsState === 'absent' && _ready);
  return _ready;
}

/**
 * ENCYC_V1 -- start the index build now, yielding, and do not make the caller wait for it.
 * Shares getIndex()'s one memo: if a build is already in flight (or done) this starts nothing,
 * and every search awaits whichever build exists. NEVER rejects: resolves true when the index is
 * ready and false when the build failed (the search that follows warns, as it always has).
 */
// (CC30 E1: `prebuilt` -- open the index from its prebuilt file where that file is this records file's; any other caller builds as before)
// (CC30 E2: `sections` -- open the sections index; where it cannot be opened, the records' index as the same caller would have it)
// (CC31 I: `apart` -- the worker thread opens what is asked and this thread opens nothing; where the worker does not serve, the records' index
// is built here in steps. Resolves true when the caller can be answered.)
export function warmEncyclopedia({ prebuilt = false, sections = false, apart = false, deps = {} } = {}) {
  if (apart === true) {
    const held = startApart({ prebuilt, sections, deps });
    if (apartServes()) return Promise.resolve(true);
    if (held.fell) return hereAnswers(sections) ? Promise.resolve(true) : stepsBuild();
    return held.ready.then((open) => ((open && apartServes()) || hereAnswers(sections) ? true : stepsBuild()));
  }
  const records = () => getIndex(prebuilt === true ? { yielding: true, prebuilt: true } : { yielding: true }).then(() => true, () => false);
  if (sections === true) return getSections({ yielding: true }).then((store) => (store ? true : records()));
  return records();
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
export async function searchStoredCorpus(query, { limit = 18, sections = false, apart = false } = {}) {
  const norm = normalizeArabic(query || '');
  if (!norm) return { records: [], queryTokens: [], recordCount: 0 };
  // (CC31 I: a caller that asks `apart` is answered by the worker thread where it serves -- what this function returns there, record for record;
  // where it does not, from an index this thread already holds, else from its records index built in steps: nothing else is opened here for such a caller)
  if (apart === true && apartServes()) {
    const said = await apartAsk(_apart, { type: 'search', query, limit, sections: sections === true });
    if (said && said.failed !== true && Array.isArray(said.records)) return { records: said.records.map(apartRecord), queryTokens: Array.isArray(said.queryTokens) ? said.queryTokens : [], recordCount: Number(said.recordCount) || 0 };
  }
  // (CC30 E2: a caller that asks for the sections is answered from them where that index opens; where not, from the records below)
  if (sections === true && (apart !== true || _sectionsState === 'open')) {
    const store = await getSections({ yielding: false });
    if (store) return searchSections(store, norm, limit);
  }

  let store;
  try {
    store = await (apart === true ? getIndex({ yielding: true }) : getIndex());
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
