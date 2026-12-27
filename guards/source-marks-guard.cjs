// guards/source-marks-guard.cjs -- brain35 B-4 (2026-11-06; DIAG 35.10, AYAH-CARD): EVERY PARAGRAPH SAYS WHERE IT CAME FROM.
//
// MEASURED on the forty delivered answers. (1) Q28 lines 14-17: an Ibn Baz paraphrase stood between Ibn Baz's own card and
// Ibn al-Arabi's book card with nothing of its own, so a reader attributes it to the card that FOLLOWS it; cards are emitted
// after the unit that first cites a row, so a unit citing a row already shown, deferred or deduplicated gets none. (2) ten
// answers ended on «المصدر: الموسوعة الفقهية الكويتية.» while showing no encyclopedia card at all -- a source line for
// nothing visible. (3) Q33 quotes ﴿ولو أنا كتبنا عليهم﴾ at its fifth line and its verse card arrives at the fifteenth.
//
// WHAT THIS PINS, offline, no model, no network:
//   1. shortSourceMark: a page row by its publisher, a book row by its book title, a long name cut, an empty row silent;
//   2. the mark goes on a unit whose rows' cards are NOT about to follow it, once, inside the final punctuation, never
//      twice, never on a heading; a unit whose card follows it, or whose owed card will follow it, gets none;
//   3. one definition of the card-binding rule for the emitter and the mark (cardSupportsUnit);
//   4. the encyclopedia tail: the BW2 call site writes the global line only when the encyclopedia rows the answer leaned
//      on are not already named by a card or a mark;
//   5. the verse card waits for the unit that quotes its verse (the mushaf's own refs), goes out directly after it, and
//      goes out where the writer put it when no released unit quotes it;
//   6. four mutants, each killed.
//
// Usage: node guards/source-marks-guard.cjs
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');

const REPO = path.resolve(__dirname, '..');
let checks = 0;
let failures = 0;
const ok = (name, cond, detail) => {
  checks += 1;
  if (cond) { console.log('  PASS  ' + name); return true; }
  failures += 1;
  console.log('  FAIL  ' + name + (detail ? '\n        ' + String(detail).replace(/[^\x20-\x7e\n]/g, '~').slice(0, 300) : ''));
  return false;
};
const esm = (rel) => import(pathToFileURL(path.join(REPO, rel)).href + '?marks=' + Date.now());
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const ascii = (s) => String(s).replace(/[^\x20-\x7e\n]/g, '~').slice(0, 200);

(async () => {
  console.log('=== source-marks-guard -- brain35 B-4: the paragraph names its source, and the verse card follows its verse ===');
  const U = await esm('lib/bw2-units.js');
  const IBN_BAZ = 'ابن باز';
  const PAGE_TEXT = 'الآية تنهى عن القول بلا علم وعن اتباع الظن في أمور الدين.';
  const BOOK_TEXT = 'وفي الآية دليل على المنع من القول بالظن في الأحكام.';
  const PAGE = { ref: 1, kind: 'fatwa', title: 'حكم القول بلا علم', url: 'https://binbaz.org.sa/fatwas/1', publisher: IBN_BAZ, scholarId: 'binbaz', recordId: '1', text: PAGE_TEXT, passage: PAGE_TEXT };
  const BOOK = { ref: 2, kind: 'lib_book', title: 'أحكام القرآن · ج1 · ص20', bookTitle: 'أحكام القرآن', author: 'ابن العربي', recordId: 'FC-000100:0001', text: BOOK_TEXT, passage: BOOK_TEXT };
  const cards = {
    buildSourceTag: (row) => ({ tag: '<source site="x" url="' + row.url + '">' + row.title + '</source>', url: row.url }),
    buildBookTag: (row) => ({ tag: '<book book="' + row.recordId + '">' + row.bookTitle + '</book>' }),
    max: 3,
  };
  const drive = async (mod, writer, rows, withCards = true) => {
    const out = [];
    const rel = mod.createBw2Releaser({ rows, emit: (p) => { out.push(p); return true; }, cards: withCards ? cards : null });
    rel.push(writer + '\n');
    const sum = await rel.end();
    return { pieces: out, text: out.join(''), sum };
  };

  // ── 1. the mark itself ──
  ok('1a a page row is named by its publisher, a book row by its book title',
    U.shortSourceMark(PAGE) === IBN_BAZ && U.shortSourceMark(BOOK) === 'أحكام القرآن');
  ok('1b a row with no name at all is silent', U.shortSourceMark({ kind: 'fatwa' }) === '' && U.shortSourceMark(null) === '');
  const longName = U.shortSourceMark({ kind: 'fatwa', publisher: 'اللجنة الدائمة للبحوث العلمية والإفتاء بالمملكة العربية السعودية' });
  ok('1c a long name is cut at a word and closed with «…»', longName.length <= 44 && longName.endsWith('…'), longName);  // ── brain35-2 F7 (2026-11-07; DIAG2 R1; owner: yes) · SOURCE MARKS: THE SCHOLAR'S NAME, EDITION TAILS, A SAFE CUT ──
  // MEASURED (DIAG2 R1): P5's paragraph ended «بعناية….» (FC-004526's catalogue title «فتاوى نور على الدرب لابن باز بعناية
  // الشويعر» cut at 40) and P19's «و….» (FC-004377's «… و الحج و الزيارة - حطيبة» cut after a bare conjunction). A fatwa /
  // page / source row is named by its publisher or scholar; a library book of the catalogue's fatwa kind whose author is a
  // roster scholar by the scholar; otherwise by its title with the edition tail stripped (« ت X», « بعناية X», « تحقيق X»,
  // « إعداد X», « جمع X», « جمعه X», « ترتيب X», « اعتنى به X», « - X»); the cut lands on a word and drops a trailing
  // connector; no mark at all under three letters, on a conjunction, or when the cut still carries بعناية / تحقيق / إعداد.
  const FC4526 = { kind: 'lib_book', title: 'فتاوى نور على الدرب لابن باز بعناية الشويعر · ج1 · ص12', bookTitle: 'فتاوى نور على الدرب لابن باز بعناية الشويعر', author: 'ابن باز', recordId: 'FC-004526:0012', authorRole: 'author' };
  const FC4377 = { kind: 'lib_book', title: 'شرح كتاب الجامع لأحكام العمرة و الحج و الزيارة - حطيبة · ج1 · ص12', bookTitle: 'شرح كتاب الجامع لأحكام العمرة و الحج و الزيارة - حطيبة', author: 'أحمد حطيبة', recordId: 'FC-004377:0012', authorRole: 'author' };
  const CONNECTOR_TAIL = /\s(?:و|ف|أو|في|على|عن|من|إلى|ل|ب|ك)…$/u;
  ok('F7a FC-004526 (the catalogue\'s fatwa kind, author «ابن باز», a roster scholar) is named by the scholar, never by its edition title',
    U.shortSourceMark(FC4526) === 'ابن باز', ascii(U.shortSourceMark(FC4526)));
  const m4377 = U.shortSourceMark(FC4377);
  ok('F7b FC-004377: the « - حطيبة» tail is stripped, the cut lands on a word and never ends on a connector',
    m4377 === 'شرح كتاب الجامع لأحكام العمرة و الحج…' && !CONNECTOR_TAIL.test(m4377) && !/[وف]\s*…$/u.test(m4377), ascii(m4377));
  // re-cut 2026-11-09 (brain35-5g K2, R10): the fifth title's tail drop left the single word AL-UMM; it is refused, so the mark is the
  // title before the drop -- that expectation moves, nothing else of the row
  ok('F7c a non-fatwa book «X بعناية Y» is named «X», and so are « تحقيق Y», « إعداد Y», « جمعه Y», « اعتنى به Y»',
    U.shortSourceMark({ kind: 'lib_book', bookTitle: 'جامع العلوم والحكم بعناية الأرنؤوط', author: 'ابن رجب', recordId: 'FC-000002:0001' }) === 'جامع العلوم والحكم'
    && U.shortSourceMark({ kind: 'lib_book', bookTitle: 'جامع العلوم والحكم تحقيق الأرنؤوط', author: 'ابن رجب', recordId: 'FC-000002:0001' }) === 'جامع العلوم والحكم'
    && U.shortSourceMark({ kind: 'lib_book', bookTitle: 'الفتاوى الكبرى إعداد عامر الجزار', author: 'ابن تيمية', recordId: 'FC-000002:0001' }) === 'الفتاوى الكبرى'
    && U.shortSourceMark({ kind: 'lib_book', bookTitle: 'مجموع الفتاوى جمعه ابن قاسم', author: 'ابن تيمية', recordId: 'FC-000002:0001' }) === 'مجموع الفتاوى'
    && U.shortSourceMark({ kind: 'lib_book', bookTitle: 'الأم اعتنى به رفعت فوزي', author: 'الشافعي', recordId: 'FC-000002:0001' }) === '\u0627\u0644\u0623\u0645 \u0627\u0639\u062a\u0646\u0649 \u0628\u0647 \u0631\u0641\u0639\u062a \u0641\u0648\u0632\u064a');
  // re-cut 2026-11-11 (BRAIN-A cure 2; the owner's named decision R15): the fourth clause pinned that FC-002530 («التدمرية: تحقيق
  // الإثبات …», where «تحقيق» is the title's own noun after a colon, not an editor's word) has NO mark -- the defect cure 2 removes.
  // It now expects the mark cure 2 gives that book (the title, cut as any long title is). That expectation moves, nothing else of
  // the row; R15 covers this clause and nothing else.
  ok('F7c ...and a title that only STARTS with such a word keeps it («جمع الجوامع», «تخريج أحاديث الإحياء», «تحقيق رياض الصالحين»: 31 catalogue titles open on «تحقيق»)',
    U.shortSourceMark({ kind: 'lib_book', bookTitle: 'جمع الجوامع', author: 'السيوطي', recordId: 'FC-000002:0001' }) === 'جمع الجوامع'
    && U.shortSourceMark({ kind: 'lib_book', bookTitle: 'تخريج أحاديث الإحياء', author: 'العراقي', recordId: 'FC-000002:0001' }) === 'تخريج أحاديث الإحياء'
    && U.shortSourceMark({ kind: 'lib_book', bookTitle: 'تحقيق رياض الصالحين للألباني', author: 'النووي', recordId: 'FC-000778:0001' }) === 'تحقيق رياض الصالحين للألباني'
    && U.shortSourceMark({ kind: 'lib_book', bookTitle: 'التدمرية: تحقيق الإثبات للأسماء والصفات وحقيقة الجمع بين القدر والشرع', author: 'ابن تيمية', recordId: 'FC-002530:0001' }) === 'التدمرية: تحقيق الإثبات للأسماء والصفات…');
  ok('F7d a mark that would be under three letters is no mark; one that opens on a conjunction is none',
    U.shortSourceMark({ kind: 'lib_book', bookTitle: 'في', author: '', recordId: 'FC-000002:0001' }) === ''
    && U.shortSourceMark({ kind: 'fatwa', publisher: 'و' }) === '' && U.shortSourceMark({ kind: 'lib_book', bookTitle: 'و كتاب', author: '', recordId: 'FC-000002:0001' }) === '');
  const keptEditorial = U.shortSourceMark({ kind: 'lib_book', bookTitle: 'فتاوى الشيخ بعناية محمد بن عبد الرحمن بن قاسم وآخرين من طلابه', author: 'الشيخ', recordId: 'FC-000002:0001' });
  ok('F7e a cut that still carries «بعناية» is no mark rather than a wrong one', keptEditorial === '', ascii(keptEditorial));
  ok('F7f a page row is named by its publisher, or by its scholar when it has no publisher; a long publisher is still cut',
    U.shortSourceMark(PAGE) === IBN_BAZ && U.shortSourceMark({ kind: 'fatwa', scholar: 'ابن عثيمين' }) === 'ابن عثيمين'
    && U.shortSourceMark({ kind: 'fatwa', publisher: 'اللجنة الدائمة للبحوث العلمية والإفتاء بالمملكة العربية السعودية' }).endsWith('…'));
  ok('F7g the catalogue kind is read by the record id: FC-004526 is the fatwa kind, FC-004377 is not, an unknown id is nothing',
    (await esm('lib/free-brain/compiled-fatwa-books.js')).isFatwaKindBook(FC4526) === true && (await esm('lib/free-brain/compiled-fatwa-books.js')).isFatwaKindBook(FC4377) === false
    && (await esm('lib/free-brain/compiled-fatwa-books.js')).catalogKindOf('FC-999999:0001') === '' && (await esm('lib/free-brain/compiled-fatwa-books.js')).catalogKindOf('') === '');
  ok('F7h a fatwa-kind book whose author is NOT a roster scholar keeps its title',
    U.shortSourceMark({ ...FC4526, author: 'لجنة الإفتاء' }) === 'فتاوى نور على الدرب لابن باز', ascii(U.shortSourceMark({ ...FC4526, author: 'لجنة الإفتاء' })));

  let D6A_ROWS = null; // brain35-5d F-D6a: the rows the mutant below re-reads
  // ── brain35-5d F-D6a (2026-11-09; DIAG5 D6) · THE WORK'S SHORT NAME BEFORE THE CUT ──────────────────────────────────────────
  // MEASURED (DIAG5 H6, preview Q8 / Q12 / Q13): three library titles over SOURCE_MARK_MAX reached the reader cut with «…»
  // («تخريج أحاديث الإحياء = المغني عن حمل…», «سلسلة الأحاديث الصحيحة وشيء من فقهها…», «المعاني البديعة في معرفة اختلاف أهل…»). A
  // lib_book row bound to a catalogue work (its record id, or its title, is the catalogue's) is now named by the work's short name
  // read off the catalogue title's shape (workShortName: «A = B» -> the first name that fits; «X في Y» -> X; «X وشيء/ويليه/وال… Y» -> X);
  // a mark of 40 or fewer is unchanged; a row with no catalogue work, or a title with no such shape, keeps today's cut.
  {
    const bookRow = (bookTitle, author, recordId) => ({ kind: 'lib_book', title: bookTitle, bookTitle, author, recordId });
    const todayCut = (mark) => mark.slice(0, 40).replace(/\s+\S*$/u, '') + '…'; // F7's cut, for a title with no trailing connector
    const D6A = [ // titles copied from the DIAG5 H6 output (the EXT report's Q8 / Q12 / Q13 cards), with their catalogue ids
      ['تخريج أحاديث الإحياء = المغني عن حمل الأسفار', 'العراقي، زين الدين', 'FC-002005:0001', 'تخريج أحاديث الإحياء'],
      ['سلسلة الأحاديث الصحيحة وشيء من فقهها وفوائدها', 'ناصر الدين الألباني', 'FC-002060:0001', 'سلسلة الأحاديث الصحيحة'],
      ['المعاني البديعة في معرفة اختلاف أهل الشريعة', 'الريمي', 'FC-003853:0001', 'المعاني البديعة'],
    ];
    const marks = D6A.map(([t, a, id]) => U.shortSourceMark(bookRow(t, a, id)));
    ok('F-D6a-1 the three DIAG5 H6 titles over the cap -> the work\'s short name, no «…»',
      D6A.every(([t]) => t.length > 40) && marks.every((m, i) => m === D6A[i][3] && !m.includes('…')), ascii(JSON.stringify(marks)));
    const byTitle = D6A.map(([t, a]) => U.shortSourceMark(bookRow(t, a, 'SYNTHETIC')));
    ok('F-D6a-2 ...and the row is bound by the catalogue TITLE when its record id is not a catalogue id (the H6 rows\' shape)',
      byTitle.every((m, i) => m === D6A[i][3]), ascii(JSON.stringify(byTitle)));
    ok('F-D6a-3 «جامع العلوم والحكم ت الأرنؤوط» -> «جامع العلوم والحكم» (pinned: under the cap once the edition tail is dropped)',
      U.shortSourceMark(bookRow('جامع العلوم والحكم ت الأرنؤوط', 'ابن رجب الحنبلي', 'FC-001812:0001')) === 'جامع العلوم والحكم');
    const SYN44 = 'أحكام الصلاة المفصلة المطولة المحققة المدققة جدا'; // SYNTHETIC: no catalogue work, over the cap
    ok('F-D6a-4 SYNTHETIC a ' + SYN44.length + '-character title with no catalogue work -> today\'s cut (pinned)',
      SYN44.length > 40 && U.shortSourceMark(bookRow(SYN44, 'مؤلف', 'FC-999999:0001')) === todayCut(SYN44), ascii(U.shortSourceMark(bookRow(SYN44, 'مؤلف', 'FC-999999:0001'))));
    const PLAIN_LONG = 'الجامع لعلوم الإمام أحمد - التفسير وعلوم القرآن'; // FC-000011 (47 chars): no «=», no « في », no second clause; «- X Y Z» is not an edition tail
    ok('F-D6a-5 a catalogue title over the cap whose shape yields no short name -> today\'s cut (pinned)',
      U.shortSourceMark(bookRow(PLAIN_LONG, 'أحمد بن حنبل', 'FC-000011:0001')) === todayCut(PLAIN_LONG), ascii(U.shortSourceMark(bookRow(PLAIN_LONG, 'أحمد بن حنبل', 'FC-000011:0001'))));
    ok('F-D6a-6 workShortName on «تفسير الرازي = مفاتيح الغيب أو التفسير الكبير» (FC-000045) -> the FIRST name, «تفسير الرازي»; a row with no catalogue work -> empty',
      typeof U.workShortName === 'function' && U.workShortName(bookRow('تفسير الرازي = مفاتيح الغيب أو التفسير الكبير', 'الرازي', 'FC-000045:0001')) === 'تفسير الرازي'
      && U.workShortName(bookRow(SYN44, 'مؤلف', 'FC-999999:0001')) === '', typeof U.workShortName);
    // (the mutant of this item stands with the other mutants, section 6, after the twin helper)
    D6A_ROWS = { bookRow, D6A };
  }
  let K2_ROWS = null; // brain35-5g K2: the rows the mutant below re-reads
  // \u2500\u2500 brain35-5g K2 (2026-11-09; DIAG7 K2, from our batches 7f12b338 F7) \u00b7 NO SOURCE MARK LEFT ON A STUMP BY THE EDITION-TAIL DROP \u2500\u2500
  // MEASURED (DIAG7 K2-mark-cut, preview Q8): \u00ab\u2014 \u0628\u062f\u0627\u0626\u0639 \u0627\u0644\u0635\u0646\u0627\u0626\u0639 \u0641\u064a\u00bb -- the tail drop read the title's own words as an editor's tail.
  // The drop is refused when what it leaves ends on a word of the closed list or is a single word, and a final mark still ending on
  // one loses its trailing list words. Catalogue rows by id (lib/data/lib-catalog.js).
  {
    const { LIB_CATALOG } = await esm('lib/data/lib-catalog.js');
    const catRow = (id) => { const e = LIB_CATALOG.find((x) => x[0] === id); return e ? { kind: 'lib_book', title: e[1], bookTitle: e[1], author: e[2], recordId: e[0] + ':0001' } : null; };
    const STUMP_WORDS = new Set(['\u0641\u064a', '\u0639\u0644\u0649', '\u0639\u0646', '\u0645\u0646', '\u0625\u0644\u0649', '\u0627\u0644\u0649', '\u0648', '\u0623\u0648', '\u0645\u0627', '\u0634\u0631\u062d', '\u0646\u0638\u0645', '\u0644\u0646\u0638\u0645']);
    const endsOnStump = (m) => { const w = String(m).split(String.fromCharCode(0x2026)).join('').trim().split(' ').filter(Boolean); return w.length > 0 && STUMP_WORDS.has(w[w.length - 1]); };
    const whole = (id) => { const r = catRow(id); return !!r && U.shortSourceMark(r) === r.bookTitle; };
    ok('K2-1 FC-003532 \u00ab\u0628\u062f\u0627\u0626\u0639 \u0627\u0644\u0635\u0646\u0627\u0626\u0639 \u0641\u064a \u062a\u0631\u062a\u064a\u0628 \u0627\u0644\u0634\u0631\u0627\u0626\u0639\u00bb -> the mark is the whole title (not \u00ab\u0628\u062f\u0627\u0626\u0639 \u0627\u0644\u0635\u0646\u0627\u0626\u0639 \u0641\u064a\u00bb)', whole('FC-003532'), ascii(U.shortSourceMark(catRow('FC-003532'))));
    ok('K2-2 FC-005243 \u00ab\u0627\u0644\u0645\u063a\u0631\u0628 \u0641\u064a \u062a\u0631\u062a\u064a\u0628 \u0627\u0644\u0645\u0639\u0631\u0628\u00bb -> the whole title', whole('FC-005243'), ascii(U.shortSourceMark(catRow('FC-005243'))));
    ok('K2-3 FC-000308 \u00ab\u0623\u0633\u0631\u0627\u0631 \u062a\u0631\u062a\u064a\u0628 \u0627\u0644\u0642\u0631\u0622\u0646\u00bb -> the whole title (the drop left the single word \u00ab\u0623\u0633\u0631\u0627\u0631\u00bb)', whole('FC-000308'), ascii(U.shortSourceMark(catRow('FC-000308'))));
    const m3418 = U.shortSourceMark(catRow('FC-003418')); const m2697 = U.shortSourceMark(catRow('FC-002697'));
    ok('K2-4 FC-003418 and FC-002697 (the F-D6a second-clause rule) -> marks that end on no word of the list', !!m3418 && !!m2697 && !endsOnStump(m3418) && !endsOnStump(m2697), ascii(JSON.stringify([m3418, m2697])));
    ok('K2-5 \u00ab\u0641\u062a\u0627\u0648\u0649 \u0646\u0648\u0631 \u0639\u0644\u0649 \u0627\u0644\u062f\u0631\u0628 \u0644\u0627\u0628\u0646 \u0628\u0627\u0632 \u0628\u0639\u0646\u0627\u064a\u0629 \u0627\u0644\u0634\u0648\u064a\u0639\u0631\u00bb -> the mark of today (pinned)', U.shortSourceMark({ kind: 'lib_book', title: '\u0641\u062a\u0627\u0648\u0649 \u0646\u0648\u0631 \u0639\u0644\u0649 \u0627\u0644\u062f\u0631\u0628 \u0644\u0627\u0628\u0646 \u0628\u0627\u0632 \u0628\u0639\u0646\u0627\u064a\u0629 \u0627\u0644\u0634\u0648\u064a\u0639\u0631', bookTitle: '\u0641\u062a\u0627\u0648\u0649 \u0646\u0648\u0631 \u0639\u0644\u0649 \u0627\u0644\u062f\u0631\u0628 \u0644\u0627\u0628\u0646 \u0628\u0627\u0632 \u0628\u0639\u0646\u0627\u064a\u0629 \u0627\u0644\u0634\u0648\u064a\u0639\u0631', author: '', recordId: 'FC-999999:0001' }) === '\u0641\u062a\u0627\u0648\u0649 \u0646\u0648\u0631 \u0639\u0644\u0649 \u0627\u0644\u062f\u0631\u0628 \u0644\u0627\u0628\u0646 \u0628\u0627\u0632', ascii(U.shortSourceMark({ kind: 'lib_book', bookTitle: '\u0641\u062a\u0627\u0648\u0649 \u0646\u0648\u0631 \u0639\u0644\u0649 \u0627\u0644\u062f\u0631\u0628 \u0644\u0627\u0628\u0646 \u0628\u0627\u0632 \u0628\u0639\u0646\u0627\u064a\u0629 \u0627\u0644\u0634\u0648\u064a\u0639\u0631', author: '', recordId: 'FC-999999:0001' })));
    ok('K2-6 \u00ab\u062c\u0627\u0645\u0639 \u0627\u0644\u0639\u0644\u0648\u0645 \u0648\u0627\u0644\u062d\u0643\u0645 \u062a \u0627\u0644\u0623\u0631\u0646\u0624\u0648\u0637\u00bb -> the mark of today (pinned)', U.shortSourceMark({ kind: 'lib_book', title: '\u062c\u0627\u0645\u0639 \u0627\u0644\u0639\u0644\u0648\u0645 \u0648\u0627\u0644\u062d\u0643\u0645 \u062a \u0627\u0644\u0623\u0631\u0646\u0624\u0648\u0637', bookTitle: '\u062c\u0627\u0645\u0639 \u0627\u0644\u0639\u0644\u0648\u0645 \u0648\u0627\u0644\u062d\u0643\u0645 \u062a \u0627\u0644\u0623\u0631\u0646\u0624\u0648\u0637', author: '', recordId: 'FC-999999:0001' }) === '\u062c\u0627\u0645\u0639 \u0627\u0644\u0639\u0644\u0648\u0645 \u0648\u0627\u0644\u062d\u0643\u0645', ascii(U.shortSourceMark({ kind: 'lib_book', bookTitle: '\u062c\u0627\u0645\u0639 \u0627\u0644\u0639\u0644\u0648\u0645 \u0648\u0627\u0644\u062d\u0643\u0645 \u062a \u0627\u0644\u0623\u0631\u0646\u0624\u0648\u0637', author: '', recordId: 'FC-999999:0001' })));
    K2_ROWS = { catRow };
  }
  let C2_ROWS = null; // BRAIN-A C2: the rows the mutant below re-reads
  // \u2500\u2500 BRAIN-A C2 (2026-11-11; order EZIK-ORDER-BRAIN-A section 4.2; report BRAIN-XRAY section 6, row 24) \u00b7 AN EDITOR'S WORD INSIDE THE
  // BOOK'S OWN TITLE IS NOT AN EDITOR \u2500\u2500
  // MEASURED (BRAIN-XRAY-evidence/SMALL-S2-repro2.out.md R24-b; BRAIN-A-evidence/C2-census.before.json): seven catalogue books got no
  // source mark at all, because \u00ab\u062a\u062d\u0642\u064a\u0642 / \u0625\u0639\u062f\u0627\u062f\u00bb stands in their own title (\u00ab\u0623\u062b\u0631 \u0627\u0644\u0639\u0644\u0645\u0627\u0621 \u0641\u064a \u062a\u062d\u0642\u064a\u0642 \u0631\u0633\u0627\u0644\u0629 \u0627\u0644\u0645\u0633\u062c\u062f\u00bb, \u00ab\u0645\u0646\u0647\u062c \u0641\u064a \u0625\u0639\u062f\u0627\u062f
  // \u062e\u0637\u0628\u0629 \u0627\u0644\u062c\u0645\u0639\u0629\u00bb, \u00ab\u0627\u0644\u062a\u062f\u0645\u0631\u064a\u0629: \u062a\u062d\u0642\u064a\u0642 \u0627\u0644\u0625\u062b\u0628\u0627\u062a\u2026\u00bb) and the floor read it as the word that introduces an editor. The word does not count
  // when it stands straight after a preposition (\u0641\u064a\u060c \u0625\u0644\u0649\u060c \u0639\u0644\u0649\u060c \u0639\u0646\u060c \u0645\u0646) or a colon. Catalogue rows by id.
  {
    const { LIB_CATALOG } = await esm('lib/data/lib-catalog.js');
    const catRow = (id) => { const e = LIB_CATALOG.find((x) => x[0] === id); return e ? { kind: 'lib_book', title: e[1], bookTitle: e[1], author: e[2], recordId: e[0] + ':0001' } : null; };
    const eq = (name, actual, expected) => ok(name, JSON.stringify(actual) === JSON.stringify(expected), ascii('expected ' + JSON.stringify(expected) + ' actual ' + JSON.stringify(actual)));
    const markOf = (id) => { const r = catRow(id); return r ? U.shortSourceMark(r) : null; };
    // the five whose whole title fits the cap: the mark is the title
    for (const id of ['FC-003998', 'FC-005720', 'FC-006040', 'FC-007194', 'FC-007344']) {
      const r = catRow(id);
      ok('C2-1 ' + id + ' (the word after a preposition) -> the mark is the whole title', !!r && U.shortSourceMark(r) === r.bookTitle, ascii(JSON.stringify(markOf(id))));
    }
    // the two over the cap: the ordinary cut, and it begins as the title begins
    for (const id of ['FC-002530', 'FC-003416']) {
      const r = catRow(id); const m = markOf(id);
      ok('C2-2 ' + id + ' (over the cap) -> a cut mark that opens as the title opens and ends on the ellipsis',
        !!r && typeof m === 'string' && m.length > 12 && m.length <= 41 && m.endsWith(String.fromCharCode(0x2026)) && r.bookTitle.startsWith(m.slice(0, -1)), ascii(JSON.stringify(m)));
    }
    eq('C2-3 FC-003416 -> the cut the order names', markOf('FC-003416'), '\u0625\u0631\u0634\u0627\u062f \u0627\u0644\u0641\u062d\u0648\u0644 \u0625\u0644\u0649 \u062a\u062d\u0642\u064a\u0642 \u0627\u0644\u062d\u0642 \u0645\u0646 \u0639\u0644\u0645\u2026');
    eq('C2-4 FC-002530 (the word after a colon) -> the cut the order names', markOf('FC-002530'), '\u0627\u0644\u062a\u062f\u0645\u0631\u064a\u0629: \u062a\u062d\u0642\u064a\u0642 \u0627\u0644\u0625\u062b\u0628\u0627\u062a \u0644\u0644\u0623\u0633\u0645\u0627\u0621 \u0648\u0627\u0644\u0635\u0641\u0627\u062a\u2026');
    // the census: no catalogue row is left without a mark
    const unmarked = LIB_CATALOG.filter((e) => Array.isArray(e) && !U.shortSourceMark({ kind: 'lib_book', title: e[1], bookTitle: e[1], author: e[2], recordId: e[0] + ':0001' })).map((e) => e[0]);
    eq('C2-5 census: no catalogue row is left without a source mark', unmarked, []);
    // MUST NOT CHANGE: a real editor's tail. The four catalogue titles whose editorial word is NOT after a preposition or a colon keep
    // today's mark (pinned from the tree before this change), and so does FC-004526 (named by its scholar).
    const EDITORIAL = /\S\s+(?:\u0628\u0639\u0646\u0627\u064a\u0629|\u062a\u062d\u0642\u064a\u0642|\u0625\u0639\u062f\u0627\u062f|\u0627\u0639\u062f\u0627\u062f)(?=\s|$)/u;
    const OWN_NOUN = /(?:^|\s)(?:\u0641\u064a|\u0625\u0644\u0649|\u0627\u0644\u0649|\u0639\u0644\u0649|\u0639\u0646|\u0645\u0646)\s+(?:\u0628\u0639\u0646\u0627\u064a\u0629|\u062a\u062d\u0642\u064a\u0642|\u0625\u0639\u062f\u0627\u062f|\u0627\u0639\u062f\u0627\u062f)(?=\s|$)|[:\uff1a]\s*(?:\u0628\u0639\u0646\u0627\u064a\u0629|\u062a\u062d\u0642\u064a\u0642|\u0625\u0639\u062f\u0627\u062f|\u0627\u0639\u062f\u0627\u062f)(?=\s|$)/u;
    const tails = LIB_CATALOG.filter((e) => Array.isArray(e) && EDITORIAL.test(e[1]) && !OWN_NOUN.test(e[1])).map((e) => e[0]);
    eq('C2-6 the catalogue holds exactly these four editor-tail titles', tails, ["FC-003265","FC-004526","FC-004527","FC-005413"]);
    eq('C2-7 the four editor-tail titles keep the mark they had before this change', tails.map(markOf), ["\u0642\u0648\u0627\u0639\u062f \u0627\u0644\u0623\u0635\u0648\u0644","\u0627\u0628\u0646 \u0628\u0627\u0632","\u0627\u0628\u0646 \u0628\u0627\u0632","\u0627\u0644\u0645\u0646\u0647\u0644 \u0627\u0644\u0645\u0623\u0647\u0648\u0644 \u0628\u0627\u0644\u0628\u0646\u0627\u0621 \u0644\u0644\u0645\u062c\u0647\u0648\u0644 \u0644\u0623\u0628\u064a\u2026"]);
    ok('C2-8 none of the four editor-tail marks carries the editor\'s word', tails.map(markOf).every((m) => typeof m === 'string' && m && !/(?:\u0628\u0639\u0646\u0627\u064a\u0629|\u062a\u062d\u0642\u064a\u0642|\u0625\u0639\u062f\u0627\u062f|\u0627\u0639\u062f\u0627\u062f)/u.test(m)), ascii(JSON.stringify(tails.map(markOf))));
    eq('C2-9 FC-004526 \u00ab\u2026 \u0628\u0639\u0646\u0627\u064a\u0629 \u0627\u0644\u0634\u0648\u064a\u0639\u0631\u00bb is still named by its scholar', markOf('FC-004526'), "\u0627\u0628\u0646 \u0628\u0627\u0632");
    // a synthetic editor's tail the tail drop does not reach (three words after the word) still gets NO mark: the floor stands
    const SYN = { kind: 'lib_book', title: '\u0643\u062a\u0627\u0628 \u0627\u0644\u0641\u0648\u0627\u0626\u062f \u062a\u062d\u0642\u064a\u0642 \u0645\u062d\u0645\u062f \u0628\u0646 \u0639\u0628\u062f \u0627\u0644\u0644\u0647', bookTitle: '\u0643\u062a\u0627\u0628 \u0627\u0644\u0641\u0648\u0627\u0626\u062f \u062a\u062d\u0642\u064a\u0642 \u0645\u062d\u0645\u062f \u0628\u0646 \u0639\u0628\u062f \u0627\u0644\u0644\u0647', author: '\u0645\u0624\u0644\u0641', recordId: 'FC-999999:0001' };
    eq('C2-10 a title that still carries an editor\'s word after a plain noun gets no mark, as before', U.shortSourceMark(SYN), '');
    const SYN2 = { kind: 'lib_book', title: '\u0631\u0633\u0627\u0644\u0629 \u0641\u064a \u0623\u062d\u0643\u0627\u0645 \u0627\u0644\u0637\u0647\u0627\u0631\u0629 \u0628\u0639\u0646\u0627\u064a\u0629 \u0641\u0644\u0627\u0646 \u0628\u0646 \u0641\u0644\u0627\u0646 \u0627\u0644\u0641\u0644\u0627\u0646\u064a', bookTitle: '\u0631\u0633\u0627\u0644\u0629 \u0641\u064a \u0623\u062d\u0643\u0627\u0645 \u0627\u0644\u0637\u0647\u0627\u0631\u0629 \u0628\u0639\u0646\u0627\u064a\u0629 \u0641\u0644\u0627\u0646 \u0628\u0646 \u0641\u0644\u0627\u0646 \u0627\u0644\u0641\u0644\u0627\u0646\u064a', author: '\u0645\u0624\u0644\u0641', recordId: 'FC-999998:0001' };
    eq('C2-11 \u00ab\u2026 \u0628\u0639\u0646\u0627\u064a\u0629 <three words>\u00bb after a plain noun gets no mark, as before', U.shortSourceMark(SYN2), '');
    C2_ROWS = { catRow };
  }




  // ── 2. where the mark goes ──
  const first = await drive(U, PAGE_TEXT + ' [[1]].', [PAGE]);
  ok('2a a unit whose own card follows it gets NO mark', first.sum.sourceMarks === 0 && !first.text.includes('—') && first.sum.cardsSent === 1, ascii(first.text));
  const again = await drive(U, PAGE_TEXT + ' [[1]].\nوهي تنهى كذلك عن اتباع الظن [[1]].', [PAGE]);
  ok('2b a unit citing a row whose card is already shown ends on « — ابن باز», once',
    again.sum.sourceMarks === 1 && again.text.split('—').length === 2 && /— ابن باز\.?$/u.test(again.text.trim()), ascii(again.text));
  ok('2c ...and the mark sits inside the sentence\'s own full stop', /— ابن باز\./u.test(again.text), ascii(again.text));
  const owed = await drive(U, PAGE_TEXT + ' [[1, 2]].\n' + BOOK_TEXT + ' [[2]].', [PAGE, BOOK]);
  ok('2d a unit whose OWED card will follow it gets no mark (the card says it)', owed.sum.sourceMarks === 0 && owed.sum.cardsSent === 2, ascii(owed.text));
  const noCards = await drive(U, PAGE_TEXT + ' [[1]].\nوهي تنهى كذلك عن اتباع الظن [[1]].', [PAGE], false);
  ok('2e a turn that shows no cards at all writes no marks: the mark exists so a paragraph is not read as the neighbouring card\'s',
    noCards.sum.sourceMarks === 0 && !noCards.text.includes('—'), ascii(noCards.text));
  const alreadyMarked = await drive(U, PAGE_TEXT + ' [[1]].\nوهي تنهى كذلك عن اتباع الظن — ابن باز [[1]].', [PAGE]);
  ok('2f a unit that already ends on a mark is not marked twice', alreadyMarked.sum.sourceMarks === 0 && alreadyMarked.text.split('—').length === 2, ascii(alreadyMarked.text));
  const heading = await drive(U, PAGE_TEXT + ' [[1]].\n### المذهب الحنبلي\n' + BOOK_TEXT + ' [[1]].', [PAGE]);
  ok('2g a heading is never marked', !/###[^\n]*—/u.test(heading.text), ascii(heading.text));

  // ── 3. one rule for the emitter and the mark ──
  ok('3a cardBindableRow reads the page and book kinds and nothing else',
    U.cardBindableRow(PAGE) && U.cardBindableRow(BOOK) && !U.cardBindableRow({ kind: 'encyclopedia' }) && !U.cardBindableRow(null));
  ok('3b cardSupportsUnit is the test the cards use: the row\'s own text supports the sentence, or it does not',
    U.cardSupportsUnit(PAGE, PAGE_TEXT) === true && U.cardSupportsUnit(PAGE, 'ومدة المسح يوم وليلة للمقيم وثلاثة أيام للمسافر.') === false);
  ok('3c the emitter reads that one rule', read('lib/bw2-units.js').includes('const supportsCard = (row) => cardSupportsUnit(row, unitText);'));

  // ── 4. the encyclopedia tail at the BW2 call site ──
  const bw2Src = read('lib/before-writing-v2.js');
  // re-cut 2026-11-07 (brain35-2 F9; owner decision R6, DIAG2): a SHOWN card names the row as a mark does; the line is written
  // only when some cited encyclopedia row is named by neither, and it is handed the unnamed rows only (never a shown one).
  // re-cut again 2026-11-07 (brain35-3 X5; owner decision D4, DIAG3): the reader sees a NAME, not a row -- the line only when the
  // encyclopedia is named NOWHERE (no marked row, no shown card, no released paragraph ending on its mark).
  ok('4a the call site writes the global line only when the encyclopedia is named nowhere (no marked row, no shown card, no mark in the text), and hands it the unnamed rows only (re-cut 2026-11-07 twice: owner decisions R6 and D4)',
    bw2Src.includes("const encycUnnamed = encycCited.filter((row) => !encycMarked.includes(row) && !encycShown.includes(row));")
    && bw2Src.includes("const encycNamedSomewhere = encycMarked.length > 0 || encycShown.length > 0 || / — الموسوعة الفقهية الكويتية\\.\\s*$/mu.test(String(wire.sent || ''));")
    && bw2Src.includes("const encyc = encycNamedSomewhere || !encycUnnamed.length ? '' : encyclopediaTail(encycUnnamed, String(wire.sent || ''), null)")
    && !bw2Src.includes('const encycNamedByMark'));
  ok('4b the releaser hands it the rows its marks named', read('lib/bw2-units.js').includes('sourceMarks, markedRows: [...markedRows]'));
  const ENC = { ref: 1, kind: 'encyclopedia', title: 'الموسوعة الفقهية الكويتية — القول بلا علم', recordId: 'enc:1', text: PAGE_TEXT, passage: PAGE_TEXT, part: 1 };
  // the encyclopedia card is behind its own switch, so a turn can show cards and still show none of ITS rows: that unit
  // names the encyclopedia in its own line.
  const encCards = { ...cards, isEligible: (row) => row && row.kind !== 'encyclopedia' };
  const encOut = [];
  const encRel = U.createBw2Releaser({ rows: [ENC], emit: (p2) => { encOut.push(p2); return true; }, cards: encCards });
  encRel.push(PAGE_TEXT + ' [[1]].\nوهي تنهى كذلك عن اتباع الظن [[1]].' + '\n');
  const encRun = { pieces: encOut, text: encOut.join(''), sum: await encRel.end() };
  ok('4c an encyclopedia-cited unit with no card of its own carries a mark, and the rows it named are reported',
    encRun.sum.sourceMarks >= 1 && encRun.sum.markedRows.some((row) => row && row.kind === 'encyclopedia'), ascii(encRun.text));

  // ── brain35-2 F9 (2026-11-07; DIAG2 R6) · A SHOWN CARD NAMES THE ROW; THE ENCYCLOPEDIA LINE ONLY FOR UNNAMED ROWS ──
  // MEASURED (DIAG2 R6, P18, HB2 round two): a row cited by ONE unit with its card under that unit got no mark (the card
  // was about to follow), so it was never in markedRows and the global line named what the card beside it had named; and
  // two articles under one repeated mark left the second unmarked, so the line came back. Now a row named by a shown card
  // or by a mark (a repeated mark names its rows too) draws no line; the line is written only when some cited encyclopedia
  // row is named by neither, and it is handed the unnamed rows only. Driven on the real turn (runBw2Turn), as DIAG2 HB2 did.
  {
    const BW2F9 = await esm('lib/before-writing-v2.js');
    const SSEF9 = await esm('lib/finalized-sse-writer.js');
    const TOOLSF9 = await esm('lib/free-brain/tools.js');
    const GLOBAL_LINE = /المصدر: الموسوعة الفقهية الكويتية\./u;
    const MASAH = 'يجوز المسح على الجوربين إذا لبسهما على طهارة، ومدته يوم وليلة للمقيم وثلاثة أيام بلياليها للمسافر، وهذا مذهب الحنابلة.';
    const ROW_A = { id: 'F99901', part: 37, term: 'مسح على الخفين', snippet: MASAH };
    const ROW_B = { id: 'F99902', part: 37, term: 'جورب', snippet: 'الجورب ما يلبس على القدم من صوف أو قطن، والمسح عليه كالمسح على الخف عند من أجازه من أهل العلم.' };
    const Q_F9 = 'ما حكم المسح على الجوارب؟';
    const framesOf = (target) => target.writes.join('').split('\n\n').filter((f) => f.startsWith('data: ')).map((f) => { try { return JSON.parse(f.slice(6)); } catch { return null; } }).filter(Boolean);
    const deltasOf = (frames) => frames.filter((f) => f.type === 'content_block_delta').map((f) => f.delta.text);
    const chunk = (text) => { const o = []; let x = 7932; for (let i = 0; i < text.length;) { x = (x * 1103515245 + 12345) % 2147483648; const n = 1 + (x % 17); o.push(text.slice(i, i + n)); i += n; } return o; };
    const driveTurn = async (mod, { writerText, encyclopedia, encyclopediaCards, env = {} }) => { // (CC43 K: env -- the row of K off, for the rows that pin a card K now shows)
      const target = { writes: [], ended: 0, write(c) { this.writes.push(String(c)); return true; }, end(cb) { this.ended += 1; if (typeof cb === 'function') cb(); return this; }, status() { return this; }, setHeader() { return this; }, once() { return this; }, on() { return this; }, removeListener() { return this; } };
      const facade = SSEF9.createFinalizedSseResponse(target, { finalize: (i) => ({ ok: true, text: String(i.text || ''), problems: [], replaced: false, drops: [], degraded: [] }), context: () => ({ allowWireOwnedCards: true, sourceCards: [], readerCards: [], readerPrefix: '', readerSuffix: '' }), failureText: 'F9-FAILURE' });
      const wire = mod.createBw2Wire(facade);
      const deps = {
        runTool: async () => ({ text: '', added: [], calls: 1 }),
        searchStoredCorpus: async () => ({ records: encyclopedia }), warmEncyclopedia: async () => true, encyclopediaReady: () => true, encyclopediaRow: TOOLSF9.encyclopediaRow,
        ask: async ({ user }) => { const count = (user.match(/^\[\d+\] /gmu) || []).length; return JSON.stringify({ d: Object.fromEntries(Array.from({ length: count }, (_, i) => [String(i + 1), 1])) }); },
        callWriter: async ({ onText }) => { for (const piece of chunk(writerText)) onText(piece); return { usage: { input_tokens: 1, output_tokens: 1 }, stop_reason: 'end_turn', content: [] }; },
        runnerLookup: () => async () => [],
      };
      const out = await mod.runBw2Turn({ question: Q_F9, messages: [{ role: 'user', content: Q_F9 }], mode: 'brief', band: 'adult', system: 'SYSTEM', model: 'writer-model', maxTokens: 4096, providerUrl: 'https://api.anthropic.invalid/v1/messages', headers: {}, libFlagValue: '', libToken: '', lessonsToken: '', onLessonRows: null, takhrijWired: false, wire, requestStartedAt: Date.now(), env: { BW2_RETRIEVAL_MS: '400', BW2_JUDGE_MS: '400', ...env }, runtime: '', continueWhenNotCovered: false, deps,
        cards: { buildSourceTag: () => ({ tag: '<source url="https://example.invalid/f9"></source>' }), buildBookTag: (row) => ({ tag: '<book book="' + row.recordId + '">' + row.bookTitle + '</book>' }), encyclopediaCards, max: 3 } });
      const text = deltasOf(framesOf(target)).join('');
      return { out, text, cards: (text.match(/<(?:book|source)\b[^>]*>/gu) || []).length, line: GLOBAL_LINE.test(text), mark: / — الموسوعة الفقهية الكويتية/u.test(text) };
    };
    const one = await driveTurn(BW2F9, { writerText: 'يجوز المسح على الجوربين إذا لبسهما على طهارة [[1]].', encyclopedia: [ROW_A], encyclopediaCards: true });
    ok('4d one unit cites the encyclopedia row and its card follows it: the card names the row, no mark, NO global line',
      one.cards === 1 && !one.mark && !one.line && one.out.telemetry.unitsReleased === 1, ascii(one.text));
    const two = await driveTurn(BW2F9, { writerText: 'يجوز المسح على الجوربين إذا لبسهما على طهارة [[1]].\n\nومدته يوم وليلة للمقيم وثلاثة أيام بلياليها للمسافر [[1]].', encyclopedia: [ROW_A], encyclopediaCards: true });
    ok('4e two units cite it, the second marked (the card went out under the first): no global line (unchanged)', two.cards === 1 && two.mark && !two.line, ascii(two.text));
    // MEASURED here: with the encyclopedia card switch off, a row's FIRST citing unit gets neither a card (the switch blocks it)
    // nor a mark (cardEligible is a per-ref map, so the card is predicted); the row is unnamed and the line is right. (A
    // heading's citation never enters `cited`: the heading path registers no citation, so a heading cannot draw the line.)
    // re-cut 2026-11-07 (brain35-3 X6; owner: yes): the card the switch refuses is a refused card, so the citing unit now carries
    // the mark (4f2); the one-unnamed-row shape is a unit that already ends on a dash tail of its own (the mark site writes none).
    const unnamed = await driveTurn(BW2F9, { writerText: 'يجوز المسح على الجوربين إذا لبسهما على طهارة — كما في الموسوعة [[1]].', encyclopedia: [ROW_A], encyclopediaCards: false });
    ok('4f a cited encyclopedia row with no card (the switch off) and no mark (the unit ends on its own dash tail): the line, once',
      unnamed.cards === 0 && !unnamed.mark && unnamed.line && (unnamed.text.match(GLOBAL_LINE) || []).length === 1, ascii(unnamed.text));
    const refused = await driveTurn(BW2F9, { writerText: 'يجوز المسح على الجوربين إذا لبسهما على طهارة [[1]].', encyclopedia: [ROW_A], encyclopediaCards: false });
    ok('4f2 the same unit with the switch off: the card is refused, so the unit carries the mark and no line is written (X6 + D4)',
      refused.cards === 0 && refused.mark && !refused.line, ascii(refused.text));
    const TWO_ARTICLES = 'يجوز المسح على الجوربين إذا لبسهما على طهارة [[1, 2]].\n\nومدته يوم وليلة للمقيم وثلاثة أيام بلياليها للمسافر [[1]].\n\nوالجورب ما يلبس على القدم من صوف أو قطن [[2]].';
    const twoArticles = await driveTurn(BW2F9, { writerText: TWO_ARTICLES, encyclopedia: [ROW_A, ROW_B], encyclopediaCards: false });
    ok('4g two articles under one mark (the switch off; both rows cited once before, so the second and third units reach the mark): the repeated mark names the second article too, no global line',
      twoArticles.cards === 0 && twoArticles.mark && !twoArticles.line && twoArticles.out.telemetry.unitsReleased === 3, ascii(twoArticles.text));
    // the mutants, on twins of the two modules (the before-writing twin imports the bw2-units twin for the repeated-mark seam)
    const twinPair = async (unitsFrom, unitsTo, bw2From, bw2To, tag) => {
      const unitsSrc = read('lib/bw2-units.js');
      const bw2Src = read('lib/before-writing-v2.js');
      // brain35-3 X5: a seam may be a list (one mutant that disarms the same fact in two places), and the units twin is handed back
      const list = (x) => x == null ? [] : Array.isArray(x) ? x : [x];
      const seams = (src, from) => list(from).every((one) => src.split(one).length === 2);
      const apply = (src, from, to) => list(from).reduce((acc, one, i) => acc.split(one).join(list(to)[i]), src);
      if (unitsFrom && !seams(unitsSrc, unitsFrom)) return { ok: false, reason: 'units seam' };
      if (bw2From && !seams(bw2Src, bw2From)) return { ok: false, reason: 'bw2 seam' };
      const abs = (src, dir) => src.replace(/from\s+(['"])(\.[^'"]*)\1/gu, (_a, q, spec) => 'from ' + q + pathToFileURL(path.resolve(REPO, dir, spec)).href + q);
      const unitsTmp = path.join(REPO, 'lib', '.mut-f9-units-' + tag + '.mjs');
      const bw2Tmp = path.join(REPO, 'lib', '.mut-f9-bw2-' + tag + '.mjs');
      fs.writeFileSync(unitsTmp, abs(unitsFrom ? apply(unitsSrc, unitsFrom, unitsTo) : unitsSrc, 'lib'));
      fs.writeFileSync(bw2Tmp, abs(bw2From ? apply(bw2Src, bw2From, bw2To) : bw2Src, 'lib').split(pathToFileURL(path.join(REPO, 'lib', 'bw2-units.js')).href).join(pathToFileURL(unitsTmp).href));
      try { const units = await import(pathToFileURL(unitsTmp).href); return { ok: true, units, mod: await import(pathToFileURL(bw2Tmp).href + '?m=' + Date.now()) }; } catch (e) { return { ok: false, reason: String(e && e.message) }; } finally { fs.rmSync(unitsTmp, { force: true }); fs.rmSync(bw2Tmp, { force: true }); }
    };
    const m5 = await twinPair("        if (mark && mark === lastMark) { markedRows.push(...verdict.cited); /* ITEM 35-D2 R6 (brain35-2 F9): the paragraph above named the same source: these rows are named too */ } else if (mark) {",
      "        if (mark && mark === lastMark) { /* mutant: a repeated mark names nothing */ } else if (mark) {", null, null, 'repeat');
    ok('F9 MUTANT repeated-mark seam applied and loaded', m5.ok, m5.reason);
    // re-cut 2026-11-07 (brain35-3 X5; owner decision D4, DIAG3): the line no longer stands on WHICH rows are marked (one marked
    // row names the encyclopedia for the whole answer), so the push is read where it is made: the releaser's markedRows.
    const markedByRepeat = async (U2) => {
      const EA = { ref: 1, kind: 'encyclopedia', title: 'الموسوعة الفقهية الكويتية — مسح على الخفين', recordId: 'enc:A', text: MASAH, passage: MASAH, part: 37 };
      const EB = { ref: 2, kind: 'encyclopedia', title: 'الموسوعة الفقهية الكويتية — جورب', recordId: 'enc:B', text: ROW_B.snippet, passage: ROW_B.snippet, part: 37 };
      const rel = U2.createBw2Releaser({ rows: [EA, EB], emit: () => true, cards });
      // re-cut 2026-11-07 (brain35-3 X6): the second article is first cited by the SECOND unit (a unit citing both would mark both)
      rel.push('يجوز المسح على الجوربين إذا لبسهما على طهارة [[1]].\n\nوالجورب ما يلبس على القدم من صوف أو قطن [[2]].\n');
      const sum = await rel.end();
      return { a: sum.markedRows.includes(EA), b: sum.markedRows.includes(EB), marks: sum.sourceMarks };
    };
    const headMarked = await markedByRepeat(U);
    ok('F9 the repeated mark names the second article too: both rows in the releaser\'s markedRows under one mark (re-cut 2026-11-07, owner decision D4)', headMarked.a && headMarked.b && headMarked.marks === 1, JSON.stringify(headMarked));
    ok('F9 MUTANT KILLED: without the repeated-mark push the second article is not in markedRows',
      m5.ok && (await markedByRepeat(m5.units)).b === false, m5.ok ? JSON.stringify(await markedByRepeat(m5.units)) : m5.reason);
    // re-cut 2026-11-07 (brain35-3 X5; owner decision D4): a shown card is read in two places now (the F9 filter and the
    // named-somewhere test); one mutant disarms both, or the other keeps the line away and the row is vacuous.
    const m6 = await twinPair(null, null, [
      "  const encycUnnamed = encycCited.filter((row) => !encycMarked.includes(row) && !encycShown.includes(row)); // ITEM 35-D2 R6 (brain35-2 F9): named by a mark or by a shown card",
      "  const encycNamedSomewhere = encycMarked.length > 0 || encycShown.length > 0 || "], [
      "  const encycUnnamed = encycCited.filter((row) => !encycMarked.includes(row)); // mutant: a shown card names nothing",
      "  const encycNamedSomewhere = encycMarked.length > 0 || /* mutant: a shown card names nothing */ "], 'shown');
    ok('F9 MUTANT shown-card seam applied and loaded', m6.ok, m6.reason);
    ok('F9 MUTANT KILLED: with the shown card not counted as a name the one-unit answer carries the line beside its card again',
      m6.ok && (await driveTurn(m6.mod, { writerText: 'يجوز المسح على الجوربين إذا لبسهما على طهارة [[1]].', encyclopedia: [ROW_A], encyclopediaCards: true })).line === true, m6.reason);

    // ── brain35-3 X5 (2026-11-07; DIAG3 D4; owner decision 2026-11-07: yes) · THE LINE ONLY WHEN THE ENCYCLOPEDIA IS NAMED NOWHERE ──
    // MEASURED (DIAG3 H4b, preview Q3/Q6): a SECOND encyclopedia row cited by a released unit whose card the emitter refused
    // (its support test) and whose mark the mark site skipped (a card predicted) was in neither markedRows nor
    // encyclopediaShown, so the line was written under an answer that already carried a Mawsu'a card and a Mawsu'a mark.
    // The reader sees a NAME, not a row: the line is written only when no encyclopedia row is marked, none is shown and no
    // released paragraph ends on the mark. 4f (one unnamed row, nothing named) keeps its line; 4g (a marked row) keeps none.
    // Row B here supports the FIRST unit (so the tail test, which reads the whole answer, would name it) while the second
    // unit, which cites it, shares no word with it (so its card is refused) -- the Q3 Hanbali shape in miniature.
    const ROW_B2 = { id: 'F99903', part: 37, term: 'جورب', snippet: 'الجورب ما يلبس على القدم من صوف أو قطن، ويجوز المسح على الجوربين إذا لبسهما على طهارة عند من أجازه من أهل العلم.' };
    const CARDED_PLUS_UNNAMED = 'يجوز المسح على الجوربين إذا لبسهما على طهارة [[1]].\n\nوهذا الحكم مبني على التيسير ورفع الحرج [[2]].';
    const named = await driveTurn(BW2F9, { writerText: CARDED_PLUS_UNNAMED, encyclopedia: [ROW_A, ROW_B2], encyclopediaCards: true });
    // re-cut 2026-11-07 (brain35-3 X6): the second unit, its card refused, now carries the mark; the line stays away either way
    ok('4h row A carded under the first unit, row B cited by the second (released, its card refused by the support test -> its mark): NO global line',
      named.cards === 1 && named.mark && !named.line && named.out.telemetry.unitsReleased === 2, ascii(named.text));
    const m7 = await twinPair(null, null, "  const encyc = encycNamedSomewhere || !encycUnnamed.length ? '' : encyclopediaTail(encycUnnamed, String(wire.sent || ''), null)",
      "  const encyc = !encycUnnamed.length ? '' : encyclopediaTail(encycUnnamed, String(wire.sent || ''), null) /* mutant: a named encyclopedia does not stop the line */", 'named');
    ok('X5 MUTANT named-somewhere seam applied and loaded', m7.ok, m7.reason);
    // re-cut 2026-11-07 (brain35-3 X6): a refused card now draws a mark, so the unnamed row is one OWED over the per-unit cap (a
    // unit citing two rows that both carry its sentence: the first card goes out, the second is owed and, cited no more, unnamed)
    const ROW_A2 = { id: 'F99904', part: 37, term: 'خف', snippet: MASAH };
    const TWO_SUPPORTING = 'يجوز المسح على الجوربين إذا لبسهما على طهارة [[1, 2]].';
    // (CC43 K2, 2026-12-26: with the row of K not set the second row's card -- its passage carries the sentence -- goes out after the last paragraph, so
    // no row is owed and unnamed here; rows 4i and X5 pin the owed shape and stand with K's row off; row 4i-K holds the turn with it not set)
    const K_OFF_F9 = { CC43_K_CARDS: 'off' };
    const owedShape = await driveTurn(BW2F9, { writerText: TWO_SUPPORTING, encyclopedia: [ROW_A, ROW_A2], encyclopediaCards: true, env: K_OFF_F9 });
    ok('4i a unit citing two supporting encyclopedia rows: one card (the cap), the other row owed and unnamed, no mark, NO line (a card names the encyclopedia) [the row of CC43 K off]',
      owedShape.cards === 1 && !owedShape.mark && !owedShape.line, ascii(owedShape.text));
    ok('X5 MUTANT KILLED: without encycNamedSomewhere the owed second row draws the line beside the shown card again [the row of CC43 K off]',
      m7.ok && (await driveTurn(m7.mod, { writerText: TWO_SUPPORTING, encyclopedia: [ROW_A, ROW_A2], encyclopediaCards: true, env: K_OFF_F9 })).line === true, m7.reason);
    const paidShape = await driveTurn(BW2F9, { writerText: TWO_SUPPORTING, encyclopedia: [ROW_A, ROW_A2], encyclopediaCards: true });
    ok('4i-K [CC43 K2] the same unit with the row of K not set: the first row\'s card under the sentence and the second row\'s after the last paragraph -- two cards, nothing but the two cards after the sentence, no mark, NO line; the turn counts one card at the end and none never supported',
      paidShape.cards === 2 && !paidShape.mark && !paidShape.line && paidShape.out.telemetry.cardsAtEnd === 1 && paidShape.out.telemetry.cardsNeverSupported === 0 && paidShape.out.telemetry.cardsSent === 2
      && paidShape.text.startsWith(owedShape.text) && /^\n<book\b[^>]*>[^<]*<\/book>$/u.test(paidShape.text.slice(owedShape.text.length)) && !('cardsAtEnd' in owedShape.out.telemetry),
      ascii(JSON.stringify([paidShape.cards, paidShape.line, paidShape.out.telemetry.cardsAtEnd, paidShape.text.startsWith(owedShape.text), paidShape.text.slice(owedShape.text.length).length])));

    // ── brain35-3 X6 (2026-11-07; DIAG3 D4 companion; owner: yes) · THE MARK SITE PREDICTS WHAT THE EMITTER WILL DO ──────
    // MEASURED (DIAG3 H4b, preview Q3): the Hanbali paragraph cited a fresh encyclopedia row; the mark site skipped its mark
    // (a card predicted) and the emitter refused the card (support) -- the paragraph carried nothing. One card plan per unit
    // (planCards) is computed before the unit is sent and read by both sites: a refused card (support, dedup, the switch, the
    // per-unit cap) leaves the mark and the rows in markedRows; a card that goes out leaves no mark, as before.
    const relX6 = async (U2, rows, text, cardsOpt) => { const out = []; const rel = U2.createBw2Releaser({ rows, emit: (p) => { out.push(p); return true; }, cards: cardsOpt }); rel.push(text + '\n'); const sum = await rel.end(); return { text: out.join(''), sum }; };
    const EA6 = { ref: 1, kind: 'encyclopedia', title: 'الموسوعة الفقهية الكويتية — مسح على الخفين', recordId: 'enc:A6', publisher: ENC.title.split(' — ')[0], text: MASAH, passage: MASAH, part: 37 };
    const encycOn = { ...cards, encyclopediaCards: true };
    const ENC_MARK = ' — الموسوعة الفقهية الكويتية.';
    const UNSUPPORTED_ENC = 'والأحوط أن يخلع الجورب عند الشك [[1]].'; // no content word of the row: the card test fails, the unit is released (MEASURED: x6-probe)
    const x6a = await relX6(U, [EA6], UNSUPPORTED_ENC, encycOn);
    ok('X6a a unit citing a fresh encyclopedia row whose card fails the support test: the mark and the row in markedRows, no card',
      x6a.text.includes(ENC_MARK) && x6a.sum.markedRows.includes(EA6) && !x6a.text.includes('<book'), ascii(x6a.text));
    const x6b = await relX6(U, [EA6], 'يجوز المسح على الجوربين إذا لبسهما على طهارة [[1]].', encycOn);
    ok('X6b a unit whose encyclopedia card passes: the card, no mark, the row not in markedRows',
      x6b.text.includes('<book') && !x6b.text.includes(' — الموسوعة') && !x6b.sum.markedRows.includes(EA6), ascii(x6b.text));
    const x6c = await relX6(U, [PAGE], 'والظن لا يغني من الحق شيئا [[1]].', cards);
    // re-cut 2026-11-09 (brain35-5f F-D2i, R1): the row its card deferred as unsupported is no longer the mark's source -- no mark, and
    // (its only cited row unsupported) no markedRows entry; no card
    ok('X6c a page row the same way: its card refused (A-3 b: owed, unsupported) -> no mark « — ابن باز», the row not in markedRows, no card',
      !x6c.text.includes(' — ' + IBN_BAZ) && !x6c.sum.markedRows.includes(PAGE) && !x6c.text.includes('<source'), ascii(x6c.text));
    const x6d = await relX6(U, [PAGE], PAGE_TEXT + ' [[1]].', cards);
    ok('X6d ...and supported: the card, no mark', x6d.text.includes('<source') && !x6d.text.includes(' — ' + IBN_BAZ), ascii(x6d.text));
    const x6e = await relX6(U, [EA6], UNSUPPORTED_ENC + '\n\nيجوز المسح على الجوربين إذا لبسهما على طهارة [[1]].', encycOn);
    ok('X6e the row cited again by a later unit its card would support: no card (the row is not fresh, and an encyclopedia row is never owed), the second unit under the first\'s mark (repeated, written once), the row pushed twice',
      x6e.text.includes(ENC_MARK) && !x6e.text.includes('<book') && (x6e.text.match(/الموسوعة الفقهية الكويتية/gu) || []).length === 1 && x6e.sum.markedRows.filter((row) => row === EA6).length === 2, ascii(x6e.text));
    ok('X6 the emitter is sent the plan, not a second evaluation: emitCards takes the plan and the support test is read in planCards only',
      read('lib/bw2-units.js').includes('const emitCards = (plan) => {') && read('lib/bw2-units.js').includes('emitCards(cardPlan);')
      && read('lib/bw2-units.js').includes('const willShowCard = cardPlan.sending.length > 0;') && !read('lib/bw2-units.js').includes('const owedWillShow'));
    const m8 = await twinPair("      const willShowCard = cardPlan.sending.length > 0;",
      "      const willShowCard = (cards && verdict.cited.some((row) => !citedSet.has(row) && (!cards.isEligible || cards.isEligible(row)))) || cardPlan.sending.length > 0; // mutant: the old prediction (a fresh eligible row is a card)", null, null, 'predict');
    ok('X6 MUTANT old-prediction seam applied and loaded', m8.ok, m8.reason);
    ok('X6 MUTANT KILLED: with the old prediction the refused encyclopedia card leaves the unit unmarked again',
      m8.ok && !(await relX6(m8.units, [EA6], UNSUPPORTED_ENC, encycOn)).text.includes(ENC_MARK), m8.reason);

    // ── brain35-5e G10 (2026-11-09; DIAG6 G10, from our batches 4753fea7) · NO MARK THAT REPEATS THE WORK ITS SENTENCE NAMES ────
    // MEASURED (DIAG6 G10-mark-repeats-book, preview Q3): six lines «البخاري في صحيحه — صحيح البخاري», «مسلم في صحيحه — صحيح مسلم» …:
    // each cited row's card was deferred (A-3 b) and X6 appended the row's own book title, the very work the line names. A mark M
    // is not appended when EVERY distinctive word of M (folded; a leading «لل» read as «ال», a leading «و» dropped; minus the genre
    // words صحيح / سنن / مسند / … / الأوسط and the particles ابن / بن / أبو / … / إلى) stands in the unit as a whole word (one
    // proclitic «و ف ب ل ك», or «لل» before an article word, allowed); the rows go to markedRows exactly as if it had been.
    // Claude's ruling: EVERY distinctive word, the article kept («حق المسلم على المسلم» keeps «— صحيح مسلم»).
    {
      // copied from the DIAG6 harness G10-mark-repeats-book.mjs (its Q3, copied from the EXT report; its SYNTHETIC rows; the page's six lines)
      const Q3G10 = 'ما صحة حديث: «إن هذا القرآن أنزل على سبعة أحرف فاقرؤوا ما تيسر منه» ومن رواه؟';
      const G10_TEXT = (title) => title + '. حدثنا فلان عن عمر بن الخطاب رضي الله عنه قال: سمعت هشام بن حكيم يقرأ سورة الفرقان … فقال رسول الله صلى الله عليه وسلم: «إن هذا القرآن أنزل على سبعة أحرف، فاقرءوا ما تيسر منه».';
      const G10_ROW = (title, author, i, text = G10_TEXT(title)) => ({ ref: i + 1, kind: 'lib_book', title, bookTitle: title, author, locator: '', recordId: 'SYN-G10-' + i, subjectId: 'FC-00900' + i, url: '', text, fullText: text, passage: text, locatorSpan: {} });
      const G10_BOOKS = [['صحيح البخاري', 'البخاري'], ['صحيح مسلم', 'مسلم'], ['سنن أبي داود', 'أبو داود'], ['السنن الكبرى للنسائي', 'النسائي'], ['صحيح ابن حبان', 'ابن حبان'], ['مسند أحمد', 'أحمد بن حنبل']];
      const G10_ROWS = G10_BOOKS.map(([t, a], i) => G10_ROW(t, a, i));
      const G10_LINES = ['البخاري في صحيحه', 'مسلم في صحيحه', 'أبو داود في سننه', 'النسائي في سننه الكبرى والصغرى', 'ابن حبان في صحيحه', 'الإمام أحمد في مسنده'];
      const relG10 = async (U2, rows, units) => {
        const out = [];
        const rel = U2.createBw2Releaser({ rows, mode: 'brief', emit: (p) => { out.push(p); return true; }, takhrij: null, cards, askedMatn: '', sourceQuestion: false, leadLine: '', holdUncitedRulings: true, question: Q3G10 });
        for (const u of units) rel.push(u + '\n\n');
        const sum = await rel.end();
        return { text: out.join(''), sum };
      };
      const ownMarkLines = (text) => G10_BOOKS.filter(([t]) => text.includes(' — ' + t));
      const COMPS = {
        K3: G10_LINES.map((l, i) => '- ' + l + ' [[' + (i + 1) + ']]'),
        K4: G10_LINES.map((l, i) => l + ' [[' + (i + 1) + ']].'),
        K5: ['وقد أخرجه:', ...G10_LINES.map((l, i) => '- ' + l + ' [[' + (i + 1) + ']]')],
      };
      const g10 = {};
      for (const [k, units] of Object.entries(COMPS)) g10[k] = await relG10(U, G10_ROWS, units);
      ok('G10-1 K3 (a bullet list «- البخاري في صحيحه [[1]]» …): no line carries « — <its own book>», all six lines released, the six rows in markedRows',
        ownMarkLines(g10.K3.text).length === 0 && G10_LINES.every((l) => g10.K3.text.includes(l)) && G10_ROWS.every((r) => g10.K3.sum.markedRows.includes(r)), ascii(g10.K3.text));
      ok('G10-2 K4 (each line a sentence) and K5 (a lead-in, then the list): no line carries « — <its own book>»',
        ownMarkLines(g10.K4.text).length === 0 && ownMarkLines(g10.K5.text).length === 0 && G10_LINES.every((l) => g10.K4.text.includes(l) && g10.K5.text.includes(l)), ascii(g10.K4.text + ' || ' + g10.K5.text));
      // SYNTHETIC controls (probe-g10-controls / probe-g10-cap in BRAIN35-FIX5E-evidence): an attributed unit whose row carries it
      // passes the credit test and its card test too, so it reaches the mark site through the per-turn card cap -- three supported
      // units first (three cards, max 3), then the control, whose card the cap refuses. «حق المسلم …» needs no cap (its card is
      // deferred by the A-3 b support test).
      const OFF_TEXT = 'كتاب الطهارة. باب فضل الوضوء وما جاء في إسباغه على المكاره.';
      const MUSLIM = G10_ROW('صحيح مسلم', 'مسلم', 0, OFF_TEXT);
      const FILL_S = ['يجوز المسح على الجوربين إذا لبسهما على طهارة كاملة.', 'ومدة المسح يوم وليلة للمقيم وثلاثة أيام بلياليها للمسافر.', 'ويبطل المسح بخلع الجورب أو انتهاء المدة عند جمهور أهل العلم.'];
      const FILL = FILL_S.map((t, i) => ({ ...G10_ROW('كتاب الفقه ' + (i + 1), 'مؤلف', i, t), recordId: 'SYN-CAP-' + (i + 1) }));
      const FILL_UNITS = FILL_S.map((t, i) => t.replace(/\.$/u, '') + ' [[' + (i + 1) + ']].');
      const FATH = G10_ROW('فتح الباري', 'ابن حجر', 3, 'قال ابن حجر: والمراد بالأحرف السبعة سبعة أوجه من المعاني المتقاربة بألفاظ مختلفة.');
      const TARIKH = G10_ROW('التاريخ الكبير للبخاري', 'البخاري', 3, 'قال البخاري: فلان بن فلان فيه نظر ولا يتابع على حديثه.');
      const p1 = await relG10(U, [...FILL, FATH], [...FILL_UNITS, 'وقال ابن حجر: والمراد بالأحرف السبعة سبعة أوجه من المعاني المتقاربة بألفاظ مختلفة [[4]].']);
      ok('G10-3 SYNTHETIC «وقال ابن حجر: …» citing «فتح الباري» (its card refused by the cap) -> the mark « — فتح الباري» as today (pinned)', p1.text.includes('مختلفة — فتح الباري.'), ascii(p1.text));
      // re-cut 2026-11-09 (brain35-5f F-D2i, R7): the input rebuilt on the cap path -- a SUPPORTED «صحيح مسلم» row whose card the per-turn cap
      // refuses (three supported units first, as G10-3 / G10-5); the expectation unchanged (the article: «المسلم» is not «مسلم»). SYNTHETIC row text.
      const MUSLIM_CAP = G10_ROW('صحيح مسلم', 'مسلم', 3, "حق المسلم على المسلم خمس: رد السلام، وعيادة المريض، واتباع الجنائز، وإجابة الدعوة، وتشميت العاطس.");
      const p2 = await relG10(U, [...FILL, MUSLIM_CAP], [...FILL_UNITS, 'حق المسلم على المسلم خمس [[4]].']);
      ok('G10-4 SYNTHETIC «حق المسلم على المسلم خمس» citing «صحيح مسلم» -> the mark « — صحيح مسلم» as today (pinned: «المسلم» is not the whole word «مسلم»)', p2.text.includes('خمس — صحيح مسلم.'), ascii(p2.text));
      // brain35-5f F-D2i-4 (order FIX5F): the same unit on a support-DEFERRED «صحيح مسلم» row (its card deferred by the A-3 b support test) -> no mark, no markedRows entry
      const p2d = await relG10(U, [MUSLIM], ['حق المسلم على المسلم خمس [[1]].']);
      ok('F-D2i-4 SYNTHETIC «حق المسلم على المسلم خمس» citing a support-deferred «صحيح مسلم» row -> no mark, the row not in markedRows',
        p2d.text.includes('حق المسلم على المسلم خمس.') && !p2d.text.includes(' — صحيح مسلم') && !p2d.sum.markedRows.includes(MUSLIM), ascii(p2d.text));
      const p3 = await relG10(U, [...FILL, TARIKH], [...FILL_UNITS, 'قال البخاري: فلان بن فلان فيه نظر ولا يتابع على حديثه [[4]].']);
      ok('G10-5 SYNTHETIC «قال البخاري: …» citing «التاريخ الكبير للبخاري» -> the mark as today (pinned: «التاريخ» is not in the unit)', p3.text.includes('حديثه — التاريخ الكبير للبخاري.'), ascii(p3.text));
      const p4 = await relG10(U, [...FILL, TARIKH], [...FILL_UNITS, 'قال البخاري في التاريخ: فلان بن فلان فيه نظر ولا يتابع على حديثه [[4]].']);
      ok('G10-6 SYNTHETIC «قال البخاري في التاريخ: …» citing «التاريخ الكبير للبخاري» -> no mark, the row in markedRows',
        p4.text.includes('ولا يتابع على حديثه.') && !p4.text.includes(' — التاريخ الكبير') && p4.sum.markedRows.includes(TARIKH), ascii(p4.text));
      // SYNTHETIC: a Mawsu'a paragraph naming the work in full (the switch off: its card is refused, the 4f2 shape)
      const encNamed = await driveTurn(BW2F9, { writerText: 'وذكرت الموسوعة الفقهية الكويتية أنه يجوز المسح على الجوربين إذا لبسهما على طهارة [[1]].', encyclopedia: [ROW_A], encyclopediaCards: false });
      ok('G10-7 SYNTHETIC a Mawsu\'a paragraph that names «الموسوعة الفقهية الكويتية» in full -> no mark and no «المصدر: الموسوعة الفقهية الكويتية.» line',
        !encNamed.mark && !encNamed.line && encNamed.text.includes('الموسوعة الفقهية الكويتية أنه'), ascii(encNamed.text));
      // the mutant: the names-the-work test removed -> G10-1 red
      const mG10 = await twinPair('        if (mark && mark !== lastMark && unitNamesWork(value, mark)) lastMark = mark;', '        // mutant: the names-the-work test removed', null, null, 'g10');
      ok('G10 MUTANT names-the-work seam applied and loaded', mG10.ok, mG10.reason);
      ok('G10 MUTANT KILLED: without the test the K3 lines carry « — <their own book>» again',
        mG10.ok && ownMarkLines((await relG10(mG10.units, G10_ROWS, COMPS.K3)).text).length > 0, mG10.reason);
    }
  }
  // ── 5. the verse card ──
  const AYAH = 'وَلَوْ أَنَّا كَتَبْنَا عَلَيْهِمْ أَنِ اقْتُلُوا أَنفُسَكُمْ';
  const VERSE = '<verse surah_num="4" ayah="66"></verse>';
  const QUOTING = 'واستدل بقوله تعالى: ﴿' + AYAH + '﴾ على أن حب الوطن غريزي';
  const VROW = { ref: 1, kind: 'fatwa', title: 'حب الوطن', url: 'https://x.invalid/1', publisher: 'العجلوني', scholarId: 'x', recordId: '1', text: QUOTING + ' في الإنسان.', passage: QUOTING + ' في الإنسان.' };
  ok('5a a verse unit is read by its surah and ayah, and the mushaf says which text quotes it',
    U.verseUnitRef(VERSE) === '4:66' && U.verseUnitRef('<verse surah_num="4"></verse>') === ''
    && U.textQuotesVerse('وقال تعالى: ﴿' + AYAH + '﴾', '4:66') === true && U.textQuotesVerse('كلام بلا آية', '4:66') === false);
  const early = await drive(U, VERSE + '\n' + QUOTING + ' [[1]].\nوهذا هو الصحيح في معناه [[1]].', [VROW], false);
  const earlyPieces = early.pieces.map((p) => (p.includes('<verse') ? 'VERSE' : 'PROSE'));
  ok('5b a verse card written BEFORE the sentence that quotes it goes out directly after that sentence',
    earlyPieces.join(',') === 'PROSE,VERSE,PROSE', JSON.stringify(earlyPieces) + ' ' + ascii(early.text));
  const late = await drive(U, QUOTING + ' [[1]].\n' + VERSE, [VROW], false);
  ok('5c a verse card written after it is left where it is', late.pieces.map((p) => (p.includes('<verse') ? 'VERSE' : 'PROSE')).join(',') === 'PROSE,VERSE');
  const never = await drive(U, 'حب الوطن غريزة في الإنسان لا يمدح بها ولا يذم [[1]].\n' + VERSE, [{ ...VROW, text: 'حب الوطن غريزة في الإنسان لا يمدح بها ولا يذم.', passage: 'حب الوطن غريزة في الإنسان لا يمدح بها ولا يذم.' }], false);
  ok('5d a verse card no released unit quotes is still sent, where the writer put it', never.text.includes('<verse'), ascii(never.text));

  // ── 6. the mutants ──
  const twin = async (transform, tag) => {
    const src = read('lib/bw2-units.js');
    const mutated = transform(src);
    if (mutated === src) return { changed: false };
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ustaz-marks-' + tag + '-'));
    const file = path.join(tmp, 'bw2-units.mjs');
    fs.writeFileSync(file, mutated.replace(/from\s+(['"])(\.[^'"]*)\1/gu,
      (_a, q, spec) => 'from ' + q + pathToFileURL(path.resolve(REPO, 'lib', spec)).href + q), 'utf8');
    try { return { changed: true, mod: await import(pathToFileURL(file).href + '?t=' + Date.now()) }; } catch (e) { return { changed: true, error: String(e && e.message) }; } finally {
      try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* temp only */ }
    }
  };
  const m1 = await twin((s) => s.replace('          sourceMarks += 1;', '          sourceMarks += 0; value = value; // mutant: the mark is never written').replace(/value = tail \? value\.slice\(0, tail\.index\)[^\n]*\n/u, '          // mutant: no mark\n'), 'mark');
  ok('6a MUTANT mark seam applied and loaded', m1.changed && m1.mod, m1.error);
  ok('6a MUTANT KILLED: without the mark the second paragraph names nothing',
    !!m1.mod && (await drive(m1.mod, PAGE_TEXT + ' [[1]].\nوهي تنهى كذلك عن اتباع الظن [[1]].', [PAGE])).sum.sourceMarks === 0, m1.error);
  // re-cut 2026-11-07 (brain35-3 X6): the mark site and the emitter read ONE plan, so a mark and the card it stands in for can no
  // longer both go out; the owed path now lives in the plan (an owed card comes back under the unit that supports it).
  const owedBack = await drive(U, PAGE_TEXT + ' [[1, 2]].\n' + BOOK_TEXT + ' [[2]].', [PAGE, BOOK]);
  ok('6b the owed book card comes back under the unit that supports it: the card, no mark', owedBack.sum.sourceMarks === 0 && owedBack.text.includes('<book'), ascii(owedBack.text));
  const m2 = await twin((s) => s.replace('      if (owedCards.has(row) && supportsCard(row)) { pieces.push({ tag: owedCards.get(row), row }); owedCards.delete(row); }', '      if (false) { /* mutant: an owed card never comes back */ }'), 'owed');
  ok('6b MUTANT owed seam applied and loaded', m2.changed && m2.mod, m2.error);
  ok('6b MUTANT KILLED: with no owed card coming back the second unit carries a mark and no book card',
    !!m2.mod && (await drive(m2.mod, PAGE_TEXT + ' [[1, 2]].\n' + BOOK_TEXT + ' [[2]].', [PAGE, BOOK])).sum.sourceMarks === 1 && !(await drive(m2.mod, PAGE_TEXT + ' [[1, 2]].\n' + BOOK_TEXT + ' [[2]].', [PAGE, BOOK])).text.includes('<book'), m2.error);
  const m3 = await twin((s) => s.replace('      if (ref && !textQuotesVerse(text, ref)) {', '      if (false) { // mutant: the verse card never waits'), 'verse');
  ok('6c MUTANT verse seam applied and loaded', m3.changed && m3.mod, m3.error);
  ok('6c MUTANT KILLED: without the wait the verse card goes out before the sentence that quotes it',
    !!m3.mod && (await drive(m3.mod, VERSE + '\n' + QUOTING + ' [[1]].', [VROW], false)).pieces.map((p) => (p.includes('<verse') ? 'VERSE' : 'PROSE')).join(',') === 'VERSE,PROSE', m3.error);

  // brain35-2 F7: the connector strip removed -> FC-004377's mark ends on «و…» again
  const m4 = await twin((s) => s.replace(".replace(/\\s+\\S*$/u, '').replace(CONNECTOR_END_RE, '') + '\\u2026' : mark;", ".replace(/\\s+\\S*$/u, '') + '\\u2026' : mark; // mutant: the connector stays"), 'connector');
  ok('F7 MUTANT connector seam applied and loaded', m4.changed && m4.mod, m4.error);
  ok('F7 MUTANT KILLED: without the connector strip FC-004377\'s mark ends on a bare «و» again',
    !!m4.mod && /\sو…$/u.test(m4.mod.shortSourceMark(FC4377)), m4.mod ? ascii(m4.mod.shortSourceMark(FC4377)) : m4.error);

  // brain35-5d F-D6a: the fallback removed -> the three DIAG5 H6 titles are cut with «…» again (the first F-D6a row red)
  {
    const mD6a = await twin((s) => s.replace("  const short = row.kind === 'lib_book' && mark.length > SOURCE_MARK_MAX ? workShortName(row) : '';", "  const short = ''; // mutant: no short name before the cut"), 'd6a');
    ok('F-D6a MUTANT fallback seam applied and loaded', mD6a.changed && mD6a.mod, mD6a.error);
    const marksM = D6A_ROWS && mD6a.mod ? D6A_ROWS.D6A.map(([t, a, id]) => mD6a.mod.shortSourceMark(D6A_ROWS.bookRow(t, a, id))) : [];
    ok('F-D6a MUTANT KILLED: without the fallback the three titles are cut with «…» again',
      marksM.length === 3 && marksM.every((m) => m.endsWith('…')), mD6a.mod ? ascii(JSON.stringify(marksM)) : mD6a.error);
  }

  // brain35-5g K2: the refusal removed -> the tail drop leaves \u00ab\u0628\u062f\u0627\u0626\u0639 \u0627\u0644\u0635\u0646\u0627\u0626\u0639 \u0641\u064a\u00bb again (cleaned to \u00ab\u0628\u062f\u0627\u0626\u0639 \u0627\u0644\u0635\u0646\u0627\u0626\u0639\u00bb), not the whole title (K2-1 red)
  {
    const mK2 = await twin((s) => s.replace('markEndsOnStump(dropped) || dropped.split(', 'false && markEndsOnStump(dropped) || false && dropped.split('), 'k2');
    ok('K2 MUTANT refusal seam applied and loaded', mK2.changed && mK2.mod, mK2.error);
    const rowM = K2_ROWS && K2_ROWS.catRow('FC-003532');
    ok('K2 MUTANT KILLED: without the refusal the FC-003532 mark is no longer the whole title', !!mK2.mod && !!rowM && mK2.mod.shortSourceMark(rowM) !== rowM.bookTitle, mK2.mod && rowM ? ascii(mK2.mod.shortSourceMark(rowM)) : mK2.error);
  }

  // BRAIN-A C2: the own-noun exception removed -> the seven books lose their mark again
  {
    const mC2 = await twin((s) => s.replace('|| carriesEditorWord(cut)) return', '|| EDITORIAL_WORD_RE.test(cut)) return'), 'c2');
    ok('C2 MUTANT own-noun seam applied and loaded', mC2.changed && mC2.mod, mC2.error);
    const idsM = ['FC-002530', 'FC-003416', 'FC-003998', 'FC-005720', 'FC-006040', 'FC-007194', 'FC-007344'];
    ok('C2 MUTANT KILLED: without the exception the seven books get no mark again', !!mC2.mod && !!C2_ROWS && idsM.every((id) => mC2.mod.shortSourceMark(C2_ROWS.catRow(id)) === ''), mC2.mod && C2_ROWS ? ascii(JSON.stringify(idsM.map((id) => mC2.mod.shortSourceMark(C2_ROWS.catRow(id))))) : mC2.error);
  }

  // ---------------------------------------------------------------- CC40 C (2026-12-26): TWO SMALLER ONES OF THE RELEASE
  // C2 A BOOK'S NAME IS NEVER CUT INSIDE A SENTENCE. MEASURED (LIVE22, the first answer; CC38 P4.D and order CC40's P0.c): a title of 42 characters went out
  // as its first six words and the ellipsis sign, inside the paragraph, before the full stop. The cap stands for whoever asks the short mark as before; the
  // release, where the turn asks (`titleWhole`), writes no mark that the cap would cut where the row's card is already on the reply, and the WHOLE name where
  // no card of the row is.
  // C1 A COLLECTOR BELOW THE TWO SHAYKHS IS NEVER ALONE in the writer's own telling. MEASURED (CC38 P4.C; P0.c): a report retold with no quotation marks,
  // closed by a credit the cited page states in the same words, went out with the name and no word of grade. Where the turn asks (`loneCollectors`) the
  // credit is held (lib/takhrij-lock.js holdLoneCollectors): never in a sentence that stands on its source letter for letter, never beside a grade, never
  // a credit that names either Shaykh, never in a unit that quotes a hadith, never on a question about a hadith's source.
  {
    const LK40 = await esm('lib/takhrij-lock.js'); const fs40 = require('fs');
    const src40 = (rel) => fs40.readFileSync(path.join(REPO, rel), 'utf8').replace(/\r\n/g, '\n');
    const rel40 = async (rows, text, more = {}, cardsOpt = cards) => { const out = []; const rel = U.createBw2Releaser({ rows, emit: (p) => { out.push(p); return true; }, cards: cardsOpt, ...more }); rel.push(text + '\n'); const sum = await rel.end(); return { text: out.join(''), sum }; };
    const DOTS = '\u2026'; const DASH = ' \u2014 ';
    const LONG40 = [BOOK.bookTitle, BOOK.bookTitle, BOOK.bookTitle, BOOK.bookTitle].join(' ');
    const LONGROW = { ref: 1, kind: 'lib_book', title: LONG40, bookTitle: LONG40, author: BOOK.author, recordId: 'FC-999940:0001', text: BOOK_TEXT, passage: BOOK_TEXT };
    const cut40 = U.shortSourceMark(LONGROW);
    ok('CC40-C2a THE SHORT MARK, WHOLE WHEN ASKED: a plain title over the cap is cut with the ellipsis sign for a caller that does not ask (as before), and comes back whole for one that asks; a name under the cap, a page row, an empty row are the same either way',
      LONG40.length > 40 && cut40.endsWith(DOTS) && cut40.length <= 41 && U.shortSourceMark(LONGROW, { whole: true }) === LONG40 && U.shortSourceMark(LONGROW, {}) === cut40 && U.shortSourceMark(LONGROW, { whole: 1 }) === cut40
      && U.shortSourceMark(BOOK, { whole: true }) === U.shortSourceMark(BOOK) && U.shortSourceMark(PAGE, { whole: true }) === IBN_BAZ && U.shortSourceMark(null, { whole: true }) === '',
      ascii(JSON.stringify([LONG40.length, cut40.length, cut40.endsWith(DOTS), U.shortSourceMark(LONGROW, { whole: true }).length])));
    const two40 = BOOK_TEXT.replace(/\.$/u, '') + ' [[1]].\n' + PAGE_TEXT.replace(/\.$/u, '') + ' [[1]].';
    const cardOn = await rel40([LONGROW], two40, { titleWhole: true }); const cardOff = await rel40([LONGROW], two40); const cardNo = await rel40([LONGROW], two40, { titleWhole: false });
    ok('CC40-C2b THE CARD CARRIES THE NAME: the second paragraph of a book whose card went out under the first, its title over the cap -- asked, no mark is written (no dash, no ellipsis sign; counted marksToCard 1) and both paragraphs go out; [control: not asked, or asked false] the cut mark with the ellipsis sign stands in the sentence, as before',
      cardOn.sum.released === 2 && cardOn.sum.cardsSent === 1 && !cardOn.text.includes(DOTS) && !cardOn.text.includes(DASH) && cardOn.sum.marksToCard === 1 && cardOn.sum.sourceMarks === 0 && !('marksWhole' in cardOn.sum)
      && cardOff.text.includes(DASH + cut40) && cardOff.sum.sourceMarks === 1 && !('marksToCard' in cardOff.sum) && cardNo.text === cardOff.text && cardOn.text === cardOff.text.replace(DASH + cut40, ''),
      ascii(JSON.stringify([cardOn.sum.released, cardOn.sum.cardsSent, cardOn.sum.marksToCard, cardOn.sum.sourceMarks, cardOff.sum.sourceMarks, cardOn.text.includes(DOTS), cardOff.text.includes(DOTS)])));
    const LONGROW2 = { ...LONGROW, ref: 2, recordId: 'FC-999941:0001', text: PAGE_TEXT, passage: PAGE_TEXT };
    const capped = { ...cards, max: 1 };
    const twoRows40 = BOOK_TEXT.replace(/\.$/u, '') + ' [[1]].\n' + PAGE_TEXT.replace(/\.$/u, '') + ' [[2]].';
    const wholeOn = await rel40([{ ...BOOK, ref: 1 }, LONGROW2], twoRows40, { titleWhole: true }, capped); const wholeOff = await rel40([{ ...BOOK, ref: 1 }, LONGROW2], twoRows40, {}, capped);
    ok('CC40-C2c NO CARD OF THE ROW, THE NAME WHOLE: a second book whose card the cap refused, its title over the cap -- asked, the mark is the whole title (counted marksWhole 1), no ellipsis sign; [control: not asked] the cut mark with the ellipsis sign, as before',
      wholeOn.sum.released === 2 && wholeOn.sum.cardsSent === 1 && wholeOn.text.includes(DASH + LONG40) && !wholeOn.text.includes(DOTS) && wholeOn.sum.marksWhole === 1 && wholeOn.sum.sourceMarks === 1 && !('marksToCard' in wholeOn.sum)
      && wholeOff.text.includes(DASH + cut40) && wholeOff.text.includes(DOTS) && !('marksWhole' in wholeOff.sum) && wholeOn.text === wholeOff.text.replace(DASH + cut40, DASH + LONG40),
      ascii(JSON.stringify([wholeOn.sum.released, wholeOn.sum.cardsSent, wholeOn.sum.marksWhole, wholeOn.sum.sourceMarks, wholeOff.sum.sourceMarks, wholeOn.text.includes(DOTS), wholeOff.text.includes(DOTS)])));

    // C1 -- the lock's side
    const TAB40 = '\u0627\u0644\u0637\u0628\u0631\u0627\u0646\u064a'; const BUKH40 = '\u0627\u0644\u0628\u062e\u0627\u0631\u064a';
    const AS40 = '\u060c \u0643\u0645\u0627 \u0631\u0648\u0649 '; // (", as ... narrated")
    const HEAD40 = BOOK_TEXT.replace(/\.$/u, '');
    const RETOLD40 = HEAD40 + AS40 + TAB40 + '.';
    const BRACKET40 = HEAD40 + ' (\u0631\u0648\u0627\u0647 ' + TAB40 + ').';
    const OTHERPAGE = [{ title: '', passage: PAGE_TEXT + ' \u0631\u0648\u0649 ' + TAB40 + '.' }];
    const H40 = (text, pages = OTHERPAGE) => LK40.holdLoneCollectors(text, pages);
    const lone = [H40(RETOLD40), H40(BRACKET40)];
    ok('CC40-C1a THE NAME IS HELD (the lock\'s side): a retold report closed by a credit to a collection below the two Shaykhs, no grade beside it, not its source\'s own sentence -- the credit goes (the evidence tail it stands in, or the bracket it opens), the report stays with its full stop',
      lone.every((r) => r.held === 1 && !r.text.includes(TAB40) && r.text.replace(/\s+/gu, ' ').startsWith(HEAD40) && r.text.endsWith('.')) && lone[0].text === HEAD40 + '.',
      ascii(JSON.stringify(lone.map((r) => [r.held, r.text.includes(TAB40), r.text.length, HEAD40.length]))));
    const same = (r, text) => r.held === 0 && r.text === text;
    const GRADED40 = HEAD40 + AS40 + TAB40 + ' \u0628\u0625\u0633\u0646\u0627\u062f \u0635\u062d\u064a\u062d.';
    const BUKHARI40 = HEAD40 + AS40 + BUKH40 + '.';
    const BOTH40 = HEAD40 + ' (\u0631\u0648\u0627\u0647 ' + BUKH40 + ' \u0648' + TAB40 + ').';
    const controls40 = [
      same(H40(RETOLD40, [{ title: '', passage: RETOLD40 }]), RETOLD40),   // the source's own sentence, letter for letter
      same(H40(GRADED40), GRADED40),                                       // a grade stands beside it
      same(H40(BUKHARI40), BUKHARI40),                                     // a Shaykh's name
      same(H40(BOTH40), BOTH40),                                           // a Shaykh and a collection below, in one credit
      same(H40(HEAD40 + '.'), HEAD40 + '.'),                               // no credit at all
      same(H40(''), '') && same(H40(null), ''),
    ];
    ok('CC40-C1b WHAT THE HOLD NEVER TOUCHES: a sentence that stands on its source letter for letter; a credit with a grade beside it; a credit that names a Shaykh, alone or with a collection below; a sentence with no credit; an empty text -- each the same bytes',
      controls40.every(Boolean), ascii(JSON.stringify(controls40)));
    // C1 -- the release's side: a unit that cites a page stating the credit in the same words
    const ROW40 = { ref: 1, kind: 'fatwa', title: PAGE.title, url: 'https://binbaz.org.sa/fatwas/40', publisher: IBN_BAZ, scholarId: 'binbaz', recordId: '40', text: RETOLD40, passage: RETOLD40 };
    const OWN40 = '\u0648\u0642\u062f \u062c\u0627\u0621 \u0623\u0646 ' + HEAD40 + AS40 + TAB40 + ' [[1]].';
    const unitOn = await rel40([ROW40], OWN40, { loneCollectors: true }); const unitOff = await rel40([ROW40], OWN40); const unitSrc = await rel40([ROW40], OWN40, { loneCollectors: true, sourceQuestion: true });
    ok('CC40-C1c THE RELEASE ASKS ONLY WHERE THE TURN DOES: a unit that retells a report and copies its page\'s credit to a collection below the two Shaykhs -- asked, the unit goes out without the name (counted collectorsHeld 1); [control: not asked] the name goes out, as before; [control: a question about a hadith\'s source] the name goes out',
      unitOn.sum.released === 1 && !unitOn.text.includes(TAB40) && unitOn.sum.collectorsHeld === 1 && unitOn.text.includes(HEAD40)
      && unitOff.sum.released === 1 && unitOff.text.includes(TAB40) && !('collectorsHeld' in unitOff.sum) && unitSrc.text.includes(TAB40) === unitOff.text.includes(TAB40) && !('collectorsHeld' in unitSrc.sum),
      ascii(JSON.stringify([unitOn.sum.released, unitOn.text.includes(TAB40), unitOn.sum.collectorsHeld, unitOff.sum.released, unitOff.text.includes(TAB40), unitSrc.sum.released, unitSrc.text.includes(TAB40)])));
    const unitsSrc = src40('lib/bw2-units.js'); const turnSrc40 = src40('lib/before-writing-v2.js'); const curesSrc = src40('lib/cures.js'); const lockSrc = src40('lib/takhrij-lock.js');
    const CU40 = await esm('lib/cures.js');
    ok('CC40-Cd THE SWITCHES AND THE SEAMS OF C: two rows, CC40_C_COLLECTOR_NOT_ALONE and CC40_C_TITLE_WHOLE, each on where it is not set and off by off, false and 0; the turn alone reads them, on an adult\'s turn, and hands two words to the release, whose defaults are false; the hold is asked after the grade rule, only of a unit that quotes no hadith, is no proved claim and answers no question of source',
      CU40.CURES.CN.row === 'CC40_C_COLLECTOR_NOT_ALONE' && CU40.CURES.CB.row === 'CC40_C_TITLE_WHOLE' && ['CN', 'CB'].every((k) => CU40.cureOn(k, {}) === true && ['off', 'false', '0'].every((v) => CU40.cureOn(k, { [CU40.CURES[k].row]: v }) === false))
      && turnSrc40.split("    loneCollectors: band === 'adult' && cureOn('CN', env), titleWhole: band === 'adult' && cureOn('CB', env),").length === 2 && turnSrc40.split("cureOn('CN'").length === 2 && turnSrc40.split("cureOn('CB'").length === 2
      && unitsSrc.split('  loneCollectors = false, titleWhole = false,').length === 2
      && unitsSrc.split("    if (loneCollectors === true && proof === null && !ownMatns.length && sourceQuestion !== true) {\n      const lone = holdLoneCollectors(value, citedPages);\n").length === 2
      && unitsSrc.indexOf("    value = graded.slice(GRADE_CARRIER.length).trim();\n") < unitsSrc.indexOf('const lone = holdLoneCollectors(value, citedPages);') && unitsSrc.split('holdLoneCollectors(').length === 2
      && unitsSrc.split("        if (titleWhole === true && mark.endsWith('\\u2026')) {\n          if (readerCards.includes(markRow)) { mark = ''; marksToCard += 1; } else { mark = shortSourceMark(markRow, { whole: true }); if (mark) marksWhole += 1; }\n").length === 2
      && unitsSrc.split("  const cutRaw = whole !== true && mark.length > SOURCE_MARK_MAX ? mark.slice(0, SOURCE_MARK_MAX)").length === 2
      && ![unitsSrc, lockSrc, src40('api/ask.js')].some((s) => /[.\['"`]CC40_C_(?:COLLECTOR_NOT_ALONE|TITLE_WHOLE)/u.test(s)) && !lockSrc.includes('cureOn') && curesSrc.split('CC40_C_').length === 3,
      ascii(JSON.stringify([turnSrc40.split("cureOn('CN'").length, unitsSrc.split('holdLoneCollectors(').length, curesSrc.split('CC40_C_').length])));
  }

  console.log('\n=== source-marks: ' + (checks - failures) + '/' + checks + (failures ? ' FAIL' : ' PASS') + ' ===');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('GUARD THREW: ' + (e && e.stack ? e.stack : String(e))); process.exit(1); });
