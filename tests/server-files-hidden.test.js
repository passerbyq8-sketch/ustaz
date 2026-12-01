import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// Item 42 (measure 2 row M9; KUNUZ-WORKER A2 row S1, 2026-12-01): the server and audit files that must not
// be public. Two layers, both pinned here. .vercelignore keeps build-time files out of the upload;
// middleware.ts answers 404 for what must be uploaded (functions import lib/**) but must never be served.
const read = (rel) => readFileSync(new URL('../' + rel, import.meta.url), 'utf8');

// .vercelignore is read with .gitignore rules, cut to the syntax the file uses: anchored and unanchored
// names, a trailing slash for a folder, * and ?. Any other syntax is refused, so a new rule cannot slip
// past this reader.
const RULES = read('.vercelignore').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
function toRule(line) {
  assert.doesNotMatch(line, /^!|\[|\\|\*\*/, 'unfamiliar .vercelignore syntax: ' + line);
  const dirOnly = line.endsWith('/');
  let body = dirOnly ? line.slice(0, -1) : line;
  const anchored = body.includes('/');
  if (body.startsWith('/')) body = body.slice(1);
  const glob = [...body].map((c) => (c === '*' ? '[^/]*' : c === '?' ? '[^/]' : c.replace(/[.+^${}()|]/, '\\$&'))).join('');
  return { line, dirOnly, re: new RegExp((anchored ? '^' : '(?:^|/)') + glob + '$') };
}
const IGNORE = RULES.map(toRule);
function excludedBy(file) {
  const parts = file.split('/');
  const dirs = parts.slice(0, -1).map((_, i) => parts.slice(0, i + 1).join('/'));
  return IGNORE.filter((r) => dirs.some((d) => r.re.test(d)) || (!r.dirOnly && r.re.test(file))).map((r) => r.line);
}
const excluded = (file) => excludedBy(file).length > 0;

// The middleware matcher is read as Vercel reads it (path-to-regexp, case-insensitive), cut to literal
// paths and unnamed groups whose inner groups are non-capturing (a backslash escapes the next character);
// any other syntax is refused.
function matcherRegex(source) {
  let out = '';
  for (let i = 0; i < source.length;) {
    if (source[i] === '(') {
      assert.notEqual(source[i + 1], '?', 'a matcher group cannot start with ?: ' + source);
      let depth = 1, j = i + 1, body = '';
      for (; j < source.length && depth; j++) {
        if (source[j] === '\\') { body += source[j] + source[j + 1]; j++; continue; }
        if (source[j] === '(') { depth++; assert.equal(source[j + 1], '?', 'capturing group inside a group: ' + source); }
        if (source[j] === ')') depth--;
        if (depth) body += source[j];
      }
      assert.equal(depth, 0, 'unbalanced matcher group: ' + source);
      out += '(' + body + ')';
      i = j;
      continue;
    }
    assert.doesNotMatch(source[i], /[:*+?{}\\]/, 'unfamiliar matcher syntax: ' + source);
    out += source[i].replace(/[.^$|[\]/]/, '\\$&');
    i++;
  }
  return new RegExp('^' + out + '$', 'i');
}

// middleware.ts carries no type syntax, so its own source is loaded as a module.
const MIDDLEWARE = await import('data:text/javascript;base64,' + Buffer.from(read('middleware.ts')).toString('base64'));

const BRANCH_18 = ['/.github/workflows/fatwa-drift-watch.yml', '/attribution-guard.cjs', '/brave-query-guard.cjs',
  '/chat-history-guard.cjs', '/classifier-guard.cjs', '/data/source-liveness.json', '/data/transfer-fixtures/manifest.json',
  '/fixtures/fatwa-authority-eighteen.json', '/fixtures/riba-family-two-records.json', '/gates.json',
  '/ledger-contract-guard.cjs', '/ledger-seam-guard.cjs', '/quest-bank-integrity-guard.cjs', '/recon-audit.cjs',
  '/runtime-gate.cjs', '/smart-retrieval-guard.cjs', '/source-registry-guard.cjs', '/theme-coverage-guard.cjs'];
const NEW_4 = ['/tests/', '/fixtures/', '/data/mushaf-hafs-map.json', '/data/prayer-ojeiri-kw-*.csv'];

test('item 42: the 18 + 4 lines are in .vercelignore and keep their files out of the upload', () => {
  for (const line of [...BRANCH_18, ...NEW_4]) assert.ok(RULES.includes(line), 'missing line ' + line);
  for (const line of BRANCH_18) assert.ok(excluded(line.slice(1)), line);
  // Files measured as served on 2026-12-01 that only the 4 new lines catch, and the reader's own sanity.
  for (const file of ['tests/iap-worker-security.test.cjs', 'tests/server-files-hidden.test.js',
    'tests/fixtures/x.json', 'fixtures/brain35-card-cases.json', 'fixtures/bw2-capture-turns.json',
    'data/mushaf-hafs-map.json', 'data/prayer-ojeiri-kw-2026-10.csv', 'data/prayer-ojeiri-kw-2026-11.csv',
    'tools/kunuz-bank.cjs', 'guards/kunuz-theme-guard.cjs', 'lib/data/adhkar.json']) assert.ok(excluded(file), file);
});

test('item 42: config/, lib/ and the runtime files stay in the upload', () => {
  assert.ok(!RULES.some((l) => /^\/?(lib|config)(\/(\*\*?)?)?$/.test(l)), 'a rule excludes lib/ or config/ whole');
  for (const file of ['config/app-version.json', 'config/enabled-languages.json', 'config/usage-sections.json',
    'data/madina-hafs-pages.json', 'lib/ratelimit.js', 'lib/case-excerpt.js', 'lib/lib-service.js',
    'lib/data/fiqh-search.json.gz', 'lib/data/fiqh-articles.bin', 'lib/iap/store.js', 'lib/auth/oidc.js',
    'middleware.ts', 'index.html', 'app.js', 'sw.js', 'quest-sw.js', 'quest.html', 'quest-board.html',
    'quest-test.html', 'quest-ghaws.html', 'quest-harb.html', 'hanna-laha/index.html', 'library.html',
    'api/tts.js', 'api/ask.js']) assert.deepEqual(excludedBy(file), [], file);
});

test('item 42: the middleware runs on the default runtime, answers 404 no-store, and leaves /lib/v1/ alone', () => {
  const { config } = MIDDLEWARE;
  assert.equal(Object.hasOwn(config, 'runtime'), false, 'no runtime key');
  for (const kept of ['/.gitattributes', '/middleware.ts']) assert.ok(config.matcher.includes(kept), kept);
  const caught = (p) => config.matcher.some((m) => matcherRegex(m).test(p));
  for (const p of ['/lib/ratelimit.js', '/lib/ai-consent.js', '/lib/iap/store.js', '/lib/auth/oidc.js',
    '/lib/data/fiqh-articles.bin', '/.gitattributes', '/middleware.ts']) assert.ok(caught(p), 'not caught: ' + p);
  // The /lib/v1/ exception never hands over a dot segment or an encoded separator that a server could resolve
  // back into a lib file.
  for (const p of ['/lib/v1/../ratelimit.js', '/lib/v1/%2e%2e/ratelimit.js', '/lib/v1/%2E%2E/ratelimit.js',
    '/lib/v1/..%2fratelimit.js', '/lib/v1/%2e%2e%2Fratelimit.js', '/lib/v1/x/..%5cratelimit.js', '/lib/v1/..\\ratelimit.js',
    '/lib/v1%2f..%2fratelimit.js', '/lib//ratelimit.js', '/lib/./ratelimit.js']) assert.ok(caught(p), 'not caught: ' + p);
  for (const p of ['/lib/v1/x', '/lib/v1/books/FC-003532/pages', '/lib/v1/books/FC-003532/locate',
    '/lib/v1/categories/12/books', '/lib/v1/books/FC-003532.json', '/', '/index.html', '/quest.html',
    '/library.html', '/config/app-version.json', '/api/tts', '/app.js', '/sw.js', '/quest-sw.js',
    '/hanna-laha/index.html', '/libx/ratelimit.js']) assert.ok(!caught(p), 'caught: ' + p);
  const res = MIDDLEWARE.default(new Request('https://ezik.app/lib/ratelimit.js'));
  assert.equal(res.status, 404);
  assert.equal(res.headers.get('cache-control'), 'no-store');
});
