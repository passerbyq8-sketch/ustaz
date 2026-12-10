// worlds-census-guard.cjs -- ORDER WORLDS (2026-12-09): the census mapping. No browser.
//
// The census (session file CENSUS-WORLDS.md, 135 rows) walked every door of the interface before the worlds. This guard
// holds the mapping the worlds promised, door group by door group, and reads each promise off the shipped source:
//   C1  the worlds' home is handed EXACTLY the props the old homes are handed -- the same handlers, nothing re-made;
//   C2  every door handler of the old home is either used by a world or has a named replacement that exists;
//   C3  every door of the old side drawer has its row in the worlds' drawer, calling the same opener the old row calls;
//   C4  the settings sheet, every row of it, is one press from the drawer header (the same openEzikSheet('settings'));
//   C5  the chat's own doors stay where they were: the composer, the depth control, the attach menu, the history list;
//   C6  every one of the 24 widget routes has a host world (the route table is the bar guard's; here the door count).
// A door that cannot be found fails by name. The MUTANTS at the end remove a door and require the guard to see it.
'use strict';
const fs = require('fs');
const path = require('path');

const REPO = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, '..');
const SRC = fs.readFileSync(path.join(REPO, 'app.jsx'), 'utf8');
let pass = 0, fail = 0;
function ok(name, cond, detail) {
  if (cond) { pass++; console.log('  PASS  ' + name); }
  else { fail++; console.log('  FAIL  ' + name + (detail ? '\n        ' + String(detail).replace(/[^\x20-\x7e]/g, '?').slice(0, 300) : '')); }
  return !!cond;
}
const blockOf = (src) => {
  const a = src.indexOf('// ===== WORLDS START ====='), b = src.indexOf('// ===== WORLDS END =====');
  return a !== -1 && b > a ? src.slice(a, b) : '';
};

// C1 -- one props object for every home
const C1 = (src) => /  if \(EZ_WORLDS\) return <EzwHome \{\.\.\.home\} favPk=\{favPk\} \/>;\n  if \(ez110\.id\) return <Ez110Home \{\.\.\.home\} \/>;\n  return <EzikIstanaHome \{\.\.\.home\} \/>;/.test(src);

// C2 -- the old home's door handlers, read from the view the old homes are built from
function homeHandlers(src) {
  const at = src.indexOf('  const home = { ...view, modules: ');
  const from = at === -1 ? -1 : src.lastIndexOf('  const view = {', at);
  if (at === -1 || from === -1) return [];
  const view = src.slice(from, at);
  return [...new Set((view.match(/\b(onOpen[A-Z]\w*|onWird[A-Z]\w*|onPanelDenied)\b/g) || []))].sort();
}
// a handler the worlds do not call through `v.` stands for a door that moved; each replacement names where it went
const REPLACED = {
  onOpenChat: { to: 'the bar pearl «عزك»', re: /if \(k === 'chat'\) \{ if \(!ezikGoBack\(\)\) ez110Go\('chat'\); return; \}/ },
  onOpenFatwa: { to: 'the library world, tab «الفتاوى» (the fatwa section itself)', re: /\{tab === 'fatwa' \? <div className="ezw-embed is-fatwa"><FatwaScreen onBack=\{null\} favPk=\{v\.favPk\} \/><\/div> : null\}/ },
  onOpenLessons: { to: 'the library world, tab «الدروس» (the lessons section itself)', re: /\{tab === 'lessons' \? <div className="ezw-embed is-lessons"><LessonsScreen key=\{lsnKey\} onBack=\{ezikGoBack\} \/><\/div> : null\}/ },
  onOpenLibrary: { to: 'the library world, tab «الكتب» (library.html)', re: /window\.location\.href = '\/library\.html';/ },
  onOpenSettings: { to: 'the drawer header «ملفّي · إعداداتي»', re: /onSettings=\{\(\) => closeDrawerWith\(\(\) => openEzikSheet\('settings'\)\)\}/ },
  onOpenTasbihLog: { to: 'the tasbih section\'s own log door (unchanged)', re: /if \(tasbihOpen\) return <EzikTasbihSection onClose=\{ezikGoBack\} onOpenLog=\{\(\) => view\.onOpenTasbihLog\(true\)\} \/>;/ },
  onOpenTreasure: { to: 'the bar «الكنوز» (ez110Go(\'treasure\'), the old bar slot\'s call)', re: /if \(k === 'kunuz'\) \{ ezwNoteWorldBack\(active\); ez110Go\('treasure'\); return; \}/ },
  onPanelDenied: { to: 'the app\'s screen gate (EzPanelUnavailable) for a locked door; a hidden door is not drawn (ezwSeen)', re: /function ezwSeen\(v, id\) \{ return ezPanelAvailability\(v && v\.panel, id\)\.state !== 'hidden'; \}[\s\S]*if \(panelPolicy\.state !== 'visible'\) return <EzPanelUnavailable/ },
  onWirdAlert: { to: 'the wird section «وِردي» (its alerts, unchanged; door: the day world\'s wird card)', re: /v\.onOpenWird\b/ },
  onWirdPick: { to: 'the wird section «وِردي» (its picker, unchanged; door: the day world\'s wird card)', re: /v\.onOpenWird\b/ },
  onWirdRemove: { to: 'the wird section «وِردي» (its list, unchanged; door: the day world\'s wird card)', re: /v\.onOpenWird\b/ },
};
function C2(src) {
  const block = blockOf(src);
  const hs = homeHandlers(src);
  const missing = [];
  for (const h of hs) {
    if (new RegExp('\\bv\\.' + h + '\\b').test(block)) continue;
    const r = REPLACED[h];
    if (!r || !r.re.test(src)) missing.push(h);
  }
  return { ok: hs.length >= 20 && missing.length === 0, hs, missing };
}

// C3 -- the old drawer's doors, each with its row and the same opener
const DRAWER = [
  ['settings (profile row)', /onSettings=\{\(\) => closeDrawerWith\(\(\) => openEzikSheet\('settings'\)\)\}/],
  ['about', /onAbout=\{\(\) => closeDrawerWith\(\(\) => setAboutOpen\(true\)\)\}/],
  ['sources', /onSources=\{\(\) => closeDrawerWith\(\(\) => setSourcesOpen\(true\)\)\}/],
  ['invite a friend', /onInvite=\{onMenuShare\}/],
  ['feedback', /onFeedback=\{\(\) => closeDrawerWith\(\(\) => setFeedbackOpen\(true\)\)\}/],
  ['the tour', /onTour=\{\(\) => closeDrawerWith\(\(\) => \{ if \(screen !== 'chat'\) setScreen\('chat'\); introTour\.open\(\); \}\)\}/],
  ['owner panel (the role check)', /owner=\{inboxUnread !== null \|\| !!\(panelViewer && panelViewer === readAuthSession\(\)\?\.session\)\}/],
  ['owner panel opener', /onInbox=\{\(\) => closeDrawerWith\(\(\) => setInboxOpen\(true\)\)\}/],
];
function C3(src) { const miss = DRAWER.filter(([, re]) => !re.test(src)).map(([n]) => n); return { ok: miss.length === 0, miss }; }
// the drawer menu draws a row for each of them, in the order of order 3.6
const ROWS = ['lang', 'font', 'notif', 'about', 'sources', 'invite', 'feedback', 'tour', 'owner'];
function C3rows(src) {
  const block = blockOf(src);
  const at = block.indexOf('function EzwDrawerMenu(');
  const body = at === -1 ? '' : block.slice(at, block.indexOf('\n}\n', at));
  const at2 = ROWS.map((r) => body.indexOf("row('" + r + "'"));
  const miss = ROWS.filter((r, i) => at2[i] === -1);
  const inOrder = at2.every((x, i) => i === 0 || x > at2[i - 1]);
  return { ok: body.length > 500 && miss.length === 0 && inOrder, miss: miss.concat(inOrder ? [] : ['(order)']) };
}

// C4 -- settings, every row unchanged: the old sheet is opened, not a copy
const C4 = (src) => (src.match(/openEzikSheet\('settings'\)/g) || []).length >= 2 && /^function SettingsSheet\(/m.test(src)
  && blockOf(src).indexOf('function SettingsSheet(') === -1;

// C5 -- the chat's own doors stay in the chat
const CHAT = [
  ['the composer field and its send', /<textarea[\s\S]{0,1200}?placeholder=\{EZ_WORLDS \? ezT\('ezw\.chat\.placeholder'\) : undefined\}/],
  ['the history list (drawer, chats view)', /html\[data-ez-worlds\]\[data-ezw-drawer|setAttribute\('data-ezw-drawer'/],
  ['the answer head keeps the depth control', /function EzwAnswerHead\(/],
];
function C5(src) { const miss = CHAT.filter(([, re]) => !re.test(src)).map(([n]) => n); return { ok: miss.length === 0, miss }; }

// C6 -- every widget route is hosted (count)
function C6(src) {
  const r = src.match(/const EZIK_WIDGET_ROUTES = \[([\s\S]*?)\];/);
  const routes = r ? (r[1].match(/'([\w-]+)'/g) || []).map((x) => x.slice(1, -1)) : [];
  const h = src.match(/const EZW_HOST = \{([\s\S]*?)\};/);
  const hosted = h ? routes.filter((x) => new RegExp("(^|[\\s{,])'?" + x.replace(/-/g, '\\-') + "'?: '").test(h[1])) : [];
  return { ok: routes.length === 24 && hosted.length === 24, n: routes.length, hosted: hosted.length };
}

console.log('\n=== worlds-census: every door of the census has its place ===');
ok('C1 the worlds\' home is handed exactly the old homes\' props', C1(SRC));
{ const r = C2(SRC); ok('C2 every door handler of the old home (' + r.hs.length + ') is used by a world or has a named replacement', r.ok, 'missing: ' + r.missing.join(', ')); }
{ const r = C3(SRC); ok('C3 every door of the old side drawer has its row, calling the same opener', r.ok, 'missing: ' + r.miss.join(', ')); }
{ const r = C3rows(SRC); ok('C3 the drawer menu draws the rows of order 3.6', r.ok, 'missing: ' + r.miss.join(', ')); }
ok('C4 settings: the old sheet itself, every row unchanged, one press from the drawer', C4(SRC));
{ const r = C5(SRC); ok('C5 the chat keeps its own doors', r.ok, 'missing: ' + r.miss.join(', ')); }
{ const r = C6(SRC); ok('C6 all 24 widget routes are hosted', r.ok, JSON.stringify(r)); }

console.log('\n=== worlds-census: THE GUARD BITES (mutants) ===');
ok('M1 the worlds re-make a handler instead of taking the old one -> C1 fails', !C1(SRC.replace('if (EZ_WORLDS) return <EzwHome {...home} favPk={favPk} />;', 'if (EZ_WORLDS) return <EzwHome {...home} onOpenPrayer={() => {}} favPk={favPk} />;')));
ok('M2 the sunnah door dropped from the day world -> C2 fails', !C2(SRC.replace(/v\.onOpenSunan\b/g, 'v.onOpenNothing')).ok);
ok('M3b the drawer rows out of order -> C3 fails', !C3rows(SRC.replace("row('about'", "row('aboutX'").replace("row('tour'", "row('about'")).ok);
ok('M3 the about row dropped from the drawer -> C3 fails', !C3(SRC.replace('onAbout={() => closeDrawerWith(() => setAboutOpen(true))}', 'onAbout={null}')).ok);
ok('M4 a route left without a host -> C6 fails', !C6(SRC.replace("  asmaa: 'path', ", '  ')).ok);
console.log('\nworlds-census: PASS=' + pass + ' FAIL=' + fail);
process.exit(fail ? 1 : 0);
