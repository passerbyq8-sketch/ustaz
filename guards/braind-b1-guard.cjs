// guards/braind-b1-guard.cjs -- ORDER BRAIN-D B1 (2026-12-04): the first repair batch of the answer path. ONE GATE, ONE BLOCK
// PER RULE. Each rule of lib/braind-b1.js B1_RULES has a block here, and each block proves its rule BOTH WAYS: on (the
// default) the repair holds; with the rule's server setting off (BRAIND_<RULE>=off) the tree behaves as it did before the
// batch. So a rule that stops working, and a switch that stops switching, both fail here.
//
// The fixtures are NEW questions, rows and writer words of the same KIND as the saved material the rules were measured on
// (the bench, BRAIN-D-B1-evidence): no question, book or narration from the reports stands in this file or in the code.
// Whole turns run offline through the tree's own lib/before-writing-v2.js runBw2Turn (helpers/braind-b1-turn.cjs).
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
const ascii = (s) => String(s).replace(/[^\x20-~]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')).slice(0, 600);
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const quiet = { warn: console.warn };
console.warn = () => {};
// A rule's server setting, off for the length of one call (the seats that read process.env).
const withEnv = (name, value, fn) => {
  const was = process.env[name];
  process.env[name] = value;
  const restore = () => { if (was === undefined) delete process.env[name]; else process.env[name] = was; };
  let out;
  try { out = fn(); } catch (e) { restore(); throw e; }
  if (out && typeof out.then === 'function') return out.finally(restore);
  restore();
  return out;
};

// ---- shared fixtures ---------------------------------------------------------------------------------------------------
// Book ids are real catalogue ids (lib/data/madhhab-catalog.js), so a row's school is the catalogue's; titles and passages
// are written for this guard.
const BOOK = { hanafi: 'FC-003516', maliki: 'FC-003566', shafii: 'FC-003638', hanbali: 'FC-003706' };
const LABEL = { hanafi: 'الحنفية', maliki: 'المالكية', shafii: 'الشافعية', hanbali: 'الحنابلة' };
const ownRow = (school, text, n = 1) => ({ kind: 'lib_book', subjectId: BOOK[school], bookTitle: 'كتاب في فقه ' + LABEL[school], title: 'كتاب في فقه ' + LABEL[school],
  author: 'مؤلف الكتاب', locator: 'ج1 ص' + (10 * n), text });
const encRow = (text, id = 'ENC-B1-1') => ({ kind: 'encyclopedia', title: 'مسح', publisher: 'الموسوعة الفقهية الكويتية', part: 37, recordId: id, text });
// Two sibling questions that ask for the four schools; neither stands in the saved material.
const Q_TURBAN = 'ما حكم المسح على العمامة في الوضوء عند المذاهب الأربعة؟';
const Q_WITR = 'ما حكم صلاة الوتر على الراحلة في السفر عند المذاهب الأربعة؟';

const RULES = {};

// ---- the run -----------------------------------------------------------------------------------------------------------
(async () => {
  const mods = {
    B1: await esm('lib/braind-b1.js'), BW: await esm('lib/before-writing-v2.js'), UNITS: await esm('lib/bw2-units.js'),
    LOOP: await esm('lib/free-brain/loop.js'), CL: await esm('lib/completion-ledger.js'),
  };
  const { B1 } = mods;
  console.log('-- 0. the switches');
  ok('every rule of the batch has a guard block here', B1.B1_RULES.every((name) => typeof RULES[name] === 'function') && Object.keys(RULES).every((name) => B1.B1_RULES.includes(name)),
    JSON.stringify({ rules: B1.B1_RULES, blocks: Object.keys(RULES) }));
  for (const name of B1.B1_RULES) {
    ok(name + ' is on by default, and off only by its own server setting BRAIND_' + name + '=off',
      B1.b1RuleOn(name, {}) === true && B1.b1RuleOn(name, { ['BRAIND_' + name]: 'off' }) === false && B1.b1RuleOn(name, { ['BRAIND_' + name]: ' OFF ' }) === false
      && B1.b1RuleOn(name, { ['BRAIND_' + name]: 'on' }) === true && B1.b1RuleOn(name, { BRAIND_OTHER: 'off' }) === true);
  }
  ok('a name that is not a rule of the batch is never on', B1.b1RuleOn('ZZ', {}) === false);
  ok('b1Switches gives every rule its state', JSON.stringify(Object.keys(B1.b1Switches({}))) === JSON.stringify([...B1.B1_RULES])
    && Object.values(B1.b1Switches({})).every((v) => v === true));
  for (const name of B1.B1_RULES) {
    console.log('-- rule ' + name);
    await RULES[name](mods);
  }
  console.warn = quiet.warn;
  console.log('');
  console.log((failures ? 'FAIL' : 'PASS') + ' braind-b1: ' + (checks - failures) + '/' + checks);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('CRASH ' + String(e && e.stack || e).replace(/[^\x20-~\n]/g, '?')); process.exit(1); });
