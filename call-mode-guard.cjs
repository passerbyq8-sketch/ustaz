#!/usr/bin/env node
'use strict';
// call-mode-guard.cjs  --  GATE 11: the voice-call path stays usable and stays HONEST.
//
// Three regressions this gate exists to prevent, all measured live:
//
//   1. api/chat.js sent `output_config.effort`. /v1/messages does not accept that field,
//      so ONE env var (CALL_EFFORT) turned every call turn into an upstream 400.
//   2. index.html refused to build the call screen when window.SpeechRecognition was
//      absent -- even though the LIVE path (CALL_STT_CLOUD) records with MediaRecorder
//      and transcribes in api/stt.js, and never touches SpeechRecognition at all.
//   3. Every failure on that path was SILENT: a denied microphone and a dead /api/stt
//      both ended in an empty catch + a re-opened mic, and the 400 above reached the
//      child as "لم أفهم سؤالك" -- blaming them for a request the model never read.
//
// CHECK A  api/chat.js + api/chat-fast.js, EXECUTED: both retired handlers return 410 and make
//          no provider call. Voice answers now use /api/ask, whose model map is CHECK D.
// CHECK B  index.html message maps, EXECUTED: the three message functions are extracted
//          from the page and run, so a message that goes blank or collapses into another
//          fails here rather than on a child's screen.
//          B4: the microphone messages end with the error name, and a browser is sent to the
//          browser settings (the app shell keeps its text).
// CHECK C  index.html structure: the invariants that cannot be executed outside a browser
//          (SR gating, no-silent-restart, the call-screen banner) are asserted on source.
// CHECK E  app.jsx call speech pump, EXECUTED: the sentence-end rule speaks an early-released
//          lead at once, and the pump prefetches the next sentence while one plays (E1, E2);
//          source lines, URLs and domains are silent in speech (E3); the mic re-opens only after
//          our own voice stopped sounding (E4); a silent dictation session is not restarted (E5);
//          a suspended capture context is resumed, or the reader is asked for one tap (E6); the
//          call waits for an open dictation session's onend before its getUserMedia (E7); the words
//          the call heard are shown before the answer is requested, and never spoken (E8); a turn
//          far quieter than this call's accepted turns is dropped before /api/stt (E9); a delta
//          that stops at a domain's dot is not cut there, so the domain reaches the filter whole (E10);
//          a pause the call did not ask for stops the answer and goes on as a barge-in (E11).
//
// Arabic needles live as string literals but are NEVER printed. All console output is
// ASCII (ids/labels only), safe for a Windows terminal.
//
// Exit 0 = all pass  |  1 = a real regression  |  2 = could not run (structural).
//
// Usage:  node call-mode-guard.cjs [indexFile]     default: index.html

const fs = require('fs');
const path = require('path');

const indexFile = process.argv[2] || 'index.html';

let P = 0, F = 0;
const FAILS = [];
const pass = (m) => { P++; console.log('  [PASS] ' + m); };
const fail = (m) => { F++; FAILS.push(m); console.log('  [FAIL] ' + m); };
const info = (m) => console.log('  [INFO] ' + m);
const read = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch (e) { return null; } };
const abort = (m) => { console.error('ABORT: ' + m); process.exit(2); };

console.log('call-mode-guard: gate 11 (voice call -- reachable path, honest failures)');

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

// Slice a brace-balanced body starting at the first `{` at/after `from`. The regions this
// gate extracts contain no braces inside string literals, so plain counting is exact.
function braceSlice(src, from) {
  const start = src.indexOf('{', from);
  if (start === -1) return null;
  let depth = 0;
  for (let i = start; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') { depth--; if (depth === 0) return src.slice(start, i + 1); }
  }
  return null;
}

// Evaluate a module-level `const NAME = <expr>;` of the client (an expression with no braces).
// A client without it yields undefined, which the executed checks then report as a failure.
function evalConst(src, name) {
  const at = src.indexOf('\nconst ' + name + ' = ');
  if (at === -1) return undefined;
  const from = at + ('\nconst ' + name + ' = ').length;
  const end = src.indexOf(';\n', from);
  try { return new Function('return (' + src.slice(from, end) + ');')(); } catch (e) { return undefined; }
}

// VOICE3 (2026-12-29): the voice's own block of the client, evaluated whole, so the executed checks below take its names as the
// client's own code does. `over` turns one of its constants for a check of what the constant shuts. A client without it: {}.
function voice3(src, over) {
  const a = src.indexOf('\n// VOICE3-T (2026-12-29) -- WHAT THE EAR IS GIVEN'), b = src.indexOf("\n// ---- the end of VOICE3's own block");
  if (a === -1 || b < a) return {};
  let code = src.slice(a, b);
  for (const k of Object.keys(over || {})) code = code.replace(new RegExp('\\nconst ' + k + ' = true;'), () => '\nconst ' + k + ' = ' + over[k] + ';');
  const names = Array.from(code.matchAll(/^(?:const|let|function|async function) (\w+)/gm), (m) => m[1]);
  const deps = {
    EZIK_NOTICE_ALL: evalConst(src, 'EZIK_NOTICE_ALL') || /(?!)/g, EZ_TTS_SOURCE_LINE_SRC: evalConst(src, 'EZ_TTS_SOURCE_LINE_SRC'),
    sttErrorMessage: (s) => 'stt ' + s, ezX: (t) => t, window: {}, document: {}, navigator: {}, localStorage: { getItem: () => null },
  };
  return new Function(...Object.keys(deps), code + '\nreturn { ' + names.join(', ') + ' };')(...Object.values(deps));
}

// Extract `<header> ... }` as runnable source, e.g. extract(src, 'const sttErrorMessage = (status) => ')
function extractDecl(src, header) {
  const at = src.indexOf(header);
  if (at === -1) return null;
  const body = braceSlice(src, at + header.length - 1);
  return body === null ? null : (header + body);
}

// ===========================================================================
// CHECK A -- the retired relays, EXECUTED
// ===========================================================================
async function checkRelays() {
  const realFetch = global.fetch;
  let fetches = 0;
  global.fetch = async () => { fetches++; throw new Error('retired relay reached transport'); };
  try {
    for (const rel of ['api/chat.js', 'api/chat-fast.js']) {
      const src = read(rel);
      if (src === null) abort('cannot read ' + rel);
      const handler = (await import(pathToUrl(rel) + '?retired=' + Date.now())).default;
      const res = { statusCode: 200, payload: null, headers: {} };
      res.status = (code) => { res.statusCode = code; return res; };
      res.setHeader = (name, value) => { res.headers[String(name).toLowerCase()] = value; };
      res.getHeader = (name) => res.headers[String(name).toLowerCase()];
      res.json = (payload) => { res.payload = payload; return res; };
      res.end = () => res;
      await handler({
        method: 'POST',
        headers: { 'x-ezik-ai-consent': '2026-11-02-1' },
        body: { messages: [{ role: 'user', content: 'relay retirement probe' }] },
        socket: { remoteAddress: '127.0.0.1' },
      }, res);
      if (res.statusCode === 410 && res.payload?.replacement === '/api/ask') {
        pass('A0 ' + rel + ' is retired in favour of /api/ask');
      } else fail('A0 ' + rel + ' retirement response changed');
      if (!/fetch\s*\(|anthropic|getReader\s*\(/i.test(src)) {
        pass('A1 ' + rel + ' contains no provider relay');
      } else fail('A1 ' + rel + ' contains an active provider surface');
    }
    if (fetches === 0) pass('A2 retired relays make zero provider calls');
    else fail('A2 retired relays made ' + fetches + ' provider calls');
  } finally {
    global.fetch = realFetch;
  }
}

// Historical active-relay coverage retained for archaeology only. It is deliberately not called:
// CHECK D owns the live /api/ask model map and the retiredchat gate owns reopening mutants.
async function checkActiveRelaysHistorical() {
  const chatSrc = read('api/chat.js');
  const fastSrc = read('api/chat-fast.js');
  if (chatSrc === null) abort('cannot read api/chat.js');
  if (fastSrc === null) abort('cannot read api/chat-fast.js');

  // A0: the env gate itself must be GONE, not merely defaulted off. A file that still reads
  // CALL_EFFORT is one Vercel env var away from the 400 this gate exists to prevent.
  // Match the READ, not the word: the file names CALL_EFFORT in the comment that explains why
  // it must never come back, and a guard that fails on its own tombstone teaches nothing.
  if (/process\.env\.CALL_EFFORT/.test(chatSrc)) fail('A0 api/chat.js still reads process.env.CALL_EFFORT (the env gate must be removed, not defaulted off)');
  else pass('A0 api/chat.js no longer reads process.env.CALL_EFFORT');

  // A1: no assignment of output_config anywhere in either relay (a delete is not an assignment).
  for (const [name, src] of [['api/chat.js', chatSrc], ['api/chat-fast.js', fastSrc]]) {
    if (/output_config\s*[:=][^=]/.test(src.replace(/delete\s+parsed\.output_config\s*;/g, ''))) {
      fail('A1 ' + name + ' assigns output_config somewhere');
    } else pass('A1 ' + name + ' never assigns output_config');
  }

  // ---- executed: run the real handlers and read the bytes they put on the wire ----
  const { founderTokenFor } = await import(pathToUrl('lib/daycap.js'));
  const { CLASSIFIER_SYSTEM_PROMPT, buildFastGenPrompt } = await import(pathToUrl('lib/system-prompt.js'));

  process.env.ANTHROPIC_API_KEY = 'test-key-not-real';
  process.env.FOUNDER_SECRET = 'call-mode-guard-secret';
  process.env.CALL_EFFORT = 'high';   // the exact setting that broke production
  // Exercise the shipped defaults. Setting the expected ids in the harness would let a stale
  // hardcoded fallback pass forever and would make the model-switch mutations below invisible.
  delete process.env.MODEL;
  delete process.env.MODEL_STANDARD;
  delete process.env.MODEL_FAST;
  delete process.env.TASHKEEL_MODEL;
  process.env.CALL_THINKING = 'disabled';

  const DEVICE = 'callmodeguarddevice01';
  const founder = founderTokenFor(DEVICE); // founder short-circuits the day cap BEFORE any Redis

  const realFetch = global.fetch;
  let sent = null;
  let anthropicCalls = 0;
  let upstreamToken = 'ok';
  const tokenWire = (token) =>
    'data: ' + JSON.stringify({
      type: 'content_block_delta', index: 0,
      delta: { type: 'text_delta', text: token },
    }) + '\n\ndata: ' + JSON.stringify({ type: 'message_stop' }) + '\n\n';
  global.fetch = async (url, opts) => {
    const u = String(url);
    // Exact deterministic fail-open contract for the Upstash transport. Returning HTTP 500
    // avoids transport retries while never falling through to native network.
    if (u === '/pipeline' && opts && opts.method === 'POST') {
      return new Response('{}', { status: 500, headers: { 'Content-Type': 'application/json' } });
    }
    if (u.indexOf('api.anthropic.com') !== -1) {
      anthropicCalls++;
      sent = JSON.parse((opts && opts.body) || '{}');
      if (sent.stream === undefined) {
        return new Response(JSON.stringify({
          content: [{ type: 'text', text: 'نَصّ' }],
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      return new Response(tokenWire(upstreamToken),
        { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
    }
    // Anything else is the Upstash throttle. It FAILS OPEN by contract, so refusing it here
    // exercises the same path a Redis outage would -- and keeps this gate offline.
    throw new Error('offline (call-mode-guard)');
  };

  const mkRes = () => {
    const r = {
      statusCode: 0, headers: {}, chunks: [], ended: false,
      status(c) { r.statusCode = c; return r; },
      setHeader(k, v) { r.headers[String(k).toLowerCase()] = v; return r; },
      getHeader(k) { return r.headers[String(k).toLowerCase()]; },
      get headersSent() { return r.chunks.length > 0 || r.ended; },
      flushHeaders() {},
      write(c) { r.chunks.push(Buffer.from(c)); return true; },
      end(c, encoding, callback) {
        if (typeof c === 'function') { callback = c; c = undefined; }
        else if (typeof encoding === 'function') callback = encoding;
        if (c) r.chunks.push(Buffer.from(c));
        r.ended = true;
        callback?.();
        return r;
      },
      json(o) { r.chunks.push(Buffer.from(JSON.stringify(o))); r.ended = true; return r; },
    };
    return r;
  };

  const mkReq = (extra) => ({
    method: 'POST',
    headers: {
      'x-real-ip': '127.0.0.1',
      'x-murabbi-device': DEVICE,
      'x-murabbi-founder': founder,
      // A CONSENTED client. The AI-consent gate (lib/ai-consent.js) refuses every relay 403
      // without this, so a probe of the relay's BEHAVIOUR has to present what a real, consented
      // client presents. The refusal itself is proved separately, in tools/ai-consent-probe.cjs.
      'x-ezik-ai-consent': '2026-11-02-1',
    },
    // A client that ASKS for the unsupported field: the relay must strip it, not forward it.
    body: Object.assign({
      max_tokens: 4096,
      stream: false,
      system: 'guard probe',
      messages: [{ role: 'user', content: 'probe' }],
      name: 'guard',
      age: 30,
      gender: 'male',
      mode: 'normal',
      band: 'adult',
      output_config: { effort: 'high' },
      model: 'claude-opus-5',
      temperature: 0.25,
      top_p: 0.75,
      top_k: 4,
      thinking: { type: 'enabled', budget_tokens: 1024 },
      tools: [{ name: 'client_tool', input_schema: { type: 'object' } }],
      tool_choice: { type: 'any' },
      metadata: { user_id: 'client-owned' },
      stop_sequences: ['CLIENT_STOP'],
      unknown_provider_canary: true,
    }, extra || {}),
  });

  try {
    for (const [name, mod] of [['api/chat.js', 'api/chat.js'], ['api/chat-fast.js', 'api/chat-fast.js']]) {
      sent = null;
      const handler = (await import(pathToUrl(mod))).default;
      const res = mkRes();
      await handler(mkReq(), res);

      if (sent === null) {
        fail('A2 ' + name + ' never reached the upstream call (status ' + res.statusCode +
             ', body ' + Buffer.concat(res.chunks).toString('utf8').slice(0, 160) + ')');
        continue;
      }
      if (res.statusCode === 200) pass('A2 ' + name + ' relayed a 200');
      else fail('A2 ' + name + ' answered ' + res.statusCode + ' on a clean turn');

      // THE assertion this gate is for.
      if ('output_config' in sent) fail('A3 ' + name + ' PUT output_config ON THE WIRE: ' + JSON.stringify(sent.output_config));
      else pass('A3 ' + name + ' sent NO output_config (CALL_EFFORT=high and a client-supplied one were both ignored)');
      if (sent.effort !== undefined) fail('A3 ' + name + ' sent a bare top-level effort field');
      else pass('A3 ' + name + ' sent no bare effort field');
      const relayKeys = Object.keys(sent).sort().join(',');
      if (relayKeys === 'max_tokens,messages,model,stream,system' && sent.stream === true
          && sent.thinking === undefined) {
        pass('A3 ' + name + ' sends only the server-owned ordinary-answer envelope');
      } else fail('A3 ' + name + ' provider keys/stream = ' + relayKeys + '/' + sent.stream);

      // Standing invariants that share this transform -- if one breaks, the same edit broke it.
      if (name === 'api/chat.js' && sent.model === 'claude-sonnet-5') pass('A4 api/chat.js still forces the STANDARD model server-side');
      else if (name === 'api/chat.js') fail('A4 api/chat.js model = ' + sent.model + ' (client sent claude-opus-5; the server must overrule it)');
      if (name === 'api/chat-fast.js' && sent.model === 'claude-sonnet-5') pass('A4 api/chat-fast.js sends its answer role on Sonnet 5');
      else if (name === 'api/chat-fast.js') fail('A4 api/chat-fast.js user-visible answer model = ' + sent.model);
      if (Array.isArray(sent.system) && sent.system[0] && sent.system[0].cache_control) pass('A5 ' + name + ' still wraps the system prompt in an ephemeral cache block');
      else fail('A5 ' + name + ' lost the ephemeral system-prompt cache block');
    }

    // The shipped endpoint still carries two semantic roles, but both use the same server-owned
    // STANDARD resolver. max_tokens is temporarily the compatibility signal for prompt and
    // answer-only policy treatment; it never selects a model tier.
    const fastHandler = (await import(pathToUrl('api/chat-fast.js'))).default;
    const promptText = (body) => Array.isArray(body && body.system)
      ? body.system.map((b) => (b && b.text) || '').join('') : String((body && body.system) || '');
    const responseText = (res) => Buffer.concat(res.chunks).toString('utf8');
    const runFast = async ({ maxTokens, omitMaxTokens = false, token = 'GEN', body = {}, founderHeader = true } = {}) => {
      sent = null;
      anthropicCalls = 0;
      upstreamToken = token;
      const req = mkReq(Object.assign({}, body, { max_tokens: maxTokens }));
      if (omitMaxTokens) delete req.body.max_tokens;
      if (!founderHeader) {
        delete req.headers['x-murabbi-founder'];
        delete req.headers['x-murabbi-device'];
      }
      const res = mkRes();
      await fastHandler(req, res);
      return { sent, calls: anthropicCalls, res, text: responseText(res) };
    };
    const chatHandler = (await import(pathToUrl('api/chat.js'))).default;
    const runChat = async ({ maxTokens, omitMaxTokens = false, token = 'answer', body = {} } = {}) => {
      sent = null;
      anthropicCalls = 0;
      upstreamToken = token;
      const req = mkReq(Object.assign({}, body, { max_tokens: maxTokens }));
      if (omitMaxTokens) delete req.body.max_tokens;
      const res = mkRes();
      await chatHandler(req, res);
      return { sent, calls: anthropicCalls, res, text: responseText(res) };
    };

    process.env.MODEL_STANDARD = 'call-mode-standard-sentinel';
    process.env.MODEL = 'call-mode-legacy-sentinel';
    process.env.MODEL_FAST = 'call-mode-fast-sentinel';
    process.env.MODEL_PREMIUM = 'call-mode-premium-sentinel';
    try {
      for (const token of ['GEN', 'DEEN']) {
        const result = await runFast({
          maxTokens: 8, token, founderHeader: false,
          body: {
            band: 'young', age: 9,
            messages: [{ role: 'user', content: 'school fact for 2026' }],
          },
        });
        if (result.sent && result.sent.model === 'call-mode-standard-sentinel'
            && result.sent.max_tokens === 8
            && promptText(result.sent) === CLASSIFIER_SYSTEM_PROMPT
            && JSON.stringify(result.sent.thinking) === JSON.stringify({ type: 'disabled' })
            && Object.keys(result.sent).sort().join(',') === 'max_tokens,messages,model,stream,system,thinking') {
          pass('A6 exact numeric 8 keeps the classifier prompt and STANDARD model');
        } else fail('A6 exact numeric 8 changed classifier role or model');
        if (result.calls === 1 && result.text === tokenWire(token)
            && result.sent && result.sent.stream === true
            && !result.res.__emptyAnswerGuarded) {
          pass('A6 classifier ' + token + ' stays raw with one provider call and no answer rewriting');
        } else fail('A6 classifier ' + token + ' response contract changed');
      }

      const answerCases = [
        ['numeric-7', 7, false], ['numeric-9', 9, false], ['numeric-4096', 4096, false],
        ['huge', 64000, false],
        ['missing', undefined, true], ['zero', 0, false], ['null', null, false],
        ['false', false, false], ['empty-string', '', false], ['whitespace', '   ', false],
        ['string-8', '8', false], ['string-0', '0', false], ['negative', -1, false],
        ['nan', NaN, false], ['infinity', Infinity, false], ['negative-infinity', -Infinity, false],
        ['decimal', 1.5, false], ['true', true, false],
        ['array-8', [8], false], ['empty-array', [], false], ['object', {}, false],
      ];
      for (const [label, maxTokens, omitMaxTokens] of answerCases) {
        const result = await runFast({
          maxTokens, omitMaxTokens, token: 'answer', body: { band: 'adult', age: 30 },
        });
        const expectedBudget = !omitMaxTokens && typeof maxTokens === 'number'
          && Number.isFinite(maxTokens) && Number.isInteger(maxTokens) && maxTokens > 0
          ? Math.min(maxTokens, 4096) : 4096;
        if (result.sent && result.sent.model === 'call-mode-standard-sentinel'
            && result.sent.max_tokens === expectedBudget
            && promptText(result.sent) === buildFastGenPrompt(30)
            && result.sent.thinking === undefined
            && Object.keys(result.sent).sort().join(',') === 'max_tokens,messages,model,stream,system'
            && result.res.__emptyAnswerGuarded === true) {
          pass('A6 noncanonical ' + label + ' remains an answer on STANDARD');
        } else fail('A6 noncanonical ' + label + ' gained classifier role or changed model');
        if (result.calls !== 1 || result.text !== tokenWire('answer')) {
          fail('A6 noncanonical ' + label + ' changed answer call count or relay shape (calls='
            + result.calls + ', bytes=' + Buffer.byteLength(result.text) + ')');
        } else pass('A6 noncanonical ' + label + ' preserves one answer provider call and relay shape');
      }

      for (const [label, maxTokens, omitMaxTokens] of [...answerCases, ['numeric-8', 8, false]]) {
        const result = await runChat({ maxTokens, omitMaxTokens });
        const expectedBudget = !omitMaxTokens && typeof maxTokens === 'number'
          && Number.isFinite(maxTokens) && Number.isInteger(maxTokens) && maxTokens > 0
          ? Math.min(maxTokens, 4096) : 4096;
        if (result.sent && result.sent.model === 'call-mode-standard-sentinel'
            && result.sent.max_tokens === expectedBudget && Number.isInteger(result.sent.max_tokens)
            && result.sent.max_tokens > 0 && result.sent.thinking === undefined
            && Object.keys(result.sent).sort().join(',') === 'max_tokens,messages,model,stream,system'
            && result.calls === 1 && result.text === tokenWire('answer')) {
          pass('A6 chat token ' + label + ' is a positive bounded STANDARD answer');
        } else fail('A6 chat token ' + label + ' leaked an invalid budget, role, or envelope');
      }

      const validHistories = [
        [{ role: 'user', content: 'probe' }],
        [
          { role: 'user', content: 'first' },
          { role: 'assistant', content: 'reply' },
          { role: 'user', content: 'probe' },
        ],
        [{
          role: 'user', ignored: 'strip-me', content: [
            { type: 'image', ignored: true, source: {
              type: 'base64', media_type: 'image/png', data: 'YWJj', ignored: true,
            } },
            { type: 'text', text: 'probe', ignored: true },
          ],
        }],
      ];
      for (const [index, messages] of validHistories.entries()) {
        for (const [label, run] of [
          ['chat-fast', () => runFast({ maxTokens: 4096, token: 'answer', body: { messages } })],
          ['chat', () => runChat({ maxTokens: 4096, body: { messages } })],
        ]) {
          const result = await run();
          const cleanMessages = result.sent && result.sent.messages;
          const noUnknownNested = cleanMessages && !JSON.stringify(cleanMessages).includes('ignored');
          if (result.calls === 1 && Array.isArray(cleanMessages)
              && cleanMessages[cleanMessages.length - 1].role === 'user' && noUnknownNested) {
            pass('A6 ' + label + ' accepts valid user-ending history ' + index + ' and strips nested unknowns');
          } else fail('A6 ' + label + ' rejected or leaked valid history ' + index);
        }
      }

      const invalidHistories = [
        [],
        [{ role: 'system', content: 'probe' }],
        [{ role: 'tool', content: 'probe' }],
        [null],
        [{ role: 'user', content: 7 }],
        [{ role: 'user', content: {} }],
        [{ role: 'user', content: [{ type: 'tool_use', name: 'x' }] }],
        [{ role: 'user', content: 'first' }, { role: 'assistant', content: 'prefill' }],
        [{ role: 'assistant', content: 'prefill' }],
      ];
      for (const [index, messages] of invalidHistories.entries()) {
        for (const [label, run] of [
          ['chat-fast', () => runFast({ maxTokens: 4096, token: 'answer', body: { messages } })],
          ['chat', () => runChat({ maxTokens: 4096, body: { messages } })],
        ]) {
          const result = await run();
          if (result.calls === 0 && result.sent === null && result.res.statusCode === 400) {
            pass('A6 ' + label + ' rejects invalid/prefill history ' + index + ' before provider');
          } else fail('A6 ' + label + ' relayed invalid/prefill history ' + index);
        }
      }

      const forged = await runFast({
        maxTokens: 8,
        body: {
          model: 'client-forged-model', role: 'premium', tier: 'premium', mode: 'deep',
          classifier: false, premium: true, depth: 'deep',
        },
      });
      if (forged.sent && forged.sent.model === 'call-mode-standard-sentinel'
          && promptText(forged.sent) === CLASSIFIER_SYSTEM_PROMPT) {
        pass('A6 forged role/tier/mode/classifier/premium/depth fields cannot change model or role');
      } else fail('A6 forged client fields changed provider model or classifier prompt');

      for (const [label, value] of [['zero', 0], ['null', null], ['false', false], ['empty-string', '']]) {
        const cappedAnswer = await runFast({ maxTokens: value, founderHeader: false });
        if (cappedAnswer.calls === 0 && cappedAnswer.res.statusCode === 429
            && cappedAnswer.res.__emptyAnswerGuarded === true) {
          pass('A6 noncanonical ' + label + ' executes answer-only cap and makes zero provider calls');
        } else fail('A6 noncanonical ' + label + ' bypassed answer-only policy');
      }

      delete process.env.MODEL_STANDARD;
      const legacy = await runFast({ maxTokens: 8 });
      delete process.env.MODEL;
      const fallback = await runFast({ maxTokens: 4096 });
      if (legacy.sent && legacy.sent.model === 'call-mode-legacy-sentinel'
          && fallback.sent && fallback.sent.model === 'claude-sonnet-5') {
        pass('A6 STANDARD resolver precedence remains MODEL_STANDARD -> MODEL -> Sonnet 5');
      } else fail('A6 STANDARD resolver precedence changed');
    } finally {
      delete process.env.MODEL_STANDARD;
      delete process.env.MODEL;
      delete process.env.MODEL_FAST;
      delete process.env.MODEL_PREMIUM;
    }

    if (!/process\.env\.MODEL_FAST|process\.env\.MODEL_PREMIUM/.test(fastSrc)) {
      pass('A6 api/chat-fast.js has no FAST or PREMIUM environment resolver');
    } else fail('A6 api/chat-fast.js still reads a FAST or PREMIUM model variable');
    const rolePredicates = fastSrc.match(/requestedMaxTokens === CLASSIFIER_MAX_TOKENS/g) || [];
    if (rolePredicates.length === 1
        && !/Number\([^\n]*max_tokens[^\n]*\)\s*(?:<=|===)\s*CLASSIFIER_MAX_TOKENS/.test(fastSrc)
        && !/(?:parsed|outgoingBody)[^\n]*max_tokens[^\n]*(?:<=|===)\s*CLASSIFIER_MAX_TOKENS/.test(fastSrc)) {
      pass('A6 role is computed once from the original exact numeric 8 without coercion or recomputation');
    } else fail('A6 role predicate is duplicated, coercive, or based on sanitized max_tokens');

    // Tashkeel is an internal pronunciation transform, not an authored user answer. Capture the
    // request body built by the real handler and pin its existing, deliberately separate Haiku id.
    sent = null;
    const tashkeel = (await import(pathToUrl('api/tashkeel.js'))).default;
    const tashkeelRes = mkRes();
    await tashkeel({
      method: 'POST', headers: mkReq().headers,
      body: { text: 'نص', gender: 'male', band: 'adult' },
    }, tashkeelRes);
    if (sent && sent.model === 'claude-haiku-4-5') {
      pass('A7 api/tashkeel.js keeps its unchanged Haiku id');
    } else fail('A7 api/tashkeel.js model = ' + (sent && sent.model));
  } finally {
    global.fetch = realFetch;
  }
}

function pathToUrl(rel) {
  return require('url').pathToFileURL(path.resolve(process.cwd(), rel)).href;
}

// ===========================================================================
// CHECK D -- the complete model map, EXECUTED at the provider boundary
// ===========================================================================
async function checkModelRouting() {
  const SONNET = 'claude-sonnet-5';
  const OPUS = 'claude-opus-5';
  const HAIKU = 'claude-haiku-4-5-20251001';
  const STANDARD_SENTINEL = 'call-mode-ask-standard-sentinel';
  const PREMIUM_SENTINEL = 'call-mode-ask-premium-sentinel';
  const envKeys = [
    'ANTHROPIC_API_KEY', 'BRAVE_API_KEY', 'FOUNDER_SECRET',
    'MODEL', 'MODEL_STANDARD', 'MODEL_PREMIUM', 'MODEL_FAST', 'TASHKEEL_MODEL',
    'LEDGER_RAG', 'RFC_V05_MODE', 'VERCEL_ENV',
    'SEARCH_BUDGET_GLOBAL_PREVIEW', 'SEARCH_BUDGET_PER_CALLER',
    'KV_REST_API_URL', 'KV_REST_API_TOKEN',
  ];
  const saved = envKeys.map((k) => [k, Object.prototype.hasOwnProperty.call(process.env, k), process.env[k]]);
  const realFetch = global.fetch;

  const DAY = await import(pathToUrl('lib/daycap.js'));
  const CONSENT = await import(pathToUrl('lib/ai-consent.js'));
  const LEDGER_REDIS = await import(pathToUrl('lib/ledger/redis.js'));
  const FLAG = await import(pathToUrl('lib/ledger/flag.js'));

  for (const k of ['MODEL', 'MODEL_STANDARD', 'MODEL_PREMIUM', 'MODEL_FAST', 'TASHKEEL_MODEL',
    'KV_REST_API_URL', 'KV_REST_API_TOKEN']) delete process.env[k];
  process.env.ANTHROPIC_API_KEY = 'test-key-not-real';
  process.env.BRAVE_API_KEY = 'test-brave-not-real';
  process.env.FOUNDER_SECRET = 'model-routing-guard-secret';
  process.env.VERCEL_ENV = 'preview';
  process.env.SEARCH_BUDGET_GLOBAL_PREVIEW = '40';
  process.env.SEARCH_BUDGET_PER_CALLER = '20';
  process.env.MODEL_STANDARD = STANDARD_SENTINEL;
  process.env.MODEL_PREMIUM = PREMIUM_SENTINEL;
  process.env.MODEL = 'call-mode-ask-legacy-sentinel';
  process.env.MODEL_FAST = 'call-mode-ask-fast-sentinel';

  const DEVICE = 'modelroutingguarddevice01';
  const capCounts = new Map();
  DAY.__setRedisForTest({
    async sismember() { return 0; },
    async mget(...keys) { return keys.map((k) => (capCounts.has(k) ? capCounts.get(k) : null)); },
    pipeline() {
      const ops = [];
      return {
        incr(k) { ops.push(() => { const n = (Number(capCounts.get(k)) || 0) + 1; capCounts.set(k, n); return n; }); return this; },
        expire() { ops.push(() => 1); return this; },
        async exec() { return ops.map((f) => f()); },
      };
    },
  });

  const ledgerStore = new Map();
  ledgerStore.set(FLAG.RUNTIME_KEY, 'on');
  LEDGER_REDIS.__setRedisForTest({
    async get(k) { return ledgerStore.has(k) ? ledgerStore.get(k) : null; },
    async set(k, v, o) { ledgerStore.set(k, v); if (o && o.ex) ledgerStore.set(k + ':ex', o.ex); return 'OK'; },
    async incr(k) { const n = (Number(ledgerStore.get(k)) || 0) + 1; ledgerStore.set(k, n); return n; },
    async expire(k, s) { ledgerStore.set(k + ':ex', s); return 1; },
    async eval(_script, keys, args) {
      const globalUsed = Number(ledgerStore.get(keys[0])) || 0;
      if (globalUsed >= Number(args[0])) return [globalUsed, 0, 0, 1];
      for (const key of keys.slice(1)) {
        const callerUsed = Number(ledgerStore.get(key)) || 0;
        if (callerUsed >= Number(args[1])) return [globalUsed, callerUsed, 0, 2];
      }
      const nextGlobal = globalUsed + 1;
      ledgerStore.set(keys[0], nextGlobal);
      if (nextGlobal === 1) ledgerStore.set(keys[0] + ':ex', Number(args[2]));
      let callerMax = 0;
      for (const key of keys.slice(1)) {
        const nextCaller = (Number(ledgerStore.get(key)) || 0) + 1;
        ledgerStore.set(key, nextCaller);
        if (nextCaller === 1) ledgerStore.set(key + ':ex', Number(args[2]));
        callerMax = Math.max(callerMax, nextCaller);
      }
      return [nextGlobal, callerMax, 1, 0];
    },
  });

  const modelBodies = [];
  let transportMode = 'legacy-gen';
  const PLAN = {
    issues: [{
      issue_id: 'iss_1', intent: 'fatwa', requested_authority_id: null,
      protected_entities: ['قتل النمل'], core_terms: ['حكم'], context_vars: [],
      exact_user_phrases: [], required_slots: [], dependencies: [], temporal_scope: 'unknown',
    }],
    missing_qualifiers: [], confidence: 'high',
  };
  const PAGE_URL = 'https://islamqa.info/ar/answers/9101/x';
  const PAGE_HTML = '<html lang="ar"><head><title>حكم قتل النمل</title></head><body><article>'
    + '<h1>حكم قتل النمل</h1>'
    + '<p>الحكم في هذه المسألة أن الأصل عدم قتل النمل من غير حاجة، ويدفع ضرره بالوسيلة الأخف.</p>'
    + '<p>وإن حصل منه ضرر ظاهر ولم يمكن دفعه بغير القتل جاز دفع الضرر بقدره من غير تعد.</p>'
    + '<p>وهذا التفصيل يجمع بين الرفق بالحيوان ودفع الضرر، ولا يتجاوز الحاجة التي وقعت.</p>'
    + '<p>وينبغي ابتداء استعمال الوسائل التي تمنع دخولها وترفع الطعام عنها قبل الانتقال إلى غير ذلك.</p>'
    + '</article></body></html>';

  const jsonResponse = (payload) => ({
    ok: true, status: 200,
    headers: { get: (h) => (String(h).toLowerCase() === 'content-type' ? 'application/json' : null) },
    json: async () => payload, text: async () => JSON.stringify(payload),
  });
  const streamResponse = (answer = 'ok') => {
    const wire = 'data: ' + JSON.stringify({
      type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: answer },
    }) + '\n\ndata: ' + JSON.stringify({ type: 'message_stop' }) + '\n\n';
    let sent = false;
    return {
      ok: true, status: 200, headers: { get: () => 'text/event-stream' }, text: async () => '',
      body: { getReader: () => ({
        read: async () => (sent ? { done: true, value: undefined }
          : (sent = true, { done: false, value: new Uint8Array(Buffer.from(wire, 'utf8')) })),
        releaseLock() {}, cancel: async () => {},
      }) },
    };
  };
  const htmlResponse = (url) => ({
    ok: true, status: 200, url,
    headers: { get: (h) => {
      const k = String(h).toLowerCase();
      if (k === 'content-type') return 'text/html; charset=utf-8';
      if (k === 'content-length') return String(Buffer.byteLength(PAGE_HTML, 'utf8'));
      return null;
    } },
    text: async () => PAGE_HTML, arrayBuffer: async () => Buffer.from(PAGE_HTML, 'utf8'),
  });

  global.fetch = async (url, opts) => {
    const u = String(url);
    if (u === '/pipeline' && opts && opts.method === 'POST') {
      return new Response('{}', { status: 500, headers: { 'Content-Type': 'application/json' } });
    }
    if (u.includes('api.anthropic.com')) {
      const body = JSON.parse((opts && opts.body) || '{}');
      modelBodies.push(body);
      if (transportMode === 'ranker' && body.max_tokens === 16) {
        return jsonResponse({ content: [{ type: 'text', text: '1' }], stop_reason: 'end_turn' });
      }
      if (transportMode === 'legacy-tool' && Array.isArray(body.tools)) {
        return jsonResponse({
          content: [{ type: 'tool_use', id: 'tool_guard_1', name: 'search_islamic_sources', input: { query: 'الوضوء' } }],
          stop_reason: 'tool_use', usage: { output_tokens: 10 },
        });
      }
      if (transportMode === 'ledger') {
        const user = String((((body.messages || [])[0] || {}).content) || '');
        const reply = user.includes('"issue_id"') ? PLAN : { claims: [] };
        return jsonResponse({ content: [{ type: 'text', text: JSON.stringify(reply) }], usage: { output_tokens: 20 } });
      }
      return body.stream ? streamResponse() : jsonResponse({ content: [{ type: 'text', text: 'ok' }] });
    }
    if (u.includes('api.search.brave.com')) {
      return jsonResponse({ web: { results: transportMode === 'ledger'
        ? [{ url: PAGE_URL, title: 'حكم قتل النمل', description: '' }] : [] } });
    }
    if (transportMode === 'ranker' && u === 'https://shekhcp.binothaimeen.net/api/search-data'
        && opts && opts.method === 'POST') {
      return jsonResponse({ data: [
        { id: 'rank-1', title: { ar: 'حكم الوضوء' }, content: { ar: 'حكم الوضوء' } },
        { id: 'rank-2', title: { ar: 'صفة الوضوء' }, content: { ar: 'صفة الوضوء' } },
      ] });
    }
    if (transportMode === 'ranker'
        && u.startsWith('https://shekhapi.binothaimeen.net/lessons/audios/show/rank-')) {
      const first = u.includes('/rank-1/');
      return jsonResponse({ data: {
        title: { ar: first ? 'حكم الوضوء' : 'صفة الوضوء' },
        objective: { content: { ar: '<p>الوضوء عبادة معلومة، وهذا نص منشور يشرح حكم الوضوء وصفته وشروطه شرحا واضحا.</p>' } },
      } });
    }
    if (u.split('#')[0] === PAGE_URL) return htmlResponse(u);
    // The rate-limit clients are intentionally offline. Their production contract is fail-open;
    // no other unexpected host is allowed to masquerade as a provider fixture.
    throw new Error('offline model-routing fixture: ' + u.slice(0, 80));
  };

  const mkRes = () => {
    const r = {
      statusCode: 200, headers: {}, chunks: [], ended: false,
      status(c) { r.statusCode = c; return r; },
      setHeader(k, v) { r.headers[String(k).toLowerCase()] = v; return r; },
      getHeader(k) { return r.headers[String(k).toLowerCase()]; },
      get headersSent() { return r.chunks.length > 0 || r.ended; },
      flushHeaders() {},
      write(c) { r.chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c)); return true; },
      end(c, encoding, callback) {
        if (typeof c === 'function') { callback = c; c = undefined; }
        else if (typeof encoding === 'function') callback = encoding;
        if (c) r.chunks.push(Buffer.from(c));
        r.ended = true;
        callback?.();
        return r;
      },
      json(o) { r.chunks.push(Buffer.from(JSON.stringify(o))); r.ended = true; return r; },
      on() { return r; }, once() { return r; }, removeListener() { return r; },
    };
    return r;
  };
  let requestNo = 0;
  const mkReq = ({ question, age = 25, band = 'adult', extra = {}, authorized = false }) => {
    requestNo++;
    const headers = {
      'content-type': 'application/json', 'x-real-ip': '127.0.0.1',
      [CONSENT.AI_CONSENT_HEADER]: CONSENT.AI_CONSENT_VERSION,
      [DAY.DEVICE_HEADER]: DEVICE + String(requestNo).padStart(2, '0'),
    };
    // A founder token is bound to its device id. Mint after the per-request suffix is known.
    if (authorized) headers[DAY.FOUNDER_HEADER] = DAY.founderTokenFor(headers[DAY.DEVICE_HEADER]);
    return {
      method: 'POST', headers,
      body: Object.assign({
        max_tokens: 256, stream: true, name: 'guard', age, gender: 'male', mode: 'chat', band,
        messages: [{ role: 'user', content: question }],
      }, extra),
      socket: { remoteAddress: '127.0.0.1' }, on() {},
    };
  };
  const systemText = (body) => Array.isArray(body && body.system)
    ? body.system.map((b) => (b && b.text) || '').join('') : String((body && body.system) || '');
  const firstModel = (bodies) => bodies[0] && bodies[0].model;
  const isPlanner = (body) => String(((((body || {}).messages || [])[0] || {}).content) || '').includes('"issue_id"');

  try {
    const ASK = await import(pathToUrl('api/ask.js'));
    const STORED = await import(pathToUrl('lib/stored-deen.js'));
    const handler = ASK.default;
    const askSource = read('api/ask.js') || '';
    if (/const STANDARD_MODEL\s*=\s*process\.env\.MODEL_STANDARD\s*\|\|\s*process\.env\.MODEL\s*\|\|\s*'claude-sonnet-5'/.test(askSource)
        && /process\.env\.MODEL_PREMIUM\s*\|\|\s*process\.env\.MODEL\s*\|\|\s*'claude-opus-5'/.test(askSource)) {
      pass('D0 ask role resolvers retain dedicated -> legacy -> exact Model-5 fallback precedence');
    } else fail('D0 ask standard/premium resolver precedence changed');
    const drive = async (request, mode) => {
      transportMode = mode;
      modelBodies.length = 0;
      if (mode === 'ledger') {
        process.env.LEDGER_RAG = 'on';
        process.env.RFC_V05_MODE = 'public';
        ledgerStore.set(FLAG.RUNTIME_KEY, 'on');
      } else {
        process.env.LEDGER_RAG = 'off';
        process.env.RFC_V05_MODE = 'off';
      }
      FLAG.__resetFlagCacheForTest();
      const res = mkRes();
      await handler(request, res);
      return { bodies: modelBodies.slice(), res };
    };

    const ordinary = await drive(mkReq({
      question: 'كم يساوي اثنان زائد اثنان؟', extra: {
        depth: 'brief', model: 'client-model-canary', system: 'client-system-canary',
        temperature: 0.2, top_p: 0.8, top_k: 3,
        thinking: { type: 'enabled', budget_tokens: 1024 },
        tools: [{ name: 'client_tool' }], tool_choice: { type: 'any' },
        metadata: { user_id: 'client' }, stop_sequences: ['CLIENT_STOP'],
        unknown_provider_canary: true,
      },
    }), 'legacy-gen');
    if (firstModel(ordinary.bodies) === STANDARD_SENTINEL) pass('D1 ordinary/default/brief answer sends the STANDARD resolver');
    else fail('D1 ordinary/default/brief model = ' + firstModel(ordinary.bodies));
    const ordinaryKeys = Object.keys(ordinary.bodies[0] || {}).sort().join(',');
    if (ordinaryKeys === 'max_tokens,messages,model,stream,system'
        && ordinary.bodies[0].thinking === undefined) {
      pass('D1 ask ordinary envelope contains only server-owned provider keys');
    } else fail('D1 ask ordinary provider keys = ' + ordinaryKeys);

    const strictBudget = (value, missing = false) => !missing && typeof value === 'number'
      && Number.isFinite(value) && Number.isInteger(value) && value > 0
      ? Math.min(value, 4096) : 4096;
    const askTokenCases = [
      ['negative', -1, false], ['zero', 0, false], ['nan', NaN, false],
      ['infinity', Infinity, false], ['negative-infinity', -Infinity, false],
      ['decimal', 1.5, false], ['string', '8', false], ['null', null, false],
      ['missing', undefined, true], ['numeric-8', 8, false], ['numeric-9', 9, false],
      ['huge', 64000, false],
    ];
    for (const [label, value, missing] of askTokenCases) {
      const request = mkReq({ question: 'What is two plus two?' });
      if (missing) delete request.body.max_tokens;
      else request.body.max_tokens = value;
      const out = await drive(request, 'legacy-gen');
      const provider = out.bodies[0];
      if (out.bodies.length === 1 && provider && provider.max_tokens === strictBudget(value, missing)
          && Number.isInteger(provider.max_tokens) && provider.max_tokens > 0
          && provider.max_tokens <= 4096 && provider.model === STANDARD_SENTINEL
          && provider.thinking === undefined) {
        pass('D1 ask token ' + label + ' is a positive bounded STANDARD answer');
      } else fail('D1 ask token ' + label + ' leaked an invalid budget or envelope');
    }

    const askValidHistories = [
      [
        { role: 'user', content: 'first' },
        { role: 'assistant', content: 'reply' },
        { role: 'user', content: 'What is two plus two?' },
      ],
      [{
        role: 'user', ignored: true, content: [
          { type: 'document', ignored: true, source: {
            type: 'base64', media_type: 'application/pdf', data: 'YWJj', ignored: true,
          } },
          { type: 'text', text: 'What is two plus two?', ignored: true },
        ],
      }],
    ];
    for (const [index, messages] of askValidHistories.entries()) {
      const out = await drive(mkReq({ question: 'unused', extra: { messages } }), 'legacy-gen');
      const upstreamMessages = out.bodies[0] && out.bodies[0].messages;
      if (out.bodies.length === 1 && Array.isArray(upstreamMessages)
          && upstreamMessages[upstreamMessages.length - 1].role === 'user'
          && !JSON.stringify(upstreamMessages).includes('ignored')) {
        pass('D1 ask accepts valid user-ending history ' + index + ' and strips nested unknowns');
      } else fail('D1 ask rejected or leaked valid history ' + index);
    }

    const askInvalidHistories = [
      [], [{ role: 'system', content: 'probe' }], [{ role: 'tool', content: 'probe' }],
      [null], [{ role: 'user', content: 7 }], [{ role: 'user', content: {} }],
      [{ role: 'user', content: [{ type: 'tool_use', name: 'x' }] }],
      [{ role: 'user', content: 'first' }, { role: 'assistant', content: 'prefill' }],
      [{ role: 'assistant', content: 'prefill' }],
    ];
    for (const [index, messages] of askInvalidHistories.entries()) {
      const out = await drive(mkReq({ question: 'unused', extra: { messages } }), 'legacy-gen');
      if (out.bodies.length === 0 && out.res.statusCode === 400) {
        pass('D1 ask rejects invalid/prefill history ' + index + ' before provider');
      } else fail('D1 ask relayed invalid/prefill history ' + index);
    }

    const deep = await drive(mkReq({
      question: 'كم يساوي اثنان زائد اثنان؟', extra: { depth: 'deep' }, authorized: true,
    }), 'legacy-gen');
    if (firstModel(deep.bodies) === PREMIUM_SENTINEL) pass('D2 authorized founder deep sends the PREMIUM resolver');
    else fail('D2 authorized founder deep model = ' + firstModel(deep.bodies));

    const forged = [
      ['deep', { depth: 'deep' }],
      ['scholar', { depth: 'scholar' }],
      ['premium', { tier: 'premium' }],
      ['combined-student', {
        depth: 'scholar', tier: 'premium', premium: true, student: true,
        model: PREMIUM_SENTINEL, role: 'premium', mode: 'scholar',
      }],
    ];
    for (const [label, extra] of forged) {
      const out = await drive(mkReq({
        question: 'كم يساوي اثنان زائد اثنان؟', extra,
      }), 'legacy-gen');
      if (firstModel(out.bodies) === STANDARD_SENTINEL) pass('D3 forged ' + label + ' stays on the STANDARD resolver');
      else fail('D3 forged ' + label + ' model = ' + firstModel(out.bodies));
      // RE-TARGETED, ITEM E1 (32) -- 2026-10-15 brain-line, by the owner's decision (d) (the depth instruction follows the
      // mode the reader chose, with no founder lock) and the session's standing rule-12 amendment. WAS: no request without
      // the founder's token reaches the scholar instruction. IS: a request whose depth IS «scholar» reaches it (the
      // premium resolver stays locked, the row above); a request that did not choose it (deep, a forged tier) does not.
      const choseScholar = extra.depth === 'scholar';
      // (CC45 G, 2026-12-27: an adult's written turn receives the setting's new text; either text is the scholar capability this row looks for)
      const scholarOld = ASK.buildDepthInstruction('scholar'); const scholarNew = (await import(pathToUrl('lib/cc45-depth.js'))).cc45ScholarText(scholarOld);
      const hasScholar = systemText(out.bodies[0]).includes(scholarOld) || systemText(out.bodies[0]).includes(scholarNew);
      if (hasScholar === choseScholar) {
        pass('D3 forged ' + label + (choseScholar ? ' gets the scholar instruction it chose (no premium)' : ' gets no scholar capability'));
      } else fail('D3 forged ' + label + (choseScholar ? ' did not reach the scholar instruction it chose' : ' reached the scholar instruction'));
    }

    // Observe the real lazy encyclopedia read. A founder token alone is insufficient: the
    // current age policy must also resolve the request to adult before that module is touched.
    const moduleBuiltin = require('module');
    const realReadFileSync = fs.readFileSync;
    let encyclopediaReads = 0;
    fs.readFileSync = function guardedRead(file, ...args) {
      if (/fiqh-search\.json\.gz$/i.test(String(file))) encyclopediaReads++;
      return realReadFileSync.call(fs, file, ...args);
    };
    moduleBuiltin.syncBuiltinESMExports();
    try {
      const youngScholar = await drive(mkReq({
        question: 'ما حكم الوضوء؟', age: 12, band: 'adult',
        extra: { depth: 'scholar' }, authorized: true,
      }), 'legacy-tool');
      if (firstModel(youngScholar.bodies) === STANDARD_SENTINEL) pass('D4 under-age scholar request stays on the STANDARD resolver');
      else fail('D4 under-age scholar model = ' + firstModel(youngScholar.bodies));
      const storedScholarInstruction = STORED.storedAnswerProfile('scholar').length;
      if (youngScholar.bodies.length > 0
          && youngScholar.bodies.every((body) => body.model === STANDARD_SENTINEL)
          && youngScholar.bodies.every((body) => !systemText(body).includes(storedScholarInstruction))
          && encyclopediaReads > 0) {
        pass('D4 under-age scholar request shares stored evidence but opens no scholar capability');
      } else fail('D4 under-age stored/model policy drifted (encyclopedia reads=' + encyclopediaReads + ')');

      const adultScholar = await drive(mkReq({
        question: 'ما حكم الوضوء؟', age: 25, band: 'adult',
        extra: { depth: 'scholar' }, authorized: true,
      }), 'legacy-tool');
      if (firstModel(adultScholar.bodies) === PREMIUM_SENTINEL) pass('D5 authorized adult scholar sends the PREMIUM resolver');
      else fail('D5 authorized adult scholar model = ' + firstModel(adultScholar.bodies));
      if (adultScholar.bodies.length > 0
          && adultScholar.bodies.every((body) => body.model === PREMIUM_SENTINEL)
          && adultScholar.bodies.some((body) => systemText(body).includes(storedScholarInstruction))
          && encyclopediaReads > 0) {
        pass('D5 authorized adult scholar keeps the scholar stored profile and shared evidence policy');
      } else fail('D5 adult scholar capability missing (encyclopedia reads=' + encyclopediaReads + ')');

      const ranked = await drive(mkReq({
        question: 'هل أفتى الشيخ محمد بن صالح العثيمين بأن من أسقطت قبل ثمانين يوما تترك الصلاة؟ — شرح حديث',
        age: 25, band: 'adult',
      }), 'ranker');
      const rankBodies = ranked.bodies.filter((body) => body.max_tokens === 16);
      if (rankBodies.length === 1
          && rankBodies[0].model === STANDARD_SENTINEL
          && rankBodies[0].stream === false
          && JSON.stringify(rankBodies[0].thinking) === JSON.stringify({ type: 'disabled' })
          && Object.keys(rankBodies[0]).sort().join(',')
            === 'max_tokens,messages,model,stream,system,thinking') {
        pass('D5 attributed-title ranker uses one minimal 16-token STANDARD envelope with thinking disabled');
      } else fail('D5 title-ranker envelope = ' + JSON.stringify(rankBodies.map((b) => Object.keys(b).sort())));
    } finally {
      fs.readFileSync = realReadFileSync;
      moduleBuiltin.syncBuiltinESMExports();
    }

    // Drive the public Ledger path through api/ask.js. D6 deliberately has no founder header:
    // its forged depth/tier fields must leave EVERY provider body on the server-owned Standard
    // channel, including the planner. D7 below keeps the authorized positive controls unchanged.
    const driveLedger = async (extra, authorized) => {
      const request = mkReq({
        // Ordinary GENERAL questions are router-first and cannot enter Ledger.  Use an
        // unregistered hadith-grading turn so this resolver test still drives the real
        // post-router Ledger seam (the intentions hadith is handled by the local registry).
        question: 'ما صحة حديث النهي عن قتل النمل؟', age: 25, band: 'adult', extra, authorized,
      });
      return { ...(await drive(request, 'ledger')), request };
    };
    let d6Tier = null;
    const d6OriginalLog = console.log;
    console.log = (label, value, ...rest) => {
      if (label === '[tier]' && value && typeof value === 'object') d6Tier = { ...value };
      d6OriginalLog(label, value, ...rest);
    };
    let ledgerStandard;
    try {
      ledgerStandard = await driveLedger({ depth: 'scholar', tier: 'premium' }, false);
    } finally {
      console.log = d6OriginalLog;
    }
    const standardPlans = ledgerStandard.bodies.filter(isPlanner);
    const standardStages = ledgerStandard.bodies.filter((b) => !isPlanner(b));
    if (!Object.prototype.hasOwnProperty.call(ledgerStandard.request.headers, DAY.FOUNDER_HEADER)) {
      pass('D6 enters through api/ask with the forged request still unauthenticated');
    } else fail('D6 fixture unexpectedly carries a founder credential');
    if (d6Tier && d6Tier.founderUnlocked === false && d6Tier.usePremium === false) {
      pass('D6 real handler authorization keeps the forged request Standard');
    } else fail('D6 handler tier decision = ' + JSON.stringify(d6Tier));
    if (standardPlans.length && standardPlans.every((b) => b.model === STANDARD_SENTINEL)) pass('D6 Ledger planner inherits the server-owned STANDARD resolver');
    else fail('D6 Ledger planner models = ' + JSON.stringify(standardPlans.map((b) => b.model)));
    if (standardStages.length && standardStages.every((b) => b.model === STANDARD_SENTINEL)) {
      pass('D6 forged Ledger premium/depth stays on standard Sonnet stages');
    } else fail('D6 forged Ledger downstream models = ' + JSON.stringify(standardStages.map((b) => b.model)));
    if (ledgerStandard.bodies.length === 2
        && ledgerStandard.bodies.every((body) => body.model === STANDARD_SENTINEL)) {
      pass('D6 every provider body for the forged request is Standard');
    } else fail('D6 provider bodies = ' + JSON.stringify(ledgerStandard.bodies.map((b) => b.model)));
    if (ledgerStandard.bodies.filter((body) => body.model === PREMIUM_SENTINEL).length === 0) {
      pass('D6 forged request has zero Premium bodies, including planner repair/retry');
    } else fail('D6 forged request reached Premium');

    for (const depth of ['deep', 'scholar']) {
      const premium = await driveLedger({ depth }, true);
      const plans = premium.bodies.filter(isPlanner);
      const stages = premium.bodies.filter((b) => !isPlanner(b));
      if (plans.length && plans.every((b) => b.model === PREMIUM_SENTINEL)) pass('D7 Ledger ' + depth + ' planner uses the PREMIUM resolver');
      else fail('D7 Ledger ' + depth + ' planner models = ' + JSON.stringify(plans.map((b) => b.model)));
      if (stages.length && stages.every((b) => b.model === PREMIUM_SENTINEL)) pass('D7 authorized Ledger ' + depth + ' stages use the PREMIUM resolver');
      else fail('D7 authorized Ledger ' + depth + ' downstream models = ' + JSON.stringify(stages.map((b) => b.model)));
    }

    // Pin the resolver itself through the same callModel function every Ledger stage invokes.
    // This is not a string inspection: fetchImpl records the body immediately before the request.
    const MODEL = await import(pathToUrl('lib/ledger/model.js'));
    const BUDGET = await import(pathToUrl('lib/ledger/budgets.js'));
    const direct = [];
    const directFetch = async (_url, init) => {
      direct.push(JSON.parse(init.body));
      return jsonResponse({ content: [{ type: 'text', text: '{}' }], usage: { output_tokens: 1 } });
    };
    let tick = 1770000000000;
    await MODEL.callModel({
      system: 's', user: 'u', purpose: 'guard-standard', tier: 'standard', fetchImpl: directFetch,
      budget: new BUDGET.Budget({ now: () => ++tick }),
    });
    await MODEL.callModel({
      system: 's', user: 'u', purpose: 'guard-premium', tier: 'premium', fetchImpl: directFetch,
      budget: new BUDGET.Budget({ now: () => ++tick }),
    });
    if (direct[0] && direct[0].model === STANDARD_SENTINEL) pass('D8 Ledger standard resolver uses MODEL_STANDARD');
    else fail('D8 Ledger standard resolver model = ' + (direct[0] && direct[0].model));
    if (direct[1] && direct[1].model === PREMIUM_SENTINEL) pass('D8 Ledger premium resolver uses MODEL_PREMIUM');
    else fail('D8 Ledger premium resolver model = ' + (direct[1] && direct[1].model));
    if (direct.length === 2 && direct.every((body) =>
      Object.keys(body).sort().join(',') === 'max_tokens,messages,model,stream,system'
      && Number.isInteger(body.max_tokens) && body.max_tokens > 0 && body.max_tokens <= 3000
      && body.stream === false && body.thinking === undefined
      && Array.isArray(body.messages) && body.messages.length === 1
      && body.messages[0].role === 'user')) {
      pass('D8 Ledger envelopes stay minimal with positive server-owned budgets and no thinking');
    } else fail('D8 Ledger envelope keys or budgets changed');
    if (HAIKU === 'claude-haiku-4-5-20251001') pass('D9 fast-model control id stayed byte-exact');
  } finally {
    global.fetch = realFetch;
    DAY.__setRedisForTest(null);
    LEDGER_REDIS.__resetRedis();
    FLAG.__resetFlagCacheForTest();
    for (const [k, had, v] of saved) { if (had) process.env[k] = v; else delete process.env[k]; }
  }
}

// ===========================================================================
// CHECK B -- the client message maps, EXECUTED
// ===========================================================================
function checkMessages(html) {
  const sandbox = {};

  const friendly = extractDecl(html, 'const FRIENDLY_ERRORS = ');
  const stt = extractDecl(html, 'const sttErrorMessage = (status) => ');
  const mic = extractDecl(html, 'const micErrorMessage = (e) => ');
  if (!friendly) { fail('B0 FRIENDLY_ERRORS not found in ' + indexFile); return; }
  if (!stt) { fail('B0 sttErrorMessage not found in ' + indexFile + ' (the /api/stt failure map is gone)'); return; }
  if (!mic) { fail('B0 micErrorMessage not found in ' + indexFile + ' (the microphone failure map is gone)'); return; }
  pass('B0 all three message maps found and extractable');

  try {
    // eslint-disable-next-line no-new-func
    const V3 = voice3(html);   // VOICE7-L4: the microphone's line reads the voice block's table of numbers
    const run = new Function(...Object.keys(V3), friendly + '\n' + stt + '\n' + mic + '\n' +
      'return { FRIENDLY_ERRORS, sttErrorMessage, micErrorMessage };');
    Object.assign(sandbox, run(...Object.values(V3)));
  } catch (e) {
    fail('B0 extracted message maps do not evaluate: ' + e.message);
    return;
  }

  const FE = sandbox.FRIENDLY_ERRORS;
  const nonEmpty = (s) => typeof s === 'string' && s.trim().length > 8;

  // B1: the technical bucket exists, in both genders, and is NOT the "I did not understand
  // your question" line. That line is the whole bug: it blames the child for our 400.
  if (FE && FE.technical && nonEmpty(FE.technical.male) && nonEmpty(FE.technical.female)) {
    pass('B1 FRIENDLY_ERRORS.technical present for both genders');
    if (FE.technical.male !== FE.general.male && FE.technical.female !== FE.general.female) {
      pass('B1 technical wording is DISTINCT from the general "did not understand" wording');
    } else fail('B1 technical wording is identical to general -- the HTTP failure still blames the child');
  } else fail('B1 FRIENDLY_ERRORS.technical missing or incomplete');

  // B2: every /api/stt status maps to its own actionable sentence.
  const STATUSES = [400, 403, 413, 429, 500, 503];
  const seen = new Map();
  let sttOk = true;
  for (const s of STATUSES) {
    const m = sandbox.sttErrorMessage(s);
    if (!nonEmpty(m)) { fail('B2 sttErrorMessage(' + s + ') is empty -- a silent failure by another name'); sttOk = false; continue; }
    seen.set(s, m);
  }
  if (sttOk) pass('B2 sttErrorMessage returns a real sentence for ' + STATUSES.join('/'));
  if (seen.get(429) && seen.get(500) && seen.get(429) !== seen.get(500)) pass('B2 a rate limit and an outage do not read the same');
  else fail('B2 sttErrorMessage(429) and sttErrorMessage(500) are indistinguishable');

  // B3: a DENIED microphone must name the permission -- it is the only failure the user can fix.
  const denied = sandbox.micErrorMessage({ name: 'NotAllowedError' });
  const generic = sandbox.micErrorMessage({ name: 'WhateverError' });
  const missing = sandbox.micErrorMessage({ name: 'NotFoundError' });
  if (nonEmpty(denied) && nonEmpty(generic) && nonEmpty(missing)) pass('B3 micErrorMessage answers denied/absent/unknown with real sentences');
  else fail('B3 micErrorMessage returned an empty message for one of denied/absent/unknown');
  if (denied !== generic && denied !== missing) pass('B3 a DENIED permission is distinguishable from a broken/absent device');
  else fail('B3 a denied permission reads the same as a missing device -- the user cannot act on it');
  // The denial message must tell the user where to go. Needle is a bare word, never printed.
  if (denied.indexOf('إعدادات') !== -1) pass('B3 the denial message points at the settings screen');
  else fail('B3 the denial message does not tell the user where to grant the permission');
}

// B4 (T4 fix 3, G3): the microphone messages name their error, and a BROWSER is sent to the
// browser's site settings, not to "the app settings" it does not have. micErrorMessage is EXECUTED
// once with a browser window (no ReactNativeWebView) and once with the app shell's, for every
// error name the call path can meet, and once for a failure after getUserMedia had succeeded.
function checkMicMessages(html) {
  const mic = extractDecl(html, 'const micErrorMessage = (e) => ');
  if (!mic) { fail('B4 micErrorMessage not found'); return; }
  const make = (win, over) => { const V3 = voice3(html, over); return new Function(...Object.keys(V3), 'window', mic + ';\nreturn micErrorMessage;')(...Object.values(V3), win); };
  let browser, shell, named;
  try { browser = make({}); shell = make({ ReactNativeWebView: { postMessage() {} } }); named = make({}, { VOICE7_LINES: 'false' }); }
  catch (e) { fail('B4 micErrorMessage does not evaluate: ' + e.message); return; }
  const TAG = ' (' + U(0x0631) + U(0x0645) + U(0x0632) + ': ';          // the stt messages' own word for "code"
  const BROWSER_PLACE = U(0x0627) + U(0x0644) + U(0x0645) + U(0x062A) + U(0x0635) + U(0x0641) + U(0x0651) + U(0x062D);   // the browser
  const APP_PLACE = U(0x0627) + U(0x0644) + U(0x062A) + U(0x0637) + U(0x0628) + U(0x064A) + U(0x0642);                  // the app
  // VOICE7-L4 (2027-01-01) CUT AGAIN. Before: every line ended with the error's English NAME (G3, T4 fix 3). Now it ends with a NUMBER
  // -- 1 NotAllowedError, 2 NotFoundError, 3 NotReadableError, 4 OverconstrainedError, 5 AbortError, 6 SecurityError, 9 any other --
  // and the name goes to the console. The third column is that number.
  const ROWS = [
    ['NotAllowedError', 9, 1], ['PermissionDeniedError', 9, 9], ['SecurityError', 9, 6],
    ['NotReadableError', 10, 3], ['TrackStartError', 10, 9],
    ['NotFoundError', 11, 2], ['DevicesNotFoundError', 11, 9],
    ['AbortError', 12, 5], ['TypeError', 12, 9], ['NotSupportedError', 12, 9], ['InvalidStateError', 12, 9], ['OverconstrainedError', 12, 4],
  ];
  const untagged = [];
  for (const [n, , code] of ROWS) for (const [where, f] of [['browser', browser], ['shell', shell]]) {
    const m = f({ name: n });
    if (!(typeof m === 'string' && m.endsWith(TAG + code + ')') && !/[A-Za-z]/.test(m))) untagged.push(where + ':' + n);
  }
  if (!untagged.length) pass('B4 rows 9-12 end with the error\'s NUMBER and hold no English name, in a browser and in the shell (' + ROWS.length + ' names x 2) [VOICE7-L4: cut again, it was the name]');
  else fail('B4 messages without their error\'s number, or with an English name: ' + untagged.join(', '));
  if (ROWS.every(([n]) => named({ name: n }).endsWith(TAG + n + ')'))) pass('B4 ...and with VOICE7_LINES shut every line ends with the name again, as before');
  else fail('B4 with VOICE7_LINES shut the lines do not end with the error\'s name');
  const bDenied = browser({ name: 'NotAllowedError' }), sDenied = shell({ name: 'NotAllowedError' });
  if (bDenied.indexOf(BROWSER_PLACE) !== -1 && bDenied.indexOf(APP_PLACE) === -1) pass('B4 in a browser, a denied microphone points at the browser settings, not the app settings');
  else fail('B4 in a browser, the denial still points at the app settings');
  if (sDenied.indexOf(APP_PLACE) !== -1 && sDenied !== bDenied) pass('B4 in the app shell, the denial keeps its app-settings text');
  else fail('B4 in the app shell, the denial text changed');
  const same = (a, b) => a.slice(0, a.lastIndexOf(TAG)) === b.slice(0, b.lastIndexOf(TAG));
  const rec = browser({ name: 'NotSupportedError', afterOpen: true }), ctxDenied = browser({ name: 'NotAllowedError', afterOpen: true });
  if (rec.endsWith(TAG + '9)') && ctxDenied.endsWith(TAG + '1)')
    && same(rec, browser({ name: 'AbortError' })) && !same(ctxDenied, bDenied))
    pass('B4 a failure after getUserMedia succeeded keeps its own number and is never read as a permission answer [VOICE7-L4: cut again, it was the name]');
  else fail('B4 a recorder/AudioContext failure is folded into another row or loses its number');
}

// ===========================================================================
// CHECK C -- structure that cannot be executed outside a browser
// ===========================================================================
function checkStructure(html) {
  // C1: the cloud path is the LIVE path. If that flag ever goes false the SR gating below
  // is allowed to be strict again -- so state the assumption instead of assuming it.
  if (/const CALL_STT_CLOUD = true;/.test(html)) pass('C1 CALL_STT_CLOUD is on (cloud STT is the live path)');
  else { fail('C1 CALL_STT_CLOUD is not `true` -- re-derive this gate before shipping'); return; }

  // C2: the call screen must NOT be refused for a missing SpeechRecognition while the cloud
  // path is live. This is the check that was killing the whole feature on Android WebView.
  if (/if \(!SR && !CALL_STT_CLOUD\) \{/.test(html)) pass('C2 the SR bail-out is conditioned on !CALL_STT_CLOUD');
  else fail('C2 the call effect still bails on a missing SpeechRecognition regardless of CALL_STT_CLOUD');
  // The same invariant, through the shared factory: ezNewRecognition() returns NULL rather than
  // throwing when the browser has no engine -- and also when AI consent is absent, which is the
  // Apple 5.1.1(i) barrier. `rec` being null is the case the call effect already handles, so the
  // no-engine path and the no-consent path land on the one branch that was always correct.
  if (/const rec = ezNewRecognition\(\);/.test(html)) pass('C2 the recognizer is constructed only when an engine exists');
  else fail('C2 the recognizer is not built through ezNewRecognition -- the call effect can throw on engines without Web Speech');
  if (/const ezNewRecognition = \(\) => \{[\s\S]{0,400}?const SR = ezSpeechEngine\(\);\s*\r?\n\s*if \(!SR\) return null;/.test(html)) pass('C2 ...and that factory returns null instead of throwing when there is no engine');
  else fail('C2 the factory does not fail soft on a missing engine');
  if (/const ezNewRecognition = \(\) => \{\s*\r?\n\s*if \(!hasValidAIConsent\(\)\) return null;/.test(html)) pass('C2 ...and returns null before constructing anything when consent is absent');
  else fail('C2 the factory can construct a recognizer without AI consent');

  // C3: a getUserMedia rejection must SPEAK. The old body was `catch (e) { ...setCallState('idle'); }`.
  const startAt = html.indexOf('const startCloudListening = async () => {');
  if (startAt === -1) { fail('C3 startCloudListening not found'); }
  else {
    const body = braceSlice(html, startAt);
    // VOICE7-L4: cut again -- the same line now goes through micShown (the sentence in the reader's language, then its number)
    if (body && /catch \(e\) \{[\s\S]*showCallError\((?:micShown\()?micErrorMessage\(e\)\)/.test(body)) {
      pass('C3 a microphone failure raises a named error instead of falling silent');
    } else fail('C3 startCloudListening still swallows its microphone failure');
    if (body && /stopCloudAll\(\);/.test(body)) pass('C3 a failed start releases the half-opened capture');
    else fail('C3 a failed start leaks the capture graph');
  }

  // C4: a FAILED /api/stt must not be answered by re-opening the microphone. That loop is
  // what made a dead vendor key look like a call that listened forever and answered nothing.
  const stopAt = html.indexOf('const stopCloudTurn = async () => {');
  if (stopAt === -1) { fail('C4 stopCloudTurn not found'); }
  else {
    const body = braceSlice(html, stopAt);
    if (!body) fail('C4 stopCloudTurn body unreadable');
    else {
      // VOICE3 (2026-12-29): the request lives in callWriteDown now (the same one writes a pause down early); the turn takes its message
      const wrote = extractDecl(html, 'const callWriteDown = async (blob, ctl, ms) => ') || body;
      if (/sttErrorMessage\(r\.status\)/.test(wrote) && /sttError = (?:wrote\.error|sttErrorMessage\(r\.status\))/.test(body)) pass('C4 a non-OK /api/stt is turned into a message');
      else fail('C4 a non-OK /api/stt is still discarded');
      // Read the failure branch as a BLOCK, not by regex distance. index.html is CRLF-pinned,
      // so any lookahead written against a bare \n silently scans past the closing brace and
      // "finds" the legitimate restart that lives further down. Brace-count instead.
      const errAt = body.indexOf('if (sttError) {');
      const errBranch = errAt === -1 ? null : braceSlice(body, errAt);
      if (!errBranch) fail('C4 the sttError branch not found');
      else {
        if (/showCallError\(sttError\);/.test(errBranch) && /return;/.test(errBranch)) pass('C4 an STT failure ends the turn with a visible error');
        else fail('C4 an STT failure does not end the turn with a visible error');
        // The ONE legitimate restart is the silence path below -- never this one.
        if (/startCloudListening\(/.test(errBranch)) fail('C4 the STT-failure branch still re-opens the microphone');
        else pass('C4 the STT-failure branch does NOT re-open the microphone');
        if (/setCallState\('idle'\)/.test(errBranch)) pass('C4 the STT-failure branch returns the call to idle');
        else fail('C4 the STT-failure branch leaves the call stuck mid-state');
      }
      if (/if \(!text\) \{ (?:if \(VOICE3_CALL\) showCallError\(FAINT_TURN_LINE\); )?startCloudListening\(\); return; \}/.test(body)) pass('C4 genuine silence (OK + empty text) still keeps listening');
      else fail('C4 the genuine-silence path no longer keeps listening');
      // An empty catch on this path is exactly the regression. Reject it by shape.
      if (/catch \(e\) \{\s*\}/.test(body)) fail('C4 stopCloudTurn contains an empty catch block');
      else pass('C4 stopCloudTurn has no empty catch block');
    }
  }

  // C5: a technical HTTP status must not answer with the "did not understand" line.
  if (/return getFriendlyError\('technical', p\.gender\);/.test(html)) pass('C5 the non-2xx fallback answers with the technical wording');
  else fail('C5 the non-2xx fallback does not use the technical wording');
  const okAt = html.indexOf('if (!response.ok) {');
  if (okAt !== -1) {
    const body = braceSlice(html, okAt);
    if (body && /getFriendlyError\('general'/.test(body)) fail('C5 the !response.ok branch STILL falls back to the general "did not understand" line');
    else pass('C5 the !response.ok branch never falls back to the general "did not understand" line');
  } else fail('C5 the !response.ok branch not found');

  // C6: an error raised during a call has to be rendered ON the call screen. It used to be
  // rendered only in the chat view -- written to a screen nobody was looking at.
  if (/<CallScreen[^>]*error=\{voiceError\}/.test(html)) pass('C6 the call screen receives voiceError');
  else fail('C6 the call screen is not given voiceError');
  if (/function CallScreen\(\{[^}]*\berror\b[^}]*\}\)/.test(html)) pass('C6 CallScreen accepts an error prop');
  else fail('C6 CallScreen does not accept an error prop');
  if (/\{error \? <div style=\{s\.callErrorBanner\}/.test(html)) pass('C6 CallScreen renders the error banner');
  else fail('C6 CallScreen does not render an error banner');
  if (/callErrorBanner: \{/.test(html)) pass('C6 callErrorBanner style exists');
  else fail('C6 callErrorBanner style missing');
}

// ===========================================================================
// CHECK E -- the call's speech pump, EXECUTED on the client's own code
// ===========================================================================
// E1 (T4 fix 1, P1): the early-released lead arrives ending on its full stop with nothing after
// it. The sentence-end rule used to need whitespace AFTER the stop, so the lead stayed silent
// until the next delta (~10 s on the live probe). A stop at the very end of the received text
// now ends a sentence -- but never after a digit, where "3." may still become "3.5".
const U = (cp) => String.fromCharCode(cp);
function checkSpeechPump(html) {
  const cutSrc = extractDecl(html, 'const lastSentenceCut = (s) => ');
  const splitSrc = extractDecl(html, 'const splitSpeechIntoSentences = (prose) => ');
  if (!cutSrc || !splitSrc) { fail('E1 lastSentenceCut / splitSpeechIntoSentences not found'); return; }
  let lastSentenceCut, split;
  try {
    // formatForTTS is the identity here: E1 is about WHERE the stream cuts, not what TTS hears.
    // VOICE7-E2: the splitter reads names of the voice's own block (a told name stays with its sentence); they are handed over as the client has them
    const V3 = voice3(html); delete V3.formatForTTS; delete V3.VOICE3_EAR_TEXT;
    ({ lastSentenceCut, split } = new Function(...Object.keys(V3), 'formatForTTS', 'VOICE3_EAR_TEXT',
      cutSrc + ';\n' + splitSrc + ';\nreturn { lastSentenceCut, split: splitSpeechIntoSentences };')(...Object.values(V3), (t) => String(t), true));
  } catch (e) { fail('E1 extracted speech code does not evaluate: ' + e.message); return; }

  const cases = [
    ['end full stop (Arabic word)', U(0x0635) + U(0x064A) + U(0x0627) + U(0x0645) + ' ' + U(0x0642) + U(0x0648) + U(0x0644) + '.', 9],
    ['ASCII letter then stop (H3: a domain may go on)', 'abc def.', 0], ['end !', 'abc def!', 8], ['end ?', 'abc def?', 8],
    ['end Arabic ?', 'abc def' + U(0x061F), 8], ['end ellipsis char', 'abc def' + U(0x2026), 8],
    ['end three dots', 'abc def...', 10],
    ['digit then stop', 'costs 3.', 0], ['Arabic-Indic digit then stop', 'costs ' + U(0x0663) + '.', 0],
    ['no stop', 'abc def', 0], ['stop + space mid-text', 'abc. def', 5], ['newline mid-text', 'abc\ndef', 4],
  ];
  let bad = cases.filter(([, s, want]) => lastSentenceCut(s) !== want).map(([n]) => n);
  if (bad.length) fail('E1 lastSentenceCut wrong for: ' + bad.join(', '));
  else pass('E1 lastSentenceCut: a stop at the end of the text is a sentence end (not after a digit); mid-text rules unchanged');

  // The probe-3 shape: a 115-char lead ending on its stop, then the rest in one later delta.
  const word = U(0x0635) + U(0x064A) + U(0x0627) + U(0x0645);   // an Arabic word, never printed
  let lead = '';
  while (lead.length < 114) lead += (lead ? ' ' : '') + word;
  lead = lead.slice(0, 114) + '.';
  const rest = '\n' + 'The ruling is restated here in a longer second sentence, with a clause.'
    + ' A third sentence follows' + U(0x061F) + ' And a closing ' + word + '.';   // H3: ends on an Arabic word, as a real reply does
  const deltas = [lead, rest];
  let full = '', consumed = 0; const perDelta = []; const spoken = [];
  for (const d of deltas) {                  // the same arithmetic as feed() for tag-free prose
    full += d;
    const region = full.slice(consumed);
    const cut = lastSentenceCut(region);
    const segs = cut > 0 ? split(region.slice(0, cut)) : [];
    consumed += cut;
    perDelta.push(segs.length); spoken.push(...segs);
  }
  spoken.push(...split(full.slice(consumed)));   // finish(): whatever is left
  if (lead.length === 115 && perDelta[0] === 1) pass('E1 a 115-char lead ending on its stop is enqueued after delta 1 (1 segment, was 0)');
  else fail('E1 the lead is not enqueued after delta 1: segments=' + perDelta[0] + ' lead=' + lead.length);
  const whole = split(full);
  if (spoken.join('\u0000') === whole.join('\u0000')) pass('E1 text sent to speech across both deltas is byte-identical to speaking the whole reply');
  else fail('E1 streamed segments differ from the whole reply: ' + spoken.length + ' vs ' + whole.length);
}

// E2 (T4 fix 1, P2): the pump fetched segment N+1's audio only after segment N had finished
// playing, so every sentence was preceded by a silence as long as its TTS request. It now
// starts N+1's fetch the moment N is ready to play -- one ahead, the way speakReply does.
// createCallSpeechStream is EXECUTED here on a simulated clock: TTS 1.5 s, playback 8 s.
const TTS_MS = 1500, PLAY_MS = 8000;
async function simulatePump(html, opts) {
  const src = extractDecl(html, 'const createCallSpeechStream = () => ');
  if (!src) throw new Error('createCallSpeechStream not found');
  let now = 0, seqn = 0; const timers = [];
  const at = (ms, fn) => timers.push({ t: now + ms, n: seqn++, fn });
  const drain = async () => { for (let i = 0; i < 4; i++) await new Promise((r) => setImmediate(r)); };
  const sequenceIdRef = { current: 0 };
  const log = { fetches: [], plays: [], aborted: 0 };
  let stopPlaying = null;
  const takeAudioFocus = () => { const f = stopPlaying; stopPlaying = null; if (f) f(); };
  const fetchSpeechAudio = (text, myId, signal) => new Promise((resolve) => {
    const rec = { text, t: now, pending: true }; log.fetches.push(rec);
    if (signal) signal.addEventListener('abort', () => { if (rec.pending) { rec.pending = false; log.aborted++; resolve(null); } });
    at(TTS_MS, () => {
      if (!rec.pending) return;
      rec.pending = false;
      if (myId !== sequenceIdRef.current) return resolve(null);
      resolve(opts.fail && opts.fail(text) ? { kind: 'failed', line: 'line' } : { kind: 'blob', url: text, consumed: false });
    });
  });
  const playPreparedSpeech = async (pr, myId) => {
    if (!pr) return;
    const r = await pr;
    if (!r || myId !== sequenceIdRef.current) return;
    if (r.kind === 'failed') return 'failed';
    r.consumed = true;
    takeAudioFocus();
    const rec = { text: r.url, start: now, end: null }; log.plays.push(rec);
    await new Promise((res) => {
      let done = false;
      const fin = () => { if (done) return; done = true; rec.end = now; res(); };
      stopPlaying = fin; at(PLAY_MS, fin);
    });
  };
  const split = (t) => String(t).split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
  const deps = {
    sequenceIdRef, takeAudioFocus, setIsSpeaking: () => {}, fetchSpeechAudio, playPreparedSpeech,
    splitSpeechIntoSentences: split, speechPieces: split, ezEarText: (t) => t, ezEarNames: () => ({}), VOICE3_EAR_TEXT: true, stripIncompleteTags: (t) => t,
    resolveWorshipTags: async (t) => t, deriveCaps: () => ({ band: 'adult' }), profileRef: { current: {} },
    buildAudioSequence: (t) => split(t).map((s) => ({ kind: 'speak', text: s })),
    playSurahRecitation: async () => {}, playDhikrRecitation: async () => {},
    playRecitation: async (sNum, aNum) => { if (opts.recited) log.plays.push({ text: 'verse ' + sNum + ':' + aNum, start: now, end: now }); },   // VOICE7-K: a verse keeps its place
    URL: { revokeObjectURL: () => {} },
    EZ_TTS_SOURCE_LINE_SRC: evalConst(html, 'EZ_TTS_SOURCE_LINE_SRC'),
  };
  Object.assign(deps, opts.deps || {});
  for (const [k, v] of Object.entries(voice3(html, opts.over))) if (!(k in deps)) deps[k] = v;   // VOICE7-E1: the stream reads more names of the voice's own block (a stored fatwa's form); the stand-ins above stay
  const names = Object.keys(deps);
  const make = new Function(...names, src + ';\nreturn createCallSpeechStream;')(...names.map((k) => deps[k]));
  const stream = make();
  const text = opts.full || 'Sentence one is here. Sentence two is here. Sentence three is here. Sentence four is here.';
  let settled = false;
  let fed = '';
  if (opts.gap) {   // VOICE7-K: the reply arrives over time (a piece every opts.gap ms), and its end comes at opts.finishAt
    (opts.deltas || [text]).forEach((d, i) => { fed += d; const upTo = fed; at(i * opts.gap, () => stream.feed(upTo)); });
    if (opts.replace) at(opts.replace.at, () => stream.feed(opts.replace.text, { replaced: true }));   // the server takes its answer back and sends another (ezik_replace)
    at(opts.finishAt, () => { stream.finish(opts.replace ? opts.replace.text : text).then(() => { settled = true; }); });
  } else {
    for (const d of (opts.deltas || [text])) { fed += d; stream.feed(fed); }
    stream.finish(text).then(() => { settled = true; });
  }
  if (opts.hangUpAt !== undefined) at(opts.hangUpAt, () => { sequenceIdRef.current++; takeAudioFocus(); });
  for (let guard = 0; guard < 10000; guard++) {
    await drain();
    if (!timers.length) break;
    timers.sort((a, b) => a.t - b.t || a.n - b.n);
    const x = timers.shift(); now = x.t; x.fn();
  }
  await drain();
  const gaps = [];
  for (let i = 1; i < log.plays.length; i++) gaps.push(log.plays[i].start - log.plays[i - 1].end);
  return { log, gaps, settled, text: split(text) };
}
async function checkPrefetch(html) {
  let a, f, h;
  try {
    a = await simulatePump(html, {});
    f = await simulatePump(html, { fail: (t) => /two/.test(t) });
    h = await simulatePump(html, { hangUpAt: TTS_MS + PLAY_MS + 500 });
  } catch (e) { fail('E2 createCallSpeechStream does not run on the simulated clock: ' + e.message); return; }
  info('E2 simulated TTS=' + TTS_MS + 'ms play=' + PLAY_MS + 'ms: first audio at ' + (a.log.plays[0] ? a.log.plays[0].start : -1)
    + 'ms, gaps between segments [' + a.gaps.join(',') + ']ms');
  if (a.gaps.length === 3 && a.gaps.every((g) => g === 0)) pass('E2 no silence between spoken sentences: the next one is fetched while the current one plays');
  else fail('E2 silence between sentences: gaps=[' + a.gaps.join(',') + ']ms (TTS latency ' + TTS_MS + 'ms)');
  if (a.log.plays.length === 4 && a.log.plays.every((p, i) => p.text === a.text[i]) && a.settled) pass('E2 all four sentences play once, in order, and finish() resolves');
  else fail('E2 order or completeness broken: played ' + a.log.plays.length + ' of 4');
  const ahead = a.log.fetches.filter((x) => a.log.plays.some((p) => p.start <= x.t && x.t < p.end)).length;
  if (a.log.fetches.length === 4 && ahead === 3) pass('E2 exactly one fetch ahead: each later fetch starts while the previous sentence plays');
  else fail('E2 fetch pattern wrong: fetches=' + a.log.fetches.length + ' started-during-playback=' + ahead);
  // VOICE3-G5 (2026-12-29, the owner's order): this row used to want the failed sentence SKIPPED and the rest played, so a reader lost
  // the middle of an answer without a word. A sentence that failed ends the reading: nothing after it is said or asked for.
  if (f.log.plays.map((p) => p.text).join('|') === a.text[0] && f.log.fetches.length === 2 && f.settled) pass('E2 a failed segment ends the reading: nothing after it is said or asked for, and the stream settles');
  else fail('E2 after a failed segment the reading goes on: played ' + f.log.plays.length + ', asked for ' + f.log.fetches.length + ', settled=' + f.settled);
  const hangAt = TTS_MS + PLAY_MS + 500;
  const late = h.log.plays.filter((p) => p.start >= hangAt).length;
  if (late === 0 && h.settled) pass('E2 hang-up mid-sentence: nothing plays afterwards and the stream settles');
  else fail('E2 audio after hang-up: ' + late + ' segment(s) started after it, settled=' + h.settled);
  if (h.log.aborted >= 1) pass('E2 hang-up aborts the prefetch still in flight');
  else fail('E2 hang-up leaves the prefetch running (no abort seen)');
}

// E3 (T4 fix 2, F1 -- the owner's option A): in SPEECH only, a line starting with the source
// label, every URL and every site or domain name are silent; the hadith's collector -- "(Muslim)",
// "rawahu Muslim", the <hadith narrator> -- and its grading are still spoken. The client's own
// formatForTTS, splitSpeechIntoSentences, buildAudioSequence and createCallSpeechStream are
// EXECUTED: once as the listen button speaks a whole reply, once as the call streams it in two
// deltas whose boundary falls INSIDE the source line, after a full stop.
// VOICE3: the client's own path from an answer to the pieces that are asked for, evaluated in one scope: the text for the ear, the
// sentences, the cuts, the sequence. On a client before VOICE3 the ear's text is the text itself.
function speechOf(html, over) {   // over: one of the voice block's constants turned, for a row on what it shuts
  const get = (h) => extractDecl(html, h);
  const seq = get('const buildAudioSequence = (text, started) => ') || get('const buildAudioSequence = (text) => ');
  const srcs = [get('const formatForTTS = (text) => '), get('const splitSpeechIntoSentences = (prose) => '), seq];
  if (srcs.some((x) => !x)) return { missing: 'the client speech code was not found' };
  const pieces = (/\n\s*(const speechPieces = [^\n]*;)/.exec(html) || [])[1] || 'const speechPieces = (prose) => splitSpeechIntoSentences(prose);';
  try {
    const env = Object.assign({
      stripIncompleteTags: (t) => String(t == null ? '' : t), ezikStripIncomplete: (t) => String(t == null ? '' : t),
      resolveHadithAttribution: (narrator, ruling) => ({ narrator, ruling }), readStepsTitle: () => '',
      resolveSurahNumber: (n, m) => parseInt(m, 10) || 0,
      EZIK_NOTICE_ALL: evalConst(html, 'EZIK_NOTICE_ALL') || /(?!)/g, EZ_TTS_SOURCE_LINE_SRC: evalConst(html, 'EZ_TTS_SOURCE_LINE_SRC'),
    }, voice3(html, over));
    const names = Object.keys(env);
    const fx = new Function(...names, srcs[0] + ';\n' + srcs[1] + ';\n' + pieces + '\n' + srcs[2]
      + ';\nreturn { formatForTTS, splitSpeechIntoSentences, speechPieces, buildAudioSequence };')(...names.map((k) => env[k]));
    fx.ear = env.ezEarText || ((t) => t);
    fx.names = env.ezEarNames || (() => ({}));
    fx.on = !!env.VOICE3_EAR_TEXT;
    // what the listen button asks for, in one string: speakReply -> ezEarText -> buildAudioSequence -> formatForTTS
    fx.said = (t) => fx.buildAudioSequence(fx.ear(t)).filter((p) => p.kind === 'speak').map((p) => fx.formatForTTS(p.text)).join(' ');
    // VOICE7-E: the same, request by request, as the voice is sent them (the ear's mark of a reply that is not Arabic leaves before the request)
    fx.reqs = (t) => fx.buildAudioSequence(fx.ear(t)).filter((p) => p.kind === 'speak').map((p) => fx.formatForTTS(p.text).split('\uE003').join(''));
    return fx;
  } catch (e) { return { missing: 'the client speech code does not evaluate: ' + e.message }; }
}
async function checkSpokenAttribution(html) {
  const fx = speechOf(html);
  if (fx.missing) { fail('E3 ' + fx.missing); return; }
  const env = { EZ_TTS_SOURCE_LINE_SRC: evalConst(html, 'EZ_TTS_SOURCE_LINE_SRC') };
  const lead = 'الصلاة في وقتها واجبة على كل مسلم بالغ عاقل.';
  // The call bans tags, so its reply is tag-free prose (a tag would stop the stream at once and
  // hand everything to finish()); the listen button's reply also carries a <hadith> card.
  const HADITH = '<hadith narrator="مسلم" ruling="صحيح">إنما الأعمال بالنيات</hadith>\n';
  const body = 'قال النبي: إنما الأعمال بالنيات (مسلم). وفي لفظ رواه مسلم أيضا، وهو حديث صحيح.\n'
    + 'وللمزيد راجع binothaimeen.net أو (islamqa.info) أو اكتب إلى info@dorar.net\n'
    + 'https://binbaz.org.sa/fatwas/123?x=cos\n'
    + '**المصادر:** فتاوى نور على الدرب. الجزء الثالث binbaz.org.sa\n'
    + 'والله أعلم.';
  const reply = lead + '\n' + body;
  const card = lead + '\n' + HADITH + body;
  const replyBefore = require('crypto').createHash('sha256').update(reply).digest('hex');
  const cardBefore = require('crypto').createHash('sha256').update(card).digest('hex');
  // VOICE3-T2 (2026-12-29): "(مسلم)" stood here. A collector alone in brackets is no longer said bare: it is told as "رواه مسلم".
  const KEEP = [fx.on ? 'بالنيات، رواه مسلم' : '(مسلم)', 'رواه مسلم', 'حديث صحيح', 'والله أعلم'];
  const DROP = ['binothaimeen', 'islamqa', 'dorar', 'binbaz', 'http', 'المصادر', 'نور على الدرب', 'الجزء الثالث', '( )', '()'];
  const judge = (label, spoken, extra) => {
    const want = KEEP.concat(extra || []);
    const kept = want.filter((k) => !spoken.includes(k)).length;
    const leaked = DROP.filter((d) => spoken.includes(d)).length;
    if (kept === 0) pass('E3 ' + label + ': the collector and the grading are still spoken (' + want.length + ' of ' + want.length + ')');
    else fail('E3 ' + label + ': ' + kept + ' of ' + want.length + ' collector/grading needles missing from speech');
    if (leaked === 0) pass('E3 ' + label + ': no source line, URL or domain name reaches speech (0 of ' + DROP.length + ' needles)');
    else fail('E3 ' + label + ': ' + leaked + ' of ' + DROP.length + ' source/URL/domain needles reach speech');
  };
  // (a) the listen button: speakReply -> buildAudioSequence -> fetchSpeechAudio(formatForTTS)
  // the card's collector and grading become prose: "rawa Muslim: <matn>. sahih."
  judge('listen button', fx.said(card), ['مسلم:', 'بالنيات. صحيح.']);
  // (b) the call: two deltas; the boundary sits after the full stop INSIDE the source line
  const split = reply.indexOf('الجزء الثالث');
  let r;
  try {
    r = await simulatePump(html, {
      full: reply, deltas: [reply.slice(0, split), reply.slice(split)],
      deps: Object.assign({}, voice3(html), { splitSpeechIntoSentences: fx.splitSpeechIntoSentences, speechPieces: fx.speechPieces,
        buildAudioSequence: fx.buildAudioSequence, EZ_TTS_SOURCE_LINE_SRC: env.EZ_TTS_SOURCE_LINE_SRC }),
    });
  } catch (e) { fail('E3 the call pump does not run on the fixture: ' + e.message); return; }
  judge('call, streamed', r.log.fetches.map((f) => fx.formatForTTS(f.text)).join(' '));
  if (r.log.fetches.length && fx.formatForTTS(r.log.fetches[0].text).startsWith(lead.slice(0, 20)) && r.settled)
    pass('E3 call: the lead is still spoken first and the stream settles');
  else fail('E3 call: the lead is not spoken first, or the stream did not settle');
  const replyAfter = require('crypto').createHash('sha256').update(reply).digest('hex');
  const cardAfter = require('crypto').createHash('sha256').update(card).digest('hex');
  if (replyAfter === replyBefore && cardAfter === cardBefore) pass('E3 the written reply is byte-identical after both speech paths ran (sha256 ' + replyAfter.slice(0, 8) + ')');
  else fail('E3 the written reply changed');
}

// E4 (T4 fix 2, F2): after answer 1 the call went back to listening while its own voice was still
// coming out of the speaker, and a faint tail was transcribed as a question nobody asked. The mic
// re-opened on the <audio> element's `ended`, which marks the end of the ELEMENT's clock (measured
// in Chrome 152: +44..+75 ms after the duration) -- not the end of what the output device still
// holds in its buffer. runCallTurn now waits out the device's reported output latency first.
// runCallTurn is EXECUTED on a simulated clock: three segments of 2 s each, a device that keeps
// sounding L ms after `ended`, and the moment startCallListening is called is recorded.
async function simulateRearm(html, opts) {
  const turnSrc = extractDecl(html, 'const runCallTurn = async (text) => ');
  if (!turnSrc) throw new Error('runCallTurn not found');
  const tailSrc = extractDecl(html, 'const waitForSpeakerTail = () => ');
  let now = 0, seqn = 0; const timers = [];
  const at = (ms, fn) => timers.push({ t: now + ms, n: seqn++, fn });
  const fakeSetTimeout = (fn, ms) => { at(Math.max(0, ms || 0), fn); return seqn; };
  const SEG_MS = 2000, SEGS = 3;
  const plays = [];
  const callGenRef = { current: 1 };
  const callActiveRef = { current: false };
  const rec = { micAt: null, reopened: 0 };
  const createCallSpeechStream = () => ({
    feed: () => {},
    finish: () => new Promise((resolve) => {
      let k = 0;
      const next = () => {
        if (k === SEGS) return resolve();
        const start = now; k++;
        at(SEG_MS, () => { plays.push({ start, ended: now, audibleUntil: now + opts.latencyMs }); next(); });
      };
      next();
    }),
  });
  const deps = {
    callGenRef, callActiveRef, callMutedRef: { current: false }, abortRef: { current: null },
    setCallHeard: () => {}, setCallHeardWords: () => {}, setCallState: () => {}, clearInactivityTimer: () => {}, cancelAudio: () => {},
    messages: [], sliceHistoryForAPI: (m) => m, profile: {}, CALL_STREAM_SPEECH: true, createCallSpeechStream,
    callAI: async (h, p, o) => { o.onDelta('Reply one. Reply two. Reply three.'); return 'Reply one. Reply two. Reply three.'; },
    getFriendlyError: () => 'err', setMessages: () => {}, saveMessages: () => {}, speakReply: async () => {},
    childVoiceBlocked: () => false,
    startCallListening: () => { rec.micAt = now; rec.reopened++; callActiveRef.current = true; },
    setTimeout: fakeSetTimeout,
    vadCtxRef: { current: { outputLatency: opts.reportedLatencyMs / 1000 } },
  };
  let waitForSpeakerTail;
  if (tailSrc) {
    const cap = (/\n\s*const SPEAKER_TAIL_MAX_MS = (\d+);/.exec(html) || [])[1];
    deps.SPEAKER_TAIL_MAX_MS = Number(cap);
    const tn = ['vadCtxRef', 'setTimeout', 'SPEAKER_TAIL_MAX_MS'];
    waitForSpeakerTail = new Function(...tn, tailSrc + ';\nreturn waitForSpeakerTail;')(...tn.map((k) => deps[k]));
  }
  deps.waitForSpeakerTail = waitForSpeakerTail;
  const names = Object.keys(deps);
  const runCallTurn = new Function(...names, turnSrc + ';\nreturn runCallTurn;')(...names.map((k) => deps[k]));
  let settled = false;
  runCallTurn('question').then(() => { settled = true; });
  if (opts.hangUpAt !== undefined) at(opts.hangUpAt, () => { callGenRef.current++; });
  const drain = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r)); };
  for (let guard = 0; guard < 10000; guard++) {
    await drain();
    if (!timers.length) break;
    timers.sort((a, b) => a.t - b.t || a.n - b.n);
    const x = timers.shift(); now = x.t; x.fn();
  }
  await drain();
  const last = plays[plays.length - 1];
  return { plays, micAt: rec.micAt, reopened: rec.reopened, settled, lastEnded: last && last.ended, lastAudible: last && last.audibleUntil };
}
async function checkRearm(html) {
  const L = 120;   // a device that keeps sounding 120 ms after `ended`, and says so
  let a, z, h;
  try {
    a = await simulateRearm(html, { latencyMs: L, reportedLatencyMs: L });
    z = await simulateRearm(html, { latencyMs: 0, reportedLatencyMs: 0 });
    h = await simulateRearm(html, { latencyMs: L, reportedLatencyMs: L, hangUpAt: 3 * 2000 + 50 });
  } catch (e) { fail('E4 runCallTurn does not run on the simulated clock: ' + e.message); return; }
  info('E4 simulated: 3 segments x 2000 ms, device latency ' + L + ' ms: last `ended` at ' + a.lastEnded
    + ' ms, audible until ' + a.lastAudible + ' ms, mic re-opened at ' + a.micAt + ' ms');
  const overlap = a.plays.filter((p) => a.micAt !== null && a.micAt < p.audibleUntil).length;
  if (a.reopened === 1 && overlap === 0) pass('E4 the mic re-opens only after the last segment has stopped sounding (0 of 3 segments overlap)');
  else fail('E4 the mic re-opens while our own voice is still sounding: ' + overlap + ' segment(s) overlap, mic at ' + a.micAt + ' ms, audible until ' + a.lastAudible + ' ms');
  if (z.reopened === 1 && z.micAt === z.lastEnded) pass('E4 a device that reports no latency adds no wait: the mic re-opens at `ended` (' + z.micAt + ' ms)');
  else fail('E4 a zero-latency device waits anyway: mic at ' + z.micAt + ' ms, ended at ' + z.lastEnded + ' ms');
  if (h.reopened === 0 && h.settled) pass('E4 a hang-up inside the tail wait re-opens nothing and the turn settles');
  else fail('E4 a hang-up inside the tail wait still re-opened the mic (' + h.reopened + ')');
}

// E5 (T4 fix 2, F3): dictation in the composer runs on the WebView's own SpeechRecognition (the
// Android shell injects no speech bridge), and on Android every start() plays the recognizer's own
// chime. The engine ends a session on its own schedule; onend restarted it unconditionally, so a
// reader who stayed silent heard the chime again after every empty session. A session that heard
// nothing now ends dictation instead; a session that heard words still restarts, as before.
// The dictation effect's own handlers are EXECUTED against a fake engine that counts start()s.
function simulateDictation(html, sessions) {
  const from = html.indexOf('    const recognition = ezNewRecognition();\n    if (!recognition) { recognitionRef.current = null; return; }');
  const to = from === -1 ? -1 : html.indexOf('\n  }, [aiConsent]);', from);
  if (from === -1 || to === -1) throw new Error('the dictation effect not found');
  const fake = { lang: '', continuous: false, interimResults: false };
  let starts = 0, box = '';
  const st = { listening: true };
  const deps = {
    ezNewRecognition: () => fake, recognitionRef: { current: null }, childVoiceBlocked: () => false,
    hasValidAIConsent: () => true, shouldListenRef: { current: true }, setIsListening: (v) => { st.listening = v; },
    baseTextRef: { current: '' }, transcriptRef: { current: '' },
    joinSpeech: (a, b) => [a, b].filter((x) => x && String(x).trim()).join(' '),
    setInput: (v) => { box = v; }, ezStartRecognition: () => { starts++; return true; }, ezKillRecognizer: () => {},
    setVoiceError: () => {}, setTimeout: () => 0,
    dictationOpenRef: { current: true }, dictationEndWaiterRef: { current: null },
  };
  Object.assign(deps, voice3(html));
  const names = Object.keys(deps);
  new Function(...names, html.slice(from, to))(...names.map((k) => deps[k]));
  const result = (t, isFinal) => { const r = [{ transcript: t }]; r.isFinal = isFinal; return r; };
  for (const words of sessions) {
    if (!deps.shouldListenRef.current) break;         // dictation already ended: nothing restarts it
    if (words) { fake.onresult({ results: [result(words, false)] }); fake.onresult({ results: [result(words, true)] }); }
    else fake.onerror({ error: 'no-speech' });
    fake.onend();
  }
  return { starts, box, listening: st.listening };
}
function checkDictationRestart(html) {
  let silent, spoke;
  try {
    silent = simulateDictation(html, [null, null, null, null, null]);
    spoke = simulateDictation(html, ['first words', 'second words', null, null, null]);
  } catch (e) { fail('E5 the dictation handlers do not run: ' + e.message); return; }
  info('E5 five silent sessions -> ' + silent.starts + ' restart(s); two spoken then three silent -> ' + spoke.starts + ' restart(s)');
  if (silent.starts === 0 && silent.listening === false) pass('E5 a session that heard nothing is not restarted: no second chime, dictation ends');
  else fail('E5 silent sessions restart the recognizer (and its chime) ' + silent.starts + ' time(s)');
  if (spoke.starts === 2 && spoke.listening === false) pass('E5 a session that heard words still restarts (2), and the first silent one ends dictation');
  else fail('E5 restarts after speech changed: ' + spoke.starts + ' (want 2), listening=' + spoke.listening);
  if (spoke.box === 'first words second words') pass('E5 the dictated words stay in the box across the restart');
  else fail('E5 the dictated text was lost or doubled across the restart');
}

// E6 (T4 fix 3, G1): startCloudListening creates its capture AudioContext after an `await
// getUserMedia` inside the call's entry effect, not inside a tap. Chrome can create that context
// 'suspended', and a suspended context feeds the analyser flat samples: the VAD never hears the
// reader, the call sits in listening and ends itself after 45 s. The context is now resumed at
// once; if it stays suspended, one line asks for a tap, and a tap anywhere resumes it.
// startCloudListening and its helpers are EXECUTED on a simulated clock against a fake context
// that is either running, suspended-but-resumable, or suspended until a user activation.
async function simulateCapture(html, mode, tapAt) {
  const startSrc = extractDecl(html, 'const startCloudListening = async () => ');
  if (!startSrc) throw new Error('startCloudListening not found');
  const helpers = ['const clearCaptureTap = () => ', 'const resumeCapture = (ctx) => ',
    'const askTapForCapture = (ctx) => ', 'const ensureCaptureRunning = (ctx, myGen) => ', 'const stopCloudAll = () => ', 'const callWriteDown = async (blob, ctl, ms) => ', 'const writeDownSoFar = (mr) => ', 'const captureAlive = (stream) => ',
    'const letGoOfCapture = () => ', 'const watchCapture = (stream) => ']
    .map((h) => extractDecl(html, h)).filter(Boolean);
  const consts = ['CAPTURE_TAP_LINE', 'CAPTURE_RESUME_WAIT_MS'].map((n) => {
    const m = new RegExp('\\n\\s*(const ' + n + ' = [^\\n]*;)').exec(html);
    return m ? m[1] : '';
  }).join('\n');
  let now = 0, seqn = 0; const timers = [];
  const at = (ms, fn) => { timers.push({ t: now + Math.max(0, ms || 0), n: seqn++, fn }); return seqn; };
  let activation = false, speaking = false;
  const pending = [];
  const ctx = {
    state: mode === 'running' ? 'running' : 'suspended', resumes: 0, onstatechange: null, outputLatency: 0,
    start() { if (ctx.state === 'running') return; ctx.state = 'running'; if (ctx.onstatechange) ctx.onstatechange(); pending.splice(0).forEach((r) => r()); },
    resume() {
      ctx.resumes++;
      return new Promise((resolve) => {
        if (ctx.state === 'running') return resolve();
        pending.push(resolve);
        if (mode === 'resumable' || activation) at(20, () => ctx.start());   // allowed: runs a moment later
      });                                                                      // not allowed: stays pending (spec)
    },
    createAnalyser() {
      return { fftSize: 0, getByteTimeDomainData(buf) {
        for (let i = 0; i < buf.length; i++) buf[i] = (ctx.state === 'running' && speaking) ? (i % 2 ? 188 : 68) : 128;
      } };
    },
    createMediaStreamSource() { return { connect() {} }; },
    close() { ctx.state = 'closed'; },
  };
  const listeners = new Map();
  const win = {
    AudioContext: function () { return ctx; },
    addEventListener: (ev, fn) => { if (!listeners.has(ev)) listeners.set(ev, new Set()); listeners.get(ev).add(fn); },
    removeEventListener: (ev, fn) => { if (listeners.has(ev)) listeners.get(ev).delete(fn); },
  };
  const tap = () => {
    activation = true;
    for (const ev of ['pointerup', 'click']) for (const fn of Array.from(listeners.get(ev) || [])) fn({ type: ev });
    activation = false;
  };
  let voiceError = '';
  const shown = [];
  const setVoiceError = (v) => { voiceError = typeof v === 'function' ? v(voiceError) : v; shown.push({ t: now, v: voiceError }); };
  let heardAt = null;
  function FakeRecorder() { this.state = 'inactive'; this.mimeType = 'audio/webm'; }
  FakeRecorder.prototype.start = function () { this.state = 'recording'; };
  FakeRecorder.prototype.stop = function () { this.state = 'inactive'; };
  const deps = {
    hasValidAIConsent: () => true, setCallState: () => {}, callGenRef: { current: 1 },
    cloudStreamRef: { current: null }, navigator: { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [] }) } },
    mediaRecRef: { current: null }, cloudChunksRef: { current: [] }, MediaRecorder: FakeRecorder, pickRecMime: () => ({}),
    callActiveRef: { current: false }, vadCtxRef: { current: null }, window: win, vadAnalyserRef: { current: null },
    vadLastVoiceRef: { current: 0 }, VAD_RMS_ON: 0.02, VAD_SILENCE_MS: 1200, CLOUD_MAX_TURN_MS: 60000,
    armInactivityTimer: () => { if (heardAt === null) heardAt = now; }, stopCloudTurn: () => {},
    setTimeout: (fn, ms) => at(ms, fn), setCallHeard: () => {}, showCallError: (m) => setVoiceError(m),
    micErrorMessage: () => 'mic error', setVoiceError, captureTapOffRef: { current: null }, turnPeakRef: { current: 0 },
    Date: { now: () => now }, console: { error: () => {} }, faintTurn: () => false, callTurnExemptRef: { current: false },
    earlyTextRef: { current: null }, tinyTurnsRef: { current: 0 }, callClosingLineRef: { current: '' }, micTakenAtRef: { current: [] }, micTakenRef: { current: null },
  };
  Object.assign(deps, voice3(html));
  const names = Object.keys(deps);
  const startCloudListening = new Function(...names,
    consts + '\n' + helpers.join(';\n') + ';\n' + startSrc + ';\nreturn startCloudListening;')(...names.map((k) => deps[k]));
  const tapLine = (/\n\s*const CAPTURE_TAP_LINE = '([^']*)';/.exec(html) || [])[1] || null;
  at(500, () => { speaking = true; });
  if (tapAt !== undefined) at(tapAt, tap);
  startCloudListening();
  const drain = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r)); };
  const HORIZON = 3000;
  for (let guard = 0; guard < 100000; guard++) {
    await drain();
    if (!timers.length) break;
    timers.sort((a, b) => a.t - b.t || a.n - b.n);
    if (timers[0].t > HORIZON) break;
    const x = timers.shift(); now = x.t; x.fn();
  }
  await drain();
  const lineShownAt = (shown.find((e) => tapLine && e.v === tapLine) || {}).t;
  const lineGoneAt = lineShownAt === undefined ? undefined : (shown.find((e) => e.t >= lineShownAt && e.v !== tapLine) || {}).t;
  const live = Array.from(listeners.values()).reduce((n, s) => n + s.size, 0);
  return { resumes: ctx.resumes, state: ctx.state, heardAt, lineShownAt, lineGoneAt,
    lineNow: !!tapLine && voiceError === tapLine, live, tapLine };
}
async function checkCaptureResume(html) {
  let run, res, stuck, tapped;
  try {
    run = await simulateCapture(html, 'running');
    res = await simulateCapture(html, 'resumable');
    stuck = await simulateCapture(html, 'stuck');
    tapped = await simulateCapture(html, 'stuck', 1000);
  } catch (e) { fail('E6 startCloudListening does not run against a fake context: ' + e.message); return; }
  info('E6 running: resumes=' + run.resumes + ' heard@' + run.heardAt + ' | resumable: resumes=' + res.resumes + ' state=' + res.state
    + ' heard@' + res.heardAt + ' | stuck: line@' + stuck.lineShownAt + ' heard@' + stuck.heardAt
    + ' | stuck+tap@1000: state=' + tapped.state + ' line ' + tapped.lineShownAt + '->' + tapped.lineGoneAt + ' heard@' + tapped.heardAt);
  if (run.resumes === 0 && run.lineShownAt === undefined && run.heardAt === 500) pass('E6 a context that starts running is left alone and shows nothing new; speech is heard at once');
  else fail('E6 a running context was disturbed: resumes=' + run.resumes + ', line@' + run.lineShownAt + ', heard@' + run.heardAt);
  if (res.resumes >= 1 && res.state === 'running' && res.lineShownAt === undefined && res.heardAt === 500) pass('E6 a context that starts suspended is resumed, without the tap line, and hears speech');
  else fail('E6 a suspended context is not resumed: resumes=' + res.resumes + ', state=' + res.state + ', heard@' + res.heardAt);
  if (stuck.state === 'suspended' && stuck.lineNow && stuck.heardAt === null) pass('E6 a context that stays suspended shows the tap line (at ' + stuck.lineShownAt + ' ms) and it stays up');
  else fail('E6 a context that stays suspended shows no tap line: line@' + stuck.lineShownAt + ', state=' + stuck.state);
  if (tapped.state === 'running' && tapped.lineShownAt !== undefined && tapped.lineGoneAt !== undefined && !tapped.lineNow
    && tapped.heardAt !== null && tapped.heardAt >= 1000 && tapped.live === 0)
    pass('E6 a tap resumes it: the line leaves at ' + tapped.lineGoneAt + ' ms, the VAD sees speech at ' + tapped.heardAt + ' ms, no listener is left');
  else fail('E6 a tap does not bring the capture back: state=' + tapped.state + ', line gone@' + tapped.lineGoneAt + ', heard@' + tapped.heardAt + ', listeners=' + tapped.live);
}

// E7 (T4 fix 3, G2): the call's entry effect stopped the dictation recognizer and called
// getUserMedia at once. On Android the recognizer holds the microphone until its own onend, so a
// dictation session left open in the chat turned the call into «busy». When a session is open the
// first getUserMedia now waits for that onend, bounded by CALL_RESTART_GRACE_MS; with none, it
// runs at once. EXECUTED on a simulated clock: the real dictation effect, startListening, the
// call's entry effect, startCallListening and startCloudListening all run, in one scope, against a
// fake recognizer whose stop() fires onend after 400 ms, or never.
async function simulateHandOver(html, mode) {
  const dictFrom = html.indexOf('    const recognition = ezNewRecognition();\n    if (!recognition) { recognitionRef.current = null; return; }');
  const dictTo = dictFrom === -1 ? -1 : html.indexOf('\n  }, [aiConsent]);', dictFrom);
  const callAt = html.indexOf("  useEffect(() => {\n    if (screen !== 'call') return;");
  const callBody = callAt === -1 ? null : braceSlice(html, callAt + '  useEffect(() => '.length);
  const decls = ['const startListening = async () => ', 'const startCallListening = (armIdleClock = true) => ',
    'const startCloudListening = async () => ', 'const clearCaptureTap = () => ', 'const resumeCapture = (ctx) => ',
    'const askTapForCapture = (ctx) => ', 'const ensureCaptureRunning = (ctx, myGen) => ', 'const stopCloudAll = () => ']
    .map((h) => extractDecl(html, h));
  if (dictFrom === -1 || dictTo === -1 || !callBody || !decls[0] || !decls[1] || !decls[2]) throw new Error('a hand-over piece is missing');
  const constLine = (n) => { const m = new RegExp('\\n\\s*(const ' + n + ' = [^\\n]*;)').exec(html); return m ? m[1] : ''; };
  const grace = Number((/\n\s*const CALL_RESTART_GRACE_MS = (\d+);/.exec(html) || [])[1]);
  let now = 0, seqn = 0; const timers = [];
  const at = (ms, fn) => { timers.push({ t: now + Math.max(0, ms || 0), n: seqn++, fn }); return seqn; };
  const gum = [];
  let phase = 'chat';
  const engine = { starts: 0, open: false };
  const dictRec = {
    start() { engine.starts++; engine.open = true; },
    stop() {
      if (!engine.open) return;
      engine.open = false;
      if (mode === 'onend') at(400, () => { if (dictRec.onend) dictRec.onend(); });   // Android: onend comes later
    },
    abort() {},
  };
  let built = 0;
  const ctx = { state: 'running', onstatechange: null, outputLatency: 0, resume: async () => {}, close() {},
    createAnalyser: () => ({ fftSize: 0, getByteTimeDomainData(b) { b.fill(128); } }), createMediaStreamSource: () => ({ connect() {} }) };
  function FakeRecorder() { this.state = 'inactive'; }
  FakeRecorder.prototype.start = function () { this.state = 'recording'; };
  FakeRecorder.prototype.stop = function () { this.state = 'inactive'; };
  const ov = {
    screen: 'call', CALL_STT_CLOUD: true, DICTATE_CLOUD: false, isSpeaking: false, input: '',
    childVoiceBlocked: () => false, hasValidAIConsent: () => true, hasFounderToken: () => true,
    ezSpeechEngine: () => function () {}, ezNewRecognition: () => (built++ === 0 ? dictRec : null),
    ezStartRecognition: (r) => { if (!r) return false; r.start(); return true; }, ezKillRecognizer: () => {},
    navigator: { mediaDevices: { getUserMedia: async () => { gum.push({ t: now, phase }); return { getTracks: () => [] }; } } },
    window: { AudioContext: function () { return ctx; }, addEventListener() {}, removeEventListener() {} },
    MediaRecorder: FakeRecorder, setTimeout: (fn, ms) => at(ms, fn), clearTimeout: () => {},
    Date: { now: () => now }, console: { error: () => {} }, CALL_RESTART_GRACE_MS: grace,
  };
  Object.assign(ov, voice3(html));
  const stubs = {};
  const stub = () => { const f = function () {}; f.current = null; return f; };
  const scope = new Proxy(ov, {
    has: (t, k) => typeof k === 'string',
    get: (t, k) => {
      if (k === Symbol.unscopables) return undefined;
      if (k in t) return t[k];
      if (k in globalThis) return globalThis[k];
      if (!(k in stubs)) stubs[k] = /Ref$/.test(k) ? { current: null } : stub();
      return stubs[k];
    },
    set: (t, k, v) => { t[k] = v; return true; },
  });
  for (const k of ['callGenRef', 'shouldListenRef', 'recognitionRef', 'callMutedRef', 'callActiveRef', 'dictationOpenRef']) ov[k] = { current: k === 'callGenRef' ? 0 : null };
  ov.micTakenAtRef = { current: [] };
  ov.callMutedRef.current = false;
  ov.dictationOpenRef.current = false;
  // eslint-disable-next-line no-new-func
  const run = new Function('scope', 'with (scope) {\n' + ['CAPTURE_TAP_LINE', 'CAPTURE_RESUME_WAIT_MS', 'VAD_RMS_ON', 'VAD_SILENCE_MS', 'CLOUD_MAX_TURN_MS'].map(constLine).join('\n')
    + '\n' + decls.filter(Boolean).join(';\n') + ';\n'
    + 'const dictationEffect = () => {\n' + html.slice(dictFrom, dictTo) + '\n};\n'
    + 'const callEffect = () => ' + callBody + ';\n'
    + 'return { dictationEffect, callEffect, startListening };\n}');
  const fns = run(scope);
  fns.dictationEffect();
  if (mode !== 'none') await fns.startListening();          // the reader dictates in the chat
  const drain = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r)); };
  await drain();
  phase = 'call';
  fns.callEffect();                                          // ...then taps the call button
  const atOnce = gum.filter((g) => g.phase === 'call').length;
  for (let guard = 0; guard < 100000; guard++) {
    await drain();
    if (!timers.length) break;
    timers.sort((a, b) => a.t - b.t || a.n - b.n);
    if (timers[0].t > 10000) break;
    const x = timers.shift(); now = x.t; x.fn();
  }
  await drain();
  const callGum = gum.filter((g) => g.phase === 'call');
  return { first: callGum.length ? callGum[0].t : null, count: callGum.length, atOnce, grace, dictStarts: engine.starts };
}
async function checkHandOver(html) {
  let a, b, c;
  try {
    a = await simulateHandOver(html, 'onend');
    b = await simulateHandOver(html, 'never');
    c = await simulateHandOver(html, 'none');
  } catch (e) { fail('E7 the hand-over does not run: ' + e.message); return; }
  info('E7 bound CALL_RESTART_GRACE_MS=' + a.grace + ' | dictation open, onend at 400 ms: first getUserMedia at ' + a.first
    + ' ms | onend never: at ' + b.first + ' ms | no dictation: at ' + c.first + ' ms (in the entry tick: ' + (c.atOnce > 0) + ')');
  if (a.dictStarts === 1 && a.first === 400 && a.count === 1) pass('E7 with a dictation session open, the call opens the microphone only after its onend (400 ms)');
  else fail('E7 the call opens the microphone before the dictation onend: at ' + a.first + ' ms (onend at 400), ' + a.count + ' call(s)');
  if (b.first === b.grace && b.count === 1 && b.grace > 0) pass('E7 an onend that never comes is bounded: the microphone opens at ' + b.first + ' ms');
  else fail('E7 without an onend the call waits ' + b.first + ' ms (bound ' + b.grace + ')');
  if (c.first === 0 && c.atOnce === 1) pass('E7 with no dictation session the microphone opens at once, in the entry tick');
  else fail('E7 a call with no dictation session waited: first getUserMedia at ' + c.first + ' ms, in the entry tick: ' + c.atOnce);
}

// E8 (T4 fix 4, H1): in the owner's own recording the call heard one word as another and
// answered a question he never asked, and nothing on the screen showed what it had heard. The
// words of a turn's transcript are now shown under the state line, after a fixed prefix, from the
// moment the transcript arrives -- before the answer is requested -- until the next listening turn
// starts, and they are cleared on hang-up. They are display only and never reach speech.
// EXECUTED: CallScreen is compiled from app.jsx and rendered against a fake React; runCallTurn and
// startCallListening run on a simulated clock; the call's entry effect runs and its cleanup is
// called.
const HEARD_PREFIX = String.fromCharCode(0x0633, 0x0645, 0x0639, 0x062A, 0x064F, 0x3A, 0x20);
const HEARD_Q = String.fromCharCode(0x0639, 0x0634, 0x0631, 0x0629) + ' ' + String.fromCharCode(0x0635, 0x064A, 0x0627, 0x0645);
function renderCallScreen(html, props) {
  const from = html.indexOf('const CALL_TXT = {');
  const to = html.indexOf('\n// ====', html.indexOf('function CallScreen('));
  if (from === -1 || to <= from) throw new Error('CallScreen not found');
  const bb = require('./tools/babel-block.cjs');
  const code = bb.transformBabelBlock({ raw: html.slice(from, to), runtime: bb.PINNED_RUNTIME });
  const styleOf = (k) => {
    const m = new RegExp('\\n  ' + k + ': (\\{[^\\n]*\\}),\\r?\\n').exec(html);
    return m ? new Function('return (' + m[1] + ');')() : {};
  };
  const s = new Proxy({}, { get: (t, k) => (typeof k === 'string' ? styleOf(k) : undefined) });
  const React = { createElement: (type, p, ...children) => ({ type, props: p || {}, children: children.flat(Infinity) }) };
  const icon = () => null;
  const CallScreen = new Function('React', 's', 'window', 'A2_ICON_BACK', 'MoonStarsIcon', 'MicIcon', 'MicOffIcon', 'PhoneOffIcon',
    code + ';\nreturn CallScreen;')(React, s, undefined, null, icon, icon, icon, icon);
  const nodes = [];
  const walk = (n) => { if (!n || typeof n !== 'object') return; nodes.push(n); (n.children || []).forEach(walk); };
  walk(CallScreen(props));
  const text = (n) => (n && typeof n === 'object') ? (n.children || []).map(text).join('') : (n == null || n === false ? '' : String(n));
  return { nodes, text };
}
async function simulateHeardWords(html) {
  const turnSrc = extractDecl(html, 'const runCallTurn = async (text) => ');
  const listenSrc = extractDecl(html, 'const startCallListening = (armIdleClock = true) => ');
  const tailSrc = extractDecl(html, 'const waitForSpeakerTail = () => ');
  if (!turnSrc || !listenSrc || !tailSrc) throw new Error('runCallTurn / startCallListening / waitForSpeakerTail not found');
  let now = 0, seqn = 0; const timers = [];
  const at = (ms, fn) => { timers.push({ t: now + Math.max(0, ms || 0), n: seqn++, fn }); return seqn; };
  const REPLY = 'Reply one. Reply two.';
  let words = '';
  const log = [];
  const spoken = [];
  const deps = {
    callGenRef: { current: 1 }, callActiveRef: { current: false }, callMutedRef: { current: false }, abortRef: { current: null },
    setCallHeard: () => {},
    setCallHeardWords: (v) => { words = typeof v === 'function' ? v(words) : v; log.push({ t: now, ev: 'words', words }); },
    setCallState: (v) => { log.push({ t: now, ev: 'state:' + v, words }); },
    clearInactivityTimer: () => {}, cancelAudio: () => {}, armInactivityTimer: () => {},
    messages: [], sliceHistoryForAPI: (m) => m, profile: {}, CALL_STREAM_SPEECH: true,
    createCallSpeechStream: () => ({
      feed: (t) => { spoken.push(String(t)); },
      finish: (t) => { spoken.push(String(t)); return new Promise((r) => at(2000, r)); },
    }),
    callAI: async (h, p, o) => {
      log.push({ t: now, ev: 'request', words });
      await new Promise((r) => at(1500, r));
      o.onDelta(REPLY);
      return REPLY;
    },
    getFriendlyError: () => 'err', setMessages: () => {}, saveMessages: () => {},
    speakReply: async (t) => { spoken.push(String(t)); },
    childVoiceBlocked: () => false, hasValidAIConsent: () => true, hasFounderToken: () => true,
    CALL_STT_CLOUD: true, callTranscriptRef: { current: '' }, callBaseTextRef: { current: '' },
    startCloudListening: () => { log.push({ t: now, ev: 'listen', words }); },
    callRecognitionRef: { current: null }, ezStartRecognition: () => false, CALL_VAD: false, ensureVad: () => {},
    vadLastVoiceRef: { current: 0 }, setTimeout: (fn, ms) => at(ms, fn), vadCtxRef: { current: { outputLatency: 0 } },
    SPEAKER_TAIL_MAX_MS: 1000,
  };
  for (const [k, v] of Object.entries(voice3(html))) if (!(k in deps)) deps[k] = v;   // VOICE7-K3: startCallListening reads the voice block's names (a page hidden on a phone)
  const names = Object.keys(deps);
  const fns = new Function(...names, tailSrc + ';\n' + listenSrc + ';\n' + turnSrc
    + ';\nreturn { runCallTurn, startCallListening };')(...names.map((k) => deps[k]));
  fns.runCallTurn(HEARD_Q);
  const drain = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r)); };
  for (let guard = 0; guard < 10000; guard++) {
    await drain();
    if (!timers.length) break;
    timers.sort((a, b) => a.t - b.t || a.n - b.n);
    const x = timers.shift(); now = x.t; x.fn();
  }
  await drain();
  return { log, spoken };
}
function hangUpClearsHeardWords(html) {
  const callAt = html.indexOf("  useEffect(() => {\n    if (screen !== 'call') return;");
  const callBody = callAt === -1 ? null : braceSlice(html, callAt + '  useEffect(() => '.length);
  if (!callBody) throw new Error('the call entry effect not found');
  let words = '';
  const ov = {
    screen: 'call', CALL_STT_CLOUD: true, childVoiceBlocked: () => false, hasValidAIConsent: () => true,
    hasFounderToken: () => true, ezSpeechEngine: () => null, ezNewRecognition: () => null,
    setTimeout: () => 0, clearTimeout: () => {}, console: { error: () => {} },
    setCallHeardWords: (v) => { words = typeof v === 'function' ? v(words) : v; },
  };
  const stubs = {};
  const scope = new Proxy(ov, {
    has: (t, k) => typeof k === 'string',
    get: (t, k) => {
      if (k === Symbol.unscopables) return undefined;
      if (k in t) return t[k];
      if (k in globalThis) return globalThis[k];
      if (!(k in stubs)) stubs[k] = /Ref$/.test(k) ? { current: null } : (() => { const f = function () {}; return f; })();
      return stubs[k];
    },
    set: (t, k, v) => { t[k] = v; return true; },
  });
  ov.callGenRef = { current: 0 };
  ov.dictationOpenRef = { current: false };
  // eslint-disable-next-line no-new-func
  const effect = new Function('scope', 'with (scope) {\nreturn () => ' + callBody + ';\n}')(scope);
  const cleanup = effect();
  if (typeof cleanup !== 'function') throw new Error('the call entry effect returned no cleanup');
  words = HEARD_Q;            // a turn was heard and is being answered...
  cleanup();                  // ...and the reader hangs up
  return words;
}
async function checkHeardWords(html) {
  let shown, empty, sim, afterHangUp;
  try {
    shown = renderCallScreen(html, { profileName: '', gender: 'male', callState: 'thinking', heard: '', heardWords: HEARD_Q,
      isMuted: false, error: '', onToggleMute() {}, onTalk() {}, onExit() {} });
    empty = renderCallScreen(html, { profileName: '', gender: 'male', callState: 'listening', heard: '', heardWords: '',
      isMuted: false, error: '', onToggleMute() {}, onTalk() {}, onExit() {} });
  } catch (e) { fail('E8 CallScreen does not render against a fake React: ' + e.message); return; }
  try { sim = await simulateHeardWords(html); } catch (e) { fail('E8 runCallTurn does not run on the simulated clock: ' + e.message); return; }
  try { afterHangUp = hangUpClearsHeardWords(html); } catch (e) { fail('E8 the call entry effect does not run: ' + e.message); return; }
  const LINE = HEARD_PREFIX + HEARD_Q;
  const lineAt = shown.nodes.findIndex((n) => shown.text(n) === LINE);
  const label = String.fromCharCode(0x0644, 0x062D, 0x0638, 0x0629) + '...';   // the thinking state line
  const labelAt = shown.nodes.findIndex((n) => shown.text(n) === label);
  const node = shown.nodes[lineAt] || { props: {} };
  const st = node.props.style || {};
  const clamp = st.WebkitLineClamp === 2 && st.overflow === 'hidden' && st.display === '-webkit-box' && st.WebkitBoxOrient === 'vertical';
  const rtl = node.props.dir === 'rtl' || st.direction === 'rtl';
  info('E8 render: line at node ' + lineAt + ', state line at node ' + labelAt + ', two-line clamp ' + clamp + ', rtl ' + rtl);
  if (lineAt !== -1 && labelAt !== -1 && lineAt > labelAt) pass('E8 the call screen shows the prefix and the heard words, under the state line');
  else fail('E8 the heard words are not on the call screen under the state line (line at ' + lineAt + ', state line at ' + labelAt + ')');
  if (lineAt !== -1 && clamp && rtl) pass('E8 ...right-to-left, at most two lines, cut with an ellipsis (line clamp 2)');
  else fail('E8 the heard-words line is not a right-to-left two-line clamp');
  if (!empty.nodes.some((n) => shown.text(n).indexOf(HEARD_PREFIX) === 0)) pass('E8 with no heard words the line is absent (no empty band)');
  else fail('E8 the heard-words line is drawn with nothing to say');
  const req = sim.log.find((e) => e.ev === 'request');
  const setAt = sim.log.findIndex((e) => e.ev === 'words' && e.words === HEARD_Q);
  const listenState = sim.log.find((e) => e.ev === 'state:listening');
  const cleared = sim.log.find((e, i) => i > setAt && e.ev === 'words' && e.words === '');
  info('E8 simulated turn: words set at ' + (setAt === -1 ? 'never' : sim.log[setAt].t + ' ms') + ', answer requested at '
    + (req ? req.t : -1) + ' ms, next listening turn at ' + (listenState ? listenState.t : -1) + ' ms, words cleared at ' + (cleared ? cleared.t : -1) + ' ms');
  if (req && req.words === HEARD_Q && setAt !== -1 && setAt < sim.log.indexOf(req)) pass('E8 the transcript is on the screen before the answer request is sent');
  else fail('E8 the transcript is not on the screen when the answer is requested');
  if (listenState && cleared && cleared.t === listenState.t && listenState.words === '' && !sim.log.some((e) => e.ev === 'words' && e.words === '' && e.t < listenState.t && sim.log.indexOf(e) > setAt))
    pass('E8 the words stay through the answer and are gone when the next turn listens (' + listenState.t + ' ms)');
  else fail('E8 the heard words are not cleared exactly when the next turn listens');
  if (sim.spoken.length && sim.spoken.every((t) => t.indexOf(HEARD_PREFIX) === -1 && t.indexOf(HEARD_Q) === -1)) pass('E8 the heard words are never in the text sent to speech (' + sim.spoken.length + ' speech inputs)');
  else fail('E8 the heard words reach the text sent to speech');
  if (afterHangUp === '') pass('E8 a hang-up clears the heard words');
  else fail('E8 the heard words survive the hang-up');
}

// E9 (T4 fix 4, H2 -- the owner's option A): a faint voice far quieter than the reader, a
// television across the room, opened a turn and was answered. The call now keeps the peak level
// (the VAD's own RMS) of every turn it accepted; from the second turn on, a turn whose peak is
// below 0.25 x the median of those peaks (-12 dB) is dropped: it never reaches /api/stt, one line
// shows in the error panel, and the mic re-opens. The first turn always passes, and so does the
// turn a barge-in tap opens. EXECUTED on a simulated clock: startCloudListening, stopCloudTurn,
// their helpers and onCallTalk run against a fake context whose analyser plays a scripted level
// per turn (speech 300..1100 ms into the turn, then silence).
const FAINT_LINE = String.fromCharCode(0x0644, 0x0645, 0x20, 0x0623, 0x0644, 0x062A, 0x0642, 0x0637, 0x0652, 0x20,
  0x0643, 0x0644, 0x0627, 0x0645, 0x064E, 0x0643, 0x20, 0x2014, 0x20, 0x0623, 0x0639, 0x0650, 0x062F, 0x0652, 0x20,
  0x0645, 0x0646, 0x20, 0x0641, 0x0636, 0x0644, 0x0643, 0x2E);
const NORMAL_AMP = 100;                                  // RMS 100/128 = 0.78; -16 dB rounds to 16 (-15.9 dB)
const dbAmp = (db) => NORMAL_AMP * Math.pow(10, db / 20);
async function simulateLevelGate(html, amps, opts) {
  const o = opts || {};
  const get = (h) => extractDecl(html, h);
  const startSrc = get('const startCloudListening = async () => ');
  const stopSrc = get('const stopCloudTurn = async () => ');
  const talkSrc = get('const onCallTalk = () => ');
  if (!startSrc || !stopSrc || !talkSrc) throw new Error('startCloudListening / stopCloudTurn / onCallTalk not found');
  const helpers = ['const clearCaptureTap = () => ', 'const resumeCapture = (ctx) => ', 'const askTapForCapture = (ctx) => ',
    'const ensureCaptureRunning = (ctx, myGen) => ', 'const stopCloudAll = () => ', 'const faintTurn = (peak) => ', 'const callWriteDown = async (blob, ctl, ms) => ', 'const writeDownSoFar = (mr) => ', 'const captureAlive = (stream) => ',
    'const letGoOfCapture = () => ', 'const watchCapture = (stream) => ']
    .map(get).filter(Boolean);
  const constLine = (n) => { const m = new RegExp('\\n\\s*(const ' + n + ' = [^\\n]*;)').exec(html); return m ? m[1] : ''; };
  const consts = ['CAPTURE_TAP_LINE', 'CAPTURE_RESUME_WAIT_MS', 'FAINT_TURN_RATIO', 'FAINT_TURN_LINE'].map(constLine).join('\n');
  let now = 0, seqn = 0; const timers = [];
  const at = (ms, fn) => { timers.push({ t: now + Math.max(0, ms || 0), n: seqn++, fn }); return seqn; };
  let turn = -1, turnStart = 0;
  const log = { stt: [], answered: [], shown: [], opens: 0, gum: 0, streams: [], states: [] };
  const ctx = {
    state: 'running', onstatechange: null, outputLatency: 0, resume: async () => {}, close() {},
    createAnalyser: () => ({ fftSize: 0, getByteTimeDomainData(buf) {
      const dt = now - turnStart;
      const a = o.level ? Math.round(o.level(turn, dt)) : (turn >= 0 && turn < amps.length && dt >= 300 && dt < 1100) ? Math.round(amps[turn]) : 0;
      for (let i = 0; i < buf.length; i++) buf[i] = 128 + (i % 2 ? a : -a);
    } }),
    createMediaStreamSource: () => ({ connect() {} }),
  };
  // the microphone: one stream with one track; a track that has ended stops the recorder on it, as in a browser, and starts no other
  const openStream = () => {
    log.gum++;
    const subs = {}; const track = { readyState: 'live', muted: false, stop() { this.readyState = 'ended'; }, addEventListener(ev, fn) { (subs[ev] = subs[ev] || []).push(fn); } };
    const stream = { track, recs: [], getTracks: () => [track] };
    stream.end = () => { track.readyState = 'ended'; stream.recs.forEach((r) => r.stop()); (subs.ended || []).forEach((fn) => fn({ type: 'ended' })); };
    log.streams.push(stream);
    return stream;
  };
  function FakeRecorder(stream) { this.state = 'inactive'; this.mimeType = o.mime || 'audio/webm'; this.stream = stream; }
  FakeRecorder.prototype.start = function () {
    if (this.stream && this.stream.track && this.stream.track.readyState === 'ended') { const e = new Error('ended'); e.name = 'NotSupportedError'; throw e; }
    this.state = 'recording'; turn++; turnStart = now; log.opens++;
    if (this.stream && this.stream.recs) this.stream.recs.push(this);
    const self = this, my = turn;
    const piece = () => { if (self.state !== 'recording') return; if (self.ondataavailable) self.ondataavailable({ data: { size: 1000 } }); at(250, piece); };
    at(250, piece);
    if (o.trackEnds && o.trackEnds[my] !== undefined) at(o.trackEnds[my], () => { if (self.stream) self.stream.end(); });
  };
  FakeRecorder.prototype.stop = function () {
    if (this.state === 'inactive') return;
    this.state = 'inactive';
    if (this.ondataavailable) this.ondataavailable({ data: { size: 4000 } });
    const self = this; at(0, () => { if (self.onstop) self.onstop(); });
  };
  function FakeBlob(chunks, opt) { this.size = chunks.reduce((n, c) => n + (c.size || 0), 0); this.type = (opt && opt.type) || ''; }
  const callActiveRef = { current: false };
  let callState = 'idle', sending = 0;
  const deps = {
    hasValidAIConsent: () => true, setCallState: (v) => { callState = v; log.states.push({ t: now, turn, v }); }, callGenRef: { current: 1 },
    cloudStreamRef: { current: null }, navigator: { mediaDevices: { getUserMedia: async () => openStream() } },
    mediaRecRef: { current: null }, cloudChunksRef: { current: [] }, MediaRecorder: FakeRecorder, pickRecMime: () => ({}),
    callActiveRef, vadCtxRef: { current: null }, window: { AudioContext: function () { return ctx; }, addEventListener() {}, removeEventListener() {} },
    vadAnalyserRef: { current: null }, vadLastVoiceRef: { current: 0 }, VAD_RMS_ON: 0.02, VAD_SILENCE_MS: 1200, CLOUD_MAX_TURN_MS: 60000,
    armInactivityTimer: () => {}, setTimeout: (fn, ms) => at(ms, fn), setCallHeard: () => {},
    showCallError: (m) => { log.shown.push({ t: now, turn, m }); }, micErrorMessage: () => 'mic error', setVoiceError: () => {},
    captureTapOffRef: { current: null }, Date: { now: () => now }, console: { error: () => {} }, Blob: FakeBlob,
    blobToBase64: async (b) => { sending = b.size; return 'b64'; }, deriveCaps: () => ({ band: 'adult' }), profileRef: { current: {} },
    aiFetch: async (url) => { if (url === '/api/stt') log.stt.push({ t: now, turn, bytes: sending }); const my = turn; if (o.sttMs) await new Promise((r) => at(o.sttMs, r)); return { ok: true, json: async () => ({ text: o.sttText ? o.sttText(log.stt.length) : 'words ' + my }) }; },
    earlyTextRef: { current: null }, tinyTurnsRef: { current: 0 }, callClosingLineRef: { current: '' }, micTakenAtRef: { current: [] }, micTakenRef: { current: null },
    sttErrorMessage: () => 'stt error', callTurnRef: { current: null },
    turnPeakRef: { current: 0 }, callPeaksRef: { current: [] }, callTurnExemptRef: { current: false },
    callMutedRef: { current: false }, abortRef: { current: null }, cancelAudio: () => {},
  };
  Object.assign(deps, voice3(html));
  let fns;
  deps.startCallListening = () => fns.startCloudListening();
  const names = Object.keys(deps).concat(['callState']);
  // callState is read through a getter so onCallTalk sees the live value, as React's render would
  const make = new Function(...Object.keys(deps), 'getCallState',
    consts + '\n' + helpers.join(';\n') + ';\n' + startSrc + ';\n' + stopSrc + ';\n'
    + 'const onCallTalk = () => { const callState = getCallState(); return (' + talkSrc.slice('const onCallTalk = '.length) + ')(); };\n'
    + 'return { startCloudListening, stopCloudTurn, onCallTalk };');
  void names;
  fns = make(...Object.keys(deps).map((k) => deps[k]), () => callState);
  deps.callTurnRef.current = (text) => {
    log.answered.push({ t: now, turn, text });
    const t = turn;
    callState = 'speaking';
    if (o.bargeInAfter === t) at(500, () => fns.onCallTalk());          // the reader taps mid-answer
    else at(3000, () => { callState = 'idle'; fns.startCloudListening(); }); // the answer ends, the mic re-opens
  };
  fns.startCloudListening();
  const drain = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r)); };
  const HORIZON = 30000;
  for (let guard = 0; guard < 100000; guard++) {
    await drain();
    if (!timers.length) break;
    timers.sort((a, b) => a.t - b.t || a.n - b.n);
    if (timers[0].t > HORIZON) break;
    const x = timers.shift(); now = x.t; x.fn();
  }
  await drain();
  const faintShown = log.shown.filter((e) => e.m === FAINT_LINE);
  const errMs = Number((/\n\s*const CALL_ERROR_MS = (\d+);/.exec(html) || [])[1]);
  return { log, faintShown, sttTurns: log.stt.map((e) => e.turn), answered: log.answered.map((e) => e.turn), opens: log.opens, errMs };
}
async function checkLevelGate(html) {
  let a, b, c, d;
  try {
    a = await simulateLevelGate(html, [NORMAL_AMP, NORMAL_AMP, dbAmp(-16), NORMAL_AMP]);
    b = await simulateLevelGate(html, [dbAmp(-16), NORMAL_AMP]);
    c = await simulateLevelGate(html, [NORMAL_AMP, NORMAL_AMP, dbAmp(-16)], { bargeInAfter: 1 });
    d = await simulateLevelGate(html, [NORMAL_AMP, NORMAL_AMP, dbAmp(-10)]);
  } catch (e) { fail('E9 the capture path does not run on the simulated clock: ' + e.message); return; }
  info('E9 normal,normal,-16dB,normal: /api/stt for turns [' + a.sttTurns.join(',') + '], answered [' + a.answered.join(',')
    + '], faint line shown ' + a.faintShown.length + 'x (turn ' + a.faintShown.map((e) => e.turn).join(',') + '), mic opened ' + a.opens + 'x');
  info('E9 -16dB first: stt [' + b.sttTurns.join(',') + '] | barge-in then -16dB: stt [' + c.sttTurns.join(',') + '] | normal,normal,-10dB: stt [' + d.sttTurns.join(',') + ']');
  if (a.sttTurns.join(',') === '0,1,3' && a.answered.join(',') === '0,1,3') pass('E9 two normal turns then a -16 dB turn: the faint turn is dropped and /api/stt is not called for it');
  else fail('E9 the -16 dB third turn was not dropped: /api/stt for turns [' + a.sttTurns.join(',') + ']');
  if (a.faintShown.length === 1 && a.faintShown[0].turn === 2) pass('E9 ...the dropped turn shows its line in the call error panel (for CALL_ERROR_MS = ' + a.errMs + ' ms)');
  else fail('E9 the dropped turn does not show its line exactly once: ' + a.faintShown.length);
  if (a.opens === 5 && a.answered.indexOf(3) !== -1) pass('E9 ...the microphone re-opens and the normal turn after it passes');
  else fail('E9 after a dropped turn the mic did not re-open or the next normal turn failed: opens=' + a.opens);
  if (b.sttTurns.join(',') === '0,1' && b.faintShown.length === 0) pass('E9 a faint FIRST turn passes (there is no baseline yet)');
  else fail('E9 a faint first turn was dropped: stt [' + b.sttTurns.join(',') + ']');
  if (c.sttTurns.join(',') === '0,1,2' && c.faintShown.length === 0) pass('E9 a barge-in is not affected: the turn a tap opens is never dropped');
  else fail('E9 the turn a barge-in opened was dropped: stt [' + c.sttTurns.join(',') + ']');
  if (d.sttTurns.join(',') === '0,1,2' && d.faintShown.length === 0) pass('E9 a -10 dB turn (above the -12 dB line) still passes');
  else fail('E9 a -10 dB turn was dropped: stt [' + d.sttTurns.join(',') + ']');
}

// E10 (T4 fix 4, H3): FIX 1's end-of-text rule also ended a sentence on a `.` after an ASCII
// letter, so a streamed delta that stopped at `binothaimeen.` spoke half a domain name before F1's
// filter could see the whole of it. A `.` after an ASCII letter at the end of the received text is
// no longer a sentence end; an Arabic sentence ending in `.` still ends at once. The client's own
// lastSentenceCut, formatForTTS, splitSpeechIntoSentences and createCallSpeechStream are EXECUTED.
async function checkDomainDot(html) {
  const cutSrc = extractDecl(html, 'const lastSentenceCut = (s) => ');
  const fx = speechOf(html);
  if (!cutSrc || fx.missing) { fail('E10 the client speech code was not found'); return; }
  let lastSentenceCut;
  try { lastSentenceCut = new Function('VOICE3_EAR_TEXT', cutSrc + ';\nreturn lastSentenceCut;')(true); }
  catch (e) { fail('E10 extracted speech code does not evaluate: ' + e.message); return; }
  const AR = U(0x0631) + U(0x0627) + U(0x062C) + U(0x0639);            // an Arabic word, never printed
  const lead = U(0x0627) + U(0x0644) + U(0x0635) + U(0x0644) + U(0x0627) + U(0x0629) + ' ' + U(0x0648) + U(0x0627) + U(0x062C) + U(0x0628) + U(0x0629) + '.';
  const d1 = lead + '\n' + AR + ' binothaimeen.';
  const cutDomain = lastSentenceCut(d1);
  const arStop = AR + ' ' + AR + '.';
  const cutArabic = lastSentenceCut(arStop);
  info('E10 cut of a delta ending at `binothaimeen.`: ' + cutDomain + ' of ' + d1.length + ' (the lead ends at ' + (lead.length + 1)
    + ') | cut of an Arabic word + `.`: ' + cutArabic + ' of ' + arStop.length);
  if (cutDomain === lead.length + 1) pass('E10 a delta ending at `binothaimeen.` is not cut at its end (only the finished lead before it is)');
  else fail('E10 a delta ending at `binothaimeen.` is cut at ' + cutDomain + ' (the lead ends at ' + (lead.length + 1) + ')');
  if (cutArabic === arStop.length) pass('E10 a delta ending in an Arabic word and `.` is cut at once');
  else fail('E10 an Arabic sentence ending in `.` is no longer cut at once: ' + cutArabic);
  const d2 = 'net ' + AR + '.\n' + AR + ' ' + AR + '.';
  const full = d1 + d2;
  // What reaches the speech filter: the pump hands prose to splitSpeechIntoSentences (feed) or to
  // buildAudioSequence (finish), and both run formatForTTS on exactly that text.
  const texts = [];
  let r;
  try {
    r = await simulatePump(html, { full, deltas: [d1, d2],
      deps: { splitSpeechIntoSentences: (t) => { texts.push(String(t)); return fx.splitSpeechIntoSentences(t); },
        speechPieces: (t, first) => { texts.push(String(t)); return fx.speechPieces(t, first); },
        buildAudioSequence: (t) => { texts.push(String(t)); return fx.buildAudioSequence(t); },
        EZ_TTS_SOURCE_LINE_SRC: evalConst(html, 'EZ_TTS_SOURCE_LINE_SRC') } });
  } catch (e) { fail('E10 the call pump does not run: ' + e.message); return; }
  const whole = texts.filter((t) => t.indexOf('binothaimeen.net') !== -1).length;
  const half = texts.filter((t) => /binothaimeen(?!\.net)/.test(t)).length;
  const spoken = r.log.fetches.map((f) => fx.formatForTTS(f.text)).join(' ');
  info('E10 streamed in two deltas split after `binothaimeen.`: ' + texts.length + ' filter inputs, the domain whole in ' + whole + ', split in ' + half);
  if (whole === 1 && half === 0 && spoken.indexOf('binothaimeen') === -1 && spoken.indexOf('net') === -1 && r.settled)
    pass('E10 the whole domain reaches the speech filter in one piece, and none of it is spoken');
  else fail('E10 the domain was split across segments or spoken: whole=' + whole + ', split=' + half);
}

// E11 (T4 fix 4, H4): playPreparedSpeech resolved a segment on ANY `pause`. A pause from outside
// -- a media key, the phone taking audio focus -- therefore skipped to the next sentence, and on
// the last one re-opened the microphone while the voice was only paused. A pause at the end of the
// media is still the end of the segment (the element fires `pause` just before `ended`); any other
// pause the call did not ask for stops the rest of the answer, and the call goes on exactly as
// after a barge-in. EXECUTED on a simulated clock in one scope: takeAudioFocus, cancelAudio,
// playPreparedSpeech, createCallSpeechStream, waitForSpeakerTail, runCallTurn and onCallTalk, with
// a fake <audio> element that fires `pause` then `ended` at the end of each 2 s sentence.
async function simulateExternalPause(html, opts) {
  const o = opts || {};
  const heads = ['const takeAudioFocus = () => ', 'const cancelAudio = () => ', 'const onExternalPause = () => ',
    'const playPreparedSpeech = async (prepPromise, myId) => ', 'const createCallSpeechStream = () => ',
    'const waitForSpeakerTail = () => ', 'const runCallTurn = async (text) => ', 'const onCallTalk = () => '];
  const decls = heads.map((h) => extractDecl(html, h));
  const need = [0, 1, 3, 4, 5, 6, 7];
  if (need.some((i) => !decls[i])) throw new Error('missing: ' + need.filter((i) => !decls[i]).map((i) => heads[i]).join(' | '));
  const effectLine = (/\n\s*(useEffect\(\(\) => \{ callTalkRef\.current = [^\n]*)\n/.exec(html) || [])[1] || '';
  const tailCap = Number((/\n\s*const SPEAKER_TAIL_MAX_MS = (\d+);/.exec(html) || [])[1]);
  let now = 0, seqn = 0; const timers = [];
  const at = (ms, fn) => { timers.push({ t: now + Math.max(0, ms || 0), n: seqn++, fn }); return seqn; };
  const SEG_MS = 2000, TTS_MS = 300;
  const plays = [];
  const mic = [];
  let inTalk = false;
  let el = null;
  function FakeAudio() { el = this; this.paused = true; this.ended = false; this.src = ''; this.onpause = null; this.onended = null; this.onerror = null; }
  FakeAudio.prototype.play = function () {
    const me = this; const src = this.src;
    this.paused = false; this.ended = false;
    const rec = { text: src, start: now, stop: null }; plays.push(rec);
    const token = ++FakeAudio.token;
    at(SEG_MS, () => {
      if (FakeAudio.token !== token || me.paused) return;
      me.paused = true; me.ended = true; rec.stop = now;
      if (me.onpause) me.onpause({ type: 'pause' });           // Chrome: `pause` first...
      if (me.onended) me.onended({ type: 'ended' });           // ...then `ended`
    });
    return Promise.resolve();
  };
  FakeAudio.token = 0;
  FakeAudio.prototype.pause = function () {
    if (this.paused) return;
    this.paused = true; FakeAudio.token++;
    const rec = plays[plays.length - 1]; if (rec && rec.stop === null) rec.stop = now;
    const me = this; at(0, () => { if (me.onpause) me.onpause({ type: 'pause' }); });   // the event is queued
  };
  let callState = 'idle';
  const REPLY = 'Sentence one is here. Sentence two is here. Sentence three is here. Sentence four is here.';
  const split = (t) => String(t).split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter(Boolean);
  const ov = {
    Audio: FakeAudio, URL: { revokeObjectURL: () => {} }, setTimeout: (fn, ms) => at(ms, fn), clearTimeout: () => {},
    fetchSpeechAudio: (text) => new Promise((r) => at(TTS_MS, () => r({ kind: 'blob', url: text }))),
    splitSpeechIntoSentences: split, speechPieces: split, ezEarText: (t) => t, ezEarNames: () => ({}), stripIncompleteTags: (t) => t, resolveWorshipTags: async (t) => t,
    buildAudioSequence: (t) => split(t).map((x) => ({ kind: 'speak', text: x })),
    deriveCaps: () => ({ band: 'adult' }), profileRef: { current: {} }, EZ_TTS_SOURCE_LINE_SRC: evalConst(html, 'EZ_TTS_SOURCE_LINE_SRC'),
    CALL_STREAM_SPEECH: true, messages: [], profile: {}, sliceHistoryForAPI: (m) => m, getFriendlyError: () => 'err',
    callAI: async (h, p, x) => { x.onDelta(REPLY); return REPLY; },
    setCallState: (v) => { callState = v; }, childVoiceBlocked: () => false, SPEAKER_TAIL_MAX_MS: tailCap,
    vadCtxRef: { current: { outputLatency: 0 } }, callGenRef: { current: 1 }, callActiveRef: { current: false },
    callMutedRef: { current: !!o.muted }, abortRef: { current: null }, sequenceIdRef: { current: 0 },
    audioRef: { current: null }, audioElRef: { current: null }, audioPlayTokenRef: { current: 0 }, audioDoneRef: { current: null },
    callTalkRef: { current: null }, callTurnExemptRef: { current: false }, screen: 'call', useEffect: (fn) => fn(),
    startCallListening: () => { mic.push({ t: now, viaBargeIn: inTalk, audioPaused: el ? el.paused : true }); ov.callActiveRef.current = true; },
  };
  for (const k of ['VOICE3_SOUND', 'VOICE3_CALL', 'VOICE3_EAR_TEXT']) ov[k] = true;
  for (const [k, v] of Object.entries(voice3(html))) if (/^VOICE7_/.test(k)) ov[k] = v;   // VOICE7-L: the player reads its wait and its lines
  Object.defineProperty(ov, 'callState', { get: () => callState });
  const stubs = {};
  const scope = new Proxy(ov, {
    has: (t, k) => typeof k === 'string',
    get: (t, k) => {
      if (k === Symbol.unscopables) return undefined;
      if (k in t) return t[k];
      if (k in globalThis) return globalThis[k];
      if (!(k in stubs)) stubs[k] = /Ref$/.test(k) ? { current: null } : function () {};
      return stubs[k];
    },
    set: (t, k, v) => { t[k] = v; return true; },
  });
  // onCallTalk is wrapped only to record that the mic was opened FROM it (the barge-in path)
  const talkBody = decls[7].slice('const onCallTalk = '.length);
  const src = decls.filter((d, i) => d && i !== 7).join(';\n') + ';\n'
    + 'const onCallTalk = () => { __enter(); try { return (' + talkBody + ')(); } finally { __leave(); } };\n'
    + (effectLine ? effectLine + '\n' : '')
    + 'return { runCallTurn, onCallTalk, cancelAudio };';
  ov.__enter = () => { inTalk = true; }; ov.__leave = () => { inTalk = false; };
  const fns = new Function('scope', 'with (scope) {\n' + src + '\n}')(scope);
  let settled = false;
  fns.runCallTurn('question').then(() => { settled = true; });
  const pauseAt = TTS_MS + SEG_MS + SEG_MS / 2;               // the middle of sentence 2
  if (o.event === 'external') at(pauseAt, () => { el.pause(); });
  if (o.event === 'hangup') at(pauseAt, () => { ov.callGenRef.current++; fns.cancelAudio(); });
  if (o.event === 'bargein') at(pauseAt, () => { fns.onCallTalk(); });
  const drain = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r)); };
  for (let guard = 0; guard < 10000; guard++) {
    await drain();
    if (!timers.length) break;
    timers.sort((a, b) => a.t - b.t || a.n - b.n);
    const x = timers.shift(); now = x.t; x.fn();
  }
  await drain();
  const idx = (t) => split(REPLY).indexOf(t) + 1;
  return { played: plays.map((p) => idx(p.text)), plays, mic, settled, pauseAt, state: callState };
}
async function checkExternalPause(html) {
  let n, x, h, b, m;
  try {
    n = await simulateExternalPause(html, {});
    x = await simulateExternalPause(html, { event: 'external' });
    h = await simulateExternalPause(html, { event: 'hangup' });
    b = await simulateExternalPause(html, { event: 'bargein' });
    m = await simulateExternalPause(html, { event: 'external', muted: true });
  } catch (e) { fail('E11 the call playback does not run on the simulated clock: ' + e.message); return; }
  const fmt = (r) => 'played [' + r.played.join(',') + '], mic ' + (r.mic.length ? r.mic.map((q) => q.t + 'ms' + (q.viaBargeIn ? ' via barge-in' : ' via re-arm')).join(' + ') : 'never');
  info('E11 external pause at ' + x.pauseAt + ' ms (mid sentence 2): ' + fmt(x));
  info('E11 no pause: ' + fmt(n) + ' | hang-up: ' + fmt(h) + ' | barge-in tap: ' + fmt(b) + ' | external pause while muted: ' + fmt(m) + ', state ' + m.state);
  if (x.played.join(',') === '1,2' && x.settled) pass('E11 an external pause in the middle of sentence 2: sentences 3 and 4 never play');
  else fail('E11 an external pause did not stop the answer: played [' + x.played.join(',') + ']');
  if (x.mic.length === 1 && x.mic[0].viaBargeIn && x.mic[0].audioPaused && x.mic[0].t >= x.pauseAt)
    pass('E11 ...and the mic opens once, through the barge-in path, after the voice has stopped (' + x.mic[0].t + ' ms)');
  else fail('E11 after an external pause the mic did not open once through the barge-in path: ' + fmt(x));
  if (n.played.join(',') === '1,2,3,4' && n.mic.length === 1 && !n.mic[0].viaBargeIn && n.mic[0].t === n.plays[3].stop)
    pass('E11 the end of each segment is unchanged: all four play and the mic re-opens after the last (' + n.mic[0].t + ' ms)');
  else fail('E11 the end of a segment is no longer a finished segment: ' + fmt(n));
  if (h.played.join(',') === '1,2' && h.mic.length === 0) pass('E11 a hang-up is unchanged: the answer stops and nothing re-opens');
  else fail('E11 a hang-up now behaves differently: ' + fmt(h));
  if (b.played.join(',') === '1,2' && b.mic.length === 1 && b.mic[0].viaBargeIn) pass('E11 a barge-in tap is unchanged: the answer stops and the mic opens once');
  else fail('E11 a barge-in tap now behaves differently: ' + fmt(b));
  if (m.played.join(',') === '1,2' && m.mic.length === 0 && m.state === 'idle') pass('E11 muted: an external pause still stops the answer, opens no mic, and the call goes idle');
  else fail('E11 muted: an external pause does not behave as a muted barge-in: ' + fmt(m) + ', state ' + m.state);
}

// E12 (order CC39, THE OWNER'S NAMED DECISION of 25 Dec 2026: "the call opens to everyone: the secret number leaves the
// call"). Until that day three seats held the call shut without the owner's token -- a line of the screen chain that
// drew UnlockSheet in place of CallScreen, a test in startCallListening and a test in the call's entry effect -- and the
// PIN sheet had one door, the call button. The three seats are gone; the door moved to the chat's dictation button,
// pressed with no live token; the dictation itself stayed the owner's until VOICE3-M6 of 29 Dec 2026 (the rows on the button below).
// EXECUTED, with no token anywhere: the call's entry effect, startCallListening and startCloudListening run in one scope
// against a counting microphone; the lines of the screen chain from the child barrier to CallScreen, and the dictation
// button, are compiled from app.jsx and run against a fake React. The token handed to them is a function that answers
// what the case says and counts its own calls -- no token is read from anywhere.
async function simulateOpenCall(html, who) {
  const callAt = html.indexOf("  useEffect(() => {\n    if (screen !== 'call') return;");
  const callBody = callAt === -1 ? null : braceSlice(html, callAt + '  useEffect(() => '.length);
  const decls = ['const startCallListening = (armIdleClock = true) => ', 'const startCloudListening = async () => ',
    'const clearCaptureTap = () => ', 'const resumeCapture = (ctx) => ', 'const askTapForCapture = (ctx) => ',
    'const ensureCaptureRunning = (ctx, myGen) => ', 'const stopCloudAll = () => '].map((h) => extractDecl(html, h));
  if (!callBody || !decls[0] || !decls[1]) throw new Error('a piece of the call is missing');
  const constLine = (n) => { const m = new RegExp('\\n\\s*(const ' + n + ' = [^\\n]*;)').exec(html); return m ? m[1] : ''; };
  let now = 0, seqn = 0, tokenReads = 0, recorders = 0; const timers = [];
  const at = (ms, fn) => { timers.push({ t: now + Math.max(0, ms || 0), n: seqn++, fn }); return seqn; };
  const gum = [];
  const ctx = { state: 'running', onstatechange: null, outputLatency: 0, resume: async () => {}, close() {},
    createAnalyser: () => ({ fftSize: 0, getByteTimeDomainData(b) { b.fill(128); } }), createMediaStreamSource: () => ({ connect() {} }) };
  function FakeRecorder() { recorders++; this.state = 'inactive'; }
  FakeRecorder.prototype.start = function () { this.state = 'recording'; };
  FakeRecorder.prototype.stop = function () { this.state = 'inactive'; };
  const ov = {
    screen: 'call', CALL_STT_CLOUD: true, DICTATE_CLOUD: false, isSpeaking: false, input: '',
    childVoiceBlocked: () => !!who.child, hasValidAIConsent: () => !!who.consent,
    hasFounderToken: () => { tokenReads++; return !!who.token; },
    ezSpeechEngine: () => function () {}, ezNewRecognition: () => null,
    ezStartRecognition: (r) => { if (!r) return false; r.start(); return true; }, ezKillRecognizer: () => {},
    navigator: { mediaDevices: { getUserMedia: async () => { gum.push(now); return { getTracks: () => [] }; } } },
    window: { AudioContext: function () { return ctx; }, addEventListener() {}, removeEventListener() {} },
    MediaRecorder: FakeRecorder, setTimeout: (fn, ms) => at(ms, fn), clearTimeout: () => {},
    Date: { now: () => now }, console: { error: () => {} },
    CALL_RESTART_GRACE_MS: Number((/\n\s*const CALL_RESTART_GRACE_MS = (\d+);/.exec(html) || [])[1]),
  };
  Object.assign(ov, voice3(html));
  const stubs = {};
  const stub = () => { const f = function () {}; f.current = null; return f; };
  const scope = new Proxy(ov, {
    has: (t, k) => typeof k === 'string',
    get: (t, k) => {
      if (k === Symbol.unscopables) return undefined;
      if (k in t) return t[k];
      if (k in globalThis) return globalThis[k];
      if (!(k in stubs)) stubs[k] = /Ref$/.test(k) ? { current: null } : stub();
      return stubs[k];
    },
    set: (t, k, v) => { t[k] = v; return true; },
  });
  for (const k of ['callGenRef', 'shouldListenRef', 'recognitionRef', 'callMutedRef', 'callActiveRef', 'dictationOpenRef']) ov[k] = { current: k === 'callGenRef' ? 0 : null };
  ov.micTakenAtRef = { current: [] };
  ov.callMutedRef.current = false;
  ov.dictationOpenRef.current = false;
  // eslint-disable-next-line no-new-func
  const run = new Function('scope', 'with (scope) {\n' + ['CAPTURE_TAP_LINE', 'CAPTURE_RESUME_WAIT_MS', 'VAD_RMS_ON', 'VAD_SILENCE_MS', 'CLOUD_MAX_TURN_MS'].map(constLine).join('\n')
    + '\n' + decls.filter(Boolean).join(';\n') + ';\n'
    + 'const callEffect = () => ' + callBody + ';\n'
    + 'return { callEffect };\n}');
  const fns = run(scope);
  const drain = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r)); };
  fns.callEffect();                                          // the reader taps the call button
  const atOnce = gum.length;
  for (let guard = 0; guard < 100000; guard++) {
    await drain();
    if (!timers.length) break;
    timers.sort((a, b) => a.t - b.t || a.n - b.n);
    if (timers[0].t > 1000) break;
    const x = timers.shift(); now = x.t; x.fn();
  }
  await drain();
  return { session: ov.callGenRef.current, gum: gum.length, atOnce, recorders, tokenReads };
}
// A slice of app.jsx that holds JSX, compiled as the build compiles it and run in a scope of the case's own values.
function runCompiledSlice(raw, values) {
  const bb = require('./tools/babel-block.cjs');
  const code = bb.transformBabelBlock({ raw, runtime: bb.PINNED_RUNTIME });
  const ov = Object.assign({ React: { createElement: (type, p, ...children) => ({ type, props: p || {}, children: children.flat(Infinity) }) } }, values);
  const stubs = {};
  const scope = new Proxy(ov, {
    has: (t, k) => typeof k === 'string',
    get: (t, k) => {
      if (k === Symbol.unscopables) return undefined;
      if (k in t) return t[k];
      if (k in globalThis) return globalThis[k];
      if (!(k in stubs)) stubs[k] = function () {};
      return stubs[k];
    },
  });
  // eslint-disable-next-line no-new-func
  return new Function('scope', 'with (scope) {\n' + code + ';\nreturn slice();\n}')(scope);
}
// The lines of the screen chain from the child barrier to CallScreen: what is drawn for this reader on this screen.
function drawCallChain(html, who) {
  // from the FIRST line of the chain that names the call alone (the child barrier's, as shipped) to the CallScreen line:
  // a chain whose child barrier is gone or weakened still runs here, and the rows below then say what it draws.
  const first = html.indexOf("\n  if (screen === 'call'");
  const from = first === -1 ? -1 : first + 1;
  const last = from === -1 ? -1 : html.indexOf("  if (screen === 'call') return <CallScreen", from);
  const to = last === -1 ? -1 : html.indexOf('\n', last);
  if (from === -1 || to === -1 || to - from > 3000) throw new Error('the call lines of the screen chain are not found');
  const calls = [];
  const el = runCompiledSlice('function slice() {\n' + html.slice(from, to) + '\n  return null;\n}', {
    ChildVoiceNotice: 'ChildVoiceNotice', UnlockSheet: 'UnlockSheet', CallScreen: 'CallScreen',
    screen: who.screen, pinDoorOpen: !!who.door, childVoiceBlocked: () => !!who.child, hasFounderToken: () => !!who.token,
    setFounderUnlocked: (v) => calls.push('unlocked:' + v), closePinDoor: () => calls.push('closePinDoor'), goEzikBack: () => calls.push('goEzikBack'),
  });
  return { drawn: el ? el.type : 'the chat', props: el ? el.props : {}, calls };
}
// The dictation button as the chat draws it, and what one press of it does.
function pressDictationButton(html, who) {
  const at = html.indexOf('<button\n            onClick={isListening ? stopListening : startListening}');
  const end = at === -1 ? -1 : html.indexOf('</button>', at);
  if (at === -1 || end === -1 || end - at > 1500) throw new Error('the dictation button is not found');
  const calls = []; let tokenReads = 0;
  const el = runCompiledSlice('function slice() {\n  return (\n' + html.slice(at, end + '</button>'.length) + '\n  );\n}', {
    isListening: !!who.listening, isLoading: !!who.loading, dictWait: !!who.waiting, uiLang: 'ar', ezT: (k) => k, VOICE3_DICTATE: voice3(html).VOICE3_DICTATE === true,
    hasFounderToken: () => { tokenReads++; return !!who.token; }, childVoiceBlocked: () => !!who.child,
    startListening: () => calls.push('startListening'), stopListening: () => calls.push('stopListening'),
    setPinDoorOpen: (v) => calls.push('door:' + v), setScreen: (v) => calls.push('screen:' + v),
    s: new Proxy({}, { get: () => ({}) }), MicIcon: 'MicIcon', MicOffIcon: 'MicOffIcon',
  });
  const disabled = !!el.props.disabled;
  if (!disabled && typeof el.props.onClick === 'function') el.props.onClick();   // a disabled button takes no press
  const st = el.props.style || {};
  return { disabled, opacity: st.opacity, calls, tokenReads, pulse: st.animation, colour: st.background };
}
async function checkOpenCall(html) {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  let adult, child, childTok, noConsent, noConsentTok;
  try {
    adult = await simulateOpenCall(html, { token: false, child: false, consent: true });
    child = await simulateOpenCall(html, { token: false, child: true, consent: true });
    childTok = await simulateOpenCall(html, { token: true, child: true, consent: true });
    noConsent = await simulateOpenCall(html, { token: false, child: false, consent: false });
    noConsentTok = await simulateOpenCall(html, { token: true, child: false, consent: false });
  } catch (e) { fail('E12 the call does not run without a token: ' + e.message); return; }
  info('E12 no token, adult with the consent: session ' + adult.session + ', microphone asked ' + adult.gum + ' (in the entry tick: ' + adult.atOnce
    + '), token asked ' + adult.tokenReads + ' | child: ' + child.session + '/' + child.gum + ' | no consent: ' + noConsent.session + '/' + noConsent.gum);
  if (adult.session === 1 && adult.gum === 1 && adult.atOnce === 1) pass('E12 without a token an adult with the consent enters the call: the session is built and the microphone is asked for in the entry tick');
  else fail('E12 without a token the call is not built for an adult with the consent: session ' + adult.session + ', microphone asked ' + adult.gum);
  if (adult.tokenReads === 0) pass('E12 ...and nothing of the call asks for the token (the entry effect, startCallListening, the recorder: 0 reads)');
  else fail('E12 the call still asks for the token (' + adult.tokenReads + ' read(s))');
  const none = (r) => r.session === 0 && r.gum === 0 && r.recorders === 0;
  if (none(child) && none(childTok)) pass('E12 for a child profile nothing of the call is built -- no session, no microphone, no recorder -- with a token or without');
  else fail('E12 a child profile builds something of the call: ' + JSON.stringify([child, childTok]));
  if (none(noConsent) && none(noConsentTok)) pass('E12 without the AI consent nothing of the call is built, with a token or without');
  else fail('E12 without the AI consent something of the call is built: ' + JSON.stringify([noConsent, noConsentTok]));

  let chain;
  try {
    chain = {
      adult: drawCallChain(html, { screen: 'call', child: false, token: false }),
      adultDoorLeftOpen: drawCallChain(html, { screen: 'call', child: false, token: false, door: true }),
      child: drawCallChain(html, { screen: 'call', child: true, token: false }),
      childTok: drawCallChain(html, { screen: 'call', child: true, token: true }),
      door: drawCallChain(html, { screen: 'chat', child: false, token: false, door: true }),
      doorShut: drawCallChain(html, { screen: 'chat', child: false, token: false, door: false }),
      doorTok: drawCallChain(html, { screen: 'chat', child: false, token: true, door: true }),
      doorChild: drawCallChain(html, { screen: 'chat', child: true, token: false, door: true }),
    };
  } catch (e) { fail('E12 the screen chain does not run: ' + e.message); return; }
  info('E12 chain: call/adult/no token -> ' + chain.adult.drawn + ' | call/child -> ' + chain.child.drawn + ' | chat, door open, no token -> ' + chain.door.drawn
    + ' | door shut -> ' + chain.doorShut.drawn + ' | door open, token -> ' + chain.doorTok.drawn + ' | door open, child -> ' + chain.doorChild.drawn);
  if (chain.adult.drawn === 'CallScreen' && chain.adultDoorLeftOpen.drawn === 'CallScreen') pass('E12 the screen chain draws the call screen for a reader without a token, and not UnlockSheet');
  else fail('E12 without a token the screen chain draws ' + chain.adult.drawn + ' on the call screen');
  if (chain.child.drawn === 'ChildVoiceNotice' && chain.childTok.drawn === 'ChildVoiceNotice') pass('E12 ...and the child notice for a child profile, with a token or without');
  else fail('E12 a child profile is drawn ' + chain.child.drawn + ' / ' + chain.childTok.drawn + ' on the call screen');
  if (chain.door.drawn === 'UnlockSheet' && chain.doorShut.drawn === 'the chat' && chain.doorTok.drawn === 'the chat' && chain.doorChild.drawn === 'the chat')
    pass('E12 the PIN door: UnlockSheet is drawn over the chat only while the door is open, no live token is held and no child barrier stands');
  else fail('E12 the PIN door draws ' + JSON.stringify([chain.door.drawn, chain.doorShut.drawn, chain.doorTok.drawn, chain.doorChild.drawn]));
  let closer = null;
  try {
    const decl = extractDecl(html, 'const closePinDoor = () => ');
    const runCloser = (popped) => { const seen = []; new Function('ezikHistBack', 'setPinDoorOpen', decl + ';\nclosePinDoor();')(() => { seen.push('back'); return popped; }, (v) => seen.push('door:' + v)); return seen; };
    closer = decl ? [runCloser(true), runCloser(false)] : null;
  } catch (e) { closer = null; }
  if (chain.door.drawn === 'UnlockSheet') { chain.door.props.onBack(); chain.door.props.onUnlocked(); }
  if (same(chain.door.calls, ['closePinDoor', 'unlocked:true', 'closePinDoor']) && closer && same(closer, [['back'], ['back', 'door:false']])
      && html.indexOf('useEzikBackLayer(pinDoorOpen, () => setPinDoorOpen(false));') !== -1)
    pass('E12 ...its own back and a successful PIN close the door through the history entry it took, and the device back closes it too');
  else fail('E12 the PIN door does not close as a layer closes: ' + JSON.stringify([chain.door.calls, closer]));

  let btn;
  try {
    btn = {
      none: pressDictationButton(html, { token: false, child: false }),
      busy: pressDictationButton(html, { token: false, child: false, loading: true }),
      heard: pressDictationButton(html, { token: false, child: false, listening: true }),
      waiting: pressDictationButton(html, { token: false, child: false, waiting: true }),
      tok: pressDictationButton(html, { token: true, child: false }),
      child: pressDictationButton(html, { token: false, child: true }),
      childTok: pressDictationButton(html, { token: true, child: true }),
    };
  } catch (e) { fail('E12 the dictation button does not run: ' + e.message); return; }
  info('E12 dictation button: no token -> ' + JSON.stringify(btn.none) + ' | token -> ' + JSON.stringify(btn.tok) + ' | child, no token -> ' + JSON.stringify(btn.child));
  // VOICE3-M6 (2026-12-29, the owner's order): the button was the owner's, and without a token its press opened the PIN door. It is every
  // adult's now, by the call's own rights, and the PIN has a door of its own (E13, M7).
  if (!btn.none.disabled && btn.none.opacity === 1 && same(btn.none.calls, ['startListening']) && same(btn.heard.calls, ['stopListening']) && btn.busy.disabled && same(btn.busy.calls, []))
    pass('E12 the dictation button without a token is lit and takes a press: it starts the dictation, or ends it, and opens no PIN door');
  else fail('E12 the dictation button without a token: ' + JSON.stringify([btn.none, btn.heard, btn.busy]));
  if (Object.values(btn).every((b) => b.tokenReads === 0) && same(btn.tok, btn.none)) pass('E12 ...and it never asks for the token: with one it is the same button');
  else fail('E12 the dictation button still asks for the token: ' + JSON.stringify(btn));
  if (btn.child.disabled && btn.child.opacity === 0.4 && same(btn.child.calls, []) && btn.childTok.disabled && same(btn.childTok.calls, []))
    pass('E12 ...and for a child profile it is dead and dimmed, with a token or without');
  else fail('E12 the dictation button of a child profile: ' + JSON.stringify([btn.child, btn.childTok]));
  // VOICE3-M3: while the text is on its way it takes no press, keeps the listening colour and does not pulse
  if (btn.waiting.disabled && same(btn.waiting.calls, []) && btn.waiting.colour === btn.heard.colour && btn.waiting.colour !== btn.none.colour && btn.waiting.pulse === 'none' && btn.heard.pulse !== 'none')
    pass('E12 ...and while the text is on its way it takes no press and keeps the listening colour without the pulse');
  else fail('E12 the dictation button while the text is on its way: ' + JSON.stringify(btn.waiting));
}

// E13 (order VOICE3, 29 Dec 2026: the voice repaired). What the ear is given (T1, T2), the listen button after a failure and after a
// stop (G5, G6), a pause inside a question (C3), a microphone taken away (C4) and the PIN's own door (M7). The client's own
// functions are EXECUTED; the dictation's rows (M1, M2, M6) are in guards/c1-dictation-owner-guard.cjs.
async function simulateListenButton(html, presses, o) {
  const src = extractDecl(html, 'const speakReply = async (text, goOn) => ') || extractDecl(html, 'const speakReply = async (text) => ');
  if (!src) throw new Error('speakReply not found');
  const log = { asked: [], played: [], marked: [] }, split = (t) => String(t).split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter(Boolean);
  const sequenceIdRef = { current: 0 }, voiceReadingRef = { current: 0 };
  const marked = () => voiceReadingRef.current !== 0 && voiceReadingRef.current === sequenceIdRef.current;   // VOICE7-R: what the reload rule's mirror reads
  let failing = o.fail || (() => false);
  const deps = Object.assign({}, voice3(html, o.over), {
    voiceReadingRef, markVoiceBusy: () => {},   // VOICE7-R: the reading marks the page busy for the reload rule (the rule's own rows are in the speed-pipes guard)
    sequenceIdRef, takeAudioFocus: () => {}, setIsSpeaking: () => {}, resolveWorshipTags: async (t) => t, deriveCaps: () => ({ band: 'adult' }), profileRef: { current: {} },
    stripIncompleteTags: (t) => t, ezEarText: (t) => t, buildAudioSequence: (t) => split(t).map((x) => ({ kind: 'speak', text: x })),
    fetchSpeechAudio: async (t) => { log.asked.push(t); return failing(t) ? { kind: 'failed', line: 'line' } : { kind: 'blob', url: '', text: t }; },
    playPreparedSpeech: async (pr, my) => {
      const r = await pr;
      if (!r || my !== sequenceIdRef.current) return undefined;
      if (r.kind === 'failed') return 'failed';
      log.played.push(r.text); log.marked.push(marked());
      if (o.stopAt && r.text === o.stopAt && !o.stopped) { o.stopped = true; sequenceIdRef.current++; }   // the reader stops it there
      return undefined;
    },
    voicePlacesRef: { current: new Map() }, preloadRecitation: () => {}, playSurahRecitation: async () => {}, playDhikrRecitation: async () => {}, playRecitation: async () => {},
    URL: { revokeObjectURL: () => {} },
  });
  Object.assign(deps, o.deps || {});   // VOICE7-L5: a row's own stand-ins (a recitation that fails, the line it shows)
  const names = Object.keys(deps), speak = new Function(...names, src + ';\nreturn speakReply;')(...names.map((k) => deps[k]));
  const out = [];
  for (const press of presses) {
    const text = Array.isArray(press) ? press[0] : press, goOn = Array.isArray(press) ? press[1] : true;   // VOICE7-S1: [text, what the button hands the reading]
    log.asked.length = 0; log.played.length = 0; log.marked.length = 0;
    await speak(text, goOn);
    for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r));
    out.push({ asked: log.asked.slice(), played: log.played.slice(), marked: log.marked.slice(), after: marked() });
    failing = () => false;                                   // the service is back before the next press
  }
  return out;
}
// One request for a sentence, as fetchSpeechAudio makes it, against a service that answers what the case says.
async function askOneSentence(html, answers) {
  const src = extractDecl(html, 'const fetchSpeechAudio = async (rawText, myId, signal) => ');
  if (!src) throw new Error('fetchSpeechAudio not found');
  let asked = 0; const lines = [];
  const deps = Object.assign({}, voice3(html), {
    spendGateRef: { current: true }, hasValidAIConsent: () => true, childVoiceBlocked: () => false, showChildVoiceNotice: () => {}, setVoiceError: (v) => { if (typeof v === 'string' && v) lines.push(v); },
    sequenceIdRef: { current: 1 }, formatForTTS: (t) => t, SPEAK_EMOJI_RE: /(?!)/g, deriveCaps: () => ({ band: 'adult' }), profileRef: { current: {} }, TTS_TASHKEEL_ENABLED: false,
    STRIP_TASHKEEL_FOR_TTS: false, stripAllTashkeel: (t) => t, setTimeout: () => 0, clearTimeout: () => {}, console: { log: () => {}, warn: () => {} }, URL: { createObjectURL: () => 'blob:', revokeObjectURL: () => {} },
    aiFetch: async () => { const a = answers[Math.min(asked, answers.length - 1)]; asked++; if (a === 'drop') throw new Error('dropped'); return { ok: a === 200, status: a, blob: async () => ({ size: 10 }) }; },
  });
  const names = Object.keys(deps), r = await new Function(...names, src + ';\nreturn fetchSpeechAudio;')(...names.map((k) => deps[k]))('A sentence.', 1);
  return { asked, kind: r && r.kind, line: (r && r.line) || lines[0] || '' };
}
// VOICE7-L: the client's own player (sayVoiceLine and playPreparedSpeech) EXECUTED on a simulated clock, with a sound element that plays,
// refuses (NotAllowedError), cannot play (NotSupportedError) or breaks (an error event), and a sound that arrives when the case says.
// shown: every change of the place of the lines, with its time.
async function simulatePlayer(html, o, over) {
  const say = extractDecl(html, 'const sayVoiceLine = (line) => '), play = extractDecl(html, 'const playPreparedSpeech = async (prepPromise, myId) => ');
  if (!say || !play) throw new Error('the player or its line is not found');
  let now = 0, seqn = 0, line = ''; const timers = [], shown = [];
  const at = (ms, fn) => { const x = { t: now + Math.max(0, ms || 0), n: seqn++, fn }; timers.push(x); return x; };
  const setVoiceError = (v) => { const nx = typeof v === 'function' ? v(line) : v; if (nx !== line) { line = nx; shown.push({ t: now, line }); } };
  const sequenceIdRef = { current: 1 };
  function FakeAudio() { this.ended = false; }
  FakeAudio.prototype.play = function () {
    const me = this, no = (name) => Promise.reject(Object.assign(new Error('x'), { name }));
    if (o.play === 'refused') return no('NotAllowedError');
    if (o.play === 'unsupported') return no('NotSupportedError');
    if (o.play === 'error') { at(100, () => { if (me.onerror) me.onerror({ type: 'error' }); }); return Promise.resolve(); }
    at(o.len || 1000, () => { me.ended = true; if (me.onpause) me.onpause({ type: 'pause' }); if (me.onended) me.onended({ type: 'ended' }); });
    return Promise.resolve();
  };
  const deps = Object.assign({}, voice3(html, over), {
    setVoiceError, sequenceIdRef, setTimeout: (fn, ms) => at(ms, fn), clearTimeout: (x) => { const i = timers.indexOf(x); if (i >= 0) timers.splice(i, 1); },
    URL: { revokeObjectURL: () => {} }, takeAudioFocus: () => {}, Audio: FakeAudio, onExternalPause: () => {},
    audioElRef: { current: null }, audioRef: { current: null }, audioPlayTokenRef: { current: 0 }, audioDoneRef: { current: null }, audioUnlockedRef: { current: false },
  });
  const names = Object.keys(deps), fn = new Function(...names, say + ';\n' + play + ';\nreturn playPreparedSpeech;')(...names.map((k) => deps[k]));
  const prep = new Promise((res) => at(o.arrives, () => res(o.failed ? { kind: 'failed', line: o.failed } : { kind: 'blob', url: 'blob:x' })));
  if (o.other) at(o.other.at, () => setVoiceError(o.other.line));
  if (o.stopAt) at(o.stopAt, () => { sequenceIdRef.current++; });
  let result = 'pending'; fn(prep, 1).then((r) => { result = r; });
  const drain = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r)); };
  for (let guard = 0; guard < 5000; guard++) {
    await drain();
    if (!timers.length) break;
    timers.sort((a, b) => a.t - b.t || a.n - b.n);
    const x = timers.shift(); now = x.t; x.fn();
  }
  await drain();
  return { shown, result, left: timers.length, open: deps.audioUnlockedRef.current };   // open (VOICE7-S3): the sound is marked open for the visit
}
// VOICE7-K3: the call's page hidden and shown again. The client's own startCloudListening, startCallListening and the effect that
// listens for the page's visibility are EXECUTED in one scope on a simulated clock, against a made document, a made microphone
// whose tracks are counted, and a device that is the app's shell, a touch phone, or a desktop.
// o: { phone: 'shell' | 'touch' | null, at: 'listening' | 'thinking' | 'speaking' | 'opening', hideAt, showAt, replyEndsAt }
async function simulateHidden(html, o, over) {
  const get = (h) => extractDecl(html, h);
  const startSrc = get('const startCloudListening = async () => '), listenSrc = get('const startCallListening = (armIdleClock = true) => '), phoneSrc = get('const ezVoiceOnPhone = () => ');
  const e0 = html.indexOf('  const callShownRef = useRef(null);'), e1 = html.indexOf('  }, [screen]);\n', e0);
  if (!startSrc || !listenSrc || !phoneSrc || e0 === -1 || e1 === -1) throw new Error('the hidden page code was not found');
  const effectSrc = html.slice(e0, e1) + '  }, [screen]);';
  const helpers = ['const clearCaptureTap = () => ', 'const resumeCapture = (ctx) => ', 'const askTapForCapture = (ctx) => ', 'const ensureCaptureRunning = (ctx, myGen) => ', 'const stopCloudAll = () => ',
    'const captureAlive = (stream) => ', 'const letGoOfCapture = () => ', 'const watchCapture = (stream) => '].map(get).filter(Boolean);
  const consts = ['CAPTURE_TAP_LINE', 'CAPTURE_RESUME_WAIT_MS'].map((n) => (new RegExp('\\n\\s*(const ' + n + ' = [^\\n]*;)').exec(html) || [])[1] || '').join('\n');
  let now = 0, seqn = 0; const timers = [];
  const at = (ms, fn) => { timers.push({ t: now + Math.max(0, ms || 0), n: seqn++, fn }); return seqn; };
  const tracks = [], live = () => tracks.filter((t) => t.readyState === 'live').length;
  const mkStream = () => { const t = { readyState: 'live', muted: false, stop() { t.readyState = 'ended'; }, addEventListener() {} }; tracks.push(t); return { getTracks: () => [t] }; };
  let gum = 0, gumWait = o.at === 'opening' ? 3000 : 0;
  const ctx = { state: 'running', outputLatency: 0, resume: async () => {}, createAnalyser: () => ({ fftSize: 0, getByteTimeDomainData(buf) { buf.fill(128); } }), createMediaStreamSource: () => ({ connect() {} }), close() { ctx.state = 'closed'; } };
  const win = { AudioContext: function () { return Object.assign({}, ctx); }, addEventListener() {}, removeEventListener() {}, matchMedia: (q) => ({ matches: o.phone === 'touch' && /coarse/.test(q) }) };
  if (o.phone === 'shell') win.ReactNativeWebView = { postMessage() {} };
  const nav = { maxTouchPoints: o.phone === 'touch' ? 5 : 0, mediaDevices: { getUserMedia: () => new Promise((res) => { gum++; at(gumWait, () => res(mkStream())); }) } };
  const vis = new Set(), doc = { visibilityState: 'visible', addEventListener: (ev, fn) => { if (ev === 'visibilitychange') vis.add(fn); }, removeEventListener: (ev, fn) => vis.delete(fn) };
  const show = (v) => { doc.visibilityState = v ? 'visible' : 'hidden'; for (const fn of Array.from(vis)) fn(); };
  function FakeRecorder() { this.state = 'inactive'; this.mimeType = 'audio/webm'; }
  FakeRecorder.prototype.start = function () { this.state = 'recording'; };
  FakeRecorder.prototype.stop = function () { this.state = 'inactive'; if (this.onstop) this.onstop(); };
  let state = 'idle'; const log = []; let ended = 0, idleCleared = 0;
  const effects = [];
  const deps = {
    hasValidAIConsent: () => true, setCallState: (v) => { state = typeof v === 'function' ? v(state) : v; }, callGenRef: { current: 1 },
    cloudStreamRef: { current: null }, navigator: nav, mediaRecRef: { current: null }, cloudChunksRef: { current: [] }, MediaRecorder: FakeRecorder, pickRecMime: () => ({}),
    callActiveRef: { current: false }, vadCtxRef: { current: null }, window: win, vadAnalyserRef: { current: null }, vadLastVoiceRef: { current: 0 },
    VAD_RMS_ON: 0.02, VAD_SILENCE_MS: 1200, CLOUD_MAX_TURN_MS: 60000, armInactivityTimer: () => {}, stopCloudTurn: () => {},
    setTimeout: (fn, ms) => at(ms, fn), clearTimeout: () => {}, setCallHeard: () => {}, setCallHeardWords: () => {}, showCallError: (m) => log.push('line ' + m), micErrorMessage: () => 'mic error', micShown: (x) => x,
    setVoiceError: () => {}, captureTapOffRef: { current: null }, turnPeakRef: { current: 0 }, Date: { now: () => now }, console: { error: () => {} }, faintTurn: () => false,
    callTurnExemptRef: { current: false }, earlyTextRef: { current: null }, tinyTurnsRef: { current: 0 }, callClosingLineRef: { current: '' }, micTakenAtRef: { current: [] }, micTakenRef: { current: null },
    callMutedRef: { current: false }, childVoiceBlocked: () => false, CALL_STT_CLOUD: true, callTranscriptRef: { current: '' }, callBaseTextRef: { current: '' }, callRecognitionRef: { current: null },
    ezStartRecognition: () => false, CALL_VAD: false, ensureVad: () => {}, silenceTimerRef: { current: null },
    useRef: (v) => ({ current: v }), useEffect: (fn) => { effects.push(fn); }, screen: 'call', document: doc,
    endCallSilently: () => { ended++; }, clearInactivityTimer: () => { idleCleared++; },
  };
  Object.assign(deps, voice3(html, over));
  delete deps.ezVoiceOnPhone;   // evaluated below, so it reads this made window and this made navigator
  const names = Object.keys(deps);
  const fns = new Function(...names, consts + '\n' + helpers.join(';\n') + ';\n' + phoneSrc + ';\n' + startSrc + ';\n' + listenSrc + ';\n' + effectSrc + '\nreturn { startCallListening, startCloudListening };')(...names.map((k) => deps[k]));
  for (const fn of effects) fn();
  const out = { hiddenMost: 0, onHide: null, stateOnHide: null };
  const sample = () => { if (doc.visibilityState === 'hidden') out.hiddenMost = Math.max(out.hiddenMost, live()); };
  fns.startCallListening();
  if (o.at === 'thinking' || o.at === 'speaking') at(2000, () => { deps.callActiveRef.current = false; state = o.at; });   // his turn has closed: the stream stays for the next one
  at(o.hideAt, () => { out.before = live(); show(false); out.onHide = live(); out.stateOnHide = state; });
  if (o.at === 'thinking') at(o.hideAt + 1000, () => { state = 'speaking'; });
  if (o.replyEndsAt) at(o.replyEndsAt, () => { if (!deps.callActiveRef.current) fns.startCallListening(); });   // runCallTurn's last line, after the reply was said
  at(o.showAt, () => { show(true); });
  const drain = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r)); };
  const HORIZON = Math.max(o.showAt, o.replyEndsAt || 0) + 5000;
  for (let guard = 0; guard < 400000; guard++) {
    await drain(); sample();
    if (!timers.length) break;
    timers.sort((a, b) => a.t - b.t || a.n - b.n);
    if (timers[0].t > HORIZON) break;
    const x = timers.shift(); now = x.t; x.fn();
    if (x.t === o.showAt) { await drain(); out.onShow = { state, live: live(), ended }; }
  }
  await drain();
  return Object.assign(out, { after: live(), state, ended, gum, line: deps.callClosingLineRef.current, idleCleared, log });
}
async function checkVoice3(html) {
  const row = (ok, name, why) => { if (ok) pass('E13 ' + name); else fail('E13 ' + name + ' -- NOT SO: ' + why); };
  const V = voice3(html), fx = speechOf(html);
  if (fx.missing) { fail('E13 ' + fx.missing); return; }
  // ---- T1: the source after a dash
  const CARD = '\n\n<source author="محمد بن صالح العثيمين" url="https://binothaimeen.net/content/1">فتوى</source>';
  const T1 = 'الهجر فوق ثلاث ليال حرام على المسلم — ابن عثيمين.\n\nولا تسافر المرأة وحدها — إلا مع زوج أو محرم.';
  const with1 = fx.said(T1 + CARD), without = fx.said(T1);
  row(with1.includes('ذكره ابن عثيمين') && !/[—–-] ?ابن عثيمين/.test(with1), 'T1 a name after a dash that is a name on this reply\'s own card is told as "he mentioned it", not said bare after a silence', with1);
  row(/[—–،-] ?إلا مع زوج أو محرم/.test(with1) && !with1.includes('ذكره إلا'), 'T1 ...a dash of the writer\'s own is not taken for a source', with1);
  row(!without.includes('ذكره') && without.includes('ابن عثيمين'), 'T1 ...and a name that stands on no card of the reply is left as it is written: no saying is put in a man\'s mouth', without);
  // ---- T2: the hadith's bracket
  const T2 = [['(مسلم)', 'رواه مسلم'], ['(ابن ماجه · حسن)', 'رواه ابن ماجه، وهو حسن'], ['(الترمذي · ضعيف جدا)', 'رواه الترمذي، وهو ضعيف جدا'], ['(أبو داود · صحيح)', 'رواه أبو داود، وهو صحيح'],
    ['(البيهقي · موضوع)', 'رواه البيهقي، وهو موضوع'], ['(متفق عليه)', 'متفق عليه'], ['(أحمد · لم يوقف على حكم)', 'رواه أحمد']];
  const wrong = T2.map(([b, want]) => [b, want, fx.said('قال النبي: الدين النصيحة لكل مسلم ' + b + '.')]).filter(([b, want, got]) => !got.includes(want) || /[()·]/.test(got) || got.includes('لم يوقف'));
  row(!wrong.length, 'T2 the bracket after a hadith is told in words with its grade whole (' + T2.length + ' forms), and "no ruling was found" is silent', JSON.stringify(wrong));
  const other = fx.said('وهذا باب واسع (انظر شرح الباب كله) عند أهل العلم.');
  row(other.includes('انظر شرح الباب كله') && !other.includes('رواه'), 'T2 ...and a bracket that is not a hadith\'s stays as it was written', other);
  const died = fx.said('قال المرداوي (ت 885هـ) في الإنصاف، وتبعه غيره (ت : ٩٦٨ هـ) بعده.');
  row((died.match(/\(توفي سنة /g) || []).length === 2 && !/\(ت[ :.]/.test(died), 'T5 the year of a man\'s death as books write it is told in a word, not in a letter', died);
  // ---- G5, G6: the listen button
  const ANSWER = 'One is here. Two is here. Three is here. Four is here.', S = ANSWER.split(/(?<=\.)\s/);
  let g, h, one;
  try {
    g = await simulateListenButton(html, [ANSWER, ANSWER, ANSWER], { fail: (t) => t === S[2] });
    h = await simulateListenButton(html, [ANSWER, ANSWER, 'Another text. Two is here. Three is here. Four is here.'], { stopAt: S[1] });
    one = { back: await askOneSentence(html, [502, 200]), dead: await askOneSentence(html, [502]), late: await askOneSentence(html, ['drop']), limit: await askOneSentence(html, [429]), no: await askOneSentence(html, [401]) };
  } catch (e) { fail('E13 the listen button does not run: ' + e.message); return; }
  row(g[0].played.join() === S.slice(0, 2).join() && g[0].asked.length === 3, 'G5 the third sentence fails: the reading stops there and the fourth is neither said nor asked for', JSON.stringify(g[0]));
  row(one.back.asked === 2 && one.back.kind === 'blob' && one.dead.asked === 2 && one.dead.kind === 'failed' && one.limit.asked === 1 && one.no.asked === 1,
    'G5 ...it is asked for twice before it fails; a used-up allowance or a refusal is not asked twice', JSON.stringify(one));
  row(one.dead.line === V.VOICE_DEAD_LINE && one.late.line === V.VOICE_NET_LINE && one.limit.line === V.VOICE_LIMIT_LINE && new Set([one.dead.line, one.late.line, one.limit.line]).size === 3,
    'G5 ...and the line tells the truth: the service, his connection, the day\'s limit', JSON.stringify([one.dead.line, one.late.line, one.limit.line]));
  row(g[1].played.join() === S.slice(2).join() && g[2].played.join() === S.join(), 'G6 the next press goes on from the sentence that failed, and after the last sentence the press begins the answer again', JSON.stringify([g[1].played, g[2].played]));
  row(h[0].played.join() === S.slice(0, 2).join() && h[1].played.join() === S.slice(1).join() && h[2].played.length === 4, 'G6 ...after a stop it goes on from the sentence where the sound ended; another text begins at its beginning', JSON.stringify(h.map((x) => x.played)));
  // ---- VOICE7-E (2027-01-01): what the ear is given, the second round. fx0 is the same client with VOICE7_EAR shut: each row is red there.
  {
    const fx0 = speechOf(html, { VOICE7_EAR: 'false' });
    if (fx0.missing || typeof fx.reqs !== 'function') fail('E13 VOICE7-E ' + (fx0.missing || 'no requests'));
    else {
      const NAME = 'عبد العزيز بن باز', SAYS = 'هذا قول ' + NAME + '.', BODY = 'من نسي التشهد الأول وقام إلى الثالثة فإنه لا يرجع، ويسجد للسهو قبل السلام، وصلاته صحيحة', OWN = 'وخلاصة ما تقدم أن من نسي التشهد الأول وقام فلا يرجع، ويسجد للسهو قبل السلام.';
      const TAG = '<fatwafull matn="YQ==">النص الكامل</fatwafull>', SRC = '<source author="' + NAME + '" url="https://binbaz.org.sa/fatwas/1">فتوى</source>';
      const written = (mufti, cut) => '## نص الفتوى\n\nالجواب (مختصرًا):\n' + BODY + (cut ? '…' : '.') + '\n' + TAG + '\n\n' + (mufti ? 'المفتي: ' + NAME + '\n' + SRC + '\n' : '') + '\n' + OWN;
      const spoken = (mufti, cut) => '## نص الفتوى.\n\nالجواب (مختصرًا):\n' + BODY + (cut ? '…' : '.') + '\n\n' + (mufti ? 'المفتي: ' + NAME + '\n' : '') + '\n' + OWN + '\n\n' + TAG + '\n' + SRC;
      const form = (t) => /نص الفتوى|مختصر|المفتي|…|النص الكامل/.test(t);
      const e1 = [written(true, false), spoken(true, false), written(true, true), spoken(true, true)].map((t) => ({ now: fx.reqs(t), was: fx0.reqs(t) }));
      row(e1.every((x) => x.now[0].startsWith(SAYS + ' ' + BODY.slice(0, 20)) && !form(x.now.join(' ')) && x.now.join(' ').includes(BODY) && x.now[x.now.length - 1] === OWN && x.now.join(' ').split(NAME).length === 2) && e1.every((x) => form(x.was.join(' '))),
        'E1 VOICE7-E a stored fatwa is not said as a form: "this is the saying of X" with the block\'s own name, then the block\'s text whole, then the composed answer; the heading, the brief label, the closing sign and the mufti\'s line are silent (written and call shapes)', JSON.stringify(e1.map((x) => x.now)));
      const e1n = [written(false, false), spoken(false, true)].map((t) => fx.reqs(t));
      row(e1n.every((x) => !x.join(' ').includes('هذا قول') && !form(x.join(' ')) && x.join(' ').includes(BODY) && x[x.length - 1] === OWN), 'E1 ...a block with no mufti\'s line gets no such sentence: no saying is put in a man\'s mouth', JSON.stringify(e1n));
      const det = '## نص الفتوى\n\nالسؤال: ما حكم من نسي التشهد الأول في الصلاة؟\n\nالجواب: الحمد لله. ' + BODY + '.\n' + TAG + '\n\nالمفتي: ' + NAME + '\n' + SRC + '\n\n' + OWN, e1d = fx.reqs(det);
      row(e1d[0].startsWith(SAYS + ' السؤال: ') && e1d.join(' ').includes('الجواب: الحمد لله.') && !/نص الفتوى|المفتي/.test(e1d.join(' ')), 'E1 ...in the detailed shape the two labels stay as written; only the heading and the mufti\'s line change', JSON.stringify(e1d));
      // E2: "he mentioned it, X." stays with its sentence
      const T2E = 'الهجر فوق ثلاث ليال حرام على المسلم ولا يحل له أن يقاطع أخاه — ابن عثيمين.\n\nولا تسافر المرأة وحدها في سفر طويل بلا محرم يصحبها في الطريق.\n\n<source author="محمد بن صالح العثيمين" url="https://binothaimeen.net/content/1">فتوى</source>';
      const e2 = { now: fx.reqs(T2E), was: fx0.reqs(T2E) }, told = (x) => /^ذكره /.test(x);
      row(!e2.now.some(told) && e2.now.some((x) => /[.؟!] ذكره ابن عثيمين\.$/.test(x)) && e2.was.some(told), 'E2 VOICE7-E "he mentioned it, X." is never the head of a request: it stays with the sentence it belongs to', JSON.stringify(e2));
      // E3: one joiner before a step that opens with "and"; a word whose own first letter is waw keeps its "then"
      const T3E = 'طريقة الوضوء:\n<steps>\nاغسل يديك ثلاث مرات\nوتمضمض واستنشق ثلاثا\nوجه الجمع بين القولين ظاهر\n</steps>';
      const e3 = { now: fx.reqs(T3E).join(' '), was: fx0.reqs(T3E).join(' ') };
      row(!/ثُمَّ وتمضمض/.test(e3.now) && /وتمضمض/.test(e3.now) && /ثُمَّ وجه الجمع/.test(e3.now) && /ثُمَّ وتمضمض/.test(e3.was), 'E3 VOICE7-E "then and ..." is said with one joiner; a plain "then" stays, also before a word that begins with the letter waw', JSON.stringify(e3));
      // E4: the eleven English names of tags are words; only a tag's leftover is silent
      const e4 = ['This hadith is authentic', 'Ce hadith est authentique', 'The source of this ruling is in the book, at the verse of the steps.'].map((t) => ({ t, now: fx.reqs(t).join(' '), was: fx0.reqs(t).join(' ') }));
      const left = ['كلام قبل </hadith> وكلام بعد', 'باق narrator="البخاري" ruling="صحيح"> ثم كلام', 'كلام <steps>\nأولا\nثانيا\n</steps> بعده'].map((t) => fx.reqs(t).join(' '));
      row(e4.every((x) => x.now.replace(/\.$/, '') === x.t.replace(/\.$/, '')) && e4.every((x) => x.was !== x.now) && !left.some((x) => /\b(?:steps|hadith|narrator|ruling|suggestions|source|verse|surah|board|document|book)\b/i.test(x)),
        'E4 VOICE7-E the eleven English names of tags are no longer deleted as words; a tag\'s leftover name is still not said', JSON.stringify({ e4, left }));
      // E5: a reply that is not Arabic keeps its digits and its list numbers; an Arabic reply keeps its number words to the letter
      const FOREIGN = ['Zakat is 2.5% of savings held for 1 full year, about 1,250,000 in all.', '1. Make the intention.\n2. Wash the hands 3 times.', 'در شبانه‌روز 5 نماز واجب است و نماز صبح 2 رکعت است.', 'په ورځ کې 5 لمونځونه فرض دي او د سهار لمونځ 2 رکعته دی.', 'دن میں 5 نمازیں فرض ہیں اور فجر کی 2 رکعتیں ہیں۔', 'Günde 5 vakit namaz farzdır ve sabah namazı 2 rekâttır.'];
      const digits = (t) => t.replace(/[^0-9]/g, ''), e5 = FOREIGN.map((t) => ({ t, now: fx.reqs(t).join(' '), was: fx0.reqs(t).join(' ') }));
      const AR5 = ['في اليوم 5 صلوات مفروضة وصلاة الفجر 2 ركعتان.', '1. انو الوضوء.\n2. اغسل يديك 3 مرات.', 'قال الشيخ Ibn Baz في كتابه: الزكاة 2.5% من المال.'];
      row(e5.every((x) => digits(x.now) === digits(x.t)) && e5.every((x) => digits(x.was) !== digits(x.t)) && AR5.every((t) => fx.reqs(t).join('|') === fx0.reqs(t).join('|') && digits(fx.reqs(t).join(' ')) !== digits(t)),
        'E5 VOICE7-E a reply whose letters are not Arabic (English, Turkish, Persian, Pashto, Urdu) keeps its digits and list numbers as written; an Arabic reply keeps its number words to the letter', JSON.stringify(e5.map((x) => x.now)));
    }
  }
  // ---- VOICE7-L (2027-01-01): the lines. Every row runs the client's own code, and once more with VOICE7_LINES shut: it is red there.
  {
    const OFF = { VOICE7_LINES: 'false' };
    const TOUCH = '🔇 المس الشاشة مرّة ليشتغل الصوت.', WAIT = '⏳ جارٍ تجهيز الصوت…', VERSE = 'تعذّر تشغيل تلاوة الآية.';
    row(V.VOICE7_TOUCH_LINE === TOUCH && V.VOICE7_WAIT_LINE === WAIT && V.VOICE7_VERSE_LINE === VERSE && V.VOICE7_WAIT_MS === 4000,
      'L0 VOICE7-L the three new lines are the order\'s own, letter for letter, and the wait is four seconds (VOICE7-N2: two came and went on an ordinary call turn)', JSON.stringify([V.VOICE7_TOUCH_LINE, V.VOICE7_WAIT_LINE, V.VOICE7_VERSE_LINE, V.VOICE7_WAIT_MS]));
    const P = {};
    try {
      for (const [k, o, over] of [['refused', { arrives: 300, play: 'refused' }], ['refused0', { arrives: 300, play: 'refused' }, OFF], ['unsupported', { arrives: 300, play: 'unsupported' }], ['broken', { arrives: 300, play: 'error' }],
        ['slow', { arrives: 7000 }], ['slow0', { arrives: 7000 }, OFF], ['fast', { arrives: 3900 }], ['never', { arrives: 12000, failed: 'LINE' }], ['other', { arrives: 7000, other: { at: 5000, line: 'OTHER' } }],
        ['held', { arrives: 7000, other: { at: 1000, line: 'OTHER' } }], ['stopped', { arrives: 9000, stopAt: 5000 }]]) P[k] = await simulatePlayer(html, o, over);
    } catch (e) { fail('E13 VOICE7-L the player does not run: ' + e.message); return; }
    const sh = (k) => P[k].shown.map((x) => x.t + ':' + x.line).join(' | ');
    // L1: a sound that arrived and that the device did not allow to play
    row(P.refused.result === 'failed' && sh('refused') === '300:' + TOUCH + ' | 6300:' && sh('refused0') === '300:' + V.VOICE_NET_LINE + ' | 6300:',
      'L1 VOICE7-L a sound that arrived and that the device refused to play shows its own line (touch the screen once), not the connection\'s, and the reading stops there', JSON.stringify([P.refused, P.refused0]));
    row(sh('unsupported') === '300:' + V.VOICE_NET_LINE + ' | 6300:' && sh('broken') === '400:' + V.VOICE_NET_LINE + ' | 6400:' && P.unsupported.result === 'failed' && P.broken.result === 'failed',
      'L1 VOICE7-L ...and a sound that cannot be played for any other reason keeps the line it had', JSON.stringify([P.unsupported, P.broken]));
    // L2: the wait for a sentence's sound
    row(sh('slow') === '4000:' + WAIT + ' | 7000:' && P.slow.result === undefined && sh('slow0') === '' && P.slow.left === 0,
      'L2 VOICE7-L a sentence whose sound is waited for more than four seconds shows the waiting line from second 4 until the sound is here', JSON.stringify([P.slow, P.slow0]));
    row(sh('fast') === '' && P.fast.result === undefined, 'L2 VOICE7-L ...a sound that arrives inside four seconds never shows it', JSON.stringify(P.fast));
    row(sh('never') === '4000:' + WAIT + ' | 12000: | 12000:LINE | 18000:' && P.never.result === 'failed', 'L2 VOICE7-L ...a sound that fails after the wait: the waiting line gives its place to the failure\'s line', JSON.stringify(P.never));
    row(sh('other') === '4000:' + WAIT + ' | 5000:OTHER' && sh('held') === '1000:OTHER', 'L2 VOICE7-L ...another line takes its place, and it never takes the place of another line', JSON.stringify([P.other, P.held]));
    row(/^4000:[^|]+ \| 5(?:000|250):$/.test(sh('stopped')) && P.stopped.left === 0, 'L2 VOICE7-L ...and a reading stopped while it waits takes the line away within a quarter of a second', JSON.stringify(P.stopped));
    // L5: a verse whose recitation fails, in a reading and in a call
    const verseRun = async (over) => {
      const a = [], b = [], says = (to) => (l) => { to.push(l); return 'failed'; };
      const lis = await simulateListenButton(html, ['A. B.'], { over, deps: { buildAudioSequence: () => [{ kind: 'speak', text: 'A.' }, { kind: 'recite', sNum: 2, aNum: 255 }, { kind: 'speak', text: 'B.' }], playRecitation: async () => ({ failed: true }), sayVoiceLine: says(a) } });
      const splitS = (t) => String(t).split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter(Boolean);
      const pump = await simulatePump(html, { over, full: 'Sentence one is here. <verse surah="2" ayah="255">x</verse> Sentence two is here.',
        deps: { buildAudioSequence: (t) => [{ kind: 'recite', sNum: 2, aNum: 255 }, ...splitS(String(t).replace(/<verse[^]*<\/verse>/, '')).map((x) => ({ kind: 'speak', text: x }))], playRecitation: async () => ({ failed: true }), sayVoiceLine: says(b) } });
      return { a, b, read: lis[0].played, call: pump.log.plays.map((x) => x.text), settled: pump.settled };
    };
    let v5, v50;
    try { v5 = await verseRun(); v50 = await verseRun(OFF); } catch (e) { fail('E13 VOICE7-L5 the reading does not run with a recitation that fails: ' + e.message); return; }
    row(v5.a.join() === VERSE && v5.b.join() === VERSE && v5.read.join('|') === 'A.|B.' && v5.call.join('|') === 'Sentence one is here.|Sentence two is here.' && v5.settled && !v50.a.length && !v50.b.length,
      'L5 VOICE7-L a verse whose recitation fails shows its line, in a reading and in a call, and the sentences after it are still said', JSON.stringify([v5, v50]));
    // L4: the microphone's line as it is shown in another language: the dictionary's sentence, then its number
    const shownSrc = extractDecl(html, 'const micShown = (full) => ');
    if (!shownSrc) fail('E13 L4 VOICE7-L micShown not found');
    else {
      const mk = (lang, over) => { const V7 = voice3(html, over); return new Function(...Object.keys(V7), 'EZ_LANG', 'EZ_LANG_FALLBACK', 'ezX', 'ezT', shownSrc + ';\nreturn micShown;')(...Object.values(V7), lang, 'ar', (t) => 'TR[' + t + ']', (k, v) => k + '<' + v.n + '>'); };
      const FULL = 'تعذّر فتح الميكروفون (رمز: 3)';
      row(mk('tr')(FULL) === 'TR[تعذّر فتح الميكروفون] x.671<3>' && mk('ar')(FULL) === FULL && mk('tr', OFF)(FULL) === FULL && mk('tr')('no code here') === 'no code here',
        'L4 VOICE7-L in another language the microphone\'s line is the dictionary\'s sentence and then its number through the key x.671; in Arabic it is the line itself', JSON.stringify([mk('tr')(FULL), mk('ar')(FULL), mk('tr', OFF)(FULL)]));
    }
    // L3 and the dictionary: the transcription's line has a key with a place for its number, and the new lines stand in every language
    const dict = (k, nth) => { const m = Array.from(html.matchAll(new RegExp("\\n\\s*'" + k.replace('.', '\\.') + "': '((?:[^'\\\\\\n]|\\\\.)*)',", 'g')), (x) => x[1]); return m.length === 2 ? m[nth] : null; };
    const langDir = path.join(__dirname, 'lang'), files = fs.existsSync(langDir) ? fs.readdirSync(langDir).filter((f) => /^[a-z]{2}\.json$/.test(f)) : [];
    const langs = files.map((f) => { try { return [f, JSON.parse(fs.readFileSync(path.join(langDir, f), 'utf8'))]; } catch (e) { return [f, {}]; } });
    const lacking = langs.filter(([, d]) => !['x.668', 'x.669', 'x.670'].every((k) => typeof d[k] === 'string' && d[k].trim().length > 3 && !/[\u0600-\u06FF]{3}/.test(d[k]) === !/[\u0600-\u06FF]{3}/.test(d['x.335'] || '')) || !/\{n\}/.test(d['x.671'] || '') || !/\{a\}/.test(d['p.7'] || '')).map(([f]) => f);
    row(dict('x.668', 0) === TOUCH && dict('x.669', 0) === WAIT && dict('x.670', 0) === VERSE && dict('x.671', 0) === '(رمز: {n})' && /\{n\}/.test(dict('x.671', 1) || '') && [dict('x.668', 1), dict('x.669', 1), dict('x.670', 1)].every((t) => t && !/[\u0600-\u06FF]/.test(t)) && files.length >= 22 && !lacking.length,
      'L0 VOICE7-L the new lines have their keys (x.668 to x.671) in Arabic, in English and in each of the ' + files.length + ' language files, the number\'s place kept', JSON.stringify({ lacking, files: files.length }));
    const p7 = dict('p.7', 0), stt = extractDecl(html, 'const sttErrorMessage = (status) => ');
    const sttLine = stt ? new Function(stt + ';\nreturn sttErrorMessage;')()(401) : '';
    const p7re = p7 ? new RegExp('^' + p7.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace('\\{a\\}', '(.+?)').replace('{a}', '(.+?)') + '$') : /(?!)/;
    row(!!p7 && (p7re.exec(sttLine) || [])[1] === '401' && /\{a\}/.test(dict('p.7', 1) || '') && !lacking.length,
      'L3 VOICE7-L the transcription\'s failure line is read by its dictionary key (p.7), with a place for its number, in every language', JSON.stringify({ p7, sttLine }));
  }
  // ---- VOICE7-K (2027-01-01): the call. K1: what follows the first card is said as it arrives. K2: a long first sentence leaves at a comma.
  // The client's own stream is EXECUTED with the client's own text functions; the reply arrives a piece a second and its end comes late.
  {
    const KOFF = { VOICE7_CALL: 'false' }, END = 400000, FIT = 200;   // FIT: the fit length of a request (EZ_PIECE_MAX)
    const strip = (t) => {   // the stand-in of the client's cutter of an unfinished card: the two things the stream needs of it
      let x = String(t == null ? '' : t).replace(/<(verse|surah)([^>]*?)\s*\/>/g, '<$1$2></$1>');
      const re = /<(verse|surah|hadith|steps|suggestions|source|dhikr|worship|book)\b/g; let m;
      while ((m = re.exec(x)) !== null) if (x.indexOf('</' + m[1] + '>', m.index) < 0) { x = x.slice(0, m.index); break; }
      return x.replace(/<\/?[A-Za-z][^>\n]*$/, '');
    };
    const callRun = async (over, deltas, more) => {
      const f = speechOf(html, over);
      const r = await simulatePump(html, Object.assign({ over, full: deltas.join(''), deltas, recited: true, gap: 1000, finishAt: END,
        deps: Object.assign({}, voice3(html, over), { splitSpeechIntoSentences: f.splitSpeechIntoSentences, speechPieces: f.speechPieces, buildAudioSequence: f.buildAudioSequence,
          stripIncompleteTags: strip, EZ_TTS_SOURCE_LINE_SRC: evalConst(html, 'EZ_TTS_SOURCE_LINE_SRC'),
          resolveWorshipTags: async (t) => String(t).replace(/<worship[^>]*>[\s\S]*?<\/worship>/g, ' صفة الوضوء كما وردت. '),
        }, (more && more.deps) || {}) }, (more && more.opts) || {}));
      const said = (p) => (/^verse /.test(p.text) ? p.text : f.formatForTTS(p.text).split('\uE003').join(''));
      return { order: r.log.plays.map(said), early: r.log.plays.filter((p) => p.start < END).map(said), reqs: r.log.fetches.map((x) => f.formatForTTS(x.text).split('\uE003').join('')), settled: r.settled, ends: r.log.plays.map((p) => p.end - p.start) };
    };
    const bare = (a) => a.join(' ').replace(/[\s.،,:؛]/g, '');
    let k1, k10, kw, kw0, k2, k20, k2h, k2h0, k2s, k2s0;
    const LEAD = 'قيام الليل سنة مؤكدة عند أهل العلم.', VERSE_TAG = '<verse surah_num="17" ayah="79"></verse>';
    const A = 'وهذه الآية أصل في الباب.', B = 'ووقته يمتد من بعد العشاء إلى طلوع الفجر.', C = 'والأفضل أن يكون في الثلث الأخير من الليل.';
    const K1 = [LEAD + '\n\n' + VERSE_TAG + '\n\n' + A + ' ووقته يمتد', ' من بعد العشاء إلى طلوع الفجر.\n\n', C + '\n\n<suggestions>["ما عدد ركعاته؟"]</suggestions>'];
    const W = ['الوضوء شرط لصحة الصلاة.\n\n<worship id="wudu">صفة</worship>\n\n' + A + ' ', B + '\n\n' + C];
    // a writer's own quotation with commas inside it: before VOICE7 no comma inside a bracket was fit, and the sentence left whole
    const LONG = 'نقل بعض أهل العلم مناقشة لهذا الدليل في باب البيوع مفادها أن التجار «يشترون بأقل ليبيعوا بأكثر، ولا فرق عندي بين تاجر يشتري السلعة لشخص غير معين فيكون ذلك حلالا بلا خلاف، وبين تاجر يشتري السلعة لشخص أو أشخاص معينين، المهم ألا تكون المبادلة بين دراهم ودراهم»، وهذا حاصل ما ذكروه في الباب.';
    const MATN = 'إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى، فمن كانت هجرته إلى الله ورسوله فهجرته إلى الله ورسوله، ومن كانت هجرته إلى دنيا يصيبها أو امرأة ينكحها فهجرته إلى ما هاجر إليه، فلينظر كل امرئ في نيته قبل عمله وفي أثنائه وبعد فراغه منه';
    const HOLY = 'قال رسول الله صلى الله عليه وسلم: ' + MATN + '.';
    const SHORT = 'صلاة الوتر سنة مؤكدة، ووقتها من بعد العشاء إلى طلوع الفجر.';
    try {
      k1 = await callRun(undefined, K1); k10 = await callRun(KOFF, K1);
      kw = await callRun(undefined, W); kw0 = await callRun(KOFF, W);
      k2 = await callRun(undefined, [LONG + ' ' + C]); k20 = await callRun(KOFF, [LONG + ' ' + C]);
      k2h = await callRun(undefined, [HOLY + ' ' + C]); k2h0 = await callRun(KOFF, [HOLY + ' ' + C]);
      k2s = await callRun(undefined, [SHORT + ' ' + C]); k2s0 = await callRun(KOFF, [SHORT + ' ' + C]);
    } catch (e) { fail('E13 VOICE7-K the call stream does not run: ' + e.message); return; }
    row(k1.early.join('|') === [LEAD, 'verse 17:79', A, B, C].join('|') && k10.early.join('|') === LEAD && k1.settled && k10.settled,
      'K1 VOICE7-K in a call, what follows the first card is said as it arrives: the verse by the reciter and the sentences after it are played before the reply\'s end is in (with VOICE7_CALL shut: the first sentence alone)', JSON.stringify([k1.early, k10.early]));
    row(k1.order.join('|') === [LEAD, 'verse 17:79', A, B, C].join('|') && k1.order.join(' ') === k10.order.join(' ') && new Set(k1.order).size === k1.order.length,
      'K1 ...the order said is the order of the reply, the verse keeps its place, every sentence is said once and the suggestions are not said', JSON.stringify([k1.order, k10.order]));
    row(kw.order.join(' ') === kw0.order.join(' ') && kw.order.length === 4 && /^صفة الوضوء كما وردت/.test(kw.order[1]) && kw.order.join(' ').split('صفة الوضوء كما وردت').length === 2 && kw.early.length === 4 && kw0.early.length === 1 && kw.settled,
      'K1 ...a worship card\'s words are looked up and said in their place, once, and what follows them waits for them', JSON.stringify([kw.order, kw.early, kw0.early]));
    // K1 and a withdrawn answer: at second 12 the server takes back what it sent (the third thing is sounding, two sentences wait) and sends a refusal
    const SORRY = 'لا أجد في المصادر التي بين يدي ما يجيب عن هذا السؤال.';
    let kr, kr0, ks;
    try {
      kr = await callRun(undefined, K1, { opts: { replace: { at: 12000, text: SORRY } } }); kr0 = await callRun(KOFF, K1, { opts: { replace: { at: 12000, text: SORRY } } });
      ks = await callRun(undefined, K1, { opts: { replace: { at: 12000, text: K1.join('') + '\n\nوالله أعلم.' } } });
    } catch (e) { fail('E13 VOICE7-K the call stream does not run with a withdrawn answer: ' + e.message); return; }
    row(kr.order.join('|') === [LEAD, 'verse 17:79', A, SORRY].join('|') && kr.ends[2] < PLAY_MS && kr.ends[3] === PLAY_MS && kr.settled && !kr0.order.includes(SORRY),
      'K1 ...an answer the server takes back (ezik_replace): the sentence that is sounding stops, what waited of the withdrawn text is not said, and the new answer is said whole from its beginning (with VOICE7_CALL shut the new answer is not said at all)', JSON.stringify([kr.order, kr.ends, kr0.order]));
    row(ks.order.join('|') === [LEAD, 'verse 17:79', A, B, C, 'والله أعلم.'].join('|') && ks.ends.every((x, i) => i === 1 || x === PLAY_MS) && ks.settled,
      'K1 ...a new text that begins with all that was taken withdraws nothing for the ear: no sentence stops and none is said twice', JSON.stringify([ks.order, ks.ends]));
    row(k2.reqs[0].length <= FIT && k2.reqs[0].length >= 40 && /،$/.test(k2.reqs[0]) && k20.reqs[0].length > FIT && bare(k2.reqs) === bare(k20.reqs),
      'K2 VOICE7-K in a call, a first sentence longer than the fit length, whose only commas stand inside the writer\'s own quotation, lets its first piece leave at a comma; the words said are the same words (with VOICE7_CALL shut the first request is the whole sentence)', JSON.stringify([k2.reqs.map((x) => x.length), k20.reqs.map((x) => x.length)]));
    row(/عليه وسلم:$/.test(k2h.reqs[0]) && k2h.reqs[1] === MATN + '.' && k2h0.reqs[0] === HOLY && HOLY.length > FIT && bare(k2h.reqs) === bare(k2h0.reqs),
      'K2 ...a hadith\'s words are never cut: the first piece leaves at the colon that ends their attribution, and the words go whole in one request', JSON.stringify([k2h.reqs, k2h0.reqs.map((x) => x.length)]));
    row(k2s.reqs.join('|') === k2s0.reqs.join('|') && k2s.reqs[0] === SHORT,
      'K2 ...and a first sentence of a fit length is asked for whole, as before', JSON.stringify([k2s.reqs, k2s0.reqs]));
  }
  // ---- VOICE7-K3 (2027-01-01): on a phone the microphone is never open while the call's page is hidden
  {
    const HOFF = { VOICE7_HIDDEN_MIC: 'false' }, QUIET = V.CALL_QUIET_END_LINE;
    let h = null;
    try {
      h = {
        shell: await simulateHidden(html, { phone: 'shell', at: 'listening', hideAt: 5000, showAt: 10000 }), touch: await simulateHidden(html, { phone: 'touch', at: 'listening', hideAt: 5000, showAt: 10000 }),
        shell0: await simulateHidden(html, { phone: 'shell', at: 'listening', hideAt: 5000, showAt: 10000 }, HOFF),
        think: await simulateHidden(html, { phone: 'shell', at: 'thinking', hideAt: 5000, showAt: 10000, replyEndsAt: 8000 }), speak: await simulateHidden(html, { phone: 'shell', at: 'speaking', hideAt: 5000, showAt: 10000, replyEndsAt: 8000 }),
        speak0: await simulateHidden(html, { phone: 'shell', at: 'speaking', hideAt: 5000, showAt: 10000, replyEndsAt: 8000 }, HOFF),
        late: await simulateHidden(html, { phone: 'shell', at: 'listening', hideAt: 5000, showAt: 95000 }), lateSpoke: await simulateHidden(html, { phone: 'shell', at: 'speaking', hideAt: 5000, showAt: 95000, replyEndsAt: 20000 }),
        long: await simulateHidden(html, { phone: 'shell', at: 'speaking', hideAt: 5000, showAt: 95000, replyEndsAt: 98000 }),
        opening: await simulateHidden(html, { phone: 'shell', at: 'opening', hideAt: 1000, showAt: 6000 }),
        desk: await simulateHidden(html, { phone: null, at: 'listening', hideAt: 5000, showAt: 95000 }), desk0: await simulateHidden(html, { phone: null, at: 'listening', hideAt: 5000, showAt: 95000 }, HOFF),
      };
    } catch (e) { fail('E13 VOICE7-K3 the hidden page does not run: ' + e.message); return; }
    const back = (x) => x.before === 1 && x.onHide === 0 && x.hiddenMost === 0 && x.onShow.state === 'listening' && x.after === 1 && x.gum === 2 && x.ended === 0;
    row(back(h.shell) && back(h.touch) && h.shell0.hiddenMost === 1 && h.shell0.gum === 1,
      'K3 VOICE7-K on a phone (the app\'s shell, or a touch device with a coarse pointer) the microphone\'s track is let go the moment the call\'s page is hidden, and shown again within 60 s the call listens again on a new track (with VOICE7_HIDDEN_MIC shut the track stays open behind the screen)', JSON.stringify([h.shell, h.touch, h.shell0]));
    const turn = (x, st) => x.before === 1 && x.onHide === 0 && x.hiddenMost === 0 && x.stateOnHide === st && x.onShow.state === 'listening' && x.after === 1 && x.gum === 2 && x.ended === 0;
    row(turn(h.think, 'thinking') && turn(h.speak, 'speaking') && h.speak0.hiddenMost === 1,
      'K3 ...hidden while it thinks or speaks: the track is let go at once and the reply is left alone; when the reply ends behind the screen no microphone is opened; shown again, the call listens', JSON.stringify([h.think, h.speak, h.speak0]));
    const over = (x) => x.hiddenMost === 0 && x.ended === 1 && x.line === QUIET && x.after === 0 && x.gum === 1;
    row(!!QUIET && over(h.late) && over(h.lateSpoke),
      'K3 ...shown again after more than 60 s, the call ends with the line it has for a call that heard nothing, and no microphone is opened', JSON.stringify([h.late, h.lateSpoke]));
    row(h.long.hiddenMost === 0 && h.long.ended === 0 && h.long.onShow.state === 'speaking' && h.long.onShow.live === 0 && h.long.state === 'listening' && h.long.after === 1,
      'K3 ...a reply still being spoken when the page is shown again is not ended: the call listens when the reply is over', JSON.stringify(h.long));
    row(h.opening.hiddenMost === 0 && h.opening.onShow.state === 'listening' && h.opening.ended === 0 && h.opening.after === 1,
      'K3 ...a microphone that was still opening when the page was hidden is closed as it arrives', JSON.stringify(h.opening));
    const same = (a, b) => JSON.stringify([a.before, a.onHide, a.hiddenMost, a.onShow, a.after, a.state, a.ended, a.gum, a.line, a.idleCleared]) === JSON.stringify([b.before, b.onHide, b.hiddenMost, b.onShow, b.after, b.state, b.ended, b.gum, b.line, b.idleCleared]);
    row(h.desk.hiddenMost === 1 && h.desk.gum === 1 && h.desk.ended === 0 && h.desk.state === 'listening' && h.desk.idleCleared === 0 && same(h.desk, h.desk0),
      'K3 ...on a desktop nothing changes: the hidden page keeps its call as it did', JSON.stringify([h.desk, h.desk0]));
  }
  // ---- VOICE7-S (2027-01-01): the small ones
  {
    const SOFF = { VOICE7_SMALL: 'false' }, V0 = voice3(html, SOFF);
    // S1: the place of a stopped reading is kept by the message. Two messages of one text; the button hands each its own key, as the client's wiring does.
    const MA = { role: 'assistant', content: ANSWER, timestamp: '2027-01-01T10:00:00.000Z' }, MB = { role: 'assistant', content: ANSWER, timestamp: '2027-01-01T10:05:00.000Z' };
    const hand = (VV, m) => { const k = VV.ezVoiceMsgKey(m); return k ? { key: k } : true; };   // cbPlayMessage
    let s1, s10, s1a;
    try {
      s1 = await simulateListenButton(html, [[ANSWER, hand(V, MA)], [ANSWER, hand(V, MB)], [ANSWER, hand(V, Object.assign({}, MA))]], { stopAt: S[1] });
      s10 = await simulateListenButton(html, [[ANSWER, hand(V0, MA)], [ANSWER, hand(V0, MB)]], { stopAt: S[1], over: SOFF });
      s1a = await simulateListenButton(html, [[ANSWER, { key: V.ezVoiceMsgKey(MA), begin: true }], [ANSWER, hand(V, MA)], [ANSWER, { key: V.ezVoiceMsgKey(MA), begin: true }]], { stopAt: S[1] });
    } catch (e) { fail('E13 VOICE7-S1 the listen button does not run with a message\'s key: ' + e.message); return; }
    row(s1[0].played.join() === S.slice(0, 2).join() && s1[1].played.join() === S.join() && s1[2].played.join() === S.slice(1).join() && s10[1].played.join() === S.slice(1).join(),
      'S1 VOICE7-S the place of a stopped reading is kept by the message: a second message of the same text begins at its beginning, and the first, drawn again, goes on from where it stopped (with VOICE7_SMALL shut the second begins from the middle of the first)', JSON.stringify([s1.map((x) => x.played), s10.map((x) => x.played)]));
    row(s1a[0].played.join() === S.slice(0, 2).join() && s1a[1].played.join() === S.slice(1).join() && s1a[2].played.join() === S.join(),
      'S1 ...a reply read aloud by itself (the voice setting) begins at its beginning and keeps its place under its own message: the button goes on from there', JSON.stringify(s1a.map((x) => x.played)));
    row(V.ezVoiceMsgKey(MA) !== V.ezVoiceMsgKey(MB) && V.ezVoiceMsgKey(MA) === V.ezVoiceMsgKey(Object.assign({}, MA)) && V.ezVoiceMsgKey({ role: 'assistant', content: ANSWER }) === '' && V0.ezVoiceMsgKey(MA) === ''
      && /<MessageListenButton text=\{message\.content\} msgKey=\{ezVoiceMsgKey\(message\)\}/.test(html) && /onPlayMessage\(text, msgKey\)/.test(html) && /\.speak\(t, k \? \{ key: k \} : true\)/.test(html) && /speakReply\(reply, \{ key: ezVoiceMsgKey\(aiMsg\), begin: true \}\)/.test(html),
      'S1 ...the key is the message\'s own (the moment it was written and who wrote it); a message with no such moment keeps the old rule; the button, the bubble and the reading by itself hand it on', JSON.stringify([V.ezVoiceMsgKey(MA), V.ezVoiceMsgKey(MB)]));
    // S2: a dhikr card's own recording and the voice. The card's own toggle is EXECUTED against a made sound element.
    const cardAt = html.indexOf('function DhikrCard({ catId }) {'), toggleSrc = cardAt === -1 ? null : extractDecl(html.slice(cardAt, cardAt + 6000), 'const toggle = (d) => ');
    if (!toggleSrc) fail('E13 S2 VOICE7-S the dhikr card\'s toggle was not found');
    else {
      const card = (VV) => {
        const st = { voiceStops: 0, pauses: 0, playing: null, made: 0 };
        VV.EZ_CARD_SOUND.stop = null; VV.EZ_CARD_SOUND.stopVoice = () => { st.voiceStops++; };
        function FakeAudio() { st.made++; this.pause = () => { st.pauses++; }; this.play = () => Promise.resolve(); }
        const audioRef = { current: null };
        const mk = () => new Function('audioRef', 'playingId', 'setPlayingId', 'Audio', 'ezCardSoundStarts', 'ezCardSoundEnds', toggleSrc + ';\nreturn toggle;')(audioRef, st.playing, (v) => { st.playing = typeof v === 'function' ? v(st.playing) : v; }, FakeAudio, VV.ezCardSoundStarts || (() => {}), VV.ezCardSoundEnds || (() => {}));
        return { st, audioRef, press: (d) => mk()(d), voice: () => VV.ezVoiceStarts() };
      };
      const D = { id: 7, audio: 'https://x/7.mp3' };
      const a = card(V); a.press(D); const started = { ...a.st, sounding: !!a.audioRef.current }; a.voice(); const afterVoice = { ...a.st, sounding: !!a.audioRef.current }; a.voice(); const again = a.st.pauses;
      const b = card(V); b.press(D); b.audioRef.current.onended(); b.voice(); const ended = { ...b.st };
      const c = card(V); c.press(D); c.press(D); c.voice(); const byHand = { ...c.st };   // the card's own button stops it: the voice's start finds nothing to stop
      const z = card(V0); z.press(D); z.voice(); const off = { ...z.st, sounding: !!z.audioRef.current };
      row(started.voiceStops === 1 && started.playing === 7 && started.sounding && afterVoice.pauses === 1 && afterVoice.playing === null && !afterVoice.sounding && again === 1
        && ended.pauses === 0 && byHand.pauses === 1 && byHand.voiceStops === 1 && off.voiceStops === 0 && off.pauses === 0 && off.sounding,
        'S2 VOICE7-S a dhikr card\'s own recording and the voice never sound together: the card\'s start stops the voice, the voice\'s start stops the card once and clears its button; a card that ended or was stopped by its own button is left alone (with VOICE7_SMALL shut neither stops the other)', JSON.stringify({ started, afterVoice, again, ended, byHand, off }));
      row(/useEffect\(\(\) => \{ EZ_CARD_SOUND\.stopVoice = cancelAudio; \}\);/.test(html) && /useEffect\(\(\) => \{ if \(isSpeaking\) ezVoiceStarts\(\); \}, \[isSpeaking\]\);/.test(html),
        'S2 ...the voice\'s stop is the reading\'s own stop, and every start of the voice (a reading, a call\'s reply, a verse\'s button raise isSpeaking) stops the card', '');
    }
    // S3: the four repairs that no row saw (VOICE6, A3): two here, two in guards/c1-dictation-owner-guard.cjs (M1-ended, M2-box)
    let p3;
    try { p3 = { broken: await simulatePlayer(html, { arrives: 500, play: 'error' }), plays: await simulatePlayer(html, { arrives: 500 }), refused: await simulatePlayer(html, { arrives: 500, play: 'refused' }) }; }
    catch (e) { fail('E13 VOICE7-S3 the player does not run: ' + e.message); return; }
    row(p3.broken.result === 'failed' && p3.broken.shown.some((x) => x.line === V.VOICE_NET_LINE) && p3.plays.result === undefined && !p3.plays.shown.length,
      'S3 VOICE7-S (R-broken, VOICE3-R) a sound that arrives and does not play shows its line and the reading stops there; a sound that plays shows none', JSON.stringify([p3.broken, p3.plays]));
    row(p3.plays.open === true && p3.refused.open === false,
      'S3 ...(V5-plays, VOICE5) a sentence that plays marks the sound open for the visit; one that the device refused does not', JSON.stringify([p3.plays.open, p3.refused.open]));
    // S4: the PIN's own door and the microphone button. With VOICE3_DICTATE on, the button records for every adult and no longer opens the PIN's sheet: the door is the only way to the PIN.
    row(!(V.VOICE3_DICTATE === true && V.VOICE3_PIN_DOOR !== true),
      'S4 VOICE7-S the PIN\'s own door (VOICE3_PIN_DOOR) is never shut while the microphone button dictates (VOICE3_DICTATE): shut alone, no way to the PIN is left', JSON.stringify([V.VOICE3_PIN_DOOR, V.VOICE3_DICTATE]));
    const shut = voice3(html, { VOICE3_PIN_DOOR: 'false' });
    row(shut.VOICE3_PIN_DOOR === false && shut.VOICE3_DICTATE === true, 'S4 ...and this row reads the two constants themselves: with the door shut in a copy it is red', JSON.stringify([shut.VOICE3_PIN_DOOR, shut.VOICE3_DICTATE]));
  }
  // ---- VOICE7-R: a reply being read aloud holds the page against a new store's reload, and lets it go at its end
  row([...g, ...h].every((p) => p.marked.length > 0 && p.marked.every(Boolean) && p.after === false),
    'R1 VOICE7-R a reply read aloud is marked for the reload rule at every sentence it plays, and the mark is down when the reading ends, fails or is stopped', JSON.stringify([...g, ...h].map((p) => [p.marked, p.after])));
  // ---- VOICE5: the tap that opens the sound. A phone's app refuses a sound with no gesture behind it, and a finger's `pointerdown` is no gesture yet.
  const u0 = html.indexOf('  const unlockAudioPlayback = () => {'), u1 = html.indexOf('  }, []);\n', u0);
  const tap = async (events, o = {}) => {
    const on = {}, seen = { primes: 0, pauses: 0 }, held = { current: o.held || null }, unlocked = { current: false }; let gesture = false;
    const el = { src: '', pause() { seen.pauses++; if (el.end) { const e = el.end; el.end = null; e(Object.assign(new Error('x'), { name: 'AbortError' })); } },
      play() { seen.primes++; if (!gesture) return Promise.reject(Object.assign(new Error('x'), { name: 'NotAllowedError' })); return o.slow ? new Promise((_, no) => { el.end = no; }) : Promise.resolve(); } };
    const win = { addEventListener: (n, f) => { on[n] = f; }, removeEventListener: () => {} };
    const URLx = { n: 0, createObjectURL: () => 'blob:prime' + (++URLx.n), revokeObjectURL: () => {} };
    new Function('window', 'URL', 'Blob', 'Uint8Array', 'Audio', 'audioUnlockedRef', 'audioRef', 'audioDoneRef', 'audioElRef', 'useEffect', html.slice(u0, u1) + '  }, []);')(win, URLx, function () {}, Uint8Array, function () { return el; }, unlocked, held, { current: null }, { current: el }, (f) => f());
    for (const e of events) { gesture = /^(pointerup|touchend|click|keydown)$/.test(e); if (on[e]) on[e]({ type: e }); if (e === 'click' && o.slow) el.pause(); if (o.speech) el.src = o.speech; await new Promise((r) => setTimeout(r, 0)); }
    return { ...seen, open: unlocked.current, src: el.src };
  };
  const finger = ['pointerdown', 'pointerup', 'touchend', 'click'];
  let t1, t2, t3, t4;
  try { t1 = await tap(finger); t2 = await tap(['pointerdown', 'click', ...finger], { slow: true }); t3 = await tap(finger, { held: {} }); t4 = await tap(['click'], { speech: 'blob:speech' }); } catch (e) { fail('E13 the sound unlock does not run: ' + e.message); return; }
  row(t1.open === true && t1.primes === 1, 'VOICE5 one tap of a finger opens the sound for the whole visit, and it is opened once', JSON.stringify(t1));
  row(t2.open === true && t2.primes === 1, 'VOICE5 ...also when the same tap opens a call, whose own pause ends the opening sound', JSON.stringify(t2));
  row(t3.primes === 0 && t3.src === '', 'VOICE5 a touch while a real sound holds the element does not take its place', JSON.stringify(t3));
  row(t4.pauses === 0 && t4.src === 'blob:speech', 'VOICE5 ...and the opening sound never pauses the sentence that came after it', JSON.stringify(t4));
  // ---- C3: a pause does not end his question
  const talk = (p) => (turn, dt) => (turn === 0 && ((dt >= 300 && dt < 1100) || (dt >= 1100 + p && dt < 1900 + p)) ? NORMAL_AMP : 0);
  const pauses = [], deaf = []; let far;
  try {
    for (const p of [800, 1000, 1300, 1600, 1800]) pauses.push([p, await simulateLevelGate(html, [], { level: talk(p), sttMs: 500 })]);
    far = await simulateLevelGate(html, [], { level: talk(2600), sttMs: 500 });
    for (const mime of ['audio/mp4', 'audio/webm']) deaf.push((await simulateLevelGate(html, [NORMAL_AMP], { mime, sttMs: 500, sttText: (n) => (n === 1 ? '' : 'words') })).log);
  } catch (e) { fail('E13 the capture path does not run: ' + e.message); return; }
  const cut = pauses.filter(([p, r]) => { const mine = r.log.stt.filter((x) => x.turn === 0), last = mine[mine.length - 1]; return r.log.answered.filter((x) => x.turn === 0).length !== 1 || r.log.answered[0].t < 1900 + p || !last || last.bytes < Math.floor((1900 + p) / 250) * 1000; });
  info('E13 pauses: ' + pauses.map(([p, r]) => p + ' ms -> answered at ' + (r.log.answered[0] || {}).t + ', written down ' + r.log.stt.filter((x) => x.turn === 0).length + 'x').join(' | '));
  row(!cut.length, 'C3 a pause of 0.8, 1.0, 1.3, 1.6 or 1.8 s in the middle of his question does not end it: one question, from the whole recording', 'cut at ' + cut.map(([p]) => p).join(', '));
  const sent0 = deaf.map((l) => l.stt.filter((x) => x.turn === 0).length);
  row(deaf[0].answered.length === 1 && deaf[0].answered[0].turn === 0 && sent0[0] === 2 && deaf[0].stt[1].bytes >= deaf[0].stt[0].bytes, 'C3 ...an mp4 heard as nothing before its end is sent again whole, and answered', JSON.stringify(deaf[0].stt));
  row(sent0[1] === 1 && !deaf[1].answered.some((x) => x.turn === 0), 'C3 ...any other recording heard as nothing is not sent twice', JSON.stringify(deaf[1].stt));
  row(far.log.answered.length && far.log.answered[0].t >= 1100 + 1800 && far.log.answered[0].t < 1100 + 2600, 'C3 ...and a silence of 1.9 s does', JSON.stringify(far.log.answered));
  // ---- C4: the microphone taken away
  let mid, gap;
  try {
    mid = await simulateLevelGate(html, [NORMAL_AMP, NORMAL_AMP], { trackEnds: { 0: 1000 } });
    gap = await simulateLevelGate(html, [NORMAL_AMP, NORMAL_AMP], { trackEnds: { 0: 4500 } });
  } catch (e) { fail('E13 the capture path does not run with a microphone taken away: ' + e.message); return; }
  const oneLive = (r) => r.log.streams.filter((x) => x.track.readyState === 'live').length === 1;
  row(mid.sttTurns[0] === 0 && mid.answered[0] === 0 && mid.log.stt[0].bytes >= 1500, 'C4 the track ends in the middle of his words: what was recorded is sent and answered', JSON.stringify([mid.sttTurns, mid.answered]));
  row(mid.log.gum === 2 && mid.answered.includes(1) && oneLive(mid) && !mid.log.shown.some((x) => x.m === 'mic error'), 'C4 ...and the next turn asks for a new microphone, with no line about a permission, and holds one', JSON.stringify([mid.log.gum, mid.answered, mid.log.shown]));
  row(gap.log.gum === 2 && gap.answered.join() === '0,1' && oneLive(gap) && !gap.log.shown.some((x) => x.m === 'mic error'), 'C4 a track that ends between two turns: a new microphone before the next one, and no line', JSON.stringify([gap.log.gum, gap.answered, gap.log.shown]));
  // ---- M7: the PIN's own door
  const holdSrc = extractDecl(html, 'function useEzHold(onHold) '), openSrc = (/\n\s*(const openPinDoor = \(\) => \{[^\n]*\};)/.exec(html) || [])[1];
  if (!holdSrc || !openSrc) { fail('E13 M7 a press of two seconds on the version line: not found in the client'); return; }
  const press = (act) => {
    let fired = 0, id = 0; const live = new Map();
    const p = new Function('useRef', 'useEffect', 'VOICE3_PIN_DOOR', 'PIN_DOOR_HOLD_MS', 'setTimeout', 'clearTimeout', holdSrc + '\nreturn useEzHold;')((v) => ({ current: v }), () => {}, true, V.PIN_DOOR_HOLD_MS,
      (fn, ms) => { live.set(++id, { fn, ms }); return id; }, (k) => live.delete(k))(() => { fired++; });
    p.onPointerDown({ clientX: 5, clientY: 5 }); if (act) act(p);
    const ms = [...live.values()].map((x) => x.ms); live.forEach((x) => x.fn());
    return { fired, ms: ms[0] };
  };
  const full = press(null), lifted = press((p) => p.onPointerUp()), slid = press((p) => p.onPointerMove({ clientX: 40, clientY: 5 }));
  row(full.fired === 1 && full.ms === 2000 && lifted.fired === 0 && slid.fired === 0, 'M7 a press of two seconds opens the door; a finger that lifts or slides before it does not', JSON.stringify([full, lifted, slid]));
  const opens = (child, token) => { let n = 0; new Function('VOICE3_PIN_DOOR', 'childVoiceBlocked', 'hasFounderToken', 'setPinDoorOpen', openSrc + '\nopenPinDoor();')(true, () => child, () => token, () => { n++; }); return n; };
  row(opens(false, false) === 1 && opens(true, false) === 0 && opens(true, true) === 0 && opens(false, true) === 0, 'M7 ...for an adult without a token alone: never for a child\'s profile', JSON.stringify([opens(false, false), opens(true, false), opens(true, true), opens(false, true)]));
  row(/<p className="ez110-mark" \{\.\.\.hold\}/.test(html) && /<p className="ez110-version" \{\.\.\.hold\}/.test(html) && /<Ez110Mark onHold=\{onPinDoor\} \/>/.test(html) && /<SettingsSheet [^\n]*onPinDoor=\{openPinDoor\}/.test(html) && /<EzikAboutSheet [^\n]*onPinDoor=\{openPinDoor\}/.test(html),
    'M7 ...on the version line of the settings and of the about page', 'a seat is missing');
}

// ===========================================================================
(async () => {
  // ITEM 32: the call screen is in app.jsx now, so this reads the shipped client, not the shell.
  let html = null;
  try { html = require('./tools/babel-block.cjs').readShippedClient(indexFile); }
  catch (e) { abort(e.message); }
  if (html === null) abort('cannot read ' + indexFile);
  info(indexFile + ' = ' + html.length + ' chars');

  console.log('  -- CHECK A: relays (executed) --');
  await checkRelays();
  console.log('  -- CHECK B: message maps (executed) --');
  checkMessages(html);
  checkMicMessages(html);
  console.log('  -- CHECK C: call-path structure --');
  checkStructure(html);
  console.log('  -- CHECK D: complete model routing (executed) --');
  await checkModelRouting();
  console.log('  -- CHECK E: the call speech pump (executed) --');
  checkSpeechPump(html);
  await checkPrefetch(html);
  await checkSpokenAttribution(html);
  await checkRearm(html);
  checkDictationRestart(html);
  await checkCaptureResume(html);
  await checkHandOver(html);
  await checkExternalPause(html);
  await checkDomainDot(html);
  await checkLevelGate(html);
  await checkHeardWords(html);
  await checkOpenCall(html);
  await checkVoice3(html);

  console.log('  SUMMARY   PASS=' + P + '   FAIL=' + F);
  if (F > 0) {
    console.log('  -- FAILURES (call mode regressed) --');
    FAILS.forEach((m) => console.log('    * ' + m));
    process.exit(1);
  }
  console.log('  OK: call mode reachable without SpeechRecognition, no unsupported field on the wire, no silent failure.');
  process.exit(0);
})().catch((e) => {
  console.error('ABORT: ' + (e && e.stack ? e.stack : e));
  process.exit(2);
});
