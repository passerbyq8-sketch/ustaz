// lib/cc52-ahead.js -- ORDER CC52, F (2026-12-28): THE LOOKUP BEGINS WHERE THE HADITH ENDS, NOT WHERE THE SENTENCE DOES.
// MEASURED (CC52-evidence/F-MEASURE.txt; the 308 saved replies sent as a stream): the reader's first sentence waits for nothing of the release's own but the word after its end; where it quotes a hadith it
// waits for the library too -- the ladder, then each Sahih, then the graders, one after the other -- and the first of these was asked only once the sentence had ended, though the hadith's quotation had closed before.
// Here the requests the takhrij is about to make for that hadith (the ladder and the two Sahihs, the same address and the same body, made by the same runner) are sent as soon as the quotation closes, and the takhrij
// is handed the answer that is already on its way. NOTHING ELSE CHANGES: it reads the same answer by the same rules in the same order; an answer that failed is not kept, and is asked for again as it is today; an answer
// is handed over once; what no takhrij came for is thrown away. Only before the reader's first sentence, and for three hadiths at the most.
import { TAKHRIJ_LADDER_IDS, SHAYKHAYN_IDS } from './takhrij-ladder.js';

const AHEAD_MOST = 3;
const bodyKey = (url, init) => String((url && url.href) || url) + '\n' + String((init && init.body) || '');

/** The turn's one store of requests sent ahead: { ahead(url, init) sends and answers nothing, fetch(url, init) hands over what was sent, or asks }. */
export function requestsAhead(fetchImpl = null) {
  const real = (url, init) => (fetchImpl || globalThis.fetch)(url, init);
  const sent = new Map(); let taken = 0; let made = 0;
  const send = async (url, init) => {
    try {
      const response = await real(url, init); if (!response || !response.ok) return null;
      const text = await response.text(); const headers = response.headers;
      return { ok: true, status: response.status, url: response.url, redirected: response.redirected, headers: { get: (name) => (headers && headers.get ? headers.get(name) : null) }, text: async () => text };
    } catch { return null; }
  };
  return {
    ahead: async (url, init) => { const key = bodyKey(url, init); if (!sent.has(key)) { made += 1; sent.set(key, send(url, init)); } return { ok: false, status: 0 }; },
    fetch: async (url, init) => {
      const key = bodyKey(url, init); const waiting = sent.get(key); if (!waiting) return real(url, init);
      sent.delete(key); const got = await waiting; if (!got) return real(url, init);
      taken += 1; return got;
    },
    counts: () => ({ made, taken }),
  };
}

/** `hadithsIn(text)`: the hadiths of a text by the takhrij's own reader; `lookup`: its runner over the store's `ahead`; `known(matn)`: does the server's memory hold it already (then no request will be made)? */
export function lookupsAhead({ hadithsIn, lookup, known = null }) {
  const seen = new Set();
  return (text) => {
    for (const matn of hadithsIn(String(text || ''))) {
      if (seen.has(matn) || seen.size >= AHEAD_MOST) continue;
      seen.add(matn);
      (async () => {
        if (known && await known(matn)) return;
        await Promise.all([TAKHRIJ_LADDER_IDS, ...SHAYKHAYN_IDS.map((id) => [id])].map((bookIds) => lookup([matn], { bookIds })));
      })().catch(() => {});
    }
  };
}
