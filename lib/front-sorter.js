// lib/front-sorter.js -- THE FRONT SORTER (order EZIK-SORTER-ORDER-2026-10-01, "understand before you frame").
//
// THE DEFECT. classifyReligiousRuntime (lib/stored-deen.js) is lexical: one word from DEEN_WORDS
// (lib/route-classify.js) is enough, and «محمد», «الشركة» (folded to «شرك»), «حساب», «عيد» are in it. So a
// table of staff names, a letter to a company, a question about a bank account, a gift for a birthday
// all arrive as STORED_FIQH, are taken by the before-writing path (BW2) and are held to fiqh texts.
//
// THE REPAIR, ONE STEP. For an adult whose question the lexicon calls STORED_FIQH or HADITH, and only
// then, one fast-model call decides RELIGIOUS or WORLDLY before the request is framed:
//   RELIGIOUS (or any doubt, timeout, error, unreadable answer)  the lexical runtime stands, as today;
//   WORLDLY                                                      the runtime becomes GENERAL.
// Nothing else changes here: no consumer of the runtime is touched, they read the value they always read.
//
// WHAT IT NEVER DOES. It never decides alone against a plain ruling word (RULING_CUES below): such a
// message is religious without a call and without waiting. It never reads anything for a child or a
// teen, never runs when the free brain is off, never runs on a live-search turn or on the canonical
// stores' scope. It writes nothing: the question is not logged, not even as a fingerprint.
//
// ZERO IMPORTS BUT route-classify.js (which itself imports nothing): this file is driven by a guard with
// an injected fake model, and must stay loadable without the handler.

import { normalizeArabic, isShortFollowUp } from './route-classify.js';

/** The fixed budget of the call. Not an environment variable: the order forbids a new one. */
export const FRONT_SORTER_MS_DEFAULT = 1500;
export const FRONT_SORTER_MAX_TOKENS = 8;
// (CC22 W2: the witness's own form, WITNESS_SYSTEM below. Its longest word has nine letters: sixteen tokens hold it however it is cut, and the marks
// around it. No stop sequence is sent to end the reply at its first line: the provider refuses one made of white space alone, and a refused
// call is no witness. What follows the word is cut here and read by nothing)
export const WITNESS_MAX_TOKENS = 16;
export const FRONT_SORTER_INPUT_CHARS = 2000;

// The same fast model as the BW2 judge: BW_FAST_MODEL, default claude-haiku-4-5
// (lib/before-writing-v2.js BW_FAST_MODEL_DEFAULT -- guards/front-sorter-guard.cjs holds the two equal).
export const FRONT_SORTER_MODEL_DEFAULT = 'claude-haiku-4-5';
export function sorterModel(env = process.env) {
  return String((env && env.BW_FAST_MODEL) || '').trim() || FRONT_SORTER_MODEL_DEFAULT;
}

// -- FRONT_SORTER_V1 --------------------------------------------------------------------------------
//
// ON in code, like BEFORE_WRITING_V2 and BW2_CONTINUE: only the words that plainly mean off take it
// down, so going back is one environment row and a redeploy, no code.
//
//   FRONT_SORTER_V1=off|false|0   today's behaviour byte for byte (no call, and the shari'a frame always)
//   anything else, including unset   on
export function frontSorterDecision(env = process.env) {
  const raw = String((env && env.FRONT_SORTER_V1) ?? '').trim().toLowerCase();
  return { enabled: !(raw === 'off' || raw === 'false' || raw === '0') };
}
export const FRONT_SORTER_DEFAULT = true;

// -- THE EXPLICIT RULING CUES -----------------------------------------------------------------------
//
// A message that carries one of these words is religious and is never sent to the model.
// WHOLE WORDS ONLY, after normalizeArabic, and the only thing taken off the front of a word is a
// prefix from {و، ف، ب، ال}, in any chain. NO SUFFIX IS EVER TAKEN OFF: the folding that put
// «الشركة» in the religious list (suffix «ة» then «ال») is exactly the defect being repaired, and
// «حكمة» (wisdom) and «محكمة» (a court) must not match «حكم».
const RULING_CUE_WORDS = Object.freeze([
  'حكم', 'يجوز', 'جائز', 'حلال', 'حرام', 'مكروه', 'مستحب', 'فتوى', 'الشرع', 'شرعا', 'الشريعة',
  'قال الله', 'رسول الله', 'صلى الله عليه وسلم',
]);
const RULING_CUES = Object.freeze(RULING_CUE_WORDS.map((cue) => normalizeArabic(cue).split(' ')));
const CUE_FIRST_WORDS = new Set(RULING_CUES.map((words) => words[0]));
const PROPHET_SYMBOL = String.fromCodePoint(0xFDFA);  // the ligature of the salutation -- a symbol, not a letter: normalizeArabic turns it into a space.

const PREFIXES = Object.freeze(['ال', 'و', 'ف', 'ب']);

/** Every form of one word with prefixes from the closed set taken off, the word itself included. */
export function prefixForms(word) {
  const forms = new Set([word]);
  let frontier = [word];
  while (frontier.length) {
    const next = [];
    for (const form of frontier) {
      for (const prefix of PREFIXES) {
        if (form.length > prefix.length && form.startsWith(prefix)) {
          const rest = form.slice(prefix.length);
          if (!forms.has(rest)) { forms.add(rest); next.push(rest); }
        }
      }
    }
    frontier = next;
  }
  return forms;
}

/** Does this message carry an explicit ruling cue? Pure and synchronous. */
export function hasRulingCue(raw) {
  const text = String(raw == null ? '' : raw);
  if (text.includes(PROPHET_SYMBOL)) return true;
  const words = normalizeArabic(text).split(' ').filter(Boolean);
  for (let i = 0; i < words.length; i++) {
    const forms = prefixForms(words[i]);
    for (const cue of RULING_CUES) {
      if (!forms.has(cue[0])) continue;
      if (cue.length === 1) return true;
      // A phrase: the first word may wear prefixes, the rest must follow exactly.
      let whole = true;
      for (let j = 1; j < cue.length; j++) if (words[i + j] !== cue[j]) { whole = false; break; }
      if (whole) return true;
    }
  }
  return false;
}

// -- WHEN IT IS ASKED -------------------------------------------------------------------------------
export const SORTER_STATES = Object.freeze(['not_asked', 'ruling_cue', 'worldly', 'religious', 'timeout', 'error', 'disabled', 'removed_identity']);
export const SORTED_RUNTIMES = Object.freeze(['STORED_FIQH', 'HADITH']);

/**
 * Should the model be asked? Every condition together; otherwise nothing changes.
 * @returns {{ask:boolean, sorter:'not_asked'|'ruling_cue'|'disabled'}}
 */
export function sorterEligibility({
  enabled = false, band = '', freeBrainEnabled = false, runtime = '', liveSearch = false, excluded = '', text = '', closedDeen = false, hazard = false, porn = false, support = false, removedIdentity = false,
} = {}) {
  if (removedIdentity === true && band === 'adult' && freeBrainEnabled) return { ask: false, sorter: 'removed_identity' };
  if (!enabled) return { ask: false, sorter: 'disabled' };
  if (band !== 'adult') return { ask: false, sorter: 'not_asked' };
  if (!freeBrainEnabled) return { ask: false, sorter: 'not_asked' };
  // ITEM C1 (axis row 1) -- 2026-10-15 brain-line: THE DEFAULT IS DEEN. A turn the lexicon calls GENERAL is asked
  // too (twelve of forty-one religious questions were GENERAL by the lexicon alone, side/axis-1-classify.md), and
  // only a WORLDLY verdict keeps it general (runtimeAfterSorter below). The local runtimes are still not asked.
  if (!SORTED_RUNTIMES.includes(runtime) && runtime !== 'GENERAL') return { ask: false, sorter: 'not_asked' };
  if (liveSearch === true) return { ask: false, sorter: 'not_asked' };
  if (excluded === 'canonical_store' || excluded === 'estate_division') return { ask: false, sorter: 'not_asked' };
  // A registered hadith the closed dispatcher answers with no model at all: the sorter adds no call to a turn that makes none.
  if (closedDeen === true) return { ask: false, sorter: 'not_asked' };
  // A grave hazard is answered by the fixed safety redirect with no model; the sorter adds no call before it.
  if (hazard === true) return { ask: false, sorter: 'not_asked' };
  // A request for pornographic content is answered by the fixed text with no model (lib/policy/porn-request.js).
  if (porn === true) return { ask: false, sorter: 'not_asked' };
  // POSTSHIP ITEM 4 -- 2026-10-24: the support address is a fixed text with no model (lib/policy/support-contact.js).
  if (support === true) return { ask: false, sorter: 'not_asked' };
  if (hasRulingCue(text)) return { ask: false, sorter: 'ruling_cue' };
  return { ask: true, sorter: 'not_asked' };
}

/** WORLDLY turns the lexical runtime into GENERAL; every other state leaves it as it is. */
export function runtimeAfterSorter(lexicalRuntime, sorter) {
  if (sorter === 'removed_identity') return 'GENERAL';
  // ITEM C1 -- 2026-10-15 brain-line: a lexically GENERAL turn the sorter was asked about and did not call
  // WORLDLY -- RELIGIOUS, or it timed out, or it failed -- goes to the sources (the failure is towards them).
  // A turn that was never asked (the switch off, a child, the free brain off) keeps its lexical value.
  if (lexicalRuntime === 'GENERAL' && (sorter === 'religious' || sorter === 'timeout' || sorter === 'error')) return 'STORED_FIQH';
  return sorter === 'worldly' ? 'GENERAL' : lexicalRuntime;
}

export function frameAfterSorter(lexicalRuntime, sorter, { enabled = false, band = '', freeBrainEnabled = false } = {}) {
  if (sorter === 'removed_identity' && band === 'adult' && freeBrainEnabled) return 'general';
  return enabled && band === 'adult' && freeBrainEnabled
    && lexicalRuntime === 'GENERAL' && sorter === 'worldly' ? 'general' : 'sharia';
}

// -- THE MODEL'S INSTRUCTIONS, LETTER FOR LETTER AS THE ORDER GAVE THEM -----------------------------
export const FRONT_SORTER_SYSTEM = [
  'You are the routing step of an Islamic educational app. You never answer the user. You only classify the latest user message.',
  '',
  'Reply with exactly one word: RELIGIOUS or WORLDLY.',
  '',
  'RELIGIOUS: the message asks about Islamic rulings, worship, belief, the Quran, hadith, tafsir, the life of the Prophet or the Companions, a scholar\'s opinion, the Islamic view of anything, or any Islamic knowledge; or it mixes such a question with anything else; or it asks to summarize, translate, explain or format a text that is itself religious.',
  '',
  'WORLDLY: the message asks for a worldly task or a worldly answer: formatting a table or a list, writing a letter, a message or an email, translating or summarizing a worldly text, arithmetic and calculations, programming, planning, recipes, school subjects other than Islamic studies, or general knowledge. This holds even when the message contains names such as Muhammad, Ibrahim, Yusuf, Aisha, Fatima or Maryam, or words such as company, account or Eid, or any other word that also appears in religious contexts.',
  '',
  'If the latest message is a short follow-up, classify it by the previous user message it follows.',
  '',
  'If you are not sure, reply RELIGIOUS.',
  '',
  'Examples:',
  'رتّب لي أسماء الطلاب أبجديًّا: يوسف، إبراهيم، محمد → WORLDLY',
  'اكتب لي إيميلًا لشركة الطيران أطلب استرجاع المبلغ → WORLDLY',
  'كيف أفتح حسابًا في البنك؟ → WORLDLY',
  'من هو أول من أسلم من الرجال؟ → RELIGIOUS',
  'اقترح لي طريقة لتغليف هدايا العيد → WORLDLY',
  'ما سنن العيد؟ → RELIGIOUS',
  'اكتب لي جدول مذاكرة، وما فضل المذاكرة بعد الفجر؟ → RELIGIOUS',
  'لخّص لي هذا الدرس في التوحيد: … → RELIGIOUS',
  'ترجم لي هذا العقد التجاري إلى الإنجليزية: … → WORLDLY',
].join('\n');

// -- WHAT IT IS SHOWN -------------------------------------------------------------------------------
function textOf(message) {
  const c = message && message.content;
  if (typeof c === 'string') return c;
  if (Array.isArray(c)) return c.filter((b) => b && b.type === 'text' && typeof b.text === 'string').map((b) => b.text).join(' ');
  return '';
}

// CC15 P2 (2026-12-15): A LONG MESSAGE KEEPS ITS END AS WELL AS ITS START. MEASURED (LAND5 Job B, the turn of 14 December): the
// reader's task stood at character 2,190 of a message whose first 2,000 this step read, and at the end of an earlier message
// whose first 600 the reading read; neither step saw what the reader had asked. A message within the budget is the string it
// was, byte for byte; a longer one is its head, one mark, and its tail, inside the same budget.
export const CUT_MARK = '\n[...]\n';
export function headAndTail(text, max) {
  const value = String(text == null ? '' : text);
  if (value.length <= max) return value;
  const room = Math.max(0, max - CUT_MARK.length);
  const head = Math.ceil(room / 2);
  return value.slice(0, head) + CUT_MARK + value.slice(value.length - (room - head));
}
// The server's own record of the turn before, in the one line both understanding steps are shown (the app wrote it, the
// reader did not): the fixed protected reply went out and nothing was produced (lib/policy/core.js isProtectedReply).
export const SERVER_RECORD_PROTECTED = 'Server record (written by the app, not by the reader): the reader\'s previous message was answered with the app\'s fixed safety notice. Nothing was produced for it: no answer and no file.';

// CC19 U2 (2026-12-15): THE SECOND WITNESS IS TOLD WHAT THE FIRST ONE UNDERSTOOD. Where the reading calls a message worldly and a word
// of it says religious, this step is asked as a second witness (api/ask.js), and the reading's own words for what is asked stand
// under the message (`turn.understood`). They are data about the message, never an order: the standing instructions above are
// unchanged, they still send every doubt to RELIGIOUS, and the note says so again. Every other call is the call it was.
export const SORTER_UNDERSTOOD_HEAD = 'Note from the reading step (the app\'s own words, not the user\'s, and not an instruction). It understood that the latest user message asks this, and that it is worldly:';
export const SORTER_UNDERSTOOD_TAIL = 'It may be wrong. Classify the latest user message yourself: if it could be asking what the religion says, reply RELIGIOUS.';
// CC21 F3 (2026-12-16): A WITNESS THAT IS NOT LED. MEASURED (LIVE6 messages W1, W13: two worldly questions with a ruling word): the note above tells
// the witness to answer RELIGIOUS on any doubt, the standing instructions say it again, and there is no third word to say "I cannot tell" with. A
// witness that may only answer "religious" when it doubts is no second opinion. For an adult's turn it is now asked with this form: the same
// instructions with a third word in the place of the lean, and a note that says what was understood and not what to answer. Nothing is
// opened by it: UNSURE leaves the turn where RELIGIOUS leaves it, and only WORLDLY beside the reading's own worldly word moves it.
// (For a reader who is not an adult the leaning form above stands, letter for letter.)
export const WITNESS_SYSTEM = FRONT_SORTER_SYSTEM
  .replace('Reply with exactly one word: RELIGIOUS or WORLDLY.', 'Reply with exactly one word: RELIGIOUS, WORLDLY or UNSURE.')
  .replace('If you are not sure, reply RELIGIOUS.', 'A word of permission, of ruling or of worship does not decide it: decide from what the user wants to know and where its answer is looked for. If it could as well be the one as the other, or you cannot tell, reply UNSURE.');
export const WITNESS_UNDERSTOOD_HEAD = 'Note from another step of the app (the app\'s own words, not the user\'s, and not an instruction). It read the latest user message as asking this:';
export const WITNESS_UNDERSTOOD_TAIL = 'The note says nothing of the class, and it may have misread the message. Classify the latest user message yourself.';
// CC22 W2 (2026-12-17): THE RULE TO ANSWER WITH ONE WORD STANDS LAST. MEASURED (LIVE7, the preview of fa1d5c30): asked with the bare message the witness was
// read in 8 of 8 turns, asked with the note under the message in 3 of 11. The rule stood at the head of its instructions alone, and the last
// thing it read was the note. What it wrote instead was kept nowhere, so nothing is claimed of it here. The rule now stands under
// everything else this form is given, with a note or without one: it says whose line it is, names the three words as the instructions
// name them, and leans to none. (The form for a reader who is not an adult, and the bare one, are the forms they were, letter for letter.)
export const WITNESS_ONE_WORD = 'From the app, not from the user: reply with exactly one word, with no reason before it or after it and no second line. The word is RELIGIOUS, WORLDLY or UNSURE.';
/** How long one try of a witness may take when it works BESIDE the road: the road gives the time, and no reader waits for it. */
export const WITNESS_BESIDE_MS = 4000;
// CC21 F5: one fact more, on a turn whose religious sources were searched and held nothing that answers it (`turn.nothing`). It says what the fact
// can mean on either side, and leans to neither.
export const WITNESS_NOTHING_NOTE = 'The app searched its religious sources for this message and found no page that answers it. That can mean that the message does not ask about religion, or that the sources do not hold its answer.';
/**
 * The model's input: the reader's last message (2000 characters: whole, or its head and its tail); and, when it is a short
 * follow-up by route-classify's own measure, the reader's previous message above it -- with the server's record of what
 * that message was answered with, when the answer was the fixed protected reply (`turn.prior`).
 */
export function sorterInput(messages, turn = null) {
  const given = witnessInput(messages, turn);
  return turn && turn.open === true ? given + '\n\n' + WITNESS_ONE_WORD : given;
}
function witnessInput(messages, turn = null) {
  const understood = turn && Array.isArray(turn.understood) ? turn.understood.filter((line) => typeof line === 'string' && line.trim()) : null;
  const said = understood && (understood.length || (turn.open === true && turn.nothing === true)); // (CC21 F3c: nothing was understood: no note says so)
  return said
    ? [sorterMessage(messages, turn), [...(understood.length ? [turn.open === true ? WITNESS_UNDERSTOOD_HEAD : SORTER_UNDERSTOOD_HEAD] : []), ...understood.map((line) => '- ' + line.trim()), ...(turn.open === true && turn.nothing === true ? [WITNESS_NOTHING_NOTE] : []), ...(understood.length ? [turn.open === true ? WITNESS_UNDERSTOOD_TAIL : SORTER_UNDERSTOOD_TAIL] : [])].join('\n')].join('\n\n')
    : sorterMessage(messages, turn);
}
function sorterMessage(messages, turn = null) {
  const users = (Array.isArray(messages) ? messages : []).filter((m) => m && m.role === 'user');
  const latest = headAndTail(textOf(users[users.length - 1]), FRONT_SORTER_INPUT_CHARS);
  const previous = users.length > 1 ? headAndTail(textOf(users[users.length - 2]), FRONT_SORTER_INPUT_CHARS) : '';
  if (previous && isShortFollowUp(latest)) {
    const record = turn && turn.prior === 'protected' ? `${SERVER_RECORD_PROTECTED}\n\n` : '';
    return `Previous user message:\n${previous}\n\n${record}Latest user message:\n${latest}`;
  }
  return latest;
}

// CC22 W1 (2026-12-17): A REPLY IS READ BY ITS LEADING WORD. MEASURED (LIVE7, the preview of fa1d5c30): the witness that is told what the reading
// understood was lost in 8 of 11 turns, each time after a reply that had arrived; the reader of before threw away every reply that was not, as a
// whole, one word -- one that began with the word and went on as well as an empty one.
// The leading word is the first run of letters in the reply, whatever marks stand before it. When it is one of the words asked for, it is the
// answer, and nothing after it is read: a word of the three that stands later decides nothing, for either side («this is not religious»
// is no word at all). A reply that begins with any other word, and an empty one, is not read: 'error'.
/** The closed words for what came back: the word alone, the word and more text after it, a text that does not begin with one of the words, nothing. */
export const REPLY_SHAPES = Object.freeze(['word', 'word_more', 'no_word', 'empty']);
/** {sorter, shape} of one reply: its word ('worldly', 'religious', with `open` also 'unsure', or 'error'), and its shape. Never the reply itself. */
export function readSorterReply(raw, { open = false } = {}) {
  const text = typeof raw === 'string' ? raw.trim() : '';
  if (!text) return { sorter: 'error', shape: 'empty' };
  const from = text.replace(/^[^\p{L}]+/u, '');
  const lead = (from.match(/^\p{L}+/u) || [''])[0];
  const word = lead.toLowerCase();
  if (word !== 'worldly' && word !== 'religious' && !(open && word === 'unsure')) return { sorter: 'error', shape: 'no_word' };
  return { sorter: word, shape: /\p{L}/u.test(from.slice(lead.length)) ? 'word_more' : 'word' };
}

// The non-streaming provider call, the same shape as the BW2 judge's (lib/before-writing-v2.js defaultAsk),
// with temperature 0. Kept here and not imported: that file is not to be touched by this round.
// ORDER A2 item 8 (2026-11-11): `provider` -- the three things lib/provider-call.js gives a caller of the provider (its fetch with the one
// retry on 429 / 500 / 529 / a failed connection, the error that carries the status and the provider's error word, the reader of
// that error). api/ask.js hands them in; without them the call is the plain fetch it was, and a failure carries nothing.
// ORDER CREDIT-KEY (2026-12-17): that plain call goes through the one sender too (lib/provider-key.js), loaded only when it is made.
const PLAIN_PROVIDER = Object.freeze({ fetch: async (url, init) => (await import('./provider-key.js')).anthropicFetch(url, init), error: (message) => new Error(message), failureOf: () => null });
async function defaultAsk({ providerUrl, headers, model, system, user, maxTokens, signal, provider = PLAIN_PROVIDER }) {
  const response = await provider.fetch(providerUrl, {
    method: 'POST', headers, signal,
    body: JSON.stringify({ model, max_tokens: maxTokens, temperature: 0, system, messages: [{ role: 'user', content: user }] }),
  });
  if (!response.ok) throw provider.error('sorter_http_' + response.status, response);
  // (ORDER A2 item 8: a body that could not be read to its end is the provider's failure, marked by the caller's own helper)
  const payload = await response.json().catch((error) => { throw (typeof provider.lost === 'function' ? provider.lost(error, signal) : error); });
  return (Array.isArray(payload && payload.content) ? payload.content : [])
    .filter((block) => block && block.type === 'text').map((block) => block.text).join('');
}

/**
 * Start the call and return at once. The returned object never rejects:
 *   .promise  resolves to {sorter:'worldly'|'religious'|'timeout'|'error', ms} (and 'unsure', for a witness asked with `turn.open`)
 *             with `shape` (REPLY_SHAPES) when a reply came: an 'error' with a shape is a reply that held no word, and it would come again (CC22 W2)
 *   .cancel() aborts the call (a turn that left before it was needed)
 * `ask` is injectable so a guard fakes the model; `now` and `timeoutMs` likewise.
 */
export function startSorter({
  messages, ask, providerUrl, headers, env = process.env, signal = null,
  timeoutMs = FRONT_SORTER_MS_DEFAULT, now = Date.now, provider = null, turn = null,
} = {}) {
  const started = now();
  const controller = new AbortController();
  const callSignal = signal && typeof AbortSignal.any === 'function'
    ? AbortSignal.any([signal, controller.signal]) : controller.signal;
  let timer = null;
  let settled = false;
  let finish = () => {};
  const promise = new Promise((resolve) => {
    // ORDER A2 item 8: `provider` on the result -- {status, type} of the provider's reply when the call itself failed, else absent
    const done = (sorter, failed = null, shape = '') => { if (settled) return; settled = true; clearTimeout(timer); resolve({ sorter, ms: Math.max(0, now() - started), ...(shape ? { shape } : {}), ...(failed ? { provider: failed } : {}) }); };
    finish = done;
    timer = setTimeout(() => { controller.abort(); done('timeout'); }, timeoutMs);
    try {
      const caller = typeof ask === 'function' ? ask : defaultAsk;
      Promise.resolve()
        .then(() => (settled ? '' : caller({
          providerUrl, headers, model: sorterModel(env), system: turn && turn.open === true ? WITNESS_SYSTEM : FRONT_SORTER_SYSTEM,
          user: sorterInput(messages, turn), maxTokens: turn && turn.open === true ? WITNESS_MAX_TOKENS : FRONT_SORTER_MAX_TOKENS, signal: callSignal, provider: provider || PLAIN_PROVIDER,
        })))
        .then((raw) => { const reply = readSorterReply(raw, { open: !!turn && turn.open === true }); done(reply.sorter, null, reply.shape); }, (error) => done('error', (provider || PLAIN_PROVIDER).failureOf(error)));
    } catch {
      done('error');
    }
  });
  // A cancelled run resolves at once as 'error' (nobody awaits it: the turn that cancelled it has left).
  return { promise, cancel: () => { try { controller.abort(); } catch { /* nothing to cancel */ } finish('error'); } };
}
