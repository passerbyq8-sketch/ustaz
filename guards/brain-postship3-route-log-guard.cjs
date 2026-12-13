'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

let failures = 0;
let checks = 0;
function ok(name, cond) {
  checks += 1;
  if (cond) { console.log('  PASS  ' + name); return true; }
  failures += 1;
  console.log('  FAIL  ' + name);
  return false;
}
(async () => {
  const { routeLogFields } = await import('file://' + path.join(ROOT, 'lib/route-log.js').replace(/\\/g, '/'));
  const rows = [
  [{ lexicalRuntime: 'STORED_FIQH', runtime: 'GENERAL', sorter: 'worldly' }, ['sorter:worldly', 'lex:STORED_FIQH', 'sorter_worldly']],
  [{ lexicalRuntime: 'HADITH', runtime: 'GENERAL', sorter: 'worldly' }, ['sorter:worldly', 'lex:HADITH', 'sorter_worldly']],
  [{ lexicalRuntime: 'STORED_FIQH', runtime: 'STORED_FIQH', sorter: 'religious' }, ['sorter:religious']],
  [{ lexicalRuntime: 'GENERAL', runtime: 'STORED_FIQH', sorter: 'religious' }, ['sorter:religious', 'lex:GENERAL']],
  [{ lexicalRuntime: 'GENERAL', runtime: 'STORED_FIQH', sorter: 'timeout' }, ['sorter:timeout', 'lex:GENERAL']],
  [{ lexicalRuntime: 'GENERAL', runtime: 'GENERAL', sorter: 'worldly' }, ['sorter:worldly']],
  [{ lexicalRuntime: 'STORED_FIQH', runtime: 'STORED_FIQH', sorter: 'ruling_cue' }, []],
  [{ lexicalRuntime: 'GENERAL', runtime: 'GENERAL', sorter: 'removed_identity' }, ['removed_identity']],
];
for (const [input, expected] of rows) ok('route log fields ' + JSON.stringify(input), JSON.stringify(routeLogFields(input)) === JSON.stringify(expected));
const ask = fs.readFileSync(path.join(ROOT, 'api/ask.js'), 'utf8');
ok('ask route logs the captured lexical runtime and final route tags', ask.includes('routeLogFields({') && ask.includes('lexicalRuntime: lexicalRuntimeOfRequest, runtime: finalRuntime, sorter: final.sorter || null') && ask.includes('flags: routeTags'));
const roster = JSON.parse(fs.readFileSync(path.join(ROOT, 'gates.json'), 'utf8'));
ok('route log guard is registered once', roster.filter((x) => x.name === 'postship3routelog' && x.script === 'guards/brain-postship3-route-log-guard.cjs').length === 1);
// Order 4 integration: exact count reconciled with the appended gate roster.
// BRAIN36 FIX (2026-11-05): 270 -> 271, securityadmission.
// BRAIN35 FIX (2026-11-06): 271 -> 278, the seven gates of the item-35 fix batch.
// BRAIN35 SHIP 2026-11-10 (merge of production 24992d44 into item 35): 278 (ours) and 282 (production) -> 289, both sides' gates kept.
// BRAIN-A (2026-11-11): 289 -> 290, requestplan (the reading).
// BRAIN-A2 (2026-11-11): 290 -> 291, providerfailure (order A2 item 8: a provider failure is told honestly).
// KUNUZ-WORKER build A (2026-12-01, row E1 / 45-4): 291 -> 292, kunuztheme (the Kunuz theme guard joins the roster).
// ORDER BRAIN-D B1 (2026-12-04, side/braind1-20261204): 292 -> 293, braindb1 (guards/braind-b1-guard.cjs), one block per rule of the first repair batch of the answer path.
// ORDER BRAIN-D B2 (2026-12-04, side/braind2-20261204): 293 -> 294, braindb2 (guards/braind-b2-guard.cjs), one block per rule of the second repair batch of the answer path.
// ORDER BRAIN-D B2R2 (2026-12-04, side/braind2-20261204): 294 -> 295, braindb2r2 (guards/braind-b2r2-guard.cjs), one block per rule of round 2 of the second repair batch of the answer path.
// The B2R2 names and ordering match the historical roster pinned in stored-deen-sub-suite.cjs.
const historicalNames = roster.slice(0, 295).map((gate) => gate.name);
const historicalHash = require('node:crypto').createHash('sha256').update(JSON.stringify(historicalNames)).digest('hex');
const additionalGates = [
  ['briefsourcelimit', 'guards/brief-source-limit-guard.cjs'],
  ['fatwasentenceexcerpt', 'guards/fatwa-sentence-excerpt-guard.cjs'],
  ['narrationend', 'guards/narration-end-guard.cjs'],
  ['sixbookcollector', 'guards/six-book-collector-guard.cjs'],
  ['researcher', 'guards/researcher-guard.cjs'],
  ['citationsection', 'guards/citation-section-guard.cjs'],
  ['narrationcontext', 'guards/narration-context-guard.cjs'],
  ['worldsbar', 'guards/worlds-bar-guard.cjs'],
  ['worldscensus', 'guards/worlds-census-guard.cjs'],
  ['zad', 'guards/zad-guard.cjs'],
];
const additions = roster.slice(295).map((gate) => [gate.name, gate.script]);
ok('the 295 B2R2 gates and subsequent registrations form the complete inventory',
  roster.length === 295 + additionalGates.length
  && historicalHash === '402c15883b0b3a9e6cc7aa27521cf2ab48c8a0bf83d81a0f0880fb7a768e5ef1'
  && JSON.stringify(additions) === JSON.stringify(additionalGates));
const attrs = fs.readFileSync(path.join(ROOT, '.gitattributes'), 'utf8');
ok('route helper and guard are pinned to LF', /lib\/route-log\.js text eol=lf/.test(attrs) && /guards\/brain-postship3-route-log-guard\.cjs text eol=lf/.test(attrs));
console.log(String.fromCharCode(10) + (checks - failures) + '/' + checks + ' checks passed');
process.exit(failures ? 1 : 0);
})().catch((e) => { console.log('FAIL  guard crashed: ' + (e && e.stack || e)); process.exit(1); });
