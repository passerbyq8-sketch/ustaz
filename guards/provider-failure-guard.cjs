// guards/provider-failure-guard.cjs -- ORDER A2 item 8 (EZIK-ORDER-BRAIN-A2-2026-11-11; the owner's decision of 11 November):
// A PROVIDER FAILURE IS TOLD HONESTLY.
//
// MEASURED on the preview capture of 11 November: for about forty seconds the model provider answered every call with HTTP
// 400; five turns lost every call they made and each reader was sent «لم أجد في مصادر عزك نصا يجيب عن هذه المسألة بعينها.» with
// the offer to search the web. What is proved here, on the branch's REAL handler with a provider stub (no network):
//   P  lib/provider-call.js alone: the one retry (429, 500, 529, a failed connection; never a 400, never another status,
//      never an aborted call), the provider's closed error word kept and never its message
//   H  the handler with a stub that answers 400, 429, or cannot connect: the reader gets the apology the code already
//      holds, neither the not-found sentence nor the offer; every failed call is logged as `call:status:type`; the answer
//      log carries the one closed flag; nothing religious is delivered; with the reading switch on and off
//   R  a call refused once and answered on the second try is the healthy turn
//   N  THE CREDIT IS SPENT (CREDIT-NOTICE, 2026-12-31, the owner's word): the reader is told so in one sentence, at once, on every road and in his
//      own language; no other refusal says it; a turn with text on the page is not touched
//   T  WITH A HEALTHY STUB THE TURN IS THE TURN OF BEFORE: every frame, the text, every call and every console line equal
//      what the handler of commit 06ee8909 (the commit before this cure) produced for the same questions, recorded in
//      fixtures/provider-healthy-turns.json by this file's own `--record` mode run on that commit's tree
//
// Usage: node guards/provider-failure-guard.cjs
//        node guards/provider-failure-guard.cjs --record <tree> <out.json>   (writes the fixture from another tree)
'use strict';
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const crypto = require('crypto');

const RECORD = process.argv[2] === '--record';
// (PROVIDER_FAILURE_GUARD_TREE: another tree's handler under this file's rows -- how the rows were shown red on the commit before the cure)
const REPO = RECORD ? path.resolve(process.argv[3]) : (process.env.PROVIDER_FAILURE_GUARD_TREE ? path.resolve(process.env.PROVIDER_FAILURE_GUARD_TREE) : path.join(__dirname, '..'));
const HERE = path.join(__dirname, '..');
const FIXTURE = path.join(HERE, 'fixtures', 'provider-healthy-turns.json');
const esm = (rel) => import(pathToFileURL(path.join(REPO, rel)).href);
let checks = 0;
let failures = 0;
const ascii = (value) => String(value).replace(/[^\x20-\x7e]/g, '~').slice(0, 500);
function ok(name, cond, detail) {
  checks += 1;
  if (cond) { console.log('  PASS  ' + name); return true; }
  failures += 1;
  console.log('  FAIL  ' + name + (detail === undefined ? '' : ' | ' + ascii(typeof detail === 'string' ? detail : JSON.stringify(detail))));
  return false;
}
const sha = (text) => crypto.createHash('sha256').update(String(text || '')).digest('hex').slice(0, 16);

(async () => {
  const EXPECTED = JSON.parse(fs.readFileSync(path.join(HERE, 'fixtures', 'request-plan-expected.json'), 'utf8'));
  const byId = Object.fromEntries(EXPECTED.items.map((item) => [item.id, item]));
  const ASKSRC = fs.readFileSync(path.join(REPO, 'api', 'ask.js'), 'utf8');
  let PC = null;
  try { PC = await esm('lib/provider-call.js'); } catch { PC = null; }

  // ------------------------------------------------------------------------------------------------ P
  const emptyInAsk = /const FREE_BRAIN_EMPTY = '([^']+)';/u.exec(ASKSRC);
  const LOST_TEXT = PC ? PC.PROVIDER_LOST_TEXT : (emptyInAsk ? emptyInAsk[1] : '');
  const LOST_FLAG = PC ? PC.PROVIDER_LOST_FLAG : 'provider_lost';
  if (!RECORD && !PC) ok('P0 lib/provider-call.js exists in this tree', false);
  if (!RECORD && PC) {
    console.log('\n=== P. THE CALL ITSELF (lib/provider-call.js) ===');
    const empty = emptyInAsk;
    ok('P1 the sentence for a lost turn is the apology api/ask.js already holds (FREE_BRAIN_EMPTY), letter for letter',
      !!empty && PC.PROVIDER_LOST_TEXT === empty[1], empty && [PC.PROVIDER_LOST_TEXT.length, empty[1].length]);
    ok('P2a the provider\'s error type is its closed word', PC.providerErrorType('{"type":"error","error":{"type":"invalid_request_error","message":"m"}}') === 'invalid_request_error');
    ok('P2b a type that is not a closed word is not kept (a sentence, capitals, a long string, no JSON)',
      PC.providerErrorType('{"error":{"type":"Your credit balance is too low"}}') === '' && PC.providerErrorType('{"error":{"type":"RATE"}}') === ''
      && PC.providerErrorType('{"error":{"type":"' + 'a'.repeat(60) + '"}}') === '' && PC.providerErrorType('not json') === '' && PC.providerErrorType('{"error":"x"}') === '');
    ok('P2c the provider\'s MESSAGE is never in what is kept',
      !JSON.stringify(PC.providerFailureOf(PC.providerError('plan_http_400', { status: 400, providerType: 'invalid_request_error' }))).includes('message'));
    ok('P3 an error that is not the provider\'s gives no failure record (a guard\'s own stub, a parse error)',
      PC.providerFailureOf(new Error('boom')) === null && PC.providerFailureOf(null) === null && PC.providerFailureOf(new SyntaxError('Unexpected token')) === null);
    ok('P4 the token of a failed call is call:status:type',
      PC.providerFailureToken('judge', { status: 529, type: 'overloaded_error' }) === 'judge:529:overloaded_error' && PC.providerFailureToken('writer', { status: 0, type: 'connection' }) === 'writer:0:connection');

    PC.__setProviderRetryPauseForTest(0);
    const realFetch = globalThis.fetch;
    const reply = (status, type) => ({ ok: status >= 200 && status < 300, status, headers: { get: () => null },
      text: async () => JSON.stringify({ type: 'error', error: { type, message: 'the reader wrote: SECRET-WORDS' } }), json: async () => ({ fine: true }) });
    const run = async (script, options = {}, init = {}) => {
      let n = 0;
      globalThis.fetch = async () => { const step = script[Math.min(n, script.length - 1)]; n += 1; if (step === 'throw') throw new TypeError('fetch failed'); return reply(step[0], step[1]); };
      let out = null; let thrown = null;
      try { out = await PC.providerFetch('https://provider.invalid/v1/messages', { method: 'POST', headers: {}, body: '{}', ...init }, options); } catch (e) { thrown = e; }
      globalThis.fetch = realFetch;
      return { n, out, thrown };
    };
    const r400 = await run([[400, 'invalid_request_error']]);
    ok('P5a a 400 is asked ONCE and comes back with its status and its closed error word', r400.n === 1 && r400.out.ok === false && r400.out.status === 400 && r400.out.providerType === 'invalid_request_error', r400.n);
    ok('P5b the caller can still read the body it read before', (await r400.out.text()).includes('invalid_request_error'));
    for (const [status, type] of [[429, 'rate_limit_error'], [500, 'api_error'], [529, 'overloaded_error']]) {
      const r = await run([[status, type]]);
      ok('P6 a ' + status + ' is asked twice, and still refused comes back as ' + status, r.n === 2 && r.out.status === status && r.out.providerType === type, r.n);
    }
    for (const status of [401, 403, 404, 413, 502, 503]) {
      const r = await run([[status, 'x_error']]);
      ok('P7 a ' + status + ' is asked once (only 429, 500 and 529 are tried again)', r.n === 1 && r.out.status === status, r.n);
    }
    const rNet = await run(['throw']);
    ok('P8a a call that cannot connect is asked twice, then rejects marked `connection`', rNet.n === 2 && !!rNet.thrown && same(PC.providerFailureOf(rNet.thrown), { status: 0, type: 'connection' }), rNet.n);
    const rHeal = await run([[429, 'rate_limit_error'], [200, '']]);
    ok('P8b refused once, answered on the second try: the answer', rHeal.n === 2 && rHeal.out.ok === true && rHeal.thrown === null, rHeal.n);
    const rHealNet = await run(['throw', [200, '']]);
    ok('P8c could not connect once, answered on the second try: the answer', rHealNet.n === 2 && rHealNet.out.ok === true, rHealNet.n);
    const rOff = await run([[529, 'overloaded_error']], { retry: false });
    ok('P9a where the caller forbids it (text of the turn already on the page) nothing is asked twice', rOff.n === 1 && rOff.out.status === 529, rOff.n);
    const aborted = new AbortController(); aborted.abort();
    const rAb = await run([[429, 'rate_limit_error']], {}, { signal: aborted.signal });
    ok('P9b an aborted call is not asked again', rAb.n === 1, rAb.n);
    const rAbNet = await run(['throw'], {}, { signal: aborted.signal });
    ok('P9c a call that threw because it was aborted is not asked again and is not marked a connection failure', rAbNet.n === 1 && PC.providerFailureOf(rAbNet.thrown) === null, rAbNet.n);
    ok('P10 the statuses tried again are exactly 429, 500, 529', same([...PC.PROVIDER_RETRY_STATUSES], [429, 500, 529]));
    // an error that carries a status of its own is somebody's report, not a connection that failed: passed on as it is, once
    let nOwn = 0;
    globalThis.fetch = async () => { nOwn += 1; throw Object.assign(new Error('upstream 529'), { status: 529 }); };
    let own = null;
    try { await PC.providerFetch('https://provider.invalid/v1/messages', { method: 'POST', headers: {}, body: '{}' }); } catch (e) { own = e; }
    globalThis.fetch = realFetch;
    ok('P11 a rejection that carries its own status is asked once, keeps that status and is not marked a connection failure',
      nOwn === 1 && !!own && own.status === 529 && own.providerType === undefined, [nOwn, own && own.status, own && own.providerType]);
    {
      // the page fills while the first try is in flight: the caller's function is asked when the second try is decided
      let page = '';
      let n = 0;
      globalThis.fetch = async () => { n += 1; page = 'a card'; return reply(429, 'rate_limit_error'); };
      const filled = await PC.providerFetch('https://provider.invalid/v1/messages', { method: 'POST', headers: {}, body: '{}' }, { retry: () => !page });
      const nFilled = n;
      n = 0;
      globalThis.fetch = async () => { n += 1; return reply(429, 'rate_limit_error'); };
      await PC.providerFetch('https://provider.invalid/v1/messages', { method: 'POST', headers: {}, body: '{}' }, { retry: () => true });
      globalThis.fetch = realFetch;
      ok('P9d [after the second helper] the caller may hand a function, asked when the second try is decided: a page that filled while the first try was in flight forbids the second; a page still empty allows it',
        nFilled === 1 && filled.status === 429 && n === 2, [nFilled, n]);
    }
    ok('P13 [after the second helper] a body that cannot be read: dropped mid-way it is a lost connection; arrived whole and not JSON it is the word body; an aborted read is neither, and an error that carries its own status keeps it',
      same(PC.providerFailureOf(PC.providerBodyLost(new TypeError('terminated'))), { status: 0, type: 'connection' })
      && same(PC.providerFailureOf(PC.providerBodyLost(new SyntaxError('Unexpected token <'))), { status: 0, type: 'body' })
      && PC.providerFailureOf(PC.providerBodyLost(new TypeError('terminated'), { aborted: true })) === null
      && PC.providerFailureOf(PC.providerBodyLost(new SyntaxError('Unexpected token <'), { aborted: true })) === null
      && same(PC.providerFailureOf(PC.providerBodyLost(Object.assign(new Error('x'), { status: 529 }))), { status: 529, type: '' }));
    ok('P12 what a module is handed instead of importing: the fetch, the error, the reader of the error',
      PC.PROVIDER_CALLS.fetch === PC.providerFetch && PC.PROVIDER_CALLS.error === PC.providerError && PC.PROVIDER_CALLS.failureOf === PC.providerFailureOf);
  }

  // ------------------------------------------------------------------------------------------------ the handler
  const RPMOD = await esm('lib/request-plan.js');
  const FS = await esm('lib/front-sorter.js');
  const BW = await esm('lib/before-writing-v2.js');
  const ASKMOD = await esm('api/ask.js');
  const FC = await esm('lib/fatwa-contract.js');
  const FSV = await esm('lib/fatwa-service.js'); // (CC30 F2: the rank service's address)
  const LEDGER_REDIS = await esm('lib/ledger/redis.js');
  const DAYCAP = await esm('lib/daycap.js');
  const FLAG = await esm('lib/ledger/flag.js');
  const LEGACY = await esm('lib/legacy-policy-flag.js');
  const CONSENT = await esm('lib/ai-consent.js');
  try { const ENCYC = await esm('lib/encyclopedia.js'); for (let i = 0; i < 40 && !ENCYC.encyclopediaReady(); i += 1) { try { await ENCYC.warmEncyclopedia(); } catch { /* cold for every turn */ } } } catch { /* no module */ }
  const handler = ASKMOD.default;
  const ENV_KEYS = ['BEFORE_WRITING_V2', 'FREE_BRAIN_V1', 'STREAM_V1', 'TAKHRIJ_V1', 'SHAMELA_BRAIN', 'SEARCH_API_TOKEN', 'LIB_QUOTE_V1', 'LIB_MUJAZ_V1', 'ENCYC_V1',
    'DEPTH_FREE_TRIAL', 'RFC_V05_MODE', 'RFC_V05_LEGACY_POLICY', 'LEDGER_RAG', 'VERCEL_ENV', 'VERCEL_URL', 'FOUNDER_SECRET', 'KV_REST_API_URL', 'KV_REST_API_TOKEN',
    'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'ANTHROPIC_API_KEY', 'BRAVE_API_KEY', 'LIVE_WORLD_V2', 'BW2_RETRIEVAL_MS', 'BW2_JUDGE_MS', 'BW_FAST_MODEL',
    'PROPHET_ASCRIPTION_BLOCK', 'BW2_CONTINUE', 'FRONT_SORTER_V1', 'REQUEST_PLAN_V1', 'REQUEST_PLAN_MODEL', 'MODEL_STANDARD', 'MODEL', 'CC30_E2_SECTIONS',
    'CC45_M_SCHOOLS', 'CC45_W_OPENING', 'CC45_W_AMOUNT', 'CC45_W_HADITH', 'CC45_W_BRIEF', 'CC45_N_NAMED', 'CC45_S_SENIOR', 'CC49_A_EACH', 'CC49_C_PASSAGE', 'CC50_A_OWN_ARTICLE', 'CC50_D_PARTS'];
  // ORDER CC45 (2026-12-27): the switches of that order's words to the writer. The turns recorded for this guard were recorded before them (row T-CC45).
  const CC45_WRITER_ROWS = ['CC45_M_SCHOOLS', 'CC45_W_OPENING', 'CC45_W_AMOUNT', 'CC45_W_HADITH', 'CC45_W_BRIEF', 'CC45_N_NAMED', 'CC45_S_SENIOR']; // (N: rule 21 on a turn that asks a named scholar's saying where no kept row is his; none of the recorded turns is one)
  const saved = {};
  for (const k of ENV_KEYS) saved[k] = process.env[k];
  const realFetch = globalThis.fetch;
  const capCounts = new Map();
  const installDayCapStore = () => {
    capCounts.clear();
    DAYCAP.__setRedisForTest({
      async mget(...keys) { return keys.map((k) => (capCounts.has(k) ? capCounts.get(k) : null)); },
      async sismember() { return 0; },
      pipeline() { const ops = []; return { incr(k) { ops.push(() => { const n = (Number(capCounts.get(k)) || 0) + 1; capCounts.set(k, n); return n; }); }, expire() { ops.push(() => 1); }, async exec() { return ops.map((f) => f()); } }; },
    });
  };
  const jsonResponse = (url, o, status = 200) => ({
    ok: status >= 200 && status < 300, status, url: String(url),
    headers: { get: (h) => (String(h).toLowerCase() === 'content-type' ? 'application/json' : null) },
    json: async () => o, text: async () => JSON.stringify(o),
  });
  const WRITER_TEXT = byId.B21.ideal.parts[0].name + '.'; // a short Arabic sentence with no citation (the fixture's own words)
  const ERR = { 400: 'invalid_request_error', 429: 'rate_limit_error', 500: 'api_error', 529: 'overloaded_error' };
  const KEY = 'guard-not-a-real-key';
  // CREDIT-NOTICE (2026-12-31): the provider's refusals that say the credit is spent, or that a spending limit is reached
  const SPENT = {
    spent: [400, 'invalid_request_error', 'Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits.'],
    spent_limit: [400, 'invalid_request_error', 'You have reached your specified API usage limits. You will regain access on 2027-01-01 at 00:00 UTC.'],
    spent_billing: [402, 'billing_error', 'x'],
  };
  // (ORDER BRAIN-B-R3 items 7 and 6, and item 7's correction of part D) the judge's instructions without the line each of those items added
  const JUDGE_SYSTEM_BEFORE = BW.BW2_JUDGE_SYSTEM.split('\n').filter((line) => !line.startsWith('Decide the case the reader asks') && !line.startsWith('When the reader asks a ruling, a candidate')
    // (CC24 C4) and without the line that asks the kept candidates' order: the stand-in judge of these turns gives none, so the writer's request is the recorded one byte for byte
    && !line.startsWith('Then put the candidates you kept in ORDER')).join('\n');
  function kindOf(b) {
    if (RPMOD.PHRASE_CALL_SYSTEM && b.system === RPMOD.PHRASE_CALL_SYSTEM) return 'phrase'; // (CC30 P2: the call of the phrases, beside an adult's reading)
    if (typeof b.system === 'string' && b.system.startsWith(RPMOD.REQUEST_PLAN_SYSTEM)) return 'reading'; // (CC17: the task rule stands after it on every turn)
    if ([FS.FRONT_SORTER_SYSTEM, FS.WITNESS_SYSTEM].filter(Boolean).includes(b.system)) return 'sorter'; // (CC21 F3: the witness of a doubt has instructions of its own)
    if (b.system === BW.BW2_JUDGE_SYSTEM) return 'judge';
    return b.stream ? 'stream' : b.tools ? 'round' : 'write';
  }
  if (!RECORD) {
    ok('R1 the experimental unit reader is absent from the application', !fs.existsSync(path.join(REPO, 'lib/unit-source-reader.js')));
  }
  let seq = 0;
  const twoHosts = []; // (CC31 A: how the rank and the near service were asked -- the method, whether the address held a query, the body's names)
  /**
   * One turn through the real handler. `provider(kind, nthOfKind)` says what the provider does for that call:
   *   'ok' | a status (400, 429, 500, 529) | 'throw' (the connection fails) | 'drop' (the reply's headers arrive, its body cannot
   *   be read) | 'stream_error' (a stream that writes its first sentence and ends on the provider's error event)
   * `streamStop(nth)` is the reason a healthy stream stops (default end_turn).
   */
  async function drive(messages, { provider = () => 'ok', plan = '', sorter = 'RELIGIOUS', env = {}, device = null, streamStop = () => 'end_turn', roundStop = () => 'end_turn', writerText = WRITER_TEXT, body = {}, headers = {}, providerFor = null } = {}) {
    for (const k of ENV_KEYS) delete process.env[k];
    process.env.ANTHROPIC_API_KEY = KEY;
    process.env.BRAVE_API_KEY = KEY;
    process.env.LEDGER_RAG = 'off';
    process.env.FREE_BRAIN_V1 = 'on';
    // (CC30 E2: the turns recorded for this guard are turns whose encyclopedia is the records' -- the index this guard opens before its first turn;
    // with the switch of E2 on an adult's turn reads the encyclopedia by its sections and its rows are other rows. They run with it off, the
    // configuration they were recorded in. A row may still set it.)
    process.env.CC30_E2_SECTIONS = 'off';
    // (ORDER CC45: the turns recorded for this guard are turns the owner's lines of that order were not written on -- an adult's written turn of one
    // question is told them now. They run with those switches off, the configuration they were recorded in; row T-CC45 sets them on and holds what moves.)
    for (const k of CC45_WRITER_ROWS) process.env[k] = 'off';
    process.env.CC49_A_EACH = 'off'; // (ORDER CC49 A: nor were the eleven searches of the senior scholars made on them, beside the general one; rows CC49-Aa to Ag, speed-bw2)
    process.env.CC49_C_PASSAGE = 'off'; // (ORDER CC49 C: and an encyclopedia row was handed to their writer without the passage the judge kept it on; rows CC49-Ca to Ce, speed-bw2)
    process.env.CC50_A_OWN_ARTICLE = 'off'; // (ORDER CC50 A: and what the search of the encyclopedia brought stood under the row it was made for, whatever article it was of; rows CC50-Aa to Af, speed-bw2)
    process.env.CC50_D_PARTS = 'off'; // (ORDER CC50 D: and a turn of two or three questions was recorded before the senior scholars' tag and line were given it; rows CC50-Da to Df, speed-bw2)
    Object.assign(process.env, env);
    LEDGER_REDIS.__setRedisForTest(null);
    FLAG.__resetFlagCacheForTest();
    LEGACY.__resetLegacyFlagCacheForTest();
    installDayCapStore();
    if (PC) PC.__setProviderRetryPauseForTest(0);
    const asked = {};   // kind -> how many times the provider was asked
    const calls = [];
    globalThis.fetch = async (url, init) => {
      const u = String(url);
      if (!/^https?:/.test(u)) return { ok: false, status: 404, url: u, headers: { get: () => 'text/html' }, text: async () => '', json: async () => ({}) };
      if (u.startsWith(FC.FATWA_BASE)) {
        const pathname = new URL(u).pathname;
        if (init && init.method === 'GET' && ['/api/v1/health', '/api/v1/scholars'].includes(pathname)) return jsonResponse(u, {}, 503);
        calls.push('fatwa ' + ((init && init.method) || 'GET') + ' ' + u.slice(FC.FATWA_BASE.length) + ' ' + sha(init && init.body));
        return jsonResponse(u, { ok: true, schemaVersion: FC.FATWA_SCHEMA, results: [], scholars: [], pagination: { total: 0 }, counts: { scholars: 0 } });
      }
      if (u.includes('api.anthropic.com')) {
        const b = JSON.parse(init.body);
        const kind = kindOf(b);
        asked[kind] = (asked[kind] || 0) + 1;
        // (ORDER BRAIN-B-R3 item 7) the judge's instructions gained a line; a judge call is hashed with the instructions as they
        // were without it (JUDGE_SYSTEM_BEFORE), so every other byte of the call is still held to the recorded turn
        calls.push('model ' + kind + ' ' + sha(kind === 'judge' ? JSON.stringify({ ...b, system: JUDGE_SYSTEM_BEFORE }) : init.body));
        const does = providerFor ? providerFor(init.headers['x-api-key']) : provider(kind, asked[kind]);
        if (does === 'throw') throw new TypeError('fetch failed');
        if (does === 'drop') {
          const terminated = async () => { throw new TypeError('terminated'); };
          if (b.stream) return { ok: true, status: 200, headers: { get: () => 'text/event-stream' }, text: terminated, body: { getReader: () => ({ read: terminated }), cancel: async () => {} } };
          return { ok: true, status: 200, url: u, headers: { get: () => 'application/json' }, text: terminated, json: terminated };
        }
        if (does === 'notjson') {
          // a 200 whose body arrives whole and is not JSON (a gateway's page); as a stream, one chunk that is no event
          const page = '<html>gateway</html>';
          if (b.stream) { let sent = false; return { ok: true, status: 200, headers: { get: () => 'text/event-stream' }, text: async () => page, body: { getReader: () => ({ read: async () => { if (sent) return { done: true, value: undefined }; sent = true; return { done: false, value: new TextEncoder().encode(page) }; } }), cancel: async () => {} } }; }
          return { ok: true, status: 200, url: u, headers: { get: () => 'text/html' }, text: async () => page, json: async () => JSON.parse(page) };
        }
        if (SPENT[does]) return jsonResponse(u, { type: 'error', error: { type: SPENT[does][1], message: SPENT[does][2] } }, SPENT[does][0]);
        if (does !== 'ok' && does !== 'stream_error') return jsonResponse(u, { type: 'error', error: { type: ERR[does] || 'api_error', message: 'the request said: ' + String(init.body).slice(0, 200) } }, does);
        if (kind === 'phrase') return jsonResponse(u, { content: [{ type: 'text', text: 'NONE' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } }); // (CC30 P2: it writes no phrase)
        if (kind === 'reading') return jsonResponse(u, { content: [{ type: 'text', text: plan || 'I cannot.' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } });
        if (kind === 'sorter') return jsonResponse(u, { content: [{ type: 'text', text: sorter }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } });
        if (b.stream) {
          let done = false;
          return { ok: true, status: 200, headers: { get: () => 'text/event-stream' }, text: async () => '',
            body: { getReader: () => ({ read: async () => {
              if (done) return { done: true, value: undefined };
              done = true;
              const frames = 'data: ' + JSON.stringify({ type: 'message_start', message: { usage: { input_tokens: 9 } } }) + '\n\n'
                + 'data: ' + JSON.stringify({ type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } }) + '\n\n'
                + 'data: ' + JSON.stringify({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: writerText } }) + '\n\n'
                + (does === 'stream_error'
                  ? 'data: ' + JSON.stringify({ type: 'error', error: { type: 'overloaded_error', message: 'the request said: ' + String(init.body).slice(0, 200) } }) + '\n\n'
                  : 'data: ' + JSON.stringify({ type: 'message_delta', delta: { stop_reason: streamStop(asked[kind]) }, usage: { output_tokens: 7 } }) + '\n\n'
                    + 'data: {"type":"message_stop"}\n\n');
              return { done: false, value: new TextEncoder().encode(frames) };
            } }), cancel: async () => {} } };
        }
        if (!b.tools) return jsonResponse(u, { content: [{ type: 'text', text: JSON.stringify({ d: Object.fromEntries(Array.from({ length: 40 }, (_, i) => [String(i + 1), 1])) }) }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } });
        return jsonResponse(u, { content: [{ type: 'text', text: WRITER_TEXT }], stop_reason: roundStop(asked[kind]), usage: { input_tokens: 1, output_tokens: 1 } });
      }
      if (u.startsWith(FSV.FATWA_RANK_BASE + '/') || u.startsWith(FSV.FATWA_NEAR_BASE + '/')) { let names = ''; try { names = Object.keys(JSON.parse(String((init && init.body) || ''))).join(); } catch { names = 'no body'; } twoHosts.push([(init && init.method) || 'GET', u.includes('?'), names]); }
      calls.push('other ' + ((init && init.method) || 'GET') + ' ' + u.split('?')[0] + ' ' + sha(u + '|' + ((init && init.body) || '')));
      if (u.includes('api.search.brave.com')) return jsonResponse(u, { web: { results: [] } });
      return { ok: false, status: 404, url: u, headers: { get: () => 'text/html' }, text: async () => '', json: async () => ({}) };
    };
    const res = {
      writes: [], ended: 0, statusCode: 0, headers: {}, headersSent: false,
      status(c) { this.statusCode = c; return this; },
      setHeader(k, v) { this.headers[String(k).toLowerCase()] = v; return this; },
      getHeader(k) { return this.headers[String(k).toLowerCase()]; },
      flushHeaders() { this.headersSent = true; },
      write(s) { this.headersSent = true; this.writes.push(String(s)); return true; },
      end() { this.ended += 1; this.headersSent = true; return this; },
      json(o) { this.jsonBody = o; this.ended += 1; return this; },
      once() { return this; }, on() { return this; }, removeListener() { return this; },
    };
    seq += 1;
    const req = {
      method: 'POST',
      headers: { 'x-murabbi-device': device || ('provider-failure-guard-' + String(seq).padStart(4, '0')), 'x-real-ip': '10.63.0.' + (device ? 1 : seq),
        [CONSENT.AI_CONSENT_HEADER]: CONSENT.AI_CONSENT_VERSION, ...headers },
      body: { messages, band: 'adult', age: 35, ...body },
    };
    const logs = [];
    const keep = { log: console.log, warn: console.warn, error: console.error, info: console.info };
    const capture = (level) => (...a) => { logs.push([level, ...a]); };
    console.log = capture('log'); console.warn = capture('warn'); console.error = capture('error'); console.info = capture('info');
    let crashed = '';
    try { await handler(req, res); } catch (e) { crashed = String(e && e.message || e); } finally { Object.assign(console, keep); }
    globalThis.fetch = realFetch;
    const frames = res.writes.join('').split('\n\n').map((block) => block.split('\n').find((l) => l.startsWith('data: '))).filter(Boolean)
      .map((line) => { try { return JSON.parse(line.slice(6)); } catch { return null; } }).filter(Boolean);
    let text = '';
    for (const f of frames) { if (f.type === 'content_block_delta' && f.delta) text += f.delta.text || ''; if (f.type === 'ezik_replace') text = String(f.text || ''); }
    // the answer log's record of this turn, as the handler's own wrapper built it (lib/answer-log.js withAnswerLog sets req.__answerLog)
    const logged = req.__answerLog && typeof req.__answerLog.record === 'function' ? req.__answerLog.record() : null;
    const flags = logged && Array.isArray(logged.flags) ? logged.flags : [];
    const providerLines = logs.filter((a) => a[1] === '[provider]').map((a) => a[2]);
    return { crashed, status: res.statusCode, frames, text, calls, asked, logs, flags, providerLines, offer: frames.some((f) => f.type === 'ezik_live_offer') };
  }
  const user = (q) => [{ role: 'user', content: q }];

  // ------------------------------------------------------------------------------------------------ T (and --record)
  // what of a turn is compared: every frame, the text, every call (who was asked what, by the body's hash), every console line.
  // Durations and instants are measured values: every number under a key that names a time is written as 0, and a run of
  // source-status frames is compared as a set (the order in which the sources report varies between two runs of one tree).
  const TIME_KEY = /(?:^ms$|Ms$|_ms$|^elapsed|At$|[dD]uration$|[lL]atency$|^ttf|^t$)/;
  const sourceStage = (f) => f && f.type === 'ezik_status' && BW.BW2_SOURCES.includes(f.stage);
  const asSets = (frames) => {
    const out = [];
    for (let i = 0; i < frames.length;) {
      if (!sourceStage(frames[i])) { out.push(frames[i]); i += 1; continue; }
      let j = i;
      while (j < frames.length && sourceStage(frames[j])) j += 1;
      out.push(...frames.slice(i, j).sort((a, b) => String(a.stage).localeCompare(String(b.stage))));
      i = j;
    }
    return out;
  };
  const plainText = (s) => {
    const t = String(s).trim();
    if ((t.startsWith('[') && t.endsWith(']')) || (t.startsWith('{') && t.endsWith('}'))) { try { return JSON.stringify(walk(JSON.parse(t))); } catch { /* a sentence */ } }
    return String(s).replace(/trace=[0-9a-f]+/g, 'trace=#').replace(/\b\d+(?:\.\d+)?ms\b/g, '#ms').replace(/(_ms:)\d+/g, '$1#');
  };
  const walk = (v) => {
    if (typeof v === 'string') return plainText(v);
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, (typeof x === 'number' && TIME_KEY.test(k)) ? 0 : walk(x)]));
    return v;
  };
  const plain = (v) => (v instanceof Error ? 'Error: ' + plainText(String(v.message)) : walk(v));
  const record = (turn) => ({ crashed: turn.crashed, status: turn.status, frames: asSets(walk(turn.frames)), text: turn.text, calls: [...turn.calls].sort(), logs: turn.logs.map((entry) => entry.map(plain)) });
  // the questions: three of the expected-plan fixture, each once as a religious turn and once as a worldly one, the switch off
  const HEALTHY = [['B21', 'RELIGIOUS'], ['B21', 'WORLDLY'], ['P9', 'RELIGIOUS'], ['P9', 'WORLDLY'], ['B1', 'RELIGIOUS'], ['M2', 'RELIGIOUS']];
  const healthyTurn = async ([id, sorter], more = {}) => {
    const item = byId[id];
    const messages = [...item.prev.flatMap((p) => [{ role: 'user', content: p }, { role: 'assistant', content: byId.B22.ideal.parts[0].name + '.' }]), { role: 'user', content: item.q }];
    return record(await drive(messages, { sorter, env: { REQUEST_PLAN_V1: 'off', ...more }, device: 'provider-failure-guard-healthy-' + id + '-' + sorter }));
  };
  if (RECORD) {
    const out = { note: 'The healthy-provider turns of the handler of the tree named by `tree`, the reading switch off; written by guards/provider-failure-guard.cjs --record. Durations are zeroed.', tree: path.basename(REPO), turns: {} };
    for (const pair of HEALTHY) out.turns[pair.join('/')] = await healthyTurn(pair);
    fs.writeFileSync(process.argv[4], JSON.stringify(out, null, 1) + '\n', 'utf8');
    console.log('recorded ' + Object.keys(out.turns).length + ' turns from ' + REPO + ' sha256=' + crypto.createHash('sha256').update(JSON.stringify(out.turns)).digest('hex'));
    for (const k of ENV_KEYS) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }
    process.exit(0);
  }

  console.log('\n=== T. WITH A HEALTHY PROVIDER THE TURN IS THE TURN OF BEFORE (commit 06ee8909, recorded) ===');
  {
    const fixture = JSON.parse(fs.readFileSync(FIXTURE, 'utf8'));
    // (ORDER BRAIN-B-R3 item 1) this stub answers every service but the fatwa store and the model with a 404: the library and the
    // lessons FAIL here. Since item 1 a failed source is not an empty one: the [bw2] log names it (fatwaFailed / libraryFailed /
    // lessonsFailed) and the turn's not-found line carries the server's one sentence that it could not be reached. Those two
    // additions are item 1's and are taken out before the comparison; everything else must still equal the recorded turn, and
    // row T1 holds that the additions are exactly these.
    const UNREACHED_RE = /\n\nوتعذّر الوصولُ الآن إلى [^\n]*?، فلم يُبحث فيها هذه المرة\./gu;
    // (CC24 C4) and the [bw2] line says whether the judge gave an order (`judgeOrdered`, a boolean; false on every one of these turns: row T3)
    // (CC24 C13) and how many completed questions of a plan not applied were searched (`understoodParts`, a count; 0 on these turns: row T3)
    // (CC25 L4) and the seat that ended a turn on the not-found line or the apology alone (`endSeat` on [bw2] and [free-brain/turn]: row T4)
    // (CC26 K) and what a general answer kept beside a struck sentence (`kept` on [free-brain/turn]; null on every one of these turns: row T5)
    // (CC26 H) and which rule of the opening held a unit and where the asked hadith was read (`heldOpeningRules`, `askedHadith` on [bw2]: row T6)
    // (CC27 B2) and how many pieces of the cut were none of the reading's questions, and the form the answer was asked in (`partsDropped`, `formAsked` on [bw2]: row T7)
    const ITEM1_KEYS = ['seniorsAsked', 'seniorsLate', 'seniorsFailed', 'seniorsMs', 'seniorsFound', 'seniorsShown', 'seniorsKept', /* (CC49 A: seven numbers of the senior scholars' searches, on a turn that made them) */ 'encycMoved', 'encycOwn', /* (CC50 A: two numbers of the encyclopedia's rows, on a turn that searched them) */ 'rowsLeftOut', 'parasUnsent', /* (CC47 B: two numbers of the brief setting, each on a turn that had one) */ 'sayersWritten', /* (CC47 N: the units given their man's name, a number on a turn that had one) */ 'marksLent', 'nobodysHeld', /* (CC48 M: two numbers, each on a turn that had one) */ 'schoolsUntold', 'schoolsGiven' /* CC50 U */, /* (CC48 X: a number on a turn that had one) */ 'seniorRows', 'seniorLine', 'seniorBoxDown', /* (CC45 S: three numbers of the senior scholars' rows, on an adult's written turn of one question) */ 'namedAsked', 'namedTwoMen', 'namedKept', 'namedAbsence', 'namedHeld', 'namedNoHandover', /* (CC45 N: six numbers of a turn that asks a named scholar's saying, on an adult's written turn of one question) */ 'versesDropped', /* (CC45 V: a count of the verse cards dropped at the end, on an adult's written turn of one question) */ 'cardsAtEnd', 'cardsNeverSupported', 'cardsOverCeiling', /* (CC43 K: three counts of the cards, on an adult's written turn) */ 'fatwaFailed', 'libraryFailed', 'lessonsFailed', 'judgeOrdered', 'understoodParts', 'endSeat', 'kept', 'heldOpeningRules', 'askedHadith', 'partsDropped', 'formAsked', 'blockWhy', 'tablesSent', 'tablesBoxed', 'phrasesGiven', 'phrasesDropped', 'phrasesAsked', 'phrasesLate', 'phraseCall', 'phraseCallMs', 'phraseInTokens', 'phraseOutTokens', 'phrasesLibAsked', 'phrasesLibLate', 'fatwaRankAsked', 'fatwaRankFellBack', 'fatwaRankClosed', 'fatwaRankMs', 'fatwaPooled', 'fatwaCut', 'libPoolAsked', 'libPoolFellBack', 'libPoolClosed', 'libPooled', 'libCut', 'phraseLibRanked', 'phraseLibCut', 'lessonsTextAsked', 'lessonsTextFellBack', 'lessonsUnderstood', 'lessonRowsRanked', 'lessonRowsKept', 'pagesAsked', 'pagesRead', 'pagesGiven', 'fatwaNearAsked', 'fatwaNearFellBack', 'fatwaNearClosed', 'fatwaNearMs', 'tafsirAsked', 'takhrijAsked', 'takhrijCut', 'shelvesBy', 'encycIndex', 'emptyParts', 'partsShared', 'headsCleaned', 'partSeats', 'partsUnseen', 'pagesKept', 'pagesWhy', 'fatwaNearWhy', 'libPoolWhy']; // (pagesKept, pagesWhy, fatwaNearWhy, libPoolWhy: CC42 L, four measuring keys of the [bw2] line -- a count and three closed words; telemetry-text rows Q1 to Q4 hold them) (headsCleaned: CC33 O3, the heads the release cleaned -- row T-O3; partSeats, partsUnseen: CC34 C4, the seats of each part and the count of the parts unseen, on a turn of two parts or more -- row T-C4)
    void 0; // (emptyParts, partsShared: CC32 P3, two counts of the parts; phraseCall..phrasesLibLate: CC30 P3/L2, the call of the phrases -- a closed word, its time, its spend -- and the phrases asked of the library; blockWhy: CC27 C, the closed word of the stored fatwa's block; tablesSent, tablesBoxed: CC27 B1, two counts; phrases*: CC28 P5, four counts of the phrases the reading filed the turn under)
    // (CC25 L1, L4) two lines these turns add: the one that says why, after the judge ([bw2/why]), and the word of an exit below the tool loop's turn line
    // ([free-brain/end]). Both are taken out before the comparison and row T4 holds what they say.
    const CC25_LINES = ['[bw2/why]', '[free-brain/end]'];
    // (CC33 W5) one line more on a turn where the server's line of absence was weighed ([absence]: a turn the gather road handed on, or a turn of
    // parts it answered itself), and two counts more on [free-brain/redactions] -- what the older road's two holds removed. The line is taken out and
    // the two counts are set aside before the comparison; row T-W5 holds what they say on these turns.
    const CC33_LINES = ['[absence]'];
    const CC33_REDACTION_KEYS = ['removedRulings', 'removedStatements', 'headsCleaned']; // (headsCleaned: CC33 O3, the heads the older road's reply had cleaned after a removal -- row T-O3)
    const lessRemoved = (entry) => { if (entry[1] !== '[free-brain/redactions]' || typeof entry[2] !== 'string') return entry; try { const o = JSON.parse(entry[2]); for (const k of CC33_REDACTION_KEYS) delete o[k]; return [entry[0], entry[1], JSON.stringify(o), ...entry.slice(3)]; } catch { return entry; } };
    // (CC30 F2) and the store asked any word, best first: the rank service's one request (this stub answers it 404, as a host with no deployment
    // does), after which the turn asks today's request -- the same calls as before, row T-F2 -- and its four counts on [bw2]
    // (CC31 A: by POST, the address the route alone -- row T-A1)
    const RANK_CALL = 'other POST ' + FSV.FATWA_RANK_BASE + '/';
    // (CC30 M) and the store asked by meaning, beside the words: the near service's one request (this stub answers it 404, as a host with no deployment
    // does), which brings nothing and closes the service for five minutes -- the same calls as before, row T-M -- and its four counts on [bw2]
    const NEAR_CALL = 'other POST ' + FSV.FATWA_NEAR_BASE + '/';
    const lessItem1 = (turn) => ({ ...turn,
      calls: turn.calls.filter((c) => !String(c).startsWith(RANK_CALL) && !String(c).startsWith(NEAR_CALL)),
      text: String(turn.text).replace(UNREACHED_RE, ''),
      // (a delta that is the sentence alone goes; a replace frame or a delta that carries it keeps the rest of its text)
      frames: turn.frames.filter((f) => !(f && f.type === 'content_block_delta' && f.delta && String(f.delta.text || '') !== '' && String(f.delta.text || '').replace(UNREACHED_RE, '') === ''))
        .map((f) => (f && f.type === 'ezik_replace' ? { ...f, text: String(f.text || '').replace(UNREACHED_RE, '') }
          : (f && f.type === 'content_block_delta' && f.delta ? { ...f, delta: { ...f.delta, text: String(f.delta.text || '').replace(UNREACHED_RE, '') } } : f))),
      // (CC21 F3: the turn's one `[turn]` line is written on every turn that heard a reading or a witness, with the reading switch off too; row T2 holds its words)
      logs: turn.logs.filter((entry) => entry[1] !== '[turn]' && !CC25_LINES.includes(entry[1]) && !CC33_LINES.includes(entry[1])).map(lessRemoved).map((entry) => entry.map((v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter(([k]) => !ITEM1_KEYS.includes(k))) : v))) });
    const added = []; const turnLines = []; const orderFlags = []; const whySaid = []; const endSaid = []; const endSeats = []; const keptSaid = []; const openingSaid = []; const formSaid = [];
    const rankSaid = []; // (CC30 F2)
    const poolSaid = []; // (CC30 F3)
    const libSaid = []; // (CC30 L1)
    const phraseLibSaid = []; // (CC30 L2)
    const lessonsSaid = []; // (CC30 S1)
    const lessonRowsSaid = []; // (CC30 S2)
    const pagesSaid = []; // (CC30 L4)
    const nearSaid = []; // (CC30 M)
    // (CC31 T) and the titles a source's event named: an adult's turn names none (lib/before-writing-v2.js statusTitlesNamed). The recorded turns
    // named them, so the recorded titles are set aside before the comparison and row T-T1 holds what the turns of now say and that the
    // recorded frames come back to the letter with the switch off.
    const titlesAside = (frames) => frames.map((f) => (f && f.type === 'ezik_status' && Array.isArray(f.titles) ? { ...f, titles: [] } : f));
    const titlesNamed = (frames) => frames.filter((f) => f && f.type === 'ezik_status' && Array.isArray(f.titles) && f.titles.length > 0).length;
    const titleSaid = [];
    const shelvesSaid = []; // (CC30 L3)
    const encycSaid = []; // (CC30 E1)
    const partsSaid = []; // (CC32 P3)
    const absenceSaid = []; const removedSaid = []; // (CC33 W5)
    const headsSaid = []; const seatsSaid = []; // (CC33 O3)
    FSV.__fatwaTest.openRank(); // (CC30 F2: whatever turn above found the rank service gone, these turns start as a fresh instance does)
    for (const pair of HEALTHY) {
      const name = pair.join('/');
      const now = await healthyTurn(pair);
      const then = fixture.turns[name];
      const less = lessItem1(now);
      turnLines.push([name, ...now.logs.filter((entry) => entry[1] === '[turn]').map((entry) => entry[2])]);
      orderFlags.push(...now.logs.filter((entry) => entry[1] === '[bw2]').map((entry) => entry[2] && entry[2].judgeOrdered === false && entry[2].understoodParts === 0 ? false : 'moved'));
      if (less.text !== now.text) added.push(name);
      whySaid.push([name, now.logs.filter((entry) => entry[1] === '[bw2]').length, ...now.logs.filter((entry) => entry[1] === '[bw2/why]').map((entry) => entry[2])]);
      endSaid.push(...now.logs.filter((entry) => entry[1] === '[free-brain/end]').map((entry) => name + ' ' + JSON.stringify(entry[2])));
      endSeats.push(...now.logs.filter((entry) => ['[bw2]', '[free-brain/turn]'].includes(entry[1])).map((entry) => (entry[2] && 'endSeat' in entry[2] ? entry[2].endSeat : 'absent')));
      keptSaid.push(...now.logs.filter((entry) => entry[1] === '[free-brain/turn]').map((entry) => (entry[2] && 'kept' in entry[2] ? entry[2].kept : 'absent')));
      openingSaid.push(...now.logs.filter((entry) => entry[1] === '[bw2]').map((entry) => [name, entry[2] && 'heldOpeningRules' in entry[2] ? entry[2].heldOpeningRules : 'absent', entry[2] && 'askedHadith' in entry[2] ? entry[2].askedHadith : 'absent']));
      poolSaid.push(...now.logs.filter((entry) => entry[1] === '[bw2]').map((entry) => [entry[2].fatwaPooled, entry[2].fatwaCut])); // (CC30 F3)
      libSaid.push(...now.logs.filter((entry) => entry[1] === '[bw2]').map((entry) => [entry[2].libPoolAsked, entry[2].libPoolFellBack, entry[2].libPooled, entry[2].libCut])); // (CC30 L1)
      phraseLibSaid.push(...now.logs.filter((entry) => entry[1] === '[bw2]').map((entry) => [entry[2].phraseLibRanked, entry[2].phraseLibCut])); // (CC30 L2)
      lessonsSaid.push(...now.logs.filter((entry) => entry[1] === '[bw2]').map((entry) => [entry[2].lessonsTextAsked, entry[2].lessonsTextFellBack, entry[2].lessonsUnderstood])); // (CC30 S1)
      lessonRowsSaid.push(...now.logs.filter((entry) => entry[1] === '[bw2]').map((entry) => [entry[2].lessonRowsRanked, entry[2].lessonRowsKept])); // (CC30 S2)
      pagesSaid.push(...now.logs.filter((entry) => entry[1] === '[bw2]').map((entry) => [entry[2].pagesAsked, entry[2].pagesRead, entry[2].pagesGiven])); // (CC30 L4)
      nearSaid.push([name, now.calls.filter((c) => String(c).startsWith(NEAR_CALL)).length, ...now.logs.filter((entry) => entry[1] === '[bw2]').map((entry) => [entry[2].fatwaNearAsked, entry[2].fatwaNearFellBack, entry[2].fatwaNearClosed, entry[2].fatwaNearMs])]); // (CC30 M)
      shelvesSaid.push(...now.logs.filter((entry) => entry[1] === '[bw2]').map((entry) => [entry[2].tafsirAsked, entry[2].takhrijAsked, entry[2].takhrijCut, entry[2].shelvesBy])); // (CC30 L3)
      encycSaid.push(...now.logs.filter((entry) => entry[1] === '[bw2]').map((entry) => entry[2].encycIndex)); // (CC30 E1)
      partsSaid.push(...now.logs.filter((entry) => entry[1] === '[bw2]').map((entry) => [entry[2].emptyParts, entry[2].partsShared])); // (CC32 P3)
      absenceSaid.push([name, ...now.logs.filter((entry) => entry[1] === '[absence]').map((entry) => entry[2])]); // (CC33 W5)
      removedSaid.push(...now.logs.filter((entry) => entry[1] === '[free-brain/redactions]').map((entry) => { try { const o = JSON.parse(entry[2]); return [name, o.removedRulings, o.removedStatements, Object.keys(o).join(',')]; } catch { return [name, 'unread']; } })); // (CC33 W5)
      seatsSaid.push(...now.logs.filter((entry) => entry[1] === '[bw2]').map((entry) => [name, entry[2] && entry[2].partSeats, entry[2] && entry[2].partsUnseen])); // (CC34 C4)
      headsSaid.push(...now.logs.filter((entry) => entry[1] === '[bw2]' || entry[1] === '[free-brain/redactions]').map((entry) => { if (entry[1] === '[bw2]') return [name, 'bw2', entry[2] && entry[2].headsCleaned, '']; try { const o = JSON.parse(entry[2]); return [name, 'redactions', o.headsCleaned, Object.keys(o).pop()]; } catch { return [name, 'unread', null, '']; } })); // (CC33 O3)
      rankSaid.push([name, now.calls.filter((c) => String(c).startsWith(RANK_CALL)).length, ...now.logs.filter((entry) => entry[1] === '[bw2]').map((entry) => [entry[2].fatwaRankAsked, entry[2].fatwaRankFellBack, entry[2].fatwaRankClosed])]);
      formSaid.push(...now.logs.filter((entry) => entry[1] === '[bw2]').map((entry) => [name, entry[2] && 'partsDropped' in entry[2] ? entry[2].partsDropped : 'absent', entry[2] && 'formAsked' in entry[2] ? entry[2].formAsked : 'absent']));
      if (then) titleSaid.push([name, titlesNamed(now.frames), titlesNamed(then.frames)]); // (CC31 T)
      const diff = !then ? ['no recorded turn'] : ['crashed', 'status', 'frames', 'text', 'calls', 'logs'].filter((k) => JSON.stringify(less[k]) !== JSON.stringify(k === 'frames' ? titlesAside(then[k]) : then[k]));
      const logDiff = then && diff.includes('logs') ? less.logs.map((entry, i) => [i, entry, then.logs[i]]).filter(([, a, b]) => JSON.stringify(a) !== JSON.stringify(b))
        .map(([i, a, b]) => i + ':' + String(a && a[0]) + ':' + String(a && a[1]).slice(0, 30) + ':' + JSON.stringify(a && a[2] && typeof a[2] === 'object' ? a[2] : '').replace(/[^ -~]/g, '~').slice(0, 120) + ':' + (a || []).map((v, k) => (v && typeof v === 'object' ? Object.keys(v).filter((key) => JSON.stringify(v[key]) !== JSON.stringify(b && b[k] && b[k][key])).join('+') : (JSON.stringify(v) === JSON.stringify(b && b[k]) ? '' : 'v' + k))).filter(Boolean).join('/')) : [];
      ok('T ' + name + ': frames, text, calls and console lines equal the recorded turn (item 1\'s sentence and log fields aside)', diff.length === 0 && now.crashed === '', diff.join(',') + (logDiff.length ? ' ' + logDiff.join(' ; ') : ''));
    }
    // (CC30 F2) the first turn that asks the store asks the rank service -- once for each ranked search it starts before the first refusal comes --
    // is refused, and asks today's request; for five minutes after it every turn asks today's way at once -- and each turn says so on its [bw2]
    // line (every ranked search fell back or was asked today's way at once)
    const firstRank = rankSaid.findIndex((r) => r[1] > 0);
    // (CC30 E1) every [bw2] line says how the process opened the encyclopedia's index
    {
      // (CC31 T) the first recorded turn that named titles, driven with the switch off: its frames are the recorded frames to the letter
      const named = titleSaid.find((row) => row[2] > 0);
      const offTurn = named ? lessItem1(await healthyTurn(named[0].split('/'), { CC31_T_STATUS_TITLES: 'off' })) : null;
      ok('T-T1 [CC31 T] on an adult\'s turn a source\'s event names no title: in every one of these turns no status frame names a title, where the recorded turns named titles in some; nothing else of the frames moved (the rows above); and with the switch off the frames of such a turn are the recorded frames to the letter',
        titleSaid.length === HEALTHY.length && titleSaid.every((row) => row[1] === 0) && !!named && !!offTurn && JSON.stringify(offTurn.frames) === JSON.stringify(fixture.turns[named[0]].frames) && titlesNamed(offTurn.frames) === named[2],
        JSON.stringify(titleSaid).slice(0, 300) + ' off ' + (offTurn ? titlesNamed(offTurn.frames) : 'none'));
    }
    ok('T-E1 [CC30 E1] every [bw2] line of the handler says how this process opened the encyclopedia\'s index, in one of the closed words (none, prebuilt, built; CC30 E2: sections; CC31 I: the seven words of a caller answered apart)',
      encycSaid.length >= 1 && encycSaid.every((word) => ['none', 'prebuilt', 'built', 'sections', 'apart_sections', 'apart_prebuilt', 'apart_built', 'steps_unstarted', 'steps_died', 'steps_unanswered', 'here_held'].includes(word)), JSON.stringify(encycSaid));
    // (CC32 P3) the [bw2] line of an adult's turn that reached the writer holds the two counts of the parts together
    ok('T-P3 [CC32 P3] every [bw2] line of these turns holds the two counts of the parts together -- the parts with no row of their own search, and the parts that rest on a row another part\'s search brought first -- each a count; no part of these turns rests on such a row (0)',
      partsSaid.length >= 1 && partsSaid.every(([empty, shared]) => Number.isInteger(empty) && empty >= 0 && shared === 0), JSON.stringify(partsSaid));
    // (CC33 W5) the record of what the older road's holds removed, and the line of the seat that weighs the server's line of absence
    ok('T-W5 [CC33 W5] every [free-brain/redactions] line of these turns holds the two counts of what the older road\'s holds removed, each a count, standing after `destructive` and before `carried` (none was removed on these turns: 0 and 0); the turn the gather road handed on with a word that is no finding about the sources (B1/RELIGIOUS: none_released) writes ONE [absence] line -- seat handed, that word, not asked, why not_a_finding, no line -- and no other of these turns writes one',
      removedSaid.length >= 1 && removedSaid.every(([, rulings, statements, keys]) => rulings === 0 && statements === 0 && String(keys).startsWith('destructive,removedRulings,removedStatements,carried'))
      && absenceSaid.length === HEALTHY.length && absenceSaid.every(([name, ...lines]) => (name === 'B1/RELIGIOUS'
        ? lines.length === 1 && lines[0].seat === 'handed' && lines[0].first === 'none_released' && lines[0].asked === false && lines[0].why === 'not_a_finding' && lines[0].line === 'none' && lines[0].lines === 0 && lines[0].words === '' && lines[0].state === ''
        : lines.length === 0)), JSON.stringify([absenceSaid.map(([name, ...lines]) => [name, lines.length, lines[0] && lines[0].first, lines[0] && lines[0].why]), removedSaid.map((r) => r.slice(0, 3))]));
    // (CC33 O3) the count of the heads cleaned, on the gather road's line and on the older road's line of its removals
    ok('T-O3 [CC33 O3] every [bw2] line of these turns holds the count of the heads its release cleaned, and every [free-brain/redactions] line the count of the heads the older road\'s reply had cleaned after a removal, standing last on the line -- each a count, and on these recorded turns none (no unit was held above a head, and the older road removed nothing): 0',
      headsSaid.some((r) => r[1] === 'bw2') && headsSaid.some((r) => r[1] === 'redactions') && headsSaid.every((r) => r[2] === 0 && (r[1] === 'bw2' || (r[1] === 'redactions' && r[3] === 'headsCleaned'))), JSON.stringify(headsSaid));
    // (CC34 C4) the seats of each part and the count of the parts unseen, on the [bw2] line of a turn of two parts or more and on no other
    ok('T-C4 [CC34 C4] a [bw2] line of these turns holds the seats of the parts only where the turn has two parts or more that gave the cut its sides: digits joined by a plus sign, one number a part, and beside it the count of the parts unseen -- a number, and on these recorded turns none; every other [bw2] line holds neither name',
      seatsSaid.length >= 1 && seatsSaid.some((r) => typeof r[1] === 'string') && seatsSaid.every((r) => (r[1] === undefined && r[2] === undefined) || (/^\d+(?:\+\d+)+$/u.test(String(r[1])) && r[2] === 0)), JSON.stringify(seatsSaid));
    // (CC31 A) the rank service and the near service are asked by POST and their address is the route alone
    ok('T-A1 [CC31 A] every request of the handler to the rank service and to the near service is a POST whose address holds no query and whose body is a JSON object that opens with q and holds none but the names q, also, limit, scholar',
      twoHosts.length >= 2 && twoHosts.every((x) => x[0] === 'POST' && x[1] === false && x[2].split(',')[0] === 'q' && x[2].split(',').every((k) => ['q', 'also', 'limit', 'scholar'].includes(k))), JSON.stringify(twoHosts.slice(0, 8)));
    // (CC31 I) this guard opens the records' index on the serving thread before its first turn, and its turns ask for the records alone (E2 off):
    // the gather is told apart, finds the index it asks for already held by this thread, starts no worker and says so
    ok('T-I1 [CC31 I] a process whose serving thread already holds the records index starts no worker for a gather that asks for the records alone: every [bw2] line of these turns says here_held',
      encycSaid.length >= 1 && encycSaid.every((word) => word === 'here_held'), JSON.stringify(encycSaid));
    // (CC30 L3) every [bw2] line says which shelves the question was asked of and who decided
    ok('T-L3 [CC30 L3] every [bw2] line of the handler says whether the tafsir books were asked, whether the ladder\'s books were asked for the question before writing, how many of the ladder\'s passages the cap left out, and who decided -- two booleans, a count, and one of three closed words',
      shelvesSaid.length >= 1 && shelvesSaid.every(([tafsir, takhrij, cut, by]) => typeof tafsir === 'boolean' && typeof takhrij === 'boolean' && Number.isInteger(cut) && cut >= 0 && ['off', 'reading', 'classifier'].includes(by)), JSON.stringify(shelvesSaid));
    // (CC30 M) every [bw2] line says the searches by meaning asked, those that brought nothing, those not asked, and the longest
    const firstNear = nearSaid.findIndex((r) => r[1] > 0); const nearLines = nearSaid.flatMap((r) => r.slice(2));
    ok('T-M [CC30 M] where the near service has no deployment the turn is the turn of before: it is asked only in the first turn that gathers fatwas, each search by meaning of that turn refused once and bringing nothing, and no turn asks it again inside five minutes -- a later gather counts itself as one that asked nothing of it; every [bw2] line holds the four counts (asked, brought nothing, not asked, the longest in milliseconds), the second never above the first; and nothing else of the turn moves (rows T above)',
      firstNear >= 0 && nearSaid.every((r, i) => i === firstNear || r[1] === 0) && nearSaid[firstNear].length === 3 && nearSaid[firstNear][2][0] === nearSaid[firstNear][1] && nearSaid[firstNear][2][1] === nearSaid[firstNear][1]
      && nearLines.length >= 2 && nearLines.every((four) => four.length === 4 && four.every((n) => Number.isInteger(n) && n >= 0) && four[1] <= four[0])
      && nearSaid.filter((r, i) => i !== firstNear && r.length === 3).length >= 1 && nearSaid.filter((r, i) => i !== firstNear && r.length === 3).every((r) => r[2][0] === 0 && r[2][2] >= 1),
      JSON.stringify(nearSaid));
    // (CC30 L4) every [bw2] line says the pages asked, the kept passages whose page came back and those given
    ok('T-L4 [CC30 L4] every [bw2] line of the handler says the library passages whose page was asked, the kept ones whose page came back, and those the writer was given with the page before them: three counts, each never above the one before it',
      pagesSaid.length >= 1 && pagesSaid.every(([asked, read, given]) => [asked, read, given].every((n) => Number.isInteger(n) && n >= 0) && read <= asked && given <= read), JSON.stringify(pagesSaid));
    // (CC30 S2) every [bw2] line says how many further lesson rows the cut ranked and how many of them it kept
    ok('T-S2 [CC30 S2] every [bw2] line of the handler says the lessons\' further rows that carry a text the cut ranked, and those of them the judge\'s request held: two counts, the second never above the first',
      lessonRowsSaid.length >= 1 && lessonRowsSaid.every(([ranked, kept]) => [ranked, kept].every((n) => Number.isInteger(n) && n >= 0) && kept <= ranked), JSON.stringify(lessonRowsSaid));
    // (CC30 S1) every [bw2] line says how its lessons searches were asked and how many lesson rows the judge was shown as understanding
    ok('T-S1 [CC30 S1] every [bw2] line of the handler says the lessons searches asked for the passage that matched, those the service answered as the service of before and the lesson rows the judge was shown with a passage read as understanding: three counts, the second never above the first',
      lessonsSaid.length >= 1 && lessonsSaid.every(([asked, fellBack, understood]) => [asked, fellBack, understood].every((n) => Number.isInteger(n) && n >= 0) && fellBack <= asked), JSON.stringify(lessonsSaid));
    // (CC30 L2) every [bw2] line says how many library passages its phrases brought to the cut and how many the judge's request did not hold
    ok('T-L2 [CC30 L2] every [bw2] line of the handler says the library passages the phrases brought that shared the judge\'s measure with the fatwas and those the request did not hold: two counts, the second never above the first',
      phraseLibSaid.length >= 1 && phraseLibSaid.every(([ranked, cut]) => [ranked, cut].every((n) => Number.isInteger(n) && n >= 0) && cut <= ranked), JSON.stringify(phraseLibSaid));
    // (CC30 L1) every [bw2] line says how its library was asked (for its pool, and today's way after a refusal) and how its passages were cut
    ok('T-L1 [CC30 L1] every [bw2] line of the handler says its library searches asked for their pool and those asked today\'s way after it, the passages ranked once and those the cut left out: four counts, none above the one it counts within',
      libSaid.length >= 1 && libSaid.every(([asked, fell, pooled, cut]) => [asked, fell, pooled, cut].every((n) => Number.isInteger(n) && n >= 0) && fell <= asked && cut <= pooled), JSON.stringify(libSaid));
    // (CC30 F3) every [bw2] line says how many fatwa rows its turn's searches brought (ranked once) and how many the cut left out
    ok('T-F3 [CC30 F3] every [bw2] line of the handler says the fatwa rows its turn ranked once and those the cut to the judge\'s measure left out: two counts, the second never above the first',
      poolSaid.length >= 1 && poolSaid.every(([pooled, cut]) => Number.isInteger(pooled) && Number.isInteger(cut) && pooled >= 0 && cut >= 0 && cut <= pooled), JSON.stringify(poolSaid));
    const rankLines = rankSaid.flatMap((r) => r.slice(2));
    ok('T-F2 [CC30 F2] where the rank service has no deployment the turn is the turn of before: it is asked only in the first turn that asks the store, each ranked search of that turn refused once and followed by today\'s request, and no turn asks it again inside five minutes; each [bw2] line counts its ranked searches as fallen back or asked today\'s way at once, and nothing else of the turn moves (rows T above)',
      firstRank >= 0 && rankSaid.every((r, i) => i === firstRank || r[1] === 0) && rankSaid[firstRank].length === 3 && rankSaid[firstRank][2][1] === rankSaid[firstRank][1]
      && rankLines.every(([asked, fell]) => asked === fell) && rankSaid.filter((r, i) => i !== firstRank && r.length === 3).every((r) => r[2][0] === 0 && r[2][2] >= 1)
      && rankSaid.filter((r, i) => i !== firstRank && r.length === 3).length >= 1,
      JSON.stringify(rankSaid));
    // ORDER CC45: with that order's writer switches ON (as production has them where they are not set) the recorded turns move in ONE thing: the request to
    // the before-writing road's writer, on the turns that are an adult's written turn of one question (the owner's sentences stand in it). The reader's
    // frames and text, every other call and every console line are the recorded ones.
    {
      const moved45 = [];
      for (const pair of HEALTHY) {
        const name = pair.join('/'); const then = fixture.turns[name];
        const on = lessItem1(await healthyTurn(pair, Object.fromEntries(CC45_WRITER_ROWS.map((k) => [k, 'on']))));
        const diff = !then ? ['no recorded turn'] : ['crashed', 'status', 'frames', 'text', 'calls', 'logs'].filter((k) => JSON.stringify(k === 'frames' ? titlesAside(on[k]) : on[k]) !== JSON.stringify(k === 'frames' ? titlesAside(then[k]) : then[k])); // (the titles of a source's event are row T-T1's and are set aside on both sides)
        const gone = then ? then.calls.filter((c) => !on.calls.includes(c)) : []; const come = then ? on.calls.filter((c) => !then.calls.includes(c)) : [];
        moved45.push([name, diff.join(','), gone.map((c) => String(c).split(' ').slice(0, 2).join(' ')).join('+'), come.map((c) => String(c).split(' ').slice(0, 2).join(' ')).join('+'), on.calls.length === (then ? then.calls.length : -1)]);
      }
      ok('T-CC45 [CC45 M, W] with the switches of that order\'s words to the writer ON, a recorded turn moves in nothing but the request to the before-writing road\'s writer: on the two turns that are an adult\'s written turn of one question (P9 and B1 as religious turns) the one streamed call of the writer is another and every other call, the frames, the text and the console lines are the recorded ones; the four other turns are the recorded turns to the letter; with the switches off (every row above) all six are',
        moved45.length === HEALTHY.length && moved45.every(([name, diff, gone, come, sameCount]) => (['P9/RELIGIOUS', 'B1/RELIGIOUS'].includes(name)
          ? diff === 'calls' && gone === 'model stream' && come === 'model stream' && sameCount : diff === '' && gone === '' && come === '')),
        JSON.stringify(moved45));
    }
    ok('T1 [round 3 item 1] the turns whose not-found line now names the unreached library and lessons are the religious ones of this 404 stub, each once',
      added.length > 0 && added.every((n) => n.endsWith('/RELIGIOUS')), added.join(','));
    ok('T2 [CC21 F3] the one line these turns add holds eight closed fields and nothing of the reader\'s: no reading was heard, what the witness said, how many times it was asked and what came back (CC22 W3), and what was decided; a turn that asked neither adds none',
      turnLines.length === HEALTHY.length && turnLines.filter(([, line]) => line).length === 5 && turnLines.every(([name, line, more]) => more === undefined && (line === undefined ? name === 'M2/RELIGIOUS'
        : same(line, { kind: 'unsure', outcome: name.endsWith('/WORLDLY') ? 'one_word' : 'stands', said: 'none', parts: 'none', witness: name.endsWith('/WORLDLY') ? 'worldly' : 'religious', witnessMs: 0, asked: 1, replies: 'word' }))), turnLines);
    ok('T3 [CC24 C4, C13] the [bw2] line of these turns says the judge gave no order (the stand-in judge gives none) and no completed question was searched (the reading switch is off): judgeOrdered false and understoodParts 0 wherever the line is written, so nothing else of the turn moved',
      orderFlags.length > 0 && orderFlags.every((v) => v === false), JSON.stringify(orderFlags));
    {
      const CAND = /^(?:fatwa|encyclopedia|lib_book|lesson|other) (?:none|other|[A-Za-z0-9_.:\/|#=+~@,-]{1,64}) seen=\d+ given=\d+ d=(?:0|1|2|none) o=(?:\d+|none)$/;
      const SEARCH = /^(?:fatwa|library|encyclopedia|lessons|other) part=(?:whole|\d+) form=(?:own_words|completed|pointed|phrase|meaning|other) words=\d+ hits=(?:\d+|late)$/; // (CC26 H: `pointed`; CC30 M: `meaning`)
      ok('T4 [CC25 L1, L4] what these turns add and nothing else: one [bw2/why] line on every turn that wrote a [bw2] line and none elsewhere, its four fields in the closed shape (a candidate: kind, record id, two counts, decision, place; a search: source, part, form, words, hits); `endSeat` on every [bw2] and [free-brain/turn] line, null or a closed word; and one [free-brain/end] line on each of the two turns the tool loop wrote with no source, which ended on the not-found line',
        whySaid.length === HEALTHY.length && whySaid.some(([, bw2]) => bw2 === 1) && whySaid.every(([, bw2, line, more]) => more === undefined && (bw2 === 1 ? !!line : line === undefined)
          && (!line || (same(Object.keys(line), ['shown', 'rows', 'searched', 'searches']) && line.shown === line.rows.length && line.searched === line.searches.length && line.rows.every((row) => CAND.test(row)) && line.searches.length > 0 && line.searches.every((row) => SEARCH.test(row)))))
        && endSeats.length > 0 && endSeats.every((v) => v === null || /^[a-z_]+$/.test(v))
        && same(endSaid, ['B1/RELIGIOUS {"seat":"unsourced","ends":"not_found"}', 'M2/RELIGIOUS {"seat":"unsourced","ends":"not_found"}']) && endSeats.filter((v) => v === 'unsourced').length === 2, JSON.stringify([whySaid.map(([n, b, l]) => [n, b, l ? l.shown + '/' + l.searched : null]), endSeats, endSaid]));
    }
    ok('T5 [CC26 K] the one field these turns add to [free-brain/turn] is `kept`, and it is null on every one of them: no reply of theirs holds a struck sentence, so nothing else of the turn moved',
      keptSaid.length > 0 && keptSaid.every((v) => v === null), JSON.stringify(keptSaid));
    ok('T6 [CC26 H] the two names these turns add to the [bw2] line are closed words, and they say what these turns always did: the two rulings held nothing at the opening and asked of no hadith (the empty string, none); the turn that asks of a hadith by its words read it from the question itself, and with a store that answers nothing its opening waited for that hadith and was held (awaits_hadith) -- no text stands beside any of these questions, so none read it from a completed question or a given text',
      JSON.stringify(openingSaid) === JSON.stringify([['B21/RELIGIOUS', '', 'none'], ['P9/RELIGIOUS', '', 'none'], ['B1/RELIGIOUS', 'awaits_hadith', 'question']]), JSON.stringify(openingSaid));
    ok('T7 [CC27 B2] the two names these turns add to the [bw2] line are a count and closed words, and they say what these turns always did: no reading stands on them (the switch is off), so no piece of the cut was left out (0) and no form was named (none)',
      JSON.stringify(formSaid) === JSON.stringify([['B21/RELIGIOUS', 0, 'none'], ['P9/RELIGIOUS', 0, 'none'], ['B1/RELIGIOUS', 0, 'none']]), JSON.stringify(formSaid));
    ok('T0 the recorded turns are not empty shells (each has frames, a text and at least one model call)',
      Object.values(fixture.turns).every((t) => t.frames.length > 3 && t.text.length > 0 && t.calls.some((c) => c.startsWith('model '))));
  }

  // ------------------------------------------------------------------------------------------------ H
  console.log('\n=== H. THE HANDLER WHEN THE PROVIDER REFUSES EVERY CALL ===');
  const NOT_FOUND = BW.BW2_NOT_COVERED;
  const TOKEN = /^[a-z_]+:\d+:[a-z0-9_]*$/;
  // (the line's two fields are names the telemetry guard has already reviewed: `degraded`, a list of closed codes, and `outcome`)
  const allTokens = (turn) => turn.providerLines.flatMap((line) => (line && Array.isArray(line.degraded) ? line.degraded : []));
  const lostSaid = (turn) => turn.providerLines.some((line) => line && line.outcome === 'lost');
  const leak = (turn, question) => {
    const said = JSON.stringify(turn.providerLines);
    return said.includes(KEY) || said.includes(question.slice(0, 12)) || said.includes('the request said') || said.includes('message');
  };
  for (const [label, does, type, times] of [['400', 400, 'invalid_request_error', 1], ['429', 429, 'rate_limit_error', 2], ['a failed connection', 'throw', 'connection', 2]]) {
    for (const [config, env, readingAsked] of [['the reading on', {}, true], ['the reading switch off', { REQUEST_PLAN_V1: 'off' }, false]]) {
      const q = byId.B21.q;
      const turn = await drive(user(q), { provider: () => does, env });
      if (does === 400 && !readingAsked) {
        ok('R2 a refused turn makes only the four scheduled provider calls, each once',
          same(Object.keys(turn.asked).sort(), ['judge', 'round', 'sorter', 'write'])
          && Object.values(turn.asked).every((n) => n === 1));
      }
      const status = does === 'throw' ? 0 : does;
      const tokens = allTokens(turn);
      const want = [...(readingAsked ? ['reading'] : []), 'sorter', 'judge', 'round', 'write'].map((call) => call + ':' + status + ':' + type);
      ok('H ' + label + ', ' + config + ': the reader gets the apology and nothing else', turn.crashed === '' && turn.text === LOST_TEXT, turn.text);
      ok('H ' + label + ', ' + config + ': neither the not-found sentence nor the offer to search', !turn.text.includes(NOT_FOUND) && !turn.offer);
      // (CC21 F6: a reading that was LOST is asked again beside the road, and that is a second call with its own second try. A call refused as
      // sent is not lost: a 400 is asked once, whoever would ask again)
      const readings = !readingAsked ? 0 : times === 1 ? 1 : 2 * times;
      ok('H ' + label + ', ' + config + ': every call was asked ' + times + ' time(s)' + (times === 1 ? ' (a 400 is never tried again)' : ' (tried once more)') + (readings > times ? ', and the lost reading is asked for once more' : ''),
        Object.entries(turn.asked).every(([call, n]) => n === (call === 'reading' ? readings : times)) && (turn.asked.reading || 0) === readings && turn.asked.judge === times && turn.asked.round === times && turn.asked.write === times, turn.asked);
      ok('H ' + label + ', ' + config + ': each failed call is logged as call:status:type', want.every((w) => tokens.includes(w)) && tokens.every((t) => TOKEN.test(t)), tokens);
      ok('H ' + label + ', ' + config + ': the log says the turn was lost, and the answer log carries the one closed flag', lostSaid(turn) && turn.flags.includes(LOST_FLAG), turn.flags);
      ok('H ' + label + ', ' + config + ': neither the key, nor the reader\'s words, nor the provider\'s message is in those lines', !leak(turn, q));
    }
  }
  {
    // CC21: the witness of a worldly question, refused or failing, beside a road that has its sources. The reading says worldly.
    // Two seats ask it: waited for before any road, and beside a road that a ruling word sent on at once.
    const cued = EXPECTED.items.find((item) => item.q && !(item.prev || []).length && FS.hasRulingCue(item.q));
    for (const [seat, q] of [['waited for', byId.B21.q], ['beside the road', cued.q]]) for (const [label, does, times] of [['400', 400, 1], ['a failed connection', 'throw', 4]]) {
      const worldlyPlan = JSON.stringify({ turn: 'worldly', parts: [{ q, kind: 'worldly' }] });
      const turn = await drive(user(q), { plan: worldlyPlan, provider: (kind) => (kind === 'sorter' ? does : 'ok') });
      ok('H4 [CC21] the witness of a worldly reading, ' + seat + ', ' + label + ': asked ' + times + ' time(s)' + (times === 1 ? ' (refused as sent, it is not asked again)' : ' (a witness that failed is asked once more, each call with its own second try)') + ', and the turn keeps its sources',
        turn.crashed === '' && turn.asked.reading === 1 && turn.asked.sorter === times && turn.asked.judge >= 1 && turn.text.length > 8, turn.asked);
    }
  }
  {
    // the before-writing path must close the turn itself (nothing to hand on to): the same sentence, from that path
    const q = byId.B21.q;
    const turn = await drive(user(q), { provider: () => 400, env: { BW2_CONTINUE: 'off', REQUEST_PLAN_V1: 'off' } });
    ok('H2a hand-over off, 400: the before-writing path itself ends on the apology, with no not-found sentence and no offer',
      turn.crashed === '' && turn.text === LOST_TEXT && !turn.offer && !(turn.asked.round || turn.asked.write), [turn.text, turn.asked]);
    ok('H2b hand-over off, 400: the flag, and the judge\'s failed call logged', turn.flags.includes(LOST_FLAG) && allTokens(turn).includes('judge:400:invalid_request_error'), [turn.flags, allTokens(turn)]);
    // a part the server served (the fixed card) stays; the apology stands where the absence of the writer's part would
    const b19 = byId.B19;
    const served = await drive(user(b19.q), { plan: JSON.stringify(b19.ideal), provider: (kind) => (kind === 'reading' ? 'ok' : 400) });
    const card = '<worship id="tayammum"></worship>';
    ok('H3 a question with a served part, the provider refusing the rest: the card stays, then the apology; no absence line, no offer',
      served.crashed === '' && served.text.includes(card) && served.text.trim().endsWith(LOST_TEXT) && !served.text.includes('لم أقف') && !served.text.includes(NOT_FOUND) && !served.offer
      && served.flags.includes(LOST_FLAG), served.text);
  }

  // ------------------------------------------------------------------------------------------------ N
  // CREDIT-NOTICE (2026-12-31, the owner's word: «ابيها تكون صريحة العبارة»). MEASURED on ezik-v200: with the credit spent every one of these turns
  // ended on the apology, which asks the reader to send again what cannot be answered until the credit is topped up.
  console.log('\n=== N. THE CREDIT IS SPENT: THE READER IS TOLD SO ===');
  {
    let CN = null; let FX = null;
    try { CN = await esm('lib/credit-notice.js'); FX = await esm('lib/lang/fixed.js'); } catch { CN = null; }
    const SAID = CN ? CN.CREDIT_SPENT_TEXT : '';
    ok('N0 the sentence says in plain words that the credit of the artificial intelligence is spent, and does not ask to send again',
      SAID.startsWith('انتهى رصيد الذكاء الاصطناعي') && !/أعِدْ|حاول/u.test(SAID), SAID);
    const q = byId.B21.q;
    const roads = [
      ['an adult, brief', q, {}, {}], ['an adult, detailed', q, { depth: 'deep' }, { DEPTH_FREE_TRIAL: 'on' }], ['an adult, scholar', q, { depth: 'scholar' }, { DEPTH_FREE_TRIAL: 'on' }],
      ['the call', q, { mode: 'call' }, {}], ['a teen', q, { band: 'teen', age: 15 }, {}], ['a child', 'لماذا السماء زرقاء؟', { band: 'young', age: 8 }, {}],
      ['a worldly question', 'كيف أطبخ الرز؟', {}, {}], ['a greeting', 'السلام عليكم', {}, {}],
      ['the reading switch off', q, {}, { REQUEST_PLAN_V1: 'off' }], ['the oldest road (the free brain off), a worldly question', 'كيف أطبخ الرز؟', {}, { FREE_BRAIN_V1: 'off', BEFORE_WRITING_V2: 'off', REQUEST_PLAN_V1: 'off', FRONT_SORTER_V1: 'off' }],
    ];
    for (const [name, question, body, env] of roads) {
      const turn = await drive(user(question), { provider: () => 'spent', body, env });
      const kinds = turn.frames.map((f) => f.type);
      ok('N1 ' + name + ': the one sentence, once, then the end of the stream, and nothing after it',
        turn.crashed === '' && turn.status === 200 && !!SAID && turn.text === SAID && kinds.filter((k) => k === 'content_block_delta').length === 1
        && kinds[kinds.length - 1] === 'message_stop' && kinds.filter((k) => k === 'message_stop').length === 1 && !kinds.includes('error') && !turn.offer, [turn.text, kinds]);
      ok('N2 ' + name + ': the answer log carries the closed flag, and no line holds the provider\'s message', turn.flags.includes('credit_spent') && !JSON.stringify(turn.logs).includes('credit balance'), turn.flags);
    }
    for (const does of ['spent_limit', 'spent_billing']) {
      const turn = await drive(user(q), { provider: () => does });
      ok('N3 ' + does + ': the same sentence', turn.crashed === '' && !!SAID && turn.text === SAID, turn.text);
    }
    for (const does of [400, 401, 403, 429, 529, 'throw']) {
      const turn = await drive(user(q), { provider: () => does });
      ok('N4 ' + does + ' is not a spent credit: the sentence of before, never this one', turn.text === LOST_TEXT && !turn.flags.includes('credit_spent'), turn.text);
    }
    for (const lang of ['en', 'fa', 'fr']) {
      const turn = await drive(user({ en: 'What are the pillars of Islam?', fa: 'ارکان اسلام چیست؟', fr: 'Quels sont les piliers de l’islam ?' }[lang]), { provider: () => 'spent', headers: { 'x-ezik-lang': lang } });
      ok('N5 a reader of ' + lang + ' reads it in his language, by lookup', !!FX && !!FX.fixedRendition(lang, SAID) && turn.text === FX.fixedRendition(lang, SAID) && turn.text !== SAID, turn.text);
    }
    const NOTICE_LANGS = ['om', 'en', 'fr', 'fa', 'id', 'ur', 'bn', 'tr', 'ha', 'ms', 'sw', 'ru', 'zh', 'es', 'pt', 'de', 'hi', 'so', 'ps', 'ku', 'uz', 'am', 'ta'];
    ok('N6 every language of the table has its rendition, and no two are one text', !!FX && new Set(NOTICE_LANGS.map((l) => FX.fixedRendition(l, SAID)).filter(Boolean)).size === NOTICE_LANGS.length);
    // text of the turn is on the page (a card the server wrote) when the writer's call finds the credit spent: nothing of it is taken back and nothing is cut
    const b19 = byId.B19;
    const served = await drive(user(b19.q), { plan: JSON.stringify(b19.ideal), provider: (kind) => (kind === 'reading' || kind === 'judge' || kind === 'sorter' ? 'ok' : 'spent') });
    ok('N7 a turn with a card already on the page keeps it and ends as it did before', served.crashed === '' && served.text.includes('<worship id="') && !served.text.includes(SAID) && !served.flags.includes('credit_spent'), served.text.slice(0, 200));
    // the credit of the second organisation is spent and the main key serves: nobody is told anything (the first send of every call is the credit key's)
    process.env.ANTHROPIC_API_KEY_CREDIT = 'guard-credit-stand-in';
    const oneKey = await drive(user(q), { providerFor: (key) => (key === 'guard-credit-stand-in' ? 'spent' : 'ok') });
    delete process.env.ANTHROPIC_API_KEY_CREDIT;
    ok('N8 the credit key spent and the main key serving: a healthy turn, and nobody is told anything', oneKey.crashed === '' && oneKey.text.length > 8 && oneKey.text !== SAID && !oneKey.flags.includes('credit_spent'), oneKey.text);
  }

  console.log('\n=== R. REFUSED ONCE, ANSWERED ON THE SECOND TRY ===');
  {
    const q = byId.B21.q;
    const healthy = await drive(user(q), { env: { REQUEST_PLAN_V1: 'off' } });
    for (const [label, first] of [['429', 429], ['529', 529], ['a failed connection', 'throw']]) {
      const turn = await drive(user(q), { provider: (kind, nth) => (nth === 1 ? first : 'ok'), env: { REQUEST_PLAN_V1: 'off' } });
      ok('R ' + label + ' on the first try of every call: the reader gets the healthy turn\'s text and frames',
        turn.crashed === '' && turn.text === healthy.text && same(turn.frames.map((f) => f.type + ':' + (f.stage || '')), healthy.frames.map((f) => f.type + ':' + (f.stage || ''))), turn.text);
      ok('R ' + label + ': no lost turn, no flag, and each call was asked exactly twice', !lostSaid(turn) && !turn.flags.includes(LOST_FLAG) && Object.values(turn.asked).every((n) => n === 2), turn.asked);
    }
    // a 400 on the before-writing path's own calls, a healthy older path: a model answered, so the turn is not lost
    const partial = await drive(user(q), { provider: (kind) => (kind === 'judge' || kind === 'stream' ? 400 : 'ok'), env: { REQUEST_PLAN_V1: 'off' } });
    ok('R2 the judge refused (400) and the older path healthy: not a lost turn (no apology, no flag); the judge\'s failure is still logged',
      partial.crashed === '' && partial.text !== LOST_TEXT && !partial.flags.includes(LOST_FLAG) && allTokens(partial).includes('judge:400:invalid_request_error'), [partial.text, allTokens(partial)]);
  }

  console.log('\n=== D. AFTER THE REFUTING HELPER: A BODY THAT DROPS, AN ERROR AFTER THE FIRST SENTENCE, A CARD ALREADY OUT ===');
  {
    const q = byId.B21.q;
    const b19 = byId.B19;
    const card = '<worship id="tayammum"></worship>';
    // every model call's reply loses its body after the headers
    const dropped = await drive(user(q), { provider: () => 'drop' });
    ok('D1 every call\'s body dropped after its headers: the reader gets the apology and nothing else, no offer, the flag; each call is logged as a lost connection',
      dropped.crashed === '' && dropped.text === LOST_TEXT && !dropped.offer && dropped.flags.includes(LOST_FLAG) && lostSaid(dropped)
      && ['reading', 'sorter', 'judge', 'round', 'write'].every((call) => allTokens(dropped).includes(call + ':0:connection')) && !leak(dropped, q), [dropped.text, allTokens(dropped)]);
    // the before-writing writer's stream drops while it is read
    const alone = await drive(user(q), { provider: (kind) => (kind === 'stream' ? 'drop' : 'ok'), env: { BW2_CONTINUE: 'off', REQUEST_PLAN_V1: 'off' } });
    ok('D2 the writer\'s stream drops while it is read (hand-over off): the apology, not the sentence that no text was found, and no offer',
      alone.crashed === '' && alone.text === LOST_TEXT && !alone.text.includes(NOT_FOUND) && !alone.offer && alone.flags.includes(LOST_FLAG) && allTokens(alone).includes('writer:0:connection'), [alone.text, allTokens(alone)]);
    const served = await drive(user(b19.q), { plan: JSON.stringify(b19.ideal), provider: (kind) => (kind === 'stream' ? 'drop' : 'ok') });
    ok('D3 the same beside a card the server served: the card stays, then the apology; no line that no text was found, no offer',
      served.crashed === '' && served.text.includes(card) && served.text.trim().endsWith(LOST_TEXT) && !served.text.includes('لم أقف') && !served.text.includes(NOT_FOUND) && !served.offer
      && served.flags.includes(LOST_FLAG) && allTokens(served).includes('writer:0:connection'), [served.text, allTokens(served)]);
    // the writer releases a sentence with no source, then the provider's stream ends on its error event
    const cutShort = await drive(user(q), { provider: (kind) => (kind === 'stream' ? 'stream_error' : 'ok'), env: { BW2_CONTINUE: 'off', REQUEST_PLAN_V1: 'off' } });
    ok('D4 the writer wrote a sentence with no source and its stream then ended on the provider\'s error: the sentence is withdrawn and the reader gets the apology -- lost to the provider, not unsourced; no offer; the provider\'s own word is logged, never its message',
      cutShort.crashed === '' && cutShort.text === LOST_TEXT && !cutShort.offer && cutShort.flags.includes(LOST_FLAG) && !cutShort.flags.includes('unsourced_withheld')
      && allTokens(cutShort).includes('writer:0:overloaded_error') && !leak(cutShort, q), [cutShort.text, cutShort.flags, allTokens(cutShort)]);
    // nothing is tried again once something is on the reader's page
    const judgeOut = await drive(user(b19.q), { plan: JSON.stringify(b19.ideal), provider: (kind, nth) => (kind === 'judge' && nth === 1 ? 429 : 'ok') });
    const writerOut = await drive(user(b19.q), { plan: JSON.stringify(b19.ideal), provider: (kind, nth) => (kind === 'stream' && nth === 1 ? 429 : 'ok') });
    ok('D5 a card of the server\'s is already on the reader\'s page: the judge, refused with 429, is NOT tried again, and neither is the writer (with nothing out they are: rows R); the card stays and the apology follows it',
      judgeOut.crashed === '' && judgeOut.text.includes(card) && judgeOut.asked.judge === 1 && judgeOut.text.trim().endsWith(LOST_TEXT) && allTokens(judgeOut).includes('judge:429:rate_limit_error')
      && writerOut.crashed === '' && writerOut.text.includes(card) && writerOut.asked.judge === 1 && writerOut.asked.stream === 1 && writerOut.text.trim().endsWith(LOST_TEXT)
      && allTokens(writerOut).includes('writer:429:rate_limit_error'), [judgeOut.asked, writerOut.asked, allTokens(writerOut)]);
    // a continuation the provider refuses
    const more = await drive(user(q), { provider: (kind, nth) => (kind === 'stream' && nth === 2 ? 529 : 'ok'), streamStop: (nth) => (nth === 1 ? 'max_tokens' : 'end_turn'), env: { BW2_CONTINUE: 'off', REQUEST_PLAN_V1: 'off' } });
    ok('D6 [after the second helper] the writer stopped on its budget with nothing sourced released, and the call that continues it was refused (529): that call is logged, and the turn is lost to the provider -- the apology, not the sentence that no text was found, and no offer (where sourced text is already out the answer stands, cut: requestplan L23)',
      more.crashed === '' && more.asked.stream === 2 && allTokens(more).includes('writer:529:overloaded_error') && more.text === LOST_TEXT && !more.offer
      && more.flags.includes(LOST_FLAG) && !more.flags.includes('unsourced_withheld'), [more.asked, allTokens(more), more.flags, more.text]);
    // the judge's body drops, everything else healthy
    const judge = await drive(user(q), { provider: (kind) => (kind === 'judge' ? 'drop' : 'ok'), env: { REQUEST_PLAN_V1: 'off' } });
    ok('D7 the judge\'s reply loses its body, the rest healthy: logged as the judge\'s lost connection, not a lost turn',
      judge.crashed === '' && judge.text !== LOST_TEXT && !judge.flags.includes(LOST_FLAG) && allTokens(judge).includes('judge:0:connection'), [judge.text, allTokens(judge)]);

    // -- after the SECOND refuting helper
    // a 200 whose body is not JSON, on every call
    const pages = [await drive(user(q), { provider: () => 'notjson' }), await drive(user(q), { provider: () => 'notjson', env: { REQUEST_PLAN_V1: 'off' } }),
      await drive(user(q), { provider: () => 'notjson', env: { REQUEST_PLAN_V1: 'off', BW2_CONTINUE: 'off' } })];
    ok('D8 [after the second helper] every call answered 200 with a body that is not JSON (a gateway\'s page): the apology on every path -- the reading on, off, and the hand-over off -- with the flag, and each failed call logged under the word body',
      pages.every((t) => t.crashed === '' && t.text === LOST_TEXT && !t.offer && t.flags.includes(LOST_FLAG) && lostSaid(t) && allTokens(t).length > 0 && allTokens(t).every((tok) => /:0:body$/.test(tok)) && !leak(t, q)),
      pages.map((t) => [t.text === LOST_TEXT, t.flags.includes(LOST_FLAG), allTokens(t)]));
    // the older path, a partial failure: its round refused, its closing write answering
    const partialOld = await drive(user(q), { provider: (kind) => (kind === 'write' || kind === 'sorter' ? 'ok' : 400), env: { REQUEST_PLAN_V1: 'off' } });
    ok('D9 [after the second helper] the older path: the round refused (400) and the closing write answering is NOT a lost turn -- no apology, no flag; the refused calls are logged',
      partialOld.crashed === '' && !partialOld.text.includes(LOST_TEXT) && !partialOld.flags.includes(LOST_FLAG) && !lostSaid(partialOld)
      && allTokens(partialOld).includes('round:400:invalid_request_error') && allTokens(partialOld).includes('judge:400:invalid_request_error'), [partialOld.text, partialOld.flags, allTokens(partialOld)]);
    // the older path: its round stops on its budget and the call that continues it is refused
    const olderMore = await drive(user(q), { provider: (kind) => (kind === 'judge' || kind === 'stream' ? 400 : (kind === 'write' ? 529 : 'ok')), roundStop: (nth) => (nth === 1 ? 'max_tokens' : 'end_turn'), env: { REQUEST_PLAN_V1: 'off' } });
    ok('D10 [after the second helper] the older path: a round stopped by its budget, the call that continues it refused (529): that call leaves its token, and it is asked ONCE (a continuation is never tried again)',
      olderMore.crashed === '' && allTokens(olderMore).includes('write:529:overloaded_error') && olderMore.asked.write === 1 && olderMore.asked.round === 1, [olderMore.asked, allTokens(olderMore)]);
    // the before-writing path: the judge refused, the writer asked, and it answers that the texts do not cover the question
    const judgeOnly = await drive(user(q), { provider: (kind) => (kind === 'judge' ? 400 : 'ok'), writerText: '@@EZIK_NOT_COVERED@@', env: { BW2_CONTINUE: 'off', REQUEST_PLAN_V1: 'off' } });
    ok('D11 [after the second helper] the before-writing path: a judge the provider refused keeps no row, and the path ends there -- the writer is NOT asked (so "the judge failed and the writer answered" is no state of a turn); with the hand-over off that is a lost turn: the apology, the flag, the judge\'s token',
      judgeOnly.crashed === '' && !judgeOnly.asked.stream && judgeOnly.text === LOST_TEXT && !judgeOnly.offer && judgeOnly.flags.includes(LOST_FLAG)
      && allTokens(judgeOnly).includes('judge:400:invalid_request_error'), [judgeOnly.asked, judgeOnly.text, judgeOnly.flags, allTokens(judgeOnly)]);
    // (the older path's own rule for a second try -- none once its stream is the reader's or the turn's time is spent -- has no row:
    // see BRAIN-A2-evidence/tools/patch-provider-guard-d14.cjs for what was tried)
    // ORDER BATTERY2 (2026-11-14), re-cut of D12 and D13. They held what became of a worldly part's own call when the provider refused
    // it. The handler no longer has the server make that call: a worldly part beside another part is a plan it does not apply
    // (lib/request-plan.js planNotApplied, worldly_beside_other). There is no such failure to tell; what the rows hold now is
    // that the call is not made and the reader is sent the switch-off turn's text. (The call's own token is still written by
    // the turn's code for whoever hands it such a part: lib/before-writing-v2.js.)
    // a worldly part beside a ruling
    const mixedQ ='كم عدد سكان إندونيسيا؟ وما حكم السفر إلى إندونيسيا للسياحة؟';
    const mixedPlan = JSON.stringify({ followup: false, parts: [{ q: 'كم عدد سكان إندونيسيا؟', kind: 'worldly', name: 'عدد سكان إندونيسيا' }, { q: 'ما حكم السفر إلى إندونيسيا للسياحة؟', kind: 'ruling', name: 'حكم السفر إلى إندونيسيا للسياحة' }] });
    const worldly = await drive(user(mixedQ), { plan: mixedPlan, provider: (kind, nth) => (kind === 'write' && nth === 1 ? 400 : 'ok') });
    const worldlyOff = await drive(user(mixedQ), { provider: (kind, nth) => (kind === 'write' && nth === 1 ? 400 : 'ok'), env: { REQUEST_PLAN_V1: 'off' } });
    ok('D12 [after the second helper; BATTERY2 re-cut] a worldly part beside a ruling: no call is made for the worldly part (nothing of it to refuse, no token of it), and the reader is sent the text of the switch-off turn',
      worldly.crashed === '' && worldlyOff.crashed === '' && !allTokens(worldly).some((t) => String(t).startsWith('worldly:')) && (worldly.asked.write || 0) === (worldlyOff.asked.write || 0)
      && worldly.text === worldlyOff.text && worldly.text.length > 8, [worldly.asked, worldlyOff.asked, allTokens(worldly)]);
    // a card, a worldly part and a written part
    const tripleQ = 'ما صفة الوضوء؟ وكم عدد سكان إندونيسيا؟ وما نواقض الوضوء؟';
    const triplePlan = JSON.stringify({ followup: false, parts: [{ q: 'ما صفة الوضوء؟', kind: 'manner', act: 'wudu', name: 'صفة الوضوء' },
      { q: 'كم عدد سكان إندونيسيا؟', kind: 'worldly', name: 'عدد سكان إندونيسيا' }, { q: 'ما نواقض الوضوء؟', kind: 'definition', name: 'نواقض الوضوء' }] });
    const cardThenWorldly = await drive(user(tripleQ), { plan: triplePlan, provider: (kind, nth) => (kind === 'write' && nth === 1 ? 429 : 'ok') });
    const cardThenWorldlyOff = await drive(user(tripleQ), { provider: (kind, nth) => (kind === 'write' && nth === 1 ? 429 : 'ok'), env: { REQUEST_PLAN_V1: 'off' } });
    ok('D13 [after the second helper; BATTERY2 re-cut] a card, a worldly part and a written part: the plan is not applied, so no call is made for the worldly part (no token of it) and the reader is sent the text of the switch-off turn',
      cardThenWorldly.crashed === '' && cardThenWorldlyOff.crashed === '' && !allTokens(cardThenWorldly).some((t) => String(t).startsWith('worldly:')) && (cardThenWorldly.asked.write || 0) === (cardThenWorldlyOff.asked.write || 0)
      && cardThenWorldly.text === cardThenWorldlyOff.text && cardThenWorldly.text.length > 8, [cardThenWorldly.asked, cardThenWorldlyOff.asked, allTokens(cardThenWorldly), cardThenWorldly.text.includes('<worship')]);
  }

  for (const k of ENV_KEYS) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }
  if (PC) PC.__setProviderRetryPauseForTest(null);
  console.log('\n' + (failures ? 'FAILED' : 'PASSED') + ': ' + (checks - failures) + '/' + checks + ' checks');
  process.exit(failures ? 1 : 0);

  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
})().catch((error) => { console.error('GUARD THREW: ' + (error && error.stack ? error.stack : String(error))); process.exit(1); });
