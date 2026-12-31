// lib/provider-key.js -- ORDER CREDIT-KEY (2026-12-17): THE ONE PLACE THAT READS THE ANTHROPIC KEYS AND SENDS A CALL TO ANTHROPIC.
//
// WHY. The owner's second plan gives an organisation of its own a monthly API credit, with no card behind it: when the credit is
// spent the provider refuses that organisation's calls until the next month. Every call of this server tries that key first, and
// a call it refuses is sent again at once under the key the server always used, so the reader notices nothing.
//
// TWO KEYS. process.env.ANTHROPIC_API_KEY is the key the server always used (`main`); process.env.ANTHROPIC_API_KEY_CREDIT is the
// credit's (`credit`). WITH THE SECOND ONE UNSET THIS FILE IS A PASS-THROUGH: the caller's own url and init go to fetch as they
// were handed in and the provider's own response comes back -- no second call, no wait, no log word.
//
// THE ONE INVARIANT (the order of the second round, 17 December 2026): A FAULT OF THE CREDIT'S ORGANISATION NEVER LOSES A CALL THE
// MAIN KEY WOULD HAVE SERVED. So the move hangs on no list and no wording:
//   any 4xx under the credit key      the same call goes out at once under the main key. A 4xx of the credit key is never handed to
//                                     the layers above: whether a request is good is the main key's judgement alone
//   5xx, 529, a connection that fails  handed on as it came, unread; what is tried again is lib/provider-call.js's policy, unchanged
// A request that is refused as sent is therefore sent twice here, once per key, at no cost in tokens; the layers above see the main
// key's refusal once, as they always did. This is the one send to the network, UNDER that file's retry and under every rule that
// records a refusal or acts on it: a move spends no retry and leaves no failure word.
//
// HOW LONG THE CREDIT KEY THEN RESTS (this server instance's own memory). Only here is a message looked at, and only to set the rest:
//   401, 402, 403, the word `billing_error`, a 400 that says the credit is spent or a spend limit is reached     30 minutes
//   429                                                                                                          1 minute
//   404 (a model that organisation does not have concerns that model alone)                                      none
//   any other 4xx       5 minutes IF the main key then serves that very call (the key was refused, not the request); else none
//
// TEXT ON THE READER'S PAGE. A call is moved only off a refusal, before any reply to it has begun, so nothing of it can be on the
// page. Once a reply has begun (200) the call is never sent again from here, whatever becomes of its stream.
//
// TRANSPARENT. The main key's reply is handed on exactly as fetch gave it -- unread, unrebuilt, its message in it -- whether the credit
// key is set or not: that variable changes which key served, and nothing else. This file prints nothing and keeps nothing of a
// message or a key: a refusal's message is compared in memory and dropped.
import { AsyncLocalStorage } from 'node:async_hooks';

/** How long the credit key rests: its credit is spent or the key is refused; a rate limit; a refusal of no known kind that the main key did not share. */
export const CREDIT_PARK_REFUSED_MS = 30 * 60 * 1000;
export const CREDIT_PARK_LIMITED_MS = 60 * 1000;
export const CREDIT_PARK_UNEXPLAINED_MS = 5 * 60 * 1000;

// The provider's sentences: "Your credit balance is too low to access the Anthropic API. ...", "You have reached your specified API
// usage limits. ..." and "You have reached your specified workspace API usage limits. ..."
const EXHAUSTED_RE = /\bcredit balance (?:is )?too low\b|\breached your specified (?:workspace )?API usage limits\b/i;
// What an HTTP header can carry. A value pasted with a hidden character is never sent: the platform's own error quotes the value.
const HEADER_SAFE_RE = /^[\x21-\x7e]+$/;

let parkedUntil = 0;
const park = (ms) => { parkedUntil = Math.max(parkedUntil, Date.now() + ms); };

const mainOf = (env) => (env ? env.ANTHROPIC_API_KEY : process.env.ANTHROPIC_API_KEY);
const creditOf = (env) => (env ? env.ANTHROPIC_API_KEY_CREDIT : process.env.ANTHROPIC_API_KEY_CREDIT);

/** The key the server always used: what a caller puts in its headers, and whose absence it reports. `env` only where a caller is handed one. */
export function providerKey(env = null) {
  return mainOf(env);
}

/** The credit key as {key, usable}, or null when there is none (unset, blank, or the same key as `main`). */
function creditKey(env) {
  const key = String(creditOf(env) || '').trim();
  if (!key || key === String(mainOf(env) || '').trim()) return null;
  return { key, usable: HEADER_SAFE_RE.test(key) };
}

// ── WHICH KEY SERVED ─────────────────────────────────────────────────────────
// The answer log (lib/answer-log.js) opens this around one answer and is told one closed word per served call.
const servedLog = new AsyncLocalStorage();
/** Run `run` with `note('credit' | 'main')` told of every call it makes that was answered. Without a credit key it is `run()`. */
export function withServedKeyLog(note, run) {
  return creditKey(null) ? servedLog.run(note, run) : run();
}
function served(word) {
  const note = servedLog.getStore();
  if (note) { try { note(word); } catch { /* a log never fails a call */ } }
}

/** Does this refusal's body say that the credit is spent? */
function saysSpent(status, body) {
  let error = null;
  try { error = JSON.parse(body).error; } catch { /* not the provider's JSON */ }
  return !!error && (error.type === 'billing_error' || (status === 400 && EXHAUSTED_RE.test(String(error.message || ''))));
}

// ── WHO IS TOLD THAT THE CREDIT IS SPENT ─────────────────────────────────────
// CREDIT-NOTICE (2026-12-31, the owner's word: the reader is told that the credit is spent). lib/credit-notice.js opens this around one
// answer. The body of a refusal is read by whoever made the call, never here, so the caller hands it over: lib/provider-call.js, the log
// lines below, the translator. Said only when no key of ours can serve the turn: the reply is the main key's, and the credit key is
// unset, unusable or resting. The word alone is passed on, nothing of the body.
const spentWatch = new AsyncLocalStorage();
/** Run `run` with `told()` called when a call of it is refused because the credit is spent and no other key can serve. */
export function withSpentWatch(told, run) {
  return spentWatch.run(told, run);
}
/** A refused call, its body already read by the caller. Never throws; does nothing outside `withSpentWatch`. */
export function tellIfSpent(status, body) {
  const told = spentWatch.getStore();
  if (typeof told !== 'function' || !saysSpent(Number(status), typeof body === 'string' ? body : '')) return;
  const other = creditKey(null);
  const resting = parkedUntil > Date.now();
  if (other && other.usable && !resting) return;
  try { told(); } catch { /* the notice never fails a call */ }
}
// CC24 M1 (2026-12-18): WHAT A LOG LINE MAY SAY OF A REFUSED CALL. The twelve lines that tell of a provider's refusal (eleven in api/ask.js, one in
// api/tashkeel.js) wrote the first 200 to 300 characters of the refused reply: the provider's own message text, in the server log. The lead's
// ruling: that text is no longer written. Each line writes closed words instead --
//   status=<the status>   type=<the provider's error type, from the closed list below; a type not on it is `other`, no type at all is `none`>
//   credit=spent | credit=not_spent   the one word that tells "the organisation's credit is spent or its spending limit is reached" from
//                                     every other refusal: read by the rule that rests the credit key (saysSpent, above), so the two never differ
// -- and nothing of the body beside them: no message, no request id, no account detail.
const REFUSAL_TYPES = Object.freeze(['invalid_request_error', 'authentication_error', 'billing_error', 'permission_error', 'not_found_error',
  'request_too_large', 'rate_limit_error', 'api_error', 'timeout_error', 'overloaded_error']);
/** The closed words of one refused reply, for a log line. Never throws; never holds a character of the provider's message. A spent credit is told to the turn's watch (tellIfSpent). */
export function refusalWords(status, body) {
  const code = Number.isInteger(Number(status)) && Number(status) >= 100 && Number(status) <= 599 ? Number(status) : 0;
  const text = typeof body === 'string' ? body : '';
  tellIfSpent(code, text);
  let type = 'none';
  try { const error = JSON.parse(text).error; if (error && typeof error.type === 'string') type = REFUSAL_TYPES.includes(error.type) ? error.type : 'other'; } catch { /* not the provider's JSON */ }
  return 'status=' + code + ' type=' + type + ' credit=' + (saysSpent(code, text) ? 'spent' : 'not_spent');
}
const letGo = (response) => { try { Promise.resolve(response.body && response.body.cancel && response.body.cancel()).catch(() => {}); } catch { /* nothing to let go */ } };

/** The credit key was refused with a 4xx: set its rest. Nothing here is waited for. Returns whether the refusal is still unexplained. */
function restAfter(response) {
  const { status } = response;
  if (status === 401 || status === 402 || status === 403) park(CREDIT_PARK_REFUSED_MS);
  else if (status === 429) park(CREDIT_PARK_LIMITED_MS);
  else if (status !== 404) {
    Promise.resolve().then(() => response.text()).then((body) => { if (saysSpent(status, body)) park(CREDIT_PARK_REFUSED_MS); }).catch(() => {});
    return true;
  }
  letGo(response);
  return false;
}

async function sendWithCredit(send, url, init, credit) {
  let unexplained = false;
  if (credit.usable && Date.now() >= parkedUntil) {
    const first = await send(url, { ...init, headers: { ...init.headers, 'x-api-key': credit.key } });
    if (!(first && first.status >= 400 && first.status < 500)) {
      if (first && first.ok) served('credit');
      return first;
    }
    unexplained = restAfter(first);
  }
  const reply = await send(url, init);
  if (reply && reply.ok) {
    served('main');
    if (unexplained) park(CREDIT_PARK_UNEXPLAINED_MS);
  }
  return reply;
}

/**
 * One call to Anthropic. `init` carries the headers the caller built with providerKey(); the credit key replaces the key in them
 * for the one send that uses it. Resolves and rejects as fetch does; without a credit key it IS that fetch.
 *   const r = await anthropicFetch(ANTHROPIC_URL, { method: 'POST', headers, signal, body: JSON.stringify(payload) });
 *
 * @param {string} url
 * @param {object} init
 * @param {{fetchImpl?:function|null, env?:object|null}} options  fetchImpl: a caller's own transport (default: the global fetch at
 *   the moment of the call); env: only where the caller was handed an environment of its own
 */
export function anthropicFetch(url, init, { fetchImpl = null, env = null } = {}) {
  const send = typeof fetchImpl === 'function' ? fetchImpl : globalThis.fetch;
  const credit = creditKey(env);
  return credit ? sendWithCredit(send, url, init, credit) : send(url, init);
}
