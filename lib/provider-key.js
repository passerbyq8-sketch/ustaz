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
// THE LOWEST LAYER. This is the one send to the network, UNDER lib/provider-call.js's retry and under every rule that records a
// provider's refusal or acts on it. A refusal of the credit key is not "the provider refused the request as sent": the layers above
// never see it -- it spends no retry and leaves no failure word, no flag, no note. What they see is the main key's reply.
//
// WHAT MOVES A CALL FROM `credit` TO `main`, AND NOTHING ELSE DOES (https://platform.claude.com/docs/en/api/errors, 17 December 2026):
//   401, 403 (the key is not valid, the organisation is suspended)   decided by the status; the credit key is parked 30 minutes
//   402, or the closed word `billing_error` under any status         decided by the status or the word; parked 30 minutes
//   429 (a new organisation starts with low limits)                  decided by the status; parked 1 minute
//   400 `invalid_request_error` whose message says that the credit   the one case that reads the message, in memory; parked 30
//     balance is too low, or that the spend limit the organisation   minutes
//     set for itself is reached
// Every other reply (another 400, 500, 529) and a connection that fails come back once, as they are: what is tried again after them
// is lib/provider-call.js's own policy, unchanged. The parking is this server instance's own, in memory.
//
// TEXT ON THE READER'S PAGE. A call is moved only off a refusal, before any reply to it has begun, so nothing of it can be on the
// page. Once a reply has begun (200) the call is never sent again from here, whatever becomes of its stream.
//
// THE PROVIDER'S MESSAGE (the owner's rule of 18 August) is read here in memory, for the one comparison above, and is neither kept
// nor handed on: while the credit key is set, a refused call comes back with its status, the provider's closed error word and no
// message, so no caller can log one. A key is never in a log, an error or a reply.
import { AsyncLocalStorage } from 'node:async_hooks';

/** How long the credit key rests after its credit ran out or the key was refused, and after a rate limit. */
export const CREDIT_PARK_REFUSED_MS = 30 * 60 * 1000;
export const CREDIT_PARK_LIMITED_MS = 60 * 1000;

// The provider's sentences: "Your credit balance is too low to access the Anthropic API. ...", "You have reached your specified API
// usage limits. ..." and "You have reached your specified workspace API usage limits. ..."
const EXHAUSTED_RE = /\bcredit balance (?:is )?too low\b|\breached your specified (?:workspace )?API usage limits\b/i;
const CLOSED_WORD_RE = /^[a-z][a-z0-9_]{0,39}$/;
// What an HTTP header can carry. A value pasted with a hidden character is never sent: the platform's own error quotes the value.
const HEADER_SAFE_RE = /^[\x21-\x7e]+$/;

let parkedUntil = 0;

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

const bodyOf = async (response) => { try { return String(await response.text()); } catch { return ''; } };
const errorOf = (body) => { try { const e = JSON.parse(body).error; return e && typeof e === 'object' ? e : {}; } catch { return {}; } };

/** A refused reply as the callers read one, with the provider's closed error word and nothing else of its body. */
function closedReply(response, body) {
  const { type } = errorOf(body);
  const closed = JSON.stringify({ type: 'error', error: { type: typeof type === 'string' && CLOSED_WORD_RE.test(type) ? type : '' } });
  return { ok: false, status: response.status, headers: response.headers, text: async () => closed, json: async () => JSON.parse(closed) };
}

/** How long a refusal of the credit key parks it; 0: it is no refusal of the key, and the call does not move. */
const restByStatus = (status) => (status === 401 || status === 402 || status === 403 ? CREDIT_PARK_REFUSED_MS : status === 429 ? CREDIT_PARK_LIMITED_MS : 0);
const restByBody = (status, body) => {
  const { type, message } = errorOf(body);
  return type === 'billing_error' || (status === 400 && type === 'invalid_request_error' && EXHAUSTED_RE.test(String(message || ''))) ? CREDIT_PARK_REFUSED_MS : 0;
};

async function sendWithCredit(send, url, init, credit) {
  if (credit.usable && Date.now() >= parkedUntil) {
    const first = await send(url, { ...init, headers: { ...init.headers, 'x-api-key': credit.key } });
    if (!first) return first;
    if (first.ok) { served('credit'); return first; }
    let rest = restByStatus(first.status);
    if (rest) {
      // decided before a byte of the body is read; the body is let go
      try { const gone = first.body && first.body.cancel && first.body.cancel(); if (gone && gone.catch) gone.catch(() => {}); } catch { /* nothing to let go */ }
    } else {
      const body = await bodyOf(first);
      rest = restByBody(first.status, body);
      if (!rest) return closedReply(first, body);
    }
    parkedUntil = Math.max(parkedUntil, Date.now() + rest);
  }
  const reply = await send(url, init);
  if (!reply) return reply;
  if (reply.ok) { served('main'); return reply; }
  return closedReply(reply, await bodyOf(reply));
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
