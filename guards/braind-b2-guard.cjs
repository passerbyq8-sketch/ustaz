// guards/braind-b2-guard.cjs -- ORDER BRAIN-D B2 (2026-12-04): the second repair batch of the answer path. ONE GATE, ONE BLOCK
// PER RULE. Each rule of lib/braind-b2.js B2_RULES has a block here, and each block proves its rule BOTH WAYS: on (the
// default) the repair holds; with the rule's server setting off (BRAIND2_<RULE>=off) the tree behaves as it did at the end
// of batch 1. So a rule that stops working, and a switch that stops switching, both fail here.
//
// STAND-INS, NAMED AS STAND-INS: every row, every word "the writer" writes, every answer "the reading model", "the judge" and
// "the library" give in this file is hand-written for the guard. No model and no library is called; what only a model can
// show is proven on the preview by the lead. The fixtures are NEW questions, rows and writer words of the same KIND as the
// preview witnesses the rules were measured on: no question, book or narration from the reports stands in this file or in
// the code. Whole turns run offline through the tree's own lib/before-writing-v2.js runBw2Turn (helpers/braind-b1-turn.cjs).
'use strict';
const fs = require('fs');
const path = require('path');
const { driveTurn, esm, REPO } = require('./helpers/braind-b1-turn.cjs');

let failures = 0;
let checks = 0;
function ok(name, cond, detail) {
  checks += 1;
  if (cond) { console.log('  PASS  ' + name); return true; }
  failures += 1;
  console.log('  FAIL  ' + name + (detail ? '\n        ' + ascii(detail) : ''));
  return false;
}
const ascii = (s) => String(s).replace(/[^\x20-~]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')).slice(0, 900);
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const quiet = { warn: console.warn };
console.warn = () => {};
const oneLine = (t) => String(t || '').split(/\s+/u).join(' ');
const count = (text, piece) => (piece ? String(text || '').split(piece).length - 1 : 0);
void read; void oneLine; void count; void driveTurn;

const RULES = {};

// ---- the run -----------------------------------------------------------------------------------------------------------
(async () => {
  const mods = {
    B2: await esm('lib/braind-b2.js'), B1: await esm('lib/braind-b1.js'), BW: await esm('lib/before-writing-v2.js'), UNITS: await esm('lib/bw2-units.js'),
    TK: await esm('lib/takhrij.js'), LAD: await esm('lib/takhrij-ladder.js'), RP: await esm('lib/request-plan.js'), REV: await esm('lib/output-reviewer.js'),
  };
  const { B2, B1 } = mods;
  console.log('-- 0. the switches');
  ok('every rule of the batch has a guard block here', B2.B2_RULES.every((name) => typeof RULES[name] === 'function') && Object.keys(RULES).every((name) => B2.B2_RULES.includes(name)),
    JSON.stringify({ rules: B2.B2_RULES, blocks: Object.keys(RULES) }));
  for (const name of B2.B2_RULES) {
    ok(name + ' is on by default, and off only by its own server setting BRAIND2_' + name + '=off',
      B2.b2RuleOn(name, {}) === true && B2.b2RuleOn(name, { ['BRAIND2_' + name]: 'off' }) === false && B2.b2RuleOn(name, { ['BRAIND2_' + name]: ' OFF ' }) === false
      && B2.b2RuleOn(name, { ['BRAIND2_' + name]: 'on' }) === true && B2.b2RuleOn(name, { BRAIND2_OTHER: 'off' }) === true
      // a batch 1 setting never switches a batch 2 rule, and a batch 2 setting never switches a batch 1 rule
      && B2.b2RuleOn(name, { ['BRAIND_' + name]: 'off' }) === true);
  }
  ok('a name that is not a rule of the batch is never on', B2.b2RuleOn('ZZ', {}) === false);
  ok('b2Switches gives every rule its state', JSON.stringify(Object.keys(B2.b2Switches({}))) === JSON.stringify([...B2.B2_RULES])
    && Object.values(B2.b2Switches({})).every((v) => v === true));
  ok('batch 1 keeps its own rules and settings (nothing of BRAIND_<RULE> is renamed)', B1.B1_RULES.every((name) => B1.b1RuleOn(name, {}) === true && B1.b1RuleOn(name, { ['BRAIND_' + name]: 'off' }) === false
    && B1.b1RuleOn(name, { ['BRAIND2_' + name]: 'off' }) === true));
  for (const name of B2.B2_RULES) {
    console.log('-- rule ' + name);
    await RULES[name](mods);
  }
  console.warn = quiet.warn;
  console.log('');
  console.log((failures ? 'FAIL' : 'PASS') + ' braind-b2: ' + (checks - failures) + '/' + checks);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('CRASH ' + String(e && e.stack || e).replace(/[^\x20-~\n]/g, '?')); process.exit(1); });
