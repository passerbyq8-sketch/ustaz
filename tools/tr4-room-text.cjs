'use strict';
// Item 57-a (lang-voice, 2026-12-02): THE ROOM TEXT OF A TRANSLATED READER, PACKS INCLUDED.
// room-text.json maps the Arabic a room shows (the worker sends every room text in Arabic) to this reader's language;
// lang/content/tr4-loader.js (roomOverlay) swaps each text node whose Arabic has a key. Until now the file held the core
// bank only (tools/tr4-build-content.cjs), so a pack question stayed Arabic in a room even where solo play shows it
// translated. This tool writes the file again from what the repository holds:
//   1. the core keys: the set tools/tr4-build-content.cjs writes (rebuilt from <lang>/core.json and the bank), each
//      with the value and in the order the file already holds, so the core part is never changed here;
//   2. then every live pack question that solo play shows translated (the rule of TR4.overlayPack: the translation's
//      lang, slug and stamp match; not tagged arabic-only; not a missing-letter or scramble question; every choice
//      present, non-empty and different), keyed by the Arabic the room shows (tools/kunuz-bank.cjs, the rows the room
//      sync sends). A row is added only when that Arabic is the pack's own (question and every choice): a pattern
//      question whose room choices are drawn descriptions is left out. A key the core already holds keeps the core
//      translation. Untranslated text stays Arabic.
// Usage: node tools/tr4-room-text.cjs [--check]    --check writes nothing and exits 1 when a file is not what it builds.
const fs = require('fs'), vm = require('vm'), path = require('path'), crypto = require('crypto');
const { loadKunuzBank } = require('./kunuz-bank.cjs');
const ROOT = path.join(__dirname, '..');
const LANGS = ['am', 'en', 'fa', 'om'];
const ARABIC_FORMATS = { 'missing-letter': 1, scramble: 1 };
function norm(s) {
  return String(s).normalize('NFC').replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u200b-\u200f\ufeff]/g, '').replace(/\s+/g, ' ').trim();
}
function hid(s) { return 'h:' + crypto.createHash('sha1').update(norm(s), 'utf8').digest('hex').slice(0, 12); }
function clean(name) { return String(name).replace(/[<>&"'`]/g, (c) => c === "'" ? '\u2019' : ''); }
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function soloRows(pack, tr, lang) {
  // TR4.overlayPack, lang/content/tr4-loader.js: which questions of this pack a reader of lang plays translated.
  const out = new Map();
  if (!tr || tr.lang !== lang || tr.slug !== pack.slug || tr.stamp !== pack.stamp || !Array.isArray(tr.qs)) return out;
  const byId = Object.create(null); tr.qs.forEach((q) => { if (q && q.id) byId[q.id] = q; });
  for (const q of pack.qs) {
    const t = byId[q.id];
    if (!t || t.tag === 'arabic-only' || ARABIC_FORMATS[q.fmt] || !Array.isArray(t.choices) || t.choices.length !== q.choices.length || typeof t.q !== 'string' || !t.q) continue;
    if (!t.choices.every((v) => typeof v === 'string' && v.trim()) || new Set(t.choices).size !== t.choices.length) continue;
    out.set(q.id, t);
  }
  return out;
}

async function build() {
  const box = {}; vm.createContext(box);
  vm.runInContext(read('quest-data/kunuz-bank-3147.js').replace('var DATA', 'this.DATA'), box);
  const sha8 = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'quest-data/kunuz-bank-3147.js'))).digest('hex').slice(0, 8);
  const rows = new Map(box.DATA.qs.map((q) => [q[8], q]));
  const packs = {}; const pbox = { KZV: { register: (p) => { packs[p.slug] = p; } } }; vm.createContext(pbox);
  for (const f of fs.readdirSync(path.join(ROOT, 'quest-data')).filter((x) => /^kunuz-pack-.*\.js$/.test(x)).sort()) vm.runInContext(read('quest-data/' + f), pbox);
  const room = await loadKunuzBank(ROOT);
  const out = {}, report = {};
  for (const lang of LANGS) {
    const core = JSON.parse(read('lang/content/' + lang + '/core.json'));
    if (core.source_sha8 !== sha8) throw new Error(lang + '/core.json is for another bank');
    // The core keys: the set tools/tr4-build-content.cjs writes, rebuilt from core.json and the bank. Their values and order
    // are taken from the file as it stands (a few were corrected after the build, and an Arabic text that appears twice
    // keeps the translation the build chose), so the core part of the file never changes here; only the pack keys are
    // computed again on each run.
    const rebuilt = {};
    for (const [id, t] of Object.entries(core.items)) {
      const q = rows.get(id); if (!q) throw new Error(lang + ' core item ' + id + ' is not in the bank');
      rebuilt[hid(q[3])] = t[0];
      q[4].forEach((c, i) => { rebuilt[hid(String(c))] = t[1][i]; });
      // core.json holds the explanation escaped for innerHTML; the room swaps a text node, so the key holds it plain.
      if (t[2] && q[6]) rebuilt[hid(q[6])] = String(t[2]).replace(/&lt;/g, '<').replace(/&amp;/g, '&');
    }
    box.DATA.cats.forEach((c) => { if (core.cats[c[0]]) rebuilt[hid(c[1])] = core.cats[c[0]]; });
    const file = path.join(ROOT, 'lang/content', lang, 'room-text.json');
    const prev = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')).keys || {} : {};
    const keys = {};
    for (const k of Object.keys(prev)) if (Object.prototype.hasOwnProperty.call(rebuilt, k)) keys[k] = prev[k];
    for (const k of Object.keys(rebuilt)) if (!Object.prototype.hasOwnProperty.call(keys, k)) keys[k] = rebuilt[k];
    const r = report[lang] = { coreKeys: Object.keys(keys).length, coreKeptFromFile: Object.keys(prev).filter((k) => k in rebuilt).length, coreFileDiffersFromCoreJson: Object.keys(rebuilt).filter((k) => k in prev && prev[k] !== rebuilt[k]).length,
      packQuestions: 0, packKeysAdded: 0, packKeysKeptCore: 0, packRowsOtherArabic: 0, packCategories: 0 };
    const add = (arabic, value) => {
      const k = hid(arabic);
      if (Object.prototype.hasOwnProperty.call(keys, k)) { if (keys[k] !== value) r.packKeysKeptCore++; return; }
      keys[k] = value; r.packKeysAdded++;
    };
    const solo = {};
    for (const p of Object.values(packs)) {
      const f = 'lang/content/' + lang + '/packs/kunuz-pack-' + p.slug + '.json';
      solo[p.slug] = fs.existsSync(path.join(ROOT, f)) ? { tr: JSON.parse(read(f)), rows: null } : { tr: null, rows: new Map() };
      solo[p.slug].rows = soloRows(p, solo[p.slug].tr, lang);
    }
    const packQ = new Map(); for (const p of Object.values(packs)) for (const q of p.qs) packQ.set(q.id, q);
    const usedPacks = new Set();
    for (const { row } of room.questions) {
      if (!row.kzPack) continue;
      const slug = row.kzPack.slug, t = solo[slug] && solo[slug].rows.get(String(row[8])), src = packQ.get(String(row[8]));
      if (!t || !src) continue;
      if (norm(row[3]) !== norm(src.q) || row[4].length !== src.choices.length || row[4].some((c, i) => norm(c) !== norm(src.choices[i]))) { r.packRowsOtherArabic++; continue; }
      add(row[3], t.q);
      row[4].forEach((c, i) => add(String(c), t.choices[i]));
      if (typeof t.why === 'string' && t.why && row[6]) add(row[6], t.why);
      r.packQuestions++; usedPacks.add(slug);
    }
    for (const slug of usedPacks) {
      const p = packs[slug], names = Object.create(null);
      ((solo[slug].tr && solo[slug].tr.cats) || []).forEach((c) => { if (c && c.id && typeof c.name === 'string' && c.name.trim()) names[c.id] = clean(c.name); });
      for (const c of p.cats) if (names[c.id] && typeof c.name === 'string' && c.name) { add(c.name, names[c.id]); r.packCategories++; }
    }
    // The approved item 33 corrections last, as every content builder does (tools/item33-corrections.cjs): its re-keyed
    // room entries go to the end of the file, so the gates' assertCurrent finds the file already corrected.
    const data = require('./item33-corrections.cjs').apply('lang/content/' + lang + '/room-text.json', { schema: 'ezik-tr4/1', lang, keys });
    r.keys = Object.keys(data.keys).length;
    out[lang] = JSON.stringify(data) + '\n';
  }
  return { out, report };
}
module.exports = { build, norm, hid };
if (require.main === module) {
  build().then(({ out, report }) => {
    const check = process.argv.includes('--check'); let bad = 0;
    for (const [lang, text] of Object.entries(out)) {
      const file = path.join(ROOT, 'lang/content', lang, 'room-text.json');
      const same = fs.existsSync(file) && fs.readFileSync(file, 'utf8') === text;
      if (check) { if (!same) { bad++; console.log('DIFFERS lang/content/' + lang + '/room-text.json: run node tools/tr4-room-text.cjs'); } }
      else if (!same) fs.writeFileSync(file, text);
      report[lang].bytes = Buffer.byteLength(text);
    }
    console.log(JSON.stringify(report));
    if (bad) process.exitCode = 1;
  }).catch((e) => { console.error(e); process.exitCode = 1; });
}
