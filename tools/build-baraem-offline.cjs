#!/usr/bin/env node
// build-baraem-offline.cjs [--check] [--dry] [--report] [--root <dir>] [--section <dir>] [--out <file>]
// The children's section's offline index (baraem/offline-index.json), made from the tree and never typed: every piece a
// reader can keep on the device (the core; each section of the tree; each shown story; each shown shelf as the list of its
// stories; everything) with its files: the address exactly as the page asks for it (path and query), the bytes, the sha256.
//
// Where each list comes from:
//   - the section's tag, the scripts a screen needs and the doors' lessons: read out of baraem/baraem.js (B.V, B.FILES, B.DOORS);
//   - the tree's order: FRUITS in baraem/screens.js;
//   - a section's clips: every clip id that the section's own node of content.json or add.json names (a deep scan for strings
//     and keys that are ids of audio/AUDIO-MANIFEST.json), in both voices, plus the few families the code names by itself;
//   - a section's pictures: the names its node gives, plus the names its code builds (the PICS rules below);
//   - a story: its pack (STORY.json, art.json), the pictures the pack names, the clips of its parts and of its lesson in both
//     voices. A story is shown when its shelf and its own entry are not hidden in content.json AND stories/index.json lists it;
//     a hidden story, a held story and the hidden shelf are in no piece;
//   - a story's recitation (order KIDS11, V1): the reciter's files of its verse cards and of its end verse, on the reciter's own
//     host. Their sha256 cannot be known here (the files are not this site's and are never fetched by a build), so such a row is
//     [address, bytes, ''] with the bytes the host answered to a HEAD request (tools/baraem-recite-sizes.json, made by a session
//     tool, never typed); the page checks the size when it downloads the file. A story that names a verse the data file lacks,
//     or a reciter folder other than the one measured, fails the build.
// The bytes and the sha256 are those the SITE serves, which is the checkout its host makes and not always this machine's working
// copy: a text file is stored with LF line ends and is served so, and a file whose .gitattributes line says eol=crlf
// (baraem/index.html) is served with CRLF. Measured on 2026-12-26 against the live files of 42619c86 (order KIDS11, O2).
//   - the little memorizer (ORDER KIDS14, H2): its own screens' pictures and clips are the piece sec.hafiz (in "everything", not
//     a row of the sheet's sections). Its thirty parts are pieces of their own, outside "everything": for each part every file
//     of the reciter's host that the memorizer asks while a child learns it (the teacher's folder, B.TEACHER, and the lead-in read
//     before a unit) and while he is tested on it (the app's reciter, B.RECITER: the test that opens part n asks part n+1, so a
//     part's test files are that part's own verses). The verses of a part come from the app's tables by the memorizer's own rule
//     (hafiz.js: units(n); this file fails when that rule's text changes), the bytes from tools/baraem-hafiz-sizes.json (HEAD
//     answers, made by a session tool). The lists do not ride in the main index: they are written to baraem/offline-hafiz.json,
//     read by the page only when a part is kept, asked for or deleted; the main index carries that file's own row and each
//     part's count and bytes. A file the host does not have (size 0 in the data file) is in no list.
// --check builds the index again and fails when the file in the tree differs (a gate: the index must match the tree); it runs
// in npm run verify:build, and npm run build:app writes the index.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const argv = process.argv.slice(2), arg = k => { const i = argv.indexOf(k); return i < 0 ? null : argv[i + 1]; };
// --section <dir>: another copy of the section (a played landing on a local server); the app's own files are still read under the root,
// and that copy's bytes are taken as they lie (it is not the site's checkout).
const ROOT = path.resolve(arg('--root') || path.join(__dirname, '..')), COPY = !!arg('--section'), BR = path.resolve(arg('--section') || path.join(ROOT, 'baraem')), OUT = arg('--out') || path.join(BR, 'offline-index.json'), HOUT = path.join(path.dirname(OUT), 'offline-hafiz.json');
const abs = rel => rel.indexOf('baraem/') === 0 ? path.join(BR, rel.slice(7)) : path.join(ROOT, rel);
const read = f => fs.readFileSync(f, 'utf8'), json = f => JSON.parse(read(f));
const fail = m => { console.error('offline index: ' + m); process.exit(1); };
// ---- the bytes the site serves for a file of the tree
const TEXTY = /\.(html|css|js|cjs|json|svg|txt|md)$/i; let crlfSet = null;
function crlfNamed() {   // the text files of the section whose .gitattributes line says eol=crlf (asked of git once; outside a git tree: none)
  if (crlfSet) return crlfSet; crlfSet = new Set();
  try { const names = []; (function walk(d) { fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (TEXTY.test(e.name)) names.push(path.relative(ROOT, p).replace(/\\/g, '/')); }); })(BR);
    const out = require('child_process').execFileSync('git', ['--no-pager', 'check-attr', 'eol', '--stdin'], { cwd: ROOT, input: names.join('\n') + '\n', encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'], maxBuffer: 1 << 24 });
    out.split('\n').forEach(l => { const m = /^(.*): eol: crlf$/.exec(l.trim()); if (m) crlfSet.add(m[1]); }); crlfSet.git = true;
  } catch (e) { crlfSet.git = false; }
  return crlfSet;
}
const servedCache = {};
function served(f) {   // f: an absolute path under ROOT
  if (servedCache[f]) return servedCache[f];
  let b = fs.readFileSync(f); const rel = path.relative(ROOT, f).replace(/\\/g, '/');
  if (COPY && f.indexOf(BR) === 0) return (servedCache[f] = { bytes: b.length, sha: crypto.createHash('sha256').update(b).digest('hex') });
  if (TEXTY.test(rel) && b.indexOf(13) >= 0) { const set = crlfNamed();
    if (set.git) { const lf = Buffer.from(b.toString('latin1').replace(/\r\n/g, '\n'), 'latin1'); b = set.has(rel) ? Buffer.from(lf.toString('latin1').replace(/\n/g, '\r\n'), 'latin1') : lf; } }
  else if (TEXTY.test(rel) && crlfNamed().has(rel)) b = Buffer.from(b.toString('latin1').replace(/\n/g, '\r\n'), 'latin1');
  return (servedCache[f] = { bytes: b.length, sha: crypto.createHash('sha256').update(b).digest('hex') });
}
const sha = f => served(f).sha;

// ---- read out of the section's own code
const baraemJs = read(path.join(BR, 'baraem.js')), screensJs = read(path.join(BR, 'screens.js')), storyJs = read(path.join(BR, 'story.js')), css = read(path.join(BR, 'baraem.css')), html = read(path.join(BR, 'index.html'));
const TAG = (/B\.V = '([^']+)'/.exec(baraemJs) || fail('no B.V in baraem.js'))[1];
// the two tables are read as text (names only), never run as code
const doorsText = (/B\.DOORS = \{([^;]*)\};/.exec(baraemJs) || fail('no B.DOORS in baraem.js'))[1], DOORS = {};
doorsText.replace(/(\w+): \[([^\]]*)\]/g, (m, d, list) => { DOORS[d] = (list.match(/'[a-z]+'/g) || []).map(x => x.slice(1, -1)); return m; });
if (!DOORS.salah || !DOORS.durus) fail('B.DOORS has no salah or durus');
const fruitsText = (/var FRUITS = \[([\s\S]*?)\];/.exec(screensJs) || fail('no FRUITS in screens.js'))[1], FRUITS = (fruitsText.match(/\{ k: '[a-z]+'/g) || []).map(x => /'([a-z]+)'/.exec(x)[1]);
if (!FRUITS.length) fail('FRUITS is empty');
// ORDER KIDS18, N1: a section the content file holds back (sectionsHeld) is in the tree and in no piece: none of its files, its pictures or its code is listed
const HELD = new Set(json(path.join(BR, 'content.json')).sectionsHeld || []), SR_OFF = HELD.has('seerah'), heldFile = f => SR_OFF && f === 'seerah.js';
const content = json(path.join(BR, 'content.json')), add = json(path.join(BR, 'add.json')), manifest = json(path.join(BR, 'audio', 'AUDIO-MANIFEST.json')), packsIndex = json(path.join(BR, 'stories', 'index.json'));

// ---- the files table: one row for each address, [address, bytes, sha256]; a reciter's file: [address, bytes, '']
const files = [], at = {};
const RECITER = (/B\.RECITER = '([^']+)'/.exec(baraemJs) || fail('no B.RECITER in baraem.js'))[1], reciteData = json(path.join(ROOT, 'tools', 'baraem-recite-sizes.json'));
if (reciteData.base !== RECITER) fail('tools/baraem-recite-sizes.json was measured for ' + reciteData.base + ', and the page recites from ' + RECITER);
const p3 = n => ('00' + n).slice(-3);
function recite(surah, ayah) {   // the row of one verse's recitation file
  const name = p3(surah) + p3(ayah), d = reciteData.files[name], url = RECITER + name + '.mp3';
  if (!d || !(d[0] > 0)) fail('a shown story names verse ' + surah + ':' + ayah + ' and tools/baraem-recite-sizes.json has no size for ' + name + '.mp3');
  if (at[url] == null) { at[url] = files.length; files.push([url, d[0], '']); }
  return at[url];
}
function file(url, rel) {   // rel: the file's path under the repository root
  if (at[url] != null) return at[url];
  const f = abs(rel); if (!fs.existsSync(f)) fail('a file the section asks for is not in the tree: ' + rel);
  at[url] = files.length; files.push([url, served(f).bytes, sha(f)]); return at[url];
}
const v = '?v=' + TAG;
const own = rel => file('/baraem/' + rel + v, 'baraem/' + rel);                       // code, data, pictures: ?v=<the tag>
const img = name => { if (!fs.existsSync(path.join(BR, 'img', name + '.webp'))) fail('no picture img/' + name + '.webp'); return own('img/' + name + '.webp'); };
const imgNames = fs.readdirSync(path.join(BR, 'img')).filter(f => /\.webp$/.test(f)).map(f => f.replace(/\.webp$/, ''));
const imgSet = new Set(imgNames), imgs = re => imgNames.filter(n => re.test(n)).map(img);
// clips: audio/<voice>/<file>?v=<the first 12 of the clip's sha256>, as the page builds it from the manifest
const clipRows = {}, srAudio = SR_OFF ? { clips: [] } : json(path.join(BR, 'seerah', 'audio.json'));   // ORDER KIDS18: the seerah's clips have a list of their own
(manifest.clips || []).concat(srAudio.clips).forEach(r => { (clipRows[r.id] = clipRows[r.id] || []).push(r); });
const clipIds = new Set(Object.keys(clipRows));
function clip(id) {
  if (!clipRows[id]) fail('no clip ' + id + ' in the manifest');
  return clipRows[id].map(r => { const rel = 'baraem/audio/' + r.file, f = abs(rel);
    if (!fs.existsSync(f)) fail('the manifest names a clip that is not in the tree: ' + r.file);
    if (sha(f).toUpperCase() !== String(r.sha256).toUpperCase()) fail('the manifest sha256 of ' + r.file + ' is not the file\'s');
    return file('/baraem/audio/' + r.file + '?v=' + String(r.sha256).slice(0, 12).toLowerCase(), rel); });
}
const clips = re => [...clipIds].filter(id => re.test(id)).reduce((a, id) => a.concat(clip(id)), []);
// a deep scan of a data node: every string or key that is a clip id, every string that is a picture's name
function scan(node, hit) { if (typeof node === 'string') hit(node); else if (Array.isArray(node)) node.forEach(x => scan(x, hit)); else if (node && typeof node === 'object') Object.keys(node).forEach(k => { hit(k); scan(node[k], hit); }); }
function fromNode(node) { const out = []; scan(node, s => { if (clipIds.has(s)) out.push(...clip(s)); if (imgSet.has(s)) out.push(img(s)); }); return out; }
const uniq = a => [...new Set(a)].sort((x, y) => x - y);

// ---- the stories that are shown
const inIndex = new Set((packsIndex.packs || []).map(p => p.id)), shelves = {}, shown = [];
((content.stories || {}).shelves || []).forEach(sh => { if (!sh || sh.hidden) return; const ids = (sh.stories || []).filter(s => s && !s.hidden && inIndex.has(s.id)).map(s => s.id); if (ids.length) { shelves[sh.key] = { title: sh.titleKey, stories: ids }; shown.push(...ids); } });
// the first story's scenes are drawn by the page from pictures of img/: their names are in story.js (SCENES)
const sceneBlock = (/var SCENES = \{([\s\S]*?)\n  \};/.exec(storyJs) || ['', ''])[1], yunusPics = []; sceneBlock.replace(/pics: \[([^\]]*)\]/g, (m, a) => { a.replace(/'([^']+)'/g, (m2, n) => { yunusPics.push(n); return m2; }); return m; });
(sceneBlock.match(/B\.img\('([^']+)'\)/g) || []).forEach(m => yunusPics.push(/'([^']+)'/.exec(m)[1]));
function story(id) {
  const dir = 'stories/' + id + '/', pack = json(path.join(BR, dir, 'STORY.json')), out = [own(dir + 'STORY.json')];
  if (pack.scenes === 'yunus') yunusPics.forEach(n => out.push(img(n)));
  else { const art = json(path.join(BR, dir, 'art.json')); out.push(own(dir + 'art.json'));
    (function w(o) { if (Array.isArray(o)) o.forEach(w); else if (o && typeof o === 'object') Object.keys(o).forEach(k => { if ((k === 'pic' || k === 'src' || k === 'img') && typeof o[k] === 'string') out.push(o[k].indexOf('img:') === 0 ? img(o[k].slice(4)) : own(dir + o[k] + '.webp')); else w(o[k]); }); })(art); }
  (pack.segments || []).forEach(seg => out.push(...clip((pack.clipIds && pack.clipIds[seg.id]) || ('st.' + id + '.' + seg.id))));
  if (clipIds.has('st.' + id + '.lesson')) out.push(...clip('st.' + id + '.lesson'));
  (pack.hadithCards || []).forEach(m => out.push(...clip(m.clip)));   // a hadith card the companion reads (the story of Yusuf)
  // the recitation: the verses of its verse cards and of its end verse (a pack with no endVerse of its own ends with its first card's verses)
  const verses = m => { if (m && typeof m.surah === 'number' && typeof m.ayahFrom === 'number') for (let a = m.ayahFrom; a <= (typeof m.ayahTo === 'number' ? m.ayahTo : m.ayahFrom); a++) out.push(recite(m.surah, a)); };
  (pack.quranMoments || []).forEach(verses); if (pack.endVerse) verses(pack.endVerse);
  return uniq(out);
}

// ---- the core: what opens the section and reaches the tree, the parents' corner, the shelves with their covers, and the
// app's own files the section reads (kept so that the page can read them when the app's own store has lost them)
const core = [file('/baraem/', 'baraem/index.html'), own('baraem.css')];
fs.readdirSync(BR).filter(f => /\.js$/.test(f) && !heldFile(f)).sort().forEach(f => core.push(own(f)));
['content.json', 'add.json', 'asma-lessons.json', 'audio/AUDIO-MANIFEST.json', 'audio/marks.json', 'stories/index.json'].concat(SR_OFF ? [] : ['seerah/index.json', 'seerah/audio.json']).forEach(f => core.push(own(f)));   // asma-lessons.json (order KIDS13): which Names have a lesson, so a Name's card knows it with no network
(css.match(/url\('(\/[^')]+)'\)/g) || []).forEach(m => { const u = /'([^']+)'/.exec(m)[1]; core.push(file(u, u.replace(/^\//, '').replace(/\?.*$/, ''))); });
(html.match(/href="(\/[^"]+\.(?:png|woff2)[^"]*)"/g) || []).forEach(m => { const u = /"([^"]+)"/.exec(m)[1]; core.push(file(u, u.replace(/^\//, '').replace(/\?.*$/, ''))); });
['/adhkar.json', '/adhkar-split-27.json', '/quran-uthmani.json', '/mushaf-lab/data/tables.json'].forEach(u => core.push(file(u, u.slice(1))));
const CORE_PICS = [/^entry$/, /^home$/, /^comp-/, /^face-/, SR_OFF ? /^fruit-[1-8]$/ : /^fruit-\d+$/, /^timeup$/, /^stories$/, /^tree-\d+$/, /^star(-pale)?$/].concat(SR_OFF ? [] : [/^leaves9$/, /^sr-land\d$/]);
CORE_PICS.forEach(re => { const got = imgs(re); if (!got.length) fail('a core picture rule matches nothing: ' + re); core.push(...got); });
shown.forEach(id => core.push(own('stories/' + id + '/cover.webp')));
const NAME_CLIP = /^w\.greet\.(?!generic$)/;   // ORDER KIDS16, N1: a greeting that says a name. It is in no piece (the page keeps the block of its own child beside the pieces, offline.js keepBlock)
[/^w\.(?!greet\.)/, /^w\.greet\.generic$/, /^sec\./, /^fb\./, /^t\./].forEach(re => { const got = clips(re); if (!got.length) fail('a core clip rule matches nothing: ' + re); core.push(...got); });
const coreSet = new Set(core);

// ---- the sections of the tree (the memorizer is not one: its recitation is another host's, see the report of order KIDS11)
const lessons = d => (DOORS[d] || []).filter(k => (add.lessons || {})[k]);
// the Names' lessons (order KIDS13): a group of its own. It holds every lesson of asma-lessons.json (that file lists only lessons that are whole)
// with its clips in both voices, its pictures, its game's pictures and its verse's recitation, and the Names' own files too, so that keeping
// the group alone is enough to reach a lesson (the Names screen, the Name's card) and to play it with no network.
const asmaLessons = json(path.join(BR, 'asma-lessons.json'));
// ORDER KIDS17, O2: a Name's new story: every line with its clip and its picture, the card in its middle, the hadith's clip, the game's clips. A verse or a hadith
// that stands twice in one story is one file. A story has a verse, a hadith or both.
function wholeStory(l, need) {
  if (!l.segs.length || !(l.pics || []).length) fail('story ' + l.id + ' has no line or no picture');
  const pics = new Set(l.pics); l.pics.forEach(img);
  l.segs.forEach(s => { need(s.id); if (!s.text || !s.title || !pics.has(s.pic)) fail('story ' + l.id + ': the line ' + s.id + ' lacks its words, its title or its picture'); });
  if (l.hadith) { need(l.hadith.id); if (!l.hadith.opening || !l.hadith.text || !l.hadith.source) fail('story ' + l.id + ': its hadith lacks its opening, its words or its source'); }
  if (!l.mid || !(l.mid.after >= 1 && l.mid.after <= l.segs.length) || !(l.mid.card === 'verse' ? l.verse : l.mid.card === 'hadith' && l.hadith)) fail('story ' + l.id + ' names no card for its middle');
  [l.g, l.w].concat(l.e ? [l.e] : []).forEach(c => { if (!c || !c.text) fail('story ' + l.id + ' lacks a line of its game'); need(c.id); });
}
const versesOf = l => { const out = []; if (l.verse) for (let a = l.verse.ayahFrom; a <= (typeof l.verse.ayahTo === 'number' ? l.verse.ayahTo : l.verse.ayahFrom); a++) out.push(recite(l.verse.surah, a)); return out; };
(asmaLessons.lessons || []).forEach(l => {   // a lesson that is not whole fails the build: it belongs in no piece and so not in that file
  const need = id => { if (clip(id).length < 2) fail('lesson ' + l.id + ': clip ' + id + ' is not there in both voices'); };
  need(l.id); if (l.segs) wholeStory(l, need);
  else { need(asmaLessons.bridge.id); (l.clips || []).forEach(c => need(c.id)); if (!(l.pics || []).length || l.pics.length !== 2) fail('lesson ' + l.id + ' has not two pictures'); l.pics.forEach(img); }
  scan(l.game, s => { if (/^(at|m)-[a-z-]+$/.test(s)) img(s); });
  if (!l.verse ? !l.segs : typeof l.verse.surah !== 'number') fail('lesson ' + l.id + ' names no verse'); });
// ORDER KIDS15, O1: the group's lessons one by one, each with the rows it needs beyond the core: what the page reads to know that one lesson is kept although the
// group is not whole, and which files are of a lesson this device never had (a landing's move does not ask for those)
const LESSON_ITEMS = () => { const out = {}; (asmaLessons.lessons || []).forEach(l => { const rows = fromNode(l).concat(versesOf(l)); out[l.n] = uniq(rows).filter(i => !coreSet.has(i)); }); return out; };
const SECTIONS = {
  // ORDER KIDS14, H2: the little memorizer's own screens (the sky, the nodes, the lock, its companion's lines). unlisted: it is no row
  // of the sheet's sections; it is part of "everything" and is taken along with any part of the memorizer.
  hafiz: { title: 'home.hafiz', nodes: [content.hafiz], pics: [/^hafiz$/, /^lock$/, /^node-(locked|open)$/], clips: [], unlisted: true },
  alessons: { title: 'asma.lesson.group', nodes: [add.asma, asmaLessons], pics: [/^adhkar$/], clips: [], verses: (asmaLessons.lessons || []).map(l => l.verse).filter(Boolean) },
  asma: { title: 'home.asma', nodes: [add.asma], pics: [/^adhkar$/], clips: [] },
  adhkar: { title: 'home.adhkar', nodes: [content.adhkar], pics: [/^adhkar$/, /^door-/, /^c\d+$/], clips: [/^a\./] },
  prayer: { title: 'home.prayer', nodes: [content.prayer].concat(lessons('salah').map(k => add.lessons[k])), pics: [/^games$/, /^stage$/, /^mat$/].concat(DOORS.salah.map(k => new RegExp('^ls-cv-' + k + '$'))), clips: [] },
  durus: { title: 'home.durus', nodes: lessons('durus').map(k => add.lessons[k]), pics: [/^games$/].concat(DOORS.durus.map(k => new RegExp('^ls-cv-' + k + '$'))), clips: [] },
  games: { title: 'home.games', nodes: [content.games, content.adhkar], pics: [/^games$/, /^gm-/, /^g-wu/, /^m-/, /^c\d+$/], clips: [/^g\./] },
  garden: { title: 'home.garden', nodes: [content.garden], pics: [/^garden-bg$/, /^sapling$/], clips: [] },
  yawmi: { title: 'home.yawmi', nodes: [add.daily], pics: [/^garden-bg$/], clips: [] }   // its screen stands on the garden's background (more.js); found by the drift walk
};
const pieces = {}, order = FRUITS.filter(k => SECTIONS[k]).concat(Object.keys(SECTIONS).filter(k => FRUITS.indexOf(k) < 0));
{ const i = order.indexOf('alessons'); if (i >= 0 && order.indexOf('asma') >= 0) { order.splice(i, 1); order.splice(order.indexOf('asma') + 1, 0, 'alessons'); } }   // in the parents' sheet the lessons' row stands under the Names' row
const piece = (key, list, extra) => { const own2 = uniq(list).filter(i => !coreSet.has(i)); pieces[key] = Object.assign({ files: own2, bytes: own2.reduce((a, i) => a + files[i][1], 0) }, extra || {}); };
pieces.core = { files: uniq(core), bytes: uniq(core).reduce((a, i) => a + files[i][1], 0) };
order.forEach(k => { const S = SECTIONS[k], list = []; if (!content.copy[S.title]) fail('no title ' + S.title + ' for section ' + k);
  S.nodes.forEach(n => { if (!n) fail('section ' + k + ' names a data node that is not there'); list.push(...fromNode(n)); });
  S.pics.forEach(re => { const got = imgs(re); if (!got.length) fail('a picture rule of ' + k + ' matches nothing: ' + re); list.push(...got); });
  S.clips.forEach(re => { const got = clips(re); if (!got.length) fail('a clip rule of ' + k + ' matches nothing: ' + re); list.push(...got); });
  (S.verses || []).forEach(m => { for (let a = m.ayahFrom; a <= (typeof m.ayahTo === 'number' ? m.ayahTo : m.ayahFrom); a++) list.push(recite(m.surah, a)); });   // the reciter's files of a group's verses, as a story's
  piece('sec.' + k, list, { title: S.title }); });
if (pieces['sec.alessons']) { const P = pieces['sec.alessons'], mine = new Set(P.files); P.items = LESSON_ITEMS(); Object.keys(P.items).forEach(n => { if (!P.items[n].length || !P.items[n].every(i => mine.has(i))) fail('lesson ' + n + ' names a file its group does not list'); }); }
shown.forEach(id => piece('st.' + id, story(id)));
// ---- the seerah (ORDER KIDS18, O3): a piece for each chapter that has a whole story (seerah/index.json says which are whole: open 1), taken only when a parent
// asks for it: apart, so it is in no "everything". A chapter's piece: each whole story with its pack, its pictures, its clips in both
// voices and its verses' recitation. items: the stories one by one, so that one of them opens with no network although a landing added others to its chapter,
// and so that a landing's move does not ask for the new ones by itself. A story said to be whole that is not fails the build.
const seerah = json(path.join(BR, 'seerah', 'index.json')), srEnds = ((/B\.SR_ENDS = \[([\d, ]+)\]/.exec(baraemJs) || fail('no B.SR_ENDS in baraem.js'))[1]).split(',').map(Number);
if (srEnds.join() !== seerah.chapters.map(c => c.to).join()) fail('B.SR_ENDS in baraem.js is not the end of each chapter of seerah/index.json');
seerah.stories.forEach((s, i) => { if (s.n !== i + 1 || s.id !== 'sr.' + ('0' + s.n).slice(-2)) fail('seerah/index.json: story ' + (i + 1) + ' is not in its place'); });
function seerahStory(s) {
  const dir = 'seerah/' + s.id + '/', pack = json(path.join(BR, dir, 'story.json')), out = [own(dir + 'story.json')], both = id => { const c = clip(id); if (c.length < 2) fail('story ' + s.id + ': clip ' + id + ' is not there in both voices'); out.push(...c); };
  const verses = m => { for (let a = m.ayahFrom; a <= m.ayahTo; a++) out.push(recite(m.surah, a)); };
  pack.segments.forEach(g => { const sc = pack.art.scenes[g.id]; if (!sc || !/^\d+$/.test(sc.pic)) fail('story ' + s.id + ': the line ' + g.id + ' has no picture'); out.push(own(dir + sc.pic + '.webp')); both(pack.clipIds[g.id]); });
  pack.hadiths.forEach(m => both(m.clip)); both(pack.lesson.clip); pack.quranMoments.forEach(verses); if (pack.endVerse) verses(pack.endVerse);
  return uniq(out);
}
if (!SR_OFF) seerah.chapters.forEach((c, k) => { const open = seerah.stories.slice(c.from - 1, c.to).filter(s => s.open); if (!open.length) return;
  const rows = {}, list = []; open.forEach(s => { rows[s.n] = seerahStory(s).filter(i => !coreSet.has(i)); list.push(...rows[s.n]); });
  piece('sr.ch' + (k + 1), list, { apart: 1, name: c.title, items: rows }); });
const all = uniq(Object.keys(pieces).filter(k => !pieces[k].apart).reduce((a, k) => a.concat(pieces[k].files), []));
// ---- ORDER KIDS16, N1: the gate of the names. Every name of content.json has its clip in the voice of its companion; no two names of one list are the same letters
// once folded as the page folds them ('written' and 'also' together); every block has ten names or more, standing together in the list; and no name's clip is in
// the core, in "everything" or in any other piece (its address says the name: it is asked for with its whole block or not at all).
{ const foldText = (/B\.foldName = function \(s\) \{\s*(return [\s\S]*?;)\s*\};/.exec(baraemJs) || fail('no B.foldName in baraem.js'))[1], fold = new Function('s', foldText);
  ['boy', 'girl'].forEach(g => { const voice = g === 'boy' ? 'hamza' : 'hind', list = (content.names || {})[g] || fail('no names of a ' + g), seen = {}, blocks = {}, slugs = new Set();
    list.forEach((r, i) => {
      if (!/^[a-z0-9]+$/.test(r.slug) || slugs.has(r.slug)) fail('names, ' + g + ' ' + i + ': its slug is not plain, or is there twice'); slugs.add(r.slug);
      if (!(clipRows['w.greet.' + r.slug] || []).some(c => c.voice === voice)) fail('the name ' + g + ' ' + r.slug + ' has no clip in the voice of ' + voice);
      clipRows['w.greet.' + r.slug].forEach(c => { const f = abs('baraem/audio/' + c.file); if (!fs.existsSync(f) || sha(f).toUpperCase() !== String(c.sha256).toUpperCase()) fail('the clip of the name ' + g + ' ' + r.slug + ' is not in the tree as the manifest names it'); });
      [r.written].concat(r.also || []).forEach(w => { const f = fold(w); if (!f) fail('the name ' + g + ' ' + r.slug + ' has an empty spelling'); if (seen[f]) fail('two spellings of the ' + g + 's\' names fold to the same letters: ' + seen[f] + ' and ' + r.slug); seen[f] = r.slug; });
      if (typeof r.block !== 'number') fail('the name ' + g + ' ' + r.slug + ' has no block'); (blocks[r.block] = blocks[r.block] || []).push(i); });
    Object.keys(blocks).forEach(b => { const at2 = blocks[b]; if (at2.length < 10) fail('block ' + b + ' of the ' + g + 's\' names has ' + at2.length + ' names'); if (at2[at2.length - 1] - at2[0] !== at2.length - 1) fail('block ' + b + ' of the ' + g + 's\' names does not stand together'); }); });
  clipIds.forEach(id => { if (NAME_CLIP.test(id) && !['boy', 'girl'].some(g => content.names[g].some(r => 'w.greet.' + r.slug === id))) fail('a greeting that says a name has no row in the names: ' + id); });
  Object.keys(pieces).forEach(k => pieces[k].files.forEach(i => { if (/\/w\.greet\.(?!generic\.)/.test(files[i][0])) fail('a greeting that says a name is in the piece ' + k); }));
}
// ---- the little memorizer's parts (ORDER KIDS14, H2)
const TEACHER = (/B\.TEACHER = '([^']+)'/.exec(baraemJs) || fail('no B.TEACHER in baraem.js'))[1], hafizJs = read(path.join(BR, 'hafiz.js')), hafizData = json(path.join(ROOT, 'tools', 'baraem-hafiz-sizes.json')), TBL = json(path.join(ROOT, 'mushaf-lab', 'data', 'tables.json'));
// the rule copied below is the memorizer's own: when its text in hafiz.js changes, this build fails and the copy is looked at again
["function juzStart(n) { return TB.quarters[(n - 1) * 8]; }",
  "var a = juzStart(n), b = n < 30 ? juzStart(n + 1) : [115, 1], out = [], s, from, to;",
  "from = s === a[0] ? a[1] : 1; to = s === b[0] ? b[1] - 1 : TB.nAyah[s - 1];",
  "B.leadBefore = function (surah, ayah) { return Number(ayah) === 1 && Number(surah) !== 1 && Number(surah) !== 9 ? '001001' : 'none'; };",
  "base: READ_BY[s + ':' + cur] === 'reciter' ? B.RECITER : B.TEACHER,", "B.Quiz.attempt(juzVerses(n + 1), testSize())"].forEach(x => { if (hafizJs.indexOf(x) < 0) fail('hafiz.js no longer states the rule this builder copies: ' + x); });
// ORDER KIDS15, R: the memorizer's own table of the verses that learning asks of the app's reciter: a part does not list the teacher's file of these
const READ_BY = {}; ((/var READ_BY = \{([^}]*)\};/.exec(hafizJs) || fail('hafiz.js has no READ_BY table'))[1].match(/'\d+:\d+': '[a-z]+'/g) || []).forEach(x => { const m = /'(\d+):(\d+)': '([a-z]+)'/.exec(x); if (m[3] !== 'reciter') fail('READ_BY names a reader this builder does not know: ' + x); if (Number(m[2]) === 1) fail('READ_BY names the first verse of a surah (' + x + '): the lead-in before it would be asked of the reciter too, and no part lists that file'); READ_BY[m[1] + ':' + m[2]] = 1; });
const HZT = (hafizData.reciters || {}).teacher, HZR = (hafizData.reciters || {}).reciter;
if (!HZT || !HZR || HZT.base !== TEACHER || HZR.base !== RECITER) fail('tools/baraem-hafiz-sizes.json was not measured for the two folders the memorizer asks (' + TEACHER + ', ' + RECITER + ')');
const hzSize = (who, su, a) => { const n = (who.sizes[su] || [])[a - 1]; if (typeof n !== 'number' || n < 0) fail('tools/baraem-hafiz-sizes.json has no size for ' + p3(su) + p3(a) + ' of ' + who.base); return n; };
// a verse that both data files measured has one size: a difference is said, never smoothed
Object.keys(reciteData.files).forEach(name => { const n = hzSize(HZR, Number(name.slice(0, 3)), Number(name.slice(3))); if (n !== reciteData.files[name][0]) fail('the reciter\'s ' + name + '.mp3 is ' + reciteData.files[name][0] + ' bytes in baraem-recite-sizes.json and ' + n + ' in baraem-hafiz-sizes.json: measure again'); });
const juzStart = n => TBL.quarters[(n - 1) * 8];
const juzUnits = n => { const a = juzStart(n), b = n < 30 ? juzStart(n + 1) : [115, 1], out = []; for (let su = a[0]; su <= Math.min(114, b[0]); su++) { const from = su === a[0] ? a[1] : 1, to = su === b[0] ? b[1] - 1 : TBL.nAyah[su - 1]; if (to >= from) out.push([su, from, to]); } return out; };
// the lead-in read before a unit: verse 1:1 of the teacher's folder; the reciter's when the teacher's folder does not have it (the page's own fallback)
const hzLead = hzSize(HZT, 1, 1) > 0 ? [0, '001001', hzSize(HZT, 1, 1)] : [1, '001001', hzSize(HZR, 1, 1)];
const hzParts = {}, hzCount = {}, hzSeen = new Set(), hzAll = [0, 0], hzGone = [];
for (let n = 30; n >= 1; n--) {   // the memorizer's own order: part 30 first; inside a part its units from the last surah to the first, as its screen lists them
  const mine = new Set(); let files = 0, bytes = 0;
  const take = (b, name, size) => { const k = b + name; if (!(size > 0)) { if (hzGone.indexOf(k) < 0) hzGone.push(k); return; } if (mine.has(k)) return; mine.add(k); files++; bytes += size; if (!hzSeen.has(k)) { hzSeen.add(k); hzAll[0]++; hzAll[1] += size; } };
  const units = juzUnits(n).reverse().map(u => { const T = [], R = []; for (let a = u[1]; a <= u[2]; a++) { const t = READ_BY[u[0] + ':' + a] ? 0 : hzSize(HZT, u[0], a), r = hzSize(HZR, u[0], a); if (READ_BY[u[0] + ':' + a]) { if (!(r > 0)) fail('READ_BY names ' + u[0] + ':' + a + ' and the reciter\'s folder has no file of it'); T.push(0); R.push(r); take(1, p3(u[0]) + p3(a), r); continue; } T.push(t); R.push(r); take(0, p3(u[0]) + p3(a), t); take(1, p3(u[0]) + p3(a), r); } return [u[0], u[1], u[2], T, R]; });
  const lead = units.some(u => u[1] === 1 && u[0] !== 1 && u[0] !== 9) ? 1 : 0; if (lead) take(hzLead[0], hzLead[1], hzLead[2]);
  if (!files) fail('part ' + n + ' of the memorizer has no file');
  hzParts[n] = { lead, units }; hzCount[n] = [files, bytes];
}
if (Object.keys(hzParts).reduce((a, n) => a + hzParts[n].units.reduce((x, u) => x + u[2] - u[1] + 1, 0), 0) !== 6236) fail('the thirty parts do not hold 6,236 verses');
const hafizText = JSON.stringify({ about: 'Baraem Ezik, the little memorizer: the recitation files of its thirty parts, made by tools/build-baraem-offline.cjs from the app\'s tables and tools/baraem-hafiz-sizes.json. bases: [the teacher\'s folder of the learning, the app\'s reciter of the test]. lead: [base, name, bytes] the file read before a unit. parts[n].units: [surah, from, to, the teacher\'s bytes verse by verse, the reciter\'s bytes verse by verse], in the memorizer\'s own order; 0 = the host does not have the file, or the memorizer does not ask it (its table READ_BY). A file is <base><surah, 3 digits><verse, 3 digits>.mp3.',
  v: 1, tag: TAG, measured: hafizData.measured, bases: [TEACHER, RECITER], lead: hzLead, parts: hzParts }).replace(/\],"(\d+)":\{/g, '],\n"$1":{').replace(/\]\},"(\d+)":\{/g, ']},\n"$1":{') + '\n';
const hafizSha = crypto.createHash('sha256').update(hafizText).digest('hex');
const index = { about: 'Baraem Ezik: what a reader can keep on the device, made by tools/build-baraem-offline.cjs from the tree. files: [address as the page asks for it, bytes, sha256]; a row whose sha256 is empty is a file of the reciter\'s host (a story\'s recitation): its size is the check; a piece lists rows of files; every piece but the core is what it needs beyond the core.',
  v: 1, tag: TAG, doc: '/baraem/', files, pieces, sections: order.filter(k => !SECTIONS[k].unlisted), shelves, all: { files: all.length, bytes: all.reduce((a, i) => a + files[i][1], 0) },
  // ORDER KIDS14, H2: the memorizer. file: the row of the parts' lists (its own address, bytes, sha256); own: the piece of its screens, taken along with any part;
  // parts[n]: [files, bytes] of part n; all: [files, bytes] of the thirty together (the lead-in counted once). The parts are in no made piece but their own.
  hafiz: { file: ['/baraem/offline-hafiz.json' + v, Buffer.byteLength(hafizText), hafizSha], own: 'sec.hafiz', parts: hzCount, all: hzAll } };
const text = JSON.stringify(index) + '\n';

// ---- what is in the tree and in no piece (said, never hidden)
function left() {
  const used = new Set(files.filter(r => r[2]).map(r => r[0].split('?')[0])), out = [];
  (function walk(d) { fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const p = path.join(d, e.name); if (e.isDirectory()) return walk(p); const u = '/' + path.relative(ROOT, p).replace(/\\/g, '/'); if (!used.has(u) && u !== '/baraem/index.html' && u !== '/baraem/offline-index.json' && u !== '/baraem/offline-hafiz.json') out.push(u); }); })(BR);
  return out;
}
if (argv.includes('--report')) {
  const mb = n => (n / 1048576).toFixed(2), L = left(), g = {};
  L.forEach(u => { const m = /^\/baraem\/stories\/(s\d+)\//.exec(u) || /^\/baraem\/audio\/[a-z]+\/st\.(s\d+)\./.exec(u); const k = m ? 'story ' + m[1] : u.replace(/^\/baraem\//, '').replace(/^audio\/[a-z]+\//, 'clip ').replace(/\.(m4a|webp)$/, ''); (g[k] = g[k] || []).push(u); });
  console.log('the recitation: ' + files.filter(r => !r[2]).length + ' files of ' + RECITER + ', ' + mb(files.filter(r => !r[2]).reduce((a, r) => a + r[1], 0)) + ' MB (measured ' + reciteData.measured + ')');
  console.log('tag ' + TAG + ' | files ' + files.length + ' | everything ' + all.length + ' files, ' + mb(index.all.bytes) + ' MB | index ' + Buffer.byteLength(text) + ' bytes');
  Object.keys(pieces).filter(k => k.indexOf('st.') !== 0).forEach(k => console.log('  ' + (k + (pieces[k].apart ? ' *' : '')).padEnd(12) + String(pieces[k].files.length).padStart(5) + ' files ' + mb(pieces[k].bytes).padStart(8) + ' MB'));
  Object.keys(shelves).forEach(k => { const ids = shelves[k].stories, b = ids.reduce((a, id) => a + pieces['st.' + id].bytes, 0), n = ids.reduce((a, id) => a + pieces['st.' + id].files.length, 0); console.log('  shelf ' + k.padEnd(10) + String(ids.length).padStart(3) + ' stories ' + String(n).padStart(5) + ' files ' + mb(b).padStart(8) + ' MB'); });
  const st = shown.map(id => pieces['st.' + id]); console.log('  a story: ' + Math.min(...st.map(p => p.files.length)) + ' to ' + Math.max(...st.map(p => p.files.length)) + ' files, ' + mb(Math.min(...st.map(p => p.bytes))) + ' to ' + mb(Math.max(...st.map(p => p.bytes))) + ' MB');
  console.log('the memorizer\'s parts (outside everything): ' + hzAll[0] + ' files, ' + mb(hzAll[1]) + ' MB = ' + (hzAll[1] / 1073741824).toFixed(2) + ' GB; the lists file ' + Buffer.byteLength(hafizText) + ' bytes; files the host does not have: ' + hzGone.length);
  for (let n = 30; n >= 1; n--) console.log('  part ' + String(n).padStart(2) + String(hzCount[n][0]).padStart(6) + ' files ' + mb(hzCount[n][1]).padStart(8) + ' MB' + (hzParts[n].lead ? '' : '  (no lead-in)'));
  console.log('in the tree and in no piece: ' + L.length + ' files, ' + mb(L.reduce((a, u) => a + fs.statSync(path.join(ROOT, u)).size, 0)) + ' MB');
  const diff = files.filter(r => { if (!r[2]) return false; const f = path.join(ROOT, r[0].split('?')[0] === '/baraem/' ? 'baraem/index.html' : r[0].split('?')[0].slice(1)); return fs.statSync(f).size !== r[1]; });
  console.log('files whose served bytes differ from this working copy: ' + diff.length + (diff.length ? ' (' + diff.map(r => r[0].split('?')[0]).join(', ') + ')' : ''));
  Object.keys(g).sort().forEach(k => console.log('    ' + k + (g[k].length > 1 ? ' (' + g[k].length + ' files)' : '')));
}
if (argv.includes('--check')) {
  if (!fs.existsSync(OUT)) fail('baraem/offline-index.json is not in the tree; run node tools/build-baraem-offline.cjs');
  if (read(OUT) !== text) fail('baraem/offline-index.json does not match the tree; run node tools/build-baraem-offline.cjs');
  if (!fs.existsSync(HOUT) || read(HOUT) !== hafizText) fail('baraem/offline-hafiz.json does not match the tree; run node tools/build-baraem-offline.cjs');
  console.log('offline index: matches the tree (' + files.length + ' files, ' + files.filter(r => !r[2]).length + ' of them the reciter\'s, ' + Object.keys(pieces).length + ' pieces, tag ' + TAG + '; the memorizer: 30 parts, ' + hzAll[0] + ' files in offline-hafiz.json)');
} else if (!argv.includes('--dry')) { fs.writeFileSync(OUT, text); fs.writeFileSync(HOUT, hafizText); console.log('offline index written: ' + files.length + ' files, ' + Object.keys(pieces).length + ' pieces, ' + Buffer.byteLength(text) + ' bytes, tag ' + TAG); }
