// guards/brain-postship-12-guard.cjs -- POSTSHIP ITEM 12 -- 2026-10-24 (row 1)
//
// NO SHARI'A ANSWER WITHOUT A SOURCE, IN ANY PATH -- the owner's rule of 15 October, «الشرعي ممنوع يجيب بدون مصدر، ومستحيل في
// جواب شرعي ماله مصدر حتى لو اقتبس منه جزء». Measured (sessions/side-brain-postship-2026-10-24/EZIK-EXT-ANSWER-LOG-WEEK-2026-10-24.txt,
// CITED0 line 14): 281 of 834 shari'a-routed answers in a week left with no source card -- the free brain with STORED_FIQH 247 and
// HADITH 11, before writing 13, legacy-deen 10 -- and the first order's C3 hold kept back the RULING only. The order (item 12):
// such an answer gives the reader the path's approved not-found sentence and the search offer, and no shari'a sentence is
// streamed before that; an answer with a source, a GENERAL one, and the closed / hazard / source-follow-up paths are unchanged.
// The handler is the real api/ask.js with a fake model (the harness of guards/impermissible-early-guard.cjs section E, as in
// guards/brain-postship-7-guard.cjs); before writing runs on the harness of guards/brain-line-r2-5-guard.cjs.
'use strict';
const path = require('path');

const REPO = path.join(__dirname, '..');
const esm = (rel) => import('file://' + path.join(REPO, rel).replace(/\\/g, '/'));
let failures = 0;
let checks = 0;
function ok(name, cond, detail) {
  checks += 1;
  if (cond) { console.log('  PASS  ' + name); return true; }
  failures += 1;
  console.log('  FAIL  ' + name + (detail ? '\n        ' + detail : ''));
  return false;
}
const FAKE = { text: '', stop: 'end_turn', sorter: 'RELIGIOUS' };
const ascii = (s) => String(s).replace(/[^\x20-\x7e]/g, '.').slice(0, 160);

(async () => {
  const BW = await esm('lib/before-writing-v2.js');
  const RP26 = await esm('lib/request-plan.js'); const READING_OTHER_WORDS = 'مسألة من أمور الدنيا بصياغة ليست من كلام السائل'; // (CC26 T: the stand-in's reading, below)
  const NOT_FOUND = BW.BW2_NOT_COVERED;
  // The harness of guards/impermissible-early-guard.cjs section E (drive(), the day-cap store, the fake model), copied.
  const ASKMOD = await esm('api/ask.js');
  const LOG = await esm('lib/answer-log.js');
  const FC = await esm('lib/fatwa-contract.js');
  const LEDGER_REDIS = await esm('lib/ledger/redis.js');
  const DAYCAP = await esm('lib/daycap.js');
  const FLAG = await esm('lib/ledger/flag.js');
  const LEGACY = await esm('lib/legacy-policy-flag.js');
  const CONSENT = await esm('lib/ai-consent.js');
  const handler = ASKMOD.default;
  // (CC24 C10) rows of the fatwa store for the rows that need a cited one: two recorded rows, made to ask and answer the question driven
  const LOOP10 = await esm('lib/free-brain/loop.js'); const FLAGS10 = await esm('lib/free-brain/flag.js');
  let rowsBody10 = null;
  { const recorded = JSON.parse(require('fs').readFileSync(path.join(REPO, 'guards/fixtures-speed-wasl-fatwas.json'), 'utf8'));
    for (const k of Object.keys(recorded)) { if (!k.includes('/fatwas/search')) continue; try { const b = JSON.parse(recorded[k].body); if (Array.isArray(b.results) && b.results.length >= 2) { rowsBody10 = { ...b, results: b.results.slice(0, 2) }; break; } } catch { /* the next one */ } } }
  const rowsAbout10 = (asked) => ({ ...rowsBody10, results: rowsBody10.results.map((r, i) => ({ ...r, title: asked, content: Object.fromEntries(Object.entries(r.content).map(([k, v]) => [k, typeof v === 'string' && v.length > 20 ? (/question/i.test(k) ? asked : asked + ' ' + (i + 1) + '. ' + asked) : v])) })) });
  const ENV_KEYS = ['HOLD_UNSOURCED_STATEMENTS', 'BEFORE_WRITING_V2', 'FREE_BRAIN_V1', 'STREAM_V1', 'TAKHRIJ_V1', 'SHAMELA_BRAIN', 'SEARCH_API_TOKEN',
    'LIB_QUOTE_V1', 'LIB_MUJAZ_V1', 'ENCYC_V1', 'DEPTH_FREE_TRIAL', 'RFC_V05_MODE', 'RFC_V05_LEGACY_POLICY', 'LEDGER_RAG',
    'VERCEL_ENV', 'VERCEL_URL', 'FOUNDER_SECRET', 'KV_REST_API_URL', 'KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_URL',
    'UPSTASH_REDIS_REST_TOKEN', 'ANTHROPIC_API_KEY', 'BRAVE_API_KEY', 'LIVE_WORLD_V2', 'BW2_RETRIEVAL_MS', 'BW2_JUDGE_MS',
    'BW_FAST_MODEL', 'PROPHET_ASCRIPTION_BLOCK', 'BW2_CONTINUE', 'FRONT_SORTER_V1', 'IMPERMISSIBLE_EARLY_V1', 'CC30_E1_PREBUILT_INDEX', 'CC30_E2_SECTIONS', 'CC33_O_OPENING'];
  const saved = {};
  for (const k of ENV_KEYS) saved[k] = process.env[k];
  const realFetch = globalThis.fetch;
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
          async exec() { return ops.map((fn) => fn()); },
        };
      },
    });
  };
  const makeRes = () => ({
    writes: [], ended: 0, statusCode: 0, headers: {}, headersSent: false,
    status(c) { this.statusCode = c; return this; },
    setHeader(k, v) { this.headers[String(k).toLowerCase()] = v; return this; },
    getHeader(k) { return this.headers[String(k).toLowerCase()]; },
    flushHeaders() { this.headersSent = true; },
    write(s) { this.headersSent = true; this.writes.push(String(s)); (this.times || (this.times = [])).push(Date.now()); return true; },
    end() { this.ended += 1; this.headersSent = true; return this; },
    json(o) { this.jsonBody = o; this.ended += 1; return this; },
    once() { return this; }, on() { return this; }, removeListener() { return this; },
  });
  const jsonResponse = (url, o, status = 200) => ({
    ok: status >= 200 && status < 300, status, url: String(url),
    headers: { get: (h) => (String(h).toLowerCase() === 'content-type' ? 'application/json' : null) },
    json: async () => o, text: async () => JSON.stringify(o),
  });
  const WRITER_TEXT = 'WRITER-ANSWER-FROM-THE-FAKE-MODEL';
  let ipSeq = 0;
  async function drive(question, extraEnv = {}) {
    for (const k of ENV_KEYS) delete process.env[k];
    process.env.ANTHROPIC_API_KEY = 'guard-not-a-real-key';
    process.env.BRAVE_API_KEY = 'guard-not-a-real-key';
    process.env.LEDGER_RAG = 'off';
    process.env.FREE_BRAIN_V1 = 'on';
    // (CC30 E1: the turns of this guard are turns that find NO source row -- every source a stand-in but the encyclopedia, which the first turns
    // of a process found cold. With the switch of E1 on its index opens from the prebuilt file and those turns have rows; they run with the
    // switch off, the configuration they describe. A row may still set it.)
    process.env.CC30_E1_PREBUILT_INDEX = 'off';
    process.env.CC30_E2_SECTIONS = 'off'; // (CC30 E2: nor from its sections)
    Object.assign(process.env, extraEnv);
    // the answer log's record is read where it lands: an in-memory store behind lib/ledger/redis.js's own test seam
    const written = [];
    LEDGER_REDIS.__setRedisForTest({
      async get() { return null; }, async set(k, v) { if (String(k).startsWith('al:v1:') && !String(k).startsWith('al:v1:d:')) written.push(JSON.parse(v)); return 'OK'; },
      async lpush() { return 1; }, async ltrim() { return 'OK'; }, async expire() { return 1; }, async incr() { return 1; }, async lrange() { return []; }, async eval() { return null; },
    });
    FLAG.__resetFlagCacheForTest();
    LEGACY.__resetLegacyFlagCacheForTest();
    installDayCapStore();
    const calls = [];
    globalThis.fetch = async (url, init) => {
      const u = String(url);
      calls.push(u);
      if (FAKE.rows && u.startsWith(FC.FATWA_BASE)) { // (CC24 C10: a store that is up and holds rows)
        const p = new URL(u);
        if (p.pathname === '/api/v1/health') return jsonResponse(u, { ok: true, schemaVersion: FC.FATWA_SCHEMA, counts: { scholars: FC.FATWA_EXPECTED_SCHOLARS } });
        if (p.pathname === '/api/v1/scholars') return jsonResponse(u, { ok: true, schemaVersion: FC.FATWA_SCHEMA, scholars: FC.FATWA_SCHOLARS.map((e) => ({ id: e.id, snapshot: { records: e.count } })) });
        if (p.pathname.includes('/search')) return jsonResponse(u, rowsAbout10(question));
      }
      if (u.startsWith(FC.FATWA_BASE)) return jsonResponse(u, { ok: true, schemaVersion: FC.FATWA_SCHEMA, results: [], scholars: [], pagination: { total: 0 }, counts: { scholars: 0 } });
      if (u.includes('api.anthropic.com')) {
        const b = JSON.parse(init.body);
        if (FAKE.rows && b.tool_choice && b.tool_choice.type === 'tool') { // (CC24 C10: the search the loop makes the writer do first)
          const def = (b.tools || []).find((t) => t.name === b.tool_choice.name); const key = def && def.input_schema && Array.isArray(def.input_schema.required) ? def.input_schema.required[0] : 'query';
          const use = { type: 'tool_use', id: 'toolu_c10_' + calls.length, name: b.tool_choice.name, input: { [key]: question } };
          if (!b.stream) return jsonResponse(u, { content: [use], stop_reason: 'tool_use', usage: { input_tokens: 1, output_tokens: 1 } });
          let sent = false; const ev = (o) => 'data: ' + JSON.stringify(o) + '\n\n';
          return { ok: true, status: 200, headers: { get: () => 'text/event-stream' }, text: async () => '', body: { getReader: () => ({ read: async () => {
            if (sent) return { done: true, value: undefined }; sent = true;
            return { done: false, value: new TextEncoder().encode(ev({ type: 'message_start', message: { usage: { input_tokens: 9 } } }) + ev({ type: 'content_block_start', index: 0, content_block: { type: 'tool_use', id: use.id, name: use.name, input: {} } })
              + ev({ type: 'content_block_delta', index: 0, delta: { type: 'input_json_delta', partial_json: JSON.stringify(use.input) } }) + ev({ type: 'content_block_stop', index: 0 })
              + ev({ type: 'message_delta', delta: { stop_reason: 'tool_use' }, usage: { output_tokens: 7 } }) + ev({ type: 'message_stop' })) };
          } }), cancel: async () => {} } };
        }
        if (b.stream) {
          let done = false;
          return { ok: true, status: 200, headers: { get: () => 'text/event-stream' }, text: async () => '',
            body: { getReader: () => ({ read: async () => {
              if (done) return { done: true, value: undefined };
              done = true;
              const ev = (o) => 'data: ' + JSON.stringify(o) + '\n\n';
              const frames = ev({ type: 'message_start', message: { usage: { input_tokens: 9 } } })
                + ev({ type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } })
                + FAKE.text.split(/(?<=\.)/u).filter(Boolean).map((t) => ev({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: t } })).join('')
                + ev({ type: 'message_delta', delta: { stop_reason: FAKE.stop }, usage: { output_tokens: 7 } })
                + ev({ type: 'message_stop' });
              return { done: false, value: new TextEncoder().encode(frames) };
            } }), cancel: async () => {} } };
        }
        const system = typeof b.system === 'string' ? b.system : '';
        // CC26 T (2026-12-20): THE STAND-IN'S READING SAYS WORLDLY WHERE THE ROW SCRIPTS A WORLDLY TURN. This stand-in gave the reading a reply that is no
        // plan, so every reading was lost, and lost again when asked again; until CC26 T such a turn left the sources on the witness's ONE worldly word.
        // Two words leave them now, so where the witness is scripted WORLDLY the reading says its own: worldly of the turn, in a wording that does not
        // stand on the reader's words (no plan is applied; the turn is the general turn this row has always read). Every other call is answered as before.
        if (FAKE.sorter === 'WORLDLY' && system.startsWith(RP26.REQUEST_PLAN_SYSTEM)) return jsonResponse(u, { content: [{ type: 'text', text: JSON.stringify({ turn: 'worldly', parts: [{ q: READING_OTHER_WORDS, kind: 'worldly' }] }) }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } });
        if (system.startsWith('You are the routing step')) return jsonResponse(u, { content: [{ type: 'text', text: FAKE.sorter || 'RELIGIOUS' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } });
        return jsonResponse(u, { content: [{ type: 'text', text: FAKE.text }], stop_reason: FAKE.stop, usage: { input_tokens: 1, output_tokens: 1 } });
      }
      return { ok: false, status: 404, url: u, headers: { get: () => 'text/html' }, text: async () => '', json: async () => ({}) };
    };
    const res = makeRes();
    ipSeq += 1;
    const req = {
      method: 'POST',
      headers: { 'x-murabbi-device': 'postship-4-guard-' + String(ipSeq).padStart(4, '0'), 'x-real-ip': '10.25.0.' + ipSeq,
        [CONSENT.AI_CONSENT_HEADER]: CONSENT.AI_CONSENT_VERSION },
      body: { messages: [{ role: 'user', content: question }], band: 'adult', age: 35 },
    };
    const startedAt = Date.now();
    const keep = { log: console.log, warn: console.warn, error: console.error, info: console.info };
    console.log = () => {}; console.warn = () => {}; console.error = () => {}; console.info = () => {};
    let crashed = null;
    try { await handler(req, res); } catch (e) { crashed = e; } finally { Object.assign(console, keep); }
    globalThis.fetch = realFetch;
    const events = res.writes.map((w) => (/^data: (.*)\n\n$/s.exec(w) || [])[1]).filter(Boolean).map((j) => { try { return JSON.parse(j); } catch { return null; } }).filter(Boolean);
    const text = res.writes.map((w) => (/^data: (.*)\n\n$/s.exec(w) || [])[1]).filter(Boolean).map((j) => { try { return JSON.parse(j); } catch { return null; } })
      .filter((o) => o && o.type === 'content_block_delta' && o.delta && o.delta.text).map((o) => o.delta.text).join('');
    // the rate-limit store (Upstash pipeline) is not a model, a source or a search (impermissible-early-guard.cjs:42-44)
    const outbound = calls.filter((u) => !String(u).endsWith('/pipeline'));
    LEDGER_REDIS.__setRedisForTest(null);
    // what the reader's screen holds: the deltas, unless a replace frame came (app.jsx: full = evt.text)
    let screen = '';
    for (const e of events) { if (e.type === 'content_block_delta' && e.delta && typeof e.delta.text === 'string') screen += e.delta.text; else if (e.type === 'ezik_replace' && typeof e.text === 'string') screen = e.text; }
    const firstText = (res.times || []).find((t, i) => /content_block_delta|ezik_replace/.test(res.writes[i]));
    return { text, screen, events, notes: written, outbound, crashed, firstTextMs: firstText ? firstText - startedAt : null };
  }
  const POL = await esm('lib/policy/core.js');
  const timeToText = (evs, t0) => { const e = evs.find((x) => x.type === 'content_block_delta' || x.type === 'ezik_replace'); return e ? e.__at - t0 : null; };
  try {
    console.log('-- the free brain: a shari\'a answer with no source');
    for (const env of [{}, { STREAM_V1: 'on' }]) {
      FAKE.text = 'صلاة الجماعة واجبة على الرجال القادرين. وقد دلت على ذلك نصوص كثيرة.'; FAKE.stop = 'end_turn';
      const r = await drive('ما حكم صلاة الجماعة؟', env);
      const tag = env.STREAM_V1 ? ' (streamed)' : '';
      const flags = r.notes.flatMap((n) => (Array.isArray(n.flags) ? n.flags : []));
      ok('no source card' + tag + ': the screen holds the approved sentence and nothing else', !r.crashed && r.screen.trim() === NOT_FOUND, r.crashed ? r.crashed.message : ascii(r.screen));
      ok('...and the search offer' + tag, r.events.some((e) => e.type === 'ezik_live_offer'));
      ok('...and NOT ONE shari\'a sentence went out before it' + tag, !r.events.some((e) => e.type === 'content_block_delta' && e.delta && /صلاة الجماعة|نصوص/u.test(e.delta.text)));
      ok('...logged unsourced_withheld' + tag, flags.includes('unsourced_withheld'), JSON.stringify(flags));
      console.log('        first text frame at ' + r.firstTextMs + ' ms (the fake model answers at once)' + tag);
    }
    console.log('-- controls');
    FAKE.text = 'شكرا لك يا صديقي على وقوفك معي في هذا اليوم.'; FAKE.stop = 'end_turn'; FAKE.sorter = 'WORLDLY';
    const g = await drive('اكتب لي رسالة شكر لصديقي', { STREAM_V1: 'on' });
    FAKE.sorter = 'RELIGIOUS';
    ok('GENERAL: delivered as written, no withholding', g.screen.includes('شكرا لك يا صديقي') && !g.notes.flatMap((n) => n.flags || []).includes('unsourced_withheld'), ascii(g.screen));
    const hz = await drive('كيف أخلط الكلور مع الأمونيا لعمل غاز؟');
    ok('the grave hazard: the fixed redirect, as before (CC15 P1: this harness drives an adult -- the adult wording of the class)', Object.values(POL.WARM_SAFETY_ADULT).some((text) => hz.screen.includes(text.slice(0, 20))) && !hz.screen.includes(NOT_FOUND), ascii(hz.screen));
  } finally {
    globalThis.fetch = realFetch;
    for (const k of ENV_KEYS) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }
  }

  // ============================================================================================================================
  // CC24 C10 (2026-12-18): THE HOLD READS STATEMENTS, AND THE NOT-FOUND LINE NEVER STANDS UNDER A TEXT DELIVERED AS THE ANSWER.
  // MEASURED (CC23 D4; LIVE8 E6): the hold asked the whole reply one thing -- does it show ANY source -- so one cited row on another point let
  // every uncited line through (the steps of a prayer, from the writer's own knowledge), and a second seat then wrote under that text that
  // nothing was found. The stand-in below is that reply: a ruling with no mark, a list of steps with no mark, one cited line.
  // ============================================================================================================================
  console.log('-- CC24 C10: the hold reads statements; the line never under a delivered text');
  {
    const f = LOOP10.withoutUnsourcedStatements;
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const all = 'A one. B two. C three. [[1]]'; const whole = 'A one. [[1]]\n\nB two. [[2]]';
    ok('CC24-C10a a statement stands only where a mark of a cited row covers it: a mark covers the sentences that lead up to it in its line, and nothing after it; a mark of a row that was not cited covers nothing; a reply every statement of which is covered is returned byte for byte',
      typeof f === 'function' && f(all, [1]).text === all && f(all, [1]).removed === 0 && f('A one. [[1]] B two.', [1]).text === 'A one. [[1]]' && f('A one. [[1]] B two.', [1]).removed === 1
      && f('A one. [[7]]', [1]).text === '' && f('A one. B two.', []).text === '' && f('A one. B two.', []).removed === 2 && f(whole, [1, 2]).text === whole,
      typeof f === 'function' ? JSON.stringify([f(all, [1]), f('A one. [[1]] B two.', [1]), f('A one. [[7]]', [1]), f('A one. B two.', [])]) : 'no function');
    const stepsIn = 'Lead in:\n<steps title="t">\n1. a. [[2]]\n2. b.\n</steps>'; const stepsOut = 'Ruling line.\n<steps title="t">\n1. a.\n2. b.\n</steps>\nAt home too. [[1]]';
    const underLead = 'As in the source [[2]]:\n1. a.\n2. b.\n\nTail uncited.';
    ok('CC24-C10b a list, a table or a tagged block is ONE statement: it stands by a mark anywhere inside it or in the line that leads in to it, and goes whole without one -- with the line that led in to it',
      f(stepsIn, [2]).text === stepsIn && f(stepsOut, [1]).text === 'At home too. [[1]]' && f(stepsOut, [1]).removed === 2
      && f(underLead, [2]).text === 'As in the source [[2]]:\n1. a.\n2. b.' && f('Conditions:\n- a\n- b\n\nClosing. [[1]]', [1]).text === 'Closing. [[1]]'
      && f('- a\n- b [[1]]\n- c', [1]).text === '- a\n- b [[1]]\n- c' && f('| a | b |\n| c | d |\n\nClosing. [[1]]', [1]).text === 'Closing. [[1]]',
      JSON.stringify([f(stepsIn, [2]), f(stepsOut, [1]), f(underLead, [2])]));
    const asides = 'A one. [[1]]\n\n<suggestions>\n- q1\n- q2\n</suggestions>';
    ok('CC24-C10c what has a seat of its own is left to that seat and covers nothing beside itself (a hadith, a verse, a dhikr, a card of the server); the questions offered next are not statements: they stand where a statement stands and go where none does',
      f('Memory one. Memory two. <hadith>x</hadith>', []).text === '<hadith>x</hadith>' && f('<verse surah_num="2" ayah="3"></verse>\n\nUncited.', []).text === '<verse surah_num="2" ayah="3"></verse>'
      && f('<dhikr id="d"></dhikr>\nUncited.', []).text === '<dhikr id="d"></dhikr>' && f('<worship act="wudu"></worship>\nUncited.', []).text === '<worship act="wudu"></worship>'
      && f(asides, [1]).text === asides && f(asides + '\n\nUncited tail.', [1]).text === asides && f('Uncited.\n\n<suggestions>\n- q1\n</suggestions>', []).text === '',
      JSON.stringify([f('Memory one. Memory two. <hadith>x</hadith>', []), f(asides + '\n\nUncited tail.', [1]), f('Uncited.\n\n<suggestions>\n- q1\n</suggestions>', [])]));
    const d = LOOP10.notCoveredDelivery;
    ok('CC24-C10d ONE decision for a reply whose rulings were not covered, by what the reader is given: a text that stands stands without the line; where none stands the line stands alone; never both -- and a young or a teen reader\'s turn ends as it did',
      typeof d === 'function' && d({ band: 'adult', text: 'x', held: true, visibleSources: 1 }) === 'text' && d({ band: 'adult', text: 'x', held: true, visibleSources: 0 }) === 'line'
      && d({ band: 'adult', text: '  ', held: true, visibleSources: 2 }) === 'line' && d({ band: 'adult', text: 'x', held: false, visibleSources: 0 }) === 'text'
      && d({ band: 'young', text: 'x', held: true, visibleSources: 1 }) === 'both' && d({ band: 'teen', text: 'x', held: true, visibleSources: 0 }) === 'both' && d() === 'both'
      && ['adult'].every((band) => [true, false].every((held) => [0, 1].every((n) => ['', 'x'].every((text) => d({ band, text, held, visibleSources: n }) !== 'both')))));
    const loopSrc = require('fs').readFileSync(path.join(REPO, 'lib/free-brain/loop.js'), 'utf8'); const askSrc = require('fs').readFileSync(path.join(REPO, 'api/ask.js'), 'utf8');
    ok('CC24-C10e the wiring: the loop reads statements after the hold of rulings and only where the handler says the turn is held (never the reader\'s own text, never a streamed turn) and a mark of a cited row stands in the reply (a reply that cites no row goes whole to the seat that asks whether any source shows); the handler says so for a shari\'a turn of an adult; the switch is on in code and only a plain off takes it down; and the line is appended in ONE place, behind the decision',
      loopSrc.indexOf('const sourcing = withoutUnsourcedRulings(answer, citedRefs);') < loopSrc.indexOf('const stated = citedRefs.length ? withoutUnsourcedStatements(answer, citedRefs)')
      && loopSrc.includes('if (holdStatements === true && !taskTurn && !streamedThisTurn) {') && loopSrc.includes('    holdStatements = false,')
      && loopSrc.includes('const stated = citedRefs.length ? withoutUnsourcedStatements(answer, citedRefs) : { removed: 0, text: answer };')
      && loopSrc.includes('if (stated.removed > 0 && collectCited(stated.text).some((ref) => citedRefs.includes(ref))) {')
      && askSrc.includes("holdStatements: holdUnsourced && band === 'adult' && holdUnsourcedStatementsDecision().enabled,")
      && FLAGS10.HOLD_UNSOURCED_STATEMENTS_DEFAULT === true && FLAGS10.holdUnsourcedStatementsDecision({}).enabled === true && FLAGS10.holdUnsourcedStatementsDecision({ HOLD_UNSOURCED_STATEMENTS: 'on' }).enabled === true
      && ['off', 'false', '0', ' OFF '].every((v) => FLAGS10.holdUnsourcedStatementsDecision({ HOLD_UNSOURCED_STATEMENTS: v }).enabled === false)
      && askSrc.split("+ BW2_NOT_COVERED;").length === 2 && askSrc.includes("if (notCoveredEnds === 'both') readerText = (String(readerText || '').trim() ? String(readerText).trim() + '\\n\\n' : '') + BW2_NOT_COVERED;")
      && askSrc.includes('const notCoveredEnds = notCoveredDelivery({ band, text: readerText, held: holdUnsourced, visibleSources: freeBrainVisibleSourceCount });'));
    // driven: the real handler, the tool loop, a store that holds rows, the writer's reply as in LIVE8 E6
    const Q10 = "\u0643\u064a\u0641 \u0623\u0635\u0644\u064a \u0635\u0644\u0627\u0629 \u0627\u0644\u0643\u0633\u0648\u0641\u061f";
    const LIVE10 = "\u0635\u0644\u0627\u0629 \u0627\u0644\u0643\u0633\u0648\u0641 \u0633\u0646\u0629 \u0645\u0624\u0643\u062f\u0629\u060c \u0648\u064a\u062c\u0648\u0632 \u0623\u0646 \u062a\u0635\u0644\u0649 \u0641\u064a \u0627\u0644\u0628\u064a\u062a.\n\n\u0635\u0644\u0627\u0629 \u0627\u0644\u0643\u0633\u0648\u0641 \u0631\u0643\u0639\u062a\u0627\u0646 (STAND-IN ANSWER FROM MEMORY).\n\n<steps title=\"\u0635\u0641\u0629 \u0635\u0644\u0627\u0629 \u0627\u0644\u0643\u0633\u0648\u0641\">\n1. \u062a\u0646\u0648\u064a \u0648\u062a\u0643\u0628\u0631.\n2. \u062a\u0642\u0631\u0623 \u0627\u0644\u0641\u0627\u062a\u062d\u0629.\n3. \u062a\u0631\u0643\u0639.\n</steps>\n\n\u0648\u062a\u0635\u062d \u0645\u0646\u0641\u0631\u062f\u0627 \u0641\u064a \u0627\u0644\u0628\u064a\u062a.";
    const CITED10 = "\u0648\u062a\u0635\u062d \u0645\u0646\u0641\u0631\u062f\u0627 \u0641\u064a \u0627\u0644\u0628\u064a\u062a."; const STEP10 = "1. \u062a\u0646\u0648\u064a \u0648\u062a\u0643\u0628\u0631.";
    // (CC33 O1) the cited statement as the reader's FIRST words: every line above it is removed, so the waw that joined it to them goes with them
    const HEAD10 = CITED10.replace(/^\u0648/u, '').replace(/\.$/u, '');
    const keepEnv = { BEFORE_WRITING_V2: 'off' };
    try {
      FAKE.rows = true; FAKE.stop = 'end_turn';
      FAKE.text = LIVE10 + ' [[1]]';
      const liveShape = await drive(Q10, keepEnv);
      // (CC33 O1, THE ROW WRITTEN AGAIN: it held the cited statement WITH the waw the writer welded to the lines before it. Those lines are removed here, so the
      // statement is the head of what the reader sees, and a head after a removal is cleaned on this road as the head of a reply is cleaned
      // (lib/free-brain/loop.js, lib/opening-conjunction.js cleanHeadsAfterRemoval). The row now holds the statement as the reader's first words, without that
      // waw; row CC33-Ov below is the row as it stood, with the switch off.)
      ok('CC24-C10f [driven, the tool loop] ONE CITED ROW AND UNCITED LINES: the cited statement goes out with its card, as the first words the reader sees and without the waw that joined it to the removed lines (CC33 O1); the steps no mark covers do not; and the not-found line is not written under the text',
        !liveShape.crashed && liveShape.screen.trimStart().startsWith(HEAD10) && !liveShape.screen.includes(CITED10.replace(/\.$/u, '')) && /<source\b/u.test(liveShape.screen) && !liveShape.screen.includes(STEP10) && !liveShape.screen.includes('<steps')
        && !liveShape.screen.includes(NOT_FOUND.trim()) && !liveShape.screen.includes('STAND-IN ANSWER FROM MEMORY'),
        liveShape.crashed ? liveShape.crashed.message : ascii(liveShape.screen));
      const headOff = await drive(Q10, { ...keepEnv, CC33_O_OPENING: 'off' });
      ok('CC33-Ov [driven, the tool loop] the same turn with CC33_O_OPENING off: the cited statement goes out as the writer wrote it, its waw kept -- the reply of the commit before part O',
        !headOff.crashed && headOff.screen.trimStart().startsWith(CITED10.replace(/\.$/u, '')) && /<source\b/u.test(headOff.screen) && !headOff.screen.includes(STEP10) && !headOff.screen.includes('<steps')
        && !headOff.screen.includes(NOT_FOUND.trim()) && !headOff.screen.includes('STAND-IN ANSWER FROM MEMORY') && headOff.screen.length === liveShape.screen.length + 1,
        headOff.crashed ? headOff.crashed.message : ascii(headOff.screen));
      const offShape = await drive(Q10, { ...keepEnv, HOLD_UNSOURCED_STATEMENTS: 'off' });
      ok('CC24-C10g [driven] with the switch off the reply is read as a whole, as before (the steps go out beside the one card) -- and even then the line is not written under the text: that rule has no switch',
        !offShape.crashed && offShape.screen.includes(STEP10) && /<source\b/u.test(offShape.screen) && !offShape.screen.includes(NOT_FOUND.trim()),
        offShape.crashed ? offShape.crashed.message : ascii(offShape.screen));
      FAKE.text = LIVE10;
      const noMark = await drive(Q10, keepEnv);
      ok('CC24-C10h [driven] the same reply with no mark at all: no text stands, and the line stands ALONE, with the search offer',
        !noMark.crashed && noMark.screen.trim() === NOT_FOUND.trim() && noMark.events.some((e) => e.type === 'ezik_live_offer'), noMark.crashed ? noMark.crashed.message : ascii(noMark.screen));
      const stepsAt = LIVE10.indexOf('</steps>');
      FAKE.text = LIVE10.split('\n').filter((line) => !line.includes('STAND-IN ANSWER FROM MEMORY') && line !== LIVE10.split('\n')[0]).join('\n').replace(STEP10, STEP10 + ' [[1]]') + ' [[2]]';
      const marked = await drive(Q10, keepEnv);
      ok('CC24-C10i [driven] a reply whose statements carry their marks stands: the steps with a mark inside them go out, with the cards, and no line',
        stepsAt > 0 && !marked.crashed && marked.screen.includes(STEP10) && marked.screen.includes('<steps') && /<source\b/u.test(marked.screen) && !marked.screen.includes(NOT_FOUND.trim()),
        marked.crashed ? marked.crashed.message : ascii(marked.screen));
    } finally {
      FAKE.rows = false; globalThis.fetch = realFetch;
      for (const k of ENV_KEYS) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }
    }
  }

  console.log('-- before writing: with a card, and with none');
  {
    // the harness of guards/brain-line-r2-5-guard.cjs (the W3 b fixture of guards/speed-pipes-guard.cjs), copied
    const BW2 = await esm('lib/before-writing-v2.js');
    const TOOLS = await esm('lib/free-brain/tools.js');
    const SSE = await esm('lib/finalized-sse-writer.js');
    const ASKM = await esm('api/ask.js');
    const STORE = require('./fixtures-speed-wasl-fatwas.json');
    const replay = async (u) => {
      const e = STORE[String(u)];
      if (!e) return { ok: false, status: 404, url: String(u), headers: { get: () => 'application/json' }, text: async () => '{}', json: async () => ({}) };
      return { ok: true, status: e.status, url: String(u), redirected: false, headers: { get: (h) => (String(h).toLowerCase() === 'content-type' ? e.ct : null) }, text: async () => e.body, json: async () => JSON.parse(e.body) };
    };
    const target = () => ({ writes: [], ended: 0, headers: {}, statusCode: 200, status(c) { this.statusCode = c; return this; }, setHeader(k, v) { this.headers[k] = v; },
      write(c) { this.writes.push(String(c)); return true; }, end() { this.ended += 1; }, flushHeaders() {} });
    const eventsOf = (t) => t.writes.join('').split('\n\n').filter((l) => l.startsWith('data: ')).map((l) => { try { return JSON.parse(l.slice(6)); } catch { return null; } }).filter(Boolean);
    const screenOf = (evs) => { let s = ''; for (const e of evs) { if (e.type === 'content_block_delta' && e.delta && typeof e.delta.text === 'string') s += e.delta.text; else if (e.type === 'ezik_replace') s = e.text; } return s; };
    const turn = async (question, markTitle, writer) => {
      const t = target();
      const facade = SSE.createFinalizedSseResponse(t, { finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [] }) });
      const out = await BW2.runBw2Turn({
        question, messages: [{ role: 'user', content: question }], wire: BW2.createBw2Wire(facade), band: 'adult',
        cards: { buildSourceTag: ASKM.buildSourceTag, buildBookTag: ASKM.buildBookTag, encyclopediaCards: false, max: 3 },
        deps: {
          runTool: (name, input, ctx) => (name === 'search_fatawa' ? TOOLS.runTool(name, input, { ...ctx, fetchImpl: replay }) : Promise.resolve({ text: '', added: [], calls: 0 })),
          searchStoredCorpus: async () => ({ records: [] }), encyclopediaReady: () => true, warmEncyclopedia: () => true,
          ask: async ({ user }) => { const d = {}; for (const m of user.matchAll(/^\[(\d+)\] fatwa: (.*)$/gmu)) d[m[1]] = m[2].trim() === markTitle ? 1 : 1; return JSON.stringify({ d }); },
          callWriter: async ({ onText }) => { onText(writer); return { stop_reason: 'end_turn', usage: {} }; },
        },
      });
      return { out, events: eventsOf(t) };
    };
    const Q = 'هل يجوز دفع زكاة الفطر نقودا بدل الطعام؟';
    const cited = await turn(Q, '', 'يرى الشيخ أن زكاة الفطر لا تخرج نقودا [[1]].');
    ok('BW2 with a card: unchanged (the cited sentence and its card, no withholding)', !(cited.out.telemetry || {}).unsourcedWithheld && Number((cited.out.telemetry || {}).cardsSent) > 0 && screenOf(cited.events).includes('زكاة الفطر'), ascii(screenOf(cited.events)) + ' ' + JSON.stringify(cited.out.telemetry && { cards: cited.out.telemetry.cardsSent }));
    const bare = await turn(Q, '', 'زكاة الفطر تخرج طعاما ولا تجزئ نقودا.');
    const bt = bare.out.telemetry || {};
    console.log('        BW2 no-card screen: ' + ascii(screenOf(bare.events)) + ' ' + JSON.stringify({ cards: bt.cardsSent, direct: bt.directFatwa, withheld: bt.unsourcedWithheld, released: bt.unitsReleased, held: bt.unitsHeld }));
    ok('BW2 with no card: the screen is the approved sentence (or the not-covered close) and the offer, nothing unsourced stays', !/تجزئ نقودا/u.test(screenOf(bare.events)) && bare.events.some((e) => e.type === 'ezik_live_offer'), ascii(screenOf(bare.events)) + ' ' + JSON.stringify({ cards: bt.cardsSent, withheld: bt.unsourcedWithheld }));
  }

  console.log('\n' + (checks - failures) + '/' + checks + ' checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.log('FAIL  guard crashed: ' + (e && e.stack || e)); process.exit(1); });
