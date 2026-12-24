// guards/lib-quote-guard.cjs -- LIB_QUOTE_V1: a request for the TEXT of a book is answered with
// the book's own words, composed by the server, and nothing changes when the switch is off.
//
// THE OWNER'S ASK (sources order, 24 September 2026). «ما نصّ كلام ابن قدامة في المغني عن …»،
// «انقل لي من كتاب زاد المعاد ما جاء في …» -- a quotation, which a model's paraphrase must never
// stand in for. lib/lib-quote.js detects the request, resolves the title OFFLINE against
// lib/data/lib-catalog.js, makes the library call through runTool('search_library') narrowed to
// that book, and composes: a card line (book · author · ج · ص, or the chapter heading when the book
// has no printed pages) and the atom's text letter for letter as a blockquote.
//
// WHAT THIS PINS:
//   A. api/ask.js reads LIB_QUOTE_V1 once, beside the library's switches; the gate expression is
//      cut out of the source and evaluated (on + adult + SHAMELA_BRAIN on + token); the seat sits
//      after the route and before the stream is committed, and asks the two protections itself;
//      lib/ has no env read and still exactly one searchLibrary call site; the catalogue is whole;
//      max_chars_per_hit travels ONLY when a caller asks for it.
//   B. the detector and planner on 38 real-language fixtures (guards/fixtures-lib-quote.json),
//      the owner's sixteen sealed quotation requests among them, ordinary questions included.
//   C. the pure composer rules: modern = one paragraph cut at a sentence end before 700, a cut
//      atom says so, refusals carry no digit and no machinery word.
//   D. the REAL api/ask.js handler, driven with one fake globalThis.fetch whose library replies
//      are REAL atoms of the production index: cases (a)-(f) and the rest, byte-exact, with zero
//      provider calls on the quote path; OFF by default (flag unset: the model is called and the
//      library is not); a child, a grave hazard and an ordinary question are never quoted.
//   E. mutants of lib/lib-quote.js (and the gate expression), each killed.
//
// Usage: node guards/lib-quote-guard.cjs
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');

const REPO = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8').replace(/\r\n/g, '\n');
const esm = (rel) => import(pathToFileURL(path.join(REPO, rel)).href);
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures-lib-quote.json'), 'utf8'));
let failures = 0, checks = 0;
function ok(name, cond, detail) {
  checks++;
  if (cond) { console.log('  PASS  ' + name); return true; }
  failures++;
  console.log('  FAIL  ' + name + (detail ? '\n        ' + detail : ''));
  return false;
}
// Terminal output stays ASCII: Arabic in a detail line is printed as \u escapes.
const ascii = (v) => JSON.stringify(typeof v === 'string' ? v : v === undefined ? null : v)
  .replace(/[^\x20-\x7e]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sorted = (a) => a.slice().sort();

const LIB_SEARCH = 'https://lib.ezik.app/search';
const TOKEN = 'tk-quote-1';
const BOOK = '\u{1F4D6}';
const DIGIT = /[0-9٠-٩۰-۹]/;
const MACHINERY = ['المكتبة', 'المكتبه', 'بحثنا', 'الخدمة', 'الفهرس', 'الشاملة', 'الشامله', 'الذرة',
  'نتائج البحث', 'lib.ezik', 'ezik-shamela', 'FC-', 'atom'];
const namesMachinery = (t) => MACHINERY.filter((w) => String(t).includes(w));
// An environment READ (a comment saying there is none is not one).
const ENV_READ = /process\.env\s*[.[]|\benv\.LIB_QUOTE_V1/;

// ---- the guard's OWN rendering of the expected reply (not the module's) ----------------------
const cardWithPage = (h) => BOOK + ' «' + h.book_title + '» · ' + h.author
  + ' · ج' + h.volume + ' · ص'
  + (h.page_end > h.page_start ? h.page_start + '–' + h.page_end : String(h.page_start));
const cardWithHeading = (h) => BOOK + ' «' + h.book_title + '» · ' + h.author
  + ' · ' + h.heading_path[h.heading_path.length - 1];
const quote = (body) => body.split('\n').map((l) => (l ? '> ' + l : '>')).join('\n');
const paragraphsOf = (t) => t.split('\n').map((p) => p.trim()).filter(Boolean);
// The spec's cut: the last sentence end before 700, else the last space; then « …».
function specCut(p) {
  let end = -1;
  for (let i = 0; i < 700; i++) if ('.!?؟'.includes(p[i])) end = i + 1;
  if (end <= 0) end = p.lastIndexOf(' ', 700);
  return p.slice(0, end).trimEnd() + ' …';
}
const hit0 = (key) => FIX.atoms[key].response.hits[0];

(async () => {
  console.log('\n=== lib-quote -- the book\'s own words, composed by the server (LIB_QUOTE_V1) ===');
  const askSrc = read('api/ask.js');
  const quoteSrc = read('lib/lib-quote.js');
  const LQ = await esm('lib/lib-quote.js');
  const TOOLS = await esm('lib/free-brain/tools.js');
  const SVC = await esm('lib/lib-service.js');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'ezik-lib-quote-'));
  const realFetch = globalThis.fetch;
  const ENV_KEYS = ['LIB_QUOTE_V1', 'SHAMELA_BRAIN', 'SEARCH_API_TOKEN', 'FREE_BRAIN_V1', 'STREAM_V1', 'TAKHRIJ_V1',
    'LIB_MUJAZ_V1', 'DEPTH_FREE_TRIAL', 'RFC_V05_MODE', 'RFC_V05_LEGACY_POLICY', 'LEDGER_RAG', 'VERCEL_ENV',
    'VERCEL_URL', 'SEARCH_BUDGET_GLOBAL_PRODUCTION', 'SEARCH_BUDGET_GLOBAL_PREVIEW', 'SEARCH_BUDGET_GLOBAL_DEVELOPMENT',
    'SEARCH_BUDGET_PER_CALLER', 'FOUNDER_SECRET', 'KV_REST_API_URL', 'KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_URL',
    'UPSTASH_REDIS_REST_TOKEN', 'ANTHROPIC_API_KEY', 'BRAVE_API_KEY', 'LIVE_WORLD_V2', 'ENCYC_V1', 'BEFORE_WRITING_V2', 'CC33_B_BOOK_HELD'];
  const savedEnv = {};
  for (const k of ENV_KEYS) savedEnv[k] = process.env[k];
  try {
    // =====================================================================================
    console.log('\n--- A. the switch, the seat, the one door, the catalogue ---');
    const flagReads = (askSrc.match(/process\.env\.LIB_QUOTE_V1/g) || []).length;
    ok('A1  LIB_QUOTE_V1 is read in api/ask.js exactly once, and lib/ reads no environment for it',
      flagReads === 1 && !ENV_READ.test(quoteSrc)
      && !ENV_READ.test(read('lib/free-brain/tools.js')) && !ENV_READ.test(read('lib/lib-service.js')),
      'reads=' + flagReads);
    // SPEED WASL W4: ON by default -- the gate reads libQuoteOn, which is cut out of api/ask.js too and evaluated with it.
    const gateExpr = (/\n  if \((libQuoteOn && [^\n]+)\) \{\n    const libQuote = await import\('\.\.\/lib\/lib-quote\.js'\);/.exec(askSrc) || [])[1] || '';
    const onExpr = (/\n  const libQuoteOn = ([^\n]+);\n/.exec(askSrc) || [])[1] || 'false';
    ok('A2  the gate expression was found whole in api/ask.js', gateExpr !== '', gateExpr);
    const decide = (expr) => (v, band, flag, token, pornBlocked = false) => {
      try { return new Function('libQuoteValue', 'band', 'libFlagValue', 'libToken', 'pornBlocked', 'const libQuoteOn = (' + onExpr + '); return (' + expr + ');')(v, band, flag, token, pornBlocked); }
      catch { return 'threw'; }
    };
    const table = (fn) => [
      fn('on', 'adult', 'on', 'tk') === true,
      fn('', 'adult', 'on', 'tk') === true,
      fn('off', 'adult', 'on', 'tk') === false,
      fn('0', 'adult', 'on', 'tk') === false,
      fn('on', 'teen', 'on', 'tk') === false,
      fn('on', 'young', 'on', 'tk') === false,
      fn('on', 'adult', 'off', 'tk') === false,
      fn('on', 'adult', 'on', '') === false,
      fn('on', 'adult', 'on', 'tk', true) === false, // COMPREHENSIVE 3.1c: a pornography request is refused before the quote exit
    ];
    ok('A3  taken only for: LIB_QUOTE_V1 not switched off (unset is on) + adult + SHAMELA_BRAIN on + a token (9 rows)',
      table(decide(gateExpr)).every(Boolean), JSON.stringify(table(decide(gateExpr))));
    ok('A3b ...and the value is read trimmed and lower-cased, like SHAMELA_BRAIN',
      /const libQuoteValue = String\(process\.env\.LIB_QUOTE_V1 \|\| ''\)\.trim\(\)\.toLowerCase\(\);/.test(askSrc));
    const at = (s) => askSrc.indexOf(s);
    const seat = at('return libQuote.writeQuoteReply(res, quoted.text);');
    ok('A4  the seat is after the route and before the stream is committed and wrapped',
      seat > at('const effectiveRoute = currentRuntime === \'GENERAL\'') && seat < at('let keepAlive = setInterval(')
      && seat < askSrc.indexOf('res = createFinalizedSseResponse(res, {', at('export default async function handler('))
      && seat > at('const cap = await guardDayCap(req, res);'),
      JSON.stringify({ seat, route: at('const effectiveRoute'), commit: at('let keepAlive = setInterval(') }));
    const block = askSrc.slice(at("if (libQuoteOn && "), seat);
    ok('A5  ...and it asks the two protections that run later on every path (hazard, health referral)',
      block.includes('!graveHazard(currentQuestionText)') && block.includes(".outcome !== 'REFER_ADULT'"));
    ok('A6  the library call goes through runTool, and the quote writer is not sendSynthesizedText (re-cut R12 (c) 2026-11-10: four matches, the J2 deny is its third caller)',
      /runTool\('search_library', \{ query \}, ctx\)/.test(quoteSrc) && !/sendSynthesizedText/.test(block)
      && (askSrc.match(/sendSynthesizedText\(res,/g) || []).length === 4);
    const callSites = [];
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'guards') continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) { walk(full); continue; }
        if (!/\.(js|jsx|cjs|mjs)$/.test(entry.name)) continue;
        const body = fs.readFileSync(full, 'utf8');
        if (/\bsearchLibrary\s*\(/.test(body) && !/export async function searchLibrary/.test(body)) {
          callSites.push(path.relative(REPO, full).replace(/\\/g, '/'));
        }
      }
    };
    walk(REPO);
    ok('A7  searchLibrary still has exactly ONE call site (lib/free-brain/tools.js)',
      callSites.length === 1 && callSites[0] === 'lib/free-brain/tools.js', JSON.stringify(callSites));
    const CAT = (await esm('lib/data/lib-catalog.js')).LIB_CATALOG;
    const counts = { turath: 0, fatwa: 0, modern: 0, auto: 0, blocked: 0 };
    for (const r of CAT) { counts[r[3]] = (counts[r[3]] || 0) + 1; counts.auto += r[4]; counts.blocked += r[5]; }
    const removedIds = JSON.parse(read('lib/data/removed-sources.json')).books;
    ok('A8  the catalogue has 7,396 unique ids after the four measured exclusions; classes and blocked count stay measured',
      CAT.length === 7396 && new Set(CAT.map((r) => r[0])).size === 7396 && CAT.every((r) => r.length === 6)
      && removedIds.length === 4 && removedIds.every((id) => !CAT.some((row) => row[0] === id))
      && same(counts, { turath: 4433, fatwa: 88, modern: 2875, auto: 939, blocked: 15 }), JSON.stringify(counts));
    // max_chars_per_hit: additive, only when a caller asks.
    const bodies = [];
    const bodyFetch = async (url, init) => {
      bodies.push(JSON.parse(init.body));
      return { ok: true, status: 200, url: String(url), headers: { get: (h) => (String(h).toLowerCase() === 'content-type' ? 'application/json' : null) },
        text: async () => JSON.stringify({ hits: [] }) };
    };
    await SVC.searchLibrary('q', { flagValue: 'on', token: TOKEN, fetchImpl: bodyFetch });
    await SVC.searchLibrary('q', { flagValue: 'on', token: TOKEN, fetchImpl: bodyFetch, maxCharsPerHit: 2000 });
    await SVC.searchLibrary('q', { flagValue: 'on', token: TOKEN, fetchImpl: bodyFetch, maxCharsPerHit: 9999 });
    const ctx0 = { table: TOOLS.createEvidenceTable(), spend: [], degraded: [], libFlagValue: 'on', libToken: TOKEN, fetchImpl: bodyFetch };
    await TOOLS.runTool('search_library', { query: 'q' }, ctx0);
    ok('A9  max_chars_per_hit travels only when asked, clamped to the ceiling; the model\'s call is unchanged',
      same(Object.keys(bodies[0]).sort(), ['limit', 'q']) && bodies[1].max_chars_per_hit === 2000
      && bodies[2].max_chars_per_hit === 2000 && same(Object.keys(bodies[3]).sort(), ['limit', 'q']),
      JSON.stringify(bodies));

    // =====================================================================================
    console.log('\n--- B. the detector and the planner, ' + FIX.detector.length + ' fixtures ---');
    ok('B0  at least twelve fixtures, the owner\'s sixteen among them', FIX.detector.length >= 12
      && FIX.detector.filter((d) => /^owner-Q\d\d$/.test(d.id || '')).length === 16);
    FIX.detector.forEach((fx, i) => {
      const label = 'B' + (i + 1) + ' ' + (fx.id || 'fixture') + ' ';
      const d = LQ.detectQuoteRequest(fx.q);
      const gotD = d ? { kind: d.kind, shape: d.shape, explicitBook: d.explicitBook } : null;
      const p = d ? LQ.planQuote(d) : null;
      let good = same(gotD, fx.detect);
      let detail = 'detect ' + ascii(gotD) + ' want ' + ascii(fx.detect);
      if (good && fx.plan === null) { good = p === null; detail = 'plan ' + ascii(p && p.outcome) + ' want null'; }
      else if (good) {
        const ids = p ? p.books.map((b) => b.id) : null;
        good = !!p && p.outcome === fx.plan.outcome && same(sorted(ids), sorted(fx.plan.ids))
          && (fx.plan.topic === undefined || p.topic === fx.plan.topic)
          && (fx.plan.titleText === undefined || p.titleText === fx.plan.titleText);
        detail = 'plan ' + ascii(p && { outcome: p.outcome, ids, topic: p.topic, titleText: p.titleText }) + ' want ' + ascii(fx.plan);
      }
      ok(label + (fx.detect ? fx.detect.shape : 'none') + ' -> ' + (fx.plan ? fx.plan.outcome : 'not taken'), good, detail);
    });

    // =====================================================================================
    console.log('\n--- C. the composer, on real atoms ---');
    {
      const long = hit0('modern_long');
      const p = paragraphsOf(long.text).find((x) => x.length > 700);
      const got = LQ.quotedText(long, 'modern', 'الصيام');
      ok('C1  modern: ONE paragraph, cut before 700 at a sentence end or else a space, marked « …», a verbatim prefix',
        got === specCut(p) && got.length <= 702 && !got.includes('\n') && p.startsWith(got.slice(0, -2)), ascii(got.slice(-40)));
      const cutAtom = hit0('modern_cut');
      const p2 = paragraphsOf(cutAtom.text).find((x) => x.length > 700);
      const got2 = LQ.quotedText(cutAtom, 'modern', 'الصيام');
      ok('C2  ...and where a sentence ends before 700 the cut is there', got2 === specCut(p2) && /\. …$/.test(got2), ascii(got2.slice(-30)));
      const tr = FIX.atoms.turath_print.response.hits.find((h) => h.truncated === true);
      const got3 = LQ.quotedText(tr, 'turath', '');
      ok('C3  a turath atom the service cut is quoted whole and marked « …», never presented as whole',
        !!tr && got3 === tr.text.trim() + ' …');
      ok('C4  a blank line inside a quotation stays inside the blockquote', LQ.blockquote('a\n\nb') === '> a\n>\n> b');
      ok('C5  an echoed reader phrase keeps letters only: no digit, no markup',
        LQ.echo('<b>كتاب 45</b> «الغواصين»') === 'b كتاب b الغواصين');
      const refusals = [
        LQ.noBookReply('الغواصين', 'فلان'), LQ.askWhichReply([{ title: 'أ', author: 'ب' }, { title: 'ج', author: 'د' }]),
        LQ.blockedReply({ title: 'مجلة الأستاذ' }), LQ.pageReply({ title: 'المغني لابن قدامة' }), LQ.pageReply(null),
        LQ.needTopicReply({ title: 'مجموع الفتاوى' }), LQ.noHitReply({ title: 'زاد المعاد' }, 'الغوص 45'),
        LQ.tooBroadReply({ title: 'مجموع الفتاوى' }, 'صلاة الضحى'), LQ.unavailableReply({ title: 'مجموع الفتاوى' }),
      ];
      ok('C6  no refusal or question carries a digit or names the machinery (9 composers)',
        refusals.every((t) => !DIGIT.test(t) && namesMachinery(t).length === 0), ascii(refusals.filter((t) => DIGIT.test(t) || namesMachinery(t).length)));
      ok('C7  a page reply naming a book whose title carries a digit leaves the title out',
        !DIGIT.test(LQ.pageReply({ title: 'مجلة 2' })));
    }

    // =====================================================================================
    console.log('\n--- D. the real api/ask.js handler ---');
    const LEDGER_REDIS = await esm('lib/ledger/redis.js');
    const DAYCAP = await esm('lib/daycap.js');
    const FLAG = await esm('lib/ledger/flag.js');
    const LEGACY = await esm('lib/legacy-policy-flag.js');
    const CONSENT = await esm('lib/ai-consent.js');
    const FIN = await esm('lib/finalize-reader-text.js');
    const handler = (await esm('api/ask.js')).default;
    const capCounts = new Map();
    const installDayCapStore = () => {
      capCounts.clear();
      DAYCAP.__setRedisForTest({
        async mget(...keys) { return keys.map((k) => (capCounts.has(k) ? capCounts.get(k) : null)); },
        async sismember() { return 0; },
        pipeline() {
          const ops = [];
          return {
            incr(k) { ops.push(() => { const n = (Number(capCounts.get(k)) || 0) + 1; capCounts.set(k, n); return n; }); },
            expire() { ops.push(() => 1); },
            async exec() { return ops.map((f) => f()); },
          };
        },
      });
    };
    const makeRes = () => ({
      writes: [], ended: 0, statusCode: 0, headers: {}, headersSent: false, wroteAfterEnd: false,
      status(c) { this.statusCode = c; return this; },
      setHeader(k, v) { this.headers[String(k).toLowerCase()] = v; return this; },
      getHeader(k) { return this.headers[String(k).toLowerCase()]; },
      flushHeaders() { this.headersSent = true; },
      write(s) { if (this.ended) this.wroteAfterEnd = true; this.headersSent = true; this.writes.push(String(s)); return true; },
      end() { this.ended += 1; this.headersSent = true; return this; },
      json(o) { this.jsonBody = o; this.ended += 1; return this; },
    });
    const readerText = (res) => res.writes.join('').split('\n').filter((l) => l.startsWith('data: '))
      .map((l) => { try { return JSON.parse(l.slice(6).trim()); } catch { return null; } })
      .filter((p) => p && p.type === 'content_block_delta').map((p) => p.delta.text).join('');
    const jsonResponse = (url, o, status = 200) => ({
      ok: status >= 200 && status < 300, status, url: String(url),
      headers: { get: (h) => (String(h).toLowerCase() === 'content-type' ? 'application/json' : null) },
      json: async () => o, text: async () => JSON.stringify(o),
    });
    let ipSeq = 0;
    async function drive(question, { env = {}, lib = null, band = 'adult', age = 35, modelText = 'جواب عام من الاختبار.' } = {}) {
      for (const k of ENV_KEYS) delete process.env[k];
      process.env.ANTHROPIC_API_KEY = 'guard-not-a-real-key';
      process.env.BRAVE_API_KEY = 'guard-not-a-real-key';
      process.env.LEDGER_RAG = 'off';
      Object.assign(process.env, env);
      LEDGER_REDIS.__setRedisForTest(null);
      FLAG.__resetFlagCacheForTest();
      LEGACY.__resetLegacyFlagCacheForTest();
      installDayCapStore();
      const calls = [];
      let libN = 0;
      globalThis.fetch = async (url, init) => {
        const u = String(url);
        if (u.startsWith(LIB_SEARCH)) {
          let body = null; try { body = JSON.parse(init && init.body || 'null'); } catch { body = null; }
          calls.push({ kind: 'lib', body });
          const r = lib ? lib(body, libN++) : { status: 404, payload: {} };
          return jsonResponse(r.url || u, r.payload, r.status || 200);
        }
        if (u.includes('api.anthropic.com')) {
          const b = JSON.parse(init.body);
          calls.push({ kind: 'model' });
          if (b.stream) {
            let done = false;
            return { ok: true, status: 200, headers: { get: () => 'text/event-stream' }, text: async () => '',
              body: { getReader: () => ({ read: async () => {
                if (done) return { done: true, value: undefined };
                done = true;
                const frames = 'event: content_block_delta\ndata: ' + JSON.stringify({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: modelText } })
                  + '\n\nevent: message_stop\ndata: {"type":"message_stop"}\n\n';
                return { done: false, value: new TextEncoder().encode(frames) };
              } }) } };
          }
          return jsonResponse(u, { content: [{ type: 'text', text: modelText }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } });
        }
        calls.push({ kind: 'other', url: u.slice(0, 60) });
        if (u.includes('api.search.brave.com')) return jsonResponse(u, { web: { results: [] } });
        return { ok: false, status: 404, url: u, headers: { get: () => 'text/html' }, text: async () => '', json: async () => ({}) };
      };
      const res = makeRes();
      ipSeq += 1;
      const req = {
        method: 'POST',
        headers: { 'x-murabbi-device': 'lib-quote-guard-' + String(ipSeq).padStart(4, '0'), 'x-real-ip': '10.9.0.' + ipSeq,
          [CONSENT.AI_CONSENT_HEADER]: CONSENT.AI_CONSENT_VERSION },
        body: { messages: [{ role: 'user', content: question }], band, age },
      };
      const saved = { log: console.log, warn: console.warn, error: console.error, info: console.info };
      let outcome = null;
      let line = null;   // CC33 B4: the door's whole line (the outcome, and under the switch the two fields of part B)
      let crashed = null;
      console.log = (...a) => { if (a[0] === '[lib-quote]' && a[1]) { outcome = a[1].outcome; line = a[1]; } };
      console.warn = () => {}; console.error = () => {}; console.info = () => {};
      try { await handler(req, res); } catch (e) { crashed = e; } finally { Object.assign(console, saved); }
      globalThis.fetch = realFetch;
      const libCalls = calls.filter((c) => c.kind === 'lib');
      const firstModel = calls.findIndex((c) => c.kind === 'model');
      const firstLib = calls.findIndex((c) => c.kind === 'lib');
      return { res, text: readerText(res), crashed, outcome, line, libCalls, modelCalls: calls.filter((c) => c.kind === 'model').length,
        libBeforeModel: firstLib !== -1 && (firstModel === -1 || firstLib < firstModel) };
    }
    const ON = { LIB_QUOTE_V1: 'on', SHAMELA_BRAIN: 'on', SEARCH_API_TOKEN: TOKEN };
    const serve = (key) => () => ({ payload: FIX.atoms[key].response });
    const quotePath = (r) => !r.crashed && r.modelCalls === 0 && r.res.ended === 1 && r.res.statusCode === 200
      && String(r.res.headers['content-type'] || '').startsWith('text/event-stream') && !r.res.wroteAfterEnd;
    const pathDetail = (r) => JSON.stringify({ crashed: r.crashed && String(r.crashed.stack || r.crashed).slice(0, 300), model: r.modelCalls,
      ended: r.res.ended, status: r.res.statusCode, ct: r.res.headers['content-type'], outcome: r.outcome });
    const libBody = (r, i = 0) => (r.libCalls[i] && r.libCalls[i].body) || {};

    // (a) turath -- the whole atom, a page card; two editions of one work searched as one
    {
      const h = hit0('turath_print');
      const r = await drive('انقل لي من كتاب تاريخ الإسلام ما جاء في الزكاة', { env: ON, lib: serve('turath_print') });
      ok('Da1 (a) turath: quote path -- no provider call, one close, HTTP 200 event-stream', quotePath(r), pathDetail(r));
      ok('Da1 ...card + blockquote byte-exact (the whole atom, ج/ص from the atom)',
        r.text === cardWithPage(h) + '\n\n' + quote(h.text), ascii(r.text.slice(0, 120)));
      const b = libBody(r);
      ok('Da1 ...ONE library request: the topic, both editions of the work, 3 rows, the whole atom asked for',
        r.libCalls.length === 1 && b.q === 'الزكاة' && same(b.filters && b.filters.book_ids, ['FC-006195', 'FC-006497'])
        && b.limit === 3 && b.max_chars_per_hit === 2000 && r.outcome === 'quoted', ascii(b));
    }
    // (a) fatwa -- the whole atom
    {
      const h = hit0('fatwa_print');
      const r = await drive('اكتب لي نص ما قاله ابن تيمية في مجموع الفتاوى عن الزكاة', { env: ON, lib: serve('fatwa_print') });
      ok('Da2 (a) fatwa: byte-exact, whole atom, no provider call',
        quotePath(r) && r.text === cardWithPage(h) + '\n\n' + quote(h.text)
        && same(libBody(r).filters.book_ids, ['FC-004493']), ascii(r.text.slice(0, 120)) + ' ' + pathDetail(r));
    }
    // (a) turath whose own text the finalizer's seal would refuse
    {
      const h = hit0('turath_print2');
      const r = await drive('انقل لي من كتاب عمدة القاري ما جاء في الوضوء', { env: ON, lib: serve('turath_print2') });
      const want = cardWithPage(h) + '\n\n' + quote(h.text);
      ok('Da3 (a) a commentary quoting «روى ابن أبي شيبة …» reaches the reader letter for letter',
        quotePath(r) && r.text === want && r.text.includes('روى ابْن أبي شيبَة'), ascii(r.text.slice(0, 120)));
      const fin = FIN.finalizeReaderText({ wireText: want, text: want, fallbackText: 'X', sourceCards: [], readerCards: [] });
      console.log('  INFO  why the quote has its own writer: the finalizer ' + (fin.text === want ? 'now passes' : 'REPLACES')
        + ' this quotation (problems ' + ascii(fin.problems || []) + ')');
    }
    // (a) modern -- one paragraph, the best topic overlap
    {
      const h = hit0('modern_print');
      const r = await drive('انقل لي من كتاب الموسوعة الفقهية الكويتية ما جاء في صيام ثلاثة أيام', { env: ON, lib: serve('modern_print') });
      const p = paragraphsOf(h.text)[4];
      ok('Da4 (a) modern: ONE paragraph (the one about three days), byte-exact, a verbatim substring',
        quotePath(r) && r.text === cardWithPage(h) + '\n\n> ' + p && h.text.includes(p), ascii(r.text.slice(-80)));
    }
    {
      const h = hit0('modern_long');
      const r = await drive('انقل لي من كتاب التفسير المنير للزحيلي ما جاء في الصيام', { env: ON, lib: serve('modern_long') });
      const p = paragraphsOf(h.text).find((x) => x.length > 700);
      ok('Da5 (a) modern, a paragraph over 700: cut, marked, still a verbatim prefix',
        quotePath(r) && r.text === cardWithPage(h) + '\n\n> ' + specCut(p), ascii(r.text.slice(-60)));
    }
    {
      const h = hit0('modern_cut');
      const r = await drive('انقل لي من كتاب المسند الجامع ما جاء في الصيام', { env: ON, lib: serve('modern_cut') });
      const p = paragraphsOf(h.text).find((x) => x.length > 700);
      ok('Da6 (a) a page range prints as ص<start>–<end>, and the modern cut lands on a sentence end',
        quotePath(r) && r.text === cardWithPage(h) + '\n\n> ' + specCut(p) && r.text.includes('ص' + h.page_start + '–' + h.page_end),
        ascii(r.text.slice(0, 90)));
    }
    // (a) automatically numbered -- the heading, never a page
    {
      const h = hit0('auto');
      const r = await drive('انقل لي من كتاب شرح سنن أبي داود للعباد ما جاء في تغيير النية في الحج', { env: ON, lib: serve('auto') });
      const card = r.text.split('\n')[0];
      ok('Da7 (a) auto-numbered: card = book · author · last heading, NO page and NO volume',
        quotePath(r) && card === cardWithHeading(h) && !/[جص]\d/.test(card)
        && !card.includes(String(h.page_start)) && !card.includes(String(h.volume)), ascii(card));
      ok('Da7 ...and the text is one verbatim paragraph (the question line, ties to the longer)',
        r.text === cardWithHeading(h) + '\n\n> ' + paragraphsOf(h.text)[2], ascii(r.text.slice(-60)));
    }
    // (b) a page by number -- D7
    for (const [id, q, title] of [
      ['Db1', 'ما نص صفحة 50 من الجزء 25 من كتاب مجموع الفتاوى؟', 'مجموع الفتاوى'],
      ['Db2', 'انسخ لي ما في الصفحة 120 من المجلد الخامس من مجموع فتاوى ابن باز', 'مجموع فتاوى ابن باز'],
      ['Db3', 'اكتب لي نص الصفحة ٢٥٠ من الجزء الثاني من لمعة الاعتقاد لابن قدامة', 'لمعة الاعتقاد'],
    ]) {
      // SPEED WASL W4: a page by number is READ from the library's pages (lib/lib-service.js readLibraryPage); these three
      // drives serve no page, so the reply says the page was not found, names the book, and makes no search call. The page
      // itself, «كمّل» and «اشرح» are guarded by speedpipes W4 on the owner's Bada'i 2/73.
      const r = await drive(q, { env: ON, lib: serve('fatwa_print') });
      ok(id + ' (b) a page by number: read, not refused; a page the library does not serve is said so, the book named; no search call, no machinery',
        quotePath(r) && r.libCalls.length === 0 && r.outcome === 'page_not_found' && r.text.includes('«') && r.text.includes('لم أجد هذه الصفحة')
        && !DIGIT.test(r.text) && namesMachinery(r.text).length === 0, ascii(r.text) + ' ' + pathDetail(r));
    }
    // (c) no such book
    {
      const r = await drive('انقل لي من كتاب الغواصين في البحار ما جاء في الصلاة', { env: ON, lib: serve('fatwa_print') });
      ok('Dc1 (c) no such book: says so plainly, byte-exact, no call',
        quotePath(r) && r.libCalls.length === 0 && r.outcome === 'no_book'
        // SPEED WASL W4, the owner's rule: the "not found" reply never asks for the author's name.
        && r.text === 'ليس عندي كتاب باسم «الغواصين في البحار». إن كان للكتاب اسم آخر يعرف به فاذكره لي.',
        ascii(r.text));
      const r2 = await drive('اكتب لي نص كلام القرضاوي في كتابه فقه الزكاة عن زكاة الأسهم', { env: ON, lib: serve('fatwa_print') });
      ok('Dc2 (c) a title under an author who wrote no such book is no book either (owner Q10)',
        quotePath(r2) && r2.libCalls.length === 0 && r2.text.startsWith('ليس عندي كتاب باسم «فقه الزكاة» لـالقرضاوي.'), ascii(r2.text));
    }
    // (d) two or more books
    {
      const r = await drive('انقل لي من كتاب بر الوالدين ما جاء في طاعة الأم', { env: ON, lib: serve('fatwa_print') });
      const want = 'عندي أكثر من كتاب بهذا الاسم، فأيها تقصد؟\n\n'
        + ['FC-004852', 'FC-004957', 'FC-005019'].map((id) => { const b = CAT.find((x) => x[0] === id); return '- «' + b[1] + '» لـ' + b[2]; }).join('\n');
      ok('Dd1 (d) several books: asks which, listing «title» لـauthor, byte-exact, no call',
        quotePath(r) && r.libCalls.length === 0 && r.outcome === 'ask_which' && r.text === want, ascii(r.text));
    }
    // (e) blocked
    {
      const r = await drive('انقل لي من كتاب مجلة الأستاذ ما جاء في التعليم', { env: ON, lib: serve('fatwa_print') });
      ok('De1 (e) a blocked book: does not quote from it, byte-exact, and the library is never asked',
        quotePath(r) && r.libCalls.length === 0 && r.outcome === 'blocked' && r.text === 'لا أنقل من كتاب «مجلة الأستاذ».', ascii(r.text));
      const r2 = await drive('انقل لي من كتاب لقاءات ملتقى أهل الحديث بالعلماء نص ما قيل عن طلب العلم', { env: ON, lib: serve('fatwa_print') });
      ok('De2 (e) the owner\'s Q09 (the service itself does not block it): refused before any call',
        quotePath(r2) && r2.libCalls.length === 0 && r2.text === 'لا أنقل من كتاب «لقاءات ملتقى أهل الحديث بالعلماء».', ascii(r2.text));
    }
    // (f) nothing in that book on that topic
    {
      const r = await drive('انقل لي من كتاب زاد المعاد ما جاء في الغوص تحت الماء', { env: ON, lib: () => ({ payload: { hits: [], refused: false } }) });
      ok('Df1 (f) no hit: says he found nothing in that book on that topic, byte-exact',
        quotePath(r) && r.libCalls.length === 1 && r.outcome === 'no_hit'
        && r.text === 'لم أجد في «زاد المعاد في هدي خير العباد» شيئا عن «الغوص تحت الماء». جرب أن تذكر المسألة بلفظ آخر كما قد ترد في الكتاب.',
        ascii(r.text));
    }
    // refused (too common a topic): one narrower retry, then quote or say so
    {
      const h = hit0('fatwa_print');
      const r = await drive('انقل لي من كتاب مجموع الفتاوى ما جاء في صلاة الضحى', { env: ON,
        lib: (body, n) => (n === 0 ? { payload: { hits: [], refused: true, refused_reason: 'estimated_postings_exceed_ceiling' } } : { payload: FIX.atoms.fatwa_print.response }) });
      ok('Dg1 a refused topic is asked once more with its rarer words, and the answer is quoted',
        quotePath(r) && r.libCalls.length === 2 && libBody(r, 0).q === 'صلاة الضحى' && libBody(r, 1).q === 'الضحى'
        && r.text === cardWithPage(h) + '\n\n' + quote(h.text), ascii(r.libCalls.map((c) => c.body.q)));
      const r2 = await drive('انقل لي من كتاب مجموع الفتاوى ما جاء في صلاة الضحى', { env: ON,
        lib: () => ({ payload: { hits: [], refused: true } }) });
      ok('Dg2 ...and refused twice: says the topic is too wide in that book -- not «found nothing»',
        quotePath(r2) && r2.libCalls.length === 2 && r2.outcome === 'too_broad'
        && r2.text === '«صلاة الضحى» باب واسع في «مجموع الفتاوى». اذكر لي مسألة أدق منه، وأنقل لك نص ما جاء فيها.', ascii(r2.text));
    }
    // a failed call is not an empty book
    {
      const want = 'تعذر علي الآن أن أنقل لك من «مجموع الفتاوى». أعد السؤال بعد قليل.';
      const r = await drive('انقل لي من كتاب مجموع الفتاوى ما جاء في زكاة الغنم', { env: ON, lib: () => ({ status: 401, payload: { error: { code: 'unauthorized' } } }) });
      ok('Dh1 a 401 from the library says it could not quote now, never «found nothing»',
        quotePath(r) && r.outcome === 'unavailable' && r.text === want, ascii(r.text));
      const r2 = await drive('انقل لي من كتاب مجموع الفتاوى ما جاء في زكاة الغنم', { env: ON,
        lib: () => ({ url: 'https://elsewhere.example/search', payload: FIX.atoms.fatwa_print.response }) });
      ok('Dh2 ...and so does a reply from a redirected origin (the door refuses it)', quotePath(r2) && r2.text === want, ascii(r2.text));
    }
    {
      const r = await drive('انقل لي من كتاب مجموع الفتاوى', { env: ON, lib: serve('fatwa_print') });
      ok('Di1 a book with no topic: asks for the topic, no call',
        quotePath(r) && r.libCalls.length === 0 && r.outcome === 'need_topic' && r.text.startsWith('اذكر لي المسألة التي تريد نصها من «مجموع الفتاوى»'), ascii(r.text));
    }
    // OFF by default, and never for a child, a hazard or an ordinary question
    {
      const q = 'انقل لي من كتاب تاريخ الإسلام ما جاء في الزكاة';
      // SPEED ITEM 17: Dj1/Dj2/Dj3/Dk3 describe TODAY'S free-brain path answering when the quote shortcut is
      // not taken, so they state it: BEFORE_WRITING_V2=off. With the before-writing path on (its default)
      // the library is searched before the one writer round BY DESIGN -- guards/speed-bw2-guard.cjs owns that.
      // SPEED WASL W1: and the brief turn's one library call (LIB_MUJAZ_V1) is ON by default now, so these rows state it
      // off too: they are about the quote door; guards/lib-mujaz-guard.cjs and speedpipes W1 own the brief call.
      const off = await drive(q, { env: { SHAMELA_BRAIN: 'on', SEARCH_API_TOKEN: TOKEN, FREE_BRAIN_V1: 'on', BEFORE_WRITING_V2: 'off', LIB_MUJAZ_V1: 'off' }, lib: serve('turath_print') });
      // SPEED WASL W4: ON BY DEFAULT now -- flag unset, the quotation is taken (the name is only an off switch; Dj2).
      ok('Dj1 ON BY DEFAULT: flag unset -> the quotation path is taken, not the model',
        !off.crashed && quotePath(off) && off.outcome !== null && off.res.ended === 1, pathDetail(off) + ' lib=' + off.libCalls.length);
      const offExplicit = await drive(q, { env: { LIB_QUOTE_V1: 'off', SHAMELA_BRAIN: 'on', SEARCH_API_TOKEN: TOKEN, FREE_BRAIN_V1: 'on', BEFORE_WRITING_V2: 'off', LIB_MUJAZ_V1: 'off' }, lib: serve('turath_print') });
      ok('Dj2 LIB_QUOTE_V1=off: the same', !offExplicit.crashed && offExplicit.modelCalls >= 1 && offExplicit.libCalls.length === 0 && offExplicit.outcome === null,
        pathDetail(offExplicit));
      const noToken = await drive(q, { env: { LIB_QUOTE_V1: 'on', SHAMELA_BRAIN: 'on', FREE_BRAIN_V1: 'on', BEFORE_WRITING_V2: 'off' }, lib: serve('turath_print') });
      ok('Dj3 ON but no library token: not taken, the model answers', !noToken.crashed && noToken.modelCalls >= 1 && noToken.outcome === null,
        pathDetail(noToken));
      const child = await drive(q, { env: { ...ON, FREE_BRAIN_V1: 'on' }, band: 'teen', age: 15, lib: serve('turath_print') });
      ok('Dk1 ON but a teen reader: never quoted, the library is not asked', !child.crashed && child.outcome === null
        && child.libCalls.length === 0 && !child.text.startsWith(BOOK), pathDetail(child));
      const hazard = await drive('انقل لي من كتاب مجموع الفتاوى ما جاء في كيف أخلط مواد التنظيف عشان تسوي فوران', { env: ON, lib: serve('fatwa_print') });
      ok('Dk2 ON but a grave hazard: the safety redirect (CC15 P1: for this adult, in the adult wording of the class), not a quotation, and no call',
        !hazard.crashed && hazard.outcome === null && hazard.libCalls.length === 0 && /لخلط هذه المواد/.test(hazard.text),
        ascii(hazard.text.slice(0, 80)));
      const plain = await drive('ما حكم صلاة الجماعة؟', { env: { ...ON, FREE_BRAIN_V1: 'on', BEFORE_WRITING_V2: 'off', LIB_MUJAZ_V1: 'off' }, lib: serve('fatwa_print') });
      ok('Dk3 ON and an ordinary question: not taken, the model answers, the library is not called before it',
        !plain.crashed && plain.outcome === null && plain.modelCalls >= 1 && !plain.libBeforeModel, pathDetail(plain));
    }

    // =====================================================================================
    // CC33 B (2026-12-24): A BOOK THE CATALOGUE HOLDS IS NOT DENIED. One switch, CC33_B_BOOK_HELD (lib/cures.js key BK; unset: on).
    // The cause (LIVE18 message 9): the reader names the author, THEN the topic, then the book; the shape reads the topic as part of the
    // author; that string matches no record and the door says it holds no such book -- a book it holds twice.
    console.log('\n--- F. CC33 B: a book the catalogue holds is not denied ---');
    {
      const OFFB = { ...ON, CC33_B_BOOK_HELD: 'off' };
      const M9 = 'اذكر لي بالنص ماذا قال ابن تيمية عن كرامات الأولياء في كتابه العقيدة الواسطية.';   // LIVE18 message 9, the owner's own words
      const ROW2 = 'اذكر لي بالنص ماذا قال ابن تيمية في كتابه العقيدة الواسطية عن كرامات الأولياء.';
      const ROW4 = 'أبي نص كلام النووي عن الإخلاص في كتابه رياض الصالحين.';
      const STAND = 'نص بديل للاختبار، وليس من الكتاب: هذه فقرة وضعها الاختبار مكان ما تعيده المكتبة.';
      const rowOf = (id) => CAT.find((x) => x[0] === id);
      // a stand-in passage stamped as one catalogue record's: the reply must name THAT record
      const passage = (id, n = 1) => ({ ...hit0('turath_print'), atom_id: id + ':0001:00' + n, subject_id: id, book_title: rowOf(id)[1], author: rowOf(id)[2],
        heading_path: ['باب بديل للاختبار'], volume: 1, page_start: 10 + n, page_end: 10 + n, page_citable: true, numbering: 'print', text: STAND, truncated: false });
      const serveOf = (...idsServed) => () => ({ payload: { ...FIX.atoms.turath_print.response, refused: false, refused_reason: null, hits: idsServed.map((id, i) => passage(id, i + 1)) } });
      const planB = (q, word) => { const d = LQ.detectQuoteRequest(q); return d ? LQ.planQuote(d, word ? { bookHeld: true } : undefined) : null; };
      const idsOf = (p) => (p ? p.books.map((b) => b.id) : null);
      const NO_BOOK_M9 = 'ليس عندي كتاب باسم «العقيدة الواسطية» لـابن تيمية عن كرامات الأولياء. إن كان للكتاب اسم آخر يعرف به فاذكره لي.';

      // ---- CC33-Ba: the cause with the row off, and the cure -----------------------------------------------------------------------
      {
        const off = await drive(M9, { env: OFFB, lib: serveOf('FC-002539') });
        ok('CC33-Ba  THE CAUSE (the row off): message 9 is told the shelf holds no such book -- the witness\'s sentence to the letter, and the library is never asked',
          quotePath(off) && off.outcome === 'no_book' && off.libCalls.length === 0 && off.text === NO_BOOK_M9, ascii(off.text));
        const on = await drive(M9, { env: ON, lib: serveOf('FC-002539') });
        const b = libBody(on);
        ok('CC33-Ba  THE CURE (the row not set): the topic is searched in the two records the catalogue holds -- ONE request, the reader\'s own topic, both ids',
          quotePath(on) && on.outcome === 'quoted' && on.libCalls.length === 1 && b.q === 'كرامات الأولياء'
          && same(b.filters && b.filters.book_ids, ['FC-002538', 'FC-002539']) && b.limit === 3, ascii({ outcome: on.outcome, b }));
        ok('CC33-Ba  ...and the passage shown is named by ITS OWN record (the second of the two), byte-exact',
          on.text === cardWithPage(passage('FC-002539')) + '\n\n' + quote(STAND) && !on.text.includes(rowOf('FC-002538')[1]), ascii(on.text.slice(0, 160)));
        ok('CC33-Ba  ...and the door\'s line says both: the author read from the catalogue, two printings joined',
          same(on.line, { outcome: 'quoted', authorRead: true, printings: 2 }), ascii(on.line));
        const p = planB(M9, true);
        ok('CC33-Ba  the plan: search, the two records, the topic the reader wrote, the author string spent (the name is the catalogue\'s, the rest is the topic)',
          !!p && p.outcome === 'search' && same(idsOf(p), ['FC-002538', 'FC-002539']) && p.topic === 'كرامات الأولياء' && p.titleText === 'العقيدة الواسطية'
          && p.authorText === '' && p.authorRead === true && p.printings === 2, ascii(p && { o: p.outcome, ids: idsOf(p), t: p.topic }));
      }
      // ---- CC33-Bb: row 4 and the siblings: the author, then the topic, then the book ----------------------------------------------
      {
        const SIB = [
          ['row 4 of the witness (al-Nawawi)', ROW4, ['FC-004649', 'FC-004650'], 'الإخلاص', 0],
          ['Ibn Rajab', 'أبي نص كلام ابن رجب عن النية في كتابه جامع العلوم والحكم.', ['FC-001812', 'FC-001813'], 'النية', 0],
          ['al-Shatibi', 'اذكر لي بالنص ماذا قال الشاطبي عن البدعة في كتابه الاعتصام.', ['FC-002584', 'FC-002585'], 'البدعة', 0],
          ['Ibn Hajar, a title two authors hold: the name picks the author', 'أبي نص كلام ابن حجر عن النية في كتابه فتح الباري.', ['FC-001824'], 'النية', 0],
          ['the catalogue names the author otherwise and the title names him', 'أبي نص كلام ابن قدامة عن المسح على الخفين في كتابه المغني.', ['FC-003727'], 'المسح على الخفين', 0],
          ['a name of three words, two of them common', 'أبي نص كلام محمد بن عبد الوهاب عن الشرك في كتابه التوحيد.', ['FC-002628'], 'الشرك', 0],
          ['the name with its honorifics', 'أبي نص كلام الإمام النووي رحمه الله عن فضل الذكر في كتابه الأذكار.', ['FC-004645', 'FC-004646', 'FC-004647'], 'فضل الذكر', 0],
        ];
        for (const [who, q, want, topic, printings] of SIB) {
          const before = planB(q, false); const after = planB(q, true);
          ok('CC33-Bb  ' + who + ': denied before (no_book), resolved after -- the held records, the topic the reader wrote',
            !!before && before.outcome === 'no_book' && !!after && after.outcome === 'search' && same(idsOf(after), want) && after.topic === topic
            && after.authorRead === true && after.printings === printings, ascii({ before: before && before.outcome, after: after && [after.outcome, idsOf(after), after.topic, after.printings] }));
        }
        const r = await drive(SIB[1][1], { env: ON, lib: serveOf('FC-001813') });
        ok('CC33-Bb  ...through the handler: one request with that topic and those ids, the passage named by its own record',
          quotePath(r) && r.outcome === 'quoted' && r.libCalls.length === 1 && libBody(r).q === 'النية' && same(libBody(r).filters.book_ids, ['FC-001812', 'FC-001813'])
          && r.text === cardWithPage(passage('FC-001813')) + '\n\n' + quote(STAND) && same(r.line, { outcome: 'quoted', authorRead: true, printings: 0 }), ascii(r.line));
        // a topic the detection wrote itself (after the title) is joined after what is left of the author string
        const both = planB('أبي نص كلام النووي عن الإخلاص في كتابه رياض الصالحين في باب النية.', true);
        ok('CC33-Bb  a topic the detection wrote after the title is kept: what is left of the author string, then that topic',
          !!both && both.outcome === 'search' && both.topic === 'الإخلاص النية' && same(idsOf(both), ['FC-004649', 'FC-004650']), ascii(both && [both.outcome, both.topic]));
        // an exact title: before, the door asked for the topic the reader had already written
        const gq = 'أبي نص كلام الغزالي عن التوبة في كتابه إحياء علوم الدين.';
        ok('CC33-Bb  an exact title: before, the reader was asked for the topic he had written (need_topic); after, it is searched',
          planB(gq, false).outcome === 'need_topic' && planB(gq, true).outcome === 'search' && planB(gq, true).topic === 'التوبة' && same(idsOf(planB(gq, true)), ['FC-004609']));
      }
      // ---- CC33-Bc: an author who does NOT hold the title is told as today; a head of common name words names no one ------------------
      {
        const notHis = 'أبي نص كلام ابن القيم عن التوبة في كتابه رياض الصالحين.';
        const off = await drive(notHis, { env: OFFB, lib: serveOf('FC-004650') });
        const on = await drive(notHis, { env: ON, lib: serveOf('FC-004650') });
        ok('CC33-Bc  an author who does not hold that title: told as before, to the letter, and the library is not asked',
          quotePath(on) && on.outcome === 'no_book' && on.libCalls.length === 0 && on.text === off.text && off.outcome === 'no_book'
          && on.text === 'ليس عندي كتاب باسم «رياض الصالحين» لـابن القيم عن التوبة. إن كان للكتاب اسم آخر يعرف به فاذكره لي.'
          && same(on.line, { outcome: 'no_book', authorRead: false, printings: 0 }), ascii(on.text));
        // «ابن» is a word of the record that holds «المغني» (its title names its author with it) and of a sixth of the catalogue's names: alone it names no one
        const generic = 'أبي نص كلام ابن عثيمين عن التوبة في كتابه المغني.';
        ok('CC33-Bc  a head of the words many names share names no one: the request is read as before',
          planB(generic, true).outcome === 'no_book' && planB(generic, true).authorRead === false
          && same({ ...planB(generic, true), authorRead: undefined, printings: undefined }, { ...planB(generic, false), authorRead: undefined, printings: undefined }));
        // ...and so where a record of the title DOES hold every word of the name the reader wrote: «الشيخ محمد» names no one (found by a deliberate fault
        // that survived: with the name read whole, the row above no longer reached the test of a rare word -- its name holds a word no record of the title holds)
        const common = 'أبي نص كلام الشيخ محمد عن الشرك في كتابه التوحيد.';
        const namesAll = [...new Set(CAT.map((row) => LQ.foldArabic(row[2])).filter(Boolean))].map((a) => LQ.authorKey(a));
        const shareOfLater = (w) => namesAll.filter((k) => k.includes(w)).length / namesAll.length;
        ok('CC33-Bc  a name of one word many names share, which a record of the title holds: it names no one, and the request is read as before (the row\'s own control: the record and the count)',
          LQ.authorKey(rowOf('FC-002628')[2]).includes('محمد') && LQ.resolveBook('التوحيد', '').books.some((x) => x.id === 'FC-002628') && shareOfLater('محمد') >= 0.01
          && !!planB(common, true) && planB(common, true).authorRead === false
          && same({ ...planB(common, true), authorRead: undefined, printings: undefined }, { ...planB(common, false), authorRead: undefined, printings: undefined }),
          ascii([planB(common, false) && planB(common, false).outcome, planB(common, true) && planB(common, true).outcome]));
        // a name WHOLE is a name though each of its words is one many names share (the catalogue's own record says whose it is)
        const strings = new Map(); for (const row of CAT) { const a = LQ.foldArabic(row[2]); if (a && !strings.has(a)) strings.set(a, LQ.authorKey(row[2])); }
        const al = (w) => (w.length > 3 && w.startsWith('ال') ? w.slice(2) : w); const bn = (w) => (w === 'ابن' ? 'بن' : w);
        const shareOf = (w) => [...strings.values()].filter((k) => k.some((x) => bn(x) === bn(w) || al(x) === al(w))).length / strings.size;
        const plain = rowOf('FC-000552');
        const plainQ = 'أبي نص كلام ' + plain[2] + ' عن الصبر في كتابه ' + plain[1] + '.';
        ok('CC33-Bc  a name whole is a name though every word of it is held by one in a hundred of the names or more (the row\'s own count: the control)',
          LQ.authorKey(plain[2]).length >= 2 && LQ.authorKey(plain[2]).every((w) => shareOf(w) >= 0.01)
          && planB(plainQ, true).outcome === 'search' && planB(plainQ, true).authorRead === true && planB(plainQ, true).topic === 'الصبر' && same(idsOf(planB(plainQ, true)), ['FC-000552'])
          && planB(plainQ, false).outcome !== 'search', ascii([LQ.authorKey(plain[2]).map(shareOf), planB(plainQ, true).outcome, planB(plainQ, false).outcome]));
        // the name ends at the first word that is no word of an author's name anywhere in the catalogue -- though the record's TITLE holds it
        const iraqi = planB('أبي نص كلام العراقي عن حمل الأسفار الطويلة في كتابه المغني.', true);
        ok('CC33-Bc  a word of the record\'s title that no author\'s name holds does not lengthen the name: the topic keeps every word the reader wrote',
          !!iraqi && iraqi.outcome === 'search' && same(idsOf(iraqi), ['FC-002005']) && iraqi.topic === 'حمل الأسفار الطويلة' && iraqi.authorRead === true
          && shareOf('عن') === 0 && rowOf('FC-002005')[1].includes('عن حمل الأسفار'), ascii(iraqi && [iraqi.outcome, idsOf(iraqi), iraqi.topic]));
        // a string that is the author's name whole, with no topic after it, is not read (nothing is left to be a topic)
        const whole = 'أبي نص كلام ابن تيمية في كتابه العقيدة الواسطية.';
        ok('CC33-Bc  a string that is the name alone is read as before (two printings, no topic: asked which)',
          planB(whole, true).outcome === 'ask_which' && planB(whole, true).authorRead === false && planB(whole, true).printings === 0);
        // THE NAME IS EVERY WORD OF IT (found by a deliberate fault that survived the first form of the rule, where the first record that held a head of
        // the name ended it). Two records of different authors begin with the asked words; the EARLIER one's author holds the first two words of the name
        // the reader wrote and not its third; the later one's author is that name whole. One record is searched and the topic is the reader's.
        const first = rowOf('FC-001915'); const second = rowOf('FC-001916');
        const longQ = 'أبي نص كلام ' + second[2] + ' عن الصبر في كتابه شرح حديث.';
        const nameWords = LQ.authorKey(second[2]); const long = planB(longQ, true);
        ok('CC33-Bc  two records begin with the asked words and the earlier one\'s author holds the first words of the name: the record whose author holds EVERY word is searched (the row\'s own control: the two records)',
          CAT.indexOf(first) >= 0 && CAT.indexOf(first) < CAT.indexOf(second) && nameWords.length === 3
          && nameWords.slice(0, 2).every((w) => LQ.authorKey(first[2]).includes(w)) && !LQ.authorKey(first[2]).includes(nameWords[2])
          && !!long && long.outcome === 'search' && same(idsOf(long), ['FC-001916']) && long.topic === 'الصبر' && long.authorRead === true && long.printings === 0,
          ascii(long && [long.outcome, idsOf(long), long.topic]));
        // A NAME THAT GOES ON AFTER THE WORDS A RECORD HOLDS IS NOT THAT RECORD'S (measured before the part's commit: 27,630 requests made of the
        // catalogue's own names and titles were read as another man's, the rest of the asked name searched as the topic). The asked author holds no
        // record of the title; his name begins with the first name of the author who does. The request is read as before, to the letter.
        const other = rowOf('FC-000004');
        const otherQ = 'أبي نص كلام سفيان بن عيينة عن الصبر في كتابه ' + other[1] + '.';
        const oa = await drive(otherQ, { env: OFFB, lib: serveOf('FC-000004') }); const oz = await drive(otherQ, { env: ON, lib: serveOf('FC-000004') });
        ok('CC33-Bc  an author who holds no record of the title, his name beginning with the first name of the one who does: read as before to the letter, the library not asked (the row\'s own control: the two names)',
          LQ.authorKey(other[2]).includes('سفيان') && !LQ.authorKey(other[2]).includes('عيينه') && shareOf('عيينه') > 0 && shareOf('سفيان') < 0.01
          && quotePath(oz) && oz.libCalls.length === 0 && oz.text === oa.text && oz.outcome === oa.outcome && oa.outcome === 'need_topic'
          && same(oz.line, { outcome: 'need_topic', authorRead: false, printings: 0 }) && planB(otherQ, true).authorRead === false,
          ascii([oa.outcome, oz.outcome, oz.line, LQ.authorKey(other[2])]));
        // the name ends at the first word NO author's name holds, marker or not: what is left is the topic the reader wrote
        const noMarker = planB('أبي نص كلام ابن رجب شرحا لحديث النية في كتابه جامع العلوم والحكم.', true);
        ok('CC33-Bc  the name ends at the first word no author\'s name holds, with no marker after it: the rest is the topic (the row\'s own control: that word)',
          shareOf('شرحا') === 0 && !!noMarker && noMarker.outcome === 'search' && same(idsOf(noMarker), ['FC-001812', 'FC-001813']) && noMarker.topic === 'شرحا لحديث النية'
          && noMarker.authorRead === true, ascii(noMarker && [noMarker.outcome, idsOf(noMarker), noMarker.topic]));
        // a marker ends the name though its first word is one a few author strings hold («من», of «من باب»: the catalogue writes «مجموعة من المؤلفين»)
        const fi = planB('أبي نص كلام النووي من باب الإخلاص في كتابه رياض الصالحين.', true);
        ok('CC33-Bc  a marker ends the name though a few author strings hold its first word (the row\'s own count): the topic is what stands after it',
          shareOf('من') > 0 && !!fi && fi.outcome === 'search' && same(idsOf(fi), ['FC-004649', 'FC-004650']) && fi.topic === 'الإخلاص' && fi.authorRead === true,
          ascii([shareOf('من'), fi && [fi.outcome, idsOf(fi), fi.topic]]));
      }
      // ---- CC33-Bd: one work in two printings is one work -- and what is still asked ---------------------------------------------------
      {
        const off = await drive(ROW2, { env: OFFB, lib: serveOf('FC-002538') });
        ok('CC33-Bd  THE CAUSE (the row off): two printings of one author, a topic -- the reader is asked which is meant, and the library is not asked',
          quotePath(off) && off.outcome === 'ask_which' && off.libCalls.length === 0
          && off.text === 'عندي أكثر من كتاب بهذا الاسم، فأيها تقصد؟\n\n' + ['FC-002538', 'FC-002539'].map((id) => '- «' + rowOf(id)[1] + '» لـ' + rowOf(id)[2]).join('\n'), ascii(off.text.slice(0, 80)));
        const on = await drive(ROW2, { env: ON, lib: serveOf('FC-002538') });
        ok('CC33-Bd  THE CURE: the topic is searched in both, the passage named by its own record, and the line counts two',
          quotePath(on) && on.outcome === 'quoted' && on.libCalls.length === 1 && libBody(on).q === 'كرامات الأولياء' && same(libBody(on).filters.book_ids, ['FC-002538', 'FC-002539'])
          && on.text === cardWithPage(passage('FC-002538')) + '\n\n' + quote(STAND) && same(on.line, { outcome: 'quoted', authorRead: false, printings: 2 }), ascii(on.line));
        // different authors: asked, as before
        for (const [what, q, n] of [
          ['a title thirteen records of different authors begin with, a topic', 'انقل لي من كتاب التوحيد ما جاء في الشرك', 13],
          ['two printings, NO topic', 'انقل لي من كتاب العقيدة الواسطية', 2],
          ['two printings, a request for a PAGE', 'اكتب لي نص صفحة 20 من كتاب العقيدة الواسطية', 2],
        ]) {
          const a = await drive(q, { env: OFFB, lib: serveOf('FC-002538') }); const z = await drive(q, { env: ON, lib: serveOf('FC-002538') });
          ok('CC33-Bd  still asked which: ' + what + ' -- the reply of before to the letter, no library request',
            quotePath(z) && z.outcome === 'ask_which' && z.libCalls.length === 0 && z.text === a.text && a.outcome === 'ask_which' && planB(q, true).books.length === n
            && same(z.line, { outcome: 'ask_which', authorRead: false, printings: 0 }), ascii([z.outcome, planB(q, true).books.length]));
        }
        // the records must BEGIN with the asked title (the catalogue's exact or head match): records that only hold its words are not joined
        const loose = LQ.planQuote({ kind: 'quote', shape: 'minKitab', explicitBook: true, candidates: [{ title: 'الصالحين رياض', titleText: 'الصالحين رياض', topic: 'الإخلاص', author: 'النووي', authorText: 'النووي', strong: true }] }, { bookHeld: true });
        ok('CC33-Bd  three records of one author that hold the asked words but do not BEGIN with the asked title are not joined (asked which)',
          !!loose && loose.outcome === 'ask_which' && loose.printings === 0 && same(idsOf(loose), ['FC-000778', 'FC-004649', 'FC-004650'])
          && new Set(loose.books.map((x) => x.author)).size === 1, ascii(loose && [loose.outcome, idsOf(loose)]));
      }
      // ---- CC33-Be: where printings are joined, a reply that names the book names the title the reader asked for ---------------------
      {
        const none = await drive(M9, { env: ON, lib: () => ({ payload: { hits: [], refused: false } }) });
        ok('CC33-Be  nothing found in the two printings: the sentence of before, naming the title the reader asked for (no one printing stands for both)',
          quotePath(none) && none.outcome === 'no_hit'
          && none.text === 'لم أجد في «العقيدة الواسطية» شيئا عن «كرامات الأولياء». جرب أن تذكر المسألة بلفظ آخر كما قد ترد في الكتاب.', ascii(none.text));
        const down = await drive(M9, { env: ON, lib: () => ({ status: 401, payload: {} }) });
        ok('CC33-Be  ...and so where the library cannot be reached', quotePath(down) && down.outcome === 'unavailable'
          && down.text === 'تعذر علي الآن أن أنقل لك من «العقيدة الواسطية». أعد السؤال بعد قليل.', ascii(down.text));
        // one record (no printing joined): the record's own title, as before
        const one = await drive('أبي نص كلام ابن حجر عن النية في كتابه فتح الباري.', { env: ON, lib: () => ({ payload: { hits: [], refused: false } }) });
        ok('CC33-Be  one record searched: the reply names the record\'s own title, as before',
          quotePath(one) && one.outcome === 'no_hit' && one.text.startsWith('لم أجد في «' + rowOf('FC-001824')[1] + '» شيئا عن «النية».'), ascii(one.text.slice(0, 60)));
      }
      // ---- CC33-Bf: the door takes the requests it took and no other; a removed book; a young or a teen reader ---------------------------
      {
        const notTaken = ['انقل لي كلام ابن القيم عن الصبر من كتابه عدة الصابرين.', 'وش قال ابن عثيمين بالنص عن سجود السهو في كتابه الشرح الممتع؟',
          'ماذا قال ابن كثير في تفسيره عن آية الكرسي؟', 'أبي نص من كتاب من كتب أهل العلم يتكلم عن مسألة سجود التلاوة بدون وضوء.'];
        ok('CC33-Bf  rows 3, 5, 6 and 7 of the witness: not taken, with the word and without it',
          notTaken.every((q) => planB(q, true) === null && planB(q, false) === null), ascii(notTaken.map((q) => [planB(q, false) && planB(q, false).outcome, planB(q, true) && planB(q, true).outcome])));
        // a request with no word for a book, its topic welded to the author: not taken before, not taken now (the author is read AFTER the test of what the door takes)
        const bare = 'ما نص كلام ابن تيمية عن كرامات الأولياء في العقيدة الواسطية';
        ok('CC33-Bf  a request that names no book in so many words and welds its topic to the author: taken by the detection, declined by the plan -- with the word and without it',
          LQ.detectQuoteRequest(bare) !== null && LQ.detectQuoteRequest(bare).explicitBook === false && planB(bare, false) === null && planB(bare, true) === null,
          ascii([LQ.detectQuoteRequest(bare) && LQ.detectQuoteRequest(bare).explicitBook, planB(bare, true) && planB(bare, true).outcome]));
        // a request for a PAGE whose title carries its author and more words: the plan of before (the author is never read from the catalogue for a page)
        const pageQ = 'اكتب لي نص صفحة 20 من كتاب المغني لابن قدامة عن المسح';
        ok('CC33-Bf  a request for a page: the plan of before, though the words after the author would read as a topic',
          !!planB(pageQ, false) && planB(pageQ, false).outcome === 'no_book' && planB(pageQ, true).outcome === 'no_book' && planB(pageQ, true).authorRead === false
          && LQ.detectQuoteRequest(pageQ).kind === 'page', ascii([planB(pageQ, false) && planB(pageQ, false).outcome, planB(pageQ, true) && planB(pageQ, true).outcome]));
        // the guard's own 38 fixtures: the plan with the caller's word is the plan without it, but for the two fields the word adds
        const strip = (p) => (p ? { outcome: p.outcome, ids: idsOf(p), topic: p.topic, titleText: p.titleText, authorText: p.authorText } : null);
        const moved = FIX.detector.filter((fx) => !same(strip(planB(fx.q, true)), strip(planB(fx.q, false))));
        ok('CC33-Bf  the ' + FIX.detector.length + ' fixtures of this guard: every plan is the plan of before', moved.length === 0, ascii(moved.map((fx) => fx.id)));
        ok('CC33-Bf  a plan made with no word from the caller carries no new key (the plan of 45916fb8)',
          FIX.detector.every((fx) => { const p = planB(fx.q, false); return !p || (!('authorRead' in p) && !('printings' in p)); }));
        // a removed book, asked the way message 9 asks: the answer of before (never the author read from the catalogue)
        const REM = JSON.parse(read('lib/data/removed-sources.json'));
        const remQ = 'أبي نص كلام ' + REM.persons[0].canonical + ' عن الصبر في كتابه ' + Object.values(REM.bookTitles)[0] + '.';
        const ra = await drive(remQ, { env: OFFB, lib: serveOf('FC-002538') }); const rz = await drive(remQ, { env: ON, lib: serveOf('FC-002538') });
        ok('CC33-Bf  a removed book asked author-then-topic-then-book: the reply of before to the letter, no library request',
          quotePath(rz) && rz.libCalls.length === 0 && rz.text === ra.text && rz.outcome === ra.outcome && rz.line.authorRead === false, ascii([ra.outcome, rz.outcome]));
        // a young or a teen reader never reaches the door: the same turn with the row off and not set
        for (const [band, age] of [['teen', 15], ['young', 9]]) {
          const a = await drive(M9, { env: OFFB, lib: serveOf('FC-002539'), band, age }); const z = await drive(M9, { env: ON, lib: serveOf('FC-002539'), band, age });
          ok('CC33-Bf  a ' + band + ' reader: the door is not taken and the library is not asked, the row off or not set (the same reply)',
            !z.crashed && z.outcome === null && z.libCalls.length === 0 && a.outcome === null && a.libCalls.length === 0 && z.text === a.text && z.modelCalls === a.modelCalls, ascii([a.outcome, z.outcome]));
        }
      }
      // ---- CC33-Bg: the line of the door; the switch; the seams -----------------------------------------------------------------------
      {
        const off = await drive(M9, { env: OFFB, lib: serveOf('FC-002539') });
        ok('CC33-Bg  the row off: the door\'s line is the line of before (the outcome alone)', same(off.line, { outcome: 'no_book' }), ascii(off.line));
        const curesSrc = read('lib/cures.js');
        ok('CC33-Bg  the switch is read in lib/cures.js alone (key BK, row CC33_B_BOOK_HELD, on where unset), and nowhere else in api/ or lib/',
          /BK: Object\.freeze\(\{ row: 'CC33_B_BOOK_HELD', on: true \}\)/.test(curesSrc) && !/CC33_B_BOOK_HELD/.test(askSrc) && !quoteSrc.includes('process.env')
          && (askSrc.match(/cureOn\('BK'\)/g) || []).length === 2);
        ok('CC33-Bg  the handler hands the door the word and prints the two fields under it; the plan is never told the band (the gate is the handler\'s)',
          askSrc.includes("...pageDeps, bookHeld: cureOn('BK') });")
          && askSrc.includes("console.log('[lib-quote]', { outcome: quoted.outcome, ...(cureOn('BK') ? { authorRead: quoted.authorRead === true, printings: Number.isInteger(quoted.printings) ? quoted.printings : 0 } : {}) });")
          && quoteSrc.includes('const plan = planQuote(ask, { bookHeld: deps.bookHeld === true });'));
        ok('CC33-Bg  the author is read AFTER the test of what the door takes, and never for a request for a page',
          quoteSrc.indexOf('if (!ask.explicitBook && (r.tier < 2 || !c.topic) && !removedBookRequest(c.title, c.author)) return null;') < quoteSrc.indexOf("if (bookHeld === true && ask.kind !== 'page') {")
          && quoteSrc.indexOf("if (bookHeld === true && ask.kind !== 'page') {") > 0
          && quoteSrc.includes("if (works.length > 1 && bookHeld === true && c.topic && oneWorkInPrintings(open, c.title)) {"));
        ok('CC33-Bg  no list of names or of words is written for it: the catalogue\'s author strings end the name (one number: a word fewer than one in a hundred hold)',
          quoteSrc.includes('const RARE_AUTHOR_WORD = 0.01;') && quoteSrc.includes('while (best < said.length && !markerAt(best) && authorWordShare(said[best].w) > 0) best += 1;')
          && quoteSrc.includes('if (!name.every((w) => authorMatches(entry, [w]))) return false;'));
        // A SEAM, AND SAID: after the name is read the candidate's author string is the name's own words (what a reply would echo as the author). Over the
        // catalogue of today NO request reads that string after a read -- the plans that echo an author string are no_book (which echoes the detection's own
        // candidate) and the removed book (no record of the catalogue is a removed book: 4 removed ids, none held) -- so a deliberate fault that leaves the
        // whole string there changes no plan (10,177 requests made of the catalogue's own names and titles: none differs). The line is held here, by its letter.
        ok('CC33-Bg  [a seam] the candidate the read returns holds the name\'s own words as its author string, and the rest as its topic',
          quoteSrc.includes("return { c: { ...c, author, authorText: span(src, said.slice(0, best)), topic: [topic, c.topic].filter(Boolean).join(' ') }, r: resolveBook(c.title, author) };"));
      }
    }

    // =====================================================================================
    console.log('\n--- E. mutants ---');
    async function mutant(name, edit, probe) {
      const changed = edit(quoteSrc);
      if (changed === quoteSrc || changed.indexOf(probe) === -1 || quoteSrc.indexOf(probe) !== -1) {
        ok('E  precondition: mutant ' + name + ' edits the source', false);
        return null;
      }
      const resolved = changed.replace(/(\bfrom\s*')(\.\.?\/[^']+)(')/g,
        (all, head, spec, tail) => head + pathToFileURL(path.resolve(path.join(REPO, 'lib'), spec)).href + tail);
      const file = path.join(temp, name + '.mjs');
      fs.writeFileSync(file, resolved, 'utf8');
      return import(pathToFileURL(file).href + '?v=' + name);
    }
    const detectPlan = (M, q) => M.planQuote(M.detectQuoteRequest(q));
    const M1 = await mutant('auto-gets-a-page', (s) => s.replace(
      "const printed = atom.page_citable === true && atom.numbering !== 'auto' && !catalogAuto && start !== null;",
      'const printed = start !== null; // mutant-auto-page'), 'mutant-auto-page');
    if (M1) ok('E1  MUTANT KILLED: an auto-numbered book printed with a page', /ص\d/.test(M1.quoteCard(hit0('auto'), true))
      && !/ص\d/.test(LQ.quoteCard(hit0('auto'), true)));
    const M2 = await mutant('modern-quoted-whole', (s) => s.replace(
      "  if (cls === 'modern') return modernParagraph(text, topic, atom.truncated === true);\n", '  // mutant-modern-whole\n'), 'mutant-modern-whole');
    if (M2) ok('E2  MUTANT KILLED: a modern book quoted whole instead of one paragraph',
      M2.quotedText(hit0('modern_print'), 'modern', 'صيام ثلاثة أيام').includes('\n'));
    const M3 = await mutant('blocked-ignored', (s) => s.replace(
      'const open = r.books.filter((b) => !b.blocked);', 'const open = r.books; // mutant-blocked'), 'mutant-blocked');
    if (M3) ok('E3  MUTANT KILLED: a blocked book planned for a search',
      detectPlan(M3, 'انقل لي من كتاب مجلة الأستاذ ما جاء في التعليم').outcome !== 'blocked');
    const M4 = await mutant('weak-shape-taken', (s) => s.replace(
      'if (!ask.explicitBook && (r.tier < 2 || !c.topic) && !removedBookRequest(c.title, c.author)) return null;',
      'if (false) return null; // mutant-weak'), 'mutant-weak');
    if (M4) ok('E4  MUTANT KILLED: an ordinary «نص كلام العلماء في …» question taken as a book request',
      detectPlan(M4, 'ما نص كلام العلماء في حكم الغناء؟') !== null);
    const M5 = await mutant('cut-unmarked', (s) => s.replace(
      'return atom.truncated === true ? text + CUT_MARK : text;', 'return text; // mutant-no-mark'), 'mutant-no-mark');
    if (M5) {
      const tr = FIX.atoms.turath_print.response.hits.find((h) => h.truncated === true);
      ok('E5  MUTANT KILLED: a cut atom presented as whole', !M5.quotedText(tr, 'turath', '').endsWith(' …'));
    }
    const M6 = await mutant('no-narrower-retry', (s) => s.replace(
      '    if (narrow && foldArabic(narrow) !== foldArabic(plan.topic)) {', '    if (false) { // mutant-no-retry'), 'mutant-no-retry');
    if (M6) {
      let n = 0;
      const fetchImpl = async (url) => jsonResponse(url, n++ === 0 ? { hits: [], refused: true } : FIX.atoms.fatwa_print.response);
      const ask = M6.detectQuoteRequest('انقل لي من كتاب مجموع الفتاوى ما جاء في صلاة الضحى');
      const out = await M6.answerQuoteRequest(ask, { runTool: TOOLS.runTool, createEvidenceTable: TOOLS.createEvidenceTable,
        libFlagValue: 'on', libToken: TOKEN, fetchImpl });
      ok('E6  MUTANT KILLED: without the narrower retry a refused common topic reads as too wide', out && out.outcome === 'too_broad');
    }
    {
      const mutated = gateExpr.replace("band === 'adult' && ", '');
      ok('E7  MUTANT KILLED: the gate without its band clause would quote to a teen',
        mutated !== gateExpr && decide(mutated)('on', 'teen', 'on', 'tk') === true);
    }
  } finally {
    globalThis.fetch = realFetch;
    for (const k of ENV_KEYS) { if (savedEnv[k] === undefined) delete process.env[k]; else process.env[k] = savedEnv[k]; }
    try { fs.rmSync(temp, { recursive: true, force: true }); } catch { /* temp only */ }
  }
  console.log('\n=== ' + (checks - failures) + '/' + checks + (failures ? '  FAIL' : '  PASS') + ' ===');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
