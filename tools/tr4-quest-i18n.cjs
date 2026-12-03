'use strict';
// TRANSLATE4: quest-i18n.js stays the one source of the games' language tables and of the localizer.
// The pages never load it whole: an Arabic reader loads no table at all and any other reader loads
// quest-i18n/<code>.js, which is the same file cut down to one language. This tool:
//   1. folds lang/content/<lang>/hanna-ui.json (keys and patterns) into quest-i18n.js
//   1b. (lang-voice 57-c, 2026-12-02) for each language of TABLES that has lang/content/<lang>/quest-ui.json, writes its
//      whole display line from the files: quest-ui.json through the manifest (lang/content/quest-ui-keys-ar.json),
//      then quest-ui-extra.json (Arabic-keyed entries the manifest does not hold), then hanna-ui.json (keys and
//      patterns). The line is written again on each run, after the last display line when new. am om en fa as before.
//   1c. (lang-rest 2, 2026-12-03) folds into each line of OVERLAY the names of the pack categories that the reader's pack
//      files translate (lang/content/<lang>/packs/kunuz-pack-<slug>.json cats), keyed by the Arabic name of the same
//      category in quest-data/kunuz-pack-<slug>.js and cleaned as tr4-loader's overlayPack cleans them, so a pack name
//      that arrives in Arabic (a room, the War map) shows the name solo play shows. The names of the bank's own
//      categories likewise (lang/content/<lang>/core.json cats). hanna-ui.json still wins a clash.
//   1d. (lang-rest2, 2026-12-03) item 2: an OVERLAY language's lang/content/<lang>/quest-ui-extra.json (Arabic-keyed names
//      its own line lacks) is folded under its pack and core names. Item 5: a category's name is the one solo play gives
//      (packs, core.json) in every table, so the pack and core names now win over hanna-ui.json (one name per category).
//      Item 6: lang/content/<lang>/map-names.json (Arabic name -> the short name the War maps show where the full name has
//      no room) of every language becomes var MAPNAMES (each per-language file keeps its own), and
//      lang/content/map-names-ar.json the Arabic reader's MAP_SHORT_AR line in quest-theme/journey.js.
//   2. writes quest-i18n/<code>.js for every language of ROWS but Arabic
// Usage: node tools/tr4-quest-i18n.cjs        (kunuzqa checks that the files on disk equal split() and that
//                                              journey.js holds mapShortArLine())
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const OVERLAY = ['am', 'om', 'en', 'fa'];
const TABLES = ['bn', 'de', 'es', 'fr', 'ha', 'hi', 'id', 'ku', 'ms', 'ps', 'pt', 'ru', 'so', 'sw', 'ta', 'tr', 'ur', 'uz', 'zh'];
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const line = (src, re) => src.split('\n').findIndex((l) => re.test(l));
const prefix = (l) => /^\s*(var STRINGS = |var LOC = |STRINGS\.[a-z]{2} = |LOC\.[a-z]{2} = )/.exec(l);

function languages(src) {
  const m = /var ROWS = \{(.*)\};/.exec(src);
  return (m[1].match(/\b([a-z]{2}): \{ dir/g) || []).map((x) => x.slice(0, 2)).filter((c) => c !== 'ar').concat('om');
}
// one language: the two big tables keep only its row, the added tables of the others go
function split(src, code) {
  return src.split('\n').map((l) => {
    const p = prefix(l);
    if (!p) {
      const pat = /^(\s*var (?:PATTERNS|MAPNAMES) = )(\{.*\})(;.*)$/.exec(l);
      if (!pat) return l;
      const all = JSON.parse(pat[2]);
      return pat[1] + JSON.stringify(all[code] ? { [code]: all[code] } : {}) + pat[3];
    }
    if (/^\s*var (STRINGS|LOC) = /.test(l)) {
      const m = /^(\s*var (?:STRINGS|LOC) = )(\{.*\})(;.*)$/.exec(l);
      const all = JSON.parse(m[2]);
      return m[1] + JSON.stringify(all[code] ? { [code]: all[code] } : {}) + m[3];
    }
    return new RegExp('^\\s*(STRINGS|LOC)\\.' + code + ' = ').test(l) ? l : null;
  }).filter((l) => l !== null).join('\n');
}
// the reader's pack category names, Arabic name -> its name (lang-rest 2)
function cleanName(name) { return String(name).replace(/[<>&"'`]/g, (c) => (c === "'" ? '\u2019' : '')); }
function packNames(lang) {
  const dir = path.join(ROOT, 'lang/content', lang, 'packs'), out = {};
  if (!fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir).filter((x) => /^kunuz-pack-[a-z0-9-]+\.json$/.test(x)).sort()) {
    const src = path.join(ROOT, 'quest-data', f.replace(/\.json$/, '.js'));
    if (!fs.existsSync(src)) continue;
    let reg = null; vm.runInNewContext(fs.readFileSync(src, 'utf8'), { KZV: { register: (x) => { reg = x; } } });
    const ar = {}; ((reg && reg.cats) || []).forEach((c) => { if (c && c.id && typeof c.name === 'string') ar[c.id] = c.name; });
    const tr = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    (tr.cats || []).forEach((c) => { if (c && ar[c.id] && typeof c.name === 'string' && c.name.trim()) out[ar[c.id]] = cleanName(c.name); });
  }
  return out;
}
// the reader's names of the bank's own categories, Arabic name -> the name solo play shows (lang/content/<lang>/core.json
// cats, which tr4-loader puts into DATA.cats as they are), folded over the display translation so a name that arrives in
// Arabic (a room, the War map) reads as solo play reads it, in the same words as the room's other text (room-text.json).
// Only markup characters are dropped; none of the four files holds one (lang-rest 2)
function coreNames(lang) {
  const file = path.join(ROOT, 'lang/content', lang, 'core.json'), out = {};
  if (!fs.existsSync(file)) return out;
  const bank = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'quest-data/kunuz-bank-3147.js'), 'utf8'), bank);
  const cats = JSON.parse(fs.readFileSync(file, 'utf8')).cats || {};
  ((bank.DATA && bank.DATA.cats) || []).forEach((c) => { if (typeof cats[c[0]] === 'string' && cats[c[0]].trim()) out[c[1]] = String(cats[c[0]]).replace(/[<>&"`]/g, ''); });
  return out;
}
function fold(src) {
  const patterns = {};
  for (const lang of OVERLAY) {
    const file = path.join(ROOT, 'lang/content', lang, 'hanna-ui.json');
    if (!fs.existsSync(file)) continue;
    const h = JSON.parse(fs.readFileSync(file, 'utf8'));
    const lines = src.split('\n'), i = line(src, new RegExp('^\\s*STRINGS\\.' + lang + ' = Object\\.assign\\('));
    const m = /^(\s*STRINGS\.[a-z]{2} = Object\.assign\(STRINGS\.[a-z]{2} \|\| \{\}, )(\{.*\})(\);.*)$/.exec(lines[i]);
    const extra = fs.existsSync(path.join(ROOT, 'lang/content', lang, 'quest-ui-extra.json')) ? readJson('lang/content/' + lang + '/quest-ui-extra.json').keys : {};
    lines[i] = m[1] + JSON.stringify(Object.assign(JSON.parse(m[2]), extra, h.keys, packNames(lang), coreNames(lang))) + m[3];
    src = lines.join('\n');
    patterns[lang] = h.patterns || [];
  }
  const manifest = fs.existsSync(path.join(ROOT, 'lang/content/quest-ui-keys-ar.json')) ? readJson('lang/content/quest-ui-keys-ar.json').keys : {};
  for (const lang of TABLES) {
    const dir = 'lang/content/' + lang + '/';
    if (!fs.existsSync(path.join(ROOT, dir + 'quest-ui.json'))) continue;
    const table = {}, q = readJson(dir + 'quest-ui.json').keys;
    for (const k of Object.keys(q)) { if (!manifest[k]) throw new Error(lang + ': ' + k + ' is not in the manifest'); table[manifest[k].ar] = q[k]; }
    if (fs.existsSync(path.join(ROOT, dir + 'quest-ui-extra.json'))) Object.assign(table, readJson(dir + 'quest-ui-extra.json').keys);
    const h = fs.existsSync(path.join(ROOT, dir + 'hanna-ui.json')) ? readJson(dir + 'hanna-ui.json') : { keys: {}, patterns: [] };
    Object.assign(table, h.keys);
    const text = '  STRINGS.' + lang + ' = Object.assign(STRINGS.' + lang + ' || {}, ' + JSON.stringify(table) + ');';
    const lines = src.split('\n'), at = line(src, new RegExp('^\\s*STRINGS\\.' + lang + ' = Object\\.assign\\('));
    if (at >= 0) lines[at] = text;
    else { let last = -1; lines.forEach((l, n) => { if (/^\s*STRINGS\.[a-z]{2} = Object\.assign\(/.test(l)) last = n; }); lines.splice(last + 1, 0, text); }
    src = lines.join('\n');
    if (h.patterns && h.patterns.length) patterns[lang] = h.patterns;
  }
  const lines = src.split('\n'), i = line(src, /^\s*var PATTERNS = /);
  if (i >= 0) lines[i] = '  var PATTERNS = ' + JSON.stringify(patterns) + ';';
  const j = lines.findIndex((l) => /^\s*var MAPNAMES = /.test(l));
  if (j >= 0) lines[j] = '  var MAPNAMES = ' + JSON.stringify(mapNames()) + ';';
  return lines.join('\n');
}
// item 6: the short map names of every language that has lang/content/<lang>/map-names.json, keyed by the Arabic name
function mapNames() {
  const out = {};
  for (const lang of OVERLAY.concat(TABLES)) {
    const f = 'lang/content/' + lang + '/map-names.json';
    if (fs.existsSync(path.join(ROOT, f))) out[lang] = readJson(f).keys;
  }
  return out;
}
// item 6: the Arabic reader's short map names, the one generated line of quest-theme/journey.js
const MAP_SHORT_AR_RE = /^(\s*const MAP_SHORT_AR = )(\{.*\})(;.*)$/;
function mapShortArLine(journeySrc) {
  const f = 'lang/content/map-names-ar.json';
  const keys = fs.existsSync(path.join(ROOT, f)) ? readJson(f).keys : {};
  return journeySrc.split('\n').map((l) => { const m = MAP_SHORT_AR_RE.exec(l); return m ? m[1] + JSON.stringify(keys) + m[3] : l; }).join('\n');
}
function run() {
  const file = path.join(ROOT, 'quest-i18n.js');
  const src = fold(fs.readFileSync(file, 'utf8'));
  fs.writeFileSync(file, src);
  const jf = path.join(ROOT, 'quest-theme/journey.js'), js = fs.readFileSync(jf, 'utf8'), jn = mapShortArLine(js);
  if (jn !== js) fs.writeFileSync(jf, jn);
  fs.mkdirSync(path.join(ROOT, 'quest-i18n'), { recursive: true });
  const sizes = {};
  for (const code of languages(src)) {
    const out = split(src, code);
    fs.writeFileSync(path.join(ROOT, 'quest-i18n', code + '.js'), out);
    sizes[code] = Buffer.byteLength(out);
  }
  console.log(JSON.stringify(sizes));
}
if (require.main === module) run();
module.exports = { split, languages, fold, packNames, coreNames, mapNames, mapShortArLine, TABLES, OVERLAY };
