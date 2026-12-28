// Server-side adapter for the existing fatwa UI contract.  The base is fixed and
// cannot be supplied by a reader. Returned records remain untrusted data until they
// pass schema, scholar, host and topical-relevance checks below.

import { cleanFatwaText } from './fatwa-text.js';
import { normalizeArabic } from './route-classify.js';
import { hostMatches } from './source-registry.js';
import { buildFatwaRecord, recordUsableAsFatwa } from './full-fatwa.js';
import { canonicalToken, topicTerms } from './stored-deen.js';
import { TERM_FAMILIES } from './data/lexicon-ar.js';
import { cureOn } from './cures.js';
import {
  FATWA_BASE,
  FATWA_EXPECTED_IBN_BAZ_TOTAL,
  FATWA_EXPECTED_SCHOLARS,
  FATWA_EXPECTED_TOTAL,
  FATWA_SCHEMA,
  FATWA_SCHOLARS,
  fatwaContractTotals,
  resolveFatwaScholar,
} from './fatwa-contract.js';

const MAX_JSON_BYTES = 4 * 1024 * 1024;
const DEFAULT_TIMEOUT_MS = 9000;
const VERIFY_TTL_MS = 5 * 60 * 1000;
const MAX_RESULTS = 12;
const MAX_EVIDENCE_TEXT = 6000;
let verificationCache = null;

// CC30 F2 (2026-12-21): THE STORE ASKED ANY WORD, BEST FIRST. MEASURED (CC29 part E2, again here on Q): the store's search wants every word it
// is sent, so 17 of 32 questions died on one word, and the very-case fatwa stood in the first 12 for 8. One index of the whole store, any word,
// best first, letters and attached particles folded (the service fatwa-rank: C:/EZIK-LIB/_cc30/fatwa-rank, its sheet DEPLOY-fatwa-rank.md),
// brought it for 24 (27 with the phrases beside the question); the store's own indexes asked any word, 14 (21). The rank service answers
// the records' uids, best first; the records themselves are asked of the store, by its own route for named records
// (/api/v1/fatwas/browse?uids=...&view=full, which answers them in the order asked and which the store's two deployments already use
// between them), and they pass every check below as a searched record does. Its base, like the store's, is fixed and cannot be supplied
// by a reader. A ranked search that cannot be asked -- the rank service failed, answered late, answered another schema or another store's
// count -- brings no record and says so (`rank.outcome` fell_back), and its caller asks TODAY'S REQUEST in the same turn: today's request
// is the caller's own (the before-writing gather's several queries, its title forms, its narrower retry, each phrase alone), never this
// question sent whole to a search that wants every word. After such a failure the next five minutes are asked today's way at once
// (`fatwaRankOpen` false; a ranked search asked in them says `closed`), so a service that is down costs one turn its wait and not every
// turn. A request the service refuses for its words (400) falls back and closes nothing. The caller asks it (lib/free-brain/tools.js, where
// the before-writing path's gather says so).
// Its name stands under the app's own domain, as the library's does: a name no one else can take, so that until the service is deployed and
// the name is set the reader's question goes nowhere (the name does not resolve, the search falls back) -- a name under a host's shared
// domain could be taken by anyone, and would then be sent the reader's question.
export const FATWA_RANK_BASE = 'https://fatwa-rank.ezik.app';
const FATWA_RANK_SCHEMA = 'fatwa-rank-1';
export const FATWA_RANK_QUERY_CHARS = 400;
const RANK_PHRASES = 6;
const RANK_PHRASE_CHARS = 80;
const RANK_TIMEOUT_MS = 2000;
const RANK_CLOSED_MS = 5 * 60 * 1000;
let rankClosedUntil = 0;
/** CC30 F2: may a ranked search be asked now? (false for five minutes after one failed) */
export function fatwaRankOpen() { return Date.now() >= rankClosedUntil; }
// CC30 M (2026-12-22): BY MEANING, BESIDE. MEASURED (CC29 E3): asked by the words of the question the very-case fatwa stands in the first 12
// for 24 questions of 32; asked by its MEANING -- the question as one vector of the model multilingual-e5-base, the store's 126,269 records
// as theirs, the nearest first -- for 27, and the two lists side by side hold one for 28. A small service holds the model and the vectors (the
// service fatwa-near: C:/EZIK-LIB/_cc30/fatwa-near, its sheet DEPLOY-fatwa-near.md) and answers a question with the uids of its nearest
// records; the records themselves are asked of the store by its own route for named records, as the rank service's are, and pass every check
// a searched record passes. It is asked BESIDE the search by words and never in its place: a search by meaning that cannot be asked -- the
// service is not there, answered late, another schema, another store's count -- brings no record and says so in a closed word
// (`near.outcome` fell_back), and the turn is the turn of the words alone: nothing is asked in its stead. After such a failure the next five
// minutes ask nothing of it (`fatwaNearOpen` false; `closed`), so a service that is down costs one turn its wait and not every turn. Its
// name stands under the app's own domain, as the rank service's does and for the same reason: until the service is deployed and the name is
// set, the reader's question goes nowhere.
export const FATWA_NEAR_BASE = 'https://fatwa-near.ezik.app';
const FATWA_NEAR_SCHEMA = 'fatwa-near-1';
// (its wait: it is asked beside the words and the gather waits for it no longer than this -- half the rank service's wait; on this machine's
// loopback a request took 115 ms at the median and 298 ms at the longest through the turns of Q, CC30-work/m/g/q-on.json)
const NEAR_TIMEOUT_MS = 1000;
const NEAR_CLOSED_MS = 5 * 60 * 1000;
let nearClosedUntil = 0;
/** CC30 M: may a search by meaning be asked now? (false for five minutes after one failed) */
export function fatwaNearOpen() { return Date.now() >= nearClosedUntil; }
// CC42 L (2026-12-26): A MEASURING KEY OF THE [bw2] LINE; NO REPLY CHANGES. MEASURED (LIVE29 to LIVE31: fatwaNearAsked 10, fatwaNearFellBack 10):
// the line says that the search by meaning fell back and not why. `near.why`, beside the outcome word of a search that brought nothing: the
// service did not answer within its wait (late); the turn itself ended first (turn_end); no answer came from the name at all (no_answer); the
// name answered that the route is not there (no_route) or another status (http); the reply is not the near service's reply (contract) or is of
// another store's count (build); its uids came and the store's records, or the store's own check, did not (store); anything else (other).
export const FATWA_NEAR_WHY = Object.freeze(['late', 'turn_end', 'no_answer', 'no_route', 'http', 'contract', 'build', 'store', 'other']);
function nearWhyOf(error, signal) {
  const name = String((error && error.name) || ''); const said = String((error && error.message) || '');
  if (said === 'fatwa_near_http_404') return 'no_route';
  if (/^fatwa_near_http_/u.test(said)) return 'http';
  if (said === 'fatwa_near_build') return 'build';
  if (/^fatwa_near_/u.test(said)) return 'contract';
  if (signal && signal.aborted) return 'turn_end';
  if (name === 'TimeoutError') return 'late';
  if (name === 'TypeError') return 'no_answer';
  return 'other';
}

function signalFor(parent, timeoutMs) {
  const timeout = AbortSignal.timeout(Math.max(250, Number(timeoutMs) || DEFAULT_TIMEOUT_MS));
  return parent ? AbortSignal.any([parent, timeout]) : timeout;
}

function cleanText(value, max = MAX_EVIDENCE_TEXT) {
  return String(value == null ? '' : value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/gu, ' ')
    .replace(/<\/?source\b[^>]*>/giu, ' ')
    .replace(/\s+/gu, ' ').trim().slice(0, max);
}

async function readJson(path, { fetchImpl = globalThis.fetch, signal, timeoutMs } = {}) {
  const url = new URL(path, FATWA_BASE);
  if (url.origin !== FATWA_BASE || !url.pathname.startsWith('/api/v1/')) throw new Error('fatwa_path_refused');
  const response = await fetchImpl(url, {
    method: 'GET', redirect: 'error', signal: signalFor(signal, timeoutMs),
    headers: { Accept: 'application/json' },
  });
  if (!response || !response.ok) throw new Error(`fatwa_http_${response && response.status}`);
  const final = new URL(response.url || url.href);
  if (final.origin !== FATWA_BASE) throw new Error('fatwa_redirect_refused');
  const type = String(response.headers?.get?.('content-type') || '').toLowerCase();
  if (!type.includes('application/json')) throw new Error('fatwa_content_type');
  const declared = Number(response.headers?.get?.('content-length') || 0);
  if (declared > MAX_JSON_BYTES) throw new Error('fatwa_body_too_large');
  const text = await response.text();
  if (Buffer.byteLength(text, 'utf8') > MAX_JSON_BYTES) throw new Error('fatwa_body_too_large');
  let payload;
  try { payload = JSON.parse(text); } catch { throw new Error('fatwa_invalid_json'); }
  if (!payload || payload.ok !== true || payload.schemaVersion !== FATWA_SCHEMA) throw new Error('fatwa_bad_contract');
  return payload;
}

// SPEED W6B B2 (W4GAP K1b): ONE STORE CHECK PER INSTANCE. MEASURED on the owner's question 4 (the first fatwa turn of a
// cold instance): the before-writing path sends its fatwa queries in parallel, each awaited its own check because the
// cache above is written only when a check ends, and the store's log shows 4 /health + 4 /scholars; the last search
// started 3.06 s in and missed the 3.5 s budget. A check in flight is now shared. It runs on its own timeout, not on the
// signal of the caller that started it (another turn must not fail because this one was abandoned); each caller waits
// for it under its own signal. A failed check is not cached: the next caller checks again.
let verificationInFlight = null;

function waitUnder(promise, signal) {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(signal.reason || new Error('aborted'));
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(signal.reason || new Error('aborted'));
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then((value) => { signal.removeEventListener('abort', onAbort); resolve(value); },
      (error) => { signal.removeEventListener('abort', onAbort); reject(error); });
  });
}

export async function verifyFatwaService(options = {}) {
  const now = Date.now();
  if (!options.force && verificationCache && verificationCache.expiresAt > now) return verificationCache.value;
  if (options.force) return checkFatwaService(options);
  if (!verificationInFlight) {
    const run = checkFatwaService({ ...options, signal: undefined });
    verificationInFlight = run;
    run.then(() => {}, () => {}).then(() => { if (verificationInFlight === run) verificationInFlight = null; });
  }
  return waitUnder(verificationInFlight, options.signal);
}

// Start a best-effort contract check while the rest of an accepted reader turn is
// being classified. A later search shares this in-flight check or its short cache.
export function startFatwaServiceWarmup(options = {}) {
  void verifyFatwaService(options).catch(() => {});
}

async function checkFatwaService(options = {}) {
  const now = Date.now();
  const [health, registry] = await Promise.all([
    readJson('/api/v1/health', options),
    readJson('/api/v1/scholars', options),
  ]);
  const scholars = Array.isArray(registry.scholars) ? registry.scholars : [];
  const expected = new Map(FATWA_SCHOLARS.map((entry) => [entry.id, entry]));
  const failures = [];
  for (const item of scholars) {
    const wanted = expected.get(String(item && item.id || ''));
    const count = Number(item && item.snapshot && item.snapshot.records);
    if (!wanted || count !== wanted.count) failures.push(String(item && item.id || 'unknown'));
  }
  for (const id of expected.keys()) {
    if (!scholars.some((item) => item && item.id === id)) failures.push(`missing:${id}`);
  }
  const totals = fatwaContractTotals();
  const reportedTotal = scholars.reduce((sum, item) => sum + Number(item?.snapshot?.records || 0), 0);
  const healthCount = Array.isArray(health?.scholars)
    ? health.scholars.length
    : Number(health?.counts?.scholars || 0);
  if (scholars.length !== FATWA_EXPECTED_SCHOLARS) failures.push('scholar_count');
  if (reportedTotal !== FATWA_EXPECTED_TOTAL) failures.push('fatwa_total');
  if (healthCount !== FATWA_EXPECTED_SCHOLARS) failures.push('health_scholar_count');
  if (totals.total !== FATWA_EXPECTED_TOTAL || totals.ibnBaz !== FATWA_EXPECTED_IBN_BAZ_TOTAL) failures.push('pinned_contract');
  const value = Object.freeze({
    status: failures.length ? 'DEGRADED' : 'OK',
    scholars: scholars.length,
    total: reportedTotal,
    ibnBaz: Number(scholars.find((item) => item.id === 'binbaz')?.snapshot?.records || 0),
    failures: Object.freeze(failures),
  });
  if (failures.length) throw Object.assign(new Error('fatwa_snapshot_mismatch'), { verification: value });
  verificationCache = { expiresAt: now + VERIFY_TTL_MS, value };
  return value;
}

// CC31 A (2026-12-22): THE QUESTION TRAVELS IN THE BODY, NOT IN THE ADDRESS. MEASURED (the review): the reader's question, whole, and the
// phrases were put in the ADDRESS of the request to the rank service and to the near service, and a host keeps the address of every request
// in its own request log. Both services answer the same route by POST with a JSON body of the query's own names (q, also, limit, scholar)
// and the app asks these two by POST only: the address is the route alone. THE FALL BACK is the one of before: a service that does not
// answer the POST with its schema (one that knows GET only says 501 or 405) is, for that turn, a service that is not there -- the ranked
// search falls back to today's request and the search by meaning brings nothing, each counted, and the next five minutes ask nothing of
// it. One switch, CC31_A_QUESTION_IN_BODY (lib/cures.js; off: by GET with the question in the address, as before).
async function readRank(path, { fetchImpl = globalThis.fetch, signal } = {}, body = null) {
  const url = new URL(path, FATWA_RANK_BASE);
  if (url.origin !== FATWA_RANK_BASE || !url.pathname.startsWith('/api/v1/')) throw new Error('fatwa_rank_path_refused');
  if (body !== null && url.search !== '') throw new Error('fatwa_rank_path_refused'); // (asked by POST the address is the route alone)
  const response = await fetchImpl(url, body === null ? {
    method: 'GET', redirect: 'error', signal: signalFor(signal, RANK_TIMEOUT_MS),
    headers: { Accept: 'application/json' },
  } : {
    method: 'POST', redirect: 'error', signal: signalFor(signal, RANK_TIMEOUT_MS),
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  if (!response || !response.ok) throw new Error(`fatwa_rank_http_${response && response.status}`);
  const final = new URL(response.url || url.href);
  if (final.origin !== FATWA_RANK_BASE) throw new Error('fatwa_rank_redirect_refused');
  const type = String(response.headers?.get?.('content-type') || '').toLowerCase();
  if (!type.includes('application/json')) throw new Error('fatwa_rank_content_type');
  const text = await response.text();
  if (Buffer.byteLength(text, 'utf8') > MAX_JSON_BYTES) throw new Error('fatwa_rank_body_too_large');
  let payload;
  try { payload = JSON.parse(text); } catch { throw new Error('fatwa_rank_invalid_json'); }
  if (!payload || payload.ok !== true || payload.schemaVersion !== FATWA_RANK_SCHEMA) throw new Error('fatwa_rank_bad_contract');
  return payload;
}

// CC30 F2: the records of the store for the question, best first -- the rank service's uids, the store's own records for them, in that order.
// The question is sent whole (as the caller gives it, up to the service's own cap); the phrases go beside it; a named scholar's own records.
async function rankedPayload(context, named, options) {
  const q = cleanText(context?.resolvedTopic || context?.currentQuestion || '', FATWA_RANK_QUERY_CHARS);
  const also = (Array.isArray(options.also) ? options.also : []).map((phrase) => cleanText(phrase, RANK_PHRASE_CHARS).replace(/\|/gu, ' ').trim())
    .filter(Boolean).slice(0, RANK_PHRASES);
  const asked = new URL('/api/v1/fatwas/rank', FATWA_RANK_BASE);
  let ranked;
  if (cureOn('A')) {
    // (CC31 A: the same four names with the same values, in the body)
    ranked = await readRank(asked.pathname, options, { q, ...(also.length ? { also: also.join('|') } : {}), limit: MAX_RESULTS, ...(named ? { scholar: named.id } : {}) });
  } else {
    asked.searchParams.set('q', q);
    if (also.length) asked.searchParams.set('also', also.join('|'));
    asked.searchParams.set('limit', String(MAX_RESULTS));
    if (named) asked.searchParams.set('scholar', named.id);
    ranked = await readRank(asked.pathname + asked.search, options);
  }
  // (an index of another store, or of this store before or after a rebuild, is not this one: the count the app pins must be its count)
  if (Number(ranked?.build?.records) !== FATWA_EXPECTED_TOTAL) throw new Error('fatwa_rank_build');
  const uids = [...new Set((Array.isArray(ranked.results) ? ranked.results : []).map((item) => String(item?.uid || '')))]
    .filter((uid) => /^[-a-z0-9_]+:\d+$/u.test(uid)).slice(0, MAX_RESULTS);
  if (!uids.length) return { results: [] };
  const page = new URL('/api/v1/fatwas/browse', FATWA_BASE);
  page.searchParams.set('uids', uids.join(','));
  page.searchParams.set('view', 'full');
  const found = await readJson(page.pathname + page.search, options);
  return { results: Array.isArray(found.results) ? found.results : [] };
}

// CC30 M: the uids of the store's records nearest to the question by meaning, nearest first -- the near service's own reply, checked as the
// rank service's is. The question is sent whole (as the caller gives it, up to the service's own cap); a named scholar's own records.
async function nearUids(context, named, { fetchImpl = globalThis.fetch, signal } = {}) {
  const url = new URL('/api/v1/fatwas/near', FATWA_NEAR_BASE);
  const q = cleanText(context?.resolvedTopic || context?.currentQuestion || '', FATWA_RANK_QUERY_CHARS);
  let response;
  if (cureOn('A')) {
    // (CC31 A: the same three names with the same values, in the body; the address is the route alone)
    response = await fetchImpl(url, { method: 'POST', redirect: 'error', signal: signalFor(signal, NEAR_TIMEOUT_MS), headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ q, limit: MAX_RESULTS, ...(named ? { scholar: named.id } : {}) }) });
  } else {
    url.searchParams.set('q', q);
    url.searchParams.set('limit', String(MAX_RESULTS));
    if (named) url.searchParams.set('scholar', named.id);
    response = await fetchImpl(url, { method: 'GET', redirect: 'error', signal: signalFor(signal, NEAR_TIMEOUT_MS), headers: { Accept: 'application/json' } });
  }
  if (!response || !response.ok) throw new Error(`fatwa_near_http_${response && response.status}`);
  if (new URL(response.url || url.href).origin !== FATWA_NEAR_BASE) throw new Error('fatwa_near_redirect_refused');
  if (!String(response.headers?.get?.('content-type') || '').toLowerCase().includes('application/json')) throw new Error('fatwa_near_content_type');
  const text = await response.text();
  if (Buffer.byteLength(text, 'utf8') > MAX_JSON_BYTES) throw new Error('fatwa_near_body_too_large');
  let payload;
  try { payload = JSON.parse(text); } catch { throw new Error('fatwa_near_invalid_json'); }
  if (!payload || payload.ok !== true || payload.schemaVersion !== FATWA_NEAR_SCHEMA) throw new Error('fatwa_near_bad_contract');
  // (the vectors of another store, or of this store before or after a rebuild, are not this one's: the count the app pins must be its count)
  if (Number(payload?.build?.records) !== FATWA_EXPECTED_TOTAL) throw new Error('fatwa_near_build');
  return [...new Set((Array.isArray(payload.results) ? payload.results : []).map((item) => String(item?.uid || '')))].filter((uid) => /^[-a-z0-9_]+:\d+$/u.test(uid)).slice(0, MAX_RESULTS);
}

function searchQueriesFor(context) {
  const raw = cleanText(context?.resolvedTopic || context?.currentQuestion || '', 240);
  const folded = normalizeArabic(raw);
  // The service currently indexes the Ibn-Uthaymeen record under the noun form, while the
  // reader's common wording uses the verb form. This is a query synonym, not a new endpoint.
  if (/(?:اسقطت|سقط)\s+.*(?:ثمانين|80)/u.test(folded)) return ['سقط الجنين قبل ثمانين يوما'];
  // §8: the face-veil branch that used to sit here — returning two hand-written queries for
  // that one topic — is gone. It was one of the three manual cases, and its behaviour is now
  // reached generally: hybrid-deen adds a disagreement-seeking query for ANY ruling question,
  // so النقاب gets its second look for the same reason التأمين and الموسيقى now do.
  return raw ? [raw] : [];
}

function searchQueryFor(context) {
  return searchQueriesFor(context)[0] || '';
}

function expectedHost(record, scholar) {
  let url;
  try { url = new URL(record?.source?.canonicalUrl || record?.source?.url || ''); } catch { return null; }
  if (url.protocol !== 'https:' || url.username || url.password) return null;
  const host = url.hostname.toLowerCase().replace(/^www\./u, '');
  if (scholar.id === 'aljasser') {
    if (!['youtube.com', 'youtu.be', 'dr-mutlaq.com'].some((domain) => hostMatches(host, domain))) return null;
  } else if (!hostMatches(host, scholar.sourceDomain)) return null;
  return url.href;
}

// ── THE TERM-FAMILY BRIDGE, AND WHY IT IS AN `OR` AND NOT A LOWER THRESHOLD ──
//
// MEASURED, case (ج) of the round's seven: the model asked search_fatawa for «تغطية الوجه», got
// nothing, rephrased to «النقاب» exactly as §٣ requires — and STILL got nothing, because the
// corpus files that subject under titles like «حكم تغطية المرأة وجهها». The rephrasing worked and
// the filter below threw the result away. Freeing the model to choose its own words buys nothing
// while the acceptance test cannot recognise the corpus's own synonym.
//
// The tempting repair is to relax `need` or widen `directlyFramed`. That is measured wrong for
// the same reason 882eb29 recorded when it declined to lower stripPrefixes' length threshold: a
// relaxed threshold changes the verdict on records that already match, and a filter that admits
// more of everything admits the incidental ruling this file spent CX-03 learning to rank down.
//
// So the bridge is a pure disjunction bolted beside the existing test, and it can only ever ADD:
//   * `matched`, `need`, `directlyFramed`, `proximity` and every score component are untouched;
//   * a record that was accepted before is accepted now, with the SAME score — the bonus below is
//     paid only to a record the old test refused, so the ranking of the old set cannot shuffle;
//   * the family evidence must sit in the TITLE or the published QUESTION. An answer that merely
//     mentions the veil in passing does not become a fatwa about it, which is the same instinct
//     `directlyFramed` encodes for the ordinary path.
const familyTokens = (value) => new Set(normalizeArabic(value || '').split(/\s+/u).filter(Boolean));

/** Which families does this text belong to? Whole tokens only — see lexicon-ar.js on «زوجها». */
function termFamiliesIn(value) {
  const tokens = familyTokens(value);
  const found = new Set();
  for (const family of TERM_FAMILIES) {
    const hasGarment = family.garment.some((surface) => tokens.has(surface));
    const hasAct = family.act.some((surface) => tokens.has(surface));
    const hasObject = family.object.some((surface) => tokens.has(surface));
    if (hasGarment || (hasAct && hasObject)) found.add(family.key);
  }
  return found;
}

function topicalScore(record, context) {
  const terms = topicTerms(context?.resolvedTopic || context?.currentQuestion || '', context?.resolvedScholar)
    .map((term) => term.key).filter((key, index, all) => key && all.indexOf(key) === index).slice(0, 5);
  if (!terms.length) return { accepted: false, score: 0, matched: [] };
  const title = normalizeArabic(record.title || '');
  const question = normalizeArabic(record.content?.question || '');
  const answer = normalizeArabic(record.content?.answer || record.content?.answerExcerpt || '');
  // Match canonical word tokens, never substrings.  In particular, «الجمعة»
  // is not evidence for «الجمع بين الصلاتين» merely because it contains the
  // three letters جمع.
  // THE RULING-FAMILY ALIAS, MIRRORED FROM lib/hybrid-deen.js's canonicalWords().
  //
  // canonicalToken() strips a leading waw as a conjunction, so «واجبة» folds to «اجبه» and does
  // NOT match the topic term «واجب». hybrid-deen has carried a narrow alias for this for some
  // time; this filter did not, and the asymmetry had a direction. For «هل النقاب واجب؟» a corpus
  // fatwa phrased «تغطية الوجه غير واجبة» scored one matching term instead of two and was
  // REFUSED before it ever reached the evidence pack, while one phrased «واجب» was admitted.
  // The relevance filter was therefore discarding one SIDE of the disagreement — the
  // non-obligation side — and doing it silently, upstream of every khilaf rule in §8. Since the
  // owner's amendment made the fatwa service tier 1, that bias sat on the primary path.
  //
  // This adds the alias and nothing else: exact tokens still, no substring matching, so «الجمعة»
  // still cannot stand in for «الجمع».
  const wordKeys = (value) => {
    const out = [];
    for (const raw of value.split(/\s+/u)) {
      // MEASURED 2026-08-30 -- the two normalisers that never met.
      // topicTerms (lib/stored-deen.js:236) strips a prefix TWICE: normalizedWords()
      // runs stripPrefixes, then canonicalToken() strips again, so its keys live in a
      // twice-stripped space. This side stripped once. A definite-article word whose
      // stem then begins with a prefix letter kept that letter here and lost it there,
      // so the two sides could never be equal and every such record was refused with
      // matched=0 -- the reader was told no fatwa exists while the record sat in the
      // corpus and the service had already returned it. A second pass puts both sides
      // in one space. Measured over 110 live records / 12 questions before landing:
      // LOST=0, SCORE_CHANGED_ON_ALREADY_ACCEPTED=0, GAINED=4. Threshold untouched.
      let key = canonicalToken(raw);
      if (key) key = canonicalToken(key);
      if (key) out.push(key);
      if (/^(?:واجب|واجبه|الواجب|وجوب|يجب)$/u.test(normalizeArabic(raw))) out.push('واجب');
    }
    return out;
  };
  const titleWords = wordKeys(title);
  const questionWords = wordKeys(question);
  const answerWords = wordKeys(answer);
  const has = (words, term) => words.includes(term);
  const matched = terms.filter((term) => has(titleWords, term)
    || has(questionWords, term) || has(answerWords, term));
  const need = terms.length === 1 ? 1 : Math.min(2, terms.length);
  const titleHits = terms.filter((term) => has(titleWords, term)).length;
  const questionHits = terms.filter((term) => has(questionWords, term)).length;
  const answerHits = terms.filter((term) => has(answerWords, term)).length;
  const proximity = (words) => {
    const positions = [];
    for (const term of terms) {
      const at = words.findIndex((word) => word === term);
      if (at >= 0) positions.push(at);
    }
    return positions.length >= need ? Math.max(...positions) - Math.min(...positions) + 1 : Infinity;
  };
  const titleWindow = proximity(titleWords);
  const questionWindow = proximity(questionWords);
  const directlyFramed = titleWindow <= 12 || questionWindow <= 32;
  // ── IS THE TOPIC THE SUBJECT, OR AN ELEMENT OF SOMEBODY ELSE'S ACT? (CX-03) ──
  //
  // MEASURED on the real base: «ما حكم شرب الدخان؟» and «حكم تأجير العقار لأصحاب محلات الدخان»
  // both scored EXACTLY 40 for the question «ما حكم الدخان؟». They are not equally good answers.
  // The first rules on smoking. The second rules on LETTING PREMISES — smoking appears in it as a
  // property of the tenant, and its ruling («لا يجوز») is a ruling about landlords. Presented as
  // the answer, it tells a reader who asked about smoking that something is forbidden, about a
  // transaction they never mentioned.
  //
  // What separates them is POSITION, not subject matter, so it needs no list of topics. An Arabic
  // ruling title names its subject first and qualifies it afterwards: «حكم ‹الفعل› ‹بمتعلّقه›».
  // Once the ruling frame itself is dropped, the topic term sits at offset 1 in the general title
  // and at offset 4 in the letting title, buried behind تأجير, العقار, أصحاب, محلات — three other
  // content nouns, each of which is a thing the ruling is actually about. Distance from the head
  // is exactly the measure of "how much of somebody else's transaction stands in between".
  //
  // It biases RANK only. Admission is unchanged, so nothing that used to be answerable stops
  // being answerable; the general ruling simply stops tying with the incidental one.
  const RULING_FRAME_WORDS = new Set(['ما', 'هل', 'حكم', 'الحكم', 'ايش', 'شنو', 'وش', 'هو', 'هي']);
  const headWords = titleWords.filter((word) => !RULING_FRAME_WORDS.has(word));
  const headOffset = Math.min(...terms
    .map((term) => headWords.indexOf(term))
    .filter((at) => at >= 0), Infinity);
  const subjectProximity = headOffset <= 1 ? 14 : headOffset <= 2 ? 7 : 0;
  // The verdict the shipped filter reaches, computed exactly as it always was.
  const framedAccept = matched.length >= need && directlyFramed;
  const baseScore = titleHits * 9 + questionHits * 5 + answerHits * 2 + matched.length
    + (titleWindow <= 8 ? 18 : titleWindow <= 12 ? 8 : 0)
    + (questionWindow <= 20 ? 5 : 0)
    + subjectProximity;
  // ── THE BRIDGE (see termFamiliesIn above) ────────────────────────────────
  // Computed only when the ordinary test already refused, so a record that passes on its own
  // terms never has its score touched and the existing ranking cannot move.
  let bridged = false;
  if (!framedAccept) {
    const asked = termFamiliesIn(context?.resolvedTopic || context?.currentQuestion || '');
    if (asked.size) {
      const inTitle = termFamiliesIn(record.title || '');
      const inQuestion = termFamiliesIn(record.content?.question || '');
      bridged = [...asked].some((key) => inTitle.has(key) || inQuestion.has(key));
    }
  }
  return {
    // Answer-only coincidence is not answerability. A result must frame this topic in
    // its own title or published question, with the core terms reasonably close —
    // or name it by one of the other names the corpus files it under.
    accepted: framedAccept || bridged,
    // ADMISSION ONLY. No bonus, no penalty, not one point moved: the bridge decides whether a
    // record is in the set, and the shipped formula alone decides where it sits in it. An earlier
    // draft paid bridged records +12 and it was measured wrong — bridged scores ran 15..46 against
    // framed scores that go as low as 23, so the bonus would have reordered the existing set to
    // buy nothing. A record the old test accepted therefore keeps its exact score and its exact
    // rank, which is the property that makes this change additive rather than merely additive-ish.
    score: baseScore,
    matched,
    headOffset,
    bridged,
  };
}

// CC30 F1 (2026-12-21): `keepNoLink` -- a record of the store that carries no link (or a link the host check refuses) is kept, with no link,
// and the name of its collection beside it (`collectionName`): the owner's rule, no text is refused for lacking a link. The host check stays
// for a link: a link that fails it is dropped, the record is not. The caller asks it (lib/free-brain/tools.js, where the before-writing path's
// gather says so); false: refused, as before.
function normalizeRecord(record, context, rerankPool = false, keepNoLink = false, admitAll = false) {
  if (!record || typeof record !== 'object') return null;
  const scholar = FATWA_SCHOLARS.find((entry) => entry.id === String(record?.scholar?.id || ''));
  if (!scholar || !/^[-a-z0-9_]+$/u.test(scholar.id)) return null;
  const url = expectedHost(record, scholar);
  // ITEM T1 (141) -- 2026-10-15 brain-line: the excerpt, the passage and the full text pass the one rule (lib/fatwa-text.js).
  const title = cleanFatwaText(cleanText(record.title, 180));
  const content = record?.content || {};
  const actualMode = String(content.type || 'question_answer');
  const contentMode = actualMode === 'auto_transcript_official_video'
    ? 'transcript_official_video'
    : 'written_fatwa';
  // view=full is a contract, not a hint. A written result that supplies only excerpt fields
  // is refused instead of being promoted to a complete fatwa. Automatic transcripts retain
  // their old excerpt fallback because they never enter the full-written-fatwa display path.
  const answer = cleanFatwaText(contentMode === 'written_fatwa'
    ? String(content.answer || '')
    : cleanText(content.answer || content.answerExcerpt));
  const question = cleanFatwaText(contentMode === 'written_fatwa'
    ? String(content.question || '')
    : cleanText(content.question || content.questionExcerpt, 1600));
  if ((!url && keepNoLink !== true) || !title || !question || !answer) return null;
  const relevance = topicalScore(record, context);
  // (CC30 F3: where the turn ranks every record its searches brought and cuts after that ranking, a record is not refused here for its words)
  if (!relevance.accepted && !(rerankPool && relevance.score > 0) && admitAll !== true) return null;
  const normalized = buildFatwaRecord({
    id: `fatwa:${String(record.uid || `${scholar.id}:${record.id}`)}`,
    kind: 'fatwa_service',
    title,
    url,
    publisher: scholar.name,
    authorityId: scholar.canonicalId,
    scholarId: scholar.id,
    directAttribution: true,
    contentMode,
    actualContentType: actualMode,
    sourceKind: 'corpus',
    question,
    answer,
    truncated: content.truncated === true || record.truncated === true,
    omittedChars: content.omittedChars ?? record.omittedChars ?? 0,
    passage: [question ? `السؤال المنشور: ${question}` : '', `النص المنشور: ${answer}`].filter(Boolean).join('\n'),
    score: relevance.score - (contentMode === 'transcript_official_video' ? 3 : 0),
    raw: record,
  });
  if (contentMode === 'written_fatwa' && !recordUsableAsFatwa(normalized)) return null;
  // (CC30 F1: what it carries beside its text; its raw copy goes, so that a link the host check refused is carried nowhere)
  if (!url) return Object.freeze({ ...normalized, raw: null, collectionName: cleanText(record?.collection?.name, 180) });
  return normalized;
}

async function searchFatwasWithVerification(context, options = {}, verify = verifyFatwaService) {
  // Start the contract check and the independent search together. The rows are not released
  // until the same check that protects the registry has succeeded.
  const verificationStarted = Date.now();
  let verificationMs = 0;
  let verificationError = null;
  const verificationPromise = Promise.resolve()
    .then(() => verify(options))
    .then((value) => {
      verificationMs = Math.max(0, Date.now() - verificationStarted);
      return value;
    }, (error) => {
      verificationMs = Math.max(0, Date.now() - verificationStarted);
      verificationError = error;
      return Object.freeze({
        status: 'UNVERIFIED',
        scholars: null,
        total: null,
        ibnBaz: null,
        failures: Object.freeze(['verification_failed']),
      });
    });
  const named = resolveFatwaScholar(
    context?.resolvedScholar?.display || context?.currentQuestion || '',
    context?.resolvedScholar?.id || '',
  );
  const queries = searchQueriesFor(context);
  let searchMs = 0;
  // CC30 F2: asked any word, best first, where the caller asks it and the rank service has not failed in the last five minutes
  const rankWanted = options.rank === true;
  let rankOutcome = rankWanted ? (Date.now() >= rankClosedUntil ? 'used' : 'closed') : 'off';
  let rankMs = 0;
  const withMetrics = (error, verification, members) => {
    const failure = error instanceof Error ? error : new Error(String(error || 'fatwa_verification_failed'));
    try {
      failure.fatwaVerifyMs = verificationMs;
      failure.fatwaSearchMs = searchMs;
      failure.fatwaMembers = members;
      // (CC30 F2: a search that fails for the store's own check still says how it was asked: a ranked search that could not be asked is followed
      // by today's request, whatever else failed beside it, as the turn of today asks it)
      if (rankWanted && members > 0) failure.fatwaRank = { outcome: rankOutcome, ms: rankMs };
      if (verification && !failure.verification) failure.verification = verification;
    } catch { /* error metadata is diagnostic only */ }
    return failure;
  };
  if (!queries.length) {
    const verification = await verificationPromise;
    if (verificationError) throw withMetrics(verificationError, verification, 0);
    if (!verification || verification.status !== 'OK') {
      throw withMetrics(new Error('fatwa_snapshot_mismatch'), verification, 0);
    }
    return {
      verification,
      query: '',
      queries: [],
      scholar: named,
      records: [],
      calls: 0,
      rejected: 0,
      fatwaVerifyMs: verificationMs,
      fatwaSearchMs: 0,
      fatwaMembers: 0,
    };
  }
  const searchStarted = Date.now();
  const todaysPayloads = () => Promise.all(queries.map(async (query) => {
    const url = new URL('/api/v1/fatwas/search', FATWA_BASE);
    url.searchParams.set('q', query);
    url.searchParams.set('scholar', named ? named.id : 'all');
    url.searchParams.set('page', '1');
    url.searchParams.set('limit', String(options.rerankPool === true ? 50 : MAX_RESULTS));
    url.searchParams.set('view', 'full');
    return readJson(url.pathname + url.search, options);
  }));
  // (a ranked search that cannot be asked brings no record; its caller asks today's request -- see above)
  const rankedOrToday = !rankWanted ? todaysPayloads() : (rankOutcome === 'closed' ? Promise.resolve([{ results: [] }]) : rankedPayload(context, named, options).then((payload) => {
    rankMs = Math.max(0, Date.now() - searchStarted);
    return [payload];
  }, (error) => {
    rankMs = Math.max(0, Date.now() - searchStarted);
    rankOutcome = 'fell_back';
    // (the turn's own end is not the service's failure, and a question it refused for its words says nothing of the service)
    // (CC49 A: `aside` -- one of the searches asked of one scholar each beside the general one: its failure is counted by its caller and shuts the door on nobody)
    if (options.aside !== true && !(options.signal && options.signal.aborted) && !/_http_400$/u.test(String(error?.message || ''))) rankClosedUntil = Date.now() + RANK_CLOSED_MS;
    return [{ results: [] }];
  }));
  const payloadsPromise = rankedOrToday.then((payloads) => {
    searchMs = Math.max(0, Date.now() - searchStarted);
    return payloads;
  }, (error) => {
    searchMs = Math.max(0, Date.now() - searchStarted);
    throw error;
  });
  // (CC30 F2: a ranked search that could not be asked says so AT ONCE, without waiting for the store's check -- today's request, which its caller
  // asks now, runs beside that same check (it is shared within the instance) as the turn of today runs it; waiting would have cost the turn the
  // check's time: a cold instance's check took 1.0 s in W4GAP's replay, and the late query fell outside the budget)
  if (rankWanted && await Promise.race([payloadsPromise.then(() => rankOutcome !== 'used', () => false), verificationPromise.then(() => false)])) {
    return {
      verification: null, query: queries[0], queries, scholar: named, records: [], rejected: 0, totalMatches: 0,
      fatwaVerifyMs: verificationMs, fatwaSearchMs: searchMs, fatwaMembers: queries.length, rank: { outcome: rankOutcome, ms: rankMs },
      // (the count of calls written last, in its own words: the store's own return below keeps the one line the guards' faults rewrite)
      calls: queries.length };
  }
  const [verificationResult, payloadResult] = await Promise.allSettled([verificationPromise, payloadsPromise]);
  const verification = verificationResult.status === 'fulfilled' ? verificationResult.value : null;
  if (verificationError) throw withMetrics(verificationError, verification, queries.length);
  if (!verification || verification.status !== 'OK') {
    throw withMetrics(new Error('fatwa_snapshot_mismatch'), verification, queries.length);
  }
  if (payloadResult.status === 'rejected') throw withMetrics(payloadResult.reason, verification, queries.length);
  const payloads = payloadResult.value;
  const raw = payloads.flatMap((payload) => Array.isArray(payload.results) ? payload.results : []);
  // Every variant is admitted against the one resolved topic, not against its own looser words.
  const relevanceContext = { ...context, resolvedTopic: context?.resolvedTopic || queries[0] };
  const kept = raw.map((item) => normalizeRecord(item, relevanceContext, options.rerankPool === true, options.keepNoLink === true, options.pool === true)).filter(Boolean)
    .filter((item, index, all) => all.findIndex((candidate) => candidate.id === item.id) === index);
  // (CC30 F2: the records the rank service brought stay in its order, the best first)
  const normalized = rankOutcome === 'used' ? kept : kept.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  return {
    verification,
    query: queries[0],
    queries,
    scholar: named,
    // (CC30 F3: every record the search brought, as many as it asks for, where the turn ranks them all once and then cuts)
    records: normalized.slice(0, options.rerankPool === true ? 50 : (options.pool === true ? MAX_RESULTS : 4)),
    calls: queries.length,
    rejected: raw.length - normalized.length,
    totalMatches: payloads.reduce((sum, payload) => sum + Number(payload?.pagination?.total || 0), 0),
    fatwaVerifyMs: verificationMs,
    fatwaSearchMs: searchMs,
    fatwaMembers: queries.length,
    // CC30 F2: how this search was asked (a closed word: used | fell_back | closed -- the last two brought nothing, and today's request is the
    // caller's to ask) and the time to its records; null where it was not asked so
    rank: rankWanted ? { outcome: rankOutcome, ms: rankMs } : null,
  };
}

export async function searchFatwas(context, options = {}) {
  return searchFatwasWithVerification(context, options);
}

/**
 * CC30 M: the records of the store nearest to the question BY MEANING, nearest first. It never throws and nothing is asked in its stead:
 * `near.outcome` is a closed word -- used | fell_back (the near service could not be asked) | closed (it failed in the last five minutes:
 * not asked) | no_store (its uids came and the store's records, or the store's own check, did not) -- and every word but the first brings
 * no record. `calls`: the requests sent to the near service.
 */
export async function searchFatwasNear(context, options = {}, verify = verifyFatwaService) {
  if (Date.now() < nearClosedUntil) return { records: [], calls: 0, near: { outcome: 'closed', ms: 0 } };
  const started = Date.now();
  // (the store's own check runs beside the search, as beside every search of the store: no record is released before it has succeeded)
  const checked = Promise.resolve().then(() => verify(options)).then((value) => value, () => null);
  const named = resolveFatwaScholar(context?.resolvedScholar?.display || context?.currentQuestion || '', context?.resolvedScholar?.id || '');
  let uids;
  try { uids = await nearUids(context, named, options); } catch (error) {
    // (the turn's own end is not the service's failure, and a question it refused for its words says nothing of the service)
    if (!(options.signal && options.signal.aborted) && !/_http_400$/u.test(String(error?.message || ''))) nearClosedUntil = Date.now() + NEAR_CLOSED_MS;
    return { records: [], calls: 1, near: { outcome: 'fell_back', ms: Math.max(0, Date.now() - started), why: nearWhyOf(error, options.signal) } }; // (CC42 L: `why`)
  }
  const ms = Math.max(0, Date.now() - started);
  if (!uids.length) return { records: [], calls: 1, near: { outcome: 'used', ms } };
  let found = null;
  try {
    const page = new URL('/api/v1/fatwas/browse', FATWA_BASE);
    page.searchParams.set('uids', uids.join(','));
    page.searchParams.set('view', 'full');
    found = await readJson(page.pathname + page.search, options);
  } catch { found = null; }
  const verification = await checked;
  if (!found || !verification || verification.status !== 'OK') return { records: [], calls: 1, near: { outcome: 'no_store', ms, why: 'store' } }; // (CC42 L: `why`)
  const topic = { ...context, resolvedTopic: context?.resolvedTopic || context?.currentQuestion || '' };
  // (a record nearest by meaning may share no word with the question: it is admitted as the turn's pool admits every record, and ranked there)
  const records = (Array.isArray(found.results) ? found.results : []).map((item) => normalizeRecord(item, topic, false, options.keepNoLink === true, true)).filter(Boolean)
    .filter((item, index, all) => all.findIndex((candidate) => candidate.id === item.id) === index);
  return { records: records.slice(0, MAX_RESULTS), calls: 1, near: { outcome: 'used', ms } };
}

export const __fatwaTest = Object.freeze({ cleanText, normalizeRecord, searchQueriesFor, searchQueryFor, topicalScore, searchFatwasWithVerification,
  // CC30 F2: the five minutes after a failed rank request, opened again (a guard's turns are not five minutes apart)
  openRank: () => { rankClosedUntil = 0; },
  // CC30 M: and the five minutes after a failed near request
  openNear: () => { nearClosedUntil = 0; },
  // and the store's check forgotten, so that the next search checks the store again (a guard's turn whose check fails)
  forgetCheck: () => { verificationCache = null; verificationInFlight = null; } });
