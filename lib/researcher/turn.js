import { callProviderStream, outputBudget, thinkingPolicy, turnDeadlineMs } from '../free-brain/loop.js';
import { b1CaseMark, B1_REFERRAL_KINDS, B1_REFERRAL_MARK, B1_REFERRAL_FALLBACK, b1ReferralUnit } from '../braind-b1.js';
import { askedHadithOf, referralReading } from '../bw2-units.js';
import { requestedIdentityRespected, identityView } from '../output-reviewer.js';
import { withPatientReferral, withSuicideComfort } from '../policy/core.js';
import { removedPersonAttribution, removedPersonWriterInstruction, sentenceNamesRemovedPerson, appendRemovedPersonAnswerNote } from '../removed-sources.js';
import { takhrijDisclosureOnce } from '../policy/takhrij-disclosure.js';
import { ruleE6On } from '../bw2-narration-context.js'; // ORDER CURE R6 (CC6), cure E6
import { providerFailureOf, providerRetryAfterMs } from '../provider-call.js'; // ORDER CURE R6 (CC6), cure E6
import { createResearchTools, RESEARCH_TOOLS } from './tools.js';
import { answerCoversQuestion, checkParagraph, checkSectionHeading, connectCheckedParagraphs, downgradeParagraph, flushSectionSources, headingRank, isPureDisputeFraming, renderParagraph, unprovedNarrationMatns } from './paragraphs.js';
import { e7NumberingAt } from './paragraphs.js'; // ORDER CURE R6 (CC6), cure E7
import { citesOpenedGradingPassage, ruleLV4On } from './paragraphs.js';
import { e8OpensWithConnective, e8WithoutRepeats, e8EndsAsLeadIn, e8WithoutLeadIn } from './paragraphs.js'; // ORDER CURE R6 (CC6), cure E8
import { e9NotesCause, e9CauseNotStatedNeeded } from './paragraphs.js'; // ORDER CURE R6 (CC6), cure E9
import { e10QueriesNameBody } from './paragraphs.js'; // ORDER CURE R6 (CC6), cure E10
import { E10_RESEARCH_FOLLOWUP } from './instructions.js'; // ORDER CURE R6 (CC6), cure E10
import { E9_RESEARCH_FOLLOWUP, E9_CAUSE_NOT_STATED } from './instructions.js'; // ORDER CURE R6 (CC6), cure E9
import { ruleE7On } from '../bw2-narration-context.js'; // ORDER CURE R6 (CC6), cure E7
import { ruleE8On } from '../bw2-narration-context.js'; // ORDER CURE R6 (CC6), cure E8
import { ruleF3On } from '../bw2-narration-context.js'; // ORDER CC7, cure F3
import { F3_REASONS } from './paragraphs.js'; // ORDER CC7, cure F3
import { ruleE9On } from '../bw2-narration-context.js'; // ORDER CURE R6 (CC6), cure E9
import { ruleE10On } from '../bw2-narration-context.js'; // ORDER CURE R6 (CC6), cure E10
import { ruleE11On } from '../bw2-narration-context.js'; // ORDER CURE R6 (CC6), cure E11
import { e11NotesWithin } from './paragraphs.js'; // ORDER CURE R6 (CC6), cure E11
import { anchorParagraph, keepPassingPart, ruleH1On, ruleH2On, ruleH4On, ruleH5On, CC8_H5_BUDGET, versesToOpen } from './paragraphs.js'; // ORDER CC8, rules H1, H2, H4, H5
import { E9_RESEARCH_FOLLOWUP_E11, E11_NOTES_STOP_CHARS } from './instructions.js'; // ORDER CURE R6 (CC6), cure E11
import { researcherInstructions, researchRequest, writeRequest, repairRequest, seamJoinRequest, J2_RESEARCH_FOLLOWUP, K2_RESEARCH_FOLLOWUP, researcherLiveOn, researcherChecksOn, researcherWireOn, researcherNarrationOn, researcherG1On, researcherG2On, researcherG3On, researcherG4On, researcherJ1On, researcherJ2On, researcherJ3On, researcherJ5On, researcherK1On, researcherK2On, researcherK3On } from './instructions.js';
export { carriedWriterRules, researcherLiveOn, researcherChecksOn, researcherWireOn, researcherNarrationOn, researcherG1On, researcherG2On, researcherG3On, researcherG4On, researcherJ1On, researcherJ2On, researcherJ3On, researcherJ5On, researcherK1On, researcherK2On, researcherK3On } from './instructions.js';

const BOUNDS_LEGACY = Object.freeze({
  deep: { steps: 4, pages: 12, ms: 90000, liveMs: 120000, checksMs: 155000 },
  scholar: { steps: 7, pages: 20, ms: 145000, liveMs: 175000, checksMs: 175000 },
});
const BOUNDS_G4 = Object.freeze({
  deep: { steps: 4, pages: 10, ms: 90000, liveMs: 120000, checksMs: 155000 },
  scholar: { steps: 6, pages: 14, ms: 145000, liveMs: 175000, checksMs: 175000 },
});
const toolNames = new Set(RESEARCH_TOOLS.map(tool => tool.name));
const textOf = response => (response?.content || []).filter(block => block.type === 'text').map(block => block.text).join('').trim();
class ResearchFailure extends Error {}
function fail(reason) { throw new ResearchFailure(reason); }

function userTurn(history, instruction) {
  const messages = [...history];
  const last = messages[messages.length - 1];
  if (last?.role === 'user') {
    const content = Array.isArray(last.content) ? last.content : [{ type: 'text', text: String(last.content || '') }];
    messages[messages.length - 1] = { role: 'user', content: [...content, { type: 'text', text: instruction }] };
  } else messages.push({ role: 'user', content: instruction });
  return messages;
}

function sourceNotes(opened) {
  return [...opened.values()].map(item => ({
    ref: item.ref, kind: item.kind, title: item.title, author: item.row?.author, authorRole: item.row?.authorRole, publisher: item.row?.publisher,
    vol: item.row?.locatorSpan?.volume ?? item.row?.vol, page: item.row?.locatorSpan?.pageStart ?? item.row?.page,
    heading: item.row?.headingPath, sura: item.sura, aya: item.aya, text: item.text,
  }));
}

function sanitizeLegacyTags(raw) {
  return String(raw || '')
    .replace(/<suggestions\b[^>]*>[\s\S]*?<\/suggestions>/giu, '')
    .replace(/<hadith\b[^>]*>([\s\S]*?)<\/hadith>/giu, (_m, inner) => {
      const clean = String(inner || '').trim().replace(/^[«“"']+|[»”"']+$/gu, '').trim();
      return clean ? '«' + clean + '»' : '';
    })
    .replace(/<verse\b[^>]*>\s*<\/verse>\s*(?=\[\[\d+\]\])/giu, '');
}

function paragraphsOf(draft, cleanLegacy = false) {
  const source = cleanLegacy ? sanitizeLegacyTags(draft) : draft;
  return source.replace(/\r\n?/gu, '\n').replace(/^([ \t]*#{1,6}[ \t]+[^\n]*)$/gmu, '\n\n$1\n\n')
    .split(/\n[ \t]*\n/gu).map(p => p.trim()).filter(Boolean);
}

// Results return in tool_use order, including when several independent reads finish out of order.
async function batchResults(blocks, execute, signal, trace) {
  const results = new Array(blocks.length);
  let next = 0;
  async function worker() {
    while (next < blocks.length && !signal.aborted) {
      const index = next++;
      const { id, name, input } = blocks[index];
      const kind = toolNames.has(name) ? name : 'unknown';
      trace.toolCalls[kind] = (trace.toolCalls[kind] || 0) + 1;
      const result = kind === 'unknown' ? { ok: false, reason: 'unknown_tool' } : await execute(name, input);
      if (result == null || result.fatal) { trace.failureTool = kind; fail('source_failure'); }
      results[index] = { type: 'tool_result', tool_use_id: id, content: JSON.stringify(result), ...(result.ok === false ? { is_error: true } : {}) };
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, blocks.length) }, worker));
  return results;
}

export async function runResearcherTurn(options) {
  const { question, reading, mode, model, effort, system, messages, providerUrl, headers, wire, env,
    signal, deps, cards, requestStartedAt, diagnostic, rules, getScope, requestedIdentity, takhrijNote, truncatedMark = '\n<incomplete/>' } = options;
  const caps = (researcherG4On(env) ? BOUNDS_G4 : BOUNDS_LEGACY)[mode];
  const live = researcherLiveOn(env);
  const checksOn = researcherChecksOn(env);
  const wireClean = researcherWireOn(env);
  const narrOn = researcherNarrationOn(env);
  const g1 = researcherG1On(env);
  const g2 = researcherG2On(env);
  const g3 = researcherG3On(env);
  const j1 = researcherJ1On(env);
  const j2 = researcherJ2On(env);
  const j3 = researcherJ3On(env);
  const j5 = researcherJ5On(env);
  const k1 = researcherK1On(env);
  const k2 = researcherK2On(env);
  const k3 = researcherK3On(env);
  const e8 = ruleE8On(env); // ORDER CURE R6 (CC6), cure E8
  const e9 = ruleE9On(env); // ORDER CURE R6 (CC6), cure E9
  const f3 = ruleF3On(env); // ORDER CC7, cure F3
  const e10 = ruleE10On(env); // ORDER CURE R6 (CC6), cure E10
  const e11 = ruleE11On(env); // ORDER CURE R6 (CC6), cure E11
  const capMs = checksOn && live ? caps.checksMs : live ? caps.liveMs : caps.ms;
  const now = deps.now || Date.now;
  const started = now();
  const elapsed = since => Math.max(0, now() - since);
  const trace = { tier: mode, model, maxSteps: caps.steps, maxPages: caps.pages, steps: 0, toolCalls: {}, pagesOpened: 0,
    opened: [], cited: [], inTokens: 0, outTokens: 0, cacheReadTokens: 0, cacheCreationTokens: 0,
    searchMs: 0, writingMs: 0, checksMs: 0, repairMs: 0, ...(j1 ? { seamCalls: 0, seamMs: 0, seamInTokens: 0, seamOutTokens: 0, seamApplied: 0 } : {}),
    paragraphs: 0, rewritten: 0, downgraded: 0, ...(g1 ? { omitted: 0 } : {}),
    checks: [], modelCalls: [], firstStatusMs: options.earlyStatusMs ?? null, firstNamedStatusMs: null, firstDraftTokenMs: null, ...(g3 ? { firstReleaseMs: null } : {}), fallbackReason: '' };
  const controller = new AbortController();
  const end = new Promise((_, reject) => controller.signal.addEventListener('abort', () =>
    reject(new ResearchFailure(signal?.aborted ? 'client_abort' : 'deadline')), { once: true }));
  const stop = () => controller.abort();
  let registry;
  let phase = 'research';
  let researchBegan = null;
  let activeCall = null;
  let finalizeBrokenStream = null;
  let closeBrokenTail = null;
  let creditedGrade = false;
  const recordCredits = (paragraph, slotIndex) => {
    if (paragraph.collectorProofs?.length) diagnostic?.collectorProofs?.(slotIndex + 1, paragraph.collectorProofs);
  };
  const noteGrade = paragraph => {
    if (creditedGrade || !takhrijNote) return;
    if (String(env?.BRAIND2_LV6 ?? '').trim().toLowerCase() !== 'off') creditedGrade = paragraph.provedGrade === true;
    else if (String(env?.BRAIND2_N1 ?? '').trim().toLowerCase() !== 'off')
      creditedGrade = citesOpenedGradingPassage(paragraph,{opened:registry.opened,env});
  };
  const disclosureFor = body => creditedGrade ? '' : takhrijDisclosureOnce(body,takhrijNote);
  const budget = Math.min(capMs, deps.researcherBudgetMs ?? capMs, turnDeadlineMs(env) - elapsed(requestStartedAt) - 60000);
  const timer = setTimeout(stop, Math.max(0, budget));
  if (signal) signal.addEventListener('abort', stop, { once: true });
  const status = (stage, hits, titles) => {
    if (controller.signal.aborted || signal?.aborted || wire.dead) return false;
    if (trace.firstStatusMs === null) trace.firstStatusMs = elapsed(requestStartedAt);
    if (titles?.length && trace.firstNamedStatusMs === null) trace.firstNamedStatusMs = elapsed(requestStartedAt);
    return wire.status(stage, hits, titles);
  };
  const observe = () => {
    trace.elapsedMs = elapsed(started);
    if (researchBegan !== null) trace.searchMs = elapsed(researchBegan);
    if (activeCall) {
      const ms = elapsed(activeCall.began);
      activeCall.count.ms = ms;
      if (activeCall.count.phase === 'write') trace.writingMs += ms;
      if (activeCall.count.phase === 'repair') trace.repairMs += ms;
      if (j1 && activeCall.count.phase === 'seam') trace.seamMs += ms;
    }
    if (!registry) return;
    trace.opened = [...registry.opened.values()].map(({ref,kind,title,row,sura,aya}) =>
      ({ref,kind,title, id:row?.subjectId || row?.recordId || row?.id, volume:row?.locatorSpan?.volume, page:row?.locatorSpan?.pageStart, sura, aya}));
    trace.pagesOpened = trace.opened.filter(row => row.kind === 'lib_book').length;
    trace.fatwasOpened = trace.opened.filter(row => row.kind === 'fatwa').length;
    trace.versesOpened = trace.opened.filter(row => row.kind === 'verse').length;
    trace.takhrijProofs = registry.proofs.length;
    trace.sourceOperations = Object.fromEntries(['searches','openAttempts','pageReads','requests','lookups','failures']
      .filter(key => Number.isFinite(registry.stats?.[key])).map(key => [key, registry.stats[key]]));
  };

  async function perform() {
    if (signal?.aborted) fail('client_abort');
    if (budget <= 0) fail('deadline');
    if (trace.firstStatusMs === null) status('retrieve');
    if (reading?.parts?.some(part => part.served)) fail('server_owned_part');
    const scope = await getScope();
    const care = [question, reading?.own].filter(Boolean).join('\n');
    const removed = removedPersonAttribution(care);
    const mark = b1CaseMark(reading, env);
    const referralKind = B1_REFERRAL_KINDS.includes(mark) ? mark : '';
    const instructions = researcherInstructions(mode, [rules, removedPersonWriterInstruction(removed)].filter(Boolean).join('\n'), mark, referralKind, env);
    const systemBlocks = Array.isArray(system) ? system : system ? [{ type: 'text', text: system }] : [];
    const base = { model, ...thinkingPolicy(env), ...(effort ? { output_config: { effort } } : {}),
      system: [...systemBlocks, { type: 'text', text: instructions }] };
    const history = Array.isArray(messages) && messages.length ? messages : [{ role: 'user', content: question }];
    const create = deps.createResearchTools || createResearchTools;
    registry = create({ mode, limit: caps.pages, signal: controller.signal, status, scope, env, deps,
      libFlagValue: options.libFlagValue, libToken: options.libToken, takhrijWired: options.takhrijWired });
    const call = deps.researcherCall || callProviderStream;
    const maxTokens = outputBudget(options.maxTokens, env);
    const writeMaxTokens = live && mode === 'scholar' && !String(env?.FREE_BRAIN_MAX_TOKENS ?? '').trim()
      ? Math.max(maxTokens, 8192) : maxTokens;
    // ORDER CURE R6 (CC6), cure E11 (P4): the live notes stop is asked only of a research call that cannot cost research a later step:
    // the last step it is allowed, or a step taken with every page it may open already open. MEASURED (39 live researcher captures,
    // cc6/e11-research-tokens.cjs and a least-squares fit of each turn's tool-step output on its tool calls, R2 0.85): a tool step writes
    // about 89 tokens beside 50 per tool call, a turn's mean text per tool step is 79 tokens at the median and 148 at most, under the
    // 200-token stop -- but a single step's text is not recorded, and a stop that cut a step's text before its tool call would end the
    // research there. 30 of the 39 turns wrote their notes at their last allowed step. Elsewhere the notes are cut after they arrive.
    let e11StopNotes = false;
    // ORDER CC8 (2026-12-10), rule H5 (P2-06): the repair and seam calls of one turn have a budget (paragraphs.js CC8_H5_BUDGET, read
    // from the measured distribution). A call is taken from it before it is made; when it is spent the call is not made and its
    // paragraph takes the road of a repair that failed: H4 keeps the part of it that stands, or it is removed as before; a seam that
    // is not asked leaves its paragraphs as they stand; an opening that would have been asked again (F3) stays as written. Counted
    // in trace.h5 only when something was refused. The streamed path only (h5Live). A refused repair or seam call that P2-03 tries
    // again takes its second try from the same budget (the retry test of ask() below).
    let h5Live = false;
    let h5Calls = 0;
    const h5Paragraphs = new Set();
    let h5Seams = 0;
    const h5Take = () => { if (!h5Live) return true; if (h5Calls >= CC8_H5_BUDGET) return false; h5Calls++; return true; };
    const h5Refused = (kind, slotIndex) => {
      if (kind === 'seam') h5Seams++; else h5Paragraphs.add(slotIndex);
      trace.h5 = { budget: CC8_H5_BUDGET, paragraphs: h5Paragraphs.size, seams: h5Seams };
      return { stop_reason: 'repair_budget', content: [], usage: {} };
    };
    const h5NotEnded = resp => ({ ok: false, reason: resp?.stop_reason === 'repair_budget' ? 'repair_budget' : 'repair_incomplete', refs: [] });
    async function ask(kind, conversation, tools, onStreamText = null, callMaxOverride = null) {
      if (controller.signal.aborted) fail(signal?.aborted ? 'client_abort' : 'deadline');
      phase = kind;
      const defaultResearchMax = (k1 && live && narrOn) ? Math.min(maxTokens, 650) : (narrOn ? Math.min(maxTokens, 1200) : Math.min(maxTokens, 3000));
      const researchMax = callMaxOverride ? Math.min(maxTokens, callMaxOverride) : defaultResearchMax;
      const body = { ...base, max_tokens: kind === 'write' ? writeMaxTokens : kind === 'seam' ? Math.min(maxTokens, 1600) : kind === 'repair' ? Math.min(maxTokens, 2200) : researchMax,
        messages: conversation, ...(tools ? { tools: RESEARCH_TOOLS } : {}) };
      const began = now();
      const count = { phase: kind, input: 0, output: 0, ms: 0 };
      activeCall = { count, began };
      trace.modelCalls.push(count);
      const obs = kind === 'research' ? null : diagnostic?.writerStart?.(body);
      // ORDER CURE R6 (CC6), cure E6 (#19): MEASURED (DG6-Q12, DG6-SIB-TAQSIT, DG6-SIB-DEEP of 8 Dec): the provider refused research
      // calls in 130-203 ms with 0 tokens, the call was never tried again (retry: false), and the diagnostic document kept only
      // `research_failure`. A refused call (429, 500, 529, no connection: lib/provider-call.js) now waits the provider's own
      // retry-after (bounded) and is tried once more while nothing of the turn is on the reader's page; the call's status and closed
      // error word stand on it in the trace (modelCalls), and the first refusal of a retried call under `retried`.
      const e6 = ruleE6On(env);
      const retryReleased = (kind === 'repair' || kind === 'seam') && String(env?.BRAIND2_P2_03 ?? '').trim().toLowerCase() !== 'off';
      const afterRelease = () => retryReleased && !!wire.sent && !wire.dead && !controller.signal.aborted && !signal?.aborted;
      const e6Call = e6 || retryReleased ? { retry: () => wire.sent ? afterRelease() && h5Take() : e6, pauseMs: (first) => providerRetryAfterMs(first.headers),
        onRetry: (first) => { count.retried = { status: first.status, type: first.type, waitMs: first.waitMs }; } } : { retry: false };
      let response;
      try {
        response = await call({ phase: kind, providerUrl, headers, signal: controller.signal, body, ...e6Call,
          ...(e11 && live && kind === 'research' && e11StopNotes ? { stopText: E11_NOTES_STOP_CHARS } : {}), // ORDER CURE R6 (CC6), cure E11 (P4): the notes stop
          onText: delta => {
          if (controller.signal.aborted) return;
          if (kind === 'write' && delta && trace.firstDraftTokenMs === null) trace.firstDraftTokenMs = elapsed(requestStartedAt);
          if (obs) diagnostic.writerText(obs, delta);
          if (onStreamText && delta) onStreamText(delta);
        } });
        if (controller.signal.aborted) fail(signal?.aborted ? 'client_abort' : 'deadline');
        const usage = response?.usage || {};
        count.input = Number(usage.input_tokens) || 0;
        count.output = Number(usage.output_tokens) || 0;
        if (e11 && response?.stopped) { // ORDER CURE R6 (CC6), cure E11: a stopped call has no output count from the provider
          count.output = null;
          count.stopped = response.stopped;
          trace.e11 = { ...(trace.e11 || {}), notesStopped: ((trace.e11 || {}).notesStopped || 0) + 1 };
        }
        trace.inTokens += count.input;
        trace.outTokens += count.output;
        trace.cacheReadTokens += Number(usage.cache_read_input_tokens) || 0;
        trace.cacheCreationTokens += Number(usage.cache_creation_input_tokens) || 0;
        const textOnlyMax = live && kind === 'research' && response?.stop_reason === 'max_tokens'
          && Array.isArray(response?.content) && !response.content.some(b => b.type === 'tool_use');
        const repairMax = g2 && (kind === 'repair' || kind === 'seam') && response?.stop_reason === 'max_tokens';
        if (!Array.isArray(response?.content) || (!textOnlyMax && !repairMax && !['end_turn','tool_use'].includes(response.stop_reason))) fail(kind + '_incomplete');
        if (j1 && kind === 'seam') {
          trace.seamCalls = (trace.seamCalls || 0) + 1;
          trace.seamInTokens = (trace.seamInTokens || 0) + count.input;
          trace.seamOutTokens = (trace.seamOutTokens || 0) + count.output;
        }
        return response;
      } catch (err) {
        phase = kind;
        const failure = providerFailureOf(err);
        if ((e6 || afterRelease()) && failure) { count.status = failure.status; count.type = failure.type; }
        if (afterRelease() && failure) return {stop_reason:'provider_refused', content:[], usage:{}};
        throw err;
      } finally {
        activeCall = null;
        count.ms = elapsed(began);
        if (kind === 'write') trace.writingMs += count.ms;
        if (kind === 'repair' && !checksOn) trace.repairMs += count.ms;
        if (j1 && kind === 'seam') trace.seamMs = (trace.seamMs || 0) + count.ms;
        if (obs && !controller.signal.aborted) diagnostic.writerEnd(obs, response);
      }
    }

    const J2_NOTES_VIEWS_RE = /(?:القول|المذهب|الرأي)\s+(?:الأول|الثاني|الثالث)|(?:أقوال|مذاهب)/u;
    const J2_NOTES_MISSING_EVID_RE = /(?:بلا\s+دليل|دون\s+(?:ذكر\s+)?دليل|لم\s+(?:يذكر|تذكر|يورد|تورد|يبين|تبين|أجد|نجد|أقف)\s+(?:الصفحة\s+|الموسوعة\s+|المصدر\s+)?(?:دليل|أدلة|مضمون)|لا\s+يوجد\s+دليل)/u;
    const K2_NOTES_NO_RULING_RE = /(?:لم\s+(?:أقف|أجد|نجد|تذكر|يذكر|يرد|ترد)[^.\n]{0,75}(?:حكم|تحريم|جواز|منع|قرار)|(?:مخصص[ةه]?|اقتصر[ت]?|تقتصر)\s+(?:فقط\s+)?(?:لتعريف|على\s+تعريف)|لا\s+يوجد\s+(?:فيها\s+|فيما\s+فتحت\s+)?حكم)/u;
    const conversation = userTurn(history, researchRequest(question, reading, caps, env, mode));
    researchBegan = now();
    let notes = '';
    let j2ResearchFollowupSent = false;
    let k2ResearchFollowupSent = false;
    let e9ResearchFollowupSent = false; // ORDER CURE R6 (CC6), cure E9
    const e10Queries = []; // ORDER CURE R6 (CC6), cure E10: research's own search queries
    try {
      for (let step = 0; step < caps.steps; step++) {
        trace.steps++;
        const stepCap = (k1 && live && narrOn && (j2ResearchFollowupSent || k2ResearchFollowupSent || e9ResearchFollowupSent) && step === caps.steps - 1) ? 550 : null;
        e11StopNotes = e11 && (step === caps.steps - 1 || registry.opened.size >= caps.pages); // ORDER CURE R6 (CC6), cure E11
        const response = await ask('research', conversation, true, null, stepCap);
        const blocks = response.content.filter(block => block.type === 'tool_use');
        if (e10) for (const b of blocks) if (b.name === 'search_library' || b.name === 'search_fatwas') e10Queries.push(String(b.input?.query || ''));
        if (!blocks.length && (response.stop_reason === 'end_turn' || (live && response.stop_reason === 'max_tokens'))) {
          notes = textOf(response).slice(0, 3600);
          if (e11 && notes.length > E11_NOTES_STOP_CHARS) { // ORDER CURE R6 (CC6), cure E11 (P4): the notes within their cap
            notes = e11NotesWithin(notes, E11_NOTES_STOP_CHARS);
            trace.e11 = { ...(trace.e11 || {}), notesCut: ((trace.e11 || {}).notesCut || 0) + 1 };
          }
          const cleanNotes = notes.replace(/[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/gu, '');
          const j2BudgetOk = k1
            ? (elapsed(researchBegan) <= 26000 && capMs - elapsed(started) > 45000)
            : (capMs - elapsed(started) > 45000);
          const hasOpenedFatwa = [...registry.opened.values()].some(it => it.kind === 'fatwa');
          if (k2 && live && !k2ResearchFollowupSent && !j2ResearchFollowupSent && response.stop_reason === 'end_turn'
            && step >= 1 && step + 1 < caps.steps && registry.opened.size < caps.pages
            && elapsed(researchBegan) <= 24000 && capMs - elapsed(started) > 45000
            && (!registry.stats?.byTool?.search_fatwas || !hasOpenedFatwa)
            && K2_NOTES_NO_RULING_RE.test(cleanNotes)) {
            k2ResearchFollowupSent = true;
            conversation.push(
              { role: 'assistant', content: response.content },
              { role: 'user', content: [{ type: 'text', text: K2_RESEARCH_FOLLOWUP }] },
            );
            continue;
          }
          if (j2 && live && mode === 'scholar' && !j2ResearchFollowupSent && response.stop_reason === 'end_turn'
            && step >= 1 && step + 1 < caps.steps && registry.opened.size < caps.pages
            && j2BudgetOk
            && J2_NOTES_VIEWS_RE.test(cleanNotes) && J2_NOTES_MISSING_EVID_RE.test(cleanNotes)) {
            j2ResearchFollowupSent = true;
            conversation.push(
              { role: 'assistant', content: response.content },
              { role: 'user', content: [{ type: 'text', text: J2_RESEARCH_FOLLOWUP }] },
            );
            continue;
          }
          // ORDER CURE R6 (CC6), cure E9 (#14): the notes' own line says no page stating the cause of the dispute was found, and the
          // bounds leave room: one more look for it (never after another follow-up).
          // ORDER CURE R6 (CC6), cure E10: in the same one follow-up, a scholar turn whose searches named no council or academy is asked
          // for the second search with the field's term and the council's name (the model judges whether the matter has one).
          const e9Ask = e9 && !!e9NotesCause(cleanNotes)?.absent;
          const e10Ask = e10 && !e10QueriesNameBody(e10Queries);
          if ((e9Ask || e10Ask) && live && mode === 'scholar' && !e9ResearchFollowupSent && !j2ResearchFollowupSent && !k2ResearchFollowupSent
            && response.stop_reason === 'end_turn' && step >= 1 && step + 1 < caps.steps && registry.opened.size < caps.pages && j2BudgetOk) {
            e9ResearchFollowupSent = true;
            if (e9Ask) trace.e9 = { ...(trace.e9 || {}), followup: 1 };
            if (e10Ask) trace.e10 = { ...(trace.e10 || {}), followup: 1 };
            conversation.push(
              { role: 'assistant', content: response.content },
              { role: 'user', content: [{ type: 'text', text: [e9Ask ? (e11 ? E9_RESEARCH_FOLLOWUP_E11 : E9_RESEARCH_FOLLOWUP) : '', e10Ask ? E10_RESEARCH_FOLLOWUP : ''].filter(Boolean).join('\n') }] },
            );
            continue;
          }
          break;
        }
        if (!blocks.length || blocks.length > caps.pages + 8 || response.stop_reason !== 'tool_use'
          || blocks.some(b => typeof b.id !== 'string' || !b.id) || new Set(blocks.map(b => b.id)).size !== blocks.length) fail('tool_protocol');
        phase = 'tools';
        const results = await batchResults(blocks, (name, input) => registry.execute(name, input), controller.signal, trace);
        conversation.push({ role: 'assistant', content: response.content }, { role: 'user', content: results });
      }
    } finally { trace.searchMs = elapsed(researchBegan); researchBegan = null; }
    if (e10) trace.e10 = { ...(trace.e10 || {}), searches: e10Queries.length, bodyNamed: e10QueriesNameBody(e10Queries) }; // ORDER CURE R6 (CC6), cure E10
    if (!registry.opened.size && !registry.proofs.length) fail('no_opened_source');
    const sources = sourceNotes(registry.opened);
    const proofs = registry.proofs;
    let proofNotes = proofs.map(({ matn, collector, grade, gradedBy }) => ({ matn, collector, grade, gradedBy }));
    const syncProofNotes = () => {
      proofNotes = proofs.map(({ matn, collector, grade, gradedBy }) => ({ matn, collector, grade, gradedBy }));
    };
    if (j5 && j3 && typeof registry.lookupProof === 'function') {
      const askedMatn = askedHadithOf(String(reading?.own || question || ''));
      if (askedMatn) {
        await registry.lookupProof(askedMatn);
        syncProofNotes();
      }
    }
    const ensureProofsForText = async rawText => {
      if (!j3 || typeof registry.lookupProof !== 'function' || !rawText) return;
      const missing = unprovedNarrationMatns(rawText, proofs, env, registry.opened);
      if (!missing.length) return;
      await Promise.all(missing.map(m => registry.lookupProof(m)));
      syncProofNotes();
    };
    status('write');
    trace.writerStartMs = elapsed(requestStartedAt);
    const context = { opened: registry.opened, proofs, scope, mode, cards, env, captureCollectorProofs: !!diagnostic?.collectorProofs, ...(g1 ? { question } : {}) };
    const checkWhole = raw => {
      if (removed && sentenceNamesRemovedPerson(raw, removed)) return {ok:false, reason:'removed_source',refs:[]};
      if (raw.startsWith(B1_REFERRAL_MARK) && referralKind) {
        const line = b1ReferralUnit(raw);
        const r = line && referralReading(line, referralKind);
        return r?.refers && !r.rules ? {ok:true,kind:'referral',text:line,refs:[]} : {ok:false,kind:'referral',reason:'referral',refs:[]};
      }
      return checkParagraph(raw, context);
    };
    // A quoted grade can fail in the draft, a repair, or a seam. Try exactly H4's
    // whole citation groups on that text while its opened pages and proofs are in scope.
    const check = raw => {
      const result = checkWhole(raw);
      if (result.reason !== 'grade_not_proved' || result.kind !== 'body' || !ruleLV4On(env) || !ruleH4On(env)) return result;
      // An already-refused paragraph has its normal repair and H4 path. Only an
      // additional refusal should replace a previously admissible writer text here.
      const prior = checkParagraph(raw, { ...context, env: { ...env, BRAIND2_LV4: 'off' } });
      if (prior.reason === result.reason) return result;
      const kept = keepPassingPart(raw, context, checkWhole);
      if (!kept) return result;
      return { ...kept.result, keptGradePart: kept.raw, kept: { removed: kept.removed.length, of: kept.of } };
    };
    const initialDisposition = initial => initial.kept
      ? { initial: 'grade_not_proved', outcome: 'kept_part', kept: initial.kept }
      : { initial: initial.ok ? 'passed' : initial.reason, outcome: 'passed' };
    const timedCheck = fn => { const began = now(); try { return fn(); } finally { trace.checksMs += elapsed(began); } };

    // ORDER GEMINI R4, rule J1: After any omission or repair, the paragraphs on both sides are read again by the writer
    // with one task -- make the text read as one without adding any claim -- and what returns passes the same checks.
    const isSlotAffectedForSeam = (slot, rec) => {
      if (!slot || slot.seamDone || slot.missingOffer || slot.omittedOffer || slot.initial?.kind === 'offer') return false;
      if (slot.state === 'omitted' || slot.secondFailed || rec?.omitted) return true;
      return ['rewritten', 'rewritten_narrow', 'rewritten_connected', 'kept_part'].includes(slot.entry?.outcome); // 'kept_part': ORDER CC8, rule H4
    };

    const runOneSeamStep = async (slotsList, recsList, limit, emittedSlotsSet, seamTriedSet, isFinal) => {
      if (!j1) return { ran: false, holdFromSlot: -1 };
      const hasBody = idx => !recsList[idx]?.omitted && (slotsList[idx]?.finalParts || []).some(p => p.kind === 'body');
      const hasHeading = idx => !recsList[idx]?.omitted && (slotsList[idx]?.finalParts || []).some(p => p.kind === 'heading');
      // ORDER CURE R6 (CC6), cure E11 (P4): while nothing of the answer has been released, a span whose paragraphs all passed (repaired
      // and passed, none omitted) does not wait for the paragraph after it: it is released through its end, and its seam, when the
      // right side comes, joins only the right side, the released text standing before it unchanged (`fixedBefore`). MEASURED
      // (diagnosis P4, scholar): when paragraph 1 or 2 was repaired the first release waited 8.3 s against 3.6 s with no early repair.
      const e11Opening = e11 && emittedSlotsSet.size === 0;
      const e11SpanPassed = (from, to) => {
        let body = false;
        for (let m = from; m <= to; m++) {
          if (recsList[m]?.omitted || slotsList[m]?.state === 'omitted' || slotsList[m]?.secondFailed) return false;
          if (hasBody(m)) body = true;
        }
        return body;
      };
      const e11Release = (to) => { trace.e11 = { ...(trace.e11 || {}), openingReleased: ((trace.e11 || {}).openingReleased || 0) + 1 }; return { ran: false, holdFromSlot: to + 1 }; };
      // ORDER CURE R6 (CC6), cure E8: a slot whose shown text begins (ends) with a heading closes the section on its left (right)
      const e8HeadingFirst = idx => !recsList[idx]?.omitted && (slotsList[idx]?.finalParts || [])[0]?.kind === 'heading';
      const e8HeadingLast = idx => !recsList[idx]?.omitted && (slotsList[idx]?.finalParts || []).at(-1)?.kind === 'heading';
      let k = 0;
      while (k < limit) {
        if (!isSlotAffectedForSeam(slotsList[k], recsList[k])) { k++; continue; }
        // ORDER CURE R6 (CC6), cure E8 (#10): the seam never reaches across a heading. With no body before it in its own section (rule
        // K1 looked for one anywhere before it, across headings), the span is joined only when the paragraph that now opens the section
        // opens on a connective; the seam is then told that it opens its section. Until that paragraph is written, the span waits.
        if (e8) {
          let leftInSection = false;
          for (let l = k - 1; l >= 0; l--) { if (e8HeadingLast(l)) break; if (hasBody(l)) { leftInSection = true; break; } }
          if (!leftInSection && k1) {
            let firstText = '';
            let closed = false;
            for (let m = k; m < limit; m++) {
              if (m > k && e8HeadingFirst(m)) { closed = true; break; }
              if (hasBody(m)) { firstText = (slotsList[m].finalParts || []).find(p => p.kind === 'body')?.text || ''; break; }
            }
            if (!firstText && !closed && !isFinal) return { ran: false, holdFromSlot: k };
            if (!(firstText && e8OpensWithConnective(firstText))) {
              slotsList[k].seamDone = true;
              k++;
              continue;
            }
          }
        }
        // ORDER GEMINI R5, rule K1: Skip the seam join where there is no surviving body paragraph on the left.
        if (k1 && !e8) {
          let hasLeft = false;
          for (let l = k - 1; l >= 0; l--) {
            if (hasBody(l)) { hasLeft = true; break; }
          }
          if (!hasLeft) {
            slotsList[k].seamDone = true;
            k++;
            continue;
          }
        }
        const a = k;
        while (k + 1 < limit) {
          if (isSlotAffectedForSeam(slotsList[k + 1], recsList[k + 1])) { k++; continue; }
          if (k + 2 < limit && !hasHeading(k + 1) && !emittedSlotsSet.has(slotsList[k + 1].i)
            && isSlotAffectedForSeam(slotsList[k + 2], recsList[k + 2])) {
            k += 2;
            continue;
          }
          break;
        }
        const b = k;
        k++;
        if (!isFinal && b === limit - 1) return e11Opening && e11SpanPassed(a, b) ? e11Release(b) : { ran: false, holdFromSlot: a }; // E11
        let rightSlot = null;
        let rightClosed = false; // ORDER CURE R6 (CC6), cure E8: a heading closes the right side
        for (let r = b + 1; r < limit; r++) {
          if (e8 && e8HeadingFirst(r)) { rightClosed = true; break; }
          if (hasBody(r)) { rightSlot = slotsList[r]; break; }
        }
        if (!rightSlot && !isFinal && !rightClosed) return e11Opening && e11SpanPassed(a, b) ? e11Release(b) : { ran: false, holdFromSlot: a }; // E11
        if (rightSlot && emittedSlotsSet.has(rightSlot.i)) {
          for (let m = a; m <= b; m++) slotsList[m].seamDone = true;
          continue;
        }
        const seamKey = a + ':' + b + ':' + (rightSlot ? rightSlot.i : 'end');
        if (seamTriedSet.has(seamKey)) {
          for (let m = a; m <= b; m++) slotsList[m].seamDone = true;
          continue;
        }
        seamTriedSet.add(seamKey);
        for (let m = a; m <= b; m++) slotsList[m].seamDone = true;

        let leftSlot = null;
        for (let l = a - 1; l >= 0; l--) {
          if (e8 && e8HeadingLast(l)) break; // ORDER CURE R6 (CC6), cure E8
          if (hasBody(l)) { leftSlot = slotsList[l]; break; }
        }
        const midSlots = [];
        for (let m = a; m <= b; m++) {
          if (!emittedSlotsSet.has(slotsList[m].i) && hasBody(m)) {
            midSlots.push(slotsList[m]);
          }
        }
        const leftEmitted = !!(leftSlot && emittedSlotsSet.has(leftSlot.i));
        // ORDER CURE R6 (CC6), cure E11: the span's paragraphs released early stand before the right side, unchanged
        const e11Fixed = e11 ? slotsList.slice(a, b + 1).filter(s => emittedSlotsSet.has(s.i) && (s.finalParts || []).some(p => p.kind === 'body')) : [];
        const fixedBefore = e11Fixed.length
          ? [...(leftEmitted ? [leftSlot] : []), ...e11Fixed].flatMap(s => (s.finalParts || []).filter(p => p.kind === 'body').map(p => p.text)).join('\n\n')
          : leftEmitted ? (leftSlot.finalParts || []).filter(p => p.kind === 'body').map(p => p.text).join('\n\n') : '';
        const editableSlots = [
          ...(!leftEmitted && leftSlot ? [leftSlot] : []),
          ...midSlots,
          ...(rightSlot ? [rightSlot] : []),
        ];
        const totalSides = (leftEmitted || e11Fixed.length ? 1 : 0) + editableSlots.length;
        if (!editableSlots.length || (totalSides < 2 && leftSlot)) continue;

        let headingContext = '';
        const firstEditableIdx = editableSlots[0].i;
        for (let h = Math.min(firstEditableIdx, limit - 1); h >= 0; h--) {
          if (recsList[h]?.omitted) continue;
          const hp = [...(slotsList[h].finalParts || [])].reverse().find(p => p.kind === 'heading');
          if (hp) { headingContext = hp.text; break; }
          if (h < firstEditableIdx && (slotsList[h].finalParts || []).some(p => p.kind === 'body')) break;
        }

        const editableEntries = [];
        for (const es of editableSlots) {
          (es.finalParts || []).forEach((part, partIdx) => {
            if (part.kind === 'body') editableEntries.push({ slot: es, partIdx, part });
          });
        }
        if (!editableEntries.length) continue;

        const prompt = seamJoinRequest({
          question,
          heading: headingContext,
          fixedBefore,
          paragraphsToJoin: editableEntries.map(e => e.part.text),
          sources,
          proofs: proofNotes,
          ...(e8 && !leftSlot ? { opensSection: true } : {}), // ORDER CURE R6 (CC6), cure E8 (#10)
        });
        const h5Seam = h5Take(); // ORDER CC8, rule H5
        if (e8 && !leftSlot && h5Seam) trace.e8 = { ...(trace.e8 || {}), sectionSeams: ((trace.e8 || {}).sectionSeams || 0) + 1 };
        const seamResp = h5Seam ? await ask('seam', userTurn(history, prompt), false) : h5Refused('seam');
        const seamText = seamResp.stop_reason === 'end_turn' ? textOf(seamResp) : '';
        if (seamText) {
          let candParts = paragraphsOf(seamText, wireClean);
          if (candParts.length > editableEntries.length && headingContext && candParts[0].trim() === headingContext.trim()) {
            candParts = candParts.slice(1);
          }
          if (candParts.length > editableEntries.length && fixedBefore) {
            const fixedParts = paragraphsOf(fixedBefore, wireClean);
            if (fixedParts.length && candParts.slice(0, fixedParts.length).every((cp, idx) => cp.trim() === fixedParts[idx].trim())) {
              candParts = candParts.slice(fixedParts.length);
            }
          }
          if (candParts.length === editableEntries.length) {
            if (j3) await Promise.all(candParts.map(cp => ensureProofsForText(cp)));
            const allowedRefs = new Set(editableEntries.flatMap(e => e.part.refs || []));
            const checkedCands = candParts.map(cp => timedCheck(() => check(cp)));
            const allValid = checkedCands.every((c, idx) =>
              c.ok && c.kind === 'body'
              && c.refs.every(r => allowedRefs.has(r))
              && ((editableEntries[idx].part.refs || []).length === 0 || c.refs.length > 0));
            if (allValid) {
              editableEntries.forEach((entry, idx) => {
                entry.slot.finalParts[entry.partIdx] = checkedCands[idx];
                if (e8) entry.slot.e8Written = true; // ORDER CURE R6 (CC6), cure E8 (#13)
              });
              trace.seamApplied = (trace.seamApplied || 0) + 1;
            }
          }
        }
        return { ran: true, holdFromSlot: -1 };
      }
      return { ran: false, holdFromSlot: -1 };
    };

    // ORDER CURE R6 (CC6), cure E8 (#13): before a paragraph is shown, a sentence of it that repeats an earlier paragraph (the
    // extractor's measure, paragraphs.js e8WithoutRepeats) is taken out when one of the two was written after the draft (by a repair or
    // the seam); what is left passes the same checks or the paragraph stays as it was; a paragraph left with nothing is omitted.
    const E8_AFTER_DRAFT = new Set(['rewritten', 'rewritten_narrow', 'rewritten_connected']);
    const e8TrimRepeats = (slotsList, limit, isGone) => {
      if (!e8) return;
      const earlier = [];
      for (let k = 0; k < limit; k++) {
        const slot = slotsList[k];
        if (!slot || isGone(slot)) continue;
        const after = E8_AFTER_DRAFT.has(slot.entry?.outcome) || !!slot.e8Written;
        const parts = slot.finalParts || [];
        if (slot.e8Parts !== parts) {
          const against = earlier.filter(e => after || e.after).map(e => e.text);
          let changed = false;
          const next = [];
          for (const part of parts) {
            if (part.kind !== 'body' || !against.length) { next.push(part); continue; }
            const trimmed = e8WithoutRepeats(part.text, against);
            if (trimmed === part.text) { next.push(part); continue; }
            if (!trimmed) { changed = true; trace.e8 = { ...(trace.e8 || {}), repeatDropped: ((trace.e8 || {}).repeatDropped || 0) + 1 }; continue; }
            const c = timedCheck(() => check(trimmed));
            if (c.ok && c.kind === 'body') { next.push(c); changed = true; trace.e8 = { ...(trace.e8 || {}), repeatTrimmed: ((trace.e8 || {}).repeatTrimmed || 0) + 1 }; }
            else next.push(part);
          }
          if (changed) {
            slot.finalParts = next;
            if (!next.some(p => p.kind === 'body') && parts.some(p => p.kind === 'body')) { slot.secondFailed = true; slot.state = 'omitted'; slot.seamDone = false; }
          }
          slot.e8Parts = slot.finalParts;
        }
        if (isGone(slot)) continue;
        for (const p of (slot.finalParts || [])) if (p.kind === 'body') earlier.push({ text: p.text, after });
      }
    };

    // ORDER CURE R6 (CC6), cure E8 (#9 after an omission): a paragraph that ends in a colon announces what follows it. Until the paragraph
    // after it is known it is not shown; when nothing of its section follows it (what it announced was omitted, or a heading, the
    // closing offer or the end comes next), its announcing clause is taken out (paragraphs.js e8WithoutLeadIn) and what is left passes
    // the same checks, or the paragraph is omitted. Returns the slot to hold from, or -1.
    const e8LeadIns = (slotsList, limit, isGone, final, shown = new Set()) => {
      if (!e8) return -1;
      for (let k = 0; k < limit; k++) {
        const slot = slotsList[k];
        if (!slot || isGone(slot) || shown.has(slot.i)) continue;
        const parts = slot.finalParts || [];
        const last = parts[parts.length - 1];
        if (!last || last.kind !== 'body' || !e8EndsAsLeadIn(last.text)) continue;
        let next = null;
        for (let m = k + 1; m < limit; m++) {
          const s2 = slotsList[m];
          if (!s2 || isGone(s2)) continue;
          const first = (s2.finalParts || [])[0];
          if (first) { next = first; break; }
        }
        if (!next && !final) return k;
        if (next && next.kind === 'body') continue;
        const trimmed = e8WithoutLeadIn(last.text);
        const c = trimmed ? timedCheck(() => check(trimmed)) : null;
        if (c && c.ok && c.kind === 'body') {
          slot.finalParts = [...parts.slice(0, -1), c];
          trace.e8 = { ...(trace.e8 || {}), leadInTrimmed: ((trace.e8 || {}).leadInTrimmed || 0) + 1 };
        } else {
          slot.finalParts = parts.slice(0, -1);
          if (!slot.finalParts.some(p => p.kind === 'body')) { slot.secondFailed = true; slot.state = 'omitted'; slot.seamDone = false; }
          trace.e8 = { ...(trace.e8 || {}), leadInDropped: ((trace.e8 || {}).leadInDropped || 0) + 1 };
        }
      }
      return -1;
    };

    if (g3 && g2 && checksOn && g1 && typeof wire?.delta === 'function') {
      h5Live = ruleH5On(env); // ORDER CC8, rule H5
      const slots = [];
      const rawParagraphs = [];
      const repairQueue = [];
      const repairWorkerPromises = [];
      const danglingTried = new Set();
      const seamTried = new Set();
      const emittedSlots = new Set();
      const delivered = new Set();
      const seenRefs = new Set();
      const emittedOutputs = [];
      let emittedItemsCursor = 0;
      let savedReferral = '', savedOffer = '';
      let writeFinished = false;
      let notCoveredSeen = false;
      // ORDER CURE R6 (CC6), cure E7 (#8): each paragraph's numbering is read against the headed views around it (paragraphs.js
      // e7NumberingAt). A paragraph that passed its checks and fails it is repaired; one that announces a count of views waits
      // ('waiting_views') until the views close, then is released or repaired.
      const e7 = ruleE7On(env);
      // ORDER CC8 (2026-12-10), rule H1: a paragraph that fails its first check on a mark alone receives the mark of the opened source
      // that holds its words, when the full check then passes it (lib/researcher/paragraphs.js anchorParagraph): no model call, no word
      // of the writer changed. Its entry keeps the first check's reason, with the outcome 'anchored'. Anything else goes to repair as before.
      const cc8Anchor = (first, raw) => {
        if (first.ok || !(ruleH1On(env) || ruleH2On(env))) return null;
        const done = timedCheck(() => anchorParagraph(raw, context, check, first));
        if (done) { trace.anchored = trace.anchored || {}; for (const s of done.steps) trace.anchored[s.rule] = (trace.anchored[s.rule] || 0) + 1; }
        return done;
      };
      const cc8AnchorEntry = (entry, first, anchored, ok) => {
        entry.anchor = anchored.steps.map(s => s.rule + ':' + s.how).join('+');
        if (!ok) return; // the numbering check (E7) asks for it: repaired as any paragraph that passed its checks
        entry.initial = first.reason;
        entry.outcome = 'anchored';
      };
      // ORDER CC8 (2026-12-10), rule H2: a paragraph refused for verse words typed by hand may need its verse opened first -- the verses the
      // frozen-text index names as exactly one ayah and no opened source holds (paragraphs.js versesToOpen). The registry opens them from
      // the mushaf store (tools.js openVerse: no model call, no status frame) if its allowance of opened sources is not spent; a verse it
      // refuses is counted (trace.h2.refused) and the paragraph goes to repair as before.
      const cc8VersesNeeded = (first, raw) => (!first.ok && first.reason === 'quran_not_canonical' && ruleH2On(env) && typeof registry.openVerse === 'function')
        ? versesToOpen(raw, context) : [];
      const cc8OpenVerses = need => Promise.all(need.map(v => registry.openVerse(v.sura, v.aya))).then(results => {
        const ok = results.filter(r => r?.ok).length;
        trace.h2 = { opened: (trace.h2?.opened || 0) + ok, refused: (trace.h2?.refused || 0) + (results.length - ok) };
      });
      // ORDER CC8 (2026-12-10), rule H4: a body paragraph whose last repair failed is not removed whole when a part of it stands
      // (paragraphs.js keepPassingPart): the citation groups the check refuses go, the rest of the writer's own paragraph stays, word
      // for word, when it passes the door a repaired paragraph passes (evaluateRevisedStream: the full check, the kind, the numbering in
      // its place). No model call. The entry keeps every reason, with the outcome 'kept_part' and what went ({ removed, of } groups);
      // the seam reads it as it reads a repaired paragraph. A heading, an offer, a referral line and a paragraph removed for its place
      // (the connection pass, the seam) are removed as before.
      const h4 = ruleH4On(env);
      const cc8KeepPart = slot => {
        if (!h4 || slot.missingOffer || slot.omittedOffer || (slot.initial.kind || 'body') !== 'body') return false;
        const kept = timedCheck(() => keepPassingPart(slot.raw, context, checkWhole, part => evaluateRevisedStream(slot, part)));
        if (!kept) return false;
        slot.finalParts = kept.result.parts;
        slot.secondFailed = false;
        slot.state = 'ready';
        slot.entry.outcome = 'kept_part';
        slot.entry.kept = { removed: kept.removed.length, of: kept.of };
        trace.h4 = { kept: (trace.h4?.kept || 0) + 1, groupsRemoved: (trace.h4?.groupsRemoved || 0) + kept.removed.length };
        return true;
      };
      const e7Initial = (initial, i) => {
        if (!e7 || !initial.ok || initial.kind === 'offer') return initial;
        if (initial.keptGradePart) rawParagraphs[i] = initial.keptGradePart;
        const r = e7NumberingAt(rawParagraphs, i, { complete: writeFinished });
        if (r.pending) { trace.e7 = { ...(trace.e7 || {}), waited: ((trace.e7 || {}).waited || 0) + 1 }; return { ...initial, e7Pending: true }; }
        if (!r.reason) return initial;
        trace.e7 = { ...(trace.e7 || {}), [r.reason]: ((trace.e7 || {})[r.reason] || 0) + 1 };
        return { ok: false, kind: initial.kind, reason: r.reason, refs: initial.refs };
      };
      const tryResolveWaitingViews = () => {
        if (!e7) return;
        for (const slot of slots) {
          if (slot.state !== 'waiting_views') continue;
          const r = e7NumberingAt(rawParagraphs, slot.i, { complete: writeFinished });
          if (r.pending) continue;
          if (!r.reason) { slot.state = 'ready'; continue; }
          trace.e7 = { ...(trace.e7 || {}), [r.reason]: ((trace.e7 || {})[r.reason] || 0) + 1 };
          slot.initial = { ok: false, kind: slot.initial.kind, reason: r.reason, refs: slot.initial.refs };
          slot.entry.initial = r.reason;
          slot.finalParts = null;
          slot.state = 'repairing';
          trace.rewritten++;
          repairQueue.push(slot);
          startRepairWorkers();
        }
      };
      // a repaired paragraph is read again in its place
      const e7Revised = (slot, result, parts) => {
        if (!e7 || !result.ok || slot.missingOffer || result.kind === 'offer') return result;
        for (const [index, part] of parts.entries()) {
          const list = rawParagraphs.slice();
          list[slot.i] = result.parts[index]?.keptGradePart || part;
          const r = e7NumberingAt(list, slot.i, { complete: true });
          if (r.reason) return { ok: false, reason: r.reason, refs: [] };
        }
        return result;
      };
      let offerPositionFatal = false;
      let repairFatalError = null;
      let activeRepairCount = 0;
      let repairWindowBegan = null;
      let flushing = false;
      let flushRequested = false;
      let streamAcc = '';
      let streamedRaw = '';
      const asked = identityView(requestedIdentity);

      const beginRepairTiming = () => {
        if (activeRepairCount === 0) repairWindowBegan = now();
        activeRepairCount++;
      };
      const endRepairTiming = () => {
        activeRepairCount = Math.max(0, activeRepairCount - 1);
        if (activeRepairCount === 0 && repairWindowBegan !== null) {
          trace.repairMs += elapsed(repairWindowBegan);
          repairWindowBegan = null;
        }
      };

      const echoesAfter = (candidate, afterText) => {
        if (!candidate || !afterText) return false;
        if (candidate === afterText) return true;
        const fCand = candidate.replace(/[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/gu, '').split(/\s+/u).filter(Boolean);
        const fAfter = afterText.replace(/[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/gu, '').split(/\s+/u).filter(Boolean);
        return fCand.length >= 5 && fAfter.length >= 5 && fCand.slice(0, 5).join(' ') === fAfter.slice(0, 5).join(' ');
      };

      const collectSectionRefs = (slotIdx, rank, extraBodyParts = []) => {
        const secRefs = [];
        for (const ep of extraBodyParts) {
          if (ep.ok && ep.kind === 'body') for (const ref of ep.refs) if (!secRefs.includes(ref)) secRefs.push(ref);
        }
        for (let j = slotIdx + 1; j < slots.length; j++) {
          const s = slots[j];
          if (s.missingOffer || s.omittedOffer || s.initial.kind === 'offer') continue;
          if (s.initial.kind === 'heading' && headingRank(s.raw) <= rank) break;
          for (const p of (s.finalParts || [])) if (p.kind === 'body') for (const ref of p.refs) if (!secRefs.includes(ref)) secRefs.push(ref);
        }
        return secRefs;
      };

      const splitRepairPartsStream = (slot, revised) => {
        let parts = paragraphsOf(revised, wireClean);
        const beforeText = (rawParagraphs[slot.i - 1] || '').trim();
        const afterText = (rawParagraphs[slot.i + 1] || '').trim();
        if (parts.length > 1 && beforeText && parts[0] === beforeText) parts = parts.slice(1);
        if (g2 && parts.length > 1 && afterText) {
          if (parts[parts.length - 1] === afterText) parts = parts.slice(0, -1);
          else if (slot.initial.kind === 'heading' && headingRank(parts[0]) <= 4 && echoesAfter(parts[parts.length - 1], afterText)) {
            parts = parts.slice(0, -1);
          }
        }
        return parts;
      };

      const evaluateRevisedStream = (slot, revised) => {
        if (!revised) return { ok: false, reason: 'repair_structure', refs: [] };
        const parts = splitRepairPartsStream(slot, revised);
        return e7Revised(slot, evaluateRevisedParts(slot, parts), parts); // ORDER CURE R6 (CC6), cure E7
      };
      const evaluateRevisedParts = (slot, parts) => {
        const wantedKind = slot.missingOffer ? 'offer' : slot.initial.kind || 'body';
        if (parts.length === 1) {
          let single = check(parts[0]);
          if (!single.ok && wantedKind === 'heading' && single.kind === 'heading' && single.reason === 'citation_required') {
            single = checkSectionHeading(parts[0], collectSectionRefs(slot.i, headingRank(parts[0])), context);
          }
          const kindAllowed = single.kind === wantedKind || (wantedKind === 'heading' && single.kind === 'body');
          if (single.ok && !kindAllowed) return { ok: false, reason: 'repair_kind', refs: single.refs };
          return single.ok ? { ok: true, kind: single.kind, refs: single.refs, parts: [single] } : single;
        }
        if ((wantedKind === 'body' || wantedKind === 'heading') && parts.length >= 2 && parts.length <= (g2 ? 8 : 4)) {
          const evaluated = parts.map(p => check(p));
          for (let m = 0; m < evaluated.length; m++) {
            const r = evaluated[m];
            if (!r.ok && r.kind === 'heading' && r.reason === 'citation_required') {
              evaluated[m] = checkSectionHeading(parts[m], collectSectionRefs(slot.i, headingRank(parts[m]), evaluated.slice(m + 1)), context);
            }
          }
          const allowed = evaluated.every(r => r.ok && (r.kind === 'body' || r.kind === 'heading'))
            && (wantedKind === 'heading' || evaluated.some(r => r.kind === 'body'));
          if (allowed) {
            const allRefs = [...new Set(evaluated.flatMap(r => r.refs))];
            return { ok: true, kind: wantedKind, refs: allRefs, parts: evaluated };
          }
          if (g2) {
            return { ok: false, reason: evaluated.find(r => !r.ok)?.reason || 'repair_kind', refs: [], subParts: parts, subEvaluated: evaluated };
          }
        }
        return { ok: false, reason: 'repair_structure', refs: [] };
      };

      const resolvedPrefixEnd = () => {
        let r = 0;
        while (r < slots.length && (slots[r].state === 'ready' || slots[r].state === 'omitted')) r++;
        return r;
      };

      const toSlotRecords = limit => slots.slice(0, limit).map(slot => ({
        slotIndex: slot.i,
        raw: slot.raw,
        omitted: slot.state === 'omitted' || !!slot.secondFailed,
        omittedKind: slot.missingOffer ? 'offer' : (slot.initial.kind || 'body'),
        parts: (slot.state === 'omitted' || slot.secondFailed) ? [] : (slot.finalParts || []),
        ...(f3 ? { seamPending: !!j1 && isSlotAffectedForSeam(slot, null) } : {}), // ORDER CC7, cure F3: a seam is still due for this slot
      }));

      const emitRenderedPart = part => {
        const sep = emittedOutputs.length > 0 ? '\n\n' : '';
        if (wire.delta(sep + part) === false) return false;
        if (trace.firstReleaseMs === null) trace.firstReleaseMs = elapsed(requestStartedAt);
        emittedOutputs.push(part);
        if (!finalizeBrokenStream) {
          closeBrokenTail = (prefix, recovering = false) => {
            let body = prefix;
            if (String(env?.BRAIND2_P2_04 ?? '').trim().toLowerCase() !== 'off' && truncatedMark && !body.includes(truncatedMark.trim())) body += truncatedMark;
            const disclosure = disclosureFor(body);
            if (disclosure) body += '\n\n' + disclosure;
            const referral = referralKind && (savedReferral || B1_REFERRAL_FALLBACK[referralKind]);
            if (referral && (!recovering || !body.includes(referral))) body += '\n\n' + referral;
            if (referralKind !== 'treatment') body = withPatientReferral(body, care, 'adult');
            body = withSuicideComfort(body, care);
            body = appendRemovedPersonAnswerNote(body, care, { hasReaderCard:true });
            if (body.length > prefix.length && !wire.dead && !signal?.aborted) wire.delta(body.slice(prefix.length));
            return body;
          };
          finalizeBrokenStream = reason => {
            if (activeRepairCount > 0 && repairWindowBegan !== null) {
              trace.repairMs += elapsed(repairWindowBegan);
              repairWindowBegan = null;
              activeRepairCount = 0;
            }
            const safeSlotLimit = resolvedPrefixEnd();
            for (let k = safeSlotLimit; k < slots.length; k++) {
              const s = slots[k];
              if (s.state !== 'ready' && s.state !== 'omitted') {
                s.secondFailed = true;
                s.state = 'omitted';
                s.entry.outcome = 'aborted_after_break';
              }
            }
            const recs = toSlotRecords(safeSlotLimit);
            const conn = timedCheck(() => connectCheckedParagraphs(recs, { dropDangling: true, streaming: false, j1, j2, j5, k1, mode, opened: registry.opened, question, reading, proofs }));
            for (let idx = emittedItemsCursor; idx < conn.paragraphs.length; idx++) {
              const p = conn.paragraphs[idx];
              if (p.kind === 'offer') continue;
              if (p.kind === 'referral') { if (!savedReferral) savedReferral = p.text; continue; }
              for (const ref of p.refs) seenRefs.add(ref);
              const rendered = timedCheck(() => renderParagraph(p, context, delivered));
              if (rendered) {
                const s2 = emittedOutputs.length > 0 ? '\n\n' : '';
                if (wire.delta(s2 + rendered) !== false) {
                  if (trace.firstReleaseMs === null) trace.firstReleaseMs = elapsed(requestStartedAt);
                  emittedOutputs.push(rendered);
                  recordCredits(p, conn.slotIndices[idx]);
                  noteGrade(p);
                }
              }
            }
            // ORDER CURE R6 (CC6), cure E1: the last section's sources, after its last paragraph
            const lastSources = flushSectionSources(context, delivered);
            if (lastSources && wire.delta((emittedOutputs.length > 0 ? '\n\n' : '') + lastSources) !== false) emittedOutputs.push(lastSources);
            const fullBody = closeBrokenTail(emittedOutputs.join('\n\n'));
            trace.checks = [];
            for (let k = 0; k < safeSlotLimit; k++) {
              const slot = slots[k];
              const rec = recs[k];
              if (slot.omittedOffer) {
                if (!slot.missingOffer) trace.omitted = (trace.omitted || 0) + 1;
                slot.entry.outcome = 'omitted_offer';
                slot.entry.refs = [];
              } else if (slot.state === 'omitted' || slot.secondFailed || rec?.omitted) {
                trace.omitted = (trace.omitted || 0) + 1;
                slot.entry.outcome = slot.initial.kind === 'heading' ? 'dropped_heading' : 'omitted';
                slot.entry.refs = [];
              } else {
                slot.entry.refs = [...new Set((slot.finalParts || []).flatMap(p => p.refs))];
              }
              trace.checks.push(slot.entry);
            }
            trace.partialBreakReason = reason;
            trace.cited = [...seenRefs];
            const rows = [...registry.opened.values()].map(s => ({ ...s.row, ref: s.ref, kind: s.kind, title: s.title, text: s.text }));
            const verseCards = (fullBody.match(/<verse\b/gu) || []).length;
            return { streamed: true, pieces: [], rows, cardCount: delivered.size + verseCards };
          };
        }
        return true;
      };

      const startRepairWorkers = () => {
        const needed = Math.min(4 - repairWorkerPromises.length, repairQueue.length);
        for (let w = 0; w < needed; w++) {
          const workerPromise = (async () => {
            while (repairQueue.length && !controller.signal.aborted && !repairFatalError) {
              const slot = repairQueue.shift();
              if (!slot || slot.state !== 'repairing') continue;
              beginRepairTiming();
              try {
                const isOfferSlot = slot.missingOffer || (wireClean && slot.initial.kind === 'offer');
                const prompt = repairRequest({ index: slot.i, question, paragraph: slot.raw,
                  before: rawParagraphs[slot.i - 1] || '', after: rawParagraphs[slot.i + 1] || '',
                  reason: slot.initial.reason, sources, proofs: proofNotes, offer: isOfferSlot, stage: 1, env });
                const again = h5Take() ? await ask('repair', userTurn(history, prompt), false) : h5Refused('repair', slot.i); // ORDER CC8, rule H5
                if (again.stop_reason !== 'end_turn' && again.stop_reason !== 'provider_refused' && !g2) fail('repair_incomplete');
                const revised = again.stop_reason === 'end_turn' ? textOf(again) : '';
                slot.revised = revised;
                if (j3 && revised) await ensureProofsForText(revised);
                phase = 'checks';
                const rev = again.stop_reason === 'end_turn'
                  ? timedCheck(() => evaluateRevisedStream(slot, revised))
                  : h5NotEnded(again);
                slot.entry.outcome = 'rewritten';
                if (again.stop_reason === 'provider_refused') {
                  slot.entry.second = 'provider_refused';
                  if (!cc8KeepPart(slot)) {
                    slot.omittedOffer = isOfferSlot;
                    slot.secondFailed = true;
                    slot.state = 'omitted';
                  }
                } else if (isOfferSlot && (!rev.ok || rev.kind !== 'offer')) {
                  if (!g2) fail('missing_offer');
                  slot.entry.second = rev.reason || 'invalid_offer';
                  slot.entry.outcome = 'omitted_offer';
                  slot.omittedOffer = true;
                  slot.secondFailed = true;
                  slot.state = 'omitted';
                } else if (rev.ok) {
                  slot.finalParts = rev.parts;
                  slot.state = 'ready';
                } else if (g2 && !isOfferSlot && rev.subParts && rev.subEvaluated && rev.subEvaluated.some(r => r.ok && (r.kind === 'body' || r.kind === 'heading'))) {
                  const merged = [];
                  for (let m = 0; m < rev.subParts.length; m++) {
                    const subRaw = rev.subParts[m];
                    const subRes = rev.subEvaluated[m];
                    if (subRes.ok && (subRes.kind === 'body' || subRes.kind === 'heading')) {
                      merged.push(subRes);
                    } else {
                      const narrowSubPrompt = repairRequest({ index: slot.i, question, paragraph: subRaw,
                        before: m > 0 ? rev.subParts[m - 1] : (rawParagraphs[slot.i - 1] || ''),
                        after: m + 1 < rev.subParts.length ? rev.subParts[m + 1] : (rawParagraphs[slot.i + 1] || ''),
                        reason: subRes.reason || 'repair_kind', sources, proofs: proofNotes, offer: false, stage: 2, env });
                      const narrowSubAgain = h5Take() ? await ask('repair', userTurn(history, narrowSubPrompt), false) : h5Refused('repair', slot.i); // ORDER CC8, rule H5
                      if (narrowSubAgain.stop_reason !== 'end_turn' && !g2) fail('repair_incomplete');
                      const narrowSubText = narrowSubAgain.stop_reason === 'end_turn' ? textOf(narrowSubAgain) : '';
                      if (j3 && narrowSubText) await ensureProofsForText(narrowSubText);
                      phase = 'checks';
                      const subRev2 = narrowSubAgain.stop_reason === 'end_turn'
                        ? timedCheck(() => evaluateRevisedStream({ ...slot, initial: { ...slot.initial, kind: subRes.kind === 'heading' ? 'heading' : 'body' } }, narrowSubText))
                        : h5NotEnded(narrowSubAgain);
                      if (subRev2.ok) merged.push(...subRev2.parts);
                      else if (subRev2.subEvaluated) {
                        for (const r2 of subRev2.subEvaluated) if (r2.ok && (r2.kind === 'body' || r2.kind === 'heading')) merged.push(r2);
                      }
                    }
                  }
                  const wantedKind = slot.initial.kind || 'body';
                  if (merged.length && (wantedKind === 'heading' || merged.some(p => p.kind === 'body'))) {
                    slot.finalParts = merged;
                    slot.entry.second = rev.reason;
                    slot.entry.outcome = 'rewritten';
                    slot.state = 'ready';
                  } else {
                    slot.entry.second = rev.reason;
                    if (!cc8KeepPart(slot)) { // ORDER CC8, rule H4
                      slot.secondFailed = true;
                      slot.state = 'omitted';
                    }
                  }
                } else {
                  slot.entry.second = rev.reason;
                  if (!isOfferSlot) {
                    const stage2Paragraph = slot.raw + (revised && !/\[\[\d+\]\]/u.test(slot.raw) ? '\n' + (revised.match(/\[\[\d+\]\]/gu) || []).join(' ') : '');
                    const narrowPrompt = repairRequest({ index: slot.i, question, paragraph: stage2Paragraph,
                      before: rawParagraphs[slot.i - 1] || '', after: rawParagraphs[slot.i + 1] || '',
                      reason: rev.reason || slot.initial.reason, sources, proofs: proofNotes, offer: false, stage: 2, env });
                    const narrowAgain = h5Take() ? await ask('repair', userTurn(history, narrowPrompt), false) : h5Refused('repair', slot.i); // ORDER CC8, rule H5
                    if (narrowAgain.stop_reason !== 'end_turn' && narrowAgain.stop_reason !== 'provider_refused' && !g2) fail('repair_incomplete');
                    const narrowRevised = narrowAgain.stop_reason === 'end_turn' ? textOf(narrowAgain) : '';
                    slot.narrowRevised = narrowRevised;
                    if (j3 && narrowRevised) await ensureProofsForText(narrowRevised);
                    phase = 'checks';
                    const rev2 = narrowAgain.stop_reason === 'end_turn'
                      ? timedCheck(() => evaluateRevisedStream(slot, narrowRevised))
                      : h5NotEnded(narrowAgain);
                    if (rev2.ok) {
                      slot.finalParts = rev2.parts;
                      slot.entry.outcome = 'rewritten_narrow';
                      slot.state = 'ready';
                    } else if (g2 && rev2.subEvaluated) {
                      const kept2 = rev2.subEvaluated.filter(r => r.ok && (r.kind === 'body' || r.kind === 'heading'));
                      const wantedKind = slot.initial.kind || 'body';
                      if (kept2.length && (wantedKind === 'heading' || kept2.some(p => p.kind === 'body'))) {
                        slot.finalParts = kept2;
                        slot.entry.outcome = 'rewritten_narrow';
                        slot.state = 'ready';
                      } else {
                        slot.entry.third = rev2.reason;
                        if (!cc8KeepPart(slot)) { // ORDER CC8, rule H4
                          slot.secondFailed = true;
                          slot.state = 'omitted';
                        }
                      }
                    } else {
                      slot.entry.third = rev2.reason;
                      if (!cc8KeepPart(slot)) { // ORDER CC8, rule H4
                        slot.secondFailed = true;
                        slot.state = 'omitted';
                      }
                    }
                  } else {
                    slot.secondFailed = true;
                    slot.state = 'omitted';
                  }
                }
              } catch (err) {
                repairFatalError = err;
              } finally {
                endRepairTiming();
              }
              requestFlush();
            }
          })().finally(() => {
            const idx = repairWorkerPromises.indexOf(workerPromise);
            if (idx >= 0) repairWorkerPromises.splice(idx, 1);
          });
          repairWorkerPromises.push(workerPromise);
        }
      };

      const tryResolveWaitingHeadings = () => {
        tryResolveWaitingViews(); // ORDER CURE R6 (CC6), cure E7
        for (const slot of slots) {
          if (slot.state !== 'waiting_section') continue;
          const r = headingRank(slot.raw);
          let sectionClosed = writeFinished;
          let hasUnresolvedBody = false;
          let hasReadyBody = false;
          const secRefs = [];
          for (let j = slot.i + 1; j < slots.length; j++) {
            const s = slots[j];
            if (s.missingOffer || s.omittedOffer || s.initial.kind === 'offer') continue;
            if (s.initial.kind === 'heading' && headingRank(s.raw) <= r) { sectionClosed = true; break; }
            if (s.state === 'repairing' || s.state === 'waiting_section' || s.state === 'waiting_views' || s.state === 'proving') hasUnresolvedBody = true;
            if (s.state === 'ready') {
              for (const p of (s.finalParts || [])) {
                if (p.kind === 'body') {
                  hasReadyBody = true;
                  for (const ref of p.refs) if (!secRefs.includes(ref)) secRefs.push(ref);
                }
              }
            }
          }
          if (secRefs.length > 0) {
            const backed = timedCheck(() => checkSectionHeading(slot.raw, secRefs, context));
            if (backed.ok) {
              slot.initial = backed;
              slot.entry.initial = 'passed';
              slot.finalParts = [backed];
              slot.state = 'ready';
              continue;
            }
          }
          if (sectionClosed && !hasUnresolvedBody) {
            if (!hasReadyBody) {
              slot.secondFailed = true;
              slot.state = 'omitted';
            } else {
              slot.state = 'repairing';
              trace.rewritten++;
              repairQueue.push(slot);
              startRepairWorkers();
            }
          }
        }
      };

      async function pumpFlush(isFinal = false) {
        if (flushing) { flushRequested = true; return; }
        flushing = true;
        try {
          while (true) {
            flushRequested = false;
            tryResolveWaitingHeadings();
            if (repairFatalError || controller.signal.aborted) break;
            const R = resolvedPrefixEnd();
            if (R === 0 && !isFinal) break;
            e8TrimRepeats(slots, R, s => s.state === 'omitted' || !!s.secondFailed); // ORDER CURE R6 (CC6), cure E8 (#13)
            const e8LeadHold = e8LeadIns(slots, R, s => s.state === 'omitted' || !!s.secondFailed, // ORDER CURE R6 (CC6), cure E8 (#9)
              isFinal && writeFinished && repairWorkerPromises.length === 0 && repairQueue.length === 0 && R === slots.length, emittedSlots);
            let recs = toSlotRecords(R);
            let conn = timedCheck(() => connectCheckedParagraphs(recs, { dropDangling: false, streaming: !isFinal, j1, j2, j5, k1, f3, mode, opened: registry.opened, question, reading, proofs, emittedSlots }));
            const nextDangling = conn.danglingSlotIndices.find(dIdx => !danglingTried.has(dIdx) && !emittedSlots.has(dIdx));
            if (nextDangling !== undefined && !controller.signal.aborted && !repairFatalError) {
              danglingTried.add(nextDangling);
              const dReason = conn.danglingReasons?.get(nextDangling) || 'dangling_reference';
              const dSlot = slots.find(s => s.i === nextDangling);
              if (dSlot) {
                beginRepairTiming();
                try {
                  const currentText = (dSlot.finalParts || []).map(p => p.text).join('\n\n') || dSlot.raw;
                  let beforeText = '';
                  for (let pIdx = dSlot.i - 1; pIdx >= 0; pIdx--) {
                    const ps = slots[pIdx];
                    if (ps && !ps.secondFailed && ps.state === 'ready' && (ps.finalParts || []).length) {
                      beforeText = ps.finalParts.map(p => p.text).join('\n\n');
                      break;
                    }
                  }
                  const connPrompt = repairRequest({ index: dSlot.i, question, paragraph: currentText,
                    before: beforeText, after: rawParagraphs[dSlot.i + 1] || '',
                    reason: dReason, sources, proofs: proofNotes, offer: false, stage: 2, env,
                    ...(f3 && conn.f3Also?.has(nextDangling) ? { alsoF3: conn.f3Also.get(nextDangling) } : {}) }); // ORDER CC7, cure F3
                  const connAgain = h5Take() ? await ask('repair', userTurn(history, connPrompt), false) : h5Refused('repair', dSlot.i); // ORDER CC8, rule H5
                  if (connAgain.stop_reason !== 'end_turn' && connAgain.stop_reason !== 'provider_refused' && !g2) fail('repair_incomplete');
                  const connRevised = connAgain.stop_reason === 'end_turn' ? textOf(connAgain) : '';
                  if (j3 && connRevised) await ensureProofsForText(connRevised);
                  phase = 'checks';
                  const connRev = connAgain.stop_reason === 'end_turn'
                    ? timedCheck(() => evaluateRevisedStream(dSlot, connRevised))
                    : h5NotEnded(connAgain);
                  // ORDER CC7, cure F3: the asks and what came of them
                  if (F3_REASONS.has(dReason) && connAgain.stop_reason !== 'repair_budget') { const o = connRev.ok ? 'rewritten' : 'kept'; trace.f3 = { ...(trace.f3 || {}), [dReason]: ((trace.f3 || {})[dReason] || 0) + 1, [o]: ((trace.f3 || {})[o] || 0) + 1 }; }
                  else if (f3 && conn.f3Also?.has(nextDangling)) trace.f3 = { ...(trace.f3 || {}), joined: ((trace.f3 || {}).joined || 0) + 1 };
                  if (connRev.ok) {
                    dSlot.finalParts = connRev.parts;
                    dSlot.entry.outcome = 'rewritten_connected';
                    dSlot.state = 'ready';
                    dSlot.seamDone = F3_REASONS.has(dReason); // ORDER CC7, cure F3: an opening the writer repaired reopens no seam
                  } else if (!F3_REASONS.has(dReason) && dReason !== 'dangling_opening' && dReason !== 'view_missing_evidence' && dReason !== 'grade_lead_required' && dReason !== 'asked_school_unnamed') {
                    if (connAgain.stop_reason !== 'provider_refused' || !cc8KeepPart(dSlot)) {
                      dSlot.secondFailed = true;
                      dSlot.state = 'omitted';
                      dSlot.seamDone = false;
                    }
                  }
                } catch (err) {
                  repairFatalError = err;
                } finally {
                  endRepairTiming();
                }
                continue;
              }
            }
            if (conn.danglingSlotIndices.length > 0) {
              recs = toSlotRecords(R);
              conn = timedCheck(() => connectCheckedParagraphs(recs, { dropDangling: true, streaming: !isFinal, j1, j2, j5, k1, f3, mode, opened: registry.opened, question, reading, proofs, emittedSlots }));
              if (j2 && conn.droppedSlotIndices?.length) {
                for (const dropIdx of conn.droppedSlotIndices) {
                  const dropSlot = slots[dropIdx];
                  if (dropSlot && !dropSlot.secondFailed) {
                    dropSlot.secondFailed = true;
                    dropSlot.state = 'omitted';
                    dropSlot.seamDone = false;
                  }
                }
                recs = toSlotRecords(R);
              }
            }
            let seamHoldSlot = -1;
            if (j1 && !controller.signal.aborted && !repairFatalError) {
              try {
                const f3Unsettled = f3 ? slots.slice(0, R).filter(s => !s.seamDone).length : 0; // ORDER CC7, cure F3
                const seamStep = await runOneSeamStep(slots, recs, R, emittedSlots, seamTried, isFinal && writeFinished && repairWorkerPromises.length === 0 && repairQueue.length === 0);
                if (seamStep.ran) continue;
                // ORDER CC7, cure F3: the seam step settled a paragraph without a seam (it marked it done): its opening is read again before
                // it is released. Bounded: each pass needs a paragraph to go from unsettled to settled.
                if (f3 && slots.slice(0, R).filter(s => !s.seamDone).length < f3Unsettled) continue;
                seamHoldSlot = seamStep.holdFromSlot;
              } catch (err) {
                repairFatalError = err;
                break;
              }
            }
            if (e8LeadHold >= 0 && (seamHoldSlot < 0 || e8LeadHold < seamHoldSlot)) seamHoldSlot = e8LeadHold; // ORDER CURE R6 (CC6), cure E8 (#9)
            if (isFinal) break;
            const items = conn.paragraphs;
            let safeEnd = conn.safePrefixCount;
            if (seamHoldSlot >= 0 && Array.isArray(conn.slotIndices)) {
              for (let k = 0; k < safeEnd; k++) {
                if (conn.slotIndices[k] >= seamHoldSlot) { safeEnd = k; break; }
              }
              while (safeEnd > 0 && items[safeEnd - 1].kind === 'heading') safeEnd--;
            }
            if (safeEnd > emittedItemsCursor) {
              if (emittedOutputs.length === 0) {
                if (asked) break;
                const bodyItems = items.slice(0, safeEnd).filter(p => p.kind === 'body');
                if (!bodyItems.length || bodyItems.every(p => p.absence || isPureDisputeFraming(p.text, { k1, opened: registry.opened, refs: p.refs, streamingOpening: true }))) break;
                if (g2) {
                  const earlyOmitted = slots.slice(0, R)
                    .filter((s, k) => (s.state === 'omitted' || s.secondFailed || recs[k]?.omitted) && !s.omittedOffer)
                    .map(s => ({ i: s.i, raw: s.raw, missingOffer: s.missingOffer, kind: s.initial.kind || 'body' }));
                  if (earlyOmitted.some(s => s.kind !== 'heading')) {
                    const earlyRefs = new Set(items.slice(0, safeEnd).flatMap(p => p.refs || []));
                    if (!answerCoversQuestion({ checked: items.slice(0, safeEnd), omittedSlots: earlyOmitted, seenRefs: earlyRefs, proofs, question, reading, k3 }).ok) {
                      break;
                    }
                  }
                }
              }
              for (let idx = emittedItemsCursor; idx < safeEnd; idx++) {
                const p = items[idx];
                for (const ref of p.refs) seenRefs.add(ref);
                const part = timedCheck(() => renderParagraph(p, context, delivered));
                if (!part) {
                  if (!emittedOutputs.length) fail('source_render');
                  continue;
                }
                if (!emitRenderedPart(part)) break;
                recordCredits(p, conn.slotIndices[idx]);
                noteGrade(p);
                if (Array.isArray(conn.slotIndices) && conn.slotIndices[idx] !== undefined) emittedSlots.add(conn.slotIndices[idx]);
              }
              emittedItemsCursor = safeEnd;
            }
            if (!flushRequested) break;
          }
        } finally {
          flushing = false;
        }
      }

      let activePumpPromise = Promise.resolve();
      function requestFlush() {
        activePumpPromise = activePumpPromise.then(() => pumpFlush(false)).catch(err => {
          if (!repairFatalError) repairFatalError = err;
        });
      }

      const hasOpenLegacyTag = seg => {
        const hOpen = (seg.match(/<hadith\b/giu) || []).length;
        const hClose = (seg.match(/<\/hadith>/giu) || []).length;
        if (hOpen > hClose) return true;
        const sOpen = (seg.match(/<suggestions\b/giu) || []).length;
        const sClose = (seg.match(/<\/suggestions>/giu) || []).length;
        return sOpen > sClose;
      };

      const addStreamSlot = raw => {
        if (!raw) return;
        if (slots.length > 0) {
          const prev = slots[slots.length - 1];
          if (prev.initial.kind === 'offer' && !prev.omittedOffer) {
            if (!g2) { offerPositionFatal = true; return; }
            prev.omittedOffer = true;
            prev.secondFailed = true;
            prev.state = 'omitted';
            prev.entry.initial = 'offer_position';
            prev.entry.outcome = 'omitted_offer';
            prev.finalParts = [];
          }
        }
        const i = slots.length;
        rawParagraphs.push(raw);
        trace.paragraphs = rawParagraphs.length;
        // what a slot that waited (for a hadith's proof, or -- ORDER CC8, rule H2 -- for a verse to be opened) does once its first check is known
        const settleProved = (slot, first) => {
          const anchored = cc8Anchor(first, raw); // ORDER CC8, rules H1, H2
          if (anchored) { slot.raw = anchored.raw; rawParagraphs[i] = anchored.raw; }
          const initial = e7Initial(anchored ? anchored.result : first, i);
          slot.initial = initial;
          if (initial.kind === 'offer' && mode !== 'scholar') {
            if (!g2) { offerPositionFatal = true; return; }
            slot.state = 'omitted';
            slot.omittedOffer = true;
            slot.secondFailed = true;
            slot.entry.initial = 'offer_position';
            slot.entry.outcome = 'omitted_offer';
            slot.finalParts = [];
            requestFlush();
            return;
          }
          Object.assign(slot.entry, initialDisposition(initial));
          if (anchored) cc8AnchorEntry(slot.entry, first, anchored, initial.ok); // ORDER CC8, rule H1
          slot.finalParts = initial.ok ? [initial] : null;
          slot.state = initial.ok ? (initial.e7Pending ? 'waiting_views' : 'ready') : (initial.kind === 'heading' && initial.reason === 'citation_required' ? 'waiting_section' : 'repairing');
          if (slot.state === 'repairing') {
            trace.rewritten++;
            repairQueue.push(slot);
            startRepairWorkers();
          }
          requestFlush();
        };
        const missingMatns = j3 && typeof registry.lookupProof === 'function' ? unprovedNarrationMatns(raw, proofs, env, registry.opened) : [];
        if (missingMatns.length > 0) {
          const slot = {
            i, raw,
            state: 'proving',
            missingOffer: false, omittedOffer: false, secondFailed: false,
            initial: { ok: false, kind: 'body', reason: 'proving', refs: [] },
            entry: { index: i + 1, initial: 'proving', outcome: 'passed' },
            finalParts: null,
          };
          slots.push(slot);
          let provePromise;
          provePromise = Promise.all(missingMatns.map(m => registry.lookupProof(m)))
            .then(() => {
              syncProofNotes();
              if (controller.signal.aborted) return;
              phase = 'checks';
              const first = timedCheck(() => check(raw));
              const need = cc8VersesNeeded(first, raw); // ORDER CC8, rule H2
              if (!need.length) return settleProved(slot, first);
              return cc8OpenVerses(need).then(() => { if (!controller.signal.aborted) settleProved(slot, first); });
            })
            .catch(err => {
              if (!repairFatalError) repairFatalError = err;
            })
            .finally(() => {
              const idx = repairWorkerPromises.indexOf(provePromise);
              if (idx >= 0) repairWorkerPromises.splice(idx, 1);
            });
          repairWorkerPromises.push(provePromise);
          return;
        }
        phase = 'checks';
        const first = timedCheck(() => check(raw));
        const need = cc8VersesNeeded(first, raw); // ORDER CC8, rule H2
        if (need.length) {
          // the slot waits, as a slot whose hadith is being proved waits, while the registry opens the verse
          const slot = { i, raw, state: 'proving', missingOffer: false, omittedOffer: false, secondFailed: false,
            initial: { ok: false, kind: 'body', reason: 'proving', refs: [] },
            entry: { index: i + 1, initial: 'proving', outcome: 'passed' }, finalParts: null };
          slots.push(slot);
          let openPromise;
          openPromise = cc8OpenVerses(need)
            .then(() => { if (!controller.signal.aborted) { phase = 'checks'; settleProved(slot, first); } })
            .catch(err => { if (!repairFatalError) repairFatalError = err; })
            .finally(() => { const idx = repairWorkerPromises.indexOf(openPromise); if (idx >= 0) repairWorkerPromises.splice(idx, 1); });
          repairWorkerPromises.push(openPromise);
          return;
        }
        const anchored = cc8Anchor(first, raw); // ORDER CC8, rules H1, H2
        if (anchored) { raw = anchored.raw; rawParagraphs[i] = raw; }
        const initial = e7Initial(anchored ? anchored.result : first, i);
        if (initial.kind === 'offer' && mode !== 'scholar') {
          if (!g2) { offerPositionFatal = true; return; }
          slots.push({ i, raw, state: 'omitted', missingOffer: false, omittedOffer: true, secondFailed: true,
            initial: { ok: false, kind: 'offer', reason: 'offer_position', refs: [] },
            entry: { index: i + 1, initial: 'offer_position', outcome: 'omitted_offer' }, finalParts: [] });
          requestFlush();
          return;
        }
        const slot = {
          i, raw,
          state: initial.ok ? (initial.e7Pending ? 'waiting_views' : 'ready') : (initial.kind === 'heading' && initial.reason === 'citation_required' ? 'waiting_section' : 'repairing'),
          missingOffer: false, omittedOffer: false, secondFailed: false,
          initial,
          entry: { index: i + 1, ...initialDisposition(initial) },
          finalParts: initial.ok ? [initial] : null,
        };
        if (anchored) cc8AnchorEntry(slot.entry, first, anchored, initial.ok); // ORDER CC8, rule H1
        slots.push(slot);
        if (slot.state === 'repairing') {
          trace.rewritten++;
          repairQueue.push(slot);
          startRepairWorkers();
        }
        requestFlush();
      };

      const cutStreamParagraphs = flushAll => {
        if (!streamAcc) return;
        if (streamAcc.includes('@@EZIK_NOT_COVERED@@')) { notCoveredSeen = true; return; }
        let expanded = streamAcc.replace(/^([ \t]*#{1,6}[ \t]+[^\n]*)\n/gmu, '\n\n$1\n\n');
        if (flushAll) expanded = expanded.replace(/^([ \t]*#{1,6}[ \t]+[^\n]*)$/gmu, '\n\n$1\n\n');
        const segs = expanded.split(/\n[ \t]*\n/gu);
        const limit = flushAll ? segs.length : segs.length - 1;
        let stoppedAt = -1;
        for (let idx = 0; idx < limit; idx++) {
          const seg = segs[idx];
          if (!seg || !seg.trim()) continue;
          if (!flushAll && wireClean && hasOpenLegacyTag(seg)) {
            stoppedAt = idx;
            break;
          }
          for (const p of paragraphsOf(seg, wireClean)) {
            addStreamSlot(p);
          }
        }
        if (stoppedAt >= 0) streamAcc = segs.slice(stoppedAt).join('\n\n');
        else streamAcc = flushAll ? '' : (segs[segs.length - 1] || '');
      };

      const written = await ask('write', userTurn(history, writeRequest(question, sources, proofNotes, notes)), false, delta => {
        const cleanDelta = String(delta || '').replace(/\r\n?/gu, '\n');
        streamedRaw += cleanDelta;
        streamAcc += cleanDelta;
        cutStreamParagraphs(false);
      });
      if (written.stop_reason !== 'end_turn') fail('write_incomplete');
      const fullDraft = textOf(written).replace(/\r\n?/gu, '\n');
      if (!fullDraft || notCoveredSeen || fullDraft.includes('@@EZIK_NOT_COVERED@@')) fail('insufficient_evidence');
      if (fullDraft.length > streamedRaw.length && fullDraft.startsWith(streamedRaw)) {
        streamAcc += fullDraft.slice(streamedRaw.length);
      } else if (!streamedRaw) {
        streamAcc = fullDraft;
      }
      cutStreamParagraphs(true);
      if (offerPositionFatal) fail('offer_position');
      if (!rawParagraphs.length || rawParagraphs.length > 96) fail('paragraph_structure');

      const hasValidOffer = slots.some((s, idx) => idx === rawParagraphs.length - 1 && s.initial.kind === 'offer' && s.initial.ok && !s.omittedOffer);
      const hadOfferSlot = wireClean && slots.some((s, idx) => idx === rawParagraphs.length - 1 && s.initial.kind === 'offer' && !s.omittedOffer);
      if (mode === 'scholar' && !hasValidOffer && !hadOfferSlot) {
        const offerSlot = {
          i: rawParagraphs.length, raw: '', state: 'repairing', missingOffer: true, omittedOffer: false, secondFailed: false,
          initial: { ok: false, reason: 'missing_offer', refs: [] },
          entry: { index: rawParagraphs.length + 1, initial: 'missing_offer', outcome: 'passed' }, finalParts: null,
        };
        slots.push(offerSlot);
        trace.rewritten++;
        repairQueue.push(offerSlot);
        startRepairWorkers();
      }
      writeFinished = true;
      tryResolveWaitingHeadings();
      while (repairWorkerPromises.length > 0 || repairQueue.length > 0) {
        if (repairFatalError) throw repairFatalError;
        if (controller.signal.aborted) fail(signal?.aborted ? 'client_abort' : 'deadline');
        if (repairQueue.length > 0) startRepairWorkers();
        await Promise.all([...repairWorkerPromises]);
        tryResolveWaitingHeadings();
      }
      await activePumpPromise;
      await pumpFlush(true);
      if (repairFatalError) throw repairFatalError;
      if (controller.signal.aborted) fail(signal?.aborted ? 'client_abort' : 'deadline');

      const finalRecs = toSlotRecords(slots.length);
      const finalConnected = timedCheck(() => connectCheckedParagraphs(finalRecs, { dropDangling: true, streaming: false, j1, j2, j5, k1, mode, opened: registry.opened, question, reading, proofs, emittedSlots }));
      const finalChecked = finalConnected.paragraphs;
      for (const p of finalChecked) for (const ref of p.refs) seenRefs.add(ref);

      trace.checks = [];
      for (let k = 0; k < slots.length; k++) {
        const slot = slots[k];
        const rec = finalRecs[k];
        if (slot.omittedOffer) {
          if (!slot.missingOffer) trace.omitted = (trace.omitted || 0) + 1;
          slot.entry.outcome = 'omitted_offer';
          slot.entry.refs = [];
        } else if (slot.state === 'omitted' || slot.secondFailed || rec?.omitted) {
          trace.omitted = (trace.omitted || 0) + 1;
          slot.entry.outcome = slot.initial.kind === 'heading' ? 'dropped_heading' : 'omitted';
          slot.entry.refs = [];
        } else {
          slot.entry.refs = [...new Set((slot.finalParts || []).flatMap(p => p.refs))];
        }
        trace.checks.push(slot.entry);
      }
      // ORDER CC8, rule H4: how many kept parts stand in the answer (a kept part can still go for its place: a repeat, a dropped section)
      if (trace.h4) trace.h4.shown = slots.filter(s => s.entry.outcome === 'kept_part' && (finalConnected.slotIndices || []).includes(s.i)).length;

      if (emittedOutputs.length === 0) {
        if ((!seenRefs.size && !proofs.length) || !finalChecked.some(p => p.kind === 'body')) fail('no_supported_body');
        if (finalChecked.some((p, i) => p.kind === 'heading' && !['heading', 'body'].includes(finalChecked[i + 1]?.kind))) fail('dangling_heading');
        if (g2) {
          const omittedMeta = slots
            .filter((slot, k) => (slot.state === 'omitted' || slot.secondFailed || finalRecs[k]?.omitted) && !slot.omittedOffer)
            .map(slot => ({ i: slot.i, raw: slot.raw, missingOffer: slot.missingOffer, kind: slot.initial.kind || 'body' }));
          const coverage = timedCheck(() => answerCoversQuestion({ checked: finalChecked, omittedSlots: omittedMeta, seenRefs, proofs, question, reading, k3 }));
          if (!coverage.ok) fail(coverage.reason);
        }
      }

      const pendingOutputs = [];
      const pendingParagraphs = [];
      for (let idx = emittedItemsCursor; idx < finalChecked.length; idx++) {
        const p = finalChecked[idx];
        if (p.kind === 'offer') { if (mode !== 'scholar' && !g2) fail('offer_position'); savedOffer = p.text; continue; }
        if (p.kind === 'referral') { if (savedReferral && !emittedOutputs.length) fail('referral_structure'); savedReferral = p.text; continue; }
        const part = timedCheck(() => renderParagraph(p, context, delivered));
        if (!part) { if (!emittedOutputs.length) fail('source_render'); continue; }
        pendingOutputs.push(part);
        pendingParagraphs.push({ p, slot: finalConnected.slotIndices[idx] });
      }
      // ORDER CURE R6 (CC6), cure E1: the last section's sources, after its last paragraph and before the server's tails
      const lastSectionSources = flushSectionSources(context, delivered);
      if (lastSectionSources) pendingOutputs.push(lastSectionSources);

      const allOutputs = [...emittedOutputs, ...pendingOutputs];
      const paragraphsText = allOutputs.join('\n\n');
      if (emittedOutputs.length === 0 && asked && !requestedIdentityRespected(paragraphsText, asked).respected) fail('requested_identity');

      for (const [idx,part] of pendingOutputs.entries()) {
        if (!emitRenderedPart(part)) break;
        const pending = pendingParagraphs[idx];
        if (pending) {
          recordCredits(pending.p, pending.slot);
          noteGrade(pending.p);
        }
      }

      let body = paragraphsText;
      // ORDER CURE R6 (CC6), cure E9 (#14): a dispute whose cause no page read states is said so plainly, after the answer's sources
      if (e9 && mode === 'scholar' && e9CauseNotStatedNeeded({ items: finalChecked, shownText: paragraphsText, opened: registry.opened, notes })) {
        body += '\n\n' + E9_CAUSE_NOT_STATED;
        trace.e9 = { ...(trace.e9 || {}), causeNotStated: 1 };
      }
      const disclosure = disclosureFor(body);
      if (disclosure) body += '\n\n' + disclosure;
      if (referralKind) body += '\n\n' + (savedReferral || B1_REFERRAL_FALLBACK[referralKind]);
      if (referralKind !== 'treatment') body = withPatientReferral(body, care, 'adult');
      body = withSuicideComfort(body, care);
      body = appendRemovedPersonAnswerNote(body, care, { hasReaderCard: true });
      if (savedOffer) body += '\n\n' + savedOffer;
      if (body.length > paragraphsText.length && !wire.dead && !signal?.aborted) {
        if (wire.delta(body.slice(paragraphsText.length)) !== false && trace.firstReleaseMs === null) {
          trace.firstReleaseMs = elapsed(requestStartedAt);
        }
      }
      trace.cited = [...seenRefs];
      const rows = [...registry.opened.values()].map(s => ({ ...s.row, ref: s.ref, kind: s.kind, title: s.title, text: s.text }));
      const verseCards = (body.match(/<verse\b/gu) || []).length;
      return { streamed: true, pieces: [], rows, cardCount: delivered.size + verseCards };
    }

    const written = await ask('write', userTurn(history, writeRequest(question, sources, proofNotes, notes)), false);
    if (written.stop_reason !== 'end_turn') fail('write_incomplete');
    const draft = textOf(written);
    if (!draft || draft.includes('@@EZIK_NOT_COVERED@@')) fail('insufficient_evidence');
    const paragraphs = paragraphsOf(draft, wireClean);
    if (!paragraphs.length || paragraphs.length > 96) fail('paragraph_structure');
    trace.paragraphs = paragraphs.length;
    const checked = [];
    const proofSlots = new Map();
    const seenRefs = new Set();
    let hasOffer = false;
    if (checksOn) {
      const slots = [];
      for (let i = 0; i < paragraphs.length; i++) {
        const raw = paragraphs[i] || '';
        if (j3) await ensureProofsForText(raw);
        phase = 'checks';
        let initial = timedCheck(() => check(raw));
        if (initial.keptGradePart) paragraphs[i] = initial.keptGradePart;
        if (ruleE7On(env) && initial.ok && initial.kind !== 'offer') { // ORDER CURE R6 (CC6), cure E7: the whole draft is known here
          const r = e7NumberingAt(paragraphs, i, { complete: true });
          if (r.reason) { trace.e7 = { ...(trace.e7 || {}), [r.reason]: ((trace.e7 || {})[r.reason] || 0) + 1 }; initial = { ok: false, kind: initial.kind, reason: r.reason, refs: initial.refs }; }
        }
        if (initial.kind === 'offer' && (mode !== 'scholar' || i !== paragraphs.length - 1)) {
          if (!g2) fail('offer_position');
          slots.push({ i, raw, missingOffer: false, omittedOffer: true, secondFailed: true,
            initial: { ok: false, kind: 'offer', reason: 'offer_position', refs: [] },
            entry: { index: i + 1, initial: 'offer_position', outcome: 'omitted_offer' }, finalParts: [] });
          continue;
        }
        if (initial.ok && initial.kind === 'offer') hasOffer = true;
        slots.push({ i, raw, missingOffer: false, initial, entry: { index: i + 1, ...initialDisposition(initial) }, finalParts: initial.ok ? [initial] : null });
      }
      const hadOfferSlot = wireClean && slots.some((s, idx) => idx === paragraphs.length - 1 && s.initial.kind === 'offer');
      if (mode === 'scholar' && !hasOffer && !hadOfferSlot) {
        slots.push({ i: paragraphs.length, raw: '', missingOffer: true, initial: { ok: false, reason: 'missing_offer', refs: [] },
          entry: { index: paragraphs.length + 1, initial: 'missing_offer', outcome: 'passed' }, finalParts: null });
      }
      if (g1) {
        const sectionRefsForSlot = idx => {
          const r = headingRank(paragraphs[idx] || '');
          const refs = [];
          for (let j = idx + 1; j < slots.length; j++) {
            const s = slots[j];
            if (s.missingOffer || s.omittedOffer || s.initial.kind === 'offer') continue;
            if (s.initial.kind === 'heading' && headingRank(s.raw) <= r) break;
            for (const p of (s.finalParts || [])) {
              if (p.kind === 'body') for (const ref of p.refs) if (!refs.includes(ref)) refs.push(ref);
            }
          }
          return refs;
        };
        for (const slot of slots) {
          if (!slot.initial.ok && !slot.omittedOffer && slot.initial.kind === 'heading' && slot.initial.reason === 'citation_required') {
            const backed = timedCheck(() => checkSectionHeading(slot.raw, sectionRefsForSlot(slot.i), context));
            if (backed.ok) {
              slot.initial = backed;
              slot.entry.initial = 'passed';
              slot.finalParts = [backed];
            }
          }
        }
      }
      const failedSlots = slots.filter(s => !s.initial.ok && !s.omittedOffer);
      trace.rewritten = failedSlots.length;
      const echoesAfterSlot = (candidate, afterText) => {
        if (!candidate || !afterText) return false;
        if (candidate === afterText) return true;
        const fCand = candidate.replace(/[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/gu, '').split(/\s+/u).filter(Boolean);
        const fAfter = afterText.replace(/[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/gu, '').split(/\s+/u).filter(Boolean);
        return fCand.length >= 5 && fAfter.length >= 5 && fCand.slice(0, 5).join(' ') === fAfter.slice(0, 5).join(' ');
      };
      const collectSectionRefsFrom = (slotIdx, rank, extraBodyParts = []) => {
        const secRefs = [];
        for (const ep of extraBodyParts) {
          if (ep.ok && ep.kind === 'body') for (const ref of ep.refs) if (!secRefs.includes(ref)) secRefs.push(ref);
        }
        for (let j = slotIdx + 1; j < slots.length; j++) {
          const s = slots[j];
          if (s.missingOffer || s.omittedOffer || s.initial.kind === 'offer') continue;
          if (s.initial.kind === 'heading' && headingRank(s.raw) <= rank) break;
          for (const p of (s.finalParts || [])) if (p.kind === 'body') for (const ref of p.refs) if (!secRefs.includes(ref)) secRefs.push(ref);
        }
        return secRefs;
      };
      const splitRepairParts = (slot, revised) => {
        let parts = paragraphsOf(revised, wireClean);
        const beforeText = (paragraphs[slot.i - 1] || '').trim();
        const afterText = (paragraphs[slot.i + 1] || '').trim();
        if (parts.length > 1 && beforeText && parts[0] === beforeText) parts = parts.slice(1);
        if (g2 && parts.length > 1 && afterText) {
          if (parts[parts.length - 1] === afterText) parts = parts.slice(0, -1);
          else if (slot.initial.kind === 'heading' && headingRank(parts[0]) <= 4 && echoesAfterSlot(parts[parts.length - 1], afterText)) {
            parts = parts.slice(0, -1);
          }
        }
        return parts;
      };
      const evaluateRevised = (slot, revised) => {
        if (!revised) return { ok: false, reason: 'repair_structure', refs: [] };
        const parts = splitRepairParts(slot, revised);
        const wantedKind = slot.missingOffer ? 'offer' : slot.initial.kind || 'body';
        if (parts.length === 1) {
          let single = check(parts[0]);
          if (!single.ok && g1 && wantedKind === 'heading' && single.kind === 'heading' && single.reason === 'citation_required') {
            single = checkSectionHeading(parts[0], collectSectionRefsFrom(slot.i, headingRank(parts[0])), context);
          }
          const kindAllowed = single.kind === wantedKind || (g1 && wantedKind === 'heading' && single.kind === 'body');
          if (single.ok && !kindAllowed) return { ok: false, reason: 'repair_kind', refs: single.refs };
          return single.ok ? { ok: true, kind: single.kind, refs: single.refs, parts: [single] } : single;
        }
        if ((wantedKind === 'body' || (g1 && wantedKind === 'heading')) && parts.length >= 2 && parts.length <= (g2 ? 8 : 4)) {
          const evaluated = parts.map(p => check(p));
          if (g1) {
            for (let m = 0; m < evaluated.length; m++) {
              const r = evaluated[m];
              if (!r.ok && r.kind === 'heading' && r.reason === 'citation_required') {
                evaluated[m] = checkSectionHeading(parts[m], collectSectionRefsFrom(slot.i, headingRank(parts[m]), evaluated.slice(m + 1)), context);
              }
            }
          }
          const allowed = evaluated.every(r => r.ok && (r.kind === 'body' || r.kind === 'heading'))
            && (wantedKind === 'heading' || evaluated.some(r => r.kind === 'body'));
          if (allowed) {
            const allRefs = [...new Set(evaluated.flatMap(r => r.refs))];
            return { ok: true, kind: wantedKind, refs: allRefs, parts: evaluated };
          }
          if (g2) {
            return { ok: false, reason: evaluated.find(r => !r.ok)?.reason || 'repair_kind', refs: [], subParts: parts, subEvaluated: evaluated };
          }
        }
        return { ok: false, reason: 'repair_structure', refs: [] };
      };
      if (failedSlots.length) {
        const repairBegan = now();
        let cursor = 0;
        try {
          async function repairWorker() {
            while (cursor < failedSlots.length && !controller.signal.aborted) {
              const slot = failedSlots[cursor++];
              const isOfferSlot = slot.missingOffer || (wireClean && slot.initial.kind === 'offer');
              const prompt = repairRequest({ index: slot.i, question, paragraph: slot.raw,
                before: paragraphs[slot.i - 1] || '', after: paragraphs[slot.i + 1] || '',
                reason: slot.initial.reason, sources, proofs: proofNotes, offer: isOfferSlot, stage: 1, env });
              const again = await ask('repair', userTurn(history, prompt), false);
              if (again.stop_reason !== 'end_turn' && !g2) fail('repair_incomplete');
              const revised = again.stop_reason === 'end_turn' ? textOf(again) : '';
              slot.revised = revised;
              if (j3 && revised) await ensureProofsForText(revised);
              phase = 'checks';
              const rev = again.stop_reason === 'end_turn'
                ? timedCheck(() => evaluateRevised(slot, revised))
                : { ok: false, reason: 'repair_incomplete', refs: [] };
              slot.entry.outcome = 'rewritten';
              if (isOfferSlot && (!rev.ok || rev.kind !== 'offer')) {
                if (!g2) fail('missing_offer');
                slot.entry.second = rev.reason || 'invalid_offer';
                slot.entry.outcome = 'omitted_offer';
                slot.omittedOffer = true;
                slot.secondFailed = true;
                continue;
              }
              if (rev.ok) {
                slot.finalParts = rev.parts;
              } else if (g2 && g1 && !isOfferSlot && rev.subParts && rev.subEvaluated && rev.subEvaluated.some(r => r.ok && (r.kind === 'body' || r.kind === 'heading'))) {
                // Multi-paragraph repair with at least one passing paragraph: keep passing paragraphs and run narrow repair on failing ones
                const merged = [];
                for (let m = 0; m < rev.subParts.length; m++) {
                  const subRaw = rev.subParts[m];
                  const subRes = rev.subEvaluated[m];
                  if (subRes.ok && (subRes.kind === 'body' || subRes.kind === 'heading')) {
                    merged.push(subRes);
                  } else {
                    const narrowSubPrompt = repairRequest({ index: slot.i, question, paragraph: subRaw,
                      before: m > 0 ? rev.subParts[m - 1] : (paragraphs[slot.i - 1] || ''),
                      after: m + 1 < rev.subParts.length ? rev.subParts[m + 1] : (paragraphs[slot.i + 1] || ''),
                      reason: subRes.reason || 'repair_kind', sources, proofs: proofNotes, offer: false, stage: 2, env });
                    const narrowSubAgain = await ask('repair', userTurn(history, narrowSubPrompt), false);
                    if (narrowSubAgain.stop_reason !== 'end_turn' && !g2) fail('repair_incomplete');
                    const narrowSubText = narrowSubAgain.stop_reason === 'end_turn' ? textOf(narrowSubAgain) : '';
                    if (j3 && narrowSubText) await ensureProofsForText(narrowSubText);
                    phase = 'checks';
                    const subRev2 = narrowSubAgain.stop_reason === 'end_turn'
                      ? timedCheck(() => evaluateRevised({ ...slot, initial: { ...slot.initial, kind: subRes.kind === 'heading' ? 'heading' : 'body' } }, narrowSubText))
                      : { ok: false, reason: 'repair_incomplete', refs: [] };
                    if (subRev2.ok) merged.push(...subRev2.parts);
                    else if (subRev2.subEvaluated) {
                      for (const r2 of subRev2.subEvaluated) if (r2.ok && (r2.kind === 'body' || r2.kind === 'heading')) merged.push(r2);
                    }
                  }
                }
                const wantedKind = slot.initial.kind || 'body';
                if (merged.length && (wantedKind === 'heading' || merged.some(p => p.kind === 'body'))) {
                  slot.finalParts = merged;
                  slot.entry.second = rev.reason;
                  slot.entry.outcome = 'rewritten';
                } else {
                  slot.entry.second = rev.reason;
                  slot.secondFailed = true;
                }
              } else {
                slot.entry.second = rev.reason;
                if (g1 && !isOfferSlot) {
                  const stage2Paragraph = slot.raw + (revised && !/\[\[\d+\]\]/u.test(slot.raw) ? '\n' + (revised.match(/\[\[\d+\]\]/gu) || []).join(' ') : '');
                  const narrowPrompt = repairRequest({ index: slot.i, question, paragraph: stage2Paragraph,
                    before: paragraphs[slot.i - 1] || '', after: paragraphs[slot.i + 1] || '',
                    reason: rev.reason || slot.initial.reason, sources, proofs: proofNotes, offer: false, stage: 2, env });
                  const narrowAgain = await ask('repair', userTurn(history, narrowPrompt), false);
                  if (narrowAgain.stop_reason !== 'end_turn' && !g2) fail('repair_incomplete');
                  const narrowRevised = narrowAgain.stop_reason === 'end_turn' ? textOf(narrowAgain) : '';
                  slot.narrowRevised = narrowRevised;
                  phase = 'checks';
                  const rev2 = narrowAgain.stop_reason === 'end_turn'
                    ? timedCheck(() => evaluateRevised(slot, narrowRevised))
                    : { ok: false, reason: 'repair_incomplete', refs: [] };
                  if (rev2.ok) {
                    slot.finalParts = rev2.parts;
                    slot.entry.outcome = 'rewritten_narrow';
                  } else if (g2 && rev2.subEvaluated) {
                    const kept2 = rev2.subEvaluated.filter(r => r.ok && (r.kind === 'body' || r.kind === 'heading'));
                    const wantedKind = slot.initial.kind || 'body';
                    if (kept2.length && (wantedKind === 'heading' || kept2.some(p => p.kind === 'body'))) {
                      slot.finalParts = kept2;
                      slot.entry.outcome = 'rewritten_narrow';
                    } else {
                      slot.entry.third = rev2.reason;
                      slot.secondFailed = true;
                    }
                  } else {
                    slot.entry.third = rev2.reason;
                    slot.secondFailed = true;
                  }
                } else {
                  slot.secondFailed = true;
                }
              }
            }
          }
          await Promise.all(Array.from({ length: Math.min(4, failedSlots.length) }, repairWorker));
        } finally {
          trace.repairMs += elapsed(repairBegan);
        }
      }
      if (g1) {
        // Re-check any heading that initially lacked verified section body refs before repairs ran
        for (const slot of slots) {
          if (slot.secondFailed && slot.initial.kind === 'heading' && slot.initial.reason === 'citation_required') {
            const r = headingRank(slot.raw);
            const secRefs = [];
            for (let j = slot.i + 1; j < slots.length; j++) {
              const s = slots[j];
              if (s.missingOffer || s.initial.kind === 'offer') continue;
              if (s.initial.kind === 'heading' && headingRank(s.raw) <= r) break;
              for (const p of (s.finalParts || [])) if (p.kind === 'body') for (const ref of p.refs) if (!secRefs.includes(ref)) secRefs.push(ref);
            }
            const backed = timedCheck(() => checkSectionHeading(slot.raw, secRefs, context));
            if (backed.ok) {
              slot.secondFailed = false;
              slot.finalParts = [backed];
              slot.entry.outcome = 'section_supported';
            }
          }
        }
        e8TrimRepeats(slots, slots.length, s => !!s.secondFailed); // ORDER CURE R6 (CC6), cure E8 (#13)
        e8LeadIns(slots, slots.length, s => !!s.secondFailed, true); // ORDER CURE R6 (CC6), cure E8 (#9)
        const slotRecords = slots.map(slot => ({
          slotIndex: slot.i,
          raw: slot.raw,
          omitted: !!slot.secondFailed,
          omittedKind: slot.missingOffer ? 'offer' : (slot.initial.kind || 'body'),
          parts: slot.secondFailed ? [] : (slot.finalParts || []),
        }));
        let connected = timedCheck(() => connectCheckedParagraphs(slotRecords, { dropDangling: false, j1, j2, j5, k1, mode, opened: registry.opened, question, reading, proofs }));
        if (connected.danglingSlotIndices.length > 0) {
          const repairBegan = now();
          try {
            for (const dIdx of connected.danglingSlotIndices) {
              if (controller.signal.aborted) break;
              const dReason = connected.danglingReasons?.get(dIdx) || 'dangling_reference';
              const dSlot = slots.find(s => s.i === dIdx);
              if (!dSlot) continue;
              const currentText = (dSlot.finalParts || []).map(p => p.text).join('\n\n') || dSlot.raw;
              let beforeText = '';
              for (let pIdx = dSlot.i - 1; pIdx >= 0; pIdx--) {
                const ps = slots[pIdx];
                if (ps && !ps.secondFailed && (ps.finalParts || []).length) {
                  beforeText = ps.finalParts.map(p => p.text).join('\n\n');
                  break;
                }
              }
              const connPrompt = repairRequest({ index: dSlot.i, question, paragraph: currentText,
                before: beforeText, after: paragraphs[dSlot.i + 1] || '',
                reason: dReason, sources, proofs: proofNotes, offer: false, stage: 2, env });
              const connAgain = await ask('repair', userTurn(history, connPrompt), false);
              if (connAgain.stop_reason !== 'end_turn' && !g2) fail('repair_incomplete');
              const connRevised = connAgain.stop_reason === 'end_turn' ? textOf(connAgain) : '';
              if (j3 && connRevised) await ensureProofsForText(connRevised);
              phase = 'checks';
              const connRev = connAgain.stop_reason === 'end_turn'
                ? timedCheck(() => evaluateRevised(dSlot, connRevised))
                : { ok: false, reason: 'repair_incomplete', refs: [] };
              const rec = slotRecords.find(r => r.slotIndex === dIdx);
              if (connRev.ok) {
                dSlot.finalParts = connRev.parts;
                dSlot.entry.outcome = 'rewritten_connected';
                dSlot.seamDone = false;
                if (rec) rec.parts = connRev.parts;
              } else if (dReason !== 'dangling_opening' && dReason !== 'view_missing_evidence' && dReason !== 'grade_lead_required' && dReason !== 'asked_school_unnamed') {
                dSlot.secondFailed = true;
                dSlot.seamDone = false;
                if (rec) { rec.omitted = true; rec.parts = []; }
              }
            }
          } finally {
            trace.repairMs += elapsed(repairBegan);
          }
          connected = timedCheck(() => connectCheckedParagraphs(slotRecords, { dropDangling: true, j1, j2, j5, k1, mode, opened: registry.opened, question, reading, proofs }));
          if (j2 && connected.droppedSlotIndices?.length) {
            for (const dropIdx of connected.droppedSlotIndices) {
              const dropSlot = slots[dropIdx];
              const rec = slotRecords.find(r => r.slotIndex === dropIdx);
              if (dropSlot && !dropSlot.secondFailed) {
                dropSlot.secondFailed = true;
                dropSlot.seamDone = false;
              }
              if (rec) { rec.omitted = true; rec.parts = []; }
            }
          }
        }
        if (j1 && !controller.signal.aborted) {
          const seamTriedSync = new Set();
          const emptyEmitted = new Set();
          while (!controller.signal.aborted) {
            const syncRecs = slots.map(slot => ({
              slotIndex: slot.i,
              raw: slot.raw,
              omitted: !!slot.secondFailed,
              omittedKind: slot.missingOffer ? 'offer' : (slot.initial.kind || 'body'),
              parts: slot.secondFailed ? [] : (slot.finalParts || []),
            }));
            const seamStep = await runOneSeamStep(slots, syncRecs, slots.length, emptyEmitted, seamTriedSync, true);
            if (!seamStep.ran) break;
          }
          for (const slot of slots) {
            const rec = slotRecords.find(r => r.slotIndex === slot.i);
            if (rec && !rec.omitted) rec.parts = slot.finalParts || [];
          }
          connected = timedCheck(() => connectCheckedParagraphs(slotRecords, { dropDangling: true, j1, j2, j5, k1, mode, opened: registry.opened, question, reading, proofs }));
        }
        if (controller.signal.aborted) fail('deadline');
        for (let k = 0; k < slots.length; k++) {
          const slot = slots[k];
          const rec = slotRecords[k];
          if (slot.omittedOffer) {
            if (!slot.missingOffer) trace.omitted = (trace.omitted || 0) + 1;
            slot.entry.outcome = 'omitted_offer';
            slot.entry.refs = [];
          } else if (slot.secondFailed || rec.omitted) {
            trace.omitted = (trace.omitted || 0) + 1;
            slot.entry.outcome = slot.initial.kind === 'heading' ? 'dropped_heading' : 'omitted';
            slot.entry.refs = [];
          } else {
            slot.entry.refs = [...new Set((slot.finalParts || []).flatMap(p => p.refs))];
          }
          trace.checks.push(slot.entry);
        }
        for (const [index, p] of connected.paragraphs.entries()) {
          if (p.collectorProofs) proofSlots.set(p, connected.slotIndices[index]);
          if (p.kind === 'offer') {
            if (mode !== 'scholar') fail('offer_position');
            hasOffer = true;
          }
          checked.push(p);
          for (const ref of p.refs) seenRefs.add(ref);
        }
        if (g2) {
          const omittedMeta = slots
            .filter((slot, k) => (slot.secondFailed || slotRecords[k]?.omitted) && !slot.omittedOffer)
            .map(slot => ({ i: slot.i, raw: slot.raw, missingOffer: slot.missingOffer, kind: slot.initial.kind || 'body' }));
          const coverage = timedCheck(() => answerCoversQuestion({ checked, omittedSlots: omittedMeta, seenRefs, proofs, question, reading, k3 }));
          if (!coverage.ok) fail(coverage.reason);
        }
      } else {
      for (const slot of slots) {
        trace.checks.push(slot.entry);
        if (slot.secondFailed) {
          const wantedKind = slot.missingOffer ? 'offer' : slot.initial.kind || 'body';
          if (removed && sentenceNamesRemovedPerson(slot.raw, removed)) fail('removed_source');
          let down = timedCheck(() => downgradeParagraph(slot.raw, slot.initial, context));
          if (!down.ok && narrOn && slot.revised && !(removed && sentenceNamesRemovedPerson(slot.revised, removed))) {
            down = timedCheck(() => downgradeParagraph(slot.revised, { ...slot.initial, kind: wantedKind }, context));
          }
          if (!down.ok && live && wantedKind === 'heading' && paragraphs[slot.i + 1]) {
            trace.downgraded++;
            slot.entry.outcome = 'dropped_heading';
            slot.entry.refs = [];
            continue;
          }
          if (!down.ok || down.kind !== (live ? wantedKind : 'body')) fail('unsupported_paragraph');
          trace.downgraded++;
          slot.entry.outcome = 'downgraded';
          slot.finalParts = [down];
        }
        if (controller.signal.aborted) fail('deadline');
        const parts = slot.finalParts || [];
        const allRefs = [];
        for (const p of parts) {
          if (p.collectorProofs) proofSlots.set(p, slot.i);
          if (p.kind === 'offer') {
            if (mode !== 'scholar' || slot.i < paragraphs.length - 1) fail('offer_position');
            hasOffer = true;
          }
          checked.push(p);
          for (const ref of p.refs) {
            if (!allRefs.includes(ref)) allRefs.push(ref);
            seenRefs.add(ref);
          }
        }
        slot.entry.refs = allRefs;
      }
      }
    } else {
    for (let i = 0; i < paragraphs.length || (i === paragraphs.length && mode === 'scholar' && !hasOffer); i++) {
      const raw = paragraphs[i] || '';
      const missingOffer = i === paragraphs.length;
      phase = 'checks';
      let result = timedCheck(() => missingOffer ? { ok:false, reason:'missing_offer', refs:[] } : check(raw));
      if (result.kind === 'offer' && (mode !== 'scholar' || i !== paragraphs.length - 1)) fail('offer_position');
      const entry = { index:i+1, initial: result.ok ? 'passed' : result.reason, outcome:'passed' };
      trace.checks.push(entry);
      if (!result.ok) {
        const initialFailure = result;
        trace.rewritten++;
        const prompt = repairRequest({ index:i, question, paragraph:raw, before:paragraphs[i-1] || '', after:paragraphs[i+1] || '',
          reason:result.reason, sources, proofs:proofNotes, offer:missingOffer, env });
        const again = await ask('repair', userTurn(history, prompt), false);
        const revised = textOf(again);
        if (again.stop_reason !== 'end_turn') fail('repair_incomplete');
        phase = 'checks';
        result = timedCheck(() => revised && paragraphsOf(revised).length === 1 ? check(revised) : {ok:false,reason:'repair_structure',refs:[]});
        const wantedKind = missingOffer ? 'offer' : initialFailure.kind || 'body';
        if (result.ok && result.kind !== wantedKind) result = {ok:false, reason:'repair_kind', refs:result.refs};
        entry.outcome = 'rewritten';
        if (missingOffer && (!result.ok || result.kind !== 'offer')) fail('missing_offer');
        if (!result.ok) {
          entry.second = result.reason;
          if (removed && sentenceNamesRemovedPerson(raw, removed)) fail('removed_source');
          result = timedCheck(() => downgradeParagraph(raw, initialFailure, context));
          if (!result.ok && live && wantedKind === 'heading' && paragraphs[i + 1]) {
            trace.downgraded++;
            entry.outcome = 'dropped_heading';
            entry.refs = [];
            continue;
          }
          if (!result.ok || result.kind !== (live ? wantedKind : 'body')) fail('unsupported_paragraph');
          trace.downgraded++;
          entry.outcome = 'downgraded';
        }
      }
      if (result.kind === 'offer') {
        if (mode !== 'scholar' || i < paragraphs.length-1) fail('offer_position');
        hasOffer = true;
      }
      if (controller.signal.aborted) fail('deadline');
      if (result.collectorProofs) proofSlots.set(result, i);
      checked.push(result);
      entry.refs = [...result.refs];
      for (const ref of result.refs) seenRefs.add(ref);
    }
    }
    if ((!seenRefs.size && !proofs.length) || !checked.some(p => p.kind === 'body')) fail('no_supported_body');
    if (checked.some((p,i) => p.kind === 'heading' && !['heading','body'].includes(checked[i+1]?.kind))) fail('dangling_heading');
    const delivered = new Set();
    const output = [];
    let referral = '', offer = '';
    for (const p of checked) {
      if (p.kind === 'offer') { offer = p.text; continue; }
      if (p.kind === 'referral') { if (referral) fail('referral_structure'); referral = p.text; continue; }
      const part = timedCheck(() => renderParagraph(p, context, delivered));
      if (!part) fail('source_render');
      output.push(part);
      noteGrade(p);
    }
    // ORDER CURE R6 (CC6), cure E1: the last section's sources, after its last paragraph and before the server's tails
    const lastSectionSources = flushSectionSources(context, delivered);
    if (lastSectionSources) output.push(lastSectionSources);
    const paragraphsText = output.join('\n\n');
    let body = paragraphsText;
    const asked = identityView(requestedIdentity);
    if (asked && !requestedIdentityRespected(body, asked).respected) fail('requested_identity');
    // ORDER CURE R6 (CC6), cure E9 (#14): a dispute whose cause no page read states is said so plainly, after the answer's sources
    if (e9 && mode === 'scholar' && e9CauseNotStatedNeeded({ items: checked, shownText: paragraphsText, opened: registry.opened, notes })) {
      body += '\n\n' + E9_CAUSE_NOT_STATED;
      trace.e9 = { ...(trace.e9 || {}), causeNotStated: 1 };
    }
    const disclosure = disclosureFor(body);
    if (disclosure) body += '\n\n' + disclosure;
    if (referralKind) body += '\n\n' + (referral || B1_REFERRAL_FALLBACK[referralKind]);
    if (referralKind !== 'treatment') body = withPatientReferral(body, care, 'adult');
    body = withSuicideComfort(body, care);
    body = appendRemovedPersonAnswerNote(body, care, { hasReaderCard:true });
    if (offer) body += '\n\n' + offer;
    trace.cited = [...seenRefs];
    const rows = [...registry.opened.values()].map(s => ({ ...s.row, ref:s.ref, kind:s.kind, title:s.title, text:s.text }));
    const pieces = output.map((text, i) => i ? '\n\n' + text : text);
    if (body.length > paragraphsText.length) pieces.push(body.slice(paragraphsText.length));
    const verseCards = (body.match(/<verse\b/gu) || []).length;
    for (const [p, slot] of proofSlots) recordCredits(p, slot);
    return { pieces, rows, cardCount:delivered.size + verseCards };
  }

  try {
    const result = await Promise.race([perform(), end]);
    observe();
    return { ok:true, ...result, telemetry:structuredClone(trace) };
  } catch (error) {
    if (finalizeBrokenStream && !signal?.aborted) {
      const reason = error instanceof ResearchFailure ? error.message : phase + '_failure';
      let partial;
      try {
        partial = finalizeBrokenStream(reason);
      } catch (finalError) {
        if (String(env?.BRAIND2_P2_09 ?? '').trim().toLowerCase() === 'off') throw finalError;
        trace.partialBreakReason = reason;
        trace.finalizerFailed = true;
        // The accepted prefix is authoritative if a held source could not be rendered or written.
        if (!wire.dead && !signal?.aborted) {
          try { closeBrokenTail(wire.sent, true); } catch { /* the response no longer accepts its closing text */ }
        }
        const cardCount = (String(wire.sent).match(/<(?:book|source|verse)\b/gu) || []).length;
        partial = {streamed:true,pieces:[],rows:[],cardCount};
      }
      observe();
      return { ok:true, ...partial, telemetry:structuredClone(trace) };
    }
    trace.fallbackReason = signal?.aborted ? 'client_abort' : error instanceof ResearchFailure ? error.message : phase + '_failure';
    observe();
    return { ok:false, telemetry:structuredClone(trace) };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
    controller.abort();
  }
}
