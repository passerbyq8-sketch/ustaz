// guards/credit-key-guard.cjs -- ORDER CREDIT-KEY (2026-12-17): THE CREDIT KEY SERVES FIRST, THE MAIN KEY CATCHES WHAT IT REFUSES.
//
// lib/provider-key.js is the one place that reads an Anthropic key and sends a call to Anthropic. What is proved here, with no network
// and no real key:
//   U  the module alone: unset it is a pass-through; a healthy credit key serves; ANY 4xx of the credit key moves the same call to the
//      main key at once, whatever its words, and the key then rests (spent or refused 30 minutes; a limit 1; a 404 not at all; any
//      other 4xx 5 minutes, if the main key served that call); 500, 529 and a failed connection are handed on as they came; the main
//      key's reply is fetch's own object, unread; a reply that has begun is never asked for twice; the module prints and keeps nothing
//   P  under lib/provider-call.js, the layer above: it never sees a 4xx of the credit key, its one retry is what it was, and a call
//      both keys refuse reads to the byte as it reads with the variable unset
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
const SAID = ['PROVIDER', 'SAID', 'SO'].join('-');            // in the messages of the main key's refusals
const SAID_CREDIT = ['CREDIT', 'REFUSED', 'SO'].join('-');    // in the messages of the credit key's refusals
const ENV_MAIN = 'ANTHROPIC_API_KEY';
const ENV_CREDIT = ENV_MAIN + '_CREDIT';
const URL_ = 'https://api.anthropic.com/v1/messages';
// the provider's own sentences, as its documentation gives them, and what this guard adds to find them again
const EXHAUSTED = 'Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits. ' + SAID_CREDIT;
const LIMIT_SET = 'You have reached your specified API usage limits. You will regain access on 2027-01-01 at 00:00 UTC. ' + SAID_CREDIT;
const LIMIT_SPACE = 'You have reached your specified workspace API usage limits. ' + SAID_CREDIT;
// a spent credit in words the module does not know
const UNKNOWN_WORDS = 'The balance of this account is too low to make API requests. ' + SAID_CREDIT;
const MINUTE = 60 * 1000;
const TYPES = { 400: 'invalid_request_error', 401: 'authentication_error', 402: 'billing_error', 403: 'permission_error', 404: 'not_found_error', 413: 'request_too_large', 429: 'rate_limit_error', 500: 'api_error', 529: 'overloaded_error' };
const errorBody = (status, message, type) => JSON.stringify({ type: 'error', error: { type: type || TYPES[status] || 'api_error', message: message || SAID }, request_id: 'req_' + SAID });
const reply = (status, message, type) => {
  const body = status === 200 ? '{"content":[{"type":"text","text":"fine"}],"stop_reason":"end_turn","usage":{"output_tokens":1}}' : errorBody(status, message, type);
  return { ok: status === 200, status, headers: { get: () => null }, text: async () => body, json: async () => JSON.parse(body) };
};
// [what, status, message, how long the credit key rests once the main key has served the call, the error word where it is not the status's own]
const REFUSALS = [['the 400 of a spent credit', 400, EXHAUSTED, 30 * MINUTE], ['a 402', 402, SAID_CREDIT, 30 * MINUTE], ['the word billing_error under a 400', 400, SAID_CREDIT, 30 * MINUTE, 'billing_error'],
  ['the word billing_error under a 409', 409, SAID_CREDIT, 30 * MINUTE, 'billing_error'],
  ['the 400 of a spend limit the organisation set', 400, LIMIT_SET, 30 * MINUTE], ['the 400 of a workspace\'s spend limit', 400, LIMIT_SPACE, 30 * MINUTE],
  ['a 401', 401, SAID_CREDIT, 30 * MINUTE], ['a 403', 403, SAID_CREDIT, 30 * MINUTE], ['a 429', 429, SAID_CREDIT, MINUTE],
  ['a spent credit in words that are on no list', 400, UNKNOWN_WORDS, 5 * MINUTE], ['another 400', 400, 'messages: text content blocks must be non-empty ' + SAID_CREDIT, 5 * MINUTE],
  ['a 413', 413, SAID_CREDIT, 5 * MINUTE], ['a 422', 422, SAID_CREDIT, 5 * MINUTE], ['a 404', 404, SAID_CREDIT, 0]];
/** Does the credit key rest after this refusal whatever the main key then says? (the others rest only once it has served the call) */
const ownFault = (park) => park === 30 * MINUTE || park === MINUTE;

const realNow = Date.now;
const realFetch = globalThis.fetch;
const realWarn = console.warn;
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
  // the refused body is read beside the second send and nothing waits for it: let that reading end before the clock moves or the next call starts
  const settled = () => new Promise((r) => { setImmediate(r); });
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
    await settled();
    row('U5 ' + label + ': the same call goes out again at once under the main key and its answer comes back (no timer, the same body); the word is main',
      keysOf(sent) === 'credit main' && sent[0].init.body === sent[1].init.body && got.ok === true && timers.n === 0 && same(words, ['main']), [keysOf(sent), words, timers.n]);
    if (!park) {
      const at = provider(() => 200);
      await K.anthropicFetch(URL_, initOf());
      row('U6 ' + label + ': the credit key does not rest (the main key served the call): the next call tries it', keysOf(at) === 'credit', keysOf(at));
      continue;
    }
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
    await settled();
    release();
    await slow;
    clock += 2 * MINUTE;
    const sent = provider(() => 200);
    await K.anthropicFetch(URL_, initOf());
    row('U8 a rate limit that arrives late does not shorten the rest an exhausted credit began', keysOf(sent) === 'main', keysOf(sent));
  }

  for (const status of [401, 402, 403, 404, 429]) {
    fresh();
    let read = 0; let gone = 0;
    const dead = () => { read += 1; return new Promise(() => {}); };  // a body that never arrives
    globalThis.fetch = async (url, init) => (keyOf(init) === 'credit' ? { ok: false, status, headers: {}, text: dead, json: dead, body: { cancel: async () => { gone += 1; throw new Error('x'); } } } : reply(200));
    const got = await K.anthropicFetch(URL_, initOf());
    row('U8b a ' + status + ' is decided by its status: not a byte of the refused reply is read, and it is let go', got.ok === true && read === 0 && gone === 1, [read, gone]);
  }
  {
    // the move waits for nothing: a 400 whose body never arrives, then one whose body is a gateway's page
    fresh();
    const bodies = [() => new Promise(() => {}), async () => '<html>credit balance is too low</html>', async () => { throw new TypeError('terminated'); }, () => { throw new TypeError('used'); }];
    const seen = [];
    for (const body of bodies) {
      fresh();
      globalThis.fetch = async (url, init) => (keyOf(init) === 'credit' ? { ok: false, status: 400, headers: {}, text: body } : reply(200));
      const got = await K.anthropicFetch(URL_, initOf());
      await settled();
      clock += 5 * MINUTE - 1;
      const rest = provider(() => 200);
      await K.anthropicFetch(URL_, initOf());
      clock += 1;
      const again = provider(() => 200);
      await K.anthropicFetch(URL_, initOf());
      seen.push([got.ok, keysOf(rest), keysOf(again)]);
    }
    row('U8c a 400 whose body never arrives, is no JSON, breaks off or cannot be read: the call moves all the same and waits for nothing; 5 minutes of rest', seen.every((x) => same(x, [true, 'main', 'credit'])), seen);
  }

  // -- what is handed on as it came
  for (const status of [500, 503, 529]) {
    fresh();
    let read = 0;
    const own = { ok: false, status, headers: {}, text: async () => { read += 1; return ''; }, json: async () => { read += 1; return {}; } };
    const sent = [];
    globalThis.fetch = async (url, init) => { sent.push({ key: keyOf(init) }); return own; };
    const got = await K.anthropicFetch(URL_, initOf());
    const next = provider(() => 200);
    await K.anthropicFetch(URL_, initOf());
    row('U9 a ' + status + ' under the credit key: one send, the provider\'s own response object handed on unread, no rest', keysOf(sent) === 'credit' && got === own && read === 0 && keysOf(next) === 'credit', [keysOf(sent), read, keysOf(next)]);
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
  for (const [label, status, message, park, type] of REFUSALS) {
    for (const main of [400, 529]) {
      fresh();
      let read = 0;
      const own = { ok: false, status: main, headers: {}, text: async () => { read += 1; return ''; }, json: async () => { read += 1; return {}; } };
      const sent = [];
      globalThis.fetch = async (url, init) => { const key = keyOf(init); sent.push({ key }); return key === 'credit' ? reply(status, message, type) : own; };
      const got = await K.anthropicFetch(URL_, initOf());
      await settled();
      const next = provider(() => 200);
      await K.anthropicFetch(URL_, initOf());
      row('U12 ' + label + ', and the main key answers ' + main + ': the caller gets the main key\'s own response object, unread; two sends, no third; ' + (ownFault(park) ? 'the credit key rests' : 'no rest, for the main key did not serve the call either'),
        keysOf(sent) === 'credit main' && got === own && read === 0 && keysOf(next) === (ownFault(park) ? 'main' : 'credit'), [keysOf(sent), got.status, read, keysOf(next)]);
    }
  }
  {
    // the platform's own Response: the refusal of the main key, to the byte
    const bytes = Uint8Array.from([0x7b, 0x22, 0x65, 0x22, 0x3a, 0xff, 0x00, 0x0a, 0x7d, 0x20]);
    const refusal = () => new Response(bytes, { status: 400, statusText: 'Bad Request', headers: { 'content-type': 'application/json', 'request-id': 'req_1', 'x-should-retry': 'false' } });
    const taken = async (credit) => {
      fresh(); setKeys(MAIN, credit);
      const sent = [];
      globalThis.fetch = async (url, init) => { const key = keyOf(init); sent.push({ key }); return key === 'credit' ? new Response(errorBody(400, SAID_CREDIT), { status: 400 }) : refusal(); };
      const got = await K.anthropicFetch(URL_, initOf());
      return { keys: keysOf(sent), reply: JSON.stringify([got.ok, got.status, got.statusText, [...got.headers], got.bodyUsed, [...new Uint8Array(await got.arrayBuffer())]]) };
    };
    const unset = await taken(undefined);
    const now = await taken(CREDIT);
    row('U12b a 400 from both keys: the main key\'s reply arrives as it does with the variable unset -- status, headers and body, byte for byte, unread', unset.keys === 'main' && now.keys === 'credit main' && now.reply === unset.reply && now.reply.includes('255'), [now.reply, unset.reply]);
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

  // -- the module prints nothing and hands on nothing of the credit key's refusal
  {
    const printed = [];
    const back = [];
    const keep = { log: console.log, warn: console.warn, error: console.error, info: console.info, debug: console.debug };
    for (const level of Object.keys(keep)) console[level] = (...a) => printed.push(a.map(String).join(' '));
    const words = [];
    try {
      for (const [, status, message, , type] of REFUSALS) {
        for (const main of [200, 400, 529]) {
          fresh();
          provider((key) => (key === 'credit' ? [status, message, type] : (main === 200 ? 200 : [main, SAID])));
          const got = await K.withServedKeyLog((w) => words.push(w), () => K.anthropicFetch(URL_, initOf()));
          back.push(await textOf(got));
        }
      }
    } finally { Object.assign(console, keep); }
    const all = back.join('\n');
    row('U14 the credit key refused, every way, the main key answering or refusing: the module prints nothing; what comes back holds nothing of the credit key\'s refusal and no key; the words it notes are main alone',
      printed.length === 0 && back.length === 3 * REFUSALS.length && !all.includes(SAID_CREDIT) && !all.includes(MAIN) && !all.includes(CREDIT) && all.includes(SAID) && words.every((w) => w === 'main') && words.length === REFUSALS.length, [printed.length, words.length]);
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
  ok('U19 the three rests are 30 minutes, 1 minute and 5 minutes', K.CREDIT_PARK_REFUSED_MS === 30 * MINUTE && K.CREDIT_PARK_LIMITED_MS === MINUTE && K.CREDIT_PARK_UNEXPLAINED_MS === 5 * MINUTE);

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
    fresh();
    const once = provider((key, nth) => (nth === 1 ? status : 200));
    const then = await PC.providerFetch(URL_, initOf());
    ok('P1b a ' + status + ' under the credit key, once: the one retry runs and is answered', keysOf(once) === 'credit credit' && then.ok === true, keysOf(once));
  }
  {
    fresh();
    const sent = provider(() => 'throw');
    let thrown = null;
    try { await PC.providerFetch(URL_, initOf()); } catch (e) { thrown = e; }
    ok('P2 a connection that fails is tried once more, then rejects marked `connection`', keysOf(sent) === 'credit credit' && same(PC.providerFailureOf(thrown), { status: 0, type: 'connection' }), keysOf(sent));
  }
  for (const main of [400, 401, 403, 404, 413, 429, 529]) {
    // what the layer above hands its caller when the main key refuses, with the variable unset and with it set
    const taken = async (credit, step) => {
      fresh(); setKeys(MAIN, credit);
      const sent = provider((key) => (key === 'credit' ? step : [main, SAID]));
      const got = await PC.providerFetch(URL_, initOf());
      return { sent: sent.filter((c) => c.key === 'main').length, all: sent.length, told: JSON.stringify([got.ok, got.status, got.providerType, await got.text()]) };
    };
    const unset = await taken(undefined);
    const same4 = await taken(CREDIT, [400, SAID_CREDIT]);
    const spent = await taken(CREDIT, [400, EXHAUSTED]);
    ok('P3 the main key refuses with ' + main + ', after another 400 or a spent credit under the credit key: the layer above hands on what it hands on with the variable unset, the provider\'s message in it, and asks the main key as many times (' + unset.sent + ')',
      same4.told === unset.told && spent.told === unset.told && same4.sent === unset.sent && spent.sent === unset.sent && unset.told.includes(SAID) && unset.sent === ([429, 529].includes(main) ? 2 : 1) && (main !== 400 || same4.all === 2), [unset, same4, spent]);
  }
  setKeys(MAIN, CREDIT);
  for (const [label, status, message, park, type] of REFUSALS) {
    for (const [how, options] of [['a caller that allows a second try', {}], ['a caller that allows none', { retry: false }], ['a caller with text already on the reader\'s page', { retry: () => false }]]) {
      fresh();
      const sent = provider((key) => (key === 'credit' ? [status, message, type] : 200));
      const got = await PC.providerFetch(URL_, initOf(), options);
      ok('P4 ' + label + ', the main key healthy, ' + how + ': the layer above sees a success and no failure; two sends', keysOf(sent) === 'credit main' && got.ok === true && got.status === 200 && got.providerType === undefined, keysOf(sent));
    }
    fresh();
    let asked = 0;
    const spent = provider((key, nth) => (key === 'credit' ? [status, message, type] : (nth === 2 ? 529 : 200)));
    // (a credit key that does not rest is asked again before the retry's send; the main key is asked twice either way)
    const want = ownFault(park) ? 'credit main main' : 'credit main credit main';
    const after = await PC.providerFetch(URL_, initOf(), { retry: () => { asked += 1; return true; } });
    ok('P5 ' + label + ', then a 529 from the main key: the one retry was not spent by the move -- it runs on the main key as it does today, and is answered', keysOf(spent) === want && after.ok === true && asked === 1, [keysOf(spent), asked]);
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
    const lost = async (credit) => {
      fresh(); setKeys(MAIN, credit);
      const said = [];
      const keep = { error: console.error, warn: console.warn, log: console.log };
      for (const level of Object.keys(keep)) console[level] = (...a) => said.push(a.map(String).join(' '));
      let body = null;
      try { provider((key) => (key === 'credit' ? [400, EXHAUSTED] : [400, SAID])); body = await tashkeel(); } finally { Object.assign(console, keep); }
      return { body: JSON.stringify(body), own: said.filter((l) => l.startsWith('[tashkeel]')), all: said.join('\n') + JSON.stringify(body) };
    };
    const unset = await lost(undefined);
    const now = await lost(CREDIT);
    // (CC24 M1: the line is closed words -- the status, the provider's error type, whether the credit is spent -- and holds none of the provider's message)
    ok('C2 tashkeel, both keys refused: the original text goes back and its one log line is the line of the unset variable, word for word -- closed words, with not a word of the provider\'s message; no key in either', now.body === unset.body && now.own.length === 1 && same(now.own, unset.own) && now.body.includes('"text":"fine"') && !now.all.includes(MAIN) && !now.all.includes(CREDIT)
      && /^\[tashkeel\] upstream status=400 type=[a-z_]+ credit=not_spent$/.test(now.own[0]) && !now.all.includes(SAID) && !unset.all.includes(SAID) && !now.all.includes(SAID_CREDIT), [now.own, unset.own]);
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
  // (CC24 M0, 2026-12-18: on the branch of CC17 to CC22 the reading's instructions are REQUEST_PLAN_SYSTEM and the notes that stand after it
  // (lib/request-plan.js, planSystem), so the reading is known by how its instructions BEGIN, as guards/provider-failure-guard.cjs knows it.
  // Read by equality, the reading was taken for a writer's call: row H6 then refused the reading itself under the credit key, the credit key
  // rested from the turn's first call, and the log could name one key only.)
  const kindOf = (b) => (typeof b.system === 'string' && b.system.startsWith(PLAN.REQUEST_PLAN_SYSTEM) ? 'reading' : b.system === SORTER.FRONT_SORTER_SYSTEM ? 'sorter' : b.system === BW.BW2_JUDGE_SYSTEM ? 'judge' : b.stream ? 'stream' : b.tools ? 'round' : 'write');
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
  const clean = (turn) => ![MAIN, CREDIT].some((w) => turn.out.includes(w));  // no key, in any output
  /** The lines that tell of a refused call, word for word: each site's own error line, and the turn's [provider] line. */
  const told = (turn) => turn.logs.filter((l) => / upstream |^\[provider\]/.test(l)).sort();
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
    for (const [what, status, message, park, type] of REFUSALS) {
      fresh();
      const moved = await drive(q, { env, sorter, does: (kind, key) => (key === 'credit' ? [status, message, type] : 'ok') });
      const refused = moved.calls.filter((c) => c.key === 'credit');
      ok('H3 ' + label + ', ' + what + ': the refused call goes out again under the main key, the rest go straight there, the reader gets the same text and frames, the log says key:main, the console prints the same lines, no failure word is written, and no key is anywhere',
        moved.crashed === '' && refused.length >= 1 && refused.every((r) => moved.calls.some((c) => c.key === 'main' && c.body === r.body)) && moved.calls.filter((c) => c.key === 'main').length === unset.calls.length
        && moved.text === unset.text && same(moved.kinds, unset.kinds) && same(moved.keyFlags, ['key:main']) && same(lineHeads(moved), lineHeads(unset)) && same(moved.flags.filter((f) => !f.startsWith('key:')).sort(), [...unset.flags].sort()) && clean(moved), [refused.length, moved.keyFlags, moved.text === unset.text, clean(moved)]);
      const parked = await drive(q, { env, sorter });
      const rests = park ? 'main' : 'credit';
      ok('H4 ' + label + ', ' + what + ', the next turn: ' + (park ? 'the credit key is resting, no call is made under it' : 'the credit key is not resting, it serves'), keysIn(parked) === rests && same(parked.keyFlags, ['key:' + rests]) && parked.text === unset.text, [keysIn(parked), parked.keyFlags]);
    }
    fresh();
    const unsetLost = await drive(q, { credit: null, env, sorter, does: () => [400, SAID] });
    fresh();
    for (const [what, message] of [['the credit spent', EXHAUSTED], ['another 400 under the credit key', SAID_CREDIT]]) {
      fresh();
      const lost = await drive(q, { env, sorter, does: (kind, key) => (key === 'credit' ? [400, message] : [400, SAID]) });
      ok('H5 ' + label + ', ' + what + ', the main key refusing too: the reader gets what he gets with the variable unset, every line that tells of a refused call is the same word for word, the flags are the same, the main key is asked as often, and no key is anywhere',
        lost.crashed === '' && lost.text === unsetLost.text && same(lost.kinds, unsetLost.kinds) && told(unsetLost).length > 0 && same(told(lost), told(unsetLost)) && same(lineHeads(lost), lineHeads(unsetLost)) && same([...lost.flags].sort(), [...unsetLost.flags].sort())
        && lost.calls.filter((c) => c.key === 'main').length === unsetLost.calls.length && clean(lost), [told(lost), told(unsetLost), lost.flags]);
    }
    // (CC24 M1: this row pinned that the line carried the provider's message; by the lead's ruling it writes closed words and the message is not written)
    if (label === 'the older route') ok('H5b [moved by CC24 M1] and the line api/ask.js itself writes there says the status, the provider\'s error type and whether the credit is spent, in closed words -- and no line of the turn carries the provider\'s own message',
      told(unsetLost).some((l) => l.startsWith('[ask] ') && / upstream status=400 type=[a-z_]+ credit=not_spent$/.test(l)) && !unsetLost.logs.some((l) => l.includes(SAID)), told(unsetLost));
    if (label === 'the older route') {
      fresh();
      const spentMain = await drive(q, { credit: null, env, sorter, does: () => [400, EXHAUSTED] });
      ok('H5c [CC24 M1] and where the refusal says the credit is spent, the line says so in its one closed word -- still without the provider\'s sentence',
        told(spentMain).some((l) => l.startsWith('[ask] ') && / upstream status=400 type=[a-z_]+ credit=spent$/.test(l)) && !spentMain.logs.some((l) => l.includes('credit balance') || l.includes(SAID_CREDIT)), told(spentMain));
    }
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
    const otherUnset = await drive(byId.B21.q, { credit: null, env, does: () => [400, SAID] });
    fresh();
    const other = await drive(byId.B21.q, { env, does: (kind, key) => [400, key === 'credit' ? SAID_CREDIT : SAID] });
    const next = await drive(byId.B21.q, { env });
    ok('H8 a request both keys refuse as sent: each call goes out once per key, the layers above count one refusal each, as today, and the credit key does not rest',
      other.crashed === '' && other.calls.filter((c) => c.key === 'credit').length === otherUnset.calls.length && other.calls.filter((c) => c.key === 'main').length === otherUnset.calls.length
      && other.logs.some((l) => l.includes('judge:400:invalid_request_error')) && same(told(other), told(otherUnset)) && keysIn(next) === 'credit' && clean(other), [other.asked, otherUnset.asked, keysIn(next)]);
    fresh();
    const whole = await drive(byId.B21.q, { credit: null, env });
    fresh();
    const five = await drive(byId.B21.q, { env, does: (kind, key, nth) => (nth === 1 ? 500 : 'ok') });
    ok('H8b a 500 on the first try of every call under the credit key: the one retry runs, under the same key, and the reader gets the whole answer', five.crashed === '' && keysIn(five) === 'credit' && Object.values(five.asked).every((x) => x === 2) && five.text === whole.text && same(five.keyFlags, ['key:credit']), [five.asked, keysIn(five)]);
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
  // (CC33 W: lib/absence-check.js -- the check of a reply that is about to go out -- is a seat that sends through the module, the thirteenth)
  // (CC55 R3: lib/cc55-case.js -- the second look at the pages of the first men of the owner's list, off where its switch is not set -- the fourteenth)
  const SEATS = ['api/ask.js', 'api/tashkeel.js', 'lib/provider-call.js', 'lib/free-brain/loop.js', 'lib/before-writing-v2.js', 'lib/front-sorter.js', 'lib/request-plan.js', 'lib/lang/model.js', 'lib/ledger/model.js', 'lib/rerank/index.js', 'lib/stored-deen.js', 'lib/hybrid-deen.js', 'lib/absence-check.js', 'lib/cc55-case.js'];
  ok('S4 the sweep sees the seats it is about (it is not green because it found nothing)', same(Object.keys(found.through).sort(), [...SEATS].sort()), found.through);
  // (CREDIT-NOTICE, 2026-12-31: `spentWatch` -- who of the running answer is told that the credit is spent; a store of the running call, like servedLog, never kept between calls)
  ok('S5 the module prints nothing, and the one thing it keeps between calls is a time', !/console\s*[.[]|process\s*\.\s*std|throw\b/.test(code(files[MODULE])) && same(code(files[MODULE]).match(/^(?:let|var)\b.*$/gm), ['let parkedUntil = 0;'])
    && same(code(files[MODULE]).match(/^const \w+ = new \w+/gm), ['const servedLog = new AsyncLocalStorage', 'const spentWatch = new AsyncLocalStorage']), code(files[MODULE]).match(/^(?:let|var|const \w+ = new)\b.*$/gm));
  console.log('  INFO  sends through the module, by file: ' + Object.entries(found.through).map(([f, n]) => f + ' ' + n).join(' | '));

  // -------------------------------------------------------------------------------------------------------------- M
  console.log('\n=== M. MUTANTS ===');
  const source = files[MODULE];
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'credit-key-guard-'));
  const mutants = [
    ['the spent-credit sentence is not recognised', '\\bcredit balance (?:is )?too low\\b|', ''],
    ['the spend limit\'s sentence is not recognised', '|\\breached your specified (?:workspace )?API usage limits\\b', ''],
    ['a workspace\'s spend limit is not recognised', '(?:workspace )?API', 'API'],
    ['every 400 is taken as a spent credit', " && EXHAUSTED_RE.test(String(error.message || ''))", ''],
    ['the word billing_error is not recognised', "error.type === 'billing_error' || ", ''],
    ['a 401 is not decided by its status', 'status === 401 || ', ''],
    ['a 402 is not decided by its status', 'status === 402 || ', ''],
    ['a 403 is not decided by its status', " || status === 403) park", ') park'],
    ['a 429 is not decided by its status', 'else if (status === 429) park(CREDIT_PARK_LIMITED_MS);', ''],
    ['a 404 rests the key', 'else if (status !== 404) {', 'else {'],
    ['only a known refusal moves the call', 'first.status >= 400 && first.status < 500', '[401, 402, 403, 429].includes(first.status)'],
    ['a 404 does not move the call', 'first.status >= 400 && first.status < 500', 'first.status >= 400 && first.status < 500 && first.status !== 404'],
    ['a 5xx moves', 'first.status < 500', 'first.status < 600'],
    ['a limit rests thirty minutes', 'CREDIT_PARK_LIMITED_MS = 60 * 1000', 'CREDIT_PARK_LIMITED_MS = 30 * 60 * 1000'],
    ['a spent credit rests one minute', 'CREDIT_PARK_REFUSED_MS = 30 * 60 * 1000', 'CREDIT_PARK_REFUSED_MS = 60 * 1000'],
    ['an unexplained refusal rests thirty minutes', 'CREDIT_PARK_UNEXPLAINED_MS = 5 * 60 * 1000', 'CREDIT_PARK_UNEXPLAINED_MS = 30 * 60 * 1000'],
    ['an unexplained refusal never rests', 'if (unexplained) park(CREDIT_PARK_UNEXPLAINED_MS);', ''],
    ['a 404 rests once the main key has served', 'if (unexplained) park(', 'park('],
    ['an unexplained refusal rests though the main key refused too', '    return true;\n', '    park(CREDIT_PARK_UNEXPLAINED_MS); return true;\n'],
    ['nothing is parked', 'parkedUntil = Math.max(parkedUntil, Date.now() + ms);', ''],
    ['a late limit shortens the rest', 'Math.max(parkedUntil, Date.now() + ms)', 'Date.now() + ms'],
    ['the move waits for the refused body', 'unexplained = restAfter(first);', 'if (![401, 402, 403, 404, 429].includes(first.status)) await first.clone?.().text?.() ?? await first.text().catch(() => {}); unexplained = restAfter(first);'],
    ['the body of a refusal the status decides is read', 'const { status } = response;', 'const { status } = response; try { response.text().catch(() => {}); } catch { /* used */ }'],
    ['the refused reply is not let go', '  letGo(response);\n', ''],
    ['the credit key\'s refusal reaches the caller', 'unexplained = restAfter(first);', 'restAfter(first); return first;'],
    ['the main key\'s refusal is read and rebuilt', '  return reply;\n}', '  if (reply && !reply.ok) { const body = await reply.text(); return { ok: false, status: reply.status, headers: reply.headers, text: async () => body, json: async () => JSON.parse(body) }; }\n  return reply;\n}'],
    ['the credit key\'s 5xx is read', '      return first;\n', '      if (first && !first.ok) await first.text();\n      return first;\n'],
    ['the credit key is not put in the header', "'x-api-key': credit.key", "'x-api-key': init.headers['x-api-key']"],
    ['the refusal is printed', 'unexplained = restAfter(first);', "unexplained = restAfter(first); console.warn('refused');"],
    ['a blank credit key is taken as one', "if (!key || key === String(mainOf(env) || '').trim()) return null;", ''],
    ['a key no header can carry is sent', 'credit.usable && ', ''],
    ['the words are exchanged', "served('credit');", "served('main');"],
  ];
  let n = 0;
  for (const [name, from, to] of mutants) {
    const seats = source.split(from).length - 1;
    if (!ok('M precondition: the seam is there once: ' + name, seats === 1, seats)) continue;
    n += 1;
    const file = path.join(dir, 'm' + n + '.mjs');
    fs.writeFileSync(file, source.split(from).join(to), 'utf8');
    let red = [];
    console.warn = () => {};  // one mutant prints
    const K2 = await import(pathToFileURL(file).href);
    try { red = (await Promise.race([unitRows(K2), new Promise((r) => { setTimeout(() => r([['hung', false]]), 4000); })])).filter(([, cond]) => !cond).map(([rowName]) => rowName.split(' ')[0]); } catch (e) { red = ['threw ' + e.message]; }
    Date.now = realNow; globalThis.fetch = realFetch; console.warn = realWarn;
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
