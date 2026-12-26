// Service worker for المربّي (step 6 / 6b). SEVEN policies, in strict order:
//   network-only: EVERY /api/* request -- never cached. A cached AI/fatwa reply is a stale
//                 religious answer to a NEW question; a cached report is a report that never
//                 arrives. Both are worse than no cache at all. (First condition in fetch.)
//   network-first: the app shell -- navigations and the HTML entry points (/ and /index.html).
//                 Always fetched fresh; the cached copy is only an offline fallback. This is why
//                 a forgotten version bump can NO LONGER strand a user on a dead build (6b).
//   stale-while-revalidate: every same-origin data file (*.json) EXCEPT the two sealed mushaf
//                 files -- so adhkar.json, worship-display.json and manifest.json. The stored copy
//                 is served IMMEDIATELY and a background fetch refreshes it for the NEXT read.
//                 Item 80: cache-first with no revalidation froze a changed adhkar.json on every
//                 phone that had ever opened the app until a human remembered to bump the cache
//                 name -- the same 'human discipline is not a deploy mechanism' defect 6b fixed
//                 for the shell. A FAILED background fetch changes NOTHING: the stored copy is
//                 never dropped, so a reader with no network keeps the adhkar they already have.
//   cache-first, capped: the 604 printed mushaf pages, in a store of their OWN whose name
//                 carries no version (item 33). Immutable scans, so a shipment must not
//                 sweep them; bounded and evicted, so paging the book cannot fill a phone.
//   cache-first : the icons and the watermark + the Google Fonts CSS/font files -- immutable or
//                 rarely changing, and none of them carries text that can go stale.
//   ignored     : every other origin (everyayah.com recitation audio, the one cdnjs bundle that
//                 mammoth is fetched from when a reader attaches a .docx) -- left entirely to
//                 the network; the SW never intercepts them. unpkg and jsdelivr are no longer
//                 among them: item 32 took React off unpkg and @babel/standalone off jsdelivr,
//                 and the page reaches neither host at all. ITEM 42-B took the PDF bundle off
//                 cdnjs as well -- the export is the browser's own print engine now and fetches
//                 nothing -- so ONE bundle is named here where two used to be.
//   the reader's own first: every same-origin file under /baraem/ that is not a navigation --
//                 the children's section (ORDER KIDS11). What a parent chose to keep on the
//                 device sits in a store of the section's OWN whose name carries no version; a
//                 file found there is answered from it, a Range request with a true 206, and a
//                 file NOT found there is handed on to the policies above exactly as before. It
//                 is decided after network-only and network-first, and it reads no other store.
//
// OFFLINE BOOT IS POSSIBLE NOW, and this note is what it replaced. It used to read: "OFFLINE
//    BOOT IS NOT POSSIBLE while React/Babel/html2pdf/mammoth load from unpkg + cdnjs
//    (cross-origin <script> tags in index.html) ... for true offline boot those libraries must
//    be self-hosted from this origin. NOT done here." Item 32 did it: the two React bundles are
//    served from /vendor, @babel/standalone is gone entirely (the JSX is compiled before the
//    commit, into /app.js), and all three are in CORE above. A reader who has visited once
//    boots with no network.
//    ONE CDN SCRIPT REMAINS AND IT DOES NOT BLOCK A BOOT: mammoth is fetched from cdnjs the
//    first time a reader attaches a .docx, and never otherwise. An offline reader loses that
//    one feature and nothing else -- the app itself renders.
//    IT USED TO BE TWO. Item 42-B measured the PDF bundle drawing every run of Arabic with a
//    left-to-right base direction -- words glued together, the title glued to itself, and a
//    flattened image of the page instead of text -- and took it out of the tree entirely. The
//    export is window.print() now: it composes the document with the browser's own print engine
//    under @media print, fetches NOTHING, and therefore works with no network at all. That is
//    one fewer third-party origin this worker has to ignore, and one more feature that survives
//    going offline. The line above this one still quotes the note as it read before item 32;
//    that quotation is a record and is left exactly as it was.
//
// The cache name carries a VERSION. Bump it on every ship (v1 -> v2 -> ...): the changed SW
// file makes the browser install the new worker, `activate` deletes every non-matching cache,
// and skipWaiting + clients.claim hand control to the new build IMMEDIATELY -- no tester left
// stranded on a dead build. The HTML shell is network-first (6b) so it is always fresh online
// regardless of the version; the bump refreshes the CACHE-FIRST assets (icons/fonts). The JSON
// data files no longer NEED the bump -- they revalidate themselves -- but they still honour it.
const CACHE = 'ezik-v182';
// '/index.html' is NOT here. Vercel serves this document byte-identically for '/' and for
// '/index.html', so precaching both downloaded the whole shell TWICE on every cold visit --
// a second copy of the 193566 bytes '/' already holds. The network-first branch below still
// cache.put()s the shell on every successful load, so the offline fallback keeps working from
// the '/' entry.
//
// ITEM 115-ب. That figure used to be a TRANSFER size (298686 bytes), and a transfer size is a
// number nothing in this repository can check: it depends on the CDN's encoder, its settings
// and its version, none of which are in the tree. It had also stopped being true -- this shell
// compresses to nothing near it today. So the figure is stated on DISK, where B14 below
// re-measures it on every gate run and fails on any drift.
const CORE = [
  '/',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
  // The chat's watermark. Precached for the same reason the three icons above it are: it is
  // painted on the first screen the app opens, and an offline reader that had never fetched
  // it would meet an empty box behind the conversation.
  '/icon-watermark.png',
  '/adhkar.json',
  // The owner's split of category 27 into the morning and the evening doors. It is here for
  // the reason adhkar.json is: the adhkar screen cannot draw those two doors without it, and a
  // reader who has visited once must find them offline rather than falling back to the single
  // undivided group. It is 7182 bytes -- the smallest entry in CORE after manifest.json.
  '/adhkar-split-27.json',
  // ITEM 2. The forty of an-Nawawi, the whole list the arbaeen screen draws -- since item 89 the
  // forty-two of alnawawiforty.com, which replaced the fifty with Ibn Rajab's additions. It is
  // here for the reason adhkar.json is: the screen has no second supply -- no service, no model
  // call, no retrieval -- so a reader who has visited once and opens it with no network met an
  // EMPTY section rather than the book. It is 47288 bytes. The explanation
  // that goes under each hadith is a second file, and it is NOT here: see the end of IDLE.
  '/arbaeen.json',
  // The tafsir of the daily verse, one record per reference the verse card can land on. It is
  // here for a sharper form of the same reason: that card is on the FIRST screen the app opens,
  // so the offline gap was not one section a reader chose to visit but the tafsir door on the
  // home screen resolving to nothing. It is 23984 bytes.
  '/daily-tafsir.json',
  // ITEM 87. The day from waking to sleeping -- 138 rows in eight phases, the whole corpus
  // that section draws. It is here for the reason arbaeen.json is: the section has no second
  // supply -- no service, no model call, no retrieval -- so a reader who has visited once and
  // opens it with no network would meet an EMPTY list rather than the matn. It is 84759 bytes.
  '/sunan-day.json',
  // ITEM 32. The three files the first paint cannot happen without, self-hosted from this origin
  // since the three render-blocking CDN tags left index.html. They are here for the reason the
  // note at the top of this file used to say was impossible: with React and the app bundle on
  // the same origin, and precached, a reader who has visited once can now BOOT offline. Before
  // this commit the shell was cached and the app it needed was not, so an offline reader met a
  // page that loaded and then never rendered.
  '/app.js',
  '/vendor/react.umd.js',
  '/vendor/react-dom.umd.js',
  // ITEM 85. The two faces the FIRST SCREEN actually pulls, self-hosted since the boot stopped
  // waiting on fonts.googleapis.com. They are here for the reason the three files above are:
  // the chat is painted in Noto Naskh Arabic -- index.html gives the istana_33 identity
  // --vt-font:'Noto Naskh Arabic' and maps --ez-ui-font onto it -- and a reader who has visited
  // once would otherwise meet the whole conversation in the UA's fallback serif. Measured, not
  // assumed: a cold headless boot on a returning profile requests these two and no other font
  // file. The rest of /fonts (19 files then; 15 since ITEM 74 added the four Latin ones below) is left to the runtime arm below, which caches each one the
  // first time a screen asks for it.
  '/fonts/RrQKbpV-9Dd1b1OAGA6M9PkyDuVBeN2DHV20Lg.woff2',
  '/fonts/RrQKbpV-9Dd1b1OAGA6M9PkyDuVBeN2GHV0.woff2',
  // ITEM 74. The LATIN faces of Tajawal (the interface font), its four weights, so that the English interface is painted in its own
  // face from the cache and a reader who has visited once can read English with no network (the Arabic faces of the same family
  // stay with the runtime arm below, as before).
  '/fonts/Iura6YBj_oCad4k1nzGBCw.woff2',
  '/fonts/Iurf6YBj_oCad4k1l8KiHrFpiQ.woff2',
  '/fonts/Iurf6YBj_oCad4k1l4qkHrFpiQ.woff2',
  '/fonts/Iurf6YBj_oCad4k1l5anHrFpiQ.woff2',
  // UI-LIB 44-5. The three item-110 stylesheets app.js links at boot (EZ110_CSS, EZ110_SAFE_CSS, EZ110_FIX_CSS). The
  // document is hidden until the first of them answers, so after an update reload they must come from this store,
  // not the network: a reader met a broken look for a moment while they were fetched again.
  '/ez110/ez110.css',
  '/ez110/ez110-safe.css',
  '/ez110/ez110-fix.css',
];

// ---------------------------------------------------------------------------
// ITEM 91-A. THE STORAGE QUOTA, MANAGED.
//
// MEASURED BEFORE: this worker had ZERO quota management. No estimate before the first write,
// no persistence request, no eviction rule, no retry. Item 93 taught a failed cache.add to be
// COUNTED and NAMED and stopped there deliberately -- it recorded, it did not recover. So on a
// phone with a full disk the whole sequence was: install writes, every entry rejects, the
// counter fills, activate sweeps the OLD store anyway, and the reader is left holding a new
// cache that is empty and an old cache that is gone. Nothing made room and nothing tried again.
//
// FOUR THINGS CHANGE AND NOTHING ELSE DOES. An estimate before the first write; one request for
// persistence whose refusal is not an error; a reason attached to every recorded failure; and an
// eviction rule that deletes OLD stores -- never the current one -- and retries once. The
// revalidation branch (item 80), the sealed-mushaf exclusion (item 90) and the rule that a dead
// network never costs a reader the copy they already have are all untouched.
// ---------------------------------------------------------------------------

// The measured cost of CORE, byte for byte, at the commit that cut this constant:
//   /  (index.html) 193566 + app.js 3157982 + icon-watermark.png 368386
//   + adhkar.json 177310 + vendor/react-dom.umd.js 131835 + sunan-day.json 84759
//   + arbaeen.json 47288 + daily-tafsir.json 23984 + icon-512.png 39886
//   + vendor/react.umd.js 10751 + adhkar-split-27.json 7182 + icon-maskable-512.png 21789
//   + icon-192.png 9275 + manifest.json 533
//   + fonts/RrQKbpV-9Dd1b1OAGA6M9PkyDuVBeN2DHV20Lg.woff2 94032   (Noto Naskh Arabic, arabic)
//   + fonts/RrQKbpV-9Dd1b1OAGA6M9PkyDuVBeN2GHV0.woff2 19696      (Noto Naskh Arabic, latin)
//   + fonts/Iura6YBj_oCad4k1nzGBCw.woff2 10256 + fonts/Iurf6YBj_oCad4k1l8KiHrFpiQ.woff2 9900
//   + fonts/Iurf6YBj_oCad4k1l4qkHrFpiQ.woff2 9996 + fonts/Iurf6YBj_oCad4k1l5anHrFpiQ.woff2 10584   (Tajawal, latin, the four weights)
//   + ez110/ez110.css 312801 + ez110/ez110-safe.css 4698 + ez110/ez110-fix.css 1845   (UI-LIB 44-5: the item-110 sheets)
// quest-bank-integrity-guard.cjs B12 re-derives this sum from the files on disk and FAILS on any
// deviation, so a shell that grows cannot quietly leave the pre-check reading a number that
// stopped being true.
// ITEM 33 / ITEM 112. The table above and this CONSTANT are both measured and both TRUE OF THE
// DISK -- and the second half of that sentence is newer than it looks. This number used to be
// allowed to TRAIL, on the reasoning that a pre-check reserving too little room only makes
// install pessimistic while one reserving too much could refuse a phone that had the space, so
// B12 failed downward only. Item 112 ended the allowance in BOTH directions: a CORE file that
// SHRANK left the constant overstating CORE, CORE_NEED (1.5x) became stricter than the files
// justified, and nothing anywhere went red. B12 now re-derives the sum on every gate run and
// fails on any difference either way.
// SO IT IS NOT A NUMBER ANY ONE ROUND OWNS. It is re-cut by `node tools/core-bytes.cjs --write`
// and never by hand from the table above, and whoever moves a file that CORE names re-cuts this
// constant, that table, and the sw.js digest in quest-bank-integrity-guard.cjs in the SAME
// commit -- item 89-b is the worked example. CACHE is untouched by all of it: the store name is
// a ship decision and the merge round owns the bump.
const CORE_BYTES = 4748334;
// The safe margin: half again as much as CORE measures. The Cache API stores request and
// response headers beside every body, a gzipped transfer is stored decompressed, and a constant
// re-cut by hand always trails the files it describes by some amount.
const CORE_NEED = CORE_BYTES + Math.floor(CORE_BYTES / 2);

// What the app is allowed to ask this worker about its storage. Item 93 opened this channel with
// a count and a list of names; 91-A adds WHY each entry failed and what was done about it.
const storageState = {
  persist: 'not-asked',       // granted | denied | unavailable | not-asked
  estimate: 'not-taken',      // {quota,usage,free,need} | unavailable | not-taken
  precacheSkipped: null,      // null | 'quota'   -- what INSTALL decided
  activateRetry: 'none',      // none | done | still-full
  evicted: 0,                 // old stores deleted to make room (never the current one)
  retried: 0,                 // entries re-attempted after an eviction
  // ITEM 93-B: how the end-of-install brief went out. A number is how many clients were handed
  // it (0 is a real, expected answer -- see announceInstall); 'unavailable' means this browser
  // gives a worker no way to reach a page at all.
  announced: 'not-sent',      // 'not-sent' | 'unavailable' | <number of clients posted to>
};
// A live reference, not a copy, so anything holding it sees the current state.
self.ezikStorage = storageState;

// THREE REASONS, and the order matters. A full disk and a dead tunnel arrive as the same
// cache.add rejection at a caller that does not look, and they ask for opposite responses: one
// is recoverable by making room, the other only by waiting for a network. Matched on both name
// and message, because QuotaExceededError carries its identity in the name while a storage
// bucket failure carries it in the text.
function failureReason(e) {
  const name = (e && e.name) ? String(e.name) : '';
  const msg = (e && e.message) ? String(e.message) : String(e);
  const both = (name + ' ' + msg).toLowerCase();
  if (both.indexOf('quota') !== -1 || both.indexOf('exceeded') !== -1
    || both.indexOf('no space') !== -1 || both.indexOf('disk is full') !== -1) return 'quota';
  if (both.indexOf('network') !== -1 || both.indexOf('fetch') !== -1
    || both.indexOf('offline') !== -1 || both.indexOf('connection') !== -1) return 'network';
  return 'other';
}

// ABSENCE IS NOT A FAILURE. An older browser has no navigator.storage at all; this resolves to
// null and every caller below then behaves EXACTLY as this worker did before item 91-A -- it
// writes. A quota check that turned an old browser into a worker which caches nothing would be a
// far worse regression than the full disk it was added to handle.
function storageEstimate() {
  try {
    if (typeof navigator === 'undefined' || !navigator.storage
      || typeof navigator.storage.estimate !== 'function') return Promise.resolve(null);
    return navigator.storage.estimate().then((e) => (e || null), () => null);
  } catch (e) { return Promise.resolve(null); }
}

// TRUE means "write". An unknown quota is TRUE, deliberately -- see above.
function roomForCore() {
  return storageEstimate().then((est) => {
    if (!est || typeof est.quota !== 'number' || typeof est.usage !== 'number') {
      storageState.estimate = 'unavailable';
      return true;
    }
    const free = est.quota - est.usage;
    storageState.estimate = { quota: est.quota, usage: est.usage, free: free, need: CORE_NEED };
    return free >= CORE_NEED;
  });
}

// ONCE, and a refusal is not an error -- it is recorded and the worker carries on writing. Per
// the Storage spec estimate() is exposed to workers but persist() is [Exposed=Window], so in a
// real service worker this normally records "unavailable" and moves on, and the request that can
// actually be granted has to be made by the page. That call belongs in index.html, which this
// screen does not own; it is named in the report instead.
let persistAsked = false;
function askPersist() {
  if (persistAsked) return Promise.resolve();
  persistAsked = true;
  try {
    if (typeof navigator === 'undefined' || !navigator.storage
      || typeof navigator.storage.persist !== 'function') {
      storageState.persist = 'unavailable';
      return Promise.resolve();
    }
    return navigator.storage.persist().then(
      (granted) => { storageState.persist = granted ? 'granted' : 'denied'; },
      () => { storageState.persist = 'denied'; }
    );
  } catch (e) { storageState.persist = 'unavailable'; return Promise.resolve(); }
}

// THE EVICTION RULE, AND ITS ONE ABSOLUTE: old stores go, the CURRENT store never does.
// Deleting CACHE to make room for CACHE would throw away the entries that already landed in
// exchange for the space to write them again, and would take the offline fallback down with it.
// activate runs this same sweep -- but install runs BEFORE activate, so on a full disk the old
// store is still sitting there occupying exactly the space the write is short of.
function evictOld() {
  return caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then((done) => {
      const n = done.filter(Boolean).length;
      storageState.evicted += n;
      return n;
    })
    .catch(() => 0);
}

// S117 PERF. THESE TWO ARE STILL CACHED -- JUST NOT INSIDE install. quran-uthmani.json
// (1412005 bytes) and mushaf-layout.json (996528) are 2408533 bytes that no first screen
// reads: the shell renders the conversation, and both files are only reached from the mushaf.
// (ITEM 115-ب: these were transfer sizes -- 338409 and 151653 -- which nothing offline can
// verify and which had already gone stale. Stated on disk, and checked by B14.)
// Precaching them in install put them in flight during the window the first paint was waiting
// on. They now warm AFTER the boot goes idle, and they are never dropped -- offline readiness
// for the mushaf arrives a beat later on the very first visit and is identical on every visit
// after it.
//
// requestIdleCallback is a Window API; ServiceWorkerGlobalScope has no idle callback at all.
// So the real idle signal comes from the page (a postMessage sent from ITS requestIdleCallback,
// the same pattern as the registration in index.html), and the backstop half of that pattern --
// the timeout -- lives here for any client that never posts, such as a page served from an
// older cached build.
const IDLE = [
  '/quran-uthmani.json',
  '/mushaf-layout.json',
  // ITEM 4 OF THE REGISTER (OFFLINE). The three data files two sections are drawn from, and
  // nothing else can supply them: the names of Allah read the two sheets below and the worship
  // section reads the third. Until this entry a returning reader who had never opened either
  // section online could not open it with no network, because nothing precached these files
  // and the stale-while-revalidate branch only stores what a reader has already fetched.
  // They are here and NOT in CORE on purpose. The names sheet must never ride the boot -- that
  // is item 26's order, and guards/asmaa-attribution-guard.cjs holds both sheets out of CORE --
  // so they warm AFTER the boot goes idle, as the two mushaf files above do, and the worship
  // file travels with them rather than alone. warmIdle adds only what the store lacks, and the
  // fetch branch still serves all three stale-while-revalidate, so an edited sheet reaches the
  // reader on the next read without another bump. Their sizes on disk, in the order below: 153202,
  // 7180 and 18132 bytes.
  '/asmaa-dataset-final-r3.json',
  '/asmaa-rules-page-r2.json',
  '/worship-display.json',
  // ITEM 4 OF THE REGISTER (OFFLINE), PART TWO: THE NEW MUSHAF BOOTS WITH NO NETWORK. app.jsx
  // shows the reader as an iframe of /mushaf-lab/index.html, and until this entry nothing here
  // named mushaf-lab at all: offline, that navigation found no stored document and the mushaf did
  // not open. These are the same-origin files that page references and the files it boots from,
  // written EXACTLY as it requests them -- the ?v= query included, because the cache-first arm
  // matches the whole URL. The reader's script moved to ?v=5 in this same change: a store of this
  // name may already hold the previous script under ?v=4, and cache-first would keep serving it.
  // The three fixes of the reader, rebased onto this item, moved script and sheet both to ?v=7, for
  // the same reason; index.html itself is a navigation, network-first, so it names the new pair online.
  // The two mushaf files above are the rest of its boot. The per-page geometry is deliberately
  // NOT here: it arrives with the page downloads the reader chooses (see DOWNLOADS_CACHE below). quest-bank-integrity-guard.cjs B17 parses index.html and app.js in
  // mushaf-lab/ and fails when this list stops covering them.
  '/mushaf-lab/index.html',
  '/mushaf-lab/app.js?v=10',
  '/mushaf-lab/style.css?v=10',
  '/mushaf-lab/lab-i18n.js?v=1',
  '/mushaf-lab/manifest.webmanifest',
  '/mushaf-lab/icon-192.png',
  '/mushaf-lab/icon-512.png',
  '/mushaf-lab/data/tables.json',
  '/mushaf-lab/data/meta.json',
  '/mushaf-lab/data/imlaei.json',
  // The size table the downloads sheet reads. Small, and warmed so the sheet can still say what
  // is downloaded and how large each group is when the reader opens it with no network.
  '/mushaf-lab/data/offline-sizes.json',
  // YAHIMMAK («يهمّك»). The section's data and the book's own pages they are checked against:
  // not CORE, because the boot never needs them; warmed after the boot goes idle, as the explanation file
  // below is, so a reader who has visited once can open the section with no network. The sheikh's audio
  // streams from his own site, which this worker never intercepts (the cross-origin return below).
  // Dima's sourced thirty-day content is warmed with the other section data for offline reading.
  '/dima/dima-v1.json',
  '/dima/pack-manifest-v1.json',
  '/dima/pack-regular-002.json',
  '/dima/pack-regular-003.json',
  '/dima/pack-ramadan-001.json',
  '/dima/pack-dhul-hijjah-001.json',
  '/dima/pack-white-days-001.json',
  '/yahimmak.json',
  '/path-mutun.json',
  '/path-mutun-fill-1.json',
  '/yahimmak-book.json',
  // ITEM 89. The explanation, the narrator and the audio address of each of the
  // forty-two, which the arbaeen reader draws under the hadith. It is NOT in CORE: the boot and
  // the list never need it, and the app asks for it only the first time a reader opens a hadith.
  // It is warmed here, after the boot goes idle, so a reader who has visited once can read the
  // explanation with no network. Under the 2.5 MB line this list keeps for a file of this kind:
  // 272616 bytes. The audio itself is never stored by this worker.
  '/arbaeen-sharh.json',
];
const IDLE_BACKSTOP_MS = 1500;

// ITEM 93. A FAILED PRECACHE ENTRY IS NO LONGER SWALLOWED WHOLE. `cache.add(u).catch(() => {})`
// discarded the error and the fact of it together: install completed, the worker activated and
// claimed the page, and the store was quietly short an entry. Nothing was counted, nothing was
// logged, and the first person to find out was a reader who opened the app with no network and
// met a blank where adhkar.json should have been.
//
// THIS RECORDS. IT DOES NOT RECOVER. No retry, no quota management, no recovery surface: each is
// a decision with its own costs and none of them is this item. What changes is that the failure
// can be SEEN -- counted, named with its reason, and queryable from the page.
//
// SUCCESS BEHAVIOUR IS UNCHANGED, DELIBERATELY. An entry that stores, stores exactly as before.
// And install is still never REJECTED by a failure: rejecting it would strand a phone with a full
// disk on the previous worker entirely, which is a worse outcome than the gap it would report.
//
// SCOPE, MEASURED AND STATED: this covers the two PRECACHE paths -- install (CORE) and warmIdle
// (IDLE). The three `cache.put(...).catch(() => {})` in the fetch handlers below are deliberately
// left alone: a failed runtime put leaves the previous copy in place and the very next read
// retries it, whereas a failed precache entry is never attempted again. Recording those too would
// also grow this array once per request on a dead network, which is the quota management this
// item explicitly does not want.
const precacheFailures = [];
// ITEM 91-A: reason is now the CATEGORY (quota | network | other) and the raw browser text moved
// to error. Nothing read this channel yet, so the rename costs no reader; what it buys is a page
// able to tell "your disk is full" from "you are offline" without parsing a browser's prose.
function note(u, e, reason) {
  precacheFailures.push({ url: u, reason: reason, error: (e && e.message) || String(e) });
  // DevTools is the only channel a worker has to a human standing in front of the problem.
  if (typeof console !== 'undefined' && console.warn) {
    console.warn('[ezik sw] precache FAILED for ' + u + ' (' + reason + '): '
      + ((e && e.message) || e) + ' (' + precacheFailures.length + ' failed so far)');
  }
}
function dimaObject(value) { return !!value && typeof value === 'object' && !Array.isArray(value); }
function dimaPackValid(pack, entry, seasonal) {
  const text = value => typeof value === 'string' && value.trim().length > 0;
  if (!dimaObject(pack) || pack.schema !== 'ezik-dima-pack/1' || pack.language !== 'ar' || pack.audience !== 'all-ages' ||
      pack.id !== (seasonal ? entry.packId : entry.id) || !Number.isInteger(pack.version) || pack.version < 1 || pack.version !== entry.version ||
      pack.kind !== (seasonal ? 'seasonal' : 'regular') || !dimaObject(pack.sourceBase) || pack.sourceBase.path !== 'dima/dima-v1.json' ||
      pack.sourceBase.sha256 !== '371433227a7679dcd5a90dbb2fe93fffc0e9ac2d1e7093a3dbefe3bafae5cf48' ||
      !Array.isArray(pack.days) || pack.days.length !== entry.lastDay - entry.firstDay + 1) return false;
  if (seasonal) {
    if (!pack.season || pack.season.id !== entry.id || pack.season.hijriMonth !== entry.hijriMonth ||
        pack.season.firstDay !== entry.firstDay || pack.season.lastDay !== entry.lastDay) return false;
  } else if (pack.startDay !== entry.firstDay || pack.days.length !== 30) return false;
  const ids = new Set(), unique = id => { if (!text(id) || ids.has(id)) return false; ids.add(id); return true; };
  return pack.days.every((day, i) => {
    const position = entry.firstDay + i, prefix = 'dima.' + (seasonal ? entry.id : 'regular') + '.' + String(position).padStart(seasonal ? 2 : 3, '0');
    if (!day || day.position !== position || day.id !== prefix || !unique(day.id) || !/^l(0[1-9]|1[0-2])$/.test(day.lisanRef)) return false;
    for (const key of ['qalb', 'jawarih']) {
      const drop = day[key], id = prefix + '.' + key;
      if (!drop || drop.id !== id || !unique(drop.id) || drop.textKind !== 'guidance' || !text(drop.text) || !text(drop.note) ||
          !text(drop.src) || !text(drop.action) || !dimaObject(drop.verified) || !['quran', 'hadith', 'dhikr', 'dua', 'story', 'text', 'athar'].includes(drop.kind) ||
          drop.noteId !== id + '.note' || drop.actionId !== id + '.action' || !unique(drop.noteId) || !unique(drop.actionId)) return false;
    }
    return ['teaser', 'notification'].every(k => day[k] && day[k].id === prefix + '.' + k && unique(day[k].id) && text(day[k].text));
  });
}
// B10: only complete Dima revisions may replace a reader's offline copy.
function swDimaPath(path) { return /^\/dima\/pack-(?:manifest-v1|regular-\d{3}|(?:ramadan|dhul-hijjah|white-days)-\d{3})\.json$/.test(path); }
function swDimaValid(path, value) {
  if (!dimaObject(value)) return false;
  const version = entry => entry && Number.isInteger(entry.version) && entry.version > 0;
  const seasons = { ramadan: [9, 1, 30], 'dhul-hijjah': [12, 1, 10], 'white-days': [null, 13, 15] };
  if (path === '/dima/pack-manifest-v1.json') {
    const m = value, first = m.regular && m.regular[0];
    if (m.schema !== 'ezik-dima-manifest/1' || m.id !== 'dima-packs' || m.language !== 'ar' || !version(m) ||
        !m.legacy || m.legacy.path !== '/dima/dima-v1.json' || m.legacy.sha256 !== '371433227a7679dcd5a90dbb2fe93fffc0e9ac2d1e7093a3dbefe3bafae5cf48' ||
        m.legacy.packId !== 'dima-regular-001' || m.legacy.firstDay !== 1 || m.legacy.lastDay !== 30 ||
        !Array.isArray(m.regular) || !first || first.id !== 'dima-regular-001' || first.legacy !== true ||
        !Array.isArray(m.seasonal) || m.seasonal.length !== 3 || m.afterLast !== 'repeat-all-available') return false;
    if (!m.regular.every((entry, i) => version(entry) && entry.id === 'dima-regular-' + String(i + 1).padStart(3, '0') &&
        entry.firstDay === i * 30 + 1 && entry.lastDay === (i + 1) * 30 &&
        (i === 0 || entry.path === '/dima/pack-regular-' + String(i + 1).padStart(3, '0') + '.json'))) return false;
    if (!Object.entries(seasons).every(([id, range]) => {
      const e = m.seasonal.find(entry => entry && entry.id === id);
      return version(e) && e.hijriMonth === range[0] && e.firstDay === range[1] && e.lastDay === range[2] &&
        e.count === range[2] - range[1] + 1 && new RegExp('^dima-' + id + '-\\d{3}$').test(e.packId) &&
        e.path === '/dima/pack-' + e.packId.slice(5) + '.json';
    })) return false;
    const texts = [[m.notifications, 'repeat', 'dima.repeat.notification'], [m.notifications, 'later', 'dima.later.notification'],
      [m.labels, 'repeat', 'dima.repeat.label'], [m.labels, 'repeatHelp', 'dima.repeat.help'], [m.labels, 'season', 'dima.season.label']];
    return texts.every(([group, key, id]) => group && group[key] && group[key].id === id &&
      typeof group[key].text === 'string' && group[key].text.trim().length > 0) &&
      JSON.stringify(m.precedence) === JSON.stringify(['ramadan', 'dhul-hijjah', 'white-days', 'friday', 'regular']);
  }
  const regular = /^\/dima\/pack-regular-(\d{3})\.json$/.exec(path);
  if (regular) {
    const n = Number(regular[1]);
    return n >= 2 && dimaPackValid(value, { id: 'dima-regular-' + regular[1], version: value.version,
      firstDay: (n - 1) * 30 + 1, lastDay: n * 30 }, false);
  }
  const seasonal = /^\/dima\/pack-(ramadan|dhul-hijjah|white-days)-(\d{3})\.json$/.exec(path);
  if (!seasonal) return false;
  const id = seasonal[1], range = seasons[id];
  return dimaPackValid(value, { id, packId: 'dima-' + id + '-' + seasonal[2], version: value.version,
    hijriMonth: range[0], firstDay: range[1], lastDay: range[2] }, true);
}
async function swDimaResponseValid(path, response) {
  if (!response || response.status !== 200) return false;
  try { return swDimaValid(path, JSON.parse(await response.clone().text())); } catch (_) { return false; }
}
function swDimaAdd(cache, path) {
  return fetch(path).then(async response => {
    if (!await swDimaResponseValid(path, response)) throw new Error('Incomplete Dima pack: ' + path);
    return cache.put(path, response);
  });
}

function addOrNote(cache, u) {
  const add = () => { return swDimaPath(u) ? swDimaAdd(cache, u) : cache.add(u); };
  return add().catch((e) => {
    // ONLY a full disk is worth making room for. A dead network is recorded and left alone:
    // deleting a reader's old store cannot conjure the bytes, it only costs them what they had.
    const why = failureReason(e);
    if (why !== 'quota') { note(u, e, why); return undefined; }
    return evictOld().then(() => {
      storageState.retried++;
      // ONCE. A retry loop against a disk that is genuinely full is an install that never
      // settles, which strands the reader on the previous worker -- item 93's worst outcome.
      return add().catch((e2) => note(u, e2, failureReason(e2)));
    });
  });
}
// A live reference, not a copy, so anything holding it sees the current list.
self.ezikPrecacheFailures = precacheFailures;

// Cache-match first: the page prefetches quran-uthmani.json on its own idle callback, and the
// cache-first branch of fetch() below stores it. Re-adding it here would download 338KB twice.
let warming = null;
function warmIdle() {
  if (warming) return warming;
  warming = caches.open(CACHE).then((cache) => Promise.all(
    IDLE.map((u) => cache.match(u).then(async (hit) => (hit && (!swDimaPath(u) || await swDimaResponseValid(u, hit)) ? null : addOrNote(cache, u))))
  )).catch(() => {});
  return warming;
}

// The retry activate owns. Kept beside install because it writes the very same list.
function precacheCore() {
  return caches.open(CACHE).then((cache) => Promise.all(CORE.map((u) => addOrNote(cache, u))));
}

// ---------------------------------------------------------------------------
// ITEM 93-B. THE CHANNEL IS PUSHED, NOT ONLY PULLED.
//
// MEASURED BEFORE: item 93 counted every failed precache entry and named it, and 91-A added the
// reason and what was done about it -- and then left the whole record sitting behind a REQUEST.
// A page learns that its offline store is short an entry only if it thinks to ask, and the only
// people who think to ask are the ones already standing over a broken install. Every reader who
// does not ask meets the gap for the first time with no network, in front of a blank where
// adhkar.json should have been. A record nobody reads is the same silence item 93 set out to end,
// moved one step later.
//
// SO INSTALL ENDS BY HANDING THE BRIEF OUT. One postMessage per connected client, at the end of
// install, whether or not anybody asked.
//
// THIS OPENS A CHANNEL. IT BUILDS NOTHING ON TOP OF ONE. There is no recovery surface, no retry,
// no banner and no byte of index.html in this item -- the consumer belongs to the screen that
// owns the page, and shipping half of it here would put a message on a channel with a listener
// that does not exist yet. What is asserted is that the message goes out, that it names what
// failed and why, and that a worker with nobody listening installs exactly as it always did.
//
// FOUR THINGS MUST NOT HAPPEN, and each is a state the guard drives:
//   1. install must not reject because the report could not be delivered;
//   2. NO CLIENT AT ALL is the normal case, not an error -- the first install of a new worker
//      routinely runs before any page is controlled, and a worker that treated an empty client
//      list as a failure would report a failure on the healthiest install there is;
//   3. one client whose postMessage throws must not cost the other clients their copy;
//   4. a browser that exposes no clients.matchAll must record that and carry on.
const REPORT_TAG = 'precache-report';
function installSummary() {
  return {
    ezik: REPORT_TAG,
    // The count first, because it is the only field a consumer can branch on without parsing.
    failed: precacheFailures.length,
    // url + reason only. The raw browser text stays behind the pull channel: it is a debugging
    // aid, it is the one field whose shape no spec fixes, and a page that shows a reader
    // "TypeError: Failed to fetch" has told them nothing they can act on.
    entries: precacheFailures.map((f) => ({ url: f.url, reason: f.reason })),
    // What INSTALL decided, so a page can tell "seven entries failed" from "nothing was even
    // attempted because the disk could not hold CORE". They ask opposite things of the reader.
    skipped: storageState.precacheSkipped,
    persist: storageState.persist,
    evicted: storageState.evicted,
    retried: storageState.retried,
  };
}
function announceInstall() {
  const report = installSummary();
  // DevTools stays the channel to a human standing in front of the problem; the page is the
  // channel to the reader. Only a report with something in it is worth a line.
  if (report.failed && typeof console !== 'undefined' && console.warn) {
    console.warn('[ezik sw] install finished with ' + report.failed + ' precache failure(s): '
      + report.entries.map((e) => e.url + ' (' + e.reason + ')').join(', '));
  }
  try {
    if (!self.clients || typeof self.clients.matchAll !== 'function') {
      storageState.announced = 'unavailable';
      return Promise.resolve();
    }
    // includeUncontrolled, because on a FIRST install nothing is controlled yet and the page
    // that just registered this worker is exactly the one that wants the brief.
    return self.clients.matchAll({ includeUncontrolled: true, type: 'window' }).then((list) => {
      const clients = list || [];
      let sent = 0;
      for (const c of clients) {
        // Per client, so a page that has navigated away mid-install cannot take the others'
        // copy with it. A throw here is that page's problem and nobody else's.
        try {
          if (c && typeof c.postMessage === 'function') { c.postMessage(report); sent++; }
        } catch (e) { /* one dead client, not a failed install */ }
      }
      storageState.announced = sent;
    }, () => { storageState.announced = 'unavailable'; });
  } catch (e) {
    storageState.announced = 'unavailable';
    return Promise.resolve();
  }
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  // ITEM 91-A: ask for persistence once, estimate, and only then write. Add each entry
  // independently so one missing file cannot abort the whole precache.
  event.waitUntil(
    askPersist().then(roomForCore).then((room) => {
      if (!room) {
        // NOTHING IS WRITTEN. Starting a precache into a store that provably cannot hold it
        // buys one recorded failure per file and leaves the disk exactly as full as it was.
        // The reason is recorded and readable; install still settles, so the worker activates.
        storageState.precacheSkipped = 'quota';
        if (typeof console !== 'undefined' && console.warn) {
          console.warn('[ezik sw] precache SKIPPED: needs ' + CORE_NEED + ' bytes, '
            + (storageState.estimate && storageState.estimate.free) + ' free');
        }
        return undefined;
      }
      return precacheCore();
    })
      // ITEM 93-B. BOTH ARMS ANNOUNCE. The skip path is the one a reader most needs told about
      // -- nothing was written at all -- so a report that only fired after a successful precache
      // would be silent in exactly the state it exists for. And a rejection is re-thrown AFTER
      // the brief goes out rather than swallowed: install has never rejected here by design, and
      // turning the report into a new way to hide one would be its own defect.
      .then(announceInstall, (e) => announceInstall().then(() => { throw e; }))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      // ITEM 33. MUSHAF_CACHE IS EXEMPT FROM THE SWEEP, BY NAME. Every other store here is a
      // superseded SHIPMENT and deleting it is the point of this line; the mushaf pages are
      // not a shipment at all. Without this clause a version bump silently threw away every
      // page the reader had downloaded, of files that cannot change -- which is the defect
      // item 33 exists to close, and it lives in this filter and nowhere else.
      //
      // evictOld() above keeps the OPPOSITE rule deliberately: it sweeps everything but CACHE,
      // the mushaf store included. Its whole contract is 'make room for the shell, once, on a
      // disk that is genuinely full', and a reader who must choose between an app that opens
      // offline and pages they can fetch again keeps the app. Two contracts, two filters, and
      // the guard drives both so the asymmetry cannot become an accident.
      //
      // ITEM 4 OF THE REGISTER (OFFLINE): DOWNLOADS_CACHE is exempt for the same reason and by the
      // same clause. Everything in it is there because the reader pressed a download button, and
      // a ship that threw it away would take back what they chose to keep.
      //
      // ORDER KIDS11: BARAEM_CACHE is exempt for the same reason and by the same clause. It holds
      // what a parent chose to keep of the children's section; evictOld() still may sweep it, as
      // it may the two above.
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== MUSHAF_CACHE && k !== DOWNLOADS_CACHE && k !== BARAEM_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
      // ITEM 91-A. The sweep above has just deleted the old stores -- which is precisely the
      // space install was short of. Without this, a quota-skipped install would leave the reader
      // holding nothing at all: the new store empty and the old one swept. Once, and only when
      // install actually skipped; precacheSkipped is left as the record of what install did.
      .then(() => {
        if (storageState.precacheSkipped !== 'quota') return undefined;
        return roomForCore().then((room) => {
          if (!room) { storageState.activateRetry = 'still-full'; return undefined; }
          storageState.activateRetry = 'done';
          return precacheCore();
        });
      })
  );
  // Not inside waitUntil: activation must not wait on half a megabyte. The page normally beats
  // this by posting from its own idle callback; this only covers the clients that never do.
  setTimeout(warmIdle, IDLE_BACKSTOP_MS);
});

// The page's idle signal, and the item 93 precache report. Anything else posted here is ignored.
self.addEventListener('message', (event) => {
  if (event.data && event.data.ezik === 'warm') event.waitUntil(warmIdle());
  // ITEM 142: «حذف كل بياناتي» asks the worker -- the owner of every store -- to drop the mushaf
  // DOWNLOADS store. The page-scan store (MUSHAF_CACHE) is not touched: it holds no choice of the reader's.
  if (event.data && event.data.ezik === 'downloads-clear') event.waitUntil(caches.delete(DOWNLOADS_CACHE).catch(() => false));
  // Item 93: how many entries failed and which. Reporting only -- nothing is retried here.
  if (event.data && event.data.ezik === 'precache-status') {
    // ITEM 91-A: the count alone cannot tell a full disk from a dead tunnel, and the two ask
    // opposite things of the reader. The storage record travels on the same channel.
    const reply = {
      ezik: 'precache-status',
      failed: precacheFailures.length,
      entries: precacheFailures.slice(),
      storage: {
        persist: storageState.persist,
        estimate: storageState.estimate,
        precacheSkipped: storageState.precacheSkipped,
        activateRetry: storageState.activateRetry,
        evicted: storageState.evicted,
        retried: storageState.retried,
        // ITEM 93-B: so a page that asks can also tell whether it should have been TOLD --
        // 'unavailable' here means the push channel does not exist on this browser and the
        // pull channel is the only one there is.
        announced: storageState.announced,
        // ITEM 33: what the capped mushaf-page store did -- written, evicted, declined for
        // want of room, and rejected. Counters, not a list; see mushafState for why.
        mushaf: storageState.mushaf,
        // A-4: the POLICY, beside the counters. A page that offers to download a whole juz
        // has to do two things it cannot do from guesswork: state the eviction rule to the
        // reader, and refuse to start when the disk cannot hold the juz while leaving this
        // worker's own floor intact. Both numbers are READ FROM HERE rather than copied into
        // the client, because a second copy of a ceiling is a ceiling that drifts.
        mushafPolicy: { cap: MUSHAF_PAGE_CAP, minFree: MUSHAF_MIN_FREE },
      },
    };
    const port = event.ports && event.ports[0];
    if (port) port.postMessage(reply);
    else if (event.source && event.source.postMessage) event.source.postMessage(reply);
  }
});

// ---------------------------------------------------------------------------
// ITEM 33. THE PRINTED MUSHAF PAGES GET A STORE OF THEIR OWN, WITH A CEILING.
//
// MEASURED BEFORE: this worker did not name assets/madina-hafs anywhere -- not the directory,
// not the extension, not one path. The 604 page images therefore matched no branch above and
// landed in the LAST one, the generic same-origin cache-first arm, which cache.put()s whatever
// reaches it into CACHE. That single omission is three defects at once:
//
//   1. NO CEILING AND NO EVICTION. A reader who pages through the whole mushaf stores 66012516
//      bytes -- the measured sum of the 604 files on disk, mean 109292 bytes a page -- into a
//      store nothing bounds and nothing trims.
//   2. NO ESTIMATE. The quota machinery item 91-A built is consulted before CORE and before
//      nothing else in this file. These writes never asked whether there was room; they wrote
//      until the browser refused, and the refusal went to a catch that discarded it.
//   3. TIED TO THE SHIPMENT. CACHE carries the version and activate deletes every store whose
//      name is not the current one, so every ship threw away every page the reader had already
//      paid for -- of files that CANNOT change. A printed page of the Qur'an is not a build
//      artefact, and re-downloading tens of megabytes of it once a ship is pure loss.
//
// FOUR THINGS CHANGE AND NOTHING ABOVE THIS LINE MOVES. A store whose name carries no version;
// an explicit exemption in activate's sweep, so a bump cannot take it; a ceiling of
// MUSHAF_PAGE_CAP pages with least-recently-used eviction; and an estimate before every write
// which DECLINES rather than fails when the disk is nearly full.
// ---------------------------------------------------------------------------

// No version in this name, and that is the whole point: these files are immutable, so the one
// reason to bump a store name -- the bytes behind it changed -- can never apply to them.
const MUSHAF_CACHE = 'ezik-mushaf-pages-v1';

// ITEM 4 OF THE REGISTER (OFFLINE). THE ONE STORE EVERY MUSHAF DOWNLOAD LANDS IN. The new reader in
// mushaf-lab/ has one downloads sheet: a juz, the whole mushaf, a translation, a tafsir, a surah's
// recitation. It writes all of them here, and nothing else writes here. The same string is declared
// once in this file and once in mushaf-lab/app.js, and B17 fails when the two differ.
//   - No version in the name, for MUSHAF_CACHE's reason: a ship does not change what was downloaded.
//   - activate never sweeps it (see the filter there).
//   - evictOld DOES, and that is item 33's contract unchanged: the last resort to fit the shell on a
//     disk that is genuinely full. The sheet reads what is in this store every time it opens -- it
//     keeps no list of its own -- so after such a sweep it shows the truth.
//   - Only same-origin pages and geometry are READ from it here, by the two arms below. The texts
//     and the recitation it also holds are cross-origin; the worker still ignores those origins (see
//     the register above `if (!sameOrigin) return;`), and the reader reads them from this store
//     itself.
const DOWNLOADS_CACHE = 'ezik-mushaf-downloads-v1';
// A request the downloads sheet makes carries this header, so the two arms that would otherwise
// ALSO write the response into MUSHAF_CACHE or CACHE leave it to the sheet: one copy, in the store
// the reader controls, rather than two.
const DOWNLOAD_HEADER = 'x-ezik-download';
const isDownload = (req) => {
  try { return !!(req.headers && typeof req.headers.get === 'function' && req.headers.get(DOWNLOAD_HEADER)); }
  catch (e) { return false; }
};
// The geometry a page's ayah layer is drawn from: mushaf-lab/geometry/NNN.json?v=<build>.
const LAB_GEOMETRY_RE = /^\/mushaf-lab\/geometry\/\d{3}\.json$/;
// The reader's own document, answered from the store when a navigation to it finds no network.
const LAB_DIR = '/mushaf-lab/';
const LAB_SHELL = '/mushaf-lab/index.html';
// Read-only: the answer from DOWNLOADS_CACHE, or undefined. A store that cannot be opened is a miss.
function fromDownloads(req) {
  return caches.open(DOWNLOADS_CACHE).then((dl) => dl.match(req)).catch(() => undefined);
}

// ORDER KIDS11. THE ONE STORE EVERY DOWNLOAD OF THE CHILDREN'S SECTION LANDS IN. The section's
// downloader (baraem/offline.js) writes here and nothing else does; the same string is declared once
// in this file and once in baraem/offline.js.
//   - No version in the name, for MUSHAF_CACHE's reason: a ship does not change what was downloaded.
//   - activate never sweeps it (see the filter there); evictOld may, as it may the two stores above.
//   - Every entry is keyed by the exact address the page asks for, query included, and is a whole
//     200 answer the downloader built after checking the file's sha256.
//   - One kind of entry is not this site's: the reciter's file of a verse that a kept story
//     shows, under that host's own address, kept as the host's own answer after a check of its
//     size. This worker never reads those (it leaves other hosts' requests alone); the page does.
//   - This worker only READS it, in two places: the branch for /baraem/ in the fetch listener, and
//     the fallback of a navigation under /baraem/ that finds no network.
const BARAEM_CACHE = 'ezik-baraem-offline-v1';
const BARAEM_DIR = '/baraem/';
// Read-only: the answer from BARAEM_CACHE, or undefined. Looked up by address, so no header of the
// request can change the match; a store that does not exist is a miss and is NOT created by this.
function fromBaraem(address) {
  try { return caches.match(address, { cacheName: BARAEM_CACHE }).catch(() => undefined); }
  catch (e) { return Promise.resolve(undefined); }
}
// The section's own document for a navigation that found no network: the stored one whatever the
// query, else the copy the navigation branch itself left in a store, and never Ezik's shell.
function baraemShell(req) {
  return fromBaraem(BARAEM_DIR).then((own) => own || caches.match(req));
}
// A stored file as the answer to this request. With no Range it is the stored answer, whole, 200.
// With a Range it is a true 206: the slice asked for, Content-Range, Content-Length, Accept-Ranges
// and the stored type -- an audio element asks for its clip this way and one engine will not play
// a 200 in its place. A range that cannot be met is 416; a Range that cannot be read is ignored,
// as a server ignores it.
function baraemAnswer(req, hit) {
  let range = null;
  try { range = req.headers.get('range'); } catch (e) { range = null; }
  const m = range ? /^bytes=(\d*)-(\d*)$/.exec(String(range).trim()) : null;
  if (!m || (m[1] === '' && m[2] === '')) return hit;
  return hit.arrayBuffer().then((body) => {
    const size = body.byteLength;
    let start; let end;
    if (m[1] === '') { start = Math.max(0, size - Number(m[2])); end = size - 1; if (Number(m[2]) === 0) start = size; }
    else { start = Number(m[1]); end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1); }
    if (start >= size || start > end) {
      return new Response(null, { status: 416, statusText: 'Range Not Satisfiable', headers: { 'Content-Range': 'bytes */' + size } });
    }
    return new Response(body.slice(start, end + 1), {
      status: 206,
      statusText: 'Partial Content',
      headers: {
        'Content-Type': hit.headers.get('content-type') || 'application/octet-stream',
        'Content-Range': 'bytes ' + start + '-' + end + '/' + size,
        'Content-Length': String(end - start + 1),
        'Accept-Ranges': 'bytes',
      },
    });
  });
}
// Hand a request on to the listener's own code for a file the section's store does not hold. That
// code calls respondWith exactly as it always did; its answer becomes the answer, and a write it
// asks the event to wait for is still waited for.
function baraemPass(event, req, below) {
  return new Promise((resolve) => {
    let took = false;
    below({ request: req, respondWith: (p) => { took = true; resolve(p); }, waitUntil: (p) => { try { event.waitUntil(p); } catch (e) {} } });
    if (!took) resolve(fetch(req));
  });
}
// Matched on what the request IS, like every other branch in this worker: 'page-', three
// digits, '.webp', under that one directory. No other asset can drift into this policy.
const MUSHAF_PAGE_RE = /^\/assets\/madina-hafs\/page-\d{3}\.webp$/;
// The ceiling, in PAGES -- about 6.5 MB at the measured mean. A reader's neighbourhood, not the
// whole book. In pages rather than bytes because every page is within a few percent of every
// other, and a byte ceiling would need a running total this worker cannot keep across the
// restarts a service worker suffers constantly.
const MUSHAF_PAGE_CAP = 60;
// Below this much free space nothing is stored at all. Deliberately far above one page: a
// worker that spends the last of a phone's disk caching scripture has cost the reader their
// photographs to save them a download they can repeat.
const MUSHAF_MIN_FREE = 50 * 1024 * 1024;

// ITEM 33 + 93/93-B: this policy reports through the channel those items opened rather than
// opening a second one -- and it reports COUNTERS, not a list. precacheFailures is an unbounded
// array because a precache entry is attempted exactly once; a page store is attempted on every
// read, so an array here would grow once per request on a dead disk, which is the growth item
// 93's own scope note refuses. Nothing is swallowed: every rejection on this path lands in
// mushafNote, and there is no catch(() => {}) anywhere in it.
const mushafState = {
  stored: 0,      // pages written
  evicted: 0,     // pages dropped by the ceiling, least-recently-used first
  skipped: 0,     // writes DECLINED by the estimate -- the reader still got the page
  failed: 0,      // writes or deletes the browser rejected
  reason: null,   // category of the LAST failure: quota | network | other
};
storageState.mushaf = mushafState;

function mushafNote(p, e) {
  mushafState.failed++;
  mushafState.reason = failureReason(e);
  if (typeof console !== 'undefined' && console.warn) {
    console.warn('[ezik sw] mushaf page store FAILED for ' + p + ' (' + mushafState.reason
      + '): ' + ((e && e.message) || e));
  }
}

// LEAST-RECENTLY-USED, AND IT SURVIVES A RESTART. The Cache API keeps no metadata and a service
// worker is killed and restarted constantly, so recency cannot live only in memory. cache.keys()
// answers in INSERTION order, which is the only record the platform keeps; this seeds from it
// once per worker lifetime and refines it in memory from there. Refreshing a hit by delete+put
// would give an exactly persisted order at the cost of rewriting a whole page on every read --
// a worse trade than an order exact within a session and approximate across one.
let mushafOrder = null;   // pathnames, LEAST recently used FIRST

function mushafSeed(cache) {
  if (mushafOrder) return Promise.resolve(mushafOrder);
  if (!cache || typeof cache.keys !== 'function') { mushafOrder = []; return Promise.resolve(mushafOrder); }
  return cache.keys().then((reqs) => {
    mushafOrder = (reqs || []).map((r) => {
      try { return new URL(r.url).pathname; } catch (e) { return String(r && r.url); }
    });
    return mushafOrder;
  }, (e) => { mushafNote('(keys)', e); mushafOrder = []; return mushafOrder; });
}

function mushafTouch(p) {
  if (!mushafOrder) return;
  const i = mushafOrder.indexOf(p);
  if (i !== -1) mushafOrder.splice(i, 1);
  mushafOrder.push(p);
}

// Room is made for ONE more BEFORE it is written, so the store never exceeds the ceiling even
// for an instant -- and the oldest goes first, which is what makes this an eviction rule rather
// than a refusal to store anything once the ceiling is reached.
function mushafEvict(cache) {
  const over = mushafOrder.length - (MUSHAF_PAGE_CAP - 1);
  if (over <= 0) return Promise.resolve(0);
  const doomed = mushafOrder.splice(0, over);
  return Promise.all(doomed.map((p) => cache.delete(p).then(
    (gone) => { if (gone) mushafState.evicted++; },
    (e) => mushafNote(p, e)
  ))).then(() => doomed.length);
}

// TRUE means 'write'. An unknown quota is TRUE for exactly the reason roomForCore gives: a
// browser that reports nothing must behave as this worker did before there was a check at all.
function mushafRoom() {
  return storageEstimate().then((est) => {
    if (!est || typeof est.quota !== 'number' || typeof est.usage !== 'number') return true;
    return (est.quota - est.usage) >= MUSHAF_MIN_FREE;
  });
}

// The reader ALREADY HAS THE PAGE by the time this runs -- it was answered from the network and
// this is the write beside it. Nothing here can reach them, which is why a decline is silent to
// the reader and loud in the record.
function mushafStore(cache, p, req, res) {
  return mushafRoom().then((room) => {
    if (!room) { mushafState.skipped++; return undefined; }
    return mushafSeed(cache)
      .then(() => mushafEvict(cache))
      .then(() => cache.put(req, res).then(
        () => { mushafTouch(p); mushafState.stored++; },
        (e) => mushafNote(p, e)
      ));
  });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Public worker generation discovery must never enter an offline cache.
  if (url.pathname === '/api/account-capabilities') {
    event.respondWith(fetch(new Request(event.request, { cache: 'no-store', credentials: 'omit', redirect: 'error' })));
    return;
  }
  const sameOrigin = url.origin === self.location.origin;

  // NETWORK-ONLY, never cached: every /api/*. Not calling respondWith lets the request go
  // straight to the network with zero SW involvement, so nothing is ever stored for it.
  if (sameOrigin && url.pathname.startsWith('/api/')) return;

  // NETWORK-ONLY, never cached: the quest test surface. Its bank JSON is replaced on the
  // server between test rounds, so a cache-first copy would freeze testers on an old bank.
  if (sameOrigin && url.pathname.startsWith('/quest')) return;

  // TRANSLATE4: lazy per-language content, network first, offline fallback; no precache.
  if (sameOrigin && url.pathname.startsWith('/lang/content/')) {
    event.respondWith(fetch(req).then(res => {
      if (res.status >= 500) return caches.match(req).then(hit => hit || res);
      if (res.ok) { const copy=res.clone(); event.waitUntil(caches.open(CACHE).then(c=>c.put(req,copy)).catch(()=>{})); }
      return res;
    }).catch(()=>caches.match(req).then(hit=>hit||Response.error())));
    return;
  }

  // NETWORK-FIRST for the app shell: navigations and the HTML entry points. Serving index.html
  // cache-first stranded users on a dead build whenever the cache version was not bumped --
  // human discipline is not a deploy mechanism. Fetch fresh; refresh the cached copy on success;
  // fall back to the cached shell only when the network fails (offline).
  if (req.mode === 'navigate' || (sameOrigin && (url.pathname === '/' || url.pathname === '/index.html'))) {
    event.respondWith(
      fetch(req).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      // ITEM 4 OF THE REGISTER (OFFLINE). A navigation inside /mushaf-lab/ -- the iframe app.jsx
      // opens -- falls back to the reader's OWN document, which IDLE stores, and never to Ezik's
      // shell: Ezik's home screen drawn inside the mushaf frame is not an offline mushaf.
      // ORDER KIDS11. A navigation under /baraem/ falls back to the children's section's OWN
      // document, the one stored with its files, and never to Ezik's shell either.
      }).catch(() => (sameOrigin && url.pathname.startsWith(BARAEM_DIR)) ? baraemShell(req) : caches.match(req).then((m) => m
        || (url.pathname.startsWith(LAB_DIR) ? caches.match(LAB_SHELL) : caches.match('/'))))
    );
    return;
  }

  // ORDER KIDS11. THE CHILDREN'S SECTION, FROM ITS OWN STORE FIRST. Every same-origin GET under
  // /baraem/ that reaches this line -- /api/, /quest and navigations were decided above -- is
  // looked up in BARAEM_CACHE. A hit is answered from it (baraemAnswer: a Range gets a true 206).
  // A miss is handed to the rest of this listener, which is every line below, unchanged and only
  // wrapped in a function so that it can be called for the miss after the lookup: the same
  // branch then answers, writes to the same store and returns the same status as before.
  //   - A request the section's downloader makes carries DOWNLOAD_HEADER and is left to the
  //     network with no worker in the way: the downloader stores the answer itself, so the
  //     branches below must not ALSO write it into CACHE -- one copy, not two.
  //   - Every request that is NOT under /baraem/ runs the lines below at once, exactly as it did.
  if (sameOrigin && url.pathname.startsWith(BARAEM_DIR)) {
    if (isDownload(req)) return;
    event.respondWith(fromBaraem(req.url).then((hit) => (hit ? baraemAnswer(req, hit) : baraemPass(event, req, below))));
    return;
  }
  return below(event);
  function below(event) {

  // STALE-WHILE-REVALIDATE for same-origin DATA files. Selected by what the request IS -- a
  // same-origin '.json' -- not by a list this branch would have to be kept in step with. The
  // stored copy answers the page at once; the network copy lands in the cache for the next read.
  //
  // The three properties this branch is required to have, in the order they are asserted by
  // quest-bank-integrity-guard.cjs B11:
  //   1. a cache HIT is served immediately AND a background fetch is issued;
  //   2. the read AFTER the file changed on the server gets the new bytes;
  //   3. a FAILED fetch leaves the stored copy intact and raises nothing at the page.
  // (3) is an acceptance condition, not a nicety: this app is used with no network.
  //
  // ITEM 90. THE TWO MUSHAF FILES ARE EXCLUDED FROM THIS BRANCH BY NAME, and fall through to the
  // cache-first branch below -- which is where they sat before item 80 moved the whole *.json
  // class to stale-while-revalidate. quran-uthmani.json (1412005 bytes) and mushaf-layout.json
  // (996528) are 2408533 bytes that revalidation can only ever spend to re-download what is
  // already stored: both are sealed by sha256 in quest-bank-integrity-guard.cjs, so neither can
  // change without a deliberate re-cut of that seal. On a phone's data plan that is the whole
  // cost of the policy and none of its benefit.
  //
  // THE PRICE, AND IT IS REAL: a cache-name bump is now the ONLY way these two are ever
  // refreshed. Acceptable because every ship bumps it, and because a file that cannot change
  // without breaking a seal has nothing to refresh to.
  //
  // The other three data files keep revalidating and are NOT touched: adhkar.json (177310) and
  // worship-display.json (18132) change without ceremony, and manifest.json is 533 bytes.
  // quest-bank-integrity-guard.cjs B11 asserts BOTH halves -- one background fetch for these
  // three, zero for the two below -- so the exclusion cannot quietly widen to swallow adhkar.
  // Dima validates both cached and incoming bodies before serving or promoting them.
  if (sameOrigin && swDimaPath(url.pathname)) {
    event.respondWith(caches.open(CACHE).then(async cache => {
      const hit = await cache.match(req);
      const validHit = await swDimaResponseValid(url.pathname, hit);
      const refresh = fetch(req).then(async response => {
        if (!await swDimaResponseValid(url.pathname, response)) return Response.error();
        try { await cache.put(req, response.clone()); } catch (_) {}
        return response;
      }).catch(() => Response.error());
      event.waitUntil(refresh);
      return validHit ? hit : refresh;
    }));
    return;
  }

  const sealedMushaf = url.pathname === '/quran-uthmani.json' || url.pathname === '/mushaf-layout.json';
  if (sameOrigin && url.pathname.endsWith('.json') && !sealedMushaf) {
    // ITEM 4 OF THE REGISTER (OFFLINE). The new reader's per-page geometry takes one more stop:
    // CACHE as before, then DOWNLOADS_CACHE, then the network. A downloaded page is useless without
    // its ayah layer, so the layer is read from where the reader's download put it.
    const labGeometry = LAB_GEOMETRY_RE.test(url.pathname);
    const fromSheet = isDownload(req);
    event.respondWith(
      caches.open(CACHE).then((cache) => cache.match(req).then((hit) => {
        // Never rejects and never deletes. A dead network resolves it to undefined and the
        // stored copy stays exactly as it was. A function now, so that the downloads-store read
        // below is not raced by a network read it would only throw away.
        const revalidate = () => fetch(req).then((res) => {
          if (res && res.status === 200 && !fromSheet) cache.put(req, res.clone()).catch(() => {});
          return res;
        }).catch(() => undefined);
        if (hit) {
          // Keep the worker alive for the write, but do not make the page wait on it.
          const pending = revalidate();
          event.waitUntil(pending);
          return hit;
        }
        if (labGeometry) return fromDownloads(req).then((got) => got || revalidate());
        // Cold cache: there is nothing stale to serve, so this read is the network read.
        return revalidate();
      }))
    );
    return;
  }

  // ITEM 33. CACHE-FIRST FOR THE PRINTED MUSHAF PAGES, IN THEIR OWN CAPPED STORE. This branch
  // sits ABOVE the generic cache-first arm at the bottom of this handler because that arm is
  // what used to catch these pages, and taking them away from it is the whole item.
  //
  // Cache-first with no revalidation, like the two sealed mushaf JSON files above and for the
  // same reason: a scanned page of the printed mushaf cannot change. What is different is that
  // there are 604 of them, so this arm also carries a ceiling, an eviction rule and an estimate.
  //
  // ITEM 4 OF THE REGISTER (OFFLINE). Three stops now: MUSHAF_CACHE, then DOWNLOADS_CACHE -- the
  // pages the reader chose to download, which the ceiling here never evicts -- then the network.
  // A request from the downloads sheet itself is not written into MUSHAF_CACHE: the sheet stores
  // it, and a whole-mushaf download must not churn this capped store for nothing.
  if (sameOrigin && MUSHAF_PAGE_RE.test(url.pathname)) {
    const page = url.pathname;
    const fromSheet = isDownload(req);
    event.respondWith(
      caches.open(MUSHAF_CACHE)
        .then((cache) => mushafSeed(cache).then(() => cache.match(req)).then((hit) => {
          if (hit) { mushafTouch(page); return hit; }
          return fromDownloads(req).then((got) => got || fetch(req).then((res) => {
            // The write is deliberately NOT on the path the reader waits on: the response is
            // handed back the moment it arrives and the store happens beside it, so an estimate,
            // an eviction and a put cannot add a frame to turning a page.
            if (res && res.status === 200 && !fromSheet) {
              event.waitUntil(mushafStore(cache, page, req, res.clone()));
            }
            return res;
          },
          // A DEAD NETWORK, not a failed store -- and this arm answers it exactly as the generic
          // cache-first arm below did when it owned these requests: resolve to undefined, which
          // is the network error the page would have met with no worker at all. The image element
          // in the reader latches that as onError and re-renders on its SVG branch. Storage
          // failures do NOT come through here; every one of them lands in mushafNote.
          () => undefined));
        }))
    );
    return;
  }

  // IGNORE every other origin. Do not intercept or cache.
  //
  // ITEM 85. This return used to carry an exception: fonts.googleapis.com and fonts.gstatic.com
  // were let through and cached, because the first paint depended on them. It does not any
  // more -- the faces live in /fonts on this origin and are caught by the same-origin arm
  // below for free -- so the exception is gone and this line is once again what it says.
  //
  // ITEM 85 -- THE REGISTER, the three origins this return declines to touch and why each one
  // is still worth reaching. The same list is beside window.__ezikVendor in index.html.
  //   cdnjs.cloudflare.com  -- the .docx reader, on the first upload of a Word file only,
  //     SRI-pinned, with a working !window.mammoth fallback when it is dead.
  //   everyayah.com  -- the recitation corpus, on play only; ~4 GB of MP3 is too large to carry.
  //   mushaf.almurabbi.app  -- our own domain, the printed-page fallback for a device that has
  //     turned the local scans off with ?madinaimg=0; every default reader uses the 604 webp
  //     pages in assets/madina-hafs and never asks for it.
  // None of the three is on the boot path, so none of them is precached and none is cached
  // here: a worker that intercepted them would be caching bytes the first screen never wants.
  //
  // ITEM 4 OF THE REGISTER (OFFLINE) KEEPS THIS RETURN AS IT IS. The new mushaf's downloads sheet
  // stores a surah's recitation from everyayah.com and whole tafsir and translation files from
  // cdn.jsdelivr.net (raw.githubusercontent.com as the fallback) in DOWNLOADS_CACHE, and the
  // reader in mushaf-lab/ reads them back ITSELF: the texts when the per-ayah fetch fails, the
  // recitation as a blob URL made from the stored response. No cross-origin request is
  // intercepted here for any of it, so this line still means exactly what it says.
  if (!sameOrigin) return;

  // CACHE-FIRST for same-origin static assets.
  event.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && (res.status === 200 || res.type === 'opaque')) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match(req).then((m) => m || (req.mode === 'navigate' ? caches.match('/') : undefined)));
    })
  );

  }   // ORDER KIDS11: the end of below(), the rest of this listener
});
