// lib/free-brain/loop.js — THE TOOL LOOP. The model reads the whole message and decides.
//
// ── WHAT A ROUND IS ──────────────────────────────────────────────────────────
// One provider call with the three tools offered and `tool_choice` left on AUTO. The model either
// calls tools — in which case every call is executed, the results are appended as tool_result
// blocks, and the loop goes round again — or it writes prose, in which case that prose is the
// answer and the loop ends. No round is forced, no tool is forced, and the number of rounds is
// the model's business up to MAX_TOOL_ROUNDS.
//
// THE SHIPPED PATH IS A TWO-ROUND PIPELINE WITH THE FIRST ROUND FORCED. `tool_choice: {type:
// 'tool', name: 'search_islamic_sources'}` on every DEEN turn, exactly one retrieval pass, then a
// second round with the tools REMOVED so it cannot search again. A first search that came back
// with the wrong wording could not be retried, because there was no third round to retry in. That
// is the defect this file exists to close, and it is why the loop is a loop.
//
// ── WHY ONLY THE TERMINAL WRITE MAY STREAM ───────────────────────────────────
// Tool rounds remain buffered because their text may become a head that `joinRoundTexts` keeps.
// P6 opens the finalized writer only for a head-free, tools-removed terminal call and only after
// the existing reviewer stream releases a stable unit. STREAM_V1 remains default-off; every other
// turn retains the buffered path measured by the earlier phases.
//
// ── THE ONE CALL TO BRANCH ب ─────────────────────────────────────────────────
// At the bottom of `runFreeBrainTurn`, once, on the finished text. §٧ requires exactly one call
// site and this is it.
//
// ── EVERY EXIT GOES THROUGH IT, NOT THE HAPPY PATH ONLY (merge §٢/٢) ────────
// The rule is structural, not a list of remembered cases: this function has ONE `return`, and
// the reviewer is above it. Everything that can stop the turn early appends to `written` (or
// appends nothing) and FALLS THROUGH to the same tail. Enumerated, because a list nobody can
// enumerate is a list nobody can check:
//
//   E1 the model wrote prose                stop !== 'tool_use', text    -> break -> tail
//   E2 the rounds ran out                   rounds === MAX_TOOL_ROUNDS   -> write -> tail
//   E3 the tool-phase clock ran out         deadline_write               -> write -> tail
//   E4 the model emitted no text block      stop !== 'tool_use', no text -> write -> tail
//   E5 a tool round's provider call threw   provider_error_tool_phase    -> write -> tail
//   E6 the final write's provider call threw  provider_error_write       -> tail with no new text
//   E7 nothing survived any of the above    `written` empty at the tail  -> reviewer's LAST_RESORT
//
// E4 IS WHY THE WRITE IS KEYED ON `finished` AND NOT ON THE TEXT. Before §٢ the write ran when
// `answer` was falsy, which was the same thing; it is not the same thing once earlier rounds can
// have filled the answer already. `finished` is set only where E1 is, and nowhere else.
//
// E5 AND E6 ARE WHY THE PROVIDER CALLS ARE WRAPPED. Before this round a throw from `callProvider`
// left `runFreeBrainTurn` entirely: no review, no evidence, no telemetry, and api/ask.js's outer
// catch wrote an SSE error frame. That is one exit that never met the checker and one reader who
// got a dead socket instead of the answer the evidence in hand already supported.
//
// E7 IS WHY `FREE_BRAIN_EMPTY` IS NOW UNREACHABLE. api/ask.js emits `out.text || FREE_BRAIN_EMPTY`.
// The reviewer's REVIEWER_INVARIANT_NON_EMPTY guarantees a non-empty string for every input
// INCLUDING the empty one — an empty proposal lands on the explicit last rung — so `out.text` is
// never falsy and the empty bubble has no exit left to come out of. The `||` stays as a belt: it
// costs nothing and it is the one thing standing between a future regression and a blank reply.

import { reviewAnswer as reviewAnswerRules } from './review.js';
import { keepReadersWords } from '../request-plan.js';
import { subjectTermsOf } from '../question-terms.js'; // ITEM 35-D3 (brain35-3 X12): a leaf, read at call time only
// ق٥٥ §١ — BORROWED, NOT COPIED. `foldReaderMarks` is lib/output-reviewer.js's own list of
// everything that file welds onto an answer to qualify it. lib/finalize-reader-text.js borrows
// the same function for the same stated reason — a second copy of the wording is a second
// wording the day one of them is edited — and this file now asks it the same question one
// level down. Nothing in that module is edited by this import; it is pure and stays pure.
import { foldReaderMarks, prophetFrame, frameNamesProphet, sentenceSupportedByText, REVIEW_KHILAF_TAIL } from '../output-reviewer.js';
import {
  FREE_BRAIN_TOOLS, WORLDLY_TOOLS, MAX_TOOL_ROUNDS, MAX_CALLS_PER_TOOL, FREE_BRAIN_MAX_TOKENS,
  FREE_BRAIN_THINKING_DEFAULT, FREE_BRAIN_TOOL_PHASE_MS, MAX_RESULTS_PER_CALL,
  createEvidenceTable, runTool, renderEvidenceRows, renderBookLocator, encyclopediaRow, checkedEncyclopedia,
} from './tools.js';
// ENCYC_V1 -- the in-process search and its yielding warm-up, for the first-second offer below.
// Not `retrieveEncyclopedia`: its `.text` is a second renderer, which ./tools.js forbids.
import { searchStoredCorpus, warmEncyclopedia } from '../encyclopedia.js';
import { lastUserText } from '../attribution.js';
import { removedPersonAttribution, removedPersonIdentity, sentenceNamesRemovedPerson } from '../removed-sources.js';

// SPEED WASL W3 a) -- the issue as a fatwa's title states it, asked beside the reader's own words.
import { fatwaTitleQueries } from '../fatwa-title.js';
import {
  OPEN_WEB_CAUTION, ROUND_TEXT_REMINDER, CITATION_RETRY_NOTE, REJECT_RETRY_NOTE, EMPTY_RETRY_NOTE,
  ASCRIPTION_RETRY_NOTE,
  namesBannedSchool, // ITEM 35 J (brain35-5e)
} from './instructions.js';
import { streamDecision, prophetAscriptionDecision } from './flag.js';
// ع-٦ §٣-أ — THE CARD FOLD'S KEY. A SECOND COPY of api/ask.js:622-631, living in lib/ because
// that file is protected and cannot export it. Read the header of lib/canonical-url.js before
// editing either half: the two are twins by text, and unifying them is a later item.
import { canonicalCardUrl } from '../canonical-url.js';
// P5 §٣. The reviewer on the sentence, so the delivery can hand the reader whole units
// instead of one buffered block. It is asked for UNITS only; the answer this turn ships is
// still composed below exactly as it was, byte for byte.
import { createSentenceStream } from '../sentence-stream.js';
import { cleanDanglingOpeningConnective, cleanHeadsAfterRemoval } from '../opening-conjunction.js';
import { readOwnMarks } from '../own-marks.js'; // CC46 K
import { needsContinuation, runContinuations } from '../continuation.js';
// ORDER A2 item 8 (2026-11-11): one more try for a refused call, and the provider's status and error type kept
import { providerFetch, providerFailureOf, providerFailureToken, providerBodyLost } from '../provider-call.js';
// البند ٣٦ · الباب (ب). The rule that stops another man's description reaching the reader as news
// about the Prophet ﷺ, carried across from guards/prophet-ascription-guard.cjs byte for byte. It
// is pure and takes the prophet frame as an argument, so importing it adds no second answer to
// «who is the Prophet ﷺ» — read the seal note at the head of that file before editing either.
import { locateStolenAscriptions } from '../prophet-ascription.js';
// البند ٣٦ · حبسُ المرشَّح — the same sealed rule, asked one question earlier. See
// `ascriptionCandidateEnd` above `createTerminalUnitStream`.
import { detectStolenAscription, MIN_RUN } from '../prophet-ascription.js';
// ع-٢ (تشخيصٌ فقط) — the round ledger’s tool NAMES are a LIVE_WORLD_V2 addition and are
// written only while the switch is on; see `ledgerRow` below.
import { liveWorldV2Enabled } from '../live-world-v2.js';
// ITEM C3 -- 2026-10-15 brain-line: the ruling frame of the router, read on its folding.
import { normalizeArabic, isRulingFrame } from '../route-classify.js';
import { classifyTopic } from '../policy/core.js'; // ITEM A-1 (brain35, 2026-11-06): the khilaf gate's topic
// ITEM C5 -- 2026-10-15 brain-line: the books the app knows.
import { unretrievedBooks } from '../named-books.js';
// ITEM 35-D2 R5 (brain35-2 F2, 2026-11-07): the completion ledger (pure), from its own leaf: lib/before-writing-v2.js imports
// this module, so the ledger could not be read from there (measured: with bw2-units.js entered first, before-writing-v2.js
// evaluates while bw2-units.js is in progress and reads one of its bindings at the top level). The leaf reads its own imports
// at call time only, so every entry order loads.
import { completionLedger } from '../completion-ledger.js';

// ── §٢ — HOW MANY WRITING ROUNDS A ZERO-CITATION RULING BUYS ──────────────────
// One. Written as a named constant rather than a bare `if` so the ceiling is a number a reader can
// see and a mutant can move, and so that «واحدةٌ فقط» is a property of this file rather than a fact
// about how its control flow happens to be shaped today.
const MAX_CITATION_RETRIES = 1;

// ── ق٥٦ §٢ — ONE REWRITING BUDGET FOR THE WHOLE TURN, NOT ONE PER DOOR ──────
//
// THE ORDER, LETTER FOR LETTER: «ميزانيّةُ إعادةٍ واحدةٌ للدورِ كلِّه يشتركُ فيها بابُ الرفضِ ومَن يأتي
// بعدَه — سقفُها واحد»، و«وأسبابُ الإعادةِ تبقى متمايزةً للقياس». What is shared is the BUDGET and
// never the name: every draw records the reason it was taken under, so the two doors stay two
// doors in the log while being one call in the bill.
//
// MEASURED, AND IT IS A COUNTING RESULT AND NOT A PREFERENCE. Layer (4)'s measurement
// (LAYER4-MEASURE-2026-09-06.md §٣-٣/٢) works the state transition out on paper:
//
//   two independent counters:  first draft -> rejectRetries=1 -> second draft empty ->
//                              emptyRetries=1 -> A THIRD generation
//   one shared ceiling:        first draft -> retries=1       -> second draft empty ->
//                              the budget is spent -> NO third generation
//
// and `modelCalls` is a COST counter with no limit on it, so nothing else in this turn would
// have stopped that third call. The ceiling is the only thing that can.
//
// ONE IS ENOUGH BY MEASUREMENT AND NOT BY TASTE, and the measurement is the reject door's own:
// of the 223 answers in 3,000 that carry at least one cut, 199 — 89.2% — carry exactly one. A
// single rewrite is the whole remedy in nine cases out of ten, and the tenth is what §٣-ج is for.
//
// AND `MAX_CITATION_RETRIES` IS DELIBERATELY OUTSIDE THIS BUDGET. The order excludes it by name,
// and its own statement is held byte for byte by the mutant at
// guards/no-empty-answer-guard.cjs:1309. It keeps its own ceiling, its own counter and its own
// block, and this budget neither reads nor moves any of the three.
const MAX_TURN_REWRITES = 1;

/**
 * ق٥٦ §٢ — the turn's ONE rewriting budget, shared by every door that can ask for a second
 * generation of the same answer.
 *
 * `take(reason)` is the only way to spend it and it is a MUTATION, which is why every condition
 * that reads it must write it LAST: a door that asks for the call before it has decided it wants
 * one has already spent the next door's.
 *
 * `reasons` keeps the draws distinct for measurement, because what the order unified is the
 * budget and not the naming.
 *
 * @param {number} max
 * @returns {{take:(reason:string)=>boolean, max:number, spent:number, remaining:number, reasons:string[]}}
 */
export function createRewriteBudget(max = MAX_TURN_REWRITES) {
  const reasons = [];
  return {
    take(reason) {
      if (reasons.length >= max) return false;
      reasons.push(String(reason || 'unnamed'));
      return true;
    },
    get max() { return max; },
    get spent() { return reasons.length; },
    get remaining() { return Math.max(0, max - reasons.length); },
    get reasons() { return [...reasons]; },
  };
}

// ── ق٥٥ §٣-أ — WHAT COUNTS AS A CUT ────────────────────────────────────────
//
// THIS IS A MIRROR OF `DESTRUCTIVE_ACTIONS` IN lib/output-reviewer.js:1934, AND MIRRORS DRIFT.
// It is written here rather than imported because the reviewer does not export that set, and
// this item may not edit that file. The measurement that ordered this layer names the same
// hazard one level up: `api/ask.js:1690` already carries a THIRD definition of «destructive»,
// as a name-prefix regex, and nothing in the tree checks that the two agree.
//
// SO THE MIRROR SHIPS WITH A WITNESS. guards/reject-door-guard.cjs reads both files and fails
// when this list and the reviewer’s set are not the same three names. A copy nobody checks is
// how a fourth verdict gets added to the reviewer and silently stops opening this door.
//
// AND THE TRIGGER IS READ FROM `verdict.counts` AND NEVER FROM A TEXT COMPARISON. Diffing the
// proposal against the reviewed text would find the cuts the reviewer made AND the tags it
// added AND the notices it spliced, and would call all three a cut. The verdict already says
// which of the three happened, by name, per sentence.
const REJECTABLE_ACTIONS = Object.freeze([
  'removed-unsupported-attribution',
  'replaced-unsupported-dynamic-claim',
  'last-resort-no-reliable-text',
]);

/**
 * ق٥٥ §٣-أ — how many sentences this verdict cut. Zero is «accept as it stands».
 *
 * Reads `counts`, which is the reviewer’s own tally, and falls back to counting `sentences`
 * only when a verdict arrives without one — a reviewer that answered in a shape nobody agreed
 * to is handled by lib/free-brain/review.js, and a bare string verdict counts as zero here
 * because a review that did not happen did not cut anything either.
 */
export function rejectedCount(verdict) {
  if (!verdict || typeof verdict !== 'object') return 0;
  // ── THIRD ORDER, STEP 1-C · A GENERALISED SPEAKER IS NOT A CUT ─────────────────────
  // MEASURED on the owner's preview (T9, «تغطية المرأة وجهها في الإحرام»): one removed credit
  // opened this door, the rewrite came back still cut, and the reader got the 221 characters
  // before the credit and «لم يكتملْ» — the part about covering the face when men pass was
  // withheld with the sentence after it. Since the owner's decision 2 the reviewer does not erase
  // a speaker in the five measured frames: it puts «بعض أهل العلم» / «وجاء في الأثر» in the name's
  // place (`generalizedSpeaker` on the verdict row). Such a sentence is whole and true, so it is
  // not counted here; every other removal is counted exactly as before.
  const generalised = Array.isArray(verdict.sentences)
    ? verdict.sentences.filter((row) => row && row.generalizedSpeaker === true
      && row.action === 'removed-unsupported-attribution').length
    : 0;
  const counts = verdict.counts;
  if (counts && typeof counts === 'object') {
    let total = 0;
    for (const action of REJECTABLE_ACTIONS) {
      const n = counts[action];
      if (Number.isFinite(n)) total += n;
    }
    return Math.max(0, total - generalised);
  }
  return Array.isArray(verdict.sentences)
    ? verdict.sentences.filter((row) => REJECTABLE_ACTIONS.includes(row && row.action)).length
    : 0;
}

/**
 * CC26 K (2026-12-20) — A WORLDLY ANSWER KEEPS ITS SOUND SENTENCES.
 *
 * MEASURED (LIVE10 B5; CC25 R1 and its stand-in W26, a real saved answer): on a reply of the GENERAL domain the reviewer replaced ONE
 * sentence by its fixed line, the door asked for a rewrite, the rewrite was struck again, and the reader was left the text before the
 * struck sentence. The sentence was the first one, so he got the apology and lost eight sound sentences with it. The size of the loss
 * followed where the sentence stood, never how much was wrong.
 *
 * THE OWNER'S DECISION, 20 December 2026: a worldly answer from which one sentence is struck reaches the reader with the rest. So on a
 * verdict of the general domain, a struck sentence standing beside a sentence the reviewer left alone is no rejection at this door:
 * the REVIEWED text is the delivery. The struck sentence stands in the form the reviewer already gave it (its fixed line, or its
 * credit taken out), every other sentence is the writer's own, and the turn's one rewriting call is not asked for.
 *
 * WHAT DOES NOT MOVE. Every other domain (fiqh, mixed) answers null here, so the door, its rewrite and its prefix rule stand for it
 * byte for byte: the order that forbade a cut-and-joined text was written for a religious attribution, where what follows leans on
 * the credit. And a general verdict with NO sound sentence answers null too: the door stands, and the apology with it.
 *
 * @param {object} verdict  the reviewer's verdict (its `domain` is the domain the answer was reviewed under)
 * @returns {null|{actions: Record<string, number>, sentences: number, sound: number}}  what was struck and kept, or null when the
 *   verdict is not one this rule keeps
 */
export function keptWithStruck(verdict) {
  if (!verdict || typeof verdict !== 'object' || verdict.domain !== 'general') return null;
  const rows = Array.isArray(verdict.sentences) ? verdict.sentences.filter(Boolean) : [];
  const struck = rows.filter((row) => REJECTABLE_ACTIONS.includes(row.action));
  if (!struck.length || struck.some((row) => row.domain !== 'general')) return null;
  const sound = rows.length - struck.length;
  if (sound < 1) return null;
  const actions = {};
  for (const row of struck) actions[row.action] = (actions[row.action] || 0) + 1;
  return { actions, sentences: struck.length, sound };
}
// CC26 K: the rule of before, under a name of its own: the turn binds `rejectedCount` below, as it binds the hollow-answer rule.
const rejectedCountRules = rejectedCount;

/**
 * البند ٣٦ · الباب (ب) — the list of what was caught, appended to `ASCRIPTION_RETRY_NOTE`.
 *
 * THE SAME RULE `rejectedList` ABOVE IS WRITTEN FOR: a note that says «a description was moved»
 * asks the writer to guess which sentence; a note that QUOTES the run and NAMES the man the matn
 * ascribed it to asks it to rewrite a line it can find. Both halves come off the finding itself —
 * `run` is the shared text in the prose's own words and `matnAnchor` is the ascription standing
 * before it inside the block — so nothing here is inferred and nothing is looked up.
 *
 * AND IT QUOTES THE RUN, NOT THE SENTENCE. The run is what the two owners actually share; the
 * sentence around it is this turn's own cut and may carry words the matn never had. Handing the
 * model the wider text would invite it to rewrite prose that nobody objected to.
 *
 * @param {Array<{finding: object}>} located  `locateStolenAscriptions`'s result
 * @returns {string}
 */
export function ascriptionList(located) {
  const rows = Array.isArray(located) ? located : [];
  const out = [];
  for (let i = 0; i < rows.length; i += 1) {
    const finding = (rows[i] && rows[i].finding) || {};
    const run = String(finding.run || '').trim();
    if (!run) continue;
    const owner = String(finding.matnAnchor || '').trim();
    out.push(`${out.length + 1}. «${run}» — وهي في المتنِ الذي نقلتَهُ منسوبةٌ إلى: ${owner}`);
  }
  return out.join('\n');
}

/**
 * البند ٣٦ · الإصلاحُ الضيّق · (ج) — THE SENTENCE IS CORRECTED IN PLACE, NEVER TAKEN OUT.
 *
 * «الصمتُ عطبٌ أسوأُ من عطبِ النسبة.» When the one regeneration did not hand the description back,
 * the sentence stays where it stood and only its ascription changes — to the man the matn itself
 * named, read off `finding.matnAnchor`, the very anchor that made the finding fire. Nothing is
 * looked up and no name is composed here.
 *
 * TWO DETERMINISTIC SLOTS AND NO THIRD:
 *   1. the sentence names the Prophet ﷺ itself (one frame, or adjacent frames with only spaces
 *      between them) — that frame is replaced by the matn's anchor;
 *   2. the sentence names nobody and opens on كان / وكان / فكان — the anchor is set right after
 *      that verb, where Arabic puts the subject.
 * Anything else — no anchor, two separate frames, no slot — leaves the sentence EXACTLY as it was
 * and says why. A correction is adopted only if the rule no longer fires on the corrected answer.
 *
 * ── AND THE NEW SUBJECT STOPS WHERE THE CAUGHT RUN STOPS (البند ٣٦ · ذيلُ التصحيح) ──────────
 *
 * MEASURED ON THE WITNESS: the sentence ran «… وَيُفْطِرُ يَوْمًا، وَيَقُول:» and the matn quoted
 * under it is the Prophet's ﷺ own saying. Handing the WHOLE sentence to داود عليه السلام made him
 * the one who «يقول» — one false ascription repaired by writing its mirror image. The sealed
 * SENTENCE_BREAK_RE has no Arabic comma, so the sentence does not end where the run does, and it is
 * not this file's to change. So the run's own end is read off the finding (`finding.run`, found
 * word for word in the sentence), and whatever the sentence still says after it is a TAIL:
 *   · no tail   — the correction above, byte for byte as it was;
 *   · a tail    — the run is closed with a full stop, and the tail gets back, spelled out, the
 *                 frame the detector read before the run: `finding.proseAnchor`, the answer's own
 *                 text and never one composed here. It is set after the tail's opening verb
 *                 (كان / يقول / قال, bare or with و / ف). A tail that opens otherwise, that
 *                 already names him, or a run that cannot be found word for word, is not split:
 *                 the sentence goes out UNCORRECTED as `tail_after_span`. Nothing is removed.
 *
 * @param {string} text  the reviewed answer
 * @param {Array<{start:number,end:number,text:string,finding:object}>} located
 * @param {{frame: RegExp, namesTheProphet: function}} opts
 * @returns {{text: string, corrected: number, left: string[], pairs: Array<{before:string,after:string}>}}
 */
function correctedAscriptions(text, located, opts) {
  const original = String(text == null ? '' : text);
  const left = [];
  const pairs = [];
  let out = original;
  // Right to left, so an edit never moves an offset that is still to be used.
  const spans = (Array.isArray(located) ? located : []).slice().sort((a, b) => b.start - a.start);
  for (const span of spans) {
    const actor = String((span.finding && span.finding.matnAnchor) || '').trim();
    if (!actor) { left.push('no_actor'); continue; }
    const sentence = out.slice(span.start, span.end);
    const next = correctedWithTail(sentence, span.finding, actor, opts.frame);
    if (!next.text) { left.push(next.reason); continue; }
    out = out.slice(0, span.start) + next.text + out.slice(span.end);
    pairs.unshift({ before: sentence, after: next.text });
  }
  return { text: out, corrected: pairs.length, left, pairs };
}

const ASCRIPTION_MARKS_RE = /[ً-ٰٟۖ-ۭـ]/u;
const ASCRIPTION_SLOT_VERBS = new Set(['كان', 'وكان', 'فكان']);

const ASCRIPTION_TAIL_VERBS = /^[وف]?(?:كان|يقول|قال)$/u;

// The text with the diacritics out, and where each kept character stood in the original.
function bareWithMap(text) {
  const map = [];
  let bare = '';
  for (let i = 0; i < text.length; i += 1) {
    if (ASCRIPTION_MARKS_RE.test(text[i])) continue;
    map.push(i);
    bare += text[i];
  }
  map.push(text.length);
  return { bare, map };
}

// Where the caught run ENDS in this sentence, in original offsets — the run's words matched word
// for word against the sentence's own words, the same \p{L}\p{N} words the detector counts.
function runEndIn(sentence, run) {
  const words = String(run || '').split(' ').filter(Boolean);
  if (!words.length) return null;
  const { bare, map } = bareWithMap(sentence);
  const tokens = [...bare.matchAll(/[\p{L}\p{N}]+/gu)];
  for (let i = 0; i + words.length <= tokens.length; i += 1) {
    if (words.every((w, k) => tokens[i + k][0] === w)) {
      const last = tokens[i + words.length - 1];
      return map[last.index + last[0].length];
    }
  }
  return null;
}

// The tail with the Prophet's ﷺ frame given back after its opening verb, the run closed before it.
function restoredTail(rest, anchor, frame) {
  const name = String(anchor || '').trim();
  if (!name) return null;
  const { bare, map } = bareWithMap(rest);
  if (new RegExp(frame.source, frame.flags.replace('g', '')).test(bare)) return null;
  const first = /[\p{L}\p{N}]+/u.exec(bare);
  if (!first || !ASCRIPTION_TAIL_VERBS.test(first[0])) return null;
  const from = map[first.index];
  const after = map[first.index + first[0].length];
  return '. ' + rest.slice(from, after) + ' ' + name + rest.slice(after);
}

function correctedWithTail(sentence, finding, actor, frame) {
  const end = runEndIn(sentence, finding && finding.run);
  if (end === null) return { text: '', reason: 'tail_after_span' };
  const hasTail = /[\p{L}\p{N}]/u.test(sentence.slice(end));
  if (!hasTail) return correctedSentence(sentence, actor, frame);
  const head = correctedSentence(sentence.slice(0, end), actor, frame);
  if (!head.text) return head;
  const tail = restoredTail(sentence.slice(end), finding.proseAnchor, frame);
  if (tail === null) return { text: '', reason: 'tail_after_span' };
  return { text: head.text + tail, reason: head.reason + '+tail' };
}

function correctedSentence(sentence, actor, frame) {
  const map = [];
  let bare = '';
  for (let i = 0; i < sentence.length; i += 1) {
    if (ASCRIPTION_MARKS_RE.test(sentence[i])) continue;
    map.push(i);
    bare += sentence[i];
  }
  map.push(sentence.length);
  const global = new RegExp(frame.source, frame.flags.includes('g') ? frame.flags : frame.flags + 'g');
  const whole = new RegExp('^(?:' + frame.source + ')$', frame.flags.replace('g', ''));
  const hits = [];
  let m;
  while ((m = global.exec(bare)) !== null) {
    if (m[0] === '') { global.lastIndex += 1; continue; }
    let from = m.index;
    // A joined particle (و/ف/ب/ك) belongs to the sentence, not to the name it is joined to.
    if (/^[وفبك]/u.test(m[0]) && whole.test(m[0].slice(1))) from += 1;
    const last = hits[hits.length - 1];
    if (last && /^\s*$/u.test(bare.slice(last[1], from))) last[1] = m.index + m[0].length;
    else hits.push([from, m.index + m[0].length]);
  }
  if (hits.length > 1) return { text: '', reason: 'many_frames' };
  if (hits.length === 1) {
    const [a, b] = hits[0];
    return { text: sentence.slice(0, map[a]) + actor + sentence.slice(map[b]), reason: 'frame' };
  }
  const first = /[\p{L}\p{N}]+/u.exec(bare);
  if (!first || first.index !== 0 && !/^\s*$/u.test(bare.slice(0, first.index))) {
    return { text: '', reason: 'no_slot' };
  }
  if (!ASCRIPTION_SLOT_VERBS.has(first[0])) return { text: '', reason: 'no_slot' };
  const at = map[first.index + first[0].length];
  return { text: sentence.slice(0, at) + ' ' + actor + sentence.slice(at), reason: 'slot' };
}

/**
 * ق٥٥ §٣-ب — the list of what was rejected, appended to REJECT_RETRY_NOTE.
 *
 * «ويُذكَرُ فيها ما رُفِضَ بعينِه». A note that says «something was unsupported» asks the writer to
 * guess which sentence; a note that quotes the span and names the man it credited asks it to
 * rewrite a line it can find. `claimedAuthority` lives on the annotation record and `before` on
 * the verdict row, and the two arrays are one-for-one by construction (asserted by
 * guards/output-reviewer-matrix-guard.cjs), so they are read by the same index.
 */
export function rejectedList(verdict, annotations) {
  const rows = (verdict && Array.isArray(verdict.sentences)) ? verdict.sentences : [];
  const notes = Array.isArray(annotations) ? annotations : [];
  const out = [];
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    if (!row || !REJECTABLE_ACTIONS.includes(row.action)) continue;
    const claimed = String(notes[i] && notes[i].claimedAuthority ? notes[i].claimedAuthority : '').trim();
    const before = String(row.before == null ? '' : row.before).trim();
    const head = claimed ? `«${claimed}»` : 'نِسبةٌ بلا سند';
    out.push(before ? `  ${out.length + 1}. ${head} — ${before}` : `  ${out.length + 1}. ${head}`);
  }
  return out.join('\n');
}

// ── ق٥٥ §١ (الطبقةُ ٣، البندُ الأوّل) — «فارغة» IS MEASURED IN PROSE, NOT IN BYTES ─────
//
// WITNESSED BY THE OWNER on a preview of this branch. The question was «ما درجة حديث «من غشنا
// فليس منا»؟ ومن أخرجه؟» and the WHOLE of what reached the reader was a hadith card, a
// «فهمٌ لا فتوى» notice and an islamweb.net link — and NOT ONE SENTENCE OF PROSE. Before this
// door the same answer arrived with its head cut off but with meaning, images and two verses in
// it. A cut answer had become a shell, which breaks the third line of this layer's contract:
// «ولا يخرجُ فارغًا».
//
// MEASURED HERE BEFORE ANYTHING WAS CHANGED, by driving this real turn against a scripted
// provider whose draft is a `<hadith>` block followed by one unsupported attribution: the
// prefix handed to the reader was 76 bytes, `trim().length > 0` was TRUE, and the prose in it
// was ZERO characters. Both of this door's emptiness tests were byte tests —
// `rewritten.trim() !== ''` and `sound !== ''` — so a block of quoted material passed both
// while answering nothing at all.
//
// WHAT IS FOLDED AWAY, AND WHY EACH ONE. `foldReaderMarks` is the reviewer's own list of
// everything THAT file welds on: the three honesty tags, the two notices carrying them, and the
// two identity notices. Beside it go the blocks that carry QUOTED material rather than composed
// answer — a verse, a surah, a hadith, a book excerpt and a source card — plus the two whose
// entire content is an identifier into the app's own shelf (`dhikr`, `worship`), plus
// `suggestions`, which is a list of questions to ask NEXT and never an answer to the one asked.
//
// AND `<steps>`, `<board>` AND `<document>` ARE DELIBERATELY NOT FOLDED. They carry what the
// model COMPOSED, not what it quoted. Layer (4)'s measurement draws the same boundary in its own
// words when it defines an answer unit as «في بند مرقّم أو عنصر <steps> أو جملة فعلية مستقلة»:
// a numbered step IS the answer to «اذكر لي خطوات الوضوء مرقمة», and folding it away here would
// make this test refuse the very answers the item after this one exists to protect.
const QUOTED_BLOCK_RE = /<(verse|surah|hadith|book|source|dhikr|worship|suggestions)\b[^>]*>[\s\S]*?<\/\1>/giu;
const QUOTED_VOID_RE = /<(verse|surah|hadith|book|source|dhikr|worship|suggestions)\b[^>]*\/?>/giu;
const ANY_TAG_RE = /<\/?[A-Za-z][^>]*>/gu;
// The same question `carriesReaderSubstance` asks one level up, asked of PROSE: a letter or a
// digit, and never a length. What is left decides, never how much of it there is.
const NO_PROSE_RE = /^[^\p{L}\p{N}]*$/u;

/**
 * ق٥٥ §١ — does this text carry one sentence of prose the reader was actually answered WITH,
 * once every card, every quoted block and every mark this product welds on is taken away?
 *
 * @param {string} text
 * @returns {boolean}
 */
export function carriesReaderProse(text) {
  const bare = foldReaderMarks(String(text == null ? '' : text))
    .replace(QUOTED_BLOCK_RE, ' ')
    .replace(QUOTED_VOID_RE, ' ')
    .replace(ANY_TAG_RE, ' ');
  return !NO_PROSE_RE.test(bare);
}

// ── ق٥٦ · ع-٨٧ (الطبقةُ ٤) — «خاوٍ» IS ONE STEP ABOVE «فارغة», AND THE STEP IS NAMED ────
//
// ق٥٥ §١ ABOVE ASKS «هل بقيَ حرفُ نثرٍ؟». It closed the shell — a card, a mark and a link with no
// sentence in it. It does NOT close the defect the owner witnessed on ٢٠٢٦-٠٩-٠٦, and the report
// that shipped it says so in its own limits: «جوابٌ من جملةٍ واحدةٍ لا تجيبُ شيئًا يمرُّ عندَه —
// وذلك عطبُ ع-٨٧، وهو للطبقةِ (٤)». This is that step.
//
// THE WITNESS, LETTER FOR LETTER. «اذكر لي خطوات الوضوء مرقمة» came back TWICE with a preamble, a
// «فهمٌ لا فتوى» notice, and one sentence — «هذه صفة الوضوء كما وردت في السنة، فاعمل بها» — and NOT
// ONE STEP. That sentence carries prose, so ق٥٥ §١ passes it; it carries 161 bytes, so
// no-empty-answer-guard's zero test passes it; and it POINTS at an answer nobody wrote.
//
// AND THE HONEST LIMIT OF THE MEASURE IS DRAWN HERE, BEFORE THE CODE AND NOT AFTER IT.
// «هل يجيبُ هذا النصُّ عن هذا السؤال؟» is a semantic judgement, and a regex claiming to make it
// would delete real answers on the days it was wrong — a worse defect than the one it was hired
// for. So the measure asks a question that is STRUCTURAL ON BOTH SIDES:
//
//   THE READER ASKED FOR AN ENUMERATION IN HIS OWN WORDS, AND WHAT GOES OUT ENUMERATES NOTHING.
//
// Both halves are READ, never inferred. The ask is read from the reader's own question, so on
// every question that does not ask for a list this leg is off entirely and cannot fire. And what
// counts as enumerating is read GENEROUSLY — a steps element, a list marker, ANY digit, or two
// sequence words — because a false positive here costs a reader an answer, while a false negative
// costs him only the door.
//
// WHAT IT BUYS AND WHAT IT DOES NOT, so the contract is not read wider than it is: it buys the
// ENUMERATION face of ع-٨٧, which is the face the owner witnessed twice. A frame answer to a
// question that asked for no list — «ما حكم كذا؟» answered with «هذا هو الحكم فاعمل به» — is NOT
// bought, and no leg here pretends to buy it.

// The reader's own words, folded, asking for a list. TWO shapes and not a vocabulary: an explicit
// request for numbering, and the plural heads that NAME an enumerable set. The alef class is
// spelled out because foldMarks folds the harakat and never the hamza seats, so «أركان» and
// «اركان» must be one entry and not two — that is the fourth-list hazard §٢ names, answered.
const ENUM_ALEF = '[اأإآ]';
const ENUMERATION_ASK_RE = new RegExp(
  'مرقم|بال' + ENUM_ALEF + 'رقام|' + ENUM_ALEF + 'سرد|عدد\\s+لي'
  + '|خطوات|' + ENUM_ALEF + 'ركان|شروط|نواقض|مبطلات|واجبات|فرائض|سنن'
  + '|' + ENUM_ALEF + 'داب|' + ENUM_ALEF + 'نواع|' + ENUM_ALEF + 'قسام|مراتب', 'u');
// What counts as an enumeration in the answer: a <steps> element the model COMPOSED, a list marker
// at the head of a line, any digit at all, or two of the words Arabic orders a sequence with.
// ── THIRD ORDER, STEP 1-C · «في سطر واحد» IS THE READER NAMING THE SHAPE HE WANTS ──
// MEASURED on the owner's preview (T3): «ما هي شروط وجوب الحج؟ اذكرها في سطر واحد مع دليل كل شرط.»
// «شروط» lit the ask leg, the model wrote the conditions in the ONE line that was asked for, the
// door judged «no_enumeration», spent 11 s on a rewrite that came back one line again, and the
// reader received his answer under «لم يكتملْ». The ask is read from his own words, and in his own
// words he asked for a line, not for a list; so when he says so, this leg is off — exactly as it is
// off for every question that asks for no list. `no_prose` is untouched.
const ONE_LINE_ASK_RE = /(?:في|ب)\s*(?:سطر|جمل[ةه])\s+واحد[ةه]?(?![\p{L}])/u;
const STEPS_ELEMENT_RE = /<steps\b/iu;
const LIST_MARKER_LINE_RE = /^[ \t]*(?:[-*•]|(?:[0-9]+|[٠-٩]+)[.)\-])\s/mu;
const ANY_DIGIT_RE = /[0-9٠-٩]/u;
const SEQUENCE_WORD_RE = /(?:^|[\s،؛.:])(?:ثم|بعدها|بعده|[اأ]ولا|ثانيا|ثالثا|رابعا|خامسا|يليه|تليها)(?!\p{L})/gu;

/**
 * ق٥٦ · ع-٨٧ — does what is about to be delivered enumerate anything?
 *
 * MEASURED ON THE PROSE AND NOT ON THE BYTES, by the same folding `carriesReaderProse` uses: a
 * digit inside a quoted hadith is that hadith's number and not the reader's second step, and a
 * source card full of digits is not an answer that counted anything. `<steps>` is read BEFORE the
 * fold, because that element is exactly what the fold would take away — it is a tag, and it is the
 * one tag whose PRESENCE is the answer.
 *
 * @param {string} text
 * @returns {boolean}
 */
export function carriesEnumeration(text) {
  const raw = String(text == null ? '' : text);
  if (STEPS_ELEMENT_RE.test(raw)) return true;
  const bare = foldMarks(foldReaderMarks(raw)
    .replace(QUOTED_BLOCK_RE, ' ')
    .replace(QUOTED_VOID_RE, ' ')
    .replace(ANY_TAG_RE, ' '));
  if (LIST_MARKER_LINE_RE.test(bare)) return true;
  if (ANY_DIGIT_RE.test(bare)) return true;
  return (bare.match(SEQUENCE_WORD_RE) || []).length >= 2;
}

/**
 * ق٥٦ · ع-٨٧ — THE ONE JUDGEMENT, AND IT RETURNS THE REASON RATHER THAN A BOOLEAN.
 *
 * A door that logs «empty» tells nobody which of its legs fired, and a leg nobody can name is a
 * leg nobody can remove. The two reasons are:
 *
 *   `no_prose`       — ق٥٥ §١'s own test, REUSED and not restated. Card, mark, link, no sentence.
 *                      It is first because an answer with no prose in it cannot then be asked
 *                      whether its prose enumerates anything.
 *   `no_enumeration` — the reader asked for a list in his own words, and nothing here is a list.
 *
 * @param {string} text — what is about to be delivered, AFTER the reviewer, marks and all.
 * @param {string} question — the reader's own last message; folded here, never before.
 * @returns {string} `''` when the answer carries substance; the reason otherwise.
 */
export function hollowAnswerReason(text, question) {
  if (!carriesReaderProse(text)) return 'no_prose';
  // THIRD ORDER, STEP 1-C — a reader who named ONE LINE asked for no list shape; see ONE_LINE_ASK_RE.
  const folded = foldMarks(String(question == null ? '' : question));
  const asked = ONE_LINE_ASK_RE.test(folded) ? '' : folded;
  if (ENUMERATION_ASK_RE.test(asked) && !carriesEnumeration(text)) return 'no_enumeration';
  return '';
}

/**
 * ق٥٥ §٣-ج — the part of a reviewed answer that stood BEFORE the first rejection.
 *
 * WHAT IT IS AND WHAT IT IS NOT. It is a PREFIX, taken at a sentence boundary the reviewer
 * itself drew, and it is handed to the reader announced as incomplete. It is NOT a repair and it
 * is not a suture: nothing is joined to anything, and no character inside what is returned was
 * touched. The sentence that carried the unsupported attribution, and everything after it, does
 * not reach the reader in any form.
 *
 * HOW THE BOUNDARY IS FOUND, AND WHY IT IS SOUND. `reviewAnswer` builds its text as
 * `output.join('\n')` over one chunk per judged sentence, and every annotation carries the exact
 * chunk it pushed. So the first destructive annotation’s `output` is a literal substring of the
 * reviewed text, and everything to its left is the reviewed form of the sentences that were
 * kept — tags, notices and all, because those were spliced into the same array.
 *
 * MEASURED: the reviewer never emits an empty chunk (0 of 1,047 removals across two trees) and
 * never cuts a tail (0 of 1,047), which is what makes `indexOf` on that chunk a boundary and not
 * a guess. If the chunk cannot be located, or the rejection is the FIRST sentence — 63 of 262
 * removals land there — the answer for this reader is the empty string, and the caller says so
 * rather than inventing a prefix.
 */
/**
 * ق٥٧ §٤ — WHERE the first rejection begins, in the coordinates of the reviewed text.
 *
 * `textBeforeFirstRejection` below is written in terms of this and returns byte for byte what it
 * always returned. The index is split out because a streamed turn has a second question to ask of
 * the same boundary that a buffered turn never had: does the rejected sentence begin BEFORE the
 * end of the bytes the reader has already been handed? If it does, no door can help — see the
 * gate below.
 *
 * @returns {number} `-1` when nothing was rejected; `0` when the rejection is the first sentence
 *   or its chunk cannot be located, which are the two cases that already yielded no prefix.
 */
export function firstRejectionIndex(reviewed) {
  const text = String(reviewed && reviewed.text ? reviewed.text : '');
  const rows = (reviewed && reviewed.verdict && Array.isArray(reviewed.verdict.sentences))
    ? reviewed.verdict.sentences : [];
  const notes = (reviewed && Array.isArray(reviewed.annotations)) ? reviewed.annotations : [];
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    if (!row || !REJECTABLE_ACTIONS.includes(row.action)) continue;
    // The FULL chunk off the annotation, never the 200-character `after` excerpt on the verdict
    // row: a truncated needle would match at the same place but a longer one is what proves the
    // boundary is the one the reviewer drew.
    const chunk = String(notes[i] && notes[i].output != null ? notes[i].output : '');
    if (chunk === '') return 0;
    const cutAt = text.indexOf(chunk);
    return cutAt <= 0 ? 0 : cutAt;
  }
  return -1;
}

export function textBeforeFirstRejection(reviewed) {
  const text = String(reviewed && reviewed.text ? reviewed.text : '');
  const at = firstRejectionIndex(reviewed);
  if (at < 0) return text;
  if (at === 0) return '';
  return text.slice(0, at).trim();
}

// ── S1/§١ — THE STORED CORPUS IS OFFERED BEFORE THE FIRST PROVIDER CALL ──────
//
// MEASURED, and it is the whole reason this exists: of the turns this loop ran, FIFTY-FIVE never
// called a tool at all. Their `spend` is empty, so `domainOf` classified them religious from the
// lexical route alone — by the SAME deterministic key this block reads. The model was never
// offered the fatwa corpus on those turns, so «it did not cite» and «it was never shown anything»
// were the same event, and no amount of writing-round repair could tell them apart.
//
// WHAT THIS IS NOT. It is not a retrieval policy and it is not a threshold. `searchFatwas` is
// called exactly as ./tools.js calls it, and the composite admission gate inside
// lib/fatwa-service.js — the record's own title and published question, matched on canonical word
// tokens inside a proximity window — stays the sole judge of which rows exist at all. This block
// chooses WHEN to ask. It never chooses WHAT counts.
//
// WHY THE KEY IS THIS ONE. `out.domain` cannot serve: it is derived from what the turn SPENT, so
// it does not exist before the first call and is exactly the quantity a pre-call decision may not
// rest on. `storedContext.runtime` and `effectiveRoute` are computed in api/ask.js before any
// model call, from the current question alone.
const STORED_INJECTION_RUNTIMES = Object.freeze(['STORED_FIQH']);

// THE CEILING, AND IT IS THE ONE ALREADY DELIVERED. One tool call hands the model at most
// MAX_RESULTS_PER_CALL rows; an offer the model did not ask for may not hand it more than a
// request does. Written as its own name so it is a number a reader can see and a mutant can move.
export const STORED_INJECTION_MAX_ROWS = MAX_RESULTS_PER_CALL;

// CANDIDATE EVIDENCE, NOT AN ORDER TO CITE. The rows arrive unrequested, so the note says so, and
// says the model may leave them and search for itself. Anything stronger would buy citations by
// instruction, and a citation the evidence did not earn is the defect this round must not create.
const STORED_INJECTION_NOTE = 'أدلّةٌ مرشَّحةٌ من قسمِ الفتاوى، لم تطلبْها. وليست أمرًا بالاستشهاد: '
  + 'خُذْ منها ما يُجيبُ السؤالَ بعينِه، واتركْ ما لا يُجيبُه، ولكَ أن تبحثَ بنفسِك.';

/**
 * Does the deterministic key say «religious»?
 *
 * BOTH halves of it must say so. `lexicalRoute` here is api/ask.js's `effectiveRoute` and
 * `storedRuntime` is `storedContext.runtime`; a worldly turn fails both, which is what makes
 * «zero effect on the worldly» a property of this predicate rather than a hope about it.
 */
export function storedInjectionApplies(storedRuntime, lexicalRoute) {
  return lexicalRoute === 'DEEN' && STORED_INJECTION_RUNTIMES.includes(String(storedRuntime || ''));
}

// ── LIB_MUJAZ_V1 — ONE LIBRARY CALL FOR THE BRIEF TURN (sources order 2026-09-24, §4-4) ──────
//
// THE SAME KEY AS THE FATWA PREFETCH, AND ONE MORE HALF. The library rows ride the fatwa-store's
// deterministic key (`storedInjectionApplies`: a religious route AND a stored-fiqh runtime), so a
// worldly turn and a hadith turn get nothing new here — the hadith turn already reaches the
// library through the takhrij pass. The extra half is the switch itself: api/ask.js hands
// `libPrefetch` down only for an adult brief turn with LIB_MUJAZ_V1 on and the library's own two
// switches on; anyone else gets null, and null means the turn is byte-for-byte what it was.
//
// NEVER BOTH. A turn that is OFFERED the tool (deep, scholar) is not also prefetched: the model
// holds the budget there, and two roads into one corpus would make the round ledger unreadable.
export const LIB_MUJAZ_MAX_ROWS = 3;
// THE DEADLINE. Measured 2026-09-24: a warm library call is ~0.6 s (twin) / ~1.0 s (Vercel to
// lib.ezik.app), but a cold one reached 10 s; the fatwa prefetch it rides beside is ~0.4-1.0 s.
// A brief turn may not wait longer than this for the books: past it the turn goes on without
// them, and the abandoned call is cancelled rather than left to fill the table late.
export const LIB_MUJAZ_TIMEOUT_MS = 2500;
export function libPrefetchSignal(signal) {
  const deadline = AbortSignal.timeout(LIB_MUJAZ_TIMEOUT_MS);
  return signal && typeof AbortSignal.any === 'function' ? AbortSignal.any([signal, deadline]) : deadline;
}
export function libPrefetchApplies(libPrefetch, storedRuntime, lexicalRoute, libOffered) {
  return !!libPrefetch && typeof libPrefetch === 'object'
    && libPrefetch.flagValue === 'on' && typeof libPrefetch.token === 'string' && libPrefetch.token !== ''
    && libOffered !== true
    && storedInjectionApplies(storedRuntime, lexicalRoute);
}
// SPEED WASL W2 (2026-09-28) -- THE LESSONS AT EVERY DEPTH. The before-writing path already asks the lessons at every
// depth; the free-brain path offered them only as a tool at the deep depths (item 37/1). Now, for an adult religious
// turn at EVERY depth, the loop asks the lessons itself, in the same tick as the fatwa prefetch, cap 3, abandoned at
// the brief library call's deadline (libPrefetchSignal). api/ask.js hands `lessonsPrefetch` down as { token } for an
// adult with the library token, else null; null is the whole of the old behaviour. The religious key is the fatwa
// prefetch's own (storedInjectionApplies). The tool offer at the deep depths is untouched.
export const LESSONS_PREFETCH_MAX_ROWS = 3;
export function lessonsPrefetchApplies(lessonsPrefetch, storedRuntime, lexicalRoute) {
  return !!lessonsPrefetch && typeof lessonsPrefetch === 'object'
    && typeof lessonsPrefetch.token === 'string' && lessonsPrefetch.token !== ''
    && storedInjectionApplies(storedRuntime, lexicalRoute);
}

// ── ENCYC_V1 — THE KUWAITI ENCYCLOPEDIA IN THE FIRST SECOND (sources order 2026-09-24, item 4) ──
//
// WHAT WAS ALREADY TRUE. The corpus reaches the model today only when the model chooses to call
// `search_sources` (./tools.js runSources); a turn that answers from the fatwa offer never sees it.
// With ENCYC_V1 on, the loop searches it ITSELF, in the same tick as the fatwa-store prefetch, and
// hands the rows to the model on the reader's own turn AFTER the fatwa and library rows, as
// candidate evidence it may leave.
//
// THE SAME KEY AS THE FATWA OFFER, PLUS THE SWITCH. api/ask.js hands `encycPrefetch: true` down
// only with ENCYC_V1 === 'on' and an adult band; this predicate adds the fatwa offer's own
// religious key (`storedInjectionApplies`), so a worldly turn and a hadith turn get nothing new.
// EVERY DEPTH, unlike the library: the search is in-process and free, and `search_sources` -- the
// model's own road into the same corpus -- is offered at every depth, so there is no depth rule to
// keep and no "never both roads" rule to add.
//
// NOT `retrieveEncyclopedia`, AND NOT THE TOOL. Its `.text` is a second renderer, and
// runTool('search_sources') would also run the paid web pass. The in-process search is called
// directly and each record becomes the row `search_sources` itself would produce
// (`encyclopediaRow`), so the marker, the title, the passage and the volume are the tool's own.
export const ENCYC_MAX_ROWS = 3;
// SIX ASKED FOR, THREE KEPT. 943 of the 3,045 records (31%) are bare cross-reference headwords with
// an empty passage; they are indexed and they rank. Asking for twice the ceiling lets the stub
// filter drop them without the stubs eating the three slots.
export const ENCYC_SEARCH_LIMIT = 6;
// THE DEADLINE. Measured 2026-09-24: a warm search is 1-21 ms and hides inside the fatwa call; the
// first search of a process waits for the index build (1.6-2.8 s). A turn does not wait longer
// than this for the encyclopedia: past it the turn goes on without the rows, and a result that
// arrives later is DISCARDED -- rows are made after the race, never inside the search.
export const ENCYC_TIMEOUT_MS = 1500;
export function encycPrefetchApplies(encycPrefetch, storedRuntime, lexicalRoute) {
  return encycPrefetch === true && storedInjectionApplies(storedRuntime, lexicalRoute);
}
// One member of the first-second Promise.all. NEVER rejects: it resolves the records, or none with
// the reason ('timeout', 'error'). The query gets the 240-character ceiling runSources gives a
// model-requested encyclopedia search.
function encyclopediaPrefetch(query) {
  const text = String(query || '').replace(/\s+/gu, ' ').trim().slice(0, 240);
  let timer = null;
  const deadline = new Promise((resolve) => {
    timer = setTimeout(() => resolve({ records: [], reason: 'timeout' }), ENCYC_TIMEOUT_MS);
  });
  const search = searchStoredCorpus(text, { limit: ENCYC_SEARCH_LIMIT })
    .then((found) => ({ records: Array.isArray(found && found.records) ? found.records : [], reason: '' }))
    .catch(() => ({ records: [], reason: 'error' }));
  return Promise.race([search, deadline]).finally(() => clearTimeout(timer));
}
// The rows, from what the member returned: stubs dropped BEFORE the ceiling, then the ceiling,
// then the table -- after the fatwa and library rows already hold their refs.
// (CC21 F5: and the check of the before-writing path, where api/ask.js handed it down -- lib/free-brain/tools.js checkedEncyclopedia.)
async function encyclopediaPrefetchRows(found, ctx, query) {
  const records = (found && Array.isArray(found.records) ? found.records : [])
    .filter((record) => record && String(record.snippet || '').trim() !== '')
    .slice(0, ENCYC_MAX_ROWS);
  return (await checkedEncyclopedia(records, ctx, query)).map((record) => ctx.table.add(encyclopediaRow(record)));
}

/**
 * Attach the rendered rows to the reader's own turn as one extra text block.
 *
 * NOT A NEW MESSAGE. The tool loop below appends assistant/tool_result pairs onto the turn
 * structure it starts from; a second consecutive user turn would change that shape for every
 * round that follows. An extra content block changes neither the shape nor the reader's own
 * bytes, which stay first and stay verbatim.
 *
 * PURE. No caller object is mutated: api/ask.js hands `body.messages` straight in and reads that
 * array again after the turn returns.
 */
export function withCandidateEvidence(message, rendered) {
  const note = `${STORED_INJECTION_NOTE}\n\n${rendered}`;
  if (!message || typeof message !== 'object' || message.role !== 'user') return message;
  const content = typeof message.content === 'string'
    ? [{ type: 'text', text: message.content }]
    : (Array.isArray(message.content) ? [...message.content] : []);
  if (!content.length) return message;
  return { ...message, content: [...content, { type: 'text', text: note }] };
}

// The citation marker the tools hand out and the reader must never see. Tolerant of the model
// writing «[[3]]» or «[[3، 5]]» or «[[3]][[5]]», because it will do all three.
const CITE_RE = /\[\[\s*([0-9\s،,و]+?)\s*\]\]/gu;

/** Every ref the finished text actually cites, in first-appearance order. */
export function collectCited(text) {
  const out = [];
  for (const match of String(text || '').matchAll(CITE_RE)) {
    for (const piece of match[1].split(/[\s،,و]+/u)) {
      const ref = Number(piece);
      if (Number.isInteger(ref) && ref > 0 && !out.includes(ref)) out.push(ref);
    }
  }
  return out;
}

/**
 * ITEM C3 (axis row 5) -- 2026-10-15 brain-line: THE RULING WITH NO SOURCE IS NOT DELIVERED (the owner, 15 October:
 * «الشرعي ممنوع يجيب بدون مصدر»). Every sentence of the draft that states a ruling (statesRulingSentence: the
 * router's isRulingFrame, or one of the unambiguous ruling words) and carries no [[n]] of a row in `citedRefs` is
 * removed. The BW2 list is not used here: it counts «السنة» (also the Sunnah as a source) and «شرط»/«ركن» (also
 * plain nouns), and the free brain's prose uses them as such. `notCovered` is true when the
 * draft stated a ruling and none sourced is left: the caller then ends the answer with the one server-owned
 * not-covered sentence and the search offer. Pure; the [[n]] markers of what stays are kept.
 * @returns {{text:string, removed:number, rulings:number, sourcedRulings:number, notCovered:boolean}}
 */
const RULING_WORD_RE = /(?:^|\s)[وف]?(?:يجب|واجب|واجبه|يحرم|حرام|محرم|يجوز|جائز|يكره|مكروه|مكروهه|يستحب|مستحب|مستحبه|مباح|حلال|فرض|يبطل|باطل|يلزم)(?=\s|$)/u;
export function statesRulingSentence(sentence) {
  const folded = normalizeArabic(stripCitations(String(sentence || '')));
  return isRulingFrame(folded) || RULING_WORD_RE.test(folded);
}

// B5 -- 2026-10-29 postship3, row 7-a «ولا يبقى ما يتعلّقُ بالمشالة»: A QUOTATION IS NEVER CUT IN TWO. MEASURED (preview
// re-ask of «ماذا قال عمر بن عبد الكافي عن صلة الرحم؟», 28 Oct): the hadith «… أما ترضين أن أصل من وصلك وأقطع من قطعك؟ قالت:
// بلى، قال: فذاك لك» holds a «؟», so a sentence ended inside it; the sentence carrying its opening was taken out and «قالت:
// بلى، قال: فذاك لك» reached the reader alone. A sentence that leaves a quotation open is joined to the sentences after it
// until the quotation closes, never past the end of its line, so the quotation goes or stays whole with the sentence that
// opens it. The quotation rule is lib/output-reviewer.js's (sentenceParts · updateQuoteChar), with ﴿…﴾ beside «…» and “…”:
// markup is skipped, the paired marks nest, a straight " toggles.
// ── ITEM B-5 (brain35, 2026-11-06; DIAG PKG-1): A «<hadith …>» BLOCK IS ONE QUOTATION ───────────────────────────────
// Measured offline (H4 case A): the tracker skipped markup and no tag opened a quotation, so a block's inner sentence end
// split it, the ruling filter judged the pieces one by one, and the piece that stated the ruling word was removed from
// INSIDE an intact card -- a partial matn in a whole-looking block. The block now opens on its start tag and closes on its
// end tag (a card counter), so the filter judges it whole: it goes whole or it stays whole.
function quoteTracker() {
  const state = { guillemet: 0, curly: 0, ornate: 0, ascii: false, inMarkup: false, tag: '', card: 0 };
  return {
    feed(piece) {
      for (const ch of String(piece ?? '')) {
        if (state.inMarkup) {
          state.tag += ch;
          if (ch === '>') {
            state.inMarkup = false;
            if (/^<hadith(?=[ >])/u.test(state.tag)) state.card += 1;
            else if (/^<[/]hadith/u.test(state.tag)) state.card = Math.max(0, state.card - 1);
            state.tag = '';
          }
          continue;
        }
        if (ch === '<') { state.inMarkup = true; state.tag = '<'; continue; }
        if (ch === '«') state.guillemet += 1;
        else if (ch === '»') state.guillemet = Math.max(0, state.guillemet - 1);
        else if (ch === '“') state.curly += 1;
        else if (ch === '”') state.curly = Math.max(0, state.curly - 1);
        else if (ch === '﴿') state.ornate += 1;
        else if (ch === '﴾') state.ornate = Math.max(0, state.ornate - 1);
        else if (ch === '"') state.ascii = !state.ascii;
      }
    },
    get open() { return state.card > 0 || state.ascii || state.guillemet > 0 || state.curly > 0 || state.ornate > 0; },
    reset() { Object.assign(state, { guillemet: 0, curly: 0, ornate: 0, ascii: false, inMarkup: false, tag: '', card: 0 }); },
  };
}
/** `sentenceRanges`, with every range that leaves a quotation open joined to the ranges after it on its line. */
function quoteBoundRanges(text) {
  const source = String(text ?? '');
  const quotes = quoteTracker();
  const merged = [];
  let pending = null;
  for (const range of sentenceRanges(source)) {
    quotes.feed(source.slice(range.start, range.end));
    pending = pending ? { start: pending.start, end: range.end } : { start: range.start, end: range.end };
    const lineEnds = source[range.end - 1] === '\n' || /^[^\S\n]*\n/u.test(source.slice(range.end));
    if (!quotes.open || lineEnds) {
      merged.push(pending);
      pending = null;
      quotes.reset();
    }
  }
  if (pending) merged.push(pending);
  return merged;
}
/** The same rule for the per-line parts of `withoutUnsourcedRulings` and `withoutUnretrievedBooks`. */
function quoteBoundParts(parts) {
  const quotes = quoteTracker();
  const merged = [];
  let pending = '';
  for (const part of parts) {
    quotes.feed(part);
    pending += part;
    if (!quotes.open) { merged.push(pending); pending = ''; }
  }
  if (pending) merged.push(pending);
  return merged;
}

function filterAndCleanOpening(parts, shouldRemove, state) {
  let removed = 0;
  const kept = [];
  for (const part of parts) {
    if (!part.trim()) { kept.push(part); continue; }
    if (shouldRemove(part)) {
      removed += 1;
      state.afterRemoval = true;
      continue;
    }
    kept.push(state.afterRemoval ? cleanDanglingOpeningConnective(part, { afterRemoval: true }) : part);
    state.afterRemoval = false;
  }
  return { text: kept.join(''), removed };
}

/**
 * ITEM C5 (125 a; axis row 10) -- 2026-10-15 brain-line: every sentence of the draft that attributes to a book none
 * of the turn's rows is (lib/named-books.js) is removed whole. Pure; [[n]] markers of what stays are kept.
 * @returns {{text:string, removed:number}}
 */
export function withoutUnretrievedBooks(answer, rows = []) {
  let removed = 0;
  const cleanupState = { afterRemoval: false };
  const lines = String(answer ?? '').split('\n').map((line) => {
    const parts = quoteBoundParts(line.match(/(?:[^.؟!…]|(?<=[0-9٠-٩])\.(?=[0-9٠-٩]))*(?:[.؟!…]+(?:\s*\[\[[^\]]*\]\])?|$)/gu) || [line]);
    const filtered = filterAndCleanOpening(parts, (part) => unretrievedBooks(part, rows).length > 0, cleanupState);
    removed += filtered.removed;
    return filtered.removed || filtered.text !== line
      ? filtered.text.replace(/[ \t]{2,}/gu, ' ').trim() : line;
  });
  const text = removed ? cleanDanglingOpeningConnective(lines.join('\n').replace(/\n{3,}/gu, '\n\n').trim()) : String(answer ?? '');
  return { text, removed };
}
/** ITEM C4 (2) -- 2026-10-15 brain-line: the writer's own «المصدر: …» lines are not the answer's -- the server writes that line. */
export function withoutRemovedPersonAttributions(answer, question) {
  const value = String(answer ?? '');
  const removedPerson = removedPersonAttribution(question);
  if (!removedPerson || removedPerson.role !== 'removed_person') return { text: value, removed: 0 };
  const sentenceHasRemovedName = (sentence) => sentenceNamesRemovedPerson(sentence, removedPerson);
  const ranges = quoteBoundRanges(value);
  if (!ranges.length) return { text: value, removed: 0 };
  let cursor = 0;
  let removed = 0;
  const cleanupState = { afterRemoval: false };
  let output = '';
  for (const range of ranges) {
    output += value.slice(cursor, range.start);
    const sentence = value.slice(range.start, range.end);
    if (sentenceHasRemovedName(sentence)) {
      removed += 1;
      cleanupState.afterRemoval = true;
    } else {
      output += cleanupState.afterRemoval ? cleanDanglingOpeningConnective(sentence, { afterRemoval: true }) : sentence;
      cleanupState.afterRemoval = false;
    }
    cursor = range.end;
  }
  output += value.slice(cursor);
  return {
    text: removed ? cleanDanglingOpeningConnective(output.replace(/[ \t]{2,}/gu, ' ').replace(/\n{3,}/gu, '\n\n').trim()) : value,
    removed,
  };
}

export function withoutModelSourceLines(answer) {
  const value = String(answer ?? '');
  if (!/^\s*المصدر\s*:/mu.test(value)) return value;
  return value.split('\n').filter((line) => !/^\s*المصدر\s*:/u.test(line)).join('\n').replace(/\n{3,}/gu, '\n\n').trim();
}
// ITEM B-5: an opening «<hadith …>» tag carrying a non-empty ruling attribute (the takhrij pass's own grade).
const HADITH_BLOCK_RULED_RE = /<hadith(?=[ >])[^>]*[ ]ruling="[^"]+"/u;
export function withoutUnsourcedRulings(answer, citedRefs = []) {
  const cited = new Set((Array.isArray(citedRefs) ? citedRefs : []).map(Number));
  let removed = 0; let rulings = 0; let sourcedRulings = 0;
  const cleanupState = { afterRemoval: false };
  const lines = String(answer ?? '').split('\n').map((line) => {
    const parts = quoteBoundParts(line.match(/(?:[^.؟!…]|(?<=[0-9٠-٩])\.(?=[0-9٠-٩]))*(?:[.؟!…]+(?:\s*\[\[[^\]]*\]\])?|$)/gu) || [line]);
    const filtered = filterAndCleanOpening(parts, (part) => {
      if (!statesRulingSentence(part)) return false;
      rulings += 1;
      if (collectCited(part).some((ref) => cited.has(ref))) { sourcedRulings += 1; return false; }
      // ITEM B-5 (brain35, 2026-11-06): a hadith block the takhrij pass graded carries that grade in its own tag; the grade
      // is its source, as a [[n]] is (the attribute is written by the server's pass, never by the writer).
      if (HADITH_BLOCK_RULED_RE.test(part)) { sourcedRulings += 1; return false; }
      return true;
    }, cleanupState);
    removed += filtered.removed;
    return filtered.removed || filtered.text !== line
      ? filtered.text.replace(/[ \t]{2,}/gu, ' ').trim() : line;
  });
  const text = removed ? cleanDanglingOpeningConnective(lines.join('\n').replace(/\n{3,}/gu, '\n\n').trim()) : String(answer ?? '');
  return { text, removed, rulings, sourcedRulings, notCovered: rulings > 0 && sourcedRulings === 0 };
}

// CC24 C10 (2026-12-18): THE HOLD OF UNSOURCED TEXT READS STATEMENTS, NOT THE REPLY AS A WHOLE. MEASURED (CC23 D4; LIVE8 E6): on a shari'a turn of this
// path the hold asked one thing of the whole reply -- does it show ANY source -- so one cited row on another point (a lesson on praying it at
// home) let every uncited line through: the steps of a prayer written from the writer's own knowledge. A reply is now read statement by
// statement, and a statement stands only where a mark of a cited row covers it:
//   - in a line of prose, a mark covers the sentences that lead up to it, back to the start of the line; what follows the last mark of the
//     line is covered by nothing;
//   - a list, a table or a block the writer tagged (steps, a board, a document) is ONE statement, covered by a mark anywhere inside it or in the line
//     that leads in to it;
//   - a quotation that has a seat of its own (a hadith, which the takhrij pass grades or removes; a verse; a dhikr; a card of the server) is left to
//     that seat: its own sentence stands, and it covers nothing beside itself;
//   - a line that only leads in to what stands under it (a heading, a line that ends on a colon) stands with it, and goes with it;
//   - the questions the writer offers the reader next (the suggestions block) are not statements of the answer: they stand where any
//     statement stands.
// It names no word and no subject: it reads where the marks are. Pure; the marks of what stays are kept.
const OWN_SEAT_TAG_RE = /<(?:source|book|hadith|verse|surah|dhikr|fatwafull|worship)\b/u;
const ASIDE_TAG_RE = /^\s*<suggestions\b/u;
const LIST_LINE_RE = /^\s*(?:[-*\u2022\u2013]|\d{1,3}[.)\-]|[\u0660-\u0669]{1,3}[.)\-]|\|)\s*\S/u;
const BLOCK_OPEN_RE = /^\s*<([a-z_]+)\b[^>]*>/u;
const LEAD_IN_RE = /^\s*(?:#{1,6}\s+\S.*|\*\*[^*]+\*\*\s*:?|[^.\u061F!\u2026]*[:\uFF1A](?:\s*\[\[[^\]]*\]\])?)\s*$/u;
/** @returns {{text:string, removed:number, kept:number}} */
export function withoutUnsourcedStatements(answer, citedRefs = []) {
  const value = String(answer ?? '');
  const cited = new Set((Array.isArray(citedRefs) ? citedRefs : []).map(Number));
  const marked = (text) => collectCited(text).some((ref) => cited.has(ref));
  const lines = value.split('\n');
  // 1. the statements, in order
  const units = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line.trim()) { units.push({ from: i, to: i, kind: 'empty' }); continue; }
    const open = line.match(BLOCK_OPEN_RE);
    if (open) {
      let end = i; const close = '</' + open[1] + '>';
      while (end < lines.length - 1 && !lines[end].includes(close)) end += 1;
      if (!lines[end].includes(close)) end = i; // (a tag that is never closed is a line like any other)
      units.push({ from: i, to: end, kind: ASIDE_TAG_RE.test(line) ? 'aside' : 'block' }); i = end; continue;
    }
    if (LIST_LINE_RE.test(line)) {
      let end = i;
      while (end < lines.length - 1 && LIST_LINE_RE.test(lines[end + 1])) end += 1;
      units.push({ from: i, to: end, kind: 'block' }); i = end; continue;
    }
    units.push({ from: i, to: i, kind: LEAD_IN_RE.test(line) ? 'lead' : 'line' });
  }
  const under = (u) => { let next = u + 1; while (next < units.length && units[next].kind === 'empty') next += 1; return next < units.length ? next : -1; };
  const over = (u) => { let prev = u - 1; while (prev >= 0 && units[prev].kind === 'empty') prev -= 1; return prev >= 0 && units[prev].kind === 'lead' ? prev : -1; };
  // 2. what stands
  let removed = 0; let kept = 0; const cleanupState = { afterRemoval: false };
  const out = units.map(() => null);
  units.forEach((unit, u) => {
    if (unit.kind === 'empty' || unit.kind === 'lead' || unit.kind === 'aside') return;
    const text = lines.slice(unit.from, unit.to + 1).join('\n');
    if (unit.kind === 'block') {
      const lead = over(u);
      if (marked(text) || OWN_SEAT_TAG_RE.test(text) || (lead >= 0 && marked(lines[units[lead].from]))) { kept += 1; out[u] = text; cleanupState.afterRemoval = false; }
      else { removed += 1; cleanupState.afterRemoval = true; }
      return;
    }
    const parts = quoteBoundParts(text.match(/(?:[^.؟!…]|(?<=[0-9٠-٩])\.(?=[0-9٠-٩]))*(?:[.؟!…]+(?:\s*\[\[[^\]]*\]\])?|$)/gu) || [text]);
    let last = -1; parts.forEach((part, k) => { if (part.trim() && marked(part)) last = k; });
    const stands = parts.map((part, k) => k <= last || OWN_SEAT_TAG_RE.test(part));
    let k = -1;
    const filtered = filterAndCleanOpening(parts, () => { k += 1; while (k < parts.length && !parts[k].trim()) k += 1; return !stands[k]; }, cleanupState);
    removed += filtered.removed; kept += parts.filter((part, at) => part.trim() && stands[at]).length;
    const left = filtered.text.replace(/[ \t]{2,}/gu, ' ').trim();
    out[u] = left ? (filtered.removed ? left : text) : null;
  });
  if (!removed) return { text: value, removed: 0, kept };
  // 3. a line that leads in stands with the statement under it
  for (let u = units.length - 1; u >= 0; u -= 1) {
    if (units[u].kind !== 'lead') continue;
    const next = under(u);
    out[u] = next >= 0 && out[next] !== null ? lines[units[u].from] : null;
  }
  const anyStands = out.some((piece) => piece !== null);
  units.forEach((unit, u) => { if (unit.kind === 'aside' && anyStands) out[u] = lines.slice(unit.from, unit.to + 1).join('\n'); });
  const text = units.map((unit, u) => (unit.kind === 'empty' ? '' : out[u])).filter((piece) => piece !== null).join('\n').replace(/\n{3,}/gu, '\n\n').trim();
  return { text: text ? cleanDanglingOpeningConnective(text) : '', removed, kept };
}
/**
 * CC24 C10: ONE DECISION FOR A REPLY WHOSE RULINGS WERE NOT COVERED. MEASURED (CC23 D4): two seats decided apart -- one let the text out, the other
 * wrote under it that nothing was found. The decision is made once, by what the reader is given: a text that stands (it shows its source on a turn
 * held to sources, or the turn is not held to them) stands WITHOUT the line; where no text stands, the line stands ALONE. 'both' is the turn of a
 * young or a teen reader, which no part of that order moves.
 * @returns {'text'|'line'|'both'}
 */
export function notCoveredDelivery({ band = '', text = '', held = false, visibleSources = 0 } = {}) {
  if (band !== 'adult') return 'both';
  if (!String(text || '').trim()) return 'line';
  return held && !(Number(visibleSources) > 0) ? 'line' : 'text';
}

// ITEM B-6 (brain35, 2026-11-06; DIAG GEMMA-4a): «لم أجد في مصادر عزك نصا…» was appended UNDER a full-looking answer
// whenever every ruling sentence had been removed (notCovered), even though the answer still carried sourced material: a
// surviving [[n]] or a card. A text that still shows its sources is not an answer we did not find: the sentence is not
// written then, and the scoped part sentences (A-4) say what is missing instead.
export function deliveredCarriesSource(text) {
  const value = String(text == null ? '' : text);
  if (!value.trim()) return false;
  return collectCited(value).length > 0 || /<(?:source|book|hadith|verse|document|fatwafull)\b/u.test(value);
}
// ITEM 35-D2 R5 (brain35-2 F2, 2026-11-07): THE COMPLETION LEDGER RUNS ON THIS PATH TOO. MEASURED (DIAG2 R5): the ledger had
// one call site, the before-writing path's whole-answer appends; a turn that path handed over (P11: no book card, a prose
// answer) ended with no collector named and no sentence saying so. The asked roles (collector / narrator / grader) and
// schools are checked after release here as there: each sentence the ledger returns that the delivered text does not
// already carry (a byte-level includes) is appended once, with no direct block and no lead line on this path. An empty
// delivery is left empty (api/ask.js owns that case).
export function appendCompletionLedger(text, question, wanted = () => true) {
  let out = String(text || '');
  if (!out.trim()) return out;
  for (const sentence of completionLedger({ question: String(question || ''), released: out, aboveText: '', leadLine: '' })) {
    if (wanted(sentence) && !out.includes(sentence)) out += '\n\n' + sentence;
  }
  return out;
}
/** CC18 A4: the same, for a question that stands beside a text: without what the text alone would have asked for. */
export function appendBesideLedger(text, question, beside) {
  const of = (asked) => completionLedger({ question: String(asked || ''), released: String(text || ''), aboveText: '', leadLine: '' });
  const ofText = of(beside.text); const ofQuestion = of(beside.question);
  return appendCompletionLedger(text, question, (sentence) => ofQuestion.includes(sentence) || !ofText.includes(sentence));
}
export function shouldAppendC3NotCovered(out, removedPersonQuestion, freeBrainVisibleSourceCount) {
  return out?.notCovered === true && !out.streamedThisTurn
    && !deliveredCarriesSource(out && out.text)
    && !(removedPersonQuestion && freeBrainVisibleSourceCount > 0);
}

/**
 * ── §١/٢ (D): THE FOLD IS INSIDE THE LINE AND NEVER AT ITS HEAD ─────────────
 *
 * MEASURED in the same report as §١/١: `  const` reached the reader as ` const`. Three passes on
 * the delivery path collapsed every run of two or more spaces, and a run of two or more spaces at
 * the HEAD of a line is not a typographic accident — it is the indentation of a line of code, and
 * the base tree `3bb1c46` preserved it.
 *
 * ONE NAME AND ONE DEFINITION, for the three callers. A rule spelled out three times is a rule
 * that gets repaired twice, and the mutant that restores the old behaviour would have three seams
 * to move instead of one.
 */
const INNER_RUN_RE = /^([ \t]*)([^\n]*)$/gmu;
const foldInnerRun = (whole, lead, rest) => lead + rest.replace(/[ \t]{2,}/gu, ' ');

/** Remove the markers, leaving the prose the reader reads. */
export function stripCitations(text) {
  return String(text || '')
    .replace(CITE_RE, '')
    // R4 (brain-night 24 Sep 2026): the model wraps a marker in parentheses — «([[1]])», «([[1]], [[2]])» —
    // and once the marker is gone the pair holds only spaces and commas. That pair was the marker's, and
    // it reached the reader as «()» and «(, )». It goes with the marker, and the space before it; a pair
    // holding a word is not touched.
    .replace(/[ \t]*[(（][\s,،]*[)）]/gu, '')
    // A marker sat at the end of a sentence, so removing it leaves a space before the full stop.
    .replace(/[ \t]+([.،؟!:؛])/gu, '$1')
    .replace(INNER_RUN_RE, foldInnerRun)
    .replace(/[ \t]+\n/gu, '\n')
    .trim();
}

/**
 * ── §٣: WHICH CITATIONS ARE STILL IN THE TEXT THE READER RECEIVED ───────────
 *
 * THE DEFECT, MEASURED. `collectCited` used to run on the PROPOSAL and the card list was built
 * from its answer, while `reviewAnswer` ran afterwards on the same text and was free to replace
 * the very sentence that had cited. The card outlived its sentence. That is XI-05: a full ayah
 * card drawn under «ما حكم صيام يوم عرفة لغير الحاج؟» whose displayed text is mostly the
 * forbidden meats, under prose that never refers to a verse at all.
 *
 * WHY THE MARKERS ARE NOT SIMPLY CARRIED THROUGH THE REVIEWER, which would have been the literal
 * reading of «the citations remaining in the finally delivered text». MEASURED, not assumed: with
 * a marker inside the sentence the reviewer's verdict is byte-identical on 16 of 16 probes, but
 * `supportsSentence` feeds the sentence to `numericFacts`, and every fact in the sentence must be
 * present in the source snippet. A marker is a NUMBER. `[[3]]` therefore invents a numeric fact
 * that no snippet can carry, and a correctly attributed sentence would lose its attribution
 * because of the bracket we added to it. The reviewer is also branch ب's file this round and its
 * input shape is not ours to change. So the delivered text is measured instead of instrumented.
 *
 * HOW THE MEASUREMENT WORKS. Each citation is anchored to the TAIL of the sentence that carried
 * it — the last `ANCHOR_CHARS` characters, whitespace folded. Every non-destructive thing the
 * reviewer does to a sentence preserves that tail: it appends a tag after the full stop, it
 * appends the khilaf clause, it appends a dated source line, or it lifts an attribution frame out
 * of the FRONT. The two things that destroy a sentence — replacing an unsupported dynamic claim,
 * and the last rung — destroy the tail with it. So «is the tail still in the delivered text» is
 * the question «did the sentence survive», and it needs no knowledge of the reviewer's internals
 * and no list of its action names to stay true when branch ب adds another one.
 */
const ANCHOR_CHARS = 24;
// Below this there is not enough sentence to identify: «نعم.» would match anywhere. Too short to
// measure means KEEP — this filter may drop a card it can prove is orphaned, never one it cannot.
const ANCHOR_MIN = 8;
const foldWs = (value) => String(value ?? '').replace(/\s+/gu, ' ').trim();
const SENTENCE_END = /[.؟!…\n]/u;

/**
 * The tail of the sentence that carried `ref`, or '' when it cannot be identified.
 *
 * A marker written AFTER the full stop — which the model does, and which `instructions.js` invites
 * by saying «at the end of the sentence built on it» — belongs to the sentence BEFORE it, not to
 * the one that happens to follow.
 */
export function citationAnchor(text, ref) {
  const source = String(text ?? '');
  for (const match of source.matchAll(CITE_RE)) {
    const refs = match[1].split(/[\s،,و]+/u).map(Number);
    if (!refs.includes(ref)) continue;
    let start = match.index;
    let end = match.index + match[0].length;
    // Walk left past whitespace; if the marker trails a terminator, take the sentence it closes.
    let left = start - 1;
    while (left >= 0 && /\s/u.test(source[left])) left -= 1;
    if (left >= 0 && SENTENCE_END.test(source[left])) { end = left + 1; left -= 1; }
    else { while (end < source.length && !SENTENCE_END.test(source[end])) end += 1; if (end < source.length) end += 1; }
    while (left >= 0 && !SENTENCE_END.test(source[left])) left -= 1;
    start = left + 1;
    const sentence = foldWs(stripCitations(source.slice(start, end)));
    if (sentence.length < ANCHOR_MIN) return '';
    return sentence.length > ANCHOR_CHARS ? sentence.slice(-ANCHOR_CHARS) : sentence;
  }
  return '';
}

/**
 * ── §٣/٢: A REFERENCE NUMBER WITH NO CARD BEHIND IT DOES NOT GO OUT ─────────
 *
 * NOT THE SAME MECHANISM AS THE CARDS ABOVE, AND THAT IS THE POINT. `[[3]]` is the marker the tool
 * layer hands out and `stripCitations` removes. `[1]`, `[2][4]`, `[7]` are the model's OWN
 * invention — single brackets, a footnote to a numbered list of references this application has
 * never rendered. Nothing in the pipeline saw them, so nothing removed them: question 14 of the
 * X-ray delivered `[1] [2] [8]`, `[4]` and `[7]` in the prose with ZERO cards under it, on both
 * passes (XI-15). The reader is shown a promise of a reference and given no way to reach one.
 *
 * There is no numbered reference list to point them at — the cards are chips carrying a host and
 * a title — so the promise cannot be honoured and the number is removed instead. Only groups made
 * entirely of digits and separators are touched, in either digit set, and a fenced code block is
 * left alone: `arr[0]` in an answer about programming is not a footnote.
 */
const ORPHAN_REF_RE = /\[\s*[0-9٠-٩]+(?:\s*[,،andو-]\s*[0-9٠-٩]+)*\s*\]/gu;
export function dropOrphanRefNumbers(text) {
  return String(text ?? '')
    .split(/(```[\s\S]*?```|`[^`\n]*`)/u)
    .map((chunk, index) => (index % 2 === 1 ? chunk : chunk.replace(ORPHAN_REF_RE, '')))
    .join('')
    .replace(/[ \t]+([.،؟!:؛])/gu, '$1')
    .replace(INNER_RUN_RE, foldInnerRun)
    .replace(/[ \t]+\n/gu, '\n')
    .trim();
}

/**
 * ── P5 §٣: THE UNITS THIS ANSWER MAY BE HANDED OVER IN ──────────────────────
 *
 * WHAT THIS IS NOT. It is not a second review and it decides not one byte of what ships.
 * `deliveredText` is composed by the caller exactly as it was before this function existed;
 * everything here runs AFTER it and may only ever return PREFIXES of it. If anything at all
 * is off, it returns an empty list and the answer is delivered in one piece — which is what
 * this path does today.
 *
 * WHY THE STREAM MAY BE CONSTRUCTED HERE and not before the first character: all three of the
 * end-of-answer arguments are known by this point — `khilafSignal` and `truncatedFrom` have
 * both run — so nothing is guessed. They were also measured not to reach a released unit even
 * when they ARE guessed; see tools/stream-p1/deferred-args.cjs.
 *
 * THE ARGUMENTS ARE NORMALISED THE WAY ./review.js NORMALISES THEM, and that is not tidiness.
 * The seam turns anything that is not literally true or false into `null`. A stream built on
 * the raw values would judge the same sentences under a different reading of the same signal,
 * so its units would not be prefixes of the text the seam produced — and every one of them
 * would then be discarded by the check below, silently and for a reason nobody would find.
 *
 * AND THE PREFIX IS CHECKED, NEVER ASSUMED. `dropOrphanRefNumbers` runs on the whole text
 * after the reviewer. §٢ makes it unable to reach a released unit; this proves that claim on
 * every answer instead of trusting it once.
 */
function unitsForDelivery({
  streaming, readerText, deliveredText, domain, mode, khilaf, truncated, evidence, degraded,
}) {
  if (!streaming || !streaming.enabled) return [];
  try {
    const stream = createSentenceStream({
      evidence,
      domain: domain === 'fiqh' || domain === 'general' || domain === 'mixed' ? domain : 'general',
      mode: String(mode || ''),
      khilafFromOpinions: khilaf.khilafFromOpinions === true || khilaf.khilafFromOpinions === false
        ? khilaf.khilafFromOpinions : null,
      opinionCount: Number.isInteger(khilaf.opinionCount) && khilaf.opinionCount >= 0
        ? khilaf.opinionCount : null,
      truncated: truncated === true || truncated === false ? truncated : null,
      // The takhrij lock is applied ONCE, by the caller's seal, over the finished text. Handing
      // pages here as well would lock twice, and the second lock would be judging text the
      // first had already changed.
      sources: [],
    });
    const released = [...stream.push(readerText)];
    const closed = stream.end();
    const head = released.join('\n');
    if (closed.violations.length) {
      degraded.push(`stream_units_withheld:violations:${closed.violations.length}`);
      return [];
    }
    if (!head) return [];
    if (!deliveredText.startsWith(head)) {
      // The composition after the reviewer moved a byte the stream had released. Nothing is
      // patched and nothing is handed over early: the answer goes out whole and the fact is named.
      degraded.push('stream_units_withheld:not_a_prefix');
      return [];
    }
    return released;
  } catch (error) {
    // A stream that throws is a stream that says nothing. The answer is unaffected.
    degraded.push('stream_units_withheld:threw');
    console.warn('[free-brain/units] sentence stream threw:', String(error?.message || error));
    return [];
  }
}

function textOf(content) {
  return (Array.isArray(content) ? content : [])
    .filter((block) => block && block.type === 'text')
    .map((block) => String(block.text || ''))
    .join('');
}

/**
 * ── THE READER'S TEXT IS EVERY WORD THE MODEL WROTE, IN ORDER (§٢) ──────────
 *
 * WHAT THIS REPLACES, AND WHAT IT COST. Until this function existed the loop kept the prose of
 * the LAST call only: a round whose `stop_reason` was `tool_use` had its text blocks pushed into
 * the conversation history and read by nobody. MEASURED on the owner's twenty-question message,
 * on the preview, with the round ledger above:
 *
 *   round 1  text+6×tool_use     82 chars      round 3  text+tool_use     883 chars
 *   round 2  text+4×tool_use     81 chars      round 4  text (end_turn)  3707 chars
 *
 * 1,046 characters written and discarded, and the 3,707 that survived OPENED AT «٦.» — the model
 * had already answered one through five, in round 3, into a block this loop dropped on the floor.
 * That is the whole of the defect: not a truncation, not a token ceiling, and not the model
 * failing to answer. It answered, and the loop deleted the answer.
 *
 * THE TRAP §٢ NAMES IS HANDLED BY MEASUREMENT, NOT BY HOPE. If a later call REWRITES what an
 * earlier one already said, plain concatenation delivers it twice. So a part that another part
 * already contains — folded, because a re-indented or re-marked repeat is the same text — is
 * dropped, and the longer one survives. Equal-length duplicates keep the earlier.
 *
 * ── AND THE FOLD IS `restateKey`'s, BECAUSE ONE CITATION MARKER IS NOT NEW PROSE ─────
 *
 * MEASURED, turn F14 of EZIK-RAW-CORPUS-2026-08-19.jsonl, driven on this tree. Two rounds, no
 * stream, `stop_reason: end_turn`:
 *
 *   round 1   860 chars
 *   round 2   872 chars — round 1 again, word for word, with ONE «[1]» added mid-paragraph
 *
 * Whitespace folding alone made neither part contain the other, so BOTH were kept and the join
 * wrote 533 characters twice — a whole paragraph, its `<steps>` card and its `<suggestions>`
 * card, delivered to the reader a second time. It is the owner's duplicated-paragraph witness of
 * 20 September, and it is a REPETITION and not an invention: nothing false is written, the same
 * true paragraph is written twice.
 *
 * THIS FILE HAD ALREADY SETTLED THE SAME QUESTION ONE FUNCTION OVER. `withoutRestatedHead` asks
 * «did this round say the head again?» and answers it through `restateKey`, whose own comment
 * names the rule in as many words — «a harakah is not new prose» — after measuring the identical
 * defect from the other side. Two spellings of one word must not be two rules, and a citation
 * marker the reviewer re-derives from the evidence table is not prose either. So the SAME key is
 * reused here rather than a second vocabulary invented beside it.
 *
 * AND IT STAYS A CONTAINMENT TEST, NOT A SIMILARITY TEST. What is dropped is a part another part
 * holds WHOLE after the fold — every character of it, in order. A paragraph that merely opens
 * like another keeps its place. `wins` still reads the RAW lengths, so the richer part — the one
 * carrying the citation — is the one that survives, which is the direction the reviewer needs.
 * A part that folds away to nothing (markers alone) is weighed on the old whitespace fold, so it
 * cannot be swallowed by every neighbour at once.
 */
export function joinRoundTexts(parts) {
  const kept = (Array.isArray(parts) ? parts : [])
    .map((part) => String(part ?? '').trim())
    .filter(Boolean);
  // See the doc comment above `joinRoundTexts`: the tree’s own «is this the same prose?»
  // key, with the whitespace fold kept as the floor for a part that folds away to nothing.
  const fold = (value) => restateKey(value) || value.replace(/\s+/gu, ' ');
  return kept
    .filter((part, index) => !kept.some((other, otherIndex) => {
      if (otherIndex === index) return false;
      const wins = other.length > part.length
        || (other.length === part.length && otherIndex < index);
      return wins && fold(other).includes(fold(part));
    }))
    .join('\n\n');
}

/**
 * ── §٢ (V3): A PART THE READER ALREADY HAS IS NOT DROPPED FROM THE JOIN ─────
 *
 * `joinRoundTexts` above deletes a part that a LONGER part contains, and deletes the later of two
 * equal-length twins. Both rules are right when nothing has been delivered yet: they are what
 * stops a model that restates its draft from shipping the draft twice.
 *
 * They are wrong for exactly one part. When a round's units were accepted by the reader, its text
 * is on the reader's screen. Deleting it from the answer does not undo it — it produces a final
 * text that does NOT begin with what was sent, and the writer's only honest response to that is to
 * close the stream on the prefix and drop the rest of the answer. A rule meant to remove a
 * duplicate would then be removing the answer.
 *
 * SO ONE PART IS PINNED, AND IT IS ALWAYS INDEX 0. The head gate is what makes that true rather
 * than a hope: a round is streamed only while `written` is empty, so the streamed round's prose is
 * the first element there is. Nothing else about the join changes — the pinned part still deletes
 * later parts it contains, and the parts behind it are still weighed against each other exactly as
 * before.
 *
 * AND IT IS SCOPED TO THE STREAMED TURN. A turn that never had a unit accepted calls
 * `joinRoundTexts` and takes byte-for-byte what it takes today.
 *
 * THE PRICE IS DUPLICATED TEXT, and it is a real price: if the finishing round restates the head,
 * the reader now reads it twice. That cost is measured rather than assumed — see
 * `tools/stream-p6/head-pin-cost.cjs`.
 */
export function joinRoundTextsHeadPinned(parts) {
  const kept = (Array.isArray(parts) ? parts : [])
    .map((part) => String(part ?? '').trim())
    .filter(Boolean);
  // See the doc comment above `joinRoundTexts`: the tree’s own «is this the same prose?»
  // key, with the whitespace fold kept as the floor for a part that folds away to nothing.
  const fold = (value) => restateKey(value) || value.replace(/\s+/gu, ' ');
  return kept
    .filter((part, index) => {
      // THE ONE DIFFERENCE FROM `joinRoundTexts`, AND IT IS THIS LINE.
      if (index === 0) return true;
      return !kept.some((other, otherIndex) => {
        if (otherIndex === index) return false;
        const wins = other.length > part.length
          || (other.length === part.length && otherIndex < index);
        return wins && fold(other).includes(fold(part));
      });
    })
    .join('\n\n');
}

/**
 * ── ق٥٨ §١: A HEAD THE REWRITE RESTATED IS NOT PUT IN FRONT OF ITSELF ──────
 *
 * THE PRICE `joinRoundTextsHeadPinned` NAMES IN ITS OWN DOC — «if the finishing round restates
 * the head, the reader now reads it twice» — CAME DUE, on the first real battery and not in a
 * fixture. The owner asked for the ترجيح of a named shaykh; the emitted head was two sentences,
 * the reject door asked for a rewrite, the rewrite opened by restating those two sentences, and
 * the pin put them in front of themselves. What reached the reader opened with the same two
 * sentences twice, 137 characters of a 463-character answer.
 *
 * THE PIN IS NOT WHAT IS WRONG AND IT IS NOT WHAT IS REMOVED. Dropping the head from the join is
 * the defect ق٥٧ §٤/٣ closed by measurement: a delivery that no longer opens with the bytes the
 * reader has makes the writer close the stream on the head and drop the whole tail. So the head
 * still goes in at index 0, byte for byte, and what changes is the TAIL: the part of it that
 * merely says the head again is not carried a second time.
 *
 * SENTENCE GRANULARITY, AND THAT IS THE WHOLE OF THE SAFETY. A longest-common-prefix rule would
 * cut «الصلاة ركن من أركان الإسلام.» against «الصلاة ركن عظيم.» after «الصلاة ركن » and hand the
 * reader the fragment «عظيم.». Only WHOLE leading sentences of the head are recognised, in order,
 * and only whole sentences of the tail are dropped — so what survives is always a sentence
 * boundary the model itself wrote.
 *
 * AND «THE SAME SENTENCE» IS MEASURED THE WAY THE PIPELINE ALREADY MEASURES IT: the emitted head
 * is the reviewed, citation-stripped form, so the comparison strips citations and orphan
 * reference numbers, folds whitespace, and ignores a trailing terminator — a rewrite that closed
 * the restated sentence with «،» where the head closed it with «.» restated it all the same.
 * Nothing wider: this may not become a paraphrase test, because a paraphrase is new prose.
 */
const RESTATE_STRIP_END = /[.،؛:!؟…]+$/u;
// ── AND A HARAKAH IS NOT NEW PROSE ──────────────────────────────────────────────────────
//
// MEASURED, by driving the real turn against a scripted provider (the shape §H4 of
// guards/reject-door-guard.cjs drives): a tool round, a streamed write whose named sentence the
// reviewer rejects, and a rewrite that restates the emitted head. With the restatement spelled
// EXACTLY as the head was, this key matched and the tail was dropped. With one single harakah on
// one word — «الصلاةُ» where the delivered head carried «الصلاة» — the keys differed, the walk
// broke at the FIRST sentence, `hi` stayed 0, and NOTHING was dropped. The turn delivered:
//
//     الصلاة ركن من أركان الإسلام.
//     الصلاةُ ركن من أركان الإسلام.
//
// That is the owner's duplicated block: a mark the model added on the way back, and the whole
// restatement shipped underneath the bytes the reader already had. The break is at the first
// sentence or at any later one — a mark on sentence three leaves sentences three onward doubled,
// which is why a heading like «ثانيًا» can appear twice while the text above it does not.
//
// SO THE MARKS ARE FOLDED, AND ONLY FOR THE COMPARISON. This is the same tolerance the paragraph
// above already grants the terminator, for the same reason and no further: «الصلاةُ» and «الصلاة»
// are one word spelled two ways, not a paraphrase. §٢ of this file settled the identical question
// for PROMISE_RE in the identical way — «the model writes «سأتحقّق» and «سأتحقق» in the same
// answer; two spellings of one word must not be two rules» — and `foldMarks` is that same folder,
// reused rather than re-declared. `withoutRestatedHead` returns `t.slice(...)`, the ORIGINAL
// bytes, so nothing folded is ever delivered; the fold decides only whether a sentence is a
// restatement. THIS STILL DOES NOT BECOME A PARAPHRASE TEST: a word that differs by a LETTER
// differs here too, and the sentence is kept.
const restateKey = (value) => foldMarks(
  foldWs(dropOrphanRefNumbers(stripCitations(String(value ?? '')))),
).replace(RESTATE_STRIP_END, '');

/** The [start, end) ranges of the sentences in `text`, terminator included. */
function sentenceRanges(text) {
  const source = String(text ?? '');
  const ranges = [];
  let start = 0;
  for (let i = 0; i < source.length; i += 1) {
    if (!SENTENCE_END.test(source[i])) continue;
    let end = i + 1;
    if (source.slice(start, end).trim() !== '') ranges.push({ start, end });
    while (end < source.length && /\s/u.test(source[end])) end += 1;
    start = end;
    i = end - 1;
  }
  if (start < source.length && source.slice(start).trim() !== '') {
    ranges.push({ start, end: source.length });
  }
  return ranges;
}

// ── [111-roots-55] · A REWRITE THAT SAYS ITSELF TWICE IS NOT A FILLED ANSWER ────────────────────────
// MEASURED on the preview of 20308f8 (roots R1 Q10 «طالب علم», `empty_retry:filled`): the empty door replayed the
// draft and asked for the missing substance; the rewrite came back as the draft's list AND the same list again
// («أن يكون متقوّماً، أي يُباح الانتفاع به شرعاً…» twice, «أن يكون محرزاً…» twice, five lines in all), and it was
// adopted — the reader got the answer written twice. `withoutRestatedHead` only drops an identical OPENING.
// The door now also refuses a candidate whose prose repeats itself: a line of five words or more whose word set
// is ≥ 70% the same as an earlier line's, three times or more. Card blocks («<steps>» summarising the prose is a
// shape the model uses on purpose) are not read. Measured over all 144 live turns of roots rounds 1–3: that
// answer scores 5, no other scores above 1.
export const RESTATED_LINES_REFUSED = 3;
export function restatesItself(text) {
  const prose = String(text == null ? '' : text).replace(/<(\w+)\b[^>]*>[\s\S]*?<\/\1\s*>/gu, ' ');
  const wordsOf = (line) => foldMarks(line).replace(/[^\p{Script=Arabic}\s]/gu, ' ').split(/\s+/u).filter((w) => w.length > 1);
  const lines = prose.split(/\n|(?<=[.؟!])\s+/u).map(wordsOf).filter((w) => w.length >= 5).map((w) => new Set(w));
  let restated = 0;
  for (let i = 1; i < lines.length; i += 1) {
    const a = lines[i];
    if (lines.slice(0, i).some((b) => {
      let common = 0;
      for (const w of a) if (b.has(w)) common += 1;
      return common / (a.size + b.size - common) >= 0.7;
    })) restated += 1;
  }
  return restated;
}

export function withoutRestatedHead(head, tail) {
  const h = String(head ?? '');
  const t = String(tail ?? '');
  if (h.trim() === '' || t.trim() === '') return t;
  const headRanges = sentenceRanges(h);
  const tailRanges = sentenceRanges(t);
  let hi = 0;
  let ti = 0;
  while (hi < headRanges.length && ti < tailRanges.length) {
    const a = restateKey(h.slice(headRanges[hi].start, headRanges[hi].end));
    const tailSentence = t.slice(tailRanges[ti].start, tailRanges[ti].end);
    // BATCH 4 [b37] — the head was delivered through `deliverableText`, which drops the sentences
    // that narrate the tool; a restating rewrite still carries them. They are skipped here, as they
    // are skipped on delivery, or the restated head behind them is never recognised and the reader
    // reads it twice (reject-door-guard §J, «لم أجد في المصادر المتاحة…» at the head).
    const b = restateKey(tailSentence);
    if (a !== b && (isToolAnnouncement(tailSentence) || isToolResultReport(tailSentence)
      || isToolHoldingsReport(tailSentence))) {
      ti += 1;
      continue;
    }
    // A tail piece that is nothing but a reference marker carries no prose to duplicate, and
    // the head it trails was delivered with its markers stripped, so it is skipped rather than
    // read as a mismatch. Only ever INSIDE a run that has already matched something.
    if (b === '' && hi > 0) { ti += 1; continue; }
    if (a === '' || a !== b) break;
    hi += 1;
    ti += 1;
  }
  if (hi === 0) return t;
  if (ti >= tailRanges.length) return '';
  return t.slice(tailRanges[ti].start);
}

/**
 * ── §٢: COLLECTED IS NOT DELIVERED ──────────────────────────────────────────
 *
 * WHAT THIS DOES NOT UNDO. `joinRoundTexts` above still keeps every word the model wrote, in
 * order, and `written.push(roundText)` above still runs before `stop_reason` is tested. The
 * lost-text repair is not reopened: the prose is still COLLECTED. What changes is that one class
 * of collected line is not DELIVERED.
 *
 * WHAT IS DROPPED, MEASURED AND NOT TASTED. Six literal lines reached readers on the twenty fiqh
 * answers of the 2026-08-17 X-ray (EZIK-XRAY-CC-REPORT-2026-08-17.md, XI-03), five of them as the
 * FIRST line of the sheet:
 *
 *   «سأبحث لك في فتاوى العلماء عن هذه المسألة تحديداً.»            answer 15/1, first line
 *   «سأبحث لك في الفتاوى المتخصصة في هذه المسألة تحديداً.»         answer 15/2, first line
 *   «سأتحقق من هذه المسألة الدقيقة.»                               answers 19/1 and 19/2, first line
 *   «هذه المسألة من دقائق أحكام الزكاة، وفيها تفصيل يستحق أن أستوثق منه لك.»   answer 18/2, first line
 *   «سأتحقق لك من المسألة في فتاوى العلماء لأزيدك اطمئنانًا بالدليل.»         answer 20/1, mid-answer
 *
 * Every one of them is the same shape: the model says what it is ABOUT TO DO with a tool. None of
 * them says anything a reader asked for. `instructions.js` already forbids writing them; a
 * prohibition the code does not enforce is a prohibition that was measured to fail.
 *
 * WHERE THE LINE IS DRAWN, AND WHY IT IS NOT «SHORT» OR «FIRST». Two properties must BOTH hold
 * before a sentence is dropped:
 *
 *   1. it announces a first-person move to a tool  (PROMISE_RE), and
 *   2. it carries no answer content at all         (ANSWER_CONTENT_RE)
 *
 * The second clause is the whole safety of this filter and it is why the fifth witness above is
 * handled by measurement rather than by length: at 71 characters it is LONGER than «الجمع للمسافر
 * جائز عند الحاجة.», which must never be dropped. A length rule would have deleted the answer and
 * kept the announcement. A sentence that both announces and answers — «سأتحقق من المدة، والجمع
 * للمسافر جائز عند الحاجة.» — is delivered WHOLE, because half a sentence is a third defect.
 *
 * DIACRITICS ARE FOLDED BEFORE MATCHING, on a copy. The model writes «سأتحقّق» and «سأتحقق» in the
 * same answer; two spellings of one word must not be two rules, and the shipped text is never the
 * folded one.
 */
// 064B..065F harakat and the extra marks · 0670 dagger alef · 0640 tatweel · 06D6..06ED the
// recitation marks. Written as ESCAPES: a combining mark pasted into a character range is
// invisible in a diff and unmatchable by an editor, which is how a fold silently stops folding.
const ARABIC_MARKS_RE = /[ً-ٰٟـۖ-ۭ]/gu;
const foldMarks = (value) => String(value ?? '').replace(ARABIC_MARKS_RE, '');

/**
 * ── §٢ (D): THE PERSON IS PART OF THE VERB, AND IT WAS THE PART THAT WAS MISSING ─
 *
 * MEASURED ON PRODUCTION, 17 August, verbatim: «فلنبحثِ المسألةَ بلفظٍ أدقّ.» It announces a move
 * to a tool in exactly the way «سأبحث» does. The list below could not see it because every entry
 * in it was spelled with the first person SINGULAR prefix أ — so «نبحث», the same verb one person
 * over, was a word the rule had never been shown.
 *
 * THAT IS THE FOURTH TIME A LIST OF SPELLINGS HAS FAILED: the narrow Arabic list, then English,
 * then another Arabic form, then Codex's إضافة form. §٢ forbids a fifth list, so the entry here is
 * a ROOT and the person is GENERATED: `[أن]` is «I» and «we», and one entry now covers both.
 *
 * THE COHORTATIVE TAKES A SMALLER SET, DELIBERATELY. «فلنبحث» is an announcement; «ولنعد إلى
 * المسألة» is a turn of phrase inside an answer, and the two have the same shape. So the لـ frame
 * is given only the verbs that ARE a move to another search — which is what §٢ names — and the
 * rest keep the frames they already had.
 */
// The roots a turn uses to say «not yet — first I go and look». Folded spelling only, and with
// the person prefix left OFF: it is supplied on the next line.
// BATCH 4 [b37] — «رجع» joins the roots: «فدعني أرجع إلى مصادره» is «أراجع» in another form.
const PROMISE_ROOT = 'بحث|تحقق|تأكد|ستوثق|ستوضح|ستفسر|راجع|رجع|طلع|ستعرض|جيب|عود|كمل|واصل|تابع|ستكمل';
// First person, singular or plural. «أبحث» and «نبحث» are one entry and not two.
const PROMISE_VERB = '[أن](?:' + PROMISE_ROOT + ')';
// The subset that is a move to ANOTHER SEARCH, and the only one the cohortative frame takes.
const SEARCH_MOVE_VERB = '[أن](?:بحث|تحقق|تأكد|ستوثق|ستوضح|ستفسر|ستعرض)';
// The frames that put one of those verbs in the future, in a request for leave, or in the
// first-person-plural exhortation the production line used. A bare «أبحث» is present tense and
// can be part of an answer, so no frame means no match.
const PROMISE_RE = new RegExp(
  '(?:^|[\\s،؛:.«"(])(?:'
  + 'س' + PROMISE_VERB                                           // سأبحث · سنبحث
  + '|[فو]?ل' + SEARCH_MOVE_VERB                                 // لنبحث · فلنبحث · ولأتحقق
  // [b37] — with the «ف»/«و» Arabic writes onto it: «فدعني أتأكد من مصدره».
  + '|[فو]?(?:دعني|دعنا|دعونا|هيا|اسمح لي|امهلني|أمهلني)\\s+(?:أن\\s+)?' + PROMISE_VERB
  + '|(?:أن|بأن|لكي|كي|حتى)\\s+' + PROMISE_VERB                   // يستحق أن أستوثق
  + '|[أن](?:كمل|واصل|تابع|ستكمل)\\s+(?:ال)?بحث'                  // أكمل البحث · نواصل البحث
  + ')', 'u');
// Anything that makes the sentence an answer rather than a promise: a citation marker, any digit,
// a card the client draws, scripture between the ornate parentheses, or a ruling word. Presence of
// ANY of these keeps the sentence, whole, however it opened.
const ANSWER_CONTENT_RE = new RegExp(
  '\\[\\[|[0-9٠-٩]|﴿'
  + '|<(?:verse|surah|hadith|steps|suggestions|source|board|document|dhikr|worship)\\b'
  + '|(?:يجوز|جائز|يحرم|حرام|محرم|واجب|يجب|تجب|فرض|مستحب|يستحب|مندوب|مكروه|مباح|سنة'
  + '|صحيح|يصح|تصح|باطل|ينقض|بأس|حرج|نصاب|ركعة|ركعات|قال الله|قال تعالى|روى|عن النبي)', 'u');

// The lexical half of the observed reader-directed offer is already present in the shipped reply
// examples in system-prompt.js. The other half is structural: the block must end as a question.
// Both are folded before matching; the delivered bytes are never folded.
const READER_OFFER_RE = /(?<![\p{Script=Arabic}\p{M}])\u{62A}\u{628}\u{63A}\u{649}(?![\p{Script=Arabic}\p{M}])/u;
const READER_QUESTION_END_RE = /[?\u{61F}]\s*$/u;

// Source-resolved protection marks: CITE_RE above; CARD_TAG_NAMES and QURAN_SPAN_RE in
// output-reviewer.js; and the quote delimiters consumed by updateQuoteChar in that same file.
// A partial or closing-only mark is protected too: uncertainty means KEEP.
const CHATTY_TAIL_CITATION_RE = new RegExp(CITE_RE.source, 'u');
const CHATTY_TAIL_CARD_RE = /<\/?(?:verse|surah|hadith|steps|suggestions|source|board|document|dhikr|worship)\b/iu;
const CHATTY_TAIL_TRANSMITTED_RE = /[\u{FD3F}\u{FD3E}\u{AB}\u{BB}\u{201C}\u{201D}"]/u;
const SUBSTANTIVE_TEXT_RE = /[\p{L}\p{N}]/u;

// SPEED PIPES2 fix 7 (order EZIK-SPEED-PIPES2-ORDER-2026-09-28, item 4): AN OFFER TO SEARCH AGAIN IS A PROMISE TOO.
// MEASURED (round 7, question 6, which the before-writing path handed to this path after its own sources did not
// answer): the answer closed on «إن شئت أن أفرد بحثا عن نص ابن قدامة في «المغني» تحديدا بصياغة أخرى، فقل لي وأعاود
// التنقيب عنه.» PROMISE_RE does not see it: its frame is the reader's leave («إن شئت … فقل لي»), not the future or
// the cohortative, and «أفرد بحثا» / «أعاود التنقيب» are not among its roots. The owner (2026-09-27): the path
// searches; it does not ask to. A sentence that offers, on the reader's word, to search / look / verify again --
// and carries no answer content (ANSWER_CONTENT_RE, as for every promise) -- is dropped the same way.
const SEARCH_OFFER_RE = new RegExp(
  '(?:^|[\\s،؛:.«"(])[وف]?(?:إن|ان|إذا|اذا|لو)\\s+(?:شئت|أردت|اردت|رغبت|أحببت|احببت)'
  + '[^.؟!]*?(?:بحث|أبحث|نبحث|التنقيب|أنقب|ننقب|أعاود|نعاود|أراجع|نراجع|أتحقق|نتحقق|أفتش|نفتش|أستقصي|أتتبع)', 'u');

// The adversatives that answer the sentence before them (PIPES2 fix 8), with the comma a writer may put after them.
const ORPHAN_ADVERSATIVE_RE = /^\s*(?:و?لكن(?:ّ)?|غير أن|إلا أن|بيد أن|و?مع ذلك)(?![\p{Script=Arabic}\p{M}])[\s،,]*/u;

/** TRUE when this sentence is an announcement of a move to a tool and nothing else. */
export function isToolAnnouncement(sentence) {
  const folded = foldMarks(sentence).trim();
  if (!folded) return false;
  if (ANSWER_CONTENT_RE.test(folded)) return false;
  return PROMISE_RE.test(folded) || SEARCH_OFFER_RE.test(folded);
}

/**
 * ── §٣: THE FOURTH CLASS — PROSE THAT REPORTS ON THE TOOL RUN ───────────────
 *
 * MEASURED on preview and on production, in the round that shipped the filter above:
 *
 *   «تلك النتائجُ التي وصلتني كانت بحثًا عن كلمة "تجربة"…»
 *        preview, the arithmetic and the gold answers — EZIK-FIX-A-MERGE-REPORT-2026-08-17.md:249
 *   «نتيجة البحث لم تُعطِني سعراً حقيقيّاً لجرام الذهب اليوم؛ ما ظهر مجرد معلومات عامة عن عنصر
 *    الذهب الكيميائيّ، لا سعرَ سوقٍ.»
 *        production — EZIK-FIX-A-PUBLISH-REPORT-2026-08-17.md §٤, the reviewer's own `before`
 *
 * IT IS PAST TENSE, SO `PROMISE_RE` DOES NOT MATCH IT — AND MUST NOT. That regex is a rule about a
 * promise to go and look. Widening it to the past would make «سأبحث» and «بحثتُ» one rule, and it
 * would begin eating sentences that report a FINDING. This is a separate class with its own test.
 *
 * WHERE THE LINE IS, AND IT IS NOT «MENTIONS SEARCH». A sentence telling the reader that THE
 * INFORMATION DID NOT HOLD UP is true news the reader is owed — it is the very sentence the
 * reviewer substitutes when it destroys an unsupported dynamic claim. What is dropped is the
 * DESCRIPTION OF WHAT THE TOOL DID: what it was queried with, what came back, and that what came
 * back was general or useless. Three properties must ALL hold — the same discipline as
 * `isToolAnnouncement`, and for the same reason:
 *
 *   1. the search or its results is the TOPIC of the sentence   (TOOL_TOPIC_RE), and
 *   2. the predicate REPORTS ON that run                        (TOOL_REPORT_RE), and
 *   3. it carries no answer content at all                      (ANSWER_CONTENT_RE, shared)
 *
 * THE TWO SENTENCES THAT MUST SURVIVE fail clause 1 BY CONSTRUCTION, because their topic is the
 * evidence or the writer and never the search:
 *
 *   «لم يصلني مصدرٌ مؤرّخ يمكن أن يثبت هذه المعلومة المتغيّرة في هذه الدورة.»  ← the reviewer's own line
 *   «لم أجد في بحثي عن هذه المسألة نصًّا لعالمٍ بعينِه.»                       ← disclosure to the reader
 *
 * The second one MENTIONS the search and survives anyway. That is deliberate, and it is the
 * witness that kills a mutant widening this to every mention of البحث.
 */
/**
 * ── §٢ (D): THE TOPIC IS A POSITION, NOT A PHRASE ───────────────────────────
 *
 * MEASURED ON PRODUCTION, 17 August, verbatim: «النتيجةُ التي وردتْ تتحدّث عن… ولا تُجيبُ عن
 * حالتِك بعينِها.» The list this replaces knew «النتائج التي وصلتني» and did not know «النتيجة
 * التي وردت» — the SAME noun in the singular, followed by the SAME relative clause on a verb the
 * list had not been shown. A number and a conjugation, and the class walked straight through.
 *
 * SO THE NOUN IS GENERATED AND THE TOPIC IS FOUND BY POSITION. Definiteness (`ال`), number
 * (نتيجة / نتائج) and the possessive (بحثي / بحثنا) are written once as a shape rather than
 * enumerated as spellings, and the noun only counts when it is the MUSNAD ILAYH — when the
 * sentence, or the clause after a `؛`, OPENS with it, behind nothing but a coordinating particle,
 * a sentence particle or a demonstrative.
 *
 * A PREPOSITION IN FRONT OF IT MAKES IT AN ADJUNCT, AND AN ADJUNCT IS NEVER THE TOPIC. That is
 * not a special case bolted on for one witness; it is the whole reason «لم أجد في بحثي عن هذه
 * المسألة نصًّا لعالمٍ بعينِه» survives — «بحثي» sits behind «في», so the sentence is about what
 * the writer found and not about the run.
 */
// The nouns that NAME the tool run or what it came back with, as a shape. §٢ enumerates them:
// «النتيجة/النتائج/البحث/ما وصلني/ما وجدتُ». Number, definiteness and person are generated here
// rather than listed, which is the whole difference from the four lists that failed before it.
const SEARCH_NOUN = '(?:(?:ال)?(?:نتيجة|نتيجه|نتائج|حصيلة|مخرجات|بحث|بحوث)(?:ي|نا|ه|ها)?'
  + '|ما\\s+(?:وصلني|وصل|ظهر|رجع|عاد|جاءني|جاء|ورد|وردني|وجدته|وجدت|أعاده|أعادته))';
// The search, or what it returned, IN SUBJECT POSITION. The trailing lookahead is what stops
// «بحثت» from being read as «بحث» with something stuck to the end of it.
const TOOL_TOPIC_RE = new RegExp(
  '(?:^|؛)[\\s«"(\\[]*'                                          // the sentence, or the clause, opens
  + '(?:[وف]\\s*)?'                                              // …behind a coordinating particle
  + '(?:(?:إن|أن|لكن|بل|ثم|قد)\\s+)?'                            // …or a sentence particle
  + '(?:(?:هذه|هذا|تلك|ذلك)\\s+)?'                               // …or a demonstrative
  + SEARCH_NOUN
  + '(?![ء-ي])', 'u');
// …and the predicate that makes the sentence a REPORT ON that run rather than a finding from it.
// The negated arm is written as NEGATION + PERSON + ROOT, for the same reason the topic is written
// as a position: «لم تُعطِني» and «لا تُجيبُ» and «لا يفيد» are one rule with three conjugations,
// and the production line failed on the conjugation and not on the idea.
const REPORT_ROOT = 'جيب|عط|فد|فيد|سعف|تضمن|كف|نفع|تعلق';
const TOOL_REPORT_RE = new RegExp(
  '(?:^|\\s)(?:و)?(?:لم|لا|ما)\\s+[تيأن](?:' + REPORT_ROOT + ')[ء-ي]{0,4}'
  // …and the arm that DESCRIBES what came back instead of asserting it. This one is the widest in
  // the file and it is guarded twice over: the topic must still be the run, and ANSWER_CONTENT_RE
  // still keeps any sentence carrying a ruling, a citation or a number.
  + '|[تي](?:تحدث|تكلم|تناول|دور)\\s+(?:عن|حول)'
  + '|كان(?:ت)?\\s+(?:مجرد\\s+)?بحث'                                  // كانت بحثًا عن كلمة
  + '|(?:مجرد|محض)\\s+(?:معلومات|كلام|نتائج|إشارات)'                  // ما ظهر مجرد معلومات عامة
  + '|معلومات\\s+عامة'
  + '|(?:غير|ليست|ليس)\\s+(?:مفيدة?|ذات\\s+صلة|متعلقة|كافية?)'
  + '|لا\\s+(?:علاقة\\s+لها|صلة\\s+لها)', 'u');

/**
 * §٢'s «حدٌّ لا يُخرَق»: A SENTENCE SAYING THE INFORMATION DID NOT HOLD IS TRUE NEWS, AND STAYS.
 *
 * It is a clause of its own rather than a consequence of the two tests above, and that is the
 * point of it. Both of those get widened every time a class walks through them, and a limit that
 * survives only because no widening has happened to reach it yet is not a limit. This one is
 * consulted FIRST and answers for itself.
 */
const NOT_ESTABLISHED_RE = new RegExp(
  '(?:لم|لا|ما)\\s+(?:[يت]ثبت|[يت]صح|[أن]جد|[يت]صلني|وصلني|[أن]عثر|[يت]رد)'
  + '|(?:غير|ليس|ليست)\\s+(?:ثابت|صحيح|مؤكد)', 'u');

// A deliberately WIDE pre-filter for the line-level fast path, and nothing else. A fast path that
// UNDER-admits is a filter that silently stops filtering — which is how §٣'s class would have gone
// on being delivered while every assertion about it stayed green. This one only has to be cheap;
// it never has to be right, because the decision belongs to `isToolResultReport` alone.
const TOOL_MENTION_RE = /(?:بحث|نتائج|نتيجة|مصادر)/u;

// ── BATCH 4 [b37] · WHAT THE TOOL HAS OR HAS NOT GOT IS NOT THE READER'S BUSINESS ───────────
// MEASURED on the owner's battery at 92d3c7d: «Hadith هذا لم يرد نصه الصريح في المادة المتاحة لدي حتى
// الآن، فدعني أتأكد من مصدره بدقة.»، «سؤال يمس صميم الفقه الحنفي، فدعني أرجع إلى مصادره لأجيبك بدقة.»،
// «لم أجد في المصادر المتاحة إجابة خاصة بهذا السؤال بالضبط، فأحيلك إلى…». The owner's contract: the
// narration of what the tool did or did not find goes WHOLE — «دعني أرجع/أتأكد/أبحث» (the promise
// class above, now with its «ف» and «أرجع») and «في المادة/المصادر المتاحة لدي» (this one). A
// sentence that also carries a ruling keeps it, whole, as every class here does: fiqh first.
const TOOL_HOLDINGS_RE = /(?:^|\s)(?:[وف]?(?:في|من|ضمن))\s+(?:ال)?(?:مادة|مواد|مصادر|مراجع|نصوص|بيانات|ملفات|كتب|معلومات)\s+(?:ال)?(?:متاحة|متاحه|متوفرة|متوفره|التي\s+(?:لدي|بين\s+يدي|عندي))|(?:المتاحة|المتوفرة)\s+(?:لدي|لي|عندي)(?![ء-ي])/u;
/** TRUE when this sentence narrates what the tool has or lacks, and carries no answer. */
// The ruling nouns ANSWER_CONTENT_RE does not list («والراجح الجواز، ولم أجد في المصادر المتاحة
// خلافه» is a ruling first): any of them keeps the sentence whole.
const HOLDINGS_RULING_RE = /(?:الراجح|الأرجح|الصحيح|الجواز|الوجوب|التحريم|الحرمة|الكراهة|الاستحباب|الإباحة|المنع|الجمهور|المذهب|يلزم|ينبغي|لا يلزم|الأحوط)/u;
export function isToolHoldingsReport(sentence) {
  const folded = foldMarks(sentence).trim();
  if (!folded) return false;
  if (ANSWER_CONTENT_RE.test(folded) || HOLDINGS_RULING_RE.test(folded)) return false;
  return TOOL_HOLDINGS_RE.test(folded);
}
// …and the retrieval mechanism named to the reader: «ممن أخذ عنهم في هذا الملف». The phrase goes and
// the sentence it stood in stays, which leaves no hole: it is an adjunct at the end of its clause.
const RETRIEVAL_FILE_RE = /[ \t]*(?:[وف]?(?:في|من))\s+(?:هذا|هذه|تلك|ذلك)\s+(?:الملفّ|الملف|الملفات|الملفّات)(?![ء-ي])/gu;
// ...and letters of a script that is neither the reader's nor a Latin term: «這は» inside an Arabic
// line. Latin stays — a term or a name the answer means («WhatsApp»، «DNA») — and so do digits and
// symbols; a whole Latin line is `isForeignScriptLine`'s. The boundary is the Unicode script.
const OTHER_SCRIPT_RUN_RE = /[ \t]*[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Cyrillic}\p{Script=Greek}\p{Script=Hebrew}\p{Script=Devanagari}\p{Script=Thai}\p{Script=Armenian}\p{Script=Georgian}]+/gu;
const HAS_ARABIC_LETTER_RE = /[ء-ي]/u;
/** An Arabic line with the stray letters of other scripts taken out, and nothing else. */
export function withoutStrayScripts(line) {
  const value = String(line ?? '');
  if (!HAS_ARABIC_LETTER_RE.test(value)) return value;
  return value.replace(OTHER_SCRIPT_RUN_RE, '').replace(RETRIEVAL_FILE_RE, '');
}

/** TRUE when this sentence reports on the tool run instead of answering from it. */
export function isToolResultReport(sentence) {
  const folded = foldMarks(sentence).trim();
  if (!folded) return false;
  // §٢'s limit, and it is consulted first: news that the information did not hold is owed
  // to the reader whatever else the sentence is shaped like.
  if (NOT_ESTABLISHED_RE.test(folded)) return false;
  if (ANSWER_CONTENT_RE.test(folded)) return false;
  return TOOL_TOPIC_RE.test(folded) && TOOL_REPORT_RE.test(folded);
}

/**
 * ── §١ (C): THE FIFTH CLASS — MACHINE PROSE THAT IS NOT IN THE READER'S SCRIPT ─
 *
 * WHY THE FOUR CLASSES ABOVE DID NOT CATCH IT. Every one of them is a list of ARABIC PHRASES.
 * The owner's live production run of 17 August put this line at the head of an answer:
 *
 *   «I'll research each of these five questions in the authoritative sources.»
 *
 * It announces a move to a tool exactly as «سأبحث» does, and `PROMISE_RE` cannot see it, because
 * `PROMISE_RE` is spelled in Arabic. WE CALIBRATED ON ONE SURFACE AND ENFORCED ON ANOTHER. A fifth
 * list of ENGLISH phrases would repeat the mistake one language later, so the rule here is about
 * the SCRIPT and the STRUCTURE and carries no vocabulary at all.
 *
 * THE RULE IS PER LINE AND BY MAJORITY, NEVER BY PRESENCE. §١ states both halves and each one is
 * a defect if dropped: an English TERM inside an Arabic sentence must survive, and a whole line of
 * English must not. So the unit is the line, and the test is the share.
 *
 * WHAT IS NOT COUNTED, AND WHY EACH EXCLUSION IS A WITNESS. Links are removed before counting, so
 * a line that is nothing but a URL scores zero letters and is never judged — a bare link is not
 * machine narration. Digits are not letters, so «85 gram» and «2.5%» weigh only what their letters
 * weigh. A fenced code block is exempt entirely (see `deliverableText`): a code block the reader
 * asked for is the one legitimately Latin thing an answer contains, and a fence is a STRUCTURAL
 * mark, so the distinction needs no guess about intent.
 *
 * THE TWO NUMBERS ARE MEASURED AND DECLARED, per §١'s «حدُّ الغلبةِ يُقاسُ ويُعلَن».
 * `node tools/latin-line-measure.mjs` prints both corpora and the gap between them. MEASURED
 * 2026-08-17 on this tree: every line of the machine corpus scores 1.000, and the answer corpus —
 * eleven lines, each carrying Latin on purpose — peaks at 0.440 («ويكتبُ في الطرفيّة: npm run
 * gates», 11 Latin letters against 14 Arabic). Two of its lines score no letters at all and are
 * held by the floor rather than by the share. So the gap is [0.440 .. 1.000], width 0.560, and the
 * shipped bound sits inside it with 0.310 of room below and 0.250 above.
 */
const LATIN_LETTER_RE = /[A-Za-z]/gu;
// The Arabic letters only: the harakat, the tatweel and the recitation marks are NOT letters, and
// counting them would make a fully vocalised Arabic sentence outweigh itself.
const ARABIC_LETTER_RE = /[ء-غف-يٮ-ٯٱ-ۓۺ-ۿ]/gu;
// Removed before counting. A line that is only a link has no letters left and is never judged.
const URL_IN_LINE_RE = /(?:https?:\/\/|www\.)\S+/giu;

// Source-resolved from CARD_TAG_NAMES, QURAN_SPAN_RE and updateQuoteChar in output-reviewer.js.
// BRAIN-A C1 (2026-11-11; report BRAIN-XRAY section 3, B19): `worship` too. The system prompt orders the manner of prayer, wudu,
// ghusl and tayammum answered by the card tag ALONE; a line holding only that tag is 20 to 24 Latin letters and no Arabic
// one, so this rule deleted the card itself (measured: H5-worship-tag, and a recorded turn of 19 August).
// CC17 P3 (2026-12-15; CC16, doc-title-rule.txt): `document` too. The opening tag of the reader's file with a title of one to
// four Arabic letters is 13 Latin letters against them, so this rule deleted the tag: the block lost its head and the file
// with it (at 82c1c9a3 the answer was then withheld; before it a dangling closing tag went out).
const FOREIGN_LINE_QUOTATION_MARK_RE = /(?:[\uFD3F\uFD3E]|<\/?(?:verse|surah|hadith|dhikr|worship|document)\b)/iu;

/** The share of a line's LETTERS that are Latin, with links excluded. Exported for the measure. */
export function latinScriptShare(line) {
  const bare = String(line ?? '').replace(URL_IN_LINE_RE, ' ');
  const latin = (bare.match(LATIN_LETTER_RE) || []).length;
  const arabic = (bare.match(ARABIC_LETTER_RE) || []).length;
  const letters = latin + arabic;
  return { latin, arabic, letters, share: letters ? latin / letters : 0 };
}

// Below this many letters there is not enough line to have a majority. It is what protects
// «cos(x) + sin(x) = 1» and «npm run gates» — four and eleven letters — from a rule about prose.
const LATIN_LINE_FLOOR = 12;
// Inside the measured gap [0.440 .. 1.000], and deliberately above a bare majority: 0.5 clears the
// highest ANSWER line by only 0.060, so one more English term in that sentence would cross it.
// Raising it to 0.95 would be equally measured and would leave a machine line that happens to
// carry one Arabic word room to survive, which is the defect. 0.75 is the middle of the gap.
const LATIN_LINE_SHARE = 0.75;

/** TRUE when this line is delivered prose whose script is not the reader's. */
export function isForeignScriptLine(line) {
  const measured = latinScriptShare(line);
  if (measured.letters < LATIN_LINE_FLOOR) return false;
  return measured.share > LATIN_LINE_SHARE && !FOREIGN_LINE_QUOTATION_MARK_RE.test(String(line ?? ''));
}

/**
 * ── §١ (D): CODE IS KNOWN BY ITS SHAPE, NOT BY ITS SHARE OF LATIN ───────────
 *
 * WHAT THE RULE ABOVE COST, MEASURED. The share rule exempts a FENCED code block and tears an
 * UNFENCED one to pieces: every line of pure code scores 1.000 and is deleted, every line a
 * comment in Arabic rides on survives. On the 17 August preview a reader who asked for a zakat
 * function received JavaScript that does not parse — no `function` line, cut in the middle of the
 * body, and with nothing anywhere saying a line had been removed
 * (EZIK-FIX-C-MERGE-PUBLISH-REPORT-2026-08-17.md §٣/٤, eleven lines in and four deleted).
 *
 * THE REPAIR IS A REPLACEMENT AND NOT A CALIBRATION, AND THE THRESHOLD DOES NOT MOVE. Raising
 * LATIN_LINE_SHARE would keep `return 0;` and still delete `function calculateZakat(amount) {`;
 * lowering it would start eating the answer lines the constant was measured to protect. Both
 * directions trade one defect for another because the share is the wrong QUESTION: a line of code
 * and a line of machine narration are both Latin, and what separates them is not how much Latin
 * they carry but what SHAPE they are in. So the share rule keeps its numbers and stops being
 * consulted for lines that are code.
 *
 * THE MARKS ARE STRUCTURAL AND CARRY NO VOCABULARY, which is the same discipline the script rule
 * itself was written under: a statement terminator, an opening or closing bracket, a comment
 * opener, an indent, the `key: value,` of an object literal. None of them is a word, so none of
 * them can be right in one language and wrong in the next.
 *
 * AND A CODE BLOCK IS JUDGED AS A BLOCK. §١: «سطرٌ واحدٌ يُعرَفُ كودًا يجعلُ جيرانَه المتّصلينَ به
 * كودًا». A Python body carries no semicolons and a continuation line carries no bracket, so a
 * per-line test alone would deliver the block with holes in it — which is the defect again with a
 * smaller hole. The spread is CONNECTED and CONDITIONAL: it stops at a blank line, and it only
 * crosses into a neighbour that carries at least the weak mark below. That is what keeps it from
 * walking out of the block and into the prose that introduced it.
 */
// A line's code BODY: the trailing line comment removed, so `const n = 1; // شرح` is judged on
// `const n = 1;` and not on the Arabic after it. `://` is excluded — that is a URL, not a comment.
const LINE_COMMENT_TAIL_RE = /(?<![:/])\/\/.*$/u;
const codeBody = (line) => String(line ?? '').replace(LINE_COMMENT_TAIL_RE, '').trimEnd();

// ANY ONE of these makes the line code on its own evidence. `#` is deliberately absent: it opens
// a comment in three languages and a HEADING in the one this application actually writes.
const CODE_SHAPE_TESTS = Object.freeze([
  // a comment line, in the two forms that are not also a markdown mark
  (raw) => /^\s*(?:\/\/|\/\*|\*\/|#!)/u.test(raw),
  // ...and a statement carrying one after it
  (raw) => LINE_COMMENT_TAIL_RE.test(raw) && /[;{}()=]/u.test(codeBody(raw)),
  // a statement terminator at the end of the line. ASCII `;` only: `؛` is Arabic punctuation and
  // matching it here would make an ordinary sentence code.
  (raw) => /;\s*$/u.test(codeBody(raw)),
  // a block that OPENS: anything with a body ending in a bracket
  (raw) => /[{[(]\s*$/u.test(codeBody(raw)) && codeBody(raw).trim().length > 1,
  // brackets, and nothing but brackets, on a line of their own
  (raw) => /^\s*[{}()[\];,]+\s*$/u.test(raw),
  // a call or a definition that ENDS the line: `zakat(amount):`, `main()`. NO space is allowed
  // before the bracket, which is what separates it from an English aside `(see below)`.
  (raw) => /[A-Za-z_$][\w$]*\([^()]*\)\s*[:{;,]?\s*$/u.test(codeBody(raw)),
  // the `key: value,` of an object literal, a JSON body or a YAML map
  (raw) => /^\s*["'`]?[A-Za-z_$][\w$-]*["'`]?\s*:\s*\S.*,\s*$/u.test(raw),
]);

// NOT evidence on its own — the mark a line needs before a code block is allowed to spread into
// it. Measured against the two corpora of the script rule: no line of the machine corpus carries
// it, and no line of the KEEP corpus carries it either, so the spread cannot reach either one.
const CODE_JOIN_RE = /^[ \t]+\S|[{}()[\];=]/u;

/**
 * Whether a later code-shaped line can propagate its code classification into this line.
 *
 * This mirrors the pinned predicate in `codeShapedLines`: the batch source shape stays intact for
 * its standing mutants, while the terminal stream can name the trailing run a later line may
 * still change from "foreign prose" to "code".
 */
export function codeShapeCanSpreadInto(line) {
  return String(line ?? '').trim() !== '' && CODE_JOIN_RE.test(String(line ?? ''));
}

/** TRUE when this line is code on its own evidence, before any block spreading. */
export function isCodeShapedLine(line) {
  const raw = String(line ?? '');
  if (!raw.trim()) return false;
  return CODE_SHAPE_TESTS.some((test) => test(raw));
}

/**
 * Which lines of a text are code, as a parallel array of booleans: the shape marks decide first,
 * then every decided line spreads through the neighbours it is connected to.
 */
export function codeShapedLines(lines) {
  const rows = Array.isArray(lines) ? lines : [];
  const code = rows.map(isCodeShapedLine);
  const joins = (index) => rows[index] !== undefined && rows[index].trim() !== ''
    && CODE_JOIN_RE.test(rows[index]);
  rows.forEach((line, index) => {
    if (!code[index]) return;
    for (let up = index - 1; up >= 0 && joins(up); up -= 1) code[up] = true;
    for (let down = index + 1; down < rows.length && joins(down); down += 1) code[down] = true;
  });
  return code;
}

/**
 * ── §١ (C): TOOL-PROTOCOL MARKUP IS BANNED OUTRIGHT ─────────────────────────
 *
 * MEASURED on production, «مفصّل» mode, 17 August: the reader received the provider's own tool
 * protocol as raw text — `<function_results>` wrapping `<result>`, `<name>` and `<output>` with the
 * search results inside them. That is not prose with a defect; it is the wire showing through.
 *
 * TWO PROPERTIES §١ NAMES, AND NEITHER IS «AT THE HEAD».
 *   any position  — the block is removed wherever it sits, not only where it opened the answer
 *   any language  — it is markup, and markup has no language, so there is no vocabulary here either
 *
 * THE CONTAINERS ARE CUT TO THEIR CLOSE OR TO THE END, AND THAT IS THE WHOLE POINT. Removing the
 * TAGS alone would leave the search output standing as prose — the reader would keep the payload
 * and lose only the brackets, which is the defect with a tidier face. So `function_results`,
 * `function_calls`, `invoke` and the `antml:` family take their CONTENT with them, and when the
 * stream was cut mid-block and no close ever arrived they take the rest of the text: an
 * unterminated protocol container has nothing after it but more protocol.
 *
 * THE LEAVES ARE CUT WHEN THEY ARE BALANCED AND UNWRAPPED WHEN THEY ARE NOT. `<result>`, `<name>`,
 * `<output>`, `<parameter>` and `<error>` are ordinary enough words that eating everything after a
 * stray one would be a licence to delete an answer. So a MATCHED pair takes its content with it —
 * `<output>gold price today</output>` is a payload however it got there — while a lone opener or
 * closer loses only its brackets. That asymmetry is deliberate: it is the difference between
 * removing markup and removing prose that had a bracket near it.
 *
 * IT RUNS INSIDE A CODE FENCE TOO. §١ says «منعًا قاطعًا … في أيِّ لغةٍ وفي أيِّ موضع», and a fence
 * is a position. The cost is stated rather than hidden: a reader who explicitly asks this app to
 * print `<function_results>` inside a code block will not get it. The script rule above exempts
 * fences and this one does not, because a fence is evidence about PROSE and no evidence at all
 * about the wire.
 */
const PROTOCOL_CONTAINER = '(?:antml:[A-Za-z_][\\w:-]*|function_results|function_calls|function_call|invoke)';
const PROTOCOL_LEAF = '(?:system[_-]reminder|parameter|results|result|output|error|name)';
// Opening tag → matching close if there is one, otherwise everything that follows it.
const PROTOCOL_CONTAINER_RE = new RegExp(
  '<' + PROTOCOL_CONTAINER + '(?=[\\s>/])[^>]*>[\\s\\S]*?<\\/' + PROTOCOL_CONTAINER + '\\s*>'
  + '|<' + PROTOCOL_CONTAINER + '(?=[\\s>/])[\\s\\S]*$'
  + '|<\\/' + PROTOCOL_CONTAINER + '\\s*>', 'giu');
const PROTOCOL_LEAF_BLOCK_RE = new RegExp(
  '<(' + PROTOCOL_LEAF + ')(?=[\\s>/])[^>]*>[\\s\\S]*?<\\/\\1\\s*>', 'giu');
const PROTOCOL_LEAF_RE = new RegExp('<\\/?' + PROTOCOL_LEAF + '(?=[\\s>/])[^>]*>', 'giu');
// The same leaf, left unterminated by a cut stream: it runs to the end with no `>` after it.
const PROTOCOL_LEAF_TAIL_RE = new RegExp('<\\/?' + PROTOCOL_LEAF + '(?=[\\s/])[^>]*$', 'iu');

/** The text with every trace of the provider's tool protocol taken out of it. */
export function stripToolProtocol(text) {
  let out = String(text ?? '');
  // Containers first and to a fixed point: a nested `<invoke>` inside `<function_calls>` leaves a
  // stray close behind when the outer one is removed by the non-greedy arm.
  for (let pass = 0; pass < 4; pass += 1) {
    const next = out.replace(PROTOCOL_CONTAINER_RE, '');
    if (next === out) break;
    out = next;
  }
  // Balanced leaves next, also to a fixed point — `<result><output>x</output></result>` needs two
  // passes and a payload nested three deep needs three.
  for (let pass = 0; pass < 4; pass += 1) {
    const next = out.replace(PROTOCOL_LEAF_BLOCK_RE, '');
    if (next === out) break;
    out = next;
  }
  return out
    .replace(PROTOCOL_LEAF_RE, '')
    .replace(PROTOCOL_LEAF_TAIL_RE, '')
    .replace(INNER_RUN_RE, foldInnerRun)
    .replace(/\n{3,}/gu, '\n\n');
}

/** Remove only the measured, unmarked reader-directed question at the final answer block. */
function stripChattyClosingBlock(text) {
  const value = String(text ?? '');
  const rows = value.split('\n');
  if (rows.length < 2) return value;

  const tail = rows[rows.length - 1];
  const foldedTail = foldMarks(tail);
  if (!READER_QUESTION_END_RE.test(foldedTail) || !READER_OFFER_RE.test(foldedTail)) return value;
  if (CHATTY_TAIL_CITATION_RE.test(tail) || CHATTY_TAIL_CARD_RE.test(tail)
      || CHATTY_TAIL_TRANSMITTED_RE.test(tail)) return value;

  // A fenced or shape-recognised program is content even when its last line happens to contain the
  // same word and punctuation. That ambiguity is resolved as KEEP.
  let inFence = false;
  for (let index = 0; index < rows.length - 1; index += 1) {
    if (/^\s{0,3}(?:```|~~~)/u.test(rows[index])) inFence = !inFence;
  }
  if (inFence || codeShapedLines(rows)[rows.length - 1]) return value;

  const before = rows.slice(0, -1).join('\n');
  const visibleBefore = before.replace(CITE_RE, ' ').replace(/<[^>]*>/gu, ' ');
  if (!SUBSTANTIVE_TEXT_RE.test(visibleBefore)) return value;
  return before.trimEnd();
}

/**
 * The delivered form of the collected text: the same string with the announcement sentences taken
 * out of it. Structure is preserved line by line — a markdown heading, a list marker and a blank
 * line all survive — because the drop is made INSIDE a line and a line that empties is removed
 * whole rather than left as a hole in the prose.
 *
 * §١ (C) ADDS TWO PASSES AROUND THE SENTENCE FILTER, AND THE ORDER MATTERS. The protocol strip runs
 * FIRST, over the whole text, because markup is not sentences and splitting it on full stops would
 * scatter it across lines that each look innocent. The script rule runs per line, INSIDE the same
 * walk as the sentence filter, so a fenced code block is exempt from both by one piece of state.
 */
/**
 * ── AA-72: A LIST DOES NOT BEGIN AT THE SECOND ──────────────────────────────────────────
 *
 * WHAT WAS MEASURED, AND WHICH RULE IT WAS. The ranked candidate was the sentence filter
 * below (the split at :parts / :survivors): it is NOT the one. «1.» carries a digit, the
 * split keeps the marker as a part of its own, ANSWER_CONTENT_RE holds any part carrying a
 * digit, and the marker therefore survives — the line comes out as a bare «1.», which is a
 * different defect (AA-32) and not this one.
 *
 * The rule that removes a numbered item WHOLE, marker and all, is the SCRIPT rule:
 * `isForeignScriptLine` scores «1. I'll research each of these five questions in the
 * authoritative sources.» at 60 Latin letters out of 60 — share 1.000 — and the line becomes
 * ''. Items 2 and 3 keep their numbers, and the reader is handed a list that begins at the
 * second. Measured on this tree: 125 bytes in, 49 out, first marker in «1», first marker
 * out «2».
 *
 * EITHER THE ITEM LIVES OR THE NUMBERING IS RENORMALISED, AND THE ITEM MAY NOT LIVE. It is
 * machine narration in a script that is not the reader's, which is the whole of what the
 * script rule was measured to remove; keeping it because it happens to wear a list marker
 * would put the removed class back on the screen. So the numbering is renormalised.
 *
 * AND ONLY WHERE THE MODEL ITSELF WROTE A RUN. A run is a block of CONSECUTIVE lines whose
 * markers are consecutive — n, n+1, n+2 — at one indent, one delimiter and one digit script.
 * That is what makes this safe twice over:
 *
 *   * a numbering the model chose for some other reason (1, 1, 1 · 3, 7 · a year at the head
 *     of a line) is not a run and is never touched; and
 *   * a run that lost nothing is rewritten to exactly the numbers it already carried, so an
 *     ordinary list comes out byte for byte identical. The guard proves that on three.
 *
 * Each surviving line keeps its own indent, its own delimiter and its own digit script: an
 * Arabic-Indic list stays Arabic-Indic.
 */
const ORDERED_MARKER_RE = /^([ \t]*)([0-9]+|[\u0660-\u0669]+)([.)])(?=[ \t]|$)/u;
const ARABIC_INDIC_ZERO = 0x0660;
function orderedMarker(line) {
  const m = ORDERED_MARKER_RE.exec(String(line ?? ''));
  if (!m) return null;
  const arabicIndic = m[2].charCodeAt(0) >= ARABIC_INDIC_ZERO;
  const value = Number(arabicIndic
    ? [...m[2]].map((d) => String(d.charCodeAt(0) - ARABIC_INDIC_ZERO)).join('')
    : m[2]);
  return { indent: m[1], value, delim: m[3], arabicIndic, width: m[0].length };
}
const renderOrdinal = (value, arabicIndic) => (arabicIndic
  ? String(value).replace(/[0-9]/gu, (d) => String.fromCharCode(ARABIC_INDIC_ZERO + Number(d)))
  : String(value));

/**
 * Renumber the runs this pass broke, and only those. `originals` are the lines as they came
 * in, `kept` the lines as they leave, `prose` false for anything the rules never judged (a
 * fence marker, a fenced line, a line known to be code) so a numbered line of code cannot be
 * pulled into a list.
 */
function renumberBrokenRuns(originals, kept, prose) {
  const out = kept.slice();
  let at = 0;
  while (at < originals.length) {
    const head = prose[at] ? orderedMarker(originals[at]) : null;
    if (!head) { at += 1; continue; }
    const members = [at];
    let expected = head.value + 1;
    for (let i = at + 1; i < originals.length; i += 1) {
      const here = prose[i] ? orderedMarker(originals[i]) : null;
      if (!here || here.value !== expected || here.indent !== head.indent
        || here.delim !== head.delim || here.arabicIndic !== head.arabicIndic) break;
      members.push(i);
      expected += 1;
    }
    at = members[members.length - 1] + 1;
    if (members.length < 2) continue;
    const survivors = members.filter((i) => orderedMarker(out[i]));
    if (survivors.length === members.length) continue; // nothing was lost: nothing to renumber
    survivors.forEach((i, index) => {
      const marker = orderedMarker(out[i]);
      out[i] = marker.indent + renderOrdinal(head.value + index, marker.arabicIndic)
        + marker.delim + String(out[i]).slice(marker.width);
    });
  }
  return out;
}

// CC17 P3 (2026-12-15; CC16 cause 11): `options.keepLatin` -- the turn is work on the reader's own text, and either the result
// was asked in a language written in the Latin script or the text itself holds lines in that script (api/ask.js decides it
// from the reading's task and from the letters of the given text). The whole-line script
// rule then deletes the very thing the reader asked for (MEASURED: a translation of 657 characters reached the reader as 16),
// so it is not consulted on that turn. Every other rule of this function runs as it does, and on every other turn -- the
// default -- the script rule runs as it did: leaked machine prose is still removed.
export function deliverableText(text, notes, options = null) {
  const keepLatin = !!(options && options.keepLatin === true);
  const lines = stripToolProtocol(text).split('\n');
  // §١ (D): decided ONCE, over the whole text, because the block spreading needs the
  // neighbours and a per-line walk does not have them.
  const isCode = codeShapedLines(lines);
  // Markdown's own structural mark for «this is not prose». It is toggled BEFORE either rule is
  // consulted, so the fence markers themselves always survive and never unbalance the block.
  let inFence = false;
  // AA-72: which lines the two rules actually judged. A fence marker, a fenced line and a
  // line known to be code are delivered untouched, so they can never be members of a run.
  const prose = new Array(lines.length).fill(false);
  const kept = lines.map((line, index) => {
    if (/^\s{0,3}(?:```|~~~)/u.test(line)) { inFence = !inFence; return line; }
    if (inFence) return line;
    // §١ (D): a line that is CODE is exempt from both rules and delivered byte for byte —
    // indentation included. A fence is one structural mark for «this is not prose» and the
    // shape marks are another; the reader who asked for code gets it either way.
    if (isCode[index]) return line;
    prose[index] = true;
    // The script rule is whole-line and comes before the sentence split: a line of English is not
    // a sentence with a defect in it, and rebuilding it from surviving clauses is meaningless.
    // CC17 P3: on such a turn the line is the reader's own text in the form he asked for; it goes out as it was written
    if (keepLatin && isForeignScriptLine(line)) return line;
    if (isForeignScriptLine(line)) return '';
    // BATCH 4 [b37] — the stray letters of other scripts and the file named to the reader.
    line = withoutStrayScripts(line);
    // The fast path has to know about BOTH classes, or §٣'s is never reached: a line that reports
    // on the tool run carries no promise verb at all, so keying the split on PROMISE_RE alone
    // returned it whole. TOOL_MENTION_RE and not TOOL_TOPIC_RE, deliberately — see its comment.
    const foldedLine = foldMarks(line);
    if (!line.trim() || !(PROMISE_RE.test(foldedLine) || TOOL_MENTION_RE.test(foldedLine)
      || TOOL_HOLDINGS_RE.test(foldedLine) || SEARCH_OFFER_RE.test(foldedLine))) return line;
    // Sentence boundaries, keeping the terminator with the sentence it ends.
    // ITEM B1 (57 row 10) -- 2026-10-15 brain-line: a full stop between two digits is a decimal
    // point and stays inside its sentence («0.307» was delivered as «0. 307»).
    const parts = line.match(/(?:[^.؟!…]|(?<=[0-9٠-٩])\.(?=[0-9٠-٩]))*(?:[.؟!…]+|$)/gu) || [line];
    // SPEED PIPES2 fix 8 (item 4): a sentence kept right after a dropped one does not keep the «لكن» that answered it.
    // MEASURED (round 7, question 6): «بحثت في المصادر … فلم أجد نص ابن قدامة …» was dropped as a report on the tool
    // run and the answer opened on «لكن يمكنني أن أضع المسألة بين يديك…», an adversative with nothing before it.
    const survivors = parts.filter((part) => part.trim()
      && !isToolAnnouncement(part) && !isToolResultReport(part) && !isToolHoldingsReport(part));
    const cleared = survivors.map((part) => {
      const at = parts.indexOf(part);
      const before = parts.slice(0, at).reverse().find((p) => p.trim());
      return before !== undefined && !survivors.includes(before) ? part.replace(ORPHAN_ADVERSATIVE_RE, '') : part;
    });
    const rebuilt = cleared.join(' ').replace(/[ \t]{2,}/gu, ' ').trim();
    // The indentation of a surviving list item is part of the list, not part of the sentence.
    const indent = /^[ \t]*(?:[-*•]\s+|\d+[.)]\s+)?/u.exec(line)[0];
    return rebuilt ? (rebuilt.startsWith(indent.trim()) ? rebuilt : indent + rebuilt) : '';
  });
  // AA-72: a run whose items this pass removed is renumbered before anything is joined.
  const renumbered = renumberBrokenRuns(lines, kept, prose);
  const out = stripChattyClosingBlock(renumbered.join('\n').replace(/\n{3,}/gu, '\n\n').trim());
  // §١/٣: A LINE OF A PROGRAMMATIC OUTPUT IS NEVER REMOVED SILENTLY. The rules above no
  // longer drop one, but `stripToolProtocol` still can and is meant to, so the check is made
  // on the RESULT rather than inside any one rule: whatever removed it, it is named. The
  // caller passes an array or passes nothing; the delivered text is the same either way.
  if (Array.isArray(notes)) {
    const original = String(text ?? '').split('\n');
    const wasCode = codeShapedLines(original);
    const survived = new Set(out.split('\n').map((line) => line.trim()));
    original.forEach((line, index) => {
      if (!wasCode[index] || !line.trim() || survived.has(line.trim())) return;
      notes.push(`code_line_dropped:${line.trim().slice(0, 60)}`);
    });
  }
  return out;
}
// CC17 P3: the same function under a second name, for the turn that binds `deliverableText` to its own option (runFreeBrainTurn).
const deliverableTextRules = deliverableText;
// CC18 A3: and these two, for the same turn.
const appendCompletionLedgerRules = appendCompletionLedger;
const hollowAnswerReasonRules = hollowAnswerReason;

// ── P6: THE PREFIX OF A GROWING WRITE THAT IS STRUCTURALLY SETTLED ───────────
//
// `deliverableText` deliberately reasons over the whole value.  Almost all of its decisions are
// local once a line is closed, but two are retroactive by construction:
//
//   * a balanced tool-protocol leaf removes the payload between an opener and a closer; before the
//     closer arrives the batch rule only unwraps the opener, so that payload must not leave;
//   * `codeShapedLines` lets a later strong code line propagate the code attribute upward through a
//     connected run.  A line in that trailing run cannot be classified until a barrier arrives.
//
// The detector below holds exactly those two tails, plus the current incomplete line.  It does not
// rewrite either rule and it never guesses the final answer.  Each time the cut advances, the real
// batch functions above are rerun on the newly settled prefix and their output is required to
// extend what was already handed to the sentence stream.
const LIVE_PROTOCOL_LEAF_TAG_RE = new RegExp(
  '<(/?)(' + PROTOCOL_LEAF + ')(?=[\\s>/])[^>]*>', 'giu',
);

/** Earliest unmatched protocol-leaf opener, or -1 when every opener is balanced. */
export function unmatchedProtocolLeafAt(value) {
  const stack = [];
  const source = String(value ?? '');
  LIVE_PROTOCOL_LEAF_TAG_RE.lastIndex = 0;
  for (let match = LIVE_PROTOCOL_LEAF_TAG_RE.exec(source); match;
    match = LIVE_PROTOCOL_LEAF_TAG_RE.exec(source)) {
    const closing = match[1] === '/';
    const name = String(match[2] || '').toLowerCase();
    const selfClosing = /\/\s*>$/u.test(match[0]);
    if (!closing && !selfClosing) {
      stack.push({ name, at: match.index });
      continue;
    }
    if (!closing) continue;
    for (let index = stack.length - 1; index >= 0; index -= 1) {
      if (stack[index].name !== name) continue;
      stack.splice(index, 1);
      break;
    }
  }
  return stack.length ? Math.min(...stack.map((entry) => entry.at)) : -1;
}

/**
 * Raw-character boundary up to which future input cannot change either retroactive batch rule.
 * The returned prefix always ends on a line boundary; `createSentenceStream` owns the finer,
 * reviewer-defined unit boundary inside it.
 */
export function terminalStableRawCut(value) {
  const source = String(value ?? '');
  const lastLf = source.lastIndexOf('\n');
  let cut = lastLf < 0 ? 0 : lastLf + 1;
  if (cut === 0) return 0;

  // A later strong code line can walk upward only through the trailing connected run.  Hold that
  // run; the first blank or non-joinable completed line is a permanent barrier.
  const completed = source.slice(0, cut).split('\n');
  completed.pop(); // the split sentinel after the completed newline
  let stableLines = completed.length;
  while (stableLines > 0 && codeShapeCanSpreadInto(completed[stableLines - 1])) {
    stableLines -= 1;
  }
  if (stableLines < completed.length) {
    let stableBytes = 0;
    for (let index = 0; index < stableLines; index += 1) {
      stableBytes += completed[index].length + 1;
    }
    cut = Math.min(cut, stableBytes);
  }

  // A balanced leaf can delete payload that looked like prose while its closer was absent.
  // Containers need no companion hold: the batch rule already removes an unclosed container to
  // end-of-input, so no container payload can enter the candidate prefix in the first place.
  // Match against the prefix being offered, not against later bytes. A closer may already be
  // present in the incomplete tail while still lying beyond `cut`; it cannot make the opener safe
  // until both tags are inside the same batch input.
  const openLeaf = unmatchedProtocolLeafAt(source.slice(0, cut));
  if (openLeaf >= 0) cut = Math.min(cut, openLeaf);
  return cut;
}

// ── البند ٣٦ · حبسُ الجملةِ المرشَّحةِ في التدفُّق (١٧ سبتمبر ٢٠٢٦) ─────────────────────────────
//
// MEASURED LIVE: the ascription door caught d2 and d4 and then stood down at
// `inside_emitted_bytes`, because the sentence had already left as a unit of its own before the
// matn that proves the theft was written. The matn comes AFTER the sentence, so no end-of-turn
// door can ever see it in time. The owner's decision is door (١): hold that one sentence back.
//
// A UNIT IS A CANDIDATE when one of its prose stretches COULD be caught once a matn arrives: it is
// governed by a prophet frame and carries at least MIN_RUN words. That is asked of the SEALED rule
// itself and never re-derived here — each frame-free prose stretch of the unit is appended to the
// text as a probe matn owned by a placeholder «فلان عليه السلام», and the sealed detector says
// whether that probe would fire. Its prose-anchor walk (the companion skip included), its tokenizer
// and its MIN_RUN are therefore the sealed ones by construction. The probe never reaches a reader.
//
// A HELD UNIT IS RELEASED on the first of: the first tagged matn after it closing; the text
// written after it showing that no matn is coming (`noMatnFollows`, below); the ceiling below;
// the writing round ending. At release the real `locateStolenAscriptions` runs over what
// the reader already has plus everything held (and the matn, if it came):
//   · nothing caught   — the held units go out exactly as they were, unit by unit;
//   · caught, and `correctedAscriptions` (the door's own correction, tail rule included) leaves
//     nothing caught — the corrected text goes out in their place;
//   · caught and not correctable here — nothing more streams; the held text reaches the reader
//     at finalization and the end-of-turn door owns it with its retry, as on an unstreamed turn.
//
// THE CEILING, MEASURED. Every saved answer under _probe (28 distinct texts: the eight live
// battery answers, d1–d8, the witnesses and the r* reconstructions) holds 7 catches. From the
// start of the held unit to the close of the matn that proved it: at most 406 characters (rA,
// whose held unit opens with its <steps> tag; 375 from the sentence itself, d2), and at most 3
// lines before the matn (rA: the sentence, «</steps>», the colon line). The ceiling is 4 units or
// 450 characters held, whichever comes first — a margin of 1 unit and 44 characters over the
// widest measured catch (١٧ سبتمبر: it was 6 / 1000, and 1000 characters cost the reader ~12
// seconds). Most candidates never reach it: the early release lets them go first.
const HOLD_MAX_UNITS = 4;
const HOLD_MAX_CHARS = 450;
const HOLD_PROBE_OWNER = 'فلان عليه السلام';
const HOLD_MATN_BLOCK_RE = /<hadith\b[^>]*>[\s\S]*?<\/hadith>/giu;
const HOLD_TAG_RE = /<[^>]*>/gu;
const HOLD_MATN_CLOSE_RE = /<\/hadith>/iu;
const matnClosesIn = (text) => (String(text).match(/<\/hadith>/giu) || []).length;
const HOLD_WORD_RE = /[\p{L}\p{N}]+/gu;

// THE EARLY RELEASE — WHEN THE TEXT WRITTEN AFTER THE CANDIDATE SAYS NO MATN IS COMING.
// MEASURED on the same 28 texts. In all 7 catches, what stands between the caught sentence and
// its matn is nothing, a line that ENDS IN A COLON («وكان يقول:», «وقال في ذلك:»), or a line of
// bare tags («</steps>»); and the line after a colon OPENS WITH THE MATN'S TAG. So the written
// text after the candidate is read line by line:
//   · a line holding «<hadith»                          — a matn is coming: keep holding;
//   · a finished line of bare tags, or empty              — read on;
//   · a finished prose line that ends in a colon          — read on: it may introduce the matn;
//   · a finished prose line that does not                 — NO MATN FOLLOWS: release;
//   · after a colon, a line whose first letter comes
//     before any «<»                                      — the colon introduced text, not a
//                                                           tagged matn: release;
//   · anything unfinished                                 — not yet known: keep holding.
// The release is the same checked release as always. This decides only WHEN a held unit leaves —
// never what is caught, and never how it is corrected — and the ceiling stays behind it.
const HOLD_MATN_OPEN_RE = /<hadith\b/iu;
const HOLD_COLON_END_RE = /[:：]$/u;
const HOLD_LETTER_FIRST_RE = /^[^\p{L}<]*\p{L}/u;
const holdBare = (line) => String(line).replace(HOLD_TAG_RE, ' ').replace(/[\s*_#>`]+$/u, '').trim();
function noMatnFollows(entry, fed, pending) {
  if (!entry || entry.fedEnd < 0) return false;
  // `fed` is cut on line boundaries, so every line in it is finished. The line the provider is
  // writing now is still raw; it is read only for what a partial line can already answer.
  const lines = fed.slice(entry.fedEnd).split('\n');
  const finishedCount = lines.length;
  if (typeof pending === 'string') lines.push(pending);
  let afterColon = HOLD_COLON_END_RE.test(holdBare(entry.unit));
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const finished = i < finishedCount;
    if (HOLD_MATN_OPEN_RE.test(line)) return false;
    const bare = holdBare(line);
    if (!/\p{L}/u.test(bare)) {
      if (!finished) return false;
      continue;
    }
    if (afterColon && HOLD_LETTER_FIRST_RE.test(line)) return true;
    if (!finished) return false;
    if (!HOLD_COLON_END_RE.test(bare)) return true;
    afterColon = true;
  }
  return false;
}

/**
 * Where the last candidate prose stretch of `text.slice(from)` ends, or -1 when there is none.
 *
 * @param {string} text  everything released so far, the unit under test last
 * @param {number} from  where that unit starts in `text`
 * @param {{frame: RegExp, namesTheProphet: function}} opts  borrowed from lib/output-reviewer.js
 */
function ascriptionCandidateEnd(text, from, opts) {
  const blankOut = (m) => ' '.repeat(m.length);
  const prose = text.slice(from).replace(HOLD_MATN_BLOCK_RE, blankOut).replace(HOLD_TAG_RE, blankOut);
  const frame = new RegExp(opts.frame.source, opts.frame.flags.includes('g') ? opts.frame.flags : `${opts.frame.flags}g`);
  const stretches = [];
  let last = 0;
  for (const m of prose.matchAll(frame)) {
    if (m[0] === '') continue;
    stretches.push([last, m.index]);
    last = m.index + m[0].length;
  }
  stretches.push([last, prose.length]);
  const probes = stretches.filter(([a, b]) => (prose.slice(a, b).match(HOLD_WORD_RE) || []).length >= MIN_RUN);
  if (!probes.length) return -1;
  const realMatns = (text.match(HOLD_MATN_BLOCK_RE) || []).length;
  const probeText = `${text}\n${probes.map(([a, b]) => `<hadith>${HOLD_PROBE_OWNER} ${prose.slice(a, b)}</hadith>`).join('\n')}`;
  let end = -1;
  for (const finding of detectStolenAscription(probeText, opts).findings) {
    const probe = probes[finding.matn - realMatns];
    if (probe) end = Math.max(end, from + probe[1]);
  }
  return end;
}

/**
 * Feed a growing terminal write through the existing batch filters and the real reviewer unit.
 *
 * `onUnit` receives only units returned by `createSentenceStream.push`, never its `end()` tail.
 * The last unit and answer-level material therefore remain behind the finalizer.  The callback may
 * return `false` to decline the wire; generation and the final answer continue unchanged.
 *
 * `ascription` (`{frame, namesTheProphet}`, or absent) turns on the candidate hold described above.
 * Absent, every unit is offered the moment it is approved, exactly as before.
 */
export function createTerminalUnitStream({
  domain, mode, onUnit, degraded, ascription, takhrijPages, takhrijHold, readMarks = null, // (CC46 K: `readMarks` -- the turn's reader of our marks)
} = {}) {
  const notes = Array.isArray(degraded) ? degraded : [];
  const holdOpts = ascription && ascription.frame instanceof RegExp
    && typeof ascription.namesTheProphet === 'function' ? ascription : null;
  const stream = createSentenceStream({
    evidence: [],
    domain: domain === 'fiqh' || domain === 'mixed' ? domain : 'general',
    mode: String(mode || ''),
    khilafFromOpinions: null,
    opinionCount: null,
    truncated: null,
    // THE PAGES THE ANSWER HAS CITED SO FAR, read at every unit. MEASURED LIVE, 18 September
    // 2026: with `sources: []` here every card carrying a takhrij («متفق عليه» in a hadith tag)
    // was refused, and nothing after it streamed — 13.7 s of silence, then the rest at once,
    // although the seal kept that very card against the page the answer cited. `takhrijPages`
    // is handed the raw text written so far and returns the rows its citation markers name; the
    // turn hands every row it returned to api/ask.js's seal (`streamTakhrijRows`), so the seal's
    // list always contains the list a unit was let go against. Absent, the list is empty as before.
    sources: typeof takhrijPages === 'function'
      ? () => { const rows = takhrijPages(raw); return Array.isArray(rows) ? rows : []; }
      : [],
    // BATCH 4 [b18] — the takhrij pass will run on this turn: a unit it would change waits for it.
    holdMatn: !!(takhrijHold && takhrijHold.matn),
    holdFromStart: !!(takhrijHold && takhrijHold.fromStart),
  });

  let raw = '';
  let fed = '';
  let released = '';
  let accepted = '';
  let callbackOpen = typeof onUnit === 'function';
  let transformOpen = true;
  let closed = false;

  const result = () => {
    const ended = stream.end();
    return {
      raw,
      readerText: fed,
      finalText: ended.text,
      releasedPrefix: released,
      acceptedPrefix: accepted,
      // The raw units `acceptedPrefix` stands for. They differ only when the hold corrected a
      // sentence on its way out; the turn reconciles its final text against this.
      acceptedRawPrefix: holdOpts ? acceptedRaw : accepted,
      transformOpen,
      // `ended.tail` is intentionally not handed to `onUnit`: it became decidable only when the
      // provider ended and belongs to the finalized remainder.
      violations: ended.violations,
      // ITEM O1 (91) -- 2026-10-15 brain-line: the sentence stream's counters, for the answer's record (lib/answer-log.js).
      counts: {
        streamedUnits: ended.streamedUnits, streamHeld: ended.heldUnits, streamUnsettled: ended.unsettledHolds,
        streamRef: ended.refHolds, streamGrade: ended.gradeHolds, streamMatn: ended.matnHolds, streamLeadIn: ended.leadInHolds,
      },
    };
  };

  // ── THE HOLD. Only reached with `holdOpts`; see the note above `ascriptionCandidateEnd`. ──
  let acceptedRaw = '';
  // Where the last queued unit ends in `fed`, so the early release can read what was written after it.
  let fedCursor = 0;
  // Where in `raw` the cut that built `fed` fell. What follows it is the unfinished line, or null
  // when `fed` is behind `raw` by more than that line.
  let fedRawCut = 0;
  const pendingLine = () => {
    const rest = raw.slice(fedRawCut);
    return rest.includes('\n') ? null : rest;
  };
  const queue = [];
  const offer = (unit, piece, rawEnd) => {
    let took = false;
    try {
      took = onUnit({ unit, piece, text: accepted + piece }) === true;
    } catch (error) {
      notes.push(`stream_unit_callback:threw:${String(error?.message || error)}`);
    }
    if (took) {
      accepted += piece;
      acceptedRaw = released.slice(0, rawEnd);
    } else {
      callbackOpen = false;
      queue.length = 0;
    }
    return took;
  };
  const deliverAsIs = (count) => {
    const entries = queue.splice(0, count);
    for (const entry of entries) {
      if (!offer(entry.unit, entry.piece, entry.end)) return false;
    }
    return true;
  };
  // A matn the reviewer has not released as a unit — an attributed one waits on its settledness,
  // and after that nothing streams at all — is still in `fed`. So the text the rule reads is what
  // the reader has, then the held units, then everything written so far as a lookahead. Only a
  // finding that starts inside the held units is acted on, and the lookahead never leaves.
  const releaseChecked = (count) => {
    const endRaw = queue[count - 1].end;
    const floor = accepted.length;
    const view = accepted + released.slice(acceptedRaw.length, endRaw);
    const lookahead = `\n${fed}`;
    const inHeld = (text) => (one) => one.start >= floor && one.start < text.length - lookahead.length;
    let located = [];
    try {
      located = locateStolenAscriptions(view + lookahead, holdOpts).filter(inHeld(view + lookahead));
    } catch (error) {
      // Fail open, as the door does: a rule that throws does not cost the reader his text.
      notes.push(`ascription_hold_error:${String(error?.message || error)}`);
    }
    if (!located.length) return deliverAsIs(count);
    const correction = correctedAscriptions(view + lookahead, located, holdOpts);
    const intact = correction.text.startsWith(accepted) && correction.text.endsWith(lookahead);
    const stillCaught = correction.corrected > 0 && intact
      ? locateStolenAscriptions(correction.text, holdOpts).filter(inHeld(correction.text)).length
      : located.length;
    if (correction.corrected > 0 && stillCaught === 0 && intact) {
      const corrected = correction.text.slice(0, correction.text.length - lookahead.length);
      notes.push(`ascription_caught:${located.length}`);
      notes.push(`ascription_corrected:${correction.corrected}:${corrected.length}`);
      notes.push('ascription:corrected_in_stream');
      queue.splice(0, count);
      const piece = corrected.slice(floor);
      return offer(piece.replace(/^\n/u, ''), piece, endRaw);
    }
    // Caught and not correctable here. Nothing more streams, so the sentence is not on the
    // reader's screen when the end-of-turn door reads it.
    const why = correction.left.length ? correction.left.join(',') : `still_caught:${stillCaught}`;
    notes.push(`ascription_hold:stream_stopped:${located.length}:${why}`);
    callbackOpen = false;
    queue.length = 0;
    return false;
  };
  const pump = (ending) => {
    while (callbackOpen && queue.length) {
      const head = queue.findIndex((entry) => entry.candidateEnd >= 0);
      if (head < 0) { deliverAsIs(queue.length); return; }
      if (head > 0) { if (!deliverAsIs(head)) return; continue; }
      const lastEnd = queue[queue.length - 1].end;
      const close = released.slice(queue[0].candidateEnd, lastEnd).search(HOLD_MATN_CLOSE_RE);
      // Held characters count what the provider has written since the candidate, not only what
      // became units: once the reviewer stops releasing, units stop growing and text does not.
      const heldChars = Math.max(lastEnd, queue[0].end + fed.length - queue[0].fedAt) - queue[0].start;
      let count = 0;
      if (close >= 0) {
        const closeEnd = queue[0].candidateEnd + close + '</hadith>'.length;
        count = queue.findIndex((entry) => entry.end >= closeEnd) + 1;
      } else if (ending || matnClosesIn(fed) > queue[0].closesBefore) {
        // The round ended, or the matn after the candidate has closed in the written text without
        // arriving as a unit. Everything held goes, checked against that text.
        count = queue.length;
      } else if (noMatnFollows(queue[0], fed, pendingLine()) || queue.length > HOLD_MAX_UNITS || heldChars > HOLD_MAX_CHARS) {
        const nextCandidate = queue.findIndex((entry, i) => i > 0 && entry.candidateEnd >= 0);
        count = nextCandidate > 0 ? nextCandidate : queue.length;
      }
      if (count <= 0) return;
      if (!releaseChecked(count)) return;
    }
  };

  const handUnits = (units) => {
    for (const unit of units) {
      const piece = released ? `\n${unit}` : unit;
      const start = released.length;
      released += piece;
      if (!callbackOpen) continue;
      if (holdOpts) {
        let candidateEnd = -1;
        try {
          candidateEnd = ascriptionCandidateEnd(released, start, holdOpts);
        } catch (error) {
          notes.push(`ascription_hold_error:${String(error?.message || error)}`);
        }
        const fedAt = fed.indexOf(unit, fedCursor);
        const fedEnd = fedAt < 0 ? -1 : fedAt + unit.length;
        if (fedEnd >= 0) fedCursor = fedEnd;
        queue.push({
          unit, piece, start, end: released.length, candidateEnd, fedAt: fed.length, fedEnd,
          closesBefore: candidateEnd >= 0 ? matnClosesIn(released.slice(0, candidateEnd)) : 0,
        });
        continue;
      }
      let took = false;
      try {
        took = onUnit({ unit, piece, text: released }) === true;
      } catch (error) {
        notes.push(`stream_unit_callback:threw:${String(error?.message || error)}`);
      }
      if (took) accepted = released;
      else callbackOpen = false;
    }
    if (holdOpts) pump(false);
  };

  const advance = (ending) => {
    if (!transformOpen) return;
    const cut = ending ? raw.length : terminalStableRawCut(raw);
    const candidate = stripCitations(deliverableText(typeof readMarks === 'function' ? readMarks(raw.slice(0, cut)) : raw.slice(0, cut)));
    if (!candidate.startsWith(fed)) {
      transformOpen = false;
      callbackOpen = false;
      notes.push('stream_units_withheld:terminal_transform_not_a_prefix');
      return;
    }
    const addition = candidate.slice(fed.length);
    fed = candidate;
    fedRawCut = cut;
    if (addition) handUnits(stream.push(addition));
  };

  return {
    push(chunk) {
      if (closed) throw new Error('createTerminalUnitStream: push after end');
      raw += String(chunk ?? '');
      advance(false);
      // A held candidate is re-read on every write, not only when a line finishes: the early
      // release can be decided a few letters into the line after a colon.
      if (holdOpts && queue.length) pump(false);
    },

    end() {
      if (closed) throw new Error('createTerminalUnitStream: end called twice');
      closed = true;
      advance(true);
      // The writing round ended: whatever is still held is released, checked.
      if (holdOpts) pump(true);
      return result();
    },

    cut() {
      if (closed) throw new Error('createTerminalUnitStream: cut called after close');
      closed = true;
      // Do not promote the current line or the reviewer's held last unit when upstream did not
      // finish. Only the structurally settled prefix offered by earlier `push` calls may survive.
      // Held units WERE settled and offered; the round ending releases them, checked.
      if (holdOpts) pump(true);
      return result();
    },
  };
}

/**
 * ── §٢ (C): «انقطعَ» IS A FACT ABOUT THE PROVIDER, NOT A GUESS ABOUT THE TEXT ─
 *
 * MEASURED LIVE: an answer cut in the MIDDLE OF A WORD arrived carrying the closing review mark,
 * so it looked finished to the reader and to every surface downstream. Nothing on the path knew
 * whether the model had stopped or been stopped, because nothing on the path had ever asked.
 *
 * THE CONTRACT WITH CODEX, VERBATIM:
 *
 *   truncated   // true إن انتهتْ آخرُ جولةِ نموذجٍ بغيرِ end_turn · false إن تمّت · null إن لم يُعرَفْ
 *
 * SO THE TEST IS `!== 'end_turn'` AND NOT `=== 'max_tokens'`, and that is a decision rather than a
 * shorthand. `max_tokens` is the ceiling case and `tool_use` is the case where the model asked for
 * a round it was not given — both are answers that stopped short of their own ending, and a rule
 * naming only the first would report the second as complete. `pause_turn` and `refusal` are the
 * same shape again, which is why the rule is stated as a complement and not as a list.
 *
 * `stop_sequence` WOULD READ AS TRUNCATED AND CANNOT OCCUR. No call in this file sends a
 * `stop_sequences` key, so the provider has no sequence to stop on. It is named here rather than
 * special-cased, because a future call that adds one must come back and decide, not discover.
 *
 * AND `null` IS NOT `false`. An unknown finish state is unknown. Reading it as «it finished» is the
 * same lie as the review mark on the half-written word, told by us instead of by the model.
 *
 * @param {string|null|undefined} stop  the `stop_reason` of the round that wrote the delivered text
 * @returns {true|false|null}
 */
export function truncatedFrom(stop) {
  if (typeof stop !== 'string' || !stop) return null;
  return stop !== 'end_turn';
}

/**
 * @returns {'fiqh'|'general'|'mixed'} the domain reported to branch ب's reviewer.
 *
 * It is taken from what the turn DID, not from what the router guessed before reading. A turn
 * that searched the fatwa corpus is fiqh whatever the lexical router said; a turn that searched
 * both the fatwa corpus and the live world is the mixed message §٤/١ says one reply must serve.
 */
export function domainOf(spend, lexicalRoute) {
  const religious = spend.some((s) => s.tool === 'search_fatawa' || s.tool === 'search_sources');
  const live = spend.some((s) => s.tool === 'search_live');
  if (religious && live) return 'mixed';
  if (religious) return 'fiqh';
  if (live) return 'general';
  return lexicalRoute === 'DEEN' ? 'fiqh' : 'general';
}

/**
 * How this path divides its output pool between thinking and prose.
 *
 * `budget_tokens` is not available on this model (see ./tools.js), so the choice is between a
 * share of zero and an unbounded adaptive share. Default is zero, measured.
 *
 *   FREE_BRAIN_THINKING unset|off|disabled   thinking:{type:'disabled'}  — prose floor = ceiling
 *   FREE_BRAIN_THINKING=adaptive             thinking:{type:'adaptive'}
 *   FREE_BRAIN_THINKING=low|medium|high      adaptive + output_config.effort
 *
 * An unrecognised value resolves to the measured default, never to a guess.
 */
export function thinkingPolicy(env = process.env) {
  const raw = String(env.FREE_BRAIN_THINKING ?? '').trim().toLowerCase() || FREE_BRAIN_THINKING_DEFAULT;
  if (raw === 'adaptive') return { thinking: { type: 'adaptive' } };
  if (raw === 'low' || raw === 'medium' || raw === 'high') {
    return { thinking: { type: 'adaptive' }, output_config: { effort: raw } };
  }
  return { thinking: { type: 'disabled' } };
}

/**
 * The output ceiling THIS path asks for, flag-gated so the old behaviour is one environment write
 * away and needs no deploy — the same discipline ./flag.js applies to the path itself.
 *
 *   FREE_BRAIN_MAX_TOKENS unset       the measured budget in ./tools.js
 *   FREE_BRAIN_MAX_TOKENS=off|0|false defer to the caller's ceiling (MAX_CHAT_TOKENS today)
 *   FREE_BRAIN_MAX_TOKENS=<n>         that many, to measure another value without an edit
 *
 * An unrecognised value resolves to the measured default and never to a guess, for the reason
 * ./flag.js gives about typos: a value nobody defined must not silently become a new behaviour.
 *
 * @param {number} callerMaxTokens  what api/ask.js computed from the request (MAX_CHAT_TOKENS).
 */
export function outputBudget(callerMaxTokens, env = process.env) {
  const raw = String(env.FREE_BRAIN_MAX_TOKENS ?? '').trim().toLowerCase();
  if (raw === '') return FREE_BRAIN_MAX_TOKENS;
  if (raw === 'off' || raw === '0' || raw === 'false') return callerMaxTokens;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : FREE_BRAIN_MAX_TOKENS;
}

/** The tool-phase deadline, overridable for measurement. Never zero, never negative. */
// ── ITEM O-3 (brain35, 2026-11-06; DIAG WEAK-CONNECTION) · THE TURN ENDS BEFORE THE PLATFORM CUTS IT ──────────────
// MEASURED: the only bound on a whole turn was the function's own maxDuration (300 s, vercel.json). A slow tool phase
// followed by a slow writing round reached it, the socket was cut mid-answer, and the reader saw the weak-connection
// line and «كمّل» instead of the answer the turn had already built. The turn now stops at its own deadline, four minutes,
// which leaves a minute to ship what it has: the writing round is not entered after it, the answer is marked cut, and
// api/ask.js appends the bare «<incomplete/>» mark so the client shows «كمّل» over a real answer.
export const TURN_DEADLINE_MS = 240000;
export function turnDeadlineMs(env = process.env) {
  const parsed = Number(String(env.TURN_DEADLINE_MS ?? '').trim());
  return Number.isFinite(parsed) && parsed > 0 ? parsed : TURN_DEADLINE_MS;
}
export function toolPhaseMs(env = process.env) {
  const parsed = Number(String(env.FREE_BRAIN_TOOL_PHASE_MS ?? '').trim());
  return Number.isFinite(parsed) && parsed > 0 ? parsed : FREE_BRAIN_TOOL_PHASE_MS;
}

// ORDER A2 item 8 (2026-11-11): `retry` -- the call is tried once more on 429 / 500 / 529 / a failed connection (never a 400).
// Off unless the caller says so: a caller says so only where nothing of this turn is on the reader's page yet.
async function callProvider({ providerUrl, headers, signal, body, retry = false }) {
  const response = await providerFetch(providerUrl, {
    method: 'POST', headers, signal, body: JSON.stringify(body),
  }, { retry });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    const error = new Error(`upstream ${response.status}`);
    error.status = response.status;
    error.providerType = response.providerType || ''; // the provider's closed error word, never its message
    error.detail = String(detail).slice(0, 300);
    throw error;
  }
  return response.json().catch((error) => { throw providerBodyLost(error, signal); }); // ORDER A2 item 8: a body that could not be read
}

// ── THE SAME CALL, READ AS IT ARRIVES (ح‑١) ──────────────────────────────────
//
// The provider's stream is a sequence of named events, and the payload this
// rebuilds from them is the SAME OBJECT `callProvider` would have returned:
// `content` blocks in order, `stop_reason`, and `usage`. Everything downstream —
// `textOf`, `ledgerRow`, `deliveredStop` — reads that object and cannot tell which
// of the two produced it. tools/stream-p1/sse-reconstruct-proof.cjs holds that
// claim to a byte comparison rather than to this comment.
//
// WHY RAW SSE AND NOT A CLIENT LIBRARY. Every provider call in this repository is
// a `fetch`, and there is no provider SDK among its five dependencies; two guards
// pin that dependency count. Matching the surrounding code is the smaller change.
//
// `onText` is called with each text delta as it lands. It is the only reason this
// function exists — the reconstructed payload alone would not be worth a second
// code path.
export async function callProviderStream({ providerUrl, headers, signal, body, onText, retry = false }) {
  // ORDER A2 item 8: as callProvider. The retry is of a call the provider refused before it sent a byte of the stream.
  const response = await providerFetch(providerUrl, {
    method: 'POST',
    headers: { ...headers, accept: 'text/event-stream' },
    signal,
    body: JSON.stringify({ ...body, stream: true }),
  }, { retry });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    const error = new Error(`upstream ${response.status}`);
    error.status = response.status;
    error.providerType = response.providerType || '';
    error.detail = String(detail).slice(0, 300);
    throw error;
  }
  if (!response.body) throw new Error('upstream stream had no body');

  const message = { content: [] };
  const partialJson = new Map();

  const apply = (event) => {
    if (!event || typeof event !== 'object') return;
    switch (event.type) {
      case 'message_start':
        Object.assign(message, event.message || {});
        message.content = [];
        break;
      case 'content_block_start':
        message.content[event.index] = { ...(event.content_block || {}) };
        if (event.content_block?.type === 'tool_use') partialJson.set(event.index, '');
        break;
      case 'content_block_delta': {
        const block = message.content[event.index];
        if (!block) break;
        const delta = event.delta || {};
        if (delta.type === 'text_delta') {
          block.text = String(block.text || '') + String(delta.text || '');
          if (onText && delta.text) onText(String(delta.text));
        } else if (delta.type === 'thinking_delta') {
          block.thinking = String(block.thinking || '') + String(delta.thinking || '');
        } else if (delta.type === 'signature_delta') {
          block.signature = String(delta.signature || '');
        } else if (delta.type === 'input_json_delta') {
          partialJson.set(event.index, (partialJson.get(event.index) || '') + String(delta.partial_json || ''));
        }
        break;
      }
      case 'content_block_stop': {
        const block = message.content[event.index];
        if (block && partialJson.has(event.index)) {
          const raw = partialJson.get(event.index);
          // An empty argument object arrives as no deltas at all, which is not the
          // same thing as malformed JSON. Both keep the block; neither invents input.
          if (raw === '') block.input = block.input ?? {};
          else {
            try { block.input = JSON.parse(raw); } catch { block.input = block.input ?? {}; }
          }
          partialJson.delete(event.index);
        }
        break;
      }
      case 'message_delta':
        Object.assign(message, event.delta || {});
        if (event.usage) message.usage = { ...(message.usage || {}), ...event.usage };
        break;
      case 'error': {
        const error = new Error(`upstream stream error: ${event.error?.type || 'unknown'}`);
        error.providerType = String(event.error?.type || ''); // ORDER A2 item 8: the provider's closed error word
        error.detail = String(event.error?.message || '').slice(0, 300);
        throw error;
      }
      default:
        break; // ping, message_stop, and anything the provider adds later
    }
  };

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    // eslint-disable-next-line no-await-in-loop
    // (ORDER A2 item 8: a stream that drops while it is read is the provider's failure, marked as a lost connection)
    const { value, done } = await reader.read().catch((error) => { throw providerBodyLost(error, signal); });
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    // SSE frames are separated by a blank line. A frame split across two chunks
    // stays in the buffer until its terminator arrives, so no frame is ever parsed
    // half-read.
    let cut = buffer.indexOf('\n\n');
    while (cut !== -1) {
      const frame = buffer.slice(0, cut);
      buffer = buffer.slice(cut + 2);
      for (const line of frame.split('\n')) {
        if (!line.startsWith('data:')) continue; // `event:` names it; `data:` carries it
        const payload = line.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        try { apply(JSON.parse(payload)); } catch (error) {
          if (error instanceof SyntaxError) continue; // a comment or keepalive, not a frame
          throw error;
        }
      }
      cut = buffer.indexOf('\n\n');
    }
  }

  message.content = message.content.filter(Boolean);
  return message;
}

/**
 * Run the whole free-brain turn and return the finished reader text plus its evidence.
 *
 * @returns {Promise<{
 *   text:string, cited:Array, evidence:Array, domain:string, rounds:number,
 *   spend:Array, degraded:Array, injectionMarkers:Array, verdict:string, annotations:Array,
 *   modelCalls:number, elapsedMs:number, roundLedger:Array
 * }>}
 */
export async function runFreeBrainTurn(options = {}) {
  const startedAt = Date.now();
  // ITEM O3a (132) -- 2026-10-15 brain-line: the reader-facing stage of the turn (api/ask.js hands lib/answer-status.js's status).
  const stage = (name) => { try { if (typeof options.onStage === 'function') options.onStage(name); } catch { /* a status never stops a turn */ } };
  const {
    messages, system: suppliedSystem, model, maxTokens, usePremium, effort,
    band = '', mode = '', lexicalRoute = '',
    // S1/§١ — `storedContext.runtime`, from api/ask.js. THE GAP THIS ROUND CLOSES: the
    // deterministic key existed and was settled before any model call, and this function could
    // not see it.
    storedRuntime = '',
    providerUrl, headers, signal, dailyBudget = null, fetchImpl = undefined,
    // The library's keys, decided by api/ask.js and handed down. This module reads no environment
    // of its own for them: an absent flag or token simply means the tool is never offered.
    libEligible = false, libFlagValue = '', libToken = '',
    // LIB_MUJAZ_V1 -- the brief turn's own library call, decided by api/ask.js and handed down
    // as { flagValue, token } or null. Null is the whole of the old behaviour.
    libPrefetch = null,
    // SPEED WASL W2 -- the lessons call beside the fatwa prefetch, decided by api/ask.js ({ token } or null).
    lessonsPrefetch = null,
    // SPEED W6A A2 -- a turn the before-writing path handed on: what it asked and the rows it gathered
    // (lib/before-writing-v2.js handOverOf), or null. Null is the whole of the old behaviour.
    handOver = null,
    // ENCYC_V1 -- the encyclopedia's first-second offer, decided by api/ask.js (the switch and an
    // adult band) and handed down as a boolean. False is the whole of the old behaviour.
    encycPrefetch = false,
    // CC21 F5 -- the check an encyclopedia page passes before the writer is shown it, decided by api/ask.js (an adult band) and handed
    // down as a function of the records. Null is the whole of the old behaviour.
    checkPages = null,
    // ITEM 37/① — the lessons key, decided by api/ask.js and handed down on the SAME rule the
    // library's is: this module reads no environment of its own, so an absent eligibility or an
    // absent token simply means `search_lessons` is never offered and never runs.
    lessonsEligible = false, lessonsToken = '',

    // ح‑١ — the caller may watch the writing call arrive. `env` is injectable so a
    // test states the environment instead of mutating the real one, exactly as the
    // free-brain flag is read.
    onWriteText = null, onWriteUnit = null, env = undefined,

    // E75 — who the reader asked about, settled by planAsk() before any model call and
    // handed down for the one purpose of reaching the reviewer. This module does not read
    // it, does not search on it, and does not let it change a single provider call.
    requestedIdentity = null,
    // BATCH 4 [b18] — decided by api/ask.js (the takhrij flag, the band, the library): whether the
    // takhrij pass will run after this turn, so the unit stream holds what the pass could change.
    takhrijHold = null,
    // SPEED ITEM 17 (order 3.7): the reader chose live search (liveSearch: true). Round 1 is then
    // forced to call this tool through tool_choice, so the reader's choice always searches. null --
    // every other turn -- leaves every provider call byte for byte as it was.
    forceFirstTool = null,
    // CC17 P2/P3 (2026-12-15): the turn is WORK ON A TEXT THE READER GAVE (api/ask.js, from the reading's checked task), as
    // { latin: boolean, request: the reader's words that ask for it } -- or null, every other turn, where each line below is the line it was. On such a turn nothing is
    // looked up: no tool is offered and the round body carries no `tools` key, no row of any store is put before the writer,
    // and the result's own script is not read as leaked machine prose when a Latin-script language was asked or given.
    task = null,
    // CC18 A4: this turn answers the QUESTION of a message that also holds work (api/ask.js taskBeside), as { text: what the reader
    // gave beside it, question: the question's own words }; null on every other turn.
    beside = null,
    // CC24 C10: the hold of unsourced text reads statements (api/ask.js: a shari'a turn of an adult); false on every other turn.
    holdStatements = false,
    // CC33 O: the heads of the reply are read after the rules that remove (api/ask.js: an adult's turn, the switch on); false on every other turn.
    cleanHeads = false,
    // CC46 K: a mark of ours written otherwise than it was asked for is read as the mark it is (lib/own-marks.js), on a turn that handed the writer
    // numbered rows; every seat of the turn that reads the writer's text reads it so. false: the marks of before.
    ownMarks = false,
    // CC46 F: on a turn whose shares the server has worked out and already shown (api/ask.js): what of the writer's text may stand beside them, as
    // (text) => { text, held } -- read after the rules that remove and before the cards are chosen, so a sentence held takes its citation with it.
    // null on every other turn.
    besideShares = null,
    // CC30 U1: the turn is one that two seats called worldly and its writer is handed no fork (api/ask.js): of the tools it is offered the live
    // search alone, without the sentence that names the fatwa tools (./tools.js WORLDLY_TOOLS). false on every other turn: the list of before.
    noFork = false,
  } = options;
  const taskTurn = !!task && typeof task === 'object';
  // CC17 P3: every delivery seat of this turn -- the first write and each rewrite -- reads the one option. The name is bound
  // for the turn, so no seat is rewritten for it and none can be left out; on every other turn it is the function itself.
  const deliverableTextHere = taskTurn && task.latin === true
    ? (text, notes) => deliverableTextRules(text, notes, { keepLatin: true }) : deliverableTextRules;
  // CC46 K: ... and each of them reads our marks first, so the rules below it see the mark as it was asked for
  const marksRead = (text) => (ownMarks === true && table.rows.length ? readOwnMarks(text, (ref) => !!table.byRef(ref)) : text);
  const deliverableText = ownMarks === true ? (text, notes) => deliverableTextHere(marksRead(text), notes) : deliverableTextHere;
  // CC18 A3 (2026-12-15): TWO DOORS OF THIS LOOP READ THE READER'S MESSAGE AS A QUESTION, AND ON A TASK TURN IT IS A TEXT. MEASURED
  // (LIVE5 message 6): the line «I did not find who graded it» under the reader's summary was the SERVER's own sentence: the
  // completion ledger read a hadith and a grade word in the message and appended what the "answer" had not said. The same door
  // writes «no text was found for the school of …» under a text that names two schools, and the enumeration door asks for a list,
  // and marks the result unfinished, when the given text says «conditions» or «steps». No such question was asked: on a
  // task turn the ledger is not asked, and the enumeration door reads the reader's request alone (task.request). On every other
  // turn each name is the function itself.
  // CC18 A4: AND ON THE QUESTION BESIDE A TASK THE SAME TWO DOORS READ THE QUESTION, NOT THE TEXT IT STANDS BESIDE. MEASURED (turns
  // B02 and Y03): asked for the sunnahs of the feast beside a text that tells a hadith, the answer closed on the server's line about
  // who graded it. What the given text alone would have asked for is not asked, unless the question's own words ask for it too.
  const besideText = beside && typeof beside === 'object' ? beside : null;
  const appendCompletionLedger = taskTurn ? (text) => String(text || '')
    : (besideText ? (text, asked) => appendBesideLedger(text, asked, besideText) : appendCompletionLedgerRules);
  const hollowAnswerReason = taskTurn ? (text) => hollowAnswerReasonRules(text, task.request || '')
    : (besideText ? (text) => hollowAnswerReasonRules(text, besideText.question || '') : hollowAnswerReasonRules);
  // CC26 K (2026-12-20): WHAT COUNTS AS A CUT AT THE DOORS OF THIS TURN. On an adult's turn that is not work on a given text, a verdict of
  // the GENERAL domain whose struck sentence stands beside a sound one counts none (`keptWithStruck`): the reviewed text is the delivery
  // and no rewrite is asked. The name is bound for the turn, so every seat that asks it -- the reject door, its second review, and
  // the two later doors that adopt a rewrite only when nothing was cut -- reads the one rule. On a task turn (the result is the reader's
  // own text, checked by its own rules) and on a young or a teen reader's turn the name is the rule of before, and so is every request.
  const keepsSound = !taskTurn && band === 'adult';
  const rejectedCount = keepsSound
    ? (verdict) => (keptWithStruck(verdict) ? 0 : rejectedCountRules(verdict)) : rejectedCountRules;
  // CC18 A4: and the review knows no source but the reader's text (lib/request-plan.js keepReadersWords)
  const reviewAnswer = taskTurn ? async (input) => keepReadersWords(await reviewAnswerRules(input), task.given) : reviewAnswerRules;
  let system = suppliedSystem;
  const removedIdentity = removedPersonIdentity(lastUserText(messages));
  const streaming = streamDecision(env || process.env);

  // ITEM 37/① — SETTLED BEFORE THE CONTEXT IS BUILT, because `ctx` carries the key and the tool
  // list is filtered on the same boolean. Read the rule off `libOffered` below: the offer is
  // filtered AND the runner refuses independently, so both halves have to fail before a turn
  // that was not granted the lessons could reach them.
  const lessonsOffered = lessonsEligible === true && lessonsToken !== '';
  const table = createEvidenceTable();
  const ctx = {
    table, band, dailyBudget, signal, fetchImpl, libFlagValue, libToken, checkPages,
    question: lastUserText(messages),
    // ITEM 37/① — and the tool refuses on this alone if the filter below were ever bypassed,
    // which is the same both-halves-must-fail arrangement the library has.
    lessonsToken: lessonsOffered ? lessonsToken : '',
    spend: [], degraded: [], injectionMarkers: [],
    // ٢/٢-٢/٣ (LIVE_WORLD_V2) — one entry per `search_live` call: whether that call was asking for
    // a number that MOVES, and the pages it brought back. ./tools.js fills it and nothing reads it
    // until the turn is over. It is declared here, beside `spend`, rather than created on demand,
    // so a turn that never searched carries an empty list and never an absent field.
    liveCalls: [],
  };
  const callsPerTool = new Map();
  // -- WHICH TOOLS THIS TURN IS OFFERED ----------------------------------------
  // The library is the only tool that is not offered on every turn. It is a network call behind a
  // flag and a token, and the owner's rule is that a brief answer never reaches it. Filtering the
  // OFFER, and not merely refusing the call, keeps the model from planning a search it will not be
  // allowed to make; runLibrary refuses on the same two conditions independently, so both halves
  // have to fail before a brief turn could touch the library.
  //
  // ITEM 37/① — AND THE LESSONS ARE THE SECOND SUCH TOOL, ON THE SAME RULE AND FOR THE SAME
  // REASON. It is a network call behind a token, and the owner's depth rule is the library's:
  // a brief answer never reaches it. The two are filtered in one pass rather than two, so a
  // turn that is granted one and not the other keeps exactly the one it was granted.
  const libOffered = libEligible === true && libFlagValue === 'on' && libToken !== '';
  const withheld = new Set();
  if (!libOffered) withheld.add('search_library');
  if (!lessonsOffered) withheld.add('search_lessons');
  if (removedIdentity) {
    for (const tool of FREE_BRAIN_TOOLS) if (tool.name !== 'search_live') withheld.add(tool.name);
  }
  // CC17 P2: work on the reader's own text searches nothing
  if (taskTurn) for (const tool of FREE_BRAIN_TOOLS) withheld.add(tool.name);
  const offeredTools = withheld.size === 0
    ? FREE_BRAIN_TOOLS
    : FREE_BRAIN_TOOLS.filter((tool) => !withheld.has(tool.name));
  // CC30 U1: a turn two seats called worldly (work on a given text is sent no tool at all, below, as before)
  const turnTools = noFork === true ? WORLDLY_TOOLS : offeredTools;

  const conversation = [...(Array.isArray(messages) ? messages : [])];
  // ── S1/§١ — THE OFFER, BEFORE THE FIRST CALL AND OUTSIDE THE CACHED PREFIX ──
  //
  // POSITION IS LOAD-BEARING. api/ask.js's `wrapSystem` puts the ONE cache breakpoint on the last
  // text block of the SYSTEM prompt, and no path writes `cache_control` onto a message. So writing
  // here moves nothing that is cached, and the prefix /api/chat shares stays byte-identical.
  //
  // THE COUNTER COUNTS EVENTS THAT HAPPENED. `fired` only once the call was actually made, `rows`
  // only what the admission gate actually returned, and `cited` only what the DELIVERED text
  // actually leaned on — which is computed after the reviewer has had its say, far below.
  const storedInjection = { fired: false, rows: 0, cited: 0, reason: '' };
  const injectedRefs = new Set();
  // ENCYC_V1 -- decided once, here. The index warm-up starts NOW and is NOT awaited: on a cold
  // process its yielding build overlaps the fatwa call below instead of preceding it, and the
  // search in the Promise.all waits for it only up to ENCYC_TIMEOUT_MS.
  const encycOn = !taskTurn && encycPrefetchApplies(encycPrefetch, storedRuntime, lexicalRoute);
  if (encycOn) warmEncyclopedia();
  if (taskTurn) {
    // CC17 P2: no store is asked with the reader's text or with the words of his request
    storedInjection.reason = 'task';
  } else if (!storedInjectionApplies(storedRuntime, lexicalRoute)) {
    storedInjection.reason = 'not_stored_fiqh';
  } else {
    const query = lastUserText(conversation);
    const last = conversation.length - 1;
    if (!query) {
      storedInjection.reason = 'no_question';
    } else if (!conversation[last] || conversation[last].role !== 'user') {
      // The rows belong on the reader's own turn. If the turn does not end on one, offering
      // nothing is the honest outcome — inventing a place to put them is not.
      storedInjection.reason = 'no_trailing_user_turn';
    } else {
      // runTool, not searchFatwas directly: the row shape, the snippet ceiling, the failure text
      // and the `spend` row are then the SAME ones a model-requested call produces, because the
      // same function produces them.
      // LIB_MUJAZ_V1 — the library call, if this turn gets one, starts in the SAME tick as the
      // fatwa call and is awaited with it: the reader pays the slower of the two, never the sum.
      // It goes through runTool('search_library') so the row shape, the snippet ceiling, the
      // locator and the spend row are the ones a model-requested call produces — and so the one
      // searchLibrary call site the library contract guard pins stays the only one.
      const libMujaz = libPrefetchApplies(libPrefetch, storedRuntime, lexicalRoute, libOffered);
      const lessonsPre = lessonsPrefetchApplies(lessonsPrefetch, storedRuntime, lexicalRoute);
      const spendStart = ctx.spend.length;
      // SPEED WASL W3 a) -- the fatwa's own words (lib/fatwa-title.js), in the same tick; [] for a question the rule does
      // not read, and then the call below is the only fatwa call, as before.
      // SPEED W6A A2 -- A HAND-OVER DOES NOT ASK TWICE. When the before-writing path handed this turn on, each call below that
      // it already made for the turn is not made again: its rows are taken instead, into this turn's table, cut to the cap
      // this call would have had -- the library and the lessons whenever it asked them (rows or none), the fatwa store when
      // its rows are there (none: the store is asked in the reader's words, as before). What it did not ask is asked here.
      const handed = handOver && typeof handOver === 'object' && handOver.asked && typeof handOver.asked === 'object' ? handOver : null;
      const handedFatwa = !!handed && handed.asked.fatwa === true && Array.isArray(handed.fatwa) && handed.fatwa.length > 0;
      const handedLib = !!handed && handed.asked.library === true;
      const handedLessons = !!handed && handed.asked.lessons === true;
      const adopt = (rows, cap) => ({
        added: (Array.isArray(rows) ? rows : []).slice(0, cap).map((row) => {
          // ORDER 52 item 11: the full text the hand-over carried (`fullText`, and the writer's `writerText`) goes with the row; only the table's own `ref`, the time and the school tag are the table's to set again.
          const { ref, retrievedAt, madhhab, ...own } = row || {};
          return ctx.table.add(own);
        }),
      });
      const titleQueries = handedFatwa ? [] : fatwaTitleQueries(query).filter((q) => q !== query);
      const [out, libOut, encycOut, lessonsOut, titleOuts] = await Promise.all([
        handedFatwa ? Promise.resolve(adopt(handed.fatwa, STORED_INJECTION_MAX_ROWS)) : runTool('search_fatawa', { query }, ctx),
        libMujaz
          ? (handedLib ? Promise.resolve(adopt(handed.library, LIB_MUJAZ_MAX_ROWS))
            : runTool('search_library', { query }, { ...ctx, libFlagValue: libPrefetch.flagValue, libToken: libPrefetch.token, resultCap: LIB_MUJAZ_MAX_ROWS, signal: libPrefetchSignal(ctx.signal) }))
          : Promise.resolve(null),
        // ENCYC_V1 -- the third member: in-process, raced against its own deadline, never rejects.
        encycOn ? encyclopediaPrefetch(query) : Promise.resolve(null),
        // SPEED WASL W2 -- the lessons, through the same runner the tool uses, never rejecting.
        lessonsPre
          ? (handedLessons ? Promise.resolve(adopt(handed.lessons, LESSONS_PREFETCH_MAX_ROWS))
            : runTool('search_lessons', { query }, { ...ctx, lessonsToken: lessonsPrefetch.token, signal: libPrefetchSignal(ctx.signal) }).catch(() => null))
          : Promise.resolve(null),
        Promise.all(titleQueries.map((q) => runTool('search_fatawa', { query: q }, ctx).catch(() => null))),
      ]);
      // A provider call the model did not ask for is still a provider call, so it is recorded —
      // and LABELLED, because a spend row nobody can tell apart from a requested one would make
      // «the model searched» unfalsifiable.
      for (const spent of ctx.spend.slice(spendStart)) {
        if (spent && (spent.tool === 'search_fatawa' || spent.tool === 'search_library' || spent.tool === 'search_lessons')) spent.injected = true;
      }
      storedInjection.fired = true;
      // SPEED W6A A2: how many rows each source handed over instead of a call (numbers; present only on a handed-over turn).
      if (handed) {
        storedInjection.handedFatwa = handedFatwa ? out.added.length : 0;
        storedInjection.handedLibrary = libMujaz && handedLib && libOut ? libOut.added.length : 0;
        storedInjection.handedLessons = lessonsPre && handedLessons && lessonsOut ? lessonsOut.added.length : 0;
      }
      // W3 a): the title queries' rows lead, taking turns (first of each, then second of each), then the reader's words;
      // one row per url. With no title query this is out.added, cut as before.
      const rows = titleQueries.length ? [] : out.added.slice(0, STORED_INJECTION_MAX_ROWS);
      if (titleQueries.length) {
        const lists = [...titleOuts.map((o) => (o && Array.isArray(o.added) ? o.added : [])), out.added];
        const seen = new Set();
        for (let i = 0; rows.length < STORED_INJECTION_MAX_ROWS && lists.some((l) => l.length > i); i += 1) {
          for (const l of lists) {
            const row = l[i];
            if (!row || rows.length >= STORED_INJECTION_MAX_ROWS) continue;
            const key = row.url || row.ref;
            if (seen.has(key)) continue;
            seen.add(key);
            rows.push(row);
          }
        }
      }
      storedInjection.rows = rows.length;
      const libRows = libMujaz && libOut && Array.isArray(libOut.added) ? libOut.added.slice(0, LIB_MUJAZ_MAX_ROWS) : [];
      if (libMujaz) {
        storedInjection.libFired = true;
        storedInjection.libRows = libRows.length;
      }
      // ENCYC_V1 -- the rows are made HERE, after the race, so a result the deadline already gave
      // up on can never reach the table. No spend row: nothing was paid and no provider was called;
      // the three encyc* counters below are the record, and they exist only when the offer applies.
      const encycRows = encycOn ? await encyclopediaPrefetchRows(encycOut, ctx, query) : [];
      if (encycOn) {
        storedInjection.encycFired = true;
        storedInjection.encycRows = encycRows.length;
        storedInjection.encycReason = (encycOut && encycOut.reason) || (encycRows.length ? 'injected' : 'no_rows');
      }
      const lessonRows = lessonsPre && lessonsOut && Array.isArray(lessonsOut.added) ? lessonsOut.added.slice(0, LESSONS_PREFETCH_MAX_ROWS) : [];
      if (lessonsPre) {
        storedInjection.lessonsFired = true;
        storedInjection.lessonsRows = lessonRows.length;
      }
      const allRows = [...rows, ...libRows, ...encycRows, ...lessonRows];
      if (!allRows.length) {
        storedInjection.reason = 'no_rows';
      } else {
        for (const row of allRows) injectedRefs.add(row.ref);
        conversation[last] = withCandidateEvidence(conversation[last], renderEvidenceRows(allRows));
        storedInjection.reason = 'injected';
      }
    }
  }

  // B4 P3-27: offer an independent biography before the first writer, using
  // the same safe live runner, evidence table and citation/card contract as a
  // requested search. Empty retrieval selects only this turn's no-facts block.
  if (removedIdentity) {
    const offered = await runTool('search_live', { query: removedIdentity.name }, ctx);
    const rows = Array.isArray(offered.added) ? offered.added : [];
    const last = conversation.length - 1;
    if (rows.length && conversation[last]?.role === 'user') {
      conversation[last] = withCandidateEvidence(conversation[last], renderEvidenceRows(rows));
    }
    const identityInstruction = (rows.length ? "\u0639\u0631\u0651\u0641 \u0628\u0627\u0644\u0634\u062e\u0635 \u0645\u0646 \u0627\u0644\u062a\u0631\u062c\u0645\u0629 \u0627\u0644\u0645\u0639\u0631\u0648\u0636\u0629 \u0641\u0642\u0637\u060c \u0648\u062e\u0630 \u0627\u0644\u0648\u0642\u0627\u0626\u0639 \u0645\u0646\u0647\u0627 \u0648\u0627\u0633\u062a\u0634\u0647\u062f \u0628\u0639\u0644\u0627\u0645\u0627\u062a\u0647\u0627." : "\u0627\u0643\u062a\u0628 \u0648\u0635\u0641\u0627 \u0639\u0627\u0645\u0627 \u0642\u0635\u064a\u0631\u0627 \u0644\u0644\u0634\u062e\u0635\u060c \u0628\u0644\u0627 \u062a\u0627\u0631\u064a\u062e \u0648\u0644\u0627 \u0645\u0643\u0627\u0646 \u0648\u0644\u0627\u062f\u0629 \u0648\u0644\u0627 \u0634\u0647\u0627\u062f\u0629 \u0648\u0644\u0627 \u0631\u0642\u0645. \u0644\u0627 \u062a\u062d\u062c\u0628 \u0627\u0644\u062a\u0639\u0631\u064a\u0641 \u0648\u0644\u0627 \u062a\u0642\u0644 \u0644\u0645 \u0623\u062c\u062f.")
      + '\n' + "\u0644\u0627 \u062a\u0633\u062a\u062e\u062f\u0645 \u0643\u062a\u0628\u0647 \u0623\u0648 \u0645\u0648\u0642\u0639\u0647 \u0623\u0648 \u0642\u0646\u0627\u062a\u0647 \u0623\u0648 \u062f\u0631\u0648\u0633\u0647\u060c \u0648\u0644\u0627 \u062a\u0646\u0633\u0628 \u0625\u0644\u064a\u0647 \u062d\u0643\u0645\u0627 \u0634\u0631\u0639\u064a\u0627. \u0644\u0627 \u062a\u0643\u062a\u0628 \u062a\u0646\u0628\u064a\u0647 \u0647\u0648\u064a\u0629 \u0623\u0648 \u0630\u064a\u0644 \u062e\u0644\u0627\u0641; \u0627\u0644\u062a\u0646\u0628\u064a\u0647 \u064a\u0636\u064a\u0641\u0647 \u0627\u0644\u062e\u0627\u062f\u0645.";
    // Preserve the shared cached blocks and append one uncached, per-turn block.
    system = Array.isArray(suppliedSystem)
      ? [...suppliedSystem, { type: 'text', text: identityInstruction }]
      : [String(suppliedSystem || ''), identityInstruction].filter(Boolean).join('\n\n');
  }

  let rounds = 0;
  let modelCalls = 0;
  // ITEM O2 (32) -- 2026-10-15 brain-line: continuation calls made after a max_tokens stop (lib/continuation.js).
  let continuations = 0;
  // P6: this is TRUE only after an approved unit was accepted by the delivery caller.  Merely
  // choosing the provider's streaming transport is not reader streaming, and must not suppress a
  // citation retry when no byte left this function's caller.
  let streamedThisTurn = false;
  // TRUE once any round was allowed to stream. It is the flag AND both gates, and it is what the
  // reader-unit builder reads — a turn the gates withheld must deliver in one piece.
  let streamRoundEligible = false;
  // TRUE once the delivery caller accepted any part of the cumulative turn prefix.
  let readerOwnsHead = false;
  // One unit stream spans every eligible provider round. A per-round reset would call later prose
  // a head even though earlier prose belongs in front of it.
  let turnUnits = null;
  let turnUnitsHasText = false;
  let turnUnitsClosed = false;
  let acceptedStreamPrefix = '';
  let streamResult = null;
  let terminalWriteMs = null;
  // Each withhold is named ONCE per turn, not once per round: the gate is a fact about the turn,
  // and six copies of one line in `degraded` is a counter nobody can read.
  let cardWithholdNoted = false;
  // Every round's prose, in the order the model wrote it. See `joinRoundTexts`.
  const written = [];
  const closeTurnUnits = (cut = false) => {
    if (!turnUnits) return streamResult;
    streamResult = cut ? turnUnits.cut() : turnUnits.end();
    turnUnits = null;
    turnUnitsClosed = true;
    return streamResult;
  };
  // Every evidence row the unit stream's takhrij lock was handed, so the seal can be handed them
  // too. Each one is a row the model's own text cited by marker while it wrote.
  const streamTakhrijRows = [];
  const openTurnUnits = (roundDomain) => {
    if (turnUnits || turnUnitsClosed) return turnUnits;
    turnUnits = createTerminalUnitStream({
      domain: roundDomain,
      mode,
      degraded: ctx.degraded,
      takhrijHold,
      readMarks: ownMarks === true ? marksRead : null, // CC46 K
      takhrijPages: (rawSoFar) => {
        const rows = collectCited(marksRead(rawSoFar)).map((ref) => table.byRef(ref)).filter(Boolean);
        for (const row of rows) if (!streamTakhrijRows.includes(row)) streamTakhrijRows.push(row);
        return rows;
      },
      // البند ٣٦ — the candidate hold rides the door's own switch and borrows the door's frame.
      ascription: prophetAscriptionDecision().enabled
        ? { frame: prophetFrame, namesTheProphet: frameNamesProphet, untaggedQuotesAreMatns: true } : null,  // ITEM D1-A: untagged quotes too
      onUnit: (detail) => {
        if (typeof onWriteUnit !== 'function') return false;
        // ITEM 35 J (brain35-5e): a unit that names the Ja'fari school is not streamed; it reaches the finalizer unsent, which drops it
        if (namesBannedSchool(detail.piece)) return false; // ITEM 35 J2 (R12 (a)): whatever the question names (J's line below stays)
        if (!namesBannedSchool(ctx.question) && namesBannedSchool(detail.piece)) return false;
        const taken = onWriteUnit(detail) === true;
        if (taken) {
          streamedThisTurn = true;
          readerOwnsHead = true;
          acceptedStreamPrefix = detail.text;
        }
        return taken;
      },
    });
    // Cards may arrive after a buffered tool round. Seed its pinned join before the next delta so
    // every accepted byte remains at the front of the final delivered text.
    const head = joinRoundTextsHeadPinned(written);
    if (head) {
      turnUnits.push(head);
      turnUnitsHasText = true;
    }
    return turnUnits;
  };
  // TRUE only when the model STOPPED and said something. It is deliberately not «is `written`
  // non-empty»: a round that ends on `end_turn` with no text block (E4) must still reach the
  // tools-removed write, and after this change `written` can already be full from an earlier
  // round — so keying the write on the accumulated text would have deleted E4 silently.
  let finished = false;
  let sawOpenWeb = false;
  // ── §٢ (C): THE FINISH STATE OF THE ROUND THAT WROTE WHAT IS BEING DELIVERED ─
  //
  // NOT «the last round» and not «the last ledger row»: the round whose prose the reader is about
  // to read. The two come apart on the citation retry — a retry that comes back citing nothing is
  // NOT adopted, so its `stop_reason` describes text this turn threw away, and reporting it would
  // be an account of an answer nobody received.
  //
  // `null` IS «I DO NOT KNOW» AND IT IS THE OPENING VALUE. A turn whose every provider call threw
  // has no finish state to report, and inventing `false` there would tell the reader an answer
  // that does not exist is complete. Nothing below ever writes `null` back over a known value: a
  // later failure does not unlearn what an earlier success measured.
  let deliveredStop = null;
  // ── THE ROUND LEDGER (§٢ of the lost-text round) ───────────────────────────
  // MEASUREMENT ONLY. It changes no reader-visible byte; it exists because the platform log could
  // answer «how many rounds» and could not answer «did the early rounds carry text, and how long
  // was each block» — and §٢'s verdict may not be written on a hypothesis the log cannot test.
  // One row per provider call: its stop_reason, the block types in order, and the character count
  // of the text blocks, which is exactly the quantity that decides whether text was lost.
  const roundLedger = [];
  // ITEM O2 (32) -- 2026-10-15 brain-line: one continuation call (lib/continuation.js) for a body this turn already sent:
  // the same body with `tail` appended to its messages and no tools; streamed when the round was.
  const continuationCall = (baseBody, streamed) => async ({ tail, push }) => {
    const { tools: _tools, tool_choice: _choice, stream: _stream, ...rest } = baseBody;
    const body = { ...rest, messages: [...baseBody.messages, ...tail] };
    const startedCall = Date.now();
    let more;
    try {
      more = streamed
        ? await callProviderStream({ providerUrl, headers, signal, body, onText: push })
        : await callProvider({ providerUrl, headers, signal, body: { ...body, stream: false } });
    } catch (error) {
      noteProviderFailure('write', error); // ORDER A2 item 8: a continuation the provider refused leaves its token too
      throw error;
    }
    modelCalls += 1;
    ledgerRow(rounds, more, 'continue', Date.now() - startedCall);
    return streamed ? { stop: more.stop_reason ?? null } : { text: textOf(more.content), stop: more.stop_reason ?? null };
  };
  const ledgerRow = (n, payload, phase, ms = null) => {
    const blocks = Array.isArray(payload?.content) ? payload.content : [];
    roundLedger.push({
      n, phase, ms,
      stop: payload?.stop_reason ?? null,
      shape: blocks.map((block) => block?.type).join('+'),
      textChars: blocks.filter((block) => block?.type === 'text')
        .reduce((sum, block) => sum + String(block?.text || '').length, 0),
      toolUse: blocks.filter((block) => block?.type === 'tool_use').length,
      // ── ع-٢ — WHICH TOOLS, NOT JUST HOW MANY (diagnostic round, behind the switch) ──
      //
      // `toolUse` above is a COUNT, and a count cannot tell a round that called `search_live`
      // apart from one that called `search_library` — which is exactly the question the live
      // trace is being made visible to answer. The name is the smallest thing that answers it.
      //
      // NAMES AND NOTHING ELSE. `block.name` is a fixed vocabulary owned by the tool specs in
      // lib/free-brain/tools.js — 'search_live', 'search_library', 'search_fatawa' — chosen by the
      // model out of a list this repository writes. `block.input` is NEVER read here: that is
      // where the query lives, and a query is the reader’s question reworded. Gate
      // `telemetrytext` made that ruling and it is taken here without being asked twice.
      //
      // BEHIND THE SWITCH. An empty array when LIVE_WORLD_V2 is off, so the ledger line the
      // old app prints carries exactly the fields it carried before this round.
      tools: liveWorldV2Enabled()
        ? blocks.filter((block) => block?.type === 'tool_use')
          .map((block) => String(block?.name || '')).filter(Boolean)
        : [],
      // ── ALL FOUR USAGE FIELDS, NOT ONE ───────────────────────────────────
      // The provider reports four numbers and this row kept one, so the log could
      // answer «how much did it write» and could not answer «how much did it read,
      // and how much of that was cached» — which is the whole of what a turn costs.
      // The three that were being dropped are recorded here because they are already
      // in hand; nothing new is fetched to get them. `null` is «the provider did not
      // say», and is never to be read as zero.
      outTokens: payload?.usage?.output_tokens ?? null,
      inTokens: payload?.usage?.input_tokens ?? null,
      cacheWriteTokens: payload?.usage?.cache_creation_input_tokens ?? null,
      cacheReadTokens: payload?.usage?.cache_read_input_tokens ?? null,
    });
  };

  // ── THE WALL CLOCK (§٤ of the owner's mandate) ─────────────────────────────
  // Checked BEFORE a round is started, never in the middle of one: an in-flight provider call
  // cannot be shortened, so the only honest place to stop is at a boundary. Crossing the deadline
  // is not an abort — it leaves the tool phase and falls through to the writing call below, so the
  // reader receives the best answer the evidence so far supports rather than a killed function.
  const phaseMs = toolPhaseMs();
  // ITEM O-3 (brain35, 2026-11-06): the whole turn's deadline, measured from the request's own start when api/ask.js
  // hands it down (so a turn that spent time before this loop does not get four more minutes).
  const turnMs = Number.isFinite(options.turnDeadlineMs) && options.turnDeadlineMs > 0 ? options.turnDeadlineMs : turnDeadlineMs();
  const turnBegan = Number.isFinite(options.turnStartedAt) ? options.turnStartedAt : startedAt;
  const turnDeadlineReached = () => Date.now() - turnBegan >= turnMs;
  let turnDeadlineHit = false;
  let deadlineHit = false;
  // Non-null once an upstream call failed. Returned to the caller so an infrastructure failure is
  // never invisible just because the reader still received an honest last rung.
  let failure = null;
  // ORDER A2 item 8 (2026-11-11): each failed provider call of this turn as `call:status:type` (lib/provider-call.js), for the
  // turn's log line; and when a refused call may be tried once more: nothing of this turn on the reader's page, the turn's
  // deadline not reached.
  const providerFailed = [];
  const noteProviderFailure = (call, error) => { const f = providerFailureOf(error); if (f) providerFailed.push(providerFailureToken(call, f)); };
  const mayRetryProvider = () => !acceptedStreamPrefix && !readerOwnsHead && !turnDeadlineReached();

  while (rounds < MAX_TOOL_ROUNDS) {
    // ITEM O-3 (brain35, 2026-11-06; DIAG WEAK-CONNECTION): the turn's own deadline. Like the tool phase's, crossing it
    // is not an abort: the loop leaves with what it has and the answer is marked cut.
    if (turnDeadlineReached()) {
      turnDeadlineHit = true;
      deadlineHit = true;
      ctx.degraded.push(`deadline_turn:${Date.now() - turnBegan}ms`);
      break;
    }
    if (Date.now() - startedAt >= phaseMs) {
      deadlineHit = true;
      ctx.degraded.push(`deadline_tool_phase:${Date.now() - startedAt}ms`);
      break;
    }
    rounds += 1;
    const roundStartedAt = Date.now();
    // ITEM O3a (132) -- 2026-10-15 brain-line: a round after a tool round is the model writing from what it found.
    if (rounds > 1) stage('write');
    let payload;
    // ── ح‑١ (V3): THE ROUND THAT WRITES THE ANSWER IS THE ROUND THAT IS STREAMED ──
    //
    // V2 streamed a call of its own, made AFTER this loop, and paid for it: the prose round
    // ran in full, was billed, and its text was then thrown away and regenerated. MEASURED at
    // +1 provider call and ×2.01 on completion. There is no separate call here. The tool-bearing
    // call is the one that produces the reader's text, so it is the one whose transport streams.
    //
    // THE OLD HEAD GATE WAS evaluated per round instead of once after the loop:
    // `written.length === 0` is «nothing has been written for the reader yet», which is exactly
    // what `headFreeBeforeTerminal` measured. The cumulative turn stream now seeds that prose
    // before the next round, so an existing head is carried rather than withheld.
    //
    // AND THE CARD TEST IS THE SAME TEST, on the evidence in hand WHEN THE ROUND STARTS. A fiqh
    // scope with an empty table is the shape the citation retry exists to repair, and a retry may
    // not replace bytes the reader already owns — so that round is not streamed. Rows arriving in
    // a later round reopen it, which is the honest reading of «are there cards yet».
    const roundDomain = domainOf(ctx.spend, lexicalRoute);
    const roundRulingWithoutCards = roundDomain === 'fiqh' && table.rows.length === 0;
    const roundStreamEligible = streaming.enabled && !turnUnitsClosed && !roundRulingWithoutCards;
    if (streaming.enabled && roundRulingWithoutCards && !cardWithholdNoted) {
      cardWithholdNoted = true;
      ctx.degraded.push(`stream_withheld:ruling_without_cards:${roundDomain}`);
    }
    // An ineligible prose round after an open prefix would create a gap. Close at the boundary;
    // later output remains buffered and cannot leap over bytes the reader has not received.
    if (!roundStreamEligible && turnUnits) closeTurnUnits(false);
    if (roundStreamEligible) streamRoundEligible = true;
    const roundBody = {
      model,
      max_tokens: outputBudget(maxTokens),
      // Thinking policy first, so a premium `effort` below still wins if both name output_config.
      ...thinkingPolicy(),
      ...(usePremium && effort ? { output_config: { effort } } : {}),
      system,
      messages: conversation,
      ...(taskTurn ? {} : { tools: turnTools }),
      // A forced tool_choice cannot ride with extended thinking, so the forced round states thinking
      // off; the rounds after it are untouched.
      ...(rounds === 1 && forceFirstTool && turnTools.some((tool) => tool.name === forceFirstTool)
        ? { tool_choice: { type: 'tool', name: forceFirstTool }, thinking: { type: 'disabled' } }
        : {}),
    };
    let roundTextStarted = false;
    try {
      if (roundStreamEligible) {
        openTurnUnits(roundDomain);
        payload = await callProviderStream({
          providerUrl,
          headers,
          signal,
          body: roundBody,
          retry: mayRetryProvider(),
          onText: (delta) => {
            if (onWriteText) onWriteText(delta);
            if (!roundTextStarted) {
              roundTextStarted = true;
              if (turnUnitsHasText) turnUnits.push('\n\n');
            }
            turnUnits.push(delta);
          },
        });
      } else {
        payload = await callProvider({
          providerUrl, headers, signal, body: { ...roundBody, stream: false }, retry: mayRetryProvider(),
        });
      }
    } catch (error) {
      if (turnUnits && !streamResult) {
        try { closeTurnUnits(true); } catch { /* a cut that cannot close reports nothing */ }
      }
      if (acceptedStreamPrefix) {
        // The reader already owns this prefix. It becomes the turn's head so that nothing written
        // afterwards can replace it, and the finish state says the stream was cut rather than that
        // the model chose to stop.
        written.length = 0;
        written.push(acceptedStreamPrefix);
        readerOwnsHead = true;
        deliveredStop = 'stream_cut';
        ctx.degraded.push('stream_cut:provider_error_tool_phase');
      }
      // E5. A round that could not be made is not a turn that cannot answer: the evidence from
      // the rounds that DID run is in the table, and the tools-removed write below can still use
      // it. Recorded by name so telemetry can tell an upstream failure from a clock or a cap.
      failure = `provider_error_tool_phase:${String(error?.status || '')}:${String(error?.message || error)}`;
      ctx.degraded.push(failure);
      noteProviderFailure('round', error);
      break;
    }
    modelCalls += 1;
    ledgerRow(rounds, payload, 'tool', Date.now() - roundStartedAt);

    // KEPT, NOT DROPPED. This one line is §٢'s repair: prose the model wrote in a round that also
    // called a tool is prose it wrote for the reader, and it is collected here whether the round
    // ends the turn or continues it.
    const roundText = textOf(payload.content);
    if (roundText) written.push(roundText);
    // A round that supplied text advanced the same cumulative stream used by every eligible round.
    // The callback marks `readerOwnsHead` only after the delivery caller accepted that prefix; the
    // pinned join and the final prefix check below keep the accepted bytes at the front.
    if (roundTextStarted) turnUnitsHasText = true;
    // §٢ — READ OFF THE PAYLOAD, NEVER OFF THE TEXT. Every round that came back is a round whose
    // finish state is known, so the last one to come back is the state of the answer so far.
    deliveredStop = payload.stop_reason ?? null;
    // A stream that ended without `message_delta` never reported a finish state, and `null` there
    // would be read as «I do not know» and suppress the truncation mark on a half-written answer.
    // Only the streamed transport can produce it: `callProvider` parses one body, and a body with
    // no `stop_reason` is not a body the provider sends.
    if (roundStreamEligible && deliveredStop === null) {
      deliveredStop = 'stream_cut';
      ctx.degraded.push('stream_cut:no_message_stop');
    }

    // ITEM O2 (32) -- 2026-10-15 brain-line: A PROSE ROUND CUT BY ITS OUTPUT BUDGET IS CONTINUED (lib/continuation.js): up to
    // three calls, the same system and conversation plus what it wrote and the order's message, no `tools` key (as the
    // citation retry below). The text joins this round's text, and a streamed round's continuation streams into the same
    // turn units, so it passes the same holds and lock. The finish state is the last call's.
    if (needsContinuation(payload.stop_reason) && roundText && !(signal && signal.aborted)) {
      const streamedRound = roundStreamEligible && turnUnits && !streamResult;
      const more = await runContinuations({
        firstStop: payload.stop_reason, soFar: roundText, startedAt, signal, onStart: () => stage('continue'),
        emit: (t) => {
          written[written.length - 1] += t;
          if (streamedRound) { if (onWriteText) onWriteText(t); turnUnits.push(t); }
        },
        call: continuationCall(roundBody, streamedRound),
      });
      continuations += more.continued;
      deliveredStop = more.stop ?? deliveredStop;
      payload = { ...payload, stop_reason: more.stop || payload.stop_reason };
    }

    if (payload.stop_reason !== 'tool_use') {
      if (turnUnits && !streamResult) closeTurnUnits(false);
      finished = roundText !== '';
      break;
    }

    // The assistant turn is replayed VERBATIM, tool_use blocks included: the provider requires the
    // call it is being given results for to be present in the history, and reconstructing it from
    // our own record would be a second version of what the model said.
    conversation.push({ role: 'assistant', content: payload.content });
    stage('retrieve');

    const results = [];
    for (const block of payload.content || []) {
      if (!block || block.type !== 'tool_use') continue;
      const used = callsPerTool.get(block.name) || 0;
      if (used >= MAX_CALLS_PER_TOOL) {
        // SAID OUT LOUD, NOT SILENTLY DROPPED. A tool result that never arrives leaves the model
        // waiting on evidence it thinks it asked for, and it answers as though the search failed
        // rather than as though it was refused a fifth attempt.
        results.push({
          type: 'tool_result', tool_use_id: block.id,
          content: 'بلغتَ الحدَّ الأقصى لاستدعاءِ هذه الأداةِ في هذا الردّ. أجِبْ بما بين يديك.',
        });
        ctx.degraded.push(`cap:${block.name}`);
        continue;
      }
      callsPerTool.set(block.name, used + 1);
      const out = await runTool(block.name, block.input, ctx);
      if (out.added.some((row) => row.kind === 'live_open')) sawOpenWeb = true;
      results.push({ type: 'tool_result', tool_use_id: block.id, content: out.text });
    }
    // The open-web caution rides with the results it is about, so it arrives when it is true and
    // is absent when it is not. The round-text reminder rides with EVERY batch, because the thing
    // it is about — that the next round's prose is delivered verbatim — is true of every round.
    conversation.push({
      role: 'user',
      content: [
        ...results,
        ...(sawOpenWeb ? [{ type: 'text', text: OPEN_WEB_CAUTION }] : []),
        { type: 'text', text: ROUND_TEXT_REMINDER },
      ],
    });
  }

  // THE LOOP RAN OUT, WHICH IS NOT AN ANSWER. One final call with the tools REMOVED, so the model
  // cannot ask for a seventh round and must write from what it has.
  //
  // ── V3: THIS CALL IS MAIN'S CALL AGAIN, AND IT IS NEVER STREAMED ───────────
  // V2 also entered here on turns that had ALREADY FINISHED, to re-generate the prose it had just
  // popped off `written` so that a stream could carry it. That was the whole of the +1 call and of
  // the ×2.01 on completion time, and it is gone: this block runs when, and only when, the tool
  // loop did not end on prose — which is exactly `!finished`, exactly as on `origin/main`.
  //
  // It is not streamed for a reason beyond cost. It only ever runs on a turn that did not finish,
  // and on such a turn the reader may already own a prefix from a cut round; a stream here would
  // be a second answer written over the first.
  // A deadline, round ceiling, or tool-phase failure can leave the cumulative head open while the
  // ordinary tools-removed writer finishes the turn. Close before that buffered call so no later
  // byte can leap over an unstreamed gap.
  if (turnUnits && !streamResult) closeTurnUnits(false);
  const toolPhaseFailed = failure !== null;

  // ITEM O-3 (brain35, 2026-11-06; DIAG WEAK-CONNECTION): past the turn's deadline there is no time left for another
  // provider call -- the minute that remains belongs to shipping what the turn has. The answer is marked cut, so
  // api/ask.js appends the bare «<incomplete/>» mark and the client offers «كمّل» over a real answer.
  if (!finished && turnDeadlineHit) {
    ctx.degraded.push('deadline_turn_no_write');
  } else if (!finished) {
    stage('write');
    const writeStartedAt = Date.now();
    try {
      const payload = await callProvider({
        providerUrl,
        headers,
        signal,
        retry: mayRetryProvider(),
        body: {
          model,
          max_tokens: outputBudget(maxTokens),
          // Thinking policy first, so a premium `effort` below still wins if both name output_config.
          ...thinkingPolicy(),
          ...(usePremium && effort ? { output_config: { effort } } : {}),
          system,
          messages: conversation,
          stream: false,
        },
      });
      terminalWriteMs = Date.now() - writeStartedAt;
      modelCalls += 1;
      ledgerRow(rounds + 1, payload, 'write', terminalWriteMs);
      const writeText = textOf(payload.content);
      if (writeText) written.push(writeText);
      // ITEM O2 (32) -- 2026-10-15 brain-line: the tools-removed write is continued the same way when it was cut.
      let writeStop = payload.stop_reason ?? null;
      if (needsContinuation(writeStop) && writeText && !(signal && signal.aborted)) {
        const more = await runContinuations({
          firstStop: writeStop, soFar: writeText, startedAt, signal, onStart: () => stage('continue'),
          emit: (t) => { written[written.length - 1] += t; },
          call: continuationCall({ model, max_tokens: outputBudget(maxTokens), ...thinkingPolicy(), ...(usePremium && effort ? { output_config: { effort } } : {}), system, messages: conversation }, false),
        });
        continuations += more.continued;
        writeStop = more.stop ?? writeStop;
      }
      // §٢ — the tools-removed write is the round that finished this answer, so its state is the
      // answer's state. It runs whenever the tool loop did not end on prose, which is exactly the
      // set of turns whose earlier `tool_use` state would otherwise be reported as the finish.
      //
      // UNCONDITIONAL, as on `origin/main`. V2 guarded it, and although the guard could not fire
      // with the flag off — `terminalWriteAdded` was only ever set on the streaming path — the
      // condition existed only to serve a call that no longer exists.
      deliveredStop = writeStop;
    } catch (error) {
      // E6. The last call failed too, so there is no model text at all. The turn does NOT throw:
      // it falls through with an empty proposal, and the reviewer's last rung — an explicit
      // Arabic sentence saying nothing usable arrived — is what the reader receives. A thrown
      // turn here is the empty bubble with extra steps.
      terminalWriteMs = Date.now() - writeStartedAt;
      failure = `provider_error_write:${String(error?.status || '')}:${String(error?.message || error)}`;
      ctx.degraded.push(failure);
      noteProviderFailure('write', error);
    }
    // NAME THE REAL CAUSE. `rounds_exhausted` on a turn that ran out of CLOCK sent the reader's
    // telemetry looking at MAX_TOOL_ROUNDS, which was not what stopped it — and the merge round
    // found two more turns wearing the same wrong label: a round whose provider call FAILED (E5),
    // and a round that stopped normally but emitted no text block (E4, the FREE_BRAIN_EMPTY
    // shape). Three causes reach this write and each is called by its own name; the fourth,
    // `terminal_write_after_tool_text`, named V2's extra call and is gone with it.
    ctx.degraded.push(
      deadlineHit ? 'deadline_write'
        : toolPhaseFailed ? 'write_after_tool_phase_failure'
          : rounds >= MAX_TOOL_ROUNDS ? 'rounds_exhausted'
            : 'write_after_empty_first_answer',
    );
  }

  // ── COLLECT EVERYTHING, DELIVER WHAT IS AN ANSWER (§٢) ─────────────────────
  // The join is untouched: `written` still holds every round's prose in order, and the lost-text
  // repair still stands. The filter is applied HERE, at the delivery boundary, and nowhere near
  // the collection — so a round's prose is dropped for what it SAYS and never for where it was
  // written. `collected` is kept beside it because the telemetry below reports the difference:
  // a filter nobody can see the size of is a filter nobody can check.
  //
  // §٢ (V3) — and the ONE exception is the round the reader already read. `readerOwnsHead` is set
  // only when a unit was ACCEPTED, so a turn that streamed nothing, or whose delivery caller
  // refused the first unit, joins exactly as it does today.
  const collected = readerOwnsHead ? joinRoundTextsHeadPinned(written) : joinRoundTexts(written);
  if (readerOwnsHead) {
    const unpinned = joinRoundTexts(written);
    if (unpinned !== collected) {
      // The size of what the pin kept, on the turn it kept it. A rule whose cost is not in the
      // log is a rule nobody can price later.
      ctx.degraded.push(`head_pin_kept:${collected.length - unpinned.length}`);
    }
  }
  const deliveryNotes = [];
  let answer = deliverableText(collected, deliveryNotes);
  const collectedLength = marksRead(collected).length; // (CC46 K: a mark put back in its form is no announcement dropped)
  if (answer.length !== collectedLength) {
    ctx.degraded.push(`tool_announcement_dropped:${collectedLength - answer.length}`);
  }
  // §١/٣: and the silent half of that number is named line by line.
  for (const note of deliveryNotes) ctx.degraded.push(note);

  const domain = domainOf(ctx.spend, lexicalRoute);
  let citedRefs = collectCited(answer);

  // ق٥٦ §٢ — THE TURN'S ONE REWRITING BUDGET, DECLARED WHERE EVERY DOOR THAT DRAWS ON IT CAN
  // SEE IT. This is the first line at which layer (4)'s own inputs exist — its measurement
  // names this point, «بعد `citedRefs`» — so a budget declared here is in scope for the door
  // that comes after this one as well as for the reject door below.
  //
  // THE CITATION RETRY IMMEDIATELY BELOW DOES NOT DRAW ON IT, BY ORDER AND BY NAME. It keeps
  // `citationRetries` against `MAX_CITATION_RETRIES`, untouched, for the reason stated over
  // `MAX_TURN_REWRITES`.
  const rewriteBudget = createRewriteBudget();

  // ── §٢: ONE WRITING ROUND WHEN A RULING ARRIVES CITING NOTHING ─────────────
  //
  // MEASURED, and it is what decides the shape of this item rather than «search harder». Question
  // 19 of the owner's battery, four passes on ezik.app: THREE came back with `cited: []` and ALL
  // FOUR came back with `retrieved: 4`. The evidence reached the model every time. It did not cite
  // it. So the defect is in the writing, and the repair is a writing round — not a retrieval round,
  // and not a refusal.
  //
  // THE TRIGGER IS THE CONJUNCTION AND NOTHING WIDER: a fiqh-scope answer, `cited` EMPTY, and
  // `retrieved > 0`. An answer with nothing retrieved has nothing to be asked to cite, and asking
  // would only cost a call to be told so. `mixed` is inside the trigger because `mixed` IS a fiqh
  // scope with a live pass beside it (see `domainOf`), and a ruling delivered with zero attribution
  // while four unused rows sit in the table is the same defect whichever way the turn was routed.
  //
  // THE FIVE CONSTRAINTS, EACH WHERE IT IS ENFORCED:
  //   1. ONE ONLY — `citationRetries` against MAX_CITATION_RETRIES, and the block is not a loop.
  //      It does not run a second time even when the retry itself comes back citing nothing.
  //   2. THE TOOL LOOP IS NOT WIDENED — this call is made AFTER the loop, with no `tools` key and
  //      MAX_TOOL_ROUNDS untouched. There is no round for the model to ask for.
  //   3. ZERO EXTRA PAID SEARCH — a consequence of (2) rather than a rule beside it: with no tools
  //      offered there is no Brave call and no `search_live` call to make.
  //   4. STILL EMPTY THE SECOND TIME ⟹ THE FIRST ANSWER GOES OUT AS IT WAS. The retry's text is
  //      adopted ONLY when it actually cites; otherwise `answer` is untouched, and it carries its
  //      usual mark down the same path it would have taken had this block never run. No
  //      withholding, no refusal, and never a substitution by a weaker answer.
  //   5. IT IS NAMED IN `degraded` UNDER ITS OWN NAME. Deliberately NOT folded into
  //      `tool_announcement_dropped`: that counter already counts two classes and its shape is
  //      pinned by a standing assertion, so a third would make an unreadable number unreadable in
  //      a new way. The extra time is a raw number on its own line.
  //
  // AND THE ANSWER HAS TO EXIST BEFORE IT CAN BE MISSING AN ATTRIBUTION. E6 and E7 reach this
  // point with `collected` EMPTY — the write's provider call failed, or no call produced a text
  // block — and an empty answer satisfies «cited is empty» trivially while being no ruling at all.
  // Worse, the retry would then post `{role:'assistant', content: ''}`, which the provider refuses,
  // so the item would spend a call to earn a 400 on the one turn that is already in trouble. The
  // reviewer's explicit last rung is what those exits are for, and this block stays out of them.
  //
  // ── §٤ — AND NONE OF IT RUNS ONCE THE TURN HAS STREAMED ────────────────────
  // Measured in phase two at 37%, 29% and 31.5% of the call, which is not why it is
  // barred here. It is barred because adopting a retry's text after bytes have left
  // REPLACES an answer the reader already has, and that is §٦/١ broken in the plainest
  // way there is. The condition is the turn's own `streamedThisTurn` and not the flag:
  // a turn the flag allowed but the card test withheld never put a byte on the wire and
  // keeps its retry. The suppression is recorded rather than silent.
  let citationRetries = 0;
  const citationRetryNeeded = domain !== 'general' && answer.trim() !== ''
    && citedRefs.length === 0 && table.rows.length > 0;
  // P6 gate, named rather than inferred from control flow: adoption below is unconditional once a
  // retry cites, so a turn that has accepted a reader byte may not enter that replacement path.
  const citationRetryGateOpen = !streamedThisTurn;
  if (citationRetryNeeded && !citationRetryGateOpen) {
    ctx.degraded.push('citation_retry:suppressed_on_stream');
  }
  if (citationRetries < MAX_CITATION_RETRIES
    // §٤ — and none of it on a turn that has already put bytes on the wire. This line is
    // BELOW the ceiling test on purpose: guards/no-empty-answer-guard.cjs M17 rewrites the
    // line above it by regex to prove the item cannot become a loop, and a condition
    // inserted in front of it disarms that mutant without failing anything.
    && citationRetryGateOpen
    && citationRetryNeeded) {
    citationRetries += 1;
    const retryStartedAt = Date.now();
    let retryOutcome = 'still_uncited';
    try {
      const payload = await callProvider({
        providerUrl,
        headers,
        signal,
        body: {
          model,
          max_tokens: outputBudget(maxTokens),
          ...thinkingPolicy(),
          ...(usePremium && effort ? { output_config: { effort } } : {}),
          system,
          // The model's own prose is replayed as the assistant turn it was, so what it is being
          // asked to do is rewrite THAT — not answer the question a second time from scratch.
          // `conversation` already holds every tool_use turn and every tool_result batch, so the
          // evidence the note refers to as «أعلاه» really is above it.
          messages: [
            ...conversation,
            { role: 'assistant', content: collected || answer },
            { role: 'user', content: CITATION_RETRY_NOTE },
          ],
          // NO `tools` KEY. Constraint (2) and (3) are this absence and not a check somewhere else.
          stream: false,
        },
      });
      modelCalls += 1;
      // `rounds + 2` and never `rounds + 1`: the tools-removed write above already used that
      // number when it ran, and two rows with one ordinal is a ledger that cannot be read.
      ledgerRow(rounds + 2, payload, 'cite-retry', Date.now() - retryStartedAt);
      const retryAnswer = deliverableText(joinRoundTexts([textOf(payload.content)]));
      const retryRefs = collectCited(retryAnswer);
      // ── A RETRY IS ADOPTED ONLY WHEN IT FINISHED ──────────────────────────
      // MEASURED on the preview log of 21 September (T7): rounds `tool 920` · `tool 202` ·
      // `end_turn 588` · `cite-retry refusal 688`. The retry carried two citations, so it was
      // adopted, and the reader received it cut mid-word («أنتوضأ م») in place of the whole
      // 588-character answer that had ended on `end_turn`. Citing is not finishing. A retry
      // whose `stop_reason` is anything but `end_turn` — `refusal`, `max_tokens`, anything — is
      // discarded, the answer in hand goes out exactly as constraint (4) sends an uncited one,
      // and the rejection is named with the stop that caused it.
      const retryStop = payload.stop_reason ?? null;
      // The outer test stays on its own line: guards/no-empty-answer-guard.cjs M19 rewrites exactly
      // `if (retryRefs.length) {` to prove an uncited retry cannot be adopted.
      if (retryRefs.length) {
        if (retryStop !== 'end_turn') {
          retryOutcome = `CITE_RETRY_REJECTED_STOP:${retryStop}`;
          console.warn('[free-brain] CITE_RETRY_REJECTED_STOP', JSON.stringify({ stop_reason: retryStop, cited: retryRefs.length }));
        } else {
          answer = retryAnswer;
          citedRefs = retryRefs;
          // §٢ — INSIDE the adoption branch and nowhere else. A retry that is not adopted leaves no
          // word of its text with the reader, so its finish state is a fact about a discarded draft.
          deliveredStop = payload.stop_reason ?? null;
          retryOutcome = `cited:${retryRefs.length}`;
        }
      }
    } catch (error) {
      // A failed retry is not a failed turn. The first answer is already in hand and is what the
      // reader receives; `failure` is NOT set, because the turn did not fail — an extra, optional
      // call did, and conflating the two would make an upstream blip look like a broken answer.
      retryOutcome = `error:${String(error?.status || '')}:${String(error?.message || error)}`;
    }
    ctx.degraded.push(`citation_retry:${retryOutcome}`);
    ctx.degraded.push(`citation_retry_ms:${Date.now() - retryStartedAt}`);
  }

  // ITEM C3 (axis row 5) -- 2026-10-15 brain-line: AFTER THE CITATION ROUND, NO RULING WITHOUT A SOURCE. The
  // sentences that state a ruling with no [[n]] of a cited row leave the draft here, before the review sees it;
  // when no sourced ruling is left the turn says so (`notCovered`), and api/ask.js ends the answer with the one
  // server-owned not-covered sentence and the search offer. A turn that has already put bytes on the wire is not
  // rewritten (the same bar as the citation retry above, §٤).
  // ITEM C4 (2) -- 2026-10-15 brain-line: the writer's «المصدر:» lines go before anything reads the draft.
  let draftBeforeRemovals = null; // CC33 O1: the reply as its writer wrote it, before any rule below removes from it
  if (!streamedThisTurn) {
    answer = cleanDanglingOpeningConnective(answer);
    draftBeforeRemovals = answer;
    const beforeLines = answer;
    answer = withoutModelSourceLines(answer);
    if (answer !== beforeLines) ctx.degraded.push('model_source_line_removed');
    const beforeRemovedPerson = answer;
    const removedPersonAttributions = withoutRemovedPersonAttributions(answer, ctx.question);
    answer = removedPersonAttributions.text;
    if (answer !== beforeRemovedPerson) {
      citedRefs = collectCited(answer);
      ctx.degraded.push('removed_person_attribution_removed:' + removedPersonAttributions.removed);
    }
    // ITEM C5 -- 2026-10-15 brain-line: a sentence naming a book the turn did not retrieve goes whole.
    const beforeBooks = answer;
    answer = withoutUnretrievedBooks(answer, table.rows).text;
    if (answer !== beforeBooks) { citedRefs = collectCited(answer); ctx.degraded.push('unretrieved_book_removed'); }
  }
  let notCovered = false;
  if (domain !== 'general' && !streamedThisTurn) {
    const sourcing = withoutUnsourcedRulings(answer, citedRefs);
    if (sourcing.removed > 0) {
      answer = sourcing.text;
      citedRefs = collectCited(answer);
      ctx.degraded.push(`unsourced_ruling_removed:${sourcing.removed}`);
    }
    notCovered = sourcing.notCovered;
  }
  // CC24 C10: on a turn held to sources, what is left is read statement by statement: one no mark of a cited row covers does not go out.
  // The reader's own text (a turn of work) is never read so. It acts only where a mark of a cited row still stands in what is left: a reply
  // that cites no row at all is not emptied here -- it goes whole to the seat that asks whether any source shows (api/ask.js), which withholds
  // it and writes the not-found line as it always did (an empty answer in this loop means other things: a lost turn, a reviewer's verdict).
  if (holdStatements === true && !taskTurn && !streamedThisTurn) {
    const stated = citedRefs.length ? withoutUnsourcedStatements(answer, citedRefs) : { removed: 0, text: answer };
    if (stated.removed > 0 && collectCited(stated.text).some((ref) => citedRefs.includes(ref))) {
      answer = stated.text;
      citedRefs = collectCited(answer);
      ctx.degraded.push(`unsourced_statement_removed:${stated.removed}`);
    }
  }
  // CC33 O1 (2026-12-23): THE HEADS OF WHAT IS LEFT. MEASURED (CC33-evidence/O0a-OLDER-ROAD-45916fb8.txt; LIVE18 message 10): the reply's first line was
  // removed as a statement with no source and the next line opened the reply on a fa welded to a sentence the reader never saw -- the rule that
  // removed it hands the next sentence to a closed list of whole words, and where the removed statement was a line of its own what that list
  // returned was not kept. After every rule above has removed what it removes, the reply is read against the reply its writer wrote: a head
  // (the first prose, and the first prose under each heading) that was not the head there is cleaned -- lib/opening-conjunction.js
  // cleanHeadsAfterRemoval; a head the writer wrote as the head is byte for byte. Never on the reader's own text (a turn of work), never on a
  // turn that has put bytes on the wire. O3: the count goes to the turn's line (api/ask.js).
  let headsCleaned = 0;
  if (cleanHeads === true && !taskTurn && !streamedThisTurn && draftBeforeRemovals !== null && answer !== draftBeforeRemovals) {
    const headed = cleanHeadsAfterRemoval(draftBeforeRemovals, answer, { question: ctx.question });
    if (headed.cleaned > 0) { answer = headed.text; headsCleaned = headed.cleaned; }
  }
  // CC46 F4: where nothing of the draft may stand it is left as it is -- an empty answer means other things in this loop -- and the seat that closes the
  // turn (api/ask.js estateTurn) sends the server's table alone.
  if (typeof besideShares === 'function' && !streamedThisTurn) {
    const kept = besideShares(answer);
    if (kept.held > 0 && kept.text.trim() !== '') { answer = kept.text; citedRefs = collectCited(answer); ctx.degraded.push(`beside_shares_held:${kept.held}`); }
  }

  // ── THE CARD FOLLOWS THE CITATION (§٣) ─────────────────────────────────────
  // WHAT THE REVIEWER IS GIVEN is every row the PROPOSAL cited: it is judging that proposal, and
  // evidence withheld from it is evidence it cannot credit a sentence with. That input is
  // unchanged. What moved is the CARD LIST, which is now decided below, after the review.
  let proposedRows = citedRefs.map((ref) => table.byRef(ref)).filter(Boolean);
  let readerText = stripCitations(answer);

  // ── §١: THE KHILAF SIGNAL, PRODUCED FROM THE EVIDENCE THE ANSWER RESTED ON ─
  // `proposedRows` and not `table.rows`: the count is about what the answer actually leaned on,
  // not about everything retrieval happened to return. See `khilafSignal`.
  let khilaf = khilafSignal(proposedRows);

  // ── §٢ (C): DID THE ANSWER FINISH? ─────────────────────────────────────────
  // The name is `truncated` and it is the contract with Codex, letter for letter.
  // ITEM O-3 (brain35, 2026-11-06): a turn stopped by its own deadline is cut, whatever the last stop said.
  const truncated = turnDeadlineHit ? true : truncatedFrom(deliveredStop);

  // ── THE ONE CALL TO BRANCH ب (§٧) ──────────────────────────────────────────
  let reviewed = await reviewAnswer({
    // E75 — FIRST, because it is the only field on this call that says WHO the answer was
    // supposed to be about. Everything below it says what the answer is made of.
    requestedIdentity,
    text: readerText,
    evidence: proposedRows.map(reviewerEvidence),
    domain,
    mode,
    // §١ — the two names are literal and are the contract with branch ب. `null` is «I do not
    // know» and is never to be read as `false`.
    khilafFromOpinions: khilaf.khilafFromOpinions,
    opinionCount: khilaf.opinionCount,
    // §٢ (C) — the third signal, crossing at the same seam and under the same discipline.
    truncated,
    // ITEM A-1 (brain35, 2026-11-06): the question's topic, so the legacy path's khilaf tail obeys the same gate as BW2's.
    topic: classifyTopic(String(ctx.question || '')),
    // ITEM 35-D3 (brain35-3 X12; FIX-2 request 1): the question's subject, so the legacy path counts khilaf parties on it too (F6)
    subjectTerms: subjectTermsOf(ctx.question),
  });
  // البند ٣٦ — A SENTENCE THE HOLD CORRECTED ON ITS WAY OUT IS ON THE READER'S SCREEN CORRECTED.
  // The review above read the model's own words, so its text still carries the sentence as it
  // was written; the corrected bytes replace it here, before any door reads the text, so every
  // later comparison against the emitted prefix is made against what the reader actually has.
  if (streamResult && streamResult.acceptedRawPrefix !== streamResult.acceptedPrefix
    && !String(reviewed.text || '').startsWith(streamResult.acceptedPrefix)) {
    if (String(reviewed.text || '').startsWith(streamResult.acceptedRawPrefix)) {
      reviewed = { ...reviewed, text: streamResult.acceptedPrefix
        + String(reviewed.text).slice(streamResult.acceptedRawPrefix.length) };
    } else {
      ctx.degraded.push('ascription_hold:final_text_diverged');
    }
  }

  // ── ق٥٥ §٣ — THE REJECT DOOR. THE GUARD RULES, AND IT DOES NOT EDIT ───────
  //
  // THE CONTRACT, LETTER FOR LETTER: «لا يُمَدُّ مقصٌّ في نصٍّ عربيٍّ بعدَ اليوم. للحارسِ مخرَجانِ لا
  // ثالثَ لهما: يقبلُ الجوابَ كما هو، أو يرفضُه فيُعادُ توليدُه. ولا يُسلَّمُ نصٌّ قُصَّ منه شيءٌ ثمّ خِيطَ.»
  // The ruling on lying is NOT weakened by any of this: what changed is the PENALTY and not the
  // verdict. An unsupported attribution was disfigured before, and is rewritten now.
  //
  // WHY A REWRITE AND NOT A REPAIR, MEASURED. On the frozen corpus the reviewer removed 262 spans
  // across 11,083 judged sentences; 123 of them left broken Arabic behind — 46.9%, and the
  // measurement calls that number a FLOOR. 143 of the 262 were taken from the MIDDLE of a sentence
  // and 84 of those ended on a colon whose verb of saying went with the cut, welding reported
  // speech onto whatever came before it. Nothing downstream can rejoin those halves, because the
  // words that would join them were never written. Only the writer of the sentence can write them.
  //
  // THE PRICE, MEASURED, AND IT IS NOT A THIRD OF THE ANSWERS: 223 of 3,000 answers carry at least
  // one cut — 7.4%, one answer in thirteen and a half — and 199 of those 223 (89.2%) carry exactly
  // one. So one rewriting round is the entire remedy in nine cases out of ten.
  //
  // WHAT IT BUYS AND WHAT IT DOES NOT, so nobody reads more into it later. Against the five
  // defects on the owner’s list this door kills ع-٨٥ in its two witnessed faces (an answer that
  // opens mid-sentence, 17 of 3,000; and reported speech welded at the colon, 84 of 262) and ع-٨٨
  // (a name left standing without the verb that attributed it, 6 of 262). It does NOT touch ع-٩٤,
  // ع-١٠٠, ع-٨٧, or ع-٨٥’s third face: each of those either never passes through a cut at all, or
  // would need a TAIL cut or an ANNIHILATED sentence, and the reviewer does neither — 0 of 1,047
  // removals in both shapes.
  //
  // ── THE THREE STRUCTURAL HAZARDS, EACH ANSWERED WHERE IT LIVES ──────────
  //   1. `proposedRows` and `readerText` are derived THIRTEEN LINES ABOVE the reviewer, out of
  //      `citedRefs` and `answer`. A rewrite landing here invalidates both, so both are re-derived
  //      below — with `khilaf` and `truncated`, which hang off them — and `reviewAnswer` is CALLED
  //      AGAIN on the result. A verdict read off a draft that no longer exists is worse than no
  //      verdict at all, because it reads as a clean one.
  //   2. The round-ledger print used to sit above this block. It now sits BELOW it, for exactly
  //      the reason it was moved below the citation retry: `ledgerRow(…, 'reject-retry')` is a
  //      writer of that array, and a printed ledger holding fewer rows than `modelCalls` is the
  //      defect the comment on that statement names by its own witness.
  //   3. `!streamedThisTurn`, and it binds HARDER here than at the citation door. That door only
  //      ever REPLACED text; this one can also WITHHOLD it, and withholding bytes the reader has
  //      already watched arrive is worse than either. `readerUnits` and the stream are decided a
  //      few lines below, so a turn that has streamed keeps its answer and the suppression is
  //      recorded under its own name rather than passing silently.
  //
  // AND THE TRIGGER IS THE VERDICT, NOT A DIFF. `rejectedCount` reads `verdict.counts` — the
  // reviewer’s own tally, per sentence, by name. Comparing the proposal against the reviewed text
  // would count the tags it added and the notices it spliced as cuts too. Nor is the trigger the
  // «did this break the Arabic» test: that test’s own author records it as a FLOOR at 46.9%, so a
  // door hung on it would wave through the breakage the test cannot see.
  let rejectRetries = 0;
  let rejectWithheld = false;
  let truncatedAfterReject = null;
  // ق٥٧ §٤/٢ — set when the rewrite arrived and did not reopen with the emitted bytes.
  let streamHeadFallback = false;
  // ── ق٥٨ §٢ — WHY THIS IS A LIST AND NOT A CHAIN OF FLAGS ────────────────
  //
  // WHAT THE CHAIN COST, in the owner’s words and on his own battery: «رأسٌ سُلِّمَ وحدَه،
  // والقارئُ لم يُخبَرْ» — an answer that stopped at «وقد ثبت عن النبي صلى الله عليه وسلم:» with
  // no «لم يكتملْ» line and no «كمّل» button under it. `truncated` read TWO named booleans, so
  // every exit at this site that neither withheld a prefix nor repaired one handed the reader a
  // shortened answer in silence. MEASURED, before any remedy: of the six exits this site has,
  // two shipped the cut-and-sutured text with `truncated:false` — the door refused because the
  // rejection lay inside the bytes already sent, and the door refused because the turn’s one
  // rewriting call was already spent.
  //
  // SO THE DEFAULT IS INVERTED, WHICH IS THE WHOLE OF THIS ITEM. The question is no longer «is
  // this one of the flags somebody remembered to add to the chain» but «did anything at this
  // site hand the reader less than the model wrote». A new exit added below is covered unless it
  // sets `rejectionRepaired`, and setting that on a turn that was NOT repaired is a lie a reader
  // can see. The one exception is written once, further down, and it is named there.
  const deliveryShortfall = [];
  // The ONLY way out of the default: the door asked for a rewrite, the rewrite came back, it was
  // adopted, and the second review found nothing left to cut. Assigned in exactly one place.
  let rejectionRepaired = false;
  // AND THERE HAS TO BE AN ANSWER BEFORE ANYTHING CAN HAVE BEEN CUT OUT OF IT — the same
  // precondition the citation block above states in its own words, and for a sharper reason here.
  // Exits E6 and E7 arrive with NOTHING: the final write’s provider call threw, or no call ever
  // produced a text block. The reviewer answers those with its explicit last rung, and that rung’s
  // name — `last-resort-no-reliable-text` — is one of the three the trigger reads. So without this
  // line the door would fire on the two exits that have nothing to rewrite, post an empty
  // assistant turn the provider refuses, and then WITHHOLD the reviewer's honest declaration of
  // having no reliable text: an answer replaced by silence because it was already silence.
  //
  // `readerText` and not `answer`, because `readerText` is what the reviewer was actually handed.
  const rejectedFirst = readerText.trim() === '' ? 0 : rejectedCount(reviewed.verdict);
  // ── ق٥٧ §٤ — THE DOOR ON A TURN THAT HAS ALREADY EMITTED BYTES ──────────
  //
  // ق٥٥ §٨/ب CLOSED THIS DOOR ON EVERY STREAMED TURN, and said so: on a round that streamed its
  // bytes the cut-and-sutured text was still delivered, because withholding what the reader has
  // already watched arrive is worse than either. THE ORDER OF ٢٠٢٦-٠٩-٠٦ ITEM (4) LIFTS THAT, and
  // it is right to: the whole of a streamed turn is not sent. What was sent is `emittedPrefix`
  // and nothing else, and a rejection lying AFTER it has not been read by anybody.
  //
  // SO THE GATE IS NARROWED FROM «did this turn stream» TO «was this sentence sent». The
  // boundary is the reviewer's own, read by `firstRejectionIndex` in the coordinates of the very
  // text the units were cut from.
  //
  // AND A REJECTION LYING STRICTLY INSIDE `sent` IS UNFIXABLE, WHICH IS SAID HERE RATHER THAN
  // WORKED AROUND. Those bytes are on the reader's screen. There is no frame in this protocol
  // that withdraws them, no rewrite that can un-send them, and an answer that replaced them
  // would be a second answer written over a first one the reader is still reading. The door does
  // NOT try: it records the shape by name and leaves the turn exactly as ق٥٥ §٨/ب left it.
  const emittedPrefix = streamedThisTurn
    ? String((streamResult && streamResult.acceptedPrefix) || acceptedStreamPrefix || '') : '';
  const rejectionAt = rejectedFirst > 0 ? firstRejectionIndex(reviewed) : -1;
  const rejectionInsideEmitted = streamedThisTurn
    && rejectionAt >= 0 && rejectionAt < emittedPrefix.length;
  // P6, named rather than inferred from control flow, exactly as `citationRetryGateOpen` is.
  const rejectGateOpen = !streamedThisTurn
    || (emittedPrefix !== '' && !rejectionInsideEmitted);
  // ق٥٦ §٢ — AND A DOOR REFUSED BY THE BUDGET SAYS SO. MEASURED: with a second door drawing
  // first, this one is refused and the sutured text ships — and until this line the turn recorded
  // NOTHING about it, because the gate was open and only the money was gone. A budget shared
  // between two doors makes the ORDER they draw in a decision, and a decision nobody can read out
  // of a log is a decision nobody can revisit. Read before the draw, never after: `take` mutates.
  if (rejectedFirst > 0 && rejectGateOpen && rewriteBudget.remaining === 0) {
    ctx.degraded.push(`reject_retry:budget_spent:${rewriteBudget.reasons.join(',')}`);
  }
  if (rejectedFirst > 0 && !rejectGateOpen) {
    ctx.degraded.push(rejectionInsideEmitted
      ? `reject_retry:inside_emitted_bytes:${rejectionAt}/${emittedPrefix.length}`
      : 'reject_retry:suppressed_on_stream');
  }
  // A BLOCK AND NOT A LOOP — and written as its OWN `if` rather than as an arm of the citation
  // block above, because that block’s first line is held by its exact shape, two leading spaces
  // and all, by the mutant at guards/no-empty-answer-guard.cjs:1309. Widening it there would
  // disarm that mutant without failing anything, which is the quietest way to break a guard.
  //
  // ق٥٦ §٢ — AND THE CEILING IS NO LONGER THIS DOOR'S OWN. `rewriteBudget.take` is the turn's
  // one rewriting call, shared with the door that comes after this one, and it is written LAST
  // in this condition because it is a MUTATION: asking for the call before deciding this door
  // wants it would spend the next door's budget on a turn this door never opened. `rejectRetries`
  // survives as this door's own counter for the log, which is the half the order kept distinct.
  if (rejectGateOpen
    && rejectedFirst > 0
    && rewriteBudget.take('reject_retry')) {
    rejectRetries += 1;
    const rejectStartedAt = Date.now();
    let rejectOutcome = 'withheld';
    let rejectPayload = null;
    let rewritten = '';
    try {
      rejectPayload = await callProvider({
        providerUrl,
        headers,
        signal,
        body: {
          model,
          max_tokens: outputBudget(maxTokens),
          ...thinkingPolicy(),
          ...(usePremium && effort ? { output_config: { effort } } : {}),
          system,
          // The model’s own prose is replayed as the assistant turn it was, so what it is asked
          // to do is rewrite THAT — and the list under the note names the spans that were
          // rejected, so it is not left guessing which of its sentences the guard refused.
          messages: [
            ...conversation,
            { role: 'assistant', content: collected || answer },
            {
              role: 'user',
              content: `${REJECT_RETRY_NOTE}\n${rejectedList(reviewed.verdict, reviewed.annotations)}`,
            },
          ],
          // NO `tools` KEY. The same absence as the citation retry above, and for the same
          // reason: this is a writing round, so there is no search here for it to spend.
          stream: false,
        },
      });
      modelCalls += 1;
      // `rounds + 3`: `rounds + 1` belongs to the tools-removed write and `rounds + 2` to
      // `cite-retry`, and two rows sharing one ordinal is a ledger that cannot be read.
      ledgerRow(rounds + 3, rejectPayload, 'reject-retry', Date.now() - rejectStartedAt);
      // ق٥٧ §٤/١ — AND THE HEAD IS PINNED EXACTLY AS `collected` IS PINNED. On a turn that
      // emitted bytes the regenerated tail must REOPEN with them, so the emitted prefix goes in
      // at index 0 and `joinRoundTextsHeadPinned` keeps it there — the same function, the same
      // position and the same reason as the join thirteen hundred lines above: a part the reader
      // already has is not dropped from the join, because dropping it does not undo it.
      //
      // THE PINNED HEAD IS THE REVIEWED, CITATION-STRIPPED FORM, and that is a real limit rather
      // than an oversight: `emittedPrefix` is what the unit stream handed the wire, so the
      // reference numbers that stood in the head are not in it, and `collectCited` below sees
      // only the tail's. It is the honest choice of the two — the bytes the reader owns are the
      // ones that must reopen the answer.
      rewritten = deliverableText(emittedPrefix !== ''
        ? joinRoundTextsHeadPinned([emittedPrefix,
          withoutRestatedHead(emittedPrefix, textOf(rejectPayload.content))])
        : joinRoundTexts([textOf(rejectPayload.content)]));
    } catch (error) {
      rejectOutcome = `error:${String(error?.status || '')}:${String(error?.message || error)}`;
    }

    // HAZARD (1) ANSWERED: everything the first review was given is rebuilt out of the rewrite,
    // and the reviewer is asked again. A second round delivered unreviewed would be a door that
    // rejects a lie and then ships whatever came back in its place, unread.
    // ق٥٥ §١ — AND IT IS ADOPTED ON PROSE, NOT ON BYTES. A rewrite that answered the refusal
    // by deleting its own prose and keeping the card it quoted carries bytes, reviews CLEAN —
    // there is nothing left in it to reject — and ships a shell. That is the exit the owner
    // witnessed, and it is measured: the same driven turn returned a 76-byte answer with zero
    // characters of prose, `truncated:false` and `reject_retry:clean` in the log.
    // ق٥٧ §٤/٢ — AND EVERYTHING BELOW IS BUILT AS A CANDIDATE AND COMMITTED ONLY IF IT HOLDS.
    // `streamPrefixValid` was a note written after the fact, three hundred lines below, about a
    // decision that had already been taken. It is the DECISION now: a rewrite that does not
    // reopen with the bytes the reader already has is not adopted at all. Assigning to `answer`
    // and `reviewed` first and testing afterwards would leave the turn holding the cards, the
    // rows and the verdict of a draft it then refused.
    if (carriesReaderProse(rewritten)) {
      const candidateAnswer = rewritten;
      const candidateRefs = collectCited(candidateAnswer);
      const candidateStop = rejectPayload.stop_reason ?? null;
      const candidateRows = candidateRefs.map((ref) => table.byRef(ref)).filter(Boolean);
      const candidateReaderText = stripCitations(candidateAnswer);
      const candidateKhilaf = khilafSignal(candidateRows);
      const candidateTruncated = truncatedFrom(candidateStop);
      const candidateReviewed = await reviewAnswer({
        requestedIdentity,
        text: candidateReaderText,
        evidence: candidateRows.map(reviewerEvidence),
        domain,
        mode,
        khilafFromOpinions: candidateKhilaf.khilafFromOpinions,
        opinionCount: candidateKhilaf.opinionCount,
        truncated: candidateTruncated,
      });
      // THE CONDITION, AND IT IS THE SAME PREDICATE `streamPrefixValid` HAS ALWAYS BEEN: does the
      // text about to be delivered begin with the text already sent? On a turn that emitted
      // nothing it is vacuously true and this block behaves byte for byte as it did before.
      const rewriteKeepsEmitted = emittedPrefix === ''
        || String(candidateReviewed.text || '').startsWith(emittedPrefix);
      if (rewriteKeepsEmitted) {
        answer = candidateAnswer;
        citedRefs = candidateRefs;
        deliveredStop = candidateStop;
        proposedRows = candidateRows;
        readerText = candidateReaderText;
        khilaf = candidateKhilaf;
        truncatedAfterReject = candidateTruncated;
        reviewed = candidateReviewed;
        const rejectedSecond = rejectedCount(reviewed.verdict);
        rejectOutcome = rejectedSecond === 0 ? 'clean' : `still_cut:${rejectedSecond}`;
        // ق٥٨ §٢ — AND THIS IS THE ONE ASSIGNMENT. Nothing was lost: the sentences the reviewer
        // refused were rewritten, the rewrite was reviewed, and it came back with nothing cut.
        rejectionRepaired = rejectedSecond === 0;
      } else {
        // THE REWRITE LOST THE EMITTED BYTES. It is dropped whole — not spliced, not repaired —
        // and the reader keeps the head he already read, inside the «لم يكتملْ» frame. The size
        // of the draft that was thrown away is a number in the log, because a call the turn paid
        // for and did not use is a cost somebody has to be able to see.
        streamHeadFallback = true;
        rejectOutcome = 'stream_prefix_lost';
        ctx.degraded.push(`reject_retry_prefix_lost:${String(candidateReviewed.text || '').length}`);
      }
    } else if (rewritten.trim() !== '') {
      // THE REWRITE ARRIVED AND SAID NOTHING. It is not adopted and it is not delivered: the
      // first review stands, so the block below takes the prefix from the draft that was
      // actually judged. Named under its own outcome rather than folded into «withheld», because
      // a call that came back empty of prose and a call that never came back cost the same
      // number and mean different things.
      rejectOutcome = 'rewrite_marks_only';
      ctx.degraded.push(`reject_rewrite_marks_only:${rewritten.trim().length}`);
    }

    // ── §٣-ج — THE SECOND ROUND WAS CUT TOO, OR NEVER ARRIVED ─────────────
    //
    // AND THE RULING ON LYING IS NOT WEAKENED HERE EITHER. What is withheld stays withheld: the
    // sentence carrying the unsupported attribution reaches the reader in NO form — not cut, not
    // tagged, not mended. What reaches the reader is what stood BEFORE the point of rejection,
    // whole and untouched, inside the «لم يكتملْ» frame this tree already owns and already draws
    // beside its «كمّل» button. Nothing is stitched to anything: this is a prefix, announced as one.
    //
    // A FAILED CALL LANDS HERE TOO, and that is deliberate and is where this door parts company
    // with the citation retry above it. That block delivers the first answer when its extra call
    // fails, because a ruling that cited nothing is still a true one. Here the first answer IS the
    // cut-and-sutured text ق٥٥ forbids by name, so «the extra call failed» cannot become a licence
    // to ship it.
    if (streamHeadFallback) {
      // ق٥٧ §٤/٢ — THE FALLBACK, STATED AS ITS OWN ARM. What the reader has is what the reader
      // keeps, and he is told it stopped short. This is the one branch that does not consult the
      // second verdict at all: the draft it judged is not being delivered.
      reviewed = { text: emittedPrefix, annotations: reviewed.annotations, verdict: reviewed.verdict };
      rejectWithheld = true;
      ctx.degraded.push(`reject_stream_head_kept:${emittedPrefix.length}`);
    } else if (rejectedCount(reviewed.verdict) > 0) {
      const sound = textBeforeFirstRejection(reviewed);
      // ق٥٥ §١ — AND «FARIGHA» IS MEASURED IN PROSE HERE TOO. A prefix that is all card and all
      // mark is zero in the reader's eye, so it takes the empty-prefix path this door already
      // owns rather than the delivery path: no «لم يكتملْ» line drawn over a shell, no «كمّل»
      // button offered to complete nothing, and api/ask.js's class (ب) apology instead. The size
      // of what was dropped is named in the log, so the drop is priced rather than silent.
      const soundProse = carriesReaderProse(sound);
      if (sound !== '' && !soundProse) ctx.degraded.push(`reject_prefix_marks_only:${sound.length}`);
      let delivered = soundProse ? sound : '';
      // ق٥٧ §٤/٣ — AND A PREFIX MAY NEVER BE SHORTER THAN WHAT WAS SENT. Withholding back past
      // the emitted bytes is not withholding: those bytes are already read, and an answer that
      // no longer begins with them makes the writer close on the head and drop everything after
      // it. The floor is the emitted prefix, and the shortfall is named rather than silent.
      if (emittedPrefix !== '' && !delivered.startsWith(emittedPrefix)) {
        ctx.degraded.push(`reject_prefix_below_emitted:${delivered.length}/${emittedPrefix.length}`);
        delivered = emittedPrefix;
      }
      reviewed = { text: delivered, annotations: reviewed.annotations, verdict: reviewed.verdict };
      // AND NOT «truncated» WHEN THERE IS NOTHING BEFORE THE CUT. 63 of 262 removals fall on the
      // first judged sentence of their answer, and an empty prefix is not a half-written answer —
      // it is no answer. Marking it «لم يكتملْ» would put a «كمّل» button on nothing. It goes out
      // empty instead, and api/ask.js hands the reader the class (ب) line it already owns.
      rejectWithheld = delivered !== '';
      ctx.degraded.push(`reject_withheld:${delivered.length}`);
    }
    ctx.degraded.push(`reject_retry:${rejectOutcome}`);
    ctx.degraded.push(`reject_retry_ms:${Date.now() - rejectStartedAt}`);
  }

  // ── ق٥٨ §٢ — BELOW EVERY EXIT OF THE DOOR, INCLUDING THE ONES IT DOES NOT TAKE ─
  //
  // Written HERE and not inside the block on purpose: the two exits that were silent are the two
  // where the block never ran at all — `rejectGateOpen` false, and the budget already spent. A
  // rule written inside the door can only ever describe the turns the door opened on.
  //
  // AND IT READS `rejectedFirst`, WHICH IS THE REVIEWER’S OWN TALLY. If the reviewer cut a
  // sentence out of this draft and this turn did not get a clean rewrite in its place, then what
  // goes out is less than what the model wrote — whether it goes out as a prefix, as the
  // cut-and-sutured text ق٥٥ forbids, or as the emitted head alone.
  if (rejectedFirst > 0 && !rejectionRepaired) deliveryShortfall.push('reject_unrepaired');

  // ═══ ق٥٦ · ع-٨٧ — THE EMPTY-ANSWER DOOR ═══════════════════════════════════
  //
  // THE CONTRACT, LETTER FOR LETTER: «الخواءُ يُقاسُ بالنثرِ لا بالبايتات … ولا يصلُ القارئَ خاوٍ
  // صامتًا: إمّا يُعادُ الدورُ فيخرجَ بمضمون، وإمّا يُخبَرُ القارئُ بلفظٍ صريحٍ أنّه لم يُثمِرْ.
  // والصمتُ ممنوع.»
  //
  // WHERE IT IS AND WHY EXACTLY HERE. Layer (4)'s own measurement names the earliest point at
  // which its first two inputs exist — «بعد citedRefs» — and the budget above was declared there
  // for this door. But the emptiness that reaches the READER cannot be judged there: the
  // «فهمٌ لا فتوى» notice and the honesty tags are welded on by the REVIEWER, and the owner's
  // witness is a frame made of exactly those. So the judgement is taken on `reviewed.text`, which
  // is the text the delivery is built from, and the door sits below every exit of the reject door
  // for the same reason ق٥٨ §٢'s first leg does: a rule written inside a door can only describe
  // the turns that door opened on.
  //
  // AND THE ORDER OF THE TWO DRAWS IS A DECISION, WHICH ق٥٧'s REPORT LEFT TO THIS ITEM BY NAME.
  // THE REJECT DOOR DRAWS FIRST, and it is written first for that reason and not by accident: its
  // failure is an unsupported attribution reaching the reader, and «لا يكذب» is the first line of
  // this layer's contract, above «لا يخرجُ فارغًا». A void is a bad answer; a lie is a wrong one.
  // When that order costs THIS door its call, the refusal is recorded under its own name rather
  // than passing as silence — the same rule ق٥٦ §٢ wrote for the door above.
  //
  // ONE BUDGET AND NOT TWO. `rewriteBudget.take` is written LAST in the condition below because it
  // is a MUTATION, exactly as it is at the reject door: a door that asks for the call before it
  // has decided it wants one has already spent it.
  // THE READER'S OWN QUESTION, READ FROM THE CALLER'S ARRAY AND NEVER FROM `conversation`.
  // MEASURED, and it is why this line is written this way: after one tool round `conversation`
  // ends with a {role:"user"} turn whose content is the tool_result BLOCKS, so `lastUserText`
  // returns the empty string and the ask leg goes silently off on exactly the turns that searched.
  // Driven before the fix: the same hollow answer fired the door with no tools and did not fire it
  // with one search round. `messages` is the caller's array and the loop never appends to it.
  const readerAsked = lastUserText(messages);
  let emptyRetries = 0;
  let hollow = hollowAnswerReason(reviewed.text, readerAsked);
  if (hollow) {
    ctx.degraded.push(`empty_answer:${hollow}:${foldWs(String(reviewed.text || '')).length}`);
  }
  // §٤/٤ — «وما وصلَ القارئَ لا يُستَرَدّ». On a turn that emitted bytes the rewrite is APPENDED to
  // them and never put in their place: the emitted prefix goes in at index 0, `withoutRestatedHead`
  // keeps the tail from saying it again, and adoption below is conditional on the delivered text
  // still opening with those bytes. A streamed turn holding NO accepted prefix has nothing to pin
  // a rewrite to, so this door does not open on it at all.
  const emptyGateOpen = !streamedThisTurn || emittedPrefix !== '';
  // AND THERE HAS TO BE A DRAFT BEFORE IT CAN BE REWRITTEN — the same precondition the two doors
  // above state in their own words. E6 and E7 arrive with nothing; posting an empty assistant turn
  // earns a 400 on the one turn that is already in trouble.
  const emptyDraft = String(collected || answer || '');
  if (hollow && !emptyGateOpen) {
    ctx.degraded.push('empty_retry:suppressed_on_stream');
  } else if (hollow && emptyDraft.trim() === '') {
    ctx.degraded.push('empty_retry:nothing_to_rewrite');
  } else if (hollow && rewriteBudget.remaining === 0) {
    // Read BEFORE the draw, never after: `take` mutates. This is the shape ق٥٨ §٢ measured on a
    // twin and closed «قبلَ أن يُفتَح» — it is open now, and this is the door that opened it.
    ctx.degraded.push(`empty_retry:budget_spent:${rewriteBudget.reasons.join(',')}`);
  }
  if (hollow
    && emptyGateOpen
    && emptyDraft.trim() !== ''
    && rewriteBudget.take('empty_retry')) {
    emptyRetries += 1;
    const emptyStartedAt = Date.now();
    let emptyOutcome = 'no_rewrite';
    try {
      const emptyPayload = await callProvider({
        providerUrl,
        headers,
        signal,
        body: {
          model,
          max_tokens: outputBudget(maxTokens),
          ...thinkingPolicy(),
          ...(usePremium && effort ? { output_config: { effort } } : {}),
          system,
          // The model's own draft is replayed as the assistant turn it was, so what it is asked to
          // do is put the missing content INTO that — not answer from scratch, which is the clause
          // that cost the reader a doubled head on ٢٠٢٦-٠٩-٠٦ and is absent from this note by name.
          messages: [
            ...conversation,
            { role: 'assistant', content: emptyDraft },
            { role: 'user', content: EMPTY_RETRY_NOTE },
          ],
          // NO `tools` KEY. The same absence as the two doors above and for the same reason: this
          // is a writing round, so there is no search here for it to spend.
          stream: false,
        },
      });
      modelCalls += 1;
      // `rounds + 4`: the tools-removed write took `rounds + 1`, `cite-retry` took `rounds + 2` and
      // `reject-retry` took `rounds + 3`. Two rows sharing one ordinal is a ledger nobody can read.
      ledgerRow(rounds + 4, emptyPayload, 'empty-retry', Date.now() - emptyStartedAt);
      const rebuilt = deliverableText(emittedPrefix !== ''
        ? joinRoundTextsHeadPinned([emittedPrefix,
          withoutRestatedHead(emittedPrefix, textOf(emptyPayload.content))])
        : joinRoundTexts([textOf(emptyPayload.content)]));
      if (rebuilt.trim() === '') {
        emptyOutcome = 'rewrite_empty';
      } else {
        // EVERYTHING THE FIRST REVIEW WAS GIVEN IS REBUILT OUT OF THE REWRITE, and the reviewer is
        // asked again — the same hazard the reject door answers above, and the same answer. A
        // second draft delivered unreviewed would be a door that refuses a void and then ships
        // whatever came back in its place, unread.
        const candidateAnswer = rebuilt;
        const candidateRefs = collectCited(candidateAnswer);
        const candidateStop = emptyPayload.stop_reason ?? null;
        const candidateRows = candidateRefs.map((ref) => table.byRef(ref)).filter(Boolean);
        const candidateReaderText = stripCitations(candidateAnswer);
        const candidateKhilaf = khilafSignal(candidateRows);
        const candidateTruncated = truncatedFrom(candidateStop);
        const candidateReviewed = await reviewAnswer({
          requestedIdentity,
          text: candidateReaderText,
          evidence: candidateRows.map(reviewerEvidence),
          domain,
          mode,
          khilafFromOpinions: candidateKhilaf.khilafFromOpinions,
          opinionCount: candidateKhilaf.opinionCount,
          truncated: candidateTruncated,
        });
        // THE THREE CONDITIONS OF ADOPTION, EACH NAMED, AND ALL READ OFF THE CANDIDATE BEFORE ONE
        // FIELD IS ASSIGNED:
        //   1. it keeps the bytes the reader already has — §٤/٤, «ألحِقْ ولا تستبدلْ»;
        //   2. it is no longer hollow by the same measure that judged the first draft;
        //   3. the reviewer cut NOTHING out of it. The reject door's budget is spent by now, so a
        //      rewrite carrying a fresh unsupported attribution could not be sent back — and
        //      shipping a lie to repair a void trades this layer's third line for its first.
        const keepsEmitted = emittedPrefix === ''
          || String(candidateReviewed.text || '').startsWith(emittedPrefix);
        const stillHollow = hollowAnswerReason(candidateReviewed.text, readerAsked);
        const candidateCuts = rejectedCount(candidateReviewed.verdict);
        // [111-roots-55] — 4. and it does not say itself twice (see `restatesItself`).
        const saysItselfTwice = restatesItself(candidateReviewed.text) >= RESTATED_LINES_REFUSED;
        if (keepsEmitted && stillHollow === '' && candidateCuts === 0 && !saysItselfTwice) {
          answer = candidateAnswer;
          citedRefs = candidateRefs;
          deliveredStop = candidateStop;
          proposedRows = candidateRows;
          readerText = candidateReaderText;
          khilaf = candidateKhilaf;
          // The finish state of the draft that is actually being delivered. The field is named for
          // the site and not for the door: a second draft adopted HERE is the one the reader gets.
          truncatedAfterReject = candidateTruncated;
          reviewed = candidateReviewed;
          hollow = '';
          emptyOutcome = 'filled';
        } else if (!keepsEmitted) {
          emptyOutcome = 'stream_prefix_lost';
          ctx.degraded.push(`empty_retry_prefix_lost:${String(candidateReviewed.text || '').length}`);
        } else if (candidateCuts > 0) {
          emptyOutcome = `rewrite_cut:${candidateCuts}`;
        } else if (saysItselfTwice) {
          emptyOutcome = 'rewrite_restates_itself';
        } else {
          emptyOutcome = `still_${stillHollow}`;
        }
      }
    } catch (error) {
      emptyOutcome = `error:${String(error?.status || '')}:${String(error?.message || error)}`;
    }
    ctx.degraded.push(`empty_retry:${emptyOutcome}`);
    ctx.degraded.push(`empty_retry_ms:${Date.now() - emptyStartedAt}`);
  }

  // ── §٤/٢ — AND WHAT IS STILL HOLLOW DOES NOT REACH THE READER IN SILENCE ──
  //
  // TWO ARMS, AND THE LINE BETWEEN THEM IS «هل بقيَ للقارئِ نثرٌ؟» — never «is the classifier
  // confident». What the reader lost has to be weighed against what a wrong judgement would cost
  // him, and the two are not the same size on the two sides of that line:
  //
  //   `no_prose` ON A TURN THAT SENT NOTHING — the delivery goes out EMPTY, and api/ask.js hands
  //   the reader the line it already owns: «تعذَّر توليدُ الجوابِ الآن. أعِدْ إرسالَ سؤالِك». That
  //   is the explicit word §٤/٢ asks for, it is the `technical` reading §٢/٤ names, and it costs
  //   the client nothing — no sixth bucket, no new frame, no byte in app.jsx. Nothing is thrown
  //   away here that a reader could have read: this arm fires only when there was no sentence.
  //
  //   EVERYTHING ELSE — the answer is KEPT and the reader is TOLD. `deliveryShortfall` is ق٥٨ §٢'s
  //   own list, so «لم يكتملْ» is drawn and the «كمّل» button appears beside it, by the rule that
  //   already exists rather than by a second flag bolted on. This is the arm the owner's witness
  //   takes: a hollow answer with prose in it is not blanked, because a measure that is wrong once
  //   in a hundred turns must not be able to delete an answer, and because §٤/٤ forbids withdrawing
  //   bytes the reader may already have on his screen.
  if (hollow) {
    if (hollow === 'no_prose' && !streamedThisTurn) {
      ctx.degraded.push(`empty_answer_withheld:${foldWs(String(reviewed.text || '')).length}`);
      reviewed = { text: '', annotations: reviewed.annotations, verdict: reviewed.verdict };
    } else {
      deliveryShortfall.push(`answer_without_substance:${hollow}`);
    }
  }
  // ═══ البند ٣٦ · الباب (ب) — THE ASCRIPTION DOOR ═══════════════════════════
  //
  // THE CONTRACT, IN THE OWNER'S WORDS OF ١٥ سبتمبر: «حارسٌ يمنعُ الصنفَ المقيسَ وحدَه — لا توسيعُ
  // مراجعَ على كلِّ جواب.» What it refuses is ONE measured shape and nothing else: a run of words
  // sitting in the prose under an ascription that names the Prophet ﷺ, and the SAME run sitting
  // inside a TAGGED matn in the SAME answer under an ascription that names somebody else. The rule
  // is lib/prophet-ascription.js, carried across from guards/prophet-ascription-guard.cjs byte for
  // byte, and everything it cannot see it still cannot see from here — the untagged travel of the
  // very same matn included, by that guard's section D and by design.
  //
  // MEASURED IN PRODUCTION ٢٠٢٦-٠٩-١٢, round four of five, on «ما هدي النبي صلى الله عليه وسلم في
  // يومه وليلته؟»: the prose wrote «وكان ينام نصف الليل، ويقوم ثلثه، وينام سدسه» of the Prophet ﷺ,
  // and the block quoted directly beneath it said «أحب الصلاة إلى الله صلاة داود عليه السلام». The
  // reader was handed another man's description as a report about him. Every word was true of
  // somebody; the answer moved it.
  //
  // ── WHERE IT SITS, AND WHY NOT ONE LINE LOWER ─────────────────────────────
  //
  // ABOVE `judgedForDelivery`, which is deliberate and is the difference between a sentence
  // withheld and a reader told his answer stopped short. ق٥٨ §٢'s second leg measures the text
  // this turn judged deliverable against what actually goes out, and anything below that snapshot
  // that shortens the answer raises `delivered_below_judged` — the «لم يكتملْ» frame and the
  // «كمّل» button beside it. THAT BUTTON IS THE WRONG ANSWER HERE: it invites the model to write
  // the refused sentence again. What this door rewrites is not a piece the reader is owed in its
  // first form; it is a piece he must not be given as it stood. So the correction happens above the
  // snapshot, is priced in `ctx.degraded` under its own name, and does not travel as a shortfall.
  //
  // AND BELOW BOTH REWRITING DOORS, which is the same rule ق٥٦ wrote for the empty-answer door
  // and not a new one: a door that draws before another has decided spends a call the other may
  // need, and the order of the draws is a decision somebody has to be able to read out of a log.
  //
  // ── THE THREE CONSTRAINTS, EACH ANSWERED WHERE IT LIVES ───────────────────
  //
  //   ١ · ONE REGENERATION, AND THEN THE SENTENCE IS CORRECTED IN PLACE. `rewriteBudget` is the
  //     turn's one rewriting call and `MAX_TURN_REWRITES` is 1, so «إعادةُ توليدٍ واحدةٌ» is enforced
  //     by the budget and not by a counter this door keeps. WHEN A DOOR ABOVE HAS ALREADY SPENT IT
  //     this door gets none, and it goes straight to the correction. The refusal is recorded rather
  //     than passing as silence. (Until ١٦ سبتمبر this step DROPPED the sentence; the owner turned it
  //     round: «ولا تختفي جملةٌ من الجوابِ ألبتّة».)
  //
  //   ٢ · NEVER AN EMPTY SCREEN, AND NOW NEVER A MISSING SENTENCE. Nothing is taken out of the
  //     answer on any exit. The sentence is either rewritten to the man its matn named, or — when no
  //     actor or slot can be read off the text — delivered UNCHANGED with `ascription_uncorrected`
  //     in the log. «الصمتُ عطبٌ أسوأُ من عطبِ النسبة.»
  //
  //   ٣ · ONE SWITCH, AND A DETECTOR THAT FAILS OPEN. `PROPHET_ASCRIPTION_BLOCK=off` takes the
  //     whole door down with one environment write and no deploy. And every line below runs inside
  //     ONE try/catch whose catch does nothing but name the failure: «وإن تعطَّلَ الكشفُ نفسُه
  //     يمرُّ الجوابُ كما هو — فشلٌ مفتوحٌ لا مغلق». A rule that throws must not be able to cost a
  //     reader his answer, because the rule is the new thing here and the answer is not.
  //
  // ── AND A TURN THAT CATCHES NOTHING IS BYTE-IDENTICAL TO THE TURN BEFORE THIS ITEM ────────
  //
  // Nothing is pushed to `ctx.degraded` on a clean read and no field is assigned, which is stated
  // here because it is the thing §٦/٢ has to be able to check: «وغيرُ الصنفِ يمرُّ سليمًا» is not
  // «is mostly unaffected», it is «the same array and the same string».
  let ascriptionRetries = 0;
  const ascriptionSwitch = prophetAscriptionDecision();
  if (!ascriptionSwitch.enabled) {
    // Only when somebody TURNED IT OFF. The default-on path says nothing, so the ordinary turn's
    // telemetry is unchanged by this item.
    ctx.degraded.push(`ascription:off:${ascriptionSwitch.reason}`);
  } else {
    const ascriptionStartedAt = Date.now();
    let ascriptionOutcome = '';
    try {
      // BORROWED, NOT COPIED — lib/output-reviewer.js:838 is the only place in this tree that says
      // which spellings name him, and the two names below are the aliases it lends the definition
      // out under. See the note at the foot of that file before renaming either.
      // ITEM D1-A (136) -- 2026-10-15 brain-line: a matn quoted in the prose with no <hadith> tag is a matn too.
      const ascriptionOpts = { frame: prophetFrame, namesTheProphet: frameNamesProphet, untaggedQuotesAreMatns: true };
      let located = locateStolenAscriptions(reviewed.text, ascriptionOpts);
      if (located.length) {
        ascriptionOutcome = 'caught';
        ctx.degraded.push(`ascription_caught:${located.length}`);
        // THE BYTES THE READER ALREADY HAS ARE NOT WITHDRAWN, and this door does not try. The
        // rule is the tree's own — ق٥٧ §٤ states it for the reject door in the same words — and it
        // binds harder here, because this door WITHHOLDS rather than replaces. A finding lying
        // inside the emitted prefix is on the reader's screen; there is no frame in this protocol
        // that takes it back, and a second answer written over a first one he is still reading is
        // worse than the defect. It is recorded by name and the turn is left alone.
        if (emittedPrefix !== '' && located.some((one) => one.start < emittedPrefix.length)) {
          ascriptionOutcome = 'inside_emitted_bytes';
        } else {
          if (rewriteBudget.remaining === 0) {
            // Read BEFORE the draw, never after: `take` mutates. A door refused by a budget two
            // other doors also draw on says so, or the ORDER of the draws becomes a decision
            // nobody can revisit.
            ctx.degraded.push(`ascription_retry:budget_spent:${rewriteBudget.reasons.join(',')}`);
          }
          if (rewriteBudget.take('ascription_retry')) {
            ascriptionRetries += 1;
            const rewriteStartedAt = Date.now();
            let rewriteOutcome = 'no_rewrite';
            const rewritePayload = await callProvider({
              providerUrl,
              headers,
              signal,
              body: {
                model,
                max_tokens: outputBudget(maxTokens),
                ...thinkingPolicy(),
                ...(usePremium && effort ? { output_config: { effort } } : {}),
                system,
                // The model's own prose is replayed as the assistant turn it was, so what it is
                // asked to do is rewrite THAT — and the list under the note quotes the runs that
                // were caught and names who the matn ascribed each one to, so it is not left
                // guessing which of its sentences moved a description.
                messages: [
                  ...conversation,
                  { role: 'assistant', content: collected || answer },
                  { role: 'user', content: `${ASCRIPTION_RETRY_NOTE}\n${ascriptionList(located)}` },
                ],
                // NO `tools` KEY. The same absence as the three doors above and for the same
                // reason: this is a writing round, so there is no search here for it to spend.
                stream: false,
              },
            });
            modelCalls += 1;
            // `rounds + 5`: the tools-removed write took `rounds + 1`, `cite-retry` `rounds + 2`,
            // `reject-retry` `rounds + 3` and `empty-retry` `rounds + 4`. Two rows sharing one
            // ordinal is a ledger nobody can read.
            ledgerRow(rounds + 5, rewritePayload, 'ascription-retry', Date.now() - rewriteStartedAt);
            const rewritten = deliverableText(emittedPrefix !== ''
              ? joinRoundTextsHeadPinned([emittedPrefix,
                withoutRestatedHead(emittedPrefix, textOf(rewritePayload.content))])
              : joinRoundTexts([textOf(rewritePayload.content)]));
            if (carriesReaderProse(rewritten)) {
              // EVERYTHING THE FIRST REVIEW WAS GIVEN IS REBUILT OUT OF THE REWRITE, and the
              // reviewer is asked again — the same hazard the two doors above answer, and the same
              // answer. A second draft delivered unreviewed would be a door that refuses a stolen
              // ascription and then ships whatever came back in its place, unread.
              const candidateAnswer = rewritten;
              const candidateRefs = collectCited(candidateAnswer);
              const candidateStop = rewritePayload.stop_reason ?? null;
              const candidateRows = candidateRefs.map((ref) => table.byRef(ref)).filter(Boolean);
              const candidateReaderText = stripCitations(candidateAnswer);
              const candidateKhilaf = khilafSignal(candidateRows);
              const candidateTruncated = truncatedFrom(candidateStop);
              const candidateReviewed = await reviewAnswer({
                requestedIdentity,
                text: candidateReaderText,
                evidence: candidateRows.map(reviewerEvidence),
                domain,
                mode,
                khilafFromOpinions: candidateKhilaf.khilafFromOpinions,
                opinionCount: candidateKhilaf.opinionCount,
                truncated: candidateTruncated,
              });
              // THE THREE CONDITIONS OF ADOPTION, ALL READ OFF THE CANDIDATE BEFORE ONE FIELD IS
              // ASSIGNED — the shape ق٥٧ §٤/٢ settled for this file:
              //   1. it keeps the bytes the reader already has;
              //   2. the reviewer cut NOTHING out of it. The two rewriting doors above are past
              //      and the budget is spent, so a rewrite carrying a fresh unsupported
              //      attribution could not be sent back, and shipping a lie to repair a moved
              //      ascription trades one of this layer's lines for another;
              //   3. it no longer moves anybody's description — asked of the candidate's OWN
              //      reviewed text, which is what would be delivered.
              const keepsEmitted = emittedPrefix === ''
                || String(candidateReviewed.text || '').startsWith(emittedPrefix);
              const candidateCuts = rejectedCount(candidateReviewed.verdict);
              const candidateLocated = locateStolenAscriptions(candidateReviewed.text, ascriptionOpts);
              if (keepsEmitted && candidateCuts === 0 && candidateLocated.length === 0) {
                answer = candidateAnswer;
                citedRefs = candidateRefs;
                deliveredStop = candidateStop;
                proposedRows = candidateRows;
                readerText = candidateReaderText;
                khilaf = candidateKhilaf;
                truncatedAfterReject = candidateTruncated;
                reviewed = candidateReviewed;
                located = [];
                rewriteOutcome = 'repaired';
              } else if (!keepsEmitted) {
                rewriteOutcome = 'stream_prefix_lost';
              } else if (candidateCuts > 0) {
                rewriteOutcome = `rewrite_cut:${candidateCuts}`;
              } else {
                rewriteOutcome = `still_caught:${candidateLocated.length}`;
              }
            } else if (rewritten.trim() !== '') {
              // THE REWRITE ARRIVED AND SAID NOTHING. Not adopted and not delivered: the first
              // draft stands and the correction below takes it from there. Named under its own outcome
              // rather than folded into «no_rewrite», because a call that came back empty of prose
              // and a call that never came back cost the same number and mean different things.
              rewriteOutcome = 'rewrite_marks_only';
            }
            ctx.degraded.push(`ascription_retry:${rewriteOutcome}`);
            ctx.degraded.push(`ascription_retry_ms:${Date.now() - rewriteStartedAt}`);
            ascriptionOutcome = rewriteOutcome === 'repaired' ? 'repaired' : 'still_caught';
          }
          // ── البند ٣٦ · الإصلاحُ الضيّق · (ج) — CORRECTED IN PLACE, AND NOTHING IS TAKEN OUT ──
          //
          // THIS WAS A DROP, AND THE OWNER TURNED IT ROUND ON ١٦ سبتمبر: «ولا تختفي جملةٌ من الجوابِ
          // ألبتّة». The sentence stays where it stood and its ascription is rewritten to the man the
          // matn named — see `correctedAscriptions`. A correction is ADOPTED only if the rule no
          // longer fires on the corrected answer; otherwise, and whenever no actor or slot can be read
          // off the text, the sentence goes out AS IT WAS and the log says so by name.
          if (located.length) {
            const correction = correctedAscriptions(reviewed.text, located, ascriptionOpts);
            const stillCaught = correction.corrected > 0
              ? locateStolenAscriptions(correction.text, ascriptionOpts).length
              : located.length;
            if (correction.corrected > 0 && stillCaught === 0) {
              reviewed = {
                text: correction.text, annotations: reviewed.annotations, verdict: reviewed.verdict,
              };
              ctx.degraded.push(`ascription_corrected:${correction.corrected}`
                + `:${String(reviewed.text || '').length}`);
              ascriptionOutcome = ascriptionRetries > 0 ? 'corrected_after_retry' : 'corrected';
            } else {
              const why = correction.left.length
                ? correction.left.join(',')
                : `still_caught:${stillCaught}`;
              ctx.degraded.push(`ascription_uncorrected:${located.length}:${why}`);
              ascriptionOutcome = 'kept_uncorrected';
            }
          }
        }
      }
    } catch (error) {
      // §٥/٣ القيد ٣ — FAIL OPEN, AND SAY SO. Not one character of `reviewed` has been assigned
      // outside the adoption block above, so an answer whose detection threw is the answer the
      // turn already had. This catch exists so a rule added today cannot cost a reader the answer
      // he would have received yesterday.
      ascriptionOutcome = `detector_error:${String(error?.message || error)}`;
      ctx.degraded.push(`ascription_error:${String(error?.message || error)}`);
    }
    if (ascriptionOutcome) {
      ctx.degraded.push(`ascription:${ascriptionOutcome}`);
      ctx.degraded.push(`ascription_ms:${Date.now() - ascriptionStartedAt}`);
    }
  }

  // ── ق٥٨ §٢ — AND THE SECOND LEG, WHICH IS WHAT MAKES THIS A DEFAULT AND NOT A LIST ─
  //
  // The line above answers «did the reviewer cut something nobody rewrote». It cannot answer
  // «did anything BELOW this line shorten what goes out», and a rule that could not would be a
  // list of remembered exits wearing a different name. So the text this turn has judged
  // deliverable is measured HERE, and what actually goes out is measured against it.
  //
  // MEASURED THE WAY `deliveredText` IS BUILT, so an ordinary turn scores exactly zero: the
  // orphan reference numbers that line drops are dropped here too, and the whitespace both
  // sides fold is folded on both sides. What is left is prose the reader lost.
  // B4: identity introductions carry no fiqh-disagreement tail. Their units
  // are held by the handler; normalize here before delivery measurements so
  // the handler remains a consumer of the reviewer's result, without importing it.
  if (removedIdentity) {
    const tail = String(REVIEW_KHILAF_TAIL || '').trim();
    if (tail) {
      const identityText = String(reviewed.text || '').split(tail).join('').trim();
      // A malformed tail-only write is an error, not a biography. Preserve the
      // reviewer's existing nonempty last resort without inventing any facts.
      if (identityText) reviewed = { ...reviewed, text: identityText };
      else {
        reviewed = await reviewAnswer({ text: '', evidence: [], domain: 'general', mode });
        ctx.degraded.push('removed_identity_tail_only');
      }
    }
  }
  const judgedForDelivery = foldWs(dropOrphanRefNumbers(String(reviewed.text || '')));

  // Emitted from HERE and not from api/ask.js, which is outside this round’s ownership. One line,
  // one JSON array, so the platform log can be read without a parser.
  //
  // AND EMITTED AFTER EVERY RETRY, WHICH IS THE WHOLE OF THIS ITEM. Printed above the §٢ block the
  // line was serialised before `ledgerRow(rounds + 2, …, 'cite-retry')` had run, so the retry’s row
  // was counted in `out.roundLedger` and appeared in the platform log NEVER. The witness is the
  // `mnjgt` call: `modelCalls: 4` beside a printed ledger of three rows.
  //
  // ق٥٥ MOVED IT AGAIN, FOR THE SAME REASON AND NOT A NEW ONE. `ledgerRow(rounds + 3, …,
  // 'reject-retry')` is now the last writer of this array, so the first position from which the
  // printed ledger and the returned one are the same ledger is BELOW the reject door. The rule
  // this statement enforces is one sentence long and has not changed: the number of rows printed
  // is the number of provider calls the turn paid for.
  //
  // NOTHING ELSE MOVED. The tool loop is not widened and its logic is untouched: this is one
  // statement’s position and no other change.
  console.log('[free-brain/round-ledger]', JSON.stringify(roundLedger));

  // ── ق٥٧ §٤/٣ — WHAT WOULD BE DELIVERED, JUDGED BEFORE IT IS DELIVERED ─────
  const streamedPrefix = String(streamResult?.acceptedPrefix || '');
  const proposedDelivery = dropOrphanRefNumbers(reviewed.text) || reviewed.text;
  // The judgement is kept as it was, BEFORE any repair, because a field that reports the repair
  // instead of the fault is a field that can never see the fault again.
  const streamPrefixValid = !streamedThisTurn
    || (streamedPrefix !== '' && proposedDelivery.startsWith(streamedPrefix));
  if (!streamPrefixValid) {
    ctx.degraded.push('stream_violation:emitted-not-a-prefix');
  }
  // ── ق٥٧ §٤/٣ — AND THE NOTE IS NO LONGER THE WHOLE ANSWER TO IT ─────────
  //
  // WHAT THE NOTE ALONE COST. api/ask.js's finish() appends the remainder only when the sealed
  // text still starts with what it sent; on anything else it writes one `console.warn` and ends
  // the stream. So a delivered text that had lost the emitted prefix cost the reader THE WHOLE
  // TAIL — every byte after the head — and the only trace was a warning line in a platform log,
  // with no `<incomplete/>`, no «كمّل» button and nothing said to the reader at all.
  //
  // THE ARM IS CLOSED FROM THIS SIDE, WHICH IS THE ONLY SIDE THIS ITEM MAY TOUCH. What is
  // delivered is forced to begin with what was sent, so `sealed.startsWith(sent)` cannot be
  // false and the warn arm is unreachable rather than merely rare. The reader keeps the head,
  // and is TOLD it stopped short instead of being left to wonder — `truncated` below reads this
  // flag exactly as it reads a withholding.
  const streamPrefixRepaired = !streamPrefixValid && streamedPrefix !== '';
  if (streamPrefixRepaired) {
    // ق٥٨ §٢ — the delivery was cut back to the emitted bytes, so the reader is told, by the
    // same rule and not by a second clause bolted onto the flag below.
    deliveryShortfall.push('stream_prefix_repaired');
    ctx.degraded.push(`stream_prefix_repaired:${proposedDelivery.length}/${streamedPrefix.length}`);
    reviewed = { text: streamedPrefix, annotations: reviewed.annotations, verdict: reviewed.verdict };
  }

  // ── AND NOW THE CARDS, FROM THE TEXT THAT IS ACTUALLY BEING HANDED OVER ────
  // Order is the DELIVERED order, not the proposal's: `api/ask.js` caps the list at MAX_SOURCES,
  // and the cards the reader's own prose reaches first are the ones that survive that cap.
  // The `||` keeps E7's invariant intact: the reviewer guarantees a non-empty string, and removing
  // reference numbers from it must not be the one thing that reintroduces the empty bubble.
  //
  // THIS STATEMENT IS HELD BY ITS EXACT TEXT by the M9 mutant at
  // guards/no-empty-answer-guard.cjs:665. The ق٥٧ §٤/٣ repair above rewrites `reviewed` rather
  // than this line, so the one derivation of the delivered text is still the one derivation, and
  // that mutant still finds its seam.
  // ITEM 35-D2 R5 (brain35-2 F2): the asked roles and schools are checked after release on this path as on the before-writing
  // path's. The ledger's sentences go after the reviewed text here -- after the stream-prefix repair above (the emitted bytes
  // stay a prefix) and before the one derivation of the delivered text below, which guards hold by its exact text.
  reviewed = { ...reviewed, text: appendCompletionLedger(reviewed.text, ctx.question) }; // ITEM 35-D2 R5 (brain35-2 F2)
  const deliveredText = dropOrphanRefNumbers(reviewed.text) || reviewed.text;
  // ق٥٨ §٢ — the second leg, closed here against the snapshot taken below the door. Anything at
  // all between the two that shortened what goes out is caught by the measurement, named or not.
  if (foldWs(deliveredText).length < judgedForDelivery.length) {
    deliveryShortfall.push('delivered_below_judged');
  }
  // ── ق٥٨ §٢ — THE FLAG, AND THE ONE EXCEPTION THAT IS ALLOWED TO SILENCE IT ─
  //
  // ق٥٥ §١ AND `F4`: an EMPTY delivery is not an answer that stopped short, it is no answer. A
  // «لم يكتملْ» line drawn over nothing puts a «كمّل» button on nothing, and api/ask.js already
  // owns the class (ب) apology for that turn. This is the ONLY exception, it is written once,
  // and the log says when it was taken — a silence nobody can read is a silence nobody revisits.
  const readerIsToldItStoppedShort = deliveryShortfall.length > 0 && deliveredText.trim() !== '';
  if (deliveryShortfall.length > 0) {
    ctx.degraded.push(`delivery_short:${deliveryShortfall.join(',')}`
      + (readerIsToldItStoppedShort ? '' : ':not_told_because_nothing_was_delivered'));
  }
  const terminalWriteLedger = [...roundLedger].reverse().find((row) => row.phase === 'write') || null;
  const readerUnits = unitsForDelivery({
    streaming: streamRoundEligible ? streaming : { enabled: false },
    readerText, deliveredText, domain, mode, khilaf, truncated,
    evidence: proposedRows.map(reviewerEvidence), degraded: ctx.degraded,
  });
  const deliveredFolded = foldWs(deliveredText);
  const surviving = citedRefs
    .map((ref) => ({ ref, anchor: citationAnchor(answer, ref) }))
    // An anchor too short to identify is not evidence that the sentence is gone. See ANCHOR_MIN.
    .filter((entry) => !entry.anchor || deliveredFolded.includes(entry.anchor))
    .map((entry) => ({ ...entry, at: entry.anchor ? deliveredFolded.indexOf(entry.anchor) : Number.MAX_SAFE_INTEGER }))
    .sort((a, b) => a.at - b.at);
  const cited = surviving.map((entry) => table.byRef(entry.ref)).filter(Boolean);
  // ITEM C4 (axis row 9) -- 2026-10-15 brain-line: each cited encyclopedia row says whether the delivered text
  // holds a sentence its own text supports; encyclopediaTail() reads it, so the tail stands on support.
  markEncyclopediaSupport(cited, deliveredText);
  if (cited.length !== proposedRows.length) {
    ctx.degraded.push(`cards_after_review:${proposedRows.length}->${cited.length}`);
  }

  // ── S1/§١/٥ — THE THIRD EVENT, AND IT IS COUNTED HERE FOR A REASON ────────
  // `cited` and not `proposedRows`: a row the draft cited and the reviewer then removed from the
  // delivered text was not used by the answer anybody read, and counting it would report a reach
  // this feature did not have. The other two events were counted where they happened, at the
  // call. All three move only when something occurred.
  storedInjection.cited = cited.filter((row) => injectedRefs.has(row.ref)).length;
  console.log('[stored-injection]', JSON.stringify(storedInjection));

  return {
    text: deliveredText,
    // P5 §٣ — the ordered prefixes of `text` that may go on the wire as they stand. Empty
    // whenever the flag is off or the prefix check declined, and the caller treats empty as
    // «deliver in one piece», so this field can never shorten an answer.
    readerUnits,
    streamedThisTurn,
    streamedPrefix,
    streamPrefixValid,
    // ITEM C3 -- 2026-10-15 brain-line: a non-general draft stated rulings and none sourced is left.
    notCovered,
    // ق٥٧ §٤/٣ — whether the delivery was cut back to the emitted bytes to keep that promise.
    // `streamPrefixValid` says what was judged; this says what was done about it.
    streamPrefixRepaired,
    streamRoundEligible,
    readerOwnsHead,
    terminalWriteMs,
    terminalWriteUsage: terminalWriteLedger ? {
      outTokens: terminalWriteLedger.outTokens,
      inTokens: terminalWriteLedger.inTokens,
      cacheWriteTokens: terminalWriteLedger.cacheWriteTokens,
      cacheReadTokens: terminalWriteLedger.cacheReadTokens,
    } : null,
    streamViolations: Array.isArray(streamResult?.violations)
      ? streamResult.violations : [],
    // ITEM O1 (91) -- 2026-10-15 brain-line: handed to the answer's record by api/ask.js.
    streamCounts: streamResult && streamResult.counts ? streamResult.counts : null,
    // ITEM O2 (32) -- 2026-10-15 brain-line: continuation calls made (lib/continuation.js); to the answer's record.
    continuations,
    // The rows the unit stream's takhrij lock read. api/ask.js adds them to the seal's pages.
    streamTakhrijRows,
    verdict: reviewed.verdict,
    annotations: reviewed.annotations,
    cited,
    evidence: table.rows,
    domain,
    // S1/§١/٥ — returned as well as logged, so a caller and a guard can read the same three
    // numbers the platform log prints rather than each deriving its own.
    storedInjection,
    // §١ — returned so the platform log can report what was sent to the reviewer. A signal that
    // only the reviewer ever sees is a signal nobody can check after the fact.
    khilafFromOpinions: khilaf.khilafFromOpinions,
    opinionCount: khilaf.opinionCount,
    // §٢ (C) — true | false | null. Returned so api/ask.js can tell the reader, and so the
    // platform log records what the reviewer was told rather than what anyone assumed.
    //
    // ق٥٥ §٣-ج — AND `true` WHEN THE DOOR WITHHELD. An answer whose tail was refused for an
    // unsupported attribution really is an answer that stopped before its end, so it wears the
    // marker this field already drives and the reader gets the «لم يكتملْ» line and the «كمّل»
    // button that were built for it. `truncatedAfterReject` is `null` on every turn the door did
    // not open, so this reads exactly as it did before on all of them.
    //
    // ق٥٧ §٤/٣ — AND `true` WHEN THE DELIVERY WAS CUT BACK TO THE EMITTED BYTES, for the same
    // reason: an answer whose tail was dropped to keep the reader's head really did stop short.
    //
    // ق٥٨ §٢ — AND THE TWO CLAUSES ABOVE ARE NO LONGER WHAT THIS LINE READS. They were a chain
    // of two named booleans, so an exit at this site that set neither went out silent, and two
    // of the six did. `readerIsToldItStoppedShort` is the default the other way round: the turn
    // says it stopped short unless the rejection was repaired and nothing below the door
    // shortened the delivery. The ONE exception — an empty delivery is no answer, not a short
    // one — is written and named where that constant is built, and it is the only one.
    truncated: readerIsToldItStoppedShort ? true : (truncatedAfterReject ?? truncated),
    // The raw finish state beside the derived flag. A boolean nobody can trace back to a
    // `stop_reason` is a boolean nobody can check, and this is the one field that makes the
    // «derived from the text» mutant visible in a log rather than only in a guard.
    deliveredStop,
    rounds,
    // §٢ — 0 or 1, never more. Returned so the cost of the item is readable as a number beside the
    // model-call count it moved, rather than inferred from a string in `degraded`.
    citationRetries,
    // ق٥٥ §٣ — the same two numbers for the reject door, and for the same reason. `rejectRetries`
    // is 0 or 1 and never more; `rejectWithheld` says whether this turn handed the reader a
    // prefix under the «لم يكتملْ» frame instead of the answer it drafted. A door whose cost and
    // whose refusals can only be read out of a log line is a door nobody can price.
    rejectRetries,
    rejectWithheld,
    // CC26 K (2026-12-20): what the reviewer struck in a GENERAL answer that went out as reviewed, the sound sentences beside it kept
    // (`keptWithStruck`): { actions, sentences, sound }. Read from the verdict of the text that is delivered; null on every other turn,
    // on a turn that delivered nothing, and where the delivery was cut back to the bytes already sent.
    reviewKept: keepsSound && deliveredText.trim() !== '' && !streamPrefixRepaired ? keptWithStruck(reviewed.verdict) : null,
    // ق٥٦ · ع-٨٧ — 0 or 1, never more, and drawn from the SAME budget as the two above. A door
    // whose cost can only be read out of a log line is a door nobody can price.
    emptyRetries,
    // ق٥٦ §٢ — the turn's ONE rewriting budget, returned as its state and not as a boolean: the
    // ceiling, what was spent, what is left, and the reason each draw was taken under. This is
    // the field the door that comes after this one reads before it asks for a call, and it is
    // what makes «two doors, one extra call» a number a guard can assert instead of a story.
    rewriteBudget: {
      max: rewriteBudget.max,
      spent: rewriteBudget.spent,
      remaining: rewriteBudget.remaining,
      reasons: rewriteBudget.reasons,
    },
    modelCalls,
    // ٢/٣ (LIVE_WORLD_V2) — WHAT THE LIVE TOOL DID THIS TURN, for the print contract in
    // api/ask.js and for nothing else. `liveNumber` is true when ANY `search_live` call this turn
    // was asking for a moving number, and `sources` are the pages those calls returned — the
    // vocabulary an answer is allowed to name when it quotes a figure. Both are computed from the
    // calls that actually happened, so a turn that never reached the tool reports false and an
    // empty list rather than an absence the caller has to interpret.
    live: {
      calls: ctx.liveCalls.length,
      liveNumber: ctx.liveCalls.some((call) => call.liveNumber === true),
      sources: ctx.liveCalls.flatMap((call) => call.sources),
    },
    spend: ctx.spend,
    degraded: ctx.degraded,
    headsCleaned, // CC33 O3
    roundLedger,
    failure,
    // ORDER A2 item 8: the failed provider calls of this turn, each `call:status:type` (never the provider's message)
    providerFailures: providerFailed,
    injectionMarkers: ctx.injectionMarkers,
    elapsedMs: Date.now() - startedAt,
  };
}

/**
 * ── THE SHAPE THE REVIEWER READS (merge §٢/٣) ───────────────────────────────
 *
 * The reviewer's world is the evidence of THIS turn and nothing else, and it reads that evidence
 * through `evidenceView` — a fixed set of field names, each with a fixed list of accepted aliases.
 * A row that arrives under a name outside that list is not rejected; it is silently INVISIBLE,
 * which is worse. So the normalisation is written out here, one field per line, rather than left
 * to the accident of what the tool layer happens to call things:
 *
 *   id       ← `<scholarId>:<recordId>` for a corpus fatwa, else the URL, else the table `ref`.
 *              This is the second of the two channels `officialSourceFor` accepts: a corpus record
 *              proves whose shelf it came off even when the URL host says nothing.
 *   title    ← the row's title, verbatim.
 *   url      ← the row's URL. Empty for the Kuwaiti encyclopedia, which has no page, and that is
 *              a real state the reviewer handles rather than a gap to paper over.
 *   scholar  ← the PUBLISHER. For a corpus fatwa this is the roster's own scholar name
 *              (lib/fatwa-service.js sets `publisher: scholar.name`), which is exactly the string
 *              the authority registry is derived from.
 *   snippet  ← the retrieved material. Carries the published question AND answer for a fatwa, so
 *              `supportsSentence` is matching a claim against the fatwa's own words.
 *   date     ← the RETRIEVAL date stamped in ./tools.js. Never presented as a publication date.
 *
 * PREVIOUS TURNS CANNOT REACH IT. The table is created inside `runFreeBrainTurn` and dies with it,
 * so «دليل الدورة» is scoped by construction and not by a reset anybody has to remember to run.
 * `cited` narrows it once more: the rows the FINISHED text actually cited, not everything retrieval
 * returned.
 */
/**
 * ── ع-٦: TWO CARDS FOR ONE PAGE, AND WHY THE TAG COULD NEVER HAVE CAUGHT IT ──
 *
 * MEASURED: the fold used to compare the whole `<source …>…</source>` STRING, which carries the
 * href AND the title. Two retrieval angles that land on one page — one via `www.`, one without,
 * or one with the trailing slash the site's own canonical link omits — arrive with different
 * titles from different referrers, so the two tags differ in two places and the fold saw two
 * pages. The reader got the same fatwa twice and lost a slot a distinct source could have had.
 * THE TITLE IS NOT IDENTITY; the page is.
 *
 * SO THE KEY IS THE CANONICAL URL, folded by `canonicalCardUrl` — the twin of the handler's own
 * `canonicalKey`, so the selection the reader sees folds exactly what the handler folds.
 *
 * AND A BROKEN URL NEVER COSTS A CARD. A key of '' means «this URL did not parse» and not «this
 * is the empty page»: every unparseable URL would fold into every other one and the second card
 * of a reply would vanish. So an empty key falls back to the tag comparison that stood before
 * this item — the old rule, kept for exactly the rows the new rule cannot speak about. It is
 * also the rule a builder that returns no `url` at all gets.
 *
 * @param {Array<string>} keys  canonical URLs of the cards already kept, in kept order
 * @param {Array<string>} tags  their tags, same order — the fallback when a key is ''
 */
function foldsIntoDelivered(keys, tags, key, tag) {
  return key ? keys.includes(key) : tags.includes(tag);
}

/**
 * ── §١: THE CEILING IS THE SAME CEILING (XC-07) ─────────────────────────────
 *
 * `MAX_SOURCES = 3` has been in api/ask.js since it was written, and the free branch was the one
 * path that never read it: the card list was `out.cited.map(...).filter(Boolean)` with no `slice`
 * and no limit, and `registerOwnedCards` only removes duplicates. Every cited row with a usable
 * URL became a card, however many there were. MEASURED: four cards in three answers of the second
 * set, and five on question 17 of the 17 August production battery.
 *
 * THE CHOICE AT THE CEILING IS NOT ARBITRARY. `cited` arrives ordered by first appearance in the
 * text the reader is about to read (see the tail of `runFreeBrainTurn`), so the pages the reader's
 * own prose reaches FIRST are the ones that survive the cut.
 *
 * DEDUPLICATION RUNS BEFORE THE CUT, not after. Two citations of one page cost one slot, not two —
 * capping first and deduplicating afterwards would let a repeated source silently evict a distinct
 * one and hand the reader two cards where three were available.
 *
 * IT LIVES HERE AND NOT INLINE IN api/ask.js SO THAT IT CAN BE KILLED. A rule written inside a
 * Vercel handler cannot be driven by a mutant without loading the whole request path; the same
 * rule as a pure function is one line for guards/no-empty-answer-guard.cjs to mutate. `max` and
 * `buildTag` are passed IN rather than imported, so MAX_SOURCES stays the single constant it is
 * and URL safety stays where `buildSourceTag` already enforces it.
 *
 * @param {Array<object>} cited  rows in delivered-text order
 * @param {number} max           api/ask.js's MAX_SOURCES
 * @param {(row: object) => ({tag: string}|null)} buildTag  api/ask.js's card builder
 */
export function pickReaderCards(cited, max, buildTag) {
  const out = [];
  const keys = [];
  const tags = [];
  for (const row of Array.isArray(cited) ? cited : []) {
    if (out.length >= max) break;
    const card = row && row.url ? buildTag(row) : null;
    const key = card && card.url ? canonicalCardUrl(card.url) : '';
    if (card && card.tag && !foldsIntoDelivered(keys, tags, key, card.tag)) { keys.push(key); tags.push(card.tag); out.push(card); }
  }
  return out;
}

/** The one place the library tool's own row kind is written down on this side of the seam. */
const LIB_BOOK_KIND = 'lib_book';

/**
 * ── ع-٤٩: A BOOK IS NOT A PAGE, AND IT WAS REACHING THE READER AS NOTHING ───
 *
 * MEASURED, 1 September 2026: `lib_book` existed in exactly one file in the whole tree
 * (./tools.js), appeared ZERO times in app.js and app.jsx, and the preview log for one day held
 * `search_library` ×9 and `lib_book` ×7. So the tool was called, the tool succeeded, the atoms
 * reached the answer — and there was no card builder in the server and no renderer in the client.
 * The quotation dissolved into prose and the reply was then stamped «معرفةٌ مستقرة غير منقولة».
 *
 * WHY `pickReaderCards` COULD NEVER HAVE DONE IT. That loop selects `row.url ? buildTag(row)`,
 * and a book atom carries `url: ''` ON PURPOSE — the row is attribution, not a link a reader can
 * open (./tools.js says so at the head of `runLibrary`). A book row was therefore not a candidate
 * there and never will be; this is the same shape of silent loss §٣ found for the encyclopedia,
 * and it gets its own selection rather than a relaxation of that one.
 *
 * IT COSTS NO PAGE SLOT, for the reason the encyclopedia footer costs none: `MAX_SOURCES` is a
 * ceiling on external PAGES a reply may display, and a book chip displays no page. The cap passed
 * in is its own, applied over book rows alone.
 *
 * THE SELECTION IS THE NARROWEST ONE THE CODE CAN EXPRESS: `cited` is the rows the DELIVERED text
 * actually cited, in delivered order — not everything the library returned.
 *
 * @param {Array<object>} cited  rows in delivered-text order — the same array pickReaderCards gets
 * @param {number} max          the ceiling on book chips in one reply
 * @param {(row: object) => ({tag: string}|null)} buildCard  api/ask.js's book-card builder
 */
// ── AA-53: THE SAME BOOK, THREE TIMES, AND ONE SENTENCE READ TWICE ──────────
//
// THE RECORDED SYMPTOM. The reader asks about one matter, the library returns three atoms of ONE
// book, and the reply carries three chips — same title, same author, three different places. Worse:
// a passage the corpus cut at a page boundary comes back as two atoms whose text OVERLAPS, so the
// reader opens two chips and reads the same sentence twice under two page numbers.
//
// NOTHING GROUPED THEM AND NOTHING COULD. The evidence table de-duplicates on `url`
// (./tools.js `createEvidenceTable`) and a book row carries `url: ''` BY DESIGN, so that guard is
// falsy and never fires: three atoms are three rows with three refs. The only other filter on this
// path was `!out.some((item) => item.tag === card.tag)` below — whole-tag identity — and two chips
// differing by one `ref=` attribute are not identical tags. So both nets were open.
//
// THE MERGE KEY IS THE BOOK'S NAME AND ITS AUTHOR, and that is a measurement and not a preference:
// the service sends SEVENTEEN hit fields and `book_id` is not one of them — lib/lib-source-card.js
// says so in its own words at the head of HIT_FIELDS. `recordId` is «lib:<atom_id>», which is per
// ATOM, and `subject_id` never reaches the row at all. Title+author is the whole of the identity
// this tree holds, so it is what the grouping uses.
//
// ── TWO RULES BIND THE STITCH, AND THEY PULL AGAINST EACH OTHER ─────────────
//
//   NO PLACE IS LOST. Two slices that are two genuine passages leave the card naming BOTH places.
//   The recorded example is one book found at ص١٤٧-١٥٠ and again at ص٢٠٧-٢٠٨: a merge that keeps
//   one and drops the other has failed, not passed.
//
//   NO TEXT IS LOST TO OVER-STITCHING. Two slices that merely share a phrase are NOT one passage,
//   and welding them would delete a real sentence from the reader's screen for good. So a stitch is
//   refused unless the evidence is structural, and the direction of the unknown is «show it twice»,
//   never «delete it».
//
// THE OVERLAP IS MEASURED, NEVER ASSUMED. `overlapChars` finds the LONGEST run that is a suffix of
// one slice and a prefix of the other; no fixed cut size is written down anywhere here, because the
// corpus does not cut at a fixed size. That suffix/prefix shape is itself the first discriminator: a
// phrase two separate passages happen to share sits in the MIDDLE of at least one of them, and a
// boundary split is the one case where the same run is at one slice's end and the other's start.
//
// AND THE PAGES ARE THE SECOND, STRONGER ONE. A passage broken at a page boundary has its halves on
// pages that touch — same volume, overlapping or consecutive. Two passages at ص١٤٧-١٥٠ and
// ص٢٠٧-٢٠٨ do not touch, so they are NEVER stitched, whatever their wording does. That is why the
// negative case in guards/lib-book-contract-guard.cjs shares a phrase deliberately: the wording
// alone must not be enough to weld two places into one.
//
// WHEN THERE ARE NO PAGES TO ASK. A non-citable atom carries no page at all (lib/lib-service.js
// drops volume and pages unless the service called the page citable, and ./tools.js drops them
// again when the numbering is automatic), so the page test cannot be run and only the shape is
// left. There the stitch needs a floor, and the floor is set above every common Arabic formula that
// could end one passage and open another — «والله أعلم» is 10 characters and «صلى الله عليه وسلم»
// is 18 — so that a shared closing cannot pass for a cut passage.
const BOOK_BLIND_STITCH_MIN = 40;

// The book's own identity, and null when the row cannot name a book — such a row builds no card
// (api/ask.js `buildBookTag` refuses one without a title), and grouping two anonymous rows together
// would be inventing an identity the wire never sent.
function bookKeyOf(row) {
  const title = String(row.bookTitle || '').trim();
  if (!title) return null;
  // NUL and not a space: a separator that can occur inside either half would make
  // «الكتاب الكبير» with no author and «الكتاب» by «الكبير» one book.
  return title + '\u0000' + String(row.author || '').trim();
}

// The row's place as NUMBERS, or null when it has none. Read off `locatorSpan`, which ./tools.js
// carries beside the printed locator for exactly this question; the printed string is never taken
// apart here, for the reason that file states.
function bookSpanOf(row) {
  const span = row && row.locatorSpan;
  if (!span) return null;
  const from = Number(span.pageStart);
  if (!Number.isFinite(from) || from <= 0) return null;
  const to = Number(span.pageEnd || span.pageStart);
  return { volume: String(span.volume || ''), from, to: Number.isFinite(to) && to >= from ? to : from };
}

// Touching means the same volume and page ranges that overlap or run consecutively. The `+ 1` is
// the page boundary itself: a passage cut at the foot of ص١٥٠ continues at the head of ص١٥١.
function bookSpansTouch(a, b) {
  if (!a || !b || a.volume !== b.volume) return false;
  return b.from <= a.to + 1 && a.from <= b.to + 1;
}

/** The longest run that is a suffix of `head` AND a prefix of `tail`. Zero when there is none. */
function overlapChars(head, tail) {
  const max = Math.min(head.length, tail.length);
  for (let n = max; n > 0; n -= 1) {
    if (head.endsWith(tail.slice(0, n))) return n;
  }
  return 0;
}

// Which side the slice joins on, and by how much — or null for «these are two passages». Both
// directions are tried because `cited` is in the order the ANSWER named the refs, which is not the
// order the pages run in: the second half of a passage can be cited first.
function bookStitch(passage, text, span) {
  if (!passage.text || !text) return null;
  const paged = !!(passage.span && span);
  if (paged && !bookSpansTouch(passage.span, span)) return null;
  const after = overlapChars(passage.text, text);
  const before = overlapChars(text, passage.text);
  const floor = paged ? 1 : BOOK_BLIND_STITCH_MIN;
  if (after >= before && after >= floor) return { side: 'after', n: after };
  if (before >= floor) return { side: 'before', n: before };
  return null;
}

// One slice into a book's list of passages: stitched onto the first passage it continues, or a new
// passage of its own. A slice wholly contained in a passage already there appends NOTHING — its
// overlap is its own whole length — and still contributes its place to the union.
function absorbBookRow(passages, row) {
  const text = String(row.text || '');
  const span = bookSpanOf(row);
  for (const passage of passages) {
    const joint = bookStitch(passage, text, span);
    if (!joint) continue;
    if (joint.side === 'after') passage.text += text.slice(joint.n);
    else passage.text = text.slice(0, text.length - joint.n) + passage.text;
    if (passage.span && span) {
      const union = {
        volume: passage.span.volume,
        from: Math.min(passage.span.from, span.from),
        to: Math.max(passage.span.to, span.to),
      };
      passage.span = union;
      // Re-printed by ./tools.js's own renderer, so a merged place is spelled exactly the way an
      // unmerged one is. A second composer here would be a second spelling of one place.
      passage.locatorText = renderBookLocator({
        volume: union.volume, pageStart: String(union.from), pageEnd: String(union.to),
      });
    } else if (!passage.locatorText) passage.locatorText = String(row.locator || '');
    return;
  }
  passages.push({ text, span, locatorText: String(row.locator || '') });
}

// The row the card is built from. For a book cited ONCE this is that row, place for place and byte
// for byte — `locatorText` is its own `locator` string, untouched — so the single-slice case cannot
// be changed by the merge existing.
function mergedBookRow(group) {
  const places = [];
  for (const passage of group.passages) {
    if (passage.locatorText && !places.includes(passage.locatorText)) places.push(passage.locatorText);
  }
  return {
    ...group.row,
    // Two genuine passages of one book are two paragraphs of one quotation. Nothing is welded
    // between them: no locator, no ellipsis, no word this file wrote. api/ask.js's ceiling on the
    // carried matn still applies to the join, and says `cut="1"` out loud when it bites.
    text: group.passages.map((passage) => passage.text).join('\n\n'),
    locator: places.join(' · '),
    matnCut: group.cut,
  };
}

export function pickBookCards(cited, max, buildCard) {
  const out = [];
  const groups = [];
  const byKey = new Map();
  for (const row of Array.isArray(cited) ? cited : []) {
    if (!row || row.kind !== LIB_BOOK_KIND) continue;
    const key = bookKeyOf(row);
    const seen = key === null ? null : byKey.get(key);
    if (seen) {
      absorbBookRow(seen.passages, row);
      seen.cut = seen.cut || row.matnCut === true;
      continue;
    }
    const group = { row, passages: [], cut: row.matnCut === true };
    absorbBookRow(group.passages, row);
    if (key !== null) byKey.set(key, group);
    groups.push(group);
  }
  for (const group of groups) {
    if (out.length >= max) break;
    const card = buildCard(mergedBookRow(group));
    if (card && card.tag && !out.some((item) => item.tag === card.tag)) out.push(card);
  }
  return out;
}

/**
 * ENCYC_V1 -- THE ENCYCLOPEDIA'S CARD, BESIDE THE BOOKS' AND BUILT BY THE SAME BUILDER.
 *
 * With ENCYC_V1 on, api/ask.js calls this beside `pickBookCards` with the same `buildBookTag`, so
 * the reader gets the chip app.jsx already draws for a book, unchanged: a name, and the passage
 * behind a toggle. The footer (`encyclopediaTail` below) still rides; this adds the card.
 *
 * WHAT THE CARD SAYS, AND THE LIST IS CLOSED: the encyclopedia's name (the row's own publisher
 * string, so this file cannot drift from ./tools.js) and the volume, as ./tools.js's one locator
 * renderer writes a volume -- «الموسوعة الفقهية الكويتية · ج15». NO PAGE: no record carries one,
 * and a page nobody can look up is never invented. NO ARTICLE NAME: the owner's ruling on the
 * footer (below) is that the article is not named, and the card keeps it. The passage is the row's
 * own `text`, the one the model held and cited, with `cut` when the row's slice dropped some.
 *
 * NOTHING IS DERIVED: a row with no volume, no publisher or no passage makes no card. One card
 * per record (`recordId`), because the same record can be seated twice under two refs (the offer
 * and a later `search_sources` call), and `max` counted apart from the page cards and the book
 * chips, as those two are counted apart from each other.
 */
export function pickEncyclopediaCards(cited, max, buildCard) {
  const out = [];
  const seen = new Set();
  // ITEM r2-6 -- 2026-10-17 brain-line R2: every cited encyclopedia row is marked `cardShown` (true: its chip is among these;
  // false: none -- no volume, a repeat of nothing shown, or past the ceiling), as markEncyclopediaSupport marks support, and
  // encyclopediaTail() reads it. Only a turn that picks chips (the switch on) marks anything.
  const carded = new Set();
  const encycRows = (Array.isArray(cited) ? cited : []).filter((row) => row && row.kind === ENCYCLOPEDIA_KIND);
  for (const row of Array.isArray(cited) ? cited : []) {
    if (out.length >= max) break;
    if (!row || row.kind !== ENCYCLOPEDIA_KIND) continue;
    const part = Number(row.part);
    const name = String(row.publisher || '').trim();
    const passage = typeof row.text === 'string' ? row.text : '';
    if (!Number.isInteger(part) || part < 1 || !name || !passage.trim()) continue;
    const key = String(row.recordId || '') || `ref:${row.ref}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const card = buildCard({
      bookTitle: [name, renderBookLocator({ volume: part })].join(' · '),
      text: passage,
      matnCut: row.matnCut === true,
      recordId: row.recordId || '',
    });
    if (card && card.tag && !out.some((item) => item.tag === card.tag)) { out.push(card); carded.add(key); }
  }
  for (const row of encycRows) row.cardShown = carded.has(String(row.recordId || '') || `ref:${row.ref}`);
  return out;
}

/**
 * ── §٣ (C): THE KUWAITI ENCYCLOPEDIA GETS A FOOTER, NOT A CARD ──────────────
 *
 * THE OWNER'S DECISION, VERBATIM: «إذا كان يأخذُ شيئًا من الموسوعةِ الفقهيّةِ الكويتيّة، يكتفي
 * بتذييلٍ أنّ المصدرَ من الموسوعةِ الفقهيّةِ الكويتيّة».
 *
 * AND THE MEASURED REASON IT WAS NEEDED. An encyclopedia row is added by `runSources` in ./tools.js
 * with `url: ''` — the corpus is a local gzip, there is no page to open. `pickReaderCards` above
 * builds a card only `if (row && row.url)`, so an encyclopedia row could be retrieved, cited by the
 * model, survive the reviewer, and reach the reader as NOTHING AT ALL. The loss was silent because
 * the selection gave up before the card builder was ever asked.
 *
 * A FOOTER IS NOT A CARD AND THAT IS THE WHOLE OF §٣/٢. It costs no slot: this function never
 * touches `MAX_SOURCES`, and `pickReaderCards` cannot see it. The ceiling therefore keeps meaning
 * what it means — «at most three external PAGES» — and an answer that leaned on the encyclopedia
 * and on three fatwa pages shows three cards and one line, not two cards and an argument.
 *
 * ع-٥ — THE ARTICLE IS NOT NAMED, AND THE NAMING WAS THE DEFECT. This tail used to append
 * «— مادّة: X», taking X from whatever followed the first dash in the row's own title, which
 * ./tools.js writes as «الموسوعة الفقهية الكويتية — <term>». The owner's ruling closes it:
 * يُنزَعُ اسمُ المادّة، ويبقى اسمُ الموسوعة. The footer now has TWO outcomes and not three —
 * nothing at all, or the publisher — and the article derivation is DELETED from this file
 * rather than left computed and unread.
 *
 * The publisher string is read off the row rather than written here twice, so the two files
 * cannot drift.
 *
 * @param {Array<object>} cited  the rows the DELIVERED text cited, in delivered order
 * @returns {string} the tail to append, or '' when the answer did not rest on the encyclopedia
 */
const ENCYCLOPEDIA_KIND = 'encyclopedia';

/** ITEM C4 -- 2026-10-15 brain-line: does the delivered text hold a sentence this row's own text supports? */
export function encyclopediaRowSupported(row, deliveredText) {
  const sentences = String(deliveredText || '').replace(/\[\[[^\]]*\]\]/gu, ' ').split(/[.؟!\n]+/u).filter((s) => s.trim());
  return sentences.some((s) => sentenceSupportedByText(s, (row && (row.text || row.snippet)) || ''));
}
/** ITEM C4 -- 2026-10-15 brain-line: mark each cited encyclopedia row with deliveredSupport (true/false). */
export function markEncyclopediaSupport(cited, deliveredText) {
  for (const row of Array.isArray(cited) ? cited : []) {
    if (row && row.kind === ENCYCLOPEDIA_KIND) row.deliveredSupport = encyclopediaRowSupported(row, deliveredText);
  }
}
export function encyclopediaTail(cited, deliveredText, shownCards) {
  let rows = (Array.isArray(cited) ? cited : [])
    .filter((row) => row && row.kind === ENCYCLOPEDIA_KIND);
  // ITEM r2-6 -- 2026-10-17 brain-line R2: ONE VERDICT FOR THE TAIL AND THE CARD. MEASURED on the preview (B1, «ما معنى قوله
  // تعالى: إن مع العسر يسرا؟»): «المصدر: الموسوعة الفقهية الكويتية.» closed an answer whose cards were three other books -- the
  // tail stood on its support test, the card on another (and on the card cap). Before writing passes `shownCards`, the rows
  // whose card the reader got (null: the turn shows no such card); the free brain's rows carry `cardShown`, marked by
  // pickEncyclopediaCards when the switch is on. The tail names only a row shown (none shown, no tail); a turn that shows no
  // encyclopedia card at all (the switch off: null, nothing marked) decides the tail as before.
  if (Array.isArray(shownCards) || shownCards instanceof Set) {
    const shown = [...shownCards];
    const keyOf = (row) => String((row && row.recordId) || '') || 'ref:' + (row && row.ref);
    const keys = new Set(shown.map(keyOf));
    rows = rows.filter((row) => shown.includes(row) || keys.has(keyOf(row)));
  } else rows = rows.filter((row) => row.cardShown !== false);
  // ITEM C4 (axis row 9) -- 2026-10-15 brain-line: ON SUPPORT, NOT ON CITATION. Measured (axis-bw2.md 9-1): a
  // sentence about camel meat cited to the row on touching the private part drew «المصدر: الموسوعة…». When the
  // delivered text is given, a row counts only if one of its sentences is supported by the row's own text (the
  // reviewer's supportsSentence). Called without it, the tail is decided as before.
  if (deliveredText !== undefined) {
    rows = rows.filter((row) => encyclopediaRowSupported(row, deliveredText));
  } else {
    // the free brain marks its cited rows (markEncyclopediaSupport); an unmarked row is decided as before
    rows = rows.filter((row) => row.deliveredSupport !== false);
  }
  if (!rows.length) return '';
  const name = String(rows[0].publisher || '').trim() || 'الموسوعة الفقهية الكويتية';
  return `\n\nالمصدر: ${name}.`;
}

/**
 * ── §٣/٣ (C): EVERY CITED ROW THAT GAVE THE READER NOTHING, BY NAME ─────────
 *
 * «لا صمتَ بعدَ اليوم». The card list is built by `pickReaderCards`, which returns what it kept and
 * says nothing whatever about what it did not. Three separate rules can end a cited row's life in
 * that loop and all three looked identical from outside: the row had no page, the row repeated a
 * page already shown, or the row arrived after the third slot was full.
 *
 * IT MIRRORS `pickReaderCards` RATHER THAN RE-DERIVING IT — including its fold key: ع-٦ moved the
 * selection off the tag and onto the canonical URL, and this walk moved with it IN THE SAME
 * COMMIT. Had it not, `duplicate` here would have counted as shown a page the reader was never
 * given, and the record would have disagreed with the screen. The one place the two deliberately
 * differ is the cap: the selection BREAKS at the ceiling because it has nothing left to do, and
 * this walk does not, because «the rows past the ceiling» is the answer to the question being
 * asked. Any other divergence between the two loops is a defect in this one.
 *
 * THE ENCYCLOPEDIA IS NOT A LOSS ANY MORE, and this is where that becomes visible: a row with no
 * URL is `footer` when it is the encyclopedia and `no_url` when it is not. A `no_url` line in the
 * log is now a real question — which corpus produced a row with no page and no footer? — rather
 * than the encyclopedia's daily noise.
 *
 * @param {Array<object>} cited  rows in delivered-text order — the same array `pickReaderCards` gets
 * @param {number} max           api/ask.js's MAX_SOURCES
 * @param {(row: object) => ({tag: string}|null)} buildTag  api/ask.js's card builder
 * @returns {Array<{ref:*, kind:string, outcome:string}>} one row per cited row, in order
 */
export function citedDeliveryLedger(cited, max, buildTag) {
  const tags = [];
  const keys = [];
  const out = [];
  for (const row of Array.isArray(cited) ? cited : []) {
    const base = { ref: row?.ref ?? null, kind: String(row?.kind || '') };
    if (!row || !row.url) {
      out.push({ ...base, outcome: row?.kind === ENCYCLOPEDIA_KIND ? 'footer' : 'no_url' });
      continue;
    }
    if (tags.length >= max) { out.push({ ...base, outcome: 'over_cap' }); continue; }
    const card = row.url ? buildTag(row) : null;
    if (!card || !card.tag) { out.push({ ...base, outcome: 'unbuildable' }); continue; }
    const key = card.url ? canonicalCardUrl(card.url) : '';
    if (foldsIntoDelivered(keys, tags, key, card.tag)) { out.push({ ...base, outcome: 'duplicate' }); continue; }
    keys.push(key);
    tags.push(card.tag);
    out.push({ ...base, outcome: 'card' });
  }
  return out;
}

export function reviewerEvidence(row) {
  const corpusId = row.scholarId && row.recordId ? `${row.scholarId}:${row.recordId}` : '';
  // ع-٤٩/§٣-٤ — A BOOK ATOM HAS NO SCHOLAR AND NO URL, so before this line every book row and
  // every encyclopedia row reached the reviewer as the same anonymous «ref-N» and the reviewer had
  // no way to know a quotation from a book was in its hands. `recordId` is «lib:<atom>», stamped
  // by lib/lib-service.js, and it is the row's own identity rather than anything derived here.
  const bookId = row.kind === LIB_BOOK_KIND && row.recordId ? String(row.recordId) : '';
  return {
    id: corpusId || bookId || row.url || `ref-${row.ref}`,
    title: row.title || '',
    url: row.url || '',
    scholar: row.publisher || '',
    // ORDER 52 item 11: a BOOK row that carries its full text (a hand-over from BW2, or `keepFullText`) is judged on all of it, not on the 1200 characters of `text`: the support check read the cut and counted a sentence taken from the tail as unsupported.
    snippet: (row.kind === LIB_BOOK_KIND && row.fullText) || row.text || '',
    date: row.retrievedAt || '',
    // ع-٥٥ — AND THE TWO FIELDS THAT TELL THE REVIEWER WHAT IT IS HOLDING. Until this line the
    // reviewer was handed six fields and not one of them said «this is a book», so
    // `attributedEvidenceFor` in lib/output-reviewer.js could not tell a page of المغني from an
    // anonymous web hit, and stripped ابن قدامة's name off a sentence his own page supported.
    //
    // `kind` is GATED on this file's own constant rather than passed through: a library atom is
    // the one row shape that is allowed to announce itself to the reviewer, and a `kind` this
    // half does not recognise must not arrive there looking like one. `author` is `row.author`
    // (lib/free-brain/tools.js:456) verbatim and is NOT derived from `publisher` — the two carry
    // the same string in today's book row and nothing holds them to it.
    kind: row.kind === LIB_BOOK_KIND ? row.kind : '',
    // البند ٤ — AND THE BOOK’S OWN NAME, for the same reason `author` travels beside `kind`.
    //
    // MEASURED, 18 September 2026, the moment the general path began examining credits at all:
    // a model that writes the most careful citation it can — «قال ابن قدامة في المغني: …» — hands
    // the reviewer a claimed authority of FOUR words that matches no author string, and the man
    // was struck off his own page. The card went with the sentence, exactly as XI-05 says it
    // must, and guards/lib-book-contract-guard.cjs read it as a lost chip in B1-B8 and D5.
    //
    // `row.title` cannot answer it: lib/free-brain/tools.js welds the locator into that field
    // («المغني · ج٩ · ص٧٣٠١») and unpicking a composed locator is what that file refuses to do.
    // `bookTitle` is the clean name the row already carries, passed verbatim and gated on the
    // same kind, so no other row shape can announce a book title to the reviewer.
    bookTitle: row.kind === LIB_BOOK_KIND ? (row.bookTitle || '') : '',
    author: row.author || '',
    // ITEM A-3 (brain35, 2026-11-06): the author's ROLE travels with the name (lib/free-brain/compiled-fatwa-books.js).
    authorRole: row.kind === LIB_BOOK_KIND ? (row.authorRole || '') : '',
    // FOLLOWUP 49 item 9 (the owner's decision 1): this atom lies inside a quotation in the book (tools.js carries it); gated on the same kind as `kind` above.
    innerQuote: row.kind === LIB_BOOK_KIND && row.innerQuote === true,
  };
}

// ════════════════════════════════════════════════════════════════════════════
// §١ — THE KHILAF SIGNAL. THIS HALF PRODUCES IT; lib/output-reviewer.js CONSUMES IT.
// ════════════════════════════════════════════════════════════════════════════
//
// The owner's rule has two prongs: a matter is known to be disputed (a) because MORE THAN ONE
// OPINION exists on the same question, and (b) because the early books usually SAY SO. Prong (b)
// is computed from the excerpt by the reviewer and is not this file's business. Prong (a) is, and
// it reaches the reviewer under exactly these two names:
//
//   khilafFromOpinions   true | false | null
//   opinionCount         a whole number, or null when it cannot be counted
//
// ── THE CONTRACT, AND WHY IT IS NOT NEGOTIABLE ──────────────────────────────
// `null` means «I do not know». It does NOT mean `false`. The reviewer treats it that way, so
// sending `false` out of ignorance SILENTLY SUPPRESSES the khilaf tail on a matter that is in fact
// disputed, and sending `true` out of a hunch attaches it to a matter that is not. Both are lies
// told in the reader's own reply. Honesty here is cheaper than coverage, and this producer is
// written so that the honest answer is the one that costs nothing to give.
const KHILAF_UNKNOWN = null;

/**
 * §١/١ — THE COUNT, ALWAYS. Distinct sources — «نطاقٌ + معرِّفُ فتوى» — among the rows the answer
 * ACTUALLY rested on. A pure number about the shape of the evidence set, carrying no judgement
 * whatever about what those sources say.
 *
 * THE KEY IS THE PAIR AND NOT EITHER HALF. Two fatwas by one scholar on one host are two sources,
 * because they are two published rulings that can differ; the domain alone would count them as
 * one. And the record id alone would collide across hosts, because ids are only unique per site.
 *
 * A ROW WITH NO LINK STILL COUNTS. The Kuwaiti encyclopedia has no page (`url: ''`) and is still a
 * distinct source, so the domain half falls back to the publisher and the id half to the record
 * id, then to the table `ref` — which is unique by construction. The one thing this must never do
 * is fold two real sources into one and under-report the multiplicity it exists to measure.
 */
export function distinctSourceKeys(rows) {
  const keys = new Set();
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row) continue;
    let domain = '';
    if (row.url) {
      try { domain = new URL(row.url).hostname.toLowerCase().replace(/^www\./u, ''); } catch { domain = ''; }
    }
    if (!domain) domain = String(row.publisher || '').trim();
    const id = String(row.recordId || '').trim()
      || String(row.url || '').trim()
      || `ref:${row.ref}`;
    keys.add(`${domain}|${id}`);
  }
  return keys;
}

/**
 * §١/٢-٣ — THE PROBE, AND WHY IT ANSWERS «I DO NOT KNOW».
 *
 * The directive required this to be decided by measurement and not by preference: is there, in
 * what is ALREADY in hand and WITHOUT a ruling detector, a reliable sign that more than one
 * opinion exists? Three candidates were named and all three were measured against the fatwa set
 * deposited in this tree — 18 normalised records in fixtures/fatwa-authority-eighteen.json, one
 * per scholar of the roster, plus the 2 raw service records of
 * fixtures/riba-family-two-records.json, which are the only real multi-source evidence set the
 * tree holds. tools/khilaf-signal-measure.mjs runs the whole measurement and prints it.
 *
 *   (a) A FIELD IN THE FATWA STORE.  0 of 20. The raw service record carries exactly
 *       audio · categories · collection · content · id · recordHash · scholar · source · title ·
 *       uid, and `content` carries answer · answerExcerpt · question · questionExcerpt · type.
 *       Not one of them expresses dispute or multiplicity. The path does not exist.
 *   (b) A TAG IN THE DATA.  0 of 20. The only tag-shaped fields are `categories` and
 *       `collection.name`, and every value they hold is an archive label — «فتاوى الجامع الكبير»,
 *       «فتاوى نور على الدرب», «الشريط رقم [304]». They name a series, never a disagreement.
 *   (c) MULTIPLICITY OF DISTINCT SOURCES, i.e. `opinionCount >= 2`.  The deposited set contains
 *       exactly ONE evidence set with more than one source: the ribā pair. The proxy fires on it
 *       and is WRONG on it — Ibn Bāz and Ibn ʿUthaymīn are not two opinions on one question, they
 *       are one doctrine applied to two different questions, which the fixture's own note records
 *       («الأوّل في صميم المسألة والثاني عن القمح»). Measured precision of the only computable
 *       path: 0 correct, 1 false. There is no threshold to document on one trial, and the trial
 *       that exists says no.
 *
 * AND THE OTHER BRANCH IS WORSE. Reading `opinionCount === 1` as `false` would have contradicted
 * the material in hand on 1 of the 18 single-source records — al-Athary on divorce pronounced in
 * anger, whose own published text declares the matter disputed. One measured lie in eighteen is
 * the FLOOR and not the rate: an excerpt is short, and most disputed matters never say so in it.
 *
 * SO THE FIRST PRONG NEEDS THE RULING DETECTOR, IN A ROUND OF ITS OWN. «Two different opinions»
 * means comparing the DIRECTION of the ruling between two excerpts, and the ribā pair is the proof
 * that even that comparison is not enough on its own: the two records diverge on the surface —
 * prohibition against permission — while agreeing completely, because they answer two different
 * questions. Deciding that needs the five-step detector designed on paper and not yet built, and
 * building it inside a parallel round is a door that does not close again.
 *
 * @returns {true|false|null} null — and null always, until that detector exists.
 */
export function khilafFromOpinionsProbe(rows) {
  void rows;
  return KHILAF_UNKNOWN;
}

/**
 * The single producer of both fields, so the invariant below has exactly one place to live.
 *
 * THE NEGATIVE WITNESS IS ENFORCED HERE AND NOT ASSUMED. One source cannot be two opinions. So
 * `true` is unreachable from a single-source evidence set whatever the probe says — and it stays
 * unreachable for whoever fills the probe in next round, because this clause is above them.
 *
 * @param {Array<object>} rows  the evidence the answer actually rested on
 * @returns {{khilafFromOpinions:(true|false|null), opinionCount:number}}
 */
export function khilafSignal(rows) {
  const opinionCount = distinctSourceKeys(rows).size;
  const probed = khilafFromOpinionsProbe(rows);
  const known = probed === true || probed === false;
  const khilafFromOpinions = (probed === true && opinionCount <= 1) ? null
    : known ? probed
      : null;
  return { khilafFromOpinions, opinionCount };
}
