import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Standalone: node lang/content/tools/check-K10.js [--partial] [am om en fa]
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const partial = process.argv.includes('--partial');
const requested = process.argv.slice(2).filter(x => x !== '--partial');
// Lang-voice 57-c (2026-12-02): the 19 languages whose display table is machine translated; their manifest keys are
// the English set (required for en), and each is checked for its own script and for digits 0-9 (owner decision 11).
const TABLES = ['bn', 'de', 'es', 'fr', 'ha', 'hi', 'id', 'ku', 'ms', 'ps', 'pt', 'ru', 'so', 'sw', 'ta', 'tr', 'ur', 'uz', 'zh'];
const R = (a, b) => new RegExp('[' + String.fromCodePoint(a) + '-' + String.fromCodePoint(b) + ']', 'u');
const ARABIC = R(0x600, 0x6ff), CYRILLIC = R(0x400, 0x4ff), OWN = { ku: ARABIC, ur: ARABIC, ps: ARABIC, ru: CYRILLIC, uz: CYRILLIC, hi: R(0x900, 0x97f), bn: R(0x980, 0x9ff), ta: R(0xb80, 0xbff), zh: R(0x3400, 0x9fff) };
const OTHER_DIGITS = new RegExp([[0x660, 0x669], [0x6f0, 0x6f9], [0x966, 0x96f], [0x9e6, 0x9ef], [0xbe6, 0xbef]].map(([a, b]) => R(a, b).source).join('|'), 'u');
const BRANDS = 'QR|iPhone|Android|WhatsApp|JavaScript';
const KEEP_LATIN = { zh: new RegExp('Ezik|Hanna|Laha|' + BRANDS, 'g'), ru: new RegExp('Ezik|' + BRANDS, 'g'), uz: new RegExp('Ezik|' + BRANDS, 'g') };
// The two Harb lead words every base row leaves empty on purpose (the verb follows the island name in quest-harb.html);
// a table of TABLES leaves them out, so the base row's empty value stands. Lang-rest 4 (2026-12-03): en, fa and am too; their
// lines filled them while their message tails also start with the verb, so the verb was said twice (om's tails start with the
// dash, so om keeps its lead words).
const HOLD_EMPTY = ['quest.ui.s_67c565c47359', 'quest.ui.s_4cff25193058'];
const LEAD_IN_TAIL = TABLES.concat(['en', 'fa', 'am']);
const SORANI_NOT = new RegExp('[' + String.fromCodePoint(0x643, 0x64a, 0x629) + ']', 'u');
function tableScript(lang, value) {
  if (OTHER_DIGITS.test(value)) return false;
  if (/^[A-D]$/.test(value)) return true;
  if (!OWN[lang]) return !ARABIC.test(value) && !CYRILLIC.test(value);
  const rest = (lang === 'ku' ? value : value.replace(KEEP_LATIN[lang] || new RegExp(BRANDS, 'g'), '')).replace(/\{[A-Za-z0-9_]+\}/g, '');
  if (/[a-z]/i.test(rest)) return false;
  if (!/\p{L}/u.test(rest)) return true;
  if (!OWN[lang].test(value)) return false;
  if (lang !== 'ku' && lang !== 'ur' && lang !== 'ps' && ARABIC.test(value)) return false;
  return !(lang === 'ku' && SORANI_NOT.test(value));
}
const langs = requested.length ? requested : ['am', 'om', 'en', 'fa'].concat(TABLES.filter(l => fs.existsSync(path.join(root, l, 'quest-ui.json'))));
let errors = 0;
function fail(message) { console.error(message); errors++; }
function read(file) {
  const bytes = fs.readFileSync(file);
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) fail(`${file}: BOM`);
  const text = bytes.toString('utf8');
  if (text.includes('\r')) fail(`${file}: CR line endings`);
  if (text.includes('\ufffd')) fail(`${file}: invalid UTF-8`);
  const result = JSON.parse(text);
  if (text !== JSON.stringify(result, null, 2) + '\n') fail(`${file}: expected two-space JSON and final LF`);
  return result;
}
const manifest = read(path.join(root, 'quest-ui-keys-ar.json'));
for (const [key, item] of Object.entries(manifest.keys)) {
  if (!/^quest\.[a-z0-9_.]+$/.test(key) || !item.ar || !item.where.length) fail(`Invalid manifest: ${key}`);
}
for (const lang of langs) {
  if (!['am', 'om', 'en', 'fa'].includes(lang) && !TABLES.includes(lang)) { fail(`Unsupported language: ${lang}`); continue; }
  const file = path.join(root, lang, 'quest-ui.json');
  if (!fs.existsSync(file)) { fail(`${lang}: file missing`); continue; }
  const data = read(file);
  if (data.schema !== 'ezik-tr4/1' || data.lang !== lang || data.tag !== 'machine') fail(`${lang}: metadata`);
  const expected = Object.keys(manifest.keys).filter(k => manifest.keys[k].required.includes(TABLES.includes(lang) ? 'en' : lang) && !(LEAD_IN_TAIL.includes(lang) && HOLD_EMPTY.includes(k)));
  const actual = Object.keys(data.keys);
  if (!partial && actual.length !== expected.length) fail(`${lang}: ${actual.length}/${expected.length} keys`);
  for (const key of actual) {
    if (!expected.includes(key)) { fail(`${lang}: extra key ${key}`); continue; }
    const value = data.keys[key];
    if (typeof value !== 'string' || !value.trim()) { fail(`${lang}: empty ${key}`); continue; }
    if (lang === 'am' && (!/[\u1200-\u137f]/u.test(value) || /[a-z\u0621-\u064a]/iu.test(value))) fail(`${lang}: script ${key}`);
    if (['om', 'en'].includes(lang) && (!/[a-z]/iu.test(value) || /[\u0621-\u064a\u1200-\u137f]/u.test(value))) fail(`${lang}: script ${key}`);
    if (lang === 'fa' && (!/[\u0600-\u06ff]/u.test(value) || /[يك]/u.test(value))) fail(`${lang}: script ${key}`);
    if (TABLES.includes(lang) && !tableScript(lang, value)) fail(`${lang}: script ${key}`);
    const tokens = s => (s.match(/\{[A-Za-z0-9_]+\}/g) || []).sort().join('|');
    if (tokens(value) !== tokens(manifest.keys[key].ar)) fail(`${lang}: placeholders ${key}`);
  }
  if (!partial) for (const key of expected) if (!Object.hasOwn(data.keys, key)) fail(`${lang}: missing ${key}`);
  console.log(`${lang}: ${actual.length}/${expected.length} machine keys; ${partial ? 'PARTIAL batch' : 'complete'}`);
}
if (errors) { console.error(`FAIL: ${errors} errors`); process.exitCode = 1; }
else console.log(`PASS: encoding, key membership, nonempty values, scripts, placeholders${partial ? ' (partial mode; completion not asserted)' : ''}`);
