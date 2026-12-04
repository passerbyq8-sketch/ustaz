// guards/helpers/braind-b1-turn.cjs -- ORDER BRAIN-D B1: one whole turn of the new answer path, offline, for the batch's guard.
// The rows the judge would keep and the writer's words are handed in; gather, judge, writer and takhrij are stand-ins that
// answer at once; the release and assembly code is the tree's own (lib/before-writing-v2.js runBw2Turn). Nothing leaves the
// machine: fetch is replaced for the length of the turn and counted.
'use strict';
const path = require('path');
const REPO = path.resolve(__dirname, '..', '..');
const esm = (rel) => import('file://' + path.join(REPO, rel).replace(/\\/g, '/'));

/**
 * @param {object} turn { question, rows: [{kind,title,url,text,...}], writer: string | string[], env, mode, band, plan, takhrij: (text)=>pass,
 *                        lead, direct: number (index of the row the judge marks as the direct fatwa), handOver: boolean, diagnose: boolean,
 *                        libOn: boolean (ORDER BRAIN-D B2, rule P2A: the library is on for the turn; deps.runTool answers its calls) }
 * @returns {Promise<{text, units, held, rows, continued, telemetry, offer, net, writerCalls, writerBodies}>}
 */
async function driveTurn(turn) {
  const BW = await esm('lib/before-writing-v2.js');
  const DIAG = await esm('lib/bw2-diagnostic.js');
  const ASK = await esm('api/ask.js');
  const net = { fetch: 0 };
  const realFetch = globalThis.fetch;
  const realEnv = process.env.VERCEL_ENV;
  globalThis.fetch = async () => { net.fetch += 1; throw new Error('braind-b1 guard: network blocked'); };
  if (turn.diagnose !== false) process.env.VERCEL_ENV = 'preview';
  try {
    const question = String(turn.question || '');
    // a book atom and an encyclopedia record carry no page address, as in production (they are attribution, not a link)
    const rows = (turn.rows || []).map((row, i) => (row.kind === 'lib_book' || row.kind === 'encyclopedia' ? { url: '', ...row } : { url: 'https://offline.invalid/row/' + (i + 1), ...row }));
    const results = { fatwa: [], encyclopedia: [], library: [], lessons: [] };
    const bucket = (row) => (row.kind === 'fatwa' ? 'fatwa' : row.kind === 'encyclopedia' ? 'encyclopedia' : row.kind === 'lib_book' ? 'library' : 'lessons');
    const natural = rows.every((row, i) => i === 0 || ['fatwa', 'encyclopedia', 'library', 'lessons'].indexOf(bucket(rows[i - 1])) <= ['fatwa', 'encyclopedia', 'library', 'lessons'].indexOf(bucket(row)));
    if (natural) for (const row of rows) results[bucket(row)].push(row); else results.fatwa = rows;
    const qparts = BW.questionParts(question);
    const gathered = {
      report: Object.fromEntries(BW.BW2_SOURCES.map((name) => [name, { ms: 0, hits: results[name].length, timedOut: false }])),
      results, libraryQuery: '', encyclopediaCold: false, chapter: null, fatwaVerifyMs: 0, fatwaSearchMs: 0, fatwaMembers: 0, fatwaLate: 0,
      asked: { fatwa: true, library: true, lessons: true }, parts: qparts.map((p) => ({ ...p, rows: [] })),
    };
    const runtime = turn.runtime || 'STORED_FIQH';
    const pregather = { question, runtime, gathered: Promise.resolve(gathered), preTakhrij: null, events: [], startedAt: Date.now(), key: BW.bw2GatherKey(question),
      takhrijKey: 'guard', cancel() {}, cancelGather() {}, cancelTakhrij() {} };
    const pieces = Array.isArray(turn.writer) ? turn.writer : [String(turn.writer || '')];
    const writerBodies = [];
    let writerCalls = 0;
    const deps = {
      now: Date.now,
      runTool: async () => ({ text: '', added: [], calls: 1 }),
      searchStoredCorpus: async () => ({ records: [] }), warmEncyclopedia: async () => true, encyclopediaReady: () => true, encyclopediaRow: (x) => x,
      scholarBooksOf: async () => null,
      fetchImpl: async () => { net.fetch += 1; throw new Error('braind-b1 guard: network blocked'); },
      ask: async (call) => {
        if (typeof turn.ask === 'function') { const own = await turn.ask(call); if (own !== undefined) return own; }
        const n = (String((call && call.user) || '').match(/^\[\d+\] /gmu) || []).length;
        const d = {}; for (let i = 1; i <= n; i += 1) d[String(i)] = 1;
        if (Number.isInteger(turn.direct)) d[String(turn.direct + 1)] = 2;
        return JSON.stringify({ d });
      },
      callWriter: async (call) => {
        writerCalls += 1;
        writerBodies.push(call && call.body ? call.body : null);
        if (writerCalls === 1) for (const piece of pieces) { call.onText(piece); await new Promise((r) => setImmediate(r)); }
        else if (typeof turn.rewrite === 'function') { const again = await turn.rewrite(call, writerCalls); if (again) call.onText(String(again)); }
        return { usage: { input_tokens: 0, output_tokens: 0 }, stop_reason: 'end_turn', content: [] };
      },
      applyTakhrij: async (text) => (typeof turn.takhrij === 'function' ? turn.takhrij(text) : { text, entries: [], problems: [], reason: 'guard_no_takhrij' }),
      runnerLookup: () => async () => [],
      gradingHeadForQuestion: async () => (turn.lead ? { head: turn.lead, callFailures: [] } : null),
      ...(turn.deps || {}),
    };
    let sent = ''; let opened = false; let offer = false;
    const wire = { status() { return true; }, delta(piece) { const v = String(piece == null ? '' : piece); if (!v) return true; opened = true; sent += v; return true; },
      liveOffer() { offer = true; return true; }, replace(text) { sent = String(text); return true; }, finish() {},
      get sent() { return sent; }, get opened() { return opened; }, get dead() { return false; } };
    const diagnostic = turn.diagnose !== false ? DIAG.createBw2Diagnostic({ headers: { 'x-ezik-diag': '1' } }, { question }) : null;
    const env = { BW2_RETRIEVAL_MS: '45000', BW2_JUDGE_MS: '45000', BW2_ENCYC_COLD_MS: '45000', ...(turn.env || {}) };
    const out = await BW.runBw2Turn({
      question, messages: turn.messages || [{ role: 'user', content: question }], mode: turn.mode || 'brief', band: turn.band || 'adult', system: 'SYSTEM', model: 'guard-writer', maxTokens: 4096,
      providerUrl: 'https://provider.invalid/v1/messages', headers: {}, libFlagValue: turn.libOn === true ? 'on' : '', libToken: turn.libOn === true ? 'guard-token' : '', lessonsToken: '',
      takhrijWired: typeof turn.takhrij === 'function',
      cards: { buildSourceTag: ASK.buildSourceTag, buildBookTag: ASK.buildBookTag, encyclopediaCards: turn.encyclopediaCards === true, max: 3 },
      wire, requestStartedAt: Date.now(), env, deps, runtime, continueWhenNotCovered: turn.handOver === true, diagnostic, reading: turn.reading || null, pregather,
    });
    const capture = diagnostic ? diagnostic.capture : { units: [], pinned: { value: null } };
    const units = capture.units || [];
    return { text: sent, units, held: units.filter((u) => u.status === 'held'), released: units.filter((u) => u.status === 'released'),
      rows: capture.pinned && capture.pinned.value ? capture.pinned.value.releaserRows : [],
      continued: !!(out && out.continued === true), telemetry: out ? out.telemetry : null, offer, net, writerCalls, writerBodies };
  } finally {
    globalThis.fetch = realFetch;
    if (realEnv === undefined) delete process.env.VERCEL_ENV; else process.env.VERCEL_ENV = realEnv;
  }
}
module.exports = { driveTurn, esm, REPO };
