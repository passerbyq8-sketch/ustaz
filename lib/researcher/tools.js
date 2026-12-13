import { createHash, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { LIB_CATALOG } from '../data/lib-catalog.js';
import { REMOVED_BOOK_IDS } from '../removed-sources.js';
import { normalizeArabic } from '../route-classify.js';
import { COMPARATIVE_BOOK_IDS, MADHHAB_BOOKS_PRIMARY, schoolBookIds, schoolOfRow } from '../madhhab-books.js';
import { BW2_PAGE_CHARS, TAFSIR_BOOK_IDS } from '../before-writing-v2.js';
import { createEvidenceTable, runTool, renderBookLocator } from '../free-brain/tools.js';
import { authorRoleOf, bookIdOf } from '../free-brain/compiled-fatwa-books.js';
import { readLibraryPage } from '../lib-service.js';
import { pagePlain } from '../lib-quote.js';
import { FATWA_SCHOLARS, resolveFatwaScholar } from '../fatwa-contract.js';
import { searchFatwas, __fatwaTest } from '../fatwa-service.js';
import { recordUsableAsFatwa } from '../full-fatwa.js';
import { b2RuleOn } from '../braind-b2.js';
import { topicTerms } from '../stored-deen.js';
import { FOUR_SUNAN_IDS, SHAYKHAYN_IDS, TAKHRIJ_LADDER_IDS } from '../takhrij-ladder.js';
import { applyTakhrij, foldArabic, runnerLookup, storedRecordOf } from '../takhrij.js';
import { researcherLiveOn, researcherG4On, researcherJ3On, researcherK2On } from './instructions.js';
import { ruleE11On } from '../bw2-narration-context.js'; // ORDER CURE R6 (CC6), cure E11

// The body boundary comes from the library's separate fields. render the public text exactly as before.
export function researcherPrintedPage(page) {
  const body = page.body ? pagePlain(page.body) : '';
  const contents = (body + (page.foot ? '\n' + pagePlain(page.foot) : '')).trim();
  const seqs = page.seqs;
  const boundary = body.trim() && Array.isArray(seqs) && seqs.length && seqs[0] === page.seq &&
    seqs.every((seq,i) => Number.isSafeInteger(seq) && seq > 0 && (!i || seq === seqs[i-1] + 1))
    ? { bodyEnd:body.trim().length, firstSeq:seqs[0], lastSeq:seqs[seqs.length-1] } : null;
  return { contents, boundary };
}

const string = description => ({ type: 'string', description });
const integer = description => ({ type: 'integer', minimum: 1, description });
const choice = (values, description) => ({ ...string(description), enum: values });
const definition = (name, description, properties, required) => ({
  name, description, input_schema: { type: 'object', properties, required, additionalProperties: false },
});
const handle = string('المعرّف الذي أعادته الأداة في هذه المسألة.');
export const RESEARCH_TOOLS = Object.freeze([
  definition('search_library', 'ابحث بألفاظ الفقهاء. ترد مواضع مرشحة مع مقتطف قصير، ولا يُستشهد بها حتى تفتح صفحتها. اطلب البحوث المستقلة معًا.', {
    query: string('عبارة المسألة في الكتب.'),
    scope: choice(['all', 'school', 'comparative', 'tafsir', 'hadith'], 'عموم المكتبة أو كتب مذهب أو الكتب المقارنة أو التفاسير المختارة أو كتب سلم التخريج.'),
    school: choice(['hanafi', 'maliki', 'shafii', 'hanbali'], 'المذهب عند التقييد بكتبه.'),
    book: string('اسم كتاب بعينه أو معرّفه في الفهرس.'),
  }, ['query']),
  definition('read_page', 'افتح الصفحة المطبوعة من موضع ظهر في البحث، ومن صفحة فتحتها انتقل إلى السابقة أو التالية. لا تستشهد إلا برقم الفتح المعاد.', {
    handle, direction: choice(['same', 'previous', 'next'], 'هذه الصفحة أو سابقتها أو تاليتها.'),
  }, ['handle']),
  definition('search_fatwas', 'ابحث في الفتاوى المكتوبة المحفوظة، وقيّد بالمفتي أو المجموعة إذا اقتضت المسألة. افتح الفتوى للاحتجاج بها.', {
    query: string('المسألة المطلوبة.'), scholar: string('اسم المفتي أو اللجنة.'), collection: string('اسم مجموعة الفتاوى أو معرّفها.'),
  }, ['query']),
  definition('read_fatwa', 'اقرأ سؤال الفتوى المنشور وجوابها كاملين مع اسم صاحبها ومصدرها.', { handle }, ['handle']),
  definition('takhrij', 'تحقّق من متن رواية واحدة في كتب سلم التخريج. المخرج والحكم وصاحبه بحسب ما تثبته نصوص السلم.', { matn: string('لفظ الرواية وحده.') }, ['matn']),
  definition('read_verse', 'اقرأ نص آية بعينها من المصحف برقم السورة والآية، وخذ اللفظ من هذه القراءة.', {
    sura: integer('رقم السورة.'), aya: integer('رقم الآية.'),
  }, ['sura', 'aya']),
]);

export const RESEARCH_TOOL_MESSAGES = Object.freeze({
  input: 'تعذّر تعيين المطلوب بهذه المعطيات.',
  scope: 'لم أجد هذا القيد في الفهرس المتاح.',
  missing: 'لم أجد نتيجة مطابقة في هذا البحث.',
  handle: 'لم يرد هذا الموضع في بحث هذه المسألة.',
  page: 'لم أجد صفحة مطبوعة مطابقة في هذا الموضع.',
  limit: 'بلغ البحث حدّه في هذه المسألة.',
  proof: 'لم أتحقق من مخرج لهذا اللفظ في السلم.',
  unavailable: 'تعذرت قراءة المصدر.',
  abort: 'توقفت القراءة.',
});
const failure = (reason, fatal = false) => ({ ok: false, reason: RESEARCH_TOOL_MESSAGES[reason], ...(fatal ? { fatal: true } : {}) });
const catalog = new Map(LIB_CATALOG.filter(row =>
  /^FC-\d{6}$/u.test(row[0]) && !row[4] && !row[5] && !REMOVED_BOOK_IDS.has(row[0])).map(row => [row[0], row]));
const clean = (value, max) => typeof value === 'string' && value.trim().length <= max ? value.trim() : '';
const fold = value => normalizeArabic(String(value || '')).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const pos = value => { const n = Number(value); return Number.isSafeInteger(n) && n > 0 ? n : null; };
const clip = (s, size) => s.length <= size ? s : s.slice(0, size).replace(/\s+\S*$/u, '');
const printedKey = (id, vol, page) => 'book/' + id + '/' + (pos(vol) || '') + '/' + page;
const short = text => clip(String(text || '').replace(/\s+/gu, ' ').trim(), 340);
const scopes = new Set(['all', 'school', 'comparative', 'tafsir', 'hadith']);
const schools = new Set(MADHHAB_BOOKS_PRIMARY.map(row => row.key));
function booksFor(input) {
  const kind = input.scope ?? (input.school ? 'school' : 'all');
  if (!scopes.has(kind) || (input.school && kind !== 'school') || (kind === 'school' && !schools.has(input.school))) return [];
  let ids;
  if (kind === 'school') ids = schoolBookIds(input.school);
  if (kind === 'comparative') ids = COMPARATIVE_BOOK_IDS;
  if (kind === 'tafsir') ids = TAFSIR_BOOK_IDS;
  if (kind === 'hadith') ids = TAKHRIJ_LADDER_IDS;
  if (input.book !== undefined) {
    const title = clean(input.book, 200);
    if (!title) return [];
    const matches = catalog.has(title) ? [title] : [...catalog.values()].filter(row => fold(row[1]) === fold(title)).map(row => row[0]);
    ids = ids ? matches.filter(id => ids.includes(id)) : matches;
  }
  return ids?.filter(id => catalog.has(id)).slice(0, 100);
}

let canonicalVerses;
async function verseAt(sura, aya) {
  if (!canonicalVerses) {
    canonicalVerses = readFile(new URL('../../quran-uthmani.json', import.meta.url), 'utf8').then(JSON.parse)
      .catch(error => { canonicalVerses = undefined; throw error; });
  }
  return (await canonicalVerses)[sura + ':' + aya] || '';
}
const publicPage = (at, options) => readLibraryPage(at, options);
const NO_PAGE = new Set(['lib_page_missing', 'lib_page_not_found', 'lib_page_empty', 'lib_page_end', 'lib_page_incomplete', 'lib_book_removed', 'lib_book_id']);

const K2_RULING_OR_ACADEMY_CUE_RE = /(?:حكم|خلاف|اختلاف|أقوال|القول\s+(?:الأول|الثاني|الثالث)|قرار|مجمع\s+الفقه|المجمع\s+الفقهي|المجامع\s+الفقهية|هيئة\s+كبار|اللجنة\s+الدائمة|الراجح|الجواز|التحريم|المنع|الفرع\s+الثاني|المبحث\s+(?:الثاني|الثالث)|المطلب\s+(?:الثاني|الثالث))/u;
const K2_PURE_DEF_HEADING_RE = /(?:تعريف|معنى|مفهوم|لغة\s+واصطلاحا)/u;
const K2_FATWA_FRAME_TOKENS = new Set([
  'ما', 'هل', 'حكم', 'الحكم', 'مساله', 'مسألة', 'قرار', 'قرارات', 'مجلس', 'مجمع', 'المجمع',
  'مجامع', 'المجامع', 'الفقه', 'الفقهي', 'الفقهيه', 'الفقهية', 'الاسلامي', 'الإسلامي',
  'الاسلاميه', 'الإسلامية', 'رابطه', 'رابطة', 'الرابطه', 'الرابطة', 'العالم', 'هيئه', 'هيئة',
  'كبار', 'العلماء', 'اللجنه', 'اللجنة', 'الدائمه', 'الدائمة', 'في', 'عن', 'على', 'علي', 'من', 'بين',
]);

function diversifyLibraryHitsK2(rawHits, cap = 10) {
  const stripInternal = ({ _bookId, ...pub }) => pub;
  if (rawHits.length <= 3) return rawHits.map(stripInternal);
  const picked = [];
  const seenHandles = new Set();
  const branchCounts = new Map();
  const bookCounts = new Map();
  const branchOf = h => h._bookId + '::' + (h.heading || []).slice(-2).map(fold).join('/');
  const isPureDef = h => {
    const tail = (h.heading || []).slice(-2).join(' ');
    return K2_PURE_DEF_HEADING_RE.test(tail) && !K2_RULING_OR_ACADEMY_CUE_RE.test(tail);
  };
  const hasRulingOrAcademy = h => !isPureDef(h)
    && (K2_RULING_OR_ACADEMY_CUE_RE.test((h.heading || []).join(' ')) || K2_RULING_OR_ACADEMY_CUE_RE.test(h.excerpt || ''));
  const take = h => {
    if (seenHandles.has(h.handle) || picked.length >= cap) return false;
    seenHandles.add(h.handle);
    picked.push(h);
    const br = branchOf(h);
    branchCounts.set(br, (branchCounts.get(br) || 0) + 1);
    bookCounts.set(h._bookId, (bookCounts.get(h._bookId) || 0) + 1);
    return true;
  };
  take(rawHits[0]);
  for (const h of rawHits.slice(1)) {
    if (picked.length >= 6) break;
    if (hasRulingOrAcademy(h) && (branchCounts.get(branchOf(h)) || 0) === 0 && (bookCounts.get(h._bookId) || 0) < 3) take(h);
  }
  for (const h of rawHits.slice(1)) {
    if (picked.length >= 8) break;
    if ((bookCounts.get(h._bookId) || 0) === 0) take(h);
  }
  for (const h of rawHits.slice(1)) {
    if (picked.length >= cap) break;
    if ((branchCounts.get(branchOf(h)) || 0) < 2) take(h);
  }
  for (const h of rawHits.slice(1)) {
    if (picked.length >= Math.min(cap, rawHits.length)) break;
    take(h);
  }
  return picked.map(stripInternal);
}

function k2FatwaFallbackQueries(rawQuery) {
  const words = String(rawQuery || '').replace(/[^\p{L}\p{N}\s]+/gu, ' ').trim().split(/\s+/u).filter(Boolean);
  if (!words.length) return [];
  const baseFold = fold(rawQuery);
  const out = [];
  const push = candidate => {
    const c = String(candidate || '').replace(/\s+/gu, ' ').trim();
    if (!c) return;
    const f = fold(c);
    if (!f || f === baseFold || out.some(x => fold(x) === f)) return;
    out.push(c);
  };
  const content = words.filter(w => !K2_FATWA_FRAME_TOKENS.has(normalizeArabic(w)));
  if (content.length >= 1 && content.length < words.length) push(content.join(' '));
  const src = content.length ? content : words;
  // Sound feminine plural + denominal nisbah adjective -> idafah & singular forms (e.g. البطاقات الائتمانية -> بطاقة الائتمان / البطاقة الائتمانية)
  for (let i = 0; i < src.length; i++) {
    const mFemPl = src[i].match(/^(ال)?(\p{L}{3,})ات$/u);
    if (!mFemPl) continue;
    const stem1 = mFemPl[2];
    const next = src[i + 1] || '';
    const mNisbah = next.match(/^ال(\p{L}{3,})(?:ية|يه)$/u);
    if (mNisbah) {
      push(stem1 + 'ة ال' + mNisbah[1]);
      push('ال' + stem1 + 'ة ال' + mNisbah[1] + 'ية');
    } else {
      const copy = [...src];
      copy[i] = (mFemPl[1] || '') + stem1 + 'ة';
      push(copy.join(' '));
    }
  }
  if (src.length >= 3) {
    push(src[0] + ' ' + src[1]);
    push(src[0] + ' ' + src[2]);
  }
  return out.slice(0, 2);
}

export function createResearchTools({ mode, limit, signal, status, libFlagValue, libToken, takhrijWired, env, deps = {}, scope } = {}) {
  const allowance = researcherG4On(env) ? (mode === 'scholar' ? 14 : 10) : (mode === 'scholar' ? 20 : 12);
  const maxOpens = Number.isInteger(limit) ? Math.min(allowance, Math.max(0, limit)) : allowance;
  const maxOps = maxOpens * 4 + 8;
  const opened = new Map(), proofs = [], candidates = new Map(), prior = new Map(), pending = new Map();
  const knownRefs = new Map(), proofMemo = new Map();
  const namespace = randomUUID();
  const stats = { toolCalls: 0, searches: 0, openAttempts: 0, opened: 0, pagesOpened: 0, pageReads: 0, requests: 0, lookups: 0, failures: 0, byTool: {} };
  let active = 0;
  let inFlight = 0;
  const waiting = [];
  const fetchImpl = async (...args) => {
    const requestSignal = args[1]?.signal;
    requestSignal?.throwIfAborted();
    if (inFlight >= 4) await new Promise((resolve, reject) => {
      const start = () => { requestSignal?.removeEventListener('abort', cancel); resolve(); };
      const cancel = () => { waiting.splice(waiting.indexOf(start), 1); reject(requestSignal.reason); };
      waiting.push(start);
      requestSignal?.addEventListener('abort', cancel, { once: true });
    });
    else inFlight++;
    try {
      requestSignal?.throwIfAborted();
      stats.requests++;
      return await (deps.fetchImpl || globalThis.fetch)(...args);
    } finally {
      if (waiting.length) waiting.shift()();
      else inFlight--;
    }
  };
  const run = deps.runTool || runTool, read = deps.readPage || publicPage;
  const ctx = () => ({ table: createEvidenceTable(), degraded: [], spend: [], signal, libFlagValue, libToken, fetchImpl });
  const constrain = row => scope?.source ? scope.source(row) : row;
  const announce = (stage, title) => { if (title && !signal?.aborted) status?.(stage, 1, [title]); };
  function save(key, value) {
    const handle = createHash('sha256').update(namespace + '/' + key).digest('hex').slice(0, 24);
    candidates.set(handle, { ...candidates.get(handle), ...value, key, handle });
    return handle;
  }
  function response(item, handle) {
    const { ref, kind, title, text, sura, aya, row } = item;
    return { ok: true, ref, kind, title, text, ...(handle ? { handle } : {}),
      ...(kind === 'lib_book' ? { author: row.author || row.publisher, authorRole: row.authorRole, publisher: row.publisher,
        volume: row.locatorSpan.volume, page: row.locatorSpan.pageStart } : {}),
      ...(kind === 'fatwa' ? { publisher: row.publisher, question: row.fatwaRecord.question, answer: row.fatwaRecord.answer } : {}),
      ...(kind === 'verse' ? { sura, aya } : {}) };
  }
  function open(key, load) {
    if (prior.has(key)) return prior.get(key);
    if (pending.has(key)) return pending.get(key);
    if (opened.size + pending.size >= maxOpens) return failure('limit');
    stats.openAttempts++;
    const task = Promise.resolve().then(load).then(result => {
      if (signal?.aborted) return failure('abort', true);
      if (!result.item) return result;
      const { item, canonical, handle } = result;
      let ref = knownRefs.get(canonical);
      if (!ref) {
        ref = opened.size + 1;
        opened.set(ref, { ...item, ref, row: { ...item.row, ref } });
        knownRefs.set(canonical, ref);
        stats.opened++;
        if (item.kind === 'lib_book') stats.pagesOpened++;
      }
      const out = response(opened.get(ref), handle);
      prior.set(key, out);
      prior.set(canonical, out);
      return out;
    }).finally(() => pending.delete(key));
    pending.set(key, task);
    return task;
  }

  async function library(input) {
    const query = clean(input.query, 240), ids = booksFor(input);
    if (!query) return failure('input');
    if (ids && !ids.length) return failure('scope');
    const k2 = researcherK2On(env);
    const context = { ...ctx(), bookIds: ids, keepHeading: true, keepFullText: true, resultCap: k2 ? 30 : 8 };
    if (!deps.runTool && (libFlagValue !== 'on' || !libToken)) return failure('unavailable', true);
    stats.searches++;
    const out = await run('search_library', { query }, context);
    if (signal?.aborted) return failure('abort', true);
    if (context.degraded.length || !Array.isArray(out?.added) || out.ok === false) return failure('unavailable', true);
    const rawHits = [];
    for (const row of out?.added || []) {
      const id = row.subjectId, span = row.locatorSpan || {};
      if (row.kind !== 'lib_book' || !catalog.has(id) || (ids && !ids.includes(id)) || !pos(span.pageStart)) continue;
      const recordBook = bookIdOf(row.recordId);
      if (recordBook && recordBook !== id) continue;
      const authorRole = row.authorRole === 'compiler' ? row.authorRole : authorRoleOf(id);
      const identified = { ...row, authorRole };
      const scoped = constrain(identified);
      if (!scoped) continue;
      const book = catalog.get(id);
      const entry = { type: 'book', id, vol: pos(span.volume), page: pos(span.pageStart), row: identified };
      const handle = save(printedKey(id, entry.vol, entry.page), entry);
      if (rawHits.some(hit => hit.handle === handle)) continue;
      rawHits.push({ ...(k2 ? { _bookId: id } : {}), handle, book: row.bookTitle || book[1], author: row.author || row.publisher || book[2], authorRole, publisher: row.publisher,
        volume: entry.vol, page: entry.page, heading: row.headingPath || [], excerpt: short(scoped.fullText || scoped.text) });
    }
    // ORDER CURE R6 (CC6), cure E11 (P4): the K2 pool narrowed to what its own measure needs -- the ruling and academy branches in
    // the top hits beside the definition (its guard reads the top 4), which its first stage picks, up to 6. MEASURED (diagnosis P4):
    // input per detailed research call 9.8k > 18.1k tokens after K2 widened the pool to 10 hits of up to 340 characters each.
    const hits = k2 ? diversifyLibraryHitsK2(rawHits, ruleE11On(env) ? 6 : 10) : rawHits;
    if (!hits.length) return failure('missing');
    announce('library', hits[0].book);
    return { ok: true, hits };
  }

  function readBook(input) {
    const c = candidates.get(input.handle), direction = input.direction ?? 'same';
    if (!c || c.type !== 'book' || !catalog.has(c.id)) return failure('handle');
    if (!['same', 'next', 'previous'].includes(direction)) return failure('input');
    if (direction !== 'same' && !c.openedPage) return failure('handle');
    const key = direction === 'same' ? c.key : c.key + '/' + direction;
    return open(key, async () => {
      const opts = { flagValue: libFlagValue, signal, fetchImpl, requireComplete: true };
      const title = c.row.bookTitle || catalog.get(c.id)[1];
      announce('library', title);
      const readAt = at => { stats.pageReads++; return read({ bookId: c.id, ...at }, opts); };
      const usable = got => got?.ok && got.bookId === c.id && got.exact === true && got.page?.page_citable === true
        && got.page.numbering === 'print' && pos(got.page.page) && pos(got.page.seq);
      const bad = got => got?.ok === false && !NO_PAGE.has(got.reason) ? failure('unavailable', true) : failure('page');
      let got = c.openedPage || await readAt({ page: c.page, vol: c.vol });
      if (!usable(got) || Number(got.page.page) !== c.page || (c.vol && Number(got.page.vol) !== c.vol)) return bad(got);
      if (direction !== 'same') {
        const seqs = got.page.seqs?.length ? got.page.seqs : [got.page.seq];
        const seq = direction === 'next' ? Math.max(...seqs) + 1 : Math.min(...seqs) - 1;
        if (seq < 1) return failure('page');
        got = await readAt({ seq });
        if (!usable(got) || Number(got.page.seq) !== seq || (Number(got.page.page) === c.page && pos(got.page.vol) === c.vol)) return bad(got);
        if (direction === 'previous') {
          const p = got.page;
          got = await readAt({ vol: p.vol, page: p.page });
          if (!usable(got) || got.page.vol !== p.vol || got.page.page !== p.page || !got.page.seqs?.includes(seq)) return bad(got);
        }
      }
      const p = got.page, canonical = printedKey(c.id, p.vol, p.page);
      const { contents, boundary } = researcherPrintedPage(p);
      const text = clip(contents, BW2_PAGE_CHARS);
      if (!text) return failure('page');
      const locatorSpan = { volume: String(p.vol || ''), pageStart: String(p.page), pageEnd: String(p.page) };
      const locator = renderBookLocator(locatorSpan);
      const row = { ...c.row, kind: 'lib_book', bookId: c.id, subjectId: c.id, recordId: c.id + ':p:' + (p.vol || '') + ':' + p.page,
        bookTitle: title, author: c.row.author || c.row.publisher || catalog.get(c.id)[2], matnCut: text.length < contents.length,
        title: [title, locator].filter(Boolean).join(' · '), locatorSpan, locator, headingPath: p.heading || [],
        school: schoolOfRow(c.row), text, fullText: text, passage: text, pageWhole: text.length === contents.length, url: '' };
      const effective = constrain(row);
      if (!effective) return failure('scope');
      const handle = save(canonical, { ...c, vol: pos(p.vol), page: pos(p.page), row, openedPage: got });
      const evidence = effective.scopeExcerpt ? { ...effective, matnCut: true, pageWhole: false } : effective;
      const openedText = evidence.fullText || evidence.text;
      const pageBoundary = String(env?.BRAIND2_W3 ?? '').trim().toLowerCase() !== 'off' && boundary && evidence.pageWhole === true && evidence.matnCut === false && openedText === contents ? boundary : null;
      return { canonical, handle, item: { kind: 'lib_book', title: evidence.title, text: openedText, row: evidence, ...(pageBoundary ? { pageBoundary } : {}) } };
    });
  }

  async function fatwas(input) {
    const query = clean(input.query, 240);
    if (!query) return failure('input');
    const name = clean(input.scholar, 100);
    const scholar = name ? FATWA_SCHOLARS.find(row => row.id === name || row.canonicalId === name) || resolveFatwaScholar(name) : null;
    if (input.scholar !== undefined && !scholar) return failure('scope');
    const collection = clean(input.collection, 180);
    if (input.collection !== undefined && !collection) return failure('scope');
    const k2 = researcherK2On(env);
    const resolvedScholar = scholar ? { id: scholar.canonicalId, display: scholar.name } : null;
    const callSearch = q => (deps.searchFatwas || searchFatwas)({
      currentQuestion: q, resolvedTopic: q, resolvedScholar,
    }, { signal, fetchImpl, noLink: b2RuleOn('P3E', env), rerankPool: k2 ? true : !!collection, ...(ruleE11On(env) ? { staleCheck: true } : {}) }); // E11: the check's wait
    stats.searches++;
    const out = await callSearch(query);
    if (signal?.aborted) return failure('abort', true);
    if (!Array.isArray(out?.records) || out.ok === false || (out.verification && out.verification.status !== 'OK')) return failure('unavailable', true);
    if (!k2) {
      const hits = [];
      for (const record of out.records) {
        if (!record.id || !recordUsableAsFatwa(record) || !record.answer || !record.publisher) continue;
        if (scholar && record.scholarId !== scholar.id && record.authorityId !== scholar.canonicalId) continue;
        const shelf = record.raw?.collection || {};
        if (collection && ![shelf.name, shelf.id, record.sourceBook, record.collection, record.collectionId,
          record.publisher, record.scholarId, record.authorityId].some(value => typeof value === 'string' && fold(value) === fold(collection))) continue;
        const { raw, ...fatwaRecord } = record;
        const text = record.question + '\n\n' + record.answer;
        const row = { kind: 'fatwa', title: record.title, publisher: record.publisher, url: record.url || '', scholarId: record.scholarId,
          authorityId: record.authorityId, recordId: record.id, sourceBook: record.sourceBook || shelf.name || '',
          noLink: record.noLink === true, text, fullText: text, passage: text, fatwaRecord };
        const allowed = constrain(row);
        if (!allowed || allowed.scopeExcerpt || allowed.fullText !== text || allowed.text !== text) continue;
        const key = 'fatwa/' + record.id;
        const handle = save(key, { type: 'fatwa', row });
        if (hits.some(hit => hit.handle === handle)) continue;
        hits.push({ handle, title: row.title, publisher: row.publisher, collection: row.sourceBook, excerpt: short(record.question) });
        if (hits.length === 8) break;
      }
      if (!hits.length) return failure('missing');
      announce('fatwa', hits[0].publisher);
      return { ok: true, hits };
    }

    const hits = [];
    const stripAcademyMeta = q => {
      const words = String(q || '').replace(/[^\p{L}\p{N}\s]+/gu, ' ').trim().split(/\s+/u).filter(Boolean);
      const stripped = words.filter(w => !K2_FATWA_FRAME_TOKENS.has(normalizeArabic(w)));
      return stripped.length >= 1 ? stripped.join(' ') : q;
    };
    const admitRecords = (records, evalQuery, allowHeadFallback) => {
      const topicQuery = stripAcademyMeta(evalQuery);
      const terms = topicTerms(topicQuery, resolvedScholar)
        .map(t => t.key).filter((k, i, a) => k && a.indexOf(k) === i).slice(0, 5);
      if (!terms.length) return;
      const need = terms.length === 1 ? 1 : Math.min(2, terms.length);
      const candidatesForQuery = [];
      for (const record of records || []) {
        if (!record?.id || !recordUsableAsFatwa(record) || !record.answer || !record.publisher) continue;
        if (scholar && record.scholarId !== scholar.id && record.authorityId !== scholar.canonicalId) continue;
        const shelf = record.raw?.collection || {};
        if (collection && ![shelf.name, shelf.id, record.sourceBook, record.collection, record.collectionId,
          record.publisher, record.scholarId, record.authorityId].some(value => typeof value === 'string' && fold(value) === fold(collection))) continue;
        let tier = 0;
        let score = Number(record.score) || 0;
        if (record.raw && !collection) {
          const rel = __fatwaTest.topicalScore(record.raw, { currentQuestion: topicQuery, resolvedTopic: topicQuery, resolvedScholar });
          score = rel.score || 0;
          // At least one topic term must be framed in the title or strongly in the published question (never incidental coincidence).
          const inTitleOrQuestion = rel.headOffset < Infinity || (rel.score || 0) >= 14;
          if (rel.accepted) tier = 0;
          else if (need >= 2 && (rel.matched?.length || 0) >= need && inTitleOrQuestion) tier = 1;
          else if (allowHeadFallback && rel.headOffset <= 1 && score >= 22) tier = 2;
          else continue;
        }
        const { raw, ...fatwaRecord } = record;
        const text = record.question + '\n\n' + record.answer;
        const row = { kind: 'fatwa', title: record.title, publisher: record.publisher, url: record.url || '', scholarId: record.scholarId,
          authorityId: record.authorityId, recordId: record.id, sourceBook: record.sourceBook || shelf.name || '',
          noLink: record.noLink === true, text, fullText: text, passage: text, fatwaRecord };
        const allowed = constrain(row);
        if (!allowed || allowed.scopeExcerpt || allowed.fullText !== text || allowed.text !== text) continue;
        candidatesForQuery.push({ tier, score, record, row });
      }
      candidatesForQuery.sort((a, b) => a.tier - b.tier || b.score - a.score);
      const strongCount = candidatesForQuery.filter(c => c.tier <= 1).length;
      for (const cand of candidatesForQuery) {
        if (hits.length >= 8) break;
        if (cand.tier === 2 && (strongCount >= 4 || hits.length >= 4)) continue;
        const key = 'fatwa/' + cand.record.id;
        const handle = save(key, { type: 'fatwa', row: cand.row });
        if (hits.some(hit => hit.handle === handle)) continue;
        const preview = short(clip(String(cand.record.question || '').replace(/\s+/gu, ' ').trim(), 160)
          + ' — ' + String(cand.record.answer || '').replace(/\s+/gu, ' ').trim());
        hits.push({ handle, title: cand.row.title, publisher: cand.row.publisher, collection: cand.row.sourceBook, excerpt: preview });
      }
    };

    admitRecords(out.records, query, true);
    if (hits.length < 2 && !signal?.aborted) {
      const fallbacks = k2FatwaFallbackQueries(query);
      if (fallbacks.length) {
        const subOuts = await Promise.all(fallbacks.map(fq => callSearch(fq).catch(() => null)));
        if (signal?.aborted) return failure('abort', true);
        for (let i = 0; i < fallbacks.length && hits.length < 8; i++) {
          const sub = subOuts[i];
          if (Array.isArray(sub?.records) && sub.ok !== false && (!sub.verification || sub.verification.status === 'OK')) {
            admitRecords(sub.records, fallbacks[i], false);
          }
        }
      }
    }
    if (!hits.length) return failure('missing');
    announce('fatwa', hits[0].publisher);
    return { ok: true, hits };
  }

  function readFatwa(input) {
    const c = candidates.get(input.handle);
    if (!c || c.type !== 'fatwa') return failure('handle');
    return open(c.key, () => {
      announce('fatwa', c.row.publisher);
      return { canonical: c.key, handle: c.handle, item: { kind: 'fatwa', title: c.row.title, text: c.row.fullText, row: c.row } };
    });
  }
  function readVerse(input, quiet = false) {
    const { sura, aya } = input;
    if (!Number.isInteger(sura) || !Number.isInteger(aya) || sura < 1 || sura > 114 || aya < 1 || aya > 286) return failure('input');
    const key = 'verse/' + sura + '/' + aya;
    return open(key, async () => {
      if (!quiet) announce('library', 'القرآن الكريم');
      const text = await verseAt(sura, aya);
      if (!text) return failure('missing');
      const title = 'القرآن الكريم، سورة ' + sura + '، الآية ' + aya;
      return { canonical: key, item: { kind: 'verse', title, text, sura, aya, row: { kind: 'verse', title, text, sura, aya } } };
    });
  }
  const J3_QUOTE_RE = /«([^«»]{10,420})»|“([^“”]{10,420})”|"([^"\n]{10,420})"/gu;
  const J3_DIAC_RE = /[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/gu;
  const J3_MARFU_BEFORE_RE = /(?:^| )(?:رسول الله|نبي الله|النبي|صلي الله عليه وسلم)(?= |$)|\uFDFA/u;
  function isCompleteClauseInside(fullSpan, shortMatn) {
    const spanF = foldArabic(fullSpan);
    const needle = foldArabic(shortMatn);
    if (!spanF || !needle || spanF === needle) return false;
    if (spanF.split(/\s+/u).filter(Boolean).length < 4) return false;
    if (String(fullSpan).split(/[،,؛;:.]/u).some(cl => foldArabic(cl) === needle)) return true;
    if (needle.startsWith('ف')) {
      const idx = spanF.indexOf(' ' + needle);
      if (idx > 0) {
        const prefix = spanF.slice(0, idx).trim();
        const afterPos = idx + 1 + needle.length;
        const rawStripped = String(fullSpan).replace(J3_DIAC_RE, '');
        const atEndOrPunct = afterPos >= spanF.length || /^[،,؛;:.]/u.test(rawStripped.slice(rawStripped.indexOf(shortMatn.replace(J3_DIAC_RE, '')) + shortMatn.replace(J3_DIAC_RE, '').length).trim());
        if (atEndOrPunct && /^(?:من|اذا|ان|متي)\s+(?:\S+\s+){1,6}\S+$/u.test(prefix)) return true;
      }
    }
    return false;
  }

  function extractMarfuFullQuoteFromText(rawText, shortMatn, requireMarfuBefore = false) {
    const bare = String(rawText || '').replace(J3_DIAC_RE, '');
    J3_QUOTE_RE.lastIndex = 0;
    let m;
    while ((m = J3_QUOTE_RE.exec(bare)) !== null) {
      const span = (m[1] || m[2] || m[3] || '').trim();
      if (!isCompleteClauseInside(span, shortMatn)) continue;
      if (requireMarfuBefore) {
        const before = bare.slice(Math.max(0, m.index - 85), m.index);
        if (!J3_MARFU_BEFORE_RE.test(foldArabic(before)) && !/(?:^|\s)\d+\s*-?\s*$/u.test(before)) continue;
      }
      return span;
    }
    return '';
  }

  async function hadith(input) {
    const rawMatn = clean(input.matn, 1000);
    const matn = researcherLiveOn(env) ? rawMatn.replace(/^[«“"'\s]+|[»”"'\s.،؛!؟]+$/gu, '').trim() : rawMatn;
    if (!matn || /[«»<>\r\n"]/u.test(matn)) return failure('input');
    if (takhrijWired === false) return failure('unavailable', true);
    if (!deps.lookupHadith && !deps.runTool && (libFlagValue !== 'on' || !libToken)) return failure('unavailable', true);
    if (proofMemo.has(matn)) return proofMemo.get(matn);
    stats.lookups++;
    const promise = Promise.resolve().then(async () => {
      const context = ctx();
      const lookup = deps.lookupHadith || runnerLookup(run, context);
      const found = await applyTakhrij('قال رسول الله صلى الله عليه وسلم: «' + matn + '».', { env, lookup });
      if (signal?.aborted) return failure('abort', true);
      if (found.callFailures?.some(failure => failure.attempt === 2)) return failure('unavailable', true);
      let entry = found.entries?.find(e => e.matn === matn);
      let record = storedRecordOf(entry);
      if (!record?.collector && researcherJ3On(env)) {
        const wordCount = foldArabic(matn).split(/\s+/u).filter(Boolean).length;
        if (wordCount === 3) {
          let expanded = '';
          for (const item of opened.values()) {
            if (item.kind === 'verse') continue;
            expanded = extractMarfuFullQuoteFromText(item.text, matn, false);
            if (expanded) break;
          }
          if (!expanded) {
            const sixIds = [...SHAYKHAYN_IDS, ...FOUR_SUNAN_IDS];
            for (const bookIds of [sixIds, TAKHRIJ_LADDER_IDS]) {
              const res = await lookup([matn], { bookIds });
              if (signal?.aborted) return failure('abort', true);
              const atoms = res?.[0]?.atoms || [];
              for (const atom of atoms) {
                expanded = extractMarfuFullQuoteFromText(atom, matn, true);
                if (expanded) break;
              }
              if (expanded) break;
            }
          }
          if (expanded) {
            const expFound = await applyTakhrij('قال رسول الله صلى الله عليه وسلم: «' + expanded + '».', { env, lookup });
            if (signal?.aborted) return failure('abort', true);
            const expEntry = expFound.entries?.find(e => e.matn === expanded);
            const expRecord = storedRecordOf(expEntry);
            if (expRecord?.collector) {
              entry = expEntry;
              record = { ...expRecord, matn };
            }
          }
        }
      }
      if (!record?.collector) return failure('proof');
      const proof = { matn, collector: record.collector, grade: record.grade, gradedBy: record.gradedBy,
        parenthetical: entry.parenthetical || entry.withheld };
      proofs.push({ ...proof, lookup: { wording: entry.matn, subjectIds: [...(entry.subjectIds || [])] },
        ...(record.narrationTails?.length ? { narrationTails: record.narrationTails } : {}) });
      return { ok: true, ...proof };
    });
    proofMemo.set(matn, promise);
    return promise;
  }

  const operations = { search_library: library, read_page: readBook, search_fatwas: fatwas, read_fatwa: readFatwa, takhrij: hadith, read_verse: readVerse };
  async function lookupProof(matn) {
    if (signal?.aborted || !matn) return { ok: false };
    try { return await hadith({ matn }); } catch { return { ok: false }; }
  }
  // ORDER CC8 (2026-12-10), rule H2: the turn itself opens a verse the writer typed by hand -- the verse tool's own load (the mushaf
  // store, no model call), inside the allowance of opened sources (open refuses past it), and with no status frame: the answer is
  // already being read. As lookupProof, it is not one of the model's tool calls and is not counted as one.
  async function openVerse(sura, aya) {
    if (signal?.aborted) return { ok: false };
    try { return await readVerse({ sura, aya }, true); } catch { return { ok: false }; }
  }
  async function execute(name, input) {
    if (signal?.aborted) return failure('abort', true);
    if (!Object.hasOwn(operations, name) || !input || typeof input !== 'object' || Array.isArray(input)) return failure('input');
    if (active >= 4 || stats.toolCalls >= maxOps) return failure('limit');
    active++;
    stats.toolCalls++;
    stats.byTool[name] = (stats.byTool[name] || 0) + 1;
    try {
      const result = await operations[name](input);
      if (signal?.aborted) return failure('abort', true);
      if (!result.ok) stats.failures++;
      return result;
    } catch {
      stats.failures++;
      return signal?.aborted ? failure('abort', true) : failure('unavailable', true);
    } finally { active--; }
  }
  return { execute, lookupProof, openVerse, opened, proofs, stats };
}
