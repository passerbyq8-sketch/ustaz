// guards/credit-key-guard.cjs -- ORDER CREDIT-KEY (2026-12-17): THE CREDIT KEY SERVES FIRST, THE MAIN KEY CATCHES WHAT IT REFUSES.
//
// lib/provider-key.js is the one place that reads an Anthropic key and sends a call to Anthropic. What is proved here, with no network
// and no real key:
//   U  the module alone: unset it is a pass-through; a healthy credit key serves; a credit key that is spent (402, the word
//      `billing_error`, the 400 that says so), refused (401, 403) or limited (429) moves the SAME call to the main key at once and is
//      parked (30 minutes; a limit, 1); another 400, 404, 413, 500, 529 and a failed connection do not move it; a reply that has
//      begun is never asked for twice; neither a key nor the provider's message comes out
//   P  under lib/provider-call.js, the layer above: it never sees a refusal of the credit key, and its one retry is what it was
//   C  each module that sends a call by itself (the translator, the ledger, the reranker, the two plain providers, tashkeel)
//   H  the real api/ask.js: the reader's text and frames are the same whichever key served, and the answer log says which did
//   S  the sweep of api/ and lib/: no key read and no send to Anthropic outside the module
//   M  mutants of the module and of the sweep, each killed by a row above
//
// Usage: node guards/credit-key-guard.cjs
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');

const REPO = path.join(__dirname, '..');
const esm = (rel) => import(pathToFileURL(path.join(REPO, rel)).href);
const MODULE = 'lib/provider-key.js';
let checks = 0;
let failures = 0;
const ascii = (value) => String(value).replace(/[^\x20-\x7e]/g, '~').slice(0, 400);
function ok(name, cond, detail) {
  checks += 1;
  if (cond) { console.log('  PASS  ' + name); return true; }
  failures += 1;
  console.log('  FAIL  ' + name + (detail === undefined ? '' : ' | ' + ascii(typeof detail === 'string' ? detail : JSON.stringify(detail))));
  return false;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// -- the stand-ins. Not keys: words that can be looked for in every output.
const MAIN = ['guard', 'main', 'stand-in'].join('-');
const CREDIT = ['guard', 'credit', 'stand-in'].join('-');
const SAID = ['PROVIDER', 'MESSAGE', 'MUST', 'NOT', 'TRAVEL'].join('-');
const ENV_MAIN = 'ANTHROPIC_API_KEY';
const ENV_CREDIT = ENV_MAIN + '_CREDIT';
const URL_ = 'https://api.anthropic.com/v1/messages';
// the provider's own sentences, as its documentation gives them, and what this guard adds to find them again
const EXHAUSTED = 'Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits. ' + SAID;
const LIMIT_SET = 'You have reached your specified API usage limits. You will regain access on 2027-01-01 at 00:00 UTC. ' + SAID;
const LIMIT_SPACE = 'You have reached your specified workspace API usage limits. ' + SAID;
const MINUTE = 60 * 1000;
const TYPES = { 400: 'invalid_request_error', 401: 'authentication_error', 402: 'billing_error', 403: 'permission_error', 404: 'not_found_error', 413: 'request_too_large', 429: 'rate_limit_error', 500: 'api_error', 529: 'overloaded_error' };
const errorBody = (status, message, type) => JSON.stringify({ type: 'error', error: { type: type || TYPES[status] || 'api_error', message: message || SAID }, request_id: 'req_' + SAID });
const reply = (status, message, type) => {
  const body = status === 200 ? '{"content":[{"type":"text","text":"fine"}],"stop_reason":"end_turn","usage":{"output_tokens":1}}' : errorBody(status, message, type);
  return { ok: status === 200, status, headers: { get: () => null }, text: async () => body, json: async () => JSON.parse(body) };
};
// [what, status, message, how long the credit key rests, the error word where it is not the status's own]
const REFUSALS = [['the 400 of a spent credit', 400, EXHAUSTED, 30 * MINUTE], ['a 402', 402, '', 30 * MINUTE], ['the word billing_error under a 400', 400, '', 30 * MINUTE, 'billing_error'],
  ['the 400 of a spend limit the organisation set', 400, LIMIT_SET, 30 * MINUTE], ['the 400 of a workspace\'s spend limit', 400, LIMIT_SPACE, 30 * MINUTE],
  ['a 401', 401, '', 30 * MINUTE], ['a 403', 403, '', 30 * MINUTE], ['a 429', 429, '', MINUTE]];

const realNow = Date.now;
const realFetch = globalThis.fetch;
let clock = realNow();
const keyOf = (init) => { const k = init && init.headers && init.headers['x-api-key']; return k === CREDIT ? 'credit' : k === MAIN ? 'main' : 'other'; };
const savedEnv = { [ENV_MAIN]: process.env[ENV_MAIN], [ENV_CREDIT]: process.env[ENV_CREDIT] };
const setKeys = (main, credit) => {
  if (main === undefined) delete process.env[ENV_MAIN]; else process.env[ENV_MAIN] = main;
  if (credit === undefined) delete process.env[ENV_CREDIT]; else process.env[ENV_CREDIT] = credit;
};
const initOf = (extra = {}) => ({ method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': MAIN, 'anthropic-version': '2023-06-01' }, body: '{"model":"m","messages":[]}', ...extra });

/** The global fetch answers from `does` (per key, per nth call): 200, a status, [status, message, word], 'throw'. Every send is kept. */
function provider(does) {
  const sent = [];
  globalThis.fetch = async (url, init) => {
    if (url !== URL_) throw new TypeError('no network in this guard');  // the rate limiter's store: it fails open
    const key = keyOf(init);
    sent.push({ url, init, key });
    const step = does(key, sent.length, init);
    if (step === 'throw') throw new TypeError('fetch failed');
    return Array.isArray(step) ? reply(...step) : reply(step);
  };
  return sent;
}

// ---------------------------------------------------------------------------------------------------------------- U
/** The rows of the module alone, as [name, passed, detail]; run on the real module and on every mutant of it. */
async function unitRows(K) {
  const rows = [];
  const row = (name, cond, detail) => rows.push([name, cond === true, detail]);
  const fresh = () => { clock += 3 * 60 * MINUTE; Date.now = () => clock; };  // past any parking
  const keysOf = (sent) => sent.map((s) => s.key).join(' ');
  const textOf = async (r) => (r ? String(await r.text()) + JSON.stringify(r.ok ? '' : await r.json()) : '');
  const timers = { n: 0 };
  const realTimeout = globalThis.setTimeout;

  // -- unset
  for (const [label, credit] of [['unset', undefined], ['blank', '   '], ['the same key as the main one', MAIN]]) {
    fresh(); setKeys(MAIN, credit);
    const given = initOf();
    const answer = reply(200);
    const seen = [];
    globalThis.fetch = (url, init) => { seen.push([url, init]); return Promise.resolve(answer); };
    const words = [];
    const got = await K.withServedKeyLog((w) => words.push(w), () => K.anthropicFetch(URL_, given));
    row('U1 the credit key ' + label + ': one send, the caller\'s own url and init as handed in, the provider\'s own response back, no log word',
      seen.length === 1 && seen[0][0] === URL_ && seen[0][1] === given && got === answer && words.length === 0, [seen.length, words]);
    for (const status of [400, 401, 403, 429, 500]) {
      const refused = reply(status, EXHAUSTED);
      let n = 0;
      globalThis.fetch = async () => { n += 1; return refused; };
      const back = await K.anthropicFetch(URL_, given);
      row('U2 the credit key ' + label + ', the main key refused with ' + status + ': one send, and the very response object, as before', n === 1 && back === refused, n);
    }
  }
  setKeys(MAIN, undefined);
  row('U3 the main key is read where the callers read it', K.providerKey() === MAIN && K.providerKey({ [ENV_MAIN]: 'x' }) === 'x');
  setKeys(undefined, CREDIT);
  row('U3b the main key missing is reported as missing, whatever the credit key is (the routes refuse as they did)', K.providerKey() === undefined);

  // -- healthy
  fresh(); setKeys(MAIN, CREDIT);
  {
    const given = initOf();
    const before = JSON.stringify(given);
    const words = [];
    const sent = provider(() => 200);
    const got = await K.withServedKeyLog((w) => words.push(w), () => K.anthropicFetch(URL_, given));
    row('U4 the credit healthy: one send, under the credit key, the same url, body, method and other headers; the caller\'s init is not written to; the word is credit',
      sent.length === 1 && sent[0].key === 'credit' && got.ok === true && sent[0].url === URL_ && sent[0].init.body === given.body && sent[0].init.method === 'POST'
      && sent[0].init.headers['anthropic-version'] === '2023-06-01' && sent[0].init.headers['Content-Type'] === 'application/json' && JSON.stringify(given) === before && same(words, ['credit']), [keysOf(sent), words]);
  }

  // -- the refusals of the credit key
  for (const [label, status, message, park, type] of REFUSALS) {
    fresh();
    const words = [];
    const sent = provider((key) => (key === 'credit' ? [status, message, type] : 200));
    timers.n = 0;
    globalThis.setTimeout = (...a) => { timers.n += 1; return realTimeout(...a); };
    const got = await K.withServedKeyLog((w) => words.push(w), () => K.anthropicFetch(URL_, initOf()));
    globalThis.setTimeout = realTimeout;
    row('U5 ' + label + ': the same call goes out again at once under the main key and its answer comes back (no timer, the same body); the word is main',
      keysOf(sent) === 'credit main' && sent[0].init.body === sent[1].init.body && got.ok === true && timers.n === 0 && same(words, ['main']), [keysOf(sent), words, timers.n]);
    clock += park - 1;
    const rest = provider(() => 200);
    await K.anthropicFetch(URL_, initOf());
    row('U6 ' + label + ': the credit key rests for ' + (park / MINUTE) + ' minute(s): until then a call goes straight to the main key', keysOf(rest) === 'main', keysOf(rest));
    clock += 1;
    const again = provider(() => 200);
    await K.anthropicFetch(URL_, initOf());
    row('U7 ' + label + ': then the credit key is tried again', keysOf(again) === 'credit', keysOf(again));
  }
  {
    fresh();
    // two calls in flight: one ends on the exhausted credit, the other on a rate limit that arrives after it
    provider((key) => (key === 'credit' ? [400, EXHAUSTED] : 200));
    let release = null;
    const held = new Promise((r) => { release = r; });
    const slow = K.anthropicFetch(URL_, initOf(), { fetchImpl: async (url, init) => { if (keyOf(init) === 'credit') { await held; return reply(429); } return reply(200); } });
    await K.anthropicFetch(URL_, initOf());
    release();
    await slow;
    clock += 2 * MINUTE;
    const sent = provider(() => 200);
    await K.anthropicFetch(URL_, initOf());
    row('U8 a rate limit that arrives late does not shorten the rest an exhausted credit began', keysOf(sent) === 'main', keysOf(sent));
  }

  for (const status of [401, 402, 403, 429]) {
    fresh();
    let read = 0; let gone = 0;
    const dead = () => { read += 1; return new Promise(() => {}); };  // a body that never arrives
    globalThis.fetch = async (url, init) => (keyOf(init) === 'credit' ? { ok: false, status, headers: {}, text: dead, json: dead, body: { cancel: async () => { gone += 1; throw new Error('x'); } } } : reply(200));
    const got = await K.anthropicFetch(URL_, initOf());
    row('U8b a ' + status + ' moves the call by its status: not a byte of the refused reply is read, and it is let go', got.ok === true && read === 0 && gone === 1, [read, gone]);
  }

  // -- what does not move a call
  for (const [label, step] of [['another 400', [400, 'messages: text content blocks must be non-empty ' + SAID]], ['a 400 whose body is not JSON', 'page'], ['the spent-credit sentence under another word than invalid_request_error', [400, EXHAUSTED, 'api_error']], ['a 404', 404], ['a 413', 413], ['a 500', 500], ['a 529', 529]]) {
    fresh();
    const status = step === 'page' ? 400 : Array.isArray(step) ? step[0] : step;
    const sent = step === 'page' ? [] : provider(() => step);
    if (step === 'page') globalThis.fetch = async (url, init) => { sent.push({ key: keyOf(init) }); return { ok: false, status: 400, headers: {}, text: async () => '<html>credit balance is too low</html>', json: async () => { throw new SyntaxError('x'); } }; };
    const got = await K.anthropicFetch(URL_, initOf());
    const next = provider(() => 200);
    await K.anthropicFetch(URL_, initOf());
    row('U9 ' + label + ' under the credit key: one send, it comes back with its status and its closed word, the credit key is not parked',
      keysOf(sent) === 'credit' && got.ok === false && got.status === status && (step === 'page' ? (await got.json()).error.type === '' : (await got.json()).error.type === (Array.isArray(step) && step[2] ? step[2] : TYPES[status])) && keysOf(next) === 'credit', [keysOf(sent), keysOf(next)]);
  }
  {
    fresh();
    const sent = provider(() => 'throw');
    let thrown = null;
    try { await K.anthropicFetch(URL_, initOf()); } catch (e) { thrown = e; }
    const next = provider(() => 200);
    await K.anthropicFetch(URL_, initOf());
    row('U10 a connection that fails under the credit key: one send, the fetch\'s own error, no parking', keysOf(sent) === 'credit' && !!thrown && thrown.message === 'fetch failed' && keysOf(next) === 'credit', keysOf(sent));
  }

  // -- text on the reader's page
  {
    // the reply begins under the credit key, a first text reaches the page, and then the stream is lost
    fresh();
    const sent = [];
    let page = '';
    globalThis.fetch = async (url, init) => { sent.push({ key: keyOf(init) }); let n = 0; return { ok: true, status: 200, headers: {}, body: { getReader: () => ({ read: async () => { n += 1; if (n > 1) throw new TypeError('terminated'); return { done: false, value: 'the first sentence' }; } }) } }; };
    const got = await K.anthropicFetch(URL_, initOf());
    const reader = got.body.getReader();
    let lost = '';
    page += (await reader.read()).value;
    try { await reader.read(); } catch (e) { lost = e.message; }
    const next = provider(() => 200);
    await K.anthropicFetch(URL_, initOf());
    row('U11 text of the call reached the reader and its stream was then lost: the call is not sent again (one send), the loss is the caller\'s as it was, the credit key is not parked',
      keysOf(sent) === 'credit' && page === 'the first sentence' && lost === 'terminated' && keysOf(next) === 'credit', [keysOf(sent), lost]);
  }
  for (const [label, status, message, , type] of REFUSALS) {
    fresh();
    const sent = provider((key) => (key === 'credit' ? [status, message, type] : 529));
    const got = await K.anthropicFetch(URL_, initOf());
    row('U12 ' + label + ', and the main key answers 529: the caller is told the main key\'s 529 and nothing of the credit key\'s refusal; two sends, no third',
      keysOf(sent) === 'credit main' && got.ok === false && got.status === 529 && (await got.json()).error.type === 'overloaded_error', [keysOf(sent), got.status]);
  }
  {
    // the reader left while the credit key was being refused: fetch itself ends a call whose signal is aborted
    fresh();
    const gone = new AbortController();
    const sent = [];
    globalThis.fetch = async (url, init) => { if (init.signal.aborted) throw init.signal.reason; sent.push({ key: keyOf(init) }); gone.abort(); return reply(429); };
    let thrown = null;
    try { await K.anthropicFetch(URL_, initOf({ signal: gone.signal })); } catch (e) { thrown = e; }
    row('U13 a call whose reader left while it was being refused ends as an abandoned call ends today (AbortError), with no second send', keysOf(sent) === 'credit' && !!thrown && thrown.name === 'AbortError', [keysOf(sent), thrown && thrown.name]);
  }

  // -- nothing of the provider's message, nothing of a key
  {
    const out = [];
    const keep = { log: console.log, warn: console.warn, error: console.error, info: console.info };
    for (const level of Object.keys(keep)) console[level] = (...a) => out.push(a.map(String).join(' '));
    try {
      for (const step of [[400, EXHAUSTED], [400, SAID], [400, LIMIT_SET], [402, SAID], [400, SAID, 'billing_error'], [401, SAID], [403, SAID], [429, SAID], [500, SAID], [529, SAID]]) {
        fresh();
        provider(() => step);
        const got = await K.anthropicFetch(URL_, initOf());
        out.push(await textOf(got));
        out.push(JSON.stringify(got));
      }
    } finally { Object.assign(console, keep); }
    const all = out.join('\n');
    row('U14 both keys refused, every way: what comes back has the closed word and neither the message, nor a key, nor the request id; nothing is printed',
      all.includes('invalid_request_error') && !all.includes(SAID) && !all.includes(MAIN) && !all.includes(CREDIT) && !/credit balance|usage limits/i.test(all) && out.length === 20, all.slice(0, 200));
  }
  {
    fresh();
    const bad = CREDIT + '\u0007x';
    setKeys(MAIN, bad);
    const words = [];
    const sent = provider(() => 200);
    await K.withServedKeyLog((w) => words.push(w), () => K.anthropicFetch(URL_, initOf()));
    row('U15 a credit key no header can carry (the platform\'s error would quote it) is never sent: the main key serves, and the word says so', keysOf(sent) === 'main' && same(words, ['main']), [keysOf(sent), words]);
    setKeys(MAIN, '  ' + CREDIT + '\n');
    const trimmed = provider(() => 200);
    await K.anthropicFetch(URL_, initOf());
    row('U16 white space around the pasted key is not part of it', keysOf(trimmed) === 'credit', keysOf(trimmed));
    setKeys(MAIN, CREDIT);
  }
  {
    fresh();
    const words = [];
    provider((key) => (key === 'credit' ? 500 : 500));
    await K.withServedKeyLog((w) => words.push(w), () => K.anthropicFetch(URL_, initOf()));
    row('U17 a call nobody answered gives no word', words.length === 0, words);
    const own = [];
    await K.anthropicFetch(URL_, initOf(), { fetchImpl: async (url, init) => { own.push(keyOf(init)); return reply(200); } });
    row('U18 a caller\'s own transport is the one used, under the credit key', same(own, ['credit']), own);
  }
  Date.now = realNow;
  globalThis.fetch = realFetch;
  return rows;
}

// ---------------------------------------------------------------------------------------------------------------- S
/** api/ and lib/ as {rel: source}. */
function serverFiles() {
  const out = {};
  const walk = (dir) => { for (const e of fs.readdirSync(path.join(REPO, dir), { withFileTypes: true })) {
    const rel = dir + '/' + e.name;
    if (e.isDirectory()) walk(rel);
    else if (/\.(?:js|cjs|mjs|ts)$/.test(e.name)) out[rel] = fs.readFileSync(path.join(REPO, rel), 'utf8');
  } };
  walk('api'); walk('lib');
  for (const rel of ['middleware.ts']) if (fs.existsSync(path.join(REPO, rel))) out[rel] = fs.readFileSync(path.join(REPO, rel), 'utf8');
  return out;
}
const code = (src) => src.split('\n').filter((line) => !/^\s*(?:\/\/|\*|\/\*)/.test(line)).join('\n');
const READ_RE = /\benv\b\s*(?:\?\.|\.|\[\s*['"`]|\?\.\[\s*['"`])\s*ANTHROPIC_API_KEY\w*|\{[^{}]*\bANTHROPIC_API_KEY\w*\b[^{}]*\}\s*=/g;
const SEND_RE = /([\w$.]+|\))\s*\(\s*(?:ANTHROPIC_URL|(?:\w+\.)?providerUrl|['"`]https:\/\/api\.anthropic\.com[^'"`]*['"`])\s*,/g;
const THROUGH = new Set(['anthropicFetch', 'providerFetch', 'provider.fetch']);
/** Every key read and every send that does not pass through the module, and how many do. */
function sweep(files) {
  const reads = []; const sends = []; const bare = []; const through = {};
  for (const [rel, src] of Object.entries(files)) {
    if (rel === MODULE) continue;
    const text = code(src);
    for (const m of text.match(READ_RE) || []) reads.push(rel + ': ' + m.replace(/\s+/g, ' ').slice(0, 60));
    for (const m of text.matchAll(SEND_RE)) { if (THROUGH.has(m[1])) through[rel] = (through[rel] || 0) + 1; else sends.push(rel + ': ' + m[1]); }
    // a file that speaks to Anthropic at all calls no platform fetch of its own
    if (/ANTHROPIC_URL|providerUrl|api\.anthropic\.com|PLAIN_PROVIDER/.test(text)) {
      for (const m of text.match(/(?<![\w$.])fetch\s*\(|globalThis\.fetch\s*\)?\s*\(/g) || []) bare.push(rel + ': ' + m);
    }
  }
  return { reads, sends, bare, through };
}

(async () => {
  for (const k of Object.keys(process.env)) if (/^(?:KV_REST|UPSTASH)/.test(k)) delete process.env[k];
  const K = await esm(MODULE);

  console.log('\n=== U. THE MODULE ALONE (' + MODULE + ') ===');
  for (const [name, cond, detail] of await unitRows(K)) ok(name, cond, detail);
  ok('U19 the two rests are 30 minutes and 1 minute', K.CREDIT_PARK_REFUSED_MS === 30 * MINUTE && K.CREDIT_PARK_LIMITED_MS === MINUTE);

  // -------------------------------------------------------------------------------------------------------------- P
  console.log('\n=== P. UNDER lib/provider-call.js: ITS OWN RETRY IS WHAT IT WAS ===');
  const PC = await esm('lib/provider-call.js');
  PC.__setProviderRetryPauseForTest(0);
  const fresh = () => { clock += 3 * 60 * MINUTE; Date.now = () => clock; };
  const keysOf = (sent) => sent.map((s) => s.key).join(' ');
  for (const status of [500, 529]) {
    fresh(); setKeys(MAIN, CREDIT);
    const sent = provider(() => status);
    const got = await PC.providerFetch(URL_, initOf());
    ok('P1 a ' + status + ' under the credit key is tried once more, under the same key, and comes back as ' + status + ' with its closed word', keysOf(sent) === 'credit credit' && got.status === status && got.providerType === TYPES[status], keysOf(sent));
  }
  {
    fresh();
    const sent = provider(() => 'throw');
    let thrown = null;
    try { await PC.providerFetch(URL_, initOf()); } catch (e) { thrown = e; }
    ok('P2 a connection that fails is tried once more, then rejects marked `connection`', keysOf(sent) === 'credit credit' && same(PC.providerFailureOf(thrown), { status: 0, type: 'connection' }), keysOf(sent));
    fresh();
    const other = provider(() => [400, SAID]);
    const got = await PC.providerFetch(URL_, initOf());
    ok('P3 another 400 is asked once, under the credit key', keysOf(other) === 'credit' && got.status === 400 && got.providerType === 'invalid_request_error', keysOf(other));
  }
  for (const [label, status, message, , type] of REFUSALS) {
    for (const [how, options] of [['a caller that allows a second try', {}], ['a caller that allows none', { retry: false }], ['a caller with text already on the reader\'s page', { retry: () => false }]]) {
      fresh();
      const sent = provider((key) => (key === 'credit' ? [status, message, type] : 200));
      const got = await PC.providerFetch(URL_, initOf(), options);
      ok('P4 ' + label + ', the main key healthy, ' + how + ': the layer above sees a success and no failure; two sends', keysOf(sent) === 'credit main' && got.ok === true && got.status === 200 && got.providerType === undefined, keysOf(sent));
    }
    fresh();
    let asked = 0;
    const spent = provider((key, nth) => (key === 'credit' ? [status, message, type] : (nth === 2 ? 529 : 200)));
    const after = await PC.providerFetch(URL_, initOf(), { retry: () => { asked += 1; return true; } });
    ok('P5 ' + label + ', then a 529 from the main key: the one retry was not spent by the move -- it runs on the main key as it does today, and is answered', keysOf(spent) === 'credit main main' && after.ok === true && asked === 1, [keysOf(spent), asked]);
  }
  {
    fresh();
    const sent = provider((key) => (key === 'credit' ? 429 : 529));
    const got = await PC.providerFetch(URL_, initOf());
    ok('P6 the credit key limited and the main key overloaded twice: the main key gets the one more try it always got and no other, and the failure told is the main key\'s', keysOf(sent) === 'credit main main' && got.status === 529 && got.providerType === 'overloaded_error', keysOf(sent));
    fresh(); setKeys(MAIN, undefined);
    const unset = provider(() => 429);
    await PC.providerFetch(URL_, initOf());
    ok('P7 the credit key unset, a 429: tried once more under the main key, as before', keysOf(unset) === 'main main', keysOf(unset));
    setKeys(MAIN, CREDIT);
  }

  // -------------------------------------------------------------------------------------------------------------- C
  console.log('\n=== C. EACH MODULE THAT SENDS A CALL BY ITSELF ===');
  const LANG = await esm('lib/lang/model.js');
  const LEDGER = await esm('lib/ledger/model.js');
  const RERANK = await esm('lib/rerank/index.js');
  const SORTER = await esm('lib/front-sorter.js');
  const PLAN = await esm('lib/request-plan.js');
  const CONSENT = await esm('lib/ai-consent.js');
  const TASHKEEL = (await esm('api/tashkeel.js')).default;
  const budget = { canAffordModelCall: () => true, remainingMs: () => 5000, spend() {} };
  const tashkeel = async () => {
    const res = { statusCode: 0, status(c) { this.statusCode = c; return this; }, setHeader() { return this; }, json(o) { this.body = o; return this; }, end() { return this; } };
    await TASHKEEL({ method: 'POST', headers: { 'x-real-ip': '10.64.0.1', [CONSENT.AI_CONSENT_HEADER]: CONSENT.AI_CONSENT_VERSION }, body: { text: 'fine' } }, res);
    return res.body;
  };
  const messages = [{ role: 'user', content: 'a question' }];
  const CALLERS = [
    ['the translator (lib/lang/model.js)', async () => (await LANG.callTranslator({ system: 's', user: 'u' })).ok === true],
    ['the ledger (lib/ledger/model.js)', async () => (await LEDGER.callModel({ system: 's', user: 'u', budget, purpose: 'p' })).ok === true],
    ['the sorter\'s plain provider (lib/front-sorter.js)', async () => !(await SORTER.startSorter({ messages, providerUrl: URL_, headers: initOf().headers, timeoutMs: 5000 }).promise).provider],
    ['the reading\'s plain provider (lib/request-plan.js)', async () => (await PLAN.startReading({ messages, providerUrl: URL_, headers: initOf().headers, timeoutMs: 5000 }).promise).state === 'unparsable'],
    ['tashkeel (api/tashkeel.js)', async () => (await tashkeel()).code === undefined],
    ['the reranker (lib/rerank/index.js)', async () => { try { await RERANK.createReranker({ provider: 'anthropic-pointwise', env: { [ENV_MAIN]: MAIN, [ENV_CREDIT]: process.env[ENV_CREDIT] } })('q', [{ id: 'a', text: 't' }]); } catch (e) { return e.message === 'RERANK_RESPONSE_INVALID'; } return false; }],
  ];
  for (const [label, call] of CALLERS) {
    fresh(); setKeys(MAIN, undefined);
    const unset = provider(() => 200);
    const a = await call();
    fresh(); setKeys(MAIN, CREDIT);
    const healthy = provider(() => 200);
    const b = await call();
    fresh();
    const moved = provider((key) => (key === 'credit' ? [400, EXHAUSTED] : 200));
    const c = await call();
    ok('C1 ' + label + ': unset, the main key alone; healthy, the credit key; exhausted, the same call under the main key -- answered each time',
      a && b && c && keysOf(unset) === 'main' && keysOf(healthy) === 'credit' && keysOf(moved) === 'credit main' && moved[0].init.body === moved[1].init.body && unset[0].init.body === healthy[0].init.body, [a, b, c, keysOf(unset), keysOf(healthy), keysOf(moved)]);
  }
  {
    fresh();
    const said = [];
    const keep = { error: console.error, warn: console.warn, log: console.log };
    for (const level of Object.keys(keep)) console[level] = (...a) => said.push(a.map(String).join(' '));
    let body = null;
    try { provider((key) => (key === 'credit' ? [400, EXHAUSTED] : [400, SAID])); body = await tashkeel(); } finally { Object.assign(console, keep); }
    const all = said.join('\n') + JSON.stringify(body);
    const own = said.filter((l) => l.startsWith('[tashkeel]'));
    ok('C2 tashkeel, both keys refused: the original text goes back, the log keeps the status and the closed word, and neither the provider\'s message nor a key',
      body && body.text === 'fine' && own.length === 1 && all.includes('upstream 400') && all.includes('invalid_request_error') && !all.includes(SAID) && !all.includes(MAIN) && !all.includes(CREDIT) && !/credit balance/i.test(all), own);
  }

  // -------------------------------------------------------------------------------------------------------------- H
  console.log('\n=== H. THE REAL HANDLER (api/ask.js) ===');
  const EXPECTED = JSON.parse(fs.readFileSync(path.join(REPO, 'fixtures', 'request-plan-expected.json'), 'utf8'));
  const byId = Object.fromEntries(EXPECTED.items.map((item) => [item.id, item]));
  const BW = await esm('lib/before-writing-v2.js');
  const handler = (await esm('api/ask.js')).default;
  const FC = await esm('lib/fatwa-contract.js');
  const REDIS = await esm('lib/ledger/redis.js');
  const DAYCAP = await esm('lib/daycap.js');
  const FLAG = await esm('lib/ledger/flag.js');
  const LEGACY = await esm('lib/legacy-policy-flag.js');
  try { const E = await esm('lib/encyclopedia.js'); for (let i = 0; i < 40 && !E.encyclopediaReady(); i += 1) { try { await E.warmEncyclopedia(); } catch { /* cold */ } } } catch { /* none */ }
  const WRITER_TEXT = byId.B21.ideal.parts[0].name + '.';
  const ENV = ['BEFORE_WRITING_V2', 'FREE_BRAIN_V1', 'STREAM_V1', 'TAKHRIJ_V1', 'SHAMELA_BRAIN', 'SEARCH_API_TOKEN', 'LIB_QUOTE_V1', 'LIB_MUJAZ_V1', 'ENCYC_V1', 'DEPTH_FREE_TRIAL', 'RFC_V05_MODE',
    'RFC_V05_LEGACY_POLICY', 'LEDGER_RAG', 'VERCEL_ENV', 'VERCEL_URL', 'FOUNDER_SECRET', 'BRAVE_API_KEY', 'LIVE_WORLD_V2', 'BW2_CONTINUE', 'BW_FAST_MODEL', 'PROPHET_ASCRIPTION_BLOCK', 'FRONT_SORTER_V1',
    'REQUEST_PLAN_V1', 'REQUEST_PLAN_MODEL', 'MODEL_STANDARD', 'MODEL', ENV_MAIN, ENV_CREDIT];
  const saved = Object.fromEntries(ENV.map((k) => [k, process.env[k]]));
  const jsonResponse = (url, o, status = 200) => ({ ok: status >= 200 && status < 300, status, url: String(url), headers: { get: (h) => (String(h).toLowerCase() === 'content-type' ? 'application/json' : null) }, json: async () => o, text: async () => JSON.stringify(o) });
  const kindOf = (b) => (b.system === PLAN.REQUEST_PLAN_SYSTEM ? 'reading' : b.system === SORTER.FRONT_SORTER_SYSTEM ? 'sorter' : b.system === BW.BW2_JUDGE_SYSTEM ? 'judge' : b.stream ? 'stream' : b.tools ? 'round' : 'write');
  let seq = 0;
  /** One turn through the real handler. `does(kind, key, nthOfKind)`: 'ok', a status, or [status, message, word]. */
  async function drive(question, { credit = CREDIT /* null: not set */, does = () => 'ok', plan = '', sorter = 'RELIGIOUS', env = {}, streamError = false } = {}) {
    for (const k of ENV) delete process.env[k];
    setKeys(MAIN, credit === null ? undefined : credit);
    process.env.BRAVE_API_KEY = 'x';
    process.env.LEDGER_RAG = 'off';
    process.env.FREE_BRAIN_V1 = 'on';
    Object.assign(process.env, env);
    REDIS.__setRedisForTest(null);
    FLAG.__resetFlagCacheForTest();
    LEGACY.__resetLegacyFlagCacheForTest();
    const counts = new Map();
    DAYCAP.__setRedisForTest({ async mget(...keys) { return keys.map((k) => (counts.has(k) ? counts.get(k) : null)); }, async sismember() { return 0; },
      pipeline() { const ops = []; return { incr(k) { ops.push(() => { const n = (Number(counts.get(k)) || 0) + 1; counts.set(k, n); return n; }); }, expire() { ops.push(() => 1); }, async exec() { return ops.map((f) => f()); } }; } });
    const asked = {};
    const calls = [];
    globalThis.fetch = async (url, init) => {
      const u = String(url);
      if (u.startsWith(FC.FATWA_BASE)) {
        if (init && init.method === 'GET' && ['/api/v1/health', '/api/v1/scholars'].includes(new URL(u).pathname)) return jsonResponse(u, {}, 503);
        return jsonResponse(u, { ok: true, schemaVersion: FC.FATWA_SCHEMA, results: [], scholars: [], pagination: { total: 0 }, counts: { scholars: 0 } });
      }
      if (!u.includes('api.anthropic.com')) return u.includes('api.search.brave.com') ? jsonResponse(u, { web: { results: [] } }) : { ok: false, status: 404, url: u, headers: { get: () => 'text/html' }, text: async () => '', json: async () => ({}) };
      const b = JSON.parse(init.body);
      const kind = kindOf(b);
      const key = keyOf(init);
      asked[kind] = (asked[kind] || 0) + 1;
      calls.push({ kind, key, body: init.body });
      const step = does(kind, key, asked[kind]);
      if (step !== 'ok') return Array.isArray(step) ? reply(...step) : reply(step);
      const answer = (text, stop = 'end_turn') => jsonResponse(u, { content: [{ type: 'text', text }], stop_reason: stop, usage: { input_tokens: 1, output_tokens: 1 } });
      if (kind === 'reading') return answer(plan || 'I cannot.');
      if (kind === 'sorter') return answer(sorter);
      if (b.stream) {
        let done = false;
        const frames = [{ type: 'message_start', message: { usage: { input_tokens: 9 } } }, { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } }, { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: WRITER_TEXT } },
          { type: 'content_block_stop', index: 0 }, { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 7 } }, { type: 'message_stop' }].slice(0, streamError ? 4 : 6).concat(streamError ? [{ type: 'error', error: { type: 'overloaded_error', message: SAID } }] : []).map((f) => 'event: ' + f.type + '\ndata: ' + JSON.stringify(f) + '\n\n').join('');
        return { ok: true, status: 200, headers: { get: () => 'text/event-stream' }, text: async () => '', body: { getReader: () => ({ read: async () => { if (done) return { done: true, value: undefined }; done = true; return { done: false, value: new TextEncoder().encode(frames) }; }, releaseLock() {}, cancel: async () => {} }), cancel: async () => {} } };
      }
      return b.tools ? answer(WRITER_TEXT) : answer(JSON.stringify({ d: Object.fromEntries(Array.from({ length: 40 }, (_, i) => [String(i + 1), 1])) }));
    };
    const res = {
      writes: [], statusCode: 0, headers: {}, headersSent: false,
      status(c) { this.statusCode = c; return this; }, setHeader(k, v) { this.headers[String(k).toLowerCase()] = v; return this; }, getHeader(k) { return this.headers[String(k).toLowerCase()]; },
      flushHeaders() { this.headersSent = true; }, write(s) { this.headersSent = true; this.writes.push(String(s)); return true; }, end(s) { if (s) this.writes.push(String(s)); this.headersSent = true; return this; },
      json(o) { this.jsonBody = o; return this; }, once() { return this; }, on() { return this; }, removeListener() { return this; },
    };
    seq += 1;
    const req = { method: 'POST', headers: { 'x-murabbi-device': 'credit-key-guard-' + String(seq).padStart(4, '0'), 'x-real-ip': '10.64.1.' + seq, [CONSENT.AI_CONSENT_HEADER]: CONSENT.AI_CONSENT_VERSION },
      body: { messages: [{ role: 'user', content: question }], band: 'adult', age: 35 } };
    const logs = [];
    const keep = { log: console.log, warn: console.warn, error: console.error, info: console.info };
    for (const level of Object.keys(keep)) console[level] = (...a) => { logs.push(a.map((v) => (typeof v === 'string' ? v : v instanceof Error ? 'Error: ' + v.message : JSON.stringify(v))).join(' ')); };
    let crashed = '';
    try { await handler(req, res); } catch (e) { crashed = String(e && e.message || e); } finally { Object.assign(console, keep); }
    const frames = res.writes.join('').split('\n\n').map((block) => block.split('\n').find((l) => l.startsWith('data: '))).filter(Boolean).map((l) => { try { return JSON.parse(l.slice(6)); } catch { return null; } }).filter(Boolean);
    let text = '';
    for (const f of frames) { if (f.type === 'content_block_delta' && f.delta) text += f.delta.text || ''; if (f.type === 'ezik_replace') text = String(f.text || ''); }
    const record = req.__answerLog.record();
    const kinds = frames.filter((f) => f.type !== 'ezik_status').map((f) => f.type);
    const out = JSON.stringify([res.writes, res.jsonBody || null, logs, record]);
    return { crashed, calls, asked, text, kinds, logs, record, flags: record.flags || [], out, keyFlags: (record.flags || []).filter((f) => f.startsWith('key:')).sort() };
  }
  const clean = (turn) => ![MAIN, CREDIT, SAID].some((w) => turn.out.includes(w)) && !/credit balance|usage limits/i.test(turn.out);
  const lineHeads = (turn) => turn.logs.map((l) => l.split(' ')[0]).sort();
  const off = { REQUEST_PLAN_V1: 'off' };
  const keysIn = (turn) => [...new Set(turn.calls.map((c) => c.key))].sort().join(' ');
  const OLDER_Q = 'كم عدد سكان إندونيسيا؟';  // a worldly question: the frozen routes of a religious one need their own services
  for (const [label, q, env, sorter] of [['a religious turn', byId.B21.q, off, 'RELIGIOUS'], ['a worldly turn', byId.B21.q, off, 'WORLDLY'], ['the older route', OLDER_Q, { ...off, FREE_BRAIN_V1: 'off', BEFORE_WRITING_V2: 'off' }, 'WORLDLY']]) {
    fresh();
    const unset = await drive(q, { credit: null, env, sorter });
    ok('H1 ' + label + ', the credit key unset: every call under the main key, an answer, and no key flag in the answer log',
      unset.crashed === '' && unset.calls.length > 0 && keysIn(unset) === 'main' && unset.text.length > 8 && unset.keyFlags.length === 0, [unset.crashed, keysIn(unset), unset.keyFlags, unset.text.length]);
    fresh();
    const healthy = await drive(q, { env, sorter });
    ok('H2 ' + label + ', the credit healthy: every call under the credit key, the reader gets the same text and frames, the log says key:credit',
      healthy.crashed === '' && keysIn(healthy) === 'credit' && healthy.text === unset.text && same(healthy.kinds, unset.kinds) && healthy.calls.length === unset.calls.length && same(healthy.keyFlags, ['key:credit']) && same(lineHeads(healthy), lineHeads(unset)), [keysIn(healthy), healthy.keyFlags, healthy.text === unset.text]);
    for (const [what, status, message, , type] of REFUSALS) {
      fresh();
      const moved = await drive(q, { env, sorter, does: (kind, key) => (key === 'credit' ? [status, message, type] : 'ok') });
      const refused = moved.calls.filter((c) => c.key === 'credit');
      ok('H3 ' + label + ', ' + what + ': the refused call goes out again under the main key, the rest go straight there, the reader gets the same text and frames, the log says key:main, the console prints the same lines, and nothing of the message, a key or a failure word is anywhere',
        moved.crashed === '' && refused.length >= 1 && refused.every((r) => moved.calls.some((c) => c.key === 'main' && c.body === r.body)) && moved.calls.filter((c) => c.key === 'main').length === unset.calls.length
        && moved.text === unset.text && same(moved.kinds, unset.kinds) && same(moved.keyFlags, ['key:main']) && same(lineHeads(moved), lineHeads(unset)) && same(moved.flags.filter((f) => !f.startsWith('key:')).sort(), [...unset.flags].sort()) && clean(moved), [refused.length, moved.keyFlags, moved.text === unset.text, clean(moved)]);
      const parked = await drive(q, { env, sorter });
      ok('H4 ' + label + ', ' + what + ', the next turn: the credit key is resting, no call is made under it', keysIn(parked) === 'main' && same(parked.keyFlags, ['key:main']) && parked.text === unset.text, [keysIn(parked), parked.keyFlags]);
    }
    fresh();
    const unsetLost = await drive(q, { credit: null, env, sorter, does: () => [400, SAID] });
    fresh();
    const lost = await drive(q, { env, sorter, does: (kind, key) => (key === 'credit' ? [400, EXHAUSTED] : [400, SAID]) });
    ok('H5 ' + label + ', both keys refused: the reader gets what he gets today when the main key is refused, and no line, frame or record holds the message or a key',
      lost.crashed === '' && lost.text === unsetLost.text && same(lost.kinds, unsetLost.kinds) && same(lineHeads(lost), lineHeads(unsetLost)) && lost.keyFlags.length === 0 && clean(lost), [lost.text === unsetLost.text, lost.keyFlags, clean(lost)]);
  }
  {
    // a card of the server's is on the reader's page before the judge and the writer are asked (guards/provider-failure-guard.cjs D5)
    const b19 = byId.B19;
    const card = '<worship id="tayammum"></worship>';
    fresh();
    const unset = await drive(b19.q, { credit: null, plan: JSON.stringify(b19.ideal) });
    fresh();
    const turn = await drive(b19.q, { plan: JSON.stringify(b19.ideal), does: (kind, key) => (key === 'credit' && kind !== 'reading' ? 429 : 'ok') });
    const refused = turn.calls.filter((c) => c.key === 'credit' && c.kind !== 'reading');
    const main = turn.calls.filter((c) => c.key === 'main');
    ok('H6 a card already on the reader\'s page, and the credit key refuses the next call: nothing of that call had reached the page, so it is answered by the main key, once; the reader gets the card once and the text of the unset turn; the log names both keys',
      turn.crashed === '' && turn.text === unset.text && turn.text.split(card).length === 2 && refused.length === 1 && main.length > 0 && new Set(main.map((c) => c.body)).size === main.length
      && turn.calls.filter((c) => c.kind === 'reading').every((c) => c.key === 'credit') && same(turn.keyFlags, ['key:credit', 'key:main']), [turn.calls.map((c) => c.kind + ':' + c.key), turn.keyFlags, turn.text === unset.text]);
    // the writer's first text goes out, its stream ends on the provider's error: neither key is asked for that text again
    const env = { ...off, BW2_CONTINUE: 'off' };
    fresh();
    const cutUnset = await drive(byId.B21.q, { credit: null, env, streamError: true });
    fresh();
    const cutNow = await drive(byId.B21.q, { env, streamError: true });
    ok('H7 text of the writer\'s call arrived and its stream then ended on the provider\'s error: the call is not sent again under either key, and the turn is the unset one\'s',
      cutNow.crashed === '' && cutNow.asked.stream === 1 && cutUnset.asked.stream === 1 && cutNow.text === cutUnset.text && same(cutNow.kinds, cutUnset.kinds) && cutNow.calls.every((c) => c.key === 'credit') && clean(cutNow), [cutNow.asked, cutNow.text === cutUnset.text]);
    fresh();
    const other = await drive(byId.B21.q, { env, does: () => [400, SAID] });
    ok('H8 another 400 under the credit key: each call is asked once and never under the main key (the provider refused the request as sent), and the closed failure words are those of today',
      other.crashed === '' && other.calls.length > 0 && other.calls.every((c) => c.key === 'credit') && Object.values(other.asked).every((n) => n === 1) && other.logs.some((l) => l.includes('judge:400:invalid_request_error')) && clean(other), [other.asked, other.calls.map((c) => c.key)]);
    fresh();
    const tried = await drive(byId.B21.q, { env, does: (kind, key, nth) => (key === 'credit' ? [400, EXHAUSTED] : (kind === 'judge' && nth === 2 ? 529 : 'ok')) });
    const judge = tried.calls.filter((c) => c.kind === 'judge').map((c) => c.key);
    ok('H9 the credit spent, and the main key overloaded at that very call: the one retry runs on the main key as today and the reader gets the whole answer',
      tried.crashed === '' && tried.calls.filter((c) => c.kind === 'sorter').length + judge.length >= 3 && judge.filter((k) => k === 'main').length === (judge.includes('credit') ? 2 : judge.length) && tried.text.length > 8 && clean(tried), [judge, tried.calls.map((c) => c.kind + ':' + c.key)]);
  }
  for (const k of ENV) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }
  Date.now = realNow;
  globalThis.fetch = realFetch;

  // -------------------------------------------------------------------------------------------------------------- S
  console.log('\n=== S. NOTHING OUTSIDE THE MODULE ===');
  const files = serverFiles();
  const found = sweep(files);
  ok('S1 no file of api/ or lib/ reads an Anthropic key but ' + MODULE, found.reads.length === 0, found.reads);
  ok('S2 no file of api/ or lib/ sends to Anthropic but through it (or through providerFetch, which does)', found.sends.length === 0, found.sends);
  ok('S3 a file that speaks to Anthropic calls no platform fetch of its own', found.bare.length === 0, found.bare);
  const SEATS = ['api/ask.js', 'api/tashkeel.js', 'lib/provider-call.js', 'lib/free-brain/loop.js', 'lib/before-writing-v2.js', 'lib/front-sorter.js', 'lib/request-plan.js', 'lib/lang/model.js', 'lib/ledger/model.js', 'lib/rerank/index.js', 'lib/stored-deen.js', 'lib/hybrid-deen.js'];
  ok('S4 the sweep sees the seats it is about (it is not green because it found nothing)', same(Object.keys(found.through).sort(), [...SEATS].sort()), found.through);
  ok('S5 the module prints nothing', !/console\s*\./.test(code(files[MODULE])));
  console.log('  INFO  sends through the module, by file: ' + Object.entries(found.through).map(([f, n]) => f + ' ' + n).join(' | '));

  // -------------------------------------------------------------------------------------------------------------- M
  console.log('\n=== M. MUTANTS ===');
  const source = files[MODULE];
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'credit-key-guard-'));
  const mutants = [
    ['the spent-credit sentence is not recognised', '\\bcredit balance (?:is )?too low\\b|', ''],
    ['the spend limit\'s sentence is not recognised', '|\\breached your specified (?:workspace )?API usage limits\\b', ''],
    ['a workspace\'s spend limit is not recognised', '(?:workspace )?API', 'API'],
    ['every 400 moves the call', " && EXHAUSTED_RE.test(String(message || ''))", ''],
    ['the sentence is taken under any word', " && type === 'invalid_request_error'", ''],
    ['the word billing_error does not move', "type === 'billing_error' || ", ''],
    ['a 401 does not move', 'status === 401 || ', ''],
    ['a 402 is not decided by its status', 'status === 402 || ', ''],
    ['a 403 does not move', ' || status === 403 ?', ' ?'],
    ['a 429 does not move', 'status === 429 ? CREDIT_PARK_LIMITED_MS : 0', '0'],
    ['a 5xx moves', 'status === 429 ?', 'status === 429 || status >= 500 ?'],
    ['a limit rests thirty minutes', 'CREDIT_PARK_LIMITED_MS = 60 * 1000', 'CREDIT_PARK_LIMITED_MS = 30 * 60 * 1000'],
    ['a spent credit rests one minute', 'CREDIT_PARK_REFUSED_MS = 30 * 60 * 1000', 'CREDIT_PARK_REFUSED_MS = 60 * 1000'],
    ['nothing is parked', 'parkedUntil = Math.max(parkedUntil, Date.now() + rest);', ''],
    ['a late limit shortens the rest', 'Math.max(parkedUntil, Date.now() + rest)', 'Date.now() + rest'],
    ['the body of a refusal the status decides is read', 'let rest = restByStatus(first.status);', 'await first.text(); let rest = restByStatus(first.status);'],
    ['the refused reply is not let go', 'const gone = first.body &&', 'const gone = false &&'],
    ['the credit key\'s refusal reaches the caller', 'parkedUntil = Math.max(parkedUntil, Date.now() + rest);', "parkedUntil = Math.max(parkedUntil, Date.now() + rest); return closedReply(first, '');"],
    ['another refusal moves the call too', 'if (!rest) return closedReply(first, body);', ''],
    ['the credit key is not put in the header', "'x-api-key': credit.key", "'x-api-key': init.headers['x-api-key']"],
    ['the main key\'s refusal comes back with its message', 'return closedReply(reply, await bodyOf(reply));', 'return reply;'],
    ['the credit key\'s refusal comes back with its message', 'return closedReply(first, body);', 'return { ...first, text: async () => body };'],
    ['a blank credit key is taken as one', "if (!key || key === String(mainOf(env) || '').trim()) return null;", ''],
    ['a key no header can carry is sent', 'credit.usable && ', ''],
    ['the words are exchanged', "served('credit'); return first;", "served('main'); return first;"],
  ];
  let n = 0;
  for (const [name, from, to] of mutants) {
    const seats = source.split(from).length - 1;
    if (!ok('M precondition: the seam is there once: ' + name, seats === 1, seats)) continue;
    n += 1;
    const file = path.join(dir, 'm' + n + '.mjs');
    fs.writeFileSync(file, source.split(from).join(to), 'utf8');
    let red = [];
    const K2 = await import(pathToFileURL(file).href);
    try { red = (await Promise.race([unitRows(K2), new Promise((r) => { setTimeout(() => r([['hung', false]]), 4000); })])).filter(([, cond]) => !cond).map(([rowName]) => rowName.split(' ')[0]); } catch (e) { red = ['threw ' + e.message]; }
    Date.now = realNow; globalThis.fetch = realFetch;
    ok('M KILLED: ' + name, red.length > 0, 'the mutant survived');
  }
  const plant = (rel, line) => sweep({ ...files, [rel]: files[rel] + '\n' + line + '\n' });
  ok('M KILLED: a key read of its own in api/ask.js', plant('api/ask.js', 'const k = process.env.' + ENV_MAIN + ';').reads.length === 1);
  ok('M KILLED: a destructured key read in lib/retrieve.js', plant('lib/retrieve.js', 'const { ' + ENV_CREDIT + ' } = process.env;').reads.length === 1);
  ok('M KILLED: a bracketed key read', plant('lib/retrieve.js', 'const k = env[\'' + ENV_MAIN + '\'];').reads.length === 1);
  ok('M KILLED: a plain fetch to Anthropic in api/ask.js', (() => { const s = plant('api/ask.js', 'await fetch(ANTHROPIC_URL, {});'); return s.sends.length === 1 && s.bare.length === 1; })());
  ok('M KILLED: a send to the literal address in a file that had none', plant('lib/retrieve.js', "await globalThis.fetch('https://api.anthropic.com/v1/messages', {});").sends.length === 1);
  ok('M KILLED: the old plain provider back in lib/front-sorter.js', plant('lib/front-sorter.js', 'const P = { fetch: (url, init) => fetch(url, init) };').bare.length === 1);
  fs.rmSync(dir, { recursive: true, force: true });

  PC.__setProviderRetryPauseForTest(null);
  for (const [k, v] of Object.entries(savedEnv)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  console.log('\n' + (failures ? 'FAILED' : 'PASSED') + ': ' + (checks - failures) + '/' + checks + ' checks');
  process.exit(failures ? 1 : 0);
})().catch((error) => { Date.now = realNow; console.error('GUARD THREW: ' + ascii(error && error.stack ? error.stack : String(error))); process.exit(1); });
