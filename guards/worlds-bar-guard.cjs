// worlds-bar-guard.cjs -- ORDER WORLDS (2026-12-09): the five-place bar and the switch that lights it. No browser.
//
// What it defends, read off the shipped source (app.jsx, app.js, the dictionaries and the worlds sheet):
//   B1  ONE switch: `const EZ_WORLDS = ` once in app.jsx, `EZ_WORLDS=` once in app.js, and the two agree.
//   B2  the bar is five places, right to left in an Arabic page: «يومي» · «الطريق» · «عزك» (the pearl, the centre) ·
//       «الكنوز» · «المكتبة», each named by a dictionary key, the pearl by the app's own name.
//   B3  «الكنوز» is the OLD Kunuz door: the very ez110Go('treasure') call the old bar's slot makes (EZ110_BAR_ROUTE has
//       no treasure entry, so the old slot's ez110Go(EZ110_BAR_ROUTE[id] || id) is that same call).
//   B4  every EZIK_WIDGET_ROUTES route has a host world, `home` opens «يومي», and the widget dispatcher names it.
//   B5  the bar is drawn only on world roots: twice, the worlds' home and the chat.
//   B6  with the switch off nothing of the worlds is drawn: every line outside the block that names a worlds function
//       either reads EZ_WORLDS itself or calls a function that does; the count of those seams is pinned.
//   B7  every word the worlds draw is a dictionary key present in ar and en and in every lang/*.json.
//   B8  the worlds sheet is scoped: every rule of tools/ez110/css/70-worlds.css starts with html[data-ez-worlds], except
//       the five logo-mark rules of order 4.2, and ez110/ez110.css carries the sheet as generated.
//   B9  the tour is the seven steps of order part 2, in order, each with a title and a text in ar and en.
// Each check is a function of the source text, and the MUTANTS at the end feed it an altered copy and require it to
// fail -- a check that cannot fail is not a check.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const REPO = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
let pass = 0, fail = 0;
function ok(name, cond, detail) {
  if (cond) { pass++; console.log('  PASS  ' + name); }
  else { fail++; console.log('  FAIL  ' + name + (detail ? '\n        ' + String(detail).replace(/[^\x20-\x7e]/g, '?').slice(0, 300) : '')); }
  return !!cond;
}

const SRC = read('app.jsx');
const APPJS = read('app.js');
const CSS = read('tools/ez110/css/70-worlds.css');
const GEN = read('ez110/ez110.css');
const LANGS = fs.readdirSync(path.join(REPO, 'lang')).filter((f) => /^[a-z]{2}\.json$/.test(f)).sort()
  .map((f) => ({ f, d: JSON.parse(read('lang/' + f)) }));

function blockOf(src) {
  const a = src.indexOf('// ===== WORLDS START ====='), b = src.indexOf('// ===== WORLDS END =====');
  return a !== -1 && b > a ? src.slice(a, b) : '';
}
function dictOf(src) {
  const i = src.indexOf('const EZ_I18N = {'); const j = src.indexOf('\n};\n', i);
  if (i === -1 || j === -1) return { ar: {}, en: {} };
  const ctx = vm.createContext({});
  vm.runInContext(src.slice(i, j) + '\n};\nthis.__D = EZ_I18N;', ctx);
  return ctx.__D;
}

// ---- the checks, each over a source text ----
function bSwitch(src, js) {
  const n = (src.match(/^const EZ_WORLDS = (true|false);$/gm) || []).length;
  const m = (js.match(/EZ_WORLDS=(true|false)/g) || []);
  const vs = (src.match(/^const EZ_WORLDS = (true|false);$/m) || [])[1];
  return n === 1 && m.length === 1 && m[0] === 'EZ_WORLDS=' + vs && vs === 'true';
}
function barOf(src) {
  const m = src.match(/const EZW_BAR = \[\n([\s\S]*?)\n\];/);
  if (!m) return null;
  return m[1].split('\n').map((l) => {
    const k = (l.match(/k: '(\w+)'/) || [])[1];
    return k ? { k, icon: (l.match(/icon: '([\w-]+)'/) || [])[1] || '', key: (l.match(/key: '([\w.]+)'/) || [])[1] || '' } : null;
  }).filter(Boolean);
}
function bBar(src) {
  const bar = barOf(src);
  return !!bar && JSON.stringify(bar) === JSON.stringify([
    { k: 'day', icon: 'sunrise', key: 'ezw.w.day' }, { k: 'path', icon: 'path', key: 'ezw.w.path' }, { k: 'chat', icon: '', key: '' },
    { k: 'kunuz', icon: 'gem', key: 'ezw.w.kunuz' }, { k: 'lib', icon: 'books', key: 'ezw.w.lib' }]);
}
function bPearl(src) {
  return /if \(t\.k === 'chat'\) \{[\s\S]{0,400}?className=\{'ezw-tab ezw-tab-pearl'[\s\S]{0,300}?<EzwPearl size=\{60\} \/>\s*<span className="ezw-tab-label">\{ezT\('app\.name'\)\}<\/span>/.test(src);
}
function bKunuz(src) {
  // the way back is noted first (the world left, this tab only); the door itself is the old slot's very call
  const newDoor = (src.match(/if \(k === 'kunuz'\) \{ ezwNoteWorldBack\(active\); ez110Go\('treasure'\); return; \}/g) || []).length === 1;
  const route = (src.match(/const EZ110_BAR_ROUTE = (\{[^}]*\});/) || [])[1];
  let table = null; try { table = route ? vm.runInNewContext('(' + route + ')') : null; } catch (e) { table = null; }
  const oldSlot = /go: \(\) => ez110Go\(EZ110_BAR_ROUTE\[id\] \|\| id\)/.test(src) && !!table && !('treasure' in table);
  return newDoor && oldSlot;
}
function routesOf(src) {
  const m = src.match(/const EZIK_WIDGET_ROUTES = \[([\s\S]*?)\];/);
  return m ? (m[1].match(/'([\w-]+)'/g) || []).map((x) => x.slice(1, -1)) : [];
}
function hostOf(src) {
  const m = src.match(/const EZW_HOST = \{([\s\S]*?)\};/);
  if (!m) return null;
  try { return vm.runInNewContext('({' + m[1] + '})'); } catch (e) { return null; }
}
function bRoutes(src) {
  const routes = routesOf(src), host = hostOf(src);
  if (!host || routes.length < 20) return { ok: false, why: 'routes=' + routes.length + ' host=' + !!host };
  const worlds = new Set(['day', 'path', 'lib', 'kunuz', 'chat']);
  const missing = routes.filter((r) => !host[r] || !worlds.has(host[r]));
  return { ok: missing.length === 0 && host.home === 'day' && host.chat === 'chat' && host.treasure === 'kunuz', why: 'missing=' + missing.join(',') };
}
function bDispatcher(src) {
  return /const route = requested === 'adhkar_sabah' \|\| requested === 'adhkar_masaa' \? 'adhkar' : requested;\n\s*ezwHost\(route\);/.test(src)
    && /function ezwHost\(id\) \{ if \(EZ_WORLDS && EZW_HOST\[id\]\) ezwSetWorld\(EZW_HOST\[id\]\); \}/.test(src);
}
// B10 -- the way back. The app's back destination asks the opener first (only the chat's mushaf card names one, and it is
// spent when the reader stands anywhere else), and a pop that would leave a world root on the chat's own entry pushes one.
function bBack(src) {
  const block = blockOf(src);
  const dest = /const ezikBackDestination = \(cur\) => \{\n[^\n]*\n    const backFrom = ezwBackOpener\(cur\); if \(backFrom\) return backFrom;\n    const origins = sheetOriginRef\.current;/.test(src);
  const root = /if \(viaPop\) \{ if \(!ezwRootEntryNeeded\(dest\)\) backNavRef\.current = true; \}/.test(src);
  const opener = /function ezwBackOpener\(cur\) \{ return EZ_WORLDS && EZW_OPENER && EZW_OPENER\.screen === cur \? EZW_OPENER\.from : ''; \}/.test(block)
    && /function ezwNoteOpener\(screen, from\) \{ EZW_OPENER = EZ_WORLDS \? \{ screen, from \} : null; \}/.test(block)
    && (block.match(/ezwNoteOpener\(/g) || []).length === 2 && /if \(sg\.id === 'mushaf'\) ezwNoteOpener\('mushaf', 'chat'\);/.test(block);
  const needs = /function ezwRootEntryNeeded\(dest\) \{\n  if \(!EZ_WORLDS \|\| dest !== 'home'\) return false;\n  try \{ const st = window\.history\.state; return !\(st && st\.screen\); \} catch \(e\) \{ return false; \}\n\}/.test(block);
  return { ok: dest && root && opener && needs, why: 'dest=' + dest + ' root=' + root + ' opener=' + opener + ' needs=' + needs };
}
function bBarPlaces(src) { return (src.match(/<EzwBar /g) || []).length === 2; }
// the switch-safe functions a line outside the block may call without reading EZ_WORLDS on the same line
const SAFE = ['ezwTakeFatwaScholar', 'ezwTakeAdhkarDoor', 'ezwTourLast', 'ezwHostScreen', 'ezwHost', 'ezwPrayerStartSet', 'ezwHead', 'ezwTakePrayerStart', 'ezwBackOpener', 'ezwRootEntryNeeded'];
const SEAMS = 19;
function bOff(src) {
  const a = src.indexOf('// ===== WORLDS START ====='), b = src.indexOf('// ===== WORLDS END =====');
  if (a === -1 || b === -1) return { ok: false, why: 'block markers' };
  const outside = (src.slice(0, a) + src.slice(b)).split('\n');
  const seams = outside.filter((l) => /EZ_WORLDS/.test(l)).length;
  const stray = outside.filter((l) => /\b(Ezw[A-Z]\w*|ezw[A-Z]\w*)\b/.test(l) && !/EZ_WORLDS/.test(l))
    .filter((l) => { const names = l.match(/\b(Ezw[A-Z]\w*|ezw[A-Z]\w*)\b/g) || []; return names.some((x) => SAFE.indexOf(x) === -1); });
  const block = src.slice(a, b);
  const guarded = SAFE.every((f) => {
    if (f === 'ezwHead') return /const ezwHead = \(i, m\) => \(EZ_WORLDS && /.test(src);
    if (f === 'ezwPrayerStartSet') return /onNotif=\{\(k\) => closeDrawerWith\(\(\) => \{ ezwPrayerStartSet\(/.test(src) && /\{EZ_WORLDS \? <EzwDrawerMenu /.test(src);
    if (f === 'ezwHostScreen') return /function ezwHostScreen\(s\) \{\n  if \(s !== 'home' && s !== 'chat'\) ezwHost\(s\);\n[^\n]*\n  if \(EZW_OPENER && s !== EZW_OPENER\.screen\) EZW_OPENER = null;\n\}/.test(block);
    const at = block.indexOf('function ' + f + '(');
    return at !== -1 && /EZ_WORLDS/.test(block.slice(at, block.indexOf('\n}', at) === -1 ? at + 400 : Math.min(block.indexOf('\n}', at), at + 400)));
  });
  return { ok: seams === SEAMS && stray.length === 0 && guarded, why: 'seams=' + seams + ' stray=' + stray.length + ' guarded=' + guarded };
}
function keysOf(src) {
  const block = blockOf(src);
  const keys = new Set();
  block.replace(/ezT\('([^']+)'(?!\s*\+)/g, (_, k) => { keys.add(k); return ''; });
  block.replace(/\b(?:key|ttl)\s*:\s*'(ezw\.[^']+)'/g, (_, k) => { keys.add(k); return ''; });
  for (const kind of ['dhikr', 'hour', 'session', 'station', 'name', 'lang']) for (const f of ['1', '2', 'oneN', 'few', 'many', 'other']) keys.add('ezw.count.' + kind + '.' + f);
  for (const p of ['waking', 'purification', 'prayer', 'going-out', 'food', 'gathering', 'coming-home', 'sleep']) keys.add('ezw.sunnah.when.' + p);
  for (const l of [1, 2, 3, 4]) keys.add('ezw.path.l' + l);
  for (const t of ['books', 'fatwa', 'lessons', 'articles']) keys.add('ezw.lib.tab.' + t);
  for (const s of TOUR) { keys.add('tour.' + s + '.title'); keys.add('tour.' + s + '.text'); }
  ['ezw.chat.placeholder', 'ezw.tour.counter', 'ezw.drawer.owner'].forEach((k) => keys.add(k));
  return keys;
}
function bKeys(src, langs) {
  const D = dictOf(src), keys = keysOf(src);
  const miss = [];
  for (const k of keys) for (const l of ['ar', 'en']) if (!(k in (D[l] || {}))) miss.push(l + ':' + k);
  const ours = [...keys].filter((k) => /^(ezw\.|tour\.w)/.test(k));
  for (const L of langs) for (const k of ours) if (!(k in L.d)) miss.push(L.f + ':' + k);
  return { ok: keys.size > 150 && miss.length === 0, why: 'keys=' + keys.size + ' missing=' + miss.slice(0, 8).join(' ') + (miss.length > 8 ? ' +' + (miss.length - 8) : '') };
}
const MARK_RULES = ['.ezw-mark', '.ezw-mark-white', '.ezw-mark-blue', '.ezonb-crest:has(> .ezw-mark)', '.ezonb-crest > .ezw-mark'];
function bCss(css, gen) {
  const noComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const bad = [];
  // every selector of every rule, at any depth of @media / @supports
  const re = /([^{}@;]+)\{[^{}]*\}/g; let m;
  while ((m = re.exec(noComments)) !== null) {
    // split on the commas of the selector list only, never on those inside :is( ... ) or :has( ... )
    const sels = []; let depth = 0, cur = '';
    for (const ch of m[1]) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && depth === 0) { sels.push(cur.trim()); cur = ''; } else cur += ch; }
    if (cur.trim()) sels.push(cur.trim());
    for (const s0 of sels) {
      if (/^(from|to|\d+%)$/.test(s0)) continue;
      if (s0.indexOf('html[data-ez-worlds]') === 0) continue;
      if (MARK_RULES.indexOf(s0) !== -1) continue;
      bad.push(s0);
    }
  }
  const inGen = gen.indexOf(css.replace(/\r\n/g, '\n').trim().slice(0, 400)) !== -1;
  return { ok: bad.length === 0 && inGen, why: 'unscoped=' + bad.slice(0, 5).join(' | ') + ' generated=' + inGen };
}
const TOUR = ['wEzik', 'wDay', 'wPath', 'wKunuz', 'wLib', 'wMenu', 'wInfo'];
function bTour(src) {
  const m = src.match(/const EZW_TOUR_STEPS = \[([\s\S]*?)\n\];/);
  const ids = m ? (m[1].match(/id: '(\w+)'/g) || []).map((x) => x.slice(5, -1)) : [];
  return { ok: JSON.stringify(ids) === JSON.stringify(TOUR), why: ids.join(',') };
}

console.log('\n=== worlds-bar: the five places and the one switch ===');
ok('B1 one switch, the same in app.jsx and app.js, and it is lit on this branch', bSwitch(SRC, APPJS));
ok('B2 five places in order: day, path, the pearl, kunuz, lib, each with its icon and dictionary key', bBar(SRC), JSON.stringify(barOf(SRC)));
ok('B2 the pearl is the centre place and carries the app name', bPearl(SRC));
ok('B3 the Kunuz place is the old door: ez110Go(\'treasure\'), the same call as the old bar slot', bKunuz(SRC));
{ const r = bRoutes(SRC); ok('B4 every widget route has a host world; home opens the day world', r.ok, r.why); }
ok('B4 the widget dispatcher names the host world of every route it opens', bDispatcher(SRC));
ok('B5 the bar is drawn on the world roots only (two places)', bBarPlaces(SRC));
{ const r = bOff(SRC); ok('B6 with the switch off nothing of the worlds is drawn (seams pinned at ' + SEAMS + ')', r.ok, r.why); }
{ const r = bKeys(SRC, LANGS); ok('B7 every worlds word is a dictionary key in ar, en and all ' + LANGS.length + ' language files', r.ok, r.why); }
{ const r = bCss(CSS, GEN); ok('B8 the worlds sheet is scoped (logo marks excepted) and generated into ez110.css', r.ok, r.why); }
{ const r = bTour(SRC); ok('B9 the tour is seven steps in order', r.ok, r.why); }
{ const r = bBack(SRC); ok('B10 the way back: the mushaf returns to its opener (addendum 1), a world root on the chat\'s entry gets its own (3.1), both answer as the base with the switch off', r.ok, r.why); }

console.log('\n=== worlds-bar: THE GUARD BITES (mutants) ===');
const mut = (from, to) => { if (SRC.indexOf(from) === -1) return null; return SRC.replace(from, to); };
{
  const m1 = mut("  { k: 'day', icon: 'sunrise', key: 'ezw.w.day' },\n  { k: 'path', icon: 'path', key: 'ezw.w.path' },", "  { k: 'path', icon: 'path', key: 'ezw.w.path' },\n  { k: 'day', icon: 'sunrise', key: 'ezw.w.day' },");
  ok('M1 two places swapped -> B2 fails', m1 && !bBar(m1));
  const m2 = mut("if (k === 'kunuz') { ezwNoteWorldBack(active); ez110Go('treasure'); return; }", "if (k === 'kunuz') { ezwNoteWorldBack(active); ez110Go('quest'); return; }");
  ok('M2 the Kunuz place sent elsewhere -> B3 fails', m2 && !bKunuz(m2));
  const m3 = mut("home: 'day', ", "");
  ok('M3 the home route loses its host -> B4 fails', m3 && !bRoutes(m3).ok);
  const m4 = mut('const EZ_WORLDS = true;', 'const EZ_WORLDS = true;\nconst EZ_WORLDS_2 = true;');
  ok('M4 an unguarded worlds call outside the block -> B6 fails', !bOff(SRC.replace('ezwHost(route);', 'ezwSetWorld(route);')).ok && !!m4);
  const m5 = SRC.replace(/'ezw\.w\.lib': '[^']*',\n/, '');
  ok('M5 a worlds key dropped from the dictionary -> B7 fails', m5 !== SRC && !bKeys(m5, LANGS).ok);
  ok('M6 an unscoped rule in the worlds sheet -> B8 fails', !bCss(CSS + '\n.ezw-bar { color: red; }\n', GEN).ok);
  ok('M7 a tour step dropped -> B9 fails', !bTour(SRC.replace("  { id: 'wInfo',", "  { idx: 'wInfo',")).ok);
  ok('M8 the opener read before the switch -> B10 fails', !bBack(SRC.replace('return EZ_WORLDS && EZW_OPENER && EZW_OPENER.screen === cur', 'return EZW_OPENER && EZW_OPENER.screen === cur')).ok);
  ok('M9 a world root left on the chat\'s entry -> B10 fails', !bBack(SRC.replace('if (viaPop) { if (!ezwRootEntryNeeded(dest)) backNavRef.current = true; }', 'if (viaPop) backNavRef.current = true;')).ok);
}
console.log('\nworlds-bar: PASS=' + pass + ' FAIL=' + fail);
process.exit(fail ? 1 : 0);
