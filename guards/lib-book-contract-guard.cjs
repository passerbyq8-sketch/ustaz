// guards/lib-book-contract-guard.cjs -- piece 5: the library/book contract.
//
// ZERO NETWORK, ZERO SERVER, ZERO REAL TOKEN. Every outbound call in this repository passes
// through one of two seams -- `globalThis.fetch` for the provider and the injected `fetchImpl`
// for the tools -- and this guard owns both for the length of a drive. A drive that reached a
// real host would be a defect in this file, so section A counts the injected fetch rather than
// assuming a zero.
//
// WHY IT DRIVES RATHER THAN READS. The four claims below are claims about behaviour: what the
// provider is OFFERED, what the selection RETURNS, what survives a failure, and what a textless
// atom is allowed to become. Three of the four are invisible in the source -- `pickBookCards`
// looks correct on the page whether or not the row it needs ever reaches it -- so the material
// is driven through the real exported functions and observed on the wire.
//
// == THE MIRROR TEST, AND HOW THE INPUT WAS CHOSEN ===========================
// The order forbids building the input out of the same assumption as the code under test. So the
// input here is NOT a hand-written row shaped like what `pickBookCards` wants. It is the recorded
// SERVICE wire shape -- guards/fixtures-lib-search-16a.json, written against the measured
// /search contract for item 16-A -- fed in at the outermost seam this process can reach, and
// everything downstream (record, row, ref, marker, card, chip) is whatever the real code makes of
// it. Section D's textless atom is that same recorded hit with ONE field deleted, so the two runs
// differ by the single field whose absence is the whole question.
//
// Output is ASCII only, by order. Arabic values are transliterated to '?' before printing.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');

const REPO = path.resolve(__dirname, '..');
const esm = (rel) => import(pathToFileURL(path.join(REPO, rel)).href);
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');

// The recorded service contract. Shared with guards/lib-search-16a-guard.cjs on purpose: one
// measured shape for the library, not two drifting copies of it.
const FIXTURES = JSON.parse(read('guards/fixtures-lib-search-16a.json'));

// Deliberately under sixteen characters: recon's secret scanner reads a 16+ character
// token-shaped literal as a leaked credential and would red a gate over a fixture.
const FIXTURE_TOKEN = 'tk-fix-9';

let checks = 0;
let failures = 0;
const ascii = (value) => String(value).replace(/[^\x20-\x7E]/g, '?');

function ok(name, condition, detail) {
  checks += 1;
  if (condition) { console.log('  PASS  ' + name); return true; }
  failures += 1;
  console.log('  FAIL  ' + name + (detail === undefined ? '' : '\n        ' + ascii(detail)));
  return false;
}

function section(title) {
  console.log('\n-- ' + title + ' ' + '-'.repeat(Math.max(2, 70 - title.length)));
}

// -- the two seams, owned for the length of a drive --------------------------
const json = (payload, status) => new Response(JSON.stringify(payload), {
  status: status || 200, headers: { 'content-type': 'application/json' },
});

// The loop and api/ask.js write operational minutes on every turn. They are not this guard's
// output and they are not ASCII by contract, so they are held for the length of a drive.
async function quiet(fn) {
  const saved = { log: console.log, warn: console.warn, error: console.error };
  console.log = () => {}; console.warn = () => {}; console.error = () => {};
  try { return await fn(); } finally { Object.assign(console, saved); }
}

// A provider stub that answers a scripted sequence of rounds and records, for every round, the
// tool names the loop actually put on the wire. Nothing here reads the loop's source.
function providerStub(rounds) {
  const offered = [];
  let n = 0;
  const real = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    const body = JSON.parse(init.body);
    offered.push((body.tools || []).map((tool) => tool.name));
    const step = rounds[Math.min(n, rounds.length - 1)];
    n += 1;
    return json(Object.assign({}, step, { usage: { input_tokens: 1, output_tokens: 1 } }));
  };
  return { offered, restore() { globalThis.fetch = real; } };
}

const TEXT_ROUND = (text) => ({ content: [{ type: 'text', text }], stop_reason: 'end_turn' });
const TOOL_ROUND = (name, input) => ({
  content: [{ type: 'tool_use', id: 'tu1', name, input }], stop_reason: 'tool_use',
});

// The one sentence the scripted model "quotes". It is the fixture hit's own `text`, so in
// section D -- where that text never arrives -- the prose is a claim about material the turn
// does not hold, which is exactly the shape of the defect being measured.
const HIT = FIXTURES.hit_page_citable;
const QUOTED = 'قال ابنُ قدامةَ في المغني: ' + HIT.text + ' [[1]].';

const TURN_BASE = {
  messages: [{ role: 'user', content: 'ما الماءُ الطهور' }],
  system: 'system', model: 'model', maxTokens: 512, effort: 'high', band: 'adult',
  providerUrl: 'https://provider.invalid/v1/messages', headers: {},
  env: {},   // injected, so the real environment cannot decide the shape of a drive
};

const OFF = { libEligible: false, libFlagValue: '', libToken: '' };
const ON = { libEligible: true, libFlagValue: 'on', libToken: FIXTURE_TOKEN };

async function runTurn(loop, spec) {
  const stub = providerStub(spec.rounds);
  try {
    const out = await quiet(() => loop.runFreeBrainTurn(Object.assign(
      {}, TURN_BASE, spec.lib, { fetchImpl: spec.libFetch },
    )));
    return { out, offered: stub.offered };
  } finally { stub.restore(); }
}

// -- a mutant of one module, in a scratch directory, never in the tree -------
//
// TWO THINGS THIS HAS TO SURVIVE, BOTH MEASURED IN THIS TREE.
//
//   * LINE ENDINGS ARE NOT UNIFORM. lib/lib-service.js is CRLF end to end while
//     lib/free-brain/loop.js is LF, so a seam written with '\n' matches one file and silently
//     misses the other. The source is normalised to LF before the seam is applied, and the
//     scratch copy is written that way -- it is a temp module, not the tree.
//   * THE MUTANT MUST STILL RESOLVE ITS NEIGHBOURS. Rather than copy a transitive closure of
//     imports into the scratch directory, every relative specifier is rewritten to an absolute
//     file URL pointing at the REAL module beside the original. The mutant is therefore exactly
//     one file different from the tree, which is the whole point of a mutant.
//
// And it refuses to report anything at all unless the mutation actually reached the disk. Two
// separate refusals, because they fail for different reasons: the seam no longer being present
// in the source, and the mutated bytes not arriving on disk. Either one, silently tolerated,
// turns a mutant into a false PASS.
async function mutantModule(temp, rel, name, mutate, probe) {
  const lf = read(rel).replace(/\r\n/g, '\n');
  const changed = mutate(lf);
  if (changed === lf) throw new Error('mutation seam moved: ' + name + ' in ' + rel);
  const sourceDir = path.dirname(path.join(REPO, rel));
  const resolved = changed
    .replace(/(\bfrom\s*')(\.\.?\/[^']+)(')/g,
      (all, head, spec, tail) => head + pathToFileURL(path.resolve(sourceDir, spec)).href + tail)
    .replace(/(\bimport\(\s*')(\.\.?\/[^']+)('\s*\))/g,
      (all, head, spec, tail) => head + pathToFileURL(path.resolve(sourceDir, spec)).href + tail);
  const dir = path.join(temp, name);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, path.basename(rel));
  fs.writeFileSync(file, resolved, 'utf8');
  const written = fs.readFileSync(file, 'utf8');
  if (written.indexOf(probe) === -1 || lf.indexOf(probe) !== -1) {
    throw new Error('mutant not on disk (or its probe is not distinctive): ' + name);
  }
  return import(pathToFileURL(file).href + '?v=' + Date.now() + '-' + name);
}

// ── THE CLIENT, BOOTED ONCE, OVER THE SERVER'S OWN STRINGS ──────────────────
//
// WHY A REAL DOM AND NOT A REGEX. B6/B7 above compile the client's own expressions out of app.jsx
// and parse a tag with them. That is enough to prove the tag is PARSEABLE and it is not enough for
// anything section E claims: «the reader sees the passage that arrived», «a textless atom draws no
// control», «the cut is said out loud» are claims about rendered output, and the only honest way to
// read rendered output is to render it. So the shipped JSX is transformed the way index.html's own
// bundle is, evaluated in a vm over a linkedom document with the vendored React, and the three
// pieces this piece touched -- `parseRichMessage`, `ezikRenderSegments`, `BookCard` -- are taken
// from that context by name. A mutant in ANY of the three fails here; none of them is re-typed.
//
// `ReactDOM.createRoot` is stubbed FIRST and the real one kept aside, because app.jsx self-mounts
// on evaluation and a mounted application is a second thing rendering into this document.
function bootClient() {
  const { parseHTML } = require('linkedom');
  const BB = require(path.join(REPO, 'tools', 'babel-block.cjs'));
  const vm = require('vm');
  const INDEX = path.join(REPO, 'index.html');
  const block = BB.readBabelBlock({
    file: INDEX, html: fs.readFileSync(INDEX, 'utf8'), jsx: read('app.jsx'),
  });
  const transformed = BB.transformBabelBlock(block, {
    retainLines: false, configFile: false, babelrc: false,
  });

  const { window } = parseHTML('<!DOCTYPE html><html><body><div id="root"></div></body></html>');
  // Five globals linkedom does not ship that the bundle reaches for on evaluation. `atob` is the
  // one this piece added: without it `ezikDecodeMatn` takes its catch and every passage becomes
  // the empty string -- which would make E2 pass for the wrong reason and E1 fail for a reason
  // that is not in the tree.
  for (const pair of [['TextDecoder', TextDecoder], ['TextEncoder', TextEncoder],
    ['AbortController', AbortController], ['atob', atob]]) {
    try { if (!window[pair[0]]) window[pair[0]] = pair[1]; } catch (error) { /* getter-only */ }
  }
  try { window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); } catch (error) {}
  try { window.localStorage = { getItem: () => null, setItem() {}, removeItem() {} }; } catch (error) {}
  try { window.self = window; } catch (error) {}
  try { window.globalThis = window; } catch (error) {}
  global.window = window; global.document = window.document; global.navigator = window.navigator;

  const ctx = vm.createContext(window);
  for (const file of ['react.umd.js', 'react-dom.umd.js']) {
    vm.runInContext(fs.readFileSync(path.join(REPO, 'vendor', file), 'utf8'), ctx, { filename: file });
  }
  vm.runInContext('var __realCreateRoot = ReactDOM.createRoot;'
    + ' ReactDOM.createRoot = function () { return { render: function () {}, unmount: function () {} }; };', ctx);
  window.console.error = () => {};
  window.addEventListener('error', () => {});
  vm.runInContext(transformed, ctx, { filename: 'babel-block.jsx' });

  const grab = (expr) => {
    try { return vm.runInContext('(' + expr + ')', ctx, { filename: 'lib-book-guard-api' }); }
    catch (error) { return undefined; }
  };

  // The reply is parsed and rendered by the client's OWN two functions, in the order the bubble
  // uses them. flushSync is what makes a press observable in the same tick.
  vm.runInContext(`
    function __ezikShow(replyText) {
      var host = document.createElement('div');
      document.body.appendChild(host);
      var parsed = parseRichMessage(replyText, 30);
      var kids = ezikRenderSegments(parsed.segments, { tashkeel: false, age: 30 });
      var root = __realCreateRoot(host);
      ReactDOM.flushSync(function () {
        root.render(React.createElement(React.Fragment, null, kids));
      });
      return host;
    }
    function __ezikPress(el) {
      ReactDOM.flushSync(function () {
        el.dispatchEvent(new window.Event('click', { bubbles: true }));
      });
    }
  `, ctx);
  const showRaw = grab('__ezikShow');
  const press = grab('__ezikPress');

  const show = (replyText) => {
    const host = showRaw(replyText);
    const all = () => Array.prototype.slice.call(host.querySelectorAll('*'));
    const buttonsOf = () => Array.prototype.slice.call(host.querySelectorAll('button'));
    const expandedOf = () => all().filter((el) => el.getAttribute('aria-expanded') === 'true');
    // The panel is the button's own sibling and its second child is the passage. Read positionally
    // rather than by style, so a re-skin does not turn into a false failure and a re-ORDER does.
    const matnEl = () => {
      const open = expandedOf()[0];
      if (!open || !open.nextElementSibling) return null;
      return open.nextElementSibling.children[1] || null;
    };
    const probe = {
      buttons: buttonsOf().length,
      chips: parseSegmentsOf(replyText).filter((seg) => seg.type === 'book').length,
      wasFoldedBeforeFirstTouch: expandedOf().length === 0,
      get panels() { return expandedOf().length; },
      allText: () => String(host.textContent || ''),
      hasText: (needle) => String(host.textContent || '').indexOf(needle) !== -1,
      matn: () => { const el = matnEl(); return el ? String(el.textContent || '') : ''; },
      exact: (expected) => {
        const el = matnEl();
        return !!el && el.childElementCount === 0 && String(el.textContent) === expected;
      },
      open: () => { const b = buttonsOf()[0]; if (b) press(b); },
      close: () => { const b = buttonsOf()[0]; if (b) press(b); },
    };
    return probe;
  };
  const parseSegmentsOf = (replyText) => {
    const parsed = grab('parseRichMessage')(replyText, 30);
    return JSON.parse(JSON.stringify(parsed.segments || []));
  };

  return { grab, show };
}

async function main() {
  console.log('=== lib-book-contract -- piece 5: the library and the book card ===');

  // ع-٤٩/د١ — THE GLOBAL FETCH IS POISONED FOR THE WHOLE RUN, NOT COUNTED AFTERWARDS.
  // The header of this file says a drive that reached a real host would be a defect in it.
  // That was asserted of the INJECTED seam (A5) and merely assumed of the global one. It is
  // now the same kind of fact: every provider stub below saves and restores whatever it finds
  // here, so this is what is installed between drives, under the client boot and under every
  // render. E6 reads the counter at the end; E6b shows the counter can move.
  const poisoned = { calls: 0 };
  globalThis.fetch = async (target) => {
    poisoned.calls += 1;
    throw new Error('lib-book-guard: a real network call was attempted to ' + String(target));
  };
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'ezik-libbook-'));

  const ask = await quiet(() => esm('api/ask.js'));
  const loop = await esm('lib/free-brain/loop.js');
  const tools = await esm('lib/free-brain/tools.js');
  const service = await esm('lib/lib-service.js');

  const askSource = read('api/ask.js');
  const appSource = read('app.jsx');

  // A counting library fetch: every library call this guard makes is counted here, so "no
  // network" is asserted rather than assumed, and a zero is never a zero by accident.
  let libCalls = 0;
  const libServing = (hit) => async () => { libCalls += 1; return json({ hits: [hit], total: 1 }); };
  const libThrowing = async () => { libCalls += 1; throw new Error('boom'); };

  const ctx = (over) => Object.assign({
    table: tools.createEvidenceTable(), degraded: [], spend: [], injectionMarkers: [],
    band: 'adult', fetchImpl: libServing(HIT),
  }, over);

  // ==========================================================================
  section('A. A BRIEF TURN DOES NOT REACH THE LIBRARY, BY ANY BRANCH');
  // ==========================================================================
  // A1-A3 observe the OFFER on the provider wire. A4-A6 observe the RUNNER independently, so
  // both halves have to fail before a brief turn could touch the library.

  const brief = await runTurn(loop, { rounds: [TEXT_ROUND('جواب.')], lib: OFF });
  ok('A1  a brief turn is offered no search_library on any provider round',
    brief.offered.length > 0 && brief.offered.every((names) => !names.includes('search_library')),
    JSON.stringify(brief.offered));

  const deep = await runTurn(loop, { rounds: [TEXT_ROUND('جواب.')], lib: ON });
  ok('A2  ...and an eligible turn IS, so A1 is not vacuous',
    deep.offered.length > 0 && deep.offered.every((names) => names.includes('search_library')),
    JSON.stringify(deep.offered));

  ok('A3  the other three tools are offered on both, so A1 removed one tool and not the list',
    ['search_fatawa', 'search_sources', 'search_live']
      .every((name) => brief.offered[0].includes(name) && deep.offered[0].includes(name)),
    JSON.stringify(brief.offered[0]));

  // The runner, driven directly -- the case where a model asks for a tool it was not offered.
  const netBefore = libCalls;
  const noFlag = await quiet(() => tools.runTool('search_library', { query: 'q' },
    ctx({ libFlagValue: '', libToken: FIXTURE_TOKEN })));
  const noToken = await quiet(() => tools.runTool('search_library', { query: 'q' },
    ctx({ libFlagValue: 'on', libToken: '' })));
  ok('A4  the runner refuses with no flag and with no token, and adds no row',
    noFlag.calls === 0 && noFlag.added.length === 0
      && noToken.calls === 0 && noToken.added.length === 0,
    JSON.stringify({ noFlag: noFlag.calls, noToken: noToken.calls }));
  ok('A5  ...and neither refusal touched the network seam at all',
    libCalls === netBefore, 'lib fetch invoked ' + (libCalls - netBefore) + ' time(s)');

  const allowed = await quiet(() => tools.runTool('search_library', { query: 'q' },
    ctx({ libFlagValue: 'on', libToken: FIXTURE_TOKEN })));
  ok('A6  ...and an allowed call DOES reach it, so A5 is not vacuous',
    allowed.calls === 1 && allowed.added.length === 1 && libCalls === netBefore + 1,
    JSON.stringify({ calls: allowed.calls, added: allowed.added.length, net: libCalls - netBefore }));

  // The structural half: there is exactly one way into the network for the library.
  const callSites = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'guards') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) { walk(full); continue; }
      if (!/\.(js|jsx|cjs|mjs)$/.test(entry.name)) continue;
      const body = fs.readFileSync(full, 'utf8');
      if (/\bsearchLibrary\s*\(/.test(body) && !/export async function searchLibrary/.test(body)) {
        callSites.push(path.relative(REPO, full).replace(/\\/g, '/'));
      }
    }
  };
  walk(REPO);
  ok('A7  searchLibrary has exactly ONE call site in the tree, and it is the gated runner',
    callSites.length === 1 && callSites[0] === 'lib/free-brain/tools.js', JSON.stringify(callSites));

  // SPEED WASL W4 (2026-09-28) -- A7 WIDENED TO THE LIBRARY'S TWO PAGE GETS, AND NO OTHERS. A page of a book is read from
  // the live library's own pages (public GET, no key): /lib/v1/books/{id}/locate and /lib/v1/books/{id}/pages. The reader
  // lives in lib/lib-service.js beside searchLibrary (one library module); no other server file names a /lib/v1 path, the
  // module builds exactly those two, and the reader has one call site (the quote door in api/ask.js).
  const pageSites = [];
  const v1Files = [];
  const walkServer = (dir) => {
    for (const entry of fs.readdirSync(path.join(REPO, dir), { withFileTypes: true })) {
      const rel = dir + '/' + entry.name;
      if (entry.isDirectory()) { walkServer(rel); continue; }
      if (!/\.(js|cjs|mjs)$/.test(entry.name)) continue;
      const body = fs.readFileSync(path.join(REPO, rel), 'utf8');
      if (/\breadLibraryPage\s*\(/.test(body) && !/export async function readLibraryPage/.test(body)) pageSites.push(rel);
      if (body.includes('/lib/v1/')) v1Files.push(rel);
    }
  };
  walkServer('api');
  walkServer('lib');
  const serviceSrc = fs.readFileSync(path.join(REPO, 'lib/lib-service.js'), 'utf8');
  const built = [...serviceSrc.matchAll(/\$\{LIB_PAGES_PREFIX\}\$\{id\}\/([a-z]+)\?/g)].map((m) => m[1]).sort();
  ok('A7b the library page GETs: only lib/lib-service.js names /lib/v1, it builds /locate and /pages and nothing else, by GET, and the reader has two call sites -- the quotation path in api/ask.js and (ORDER BRAIN-D B2, rule P2B) the matter search, which reads its chosen place as printed pages in lib/before-writing-v2.js',
    JSON.stringify(v1Files) === JSON.stringify(['lib/lib-service.js']) && JSON.stringify(built) === JSON.stringify(['locate', 'pages'])
      && /method: 'GET'/.test(serviceSrc) && /url\.pathname\.startsWith\(LIB_PAGES_PREFIX\)/.test(serviceSrc)
      && JSON.stringify(pageSites) === JSON.stringify(['api/ask.js', 'lib/before-writing-v2.js']),
    JSON.stringify({ v1Files, built, pageSites }));

  // The band half lives in api/ask.js and nowhere else, so it is read where it is written.
  ok('A8  depth eligibility is deep|scholar and is built on the REQUESTED depth',
    /const libDepthEligible = libRequestedDepth === 'deep' \|\| libRequestedDepth === 'scholar';/
      .test(askSource));
  const handed = ['libEligible', 'libFlagValue', 'libToken'].filter((field) => new RegExp(
    field + ':[^\\n]*libDepthEligible && band === \'adult\'').test(askSource));
  ok('A9  all THREE handed-down library fields carry the same depth-and-adult conjunction',
    handed.length === 3, JSON.stringify(handed));

  // ── THE SECOND DOOR, NAMED RATHER THAN GLOSSED ─────────────────────────────
  // A7 says `searchLibrary` has one call site. It does -- and that is NOT the same sentence as
  // «there is one way to the library service». MEASURED, 1 September 2026: api/lib-search.js
  // holds a `fetch` of its own to the same service, and its only condition is that
  // SEARCH_API_TOKEN is set: no depth, no band, no SHAMELA_BRAIN flag. It is item 16-A's
  // reader-facing endpoint and it is UNWIRED -- the answer path never reaches it and no client
  // file names it -- so a brief turn cannot arrive there today. Those two reachability facts are
  // what this asserts, and nothing about the endpoint's own gating: wiring it up should be a
  // decision the owner takes with this gate red, not a drift nobody notices.
  const readerDoor = read('api/lib-search.js');
  const clientFiles = ['app.jsx', 'app.js', 'sw.js']
    .filter((rel) => fs.existsSync(path.join(REPO, rel)));
  ok('A10 the reader endpoint is a second door to the same service, and the answer path is not it',
    /fetch\(SEARCH_URL/.test(readerDoor)
      && askSource.indexOf('lib-search') === -1
      && clientFiles.length >= 2
      && clientFiles.every((rel) => read(rel).indexOf('/api/lib-search') === -1),
    JSON.stringify({ clientFiles }));

  // ==========================================================================
  section('B. A BOOK ROW CARRIES NO URL AND IS NOT DROPPED FOR IT');
  // ==========================================================================

  const cite = await runTurn(loop, {
    rounds: [TOOL_ROUND('search_library', { query: 'الماء' }), TEXT_ROUND(QUOTED)],
    lib: ON, libFetch: libServing(HIT),
  });
  const cited = cite.out.cited;
  ok('B1  the turn cites the library row, and that row has no url at all',
    cited.length === 1 && cited[0].kind === 'lib_book' && cited[0].url === '',
    JSON.stringify(cited.map((row) => ({ kind: row.kind, url: row.url }))));

  const bookCards = loop.pickBookCards(cited, 3, ask.buildBookTag);
  ok('B2  pickBookCards turns that url-less row into a card',
    bookCards.length === 1 && typeof bookCards[0].tag === 'string', JSON.stringify(bookCards));
  // NOT `bookCards.length ? bookCards[0].tag : ''`, and guards/vacuous-assertion-guard.cjs is
  // right about why: B4 below is three NEGATIVE checks, and every one of them passes on the empty
  // string. A `tag` that went empty because B2 had already failed would report B4 green over
  // nothing. The sentinel is non-empty, so a missing card fails B3 and B4 rather than satisfying
  // them, which is the behaviour a negative assertion has to have to mean anything.
  const tag = bookCards.length === 1 ? String(bookCards[0].tag) : 'NO-BOOK-CARD-WAS-BUILT';
  const builtACard = tag !== 'NO-BOOK-CARD-WAS-BUILT';
  ok('B3  ...naming the book, its author and the page the service called citable',
    builtACard && tag.indexOf(HIT.book_title) !== -1 && tag.indexOf(HIT.author) !== -1
      && tag.indexOf(String(HIT.page_start)) !== -1 && tag.indexOf(String(HIT.volume)) !== -1,
    ascii(tag));
  ok('B4  ...and NOT a link, a host, or the corpus the atom sits in',
    builtACard && !/https?:/.test(tag) && !/url=/.test(tag) && !/site=/.test(tag), ascii(tag));

  const pageCards = loop.pickReaderCards(cited, 3, ask.buildSourceTag);
  ok('B5  pickReaderCards keeps none of them -- the silent drop ع-٤٩ answered, still there',
    pageCards.length === 0, JSON.stringify(pageCards));

  // The client half: the chip the server built is parsed back by the client's OWN expressions,
  // cut out of app.jsx and compiled here rather than re-typed.
  const knownTags = /const KNOWN_TAG_NAMES = Object\.freeze\(\[([\s\S]*?)\]\);/.exec(appSource);
  const tagNames = knownTags ? (knownTags[1].match(/'([a-z]+)'/g) || []).map((s) => s.slice(1, -1)) : [];
  ok('B6  the client knows the tag: KNOWN_TAG_NAMES contains "book"',
    tagNames.indexOf('book') !== -1, JSON.stringify(tagNames));
  const clientPattern = new RegExp('<(' + tagNames.join('|') + ')([^>]*)>([\\s\\S]*?)</\\1>', 'g');
  const parsed = clientPattern.exec(tag);
  const authorMatch = parsed ? /author=["']([^"']+)["']/.exec(parsed[2]) : null;
  const refMatch = parsed ? /ref=["']([^"']+)["']/.exec(parsed[2]) : null;
  ok('B7  the client pattern parses the server chip into name, author and locator',
    !!parsed && parsed[1] === 'book' && parsed[3] === HIT.book_title
      && !!authorMatch && authorMatch[1] === HIT.author
      && !!refMatch && /^ج\d+/.test(refMatch[1]),
    parsed ? ascii(JSON.stringify(parsed.slice(1))) : 'no match');

  // MUTANT: reinstate the url filter that lost every book. The card must vanish.
  // AA-53 MOVED THIS SEAM AND DID NOT WEAKEN IT. `pickBookCards` no longer builds from the row
  // directly -- it builds from the merged row of a book's group -- so the url filter is reinstated
  // at the one line that still decides whether a card is built at all. What is being killed is
  // unchanged: a rule that asks a book atom for a link it was designed never to have.
  const m1 = await mutantModule(temp, 'lib/free-brain/loop.js', 'book-url-filter', (src) => src.replace(
    '    const card = buildCard(mergedBookRow(group));',
    '    const card = group.row.url ? buildCard(mergedBookRow(group)) : null;',
  ), 'const card = group.row.url ? buildCard(mergedBookRow(group)) : null;').then((mod) => ({ mod }), (error) => ({ error }));
  if (m1.error) {
    ok('B8  MUTANT KILLED: a url filter over book rows loses every chip', false, m1.error.message);
  } else {
    const mutated = m1.mod.pickBookCards(cited, 3, ask.buildBookTag);
    ok('B8  MUTANT KILLED: a url filter over book rows loses every chip',
      mutated.length === 0 && bookCards.length === 1, JSON.stringify(mutated));
  }

  // ==========================================================================
  section('C. A LIBRARY FAILURE COSTS THE CHIP, NEVER THE TURN');
  // ==========================================================================

  const breakages = [
    ['throws        ', libThrowing],
    ['5xx           ', async () => { libCalls += 1; return json({ error: 'nope' }, 503); }],
    ['malformed body', async () => {
      libCalls += 1;
      return new Response('<html>not json', { status: 200, headers: { 'content-type': 'application/json' } });
    }],
  ];
  for (const pair of breakages) {
    const local = ctx({ libFlagValue: 'on', libToken: FIXTURE_TOKEN, fetchImpl: pair[1] });
    let threw = null;
    const result = await quiet(() => tools.runTool('search_library', { query: 'q' }, local))
      .catch((error) => { threw = error; return null; });
    ok('C1 ' + pair[0] + ' : returns instead of throwing, with no row and a spoken degradation',
      !threw && !!result && Array.isArray(result.added) && result.added.length === 0
        && typeof result.text === 'string' && result.text.length > 0 && local.degraded.length === 1,
      threw ? String(threw.message) : ascii(JSON.stringify({ text: result && result.text, degraded: local.degraded })));
  }

  const broken = await runTurn(loop, {
    rounds: [TOOL_ROUND('search_library', { query: 'الماء' }),
      TEXT_ROUND('لم يصلْني نصٌّ من المكتبة، وهذا ما أعرفه.')],
    lib: ON, libFetch: libThrowing,
  });
  ok('C2  the whole turn survives a dead library: text delivered, no failure, no cited book',
    typeof broken.out.text === 'string' && broken.out.text.trim().length > 0
      && !broken.out.failure && broken.out.cited.length === 0
      && broken.out.degraded.some((line) => String(line).indexOf('library:') === 0),
    ascii(JSON.stringify({
      chars: broken.out.text.length, failure: broken.out.failure, degraded: broken.out.degraded,
    })));

  // ==========================================================================
  section('D. AN ATOM WITH A PAGE AND NO MATN CLAIMS NOTHING');
  // ==========================================================================
  // THE DISCRIMINATING FIELD EXISTS AND IT IS `text` ON THE SERVICE HIT. Nothing is invented
  // here: the two runs below are the SAME recorded hit, differing only in that field.

  const textless = Object.assign({}, HIT);
  delete textless.text;

  const withText = await service.searchLibrary('q', {
    flagValue: 'on', token: FIXTURE_TOKEN, fetchImpl: libServing(HIT),
  });
  const without = await service.searchLibrary('q', {
    flagValue: 'on', token: FIXTURE_TOKEN, fetchImpl: libServing(textless),
  });
  ok('D1  the same hit minus `text` yields NO record -- title, author, volume and page all present',
    withText.ok === true && withText.records.length === 1
      && without.ok === true && without.records.length === 0
      && !!textless.book_title && !!textless.page_start && !!textless.volume,
    JSON.stringify({ withMatn: withText.records.length, withoutMatn: without.records.length }));

  const bare = ctx({ libFlagValue: 'on', libToken: FIXTURE_TOKEN, fetchImpl: libServing(textless) });
  const bareOut = await quiet(() => tools.runTool('search_library', { query: 'q' }, bare));
  ok('D2  so the model is handed no row, no [[ref]] marker, no book name and no page to quote',
    bareOut.added.length === 0 && bare.table.rows.length === 0
      && !/\[\[\d+\]\]/.test(bareOut.text)
      && bareOut.text.indexOf(String(HIT.page_start)) === -1
      && bareOut.text.indexOf(HIT.book_title) === -1,
    ascii(bareOut.text));

  const bareTurn = await runTurn(loop, {
    rounds: [TOOL_ROUND('search_library', { query: 'الماء' }), TEXT_ROUND(QUOTED)],
    lib: ON, libFetch: libServing(textless),
  });
  ok('D3  a turn on that atom cites nothing, so no book chip can be built for it',
    bareTurn.out.cited.length === 0
      && loop.pickBookCards(bareTurn.out.cited, 3, ask.buildBookTag).length === 0,
    JSON.stringify(bareTurn.out.cited));

  // ⛔ D4 IS RED ON PURPOSE, AND IT IS THE ONE RED IN THIS FILE THAT IS NOT ABOUT A BADGE.
  //
  // IT USED TO READ: the reader is told nothing was transmitted, in GENERAL_STABLE, the mark the
  // reviewer welded onto an answer it had classified as unsourced general knowledge. The owner
  // removed that mark on 18 Sep, so the telling is gone — and §٣ of the order says what replaces a
  // removed badge here: «الجوابُ عامٌّ لا منسوب» is proved by «لا اسمَ ولا مصدرَ في المخرَج». That is
  // what D4 asks below, and the product does not satisfy it.
  //
  // MEASURED, 18 Sep, on this guard's own two runs:
  //
  //   bareTurn.out.text  «قال ابنُ قدامةَ في المغني: الماءُ الطهورُ هو الباقي على أصلِ خِلقتِه..»
  //   cite.out.text      «قال ابنُ قدامةَ في المغني: الماءُ الطهورُ هو الباقي على أصلِ خِلقتِه..»
  //
  // BYTE-IDENTICAL. The run that received a page with no matn, cited nothing and built no chip
  // (D2, D3) delivers the scholar's name and the book's name exactly as the run that really did
  // hold the page. The two differ only in `cited`, which the reader never sees.
  //
  // THE CAUSE IS NOT THE REMOVAL, and the removal is not what to undo. These turns are reviewed on
  // the GENERAL lane, and that lane never examines an attribution at all: the same sentence on the
  // fiqh lane returns `removed-unsupported-attribution` and ships without the name. So the credit
  // was always unchecked here; the mark was merely the one thing that told the reader so.
  //
  // NOT REPAIRED HERE. Every repair is in lib/**, which this agent does not write. The red stands
  // until the owner rules: EZIK-GUARDS-TAGS-REPORT-2026-09-18.md §٥.
  const foldHarakat = (value) => String(value ?? '')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/gu, '');
  const namesTheBook = (text) => foldHarakat(text).includes(foldHarakat(HIT.book_title))
    || foldHarakat(text).includes(foldHarakat(HIT.author).split(' ').slice(0, 2).join(' '));
  ok('D4  ...and the answer names neither the book nor its author, having transmitted neither',
    !namesTheBook(bareTurn.out.text), ascii(bareTurn.out.text));
  ok('D5  ...while the run that DID hold the matn names them and carries the row it quoted',
    namesTheBook(cite.out.text) && cite.out.cited.length > 0, ascii(cite.out.text));

  // The only producer of a `lib:` evidence identity -- the id the reviewer keys the book
  // footer suppression on -- is the same function that refuses a textless hit.
  const serviceSource = read('lib/lib-service.js');
  const producers = (serviceSource.match(/'lib:'\s*\+/g) || []).length;
  const dropLine = /const text = typeof hit\.text === 'string' \? hit\.text\.trim\(\) : '';\s*\n\s*if \(!text\) return null;/;
  ok('D6  the ONE producer of a `lib:` identity is the function that drops a textless hit',
    producers === 1 && dropLine.test(serviceSource), 'producers=' + producers);

  // MUTANT: let a textless hit through. The claim must become possible.
  const m2 = await mutantModule(temp, 'lib/lib-service.js', 'keep-textless',
    (src) => src.replace('  if (!text) return null;\n', '  if (false) return null;  // mutant-textless\n'),
    'if (false) return null;  // mutant-textless',
  ).then((mod) => ({ mod }), (error) => ({ error }));
  if (m2.error) {
    ok('D7  MUTANT KILLED: dropping the textless refusal lets a page-only atom become evidence',
      false, m2.error.message);
  } else {
    const leaked = await m2.mod.searchLibrary('q', {
      flagValue: 'on', token: FIXTURE_TOKEN, fetchImpl: libServing(textless),
    });
    const row = leaked.records && leaked.records[0];
    ok('D7  MUTANT KILLED: dropping the textless refusal lets a page-only atom become evidence',
      leaked.records.length === 1 && !!row && row.text === ''
        && String(row.id).indexOf('lib:') === 0
        && row.provenance.page_start === HIT.page_start
        && without.records.length === 0,
      JSON.stringify({ mutant: leaked.records.length, real: without.records.length }));
  }

  // ==========================================================================
  section('E. THE MATN THE ANSWER RESTED ON REACHES THE READER, AND ONLY IT');
  // ==========================================================================
  // WHAT THIS SECTION MEASURES THAT THE FOUR ABOVE DO NOT. B proves a book row becomes a chip. It
  // says nothing about the PASSAGE the answer actually leaned on, which as of piece 5 reached the
  // row (lib/free-brain/tools.js writes `text`) and died at the tag (api/ask.js buildBookTag read
  // three fields and not that one). So every claim here is a claim about rendered output, and it
  // is observed by rendering: the server's own tag, through the client's own parser, into the
  // client's own component, in a real DOM. Nothing below reads a source file for a verdict.
  //
  // THE TAGS ARE BUILT FIRST AND THE CLIENT IS BOOTED AFTER, deliberately. Booting the client
  // assigns global.window/document, and every ESM mutant this section needs is a SERVER module
  // that has no business being imported into a process that looks like a browser. So all six
  // server drives happen first, each one reduced to the one string that crosses the wire, and the
  // DOM is opened once, at the end, over strings.

  const contract = await esm('lib/lib-contract.js');
  const CEILING = contract.LIB_MAX_CHARS_PER_HIT_DEFAULT;

  // ── the measured ceiling, asserted rather than assumed ─────────────────────
  // lib/lib-service.js sends no `max_chars_per_hit`, so the service answers at its DEFAULT, and
  // lib/free-brain/tools.js clips a row at the same number under the name SNIPPET_CHARS. That
  // agreement is what makes 1200 the number that binds; LIB_MAX_CHARS_PER_HIT_CEILING caps a
  // request parameter this tree never sends, so it is not the ceiling anything actually meets.
  const toolsSource = read('lib/free-brain/tools.js');
  const snippet = Number((/const SNIPPET_CHARS = (\d+);/.exec(toolsSource) || [])[1]);
  ok('E0  the carried ceiling is the measured one: the row clip and the service default agree',
    Number.isFinite(CEILING) && snippet === CEILING
      && read('lib/lib-service.js').indexOf('max_chars_per_hit') !== -1
      && askSource.indexOf('LIB_MAX_CHARS_PER_HIT_DEFAULT') !== -1,
    JSON.stringify({ ceiling: CEILING, snippetChars: snippet }));

  // ── the six strings, each the whole of what its drive puts on the wire ─────
  const citedRow = cited[0];
  const realTag = tag;

  // E1's mutant: buildBookTag stops carrying the passage. This is the tree as it stood at
  // 768305f, so the mutant is not a hypothetical -- it is the defect this piece closes.
  const askNoMatn = await mutantModule(temp, 'api/ask.js', 'book-drops-matn', (src) => src.replace(
    '  const matnAttrs = carried ? ` matn="${carried}"` + (cut ? \' cut="1"\' : \'\') : \'\';',
    '  const matnAttrs = \'\';  // mutant-drops-matn',
  ), 'const matnAttrs = \'\';  // mutant-drops-matn').then((mod) => ({ mod }), (error) => ({ error }));

  // E2's mutant: the emptiness test goes, so a passage that is nothing at all still earns an
  // attribute -- and therefore a control the reader can press onto nothing.
  const askEmptyMatn = await mutantModule(temp, 'api/ask.js', 'book-carries-empty', (src) => src.replace(
    '  const carried = kept.trim() ? Buffer.from(kept, \'utf8\').toString(\'base64\') : \'\';',
    '  const carried = Buffer.from(kept || \' \', \'utf8\').toString(\'base64\');  // mutant-empty-matn',
  ), 'mutant-empty-matn').then((mod) => ({ mod }), (error) => ({ error }));

  // E3's mutant: the ceiling goes. A caller handing in more than the service can send would then
  // have all of it carried, and -- because the cut is measured by the slice -- carried in silence.
  // POSTSHIP FIX3 item 3 (2026-10-25): the ceiling's line now ends on a whole word (api/ask.js bookMatnSlice); the mutant
  // removes the same ceiling from that line. Was: '  const kept = matn.slice(0, LIB_MAX_CHARS_PER_HIT_DEFAULT);'.
  const askNoCeiling = await mutantModule(temp, 'api/ask.js', 'book-no-ceiling', (src) => src.replace(
    '  const kept = bookMatnSlice(matn, LIB_MAX_CHARS_PER_HIT_DEFAULT);',
    '  const kept = matn;  // mutant-no-ceiling',
  ), 'const kept = matn;  // mutant-no-ceiling').then((mod) => ({ mod }), (error) => ({ error }));

  // E5's mutant: the second half of the locator gate goes, so an automatically numbered atom
  // gets a printed page again -- and the panel would head a passage with a page nobody can open.
  const toolsAutoPage = await mutantModule(temp, 'lib/free-brain/tools.js', 'auto-gets-a-page', (src) => src.replace(
    "    const citable = prov.page_citable === true && prov.numbering !== 'auto';",
    "    const citable = prov.page_citable === true;  // mutant-auto-page",
  ), 'mutant-auto-page').then((mod) => ({ mod }), (error) => ({ error }));

  const mutantsBuilt = [askNoMatn, askEmptyMatn, askNoCeiling, toolsAutoPage];
  ok('E-pre all four section-E mutants reached disk and imported',
    mutantsBuilt.every((m) => !m.error),
    mutantsBuilt.map((m) => (m.error ? m.error.message : 'ok')).join(' | '));

  const noMatnTag = askNoMatn.mod ? String(askNoMatn.mod.buildBookTag(citedRow).tag) : 'NO-TAG';

  // A row whose passage is EMPTY -- the shape E2 is about, handed straight to the builder.
  const emptyRow = Object.assign({}, citedRow, { text: '' });
  const emptyRealTag = String(ask.buildBookTag(emptyRow).tag);
  const emptyMutantTag = askEmptyMatn.mod ? String(askEmptyMatn.mod.buildBookTag(emptyRow).tag) : 'NO-TAG';

  // A passage LONGER than the measured ceiling. Built from one repeated letter so that a count of
  // characters is a count of the passage and not of anything the fixture happens to contain.
  const LONG = 'ح'.repeat(CEILING + 250);
  const longRow = Object.assign({}, citedRow, { text: LONG });
  const longTag = String(ask.buildBookTag(longRow).tag);
  const longNoCeilingTag = askNoCeiling.mod ? String(askNoCeiling.mod.buildBookTag(longRow).tag) : 'NO-TAG';

  // A THIRD RECORDED HIT, AND THE ONE THAT MAKES «no silent cut» MEAN SOMETHING WIDER. The
  // service can cut a passage before we ever see it and says so in `truncated`; that is a
  // different cut from ours and the SAME fact to a reader. lib/lib-service.js records it,
  // lib/free-brain/tools.js now carries it onto the row as `matnCut`, and the card must wear
  // the mark even though nothing on this side removed a character.
  const truncHit = FIXTURES.hit_truncated;
  const truncCtx = ctx({ libFlagValue: 'on', libToken: FIXTURE_TOKEN, fetchImpl: libServing(truncHit) });
  const truncOut = await quiet(() => tools.runTool('search_library', { query: 'q' }, truncCtx));
  const truncRow = truncOut.added[0];
  const truncTag = truncRow ? String(ask.buildBookTag(truncRow).tag) : 'NO-TAG';

  // The same recorded hit with ONE field changed: the numbering becomes automatic, which is the
  // condition under which the chip already refuses to print a place.
  const autoHit = Object.assign({}, HIT, { numbering: 'auto' });
  const autoCtx = ctx({ libFlagValue: 'on', libToken: FIXTURE_TOKEN, fetchImpl: libServing(autoHit) });
  const autoOut = await quiet(() => tools.runTool('search_library', { query: 'q' }, autoCtx));
  const autoRow = autoOut.added[0];
  const autoTag = autoRow ? String(ask.buildBookTag(autoRow).tag) : 'NO-TAG';

  let autoMutantTag = 'NO-TAG';
  if (toolsAutoPage.mod) {
    const mutCtx = ctx({ libFlagValue: 'on', libToken: FIXTURE_TOKEN, fetchImpl: libServing(autoHit) });
    mutCtx.table = toolsAutoPage.mod.createEvidenceTable();
    const mutOut = await quiet(() => toolsAutoPage.mod.runTool('search_library', { query: 'q' }, mutCtx));
    if (mutOut.added[0]) autoMutantTag = String(ask.buildBookTag(mutOut.added[0]).tag);
  }

  // E4: the brief turn, and the same turn with the offer forced open.
  const briefBook = loop.pickBookCards(brief.out ? brief.out.cited : [], 3, ask.buildBookTag);
  const loopAlwaysOffers = await mutantModule(temp, 'lib/free-brain/loop.js', 'always-offers-library',
    (src) => src.replace(
      "  const libOffered = libEligible === true && libFlagValue === 'on' && libToken !== '';",
      '  const libOffered = true;  // mutant-always-offers',
    ), 'const libOffered = true;  // mutant-always-offers').then((mod) => ({ mod }), (error) => ({ error }));

  let briefMutantOffered = [];
  if (loopAlwaysOffers.mod) {
    const stub = providerStub([TEXT_ROUND('جواب.')]);
    try {
      await quiet(() => loopAlwaysOffers.mod.runFreeBrainTurn(Object.assign(
        {}, TURN_BASE, OFF, { fetchImpl: libServing(HIT) },
      )));
    } finally { briefMutantOffered = stub.offered; stub.restore(); }
  }

  // ── the client, booted once, over those strings ────────────────────────────
  const client = await quiet(() => bootClient());

  const showFor = (serverTag) => client.show(
    'جوابٌ قصير.\n\n' + serverTag,
  );

  // ---- E1 --------------------------------------------------------------------
  const shownReal = showFor(realTag);
  shownReal.open();
  ok('E1  a cited atom WITH a matn: the touch opens, and what it opens is the passage that arrived',
    shownReal.buttons === 1
      && shownReal.exact(citedRow.text)
      && citedRow.text === HIT.text,
    ascii(JSON.stringify({ buttons: shownReal.buttons, shown: shownReal.matn(), arrived: citedRow.text })));

  ok('E1b ...and it was FOLDED until it was touched, and folds again when it is touched twice',
    shownReal.wasFoldedBeforeFirstTouch && (shownReal.close(), !shownReal.hasText(citedRow.text)),
    ascii(JSON.stringify({ folded: shownReal.wasFoldedBeforeFirstTouch })));

  const shownNoMatn = showFor(noMatnTag);
  ok('E1c MUTANT KILLED: buildBookTag stops carrying the passage and the reader loses the touch',
    shownNoMatn.buttons === 0 && !shownNoMatn.hasText(citedRow.text) && shownReal.buttons === 1,
    ascii(JSON.stringify({ mutantButtons: shownNoMatn.buttons, realButtons: shownReal.buttons })));

  // ---- E2 --------------------------------------------------------------------
  // The recorded hit minus one field, carried all the way to a screen.
  const shownTextless = showFor(bareTurn.out.text);
  const shownEmptyReal = showFor(emptyRealTag);
  ok('E2  an atom with NO `text` reaches the reader as no chip, no touch and no empty space',
    bareTurn.out.cited.length === 0
      && shownTextless.buttons === 0 && shownTextless.chips === 0
      && shownEmptyReal.buttons === 0 && shownEmptyReal.panels === 0,
    ascii(JSON.stringify({
      textlessButtons: shownTextless.buttons, textlessChips: shownTextless.chips,
      emptyRowButtons: shownEmptyReal.buttons, emptyRowPanels: shownEmptyReal.panels,
    })));

  const shownEmptyMutant = showFor(emptyMutantTag);
  ok('E2b MUTANT KILLED: carrying an empty passage anyway puts a control over nothing',
    shownEmptyMutant.buttons === 1 && shownEmptyReal.buttons === 0,
    ascii(JSON.stringify({ mutantButtons: shownEmptyMutant.buttons, realButtons: shownEmptyReal.buttons })));

  // ---- E3 --------------------------------------------------------------------
  const shownLong = showFor(longTag);
  shownLong.open();
  const cutNote = client.grab('BOOK_MATN_CUT_NOTE');
  ok('E3  a passage past the measured ceiling is cut AT it, and the cut is said out loud',
    shownLong.matn().length === CEILING
      && shownLong.matn() === LONG.slice(0, CEILING)
      && typeof cutNote === 'string' && cutNote.length > 0
      && shownLong.hasText(cutNote)
      && shownLong.matn().indexOf(cutNote) === -1,
    ascii(JSON.stringify({ shown: shownLong.matn().length, ceiling: CEILING, sent: LONG.length })));

  const shownLongNoCeiling = showFor(longNoCeilingTag);
  shownLongNoCeiling.open();
  ok('E3b MUTANT KILLED: without the ceiling the whole passage rides, and rides in silence',
    shownLongNoCeiling.matn().length === LONG.length
      && !shownLongNoCeiling.hasText(cutNote)
      && shownLong.matn().length === CEILING,
    ascii(JSON.stringify({ mutant: shownLongNoCeiling.matn().length, real: shownLong.matn().length })));

  const shownTrunc = showFor(truncTag);
  shownTrunc.open();
  ok('E3c a passage the SERVICE cut wears the mark too, though nothing on this side cut it',
    !!truncRow && truncHit.truncated === true
      && truncRow.text.length < CEILING
      && shownTrunc.exact(truncRow.text)
      && shownTrunc.hasText(cutNote),
    ascii(JSON.stringify({
      serviceSaidTruncated: truncHit.truncated, weCut: truncRow && truncRow.text.length >= CEILING,
      markShown: shownTrunc.hasText(cutNote),
    })));

  // ---- E4 --------------------------------------------------------------------
  const shownBrief = showFor(brief.out.text);
  ok('E4  a brief turn shows zero book chips and zero passage, exactly as it did before this piece',
    briefBook.length === 0 && shownBrief.chips === 0 && shownBrief.buttons === 0
      && shownBrief.panels === 0 && brief.out.text.indexOf('<book') === -1,
    ascii(JSON.stringify({ cards: briefBook.length, chips: shownBrief.chips })));

  ok('E4b MUTANT KILLED: forcing the offer open puts search_library on a brief turn\'s wire',
    !loopAlwaysOffers.error
      && briefMutantOffered.length > 0
      && briefMutantOffered.every((names) => names.includes('search_library'))
      && brief.offered.every((names) => !names.includes('search_library')),
    JSON.stringify({ mutant: briefMutantOffered[0] || [], real: brief.offered[0] || [] }));

  // ---- E5 --------------------------------------------------------------------
  const shownAuto = showFor(autoTag);
  shownAuto.open();
  const DIGITS = [String(HIT.volume), String(HIT.page_start), String(HIT.page_end)];
  ok('E5  an automatically numbered atom shows its passage under NO page it refused to print',
    !!autoRow && shownAuto.buttons === 1
      && shownAuto.exact(autoRow.text)
      && DIGITS.every((d) => !shownAuto.allText().includes(d))
      && !/ref=/.test(autoTag),
    ascii(JSON.stringify({ tag: autoTag, shown: shownAuto.allText().slice(0, 120) })));

  const shownAutoMutant = showFor(autoMutantTag);
  shownAutoMutant.open();
  ok('E5b MUTANT KILLED: dropping the automatic-numbering half heads the passage with a page',
    autoMutantTag !== 'NO-TAG'
      && DIGITS.some((d) => shownAutoMutant.allText().includes(d))
      && DIGITS.every((d) => !shownAuto.allText().includes(d)),
    ascii(JSON.stringify({ mutantTag: autoMutantTag })));

  // ---- E6 --------------------------------------------------------------------
  // The poison was installed before section A and has been under every drive since, the client
  // boot and every render included. A guard that reached a real host would have thrown by now.
  ok('E6  the whole guard ran with globalThis.fetch poisoned and never once touched it',
    poisoned.calls === 0, 'poisoned fetch invoked ' + poisoned.calls + ' time(s)');

  const toolsGlobalFetch = await mutantModule(temp, 'lib/free-brain/tools.js', 'library-uses-global-fetch',
    (src) => src.replace(
      '      fetchImpl: ctx.fetchImpl,\n      signal: ctx.signal,',
      '      fetchImpl: undefined,  // mutant-global-fetch\n      signal: ctx.signal,',
    ), 'mutant-global-fetch').then((mod) => ({ mod }), (error) => ({ error }));
  let poisonReached = -1;
  if (toolsGlobalFetch.mod) {
    const before = poisoned.calls;
    const leakCtx = ctx({ libFlagValue: 'on', libToken: FIXTURE_TOKEN, fetchImpl: libServing(HIT) });
    leakCtx.table = toolsGlobalFetch.mod.createEvidenceTable();
    await quiet(() => toolsGlobalFetch.mod.runTool('search_library', { query: 'q' }, leakCtx));
    poisonReached = poisoned.calls - before;
    poisoned.calls = before;   // the mutant's reach is measured, not carried into E6's own claim
  }
  ok('E6b MUTANT KILLED: bypassing the injected seam sends the library at the real global fetch',
    poisonReached === 1, 'poisoned fetch reached ' + poisonReached + ' time(s) by the mutant');



  // ==========================================================================
  section('F. A NAME SURVIVES WHEN A BOOK IN THIS TURN\'S HANDS WAS WRITTEN BY THE MAN');
  // ==========================================================================
  //
  // THE DEFECT THIS SECTION PINS. lib/output-reviewer.js strips an attribution unless the name
  // resolves to one of the twenty-one registry rows -- `officialSourceFor` opens with
  // `if (!rule) return false` -- so a sentence crediting ابن قدامة while holding his own page
  // of المغني lost the credit, and a sentence crediting a man nobody published had nothing to
  // strip and kept a fabricated one. The rule under test now has a second licence: a library
  // atom whose AUTHOR is the man named, supporting the sentence.
  //
  // THE ROWS ARE BUILT BY HAND HERE, ON PURPOSE, AND THE MATN IS NOT. Sections A-E drive the
  // recorded service wire; this section is about a decision taken four modules downstream of it,
  // and the eight rows below differ from each other by ONE field each -- author, kind, matn --
  // which is exactly what a recorded wire cannot be made to vary. Zero network and zero token:
  // nothing here is fetched. But the passage itself is READ OFF the fixture rather than retyped,
  // so a matn that stopped supporting its own sentence would still be caught here.
  //
  // AND THEY GO THROUGH THE REAL `reviewerEvidence`. The reviewer never sees a row; it sees what
  // lib/free-brain/loop.js hands it. Building the reviewer's input by hand would have hidden the
  // two fields this piece added and made F-Me and F-Mf unkillable.

  const reviewer = await esm('lib/output-reviewer.js');
  const MATN = HIT.text;
  const NAMED = "ابن قدامة المقدسي";
  const CLAIM = "قال " + NAMED + ': ' + MATN;
  const UNRELATED = "صلاةُ الجماعةِ واجبةٌ على الرجالِ في المسجدِ.";

  const bookRow = (over) => Object.assign({
    kind: 'lib_book', title: "المغني", url: '', publisher: NAMED,
    text: MATN, recordId: 'lib:' + HIT.atom_id, bookTitle: "المغني",
    author: NAMED, locator: '', matnCut: false, ref: 1,
  }, over);

  // The one registry scholar this section needs, read out of the reviewer's own export rather
  // than retyped -- a guard that hard-codes a host proves only that its own copy equals itself.
  const rule = reviewer.REVIEW_AUTHORITY_SOURCES.find((r) => r.canonical === "ابن باز");
  const fatwaRow = (over) => Object.assign({
    kind: 'fatwa', title: "حكم الماء الطهور",
    url: 'https://' + (rule ? rule.hosts[0] : 'missing.invalid') + '/fatwas/1234',
    publisher: rule ? rule.canonical : '', text: MATN,
    scholarId: 'binbaz', recordId: '1234', ref: 1, retrievedAt: '2026-08-01',
  }, over);

  // KEEP / STRIP is read off the reviewer's own annotation, never off a substring search for the
  // name: `generalizeAttribution` can leave a name standing in a sentence it also handled, and
  // «the name is still in the text» would have called that a keep.
  //
  // IT USED TO READ THE ANNOTATION *AND* THE MARK (owner, 18 Sep). The mark is no longer written,
  // so STRIP is the record of the act — `removed-unsupported-attribution` — CONFIRMED against the
  // text: the authority the reviewer recorded stripping must really be absent from what ships.
  // The mark could never give that second clause, because it said «something came off» without
  // saying whose name, and whose name is the entire subject of F1..F8.
  const verdict = (RV, LP, text, rows) => {
    const out = RV.reviewAnswer({ text, evidence: rows.map(LP.reviewerEvidence), domain: 'fiqh' });
    const kept = out.annotations.some((a) => a.action === 'kept-sourced-attribution');
    const stripped = out.annotations.some((a) => a.action === 'removed-unsupported-attribution'
      && typeof a.claimedAuthority === 'string'
      && a.claimedAuthority.length > 0
      && !out.text.includes(a.claimedAuthority));
    return kept ? 'KEEP' : (stripped ? 'STRIP' : 'NEITHER');
  };

  const ROWS = [
    ['F1  a book whose author IS the man named, and the matn supports the sentence -> the name stands',
      CLAIM, [bookRow({})], 'KEEP'],
    ['F2  the same sentence over a book by SOMEONE ELSE -> the name comes off',
      CLAIM, [bookRow({ author: "النووي الدمشقي", publisher: "النووي الدمشقي" })], 'STRIP'],
    ['F3  a book atom the service sent with NO author -> the name comes off',
      CLAIM, [bookRow({ author: '', publisher: '' })], 'STRIP'],
    ['F4  a row that is NOT a book atom, carrying a matching `author` -> the name comes off',
      CLAIM, [bookRow({ kind: 'live_result', url: 'https://blog.invalid/x' })], 'STRIP'],
    ['F5  a registry scholar on his own domain -> unchanged, the name stands',
      "قال " + rule.canonical + ': ' + MATN, [fatwaRow({})], 'KEEP'],
    ['F6  the same scholar on a mirror host -> unchanged, the name comes off',
      "قال " + rule.canonical + ': ' + MATN,
      [fatwaRow({ url: 'https://mirror.invalid/f/1', scholarId: 'mirror', recordId: '9' })], 'STRIP'],
    ['F7  the author matches but the matn does not support the sentence -> the name comes off',
      "قال " + NAMED + ': ' + UNRELATED, [bookRow({})], 'STRIP'],
    ['F8  a one-word name over a one-word author -> the name comes off',
      "قال " + "أحمد" + ': ' + MATN,
      [bookRow({ author: "أحمد", publisher: "أحمد" })], 'STRIP'],
  ];

  ok('F0  the book kind is ONE string in two files -- reviewer and loop agree byte for byte',
    (function () {
      // lib/output-reviewer.js is pure by contract: guards/output-reviewer-mutant-lib.cjs copies
      // THAT FILE ALONE into a temp directory, so a relative import there makes every mutant twin
      // fail to resolve and seven guards assert `mutant.loaded`. The constant is therefore
      // declared in both files and pinned HERE instead of imported across.
      const a = /const LIB_BOOK_KIND = '([^']+)'/.exec(read('lib/output-reviewer.js'));
      const b = /const LIB_BOOK_KIND = '([^']+)'/.exec(read('lib/free-brain/loop.js'));
      return !!a && !!b && a[1] === b[1] && a[1] === 'lib_book';
    })(), 'the two declarations of LIB_BOOK_KIND differ');

  const base = {};
  for (const [label, text, rows, want] of ROWS) {
    const got = verdict(reviewer, loop, text, rows);
    base[label.slice(0, 2)] = got;
    ok(label, got === want, 'want=' + want + ' got=' + got);
  }

  // -- the mutants -----------------------------------------------------------
  //
  // Each one removes ONE line of the new licence and names the row that has to notice. A mutant
  // that flips nothing is a hole in this section, not a pass, so every claim below is written as
  // «this row flipped», never as «the guard still ran».
  const flip = async (rel, name, mutate, probe, which, text, rows, wasWant) => {
    const twin = await mutantModule(temp, rel, name, mutate, probe)
      .then((mod) => ({ mod }), (error) => ({ error }));
    if (twin.error) return { got: 'LOAD-FAILED', detail: twin.error.message };
    const RV = rel === 'lib/output-reviewer.js' ? twin.mod : reviewer;
    const LP = rel === 'lib/free-brain/loop.js' ? twin.mod : loop;
    return { got: verdict(RV, LP, text, rows), detail: which + ' was ' + wasWant };
  };

  const F1 = ROWS[0]; const F3 = ROWS[2]; const F4 = ROWS[3]; const F7 = ROWS[6]; const F8 = ROWS[7];

  const mA = await flip('lib/output-reviewer.js', 'attr-no-kind',
    (s) => s.replace('    if (item.kind !== LIB_BOOK_KIND) return false;',
      '    if (false) return false;  // mutant-attr-no-kind'),
    'mutant-attr-no-kind', 'F4', F4[1], F4[2], 'STRIP');
  ok('F-Ma MUTANT KILLED: without the `kind` test the licence leaks to any row with an author',
    mA.got === 'KEEP', 'F4 got ' + mA.got + ' | ' + (mA.detail || ''));

  // F-Mb0 IS NOT A MUTANT, IT IS THE REASON THE NEXT ONE HAS TWO LINES IN IT. Removing
  // `if (!author) return false;` on its own flips NOTHING: `containsWholeWords` refuses an empty
  // haystack and an empty needle itself, and '' never equals a non-empty claim. The emptiness is
  // defended by the SHAPE of the match and not by that line, so a one-line mutant of it would
  // have been a hole reported as a pass. F-Mb below says what the line does defend against.
  const mB0 = await flip('lib/output-reviewer.js', 'attr-no-empty-author-alone',
    (s) => s.replace('    if (!author) return false;',
      '    if (false) return false;  // mutant-attr-empty-author-alone'),
    'mutant-attr-empty-author-alone', 'F3', F3[1], F3[2], 'STRIP');
  ok('F-Mb0 the empty-author line ALONE carries no verdict -- an empty name matches nothing anyway',
    mB0.got === 'STRIP', 'F3 got ' + mB0.got + ' | ' + (mB0.detail || ''));

  // AND F-Mb IS TWO LINES BECAUSE NO ONE LINE THERE CAN BE KILLED. Measured: the empty-author
  // test is unkillable on its own AND unkillable together with `containsWholeWords`' own empty
  // guard -- ` ${''} ` is TWO spaces, and a normalised name is single-spaced and trimmed, so an
  // empty author matches nothing under whole-word containment however many guards are removed.
  // What the line actually defends against is the raw `includes` this file used to use before
  // «عبدالعزيز آل الشيخ» was found inside «عبدالعزيز الراجحي», under which '' is inside
  // every string there is. So the mutant restores that older idiom and takes the line out, and
  // the pair flips F3. Stated plainly rather than dressed up: a ONE-line mutant of that test
  // would flip nothing, and this guard says so out loud in F-Mb0 above.
  const mB = await flip('lib/output-reviewer.js', 'attr-raw-contains-no-empty-guard',
    (s) => s
      .replace('    if (!author) return false;',
        '    if (false) return false;  // mutant-attr-empty-author')
      .replace([
        '    const named = author === claimed',
        '      || containsWholeWords(author, claimed)',
        '      || containsWholeWords(claimed, author)',
        '      || sameManByNameForm(item.author, attribution.claimed);',
      ].join('\n'),
        '    const named = author === claimed || author.includes(claimed)'
        + ' || claimed.includes(author)  // mutant-attr-raw-contains\n'
        + '      || sameManByNameForm(item.author, attribution.claimed);'),
    'mutant-attr-raw-contains', 'F3', F3[1], F3[2], 'STRIP');
  ok('F-Mb MUTANT KILLED: drop the empty test and the whole-word rule and an authorless atom'
    + ' licenses every name',
    mB.got === 'KEEP', 'F3 got ' + mB.got + ' | ' + (mB.detail || ''));

  const mC = await flip('lib/output-reviewer.js', 'attr-no-support',
    (s) => s.replace('    return named && supportsSentence(sentence, item);',
      '    return named;  // mutant-attr-no-support'),
    'mutant-attr-no-support', 'F7', F7[1], F7[2], 'STRIP');
  ok('F-Mc MUTANT KILLED: without `supportsSentence` a name on the shelf licenses any sentence',
    mC.got === 'KEEP', 'F7 got ' + mC.got + ' | ' + (mC.detail || ''));

  const mD = await flip('lib/output-reviewer.js', 'attr-no-floor',
    (s) => s.replace("  if (claimed.split(' ').filter(Boolean).length < 2) return null;",
      '  if (false) return null;  // mutant-attr-no-floor'),
    'mutant-attr-no-floor', 'F8', F8[1], F8[2], 'STRIP');
  ok('F-Md MUTANT KILLED: without the two-word floor one word licenses every author sharing it',
    mD.got === 'KEEP', 'F8 got ' + mD.got + ' | ' + (mD.detail || ''));

  const mE = await flip('lib/free-brain/loop.js', 'evidence-drops-kind',
    (s) => s.replace("    kind: row.kind === LIB_BOOK_KIND ? row.kind : '',",
      "    kind: '',  // mutant-evidence-no-kind"),
    'mutant-evidence-no-kind', 'F1', F1[1], F1[2], 'KEEP');
  ok('F-Me MUTANT KILLED: a reviewer not told the row is a book strips the author off his own page',
    mE.got === 'STRIP', 'F1 got ' + mE.got + ' | ' + (mE.detail || ''));

  const mF = await flip('lib/output-reviewer.js', 'view-drops-author',
    (s) => s.replace("    author: evidenceField(item, ['author']),",
      "    author: '',  // mutant-view-no-author"),
    'mutant-view-no-author', 'F1', F1[1], F1[2], 'KEEP');
  ok('F-Mf MUTANT KILLED: an author dropped on the way into the view strips the man from his book',
    mF.got === 'STRIP', 'F1 got ' + mF.got + ' | ' + (mF.detail || ''));

  ok('F9  the whole of section F ran with globalThis.fetch still poisoned',
    poisoned.calls === 0, 'poisoned fetch invoked ' + poisoned.calls + ' time(s)');

  // ==========================================================================
  section('G. AA-53 -- ONE BOOK IS ONE CARD, AND IT CARRIES EVERY PLACE');
  // ==========================================================================
  //
  // THE DEFECT. Three atoms of ONE book became three chips -- same title, same author, three
  // places -- because nothing on this path grouped by book: the evidence table de-duplicates on
  // `url` and a book row has none, and `pickBookCards` de-duplicated on the WHOLE tag, which two
  // chips differing by one `ref=` are not. And a passage the corpus cut at a page boundary came
  // back as two atoms whose text overlapped, so the reader read one sentence twice.
  //
  // THE INPUT IS THE SERVICE WIRE, NOT A HAND-BUILT ROW. Every atom below is the recorded
  // `hit_page_citable` shape with the fields this case varies -- text, pages, book -- changed and
  // nothing else, fed through the real `runTool('search_library')`. The card is the real
  // `pickBookCards` over the real `buildBookTag`. Nothing in this section is retyped from the
  // code it tests.
  //
  // AND THE NEGATIVE IS THE HALF THAT MATTERS. Over-stitching DELETES a sentence from the
  // reader's screen for good, so G4 gives two genuinely separate passages sixty pages apart the
  // exact suffix/prefix shape a boundary split has, and requires that the wording alone does not
  // weld them. G-M3 is the mutant that proves that refusal is a rule and not an accident.

  // The volume is READ OFF the fixture, never retyped: a guard that hard-codes a locator
  // proves only that its own copy equals itself.
  const G_VOL = 'ج' + HIT.volume;
  const bookHit = (over) => Object.assign({}, HIT, over);
  const libServingMany = (hits) => async () => { libCalls += 1; return json({ hits, total: hits.length }); };
  const rowsFor = async (hits) => {
    const local = ctx({ libFlagValue: 'on', libToken: FIXTURE_TOKEN, fetchImpl: libServingMany(hits) });
    await quiet(() => tools.runTool('search_library', { query: 'الماء' }, local));
    return local.table.rows;
  };
  const refOf = (t) => { const m = /ref="([^"]*)"/.exec(String(t)); return m ? m[1] : ''; };
  const matnOf = (t) => {
    const m = /matn="([^"]*)"/.exec(String(t));
    return m ? Buffer.from(m[1], 'base64').toString('utf8') : '';
  };
  const times = (hay, needle) => String(hay).split(needle).length - 1;
  const oneTag = (cards) => (cards.length === 1 ? String(cards[0].tag) : 'NO-SINGLE-BOOK-CARD');

  // One passage of المغني cut at the foot of p.150: G_A ends with the run G_B opens with.
  const G_SHARED = 'فالطهورُ هو الباقي على أصلِ خِلقتِه';
  const G_A = 'المياهُ ثلاثةُ أقسامٍ طهورٌ وطاهرٌ ونجس. ' + G_SHARED;
  const G_B = G_SHARED + ' لم يخالطْه شيءٌ يسلبُه اسمَ الماءِ المطلق.';
  const G_WHOLE = G_A + G_B.slice(G_SHARED.length);
  // A second, genuinely separate passage sixty pages on -- and it ENDS with a formula the third
  // passage OPENS with, which is the exact shape a boundary split wears.
  const G_FORMULA = 'وهذا هو الصحيحُ من قولِ أهلِ العلمِ في هذه المسألةِ والله أعلم.';
  const G_FAR = 'وأمّا الطاهرُ غيرُ المطهّرِ فهو ما خالطَه طاهرٌ فغيّرَ أحدَ أوصافِه. ' + G_FORMULA;
  const G_LATER = G_FORMULA + ' ثمّ اختلفوا في الماءِ المستعملِ على قولين.';

  const G_SLICES = [
    bookHit({ atom_id: 'g-0147', page_start: 147, page_end: 150, text: G_A }),
    bookHit({ atom_id: 'g-0150', page_start: 150, page_end: 150, text: G_B }),
    bookHit({ atom_id: 'g-0207', page_start: 207, page_end: 208, text: G_FAR }),
  ];

  const gRows = await rowsFor(G_SLICES);
  const gCards = loop.pickBookCards(gRows, 3, ask.buildBookTag);
  const gTag = oneTag(gCards);
  const gMatn = matnOf(gTag);
  ok('G1  three atoms of one book reach the selection as three separate rows',
    gRows.length === 3 && new Set(gRows.map((r) => r.bookTitle)).size === 1,
    JSON.stringify({ rows: gRows.length, refs: gRows.map((r) => r.ref) }));
  ok('G2  ...and become ONE card', gCards.length === 1, 'cards=' + gCards.length);
  ok('G3  ...naming BOTH real places, both of them',
    refOf(gTag).indexOf('147-150') !== -1 && refOf(gTag).indexOf('207-208') !== -1,
    ascii(refOf(gTag)));
  ok('G4  ...with the boundary-split sentence appearing exactly ONCE',
    times(gMatn, G_SHARED) === 1, 'occurrences=' + times(gMatn, G_SHARED));
  ok('G5  ...and no character of either passage lost to the stitch',
    gMatn === G_WHOLE + '\n\n' + G_FAR,
    'matn chars=' + gMatn.length + ' expected=' + (G_WHOLE + '\n\n' + G_FAR).length);
  ok('G6  ...and the stitched halves print as ONE page range, not two places',
    refOf(gTag) === G_VOL + ' · ص147-150 · ' + G_VOL + ' · ص207-208',
    ascii(refOf(gTag)));

  // THE NEGATIVE, TWICE.
  const gOther = await rowsFor([
    bookHit({ atom_id: 'g-b1', page_start: 147, page_end: 150, text: G_A }),
    bookHit({ atom_id: 'g-b2', page_start: 147, page_end: 150, text: G_B,
      book_title: 'مجموع الفتاوى', author: 'ابن تيمية' }),
  ]);
  const gOtherCards = loop.pickBookCards(gOther, 3, ask.buildBookTag);
  ok('G7  NEGATIVE: two DIFFERENT books are still two cards',
    gOtherCards.length === 2, 'cards=' + gOtherCards.length);
  ok('G8  ...and neither of them lost its passage',
    gOtherCards.length === 2 && matnOf(gOtherCards[0].tag) === G_A
      && matnOf(gOtherCards[1].tag) === G_B, 'a passage changed');

  const gShared = await rowsFor([
    bookHit({ atom_id: 'g-c1', page_start: 207, page_end: 208, text: G_FAR }),
    bookHit({ atom_id: 'g-c2', page_start: 266, page_end: 266, text: G_LATER }),
  ]);
  const gSharedCards = loop.pickBookCards(gShared, 3, ask.buildBookTag);
  const gSharedTag = oneTag(gSharedCards);
  const gSharedMatn = matnOf(gSharedTag);
  ok('G9  NEGATIVE: two passages sixty pages apart that SHARE a phrase are one card...',
    gSharedCards.length === 1, 'cards=' + gSharedCards.length);
  ok('G10 ...but are NOT stitched -- the shared phrase stands twice and no text is deleted',
    times(gSharedMatn, G_FORMULA) === 2 && gSharedMatn === G_FAR + '\n\n' + G_LATER,
    'occurrences=' + times(gSharedMatn, G_FORMULA));
  ok('G11 ...and both places are named, neither swallowed by the other',
    refOf(gSharedTag) === G_VOL + ' · ص207-208 · ' + G_VOL + ' · ص266', ascii(refOf(gSharedTag)));

  // THE IDENTITY CASE. A book cited once must come out of the merge exactly as the row itself
  // builds -- byte for byte, not "equivalent". This is the check that would catch the merge
  // rewriting a locator or re-encoding a passage on the ordinary single-slice path.
  const gOne = await rowsFor([G_SLICES[2]]);
  const gOneDirect = gOne.length === 1 ? ask.buildBookTag(gOne[0]) : null;
  ok('G12 a book cited ONCE builds the same tag through the merge as from the row itself',
    !!gOneDirect && oneTag(loop.pickBookCards(gOne, 3, ask.buildBookTag)) === String(gOneDirect.tag),
    'the merged-path tag differs from the direct one');

  // THE CEILING. Three slices of one book cost ONE slot now, so a second book is no longer
  // evicted by a repeated one.
  const gCap = await rowsFor(G_SLICES.concat([
    bookHit({ atom_id: 'g-d1', page_start: 9, page_end: 9, text: 'نصٌّ من كتابٍ آخر.',
      book_title: 'مجموع الفتاوى', author: 'ابن تيمية' }),
  ]));
  ok('G13 four rows of two books make two cards -- the repeat no longer evicts the distinct one',
    loop.pickBookCards(gCap, 3, ask.buildBookTag).length === 2,
    'cards=' + loop.pickBookCards(gCap, 3, ask.buildBookTag).length);

  // -- the mutants -----------------------------------------------------------
  //
  // Each removes ONE line of the merge and names the row that has to notice. A mutant that flips
  // nothing is a hole in this section, not a pass.
  const gFlip = async (name, mutate, probe) => {
    const twin = await mutantModule(temp, 'lib/free-brain/loop.js', name, mutate, probe)
      .then((mod) => ({ mod }), (error) => ({ error }));
    return twin;
  };

  const gM1 = await gFlip('book-no-grouping',
    (s) => s.replace('function bookKeyOf(row) {\n  const title',
      'function bookKeyOf(row) {\n  if (row) return null;  // mutant-book-no-grouping\n  const title'),
    'mutant-book-no-grouping');
  ok('G-M1 MUTANT KILLED: without the grouping one book is three cards again',
    !gM1.error && gM1.mod.pickBookCards(gRows, 3, ask.buildBookTag).length === 3
      && gCards.length === 1,
    gM1.error ? gM1.error.message
      : 'mutant cards=' + gM1.mod.pickBookCards(gRows, 3, ask.buildBookTag).length);

  const gM2 = await gFlip('book-no-stitch',
    (s) => s.replace('function bookStitch(passage, text, span) {\n  if (!passage.text || !text) return null;',
      'function bookStitch(passage, text, span) {\n  if (passage) return null;  // mutant-book-no-stitch\n  if (!passage.text || !text) return null;'),
    'mutant-book-no-stitch');
  const gM2Matn = gM2.error ? '' : matnOf(oneTag(gM2.mod.pickBookCards(gRows, 3, ask.buildBookTag)));
  ok('G-M2 MUTANT KILLED: without the stitch the reader reads the same sentence twice',
    !gM2.error && times(gM2Matn, G_SHARED) === 2 && times(gMatn, G_SHARED) === 1,
    gM2.error ? gM2.error.message : 'mutant occurrences=' + times(gM2Matn, G_SHARED));

  const gM3 = await gFlip('book-no-page-test',
    (s) => s.replace('  if (paged && !bookSpansTouch(passage.span, span)) return null;',
      '  if (false) return null;  // mutant-book-no-page-test'),
    'mutant-book-no-page-test');
  const gM3Matn = gM3.error ? '' : matnOf(oneTag(gM3.mod.pickBookCards(gShared, 3, ask.buildBookTag)));
  ok('G-M3 MUTANT KILLED: without the page test a shared phrase welds two passages and deletes one',
    !gM3.error && times(gM3Matn, G_FORMULA) === 1 && times(gSharedMatn, G_FORMULA) === 2,
    gM3.error ? gM3.error.message : 'mutant occurrences=' + times(gM3Matn, G_FORMULA));

  ok('G14 every row in section G came from the injected library seam, none from the network',
    poisoned.calls === 0, 'poisoned fetch invoked ' + poisoned.calls + ' time(s)');

  // ==========================================================================
  section('H. AA-63 -- A PARAGRAPH IN THE BOOK IS A PARAGRAPH ON THE SCREEN');
  // ==========================================================================
  //
  // THE DEFECT. `clean` in lib/free-brain/tools.js folded EVERY whitespace run to one space, so a
  // page written in paragraphs reached the reader as one unbroken block -- and for a library atom
  // that block is what the book card's own panel shows, letter for letter.
  //
  // THE TENSION IS REAL AND IS RESOLVED BY A CENSUS, NOT BY TASTE. The same collapse also removes
  // the ragged whitespace that would otherwise reach the reader as holes, so what the corpus
  // actually contains decides the rule. H1 runs that census over all 3,045 records of
  // lib/data/fiqh-search.json.gz rather than over a chosen page: four distinct whitespace shapes,
  // 93% ordinary spaces, 7% paragraph breaks, and FOURTEEN bare line wraps in 342,678 runs. The
  // rule follows from those numbers -- a run holding two or more newlines is a break, everything
  // else is a space -- and H-M2 kills the mutant that would promote the fourteen.
  //
  // AND THE NEGATIVE IS THE WHOLE CORPUS, NOT A FIXTURE. H2 requires every newline-free record to
  // come out byte-identical to what `clean` produced; H3 requires that folding the new breaks back
  // out of a paragraphed record reproduces `clean`'s output exactly, so the ONLY thing that moved
  // is the breaks.

  const corpusPath = path.join(REPO, 'lib', 'data', 'fiqh-search.json.gz');
  const corpus = JSON.parse(require('zlib').gunzipSync(fs.readFileSync(corpusPath)).toString('utf8'));
  // The OLD rule, retyped here on purpose: it is the reference H2 and H3 measure against, and it
  // no longer exists in the tree for them to import. `cleanPassage` -- the thing under test -- is
  // taken from the module and never retyped.
  const foldAll = (v, cap) => String(v == null ? '' : v).replace(/\s+/gu, ' ').trim().slice(0, cap);
  const cleanPassage = tools.__toolsTest.cleanPassage;

  const wsShapes = new Map();
  let wsRuns = 0;
  for (const record of corpus) {
    for (const run of String(record.snippet || '').match(/\s+/gu) || []) {
      wsShapes.set(run, (wsShapes.get(run) || 0) + 1);
      wsRuns += 1;
    }
  }
  const breakRuns = [...wsShapes.entries()]
    .filter(([run]) => (run.match(/\n/gu) || []).length >= 2)
    .reduce((sum, [, n]) => sum + n, 0);
  const wrapRuns = [...wsShapes.entries()]
    .filter(([run]) => (run.match(/\n/gu) || []).length === 1)
    .reduce((sum, [, n]) => sum + n, 0);
  const paragraphed = corpus.filter((r) => /\n\s*\n/u.test(String(r.snippet || ''))).length;
  ok('H1  the census: the corpus really is written in paragraphs, in the majority of its records',
    corpus.length > 3000 && paragraphed > corpus.length / 2 && breakRuns > 20000 && wrapRuns < 100,
    JSON.stringify({ records: corpus.length, paragraphed, wsRuns, breakRuns, wrapRuns,
      shapes: wsShapes.size }));

  let plain = 0;
  let plainIdentical = 0;
  let folded = 0;
  let foldedBack = 0;
  for (const record of corpus) {
    const rawText = String(record.snippet || '');
    if (!/\n/u.test(rawText)) {
      plain += 1;
      if (cleanPassage(rawText, 1200) === foldAll(rawText, 1200)) plainIdentical += 1;
      continue;
    }
    folded += 1;
    const now = cleanPassage(rawText, Infinity);
    if (now.split('\n\n').join(' ').replace(/\s+/gu, ' ').trim() === foldAll(rawText, Infinity)) {
      foldedBack += 1;
    }
  }
  ok('H2  NEGATIVE: every newline-free record is byte-identical to what the old rule produced',
    plain > 500 && plainIdentical === plain, plainIdentical + '/' + plain);
  ok('H3  ...and in a paragraphed record the ONLY change is the breaks: fold them back and the old output returns',
    folded > 1000 && foldedBack === folded, foldedBack + '/' + folded);

  // The reader-visible half, end to end over the real service wire: a two-paragraph atom, through
  // the runner, the merge, the tag, base64, and back out.
  const H_PARA = 'الفصلُ الأوّلُ في أقسامِ المياه.\n\nوالقسمُ الثاني الماءُ الطاهرُ غيرُ المطهّر.';
  const hRows = await (async () => {
    const local = ctx({ libFlagValue: 'on', libToken: FIXTURE_TOKEN,
      fetchImpl: libServingMany([bookHit({ atom_id: 'h-1', text: H_PARA })]) });
    await quiet(() => tools.runTool('search_library', { query: 'الماء' }, local));
    return local.table.rows;
  })();
  const hTag = oneTag(loop.pickBookCards(hRows, 3, ask.buildBookTag));
  const hMatn = matnOf(hTag);
  const hB64 = (/matn="([^"]*)"/.exec(hTag) || [, ''])[1];
  ok('H4  the break survives the row, the merge, the tag and base64 -- letter for letter',
    hRows.length === 1 && hMatn === H_PARA && hMatn.indexOf('\n\n') !== -1,
    JSON.stringify({ rowNewlines: (hRows[0] ? hRows[0].text.match(/\n/gu) || [] : []).length,
      matnNewlines: (hMatn.match(/\n/gu) || []).length }));
  ok('H5  ...and the tag grammar is intact: the attribute itself holds no whitespace at all',
    hB64.length > 0 && !/\s/u.test(hB64), 'base64 attribute carries whitespace');
  ok('H6  ...while the title and the author still fold to one space, as a card attribute must',
    hRows.length === 1 && !/\n/u.test(hRows[0].title) && !/\n/u.test(hRows[0].publisher),
    'a newline reached a card attribute');

  // The prose half. The previous batch warned that lib/free-brain/loop.js:1035 collapses \n{3,},
  // so a break that reached the model's own writing had to be shown to survive THAT too.
  const hProse = 'الحكمُ في هذه المسألةِ ما يلي.\n\nوالقسمُ الثاني الماءُ الطاهرُ غيرُ المطهّر.';
  ok('H7  a paragraph break in the delivered prose survives deliverableText, byte for byte',
    loop.deliverableText(hProse) === hProse, 'the break was rewritten on the prose path');
  ok('H8  ...and the \\n{3,} rule that closes a bigger gap leaves the break itself alone',
    loop.deliverableText('أ.\n\n\n\nب.') === 'أ.\n\nب.',
    JSON.stringify(loop.deliverableText('أ.\n\n\n\nب.')));

  // -- the mutants -----------------------------------------------------------
  const hM1 = await mutantModule(temp, 'lib/free-brain/tools.js', 'passage-folds-all',
    (src) => src.replace(
      "  .replace(/\\s+/gu, (run) => ((run.match(/\\n/gu) || []).length >= 2 ? '\\n\\n' : ' '))",
      "  .replace(/\\s+/gu, ' ')  // mutant-passage-folds-all"),
    'mutant-passage-folds-all').then((mod) => ({ mod }), (error) => ({ error }));
  const hM1Row = hM1.error ? null : await (async () => {
    const local = { table: hM1.mod.createEvidenceTable(), spend: [], degraded: [],
      libFlagValue: 'on', libToken: FIXTURE_TOKEN,
      fetchImpl: libServingMany([bookHit({ atom_id: 'h-m1', text: H_PARA })]) };
    await quiet(() => hM1.mod.runTool('search_library', { query: 'الماء' }, local));
    return local.table.rows[0] || null;
  })();
  ok('H-M1 MUTANT KILLED: fold every run again and the page reaches the reader as one block',
    !hM1.error && !!hM1Row && hM1Row.text.indexOf('\n') === -1 && hMatn.indexOf('\n\n') !== -1,
    hM1.error ? hM1.error.message : 'mutant row newlines='
      + (hM1Row ? (hM1Row.text.match(/\n/gu) || []).length : 'no row'));

  const hM2 = await mutantModule(temp, 'lib/free-brain/tools.js', 'passage-wrap-is-a-break',
    (src) => src.replace('(run.match(/\\n/gu) || []).length >= 2',
      '(run.match(/\\n/gu) || []).length >= 1  /* mutant-wrap-is-a-break */'),
    'mutant-wrap-is-a-break').then((mod) => ({ mod }), (error) => ({ error }));
  const WRAP = 'سطرٌ أوّلُ من فقرةٍ واحدة\nوتتمّتُه في السطرِ الذي يليه.';
  ok('H-M2 MUTANT KILLED: promote the fourteen bare line wraps and a justified column becomes a poem',
    !hM2.error && hM2.mod.__toolsTest.cleanPassage(WRAP, 1200).indexOf('\n\n') !== -1
      && cleanPassage(WRAP, 1200).indexOf('\n') === -1,
    hM2.error ? hM2.error.message : 'the wrap rule did not flip');

  // ==========================================================================
  section('I. FOLLOWUP 49 ITEM 9: AN ATOM INSIDE A QUOTATION IS NO LICENCE OF THE BOOK\'S AUTHOR (the owner\'s decision 1)');
  // ==========================================================================
  // The library cuts a fatwa collection into atoms of about twelve hundred characters; an atom in the MIDDLE of «ما نصه … انتهى المقصود» holds another man's words. The app sees one atom at a
  // time, so tools/inner-quote-atoms.mjs reads the neighbours in the index (read only) and writes lib/data/inner-quote-atoms.js; the row carries the flag and the reviewer withholds the licence.
  {
    const INNER = await import(pathToFileURL(path.join(REPO, 'lib/data/inner-quote-atoms.js')).href);
    const SCAN = await import(pathToFileURL(path.join(REPO, 'tools/inner-quote-atoms.mjs')).href);
    const ID_RE = /^FC-\d{6}:\d{4}:\d{3}$/;
    ok('I1  the data file is a set of atom ids, each of the shape of the index, as many as the books it names add up to, and it names the four collections the tool names',
      INNER.INNER_QUOTE_ATOMS instanceof Set && INNER.INNER_QUOTE_ATOMS.size > 0 && [...INNER.INNER_QUOTE_ATOMS].every((id) => ID_RE.test(id))
        && INNER.INNER_QUOTE_ATOMS.size === INNER.INNER_QUOTE_BOOKS.reduce((n, b) => n + b.inner, 0)
        && JSON.stringify(INNER.INNER_QUOTE_BOOKS.map((b) => b.title)) === JSON.stringify(SCAN.INNER_QUOTE_BOOK_TITLES) && INNER.INNER_QUOTE_INDEX_VERSION.length > 0,
      'size=' + INNER.INNER_QUOTE_ATOMS.size);
    ok('I2  the measured case: in the section of the owner\'s example, :045 and :046 are inside the quotation (044 opens it, 047 closes it), and :042 and :044 are not',
      INNER.INNER_QUOTE_ATOMS.has('FC-004528:4349:045') && INNER.INNER_QUOTE_ATOMS.has('FC-004528:4349:046')
        && !INNER.INNER_QUOTE_ATOMS.has('FC-004528:4349:042') && !INNER.INNER_QUOTE_ATOMS.has('FC-004528:4349:044') && !INNER.INNER_QUOTE_ATOMS.has('FC-004528:4349:047'));
    ok('I3  the collections of Ibn Uthaymeen and the Permanent Committee hold no inner atom (as measured: no range, and three ranges with no atom between)',
      INNER.INNER_QUOTE_BOOKS.filter((b) => b.title !== SCAN.INNER_QUOTE_BOOK_TITLES[0]).every((b) => b.inner === 0));
    // the scan itself, on synthetic atoms (the index is not needed to read the rule)
    const A = (id, text) => ({ id, text });
    const S = (ids, texts) => SCAN.findInnerQuoteAtoms(ids.map((id, i) => A(id, texts[i])));
    const OPEN = 'وقال في كتابه ما نصه: ';
    const found = S(['B:0001:001', 'B:0001:002', 'B:0001:003', 'B:0001:004', 'B:0001:005'], ['كلام المؤلف. ' + OPEN + 'بدأ النقل', 'وسط النقل أ', 'وسط النقل ب', 'ثم انتهى المقصود من كلام فلان وهذا ردي', 'كلام آخر']);
    ok('I4  the scan: the atoms strictly between the opening atom and the closing atom are inner; the two ends are not', JSON.stringify(found.inner) === JSON.stringify(['B:0001:002', 'B:0001:003']) && found.ranges.length === 1, JSON.stringify(found));
    ok('I5  the scan: opened and closed in one atom, no atom between; a quotation that never closes; a closing mark with no opening; the section\'s end — none makes an inner atom',
      S(['B:0001:001', 'B:0001:002'], [OPEN + 'نقل اه كلامه', 'بعده']).inner.length === 0
        && S(['B:0001:001', 'B:0001:002', 'B:0001:003'], [OPEN + 'نقل', 'وسط', 'وسط']).inner.length === 0
        && S(['B:0001:001', 'B:0001:002', 'B:0001:003'], ['كلام', 'انتهى كلامه', 'بعده']).inner.length === 0
        && S(['B:0001:001', 'B:0001:002', 'B:0002:001', 'B:0002:002'], [OPEN + 'نقل', 'وسط', 'وسط', 'انتهى المقصود']).inner.length === 0);
    ok('I6  the scan reads the marks as the owner worded them and no wider: vocalised «مَا نَصُّهُ» opens, «اه كلامه» and «انتهى كلامه» close, a bare «اه» and a bare «انتهى» do not, «ما نصها» is not «ما نصه»',
      S(['B:0001:001', 'B:0001:002', 'B:0001:003'], ['مَا نَصُّهُ: نقل', 'وسط', 'اه كلامه']).inner.length === 1
        && S(['B:0001:001', 'B:0001:002', 'B:0001:003'], [OPEN + 'نقل', 'وسط', 'انتهى كلامه']).inner.length === 1
        && S(['B:0001:001', 'B:0001:002', 'B:0001:003'], [OPEN + 'نقل', 'وسط', 'اه والله أعلم']).inner.length === 0
        && S(['B:0001:001', 'B:0001:002', 'B:0001:003'], [OPEN + 'نقل', 'وسط', 'انتهى']).inner.length === 0
        && S(['B:0001:001', 'B:0001:002', 'B:0001:003'], ['وقال ما نصها: نقل', 'وسط', 'انتهى المقصود']).inner.length === 0);
    ok('I6b the scan: a closing mark closes the NEAREST opening before it — with two openings before one closing, only the atoms after the second are inner, and one atom may close a quotation and open the next',
      JSON.stringify(S(['B:0001:001', 'B:0001:002', 'B:0001:003', 'B:0001:004', 'B:0001:005'], [OPEN + 'أ', 'وسط', OPEN + 'ب', 'وسط', 'انتهى المقصود']).inner) === JSON.stringify(['B:0001:004'])
        && JSON.stringify(S(['B:0001:001', 'B:0001:002', 'B:0001:003', 'B:0001:004'], [OPEN + 'أ', 'وسط', 'انتهى كلامه ثم ' + OPEN + 'ب', 'انتهى المقصود']).inner) === JSON.stringify(['B:0001:002']));
    // the row: the real runner, with the library seam returning atoms by the ids of the index
    const mkHit = (atomId, extra) => Object.assign({}, HIT, { atom_id: atomId, author: 'ابن باز', book_title: 'مجموع فتاوى ابن باز', subject_id: 'FC-004528' }, extra || {});
    const hitsI = [mkHit('FC-004528:4349:046'), mkHit('FC-004528:4349:044'), mkHit('FC-004528:4349:042'), mkHit('FC-004534:0001:001', { author: 'ابن عثيمين', book_title: 'مجموع فتاوى ورسائل العثيمين', subject_id: 'FC-004534' })];
    const rowsI = await rowsFor(hitsI);
    const flags = Object.fromEntries(rowsI.map((r) => [String(r.recordId).replace(/^lib:/, ''), r.innerQuote]));
    ok('I7  the runner stamps the row: the inner atom carries the flag true; the opening atom, the earlier atom and another collection carry it false',
      flags['FC-004528:4349:046'] === true && flags['FC-004528:4349:044'] === false && flags['FC-004528:4349:042'] === false && flags['FC-004534:0001:001'] === false, JSON.stringify(flags));
    const ev = (row) => loop.reviewerEvidence(row);
    ok('I8  the reviewer\'s evidence carries it (and only for a library book)',
      ev(rowsI.find((r) => /4349:046$/.test(r.recordId))).innerQuote === true && ev(rowsI.find((r) => /4349:044$/.test(r.recordId))).innerQuote === false
        && loop.reviewerEvidence({ kind: 'fatwa', innerQuote: true, publisher: 'x' }).innerQuote === false);
    // the reviewer, end to end: the same sentence under the inner atom and under the opening atom (the text of the sentence is what the atom holds)
    const REVIEWER_MOD = await import(pathToFileURL(path.join(REPO, 'lib/output-reviewer.js')).href);
    const CLAIM = 'وقال ابن باز: ' + String(HIT.text).replace(/[.]$/, '') + '.';
    const reviewWith = (mod, row) => mod.reviewAnswer({ text: CLAIM, evidence: [Object.assign({}, loop.reviewerEvidence(row), { snippet: HIT.text })], domain: 'fiqh', mode: 'chat' });
    const rInner = rowsI.find((r) => /4349:046$/.test(r.recordId));
    const rOpen = rowsI.find((r) => /4349:044$/.test(r.recordId));
    const kept = (res) => /ابن باز/.test(res.text);
    ok('I9  the book\'s author is credited by his own atom (the opening atom) and not by an atom inside a quotation',
      kept(reviewWith(REVIEWER_MOD, rOpen)) && !kept(reviewWith(REVIEWER_MOD, rInner)), reviewWith(REVIEWER_MOD, rInner).text);
    const mI1 = await mutantModule(temp, 'lib/free-brain/tools.js', 'inner-flag-never-set',
      (src) => src.replace("innerQuote: INNER_QUOTE_ATOMS.has(String(record.id || '').replace(/^lib:/u, '')),", 'innerQuote: false, /* mutant-no-flag */'),
      'mutant-no-flag').then((mod) => ({ mod }), (error) => ({ error }));
    ok('I-M1 MUTANT KILLED: if the runner never stamps the flag, the inner atom is a plain row again and the owner\'s example loses its check',
      !mI1.error, mI1.error ? mI1.error.message : '');
    if (!mI1.error) {
      const local = ctx({ libFlagValue: 'on', libToken: FIXTURE_TOKEN, fetchImpl: libServingMany(hitsI) });
      await quiet(() => mI1.mod.runTool('search_library', { query: 'q' }, local));
      const row = local.table.rows.find((r) => /4349:046$/.test(r.recordId));
      ok('I-M1b MUTANT KILLED: ...and the inner atom\'s row then carries no flag, so check I7 fails', !!row && row.innerQuote === false);
    }
    const mI2 = await mutantModule(temp, 'lib/free-brain/loop.js', 'evidence-drops-flag',
      (src) => src.replace('innerQuote: row.kind === LIB_BOOK_KIND && row.innerQuote === true,', 'innerQuote: false, /* mutant-evidence-drops-flag */'),
      'mutant-evidence-drops-flag').then((mod) => ({ mod }), (error) => ({ error }));
    ok('I-M2 MUTANT KILLED: if the reviewer\'s evidence drops the flag, the licence is given to the inner atom again and check I9 fails',
      !mI2.error && mI2.mod.reviewerEvidence(rInner).innerQuote === false && loop.reviewerEvidence(rInner).innerQuote === true, mI2.error ? mI2.error.message : '');
  }

  // ORDER 52 item 11 — A HANDED-OVER ROW KEEPS ITS FULL TEXT, AND THE SUPPORT CHECK READS IT. MEASURED (order 51 §6, A5/A2): `adopt` (loop.js, the hand-over from BW2) dropped `fullText` and `writerText`, so a row went back to 1200 characters, and the
  // reviewer's evidence took `row.text` only, so a sentence the writer took from the tail of a page was counted unsupported.
  {
    const TAIL = 'ذيل الصفحة بعد الألف ومئتين';
    const bookRow = { kind: 'lib_book', recordId: 'lib:FC-1:1:1', text: 'مقدمة الصفحة', fullText: 'مقدمة الصفحة ' + TAIL, ref: 1 };
    ok('ORDER52-11 the reviewer\'s evidence for a BOOK row that carries fullText is the full text (the tail is in the snippet)', loop.reviewerEvidence(bookRow).snippet.includes(TAIL));
    ok('ORDER52-11 control: a book row without fullText keeps `text`; a row that is not a book keeps `text` even if it carries fullText',
      loop.reviewerEvidence({ ...bookRow, fullText: undefined }).snippet === 'مقدمة الصفحة' && loop.reviewerEvidence({ ...bookRow, kind: 'fatwa' }).snippet === 'مقدمة الصفحة');
    const loopSrc = fs.readFileSync(path.join(REPO, 'lib/free-brain/loop.js'), 'utf8').split(String.fromCharCode(13, 10)).join(String.fromCharCode(10));
    const dropLine = 'const { ref, retrievedAt, fullText, writerText, madhhab, ...own } = row || {};';
    ok('ORDER52-11 `adopt` no longer drops fullText or writerText (the destructuring names neither)', !loopSrc.includes(dropLine) && loopSrc.includes('const { ref, retrievedAt, madhhab, ...own } = row || {};'));
    const mS = await mutantModule(temp, 'lib/free-brain/loop.js', 'support-reads-cut', (src) => src.replace("snippet: (row.kind === LIB_BOOK_KIND && row.fullText) || row.text || '',", "snippet: row.text || '', /* mutant-support-reads-cut */"),
      'mutant-support-reads-cut').then((mod) => ({ mod }), (error) => ({ error }));
    ok('ORDER52-11 MUTANT KILLED: if the evidence reads `text` only the tail is not in the snippet again', !mS.error && !mS.mod.reviewerEvidence(bookRow).snippet.includes(TAIL), mS.error ? mS.error.message : '');
  }

  ok('H9  every row in section H came from the injected library seam, none from the network',
    poisoned.calls === 0, 'poisoned fetch invoked ' + poisoned.calls + ' time(s)');

  try { fs.rmSync(temp, { recursive: true, force: true }); } catch (error) { /* scratch only */ }

  console.log('\n=== lib-book-contract: ' + (checks - failures) + '/' + checks
    + ' checks, ' + failures + ' failure(s) ===');
  process.exitCode = failures ? 1 : 0;
}

main().catch((error) => {
  console.log('  FAIL  guard aborted: ' + ascii(error && error.stack ? error.stack : error));
  process.exitCode = 1;
});
