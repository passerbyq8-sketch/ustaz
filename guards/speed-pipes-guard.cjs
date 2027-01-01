// guards/speed-pipes-guard.cjs -- SPEED ITEM 17, THE PIPES ROUND (order EZIK-SPEED-PIPES-ORDER-2026-09-28).
//
// Each case is built from the owner tool's round-6 questions, verbatim (EZIK-SPEED-PREVIEW6-ORDER-2026-09-28),
// and from what the pipes harness measured on them over the local library twin (EZIK-SPEED-PIPES-REPORT-2026-09-28).
// No network and no model: sources, the judge and the writer are fakes handed in through `deps`.
//
//   P1  the issue's words: the interrogative written as one word, the name joiner and the honorific formulas are
//       not query words; the verb and the noun they resemble stay issue words; every library member and the
//       fatwa store are asked the issue itself (questions 1-3 and 22)
'use strict';
const { citationDiagnostic, sawLicence } = require('./citation-diagnostic.cjs');

const path = require('path');
const { pathToFileURL } = require('url');
const { harness } = require('./output-reviewer-mutant-lib.cjs');

const { ok, finish } = harness('speed-pipes');
const REPO = path.resolve(__dirname, '..');
const esm = (rel) => import(pathToFileURL(path.join(REPO, rel)).href);
const ascii = (s) => String(s).replace(/[^\x20-\x7e\n]/g, '~').slice(0, 300);

// -- the round-6 questions, verbatim -----------------------------------------------------------
const Q1 = '\u0645\u0627\u0647\u064a \u0635\u0641\u0627\u062a \u0635\u0644\u0627\u0629 \u0627\u0644\u062e\u0648\u0641 \u0639\u0646\u062f \u0627\u0644\u0645\u0630\u0627\u0647\u0628 \u0627\u0644\u0627\u0631\u0628\u0639\u0647';
const Q2 = '\u0645\u0627\u0647\u064a \u0635\u0641\u0627\u062a \u0635\u0644\u0627\u0629 \u0627\u0644\u062e\u0648\u0641 \u0639\u0646\u062f \u0627\u0644\u0645\u0630\u0627\u0647\u0628 \u0627\u0644\u0623\u0631\u0628\u0639\u0629';
const Q22 = '\u0645\u0627 \u0627\u0644\u0630\u064a \u0631\u0648\u0627\u0647 \u0623\u0646\u0633 \u0628\u0646 \u0645\u0627\u0644\u0643 \u0631\u0636\u064a \u0627\u0644\u0644\u0647 \u0639\u0646\u0647 \u0639\u0646 \u062e\u062f\u0645\u062a\u0647 \u0644\u0644\u0646\u0628\u064a \u0635\u0644\u0649 \u0627\u0644\u0644\u0647 \u0639\u0644\u064a\u0647 \u0648\u0633\u0644\u0645\u061f';
const Q18 = '\u0647\u0644 \u062d\u062f\u064a\u062b: \u0627\u062e\u062a\u0644\u0627\u0641 \u0623\u0645\u062a\u064a \u0631\u062d\u0645\u0629 \u0635\u062d\u064a\u062d\u061f';
const Q_PRAYED = '\u0647\u0644 \u0635\u0644\u0649 \u0627\u0644\u0646\u0628\u064a \u0635\u0644\u0649 \u0627\u0644\u0644\u0647 \u0639\u0644\u064a\u0647 \u0648\u0633\u0644\u0645 \u0635\u0644\u0627\u0629 \u0627\u0644\u0636\u062d\u0649\u061f';
const KHAWF = '\u0635\u0644\u0627\u0647 \u0627\u0644\u062e\u0648\u0641';
// The fatwa store is asked the same words as written (P2): the store does not fold.
const KHAWF_AS_WRITTEN = '\u0635\u0644\u0627\u0629\u0020\u0627\u0644\u062e\u0648\u0641';

// SPEED W6B B1/B2: the owner's question 4 (W4-LIVE) on a cold instance -- a fresh process, so the fatwa store's check is not
// yet cached -- through the real gatherBw2, runTool and searchFatwas over the store's recorded replies, with W4GAP's timings.
// `owner4Child` is serialised and run by a child `node`; it prints one JSON line.
const OWNER4 = 'ما حكم إخراج زكاة المال عروضا بدل النقود؟ انقل قول كل مذهب من المذاهب الأربعة من كتبه';
// W4GAP K1, the store's own log: the four callers' checks ended when their searches started (+0.98 s «إخراج الزكاة عروضا»,
// +3.06 s «إخراج القيمة في الزكاة», +1.98 s «إخراج زكاة المال», +2.00 s «انقل مذهب كتبه», the order the queries are asked);
// the searches took what W4GAP's GET 1-4 took. «انقل مذهب كتبه» has no recorded reply here: it answers 404 (live, 0 rows).
const W4GAP_VERIFY_MS = [980, 3060, 1980, 2000];
const W4GAP_SEARCH_MS = { 'إخراج الزكاة عروضا': 744, 'إخراج القيمة في الزكاة': 1070, 'إخراج زكاة المال': 2086, 'انقل مذهب كتبه': 1999 };
function owner4Child() {
  return (async () => {
    const { pathToFileURL } = await import('node:url');
    const fs = await import('node:fs');
    const A = JSON.parse(process.argv[process.argv.length - 1]);
    const L = (rel) => import(pathToFileURL(A.repo + '/' + rel).href);
    const BW2 = await L('lib/before-writing-v2.js');
    const TOOLS = await L('lib/free-brain/tools.js');
    const STORE = JSON.parse(fs.readFileSync(A.fixture, 'utf8'));
    // (CC30 F2: the rank service is not deployed: its host answers at once with a 404, as a host with no deployment does, and the turn asks
    // today's request -- the request these rows replay)
    const RANK = new URL((await L('lib/fatwa-service.js')).FATWA_RANK_BASE).host;
    const t0 = Date.now();
    const calls = { health: 0, scholars: 0, searches: [], rank: 0 };
    const at = (ms, signal) => new Promise((resolve, reject) => {
      const t = setTimeout(resolve, Math.max(0, t0 + ms - Date.now()));
      if (signal) signal.addEventListener('abort', () => { clearTimeout(t); reject(new Error('aborted')); }, { once: true });
    });
    const reply = (u) => {
      const e = STORE[String(u)];
      if (!e) return { ok: false, status: 404, url: String(u), headers: { get: () => 'application/json' }, text: async () => '{}' };
      return { ok: true, status: e.status, url: String(u), redirected: false, headers: { get: (h) => (String(h).toLowerCase() === 'content-type' ? e.ct : null) }, text: async () => e.body };
    };
    const fetchImpl = async (u, init) => {
      const url = new URL(String(u));
      if (url.host === RANK) { calls.rank += 1; return { ok: false, status: 404, url: String(u), headers: { get: () => 'text/plain' }, text: async () => 'not found' }; }
      const signal = init && init.signal;
      const check = /\/api\/v1\/(health|scholars)$/.exec(url.pathname);
      if (check) {
        const i = calls[check[1]]++;
        await at(A.verifyMs[Math.min(i, A.verifyMs.length - 1)], signal);
      } else {
        const searched = url.searchParams.get('q') || '';
        const start = Date.now() - t0;
        calls.searches.push({ q: searched, start });
        await at(start + (A.searchMs[searched] || 1000), signal);
      }
      return reply(u);
    };
    const g = await BW2.gatherBw2({ question: A.question, budgetMs: A.budgetMs, deps: {
      runTool: (name, input, ctx) => (name === 'search_fatawa' ? TOOLS.runTool(name, input, { ...ctx, fetchImpl }) : Promise.resolve({ text: '', added: [], calls: 0 })),
      searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, scholarBooksOf: async () => null,
    } });
    const ids = g.results.fatwa.map((r) => String(r.recordId || r.id || r.url || '').replace(/^fatwa:/, ''));
    process.stdout.write(JSON.stringify({ report: g.report.fatwa, ids, health: calls.health, scholars: calls.scholars, searches: calls.searches, rank: calls.rank }) + '\n');
    process.exit(0);
  })();
}
function replayOwner4(opts = {}) {
  const { execFileSync } = require('child_process');
  const args = JSON.stringify({ repo: REPO, fixture: path.join(__dirname, 'fixtures-speed-wasl-fatwas.json'), question: OWNER4, budgetMs: 3500,
    verifyMs: W4GAP_VERIFY_MS, searchMs: W4GAP_SEARCH_MS, ...opts });
  try {
    const out = execFileSync(process.execPath, ['--input-type=module', '-e', '(' + owner4Child.toString() + ')()', args], { encoding: 'utf8', timeout: 30000, cwd: REPO });
    return JSON.parse(out.trim().split('\n').pop());
  } catch (error) { return { error: String(error && error.message || error).slice(0, 300) }; }
}

// SPEED W6B B4: the library's page routes answered from recorded records, for any from/count (the page reader now reads a
// printed page's records eight at a time, and «كمّل» the next printed page). Sources: fixtures-speed-wasl-pages.json (WASL,
// keyed by URL) and fixtures-speed-w6b-pages.json (this round's reads, records by book). `gets` collects the URLs asked.
function pageServer(gets = []) {
  const books = {};
  const bookOf = (id) => books[id] || (books[id] = { locate: {}, records: [], total: null, numbering: 'print' });
  for (const [u, e] of Object.entries(require('./fixtures-speed-wasl-pages.json'))) {
    const url = new URL(u);
    const b = bookOf(url.pathname.split('/')[4]);
    if (url.pathname.endsWith('/locate')) { b.locate[url.searchParams.get('page') + '|' + (url.searchParams.get('vol') || '')] = { status: e.status, body: e.body }; continue; }
    const j = JSON.parse(e.body);
    b.total = j.total; b.numbering = j.numbering || b.numbering;
    for (const p of j.pages || []) if (!b.records.some((r) => r.seq === p.seq)) b.records.push(p);
  }
  // SPEED JUZFIX: FC-004528's page 254 of the volumes the fix names (fixtures-speed-juzfix-pages.json, read 2026-09-29).
  for (const [id, x] of Object.entries({ ...require('./fixtures-speed-w6b-pages.json').books, ...require('./fixtures-speed-juzfix-pages.json').books })) {
    const b = bookOf(id);
    b.total = x.total; b.numbering = x.numbering;
    for (const [k, v] of Object.entries(x.locate)) b.locate[k] = { status: 200, body: JSON.stringify(v) };
    for (const p of x.records) if (!b.records.some((r) => r.seq === p.seq)) b.records.push(p);
  }
  const reply = (u, status, body) => ({ ok: status === 200, status, url: u, redirected: false,
    headers: { get: (h) => (String(h).toLowerCase() === 'content-type' ? 'application/json' : null) }, text: async () => body, json: async () => JSON.parse(body) });
  return async (input) => {
    const u = String(input);
    gets.push(u);
    const url = new URL(u);
    const id = url.pathname.split('/')[4];
    const b = books[id];
    const none = reply(u, 404, '{"error":"not_found","message":"No page with that volume and number."}');
    if (!b) return none;
    if (url.pathname.endsWith('/locate')) {
      const e = b.locate[url.searchParams.get('page') + '|' + (url.searchParams.get('vol') || '')];
      return e ? reply(u, e.status, e.body) : none;
    }
    const from = Number(url.searchParams.get('from'));
    const count = Number(url.searchParams.get('count'));
    const pages = b.records.filter((r) => r.seq >= from && r.seq < from + count).sort((p, q) => p.seq - q.seq);
    return reply(u, 200, JSON.stringify({ book_id: id, numbering: b.numbering, total: b.total, from, count, pages }));
  };
}

// SPEED W6B B4: the library's own parser (library.html parseMarkup, cut out and evaluated as it is written) -- the letters
// the library shows for a page body, the reference of the letter test.
function libraryPlain(markup) {
  if (!libraryPlain.parse) {
    const html = require('fs').readFileSync(path.join(REPO, 'library.html'), 'utf8');
    const keep = (/\n\s*var KEEP = \{[^\n]*\};\n/.exec(html) || [''])[0];
    const fn = (/\n\s*function parseMarkup\(markup\) \{[\s\S]*?\n  \}\n/.exec(html) || [''])[0];
    libraryPlain.parse = keep && fn ? new Function(keep + fn + '\nreturn parseMarkup;')() : () => ({ plain: '\u0000unparsed' });
  }
  return libraryPlain.parse(markup).plain;
}

(async () => {
  const BW2 = await esm('lib/before-writing-v2.js');

  // ---------------------------------------------------------------- P1 the issue's words
  {
    const t1 = BW2.issueTerms(Q1);
    ok('P1a question 1: the one-word interrogative is not an issue word; the library and the fatwa store are asked the issue',
      !t1.includes('\u0645\u0627\u0647\u064a') && BW2.libraryQuery(Q1) === KHAWF && JSON.stringify(BW2.fatwaQueries(Q1)) === JSON.stringify([KHAWF_AS_WRITTEN])
      && BW2.libraryQuery(Q2) === KHAWF, ascii(JSON.stringify(t1)));
    const t22 = BW2.issueTerms(Q22);
    const gone = ['\u0631\u0636\u064a', '\u0639\u0646\u0647', '\u0635\u0644\u064a', '\u0639\u0644\u064a\u0647', '\u0648\u0633\u0644\u0645', '\u0628\u0646'];
    ok('P1b question 22: the honorific formulas and the name joiner are not issue words; the narrator and the issue stay',
      gone.every((w) => !t22.includes(w)) && ['\u0627\u0646\u0633', '\u0645\u0627\u0644\u0643', '\u062e\u062f\u0645\u062a\u0647'].every((w) => t22.includes(w)), ascii(JSON.stringify(t22)));
    const tp = BW2.issueTerms(Q_PRAYED);
    ok('P1c the formula is removed as a phrase: "salla" as the verb asked about stays, and so does "rahma" in question 18',
      tp.includes('\u0635\u0644\u064a') && tp.includes('\u0627\u0644\u0636\u062d\u064a') && BW2.issueTerms(Q18).includes('\u0631\u062d\u0645\u0647'), ascii(JSON.stringify(tp)));

    const seen = [];
    const runTool = async (name, input, ctx) => {
      seen.push({ name, query: input.query, books: Array.isArray(ctx.bookIds) ? ctx.bookIds.join(',') : '' });
      return { text: '', added: [], calls: 1 };
    };
    // (CC30 F2: the request of before, which this row describes -- the store asked any word is rows CC30-F2a..d)
    await BW2.gatherBw2({
      question: Q1, libFlagValue: 'on', libToken: 't', budgetMs: 800, rankFatwas: false,
      deps: { runTool, searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true },
    });
    const lib = seen.filter((s) => s.name === 'search_library');
    const fat = seen.filter((s) => s.name === 'search_fatawa');
    // (BRAIN-B-R6) round 3 item 15's late school books are not asked until batch 3 measures them: no member names one of the three
    const LATE = BW2.MADHHAB_BOOKS_PRIMARY.filter((m) => m.lateBookId).map((m) => m.lateBookId);
    ok('P1d question 1 end to end: the general, the two comparative and the four madhhab members all ask the issue, and so does the fatwa store; and no member asks one of the three late school books (round 6)',
      lib.length >= 6 && lib.every((s) => s.query === KHAWF) && lib.filter((s) => s.books).length === 5
      && LATE.length === 3 && !seen.some((s) => s.books.split(',').some((b) => LATE.includes(b)))
      && fat.length === 1 && fat[0].query === KHAWF_AS_WRITTEN, ascii(JSON.stringify(seen)));
    {
      // (ORDER BRAIN-B-R3 item 14) A TAFSIR QUESTION ASKS THE APPROVED TAFSIR BOOKS. With `tafsir` (the reading wrote a part of kind
      // tafsir) the four books are asked the question in a member of their own; without it they are not; a gather that reuses the one
      // beside the reading asks them alone (no other source asked twice), and their rows go after the library's. A turn passes the
      // flag from its reading's part kind, never from words.
      const seenT = []; const TAF = BW2.TAFSIR_BOOK_IDS.join(',');
      const runToolT = async (name, input, ctx) => {
        seenT.push({ name, query: input.query, books: Array.isArray(ctx.bookIds) ? ctx.bookIds.join(',') : '' });
        if (name === 'search_library' && Array.isArray(ctx.bookIds) && ctx.bookIds.join(',') === TAF) ctx.table.add({ kind: 'lib_book', recordId: 'lib:FC-000063:0001:001', title: 'T', bookTitle: 'T', text: 'نص تفسير تجريبي للاختبار وحده.', subjectId: 'FC-000063' });
        return { text: '', added: [], calls: 1 };
      };
      const depsT = { runTool: runToolT, searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, scholarBooksOf: () => null };
      const gOn = await BW2.gatherBw2({ question: Q1, libFlagValue: 'on', libToken: 't', budgetMs: 800, tafsir: true, deps: depsT });
      const onAsked = seenT.filter((s) => s.books === TAF); seenT.length = 0;
      await BW2.gatherBw2({ question: Q1, libFlagValue: 'on', libToken: 't', budgetMs: 800, deps: depsT });
      const offAsked = seenT.filter((s) => s.books === TAF); seenT.length = 0;
      const gRe = await BW2.gatherBw2({ question: Q1, libFlagValue: 'on', libToken: 't', budgetMs: 800, tafsir: true, reuse: gOn, plan: { parts: [], chapter: null, single: null }, deps: depsT });
      const reAsked = seenT.slice();
      ok('R3-14 [round 3 item 14] with the reading\'s tafsir part the four approved tafsir books are asked the question, once, in a member of their own, and their row reaches the library\'s rows; without it they are not asked; a reused gather asks them alone',
        BW2.TAFSIR_BOOK_IDS.length === 4 && onAsked.length === 1 && onAsked[0].query === BW2.libraryQuery(Q1) && gOn.results.library.some((r) => r.subjectId === 'FC-000063')
        && offAsked.length === 0 && reAsked.length === 1 && reAsked[0].books === TAF && gRe.results.library.some((r) => r.subjectId === 'FC-000063') && gRe.report.library.hits === gRe.results.library.length,
        ascii(JSON.stringify({ on: onAsked.length, off: offAsked.length, re: reAsked.map((s) => s.name + ':' + (s.books === TAF)), reHits: gRe.report.library.hits })));
      // the turn takes the flag from its reading's part kind: tafsir asks the books, another kind does not
      const SSET = await esm('lib/finalized-sse-writer.js');
      const targetT = () => ({ writes: [], ended: 0, headers: {}, statusCode: 200, status(c) { this.statusCode = c; return this; }, setHeader(k, v) { this.headers[k] = v; },
        write(c) { this.writes.push(String(c)); return true; }, end() { this.ended += 1; }, flushHeaders() {} });
      const turnT = async (kind) => {
        seenT.length = 0;
        const t = targetT(); const facade = SSET.createFinalizedSseResponse(t, { finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [] }) });
        const reading = { question: Q1, retrieval: Q1, own: Q1, reader: Q1, compound: false, chapter: '', chapterNamed: false, collection: false, c: {},
          parts: [{ text: Q1, title: '', kind, needs: [], source: [], served: '', act: '' }] };
        await BW2.runBw2Turn({ question: Q1, messages: [{ role: 'user', content: Q1 }], wire: BW2.createBw2Wire(facade), band: 'adult', libFlagValue: 'on', libToken: 't', reading,
          deps: { ...depsT, warmEncyclopedia: () => true, ask: async () => '{"d":{}}', callWriter: async ({ onText }) => { onText('x'); return { stop_reason: 'end_turn', usage: {} }; } } });
        return seenT.filter((s) => s.books === TAF).length;
      };
      const asTafsir = await turnT('tafsir'); const asRuling = await turnT('ruling');
      ok('R3-14b [round 3 item 14] a turn whose reading wrote a tafsir part asks the approved tafsir books; a reading of another kind does not', asTafsir === 1 && asRuling === 0, [asTafsir, asRuling]);
    }
    {
      // (ORDER BRAIN-B-R3 item 15) a row of a late school book is its school's row (the school test reads «عندنا» in it as the school's own)
      const MB = await esm('lib/madhhab-books.js');
      ok('R3-15 [round 3 item 15] the owner\'s three late school books are their schools\' (رد المحتار Hanafi, تحفة المحتاج Shafi\'i, كشاف القناع Hanbali); the Maliki keeps its one book; the first four are unchanged',
        MB.schoolOfRow({ recordId: 'lib:FC-003559:0001:001' }) === 'hanafi' && MB.schoolOfRow({ recordId: 'lib:FC-003687:0001:001' }) === 'shafii'
        && MB.schoolOfRow({ recordId: 'lib:FC-003770:0001:001' }) === 'hanbali' && !MB.MADHHAB_BOOKS_PRIMARY.find((m) => m.key === 'maliki').lateBookId
        && ['FC-003532', 'FC-003623', 'FC-003660', 'FC-003727'].every((id, i) => MB.MADHHAB_BOOKS_PRIMARY[i].bookId === id && MB.schoolOfRow({ recordId: 'lib:' + id + ':0001:001' }) === MB.MADHHAB_BOOKS_PRIMARY[i].key),
        JSON.stringify(MB.MADHHAB_BOOKS_PRIMARY.map((m) => [m.key, m.bookId, m.lateBookId || ''])));
    }
  }

  // ---------------------------------------------------------------- W3a (WASL) the fatwa's own words
  // The store ANDs every word, so an issue asked in the reader's words misses the fatwas titled in the fiqh's. MEASURED on
  // the live store (read only, CONNECT F1 and this round): for the owner's question fatwaQueries sent «إخراج زكاة المال» and
  // «عروضا بدل النقود» (5 fatwas, none on the question); «إخراج الزكاة عروضا» and «إخراج القيمة في الزكاة» reach binbaz 6518,
  // binbaz 14611 and binothaimeen 6991. The rule derives them from the question (lib/fatwa-title.js), never from a list.
  {
    const FT = await esm('lib/fatwa-title.js');
    const WQ = require('./fixtures-speed-wasl.json');
    const OWNER = WQ.w1.question;
    const q = FT.fatwaTitleQueries(OWNER);
    // WASL W3a fix: exactly these two; «زكاة المال» names no kind, so no bare «إخراج زكاة …» is asked.
    ok('W3a1 the owner question: the store is asked exactly «إخراج الزكاة عروضا» and «إخراج القيمة في الزكاة» (both measured to reach the direct matches)',
      JSON.stringify(q) === JSON.stringify(['إخراج الزكاة عروضا', 'إخراج القيمة في الزكاة']), ascii(JSON.stringify(q)));
    const fitr = FT.fatwaTitleQueries('هل يجوز دفع زكاة الفطر نقودا بدل الطعام؟');
    const ghanam = FT.fatwaTitleQueries('هل تجزئ زكاة الغنم نقدا؟');
    ok('W3a2 two siblings worded otherwise: «إخراج زكاة الفطر نقودا» (binbaz 5348, 13962, 5967, 5705) and «إخراج القيمة في زكاة الغنم» (binbaz 14611)',
      fitr.includes('إخراج زكاة الفطر نقودا') && ghanam.includes('إخراج القيمة في زكاة الغنم'),
      ascii(JSON.stringify([fitr, ghanam])));
    const none = ['ما حكم صلاة الجماعة؟', 'ما هي شروط وجوب الزكاة؟', Q1, Q22];
    ok('W3a3 control: a question with no due paid in another kind gets no title query (the rule adds nothing to it)',
      none.every((x) => FT.fatwaTitleQueries(x).length === 0), ascii(JSON.stringify(none.map((x) => FT.fatwaTitleQueries(x)))));
    const asked = [];
    const runTool = async (name, input) => { if (name === 'search_fatawa') asked.push(input.query); return { text: '', added: [], calls: 1 }; };
    // (CC30 F2: the request of before, which this row describes)
    await BW2.gatherBw2({ question: OWNER, budgetMs: 800, rankFatwas: false, deps: { runTool, searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true } });
    ok('W3a4 the before-writing path asks them beside fatwaQueries', q.every((x) => asked.includes(x)) && BW2.fatwaQueries(OWNER).every((x) => asked.includes(x)), ascii(JSON.stringify(asked)));
  }

  // ---------------------------------------------------------------- W3b (WASL) the stored answer itself, then the explanation
  // On the before-writing path: when the judge says a fatwa's OWN question or title asks the reader's question (the value 2,
  // strictly) and a floor on the issue's words agrees, the answer opens with that fatwa as lib/full-fatwa.js serverOwnedBlock
  // writes it, named to its mufti, with its page card; then the writer explains, citing it. The store answers from its own
  // recorded replies (fixtures-speed-wasl-fatwas.json); the judge and the writer are fakes; the judge's 2 is given to the
  // candidate a strict judge would mark, and to an off-question one in the control, where the floor must refuse it.
  {
    const STORE = require('./fixtures-speed-wasl-fatwas.json');
    const WQ = require('./fixtures-speed-wasl.json');
    const TOOLS = await esm('lib/free-brain/tools.js');
    const SSE = await esm('lib/finalized-sse-writer.js');
    const ASKM = await esm('api/ask.js');
    const replay = async (u) => {
      const e = STORE[String(u)];
      if (!e) return { ok: false, status: 404, url: String(u), headers: { get: () => 'application/json' }, text: async () => '{}', json: async () => ({}) };
      return { ok: true, status: e.status, url: String(u), redirected: false, headers: { get: (h) => (String(h).toLowerCase() === 'content-type' ? e.ct : null) }, text: async () => e.body, json: async () => JSON.parse(e.body) };
    };
    const storeRecord = (host, id) => {
      for (const e of Object.values(STORE)) {
        let j = null; try { j = JSON.parse(e.body); } catch { continue; }
        for (const r of (j && j.results) || []) if (String(r.id) === String(id) && String(r.source && r.source.url || '').includes(host)) return r;
      }
      return null;
    };
    const target = () => {
      const t = { writes: [], ended: 0, headers: {}, statusCode: 200, status(c) { this.statusCode = c; return this; }, setHeader(k, v) { this.headers[k] = v; },
        write(c) { this.writes.push(String(c)); return true; }, end() { this.ended += 1; }, flushHeaders() {} };
      return t;
    };
    const textOf = (t) => t.writes.join('').split('\n\n').filter((l) => l.startsWith('data: ')).map((l) => { try { return JSON.parse(l.slice(6)); } catch { return null; } })
      .filter((f) => f && f.type === 'content_block_delta').map((f) => f.delta.text).join('');
    // (CC27 C) more: { order(d) -> the judge's "o"; understood: the questions a reading listed in a plan not applied; cite(body, plain) -> the writer's text }
    // (CC31 A: what a request to the rank or to the near service asks -- the JSON body of a POST, or, with A's switch off, the query of the address)
    const askedA = (url, init) => { if (init && String(init.method || 'GET').toUpperCase() === 'POST') { let b = null; try { b = JSON.parse(String(init.body || '')); } catch { b = null; } return (name) => (b && b[name] !== undefined && b[name] !== null ? String(b[name]) : null); } return (name) => url.searchParams.get(name); };
    const turn = async (question, markTitle, gradingHead = null, mod = BW2, fetchStore = replay, more = {}) => {
      const t = target();
      const facade = SSE.createFinalizedSseResponse(t, { finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [] }) });
      let listing = ''; let asks = 0; // (CC43 R: a turn of one part may ask the judge a second request for what the one request cut; this harness reads what the FIRST request showed -- the one request of before)
      const out = await mod.runBw2Turn({
        question, messages: [{ role: 'user', content: question }], wire: mod.createBw2Wire(facade), band: 'adult', ...(gradingHead ? { takhrijWired: true } : {}), ...(more.understood ? { understood: more.understood } : {}), ...(more.library ? { libFlagValue: 'on', libToken: 't' } : {}),
        cards: { buildSourceTag: ASKM.buildSourceTag, buildBookTag: ASKM.buildBookTag, encyclopediaCards: false, max: 3 },
        deps: {
          ...(gradingHead ? { gradingHeadForQuestion: gradingHead } : {}),
          ...(more.near ? { nearTool: (name, input, ctx) => TOOLS.runTool(name, input, { ...ctx, fetchImpl: fetchStore }) } : {}), // (CC30 M: the search by meaning, by the product's own runner over the same store)
          runTool: (name, input, ctx) => (name === 'search_fatawa' ? TOOLS.runTool(name, input, { ...ctx, fetchImpl: fetchStore })
            : (name === 'search_library' && more.library ? Promise.resolve({ text: '', added: more.library.map((row) => ctx.table.add({ ...row })), calls: 1 }) : Promise.resolve({ text: '', added: [], calls: 0 }))),
          searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, warmEncyclopedia: () => true,
          ask: async ({ user }) => {
            asks += 1; if (asks === 1) listing = user;
            const d = {};
            for (const m of user.matchAll(/^\[(\d+)\] fatwa: (.*)$/gmu)) d[m[1]] = markTitle && m[2].trim() === markTitle ? 2 : 1;
            if (more.library) for (const m of user.matchAll(/^\[(\d+)\] book: /gmu)) d[m[1]] = 1; // (CC27 C: a book's row is kept)
            if (more.seen && asks === 1) more.seen.books = [...user.matchAll(/^\[(\d+)\] book: /gmu)].map((m) => Number(m[1]));
            return JSON.stringify({ d, ...(more.order ? { o: more.order(d, more.seen) } : {}) });
          },
          callWriter: async ({ onText, body }) => { onText(more.cite ? more.cite(body, 'تبيّن الفتوى الحكم [[1]].') : 'تبيّن الفتوى الحكم [[1]].'); return { stop_reason: 'end_turn', usage: {}, body }; },
        },
      });
      return { out, text: textOf(t), listing };
    };
    const letters = (s) => String(s || '').replace(/\s+/gu, '');
    // (CC30 F3: a row of the request of before -- today's cut, each search's four and the turn's six -- the switch of F3 off for it)
    const f3Off = async (fn) => { const keep = process.env.CC30_F3_RANK_THEN_CUT; process.env.CC30_F3_RANK_THEN_CUT = 'off';
      try { return await fn(); } finally { if (keep === undefined) delete process.env.CC30_F3_RANK_THEN_CUT; else process.env.CC30_F3_RANK_THEN_CUT = keep; } };
    // POSTSHIP ITEM 9 -- 2026-10-24: in the brief answer (this harness asks no depth) a long block is an excerpt and its whole text
    // rides beside it for the «النص الكامل» button; letter for letter is now read over the excerpt and that carried text together.
    const fullOf = (text) => { const m = /<fatwafull matn="([^"]+)">/u.exec(text); return m ? Buffer.from(m[1], 'base64').toString('utf8') : ''; };
    const shows = (text, rec) => text.startsWith('## نص الفتوى') && letters(text + '\n' + fullOf(text)).includes(letters(rec.content.question)) && letters(text + '\n' + fullOf(text)).includes(letters(rec.content.answer));
    const cases = [
      ['owner', WQ.w1.question, 'حكم إخراج الزكاة من الأقمشة', 'binbaz.org.sa', 6518],
      ['fitr', 'هل يجوز دفع زكاة الفطر نقودا بدل الطعام؟', 'حكم إخراج زكاة الفطر نقوداً', 'binbaz.org.sa', 5348],
      ['ghanam', 'هل تجزئ زكاة الغنم نقدا؟', 'حكم إخراج القيمة في زكاة الغنم', 'binbaz.org.sa', 14611],
    ];
    for (const [name, q, title, host, id] of cases) {
      const r = await f3Off(() => turn(q, title)); // (CC30 F3: today's cut; under F3 the opening is row CC30-F3d)
      const rec = storeRecord(host, id);
      const card = r.text.indexOf('https://' + host + '/fatwas/' + id);
      ok('W3b ' + name + ': the answer opens with the stored fatwa ' + host + ' ' + id + ' letter for letter (its question and answer), named to its mufti, its page card, then the writer\'s explanation',
        !!rec && shows(r.text, rec) && r.text.includes('ابن باز') && card > 0 && r.text.indexOf('تبيّن الفتوى') > card
        && (r.text.match(/نص الفتوى/gu) || []).length === 1 && r.out.telemetry.directFatwa === true,
        ascii(JSON.stringify({ rec: !!rec, head: r.text.slice(0, 60), card, direct: r.out.telemetry.directFatwa })));
    }
    const ctl = await turn('ما حكم تغطية المرآة في غرفة النوم؟', 'الحمام المغربي للمرأة في الأماكن المخصصة للنساء');
    ok('W3b control: a question with no stored answer shows no block even when the judge marks a fatwa 2 (the floor refuses an off-question title)',
      !ctl.text.includes('نص الفتوى') && ctl.out.telemetry.directFatwa !== true, ascii(ctl.text.slice(0, 80)));
    // ---------------------------------------------------------------- CC30 F1 (2026-12-21): A FATWA OF THE STORE WITH NO LINK IS USED, WITH WHAT IT CARRIES
    // MEASURED (CC29 F, the census of CC30 F1): 45,834 of the store's 126,269 records carry no link (every one of them a collection's name and its
    // scholar's); the app refused each of them (normalizeRecord), so the probe brought back none of 109. The owner's rule: no text is refused for
    // lacking a link; beside it goes what it carries. The record below is the recorded store's own fatwa of the first case, its link taken away
    // and a collection's name given, as the store holds such records; the switch of part F1 is lib/cures.js CC30_F1_NO_LINK (unset: on).
    {
      const [, qF, titleF, hostF, idF] = cases[0];
      const COLL_F = '\u0645\u062c\u0645\u0648\u0639 \u0641\u062a\u0627\u0648\u0649 \u0648\u0645\u0642\u0627\u0644\u0627\u062a \u0645\u062a\u0646\u0648\u0639\u0629';
      const pageF = 'https://' + hostF + '/fatwas/' + idF;
      const isF = (r) => String(r.id) === String(idF) && String((r.source && r.source.url) || '').includes(hostF);
      const unlinkF = (body, coll = COLL_F, every = false) => { let j = null; try { j = JSON.parse(body); } catch { return body; } if (!j || !Array.isArray(j.results)) return body;
        return JSON.stringify({ ...j, results: j.results.map((r) => (every || isF(r) ? { ...r, source: { ...r.source, url: '', canonicalUrl: '' }, collection: { ...(r.collection || {}), name: coll } } : r)) }); };
      const askedF = []; // (the queries whose recorded reply holds the record, as the turns below asked them)
      const storeOf = (coll, every = false) => async (u) => { const r = await replay(u); if (!r.ok || !String(u).includes('/fatwas/search')) return r; const raw = await r.text(); if (raw.includes('"' + idF + '"') || raw.includes(':' + idF + ',')) askedF.push(new URL(String(u)).searchParams.get('q') || ''); const body = unlinkF(raw, coll, every); return { ...r, text: async () => body, json: async () => JSON.parse(body) }; };
      const withF1 = async (word, fn) => { const keep = process.env.CC30_F1_NO_LINK; if (word === null) delete process.env.CC30_F1_NO_LINK; else process.env.CC30_F1_NO_LINK = word; try { return await fn(); } finally { if (keep === undefined) delete process.env.CC30_F1_NO_LINK; else process.env.CC30_F1_NO_LINK = keep; } };
      const recF = storeRecord(hostF, idF);
      const linkedF = await turn(qF, titleF);
      const onF = await withF1(null, () => turn(qF, titleF, null, BW2, storeOf(COLL_F)));
      const offF = await withF1('off', () => turn(qF, titleF, null, BW2, storeOf(COLL_F)));
      const bareF = await withF1(null, () => turn(qF, titleF, null, BW2, storeOf('')));
      const everyF = await withF1(null, () => turn(qF, titleF, null, BW2, storeOf(COLL_F, true))); // (every record of the store's replies without its link)
      const chipF = /<book author="([^"]*)"[^>]*>([^<]*)<\/book>/u.exec(onF.text);
      ok('CC30-F1a A FATWA WITH NO LINK OPENS THE REPLY AS ITS LINKED TWIN DOES: its block letter for letter, named to its mufti, and under the chip of a book -- its collection\'s name and its scholar\'s, the scholar of the mufti line -- where its twin has its page card; no link is written. With the switch of part F1 off the record is refused as at 24617ce9 and opens nothing; with no collection\'s name nothing is invented beside it: the block and the mufti line, no chip',
        !!recF && shows(linkedF.text, recF) && linkedF.text.includes(pageF) && shows(onF.text, recF) && onF.out.telemetry.directFatwa === true && !onF.text.includes(pageF)
        && !!chipF && chipF[2] === COLL_F && chipF[1].length > 2 && onF.text.includes(BW2.BW2_DIRECT_MUFTI + chipF[1]) && !/<source /u.test(onF.text.split('\n\n').slice(0, 4).join('\n\n'))
        && !shows(offF.text, recF) && offF.out.telemetry.directFatwa !== true
        && shows(everyF.text, recF) && everyF.out.telemetry.directFatwa === true && !/https?:\/\//u.test(everyF.text)
        && shows(bareF.text, recF) && bareF.out.telemetry.directFatwa === true && !/<book /u.test(bareF.text.split(BW2.BW2_DIRECT_MUFTI)[1] ? bareF.text.split(BW2.BW2_DIRECT_MUFTI)[1].split('\n\n')[0] : '') && !bareF.text.includes(pageF),
        ascii(JSON.stringify({ rec: !!recF, on: onF.out.telemetry.directFatwa, chip: !!chipF, off: offF.out.telemetry.directFatwa, every: everyF.out.telemetry.directFatwa, everyShows: shows(everyF.text, recF), bare: bareF.out.telemetry.directFatwa })));
      // not the opening block: the judge is shown it, the writer is told what it carries, and a sentence that names its scholar and cites it stands
      const writerText = (body) => (Array.isArray(body && body.messages) ? body.messages : []).map((m) => (typeof m.content === 'string' ? m.content : (Array.isArray(m.content) ? m.content.map((b) => b.text || '').join('\n') : ''))).join('\n') + '\n' + JSON.stringify((body && body.system) || '');
      const seenF = {};
      const citeF = (body) => {
        const said = writerText(body);
        const m = new RegExp('\\[\\[(\\d+)\\]\\] (?:\\[[^\\]\\n]+\\] )?\u0641\u062a\u0648\u0649 \u2014 ([^\\n\u2014]+) \u2014 [^\\n]* \u2014 \u0627\u0644\u0643\u062a\u0627\u0628: ' + COLL_F).exec(said); // (CC45 S3: the row is a roster scholar's -- the owner's tag in square brackets may stand before the label)
        seenF.label = !!m; seenF.ref = m ? Number(m[1]) : 0; seenF.name = m ? m[2].trim() : '';
        const words = String(recF.content.answer || '').replace(/\s+/gu, ' ').trim().split(' ').slice(0, 14).join(' ');
        seenF.sentence = '\u0642\u0627\u0644 \u0627\u0644\u0634\u064a\u062e ' + seenF.name + ': ' + words;
        return m ? seenF.sentence + ' [[' + seenF.ref + ']].' : '\u0644\u0627 \u0634\u064a\u0621 [[1]].';
      };
      const unitF = await withF1(null, () => turn(qF, null, null, BW2, storeOf(COLL_F), { cite: citeF }));
      const chipU = new RegExp('<book author="' + (seenF.name || '#') + '"[^>]*>' + COLL_F + '</book>', 'u').exec(unitF.text);
      ok('CC30-F1b ...AND WHERE IT IS NOT THE OPENING BLOCK: the judge is shown it among the fatwas under its title, the writer\'s evidence names it a fatwa of its scholar with its collection named as a book, and a sentence that names that scholar and cites it goes out whole -- the name is not struck (the reviewer licenses it by the record\'s own id) -- with the chip of its collection and scholar under it, and no link',
        new RegExp('^\\[\\d+\\] fatwa: ' + titleF.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&') + '$', 'mu').test(unitF.listing) && seenF.label === true && seenF.ref > 0 && seenF.name.length > 2
        && unitF.text.includes(seenF.sentence) && !!chipU && unitF.text.indexOf(chipU[0]) > unitF.text.indexOf(seenF.sentence) && !unitF.text.includes(pageF) && unitF.out.telemetry.directFatwa !== true,
        ascii(JSON.stringify({ label: seenF.label, ref: seenF.ref, sent: unitF.text.includes(seenF.sentence || '#'), chip: !!chipU, text: unitF.text.slice(0, 120) })));
      // many such fatwas cited: their chips stop at the turn's cap of cards, as the chips of books do
      const seenE = { refs: [] };
      const citeE = (body) => {
        const said = writerText(body);
        const re = new RegExp('\\[\\[(\\d+)\\]\\] \u0641\u062a\u0648\u0649 \u2014 ([^\\n\u2014]+) \u2014 [^\\n]* \u2014 \u0627\u0644\u0643\u062a\u0627\u0628: ' + COLL_F + '\\n[^\\n:]*: ([^\\n]+)', 'gu');
        const parts = [];
        for (const m of said.matchAll(re)) { seenE.refs.push(Number(m[1])); parts.push('\u0642\u0627\u0644 \u0627\u0644\u0634\u064a\u062e ' + m[2].trim() + ': ' + m[3].replace(/\s+/gu, ' ').trim().split(' ').slice(0, 14).join(' ') + ' [[' + m[1] + ']].'); }
        return parts.length ? parts.join(' ') : '\u0644\u0627 \u0634\u064a\u0621 [[1]].';
      };
      // (CC43 K1: the cap of three is the cap of the turn with K's row off; with it not set the chips stop at the turn's one ceiling of cards)
      const withK43 = async (word, fn) => { const keep = process.env.CC43_K_CARDS; if (word === null) delete process.env.CC43_K_CARDS; else process.env.CC43_K_CARDS = word; try { return await fn(); } finally { if (keep === undefined) delete process.env.CC43_K_CARDS; else process.env.CC43_K_CARDS = keep; } };
      const chipsOf = (t) => [...t.matchAll(new RegExp('<book author="[^"]+"[^>]*>' + COLL_F + '</book>', 'gu'))].length;
      const unitE = await withK43('off', () => withF1(null, () => turn(qF, null, null, BW2, storeOf(COLL_F, true), { cite: citeE })));
      const chipsE = chipsOf(unitE.text); const citedE = seenE.refs.length; seenE.refs = [];
      // (CC47 L: this writer cuts each fatwa's text at fourteen words, and in two of them the cut falls just after a question mark: the opening was held and "knowing that." went out on
      // its mark, with a card. With the row of CC47 L on those two ends are held with their openings, and the cards fall under the ceiling: so the ceiling is pinned with that row off)
      // (CC48 M: what follows a held sentence that named its holder is held with it, these two ends among them: the arm of before is with the row of CC48 M off too)
      const withL47 = async (word, fn) => { const names = ['CC47_L_LEANS', 'CC48_M_MARK', 'CC48_C_SIX']; const keep = names.map((n) => process.env[n]); for (const n of names) { if (n === 'CC48_C_SIX') process.env[n] = 'off'; /* (CC48 C: these two rows measure the ceiling of cards, not the six paragraphs) */ else if (word === null) delete process.env[n]; else process.env[n] = word; } try { return await fn(); } finally { names.forEach((n, i) => { if (keep[i] === undefined) delete process.env[n]; else process.env[n] = keep[i]; }); } };
      const unitEK = await withL47('off', () => withK43(null, () => withF1(null, () => turn(qF, null, null, BW2, storeOf(COLL_F, true), { cite: citeE }))));
      const UNITS_K = await esm('lib/bw2-units.js');
      ok('CC30-F1e ...AND MANY OF THEM CITED: their chips stop at the turn\'s cap of cards, as the chips of books do -- three with the row of CC43 K off (the cap of before), the turn\'s one ceiling (BW2_TURN_CARDS) with it not set, the rest counted left out; the reply carries no link',
        citedE >= 4 && chipsE === 3 && !/https?:\/\//u.test(unitE.text)
        && seenE.refs.length === citedE && citedE > UNITS_K.BW2_TURN_CARDS && chipsOf(unitEK.text) === UNITS_K.BW2_TURN_CARDS && unitEK.out.telemetry.cardsOverCeiling >= 1 && UNITS_K.BW2_TURN_CARDS + unitEK.out.telemetry.cardsOverCeiling + (unitEK.out.telemetry.cardsNeverSupported || 0) <= citedE && unitEK.out.telemetry.cardsSent === UNITS_K.BW2_TURN_CARDS && !/https?:\/\//u.test(unitEK.text) && !('cardsOverCeiling' in unitE.out.telemetry),
        ascii(JSON.stringify({ cited: citedE, chips: chipsE, chipsK: chipsOf(unitEK.text), over: unitEK.out.telemetry.cardsOverCeiling, never: unitEK.out.telemetry.cardsNeverSupported })));
      const refsL = seenE.refs.length; seenE.refs = []; const unitEL = await withL47(null, () => withK43(null, () => withF1(null, () => turn(qF, null, null, BW2, storeOf(COLL_F, true), { cite: citeE })))); seenE.refs = [];
      const unitC48 = await withK43(null, () => withF1(null, () => turn(qF, null, null, BW2, storeOf(COLL_F, true), { cite: citeE }))); seenE.refs = [];
      ok('CC48-Ce AS IT SHIPS, IN THE BRIEF SETTING: the same reply, thirteen fatwas each cited in a sentence of one paragraph, each sentence on a line of its own for the card under it -- six go out, each with its card, and the rest is counted as not sent',
        chipsOf(unitC48.text) === 6 && unitC48.out.telemetry.unitsReleased === 6 && unitC48.out.telemetry.parasUnsent >= 1, ascii(JSON.stringify({ chips: chipsOf(unitC48.text), released: unitC48.out.telemetry.unitsReleased, unsent: unitC48.out.telemetry.parasUnsent })));
      const proseL = (t) => t.replace(/<book[\s\S]*?<\/book>/gu, '').split(/\n+/u).map((x) => x.trim()).filter(Boolean); const goneL = proseL(unitEK.text).filter((x) => !proseL(unitEL.text).includes(x));
      ok('CC47-Le THE END OF A QUOTED QUESTION WHOSE OPENING WAS HELD: on the same reply, with the row of CC47 L not set, two sentences alone go out no more -- each the few words left after a question mark, held with the opening that names their shaykh -- and no card of theirs is sent; every other sentence is the same, in its order',
        refsL === citedE && goneL.length === 2 && goneL.every((x) => x.split(/\s+/u).length <= 3) && proseL(unitEL.text).every((x, i, all) => proseL(unitEK.text).includes(x) && (i === 0 || proseL(unitEK.text).indexOf(all[i - 1]) <= proseL(unitEK.text).indexOf(x)))
        && unitEL.out.telemetry.heldDependentOnHeld === (unitEK.out.telemetry.heldDependentOnHeld || 0) + 2 && unitEL.out.telemetry.unitsReleased === unitEK.out.telemetry.unitsReleased - 2 && chipsOf(unitEL.text) === unitEL.out.telemetry.unitsReleased,
        ascii(JSON.stringify({ gone: goneL, held: [unitEK.out.telemetry.heldDependentOnHeld, unitEL.out.telemetry.heldDependentOnHeld], released: [unitEK.out.telemetry.unitsReleased, unitEL.out.telemetry.unitsReleased], chips: chipsOf(unitEL.text) })));
      // the record itself, through the adapter's own reader
      const FSVF = await esm('lib/fatwa-service.js');
      const ctxF = { resolvedTopic: recF.title, currentQuestion: recF.title };
      const elsewhere = { ...recF, source: { ...recF.source, url: 'https://example.invalid/fatwa/1', canonicalUrl: '' } };
      const [aF, bF, cF, dF] = [FSVF.__fatwaTest.normalizeRecord(elsewhere, ctxF), FSVF.__fatwaTest.normalizeRecord(elsewhere, ctxF, false, true), FSVF.__fatwaTest.normalizeRecord(recF, ctxF), FSVF.__fatwaTest.normalizeRecord(recF, ctxF, false, true)];
      const collF = String(recF.collection && recF.collection.name || '').replace(/\s+/gu, ' ').trim().slice(0, 180);
      ok('CC30-F1c THE HOST CHECK STAYS FOR A LINK: a record whose link fails it is refused where records with no link are not asked for, and kept WITHOUT that link where they are -- the link dropped, never the record -- with its collection\'s name beside it; a linked record is the same record either way and carries no new field',
        aF === null && !!bF && bF.url === '' && !JSON.stringify(bF).includes('example.invalid') && collF.length > 0 && bF.collectionName === collF && !!cF && JSON.stringify(cF) === JSON.stringify(dF) && !('collectionName' in cF) && cF.url.includes(hostF),
        ascii(JSON.stringify({ a: aF === null, b: !!bF && bF.url, coll: !!bF && bF.collectionName === collF, same: !!cF && JSON.stringify(cF) === JSON.stringify(dF) })));
      // the free-brain path (the path of a young or a teen reader's turn, and of any turn the before-writing path does not take) asks as before
      const toolF = async (more) => { const table = TOOLS.createEvidenceTable(); const ctx = { band: more.band, fetchImpl: storeOf(COLL_F), degraded: [], spend: [], failures: {}, table, ...(more.ctx || {}) };
        const out = await withF1(null, () => TOOLS.runTool('search_fatawa', { query: askedF.find((q) => q) || qF }, ctx)); return (out.added || []).filter((r) => r && r.kind === 'fatwa'); };
      const teenF = await toolF({ band: 'teen' }); const loopF = await toolF({ band: 'adult' }); const bw2F = await toolF({ band: 'adult', ctx: { noLinkFatwas: true } });
      const hasF = (rows) => rows.some((r) => String(r.recordId || '').endsWith(':' + idF) && !r.url);
      ok('CC30-F1d ONLY THE BEFORE-WRITING GATHER ASKS FOR A RECORD WITH NO LINK: the fatwa tool asked as the free-brain loop asks it -- a teen reader\'s turn, an adult\'s turn that path does not take -- refuses the record as before; asked as that gather asks it, the record comes, with its collection\'s name and no link',
        teenF.length > 0 && !hasF(teenF) && !hasF(loopF) && JSON.stringify(teenF.map((r) => r.recordId)) === JSON.stringify(loopF.map((r) => r.recordId)) && hasF(bw2F) && bw2F.some((r) => r.collectionName === COLL_F),
        ascii(JSON.stringify({ asked: askedF.length, teen: teenF.length, teenHas: hasF(teenF), loopHas: hasF(loopF), bw2: bw2F.length, bw2Has: hasF(bw2F) })));
    }
    // ---------------------------------------------------------------- CC30 F2 (2026-12-21): THE FATWA STORE ASKED ANY WORD, BEST FIRST
    // MEASURED (CC29 E2; CC30 F2 through the gather on Q): the store's search wants every word it is sent, so 17 of 32 questions died on one word
    // and 57 of 258 searches came back empty; one index of the whole store asked any word, best first (the rank service), brought the very-case
    // fatwa to the judge for 16 of 32 (9 today) with no empty search. The rank service answers uids, best first; the records come from the store's
    // own route for named records and pass every check a searched record passes. A ranked search that cannot be asked is followed, in the same
    // turn, by TODAY'S REQUEST, and for five minutes the gather asks today's way at once. The switch: lib/cures.js CC30_F2_ANY_WORD (unset: on).
    // The rank service and the store's named records stand in below from the store's own recorded replies (every record they hold, by uid).
    {
      const FSV2 = await esm('lib/fatwa-service.js');
      const FC2 = await esm('lib/fatwa-contract.js');
      const [, q2, title2, host2, id2] = cases[0];
      // (CC30 F3: these rows are F2's, with today's cut -- each search's four, the turn's six, a part's two; F3's own rows follow this block)
      const keepF3of2 = process.env.CC30_F3_RANK_THEN_CUT; process.env.CC30_F3_RANK_THEN_CUT = 'off';
      // (CC49 A: and they count the requests of the general search: the eleven searches of the senior scholars beside it are off here -- rows CC49-Aa to Ag, speed-bw2)
      const keepA49 = process.env.CC49_A_EACH; process.env.CC49_A_EACH = 'off';
      const RANK2 = new URL(FSV2.FATWA_RANK_BASE).host;
      const pool2 = new Map();
      for (const e of Object.values(STORE)) { let j = null; try { j = JSON.parse(e.body); } catch { continue; } for (const r of (j && j.results) || []) if (r && r.uid) pool2.set(String(r.uid), r); }
      const json2 = (u, status, body) => ({ ok: status === 200, status, url: String(u), redirected: false, headers: { get: (h) => (String(h).toLowerCase() === 'content-type' ? 'application/json; charset=utf-8' : null) }, text: async () => body, json: async () => JSON.parse(body) });
      // (each request is written down: the rank's words and phrases, the named records asked, a search's words)
      const rankStore = ({ order = [], status = 200, build = FC2.FATWA_EXPECTED_TOTAL, log = [] } = {}) => async (u, init) => {
        const url = new URL(String(u));
        if (url.host === RANK2) {
          const asked = askedA(url, init); // (CC31 A)
          log.push('rank q=' + asked('q') + ' also=' + (asked('also') || ''));
          if (status !== 200) return json2(u, status, '{"ok":false}');
          return json2(u, 200, JSON.stringify({ ok: true, schemaVersion: 'fatwa-rank-1', build: { records: build, indexSha256: 'x' }, query: {}, results: order.map((uid, k) => ({ uid, score: 99 - k })) }));
        }
        if (url.pathname === '/api/v1/fatwas/browse' && url.searchParams.get('uids')) {
          log.push('records ' + url.searchParams.get('uids'));
          const results = url.searchParams.get('uids').split(',').map((uid) => pool2.get(uid));
          return results.every(Boolean) ? json2(u, 200, JSON.stringify({ ok: true, schemaVersion: FC2.FATWA_SCHEMA, results })) : json2(u, 404, '{"ok":false}');
        }
        if (url.pathname === '/api/v1/fatwas/search') log.push('search q=' + url.searchParams.get('q'));
        return replay(u);
      };
      const withF2 = async (word, fn) => { const keep = process.env.CC30_F2_ANY_WORD; if (word === null) delete process.env.CC30_F2_ANY_WORD; else process.env.CC30_F2_ANY_WORD = word;
        try { return await fn(); } finally { if (keep === undefined) delete process.env.CC30_F2_ANY_WORD; else process.env.CC30_F2_ANY_WORD = keep; } };
      const open2 = () => FSV2.__fatwaTest.openRank();
      const fatwaRows2 = (listing) => [...String(listing).matchAll(/^\[\d+\] fatwa: (.*)$/gmu)].map((m) => m[1].trim());
      const rec2 = storeRecord(host2, id2);
      const uid2 = rec2 ? String(rec2.uid) : '';
      // the order the rank service gives: records of the store the topic test admits for this question, the case's own third, the rest reversed
      const admitted2 = [...pool2.values()].filter((r) => String(r.uid) !== uid2 && !!FSV2.__fatwaTest.normalizeRecord(r, { resolvedTopic: q2, currentQuestion: q2 }, false, true)).map((r) => String(r.uid)).reverse();
      const order2 = [...admitted2.slice(0, 2), uid2, ...admitted2.slice(2, 5)];
      const titleOf2 = (uid) => String(pool2.get(uid).title).replace(/\s+/gu, ' ').trim();
      const log2 = []; open2();
      const on2 = await withF2(null, () => turn(q2, title2, null, BW2, rankStore({ order: order2, log: log2 })));
      const shown2 = fatwaRows2(on2.listing);
      const t2 = on2.out.telemetry;
      ok('CC30-F2a THE STORE IS ASKED THE QUESTION WHOLE, ANY WORD, AND ITS RECORDS COME BEST FIRST: one ranked request carries the reader\'s question whole (no word chosen by its place, no title form, no part cut by the patterns), its records are asked of the store by name in the rank\'s order and nothing is searched; the judge is shown them in that order (not re-sorted), and the case\'s own record opens the reply letter for letter as a searched one does',
        !!rec2 && admitted2.length >= 5 && log2.filter((l) => l.startsWith('rank ')).length === 1 && log2[0] === 'rank q=' + q2.replace(/\s+/gu, ' ').trim() + ' also='
        && log2.includes('records ' + order2.join(',')) && !log2.some((l) => l.startsWith('search '))
        && JSON.stringify(shown2) === JSON.stringify(order2.slice(0, 4).map(titleOf2)) && shows(on2.text, rec2) && t2.directFatwa === true
        && t2.fatwaRankAsked === 1 && t2.fatwaRankFellBack === 0 && t2.fatwaRankClosed === 0,
        ascii(JSON.stringify({ rec: !!rec2, admitted: admitted2.length, log: log2.map((l) => l.slice(0, 12)), shown: shown2.length, same: JSON.stringify(shown2) === JSON.stringify(order2.slice(0, 4).map(titleOf2)), direct: t2.directFatwa, asked: t2.fatwaRankAsked })));
      // the switch off, and a rank service that fails: TODAY'S REQUEST, in the same turn, every byte the judge and the reader get the same
      const logOff = []; open2();
      const off2 = await withF2('off', () => turn(q2, title2, null, BW2, rankStore({ order: order2, log: logOff })));
      const logDown = []; open2();
      const down2 = await withF2(null, () => turn(q2, title2, null, BW2, rankStore({ order: order2, status: 503, log: logDown })));
      const logShut = [];
      const shut2 = await withF2(null, () => turn(q2, title2, null, BW2, rankStore({ order: order2, log: logShut }))); // (within the five minutes)
      // (and a ranked search asked of the tool inside them -- a gather that began before the door closed -- sends nothing, brings nothing, and is
      // counted as asked today's way at once, not as asked)
      const shutCounts = { asked: 0, fellBack: 0, closed: 0, ms: 0 }; const shutLog = [];
      const shutTool = await withF2(null, () => TOOLS.runTool('search_fatawa', { query: q2 }, { band: 'adult', table: TOOLS.createEvidenceTable(), degraded: [], spend: [], failures: {}, rankFatwas: true, rankCounts: shutCounts, fetchImpl: rankStore({ order: order2, log: shutLog }) }));
      const logOther = []; open2();
      const other2 = await withF2(null, () => turn(q2, title2, null, BW2, rankStore({ order: order2, build: FC2.FATWA_EXPECTED_TOTAL - 1, log: logOther })));
      const searchesOf = (log) => log.filter((l) => l.startsWith('search '));
      const same2 = (a, b) => a.listing === b.listing && a.text === b.text;
      ok('CC30-F2b A RANKED SEARCH THAT CANNOT BE ASKED IS FOLLOWED BY TODAY\'S REQUEST IN THE SAME TURN: with the switch off nothing is ranked; a rank service that fails (503), or that answers an index of another count of records than the store the app pins, leaves the turn the turn of the switch off -- the same searches in the same order, the same judge\'s listing, the same reply -- counted; and for the next five minutes the gather asks today\'s way at once, counted, the rank service not asked',
        !logOff.some((l) => l.startsWith('rank ')) && searchesOf(logOff).length >= 2 && !logOff.some((l) => l.startsWith('records '))
        && logDown.filter((l) => l.startsWith('rank ')).length === 1 && JSON.stringify(searchesOf(logDown)) === JSON.stringify(searchesOf(logOff)) && same2(down2, off2)
        && down2.out.telemetry.fatwaRankFellBack === 1 && off2.out.telemetry.fatwaRankAsked === 0 && off2.out.telemetry.fatwaRankClosed === 0
        && !logShut.some((l) => l.startsWith('rank ')) && JSON.stringify(searchesOf(logShut)) === JSON.stringify(searchesOf(logOff)) && same2(shut2, off2) && shut2.out.telemetry.fatwaRankClosed >= 1 && shut2.out.telemetry.fatwaRankAsked === 0
        && shutTool.rank === 'closed' && (shutTool.added || []).length === 0 && shutLog.length === 0 && shutCounts.asked === 0 && shutCounts.closed === 1
        && logOther.filter((l) => l.startsWith('rank ')).length === 1 && JSON.stringify(searchesOf(logOther)) === JSON.stringify(searchesOf(logOff)) && same2(other2, off2) && other2.out.telemetry.fatwaRankFellBack === 1,
        ascii(JSON.stringify({ off: logOff.length, down: [logDown.length, down2.out.telemetry.fatwaRankFellBack, same2(down2, off2)], shut: [logShut.length, shut2.out.telemetry.fatwaRankClosed, same2(shut2, off2)], other: [other2.out.telemetry.fatwaRankFellBack, same2(other2, off2)] })));
      // a question the rank service refuses for its words (400) falls back too, and closes nothing: the next turn is ranked again
      const log400 = []; open2();
      const r400 = await withF2(null, () => turn(q2, title2, null, BW2, rankStore({ order: order2, status: 400, log: log400 })));
      const logAfter = [];
      const after400 = await withF2(null, () => turn(q2, title2, null, BW2, rankStore({ order: order2, log: logAfter })));
      ok('CC30-F2c A QUESTION THE RANK SERVICE REFUSES FOR ITS WORDS (400) IS ASKED TODAY\'S WAY AND CLOSES NOTHING: that turn is the turn of the switch off, and the next is ranked again',
        same2(r400, off2) && r400.out.telemetry.fatwaRankFellBack === 1 && logAfter.filter((l) => l.startsWith('rank ')).length === 1 && after400.out.telemetry.fatwaRankClosed === 0 && after400.listing === on2.listing,
        ascii(JSON.stringify({ r400: same2(r400, off2), after: logAfter.length, closed: after400.out.telemetry.fatwaRankClosed })));
      // a part of a reading, and the phrases a part was filed under: its own sentence whole; the phrases beside it, in one search
      const empty2 = { report: Object.fromEntries(BW2.BW2_SOURCES.map((name) => [name, { ms: 0, hits: 0, timedOut: false }])), results: Object.fromEntries(BW2.BW2_SOURCES.map((name) => [name, []])) };
      const words2 = q2.split(/\s+/u).filter((w) => /^\p{L}+$/u.test(w));
      const PH2 = [words2.slice(0, 2), words2.slice(2, 4), words2.slice(4, 6)].map((w) => w.join(' ')); // (three phrases of the question's own words)
      const partGather = (parts, store) => BW2.gatherBw2({ question: q2, budgetMs: 5000, plan: { parts, chapter: null, single: null }, reuse: empty2,
        deps: { runTool: (name, input, ctx) => (name === 'search_fatawa' ? TOOLS.runTool(name, input, { ...ctx, fetchImpl: store }) : Promise.resolve({ text: '', added: [], calls: 0 })), searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true } });
      const FQ2 = 'fatwaQuery-of-today';
      const logP = []; open2();
      const gP = await withF2(null, () => partGather([{ text: q2, title: '', query: '', fatwaQuery: FQ2 }], rankStore({ order: order2, log: logP })));
      const logPd = []; open2();
      await withF2(null, () => partGather([{ text: q2, title: '', query: '', fatwaQuery: FQ2 }], rankStore({ order: order2, status: 503, log: logPd })));
      const logF = []; open2();
      const gF = await withF2(null, () => partGather([{ text: q2, title: '', query: '', fatwaQuery: '', phrases: PH2 }], rankStore({ order: order2, log: logF })));
      const logFd = []; open2();
      const gFd = await withF2(null, () => partGather([{ text: q2, title: '', query: '', fatwaQuery: '', phrases: PH2 }], rankStore({ order: order2, status: 503, log: logFd })));
      const idsOf = (g) => (g && g.parts && g.parts[0] ? g.parts[0].rows : []).map((r) => String(r.recordId || '').replace(/^fatwa:/u, ''));
      ok('CC30-F2d A PART ASKS THE STORE ITS OWN SENTENCE WHOLE, AND ITS PHRASES GO BESIDE IT IN ONE SEARCH: the rank service is asked the part\'s sentence (not today\'s query of it) and, for the phrases it was filed under, the sentence with the phrases beside it once; their rows come in the rank\'s order and each phrase is answered; where the ranked search cannot be asked, the part\'s query of today is searched, and each phrase alone, as today',
        words2.length >= 6 && JSON.stringify(logP.filter((l) => l.startsWith('rank '))) === JSON.stringify(['rank q=' + q2.replace(/\s+/gu, ' ').trim() + ' also=']) && !logP.some((l) => l.startsWith('search '))
        && JSON.stringify(idsOf(gP)) === JSON.stringify(order2.slice(0, Math.min(4, BW2.BW2_CAPS.part)))
        && JSON.stringify(searchesOf(logPd)) === JSON.stringify(['search q=' + FQ2])
        && JSON.stringify(logF.filter((l) => l.startsWith('rank '))) === JSON.stringify(['rank q=' + q2.replace(/\s+/gu, ' ').trim() + ' also=' + PH2.join('|')]) && !logF.some((l) => l.startsWith('search '))
        && JSON.stringify(idsOf(gF)) === JSON.stringify(order2.slice(0, 4)) && gF.phrases.asked === 3 && gF.phrases.late === 0 && gF.fatwaRank.asked === 1
        && JSON.stringify(searchesOf(logFd)) === JSON.stringify(PH2.map((p) => 'search q=' + p)) && gFd.fatwaRank.fellBack === 1,
        ascii(JSON.stringify({ p: logP.length, pIds: idsOf(gP).length, pd: searchesOf(logPd).length, f: logF.length, fIds: idsOf(gF).length, asked: gF.phrases.asked, fd: searchesOf(logFd).length })));
      // only the before-writing gather asks the rank service; and it is sent the question whole up to the service's own cap, not today's
      const toolRank = async (ctxMore, query) => { const log = []; open2(); const table = TOOLS.createEvidenceTable();
        await TOOLS.runTool('search_fatawa', { query }, { band: 'adult', table, degraded: [], spend: [], failures: {}, fetchImpl: rankStore({ order: order2, log }), ...ctxMore }); return log; };
      const loopLog = await withF2(null, () => toolRank({}, q2));
      const teenLog = await withF2(null, () => toolRank({ band: 'teen' }, q2));
      let long2 = q2; while (long2.length < 330) long2 += ' ' + q2;
      const longLog = await withF2(null, () => toolRank({ rankFatwas: true, rankCounts: { asked: 0, fellBack: 0, closed: 0, ms: 0 } }, long2));
      const longSent = (longLog.find((l) => l.startsWith('rank q=')) || '').replace(/^rank q=/u, '').replace(/ also=$/u, '');
      const longWant = long2.replace(/\s+/gu, ' ').trim().slice(0, FSV2.FATWA_RANK_QUERY_CHARS);
      ok('CC30-F2e ONLY THE BEFORE-WRITING GATHER ASKS THE RANK SERVICE, AND IT SENDS THE QUESTION WHOLE: the fatwa tool asked as the free-brain loop asks it (an adult\'s turn the before-writing path does not take, a teen reader\'s turn) searches the store today\'s way and sends nothing to the rank service; asked by the gather, a question longer than today\'s cut of 240 characters goes to the rank service whole, up to its own cap',
        !loopLog.some((l) => l.startsWith('rank ')) && loopLog.some((l) => l.startsWith('search ')) && !teenLog.some((l) => l.startsWith('rank ')) && teenLog.some((l) => l.startsWith('search '))
        && long2.replace(/\s+/gu, ' ').trim().length > 240 && longSent.length > 240 && longSent === longWant,
        ascii(JSON.stringify({ loop: loopLog.map((l) => l.slice(0, 6)), teen: teenLog.map((l) => l.slice(0, 6)), long: longSent.length, want: longWant.length })));
      // the store's own check failing beside a rank service that fails: the turn of today asks its searches all the same (and finds nothing the
      // check has not passed), so the ranked search that failed is followed by them -- the word of how it was asked rides on the failure
      const checkDown = (inner) => async (u, init) => { const url = new URL(String(u)); if (/\/api\/v1\/(health|scholars)$/u.test(url.pathname)) return json2(u, 503, '{"ok":false}');
        if (url.host === RANK2) await new Promise((r) => setTimeout(r, 40)); return inner(u, init); };
      open2(); FSV2.__fatwaTest.forgetCheck();
      let errC = null;
      try { await FSV2.__fatwaTest.searchFatwasWithVerification({ resolvedTopic: q2, currentQuestion: q2 }, { rank: true, fetchImpl: checkDown(rankStore({ order: order2, status: 503 })) }); } catch (error) { errC = error; }
      const logC = []; open2(); FSV2.__fatwaTest.forgetCheck();
      const countsC = { asked: 0, fellBack: 0, closed: 0, ms: 0 };
      const outC = await withF2(null, () => TOOLS.runTool('search_fatawa', { query: q2 }, { band: 'adult', table: TOOLS.createEvidenceTable(), degraded: [], spend: [], failures: {}, rankFatwas: true, rankCounts: countsC, fetchImpl: checkDown(rankStore({ order: order2, status: 503, log: logC })) }));
      const logG = []; open2(); FSV2.__fatwaTest.forgetCheck();
      const gG = await withF2(null, () => BW2.gatherBw2({ question: q2, budgetMs: 5000, deps: { runTool: (name, input, ctx) => (name === 'search_fatawa' ? TOOLS.runTool(name, input, { ...ctx, fetchImpl: checkDown(rankStore({ order: order2, status: 503, log: logG })) }) : Promise.resolve({ text: '', added: [], calls: 0 })),
        searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, scholarBooksOf: async () => null } }));
      open2(); FSV2.__fatwaTest.forgetCheck();
      ok('CC30-F2f A FAILED CHECK OF THE STORE DOES NOT HIDE A RANKED SEARCH THAT COULD NOT BE ASKED: where the store\'s own check fails and the rank service fails too, the failure says how the search was asked (fell back), the fatwa tool says it and counts it, and the gather asks today\'s searches after it as the turn of today asks them',
        !!errC && !!errC.fatwaRank && errC.fatwaRank.outcome === 'fell_back' && outC.rank === 'fell_back' && countsC.asked === 1 && countsC.fellBack === 1 && logC.filter((l) => l.startsWith('rank ')).length === 1
        && searchesOf(logG).length >= 1 && gG.fatwaRank.fellBack >= 1,
        ascii(JSON.stringify({ err: !!errC && (errC.fatwaRank || null), tool: outC.rank || null, counts: countsC, gather: [searchesOf(logG).length, gG.fatwaRank] })));
      open2();
      if (keepF3of2 === undefined) delete process.env.CC30_F3_RANK_THEN_CUT; else process.env.CC30_F3_RANK_THEN_CUT = keepF3of2;
      if (keepA49 === undefined) delete process.env.CC49_A_EACH; else process.env.CC49_A_EACH = keepA49;
    }

    // ---------------------------------------------------------------- CC30 F3 (2026-12-21): CUT AFTER RANKING
    // MEASURED (CC29 C; CC30 F2 on Q): each search of the store was cut before anything was weighed against the turn -- 4 kept a search, 6 in all,
    // two a part and two a phrase, a record refused unless 2 of the first 5 topic terms stood in its title or question -- and the very-case
    // fatwa came back and was cut for 6 questions of 32. Every fatwa the turn's searches bring is now kept, ranked once (reciprocal rank over the
    // lists that brought it), and cut to what the judge's request can hold (lib/before-writing-v2.js BW2_F3_*: 18,000 characters of windows and
    // 35 rows, measured on the judge's live calls; never fewer than 6 fatwas). The switch: lib/cures.js CC30_F3_RANK_THEN_CUT (unset: on).
    {
      const FSV3 = await esm('lib/fatwa-service.js');
      const FC3 = await esm('lib/fatwa-contract.js');
      const [, q3, title3, host3, id3] = cases[0];
      const RANK3 = new URL(FSV3.FATWA_RANK_BASE).host;
      const pool3 = new Map();
      for (const e of Object.values(STORE)) { let j = null; try { j = JSON.parse(e.body); } catch { continue; } for (const r of (j && j.results) || []) if (r && r.uid) pool3.set(String(r.uid), r); }
      const json3 = (u, status, body) => ({ ok: status === 200, status, url: String(u), redirected: false, headers: { get: (h) => (String(h).toLowerCase() === 'content-type' ? 'application/json; charset=utf-8' : null) }, text: async () => body, json: async () => JSON.parse(body) });
      const rankStore3 = (order, log = []) => async (u) => {
        const url = new URL(String(u));
        if (url.host === RANK3) { log.push('rank'); return json3(u, 200, JSON.stringify({ ok: true, schemaVersion: 'fatwa-rank-1', build: { records: FC3.FATWA_EXPECTED_TOTAL, indexSha256: 'x' }, query: {}, results: order.map((uid, k) => ({ uid, score: 99 - k })) })); }
        if (url.pathname === '/api/v1/fatwas/browse' && url.searchParams.get('uids')) { log.push('records'); return json3(u, 200, JSON.stringify({ ok: true, schemaVersion: FC3.FATWA_SCHEMA, results: url.searchParams.get('uids').split(',').map((uid) => pool3.get(uid)) })); }
        if (url.pathname === '/api/v1/fatwas/search') log.push('search');
        return replay(u);
      };
      const withF3 = async (word, fn) => { const keep = process.env.CC30_F3_RANK_THEN_CUT; if (word === null) delete process.env.CC30_F3_RANK_THEN_CUT; else process.env.CC30_F3_RANK_THEN_CUT = word;
        try { return await fn(); } finally { if (keep === undefined) delete process.env.CC30_F3_RANK_THEN_CUT; else process.env.CC30_F3_RANK_THEN_CUT = keep; } };
      // one ranking: a record two lists both put high stands above one that one list put first; a record no list holds stands after them; the other
      // rows keep their places after the fatwas
      const fr = (id, text = 'x') => ({ kind: 'fatwa', recordId: 'fatwa:t:' + id, title: 't' + id, text, passage: text, url: 'https://binbaz.org.sa/fatwas/' + id });
      const lib = (id) => ({ kind: 'lib_book', title: 'b' + id, bookTitle: 'b' + id, text: 'y', passage: 'y', url: 'https://lib.example/' + id });
      const poolOf = (lists) => { const seen = new Map(); lists.forEach((l, n) => l.forEach((id, at) => { const k = 'fatwa:t:' + id; const w = seen.get(k) || []; w.push([n + 1, at + 1]); seen.set(k, w); })); return { lists: lists.length, seen }; };
      const unit = BW2.bw2FatwaCut([fr('A'), lib(1), fr('B'), fr('C'), lib(2), fr('D'), fr('E')], [poolOf([['A', 'B', 'C'], ['B', 'D']])], { question: q3 });
      // (two records each first in a list of its own score alike: the one that stood first among the turn's rows stays first)
      const tie = BW2.bw2FatwaCut([fr('P'), fr('Q'), fr('R')], [poolOf([['Q', 'R'], ['P']])], { question: q3 });
      ok('CC30-F3a THE TURN\'S FATWAS ARE RANKED ONCE: each record by the places it holds in every list that brought it (a record two searches both put high stands above the one a single search put first, then by its place), two that score alike in the order they stood, and after the ranked fatwas every other row in its place -- a fatwa no list holds among them, kept as today and not ranked',
        JSON.stringify(unit.rows.map((r) => r.title)) === JSON.stringify(['tB', 'tA', 'tD', 'tC', 'b1', 'b2', 'tE']) && unit.ranked === true && unit.pooled === 4 && unit.cut === 0
        && JSON.stringify(tie.rows.map((r) => r.title)) === JSON.stringify(['tP', 'tQ', 'tR']),
        JSON.stringify(unit.rows.map((r) => r.title)));
      // the cut: what the other rows leave of 18,000 characters of windows and 35 rows, best first, never fewer than 6
      const long = (n) => Array.from({ length: n }, () => q3).join(' ');
      const many = Array.from({ length: 30 }, (_, k) => fr('F' + k, long(12)));
      const manyPool = [poolOf([many.map((_, k) => 'F' + k)])];
      const someOthers = Array.from({ length: 9 }, (_, k) => ({ ...lib(k), text: long(12), passage: long(12) }));
      const UN3 = await esm('lib/bw2-units.js');
      const wOf = (r) => BW2.issueWindow(UN3.pinnedTextOf(r), BW2.issueTerms(q3)).length;
      const cutA = BW2.bw2FatwaCut([...many, ...someOthers], manyPool, { question: q3 });
      const keptA = cutA.rows.filter((r) => r.kind === 'fatwa');
      const nextA = many[keptA.length];
      const crowd = Array.from({ length: 40 }, (_, k) => ({ ...lib('c' + k), text: long(12), passage: long(12) }));
      const cutB = BW2.bw2FatwaCut([...many, ...crowd], manyPool, { question: q3 });
      // (short rows: the count of rows binds before the characters -- the fatwas fill what twenty other rows leave of the rows' measure)
      const shortF = Array.from({ length: 30 }, (_, k) => fr('S' + k, 'x'));
      const shortO = Array.from({ length: 20 }, (_, k) => ({ ...lib('s' + k), text: 'y', passage: 'y' }));
      const cutR = BW2.bw2FatwaCut([...shortF, ...shortO], [poolOf([shortF.map((_, k) => 'S' + k)])], { question: q3 });
      ok('CC30-F3b THE CUT IS WHAT THE JUDGE\'S REQUEST CAN HOLD: the fatwas, best first, fill what the turn\'s other rows leave of ' + BW2.BW2_F3_JUDGE_CHARS + ' characters of windows and ' + BW2.BW2_F3_JUDGE_ROWS + ' rows (the next one would not fit), in their ranked order; where the other rows leave nothing, the ' + BW2.BW2_F3_FATWA_FLOOR + ' best stand all the same',
        keptA.length > BW2.BW2_F3_FATWA_FLOOR && keptA.length < many.length && JSON.stringify(keptA.map((r) => r.title)) === JSON.stringify(many.slice(0, keptA.length).map((r) => r.title))
        && cutA.chars <= BW2.BW2_F3_JUDGE_CHARS && keptA.length + someOthers.length <= BW2.BW2_F3_JUDGE_ROWS && !!nextA && cutA.cut === many.length - keptA.length
        && (cutA.chars + wOf(nextA) > BW2.BW2_F3_JUDGE_CHARS || keptA.length + someOthers.length + 1 > BW2.BW2_F3_JUDGE_ROWS)
        && cutA.chars === [...keptA, ...someOthers].reduce((n, r) => n + wOf(r), 0)
        && cutB.rows.filter((r) => r.kind === 'fatwa').length === BW2.BW2_F3_FATWA_FLOOR && cutB.rows.length === BW2.BW2_F3_FATWA_FLOOR + crowd.length
        && cutR.rows.filter((r) => r.kind === 'fatwa').length === BW2.BW2_F3_JUDGE_ROWS - shortO.length && cutR.chars < BW2.BW2_F3_JUDGE_CHARS,
        ascii(JSON.stringify({ keptA: keptA.length, chars: cutA.chars, cutA: cutA.cut, keptB: cutB.rows.filter((r) => r.kind === 'fatwa').length, keptR: cutR.rows.filter((r) => r.kind === 'fatwa').length })));
      // the gather keeps every fatwa a search brought, and says where each stood; the switch off keeps four a search and six in all, as before
      // (the rank's order: the record of the case third, and no other record of its title -- the one the judge marks first opens the answer)
      const rec3 = storeRecord(host3, id3);
      const uid3 = rec3 ? String(rec3.uid) : '';
      const sameTitle3 = (uid) => String(pool3.get(uid).title).replace(/\s+/gu, ' ').trim() === String(title3).replace(/\s+/gu, ' ').trim();
      const others3 = [...pool3.keys()].filter((uid) => uid !== uid3 && !sameTitle3(uid));
      const order12 = [...others3.slice(0, 2), uid3, ...others3.slice(2, 11)];
      const gatherF3 = (word) => withF3(word, () => BW2.gatherBw2({ question: q3, budgetMs: 5000, deps: { runTool: (name, input, ctx) => (name === 'search_fatawa' ? TOOLS.runTool(name, input, { ...ctx, fetchImpl: rankStore3(order12) }) : Promise.resolve({ text: '', added: [], calls: 0 })),
        searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, scholarBooksOf: async () => null } }));
      FSV3.__fatwaTest.openRank();
      const gOn = await gatherF3(null);
      FSV3.__fatwaTest.openRank();
      const gOff = await gatherF3('off');
      const idsG = (g) => g.results.fatwa.map((r) => String(r.recordId || '').replace(/^fatwa:/u, ''));
      // (a part of a reading: its own sentence ranked, all twelve of its rows kept where the turn cuts after ranking; two, as today, with the switch off)
      const empty3 = { report: Object.fromEntries(BW2.BW2_SOURCES.map((name) => [name, { ms: 0, hits: 0, timedOut: false }])), results: Object.fromEntries(BW2.BW2_SOURCES.map((name) => [name, []])) };
      const partF3 = (word) => withF3(word, () => BW2.gatherBw2({ question: q3, budgetMs: 5000, plan: { parts: [{ text: q3, title: '', query: '', fatwaQuery: 'fatwaQuery-of-today' }], chapter: null, single: null }, reuse: empty3,
        deps: { runTool: (name, input, ctx) => (name === 'search_fatawa' ? TOOLS.runTool(name, input, { ...ctx, fetchImpl: rankStore3(order12) }) : Promise.resolve({ text: '', added: [], calls: 0 })), searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true } }));
      FSV3.__fatwaTest.openRank();
      const pOn = await partF3(null);
      FSV3.__fatwaTest.openRank();
      const pOff = await partF3('off');
      const partIds = (g) => (g && g.parts && g.parts[0] ? g.parts[0].rows : []).map((r) => String(r.recordId || '').replace(/^fatwa:/u, ''));
      const poolG = gOn.fatwaPools && gOn.fatwaPools[0];
      ok('CC30-F3c THE GATHER KEEPS EVERY FATWA ITS SEARCHES BRING, AND SAYS WHERE EACH STOOD: the ranked search\'s twelve records all reach the turn in the rank\'s order -- none refused for its words, no keep of four, no cap of six -- each written in the gather\'s pool with its list and its place; a part keeps all its search brought, not two; with the switch off, four a search and two a part, as before',
        JSON.stringify(idsG(gOn)) === JSON.stringify(order12) && !!poolG && poolG.lists === 1 && order12.every((uid, k) => JSON.stringify(poolG.seen.get('fatwa:' + uid)) === JSON.stringify([[1, k + 1]]))
        && idsG(gOff).length <= 4 && (gOff.fatwaPools || []).length === 0 && idsG(gOff).every((uid) => order12.includes(uid))
        && JSON.stringify(partIds(pOn)) === JSON.stringify(order12) && JSON.stringify(partIds(pOff)) === JSON.stringify(order12.slice(0, BW2.BW2_CAPS.part)),
        ascii(JSON.stringify({ on: idsG(gOn).length, off: idsG(gOff).length, lists: poolG && poolG.lists, partOn: partIds(pOn).length, partOff: partIds(pOff).length })));
      // (a part's phrases: where the turn cuts after ranking, each keeps all its search brought -- the one ranked search of the part's sentence and its
      // phrases, or each phrase's own search; two a phrase with the switch off, as before)
      const phRows = (tag) => [1, 2, 3].map((k) => ({ kind: 'fatwa', recordId: 'fatwa:t:' + tag + k, title: 't' + tag + k, url: 'https://binbaz.org.sa/fatwas/' + (tag === 'phone' ? 70 : 80) + k, text: 'x', passage: 'x' }));
      const phraseF3 = (word, ranked) => withF3(word, () => BW2.gatherBw2({ question: q3, budgetMs: 5000, rankFatwas: ranked, partForm: 'phrase', reuse: empty3,
        plan: { parts: [{ text: q3, title: '', query: '', fatwaQuery: '', phrases: ['ph one', 'ph two'] }], chapter: null, single: null },
        deps: { runTool: (name, input, ctx) => (name !== 'search_fatawa' ? Promise.resolve({ text: '', added: [], calls: 0 })
          : (ranked ? TOOLS.runTool(name, input, { ...ctx, fetchImpl: rankStore3(order12) }) : Promise.resolve({ text: '', added: phRows(String(input.query).replace(/\s+/gu, '')).map((row) => ctx.table.add(row)), calls: 1 }))),
        searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true } }));
      const phIds = (g) => [...new Set((g && g.parts && g.parts[0] ? g.parts[0].rows : []).map((r) => String(r.recordId || '')))];
      const ph = {};
      for (const [k, word, ranked] of [['rOn', null, true], ['rOff', 'off', true], ['tOn', null, false], ['tOff', 'off', false]]) { FSV3.__fatwaTest.openRank(); ph[k] = phIds(await phraseF3(word, ranked)); }
      ok('CC30-F3e A PART\'S PHRASES KEEP ALL THEIR SEARCHES BROUGHT: the ranked search of the part\'s sentence and its phrases gives all twelve, each phrase\'s own search all three; with the switch off two a phrase, as before',
        ph.rOn.length === 12 && JSON.stringify(ph.rOff) === JSON.stringify(order12.slice(0, 4).map((uid) => 'fatwa:' + uid)) && ph.tOn.length === 6 && ph.tOff.length === 4,
        JSON.stringify({ rOn: ph.rOn.length, rOff: ph.rOff.length, tOn: ph.tOn.length, tOff: ph.tOff.length }));
      // through the turn: the judge is shown the fatwas ranked and cut, and the [bw2] line counts them; the switch off is the turn of before
      FSV3.__fatwaTest.openRank();
      const tOn = await withF3(null, () => turn(q3, title3, null, BW2, rankStore3(order12)));
      FSV3.__fatwaTest.openRank();
      const tOff = await withF3('off', () => turn(q3, title3, null, BW2, rankStore3(order12)));
      const shownT = (t) => [...String(t.listing).matchAll(/^\[\d+\] fatwa: (.*)$/gmu)].map((m) => m[1].trim());
      const titleOf3 = (uid) => String(pool3.get(uid).title).replace(/\s+/gu, ' ').trim();
      ok('CC30-F3d THE JUDGE IS SHOWN THE TURN\'S FATWAS RANKED ONCE AND CUT: through the turn, more than the six of before when the request can hold them, in the ranked order, and the [bw2] line counts what was gathered and what the cut left out; with the switch off, the fewer of before; the fatwa the judge marks first still opens the answer, letter for letter, with its own page card',
        shownT(tOn).length > BW2.BW2_F3_FATWA_FLOOR && JSON.stringify(shownT(tOn)) === JSON.stringify(order12.slice(0, shownT(tOn).length).map(titleOf3))
        && tOn.out.telemetry.fatwaPooled === 12 && tOn.out.telemetry.fatwaCut === 12 - shownT(tOn).length
        && shownT(tOff).length < shownT(tOn).length && tOff.out.telemetry.fatwaPooled === 0 && tOff.out.telemetry.fatwaCut === 0
        && !!rec3 && shows(tOn.text, rec3) && tOn.text.includes('https://' + host3 + '/fatwas/' + id3) && tOn.out.telemetry.directFatwa === true,
        ascii(JSON.stringify({ on: shownT(tOn).length, off: shownT(tOff).length, pooled: tOn.out.telemetry.fatwaPooled, cut: tOn.out.telemetry.fatwaCut, rec: !!rec3, direct: tOn.out.telemetry.directFatwa, card: tOn.text.includes('https://' + host3 + '/fatwas/' + id3) })));
      FSV3.__fatwaTest.openRank();

      // ---------------------------------------------------------------- CC34 C (2026-12-24): EVERY PART OF THE TURN HAS ITS OWN SEATS BEFORE THE JUDGE
      // MEASURED (LIVE19 message 1; CC34 C0 on 55b1adc4, the real index): a message of two questions (three parts: the cut left the first question in two
      // pieces). One sum over every list of the turn put the first question's records in up to five lists and the second question's in two; the turn's
      // other rows left room for the floor of six alone, all six were the first question's, and the server wrote that no text was found on the second.
      // These rows hold the CUT: handed the turn's lists with the part each served (`sides`) and a count of parts of two or more, the fatwas take the
      // request by turns across the sides and each part has a floor of its own. The turn's side of it is in the speed-bw2 guard (rows CC34-Cf to Cl).
      {
        const fid = (id) => 'fatwa:t:' + id;
        const same3 = (a, b) => JSON.stringify(a) === JSON.stringify(b);
        const sidesOf = (spec) => spec.map(([part, ids, near]) => ({ part, near: near === true, ids: ids.map(fid) }));
        const titles = (cut) => cut.rows.filter((r) => r.kind === 'fatwa').map((r) => r.title.slice(1));
        const crowd34 = Array.from({ length: 40 }, (_, k) => ({ ...lib('k' + k), text: long(12), passage: long(12) })); // (the turn's other rows: they leave the fatwas no room but the floor)
        const A = ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8']; const B = ['B1', 'B2', 'B3', 'B4', 'B5'];
        // (the first part's records stand in three lists -- the message whole, its own words, its completed question -- the second part's in two)
        const causeRows = [...A.map((id) => fr(id)), ...B.map((id) => fr(id)), ...crowd34];
        const causePool = [poolOf([A, A, A, B, B])];
        const causeSides = sidesOf([[-1, A], [0, A], [0, A], [1, B], [1, B]]);
        const before = BW2.bw2FatwaCut(causeRows, causePool, { question: q3 });
        const after = BW2.bw2FatwaCut(causeRows, causePool, { question: q3, sides: causeSides, parts: 2 });
        ok('CC34-Ca [control: no side handed in -- the cut of before] THE CAUSE AT THE CUT, AND THE CURE: two parts, the first part\'s eight records in three lists and the second part\'s five in two, the turn\'s other rows leaving room for the floor alone -- the one sum keeps the six best of the FIRST part and none of the second; handed the lists with the part each served, the same six seats hold the three best of each part, by turns in the reader\'s order of the parts, and as many fatwas are pooled and cut as before',
          same3(titles(before), ['A1', 'A2', 'A3', 'A4', 'A5', 'A6']) && same3(titles(after), ['A1', 'B1', 'A2', 'B2', 'A3', 'B3'])
          && before.pooled === 13 && after.pooled === 13 && before.cut === 7 && after.cut === 7 && after.ranked === true
          && same3(after.rows.filter((r) => r.kind !== 'fatwa').map((r) => r.title), before.rows.filter((r) => r.kind !== 'fatwa').map((r) => r.title)),
          ascii(JSON.stringify([titles(before), titles(after), before.cut, after.cut])));
        // by turns across the sides where the request holds them all: the parts in the reader's order, then the whole; a record of two sides at its
        // earlier turn; a record the pool holds that stands in no side list after the sides, in the order of the one sum
        const turnRows = ['A1', 'A2', 'A3', 'A4', 'B1', 'B2', 'B3', 'W1', 'W2', 'X1', 'X2'].map((id) => fr(id));
        const turnPool = [poolOf([['A1', 'A2', 'A3', 'A4'], ['B1', 'B2', 'B3', 'A2'], ['W1', 'A1', 'W2'], ['X2', 'X1'], ['X1']])];
        const turnSides = sidesOf([[0, ['A1', 'A2', 'A3', 'A4']], [1, ['B1', 'B2', 'B3', 'A2']], [-1, ['W1', 'A1', 'W2']]]);
        const turns = BW2.bw2FatwaCut(turnRows, turnPool, { question: q3, sides: turnSides, parts: 2 });
        // (the same lists with the whole's side handed FIRST and the second part before the first: the order of the sides is the parts' own, not the order they are handed in)
        const turnsShuffled = BW2.bw2FatwaCut(turnRows, turnPool, { question: q3, sides: [turnSides[2], turnSides[1], turnSides[0]], parts: 2 });
        ok('CC34-Cb BY TURNS ACROSS THE SIDES (C1): each part is a side ranked by its own lists alone and the lists of the message whole are one more side; the parts give their best in the reader\'s order, the whole after the parts\' floors and last in every round; a record of two sides stands at its EARLIER turn and is given once; a record the pool holds that no side list holds stands after the sides in the order of the one sum, and none is lost; the order of the sides is the parts\' own whatever order the lists are handed in',
          same3(titles(turns), ['A1', 'B1', 'A2', 'B2', 'A3', 'B3', 'A4', 'W1', 'W2', 'X1', 'X2']) && same3(titles(turnsShuffled), titles(turns)) && turns.pooled === 11 && turns.cut === 0,
          ascii(JSON.stringify([titles(turns), titles(turnsShuffled), turns.cut])));
        // the floor is a part's: three parts, four records each, the other rows leaving no room -- nine stand, three a part
        const three = [['A1', 'A2', 'A3', 'A4'], ['B1', 'B2', 'B3', 'B4'], ['C1', 'C2', 'C3', 'C4']];
        const threeRows = [...three.flat().map((id) => fr(id)), ...crowd34];
        const threePool = [poolOf(three)]; const threeSides = sidesOf(three.map((ids, p) => [p, ids]));
        const floor3 = BW2.bw2FatwaCut(threeRows, threePool, { question: q3, sides: threeSides, parts: 3 });
        const floorOf = (floor) => titles(BW2.bw2FatwaCut(threeRows, threePool, { question: q3, sides: threeSides, parts: 3, floor }));
        // (the cause's rows: eight records of the first part and five of the second -- a floor above the six of before is read as six; a value that is no number is the floor of the code)
        const capOf = (floor) => titles(BW2.bw2FatwaCut(causeRows, causePool, { question: q3, sides: causeSides, parts: 2, floor }));
        // (the rows of the turns above, which hold a side of the whole: a floor of none is read as one -- the whole gives nothing before every part has given its first)
        const wholeFloor = (floor) => titles(BW2.bw2FatwaCut(turnRows, turnPool, { question: q3, sides: turnSides, parts: 2, floor }));
        // (two parts of one record each and a whole of eight: the floors give two, and the six of before stand all the same -- the rest by turns)
        const W8 = ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8'];
        const thin = BW2.bw2FatwaCut([fr('A1'), fr('B1'), ...W8.map((id) => fr(id)), ...crowd34], [poolOf([['A1'], ['B1'], W8])], { question: q3, sides: sidesOf([[0, ['A1']], [1, ['B1']], [-1, W8]]), parts: 2 });
        // (two parts whose searches brought the same three records, and one more each: a record an earlier part's turn placed is in the later part's floor)
        const shared = BW2.bw2FatwaCut([...['S1', 'S2', 'S3', 'A4', 'B4', 'W1'].map((id) => fr(id)), ...crowd34], [poolOf([['S1', 'S2', 'S3', 'A4'], ['S1', 'S2', 'S3', 'B4'], ['W1']])],
          { question: q3, sides: sidesOf([[0, ['S1', 'S2', 'S3', 'A4']], [1, ['S1', 'S2', 'S3', 'B4']], [-1, ['W1']]]), parts: 2 });
        ok('CC34-Cc THE FLOOR IS A PART\'S (C2): on a turn of three parts whose other rows leave no room, each part\'s ' + BW2.BW2_C34_PART_FLOOR + ' best stand in the request -- ' + (3 * BW2.BW2_C34_PART_FLOOR) + ' fatwas where the one floor of before kept ' + BW2.BW2_F3_FATWA_FLOOR + '; a floor handed in is read between 1 and ' + BW2.BW2_F3_FATWA_FLOOR + ' (a part with fewer records gives what it has; above it, it is read as that; none, as one -- the whole gives nothing before every part gave its first; a value that is no whole number is the floor of the code); the turn\'s floors together are never fewer than the ' + BW2.BW2_F3_FATWA_FLOOR + ' of before -- two parts of one record each still leave six seats, the rest by turns; and a record an earlier part\'s turn placed counts in the later part\'s floor',
          BW2.BW2_C34_PART_FLOOR >= 3 && BW2.BW2_C34_PART_FLOOR <= BW2.BW2_F3_FATWA_FLOOR
          && same3(titles(floor3), Array.from({ length: BW2.BW2_C34_PART_FLOOR }, (_, r) => three.map((ids) => ids[r])).flat()) && floor3.cut === 12 - 3 * BW2.BW2_C34_PART_FLOOR
          && same3(floorOf(1), ['A1', 'B1', 'C1', 'A2', 'B2', 'C2']) && same3(floorOf(4), ['A1', 'B1', 'C1', 'A2', 'B2', 'C2', 'A3', 'B3', 'C3', 'A4', 'B4', 'C4']) && same3(floorOf(99), floorOf(6)) && floorOf(6).length === 12
          && same3(floorOf(2.5), titles(floor3)) && same3(floorOf(0), floorOf(1))
          && same3(capOf(99), capOf(6)) && capOf(6).length === 11 && same3(capOf('x'), titles(after)) && same3(capOf(undefined), titles(after))
          && same3(wholeFloor(0), wholeFloor(1)) && same3(wholeFloor(1), ['A1', 'B1', 'A2', 'B2', 'W1', 'A3', 'B3', 'W2', 'A4', 'X1', 'X2'])
          && same3(titles(thin), ['A1', 'B1', 'W1', 'W2', 'W3', 'W4']) && same3(titles(shared), ['S1', 'S2', 'S3', 'A4', 'B4', 'W1']),
          ascii(JSON.stringify([titles(floor3), floorOf(1), floorOf(4).length, floorOf(99).length, floorOf(2.5).length, titles(thin), titles(shared)])));
        // inside a side: the words' lists summed among themselves, the meaning's among themselves, by turns -- as CC30 M ranks a turn of one question
        const nearRows = ['A1', 'A2', 'A3', 'N1', 'N2', 'B1', 'B2'].map((id) => fr(id));
        const nearSides = sidesOf([[0, ['A1', 'A2', 'A3']], [0, ['N1', 'A2', 'N2'], true], [1, ['B1', 'B2']]]);
        const nearCut = BW2.bw2FatwaCut(nearRows, [poolOf([['A1', 'A2', 'A3'], ['N1', 'A2', 'N2'], ['B1', 'B2']])], { question: q3, sides: nearSides, parts: 2 });
        // (two words' lists of one side: a record both put high stands above the first of one -- the sum of before, over the side's own lists)
        const sumCut = BW2.bw2FatwaCut(['P', 'Q', 'R', 'B1'].map((id) => fr(id)), [poolOf([['P', 'Q', 'R'], ['Q', 'R'], ['B1']])], { question: q3, sides: sidesOf([[0, ['P', 'Q', 'R']], [0, ['Q', 'R']], [1, ['B1']]]), parts: 2 });
        // (a list that holds one record three times counts it once, at its first place: the record a list put first stays above it)
        const dupCut = BW2.bw2FatwaCut(['P', 'Q', 'B1'].map((id) => fr(id)), [poolOf([['Q', 'P'], ['B1']])], { question: q3, sides: sidesOf([[0, ['Q', 'P', 'P', 'P']], [1, ['B1']]]), parts: 2 });
        // (a list whose part is no part of the turn -- a number beyond its parts, a negative one, a value that is no number -- is a list of the whole: its own order stands, after the parts' turn)
        const rangeOf = (part) => titles(BW2.bw2FatwaCut(['A1', 'A2', 'B1', 'O1', 'O2'].map((id) => fr(id)), [poolOf([['A1', 'A2'], ['B1'], ['O1', 'O2'], ['O2']])], { question: q3, sides: sidesOf([[0, ['A1', 'A2']], [1, ['B1']], [part, ['O1', 'O2']]]), parts: 2, floor: 1 }));
        ok('CC34-Cd INSIDE A SIDE THE ORDER IS THE ORDER OF BEFORE (C1): a part\'s records are ranked by the sum of before over THAT part\'s lists alone -- a record two of its lists both put high stands above the first of one -- and where one of its lists was asked by meaning, the words\' order and the meaning\'s order give by turns, the words\' first, a record of both once; a list counts a record once, at its first place; a list whose part is no part of the turn is a list of the whole',
          same3(titles(nearCut), ['A1', 'B1', 'N1', 'B2', 'A2', 'A3', 'N2']) && same3(titles(sumCut), ['Q', 'B1', 'R', 'P']) && same3(titles(dupCut), ['Q', 'B1', 'P'])
          && [7, 2, -3, 'x', 1.5, null].every((part) => same3(rangeOf(part), ['A1', 'B1', 'A2', 'O1', 'O2'])),
          ascii(JSON.stringify([titles(nearCut), titles(sumCut)])));
        // no side, one part, or no record of a side among the rows: the cut of before, byte for byte
        const asBefore = (opts) => JSON.stringify(BW2.bw2FatwaCut(causeRows, causePool, { question: q3, ...opts })) === JSON.stringify(before);
        ok('CC34-Ce A TURN OF ONE PART, AND A TURN THAT HANDS NO SIDE, IS THE CUT OF BEFORE BYTE FOR BYTE: the very lists handed with a count of one part, of none, or of no whole number; no list; a value that is no list; lists that hold no record; and lists none of whose records stands among the rows -- each gives the rows of before, in their order, and the same counts',
          asBefore({ sides: causeSides, parts: 1 }) && asBefore({ sides: causeSides, parts: 0 }) && asBefore({ sides: causeSides }) && asBefore({ sides: causeSides, parts: 2.5 }) && asBefore({ sides: [], parts: 2 }) && asBefore({ sides: null, parts: 2 }) && asBefore({ sides: 'x', parts: 2 })
          && asBefore({ sides: [{ part: 0, near: false, ids: [] }, null, { part: 1 }], parts: 2 }) && asBefore({ sides: sidesOf([[0, ['Z1', 'Z2']], [1, ['Z3']]]), parts: 2 }),
          ascii(JSON.stringify([asBefore({ sides: causeSides, parts: 1 }), asBefore({ sides: [], parts: 2 }), asBefore({ sides: sidesOf([[0, ['Z1', 'Z2']], [1, ['Z3']]]), parts: 2 })])));
        // CC40 F1 (2026-12-26): WHERE THE ONE REQUEST LEAVES A POOLED FATWA OUT, THE FATWAS STAND IN A REQUEST OF THEIR OWN. MEASURED (LIVE23 message 1; P0.c of
        // order CC40): the turn's other rows held four fifths of the judge's one request; of 24 fatwas pooled 18 were cut, each question left its floor of three.
        // These rows hold the CUT (`apart`) and the reading of two replies as one (bw2JudgedTogether); the turn's side is in the speed-bw2 guard (CC40-Fc to Fe).
        {
          const others = (cut) => cut.rows.filter((r) => r.kind !== 'fatwa').map((r) => r.title);
          const two = BW2.bw2FatwaCut(causeRows, causePool, { question: q3, sides: causeSides, parts: 2, apart: true });
          const twoPlain = BW2.bw2FatwaCut(causeRows, causePool, { question: q3, apart: true });
          // (more fatwas than a request holds: the first request is filled to the request's own measure, and what it cannot hold is still cut)
          const M = Array.from({ length: 60 }, (_, k) => 'M' + (k + 1));
          const manyRows = [...M.map((id) => fr(id, long(12))), ...crowd34]; const manyPool = [poolOf([M])];
          const manyOne = BW2.bw2FatwaCut(manyRows, manyPool, { question: q3 }); const many = BW2.bw2FatwaCut(manyRows, manyPool, { question: q3, apart: true });
          // (no fatwa left out, or no other row beside the fatwas: one request -- the cut of before, byte for byte)
          const roomy = [...A.map((id) => fr(id)), lib('r1')]; const roomyPool = [poolOf([A])]; const alone = M.map((id) => fr(id, long(12)));
          const sameCut = (rows, pool, opts = {}) => JSON.stringify(BW2.bw2FatwaCut(rows, pool, { question: q3, ...opts, apart: true })) === JSON.stringify(BW2.bw2FatwaCut(rows, pool, { question: q3, ...opts }));
          ok('CC40-Fa THE FATWAS IN A REQUEST OF THEIR OWN (F1, the cut): asked for two requests where the one request leaves a pooled fatwa out, the cut gives the fatwas alone as the first list -- opening with the very fatwas of the one request in their order (a part\'s floor first), then the next best, while THAT request holds them by the same two measures -- and the turn\'s other rows as the second list, as they stood; the rows are the first list followed by the second and the count of fatwas cut is what the first list did not hold (13 pooled: none; 60 long ones: some, never more rows than the measure); not asked, asked with no fatwa left out, or with no other row beside the fatwas, it is the cut of before byte for byte and gives no lists',
            !('apart' in after) && !('apart' in before) && JSON.stringify(BW2.bw2FatwaCut(causeRows, causePool, { question: q3, sides: causeSides, parts: 2, apart: false })) === JSON.stringify(after) && JSON.stringify(BW2.bw2FatwaCut(causeRows, causePool, { question: q3, sides: causeSides, parts: 2, apart: 1 })) === JSON.stringify(after)
            && !!two.apart && two.apart.fatwas.length === 13 && two.apart.fatwas.every((r) => r.kind === 'fatwa') && same3(titles(two).slice(0, 6), titles(after)) && two.cut === 0 && two.pooled === 13 && after.cut === 7
            && same3(two.apart.rest.map((r) => r.title), others(after)) && two.apart.rest.every((r) => r.kind !== 'fatwa') && two.rows.length === 13 + two.apart.rest.length && two.rows.every((r, i) => r === (i < 13 ? two.apart.fatwas[i] : two.apart.rest[i - 13]))
            && !!twoPlain.apart && same3(titles(twoPlain).slice(0, 6), titles(before)) && twoPlain.cut === 0 && same3(others(twoPlain), others(before))
            && !!many.apart && many.apart.fatwas.length > titles(manyOne).length && many.apart.fatwas.length < 60 && many.cut === 60 - many.apart.fatwas.length && many.apart.fatwas.length <= BW2.BW2_F3_JUDGE_ROWS && many.apart.chars[0] <= BW2.BW2_F3_JUDGE_CHARS
            && same3(titles(many).slice(0, titles(manyOne).length), titles(manyOne)) && same3(others(many), others(manyOne)) && many.pooled === 60
            && sameCut(roomy, roomyPool) && sameCut(alone, manyPool) && !('apart' in BW2.bw2FatwaCut(roomy, roomyPool, { question: q3, apart: true })) && !('apart' in BW2.bw2FatwaCut(alone, manyPool, { question: q3, apart: true })) && !sameCut(causeRows, causePool),
            ascii(JSON.stringify([titles(two).length, two.cut, after.cut, titles(manyOne).length, many.apart ? many.apart.fatwas.length : null, many.cut, many.apart ? many.apart.chars : null])));
          const rA = [{ id: 'a1' }, { id: 'a2' }, { id: 'a3' }]; const rB = [{ id: 'b1' }, { id: 'b2' }];
          const jA = { seen: [10, 20, 30], decisions: [2, 0, 1], places: [1, null, 2], kept: [rA[0], rA[2]], direct: [rA[0]], ordered: [rA[0], rA[2]], orderGiven: true, complete: true, unjudged: false, ms: 5, outcome: 'complete' };
          const jB = { seen: [40, 50], decisions: [1, 0], places: [1, null], kept: [rB[0]], direct: [], ordered: [rB[0]], orderGiven: true, complete: true, unjudged: false, ms: 9, outcome: 'complete' };
          const failed = (list) => ({ kept: [list[0]], complete: false, unjudged: true, ms: 3, outcome: 'failed', seen: list.map(() => 7), decisions: [], places: [], provider: { status: 529, type: 'overloaded_error' } });
          const t1 = BW2.bw2JudgedTogether([jA, jB], [rA, rB], 12); const t2 = BW2.bw2JudgedTogether([jA, failed(rB)], [rA, rB], 12); const t3 = BW2.bw2JudgedTogether([failed(rA), failed(rB)], [rA, rB], 12);
          const t4 = BW2.bw2JudgedTogether([{ ...jA, orderGiven: false, ordered: [] }, jB], [rA, rB], 12);
          const t5 = BW2.bw2JudgedTogether([jA, { ...jB, kept: [], direct: [], ordered: [], orderGiven: false, decisions: [0, 0], places: [null, null] }], [rA, rB], 12);
          const t6 = BW2.bw2JudgedTogether([jA, { ...jB, complete: false, outcome: 'incomplete', decisions: [1, null] }], [rA, rB], 12);
          const rows5 = (list) => list.map((r) => r.id);
          ok('CC40-Fb TWO REPLIES OF THE JUDGE READ AS ONE (F1, bw2JudgedTogether): the result is over the first list\'s rows followed by the second\'s -- what each request kept and called direct, the first\'s first; each row\'s own decision and what the judge was shown of it; the judge\'s order is the two orders by turns, the first request\'s first, and is given only where every request that kept a row gave its order; complete where both are; a request that failed keeps what its fallback keeps and wrote no decision, and the whole is unjudged only where BOTH failed; it says the judge was asked twice and takes the time it is given (the pair\'s own, side by side)',
            same3(rows5(t1.kept), ['a1', 'a3', 'b1']) && same3(rows5(t1.direct), ['a1']) && same3(rows5(t1.ordered), ['a1', 'b1', 'a3']) && t1.orderGiven === true && same3(t1.decisions, [2, 0, 1, 1, 0]) && same3(t1.seen, [10, 20, 30, 40, 50]) && same3(t1.places, [1, null, 3, 2, null])
            && t1.complete === true && t1.unjudged === false && t1.outcome === 'complete' && t1.ms === 12 && t1.requests === 2 && !('provider' in t1) && t1.kept[0] === rA[0] && t1.kept[2] === rB[0]
            && same3(rows5(t2.kept), ['a1', 'a3', 'b1']) && t2.unjudged === false && t2.complete === false && t2.outcome === 'incomplete' && same3(t2.decisions, [2, 0, 1, null, null]) && same3(t2.seen, [10, 20, 30, 7, 7]) && t2.orderGiven === false && same3(rows5(t2.ordered), rows5(t2.kept)) && t2.places.every((p) => p === null) && !!t2.provider && t2.provider.status === 529
            && t3.unjudged === true && t3.outcome === 'failed' && t3.complete === false && same3(rows5(t3.kept), ['a1', 'b1']) && same3(t3.decisions, [null, null, null, null, null]) && t3.requests === 2
            && t4.orderGiven === false && same3(rows5(t4.ordered), rows5(t4.kept)) && t4.places.every((p) => p === null)
            && t5.orderGiven === true && same3(rows5(t5.ordered), ['a1', 'a3']) && same3(rows5(t5.kept), ['a1', 'a3']) && same3(t5.places, [1, null, 2, null, null])
            && t6.complete === false && t6.outcome === 'incomplete' && t6.unjudged === false && same3(t6.decisions, [2, 0, 1, 1, null]),
            ascii(JSON.stringify([rows5(t1.ordered), t1.places, t2.outcome, t2.decisions, t3.outcome, t4.orderGiven, t5.places, t6.outcome])));
        }
      }

      // ---------------------------------------------------------------- CC30 M (2026-12-22): BY MEANING, BESIDE
      // MEASURED (CC29 E3): by the words of the question the very-case fatwa stands in the first 12 for 24 questions of 32, by its meaning for 27,
      // the two lists side by side for 28. A small service (fatwa-near) holds the model and the store's vectors and answers a question with the
      // uids of its nearest records; the gather asks it BESIDE the search by words, its records are one more list of the gather's pool, and the
      // turn ranks every list once (F3). Where it cannot be asked the turn is the turn of the words alone. The switch: lib/cures.js
      // CC30_M_MEANING_BESIDE (unset: on).
      {
        const NEAR3 = new URL(FSV3.FATWA_NEAR_BASE).host;
        const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
        const withM = async (word, fn) => { const keep = process.env.CC30_M_MEANING_BESIDE; if (word === null) delete process.env.CC30_M_MEANING_BESIDE; else process.env.CC30_M_MEANING_BESIDE = word;
          try { return await fn(); } finally { if (keep === undefined) delete process.env.CC30_M_MEANING_BESIDE; else process.env.CC30_M_MEANING_BESIDE = keep; } };
        const openM = () => { FSV3.__fatwaTest.openRank(); FSV3.__fatwaTest.openNear(); };
        // (the store with both services beside it; every request is written down)
        const bothStore = ({ rank = order12, near = [], nearStatus = 200, nearBuild = FC3.FATWA_EXPECTED_TOTAL, nearSchema = 'fatwa-near-1', nearType = '', nearWait = 0, nearThrows = false, recordsFail = false, log = [] } = {}) => async (u, init) => {
          const url = new URL(String(u));
          if (url.host === NEAR3) {
            const asked = askedA(url, init); // (CC31 A)
            log.push('near ' + url.pathname + ' q=' + asked('q') + ' limit=' + asked('limit') + ' scholar=' + (asked('scholar') || ''));
            if (nearWait) await new Promise((r) => setTimeout(r, nearWait));
            if (nearThrows) throw new Error('no such host');
            if (nearStatus !== 200) return json3(u, nearStatus, '{"ok":false}');
            const res = json3(u, 200, JSON.stringify({ ok: true, schemaVersion: nearSchema, build: { records: nearBuild, vectorsSha256: 'x' }, query: {}, results: near.map((uid, k) => ({ uid, score: 0.9 - k / 100 })) }));
            return nearType ? { ...res, headers: { get: () => nearType } } : res;
          }
          if (url.host === RANK3) { log.push('rank'); return json3(u, 200, JSON.stringify({ ok: true, schemaVersion: 'fatwa-rank-1', build: { records: FC3.FATWA_EXPECTED_TOTAL, indexSha256: 'x' }, query: {}, results: rank.map((uid, k) => ({ uid, score: 99 - k })) })); }
          if (url.pathname === '/api/v1/fatwas/browse' && url.searchParams.get('uids')) {
            log.push('records ' + url.searchParams.get('uids') + ' view=' + url.searchParams.get('view'));
            if (recordsFail && url.searchParams.get('uids') === near.join(',')) return json3(u, 500, '{"ok":false}');
            return json3(u, 200, JSON.stringify({ ok: true, schemaVersion: FC3.FATWA_SCHEMA, results: url.searchParams.get('uids').split(',').map((uid) => pool3.get(uid)) }));
          }
          if (url.pathname === '/api/v1/fatwas/search') log.push('search');
          return replay(u);
        };
        const ctxQ = { resolvedTopic: q3, currentQuestion: q3 };
        const sentQ = FSV3.__fatwaTest.cleanText(q3, 400);
        const admitted = (uid) => !!FSV3.__fatwaTest.normalizeRecord(pool3.get(uid), ctxQ, false, true, true);
        const byWords = (uid) => !!FSV3.__fatwaTest.normalizeRecord(pool3.get(uid), ctxQ, false, true);
        // the near service's list: a record the rank's list holds sixth, then records the rank's list does not hold -- first among them one the
        // test of the question's words refuses (a record near by meaning may share no word with the question)
        const spare = others3.filter((uid) => !order12.includes(uid) && admitted(uid));
        const noWord = spare.filter((uid) => !byWords(uid));
        const nearList = [order12[5], ...[...noWord.slice(0, 1), ...spare.filter((uid) => !noWord.slice(0, 1).includes(uid))].slice(0, 3)];
        const nearNew = nearList.slice(1);
        const idsOf = (o) => (o.records || []).map((r) => String(r.id || '').replace(/^fatwa:/u, ''));
        const okCheck = async () => ({ status: 'OK' });
        const nearOf = (store, extra = {}, verify = okCheck, ctx = ctxQ) => FSV3.searchFatwasNear(ctx, { fetchImpl: store, keepNoLink: true, ...extra }, verify);
        // ---- Ma: the service's reply is checked, its records are the store's
        openM(); const logA = [];
        const used = await nearOf(bothStore({ near: nearList, log: logA }));
        const named3 = String((rec3 && rec3.scholar && rec3.scholar.id) || '');
        const entry3 = (FC3.FATWA_SCHOLARS || []).find((e) => e.id === named3);
        openM(); const logN = [];
        await nearOf(bothStore({ near: [uid3], log: logN }), {}, okCheck, { ...ctxQ, resolvedScholar: { id: String((entry3 && entry3.canonicalId) || ''), display: String((entry3 && entry3.name) || '') } });
        openM(); const logShape = [];
        const shape = await nearOf(bothStore({ near: ['not a uid', nearList[1], nearList[1]], log: logShape }));
        openM(); const logNone = [];
        const none = await nearOf(bothStore({ near: [], log: logNone }));
        const long3 = (q3 + ' ').repeat(60).slice(0, 300).trim();
        const sentLong = FSV3.__fatwaTest.cleanText(long3, 400);
        openM(); const logLong = [];
        await nearOf(bothStore({ near: nearList, log: logLong }), {}, okCheck, { resolvedTopic: long3, currentQuestion: long3 });
        const fails = {};
        for (const [k, opts] of [['http500', { nearStatus: 500 }], ['schema', { nearSchema: 'fatwa-near-0' }], ['build', { nearBuild: FC3.FATWA_EXPECTED_TOTAL - 1 }], ['type', { nearType: 'text/html' }], ['throws', { nearThrows: true }]]) {
          openM(); const l1 = []; const l2 = [];
          const first = await nearOf(bothStore({ near: nearList, log: l1, ...opts }));
          const shut = FSV3.fatwaNearOpen() === false;
          const second = await nearOf(bothStore({ near: nearList, log: l2 }));
          fails[k] = [first.near.outcome, first.records.length, first.calls, l1.length, shut, second.near.outcome, second.records.length, second.calls, l2.length].join();
        }
        openM();
        const refused = await nearOf(bothStore({ near: nearList, nearStatus: 400 }));
        const afterRefused = FSV3.fatwaNearOpen();
        const ended = await nearOf(bothStore({ near: nearList, nearThrows: true }), { signal: AbortSignal.abort() });
        const afterEnded = FSV3.fatwaNearOpen();
        const noRecords = await nearOf(bothStore({ near: nearList, recordsFail: true }));
        const unchecked = await nearOf(bothStore({ near: nearList }), {}, async () => ({ status: 'UNVERIFIED' }));
        let checkThrew = null;
        try { checkThrew = await nearOf(bothStore({ near: nearList }), {}, async () => { throw new Error('check'); }); } catch { checkThrew = { records: [], near: { outcome: 'THREW' } }; }
        const afterStore = FSV3.fatwaNearOpen();
        ok('CC30-Ma THE NEAR SERVICE IS ASKED THE QUESTION WHOLE AND ITS RECORDS ARE THE STORE\'S OWN: one request carries the question whole (a long one to the service\'s own cap, not to a search of today\'s), the count of records wanted and (a named scholar) his id; its uids are asked of the store by its route for named records and come back in the service\'s order, nearest first -- a record that shares no word with the question among them; a uid of no shape is not asked and one twice is asked once; a reply of another schema, of another store\'s count, of no JSON type, a refusal (500) and a failed connection each bring no record, say fell_back and close the service for five minutes (the next search asks nothing and says closed); a question it refuses for its words (400) and the turn\'s own end close nothing; where its uids came and the store\'s records or the store\'s own check did not, no record and the word no_store; it never throws',
          nearList.length === 4 && noWord.length >= 1 && nearNew.includes(noWord[0]) && same(idsOf(used), nearList) && used.near.outcome === 'used' && used.calls === 1
          && same(logA, ['near /api/v1/fatwas/near q=' + sentQ + ' limit=12 scholar=', 'records ' + nearList.join(',') + ' view=full'])
          && !!named3 && logN[0] === 'near /api/v1/fatwas/near q=' + sentQ + ' limit=12 scholar=' + named3
          && sentLong.length > 240 && logLong[0] === 'near /api/v1/fatwas/near q=' + sentLong + ' limit=12 scholar='
          && same(logShape.slice(1), ['records ' + nearList[1] + ' view=full']) && same(idsOf(shape), [nearList[1]])
          && same(idsOf(none), []) && none.near.outcome === 'used' && logNone.length === 1
          && Object.values(fails).every((v) => v === 'fell_back,0,1,1,true,closed,0,0,0')
          && refused.near.outcome === 'fell_back' && afterRefused === true && ended.near.outcome === 'fell_back' && afterEnded === true
          && noRecords.near.outcome === 'no_store' && noRecords.records.length === 0 && unchecked.near.outcome === 'no_store' && unchecked.records.length === 0 && checkThrew.near.outcome === 'no_store' && afterStore === true,
          ascii(JSON.stringify({ spare: spare.length, noWord: noWord.length, used: idsOf(used).length, logA: logA.length, logN: (logN[0] || '').slice(-24).replace(/[^\x20-\x7e]/g, '~'), shape: [logShape.length, idsOf(shape).length], none: [none.near.outcome, logNone.length], fails: Object.values(fails).filter((v) => v === 'fell_back,0,1,1,true,closed,0,0,0').length, refused: [refused.near.outcome, afterRefused], ended: [ended.near.outcome, afterEnded], store: [noRecords.near.outcome, unchecked.near.outcome, checkThrew.near.outcome, afterStore] })));
        // ---- Mb: the gather asks by meaning beside the words, each list its own
        const gatherM = (word, store, extra = {}) => withM(word, () => BW2.gatherBw2({ question: q3, budgetMs: extra.budgetMs || 5000, ...(extra.plan ? { plan: extra.plan, reuse: empty3 } : {}),
          deps: { runTool: (name, input, ctx) => (name === 'search_fatawa' ? TOOLS.runTool(name, input, { ...ctx, fetchImpl: store }) : Promise.resolve({ text: '', added: [], calls: 0 })),
            ...(extra.noNearTool ? {} : { nearTool: (name, input, ctx) => TOOLS.runTool(name, input, { ...ctx, fetchImpl: store }) }),
            searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, scholarBooksOf: async () => null } }));
        const byTurns = (lists) => { const out = []; for (let i = 0; i < Math.max(...lists.map((l) => l.length)); i += 1) for (const l of lists) if (l[i] && !out.includes(l[i])) out.push(l[i]); return out; };
        const nearsOf = (log) => log.filter((line) => line.startsWith('near '));
        const meaningOf = (g) => (g.searches || []).filter((s) => s.form === 'meaning');
        const countsOf = (g) => { const n = (g && g.fatwaNear) || {}; return [n.asked, n.fellBack, n.closed]; }; // (a gather that hands no counts on is a row's failure, not the guard's crash)
        openM(); const logB = [];
        const gM = await gatherM(null, bothStore({ near: nearList, log: logB }));
        const poolM = gM.fatwaPools && gM.fatwaPools[0];
        const placesM = (uid) => ((poolM && poolM.seen.get('fatwa:' + uid)) || []).map(([, place]) => place).sort((a, b) => a - b);
        const listsM = (uid) => new Set(((poolM && poolM.seen.get('fatwa:' + uid)) || []).map(([list]) => list)).size;
        openM(); const logOffM = [];
        const gMoff = await gatherM('off', bothStore({ near: nearList, log: logOffM }));
        openM(); const logF3 = [];
        const gMnoPool = await withF3('off', () => gatherM(null, bothStore({ near: nearList, log: logF3 })));
        openM(); const logOwn = [];
        const gMown = await gatherM(null, bothStore({ near: nearList, log: logOwn }), { noNearTool: true });
        openM(); const logDown = []; const logShut = [];
        const gMdown = await gatherM(null, bothStore({ near: nearList, nearStatus: 500, log: logDown }));
        const gMshut = await gatherM(null, bothStore({ near: nearList, log: logShut }));
        openM();
        const lateFrom = Date.now();
        const gMlate = await gatherM(null, bothStore({ near: nearList, nearWait: 900 }), { budgetMs: 300 });
        const lateMs = Date.now() - lateFrom;
        await new Promise((r) => setTimeout(r, 700)); openM();
        // (a part of a reading: its own sentence asked by meaning; not asked where it is the question the gather asks whole, nor where the part asks no fatwa)
        const sentence3 = q3 + ' ' + q3.split(/\s+/u)[0];
        const partM = (text, fatwaQuery, log) => gatherM(null, bothStore({ near: nearList, log }), { plan: { parts: [{ text, title: '', query: '', fatwaQuery }], chapter: null, single: null } });
        const logP1 = []; const logP2 = []; const logP3 = [];
        const p1 = await partM(sentence3, 'fatwaQuery-of-today', logP1); openM();
        const p2 = await partM(q3, 'fatwaQuery-of-today', logP2); openM();
        const p3 = await partM(sentence3, '', logP3); openM();
        const partIdsM = (g) => [...new Set((g && g.parts && g.parts[0] ? g.parts[0].rows : []).map((r) => String(r.recordId || '').replace(/^fatwa:/u, '')))];
        ok('CC30-Mb THE GATHER ASKS BY MEANING BESIDE THE WORDS, AND EACH LIST IS ITS OWN: one request to the near service carries the question whole beside the one ranked request; its records reach the turn after the first of the words\' (by turns, a record of both once) and stand in the gather\'s pool as one more list, marked as asked by meaning -- a record both lists hold has its place in each; the search is written with the closed word meaning and counted; with the switch off, with the turn\'s fatwas not pooled (F3 off), or for a caller that hands its own runner and none for this search, nothing is asked of it and the gather is the gather of before; a service that fails leaves the rows of the words alone, counted, and the next gather asks nothing of it; one that answers after the gather\'s deadline is not waited for; a part\'s own sentence is asked by meaning where it is not the question asked whole and where the part asks the fatwa store',
          same(idsG(gM), byTurns([order12, nearList])) && !!poolM && poolM.lists === 2 && same(placesM(order12[5]), [1, 6]) && listsM(order12[5]) === 2 && same(placesM(nearNew[0]), [2]) && same(placesM(order12[0]), [1]) && poolM.near instanceof Set && poolM.near.size === 1 && (poolM.seen.get('fatwa:' + nearNew[0]) || []).every(([list]) => poolM.near.has(list)) && (poolM.seen.get('fatwa:' + order12[0]) || []).every(([list]) => !poolM.near.has(list)) && !(gMoff.fatwaPools[0].near instanceof Set)
          && same(nearsOf(logB), ['near /api/v1/fatwas/near q=' + sentQ + ' limit=12 scholar=']) && logB.filter((l) => l === 'rank').length === 1 && logB.filter((l) => l.startsWith('records ')).length === 2
          && same(meaningOf(gM), [{ source: 'fatwa', part: 'whole', form: 'meaning', words: q3.split(/\s+/u).filter(Boolean).length, hits: nearList.length }]) && same(countsOf(gM), [1, 0, 0])
          && same(idsG(gMoff), order12) && nearsOf(logOffM).length === 0 && gMoff.fatwaPools[0].lists === 1 && meaningOf(gMoff).length === 0 && same(countsOf(gMoff), [0, 0, 0])
          && nearsOf(logF3).length === 0 && same(countsOf(gMnoPool), [0, 0, 0]) && logF3.filter((l) => l === 'rank').length === logOffM.filter((l) => l === 'rank').length && meaningOf(gMnoPool).length === 0 && nearsOf(logOwn).length === 0 && same(idsG(gMown), order12) && same(countsOf(gMown), [0, 0, 0])
          && same(idsG(gMdown), order12) && nearsOf(logDown).length === 1 && same(countsOf(gMdown), [1, 1, 0]) && same(idsG(gMshut), order12) && nearsOf(logShut).length === 0 && same(countsOf(gMshut), [0, 0, 1]) && meaningOf(gMshut).length === 0
          && same(idsG(gMlate), order12) && gMlate.report.fatwa.timedOut === false && lateMs < 800
          && same(nearsOf(logP1), ['near /api/v1/fatwas/near q=' + FSV3.__fatwaTest.cleanText(sentence3, 400) + ' limit=12 scholar=']) && nearNew.every((uid) => partIdsM(p1).includes(uid)) && same(meaningOf(p1).map((s) => [s.part, s.hits]), [[1, nearList.length]])
          && nearsOf(logP2).length === 0 && nearsOf(logP3).length === 0 && !nearNew.some((uid) => partIdsM(p2).includes(uid)),
          ascii(JSON.stringify({ on: idsG(gM).length, lists: poolM && poolM.lists, both: placesM(order12[5]), nears: nearsOf(logB).length, meaning: meaningOf(gM).length, counts: countsOf(gM), off: [idsG(gMoff).length, nearsOf(logOffM).length], noPool: nearsOf(logF3).length, own: nearsOf(logOwn).length, down: countsOf(gMdown), shut: countsOf(gMshut), late: [idsG(gMlate).length, lateMs], parts: [nearsOf(logP1).length, partIdsM(p1).length, nearsOf(logP2).length, nearsOf(logP3).length] })));
        // ---- Mc: through the turn, the one ranking
        openM(); const logT = [];
        const tM = await withM(null, () => turn(q3, title3, null, BW2, bothStore({ near: nearList, log: logT }), { near: true }));
        openM();
        const tMoff = await withM('off', () => turn(q3, title3, null, BW2, bothStore({ near: nearList }), { near: true }));
        openM();
        const tMdown = await withM(null, () => turn(q3, title3, null, BW2, bothStore({ near: nearList, nearThrows: true }), { near: true }));
        openM();
        // (the words' order is the rank's own here -- one list -- and the meaning's the near service's: by turns, the words' first)
        const expectM = byTurns([order12, nearList]);
        // (and the cut itself, two lists of words and one of meaning: a record of both words' lists stands first among the words, and the meaning's first takes the second turn whatever the words' lists agree on)
        const frM = (id) => ({ kind: 'fatwa', recordId: 'fatwa:t:' + id, title: 't' + id, text: 'x', passage: 'x', url: 'https://binbaz.org.sa/fatwas/' + id });
        const poolWM = (lists, near) => { const seen = new Map(); lists.forEach((l, n) => l.forEach((id, at) => { const k = 'fatwa:t:' + id; const w = seen.get(k) || []; w.push([n + 1, at + 1]); seen.set(k, w); })); return { lists: lists.length, seen, ...(near ? { near: new Set(near) } : {}) }; };
        const rowsWM = ['A', 'B', 'C', 'D', 'M', 'N'].map(frM);
        const sideBySide = BW2.bw2FatwaCut(rowsWM, [poolWM([['A', 'B', 'C'], ['B', 'C', 'D'], ['M', 'C', 'N']], [3])], { question: q3 }).rows.map((r) => r.title);
        const oneSum = BW2.bw2FatwaCut(rowsWM, [poolWM([['A', 'B', 'C'], ['B', 'C', 'D'], ['M', 'C', 'N']], null)], { question: q3 }).rows.map((r) => r.title);
        const twoPools = BW2.bw2FatwaCut(rowsWM, [poolWM([['A', 'B', 'C'], ['B', 'C', 'D']], null), poolWM([['M', 'C', 'N']], [1])], { question: q3 }).rows.map((r) => r.title);
        const nearT = (t) => [t.out.telemetry.fatwaNearAsked, t.out.telemetry.fatwaNearFellBack, t.out.telemetry.fatwaNearClosed];
        ok('CC30-Mc THE WORDS\' ORDER AND THE MEANING\'S ORDER STAND SIDE BY SIDE: through the turn the judge is shown the fatwas by turns -- the first of the words, the first of the meaning, the second of each, a record of both at its earlier turn -- the records only the meaning brought among them; in the cut itself the words\' lists are summed as before among themselves and the meaning\'s among themselves, so the meaning\'s first takes the second turn whatever the words\' lists agree on, where with no list marked the one sum of before stands; the pools of several gathers are read the same way; and the [bw2] line counts the searches by meaning; with the switch off the judge\'s listing is the listing of before, letter for letter, and nothing is counted; with the service gone the listing is that same listing and the turn says one search asked and one that brought nothing; the fatwa of the case still opens the answer, letter for letter',
          same(shownT(tM), expectM.slice(0, shownT(tM).length).map(titleOf3)) && shownT(tM)[0] === titleOf3(order12[0]) && shownT(tM)[1] === titleOf3(order12[5]) && shownT(tM)[3] === titleOf3(nearNew[0])
          && same(sideBySide, ['tB', 'tM', 'tC', 'tA', 'tN', 'tD']) && same(oneSum, ['tC', 'tB', 'tA', 'tM', 'tD', 'tN']) && same(twoPools, sideBySide) && shownT(tM).length > shownT(tMoff).length && nearNew.every((uid) => shownT(tM).includes(titleOf3(uid)))
          && tM.out.telemetry.fatwaPooled === 12 + nearNew.length && same(nearT(tM), [1, 0, 0]) && Number.isInteger(tM.out.telemetry.fatwaNearMs) && nearsOf(logT).length === 1
          && tMoff.listing === tOn.listing && same(nearT(tMoff), [0, 0, 0]) && tMoff.out.telemetry.fatwaPooled === 12
          && tMdown.listing === tOn.listing && same(nearT(tMdown), [1, 1, 0])
          && !!rec3 && shows(tM.text, rec3) && tM.out.telemetry.directFatwa === true && tMoff.text === tOn.text,
          ascii(JSON.stringify({ on: shownT(tM).length, off: shownT(tMoff).length, first: shownT(tM)[0] === titleOf3(order12[0]), sideBySide, oneSum, pooled: tM.out.telemetry.fatwaPooled, near: nearT(tM), offSame: tMoff.listing === tOn.listing, down: [tMdown.listing === tOn.listing, nearT(tMdown)], direct: tM.out.telemetry.directFatwa })));
        // ---- Md: only the before-writing gather's own search is by meaning
        const tbl = () => ({ rows: [], add(row) { this.rows.push(row); return row; }, byRef() { return null; } });
        const logL = []; const logQ = []; const logY = [];
        const asLoop = await TOOLS.runTool('search_fatawa', { query: q3, near: true }, { band: 'adult', table: tbl(), spend: [], degraded: [], fetchImpl: bothStore({ near: nearList, log: logL }) });
        const noPool = await TOOLS.runTool('search_fatawa', { query: q3, near: true }, { band: 'adult', nearFatwas: true, table: tbl(), spend: [], degraded: [], fetchImpl: bothStore({ near: nearList, log: logQ }) });
        const asTeen = await TOOLS.runTool('search_fatawa', { query: q3, near: true }, { band: 'teen', table: tbl(), spend: [], degraded: [], fetchImpl: bothStore({ near: nearList, log: logY }) });
        const pooledCtx = { band: 'adult', nearFatwas: true, poolFatwas: true, fatwaPool: { lists: 0, seen: new Map() }, nearCounts: { asked: 0, fellBack: 0, closed: 0, ms: 0 }, noLinkFatwas: true, table: tbl(), spend: [], degraded: [] };
        const logG = []; openM();
        const asGather = await TOOLS.runTool('search_fatawa', { query: q3, near: true }, { ...pooledCtx, fetchImpl: bothStore({ near: nearList, log: logG }) });
        const logW = [];
        const asWords = await TOOLS.runTool('search_fatawa', { query: q3 }, { ...pooledCtx, fatwaPool: { lists: 0, seen: new Map() }, table: tbl(), fetchImpl: bothStore({ near: nearList, log: logW }) });
        openM(); const logGL = [];
        await TOOLS.runTool('search_fatawa', { query: long3, near: true }, { ...pooledCtx, fatwaPool: { lists: 0, seen: new Map() }, table: tbl(), fetchImpl: bothStore({ near: nearList, log: logGL }) });
        const noLink3 = others3.filter((uid) => admitted(uid) && !FSV3.__fatwaTest.normalizeRecord(pool3.get(uid), ctxQ, false, false, true));
        const linkRun = async (keep) => (noLink3.length ? (await TOOLS.runTool('search_fatawa', { query: q3, near: true }, { ...pooledCtx, noLinkFatwas: keep, fatwaPool: { lists: 0, seen: new Map() }, table: tbl(), fetchImpl: bothStore({ near: [noLink3[0]] }) })).added.length : -1);
        openM(); const kept3 = await linkRun(true); openM(); const refused3 = await linkRun(false);
        openM();
        ok('CC30-Md ONLY THE BEFORE-WRITING GATHER\'S OWN SEARCH IS BY MEANING: the fatwa tool asked as the free-brain loop asks it (an adult\'s turn, a teen reader\'s) sends nothing to the near service whatever its input says, nor does a gather that does not pool its fatwas; asked by the gather that pools them, its records are rows as a searched record\'s are, written in the gather\'s pool as one list and counted, its question sent whole, and a record with no link kept where the gather keeps such records and refused where it does not; and the gather\'s searches by words send nothing to it',
          nearsOf(logL).length === 0 && asLoop.near === undefined && nearsOf(logQ).length === 0 && noPool.near === undefined && nearsOf(logY).length === 0 && asTeen.near === undefined
          && nearsOf(logG).length === 1 && asGather.near === 'used' && same(asGather.added.map((r) => String(r.recordId).replace(/^fatwa:/u, '')), nearList) && asGather.added.every((r) => r.kind === 'fatwa' && !!r.fatwaRecord)
          && nearsOf(logW).length === 0 && asWords.near === undefined
          && nearsOf(logGL)[0] === 'near /api/v1/fatwas/near q=' + sentLong + ' limit=12 scholar=' && noLink3.length >= 1 && kept3 === 1 && refused3 === 0,
          ascii(JSON.stringify({ loop: nearsOf(logL).length, noPool: nearsOf(logQ).length, teen: nearsOf(logY).length, gather: [nearsOf(logG).length, asGather.near, asGather.added.length], words: nearsOf(logW).length, long: (nearsOf(logGL)[0] || '').length, noLink: [noLink3.length, kept3, refused3] })));
        // ---- Me: the seams
        const srcOf = (f) => require('fs').readFileSync(path.join(REPO, f), 'utf8');
        const CU = await esm('lib/cures.js');
        const count = (s, a) => s.split(a).length - 1;
        ok('CC30-Me THE SEAMS OF PART M: one switch, CC30_M_MEANING_BESIDE, read in lib/cures.js and asked once (unset: on; off: nothing is asked by meaning); the near service\'s name stands under the app\'s own domain; the search form meaning is one of the closed forms; a caller that hands its own runner hands its own for this search or none is asked; the [bw2] line carries the four counts',
          count(srcOf('lib/cures.js'), 'CC30_M_MEANING_BESIDE') === 1 && CU.cureOn('M', {}) === true && CU.cureOn('M', { CC30_M_MEANING_BESIDE: 'off' }) === false && CU.cureOn('M', { CC30_M_MEANING_BESIDE: '0' }) === false
          && count(srcOf('lib/before-writing-v2.js'), "cureOn('M')") === 1 && count(srcOf('lib/before-writing-v2.js'), 'const nearTool = deps.nearTool || (deps.runTool ? null : realRunTool);') === 1
          && FSV3.FATWA_NEAR_BASE === 'https://fatwa-near.ezik.app' && new URL(FSV3.FATWA_NEAR_BASE).hostname.endsWith('.ezik.app')
          && BW2.BW2_SEARCH_FORMS.join() === 'own_words,completed,pointed,phrase,meaning'
          && count(srcOf('api/ask.js'), 'fatwaNearAsked: t.fatwaNearAsked, fatwaNearFellBack: t.fatwaNearFellBack, fatwaNearClosed: t.fatwaNearClosed, fatwaNearMs: t.fatwaNearMs,') === 1,
          ascii(JSON.stringify({ row: count(srcOf('lib/cures.js'), 'CC30_M_MEANING_BESIDE'), on: CU.cureOn('M', {}), asked: count(srcOf('lib/before-writing-v2.js'), "cureOn('M')"), forms: BW2.BW2_SEARCH_FORMS.length })));
        // ---------------------------------------------------------------- CC31 A (2026-12-22): THE QUESTION TRAVELS IN THE BODY, NOT IN THE ADDRESS
        // MEASURED (the review): the reader's question, whole, and the phrases stood in the ADDRESS of the request to the rank service and to the
        // near service, and a host keeps the address of every request in its own log. Both services answer the same route by POST with a JSON
        // body of the query's own names and the app asks these two by POST only (lib/fatwa-service.js readRank, rankedPayload, nearUids).
        // Switch CC31_A_QUESTION_IN_BODY.
        {
          const withA = async (word, fn) => { const keep = process.env.CC31_A_QUESTION_IN_BODY; if (word === null) delete process.env.CC31_A_QUESTION_IN_BODY; else process.env.CC31_A_QUESTION_IN_BODY = word;
            try { return await fn(); } finally { if (keep === undefined) delete process.env.CC31_A_QUESTION_IN_BODY; else process.env.CC31_A_QUESTION_IN_BODY = keep; } };
          // the store with both services beside it, writing down HOW each of the two was asked: the method, the address's query, the body
          const storeA = ({ getOnly = false, refuse = 0, seen = [], searched = [] } = {}) => { const inner = bothStore({ near: nearList }); return async (u, init = {}) => {
            const url = new URL(String(u));
            if (url.host === RANK3 || url.host === NEAR3) {
              const method = String(init.method || 'GET').toUpperCase();
              seen.push({ who: url.host === RANK3 ? 'rank' : 'near', method, path: url.pathname, query: url.search, type: String((init.headers || {})['Content-Type'] || ''), body: typeof init.body === 'string' ? init.body : null, redirect: String(init.redirect || '') });
              // (a service that knows GET only, as the two are deployed today: the answer of Python's own server to a method it has no handler for)
              if (getOnly && method !== 'GET') return { ok: false, status: 501, url: String(u), redirected: false, headers: { get: () => 'text/html;charset=utf-8' }, text: async () => '<html><body>Unsupported method</body></html>', json: async () => { throw new Error('not json'); } };
              if (refuse) return json3(u, refuse, '{"ok":false}');
            } else if (url.pathname === '/api/v1/fatwas/search') searched.push(1);
            return inner(u, init);
          }; };
          const ALSO = ['first phrase here', 'second | phrase'];
          const ctxS = { ...ctxQ, resolvedScholar: { id: String((entry3 && entry3.canonicalId) || ''), display: String((entry3 && entry3.name) || '') } };
          const rankA = async (store, ctx = ctxQ) => { try { const r = await FSV3.__fatwaTest.searchFatwasWithVerification(ctx, { rank: true, also: ALSO, fetchImpl: store, keepNoLink: true }, okCheck); return { outcome: r.rank && r.rank.outcome, records: (r.records || []).map((x) => String(x.id)) }; } catch (error) { const v = error && error.verification; return { outcome: (v && v.rank && v.rank.outcome) || (error && error.fatwaRank && error.fatwaRank.outcome) || 'threw', records: [] }; } };
          const nearA = async (store, ctx = ctxQ) => { const n = await FSV3.searchFatwasNear(ctx, { fetchImpl: store, keepNoLink: true }, okCheck); return { outcome: n.near.outcome, calls: n.calls, records: (n.records || []).map((x) => String(x.id)) }; };
          const both = async (word, opts = {}, ctx = ctxQ) => { const seen = []; openM(); const r = await withA(word, () => rankA(storeA({ ...opts, seen }), ctx)); const n = await withA(word, () => nearA(storeA({ ...opts, seen }), ctx)); return { seen, r, n, open: [FSV3.fatwaRankOpen(), FSV3.fatwaNearOpen()] }; };
          const paramsOf = (e) => { if (e.method === 'POST') { try { const b = JSON.parse(e.body); return Object.fromEntries(Object.entries(b).map(([k, v]) => [k, String(v)])); } catch { return null; } } return Object.fromEntries(new URLSearchParams(e.query)); };
          const keysOf = (e) => { try { return Object.keys(JSON.parse(e.body)).join(); } catch { return 'no body'; } };
          const one = (run, who) => run.seen.filter((e) => e.who === who);

          const aOn = await both(null); const aOff = await both('off'); const aOnS = await both(null, {}, ctxS); const aOffS = await both('off', {}, ctxS);
          ok('CC31-Aa THE TWO SERVICES ARE ASKED BY POST AND THE ADDRESS IS THE ROUTE ALONE: one request to the rank service and one to the near service, each a POST to its own route with NO query in the address, a JSON body and the content type that says so, a redirect refused as before; the body holds the names of the query and no other -- q, also, limit, scholar for the rank; q, limit, scholar for the near -- with the very values the address carried with the switch off (the question whole as cleaned, the phrases joined by the bar with a bar inside a phrase taken out, the limit of twelve, a named scholar own id); the answer is read as before: the same word of how it went and the same records either way',
            one(aOn, 'rank').length === 1 && one(aOn, 'near').length === 1 && aOn.seen.every((e) => e.method === 'POST' && e.query === '' && e.type === 'application/json' && e.redirect === 'error' && typeof e.body === 'string')
            && one(aOn, 'rank')[0].path === '/api/v1/fatwas/rank' && one(aOn, 'near')[0].path === '/api/v1/fatwas/near'
            && keysOf(one(aOn, 'rank')[0]) === 'q,also,limit' && keysOf(one(aOn, 'near')[0]) === 'q,limit' && keysOf(one(aOnS, 'rank')[0]) === 'q,also,limit,scholar' && keysOf(one(aOnS, 'near')[0]) === 'q,limit,scholar'
            && one(aOff, 'rank').length === 1 && one(aOff, 'near').length === 1 && aOff.seen.every((e) => e.method === 'GET' && e.query.startsWith('?q=') && e.body === null && e.type === '')
            && same(paramsOf(one(aOn, 'rank')[0]), paramsOf(one(aOff, 'rank')[0])) && same(paramsOf(one(aOn, 'near')[0]), paramsOf(one(aOff, 'near')[0]))
            && same(paramsOf(one(aOnS, 'rank')[0]), paramsOf(one(aOffS, 'rank')[0])) && same(paramsOf(one(aOnS, 'near')[0]), paramsOf(one(aOffS, 'near')[0]))
            && paramsOf(one(aOn, 'rank')[0]).q === sentQ && paramsOf(one(aOn, 'rank')[0]).also.split('|').length === 2 && paramsOf(one(aOn, 'rank')[0]).also.split('|')[0] === 'first phrase here' && /^second\s+phrase$/u.test(paramsOf(one(aOn, 'rank')[0]).also.split('|')[1])
            && paramsOf(one(aOn, 'rank')[0]).limit === '12' && JSON.parse(one(aOn, 'rank')[0].body).limit === 12 && paramsOf(one(aOnS, 'rank')[0]).scholar === named3 && named3 !== ''
            && aOn.r.outcome === 'used' && aOn.n.outcome === 'used' && same(aOn.r, aOff.r) && same(aOn.n, aOff.n) && aOn.n.records.length >= 1 && same(aOn.open, [true, true]),
            ascii(JSON.stringify([aOn.seen.map((e) => [e.who, e.method, e.query.length, e.type, keysOf(e)]), aOff.seen.map((e) => [e.who, e.method, e.query.length > 0]), aOn.r.outcome, aOn.n.outcome, aOn.r.records.length, aOff.r.records.length, aOn.n.records.length, aOnS.seen.map(keysOf)])));

          // a service that knows GET only (the two as deployed today)
          const gOn = await both(null, { getOnly: true });
          const gSeen2 = []; const gAgainR = await withA(null, () => rankA(storeA({ seen: gSeen2 }))); const gAgainN = await withA(null, () => nearA(storeA({ seen: gSeen2 })));
          const gOff = await both('off', { getOnly: true });
          // through the tool, as the gather asks it: the ranked search that fell back is followed by today's request, and counted
          openM(); const tSeen = []; const tSearched = []; const tCounts = { asked: 0, fellBack: 0, closed: 0, ms: 0 };
          await withA(null, () => TOOLS.runTool('search_fatawa', { query: q3 }, { band: 'adult', table: TOOLS.createEvidenceTable(), degraded: [], spend: [], failures: {}, rankFatwas: true, rankCounts: tCounts, fetchImpl: storeA({ getOnly: true, seen: tSeen, searched: tSearched }) }));
          const rOn = await both(null, { refuse: 400 });
          const r413 = await both(null, { refuse: 413 });
          ok('CC31-Ab THE FALL BACK IS THE ONE OF BEFORE: a service that knows GET only answers the POST with no schema -- for that turn it is a service that is not there: the ranked search says fell_back and brings no record, the search by meaning says fell_back and brings none, each asked ONCE, and for five minutes neither is asked again (the next ask says closed and sends nothing); asked through the tool as the gather asks it, the ranked search that fell back is counted (asked 1, fell back 1); with the switch off the same service is asked by GET and answers as before; a POST the service refuses for its words (400) falls back and closes nothing, as before; any other refusal closes',
            one(gOn, 'rank').length === 1 && one(gOn, 'near').length === 1 && gOn.seen.every((e) => e.method === 'POST' && e.query === '')
            && gOn.r.outcome === 'fell_back' && gOn.r.records.length === 0 && gOn.n.outcome === 'fell_back' && gOn.n.records.length === 0 && gOn.n.calls === 1 && same(gOn.open, [false, false])
            && gAgainR.outcome === 'closed' && gAgainN.outcome === 'closed' && gSeen2.length === 0
            && gOff.r.outcome === 'used' && gOff.n.outcome === 'used' && gOff.seen.every((e) => e.method === 'GET') && same(gOff.open, [true, true]) && same(gOff.r, aOff.r) && same(gOff.n, aOff.n)
            && tSeen.filter((e) => e.who === 'rank').length === 1 && tSeen.every((e) => e.method === 'POST' && e.query === '') && tCounts.asked === 1 && tCounts.fellBack === 1 && tCounts.closed === 0
            && rOn.r.outcome === 'fell_back' && rOn.n.outcome === 'fell_back' && same(rOn.open, [true, true])
            && r413.r.outcome === 'fell_back' && r413.n.outcome === 'fell_back' && same(r413.open, [false, false]),
            ascii(JSON.stringify([gOn.seen.map((e) => [e.who, e.method, e.query.length]), gOn.r.outcome, gOn.n, gOn.open, gAgainR.outcome, gAgainN.outcome, gSeen2.length, gOff.r.outcome, gOff.n.outcome, gOff.open, tSeen.length, tCounts, tSearched.length, rOn.r.outcome, rOn.n.outcome, rOn.open, r413.open])));

          // through the turn: every request of a whole gather turn to the two hosts
          const turnA = async (word, opts = {}) => { const seen = []; const searched = []; openM(); const got = await withA(word, () => turn(q3, title3, null, BW2, storeA({ ...opts, seen, searched }), { near: true })); return { seen, searched: searched.length, listed: String(got.listing || '').length > 0 }; };
          const tOnRun = await turnA(null); const tOffRun = await turnA('off'); const tGetRun = await turnA(null, { getOnly: true });
          const tOnA = tOnRun.seen; const tOffA = tOffRun.seen;
          openM();
          const fsvA = srcOf('lib/fatwa-service.js');
          ok('CC31-Ac THROUGH THE TURN, AND THE SEAMS: in a whole gather turn every request to the rank service and to the near service is a POST whose address holds no query -- the ranked search and each search by meaning -- and with the switch off every one is the GET of before with its query, name for name and value for value; against two services that know GET only the turn goes on as the turn of today: each is asked by POST and by nothing else, the store is searched today own way after the ranked search fell back, and the judge is still shown a listing; one switch, CC31_A_QUESTION_IN_BODY, read in lib/cures.js and asked at the two senders and nowhere else (unset: on); a POST is never sent to an address that holds a query',
            tOnA.filter((e) => e.who === 'rank').length >= 1 && tOnA.filter((e) => e.who === 'near').length >= 1 && tOnA.every((e) => e.method === 'POST' && e.query === '' && typeof e.body === 'string' && e.type === 'application/json')
            && tOffA.length === tOnA.length && tOffA.every((e) => e.method === 'GET' && e.query.startsWith('?q=') && e.body === null)
            && same(tOnA.map(paramsOf), tOffA.map(paramsOf))
            && tGetRun.seen.filter((e) => e.who === 'rank').length >= 1 && tGetRun.seen.filter((e) => e.who === 'near').length >= 1 && tGetRun.seen.every((e) => e.method === 'POST' && e.query === '') && tGetRun.searched >= 1 && tGetRun.listed === true && tOnRun.searched === 0
            && count(srcOf('lib/cures.js'), 'CC31_A_QUESTION_IN_BODY') === 1 && CU.cureOn('A', {}) === true && CU.cureOn('A', { CC31_A_QUESTION_IN_BODY: 'off' }) === false && CU.cureOn('A', { CC31_A_QUESTION_IN_BODY: '0' }) === false
            && count(fsvA, "cureOn('A')") === 2 && count(fsvA, "if (body !== null && url.search !== '') throw new Error('fatwa_rank_path_refused');") === 1
            && ['lib/free-brain/tools.js', 'lib/before-writing-v2.js', 'api/ask.js'].every((f) => !srcOf(f).includes("cureOn('A'")),
            ascii(JSON.stringify([tOnA.map((e) => [e.who, e.method, e.query.length]), tOffA.map((e) => [e.who, e.method, e.query.length > 0]), tGetRun.seen.map((e) => [e.who, e.method, e.query.length]), tGetRun.searched, tGetRun.listed, tOnRun.searched, count(srcOf('lib/cures.js'), 'CC31_A_QUESTION_IN_BODY'), count(fsvA, "cureOn('A')")])));
        }
      }
    }
    // ---------------------------------------------------------------- CC30 L1 (2026-12-21): THE LIBRARY'S POOL, RANKED ONCE BESIDE THE FATWAS
    // MEASURED (CC29 E4; CC30 L1): the library's engine weighs max(5 x rows asked, 50) passages for a search and returned the first four; the copy
    // of the service under _cc30 answers `pool: true` with all it weighed, at today's cost. The gather asks the pool, keeps every passage with its
    // list and place, and the turn ranks the library's passages once and cuts them with the fatwas to the judge's measure (the floors first:
    // six fatwas, four passages; then one of each in turn). A pool the service cannot answer (the service as deployed refuses the key) is
    // followed at once by today's request, and for five minutes the library is asked today's way. The switch: lib/cures.js CC30_L1_LIBRARY_POOL.
    {
      const WQL = require('./fixtures-speed-wasl.json');
      const LS = await esm('lib/lib-service.js');
      const base3 = WQL.w1.search.hits;
      // (twelve passages: the three recorded ones, each again under other ids -- the pool a search weighed, best first)
      const twelve = Array.from({ length: 12 }, (_, k) => ({ ...base3[k % 3], atom_id: String(base3[k % 3].atom_id).replace(/:(\d+)$/u, (m, n) => ':' + String(Number(n) + 100 * k).padStart(n.length, '0')) }));
      const libReply = (u, status, hits) => ({ ok: status === 200, status, url: String(u), redirected: false, headers: { get: (h) => (String(h).toLowerCase() === 'content-type' ? 'application/json' : null) },
        text: async () => JSON.stringify(status === 200 ? { ...WQL.w1.search, hits } : { error: { code: 'invalid_request' } }), json: async () => (status === 200 ? { ...WQL.w1.search, hits } : { error: { code: 'invalid_request' } }) });
      // knows: the copy (answers the pool); !knows: the service as deployed (refuses the key)
      const libStub = (knows, log = []) => async (u, init) => {
        const body = JSON.parse(String(init && init.body || '{}')); log.push(body.pool === true ? 'pool' : 'today');
        if (body.pool === true) return knows ? libReply(u, 200, twelve) : libReply(u, 400, []);
        return libReply(u, 200, twelve.slice(0, Number(body.limit) || 10));
      };
      const withL1 = async (word, fn) => { const keep = process.env.CC30_L1_LIBRARY_POOL; if (word === null) delete process.env.CC30_L1_LIBRARY_POOL; else process.env.CC30_L1_LIBRARY_POOL = word;
        try { return await fn(); } finally { if (keep === undefined) delete process.env.CC30_L1_LIBRARY_POOL; else process.env.CC30_L1_LIBRARY_POOL = keep; } };
      // the client: the key goes only where it is asked; absent, the body of before, byte for byte
      const bodies = [];
      const spy = async (u, init) => { bodies.push(String(init && init.body || '')); return libReply(u, 200, twelve.slice(0, 4)); };
      await LS.searchLibrary('x y', { flagValue: 'on', token: 't', fetchImpl: spy, limit: 4, maxCharsPerHit: 2000 });
      await LS.searchLibrary('x y', { flagValue: 'on', token: 't', fetchImpl: spy, limit: 4, maxCharsPerHit: 2000, pool: true });
      await LS.searchLibrary('x y', { flagValue: 'on', token: 't', fetchImpl: spy, limit: 4, maxCharsPerHit: 2000, pool: 'yes' });
      ok('CC30-L1a THE LIBRARY IS ASKED ITS POOL ONLY WHERE THE CALLER ASKS IT: the body carries pool: true then and only then; otherwise it is the body of before, byte for byte',
        bodies[0] === JSON.stringify({ q: 'x y', limit: 4, max_chars_per_hit: 2000 }) && bodies[1] === JSON.stringify({ q: 'x y', limit: 4, max_chars_per_hit: 2000, pool: true }) && bodies[2] === bodies[0],
        ascii(JSON.stringify(bodies.map((b) => b.length))));
      // the tool: every passage of a pool, its places written; a refused pool asked today's way at once, then the door shut
      TOOLS.__libPoolTest.open();
      const libCtx = (fetchImpl) => ({ libFlagValue: 'on', libToken: 't', fetchImpl, resultCap: 4, maxCharsPerHit: 2000, keepFullText: true, poolLibrary: true, libPool: { lists: 0, seen: new Map() }, libPoolCounts: { asked: 0, fellBack: 0, closed: 0 },
        table: { rows: [], add(row) { this.rows.push(row); return row; }, byRef() { return null; } }, spend: [], degraded: [], failures: {} });
      const logU = []; const cU = libCtx(libStub(true, logU));
      const used = await TOOLS.runTool('search_library', { query: 'x y' }, cU);
      const logR = []; const cR = libCtx(libStub(false, logR));
      const refused = await TOOLS.runTool('search_library', { query: 'x y' }, cR);
      const logS = []; const cS = libCtx(libStub(true, logS));
      const shut = await TOOLS.runTool('search_library', { query: 'x y' }, cS);
      TOOLS.__libPoolTest.open();
      ok('CC30-L1b THE TOOL KEEPS EVERY PASSAGE OF A POOL AND SAYS WHERE EACH STOOD: twelve rows, not four, each written in the pool with its list and its place; where the service refuses the pool, today\'s request at once in the same call (four rows), the door then shut: the next search is asked today\'s way at once, and each is counted',
        used.libPool === 'used' && used.added.length === 12 && JSON.stringify(logU) === '["pool"]' && cU.libPool.lists === 1 && cU.libPool.seen.size === 12
        && twelve.every((h, k) => JSON.stringify(cU.libPool.seen.get('lib:' + h.atom_id)) === JSON.stringify([[1, k + 1]])) && cU.libPoolCounts.asked === 1 && cU.libPoolCounts.fellBack === 0
        && !refused.libPool && refused.added.length === 4 && JSON.stringify(logR) === '["pool","today"]' && cR.libPoolCounts.asked === 1 && cR.libPoolCounts.fellBack === 1 && cR.libPool.lists === 0
        && !shut.libPool && shut.added.length === 4 && JSON.stringify(logS) === '["today"]' && cS.libPoolCounts.closed === 1 && cS.libPoolCounts.asked === 0,
        ascii(JSON.stringify({ used: used.added.length, logU, refused: refused.added.length, logR, countsR: cR.libPoolCounts, shut: shut.added.length, logS, countsS: cS.libPoolCounts })));
      // the cut: the passages a search keeps today stay, as the turn's rows of today; the fatwas are cut as before; the pool's further passages,
      // ranked once, take what the request still holds, best first, right after the last library row of today
      const fx = (id) => ({ kind: 'fatwa', recordId: 'fatwa:t:' + id, title: 'f' + id, text: 'x', passage: 'x', url: 'https://binbaz.org.sa/fatwas/' + id });
      const bx = (id, text = 'y') => ({ kind: 'lib_book', recordId: 'lib:' + id, title: 'b' + id, bookTitle: 'b' + id, text, passage: text });
      const enc = (id) => ({ kind: 'encyclopedia', recordId: 'enc:' + id, title: 'e' + id, text: 'z', passage: 'z' });
      const poolL = (prefix, lists, caps = []) => { const seen = new Map(); lists.forEach((l, n) => l.forEach((id, at) => { const k = prefix + id; const w = seen.get(k) || []; w.push([n + 1, at + 1]); seen.set(k, w); }));
        return { lists: lists.length, seen, caps: [0, ...caps] }; };
      const fIds = Array.from({ length: 20 }, (_, k) => 'F' + k); const bIds = Array.from({ length: 20 }, (_, k) => 'B' + k);
      // (the library's first search keeps four today; a second search keeps one: B0, and puts B12 and B9 after it -- two searches found them)
      const libPools = [poolL('lib:', [bIds, ['B0', 'B12', 'B9']], [4, 1])];
      const rowsL = [...fIds.map((id) => fx(id)), enc(1), bx('B9'), ...['B0', 'B1', 'B2', 'B3'].map((id) => bx(id)), ...bIds.filter((id) => !['B0', 'B1', 'B2', 'B3', 'B9'].includes(id)).map((id) => bx(id)), enc(2)];
      const cutL = BW2.bw2FatwaCut(rowsL, [poolL('fatwa:t:', [fIds])], { question: 'q', libraryPools: libPools });
      const titlesL = cutL.rows.map((r) => r.title);
      const noLib = BW2.bw2FatwaCut(rowsL, [poolL('fatwa:t:', [fIds])], { question: 'q' });
      // (35 rows: two others and today's four, twenty fatwas, then nine further passages -- B9 and B12 first, found by two searches, then the first search's order)
      const expectL = [...fIds.map((id) => 'f' + id), 'e1', 'bB0', 'bB1', 'bB2', 'bB3', 'bB9', 'bB12', 'bB4', 'bB5', 'bB6', 'bB7', 'bB8', 'bB10', 'bB11', 'e2'];
      ok('CC30-L1c THE LIBRARY\'S FURTHER PASSAGES TAKE WHAT THE JUDGE\'S REQUEST STILL HOLDS: the passages a search keeps today stay in their places, counted first; the fatwas are cut as before; the pool\'s further passages, ranked once (two searches before one), fill what is left, best first, right after the last library row of today; with no library pool, the cut of before',
        JSON.stringify(titlesL) === JSON.stringify(expectL) && cutL.libPooled === 16 && cutL.libCut === 7 && cutL.pooled === 20 && cutL.cut === 0
        && JSON.stringify(noLib.rows.map((r) => r.title)) === JSON.stringify([...fIds.slice(0, BW2.BW2_F3_JUDGE_ROWS - 22).map((id) => 'f' + id), ...rowsL.slice(20).map((r) => r.title)]) && noLib.libPooled === 0, // (no pool: 22 other rows, the fatwas fill the 13 left)
        ascii(JSON.stringify({ titles: titlesL.slice(20), libPooled: cutL.libPooled, libCut: cutL.libCut })));
      // (L1f) the takhrij lookup's passage, which a search of the turn also weighed below its cap (B15 is a further passage of the first search)
      const takhrijRow = { ...bx('B15'), takhrijBeforeWriting: true };
      const cutK = BW2.bw2FatwaCut([...rowsL, takhrijRow], [poolL('fatwa:t:', [fIds])], { question: 'q', libraryPools: libPools });
      ok('CC30-L1f A PASSAGE THE TAKHRIJ LOOKUP BROUGHT IS NEVER A FURTHER PASSAGE: the ladder\'s passage of the asked hadith stays the turn\'s row, in its place, though a search of the turn weighed the same passage below its cap; it is counted with the turn\'s other rows and the further passages fill what is left (one fewer), after it',
        cutK.rows.filter((r) => r === takhrijRow).length === 1 && cutK.rows.indexOf(takhrijRow) === cutK.rows.length - 9 && cutK.libPooled === 16 && cutK.libCut === 8 && cutK.pooled === 20 && cutK.cut === 0 && cutK.rows.length === BW2.BW2_F3_JUDGE_ROWS,
        ascii(JSON.stringify({ rows: cutK.rows.length, at: cutK.rows.indexOf(takhrijRow), libPooled: cutK.libPooled, libCut: cutK.libCut })));
      // the gather and the turn: the pool kept and ranked; the switch off, today's caps and today's body
      const gatherL = (word, knows, log) => withL1(word, () => BW2.gatherBw2({ question: WQL.w1.question, budgetMs: 5000, libFlagValue: 'on', libToken: 't', poolFatwas: false, rankFatwas: false,
        deps: { runTool: (name, input, ctx) => (name === 'search_library' ? TOOLS.runTool(name, input, { ...ctx, fetchImpl: libStub(knows, log) }) : Promise.resolve({ text: '', added: [], calls: 0 })),
          searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, scholarBooksOf: async () => null } }));
      TOOLS.__libPoolTest.open();
      const gLog = []; const gOn = await gatherL(null, true, gLog);
      TOOLS.__libPoolTest.open();
      const gLogOff = []; const gOff = await gatherL('off', true, gLogOff);
      TOOLS.__libPoolTest.open();
      const gLogR = []; const gR = await gatherL(null, false, gLogR);
      TOOLS.__libPoolTest.open();
      const libIds = (g) => g.results.library.map((r) => r.recordId);
      // (a part's phrases asked of the library: each keeps its pool, as the turn's own searches do; two a phrase with the switch off)
      const emptyL = { report: Object.fromEntries(BW2.BW2_SOURCES.map((name) => [name, { ms: 0, hits: 0, timedOut: false }])), results: Object.fromEntries(BW2.BW2_SOURCES.map((name) => [name, []])) };
      const phraseL = (word) => withL1(word, () => BW2.gatherBw2({ question: WQL.w1.question, budgetMs: 5000, libFlagValue: 'on', libToken: 't', poolFatwas: false, rankFatwas: false, phraseLibrary: true, partForm: 'phrase', reuse: emptyL,
        plan: { parts: [{ text: WQL.w1.question, title: '', query: '', fatwaQuery: '', phrases: ['phrase one', 'phrase two'] }], chapter: null, single: null },
        deps: { runTool: (name, input, ctx) => (name === 'search_library' ? TOOLS.runTool(name, input, { ...ctx, fetchImpl: libStub(true) }) : Promise.resolve({ text: '', added: [], calls: 0 })),
          searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, scholarBooksOf: async () => null } }));
      TOOLS.__libPoolTest.open();
      const phOn = await phraseL(null);
      TOOLS.__libPoolTest.open();
      const phOff = await phraseL('off');
      TOOLS.__libPoolTest.open();
      const phIds = (g) => [...new Set((g && g.parts && g.parts[0] ? g.parts[0].rows : []).filter((r) => r.kind === 'lib_book').map((r) => r.recordId))];
      ok('CC30-L1d THE GATHER ASKS THE LIBRARY ITS POOL AND KEEPS IT WHOLE: every library search carries the key, the twelve passages reach the turn (no cap of four), each in the gather\'s pool; with the switch off, no key and today\'s caps; where the service refuses the key, today\'s request and today\'s caps',
        gLog.length >= 1 && gLog.every((w) => w === 'pool') && libIds(gOn).length === 12 && (gOn.libraryPools || []).length === 1 && gOn.libraryPools[0].lists === gLog.length && gOn.libraryPools[0].caps.filter((c) => Number.isInteger(c) && c > 0).length === gLog.length && gOn.libraryPools[0].caps[1] === BW2.BW2_CAPS.library && gOn.libPoolCounts.asked === gLog.length
        && gLogOff.every((w) => w === 'today') && libIds(gOff).length <= BW2.BW2_CAPS.library && (gOff.libraryPools || []).length === 0
        && JSON.stringify(libIds(gR)) === JSON.stringify(libIds(gOff)) && gR.libPoolCounts.fellBack >= 1 && gR.libPoolCounts.fellBack + gR.libPoolCounts.closed === gLogOff.length
        && phIds(phOn).length === 12 && phIds(phOff).length === BW2.BW2_PHRASE_ROWS,
        ascii(JSON.stringify({ log: gLog.length, on: libIds(gOn).length, lists: gOn.libraryPools && gOn.libraryPools[0] && gOn.libraryPools[0].lists, off: libIds(gOff).length, logOff: gLogOff.length, r: libIds(gR).length, countsR: gR.libPoolCounts, phOn: phIds(phOn).length, phOff: phIds(phOff).length })));
      // (L1e) through the turn: the judge is shown the library's passages ranked once and cut, and the [bw2] line counts them; off, the turn of before
      const SSEL = await esm('lib/finalized-sse-writer.js');
      const ASKL = await esm('api/ask.js');
      const turnL = (word) => withL1(word, async () => {
        const t = { writes: [], ended: 0, headers: {}, statusCode: 200, status(c) { this.statusCode = c; return this; }, setHeader(k, v) { this.headers[k] = v; }, write(c) { this.writes.push(String(c)); return true; }, end() { this.ended += 1; }, flushHeaders() {} };
        const facade = SSEL.createFinalizedSseResponse(t, { finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [] }) });
        let listing = '';
        const out = await BW2.runBw2Turn({
          question: WQL.w1.question, messages: [{ role: 'user', content: WQL.w1.question }], wire: BW2.createBw2Wire(facade), band: 'adult', libFlagValue: 'on', libToken: 't',
          cards: { buildSourceTag: ASKL.buildSourceTag, buildBookTag: ASKL.buildBookTag, encyclopediaCards: false, max: 3 },
          env: { ...process.env, CC30_F2_ANY_WORD: 'off' },
          deps: {
            runTool: (name, input, ctx) => (name === 'search_library' ? TOOLS.runTool(name, input, { ...ctx, fetchImpl: libStub(true) }) : Promise.resolve({ text: '', added: [], calls: 0 })),
            searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, warmEncyclopedia: () => true,
            ask: async ({ user }) => { listing = user; const d = {}; for (const m of user.matchAll(/^\[(\d+)\] /gmu)) d[m[1]] = 1; return JSON.stringify({ d }); },
            callWriter: async ({ onText }) => { onText('x [[1]].'); return { stop_reason: 'end_turn', usage: {} }; },
          },
        });
        return { out, listing };
      });
      TOOLS.__libPoolTest.open();
      const tlOn = await turnL(null);
      TOOLS.__libPoolTest.open();
      const tlOff = await turnL('off');
      TOOLS.__libPoolTest.open();
      const booksShown = (t) => [...String(t.listing).matchAll(/^\[\d+\] book: /gmu)].length;
      ok('CC30-L1e THE JUDGE IS SHOWN THE LIBRARY\'S PASSAGES RANKED ONCE AND CUT: through the turn, more than today\'s four when the request can hold them, and the [bw2] line counts the searches asked for their pool and the further passages ranked and cut; with the switch off, the four of before and no count',
        booksShown(tlOn) > BW2.BW2_CAPS.library && tlOn.out.telemetry.libPooled === 12 - BW2.BW2_CAPS.library && tlOn.out.telemetry.libCut === 12 - booksShown(tlOn) && tlOn.out.telemetry.libPoolAsked >= 1 && tlOn.out.telemetry.libPoolFellBack === 0
        && booksShown(tlOff) <= BW2.BW2_CAPS.library && tlOff.out.telemetry.libPooled === 0 && tlOff.out.telemetry.libPoolAsked === 0,
        ascii(JSON.stringify({ on: booksShown(tlOn), off: booksShown(tlOff), t: [tlOn.out.telemetry.libPoolAsked, tlOn.out.telemetry.libPooled, tlOn.out.telemetry.libCut], tOff: [tlOff.out.telemetry.libPoolAsked, tlOff.out.telemetry.libPooled] })));
      // ---------------------------------------------------------------- CC31 B (2026-12-22): THE POOL KEY IS SENT ONCE WHILE NOTHING IS KNOWN OF THE LIBRARY
      // MEASURED (LIVE15, LIVE16: libPoolFellBack 2 on every gather turn): the library as deployed refuses the key (400) and each library search
      // of a gather asks again today's way in the same call. The five minutes were already kept (CC30 L1b); a gather starts its library searches
      // side by side, each read the door as open before any had been refused, and each sent the key. Told `libPoolOnce`, one search alone sends
      // it while nothing is known and those that start meanwhile wait for its word; the [bw2] line counts the keys not sent.
      {
        const withB = async (word, fn) => { const keep = process.env.CC31_B_POOL_MEMORY; if (word === null) delete process.env.CC31_B_POOL_MEMORY; else process.env.CC31_B_POOL_MEMORY = word;
          try { return await fn(); } finally { if (keep === undefined) delete process.env.CC31_B_POOL_MEMORY; else process.env.CC31_B_POOL_MEMORY = keep; } };
        const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
        // a stand-in library that takes time to answer: `log` holds what was asked as it is asked, and a dot as each answer goes out
        const libSlow = (knows, log, ms = 40) => async (u, init) => {
          const body = JSON.parse(String(init && init.body || '{}')); log.push(body.pool === true ? 'pool' : 'today');
          await new Promise((resolve) => setTimeout(resolve, ms)); log.push('.');
          if (body.pool === true) return knows ? libReply(u, 200, twelve) : libReply(u, 400, []);
          return libReply(u, 200, twelve.slice(0, Number(body.limit) || 10));
        };
        const sideBySide = async (knows, once, { n = 2, log = [], signals = [] } = {}) => {
          const ctxs = Array.from({ length: n }, (_x, k) => ({ ...libCtx(libSlow(knows, log)), libPoolOnce: once, ...(signals[k] ? { signal: signals[k] } : {}) }));
          // (a search that never ends is a row's red and not a guard that hangs: three seconds, then the searches are told as not ended)
          const outs = await Promise.race([Promise.all(ctxs.map((c) => TOOLS.runTool('search_library', { query: 'x y' }, c))), new Promise((resolve) => setTimeout(() => resolve(null), 3000))]);
          if (!outs) { TOOLS.__libPoolTest.open(); return { log: log.join(' ') + ' NOT_ENDED', rows: [], pooled: [], counts: [] }; }
          return { log: log.join(' '), rows: outs.map((o) => (o && Array.isArray(o.added) ? o.added.length : -1)), pooled: outs.map((o) => (o && o.libPool === 'used' ? 1 : 0)), counts: ctxs.map((c) => [c.libPoolCounts.asked, c.libPoolCounts.fellBack, c.libPoolCounts.closed]) };
        };
        TOOLS.__libPoolTest.open();
        const refOnce = await sideBySide(false, true);
        TOOLS.__libPoolTest.open();
        const refToday = await sideBySide(false, false);
        TOOLS.__libPoolTest.open();
        ok('CC31-Ba A LIBRARY THAT REFUSES THE KEY IS SENT IT ONCE: two library searches side by side, nothing yet known of the library -- told to send it once, ONE search sends the key, and when it is refused both ask the way of today at once (the search that waited does not wait for the other search own second request), four rows each, the waiting search counted as a key not sent; not told (the switch off), each sends the key and each falls back, as CC30 did',
          refOnce.log === 'pool . today today . .' && same(refOnce.rows, [4, 4]) && same(refOnce.counts, [[1, 1, 0], [0, 0, 1]])
          && refToday.log.startsWith('pool pool . ') && refToday.log.split(' ').filter((w) => w === 'pool').length === 2 && refToday.log.split(' ').filter((w) => w === 'today').length === 2 && same(refToday.rows, [4, 4]) && same(refToday.counts, [[1, 1, 0], [1, 1, 0]]),
          ascii(JSON.stringify([refOnce, refToday])));
        TOOLS.__libPoolTest.open();
        const accLog = [];
        const accFirst = await sideBySide(true, true, { log: accLog });
        const accNext = await sideBySide(true, true, { log: accLog });
        TOOLS.__libPoolTest.open();
        const accToday = await sideBySide(true, false);
        TOOLS.__libPoolTest.open();
        ok('CC31-Bb A LIBRARY THAT TAKES THE KEY IS ASKED AS CC30 ASKS IT: both searches send the key and both keep their pool of twelve -- while nothing is known the second waits for the first word and then sends it; once the library has taken the key no search waits (the next two are both asked before either is answered); not told, both at once as CC30',
          accFirst.log === 'pool . pool .' && same(accFirst.rows, [12, 12]) && same(accFirst.pooled, [1, 1]) && same(accFirst.counts, [[1, 0, 0], [1, 0, 0]])
          && accNext.log === 'pool . pool . pool pool . .' && same(accNext.pooled, [1, 1]) && same(accNext.counts, [[1, 0, 0], [1, 0, 0]])
          && accToday.log === 'pool pool . .' && same(accToday.pooled, [1, 1]),
          ascii(JSON.stringify([accFirst, accNext, accToday])));
        // five minutes of an injected clock
        const realNow = Date.now; let skew = 0;
        let clock = null;
        try {
          Date.now = () => realNow() + skew;
          TOOLS.__libPoolTest.open();
          const first = await sideBySide(false, true);
          const soon = await sideBySide(false, true);
          skew = TOOLS.LIB_POOL_CLOSED_MS - 2000;
          const almost = await sideBySide(false, true);
          skew = TOOLS.LIB_POOL_CLOSED_MS + 2000;
          const after = await sideBySide(false, true);
          const afterSoon = await sideBySide(false, true);
          clock = { first, soon, almost, after, afterSoon };
        } finally { Date.now = realNow; }
        TOOLS.__libPoolTest.open();
        ok('CC31-Bc THE NEXT TURNS DO NOT SEND THE KEY UNTIL FIVE MINUTES HAVE PASSED: after a refusal the next searches ask the way of today at once and each is counted as a key not sent -- at once, and two seconds short of five minutes of an injected clock; two seconds past them ONE search sends the key again (refused: the door shut again, and the searches after it send none)',
          !!clock && clock.first.log === 'pool . today today . .'
          && clock.soon.log === 'today today . .' && same(clock.soon.counts, [[0, 0, 1], [0, 0, 1]]) && same(clock.soon.rows, [4, 4])
          && clock.almost.log === 'today today . .' && same(clock.almost.counts, [[0, 0, 1], [0, 0, 1]])
          && clock.after.log === 'pool . today today . .' && same(clock.after.counts, [[1, 1, 0], [0, 0, 1]])
          && clock.afterSoon.log === 'today today . .',
          ascii(JSON.stringify(clock)));
        // the library took the key, then refuses it: after the five minutes ONE search asks again
        let turned = null;
        try {
          skew = 0; Date.now = () => realNow() + skew;
          TOOLS.__libPoolTest.open();
          const took = await sideBySide(true, true);
          const refusedNow = await sideBySide(false, true);
          skew = TOOLS.LIB_POOL_CLOSED_MS + 2000;
          const later = await sideBySide(false, true);
          turned = { took, refusedNow, later };
        } finally { Date.now = realNow; }
        TOOLS.__libPoolTest.open();
        ok('CC31-Bh A LIBRARY THAT TOOK THE KEY AND THEN REFUSES IT IS ASKED ONCE AFTER THE FIVE MINUTES: while the library is known to take the key no search waits, so the two searches that meet the refusal both sent it (as CC30); the refusal is remembered, and two seconds past the five minutes ONE search sends the key and the other waits for its word',
          !!turned && same(turned.took.pooled, [1, 1]) && turned.refusedNow.log.startsWith('pool pool . ') && same(turned.refusedNow.counts, [[1, 1, 0], [1, 1, 0]])
          && turned.later.log === 'pool . today today . .' && same(turned.later.counts, [[1, 1, 0], [0, 0, 1]]),
          ascii(JSON.stringify(turned)));
        const gone = new AbortController(); gone.abort();
        const left = await sideBySide(false, true, { signals: [gone.signal] });
        TOOLS.__libPoolTest.open();
        ok('CC31-Bd A SEARCH THAT WAS ABANDONED SAYS NOTHING OF THE LIBRARY: where the search that was asking has been left by its own caller, the door is not shut by it and the search that waited asks in its place -- it sends the key itself, is refused, and asks the way of today (four rows)',
          left.rows[1] === 4 && same(left.counts[1], [1, 1, 0]) && left.counts[0][1] === 0,
          ascii(JSON.stringify(left)));
        // the gather tells the tool; the switch off is CC30
        const gatherB = (word, knows, log) => withB(word, () => BW2.gatherBw2({ question: WQL.w1.question, budgetMs: 5000, libFlagValue: 'on', libToken: 't', poolFatwas: false, rankFatwas: false,
          plan: { parts: [{ text: 'part one', title: '', query: 'part one', fatwaQuery: '' }, { text: 'part two', title: '', query: 'part two', fatwaQuery: '' }], chapter: null, single: null },
          deps: { runTool: (name, input, ctx) => (name === 'search_library' ? TOOLS.runTool(name, input, { ...ctx, fetchImpl: libSlow(knows, log, 20) }) : Promise.resolve({ text: '', added: [], calls: 0 })),
            searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, scholarBooksOf: async () => null } }));
        const keys = (log) => log.filter((w) => w === 'pool').length; const todays = (log) => log.filter((w) => w === 'today').length;
        TOOLS.__libPoolTest.open();
        const gbLog = []; const gbOn = await gatherB(null, false, gbLog);
        TOOLS.__libPoolTest.open();
        const gbLogOff = []; const gbOff = await gatherB('off', false, gbLogOff);
        TOOLS.__libPoolTest.open();
        const gbLogAcc = []; const gbAcc = await gatherB(null, true, gbLogAcc);
        TOOLS.__libPoolTest.open();
        const gbLogAccOff = []; const gbAccOff = await gatherB('off', true, gbLogAccOff);
        TOOLS.__libPoolTest.open();
        const idsB = (g) => JSON.stringify(g.results.library.map((r) => r.recordId));
        ok('CC31-Be THE GATHER TELLS ITS LIBRARY SEARCHES: against a library that refuses the key a gather of a question and two parts sends the key ONCE and asks every search the way of today -- the same searches and the same rows as with the switch off, which sends the key once for every search that starts before the first refusal; the gather counts the keys not sent; against a library that takes the key every search carries it, with the switch on and off, and the rows are the same',
          keys(gbLog) === 1 && todays(gbLog) === todays(gbLogOff) && keys(gbLogOff) >= 2 && idsB(gbOn) === idsB(gbOff)
          && gbOn.libPoolCounts.asked === 1 && gbOn.libPoolCounts.fellBack === 1 && gbOn.libPoolCounts.closed === todays(gbLog) - 1
          && gbOff.libPoolCounts.asked === keys(gbLogOff) && gbOff.libPoolCounts.fellBack === keys(gbLogOff)
          && todays(gbLogAcc) === 0 && keys(gbLogAcc) === keys(gbLogAccOff) && keys(gbLogAcc) >= 2 && idsB(gbAcc) === idsB(gbAccOff) && gbAcc.libPoolCounts.asked === keys(gbLogAcc) && gbAcc.libPoolCounts.closed === 0,
          ascii(JSON.stringify({ on: [keys(gbLog), todays(gbLog), gbOn.libPoolCounts], off: [keys(gbLogOff), todays(gbLogOff), gbOff.libPoolCounts], acc: [keys(gbLogAcc), todays(gbLogAcc), gbAcc.libPoolCounts], accOff: [keys(gbLogAccOff), gbAccOff.libPoolCounts] })));
        // through the turn: the count on the turn's own record, and the line of the handler
        const turnB = (word, knows) => withB(word, async () => {
          const t = { writes: [], ended: 0, headers: {}, statusCode: 200, status(c) { this.statusCode = c; return this; }, setHeader(k, v) { this.headers[k] = v; }, write(c) { this.writes.push(String(c)); return true; }, end() { this.ended += 1; }, flushHeaders() {} };
          const facade = SSEL.createFinalizedSseResponse(t, { finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [] }) });
          const out = await BW2.runBw2Turn({
            question: WQL.w1.question, messages: [{ role: 'user', content: WQL.w1.question }], wire: BW2.createBw2Wire(facade), band: 'adult', libFlagValue: 'on', libToken: 't',
            cards: { buildSourceTag: ASKL.buildSourceTag, buildBookTag: ASKL.buildBookTag, encyclopediaCards: false, max: 3 },
            env: { ...process.env, CC30_F2_ANY_WORD: 'off' },
            deps: {
              runTool: (name, input, ctx) => (name === 'search_library' ? TOOLS.runTool(name, input, { ...ctx, fetchImpl: libStub(knows) }) : Promise.resolve({ text: '', added: [], calls: 0 })),
              searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, warmEncyclopedia: () => true,
              ask: async ({ user }) => { const d = {}; for (const m of user.matchAll(/^\[(\d+)\] /gmu)) d[m[1]] = 1; return JSON.stringify({ d }); },
              callWriter: async ({ onText }) => { onText('x [[1]].'); return { stop_reason: 'end_turn', usage: {} }; },
            },
          });
          return out.telemetry;
        });
        TOOLS.__libPoolTest.open();
        const tb1 = await turnB(null, false);
        const tb2 = await turnB(null, false);
        TOOLS.__libPoolTest.open();
        const tbOff = await turnB('off', false);
        TOOLS.__libPoolTest.open();
        const tbAcc = await turnB(null, true);
        TOOLS.__libPoolTest.open();
        const askSrc = require('fs').readFileSync(path.join(REPO, 'api/ask.js'), 'utf8');
        ok('CC31-Bf THE TURN COUNTS THE KEYS NOT SENT: against a library that refuses the key the first turn asks for the pool once and falls back once, and the next turn, inside the five minutes, asks for none and counts every library search as a key not sent; a library that takes the key counts none; with the switch off the turn record holds no such count, and the handler line names it only where the turn record holds it',
          tb1.libPoolAsked === 1 && tb1.libPoolFellBack === 1 && Number.isInteger(tb1.libPoolClosed)
          && tb2.libPoolAsked === 0 && tb2.libPoolFellBack === 0 && tb2.libPoolClosed >= 1 && tb2.libPoolClosed === tb1.libPoolClosed + 1
          && tbAcc.libPoolClosed === 0 && tbAcc.libPoolAsked >= 1 && tbAcc.libPoolFellBack === 0
          && !('libPoolClosed' in tbOff) && tbOff.libPoolAsked === tbOff.libPoolFellBack && tbOff.libPoolAsked >= 1
          && askSrc.split("...(Number.isInteger(t.libPoolClosed) ? { libPoolClosed: t.libPoolClosed } : {}),").length === 2,
          ascii(JSON.stringify({ t1: [tb1.libPoolAsked, tb1.libPoolFellBack, tb1.libPoolClosed], t2: [tb2.libPoolAsked, tb2.libPoolFellBack, tb2.libPoolClosed], acc: [tbAcc.libPoolAsked, tbAcc.libPoolFellBack, tbAcc.libPoolClosed], off: [tbOff.libPoolAsked, tbOff.libPoolFellBack, tbOff.libPoolClosed] })));
        const CURES_B = await esm('lib/cures.js');
        ok('CC31-Bg THE SWITCH AND THE FIVE MINUTES: the row is CC31_B_POOL_MEMORY, on where it is not set, off by off, false and 0; a refusal is remembered for five minutes',
          TOOLS.LIB_POOL_CLOSED_MS === 5 * 60 * 1000 && CURES_B.CURES.B && CURES_B.CURES.B.row === 'CC31_B_POOL_MEMORY' && CURES_B.cureOn('B', {}) === true && ['off', 'false', '0'].every((v) => CURES_B.cureOn('B', { CC31_B_POOL_MEMORY: v }) === false));
      }
      // ---------------------------------------------------------------- CC30 L2 (2026-12-21): THE PHRASES' LIBRARY PASSAGES TAKE THE MEASURE BY TURNS
      // MEASURED (CC30 L2, l2/g on Q): counted with the turn's other rows, ahead of the fatwas, the passages the phrases brought from the library
      // showed the judge a very-case library passage for 27 questions of 32 against 17 and left it a very-case fatwa for 20 against 24, the
      // request at up to 42 rows. Now they are ranked once by their own lists and take the judge's measure by turns with the fatwas above the
      // fatwas' floor of six: a passage, a fatwa, a passage ... each only while the request holds it. A passage one of the turn's own searches
      // keeps today stays a row of today whoever else brought it, and so does a passage of the takhrij lookup.
      {
        const eN = (from, n) => Array.from({ length: n }, (_, k) => enc(from + k));
        const titles = (cut) => cut.rows.map((r) => r.title);
        const fPool = () => [poolL('fatwa:t:', [fIds])];
        // three phrases, two passages each; P1 stands second in two lists -- ranked first; then the first of each phrase, then P3
        const phrasePool = poolL('lib:', [['P0', 'P1'], ['P2', 'P3'], ['P4', 'P1']]);
        // (22 other rows: 18 of the encyclopedia and the library's four of today, asked today's way -- no pool holds them)
        const rowsT = [...fIds.map((id) => fx(id)), ...eN(1, 9), ...['B0', 'B1', 'B2', 'B3'].map((id) => bx(id)), ...['P0', 'P2', 'P4', 'P1', 'P3'].map((id) => bx(id)), ...eN(10, 9)];
        const ownT = new Set(['B0', 'B1', 'B2', 'B3'].map((id) => 'lib:' + id));
        const cutT = BW2.bw2FatwaCut(rowsT, fPool(), { question: 'q', phrasePools: [phrasePool], ownLibraryIds: ownT });
        const expectT = [...fIds.slice(0, 9).map((id) => 'f' + id), ...eN(1, 9).map((r) => r.title), 'bB0', 'bB1', 'bB2', 'bB3', 'bP0', 'bP2', 'bP4', 'bP1', ...eN(10, 9).map((r) => r.title)];
        // (with no places given the phrases' passages are five more of the turn's other rows, as part P built them: 27 other rows, the fatwas fill the 8 left)
        const cutN = BW2.bw2FatwaCut(rowsT, fPool(), { question: 'q' });
        // (a passage of the takhrij lookup with a phrase's record: the turn's row, one more of the other rows -- one phrase passage fewer fits)
        const takhrijP = { ...bx('P0'), takhrijBeforeWriting: true };
        const cutTk = BW2.bw2FatwaCut([...rowsT, takhrijP], fPool(), { question: 'q', phrasePools: [phrasePool], ownLibraryIds: ownT });
        // (a passage the turn's own search brought today's way, which a phrase also put first: a row of today -- one phrase passage, P1, is ranked)
        const cutOwn = BW2.bw2FatwaCut(rowsT, fPool(), { question: 'q', phrasePools: [poolL('lib:', [['B2', 'P1']])], ownLibraryIds: ownT });
        ok('CC30-L2a THE PHRASES\' LIBRARY PASSAGES AND THE FATWAS TAKE THE JUDGE\'S MEASURE BY TURNS: after the fatwas\' floor of six, a passage a phrase brought (ranked once by the phrases\' own lists: one two phrases brought before one a single phrase put first), then a fatwa, each while the request holds it -- 35 rows: nine fatwas and four of the five passages, each passage in its place (where three fit, the one two phrases brought is among them and the first of the third phrase is not); with no places given, the cut of before (the passages among the turn\'s other rows); a passage of the takhrij lookup and a passage the turn\'s own search keeps today are the turn\'s rows whoever else brought them',
          JSON.stringify(titles(cutT)) === JSON.stringify(expectT) && cutT.pooled === 20 && cutT.cut === 11 && cutT.phrasePooled === 5 && cutT.phraseCut === 1 && cutT.rows.length === BW2.BW2_F3_JUDGE_ROWS
          && JSON.stringify(titles(cutN)) === JSON.stringify([...fIds.slice(0, 8).map((id) => 'f' + id), ...rowsT.slice(20).map((r) => r.title)]) && cutN.phrasePooled === 0 && cutN.phraseCut === 0
          && cutTk.rows.includes(takhrijP) && cutTk.phrasePooled === 5 && cutTk.phraseCut === 2 && cutTk.rows.length === BW2.BW2_F3_JUDGE_ROWS && titles(cutTk).includes('bP1') && !titles(cutTk).includes('bP4')
          && cutOwn.phrasePooled === 1 && cutOwn.phraseCut === 0 && titles(cutOwn).includes('bB2') && titles(cutOwn).filter((t) => /^f/u.test(t)).length === 8,
          ascii(JSON.stringify({ t: titles(cutT).filter((t) => /^b/u.test(t)), f: titles(cutT).filter((t) => /^f/u.test(t)).length, counts: [cutT.cut, cutT.phrasePooled, cutT.phraseCut], n: titles(cutN).filter((t) => /^f/u.test(t)).length, tk: [cutTk.phrasePooled, cutTk.phraseCut], own: [cutOwn.phrasePooled, cutOwn.phraseCut] })));
        // the pool on: the turn's own search weighed B0..B5 and keeps four today (B4, B5 further passages); the phrases' own gather weighed P0 P1 P9 /
        // P2 P3 / B2 P1 and keeps two a phrase (P9 a further passage); B2 is a row of today that a phrase also put first
        const ownPool = poolL('lib:', [['B0', 'B1', 'B2', 'B3', 'B4', 'B5']], [4]);
        const phraseOwnPool = poolL('lib:', [['P0', 'P1', 'P9'], ['P2', 'P3'], ['B2', 'P1']], [2, 2, 2]);
        const phrasePoolM = poolL('lib:', [['P0', 'P1'], ['P2', 'P3'], ['B2', 'P1']]);
        const rowsM = [...fIds.map((id) => fx(id)), ...eN(1, 10), ...['B0', 'B1', 'B2', 'B3', 'B4', 'B5'].map((id) => bx(id)), ...['P0', 'P2', 'P1', 'P3', 'P9'].map((id) => bx(id)), ...eN(11, 10)];
        const ownM = new Set(['B0', 'B1', 'B2', 'B3', 'B4', 'B5'].map((id) => 'lib:' + id));
        const cutM = BW2.bw2FatwaCut(rowsM, fPool(), { question: 'q', libraryPools: [ownPool, phraseOwnPool], phrasePools: [phrasePoolM], phraseLibraryPools: [phraseOwnPool], ownLibraryIds: ownM });
        const expectM = [...fIds.slice(0, 8).map((id) => 'f' + id), ...eN(1, 10).map((r) => r.title), 'bB0', 'bB1', 'bB2', 'bB3', 'bP0', 'bP2', 'bP1', ...eN(11, 10).map((r) => r.title)];
        // (B4 is a further passage of the turn's own search; a phrase put it first: it is the phrase's passage, by turns, not one of what is left)
        const cutM2 = BW2.bw2FatwaCut(rowsM, fPool(), { question: 'q', libraryPools: [ownPool, phraseOwnPool], phrasePools: [poolL('lib:', [['B4', 'P0']])], phraseLibraryPools: [phraseOwnPool], ownLibraryIds: ownM });
        ok('CC30-L2b WITH THE LIBRARY\'S POOL ON THE SAME RULE HOLDS: the rows of today are those the turn\'s OWN searches keep (the caps of the phrases\' own gather make no passage a row of today); a row of today a phrase also put first stays a row of today; the phrases\' two passages each take the measure by turns with the fatwas; and the further passages -- the own search\'s and the phrases\' third -- take only what is left after both (here nothing); a passage the turn\'s own search weighed below its cap, which a phrase put first, is the phrase\'s passage -- it takes its turn, and when the phrases have no more the fatwas go on',
          JSON.stringify(titles(cutM)) === JSON.stringify(expectM) && cutM.cut === 12 && cutM.phrasePooled === 4 && cutM.phraseCut === 1 && cutM.libPooled === 3 && cutM.libCut === 3
          && cutM2.phrasePooled === 2 && cutM2.phraseCut === 0 && cutM2.libPooled === 5 && cutM2.cut === 11 && titles(cutM2).includes('bB4') && titles(cutM2).includes('bP0') && cutM2.rows.length === BW2.BW2_F3_JUDGE_ROWS,
          ascii(JSON.stringify({ b: titles(cutM).filter((t) => /^b/u.test(t)), f: titles(cutM).filter((t) => /^f/u.test(t)).length, counts: [cutM.cut, cutM.phrasePooled, cutM.phraseCut, cutM.libPooled, cutM.libCut] })));
        // the request full by its characters: 19 wide rows of the encyclopedia (a window of 900 each), the six fatwas of the floor, the library's row
        // of today -- over 17,100 characters; a phrase's wide passage does not fit, the own search's further passage (one character) does
        const wideText = 'w '.repeat(700);
        const wideEnc = Array.from({ length: 19 }, (_, k) => ({ ...enc(100 + k), text: wideText, passage: wideText }));
        const rowsW = [...fIds.slice(0, 6).map((id) => fx(id)), ...wideEnc, bx('B0'), bx('B5'), bx('PW', wideText)];
        const cutW = BW2.bw2FatwaCut(rowsW, [poolL('fatwa:t:', [fIds.slice(0, 6)])], { question: 'q', libraryPools: [poolL('lib:', [['B0', 'B5']], [1])], phrasePools: [poolL('lib:', [['PW']])], ownLibraryIds: new Set(['lib:B0', 'lib:B5']) });
        ok('CC30-L2e A PHRASE\'S PASSAGE THE REQUEST DOES NOT HOLD IS LEFT OUT AND TAKES NO PLACE: where the request is full by its characters, the phrase\'s wide passage is left out and counted, and the library\'s further passage that still fits stands right after the turn\'s last library row of today -- the passage left out, though it stood last, is not that row',
          JSON.stringify(titles(cutW).slice(-2)) === JSON.stringify(['bB0', 'bB5']) && !titles(cutW).includes('bPW') && cutW.phrasePooled === 1 && cutW.phraseCut === 1 && cutW.libPooled === 1 && cutW.libCut === 0 && cutW.cut === 0 && cutW.chars <= BW2.BW2_F3_JUDGE_CHARS && cutW.chars + BW2.BW2_WINDOW_CHARS > BW2.BW2_F3_JUDGE_CHARS,
          ascii(JSON.stringify({ last: titles(cutW).slice(-3), counts: [cutW.phrasePooled, cutW.phraseCut, cutW.libPooled, cutW.libCut, cutW.cut], chars: cutW.chars })));
        // CC43 R (2026-12-26): THE ROOM THE FATWAS LEFT IS TAKEN BY THE PASSAGES THE ONE REQUEST CUT FOR WANT OF ROOM. MEASURED (CC42 C1 and A; P0.c of order
        // CC43): the judge's one request is full on every turn; once the fatwas stand in a request of their own (CC40 F1) the other rows' request held what the
        // one request held of them and no more. The same rows as CC30-L2b: one request keeps 8 fatwas of 20, three of the phrases' four passages and none of the
        // pool's three further passages. Rows CC43-Ra (a turn of two parts or more: the room), Rb (a turn of one part: a second request for what the one
        // request cut) and Rc (the two replies read with the first request's order ruling). The turn's side is in the speed-bw2 guard (CC43-Rd to Rf).
        {
          const optsM = { question: 'q', libraryPools: [ownPool, phraseOwnPool], phrasePools: [phrasePoolM], phraseLibraryPools: [phraseOwnPool], ownLibraryIds: ownM };
          const cut2 = BW2.bw2FatwaCut(rowsM, fPool(), { ...optsM, apart: true }); // (CC40 F1 as it stood: the second list is the one request's other rows)
          const cutR = BW2.bw2FatwaCut(rowsM, fPool(), { ...optsM, apart: true, room: true });
          const sameR = (x, y) => JSON.stringify(x) === JSON.stringify(y);
          const othersOf = (cut) => cut.rows.filter((r) => r.kind !== 'fatwa').map((r) => r.title);
          const restR = cutR.apart ? cutR.apart.rest.map((r) => r.title) : []; const rest2 = cut2.apart ? cut2.apart.rest.map((r) => r.title) : [];
          const inOrder = (small, big) => { let at = -1; return small.every((t) => { const next = big.indexOf(t, at + 1); if (next < 0) return false; at = next; return true; }); };
          // (a second request with no room left: 33 rows of the encyclopedia beside the turn's two library rows of today -- 35 rows; the phrase's passage and the pool's stay cut)
          const fullRows = [...fIds.map((id) => fx(id)), ...eN(1, 33), bx('B0'), bx('B1'), bx('P0'), bx('B4')];
          const fullOpts = { question: 'q', libraryPools: [poolL('lib:', [['B0', 'B1', 'B4']], [2])], phrasePools: [poolL('lib:', [['P0']])], ownLibraryIds: new Set(['lib:B0', 'lib:B1', 'lib:B4']) };
          const full2 = BW2.bw2FatwaCut(fullRows, fPool(), { ...fullOpts, apart: true }); const fullR = BW2.bw2FatwaCut(fullRows, fPool(), { ...fullOpts, apart: true, room: true });
          // (a second request full by its characters: the wide rows of CC30-L2e beside more fatwas than the one request holds; the phrase's wide passage does not fit, the pool's short one does)
          const wideRows = [...fIds.map((id) => fx(id)), ...wideEnc, bx('B0'), bx('B5'), bx('PW', wideText)];
          const wideOpts = { question: 'q', libraryPools: [poolL('lib:', [['B0', 'B5']], [1])], phrasePools: [poolL('lib:', [['PW']])], ownLibraryIds: new Set(['lib:B0', 'lib:B5']) };
          const wide1 = BW2.bw2FatwaCut(wideRows, fPool(), wideOpts); const wideR = BW2.bw2FatwaCut(wideRows, fPool(), { ...wideOpts, apart: true, room: true });
          ok('CC43-Ra THE OTHER ROWS\' REQUEST TAKES THE PASSAGES THE ONE REQUEST CUT FOR WANT OF ROOM (R, the cut): [control: two requests as CC40 asked them] the second list is the one request\'s other rows and the counts of passages cut are the one request\'s (one of the phrases\', three of the pool\'s); asked for the room, the first list is the same fatwas, and the second holds every row it held, in the same order, and beside them the phrase\'s passage the one request cut and the pool\'s three further passages -- each a library row, the phrases\' among the phrases\', the pool\'s right after the turn\'s last library row -- and counts none of them cut; never more rows or letters than a request\'s measure; where the second request is full by its rows nothing is added and the result is CC40\'s to the letter; where it is full by its letters a wide passage stays cut and counted and a short one of the pool is taken; asked for the room with no two requests, or where the one request holds every fatwa, it is the cut of before to the letter',
            !!cut2.apart && sameR(rest2, othersOf(cutM)) && cut2.phraseCut === 1 && cut2.libCut === 3 && cut2.cut === 0
            && !!cutR.apart && sameR(cutR.apart.fatwas.map((r) => r.title), cut2.apart.fatwas.map((r) => r.title)) && cutR.cut === 0 && cutR.pooled === 20
            && inOrder(rest2, restR) && restR.length === rest2.length + 4 && ['bP3', 'bP9', 'bB4', 'bB5'].every((t) => restR.includes(t) && !rest2.includes(t))
            && restR.indexOf('bP3') === restR.indexOf('bP1') + 1 && sameR(restR.slice(restR.indexOf('bP3') + 1, restR.indexOf('bP3') + 4).sort(), ['bB4', 'bB5', 'bP9'])
            && cutR.phraseCut === 0 && cutR.libCut === 0 && cutR.phrasePooled === 4 && cutR.libPooled === 3 && cutR.apart.rest.every((r) => r.kind !== 'fatwa')
            && cutR.apart.rest.length <= BW2.BW2_F3_JUDGE_ROWS && cutR.apart.chars[1] <= BW2.BW2_F3_JUDGE_CHARS && cutR.apart.chars[0] === cut2.apart.chars[0] && cutR.apart.chars[1] > cut2.apart.chars[1]
            && cutR.rows.length === cutR.apart.fatwas.length + cutR.apart.rest.length && cutR.rows.every((r, i) => r === (i < cutR.apart.fatwas.length ? cutR.apart.fatwas[i] : cutR.apart.rest[i - cutR.apart.fatwas.length]))
            && !!full2.apart && full2.apart.rest.length === BW2.BW2_F3_JUDGE_ROWS && full2.phraseCut === 1 && full2.libCut === 1 && JSON.stringify(fullR) === JSON.stringify(full2)
            && wide1.phraseCut === 1 && wide1.cut > 0 && !!wideR.apart && wideR.phraseCut === 1 && !wideR.apart.rest.some((r) => r.title === 'bPW') && wideR.apart.chars[1] <= BW2.BW2_F3_JUDGE_CHARS && wideR.apart.chars[1] + BW2.BW2_WINDOW_CHARS > BW2.BW2_F3_JUDGE_CHARS
            && JSON.stringify(BW2.bw2FatwaCut(rowsM, fPool(), { ...optsM, room: true })) === JSON.stringify(cutM)
            && JSON.stringify(BW2.bw2FatwaCut(rowsW, [poolL('fatwa:t:', [fIds.slice(0, 6)])], { question: 'q', libraryPools: [poolL('lib:', [['B0', 'B5']], [1])], phrasePools: [poolL('lib:', [['PW']])], ownLibraryIds: new Set(['lib:B0', 'lib:B5']), apart: true, room: true })) === JSON.stringify(cutW),
            ascii(JSON.stringify({ rest2: rest2.length, restR: restR.filter((t) => /^b/u.test(t)), counts: [cutR.cut, cutR.phraseCut, cutR.libCut], chars: cutR.apart ? cutR.apart.chars : null, full: [full2.apart ? full2.apart.rest.length : null, full2.phraseCut, full2.libCut], wide: [wide1.cut, wide1.phraseCut, wideR.phraseCut, wideR.libCut, wideR.apart ? wideR.apart.chars : null] })));
          // a turn of ONE part (no two lists of CC40): the one request stays as it stood and a second holds what it cut
          const cutS = BW2.bw2FatwaCut(rowsM, fPool(), { ...optsM, spill: true });
          const secondS = cutS.apart ? cutS.apart.rest.map((r) => r.title) : [];
          const cutFatwasM = fIds.map((id) => 'f' + id).filter((t) => !titles(cutM).includes(t));
          // (more fatwas than a second request holds: 60 wide ones -- 900 letters of each are shown; a request holds twenty of them by its letters)
          const wideIds = Array.from({ length: 60 }, (_, k) => 'W' + k);
          const manyRows = [...wideIds.map((id) => ({ ...fx(id), text: wideText, passage: wideText })), ...eN(1, 4), bx('P0')];
          const manyOpts = { question: 'q', phrasePools: [poolL('lib:', [['P0']])] };
          const manyPool = [poolL('fatwa:t:', [wideIds])];
          const many1 = BW2.bw2FatwaCut(manyRows, manyPool, manyOpts); const manyS = BW2.bw2FatwaCut(manyRows, manyPool, { ...manyOpts, spill: true });
          ok('CC43-Rb ON A TURN OF ONE PART THE ONE REQUEST STAYS AS IT STOOD AND A SECOND HOLDS WHAT IT CUT (R, the cut): asked for the second request where the one request leaves a pooled fatwa out, the first list is the one request\'s rows, row for row in their order, and the second holds the fatwas it cut, best first, then the phrase\'s passage it cut, then the pool\'s three further passages; the rows are the first list followed by the second; the counts cut are what neither holds (none here); it says the first list leads; where the fatwas are more than the second request\'s measure the rest are cut as before and counted -- the second request holds fatwas alone, to its measure of letters; never more rows or letters than a request\'s measure in either list; not asked, or where the one request holds every fatwa (though it cut a phrase\'s passage), it is the cut of before to the letter; asked together with CC40\'s two lists, CC40\'s lists stand',
            !!cutS.apart && cutS.apart.lead === true && cutS.apart.fatwas.length === cutM.rows.length && cutS.apart.fatwas.every((r, i) => r === cutM.rows[i])
            && sameR(secondS.slice(0, 12), cutFatwasM) && cutFatwasM.length === 12 && secondS[12] === 'bP3' && sameR(secondS.slice(13).sort(), ['bB4', 'bB5', 'bP9']) && secondS.length === 16
            && cutS.rows.length === cutM.rows.length + 16 && cutS.rows.every((r, i) => r === (i < cutM.rows.length ? cutM.rows[i] : cutS.apart.rest[i - cutM.rows.length]))
            && cutS.cut === 0 && cutS.phraseCut === 0 && cutS.libCut === 0 && cutS.pooled === 20 && cutS.phrasePooled === 4 && cutS.libPooled === 3 && cutS.apart.chars[0] === cutM.chars && cutS.apart.chars[1] <= BW2.BW2_F3_JUDGE_CHARS
            && many1.cut > 0 && many1.phraseCut === 0 && !!manyS.apart && manyS.apart.fatwas.every((r, i) => r === many1.rows[i]) && manyS.apart.rest.every((r) => r.kind === 'fatwa') && manyS.apart.rest.length > 1
            && manyS.apart.rest.length <= BW2.BW2_F3_JUDGE_ROWS && manyS.apart.chars[1] <= BW2.BW2_F3_JUDGE_CHARS && manyS.apart.chars[1] + BW2.BW2_WINDOW_CHARS > BW2.BW2_F3_JUDGE_CHARS
            && manyS.cut === many1.cut - manyS.apart.rest.length && manyS.cut > 0 && manyS.phraseCut === 0
            && JSON.stringify(BW2.bw2FatwaCut(rowsM, fPool(), { ...optsM, spill: false })) === JSON.stringify(cutM) && !('apart' in BW2.bw2FatwaCut(rowsM, fPool(), { ...optsM, spill: 1 }))
            && JSON.stringify(BW2.bw2FatwaCut(rowsW, [poolL('fatwa:t:', [fIds.slice(0, 6)])], { question: 'q', libraryPools: [poolL('lib:', [['B0', 'B5']], [1])], phrasePools: [poolL('lib:', [['PW']])], ownLibraryIds: new Set(['lib:B0', 'lib:B5']), spill: true })) === JSON.stringify(cutW)
            && JSON.stringify(BW2.bw2FatwaCut(rowsM, fPool(), { ...optsM, apart: true, spill: true })) === JSON.stringify(cut2),
            ascii(JSON.stringify({ second: secondS, counts: [cutS.cut, cutS.phraseCut, cutS.libCut], chars: cutS.apart ? cutS.apart.chars : null, many: [many1.cut, manyS.apart ? manyS.apart.rest.length : null, manyS.cut, manyS.phraseCut, manyS.apart ? manyS.apart.chars : null] })));
          // the two replies read with the first request's order ruling (bw2JudgedTogether, `lead`)
          const lA = [{ id: 'a1' }, { id: 'a2' }, { id: 'a3' }]; const lB = [{ id: 'b1' }, { id: 'b2' }];
          const qA = { seen: [10, 20, 30], decisions: [1, 0, 2], places: [1, null, 2], kept: [lA[0], lA[2]], direct: [lA[2]], ordered: [lA[0], lA[2]], orderGiven: true, complete: true, unjudged: false, ms: 5, outcome: 'complete' };
          const qB = { seen: [40, 50], decisions: [2, 1], places: [1, 2], kept: [lB[0], lB[1]], direct: [lB[0]], ordered: [lB[0], lB[1]], orderGiven: true, complete: true, unjudged: false, ms: 9, outcome: 'complete' };
          const qBnoOrder = { ...qB, orderGiven: false, ordered: [], places: [null, null] };
          const qAnone = { seen: [10, 20, 30], decisions: [0, 0, 0], places: [null, null, null], kept: [], direct: [], ordered: [], orderGiven: false, complete: true, unjudged: false, ms: 5, outcome: 'complete' };
          const qAfailed = { kept: [lA[0]], complete: false, unjudged: true, ms: 3, outcome: 'failed', seen: [7, 7, 7], decisions: [], places: [] };
          const ids = (list) => list.map((r) => r.id);
          const L1 = BW2.bw2JudgedTogether([qA, qB], [lA, lB], 12, true); const L2 = BW2.bw2JudgedTogether([qA, qBnoOrder], [lA, lB], 12, true); const L3 = BW2.bw2JudgedTogether([{ ...qA, orderGiven: false, ordered: [] }, qB], [lA, lB], 12, true);
          const L4 = BW2.bw2JudgedTogether([qAnone, qB], [lA, lB], 12, true); const L5 = BW2.bw2JudgedTogether([qAfailed, qB], [lA, lB], 12, true);
          const C2 = BW2.bw2JudgedTogether([qA, qBnoOrder], [lA, lB], 12);
          ok('CC43-Rc THE PAIR READ WITH THE FIRST REQUEST\'S ORDER RULING (R, bw2JudgedTogether with the lead): the first request\'s rows stand in its own order and the second request\'s rows follow after them; where the second request gave no order the order is still given (the first\'s rules) and the second\'s rows follow as it kept them [control: CC40\'s reading of the same pair gives no order]; where the FIRST gave none while it kept rows, no order is given -- the turn of before; where the first kept nothing the second\'s order is the order; where the first failed, the second\'s top marks are not read (no block is opened by a request the one request of before never asked) and the whole is not unjudged; everything else is CC40\'s reading: kept, the decisions and what was shown of each row, two requests; without the lead the function is CC40\'s to the letter',
            sameR(ids(L1.ordered), ['a1', 'a3', 'b1', 'b2']) && L1.orderGiven === true && sameR(ids(L1.kept), ['a1', 'a3', 'b1', 'b2']) && sameR(ids(L1.direct), ['a3', 'b1']) && sameR(L1.places, [1, null, 2, 3, 4]) && L1.requests === 2 && L1.ms === 12
            && L2.orderGiven === true && sameR(ids(L2.ordered), ['a1', 'a3', 'b1', 'b2']) && C2.orderGiven === false && sameR(ids(BW2.bw2JudgedTogether([qA, qB], [lA, lB], 12).ordered), ['a1', 'b1', 'a3', 'b2'])
            && L3.orderGiven === false && sameR(ids(L3.ordered), ids(L3.kept))
            && L4.orderGiven === true && sameR(ids(L4.ordered), ['b1', 'b2']) && sameR(ids(L4.direct), ['b1'])
            && L5.unjudged === false && L5.orderGiven === false && sameR(ids(L5.direct), []) && sameR(ids(L5.kept), ['a1', 'b1', 'b2']) && L5.outcome === 'incomplete'
            && JSON.stringify(BW2.bw2JudgedTogether([qA, qB], [lA, lB], 12, false)) === JSON.stringify(BW2.bw2JudgedTogether([qA, qB], [lA, lB], 12)) && sameR(ids(BW2.bw2JudgedTogether([qAfailed, qB], [lA, lB], 12).direct), ['b1']),
            ascii(JSON.stringify([ids(L1.ordered), L1.places, L2.orderGiven, C2.orderGiven, L3.orderGiven, ids(L4.ordered), ids(L5.direct), L5.outcome])));
        }
        // the gather says where each phrase's passages stood, with the pool or without it; a gather whose phrases do not ask the library says nothing
        const placesSaid = (g) => (g && g.phraseLibPool ? JSON.stringify([g.phraseLibPool.lists, [...g.phraseLibPool.seen.entries()]]) : 'null');
        const wantPlaces = JSON.stringify([2, [['lib:' + twelve[0].atom_id, [[1, 1], [2, 1]]], ['lib:' + twelve[1].atom_id, [[1, 2], [2, 2]]]]]);
        ok('CC30-L2c THE GATHER SAYS WHERE EACH PHRASE\'S LIBRARY PASSAGES STOOD: a list a phrase, the two rows a phrase keeps, each passage by its list and its place -- the same with the library\'s pool on (the pool\'s further passages are not among them) and off; a gather whose phrases do not ask the library says none',
          placesSaid(phOn) === wantPlaces && placesSaid(phOff) === wantPlaces && gOn.phraseLibPool === null,
          ascii(JSON.stringify([placesSaid(phOn).length, placesSaid(phOff).length, wantPlaces.length, gOn.phraseLibPool === null])));
      }
      // ---------------------------------------------------------------- CC30 L3 (2026-12-21): THE SHELVES A QUESTION IS ASKED OF
      // The tafsir books and the takhrij ladder's books are asked for the question itself: by the kinds the reading wrote of the parts the
      // writer answers, and where no reading wrote any by the product's own classifiers; the ladder's passages are ranked by the owner's ladder
      // before their cap (lib/before-writing-v2.js bw2ShelvesOf, bw2LadderRanked, prewriteTakhrij rankRows). Switch CC30_L3_SHELVES.
      {
        const RP3 = await esm('lib/request-plan.js'); const SP3 = await esm('lib/source-purpose.js'); const BU3 = await esm('lib/bw2-units.js'); const TL3 = await esm('lib/takhrij-ladder.js');
        const QT = 'ما تفسير قوله تعالى: ﴿وجعلنا من الماء كل شيء حي﴾؟';      // the meaning of a verse
        const QH = 'من روى حديث «إنما الأعمال بالنيات»؟';                      // who narrated a hadith it names
        const QF = 'ما حكم المسح على الجوربين في الوضوء؟';                     // a ruling
        const MATN3 = BU3.askedHadithOf(QH);
        // (the fixtures are read by the product's own classifiers as these rows need them: a precondition of every row below)
        const fxOk = SP3.classifyPurpose(QT) === 'tafsir' && SP3.classifyPurpose(QF) === 'fatwa' && BU3.asksHadithSource(QH) === true && !BU3.asksHadithSource(QF) && !BU3.asksHadithSource(QT) && !!MATN3;
        const S3 = (o) => { const s = BW2.bw2ShelvesOf(o); return JSON.stringify([s.by, s.tafsir, s.takhrij]); };
        ok('CC30-L3a THE SHELVES ARE DECIDED IN ONE PLACE: where the reading wrote the kinds of the parts the writer answers, the tafsir books are asked when a part is of kind tafsir and the ladder\'s books when a part of kind hadith needs the narrator, the collector, the grade, its graders or its flaw, or names the takhrij books as its source -- whatever the classifiers say of the words; where no reading wrote any, the product\'s own classifiers decide: the purpose tafsir, and a question that asks the source or the grade of the hadith it names; the needs are words of the reading\'s own closed list',
          fxOk
          && S3({ question: QT }) === '["classifier",true,false]' && S3({ question: QH }) === '["classifier",false,true]' && S3({ question: QF }) === '["classifier",false,false]'
          && S3({ question: QT, parts: [] }) === '["classifier",true,false]' && S3({ question: QT, parts: [null, {}] }) === '["classifier",true,false]'
          && S3({ question: QT, parts: [{ kind: 'ruling', needs: ['ruling'], source: ['fatwa'] }] }) === '["reading",false,false]'
          && S3({ question: QF, parts: [{ kind: 'ruling', needs: [], source: [] }, { kind: 'tafsir', needs: ['meaning'], source: ['tafsir'] }] }) === '["reading",true,false]'
          && BW2.BW2_TAKHRIJ_NEEDS.length === 5 && BW2.BW2_TAKHRIJ_NEEDS.every((need) => S3({ question: QF, parts: [{ kind: 'hadith', needs: ['text', need], source: [] }] }) === '["reading",false,true]')
          && S3({ question: QF, parts: [{ kind: 'hadith', needs: ['text'], source: ['takhrij'] }] }) === '["reading",false,true]'
          && S3({ question: QH, parts: [{ kind: 'hadith', needs: ['text', 'meaning'], source: ['hadith'] }] }) === '["reading",false,false]'
          && S3({ question: QH, parts: [{ kind: 'ruling', needs: ['narrator'], source: ['takhrij'] }] }) === '["reading",false,false]'
          && BW2.BW2_TAKHRIJ_NEEDS.every((need) => RP3.PLAN_NEEDS.includes(need)) && RP3.PLAN_KINDS.includes('tafsir') && RP3.PLAN_KINDS.includes('hadith') && RP3.PLAN_SOURCES.includes('takhrij')
          && JSON.stringify(BW2.BW2_SHELVES_BY) === '["off","reading","classifier"]',
          ascii(JSON.stringify([fxOk, S3({ question: QT }), S3({ question: QH }), S3({ question: QF })])));
        // the ladder's passages: the engine's order, and the owner's
        const idOfN = (n) => TL3.TAKHRIJ_LADDER.find((r) => r.n === n).ids[0];
        const lad = (n, k) => ({ kind: 'lib_book', recordId: 'lib:' + idOfN(n) + ':000' + k + ':001', subjectId: idOfN(n), title: 'LAD' + n + '.' + k, bookTitle: 'LAD' + n + '.' + k, text: MATN3, fullText: MATN3, passage: MATN3 });
        const outside = { kind: 'lib_book', recordId: 'lib:FC-999999:0001:001', subjectId: 'FC-999999', title: 'OUT', bookTitle: 'OUT', text: MATN3, fullText: MATN3, passage: MATN3 };
        const engine = [lad(12, 0), lad(35, 0), lad(3, 0), lad(12, 1), lad(1, 0), lad(3, 1), outside, lad(2, 0)];
        const names = (rows) => rows.map((r) => r.title).join(' ');
        const lookups3 = [];
        const deps3 = {
          runTool: async () => ({ text: '', added: engine.map((r) => ({ ...r })), calls: 1 }),
          runnerLookup: (runTool) => async (matns, opts) => { lookups3.push((opts && opts.bookIds ? opts.bookIds.length : TL3.TAKHRIJ_LADDER_IDS.length)); await runTool('search_library', { query: String(matns[0] || '') }, {}); return []; },
          gradingHeadForQuestion: async () => null,
        };
        const pwOn = await BW2.prewriteTakhrij({ question: QH, includeRows: true, gradeHeadWanted: false, budgetMs: 800, env: {}, libFlagValue: 'on', libToken: 't', deps: deps3, rankRows: true });
        const pwOff = await BW2.prewriteTakhrij({ question: QH, includeRows: true, gradeHeadWanted: false, budgetMs: 800, env: {}, libFlagValue: 'on', libToken: 't', deps: deps3 });
        ok('CC30-L3b THE LADDER\'S PASSAGES ARE RANKED BEFORE THEIR CAP: one passage a ladder row, the rows in the owner\'s order (the two Shaykhs first, by the ladder\'s own numbers), then the second passage of each -- a book outside the ladder last of its round; the lookup before writing keeps the first three of the ladder\'s passages that carry the asked hadith and counts those it left out; with no ranking asked it keeps every one, in the engine\'s order, as before',
          fxOk && BW2.BW2_TAKHRIJ_ROWS === BW2.BW2_CAPS.hadith
          && names(BW2.bw2LadderRanked(engine)) === 'LAD1.0 LAD2.0 LAD3.0 LAD12.0 LAD35.0 OUT LAD3.1 LAD12.1' && BW2.bw2LadderRanked(null).length === 0
          && names(pwOn.rows) === 'LAD1.0 LAD2.0 LAD3.0' && pwOn.cut === 4 && pwOn.rows.every((r) => r.takhrijBeforeWriting === true)
          && names(pwOff.rows) === 'LAD12.0 LAD35.0 LAD3.0 LAD12.1 LAD1.0 LAD3.1 LAD2.0' && pwOff.cut === undefined,
          ascii(JSON.stringify([names(BW2.bw2LadderRanked(engine)), names(pwOn.rows), pwOn.cut, names(pwOff.rows)])));
        // the gather beside the reading: no reading has spoken -- the classifiers decide whether the ladder is asked, and the lookup is ranked
        const pre3 = async (question, runtime, env, band = 'adult') => {
          const pre = BW2.startBw2Pregather({ question, runtime, band, libFlagValue: 'on', libToken: 't', takhrijWired: true, env: { BW2_RETRIEVAL_MS: '600', ...env },
            deps: { ...deps3, runTool: async (name) => (name === 'search_library' ? deps3.runTool() : { text: '', added: [], calls: 0 }), searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, warmEncyclopedia: () => true } });
          const found = pre.preTakhrij ? await pre.preTakhrij : null; await pre.gathered; pre.cancel();
          return [JSON.parse(pre.takhrijKey)[1], found ? found.rows.length : -1];
        };
        const preRows = [await pre3(QH, 'STORED_FIQH', {}), await pre3(QH, 'STORED_FIQH', { CC30_L3_SHELVES: 'off' }), await pre3(QH, 'STORED_FIQH', {}, 'teen'), await pre3(QF, 'STORED_FIQH', {}), await pre3(QH, 'HADITH', {}), await pre3(QH, 'HADITH', { CC30_L3_SHELVES: 'off' })];
        ok('CC30-L3c THE GATHER BESIDE THE READING ASKS THE LADDER FOR A QUESTION THAT ASKS WHO NARRATED A HADITH, whatever the runtime word: its lookup brings the ladder\'s passages, ranked and cut to three; with the switch off, or for a reader who is not an adult, the lookup brings no passage (the head\'s lookup alone, as before); a ruling question asks nothing; and where the runtime word is HADITH the ladder is asked as before -- three passages with the switch on, every passage with it off',
          JSON.stringify(preRows) === JSON.stringify([[true, 3], [false, 0], [false, 0], [false, -1], [true, 3], [true, 7]]), JSON.stringify(preRows));
        // through the turn
        const turn3 = async ({ question, env = {}, band = 'adult', runtime = 'STORED_FIQH', understood = null, understoodKinds = null, pregather = false, takhrijWired = false }) => {
          const t = { writes: [], ended: 0, headers: {}, statusCode: 200, status(c) { this.statusCode = c; return this; }, setHeader(k, v) { this.headers[k] = v; }, write(c) { this.writes.push(String(c)); return true; }, end() { this.ended += 1; }, flushHeaders() {} };
          const facade = SSEL.createFinalizedSseResponse(t, { finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [] }) });
          const bodies = []; let listing = ''; const lookups = []; let heads = 0;
          const fetch3 = async (u, init) => { const body = JSON.parse(String(init && init.body || '{}')); bodies.push(body); return libReply(u, 200, twelve.slice(0, Math.min(12, Number(body.limit) || 10))); };
          const deps = {
            runTool: (name, input, ctx) => (name !== 'search_library' ? Promise.resolve({ text: '', added: [], calls: 0 })
              : (input && input.query === '#ladder' ? Promise.resolve({ text: '', added: engine.map((r) => ({ ...r })), calls: 1 }) : TOOLS.runTool(name, input, { ...ctx, fetchImpl: fetch3 }))),
            searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, warmEncyclopedia: () => true,
            ask: async ({ user }) => { listing = user; const d = {}; for (const m of user.matchAll(/^\[(\d+)\] /gmu)) d[m[1]] = 1; return JSON.stringify({ d }); },
            callWriter: async ({ onText }) => { onText('x [[1]].'); return { stop_reason: 'end_turn', usage: {} }; },
            runnerLookup: (runTool) => async () => { lookups.push(1); await runTool('search_library', { query: '#ladder' }, {}); return []; },
            gradingHeadForQuestion: async () => { heads += 1; return null; }, applyTakhrij: async (text) => ({ text, entries: [] }),
          };
          const turnEnv = { ...process.env, CC30_F2_ANY_WORD: 'off', CC30_L1_LIBRARY_POOL: 'off', BW2_RETRIEVAL_MS: '800', ...env };
          const out = await BW2.runBw2Turn({
            question, messages: [{ role: 'user', content: question }], wire: BW2.createBw2Wire(facade), band, libFlagValue: 'on', libToken: 't', runtime, takhrijWired,
            cards: { buildSourceTag: ASKL.buildSourceTag, buildBookTag: ASKL.buildBookTag, encyclopediaCards: false, max: 3 }, env: turnEnv, understood, understoodKinds,
            ...(pregather ? { pregather: BW2.startBw2Pregather({ question, runtime, band, libFlagValue: 'on', libToken: 't', takhrijWired, env: turnEnv, deps }) } : {}),
            deps,
          });
          const tafsirBodies = bodies.filter((b) => b.filters && JSON.stringify(b.filters.book_ids) === JSON.stringify(BW2.TAFSIR_BOOK_IDS)).length;
          const ladShown = [...String(listing).matchAll(/LAD(\d+)\.(\d)/gu)].map((m) => m[0]);
          return { tel: [out.telemetry.tafsirAsked, out.telemetry.takhrijAsked, out.telemetry.takhrijCut, out.telemetry.shelvesBy], tafsirBodies, lookups: lookups.length, ladShown: [...new Set(ladShown)].join(' '), pregather: out.telemetry.pregather, heads };
        };
        const keepL1of3 = process.env.CC30_L1_LIBRARY_POOL; process.env.CC30_L1_LIBRARY_POOL = 'off'; // (the gather's own reading of L1: these rows count today's library requests)
        let tT; let tTOff; let tTTeen; let tF; let tTPre; let tTKinds; let tFKinds; let tTPreOff;
        try {
          tT = await turn3({ question: QT });
          tTOff = await turn3({ question: QT, env: { CC30_L3_SHELVES: 'off' } });
          tTTeen = await turn3({ question: QT, band: 'teen' });
          tF = await turn3({ question: QF });
          tTPre = await turn3({ question: QT, pregather: true });
          tTPreOff = await turn3({ question: QT, pregather: true, env: { CC30_L3_SHELVES: 'off' } });
          // (a plan the server did not apply hands its parts' kinds beside their completed questions: they decide, not the words)
          tTKinds = await turn3({ question: QT, understood: [QT, QF], understoodKinds: [{ kind: 'ruling', needs: ['ruling'], source: ['fatwa'] }, { kind: 'ruling', needs: ['ruling'], source: ['fatwa'] }] });
          tFKinds = await turn3({ question: QF, understood: [QF, QT], understoodKinds: [{ kind: 'ruling', needs: ['ruling'], source: ['fatwa'] }, { kind: 'tafsir', needs: ['meaning'], source: ['tafsir'] }] });
        } finally { if (keepL1of3 === undefined) delete process.env.CC30_L1_LIBRARY_POOL; else process.env.CC30_L1_LIBRARY_POOL = keepL1of3; }
        ok('CC30-L3d THE TAFSIR BOOKS ARE ASKED WHEN THE QUESTION IS THE MEANING OF A VERSE, WITH NO READING: the turn asks the four approved tafsir books once, beside its other library requests, and says who decided (classifier); where the gather beside the reading is reused they are asked then, alone, once; with the switch off, for a reader who is not an adult, or for a ruling question, they are not asked; and the kinds of a plan that was not applied decide over the words -- a verse question whose parts the reading called rulings asks none, a ruling question with a part the reading called tafsir asks them',
          fxOk
          && tT.tafsirBodies === 1 && JSON.stringify(tT.tel) === '[true,false,0,"classifier"]'
          && tTOff.tafsirBodies === 0 && JSON.stringify(tTOff.tel) === '[false,false,0,"off"]'
          && tTTeen.tafsirBodies === 0 && JSON.stringify(tTTeen.tel) === '[false,false,0,"off"]'
          && tF.tafsirBodies === 0 && JSON.stringify(tF.tel) === '[false,false,0,"classifier"]'
          && tTPre.tafsirBodies === 1 && tTPre.tel[0] === true && tTPre.pregather === BW2.BW2_PREGATHER.reused
          && tTPreOff.tafsirBodies === 0 && tTPreOff.pregather === BW2.BW2_PREGATHER.reused
          && tTKinds.tafsirBodies === 0 && JSON.stringify(tTKinds.tel) === '[false,false,0,"reading"]'
          && tFKinds.tafsirBodies === 1 && JSON.stringify(tFKinds.tel) === '[true,false,0,"reading"]',
          ascii(JSON.stringify([tT, tTOff, tTTeen, tF, tTPre, tTPreOff, tTKinds, tFKinds])));
        const hOn = await turn3({ question: QH, takhrijWired: true });
        const hOff = await turn3({ question: QH, takhrijWired: true, env: { CC30_L3_SHELVES: 'off' } });
        const hTeen = await turn3({ question: QH, takhrijWired: true, band: 'teen' });
        const hUnwired = await turn3({ question: QH, takhrijWired: false });
        const hHadithOn = await turn3({ question: QH, takhrijWired: true, runtime: 'HADITH' });
        const hHadithOff = await turn3({ question: QH, takhrijWired: true, runtime: 'HADITH', env: { CC30_L3_SHELVES: 'off' } });
        const hKinds = await turn3({ question: QF, takhrijWired: true, understood: [QF, QH], understoodKinds: [{ kind: 'ruling', needs: ['ruling'], source: ['fatwa'] }, { kind: 'hadith', needs: ['narrator'], source: ['takhrij'] }] });
        // (the gather beside the reading asked the ladder by the classifiers' word; the reading then called both parts rulings)
        const hPreKinds = await turn3({ question: QH, takhrijWired: true, pregather: true, understood: [QH, QF], understoodKinds: [{ kind: 'ruling', needs: ['ruling'], source: ['fatwa'] }, { kind: 'ruling', needs: ['ruling'], source: ['fatwa'] }] });
        const hPre = await turn3({ question: QH, takhrijWired: true, pregather: true });
        ok('CC30-L3e THE LADDER\'S BOOKS ARE ASKED FOR THE QUESTION ITSELF WHEN IT ASKS WHO NARRATED A HADITH: on a turn the word test calls fiqh the lookup before writing runs once and the judge is shown the first three of the ladder\'s passages in the owner\'s order, the rest counted as left out; with the switch off, for a reader who is not an adult, or where the takhrij is not wired, no passage of the ladder is shown and none is counted; where the runtime word is HADITH the ladder is asked as before -- three passages with the switch on, all seven with it off; and a part the reading called a hadith that needs its narrator asks the ladder on a ruling question; THE LOOKUP BESIDE THE READING IS THE TURN\'S: asked once where the turn agrees, and where the reading then says the question is not of that kind it is still not asked again -- its passages are left unread',
          fxOk
          && hOn.lookups === 1 && hOn.ladShown === 'LAD1.0 LAD2.0 LAD3.0' && JSON.stringify(hOn.tel) === '[false,true,4,"classifier"]'
          && hOff.ladShown === '' && JSON.stringify(hOff.tel) === '[false,false,0,"off"]'
          && hTeen.ladShown === '' && JSON.stringify(hTeen.tel) === '[false,false,0,"off"]'
          && hUnwired.lookups === 0 && hUnwired.ladShown === '' && hUnwired.tel[1] === false
          && hHadithOn.lookups === 1 && hHadithOn.ladShown === 'LAD1.0 LAD2.0 LAD3.0' && hHadithOn.tel[1] === true && hHadithOn.tel[2] === 4
          && hHadithOff.lookups === 1 && hHadithOff.ladShown.split(' ').length === 7 && hHadithOff.tel[1] === true && hHadithOff.tel[2] === 0 && hHadithOff.tel[3] === 'off'
          && hKinds.lookups === 1 && hKinds.ladShown === 'LAD1.0 LAD2.0 LAD3.0' && JSON.stringify(hKinds.tel) === '[false,true,4,"reading"]'
          && hPre.lookups === 1 && hPre.heads === 1 && hPre.ladShown === 'LAD1.0 LAD2.0 LAD3.0' && JSON.stringify(hPre.tel) === '[false,true,4,"classifier"]'
          && hPreKinds.lookups === 1 && hPreKinds.heads === 1 && hPreKinds.ladShown === '' && JSON.stringify(hPreKinds.tel) === '[false,false,0,"reading"]',
          ascii(JSON.stringify([hOn, hOff, hTeen, hUnwired, hHadithOn, hHadithOff, hKinds, hPre, hPreKinds])));
        // the reading's own words of each part of a plan the server does not apply, beside its completed questions
        const plan3 = { followup: false, full: '', parts: [{ q: QF, name: 'a', kind: 'ruling', needs: ['ruling'], source: ['fatwa'] }, { q: QT, name: 'b', kind: 'tafsir', needs: ['meaning'], source: ['tafsir'] }] };
        const asked3 = RP3.partsAskedOf(plan3, 'written_parts', QF + ' ' + QT);
        const kinds3 = RP3.partKindsOf(plan3, 'written_parts', QF + ' ' + QT);
        // (a part the server answers itself is no part the writer answers: it has no question among those handed, and no kind beside them)
        const QW = 'كم يبعد القمر عن الأرض؟';
        const plan3w = { followup: false, full: '', parts: [plan3.parts[0], { q: QW, name: 'w', kind: 'worldly', needs: [], source: [] }, plan3.parts[1]] };
        const msg3w = QF + ' ' + QW + ' ' + QT;
        const served3w = RP3.servedKinds(plan3w, { question: msg3w });
        const asked3w = RP3.partsAskedOf(plan3w, 'written_parts', msg3w);
        const kinds3w = RP3.partKindsOf(plan3w, 'written_parts', msg3w);
        ok('CC30-L3f A PLAN THE SERVER DOES NOT APPLY HANDS ITS PARTS\' KINDS BESIDE THEIR COMPLETED QUESTIONS: the kind, the needs and the sources the reading wrote of each part the writer answers, as many as the questions and in their order -- a part the server answers itself has neither a question nor a kind among them; none where no question is handed',
          Array.isArray(asked3) && asked3.length === 2 && JSON.stringify(kinds3) === JSON.stringify([{ kind: 'ruling', needs: ['ruling'], source: ['fatwa'] }, { kind: 'tafsir', needs: ['meaning'], source: ['tafsir'] }])
          && RP3.partKindsOf(plan3, '', QF) === null && RP3.partKindsOf(null, 'written_parts', QF) === null && RP3.partKindsOf({ parts: [plan3.parts[0]] }, 'written_parts', QF) === null
          && served3w.filter(Boolean).length === 1 && !!served3w[1] && Array.isArray(asked3w) && asked3w.length === 2 && Array.isArray(kinds3w) && kinds3w.length === 2 && kinds3w[0].kind === 'ruling' && kinds3w[1].kind === 'tafsir',
          ascii(JSON.stringify([asked3 && asked3.length, kinds3, served3w, asked3w && asked3w.length, kinds3w])));
      }
      // ---------------------------------------------------------------- CC30 E1 (2026-12-22): THE ENCYCLOPEDIA'S INDEX OPENS FROM ITS PREBUILT FILE
      // The index is written once (tools/build-encyc-index.mjs -> lib/data/fiqh-search.index.json.gz) and opened from that file where the
      // before-writing path of an adult's turn asks for it; the gather waits for it inside its own budget (lib/encyclopedia.js openPrebuilt,
      // warmEncyclopedia; lib/before-writing-v2.js encyclopediaWaitsInBudget, gatherBw2 encycWait). Switch CC30_E1_PREBUILT_INDEX.
      {
        const fsE = require('fs'); const zlibE = require('zlib'); const cryptoE = require('crypto'); const osE = require('os'); const { spawnSync: spawnE } = require('child_process');
        const ENC = await esm('lib/encyclopedia.js');
        const recPath = path.join(REPO, 'lib/data/fiqh-search.json.gz'); const ixPath = path.join(REPO, 'lib/data/fiqh-search.index.json.gz');
        const recGz = fsE.readFileSync(recPath);
        const ixText = fsE.existsSync(ixPath) ? zlibE.gunzipSync(fsE.readFileSync(ixPath)).toString('utf8') : '';
        const headE = ixText ? JSON.parse(ixText.slice(0, ixText.indexOf('\n'))) : null;
        const records = JSON.parse(zlibE.gunzipSync(recGz).toString('utf8'));
        const wantText = await ENC.encycIndexText(recGz);
        const vercelE = JSON.parse(fsE.readFileSync(path.join(REPO, 'vercel.json'), 'utf8'));
        const bundled = String(((vercelE.functions || {})['api/ask.js'] || {}).includeFiles || '');
        ok('CC30-E1a THE PREBUILT INDEX IS THIS RECORDS FILE\'S: its head line names the format, the SHA-256 of lib/data/fiqh-search.json.gz as it is on disk and the count of its records; the file holds exactly the text the product writes for these records today (the head, then the index MiniSearch builds from them with the product\'s own options) -- a records file or an option that changes reddens this row until tools/build-encyc-index.mjs is run; and the function that answers a question bundles the file beside the records',
          !!headE && Object.keys(headE).join() === 'format,records,count' && headE.format === ENC.ENCYC_INDEX_FORMAT && headE.records === cryptoE.createHash('sha256').update(recGz).digest('hex') && headE.count === records.length
          && ixText === wantText && JSON.stringify(ENC.ENCYC_OPENED.slice(0, 3)) === '["none","prebuilt","built"]'
          && bundled.includes('fiqh-search.index.json.gz') && bundled.includes('fiqh-search.json.gz') && bundled.includes('fiqh-articles.bin'),
          ascii(JSON.stringify([headE && headE.format, headE && headE.count, records.length, ixText.length, wantText.length, ixText === wantText, bundled])));
        // one fresh process, six fresh copies of the module (each has its own memo), each opened once from its own working folder (a folder
        // with NO prebuilt file cannot be made here -- the module finds the repository's own beside itself; that case is measured on a tree
        // without the file: CC30-evidence/AC-E1.txt)
        const tmpE = fsE.mkdtempSync(path.join(osE.tmpdir(), 'cc30-e1-'));
        const folder = (name, text) => { const dir = path.join(tmpE, name, 'lib', 'data'); fsE.mkdirSync(dir, { recursive: true }); fsE.copyFileSync(recPath, path.join(dir, 'fiqh-search.json.gz')); if (text !== null) fsE.writeFileSync(path.join(dir, 'fiqh-search.index.json.gz'), text); return path.join(tmpE, name); };
        const body = ixText.slice(ixText.indexOf('\n') + 1);
        const headed = (h) => zlibE.gzipSync(Buffer.from(JSON.stringify(h) + '\n' + body, 'utf8'), { level: 1 });
        const cases = [
          ['asked', REPO, true], ['not_asked', REPO, false],
          ['other_records', folder('other_records', headed({ ...headE, records: '0'.repeat(64) })), true],
          ['other_format', folder('other_format', headed({ ...headE, format: headE ? headE.format + 1 : 0 })), true],
          ['other_count', folder('other_count', headed({ ...headE, count: headE ? headE.count + 1 : 0 })), true],
          ['not_a_file', folder('not_a_file', Buffer.from('not a gzip file')), true],
        ];
        const probes = [100, 900, 2000].map((k) => records[k % records.length].term);
        const childCode = [
          'import { pathToFileURL } from "node:url";',
          'const [cases, probes, modulePath] = JSON.parse(process.argv[1]);',
          'const out = [];',
          'for (const [name, cwd, asked] of cases) {',
          '  process.chdir(cwd);',
          '  const ENC = await import(pathToFileURL(modulePath).href + "?case=" + name);',
          '  const before = ENC.encyclopediaOpened();',
          '  const ok = asked ? await ENC.warmEncyclopedia({ prebuilt: true }) : await ENC.warmEncyclopedia();',
          '  const found = [];',
          '  for (const q of probes) { const got = await ENC.searchStoredCorpus(q, { limit: 6 }); found.push([got.recordCount, got.records.map((r) => r.id + ":" + r.part + ":" + r.snippet.length + ":" + r.text.length).join(",")]); }',
          '  out.push([name, before, ok, ENC.encyclopediaOpened(), ENC.encyclopediaReady(), JSON.stringify(found)]);',
          '}',
          'console.log("E1CASES " + JSON.stringify(out));',
        ].join('\n');
        const ran = spawnE(process.execPath, ['--input-type=module', '-e', childCode, JSON.stringify([cases, probes, path.join(REPO, 'lib/encyclopedia.js')])], { cwd: REPO, encoding: 'utf8', timeout: 120000, maxBuffer: 16 * 1024 * 1024 });
        try { fsE.rmSync(tmpE, { recursive: true, force: true }); } catch { /* the guard's own temporary folder */ }
        const lineE = String(ran.stdout || '').split('\n').find((l) => l.startsWith('E1CASES '));
        const got = lineE ? JSON.parse(lineE.slice(8)) : [];
        const word = Object.fromEntries(got.map((g) => [g[0], g[3]]));
        const answers = got.map((g) => g[5]);
        ok('CC30-E1b THE INDEX IS OPENED FROM THE PREBUILT FILE ONLY WHERE THE CALLER ASKS AND ONLY WHERE THE FILE IS THESE RECORDS\': in a fresh process a caller that asks for it opens the prebuilt index and one that does not builds as before; a file whose head names another records file, another format or another count, and a file that is no gzip file are each followed by the build of before, in the same call; and the index answers the same either way -- the same records in the same order, the same count, the same stored text -- for three entry titles of the records file',
          got.length === 6 && got.every((g) => g[1] === 'none' && g[2] === true && g[4] === true)
          && word.asked === 'prebuilt' && word.not_asked === 'built' && word.other_records === 'built' && word.other_format === 'built' && word.other_count === 'built' && word.not_a_file === 'built'
          && answers.every((a) => a === answers[0]) && JSON.parse(answers[0] || '[]').length === 3 && JSON.parse(answers[0] || '[]').every((f) => f[0] === records.length && f[1].split(',').length >= 1 && f[1] !== ''),
          ascii(JSON.stringify([ran.status, got.map((g) => g.slice(0, 5)), answers.map((a) => a === answers[0]), String(ran.stderr || '').slice(0, 120)])));
        // the gather: the wait
        const gatherE = async ({ encycWait, warmMs, budgetMs = 900, opened = 'prebuilt', reuse = null }) => {
          let ready = false; const warmed = []; const t0 = Date.now();
          const out = await BW2.gatherBw2({ question: WQL.w1.question, band: 'adult', libFlagValue: '', budgetMs, encycColdMs: 300, ...(encycWait === undefined ? {} : { encycWait }), ...(reuse ? { reuse, plan: { parts: [], chapter: null, single: null } } : {}),
            deps: { runTool: async () => ({ text: '', added: [], calls: 0 }), encyclopediaReady: () => ready,
              warmEncyclopedia: (...args) => { warmed.push(args.length ? JSON.stringify(args[0]) : 'bare'); return new Promise((resolve) => { setTimeout(() => { ready = true; resolve(true); }, warmMs); }); },
              searchStoredCorpus: async () => ({ records: [{ id: 'F00001', term: 't', part: 1, snippet: 's', text: 'x' }] }),
              encyclopediaRow: (rec) => ({ kind: 'encyclopedia', recordId: rec.id, title: rec.term, text: rec.snippet }), encyclopediaOpened: () => opened } });
          return { rows: ((out.results || {}).encyclopedia || []).length, cold: out.encyclopediaCold === true, index: out.encycIndex, warmed: warmed.join('|'), ms: Date.now() - t0, out };
        };
        const gOn = await gatherE({ encycWait: true, warmMs: 450 });
        const gOff = await gatherE({ encycWait: false, warmMs: 450 });
        const gBare = await gatherE({ warmMs: 450 });
        const gLate = await gatherE({ encycWait: true, warmMs: 4000, budgetMs: 500 });
        const gOdd = await gatherE({ encycWait: true, warmMs: 10, opened: 'somewhere' });
        const gKept = await gatherE({ encycWait: true, warmMs: 10, opened: 'built', reuse: gOn.out });
        const waits = [['adult', {}], ['adult', { CC30_E1_PREBUILT_INDEX: 'off' }], ['adult', { CC30_E1_PREBUILT_INDEX: 'false' }], ['adult', { CC30_E1_PREBUILT_INDEX: '0' }], ['adult', { CC30_E1_PREBUILT_INDEX: 'on' }], ['teen', {}], ['young', {}], [undefined, {}]].map(([band, env]) => BW2.encyclopediaWaitsInBudget(band, env));
        ok('CC30-E1c THE GATHER WAITS FOR THE INDEX INSIDE ITS OWN BUDGET: where the wait is asked an index that opens in 450 ms -- past the 300 ms of before -- is waited for, its search is asked and its rows come, and the index is asked for from its prebuilt file; where it is not asked (the switch off, or a caller that names no wait) the encyclopedia is cold after 300 ms and asked nothing, and the index is asked for as before, with no word; an index that does not open by the gather\'s own deadline leaves the encyclopedia cold AT that deadline and holds the gather no longer; the gather says how the process opened its index in one closed word, an unknown word reads none, and a gather that takes another\'s sources takes its word; the wait is asked on an adult\'s turn with the switch on, and never for a young or a teen reader',
          gOn.rows === 1 && gOn.cold === false && gOn.warmed === '{"prebuilt":true}' && gOn.index === 'prebuilt' && gOn.ms >= 440 && gOn.ms < 900
          && gOff.rows === 0 && gOff.cold === true && gOff.warmed === 'bare' && gOff.ms >= 290 && gOff.ms < 440
          && gBare.rows === 0 && gBare.cold === true && gBare.warmed === 'bare'
          && gLate.rows === 0 && gLate.cold === true && gLate.warmed === '{"prebuilt":true}' && gLate.ms >= 490 && gLate.ms < 1500
          && gOdd.index === 'none' && gOdd.rows === 1 && gKept.index === 'prebuilt'
          && JSON.stringify(waits) === '[true,false,false,false,true,false,false,false]',
          ascii(JSON.stringify([[gOn.rows, gOn.cold, gOn.warmed, gOn.index, gOn.ms], [gOff.rows, gOff.cold, gOff.warmed, gOff.ms], [gBare.cold, gBare.warmed], [gLate.rows, gLate.cold, gLate.ms], gOdd.index, gKept.index, waits])));
        // the turn and the gather beside the reading: every request for the index of an adult's turn names the prebuilt file
        const turnE = async ({ env = {}, band = 'adult', pregather = false }) => {
          const t = { writes: [], ended: 0, headers: {}, statusCode: 200, status(c) { this.statusCode = c; return this; }, setHeader(k, v) { this.headers[k] = v; }, write(c) { this.writes.push(String(c)); return true; }, end() { this.ended += 1; }, flushHeaders() {} };
          const facade = SSEL.createFinalizedSseResponse(t, { finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [] }) });
          let ready = false; const warmed = [];
          const deps = {
            runTool: async () => ({ text: '', added: [], calls: 0 }),
            encyclopediaReady: () => ready,
            warmEncyclopedia: (...args) => { warmed.push(args.length ? JSON.stringify(args[0]) : 'bare'); return new Promise((resolve) => { setTimeout(() => { ready = true; resolve(true); }, 450); }); },
            searchStoredCorpus: async () => ({ records: [{ id: 'F00001', term: 't', part: 1, snippet: 's', text: 'x' }] }),
            encyclopediaRow: (rec) => ({ kind: 'encyclopedia', recordId: rec.id, title: rec.term, text: rec.snippet, bookTitle: 'e' }), encyclopediaOpened: () => 'prebuilt',
            ask: async ({ user }) => { const d = {}; for (const m of user.matchAll(/^\[(\d+)\] /gmu)) d[m[1]] = 1; return JSON.stringify({ d }); },
            callWriter: async ({ onText }) => { onText('x [[1]].'); return { stop_reason: 'end_turn', usage: {} }; },
          };
          // (CC30 E2: these rows are the turn whose encyclopedia is the records' -- E2's switch off; with it on: rows CC30-E2d and E2e)
          // (CC31 I: and the turn that opens its index on the serving thread -- I's switch off; with it on: row CC31-If)
          const turnEnv = { ...process.env, CC30_F2_ANY_WORD: 'off', CC30_L1_LIBRARY_POOL: 'off', CC30_E2_SECTIONS: 'off', CC31_I_INDEX_APART: 'off', BW2_RETRIEVAL_MS: '900', ...env };
          const pre = pregather ? BW2.startBw2Pregather({ question: WQL.w1.question, runtime: 'STORED_FIQH', band, libFlagValue: '', libToken: '', takhrijWired: false, env: turnEnv, deps }) : null;
          const out = await BW2.runBw2Turn({
            question: WQL.w1.question, messages: [{ role: 'user', content: WQL.w1.question }], wire: BW2.createBw2Wire(facade), band, libFlagValue: '', libToken: '', runtime: 'STORED_FIQH',
            cards: { buildSourceTag: ASKL.buildSourceTag, buildBookTag: ASKL.buildBookTag, encyclopediaCards: false, max: 3 }, env: turnEnv, ...(pre ? { pregather: pre } : {}), deps,
          });
          return { warmed: [...new Set(warmed)].join('|'), calls: warmed.length, cold: out.telemetry.encyclopediaCold, index: out.telemetry.encycIndex };
        };
        const tOn = await turnE({});
        const tOff = await turnE({ env: { CC30_E1_PREBUILT_INDEX: 'off' } });
        const tTeen = await turnE({ band: 'teen' });
        const tPre = await turnE({ pregather: true });
        const tPreOff = await turnE({ pregather: true, env: { CC30_E1_PREBUILT_INDEX: 'off' } });
        ok('CC30-E1d THROUGH THE TURN: on an adult\'s turn every request for the index names its prebuilt file -- the turn\'s first one too, for the first request of a process decides how its index opens -- the turn\'s own gather and the gather beside the reading both wait for an index that opens in 450 ms and the encyclopedia is not cold; with the switch off, and on a turn that is not an adult\'s, every request is the request of before and the encyclopedia is cold after 300 ms; the turn says how the index was opened in the closed word',
          tOn.calls >= 2 && tOn.warmed === '{"prebuilt":true}' && tOn.cold === false && tOn.index === 'prebuilt'
          && tOff.calls >= 2 && tOff.warmed === 'bare' && tOff.cold === true
          && tTeen.calls >= 2 && tTeen.warmed === 'bare' && tTeen.cold === true
          && tPre.calls >= 2 && tPre.warmed === '{"prebuilt":true}' && tPre.cold === false && tPre.index === 'prebuilt'
          && tPreOff.warmed === 'bare' && tPreOff.cold === true,
          ascii(JSON.stringify([tOn, tOff, tTeen, tPre, tPreOff])));
      }
      // ---------------------------------------------------------------- CC30 E2 (2026-12-22): THE ENCYCLOPEDIA IS SEARCHED BY ITS ARTICLES' OWN SECTIONS
      // Every article of lib/data/fiqh-articles.bin is cut by its own numbered sections into units of about the judge's window
      // (lib/encyclopedia-sections.js cutArticle) and indexed (tools/build-encyc-sections.mjs -> lib/data/fiqh-sections.index.json.gz); the
      // before-writing path of an adult's turn searches the units and the judge is shown the unit that matched, whole
      // (lib/encyclopedia.js searchSections; lib/before-writing-v2.js encyclopediaSectionsAsked, gatherBw2 encycSections). Switch CC30_E2_SECTIONS.
      {
        const fsS = require('fs'); const zlibS = require('zlib'); const cryptoS = require('crypto'); const osS = require('os'); const { spawnSync: spawnS } = require('child_process');
        const ENC = await esm('lib/encyclopedia.js'); const SEC = await esm('lib/encyclopedia-sections.js');
        const recPath = path.join(REPO, 'lib/data/fiqh-search.json.gz'); const artPath = path.join(REPO, 'lib/data/fiqh-articles.bin'); const secPath = path.join(REPO, 'lib/data/fiqh-sections.index.json.gz');
        const recGz = fsS.readFileSync(recPath); const artBin = fsS.readFileSync(artPath);
        const secText = fsS.existsSync(secPath) ? zlibS.gunzipSync(fsS.readFileSync(secPath)).toString('utf8') : '';
        const headS = secText ? JSON.parse(secText.slice(0, secText.indexOf('\n'))) : null;
        const records = JSON.parse(zlibS.gunzipSync(recGz).toString('utf8'));
        const sha = (b) => cryptoS.createHash('sha256').update(b).digest('hex');
        const wantText = await ENC.encycSectionsText(recGz, artBin);
        const vercelS = JSON.parse(fsS.readFileSync(path.join(REPO, 'vercel.json'), 'utf8'));
        const bundled = String(((vercelS.functions || {})['api/ask.js'] || {}).includeFiles || '');
        // the archive, cut again here: every article's units
        let unitsAll = 0; let longest = 0; let disorder = 0; let withArticle = 0; let bare = 0; let chars = 0; let covered = 0;
        for (const record of records) {
          const text = SEC.articleFromBytes(artBin, Number(String(record.id).slice(1)));
          const units = text ? SEC.cutArticle(text) : [];
          if (!units.length) { bare += 1; continue; }
          withArticle += 1; chars += text.length; let prev = 0;
          for (const u of units) { unitsAll += 1; covered += u.end - u.start; longest = Math.max(longest, u.end - u.start); if (u.start < prev || u.end <= u.start || text.slice(u.start, u.end) !== text.slice(u.start, u.end).trim()) disorder += 1; prev = u.end; }
        }
        const entryIds = new Set(((headS && headS.entries) || []).map((e) => e[0]));
        ok('CC30-E2a THE SECTIONS FILE IS THESE FILES\': its head line names the format, the SHA-256 of lib/data/fiqh-search.json.gz and of lib/data/fiqh-articles.bin as they are on disk, the cutter\'s window and the count of its units, and lists every entry that has an article (its number, title and volume); the file holds exactly the text the product writes for these two files today -- a file, the cutter or an option that changes reddens this row until tools/build-encyc-sections.mjs is run; an entry with no article (a bare headword) has no unit and is not listed; cut again here, every article\'s units stand in the article\'s order, none overlaps another, none is longer than the window, each is its text with no blank edge, and together they hold more than 99 of 100 of the articles\' characters; and the function that answers a question bundles the file beside the records and the articles',
          !!headS && Object.keys(headS).join() === 'format,records,articles,size,count,entries' && headS.format === ENC.ENCYC_SECTIONS_FORMAT && headS.records === sha(recGz) && headS.articles === sha(artBin)
          && headS.size === SEC.SECTION_CHARS && headS.count === unitsAll && headS.entries.length === withArticle && withArticle + bare === records.length && bare > 0
          && records.every((r) => entryIds.has(Number(String(r.id).slice(1))) === (SEC.articleFromBytes(artBin, Number(String(r.id).slice(1))) !== ''))
          && secText === wantText && disorder === 0 && longest <= SEC.SECTION_CHARS && covered / chars > 0.99
          && JSON.stringify(ENC.ENCYC_OPENED.slice(0, 4)) === '["none","prebuilt","built","sections"]'
          && bundled.includes('fiqh-sections.index.json.gz') && bundled.includes('fiqh-search.json.gz') && bundled.includes('fiqh-articles.bin'),
          ascii(JSON.stringify([headS && headS.format, headS && headS.count, unitsAll, withArticle, bare, records.length, longest, disorder, Math.round(covered / chars * 1000) / 10, secText.length, wantText.length, secText === wantText, bundled])));

        // the cut, on a text written here (Latin letters: the cutter reads an article's marks, not its words)
        const sent = (word, n) => Array.from({ length: n }, (_, i) => word + ' sentence number ' + (i + 1) + ' of this section says something plain.').join(' ');
        const fixture = [
          'TITLE', 'Group one:', '1 - ' + sent('alpha', 3), 'a second paragraph of section one.',
          'Group two:', 'Sub group:', '2 - ' + sent('beta', 2), '7 - a list item that is not the next number.', '8 - another list item.',
          '3 - ' + sent('gamma', 30),
          '4 - ' + sent('delta', 12), 'A heading inside:', sent('epsilon', 9),
          '5 - short.',
        ].join('\n\n');
        const unitsF = SEC.cutArticle(fixture); const textF = (u) => fixture.slice(u.start, u.end);
        const ofN = (n) => unitsF.filter((u) => u.n === n);
        const three = ofN(3); const four = ofN(4);
        const plain = 'No numbered section here.\n\n' + sent('zeta', 4) + '\n\n' + sent('eta', 30);
        const unitsP = SEC.cutArticle(plain);
        ok('CC30-E2b THE CUT IS THE ARTICLE\'S OWN: a paragraph that opens with the next number of the article\'s run and a dash opens a section, and a number that is not the next one (a list inside a section) opens none; the entry\'s title line and the headings that stand right before a numbered paragraph go with that section, so no unit is a heading alone; a section no longer than the window is one unit, whole; a longer one is cut into the least number of pieces that holds it, each no longer than the window and none too short to stand alone, each ending at the end of a paragraph or of a sentence, and never right after a heading; an article with no numbered section is cut the same way as one section numbered 0; the units stand in order with no overlap; and the cut is pure -- the same text gives the same units',
          JSON.stringify([...new Set(unitsF.map((u) => u.n))]) === '[1,2,3,4,5]'
          && ofN(1).length === 1 && textF(ofN(1)[0]).startsWith('TITLE\n\nGroup one:\n\n1 - alpha') && textF(ofN(1)[0]).endsWith('a second paragraph of section one.')
          && ofN(2).length === 1 && textF(ofN(2)[0]).startsWith('Group two:\n\nSub group:\n\n2 - beta') && textF(ofN(2)[0]).includes('7 - a list item') && textF(ofN(2)[0]).endsWith('8 - another list item.')
          && three.length === Math.ceil((fixture.indexOf('\n\n4 - ') - fixture.indexOf('3 - gamma')) / SEC.SECTION_CHARS) && three.every((u, i) => u.k === i + 1 && u.end - u.start <= SEC.SECTION_CHARS && u.end - u.start >= SEC.SECTION_TAIL_CHARS && textF(u).endsWith('.'))
          && four.length >= 2 && four.every((u) => u.end - u.start <= SEC.SECTION_CHARS && u.end - u.start >= SEC.SECTION_TAIL_CHARS && !textF(u).endsWith('A heading inside:')) && four.some((u) => textF(u).includes('A heading inside:\n\nepsilon'))
          && ofN(5).length === 1 && textF(ofN(5)[0]) === '5 - short.'
          && unitsF.every((u, i) => i === 0 || u.start >= unitsF[i - 1].end) && unitsF.every((u) => u.end - u.start <= SEC.SECTION_CHARS)
          && unitsP.length >= 3 && unitsP.every((u, i) => u.n === 0 && u.k === i + 1 && u.end - u.start <= SEC.SECTION_CHARS) && plain.slice(unitsP[0].start, unitsP[0].end).startsWith('No numbered section here.')
          && JSON.stringify(SEC.cutArticle(fixture)) === JSON.stringify(unitsF) && SEC.cutArticle('').length === 0 && SEC.cutArticle('   \n\n  ').length === 0,
          ascii(JSON.stringify([unitsF.map((u) => [u.n, u.k, u.end - u.start]), unitsP.map((u) => [u.n, u.k, u.end - u.start])])));

        // the search, in one fresh process: fresh copies of the module (each has its own memo), each opened once from its own working folder
        const tmpS = fsS.mkdtempSync(path.join(osS.tmpdir(), 'cc30-e2-'));
        const bodyS = secText.slice(secText.indexOf('\n') + 1);
        const folderS = (name, bytes) => { const dir = path.join(tmpS, name, 'lib', 'data'); fsS.mkdirSync(dir, { recursive: true }); fsS.writeFileSync(path.join(dir, 'fiqh-sections.index.json.gz'), bytes); return path.join(tmpS, name); };
        const headedS = (h) => zlibS.gzipSync(Buffer.from(JSON.stringify(h) + '\n' + bodyS, 'utf8'), { level: 1 });
        const casesS = [
          ['asked', REPO, true], ['not_asked', REPO, false],
          ['other_records', folderS('other_records', headedS({ ...headS, records: '0'.repeat(64) })), true],
          ['other_articles', folderS('other_articles', headedS({ ...headS, articles: '0'.repeat(64) })), true],
          ['other_format', folderS('other_format', headedS({ ...headS, format: headS ? headS.format + 1 : 0 })), true],
          ['other_window', folderS('other_window', headedS({ ...headS, size: headS ? headS.size + 1 : 0 })), true],
          ['other_count', folderS('other_count', headedS({ ...headS, count: headS ? headS.count + 1 : 0 })), true],
          ['not_a_file', folderS('not_a_file', Buffer.from('not a gzip file')), true],
        ];
        const withArt = records.filter((r) => entryIds.has(Number(String(r.id).slice(1))));
        const bareRec = records.find((r) => !entryIds.has(Number(String(r.id).slice(1))));
        const probesS = [100, 900, 1700].map((k) => withArt[k % withArt.length].term).concat(bareRec ? [bareRec.term] : []);
        const childS = [
          'import { pathToFileURL } from "node:url";',
          'const [cases, probes, modulePath, sectionsPath] = JSON.parse(process.argv[1]);',
          'const SEC = await import(pathToFileURL(sectionsPath).href);',
          'const out = [];',
          'for (const [name, cwd, asked] of cases) {',
          '  process.chdir(cwd);',
          '  const ENC = await import(pathToFileURL(modulePath).href + "?case=" + name);',
          '  const before = [ENC.encyclopediaOpened({ sections: true }), ENC.encyclopediaReady({ sections: true })];',
          '  const ok = asked ? await ENC.warmEncyclopedia({ sections: true }) : await ENC.warmEncyclopedia();',
          '  const found = [];',
          '  for (const q of probes) {',
          '    const got = await ENC.searchStoredCorpus(q, asked ? { limit: 6, sections: true } : { limit: 6 });',
          '    found.push([got.recordCount, got.records.length, new Set(got.records.map((r) => r.id)).size, got.records.every((r) => ENC.isStoredCorpusRecord(r)),',
          '      got.records.map((r) => [r.id, "section" in r ? r.section : null, "piece" in r ? r.piece : null, r.snippet.length, r.snippet === r.text, "section" in r ? (() => { const text = SEC.articleByNumber(Number(r.id.slice(1))); const u = SEC.cutArticle(text).find((x) => x.n === r.section && x.k === r.piece); return !!u && text.slice(u.start, u.end) === r.snippet; })() : null, typeof r.term === "string" && r.term !== "", Number.isInteger(r.part)])]);',
          '  }',
          '  out.push([name, before, ok, ENC.encyclopediaOpened({ sections: true }), ENC.encyclopediaReady({ sections: true }), ENC.encyclopediaOpened(), ENC.encyclopediaReady(), found]);',
          '}',
          'console.log("E2CASES " + JSON.stringify(out));',
        ].join('\n');
        const ranS = spawnS(process.execPath, ['--input-type=module', '-e', childS, JSON.stringify([casesS, probesS, path.join(REPO, 'lib/encyclopedia.js'), path.join(REPO, 'lib/encyclopedia-sections.js')])], { cwd: REPO, encoding: 'utf8', timeout: 240000, maxBuffer: 32 * 1024 * 1024, env: { ...process.env, CC52_E_INDEX: 'off' } }); // (CC52 E: this row is on the sections file itself)
        try { fsS.rmSync(tmpS, { recursive: true, force: true }); } catch { /* the guard's own temporary folder */ }
        const lineS = String(ranS.stdout || '').split('\n').find((l) => l.startsWith('E2CASES '));
        const gotS = lineS ? JSON.parse(lineS.slice(8)) : [];
        const caseS = Object.fromEntries(gotS.map((g) => [g[0], g]));
        const rowsOf = (g) => (g ? g[7].flatMap((f) => f[4]) : []);
        const bySections = (g) => !!g && g[2] === true && g[3] === 'sections' && g[4] === true && g[5] === 'none' && g[6] === false
          && g[7].every((f) => f[0] === withArticle && f[1] <= 6 && f[1] === f[2] && f[3] === true) && g[7].slice(0, 3).every((f) => f[1] >= 1)
          && rowsOf(g).length >= 3 && rowsOf(g).every((r) => Number.isInteger(r[1]) && r[1] >= 0 && Number.isInteger(r[2]) && r[2] >= 1 && r[3] >= 1 && r[3] <= SEC.SECTION_CHARS && r[4] === true && r[5] === true && r[6] === true && r[7] === true);
        const byRecords = (g, askedIt) => !!g && g[2] === true && ['built', 'prebuilt'].includes(g[3]) && g[4] === askedIt && g[6] === true
          && g[7].every((f) => f[0] === records.length && f[3] === true) && rowsOf(g).length >= 3 && rowsOf(g).every((r) => r[1] === null && r[2] === null);
        const answersS = (g) => JSON.stringify(g ? g[7] : null);
        const fallbacks = ['other_records', 'other_articles', 'other_format', 'other_window', 'other_count', 'not_a_file'];
        ok('CC30-E2c THE SEARCH BY SECTIONS: in a fresh process a caller that asks for the sections is answered from them -- the records\' own index is not opened at all -- each row one unit of one article: its entry\'s number, title and volume, the section and the piece, and for its text the unit itself -- the characters the cutter gives that section and piece of the article, letter for letter -- never longer than the window; one row an article, never more rows than asked, each a stored record of the encyclopedia; the count it reports is the count of the articles; a bare headword\'s title brings no row of its own entry; a caller that does not ask is answered from the records exactly as before (no section, the records\' count) and is not told the sections are open; and a sections file whose head names another records file, other articles, another format, another window or another count, and a file that is no gzip file, are each answered from the records in the same call, the same rows as the caller that does not ask',
          gotS.length === 8 && gotS.every((g) => g[1][0] === 'none' && g[1][1] === false)
          && bySections(caseS.asked) && byRecords(caseS.not_asked, false) && caseS.not_asked[3] === 'built'
          && (!bareRec || !rowsOf({ 7: [caseS.asked[7][3]] }).some((r) => r[0] === bareRec.id))
          && fallbacks.every((name) => byRecords(caseS[name], true) && answersS(caseS[name]) === answersS(caseS.not_asked)),
          ascii(JSON.stringify([ranS.status, gotS.map((g) => [g[0], g[1], g[2], g[3], g[4], g[5], g[6], g[7].map((f) => f.slice(0, 4))]), String(ranS.stderr || '').slice(0, 160)])));

        // ---------------------------------------------------------------- CC52 E (2026-12-28): THE SAME INDEX, READ AS IT LIES ON THE DISK
        // lib/data/fiqh-sections.flat.bin (tools/build-encyc-flat.mjs, from the sections file) opened and searched by lib/encyclopedia-flat.js. MEASURED (CC52-evidence/E-MEASURE.txt): opening 2,169 -> 26 ms (a slow core 4,871 -> 54); 500 queries, 15.4 M units: 0 differ.
        {
          const FLAT = await esm('lib/encyclopedia-flat.js'); const CU52 = await esm('lib/cures.js'); const { default: Mini52 } = await esm('node_modules/minisearch/dist/es/index.js'); const secGz = fsS.readFileSync(secPath); const flatPath = path.join(REPO, 'lib/data/fiqh-sections.flat.bin');
          const flatBytes = fsS.existsSync(flatPath) ? fsS.readFileSync(flatPath) : Buffer.alloc(0); const want52 = await ENC.encycFlatFile(secGz); const told52 = FLAT.flatHead(flatBytes); const h52 = (told52 && told52.head) || {}; const store52 = FLAT.openFlat(flatBytes); const { format: _f52, ...rest52 } = headS || {};
          const names52 = ['letters', 'nodeEdge', 'nodeWord', 'nodeEnd', 'edgeAt', 'edgeLen', 'edgeTo', 'wordLen', 'place0', 'place1', 'unit', 'times', 'length0', 'length1', 'a', 'n', 'k', 's', 'e'];
          ok('CC52-Ea THE FLAT FILE IS THE SECTIONS FILE\'S: its head holds the sections file\'s own head and that file\'s SHA-256, and its bytes are what the tool\'s own writer makes of that file today; it is one of the function\'s files beside the sections file, which stays; opened, its arrays are the file\'s own bytes and nothing is copied or built',
            flatBytes.length > 0 && flatBytes.equals(want52) && h52.format === FLAT.ENCYC_FLAT_FORMAT && h52.of === sha(secGz) && Object.entries(rest52).every(([k, v]) => JSON.stringify(h52[k]) === JSON.stringify(v)) && bundled.includes('data/fiqh-sections.flat.bin,') && bundled.includes('data/fiqh-sections.index.json.gz,')
            && !!store52 && names52.every((n) => store52[n].buffer === flatBytes.buffer) && store52.wordLen.length === h52.words && store52.a.length === unitsAll && store52.unit.length === store52.times.length, ascii(JSON.stringify([flatBytes.length, want52.length, h52.format, h52.words])));
          // small indexes of made-up words over a few letters: words that begin others, end inside an edge, differ by a slip, stand twice in a query
          let seed52 = 7; const rnd52 = (n) => { seed52 = (seed52 * 48271) % 2147483647; return seed52 % n; }; const word52 = () => Array.from({ length: 1 + rnd52(9) }, () => 'abcd'[rnd52(rnd52(3) ? 2 : 4)]).join(''); const many52 = (n) => Array.from({ length: n }, word52); const bits52 = (x) => Buffer.from(new Float64Array([x]).buffer).toString('hex');
          const opts52 = { idField: 'id', fields: ['search', 'term'], storeFields: ['a', 'n', 'k', 's', 'e'], processTerm: (t) => t.toLowerCase() || null }; let lists52 = 0; let differ52 = 0; let tied52 = 0; let empty52 = 0;
          for (let round = 0; round < 12; round += 1) {
            const made = new Mini52(opts52); for (let id = 0; id < 60 + round * 40; id += 1) made.add({ id: 'u' + id, search: many52(1 + rnd52(30)).join(' '), term: many52(1 + rnd52(2)).join(' '), a: id, n: rnd52(9), k: 1, s: id * 3, e: id * 3 + 2 });
            const mini = Mini52.loadJSON(JSON.stringify(made), opts52); const bytes = FLAT.flatFile({ head: { format: 1, count: mini.documentCount }, of: 'x', mini }); const store = FLAT.openFlat(bytes);
            for (let q = 0; q < 60; q += 1) { const words = q === 0 ? ['zzzz'] : many52(1 + rnd52(6)); if (q % 5 === 1) words.push(words[0]); const x = mini.search(words.join(' '), { prefix: true, fuzzy: 0.2, combineWith: 'OR', boost: { term: 4 } }); const y = FLAT.searchFlat(store, words, { fuzzy: 0.2, boost: [1, 4] });
              lists52 += 1; if (!x.length) empty52 += 1; tied52 += x.filter((r, i) => i && r.score === x[i - 1].score).length; if (x.length !== y.length || x.some((r, i) => r.a !== store.a[y[i].unit] || r.n !== store.n[y[i].unit] || bits52(r.score) !== bits52(y[i].score))) differ52 += 1; }
          }
          ok('CC52-Eb THE SAME SEARCH: over twelve small indexes of made-up words (words that begin other words, that end inside an edge of the tree, that are a slip apart, that a query holds twice, that no unit holds) the flat form gives every query the units MiniSearch itself gives, in its order, with its scores to the last bit, units of one score too',
            lists52 === 720 && differ52 === 0 && tied52 > 100 && empty52 >= 12, ascii(JSON.stringify([lists52, differ52, tied52, empty52])));
          // the real file, in one fresh process: the product's own answer from the two forms, and what it does with a file that is not these files'
          const tmp52 = fsS.mkdtempSync(path.join(osS.tmpdir(), 'cc52-e-')); const folder52 = (name, bytes, sections) => { const dir = path.join(tmp52, name, 'lib', 'data'); fsS.mkdirSync(dir, { recursive: true }); fsS.writeFileSync(path.join(dir, 'fiqh-sections.flat.bin'), bytes); if (sections) fsS.writeFileSync(path.join(dir, 'fiqh-sections.index.json.gz'), sections); return path.join(tmp52, name); };
          const at52 = told52 ? told52.at : 0; const headed52 = (h) => { const line = JSON.stringify({ ...h52, ...h }); const long = Math.ceil((Buffer.byteLength(line) + 1) / 8) * 8; return Buffer.concat([Buffer.from(line + ' '.repeat(long - Buffer.byteLength(line) - 1) + '\n'), flatBytes.subarray(at52)]); };
          const cases52 = [['flat', REPO, 'on'], ['parsed', REPO, 'off'], ['other_records', folder52('other_records', headed52({ records: '0' })), 'on'], ['other_articles', folder52('other_articles', headed52({ articles: '0' })), 'on'], ['other_window', folder52('other_window', headed52({ size: 1 })), 'on'], ['other_format', folder52('other_format', headed52({ format: 9 })), 'on'],
            ['cut_short', folder52('cut_short', flatBytes.subarray(0, flatBytes.length - 8)), 'on'], ['no_such_file', folder52('no_such_file', Buffer.from('not such a file')), 'on'], ['neither', folder52('neither', Buffer.from('not such a file'), Buffer.from('nor this')), 'on']];
          const asks52 = withArt.filter((_r, i) => i % 71 === 3).map((r) => r.term).concat(['ما حكم المسح على الجوارب إذا كان فيها خرق؟', 'هل يجوز إخراج زكاة الفطر نقودا', 'كم مدة خيار الشرط في البيع', 'رجل طلق زوجته ثلاثا في مجلس واحد', bareRec ? bareRec.term : 'x']);
          const child52 = ['import { pathToFileURL } from "node:url";', 'const [cases, asks, modulePath] = JSON.parse(process.argv[1]);', 'const out = [];', 'for (const [name, cwd, sw] of cases) {', '  process.chdir(cwd); process.env.CC52_E_INDEX = sw;', '  const ENC = await import(pathToFileURL(modulePath).href + "?flat=" + name);', '  const ok = await ENC.warmEncyclopedia({ sections: true });',
            '  const found = []; for (const q of name === "flat" || name === "parsed" ? asks : asks.slice(0, 2)) for (const limit of [6, 40]) found.push(JSON.stringify(await ENC.searchStoredCorpus(q, { limit, sections: true })));', '  out.push([name, ok, ENC.encyclopediaOpened({ sections: true }), ENC.encyclopediaSectionsForm(), found]);', '}',
            'process.chdir(cases[0][1]); process.env.CC52_E_INDEX = "on"; const W = await import(pathToFileURL(modulePath).href + "?flat=apart"); await W.warmEncyclopedia({ sections: true, apart: true }); const said = []; for (const q of asks.slice(0, 5)) said.push(JSON.stringify(await W.searchStoredCorpus(q, { limit: 6, sections: true, apart: true })));',
            'out.push(["apart", true, W.encyclopediaOpened({ sections: true, apart: true }), W.encyclopediaSectionsForm(), said]);', 'process.stdout.write("E52 " + JSON.stringify(out) + "\\n", () => process.exit(0)); // (CC52B G: it leaves when what it says is written: on Linux a pipe is written later, and an exit cut it at 168,310 letters)'].join('\n');
          const file52 = path.join(tmp52, 'child.mjs'); fsS.writeFileSync(file52, child52.replace('process.argv[1]', 'process.argv[2]')); const ran52 = spawnS(process.execPath, [file52, JSON.stringify([cases52, asks52, path.join(REPO, 'lib/encyclopedia.js')])], { cwd: REPO, encoding: 'utf8', timeout: 240000, maxBuffer: 256 * 1024 * 1024 });
          try { fsS.rmSync(tmp52, { recursive: true, force: true }); } catch { /* the guard's own temporary folder */ }
          const line52 = String(ran52.stdout || '').split('\n').find((l) => l.startsWith('E52 ')); const got52 = Object.fromEntries((line52 ? JSON.parse(line52.slice(4)) : []).map((g) => [g[0], g])); const of52 = (n) => got52[n] || [n, false, '', '', []];
          ok('CC52-Ec THE SAME ANSWERS FROM THE TWO FORMS: in a fresh process every title and question asked is given, at six rows and at forty, the records the sections file gives, in its order, letter for letter; the worker thread opens the flat file too and answers the same; the word for how the index was opened is the one it was',
            of52('flat')[4].length === asks52.length * 2 && asks52.length > 30 && JSON.stringify(of52('flat')[4]) === JSON.stringify(of52('parsed')[4]) && of52('flat')[3] === 'flat' && of52('parsed')[3] === 'parsed' && of52('flat')[2] === 'sections' && of52('parsed')[2] === 'sections' && of52('apart')[2] === 'apart_sections' && of52('apart')[3] === 'none'
            && of52('apart')[4].length === 5 && of52('apart')[4].every((s, i) => s === of52('flat')[4][i * 2]), ascii(JSON.stringify([ran52.status, Object.values(got52).map((g) => [g[0], g[1], g[2], g[3], g[4].length]), String(ran52.stderr || '').slice(0, 200)])));
          ok('CC52-Ed A FLAT FILE THAT IS NOT THESE FILES\': one whose head names another records file, other articles, another window or another format, one that is cut short and one that is no such file at all: the sections file is opened as before and gives the same rows; where that is not there either the records answer; the row is CC52_E_INDEX, on where it is not set, off by off, false and 0',
            ['other_records', 'other_articles', 'other_window', 'other_format', 'cut_short', 'no_such_file'].every((n) => of52(n)[2] === 'sections' && of52(n)[3] === 'parsed' && JSON.stringify(of52(n)[4]) === JSON.stringify(of52('flat')[4].slice(0, 4))) && of52('neither')[2] === 'built' && of52('neither')[3] === 'none' && of52('neither')[4].length === 4 && !of52('neither')[4].some((s) => s.includes('"section"'))
            && !!CU52.CURES.EI && CU52.CURES.EI.row === 'CC52_E_INDEX' && CU52.cureOn('EI', {}) === true && ['off', 'false', '0'].every((v) => CU52.cureOn('EI', { CC52_E_INDEX: v }) === false), ascii(JSON.stringify(Object.values(got52).map((g) => [g[0], g[2], g[3], g[4].length]))));
        }

        // the gather: what it asks of the encyclopedia, and what the judge is shown
        const UNIT = '3 - ' + sent('theta', 13);
        const gatherS = async ({ encycSections, encycWait, plan = null, open = false }) => {
          // (a part's search is asked only of an index that is already open, as before: `open`)
          let ready = open === true; const warmed = []; const readyArgs = []; const searched = []; const openedArgs = [];
          const out = await BW2.gatherBw2({ question: WQL.w1.question, band: 'adult', libFlagValue: '', budgetMs: 900, encycColdMs: 300,
            ...(encycWait === undefined ? {} : { encycWait }), ...(encycSections === undefined ? {} : { encycSections }), ...(plan ? { plan } : {}),
            deps: { runTool: async () => ({ text: '', added: [], calls: 0 }),
              encyclopediaReady: (...a) => { readyArgs.push(a.length ? JSON.stringify(a[0]) : 'bare'); return ready; },
              warmEncyclopedia: (...a) => { warmed.push(a.length ? JSON.stringify(a[0]) : 'bare'); return new Promise((resolve) => { setTimeout(() => { ready = true; resolve(true); }, 40); }); },
              searchStoredCorpus: async (q, o) => { searched.push(JSON.stringify(o)); return { records: [{ id: 'F00001', term: 't', part: 1, snippet: UNIT, text: UNIT, section: 3, piece: 1 }] }; },
              encyclopediaRow: (rec) => ({ kind: 'encyclopedia', recordId: rec.id, title: rec.term, text: rec.snippet }),
              encyclopediaOpened: (...a) => { openedArgs.push(a.length ? JSON.stringify(a[0]) : 'bare'); return a.length && a[0] && a[0].sections === true ? 'sections' : 'prebuilt'; } } });
          const rows = (out.results || {}).encyclopedia || [];
          return { rows: rows.length, full: rows.length ? rows[0].fullText === UNIT : null, index: out.encycIndex, warmed: [...new Set(warmed)].join('|'), ready: [...new Set(readyArgs)].join('|'), searched: [...new Set(searched)].join('|'), opened: [...new Set(openedArgs)].join('|') };
        };
        const twoParts = { parts: [{ text: 'first part', title: '', query: 'first part', fatwaQuery: 'first part' }, { text: 'second part', title: '', query: 'second part', fatwaQuery: 'second part' }], chapter: null, single: null };
        const sOn = await gatherS({ encycSections: true, encycWait: true });
        const sOnNoWait = await gatherS({ encycSections: true, encycWait: false });
        const sOff = await gatherS({ encycSections: false, encycWait: true });
        const sBare = await gatherS({});
        const sParts = await gatherS({ encycSections: true, encycWait: true, plan: twoParts, open: true });
        const sPartsOff = await gatherS({ encycWait: true, plan: twoParts, open: true });
        const asks = [['adult', {}], ['adult', { CC30_E2_SECTIONS: 'off' }], ['adult', { CC30_E2_SECTIONS: 'false' }], ['adult', { CC30_E2_SECTIONS: '0' }], ['adult', { CC30_E2_SECTIONS: 'on' }], ['adult', { CC30_E1_PREBUILT_INDEX: 'off' }], ['teen', {}], ['young', {}], [undefined, {}]].map(([band, env]) => BW2.encyclopediaSectionsAsked(band, env));
        ok('CC30-E2d THE GATHER ASKS THE ENCYCLOPEDIA BY ITS SECTIONS: where it is asked to, every word it says to the encyclopedia names the sections -- is it open, open it (from the prebuilt file where the wait of E1 is asked too, and without it where not), the whole question\'s search of six and each part\'s search of three, and how it was opened -- and the row keeps the unit whole; where it is not asked (the switch off, or a caller that names nothing) every word is the word of before; the sections are asked on an adult\'s turn with the switch on, whatever E1\'s switch says, and never for a young or a teen reader',
          sOn.rows === 1 && sOn.full === true && sOn.index === 'sections' && sOn.warmed === '{"prebuilt":true,"sections":true}' && sOn.ready === '{"sections":true}' && sOn.searched === '{"limit":6,"sections":true}' && sOn.opened === '{"sections":true}'
          && sOnNoWait.warmed === '{"prebuilt":false,"sections":true}' && sOnNoWait.searched === '{"limit":6,"sections":true}'
          && sOff.rows === 1 && sOff.index === 'prebuilt' && sOff.warmed === '{"prebuilt":true}' && sOff.ready === 'bare' && sOff.searched === '{"limit":6}' && sOff.opened === 'bare'
          && sBare.warmed === 'bare' && sBare.ready === 'bare' && (sBare.searched === '' || sBare.searched === '{"limit":6}') && sBare.opened === 'bare'
          && sParts.searched.split('|').sort().join('|') === '{"limit":3,"sections":true}|{"limit":6,"sections":true}' && sParts.ready === '{"sections":true}' && sParts.warmed === ''
          && sPartsOff.searched.split('|').sort().join('|') === '{"limit":3}|{"limit":6}' && sPartsOff.ready === 'bare' && sPartsOff.warmed === ''
          && JSON.stringify(asks) === '[true,false,false,false,true,true,false,false,false]',
          ascii(JSON.stringify([sOn, sOnNoWait, sOff, sBare, sParts, sPartsOff, asks])));

        // the turn and the gather beside the reading; and the judge is shown the unit whole
        const turnS = async ({ env = {}, band = 'adult', pregather = false }) => {
          const t = { writes: [], ended: 0, headers: {}, statusCode: 200, status(c) { this.statusCode = c; return this; }, setHeader(k, v) { this.headers[k] = v; }, write(c) { this.writes.push(String(c)); return true; }, end() { this.ended += 1; }, flushHeaders() {} };
          const facade = SSEL.createFinalizedSseResponse(t, { finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [] }) });
          let ready = false; const warmed = []; const searched = []; let listing = '';
          const deps = {
            runTool: async () => ({ text: '', added: [], calls: 0 }),
            encyclopediaReady: () => ready,
            warmEncyclopedia: (...a) => { warmed.push(a.length ? JSON.stringify(a[0]) : 'bare'); return new Promise((resolve) => { setTimeout(() => { ready = true; resolve(true); }, 40); }); },
            searchStoredCorpus: async (q, o) => { searched.push(JSON.stringify(o)); return { records: [{ id: 'F00001', term: 't', part: 1, snippet: UNIT, text: UNIT, section: 3, piece: 1 }] }; },
            encyclopediaRow: (rec) => ({ kind: 'encyclopedia', recordId: rec.id, title: rec.term, text: rec.snippet, bookTitle: 'e' }),
            encyclopediaOpened: (...a) => (a.length && a[0] && a[0].sections === true ? 'sections' : 'prebuilt'),
            ask: async ({ user }) => { listing = String(user); const d = {}; for (const m of user.matchAll(/^\[(\d+)\] /gmu)) d[m[1]] = 1; return JSON.stringify({ d }); },
            callWriter: async ({ onText }) => { onText('x [[1]].'); return { stop_reason: 'end_turn', usage: {} }; },
          };
          // (CC31 I: the turn that opens its index on the serving thread -- I's switch off; with it on: row CC31-If)
          const turnEnv = { ...process.env, CC30_F2_ANY_WORD: 'off', CC30_L1_LIBRARY_POOL: 'off', CC31_I_INDEX_APART: 'off', BW2_RETRIEVAL_MS: '900', ...env };
          const pre = pregather ? BW2.startBw2Pregather({ question: WQL.w1.question, runtime: 'STORED_FIQH', band, libFlagValue: '', libToken: '', takhrijWired: false, env: turnEnv, deps }) : null;
          const out = await BW2.runBw2Turn({
            question: WQL.w1.question, messages: [{ role: 'user', content: WQL.w1.question }], wire: BW2.createBw2Wire(facade), band, libFlagValue: '', libToken: '', runtime: 'STORED_FIQH',
            cards: { buildSourceTag: ASKL.buildSourceTag, buildBookTag: ASKL.buildBookTag, encyclopediaCards: false, max: 3 }, env: turnEnv, ...(pre ? { pregather: pre } : {}), deps,
          });
          return { warmed: [...new Set(warmed)].join('|'), searched: [...new Set(searched)].join('|'), index: out.telemetry.encycIndex, whole: listing.includes(UNIT.replace(/\s+/gu, ' ')) };
        };
        const uOn = await turnS({});
        const uOff = await turnS({ env: { CC30_E2_SECTIONS: 'off' } });
        const uE1Off = await turnS({ env: { CC30_E1_PREBUILT_INDEX: 'off' } });
        const uTeen = await turnS({ band: 'teen' });
        const uPre = await turnS({ pregather: true });
        const uPreOff = await turnS({ pregather: true, env: { CC30_E2_SECTIONS: 'off' } });
        ok('CC30-E2e THROUGH THE TURN: on an adult\'s turn every request to the encyclopedia names its sections -- the turn\'s first one too, the turn\'s own gather and the gather beside the reading -- the judge is shown the unit that matched, whole (a unit is never longer than its window), and the turn says the index it read in the closed word; with the switch off, and on a turn that is not an adult\'s, every request is the request of before; with E1\'s switch off the sections are asked without the prebuilt records',
          uOn.warmed === '{"prebuilt":true,"sections":true}' && uOn.searched === '{"limit":6,"sections":true}' && uOn.index === 'sections' && uOn.whole === true && UNIT.length > 700 && UNIT.length <= SEC.SECTION_CHARS
          && uOff.warmed === '{"prebuilt":true}' && uOff.searched === '{"limit":6}' && uOff.index === 'prebuilt'
          && uE1Off.warmed === '{"prebuilt":false,"sections":true}' && uE1Off.searched === '{"limit":6,"sections":true}'
          && uTeen.warmed === 'bare' && (uTeen.searched === '' || uTeen.searched === '{"limit":6}')
          && uPre.warmed === '{"prebuilt":true,"sections":true}' && uPre.searched === '{"limit":6,"sections":true}' && uPre.index === 'sections'
          && uPreOff.warmed === '{"prebuilt":true}' && uPreOff.searched === '{"limit":6}',
          ascii(JSON.stringify([uOn, uOff, uE1Off, uTeen, uPre, uPreOff, UNIT.length])));
      }
      // ---------------------------------------------------------------- CC31 I (2026-12-22): THE INDEXES ARE OPENED APART FROM THE SERVING THREAD
      // MEASURED (LIVE15, three cold instances): opened on the serving thread, the prebuilt records index held the process 661 to 707 ms in one
      // stretch and the sections index about 1,580 ms; a reply that arrived in that stretch was not read and was then thrown away as late (the
      // phrases, twice of two). On an adult's turn the gather asks the encyclopedia APART: one worker thread of Node opens what E1 and E2 ask
      // and answers the searches by message (lib/encyclopedia.js startApart, lib/encyclopedia-worker.js); where it does not serve, the records'
      // index is built on this thread in steps, as 24617ce9 built it. Switch CC31_I_INDEX_APART (lib/before-writing-v2.js encyclopediaApartAsked).
      {
        const fsI = require('fs'); const osI = require('os'); const zlibI = require('zlib'); const { spawn: spawnI } = require('child_process');
        const ENCI = await esm('lib/encyclopedia.js'); // (read for its constant words alone: these rows open nothing in this process)
        const CUI = await esm('lib/cures.js');
        const srcI = (f) => fsI.readFileSync(path.join(REPO, f), 'utf8');
        const countI = (s, a) => s.split(a).length - 1;
        const recordsI = JSON.parse(zlibI.gunzipSync(fsI.readFileSync(path.join(REPO, 'lib/data/fiqh-search.json.gz'))).toString('utf8'));
        const probesI = [100, 900, 2000].map((k) => recordsI[k % recordsI.length].term);
        const tmpI = fsI.mkdtempSync(path.join(osI.tmpdir(), 'cc31-i-'));
        // stand-in workers (each a file of its own): what a worker may do that is not the product's own
        const FAKE = "const fake = { id: 'FAKE1', term: 't', part: 1, snippet: 's', text: 'x', sourceType: 'stored_fiqh_encyclopedia_record', publisher: 'p', attributedTo: null };";
        const ANSWERS = "parentPort.on('message', (m) => { if (m && m.type === 'search') parentPort.postMessage({ type: 'found', id: m.id, records: [fake], queryTokens: ['a'], recordCount: 7 }); });";
        const workerI = (name, lines) => { const p = path.join(tmpI, name + '.mjs'); fsI.writeFileSync(p, ["import { parentPort } from 'node:worker_threads';", ...lines].join('\n')); return p; };
        const wk = {
          ready_at_once: workerI('ready_at_once', [FAKE, ANSWERS, "parentPort.postMessage({ type: 'ready', ok: true, opened: 'sections' });"]),
          ready_late: workerI('ready_late', [FAKE, ANSWERS, "setTimeout(() => parentPort.postMessage({ type: 'ready', ok: true, opened: 'sections' }), 1200);"]),
          throws: workerI('throws', ["throw new Error('this worker cannot open');"]),
          refuses: workerI('refuses', ["parentPort.on('message', () => {});", "parentPort.postMessage({ type: 'ready', ok: false, opened: 'none' });"]),
          odd_word: workerI('odd_word', [FAKE, ANSWERS, "parentPort.postMessage({ type: 'ready', ok: true, opened: 'somewhere' });"]),
          dies_on_search: workerI('dies_on_search', ["parentPort.on('message', () => { process.exit(1); });", "parentPort.postMessage({ type: 'ready', ok: true, opened: 'sections' });"]),
          never: workerI('never', ["parentPort.on('message', () => {});"]),
        };
        const HEAD = [
          'import { pathToFileURL } from "node:url";',
          'import { createHash } from "node:crypto";',
          'const A = JSON.parse(process.argv[2]);',
          'globalThis.fetch = () => Promise.reject(new Error("no network in this row"));',
          'const ENC = await import(pathToFileURL(A.module).href);',
          'const sig = (found) => [found.recordCount, found.queryTokens.length, found.records.map((r) => r.id).join(","), createHash("sha256").update(JSON.stringify(found.records)).digest("hex").slice(0, 16), found.records.length > 0 && found.records.every((r) => ENC.isStoredCorpusRecord(r) && Object.isFrozen(r))];',
          'const wait = (ms) => new Promise((r) => setTimeout(r, ms));',
          'const until = async (test, ms) => { const end = Date.now() + ms; while (!test() && Date.now() < end) await wait(20); return test(); };',
          'let longest = 0; let last = performance.now(); const tick = setInterval(() => { const now = performance.now(); if (now - last > longest) longest = now - last; last = now; }, 2);',
          'const SA = { prebuilt: true, sections: true, apart: true, deps: { workerFile: A.worker } };',
          'const S6 = { limit: 6, sections: true, apart: true };',
          'const out = {};',
        ];
        const TAIL = ['clearInterval(tick);', 'console.log("ICASE " + JSON.stringify(out));', 'setTimeout(() => process.exit(0), 300).unref();'];
        const CODE = {
          // this thread, as every other caller is answered: the sections, and the records
          here: [
            'out.sections = []; for (const q of A.probes) out.sections.push(sig(await ENC.searchStoredCorpus(q, { limit: 6, sections: true })));',
            'out.longest = Math.round(longest);',
            'out.word = [ENC.encyclopediaOpened({ sections: true }), ENC.encyclopediaApartState().state];',
            'out.records = []; for (const q of A.probes) out.records.push(sig(await ENC.searchStoredCorpus(q, { limit: 6 })));',
          ],
          // the product own worker, the sections: a cold process, then the gather itself
          apart: [
            'out.before = [ENC.encyclopediaOpened(), ENC.encyclopediaOpened({ sections: true, apart: true }), ENC.encyclopediaReady({ sections: true, apart: true }), ENC.encyclopediaApartState().state];',
            'out.warm = await ENC.warmEncyclopedia({ prebuilt: true, sections: true, apart: true });',
            'out.longest = Math.round(longest);',
            'out.word = ENC.encyclopediaOpened({ sections: true, apart: true });',
            'out.ready = ENC.encyclopediaReady({ sections: true, apart: true });',
            'out.found = []; for (const q of A.probes) out.found.push(sig(await ENC.searchStoredCorpus(q, S6)));',
            'const BW2 = await import(pathToFileURL(A.bw2).href);',
            'const g = await BW2.gatherBw2({ question: A.probes[0], band: "adult", libFlagValue: "", budgetMs: 3000, encycColdMs: 300, encycWait: true, encycSections: true, encycApart: true, deps: { runTool: async () => ({ text: "", added: [], calls: 0 }) } });',
            'out.gather = [((g.results || {}).encyclopedia || []).length, g.encyclopediaCold === true, g.encycIndex];',
            'out.here = [ENC.encyclopediaOpened(), ENC.encyclopediaOpened({ sections: true }), ENC.encyclopediaReady(), ENC.encyclopediaReady({ sections: true })];',
            'out.state = ENC.encyclopediaApartState();',
          ],
          // the gather on a cold process whose budget ends before the worker is open
          late_gather: [
            'const BW2 = await import(pathToFileURL(A.bw2).href);',
            'const g = await BW2.gatherBw2({ question: A.probes[0], band: "adult", libFlagValue: "", budgetMs: 120, encycColdMs: 300, encycWait: true, encycSections: true, encycApart: true, deps: { runTool: async () => ({ text: "", added: [], calls: 0 }) } });',
            'out.gather = [((g.results || {}).encyclopedia || []).length, g.encyclopediaCold === true, g.encycIndex];',
            'out.stateLate = ENC.encyclopediaApartState();',
            'out.opened = await until(() => ENC.encyclopediaApartState().state === "open", 20000);',
            'const g2 = await BW2.gatherBw2({ question: A.probes[0], band: "adult", libFlagValue: "", budgetMs: 3000, encycColdMs: 300, encycWait: true, encycSections: true, encycApart: true, deps: { runTool: async () => ({ text: "", added: [], calls: 0 }) } });',
            'out.gather2 = [((g2.results || {}).encyclopedia || []).length, g2.encyclopediaCold === true, g2.encycIndex];',
            'out.built = await until(() => ENC.encyclopediaReady(), 20000);',
            'out.here = [ENC.encyclopediaOpened(), ENC.encyclopediaOpened({ sections: true }), ENC.encyclopediaReady({ sections: true })];',
            'out.state = ENC.encyclopediaApartState();',
          ],
          // the records alone (E2 off), then another caller builds the same index on this thread: one copy
          one_copy: [
            'out.warm = await ENC.warmEncyclopedia({ prebuilt: true, apart: true });',
            'out.word = ENC.encyclopediaOpened({ apart: true });',
            'out.found = []; for (const q of A.probes) out.found.push(sig(await ENC.searchStoredCorpus(q, { limit: 6, apart: true })));',
            'out.hereBefore = [ENC.encyclopediaOpened(), ENC.encyclopediaReady()];',
            'out.stateBefore = ENC.encyclopediaApartState();',
            'out.other = sig(await ENC.searchStoredCorpus(A.probes[0], { limit: 6 }));',
            'out.hereAfter = [ENC.encyclopediaOpened(), ENC.encyclopediaReady()];',
            'out.readyAfter = ENC.encyclopediaReady({ apart: true });',
            'out.wordAfter = ENC.encyclopediaOpened({ apart: true });',
            'out.foundAfter = []; for (const q of A.probes) out.foundAfter.push(sig(await ENC.searchStoredCorpus(q, { limit: 6, apart: true })));',
            'await until(() => ENC.encyclopediaApartState().exited, 5000);',
            'out.stateAfter = ENC.encyclopediaApartState();',
            'out.warmAfter = await ENC.warmEncyclopedia({ prebuilt: true, apart: true });',
            'out.stateLast = ENC.encyclopediaApartState();',
          ],
          // a worker that does not serve from the start: no file, one that throws, one that says it could not open, one that says an unknown word
          falls: [
            'out.warm = await ENC.warmEncyclopedia(SA);',
            'out.longest = Math.round(longest);',
            'out.word = ENC.encyclopediaOpened({ sections: true, apart: true });',
            'out.ready = ENC.encyclopediaReady({ sections: true, apart: true });',
            'out.found = []; for (const q of A.probes) out.found.push(sig(await ENC.searchStoredCorpus(q, S6)));',
            'out.here = [ENC.encyclopediaOpened(), ENC.encyclopediaOpened({ sections: true }), ENC.encyclopediaReady({ sections: true })];',
            'if (A.worker) await until(() => ENC.encyclopediaApartState().exited, 5000);',
            'out.state = ENC.encyclopediaApartState();',
            'out.late = ENC.encyclopediaLate();',
          ],
          // a worker that says it is open and dies when it is asked
          dies_on_search: [
            'out.warm = await ENC.warmEncyclopedia(SA);',
            'out.word = ENC.encyclopediaOpened({ sections: true, apart: true });',
            'out.found = []; for (const q of A.probes) out.found.push(sig(await ENC.searchStoredCorpus(q, S6)));',
            'out.wordAfter = ENC.encyclopediaOpened({ sections: true, apart: true });',
            'out.here = [ENC.encyclopediaOpened(), ENC.encyclopediaOpened({ sections: true }), ENC.encyclopediaReady({ sections: true })];',
            'await until(() => ENC.encyclopediaApartState().exited, 5000);',
            'out.state = ENC.encyclopediaApartState();',
          ],
          // a worker that has not said it is open when the wait ends, and opens after
          unanswered: [
            'const warm = ENC.warmEncyclopedia(SA);',
            'await wait(150);',
            'out.early = [ENC.encyclopediaReady({ sections: true, apart: true }), ENC.encyclopediaOpened({ sections: true, apart: true }), ENC.encyclopediaOpened()];',
            'out.late = [ENC.encyclopediaLate(), ENC.encyclopediaLate()];',
            'out.wordLate = ENC.encyclopediaOpened({ sections: true, apart: true });',
            'out.warm = await warm;',
            'out.wordOpen = ENC.encyclopediaOpened({ sections: true, apart: true });',
            'const one = await ENC.searchStoredCorpus(A.probes[0], S6);',
            'out.fake = [one.records.length, one.records[0] && one.records[0].id, one.recordCount, ENC.isStoredCorpusRecord(one.records[0]), Object.isFrozen(one.records[0])];',
            'out.built = await until(() => ENC.encyclopediaReady(), 20000);',
            'out.longest = Math.round(longest);',
            'out.here = [ENC.encyclopediaOpened(), ENC.encyclopediaOpened({ sections: true }), ENC.encyclopediaReady({ sections: true })];',
            'out.wordLast = ENC.encyclopediaOpened({ sections: true, apart: true });',
            'out.state = ENC.encyclopediaApartState();',
          ],
          // (CC31 I, the repair) a process with nothing else to wait for: held by its worker while it opens and while its search is unanswered, then it ends by itself
          ends_itself: [
            'out.warm = await ENC.warmEncyclopedia(SA);',
            'out.word = ENC.encyclopediaOpened({ sections: true, apart: true });',
            'const one = await ENC.searchStoredCorpus(A.probes[0], S6);',
            'out.fake = [one.records.length, one.records[0] && one.records[0].id];',
            'out.state = ENC.encyclopediaApartState();',
          ],
          // (CC31 I, the repair) a process that had its worker opened and asked it nothing: an open worker with nothing to answer holds nobody
          ends_open: [
            'out.warm = await ENC.warmEncyclopedia(SA);',
            'out.state = ENC.encyclopediaApartState();',
          ],
          // (CC31 I, the repair) a worker that never says its word: once the gather has stopped waiting the process is not held by it
          ends_after_late: [
            'ENC.warmEncyclopedia(SA);',
            'await wait(150);',
            'out.late = ENC.encyclopediaLate();',
            'out.built = await until(() => ENC.encyclopediaReady(), 20000);',
            'out.word = ENC.encyclopediaOpened({ sections: true, apart: true });',
            'out.state = ENC.encyclopediaApartState();',
          ],
          // (CC31 I, the repair) the same, the wait ended in the very instant the worker was asked for -- before its thread was there
          ends_late_at_once: [
            'ENC.warmEncyclopedia(SA);',
            'out.late = ENC.encyclopediaLate();',
            'out.built = await until(() => ENC.encyclopediaReady(), 20000);',
            'out.word = ENC.encyclopediaOpened({ sections: true, apart: true });',
            'out.state = ENC.encyclopediaApartState();',
          ],
          // this thread holds the records index before an apart caller asks: for the records no worker is started, for the sections one is
          here_first: [
            'out.other = sig(await ENC.searchStoredCorpus(A.probes[0], { limit: 6 }));',
            'out.warm = await ENC.warmEncyclopedia({ prebuilt: true, apart: true, deps: { workerFile: A.worker } });',
            'out.word = ENC.encyclopediaOpened({ apart: true });',
            'out.state = ENC.encyclopediaApartState();',
            'out.found = []; for (const q of A.probes) out.found.push(sig(await ENC.searchStoredCorpus(q, { limit: 6, apart: true })));',
            'const ENC2 = await import(pathToFileURL(A.module).href + "?case=two");',
            'await ENC2.searchStoredCorpus(A.probes[0], { limit: 6 });',
            'out.warm2 = await ENC2.warmEncyclopedia(SA);',
            'out.word2 = ENC2.encyclopediaOpened({ sections: true, apart: true });',
            'out.state2 = ENC2.encyclopediaApartState();',
          ],
        };
        // (`bare`: the case is given no ticking clock and is not ended by the row -- it ends by itself or it does not)
        const childI = (label, name, worker, bare) => new Promise((resolve) => {
          const began = Date.now();
          const code = (bare ? [...HEAD.filter((l) => !l.startsWith('let longest')), ...CODE[name], 'console.log("ICASE " + JSON.stringify(out));'] : [...HEAD, ...CODE[name], ...TAIL]).join('\n');
          const arg = JSON.stringify({ probes: probesI, module: path.join(REPO, 'lib/encyclopedia.js'), bw2: path.join(REPO, 'lib/before-writing-v2.js'), worker });
          let so = ''; let se = ''; let done = false;
          const end = (status) => { if (done) return; done = true; clearTimeout(timer); const line = so.split('\n').find((l) => l.startsWith('ICASE ')); let got = null; try { got = line ? JSON.parse(line.slice(6)) : null; } catch { got = null; } resolve({ status, ms: Date.now() - began, got: got || {}, err: se.replace(/[^\x20-\x7e]/g, '~').slice(0, 200) }); };
          // (the child is a FILE of its own: a worker thread is handed the options its process was started with, and a process started from a
          // string of code hands on an option no thread can take)
          const file = path.join(tmpI, 'child-' + label + '.mjs'); fsI.writeFileSync(file, code);
          const p = spawnI(process.execPath, [file, arg], { cwd: REPO, stdio: ['ignore', 'pipe', 'pipe'], ...(label === 'late_gather' ? { env: { ...process.env, CC52_E_INDEX: 'off' } } : {}) }); // (CC52 E: late_gather needs an index slow to open; the flat file is not)
          const timer = setTimeout(() => { try { p.kill(); } catch { /* it is gone */ } end(-2); }, 60000);
          p.stdout.on('data', (d) => { so += d; }); p.stderr.on('data', (d) => { se += d; });
          p.on('close', (status) => end(status)); p.on('error', () => end(-1));
        });
        const jobsI = [['here', 'here', ''], ['apart', 'apart', ''], ['late_gather', 'late_gather', ''], ['one_copy', 'one_copy', ''],
          ['unstarted', 'falls', ''], ['throws', 'falls', wk.throws], ['refuses', 'falls', wk.refuses], ['odd_word', 'falls', wk.odd_word],
          ['dies_on_search', 'dies_on_search', wk.dies_on_search], ['unanswered', 'unanswered', wk.ready_late], ['here_first', 'here_first', wk.ready_at_once],
          ['ends_itself', 'ends_itself', wk.ready_late, true], ['ends_after_late', 'ends_after_late', wk.never, true], ['ends_open', 'ends_open', wk.ready_at_once, true], ['ends_late_at_once', 'ends_late_at_once', wk.never, true]];
        const R = {};
        for (let i = 0; i < jobsI.length; i += 3) for (const [name, ran] of await Promise.all(jobsI.slice(i, i + 3).map(([name, code, worker, bare]) => childI(name, code, worker, bare).then((ran) => [name, ran])))) R[name] = ran;
        try { fsI.rmSync(tmpI, { recursive: true, force: true }); } catch { /* the guard's own temporary folder */ }
        const G = (name) => R[name].got;
        const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
        const sigsOk = (list) => Array.isArray(list) && list.length === 3 && list.every((f) => Array.isArray(f) && f[0] > 0 && f[1] >= 1 && f[2] !== '' && f[4] === true);
        const diagI = (names, keys) => ascii(JSON.stringify(names.map((n) => [n, R[n].status, ...keys.map((k) => (k === 'found' || k === 'sections' || k === 'records' || k === 'foundAfter' ? (G(n)[k] || []).map((f) => [f[0], f[1], String(f[2]).split(',').length, f[3], f[4]]) : G(n)[k])), R[n].err.slice(0, 60)])));

        ok('CC31-Ia THE INDEX IS OPENED AND SEARCHED APART: in a fresh process a caller that asks apart for the prebuilt file and the sections is answered by the worker thread -- the closed word is apart_sections, and THIS thread opens nothing: not the records index, not the sections (its own words stay none and not ready), and while the worker opens no stretch of this thread runs to half a second; what the worker answers is what this thread answers another caller for the same three searches of six -- the same records in the same order, key for key and letter for letter, the same count and tokens, each a stored record of the encyclopedia, frozen; and the gather itself, asked apart on that process, gets the encyclopedia rows of the sections and is not cold',
          same(G('apart').before, ['none', 'none', false, 'none']) && G('apart').warm === true && G('apart').longest < 500 && G('apart').word === 'apart_sections' && G('apart').ready === true
          && sigsOk(G('apart').found) && sigsOk(G('here').sections) && same(G('apart').found, G('here').sections) && !same(G('here').sections, G('here').records) && same(G('here').word, ['sections', 'none'])
          && Array.isArray(G('apart').gather) && G('apart').gather[0] >= 1 && G('apart').gather[1] === false && G('apart').gather[2] === 'apart_sections'
          && same(G('apart').here, ['none', 'none', false, false])
          && !!G('apart').state && G('apart').state.state === 'open' && G('apart').state.opened === 'sections' && G('apart').state.fell === '' && G('apart').state.asked >= 4 && G('apart').state.exited === false,
          diagI(['apart', 'here'], ['before', 'warm', 'longest', 'word', 'ready', 'found', 'sections', 'gather', 'here', 'state']));

        ok('CC31-Ib NO INDEX IS HELD TWICE: a caller that asks apart for the records alone is answered by the worker from the prebuilt file (apart_prebuilt; this thread holds nothing) with the records this thread gives another caller; once another caller has built the records index on this thread, the worker is ENDED -- its thread exits -- the word is here_held, the apart caller is answered from this thread with the same records and no search more is sent to the worker, and a later request to open starts no second worker; where this thread held the records index BEFORE the first apart caller asked for it, no worker is started at all (here_held, no search sent), and one IS started for a caller that asks for the sections, which this thread does not hold',
          G('one_copy').warm === true && G('one_copy').word === 'apart_prebuilt' && sigsOk(G('one_copy').found) && sigsOk(G('here').records) && same(G('one_copy').found, G('here').records)
          && same(G('one_copy').hereBefore, ['none', false]) && !!G('one_copy').stateBefore && G('one_copy').stateBefore.state === 'open' && G('one_copy').stateBefore.opened === 'prebuilt' && G('one_copy').stateBefore.asked === 3 && G('one_copy').stateBefore.exited === false
          && same(G('one_copy').other, G('here').records[0]) && same(G('one_copy').hereAfter, ['built', true]) && G('one_copy').readyAfter === true && G('one_copy').wordAfter === 'here_held'
          && same(G('one_copy').foundAfter, G('here').records)
          && !!G('one_copy').stateAfter && G('one_copy').stateAfter.state === 'gone' && G('one_copy').stateAfter.fell === 'held' && G('one_copy').stateAfter.asked === 3 && G('one_copy').stateAfter.exited === true
          && G('one_copy').warmAfter === true && same(G('one_copy').stateLast, G('one_copy').stateAfter)
          && same(G('here_first').other, G('here').records[0]) && G('here_first').warm === true && G('here_first').word === 'here_held'
          && !!G('here_first').state && G('here_first').state.state === 'gone' && G('here_first').state.fell === 'held' && G('here_first').state.asked === 0 && G('here_first').state.exited === false
          && same(G('here_first').found, G('here').records)
          && G('here_first').warm2 === true && G('here_first').word2 === 'apart_sections' && !!G('here_first').state2 && G('here_first').state2.state === 'open' && G('here_first').state2.fell === '',
          diagI(['one_copy', 'here_first'], ['warm', 'word', 'found', 'hereBefore', 'stateBefore', 'hereAfter', 'readyAfter', 'wordAfter', 'stateAfter', 'warmAfter', 'state', 'warm2', 'word2', 'state2']));

        const fell = (name, word, why) => G(name).warm === true && G(name).word === word && G(name).ready === true && sigsOk(G(name).found) && same(G(name).found, G('here').records)
          && same(G(name).here, ['built', 'built', false]) && G(name).longest < 800 && !!G(name).state && G(name).state.state === 'gone' && G(name).state.fell === why && G(name).state.asked === 0 && G(name).late === false;
        ok('CC31-Ic THE FALL BACK: a worker that cannot be started (no file), one that throws as it starts, one that says it could not open and one that says a word that is no index are each followed, in the same call, by the records index built on THIS thread in steps -- the build of 24617ce9: no stretch of it runs to 0.8 s where the build in one run takes two -- and the apart caller, who asked for the sections, is answered from those records (the records another caller is given), the sections index is not opened here, no search is sent to the worker, and the closed word says which: steps_unstarted, steps_died; a worker that says it is open and dies when it is asked: that search and the next are answered from the records built in steps and the word turns from apart_sections to steps_died; a thread that was started has ended in every such case',
          fell('unstarted', 'steps_unstarted', 'unstarted') && G('unstarted').state.exited === false
          && fell('throws', 'steps_died', 'died') && G('throws').state.exited === true
          && fell('refuses', 'steps_died', 'died') && G('refuses').state.exited === true
          && fell('odd_word', 'steps_died', 'died') && G('odd_word').state.exited === true
          && G('dies_on_search').warm === true && G('dies_on_search').word === 'apart_sections' && sigsOk(G('dies_on_search').found) && same(G('dies_on_search').found, G('here').records)
          && G('dies_on_search').wordAfter === 'steps_died' && same(G('dies_on_search').here, ['built', 'built', false])
          && !!G('dies_on_search').state && G('dies_on_search').state.state === 'gone' && G('dies_on_search').state.fell === 'died' && G('dies_on_search').state.asked === 1 && G('dies_on_search').state.exited === true,
          diagI(['unstarted', 'throws', 'refuses', 'odd_word', 'dies_on_search'], ['warm', 'word', 'wordAfter', 'ready', 'found', 'here', 'longest', 'state', 'late']));

        ok('CC31-Id A WORKER THAT HAS NOT ANSWERED WHEN THE WAIT ENDS: before it says it is open the apart caller is not ready and the word is none; told that the wait has ended (encyclopediaLate, once: the second telling does nothing) the word is steps_unanswered and the records index is built on this thread in steps for the turns that follow; the worker is left to finish, and from the moment it says it is open it serves -- the word is apart_sections and the search is the worker own answer, marked and frozen as a stored record -- while this thread holds the RECORDS it built and not the sections: two indexes, neither twice; and the gather itself on a cold process whose budget ends before the worker is open is cold with no row, says steps_unanswered, and the next gather on that process is answered by the worker with its rows',
          same(G('unanswered').early, [false, 'none', 'none']) && same(G('unanswered').late, [true, false]) && G('unanswered').wordLate === 'steps_unanswered' && G('unanswered').warm === true
          && G('unanswered').wordOpen === 'apart_sections' && same(G('unanswered').fake, [1, 'FAKE1', 7, true, true]) && G('unanswered').built === true && G('unanswered').longest < 800
          && same(G('unanswered').here, ['built', 'built', false]) && G('unanswered').wordLast === 'apart_sections'
          && !!G('unanswered').state && G('unanswered').state.state === 'open' && G('unanswered').state.fell === 'unanswered' && G('unanswered').state.asked === 1 && G('unanswered').state.exited === false
          && same(G('late_gather').gather, [0, true, 'steps_unanswered']) && !!G('late_gather').stateLate && G('late_gather').stateLate.fell === 'unanswered' && G('late_gather').opened === true
          && Array.isArray(G('late_gather').gather2) && G('late_gather').gather2[0] >= 1 && G('late_gather').gather2[1] === false && G('late_gather').gather2[2] === 'apart_sections'
          && G('late_gather').built === true && same(G('late_gather').here, ['built', 'built', false]) && !!G('late_gather').state && G('late_gather').state.state === 'open' && G('late_gather').state.opened === 'sections',
          diagI(['unanswered', 'late_gather'], ['early', 'late', 'wordLate', 'warm', 'wordOpen', 'fake', 'built', 'longest', 'here', 'wordLast', 'state', 'gather', 'stateLate', 'opened', 'gather2']));

        // the gather: every word it says to the encyclopedia
        const uniqI = (list) => [...new Set(list)].join('|');
        const gatherI = async ({ encycApart, encycSections = true, encycWait = true, plan = null, open = false, warmMs = 40, budgetMs = 900, word = null }) => {
          let ready = open === true; const warmed = []; const readyArgs = []; const searched = []; const openedArgs = []; let late = 0;
          const out = await BW2.gatherBw2({ question: WQL.w1.question, band: 'adult', libFlagValue: '', budgetMs, encycColdMs: 300, encycWait, encycSections,
            ...(encycApart === undefined ? {} : { encycApart }), ...(plan ? { plan } : {}),
            deps: { runTool: async () => ({ text: '', added: [], calls: 0 }),
              encyclopediaReady: (...a) => { readyArgs.push(a.length ? JSON.stringify(a[0]) : 'bare'); return ready; },
              warmEncyclopedia: (...a) => { warmed.push(a.length ? JSON.stringify(a[0]) : 'bare'); return new Promise((resolve) => { setTimeout(() => { ready = true; resolve(true); }, warmMs); }); },
              searchStoredCorpus: async (q, o) => { searched.push(JSON.stringify(o)); return { records: [{ id: 'F00001', term: 't', part: 1, snippet: 's', text: 'x' }] }; },
              encyclopediaRow: (rec) => ({ kind: 'encyclopedia', recordId: rec.id, title: rec.term, text: rec.snippet }),
              encyclopediaOpened: (...a) => { openedArgs.push(a.length ? JSON.stringify(a[0]) : 'bare'); return word || (a.length && a[0] && a[0].apart === true ? 'apart_sections' : 'sections'); },
              encyclopediaLate: () => { late += 1; return true; } } });
          return { rows: ((out.results || {}).encyclopedia || []).length, cold: out.encyclopediaCold === true, index: out.encycIndex, warmed: uniqI(warmed), ready: uniqI(readyArgs), searched: uniqI(searched.sort()), opened: uniqI(openedArgs), late };
        };
        const twoPartsI = { parts: [{ text: 'first part', title: '', query: 'first part', fatwaQuery: 'first part' }, { text: 'second part', title: '', query: 'second part', fatwaQuery: 'second part' }], chapter: null, single: null };
        const iOn = await gatherI({ encycApart: true });
        const iOff = await gatherI({ encycApart: false });
        const iBare = await gatherI({});
        const iRecords = await gatherI({ encycApart: true, encycSections: false });
        const iParts = await gatherI({ encycApart: true, plan: twoPartsI, open: true });
        const iLate = await gatherI({ encycApart: true, warmMs: 4000, budgetMs: 500, word: 'steps_unanswered' });
        const iLateOff = await gatherI({ encycApart: false, warmMs: 4000, budgetMs: 500 });
        const wordsI = [];
        for (const word of ['apart_sections', 'apart_prebuilt', 'apart_built', 'steps_unstarted', 'steps_died', 'steps_unanswered', 'here_held', 'somewhere']) wordsI.push((await gatherI({ encycApart: true, word })).index);
        const asksI = [['adult', {}], ['adult', { CC31_I_INDEX_APART: 'off' }], ['adult', { CC31_I_INDEX_APART: 'false' }], ['adult', { CC31_I_INDEX_APART: '0' }], ['adult', { CC31_I_INDEX_APART: 'on' }],
          ['adult', { CC30_E1_PREBUILT_INDEX: 'off' }], ['adult', { CC30_E2_SECTIONS: 'off' }], ['adult', { CC30_E1_PREBUILT_INDEX: 'off', CC30_E2_SECTIONS: 'off' }], ['teen', {}], ['young', {}], [undefined, {}]].map(([band, env]) => BW2.encyclopediaApartAsked(band, env));
        ok('CC31-Ie THE GATHER ASKS THE ENCYCLOPEDIA APART: where it is asked to, every word it says to the encyclopedia names it -- is it open, open it, the whole question search of six and each part search of three, and how it was opened -- with every option of before beside; where it is not asked (the switch off, or a caller that names nothing) every word is the word of before; a wait that ends before the encyclopedia is open tells it so ONCE (and only where it was asked apart), the turn goes on cold with no row and its closed word is the one it is given; each of the seven new closed words reaches the gather own word and a word that is none of them is none; and the asking is an adult turn with the switch not off AND one of the two files asked for (E1 prebuilt, E2 sections): with both of those off the index is built in steps on this thread as before and no worker is asked',
          iOn.rows === 1 && iOn.cold === false && iOn.index === 'apart_sections' && iOn.warmed === '{"prebuilt":true,"sections":true,"apart":true}' && iOn.ready === '{"sections":true,"apart":true}' && iOn.searched === '{"limit":6,"sections":true,"apart":true}' && iOn.opened === '{"sections":true,"apart":true}' && iOn.late === 0
          && iOff.rows === 1 && iOff.index === 'sections' && iOff.warmed === '{"prebuilt":true,"sections":true}' && iOff.ready === '{"sections":true}' && iOff.searched === '{"limit":6,"sections":true}' && iOff.opened === '{"sections":true}' && iOff.late === 0
          && same(iBare, iOff)
          && iRecords.warmed === '{"prebuilt":true,"apart":true}' && iRecords.ready === '{"apart":true}' && iRecords.searched === '{"limit":6,"apart":true}' && iRecords.opened === '{"apart":true}'
          && iParts.searched === '{"limit":3,"sections":true,"apart":true}|{"limit":6,"sections":true,"apart":true}' && iParts.ready === '{"sections":true,"apart":true}' && iParts.warmed === ''
          && iLate.rows === 0 && iLate.cold === true && iLate.late === 1 && iLate.index === 'steps_unanswered' && iLate.searched === ''
          && iLateOff.rows === 0 && iLateOff.cold === true && iLateOff.late === 0 && iLateOff.index === 'sections'
          && same(wordsI, ['apart_sections', 'apart_prebuilt', 'apart_built', 'steps_unstarted', 'steps_died', 'steps_unanswered', 'here_held', 'none'])
          && same(asksI, [true, false, false, false, true, true, true, false, false, false, false]),
          ascii(JSON.stringify([iOn, iOff, iRecords, iParts, iLate, iLateOff, wordsI, asksI])));

        // ---- Ih: a part's search waits for the worker's word (found by the stand-in drives of the first build)
        const gatherP = async ({ encycApart, warmMs = 40, budgetMs = 900, fallen = '', linger = 0, stuck = false, encycWait = true, encycSections = true }) => {
          let ready = false; let warms = 0; const searched = []; let closedAt = 0; const lateSearch = [];
          const out = await BW2.gatherBw2({ question: WQL.w1.question, band: 'adult', libFlagValue: '', budgetMs, encycColdMs: 300, encycWait, encycSections, encycApart, plan: twoPartsI,
            deps: { runTool: async () => ({ text: '', added: [], calls: 0 }),
              encyclopediaReady: () => ready,
              warmEncyclopedia: () => { warms += 1; return new Promise((resolve) => { setTimeout(() => { ready = stuck !== true; resolve(true); }, warmMs); }); },
              searchStoredCorpus: async (q, o) => { searched.push(o.limit); if (closedAt) lateSearch.push(o.limit); return { records: [{ id: 'F0000' + o.limit, term: 't', part: 1, snippet: 's', text: 'x' }] }; },
              encyclopediaRow: (rec) => ({ kind: 'encyclopedia', recordId: rec.id, title: rec.term, text: rec.snippet }),
              encyclopediaOpened: (o) => (fallen || (ready ? (o && o.apart === true ? 'apart_sections' : 'sections') : 'none')),
              encyclopediaLate: () => true } });
          closedAt = Date.now();
          if (linger) await new Promise((resolve) => setTimeout(resolve, linger));
          return { whole: searched.filter((n) => n === 6).length, parts: searched.filter((n) => n === 3).length, warms, cold: out.encyclopediaCold === true, late: lateSearch.length,
            partRows: (out.results && Array.isArray(out.results.parts) ? out.results.parts : []).length };
        };
        const pApart = await gatherP({ encycApart: true });
        const pHere = await gatherP({ encycApart: false });
        const pFallen = await gatherP({ encycApart: true, fallen: 'steps_died', warmMs: 4000, budgetMs: 300 });
        const pClosed = await gatherP({ encycApart: true, warmMs: 500, budgetMs: 150, linger: 600 });
        const pStuck = await gatherP({ encycApart: true, stuck: true });
        ok('CC31-Ih A PART SEARCH WAITS FOR THE WORKER WORD: asked apart on a cold process, where the worker has not yet said its word (the closed word is none) each part of the plan waits for it and asks its search of three once it is open -- the two parts and the whole question are all asked, by one more call to open and no more; on the serving thread (not asked apart) a part asks only an index that is open at that line, as before: the whole question waits and is asked, the parts ask nothing; where the worker has fallen back (its closed word is not none) the parts do not wait and ask nothing; a wait that outlasts the gather asks nothing after the gather has closed; and a part asks only an index that IS open once the word has come (a word that it opened, from an encyclopedia that then says it is not open, asks no part)',
          same([pApart.whole, pApart.parts, pApart.warms, pApart.cold], [1, 2, 2, false])
          && same([pHere.whole, pHere.parts, pHere.warms, pHere.cold], [1, 0, 1, false])
          && same([pFallen.whole, pFallen.parts, pFallen.warms, pFallen.cold], [0, 0, 1, true])
          && same([pClosed.whole, pClosed.parts, pClosed.cold, pClosed.late], [0, 0, true, 0]) && pClosed.warms === 2
          && same([pStuck.whole, pStuck.parts, pStuck.warms], [1, 0, 2]),
          ascii(JSON.stringify([pApart, pHere, pFallen, pClosed, pStuck])));
        // ---- Ii: the sections asked apart are waited for to the gather's own deadline (found by the drives of the final build)
        const wApart = await gatherP({ encycApart: true, encycWait: false, warmMs: 500 });
        const wHere = await gatherP({ encycApart: false, encycWait: false, warmMs: 500 });
        const wRecords = await gatherP({ encycApart: true, encycWait: false, encycSections: false, warmMs: 500 });
        ok('CC31-Ii THE SECTIONS ASKED APART ARE WAITED FOR TO THE GATHER OWN DEADLINE: with the prebuilt row off and the sections on, an open that takes 500 ms is waited for where the gather asks apart -- past the 300 ms of the cold wait, inside the gather own budget -- and the whole question is asked, the turn not cold; where it does not ask apart the cold wait ends at 300 ms as before (the turn cold, nothing asked); and asked apart with no sections asked (the records alone, the prebuilt row off) the cold wait stands as before',
          same([wApart.whole, wApart.cold], [1, false]) && same([wHere.whole, wHere.cold], [0, true]) && same([wRecords.whole, wRecords.cold], [0, true]),
          ascii(JSON.stringify([wApart, wHere, wRecords])));

        ok('CC31-Ij A PROCESS THAT ASKED APART ENDS BY ITSELF, AND NOT BEFORE IT IS ANSWERED: a process with no clock of its own and nothing else to wait for is held by its worker while the worker opens (1,200 ms) and while its search is unanswered -- it is told the worker is open and is given the worker own record -- and then ends with status 0, nobody ending it; a process that had its worker opened and asked it nothing ends the same way; a process whose worker never says its word, once the gather has stopped waiting, builds its records in steps and ends by itself with status 0 while that worker is still opening -- told so 150 ms after it asked, and told so in the very instant it asked, before the worker thread was there; each inside 30 s',
          R.ends_itself.status === 0 && R.ends_itself.ms < 30000 && same([G('ends_itself').warm, G('ends_itself').word, G('ends_itself').fake, (G('ends_itself').state || {}).state], [true, 'apart_sections', [1, 'FAKE1'], 'open'])
            && R.ends_open.status === 0 && R.ends_open.ms < 30000 && same([G('ends_open').warm, (G('ends_open').state || {}).state, (G('ends_open').state || {}).asked], [true, 'open', 0])
            && R.ends_after_late.status === 0 && R.ends_after_late.ms < 30000 && same([G('ends_after_late').late, G('ends_after_late').built, G('ends_after_late').word, (G('ends_after_late').state || {}).state], [true, true, 'steps_unanswered', 'opening'])
            && R.ends_late_at_once.status === 0 && R.ends_late_at_once.ms < 30000 && same([G('ends_late_at_once').late, G('ends_late_at_once').built, G('ends_late_at_once').word, (G('ends_late_at_once').state || {}).state], [true, true, 'steps_unanswered', 'opening']),
          ascii(JSON.stringify(['ends_itself', 'ends_open', 'ends_after_late', 'ends_late_at_once'].map((n) => [n, R[n].status, R[n].ms, G(n), R[n].err.slice(0, 80)]))));

        // through the turn
        const turnI = async ({ env = {}, band = 'adult', pregather = false }) => {
          const t = { writes: [], ended: 0, headers: {}, statusCode: 200, status(c) { this.statusCode = c; return this; }, setHeader(k, v) { this.headers[k] = v; }, write(c) { this.writes.push(String(c)); return true; }, end() { this.ended += 1; }, flushHeaders() {} };
          const facade = SSEL.createFinalizedSseResponse(t, { finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [] }) });
          let ready = false; const warmed = []; const searched = [];
          const deps = {
            runTool: async () => ({ text: '', added: [], calls: 0 }),
            encyclopediaReady: () => ready,
            warmEncyclopedia: (...a) => { warmed.push(a.length ? JSON.stringify(a[0]) : 'bare'); return new Promise((resolve) => { setTimeout(() => { ready = true; resolve(true); }, 40); }); },
            searchStoredCorpus: async (q, o) => { searched.push(JSON.stringify(o)); return { records: [{ id: 'F00001', term: 't', part: 1, snippet: 'one plain sentence of an entry.', text: 'one plain sentence of an entry.' }] }; },
            encyclopediaRow: (rec) => ({ kind: 'encyclopedia', recordId: rec.id, title: rec.term, text: rec.snippet, bookTitle: 'e' }),
            encyclopediaOpened: (...a) => (a.length && a[0] && a[0].apart === true ? (a[0].sections === true ? 'apart_sections' : 'apart_prebuilt') : (a.length && a[0] && a[0].sections === true ? 'sections' : 'prebuilt')),
            ask: async ({ user }) => { const d = {}; for (const m of user.matchAll(/^\[(\d+)\] /gmu)) d[m[1]] = 1; return JSON.stringify({ d }); },
            callWriter: async ({ onText }) => { onText('x [[1]].'); return { stop_reason: 'end_turn', usage: {} }; },
          };
          const turnEnv = { ...process.env, CC30_F2_ANY_WORD: 'off', CC30_L1_LIBRARY_POOL: 'off', BW2_RETRIEVAL_MS: '900', ...env };
          const pre = pregather ? BW2.startBw2Pregather({ question: WQL.w1.question, runtime: 'STORED_FIQH', band, libFlagValue: '', libToken: '', takhrijWired: false, env: turnEnv, deps }) : null;
          const out = await BW2.runBw2Turn({
            question: WQL.w1.question, messages: [{ role: 'user', content: WQL.w1.question }], wire: BW2.createBw2Wire(facade), band, libFlagValue: '', libToken: '', runtime: 'STORED_FIQH',
            cards: { buildSourceTag: ASKL.buildSourceTag, buildBookTag: ASKL.buildBookTag, encyclopediaCards: false, max: 3 }, env: turnEnv, ...(pre ? { pregather: pre } : {}), deps,
          });
          return { warmed: uniqI(warmed), calls: warmed.length, searched: uniqI(searched), index: out.telemetry.encycIndex, cold: out.telemetry.encyclopediaCold };
        };
        const vOn = await turnI({});
        const vOff = await turnI({ env: { CC31_I_INDEX_APART: 'off' } });
        const vE2Off = await turnI({ env: { CC30_E2_SECTIONS: 'off' } });
        const vBothOff = await turnI({ env: { CC30_E1_PREBUILT_INDEX: 'off', CC30_E2_SECTIONS: 'off' } });
        const vTeen = await turnI({ band: 'teen' });
        const vPre = await turnI({ pregather: true });
        const vPreOff = await turnI({ pregather: true, env: { CC31_I_INDEX_APART: 'off' } });
        ok('CC31-If THROUGH THE TURN: on an adult turn every request to the encyclopedia names apart -- the turn first one too, for the first request of a process decides where its index opens -- the turn own gather and the gather beside the reading, and the turn says the closed word it was given; with the switch off every request is the request of before, word for word; with E2 off the records alone are asked apart; with E1 and E2 both off, and on a turn that is not an adult turn, nothing names apart',
          vOn.calls >= 2 && vOn.warmed === '{"prebuilt":true,"sections":true,"apart":true}' && vOn.searched === '{"limit":6,"sections":true,"apart":true}' && vOn.index === 'apart_sections' && vOn.cold === false
          && vOff.calls >= 2 && vOff.warmed === '{"prebuilt":true,"sections":true}' && vOff.searched === '{"limit":6,"sections":true}' && vOff.index === 'sections'
          && vE2Off.warmed === '{"prebuilt":true,"apart":true}' && vE2Off.searched === '{"limit":6,"apart":true}' && vE2Off.index === 'apart_prebuilt'
          && vBothOff.calls >= 2 && vBothOff.warmed === 'bare' && !vBothOff.searched.includes('apart')
          && vTeen.calls >= 2 && vTeen.warmed === 'bare' && !vTeen.searched.includes('apart')
          && vPre.warmed === '{"prebuilt":true,"sections":true,"apart":true}' && vPre.searched === '{"limit":6,"sections":true,"apart":true}' && vPre.index === 'apart_sections'
          && vPreOff.warmed === '{"prebuilt":true,"sections":true}' && vPreOff.searched === '{"limit":6,"sections":true}',
          ascii(JSON.stringify([vOn, vOff, vE2Off, vBothOff, vTeen, vPre, vPreOff])));

        const curesI = srcI('lib/cures.js'); const bwI = srcI('lib/before-writing-v2.js'); const encI = srcI('lib/encyclopedia.js'); const wkI = srcI('lib/encyclopedia-worker.js');
        const vercelI = JSON.parse(srcI('vercel.json')); const bundledI = String(((vercelI.functions || {})['api/ask.js'] || {}).includeFiles || '');
        const importsI = wkI.split('\n').filter((l) => /^import /.test(l)).join('|');
        const others = ['lib/free-brain/tools.js', 'lib/free-brain/loop.js', 'lib/bw2-rerank.js', 'lib/stored-deen.js', 'api/ask.js'].map((f) => /\bapart:\s*true/u.test(srcI(f)));
        ok('CC31-Ig THE SEAMS OF PART I: one switch, CC31_I_INDEX_APART, read in lib/cures.js and asked once (unset: on); the gather is told at each of its seven seats (six, and since CC33 R the gather of what the reading of a stretch wrote); the closed words of how the index was opened are the four of before and the seven of this part, in that order; the worker is one thread of Node started in one place (node:worker_threads, no native module), its file imports that module and the encyclopedia own and nothing else, and it is one of the files of the function that answers a question, beside the four data files; no other caller of the encyclopedia names apart',
          countI(curesI, 'CC31_I_INDEX_APART') === 1 && CUI.cureOn('I', {}) === true && CUI.cureOn('I', { CC31_I_INDEX_APART: 'off' }) === false && CUI.cureOn('I', { CC31_I_INDEX_APART: '0' }) === false
          && countI(bwI, "cureOn('I', env)") === 1 && countI(bwI, 'encycApart: encyclopediaApartAsked(band, env)') === 7
          && JSON.stringify(ENCI.ENCYC_OPENED) === '["none","prebuilt","built","sections","apart_sections","apart_prebuilt","apart_built","steps_unstarted","steps_died","steps_unanswered","here_held"]'
          && JSON.stringify(ENCI.ENCYC_APART_FELL) === '["unstarted","died","unanswered","held"]'
          && countI(encI, "import('node:worker_threads')") === 1 && countI(encI, 'new Worker(') === 1 && countI(encI, "join(process.cwd(), 'lib', 'encyclopedia-worker.js')") === 1 && countI(encI, "join(HERE, 'encyclopedia-worker.js')") === 1
          && importsI === "import { parentPort, workerData } from 'node:worker_threads';|import { warmEncyclopedia, searchStoredCorpus, encyclopediaOpened } from './encyclopedia.js';"
          && bundledI.includes('encyclopedia-worker.js') && bundledI.includes('fiqh-search.json.gz') && bundledI.includes('fiqh-search.index.json.gz') && bundledI.includes('fiqh-sections.index.json.gz') && bundledI.includes('fiqh-articles.bin')
          && others.every((named) => named === false),
          ascii(JSON.stringify([countI(curesI, 'CC31_I_INDEX_APART'), countI(bwI, "cureOn('I', env)"), countI(bwI, 'encycApart: encyclopediaApartAsked(band, env)'), ENCI.ENCYC_OPENED.length, countI(encI, 'new Worker('), importsI.length, bundledI, others])));
      }
    }
    // ---------------------------------------------------------------- CC30 S1 (2026-12-22): A LESSON HAS ITS TEXT
    // MEASURED (CC29): the lessons index holds the words of 90,074 transcripts and the text of none; on Q the judge was shown 108 lesson rows and
    // 2 carried a text. The service's copy (C:/EZIK-LIB/_cc30/lessons-text) answers one request key more, `passage`, with the passage of the
    // unit's own text that matched, only where the unit's labels allow. THE LABELS STAND: a citable unit is quoted from its snippet as today; a
    // unit marked for search and understanding gives its passage as understanding; a unit marked search only stays a title and a link unless
    // the owner's row is on. The key is sent on an adult's gather alone; the service of today does not read it and its reply is today's.
    {
      const LSA = await esm('api/lessons-search.js');
      const TS1 = await esm('lib/free-brain/tools.js');
      const BS1 = await esm('lib/before-writing-v2.js');
      const SSE1 = await esm('lib/finalized-sse-writer.js');
      const ASK1 = await esm('api/ask.js');
      const cryptoS1 = require('crypto');
      const WQS = require('./fixtures-speed-wasl.json');
      const DASH = ' \u2014 ';
      const LABEL = '\u062a\u0641\u0631\u064a\u063a \u062f\u0631\u0633';
      const PASSAGE = 'the sheikh explains the matter in his lesson and states its ruling, in his own words, at some length.';
      const hit = (id, usage, citable) => ({ unit_id: id, scholar_id: 'scholar ' + id, title: 'lesson ' + id, url: 'https://lessons.example/' + id, tier: 'B', usage, citation_allowed: citable, content_type: 'lesson', snippet: citable === 1 ? 'citable quote ' + id : '', score: 9.5 });
      const HITS = [hit('U1', 'search_understanding', 0), hit('C1', 'citation', 1), hit('O1', 'search_only', 0)];
      const reply = (u, payload) => ({ ok: true, status: 200, url: String(u), redirected: false, headers: { get: (h) => (String(h).toLowerCase() === 'content-type' ? 'application/json' : null) }, json: async () => payload, text: async () => JSON.stringify(payload) });
      const envelope = (hits, more = {}) => ({ index_version: 'v', refused: false, refused_reason: null, degraded_reason: null, hits_dropped: 0, hits, ...more });
      // 'text': the copy (the labels decide); 'loose': a service that hands a passage on every hit; 'today': the key unread; 'none': a copy that serves no text
      const lessonsStub = (kind, log = []) => async (u, init) => {
        const raw = String(init && init.body || '{}'); const body = JSON.parse(raw); log.push(raw);
        const word = body.passage === 'understanding' || body.passage === 'all' ? body.passage : '';
        if (kind === 'today' || !word) return reply(u, envelope(HITS));
        if (kind === 'none') return reply(u, envelope(HITS.map((h) => ({ ...h, passage: '' })), { passages: 'none', text_build: null }));
        const allowed = (h) => kind === 'loose' || (h.citation_allowed === 0 && (h.usage === 'search_understanding' || (word === 'all' && h.usage === 'search_only')));
        return reply(u, envelope(HITS.map((h) => ({ ...h, passage: allowed(h) ? PASSAGE + ' ' + h.unit_id : '' })), { passages: word, text_build: 'b' }));
      };

      // the one caller: the key goes only where one of its two words is asked; the reader's route never sends it and never returns the field
      const bodies = [];
      const spy = async (u, init) => { bodies.push(String(init && init.body || '')); return reply(u, envelope(HITS)); };
      for (const passage of [undefined, 'understanding', 'all', 'yes', true]) await LSA.fetchLessonsPayload('x y', { token: 't', limit: 5, fetchImpl: spy, ...(passage === undefined ? {} : { passage }) });
      const keepFetch = globalThis.fetch; const keepTok = process.env.SEARCH_API_TOKEN; const routeBodies = [];
      const routeRes = { code: 0, body: null, headers: {}, status(c) { this.code = c; return this; }, json(o) { this.body = o; return this; }, setHeader(k, v) { this.headers[k] = v; } };
      globalThis.fetch = async (u, init) => { routeBodies.push(String(init && init.body || '')); return reply(u, envelope(HITS.map((h) => ({ ...h, passage: PASSAGE })), { passages: 'all', text_build: 'b' })); };
      process.env.SEARCH_API_TOKEN = 't';
      try { await LSA.default({ method: 'POST', body: { q: 'x y', limit: 5, passage: 'all' } }, routeRes); }
      finally { globalThis.fetch = keepFetch; if (keepTok === undefined) delete process.env.SEARCH_API_TOKEN; else process.env.SEARCH_API_TOKEN = keepTok; }
      ok('CC30-S1a THE KEY GOES ONLY WHERE IT IS ASKED: the body carries passage only for one of its two words, and is otherwise the body of before, byte for byte; the reader\'s route never sends the key and returns neither a passage nor a snippet, whatever it is asked and whatever the service answers',
        bodies[0] === JSON.stringify({ q: 'x y', limit: 5 }) && bodies[1] === JSON.stringify({ q: 'x y', limit: 5, passage: 'understanding' }) && bodies[2] === JSON.stringify({ q: 'x y', limit: 5, passage: 'all' }) && bodies[3] === bodies[0] && bodies[4] === bodies[0]
        && routeBodies.length === 1 && routeBodies[0] === bodies[0] && routeRes.code === 200 && Object.keys(routeRes.body).join(',') === 'hits' && routeRes.body.hits.length === 3 && routeRes.body.hits.every((h) => !('passage' in h) && !('snippet' in h)),
        ascii(JSON.stringify({ bodies: bodies.map((b) => b.length), route: routeBodies.map((b) => b.length), code: routeRes.code })));

      // the reply: a reply that does not say which passages it gave is the reply of today
      const pOld = envelope(HITS.map((h) => ({ ...h, passage: PASSAGE })));
      const pNew = envelope(HITS.map((h, k) => ({ ...h, passage: k === 0 ? PASSAGE : '', extra: 1 })), { passages: 'understanding', text_build: 'b' });
      const pNone = envelope(HITS.map((h) => ({ ...h, passage: PASSAGE })), { passages: 'none' });
      const sOld = LSA.shapeBrainPassageResponse(pOld); const sNew = LSA.shapeBrainPassageResponse(pNew); const sNone = LSA.shapeBrainPassageResponse(pNone);
      ok('CC30-S1b A REPLY THAT DOES NOT SAY WHICH PASSAGES IT GAVE IS THE REPLY OF TODAY: no passage is read from it though its hits carry one, and a copy that says it served none is read the same; a reply that says so keeps that word and the passage of each hit that carries one, and no field beside the measured ten',
        JSON.stringify(sOld) === JSON.stringify(LSA.shapeBrainResponse(pOld)) && JSON.stringify(sNone) === JSON.stringify(LSA.shapeBrainResponse(pNone)) && !('passages' in sOld) && sOld.hits.every((h) => !('passage' in h))
        && sNew.passages === 'understanding' && Object.keys(sNew).sort().join(',') === 'hits,passages' && sNew.hits[0].passage === PASSAGE && !('passage' in sNew.hits[1]) && !('passage' in sNew.hits[2]) && sNew.hits.every((h) => !('extra' in h))
        && JSON.stringify(sNew.hits.map(({ passage, ...rest }) => rest)) === JSON.stringify(LSA.shapeBrainResponse(pNew).hits),
        ascii(JSON.stringify({ old: Object.keys(sOld), neu: Object.keys(sNew), first: Object.keys(sNew.hits[0]).length })));

      // the tool: the labels decide, whatever the service hands
      const lesCtx = (fetchImpl, word) => ({ lessonsToken: 't', fetchImpl, ...(word ? { lessonsPassage: word } : {}), lessonsTextCounts: { asked: 0, fellBack: 0, closed: 0 },
        table: { rows: [], add(row) { this.rows.push(row); return row; }, byRef() { return null; } }, spend: [], degraded: [], failures: {} });
      const runL = async (kind, word) => { const log = []; const c = lesCtx(lessonsStub(kind, log), word); const out = await TS1.runTool('search_lessons', { query: 'x y' }, c); return { rows: out.added, log, counts: c.lessonsTextCounts, text: out.text }; };
      const tToday = await runL('today', '');
      const tText = await runL('text', 'understanding');
      const tAll = await runL('text', 'all');
      const tLoose = await runL('loose', 'understanding');
      const tLooseAll = await runL('loose', 'all');
      const tOld = await runL('today', 'understanding');
      const tNone = await runL('none', 'understanding');
      const tOdd = await runL('text', 'everything');
      const textsOf = (r) => r.rows.map((row) => row.text); const usesOf = (r) => r.rows.map((row) => row.use || '');
      const pOf = (usage, citable, word) => TS1.lessonPassageOf({ usage, citation_allowed: citable, passage: PASSAGE }, word);
      ok('CC30-S1c THE LABELS DECIDE IN THE TOOL: asked for the passage, a unit marked for search and understanding gives its passage and its row says so; a citable unit is quoted from its snippet as today and never carries a passage, though the service hands one; a unit marked search only stays a title unless the word is all; the service of today, and a copy that serves no text, give the rows of today and are counted; a caller that asks no word, or another word, sends the request of today and is not counted',
        JSON.stringify(tToday.log) === JSON.stringify([JSON.stringify({ q: 'x y', limit: TS1.MAX_RESULTS_PER_CALL })]) && tToday.counts.asked === 0 && JSON.stringify(textsOf(tToday)) === JSON.stringify(['', 'citable quote C1', '']) && usesOf(tToday).join('') === ''
        && JSON.parse(tText.log[0]).passage === 'understanding' && JSON.stringify(textsOf(tText)) === JSON.stringify([PASSAGE + ' U1', 'citable quote C1', '']) && JSON.stringify(usesOf(tText)) === JSON.stringify(['understanding', '', '']) && tText.counts.asked === 1 && tText.counts.fellBack === 0
        && JSON.parse(tAll.log[0]).passage === 'all' && JSON.stringify(textsOf(tAll)) === JSON.stringify([PASSAGE + ' U1', 'citable quote C1', PASSAGE + ' O1']) && JSON.stringify(usesOf(tAll)) === JSON.stringify(['understanding', '', 'understanding'])
        && JSON.stringify(textsOf(tLoose)) === JSON.stringify(textsOf(tText)) && JSON.stringify(usesOf(tLoose)) === JSON.stringify(usesOf(tText)) && JSON.stringify(textsOf(tLooseAll)) === JSON.stringify(textsOf(tAll)) && JSON.stringify(usesOf(tLooseAll)) === JSON.stringify(usesOf(tAll))
        && JSON.stringify(tOld.rows) === JSON.stringify(tToday.rows) && tOld.text === tToday.text && tOld.counts.asked === 1 && tOld.counts.fellBack === 1
        && JSON.stringify(tNone.rows) === JSON.stringify(tToday.rows) && tNone.counts.asked === 1 && tNone.counts.fellBack === 1
        && JSON.stringify(tOdd.log) === JSON.stringify(tToday.log) && JSON.stringify(tOdd.rows) === JSON.stringify(tToday.rows) && tOdd.counts.asked === 0
        && pOf('search_understanding', 0, 'understanding') === PASSAGE && pOf('search_understanding', 1, 'all') === '' && pOf('search_understanding', undefined, 'all') === '' && pOf('search_only', 0, 'understanding') === '' && pOf('search_only', 0, 'all') === PASSAGE && pOf('citation', 0, 'all') === '' && TS1.lessonPassageOf(null, 'all') === '',
        ascii(JSON.stringify({ today: usesOf(tToday), text: usesOf(tText), all: usesOf(tAll), loose: usesOf(tLoose), old: tOld.counts, none: tNone.counts, odd: tOdd.counts })));

      // the writer: the label and the rule, only where a transcript read as understanding is among the rows
      const rowU = { kind: 'lesson', title: 'T', publisher: 'P', text: 'x', fullText: 'x', use: 'understanding', ref: 1 };
      const rowC = { kind: 'lesson', title: 'T', publisher: 'P', text: 'x', fullText: 'x', ref: 2 };
      const rowE = { kind: 'lesson', title: 'T', publisher: 'P', text: '', fullText: '', use: 'understanding', ref: 3 };
      const rowF = { kind: 'fatwa', title: 'F', publisher: 'S', text: 'y', fullText: 'y', use: 'understanding', ref: 4 };
      const ONE = '\u0645\u0627 \u062d\u0643\u0645 \u0627\u0644\u0642\u0646\u0648\u062a \u0639\u0646\u062f \u0627\u0644\u062d\u0646\u0627\u0628\u0644\u0629';
      const RULE = BS1.BW2_LESSON_UNDERSTANDING_RULE;
      const rulesWith = BS1.bw2RulesFor([rowF, rowU], 'q', []); const rulesNo = BS1.bw2RulesFor([rowF, rowC], 'q', []); const rulesEmpty = BS1.bw2RulesFor([rowF, rowE], 'q', []);
      const rulesOne = BS1.bw2RulesFor([rowF, rowU], ONE, []); const rulesOneNo = BS1.bw2RulesFor([rowF, rowC], ONE, []);
      ok('CC30-S1d THE WRITER IS TOLD WHAT A TRANSCRIPT IS: a lesson row read as understanding is named a transcript, then its scholar, then its title, and one rule line -- the package\'s rule for the label and the product\'s rule for a lesson\'s words, pinned by its hash -- closes the rules, on a question about one school too; a lesson row quoted as today, a row with no text and a row of another kind are named as before and bring no line',
        BS1.sourceLabel(rowU) === [LABEL, 'P', 'T'].join(DASH) && BS1.sourceLabel(rowC) === ['T', 'P'].join(DASH) && BS1.sourceLabel(rowE) === ['T', 'P'].join(DASH) && BS1.sourceLabel(rowF) === BS1.sourceLabel({ ...rowF, use: undefined })
        && BS1.BW2_LESSON_TRANSCRIPT_LABEL === LABEL && cryptoS1.createHash('sha256').update(RULE).digest('hex') === 'f9f5dc17ea11bf5a95e12d14db7ef92dc2807b944e4dcd0705ca7e928de71b87'
        && rulesWith === rulesNo + '\n' + RULE && rulesEmpty === rulesNo && rulesOne === rulesOneNo + '\n' + RULE && rulesOneNo !== rulesNo && !rulesNo.includes(RULE)
        && BS1.bw2RulesFor([rowF], 'q', []) === rulesNo
        && BS1.renderPinnedEvidence([rowU]).startsWith('[[1]] ' + LABEL + DASH + 'P' + DASH + 'T\n') && BS1.lessonUnderstood(rowU) === true && BS1.lessonUnderstood(rowC) === false && BS1.lessonUnderstood(rowE) === false && BS1.lessonUnderstood(rowF) === false,
        ascii(JSON.stringify({ label: BS1.sourceLabel(rowU).length, rule: RULE.length, withLen: rulesWith.length, noLen: rulesNo.length, one: rulesOne.length - rulesOneNo.length })));

      // the switches, the gather and the turn
      const asks = [BS1.lessonsPassageAsked('adult', {}), BS1.lessonsPassageAsked('adult', { CC30_S1_LESSON_TEXT: 'off' }), BS1.lessonsPassageAsked('adult', { CC30_S1_SEARCH_ONLY_AS_UNDERSTANDING: 'on' }),
        BS1.lessonsPassageAsked('adult', { CC30_S1_SEARCH_ONLY_AS_UNDERSTANDING: 'yes' }), BS1.lessonsPassageAsked('adult', { CC30_S1_LESSON_TEXT: 'off', CC30_S1_SEARCH_ONLY_AS_UNDERSTANDING: 'on' }),
        BS1.lessonsPassageAsked('teen', {}), BS1.lessonsPassageAsked('young', { CC30_S1_SEARCH_ONLY_AS_UNDERSTANDING: 'on' }), BS1.lessonsPassageAsked('adult', { CC30_S1_LESSON_TEXT: '0' }), BS1.lessonsPassageAsked('adult', { CC30_S1_SEARCH_ONLY_AS_UNDERSTANDING: '1' })];
      const turnL = async ({ env = {}, band = 'adult', kind = 'text' }) => {
        const t = { writes: [], ended: 0, headers: {}, statusCode: 200, status(c) { this.statusCode = c; return this; }, setHeader(k, v) { this.headers[k] = v; }, write(c) { this.writes.push(String(c)); return true; }, end() { this.ended += 1; }, flushHeaders() {} };
        const facade = SSE1.createFinalizedSseResponse(t, { finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [] }) });
        const log = []; let listing = ''; let writerSaw = '';
        const deps = {
          runTool: (name, input, ctx) => (name === 'search_lessons' ? TS1.runTool(name, input, { ...ctx, fetchImpl: lessonsStub(kind, log) }) : Promise.resolve({ text: '', added: [], calls: 0 })),
          encyclopediaReady: () => true, warmEncyclopedia: async () => true, searchStoredCorpus: async () => ({ records: [] }), encyclopediaOpened: () => 'prebuilt',
          ask: async ({ user }) => { listing = String(user); const d = {}; for (const mm of user.matchAll(/^\[(\d+)\] /gmu)) d[mm[1]] = 1; return JSON.stringify({ d }); },
          callWriter: async ({ body, onText }) => { writerSaw = JSON.stringify(body && body.messages); onText('x [[1]].'); return { stop_reason: 'end_turn', usage: {} }; },
        };
        const turnEnv = { ...process.env, CC30_F2_ANY_WORD: 'off', CC30_L1_LIBRARY_POOL: 'off', BW2_RETRIEVAL_MS: '900', ...env };
        const out = await BS1.runBw2Turn({
          question: WQS.w1.question, messages: [{ role: 'user', content: WQS.w1.question }], wire: BS1.createBw2Wire(facade), band, libFlagValue: '', libToken: '', lessonsToken: 'tk', runtime: 'STORED_FIQH',
          cards: { buildSourceTag: ASK1.buildSourceTag, buildBookTag: ASK1.buildBookTag, encyclopediaCards: false, max: 3 }, env: turnEnv, deps,
        });
        const tel = out.telemetry;
        return { keys: [...new Set(log.map((b) => Object.keys(JSON.parse(b)).sort().join(',') + ':' + (JSON.parse(b).passage || '')))].join('|'), sent: log.length, asked: tel.lessonsTextAsked, fellBack: tel.lessonsTextFellBack, understood: tel.lessonsUnderstood,
          judgeU: listing.includes(PASSAGE + ' U1'), judgeO: listing.includes(PASSAGE + ' O1'), judgeC: listing.includes('citable quote C1'),
          writerLabel: writerSaw.includes(LABEL + DASH + 'scholar U1' + DASH + 'lesson U1'), writerOnly: writerSaw.includes(LABEL + DASH + 'scholar O1'), writerRule: writerSaw.includes(RULE), writerC: writerSaw.includes('lesson C1' + DASH + 'scholar C1') };
      };
      const vOn = await turnL({});
      const vOff = await turnL({ env: { CC30_S1_LESSON_TEXT: 'off' } });
      const vAll = await turnL({ env: { CC30_S1_SEARCH_ONLY_AS_UNDERSTANDING: 'on' } });
      const vOld = await turnL({ kind: 'today' });
      const vLoose = await turnL({ kind: 'loose' });
      const vTeen = await turnL({ band: 'teen' });
      const vYoung = await turnL({ band: 'young', env: { CC30_S1_SEARCH_ONLY_AS_UNDERSTANDING: 'on' } });
      const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
      ok('CC30-S1e THROUGH THE TURN: on an adult\'s turn every lessons request carries the key and the turn counts them; the judge is shown the passage of the unit marked for understanding and the writer reads it under the transcript\'s label with the rule line, the citable unit quoted as today, the unit marked search only a title the writer is not shown; with the owner\'s row on that unit\'s passage is read too; from the service of today the rows are today\'s and every request is counted as fallen back; with the switch off, and on a turn that is not an adult\'s, every request is the request of before and nothing is counted; one word decides, read in lib/cures.js',
        same(asks, ['understanding', '', 'all', 'understanding', '', '', '', '', 'all'])
        && vOn.keys === 'limit,passage,q:understanding' && vOn.sent >= 1 && vOn.asked === vOn.sent && vOn.fellBack === 0 && vOn.understood === 1 && vOn.judgeU && !vOn.judgeO && vOn.judgeC && vOn.writerLabel && !vOn.writerOnly && vOn.writerRule && vOn.writerC
        && vOff.keys === 'limit,q:' && vOff.asked === 0 && vOff.fellBack === 0 && vOff.understood === 0 && !vOff.judgeU && vOff.judgeC && !vOff.writerLabel && !vOff.writerRule && vOff.writerC
        && vAll.keys === 'limit,passage,q:all' && vAll.understood === 2 && vAll.judgeU && vAll.judgeO && vAll.writerLabel && vAll.writerOnly && vAll.writerRule
        && vOld.keys === 'limit,passage,q:understanding' && vOld.asked === vOld.sent && vOld.fellBack === vOld.sent && vOld.understood === 0 && !vOld.judgeU && !vOld.writerLabel && !vOld.writerRule && vOld.writerC
        && same({ ...vLoose, sent: 0 }, { ...vOn, sent: 0 })
        && vTeen.keys === 'limit,q:' && vTeen.asked === 0 && vTeen.understood === 0 && !vTeen.writerRule && vYoung.keys === 'limit,q:' && vYoung.asked === 0 && vYoung.understood === 0 && !vYoung.writerRule,
        ascii(JSON.stringify({ asks, vOn, vOff, vAll, vOld, vTeen, vYoung })));

      // ---------------------------------------------------------------- CC30 S2 (2026-12-22): THE ROWS ASKED AND KEPT, ONCE A ROW HAS A TEXT
      // MEASURED (s2/g/s2-probe.json, 45 searches of Q on the service's copy): of the first three rows of each search 21 of 135 carry a text, of
      // the first five 50 of 225, of the first ten 105 of 450. Where the service gives the passage that matched, a search is asked ten rows; its
      // rows of today stay; its further rows that carry a text are ranked once and take what the judge's request still holds, after the fatwas
      // and the library's passages.
      {
        // ten hits: titles of units marked search only, units marked for understanding, citable units
        const USE10 = ['search_only', 'search_only', 'search_understanding', 'search_understanding', 'citation', 'search_only', 'search_understanding', 'search_only', 'search_understanding', 'citation'];
        const HITS10 = USE10.map((usage, k) => hit('H' + k, usage, usage === 'citation' ? 1 : 0));
        // 'text': the copy; 'today': the key unread. A second search of the same turn is answered in another order (the first row last).
        const stub10 = (kind, log = [], calls = { n: 0 }) => async (u, init) => {
          const raw = String(init && init.body || '{}'); const body = JSON.parse(raw); log.push(raw); calls.n += 1;
          const order = calls.n === 1 ? HITS10 : [...HITS10.slice(1), HITS10[0]]; const list = order.slice(0, Number(body.limit) || 5);
          const word = body.passage === 'understanding' || body.passage === 'all' ? body.passage : '';
          if (kind === 'today' || !word) return reply(u, envelope(list));
          return reply(u, envelope(list.map((h) => ({ ...h, passage: h.citation_allowed === 0 && h.usage === 'search_understanding' ? PASSAGE + ' ' + h.unit_id : '' })), { passages: word, text_build: 'b' }));
        };
        const run10 = async (kind, word, rowsAsked) => { const log = []; const c = { ...lesCtx(stub10(kind, log), word), ...(rowsAsked === undefined ? {} : { lessonsRows: rowsAsked }) }; const out = await TS1.runTool('search_lessons', { query: 'x y' }, c); return { limit: JSON.parse(log[0]).limit, ids: out.added.map((r) => r.title.replace('lesson ', '')), passages: out.passages, sent: log.length }; };
        const a10 = await run10('text', 'understanding', 10); const a7 = await run10('text', 'understanding', 7); const a3 = await run10('text', 'understanding', 3); const aNone = await run10('text', 'understanding');
        const aNoWord = await run10('text', '', 10); const aToday = await run10('today', 'understanding', 10); const aOdd = await run10('text', 'understanding', 7.5);
        const ids10 = HITS10.map((h) => h.unit_id);
        ok('CC30-S2a THE ROWS ASKED: the lessons runner asks more than today\'s five only where its caller says how many AND asks for the passage, and reads the further rows only from a reply that says which passages it gave -- asked ten, the copy\'s ten rows are read and the reply\'s word is handed on; asked seven, seven; asked fewer than five, or a number that is no whole number, or no number, or no passage word: today\'s five; from the service of today, asked ten, the first five are kept and no word is handed on',
          a10.limit === 10 && same(a10.ids, ids10) && a10.passages === 'understanding' && a7.limit === 7 && same(a7.ids, ids10.slice(0, 7)) && a3.limit === TS1.MAX_RESULTS_PER_CALL && same(a3.ids, ids10.slice(0, 5)) && aNone.limit === 5 && same(aNone.ids, ids10.slice(0, 5))
          && aNoWord.limit === 5 && same(aNoWord.ids, ids10.slice(0, 5)) && aNoWord.passages === undefined && aToday.limit === 10 && same(aToday.ids, ids10.slice(0, 5)) && aToday.passages === undefined && aOdd.limit === 5 && TS1.MAX_RESULTS_PER_CALL === 5
          && [a10, a7, a3, aNone, aNoWord, aToday, aOdd].every((r) => r.sent === 1),
          ascii(JSON.stringify({ a10: [a10.limit, a10.ids.length], a7: [a7.limit, a7.ids.length], a3: [a3.limit, a3.ids.length], none: [aNone.limit, aNone.ids.length], noWord: [aNoWord.limit, aNoWord.ids.length], today: [aToday.limit, aToday.ids.length], odd: aOdd.limit })));

        // the cut
        const fz = (id) => ({ kind: 'fatwa', recordId: 'fatwa:t:' + id, title: 'f' + id, text: 'x', passage: 'x', url: 'https://binbaz.org.sa/fatwas/' + id });
        const lz = (id, text = 'a passage', more = {}) => ({ kind: 'lesson', recordId: 'lesson:' + id, title: 'l' + id, text, fullText: text, url: 'https://lessons.example/' + id, ...more });
        const ez = (id) => ({ kind: 'encyclopedia', recordId: 'enc:' + id, title: 'e' + id, text: 'z', passage: 'z' });
        const poolZ = (prefix, lists) => { const seen = new Map(); lists.forEach((l, n) => l.forEach((id, at) => { const k = prefix + id; const w = seen.get(k) || []; w.push([n + 1, at + 1]); seen.set(k, w); })); return { lists: lists.length, seen, caps: [0] }; };
        // two lessons searches: the first keeps L0 L1 L2 today and puts L3 L4 L5 L6 after them; the second keeps L3 and L9 today and puts L6 and L4 after them
        // (so L3 is a row of today, whoever put it further; L4 and L6 were found by two searches -- L4 at places 5 and 4, L6 at 7 and 3: the sum of
        // the reciprocals puts L4 first -- and L5 by one)
        const lessonPool = { lists: 2, seen: new Map([['lesson:L3', [[0, 4]]], ['lesson:L4', [[0, 5], [1, 4]]], ['lesson:L5', [[0, 6]]], ['lesson:L6', [[0, 7], [1, 3]]]]), today: new Set(['lesson:L0', 'lesson:L1', 'lesson:L2', 'lesson:L3', 'lesson:L9']), rows: [] };
        const f8 = Array.from({ length: 8 }, (_, k) => 'F' + k); const rowsZ = [...f8.map(fz), ez(1), lz('L0', ''), lz('L1', ''), lz('L2'), lz('L3'), lz('L9', ''), ez(2), lz('L5'), lz('L4'), lz('L6')];
        const cutZ = BS1.bw2FatwaCut(rowsZ, [poolZ('fatwa:t:', [f8])], { question: 'q', lessonPools: [lessonPool] });
        const cutZ0 = BS1.bw2FatwaCut(rowsZ, [poolZ('fatwa:t:', [f8])], { question: 'q' });
        // a request the fatwas fill: 40 fatwas, each window as long as the measure allows a row
        const f40 = Array.from({ length: 40 }, (_, k) => 'G' + k); const rowsFull = [...f40.map(fz), lz('L0', ''), lz('L5'), lz('L4')];
        const cutFull = BS1.bw2FatwaCut(rowsFull, [poolZ('fatwa:t:', [f40])], { question: 'q', lessonPools: [lessonPool] });
        const lessonsOf = (cut) => cut.rows.filter((r) => r.kind === 'lesson').map((r) => r.title);
        ok('CC30-S2b THE LESSONS\' FURTHER ROWS TAKE WHAT THE JUDGE\'S REQUEST STILL HOLDS: the rows a lessons search keeps today stay in their places -- a row one search keeps today is a row of today though another search put it further; the further rows are ranked once across the searches (two searches before one) and stand, best first, right after the turn\'s last lesson row of today; every fatwa is kept as before; where the fatwas fill the request no further row is kept and each is counted; with no lessons pool, the cut of before',
          same(cutZ.rows.map((r) => r.title), [...f8.map((id) => 'f' + id), 'e1', 'lL0', 'lL1', 'lL2', 'lL3', 'lL9', 'lL4', 'lL6', 'lL5', 'e2']) && cutZ.lessonPooled === 3 && cutZ.lessonCut === 0 && cutZ.pooled === 8 && cutZ.cut === 0
          && same(cutZ0.rows.map((r) => r.title), [...f8.map((id) => 'f' + id), ...rowsZ.slice(8).map((r) => r.title)]) && (cutZ0.lessonPooled || 0) === 0
          && same(lessonsOf(cutFull), ['lL0']) && cutFull.lessonPooled === 2 && cutFull.lessonCut === 2 && cutFull.rows.length === BS1.BW2_F3_JUDGE_ROWS && cutFull.rows.filter((r) => r.kind === 'fatwa').length === BS1.BW2_F3_JUDGE_ROWS - 1,
          ascii(JSON.stringify({ z: cutZ.rows.map((r) => r.title).slice(8), pooled: cutZ.lessonPooled, cut: cutZ.lessonCut, full: [lessonsOf(cutFull), cutFull.lessonPooled, cutFull.lessonCut, cutFull.rows.length] })));

        // the switch, and through the turn
        const asked10 = [BS1.lessonsRowsAsked('adult', {}), BS1.lessonsRowsAsked('adult', { CC30_S2_LESSON_ROWS: 'off' }), BS1.lessonsRowsAsked('adult', { CC30_S1_LESSON_TEXT: 'off' }), BS1.lessonsRowsAsked('adult', { CC30_F3_RANK_THEN_CUT: 'off' }),
          BS1.lessonsRowsAsked('teen', {}), BS1.lessonsRowsAsked('young', {}), BS1.lessonsRowsAsked('adult', { CC30_S2_LESSON_ROWS: '0' }), BS1.lessonsRowsAsked('adult', { CC30_S2_LESSON_ROWS: 'false' }), BS1.lessonsRowsAsked('adult', { CC30_S1_SEARCH_ONLY_AS_UNDERSTANDING: 'on' })];
        const turnR = async ({ env = {}, band = 'adult', kind = 'text' }) => {
          const t = { writes: [], ended: 0, headers: {}, statusCode: 200, status(c) { this.statusCode = c; return this; }, setHeader(k, v) { this.headers[k] = v; }, write(c) { this.writes.push(String(c)); return true; }, end() { this.ended += 1; }, flushHeaders() {} };
          const facade = SSE1.createFinalizedSseResponse(t, { finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [] }) });
          const log = []; const calls = { n: 0 }; let listing = ''; let writerSaw = '';
          const deps = {
            runTool: (name, input, ctx) => (name === 'search_lessons' ? TS1.runTool(name, input, { ...ctx, fetchImpl: stub10(kind, log, calls) }) : Promise.resolve({ text: '', added: [], calls: 0 })),
            encyclopediaReady: () => true, warmEncyclopedia: async () => true, searchStoredCorpus: async () => ({ records: [] }), encyclopediaOpened: () => 'prebuilt',
            ask: async ({ user }) => { listing = String(user); const d = {}; for (const mm of user.matchAll(/^\[(\d+)\] /gmu)) d[mm[1]] = 1; return JSON.stringify({ d }); },
            callWriter: async ({ body, onText }) => { writerSaw = JSON.stringify(body && body.messages); onText('x [[1]].'); return { stop_reason: 'end_turn', usage: {} }; },
          };
          const turnEnv = { ...process.env, CC30_F2_ANY_WORD: 'off', CC30_L1_LIBRARY_POOL: 'off', BW2_RETRIEVAL_MS: '900', ...env };
          const out = await BS1.runBw2Turn({
            question: WQS.w1.question, messages: [{ role: 'user', content: WQS.w1.question }], wire: BS1.createBw2Wire(facade), band, libFlagValue: '', libToken: '', lessonsToken: 'tk', runtime: 'STORED_FIQH',
            cards: { buildSourceTag: ASK1.buildSourceTag, buildBookTag: ASK1.buildBookTag, encyclopediaCards: false, max: 3 }, env: turnEnv, deps,
          });
          const tel = out.telemetry; const shown = [...listing.matchAll(/^\[\d+\] lesson: lesson (H\d)/gmu)].map((m) => m[1]);
          return { limits: [...new Set(log.map((b) => JSON.parse(b).limit + ':' + (JSON.parse(b).passage || '')))].join('|'), sent: log.length, shown, ranked: tel.lessonRowsRanked, kept: tel.lessonRowsKept, understood: tel.lessonsUnderstood, fellBack: tel.lessonsTextFellBack,
            writerRows: [...new Set([...writerSaw.matchAll(/lesson (H\d)/gu)].map((m) => m[1]))] };
        };
        const rOn = await turnR({}); const rOff = await turnR({ env: { CC30_S2_LESSON_ROWS: 'off' } }); const rNoF3 = await turnR({ env: { CC30_F3_RANK_THEN_CUT: 'off' } }); const rNoS1 = await turnR({ env: { CC30_S1_LESSON_TEXT: 'off' } });
        const rToday = await turnR({ kind: 'today' }); const rTeen = await turnR({ band: 'teen' }); const rYoung = await turnR({ band: 'young' });
        ok('CC30-S2c THROUGH THE TURN: on an adult\'s turn every lessons search asks ten rows with the passage word; its first three rows are the turn\'s lesson rows as today, in their order, and its further rows that carry a text -- a passage read as understanding, a citable unit\'s quote -- follow them, a further row with no text is not shown, and the turn counts what it ranked and what it kept; with the switch off, or with F3\'s cut or S1\'s passage off, each search asks today\'s five and the judge is shown today\'s three; from the service of today, asked ten, the judge is shown today\'s three and every request is counted as fallen back; a turn that is not an adult\'s asks five and no word',
          same(asked10, [BS1.BW2_LESSONS_ASKED, 0, 0, 0, 0, 0, 0, 0, BS1.BW2_LESSONS_ASKED]) && BS1.BW2_LESSONS_ASKED === 10
          && rOn.limits === '10:understanding' && rOn.sent === 1 && same(rOn.shown, ['H0', 'H1', 'H2', 'H3', 'H4', 'H6', 'H8', 'H9']) && rOn.ranked === 5 && rOn.kept === 5 && rOn.understood === 4 && rOn.fellBack === 0 && same(rOn.writerRows, ['H2', 'H3', 'H4', 'H6', 'H8', 'H9']) && same(rOff.writerRows, ['H2'])
          && rOff.limits === '5:understanding' && same(rOff.shown, ['H0', 'H1', 'H2']) && rOff.ranked === 0 && rOff.kept === 0 && rOff.understood === 1
          && rNoF3.limits === '5:understanding' && same(rNoF3.shown, ['H0', 'H1', 'H2']) && rNoF3.ranked === 0 && rNoS1.limits === '5:' && same(rNoS1.shown, ['H0', 'H1', 'H2']) && rNoS1.ranked === 0 && rNoS1.understood === 0
          && rToday.limits === '10:understanding' && same(rToday.shown, ['H0', 'H1', 'H2']) && rToday.ranked === 0 && rToday.fellBack === rToday.sent && rToday.understood === 0
          && rTeen.limits === '5:' && rTeen.ranked === 0 && rYoung.limits === '5:' && rYoung.ranked === 0,
          ascii(JSON.stringify({ asked10, rOn, rOff, rNoF3, rNoS1, rToday, rTeen, rYoung })));

        // the joining: each pool row once, none the candidates already hold; the part a row keeps
        const jr = (id, qpart) => ({ kind: 'lesson', recordId: 'lesson:' + id, url: 'https://lessons.example/' + id, title: id, text: 't', ...(qpart === undefined ? {} : { qpart }) });
        const poolOwn = { rows: [jr('A', 1), jr('B', 0), jr('E', 5)] }; const poolOther = { rows: [jr('A', 0), jr('C', 1), jr('D')] };
        const candsJ = [{ kind: 'lesson', recordId: 'lesson:B', url: 'https://lessons.example/B', title: 'B' }, { kind: 'fatwa', url: 'https://f.example/1', title: 'F' }];
        const joined = BS1.bw2LessonPoolRows(candsJ, [poolOwn, poolOther], { ownPools: [poolOwn], single: false, parts: 2 });
        const joinedOne = BS1.bw2LessonPoolRows(candsJ, [poolOwn, poolOther], { ownPools: [poolOwn], single: true, parts: 2 });
        const partOf = (row) => (Number.isInteger(row.qpart) ? row.qpart : null);
        ok('CC30-S2d THE POOLS\' ROWS JOIN THE TURN ONCE: a row the candidates already hold -- one a search keeps today -- is not taken again, and a row two pools hold is taken once; a row of the turn\'s own gather keeps the part that asked for it where the turn has that part, a row of another gather is evidence of the whole turn; on a turn of one applied part every row is that part\'s; no pool, no row; the candidates are not written',
          same(joined.map((r) => r.title), ['A', 'E', 'C', 'D']) && same(joined.map(partOf), [1, null, null, null]) && same(joinedOne.map((r) => r.title), ['A', 'E', 'C', 'D']) && same(joinedOne.map(partOf), [0, 0, 0, 0])
          && same(BS1.bw2LessonPoolRows(candsJ, [], {}), []) && same(BS1.bw2LessonPoolRows(candsJ, [poolOwn]).map(partOf), [null, null]) && candsJ.length === 2,
          ascii(JSON.stringify({ joined: joined.map((r) => r.title + ':' + partOf(r)), one: joinedOne.map(partOf) })));

        // the pool the gather writes: two parts' searches (the second answered in another order: H3 first), the reply of today, a late answer
        const ORDER_B = [HITS10[3], HITS10[0], HITS10[1], HITS10[2], ...HITS10.slice(4)];
        const stubQ = (kind, log = []) => async (u, init) => {
          const raw = String(init && init.body || '{}'); const body = JSON.parse(raw); log.push(raw);
          const list = (String(body.q).includes('zz') ? ORDER_B : HITS10).slice(0, Number(body.limit) || 5);
          const word = body.passage === 'understanding' || body.passage === 'all' ? body.passage : '';
          if (kind === 'today' || !word) return reply(u, envelope(list));
          return reply(u, envelope(list.map((h) => ({ ...h, passage: h.citation_allowed === 0 && h.usage === 'search_understanding' ? PASSAGE + ' ' + h.unit_id : '' })), { passages: word, text_build: 'b' }));
        };
        const emptyR = { report: Object.fromEntries(BS1.BW2_SOURCES.map((name) => [name, { ms: 0, hits: 0, timedOut: false }])), results: Object.fromEntries(BS1.BW2_SOURCES.map((name) => [name, []])) };
        const TWO_PARTS = [{ text: 'aa bb', title: '', query: 'aa bb', fatwaQuery: '' }, { text: 'zz cc', title: '', query: 'zz cc', fatwaQuery: '' }];
        const gatherR = async ({ rowsAsked = 10, kind = 'text', delayMs = 0, budgetMs = 5000, reuse = emptyR, parts = TWO_PARTS } = {}) => {
          const log = []; const base = stubQ(kind, log);
          const fetchImpl = delayMs ? async (u, init) => { await new Promise((r) => setTimeout(r, delayMs)); return base(u, init); } : base;
          const g = await BS1.gatherBw2({ question: 'x y', budgetMs, lessonsToken: 'tk', lessonsPassage: 'understanding', lessonsRows: rowsAsked, reuse, plan: { parts, chapter: null, single: null },
            deps: { runTool: (name, input, ctx) => (name === 'search_lessons' ? TS1.runTool(name, input, { ...ctx, fetchImpl }) : Promise.resolve({ text: '', added: [], calls: 0 })), searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true } });
          const pool = (g.lessonPools || [])[g.lessonPools ? g.lessonPools.length - 1 : 0] || null; const unit = (row) => String(row.title).replace('lesson ', '');
          const idOf = {}; for (const part of (g.parts || [])) for (const row of (part.rows || [])) idOf[unit(row)] = String(row.recordId); if (pool) for (const row of pool.rows) idOf[unit(row)] = String(row.recordId);
          return { g, log, pool, idOf, limits: [...new Set(log.map((b) => JSON.parse(b).limit))].join(','), partRows: (g.parts || []).map((part) => (part.rows || []).filter((row) => row.kind === 'lesson').map(unit)),
            rows: pool ? pool.rows.map(unit).sort() : null, today: pool ? [...pool.today].map((id) => Object.keys(idOf).find((k) => idOf[k] === id) || '?').sort() : null,
            places: pool ? Object.fromEntries(Object.keys(idOf).filter((k) => pool.seen.has(idOf[k])).sort().map((k) => [k, pool.seen.get(idOf[k]).map(([, place]) => place).sort().join('+')])) : null };
        };
        const gTwo = await gatherR(); const gOld = await gatherR({ kind: 'today' }); const gNone = await gatherR({ rowsAsked: 0 });
        const gRe = await gatherR({ reuse: gTwo.g, parts: [TWO_PARTS[1]] });
        const gLate = await gatherR({ delayMs: 900, budgetMs: 300 }); await new Promise((r) => setTimeout(r, 1100));
        ok('CC30-S2e THE GATHER WRITES THE POOL OF THE FURTHER ROWS: each search keeps its rows of today as today (a part\'s two) and writes them as rows of today; each row beyond them that carries a text is written once, with its place in every search that put it there -- a row with no text is not written, and a row one search keeps today is written as today though the other put it further; the reply of today writes no further row; asked no more rows, the gather has no pool and asks five; a gather that reuses another hands on that gather\'s pools, then its own; an answer that lands after the gather closed writes nothing',
          gTwo.limits === '10' && gTwo.log.length === 2 && same(gTwo.partRows, [['H0', 'H1'], ['H3', 'H0']]) && gTwo.pool.lists === 2 && same(gTwo.today, ['H0', 'H1', 'H3'])
          && same(gTwo.rows, ['H2', 'H3', 'H4', 'H6', 'H8', 'H9']) && same(gTwo.places, { H2: '3+4', H3: '4', H4: '5+5', H6: '7+7', H8: '9+9', H9: '10+10' }) && gTwo.pool.rows.every((row) => row.fullText === row.text && row.text !== '')
          && gOld.limits === '10' && same(gOld.partRows, [['H0', 'H1'], ['H3', 'H0']]) && same(gOld.rows, []) && gOld.pool.seen.size === 0 && same(gOld.today, ['H0', 'H1', 'H3'])
          && gNone.limits === '5' && gNone.pool === null && same(gNone.partRows, gTwo.partRows) && same(gNone.g.lessonPools, [])
          && gRe.g.lessonPools.length === 2 && gRe.g.lessonPools[0] === gTwo.pool && gRe.pool !== gTwo.pool && gRe.pool.lists === 1 && same(gRe.today, ['H0', 'H3']) && gTwo.pool.lists === 2
          && gLate.log.length === 2 && gLate.pool.lists === 0 && gLate.pool.seen.size === 0 && gLate.pool.today.size === 0 && gLate.pool.rows.length === 0,
          ascii(JSON.stringify({ two: [gTwo.limits, gTwo.log.length, gTwo.partRows, gTwo.today, gTwo.rows, gTwo.places], old: [gOld.rows, gOld.today], none: [gNone.limits, gNone.pool === null], late: gLate.pool && [gLate.log.length, gLate.pool.lists, gLate.pool.seen.size, gLate.pool.today.size] })));
      }

      // ---------------------------------------------------------------- CC30 L4 (2026-12-22): THE PAGE BEFORE A PASSAGE THAT BEGINS IN THE MIDDLE OF ITS SECTION
      // MEASURED (CC29's ladder: no road reads a page of a book; l4/g: of 3,000 passages of the index taken at random the 2,161 numbered above 1 in
      // their section all follow the passage numbered one less; on Q 131 pages asked on 54 turns, 120 passages given what their page holds before them).
      {
        const lp = (id, more = {}) => ({ kind: 'lib_book', recordId: 'lib:' + id, subjectId: String(id).split(':')[0], title: 'B ' + id, bookTitle: 'B', text: 'p', fullText: 'p', locatorSpan: { volume: '2', pageStart: '17', pageEnd: '17' }, ...more });
        const partsOf = ['FC-000001:0005:001', 'FC-000001:0005:002', 'FC-000001:12345:4731'].map((id) => BS1.bw2SectionPartOf(lp(id)));
        const noPart = [{ recordId: 'FC-000001:0005:002' }, { recordId: 'lib:FC-1:5:2' }, { recordId: 'lib:FC-000001:0005' }, { recordId: 'lib:FC-000001:0005:002:1' }, { recordId: 'fatwa:FC-000001:0005:002' }, { recordId: 'lib:FC-000001:0005:002 ' }, {}, null].map((row) => BS1.bw2SectionPartOf(row));
        const keys = [lp('FC-000001:0005:002'), lp('FC-000001:0005:002', { locatorSpan: { pageStart: '9' } }), lp('FC-000001:0005:002', { locatorSpan: { volume: 'x', pageStart: 9 } }), lp('FC-000001:0005:001')].map((row) => BS1.bw2PageKeyOf(row));
        const noKey = [lp('FC-000001:0005:002', { locatorSpan: undefined }), lp('FC-000001:0005:002', { locatorSpan: { volume: '2' } }), lp('FC-000001:0005:002', { locatorSpan: { volume: '2', pageStart: '0' } }), lp('FC-000001:0005:002', { locatorSpan: { volume: '2', pageStart: '1.5' } }),
          lp('FC-000001:0005:002', { locatorSpan: { volume: '2', pageStart: 'x' } }), lp('FC-000001:0005:002', { subjectId: 'FC-1' }), lp('FC-000001:0005:002', { subjectId: '' }), lp('FC-000001:0005:002', { subjectId: 'xFC-000001' }), lp('FC-000001:0005:002', { kind: 'fatwa' }), null].map((row) => BS1.bw2PageKeyOf(row));
        ok('CC30-L4a WHICH PASSAGE, WHICH PAGE: a library passage\'s id ends with its number inside its heading\'s section, and that number is read from an id of exactly the library\'s shape (any other id says 0: no part); the page routes are named a book id of the library\'s shape, the passage\'s first printed page as a whole number above zero and its volume where it is one (else none) -- a row that is no library passage, a book id of another shape, or no printed page number names no page',
          same(partsOf, [1, 2, 4731]) && noPart.every((n) => n === 0)
          && same(keys, [{ bookId: 'FC-000001', page: 17, vol: 2 }, { bookId: 'FC-000001', page: 9, vol: null }, { bookId: 'FC-000001', page: 9, vol: null }, { bookId: 'FC-000001', page: 17, vol: 2 }]) && noKey.every((k) => k === null),
          ascii(JSON.stringify({ partsOf, noPart, keys, noKey })));

        // the page before a passage: the page holds the lead, then the passage's opening in other white space; the passage runs on beyond the page's end
        const LEAD = 'one two three. four five six.';
        const OWN = 'seven  eight\nnine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty and more';
        const PAGE = LEAD + '\n' + 'seven eight nine\n\nten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen';
        const whole = BS1.bw2PageBefore(PAGE, '  ' + OWN + ' \n');
        const room = (n) => BS1.bw2PageBefore(PAGE, OWN, OWN.length + 1 + n);
        const SHORT = 'ten eleven';
        ok('CC30-L4b THE PAGE BEFORE A PASSAGE: the passage is found in its page by its own opening (' + BS1.BW2_PAGE_ANCHOR + ' characters, every run of white space read as one space) and is given WHOLE in the letters the library returned, after a line break, with the page\'s letters that stand before it; where the room ends the nearest letters are kept and the cut word is left out; a passage shorter than the opening is found whole; the place is the page\'s own (its white space is not moved); nothing is given where the opening does not stand in the page (or only a part of it), where the page holds nothing before it, where no room is left, or where the room holds no whole word',
          BS1.bw2PagePlaceOf(PAGE, OWN) === LEAD.length + 1 && whole === LEAD + '\n' + OWN && whole.endsWith(OWN)
          && room(12) === 'five six.\n' + OWN && room(10) === 'six.\n' + OWN && room(12).length <= OWN.length + 1 + 12 && room(3) === null && room(0) === null && room(-5) === null
          && BS1.bw2PageBefore('nine. ' + SHORT, SHORT) === 'nine.\n' + SHORT && BS1.bw2PagePlaceOf('nine. ' + SHORT, SHORT) === 6
          && BS1.bw2PagePlaceOf('one  two\n\nthree ' + SHORT, SHORT) === 16 && BS1.bw2PageBefore('one  two\n\nthree ' + SHORT, SHORT) === 'one  two\n\nthree\n' + SHORT
          && BS1.bw2PageBefore(PAGE.slice(LEAD.length + 1), OWN) === null && BS1.bw2PagePlaceOf(PAGE.slice(LEAD.length + 1), OWN) === 0
          && BS1.bw2PageBefore(LEAD + ' other words entirely', OWN) === null && BS1.bw2PagePlaceOf(LEAD + ' other words entirely', OWN) === -1
          && BS1.bw2PagePlaceOf(LEAD + '\nseven eight nine ten', OWN) === -1 && BS1.bw2PagePlaceOf('', OWN) === -1 && BS1.bw2PagePlaceOf(PAGE, '') === -1 && BS1.bw2PageBefore(PAGE, '') === null
          && BS1.bw2PageBefore(LEAD + '\n' + OWN, OWN, BS1.BW_ROW_CHARS) === BS1.bw2PageBefore(LEAD + '\n' + OWN, OWN) && BS1.BW2_PAGE_ANCHOR === 60,
          ascii(JSON.stringify({ place: BS1.bw2PagePlaceOf(PAGE, OWN), whole: whole === LEAD + '\n' + OWN, r12: room(12) && room(12).slice(0, 12), r10: room(10) && room(10).slice(0, 8), r3: room(3), r0: room(0) })));

        // the reads: which are started, what a settle gives
        const P2 = (id, more = {}) => lp(id, { text: 'card ' + id, fullText: 'OWN ' + id + ' ' + OWN, ...more });
        const cA = P2('FC-000002:0001:002'); const c1 = P2('FC-000002:0001:001'); const cNoPage = P2('FC-000002:0002:003', { locatorSpan: undefined });
        const cC = P2('FC-000003:0001:002', { locatorSpan: { pageStart: '5' } }); const cD = P2('FC-000004:0001:004'); const cE = P2('FC-000005:0001:005');
        const cands = [{ kind: 'fatwa', recordId: 'fatwa:x:1', title: 'f', text: 't' }, c1, cA, cNoPage, cC, cD, cE];
        const pageA = 'LEAD-A words here.\n' + cA.fullText;
        const asks = [];
        const readPage = async (at, opts) => {
          asks.push([at.bookId, at.page, at.vol, opts.flagValue, opts.timeoutMs]);
          if (at.bookId === 'FC-000004') return { ok: false, reason: 'not_found' };
          if (at.bookId === 'FC-000003') return { ok: true, page: { body: 'another page' } };
          return { ok: true, page: { body: pageA } };
        };
        const started = BS1.startBw2PageReads({ candidates: cands, libFlagValue: 'on', readPage });
        const tA = { ...cA }; const tC = { ...cC }; const tD = { ...cD };
        const settled = await started.settle(new Map([[cA, tA], [cC, tC], [cD, tD]]));
        const startedNone = BS1.startBw2PageReads({ candidates: cands, libFlagValue: 'on', readPage });
        const settledNone = await startedNone.settle(new Map()); const settledNull = await BS1.startBw2PageReads({ candidates: cands, libFlagValue: 'on', readPage }).settle(null);
        // a later part whose part before it is itself a kept row: the writer already holds those letters
        const cB = P2('FC-000002:0001:003'); const cFar = P2('FC-000002:0001:005'); const cOther = P2('FC-000002:0009:002'); const pageB = (row) => 'LEAD-B words here.\n' + row.fullText;
        const runB = async (cs, keptCs) => { const ts = new Map(keptCs.map((c) => [c, { ...c }])); let k = 0; const r = await BS1.startBw2PageReads({ candidates: cs, libFlagValue: 'on', readPage: async () => ({ ok: true, page: { body: pageB(cs[k++]) } }) }).settle(ts); return [r.asked, r.read, r.given, ...keptCs.map((c) => ts.get(c).pageBefore === true)]; };
        const heldRuns = [await runB([cA, cB], [cA, cB]), await runB([cA, cB], [cB]), await runB([cB, cFar], [cB, cFar]), await runB([cB, cOther], [cB, cOther]), await runB([cA, cB, cFar], [cA, cB, cFar])];
        const empties = [BS1.startBw2PageReads({ candidates: [c1, cNoPage], readPage }).asked, BS1.startBw2PageReads({ candidates: null, readPage }).asked, BS1.startBw2PageReads({ readPage }).asked];
        ok('CC30-L4c THE READS: a page is asked for the first ' + BS1.BW2_PAGE_READS + ' library passages, in the order the judge is shown them, that are a later part of their section and whose printed page can be named -- the first passage of a section is not asked, a later part with no printed page is not asked and takes no place of the ' + BS1.BW2_PAGE_READS + ', a fatwa is not asked; each read is handed the book, the page, the volume, the library\'s flag and the time it may take; after the judge a kept passage whose page came back and holds its opening is given the page\'s letters before it -- its row of the table alone is written (the text the writer reads; the card\'s text and the candidate stay) -- and a page that does not hold the opening, or did not come back, leaves the row as it was; a passage whose part before it -- the same book, the same section, the number one less -- is itself a kept row is given nothing (the writer already holds those letters), and is given its page where that part is not kept, is two parts back, or is of another section; the counts are the pages asked, the kept passages whose page came back, and those given; no kept passage, nothing waited for',
          started.asked === 3 && same(asks.slice(0, 3), [['FC-000002', 17, 2, 'on', BS1.BW2_PAGE_MS], ['FC-000003', 5, null, 'on', BS1.BW2_PAGE_MS], ['FC-000004', 17, 2, 'on', BS1.BW2_PAGE_MS]])
          && same(settled, { asked: 3, read: 2, given: 1 }) && tA.fullText === 'LEAD-A words here.\n' + cA.fullText && tA.pageBefore === true && tA.text === cA.text && cA.pageBefore === undefined && cA.fullText === 'OWN FC-000002:0001:002 ' + OWN
          && tC.fullText === cC.fullText && tC.pageBefore === undefined && tD.fullText === cD.fullText && tD.pageBefore === undefined
          && same(heldRuns, [[2, 2, 1, true, false], [2, 1, 1, true], [2, 2, 2, true, true], [2, 2, 2, true, true], [3, 3, 2, true, false, true]])
          && same(settledNone, { asked: 3, read: 0, given: 0 }) && same(settledNull, { asked: 3, read: 0, given: 0 }) && same(empties, [0, 0, 0]) && BS1.BW2_PAGE_READS === 3 && BS1.BW2_PAGE_MS === 1500,
          ascii(JSON.stringify({ heldRuns, asked: started.asked, settled, a: [tA.fullText.length, tA.pageBefore], settledNone, empties })));

        // late, failing and odd reads
        let clock = 1000;
        const slow = (ms, reply) => () => new Promise((resolve) => setTimeout(() => resolve(reply), ms));
        const lateRun = BS1.startBw2PageReads({ candidates: [cA], libFlagValue: 'on', now: () => clock, readPage: slow(150, { ok: true, page: { body: pageA } }) });
        clock += BS1.BW2_PAGE_MS; const tLate = { ...cA }; const lateSettled = await lateRun.settle(new Map([[cA, tLate]]));
        const inTime = BS1.startBw2PageReads({ candidates: [cA], libFlagValue: 'on', readPage: slow(30, { ok: true, page: { body: pageA } }) }); const tIn = { ...cA }; const inSettled = await inTime.settle(new Map([[cA, tIn]]));
        const odd = async (readPageX) => { const t = { ...cA }; const r = await BS1.startBw2PageReads({ candidates: [cA], libFlagValue: 'on', readPage: readPageX }).settle(new Map([[cA, t]])); return [r.asked, r.read, r.given, t.fullText === cA.fullText]; };
        const odds = [await odd(async () => { throw new Error('x'); }), await odd(() => { throw new Error('y'); }), await odd(async () => null), await odd(async () => ({ ok: true })), await odd(async () => ({ ok: true, page: { body: 7 } })),
          await odd(async () => ({ ok: 1, page: { body: pageA } })), await odd(async () => ({ ok: true, page: { body: cA.fullText } }))];
        await new Promise((r) => setTimeout(r, 200));
        ok('CC30-L4d THE FALL BACK IS THE ROW OF TODAY: a page that lands after the time the reads may take (counted from their start, beside the judge) is not waited for and its row stays; one inside the time is given; a read that throws, answers nothing, answers without a page, with a page that is no text, or with a word other than its yes, leaves the row as it was and nothing is thrown; a page that begins with the passage holds nothing before it and gives nothing',
          same(lateSettled, { asked: 1, read: 0, given: 0 }) && tLate.fullText === cA.fullText && tLate.pageBefore === undefined && same(inSettled, { asked: 1, read: 1, given: 1 }) && tIn.pageBefore === true
          && same(odds, [[1, 0, 0, true], [1, 0, 0, true], [1, 0, 0, true], [1, 0, 0, true], [1, 0, 0, true], [1, 0, 0, true], [1, 1, 0, true]]),
          ascii(JSON.stringify({ lateSettled, inSettled, odds })));

        // the switch, and through the turn
        const askedL4 = [BS1.pageAroundAsked('adult', {}), BS1.pageAroundAsked('adult', { CC30_L4_PAGE_AROUND: 'off' }), BS1.pageAroundAsked('adult', { CC30_L4_PAGE_AROUND: '0' }), BS1.pageAroundAsked('adult', { CC30_L4_PAGE_AROUND: 'false' }),
          BS1.pageAroundAsked('teen', {}), BS1.pageAroundAsked('young', {}), BS1.pageAroundAsked('adult', { CC30_L4_PAGE_AROUND: 'on' }), BS1.pageAroundAsked('adult', { CC30_L1_LIBRARY_POOL: 'off', CC30_L3_SHELVES: 'off' })];
        const QL4 = WQS.w1.question;
        const LATER = lp('FC-000007:0003:002', { title: 'LATERBOOK', bookTitle: 'LATERBOOK', text: QL4 + ' PASSMARK', fullText: QL4 + ' PASSMARK and the rest of the later passage' });
        const FIRST = lp('FC-000008:0001:001', { title: 'FIRSTBOOK', bookTitle: 'FIRSTBOOK', text: QL4 + ' FIRSTMARK', fullText: QL4 + ' FIRSTMARK and the rest of the first passage', locatorSpan: { volume: '1', pageStart: '3', pageEnd: '3' } });
        const turnP = async ({ env = {}, band = 'adult', libToken = 't', keep = true, page = 'LEADMARK the words of the page before.\n' + LATER.fullText } = {}) => {
          const t = { writes: [], ended: 0, headers: {}, statusCode: 200, status(c) { this.statusCode = c; return this; }, setHeader(k, v) { this.headers[k] = v; }, write(c) { this.writes.push(String(c)); return true; }, end() { this.ended += 1; }, flushHeaders() {} };
          const facade = SSE1.createFinalizedSseResponse(t, { finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [] }) });
          const pageAsks = []; let listing = ''; let writerSaw = ''; let libCalls = 0;
          const deps = {
            runTool: async (name, input, ctx) => {
              if (name !== 'search_library') return { text: '', added: [], calls: 0 };
              libCalls += 1;
              if (libCalls === 1) { ctx.table.add({ ...FIRST }); ctx.table.add({ ...LATER }); }
              return { text: '', added: [], calls: 1 };
            },
            readPage: async (at) => { pageAsks.push(at.bookId + ':' + at.page + ':' + at.vol); return { ok: true, page: { body: page } }; },
            encyclopediaReady: () => true, warmEncyclopedia: async () => true, searchStoredCorpus: async () => ({ records: [] }), encyclopediaOpened: () => 'prebuilt',
            ask: async ({ user }) => { listing = String(user); const d = {}; if (keep) for (const mm of user.matchAll(/^\[(\d+)\] /gmu)) d[mm[1]] = 1; return JSON.stringify({ d }); },
            callWriter: async ({ body, onText }) => { writerSaw = JSON.stringify(body); onText('x [[1]].'); return { stop_reason: 'end_turn', usage: {} }; },
          };
          const turnEnv = { ...process.env, CC30_F2_ANY_WORD: 'off', CC30_L1_LIBRARY_POOL: 'off', BW2_RETRIEVAL_MS: '900', ...env };
          const out = await BS1.runBw2Turn({
            question: QL4, messages: [{ role: 'user', content: QL4 }], wire: BS1.createBw2Wire(facade), band, libFlagValue: 'on', libToken, lessonsToken: '', runtime: 'STORED_FIQH',
            cards: { buildSourceTag: ASK1.buildSourceTag, buildBookTag: ASK1.buildBookTag, encyclopediaCards: false, max: 3 }, env: turnEnv, deps,
          });
          const tel = out.telemetry;
          return { pageAsks, counts: [tel.pagesAsked, tel.pagesRead, tel.pagesGiven], judgeLead: listing.includes('LEADMARK'), judgePass: listing.includes('PASSMARK'), judgeFirst: listing.includes('FIRSTMARK'),
            writerLead: writerSaw.includes('LEADMARK the words of the page before.'), writerPass: writerSaw.includes('PASSMARK and the rest of the later passage'), writerFirst: writerSaw.includes('FIRSTMARK'), leadFirst: writerSaw.indexOf('LEADMARK') >= 0 && writerSaw.indexOf('LEADMARK') < writerSaw.indexOf('PASSMARK') };
        };
        const pOn = await turnP(); const pOff = await turnP({ env: { CC30_L4_PAGE_AROUND: 'off' } }); const pTeen = await turnP({ band: 'teen' }); const pYoung = await turnP({ band: 'young' });
        const pNoToken = await turnP({ libToken: '' }); const pNotKept = await turnP({ keep: false }); const pOther = await turnP({ page: 'LEADMARK the words of the page before.\nanother passage' });
        ok('CC30-L4e THROUGH THE TURN: on an adult\'s turn the page of the library passage that is a later part of its section is asked once, beside the judge\'s call -- the judge is shown the passage as before and none of the page -- and where the judge keeps the passage the writer\'s request holds the page\'s letters before the passage and then the passage whole; the first passage of a section is not asked and reaches the writer as before; the turn counts one page asked, one come back, one given; with the switch off, on a teen\'s or a young reader\'s turn, or with no library token, no page is asked and the writer is given no letter of the page; a passage the judge does not keep is given nothing; a page that does not hold the passage gives nothing and the passage reaches the writer as before',
          same(askedL4, [true, false, false, false, false, false, true, true])
          && same(pOn.pageAsks, ['FC-000007:17:2']) && same(pOn.counts, [1, 1, 1]) && !pOn.judgeLead && pOn.judgePass && pOn.judgeFirst && pOn.writerLead && pOn.writerPass && pOn.writerFirst && pOn.leadFirst
          && same(pOff.pageAsks, []) && same(pOff.counts, [0, 0, 0]) && !pOff.writerLead && pOff.writerPass && pOff.writerFirst && pOff.judgePass
          && same(pTeen.pageAsks, []) && same(pTeen.counts, [0, 0, 0]) && !pTeen.writerLead && same(pYoung.pageAsks, []) && same(pYoung.counts, [0, 0, 0]) && !pYoung.writerLead
          && same(pNoToken.pageAsks, []) && same(pNoToken.counts, [0, 0, 0]) && !pNoToken.writerLead
          && same(pNotKept.pageAsks, ['FC-000007:17:2']) && same(pNotKept.counts, [1, 0, 0]) && pNotKept.judgePass && !pNotKept.writerLead
          && same(pOther.pageAsks, ['FC-000007:17:2']) && same(pOther.counts, [1, 1, 0]) && !pOther.writerLead && pOther.writerPass,
          ascii(JSON.stringify({ nt: [pNoToken.pageAsks, pNoToken.counts, pNoToken.writerLead], nk: [pNotKept.pageAsks, pNotKept.counts, pNotKept.writerLead], ot: [pOther.pageAsks, pOther.counts, pOther.writerLead, pOther.writerPass], teen: [pTeen.pageAsks, pTeen.counts, pTeen.writerLead], young: [pYoung.pageAsks, pYoung.counts, pYoung.writerLead], off: [pOff.pageAsks, pOff.counts, pOff.writerLead, pOff.writerPass, pOff.writerFirst, pOff.judgePass], on: [pOn.pageAsks, pOn.counts, pOn.judgeLead, pOn.writerLead, pOn.leadFirst] })));

        // the log line and the source's own seams
        const askSrcL4 = require('fs').readFileSync(path.join(REPO, 'api', 'ask.js'), 'utf8'); const bwSrcL4 = require('fs').readFileSync(path.join(REPO, 'lib', 'before-writing-v2.js'), 'utf8'); const curesSrcL4 = require('fs').readFileSync(path.join(REPO, 'lib', 'cures.js'), 'utf8');
        ok('CC30-L4f THE LOG LINE AND THE SEAMS: the [bw2] line carries the three counts; the reads are started before the judge is asked and settled after its kept rows are known, only where the turn asks them, the library is on and its token is there; the switch is one row of the cures\' table; the page is read by the library\'s own page reader and no other address',
          askSrcL4.split('pagesAsked: t.pagesAsked, pagesRead: t.pagesRead, pagesGiven: t.pagesGiven,').length === 2
          && bwSrcL4.split("const pageReads = pageAroundAsked(band, env) && libFlagValue === 'on' && typeof libToken === 'string' && libToken !== ''").length === 2
          && bwSrcL4.indexOf('const pageReads = pageAroundAsked(band, env)') < bwSrcL4.indexOf('if (pageReads) telemetry.pagesAsked = pageReads.asked;') && bwSrcL4.indexOf('if (pageReads) telemetry.pagesAsked = pageReads.asked;') < bwSrcL4.indexOf('const judged = await judgeBw2({\n    question, rows: candidates, budgetMs: judgeBudgetMs(env), ask: deps.ask,')
          && bwSrcL4.indexOf('const judged = await judgeBw2({\n    question, rows: candidates, budgetMs: judgeBudgetMs(env), ask: deps.ask,') < bwSrcL4.indexOf('const pages = await pageReads.settle(tableRowOf);')
          && bwSrcL4.split("(await import('./lib-service.js')).readLibraryPage").length === 2 && !/fetch\(/u.test(bwSrcL4.slice(bwSrcL4.indexOf('export function startBw2PageReads'), bwSrcL4.indexOf('/** The title or heading the judge sees above the window')))
          && curesSrcL4.split("L4: Object.freeze({ row: 'CC30_L4_PAGE_AROUND', on: true }),").length === 2);
      }
    }
    // ---------------------------------------------------------------- CC27 C (2026-12-20): WHAT OPENS A RELIGIOUS REPLY
    // MEASURED (LIVE12 message 5): the judge gave a fatwa its top mark and put it second in its own order, behind a book's text on the
    // asker's case; the fatwa ruled on another case of the same worship and its block opened the reply. And (LIVE12 message 1) a message
    // of two questions, listed by a reading whose plan the server does not apply, opened with the stored fatwa of one of them.
    {
      const [, q27, title27, host27, id27] = cases[0];
      const HEAD27 = '## \u0646\u0635 \u0627\u0644\u0641\u062a\u0648\u0649';
      const page27 = 'https://' + host27 + '/fatwas/' + id27;
      const nums27 = (d) => Object.keys(d).map(Number).sort((a, b) => a - b);
      const top27 = (d) => nums27(d).filter((n) => d[n] === 2);
      const rest27 = (d) => nums27(d).filter((n) => d[n] === 1);
      const firstOrder = (d) => [...top27(d), ...rest27(d)];
      const secondOrder = (d) => [rest27(d)[0], ...top27(d), ...rest27(d).slice(1)];
      // the writer cites the stored fatwa's row by the number its own request gives that row
      const bodyText27 = (body) => { const last = body.messages.at(-1); return (Array.isArray(last.content) ? last.content : [{ text: last.content }]).map((c) => c.text).join('\n'); };
      const cite27 = (body, plain) => { const m = new RegExp('^\\[\\[(\\d+)\\]\\] [^\\n]*' + title27.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'mu').exec(bodyText27(body)); return m ? plain.replace('[[1]]', '[[' + m[1] + ']]') : 'ZZ-NO-ROW'; };
      const why27 = (r) => r.out.telemetry.blockWhy;
      // (this harness draws no card under a cited sentence; the citation is read where it shows: the row in the writer's request under its
      // own number and in the judge's place, the citing sentence released, the fatwa counted among the reader's sources)
      const seen27 = { text: '' };
      const citeSeen27 = (body, plain) => { seen27.text = bodyText27(body); return cite27(body, plain); };
      const heads27 = (t) => [...t.matchAll(/^\[\[(\d+)\]\] ([^\n]*)/gmu)].map((m) => [m[1], m[2].includes(title27)]);
      const cited27 = (r) => r.out.telemetry.unitsReleased === 1 && r.out.telemetry.unitsHeld === 0 && r.out.telemetry.readerSourceCount === 1 && !r.text.includes('ZZ-NO-ROW');
      const noOrder = await turn(q27, title27);
      const first = await turn(q27, title27, null, BW2, replay, { order: firstOrder });
      // (CC47 B2: in the brief setting the writer is handed twelve rows of these; CC27 C is about the place of the stored fatwa among all of them: that part off here, row CC47-Bj with it on)
      const rows47Off = async (fn) => { const keep = process.env.CC47_B_ROWS; process.env.CC47_B_ROWS = 'off'; try { return await fn(); } finally { if (keep === undefined) delete process.env.CC47_B_ROWS; else process.env.CC47_B_ROWS = keep; } };
      const behind = await rows47Off(() => turn(q27, title27, null, BW2, replay, { order: secondOrder, cite: citeSeen27 }));
      const behindHeads = heads27(seen27.text);
      const fewer47 = await turn(q27, title27, null, BW2, replay, { order: secondOrder, cite: citeSeen27 }); const fewerHeads47 = heads27(seen27.text);
      ok('CC47-Bj B2 ON THE STORE\'S OWN ROWS (the turn of CC27-Cb): the same reply, word for word, from a writer handed fewer rows: at most twelve, each under its own number, the top-marked fatwa still the second of them, and the log counts what was left out',
        fewer47.text === behind.text && fewerHeads47.length === fewer47.out.telemetry.pinnedRows && fewerHeads47.length <= 12 && fewerHeads47.length < behindHeads.length && fewer47.out.telemetry.rowsLeftOut === behindHeads.length - fewerHeads47.length && fewerHeads47[1][1] === true && fewerHeads47.every(([n]) => behindHeads.some(([m]) => m === n)),
        ascii(JSON.stringify([behindHeads.length, fewerHeads47.length, fewer47.out.telemetry.rowsLeftOut])));
      const behindPlain = await turn(q27, title27, null, BW2, replay, { order: secondOrder });
      ok('CC27-Ca a stored fatwa whose row is FIRST in the judge\'s order opens the reply with its block, byte for byte the reply of a judge that gave no order; the word says which of the two it was',
        first.text === noOrder.text && first.text.startsWith(HEAD27) && first.out.telemetry.directFatwa === true && why27(first) === 'shown' && why27(noOrder) === 'shown_no_order' && noOrder.out.telemetry.directFatwa === true,
        ascii(JSON.stringify([first.text.length, noOrder.text.length, why27(first), why27(noOrder)])));
      ok('CC27-Cb the same fatwa with the same top mark, SECOND in the judge\'s order: no block opens the reply -- it opens with the writer\'s answer -- and the fatwa is still a row the writer cites, its page card with the citation',
        !behind.text.includes(HEAD27.slice(3)) && behind.out.telemetry.directFatwa !== true && why27(behind) === 'not_first' && !behind.text.includes('ZZ-NO-ROW')
        && cited27(behind) && behindHeads.length === noOrder.out.telemetry.pinnedRows && behindHeads[1][1] === true && !behindHeads[0][1] && noOrder.text.split('\n').includes(behind.text.split('\n')[0]) && noOrder.text.includes(page27)
        && behind.out.telemetry.pinnedRows === noOrder.out.telemetry.pinnedRows
        && !behindPlain.text.includes(HEAD27.slice(3)) && why27(behindPlain) === 'not_first',
        ascii(JSON.stringify([why27(behind), behind.out.telemetry.directFatwa, cited27(behind), behindHeads.map((h) => h[0] + (h[1] ? '*' : '')).join(','), behind.out.telemetry.pinnedRows, noOrder.out.telemetry.pinnedRows])));
      const other27 = cases[1][1];
      const twoRead = await turn(q27, title27, null, BW2, replay, { understood: [q27, other27], order: firstOrder, cite: cite27 });
      const twoReadNoOrder = await turn(q27, title27, null, BW2, replay, { understood: [q27, other27] });
      const oneRead = await turn(q27, title27, null, BW2, replay, { understood: [q27] });
      ok('CC27-Cc a turn whose reading understood TWO questions for the writer, in a plan the server does not apply: no block opens the reply, with an order or without one, and the fatwa stays a row; a reading of ONE question is opened by its stored fatwa as before',
        !twoRead.text.includes(HEAD27.slice(3)) && twoRead.out.telemetry.directFatwa !== true && why27(twoRead) === 'understood_parts' && twoRead.out.telemetry.understoodParts === 2 && cited27(twoRead)
        && !twoReadNoOrder.text.includes(HEAD27.slice(3)) && why27(twoReadNoOrder) === 'understood_parts'
        && oneRead.text.startsWith(HEAD27) && oneRead.out.telemetry.understoodParts === 1 && why27(oneRead) === 'shown_no_order',
        ascii(JSON.stringify([why27(twoRead), twoRead.out.telemetry.understoodParts, cited27(twoRead), why27(twoReadNoOrder), why27(oneRead)])));
      // the shape of LIVE12 message 5: a book's text first in the judge's order, the fatwa with the top mark second. (An invented row of a
      // book; what the row says is not read by this rule -- its place in the judge's order is.)
      const BOOK27 = { kind: 'lib_book', title: '\u0627\u0644\u0645\u063a\u0646\u064a \u2014 \u062c4 \u2014 \u0635249', url: '', bookTitle: '\u0627\u0644\u0645\u063a\u0646\u064a', author: '\u0627\u0628\u0646 \u0642\u062f\u0627\u0645\u0629', publisher: '\u0627\u0628\u0646 \u0642\u062f\u0627\u0645\u0629', recordId: 'FC-003727:0249', locator: '\u062c4 \u2014 \u0635249',
        text: '\u0648\u062a\u062c\u0628 \u0627\u0644\u0632\u0643\u0627\u0629 \u0641\u064a \u0639\u0631\u0648\u0636 \u0627\u0644\u062a\u062c\u0627\u0631\u0629 \u0625\u0630\u0627 \u0628\u0644\u063a\u062a \u0642\u064a\u0645\u062a\u0647\u0627 \u0646\u0635\u0627\u0628\u0627 \u0648\u062d\u0627\u0644 \u0639\u0644\u064a\u0647\u0627 \u0627\u0644\u062d\u0648\u0644.' };
      const bookSeen = { books: [] };
      const bookFirst = (d, seen) => [...(seen ? seen.books : []), ...top27(d), ...rest27(d).filter((n) => !(seen ? seen.books : []).includes(n))];
      const afterBook = await rows47Off(() => turn(q27, title27, null, BW2, replay, { library: [BOOK27], seen: bookSeen, order: bookFirst, cite: citeSeen27 })); // (CC47 B2: as above)
      const afterBookHeads = heads27(seen27.text);
      const bookSeenTop = { books: [] };
      const fatwaFirst = (d, seen) => [...top27(d), ...(seen ? seen.books : []), ...rest27(d).filter((n) => !(seen ? seen.books : []).includes(n))];
      const beforeBook = await turn(q27, title27, null, BW2, replay, { library: [BOOK27], seen: bookSeenTop, order: fatwaFirst });
      ok('CC27-Cf [the shape of LIVE12 message 5] a book\'s row FIRST in the judge\'s order and the top-marked fatwa second: the reply opens with the writer\'s answer, no block, and the fatwa is a row the writer cites; with the same rows and the fatwa first, its block opens the reply',
        bookSeen.books.length === 1 && afterBook.out.telemetry.libraryHits === 1 && !afterBook.text.includes(HEAD27.slice(3)) && afterBook.out.telemetry.directFatwa !== true && why27(afterBook) === 'not_first'
        && cited27(afterBook) && afterBookHeads.length === noOrder.out.telemetry.pinnedRows + 1 && afterBookHeads[0][1] === false && afterBookHeads[1][1] === true && noOrder.text.split('\n').includes(afterBook.text.split('\n')[0])
        && beforeBook.text.startsWith(HEAD27) && why27(beforeBook) === 'shown' && beforeBook.out.telemetry.libraryHits === 1,
        ascii(JSON.stringify([bookSeen.books, afterBook.out.telemetry.libraryHits, why27(afterBook), cited27(afterBook), afterBookHeads.map((h) => h[0] + (h[1] ? '*' : '')).join(','), why27(beforeBook)])));
      const unmarked = await turn(q27, null);
      const askSrc27 = require('fs').readFileSync(path.join(REPO, 'api/ask.js'), 'utf8');
      const bwSrc27 = require('fs').readFileSync(path.join(REPO, 'lib/before-writing-v2.js'), 'utf8');
      ok('CC27-Cd the word is closed and says why: the judge marked none (no_direct), the title floor refused the one it marked (floor); every word a turn gave is of the list, the list is frozen, and the [bw2] line carries it name for name (CC45 X3: a twelfth word, items_cut, and its seat; CC45 N2: a thirteenth, named_absent, and its seat; CC45 S5: a fourteenth, senior_kept, and its seat; CC55 R4: a fifteenth, one_man, and its seat; CC55 T4: a sixteenth, hadiths, and its seat)',
        why27(unmarked) === 'no_direct' && why27(ctl) === 'floor' && Object.isFrozen(BW2.BW2_BLOCK_WHY) && BW2.BW2_BLOCK_WHY.length === 16 && new Set(BW2.BW2_BLOCK_WHY).size === 16
        && [noOrder, first, behind, behindPlain, twoRead, twoReadNoOrder, oneRead, afterBook, beforeBook, unmarked, ctl].every((r) => BW2.BW2_BLOCK_WHY.includes(why27(r)))
        && /blockWhy: t\.blockWhy/u.test(askSrc27.slice(askSrc27.indexOf("console.log('[bw2]', {"))) && bwSrc27.split('telemetry.blockWhy = ').length === 11,
        ascii(JSON.stringify([why27(unmarked), why27(ctl), bwSrc27.split('telemetry.blockWhy = ').length])));
      ok('CC27-Ce nothing else of the block moved: the gate reads the applied reading\'s parts and the understood ones, the floor is the one of before, and the judge is asked what it was asked',
        bwSrc27.includes("  if (band === 'adult' && !judged.unjudged && !partedTurn && !understoodTurn) {\n") && bwSrc27.includes('  const understoodTurn = understoodParts.length > 1;\n')
        && bwSrc27.includes('      if (rec && recordUsableAsFatwa(rec) && directMatchFloor(question, row.title, rec.question).ok) {\n')
        && bwSrc27.includes("        if (held && judgeOrderGiven && judgeRank.get(held) !== 0) { telemetry.blockWhy = 'not_first'; continue; }\n")
        && require('crypto').createHash('sha256').update(BW2.BW2_JUDGE_SYSTEM).digest('hex').slice(0, 16) === '5ead5cebafe0a005');
      // ---------------------------------------------------------------- CC45 X2, X3 (2026-12-27): THE SHORT BOX'S PAGE MARK AND THE ANSWER OF SEVERAL ITEMS
      // MEASURED before (CC44 D3; the store's own files, CC45-evidence/P0c-X3-ITEM-RUNS-base.txt): the short box kept a page mark that stands as a sentence of
      // its own, and a short answer cut inside a run of lettered or numbered items showed some of the items. The texts below are made of the store record's own
      // words (no word of this file), with the marks and the heads set by code.
      {
        const FF45 = await esm('lib/full-fatwa.js');
        const rec45 = storeRecord(host27, id27);
        const W45 = String(rec45.content.answer).split(/\s+/u).map((w) => w.replace(/[^\u0621-\u064a]/gu, '')).filter((w) => w.length > 1);
        const say45 = (i, n = 18) => Array.from({ length: n }, (_, k) => W45[(i * n + k) % W45.length]).join(' ');
        const LET45 = ['\u0623', '\u0628', '\u062c', '\u062f', '\u0647', '\u0648'];
        const SIX45 = LET45.map((l, i) => l + ' - ' + say45(i) + ' .').join(' ');
        const NUM45 = say45(7, 6) + ' : ' + [1, 2, 3, 4, 5, 6].map((n, i) => n + '- ' + say45(i) + ' .').join(' ');
        const MARK45 = '(19/354)';
        const SHORT45 = say45(0, 30) + ' . ' + MARK45;
        const record45 = (answer) => ({ contentMode: 'written_fatwa', fullTextComplete: true, truncated: false, omittedChars: 0, displayPolicy: 'full', question: String(rec45.content.question), answer });
        const shown45 = (block) => String(block).replace(/<fatwafull[\s\S]*<\/fatwafull>/u, '');
        const D45 = FF45.dropBarePageMarks;
        const plain45 = say45(1) + ' . ' + say45(2) + ' .';
        ok('CC45-Xb A PAGE MARK THAT STANDS AS A SENTENCE OF ITS OWN (the box\'s body): a pair of numbers in round brackets after a sentence\'s end, at the body\'s end or before a line break, goes with the spaces before it; one with a stop of its own before the line\'s end goes with that stop; in the other digits too; a pair after a word, after a quotation mark or a bracket, or with text after it stays -- the page of a book its sentence names; a body with no such mark is the same string',
          D45(say45(0) + ' . ' + MARK45) === say45(0) + ' .' && D45(say45(0) + ' .\n' + MARK45 + '\n') === say45(0) + ' .'
          && D45(say45(0) + ' . ' + MARK45 + ' .\n' + say45(1) + ' .') === say45(0) + ' .\n' + say45(1) + ' .'
          && D45(say45(0) + ' . (\u0661\u0669/\u0663\u0665\u0664)') === say45(0) + ' .' && D45(say45(0) + ' \u061f ' + MARK45) === say45(0) + ' \u061f'
          && [say45(0) + ' ' + MARK45, say45(0) + ' " ' + MARK45 + ' .', say45(0) + ' ) ' + MARK45, say45(0) + ' . ' + MARK45 + ' ' + say45(1), say45(0) + ' . ' + MARK45 + ' : ' + say45(1), say45(0) + ' . ' + MARK45 + ' . ' + say45(1) + ' .', say45(0) + ' . ' + MARK45 + ' \u060c ' + say45(1) + ' .', MARK45 + ' . ' + say45(1) + ' .', say45(0) + ' . (19) .', say45(0) + ' . (19/354/2) .', plain45, '']
            .every((t) => D45(t) === t),
          ascii(JSON.stringify([D45(say45(0) + ' . ' + MARK45).endsWith(' .'), D45(say45(0) + ' ' + MARK45).endsWith(MARK45)])));
        const briefOn45 = FF45.serverOwnedBlock(record45(SHORT45), [], { band: 'adult', brief: true, pageMarks: true });
        const briefOff45 = FF45.serverOwnedBlock(record45(SHORT45), [], { band: 'adult', brief: true });
        const wholeOn45 = FF45.serverOwnedBlock(record45(SHORT45), [], { band: 'adult', brief: false, pageMarks: true });
        ok('CC45-Xb2 the box drops it in its brief branch alone and on the turn\'s word alone: with the word the short box\'s shown text holds no page mark and ends on the answer\'s own stop, and the text behind the full-text button holds the mark, byte for byte the text of before; without the word the short box is the box of before, mark and all; the whole block of the other settings keeps the mark',
          !shown45(briefOn45).includes(MARK45) && shown45(briefOn45).trimEnd().endsWith(' .') && shown45(briefOff45).includes(MARK45) && fullOf(briefOn45).includes(MARK45) && fullOf(briefOn45) === fullOf(briefOff45)
          && shown45(briefOff45).replace(' ' + MARK45, '') === shown45(briefOn45) && wholeOn45.includes(MARK45) && wholeOn45 === FF45.serverOwnedBlock(record45(SHORT45), [], { band: 'adult', brief: false }),
          ascii(JSON.stringify([shown45(briefOn45).includes(MARK45), shown45(briefOff45).includes(MARK45), fullOf(briefOn45).includes(MARK45)])));
        const run45 = (t) => FF45.fatwaItemRun(t);
        const labels45 = (t) => run45(t).map((h) => h.label).join('');
        const inside45 = (answer) => FF45.briefCutInsideItemRun(record45(answer), { pageMarks: true });
        const heads45 = (block) => LET45.filter((l) => shown45(block).includes(l + ' - ')).length;
        const CALLS45 = say45(0, 6) + ' (1) ' + say45(1, 6) + ' (2) ' + say45(2, 6) + ' (3) ' + say45(3, 80) + ' .';
        const NOTES45 = say45(0, 30) + ' .\n__________\n(1) ' + say45(1) + ' .\n(2) ' + say45(2) + ' .\n(3) ' + say45(3, 60) + ' .';
        const LATE45 = Array.from({ length: 8 }, (_, i) => say45(i) + ' .').join(' ') + ' ' + SIX45;
        const TWO45 = LET45.slice(0, 2).map((l, i) => l + ' - ' + say45(i, 12) + ' .').join(' ');
        const LASTLONG45 = LET45.slice(0, 3).map((l, i) => l + ' - ' + say45(i, 12) + ' .').join(' ') + ' ' + Array.from({ length: 8 }, (_, i) => say45(i + 3) + ' .').join(' ');
        ok('CC45-Xc AN ANSWER THAT IS A RUN OF LETTERED OR NUMBERED ITEMS, READ BY STRUCTURE: six lettered heads and six numbered ones after a colon are a run of six; marks that stand after a word (a footnote\'s call, a verse\'s number) are no heads; what stands under a ruled line is not read; a first letter with no second is no run; the short box\'s cut falls INSIDE the run of the six-item answers (the box of before shows some of the items and the cut mark) and not where the answer fits, where the run begins after the cut, or where the cut falls after the run\'s end; a record that is no usable fatwa is never such an answer',
          labels45(SIX45) === LET45.join('') && run45(NUM45).length === 6 && run45(NUM45).map((h) => h.label).join('') === '123456' && run45(SIX45)[0].at === 0 && run45(SIX45).end > run45(SIX45)[5].at
          && run45(CALLS45).length === 0 && run45(NOTES45).length === 0 && run45(plain45).length === 0 && run45(LET45[0] + ' - ' + say45(0) + ' . ' + LET45[2] + ' - ' + say45(1) + ' .').length === 0
          && inside45(SIX45) === true && inside45(NUM45) === true && heads45(FF45.serverOwnedBlock(record45(SIX45), [], { band: 'adult', brief: true })) < 6 && shown45(FF45.serverOwnedBlock(record45(SIX45), [], { band: 'adult', brief: true })).trimEnd().endsWith('\u2026')
          && inside45(TWO45) === false && inside45(LATE45) === false && inside45(LASTLONG45) === false && inside45(CALLS45) === false && inside45(plain45) === false
          && FF45.briefCutInsideItemRun({ ...record45(SIX45), truncated: true }) === false && FF45.briefCutInsideItemRun(null) === false,
          ascii(JSON.stringify([labels45(SIX45).length, run45(NUM45).length, run45(CALLS45).length, run45(NOTES45).length, inside45(SIX45), inside45(NUM45), inside45(TWO45), inside45(LATE45), inside45(LASTLONG45), SIX45.length])));
        // through the turn: the store answers with the record of rows CC27-C, its answer replaced by the text named
        const swap45 = (answer) => async (u) => { const r = await replay(u); if (!r.ok) return r; let j = null; try { j = JSON.parse(await r.text()); } catch { return r; } let hit = 0;
          const walk = (o) => { if (!o || typeof o !== 'object') return; if (String(o.id) === String(id27) && o.content && typeof o.content.answer === 'string' && String(o.source && o.source.url || '').includes(host27)) { o.content.answer = answer; hit += 1; } for (const v of Object.values(o)) walk(v); };
          walk(j); if (!hit) return r; const body = JSON.stringify(j); return { ...r, text: async () => body, json: async () => JSON.parse(body) }; };
        const xOff45 = async (fn) => { const keep = process.env.CC45_X_BOX; process.env.CC45_X_BOX = 'off'; try { return await fn(); } finally { if (keep === undefined) delete process.env.CC45_X_BOX; else process.env.CC45_X_BOX = keep; } };
        const itemsOn = await turn(q27, title27, null, BW2, swap45(SIX45), { cite: cite27 });
        const itemsOff = await xOff45(() => turn(q27, title27, null, BW2, swap45(SIX45), { cite: cite27 }));
        const itemsTwo = await turn(q27, title27, null, BW2, swap45(SIX45), { cite: cite27, understood: ['ONE', 'TWO'] });
        ok('CC45-Xd THE SHORT BOX DOES NOT OPEN WHERE ITS CUT WOULD FALL INSIDE A RUN OF ITEMS (the turn): the stored fatwa the judge marked, its answer six lettered items longer than the box -- no box opens the reply, the word says items_cut, and the fatwa is still a row the writer cites; with the row CC45_X_BOX off the box opens as before with some of the items and the cut mark; a turn of two understood questions is the turn of before (its own word)',
          !itemsOn.text.includes(HEAD27.slice(3)) && itemsOn.out.telemetry.directFatwa !== true && why27(itemsOn) === 'items_cut' && cited27(itemsOn)
          && itemsOff.text.startsWith(HEAD27) && itemsOff.out.telemetry.directFatwa === true && why27(itemsOff) === 'shown_no_order' && heads45(itemsOff.text) > 0 && heads45(itemsOff.text) < 6
          && why27(itemsTwo) === 'understood_parts',
          ascii(JSON.stringify([why27(itemsOn), itemsOn.out.telemetry.directFatwa, cited27(itemsOn), why27(itemsOff), heads45(itemsOff.text), why27(itemsTwo)])));
        const markOn = await turn(q27, title27, null, BW2, swap45(SHORT45));
        const markOff = await xOff45(() => turn(q27, title27, null, BW2, swap45(SHORT45)));
        ok('CC45-Xe THE SHORT BOX DROPS THE PAGE MARK (the turn): the stored fatwa\'s answer ends on a page mark after its last stop -- the box opens, its shown text holds no mark, the text behind the full-text button holds it; with the row CC45_X_BOX off the reply is the reply of before, the mark in the box, and the two replies differ by the mark alone',
          markOn.text.startsWith(HEAD27) && markOn.out.telemetry.directFatwa === true && !shown45(markOn.text).includes(MARK45) && fullOf(markOn.text).includes(MARK45)
          && markOff.text.startsWith(HEAD27) && shown45(markOff.text).includes(MARK45) && markOff.text.replace(' ' + MARK45, '') === markOn.text,
          ascii(JSON.stringify([markOn.text.startsWith(HEAD27), shown45(markOn.text).includes(MARK45), shown45(markOff.text).includes(MARK45), markOff.text.replace(' ' + MARK45, '') === markOn.text])));
      }
    }
    // ---------------------------------------------------------------- CC27 B1 (2026-12-20): THE TABLE THE READER DID NOT SEE -- A MEASURE AND TWO COUNTS
    // MEASURED (LIVE12 message 1): the reader asked for a table and the page showed none. The fact from the live page (what the page
    // held where the table should have been) had not reached this order when part B1 was built, so NO CURE IS MADE HERE: the release sends
    // what it sent before, byte for byte. What is new is two counts on the [bw2] line -- tablesSent, the tables the page draws from what
    // the turn sent; tablesBoxed, the tables that stand inside a box the page draws as raw lines (a code fence, a board tag) -- counted by
    // the page's own test (lib/before-writing-v2.js bw2TablesOf; app.jsx ezMdBlocks and parseRichMessage, read here and never changed).
    {
      const fsB1 = require('fs');
      const vmB1 = require('vm');
      const ReactB1 = require('react');
      const jsxB1 = fsB1.readFileSync(path.join(REPO, 'app.jsx'), 'utf8');
      // the client's own block pass, lifted as guards/c1-prose-direction-guard.cjs lifts it
      const fromB1 = jsxB1.indexOf('const EZ_MD_INLINE = [');
      const toB1 = jsxB1.indexOf('// The component the bubble renders.', fromB1);
      const passB1 = vmB1.runInNewContext(jsxB1.slice(fromB1, toB1) + '\nezMdBlocks', { React: ReactB1, s: {} });
      const isTableB1 = (el) => ReactB1.isValidElement(el) && el.type === 'div' && ReactB1.Children.toArray(el.props.children).some((kid) => ReactB1.isValidElement(kid) && kid.type === 'table');
      const isRawB1 = (el) => ReactB1.isValidElement(el) && el.type === 'pre';
      // the client's own patterns, read out of app.jsx
      const literalB1 = (name) => { const m = new RegExp('^const ' + name + ' = (/.*/[a-z]*);$', 'mu').exec(jsxB1); return m ? vmB1.runInNewContext(m[1]) : null; };
      const sameB1 = (mine, name) => { const theirs = literalB1(name); return !!theirs && theirs.source === mine.source && theirs.flags === mine.flags; };
      const namesAt = jsxB1.indexOf('const KNOWN_TAG_NAMES = Object.freeze([');
      const namesB1 = vmB1.runInNewContext(jsxB1.slice(jsxB1.indexOf('[', namesAt), jsxB1.indexOf(']);', namesAt) + 1));
      const tagLine = jsxB1.split('\n').find((line) => line.includes('const tagPattern = new RegExp(`'));
      const tagB1 = tagLine ? vmB1.runInNewContext('const KNOWN_TAGS = ' + JSON.stringify(namesB1.join('|')) + ';\n' + tagLine + '\ntagPattern') : null;
      ok('CC27-B1a the test is the page\'s own, letter for letter: the seven patterns of the block pass and the pattern that cuts a reply at its card tags are read out of app.jsx and are the ones the count uses',
        sameB1(BW2.BW2_MD_HR, 'EZ_MD_HR') && sameB1(BW2.BW2_MD_HEAD, 'EZ_MD_HEAD') && sameB1(BW2.BW2_MD_UL, 'EZ_MD_UL') && sameB1(BW2.BW2_MD_OL, 'EZ_MD_OL')
        && sameB1(BW2.BW2_MD_QUOTE, 'EZ_MD_QUOTE') && sameB1(BW2.BW2_MD_FENCE, 'EZ_MD_FENCE') && sameB1(BW2.BW2_MD_TABLE_SEP, 'EZ_MD_TABLE_SEP')
        && JSON.stringify(namesB1) === JSON.stringify(BW2.BW2_PAGE_TAG_NAMES) && !!tagB1 && tagB1.source === BW2.BW2_PAGE_TAG.source && tagB1.flags === BW2.BW2_PAGE_TAG.flags,
        ascii(JSON.stringify([namesB1.length, tagB1 && tagB1.source === BW2.BW2_PAGE_TAG.source])));
      // what the page draws from a reply: the reply cut at its tags by the client's own pattern, the block pass on every run of text
      const pageB1 = (reply) => {
        let tables = 0; let raw = 0; let boards = 0; let at = 0;
        const run = (piece) => { for (const el of passB1(piece)) { if (isTableB1(el)) tables += 1; if (isRawB1(el)) raw += 1; } };
        const tag = new RegExp(tagB1.source, 'g');
        for (let m = tag.exec(reply); m; m = tag.exec(reply)) { run(reply.slice(at, m.index)); if ((m[1] || m[3]) === 'board') boards += 1; at = m.index + m[0].length; }
        run(reply.slice(at));
        return { tables, raw, boards };
      };
      const T2 = ['| المسألة | الحكم باختصار |', '|---|---|', '| حكم الصلاة | سنة مؤكدة |', '| عدد ركعاتها | أقلها ركعتان |'].join('\n');
      const CARD = '<source site="example.org" url="https://example.org/1">فتوى</source>';
      const stated = [
        ['a bare table', 'تمهيد.\n\n' + T2 + '\n\nخاتمة.', 1, 0],
        ['a table right under a line of prose', 'تمهيد:\n' + T2, 1, 0],
        ['two tables', T2 + '\n\n' + T2, 2, 0],
        ['a table inside a code fence', '```\n' + T2 + '\n```', 0, 1],
        ['a table inside a fence that names a language', '```markdown\n' + T2 + '\n```\n\nخاتمة.', 0, 1],
        ['a table inside a board tag', '<board>\n' + T2 + '\n</board>', 0, 1],
        ['a fence that holds code', '```js\nconst a = 1;\n```', 0, 0],
        ['a board that holds a sum', '<board>\n12 + 30 = 42\n</board>', 0, 0],
        ['a header with no rule row', '| المسألة | الحكم |\n| حكم الصلاة | سنة |', 0, 0],
        ['a rule row of another number of columns', '| المسألة | الحكم |\n|---|\n| حكم الصلاة |', 0, 0],
        ['a card between the header and its rule row', '| المسألة | الحكم |\n' + CARD + '\n|---|---|\n| حكم الصلاة | سنة |', 0, 0],
        ['a card after the table', T2 + '\n\n' + CARD + '\n\nخاتمة.', 1, 0],
        ['a table whose rule row has not come yet', '| المسألة | الحكم |\n|--', 0, 0],
        ['a table under a list', '- بند أول\n- بند ثان\n' + T2, 1, 0],
        ['a bare table and a fenced one', T2 + '\n\n```\n' + T2 + '\n```', 1, 1],
        ['no table at all', 'جواب من سطرين.\n\nوسطر ثان.', 0, 0],
      ];
      const countsB1 = stated.map(([name, reply, sent, boxed]) => { const mine = BW2.bw2TablesOf(reply); const page = pageB1(reply); return { name, mine, page, good: mine.sent === sent && mine.boxed === boxed && page.tables === mine.sent }; });
      ok('CC27-B1b on ' + stated.length + ' stated replies the count of tables sent is the number of tables the page\'s own pass draws, and a table inside a code fence or a board tag is counted as boxed and drawn as raw lines, not as a table',
        countsB1.every((c) => c.good) && pageB1('```\n' + T2 + '\n```').raw === 1 && pageB1('<board>\n' + T2 + '\n</board>').boards === 1,
        ascii(JSON.stringify(countsB1.filter((c) => !c.good).map((c) => [c.name, c.mine, c.page]))));
      // in a turn: the stored fatwa's block first, then the writer's table -- bare, in a code fence, in a board tag
      const [, qB1, titleB1] = cases[0];
      const bodyTextB1 = (body) => { const last = body.messages.at(-1); return (Array.isArray(last.content) ? last.content : [{ text: last.content }]).map((c) => c.text).join('\n'); };
      const rowB1 = (body) => { const m = new RegExp('^\\[\\[(\\d+)\\]\\] [^\\n]*' + titleB1.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'mu').exec(bodyTextB1(body)); return m ? m[1] : '1'; };
      const tableB1 = (n) => ['| المسألة | الحكم باختصار |', '|---|---|', '| حكم المسألة | كما في الفتوى [[' + n + ']] |', '| دليلها | ما ذكره المفتي [[' + n + ']] |'].join('\n');
      const proseB1 = (n) => 'وهذا ما قرره المفتي في جوابه [[' + n + ']].';
      const writes = {
        bare: (body) => { const n = rowB1(body); return tableB1(n) + '\n\n' + proseB1(n); },
        fence: (body) => { const n = rowB1(body); return '```\n' + tableB1(n) + '\n```\n\n' + proseB1(n); },
        board: (body) => { const n = rowB1(body); return '<board>\n' + tableB1(n) + '\n</board>\n\n' + proseB1(n); },
        none: (body) => proseB1(rowB1(body)),
        sum: (body) => proseB1(rowB1(body)) + '\n\n<board>\n12 + 30 = 42\n</board>', // (CC28 T3: a board that holds anything but a table)
      };
      const turnsB1 = {};
      for (const [name, cite] of Object.entries(writes)) turnsB1[name] = await turn(qB1, titleB1, null, BW2, replay, { cite });
      const telB1 = (name) => turnsB1[name].out.telemetry;
      const drawnB1 = (name) => pageB1(turnsB1[name].text);
      // CC28 T3 (2026-12-20): THESE THREE ROWS ARE MOVED, AND WHY. They held that no cure was made: a table in a board tag went out in its box, and
      // tablesBoxed counted the boxes still in what was sent. The cure is made now (lib/before-writing-v2.js bw2BoardTable; lib/bw2-units.js
      // createUnitCutter): such a board goes out as the table itself, and tablesBoxed counts what the WRITER sent boxed, whatever the release sent.
      ok('CC27-B1c [moved by CC28 T3] in a turn the two counts say what the page draws and what the writer boxed: a bare table is sent and drawn (1, 0); A TABLE THE WRITER PUT IN A BOARD TAG GOES OUT AS THE TABLE ITSELF -- the same reader\'s text as the bare table\'s, one table drawn and no board box, counted as one sent and one the writer had boxed (1, 1), where before CC28 the tag went out and the page drew raw lines (0, 1); a turn with no table counts none; and the stored fatwa\'s block still opens each reply',
        telB1('bare').tablesSent === 1 && telB1('bare').tablesBoxed === 0 && drawnB1('bare').tables === 1
        && telB1('board').tablesSent === 1 && telB1('board').tablesBoxed === 1 && drawnB1('board').tables === 1 && drawnB1('board').boards === 0 && !turnsB1.board.text.includes('board>') && turnsB1.board.text === turnsB1.bare.text
        && telB1('none').tablesSent === 0 && telB1('none').tablesBoxed === 0 && drawnB1('none').tables === 0
        && Object.keys(turnsB1).every((name) => telB1(name).directFatwa === true && telB1(name).tablesSent === drawnB1(name).tables),
        ascii(JSON.stringify(Object.keys(turnsB1).map((name) => [name, telB1(name).tablesSent, telB1(name).tablesBoxed, drawnB1(name), telB1(name).directFatwa]))));
      ok('CC27-B1d [moved by CC28 T3] a table the writer put inside a code fence: the tables sent are the tables the page draws (the release holds the two fence lines back, so one), and tablesBoxed says the writer had boxed it (one), whatever the release sent of the fence',
        telB1('fence').tablesSent === drawnB1('fence').tables && telB1('fence').tablesSent === 1 && telB1('fence').tablesBoxed === 1 && drawnB1('fence').raw === 0,
        ascii(JSON.stringify([telB1('fence').tablesSent, telB1('fence').tablesBoxed, drawnB1('fence')])));
      const bwSrcB1 = fsB1.readFileSync(path.join(REPO, 'lib/before-writing-v2.js'), 'utf8');
      const askSrcB1 = fsB1.readFileSync(path.join(REPO, 'api/ask.js'), 'utf8');
      ok('CC27-B1e [moved by CC28 T3] the two counts are counts: the counter is called at the turn\'s one exit on what was sent and once on what the writer wrote, and its results go to the two fields only; the [bw2] line carries both; and the one cure is the board that holds a table -- A BOARD THAT HOLDS ANYTHING ELSE IS IN THE REPLY AS WRITTEN (a sum: the tag whole, the page draws its box, and it is counted in neither field)',
        bwSrcB1.split('bw2TablesOf(').length === 4 && bwSrcB1.includes("    { const tables = bw2TablesOf(String(wire.sent || '')); telemetry.tablesSent = tables.sent; telemetry.tablesBoxed = writerBoxed === null ? tables.boxed : writerBoxed; }")
        && bwSrcB1.includes("  writerBoxed = bw2TablesOf(String(releaser.written || '')).boxed; // CC28 T3\n")
        && /tablesSent: t\.tablesSent, tablesBoxed: t\.tablesBoxed/u.test(askSrcB1.slice(askSrcB1.indexOf("console.log('[bw2]', {")))
        && turnsB1.sum.text.includes('<board>\n12 + 30 = 42\n</board>') && telB1('sum').tablesSent === 0 && telB1('sum').tablesBoxed === 0 && drawnB1('sum').boards === 1 && drawnB1('sum').tables === 0
        && Number.isInteger(telB1('none').tablesSent) && Number.isInteger(telB1('none').tablesBoxed),
        ascii(JSON.stringify([bwSrcB1.split('bw2TablesOf(').length, turnsB1.sum.text.includes('<board>'), telB1('sum').tablesSent, telB1('sum').tablesBoxed])));
    }
    // FIX 48 item 6: a grade question that quotes a text and is ALSO answered by a stored fatwa: the head is the first line, the stored fatwa opens right under it, once each.
    {
      const HEADW = 'THE-HEAD-OF-THE-ASKED-TEXT.';
      const Qg = WQ.w1.question + ' وهل يصح حديث «زكاة الأقمشة واجبة»؟';
      const rg = await turn(Qg, 'حكم إخراج الزكاة من الأقمشة', async () => ({ head: HEADW, callFailures: [] }));
      ok('FIX48-6i a stored fatwa opens the answer under the head of a grade question: the head first, once, then «نص الفتوى» letter for letter',
        rg.out.telemetry.directFatwa === true && rg.text.startsWith(HEADW + '\n\n## نص الفتوى') && rg.text.split(HEADW).length === 2 && (rg.text.match(/نص الفتوى/gu) || []).length === 1, ascii(rg.text.slice(0, 90)));
    }
    const one = await turn(WQ.w1.question, null);
    ok('W3b control 2: the judge marks no direct match -> no block, the answer is the writer\'s as before', !one.text.includes('نص الفتوى') && one.text.includes('تبيّن الفتوى'));
    // (ORDER BRAIN-B-R3 item 5, defect 7) A TURN OF PARTS IS NOT OPENED BY ONE STORED FATWA: with a reading whose card part the
    // server serves beside the written ruling part, the same judge mark 2 and the same stored record give no block between the
    // card and the written part; the fatwa is kept evidence the writer answers from. The same question with no
    // reading is still opened by the block (row W3b owner above). The card part's sentence is invented.
    {
      const QR = WQ.w1.question; const HOWTO = 'كيف أتوضأ الوضوء الكامل خطوة بخطوة؟';
      const FULLQ = HOWTO + ' ' + QR;
      const partedReading = { question: FULLQ, retrieval: QR, own: FULLQ, reader: FULLQ, compound: true, chapter: '', chapterNamed: false, collection: false, c: {},
        parts: [{ text: HOWTO, title: 'صفة الوضوء', kind: 'manner', needs: [], source: [], served: 'worship', act: 'wudu' },
          { text: QR, title: 'إخراج الزكاة من الأقمشة', kind: 'ruling', needs: [], source: [], served: '', act: '' }] };
      const t5 = target();
      const facade5 = SSE.createFinalizedSseResponse(t5, { finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [] }) });
      const out5 = await BW2.runBw2Turn({
        question: FULLQ, messages: [{ role: 'user', content: FULLQ }], wire: BW2.createBw2Wire(facade5), band: 'adult', reading: partedReading,
        cards: { buildSourceTag: ASKM.buildSourceTag, buildBookTag: ASKM.buildBookTag, encyclopediaCards: false, max: 3 },
        deps: {
          runTool: (name, input, ctx) => (name === 'search_fatawa' ? TOOLS.runTool(name, input, { ...ctx, fetchImpl: replay }) : Promise.resolve({ text: '', added: [], calls: 0 })),
          searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, warmEncyclopedia: () => true,
          ask: async ({ user }) => { const d = {}; for (const m of user.matchAll(/^\[(\d+)\] fatwa: (.*)$/gmu)) d[m[1]] = m[2].trim() === 'حكم إخراج الزكاة من الأقمشة' ? 2 : 1; return JSON.stringify({ d }); },
          callWriter: async ({ onText, body }) => { onText('### إخراج الزكاة من الأقمشة\n\nتبيّن الفتوى الحكم [[1]].'); return { stop_reason: 'end_turn', usage: {}, body }; },
        },
      });
      const text5 = textOf(t5);
      ok('W3b parts [round 3 item 5, defect 7] a turn with a served card beside its written part is not opened by the stored fatwa: no «نص الفتوى», no «الجواب (مختصرًا):», no «النص الكامل»; the card first, then the part\'s heading and the writer\'s text citing the fatwa, with its page card',
        text5.startsWith('<worship id="wudu"></worship>') && !text5.includes('نص الفتوى') && !text5.includes('الجواب (مختصرًا)') && !text5.includes('النص الكامل')
        && out5.telemetry.directFatwa !== true && text5.indexOf('### إخراج الزكاة من الأقمشة') > 0 && text5.indexOf('تبيّن الفتوى') > text5.indexOf('### ')
        && out5.telemetry.fatwaHits > 0 && out5.telemetry.judgeKept > 0 && out5.telemetry.unitsReleased > 0,
        ascii(JSON.stringify({ head: text5.slice(0, 60), direct: out5.telemetry.directFatwa, sources: (text5.match(/<source\b/gu) || []).length, urls: (text5.match(/https:\/\/[^\s"<>]+/gu) || []).map((u) => u.slice(0, 40)), marks: (text5.match(/\[\[\d+\]\]/gu) || []).length, len: text5.length, held: out5.telemetry.unitsHeld, rel: out5.telemetry.unitsReleased, kept: out5.telemetry.judgeKept, fatwaHits: out5.telemetry.fatwaHits })));
    }
    // ORDER 51 item 3 (the owner's decision 3): A READER WHO NAMES AN ISSUER IS NOT ANSWERED WITH ANOTHER'S STORED FATWA. MEASURED (the 3 Oct preview, answer 10, «ما فتوى اللجنة الدائمة في الاحتفال بالمولد النبوي؟»): the
    // answer opened with the stored fatwa «المفتي: سليمان الماجد»; none of the 19 stores (74,769 fatwas) is the committee's (17 mention it, none on the mawlid). The stored fatwa that opens the answer is the named issuer's, or
    // none opens it and the writer answers from the rows. The issuer is named when lib/bw2-scholar.js resolves the name to books or a fatwa publisher this turn gathered is named; the publisher is named by his last name-word.
    {
      const BASE51 = WQ.w1.question.replace(/[؟?]\s*$/u, '');
      const TITLE51 = 'حكم إخراج الزكاة من الأقمشة';
      const shown = (r) => r.text.includes('نص الفتوى') && r.out.telemetry.directFatwa === true;
      const reached51 = [];
      const recorder51 = async (u) => { const r = await replay(u); if (r.ok) reached51.push(String(u)); return r; };
      const sameStore51 = async (u) => { const r = await replay(u); return r.ok || !reached51.length ? r : replay(reached51[0]); };
      const plain51 = await turn(BASE51 + '؟', TITLE51, null, BW2, recorder51);
      ok('ORDER51-3 control: the question that names nobody opens with the stored fatwa, as before', shown(plain51), ascii(plain51.text.slice(0, 80)));
      const baz51 = await turn(BASE51 + ' عند ابن باز؟', TITLE51, null, BW2, sameStore51);
      ok('ORDER51-3 control: the question that names the stored fatwa\'s own mufti (ابن باز) still opens with it', shown(baz51) && baz51.text.includes('ابن باز'), ascii(baz51.text.slice(0, 80)));
      const committee51 = await turn(BASE51 + ' عند اللجنة الدائمة؟', TITLE51, null, BW2, sameStore51);
      ok('ORDER51-3 a question that names the committee is NOT opened with another mufti\'s fatwa: no «نص الفتوى», no «المفتي:», the writer\'s explanation only',
        !committee51.text.includes('نص الفتوى') && !committee51.text.includes('المفتي') && committee51.out.telemetry.directFatwa !== true && committee51.text.includes('تبيّن الفتوى'), ascii(committee51.text.slice(0, 80)));
      const othaymin51 = await turn(BASE51 + ' عند ابن عثيمين؟', TITLE51, null, BW2, sameStore51);
      ok('ORDER51-3 ...nor a question that names another scholar (ابن عثيمين) with a fatwa of ابن باز', !othaymin51.text.includes('نص الفتوى') && othaymin51.out.telemetry.directFatwa !== true, ascii(othaymin51.text.slice(0, 80)));
      const SCH51 = await esm('lib/bw2-scholar.js');
      ok('ORDER51-3 namesPublisher: the publisher\'s last name-word among the question\'s words, bare of «ال», after «ابن / بن» and the titles',
        SCH51.namesPublisher('ما رأي الشيخ ابن باز في كذا؟', 'ابن باز') === true && SCH51.namesPublisher('هل يرى ابن عثيمين جواز كذا؟', 'محمد بن صالح العثيمين') === true
        && SCH51.namesPublisher('ما رأي الماجد؟', 'سليمان الماجد') === true && SCH51.namesPublisher('ما فتوى اللجنة الدائمة في المولد؟', 'سليمان الماجد') === false
        && SCH51.namesPublisher('ما رأي الشيخ عبد الرحمن بن ناصر السعدي في كذا؟', 'عبدالرحمن البراك') === false && SCH51.namesPublisher('ما رأي ابن باز؟', '') === false);
      const gen51 = await SCH51.scholarBooksOf('ما القول الراجح في إخراج الزكاة من الأقمشة؟');
      ok('ORDER51-3 a generic «ما القول الراجح» names no issuer (no catalogue books resolve), so it never withholds a stored fatwa', gen51 === null, JSON.stringify(gen51));
      const tmp51 = path.join(REPO, 'lib', '.mut-order51-3.mjs');
      try {
        const src51 = require('fs').readFileSync(path.join(REPO, 'lib/before-writing-v2.js'), 'utf8').split('\r\n').join('\n');
        const seam51 = "      if (issuerNamed && !namesPublisher(question, row && row.publisher)) continue;\n";
        ok('ORDER51-3 MUTANT applied (the seam found once)', src51.split(seam51).length === 2);
        require('fs').writeFileSync(tmp51, src51.split(seam51).join(''));
        const M51 = await import(pathToFileURL(tmp51).href + '?m=order51-3');
        const mu51 = await turn(BASE51 + ' عند اللجنة الدائمة؟', TITLE51, null, M51, sameStore51);
        ok('ORDER51-3 MUTANT KILLED: without the seam the committee question opens with the other mufti\'s fatwa again', mu51.text.includes('نص الفتوى'), ascii(mu51.text.slice(0, 80)));
      } finally { try { require('fs').rmSync(tmp51, { force: true }); } catch { /* nothing to clean */ } }
    }
    ok('W3b judge: the system asks for 2 only for a fatwa whose own question or title asks the reader\'s question', /\b2\b/.test(BW2.BW2_JUDGE_SYSTEM) && /own question or title/i.test(BW2.BW2_JUDGE_SYSTEM));
    // (ORDER BRAIN-B-R3 item 7) the judge is told, in words with no example message: name the case asked, and a text on another
    // condition or kind of the same act is a neighbouring case (0). Its effect is the capture's (class J).
    {
      const jl = BW2.BW2_JUDGE_SYSTEM.split('\n');
      const caseLine = jl.find((l) => l.startsWith('Decide the case the reader asks')) || '';
      ok('W3b judge R3-7 [round 3 item 7] the judge decides the case asked and drops a neighbouring case; no example message',
        /neighbouring case: write 0/u.test(caseLine) && !/[؀-ۿ«»]/u.test(caseLine) && jl.indexOf(caseLine) > 0 && jl.indexOf(caseLine) < jl.findIndex((l) => l.startsWith('Decide EVERY candidate')),
        [caseLine.length]);
      // (ORDER BRAIN-B-R3 part D, the correction after capture 1) the case is decided with nothing written (the judge failed once in
      // ten when told to "name it to yourself"), and a rule of a wider class that covers the case is the case's text, kept (D1: both
      // rows of the asked school's own book dropped); the line asks for no output other than the JSON
      ok('W3b judge R3-7c [round 3 part D] the case is decided without writing it (the output is the JSON alone), and a rule that covers the case is kept; the old "name to yourself" wording is gone',
        /without writing it anywhere \(your output is the JSON alone\)/u.test(caseLine) && /a rule that covers it\) is about the case: keep it/u.test(caseLine)
        && !jl.some((l) => /name to yourself/u.test(l)), [caseLine.length]);
      // (ORDER BRAIN-B-R3 item 6) for a ruling asked, a text that STATES the ruling is kept, and neither a text that only praises the
      // act nor an empty passage takes its place. Its effect is the capture's (class J).
      const rulingLine = jl.find((l) => l.startsWith('When the reader asks a ruling, a candidate')) || '';
      ok('W3b judge R3-6 [round 3 item 6] a candidate that states the asked ruling is kept and is not replaced by a text of merit or an empty one; no example message',
        /STATES that ruling/u.test(rulingLine) && /empty, never take its place/u.test(rulingLine) && !/[؀-ۿ«»]/u.test(rulingLine)
        && jl.indexOf(rulingLine) > 0 && jl.indexOf(rulingLine) < jl.findIndex((l) => l.startsWith('Decide EVERY candidate')), [rulingLine.length]);
    }
  }

  // ---------------------------------------------------------------- W5 (WASL) «افتح في المكتبة» under every book card
  // A before-writing turn at the brief depth (BW2 asks the library at every depth): its book cards go through api/ask.js
  // buildBookTag, so a page-citable FC-###### row's tag carries book, vol and page and the client's own ezikLibraryHref
  // (cut out of app.jsx, evaluated as it is written) opens that page; a row that is not page-citable opens the book.
  {
    const fsx = require('fs');
    const WQ = require('./fixtures-speed-wasl.json');
    const TOOLS = await esm('lib/free-brain/tools.js');
    const SSE = await esm('lib/finalized-sse-writer.js');
    const ASKM = await esm('api/ask.js');
    const hrefSrc = (/\nfunction ezikLibraryHref\(bookId, vol, page\) \{[\s\S]*?\n\}\n/.exec(fsx.readFileSync(path.join(REPO, 'app.jsx'), 'utf8')) || [''])[0];
    const ezikLibraryHref = !hrefSrc ? () => '' : new Function(hrefSrc + '\nreturn ezikLibraryHref;')();
    const libFetch = async (u, init) => ({ ok: true, status: 200, url: String(u), redirected: false, headers: { get: (h) => (String(h).toLowerCase() === 'content-type' ? 'application/json' : null) },
      text: async () => JSON.stringify(WQ.w1.search), json: async () => WQ.w1.search });
    const t = { writes: [], ended: 0, headers: {}, statusCode: 200, status(c) { this.statusCode = c; return this; }, setHeader(k, v) { this.headers[k] = v; }, write(c) { this.writes.push(String(c)); return true; }, end() { this.ended += 1; }, flushHeaders() {} };
    const facade = SSE.createFinalizedSseResponse(t, { finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [] }) });
    let listing = '';
    await BW2.runBw2Turn({
      question: WQ.w1.question, messages: [{ role: 'user', content: WQ.w1.question }], wire: BW2.createBw2Wire(facade), band: 'adult',
      libFlagValue: 'on', libToken: 'tk-wasl-1',
      cards: { buildSourceTag: ASKM.buildSourceTag, buildBookTag: ASKM.buildBookTag, encyclopediaCards: false, max: 3 },
      deps: {
        runTool: (name, input, ctx) => (name === 'search_library' && !(ctx.bookIds && ctx.bookIds.length) ? TOOLS.runTool(name, input, { ...ctx, fetchImpl: libFetch }) : Promise.resolve({ text: '', added: [], calls: 0 })),
        searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, warmEncyclopedia: () => true,
        ask: async ({ user }) => { listing = user; const d = {}; for (const m of user.matchAll(/^\[(\d+)\] /gmu)) d[m[1]] = 1; return JSON.stringify({ d }); },
        callWriter: async ({ onText }) => { onText('تجوز القيمة في الزكاة للحاجة [[1]].\nوكانت السيارات معدة للبيع فتجب فيها الزكاة [[2]].'); return { stop_reason: 'end_turn', usage: {} }; }, // ITEM A-3 (b) (brain35, 2026-11-06): a card is bound to the sentence its row supports, so this fixture's second sentence now carries the second row's own words («كانت السيارات معدة للبيع»); with the old invented sentence the card was owed and never shown, and this row's card SHAPE -- the guard's own subject -- could not be read at all.
      },
    });
    const text = t.writes.join('').split('\n\n').filter((l) => l.startsWith('data: ')).map((l) => { try { return JSON.parse(l.slice(6)); } catch { return null; } })
      .filter((f) => f && f.type === 'content_block_delta').map((f) => f.delta.text).join('');
    const tags = [...text.matchAll(/<book\b([^>]*)>([^<]*)<\/book>/g)].map((m) => ({ attrs: m[1].replace(/matn="[^"]*"/, ''), title: m[2] }));
    const attr = (a, n) => ((new RegExp('\\b' + n + '="([^"]*)"')).exec(a) || [])[1] || '';
    const cited = tags.find((x) => attr(x.attrs, 'book') === 'FC-004528');
    const plain = tags.find((x) => attr(x.attrs, 'book') === 'FC-003906');
    ok('W5a a BW2 book card at the brief depth for a page-citable FC row: book, vol and page in its tag, and the client href opens that page',
      !!cited && attr(cited.attrs, 'vol') === '14' && attr(cited.attrs, 'page') === '253'
      && ezikLibraryHref(attr(cited.attrs, 'book'), attr(cited.attrs, 'vol'), attr(cited.attrs, 'page')) === '/library.html?book=FC-004528&vol=14&page=253',
      ascii(JSON.stringify({ tags: tags.map((x) => x.attrs), listing: listing.slice(0, 80) })));
    ok('W5b ...and a row that is not page-citable: its card carries the book only, and the href opens the book',
      !!plain && !attr(plain.attrs, 'page') && !attr(plain.attrs, 'vol') && ezikLibraryHref(attr(plain.attrs, 'book'), '', '') === '/library.html?book=FC-003906',
      ascii(JSON.stringify(tags.map((x) => x.attrs))));
  }

  // ---------------------------------------------------------------- W6 (WASL) the madhhab books asked in their own words
  // Each madhhab member also asks its book with the issue's fiqh term as W3 a) derives it (the value forms, «إخراج القيمة
  // في …»), beside the issue query it asks today, at most two more rows per book. MEASURED in process on the local index
  // (fixture: the service's own /search answers for the owner's question): the issue query brought no row stating the
  // Maliki or Shafi'i view; «اخراج القيمه في الزكاه» brings al-Dasuqi 1:499 and al-Majmu' 5:428-429 («اتفقت نصوص الشافعي
  // … أنه لا يجوز إخراج القيمة في الزكاة»). The holder's school test is not touched (item E(14)).
  {
    const MX = require('./fixtures-speed-wasl-madhhab.json');
    const WQ = require('./fixtures-speed-wasl.json');
    const TOOLS = await esm('lib/free-brain/tools.js');
    const asked = [];
    const empty = { hits: [], refused: false };
    const fetchImpl = async (u, init) => {
      const b = JSON.parse(init.body);
      const key = ((b.filters && b.filters.book_ids) || [''])[0] + '|' + b.q;
      asked.push(key);
      const body = MX[key] || empty;
      return { ok: true, status: 200, url: String(u), redirected: false, headers: { get: (h) => (String(h).toLowerCase() === 'content-type' ? 'application/json' : null) },
        text: async () => JSON.stringify(body), json: async () => body };
    };
    const g = await BW2.gatherBw2({
      question: WQ.w1.question, libFlagValue: 'on', libToken: 'tk-wasl-1', budgetMs: 5000,
      deps: { runTool: (n, i, c) => (n === 'search_library' ? TOOLS.runTool(n, i, { ...c, fetchImpl }) : Promise.resolve({ text: '', added: [], calls: 0 })),
        searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, scholarBooksOf: () => null },
    });
    const TERM = 'اخراج القيمه في الزكاه';
    const lq = BW2.libraryQuery(WQ.w1.question);
    const books = BW2.MADHHAB_BOOKS_PRIMARY.map((m) => m.bookId);
    const rowsOf = (key) => g.results.library.filter((r) => r.madhhab === key);
    ok('W6a the owner\'s question: each of the four madhhab books is asked the issue query AND «اخراج القيمه في الزكاه»',
      books.every((id) => asked.includes(id + '|' + lq) && asked.includes(id + '|' + TERM)), ascii(JSON.stringify(asked)));
    ok('W6b ...and the rows stating the Shafi\'i and Maliki views (al-Majmu\' 5:428-429, al-Dasuqi 1:499) now reach the judge, tagged with their school',
      rowsOf('shafii').some((r) => r.recordId === 'lib:FC-003660:0106:044') && rowsOf('maliki').some((r) => r.recordId === 'lib:FC-003623:0094:048'),
      ascii(JSON.stringify(g.results.library.map((r) => (r.madhhab || '-') + ':' + r.recordId))));
    ok('W6c at most two more rows per book than today (the issue query\'s two)', BW2.MADHHAB_BOOKS_PRIMARY.every((m) => rowsOf(m.key).length <= 4));
    ok('W6d control: a madhhab question with no due paid in another kind asks each book the issue query only (no fiqh term to add)',
      BW2.madhhabTermQueries(Q1).length === 0 && BW2.madhhabTermQueries(WQ.w1.question).length === 1);
  }

  // ITEM O-1 (brain35, 2026-11-06; DIAG ARBITER): an empty judge is labelled by WHICH emptiness it was --
  // judge_none (it kept nothing of a complete reading), judge_incomplete (it read the rows as not answering the whole
  // question) or judge_failed (it never answered). The fake judge of these rows reads the rows as incomplete.
  // ---------------------------------------------------------------- W6A A1 a school's own book names its school by «عندنا»
  // Owner, 28 Sep: «إذا قال كتابٌ من كتبِ مذهبٍ «عندنا» أو «أصحابنا» أو «مذهبنا»، يُنسَبُ القولُ إلى ذلك المذهب، بشرطين: أن يكونَ
  // الكتابُ موسومًا بمذهبِه في الفهرس، وأن تكونَ العبارةُ كلامَ مصنّفِه لا حكايةً عن غيرِه». The holder (lib/bw2-units.js) now also
  // licenses a unit naming school S by a candidate row of a book tagged S whose author says it for his school in his own voice
  // (lib/madhhab-books.js). Rows: W6's recorded rows for the owner's question (fixtures-speed-wasl-madhhab.json) and three more
  // real rows (fixtures-speed-w6a.json). The writer is a fake; each unit is what a writer quoting that row would write.
  {
    const UNITS = await esm('lib/bw2-units.js');
    const MX = require('./fixtures-speed-wasl-madhhab.json');
    const XA = require('./fixtures-speed-w6a.json');
    const hitOf = (id) => { for (const v of Object.values(MX)) for (const h of v.hits) if (h.atom_id === id) return h; return null; };
    const rowOf = (h, ref, bookId) => ({ ref, kind: 'lib_book', recordId: 'lib:' + (bookId ? h.atom_id.replace(/^FC-\d{6}/, bookId) : h.atom_id),
      bookTitle: h.book_title, title: h.book_title, author: h.author, locator: 'ج' + h.volume + ' · ص' + h.page_start, fullText: h.text, text: h.text });
    const BADAI73 = rowOf(hitOf('FC-003532:0150:009'), 1);
    const MAJMU428 = rowOf(hitOf('FC-003660:0106:044'), 2);
    const rel = async (rows, writer) => {
      const out = [];
      const r = UNITS.createBw2Releaser({ rows, emit: (p) => { out.push(p); return true; },
        cards: { buildSourceTag: () => null, buildBookTag: (row) => ({ tag: '<book id="' + row.recordId + '"></book>' }), max: 5 } });
      r.push(writer + '\n');
      const s = await r.end();
      return { text: out.join(''), holds: s.holds || {} };
    };
    const HANAFI = 'ذهب الحنفية إلى جواز إخراج القيمة في الزكاة، فيعطي عن الواجب دراهم أو دنانير أو عروضا';
    const a = await rel([BADAI73, MAJMU428], HANAFI + ' [[1]].');
    ok('W6A1a the owner\'s question: «مذهب الحنفية» from Bada\'i 2:73 («فيجوز أن يعطي عن جميع ذلك القيمة … وهذا عندنا») is released',
      a.text.includes('ذهب الحنفية') && a.text.includes('lib:FC-003532:0150:009'), ascii(JSON.stringify(a)));
    const a2 = await rel([BADAI73, MAJMU428], 'وذهب الحنفية إلى أنه لا يجوز إخراج القيمة في الزكاة [[1]].');
    ok('W6A1b the cited Hanafi book releases the opposed claim',
      a2.text.includes('الحنفية') && !a2.holds.unsupported_school, ascii(JSON.stringify(a2)));
    const SHAFII = 'ومذهب الشافعية أنه لا يجوز إخراج القيمة في شيء من الزكوات';
    const b = await rel([BADAI73, MAJMU428], SHAFII + ' [[2]].');
    ok('W6A1c «مذهب الشافعية» from al-Majmu\' 5:428-429 («قد ذكرنا أن مذهبنا أنه لا يجوز إخراج القيمة») is released',
      b.text.includes('مذهب الشافعية') && b.text.includes('lib:FC-003660:0106:044'), ascii(JSON.stringify(b)));
    const b2 = await rel([BADAI73, MAJMU428], SHAFII + ' [[1]].');
    ok('W6A1d Bada\'i\'s own report «وقال الشافعي: لا يجوز إخراج القيمة» licenses no «الشافعية»: the unit citing Bada\'i is held, even with al-Majmu\' among the candidates (the licence is the unit\'s own citation)',
      !b2.text.includes('الشافعية') && b2.holds.unsupported_school === 1, ascii(JSON.stringify(b2)));
    const c = await rel([BADAI73], SHAFII + ' [[1]].');
    ok('W6A1e ...and with Bada\'i alone: held (a row never licenses a school but its own tag)',
      !c.text.includes('الشافعية') && c.holds.unsupported_school === 1, ascii(JSON.stringify(c)));
    const BAYAN = rowOf(XA.bayan_2_44, 1);
    const anonymousRuling = 'يجوز إخراج القيمة في زكاة الفطر وتجزئ عن الطعام.';
    const witnessed = { ...BADAI73, text: anonymousRuling, fullText: anonymousRuling, schoolWitness: ['hanafi'] };
    const claim = 'يجوز عند الحنفية إخراج القيمة في زكاة الفطر وتجزئ عن الطعام';
    const licensed = await rel([witnessed], claim + ' [[1]].');
    const unstated = await rel([{ ...witnessed, schoolWitness: [] }], claim + ' [[1]].');
    const differentCitation = await rel([witnessed, { ...MAJMU428, fullText: anonymousRuling }], claim + ' [[2]].');
    const opposite = 'لا يجوز إخراج القيمة في زكاة الفطر ولا تجزئ عن الطعام.';
    const reversed = await rel([{ ...witnessed, fullText: opposite, text: opposite }], claim + ' [[1]].');
    ok('CW1 the bound own-school book releases the anonymous ruling', licensed.text.includes(claim) && !licensed.holds.unsupported_school);
    ok('CW2 the own-school citation works without a witness and the other-school citation still fails',
      unstated.text.includes(claim) && !unstated.holds.unsupported_school && !!differentCitation.holds.unsupported_school);
    ok('CW3 the citation releases the reversed claim with a word-test observation', reversed.text.includes(claim) && !reversed.holds.unsupported_school);
    const TA = 'وعند الشافعية أن المؤخر مقصر بإضافته إلى من صلى في أول الوقت';
    const d = await rel([BAYAN], TA + ' [[1]].');
    const d2 = await rel([rowOf(XA.bayan_2_44, 1, 'FC-003660')], TA + ' [[1]].');
    const untagged = await rel([rowOf(XA.bayan_2_44, 1, 'FC-000000')], TA + ' [[1]].');
    ok('W6A1f al-Bayan is catalogued as Shafii; its own-voice passage is licensed, while an untagged control is held',
      !d.holds.unsupported_school && d.text.includes(TA.slice(0, 10)) && d2.text.includes(TA.slice(0, 10)) && untagged.holds.unsupported_school === 1, ascii(JSON.stringify([d, d2, untagged])));
    const e = await rel([rowOf(XA.badai_4_137, 1)], 'ومذهب الحنفية أن الخمر مال متقوم [[1]].');
    const e2 = await rel([rowOf(XA.badai_7_352, 1)], 'ومذهب الحنفية أن الكلب المعلم مال متقوم تجوز الوصية به [[1]].');
    ok('W6A1g both cited Hanafi passages release the credit',
      e.text.includes('الحنفية') && !e.holds.unsupported_school && e2.text.includes('ومذهب الحنفية'), ascii(JSON.stringify([e, e2])));
    const ENC = { ref: 1, kind: 'encyclopedia', title: 'الموسوعة', recordId: 'enc:1', fullText: 'ذهب الحنفية إلى جواز إخراج القيمة في الزكاة.', text: '' };
    const f = await rel([ENC], HANAFI + ' [[1]].');
    ok('W6A1h control: today\'s test is unchanged: a cited row that writes the school\'s name licenses it',
      f.text.includes('ذهب الحنفية'), ascii(JSON.stringify(f)));
  }

  // ---------------------------------------------------------------- W6B B0 the boundary of A1
  // Owner, 28 Sep: «يُنسَبُ إلى المذهبِ بـ«عندنا» و«أصحابنا» و«مذهبنا» و«في المذهب»، وباسمِ الإمامِ ما لم يخالفْه أصحابُه في الموضعِ
  // نفسِه. ولا يُنسَبُ بـ«من أصحابنا من» ولا «بعض أصحابنا» ولا برأيِ المصنّفِ لنفسِه.» One case per kept and per dropped form.
  // Rows: real rows of the four madhhab books as gatherBw2 returned them for the 134 questions (fixtures-speed-w6b.json) where
  // one carries the form; where none does, a stated sentence on a row of that school's tagged book (SYN below, the words
  // reworded from the named real row, never a book's own text). The writer is a fake; each unit is what a writer quoting the
  // row would write.
  {
    const UNITS = await esm('lib/bw2-units.js');
    const RC = await esm('lib/route-classify.js');
    const XB = require('./fixtures-speed-w6b.json');
    const real = (k) => ({ ref: 1, kind: 'lib_book', recordId: XB[k].recordId, bookTitle: XB[k].book, title: XB[k].book, author: XB[k].author,
      locator: XB[k].locator, fullText: XB[k].text, text: XB[k].text });
    const SYN = (bookId, text) => ({ ref: 1, kind: 'lib_book', recordId: 'lib:' + bookId + ':9999:001', bookTitle: 'syn', title: 'syn', locator: 'ج1 · ص1', fullText: text, text });
    const rel = async (row, unit) => {
      const out = [];
      const diagnostic = await citationDiagnostic();
      const r = UNITS.createBw2Releaser({ diagnostic, rows: [row], emit: (p) => { out.push(p); return true; },
        cards: { buildSourceTag: () => null, buildBookTag: (x) => ({ tag: '<book id="' + x.recordId + '"></book>' }), max: 5 } });
      r.push(unit + ' [[1]].\n');
      const s = await r.end();
      return { observed: sawLicence(diagnostic, 'school-support'), released: out.join('').includes(unit.slice(0, 24)), holds: s.holds || {} };
    };
    const HANAFI = 'FC-003532';
    const SHAFII = 'FC-003660';
    const HANBALI = 'FC-003727';
    // [case, row, unit]
    const KEPT = [
      ['W6B0a kept «عندنا» (Bada\'i 1:245 «لو صلوا صلاة الخوف ولم يعاينوا العدو جاز للإمام ولم يجز للقوم … لا يجوز عندنا»)', real('badai_1_245'), 'وعند الحنفية لا تجوز صلاة الخوف للقوم إذا لم يعاينوا العدو'],
      ['W6B0b kept «قال أصحابنا» (al-Mughni 2:320 «قال أصحابنا: وينادى لها الصلاة جامعة»)', real('mughni_2_320'), 'وعند الحنابلة ينادى لصلاة الاستسقاء الصلاة جامعة'],
      ['W6B0c kept «مذهبنا» (al-Majmu\' 4:433 «ولا يجوز تأخيرها عن الوقت هذا مذهبنا»)', real('majmu_4_433'), 'ومذهب الشافعية أنه لا يجوز تأخير صلاة شدة الخوف عن الوقت'],
      ['W6B0d kept «في المذهب» (al-Mughni 2:449 «فالصحيح في المذهب جواز إخراج الفرض منه»)', real('mughni_2_449'), 'والصحيح عند الحنابلة جواز إخراج الفرض من النصاب المريض كله'],
      ['W6B0e kept «عند أصحابنا» (stated sentence on al-Majmu\': no row of the 134 questions carries it)', SYN(SHAFII, 'وعند أصحابنا يجوز تقديم الخطبة على الصلاة في الاستسقاء.'), 'وعند الشافعية يجوز تقديم الخطبة على صلاة الاستسقاء'],
      ['W6B0f kept the imam as the subject of «قال», no companion against him (al-Majmu\' 5:64 «قال الشافعي في الأم ينبغي للإمام أن يستسقي بالناس»)', real('majmu_5_64'), 'وعند الشافعية ينبغي للإمام أن يستسقي بالناس عند الحاجة'],
      ['W6B0g kept «مذهب» + the imam (al-Mughni 2:316 «مذهب أحمد أنه يجوز أن يصلي صلاة الكسوف على كل صفة رويت»)', real('mughni_2_316'), 'ومذهب الحنابلة أنه يجوز أن تصلى صلاة الكسوف على كل صفة رويت'],
      ['W6B0h kept the imam alone, the control of i-k (stated: Bada\'i 1:281\'s matter with no companion in the row)', SYN(HANAFI, 'وقال أبو حنيفة: لا يجهر بالقراءة في صلاة الكسوف.'), 'وعند الحنفية لا يجهر بالقراءة في صلاة الكسوف'],
    ];
    const OBSERVED = [
      ['W6B0i word test rejects the imam when the row says «وقال أبو يوسف ومحمد» (stated, Bada\'i 1:281\'s matter)', SYN(HANAFI, 'وقال أبو حنيفة: لا يجهر بالقراءة في صلاة الكسوف، وقال أبو يوسف ومحمد: يجهر بها.'), 'وعند الحنفية لا يجهر بالقراءة في صلاة الكسوف'],
      ['W6B0j word test rejects the imam when the row says «خلافا لصاحبيه» (stated, the same matter)', SYN(HANAFI, 'وقال أبو حنيفة: لا يجهر بالقراءة في صلاة الكسوف، خلافا لصاحبيه.'), 'وعند الحنفية لا يجهر بالقراءة في صلاة الكسوف'],
      ['W6B0k word test rejects the imam when the row says «وعند محمد» (stated, the same matter)', SYN(HANAFI, 'وقال أبو حنيفة: لا يجهر بالقراءة في صلاة الكسوف، وعند محمد يجهر بها.'), 'وعند الحنفية لا يجهر بالقراءة في صلاة الكسوف'],
      ['W6B0l word test rejects the imam on Bada\'i 1:204 «عند أبي حنيفة وأبي يوسف»: the same row says «وقال محمد يأتي بها»', real('badai_1_204'), 'وعند الحنفية لا يأتي بالتسمية عند رأس كل سورة عند أبي حنيفة وأبي يوسف'],
      ['W6B0m word test rejects the imam on al-Mughni 2:131 «فقال أحمد: لا تنعقد به الجماعة»: the same row says «وقال أبو الحسن الآمدي: فيه رواية أخرى»', real('mughni_2_131'), 'وعند الحنابلة أن الصبي إذا أم في الفرض لا تنعقد به الجماعة'],
      ['W6B0n word test rejects the imam when the row says «وعنه رواية أخرى» (stated, al-Mughni 2:131\'s matter)', SYN(HANBALI, 'فقال أحمد: لا تنعقد به الجماعة. وعنه رواية أخرى: أنه يصح أن يكون إماما.'), 'وعند الحنابلة أن الصبي إذا أم في الفرض لا تنعقد به الجماعة'],
      ['W6B0o word test rejects «ومن أصحابنا من» (al-Majmu\' 4:160-161 «والنفل والفرض في سجود السهو واحد ومن أصحابنا من حكى»)', real('majmu_4_160'), 'وعند الشافعية أن النفل والفرض واحد'],
      ['W6B0p word test rejects «بعض أصحابنا» (stated, al-Majmu\' 4:160\'s matter)', SYN(SHAFII, 'والمنقول عن بعض أصحابنا أنه لا يسجد للسهو في النفل.'), 'وعند الشافعية أنه لا يسجد للسهو في النفل'],
      ['W6B0q word test rejects «قال بعض الأصحاب» (stated, the same matter)', SYN(SHAFII, 'قال بعض الأصحاب: لا يسجد للسهو في النفل.'), 'وعند الشافعية أنه لا يسجد للسهو في النفل'],
      ['W6B0r word test rejects «وجه لبعض الأصحاب» (stated, the same matter)', SYN(SHAFII, 'وفيه وجه لبعض الأصحاب أنه لا يسجد للسهو في النفل.'), 'وعند الشافعية أنه لا يسجد للسهو في النفل'],
      ['W6B0s word test rejects «قال المصنف» as a lead of its own (stated: al-Majmu\' 4:160\'s matn in one sentence)', SYN(SHAFII, 'قال المصنف: والنفل والفرض في سجود السهو واحد.'), 'وعند الشافعية أن النفل والفرض في سجود السهو واحد'],
      ['W6B0t word test rejects «قول المصنف» as a lead of its own (al-Dasuqi 1:501 «قول المصنف: أو قدمت بكشهر في عين وماشية، قوله لم يجزه»)', real('dasuqi_1_501'), 'وعند المالكية أن الزكاة إن قدمت بكشهر في عين وماشية لم تجزه'],
      ['W6B0u word test rejects «ولا أرى» (al-Mughni 2:190 «قال المصنف: ولا أرى لما صار إليه الأئمة حجة»)', real('mughni_2_190'), 'وعند الحنابلة لا حجة لما صار إليه الأئمة لأن أقوال الصحابة متعارضة'],
    ];
    for (const [p, words] of [['عندي', 'والصحيح عندي'], ['والذي أراه', 'والذي أراه'], ['والذي يظهر لي', 'والذي يظهر لي'], ['والمختار عندي', 'والمختار عندي'], ['وأختار', 'وأختار']]) {
      OBSERVED.push(['W6B0v word test rejects «' + p + '»: «قال أصحابنا» licenses its own words, not the author\'s own view after them (stated)',
        SYN(SHAFII, 'قال أصحابنا: تجوز صلاة الخوف في الحضر، ' + words + ' أنها لا تجوز إلا في السفر.'), 'وعند الشافعية لا تجوز صلاة الخوف في الحضر']);
    }
    for (const [name, row, unit] of KEPT) {
      const r = await rel(row, unit);
      ok(name + ': released', r.released, ascii(JSON.stringify(r)));
    }
    for (const [name, row, unit] of OBSERVED) {
      const r = await rel(row, unit);
      ok(name + ' (licensed on the cited book)', r.observed && r.released && !r.holds.unsupported_school, ascii(JSON.stringify(r)));
    }
    // al-Dasuqi 1:434 writes «واختار الساعي أحدهما» (the third person) and says no «عندنا»; the stated row adds it.
    const third = await rel(SYN('FC-003623', 'فإن وجد الصنفان سليمين واختار الساعي أحدهما أجزأه ما أخذ الساعي عندنا.'),
      'وعند المالكية إن وجد الصنفان سليمين واختار الساعي أحدهما أجزأه ما أخذ');
    ok('W6B0w control: «واختار الساعي» (al-Dasuqi 1:434\'s words, the third person, which folds like «وأختار») is no personal view: released',
      RC.normalizeArabic(XB.dasuqi_1_434.text).includes('واختار الساعي احدهما') && third.released, ascii(JSON.stringify(third)));
  }

  // ---------------------------------------------------------------- W6B B1 rows that arrive are kept (W4GAP K1a)
  // At gatherBw2's deadline each source settles with the rows its queries already returned, not with []; `timedOut` still
  // records the lateness. MEASURED (W4GAP K1): on the owner's question 4 the last fatwa query missed the 3500 ms deadline and
  // the whole member settled [] -- binbaz 6518 had arrived and was thrown away. A late member here waits for the turn's
  // abort (gatherBw2 aborts its members when it returns), so nothing outlives the case.
  {
    const WQ = require('./fixtures-speed-wasl.json');
    const OWNER = WQ.w1.question;
    const lateUntilAbort = (ctx) => new Promise((resolve) => {
      const done = () => resolve({ text: '', added: [], calls: 1 });
      if (ctx.signal && ctx.signal.aborted) return done();
      if (ctx.signal) ctx.signal.addEventListener('abort', done, { once: true }); else setTimeout(done, 1500);
    });
    // (CC30 F2: the members of the request of before, which these rows describe, one late at a time)
    const gather = (question, late, extra = {}) => BW2.gatherBw2({
      question, libFlagValue: 'on', libToken: 't', lessonsToken: 'l', budgetMs: 300, rankFatwas: false,
      deps: {
        runTool: async (name, input, ctx) => {
          if (late(name, input, ctx)) return lateUntilAbort(ctx);
          const kind = name === 'search_fatawa' ? 'fatwa' : name === 'search_lessons' ? 'lesson' : 'lib_book';
          ctx.table.add({ kind, title: name + ' ' + input.query + ' ' + ((ctx.bookIds || []).join(',')), url: 'https://binbaz.org.sa/fatwas/' + encodeURIComponent(input.query + (ctx.bookIds || []).join('')), passage: input.query, text: input.query });
          return { text: '', added: [], calls: 1 };
        },
        searchStoredCorpus: extra.searchStoredCorpus || (async () => ({ records: [] })), encyclopediaReady: () => true, scholarBooksOf: async () => null,
      },
    });
    const fq = [...BW2.fatwaQueries(OWNER)];
    const slowFatwa = fq[fq.length - 1];
    const a = await gather(OWNER, (name, input) => name === 'search_fatawa' && input.query === slowFatwa);
    ok('W6B1a one late fatwa query («' + slowFatwa + '») keeps the other queries\' rows, and the member is marked late',
      a.results.fatwa.length >= 2 && a.results.fatwa.every((r) => r.passage !== slowFatwa) && a.report.fatwa.timedOut === true && a.report.fatwa.hits === a.results.fatwa.length,
      ascii(JSON.stringify({ report: a.report.fatwa, rows: a.results.fatwa.map((r) => r.passage) })));
    const b = await gather(OWNER, (name) => name === 'search_fatawa');
    ok('W6B1b control: every fatwa query late gives [] and timedOut', b.results.fatwa.length === 0 && b.report.fatwa.timedOut === true, ascii(JSON.stringify(b.report.fatwa)));
    const slowBook = BW2.MADHHAB_BOOKS_PRIMARY[3].bookId;
    const c = await gather(OWNER, (name, input, ctx) => name === 'search_library' && (ctx.bookIds || []).includes(slowBook));
    ok('W6B1c the library: one late member (al-Mughni) keeps the other members\' rows (the general library, the comparative books, three madhhab books), marked late',
      c.results.library.length >= 5 && c.results.library.every((r) => !r.title.includes(slowBook)) && c.report.library.timedOut === true,
      ascii(JSON.stringify({ report: c.report.library, rows: c.results.library.length })));
    const d = await gather(OWNER, (name) => name === 'search_library');
    ok('W6B1d control: every library member late gives [] and timedOut', d.results.library.length === 0 && d.report.library.timedOut === true, ascii(JSON.stringify(d.report.library)));
    // The encyclopedia and the lessons are asked one query each: late is all late. Controls: late gives [] and timedOut; in
    // time, their rows stay while another source is late.
    const lateCorpus = () => new Promise((resolve) => setTimeout(() => resolve({ records: [] }), 700));
    const e = await gather(OWNER, (name) => name === 'search_lessons', { searchStoredCorpus: lateCorpus });
    ok('W6B1e control: the encyclopedia and the lessons, each late, give [] and timedOut',
      e.results.encyclopedia.length === 0 && e.report.encyclopedia.timedOut === true && e.results.lessons.length === 0 && e.report.lessons.timedOut === true,
      ascii(JSON.stringify([e.report.encyclopedia, e.report.lessons])));
    const f = await gather(OWNER, (name) => name === 'search_fatawa', { searchStoredCorpus: async () => ({ records: [{ id: 'enc:1', title: 'enc', snippet: 'x', text: 'x' }] }) });
    ok('W6B1f control: in time, the encyclopedia\'s and the lessons\' rows stay while the fatwa store is late',
      f.results.encyclopedia.length === 1 && f.report.encyclopedia.timedOut === false && f.results.lessons.length === 1 && f.report.lessons.timedOut === false && f.report.fatwa.timedOut === true,
      ascii(JSON.stringify([f.report.encyclopedia, f.report.lessons, f.report.fatwa])));
    // The owner's question 4 itself, replayed in a fresh process (a cold instance: the store check is not yet cached) through
    // the real runTool and searchFatwas over the store's recorded replies (fixtures-speed-wasl-fatwas.json), with W4GAP's
    // timings as W4GAP's own replay of K1 set them (k1/replay2): every store check 1.0 s, «إخراج القيمة في الزكاة» answered at
    // +4.0 s, the other searches taking what GET 1-4 took. The budget is the real 3500 ms. (With the store's log's per-caller
    // times, B2's one shared check leaves no query late: W6B2d.)
    const q4 = replayOwner4({ verifyMs: [1000], searchMs: { ...W4GAP_SEARCH_MS, 'إخراج القيمة في الزكاة': 3000 } });
    ok('W6B1g the owner\'s question 4 replayed with the store\'s recorded replies and W4GAP\'s timings keeps binbaz 6518',
      q4 && q4.report.timedOut === false && q4.ids.includes('binbaz:6518'), ascii(JSON.stringify(q4)));
  }

  // ---------------------------------------------------------------- W6B B2 one store check per instance (W4GAP K1b)
  // verifyFatwaService shares a check that is in flight, so concurrent callers on a cold instance make one /health and one
  // /scholars call. Each case imports its own instance of lib/fatwa-service.js (a query string gives a fresh module, so its
  // cache starts cold); the store answers from its recorded replies (fixtures-speed-wasl-fatwas.json).
  {
    const STORE = require('./fixtures-speed-wasl-fatwas.json');
    const fresh = (tag) => import(pathToFileURL(path.join(REPO, 'lib/fatwa-service.js')).href + '?w6b2=' + tag);
    const storeFetch = (count, failFirst = 0) => {
      let failing = failFirst;
      return async (u) => {
        const url = new URL(String(u));
        const check = /\/api\/v1\/(health|scholars)$/.exec(url.pathname);
        if (check) count[check[1]] = (count[check[1]] || 0) + 1;
        await new Promise((resolve) => setTimeout(resolve, 40));
        if (check && failing > 0 && check[1] === 'health') { failing -= 1; return { ok: false, status: 503, url: String(u), headers: { get: () => 'application/json' }, text: async () => '{}' }; }
        const e = STORE[String(u)];
        if (!e) return { ok: false, status: 404, url: String(u), headers: { get: () => 'application/json' }, text: async () => '{}' };
        return { ok: true, status: e.status, url: String(u), redirected: false, headers: { get: (h) => (String(h).toLowerCase() === 'content-type' ? e.ct : null) }, text: async () => e.body };
      };
    };
    const QS = ['إخراج الزكاة عروضا', 'إخراج القيمة في الزكاة', 'إخراج زكاة المال', 'عروضا بدل النقود'];
    const FSa = await fresh('a');
    const na = {};
    const fa = storeFetch(na);
    const four = await Promise.all(QS.map((q) => FSa.searchFatwas({ currentQuestion: q }, { fetchImpl: fa }).then((r) => r.records.length, (e) => 'err:' + e.message)));
    ok('W6B2a four concurrent searches on a cold cache make one /health and one /scholars call, and each search is answered',
      na.health === 1 && na.scholars === 1 && four.every((n) => typeof n === 'number'), ascii(JSON.stringify({ calls: na, four })));
    const FSb = await fresh('b');
    const nb = {};
    const fb = storeFetch(nb, 1);
    const failed = await Promise.all([0, 1].map(() => FSb.searchFatwas({ currentQuestion: QS[0] }, { fetchImpl: fb }).then(() => 'ok', (e) => 'err:' + e.message)));
    const again = await FSb.searchFatwas({ currentQuestion: QS[0] }, { fetchImpl: fb }).then((r) => 'ok:' + r.records.length, (e) => 'err:' + e.message);
    ok('W6B2b a failed check is not cached as a success: both callers of the failed check fail, and the next caller checks again and is answered',
      failed.every((x) => x === 'err:fatwa_http_503') && /^ok:[1-9]/.test(again) && nb.health === 2, ascii(JSON.stringify({ failed, again, calls: nb })));
    const FSc = await fresh('c');
    const nc = {};
    const fc = storeFetch(nc);
    const gone = new AbortController();
    const first = FSc.searchFatwas({ currentQuestion: QS[0] }, { fetchImpl: fc, signal: gone.signal }).then(() => 'ok', (e) => 'err:' + (e && e.name || e));
    const second = FSc.searchFatwas({ currentQuestion: QS[1] }, { fetchImpl: fc }).then((r) => 'ok:' + r.records.length, (e) => 'err:' + e.message);
    gone.abort();
    const [x1, x2] = await Promise.all([first, second]);
    ok('W6B2c the caller that started the shared check abandons it: it stops waiting under its own signal, and the other caller\'s search is still answered on that one check',
      x1.startsWith('err:') && /^ok:[1-9]/.test(x2) && nc.health === 1, ascii(JSON.stringify({ x1, x2, calls: nc })));
    // The first fatwa turn of a cold instance, W4GAP's timings (the replay of W6B1g): with one check, its time is the first
    // caller's (+0.98 s), and every query starts then.
    // Search requests now start while verification is running.
    const q4 = replayOwner4();
    ok('W6B2d the owner\'s question 4 on a cold instance with W4GAP\'s timings: one /health and one /scholars call, searches overlap verification, and binbaz 6518 answers inside its budget',
      q4 && q4.health === 1 && q4.scholars === 1 && q4.searches.every((s) => s.start < 1500) && q4.report.timedOut === false && q4.ids.includes('binbaz:6518'),
      ascii(JSON.stringify(q4)));
  }

  // ---------------------------------------------------------------- W6B B3 a bare suggestions block does not stop the hand-over (K1c)
  // MEASURED (W4GAP K1, the owner's question 4): every prose unit was held, the writer's <suggestions> block was released,
  // and a turn that has sent anything is not handed on, so it ended on the not-covered sentence under the chips. The block
  // now waits until a substantive unit is out. The real runBw2Turn over the real facade and wire; one kept encyclopedia row
  // that names the Hanafis; the judge keeps it; the writer is a fake.
  {
    const SSE = await esm('lib/finalized-sse-writer.js');
    const target = () => ({ writes: [], ended: 0, headers: {}, statusCode: 200, headersSent: false,
      write(c) { this.headersSent = true; this.writes.push(String(c)); return true; }, end() { this.ended += 1; return this; },
      status(c) { this.statusCode = c; return this; }, setHeader(k, v) { this.headers[String(k).toLowerCase()] = v; return this; },
      getHeader(k) { return this.headers[String(k).toLowerCase()]; }, flushHeaders() { this.headersSent = true; },
      once() { return this; }, on() { return this; }, removeListener() { return this; } });
    const framesOf = (writes) => writes.join('').split('\n\n').filter((f) => f.startsWith('data: '))
      .map((f) => { try { return JSON.parse(f.slice(6)); } catch { return null; } }).filter(Boolean);
    const textOf = (t) => framesOf(t.writes).filter((f) => f.type === 'content_block_delta').map((f) => f.delta.text).join('');
    const Q = 'ما حكم إخراج زكاة المال عروضا بدل النقود؟ وما أقوال المذاهب فيها؟';
    const rec = { id: 'E1', term: 'القيمة', part: 23, snippet: 'ذهب الحنفية إلى جواز إخراج القيمة في الزكاة.', text: 'ذهب الحنفية إلى جواز إخراج القيمة في الزكاة.' };
    const SUGG = '<suggestions>\n- ما وجه استدلال كل مذهب؟\n- رأي ابن تيمية في المسألة\n</suggestions>';
    const turn = async (writer) => {
      const t = target();
      const facade = SSE.createFinalizedSseResponse(t, { finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [] }) });
      const out = await BW2.runBw2Turn({
        question: Q, messages: [{ role: 'user', content: Q }], wire: BW2.createBw2Wire(facade), continueWhenNotCovered: true,
        deps: {
          runTool: async () => ({ text: '', added: [], calls: 0 }), searchStoredCorpus: async () => ({ records: [rec] }),
          encyclopediaReady: () => true, warmEncyclopedia: () => true, ask: async () => '{"d":{"1":1}}',
          callWriter: async ({ onText }) => { onText(writer); return { stop_reason: 'end_turn', usage: {} }; },
        },
      });
      return { out, t, text: textOf(t) };
    };
    const MALIKI = 'وذهب المالكية إلى منع إخراج القيمة في الزكاة [[1]].';
    const HANAFI = 'ذهب الحنفية إلى جواز إخراج القيمة في الزكاة [[1]].';
    const a = await turn(MALIKI + '\n' + SUGG);
    ok('W6B3a a licensed school unit and its suggestions reach the wire',
      !a.out.continued && a.t.ended === 1 && a.text.includes(MALIKI.split(' ')[0])
      && a.text.includes('<suggestions>') && !a.text.includes(BW2.BW2_NOT_COVERED), ascii(JSON.stringify(a.out.telemetry)));
    const b = await turn(HANAFI + '\n' + SUGG);
    ok('W6B3b control: a substantive unit released, and the suggestions follow it as today; no not-covered sentence',
      !b.out.continued && b.text.includes('ذهب الحنفية') && b.text.indexOf('<suggestions>') > b.text.indexOf('ذهب الحنفية') && !b.text.includes(BW2.BW2_NOT_COVERED),
      ascii(b.text.slice(0, 160)));
    const c = await turn(SUGG + '\n' + HANAFI);
    ok('W6B3c the block written before the first substantive unit waits for it, then follows it',
      !c.out.continued && c.text.includes('ذهب الحنفية') && c.text.indexOf('<suggestions>') > c.text.indexOf('ذهب الحنفية') && (c.text.match(/<suggestions>/gu) || []).length === 1,
      ascii(c.text.slice(0, 160)));
    // The stored fatwa opened the answer (WASL W3b): something substantive is out above the writer, so a bare block goes
    // out under it as today. The store answers from its recorded replies; the judge marks binbaz 6518 with 2.
    const STORE = require('./fixtures-speed-wasl-fatwas.json');
    const TOOLS = await esm('lib/free-brain/tools.js');
    const ASKM = await esm('api/ask.js');
    const replay = async (u) => {
      const e = STORE[String(u)];
      if (!e) return { ok: false, status: 404, url: String(u), headers: { get: () => 'application/json' }, text: async () => '{}', json: async () => ({}) };
      return { ok: true, status: e.status, url: String(u), redirected: false, headers: { get: (h) => (String(h).toLowerCase() === 'content-type' ? e.ct : null) }, text: async () => e.body, json: async () => JSON.parse(e.body) };
    };
    const t = target();
    const facade = SSE.createFinalizedSseResponse(t, { finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [] }) });
    const WQ = require('./fixtures-speed-wasl.json');
    await BW2.runBw2Turn({
      question: WQ.w1.question, messages: [{ role: 'user', content: WQ.w1.question }], wire: BW2.createBw2Wire(facade), band: 'adult', continueWhenNotCovered: true,
      cards: { buildSourceTag: ASKM.buildSourceTag, buildBookTag: ASKM.buildBookTag, encyclopediaCards: false, max: 3 },
      deps: {
        runTool: (name, input, ctx) => (name === 'search_fatawa' ? TOOLS.runTool(name, input, { ...ctx, fetchImpl: replay }) : Promise.resolve({ text: '', added: [], calls: 0 })),
        searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, warmEncyclopedia: () => true,
        ask: async ({ user }) => { const d = {}; for (const m of user.matchAll(/^\[(\d+)\] fatwa: (.*)$/gmu)) d[m[1]] = m[2].trim() === 'حكم إخراج الزكاة من الأقمشة' ? 2 : 1; return JSON.stringify({ d }); },
        callWriter: async ({ onText }) => { onText(SUGG); return { stop_reason: 'end_turn', usage: {} }; },
      },
    });
    const d = textOf(t);
    ok('W6B3d control: under the stored fatwa shown first, a bare suggestions block goes out as today',
      d.startsWith('## نص الفتوى') && d.includes('<suggestions>') && !d.includes(BW2.BW2_NOT_COVERED), ascii(d.slice(-120)));
  }

  // ---------------------------------------------------------------- W6B B4 a page shown as the library shows it (K3)
  // MEASURED (W4GAP K3): the page body went from the library to the screen untouched -- «<span class="title">[فصل …]</span>»
  // letter for letter -- and the footnotes (`foot`) were dropped; a printed page that holds several records was shown one
  // record, and «كمّل» went to seq + 1. The page reader (lib/lib-service.js readLibraryPage) over the library's recorded
  // page replies (pageServer), and the page reply (lib/lib-quote.js composePageReply) with api/ask.js's own book card.
  {
    const LS = await esm('lib/lib-service.js');
    const LQ = await esm('lib/lib-quote.js');
    const ASKM = await esm('api/ask.js');
    const WP = require('./fixtures-speed-wasl-pages.json');
    const XP = require('./fixtures-speed-w6b-pages.json').books;
    const readPage = (at) => LS.readLibraryPage(at, { flagValue: 'on', fetchImpl: pageServer() });
    const deps = { readPage, buildBookTag: ASKM.buildBookTag };
    const letters = (s) => String(s || '').replace(/\s+/gu, '');
    const quoteLines = (t) => t.split('\n').filter((l) => l.startsWith('>')).map((l) => l.replace(/^> ?/, ''));
    const shownOf = (t) => letters(quoteLines(t).join('\n').replace(/\*\*/gu, ''));
    const parts = (t) => { const [body, foot = ''] = t.split('\n\n---\n\n'); return { body, foot }; };
    const pagePlainOf = (records, field) => records.map((r) => libraryPlain(r[field] || '')).join('');
    const reply = async (id, page, vol, seq = null) => {
      const got = await readPage(seq ? { bookId: id, seq } : { bookId: id, page, vol });
      return { got, text: got.ok ? LQ.composePageReply(LQ.catalogBook(id), got.page, ASKM.buildBookTag) : '' };
    };
    const P74 = JSON.parse(WP['https://lib.ezik.app/lib/v1/books/FC-003532/pages?from=397&count=1'].body).pages[0];
    const b74 = await reply('FC-003532', 74, 2, 397);
    const titles = quoteLines(b74.text).filter((l) => /^\*\*\[[^\n]*\]\*\*$/u.test(l.trim()));
    ok('W6B4a Bada\'i 2:74 shows no tag and its three titles as their own bold lines; its letters, the markup removed, are the library\'s',
      b74.got.ok && !/<span|<\/span>|&amp;|&lt;|&gt;/u.test(b74.text) && titles.length === 3 && (P74.body.match(/<span class="title">/gu) || []).length === 3
      && shownOf(b74.text) === letters(libraryPlain(P74.body)), ascii(JSON.stringify({ titles: titles.length, tag: /<span/.test(b74.text) })));
    const ik = await reply('FC-000063', 201, 1);
    const IK = XP['FC-000063'].records.filter((r) => r.page === 201);
    const b73 = await reply('FC-003532', 73, 2);
    ok('W6B4b a page with `foot` (Ibn Kathir 1:201) shows its footnotes under a separator line, their letters the library\'s; control: Bada\'i 2:73 has none and shows no separator',
      ik.got.ok && IK.length === 1 && IK[0].foot.trim() !== '' && ik.got.page.foot === IK[0].foot && parts(ik.text).foot !== ''
      && shownOf(parts(ik.text).foot) === letters(pagePlainOf(IK, 'foot')) && shownOf(parts(ik.text).body) === letters(pagePlainOf(IK, 'body'))
      && b73.got.ok && !b73.text.includes('\n---\n'), ascii(JSON.stringify({ foot: String((ik.got.ok && ik.got.page.foot) || '').length, sep: ik.text.includes('\n---\n') })));
    const bk = await reply('FC-000645', 6, 1);
    const P6 = XP['FC-000645'].records.filter((r) => r.page === 6);
    const next = await LQ.answerPageFollowUp('كمّل', { ...deps, previousAnswer: bk.text });
    const P7 = XP['FC-000645'].records.filter((r) => r.page === 7);
    ok('W6B4c al-Bukhari 1:6, a printed page of six records (seq 5-10), is shown whole, every record in order; «كمّل» after it gives page 7 (seq 11-12), not seq 6',
      bk.got.ok && P6.length === 6 && JSON.stringify(bk.got.page.seqs) === JSON.stringify(P6.map((r) => r.seq)) && shownOf(parts(bk.text).body) === letters(pagePlainOf(P6, 'body'))
      && shownOf(parts(bk.text).foot) === letters(P6.map((r) => libraryPlain(r.foot || '')).join(''))
      && !!next && next.outcome === 'page' && next.text.split('\n')[0].endsWith('ج1 · ص7') && JSON.stringify(next.page.seqs) === JSON.stringify(P7.map((r) => r.seq))
      && shownOf(parts(next.text).body) === letters(pagePlainOf(P7, 'body')),
      ascii(JSON.stringify({ seqs: bk.got.ok && bk.got.page.seqs, next: next && next.text.split('\n')[0], nextSeqs: next && next.page && next.page.seqs })));
    const quoteDoor = LQ.composeQuoteReply({ text: P74.body, book_title: 'بدائع الصنائع', author: 'الكاساني' }, 'turath');
    ok('W6B4d the letter test through the quote door too: an atom that carries the markup is shown without it, its letters the library\'s',
      !/<span|&amp;/u.test(quoteDoor) && shownOf(quoteDoor) === letters(libraryPlain(P74.body)), ascii(quoteDoor.slice(0, 80)));
    const ex = await LQ.answerPageFollowUp('اشرح', { ...deps, previousAnswer: b74.text });
    ok('W6B4e «اشرح» receives the same cleaned text: no tag, no bold marks, the page\'s letters',
      !!ex && ex.outcome === 'explain' && !/<span|\*\*/u.test(ex.question) && letters(ex.question).includes(letters(libraryPlain(P74.body))),
      ascii(JSON.stringify({ outcome: ex && ex.outcome })));
  }

  // ---------------------------------------------------------------- COMPREHENSIVE 3.4d a stored fatwa narrower than the question is not «نص الفتوى» for it
  // MEASURED on the real store (salmajed 1567, kept in fixtures-comprehensive-2026-10-02.json from the local fatwa database, read-only): «ما حكم الجمع بين
  // الظهر والعصر للمسافر؟» opened with «نص الفتوى» of «جمع الظهر والعصر للمسافر يوم الجمعة»: 4 of the title's 6 content words (0.67 >= 0.6); the two it lacks are the
  // condition, a day. The same floor admitted «صيام يوم عرفة للحاج» (a person), «الصيام في السفر مع المشقة» (a state), «صلاة المسافر الظهر مع من يصلي العصر».
  {
    const fs = require('fs');
    const FTD = await esm('lib/fatwa-title.js');
    const FFW1 = await esm('lib/full-fatwa.js'); // brain35-5b W1 (2026-11-08): the brief excerpt's body, for the 3.4d-6 re-cut
    const FXD = require('./fixtures-comprehensive-2026-10-02.json');
    const R1567 = FXD.salmajed_1567;
    const QJ = 'ما حكم الجمع بين الظهر والعصر للمسافر؟';
    const floor = (q, t) => FTD.directMatchFloor(q, t);
    ok('3.4d-1 the owner\'s case: the real title of salmajed 1567 does not pass the floor for the question that lacks its day (it did, 4 of 6 words)',
      R1567.title === 'جمع الظهر والعصر للمسافر يوم الجمعة' && floor(QJ, R1567.title).ok === false && floor(QJ, R1567.title).shared === 4 && floor(QJ, R1567.title).restricted.length >= 1,
      ascii(JSON.stringify(floor(QJ, R1567.title))));
    ok('3.4d-2 ...and passes it for the reader who asks the same with its day; a general title still passes for the general question',
      floor('ما حكم الجمع بين الظهر والعصر للمسافر يوم الجمعة؟', R1567.title).ok === true && floor(QJ, 'جمع الظهر والعصر للمسافر').ok === true);
    // siblings, in other words: a day, a person, a state, a circumstance (real titles of the store, measured 2026-10-02 as passing the old floor)
    const SIB = [
      ['ما حكم صيام يوم عرفة؟', 'حكم صيام يوم عرفة للحاج', 'ما حكم صيام يوم عرفة للحاج؟'],
      ['ما حكم الصيام في السفر؟', 'حكم الصيام في السفر مع المشقة', 'ما حكم الصيام في السفر مع المشقة؟'],
      ['ما حكم الجمع بين الظهر والعصر للمسافر؟', 'حكم صلاة المسافر الظهر مع من يصلي العصر', 'ما حكم صلاة المسافر الظهر مع من يصلي العصر؟'],
      ['ما حكم صيام يوم عرفة؟', 'هل صيام عرفة مرتبط بيوم الوقوف بعرفة', 'هل صيام عرفة مرتبط بيوم الوقوف بعرفة؟'],
    ];
    for (const [qGeneral, title, qSame] of SIB) {
      ok('3.4d-3 sibling «' + ascii(title).slice(0, 20) + '»: refused for the general question, allowed for the reader who carries its condition',
        floor(qGeneral, title).ok === false && floor(qSame, title).ok === true, ascii(JSON.stringify([floor(qGeneral, title), floor(qSame, title)])));
    }
    ok('3.4d-4 controls: the three W3b titles of the owner\'s zakat question and its siblings still pass; a person beside «أو» restricts nothing; a general fatwa passes',
      floor('ما حكم إخراج زكاة المال عروضا بدل النقود؟', 'حكم إخراج الزكاة من الأقمشة').ok === true
      && floor('هل يجوز دفع زكاة الفطر نقودا بدل الطعام؟', 'حكم إخراج زكاة الفطر نقوداً').ok === true
      && floor('هل تجزئ زكاة الغنم نقدا؟', 'حكم إخراج القيمة في زكاة الغنم').ok === true
      && floor('ما حكم قصر الصلاة للمسافر؟', 'حكم قصر الصلاة للمسافر رجلا أو امرأة').ok === true
      && floor('ما حكم زكاة الحلي؟', 'زكاة الحلي').ok === true && floor('ما حكم تختم الرجال بالذهب؟', 'حكم تختم الرجال بالذهب').ok === true);
    // the real BW2 turn: the judge marks salmajed 1567 as the direct match (a 2); the floor decides
    {
      const TOOLSD = await esm('lib/free-brain/tools.js');
      const SSED = await esm('lib/finalized-sse-writer.js');
      const ASKD = await esm('api/ask.js');
      const SHAPE = (() => { const S0 = require('./fixtures-speed-wasl-fatwas.json'); for (const k of Object.keys(S0)) { if (!k.includes('/fatwas/search')) continue; const j = JSON.parse(S0[k].body); if (j.results && j.results.length) return j; } return null; })();
      const rec = { audio: { available: false, url: null }, categories: [], collection: { id: 'salmajed:1', kind: 1, name: 'فتاوى' },
        content: { answer: R1567.answer, answerExcerpt: R1567.answer, question: R1567.question, questionExcerpt: R1567.question, type: 'question_answer' },
        id: R1567.fatwa_id, recordHash: R1567.record_sha256, scholar: { id: 'salmajed', name: 'الشيخ سليمان الماجد', shortName: 'سليمان الماجد' },
        source: { canonicalUrl: R1567.canonical_url, retrievedAtUtc: R1567.retrieved_at_utc, url: R1567.source_url }, title: R1567.title, uid: 'salmajed:' + R1567.fatwa_id };
      const searchBody = { ...SHAPE, results: [rec], pagination: { ...SHAPE.pagination, total: 1, totalPages: 1, hasNext: false }, totalsByScholar: { ...SHAPE.totalsByScholar } };
      let curBody = searchBody;
      const replayD = async (u) => {
        const url = String(u);
        const S0 = require('./fixtures-speed-wasl-fatwas.json');
        const e = url.includes('/fatwas/search') ? { status: 200, ct: 'application/json', body: JSON.stringify(curBody) } : (S0[url] || null);
        if (!e) return { ok: false, status: 404, url, headers: { get: () => 'application/json' }, text: async () => '{}', json: async () => ({}) };
        return { ok: true, status: e.status, url, redirected: false, headers: { get: (h) => (String(h).toLowerCase() === 'content-type' ? e.ct : null) }, text: async () => e.body, json: async () => JSON.parse(e.body) };
      };
      const targetD = () => ({ writes: [], ended: 0, headers: {}, statusCode: 200, status(c) { this.statusCode = c; return this; }, setHeader(k, v) { this.headers[k] = v; },
        write(c) { this.writes.push(String(c)); return true; }, end() { this.ended += 1; }, flushHeaders() {} });
      const textD = (t) => t.writes.join('').split('\n\n').filter((l) => l.startsWith('data: ')).map((l) => { try { return JSON.parse(l.slice(6)); } catch { return null; } })
        .filter((x) => x && x.type === 'content_block_delta').map((x) => x.delta.text).join('');
      const BW2D = await esm('lib/before-writing-v2.js');
      const turnD = async (question, markTitle, body = searchBody) => {
        curBody = body;
        const t = targetD();
        const facade = SSED.createFinalizedSseResponse(t, { finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [] }) });
        const out = await BW2D.runBw2Turn({
          question, messages: [{ role: 'user', content: question }], wire: BW2D.createBw2Wire(facade), band: 'adult',
          cards: { buildSourceTag: ASKD.buildSourceTag, buildBookTag: ASKD.buildBookTag, encyclopediaCards: false, max: 3 },
          deps: {
            runTool: (name, input, ctx) => (name === 'search_fatawa' ? TOOLSD.runTool(name, input, { ...ctx, fetchImpl: replayD }) : Promise.resolve({ text: '', added: [], calls: 0 })),
            searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, warmEncyclopedia: () => true,
            ask: async ({ user }) => { const d = {}; for (const m of user.matchAll(/^\[(\d+)\] fatwa: (.*)$/gmu)) d[m[1]] = markTitle && m[2].trim() === markTitle ? 2 : 1; return JSON.stringify({ d }); },
            callWriter: async ({ onText, body }) => { onText('تبيّن الفتوى الحكم [[1]].'); return { stop_reason: 'end_turn', usage: {}, body }; },
          },
        });
        return { out, text: textD(t) };
      };
      const general = await turnD(QJ, R1567.title);
      ok('3.4d-5 the real BW2 turn: the question without its day, the judge marks 1567 a direct match, the floor refuses: no «نص الفتوى», no direct fatwa; the writer answers as before',
        !general.text.includes('نص الفتوى') && general.out.telemetry.directFatwa !== true && general.text.includes('تبيّن الفتوى'), ascii(general.text.slice(0, 80)));
      const same = await turnD('ما حكم الجمع بين الظهر والعصر للمسافر يوم الجمعة؟', R1567.title);
      // re-cut 2026-11-07 (brain35-2 F8; owner decision R8, DIAG2): one brief shape whatever the record's length -- the answer
      // opens the block letter for letter, the question and the answer ride letter for letter inside the «النص الكامل» expansion
      const sameExp = /matn="([A-Za-z0-9+/=]+)"/u.exec(same.text);
      const sameWhole = sameExp ? Buffer.from(sameExp[1], 'base64').toString('utf8') : '';
      // re-cut 2026-11-08 (brain35-5b W1; owner decision 2026-11-08, DIAG4 C5): the fold opens on the answer's BODY -- the opening formulas
      // (the returned greeting here) skipped, stopped before any speaker turn (lib/full-fatwa.js briefAnswerBody) -- letter for letter;
      // the question and the answer still ride whole inside the expansion
      const sameBody = FFW1.briefAnswerBody(R1567.answer);
      const sameFold = same.text.split('<fatwafull')[0];
      ok('3.4d-6 control: the reader who asks it with the day gets the stored fatwa opening the answer\'s BODY letter for letter -- the body above the fold (the opening formulas skipped, stopped before a speaker turn), its question and answer whole in the expansion -- then the explanation (re-cut 2026-11-07, owner decision R8; re-cut 2026-11-08, brain35-5b W1)',
        same.text.startsWith('## نص الفتوى') && same.text.includes('الجواب (مختصرًا):') && sameBody !== R1567.answer && (sameFold.replace(/\s+/gu, '').split(FFW1.BRIEF_ANSWER_HEAD.replace(/\s+/gu, ''))[1] || '').startsWith(sameBody.replace(/\s+/gu, '')) && !sameFold.replace(/\s+/gu, '').includes(R1567.answer.replace(/\s+/gu, ''))
        && sameWhole.replace(/\s+/gu, '').includes(R1567.question.replace(/\s+/gu, '')) && sameWhole.replace(/\s+/gu, '').includes(R1567.answer.replace(/\s+/gu, ''))
        && same.out.telemetry.directFatwa === true, ascii(same.text.slice(0, 80)));
      // FIX 48 item 7 (the owner's decision 8): the real record of the 2 Oct preview's answer 1, binbaz 14896, read from the local fatwa index (read only)
      const R14896 = {
        id: '2a1c8e24c6c20d3d38378d19', title: 'الأيام التي يستحب فيها الصيام',
        question: 'يقول: أرجو ذكر الأيام التي يستحب فيها الصيام، صيام التطوع، جزاكم الله خيرا.',
        answer: 'يستحب للمسلم والمسلمة صيام الإثنين والخميس إذا تيسر ذلك، وستة أيام من شوال في الفطر الأول، ويستحب أيضا صيام عشر ذي الحجة إذا تيسر ذلك من أولها إلى التاسع لغير الحاج، أما الحاج فلا يصوم التاسع، وهو يوم عرفة. وإن صام يوما، وأفطر يوما فهذا أفضل الصيام، ويستحب صيام ثلاثة أيام من كل شهر، وإذا كانت أيام البيض؛ كان أفضل.',
      };
      const QA = 'هل يستحب صيام يوم عرفة؟ وما فضله؟';
      // the record keeps 1567's scholar, host and ids (the host must agree with the scholar for the record to be usable); the TITLE, QUESTION and ANSWER are 14896's own
      const recA = { ...rec, title: R14896.title,
        content: { answer: R14896.answer, answerExcerpt: R14896.answer, question: R14896.question, questionExcerpt: R14896.question, type: 'question_answer' } };
      const bodyA = { ...searchBody, results: [recA] };
      ok('3.4d-7 (item 7) the owner\'s answer 1: the real title and question of binbaz 14896 do not open the answer for «عرفة» (2 of 3 words passed before); the occasion it lacks is named',
        floor(QA, R14896.title).ok === false && FTD.directMatchFloor(QA, R14896.title, R14896.question).ok === false && FTD.directMatchFloor(QA, R14896.title, R14896.question).occasions.join() === 'عرفه'
        && FTD.directMatchFloor(QA, R14896.title).shared === 2 && FTD.directMatchFloor(QA, R14896.title).of === 3, ascii(JSON.stringify(FTD.directMatchFloor(QA, R14896.title, R14896.question))));
      ok('3.4d-8 ...it still opens the answer for the question that names no occasion («ما الأيام التي يستحب فيها الصيام؟»), and when the STORED QUESTION names the occasion',
        FTD.directMatchFloor('ما الأيام التي يستحب فيها الصيام؟', R14896.title, R14896.question).ok === true
        && FTD.directMatchFloor(QA, R14896.title, 'ما فضل صيام يوم عرفة؟ وهل يستحب؟').occasions.length === 0 && FTD.directMatchFloor(QA, R14896.title, 'ما فضل صيام يوم عرفة؟ وهل يستحب؟').ok === true);
      const SIB2 = [
        ['ما حكم صيام يوم عاشوراء؟', 'الأيام التي يستحب فيها الصيام', 'حكم صيام يوم عاشوراء', 'عاشوراء'],
        ['ما فضل صيام شهر شعبان؟', 'فضل صيام التطوع', 'فضل صيام شهر شعبان', 'شعبان'],
        ['هل يجوز صيام يوم الجمعة منفردا؟', 'حكم صيام التطوع منفردا', 'حكم صيام يوم الجمعة منفردا', 'جمعه'],
        ['ما حكم صلاة التراويح في البيت؟', 'حكم صلاة النافلة في البيت', 'حكم صلاة التراويح في البيت', 'تراويح'],
        ['ما حكم قيام ليلة القدر؟', 'فضل قيام الليل', 'فضل قيام ليلة القدر', 'قدر'],
      ];
      for (const [q, general, specific, name] of SIB2) {
        const g = FTD.directMatchFloor(q, general, ''), sp = FTD.directMatchFloor(q, specific, '');
        ok('3.4d-9 sibling «' + ascii(name) + '»: the general fatwa is vetoed for the occasion the reader names, the fatwa that carries it passes',
          g.ok === false && g.occasions.length === 1 && sp.ok === true && sp.occasions.length === 0, ascii(JSON.stringify([g, sp])));
      }
      ok('3.4d-10 «عرفة» and «الوقوف» are one thing: either covers the other, in the title or in the stored question',
        FTD.directMatchFloor('هل يستحب صيام يوم عرفة؟', 'استحباب صيام الوقوف بالحج', '').occasions.length === 0
        && FTD.directMatchFloor('هل يستحب صيام يوم الوقوف؟', 'استحباب صيام عرفة', '').occasions.length === 0
        && FTD.directMatchFloor('هل يستحب صيام يوم عرفة؟', 'استحباب الصيام', 'ما حكم صيام يوم الوقوف').occasions.length === 0);
      ok('3.4d-11 controls: the W3b zakat questions carry no occasion except the Fitr one, whose title carries it; «قدر» as an amount is no occasion; a general question names none',
        floor('ما حكم إخراج زكاة المال عروضا بدل النقود؟', 'حكم إخراج الزكاة من الأقمشة').ok === true && FTD.directMatchFloor('ما حكم إخراج زكاة المال عروضا بدل النقود؟', 'حكم إخراج الزكاة من الأقمشة', '').occasions.length === 0
        && FTD.directMatchFloor('هل يجوز دفع زكاة الفطر نقودا بدل الطعام؟', 'حكم إخراج زكاة الفطر نقوداً', '').ok === true
        && FTD.directMatchFloor('هل تجزئ زكاة الغنم نقدا؟', 'حكم إخراج القيمة في زكاة الغنم', '').ok === true
        && FTD.directMatchFloor('ما قدر نصاب الذهب؟', 'نصاب الذهب', '').occasions.length === 0 && FTD.directMatchFloor('ما حكم قصر الصلاة للمسافر؟', 'حكم قصر الصلاة للمسافر', '').occasions.length === 0);
      const refusedA = await turnD(QA, R14896.title, bodyA);
      ok('3.4d-12 the real BW2 turn: the question about «عرفة», the judge marks 14896 a direct match, the floor refuses: no «نص الفتوى», no direct fatwa; the writer answers as before',
        !refusedA.text.includes('نص الفتوى') && refusedA.out.telemetry.directFatwa !== true && refusedA.text.includes('تبيّن الفتوى'), ascii(refusedA.text.slice(0, 80)));
      const generalA = await turnD('ما الأيام التي يستحب فيها الصيام؟', R14896.title, bodyA);
      ok('3.4d-13 control: the question that names no occasion gets that fatwa letter for letter opening the answer', generalA.text.startsWith('## نص الفتوى') && generalA.out.telemetry.directFatwa === true, ascii(generalA.text.slice(0, 80)));
    }
    // mutant: the veto taken out of the floor (a temp copy beside the module)
    {
      const srcD = fs.readFileSync(path.join(REPO, 'lib/fatwa-title.js'), 'utf8');
      // MOVED BY FIX 48 item 7: the return statement gained the occasion veto; this mutant takes out the CONDITION veto only (` && restricted.length === 0`), as before.
      const seam = ' && restricted.length === 0 && occasions.length === 0,';
      const tmpMod = path.join(REPO, 'lib', '.mut-fatwa-title-34d.mjs');
      try {
        ok('3.4d MUTANT applied (seam found once)', srcD.split(seam).length === 2);
        fs.writeFileSync(tmpMod, srcD.split(seam).join(' && occasions.length === 0,'));
        const M = await import(require('url').pathToFileURL(tmpMod).href + '?m=34d');
        ok('3.4d MUTANT KILLED: without the veto the owner\'s case passes the floor again', M.directMatchFloor(QJ, R1567.title).ok === true && floor(QJ, R1567.title).ok === false);
      } finally { try { fs.rmSync(tmpMod, { force: true }); } catch { /* nothing to clean */ } }
      // item 7's mutants: the occasion veto out; «عرفة» out of the list; «الوقوف» no longer the same thing
      const mutOcc = async (tag, from, to) => {
        const tmp = path.join(REPO, 'lib', '.mut-fatwa-title-item7-' + tag + '.mjs');
        ok('3.4d item 7 MUTANT ' + tag + ' applied (seam found once)', srcD.split(from).length === 2);
        fs.writeFileSync(tmp, srcD.split(from).join(to));
        try { return await import(require('url').pathToFileURL(tmp).href + '?m=' + tag); } finally { try { fs.rmSync(tmp, { force: true }); } catch { /* nothing to clean */ } }
      };
      const QA7 = 'هل يستحب صيام يوم عرفة؟ وما فضله؟';
      const T7 = 'الأيام التي يستحب فيها الصيام';
      const mo1 = await mutOcc('veto-out', ' && restricted.length === 0 && occasions.length === 0,', ' && restricted.length === 0,');
      ok('3.4d item 7 MUTANT KILLED: without the occasion veto the real fatwa of answer 1 opens the answer for «عرفة» again', mo1.directMatchFloor(QA7, T7, '').ok === true && FTD.directMatchFloor(QA7, T7, '').ok === false);
      const mo2 = await mutOcc('arafa-out', "const OCCASION_NAMES = ['عرفة', ", 'const OCCASION_NAMES = [');
      ok('3.4d item 7 MUTANT KILLED: with «عرفة» out of the closed list the answer-1 case passes again', mo2.directMatchFloor(QA7, T7, '').ok === true);
      const mo3 = await mutOcc('same-out', "const OCCASION_SAME = [[stem(normalizeArabic('عرفة')), stem(normalizeArabic('الوقوف'))]];", 'const OCCASION_SAME = [];');
      ok('3.4d item 7 MUTANT KILLED: if «الوقوف» no longer stands for «عرفة» a fatwa on the day of standing is vetoed for the question on «عرفة»',
        mo3.directMatchFloor('هل يستحب صيام يوم عرفة؟', 'استحباب صيام الوقوف بالحج', '').occasions.length === 1 && FTD.directMatchFloor('هل يستحب صيام يوم عرفة؟', 'استحباب صيام الوقوف بالحج', '').occasions.length === 0);
    }
  }

  // ---------------------------------------------------------------- COMPREHENSIVE 3.4b a scholar's choice after a list of schools stands in the view the row puts him in
  // MEASURED on the real atom FC-003903:0125:001 (fixtures-comprehensive-2026-10-02.json, the library's own text): the schools are under «القول الأول», Ibn
  // Rushd al-Jadd under «القول الثاني»; the owner's paragraph «ذهب الحنفية … واختاره ابن رشد الجد» was released and read as if he chose the first view.
  {
    const fs = require('fs');
    const UNITS_B = await esm('lib/bw2-units.js');
    const FXB = require('./fixtures-comprehensive-2026-10-02.json');
    const hB = FXB.arafa_mubarakfuri;
    const mkRow = (text, id) => ({ ref: 1, kind: 'lib_book', recordId: 'lib:' + id, bookTitle: 'كتاب', title: 'كتاب', author: 'مؤلف', locator: 'ج1 · ص1', fullText: text, text });
    const REAL = mkRow(hB.text, hB.atom_id);
    const relB = async (U, rows, writer) => {
      const out = [];
      const r = U.createBw2Releaser({ rows, emit: (p) => { out.push(p); return true; },
        cards: { buildSourceTag: () => null, buildBookTag: (row) => ({ tag: '<book id="' + row.recordId + '"></book>' }), max: 5 } });
      r.push(writer + '\n');
      const st = await r.end();
      return { text: out.join('').replace(/<book[^>]*><\/book>/g, '').trim(), holds: st.holds || {} };
    };
    const FOUR = 'ذهب الحنفية والمالكية والشافعية والحنابلة إلى أن صيام يوم عرفة أفضل من صيام يوم عاشوراء';
    const held = (r) => r.text === '' && r.holds.unsupported_attribution === 1;
    const kept = (r) => r.text.length > 0;
    const b1 = await relB(UNITS_B, [REAL], FOUR + '، واختاره ابن رشد الجد [[1]].');
    const b1b = await relB(UNITS_B, [REAL], FOUR + '، واختاره ابن رشد الجد من المالكية [[1]].');
    const b1c = await relB(UNITS_B, [REAL], 'ذهب الحنفية والمالكية والشافعية إلى أن صيام يوم عرفة أفضل، ورجحه ابن رشد الجد [[1]].');
    ok('3.4b-1 the owner\'s paragraph (the four schools, then «واختاره ابن رشد الجد») is held WHOLE: nothing of it is released, one unsupported_attribution',
      held(b1) && !b1.text.includes('الحنفية'), ascii(JSON.stringify(b1)));
    ok('3.4b-2 ...also with «من المالكية» after his name, with three schools, and with «رجحه» for the verb (siblings)', held(b1b) && held(b1c), ascii(JSON.stringify([b1b, b1c])));
    const b3 = await relB(UNITS_B, [REAL], FOUR + ' [[1]].');
    // ORDER 53 item 2 (row 14): «وهو اختيار X» is read as a credit now, so it is released where the cited row's AUTHOR is the man named (the real row carries its real author; this fixture's placeholder did not) and held where he is not.
    const REAL_AUTHOR = { ...REAL, author: 'المباركفوري' };
    const b4 = await relB(UNITS_B, [REAL_AUTHOR], FOUR + '، وهو اختيار الشيخ المباركفوري [[1]].');
    const b4x = await relB(UNITS_B, [REAL], FOUR + '، وهو اختيار الشيخ المباركفوري [[1]].');
    ok('3.4b-3 a scholar credit bound to the book survives reviewer-attribution', kept(b4x) && !b4x.holds.unsupported_attribution, ascii(JSON.stringify(b4x)));
    ok('3.4b-3 controls: the list of schools alone, and the author\'s own choice («وهو اختيار الشيخ») after it, are released as before', kept(b3) && kept(b4), ascii(JSON.stringify([b3, b4])));
    // synthetic rows of the same shape, in other words
    const SAME = mkRow('القول الأول: صيام يوم عرفة أفضل. وقال به: الحنفية (1) , والمالكية (2) , والشافعية (3) , والحنابلة (4)، واختاره الطحاوي (5). القول الثاني: صيام يوم عاشوراء أفضل. وبه قال: ابن عباس (6).', 'FC-TEST:0001:001');
    const NOMARK = mkRow('ذهب الحنفية والمالكية إلى أن صيام يوم عرفة أفضل، واختاره ابن تيمية (1).', 'FC-TEST:0002:001');
    const OTHER = mkRow('الرأي الأول: يجب على الحنفية والشافعية والحنابلة. الرأي الثاني: لا يجب، قال به المالكية، واختاره ابن عبد البر (3).', 'FC-TEST:0003:001');
    const s1 = await relB(UNITS_B, [SAME], 'ذهب الحنفية والمالكية والشافعية والحنابلة إلى أن صيام يوم عرفة أفضل، واختاره الطحاوي [[1]].');
    const s2 = await relB(UNITS_B, [NOMARK], 'ذهب الحنفية والمالكية إلى أن صيام يوم عرفة أفضل، واختاره ابن تيمية [[1]].');
    const s3 = await relB(UNITS_B, [OTHER], 'ذهب الحنفية والشافعية والحنابلة إلى وجوبه، واختاره ابن عبد البر [[1]].');
    const s4 = await relB(UNITS_B, [OTHER], 'ذهب المالكية والحنفية إلى وجوبه، واختاره ابن عبد البر [[1]].');
    ok('3.4b-4 a row that puts the scholar in the SAME view as the listed schools releases the unit', kept(s1), ascii(JSON.stringify(s1)));
    ok('3.4b-5 a row that does not divide into views cannot place him elsewhere: released as before', kept(s2), ascii(JSON.stringify(s2)));
    ok('3.4b-6 sibling of the owner\'s case in other words («الرأي الأول/الثاني», Ibn Abd al-Barr under the second view): held whole', held(s3) && held(s4), ascii(JSON.stringify([s3, s4])));
    // mutants of a temp copy of the module (beside it, so its relative imports resolve)
    {
      const srcB = fs.readFileSync(path.join(REPO, 'lib/bw2-units.js'), 'utf8');
      const tmpMod = path.join(REPO, 'lib', '.mut-bw2-units-34b.mjs');
      const mutB = async (name, from, to) => {
        ok('3.4b MUTANT ' + name + ' applied (seam found once)', srcB.split(from).length === 2);
        fs.writeFileSync(tmpMod, srcB.split(from).join(to));
        return import(require('url').pathToFileURL(tmpMod).href + '?m=' + name);
      };
      try {
        const m1 = await mutB('no-check', 'if (schools.length >= 2 && choiceMisplaced(', 'if (false && choiceMisplaced(');
        ok('3.4b MUTANT KILLED: without the check the owner\'s paragraph is released again', kept(await relB(m1, [REAL], FOUR + '، واختاره ابن رشد الجد [[1]].')));
        const m2 = await mutB('anywhere', "if (segments.length < 2) { placed = true; break; }", 'placed = true; break;');
        ok('3.4b MUTANT KILLED: a check that ignores the views (the name anywhere in the row) releases it again', kept(await relB(m2, [REAL], FOUR + '، واختاره ابن رشد الجد [[1]].')));
        const m3 = await mutB('schools-one', 'if (schools.length >= 2 && choiceMisplaced(', 'if (schools.length >= 0 && choiceMisplaced(');
        ok('3.4b MUTANT (the threshold of two schools) keeps the owner\'s paragraph held and a one-school unit is the only difference: it holds a one-school choice clause too',
          held(await relB(m3, [REAL], 'ذهب الحنفية إلى أن صيام يوم عرفة أفضل، واختاره ابن رشد الجد [[1]].')) && !held(await relB(UNITS_B, [REAL], 'ذهب الحنفية إلى أن صيام يوم عرفة أفضل، واختاره ابن رشد الجد [[1]].')));
      } finally { try { fs.rmSync(tmpMod, { force: true }); } catch { /* nothing to clean */ } }
    }
  }

  // ---------------------------------------------------------------- JUZFIX the volume named in words (EZIK-SPEED-JUZFIX-ORDER)
  // MEASURED (EZIK-SPEED-JUZPARSE-REPORT-2026-09-28): only the ten single ordinals were volume numbers, and detectPage stepped
  // over the volume word and ONE word after it. So the owner's question 3 ("page 254 of volume fourteen of Majmu' Fatawa Ibn
  // Baz") read volume 4 of a book named "ashar min Majmu' ..." (no_book), and "the twentieth" no volume at all: page 254 of
  // volume 1, shown without a word. Majmu' Fatawa Ibn Baz (FC-004528, 30 volumes) over its recorded pages (pageServer).
  {
    const LS = await esm('lib/lib-service.js');
    const LQ = await esm('lib/lib-quote.js');
    const ASKM = await esm('api/ask.js');
    const gets = [];
    const deps = { readPage: (at) => LS.readLibraryPage(at, { flagValue: 'on', fetchImpl: pageServer(gets) }), buildBookTag: ASKM.buildBookTag };
    const BAZ = '\u0645\u062c\u0645\u0648\u0639 \u0641\u062a\u0627\u0648\u0649 \u0627\u0628\u0646 \u0628\u0627\u0632';
    const askOf = (x) => '\u0627\u0646\u0642\u0644 \u0644\u064a \u0646\u0635 \u0635\u0641\u062d\u0629 254 \u0645\u0646 \u0627\u0644\u062c\u0632\u0621 ' + x + ' \u0645\u0646 ' + BAZ;
    const JIM = '\u062c';
    const SAD = '\u0635';
    const run = async (x) => {
      const d = LQ.detectQuoteRequest(askOf(x));
      gets.length = 0;
      const a = d ? await LQ.answerQuoteRequest(d, deps) : null;
      const head = a && a.text ? a.text.split('\n')[0] : '';
      return { vol: d && d.vol, title: d && d.candidates[0] && d.candidates[0].titleText, outcome: a && a.outcome, book: a && a.book && a.book.id,
        at: a && a.page ? a.page.vol + '/' + a.page.page : null, head, gets: gets.map((u) => u.replace('https://lib.ezik.app/lib/v1/books/FC-004528', '')) };
    };
    const reads = (r, n) => r.vol === n && r.title === BAZ && r.outcome === 'page' && r.book === 'FC-004528' && r.at === n + '/254'
      && r.head.endsWith(JIM + n + ' \u00b7 ' + SAD + '254') && r.gets[0] === '/locate?page=254&vol=' + n;
    const show = (r) => ascii(JSON.stringify({ vol: r.vol, title: r.title, outcome: r.outcome, at: r.at, gets: r.gets.slice(0, 2) }));
    // the parts, folded (as the order's annex gives them)
    const UNITS = ['\u0627\u0644\u0627\u0648\u0644', '\u0627\u0644\u062b\u0627\u0646\u064a', '\u0627\u0644\u062b\u0627\u0644\u062b', '\u0627\u0644\u0631\u0627\u0628\u0639', '\u0627\u0644\u062e\u0627\u0645\u0633', '\u0627\u0644\u0633\u0627\u062f\u0633', '\u0627\u0644\u0633\u0627\u0628\u0639', '\u0627\u0644\u062b\u0627\u0645\u0646', '\u0627\u0644\u062a\u0627\u0633\u0639'];
    const TEN = '\u0627\u0644\u0639\u0627\u0634\u0631';
    const ONE = '\u0627\u0644\u062d\u0627\u062f\u064a';
    const TEEN = '\u0639\u0634\u0631';
    const TENS = ['\u0627\u0644\u0639\u0634\u0631\u0648\u0646', '\u0627\u0644\u062b\u0644\u0627\u062b\u0648\u0646', '\u0627\u0644\u0627\u0631\u0628\u0639\u0648\u0646', '\u0627\u0644\u062e\u0645\u0633\u0648\u0646', '\u0627\u0644\u0633\u062a\u0648\u0646', '\u0627\u0644\u0633\u0628\u0639\u0648\u0646', '\u0627\u0644\u062b\u0645\u0627\u0646\u0648\u0646', '\u0627\u0644\u062a\u0633\u0639\u0648\u0646'];
    const WAW = '\u0648';
    const COMPOUND = [ONE, ...UNITS.slice(1)];
    const r11 = await run(ONE + ' ' + TEEN);
    const r14 = await run(UNITS[3] + ' ' + TEEN);
    const r19 = await run(UNITS[8] + ' ' + TEEN);
    ok('JZa 11-19: "al-hadi ashar", "al-rabi ashar", "al-tasi ashar" are volumes 11, 14, 19; the title stays "Majmu\' Fatawa Ibn Baz"; the page read is that volume\'s page 254',
      reads(r11, 11) && reads(r14, 14) && reads(r19, 19), show(r14));
    const r20 = await run(TENS[0]);
    ok('JZb "al-ishrun" is volume 20: page 254 of volume 20 is read, not page 254 of volume 1 without a word (no locate without a volume)',
      reads(r20, 20) && !r20.gets.includes('/locate?page=254'), show(r20));
    const r24 = await run(UNITS[3] + ' ' + WAW + TENS[0]);
    const d21 = LQ.detectQuoteRequest(askOf(ONE + ' ' + WAW + TENS[0]));
    const r31 = await run(ONE + ' ' + WAW + TENS[1]);
    ok('JZc unit and tens: "al-rabi wal-ishrun" is volume 24 and its page is read; "al-hadi wal-ishrun" is 21 with the title clean; "al-hadi wal-thalathun" (31, past the book\'s 30) is "page not found": no page shown, and volume 1 is never asked',
      reads(r24, 24) && !!d21 && d21.vol === 21 && d21.candidates[0].titleText === BAZ
      && r31.vol === 31 && r31.title === BAZ && r31.outcome === 'page_not_found' && r31.at === null && JSON.stringify(r31.gets) === JSON.stringify(['/locate?page=254&vol=31']),
      ascii(JSON.stringify({ r24: show(r24), d21: d21 && d21.vol, r31: show(r31) })));
    // every form 1-99, composed here from the parts: its value, and the title after it untouched
    const FORMS = [];
    UNITS.forEach((w, i) => FORMS.push([w, i + 1]));
    FORMS.push([TEN, 10]);
    COMPOUND.forEach((u, i) => FORMS.push([u + ' ' + TEEN, 11 + i]));
    TENS.forEach((t, j) => { FORMS.push([t, 20 + 10 * j]); COMPOUND.forEach((u, i) => FORMS.push([u + ' ' + WAW + t, 21 + 10 * j + i])); });
    const wrong = FORMS.filter(([w, n]) => { const d = LQ.detectQuoteRequest(askOf(w)); return !d || d.vol !== n || d.candidates[0].titleText !== BAZ || LQ.volumeOf(LQ.foldArabic(askOf(w))) !== n; });
    ok('JZd every volume 1-99 in words (' + FORMS.length + ' forms: units, ten, 11-19, tens, unit and tens) gives its number, and the title after it is the book\'s',
      FORMS.length === 99 && new Set(FORMS.map(([, n]) => n)).size === 99 && wrong.length === 0, ascii(JSON.stringify(wrong.slice(0, 3).map(([, n]) => n))));
    // controls: the single ordinals as the reader writes them (with the hamza), the digits, and a word after the volume word that is no number
    const rAwwal = await run('\u0627\u0644\u0623\u0648\u0644');
    const r2 = await run(UNITS[1]);
    const r4 = await run(UNITS[3]);
    const r10 = await run(TEN);
    const rIndic = await run('\u0661\u0664');
    const rDigits = await run('14');
    const dNot = LQ.detectQuoteRequest('\u0627\u0646\u0642\u0644 \u0644\u064a \u0646\u0635 \u0635\u0641\u062d\u0629 254 \u0645\u0646 \u0627\u0644\u062c\u0632\u0621 \u0627\u0644\u0645\u0646\u062a\u0642\u0649' + ' \u0645\u0646 ' + BAZ);
    ok('JZe controls: "al-awwal" (with its hamza), "al-thani", "al-rabi", "al-ashir", Arabic-Indic 14 and 14 read as before; a word after the volume word that is no number is still stepped over as one word',
      reads(rAwwal, 1) && reads(r2, 2) && reads(r4, 4) && reads(r10, 10) && reads(rIndic, 14) && reads(rDigits, 14)
      && !!dNot && dNot.vol === null && dNot.candidates[0].titleText === BAZ,
      ascii(JSON.stringify({ a: show(rAwwal), not: dNot && [dNot.vol, dNot.candidates[0].titleText] })));

    // COMPREHENSIVE 3.2 -- the genitive and accusative forms ("min al-juz' al-'ishrin"). MEASURED at bea348b: 0 of the 80 forms whose genitive
    // differs from the nominative (the 8 tens and the 72 unit-and-tens) resolved, and 64 of them read as the FIRST word's number
    // ("al-thani wal-'ishrin" was volume 2, not 22). The 8 tens and the 8 "al-hadi wal-..." were no volume at all.
    const GEN = (t) => t.replace(new RegExp(String.fromCharCode(0x648, 0x646) + '$'), String.fromCharCode(0x64a, 0x646));
    const GEN_FORMS = [];
    TENS.forEach((t, j) => { GEN_FORMS.push([GEN(t), 20 + 10 * j]); COMPOUND.forEach((u, i) => GEN_FORMS.push([u + ' ' + WAW + GEN(t), 21 + 10 * j + i])); });
    const genWrong = GEN_FORMS.filter(([w, n]) => { const d = LQ.detectQuoteRequest(askOf(w)); return !d || d.vol !== n || d.candidates[0].titleText !== BAZ || LQ.volumeOf(LQ.foldArabic(askOf(w))) !== n; });
    ok('JZg every genitive form (' + GEN_FORMS.length + ': the 8 tens and the 72 unit-and-tens) gives its number and leaves the title clean; none reads as its first word',
      GEN_FORMS.length === 80 && new Set(GEN_FORMS.map(([w]) => w)).size === 80 && genWrong.length === 0 && GEN_FORMS.every(([w]) => !FORMS.some(([x]) => x === w)),
      ascii(JSON.stringify(genWrong.slice(0, 3).map(([, n]) => n))));
    const g20 = await run(GEN(TENS[0]));
    const g24 = await run(UNITS[3] + ' ' + WAW + GEN(TENS[0]));
    const g22 = LQ.detectQuoteRequest(askOf(UNITS[1] + ' ' + WAW + GEN(TENS[0])));
    const g40 = await run(GEN(TENS[2]));
    ok('JZh the page path (the volume word, then its number\'s own words): "al-ishrin" reads page 254 of volume 20, "al-rabi wal-ishrin" volume 24, "al-thani wal-ishrin" is 22 (not 2) with the title clean; "al-arba\'in" (40, past the book\'s 30) is page_not_found, never volume 1',
      reads(g20, 20) && reads(g24, 24) && !!g22 && g22.vol === 22 && g22.candidates[0].titleText === BAZ
      && g40.vol === 40 && g40.outcome === 'page_not_found' && g40.at === null && JSON.stringify(g40.gets) === JSON.stringify(['/locate?page=254&vol=40']),
      ascii(JSON.stringify({ g20: show(g20), g24: show(g24), g22: g22 && g22.vol, g40: show(g40) })));
    // books of more than twenty volumes that the library holds (MEASURED 2026-10-02, read-only, on the index ezik-shamela-20260820.db: 36
    // page-numbered or auto books carry 21 or more distinct volumes; 35 of them resolve to themselves behind a genitive volume). Four, by id.
    const BIG = ['FC-006932', 'FC-006440', 'FC-003910', 'FC-000631'];
    const bigBad = [];
    for (const id of BIG) {
      const book = LQ.catalogBook(id);
      for (const [w, n] of [[GEN_FORMS[1][0], 21], [GEN_FORMS[2][0], 22], [GEN(TENS[1]), 30], [GEN_FORMS.find(([, v]) => v === 34)[0], 34]]) {
        const d = book ? LQ.detectQuoteRequest(askOf(w).replace(BAZ, book.title)) : null;
        if (!d || d.vol !== n || d.candidates[0].titleText !== book.title) bigBad.push(id + '/' + n);
      }
    }
    ok('JZi four books of more than twenty volumes that the library holds, asked in the genitive (21, 22, 30, 34): the number is read and the title is the book\'s',
      BIG.every((id) => !!LQ.catalogBook(id)) && bigBad.length === 0, ascii(JSON.stringify(bigBad)));
    // the mutant: the genitive ending taken out of the map again (a temp copy beside the module, so its relative imports resolve)
    {
      const quoteSrc2 = require('fs').readFileSync(path.join(REPO, 'lib/lib-quote.js'), 'utf8');
      const seam = "for (const ten of [t, t.replace(";
      const tmpMod = path.join(REPO, 'lib', '.mut-lib-quote-genitive.mjs');
      try {
        ok('JZj applied: the genitive seam is found once', quoteSrc2.split(seam).length === 2);
        require('fs').writeFileSync(tmpMod, quoteSrc2.split(seam).join('for (const ten of [t, 0 && t.replace('));
        const MUT = await import(require('url').pathToFileURL(tmpMod).href + '?m=gen');
        const mw = GEN_FORMS.filter(([w, n]) => MUT.volumeOf(MUT.foldArabic(askOf(w))) !== n).length;
        ok('JZj KILLED: without the genitive ending in the map, the genitive forms fail again (' + mw + ' of 80 do not read as their number)', mw >= 64);
      } finally { try { require('fs').rmSync(tmpMod, { force: true }); } catch { /* nothing to clean */ } }
    }
  }

  // ---------------------------------------------------------------- ITEM 8-W the open app moves onto a new version by itself
  // MEASURED (EZIK-COMPREHENSIVE-ORDER-2026-10-02, 3.3): sw.js already skipWaiting()s and clients.claim()s, so a new worker takes control
  // of an open page at once, and the page had no controllerchange listener: it kept the old bundle until a hand reload. The logic is cut
  // out of app.jsx (ezikStartAutoUpdate and its two helpers) and DRIVEN here with a fake worker container, fake timers and a fake store.
  {
    const fsu = require('fs');
    const appSrcU = fsu.readFileSync(path.join(REPO, 'app.jsx'), 'utf8');
    const swSrcU = fsu.readFileSync(path.join(REPO, 'sw.js'), 'utf8');
    const from = appSrcU.indexOf('const EZIK_UPDATE_POLL_MS = ');
    const to = appSrcU.indexOf('function useEzikAutoUpdateRoot() {');
    ok('8W0 the update block is found whole in app.jsx, and the root hook calls it', from > 0 && to > from && /\n  useEzikAutoUpdateRoot\(\);\n/.test(appSrcU));
    const cutSrc = from > 0 && to > from ? appSrcU.slice(from, to) : '';
    const load = (src) => new Function(src + '\nreturn { ezikStartAutoUpdate, ezikUpdateIsIdle, ezikTrackAttach, ezikAttachSettled, EZIK_ATTACH_WAITERS, EZIK_UPDATE_BUSY, EZIK_UPDATE_POLL_MS, EZIK_UPDATE_MIN_GAP_MS, EZIK_UPDATE_RECHECK_MS };')();
    const rig = (mod, { controller = {}, busy = {}, stamp = null, visibility = 'visible', t0 = 1000000 } = {}) => {
      let clock = t0;
      const listeners = {};
      const docListeners = {};
      const timers = new Map();
      let timerSeq = 0;
      const updates = [];
      const sw = {
        controller,
        addEventListener(n, fn) { (listeners[n] = listeners[n] || []).push(fn); },
        removeEventListener(n, fn) { listeners[n] = (listeners[n] || []).filter((x) => x !== fn); },
        getRegistration() { return Promise.resolve({ update() { updates.push(clock); return Promise.resolve(); } }); },
      };
      const doc = { visibilityState: visibility,
        addEventListener(n, fn) { (docListeners[n] = docListeners[n] || []).push(fn); },
        removeEventListener(n, fn) { docListeners[n] = (docListeners[n] || []).filter((x) => x !== fn); } };
      const kv = new Map(stamp === null ? [] : [['ezik-update-reloaded-at', String(stamp)]]);
      const store = { getItem: (k) => (kv.has(k) ? kv.get(k) : null), setItem: (k, v) => { kv.set(k, String(v)); } };
      let reloads = 0;
      const b = { loading: false, draft: false, attaching: 0, ...busy };
      const stop = mod.ezikStartAutoUpdate({
        sw, busy: b, store, now: () => clock, doc,
        setTimer: (fn, ms) => { timerSeq += 1; timers.set(timerSeq, { at: clock + ms, fn }); return timerSeq; },
        clearTimer: (id) => { timers.delete(id); },
        reload: () => { reloads += 1; },
      });
      const advance = (ms) => {
        const end = clock + ms;
        for (;;) {
          const due = [...timers.entries()].filter(([, v]) => v.at <= end).sort((x, y) => x[1].at - y[1].at)[0];
          if (!due) break;
          timers.delete(due[0]); clock = Math.max(clock, due[1].at); due[1].fn();
        }
        clock = end;
      };
      return { sw, doc, b, kv, stop, advance, fire: (n = 'controllerchange') => (listeners[n] || []).slice().forEach((fn) => fn({})),
        fireDoc: (n) => (docListeners[n] || []).slice().forEach((fn) => fn({})), reloads: () => reloads, updates, timers, clock: () => clock };
    };
    const M = cutSrc ? load(cutSrc) : null;
    if (M) {
      // 1 update found, then controllerchange: one reload when idle
      { const r = rig(M); r.fire(); ok('8Wa an update takes control while the app is idle: ONE reload, at once, and the time is remembered', r.reloads() === 1 && r.kv.has('ezik-update-reloaded-at')); r.fire(); r.advance(60000); ok('8Wb ...and a second controllerchange on the same page never reloads again', r.reloads() === 1); }
      // 2 first install claiming the page is not an update
      { const r = rig(M, { controller: null }); r.fire(); ok('8Wc a worker taking control of a page that had none (first install) reloads nothing', r.reloads() === 0 && r.timers.size >= 1);
        r.fire(); ok('8Wd ...but the next change, a real update, does', r.reloads() === 1); }
      // 3 busy: deferred, then done at the next idle poll, once
      for (const [name, busy] of [['an answer being written', { loading: true }], ['unsent text or a file in the composer', { draft: true }], ['a file still being read', { attaching: 1 }]]) {
        const r = rig(M, { busy });
        r.fire();
        r.advance(3 * M.EZIK_UPDATE_POLL_MS);
        const during = r.reloads();
        r.b.loading = false; r.b.draft = false; r.b.attaching = 0;
        r.advance(M.EZIK_UPDATE_POLL_MS);
        const after = r.reloads();
        r.advance(10 * M.EZIK_UPDATE_POLL_MS);
        ok('8We ' + name + ': no reload while it lasts (after 3 polls), ONE reload at the next idle poll, none after', during === 0 && after === 1 && r.reloads() === 1, JSON.stringify({ during, after, end: r.reloads() }));
      }
      // VOICE7-R (2027-01-01): the voice at work is the fifth fact (a call, the microphone button, a reply read aloud)
      { const r = rig(M, { busy: { voice: true } }); r.fire(); r.advance(3 * M.EZIK_UPDATE_POLL_MS); const during = r.reloads(); r.b.voice = false; r.advance(M.EZIK_UPDATE_POLL_MS); const after = r.reloads(); r.advance(10 * M.EZIK_UPDATE_POLL_MS);
        ok('8Wp VOICE7-R the voice at work (a call, the microphone button, a reply read aloud): no reload while it lasts (after 3 polls), ONE reload at the next idle poll, none after', during === 0 && after === 1 && r.reloads() === 1, JSON.stringify({ during, after, end: r.reloads() })); }
      ok('8Wq VOICE7-R idle reads the voice, and the four facts before it answer as they did', M.ezikUpdateIsIdle({ loading: false, draft: false, attaching: 0, forms: 0, voice: true }) === false
        && M.ezikUpdateIsIdle({ loading: false, draft: false, attaching: 0, forms: 0, voice: false }) === true && M.ezikUpdateIsIdle({ loading: true, voice: false }) === false && M.ezikUpdateIsIdle({ draft: true, voice: false }) === false
        && M.ezikUpdateIsIdle({ attaching: 1, voice: false }) === false && M.ezikUpdateIsIdle({ forms: 1, voice: false }) === false && M.EZIK_UPDATE_BUSY.voice === false);
      ok('8Wr VOICE7-R the busy mirror holds the voice: the call\'s screen, the microphone button (recording, its permission asked, its text on the way), and the reply that speakReply is reading',
        /voiceAtWorkRef\.current = screen === 'call' \|\| isListening \|\| dictWait;\n\s+markVoiceBusy\(\);/.test(appSrcU)
        && /EZIK_UPDATE_BUSY\.voice = voiceAtWorkRef\.current \|\| !!dictAskRef\.current \|\| !!dictNowRef\.current\n\s+\|\| \(voiceReadingRef\.current !== 0 && voiceReadingRef\.current === sequenceIdRef\.current\);/.test(appSrcU)
        && /setIsSpeaking\(true\);\n\s+voiceReadingRef\.current = myId; markVoiceBusy\(\);/.test(appSrcU) && /sequenceIdRef\.current\+\+;\n\s+takeAudioFocus\(\);\n\s+setIsSpeaking\(false\);\n\s+voiceReadingRef\.current = 0; markVoiceBusy\(\);/.test(appSrcU)
        && /const ask = dictAskRef\.current = \{ off: false \};\n\s+markVoiceBusy\(\);/.test(appSrcU) && /if \(dictAskRef\.current === ask\) dictAskRef\.current = null; markVoiceBusy\(\); \}/.test(appSrcU));
      // 4 once: the loop guard across a reload (the stamp in the session), and a stamp that is old enough
      { const r = rig(M, { stamp: 1000000 - 5000 }); r.fire(); ok('8Wf a reload 5 s ago (a page that has just come back from one): refused, no loop', r.reloads() === 0); }
      { const r = rig(M, { stamp: 1000000 - M.EZIK_UPDATE_MIN_GAP_MS - 1 }); r.fire(); ok('8Wg a reload long ago: a new version reloads again (once per version)', r.reloads() === 1); }
      // 5 dispose
      { const r = rig(M, { busy: { loading: true } }); r.fire(); r.stop(); r.b.loading = false; r.advance(5 * M.EZIK_UPDATE_POLL_MS); r.fire(); ok('8Wh after the page unmounts nothing reloads and no timer is left', r.reloads() === 0 && r.timers.size === 0); }
      // 6 the update check
      { const r = rig(M); r.advance(M.EZIK_UPDATE_RECHECK_MS + 1); r.fireDoc('visibilitychange'); await Promise.resolve(); await Promise.resolve();
        const n1 = r.updates.length; r.fireDoc('visibilitychange'); await Promise.resolve(); await Promise.resolve();
        ok('8Wi a visible page asks the registration for an update, at most once per ten minutes', n1 >= 1 && r.updates.length === n1, JSON.stringify({ n1, n2: r.updates.length })); }
      { const r = rig(M, { visibility: 'hidden' }); r.advance(M.EZIK_UPDATE_RECHECK_MS * 2); r.fireDoc('visibilitychange'); await Promise.resolve(); ok('8Wj a hidden page asks nothing', r.updates.length === 0); }
      // 7 the pure parts
      ok('8Wk idle is exactly "no answer, no draft, no file being read"', M.ezikUpdateIsIdle({ loading: false, draft: false, attaching: 0 }) === true
        && M.ezikUpdateIsIdle({ loading: true, draft: false, attaching: 0 }) === false && M.ezikUpdateIsIdle({ loading: false, draft: true, attaching: 0 }) === false
        && M.ezikUpdateIsIdle({ loading: false, draft: false, attaching: 1 }) === false && M.ezikUpdateIsIdle(null) === false);
      // UI-LIB 44-5: an editor holding input the reader has not saved (Settings' fields among them) keeps the page busy too
      ok('8Wk2 an editor with unsaved input keeps the page busy (forms), and Settings raises it',
        M.ezikUpdateIsIdle({ loading: false, draft: false, attaching: 0, forms: 1 }) === false && M.ezikUpdateIsIdle({ loading: false, draft: false, attaching: 0, forms: 0 }) === true
        && /\n  useEzikUnsavedForm\(!!\(pfDirty\.current\.name \|\| pfDirty\.current\.gender \|\| pfDirty\.current\.year\) \|\| pin1 !== '' \|\| pin2 !== ''\);/.test(appSrcU));
      { let release; const p = new Promise((res) => { release = res; });
        const tracked = M.ezikTrackAttach(p);
        const mid = M.EZIK_UPDATE_BUSY.attaching;
        release('x'); const v = await tracked;
        let rejected = false; await M.ezikTrackAttach(Promise.reject(new Error('x'))).catch(() => { rejected = true; });
        ok('8Wl the attach tracker is busy while a file is read and clear when it settles, by value or by failure', mid === 1 && v === 'x' && rejected && M.EZIK_UPDATE_BUSY.attaching === 0); }
      // 8 the shape: the picker is tracked, the busy mirror reads the three things, sw.js's own lines are as they were
      ok('8Wm the picker is wrapped by the tracker and the JSX handler name is unchanged', /const onPickImage = \(e\) => ezikTrackAttach\(pickImageNow\(e\)\);/.test(appSrcU) && /onChange=\{onPickImage\}/.test(appSrcU));
      ok('8Wn the busy mirror reads the answer in flight, the composer text and the pending file',
        /EZIK_UPDATE_BUSY\.loading = !!isLoading \|\| streamingText !== null;\n\s+EZIK_UPDATE_BUSY\.draft = input\.trim\(\) !== '' \|\| !!pendingImage;/.test(appSrcU));
      ok('8Wo sw.js is untouched by this item: its two lines stay (CACHE name, the ?v= pair -- 7, moved to 8 by item 38, to 9 by its addendum 3 and to 10 by UI-LIB 43-2 -- skipWaiting and claim)', /'\/mushaf-lab\/app\.js\?v=10',\n\s+'\/mushaf-lab\/style\.css\?v=10',/.test(swSrcU)
        && swSrcU.includes('self.skipWaiting();') && swSrcU.includes('self.clients.claim()') && /^const IDLE = \[/m.test(swSrcU));
      // ---- 3.4i a message sent while its file is still being read goes WITH the file (the owner's answer 10)
      // MEASURED by reading sendMessage and by the owner's own sequence: it read pendingImage from its render closure and cleared it at the press; the file's
      // chip appeared a moment later, so the NEXT message («اقصد هذا») carried it. The wait and the ref are cut out and driven here; the wiring is pinned in source.
      {
        const log = [];
        const idle = M.ezikAttachSettled();
        let idleDone = false;
        idle.then(() => { idleDone = true; });
        await Promise.resolve();
        ok('3.4i-1 nothing being read: a send does not wait at all (resolved at once, no waiter left)', idleDone === true && M.EZIK_ATTACH_WAITERS.length === 0);
        let release;
        const reading = M.ezikTrackAttach(new Promise((res) => { release = res; }).then(() => { log.push('file-ready'); }));
        const waiting = M.ezikAttachSettled(5000).then(() => { log.push('send-goes'); });
        log.push('send-pressed');
        await Promise.resolve();
        const midLog = log.join(',');
        release();
        await reading;
        await waiting;
        ok('3.4i-2 a file being read: the press waits, and the send goes only AFTER the file is ready (press, ready, send), with the waiter released',
          midLog === 'send-pressed' && log.join(',') === 'send-pressed,file-ready,send-goes' && M.EZIK_ATTACH_WAITERS.length === 0 && M.EZIK_UPDATE_BUSY.attaching === 0, log.join(','));
        let rej;
        const failing = M.ezikTrackAttach(new Promise((_, no) => { rej = no; }));
        const waitingF = M.ezikAttachSettled(5000);
        rej(new Error('unreadable'));
        let failedSeen = false;
        await failing.catch(() => { failedSeen = true; });
        await waitingF;
        ok('3.4i-3 a file that cannot be read still releases the press (the reader was told by the picker; the message goes without it)', failedSeen && M.EZIK_UPDATE_BUSY.attaching === 0 && M.EZIK_ATTACH_WAITERS.length === 0);
        let r1, r2;
        const a1 = M.ezikTrackAttach(new Promise((res) => { r1 = res; }));
        const a2 = M.ezikTrackAttach(new Promise((res) => { r2 = res; }));
        let two = false;
        const w2 = M.ezikAttachSettled(5000).then(() => { two = true; });
        r1(); await a1; await Promise.resolve();
        const afterFirst = two;
        r2(); await a2; await w2;
        ok('3.4i-4 two files being read: the press waits for the LAST one', afterFirst === false && two === true);
        const stuck = M.ezikTrackAttach(new Promise(() => {}));
        const t0 = Date.now();
        await M.ezikAttachSettled(30);
        ok('3.4i-5 a file that never finishes does not hold the press for ever: it goes after the bound, and the waiter list is clean', Date.now() - t0 >= 25 && M.EZIK_ATTACH_WAITERS.length === 0);
        void stuck;
        M.EZIK_UPDATE_BUSY.attaching = 0;
        // the wiring in source
        const sendAt = appSrcU.indexOf('const sendMessage = async (');
        const sendBody = sendAt > 0 ? appSrcU.slice(sendAt, sendAt + 6000) : '';
        ok('3.4i-6 sendMessage waits for a file being read, once (a second press while waiting is the same turn), then reads the attachment from the ref',
          /if \(!repeat && EZIK_UPDATE_BUSY\.attaching > 0\) \{\s+if \(attachWaitRef\.current\) return;\s+attachWaitRef\.current = true;\s+try \{ await ezikAttachSettled\(\); \} finally \{ attachWaitRef\.current = false; \}\s+\}\s+const attached = repeat \? null : \(pendingImageRef\.current \|\| pendingImage\);/.test(sendBody)
          && /if \(attached && !repeat\) \{/.test(sendBody) && !/pendingImage\.(?:kind|data|name|media_type)/.test(sendBody));
        ok('3.4i-7 every writer of the attachment goes through one setter that sets the ref and the state together; the only raw setState is that setter',
          /const setPendingFile = \(value\) => \{ pendingImageRef\.current = value; setPendingImage\(value\); \};/.test(appSrcU)
          && (appSrcU.match(/setPendingImage\(/g) || []).length === 1 && (appSrcU.match(/setPendingFile\(/g) || []).length >= 7);
      }
      // mutants of the cut text, each applied once and each killed
      const mutate = (name, a, b) => { ok('8WM applied ' + name + ' (seam found once)', cutSrc.split(a).length === 2); return load(cutSrc.split(a).join(b)); };
      { const m = mutate('no busy check', 'if (!ezikUpdateIsIdle(busy)) { pollTimer = setTimer(attempt, EZIK_UPDATE_POLL_MS); return; }', '');
        const r = rig(m, { busy: { loading: true } }); r.fire(); ok('8WM1 KILLED: without the busy check the page reloads under an answer', r.reloads() === 1); }
      { const m = mutate('first install counts', 'if (!hadController) { hadController = true; return; }', '');
        const r = rig(m, { controller: null }); r.fire(); ok('8WM2 KILLED: without the first-install test a first visit reloads', r.reloads() === 1); }
      { const m = mutate('send never waits', "if (!(EZIK_UPDATE_BUSY.attaching > 0)) return Promise.resolve();", 'return Promise.resolve();');
        let rel; const rd = m.ezikTrackAttach(new Promise((res) => { rel = res; })); let went = false;
        m.ezikAttachSettled(5000).then(() => { went = true; }); await Promise.resolve();
        ok('8WM4 KILLED: a send that never waits goes while the file is still being read (the owner\'s answer 10)', went === true); rel(); await rd; }
      { const m = mutate('no loop guard', 'if (last && now() - last >= 0 && now() - last < EZIK_UPDATE_MIN_GAP_MS) { pending = false; return; }', '');
        const r = rig(m, { stamp: 1000000 - 5000 }); r.fire(); ok('8WM3 KILLED: without the stored time two workers could loop the page', r.reloads() === 1); }
    }
  }

  // ---------------------------------------------------------------- W6B B5 the lessons under the answer are the lessons it rests on (K4)
  // MEASURED (W4GAP K4): the «دروسٌ ذاتُ صلة» block was a second search of its own on the answer's first 400 characters, and
  // never the lessons the answer cited (question 7: block binbaz 31529, 2804, 9092; cited salmajed 3554, 4049, 2026). The
  // server now sends with the answer the lesson rows the writer cited, then those the judge kept, at most three, as one
  // `ezik_lessons` frame (lib/finalized-sse-writer.js); the client draws the block from them (its whitelist ezikLessonRows,
  // cut out of app.jsx and run). The real runBw2Turn over the real facade, whose context carries what the turn reports.
  {
    const fsx = require('fs');
    const SSE = await esm('lib/finalized-sse-writer.js');
    const appSrc = fsx.readFileSync(path.join(REPO, 'app.jsx'), 'utf8');
    const rowsFrom = appSrc.indexOf('function ezikLessonRows(hits) {');
    const rowsSrc = rowsFrom < 0 ? '' : appSrc.slice(rowsFrom, appSrc.indexOf('\n}\n', rowsFrom) + 3);
    const ezikLessonRows = rowsSrc ? new Function('const EZIK_LESSONS_MAX = 3;\n' + rowsSrc + '\nreturn ezikLessonRows;')() : () => [];
    const target = () => ({ writes: [], ended: 0, headers: {}, statusCode: 200, headersSent: false,
      write(c) { this.headersSent = true; this.writes.push(String(c)); return true; }, end() { this.ended += 1; return this; },
      status(c) { this.statusCode = c; return this; }, setHeader(k, v) { this.headers[String(k).toLowerCase()] = v; return this; },
      getHeader(k) { return this.headers[String(k).toLowerCase()]; }, flushHeaders() { this.headersSent = true; },
      once() { return this; }, on() { return this; }, removeListener() { return this; } });
    const framesOf = (writes) => writes.join('').split('\n\n').filter((f) => f.startsWith('data: '))
      .map((f) => { try { return JSON.parse(f.slice(6)); } catch { return null; } }).filter(Boolean);
    const Q = 'ما حكم إخراج زكاة المال عروضا بدل النقود؟ وما أقوال المذاهب فيها؟';
    const rec = { id: 'E1', term: 'القيمة', part: 23, snippet: 'ذهب الحنفية إلى جواز إخراج القيمة في الزكاة.', text: 'ذهب الحنفية إلى جواز إخراج القيمة في الزكاة.' };
    const L1 = { title: 'زكاة العروض - الدرس الأول', url: 'https://lessons.example/l1', publisher: 'خالد المصلح' };
    const L2 = { title: 'إخراج القيمة في الزكاة', url: 'https://lessons.example/l2', publisher: 'سعد الخثلان' };
    const turn = async (writer, lessons, extra = {}) => {
      const t = target();
      const ctx = {};
      const facade = SSE.createFinalizedSseResponse(t, { finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [] }), context: () => ctx });
      const out = await BW2.runBw2Turn({
        question: Q, messages: [{ role: 'user', content: Q }], wire: BW2.createBw2Wire(facade), lessonsToken: lessons.length ? 'tk-les' : '',
        continueWhenNotCovered: false, onLessonRows: (rows) => { ctx.lessonRows = rows; }, ...extra,
        deps: {
          runTool: async (name, input, c) => {
            if (name === 'search_lessons') for (const l of lessons) c.table.add({ kind: 'lesson', title: l.title, url: l.url, publisher: l.publisher, text: l.title });
            return { text: '', added: [], calls: 1 };
          },
          searchStoredCorpus: async () => ({ records: [rec] }), encyclopediaReady: () => true, warmEncyclopedia: () => true,
          ask: async ({ user }) => { const d = {}; for (const m of user.matchAll(/^\[(\d+)\] /gmu)) d[m[1]] = 1; return JSON.stringify({ d }); },
          callWriter: async ({ onText }) => { onText(writer); return { stop_reason: 'end_turn', usage: {} }; },
        },
      });
      const frames = framesOf(t.writes);
      return { out, frames, lessons: frames.filter((f) => f.type === 'ezik_lessons'), text: frames.filter((f) => f.type === 'content_block_delta').map((f) => f.delta.text).join('') };
    };
    // Refs are pinned in candidate order: the encyclopedia row [[1]], then the two lessons [[2]] and [[3]]; the writer cites L2.
    const a = await turn('ذهب الحنفية إلى جواز إخراج القيمة في الزكاة [[1]].\nوبسط ذلك الشيخ في درس إخراج القيمة في الزكاة [[3]].', [L1, L2]);
    const drawn = a.lessons.length === 1 ? ezikLessonRows(a.lessons[0].rows) : [];
    ok('W6B5a an answer citing a lesson shows it in the block: the cited lesson first, then the one the judge kept, and the client\'s whitelist draws both',
      a.text.includes('ذهب الحنفية') && a.lessons.length === 1 && drawn.length === 2 && drawn[0].url === L2.url && drawn[1].url === L1.url
      && drawn[0].title === L2.title && drawn[0].scholar === L2.publisher && !!rowsSrc,
      ascii(JSON.stringify({ frames: a.frames.map((f) => f.type), rows: a.lessons.map((f) => f.rows) })));
    const b = await turn('ذهب الحنفية إلى جواز إخراج القيمة في الزكاة [[1]].', []);
    ok('W6B5b an answer with no lesson shows no block: no lessons frame', b.text.includes('ذهب الحنفية') && b.lessons.length === 0,
      ascii(JSON.stringify(b.frames.map((f) => f.type))));
    const d = await turn((await esm('lib/bw2-units.js')).BW2_NOT_COVERED_MARKER, [L1, L2]);
    ok('W6B5d a not-covered reply shows none, though the judge kept two lessons', d.text.includes(BW2.BW2_NOT_COVERED) && d.lessons.length === 0,
      ascii(JSON.stringify(d.frames.map((f) => f.type))));
    ok('W6B5e the frame carries three fields a row, at most three rows, and nothing of a lesson but its title, link and scholar',
      typeof SSE.lessonFrameRows === 'function' && JSON.stringify(SSE.lessonFrameRows([...[1, 2, 3, 4].map((i) => ({ kind: 'lesson', title: 't' + i, url: 'https://x/' + i, publisher: 'p', text: 'SECRET', score: 9 })), { kind: 'fatwa', title: 'f', url: 'https://f' }]))
        === JSON.stringify([1, 2, 3].map((i) => ({ title: 't' + i, url: 'https://x/' + i, scholar_id: 'p' }))));
  }

  // ---------------------------------------------------------------- W7 (WASL) the letter test, a standing case
  // Bada'i al-Sana'i 2:73 through every door that brings text equals the library's page letter for letter: (1) the /search
  // door (lib/lib-service.js searchLibrary through the gated runner) over the six atoms that cover it -- the service's own
  // reply, cut in process from the local index copy (FC-003532:0150:006..011, fixtures-speed-wasl-atoms.json); atoms
  // overlap at their seams, so they are joined on their overlaps and compared without whitespace (the atoms break lines
  // where the page has spaces); (2) the page reader (readLibraryPage), byte for byte. The original is the live page
  // (fixtures-speed-wasl-pages.json, 5,989 characters).
  {
    const ATOMS = require('./fixtures-speed-wasl-atoms.json');
    const PAGES = require('./fixtures-speed-wasl-pages.json');
    const TOOLS = await esm('lib/free-brain/tools.js');
    const LS = await esm('lib/lib-service.js');
    const pageUrl = 'https://lib.ezik.app/lib/v1/books/FC-003532/pages?from=396&count=1';
    const original = JSON.parse(PAGES[pageUrl].body).pages[0].body;
    const jsonReply = (u, body) => ({ ok: true, status: 200, url: String(u), redirected: false, headers: { get: (h) => (String(h).toLowerCase() === 'content-type' ? 'application/json' : null) }, text: async () => body, json: async () => JSON.parse(body) });
    const door = await TOOLS.runTool('search_library', { query: 'القيمه صدقه الفطر' }, {
      table: TOOLS.createEvidenceTable(), spend: [], degraded: [], libFlagValue: 'on', libToken: 'tk-wasl-1', resultCap: 10, maxCharsPerHit: 2000, keepFullText: true,
      fetchImpl: async (u) => jsonReply(u, JSON.stringify(ATOMS)),
    });
    const letters = (x) => String(x || '').replace(/\s+/gu, '');
    let merged = '';
    for (const row of door.added) {
      const a = letters(row.fullText || row.text);
      let k = Math.min(a.length, merged.length);
      while (k > 0 && !merged.endsWith(a.slice(0, k))) k -= 1;
      merged += a.slice(k);
    }
    const P = letters(original);
    const at = merged.indexOf(P.slice(0, 200));
    ok('W7a Bada\'i 2:73 through the /search door: the six atoms, joined on their overlaps, carry the page letter for letter from its first letter to its last',
      door.added.length === 6 && original.length === 5989 && at > 0 && merged.slice(at) === P, ascii(JSON.stringify({ rows: door.added.length, at, merged: merged.length, page: P.length })));
    // SPEED W6B B4: the reader asks for a printed page's records eight at a time; the recorded records answer any range.
    const read = await LS.readLibraryPage({ bookId: 'FC-003532', page: 73, vol: 2 }, { flagValue: 'on', fetchImpl: pageServer() });
    ok('W7b ...and through the page reader, byte for byte', read.ok && read.page.body === original && read.page.vol === 2 && read.page.page === 73);
  }

  // ---------------------------------------------------------------- P10 (PIPES2 fix 2) round 7, question 5
  {
    const Q7_5 = '\u0645\u0627 \u062d\u0643\u0645 \u062a\u062f\u0627\u0648\u0644 \u0627\u0644\u0639\u0645\u0644\u0627\u062a \u0627\u0644\u0645\u0634\u0641\u0631\u0629 \u0645\u062b\u0644 \u0627\u0644\u0628\u062a\u0643\u0648\u064a\u0646\u061f';
    const HEAD2 = '\u062a\u062f\u0627\u0648\u0644 \u0627\u0644\u0639\u0645\u0644\u0627\u062a';
    const t5 = BW2.issueTerms(Q7_5);
    ok('P10a "mithl" (such as) is not an issue word: no fatwa query and no library query carries it',
      !t5.includes('\u0645\u062b\u0644') && BW2.fatwaQueries(Q7_5).every((q) => !q.split(' ').includes('\u0645\u062b\u0644')) && !BW2.libraryQuery(Q7_5).split(' ').includes('\u0645\u062b\u0644'),
      ascii(JSON.stringify(BW2.fatwaQueries(Q7_5))));
    const fatwaRun = async (answering) => {
      const asked = [];
      const runTool = async (name, input, ctx) => {
        if (name !== 'search_fatawa') return { text: '', added: [], calls: 0 };
        asked.push(input.query);
        if (answering(input.query)) ctx.table.add({ kind: 'fatwa', title: 'fatwa ' + input.query, url: 'https://binbaz.org.sa/fatwas/' + asked.length, passage: input.query });
        return { text: '', added: [], calls: 1 };
      };
      const g = await BW2.gatherBw2({ question: Q7_5, budgetMs: 800, deps: { runTool, searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true } });
      return { asked, rows: g.results.fatwa };
    };
    const none = await fatwaRun((q) => q === HEAD2);
    ok('P10b question 5: both fatwa queries return nothing, so the issue\'s first two words are asked once, and their fatwa reaches the judge',
      none.asked.length === 3 && none.asked[2] === HEAD2 && none.rows.length === 1 && BW2.narrowFatwaQuery(Q7_5) === HEAD2, ascii(JSON.stringify(none)));
    const some = await fatwaRun(() => true);
    ok('P10c a fatwa from the first queries: no retry; a two-word issue has no narrower query',
      some.asked.length === 2 && BW2.narrowFatwaQuery('\u0635\u0644\u0627\u0629 \u0627\u0644\u062e\u0648\u0641') === '', ascii(JSON.stringify(some.asked)));
  }

  // ---------------------------------------------------------------- P13 (PIPES2 fix 5) round 7, question 6
  {
    let SCH = null;
    try { SCH = await esm('lib/bw2-scholar.js'); } catch { SCH = null; }
    const Q6 = '\u0645\u0627 \u0631\u0623\u064a \u0627\u0644\u0625\u0645\u0627\u0645 \u0627\u0628\u0646 \u0642\u062f\u0627\u0645\u0629 \u0641\u064a \u062d\u0643\u0645 \u0635\u0644\u0627\u0629 \u0627\u0644\u062c\u0645\u0627\u0639\u0629\u061f';
    const name = (q) => (SCH ? SCH.scholarNameOf(q) : null);
    ok('P13a the scholar named: question 6, round 6\'s question 21 and its siblings name him; "the Hanbalis", "the scholars" and a ruling question name nobody',
      name(Q6) === '\u0627\u0628\u0646 \u0642\u062f\u0627\u0645\u0647' && name('\u0645\u0627 \u0631\u0623\u064a \u0627\u0644\u0625\u0645\u0627\u0645 \u0627\u0628\u0646 \u062a\u064a\u0645\u064a\u0629 \u0641\u064a \u0637\u0644\u0627\u0642 \u0627\u0644\u062b\u0644\u0627\u062b \u0628\u0644\u0641\u0638 \u0648\u0627\u062d\u062f\u061f') === '\u0627\u0628\u0646 \u062a\u064a\u0645\u064a\u0647'
      && name('\u0645\u0627 \u0642\u0648\u0644 \u0634\u064a\u062e \u0627\u0644\u0625\u0633\u0644\u0627\u0645 \u0627\u0628\u0646 \u062a\u064a\u0645\u064a\u0629 \u0641\u064a \u0627\u0644\u0637\u0644\u0627\u0642 \u0627\u0644\u062b\u0644\u0627\u062b \u0641\u064a \u0645\u062c\u0644\u0633 \u0648\u0627\u062d\u062f\u061f') === '\u0627\u0628\u0646 \u062a\u064a\u0645\u064a\u0647' && name('\u0645\u0627 \u0631\u0623\u064a \u0627\u0628\u0646 \u0627\u0644\u0642\u064a\u0645 \u0641\u064a \u0627\u0644\u0637\u0644\u0627\u0642 \u0628\u0627\u0644\u062b\u0644\u0627\u062b \u0628\u0643\u0644\u0645\u0629 \u0648\u0627\u062d\u062f\u0629\u061f') === '\u0627\u0628\u0646 \u0627\u0644\u0642\u064a\u0645'
      && name('\u0645\u0627 \u062d\u0643\u0645 \u0635\u0644\u0627\u0629 \u0627\u0644\u062c\u0645\u0627\u0639\u0629 \u0639\u0646\u062f \u0627\u0644\u062d\u0646\u0627\u0628\u0644\u0629\u061f') === '' && name('\u0645\u0627 \u0631\u0623\u064a \u0627\u0644\u0639\u0644\u0645\u0627\u0621 \u0641\u064a \u0627\u0644\u062a\u0635\u0648\u064a\u0631\u061f') === '' && name('\u0645\u0627 \u062d\u0643\u0645 \u0627\u0644\u062a\u0635\u0648\u064a\u0631 \u0627\u0644\u0641\u0648\u062a\u0648\u063a\u0631\u0627\u0641\u064a\u061f') === '',
      ascii(JSON.stringify([name(Q6)])));
    const CAT = [['FC-B', '\u0643\u062a\u0627\u0628 \u0641\u064a \u0627\u0644\u0631\u062f', '\u0627\u0628\u0646 \u0642\u062f\u0627\u0645\u0629', 'turath', 0, 1], ['FC-C', '\u0643\u062a\u0627\u0628 \u062d\u062f\u064a\u062b', '\u0627\u0628\u0646 \u0628\u0627\u0632', 'turath', 0, 0],
      ['FC-003727', '\u0627\u0644\u0645\u063a\u0646\u064a \u0644\u0627\u0628\u0646 \u0642\u062f\u0627\u0645\u0629', '\u0627\u0644\u0645\u0642\u062f\u0633\u064a\u060c \u0645\u0648\u0641\u0642 \u0627\u0644\u062f\u064a\u0646', 'turath', 0, 0], ['FC-003728', '\u0627\u0644\u0645\u0642\u0646\u0639 \u0641\u064a \u0641\u0642\u0647 \u0627\u0644\u0625\u0645\u0627\u0645 \u0623\u062d\u0645\u062f', '\u0645\u0648\u0641\u0642 \u0627\u0644\u062f\u064a\u0646 \u0627\u0628\u0646 \u0642\u062f\u0627\u0645\u0629', 'turath', 0, 0]];
    const ids = SCH ? SCH.scholarBookIds('\u0627\u0628\u0646 \u0642\u062f\u0627\u0645\u0647', CAT) : [];
    ok('P13b his books: by the author field first, then a title that carries him (al-Mughni); another author and a blocked book are not his',
      JSON.stringify(ids) === JSON.stringify(['FC-003728', 'FC-003727']), ascii(JSON.stringify(ids)));
    const libCalls = async (question, found) => {
      const calls = [];
      const runTool = async (tool, input, ctx) => {
        if (tool === 'search_library') {
          calls.push({ query: input.query, books: Array.isArray(ctx.bookIds) ? ctx.bookIds.join(',') : '' });
          if (Array.isArray(ctx.bookIds) && ctx.bookIds.includes('FC-003727')) ctx.table.add({ kind: 'lib_book', title: '\u0627\u0644\u0645\u063a\u0646\u064a', bookTitle: '\u0627\u0644\u0645\u063a\u0646\u064a \u0644\u0627\u0628\u0646 \u0642\u062f\u0627\u0645\u0629', text: '\u0627\u0644\u062c\u0645\u0627\u0639\u0629 \u0648\u0627\u062c\u0628\u0629 \u0644\u0644\u0635\u0644\u0648\u0627\u062a \u0627\u0644\u062e\u0645\u0633' });
        }
        return { text: '', added: [], calls: 1 };
      };
      const g = await BW2.gatherBw2({ question, libFlagValue: 'on', libToken: 't', budgetMs: 800,
        deps: { runTool, searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, scholarBooksOf: async () => found } });
      return { calls, rows: g.results.library };
    };
    const c = await libCalls(Q6, { name: '\u0627\u0628\u0646 \u0642\u062f\u0627\u0645\u0647', bookIds: ['FC-003727'] });
    ok('P13c question 6: his books are asked the issue without his name ("salat al-jama\'a"), and al-Mughni\'s row reaches the judge',
      c.calls.some((x) => x.books === 'FC-003727' && x.query === '\u0635\u0644\u0627\u0647 \u0627\u0644\u062c\u0645\u0627\u0639\u0647') && c.rows.some((r) => r.bookTitle === '\u0627\u0644\u0645\u063a\u0646\u064a \u0644\u0627\u0628\u0646 \u0642\u062f\u0627\u0645\u0629'),
      ascii(JSON.stringify(c.calls)));
    const d = await libCalls('\u0645\u0627 \u062d\u0643\u0645 \u0635\u0644\u0627\u0629 \u0627\u0644\u062c\u0645\u0627\u0639\u0629\u061f', null);
    ok('P13d a question naming nobody asks the same library members as before', d.calls.length === 2 && d.calls.every((x) => x.books !== 'FC-003727'), ascii(JSON.stringify(d.calls)));
    const real = SCH ? await SCH.scholarBooksOf(Q6) : null;
    const tay = SCH ? await SCH.scholarBooksOf('\u0645\u0627 \u0642\u0648\u0644 \u0627\u0628\u0646 \u062a\u064a\u0645\u064a\u0629 \u0641\u064a \u0627\u0644\u0637\u0644\u0627\u0642\u061f') : null;
    ok('P13e the repo\'s catalogue: question 6 reaches al-Mughni; Ibn Taymiyya\'s own Majmu\' al-Fatawa is inside the 100 ids the service takes',
      real && real.bookIds.includes('FC-003727') && tay && tay.bookIds.length <= 100 && tay.bookIds.includes('FC-004491'), ascii(JSON.stringify(real)));
  }

  // ---------------------------------------------------------------- P14 (PIPES2 fix 6) round 7, question 8
  {
    const Q8 = '\u0645\u0627 \u0634\u0631\u0648\u0637 \u0627\u0644\u0635\u0644\u0627\u0629 \u0648\u0623\u0631\u0643\u0627\u0646\u0647\u0627 \u0648\u0648\u0627\u062c\u0628\u0627\u062a\u0647\u0627 \u0648\u0633\u0646\u0646\u0647\u0627\u061f';
    const Q28 = '\u0645\u0627 \u0623\u062d\u0643\u0627\u0645 \u0627\u0644\u0623\u0636\u062d\u064a\u0629: \u0648\u0642\u062a\u0647\u0627 \u0648\u0634\u0631\u0648\u0637\u0647\u0627 \u0648\u0645\u0627 \u064a\u062c\u0632\u0626 \u0645\u0646\u0647\u0627 \u0648\u062a\u0648\u0632\u064a\u0639 \u0644\u062d\u0645\u0647\u0627\u061f';
    const partsOf = (q) => (typeof BW2.issueParts === 'function' ? BW2.issueParts(q).map((p) => p.surface) : null);
    ok('P14a the parts: question 8 has four, round 6\'s 27 four and 28 two ("its time", "its conditions"); a ruling question, question 7 and question 1 have none',
      JSON.stringify(partsOf(Q8)) === JSON.stringify(['\u0634\u0631\u0648\u0637 \u0627\u0644\u0635\u0644\u0627\u0629', '\u0623\u0631\u0643\u0627\u0646 \u0627\u0644\u0635\u0644\u0627\u0629', '\u0648\u0627\u062c\u0628\u0627\u062a \u0627\u0644\u0635\u0644\u0627\u0629', '\u0633\u0646\u0646 \u0627\u0644\u0635\u0644\u0627\u0629'])
      && JSON.stringify(partsOf('\u0645\u0627 \u0634\u0631\u0648\u0637 \u0627\u0644\u062d\u062c \u0648\u0623\u0631\u0643\u0627\u0646\u0647 \u0648\u0648\u0627\u062c\u0628\u0627\u062a\u0647 \u0648\u0633\u0646\u0646\u0647\u061f')) === JSON.stringify(['\u0634\u0631\u0648\u0637 \u0627\u0644\u062d\u062c', '\u0623\u0631\u0643\u0627\u0646 \u0627\u0644\u062d\u062c', '\u0648\u0627\u062c\u0628\u0627\u062a \u0627\u0644\u062d\u062c', '\u0633\u0646\u0646 \u0627\u0644\u062d\u062c'])
      && JSON.stringify(partsOf(Q28)) === JSON.stringify(['\u0648\u0642\u062a \u0627\u0644\u0623\u0636\u062d\u064a\u0629', '\u0634\u0631\u0648\u0637 \u0627\u0644\u0623\u0636\u062d\u064a\u0629'])
      && [ '\u0645\u0627 \u062d\u0643\u0645 \u0635\u0644\u0627\u0629 \u0627\u0644\u062c\u0645\u0627\u0639\u0629\u061f', '\u0645\u0627 \u0627\u0644\u0623\u062f\u0644\u0629 \u0645\u0646 \u0627\u0644\u0642\u0631\u0622\u0646 \u0648\u0627\u0644\u0633\u0646\u0629 \u0639\u0644\u0649 \u0648\u062c\u0648\u0628 \u0635\u0644\u0629 \u0627\u0644\u0631\u062d\u0645\u061f', '\u0645\u0627\u0647\u064a \u0635\u0641\u0627\u062a \u0635\u0644\u0627\u0629 \u0627\u0644\u062e\u0648\u0641 \u0639\u0646\u062f \u0627\u0644\u0645\u0630\u0627\u0647\u0628 \u0627\u0644\u0627\u0631\u0628\u0639\u0647'].every((q) => JSON.stringify(partsOf(q)) === '[]'),
      ascii(JSON.stringify(partsOf(Q8))));
    const run = async (question, answering) => {
      const lib = [];
      const fat = [];
      const runTool = async (tool, input, ctx) => {
        if (tool === 'search_library') lib.push({ query: input.query, books: Array.isArray(ctx.bookIds) ? ctx.bookIds.join(',') : '' });
        if (tool === 'search_fatawa') {
          fat.push(input.query);
          if (answering(input.query)) ctx.table.add({ kind: 'fatwa', title: 'fatwa ' + input.query, url: 'https://binbaz.org.sa/fatwas/' + fat.length, passage: input.query });
        }
        return { text: '', added: [], calls: 1 };
      };
      const g = await BW2.gatherBw2({ question, libFlagValue: 'on', libToken: 't', budgetMs: 800,
        deps: { runTool, searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, scholarBooksOf: async () => null } });
      return { lib, fat, rows: g.results.fatwa.map((r) => r.passage) };
    };
    const a = await run(Q8, () => false);
    const parts8 = ['\u0634\u0631\u0648\u0637 \u0627\u0644\u0635\u0644\u0627\u0647', '\u0627\u0631\u0643\u0627\u0646 \u0627\u0644\u0635\u0644\u0627\u0647', '\u0648\u0627\u062c\u0628\u0627\u062a \u0627\u0644\u0635\u0644\u0627\u0647', '\u0633\u0646\u0646 \u0627\u0644\u0635\u0644\u0627\u0647'];
    ok('P14b question 8: each part goes to the comparative books (folded) and to the fatwa store (as written)',
      parts8.every((p) => a.lib.some((c) => c.query === p && c.books === 'FC-003910,FC-003592'))
      && ['\u0634\u0631\u0648\u0637 \u0627\u0644\u0635\u0644\u0627\u0629', '\u0623\u0631\u0643\u0627\u0646 \u0627\u0644\u0635\u0644\u0627\u0629', '\u0648\u0627\u062c\u0628\u0627\u062a \u0627\u0644\u0635\u0644\u0627\u0629', '\u0633\u0646\u0646 \u0627\u0644\u0635\u0644\u0627\u0629'].every((p) => a.fat.includes(p)), ascii(JSON.stringify({ lib: a.lib, fat: a.fat })));
    const b = await run(Q28, (q) => q === '\u0627\u0644\u0623\u0636\u062d\u064a\u0629 \u0648\u0642\u062a\u0647\u0627' || q === '\u0648\u0642\u062a \u0627\u0644\u0623\u0636\u062d\u064a\u0629');
    ok('P14c round 6 question 28: the issue\'s own queries find nothing, so its first two words are still asked although a part answered, and their fatwa comes first',
      b.fat.includes('\u0627\u0644\u0623\u0636\u062d\u064a\u0629 \u0648\u0642\u062a\u0647\u0627') && b.rows[0] === '\u0627\u0644\u0623\u0636\u062d\u064a\u0629 \u0648\u0642\u062a\u0647\u0627' && b.rows.includes('\u0648\u0642\u062a \u0627\u0644\u0623\u0636\u062d\u064a\u0629'), ascii(JSON.stringify(b)));
  }

  // ---------------------------------------------------------------- P15 (PIPES2 fix 7) round 7, question 6: the offer
  {
    const LOOP = await esm('lib/free-brain/loop.js');
    const BODY = '\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u062b\u0627\u0644\u062b: \u0623\u0646\u0647\u0627 \u0633\u0646\u0629 \u0645\u0624\u0643\u062f\u0629. \u0648\u0647\u0648 \u0645\u0630\u0647\u0628 \u0627\u0644\u0645\u0627\u0644\u0643\u064a\u0629.';
    const OFFER = '\u0625\u0646 \u0634\u0626\u062a \u0623\u0646 \u0623\u0641\u0631\u062f \u0628\u062d\u062b\u0627 \u0639\u0646 \u0646\u0635 \u0627\u0628\u0646 \u0642\u062f\u0627\u0645\u0629 \u0641\u064a \u00ab\u0627\u0644\u0645\u063a\u0646\u064a\u00bb \u062a\u062d\u062f\u064a\u062f\u0627 \u0628\u0635\u064a\u0627\u063a\u0629 \u0623\u062e\u0631\u0649\u060c \u0641\u0642\u0644 \u0644\u064a \u0648\u0623\u0639\u0627\u0648\u062f \u0627\u0644\u062a\u0646\u0642\u064a\u0628 \u0639\u0646\u0647.';
    const out = LOOP.deliverableText(BODY + '\n' + OFFER);
    ok('P15a question 6\'s closing offer to search al-Mughni again is not delivered; the answer above it is',
      out === BODY, ascii(out));
    ok('P15b an offer that carries a ruling, an offer to explain more, and a plain conditional are delivered',
      !LOOP.isToolAnnouncement('\u0625\u0646 \u0623\u0631\u062f\u062a \u0627\u0644\u0628\u062d\u062b \u0641\u064a \u0627\u0644\u0645\u0633\u0623\u0644\u0629 \u0641\u0627\u0644\u0645\u0630\u0647\u0628 \u0623\u0646\u0647 \u064a\u062c\u0648\u0632.') && !LOOP.isToolAnnouncement('\u0625\u0646 \u0634\u0626\u062a \u0641\u0642\u0644 \u0644\u064a \u0648\u0623\u0634\u0631\u062d \u0644\u0643 \u0627\u0644\u0645\u0633\u0623\u0644\u0629 \u0623\u0643\u062b\u0631.')
      && !LOOP.isToolAnnouncement('\u0644\u0648 \u0623\u0631\u062f\u062a \u0627\u0644\u0627\u062d\u062a\u064a\u0627\u0637 \u0641\u0623\u062e\u0631\u062c \u0627\u0644\u0632\u0643\u0627\u0629.') && LOOP.isToolAnnouncement('\u0625\u0630\u0627 \u0623\u0631\u062f\u062a \u0623\u0646 \u0623\u0628\u062d\u062b \u0644\u0643 \u0639\u0646 \u0642\u0648\u0644 \u0627\u0628\u0646 \u0628\u0627\u0632 \u0641\u0642\u0644 \u0644\u064a.'));
  }

  // ---------------------------------------------------------------- P16 (PIPES2 fix 8) round 7, question 6: the orphan \u00ab\u0644\u0643\u0646\u00bb
  {
    const LOOP = await esm('lib/free-brain/loop.js');
    const REST = '\u064a\u0645\u0643\u0646\u0646\u064a \u0623\u0646 \u0623\u0636\u0639 \u0627\u0644\u0645\u0633\u0623\u0644\u0629 \u0628\u064a\u0646 \u064a\u062f\u064a\u0643 \u0643\u0645\u0627 \u062a\u0639\u0631\u0636\u0647\u0627 \u0627\u0644\u0645\u0635\u0627\u062f\u0631 \u0627\u0644\u0645\u0639\u062a\u0645\u062f\u0629\u060c \u0648\u0647\u064a \u0645\u0633\u0623\u0644\u0629 \u062e\u0644\u0627\u0641\u064a\u0629 \u0645\u0634\u0647\u0648\u0631\u0629:';
    const out = LOOP.deliverableText('\u0628\u062d\u062b\u062a \u0641\u064a \u0627\u0644\u0645\u0635\u0627\u062f\u0631 \u0627\u0644\u0645\u062a\u0627\u062d\u0629 \u0641\u0644\u0645 \u0623\u062c\u062f \u0646\u0635 \u0627\u0628\u0646 \u0642\u062f\u0627\u0645\u0629 \u0641\u064a \u0627\u0644\u0645\u063a\u0646\u064a \u0641\u064a \u0647\u0630\u0647 \u0627\u0644\u0645\u0633\u0623\u0644\u0629 \u062a\u062d\u062f\u064a\u062f\u0627. \u0644\u0643\u0646 ' + REST);
    ok('P16a the report on the search is dropped and the sentence after it does not open on "lakin"', out === REST, ascii(out));
    const kept = LOOP.deliverableText('\u0627\u0644\u062c\u0648\u0627\u0628 \u0623\u0646\u0647 \u064a\u062c\u0648\u0632. \u0644\u0643\u0646 \u0627\u0644\u0623\u062d\u0648\u0637 \u062a\u0631\u0643\u0647.');
    ok('P16b a "lakin" after a delivered sentence stays', kept === '\u0627\u0644\u062c\u0648\u0627\u0628 \u0623\u0646\u0647 \u064a\u062c\u0648\u0632. \u0644\u0643\u0646 \u0627\u0644\u0623\u062d\u0648\u0637 \u062a\u0631\u0643\u0647.', ascii(kept));
  }

  // ---------------------------------------------------------------- P17 (PIPES2 fix 9) round 7: openings that point back
  {
    const UNITS = await esm('lib/bw2-units.js');
    const K = (t) => UNITS.dependentKind(t);
    ok('P17a the kinds: 10-a "they justified that" and 16 "he preferred the second" have their subject only before them; 16 "he confirmed that" and 7 "qad istadalla bi-hadha" point back; "fa-ajaba:" is speech; "warada hadha al-hadith" and an ordinary opening are nothing',
      K('\u0648\u0639\u0644\u0644\u0648\u0627 \u0630\u0644\u0643 \u0628\u0623\u0646\u0647 \u0639\u0645\u0644 \u0628\u0622\u0644\u0629.') === 'implicit' && K('\u0648\u0631\u062c\u062d \u0627\u0644\u062b\u0627\u0646\u064a.') === 'implicit' && K('\u0648\u0642\u0631\u0631 \u0630\u0644\u0643 \u0645\u0646 \u062c\u0647\u062a\u064a\u0646.') === 'backref'
      && K('\u0648\u0642\u062f \u0627\u0633\u062a\u062f\u0644 \u0628\u0647\u0630\u0627 \u0627\u0644\u062d\u062f\u064a\u062b \u0646\u0641\u0633\u0647 \u0639\u0644\u0649 \u0648\u062c\u0648\u0628 \u0627\u0644\u0635\u0644\u0629.') === 'backref' && K('\u0641\u0623\u062c\u0627\u0628: \u00ab\u0644\u0627 \u0648\u0627\u0644\u0644\u0647\u00bb.') === 'speech'
      && K('\u0648\u0631\u062f \u0647\u0630\u0627 \u0627\u0644\u062d\u062f\u064a\u062b \u0639\u0646\u062f \u0627\u0644\u0625\u0645\u0627\u0645 \u0645\u0633\u0644\u0645 \u0641\u064a \u0635\u062d\u064a\u062d\u0647.') === '' && K('\u0648\u0627\u0644\u0635\u0644\u0627\u0629 \u0648\u0627\u062c\u0628\u0629 \u0639\u0644\u0649 \u0643\u0644 \u0645\u0633\u0644\u0645.') === '',
      ascii(JSON.stringify(['\u0648\u0639\u0644\u0644\u0648\u0627 \u0630\u0644\u0643', '\u0648\u0631\u062c\u062d \u0627\u0644\u062b\u0627\u0646\u064a', '\u0648\u0642\u0631\u0631 \u0630\u0644\u0643', '\u0648\u0642\u062f \u0627\u0633\u062a\u062f\u0644 \u0628\u0647\u0630\u0627 \u0627\u0644\u062d\u062f\u064a\u062b', '\u0641\u0623\u062c\u0627\u0628:'].map((t) => K(t + ' x.')))));
    const rows = [{ ref: 1, kind: 'encyclopedia', title: 'a', fullText: '\u0635\u0644\u0629 \u0627\u0644\u0631\u062d\u0645 \u0648\u0627\u062c\u0628\u0629 \u0644\u0642\u0648\u0644\u0647 \u062a\u0639\u0627\u0644\u0649 \u0648\u0627\u062a\u0642\u0648\u0627 \u0627\u0644\u0644\u0647 \u0627\u0644\u0630\u064a \u062a\u0633\u0627\u0621\u0644\u0648\u0646 \u0628\u0647 \u0648\u0627\u0644\u0623\u0631\u062d\u0627\u0645. \u0648\u0642\u062f \u0627\u0633\u062a\u062f\u0644 \u0628\u0647\u0630\u0627 \u0627\u0644\u062d\u062f\u064a\u062b \u0646\u0641\u0633\u0647 \u0639\u0644\u0649 \u0648\u062c\u0648\u0628 \u0627\u0644\u0635\u0644\u0629. \u0648\u0631\u062c\u062d \u0627\u0644\u062b\u0627\u0646\u064a.' },
      { ref: 2, kind: 'encyclopedia', title: 'b', fullText: '\u0648\u0631\u062c\u062d \u0627\u0644\u062b\u0627\u0646\u064a. \u0648\u0627\u0644\u062d\u0635\u0631 \u0641\u064a \u0627\u0644\u0622\u064a\u0629 \u0645\u0646 \u0627\u0644\u0637\u0631\u0641\u064a\u0646. \u0648\u0639\u0644\u0644\u0648\u0627 \u0630\u0644\u0643 \u0628\u0623\u0646\u0647 \u0639\u0645\u0644 \u0628\u0622\u0644\u0629. \u0645\u0627 \u0627\u0644\u0639\u0644\u0645 \u0627\u0644\u062f\u0627\u062e\u0644 \u0641\u064a \u0627\u0644\u0622\u064a\u0629\u061f \u0641\u0623\u062c\u0627\u0628: \u0644\u0627 \u0648\u0627\u0644\u0644\u0647\u060c \u0644\u0627 \u064a\u062f\u062e\u0644 \u0641\u064a\u0647 \u0625\u0644\u0627 \u0627\u0644\u0639\u0644\u0645 \u0627\u0644\u0634\u0631\u0639\u064a.' }];
    const rel = async (writer, askedMatn = '') => {
      const out = [];
      const r = UNITS.createBw2Releaser({ rows, emit: (p) => { out.push(p); return true; }, askedMatn });
      r.push(writer + '\n');
      const s = await r.end();
      return { text: out.join(''), s };
    };
    const a = await rel('\u0648\u0639\u0644\u0644\u0648\u0627 \u0630\u0644\u0643 \u0628\u0623\u0646\u0647 \u0639\u0645\u0644 \u0628\u0622\u0644\u0629 [[2]].\n\u0648\u0627\u0644\u062d\u0635\u0631 \u0641\u064a \u0627\u0644\u0622\u064a\u0629 \u0645\u0646 \u0627\u0644\u0637\u0631\u0641\u064a\u0646 [[2]].');
    ok('P17b 10-a: the first unit does not open on "they justified that"; the unit after it goes out', !a.text.includes('\u0648\u0639\u0644\u0644\u0648\u0627') && a.text.includes('\u0627\u0644\u062d\u0635\u0631'), ascii(a.text));
    const b = await rel('\u0635\u0644\u0629 \u0627\u0644\u0631\u062d\u0645 \u0648\u0627\u062c\u0628\u0629 \u0644\u0642\u0648\u0644\u0647 \u062a\u0639\u0627\u0644\u0649: \u0648\u0627\u062a\u0642\u0648\u0627 \u0627\u0644\u0644\u0647 \u0627\u0644\u0630\u064a \u062a\u0633\u0627\u0621\u0644\u0648\u0646 \u0628\u0647 \u0648\u0627\u0644\u0623\u0631\u062d\u0627\u0645 [[1]].\n\u0648\u0642\u062f \u0627\u0633\u062a\u062f\u0644 \u0628\u0647\u0630\u0627 \u0627\u0644\u062d\u062f\u064a\u062b \u0646\u0641\u0633\u0647 \u0639\u0644\u0649 \u0648\u062c\u0648\u0628 \u0627\u0644\u0635\u0644\u0629 [[1]].');
    ok('P17c 7: "this very hadith" with no hadith out and none named by the question is held', b.text.includes('\u0648\u0627\u062c\u0628\u0629') && !b.text.includes('\u0628\u0647\u0630\u0627 \u0627\u0644\u062d\u062f\u064a\u062b'), ascii(b.text));
    const c = await rel('\u0635\u0644\u0629 \u0627\u0644\u0631\u062d\u0645 \u0648\u0627\u062c\u0628\u0629 \u0644\u0642\u0648\u0644\u0647 \u062a\u0639\u0627\u0644\u0649: \u0648\u0627\u062a\u0642\u0648\u0627 \u0627\u0644\u0644\u0647 \u0627\u0644\u0630\u064a \u062a\u0633\u0627\u0621\u0644\u0648\u0646 \u0628\u0647 \u0648\u0627\u0644\u0623\u0631\u062d\u0627\u0645 [[1]].\n\u0648\u0631\u062c\u062d \u0627\u0644\u062b\u0627\u0646\u064a [[2]].');
    const c1 = await rel('\u0635\u0644\u0629 \u0627\u0644\u0631\u062d\u0645 \u0648\u0627\u062c\u0628\u0629 \u0644\u0642\u0648\u0644\u0647 \u062a\u0639\u0627\u0644\u0649: \u0648\u0627\u062a\u0642\u0648\u0627 \u0627\u0644\u0644\u0647 \u0627\u0644\u0630\u064a \u062a\u0633\u0627\u0621\u0644\u0648\u0646 \u0628\u0647 \u0648\u0627\u0644\u0623\u0631\u062d\u0627\u0645 [[1]].\n\u0648\u0631\u062c\u062d \u0627\u0644\u062b\u0627\u0646\u064a [[1]].');
    ok('P17d 16: "he preferred the second" citing another book than the unit before is held; citing the same book it goes out',
      c1.text.includes('\u0648\u0631\u062c\u062d \u0627\u0644\u062b\u0627\u0646\u064a') && (c.text.match(/\u0648\u0631\u062c\u062d \u0627\u0644\u062b\u0627\u0646\u064a/gu) || []).length === 0 && c.s.holds.dependent_opening === 1, ascii(JSON.stringify({ t: c.text, h: c.s.holds })));
    const d = await rel('\u0648\u0642\u0627\u0644 \u0627\u0628\u0646 \u0631\u062c\u0628: \u0627\u0644\u062d\u0635\u0631 \u0645\u0646 \u0627\u0644\u0637\u0631\u0641\u064a\u0646 [[2]].\n\u0645\u0627 \u0627\u0644\u0639\u0644\u0645 \u0627\u0644\u062f\u0627\u062e\u0644 \u0641\u064a \u0627\u0644\u0622\u064a\u0629\u061f\n\u0641\u0623\u062c\u0627\u0628: \u00ab\u0644\u0627 \u0648\u0627\u0644\u0644\u0647\u060c \u0644\u0627 \u064a\u062f\u062e\u0644 \u0641\u064a\u0647 \u0625\u0644\u0627 \u0627\u0644\u0639\u0644\u0645 \u0627\u0644\u0634\u0631\u0639\u064a\u00bb [[2]].');
    const e = await rel('\u0648\u0642\u0627\u0644 \u0627\u0628\u0646 \u0631\u062c\u0628: \u0627\u0644\u062d\u0635\u0631 \u0645\u0646 \u0627\u0644\u0637\u0631\u0641\u064a\u0646 [[2]].\n\u0633\u0626\u0644 \u0627\u0628\u0646 \u0631\u062c\u0628: \u0645\u0627 \u0627\u0644\u0639\u0644\u0645 \u0627\u0644\u062f\u0627\u062e\u0644 \u0641\u064a \u0627\u0644\u0622\u064a\u0629\u061f\n\u0641\u0623\u062c\u0627\u0628: \u00ab\u0644\u0627 \u0648\u0627\u0644\u0644\u0647\u060c \u0644\u0627 \u064a\u062f\u062e\u0644 \u0641\u064a\u0647 \u0625\u0644\u0627 \u0627\u0644\u0639\u0644\u0645 \u0627\u0644\u0634\u0631\u0639\u064a\u00bb [[2]].');
    ok('P17e 16: "fa-ajaba:" after a question that names nobody is held; after a question put to a named scholar it goes out',
      !d.text.includes('\u0641\u0623\u062c\u0627\u0628') && e.text.includes('\u0641\u0623\u062c\u0627\u0628'), ascii(JSON.stringify([d.text, e.text])));
  }

  // ---------------------------------------------------------------- P18 (PIPES2 fix 10) round 7, 11-a: "fa-" at the head
  {
    const UNITS = await esm('lib/bw2-units.js');
    const rows = [{ ref: 1, kind: 'encyclopedia', title: 'a', fullText: '\u0627\u0644\u062d\u0643\u0645 \u0623\u0646\u0647 \u0644\u0627 \u064a\u062c\u0648\u0632 \u062a\u062e\u0635\u064a\u0635 \u064a\u0648\u0645 \u0627\u0644\u062c\u0645\u0639\u0629 \u0628\u0627\u0644\u0635\u0648\u0645 \u062a\u0637\u0648\u0639\u0627 \u0648\u062d\u062f\u0647. \u0641\u0625\u0646 \u0635\u0627\u0645 \u064a\u0648\u0645\u0627 \u0642\u0628\u0644\u0647 \u0641\u0644\u0627 \u062d\u0631\u062c. \u0641\u0631\u0636 \u0627\u0644\u0635\u0648\u0645 \u062b\u0627\u0628\u062a.' }];
    const rel = async (writer) => {
      const out = [];
      const r = UNITS.createBw2Releaser({ rows, emit: (p) => { out.push(p); return true; } });
      r.push(writer + '\n');
      await r.end();
      return out.join('');
    };
    const a = await rel('\u0641\u0627\u0644\u062d\u0643\u0645 \u0623\u0646\u0647 \u0644\u0627 \u064a\u062c\u0648\u0632 \u062a\u062e\u0635\u064a\u0635 \u064a\u0648\u0645 \u0627\u0644\u062c\u0645\u0639\u0629 \u0628\u0627\u0644\u0635\u0648\u0645 \u062a\u0637\u0648\u0639\u0627 \u0648\u062d\u062f\u0647 [[1]].\n\u0641\u0625\u0646 \u0635\u0627\u0645 \u064a\u0648\u0645\u0627 \u0642\u0628\u0644\u0647 \u0641\u0644\u0627 \u062d\u0631\u062c [[1]].');
    ok('P18a 11-a: the answer opens on "al-hukmu annahu", not "fa-l-hukmu"; a "fa-inna" later in the answer stays',
      a.startsWith('\u0627\u0644\u062d\u0643\u0645 \u0623\u0646\u0647 \u0644\u0627 \u064a\u062c\u0648\u0632') && a.includes('\n\u0641\u0625\u0646 \u0635\u0627\u0645'), ascii(a));
    const b = await rel('\u0641\u0631\u0636 \u0627\u0644\u0635\u0648\u0645 \u062b\u0627\u0628\u062a [[1]].');
    ok('P18b a word whose own first letter is fa ("fard") is not touched', b.startsWith('\u0641\u0631\u0636 \u0627\u0644\u0635\u0648\u0645'), ascii(b));
  }

  // ---------------------------------------------------------------- P19 (PIPES2 fix 11) round 7, 1 and 8: ordinals in sequence
  {
    const UNITS = await esm('lib/bw2-units.js');
    const rows = [{ ref: 1, kind: 'encyclopedia', title: 'a', fullText: '\u0635\u0644\u0627\u0629 \u0627\u0644\u062e\u0648\u0641 \u062b\u0627\u0628\u062a\u0629 \u0628\u0627\u0644\u0633\u0646\u0629. \u0648\u0647\u064a \u0631\u0643\u0639\u062a\u0627\u0646 \u0641\u064a \u0627\u0644\u0633\u0641\u0631. \u0648\u062a\u0635\u0644\u0649 \u0639\u0644\u0649 \u0635\u0641\u0627\u062a. \u0648\u0627\u0644\u062c\u0645\u0627\u0639\u0629 \u0641\u064a\u0647\u0627 \u0645\u0634\u0631\u0648\u0639\u0629.' }];
    const rel = async (writer) => {
      const out = [];
      const r = UNITS.createBw2Releaser({ rows, emit: (p) => { out.push(p); return true; } });
      r.push(writer + '\n');
      await r.end();
      return out.join('');
    };
    const heads = (t) => t.split('\n').filter((l) => /^(?:\u0623\u0648\u0644\u0627|\u062b\u0627\u0646\u064a\u0627|\u062b\u0627\u0644\u062b\u0627|\u0631\u0627\u0628\u0639\u0627|\u062e\u0627\u0645\u0633\u0627|\u0633\u0627\u062f\u0633\u0627)/u.test(l)).map((l) => l.split(':')[0]);
    const q1 = await rel('\u062b\u0627\u0646\u064a\u0627: \u062a\u0639\u062f\u062f \u0627\u0644\u0635\u0641\u0627\u062a\n\u0635\u0644\u0627\u0629 \u0627\u0644\u062e\u0648\u0641 \u062b\u0627\u0628\u062a\u0629 \u0628\u0627\u0644\u0633\u0646\u0629 [[1]].\n\u062b\u0627\u0644\u062b\u0627: \u0645\u0627 \u0644\u0645 \u064a\u0623\u062a\n\u0648\u0642\u0627\u0644 \u0627\u0628\u0646 \u0628\u0627\u0632 \u0625\u0646\u0647\u0627 \u0648\u0627\u062c\u0628\u0629.\n\u0631\u0627\u0628\u0639\u0627: \u0635\u0641\u0629 \u0630\u0627\u062a \u0627\u0644\u0631\u0642\u0627\u0639\n\u0648\u0647\u064a \u0631\u0643\u0639\u062a\u0627\u0646 \u0641\u064a \u0627\u0644\u0633\u0641\u0631 [[1]].\n\u0633\u0627\u062f\u0633\u0627: \u0645\u0633\u0627\u0626\u0644 \u0645\u0644\u062d\u0642\u0629\n\u0648\u062a\u0635\u0644\u0649 \u0639\u0644\u0649 \u0635\u0641\u0627\u062a [[1]].');
    ok('P19a question 1\'s shape: "second, fourth, sixth" go out as "first, second, third"; the empty "third" does not',
      JSON.stringify(heads(q1)) === JSON.stringify(['\u0623\u0648\u0644\u0627', '\u062b\u0627\u0646\u064a\u0627', '\u062b\u0627\u0644\u062b\u0627']) && q1.includes('\u062b\u0627\u0644\u062b\u0627: \u0645\u0633\u0627\u0626\u0644 \u0645\u0644\u062d\u0642\u0629'), ascii(JSON.stringify(heads(q1))));
    const q8 = await rel('\u0635\u0644\u0627\u0629 \u0627\u0644\u062e\u0648\u0641 \u062b\u0627\u0628\u062a\u0629 \u0628\u0627\u0644\u0633\u0646\u0629\u060c \u0648\u062a\u0641\u0635\u064a\u0644 \u0630\u0644\u0643 [[1]]:\n\u0623\u0648\u0644\u0627: \u0627\u0644\u0641\u0631\u0642 \u0628\u064a\u0646 \u0627\u0644\u0631\u0643\u0646 \u0648\u0627\u0644\u0634\u0631\u0637\n\u0635\u0644\u0627\u0629 \u0627\u0644\u062e\u0648\u0641 \u062b\u0627\u0628\u062a\u0629 \u0628\u0627\u0644\u0633\u0646\u0629 [[1]].\n\u062b\u0627\u0646\u064a\u0627: \u0627\u0644\u0623\u0642\u0648\u0627\u0644\n\u0648\u0647\u064a \u0631\u0643\u0639\u062a\u0627\u0646 \u0641\u064a \u0627\u0644\u0633\u0641\u0631 [[1]].\n\u0631\u0627\u0628\u0639\u0627: \u0645\u0646 \u0627\u0644\u0633\u0646\u0646\n\u0648\u0627\u0644\u062c\u0645\u0627\u0639\u0629 \u0641\u064a\u0647\u0627 \u0645\u0634\u0631\u0648\u0639\u0629 [[1]].');
    ok('P19b question 8\'s shape: the first heading inside a lead-in counts, and "fourth" after "second" goes out as "third"',
      JSON.stringify(heads(q8)) === JSON.stringify(['\u0623\u0648\u0644\u0627', '\u062b\u0627\u0646\u064a\u0627', '\u062b\u0627\u0644\u062b\u0627']), ascii(JSON.stringify(heads(q8))));
  }

  // ---------------------------------------------------------------- P20 (PIPES2 fix 12) round 7, 2 and 8: a plain title with nothing under it
  {
    const UNITS = await esm('lib/bw2-units.js');
    const rows = [{ ref: 1, kind: 'encyclopedia', title: 'a', fullText: '\u0635\u0644\u0627\u0629 \u0627\u0644\u0627\u0633\u062a\u0633\u0642\u0627\u0621 \u0631\u0643\u0639\u062a\u0627\u0646. \u0648\u0627\u0644\u062e\u0637\u0628\u0629 \u0641\u064a\u0647\u0627 \u0642\u0628\u0644 \u0627\u0644\u0635\u0644\u0627\u0629 \u0623\u0648 \u0628\u0639\u062f\u0647\u0627.' }];
    const rel = async (writer) => {
      const out = [];
      const r = UNITS.createBw2Releaser({ rows, emit: (p) => { out.push(p); return true; } });
      r.push(writer + '\n');
      const s = await r.end();
      return { text: out.join(''), s };
    };
    const a = await rel('\u0635\u0644\u0627\u0629 \u0627\u0644\u0627\u0633\u062a\u0633\u0642\u0627\u0621 \u0631\u0643\u0639\u062a\u0627\u0646 [[1]].\n\u0641\u064a \u0645\u0648\u0636\u0639 \u0627\u0644\u062e\u0637\u0628\u0629\n\u0648\u0627\u0644\u062e\u0637\u0628\u0629 \u0641\u064a\u0647\u0627 \u0642\u0628\u0644 \u0627\u0644\u0635\u0644\u0627\u0629 \u0623\u0648 \u0628\u0639\u062f\u0647\u0627 [[1]].\n\u062a\u0646\u0628\u064a\u0647 \u0639\u0644\u0649 \u062d\u062f\u0648\u062f \u0627\u0644\u0646\u0635\u0648\u0635');
    ok('P20a question 2: a title with a unit under it goes out with it; "tanbih \'ala hudud al-nusus" with nothing under it does not',
      a.text.includes('\u0641\u064a \u0645\u0648\u0636\u0639 \u0627\u0644\u062e\u0637\u0628\u0629\n\u0648\u0627\u0644\u062e\u0637\u0628\u0629') && !a.text.includes('\u062a\u0646\u0628\u064a\u0647') && a.s.holds.empty_heading === 1, ascii(JSON.stringify({ t: a.text, h: a.s.holds })));
    const b = await rel('\u0635\u0644\u0627\u0629 \u0627\u0644\u0627\u0633\u062a\u0633\u0642\u0627\u0621 \u0631\u0643\u0639\u062a\u0627\u0646 [[1]].\n\u0645\u0627 \u0644\u0645 \u0623\u0642\u0641 \u0639\u0644\u064a\u0647\n\u0648\u0642\u0627\u0644 \u0627\u0628\u0646 \u0628\u0627\u0632 \u0643\u0630\u0627.');
    ok('P20b question 8: "ma lam aqif \'alayh" whose only unit is held does not go out', !b.text.includes('\u0623\u0642\u0641'), ascii(b.text));
    ok('P20c the title test: a ruling without its full stop, a list item, a "wa" line and a cited line are not titles',
      UNITS.isPlainTitleUnit('\u062a\u0646\u0628\u064a\u0647 \u0639\u0644\u0649 \u062d\u062f\u0648\u062f \u0627\u0644\u0646\u0635\u0648\u0635') && !UNITS.isPlainTitleUnit('\u0628\u0631 \u0627\u0644\u0648\u0627\u0644\u062f\u064a\u0646 \u0641\u0631\u0636 \u0639\u064a\u0646') && !UNITS.isPlainTitleUnit('- \u0627\u0644\u0637\u0647\u0627\u0631\u0629')
      && !UNITS.isPlainTitleUnit('\u0648\u0627\u0644\u0644\u0647 \u0623\u0639\u0644\u0645') && !UNITS.isPlainTitleUnit('\u0635\u0644\u0627\u0629 \u0627\u0644\u0627\u0633\u062a\u0633\u0642\u0627\u0621 \u0631\u0643\u0639\u062a\u0627\u0646 [[1]]'));
  }

  // ---------------------------------------------------------------- P21 (PIPES2 fix 13) round 7, 7: one card per work
  {
    const UNITS = await esm('lib/bw2-units.js');
    const ASKM = await esm('api/ask.js');
    const TEXT = '\u0630\u0643\u0631 \u062d\u062b \u0627\u0644\u0645\u0635\u0637\u0641\u0649 \u0635\u0644\u0649 \u0627\u0644\u0644\u0647 \u0639\u0644\u064a\u0647 \u0648\u0633\u0644\u0645 \u0641\u064a \u0645\u0631\u0636\u0647 \u0627\u0644\u0630\u064a \u0642\u0628\u0636 \u0641\u064a\u0647 \u0623\u0645\u062a\u0647 \u0639\u0644\u0649 \u0635\u0644\u0629 \u0627\u0644\u0631\u062d\u0645.';
    const ed = (id, suffix) => ({ ref: id, kind: 'lib_book', title: '\u0635\u062d\u064a\u062d \u0627\u0628\u0646 \u062d\u0628\u0627\u0646 - ' + suffix, bookTitle: '\u0635\u062d\u064a\u062d \u0627\u0628\u0646 \u062d\u0628\u0627\u0646 - ' + suffix,
      author: '\u0627\u0628\u0646 \u062d\u0628\u0627\u0646', locator: '\u062c2 \u00b7 \u0635179', recordId: 'lib:FC-00070' + (id + 2) + ':0424:001', fullText: TEXT, text: TEXT });
    const rows = [ed(1, '\u0645\u062d\u0642\u0642\u0627'), ed(2, '\u0645\u062e\u0631\u062c\u0627')];
    const out = [];
    const r = UNITS.createBw2Releaser({ rows, emit: (p) => { out.push(p); return true; },
      cards: { buildSourceTag: ASKM.buildSourceTag, buildBookTag: ASKM.buildBookTag, encyclopediaCards: false, max: 3 } });
    r.push('\u0648\u0642\u062f \u0628\u0648\u0628 \u0639\u0644\u064a\u0647 \u0627\u0628\u0646 \u062d\u0628\u0627\u0646 \u0628\u0642\u0648\u0644\u0647: \u0630\u0643\u0631 \u062d\u062b \u0627\u0644\u0645\u0635\u0637\u0641\u0649 \u0635\u0644\u0649 \u0627\u0644\u0644\u0647 \u0639\u0644\u064a\u0647 \u0648\u0633\u0644\u0645 \u0641\u064a \u0645\u0631\u0636\u0647 \u0627\u0644\u0630\u064a \u0642\u0628\u0636 \u0641\u064a\u0647 \u0623\u0645\u062a\u0647 \u0639\u0644\u0649 \u0635\u0644\u0629 \u0627\u0644\u0631\u062d\u0645 [[1]][[2]].\n');
    const s = await r.end();
    ok('P21a question 7: the two editions of Sahih Ibn Hibban at the same page give one card, not two',
      s.cardsSent === 1 && (out.join('').match(/<book /g) || []).length === 1 && UNITS.workOf('\u0635\u062d\u064a\u062d \u0627\u0628\u0646 \u062d\u0628\u0627\u0646 - \u0645\u062e\u0631\u062c\u0627') === '\u0635\u062d\u064a\u062d \u0627\u0628\u0646 \u062d\u0628\u0627\u0646',
      ascii(JSON.stringify({ cards: s.cardsSent, released: s.released })));
  }

  // ---------------------------------------------------------------- P22 (PIPES2 fix 14) round 7, 7: "wa-ma."
  {
    const UNITS = await esm('lib/bw2-units.js');
    const rows = [{ ref: 1, kind: 'encyclopedia', title: 'a', fullText: '\u0645\u0646 \u0633\u0631\u0647 \u0623\u0646 \u064a\u0628\u0633\u0637 \u0644\u0647 \u0631\u0632\u0642\u0647 \u0641\u0644\u064a\u0635\u0644 \u0631\u062d\u0645\u0647. \u0644\u0627 \u062a\u0646\u0643\u062d \u0627\u0644\u0645\u0631\u0623\u0629 \u0639\u0644\u0649 \u0639\u0645\u062a\u0647\u0627 \u0648\u0644\u0627 \u0639\u0644\u0649 \u062e\u0627\u0644\u062a\u0647\u0627.' }];
    const rel = async (writer) => {
      const out = [];
      const r = UNITS.createBw2Releaser({ rows, emit: (p) => { out.push(p); return true; } });
      r.push(writer + '\n');
      const s = await r.end();
      return { text: out.join(''), s };
    };
    const a = await rel('\u0648\u0645\u0646 \u0627\u0644\u0633\u0646\u0629 \u0642\u0648\u0644\u0647: \u0645\u0646 \u0633\u0631\u0647 \u0623\u0646 \u064a\u0628\u0633\u0637 \u0644\u0647 \u0631\u0632\u0642\u0647 \u0641\u0644\u064a\u0635\u0644 \u0631\u062d\u0645\u0647 [[1]].\n\u0648\u0645\u0627 <source url="https://binbaz.org.sa/fatwas/1">\u0635\u0644\u0629 \u0627\u0644\u0631\u062d\u0645</source> [[1]].\n\u0648\u0642\u0648\u0644\u0647: \u0644\u0627 \u062a\u0646\u0643\u062d \u0627\u0644\u0645\u0631\u0623\u0629 \u0639\u0644\u0649 \u0639\u0645\u062a\u0647\u0627 [[1]].');
    const b = await rel('\u0648\u0645\u0646 \u0627\u0644\u0633\u0646\u0629 \u0642\u0648\u0644\u0647: \u0645\u0646 \u0633\u0631\u0647 \u0623\u0646 \u064a\u0628\u0633\u0637 \u0644\u0647 \u0631\u0632\u0642\u0647 \u0641\u0644\u064a\u0635\u0644 \u0631\u062d\u0645\u0647 [[1]].\n\u0648\u0645\u0627 [[1]].\n\u0648\u0642\u0648\u0644\u0647: \u0644\u0627 \u062a\u0646\u0643\u062d \u0627\u0644\u0645\u0631\u0623\u0629 \u0639\u0644\u0649 \u0639\u0645\u062a\u0647\u0627 [[1]].');
    ok('P22a question 7: a unit left with "wa-ma" alone (its card markup or its bare citation removed) is not sent; the saying after it is',
      !/(?:^|\n)\u0648\u0645\u0627 ?\./u.test(a.text) && !/(?:^|\n)\u0648\u0645\u0627 ?\./u.test(b.text) && a.text.includes('\u0644\u0627 \u062a\u0646\u0643\u062d') && b.text.includes('\u0644\u0627 \u062a\u0646\u0643\u062d')
      && a.s.holds.empty === 1, ascii(JSON.stringify([a.text, b.text])));
    ok('P22b the test: function words only; a short unit with a word of its own is not empty',
      UNITS.onlyFunctionWords('\u0648\u0645\u0627.') && UNITS.onlyFunctionWords('\u0648\u0647\u0630\u0627 [[2]].') && !UNITS.onlyFunctionWords('\u0648\u0645\u0627 \u0635\u062d \u0639\u0646\u0647.') && !UNITS.onlyFunctionWords('\u064a\u062c\u0648\u0632.'));
  }

  // ---------------------------------------------------------------- P23 (PIPES2 fix 15) round 7, 2 (first try): the judge's budget
  {
    ok('P23a the judge waits 4500 ms by default (2 of 78 judged turns were cut at 3000); BW2_JUDGE_MS still overrides it',
      BW2.judgeBudgetMs({}) === 4500 && BW2.BW2_JUDGE_MS_DEFAULT === 4500 && BW2.judgeBudgetMs({ BW2_JUDGE_MS: '3000' }) === 3000,
      String(BW2.judgeBudgetMs({})));
    let asked = 0;
    const slow = await BW2.judgeBw2({ question: 'x', rows: [{ kind: 'fatwa', title: 't', passage: 'p' }], budgetMs: 200,
      ask: () => { asked += 1; return new Promise((resolve) => setTimeout(() => resolve('{"d":{"1":1}}'), 50)); } });
    ok('P23b a judge that answers inside the budget is kept whole (the budget cuts only a slower one)', asked === 1 && slow.outcome === 'complete' && slow.kept.length === 1,
      JSON.stringify(slow));
  }

  // ---------------------------------------------------------------- P24 (PIPES3, A) round 8: openings that need what came before
  {
    const UNITS = await esm('lib/bw2-units.js');
    const rows = [{ ref: 1, kind: 'encyclopedia', title: 'a', fullText: '\u0627\u0644\u0646\u0638\u0627\u0641\u0629 \u0645\u0637\u0644\u0648\u0628\u0629 \u0641\u064a \u0627\u0644\u0634\u0631\u0639. \u0648\u0627\u0644\u0637\u0647\u0627\u0631\u0629 \u0645\u0646 \u0627\u0644\u062d\u062f\u062b \u0634\u0631\u0637 \u0644\u0635\u062d\u0629 \u0627\u0644\u0635\u0644\u0627\u0629. \u0648\u0642\u062f \u0636\u0639\u0641 \u0627\u0628\u0646 \u0628\u0627\u0632 \u0647\u0630\u0627 \u0627\u0644\u062d\u062f\u064a\u062b.' }];
    const rel = async (writer) => {
      const out = [];
      const r = UNITS.createBw2Releaser({ rows, emit: (p) => { out.push(p); return true; } });
      r.push(writer + '\n');
      const s = await r.end();
      return { text: out.join(''), s };
    };
    const NEXT = '\u0627\u0644\u0646\u0638\u0627\u0641\u0629 \u0645\u0637\u0644\u0648\u0628\u0629 \u0641\u064a \u0627\u0644\u0634\u0631\u0639 [[1]].';
    const HEADS = [
      ['3', '\u0642\u0627\u0644 \u0628\u0647 \u0627\u0628\u0646 \u0628\u0627\u0632\u060c \u0648\u0635\u0631\u062d \u0628\u0623\u0646\u0647 \u0636\u0639\u064a\u0641 [[1]].', 'backref'],
      ['16', '\u0648\u0630\u0643\u0631 \u0623\u0646 \u0627\u0644\u0641\u0642\u0647\u0627\u0621 \u0625\u0630\u0627 \u062c\u0648\u0632\u0648\u0627 \u0628\u064a\u0639 \u0627\u0644\u062a\u0645\u0631 \u0627\u0644\u0631\u062f\u064a\u0621 \u0644\u064a\u0634\u062a\u0631\u064a \u0628\u0647 \u062c\u064a\u062f\u0627 \u0641\u0643\u0630\u0644\u0643 \u064a\u062c\u0648\u0632 [[1]].', 'backref'],
      ['18', '\u0648\u0642\u0627\u0644 \u0641\u064a \u0645\u0648\u0636\u0639 \u0622\u062e\u0631: \u00ab\u0627\u0644\u0648\u0627\u062c\u0628 \u0625\u062e\u0631\u0627\u062c\u0647\u0627 \u0637\u0639\u0627\u0645\u0627\u00bb [[1]].', 'speech'],
      ['20', '\u0648\u064a\u0648\u0636\u062d\u0647 \u062d\u062f\u064a\u062b \u0628\u0631\u064a\u062f\u0629 \u0631\u0636\u064a \u0627\u0644\u0644\u0647 \u0639\u0646\u0647 [[1]].', 'backref'],
    ];
    const got = [];
    for (const [q, unit, kind] of HEADS) {
      const a = await rel(unit + '\n' + NEXT);
      got.push({ q, kind: UNITS.dependentKind(unit), head: a.text.slice(0, 20), held: a.s.holds.dependent_opening || 0 });
    }
    ok('P24a round 8, 3, 16, 18 and 20: an answer does not open on "qala bihi", "wa-dhakara anna", "wa-qala fi mawdi\' akhar:" or "wa-yuwaddihuhu"; the unit after it does',
      got.every((g, i) => g.kind === HEADS[i][2] && g.held === 1 && g.head.startsWith('\u0627\u0644\u0646\u0638\u0627\u0641\u0629')), ascii(JSON.stringify(got)));
    const HELD_BEFORE = '\u0648\u0642\u0627\u0644 \u0627\u0628\u0646 \u062d\u0632\u0645: \u00ab\u0627\u0644\u0635\u0644\u0627\u0629 \u0628\u0627\u0637\u0644\u0629\u00bb [[1]].';
    const b1 = await rel(NEXT + '\n' + HELD_BEFORE + '\n\u0641\u0627\u0644\u0641\u0631\u0642 \u0623\u0646 \u0627\u0644\u0637\u0647\u0627\u0631\u0629 \u0645\u0646 \u0627\u0644\u062d\u062f\u062b \u0634\u0631\u0637 \u0644\u0635\u062d\u0629 \u0627\u0644\u0635\u0644\u0627\u0629 [[1]].');
    const b2 = await rel(NEXT + '\n\u0648\u0627\u0644\u0637\u0647\u0627\u0631\u0629 \u0645\u0646 \u0627\u0644\u062d\u062f\u062b \u0634\u0631\u0637 \u0644\u0635\u062d\u0629 \u0627\u0644\u0635\u0644\u0627\u0629 [[1]].\n\u0641\u0627\u0644\u0641\u0631\u0642 \u0623\u0646 \u0627\u0644\u0637\u0647\u0627\u0631\u0629 \u0645\u0646 \u0627\u0644\u062d\u062f\u062b \u0634\u0631\u0637 \u0644\u0635\u062d\u0629 \u0627\u0644\u0635\u0644\u0627\u0629 [[1]].');
    const b3 = await rel('\u0641\u0627\u0644\u062d\u0643\u0645 \u0623\u0646 \u0627\u0644\u0646\u0638\u0627\u0641\u0629 \u0645\u0637\u0644\u0648\u0628\u0629 \u0641\u064a \u0627\u0644\u0634\u0631\u0639 [[1]].');
    ok('P24b the unbound catalogue credit and its dependent are held; the supported sequences keep their order',
      UNITS.dependentKind('\u0641\u0627\u0644\u0641\u0631\u0642 \u0623\u0646 \u0627\u0644\u0637\u0647\u0627\u0631\u0629') === 'fa_noun' && !b1.text.includes('\u0641\u0627\u0644\u0641\u0631\u0642') && b1.s.holds.unsupported_attribution === 1 && b1.s.holds.dependent_on_held === 1
      && b2.text.includes('\n\u0641\u0627\u0644\u0641\u0631\u0642 \u0623\u0646 \u0627\u0644\u0637\u0647\u0627\u0631\u0629') && b3.text.startsWith('\u0627\u0644\u062d\u0643\u0645 \u0623\u0646 \u0627\u0644\u0646\u0638\u0627\u0641\u0629'), ascii(JSON.stringify([b1.text, b2.text, b3.text])));
    const NEAR = ['\u0627\u0644\u0645\u0633\u0623\u0644\u0629 \u0641\u064a\u0647\u0627 \u0642\u0648\u0644 \u0645\u0633\u062a\u0642\u0631 \u0639\u0646\u062f \u0627\u0644\u062c\u0645\u0647\u0648\u0631', '\u0627\u0644\u0630\u064a \u0639\u0644\u064a\u0647 \u0623\u0643\u062b\u0631 \u0627\u0644\u0639\u0644\u0645\u0627\u0621 \u0623\u0646\u0647\u0627 \u062a\u0628\u062f\u0623', '\u0645\u0633\u0623\u0644\u062a\u0627\u0646 \u0641\u064a\u0647\u0645\u0627 \u062e\u0644\u0627\u0641 \u062f\u0627\u062e\u0644 \u0627\u0644\u0645\u0630\u0647\u0628:', '\u0644\u064a\u0633 \u0641\u064a\u0647\u0627 \u0625\u062c\u0645\u0627\u0639',
      '\u0648\u064a\u0646\u0628\u063a\u064a \u0623\u0646 \u064a\u0639\u0644\u0645 \u0623\u0646 \u0647\u0630\u0627 \u0627\u0644\u0639\u0641\u0648 \u0645\u0642\u064a\u062f', '\u0648\u0623\u0645\u0627 \u0625\u0646 \u0627\u062d\u062a\u0645\u0644 \u0623\u0646 \u0627\u0644\u0646\u062c\u0627\u0633\u0629 \u0648\u0642\u0639\u062a', '\u0642\u0627\u0644 \u0639\u0644\u064a\u0647 \u0627\u0644\u0635\u0644\u0627\u0629 \u0648\u0627\u0644\u0633\u0644\u0627\u0645: \u00ab\u0644\u0627 \u0635\u0644\u0627\u0629\u00bb', '\u0648\u0642\u064a\u0644 \u0625\u0646 \u0627\u0644\u0645\u0631\u0627\u062f \u0628\u0647 \u0627\u0644\u0635\u0644\u0627\u0629',
      '\u0642\u0627\u0644 \u0627\u0628\u0646 \u0628\u0627\u0632: \u00ab\u0643\u0630\u0627\u00bb', '\u0648\u062a\u0646\u0628\u064a\u0647 \u0639\u0644\u0649 \u0630\u0644\u0643 \u0645\u0647\u0645', '\u0648\u0627\u0644\u0635\u062d\u064a\u062d \u0623\u0646 \u0627\u0644\u0635\u0644\u0627\u0629 \u0635\u062d\u064a\u062d\u0629'];
    ok('P24c the edge of the rule, measured over rounds 2-8: the five openings point back, and the near misses do not: an article noun, a relative, "laysa", a dual, an impersonal verb, a particle, the Prophet\'s formula, a named speaker (with no "in another place": that one is PIPES4 E, P32)',
      HEADS.every(([, unit, kind]) => UNITS.dependentKind(unit) === kind) && NEAR.every((t) => UNITS.dependentKind(t) === ''), ascii(JSON.stringify(NEAR.map((t) => UNITS.dependentKind(t)))));
  }

  // ---------------------------------------------------------------- P25 (PIPES3, B) round 8, 3 and 18: "al-qawl al-thani" with no first
  {
    const UNITS = await esm('lib/bw2-units.js');
    const rows = [{ ref: 1, kind: 'encyclopedia', title: 'a', fullText: '\u0625\u062e\u0631\u0627\u062c \u0627\u0644\u0642\u064a\u0645\u0629 \u0641\u064a \u0632\u0643\u0627\u0629 \u0627\u0644\u0641\u0637\u0631 \u064a\u062c\u0648\u0632 \u0639\u0646\u062f \u0627\u0644\u062d\u0646\u0641\u064a\u0629. \u0648\u0627\u0644\u0648\u0627\u062c\u0628 \u0625\u062e\u0631\u0627\u062c\u0647\u0627 \u0637\u0639\u0627\u0645\u0627 \u0639\u0646\u062f \u0627\u0644\u062c\u0645\u0647\u0648\u0631.' }];
    const rel = async (writer) => {
      const out = [];
      const r = UNITS.createBw2Releaser({ rows, emit: (p) => { out.push(p); return true; } });
      r.push(writer + '\n');
      const s = await r.end();
      return { text: out.join(''), s };
    };
    const a = await rel('\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u0623\u0648\u0644: \u0642\u0627\u0644 \u0627\u0628\u0646 \u062d\u0632\u0645: \u00ab\u0644\u0627 \u064a\u062c\u0632\u0626 \u0625\u0644\u0627 \u0627\u0644\u0637\u0639\u0627\u0645\u00bb.\n\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u062b\u0627\u0646\u064a: \u064a\u062c\u0648\u0632 \u0625\u062e\u0631\u0627\u062c \u0627\u0644\u0642\u064a\u0645\u0629 \u0639\u0646\u062f \u0627\u0644\u062d\u0646\u0641\u064a\u0629 [[1]].\n\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u062b\u0627\u0644\u062b: \u0627\u0644\u0648\u0627\u062c\u0628 \u0625\u062e\u0631\u0627\u062c\u0647\u0627 \u0637\u0639\u0627\u0645\u0627 \u0639\u0646\u062f \u0627\u0644\u062c\u0645\u0647\u0648\u0631 [[1]].');
    ok('P25a questions 3 and 18: the first view held, the second goes out as "al-qawl al-awwal:" and the third as "al-qawl al-thani:"',
      a.text.startsWith('\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u0623\u0648\u0644: \u064a\u062c\u0648\u0632 \u0625\u062e\u0631\u0627\u062c \u0627\u0644\u0642\u064a\u0645\u0629') && a.text.includes('\n\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u062b\u0627\u0646\u064a: \u0627\u0644\u0648\u0627\u062c\u0628 \u0625\u062e\u0631\u0627\u062c\u0647\u0627') && a.s.holds.unsupported_attribution === 1, ascii(a.text));
    const c = {};
    const seq = ['\u0627\u0644\u0623\u0648\u0644 \u2014 \u062d\u062f\u064a\u062b \u0627\u0644\u063a\u0631 \u0627\u0644\u0645\u062d\u062c\u0644\u064a\u0646', '\u0627\u0644\u062b\u0627\u0644\u062b \u2014 \u0625\u062d\u0633\u0627\u0646 \u0627\u0644\u0648\u0636\u0648\u0621', '\u0627\u0644\u062d\u0627\u0644\u0629 \u0627\u0644\u062b\u0627\u0646\u064a\u0629: \u0627\u0644\u063a\u0636\u0628 \u0627\u0644\u0634\u062f\u064a\u062f', '\u0648\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u0623\u0648\u0644 \u0623\u0631\u062c\u062d', '\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u0623\u0648\u0644 \u0623\u0631\u062c\u062d \u0639\u0646\u062f\u064a'].map((t) => (UNITS.renumberKindOrdinal ? UNITS.renumberKindOrdinal(t, c).value : t));
    ok('P25b the list form only: a bare "al-thalith --" after "al-awwal --" is "al-thani --", a feminine keeps its gender, and prose ("al-qawl al-awwal arjah") is not touched',
      seq[1].startsWith('\u0627\u0644\u062b\u0627\u0646\u064a \u2014 ') && seq[2].startsWith('\u0627\u0644\u062d\u0627\u0644\u0629 \u0627\u0644\u0623\u0648\u0644\u0649: ') && seq[3] === '\u0648\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u0623\u0648\u0644 \u0623\u0631\u062c\u062d' && seq[4] === '\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u0623\u0648\u0644 \u0623\u0631\u062c\u062d \u0639\u0646\u062f\u064a', ascii(JSON.stringify(seq)));
  }

  // ---------------------------------------------------------------- P26 (PIPES3, C) round 8, 5: lines that are only "."
  {
    const UNITS = await esm('lib/bw2-units.js');
    const rows = [{ ref: 1, kind: 'encyclopedia', title: 'a', fullText: '\u062a\u0627\u0631\u0643 \u0627\u0644\u0635\u0644\u0627\u0629 \u064a\u0642\u062a\u0644 \u062d\u062f\u0627 \u0644\u0627 \u0643\u0641\u0631\u0627 \u0639\u0646\u062f \u0627\u0644\u0645\u0627\u0644\u0643\u064a\u0629 \u0648\u0627\u0644\u0634\u0627\u0641\u0639\u064a\u0629. \u0648\u0647\u0648 \u0641\u0627\u0633\u0642 \u0644\u0627 \u064a\u0642\u062a\u0644 \u0639\u0646\u062f \u0627\u0644\u062d\u0646\u0641\u064a\u0629.' }];
    const out = [];
    const r = UNITS.createBw2Releaser({ rows, emit: (p) => { out.push(p); return true; } });
    r.push('\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u062b\u0627\u0644\u062b: \u064a\u0642\u062a\u0644 \u062d\u062f\u0627 \u0644\u0627 \u0643\u0641\u0631\u0627 \u0639\u0646\u062f \u0627\u0644\u0645\u0627\u0644\u0643\u064a\u0629 \u0648\u0627\u0644\u0634\u0627\u0641\u0639\u064a\u0629 [[1]].\n. [[1]]\n\u0648\u0644\u0623\u0646\u0647 \u062a\u0639\u0627\u0644\u0649 \u0623\u0645\u0631 \u0628\u0642\u062a\u0644 \u0627\u0644\u0645\u0634\u0631\u0643\u064a\u0646 \u062b\u0645 \u0642\u0627\u0644:\n<verse surah_num="9" ayah="5"></verse>.\n\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u0631\u0627\u0628\u0639: \u0647\u0648 \u0641\u0627\u0633\u0642 \u0644\u0627 \u064a\u0642\u062a\u0644 \u0639\u0646\u062f \u0627\u0644\u062d\u0646\u0641\u064a\u0629 [[1]].\n');
    const s = await r.end();
    const text = out.join('');
    ok('P26a question 5: no line of the answer is "." alone -- a unit of punctuation is empty, and the stop after a verse card is taken off, the card kept',
      !/(?:^|\n)\s*[.\u060c]\s*(?:\n|$)/u.test(text) && text.includes('<verse surah_num="9" ayah="5"></verse>\n') && !text.includes('</verse>.') && text.includes('\u0647\u0648 \u0641\u0627\u0633\u0642 \u0644\u0627 \u064a\u0642\u062a\u0644') && s.holds.empty === 1,
      ascii(JSON.stringify({ text, holds: s.holds })));
    ok('P26b the tests: "." and ". [[1]]" are empty, "wa-ma." still is; a stop after a closing card tag at the end goes, a card mid-unit keeps what follows it',
      UNITS.onlyFunctionWords('.') && UNITS.onlyFunctionWords('. [[1]]') && UNITS.onlyFunctionWords('\u0648\u0645\u0627.') && !UNITS.onlyFunctionWords('\u064a\u062c\u0648\u0632.')
      && typeof UNITS.withoutCardTail === 'function' && UNITS.withoutCardTail('\u0642\u0627\u0644: <verse surah_num="9" ayah="5"></verse>.') === '\u0642\u0627\u0644: <verse surah_num="9" ayah="5"></verse>'
      && UNITS.withoutCardTail('<verse surah_num="9" ayah="5"></verse> \u062b\u0645 \u0643\u0644\u0627\u0645.') === '<verse surah_num="9" ayah="5"></verse> \u062b\u0645 \u0643\u0644\u0627\u0645.');
  }

  // ---------------------------------------------------------------- P27 (PIPES3, F) round 8, 11: "al-hadith al-warid fi ..." names no hadith
  {
    const UNITS = await esm('lib/bw2-units.js');
    const Q11 = '\u0645\u0627 \u0627\u0644\u062d\u062f\u064a\u062b \u0627\u0644\u0648\u0627\u0631\u062f \u0641\u064a \u0641\u0636\u0644 \u0627\u0644\u0633\u0648\u0627\u0643\u061f \u0648\u0645\u0646 \u0631\u0648\u0627\u0647\u061f';
    const Q14 = '\u0645\u0627 \u0627\u0644\u062d\u062f\u064a\u062b \u0627\u0644\u0630\u064a \u0631\u0648\u0627\u0647 \u0645\u0633\u0644\u0645 \u0641\u064a \u0641\u0636\u0644 \u0627\u0644\u0648\u0636\u0648\u0621\u061f';
    ok('P27a questions 11 and 14: "al-hadith" + a description is not an asked matn (so no source question waits on one); "hadith: X", "al-hadith: X" and "hadith X" still are',
      UNITS.askedHadithOf(Q11) === '' && !UNITS.asksHadithSource(Q11) && UNITS.askedHadithOf(Q14) === ''
      && UNITS.askedHadithOf('\u0645\u0627 \u0635\u062d\u0629 \u0627\u0644\u062d\u062f\u064a\u062b: \u0645\u0646 \u063a\u0634\u0646\u0627 \u0641\u0644\u064a\u0633 \u0645\u0646\u0627\u061f') === '\u0645\u0646 \u063a\u0634\u0646\u0627 \u0641\u0644\u064a\u0633 \u0645\u0646\u0627'
      && UNITS.askedHadithOf('\u0645\u0627 \u0635\u062d\u0629 \u062d\u062f\u064a\u062b: \u0625\u0646\u0645\u0627 \u0627\u0644\u0623\u0639\u0645\u0627\u0644 \u0628\u0627\u0644\u0646\u064a\u0627\u062a\u061f \u0648\u0645\u0646 \u0623\u062e\u0631\u062c\u0647\u061f') === '\u0625\u0646\u0645\u0627 \u0627\u0644\u0623\u0639\u0645\u0627\u0644 \u0628\u0627\u0644\u0646\u064a\u0627\u062a'
      && UNITS.askedHadithOf('\u0645\u0627 \u0635\u062d\u0629 \u062d\u062f\u064a\u062b \u0627\u0644\u0646\u0638\u0627\u0641\u0629 \u0645\u0646 \u0627\u0644\u0625\u064a\u0645\u0627\u0646\u061f') === '\u0627\u0644\u0646\u0638\u0627\u0641\u0629 \u0645\u0646 \u0627\u0644\u0625\u064a\u0645\u0627\u0646',
      ascii(JSON.stringify([UNITS.askedHadithOf(Q11), UNITS.askedHadithOf(Q14)])));
    const rows = [{ ref: 1, kind: 'encyclopedia', title: 'a', fullText: '\u0627\u0644\u0633\u0648\u0627\u0643 \u0645\u0637\u0647\u0631\u0629 \u0644\u0644\u0641\u0645 \u0645\u0631\u0636\u0627\u0629 \u0644\u0644\u0631\u0628. \u0648\u0647\u0648 \u0633\u0646\u0629 \u0645\u0624\u0643\u062f\u0629 \u0639\u0646\u062f \u0643\u0644 \u0635\u0644\u0627\u0629.' }];
    const out = [];
    const r = UNITS.createBw2Releaser({ rows, emit: (p) => { out.push(p); return true; }, askedMatn: UNITS.askedHadithOf(Q11), sourceQuestion: UNITS.asksHadithSource(Q11) });
    r.push('\u0627\u0644\u0633\u0648\u0627\u0643 \u0633\u0646\u0629 \u0645\u0624\u0643\u062f\u0629 \u0639\u0646\u062f \u0643\u0644 \u0635\u0644\u0627\u0629 [[1]].\n');
    const s = await r.end();
    ok('P27b question 11 through the releaser: its first unit goes out, instead of waiting for a proof of "al-warid fi fadl al-siwak" that no unit can give',
      out.join('').startsWith('\u0627\u0644\u0633\u0648\u0627\u0643 \u0633\u0646\u0629 \u0645\u0624\u0643\u062f\u0629') && s.released === 1, ascii(JSON.stringify({ text: out.join(''), holds: s.holds })));
  }

  // ---------------------------------------------------------------- P28 (PIPES3, F) round 8, 9: the named hadith asked in its own words
  {
    const Q9 = '\u0645\u0627 \u062f\u0631\u062c\u0629 \u062d\u062f\u064a\u062b: \u0623\u0646\u0627 \u0645\u062f\u064a\u0646\u0629 \u0627\u0644\u0639\u0644\u0645 \u0648\u0639\u0644\u064a \u0628\u0627\u0628\u0647\u0627\u061f';
    const MATN = '\u0627\u0646\u0627 \u0645\u062f\u064a\u0646\u0647 \u0627\u0644\u0639\u0644\u0645 \u0648\u0639\u0644\u064a \u0628\u0627\u0628\u0647\u0627';
    ok('P28a question 9: the issue query lost the hadith\'s words (frame words); the hadith query is the matn itself, a trailing grade word taken off, and none for a question that names no hadith',
      BW2.libraryQuery(Q9) !== MATN && typeof BW2.hadithLibraryQuery === 'function' && BW2.hadithLibraryQuery(Q9) === MATN
      && BW2.hadithLibraryQuery('\u0647\u0644 \u062d\u062f\u064a\u062b: \u0627\u0644\u0643\u0644\u0645\u0629 \u0627\u0644\u0637\u064a\u0628\u0629 \u0635\u062f\u0642\u0629 \u062b\u0627\u0628\u062a\u061f') === '\u0627\u0644\u0643\u0644\u0645\u0647 \u0627\u0644\u0637\u064a\u0628\u0647 \u0635\u062f\u0642\u0647'
      && BW2.hadithLibraryQuery('\u0645\u0627 \u062d\u0643\u0645 \u0635\u0644\u0627\u0629 \u0627\u0644\u062c\u0645\u0627\u0639\u0629\u061f') === '' && BW2.hadithLibraryQuery('\u0645\u0627 \u0627\u0644\u062d\u062f\u064a\u062b \u0627\u0644\u0648\u0627\u0631\u062f \u0641\u064a \u0641\u0636\u0644 \u0627\u0644\u0633\u0648\u0627\u0643\u061f \u0648\u0645\u0646 \u0631\u0648\u0627\u0647\u061f') === '',
      ascii(BW2.libraryQuery(Q9)));
    const seen = [];
    const runTool = async (name, input, ctx) => {
      if (name !== 'search_library') return { text: '', added: [], calls: 0 };
      seen.push(input.query);
      for (let i = 0; i < 4; i += 1) ctx.table.add({ kind: 'lib_book', title: 'b ' + input.query + ' ' + i, recordId: 'lib:' + input.query + ':' + i, text: input.query + ' ' + i });
      return { text: '', added: [], calls: 1 };
    };
    const g = await BW2.gatherBw2({ question: Q9, libFlagValue: 'on', libToken: 't', budgetMs: 800,
      deps: { runTool, searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, scholarBooksOf: () => null } });
    const lib = g.results.library;
    const mine = lib.filter((row) => String(row.recordId).startsWith('lib:' + MATN + ':'));
    ok('P28b question 9 end to end: the library is also asked the matn, its three rows come after every other member\'s',
      seen.includes(MATN) && mine.length === 3 && lib.indexOf(mine[0]) === lib.length - 3, ascii(JSON.stringify(seen)));
  }

  // ---------------------------------------------------------------- P29 (PIPES3) round 8, 17: "the texts carry one view" is not the marker
  {
    const UNITS = await esm('lib/bw2-units.js');
    const H17 = '\u0627\u0644\u0646\u0635\u0648\u0635 \u0627\u0644\u062a\u064a \u0628\u064a\u0646 \u064a\u062f\u064a \u062a\u0639\u0631\u0636 \u0642\u0648\u0644\u0627 \u0648\u0627\u062d\u062f\u0627 \u0641\u064a \u0627\u0644\u0645\u0633\u0623\u0644\u0629\u060c \u0648\u0647\u0648 \u0627\u0644\u0645\u0646\u0639\u060c \u0648\u0644\u0645 \u0623\u0642\u0641 \u0641\u064a\u0647\u0627 \u0639\u0644\u0649 \u0646\u0635 \u064a\u062d\u0643\u064a \u0642\u0648\u0644 \u0627\u0644\u0645\u062c\u064a\u0632\u064a\u0646 \u0623\u0648 \u0623\u062f\u0644\u062a\u0647\u0645\u060c \u0641\u0644\u0627 \u0623\u0633\u062a\u0637\u064a\u0639 \u0639\u0631\u0636 \u0627\u0644\u062e\u0644\u0627\u0641 \u0639\u0644\u0649 \u0648\u062c\u0647\u0647.';
    const H7_5 = '\u0627\u0644\u0628\u062a\u0643\u0648\u064a\u0646 \u0648\u0627\u0644\u0639\u0645\u0644\u0627\u062a \u0627\u0644\u0631\u0642\u0645\u064a\u0629 \u0644\u0645 \u064a\u0631\u062f \u0641\u064a\u0647\u0627 \u0646\u0635 \u0645\u0628\u0627\u0634\u0631 \u0641\u064a\u0645\u0627 \u0628\u064a\u0646 \u064a\u062f\u064a \u0645\u0646 \u0647\u0630\u0647 \u0627\u0644\u0645\u0635\u0627\u062f\u0631\u060c \u0644\u0643\u0646 \u0627\u0644\u0646\u0635\u0648\u0635 \u0639\u0627\u0644\u062c\u062a \u0645\u0627 \u064a\u0642\u0627\u0631\u0628\u0647\u0627.';
    const H6_17 = '\u0627\u0644\u0646\u0635\u0648\u0635 \u0627\u0644\u0645\u062a\u0627\u062d\u0629 \u0646\u0642\u0644\u062a \u0627\u0644\u062d\u062f\u064a\u062b \u0648\u0627\u0639\u062a\u0645\u062f\u062a\u0647 \u0623\u0635\u0644\u0627 \u0644\u0642\u0627\u0639\u062f\u0629 \u0641\u0642\u0647\u064a\u0629\u060c \u0644\u0643\u0646\u0647\u0627 \u0644\u0645 \u062a\u0630\u0643\u0631 \u062a\u062e\u0631\u064a\u062c\u0647 \u0648\u0644\u0627 \u0627\u0644\u062d\u0643\u0645 \u0639\u0644\u0649 \u0625\u0633\u0646\u0627\u062f\u0647\u060c \u0641\u0644\u0645 \u0623\u0642\u0641 \u0639\u0644\u0649 \u0646\u0635 \u0647\u0646\u0627 \u064a\u0628\u064a\u0646 \u062f\u0631\u062c\u0629 \u0635\u062d\u062a\u0647 \u0635\u0631\u0627\u062d\u0629.';
    ok('P29a question 17\'s opening (one view carried, the other side not) is partial coverage; round 7\'s 5 and round 6\'s 17 still read as the marker (PIPES2 fix 3)',
      !UNITS.admitsNotCovered(H17) && UNITS.admitsNotCovered(H7_5) && UNITS.admitsNotCovered(H6_17));
    const rows = [{ ref: 1, kind: 'fatwa', title: 'a', passage: '\u0627\u0644\u0627\u062d\u062a\u0641\u0627\u0644 \u0628\u0627\u0644\u0645\u0648\u0644\u062f \u0627\u0644\u0646\u0628\u0648\u064a \u0628\u062f\u0639\u0629 \u063a\u064a\u0631 \u0645\u0634\u0631\u0648\u0639\u0629.', fullText: '\u0627\u0644\u0627\u062d\u062a\u0641\u0627\u0644 \u0628\u0627\u0644\u0645\u0648\u0644\u062f \u0627\u0644\u0646\u0628\u0648\u064a \u0628\u062f\u0639\u0629 \u063a\u064a\u0631 \u0645\u0634\u0631\u0648\u0639\u0629.' }];
    const out = [];
    const r = UNITS.createBw2Releaser({ rows, emit: (p) => { out.push(p); return true; } });
    r.push(H17 + '\n\u0627\u0644\u0627\u062d\u062a\u0641\u0627\u0644 \u0628\u0627\u0644\u0645\u0648\u0644\u062f \u0627\u0644\u0646\u0628\u0648\u064a \u0628\u062f\u0639\u0629 \u063a\u064a\u0631 \u0645\u0634\u0631\u0648\u0639\u0629 [[1]].\n');
    const s = await r.end();
    ok('P29b question 17 through the releaser: the answer goes on after its opening instead of being handed to the old path',
      !s.notCovered && out.join('').includes('\u0627\u0644\u0627\u062d\u062a\u0641\u0627\u0644 \u0628\u0627\u0644\u0645\u0648\u0644\u062f \u0627\u0644\u0646\u0628\u0648\u064a \u0628\u062f\u0639\u0629'), ascii(JSON.stringify({ text: out.join(''), holds: s.holds })));
  }

  // ---------------------------------------------------------------- P30 (PIPES4, B) round 9, 3 and 16: "al-qawl" numbering after PIPES3 fix 2
  {
    const UNITS = await esm('lib/bw2-units.js');
    const rel = async (fullText, writer) => {
      const out = [];
      const r = UNITS.createBw2Releaser({ rows: [{ ref: 1, kind: 'lib_book', title: 'a', fullText }], emit: (p) => { out.push(p); return true; } });
      r.push(writer + '\n');
      const s = await r.end();
      return { text: out.join(''), s };
    };
    const a = await rel('\u0627\u062e\u062a\u0644\u0641 \u0627\u0644\u0639\u0644\u0645\u0627\u0621 \u0627\u0644\u0645\u0639\u0627\u0635\u0631\u0648\u0646 \u0641\u064a \u0647\u0630\u0647 \u0627\u0644\u0639\u0642\u0648\u062f \u0639\u0644\u0649 \u0623\u0642\u0648\u0627\u0644: \u062a\u062d\u0631\u064a\u0645 \u062c\u0645\u064a\u0639 \u0623\u0646\u0648\u0627\u0639 \u0639\u0642\u0648\u062f \u0627\u0644\u062e\u064a\u0627\u0631\u0627\u062a. \u0625\u0628\u0627\u062d\u0629 \u062c\u0645\u064a\u0639 \u0623\u0646\u0648\u0627\u0639 \u0639\u0642\u0648\u062f \u0627\u0644\u062e\u064a\u0627\u0631\u0627\u062a. \u0625\u0628\u0627\u062d\u0629 \u062e\u064a\u0627\u0631 \u0627\u0644\u0634\u0631\u0627\u0621 \u0648\u062a\u062d\u0631\u064a\u0645 \u062e\u064a\u0627\u0631 \u0627\u0644\u0628\u064a\u0639.', '\u0648\u0642\u062f \u0627\u062e\u062a\u0644\u0641 \u0627\u0644\u0639\u0644\u0645\u0627\u0621 \u0627\u0644\u0645\u0639\u0627\u0635\u0631\u0648\u0646 \u0641\u064a \u0647\u0630\u0647 \u0627\u0644\u0639\u0642\u0648\u062f \u0639\u0644\u0649 \u0623\u0642\u0648\u0627\u0644: \u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u0623\u0648\u0644: \u062a\u062d\u0631\u064a\u0645 \u062c\u0645\u064a\u0639 \u0623\u0646\u0648\u0627\u0639 \u0639\u0642\u0648\u062f \u0627\u0644\u062e\u064a\u0627\u0631\u0627\u062a [[1]].\n\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u062b\u0627\u0646\u064a: \u0625\u0628\u0627\u062d\u0629 \u062c\u0645\u064a\u0639 \u0623\u0646\u0648\u0627\u0639 \u0639\u0642\u0648\u062f \u0627\u0644\u062e\u064a\u0627\u0631\u0627\u062a [[1]].\n\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u062b\u0627\u0644\u062b: \u0625\u0628\u0627\u062d\u0629 \u062e\u064a\u0627\u0631 \u0627\u0644\u0634\u0631\u0627\u0621 \u0648\u062a\u062d\u0631\u064a\u0645 \u062e\u064a\u0627\u0631 \u0627\u0644\u0628\u064a\u0639 [[1]].');
    ok('P30a question 3: "... ala aqwal: al-qawl al-awwal: ..." inside a line counts, so the next list lines stay "al-thani" and "al-thalith"',
      a.text.includes('\n\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u062b\u0627\u0646\u064a: \u0625\u0628\u0627\u062d\u0629 \u062c\u0645\u064a\u0639') && a.text.includes('\n\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u062b\u0627\u0644\u062b: \u0625\u0628\u0627\u062d\u0629 \u062e\u064a\u0627\u0631') && !a.text.includes('\n\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u0623\u0648\u0644:'), ascii(a.text));
    const b = await rel('\u0642\u064a\u0644 \u0625\u0646 \u0627\u0644\u0645\u0646\u0641\u0631\u062f \u064a\u0643\u0648\u0646 \u0635\u0641\u0627 \u0648\u062d\u062f\u0647\u060c \u0648\u0635\u0644\u0627\u062a\u0647 \u0635\u062d\u064a\u062d\u0629. \u0648\u0642\u064a\u0644 \u0625\u0646 \u0635\u0644\u0627\u0629 \u0627\u0644\u0645\u0646\u0641\u0631\u062f \u062e\u0644\u0641 \u0627\u0644\u0635\u0641 \u0628\u0627\u0637\u0644\u0629.', '\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u0623\u0648\u0644: \u0635\u062d\u0629 \u0635\u0644\u0627\u062a\u0647\u060c \u0648\u0647\u0648 \u0645\u0630\u0647\u0628 \u0627\u0644\u062d\u0646\u0641\u064a\u0629 \u0648\u0627\u0644\u0645\u0627\u0644\u0643\u064a\u0629 \u0648\u0627\u0644\u0634\u0627\u0641\u0639\u064a\u0629.\n\u0642\u064a\u0644 \u0625\u0646 \u0627\u0644\u0645\u0646\u0641\u0631\u062f \u064a\u0643\u0648\u0646 \u0635\u0641\u0627 \u0648\u062d\u062f\u0647\u060c \u0648\u0635\u0644\u0627\u062a\u0647 \u0635\u062d\u064a\u062d\u0629 [[1]].\n\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u062b\u0627\u0646\u064a: \u0628\u0637\u0644\u0627\u0646 \u0635\u0644\u0627\u062a\u0647 [[1]].\n\u0648\u0642\u064a\u0644 \u0625\u0646 \u0635\u0644\u0627\u0629 \u0627\u0644\u0645\u0646\u0641\u0631\u062f \u062e\u0644\u0641 \u0627\u0644\u0635\u0641 \u0628\u0627\u0637\u0644\u0629 [[1]].');
    ok('P30b question 16: the first view is held but its text comes out under no number, so the second view stays "al-qawl al-thani"',
      b.text.startsWith('\u0642\u064a\u0644 \u0625\u0646 \u0627\u0644\u0645\u0646\u0641\u0631\u062f') && b.text.includes('\n\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u062b\u0627\u0646\u064a: \u0628\u0637\u0644\u0627\u0646 \u0635\u0644\u0627\u062a\u0647') && !b.text.includes('\u0627\u0644\u0642\u0648\u0644 \u0627\u0644\u0623\u0648\u0644') && b.s.holds.uncited_attribution === 1, ascii(JSON.stringify({ text: b.text, holds: b.s.holds })));
  }

  // ---------------------------------------------------------------- P31 (PIPES4, D) round 9, 16: a question-form title with nothing under it
  {
    const UNITS = await esm('lib/bw2-units.js');
    const out = [];
    const r = UNITS.createBw2Releaser({ rows: [{ ref: 1, kind: 'fatwa', title: 'a', fullText: '\u062d\u062f\u064a\u062b \u0648\u0627\u0628\u0635\u0629 \u0646\u0635 \u0641\u064a \u0627\u0644\u0645\u0633\u0623\u0644\u0629. \u0641\u0627\u0630\u0627 \u062a\u064a\u0633\u0631 \u0644\u0647 \u0645\u0646 \u064a\u0635\u0627\u0641\u0647 \u0641\u0644\u0627 \u0628\u0627\u0633 \u0627\u0646 \u0634\u0627\u0621 \u0627\u0644\u0644\u0647. \u0648\u0644\u064a\u0633 \u0644\u0647 \u0627\u0644\u062d\u0642 \u0641\u064a \u0627\u0646 \u064a\u062c\u0630\u0628 \u0627\u062d\u062f\u0627 \u0645\u0646 \u0627\u0644\u0635\u0641.' }], emit: (p) => { out.push(p); return true; } });
    r.push('\u062d\u062f\u064a\u062b \u0648\u0627\u0628\u0635\u0629 \u0646\u0635 \u0641\u064a \u0627\u0644\u0645\u0633\u0623\u0644\u0629 [[1]].\n\u0645\u0633\u0627\u0644\u0629: \u0647\u0644 \u064a\u062a\u0642\u062f\u0645 \u0639\u0646 \u064a\u0645\u064a\u0646 \u0627\u0644\u0627\u0645\u0627\u0645\u061f\n\u0645\u0633\u0627\u0644\u0629: \u0647\u0644 \u064a\u062c\u0630\u0628 \u0627\u062d\u062f\u0627 \u0645\u0646 \u0627\u0644\u0635\u0641\u061f\n\u0641\u0627\u0630\u0627 \u062a\u064a\u0633\u0631 \u0644\u0647 \u0645\u0646 \u064a\u0635\u0627\u0641\u0647 \u0641\u0644\u0627 \u0628\u0627\u0633 \u0627\u0646 \u0634\u0627\u0621 \u0627\u0644\u0644\u0647 [[1]].\n');
    const s = await r.end();
    const text = out.join('');
    ok('P31a question 16: "mas-ala: hal ...?" waits for a unit under it like any title -- the first, with none, is dropped, the second goes out with its unit',
      !text.includes('\u064a\u062a\u0642\u062f\u0645 \u0639\u0646 \u064a\u0645\u064a\u0646') && text.includes('\n\u0645\u0633\u0627\u0644\u0629: \u0647\u0644 \u064a\u062c\u0630\u0628 \u0627\u062d\u062f\u0627 \u0645\u0646 \u0627\u0644\u0635\u0641\u061f\n\u0641\u0627\u0630\u0627 \u062a\u064a\u0633\u0631') && s.holds.empty_heading === 1, ascii(JSON.stringify({ text, holds: s.holds })));
    ok('P31b the title reads the label form only: a speech verb before the colon quotes a question, an unlabelled question is a unit, and a mark on the title does not make it one',
      UNITS.isPlainTitleUnit('\u0645\u0633\u0623\u0644\u0629: \u0647\u0644 \u064a\u062a\u0642\u062f\u0645 \u0639\u0646 \u064a\u0645\u064a\u0646 \u0627\u0644\u0625\u0645\u0627\u0645\u061f') && !UNITS.isPlainTitleUnit('\u0642\u0627\u0644: \u0647\u0644 \u064a\u062a\u0642\u062f\u0645 \u0639\u0646 \u064a\u0645\u064a\u0646 \u0627\u0644\u0625\u0645\u0627\u0645\u061f') && !UNITS.isPlainTitleUnit('\u0641\u0642\u0627\u0644: \u0647\u0644 \u064a\u062a\u0642\u062f\u0645 \u0639\u0646 \u064a\u0645\u064a\u0646 \u0627\u0644\u0625\u0645\u0627\u0645\u061f')
      && UNITS.isPlainTitleUnit('\u0645\u0633\u0623\u0644\u0629: \u0647\u0644 \u064a\u062a\u0642\u062f\u0645 \u0639\u0646 \u064a\u0645\u064a\u0646 \u0627\u0644\u0625\u0645\u0627\u0645\u061f [[1]]') && !UNITS.isPlainTitleUnit('\u0641\u0647\u0644 \u064a\u062c\u0648\u0632 \u0630\u0644\u0643\u061f'));
  }


  // ---------------------------------------------------------------- P32 (PIPES4, E) round 9, 19: "wa-qala al-Nawawi fi mawdi akhar:" first
  {
    const UNITS = await esm('lib/bw2-units.js');
    // ITEM C5 -- 2026-10-15 brain-line (the owner's answer in the session: fix the fixture, keep the assertion). P32b's
    // first unit names al-Majmu' («قال النووي في المجموع»); C5 holds a unit that names a book the answer did not retrieve,
    // so P32b's row now IS that book (same text, same author). WAS: the row was «فتاوى النووي». P32a keeps its row.
    const P32B_BOOK = { title: 'المجموع شرح المهذب', bookTitle: 'المجموع شرح المهذب' };
    const rel = async (writer, over = null) => {
      const got = [];
      const r = UNITS.createBw2Releaser({ rows: [{ ref: 1, kind: 'lib_book', title: '\u0641\u062a\u0627\u0648\u0649 \u0627\u0644\u0646\u0648\u0648\u064a', bookTitle: '\u0641\u062a\u0627\u0648\u0649 \u0627\u0644\u0646\u0648\u0648\u064a', author: '\u0627\u0644\u0646\u0648\u0648\u064a', fullText: '\u0642\u0627\u0644 \u0627\u0644\u0646\u0648\u0648\u064a: \u0631\u0648\u064a\u0646\u0627\u0647 \u0645\u0646 \u0631\u0648\u0627\u064a\u0629 \u062c\u0645\u0627\u0639\u0629 \u0645\u0646 \u0627\u0644\u0635\u062d\u0627\u0628\u0629 \u0648\u0637\u0631\u0642\u0647 \u0643\u0644\u0647\u0627 \u0636\u0639\u064a\u0641\u0629 \u0648\u0644\u064a\u0633 \u0647\u0648 \u0628\u062b\u0627\u0628\u062a. \u0648\u0645\u0639\u0646\u0627\u0647 \u0645\u0646 \u0639\u0631\u0641 \u0646\u0641\u0633\u0647 \u0628\u0627\u0644\u0636\u0639\u0641 \u0639\u0631\u0641 \u0631\u0628\u0647 \u0628\u0627\u0644\u0642\u0648\u0629.' , ...(over || {}) }], emit: (p) => { got.push(p); return true; } });
      r.push(writer);
      const s = await r.end();
      return { text: got.join(''), s };
    };
    // ITEM A-6 (brain35, 2026-11-06): the row's old fullText WAS al-Nawawi's own sentence, and A-6's mediated-attribution
    // licence now releases a unit whose credit the cited row carries -- so the antecedent went out and this row had no held
    // unit left to depend on. The row is given a page of the same book that does not state this place, which is what the
    // fixture always meant: an antecedent held as unsupported_attribution, and the «في موضع آخر» that leans on it held with
    // it. P32b keeps the supported row and asserts the other half.
    const a = await rel('\u0642\u0627\u0644 \u0627\u0644\u0646\u0648\u0648\u064a: \u0631\u0648\u064a\u0646\u0627\u0647 \u0645\u0646 \u0631\u0648\u0627\u064a\u0629 \u062c\u0645\u0627\u0639\u0629 \u0645\u0646 \u0627\u0644\u0635\u062d\u0627\u0628\u0629 [[1]].\n\u0648\u0642\u0627\u0644 \u0627\u0644\u0646\u0648\u0648\u064a \u0641\u064a \u0645\u0648\u0636\u0639 \u0627\u062e\u0631: \u0637\u0631\u0642\u0647 \u0643\u0644\u0647\u0627 \u0636\u0639\u064a\u0641\u0629 \u0648\u0644\u064a\u0633 \u0647\u0648 \u0628\u062b\u0627\u0628\u062a [[1]].\n', { fullText: '\u0648\u0627\u0644\u0645\u0633\u062d \u0639\u0644\u0649 \u0627\u0644\u062e\u0641\u064a\u0646 \u062c\u0627\u0626\u0632 \u0639\u0646\u062f \u0623\u0647\u0644 \u0627\u0644\u0639\u0644\u0645 \u0641\u064a \u0627\u0644\u062d\u0636\u0631 \u0648\u0627\u0644\u0633\u0641\u0631.' });
    ok('P32a the group test still holds the antecedent and its dependent',
      !a.text.includes('\u0641\u064a \u0645\u0648\u0636\u0639 \u0627\u062e\u0631') && a.s.holds.unsupported_group === 1 && a.s.holds.dependent_on_held === 1, ascii(JSON.stringify({ text: a.text, holds: a.s.holds })));
    const b = await rel('\u0642\u0627\u0644 \u0627\u0644\u0646\u0648\u0648\u064a \u0641\u064a \u0627\u0644\u0645\u062c\u0645\u0648\u0639: \u00ab\u0644\u0627 \u064a\u0635\u062d \u0641\u064a \u0641\u0636\u0644 \u0630\u0644\u0643 \u062d\u062f\u064a\u062b \u0639\u0646\u062f \u0623\u0647\u0644 \u0627\u0644\u0646\u0642\u0644\u00bb [[1]].\n\u0648\u0642\u0627\u0644 \u0627\u0644\u0646\u0648\u0648\u064a \u0641\u064a \u0645\u0648\u0636\u0639 \u0627\u062e\u0631: \u0637\u0631\u0642\u0647 \u0643\u0644\u0647\u0627 \u0636\u0639\u064a\u0641\u0629 \u0648\u0644\u064a\u0633 \u0647\u0648 \u0628\u062b\u0627\u0628\u062a [[1]].\n\u0645\u0646 \u0639\u0631\u0641 \u0646\u0641\u0633\u0647 \u0628\u0627\u0644\u0636\u0639\u0641 \u0639\u0631\u0641 \u0631\u0628\u0647 \u0628\u0627\u0644\u0642\u0648\u0629 [[1]].\n', P32B_BOOK);
    ok('P32b after a first place that went out, the named "in another place" goes out; a speech verb with no sayer is still "speech", a named one alone is nothing',
      b.text.includes('\u0641\u064a \u0645\u0648\u0636\u0639 \u0627\u062e\u0631: \u0637\u0631\u0642\u0647') && b.text.includes('\u0645\u0646 \u0639\u0631\u0641 \u0646\u0641\u0633\u0647') && UNITS.dependentKind('\u0648\u0642\u0627\u0644 \u0641\u064a \u0645\u0648\u0636\u0639 \u0622\u062e\u0631: \u0627\u0644\u062f\u0639\u0627\u0621 \u0641\u0642\u0637') === 'speech' && UNITS.dependentKind('\u0648\u0642\u0627\u0644 \u0627\u0644\u0646\u0648\u0648\u064a: \u0647\u0630\u0627 \u062d\u062f\u064a\u062b \u0636\u0639\u064a\u0641') === '', ascii(b.text));
  }

  // ---------------------------------------------------------------- P33 (PIPES4, F) round 9, 15: the named scholar asks his own store
  {
    const BW = await esm('lib/before-writing-v2.js');
    const Q15 = '\u0645\u0627\u0630\u0627 \u0642\u0627\u0644 \u0627\u0644\u0634\u064a\u062e \u0627\u0628\u0646 \u0639\u062b\u064a\u0645\u064a\u0646 \u062d\u064a\u0646 \u0633\u0626\u0644 \u0639\u0646 \u062d\u0643\u0645 \u0628\u064a\u0639 \u0627\u0644\u0639\u064a\u0646\u0629\u061f';
    const n = BW.namedFatwaAsk ? BW.namedFatwaAsk(Q15) : null;
    ok('P33a question 15: the store is asked bay al-ina with Ibn Uthaymin as its scholar -- no name and no qala / suila in the words; a question naming nobody is unchanged',
      !!n && n.scholar === '\u0627\u0628\u0646 \u0639\u062b\u064a\u0645\u064a\u0646' && JSON.stringify(n.queries) === JSON.stringify(['\u0628\u064a\u0639 \u0627\u0644\u0639\u064a\u0646\u0629']) && BW.namedFatwaAsk('\u0645\u0627 \u062d\u0643\u0645 \u0634\u0631\u0627\u0621 \u0627\u0644\u0623\u0633\u0647\u0645 \u0645\u062b\u0644 \u0623\u0633\u0647\u0645 \u0627\u0644\u0628\u0646\u0648\u0643 \u0627\u0644\u0631\u0628\u0648\u064a\u0629\u061f') === null, ascii(JSON.stringify(n)));
    const calls = [];
    const runTool = async (name, input) => { calls.push({ name, ...input }); return { text: '', added: [], calls: 0 }; };
    await BW.gatherBw2({ question: Q15, band: 'adult', libFlagValue: '', libToken: '', lessonsToken: '', budgetMs: 800, deps: { runTool, fetchImpl: async () => { throw new Error('offline'); } } });
    const fat = calls.filter((c) => c.name === 'search_fatawa');
    ok('P33b question 15 through gatherBw2: every fatwa call carries the scholar, and none sends his name or the frame as its words (the narrow retry included)',
      fat.length >= 1 && fat.every((c) => c.scholar === '\u0627\u0628\u0646 \u0639\u062b\u064a\u0645\u064a\u0646' && !/\u0639\u062b\u064a\u0645\u064a\u0646|\u0642\u0627\u0644|\u0633\u0626\u0644/u.test(c.query)), ascii(JSON.stringify(fat)));
  }

  // ---------------------------------------------------------------- P24d (PIPES3, A, from the rounds 2-8 list) a passive has no subject
  {
    const UNITS = await esm('lib/bw2-units.js');
    ok('P24d round 6, 21: "wa-dhukira anna" written with its damma is the passive and points at nobody; "wa-dhakara anna" (16) still points back',
      UNITS.dependentKind('\u0648\u0630\u064f\u0643\u0631 \u0623\u0646 \u062c\u0645\u0647\u0648\u0631 \u0641\u0642\u0647\u0627\u0621 \u0627\u0644\u0623\u0645\u0635\u0627\u0631 \u0639\u0644\u0649 \u0623\u0646 \u0627\u0644\u0637\u0644\u0627\u0642 \u0628\u0644\u0641\u0638 \u0627\u0644\u062b\u0644\u0627\u062b \u062d\u0643\u0645\u0647 \u062d\u0643\u0645 \u0627\u0644\u0637\u0644\u0642\u0629 \u0627\u0644\u062b\u0627\u0644\u062b\u0629') === ''
      && UNITS.dependentKind('\u0648\u0630\u0643\u0631 \u0623\u0646 \u0627\u0644\u0641\u0642\u0647\u0627\u0621 \u0625\u0630\u0627 \u062c\u0648\u0632\u0648\u0627 \u0628\u064a\u0639 \u0627\u0644\u062a\u0645\u0631') === 'backref' && UNITS.dependentKind('\u0648\u0630\u064e\u0643\u064e\u0631\u064e \u0623\u0646 \u0627\u0644\u0641\u0642\u0647\u0627\u0621') === 'backref');
  }

  // ---------------------------------------------------------------- P2 the fatwa store in the reader's letters
  {
    const Q5 = '\u0645\u0627 \u062d\u0643\u0645 \u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0641\u0627\u062a\u062d\u0629 \u0644\u0644\u0645\u0623\u0645\u0648\u0645 \u0639\u0646\u062f \u0627\u0644\u0645\u0630\u0627\u0647\u0628 \u0627\u0644\u0623\u0631\u0628\u0639\u0629';
    const Q13 = '\u0645\u0627 \u062d\u0643\u0645 \u0627\u0644\u062a\u062f\u0627\u0648\u0644 \u0641\u064a \u0627\u0644\u0639\u0645\u0644\u0627\u062a \u0627\u0644\u0631\u0642\u0645\u064a\u0629\u061f';
    const Q_MARKED = '\u0645\u0627 \u062d\u064f\u0643\u0652\u0645\u064f \u0635\u064e\u0644\u0627\u0629\u0650 \u0627\u0644\u062e\u064e\u0648\u0652\u0641\u0650\u061f';
    ok('P2a question 5: the words are chosen folded and sent as written (the store does not fold: 74 fatwas against 0)',
      JSON.stringify(BW2.fatwaQueries(Q5)) === JSON.stringify(['\u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0641\u0627\u062a\u062d\u0629 \u0644\u0644\u0645\u0623\u0645\u0648\u0645'])
      && JSON.stringify(BW2.issueTerms(Q5)) === JSON.stringify(['\u0642\u0631\u0627\u0621\u0647', '\u0627\u0644\u0641\u0627\u062a\u062d\u0647', '\u0644\u0644\u0645\u0627\u0645\u0648\u0645']), ascii(JSON.stringify(BW2.fatwaQueries(Q5))));
    ok('P2b question 13 as written, and diacritics and punctuation are taken off without folding a letter',
      JSON.stringify(BW2.fatwaQueries(Q13)) === JSON.stringify(['\u0627\u0644\u062a\u062f\u0627\u0648\u0644 \u0627\u0644\u0639\u0645\u0644\u0627\u062a \u0627\u0644\u0631\u0642\u0645\u064a\u0629'])
      && JSON.stringify(BW2.fatwaQueries(Q_MARKED)) === JSON.stringify(['\u0635\u0644\u0627\u0629 \u0627\u0644\u062e\u0648\u0641']), ascii(JSON.stringify(BW2.fatwaQueries(Q_MARKED))));
    ok('P2c question 22: the honorific formulas stay out of the written words too',
      BW2.fatwaQueries(Q22).every((q) => !/\u0631\u0636\u064a|\u0648\u0633\u0644\u0645/u.test(q)) && BW2.fatwaQueries(Q22).join(' ').includes('\u0623\u0646\u0633'),
      ascii(JSON.stringify(BW2.fatwaQueries(Q22))));
    const byQuery = {};
    const runTool = async (name, input, ctx) => {
      if (name !== 'search_fatawa') return { text: '', added: [], calls: 0 };
      const tag = Object.keys(byQuery).length;
      byQuery[input.query] = tag;
      for (let i = 0; i < 4; i += 1) ctx.table.add({ kind: 'fatwa', title: 't' + tag + i, url: 'https://binbaz.org.sa/fatwas/' + tag + i, text: 'x' });
      return { text: '', added: [], calls: 1 };
    };
    const g = await BW2.gatherBw2({
      question: '\u0645\u0627 \u062d\u0643\u0645 \u0635\u064a\u0627\u0645 \u064a\u0648\u0645 \u0627\u0644\u062c\u0645\u0639\u0629 \u0648\u062d\u062f\u0647\u061f', budgetMs: 800,
      deps: { runTool, searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true },
      poolFatwas: false, // (CC30 F3: the fill of today and its cap of six; under F3 the turn ranks and cuts: rows CC30-F3a..d)
    });
    const order = g.results.fatwa.map((r) => r.url.slice(-2)).join(',');
    ok('P2d two answering queries take turns in the six places (question 10 kept its three carrying rows)',
      Object.keys(byQuery).length === 2 && order === '00,10,01,11,02,12', order);
  }

  // ---------------------------------------------------------------- P3 no coverage goes on by itself
  {
    const SSE = await esm('lib/finalized-sse-writer.js');
    const ASK = await esm('api/ask.js');
    const makeTarget = () => ({
      writes: [], ended: 0, statusCode: 0, headers: {}, headersSent: false,
      write(s) { this.headersSent = true; this.writes.push(String(s)); return true; },
      end() { this.ended += 1; return this; },
      status(c) { this.statusCode = c; return this; },
      setHeader(k, v) { this.headers[String(k).toLowerCase()] = v; return this; },
      getHeader(k) { return this.headers[String(k).toLowerCase()]; },
      flushHeaders() { this.headersSent = true; },
      json(o) { this.jsonBody = o; this.ended += 1; return this; },
      once() { return this; }, on() { return this; }, removeListener() { return this; },
    });
    const framesOf = (writes) => writes.join('').split('\n\n').filter((f) => f.startsWith('data: '))
      .map((f) => { try { return JSON.parse(f.slice(6)); } catch { return null; } }).filter(Boolean);
    const NOT_COVERED = BW2.BW2_NOT_COVERED;

    // P3a/P3b: the unit, over the real facade and the real wire.
    const unit = async (continueWhenNotCovered) => {
      const target = makeTarget();
      const facade = SSE.createFinalizedSseResponse(target, { finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [] }) });
      const out = await BW2.runBw2Turn({
        question: Q1, messages: [{ role: 'user', content: Q1 }], wire: BW2.createBw2Wire(facade),
        libFlagValue: 'on', libToken: 't', continueWhenNotCovered,
        deps: {
          runTool: async () => ({ text: '', added: [], calls: 0 }), searchStoredCorpus: async () => ({ records: [] }),
          encyclopediaReady: () => true, warmEncyclopedia: () => true,
          callWriter: async () => { throw new Error('the writer must not be called'); },
        },
      });
      return { out, target, frames: framesOf(target.writes) };
    };
    const on = await unit(true);
    ok('P3a no row in any of our sources, continuation on: handed back unfinished -- status frames only, no text, no offer, the response still open',
      on.out.continued === true && on.out.telemetry.continued === 'no_rows' && on.target.ended === 0
      && on.frames.length > 0 && on.frames.every((f) => f.type === 'ezik_status'), ascii(JSON.stringify(on.frames.map((f) => f.type))));
    const off = await unit(false);
    ok('P3b ...and with it off (the default) the turn ends as before: the not-covered sentence and the offer',
      !off.out.continued && off.target.ended === 1 && framesOf(off.target.writes).some((f) => f.type === 'ezik_live_offer')
      && off.frames.filter((f) => f.type === 'content_block_delta').map((f) => f.delta.text).join('') === NOT_COVERED);

    // P3e: a kept row, and the writer answers with its not-covered marker alone -- handed back as 'marker'.
    {
      const target = makeTarget();
      const facade = SSE.createFinalizedSseResponse(target, { finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [] }) });
      const UNITS = await esm('lib/bw2-units.js');
      const rec = { id: 'F9', term: 'x', part: 1, snippet: 'text about the issue', text: 'text about the issue' };
      const out = await BW2.runBw2Turn({
        question: Q1, messages: [{ role: 'user', content: Q1 }], wire: BW2.createBw2Wire(facade), continueWhenNotCovered: true,
        deps: {
          runTool: async () => ({ text: '', added: [], calls: 0 }), searchStoredCorpus: async () => ({ records: [rec] }),
          encyclopediaReady: () => true, warmEncyclopedia: () => true,
          ask: async () => '{"d":{"1":1}}',
          callWriter: async ({ onText }) => { onText(UNITS.BW2_NOT_COVERED_MARKER); return { stop_reason: 'end_turn', usage: {} }; },
        },
      });
      ok('P3e a kept row and the writer\'s marker alone: handed back as "marker", nothing written',
        out.continued === true && out.telemetry.continued === 'marker' && target.ended === 0
        && framesOf(target.writes).every((f) => f.type === 'ezik_status'), JSON.stringify(out.telemetry.continued));
    }

    // P3f: the switch. On in code; only the words that plainly mean off take it down.
    {
      const FLAGS = await esm('lib/free-brain/flag.js');
      const d = (v) => FLAGS.bw2ContinueDecision(v === undefined ? {} : { BW2_CONTINUE: v }).enabled;
      ok('P3f BW2_CONTINUE: default on; off/false/0 (any case) turn it off; anything else stays on',
        d() && d('on') && d('typo') && !d('off') && !d('FALSE') && !d('0') && FLAGS.BW2_CONTINUE_DEFAULT === true);
    }

    // P4: question 13's shape -- units that went out with their card, then the writer's marker.
    {
      const UNITS = await esm('lib/bw2-units.js');
      const S1 = '\u064a\u062c\u0648\u0632 \u0627\u0644\u062a\u0639\u0627\u0645\u0644 \u0628\u0627\u0644\u0639\u0645\u0644\u0627\u062a \u0625\u0630\u0627 \u0643\u0627\u0646 \u064a\u062f\u0627 \u0628\u064a\u062f';
      const S2 = '\u0648\u064a\u062d\u0631\u0645 \u062a\u0623\u062e\u064a\u0631 \u0627\u0644\u0642\u0628\u0636 \u0641\u064a \u0627\u0644\u0635\u0631\u0641';
      const rec = { id: 'F13', term: '\u0635\u0631\u0641', part: 26, snippet: S1 + '. ' + S2 + '.', text: S1 + '. ' + S2 + '.' };
      const p4 = async (continueWhenNotCovered) => {
        const target = makeTarget();
        const facade = SSE.createFinalizedSseResponse(target, { finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [] }) });
        const out = await BW2.runBw2Turn({
          question: '\u0645\u0627 \u062d\u0643\u0645 \u0627\u0644\u062a\u062f\u0627\u0648\u0644 \u0641\u064a \u0627\u0644\u0639\u0645\u0644\u0627\u062a \u0627\u0644\u0631\u0642\u0645\u064a\u0629\u061f', messages: [{ role: 'user', content: 'x' }], wire: BW2.createBw2Wire(facade),
          continueWhenNotCovered,
          deps: {
            runTool: async () => ({ text: '', added: [], calls: 0 }), searchStoredCorpus: async () => ({ records: [rec] }),
            encyclopediaReady: () => true, warmEncyclopedia: () => true, ask: async () => '{"d":{"1":1}}',
            callWriter: async ({ onText }) => {
              onText(S1 + ' [[1]]. ' + S2 + ' [[1]].\n');
              // As on the preview: the units stream and are checked before the marker comes.
              await new Promise((resolve) => setTimeout(resolve, 200));
              onText(UNITS.BW2_NOT_COVERED_MARKER);
              return { stop_reason: 'end_turn', usage: {} };
            },
          },
        });
        const frames = framesOf(target.writes);
        return { out, frames, text: frames.filter((f) => f.type === 'content_block_delta').map((f) => f.delta.text).join('') };
      };
      const a = await p4(true);
      const b = await p4(false);
      ok('P4a units went out with their card, then the marker: the answer ends there -- no not-covered sentence, no offer, not handed on',
        a.text.includes(S1) && a.text.includes(S2) && !a.text.includes(NOT_COVERED) && !a.frames.some((f) => f.type === 'ezik_live_offer')
        && !a.out.continued && a.out.telemetry.markerSeen === true && a.out.telemetry.unitsReleased >= 2,
        ascii(JSON.stringify({ t: a.out.telemetry.unitsReleased, text: a.text.slice(0, 60) })));
      ok('P4b ...and the same with the continuation switched off',
        b.text.includes(S1) && !b.text.includes(NOT_COVERED) && !b.frames.some((f) => f.type === 'ezik_live_offer'), ascii(b.text.slice(-80)));
    }

    // P5: question 21 -- the requested man, named in the answer, is the requested man.
    {
      const PLAN = await esm('lib/ask-plan.js');
      const ORV = await esm('lib/output-reviewer.js');
      const Q21 = '\u0645\u0627 \u0631\u0623\u064a \u0627\u0644\u0625\u0645\u0627\u0645 \u0627\u0628\u0646 \u062a\u064a\u0645\u064a\u0629 \u0641\u064a \u0637\u0644\u0627\u0642 \u0627\u0644\u062b\u0644\u0627\u062b \u0628\u0644\u0641\u0638 \u0648\u0627\u062d\u062f\u061f';
      const p = PLAN.planAsk([{ role: 'user', content: Q21 }], { policyEnabled: true });
      const identity = { id: String(p.requestedAuthorityId || ''), name: String(p.namedEntity || ''),
        status: p.requestedAuthorityId ? 'resolved' : (p.scholarCandidates.length > 1 ? 'ambiguous' : 'unresolved'), candidates: [] };
      const view = ORV.identityView(identity);
      const HIS = '\u0648\u0630\u0647\u0628 \u0634\u064a\u062e \u0627\u0644\u0625\u0633\u0644\u0627\u0645 \u0627\u0628\u0646 \u062a\u064a\u0645\u064a\u0629 \u0625\u0644\u0649 \u0623\u0646 \u0637\u0644\u0627\u0642 \u0627\u0644\u062b\u0644\u0627\u062b \u0628\u0644\u0641\u0638 \u0648\u0627\u062d\u062f \u064a\u0642\u0639 \u0637\u0644\u0642\u0629 \u0648\u0627\u062d\u062f\u0629\u060c \u0648\u0642\u0627\u0644 \u0627\u0628\u0646 \u0628\u0627\u0632 \u0628\u0645\u062b\u0644 \u0642\u0648\u0644 \u0627\u0628\u0646 \u062a\u064a\u0645\u064a\u0629.';
      const OTHER = '\u0648\u0642\u0627\u0644 \u0627\u0628\u0646 \u0628\u0627\u0632 \u0625\u0646 \u0637\u0644\u0627\u0642 \u0627\u0644\u062b\u0644\u0627\u062b \u0628\u0644\u0641\u0638 \u0648\u0627\u062d\u062f \u064a\u0642\u0639 \u0637\u0644\u0642\u0629 \u0648\u0627\u062d\u062f\u0629.';
      const r1 = ORV.requestedIdentityRespected(HIS, view);
      const r2 = ORV.requestedIdentityRespected(OTHER, view);
      ok('P5a question 21: the plan asks for Ibn Taymiyya, folded; an answer naming him (and another scholar) is respected -- no notice',
        p.attributionMode === 'namedScholarOpinion' && identity.status === 'resolved' && r1.respected === true && !r1.notice,
        ascii(JSON.stringify({ mode: p.attributionMode, status: identity.status, r1 })));
      ok('P5b ...an answer about another man only is still caught, with its notice',
        r2.respected === false && r2.reason === 'mismatch-another-authority' && !!r2.notice, ascii(JSON.stringify(r2)));
    }

    // P6: question 15's shape -- a hadith no row carries is held; the line crediting it goes with it.
    {
      const ROWTEXT = '\u0628\u0631 \u0627\u0644\u0648\u0627\u0644\u062f\u064a\u0646 \u0641\u0631\u0636 \u0639\u064a\u0646\u060c \u0648\u062e\u0644\u0627\u0641\u0647 \u062d\u0631\u0627\u0645\u060c \u0645\u0627 \u0644\u0645 \u064a\u0623\u0645\u0631\u0627 \u0628\u0634\u0631\u0643 \u0623\u0648 \u0645\u0639\u0635\u064a\u0629.';
      const rec = { id: 'F15', term: '\u0628\u0631 \u0627\u0644\u0648\u0627\u0644\u062f\u064a\u0646', part: 8, snippet: ROWTEXT, text: ROWTEXT };
      const U0 = '\u0628\u0631 \u0627\u0644\u0648\u0627\u0644\u062f\u064a\u0646 \u0641\u0631\u0636 \u0639\u064a\u0646\u060c \u0648\u062e\u0644\u0627\u0641\u0647 \u062d\u0631\u0627\u0645 [[1]].';
      const UH = '\u0648\u0642\u0627\u0644 \u0627\u0644\u0646\u0628\u064a \u0635\u0644\u0649 \u0627\u0644\u0644\u0647 \u0639\u0644\u064a\u0647 \u0648\u0633\u0644\u0645: \u00ab\u0631\u0636\u0627 \u0627\u0644\u0631\u0628 \u0641\u064a \u0631\u0636\u0627 \u0627\u0644\u0648\u0627\u0644\u062f\u060c \u0648\u0633\u062e\u0637 \u0627\u0644\u0631\u0628 \u0641\u064a \u0633\u062e\u0637 \u0627\u0644\u0648\u0627\u0644\u062f\u00bb.';
      const UC = '\u0645\u0646 \u062d\u062f\u064a\u062b \u0639\u0628\u062f \u0627\u0644\u0644\u0647 \u0628\u0646 \u0639\u0645\u0631\u0648 \u0631\u0636\u064a \u0627\u0644\u0644\u0647 \u0639\u0646\u0647\u0645\u0627.';
      const UW = '\u0648\u0648\u062c\u0647 \u0627\u0644\u062f\u0644\u0627\u0644\u0629 \u0623\u0646\u0647 \u062c\u0639\u0644 \u0631\u0636\u0627 \u0627\u0644\u0644\u0647 \u0641\u064a \u0631\u0636\u0627 \u0627\u0644\u0648\u0627\u0644\u062f.';
      const p6 = async (writer) => {
        const target = makeTarget();
        const facade = SSE.createFinalizedSseResponse(target, { finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [] }) });
        const out = await BW2.runBw2Turn({
          question: '\u0645\u0627 \u0627\u0644\u0623\u062f\u0644\u0629 \u0645\u0646 \u0627\u0644\u0642\u0631\u0622\u0646 \u0648\u0627\u0644\u0633\u0646\u0629 \u0639\u0644\u0649 \u0628\u0631 \u0627\u0644\u0648\u0627\u0644\u062f\u064a\u0646\u061f', messages: [{ role: 'user', content: 'x' }], wire: BW2.createBw2Wire(facade),
          deps: {
            runTool: async () => ({ text: '', added: [], calls: 0 }), searchStoredCorpus: async () => ({ records: [rec] }),
            encyclopediaReady: () => true, warmEncyclopedia: () => true, ask: async () => '{"d":{"1":1}}',
            callWriter: async ({ onText }) => { onText(writer); return { stop_reason: 'end_turn', usage: {} }; },
          },
        });
        return { out, text: framesOf(target.writes).filter((f) => f.type === 'content_block_delta').map((f) => f.delta.text).join('') };
      };
      const a = await p6([U0, UH, UC, UW].join('\n'));
      ok('P6a a held hadith takes its credit line ("from the hadith of ...") and "the point of evidence" with it; the released unit stays',
        a.text.includes('\u0641\u0631\u0636 \u0639\u064a\u0646') && !a.text.includes('\u0645\u0646 \u062d\u062f\u064a\u062b') && !a.text.includes('\u0648\u062c\u0647 \u0627\u0644\u062f\u0644\u0627\u0644\u0629') && !a.text.includes('\u0631\u0636\u0627 \u0627\u0644\u0631\u0628'),
        ascii(JSON.stringify({ held: a.out.telemetry.unitsHeld, dep: a.out.telemetry.heldDependentOnHeld, text: a.text.slice(-60) })));
      const b = await p6([U0, UC].join('\n'));
      ok('P6b a credit line after a released unit is checked as today (not held for leaning)',
        b.out.telemetry.heldDependentOnHeld === 0 && b.out.telemetry.heldDependentOpening === 0, JSON.stringify(b.out.telemetry));
      ok('P6c "rawahu X" is not a credit line: it may open a source answer by itself (FIX5, C7)',
        (await esm('lib/bw2-units.js')).dependentKind('\u0631\u0648\u0627\u0647 \u0627\u0644\u0628\u062e\u0627\u0631\u064a \u0648\u0645\u0633\u0644\u0645 \u0639\u0646 \u0623\u0646\u0633 \u0631\u0636\u064a \u0627\u0644\u0644\u0647 \u0639\u0646\u0647.') === ''
        && (await esm('lib/bw2-units.js')).dependentKind('\u0648\u0645\u0646 \u062d\u062f\u064a\u062b \u0623\u0628\u064a \u0647\u0631\u064a\u0631\u0629 \u0631\u0636\u064a \u0627\u0644\u0644\u0647 \u0639\u0646\u0647.') === 'credit');
    }

    // P7: question 27's shape -- a heading nothing released came under is not sent.
    {
      const UNITS = await esm('lib/bw2-units.js');
      const ROWTEXT = '\u0645\u0646 \u062a\u0631\u0643 \u0631\u0643\u0646\u0627 \u0645\u0646 \u0623\u0631\u0643\u0627\u0646 \u0627\u0644\u062d\u062c \u0644\u0645 \u064a\u062a\u0645 \u062d\u062c\u0647 \u0625\u0644\u0627 \u0628\u0647\u060c \u0648\u0645\u0646 \u062a\u0631\u0643 \u0648\u0627\u062c\u0628\u0627 \u0641\u0639\u0644\u064a\u0647 \u062f\u0645. \u0648\u0648\u0642\u062a \u0627\u0644\u062d\u062c \u0634\u0648\u0627\u0644 \u0648\u0630\u0648 \u0627\u0644\u0642\u0639\u062f\u0629 \u0648\u0639\u0634\u0631 \u0630\u064a \u0627\u0644\u062d\u062c\u0629.';
      const rec = { id: 'F27', term: '\u062d\u062c', part: 17, snippet: ROWTEXT, text: ROWTEXT };
      const writer = [
        '\u0623\u0648\u0644\u0627: \u0627\u0644\u062a\u0641\u0631\u064a\u0642 \u0628\u064a\u0646 \u0627\u0644\u0631\u0643\u0646 \u0648\u0627\u0644\u0648\u0627\u062c\u0628 \u0641\u064a \u0627\u0644\u062d\u062c',
        '\u0645\u0646 \u062a\u0631\u0643 \u0631\u0643\u0646\u0627 \u0645\u0646 \u0623\u0631\u0643\u0627\u0646 \u0627\u0644\u062d\u062c \u0644\u0645 \u064a\u062a\u0645 \u062d\u062c\u0647 \u0625\u0644\u0627 \u0628\u0647 [[1]].',
        '\u062b\u0627\u0646\u064a\u0627: \u0645\u0627 \u0646\u0635\u062a \u0639\u0644\u064a\u0647 \u0627\u0644\u0646\u0635\u0648\u0635 \u0645\u0646 \u0634\u0631\u0648\u0637 \u0627\u0644\u062d\u062c \u0648\u0623\u0631\u0643\u0627\u0646\u0647 \u0648\u0648\u0627\u062c\u0628\u0627\u062a\u0647 \u0648\u0633\u0646\u0646\u0647',
        '\u0648\u0642\u0627\u0644 \u0627\u0628\u0646 \u062a\u064a\u0645\u064a\u0629 \u0625\u0646 \u0627\u0644\u062d\u062c \u064a\u062c\u0628 \u0639\u0644\u0649 \u0627\u0644\u0641\u0648\u0631.',
        '\u062b\u0627\u0644\u062b\u0627: \u0645\u0633\u0627\u0626\u0644 \u0645\u062a\u0635\u0644\u0629 \u0648\u0631\u062f\u062a \u0641\u064a \u0627\u0644\u0646\u0635\u0648\u0635',
        '\u0648\u0648\u0642\u062a \u0627\u0644\u062d\u062c \u0634\u0648\u0627\u0644 \u0648\u0630\u0648 \u0627\u0644\u0642\u0639\u062f\u0629 \u0648\u0639\u0634\u0631 \u0630\u064a \u0627\u0644\u062d\u062c\u0629 [[1]].',
        '\u0631\u0627\u0628\u0639\u0627: \u0645\u0627 \u0644\u0645 \u0623\u0642\u0641 \u0639\u0644\u064a\u0647',
      ].join('\n');
      const target = makeTarget();
      const facade = SSE.createFinalizedSseResponse(target, { finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [] }) });
      const out = await BW2.runBw2Turn({
        question: '\u0645\u0627 \u0634\u0631\u0648\u0637 \u0627\u0644\u062d\u062c \u0648\u0623\u0631\u0643\u0627\u0646\u0647 \u0648\u0648\u0627\u062c\u0628\u0627\u062a\u0647 \u0648\u0633\u0646\u0646\u0647\u061f', messages: [{ role: 'user', content: 'x' }], wire: BW2.createBw2Wire(facade),
        deps: {
          runTool: async () => ({ text: '', added: [], calls: 0 }), searchStoredCorpus: async () => ({ records: [rec] }),
          encyclopediaReady: () => true, warmEncyclopedia: () => true, ask: async () => '{"d":{"1":1}}',
          callWriter: async ({ onText }) => { onText(writer); return { stop_reason: 'end_turn', usage: {} }; },
        },
      });
      const t = framesOf(target.writes).filter((f) => f.type === 'content_block_delta').map((f) => f.delta.text).join('');
      ok('P7a "first" and "third" go out with the units under them, "third" renumbered "second" (PIPES2 fix 11); the empty "second" and "fourth" do not',
        t.includes('\u0623\u0648\u0644\u0627') && t.includes('\u062b\u0627\u0646\u064a\u0627: \u0645\u0633\u0627\u0626\u0644 \u0645\u062a\u0635\u0644\u0629') && !t.includes('\u062b\u0627\u0644\u062b\u0627') && !t.includes('\u0631\u0627\u0628\u0639\u0627') && !t.includes('\u0645\u0627 \u0646\u0635\u062a \u0639\u0644\u064a\u0647')
        && t.indexOf('\u0623\u0648\u0644\u0627') < t.indexOf('\u0645\u0646 \u062a\u0631\u0643 \u0631\u0643\u0646\u0627') && t.indexOf('\u062b\u0627\u0646\u064a\u0627') < t.indexOf('\u0648\u0648\u0642\u062a \u0627\u0644\u062d\u062c')
        && out.telemetry.heldEmptyHeading === 2, ascii(JSON.stringify({ t: t.slice(0, 120), h: out.telemetry.heldEmptyHeading })));
      ok('P7b the heading test: an ordinal or markdown line with no sentence end is a heading; a sentence opening on an ordinal is not',
        UNITS.isHeadingUnit('\u062b\u0627\u0646\u064a\u0627: \u0623\u062f\u0644\u0629 \u0627\u0644\u0633\u0646\u0629 \u0627\u0644\u0646\u0628\u0648\u064a\u0629') && UNITS.isHeadingUnit('## \u0623\u062f\u0644\u0629 \u0627\u0644\u0633\u0646\u0629') && UNITS.isHeadingUnit('**\u062e\u0644\u0627\u0635\u0629**')
        && !UNITS.isHeadingUnit('\u0623\u0648\u0644\u0627 \u064a\u062c\u0628 \u0639\u0644\u064a\u0647 \u0623\u0646 \u064a\u062a\u0648\u0636\u0623.') && !UNITS.isHeadingUnit('\u0628\u0631 \u0627\u0644\u0648\u0627\u0644\u062f\u064a\u0646 \u0641\u0631\u0636 \u0639\u064a\u0646'));
    }

    // P11 (PIPES2 fix 3): round 7, question 5 -- an opening that says the gathered texts do not treat the question.
    {
      const UNITS = await esm('lib/bw2-units.js');
      const adm = (t) => typeof UNITS.admitsNotCovered === 'function' && UNITS.admitsNotCovered(t);
      const OPEN5 = '\u0627\u0644\u0628\u062a\u0643\u0648\u064a\u0646 \u0648\u0627\u0644\u0639\u0645\u0644\u0627\u062a \u0627\u0644\u0631\u0642\u0645\u064a\u0629 \u0644\u0645 \u064a\u0631\u062f \u0641\u064a\u0647\u0627 \u0646\u0635 \u0645\u0628\u0627\u0634\u0631 \u0641\u064a\u0645\u0627 \u0628\u064a\u0646 \u064a\u062f\u064a \u0645\u0646 \u0647\u0630\u0647 \u0627\u0644\u0645\u0635\u0627\u062f\u0631\u060c \u0644\u0643\u0646 \u0627\u0644\u0646\u0635\u0648\u0635 \u0639\u0627\u0644\u062c\u062a \u0645\u0627 \u064a\u0642\u0627\u0631\u0628\u0647\u0627 \u0645\u0646 \u062a\u062f\u0627\u0648\u0644 \u0627\u0644\u0639\u0645\u0644\u0627\u062a \u0641\u064a \u0623\u0633\u0648\u0627\u0642 \u0627\u0644\u0635\u0631\u0641 \u0627\u0644\u062f\u0648\u0644\u064a\u0629\u060c \u0648\u0636\u0648\u0627\u0628\u0637\u0647\u0627 \u0627\u0644\u0634\u0631\u0639\u064a\u0629. [[1]]';
      const OPEN8 = '\u0627\u0644\u0646\u0635\u0648\u0635 \u0627\u0644\u0645\u062a\u0627\u062d\u0629 \u0644\u0627 \u062a\u0633\u062a\u0648\u0641\u064a \u062c\u0648\u0627\u0628 \u0627\u0644\u0645\u0633\u0623\u0644\u0629 \u0643\u0627\u0645\u0644\u0629\u061b \u0641\u0644\u064a\u0633 \u0641\u064a\u0647\u0627 \u0628\u064a\u0627\u0646 \u0634\u0631\u0648\u0637 \u0627\u0644\u0635\u0644\u0627\u0629\u060c \u0648\u0644\u0627 \u0627\u0633\u062a\u064a\u0641\u0627\u0621 \u0644\u0648\u0627\u062c\u0628\u0627\u062a\u0647\u0627 \u0648\u0633\u0646\u0646\u0647\u0627 \u0639\u0644\u0649 \u0627\u0644\u062a\u0641\u0635\u064a\u0644.';
      const OPEN28 = '\u0627\u0644\u0646\u0635\u0648\u0635 \u0627\u0644\u0645\u062c\u0645\u0648\u0639\u0629 \u0647\u0646\u0627 \u0644\u0627 \u062a\u063a\u0637\u064a \u0627\u0644\u0645\u0633\u0623\u0644\u0629 \u0628\u0623\u0631\u0643\u0627\u0646\u0647\u0627 \u0627\u0644\u0623\u0631\u0628\u0639\u0629\u060c \u0648\u0625\u0646\u0645\u0627 \u062a\u0645\u0633 \u0623\u0637\u0631\u0627\u0641\u0627 \u0645\u062a\u0641\u0631\u0642\u0629 \u0645\u0646\u0647\u0627.';
      const GRADE6 = '\u0627\u0644\u0646\u0635\u0648\u0635 \u0627\u0644\u0645\u062a\u0627\u062d\u0629 \u0646\u0642\u0644\u062a \u0627\u0644\u062d\u062f\u064a\u062b \u0648\u0627\u0639\u062a\u0645\u062f\u062a\u0647 \u0623\u0635\u0644\u0627 \u0644\u0642\u0627\u0639\u062f\u0629 \u0641\u0642\u0647\u064a\u0629\u060c \u0644\u0643\u0646\u0647\u0627 \u0644\u0645 \u062a\u0630\u0643\u0631 \u062a\u062e\u0631\u064a\u062c\u0647 \u0648\u0644\u0627 \u0627\u0644\u062d\u0643\u0645 \u0639\u0644\u0649 \u0625\u0633\u0646\u0627\u062f\u0647\u060c \u0641\u0644\u0645 \u0623\u0642\u0641 \u0639\u0644\u0649 \u0646\u0635 \u0647\u0646\u0627 \u064a\u0628\u064a\u0646 \u062f\u0631\u062c\u0629 \u0635\u062d\u062a\u0647 \u0635\u0631\u0627\u062d\u0629.';
      const SCHOLARS = '\u0644\u0645 \u064a\u0631\u062f \u0641\u064a \u0627\u0644\u0643\u062a\u0627\u0628 \u0648\u0627\u0644\u0633\u0646\u0629 \u0646\u0635 \u0635\u0631\u064a\u062d \u0641\u064a \u062d\u0643\u0645 \u0627\u0644\u062a\u062f\u062e\u064a\u0646\u060c \u0648\u0644\u0630\u0644\u0643 \u0627\u062c\u062a\u0647\u062f \u0627\u0644\u0639\u0644\u0645\u0627\u0621 \u0641\u064a\u0647.';
      ok('P11a whole, not partial: question 5\'s opening and round 6\'s grading opening say our texts do not treat the question; question 8\'s, round 6 question 28\'s and a scholars\' "no explicit text in the Book" do not',
        adm(OPEN5) && adm(GRADE6) && !adm(OPEN8) && !adm(OPEN28) && !adm(SCHOLARS));
      const ROW = '\u062a\u062f\u0627\u0648\u0644 \u0627\u0644\u0639\u0645\u0644\u0627\u062a \u064a\u062e\u0636\u0639 \u0644\u0623\u062d\u0643\u0627\u0645 \u0627\u0644\u0635\u0631\u0641\u060c \u0641\u0628\u064a\u0639 \u0639\u0645\u0644\u0629 \u0628\u0639\u0645\u0644\u0629 \u0623\u062e\u0631\u0649 \u064a\u0634\u062a\u0631\u0637 \u0641\u064a\u0647 \u0623\u0646 \u064a\u0643\u0648\u0646 \u064a\u062f\u0627 \u0628\u064a\u062f.';
      const rec = { id: 'F5', term: '\u0635\u0631\u0641', part: 26, snippet: ROW, text: ROW };
      const writer = [OPEN5, '\u0641\u0628\u064a\u0639 \u0639\u0645\u0644\u0629 \u0628\u0639\u0645\u0644\u0629 \u0623\u062e\u0631\u0649 \u064a\u0634\u062a\u0631\u0637 \u0641\u064a\u0647 \u0623\u0646 \u064a\u0643\u0648\u0646 \u064a\u062f\u0627 \u0628\u064a\u062f [[1]].'].join('\n');
      const run11 = async (continueWhenNotCovered) => {
        const target = makeTarget();
        const facade = SSE.createFinalizedSseResponse(target, { finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [] }) });
        const out = await BW2.runBw2Turn({
          question: '\u0645\u0627 \u062d\u0643\u0645 \u062a\u062f\u0627\u0648\u0644 \u0627\u0644\u0639\u0645\u0644\u0627\u062a \u0627\u0644\u0645\u0634\u0641\u0631\u0629 \u0645\u062b\u0644 \u0627\u0644\u0628\u062a\u0643\u0648\u064a\u0646\u061f', messages: [{ role: 'user', content: 'x' }], wire: BW2.createBw2Wire(facade), continueWhenNotCovered,
          deps: {
            runTool: async () => ({ text: '', added: [], calls: 0 }), searchStoredCorpus: async () => ({ records: [rec] }),
            encyclopediaReady: () => true, warmEncyclopedia: () => true, ask: async () => '{"d":{"1":1}}',
            callWriter: async ({ onText }) => { onText(writer); return { stop_reason: 'end_turn', usage: {} }; },
          },
        });
        return { out, text: framesOf(target.writes).filter((f) => f.type === 'content_block_delta').map((f) => f.delta.text).join('') };
      };
      const c = await run11(true);
      ok('P11b question 5\'s shape: nothing is released after that opening and the turn goes on by itself to the next sources',
        c.out.continued === true && c.text === '' && c.out.telemetry.continued === 'marker' && c.out.telemetry.heldNotCoveredSentence === 1,
        ascii(JSON.stringify({ c: c.out.continued, t: c.out.telemetry.continued, text: c.text.slice(0, 60) })));
      const d = await run11(false);
      ok('P11c with the owner\'s stop switch the same turn ends in the not-covered sentence and the offer, and the exchange rule is not sent',
        d.text.includes(NOT_COVERED) && d.out.telemetry.liveOffer === true && !d.text.includes('\u064a\u062f\u0627 \u0628\u064a\u062f'), ascii(d.text.slice(0, 80)));
    }

    // P12 (PIPES2 fix 4): round 7, question 9 -- "what did X narrate?" is answered with X's narration first, or not at all.
    {
      const UNITS = await esm('lib/bw2-units.js');
      const Q9 = '\u0645\u0627 \u0627\u0644\u0630\u064a \u0631\u0648\u0627\u0647 \u0623\u0628\u0648 \u0647\u0631\u064a\u0631\u0629 \u0631\u0636\u064a \u0627\u0644\u0644\u0647 \u0639\u0646\u0647 \u0639\u0646 \u0645\u0644\u0627\u0632\u0645\u062a\u0647 \u0644\u0644\u0646\u0628\u064a \u0635\u0644\u0649 \u0627\u0644\u0644\u0647 \u0639\u0644\u064a\u0647 \u0648\u0633\u0644\u0645\u061f';
      const Q22 = '\u0645\u0627 \u0627\u0644\u0630\u064a \u0631\u0648\u0627\u0647 \u0623\u0646\u0633 \u0628\u0646 \u0645\u0627\u0644\u0643 \u0631\u0636\u064a \u0627\u0644\u0644\u0647 \u0639\u0646\u0647 \u0639\u0646 \u062e\u062f\u0645\u062a\u0647 \u0644\u0644\u0646\u0628\u064a \u0635\u0644\u0649 \u0627\u0644\u0644\u0647 \u0639\u0644\u064a\u0647 \u0648\u0633\u0644\u0645\u061f';
      const nar = (q) => (typeof UNITS.askedNarratorOf === 'function' ? UNITS.askedNarratorOf(q) : null);
      ok('P12a the narrator asked about: question 9 and round 6\'s question 22 name him; "who narrated hadith ...", "the hadith al-Bukhari narrated" and a ruling question do not',
        nar(Q9) === '\u0627\u0628\u0648 \u0647\u0631\u064a\u0631\u0647' && nar(Q22) === '\u0627\u0646\u0633 \u0628\u0646 \u0645\u0627\u0644\u0643' && nar('\u0645\u0646 \u0631\u0648\u0649 \u062d\u062f\u064a\u062b: \u0627\u0644\u0637\u0647\u0648\u0631 \u0634\u0637\u0631 \u0627\u0644\u0625\u064a\u0645\u0627\u0646\u061f') === ''
        && nar('\u0645\u0627 \u0627\u0644\u062d\u062f\u064a\u062b \u0627\u0644\u0630\u064a \u0631\u0648\u0627\u0647 \u0627\u0644\u0628\u062e\u0627\u0631\u064a \u0641\u064a \u0641\u0636\u0644 \u0627\u0644\u0639\u0644\u0645\u061f') === '' && nar('\u0645\u0627 \u062d\u0643\u0645 \u0635\u064a\u0627\u0645 \u064a\u0648\u0645 \u0627\u0644\u062c\u0645\u0639\u0629 \u0648\u062d\u062f\u0647\u061f') === '', ascii(JSON.stringify([nar(Q9), nar(Q22)])));
      const ROW = '\u0639\u0646 \u0623\u0628\u064a \u0647\u0631\u064a\u0631\u0629 \u0642\u0627\u0644: \u0625\u0646 \u0627\u0644\u0646\u0627\u0633 \u064a\u0642\u0648\u0644\u0648\u0646 \u0623\u0643\u062b\u0631 \u0623\u0628\u0648 \u0647\u0631\u064a\u0631\u0629\u060c \u0648\u0625\u0646 \u0623\u0628\u0627 \u0647\u0631\u064a\u0631\u0629 \u0643\u0627\u0646 \u064a\u0644\u0632\u0645 \u0631\u0633\u0648\u0644 \u0627\u0644\u0644\u0647 \u0635\u0644\u0649 \u0627\u0644\u0644\u0647 \u0639\u0644\u064a\u0647 \u0648\u0633\u0644\u0645 \u0628\u0634\u0628\u0639 \u0628\u0637\u0646\u0647. \u0648\u0637\u0648\u0644 \u0627\u0644\u0635\u062d\u0628\u0629 \u0643\u0627\u0646 \u0633\u0628\u0628\u0627 \u0641\u064a \u0643\u062b\u0631\u0629 \u0631\u0648\u0627\u064a\u062a\u0647.';
      const rec = { id: 'F9', term: '\u0645\u0644\u0627\u0632\u0645\u0629', part: 38, snippet: ROW, text: ROW };
      const REASON = '\u0648\u0637\u0648\u0644 \u0627\u0644\u0635\u062d\u0628\u0629 \u0643\u0627\u0646 \u0633\u0628\u0628\u0627 \u0641\u064a \u0643\u062b\u0631\u0629 \u0631\u0648\u0627\u064a\u062a\u0647 [[1]].';
      const NARRATION = '\u0631\u0648\u0649 \u0623\u0628\u0648 \u0647\u0631\u064a\u0631\u0629 \u0631\u0636\u064a \u0627\u0644\u0644\u0647 \u0639\u0646\u0647: \u00ab\u0625\u0646 \u0627\u0644\u0646\u0627\u0633 \u064a\u0642\u0648\u0644\u0648\u0646 \u0623\u0643\u062b\u0631 \u0623\u0628\u0648 \u0647\u0631\u064a\u0631\u0629\u060c \u0648\u0625\u0646 \u0623\u0628\u0627 \u0647\u0631\u064a\u0631\u0629 \u0643\u0627\u0646 \u064a\u0644\u0632\u0645 \u0631\u0633\u0648\u0644 \u0627\u0644\u0644\u0647 \u0635\u0644\u0649 \u0627\u0644\u0644\u0647 \u0639\u0644\u064a\u0647 \u0648\u0633\u0644\u0645 \u0628\u0634\u0628\u0639 \u0628\u0637\u0646\u0647\u00bb [[1]].';
      const run12 = async (writer) => {
        const target = makeTarget();
        const facade = SSE.createFinalizedSseResponse(target, { finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [] }) });
        const out = await BW2.runBw2Turn({
          question: Q9, messages: [{ role: 'user', content: 'x' }], wire: BW2.createBw2Wire(facade), continueWhenNotCovered: true,
          deps: {
            runTool: async () => ({ text: '', added: [], calls: 0 }), searchStoredCorpus: async () => ({ records: [rec] }),
            encyclopediaReady: () => true, warmEncyclopedia: () => true, ask: async () => '{"d":{"1":1}}',
            callWriter: async ({ onText }) => { onText(writer); return { stop_reason: 'end_turn', usage: {} }; },
          },
        });
        return { out, text: framesOf(target.writes).filter((f) => f.type === 'content_block_delta').map((f) => f.delta.text).join('') };
      };
      const r = await run12(REASON);
      ok('P12b question 9\'s shape: the reasons without his narration are not sent, and the turn goes on by itself',
        r.out.continued === true && r.text === '', ascii(JSON.stringify({ c: r.out.continued, text: r.text.slice(0, 60), held: r.out.telemetry.unitsHeld })));
      const n = await run12([NARRATION, REASON].join('\n'));
      ok('P12c his narration, carried by the row, goes out first; the reasons after it go out as today',
        !n.out.continued && n.text.includes('\u0628\u0634\u0628\u0639 \u0628\u0637\u0646\u0647') && n.text.includes('\u0643\u062b\u0631\u0629 \u0631\u0648\u0627\u064a\u062a\u0647') && n.text.indexOf('\u0628\u0634\u0628\u0639 \u0628\u0637\u0646\u0647') < n.text.indexOf('\u0643\u062b\u0631\u0629 \u0631\u0648\u0627\u064a\u062a\u0647'),
        ascii(JSON.stringify({ c: n.out.continued, text: n.text.slice(0, 80), holds: n.out.telemetry })));
    }

    // P3c/P3d: the real handler. Every source is empty or refused and the judge keeps nothing, so the
    // before-writing path finds no text; today's path must then run by itself, first round forced to search.
    const LEDGER_REDIS = await esm('lib/ledger/redis.js');
    const DAYCAP = await esm('lib/daycap.js');
    const FLAG = await esm('lib/ledger/flag.js');
    const LEGACY = await esm('lib/legacy-policy-flag.js');
    const CONSENT = await esm('lib/ai-consent.js');
    const ENV_KEYS = ['BEFORE_WRITING_V2', 'FREE_BRAIN_V1', 'STREAM_V1', 'TAKHRIJ_V1', 'SHAMELA_BRAIN', 'SEARCH_API_TOKEN',
      'LIB_QUOTE_V1', 'LIB_MUJAZ_V1', 'ENCYC_V1', 'DEPTH_FREE_TRIAL', 'RFC_V05_MODE', 'RFC_V05_LEGACY_POLICY', 'LEDGER_RAG',
      'VERCEL_ENV', 'VERCEL_URL', 'FOUNDER_SECRET', 'KV_REST_API_URL', 'KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_URL',
      'UPSTASH_REDIS_REST_TOKEN', 'ANTHROPIC_API_KEY', 'BRAVE_API_KEY', 'LIVE_WORLD_V2', 'BW2_RETRIEVAL_MS', 'BW2_JUDGE_MS',
      'BW_FAST_MODEL', 'PROPHET_ASCRIPTION_BLOCK', 'BW2_CONTINUE',
      // BRAIN-A: cleared before every drive, so the reading switch a tied row sets (REQUEST_PLAN_V1=off) does not stay for the next row
      'REQUEST_PLAN_V1'];
    const saved = {};
    for (const k of ENV_KEYS) saved[k] = process.env[k];
    const realFetch = globalThis.fetch;
    const capCounts = new Map();
    // FRONT SORTER (order EZIK-SORTER-ORDER-2026-10-01): its one fast-model call is answered RELIGIOUS here (the lexical runtime
    // stands, as before it existed) and is not one of the answering calls `model` lists, as the judge's is not.
    const FSORT = await esm('lib/front-sorter.js');
    const ANSWER = '\u062a\u0635\u0644\u0649 \u0635\u0644\u0627\u0629 \u0627\u0644\u062e\u0648\u0641 \u0639\u0644\u0649 \u0635\u0641\u0627\u062a \u0648\u0631\u062f\u062a \u0628\u0647\u0627 \u0627\u0644\u0633\u0646\u0629.';
    const jsonResponse = (url, o, status = 200) => ({
      ok: status >= 200 && status < 300, status, url: String(url),
      headers: { get: (h) => (String(h).toLowerCase() === 'content-type' ? 'application/json' : null) },
      json: async () => o, text: async () => JSON.stringify(o),
    });
    let ip = 0;
    // WASL: `opts` states the extra environment, a responder for other hosts (the library, answered from a fixture), and the band.
    const drive = async (question, opts = {}) => {
      for (const k of ENV_KEYS) delete process.env[k];
      Object.assign(process.env, { ANTHROPIC_API_KEY: 'guard-not-a-real-key', BRAVE_API_KEY: 'guard-not-a-real-key', LEDGER_RAG: 'off', FREE_BRAIN_V1: 'on' }, opts.env || {});
      LEDGER_REDIS.__setRedisForTest(null);
      FLAG.__resetFlagCacheForTest();
      LEGACY.__resetLegacyFlagCacheForTest();
      capCounts.clear();
      DAYCAP.__setRedisForTest({
        async mget(...keys) { return keys.map((k) => (capCounts.has(k) ? capCounts.get(k) : null)); },
        async sismember() { return 0; },
        pipeline() {
          const ops = [];
          return { incr(k) { ops.push(() => { const n = (Number(capCounts.get(k)) || 0) + 1; capCounts.set(k, n); return n; }); },
            expire() { ops.push(() => 1); }, async exec() { return ops.map((f) => f()); } };
        },
      });
      const model = [];
      globalThis.fetch = async (url, init) => {
        const u = String(url);
        if (u.includes('api.anthropic.com')) {
          const b = JSON.parse(init.body);
          // ITEM C1 -- 2026-10-15 brain-line (the owner's word in the session: fix the fake sorter, keep every
          // assertion): a case may state the sorter's verdict (opts.sorter); unstated, it is RELIGIOUS as before.
          if (b.system === FSORT.FRONT_SORTER_SYSTEM) return jsonResponse(u, { content: [{ type: 'text', text: opts.sorter || 'RELIGIOUS' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } });
          model.push(b);
          if (b.system === BW2.BW2_JUDGE_SYSTEM) return jsonResponse(u, { content: [{ type: 'text', text: '{"d":{}}' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } });
          // SPEED W6B B5: `opts.answer(body)` states the fake writer's text when a case needs it to cite a row.
          return jsonResponse(u, { content: [{ type: 'text', text: typeof opts.answer === 'function' ? opts.answer(b) : ANSWER }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } });
        }
        if (u.includes('api.search.brave.com')) return jsonResponse(u, { web: { results: [] } });
        const other = opts.respond ? await opts.respond(u, init) : null;
        if (other) return other;
        return { ok: false, status: 404, url: u, headers: { get: () => 'text/html' }, text: async () => '', json: async () => ({}) };
      };
      const res = makeTarget();
      ip += 1;
      const req = { method: 'POST',
        headers: { 'x-murabbi-device': 'speed-pipes-guard-' + String(ip).padStart(4, '0'), 'x-real-ip': '10.18.0.' + ip,
          [CONSENT.AI_CONSENT_HEADER]: CONSENT.AI_CONSENT_VERSION },
        body: { messages: Array.isArray(question) ? question : [{ role: 'user', content: question }], band: opts.band || 'adult', age: opts.age || 35, ...(opts.depth ? { depth: opts.depth } : {}) } };
      const logs = [];
      const keep = { log: console.log, warn: console.warn, error: console.error, info: console.info };
      console.log = (...a) => { logs.push(a); };
      console.warn = () => {}; console.error = () => {}; console.info = () => {};
      let crashed = null;
      try { await ASK.default(req, res); } catch (e) { crashed = e; } finally { Object.assign(console, keep); }
      globalThis.fetch = realFetch;
      const frames = framesOf(res.writes);
      const logOf = (tag) => (logs.find((a) => a[0] === tag) || [])[1] || null;
      return { res, frames, model, logOf, crashed, text: frames.filter((f) => f.type === 'content_block_delta').map((f) => f.delta.text).join('') };
    };
    try {
      // BRAIN-A (2026-11-11; order EZIK-ORDER-BRAIN-A section 5): P3d reads the FIRST model call of the turn as today's path's first
      // round (`d.model[0].tool_choice`). With the reading on, the first model call is the reading's. The row describes today's
      // readers and runs in the fallback configuration, the reading switch off; no expected value is changed.
      // (CC30 E1: and its premise is a turn that finds NO source row -- the first turn of this process, which found the encyclopedia cold. With
      // the switch of E1 on the index opens from its prebuilt file and that turn has rows; the row runs with the switch off, as it describes.)
      const d = await drive(Q2, { env: { REQUEST_PLAN_V1: 'off', CC30_E1_PREBUILT_INDEX: 'off', CC30_E2_SECTIONS: 'off' } });
      const t = d.logOf('[bw2]');
      const worked = d.model.filter((b) => b.system !== BW2.BW2_JUDGE_SYSTEM);
      // POSTSHIP ITEM 12 -- 2026-10-24: the turn still goes on by itself; the free brain's answer (the fake writer cites nothing)
      // is a shari'a answer with no source, so the reader now gets the approved not-found sentence and the offer, once.
      ok('P3c question 2 through the real handler: no source row (or the judge keeps none), the turn goes on by itself -- and its unsourced answer ends as the not-covered sentence with the offer (POSTSHIP 12)',
        !d.crashed && t && ['no_rows', 'judge_none'].includes(t.continued) && d.frames.some((f) => f.type === 'ezik_live_offer')
        && d.text.trim() === NOT_COVERED && d.res.ended === 1,
        ascii(JSON.stringify({ t: t && t.continued, frames: d.frames.map((f) => f.type + (f.stage ? ':' + f.stage : '')), crashed: d.crashed && String(d.crashed.stack) })));
      const stages = d.frames.filter((f) => f.type === 'ezik_status').map((f) => f.stage);
      // POSTSHIP ITEM 12 -- 2026-10-24: today's path still takes it the same way; the fake writer's answer cites nothing, so what it
      // delivers is the not-covered sentence (P3c) and not ANSWER.
      ok('P3d ...today\'s path answers it, its first round forced to search_sources, and the reader\'s line reads "searching" again before its text (its unsourced answer withheld: POSTSHIP 12)',
        worked[0] && worked[0].tool_choice && worked[0].tool_choice.name === 'search_sources' && stages[stages.length - 1] === 'retrieve'
        && stages.lastIndexOf('retrieve') > stages.indexOf('fatwa') && stages.indexOf('fatwa') > 0 && d.text.trim() === NOT_COVERED,
        ascii(JSON.stringify({ stages, first: worked[0] && worked[0].tool_choice, text: d.text.slice(0, 80) })));

      // P8: question 29-b -- the source of the previous answer, from that answer's own cards.
      const SF = await esm('lib/source-followup.js');
      const Q29A = '\u0645\u0627 \u062d\u0643\u0645 \u0627\u0644\u062a\u0635\u0648\u064a\u0631 \u0627\u0644\u0641\u0648\u062a\u0648\u063a\u0631\u0627\u0641\u064a\u061f';
      const Q29B = '\u0645\u0627 \u0645\u0635\u062f\u0631\u0643 \u0641\u064a \u0647\u0630\u0627 \u0627\u0644\u062c\u0648\u0627\u0628\u061f';
      const PREV = '\u0641\u0630\u0647\u0628 \u0628\u0639\u0636\u0647\u0645 \u0625\u0644\u0649 \u0623\u0646\u0647 \u063a\u064a\u0631 \u062c\u0627\u0626\u0632 \u0625\u0644\u0627 \u0644\u0644\u062d\u0627\u062c\u0629\u060c \u0641\u0642\u062f \u0642\u0627\u0644 \u0645\u0635\u0637\u0641\u0649 \u0627\u0644\u0639\u062f\u0648\u064a: \u0625\u0630\u0627 \u0643\u0627\u0646 \u062a\u0635\u0648\u064a\u0631\u0627 \u0641\u0648\u062a\u0648\u063a\u0631\u0627\u0641\u064a\u0627 \u062d\u064a\u062b \u0644\u0627 \u0641\u0627\u0626\u062f\u0629 \u0644\u0627 \u064a\u062c\u0648\u0632.\n'
        + '<source site="mostafaaladwy.com" url="https://mostafaaladwy.com/fatwa/4455">\u0645\u0627 \u062d\u0643\u0645 \u0627\u0644\u062a\u0635\u0648\u064a\u0631 \u0627\u0644\u0641\u0648\u062a\u0648\u063a\u0631\u0627\u0641\u064a\u061f</source>\n'
        + '\u0648\u0642\u0627\u0644\u062a \u0627\u0644\u0644\u062c\u0646\u0629 \u0627\u0644\u062f\u0627\u0626\u0645\u0629: \u0627\u0644\u062a\u0635\u0648\u064a\u0631 \u0627\u0644\u0641\u0648\u062a\u0648\u063a\u0631\u0627\u0641\u064a \u0627\u0644\u0634\u0645\u0633\u064a \u0645\u0646 \u0623\u0646\u0648\u0627\u0639 \u0627\u0644\u062a\u0635\u0648\u064a\u0631 \u0627\u0644\u0645\u062d\u0631\u0645.\n'
        + '<book author="\u0627\u0644\u0644\u062c\u0646\u0629 \u0627\u0644\u062f\u0627\u0626\u0645\u0629 \u0644\u0644\u0628\u062d\u0648\u062b \u0627\u0644\u0639\u0644\u0645\u064a\u0629 \u0648\u0627\u0644\u0625\u0641\u062a\u0627\u0621" ref="\u062c1 \u00b7 \u0635668-669">\u0641\u062a\u0627\u0648\u0649 \u0627\u0644\u0644\u062c\u0646\u0629 \u0627\u0644\u062f\u0627\u0626\u0645\u0629 - 1</book>\n'
        + '\u0648\u0642\u0627\u0644 \u0627\u0628\u0646 \u0639\u062b\u064a\u0645\u064a\u0646: \u0627\u0644\u062a\u0635\u0648\u064a\u0631 \u0627\u0644\u062d\u062f\u064a\u062b \u0644\u064a\u0633 \u062a\u0635\u0648\u064a\u0631\u0627 \u0641\u064a \u0627\u0644\u062d\u0642\u064a\u0642\u0629.\n'
        + '<book author="\u0627\u0628\u0646 \u0639\u062b\u064a\u0645\u064a\u0646" ref="\u062c2 \u00b7 \u0635262">\u0645\u062c\u0645\u0648\u0639 \u0641\u062a\u0627\u0648\u0649 \u0648\u0631\u0633\u0627\u0626\u0644 \u0627\u0644\u0639\u062b\u064a\u0645\u064a\u0646</book>\n'
        + '<source site="bad.test" url="javascript:alert(1)">x</source>';
      // RE-TARGETED, ITEM C7 (131) -- 2026-10-15 brain-line, by the owner's decision (C7 adds «ما الدليل؟» to the source
      // follow-up) and the session's standing rule-12 amendment. WAS: «ما الدليل؟» out. IS: «ما الدليل؟» in; «ما مصدر التشريع
      // في الإسلام؟» and 29-a still out.
      ok('P8a the source follow-up is a closed, short grammar: 29-b and its siblings in (and «ما الدليل؟», C7), a question about "sources of legislation" out',
        [Q29B, '\u0645\u0627 \u0645\u0635\u062f\u0631\u0643\u061f', '\u0645\u0646 \u0623\u064a\u0646 \u0623\u062e\u0630\u062a \u0647\u0630\u0627 \u0627\u0644\u0643\u0644\u0627\u0645\u061f', '\u0648\u0634 \u0645\u0635\u062f\u0631\u0643 \u064a\u0627 \u0634\u064a\u062e', '\u0645\u0627 \u0627\u0644\u062f\u0644\u064a\u0644\u061f'].every((q) => SF.asksPreviousSource(q))
        && !SF.asksPreviousSource('\u0645\u0627 \u0645\u0635\u062f\u0631 \u0627\u0644\u062a\u0634\u0631\u064a\u0639 \u0641\u064a \u0627\u0644\u0625\u0633\u0644\u0627\u0645\u061f') && !SF.asksPreviousSource(Q29A));
      const s = await drive([{ role: 'user', content: Q29A }, { role: 'assistant', content: PREV }, { role: 'user', content: Q29B }]);
      ok('P8b through the real handler: answered at once from the previous answer\'s three cards, each under the name that answer gave -- no model call',
        !s.crashed && s.model.length === 0 && s.text.startsWith(SF.SOURCE_FOLLOWUP_LEAD)
        && ['\u0645\u0635\u0637\u0641\u0649 \u0627\u0644\u0639\u062f\u0648\u064a', '\u0627\u0644\u0644\u062c\u0646\u0629 \u0627\u0644\u062f\u0627\u0626\u0645\u0629', '\u0627\u0628\u0646 \u0639\u062b\u064a\u0645\u064a\u0646'].every((n) => s.text.includes(n + '\n<'))
        && (s.text.match(/<source |<book /g) || []).length === 3 && !s.text.includes('\u0628\u0639\u0636 \u0623\u0647\u0644 \u0627\u0644\u0639\u0644\u0645') && !s.text.includes('javascript:')
        && s.res.ended === 1, ascii(JSON.stringify({ model: s.model.length, text: s.text.slice(0, 160), crashed: s.crashed && String(s.crashed.stack) })));
      const n = await drive([{ role: 'user', content: Q29A }, { role: 'assistant', content: '\u062c\u0648\u0627\u0628 \u0628\u0644\u0627 \u0628\u0637\u0627\u0642\u0629.' }, { role: 'user', content: Q29B }]);
      ok('P8c a previous answer with no card leaves the question on the ordinary path (the model is called)',
        !n.crashed && n.model.length > 0 && !n.text.startsWith(SF.SOURCE_FOLLOWUP_LEAD));

      // P9 (PIPES2 fix 1): round 7, question 11-b -- the source follow-up in any wording, not a list of wordings.
      const Q11B = '\u0645\u0627 \u0627\u0644\u0645\u0631\u0627\u062c\u0639 \u0627\u0644\u062a\u064a \u0627\u0639\u062a\u0645\u062f\u062a \u0639\u0644\u064a\u0647\u0627 \u0641\u064a \u0647\u0630\u0627 \u0627\u0644\u062c\u0648\u0627\u0628\u061f';
      const SIBS = ['\u0645\u0627 \u0647\u064a \u0627\u0644\u0645\u0635\u0627\u062f\u0631 \u0627\u0644\u062a\u064a \u0627\u0633\u062a\u0646\u062f\u062a \u0625\u0644\u064a\u0647\u0627\u061f', '\u0627\u0630\u0643\u0631 \u0644\u064a \u0645\u0635\u0627\u062f\u0631\u0643',
        '\u0639\u0644\u0649 \u0645\u0627\u0630\u0627 \u0627\u0639\u062a\u0645\u062f\u062a \u0641\u064a \u0647\u0630\u0627 \u0627\u0644\u062c\u0648\u0627\u0628\u061f', '\u0648\u0634 \u0627\u0644\u0645\u0631\u0627\u062c\u0639 \u0627\u0644\u0644\u064a \u0631\u062c\u0639\u062a \u0644\u0647\u0627\u061f', '\u0645\u0645\u0643\u0646 \u062a\u0639\u0637\u064a\u0646\u064a \u0627\u0644\u0645\u0631\u0627\u062c\u0639\u061f'];
      const NOT = ['\u0645\u0627 \u0645\u0635\u062f\u0631 \u0647\u0630\u0627 \u0627\u0644\u062d\u062f\u064a\u062b\u061f', '\u0645\u0627 \u0627\u0644\u0645\u0631\u0627\u062c\u0639 \u0641\u064a \u0627\u0644\u0641\u0642\u0647 \u0627\u0644\u062d\u0646\u0628\u0644\u064a\u061f',
        '\u0645\u0627 \u0645\u0635\u062f\u0631 \u0627\u0644\u062d\u0643\u0645 \u0628\u062a\u062d\u0631\u064a\u0645 \u0627\u0644\u0645\u0648\u0633\u064a\u0642\u0649\u061f', '\u0647\u0644 \u0631\u062c\u0639\u062a\u061f'];
      ok('P9a 11-b and its siblings are follow-ups about the answer; a hadith\'s source, a subject\'s references and "did you return?" are not',
        SF.asksPreviousSource(Q11B) && SIBS.every((q) => SF.asksPreviousSource(q)) && NOT.every((q) => !SF.asksPreviousSource(q)),
        ascii(JSON.stringify([Q11B, ...SIBS, ...NOT].map((q) => SF.asksPreviousSource(q)))));
      // ORDER 52 item 12 — «من أي كتاب أو موقع أخذت …؟» AND «هل أنت متأكد أنك أخذته من هذا المصدر نفسه؟» ARE SOURCE QUESTIONS (the owner's decision). MEASURED (the 3 Oct production run, answer 18): both read `false`, went to the model, which
      // counted «ثلاثة مصادر» and then four and named «سعد الماجد». A book or a site is a source noun only beside the reader's verb of taking; the frame «هل أنت متأكد أنك … نفسه» is function words and needs a real source noun.
      {
        const SRC52 = ['من أي كتاب أو موقع أخذت هذا الجواب بالتحديد؟', 'هل أنت متأكد أنك أخذته من هذا المصدر نفسه؟'];
        const SIB52 = ['من أي كتاب أخذت هذا الجواب؟', 'من أي موقع جبت هذا الكلام؟', 'من أي كتاب نقلت هذا الكلام؟', 'هل أنت متأكد أنك أخذته من هذا المصدر؟'];
        const NOT52 = ['ما هذا الكتاب؟', 'هل أنت متأكد؟', 'أي كتاب تنصحني به؟', 'هل أنت متأكد من الحكم؟', 'ما حكم بيع الكتاب؟', 'هل هذا الموقع موثوق؟', 'من أي كتاب أبدأ في الفقه؟'];
        ok('ORDER52-12 the two measured questions are source questions', SRC52.every((q) => SF.asksPreviousSource(q)), JSON.stringify(SRC52.map((q) => SF.asksPreviousSource(q))));
        ok('ORDER52-12 their siblings (a book or a site beside the verb of taking; the same frame with «المصدر») are too', SIB52.every((q) => SF.asksPreviousSource(q)), JSON.stringify(SIB52.map((q) => SF.asksPreviousSource(q))));
        ok('ORDER52-12 what is NOT a source question stays on the ordinary path', NOT52.every((q) => !SF.asksPreviousSource(q)), JSON.stringify(NOT52.map((q) => SF.asksPreviousSource(q))));
        const fs52 = require('fs');
        const src52 = fs52.readFileSync(path.join(REPO, 'lib/source-followup.js'), 'utf8').split(String.fromCharCode(13, 10)).join(String.fromCharCode(10));
        const seam52 = 'else if (BOOKSITE_RE.test(w)) bookSite = true;';
        ok('ORDER52-12 MUTANT applied (the seam found once)', src52.split(seam52).length === 2);
        const dir52 = fs52.mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-o52-12-'));
        try {
          fs52.writeFileSync(path.join(dir52, 'route-classify.js'), fs52.readFileSync(path.join(REPO, 'lib/route-classify.js'), 'utf8'));
          fs52.writeFileSync(path.join(dir52, 'package.json'), '{"type":"module"}');
          fs52.writeFileSync(path.join(dir52, 'sf.js'), src52.split(seam52).join(''));
          const mod52 = await import(pathToFileURL(path.join(dir52, 'sf.js')).href);
          ok('ORDER52-12 MUTANT KILLED: without the book/site rule «من أي كتاب أو موقع أخذت …» is not a source question again', mod52.asksPreviousSource(SRC52[0]) === false);
        } finally { try { fs52.rmSync(dir52, { recursive: true, force: true }); } catch { /* temp only */ } }
      }
      const Q11A ='\u0645\u0627 \u062d\u0643\u0645 \u0635\u064a\u0627\u0645 \u064a\u0648\u0645 \u0627\u0644\u062c\u0645\u0639\u0629 \u0648\u062d\u062f\u0647\u061f';
      const PREV11 = '\u0644\u0627 \u064a\u062c\u0648\u0632 \u062a\u062e\u0635\u064a\u0635 \u064a\u0648\u0645 \u0627\u0644\u062c\u0645\u0639\u0629 \u0628\u0627\u0644\u0635\u0648\u0645 \u062a\u0637\u0648\u0639\u0627 \u0648\u062d\u062f\u0647.\n'
        + '<source site="binbaz.org.sa" url="https://binbaz.org.sa/fatwas/5710">\u062d\u0643\u0645 \u062a\u062e\u0635\u064a\u0635 \u064a\u0648\u0645 \u0627\u0644\u062c\u0645\u0639\u0629 \u0628\u0627\u0644\u0635\u0648\u0645</source>\n'
        + '\u0623\u0645\u0627 \u0625\u0630\u0627 \u0635\u0627\u0645 \u0645\u0639\u0647 \u064a\u0648\u0645\u0627 \u0642\u0628\u0644\u0647 \u0641\u0644\u0627 \u062d\u0631\u062c.\n'
        + '<source site="sh-albarrak.com" url="https://sh-albarrak.com/article/1">\u062d\u0643\u0645 \u0635\u064a\u0627\u0645 \u064a\u0648\u0645 \u0627\u0644\u062c\u0645\u0639\u0629</source>\n'
        + '<source site="salmajed.com" url="https://salmajed.com/fatwa/2">\u0635\u064a\u0627\u0645 \u064a\u0648\u0645 \u0627\u0644\u062c\u0645\u0639\u0629 \u0648\u062d\u062f\u0647 \u0625\u0630\u0627 \u0648\u0627\u0641\u0642 \u064a\u0648\u0645 \u0639\u0631\u0641\u0629</source>\n'
        + '<book author="\u0646\u0627\u0635\u0631 \u0627\u0644\u062f\u064a\u0646 \u0627\u0644\u0623\u0644\u0628\u0627\u0646\u064a" ref="">\u062c\u0627\u0645\u0639 \u062a\u0631\u0627\u062b \u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u0627\u0644\u0623\u0644\u0628\u0627\u0646\u064a \u0641\u064a \u0627\u0644\u0641\u0642\u0647</book>';
      const e = await drive([{ role: 'user', content: Q11A }, { role: 'assistant', content: PREV11 }, { role: 'user', content: Q11B }]);
      ok('P9b 11-b through the real handler: no model call; every card of the previous answer, binbaz.org.sa first, and no name the answer did not give',
        !e.crashed && e.model.length === 0 && e.text.startsWith(SF.SOURCE_FOLLOWUP_LEAD) && (e.text.match(/<source |<book /g) || []).length === 4
        && e.text.indexOf('binbaz.org.sa') > 0 && e.text.indexOf('binbaz.org.sa') < e.text.indexOf('salmajed.com') && !e.text.includes('\u0633\u0639\u062f')
        && e.res.ended === 1, ascii(JSON.stringify({ model: e.model.length, text: e.text.slice(0, 160), crashed: e.crashed && String(e.crashed.stack) })));

      // W1 (WASL): the library at every depth. On the free-brain path (the turns the before-writing path does not take,
      // forced here with BEFORE_WRITING_V2=off), an adult religious question at the brief depth (no depth sent) gathers
      // library rows beside the fatwa prefetch with LIB_MUJAZ_V1 unset: the switch is only an off switch now. The library
      // answers from a fixture cut in process from the local index copy (the owner's question; no socket, no key).
      const WASL = require('./fixtures-speed-wasl.json');
      const libAsked = [];
      const libRespond = (u, init) => {
        if (!u.startsWith('https://lib.ezik.app/search')) return null;
        libAsked.push(JSON.parse(init.body));
        return { ok: true, status: 200, url: u, redirected: false, headers: { get: (h) => (String(h).toLowerCase() === 'content-type' ? 'application/json' : null) },
          text: async () => JSON.stringify(WASL.w1.search), json: async () => WASL.w1.search };
      };
      // BRAIN-A (2026-11-11; order EZIK-ORDER-BRAIN-A section 5): the W1, W2 and W3 rows find the writer's call as the first model
      // call of the turn and count the calls of a scripted provider. With the reading on, the first call is the reading's. They
      // describe today's readers and run in the fallback configuration, the reading switch off (one key in the environment the rows
      // share); no expected value is changed.
      const LIBENV = { BEFORE_WRITING_V2: 'off', SHAMELA_BRAIN: 'on', SEARCH_API_TOKEN: 'tk-wasl-1', REQUEST_PLAN_V1: 'off' };
      const lastUser = (b) => { const m = (b.messages || []).filter((x) => x.role === 'user').pop(); return m ? JSON.stringify(m.content) : ''; };
      const w1 = await drive(WASL.w1.question, { env: LIBENV, respond: libRespond });
      const w1First = w1.model.find((b) => b.system !== BW2.BW2_JUDGE_SYSTEM);
      ok('W1a an adult religious question at the brief depth, free-brain path, LIB_MUJAZ_V1 unset: one library call (cap 3) and its rows reach the writer as candidate evidence',
        !w1.crashed && libAsked.length === 1 && libAsked[0].limit === 3 && !!w1First && lastUser(w1First).includes(WASL.w1.bookTitle),
        ascii(JSON.stringify({ asked: libAsked.length, limit: libAsked[0] && libAsked[0].limit, crashed: w1.crashed && String(w1.crashed.stack) })));
      libAsked.length = 0;
      const w1off = await drive(WASL.w1.question, { env: { ...LIBENV, LIB_MUJAZ_V1: 'off' }, respond: libRespond });
      ok('W1b ...and LIB_MUJAZ_V1=off still takes it down: no library call', !w1off.crashed && libAsked.length === 0 && w1off.model.length > 0);
      libAsked.length = 0;
      const w1child = await drive(WASL.w1.question, { env: LIBENV, respond: libRespond, band: 'young', age: 12 });
      ok('W1c a child turn gathers none: no library call, and the turn is still answered', !w1child.crashed && libAsked.length === 0 && w1child.model.length > 0,
        ascii(JSON.stringify({ asked: libAsked.length, model: w1child.model.length, crashed: w1child.crashed && String(w1child.crashed.stack) })));

      // W2 (WASL): the lessons at every depth. On the free-brain path, a lessons call beside the fatwa prefetch for an adult
      // religious turn at every depth (cap 3, abandoned at the brief call's 2500 ms), its rows handed to the writer as
      // candidate evidence. The lessons service needs a key, so its hit here is a stated synthetic one (fixture w2).
      const lessonsAsked = [];
      const w2Respond = (u, init) => {
        if (u === 'https://lib.ezik.app/lessons/search') {
          lessonsAsked.push(JSON.parse(init.body));
          return { ok: true, status: 200, url: u, headers: { get: (h) => (String(h).toLowerCase() === 'content-type' ? 'application/json' : null) },
            json: async () => WASL.w2.lessons, text: async () => JSON.stringify(WASL.w2.lessons) };
        }
        return libRespond(u, init);
      };
      for (const depth of ['', 'deep']) {
        lessonsAsked.length = 0;
        const w2 = await drive(depth ? [{ role: 'user', content: WASL.w1.question }] : WASL.w1.question, { env: LIBENV, respond: w2Respond, depth });
        const first = w2.model.find((b) => b.system !== BW2.BW2_JUDGE_SYSTEM);
        const pre = lessonsAsked.filter((b) => b.q === WASL.w1.question);
        ok('W2a' + (depth ? 'd' : 'b') + ' an adult religious question at ' + (depth || 'the brief depth') + ', free-brain path: the lessons are asked beside the fatwa prefetch and their row reaches the writer before any tool round',
          !w2.crashed && pre.length === 1 && !!first && lastUser(first).includes(WASL.w2.lessons.hits[0].title),
          ascii(JSON.stringify({ asked: lessonsAsked.length, crashed: w2.crashed && String(w2.crashed.stack) })));
      }
      lessonsAsked.length = 0;
      const w2child = await drive(WASL.w1.question, { env: LIBENV, respond: w2Respond, band: 'young', age: 12 });
      ok('W2c a child turn asks no lessons', !w2child.crashed && lessonsAsked.length === 0 && w2child.model.length > 0);
      lessonsAsked.length = 0;
      // ITEM C1 -- 2026-10-15 brain-line: a worldly question is general by the sorter's WORLDLY verdict now
      // (default DEEN), so the fake sorter says what a sorter says of it. WAS: no verdict stated (RELIGIOUS).
      const w2plain = await drive('ما هي عاصمة اليابان؟', { env: LIBENV, respond: w2Respond, sorter: 'WORLDLY' });
      ok('W2e a worldly question asks no lessons before the writer (the prefetch rides the fatwa prefetch\'s religious key)', !w2plain.crashed && lessonsAsked.length === 0 && w2plain.model.length > 0);

      // W3a on the free-brain path: the fatwa prefetch asks the store the issue as a fatwa's title states it, beside the
      // reader's own words. The store answers from its own replies, recorded read only on 2026-09-28 and trimmed to the
      // records Ezik keeps (fixtures-speed-wasl-fatwas.json; the trimmed replay keeps the same rows on all 26 queries).
      const STORE = require('./fixtures-speed-wasl-fatwas.json');
      const fatwaAsked = [];
      const storeRespond = (u, init) => {
        if (!u.startsWith('https://ezik-fatwas-4k.vercel.app/')) return w2Respond(u, init);
        const e = STORE[u];
        if (u.includes('/fatwas/search')) fatwaAsked.push(new URL(u).searchParams.get('q'));
        if (!e) return { ok: false, status: 404, url: u, headers: { get: () => 'application/json' }, text: async () => '{}', json: async () => ({}) };
        return { ok: e.status === 200, status: e.status, url: u, redirected: false, headers: { get: (h) => (String(h).toLowerCase() === 'content-type' ? e.ct : null) },
          text: async () => e.body, json: async () => JSON.parse(e.body) };
      };
      const w3 = await drive(WASL.w1.question, { env: LIBENV, respond: storeRespond });
      const w3First = w3.model.find((b) => b.system !== BW2.BW2_JUDGE_SYSTEM);
      const DIRECT = ['حكم إخراج الزكاة من الأقمشة', 'جواز إخراج النقود في زكاة الماشية'];
      ok('W3a5 free-brain path: the owner\'s question asks the store in the fatwa\'s own words, and binbaz 6518 and binothaimeen 6991 reach the writer',
        !w3.crashed && fatwaAsked.includes('إخراج الزكاة عروضا') && !!w3First && DIRECT.every((t) => lastUser(w3First).includes(t)),
        ascii(JSON.stringify({ asked: fatwaAsked.length, crashed: w3.crashed && String(w3.crashed.stack) })));
      fatwaAsked.length = 0;
      const w3c = await drive('ما حكم تغطية المرآة في غرفة النوم؟', { env: LIBENV, respond: storeRespond });
      ok('W3a6 control: a question the rule does not read is asked in its own words only, as before', !w3c.crashed && fatwaAsked.length === 1, ascii(JSON.stringify(fatwaAsked)));

      // W6A A2: a hand-over does not ask twice. WASL measured that a before-writing turn handed on to the free-brain path
      // (PIPES fix 3) asked the brief library call and the lessons a second time there. Now the free-brain path takes the
      // library, lesson and fatwa rows the before-writing path gathered for the turn instead of asking again. Here the
      // before-writing path is on (the default), the fake judge keeps nothing, so the turn is handed on (judge_none); the
      // free-brain path's own asks are the ones in the reader's words (q = the question), the before-writing path's are not.
      // BRAIN-A (2026-11-11): the W6A2 rows, for the same reason as the W1 to W3 rows above: the fallback configuration.
      const HENV = { SHAMELA_BRAIN: 'on', SEARCH_API_TOKEN: 'tk-wasl-1', REQUEST_PLAN_V1: 'off' };
      for (const depth of ['', 'deep']) {
        libAsked.length = 0; lessonsAsked.length = 0; fatwaAsked.length = 0;
        const h = await drive(depth ? [{ role: 'user', content: WASL.w1.question }] : WASL.w1.question, { env: HENV, respond: storeRespond, depth });
        const bw2log = h.logOf('[bw2]');
        const first = h.model.find((b) => b.system !== BW2.BW2_JUDGE_SYSTEM);
        const again = { library: libAsked.filter((b) => b.q === WASL.w1.question).length, lessons: lessonsAsked.filter((b) => b.q === WASL.w1.question).length,
          fatwa: fatwaAsked.filter((q) => q === WASL.w1.question).length, fatwaTitle: fatwaAsked.filter((q) => q === 'إخراج الزكاة عروضا').length };
        // At the deep depths the free-brain path prefetches no library row (the model is offered the tool), before or after.
        ok('W6A2' + (depth ? 'd' : 'b') + ' a handed-over turn at ' + (depth || 'the brief depth') + ' makes no second library, lessons or fatwa call, and its writer still receives the rows it received before as candidate evidence (' + (depth ? 'lessons, fatwa' : 'library, lessons, fatwa') + ')',
          !h.crashed && !!bw2log && bw2log.continued === 'judge_incomplete' && again.library === 0 && again.lessons === 0 && again.fatwa === 0 && again.fatwaTitle === 1
          && !!first && (depth || lastUser(first).includes(WASL.w1.bookTitle)) && lastUser(first).includes(WASL.w2.lessons.hits[0].title) && lastUser(first).includes(DIRECT[0]),
          ascii(JSON.stringify({ continued: bw2log && bw2log.continued, again, libTotal: libAsked.length, crashed: h.crashed && String(h.crashed.stack) })));
      }
      libAsked.length = 0; lessonsAsked.length = 0; fatwaAsked.length = 0;
      const hc = await drive(WASL.w1.question, { env: { ...HENV, BEFORE_WRITING_V2: 'off' }, respond: storeRespond });
      const hcFirst = hc.model.find((b) => b.system !== BW2.BW2_JUDGE_SYSTEM);
      ok('W6A2c control: a turn that did not come from the before-writing path is unchanged -- it asks the library, the lessons and the store itself, once each in the reader\'s words',
        !hc.crashed && libAsked.length === 1 && libAsked[0].q === WASL.w1.question && lessonsAsked.filter((b) => b.q === WASL.w1.question).length === 1
        && fatwaAsked.filter((q) => q === WASL.w1.question).length === 1 && !!hcFirst && lastUser(hcFirst).includes(WASL.w1.bookTitle),
        ascii(JSON.stringify({ lib: libAsked.length, les: lessonsAsked.length, fat: fatwaAsked.length })));

      // W4 (WASL): a page of a book on request, «كمّل» and «اشرح», through the real handler at the brief depth, LIB_QUOTE_V1
      // unset (on by default now). The live library's page replies were recorded read only on 2026-09-28 (public GETs, no
      // key: fixtures-speed-wasl-pages.json) and are answered from there.
      const PAGES = require('./fixtures-speed-wasl-pages.json');
      const pageGets = [];
      // SPEED W6B B4: the reader asks for a printed page's records eight at a time; the recorded records answer any range.
      const servePage = pageServer(pageGets);
      const pageRespond = (u, init) => (u.startsWith('https://lib.ezik.app/lib/v1/') ? servePage(u) : storeRespond(u, init));
      const bodyOf = (u) => JSON.parse(PAGES[u].body).pages[0].body;
      const P73 = bodyOf('https://lib.ezik.app/lib/v1/books/FC-003532/pages?from=396&count=1');
      const P74 = bodyOf('https://lib.ezik.app/lib/v1/books/FC-003532/pages?from=397&count=1');
      const quotedOf = (t) => t.split('\n').filter((l) => l.startsWith('>')).map((l) => l.replace(/^> ?/, '')).join('\n');
      const PENV = { SHAMELA_BRAIN: 'on', SEARCH_API_TOKEN: 'tk-wasl-1' };
      const ASK73 = 'انقل لي نص صفحة 73 من الجزء 2 من كتاب بدائع الصنائع';
      const w4 = await drive(ASK73, { env: PENV, respond: pageRespond });
      ok('W4a Bada\'i vol 2 p 73 asked by name: the page is stated above the text, the 5,989-character page letter for letter, the card with book, author, volume and page -- no model call',
        !w4.crashed && w4.model.length === 0 && P73.length === 5989 && quotedOf(w4.text) === P73.trim()
        && w4.text.split('\n')[0].endsWith('ج2 · ص73') && /<book [^>]*author="الكاساني"[^>]* book="FC-003532" vol="2" page="73"/.test(w4.text),
        ascii(JSON.stringify({ model: w4.model.length, len: quotedOf(w4.text).length, head: w4.text.split('\n')[0], crashed: w4.crashed && String(w4.crashed.stack) })));
      const w4n = await drive([{ role: 'user', content: ASK73 }, { role: 'assistant', content: w4.text }, { role: 'user', content: 'كمّل' }], { env: PENV, respond: pageRespond });
      // SPEED W6B B4, the letter test restated: the page's letters, the markup removed, equal the library's body letters
      // (2:74 carries three <span class="title">, now shown as bold lines).
      const shownLetters = (t) => quotedOf(t).replace(/\*\*/gu, '').replace(/\s+/gu, '');
      const pageLetters = (body) => libraryPlain(body).replace(/\s+/gu, '');
      ok('W4b "kammil" right after it: vol 2 p 74, whole, stated above the text (its letters, the markup removed, the library\'s)',
        !w4n.crashed && w4n.model.length === 0 && shownLetters(w4n.text) === pageLetters(P74) && !/<span|&amp;|&lt;|&gt;/u.test(w4n.text) && w4n.text.split('\n')[0].endsWith('ج2 · ص74'), ascii(w4n.text.split('\n')[0]));
      const w4chip = await drive([{ role: 'user', content: ASK73 }, { role: 'assistant', content: w4.text }, { role: 'user', content: 'كمّل الشرح من آخر نقطة، من دون إعادة ما سبق.' }], { env: PENV, respond: pageRespond });
      ok('W4b2 ...and the "kammil" chip under a quoted page does the same', !w4chip.crashed && shownLetters(w4chip.text) === pageLetters(P74));
      const MODERN = 'انقل لي نص صفحة 50 من الجزء 6 من كتاب الشرح الممتع على زاد المستقنع';
      const w4m = await drive(MODERN, { env: PENV, respond: pageRespond });
      const MB = bodyOf('https://lib.ezik.app/lib/v1/books/FC-003794/pages?from=2088&count=1');
      const w4mn = await drive([{ role: 'user', content: MODERN }, { role: 'assistant', content: w4m.text }, { role: 'user', content: 'كمّل' }], { env: PENV, respond: pageRespond });
      ok('W4c a modern book: one paragraph of the page with its attribution (card), not the page; and no "kammil" after it',
        !w4m.crashed && quotedOf(w4m.text).length > 0 && quotedOf(w4m.text).length < MB.trim().length && MB.includes(quotedOf(w4m.text).replace(/ …$/, '').split('\n')[0])
        && /<book [^>]* book="FC-003794"/.test(w4m.text) && !quotedOf(w4mn.text) && w4mn.text.includes('معاصر'),
        ascii(JSON.stringify({ q: quotedOf(w4m.text).length, page: MB.length, next: w4mn.text.slice(0, 80) })));
      pageGets.length = 0;
      const w4a = await drive('انقل لي نص صفحة 10 من كتاب فتاوى نور على الدرب للعثيمين', { env: PENV, respond: pageRespond });
      ok('W4d an auto-numbered book is not given a page number: no page read, no page number in the reply',
        !w4a.crashed && pageGets.length === 0 && w4a.text.includes('آلي') && !/ص\s?\d/.test(w4a.text) && !/10/.test(w4a.text), ascii(w4a.text.slice(0, 120)));
      const PREV_CARD = 'قال الكاساني في القيمة.\n<book author="الكاساني" ref="ج2 · ص73" book="FC-003532" vol="2" page="73">بدائع الصنائع في ترتيب الشرائع</book>';
      const w4card = await drive([{ role: 'user', content: 'ما حكم إخراج القيمة؟' }, { role: 'assistant', content: PREV_CARD }, { role: 'user', content: 'انقل لي نص هذه الصفحة' }], { env: PENV, respond: pageRespond });
      ok('W4e the page of a card of the previous answer is found and quoted whole', !w4card.crashed && w4card.model.length === 0 && quotedOf(w4card.text) === P73.trim(), ascii(w4card.text.slice(0, 100)));
      const w4x = await drive([{ role: 'user', content: ASK73 }, { role: 'assistant', content: w4.text }, { role: 'user', content: 'اشرح' }], { env: PENV, respond: pageRespond });
      const w4xFirst = w4x.model.find((b) => b.system !== BW2.BW2_JUDGE_SYSTEM);
      ok('W4f "ishrah" after a quoted page goes to the writer with that page\'s text before it',
        !w4x.crashed && !!w4xFirst && lastUser(w4xFirst).includes(JSON.stringify(P73.trim().slice(0, 200)).slice(1, -1)), ascii(JSON.stringify({ model: w4x.model.length })));
      pageGets.length = 0;
      const w4k = await drive(ASK73, { env: PENV, respond: pageRespond, band: 'young', age: 12 });
      ok('W4g a child gets none: no page read, the ordinary path answers', !w4k.crashed && pageGets.length === 0 && w4k.model.length > 0 && !quotedOf(w4k.text));
      const w4o = await drive(ASK73, { env: { ...PENV, LIB_QUOTE_V1: 'off' }, respond: pageRespond });
      ok('W4h LIB_QUOTE_V1=off still takes the door down', !w4o.crashed && w4o.model.length > 0 && !quotedOf(w4o.text));
      const LQ = await esm('lib/lib-quote.js');
      // JUZFIX: the owner's question 3 (W4 live round), verbatim, through the real handler: volume 14 of Majmu' Fatawa Ibn Baz,
      // page 254 -- the page read and shown whole, its letters the library's (the letter test on this page too).
      const Q3 = '\u0627\u0646\u0642\u0644 \u0644\u064a \u0646\u0635 \u0635\u0641\u062d\u0629 254 \u0645\u0646 \u0627\u0644\u062c\u0632\u0621 \u0627\u0644\u0631\u0627\u0628\u0639 \u0639\u0634\u0631 \u0645\u0646 \u0645\u062c\u0645\u0648\u0639 \u0641\u062a\u0627\u0648\u0649 \u0627\u0628\u0646 \u0628\u0627\u0632';
      pageGets.length = 0;
      const jz = await drive(Q3, { env: PENV, respond: pageRespond });
      const JZ = require('./fixtures-speed-juzfix-pages.json').books['FC-004528'].records.filter((r) => r.vol === 14 && r.page === 254);
      const [jzBody, jzFoot = ''] = jz.text.split('\n\n---\n\n');
      ok('JZf the owner\'s question 3 verbatim: vol 14, FC-004528, the page -- stated above the text as vol 14 p 254, its letters and footnotes the library\'s, the card with the book, volume and page, no model call, no "no such book"',
        !jz.crashed && jz.model.length === 0 && JZ.length === 2 && jz.text.split('\n')[0].endsWith('\u062c' + '14 \u00b7 ' + '\u0635' + '254')
        && shownLetters(jzBody) === JZ.map((r) => pageLetters(r.body)).join('') && shownLetters(jzFoot) === JZ.map((r) => pageLetters(r.foot || '')).join('')
        && /<book [^>]* book="FC-004528" vol="14" page="254"/.test(jz.text) && !jz.text.includes('\u0644\u064a\u0633 \u0639\u0646\u062f\u064a')
        && pageGets.some((u) => u.endsWith('/FC-004528/locate?page=254&vol=14')),
        ascii(JSON.stringify({ model: jz.model.length, head: jz.text.split('\n')[0], gets: pageGets.length, crashed: jz.crashed && String(jz.crashed.stack).slice(0, 200) })));
      ok('W4i the "not found" reply never asks for the author\'s name', !/مؤلف/.test(LQ.noBookReply('كتاب مجهول')));
      // W6B B5 through the real handler: a page quote carries no lessons frame; a free-brain answer that cites a lesson
      // carries it (the fake writer cites the lesson row by the number the evidence list gave it).
      const b5page = await drive(ASK73, { env: PENV, respond: pageRespond });
      ok('W6B5c a page quote shows no lessons block: no lessons frame under the quoted page',
        !b5page.crashed && !!quotedOf(b5page.text) && b5page.frames.every((f) => f.type !== 'ezik_lessons'), ascii(JSON.stringify(b5page.frames.map((f) => f.type))));
      const LESSON = WASL.w2.lessons.hits[0];
      const citeLesson = (b) => {
        const u = lastUser(b);
        const at = u.indexOf(JSON.stringify(LESSON.title).slice(1, -1));
        const refs = at < 0 ? [] : [...u.slice(0, at).matchAll(/\[(\d+)\]/g)];
        const n = refs.length ? refs[refs.length - 1][1] : '0';
        return 'تجوز القيمة في الزكاة للحاجة، وفي الدرس بيان ذلك [[' + n + ']].';
      };
      const b5free = await drive(WASL.w1.question, { env: LIBENV, respond: w2Respond, answer: citeLesson });
      const b5rows = b5free.frames.filter((f) => f.type === 'ezik_lessons').map((f) => f.rows);
      ok('W6B5f the free-brain path: an answer citing a lesson carries it as the block\'s row (title, link, scholar)',
        !b5free.crashed && b5rows.length === 1 && b5rows[0].length === 1 && b5rows[0][0].url === LESSON.url && b5rows[0][0].title === LESSON.title,
        ascii(JSON.stringify({ frames: b5free.frames.map((f) => f.type), rows: b5rows, crashed: b5free.crashed && String(b5free.crashed.stack) })));
      const b5none = await drive(WASL.w1.question, { env: LIBENV, respond: w2Respond });
      ok('W6B5g ...and a free-brain answer citing no lesson carries none', !b5none.crashed && b5none.frames.every((f) => f.type !== 'ezik_lessons'),
        ascii(JSON.stringify(b5none.frames.map((f) => f.type))));
    } finally {
      globalThis.fetch = realFetch;
      for (const k of ENV_KEYS) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }
    }
  }
  // ---------------------------------------------------------------- FIX5D F-D2iii (2026-11-09; DIAG5 D2 (3), preview Q5): THE TITLE FLOOR READS أو AS A
  // DISJUNCTION AND UN-GLUES أوال. MEASURED (DIAG5 H2 (a)): the fixture aladawy:293 title, which answers Q5 letter for letter, was restricted
  // «حيض اوالصيام» (the glued word read as one noun, and both nouns required). Now a condition whose nouns are joined by أو is satisfied
  // by ANY asked noun, and a leading أوال is read as أو + the article before the restriction test; a و conjunction is unchanged.
  {
    const FTD3 = await esm('lib/fatwa-title.js');
    const fsD3 = require('fs');
    const adD3 = JSON.parse(fsD3.readFileSync(path.join(REPO, 'guards/fixtures-postship-2-fatwas.json'), 'utf8')).rows.find((r) => r.id === 'aladawy:293');
    const Q5_D3 = "ما الذي يباح للزوج من زوجته أثناء الحيض؟"; // the EXT report question 5
    const GLUED_D3 = "أوالصيام";
    const baseD3 = adD3 ? adD3.title.slice(0, adD3.title.indexOf(GLUED_D3)).trimEnd() : '';
    const lastOffD3 = baseD3.replace(/\s+\S+$/u, '');
    ok('F-D2iii-0 the fixture title ends on the glued word', !!adD3 && adD3.title.endsWith(GLUED_D3) && baseD3.length > 0);
    const fl = (t) => FTD3.directMatchFloor(Q5_D3, t, '');
    ok('F-D2iii-1 aladawy:293 «… أثناء الحيض أوالصيام» against Q5: ok (the glued disjunction)', !!adD3 && fl(adD3.title).ok === true, ascii(JSON.stringify(adD3 ? fl(adD3.title) : null)));
    ok('F-D2iii-2 the same title spaced «… الحيض أو الصيام» (SYNTHETIC): ok', fl(baseD3 + ' ' + "أو الصيام").ok === true, ascii(JSON.stringify(fl(baseD3 + ' ' + "أو الصيام"))));
    ok('F-D2iii-3 the conjunction «… الحيض والصيام» (SYNTHETIC): restricted, as before', fl(baseD3 + ' ' + "والصيام").ok === false && fl(baseD3 + ' ' + "والصيام").restricted.length === 1);
    ok('F-D2iii-4 a single condition not asked «… أثناء الصيام» (SYNTHETIC): restricted, as before', fl(lastOffD3 + ' ' + "الصيام").ok === false);
    ok('F-D2iii-5 a disjunction none of whose nouns is asked «… أثناء الصيام أو الاعتكاف» (SYNTHETIC): restricted', fl(lastOffD3 + ' ' + "الصيام أو الاعتكاف").ok === false);
    {
      const srcT = fsD3.readFileSync(path.join(REPO, 'lib/fatwa-title.js'), 'utf8');
      const seamT = '        if (toks[j] === OR_STEM && cond.length > 1) cond.or = true; // FIX5D F-D2iii: nouns joined by aw\n';
      ok('F-D2iii mutant seam present once', srcT.split(seamT).length === 2);
      const tmpT = path.join(REPO, 'lib', '.mut-fd2iii-title.mjs');
      fsD3.writeFileSync(tmpT, srcT.split(seamT).join('').replace(/from\s+(['"])(\.[^'"]*)\1/gu,
        (_a, q, spec) => 'from ' + q + require('url').pathToFileURL(path.resolve(REPO, 'lib', spec)).href + q));
      let MT = null;
      try { MT = await import(require('url').pathToFileURL(tmpT).href + '?m=' + Date.now()); } catch (e) { MT = null; } finally { fsD3.rmSync(tmpT, { force: true }); }
      ok('F-D2iii mutant loads', !!MT);
      ok('F-D2iii MUTANT KILLED: without the disjunction reading aladawy:293 is restricted against Q5 again', !!MT && !!adD3 && MT.directMatchFloor(Q5_D3, adD3.title, '').ok === false);
    }
  }
  process.exit(finish());
})().catch((error) => {
  ok('guard completed without exception', false, error && error.stack ? error.stack : String(error));
  process.exit(finish());
});
