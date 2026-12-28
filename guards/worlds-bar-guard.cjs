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
//   B11 (addendum 2) the frames the first pass cut keep what the base screens hold: the adhkar reader every handler and
//       item 99's closing block (the verse and its reference, nothing third); the Forty its text, links, one audio card
//       (preload none, no autoplay, the voice cleaner only while the file answers CORS); the Yahimmak lesson its cards,
//       pages, notes, check and finish, without the cleaner; the feedback form only wrapped; and the library's question
//       about a page only fills and focuses the composer, through the page's own hook.
//   B12 the study-time reminder (3.7, frame 30) reaches the shell: its items are a kind murabbi-shell 1.0.4 rings (daily;
//       the shell drops any kind but adhan, daily and adhkar), routed to a screen the page opens, and the wird's own
//       scheduler tier carries them only where the switch exists and the reminder is on.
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
  // SIMPLE1 N: under Zad the centre draws the reference's flat circle with the white mark; the worlds' pearl otherwise
  return /if \(t\.k === 'chat'\) \{[\s\S]{0,400}?className=\{'ezw-tab ezw-tab-pearl'[\s\S]{0,300}?\{EZ_ZAD \? <EzZadPearl \/> : <EzwPearl size=\{60\} \/>\}\s*<span className="ezw-tab-label">\{ezT\('app\.name'\)\}<\/span>/.test(src);
}
// SIMPLE1 N (ADDENDUM-1): the Zad bar -- the main page (live's name), the Path, the pearl, Kunuz, the Mushaf (its tile's
// icon and name); the Mushaf's tab is the tile's own handler on both screens; the Library's tile holds the Mushaf's place
function zadBarOf(src) {
  const m = src.match(/const EZW_ZAD_BAR = \[\n([\s\S]*?)\n\];/);
  return m ? barOf('const EZW_BAR = [\n' + m[1] + '\n];') : null;
}
function zadBar(src) {
  return JSON.stringify(zadBarOf(src)) === JSON.stringify([
    { k: 'day', icon: 'menu-grid', key: 'ez110.nav.menu' }, { k: 'path', icon: 'path', key: 'ezw.w.path' }, { k: 'chat', icon: '', key: '' },
    { k: 'kunuz', icon: 'gem', key: 'ezw.w.kunuz' }, { k: 'mushaf', icon: 'book', key: 'module.mushaf' }])
    && /\(EZ_ZAD \? EZW_ZAD_BAR : EZW_BAR\)\.map\(/.test(fnBody(src, 'EzwBar'));
}
function zadMushafDoor(src) {
  const bar = fnBody(src, 'EzwBar'), home = fnBody(src, 'EzwHome'), day = fnBody(src, 'EzZadDay');
  return /if \(k === 'mushaf'\) \{ if \(onMushaf\) \{ ezwMushafFrom\(active\); onMushaf\(\); \} return; \}/.test(bar)
    && /React\.useLayoutEffect\(\(\) => \{ const w = ezwTakeMushafWorld\(\); if \(w\) ezwSetWorld\(w\); \}, \[\]\);/.test(fnBody(src, 'EzwHome'))
    && /<EzwBar active=\{world\} onMushaf=\{v\.onOpenMushaf\} \/>/.test(home)
    && /<EzwBar active="chat" [^\n]*onMushaf=\{\(\) => setScreen\('mushaf'\)\} \/>/.test(src)
    && /onOpenMushaf=\{\(\) => setScreen\('mushaf'\)\}/.test(src)
    && !/\['mushaf',/.test(day) && /\['lib','ezw\.w\.lib','books',\(\)=>\{rememberMenuScroll\(\);ezwSetWorld\('lib'\);\}\]/.test(day)
    && /data-ezik-tour-entry=\{id==='lib'\?'wLib':undefined\}/.test(day);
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
  src = zadHomeProjection(src);
  const block = blockOf(src);
  const dest = /const ezikBackDestination = \(cur\) => \{\n[^\n]*\n    const backFrom = ezwBackOpener\(cur\); if \(backFrom\) return backFrom;\n    const origins = sheetOriginRef\.current;/.test(src);
  const root = /if \(viaPop\) \{ if \(!ezwRootEntryNeeded\(dest\)\) backNavRef\.current = true; \}/.test(src);
  const opener = /function ezwBackOpener\(cur\) \{ return EZ_WORLDS && EZW_OPENER && EZW_OPENER\.screen === cur \? EZW_OPENER\.from : ''; \}/.test(block)
    && /function ezwNoteOpener\(screen, from\) \{ EZW_OPENER = EZ_WORLDS \? \{ screen, from \} : null; \}/.test(block)
    && (block.match(/ezwNoteOpener\(/g) || []).length === 3 && /if \(sg\.id === 'mushaf'\) ezwNoteOpener\('mushaf', 'chat'\);/.test(block)
    // SIMPLE1 N: the bar's Mushaf tab pressed on the chat is the one other place the chat names itself the Mushaf's opener
    && /function ezwMushafFrom\(active\) \{\n[^\n]*\n  if \(active === 'chat'\) ezwNoteOpener\('mushaf', 'chat'\);\n\}/.test(block);
  const needs = /function ezwRootEntryNeeded\(dest\) \{\n  if \(!EZ_WORLDS \|\| dest !== 'home'\) return false;\n  try \{ const st = window\.history\.state; return !\(st && st\.screen\); \} catch \(e\) \{ return false; \}\n\}/.test(block);
  return { ok: dest && root && opener && needs, why: 'dest=' + dest + ' root=' + root + ' opener=' + opener + ' needs=' + needs };
}
function bBarPlaces(src) { return (src.match(/<EzwBar /g) || []).length === 2; }
// the switch-safe functions a line outside the block may call without reading EZ_WORLDS on the same line
// EzwFbShell (addendum 2, frame 42) returns the base EzShell itself when the switch is off.
const SAFE = ['ezwTakeFatwaScholar', 'ezwLessonsLevel', 'ezwLessonsScholar', 'ezwLessonsSeries', 'ezwTakeAdhkarDoor', 'ezwTourLast', 'ezwHostScreen', 'ezwHost', 'ezwPrayerStartSet', 'ezwHead', 'ezwTakePrayerStart', 'ezwBackOpener', 'ezwRootEntryNeeded', 'EzwFbShell'];
// 19 seams of parts 1-9, four of addendum 2 (the adhkar reader, the Yahimmak lesson, the Forty's reader, the ask focus),
// the study-time feed in the wird's own scheduler tier (3.7, frame 30), the feedback sheet's confirmation (3.6), and the
// library world's six (3.5, frames 35-38): the fatwa and lessons sections park their search for the hub's one field,
// the fatwa rows (two lines) and cards (one) name their mufti, and the lessons ladder's head climbs one rung
// SKY3 D: four guarded seams hold the stylesheet and dismiss the attachment menu.
// PANEL 2026-12-28: one more, the owner's usage count, which tells the Path from the menu page (Home, usageWorld).
const SEAMS = 36;
// The original B6 counts external worlds call sites. The fifteen additional places
// exist only when the outer worlds switch and the inner Zad switch both select them.
const ZAD_SEAMS = [
  '<EzZadWirdReminders', '<EzZadNameCard', '<EzZadGroupCard', "display:'none'} : s.eziaChainRow",
  'titleKey =', 'ezZadVisit(asmaaOpen', 'const fill=e=>', "screen === 'mushaf' && ezZadDoorValue",
  '<EzZadSectionLine', 'tiers=ezZadScheduleTiers', 'return <EzZadReminders', "['sabah','masaa'].includes(a.id)",
  'React.createElement(EzZadHost)',
  // PATHFILL4 J: the tour's heading draws the menu's and the info button's symbols (PATHFILL4 H4)
  'ezZadTourHead(ezT(titleKey))',
  // PATHFILL6 C: the lessons section remembers the lesson a map or sort was opened from (its back returns there)
  "setFrom(v === 'home'",
  // SIMPLE1 A (ADDENDUM-1): the chat's top line ends in the Zad circle and the next prayer (the info button's place);
  // the Zad line stands over the field only in the empty, unfocused, unwritten conversation
  '<EzZadTop circle=', '? <EzZadLine />',
  // SIMPLE1 A (the Z walk): the chat shown again reads the field's focus again (a field hidden while focused gets no blur)
  "screen === 'chat' && composerFocused && document.activeElement",
  // SIMPLE1 ADDENDUM-3 1: the field's placeholder fitted to one line (nothing measured with the switch off)
  'useEzZadFit(inputElRef, EZ_WORLDS && EZ_ZAD',
  'const useZadComposer =',
];
function zadOutside(src, lit) {
  const start = src.indexOf('// ===== WORLDS START ====='), end = src.indexOf('// ===== WORLDS END =====');
  if (start < 0 || end <= start) return lit ? {ok:false,why:'worlds markers'} : src;
  const counts = ZAD_SEAMS.map(() => 0);
  const select = chunk => chunk.split('\n').map(line => {
    const i = ZAD_SEAMS.findIndex((id) => line.includes(id));
    if (i === -1 || !/EZ_WORLDS\s*&&\s*EZ_ZAD|!EZ_WORLDS\s*\|\|\s*!EZ_ZAD/.test(line)) return line;
    counts[i]++;
    // Removing the one inner-gated worlds read leaves the complete original line,
    // so any other worlds call without its own guard still reaches the stray scan.
    return line.replace(/!?EZ_WORLDS\s*(?:&&|\|\|)\s*!?EZ_ZAD/, 'false');
  }).join('\n');
  const projected = select(src.slice(0,start)) + src.slice(start,end) + select(src.slice(end));
  return lit ? {ok:counts.every(n=>n===1),why:counts.join(',')} : projected.replace('const EZ_ZAD = true;', 'const EZ_ZAD = false;');
}
function zadHomeProjection(src) {
  // SIMPLE1: the Zad chat home is the greeting; the old Zad home (and its card opener) is not reachable
  if (!src.includes('if (EZ_ZAD) return <EzZadGreet />;')) return src;
  src = src.replace('const EZ_ZAD = true;', 'const EZ_ZAD = false;');
  const old = fnBody(src,'EzZadHome');
  return old ? src.replace(old,'') : src;
}
// SIMPLE1 (was: both chat homes keep the one Mushaf opener): the classic chat home keeps the one original opener (B10),
// and the Zad chat home is the greeting -- it opens nothing, so it can name no other opener
function zadOpeners(src) {
  const classic = fnBody(src,'EzwEmpty'), greet = fnBody(src,'EzZadGreet');
  return bBack(src).ok && /if \(EZ_ZAD\) return <EzZadGreet \/>;/.test(classic)
    && !!greet && !/ezwNoteOpener|ezZadGo|ez110Go|onClick/.test(greet);
}
// SIMPLE1 A (ADDENDUM-1): the Zad has two forms and never both -- the line's condition is the circle's, negated, in all
// sixteen states of (messages, streaming, focus, text)
function zadForms(src) {
  const line = (src.match(/\{EZ_WORLDS && EZ_ZAD && ([^?\n]+) \? <EzZadLine \/> : null\}/) || [])[1];
  const circle = (src.match(/<EzZadTop circle=\{([^}\n]+)\} \/>/) || [])[1];
  if (!line || !circle) return { ok: false, why: 'line=' + !!line + ' circle=' + !!circle };
  const f = (e) => new Function('messages', 'streamingText', 'composerFocused', 'input', 'return (' + e + ');');
  const L = f(line), C = f(circle); let bad = 0;
  for (let k = 0; k < 16; k++) {
    const a = [{ length: k & 1 }, k & 2 ? 'x' : null, !!(k & 4), k & 8 ? 'a' : ''];
    if (!!L(...a) === !!C(...a)) bad++;
  }
  const rest = !!L({ length: 0 }, null, false, '');
  return { ok: bad === 0 && rest, why: 'bad=' + bad + ' rest=' + rest };
}
// SIMPLE1 A/B (ADDENDUM-1): under Zad the chat's bar never steps aside, and the depth control is drawn once, in the
// composer (live's place): the answer head draws no row of three
// SIMPLE1 A (the Z walk): the chat shown again reads the field's focus again -- a field hidden while focused (the Zad
// circle, the next prayer, a tab) gets no blur, and the circle stood where the line belongs on the way back
function zadFocusAgain(src) { return src.includes("useEffect(() => { if (EZ_WORLDS && EZ_ZAD && screen === 'chat' && composerFocused && document.activeElement !== inputElRef.current) setComposerFocused(false); }, [screen]);"); }
function zadChatBar(src) { return /<EzwBar active="chat" typing=\{!EZ_ZAD && composerFocused\}/.test(src); }
function zadOneDepth(src) { return /\{pill && !EZ_ZAD \? \(\n\s*<span className="ezw-seg" role="radiogroup"/.test(fnBody(src, 'EzwAnswerHead')); }

function zadDoorSeams(src) {
  const start=src.indexOf('// ===== WORLDS START ====='), end=src.indexOf('// ===== WORLDS END =====');
  const helper=fnBody(src,'ezZadDoorValue');
  if (start<0 || end<=start || !/return EZ_WORLDS && EZ_ZAD && EZ_ZAD_DOOR\?\.route===route \? EZ_ZAD_DOOR\[key\] : null;/.test(helper)) return false;
  const outside=src.slice(0,start)+src.slice(end);
  const owners=[
    ['EzikAsmaaSection','asmaa','n'],['EzikSunanSection','sunan-day','phase'],['EzikYahimmakSection','yahimmak','n'],
    ['ArbaeenScreen','arbaeen','sharh'],['AdhkarCategoryV2','adhkar','group'],
    // PATHFILL6 C: the road sheet hands the lessons section a lesson's map or sort as well as the lesson
    ['EzikYahimmakSection','yahimmak','view'],
  ];
  if ((outside.match(/\bezZadDoorValue\s*\(/g)||[]).length!==7) return false;
  for(const [fn,route,key] of owners){
    const call="ezZadDoorValue('"+route+"','"+key+"')";
    if (fnBody(outside,fn).split(call).length!==2) return false;
  }
  if (!fnBody(outside,'App').includes("if (EZ_WORLDS && EZ_ZAD && screen === 'mushaf' && ezZadDoorValue('mushaf','page'))")) return false;
  for (const worlds of [false,true]) for (const zad of [false,true]) {
    const lit=worlds&&zad;
    const record=lit?{route:'mushaf',page:9}:new Proxy({}, {get(){throw Error('read while disabled');}});
    try {
      const context={EZ_WORLDS:worlds,EZ_ZAD:zad,EZ_ZAD_DOOR:record};
      const actual=vm.runInNewContext(helper+"\n[ezZadDoorValue('mushaf','page'),ezZadDoorValue('adhkar','group')]",context);
      if (actual[0] !== (lit?9:null) || actual[1]!==null) return false;
    } catch {return false;}
  }
  return true;
}
function bOff(src) {
  src = zadOutside(src, false);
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
// ---- B11 (addendum 2): the frames the first pass cut keep the base screens' content, handlers and rules ----
function fnBody(src, name) {
  const at = src.indexOf('function ' + name + '(');
  if (at === -1) return '';
  const end = src.indexOf('\n}\n', at);
  return end === -1 ? '' : src.slice(at, end + 2);
}
function tagAt(f, open) { const at = f.indexOf(open); return at === -1 ? '' : f.slice(at, f.indexOf('/>', at) + 2); }
// frames 12-13: every handler of the base reader, the dhikr as a text child, the live regions, the favourite's state, and
// item 99's closing block (the verse and its reference, nothing third) on the base's own condition
function bAdhkar(src) {
  const f = fnBody(src, 'EzwAdhkarReader');
  const handlers = ['onClick={v.onBack}', 'onClick={v.onBead}', 'onClick={v.onCount}', 'onClick={v.onZero}', 'onClick={v.onNext}', 'onClick={v.onPrev}', 'onClick={v.onFav}', 'onClick={v.onShare}', 'onAudio={v.onAudio}'];
  const missing = handlers.filter((h) => f.indexOf(h) === -1);
  const text = /<span className="ezw-ar-text" dir="rtl">\{d\.text\}<\/span>/.test(f);
  const live = (f.match(/role="status" aria-live="polite"/g) || []).length >= 3;
  const fav = /aria-pressed=\{v\.isFav \? 'true' : 'false'\}/.test(f);
  const seal = /<div className="ezw-ar-seal" role="status" aria-live="polite"(?: ref=\{sealRef\})?>\s*<span className="ezw-ar-seal-text">\{A3G_SEAL\}<\/span>\s*<span className="ezw-ar-seal-ref">\{A3G_SEAL_REF\}<\/span>\s*<\/div>/.test(f);
  const sealCond = /const sealed = len > 1 && v\.catDone >= len && v\.idx >= len - 1;/.test(f);
  // as in the base, the block takes the strip's place under the last card: the dhikr stays on the screen above it
  const under = /<button type="button" className="ezw-ar-card"[^\n]*\n(?:(?!\{sealed \?)[\s\S])*?<\/button>\n\s*\{sealed \? \(\n\s*<div className="ezw-ar-seal"/.test(f);
  const seam = /\n  if \(EZ_WORLDS && v\.groups\) return <EzwAdhkarReader v=\{v\} \/>;\n  const items = v\.items;\n/.test(src);
  return { ok: !missing.length && text && live && fav && seal && sealCond && under && seam && !!f,
    why: 'missing=' + missing.join(',') + ' text=' + text + ' live=' + live + ' fav=' + fav + ' seal=' + seal + ' sealCond=' + sealCond + ' under=' + under + ' seam=' + seam };
}
// frame 29 and 23: the Forty's text and paragraphs kept as text children, the three links read from the data through
// ezikFatwaPublicUrl, one audio card keyed by the hadith with the cleaner, the one link opened safely, no literal address;
// the card: one <audio>, preload none, never autoPlay, crossOrigin only while the file answers it, a failing file played
// again as before, and play() only on the reader's own press (or its retry after a refused CORS)
function bArbaeen(src) {
  const f = fnBody(src, 'EzwArbaeenReader');
  const keep = /data-ez-keep="1" dir="rtl">\{h\.text\}<\/div>/.test(f) && (f.match(/data-ez-keep="1" dir="rtl">\{p\}<\/p>/g) || []).length === 2;
  const urls = [['audioUrl', 'ezikFatwaPublicUrl(item.audio.url)'], ['creditUrl', 'ezikFatwaPublicUrl(credit.url)'], ['sourceUrl', 'ezikFatwaPublicUrl(h.source_url)']]
    .every(([v, from]) => ((f.match(new RegExp('const ' + v + ' = ([^;]+);')) || [])[1] || '').indexOf(from) !== -1);
  const cardTag = tagAt(f, '<EzwAudioCard ');
  const card = (f.match(/<EzwAudioCard /g) || []).length === 1 && /key=\{h\.n\} src=\{audioUrl\}/.test(cardTag) && /\bcleaner\b/.test(cardTag);
  const anchors = [...f.matchAll(/<a\b[^>]*>/g)].map((m) => m[0]);
  const links = anchors.length === 1 && /target="_blank"/.test(anchors[0]) && /rel="noopener noreferrer"/.test(anchors[0]) && /href=\{sourceUrl\}/.test(anchors[0]);
  const lit = !/\b(?:src|href)=["'{`]*(?:https?:)?\/\//.test(f) && !/\.(play|pause)\s*\(/.test(f);
  const au = fnBody(src, 'EzwAudioCard');
  const tag = tagAt(au, '<audio ');
  const audio = (au.match(/<audio /g) || []).length === 1 && /preload="none"/.test(tag) && /src=\{src\}/.test(tag) && !/autoPlay/i.test(au)
    && /crossOrigin=\{cors \? 'anonymous' : undefined\}/.test(tag) && /onError=\{onError\}/.test(tag)
    && /if \(cors && cleaner\) \{ dropGraph\(\); setCors\(false\); return; \}/.test(au);
  const plays = (au.match(/\.play\(\)/g) || []).length === 2 && /const toggle = \(\) => \{/.test(au) && /if \(cors \|\| !wantRef\.current\) return;/.test(au);
  const credit = [...au.matchAll(/<a\b[^>]*>/g)].every((m) => /target="_blank"/.test(m[0]) && /rel="noopener noreferrer"/.test(m[0]));
  const seam = /\n  if \(EZ_WORLDS && open && cur\) return <EzwArbaeenReader doc=\{db\} h=\{cur\} i=\{selIdx\} total=\{list\.length\} /.test(src);
  return { ok: keep && urls && card && links && lit && audio && plays && credit && seam,
    why: 'keep=' + keep + ' urls=' + urls + ' card=' + card + ' links=' + links + ' lit=' + lit + ' audio=' + audio + ' plays=' + plays + ' credit=' + credit + ' seam=' + seam };
}
// frames 22-25: the lesson's own cards, the book's pages and notes kept as text children, the check with its feedback and
// tally, the finish through the base's markDone and go, the clips through ezikFatwaPublicUrl with the page fallback, the
// cleaner kept OFF Yahimmak's audio, and nothing paid
function bYahimmak(src) {
  const f = fnBody(src, 'EzwYhLesson');
  const pages = /<p className="ezw-yh-ptext" data-ez-keep="1">\{P\.pages\[p\]\}<\/p>/.test(f) && /\{P\.notes\[p\] \? <span className="ezw-yh-pnote" data-ez-keep="1">\{P\.notes\[p\]\}<\/span> : null\}/.test(f);
  const cards = /const Card = card \? YH_CARD\[card\.type\] : null;/.test(f) && /<Card key=\{card\.id\} c=\{card\} go=\{go\} \/>/.test(f);
  const finish = /const approve = \(\) => \{ onDone\(L\.n\); if \(next\) go\.lesson\(next\.n\); else go\.view\('home'\); \};/.test(f);
  // PATHFILL5 I: the quiz is the lesson's statements (ezZadStatements(L.quiz): the heading and the fragment are left out
  // with the Zad on, every entry with it off)
  const quiz = (/L\.quiz\.map\(/.test(f) || /const asks = ezZadStatements\(L\.quiz\);/.test(f) && /asks\.map\(/.test(f)) && /q\.fb_ok : q\.fb_no/.test(f) && /'yahimmak\.tally'/.test(f);
  const cardTag = tagAt(f, '<EzwAudioCard ');
  const audio = /src=\{pub\(clip\.src\)\}/.test(cardTag) && /onBad=\{/.test(cardTag) && !/\bcleaner\b/.test(cardTag) && /ezT\('yahimmak\.audio\.page'\)/.test(f);
  const paid = /\bIAP\b|purchase|Purchase|\btrial\b|Trial|paywall|entitle|kunuz|Kunuz|treasure/.test(f);
  const seam = /\n  if \(EZ_WORLDS && state === EZIK_ART_DONE && view === 'lesson' && L\) return <EzwYhLesson key=\{L\.n \+ '-' \+ round\} L=\{L\} P=\{P\} next=\{nextOf\(L\)\} done=\{done\} onDone=\{markDone\} go=\{go\} /.test(src);
  return { ok: pages && cards && finish && quiz && audio && !paid && seam,
    why: 'pages=' + pages + ' cards=' + cards + ' finish=' + finish + ' quiz=' + quiz + ' audio=' + audio + ' paid=' + paid + ' seam=' + seam };
}
// frame 42: the existing form, wrapped; the base shell itself when the switch is off
function bFeedback(src) {
  const f = fnBody(src, 'EzwFbShell');
  const off = /if \(!EZ_WORLDS\) return <EzShell title=\{title\} onBack=\{onBack\} backLabel=\{backLabel\}>\{children\}<\/EzShell>;/.test(f);
  const kids = (f.match(/\{children\}/g) || []).length === 2;
  const seam = (src.match(/<EzwFbShell title=\{ezT\('menu\.feedback'\)\} onBack=\{onBack\} backLabel=\{ezT\('common\.back'\)\}>/g) || []).length === 1 && (src.match(/<\/EzwFbShell>/g) || []).length === 1;
  // 3.6: the sheet confirms in the order's words under the switch, and in the flow's own words with it off
  const sent = (src.match(/<div role="status" style=\{s\.artNote\}>\{ezT\(EZ_WORLDS \? 'ezw\.fb\.sent' : 'feedback\.thanks'\)\}<\/div>/g) || []).length === 1;
  return { ok: off && kids && seam && sent, why: 'off=' + off + ' kids=' + kids + ' seam=' + seam + ' sent=' + sent };
}
// frame 33: the library's question about the page goes through the page's own B5 hook only (no request of its own), and
// the chat's answer to the mark only fills and focuses the composer -- it sends nothing
function bAsk(src, html) {
  const at = html.indexOf('if (EZW_ON) {\n      var ezwTools');
  const seg = at === -1 ? '' : html.slice(at, html.indexOf("top.classList.add('ezw-rdtop');", at));
  const hook = /var hook = window\.EzikLibrary && window\.EzikLibrary\.askEzik;/.test(seg) && /hook\(T\('ask_page_q', \{ book: BT\(book\.title\), where: where\.textContent \|\| '' \}\)\)/.test(seg);
  const quiet = !!seg && !/fetch\(|XMLHttpRequest|\bapi\(|location\.href/.test(seg) && /sessionStorage\.setItem\('ezw_ask_focus_v1', '1'\)/.test(seg);
  const flag = /if \(sessionStorage\.getItem\('ezik_worlds_v1'\) === '1'\) document\.documentElement\.setAttribute\('data-ez-worlds', ''\);/.test(html);
  const eff = /\n  useEffect\(\(\) => \{\n    if \(!EZ_WORLDS \|\| prefillScreen !== 'chat'\) return;\n    let mark = null;\n    try \{ mark = window\.sessionStorage\.getItem\('ezw_ask_focus_v1'\); window\.sessionStorage\.removeItem\('ezw_ask_focus_v1'\); \} catch \(e\) \{ mark = null; \}\n    if \(!mark\) return;\n    setInput\(\(x\) => \(\/:\$\/\.test\(x\) \? x \+ ' ' : x\)\);\n    widgetChatFocusRef\.current = true;\n  \}, \[prefillScreen\]\);\n/.test(src);
  return { ok: hook && quiet && flag && eff, why: 'hook=' + hook + ' quiet=' + quiet + ' flag=' + flag + ' effect=' + eff };
}
// ---- B12 (3.7, frame 30): the study-time reminder reaches the shell ----
// murabbi-shell 1.0.4 rings three kinds (src/scheduler/core.js TYPES: adhan, daily, adhkar) and drops any other as
// unknownType; a tapped item opens one of the page's widget routes. So the study-time items are daily items routed to
// arbaeen or yahimmak, and the wird's own tier carries them, only where the switch exists and is lit.
const SHELL_TYPES = ['adhan', 'daily', 'adhkar'];
function bWakt(src) {
  const f = fnBody(src, 'ezwWaktSchedItems');
  const type = (f.match(/type: '([a-z]+)'/) || [])[1] || '';
  const routes = (src.match(/const EZIK_WIDGET_ROUTES = \[([\s\S]*?)\];/) || [])[1] || '';
  const route = /route: p\.last && p\.last\.route === 'arbaeen' \? 'arbaeen' : 'yahimmak'/.test(f) && /'arbaeen'/.test(routes) && /'yahimmak'/.test(routes);
  const own = fnBody(src, 'ezikWirdOwnItems');
  const feed = /\n  if \(typeof EZ_WORLDS !== 'undefined' && EZ_WORLDS\) return items\.concat\(ezwWaktSchedItems\(now\)\);\n  return items;\n\}\n?$/.test(own);
  const off = /if \(!w\.on\) return \[\];/.test(f);
  return { ok: SHELL_TYPES.indexOf(type) !== -1 && route && feed && off, why: 'type=' + type + ' route=' + route + ' feed=' + feed + ' off=' + off };
}
// B13: the bar steps aside while typing without lifting the send button from under a press. EzwBar draws its typing
// state from useEzwTypingHold, which holds while a pointer is down (pointerdown / pointerup / pointercancel on the
// window, only while live) and lets go 120 ms after, never later than 3 s after the field lets go.
function bTypingHold(src) {
  const bar = fnBody(src, 'EzwBar');
  const hold = fnBody(src, 'useEzwTypingHold');
  const uses = /const typingHeld = useEzwTypingHold\(typing\);/.test(bar) && /className=\{'ezw-bar' \+ \(typingHeld \? ' is-typing' : ''\)\}/.test(bar) && !/\(typing \? ' is-typing'/.test(bar);
  const listens = ['pointerdown', 'pointerup', 'pointercancel'].every((e) => hold.indexOf("window.addEventListener('" + e + "'") !== -1 && hold.indexOf("window.removeEventListener('" + e + "'") !== -1);
  const waits = /if \(pressed\.current && Date\.now\(\) - since < 3000\) \{ t = setTimeout\(wait, 40\); return; \}/.test(hold) && /t = setTimeout\(\(\) => setHold\(false\), 120\);/.test(hold);
  const css = /\.ezw-bar\.is-typing \{ display: none; \}/.test(read('tools/ez110/css/70-worlds.css'));
  return { ok: uses && listens && waits && css, why: 'uses=' + uses + ' listens=' + listens + ' waits=' + waits + ' css=' + css };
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
{
  const seams = zadOutside(SRC,true);
  ok('Z6 all ' + ZAD_SEAMS.length + ' new seams require both switches', seams.ok, seams.why);
  const unguarded = SRC.replace('EZ_WORLDS && EZ_ZAD ? <EzZadWirdReminders','EZ_ZAD ? <EzZadWirdReminders');
  ok('Z6 a seam with its worlds condition removed is detected', !zadOutside(unguarded,true).ok);
  ok('Z6 six helper-only door reads and one explicit Mushaf door obey both switches', zadDoorSeams(SRC));
  ok('Z6 an extra outside helper call is detected', !zadDoorSeams(SRC + "\nvoid ezZadDoorValue('asmaa','n');"));
  const early = SRC.replace('return EZ_WORLDS && EZ_ZAD && EZ_ZAD_DOOR','return EZ_WORLDS && EZ_ZAD_DOOR');
  ok('Z6 an early reader of the private door record is detected', !zadDoorSeams(early));
  const mushaf = SRC.replace("EZ_WORLDS && EZ_ZAD && screen === 'mushaf' && ezZadDoorValue","screen === 'mushaf' && ezZadDoorValue");
  ok('Z6 the Mushaf call must have its own explicit guard', !zadDoorSeams(mushaf));
  ok('Z10 the classic chat home keeps the one Mushaf opener; the Zad chat home is the greeting and opens nothing', zadOpeners(SRC));
  const wrongOrigin = SRC.replace("if (sg.id === 'mushaf') ezwNoteOpener('mushaf', 'chat');", "if (sg.id === 'mushaf') ezwNoteOpener('mushaf', 'home');");
  ok('Z10 the classic home loses its opener when the destination is changed', wrongOrigin !== SRC && !zadOpeners(wrongOrigin));
  const greetOpens = SRC.replace("<div ref={ref} className=\"ez-zad-greet\"", "<div ref={ref} onClick={()=>ezZadGo('mushaf')} className=\"ez-zad-greet\"");
  ok('Z10 a greeting that opens a section is detected', greetOpens !== SRC && !zadOpeners(greetOpens));
  { const r = zadForms(SRC); ok('Z11 the Zad line and the Zad circle are one state, negated: never both, never neither', r.ok, r.why); }
  const both = SRC.replace(' && input === \'\' ? <EzZadLine />', ' ? <EzZadLine />');
  ok('Z11 a line that stays while text is written is detected', both !== SRC && !zadForms(both).ok);
  ok('Z11 the chat shown again reads the field\'s focus again (a field hidden while focused gets no blur)', zadFocusAgain(SRC));
  { const stale = SRC.replace(' && document.activeElement !== inputElRef.current) setComposerFocused(false); }, [screen]);', ') {} }, [screen]);');
    ok('Z11 the focus left unread on the way back is detected', stale !== SRC && !zadFocusAgain(stale)); }
  ok('Z12 the chat keeps its bar under Zad while the field holds the focus', zadChatBar(SRC));
  ok('Z12 the bar stepping aside again under Zad is detected', !zadChatBar(SRC.replace('typing={!EZ_ZAD && composerFocused}', 'typing={composerFocused}')));
  ok('Z13 the depth control is drawn once under Zad: the answer head draws no row of three', zadOneDepth(SRC));
  ok('Z13 a second copy over the answer is detected', !zadOneDepth(SRC.replace('{pill && !EZ_ZAD ? (', '{pill ? (')));
  ok('Z14 the Zad bar: the main page (live\'s name), the Path, the pearl, Kunuz, the Mushaf -- each with its icon and key', zadBar(SRC), JSON.stringify(zadBarOf(SRC)));
  ok('Z14 the Library back in the Zad bar is detected', !zadBar(SRC.replace("{ k: 'mushaf', icon: 'book', key: 'module.mushaf' },", "{ k: 'lib', icon: 'books', key: 'ezw.w.lib' },")));
  ok('Z15 the Mushaf tab is its tile\'s own door on both screens, and the Library\'s tile holds the Mushaf\'s place in the grid', zadMushafDoor(SRC));
  ok('Z15 a Mushaf tab with a door of its own is detected', !zadMushafDoor(SRC.replace("if (k === 'mushaf') { if (onMushaf) { ezwMushafFrom(active); onMushaf(); } return; }", "if (k === 'mushaf') { ez110Go('mushaf'); return; }")));
  ok('Z15 the Mushaf tile left in the grid is detected', !zadMushafDoor(SRC.replace("['lib','ezw.w.lib','books',()=>{rememberMenuScroll();ezwSetWorld('lib');}]", "['mushaf','module.mushaf','book',v.onOpenMushaf]")));
}
{ const r = bOff(SRC); ok('B6 with the switch off nothing of the worlds is drawn (seams pinned at ' + SEAMS + ')', r.ok, r.why); }
{ const r = bKeys(SRC, LANGS); ok('B7 every worlds word is a dictionary key in ar, en and all ' + LANGS.length + ' language files', r.ok, r.why); }
{ const r = bCss(CSS, GEN); ok('B8 the worlds sheet is scoped (logo marks excepted) and generated into ez110.css', r.ok, r.why); }
{ const r = bTour(SRC); ok('B9 the tour is seven steps in order', r.ok, r.why); }
{ const r = bBack(SRC); ok('B10 the way back: the mushaf returns to its opener (addendum 1), a world root on the chat\'s entry gets its own (3.1), both answer as the base with the switch off', r.ok, r.why); }
{ const r = bWakt(SRC); ok('B12 the study-time reminder reaches the shell: a kind murabbi-shell rings (daily), a route the page opens, carried by the wird\'s own tier only while lit', r.ok, r.why); }
{ const r = bTypingHold(SRC); ok('B13 the bar steps aside while typing and stays away until a press ends, so the send button never moves under it', r.ok, r.why); }
const LIBHTML = read('library.html');
{ const r = bAdhkar(SRC); ok('B11 frames 12-13: the adhkar reader keeps every handler, the dhikr as text, the live regions, and item 99\'s closing block (the verse and its reference, nothing third)', r.ok, r.why); }
{ const r = bArbaeen(SRC); ok('B11 frames 29, 23: the Forty keeps its text, links and rules; one audio card, preload none, no autoplay, the cleaner only while CORS answers', r.ok, r.why); }
{ const r = bYahimmak(SRC); ok('B11 frames 22-25: the lesson keeps its cards, pages, notes, check and finish; the cleaner stays off its audio; nothing paid', r.ok, r.why); }
{ const r = bFeedback(SRC); ok('B11 frame 42: the feedback form is wrapped, the wrapper is the base shell with the switch off, and the confirmation reads the order\'s words only under the switch', r.ok, r.why); }
{ const r = bAsk(SRC, LIBHTML); ok('B11 frame 33: the page question goes through the B5 hook only, and the chat only fills and focuses the composer', r.ok, r.why); }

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
  const m10 = mut('<span className="ezw-ar-seal-ref">{A3G_SEAL_REF}</span>', '<span className="ezw-ar-seal-ref">{A3G_SEAL_REF}</span><button type="button" onClick={v.onBack}>x</button>');
  ok('M10 a third thing in the adhkar closing block -> B11 fails', !!m10 && !bAdhkar(m10).ok);
  const m15 = mut("out.push({ id: 'ezw-wakt:' + t, type: 'daily',", "out.push({ id: 'ezw-wakt:' + t, type: 'wird',");
  ok('M15 the study time sent as a kind the shell drops (wird) -> B12 fails', !!m15 && !bWakt(m15).ok);
  const m16 = mut('  if (typeof EZ_WORLDS !== \'undefined\' && EZ_WORLDS) return items.concat(ezwWaktSchedItems(now));\n', '');
  ok('M16 the study-time feed left out of the scheduler -> B12 fails', !!m16 && !bWakt(m16).ok);
  const m17 = mut("<nav className={'ezw-bar' + (typingHeld ? ' is-typing' : '')}", "<nav className={'ezw-bar' + (typing ? ' is-typing' : '')}");
  ok('M17 the bar back on the bare focus state (it returns as the press begins) -> B13 fails', !!m17 && !bTypingHold(m17).ok);
  const m18 = mut('      if (pressed.current && Date.now() - since < 3000) { t = setTimeout(wait, 40); return; }\n', '');
  ok('M18 the hold no longer waits for the press -> B13 fails', !!m18 && !bTypingHold(m18).ok);
  const m10b = SRC.replace('              </button>\n              {sealed ? (', '              </button>\n              {false ? (');
  ok('M10b the last card dropped from the closing -> B11 fails', m10b !== SRC && !bAdhkar(m10b).ok);
  const m11 = mut('<audio ref={ref} key={cors ? \'c\' : \'p\'} preload="none"', '<audio ref={ref} key={cors ? \'c\' : \'p\'} autoPlay preload="none"');
  ok('M11 the audio card plays by itself -> B11 fails', !!m11 && !bArbaeen(m11).ok);
  const m12 = mut('<p className="ezw-yh-ptext" data-ez-keep="1">{P.pages[p]}</p>', '<p className="ezw-yh-ptext">{P.pages[p]}</p>');
  ok('M12 a book page of the lesson opened to translation -> B11 fails', !!m12 && !bYahimmak(m12).ok);
  const m13 = mut('<EzwAudioCard key={clip.src} src={pub(clip.src)}', '<EzwAudioCard key={clip.src} cleaner src={pub(clip.src)}');
  ok('M13 the voice cleaner put on Yahimmak\'s audio -> B11 fails', !!m13 && !bYahimmak(m13).ok);
  const m14 = mut("    widgetChatFocusRef.current = true;\n  }, [prefillScreen]);", "    widgetChatFocusRef.current = true;\n    setTimeout(() => { const b = document.querySelector('[data-ezik-send]'); if (b) b.click(); }, 0);\n  }, [prefillScreen]);");
  ok('M14 the page question sent by itself -> B11 fails', !!m14 && !bAsk(m14, LIBHTML).ok);
}
console.log('\nworlds-bar: PASS=' + pass + ' FAIL=' + fail);
process.exit(fail ? 1 : 0);
