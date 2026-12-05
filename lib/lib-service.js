// Server-side adapter for the library service (the Shamela atom index). It is the
// SECOND module in this tree to reach a corpus that has no row in
// lib/source-registry.js and no domain of its own. lib/fatwa-service.js is the
// first, and this file copies its shape deliberately: a fixed base no caller can
// supply, an INJECTABLE fetch so a fixture can drive it with no socket, and the
// origin refused twice -- before the request and again after the redirect.
//
// THREE PROPERTIES THIS FILE HOLDS BY ITSELF, so no caller can lose them:
//
//   1. NO NETWORK WITHOUT THE FLAG. searchLibrary refuses before it builds a
//      request unless the flag value it is HANDED equals LIB_FLAG_ON and a token
//      came with it. A wiring mistake upstream therefore cannot switch the call
//      on. That is what lets guards takhrij and rfcworld keep asserting
//      publicSearch=0, publicFetch=0, adapters=0 on the stored path with the flag
//      off -- their contracts are not touched, and they do not need to be.
//
//   2. NO ENVIRONMENT READ HERE. The caller passes flagValue and token; there is
//      no process.env in this file. A guard can import it and set either one, both
//      ways, without an environment at all.
//
//   3. IT NEVER THROWS. Every failure returns { ok: false, reason } with zero
//      records. This module sits in the answer path of someone asking about their
//      religion: a search that could not run must degrade to silence, never to a
//      broken answer.
//
// WHAT IT DOES NOT DO, BY THE OWNER'S FIRST RULING. It builds NO source card and
// prints nothing -- buildSourceCard is imported nowhere here. The library is a
// silent source behind the answer. What a later question ("where did you get that
// from?") would need is carried on each record under `provenance`, for the brain
// to hold and not for a screen to show. It sends max_chars_per_hit ONLY when a caller
// asks for it (the quotation path, LIB_QUOTE_V1, lib/lib-quote.js); every other caller's
// body is byte-identical to what it always was, and the service answers them at its default.

import {
  LIB_AUTH_HEADER,
  LIB_AUTH_PREFIX,
  LIB_BASE,
  LIB_LIMIT_DEFAULT,
  LIB_LIMIT_MAX,
  LIB_MAX_CHARS_PER_HIT_CEILING,
  LIB_MAX_JSON_BYTES,
  LIB_MAX_Q_CHARS,
  LIB_RECORD_KIND,
  LIB_SOURCE_KIND,
  LIB_TIMEOUT_MS,
  libFlagIsOn,
  libSearchUrl,
} from './lib-contract.js';

// The two measured field lists, imported and never repeated. They are the same
// lists api/lib-search.js whitelists against, so the reader's endpoint and this
// adapter cannot come to disagree about what the service sends.
import { HIT_FIELDS, RESPONSE_FIELDS } from './lib-source-card.js';
import { REMOVED_BOOK_IDS, shouldDropLibraryHit } from './removed-sources.js';

// WHICH FIELDS MAY TRAVEL AS PROVENANCE, AND IT IS NOT A NEW DECISION. It is the
// one buildSourceCard already makes: a page nobody can look up is not printed, so
// it is not carried either. Citable -> volume and pages. Not citable -> the
// heading path instead. The identifiers ride along in both cases.
const PROVENANCE_ALWAYS = ['book_title', 'author', 'hadith_no'];
// `numbering` rides with the citable half because the owner's page rule has TWO conditions and
// this file only ever carried one: the page is shown when the service called it citable AND the
// numbering is a printed one. Without the field on the record, the second condition could not be
// asked downstream at all, and an automatically numbered atom would have printed a page nobody
// can look up. Measured values on the contract: 'print' and 'none'.
const PROVENANCE_CITABLE = ['volume', 'page_start', 'page_end', 'numbering'];
const PROVENANCE_UNCITABLE = ['heading_path', 'heading_kind'];
const PROVENANCE_IDS = ['atom_id', 'subject_id'];

function signalFor(parent, timeoutMs) {
  const timeout = AbortSignal.timeout(Math.max(250, Number(timeoutMs) || LIB_TIMEOUT_MS));
  return parent ? AbortSignal.any([parent, timeout]) : timeout;
}

// Present stays present, absent stays absent, unknown is dropped in silence. The
// twin of pickFields at api/lib-search.js:103-112, and it must stay its twin.
function pick(source, allowed) {
  const out = {};
  if (source == null || typeof source !== 'object') return out;
  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(source, key) && source[key] !== undefined) {
      out[key] = source[key];
    }
  }
  return out;
}

function carry(target, hit, key) {
  if (hit != null && Object.prototype.hasOwnProperty.call(hit, key) && hit[key] != null) {
    target[key] = hit[key];
  }
}

function clampLimit(value) {
  if (value === undefined || value === null || value === '') return LIB_LIMIT_DEFAULT;
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return LIB_LIMIT_DEFAULT;
  const whole = Math.trunc(numeric);
  if (whole < 1) return LIB_LIMIT_DEFAULT;
  return Math.min(whole, LIB_LIMIT_MAX);
}

// ── ع-٥٠ · NARROWING A SEARCH TO A NAMED SET OF BOOKS ───────────────────────
//
// WHY IT WAS ADDED, MEASURED. A top-ten phrase search for «إنما الأعمال بالنيات» over the
// whole index returns commentaries, fatwa collections and rebuttals, and NOT ONE of the
// books the takhrij ladder is made of — measured on ezik-shamela-20260820 on 2026-09-19.
// So a caller that must answer «which of THESE books carries this matn» cannot answer it by
// reading ten globally-best rows, and no `limit` this service allows would change that.
//
// IT IS THE SERVICE'S OWN DOOR, NOT A NEW ONE. C:\EZIK-LIB\service\src\contract.mjs:19
// accepts `filters.book_ids`, an array of 1..MAX_BOOK_IDS (100) ids.
//
// AND IT IS ADDITIVE, WHICH IS THE WHOLE OF ITS SAFETY. Absent or empty, the body is the
// byte-identical `{ q, limit }` every existing caller has always sent: no current caller
// passes `bookIds`, so nothing that works today changes shape.
const LIB_MAX_BOOK_IDS = 100;

function withBookIds(body, bookIds) {
  if (!Array.isArray(bookIds) || bookIds.length === 0) return body;
  const ids = [];
  for (const raw of bookIds) {
    const id = String(raw == null ? '' : raw).trim();
    if (id && id.length <= 128 && !ids.includes(id)) ids.push(id);
    if (ids.length >= LIB_MAX_BOOK_IDS) break;
  }
  if (!ids.length) return body;
  return { ...body, filters: { book_ids: ids } };
}

// LIB_QUOTE_V1 -- A QUOTATION ASKS FOR THE WHOLE ATOM. The service cuts every hit at its default
// (1200) unless told otherwise; measured on the twin, 72 of 160 atoms of the quotation key came
// back `truncated`. ADDITIVE exactly as `withBookIds` is: absent, zero or garbage leaves the body
// untouched, and a value above the service's own ceiling is clamped to it rather than refused.
function withMaxChars(body, maxChars) {
  const n = Number(maxChars);
  if (!Number.isInteger(n) || n <= 0) return body;
  return { ...body, max_chars_per_hit: Math.min(n, LIB_MAX_CHARS_PER_HIT_CEILING) };
}

function provenanceOf(hit) {
  const out = {};
  for (const key of PROVENANCE_ALWAYS) carry(out, hit, key);
  if (hit.page_citable === true) {
    out.page_citable = true;
    for (const key of PROVENANCE_CITABLE) carry(out, hit, key);
  } else {
    out.page_citable = false;
    for (const key of PROVENANCE_UNCITABLE) carry(out, hit, key);
  }
  for (const key of PROVENANCE_IDS) carry(out, hit, key);
  return out;
}

/**
 * One whitelisted hit -> one record, or null when it carries no passage. The
 * passage is `text` and it is never rewritten here: not trimmed of its own words,
 * not merged, not summarised. `truncated` rides along only when the service says
 * exactly true, so a cut quotation can never read as a whole one.
 */
export function normalizeLibRecord(rawHit) {
  const hit = pick(rawHit, HIT_FIELDS);
  const text = typeof hit.text === 'string' ? hit.text.trim() : '';
  if (!text) return null;
  if (hit.atom_id == null) return null;

  const record = {
    id: 'lib:' + String(hit.atom_id),
    kind: LIB_RECORD_KIND,
    sourceKind: LIB_SOURCE_KIND,
    silent: true,
    text,
    truncated: hit.truncated === true,
    provenance: provenanceOf(hit),
  };
  if (typeof hit.score === 'number' && Number.isFinite(hit.score)) record.score = hit.score;
  if (typeof hit.matn_chars === 'number') record.matnChars = hit.matn_chars;
  return record;
}

// ORDER BRAIN-D B2, rule P2A (2026-12-04): THE CHAPTER PATH OF A HIT, FOR A CALLER THAT ASKS FOR IT. provenanceOf above carries
// `heading_path` only for a page nobody can cite, because a reader is shown a page or a heading, never both. The matter search
// (lib/before-writing-v2.js gatherBw2) needs the path of EVERY hit, to prefer a page under the chapter the matter belongs to.
// So it rides on the record itself, as `headingPath`, only when options.keepHeading is exactly true; `provenance`, and so
// everything a reader is shown, is byte for byte what it was, and every caller that does not ask gets the record it always got.
function headingPathOf(rawHit) {
  const raw = rawHit && rawHit.heading_path;
  const list = Array.isArray(raw) ? raw : (typeof raw === 'string' && raw.trim() ? [raw] : []);
  return list.map((h) => String(h == null ? '' : h).trim()).filter(Boolean).slice(0, 12);
}

/**
 * The one entry point, and the only place a request is made.
 *
 *   flagValue  the raw environment value, handed in. Anything but LIB_FLAG_ON is off.
 *   token      the service token, handed in. Absent or empty is off.
 *   fetchImpl  injectable; defaults to the global fetch. A fixture passes its own.
 *   limit      clamped to the measured ceiling.
 *
 * Returns { ok, reason, records, refused, ... } and never throws. The service's own
 * top-level fields ride back untouched, so a caller can tell a refusal from a
 * shortfall from a genuinely empty answer without re-reading the raw body.
 */
export async function searchLibrary(query, options = {}) {
  const empty = { ok: false, reason: '', records: [], refused: false, hitsSeen: 0, dropped: 0 };

  if (!libFlagIsOn(options.flagValue)) return { ...empty, reason: 'lib_flag_off' };
  const token = options.token;
  if (typeof token !== 'string' || token.length === 0) return { ...empty, reason: 'lib_token_missing' };

  const q = String(query == null ? '' : query).trim().slice(0, LIB_MAX_Q_CHARS);
  if (!q) return { ...empty, reason: 'lib_query_empty' };

  const fetchImpl = options.fetchImpl || globalThis.fetch;
  if (typeof fetchImpl !== 'function') return { ...empty, reason: 'lib_no_fetch' };

  const url = libSearchUrl();
  if (url.origin !== LIB_BASE) return { ...empty, reason: 'lib_origin_refused' };

  let response;
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      redirect: 'error',
      signal: signalFor(options.signal, options.timeoutMs),
      headers: {
        'content-type': 'application/json',
        accept: 'application/json',
        [LIB_AUTH_HEADER]: LIB_AUTH_PREFIX + token,
      },
      body: JSON.stringify(withMaxChars(
        withBookIds({ q, limit: clampLimit(options.limit) }, options.bookIds), options.maxCharsPerHit)),
    });
  } catch {
    return { ...empty, reason: 'lib_unreachable' };
  }

  let payload;
  try {
    if (!response || !response.ok) return { ...empty, reason: 'lib_http_' + (response && response.status) };
    const final = new URL(response.url || url.href);
    if (final.origin !== LIB_BASE) return { ...empty, reason: 'lib_redirect_refused' };
    const type = String(response.headers?.get?.('content-type') || '').toLowerCase();
    if (!type.includes('application/json')) return { ...empty, reason: 'lib_content_type' };
    const declared = Number(response.headers?.get?.('content-length') || 0);
    if (declared > LIB_MAX_JSON_BYTES) return { ...empty, reason: 'lib_body_too_large' };
    const text = await response.text();
    if (Buffer.byteLength(text, 'utf8') > LIB_MAX_JSON_BYTES) return { ...empty, reason: 'lib_body_too_large' };
    payload = JSON.parse(text);
  } catch {
    return { ...empty, reason: 'lib_invalid_json' };
  }
  if (payload == null || typeof payload !== 'object') return { ...empty, reason: 'lib_bad_contract' };

  const body = pick(payload, RESPONSE_FIELDS);
  delete body.hits;
  const rawHits = Array.isArray(payload.hits) ? payload.hits : [];
  let blockedBookIds = new Set();
  if (rawHits.length) {
    try {
      const { LIB_CATALOG } = await import('./data/lib-catalog.js');
      blockedBookIds = new Set(LIB_CATALOG.filter((row) => Array.isArray(row) && row[5] === 1).map((row) => String(row[0])));
    } catch {
      return {
        ...body, ok: false, reason: 'lib_catalog_unavailable', refused: false, records: [],
        hitsSeen: rawHits.length, dropped: rawHits.length,
      };
    }
  }
  const seen = new Set();
  const records = [];
  for (const rawHit of rawHits) {
    if (shouldDropLibraryHit(rawHit, blockedBookIds)) continue;
    const record = normalizeLibRecord(rawHit);
    if (!record) continue;
    if (seen.has(record.id)) continue;
    if (options.keepHeading === true) { const headingPath = headingPathOf(rawHit); if (headingPath.length) record.headingPath = headingPath; } // ORDER BRAIN-D B2, rule P2A
    seen.add(record.id);
    records.push(record);
  }

  return {
    ...body,
    ok: true,
    reason: '',
    refused: payload.refused === true,
    records,
    hitsSeen: rawHits.length,
    dropped: rawHits.length - records.length,
  };
}

// ── SPEED WASL W4 · A PAGE OF A BOOK, READ FROM THE LIVE LIBRARY'S OWN PAGES ────────────────
//
// WHY A SECOND READER, AND WHY HERE. /search returns atoms cut at 2000 characters, and a printed
// page is several atoms (MEASURED, CONNECT L1: بدائع الصنائع 2/73 is six atoms), so no search can
// return a page. The live library host serves its pages to the library section already, by GET,
// public, with no key: /lib/v1/books/{id}/locate?page=&vol= (a printed page -> its sequence number)
// and /lib/v1/books/{id}/pages?from=<seq>&count=1 (the page itself, whole). MEASURED: 658 ms and
// 983 ms from this laptop; page 2/73 is 5,989 characters. They are read HERE, beside searchLibrary,
// so the library keeps one module; gate libbook row A7 allows these two GET paths and no others.
//
// THE SAME THREE PROPERTIES AS searchLibrary. No network unless the library flag it is HANDED is on
// (the token is not needed: these routes are public, and none is sent). No environment read. It
// never throws: every failure returns { ok: false, reason }. The origin is fixed and refused again
// after a redirect; the type must be JSON and the body within the same ceiling.
export const LIB_PAGES_PREFIX = '/lib/v1/books/';
const LIB_BOOK_ID = /^FC-[0-9]{6}$/;
const posIntOrNull = (v) => { const n = Number(v); return Number.isInteger(n) && n > 0 ? n : null; };

async function getLibJson(pathAndQuery, options) {
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  if (typeof fetchImpl !== 'function') return { ok: false, reason: 'lib_no_fetch' };
  const url = new URL(pathAndQuery, LIB_BASE);
  if (url.origin !== LIB_BASE || !url.pathname.startsWith(LIB_PAGES_PREFIX)) return { ok: false, reason: 'lib_origin_refused' };
  let response;
  try {
    response = await fetchImpl(url, {
      method: 'GET',
      redirect: 'error',
      signal: signalFor(options.signal, options.timeoutMs),
      headers: { accept: 'application/json' },
    });
  } catch {
    return { ok: false, reason: 'lib_unreachable' };
  }
  try {
    if (!response || !response.ok) return { ok: false, reason: 'lib_http_' + (response && response.status) };
    const final = new URL(response.url || url.href);
    if (final.origin !== LIB_BASE) return { ok: false, reason: 'lib_redirect_refused' };
    const type = String(response.headers?.get?.('content-type') || '').toLowerCase();
    if (!type.includes('application/json')) return { ok: false, reason: 'lib_content_type' };
    const declared = Number(response.headers?.get?.('content-length') || 0);
    if (declared > LIB_MAX_JSON_BYTES) return { ok: false, reason: 'lib_body_too_large' };
    const text = await response.text();
    if (Buffer.byteLength(text, 'utf8') > LIB_MAX_JSON_BYTES) return { ok: false, reason: 'lib_body_too_large' };
    const payload = JSON.parse(text);
    return payload && typeof payload === 'object' ? { ok: true, payload } : { ok: false, reason: 'lib_bad_contract' };
  } catch {
    return { ok: false, reason: 'lib_invalid_json' };
  }
}

/**
 * One page of a library book, whole. `seq` when it is known (the next page of one already read), else
 * `page` (and `vol`) as printed, resolved through /locate first. `offset` 1 reads the printed page after it (the reader's
 * «كمّل»). A printed page is every record that shares its volume and page (SPEED W6B B4).
 *   options: { flagValue, fetchImpl?, signal?, timeoutMs? }
 * Returns { ok: true, bookId, total, exact, page: { seq, seqs, vol, page, page_citable, numbering, heading, body, foot } }
 * or { ok: false, reason } ('lib_page_not_found' when the book has no such page, 'lib_page_end' past its last).
 */
export async function readLibraryPage({ bookId, page = null, vol = null, seq = null, offset = 0 } = {}, options = {}) {
  if (!libFlagIsOn(options.flagValue)) return { ok: false, reason: 'lib_flag_off' };
  const id = String(bookId || '');
  if (!LIB_BOOK_ID.test(id)) return { ok: false, reason: 'lib_book_id' };
  if (REMOVED_BOOK_IDS.has(id)) return { ok: false, reason: 'lib_book_removed' };
  let at = posIntOrNull(seq);
  let exact = true;
  if (at === null) {
    const p = posIntOrNull(page);
    if (p === null) return { ok: false, reason: 'lib_page_missing' };
    const v = posIntOrNull(vol);
    const located = await getLibJson(`${LIB_PAGES_PREFIX}${id}/locate?page=${p}` + (v !== null ? `&vol=${v}` : ''), options);
    if (!located.ok) return located;
    at = posIntOrNull(located.payload.seq);
    if (at === null) return { ok: false, reason: 'lib_page_not_found' };
    exact = located.payload.exact === true;
  }
  // SPEED W6B B4 (W4GAP K3): «كمّل» (offset 1) is the next PRINTED page, not seq + 1: a printed page can hold several records.
  let got = await printedPage(id, at, options);
  for (let k = 0; got.ok && Number.isInteger(offset) && k < offset; k += 1) got = await printedPage(id, got.next, options);
  if (!got.ok) return got;
  const { records, total, numbering } = got;
  const one = records[0];
  if (!records.some((r) => typeof r.body === 'string' && r.body.trim())) return { ok: false, reason: 'lib_page_empty' };
  return {
    ok: true,
    bookId: id,
    total,
    exact,
    page: {
      seq: Number(one.seq),
      seqs: records.map((r) => Number(r.seq)),
      vol: posIntOrNull(one.vol),
      page: posIntOrNull(one.page),
      page_citable: one.page_citable === true,
      numbering: String(one.numbering || numbering || ''),
      heading: Array.isArray(one.heading) ? one.heading.map((h) => String(h)) : [],
      // Every record of the printed page, in order, as the library stores it (markup and all; lib/lib-quote.js shows it).
      body: records.map((r) => (typeof r.body === 'string' ? r.body : '')).join('\n'),
      // SPEED W6B B4: the footnotes, kept (the library shows them under the page); '' when the page has none.
      foot: records.map((r) => (typeof r.foot === 'string' ? r.foot : '')).filter((f) => f.trim()).join('\n'),
    },
  };
}

// SPEED W6B B4 (W4GAP K3): A PRINTED PAGE IS SHOWN WHOLE. MEASURED (W4GAP; this round's reads of al-Bukhari): a printed page
// can hold several records (seq) -- al-Bukhari 1:6 is six (seq 5-10), al-Lu'lu' 2:17 and al-Awsat 1:462 two each -- and the
// reader took one. The records from `at` that share its volume and page are read, PAGE_RECORDS_PER_READ at a time, at most
// PAGE_READS_MAX reads; an auto-numbered book's record is its own page. Returns { ok, records, total, numbering, next }.
const PAGE_RECORDS_PER_READ = 8;
const PAGE_READS_MAX = 4;
async function printedPage(id, at, options) {
  const records = [];
  let from = at;
  let total = null;
  let numbering = '';
  const readChunk = (start, count) => getLibJson(`${LIB_PAGES_PREFIX}${id}/pages?from=${start}&count=${count}`, options);
  for (let k = 0; k < PAGE_READS_MAX; k += 1) {
    const got = await readChunk(from, PAGE_RECORDS_PER_READ);
    if (!got.ok) return records.length && options.requireComplete !== true ? { ok: true, records, total, numbering, next: from } : got;
    if (posIntOrNull(got.payload.total) !== null) total = posIntOrNull(got.payload.total);
    numbering = String(got.payload.numbering || numbering);
    const list = Array.isArray(got.payload.pages) ? got.payload.pages : [];
    let seq = from;
    for (;;) {
      const one = list.find((x) => x && Number(x.seq) === seq);
      if (!one) break;
      if (records.length) {
        const first = records[0];
        const printed = String(one.numbering || numbering) === 'print' && posIntOrNull(one.page) !== null;
        if (!printed || posIntOrNull(one.vol) !== posIntOrNull(first.vol) || posIntOrNull(one.page) !== posIntOrNull(first.page)) {
          return { ok: true, records, total, numbering, next: seq };
        }
      }
      records.push(one);
      seq += 1;
      if (String(one.numbering || numbering) !== 'print' || posIntOrNull(one.page) === null) return { ok: true, records, total, numbering, next: seq };
    }
    if (!records.length) return { ok: false, reason: total !== null && at > total ? 'lib_page_end' : 'lib_page_not_found' };
    // The read ended before the page did only when it returned all it was asked for.
    if (seq - from < PAGE_RECORDS_PER_READ) {
      if (options.requireComplete === true && total !== null && seq <= total) return { ok: false, reason: 'lib_page_incomplete' };
      return { ok: true, records, total, numbering, next: seq };
    }
    from = seq;
  }
  if (options.requireComplete === true && (total === null || from <= total)) {
    const boundary = await readChunk(from, 1);
    if (!boundary.ok) return boundary;
    const next = boundary.payload.pages?.find(row => Number(row.seq) === from);
    if ((!next && (total === null || from <= total)) || (next && posIntOrNull(next.vol) === posIntOrNull(records[0].vol)
      && posIntOrNull(next.page) === posIntOrNull(records[0].page))) return { ok: false, reason: 'lib_page_incomplete' };
  }
  return { ok: true, records, total, numbering, next: from };
}

export const __libTest = Object.freeze({ carry, clampLimit, pick, provenanceOf, signalFor });
