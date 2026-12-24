// CC31 I (2026-12-22): THE ENCYCLOPEDIA'S INDEXES, OPENED AND SEARCHED APART FROM THE THREAD THAT SERVES THE TURN.
// MEASURED (LIVE15, three cold instances; the lead's clone): opened on the serving thread, the prebuilt records index held the process for 661
// to 707 ms in one stretch and the sections index for about 1,580 ms; while such a stretch runs no reply is read and no timer fires, and a
// reply that came in time is thrown away as late (the phrases, twice; the reading at 2,859 and 3,294 ms of 3,500).
// This file is the body of ONE worker thread of Node (node:worker_threads; no native module). It opens the index an adult's gather reads --
// the module's own openers, in this thread's own copy of lib/encyclopedia.js -- says so once, and answers each search it is sent with what
// searchStoredCorpus itself returns. It decides nothing: the options are the caller's. lib/encyclopedia.js starts it (startApart), finds this
// file the way the data files are found, and falls back to the index built in steps where it cannot be started, dies or does not answer.
//   in   workerData { prebuilt, sections }                    what the gather asks to be opened
//   out  { type: 'ready', ok, opened }                         once: opened is encyclopediaOpened's closed word in this thread
//   in   { type: 'search', id, query, limit, sections }
//   out  { type: 'found', id, records, queryTokens, recordCount } | { type: 'found', id, failed: true }
import { parentPort, workerData } from 'node:worker_threads';
import { warmEncyclopedia, searchStoredCorpus, encyclopediaOpened } from './encyclopedia.js';

const asked = workerData && typeof workerData === 'object' ? workerData : {};
const prebuilt = asked.prebuilt === true;
const sections = asked.sections === true;

if (parentPort) {
  parentPort.on('message', (message) => {
    if (!message || message.type !== 'search') return;
    const options = { ...(Number.isFinite(message.limit) ? { limit: message.limit } : {}), ...(message.sections === true ? { sections: true } : {}) };
    Promise.resolve().then(() => searchStoredCorpus(message.query, options)).then((found) => {
      // (a record's mark is not enumerable and does not cross threads: the serving thread sets it again on what it is given)
      parentPort.postMessage({ type: 'found', id: message.id, records: found.records.map((record) => ({ ...record })), queryTokens: found.queryTokens, recordCount: found.recordCount });
    }).catch(() => { parentPort.postMessage({ type: 'found', id: message.id, failed: true }); });
  });
  warmEncyclopedia({ prebuilt, sections }).then(
    (ok) => { parentPort.postMessage({ type: 'ready', ok: ok === true, opened: encyclopediaOpened({ sections }) }); },
    () => { parentPort.postMessage({ type: 'ready', ok: false, opened: 'none' }); },
  );
}
