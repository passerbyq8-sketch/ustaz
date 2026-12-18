'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const app = read('app.jsx');

const checks = {
  F1() {
    for (const section of ['arbaeen', 'fatwa', 'lessons']) {
      assert.match(app, new RegExp("\\['" + section + "',[^\\n]+ezZadOpenMenuSection\\('" + section + "',v\\.onOpen"));
    }
    assert.match(app, /function ezZadOpenMenuSection\(screen, open\) \{\s+return \(\) => \{\s+EZ_ZAD_MENU_SECTION = screen;\s+open\(\)/);
    assert.match(app, /function ezZadBackToMenu\(screen, dest\) \{\s+if \(screen !== EZ_ZAD_MENU_SECTION \|\| dest !== 'home'\) return;\s+EZ_ZAD_MENU_SECTION = '';\s+ezwSetWorld\('day'\)/);
    const resolve = app.slice(app.indexOf('const resolveEzikBack ='), app.indexOf('const ezikBackDestination ='));
    assert.match(resolve, /if \(closeEzikNested\(\)\)[\s\S]+const dest = ezikBackDestination\(cur\)/);
    assert.match(resolve, /if \(EZ_ZAD\) ezZadBackToMenu\(cur, dest\)/);
    assert.match(app, /id: 'arbaeen',[^\n]+go: v\.onOpenArbaeen/);
    assert.match(app, /tab === 'fatwa'[^\n]+<FatwaScreen onBack=\{null\}/);
    assert.match(app, /tab === 'lessons'[^\n]+<LessonsScreen key=\{lsnKey\} onBack=\{ezikGoBack\}/);
  },
  F2() {
    const compass = app.slice(app.indexOf('function CompassSheet('), app.indexOf('\n}', app.indexOf('function CompassSheet(')));
    assert.match(compass, /<EzShell title=\{ezT\('c\.QIBLA_TITLE'\)\}/);
    assert.match(compass, /<QiblaPanel loc=\{loc\} onLoc=\{setLoc\} full/);
    assert.match(app, /<QiblaPanel loc=\{loc\} onLoc=\{setLoc\} \/>/);
  },
  F3() {
    const css = read('tools/ez110/css/71-zad.css');
    assert.match(css, /\.ez-zad-recordings \.ez-zad-audio > div > button \{[^}]*flex:none;white-space:nowrap;overflow-wrap:normal;/);
    assert.match(css, /\.ez-zad-recordings \.ez-zad-audio > div > span \{min-width:0;overflow-wrap:anywhere;/);
  },
  F4() {
    const vm = require('node:vm');
    const countCode = app.match(/function ezZadRoadLessonCount\(lessons, approved\) \{[\s\S]*?\n\}/)[0];
    const count = vm.runInNewContext(countCode + '\nezZadRoadLessonCount');
    assert.equal(count([{n: 2}, {n: 3}, {n: 4}], [1, 2, 2, 4, 99]), 2);
    assert.match(app, /const count=ezZadRoadLessonCount\(lessons,approved\)/);
    assert.match(app, /done:ezNum\(ezZadRoadLessonCount\(road.lessons,approved\)\),total:roadLessonTotal/);
    assert.match(app, /roadLessonTotal=ezT\(road\.lessons\.length > 10 \? 'yahimmak\.countMany'/);
    assert.match(app, /ezT\('yahimmak\.progress', \{ n: toArabicDigits\(done\.length\), m: toArabicDigits\(lessons\.length\)/);
  },
  F5() {
    const library = read('library.html');
    const formatter = library.match(/  function BT\(t, displayBookId\) \{[\s\S]+?\n  \}/)[0];
    const vm = require('node:vm');
    const title = vm.runInNewContext(formatter + '\nBT', { NM: String, D: String });
    assert.equal(title('(19) Title', 'FC-940166'), 'Title');
    assert.equal(title('025-Title', 'FC-940079'), 'Title');
    assert.equal(title('(\u0661\u0669) Title', 'other'), 'Title');
    assert.equal(title('Title (19) continuation', 'other'), 'Title (19) continuation');
    assert.equal(title('(19)Title', 'other'), '(19)Title');
    assert.equal(title('0025-Title', 'other'), '0025-Title');
    assert.equal(title('(19) Title', 'FC-940163'), '(19) Title');
    assert.equal(title('(19) Title'), '(19) Title');
    assert.match(library, /BT\(h\.title\) \+ ' · ' \+ where/);
    assert.match(library, /book: BT\(book\.title\), where:/);
  },
  F6() {
    const library = read('library.html');
    const row = library.match(/\.ezw-rdtools\{([^}]+)\}/)[1];
    assert.match(row, /display:flex;flex-wrap:wrap/);
    assert.doesNotMatch(row, /overflow-x|scrollbar/);
    assert.match(library, /ezwTools\.appendChild\(el\('button', \{ class: 'ibtn ezw-ask'/);
    assert.match(library, /slice\.call\(top\.children, 2\)\.forEach\(function \(b\) \{ ezwTools\.appendChild\(b\); \}\)/);
  },
  F7() {
    const home = app.slice(app.indexOf('function EzwHome('), app.indexOf('// ---- WORLDS, PART TWO'));
    assert.match(home, /React\.useLayoutEffect\(\(\) => \{\s+if \(!EZ_ZAD \|\| world !== 'day'\) return;\s+const scroll = scrollRef\.current;\s+const offset = EZ_ZAD_MENU_SCROLL;\s+EZ_ZAD_MENU_SCROLL = null;/);
    assert.match(home, /scroll\.scrollTop = offset \?\? 0;/);
    assert.match(home, /menu\.style\.minHeight = menu\.offsetHeight \+ 'px';[\s\S]+requestAnimationFrame\(\(\) => \{ menu\.style\.minHeight = ''; \}\)/);
    assert.match(read('tools/ez110/css/71-zad.css'), /\[data-ezw-world="day"\] > \.ezw-scroll \{overflow-anchor:none;\}/);
    assert.match(home, /if \(EZW_WORLD === 'day'\) EZ_ZAD_MENU_SCROLL = scroll\.scrollTop/);
    assert.match(home, /if \(releaseHeight\) \{\s+cancelAnimationFrame\(releaseHeight\)/);
    assert.match(app, /rememberMenuScroll\(\);ezwSetWorld\('lib'\)/);
    assert.match(app, /if \(EZ_ZAD && k === 'day'\) EZ_ZAD_MENU_SCROLL = null/);
  },
  F8() {
    assert.match(app, /\['sunan-day','sunan\.title','clock',v\.onOpenSunan\]/);
    assert.match(app, /<EzShell title=\{ezT\('sunan\.title'\)\}/);
    const fit = app.slice(app.indexOf('function ezZadFitNames('), app.indexOf('function ezZadFitTrackNames('));
    assert.match(fit, /sunnahText\.nodeValue = ezT\('ezw\.sunnah\.title'\);[\s\S]*?legacyHeights = legacy\.map[\s\S]*?finally \{[\s\S]*?sunnahText\.nodeValue = sunnahTitle;/);
    assert.match(fit, /if \(sunnah\) fitHeight\(sunnah, sameHeight \? target : legacyHeights\[legacy\.indexOf\(sunnah\)\]\);/);
    assert.match(fit, /size > 11;[\s\S]*?Math\.min\(2 \* parseFloat\(css\.lineHeight\), target - chrome\)/);
  },
};

function runFix1Checks(parts = Object.keys(checks)) {
  for (const part of parts) {
    checks[part]();
    console.log('FIX1 ' + part + ' PASS');
  }
}

if (require.main === module) runFix1Checks(process.argv.length > 2 ? process.argv.slice(2) : undefined);
module.exports = runFix1Checks;
