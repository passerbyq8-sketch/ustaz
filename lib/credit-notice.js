// lib/credit-notice.js -- THE OWNER'S WORD OF 31 DECEMBER 2026: WHEN THE MODEL'S CREDIT IS SPENT, THE READER IS TOLD SO.
//
// MEASURED on ezik-v200 (the real handler, every model call answered with the provider's 400 "Your credit balance is too low ..."):
// every adult, teen, call and image turn ended on «تعذَّر توليدُ الجوابِ الآن. أعِدْ إرسالَ سؤالِك من فضلك.» and a turn in another
// language on "Please try again in a moment" -- a request to send again what cannot be answered until the credit is topped up.
//
// WHAT THIS IS. A wrapper of the response, for the reason lib/empty-answer.js gives for its own: the rule belongs to the response and
// not to any one of the handler's exits. lib/provider-key.js says, of a refusal whose body its caller has read, that the credit is
// spent and that no key of ours can serve this turn (`withSpentWatch`, `tellIfSpent`). At that word, IF NO TEXT OF THE TURN IS ON THE
// READER'S PAGE YET, the one sentence below goes out, the stream ends, whatever the handler writes afterwards goes nowhere, and the
// turn is left as a turn whose reader has gone (`res.__creditNotice`, read by api/ask.js deriveReaderDepartureSignal).
// A turn that has text on the page is not touched: it ends as it always did.
//
// Every other refusal -- a wrong key, a limit of calls, an overload, a request refused as sent -- keeps the sentence it had.
import { withSpentWatch } from './provider-key.js';

/** What the reader reads. Its renditions in the other languages stand in lib/lang/fixed.js. */
export const CREDIT_SPENT_TEXT = 'انتهى رصيد الذكاء الاصطناعي في عزك، والمحادثة متوقفة حتى يُعاد شحنه. بقية الأقسام تعمل كالمعتاد.';
/** The answer log's closed flag for such a turn. */
export const CREDIT_SPENT_FLAG = 'credit_spent';

const TEXT_FRAME = /"type"\s*:\s*"content_block_delta"[\s\S]*"text_delta"/;
const frame = (event) => 'data: ' + JSON.stringify(event) + '\n\n';
const HEAD_METHODS = ['status', 'setHeader', 'removeHeader', 'writeHead', 'flushHeaders', 'json', 'send'];

/**
 * Run one answer with the notice ready: `run()`'s own result, always.
 * @param {object} res       the response the answer is written to
 * @param {function} run     the handler's work
 * @param {function} [onSaid] told once, when the notice goes out (the answer log)
 */
export function withCreditNotice(res, run, onSaid = null) {
  if (!res || typeof res.write !== 'function' || typeof res.end !== 'function' || res.__creditNotice) return run();
  const gone = new AbortController();
  res.__creditNotice = gone.signal;
  const write = res.write.bind(res);
  const end = res.end.bind(res);
  let over = false;     // the notice is out: nothing after it reaches the reader
  let textSeen = false; // text of this turn is on the page
  let ended = false;
  for (const name of HEAD_METHODS) {
    if (typeof res[name] !== 'function') continue;
    const real = res[name].bind(res);
    res[name] = (...args) => (over ? res : real(...args));
  }
  res.write = (chunk, ...rest) => {
    if (over) return true;
    if (!textSeen && TEXT_FRAME.test(typeof chunk === 'string' ? chunk : String(chunk ?? ''))) textSeen = true;
    return write(chunk, ...rest);
  };
  res.end = (...args) => { if (over) return res; ended = true; return end(...args); };

  const isStream = () => { try { return /text\/event-stream/i.test(String((res.getHeader && res.getHeader('Content-Type')) || '')); } catch { return false; } };
  const say = () => {
    if (over || textSeen || ended || res.writableEnded === true) return;
    if (res.headersSent === true && !isStream()) return; // another kind of reply has begun
    if (res.headersSent !== true) {
      res.status(200);
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();
    }
    // through the response as the handler sees it, so that every observer installed on it (the empty-answer rule, the silence timer) sees the text
    res.write(frame({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: CREDIT_SPENT_TEXT } }));
    res.write(frame({ type: 'message_stop' }));
    over = true;
    console.warn('[credit-notice]', { said: true });
    if (typeof onSaid === 'function') { try { onSaid(); } catch { /* a log never fails an answer */ } }
    end();
    gone.abort();
  };
  return withSpentWatch(say, run);
}
