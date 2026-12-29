// guards/takhrij-contract-guard.cjs — البند ٥٠ §٢-هـ · عقدُ التخريجِ لا يُخرَق.
//
// ── NOT REGISTERED IN gates.json, AND THAT IS ON PURPOSE ─────────────────────
// §٠/٢ of the owner's order of 19 September forbids this agent from adding a row to the
// roster. The file is written, it runs by hand, and it waits for the owner's leave. Nothing
// else in the tree imports it, so leaving it unregistered costs nothing but its own silence.
//
// ── THE FOUR THINGS IT FORBIDS, IN THE ORDER'S OWN WORDS ─────────────────────
//   ١ قوسين فيهما مخرِّج لم يجئ من المكتبة
//   ٢ درجة بلا حاكم من السلَّم
//   ٣ سلسلة سند أو عنعنة في المخرَج
//   ٤ حديثا مرفوعا بلا قوسين ألبتة
//
// ── AND THE THREE THE ROUTE (ب) ORDER OF THE SAME DAY ADDED (§٣) ─────────────
//   ٥ صدر صحابي لم تتفق عليه ذرتان من كتابين
//   ٦ (متفق عليه) بلا ظهور المعرفين معا
//   ٧ درجة عند اختلاف الحكام
// Section 8 below holds all three, and section 9 holds the wire they travel on.
//
// ── AND THE TWO THE SILENCE ORDER OF THE SAME DAY ADDED, AFTER HIS SECOND TRIAL ──
//   ١٢ (لا يثبت مرفوعا) بلا حكمِ حاكمٍ من السلَّمِ مرافقٍ في السجلّ        §١ — section 11
//   ١٣ متنٌ واحدٌ يبلغُ القارئَ مرّتَينِ في جوابٍ واحد                    §٢ — section 12
// AND THE ROWS OF SECTIONS 2, 3, 5, 6 AND 8 THAT STATED «فشلُ البحثِ ⟸ (لا يثبت مرفوعا)» now
// state its opposite, because the owner overturned that contract in as many words: «عزك لا ينفي
// بناءً على عجزِه». A guard row is a contract written down, so when the contract is overturned the
// row is rewritten — it is not softened, and nothing was renamed to make it pass.
//
// ── AND THE FOUR THE REPAIR ORDER OF THE SAME DAY ADDED, AFTER THE OWNER'S OWN TRIAL ──
//   ٨ بطاقةُ حديثٍ تبقى بطاقةً (والآيةُ والمصدرُ يبقيانِ بطاقتَين)      §١ — sections 6 and 10a
//   ٩ مخرِّجٌ دونَ الشيخَينِ بلا لاحقةٍ — درجةً أو تصريحًا بعدمِ الوقوف  §٢ — sections 3 and 10b
//   ١٠ قوسانِ يكسرانِ جملةً                                          §٣ — section 10c
//   ١١ وسمُ إغلاقٍ بلا فتحٍ يبلغُ عينَ القارئ                          §٤-أ — section 10d
//
// ── AND THE THREE THE FINAL ORDER OF 19 SEPTEMBER ADDED, AFTER HIS THIRD TRIAL ──
//   ١٤ أيّ واحد من وسوم الثقة الأربعة المنزوعة يبلغ عين القارئ          §١ — section 14
//   ١٥ قوسانا تقف بجانب نسبة صريحة كتبها النثر نفسه                     §٢ — section 15
//   ١٦ باب اختلاف اللفظ يتجاوز المصراع الواحد الذي فُتح عليه            §٣ — section 16
// AND THE ROW OF SECTION 6 THAT STATED «بطاقةٌ لم تُخرَّج تبقى بطاقة» now states its opposite,
// because the owner overturned that contract in as many words after measuring what it ships:
// «نص منقول» standing over the Prophet's ﷺ own words. A guard row is a contract written down,
// so an overturned contract is rewritten here — not softened, and nothing was renamed to pass.
//
// ── AND IT ASSERTS THEM OVER DELIVERED TEXT, NOT OVER INTENTIONS ─────────────
// Every row below drives lib/takhrij.js with a fixture library and reads what would reach a
// reader. A guard that only read the source would pass a module that returns the right shape
// and the wrong name.
//
// Usage: node guards/takhrij-contract-guard.cjs
'use strict';
const path = require('path');

const REPO = path.join(__dirname, '..');
let failures = 0;
let checks = 0;
function ok(name, cond, detail) {
  checks += 1;
  if (cond) { console.log('  PASS  ' + name); return true; }
  failures += 1;
  console.log('  FAIL  ' + name + (detail ? '\n        ' + detail : ''));
  return false;
}
const esm = (rel) => import('file://' + path.join(REPO, rel).replace(/\\/g, '/'));
/** ١٩ — the same import, for a file written outside the repository tree. */
const esm19 = (abs) => import('file:///' + abs.replace(/\\/g, '/'));

// The matn every fixture quotes, and an atom that really carries it with a Companion in
// front of it. Built here rather than pasted, so no harakat sequence is typed by hand.
const MATN = 'إنما الأعمال بالنيات';
const OTHER = 'المسلم من سلم المسلمون من لسانه ويده';
// [111-b4b-61] — A NARRATION QUOTES THE MATN, AFTER THE PROPHET ﷺ. The index's atoms carry his words
// in «» behind «قال رسول الله ﷺ», and since [111-b4b-61] a matn under four words is proved only by
// such a span that IS it, so a fixture that handed the matn bare now hands it that way. What each row
// asserts is unchanged.
const atomFor = (matn, companion) => `حدثنا سفيان عن ${companion} رضي الله عنه قال: قال رسول الله صلى الله عليه وسلم: «${matn}»`;
// A SILSILA ATOM IS AN ENTRY, NOT A NARRATION. In ezik-shamela-20260820 an entry of the two
// Silsilas opens with its number and its matn («36 - حب الوطن من الإيمان…»), and the second order
// of item 111 (step 8) lets their title grade only such an entry. Fixtures that hand a Silsila an
// isnad-shaped atom now hand it the shape the index holds; what each row asserts is unchanged.
const SILSILA_ENTRY_IDS = new Set(['FC-002060', 'FC-002061']);
// BATCH 4 [b34] — AND AN ENTRY WRITES ITS RULING. A grade is now the ruling word the entry writes
// right after its matn («" حب الوطن من الإيمان ". موضوع.»، ««…» . (صحيح)»), never the book's title,
// so a fixture that stood the title in for the ruling hands the grader the entry the index holds:
// السلسلة الضعيفة writes «ضعيف», السلسلة الصحيحة «صحيح»; a list grader (صحيح الجامع، ضعيف الجامع) writes
// its ruling in brackets after the matn in «». What each row asserts is unchanged.
const rulingAtomFor = (matn, ruling) => '3913 - «' + matn + '» . (' + ruling + ') [حم] عن أنس.';
const SILSILA_RULING = { 'FC-002060': 'صحيح', 'FC-002061': 'ضعيف' };
const LIST_RULING = { 'FC-000788': 'صحيح', 'FC-000791': 'ضعيف' };
const shapedAtomFor = (id, matn, companion) => (SILSILA_ENTRY_IDS.has(id) ? '36 - " ' + matn + ' ". ' + SILSILA_RULING[id] + '. رواه ابن عدي.'
  : LIST_RULING[id] ? rulingAtomFor(matn, LIST_RULING[id]) : atomFor(matn, companion));

const answerWith = (matn) => `الحمد لله. قال النبي صلى الله عليه وسلم: «${matn}» وهذا أصل.`;

const lookupOf = (table) => async (matns) => matns.map((matn) => table[matn]
  || { matn, subjectIds: [], atoms: [] });

(async () => {
  console.log('=== takhrij-contract-guard — no invented مخرِّج, no invented درجة, no isnad ===');
  const T = await esm('lib/takhrij.js');
  const L = await esm('lib/takhrij-ladder.js');
  const ON = { TAKHRIJ_V1: 'on' };

  // ── ٠ · THE LADDER IS THE LADDER ─────────────────────────────────────────
  console.log('\n--- 0. THE CLOSED LADDER ---');
  const numbers = new Set(L.TAKHRIJ_LADDER.map((row) => row.n));
  ok('the ladder is thirty-six rows and says so as a value',
    numbers.size === L.TAKHRIJ_LADDER_ROWS && L.TAKHRIJ_LADDER_ROWS === 36,
    'distinct row numbers: ' + numbers.size);
  ok('every row number from 1 to 36 is present, none invented',
    [...Array(36)].every((_, i) => numbers.has(i + 1))
      && [...numbers].every((n) => n >= 1 && n <= 36),
    [...numbers].sort((a, b) => a - b).join(','));
  ok('the five ids the owner pinned in §٥ are all on it',
    ['FC-000774', 'FC-000788', 'FC-000791', 'FC-000735', 'FC-002040',
      'FC-000709', 'FC-000707', 'FC-000708'].every((id) => !!L.ladderRowFor(id)));
  ok('the eight books the owner struck are NOT on it',
    !L.TAKHRIJ_LADDER.some((row) => /ميزان|سير أعلام|المهذب|المجموع|رياض الصالحين|مجموع الفتاوى|زاد المعاد|الفروسية/u.test(row.display)));
  ok('the ladder fits one filters.book_ids request (service ceiling is 100)',
    L.TAKHRIJ_LADDER_IDS.length >= 1 && L.TAKHRIJ_LADDER_IDS.length <= 100,
    'ids: ' + L.TAKHRIJ_LADDER_IDS.length);

  // ── ١ · THE SWITCH ───────────────────────────────────────────────────────
  console.log('\n--- 1. THE SWITCH IS OFF, AND OFF MEANS BYTE-IDENTICAL ---');
  ok('unset is off', T.takhrijDecision({}).enabled === false);
  ok('a word nobody defined is off, not a guess', T.takhrijDecision({ TAKHRIJ_V1: 'yes' }).enabled === false);
  ok('the default is stated as a value', T.TAKHRIJ_V1_DEFAULT === false);
  ok('nothing in this tree turns it on',
    !process.env.TAKHRIJ_V1, String(process.env.TAKHRIJ_V1));
  {
    let calls = 0;
    const counting = async (m) => { calls += 1; return lookupOf({})(m); };
    const text = answerWith(MATN);
    const out = await T.applyTakhrij(text, { env: {}, lookup: counting });
    ok('with the switch off the answer is byte-identical', out.text === text, JSON.stringify(out.text));
    ok('...and not one lookup leaves', calls === 0, 'calls=' + calls);
    ok('...and it says so rather than pretending it ran', out.applied === false && out.reason === 'unset_default_off');
  }

  // ── ٢ · A مخرِّج THE LIBRARY DID NOT RETURN MAY NOT BE WRITTEN ────────────
  console.log('\n--- 2. NO مخرِّج THAT DID NOT COME FROM THE LIBRARY, AND NO DENIAL EITHER ---');
  {
    const text = answerWith(MATN);
    // The library answers NOTHING. §١ OF THE SILENCE ORDER: that is news about US.
    const none = await T.applyTakhrij(text, { env: ON, lookup: lookupOf({}) });
    ok('a matn the library does not know is left EXACTLY as the model wrote it',
      none.text === text && none.applied === false, JSON.stringify(none.text));
    ok('...and is not denied, softened, marked or hinted at by one character',
      !none.text.includes(L.NOT_RAISED) && !/[()]/u.test(none.text.slice(text.indexOf('»'))),
      JSON.stringify(none.text));
    ok('...and no book name is anywhere near it',
      !L.TAKHRIJ_LADDER.some((row) => none.text.includes(row.display)), JSON.stringify(none.text));
    ok('...and the caller is told it was SILENCE and not a verdict',
      none.problems.includes(T.TAKHRIJ_SILENT) && !none.problems.includes(T.TAKHRIJ_UNSOURCED),
      JSON.stringify(none.problems));
    ok('...and the record says which matn went unanswered, so the silence is not a loss',
      none.entries.length === 1 && none.entries[0].silent === true
        && none.entries[0].declined === 'search_found_nothing', JSON.stringify(none.entries));

    // The library answers with a book that is NOT on the ladder.
    const offLadder = await T.applyTakhrij(text, {
      env: ON,
      lookup: lookupOf({ [MATN]: { matn: MATN, subjectIds: ['FC-001766'], atoms: [atomFor(MATN, 'عمر')] } }),
    });
    ok('a book off the ladder fills no parentheses, and denies nothing either',
      offLadder.text === text && !offLadder.text.includes(L.NOT_RAISED), JSON.stringify(offLadder.text));

    // The library answers with a LADDER book whose text does NOT carry the matn.
    const near = await T.applyTakhrij(text, {
      env: ON,
      lookup: lookupOf({ [MATN]: { matn: MATN, subjectIds: ['FC-000645'], atoms: ['نص لا علاقة له البتة بما سئل عنه'] } }),
    });
    ok('a near neighbour that does not carry the matn is a silence, not a denial',
      near.text === text && !near.text.includes(L.NOT_RAISED), JSON.stringify(near.text));

    // And the honest case still works, or the three rows above would be vacuous.
    // TWO ladder books, because §٢-أ of the route (ب) order requires two before a Companion
    // may be written. البخاري fills the parentheses; الترمذي is the second witness to the name.
    const real = await T.applyTakhrij(text, {
      env: ON,
      lookup: lookupOf({
        [MATN]: {
          matn: MATN,
          subjectIds: ['FC-000645', 'FC-000658'],
          atoms: [atomFor(MATN, 'عمر بن الخطاب'), atomFor(MATN, 'عمر بن الخطاب')],
        },
      }),
    });
    ok('CAUSAL: a ladder book that really carries it IS written',
      real.text.includes('(البخاري)'), JSON.stringify(real.text));
    ok('...and a Companion two books agree on is put at its head',
      real.text.includes('عن عمر بن الخطاب رضي الله عنه:'), JSON.stringify(real.text));
  }

  // ── ٣ · A GRADE WITH NO حاكم FROM THE LADDER ─────────────────────────────
  console.log('\n--- 3. NO GRADE WITHOUT A LADDER GRADER ---');
  {
    const GRADES = /(?:صحيح|حسن|ضعيف|موضوع)/u;
    const text = answerWith(MATN);
    const outletOnly = await T.applyTakhrij(text, {
      env: ON,
      lookup: lookupOf({ [MATN]: { matn: MATN, subjectIds: ['FC-000658'], atoms: [atomFor(MATN, 'عمر')] } }),
    });
    // §٢ OF THE REPAIR ORDER — an outlet below the Shaykhayn invents no grade AND does not stand
    // bare either: it says out loud that no حاكم was found. «(البيهقي)» عارية تقول «ثابت» ولم تقلها.
    ok('an outlet with no grader beside it invents no grade',
      outletOnly.text.includes('(الترمذي · ' + L.NO_RULING + ')')
      && !GRADES.test(L.NO_RULING), JSON.stringify(outletOnly.text));
    const withGrader = await T.applyTakhrij(text, {
      env: ON,
      lookup: lookupOf({
        // BATCH 4 [b34] — صحيح الجامع's entry writes «(صحيح)»; its title no longer grades.
        [MATN]: { matn: MATN, subjectIds: ['FC-000658', 'FC-000788'], atoms: [atomFor(MATN, 'عمر'), rulingAtomFor(MATN, 'صحيح')] },
      }),
    });
    ok('CAUSAL: with صحيح الجامع beside it the grade appears, and it is that book\'s own',
      withGrader.text.includes('(الترمذي · صحيح)'), JSON.stringify(withGrader.text));
    // TWO graders that disagree.
    const split = await T.applyTakhrij(text, {
      env: ON,
      lookup: lookupOf({
        [MATN]: {
          matn: MATN,
          subjectIds: ['FC-002060', 'FC-000791'],
          // BATCH 4 [b34] — both entries write their ruling, so the split is a split of written rulings.
          atoms: [shapedAtomFor('FC-002060', MATN, 'عمر'), rulingAtomFor(MATN, 'ضعيف')],
        },
      }),
    });
    ok('a split verdict is not a verdict: nothing is written at all off disagreeing books',
      split.text === text && !split.text.includes(L.NOT_RAISED), JSON.stringify(split.text));
    ok('...and the contradiction never reaches the reader',
      !/السلسلة الصحيحة · ضعيف|السلسلة الضعيفة · صحيح/u.test(split.text), JSON.stringify(split.text));
    ok('the composer invents no grade of its own for an ungraded ladder book',
      L.composeParenthetical(['FC-001824']).grade === null);
  }

  // ── ٤ · THIS PASS WRITES NO CHAIN OF ITS OWN ─────────────────────────────
  // (It takes a Companion's name out of an atom and writes a bracket: the atom's chain does not come with the name. It rules nothing on a chain the WRITER tells: since 28 Dec 2026 that goes out whole
  // where the source has it word for word -- the owner's rule; lib/takhrij-lock.js, CC48 H.)
  console.log('\n--- 4. THE PASS WRITES NO ISNAD OF ITS OWN ---');
  {
    const text = answerWith(MATN);
    // Two books, both handing back the full chain, so the row still asks the question it was
    // written to ask: when a name IS taken, does its isnad come with it?
    const CHAIN = 'حدثنا الحميدي حدثنا سفيان عن يحيى بن سعيد عن محمد بن إبراهيم عن علقمة عن عمر بن الخطاب رضي الله عنه قال: قال رسول الله صلى الله عليه وسلم: «' + MATN + '»'; // [111-b4b-61] quoted
    const chained = await T.applyTakhrij(text, {
      env: ON,
      lookup: lookupOf({
        [MATN]: {
          matn: MATN,
          subjectIds: ['FC-000645', 'FC-000658'],
          atoms: [CHAIN, CHAIN],
        },
      }),
    });
    ok('the atom\'s chain does not travel with the Companion',
      !T.carriesIsnad(chained.text), JSON.stringify(chained.text));
    ok('...and exactly one name is taken out of it',
      (chained.text.match(/رضي الله عن/gu) || []).length === 1, JSON.stringify(chained.text));
    ok('the detector is not vacuous: it sees a chain when there is one',
      T.carriesIsnad('حدثنا سفيان عن يحيى عن محمد قال') === true);
    ok('...and does not cry chain over one «عن»',
      T.carriesIsnad('عن عمر رضي الله عنه: كلام') === false);
  }

  // ── ٥ · WHAT WAS SOURCED IS WRITTEN, AND WHAT WAS NOT IS LEFT ALONE ──────
  // THE OLD ROW HERE READ «no quoted marfūʿ matn is left bare», and that floor is what filled
  // three hadiths of the Ṣaḥīḥayn with a denial. A matn the library did not answer for is left
  // bare ON PURPOSE now, and the row that matters is that the OTHER one still gets its book.
  console.log('\n--- 5. TWO MATNS, ONE ANSWERED: THE OTHER IS UNTOUCHED, NOT DENIED ---');
  {
    const two = `قال النبي صلى الله عليه وسلم: «${MATN}» ثم قال صلى الله عليه وسلم: «${OTHER}».`;
    const out = await T.applyTakhrij(two, {
      env: ON,
      lookup: lookupOf({
        [MATN]: { matn: MATN, subjectIds: ['FC-000645'], atoms: [atomFor(MATN, 'عمر بن الخطاب')] },
      }),
    });
    ok('both matns were seen', T.findMatns(two).length === 2, String(T.findMatns(two).length));
    ok('the one the library answered for carries its book',
      out.text.includes('(البخاري)'), JSON.stringify(out.text));
    ok('...and the one it knew nothing about carries NOTHING',
      out.text.includes(`«${OTHER}».`) && !out.text.includes(L.NOT_RAISED), JSON.stringify(out.text));
    ok('...and both problems are reported, each under its own name',
      out.problems.includes(T.TAKHRIJ_SILENT), JSON.stringify(out.problems));
    ok('the two were not spliced into one sentence',
      out.text.includes(MATN) && out.text.includes(OTHER), JSON.stringify(out.text));
  }

  // ── ٦ · WHAT IS QUOTED FROM A MAN STAYS HIS ──────────────────────────────
  console.log('\n--- 6. A TRANSMITTED TEXT IS NOT TOUCHED ---');
  {
    const shaykh = 'وقال الشيخ عبد العزيز بن باز رحمه الله: «هذا حديث عظيم يتعلق بالأعمال الباطنة».';
    const out = await T.applyTakhrij(shaykh, { env: ON, lookup: lookupOf({}) });
    ok('a shaykh\'s own words are byte-identical and carry no parentheses',
      out.text === shaykh, JSON.stringify(out.text));
    // §١ OF THE REPAIR ORDER — THE HADITH CARD IS THE ONE CARD THAT IS NOT STEPPED OVER.
    // The owner measured «إنما الأعمال بالنيات» sitting inside a card with no takhrij at all, and
    // ruled in د-٨: «حديثٌ يُكتَبُ كاملًا وسطَ الكلامِ لا بطاقة … والبطاقاتُ الباقيةُ مثلَ ما هي».
    const card = `<hadith narrator="عمر">«${MATN}»</hadith>`;
    const cardOut = await T.applyTakhrij(card, {
      env: ON,
      lookup: lookupOf({ [MATN]: { matn: MATN, subjectIds: ['FC-000645'], atoms: [atomFor(MATN, 'عمر')] } }),
    });
    ok('a hadith card is dissolved into prose, in its own place',
      cardOut.text === `«${MATN}» (البخاري)`, JSON.stringify(cardOut.text));
    ok('...and the matn is not quoted twice over',
      (cardOut.text.match(/«/gu) || []).length === 1, JSON.stringify(cardOut.text));
    // §١ OF THE FINAL ORDER — AND WITH NOTHING TO CARRY, THE CARD IS STILL DISSOLVED.
    //
    // THIS ROW STATED ITS OWN OPPOSITE UNTIL 19 September, and the contract it stated was
    // overturned by the owner, not softened by this agent. It read «a card the library could not
    // answer for stays a card, whole», on the reading that §١ of the silence order — «المتنُ
    // يخرجُ عاريًا كما كانَ قبلَ بنائِنا» — covered the card's own narrator and ruling attributes.
    // He then measured what that ships: «نص منقول» standing over «سُئِلَ النَّبِيُّ ﷺ: أَيُّ الْعَمَلِ
    // أَفْضَلُ؟ …», one of the four confidence marks he had ordered removed on 18 September, over
    // words that are the Prophet's ﷺ own. §١ of the final order: «ووسمُ «نص منقول» لا يبلغُ عينَ
    // القارئِ فوقَ متنٍ نبويٍّ بحال». So the card goes at every exit, and the SILENCE is kept where
    // silence was what the rule was about: no parentheses, no Companion, no denial, no grade.
    const silentCard = await T.applyTakhrij(card, { env: ON, lookup: lookupOf({}) });
    ok('a card the library could not answer for is STILL dissolved into prose',
      silentCard.text === `«${MATN}»` && !/<\/?hadith/iu.test(silentCard.text),
      JSON.stringify(silentCard.text));
    ok('...and not one character is added to the matn while it is dissolved',
      silentCard.text.replace(/[«»]/gu, '') === MATN, JSON.stringify(silentCard.text));
    ok('...and carries no denial in its place',
      !silentCard.text.includes(L.NOT_RAISED)
        && silentCard.problems.includes(T.TAKHRIJ_SILENT), JSON.stringify(silentCard.problems));
    // AND THE RECORD SAYS BOTH THINGS AT ONCE: nothing was found, and the block was dissolved
    // anyway. A record that said only the first would make this look like the old behaviour.
    ok('...and the record names the silence AND the dissolution',
      silentCard.entries.length === 1 && silentCard.entries[0].silent === true
        && silentCard.entries[0].dissolved === true
        && silentCard.entries[0].parenthetical === '',
      JSON.stringify(silentCard.entries));
    for (const other of ['verse', 'source', 'surah', 'dhikr', 'worship', 'book', 'document']) {
      const block = `<${other} ref="x">«${MATN}»</${other}>`;
      // eslint-disable-next-line no-await-in-loop
      const kept = await T.applyTakhrij(block, { env: ON, lookup: lookupOf({}) });
      ok(`a <${other}> card is stepped over whole, with every button it has`,
        kept.text === block, JSON.stringify(kept.text));
    }
  }

  // ── ٧ · MUTANTS ─────────────────────────────────────────────────────────
  console.log('\n--- 7. REQUIRED MUTANTS ---');
  {
    // If the ladder filter stopped being applied, the composer would still be handed ids —
    // so the mutant that matters is the one that lets an unconfirmed id through.
    const fake = { ...L };
    ok('MUTANT: an id the ladder does not know resolves to null, not to a display name',
      L.ladderRowFor('FC-999999') === null && L.ladderRowFor('') === null);
    ok('MUTANT: an empty hit list can never produce a sourced parenthetical',
      L.composeParenthetical([]).sourced === false
        && L.composeParenthetical(['FC-999999']).sourced === false);
    ok('MUTANT: both Shaykhs together are «متفق عليه» and carry no grade',
      L.composeParenthetical(['FC-000645', 'FC-000648']).text === L.AGREED_UPON
        && L.composeParenthetical(['FC-000645', 'FC-000648']).grade === null);
    ok('MUTANT: one Shaykh alone is named alone, بلا درجة',
      L.composeParenthetical(['FC-000648', 'FC-000788']).text === 'مسلم');
    void fake;
  }

  // ── ٨ · THE THREE RULINGS OF THE ROUTE (ب) ORDER ─────────────────────────
  console.log('\n--- 8. THE COMPANION NEEDS TWO BOOKS, «متفق عليه» NEEDS BOTH IDS ---');
  {
    const text = answerWith(MATN);
    const two = (a, b, names) => lookupOf({
      [MATN]: { matn: MATN, subjectIds: [a, b], atoms: names.map((n) => atomFor(MATN, n)) },
    });

    // ٢-أ · ONE BOOK IS A WITNESS, NOT A PROOF.
    const lonely = await T.applyTakhrij(text, {
      env: ON,
      lookup: lookupOf({ [MATN]: { matn: MATN, subjectIds: ['FC-000645'], atoms: [atomFor(MATN, 'عمر بن الخطاب')] } }),
    });
    ok('8a  one book naming a Companion does NOT put him at the head',
      !/رضي الله عن/u.test(lonely.text), JSON.stringify(lonely.text));
    ok('8a  ...and the matn and its مخرِّج survive the loss — نقص أشرف من خطأ',
      lonely.text.includes('«' + MATN + '» (البخاري)'), JSON.stringify(lonely.text));
    ok('8a  ...and the caller is told it was a RULING and not an empty library',
      lonely.problems.includes(T.TAKHRIJ_COMPANION_UNCONFIRMED)
        && !lonely.problems.includes(T.TAKHRIJ_UNSOURCED), JSON.stringify(lonely.problems));

    // ٢-أ · TWO BOOKS THAT DISAGREE ARE NOT AN AGREEMENT.
    const clash = await T.applyTakhrij(text, {
      env: ON, lookup: two('FC-000645', 'FC-000658', ['عمر بن الخطاب', 'أبو هريرة']),
    });
    ok('8a  two books naming two different men name neither of them',
      !/رضي الله عن/u.test(clash.text), JSON.stringify(clash.text));

    // ٢-أ · AND TWO COPIES OF ONE BOOK ARE ONE BOOK. FC-000656 and FC-000657 are both أبو داود.
    const sameRow = await T.applyTakhrij(text, {
      env: ON, lookup: two('FC-000656', 'FC-000657', ['عمر بن الخطاب', 'عمر بن الخطاب']),
    });
    ok('8a  two ids of ONE ladder row are one witness, not two',
      !/رضي الله عن/u.test(sameRow.text), JSON.stringify(sameRow.text));
    ok('8a  CAUSAL: the same two names across two DIFFERENT rows do write him',
      (await T.applyTakhrij(text, {
        env: ON, lookup: two('FC-000656', 'FC-000658', ['عمر بن الخطاب', 'عمر بن الخطاب']),
      })).text.includes('عن عمر بن الخطاب رضي الله عنه:'));

    // The agreement function itself, driven directly so a mutant of it cannot hide behind
    // the pass that calls it.
    ok('8a  agreedCompanion: a candidate with no book behind it is no witness',
      T.agreedCompanion([{ name: 'عمر', prayer: 'عنه', book: '' },
        { name: 'عمر', prayer: 'عنه', book: '' }]).name === '');
    ok('8a  agreedCompanion: two spellings of one name are one witness twice, not two',
      T.agreedCompanion([{ name: 'أبو هريرة', prayer: 'عنه', book: '1|البخاري' },
        { name: 'ابو هريره', prayer: 'عنه', book: '1|البخاري' }]).name === '');
    ok('8a  agreedCompanion: and across two rows the SAME two spellings agree',
      T.agreedCompanion([{ name: 'أبو هريرة', prayer: 'عنه', book: '1|البخاري' },
        { name: 'ابو هريره', prayer: 'عنه', book: '13|الترمذي' }]).books === 2);
    ok('8a  the threshold is stated as a value, not buried in a comparison',
      T.COMPANION_MIN_BOOKS === 2);

    // ٢-ب · «متفق عليه» IS VERIFIED, NOT ASSUMED.
    // The fixture answers the WIDE call with البخاري alone and the NARROWED one with both,
    // which is precisely the measured case: ten globally-best rows are not ten rows per book.
    const seen = [];
    const narrowing = async (matns, options) => {
      seen.push({ matns: matns.slice(), bookIds: (options && options.bookIds) || [] });
      const both = seen.length > 1;
      return matns.map((matn) => ({
        matn,
        subjectIds: both ? ['FC-000645', 'FC-000648'] : ['FC-000645'],
        atoms: both ? [atomFor(matn, 'عمر بن الخطاب'), atomFor(matn, 'عمر بن الخطاب')]
          : [atomFor(matn, 'عمر بن الخطاب')],
      }));
    };
    const agreed = await T.applyTakhrij(text, { env: ON, lookup: narrowing });
    ok('8b  one Shaykh in the wide call is re-asked, and both make «متفق عليه»',
      agreed.text.includes('(متفق عليه)'), JSON.stringify(agreed.text));
    // ١١١/٤ — ONE CALL PER ṢAḤĪH, TEN ROWS EACH. This row read «one extra call, narrowed to
    // the two Ṣaḥīḥs», and that narrowing left the same crowding running between those two:
    // measured on the live index, «الصلاة على وقتها» asked of both together returns ten rows
    // of which ZERO carry the matn, and asked of البخاري alone returns five of which TWO do. So
    // the row states the contract that replaced it — and the thing it was really protecting,
    // that this is one extra call FOR THE ANSWER and not one per hadith, is still asserted, by
    // the matn list going down whole in each.
    ok('8b  ...in one narrowed call PER Ṣaḥīḥ, each naming a single book',
      seen.length === 1 + L.SHAYKHAYN_IDS.length
        && seen.slice(1).every((one) => one.bookIds.length === 1)
        && L.SHAYKHAYN_IDS.every((id) => seen.slice(1).some((one) => one.bookIds[0] === id)),
      JSON.stringify(seen.map((one) => one.bookIds)));
    ok('8b  ...and each narrowed call carries ALL the matns, not one call per hadith',
      seen.slice(1).every((one) => JSON.stringify(one.matns) === JSON.stringify(seen[1].matns)),
      JSON.stringify(seen.map((one) => one.matns.length)));
    ok('8b  ...and the wide call was narrowed to the ladder, never to nothing',
      seen[0].bookIds.length === L.TAKHRIJ_LADDER_IDS.length,
      String(seen[0].bookIds.length));

    // AND IT DOES NOT FIRE WHEN THERE IS NOTHING TO ASK.
    const counted = [];
    const countingLookup = (table) => async (matns, options) => {
      counted.push((options && options.bookIds) || []);
      return lookupOf(table)(matns);
    };
    await T.applyTakhrij(text, {
      env: ON,
      lookup: countingLookup({
        [MATN]: {
          matn: MATN,
          subjectIds: ['FC-000645', 'FC-000648'],
          atoms: [atomFor(MATN, 'عمر'), atomFor(MATN, 'عمر')],
        },
      }),
    });
    ok('8b  both Shaykhs already CONFIRMED: no second call is made',
      counted.length === 1, String(counted.length));
    counted.length = 0;
    await T.applyTakhrij(text, { env: ON, lookup: countingLookup({}) });
    // §٣ OF THE SILENCE ORDER — AND THIS ROW STATED THE DEFECT. It read «neither Shaykh present:
    // no second call is made either», and neither-present is the case that actually happens: the
    // ten best rows of a 54-book ladder are the تخريج volumes, not the Ṣaḥīḥ that narrates it
    // once. Measured live for «إنما الأعمال بالنيات», «أحي والداك» and «الزمها»: zero Shaykhs in
    // the wide answer for all three, so the narrowed request — the one that finds them — was
    // never sent, and «(متفق عليه)» could not fire anywhere.
    ok('8b  neither Shaykh present: the narrowed request IS sent, and that is the §٣ repair',
      counted.length === 1 + L.SHAYKHAYN_IDS.length
        && counted.slice(1).every((c) => c.length === 1),
      JSON.stringify(counted.map((c) => c.length)));

    // AND IT IS READ ON THE RESULTS, NOT ON THE VERDICT — the owner’s «ظهر في النتائج».
    // The fixture hands back صحيح البخاري whose atom is the CHAPTER HEADING: the id IS in the
    // results and is NOT confirmed, which is the measured shape of the most established hadith
    // in the corpus. A trigger read on the confirmed set would not fire here, and the answer
    // would be «(لا يثبت مرفوعا)» about a hadith البخاري ومسلم both have.
    const heads = [];
    const headingFirst = async (matns, options) => {
      heads.push((options && options.bookIds) || []);
      const narrowed = heads.length > 1;
      return matns.map((matn) => ({
        matn,
        subjectIds: narrowed ? ['FC-000645', 'FC-000648'] : ['FC-000645'],
        atoms: narrowed
          ? [atomFor(matn, 'عمر بن الخطاب'), atomFor(matn, 'عمر بن الخطاب')]
          : ['باب: ' + matn],
      }));
    };
    const recovered = await T.applyTakhrij(text, { env: ON, lookup: headingFirst });
    ok('8b  a Shaykh that was RETURNED but not confirmed still triggers the recheck',
      heads.length === 1 + L.SHAYKHAYN_IDS.length
        && heads.slice(1).every((h) => h.length === 1),
      JSON.stringify(heads.map((h) => h.length)));
    ok('8b  ...and the hadith is rescued from a false «لا يثبت مرفوعا»',
      recovered.text.includes('(متفق عليه)') && !recovered.text.includes(L.NOT_RAISED),
      JSON.stringify(recovered.text));

    // AND A SECOND CALL THAT FINDS NOTHING NEW CHANGES NOTHING.
    const stubborn = await T.applyTakhrij(text, {
      env: ON,
      lookup: async (matns) => matns.map((matn) => ({
        matn, subjectIds: ['FC-000645', 'FC-000658'],
        atoms: [atomFor(matn, 'عمر بن الخطاب'), atomFor(matn, 'عمر بن الخطاب')],
      })),
    });
    ok('8b  a recheck that finds no مسلم leaves «(البخاري)» standing',
      stubborn.text.includes('(البخاري)') && !stubborn.text.includes('متفق عليه'),
      JSON.stringify(stubborn.text));

    // ٢-ج · A SPLIT RULING IS NOT A RULING — asserted on the composer itself, beside the
    // delivered-text witness section 3 already holds.
    // BATCH 4 [b34] — the composer reads WRITTEN rulings (by id), no longer the row's title.
    const split = L.composeParenthetical(['FC-002060', 'FC-000791'], { 'FC-002060': ['صحيح'], 'FC-000791': ['ضعيف'] });
    ok('8c  two graders that disagree produce no grade, no مخرِّج and no text at all',
      split.grade === null && split.sourced === false && split.silent === true && split.text === '',
      JSON.stringify(split.text));
    ok('8c  CAUSAL: one grader alone still states its own ruling',
      L.composeParenthetical(['FC-000791'], { 'FC-000791': ['ضعيف'] }).grade === 'ضعيف');
  }

  // ── ٩ · THE WIRE IS ROUTE (ب): ONE DOOR, AND THE MODEL DOES NOT PICK IT ──
  console.log('\n--- 9. THE LIBRARY IS REACHED THROUGH ITS ONE DOOR ---');
  {
    const fs2 = require('fs');
    const src = (rel) => fs2.readFileSync(path.join(REPO, rel), 'utf8');
    // A7 of guards/lib-book-contract-guard.cjs, re-run here over the two files this item
    // touched. It is repeated rather than trusted so that THIS guard fails when the door is
    // opened, instead of a guard nobody thought to run.
    const CALL = /\bsearchLibrary\s*\(/;
    ok('9  lib/takhrij.js opens no second door to the library',
      !CALL.test(src('lib/takhrij.js')), 'searchLibrary( in lib/takhrij.js');
    ok('9  ...and neither does api/ask.js', !CALL.test(src('api/ask.js')));
    ok('9  ...and lib/takhrij.js holds no fetch and no service URL of its own',
      !/\bfetch\s*\(/.test(src('lib/takhrij.js')) && src('lib/takhrij.js').indexOf('lib.ezik.app') === -1);
    ok('9  the runner carries ctx.bookIds down to the service',
      src('lib/free-brain/tools.js').indexOf('bookIds: ctx.bookIds,') !== -1);
    ok('9  ...and copies the subject id onto the lib_book row',
      src('lib/free-brain/tools.js').indexOf("subjectId: String(prov.subject_id || ''),") !== -1);

    // AND THE ADAPTER IS DRIVEN, with a fake runner, so the shape it demands is asserted
    // rather than described: the tool it asks for, the ids it narrows to, and the two row
    // fields it reads back.
    const calls = [];
    const fakeRunTool = async (name, input, ctx) => {
      calls.push({ name, query: input.query, bookIds: ctx.bookIds, token: ctx.libToken });
      return {
        text: '', calls: 1,
        added: [{ kind: 'lib_book', subjectId: 'FC-000645', text: atomFor(input.query, 'عمر بن الخطاب') }],
      };
    };
    const ctx = { libFlagValue: 'on', libToken: 'fixture', table: null };
    const lookup = T.runnerLookup(fakeRunTool, ctx);
    const answers = await lookup([MATN]);
    ok('9  the adapter asks for search_library and nothing else',
      calls.length === 1 && calls[0].name === 'search_library' && calls[0].query === MATN,
      JSON.stringify(calls));
    ok('9  ...narrowed to the whole ladder by default',
      calls[0].bookIds.length === L.TAKHRIJ_LADDER_IDS.length);
    ok('9  ...and it passes the turn\u0027s own ctx through, never one of its own',
      calls[0].token === 'fixture');
    ok('9  ...and reads subjectId and text off the row',
      answers.length === 1 && answers[0].subjectIds[0] === 'FC-000645'
        && answers[0].atoms[0].includes(MATN), JSON.stringify(answers));
    const narrowed = await lookup([MATN], { bookIds: ['FC-000645', 'FC-000648'] });
    ok('9  ...and honours a narrowed request when the pass makes one',
      calls[1].bookIds.length === 2 && narrowed.length === 1);

    // THE WHOLE PASS, THROUGH THE WIRE. If the two ends ever stop fitting, this row is where
    // it shows: nothing here is stubbed except the runner itself.
    const end = await T.applyTakhrij(answerWith(MATN), {
      env: ON,
      lookup: T.runnerLookup(async (name, input) => ({
        text: '', calls: 1,
        added: [
          { subjectId: 'FC-000645', text: atomFor(input.query, 'عمر بن الخطاب') },
          { subjectId: 'FC-000658', text: atomFor(input.query, 'عمر بن الخطاب') },
        ],
      }), ctx),
    });
    ok('9  END TO END: the pass reaches the ladder through the runner and writes the shape',
      end.text.includes('عن عمر بن الخطاب رضي الله عنه: «' + MATN + '» (البخاري)'),
      JSON.stringify(end.text));

    // A RUNNER THAT THROWS IS NOT A TURN THAT DIES.
    const thrown = await T.runnerLookup(async () => { throw new Error('down'); }, ctx)([MATN]);
    ok('9  a runner that throws yields an unsourced matn, not an exception',
      thrown.length === 1 && thrown[0].subjectIds.length === 0);
  }
  // ── ١٠ · THE FOUR RULINGS OF THE REPAIR ORDER, AFTER THE OWNER'S OWN TRIAL ──
  console.log('\n--- 10. THE REPAIR ORDER: THE CARD, THE GRADE, THE SENTENCE, THE STRAY TAG ---');
  {
    const lookupWith = (ids, companion) => lookupOf({
      [MATN]: { matn: MATN, subjectIds: ids, atoms: ids.map(() => atomFor(MATN, companion || 'عمر')) },
    });

    // ١٠-أ · §١ — THE HADITH CARD BECOMES PROSE, AND THE MATN IS NOT TOUCHED BY A LETTER.
    // The card is written the way lib/system-prompt.js:817 tells the model to write one, with its
    // own remembered مخرِّج and درجة in the attributes, and vocalised as the answers ship.
    const VOCALISED = 'إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ';
    const answerCard = 'الحمد لله. النية أصل كل عمل.\n'
      + `<hadith narrator="أخرجه البخاري ومسلم" ruling="متفق عليه">${VOCALISED}</hadith>\n`
      + 'وهذا الحديث العظيم أصل في الإخلاص.';
    const dissolved = await T.applyTakhrij(answerCard, {
      env: ON,
      lookup: lookupOf({
        [VOCALISED]: {
          matn: VOCALISED,
          subjectIds: ['FC-000645', 'FC-000658'],
          atoms: [atomFor(VOCALISED, 'عمر بن الخطاب'), atomFor(VOCALISED, 'عمر بن الخطاب')],
        },
      }),
    });
    ok('10a the hadith card is gone and the matn stands in prose where it stood',
      !/<\/?hadith/iu.test(dissolved.text)
      && dissolved.text.includes('«' + VOCALISED + '» (البخاري)'), JSON.stringify(dissolved.text));
    ok('10a ...not one letter of the matn was added or taken away',
      dissolved.text.includes(VOCALISED), JSON.stringify(dissolved.text));
    ok('10a ...and the remembered مخرِّج and درجة of the card reach no reader',
      !dissolved.text.includes('أخرجه البخاري ومسلم') && !dissolved.text.includes('narrator'),
      JSON.stringify(dissolved.text));
    ok('10a ...and the prose around it is byte-identical',
      dissolved.text.startsWith('الحمد لله. النية أصل كل عمل.\n')
      && dissolved.text.endsWith('\nوهذا الحديث العظيم أصل في الإخلاص.'), JSON.stringify(dissolved.text));
    ok('10a the pass names where the matn came from, so this is read and not inferred',
      dissolved.entries.length === 1 && dissolved.entries[0].from === 'card',
      JSON.stringify(dissolved.entries));
    // AND A CARD AND A PROSE MATN IN ONE ANSWER ARE BOTH TAKHRIJ'D — §١/٣: «فيجتمع البابان».
    const both = await T.applyTakhrij(
      `قال النبي صلى الله عليه وسلم: «${OTHER}».\n<hadith>${MATN}</hadith>`,
      {
        env: ON,
        lookup: lookupOf({
          [MATN]: { matn: MATN, subjectIds: ['FC-000645'], atoms: [atomFor(MATN, 'عمر')] },
          [OTHER]: { matn: OTHER, subjectIds: ['FC-000648'], atoms: [atomFor(OTHER, 'أبو هريرة')] },
        }),
      },
    );
    ok('10a a prose matn and a card in one answer are BOTH written, neither instead of the other',
      both.text.includes('«' + OTHER + '» (مسلم)') && both.text.includes('«' + MATN + '» (البخاري)')
      && !/<\/?hadith/iu.test(both.text), JSON.stringify(both.text));

    // ١٠-أ (٢) · §١/٤ — THE LENGTH FLOOR WAS A LOTTERY ON THE HARAKAT, AND IT IS CLOSED.
    // «الحمو الموت» reached the owner with no takhrij: 11 characters bare, 17 vocalised, and the
    // floor demanded 12. The floor is now two WORDS on the bare letters, so the same hadith is the
    // same hadith however the model spelled it — and «الحج عرفة», nine bare characters and a whole
    // narration, is inside it.
    const seenIn = (text) => T.findMatns(text).map((one) => one.matn);
    ok('10a a matn is not taken or dropped by whether the model vocalised it',
      seenIn('وقال النبي صلى الله عليه وسلم: «الحمو الموت».').length === 1
      && seenIn('وقال النبي صلى الله عليه وسلم: «الحَمْوُ المَوْتُ».').length === 1,
      JSON.stringify([seenIn('وقال النبي صلى الله عليه وسلم: «الحمو الموت».'),
        seenIn('وقال النبي صلى الله عليه وسلم: «الحَمْوُ المَوْتُ».')]));
    ok('10a ...and a two-word narration is a matn, nine bare letters and all',
      seenIn('وقال النبي صلى الله عليه وسلم: «الحج عرفة» فالوقوف ركن.').length === 1);
    ok('10a CAUSAL: one quoted word is a word being discussed, and is left alone',
      seenIn('وقال النبي صلى الله عليه وسلم: «الصبر» خير.').length === 0);

    // ١٠-ب · §٢ — NO مخرِّج BELOW THE SHAYKHAYN WITHOUT A SUFFIX. EVER.
    // Driven over the WHOLE ladder rather than over one fixture: every row that can be an outlet
    // is asked, and the row fails on the first one that would ship a bare name.
    const bare = [];
    for (const row of L.TAKHRIJ_LADDER) {
      if (row.shaykh) continue;
      const built = L.composeParenthetical(row.ids);
      if (!built.sourced) continue;
      // §١ — AND A DENIAL IS NOT A NAME WITH A MISSING SUFFIX. «(لا يثبت مرفوعا)» is the whole
      // content of the parentheses when a grader of weakness is the only ladder book that
      // answered; the ruler travels in the record (`ruledBy`), which row 11 below reads.
      if (built.text === L.NOT_RAISED) continue;
      // COMPREHENSIVE 3.4a: a grader book that holds the matn and writes no ruling word is the sentence this file owns, alone between
      // the parentheses: it names no collection, so it is no bare name.
      if (built.text === L.NO_RULING) continue;
      if (!built.text.includes(' · ')) bare.push(row.display + ' -> ' + built.text);
    }
    ok('10b no ladder row below the Shaykhayn can produce a bare collection name',
      bare.length === 0, JSON.stringify(bare));
    ok('10b ...and the suffix is the grade when a grader stated one',
      L.composeParenthetical(['FC-000658', 'FC-000788'], { 'FC-000788': ['صحيح'] }).text === 'الترمذي · صحيح'
      && L.composeParenthetical(['FC-000658', 'FC-000788'], { 'FC-000788': ['صحيح'] }).ruled === true);
    ok('10b ...and otherwise it says the ruling was not found, in those words',
      L.composeParenthetical(['FC-000760']).text === 'البيهقي · ' + L.NO_RULING
      && L.composeParenthetical(['FC-000760']).ruled === false);
    ok('10b CAUSAL: the two Ṣaḥīḥs are the only three strings that stand alone',
      L.composeParenthetical(['FC-000645']).text === 'البخاري'
      && L.composeParenthetical(['FC-000648']).text === 'مسلم'
      && L.composeParenthetical(['FC-000645', 'FC-000648']).text === L.AGREED_UPON);
    // AND OVER DELIVERED TEXT, because that is where the owner read «(البيهقي)».
    const below = await T.applyTakhrij(answerWith(MATN), { env: ON, lookup: lookupWith(['FC-000760']) });
    ok('10b a delivered answer never carries a collection alone below the Shaykhayn',
      below.text.includes('(البيهقي · ' + L.NO_RULING + ')') && !below.text.includes('(البيهقي)'),
      JSON.stringify(below.text));

    // ١٠-ج · §٣ — THE PARENTHESES MAY NOT CUT A SENTENCE IN HALF.
    // The owner's own sentence, which reached his screen broken.
    const CARRIED = 'اختلاف أمتي رحمة';
    const embedded = 'وقد اشتهر ما يروى عن النبي صلى الله عليه وسلم، لكن هذا لا يعني أن اللفظ '
      + `المشهور «${CARRIED}» حديث ثابت عنه.`;
    const moved = await T.applyTakhrij(embedded, {
      env: ON,
      // BATCH 4 [b34] — ضعيف الجامع's entry writes «(ضعيف)».
      lookup: lookupOf({ [CARRIED]: { matn: CARRIED, subjectIds: ['FC-000791'], atoms: [rulingAtomFor(CARRIED, 'ضعيف')] } }),
    });
    ok('10c a matn that is a مضاف إليه does NOT take the parentheses between it and its خبر',
      moved.text.includes(`«${CARRIED}» حديث ثابت عنه`), JSON.stringify(moved.text));
    ok('10c ...they stand at the end of the sentence instead, and the sentence reads whole',
      moved.text.endsWith(`حديث ثابت عنه (${L.NOT_RAISED}).`), JSON.stringify(moved.text));
    ok('10c ...and the pass says it deferred them rather than leaving it to be guessed',
      moved.entries.length === 1 && moved.entries[0].deferred === true,
      JSON.stringify(moved.entries));
    // CAUSAL: مقول القول — a colon in front of the quotation — still takes them immediately.
    const quoted = await T.applyTakhrij(answerWith(MATN), { env: ON, lookup: lookupWith(['FC-000645']) });
    ok('10c CAUSAL: a quotation introduced by a colon keeps its parentheses beside it',
      quoted.text.includes(`«${MATN}» (البخاري)`) && quoted.entries[0].deferred === false,
      JSON.stringify(quoted.text));
    // AND WHERE THERE IS NO SAFE POSITION, NOTHING IS WRITTEN AT ALL (§٣/٢).
    const noRoom = `وسبب ذلك ما ورد عن النبي صلى الله عليه وسلم أن «${MATN}» أصل`;
    const declined = await T.applyTakhrij(noRoom, { env: ON, lookup: lookupWith(['FC-000645']) });
    ok('10c with no full stop to defer to, not one character is injected',
      declined.text === noRoom, JSON.stringify(declined.text));
    ok('10c ...and it is recorded as a ruling, not lost as a silence',
      declined.problems.includes(T.TAKHRIJ_NO_SLOT)
      && declined.entries[0].declined === 'no_safe_slot', JSON.stringify(declined.problems));
    // THE ORDER'S OWN WORDING OF THE ROW: the parentheses are attached only where a closing mark
    // is followed by a stop, or at the end of the sentence. Asserted over every delivered fixture
    // above rather than over one.
    const readable = [dissolved, both, below, moved, quoted].map((run) => run.text);
    ok('10c in every delivered fixture the parentheses follow a closing mark or a sentence end',
      readable.every((text) => [...text.matchAll(/\(([^()]*)\)/gu)].every((hit) => {
        const before = text.slice(0, hit.index).replace(/\s+$/u, '');
        return /»$/u.test(before) || /[.!؟،؛:ء-ي]$/u.test(before);
      })) && readable.every((text) => !/»\s*\([^()]*\)\s*[ء-ي]+\s+(?:حديث|أصل)\b/u.test(text)),
      JSON.stringify(readable));

    // ١٠-د · §٤-أ — A CLOSING TAG WITH NO OPENING TAG REACHES NO READER.
    // The defect the owner saw, reproduced through the seat that caused it: the delivery seal at
    // api/ask.js:1049. `sentences()` used to cut inside a `<hadith>` block, drop the piece holding
    // the opening tag and its unpublished `ruling`, and leave `</hadith>` standing in the prose.
    const LOCK = await esm('lib/takhrij-lock.js');
    const CARD_ANSWER = '<hadith narrator="أخرجه مسلم" ruling="أخرجه مسلم (55)">'
      + 'الدِّينُ النَّصِيحَةُ. قُلْنَا: لِمَنْ يَا رَسُولَ اللهِ؟ قَالَ: لِلهِ وَلِكِتَابِهِ'
      + '</hadith>\nوهذا الحديث أصل عظيم في الدين.';
    const sealedCard = LOCK.lockTakhrij(CARD_ANSWER, []);
    ok('10d a card whose takhrij nobody published is dropped WHOLE, tag and all',
      !/<\/hadith>/iu.test(sealedCard.text) && !/<hadith\b/iu.test(sealedCard.text),
      JSON.stringify(sealedCard.text));
    ok('10d ...and the reader is never handed the tail of a hadith as the head of an answer',
      !sealedCard.text.trimStart().startsWith('قُلْنَا'), JSON.stringify(sealedCard.text));
    ok('10d CAUSAL: a card whose takhrij IS on a fetched page survives entire',
      /<hadith\b/iu.test(LOCK.lockTakhrij(CARD_ANSWER, [{ passage: 'أخرجه مسلم (55) في صحيحه', title: 'مسلم' }]).text),
      JSON.stringify(LOCK.lockTakhrij(CARD_ANSWER, [{ passage: 'أخرجه مسلم (55) في صحيحه', title: 'مسلم' }]).text));
    ok('10d and no delivered fixture of this guard carries a stray closing tag',
      readable.every((text) => !/<\/(?:hadith|verse|source|surah|dhikr|worship|book|document)\s*>/iu.test(text)));

    // AND THE ONE PHRASE THIS PASS WRITES THAT THE SEAL READS AS AN ATTRIBUTION.
    // «(متفق عليه)» is a takhrij span, and the seal drops the sentence carrying it unless a FETCHED
    // page publishes it. The pages that do are the ladder rows the library just confirmed, and the
    // pass hands them over in `sealProof`. Without them the takhrij deletes the hadith it sourced.
    const agreedRun = await T.applyTakhrij(answerWith(MATN), {
      env: ON, lookup: lookupWith(['FC-000645', 'FC-000648'], 'عمر بن الخطاب'),
    });
    ok('10d the pass writes «متفق عليه» and names the two books that proved it',
      agreedRun.text.includes('(' + L.AGREED_UPON + ')')
      && agreedRun.entries[0].sealProof.includes('البخاري')
      && agreedRun.entries[0].sealProof.includes('مسلم'), JSON.stringify(agreedRun.entries));
    // ── AND ON 20 SEPTEMBER 2026 THE SEAL STOPPED ACCEPTING A BARE BOOK NAME ──
    // `lib/takhrij-lock.js` used to establish a bare «متفق عليه» from the two names appearing
    // ANYWHERE on a fetched page. That is how «ما ثبت في الصحيحين» reached the owner's screen over
    // a narration the Ṣaḥīḥayn do not carry; guards/sahihayn-link-guard.cjs holds that case. The
    // rule now asks that ONE passage name both Shaykhs AND speak about the matn being claimed.
    //
    // THIS PASS'S OWN PROOF ROWS NO LONGER MEET IT, AND THAT IS MEASURED, NOT ASSUMED. `sealProof`
    // hands over the ladder books BY NAME and nothing else — «no atom text travels», lib/takhrij.js
    // :1252 — so the rows fold to «صحيح البخاري» · «صحيح مسلم» and share no word with the sentence
    // they exist to prove. The seal therefore now drops a «متفق عليه» THIS APP ITSELF VERIFIED, until that seat was changed to hand the matn over with the name.
    //
    // THAT OVER-REFUSAL WAS CLOSED ON 20 September 2026, hours after it was measured. Its seat is
    // api/ask.js:1958, and it was closed by giving
    // those rows the matn they are proving. The two rows below say exactly what the seal does now.
    const proofRows = agreedRun.entries.flatMap((entry) => entry.sealProof.map((book) => ({ title: book, passage: book })));
    ok('10d a proof row that is a BARE BOOK NAME no longer establishes «متفق عليه»',
      LOCK.lockTakhrij(agreedRun.text, proofRows).text !== agreedRun.text,
      JSON.stringify(LOCK.lockTakhrij(agreedRun.text, proofRows).text));
    // AND THE MECHANISM IS INTACT where the row carries what a real fetched page carries: both
    // names in one passage, about this matn. Without this row the one above would read as «the
    // seal refuses every «متفق عليه»», which is not the rule and would hide a far worse defect.
    const matnProofRows = [{ title: 'صحيح البخاري',
      passage: 'أخرجه البخاري ومسلم عن عمر بن الخطاب رضي الله عنه قال: ' + MATN }];
    ok('10d ...while a page naming both Shaykhs ABOUT THIS MATN still leaves the sentence standing',
      LOCK.lockTakhrij(agreedRun.text, matnProofRows).text === agreedRun.text,
      JSON.stringify(LOCK.lockTakhrij(agreedRun.text, matnProofRows).text));
    ok('10d CAUSAL: with no proof at all the seal deletes the very hadith the library sourced',
      LOCK.lockTakhrij(agreedRun.text, []).text !== agreedRun.text,
      JSON.stringify(LOCK.lockTakhrij(agreedRun.text, []).text));
    ok('10d ...and a parenthetical the pass did NOT write hands the seal nothing',
      below.entries[0].sealProof.length === 0 && quoted.entries[0].sealProof.length === 0,
      JSON.stringify([below.entries[0].sealProof, quoted.entries[0].sealProof]));
    // AND api/ask.js REALLY HANDS IT OVER, read off the file rather than assumed.
    const askSrc = require('fs').readFileSync(path.join(REPO, 'api/ask.js'), 'utf8');
    ok('10d api/ask.js puts the proven rows into the seal and nowhere else',
      askSrc.includes('...storedFinalizerSources, ...takhrijProvenRows]')
      && askSrc.includes("takhrijProvenRows.push({ title: book, passage: book + ' ' + String(entry.matn || '') })")
      // ...and NOT into the finalizer's own source list, where it would widen what counts as
      // evidence for a card or a citation.
      && !/sources:\s*\[[^\]]*takhrijProvenRows/u.test(askSrc),
      'the wire is not the one this row describes');

    // ── ١١١ SECOND ORDER, STEP 1 — THE SEAT KEEPS WHAT THE SEAL KEPT ──────────
    // MEASURED 21 September 2026 on the twin, in three of four shapes (T14 T23 T25): the seal kept
    // «(متفق عليه)» over these rows, and lib/finalize-reader-text.js — locking a second time over
    // `sources` alone — deleted the sentence and salvaged the matn bare. The seat is now handed the
    // same rows as `takhrijProven`, for its lock and nothing else. This row falls the moment the
    // finalizer deletes a parenthetical the pass proved.
    const FIN = await esm('lib/finalize-reader-text.js');
    const askRows = agreedRun.entries.flatMap((entry) => entry.sealProof.map((book) => (
      { title: book, passage: book + ' ' + String(entry.matn || '') })));
    const sealedAgreed = LOCK.lockTakhrij(agreedRun.text, askRows).text;
    const seat1 = (text, extra) => FIN.finalizeReaderText({ kind: 'answer', text, sources: [], ...extra }).text;
    ok('111-S1 the seal keeps the proven «(متفق عليه)» over the rows api/ask.js builds',
      sealedAgreed === agreedRun.text, JSON.stringify(sealedAgreed));
    ok('111-S1 the finalizer handed the same rows keeps it too — parenthetical, frame and matn',
      seat1(sealedAgreed, { takhrijProven: askRows }) === sealedAgreed,
      JSON.stringify(seat1(sealedAgreed, { takhrijProven: askRows })));
    ok('111-S1 CAUSAL: without the rows the finalizer deletes the parenthetical the pass proved',
      !seat1(sealedAgreed).includes('(' + L.AGREED_UPON + ')'), JSON.stringify(seat1(sealedAgreed)));
    const modelAgreed = sealedAgreed + '\nقال رسول الله صلى الله عليه وسلم: «لا يدخل الجنة قتات» (متفق عليه).';
    const seatedBoth = seat1(modelAgreed, { takhrijProven: askRows });
    ok('111-S1 ...a «(متفق عليه)» the MODEL wrote over another matn still goes, the proven one stays',
      seatedBoth.includes(sealedAgreed.trim()) && seatedBoth.split('(' + L.AGREED_UPON + ')').length === 2,
      JSON.stringify(seatedBoth));
    ok('111-S1 api/ask.js hands the proven rows to the finalizer as `takhrijProven`, not as `sources`',
      askSrc.includes('takhrijProven: takhrijProvenRows,'), 'the finalizer context does not carry them');
  }
  // ── ١١ · §١ — «لا يثبت مرفوعا» MAY NOT LEAVE WITHOUT A حاكم BEHIND IT ────
  //
  // THE OWNER'S ROW, IN HIS WORDS: «وزِدْ صفًّا في الحارسِ يمنعُ خروجَ (لا يثبت مرفوعا) بلا
  // حكمِ حاكمٍ مرافقٍ في السجلّ». So the assertion is made TWICE over: on the composer, for every
  // shape of hit it can be handed, and on DELIVERED TEXT, where the owner read the defect.
  console.log('\n--- 11. THE DENIAL IS A RULING SOMEBODY MADE, OR IT DOES NOT LEAVE ---');
  {
    const text = answerWith(MATN);
    const lookupWith = (ids) => lookupOf({
      [MATN]: { matn: MATN, subjectIds: ids, atoms: ids.map((id) => shapedAtomFor(id, MATN, 'عمر')) },
    });

    // (أ) THE COMPOSER, OVER EVERY SUBSET OF THE LADDER THAT IS WORTH ASKING ABOUT.
    // Each row alone, and each row paired with every other: the denial must never appear
    // without `ruledBy` naming a grader whose own stated ruling is one of NOT_ESTABLISHED_GRADES.
    const offenders = [];
    const ladderIds = L.TAKHRIJ_LADDER.map((row) => row.ids[0]);
    for (let i = 0; i < ladderIds.length; i += 1) {
      for (let j = i; j < ladderIds.length; j += 1) {
        const ids = i === j ? [ladderIds[i]] : [ladderIds[i], ladderIds[j]];
        // BATCH 4 [b34] — each grader is handed the ruling its title states AS IF its entry wrote
        // it, so the denial door is still exercised over every subset; nothing else is handed.
        const written = {};
        for (const id of ids) { const row = L.ladderRowFor(id); if (row && row.grader && row.grade) written[id] = [row.grade]; }
        const built = L.composeParenthetical(ids, written);
        if (built.text !== L.NOT_RAISED) continue;
        const ruled = built.ruled === true && L.NOT_ESTABLISHED_GRADES.includes(built.grade)
          && String(built.ruledBy || '').length > 0;
        if (!ruled) offenders.push(ids.join('+') + ' -> ' + JSON.stringify(built));
      }
    }
    ok('11  no combination of ladder books produces a denial nobody ruled',
      offenders.length === 0, JSON.stringify(offenders.slice(0, 3)));
    ok('11  ...and the empty library produces no denial at all, but silence',
      L.composeParenthetical([]).silent === true && L.composeParenthetical([]).text === '');
    // CHANGED BY THE OWNER'S WORD OF 2 OCTOBER (COMPREHENSIVE 3.4a; it read «silence too» since 19 September). A grader book that HOLDS the
    // matn and writes no ruling word beside it no longer leaves the matn bare: it says what is true, in the file's own sentence.
    ok('11  ...and a book that merely HOLDS the matn with no stated ruling says «no ruling was found», never a denial and never silence',
      L.composeParenthetical(['FC-002040']).silent === false && L.composeParenthetical(['FC-002040']).text === L.NO_RULING
      && L.composeParenthetical(['FC-002040']).ruled === false, JSON.stringify(L.composeParenthetical(['FC-002040'])));

    // (ب) CAUSAL — the denial still leaves when a grader of weakness really is the only answer.
    // «حب الوطن من الإيمان» is the owner's own example, and السلسلة الضعيفة is the book that
    // rules it: measured live on ezik-shamela-20260820 on 19 September 2026.
    const denied = await T.applyTakhrij(text, { env: ON, lookup: lookupWith(['FC-002061']) });
    ok('11  CAUSAL: a grader of weakness alone DOES print the denial',
      denied.text.includes('(' + L.NOT_RAISED + ')'), JSON.stringify(denied.text));
    ok('11  ...and the record beside it names who ruled, and what he ruled',
      denied.entries[0].ruledBy === 'السلسلة الضعيفة' && denied.entries[0].ruled === true,
      JSON.stringify(denied.entries));
    ok('11  ...and no Companion is put in front of a sentence that denies the narration',
      !/رضي الله عن/u.test(denied.text), JSON.stringify(denied.text));

    // (ج) OVER DELIVERED TEXT, every fixture this guard ships: a denial in the prose and no
    // ruler in the record is the shape the owner read on his screen, and it cannot occur.
    const runs = [
      await T.applyTakhrij(text, { env: ON, lookup: lookupOf({}) }),
      await T.applyTakhrij(text, { env: ON, lookup: lookupWith(['FC-000658']) }),
      await T.applyTakhrij(text, { env: ON, lookup: lookupWith(['FC-000645', 'FC-000648']) }),
      await T.applyTakhrij(text, { env: ON, lookup: lookupWith(['FC-002061']) }),
      await T.applyTakhrij(text, { env: ON, lookup: lookupWith(['FC-002060', 'FC-000791']) }),
    ];
    ok('11  in every delivered fixture, a printed denial has a ruler in the record',
      runs.every((run) => !run.text.includes(L.NOT_RAISED)
        || run.entries.some((entry) => entry.parenthetical === L.NOT_RAISED && entry.ruledBy)),
      JSON.stringify(runs.map((run) => run.text)));
    ok('11  MUTANT: a run whose library said nothing is byte-identical, every time',
      runs[0].text === text && runs[4].text === text, JSON.stringify([runs[0].text, runs[4].text]));
  }

  // ── ١٢ · §٢ — ONE MATN MAY NOT REACH THE READER TWICE ───────────────────
  console.log('\n--- 12. ONE MATN, ONE APPEARANCE ---');
  {
    // The owner's own shape: the model writes the narration in its sentence AND repeats it in a
    // card underneath. Vocalised in the card and bare in the prose, because that is how it came.
    const VOCALISED = 'إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ';
    const BARE = 'إنما الأعمال بالنيات';
    const answer = `وقال النبي صلى الله عليه وسلم: «${BARE}» فالنية أصل العمل.\n`
      + `<hadith narrator="أخرجه البخاري" ruling="صحيح">${VOCALISED}</hadith>\n`
      + 'وهذا أصل عظيم.';
    const out = await T.applyTakhrij(answer, {
      env: ON,
      lookup: lookupOf({
        [BARE]: { matn: BARE, subjectIds: ['FC-000645'], atoms: [atomFor(BARE, 'عمر بن الخطاب')] },
        [VOCALISED]: { matn: VOCALISED, subjectIds: ['FC-000645'], atoms: [atomFor(VOCALISED, 'عمر بن الخطاب')] },
      }),
    });
    const appearances = (text, matn) => (text.match(new RegExp(T.tolerant(matn), 'gu')) || []).length;
    ok('12  the narration reaches the reader ONCE',
      appearances(out.text, BARE) === 1, JSON.stringify(out.text));
    ok('12  ...and the copy that survives is the one in the sentence that introduces it',
      out.text.includes(`«${BARE}» (البخاري) فالنية أصل العمل.`), JSON.stringify(out.text));
    ok('12  ...and the card is gone whole, with no tag and no blank line behind it',
      !/<\/?hadith/iu.test(out.text) && !/\n\s*\n/u.test(out.text), JSON.stringify(out.text));
    ok('12  ...and the prose on both sides is untouched to the character',
      out.text.startsWith('وقال النبي صلى الله عليه وسلم:')
        && out.text.endsWith('\nوهذا أصل عظيم.'), JSON.stringify(out.text));
    ok('12  ...and the drop is recorded as a ruling rather than lost as a silence',
      out.problems.includes(T.TAKHRIJ_DUPLICATE_DROPPED)
        && out.entries.some((entry) => entry.dropped === true
          && entry.declined === 'duplicate_of_prose'), JSON.stringify(out.entries));
    // AND IT COSTS NO LOOKUP: the dropped card never becomes a query.
    const asked = [];
    await T.applyTakhrij(answer, {
      env: ON,
      lookup: async (matns) => { asked.push(matns.slice()); return matns.map((m) => ({ matn: m, subjectIds: [], atoms: [] })); },
    });
    ok('12  a dropped duplicate is never looked up',
      asked[0].length === 1 && asked[0][0] === BARE, JSON.stringify(asked));
    // CAUSAL — A CARD THAT REPEATS NOTHING IS STILL DISSOLVED AND STILL TAKHRIJ'D.
    const alone = `الحمد لله.\n<hadith narrator="عمر">${VOCALISED}</hadith>\nوبعد.`;
    const kept = await T.applyTakhrij(alone, {
      env: ON,
      lookup: lookupOf({ [VOCALISED]: { matn: VOCALISED, subjectIds: ['FC-000645'], atoms: [atomFor(VOCALISED, 'عمر')] } }),
    });
    ok('12  CAUSAL: a card that duplicates nothing keeps its place and gets its book',
      kept.text.includes(`«${VOCALISED}» (البخاري)`) && !/<\/?hadith/iu.test(kept.text),
      JSON.stringify(kept.text));
    // AND THE COMPARISON IS THE FOLDED ONE, so a card vocalised differently is still the same
    // narration — which is the case that actually shipped.
    ok('12  the duplicate is recognised across vocalisation',
      T.findTargets(answer).duplicates.length === 1
        && T.findTargets(answer).targets.length === 1, JSON.stringify(T.findTargets(answer)));
  }

  // ── ١٣ · §٣ — THE ROW CAP OF THIS PATH, AND THE MODEL'S OWN ────────────
  console.log('\n--- 13. THIRTY ROWS FOR THE TAKHRIJ, FIVE FOR THE MODEL ---');
  {
    const fs3 = require('fs');
    const toolsSrc = fs3.readFileSync(path.join(REPO, 'lib/free-brain/tools.js'), 'utf8');
    ok('13  the shared ceiling of the model path is untouched and still five',
      /export const MAX_RESULTS_PER_CALL = 5;/.test(toolsSrc));
    // R1 (brain-night 24 September 2026) — THE PIN MOVES FROM TEN TO THIRTY, AND WHY. Ten was «what
    // LIB_LIMIT_MAX makes the service return»; MEASURED tonight it is not: the service's own ceiling is
    // MAX_LIMIT 50 (C:\EZIK-LIB\service\src\contract.mjs:4), and the local twin of the production index
    // returned 30 rows for «لا ضرر ولا ضرار» over TEN distinct books at limit 30 (5 books at limit 10;
    // 100 is refused 400). At ten, one takhrij volume (إرواء الغليل ×7-8) filled the one ladder call and
    // the highest book that narrates the matn never reached the rows — «(البيهقي · صحيح)» where مالك
    // narrates it (H02), «(الضياء · صحيح)» where ابن خزيمة does (H04-b); six lower-book brackets in 43
    // graded answers. The row below drives that crowding and is RED at ten.
    ok('13  the takhrij path states its own thirty as a value',
      T.TAKHRIJ_ROWS_PER_CALL === 30);
    ok('13  ...and LIB_LIMIT_MAX lets thirty through (the runner clamps to it)',
      require('fs').readFileSync(path.join(REPO, 'lib/lib-contract.js'), 'utf8').includes('export const LIB_LIMIT_MAX = 30;'));
    {
      // THIRTY LADDER ROWS, ONE OF THEM THE TOP BOOK, AT POSITION 15. Rows 1-14 and 16-30 are البيهقي
      // (ladder 16); row 15 is مالك في الموطأ (ladder 3). The fake runner slices to ctx.resultCap exactly
      // as lib/free-brain/tools.js does. At ten the top book is never seen and the bracket names البيهقي.
      const rows30 = Array.from({ length: 30 }, (_, i) => ({ subjectId: i === 14 ? 'FC-000600' : 'FC-000760', text: atomFor(MATN, 'عمر') }));
      const crowded = T.runnerLookup(async (name, input, ctx) => {
        const ladderCall = Array.isArray(ctx.bookIds) && ctx.bookIds.length === L.TAKHRIJ_LADDER_IDS.length;
        const cap = Number.isInteger(ctx.resultCap) && ctx.resultCap > 0 ? ctx.resultCap : 5;
        return { text: '', calls: 1, added: ladderCall ? rows30.slice(0, cap) : [] };
      }, { libFlagValue: 'on', libToken: 'fixture' });
      const out = await T.applyTakhrij(answerWith(MATN), { env: ON, lookup: crowded });
      const paren = String((out.entries[0] || {}).parenthetical || '');
      ok('13  R1 · the top ladder book at row 15 of 30 wins the bracket (crowding by one volume)',
        paren.startsWith(L.ladderRowFor('FC-000600').display + ' · ') && !paren.includes(L.ladderRowFor('FC-000760').display),
        JSON.stringify(paren));
    }
    ok('13  ...and the runner reads a per-call cap instead of the constant',
      toolsSrc.includes('const cap = Number.isInteger(ctx.resultCap) && ctx.resultCap > 0'));
    // AND THE ADAPTER REALLY SENDS IT, driven rather than described.
    const seenCtx = [];
    const lookup = T.runnerLookup(async (name, input, ctx) => {
      seenCtx.push(ctx.resultCap);
      return { text: '', calls: 1, added: [] };
    }, { libFlagValue: 'on', libToken: 'fixture' });
    await lookup([MATN]);
    ok('13  the takhrij adapter asks the runner for thirty rows',
      seenCtx.length === 1 && seenCtx[0] === 30, JSON.stringify(seenCtx));
    // R1 · AND THE WIRE CARRIES IT. The cap was sliced from the reply but never asked of the
    // service: with resultCap already thirty the recorded body was still `{ q, limit: 10 }`
    // (measured on the twin of the production index, brain-night 2026-09-24), so the slice of
    // thirty was a slice of ten. The real runner is driven here with a fake fetch that records
    // the body: the takhrij path asks for thirty; a caller with no resultCap sends the ten it
    // always sent, byte for byte.
    {
      const TOOLS13 = await esm('lib/free-brain/tools.js');
      const bodies = [];
      const fetchImpl = async (url, init) => {
        bodies.push(JSON.parse(init.body));
        return {
          ok: true, status: 200, url: String(url),
          headers: { get: (k) => (String(k).toLowerCase() === 'content-type' ? 'application/json' : '') },
          text: async () => JSON.stringify({ hits: [] }),
        };
      };
      const wire = { table: TOOLS13.createEvidenceTable(), degraded: [], spend: [], libFlagValue: 'on', libToken: 'fixture', fetchImpl };
      await T.runnerLookup(TOOLS13.runTool, wire)([MATN]);
      await TOOLS13.runTool('search_library', { query: MATN }, wire);
      ok('13  R1 · the takhrij call asks the service for thirty rows on the wire',
        bodies.length === 2 && bodies[0].limit === 30, JSON.stringify(bodies.map((b) => b.limit)));
      ok('13  R1 · ...and a caller with no resultCap still sends the ten it always sent',
        bodies.length === 2 && bodies[1].limit === 10, JSON.stringify(bodies.map((b) => b.limit)));
    }
  }

  // ── ١٤ · §١ — NOT ONE OF THE FOUR CONFIDENCE MARKS REACHES THE READER ───
  //
  // THE ROW THE OWNER ASKED FOR BY NAME: «وزِدْ صفًّا في الحارسِ يمنعُ ظهورَ أيٍّ من وسومِ الثقةِ
  // الأربعةِ المنزوعةِ في المخرَج.» The four were ordered removed on 18 September. Three of them
  // live in lib/output-reviewer.js's REVIEW_TAGS and were removed there; the fourth,
  // the hadith-card heading in app.jsx, was a different mechanism and the removal never reached
  // it — so it was still being printed over the Prophet's ﷺ words on the live app.
  //
  // ── AND ON 19 SEPTEMBER THE OWNER ORDERED THE FOURTH REMOVED TOO ────────
  // «يُنزَعُ الوسمُ نزعًا تامًّا. وبطاقةُ الحديثِ تحملُ «من السنة النبوية» في الحالَينِ — بوجودِ
  //  الراوي والحكمِ وبعدمِهما. لا وسمَ ثالثَ ولا فراغ.» These rows are REWRITTEN to witness its
  // ABSENCE, not deleted and not softened: each one below fails the moment the mark comes back.
  //
  // NOT ONE OF THE FOUR IS TYPED HERE, and that is unchanged by the removal. The three are read
  // out of the reviewer's own frozen object; the fourth is read out of the ITEM 28 heading in
  // app.jsx, which names it and is the last place in the tree that does. A mark retyped by hand
  // is a mark this guard invented — and a hand-typed Arabic literal that silently matches
  // nothing is a measured trap in this tree, not a hypothetical one.
  //
  // AND THE PREMISE IS DRIVEN BEFORE THE CONCLUSION IS ASSERTED. First: app.jsx's own label
  // initialiser, lifted and evaluated, prints «من السنة النبوية» for a card with neither
  // narrator nor ruling. Then: no exit of this pass lets such a card survive at all.
  console.log('\n--- 14. THE FOUR REMOVED MARKS, AND THE CARD THAT PRINTED THE FOURTH ---');
  {
    const fs14 = require('fs');
    const RV = await esm('lib/output-reviewer.js');
    const appSrc = fs14.readFileSync(path.join(REPO, 'app.jsx'), 'utf8');

    // THE FOURTH MARK, READ OFF THE ONE HEADING THAT STILL NAMES IT. If that heading ever goes,
    // this section is blind and says so rather than passing quietly.
    const named = /A QUR'AN.C SPAN IS NOT A «([^»]+)»/u.exec(appSrc);
    ok('14  app.jsx still NAMES the removed fourth mark, so this section can read it',
      !!named, 'the ITEM 28 heading no longer names the mark — re-measure before trusting §14');
    const NEUTRAL = named ? named[1] : null;

    // THE REMOVAL ITSELF, IN THE SOURCE. The declaration is gone, the conditional is gone, and
    // the mark survives in app.jsx only inside comments — never as a string the app can print.
    ok('14  the fourth mark is no longer declared in app.jsx',
      !/const NEUTRAL_HADITH_LABEL\s*=/u.test(appSrc),
      'NEUTRAL_HADITH_LABEL is back in app.jsx');
    ok('14  ...and the card heading is no longer a decision about the attributes',
      !/\?\s*NEUTRAL_HADITH_LABEL/u.test(appSrc),
      'the two-way label initialiser is back in HadithCard');
    if (NEUTRAL) {
      const codeLines = appSrc.split('\n')
        .filter((line) => line.includes(NEUTRAL) && !/^\s*(?:\/\/|\*|\/\*)/u.test(line));
      ok('14  ...and every remaining occurrence of the mark in app.jsx is a comment',
        codeLines.length === 0, JSON.stringify(codeLines));
      // AND THE SHIPPED BUNDLE IS THE SAME FILE, checked separately: app.js is what a reader
      // loads, and a parity failure between the two is exactly how a removed mark ships anyway.
      const bundle = fs14.readFileSync(path.join(REPO, 'app.js'), 'utf8');
      const bundleCode = bundle.split('\n')
        .filter((line) => line.includes(NEUTRAL) && !/^\s*(?:\/\/|\*|\/\*)/u.test(line));
      ok('14  ...and the same is true of the bundle the reader actually loads',
        bundleCode.length === 0, JSON.stringify(bundleCode.map((l) => l.slice(0, 120))));
    }

    // THE NEW CONTRACT, DRIVEN. app.jsx's own constant and its own initialiser, lifted and run —
    // the same seam theme-coverage-guard.cjs pins the shape of, evaluated here rather than read.
    const constLiteral = /const SUNNAH_CARD_LABEL = '([^']+)';/u.exec(appSrc);
    ok('14  the card heading is now ONE constant this guard can read', !!constLiteral,
      'SUNNAH_CARD_LABEL is no longer a single-quoted literal in app.jsx');
    const SUNNAH = constLiteral ? constLiteral[1] : null;
    ok('14  ...and the initialiser reads that constant and asks nothing else',
      /let label = SUNNAH_CARD_LABEL;/u.test(appSrc),
      'the label initialiser in HadithCard no longer matches its pinned form');
    if (SUNNAH) {
      // eslint-disable-next-line no-new-func
      const decide = new Function('att', 'SUNNAH_CARD_LABEL', 'let label = SUNNAH_CARD_LABEL; return label;');
      ok('14  CAUSAL: a card with NO narrator and NO ruling prints «من السنة النبوية»',
        decide({ narrator: '', ruling: '' }, SUNNAH) === SUNNAH, JSON.stringify(SUNNAH));
      ok('14  CAUSAL: ...and a card WITH both prints the very same heading — one label, not two',
        decide({ narrator: 'عمر', ruling: 'صحيح' }, SUNNAH) === SUNNAH, JSON.stringify(SUNNAH));
      ok('14  ...and it is not the removed mark wearing a new name',
        NEUTRAL === null || SUNNAH !== NEUTRAL, JSON.stringify([SUNNAH, NEUTRAL]));
    }

    const FOUR = [...Object.values(RV.REVIEW_TAGS), NEUTRAL].filter((x) => x);
    ok('14  the four are FOUR — three review marks and the card heading',
      FOUR.length === 4 && new Set(FOUR).size === 4, JSON.stringify(FOUR));

    // THE CONCLUSION. Four exits of this pass, one card each, and none of them may leave it.
    const CARD = '<hadith>' + MATN + '</hadith>';
    const found = { [MATN]: { matn: MATN, subjectIds: ['FC-000645'], atoms: [atomFor(MATN, 'عمر بن الخطاب')] } };
    const isnadAtom = { [MATN]: { matn: MATN, subjectIds: ['FC-000645'], atoms: ['حدثنا سفيان قال: ' + MATN] } };
    const exits = [
      ['السكوت — لم تجد المكتبة شيئا', CARD, lookupOf({})],
      ['التخريج — وجدته', CARD, lookupOf(found)],
      ['نسبة في النثر حول البطاقة', CARD + '\nأخرجه البخاري.', lookupOf(found)],
      ['عنعنة في الذرة', CARD, lookupOf(isnadAtom)],
    ];
    for (const [name, answer, lookup] of exits) {
      // eslint-disable-next-line no-await-in-loop
      const out = await T.applyTakhrij(answer, { env: ON, lookup });
      ok('14  no <hadith> block survives the exit: ' + name,
        !/<\/?hadith/iu.test(out.text), JSON.stringify(out.text));
      ok('14  ...and not one of the four marks is in what is delivered: ' + name,
        !FOUR.some((mark) => out.text.includes(mark)), JSON.stringify(out.text));
      ok('14  ...and the matn itself left whole: ' + name,
        out.text.includes(MATN), JSON.stringify(out.text));
    }

    // MUTANT: the dissolver is disarmed at the silent exit, which is precisely the state the
    // owner measured on his preview. The card comes back — and with it the heading it prints.
    const src14 = fs14.readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8');
    const SEAM14 = 'if (isCard) dissolveBare();';
    const mutated = src14.replace(SEAM14, '// mutant: the card is left a card');
    ok('14  MUTANT: the seam that dissolves a declined card is findable',
      mutated !== src14, 'the mutant did not apply — the seam moved and this row is blind');
    if (mutated !== src14) {
      const tmp = path.join(REPO, 'lib', '.takhrij-mutant14-' + process.pid + '.mjs');
      fs14.writeFileSync(tmp, mutated);
      try {
        const M = await esm('lib/' + path.basename(tmp));
        const out = await M.applyTakhrij(CARD, { env: ON, lookup: lookupOf({}) });
        ok('14  MUTANT: with it disarmed the card comes back, and the guard sees it',
          /<\/?hadith/iu.test(out.text) && out.text.includes(NEUTRAL) === false,
          JSON.stringify(out.text));
      } finally { fs14.unlinkSync(tmp); }
    }
  }

  // ── ١٥ · §٢ — OUR PARENTHESES NEVER STAND BESIDE A STATED ATTRIBUTION ───
  //
  // «سطرانِ متجاورانِ ينسبانِ المتنَ إلى كتابَينِ مختلفَين — قوسُنا يقولُ ابنَ حبّان، ونثرُ عزك يقولُ
  // أبا داود. والقارئُ لا يدري أيَّهما يصدّق.» The rule is a POSITION and not a preference: where
  // the prose around the matn already carries «أخرجه فلان» · «رواه فلان» · «متفق عليه», nothing is
  // injected. No reconciling and no preferring — «الترجيحُ حكمٌ لم نقِسْه».
  console.log('\n--- 15. A NAME THE PROSE ALREADY WROTE IS NOT ARGUED WITH ---');
  {
    const lib = { [MATN]: { matn: MATN, subjectIds: ['FC-000703'], atoms: [atomFor(MATN, 'عمر بن الخطاب')] } };
    const prosed = 'وقال النبي صلى الله عليه وسلم: «' + MATN + '».\nأخرجه أبو داود.';
    const out = await T.applyTakhrij(prosed, { env: ON, lookup: lookupOf(lib) });
    ok('15  the owner’s own shape: the answer comes back byte-identical',
      out.text === prosed, JSON.stringify(out.text));
    ok('15  ...and no second book is named anywhere in it',
      !out.text.includes('ابن حبان'), JSON.stringify(out.text));
    ok('15  ...and it is recorded as a ruling, not lost as a silence',
      out.problems.includes(T.TAKHRIJ_PROSE_ATTRIBUTION)
        && out.entries[0].declined === 'prose_states_attribution',
      JSON.stringify([out.problems, out.entries]));
    ok('15  ...and the record shows WHAT was withheld and WHAT the prose said',
      out.entries[0].withheld === 'ابن حبان · ' + L.NO_RULING
        && out.entries[0].proseAttribution.indexOf('أخرجه') === 0,
      JSON.stringify(out.entries[0]));

    const sameSentence = 'وقال النبي صلى الله عليه وسلم: «' + MATN + '» رواه مسلم.';
    const two = await T.applyTakhrij(sameSentence, { env: ON, lookup: lookupOf(lib) });
    ok('15  an attribution in the matn’s own sentence silences it too',
      two.text === sameSentence, JSON.stringify(two.text));

    // AND THE NEGATIVE, WHICH IS WHAT KEEPS THIS ROW FROM BEING A BLANKET OFF-SWITCH.
    const bare = 'وقال النبي صلى الله عليه وسلم: «' + MATN + '».';
    const wrote = await T.applyTakhrij(bare, { env: ON, lookup: lookupOf(lib) });
    ok('15  CAUSAL: with no attribution in the prose the parentheses ARE written',
      wrote.text.includes('(ابن حبان · ' + L.NO_RULING + ')'), JSON.stringify(wrote.text));

    // A CARD ATTRIBUTE IS NOT PROSE. MEASURED: narrator="أخرجه البخاري" is never shown to
    // anybody, and reading it as the answer's own attribution silenced a proved takhrij.
    const withCard = 'وقال النبي صلى الله عليه وسلم: «' + MATN + '» فالنية أصل.\n'
      + '<hadith narrator="أخرجه البخاري" ruling="صحيح">' + OTHER + '</hadith>';
    const carded = await T.applyTakhrij(withCard, {
      env: ON,
      lookup: lookupOf({ ...lib, [OTHER]: { matn: OTHER, subjectIds: [], atoms: [] } }),
    });
    ok('15  an attribute inside a card block does not silence the prose beside it',
      carded.text.includes('(ابن حبان · ' + L.NO_RULING + ')'), JSON.stringify(carded.text));

    // AND A SENTENCE TOO FAR AWAY IS NOT «حول المتن».
    const far = 'وقال النبي صلى الله عليه وسلم: «' + MATN + '». ثم تكلم العلماء فيه. وأخرجه البخاري في موضع آخر.';
    const farOut = await T.applyTakhrij(far, { env: ON, lookup: lookupOf(lib) });
    ok('15  an attribution two sentences away is out of the window',
      farOut.text.includes('(ابن حبان · ' + L.NO_RULING + ')'), JSON.stringify(farOut.text));

    // AND A CARD IN THAT POSITION STILL DISSOLVES — §١ outranks the withholding of §٢.
    const cardProsed = '<hadith>' + MATN + '</hadith>\nأخرجه أبو داود.';
    const cardOut = await T.applyTakhrij(cardProsed, { env: ON, lookup: lookupOf(lib) });
    ok('15  a card whose prose attributes it is dissolved and left bare',
      cardOut.text === '«' + MATN + '»\nأخرجه أبو داود.', JSON.stringify(cardOut.text));

    // MUTANT: drop the check and the two contradicting lines ship, which is what he read.
    const fs15 = require('fs');
    const src15 = fs15.readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8');
    const mutated15 = src15.replace(
      'const stated = statedAttributionNear(original, target, floor, ceiling, input.creditedTo === true);',
      "const stated = ''; // mutant: the prose is not consulted",
    );
    ok('15  MUTANT: the seam is findable', mutated15 !== src15);
    if (mutated15 !== src15) {
      const tmp = path.join(REPO, 'lib', '.takhrij-mutant15-' + process.pid + '.mjs');
      fs15.writeFileSync(tmp, mutated15);
      try {
        const M = await esm('lib/' + path.basename(tmp));
        const out15 = await M.applyTakhrij(prosed, { env: ON, lookup: lookupOf(lib) });
        ok('15  MUTANT: without it the answer names two different books on two lines',
          out15.text.includes('(ابن حبان') && out15.text.includes('أخرجه أبو داود'),
          JSON.stringify(out15.text));
      } finally { fs15.unlinkSync(tmp); }
    }
  }

  // ── ١٦ · §٣ — THE LAFZ DOOR OPENS ON ONE LEAF ──────────────────────────
  //
  //   يُسمَح   بعد أن يوجد المتن في كتاب من السلم مطابقة تامة · استعلام الشيخين المضيق على
  //            المتن نفسه · استعلام كتب الحكم المضيق على المتن نفسه
  //   لا يُسمَح الاكتشاف الأول للمتن · البحث العام في الـ٣٦ · مطابقة جزء من المتن ببعضه
  //   والتسامح  التشكيل · علامات الاقتباس والترقيم · صيغة الإفراد والجمع في كلمة واحدة
  console.log('\n--- 16. THE LAFZ DOOR, AND THE ONE LEAF IT OPENS ON ---');
  {
    const NIYYAT = 'إنما الأعمال بالنيات';
    const NIYYA = 'إنما الأعمال بالنية';
    ok('16  exactly one word moves, and it is the plural/singular form',
      JSON.stringify(T.lafzVariants(NIYYAT)) === JSON.stringify([NIYYA]),
      JSON.stringify(T.lafzVariants(NIYYAT)));
    ok('16  ...and the harakat do not hide the ending from it',
      T.lafzVariants('إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ')[0] === NIYYA,
      JSON.stringify(T.lafzVariants('إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ')));
    ok('16  ...and a matn with no such word yields none',
      T.lafzVariants(OTHER).length === 0, JSON.stringify(T.lafzVariants(OTHER)));
    ok('16  ...and the fan-out is capped',
      T.LAFZ_MAX_VARIANTS === 2
        && T.lafzVariants('الصلاة والزكاة والصدقة والتوبة والرحمة').length <= 2);
    ok('16  ...and every variant differs from the matn in EXACTLY one word',
      T.lafzVariants('الصلاة والزكاة والصدقة').every((v) => {
        const a = 'الصلاة والزكاة والصدقة'.split(' ');
        const b = v.split(' ');
        return a.length === b.length && a.filter((w, i) => w !== b[i]).length === 1;
      }), JSON.stringify(T.lafzVariants('الصلاة والزكاة والصدقة')));

    // AND THE DOOR IS SHUT ON A FIRST DISCOVERY. Driven through the real pass with a recording
    // lookup, so what is asserted is what was ASKED and not what the module says of itself.
    const recorder = (answer) => {
      const calls = [];
      return {
        calls,
        run: (rows) => T.applyTakhrij(answer, {
          env: ON,
          lookup: async (matns, options) => {
            calls.push({ matns: [...matns], ids: (options && options.bookIds) || [] });
            return matns.map((matn) => rows(matn));
          },
        }),
      };
    };
    const unfound = recorder(answerWith(NIYYAT));
    await unfound.run((matn) => ({ matn, subjectIds: [], atoms: [] }));
    ok('16  a matn the ladder never carried is NEVER asked under a second wording',
      unfound.calls.every((call) => call.matns.every((m) => m === NIYYAT)),
      JSON.stringify(unfound.calls.map((c) => c.matns)));
    ok('16  ...and the graders are never narrowed to for it either',
      !unfound.calls.some((call) => JSON.stringify(call.ids) === JSON.stringify([...L.RULING_BOOK_IDS])),
      JSON.stringify(unfound.calls.map((c) => c.ids.length)));

    // AND IT OPENS ONCE THE MATN IS FOUND, WHOLE, IN A LADDER BOOK.
    const opened = recorder(answerWith(NIYYAT));
    await opened.run((matn) => (matn === NIYYAT
      ? { matn, subjectIds: ['FC-000673'], atoms: [atomFor(NIYYAT, 'عمر بن الخطاب')] }
      : { matn, subjectIds: [], atoms: [] }));
    const asked = opened.calls.flatMap((c) => c.matns);
    ok('16  a matn a ladder book carries IS asked again under its one-word variant',
      asked.includes(NIYYA), JSON.stringify(asked));
    // ١١١/٤ — the Ṣaḥīḥayn request is now one call per book; the graders are still asked
    // together, because splitting them was measured and bought nothing.
    ok('16  ...and the narrowed requests are narrowed — each Shaykh alone, then the graders',
      L.SHAYKHAYN_IDS.every((id) => opened.calls.some((c) => JSON.stringify(c.ids) === JSON.stringify([id])))
        && opened.calls.some((c) => JSON.stringify(c.ids) === JSON.stringify([...L.RULING_BOOK_IDS])),
      JSON.stringify(opened.calls.map((c) => c.ids)));
    ok('16  ...and the FIRST call is still the whole ladder on the matn itself, unwidened',
      JSON.stringify(opened.calls[0].ids) === JSON.stringify([...L.TAKHRIJ_LADDER_IDS])
        && JSON.stringify(opened.calls[0].matns) === JSON.stringify([NIYYAT]),
      JSON.stringify(opened.calls[0]));
    ok('16  ...and the ruling books are the ladder rows that state a grade, and only those',
      L.RULING_BOOK_IDS.length === L.TAKHRIJ_LADDER.filter((r) => r.grade).flatMap((r) => r.ids).length
        && L.RULING_BOOK_IDS.every((id) => (L.ladderRowFor(id) || {}).grade),
      JSON.stringify(L.RULING_BOOK_IDS));

    // AND «متفق عليه» STILL NEEDS BOTH ṢAḤĪḤS SEEN, however the second one was reached.
    const agreed = await T.applyTakhrij(answerWith(NIYYAT), {
      env: ON,
      lookup: async (matns) => matns.map((matn) => (matn === NIYYAT
        ? { matn, subjectIds: ['FC-000645'], atoms: [atomFor(NIYYAT, 'عمر بن الخطاب')] }
        : { matn, subjectIds: ['FC-000648'], atoms: [atomFor(NIYYA, 'عمر بن الخطاب')] })),
    });
    ok('16  CAUSAL: the variant is what turns «(البخاري)» into «(متفق عليه)»',
      agreed.text.includes('(' + L.AGREED_UPON + ')'), JSON.stringify(agreed.text));
    // AND A VARIANT THE ATOM DOES NOT CARRY PROVES NOTHING — the needle is still exact.
    const nearMiss = await T.applyTakhrij(answerWith(NIYYAT), {
      env: ON,
      lookup: async (matns) => matns.map((matn) => (matn === NIYYAT
        ? { matn, subjectIds: ['FC-000645'], atoms: [atomFor(NIYYAT, 'عمر بن الخطاب')] }
        : { matn, subjectIds: ['FC-000648'], atoms: ['باب في فضل النية والإخلاص'] })),
    });
    ok('16  ...and a Ṣaḥīḥ whose atom does not carry the variant adds nothing',
      nearMiss.text.includes('(البخاري)') && !nearMiss.text.includes('(' + L.AGREED_UPON + ')'),
      JSON.stringify(nearMiss.text));
  }


  // ── ١٧ · §١ OF THE CLOSING ORDER — NO ANSWER LEAVES HAVING LOST A MATN ──
  //
  // THE ROW THE OWNER ASKED FOR BY NAME: «وزِدْ صفًّا في الحارسِ يمنعُ خروجَ جوابٍ فُقِدَ منه
  // متنٌ كانَ فيه قبلَ الختم.»
  //
  // WHAT HE SAW, AND WHERE IT CAME FROM. In the wide battery of 19 September two hadiths were
  // deleted out of one answer about الإسبال and their commentary was left over nothing, and a
  // second answer began at «أمّا التفكّرُ في ذاتِ الله» because the sentence that answered the
  // question was gone. The seat is lib/takhrij-lock.js: a sentence carrying an attribution no
  // FETCHED page publishes is dropped whole, and a free-brain turn that cites nothing hands the
  // seal an empty page list — so «أخرجه البخاري» in the model's own prose took the Prophet's ﷺ
  // words out with it.
  //
  // IT IS MEASURED WITH THE SWITCH OFF, AND THAT IS THE POINT OF THIS SECTION. `lockTakhrij` is
  // the shipped seal (api/ask.js) and runs on every buffered reply whatever TAKHRIJ_V1 says. So
  // this section drives the LOCK ALONE, with no pass, no library and no flag.
  //
  // THE RULE: «ختمُ التسليمِ لا يحذفُ متنًا نبويًّا بحال. إن اضطرَّ إلى إسقاطِ شيءٍ فليُسقِطْ ما
  // حولَه، والمتنُ يبقى.» — and the other half of it, which is why this is not X-013/ز undone:
  // nothing of the sentence survives EXCEPT the quotation. No credit, no grade, no clause the
  // answer built on either.
  console.log('\n--- 17. THE SEAL MAY NOT DELETE A MATN ---');
  {
    const fs17 = require('fs');
    const LOCK17 = await esm('lib/takhrij-lock.js');
    // The owner's two witnesses, rebuilt from what SURVIVED on his screen, in the two shapes a
    // model writes a hadith in — a card, which is what the app's own instruction asks for, and
    // prose, which is what it sends anyway.
    const ISBAL_A = 'مَا أَسْفَلَ مِنَ الكَعْبَيْنِ مِنَ الإِزَارِ فَفِي النَّارِ';
    const ISBAL_B = 'إِزْرَةُ المُسْلِمِ إِلَى نِصْفِ السَّاقِ';
    const TAFAKKUR = 'تَفَكَّرُوا فِي آلَاءِ اللهِ وَلَا تَفَكَّرُوا فِي اللهِ';
    const LEAD_IN = 'فمن أدلة السنة:';
    const witnesses = [
      ['الإسبال · بطاقتان', [
        LEAD_IN,
        '<hadith narrator="أبو هريرة" ruling="أخرجه البخاري">' + ISBAL_A + '</hadith>',
        'وهذا نص في تحريم ما نزل عن الكعبين مطلقا.',
        '<hadith narrator="أبو سعيد" ruling="أخرجه أبو داود">' + ISBAL_B + '</hadith>',
        'وفيه بيان السنة في موضع الثوب.',
      ].join('\n'), [ISBAL_A, ISBAL_B], ['أخرجه البخاري', 'أخرجه أبو داود']],
      ['الإسبال · نثر', [
        LEAD_IN,
        'قال النبي صلى الله عليه وسلم: «' + ISBAL_A + '» أخرجه البخاري.',
        'وهذا نص في تحريم ما نزل عن الكعبين مطلقا.',
      ].join('\n'), [ISBAL_A], ['أخرجه البخاري']],
      ['تفكروا في آلاء الله · بطاقة', [
        '<hadith narrator="" ruling="رواه أبو نعيم في الحلية">' + TAFAKKUR + '</hadith>',
        'أما التفكر في ذات الله فمنهي عنه باتفاق أهل العلم.',
      ].join('\n'), [TAFAKKUR], ['رواه أبو نعيم']],
    ];
    for (const [name, draft, matns, credits] of witnesses) {
      // NO SOURCES AT ALL — the state a free-brain turn that cited nothing is really in.
      const sealed = LOCK17.lockTakhrij(draft, []);
      ok('17  the matn the answer had before the seal is still in it after: ' + name,
        matns.every((matn) => sealed.text.includes(matn)), JSON.stringify(sealed.text));
      ok('17  ...and the unpublished credit is gone: ' + name,
        credits.every((credit) => !sealed.text.includes(credit)), JSON.stringify(sealed.text));
      // BATCH 4 [b26] — a credit trailing a quotation in prose is now cut ALONE, so that matn never
      // leaves its sentence and there is nothing to salvage: the record is the credit-only cut. A
      // card's credit lives in its attributes and is still salvaged matn by matn.
      const creditOnly17 = !/<hadith/iu.test(draft);
      ok('17  ...and the removal is RECORDED, matn by matn: ' + name,
        creditOnly17
          ? sealed.degraded.includes('takhrij-credit-only:' + matns.length)
          : Array.isArray(sealed.salvagedMatns) && sealed.salvagedMatns.length === matns.length
            && sealed.degraded.includes('takhrij-matn-kept:' + matns.length),
        JSON.stringify([sealed.salvagedMatns, sealed.degraded]));
      ok('17  ...and no card tag is handed to the reader in its place: ' + name,
        !/<\/?hadith/iu.test(sealed.text), JSON.stringify(sealed.text));
      // AND THE LEAD-IN THAT INTRODUCED IT STAYS, because it is no longer introducing nothing.
      if (draft.startsWith(LEAD_IN)) {
        ok('17  ...and the line that introduced it is not orphaned away with it: ' + name,
          sealed.text.includes(LEAD_IN), JSON.stringify(sealed.text));
      }
    }

    // THE OTHER HALF — X-013/ز IS NOT UNDONE. A sentence that quotes nothing still goes whole,
    // and a grading is never left standing in this answer's own voice.
    const graded17 = 'وحديث صلاة الليل حديث صحيح ثابت رواه الترمذي.';
    const g17 = LOCK17.lockTakhrij(graded17, []);
    ok('17  a graded claim that quotes NOTHING is still dropped whole',
      !g17.text.includes('حديث صحيح') && !g17.text.includes('رواه الترمذي')
        && g17.salvagedMatns.length === 0, JSON.stringify(g17.text));
    const inside17 = 'قال النبي صلى الله عليه وسلم: «هذا الحديث رواه البخاري ومسلم عن أبي هريرة».';
    const i17 = LOCK17.lockTakhrij(inside17, []);
    ok('17  ...and a quotation that CARRIES the unpublished credit is not salvaged either',
      !i17.text.includes('رواه البخاري') && i17.salvagedMatns.length === 0, JSON.stringify(i17.text));
    const title17 = 'وقد ضعفه الألباني في «السلسلة الضعيفة» وصححه ابن حبان.';
    const t17 = LOCK17.lockTakhrij(title17, []);
    ok('17  ...and a BOOK TITLE in guillemets is not mistaken for a narration',
      t17.salvagedMatns.length === 0, JSON.stringify([t17.text, t17.salvagedMatns]));
    const kept17 = LOCK17.lockTakhrij(
      'قال النبي صلى الله عليه وسلم: «' + ISBAL_A + '» أخرجه البخاري.',
      // [111-b4b-64] — a page publishes a credit for THIS matn only where it names the book beside it.
      [{ title: 'البخاري', passage: 'أخرجه البخاري في صحيحه: «' + ISBAL_A + '»' }]);
    ok('17  ...and a PUBLISHED credit is left exactly as written, salvaging nothing',
      kept17.outcome === 'CLEAN' && kept17.salvagedMatns.length === 0, JSON.stringify(kept17.text));

    // MUTANT — the salvage is disarmed at its one seam, and the guard must see the matn vanish.
    // Without this the rows above would pass over a seal that never had the behaviour at all.
    const src17 = fs17.readFileSync(path.join(REPO, 'lib/takhrij-lock.js'), 'utf8');
    const SEAM17 = 'const salvage = matnToSalvage(s, sen, unsupported, { framed: true });';
    const mutant17 = src17.replace(SEAM17, 'const salvage = null; // mutant');
    ok('17  MUTANT: the seam that keeps the matn is findable',
      mutant17 !== src17, 'the mutant did not apply — the seam moved and §17 is blind');
    if (mutant17 !== src17) {
      const tmp17 = path.join(REPO, 'lib', '.takhrij-lock-mutant17-' + process.pid + '.mjs');
      fs17.writeFileSync(tmp17, mutant17);
      try {
        const M17 = await esm('lib/' + path.basename(tmp17));
        // BATCH 4 [b26] — a trailing credit is cut alone before the salvage is asked, so the
        // mutant is driven with a credit that does NOT stand apart (a narrator and a chapter follow
        // it), which the salvage alone keeps the matn from. [b12] — a trailing «، صححه الألباني» is
        // now a credit cut alone as well, so it could no longer be that witness.
        const broken17 = M17.lockTakhrij(
          'قال النبي صلى الله عليه وسلم: «' + ISBAL_A + '» رواه البخاري عن ابن عمر في كتاب اللباس.', []);
        ok('17  MUTANT: with it disarmed the hadith is deleted — the defect that was measured',
          !broken17.text.includes(ISBAL_A), JSON.stringify(broken17.text));
      } finally { fs17.unlinkSync(tmp17); }
    }

    // AND THE SEAT IS THE ONE api/ask.js REALLY USES — read off the file, not assumed.
    const askSrc17 = fs17.readFileSync(path.join(REPO, 'api/ask.js'), 'utf8');
    ok('17  api/ask.js seals every buffered reply with this very function',
      /const seal = \(text\) => \{\s*const locked = lockTakhrij\(/u.test(askSrc17),
      'the seal in api/ask.js is no longer lockTakhrij — §17 measures a seat nothing uses');
  }

  // ── ١٨ · فقرةٌ كتبَها الجوابُ مرّةً لا تُكتَبُ مرّتَين ────────────────────
  //
  // MEASURED, turn F14 of EZIK-RAW-CORPUS-2026-08-19.jsonl driven on this tree: two rounds,
  // no stream, `end_turn`; round two was round one word for word with ONE «[1]» added, the
  // whitespace fold made neither contain the other, and `joinRoundTexts` wrote 533 characters
  // twice — a paragraph and two cards, delivered to the reader a second time.
  //
  // THE WITNESS IS BUILT HERE AND NOT READ FROM THE CORPUS. The corpus lives outside the
  // repository; a guard that needs it is a guard that is skipped on a fresh clone. What is
  // reproduced is its SHAPE, which is the whole of the defect: one part, and that part again
  // with a citation marker in it.
  {
    const FB18 = await esm('lib/free-brain/loop.js');
    const fs18 = require('fs');
    const fold18 = (v) => String(v).replace(/\s+/gu, ' ').trim();
    const longestRepeat18 = (text) => {
      const f = fold18(text);
      const twice = (len) => {
        if (len <= 0) return '';
        const seen = new Set();
        for (let i = 0; i + len <= f.length; i += 1) {
          const k = f.slice(i, i + len);
          if (seen.has(k)) return k;
          seen.add(k);
        }
        return '';
      };
      let lo = 1; let hi = Math.floor(f.length / 2); let best = '';
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        const hit = twice(mid);
        if (hit) { best = hit; lo = mid + 1; } else hi = mid - 1;
      }
      return best;
    };
    const ROUND_A = [
      'الأضحية سنة وليست واجبة، وتُجزئُ الشاةُ الواحدةُ عن الرجل وأهل بيته إذا جمعهم بيتٌ واحد.',
      'أمّا إن كان الابنُ مستقلاً في بيتٍ آخرَ عن أبيه فلا تُجزئُه أضحيةُ والده، بل يُشرَعُ له أن يضحّي عن نفسه.',
    ].join(' ');
    // The same round again, with ONE citation marker added mid-paragraph. Nothing else moves.
    const ROUND_B = ROUND_A.replace('بيتٌ واحد.', 'بيتٌ واحد [1].');
    ok('18  the witness really is one part and that part again with a marker',
      ROUND_B !== ROUND_A && ROUND_B.length > ROUND_A.length,
      'the citation marker did not land — §18 is measuring nothing');

    const joined18 = FB18.joinRoundTexts([ROUND_A, ROUND_B]);
    const repeat18 = longestRepeat18(joined18);
    ok('18  a round that restates another modulo one citation marker is not shipped twice',
      repeat18.length < 60, 'longest run written twice: ' + repeat18.length + ' chars — ' + JSON.stringify(repeat18.slice(0, 80)));
    ok('18  ...and the part that CARRIES the citation is the one that survives',
      fold18(joined18) === fold18(ROUND_B), JSON.stringify(joined18.slice(0, 120)));
    ok('18  ...and the pinned join agrees, except that it keeps its head',
      longestRepeat18(FB18.joinRoundTextsHeadPinned([ROUND_B, ROUND_A])).length < 60,
      JSON.stringify(FB18.joinRoundTextsHeadPinned([ROUND_B, ROUND_A]).slice(0, 120)));

    // ── AND THE DROP IS A CONTAINMENT, NOT A RESEMBLANCE ───────────────────
    // The negative gate the order names by name: two DIFFERENT paragraphs that open alike are
    // both the reader’s, and a rule that deletes one of them is worse than the repetition.
    const NEAR_A = 'الصلاةُ ركنٌ من أركانِ الإسلام، وهي أوّلُ ما يُحاسَبُ عليه العبدُ يومَ القيامة.';
    const NEAR_B = 'الصلاةُ ركنٌ من أركانِ الإسلام، وتجبُ على كلِّ مسلمٍ بالغٍ عاقل، ولا تسقطُ بحال.';
    const near18 = FB18.joinRoundTexts([NEAR_A, NEAR_B]);
    ok('18  two different paragraphs that open alike are BOTH delivered',
      near18.includes(NEAR_A) && near18.includes(NEAR_B), JSON.stringify(near18));
    ok('18  ...and an exact repeat is still dropped, as it always was',
      FB18.joinRoundTexts([NEAR_A, NEAR_A]) === NEAR_A);
    ok('18  ...and a part that folds away to markers alone is not swallowed',
      FB18.joinRoundTexts([NEAR_A, '[1] [2]']).includes('[1] [2]'));

    // MUTANT — the fold is put back to whitespace alone, and the duplicate must return. Without
    // this the rows above would pass over a join that never had the behaviour at all.
    const loopPath18 = path.join(REPO, 'lib/free-brain/loop.js');
    const src18 = fs18.readFileSync(loopPath18, 'utf8');
    const SEAM18 = 'const fold = (value) => restateKey(value) || value.replace(';
    ok('18  MUTANT: the fold seam is findable', src18.includes(SEAM18),
      'the seam moved — §18 is blind and the duplicate can come back unseen');
    if (src18.includes(SEAM18)) {
      const mutant18 = src18.split(SEAM18).join('const fold = (value) => String(value).replace(');
      const tmp18 = path.join(REPO, 'lib', 'free-brain', '.loop-mutant18-' + process.pid + '.mjs');
      fs18.writeFileSync(tmp18, mutant18);
      try {
        const M18 = await esm('lib/free-brain/' + path.basename(tmp18));
        const broken18 = longestRepeat18(M18.joinRoundTexts([ROUND_A, ROUND_B]));
        ok('18  MUTANT: with the old fold the paragraph is written twice — the measured defect',
          broken18.length >= 60, 'the mutant shipped only ' + broken18.length + ' repeated chars');
      } finally { fs18.unlinkSync(tmp18); }
    }
  }

  // ── ١٩ · متنٌ يسقُطُ بالسقفِ يتركُ أثرًا، والجولةُ المبثوثةُ تقولُ ذلك ────────
  //
  // THREE EXITS OF THIS PASS WRITE NOTHING TO THE READER. Two of them said so —
  // `TAKHRIJ_SILENT` and `TAKHRIJ_UNSOURCED` — and the third, the matn cap, said nothing at
  // all: `targets.slice(0, TAKHRIJ_MAX_MATNS)` dropped the fifth matn of an answer with no
  // entry, no problem code and no line of trace. A reader who asked for six hadiths and was
  // given four takhrij could not be told apart from a reader whose library went quiet, and a
  // deliberate ruling nobody can see is indistinguishable from a bug.
  //
  // THE ROWS BELOW ASSERT THE RECORD AND, IN THE SAME BREATH, THAT IT COST NO BEHAVIOUR:
  // the text this pass ships is compared byte for byte against the SAME INPUTS run through
  // the same module with the records removed.
  {
    const fs19 = require('fs');
    const os19 = require('os');
    const T19 = await esm('lib/takhrij.js');
    const L19 = await esm('lib/takhrij-ladder.js');
    // ١١١/٥ — THE WITNESS IS BUILT FROM THE CAP, NOT FROM A NUMBER. A fixture written with six
    // matns stopped exceeding the cap the moment the cap became six, and §19 passed while
    // measuring nothing. The answer now always holds TWO more matns than the cap examines,
    // whatever the cap is, so the next round that moves it cannot blind this section.
    const POOL19 = [
      'انما الاعمال بالنيات وانما لكل امرئ ما نوى',
      'من غشنا فليس منا وهو حديث مشهور بين اهل العلم',
      'المسلم من سلم المسلمون من لسانه ويده في كل حال',
      'لا ضرر ولا ضرار في الاسلام على احد من الناس',
      'الصلاة على وقتها ثم بر الوالدين ثم الجهاد في سبيل الله',
      'الدين النصيحة قلنا لمن قال لله ولكتابه ولرسوله',
    ];
    const NEED19 = T19.TAKHRIJ_MAX_MATNS + 2;
    const MATNS19 = Array.from({ length: NEED19 }, (_unused, i19) => POOL19[i19 % POOL19.length]
      + (i19 < POOL19.length ? '' : ' وهذا لفظ آخر رقم ' + String(i19 + 1)));
    const ANSWER19 = MATNS19.map((m, i) => 'الوجه ' + (i + 1)
      + ': قال النبي صلى الله عليه وسلم: «' + m + '» وهذا أصل في الباب.').join('\n');
    const silent19 = async (matns) => matns.map((m) => ({ matn: m, subjectIds: [], atoms: [] }));
    const loud19 = async (matns, options) => matns.map((m) => {
      const ids = (options && options.bookIds) || L19.TAKHRIJ_LADDER_IDS;
      const use = ids.filter((id) => L19.SHAYKHAYN_IDS.includes(id));
      return {
        matn: m,
        subjectIds: use,
        atoms: use.map(() => 'عن ابي هريرة رضي الله عنه قال قال رسول الله صلى الله عليه وسلم ' + m),
      };
    });

    ok('19  precondition: the answer really holds more matns than the cap examines',
      T19.findTargets(ANSWER19).targets.length > T19.TAKHRIJ_MAX_MATNS,
      String(T19.findTargets(ANSWER19).targets.length) + ' vs cap ' + String(T19.TAKHRIJ_MAX_MATNS));

    for (const [name19, lookup19] of [['silent', silent19], ['loud', loud19]]) {
      const pass19 = await T19.applyTakhrij(ANSWER19, { env: ON, lookup: lookup19 });
      const tr19 = pass19.trace;
      ok('19  [' + name19 + '] the pass counts itself: found/examined/dropped/emitted',
        !!tr19 && [tr19.found, tr19.examined, tr19.dropped, tr19.emitted]
          .every((v) => Number.isInteger(v)), JSON.stringify(tr19));
      ok('19  [' + name19 + '] and the counts are the measurement, not a shape',
        tr19.found === MATNS19.length && tr19.examined === T19.TAKHRIJ_MAX_MATNS
          && tr19.dropped === MATNS19.length - T19.TAKHRIJ_MAX_MATNS, JSON.stringify(tr19));
      ok('19  [' + name19 + '] the cap names itself in `problems`',
        pass19.problems.includes(T19.TAKHRIJ_CAP_REACHED), JSON.stringify(pass19.problems));
      const over19 = pass19.entries.filter((e) => e.declined === 'over_matn_cap');
      ok('19  [' + name19 + '] every matn the cap dropped leaves an entry of its own',
        over19.length === MATNS19.length - T19.TAKHRIJ_MAX_MATNS,
        String(over19.length));
      ok('19  [' + name19 + '] ...and a dropped matn claims no source and wears no parentheses',
        over19.every((e) => e.parenthetical === '' && e.sourced === false && e.rewritten === false),
        JSON.stringify(over19));
      // THE RECORD IS COUNTS AND CODES. No question text, and nothing derived from one.
      ok('19  [' + name19 + '] the trace is four numbers and holds no text at all',
        Object.values(tr19).every((v) => typeof v === 'number'), JSON.stringify(tr19));
    }

    // ── AND IT COST NO BEHAVIOUR, PROVED AGAINST THE MODULE WITH THE RECORDS REMOVED ──
    // Not «the text looks the same»: the same module, with the two record-writing lines taken
    // out, driven on the same inputs, and the two outputs compared byte for byte.
    {
      const src19 = fs19.readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8');
      const SEAM19 = '  if (overCap.length) {';
      ok('19  MUTANT: the seam that writes the record is findable', src19.includes(SEAM19),
        'the seam moved — §19 is blind and the cap can go silent again unseen');
      const noRecord = src19.replace(SEAM19, '  if (false) { // mutant');
      const dir19 = fs19.mkdtempSync(path.join(os19.tmpdir(), 'ustaz-n111-19-'));
      const file19 = path.join(dir19, 'takhrij-norecord.mjs');
      fs19.writeFileSync(file19, noRecord.replace(/from\s+(['"])(\.[^'"]*)\1/gu,
        (_a, q, spec) => 'from ' + q + 'file:///'
          + path.resolve(REPO, 'lib', spec).replace(/\\/g, '/') + q));
      try {
        const M19 = await esm19(file19);
        const broken = await M19.applyTakhrij(ANSWER19, { env: ON, lookup: loud19 });
        ok('19  MUTANT: with the record removed the cap goes silent again — the measured defect',
          !broken.problems.includes('TAKHRIJ_CAP_REACHED')
            && broken.entries.every((e) => e.declined !== 'over_matn_cap'),
          JSON.stringify(broken.problems));
        // AND THE TEXT IS THE SAME EITHER WAY. This is the row that says the traces are free.
        const live = await T19.applyTakhrij(ANSWER19, { env: ON, lookup: loud19 });
        ok('19  the shipped text is byte-identical with the records and without them',
          live.text === broken.text, JSON.stringify([live.text.length, broken.text.length]));
        const liveS = await T19.applyTakhrij(ANSWER19, { env: ON, lookup: silent19 });
        const brokeS = await M19.applyTakhrij(ANSWER19, { env: ON, lookup: silent19 });
        ok('19  ...and on the silent path too', liveS.text === brokeS.text);
      } finally { try { fs19.rmSync(dir19, { recursive: true, force: true }); } catch { /* temp */ } }
    }

    // ── AND THE MODULE STILL HAS NO LOGGER OF ITS OWN ────────────────────
    // The counts ride back on the return value; the seat that already prints `[takhrij]` prints
    // them. That is what keeps this module drivable by a guard with no logger in the process.
    {
      const code19 = fs19.readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8')
        .split(/\r?\n/u).filter((line) => !/^\s*(\/\/|\*|\/\*)/u.test(line)).join('\n');
      ok('19  lib/takhrij.js writes no log line of its own', !/console\s*\./u.test(code19));
      const ask19 = fs19.readFileSync(path.join(REPO, 'api/ask.js'), 'utf8');
      ok('19  the four counts reach the seat that prints [takhrij]',
        ask19.includes('...(pass.trace || {}),'));
      ok('19  a streamed turn records the takhrij\'s OWN stand-down code',
        ask19.includes("out.degraded.push('takhrij:' + TAKHRIJ_SKIPPED_STREAMED);")
          && ask19.includes("import { takhrijDecision, TAKHRIJ_SKIPPED_STREAMED }"));
      // AND THE BORROWED NAME IS NOT REPLACED: three guards read `inside_emitted_bytes`.
      ok('19  ...and the ascription door\'s borrowed name is still beside it',
        ask19.includes("out.degraded.push('takhrij:inside_emitted_bytes');"));
    }
  }

  // ── ٢٠ · الطلبُ المضيَّقُ يحملُ معرِّفَ كتابٍ واحد ──────────────────────────
  //
  // Phase two exists because ten globally-best rows are not ten rows per book. Narrowing to the
  // two Ṣaḥīḥs TOGETHER left the same contest running between those two, and the measured cost
  // was a reader told nothing about a hadith البخاري publishes. ١١١/٤ splits it.
  //
  // THE ROWS BELOW DRIVE THE REAL PASS WITH A FIXTURE LIBRARY that answers a narrowed request
  // ONLY when it names exactly one book. A single call for both books gets nothing back — which
  // is the crowding-out, made deterministic — so a tree that merges the calls again cannot pass.
  {
    const fs20 = require('fs');
    const T20 = await esm('lib/takhrij.js');
    const L20 = await esm('lib/takhrij-ladder.js');
    const MATN20 = 'الصلاة على وقتها ثم بر الوالدين';
    const ANSWER20 = 'قال النبي صلى الله عليه وسلم: «' + MATN20 + '» وهذا أصل في الباب.';
    const BUKHARI20 = L20.SHAYKHAYN_IDS[0];
    const asked20 = [];
    // THE LIBRARY THAT ONLY ANSWERS A ONE-BOOK REQUEST. Everything else comes back empty, which
    // is the measured shape: the two books together return ten rows and none of them carry it.
    const lookup20 = async (matns, options) => {
      const ids = (options && options.bookIds) || [];
      asked20.push(ids.slice());
      const oneBook = ids.length === 1 && ids[0] === BUKHARI20;
      // ITEM D1-B -- 2026-10-15 brain-line (the owner's answer in the session: fix the fixture, keep the assertions).
      // WAS: «… عن ابن مسعود رضي الله عنه قال: <matn>» -- a Companion's own words, which since D1-B no longer prove a
      // matn the prose gives to the Prophet ﷺ. IS: the same narration with the Prophet's frame, as al-Bukhari has it.
      return matns.map((m) => (oneBook
        ? { matn: m, subjectIds: [BUKHARI20], atoms: ['حدثنا سفيان عن ابن مسعود رضي الله عنه قال: قال رسول الله صلى الله عليه وسلم: ' + m] }
        : { matn: m, subjectIds: [], atoms: [] }));
    };
    const pass20 = await T20.applyTakhrij(ANSWER20, { env: ON, lookup: lookup20 });

    const narrowed20 = asked20.filter((ids) => ids.length && ids.length < L20.TAKHRIJ_LADDER_IDS.length);
    ok('20  the narrowed request was made at all', narrowed20.length > 0,
      JSON.stringify(asked20.map((x) => x.length)));
    ok('20  and every narrowed Ṣaḥīḥayn request carries exactly ONE book id',
      asked20.filter((ids) => ids.some((id) => L20.SHAYKHAYN_IDS.includes(id))
        && ids.every((id) => L20.SHAYKHAYN_IDS.includes(id)))
        .every((ids) => ids.length === 1),
      JSON.stringify(asked20));
    ok('20  ...and BOTH Ṣaḥīḥs are still asked, one after the other',
      L20.SHAYKHAYN_IDS.every((id) => asked20.some((ids) => ids.length === 1 && ids[0] === id)),
      JSON.stringify(asked20));
    ok('20  the matns go down TOGETHER in the call for one book — not one call per hadith',
      asked20.filter((ids) => ids.length === 1).length === L20.SHAYKHAYN_IDS.length,
      String(asked20.filter((ids) => ids.length === 1).length));
    ok('20  and the book that only a one-book request could reach is named to the reader',
      pass20.text.includes('البخاري'), JSON.stringify(pass20.text));

    // ── AND WHAT COUNTS AS CARRYING THE MATN DID NOT MOVE ─────────────────
    // The one line the order locks: «ما اتّسعَ هو عددُ المرشّحينَ لا ما يُعَدُّ حملًا للمتن».
    // A guard that only counted calls would pass a tree that bought its extra witnesses by
    // loosening the test, which is the false-ascription door reopened from the side.
    const NEAR20 = 'حدثنا سفيان قال: الصلاة في أوّل الوقت أفضلُ الأعمال';
    ok('20  a near neighbour is still not a carrier',
      T20.atomCarriesMatn(NEAR20, MATN20) === false, JSON.stringify(NEAR20));
    ok('20  ...and an atom that really holds the matn still is one',
      T20.atomCarriesMatn('عن ابن مسعود قال: ' + MATN20, MATN20) === true);
    // AND THE ANCHOR RULE ITSELF, which is what the widening would have had to touch.
    const src20 = fs20.readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8');
    ok('20  the anchor is still four words and six tenths, untouched by this step',
      src20.includes('const MIN_ANCHOR_WORDS = 4;')
        && src20.includes('Math.max(MIN_ANCHOR_WORDS, Math.ceil(words.length * 0.6))'));

    // MUTANT — the two books are merged back into one call, and the reader loses the book.
    ok('20  MUTANT: the per-book seam is findable',
      src20.includes('for (const bookId of SHAYKHAYN_IDS) {'),
      'the seam moved — §20 is blind and the calls can be merged again unseen');
    if (src20.includes('for (const bookId of SHAYKHAYN_IDS) {')) {
      const mutant20 = src20
        .replace('for (const bookId of SHAYKHAYN_IDS) {', 'for (const bookId of [SHAYKHAYN_IDS]) {');
      const tmp20 = path.join(REPO, 'lib', '.takhrij-mutant20-' + process.pid + '.mjs');
      fs20.writeFileSync(tmp20, mutant20);
      try {
        const M20 = await esm('lib/' + path.basename(tmp20));
        const broken20 = await M20.applyTakhrij(ANSWER20, { env: ON, lookup: lookup20 });
        ok('20  MUTANT: merged back into one call, the book goes unnamed — the measured defect',
          !broken20.text.includes('البخاري'), JSON.stringify(broken20.text));
      } finally { fs20.unlinkSync(tmp20); }
    }

    // ── AND PHASE THREE IS DELIBERATELY NOT SPLIT, WITH ITS MEASUREMENT WRITTEN DOWN ──
    // ١١١/٤ measured the same question on the five graders and found ZERO gained on ten matns,
    // so it is left alone. The row pins the DECISION and its reason, so a later round that
    // splits it is made to re-measure rather than to copy a pattern.
    ok('20  the narrowed grader request still names all the graders at once',
      src20.includes('{ bookIds: RULING_BOOK_IDS }'),
      'phase three was split — ١١١/٤ measured that it buys nothing; re-measure before changing it');
    ok('20  ...and the measurement that decided it is written where the code is',
      src20.includes('AND THIS PHASE IS *NOT* SPLIT PER BOOK, BECAUSE IT WAS MEASURED'));
  }
  // ── ١١١ SECOND ORDER · A CHAPTER HEADING IS NOT A NARRATION ──────────────────
  // MEASURED 21 September 2026 on ezik-shamela-20260820: «الدين النصيحة» left as «(متفق عليه)»
  // because al-Bukhari's atom FC-000645:0044:001 carries the matn in its CHAPTER HEADING only —
  // the narrations under it are Jarir's pledge. That bracket was a false ascription. An atom that
  // opens with «باب» is now read from its first isnad; this row falls the moment a heading proves
  // a book again.
  console.log('\n--- S8. A CHAPTER HEADING IS NOT A NARRATION ---');
  {
    const fsS8 = require('fs'); const osS8 = require('os');
    const MATN8 = 'الدين النصيحة';
    const HEADING_ONLY = 'بَابُ قَوْلِ النَّبِيِّ صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ: " الدِّينُ النَّصِيحَةُ: لِلَّهِ وَلِرَسُولِهِ وَلِأَئِمَّةِ المُسْلِمِينَ وَعَامَّتِهِمْ "\n'
      + '57 - حَدَّثَنَا مُسَدَّدٌ، قَالَ: حَدَّثَنَا يَحْيَى، عَنْ إِسْمَاعِيلَ، قَالَ: حَدَّثَنِي قَيْسٌ، عَنْ جَرِيرِ بْنِ عَبْدِ اللَّهِ، قَالَ: بَايَعْتُ رَسُولَ اللَّهِ صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ عَلَى إِقَامِ الصَّلاَةِ، وَالنُّصْحِ لِكُلِّ مُسْلِمٍ';
    // [111-b4b-61] — the same heading quoting the matn whole, so the seam below is tested on a heading that
    // could prove it: the real one above now fails the short-matn rule on its own.
    const HEADING_QUOTES_MATN = HEADING_ONLY.replace("\" الدِّينُ النَّصِيحَةُ: لِلَّهِ وَلِرَسُولِهِ وَلِأَئِمَّةِ المُسْلِمِينَ وَعَامَّتِهِمْ \"", "«الدِّينُ النَّصِيحَةُ»");
    const MUSLIM_NARRATION = '23 - بَابُ بَيَانِ أَنَّ الدِّينَ النَّصِيحَةُ\n95 - (55) حَدَّثَنَا مُحَمَّدُ بْنُ عَبَّادٍ، عَنْ تَمِيمٍ الدَّارِيِّ، أَنَّ النَّبِيَّ صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ قَالَ: «الدِّينُ النَّصِيحَةُ» قُلْنَا: لِمَنْ؟';
    const HEADING_AND_NARRATION = HEADING_ONLY + '\n58 - حَدَّثَنَا فُلاَنٌ عَنْ تَمِيمٍ قَالَ: قَالَ رَسُولُ اللَّهِ صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ: «الدِّينُ النَّصِيحَةُ»'; // [111-b4b-61] quoted
    const runWith = async (mod, bukhariAtom) => (await mod.applyTakhrij(answerWith(MATN8), {
      env: ON,
      lookup: lookupOf({ [MATN8]: { matn: MATN8, subjectIds: ['FC-000645', 'FC-000648'], atoms: [bukhariAtom, MUSLIM_NARRATION] } }),
    })).text;
    const headingOnly = await runWith(T, HEADING_ONLY);
    ok('S8 a matn al-Bukhari holds only in a chapter heading is NOT «(متفق عليه)»',
      !headingOnly.includes('(' + L.AGREED_UPON + ')'), JSON.stringify(headingOnly));
    ok('S8 ...it is Muslim\'s, and the bracket says so', headingOnly.includes('(مسلم)'), JSON.stringify(headingOnly));
    ok('S8 CAUSAL: where al-Bukhari narrates it under the heading, «(متفق عليه)» stands',
      (await runWith(T, HEADING_AND_NARRATION)).includes('(' + L.AGREED_UPON + ')'));
    ok('S8 an atom that does not open with a heading is handed over byte-identical',
      T.narrationOf(MUSLIM_NARRATION.split('\n')[1]) === MUSLIM_NARRATION.split('\n')[1]);
    ok('S8 [111-b4b-61] a heading that quotes the matn whole still proves no book: it is read from its isnad',
      !(await runWith(T, HEADING_QUOTES_MATN)).includes('(' + L.AGREED_UPON + ')'));
    ok('S8 ...and `atomCarriesMatn` itself did not move: the heading atom still reads as a carrier when asked directly',
      T.atomCarriesMatn(HEADING_ONLY, MATN8) === true);
    const srcS8 = fsS8.readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8');
    const SEAM_S8 = 'if (!atomCarriesMatn(narrationOf(atom), matn)) continue;';
    const mutatedS8 = srcS8.split(SEAM_S8).join('if (!atomCarriesMatn(atom, matn)) continue;');
    ok('MUTANT S8 heading-proves-a-book seam applied', mutatedS8 !== srcS8);
    const dirS8 = fsS8.mkdtempSync(path.join(osS8.tmpdir(), 'ustaz-111-s8-mut-'));
    try {
      const libDir = path.join(REPO, 'lib');
      const fileS8 = path.join(dirS8, 'takhrij.mjs');
      fsS8.writeFileSync(fileS8, mutatedS8.replace(/from\s+(['"])(\.[^'"]*)\1/gu,
        (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(libDir, spec).replace(/\\/g, '/') + q), 'utf8');
      const mutS8 = await import('file:///' + fileS8.replace(/\\/g, '/'));
      ok('MUTANT KILLED: with the heading counted, the false «(متفق عليه)» comes back',
        (await runWith(mutS8, HEADING_QUOTES_MATN)).includes('(' + L.AGREED_UPON + ')'));
    } finally {
      try { fsS8.rmSync(dirS8, { recursive: true, force: true }); } catch { /* temp only */ }
    }
  }
  // ── ١١١ SECOND ORDER · A HADITH THE SILSILA MENTIONS IS NOT A HADITH IT GRADES ──────────
  // MEASURED 21 September 2026: «الصيام والقرآن يشفعان للعبد يوم القيامة» left as «(أحمد · ضعيف)»
  // because السلسلة الضعيفة 7129 CITES it — as an authentic merit, «وهو مخرج في تمام المنة» — while
  // grading another hadith. A Silsila's title rules only the matn that opens an entry.
  console.log('\n--- S8b. THE SILSILA GRADES ITS ENTRIES, NOT ITS QUOTATIONS ---');
  {
    const fsB = require('fs'); const osB = require('os');
    const MATNB = 'الصيام والقرآن يشفعان للعبد يوم القيامة';
    const AHMAD = 'حدثنا موسى بن داود حدثنا ابن لهيعة عن حيي بن عبد الله عن عبد الله بن عمرو أن رسول الله صلى الله عليه وسلم قال: ' + MATNB;
    const CITED = 'نعم أنا لا أنكر أن لبعض الأعمال الصالحة فضائل خاصة بعد الموت مثل قوله صلى الله عليه وسلم: ' + MATNB + ' وهو مخرج في تمام المنة';
    const ENTRY = '7130 - ' + MATNB + '. ضعيف. رواه فلان عن فلان';
    const runB = async (mod, daifaAtom) => (await mod.applyTakhrij(answerWith(MATNB), {
      env: ON,
      lookup: lookupOf({ [MATNB]: { matn: MATNB, subjectIds: ['FC-000630', 'FC-002061'], atoms: [AHMAD, daifaAtom] } }),
    })).text;
    const cited = await runB(T, CITED);
    ok('S8b a matn السلسلة الضعيفة only quotes is not graded «ضعيف» by its title',
      !/ضعيف/u.test(cited) && cited.includes('(أحمد · ' + L.NO_RULING + ')'), JSON.stringify(cited));
    ok('S8b CAUSAL: a matn that opens an entry of السلسلة الضعيفة is graded by it, as before',
      (await runB(T, ENTRY)).includes('(أحمد · ضعيف)'), JSON.stringify(await runB(T, ENTRY)));
    const srcB = fsB.readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8');
    const SEAM_B = 'if (ENTRY_GRADED_IDS.has(ids[i]) && !entryIsMatn(atom, matn)) continue;';
    const mutatedB = srcB.split(SEAM_B).join('/* mutant: every quotation graded */');
    ok('MUTANT S8b quotation-graded seam applied', mutatedB !== srcB);
    const dirB = fsB.mkdtempSync(path.join(osB.tmpdir(), 'ustaz-111-s8b-mut-'));
    try {
      const libDir = path.join(REPO, 'lib');
      const fileB = path.join(dirB, 'takhrij.mjs');
      fsB.writeFileSync(fileB, mutatedB.replace(/from\s+(['"])(\.[^'"]*)\1/gu,
        (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(libDir, spec).replace(/\\/g, '/') + q), 'utf8');
      const mutB = await import('file:///' + fileB.replace(/\\/g, '/'));
      // BATCH 4 [b34] — a quotation with no ruling written after it grades nothing under any
      // mutation now, so the mutant is shown a quotation the Silsila follows with a ruling word
      // outside an entry of its own: only the entry check keeps that word off the matn.
      const CITED_RULED = 'وقد سبق في الحديث الذي قبله: «' + MATNB + '» . ضعيف كما تقدم في موضعه';
      ok('MUTANT KILLED: with every quotation graded, the false «(أحمد · ضعيف)» comes back',
        (await runB(mutB, CITED_RULED)).includes('(أحمد · ضعيف)') && !(await runB(T, CITED_RULED)).includes('ضعيف'));
    } finally {
      try { fsB.rmSync(dirB, { recursive: true, force: true }); } catch { /* temp only */ }
    }
  }
  console.log('\n=== 111 THIRD ORDER · STEP 3 · A KINSHIP PRONOUN IS NEVER TAKEN FOR A COMPANION ===');
  {
    // MEASURED on the preview: «عن أبيه رضي الله عنه: «دعهما فإني أدخلتهما طاهرتين» (متفق عليه)».
    // The atoms say «عن عروة بن المغيرة عن أبيه», so the last anchored run was a pronoun.
    const T3k = await esm('lib/takhrij.js');
    const KHUFF = 'دعهما فإني أدخلتهما طاهرتين';
    const ATOM_KIN = 'حدثنا أبو نعيم قال حدثنا زكرياء عن عامر عن عروة بن المغيرة عن أبيه رضي الله عنه قال كنت مع النبي صلى الله عليه وسلم في سفر فأهويت لأنزع خفيه فقال ' + KHUFF + ' فمسح عليهما';
    const ATOM_OK = 'حدثنا سفيان عن سليمان عن طاوس عن ابن عباس رضي الله عنهما قال أمر الناس أن يكون آخر عهدهم بالبيت إلا أنه خفف عن الحائض';
    ok('111-T3 «عن أبيه رضي الله عنه» names no Companion — the opener is dropped, nothing inferred',
      T3k.companionFrom(ATOM_KIN, KHUFF).name === '', JSON.stringify(T3k.companionFrom(ATOM_KIN, KHUFF)));
    ok('111-T3 ...and «المغيرة» is not read out of «عروة بن المغيرة» either',
      !/المغيرة/u.test(T3k.companionFrom(ATOM_KIN, KHUFF).name));
    ok('111-T3 a Companion named by his name is taken, and he alone: «ابن عباس», never «طاوس ابن عباس» out of «عن طاوس عن ابن عباس»',
      T3k.companionFrom(ATOM_OK, 'أمر الناس أن يكون آخر عهدهم بالبيت').name === 'ابن عباس'
        && T3k.companionFrom(ATOM_OK, 'أمر الناس أن يكون آخر عهدهم بالبيت').prayer === 'عنهما');
    {
      // «أبي» is the genitive of «أبو» as well as «my father»: a kunya is a name and stays one.
      const ATOM_KUNYA = 'حدثنا عبد الله عن أبي صالح عن أبي هريرة رضي الله عنه قال قال رسول الله صلى الله عليه وسلم للصائم فرحتان فرحة عند فطره وفرحة عند لقاء ربه';
      ok('111-T3 ...and «عن أبي هريرة» is a kunya, not a kinship word: taken as «أبي هريرة»',
        T3k.companionFrom(ATOM_KUNYA, 'للصائم فرحتان').name === 'أبي هريرة', JSON.stringify(T3k.companionFrom(ATOM_KUNYA, 'للصائم فرحتان')));
    }
    for (const kin of ['أبيها', 'أمه', 'جده', 'أخيه', 'عمها', 'خاله', 'ابنه', 'زوجها']) {
      const atom = 'حدثنا فلان عن فلان عن ' + kin + ' رضي الله عنه قال سمعت رسول الله صلى الله عليه وسلم يقول إنما الأعمال بالنيات';
      ok('111-T3 «عن ' + kin + '» names no Companion', T3k.companionFrom(atom, 'إنما الأعمال بالنيات').name === '');
    }
    {
      const fs = require('fs'); const os = require('os');
      const src = fs.readFileSync(path.join(REPO, 'lib', 'takhrij.js'), 'utf8');
      const SEAM = "  if (words.some((word) => KINSHIP_WORDS.has(foldArabic(word)))) return { name: '', prayer: '', kinship: true };";
      const changed = src.split(SEAM).join('');
      ok('MUTANT 111-T3 kinship seam applied', changed !== src);
      const dir = path.dirname(path.join(REPO, 'lib', 'takhrij.js'));
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ustaz-111-t3-mut-'));
      try {
        const file = path.join(tmp, 'kin-blind.mjs');
        fs.writeFileSync(file, changed.replace(/from\s+(['"])(\.[^'"]*)\1/gu,
          (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(dir, spec).replace(/\\/g, '/') + q), 'utf8');
        const mod = await import('file:///' + file.replace(/\\/g, '/'));
        ok('MUTANT KILLED: without the rule the pronoun ships as a name again',
          mod.companionFrom(ATOM_KIN, KHUFF).name !== '');
      } finally {
        try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* temp only */ }
      }
    }
  }
  console.log('\n=== brain35-5e G2 (2026-11-09; DIAG6 G2) · THE COMPANION IS READ INSIDE HIS OWN NARRATION ===');
  {
    // MEASURED (DIAG6 G2-companion-wording, preview Q2): «… «فوالذي نفسي بيده …» عن أبي هريرة رضي الله عنه: «لا يؤمن أحدكم، حتى … والناس
    // أجمعين» (متفق عليه).» -- Anas's wording under Abu Hurayra. companionFrom took the LAST «anchor + name + رضي الله عنه» before the matn
    // cut; Anas's own narration carries no prayer («عن أنس، قال:»), so the reader walked back over the narration boundary and took the
    // Companion of the narration BEFORE it on the same page. The part searched now starts at the last narration boundary before the cut:
    // a hadith number («15 - »), an isnad opener after the last closing «»», or «وعن» right after it; a narration whose own Companion has
    // no prayer names NO Companion. Not a boundary: «وفي رواية», «ولفظه», a closing «»» alone (Claude's ruling: the alternate wording of
    // the SAME narration keeps its Companion). The atoms and paragraphs are the DIAG6 harness's (SYNTHETIC), the quotations copied (EXT Q2).
    const TG2 = await esm('lib/takhrij.js');
    const LG2 = await esm('lib/takhrij-ladder.js');
    const idG2 = (display) => (LG2.TAKHRIJ_LADDER.find((r) => r.display === display) || { ids: [] }).ids[0];
    const ID_B = idG2('البخاري'); const ID_M = idG2('مسلم'); const ID_N = idG2('النسائي');
    const AH_MATN = "فوالذي نفسي بيده، لا يؤمن أحدكم حتى أكون أحب إليه من والده وولده";
    const ANAS_MATN = "لا يؤمن أحدكم، حتى أكون أحب إليه من والده وولده والناس أجمعين";
    const B0 = "باب حب الرسول صلى الله عليه وسلم من الإيمان 14 - حدثنا أبو اليمان، قال: أخبرنا شعيب، قال: حدثنا أبو الزناد، عن الأعرج، عن أبي هريرة رضي الله عنه: أن رسول الله صلى الله عليه وسلم قال: «فوالذي نفسي بيده، لا يؤمن أحدكم حتى أكون أحب إليه من والده وولده» 15 - حدثنا يعقوب بن إبراهيم، قال: حدثنا ابن علية، عن عبد العزيز بن صهيب، عن أنس، قال: قال النبي صلى الله عليه وسلم: «لا يؤمن أحدكم، حتى أكون أحب إليه من والده وولده والناس أجمعين»";
    const B1 = "باب حب الرسول صلى الله عليه وسلم من الإيمان 14 - حدثنا أبو اليمان، قال: أخبرنا شعيب، قال: حدثنا أبو الزناد، عن الأعرج، عن أبي هريرة رضي الله عنه: أن رسول الله صلى الله عليه وسلم قال: «فوالذي نفسي بيده، لا يؤمن أحدكم حتى أكون أحب إليه من والده وولده» 15 - حدثنا يعقوب بن إبراهيم، قال: حدثنا ابن علية، عن عبد العزيز بن صهيب، عن أنس رضي الله عنه، قال: قال النبي صلى الله عليه وسلم: «لا يؤمن أحدكم، حتى أكون أحب إليه من والده وولده والناس أجمعين»";
    const M0 = "69 - (44) حدثنا محمد بن المثنى، وابن بشار، قالا: حدثنا محمد بن جعفر، حدثنا شعبة، قال: سمعت قتادة، يحدث عن أنس بن مالك، قال: قال رسول الله صلى الله عليه وسلم: «لا يؤمن أحدكم، حتى أكون أحب إليه من والده وولده والناس أجمعين»";
    const M0X = "69 - (44) حدثنا محمد بن المثنى، وابن بشار، قالا: حدثنا محمد بن جعفر، حدثنا شعبة، قال: سمعت قتادة، يحدث عن أنس بن مالك، قال: قال رسول الله صلى الله عليه وسلم: «لا يؤمن أحدكم حتى أكون أحب إليه من ولده ووالده والناس أجمعين»";
    const M1 = "69 - (44) حدثنا محمد بن المثنى، وابن بشار، قالا: حدثنا محمد بن جعفر، حدثنا شعبة، قال: سمعت قتادة، يحدث عن أنس بن مالك رضي الله عنه، قال: قال رسول الله صلى الله عليه وسلم: «لا يؤمن أحدكم، حتى أكون أحب إليه من والده وولده والناس أجمعين»";
    const N0 = "5014 - أخبرنا قتيبة، قال: حدثنا الليث، عن ابن عجلان، عن أبيه، عن أبي هريرة رضي الله عنه، أن رسول الله صلى الله عليه وسلم قال: «والذي نفسي بيده لا يؤمن أحدكم حتى أكون أحب إليه من والده وولده» 5015 - أخبرنا عمران بن موسى، قال: حدثنا عبد الوارث، عن عبد العزيز، عن أنس، قال: قال رسول الله صلى الله عليه وسلم: «لا يؤمن أحدكم، حتى أكون أحب إليه من والده وولده والناس أجمعين»";
    const N1 = "5014 - أخبرنا قتيبة، قال: حدثنا الليث، عن ابن عجلان، عن أبيه، عن أبي هريرة رضي الله عنه، أن رسول الله صلى الله عليه وسلم قال: «والذي نفسي بيده لا يؤمن أحدكم حتى أكون أحب إليه من والده وولده» 5015 - أخبرنا عمران بن موسى، قال: حدثنا عبد الوارث، عن عبد العزيز، عن أنس رضي الله عنه، قال: قال رسول الله صلى الله عليه وسلم: «لا يؤمن أحدكم، حتى أكون أحب إليه من والده وولده والناس أجمعين»";
    const W1G2 = "رواه الإمام البخاري في صحيحه، في كتاب الإيمان، باب حب الرسول صلى الله عليه وسلم من الإيمان، من حديث أبي هريرة رضي الله عنه بلفظ: «فوالذي نفسي بيده، لا يؤمن أحدكم حتى أكون أحب إليه من والده وولده» وفي رواية: «لا يؤمن أحدكم، حتى أكون أحب إليه من والده وولده والناس أجمعين».";
    const W3G2 = "رواه الإمام البخاري في صحيحه، في كتاب الإيمان، باب حب الرسول صلى الله عليه وسلم من الإيمان، من حديث أبي هريرة رضي الله عنه بلفظ: «فوالذي نفسي بيده، لا يؤمن أحدكم حتى أكون أحب إليه من والده وولده» عن أبي هريرة رضي الله عنه: «لا يؤمن أحدكم، حتى أكون أحب إليه من والده وولده والناس أجمعين».";
    const S1 = [[ID_B, B0], [ID_M, M0X]];
    const S3 = [[ID_B, B0], [ID_M, M0], [ID_N, N0]];
    const S4 = [[ID_B, B1], [ID_M, M1], [ID_N, N1]];
    const S5 = [[ID_B, B0.slice(B0.indexOf('15 - '))], [ID_M, M0], [ID_N, N0.slice(N0.indexOf('5015 - '))]];
    const lookupG2 = (atoms) => async (matns) => matns.map((matn) => ({ matn, subjectIds: atoms.map((a) => a[0]), atoms: atoms.map((a) => a[1]) }));
    ok('G2-1 S3\'s al-Bukhari page (Abu Hurayra\'s narration with the prayer, then Anas\'s without): companionFrom(Anas\'s wording) = \'\'',
      TG2.companionFrom(B0, ANAS_MATN).name === '', JSON.stringify(TG2.companionFrom(B0, ANAS_MATN)));
    ok('G2-2 the same page: companionFrom(Abu Hurayra\'s wording) = «أبي هريرة» (pinned)', TG2.companionFrom(B0, AH_MATN).name === 'أبي هريرة', JSON.stringify(TG2.companionFrom(B0, AH_MATN)));
    ok('G2-3 S4 (Anas WITH the prayer on every page): companionFrom(Anas\'s wording) = «أنس» on the al-Bukhari and al-Nasa\'i pages, «أنس بن مالك» on Muslim\'s (pinned)',
      TG2.companionFrom(B1, ANAS_MATN).name === 'أنس' && TG2.companionFrom(N1, ANAS_MATN).name === 'أنس' && TG2.companionFrom(M1, ANAS_MATN).name === 'أنس بن مالك',
      JSON.stringify(S4.map((a) => TG2.companionFrom(a[1], ANAS_MATN).name)));
    ok('G2-4 S5 (each page cut to the Anas narration, no prayer): \'\' on every atom (pinned)', S5.every((a) => TG2.companionFrom(a[1], ANAS_MATN).name === ''));
    // SYNTHETIC: one narration, its alternate wording behind «وفي رواية:» (not a boundary)
    const RIWAYA = 'حدثنا فلان عن فلان عن أبي هريرة رضي الله عنه قال: قال رسول الله صلى الله عليه وسلم: «الطهور شطر الإيمان والحمد لله تملأ الميزان» وفي رواية: «إسباغ الوضوء شطر الإيمان والحمد لله تملأ الميزان»';
    ok('G2-5 SYNTHETIC «عن أبي هريرة رضي الله عنه قال: … «…» وفي رواية: «…»»: the second wording keeps «أبي هريرة» (pinned: «وفي رواية» is no boundary)',
      TG2.companionFrom(RIWAYA, 'إسباغ الوضوء شطر الإيمان والحمد لله تملأ الميزان').name === 'أبي هريرة');
    // SYNTHETIC: a second narration opened by «وعن» right after the first matn's closing «»»
    const WAAN = 'حدثنا فلان عن فلان عن أبي هريرة رضي الله عنه قال: قال رسول الله صلى الله عليه وسلم: «الطهور شطر الإيمان والحمد لله تملأ الميزان». وعن أنس قال: قال رسول الله صلى الله عليه وسلم: «إسباغ الوضوء شطر الإيمان والحمد لله تملأ الميزان»';
    ok('G2-6 SYNTHETIC «… «…». وعن أنس قال: قال رسول الله صلى الله عليه وسلم: «…»»: the second wording names no Companion',
      TG2.companionFrom(WAAN, 'إسباغ الوضوء شطر الإيمان والحمد لله تملأ الميزان').name === '', JSON.stringify(TG2.companionFrom(WAAN, 'إسباغ الوضوء شطر الإيمان والحمد لله تملأ الميزان')));
    const ON_G2 = { TAKHRIJ_V1: 'on' };
    const w1s3 = await TG2.applyTakhrij(W1G2, { env: ON_G2, lookup: lookupG2(S3) });
    ok('G2-7 applyTakhrij on W1 («… وفي رواية: «…»») with S3: no «عن أبي هريرة رضي الله عنه:» before Anas\'s wording',
      !String(w1s3.text || '').includes('عن أبي هريرة رضي الله عنه: «لا يؤمن أحدكم، حتى'), String(w1s3.text || '').slice(-160).replace(/[^\x20-\x7e]/gu, '~'));
    const w3s1 = await TG2.applyTakhrij(W3G2, { env: ON_G2, lookup: lookupG2(S1) });
    const anasEntry = (w3s1.entries || []).find((e) => String(e.matn || '').includes('والناس أجمعين'));
    ok('G2-8 the engine on W3 with S1: the entry of Anas\'s wording exists and its companions carry no «أبي هريرة»',
      !!anasEntry && !(anasEntry.companions || []).includes('أبي هريرة') && anasEntry.companion !== 'أبي هريرة', JSON.stringify(anasEntry ? { companion: anasEntry.companion, companions: anasEntry.companions } : null));
    {
      const fs = require('fs'); const os = require('os');
      const src = fs.readFileSync(path.join(REPO, 'lib', 'takhrij.js'), 'utf8');
      const SEAM = '    const found = nameBeforeCut(bare.slice(narrationStartBefore(bare, cut), cut));';
      const changed = src.split(SEAM).join('    const found = nameBeforeCut(bare.slice(0, cut)); // mutant: the narration boundary removed');
      ok('MUTANT G2 boundary seam applied', changed !== src);
      const dir = path.dirname(path.join(REPO, 'lib', 'takhrij.js'));
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ustaz-g2-mut-'));
      try {
        const file = path.join(tmp, 'boundary-blind.mjs');
        fs.writeFileSync(file, changed.replace(/from\s+(['"])(\.[^'"]*)\1/gu,
          (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(dir, spec).replace(/\\/g, '/') + q), 'utf8');
        const mod = await import('file:///' + file.replace(/\\/g, '/'));
        ok('MUTANT G2 KILLED: without the boundary S3\'s al-Bukhari page names Abu Hurayra for Anas\'s wording again',
          mod.companionFrom(B0, ANAS_MATN).name === 'أبي هريرة');
      } finally {
        try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* temp only */ }
      }
    }
  }
  console.log('\n=== 111 THIRD ORDER · STEP 4 · NO GLUED OPENER, NO LINE THAT OPENS ON A COMMA ===');
  {
    const T4 = await esm('lib/takhrij.js');
    const two = { [MATN]: { matn: MATN, subjectIds: ['FC-000645', 'FC-000658'], atoms: [atomFor(MATN, 'عمر بن الخطاب'), atomFor(MATN, 'عمر بن الخطاب')] } };
    {
      // (أ) MEASURED on the preview: «…آخر عهده بالبيت»عن ابن عباس رضي الله عنهما: «…»».
      const glued = 'الحكم واجب، لقوله صلى الله عليه وسلم: «' + OTHER + '»«' + MATN + '».';
      const out = (await T4.applyTakhrij(glued, { env: ON, lookup: lookupOf(two) })).text;
      ok('111-T4a an opener after a closing guillemet is written with a space before it',
        out.includes('» عن عمر بن الخطاب') && !/»عن/u.test(out), JSON.stringify(out));
      const spaced = 'الحمد لله. قال النبي صلى الله عليه وسلم: «' + MATN + '» وهذا أصل.';
      const out2 = (await T4.applyTakhrij(spaced, { env: ON, lookup: lookupOf(two) })).text;
      ok('111-T4a ...and where whitespace already stands, no second space is added',
        !/  عن عمر/u.test(out2) && out2.includes('عن عمر بن الخطاب'), JSON.stringify(out2));
    }
    {
      // (ب) MEASURED on the preview: the dissolved card's matn on its own line, then «، والعبد…».
      const carded = 'شروط وجوب الحج خمسة.\n<hadith narrator="رواه أبو داود" ruling="صحيح">' + MATN + '</hadith>\n، والعبد لا يلزمه الحج حتى يعتق.';
      const out = (await T4.applyTakhrij(carded, { env: ON, lookup: lookupOf({}) })).text;
      ok('111-T4b a dissolved card leaves no line that opens on a comma',
        !/(^|\n)\s*[،,]/u.test(out) && out.includes('، والعبد لا يلزمه الحج حتى يعتق.'), JSON.stringify(out));
      ok('111-T4b ...and an answer the pass did not touch stays byte-identical, comma line and all',
        (await T4.applyTakhrij('نص.\n، ثم نص.', { env: ON, lookup: lookupOf({}) })).text === 'نص.\n، ثم نص.');
      const fs = require('fs'); const os = require('os');
      const src = fs.readFileSync(path.join(REPO, 'lib', 'takhrij.js'), 'utf8').replace(/\r\n/g, '\n');
      const SEAM = "      .replace(/\\n[ \\t]*[،,][ \\t]*/gu, '، ')";
      const changed = src.split(SEAM).join('');
      ok('MUTANT 111-T4b comma-line seam applied', changed !== src);
      const dir = path.dirname(path.join(REPO, 'lib', 'takhrij.js'));
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ustaz-111-t4-mut-'));
      try {
        const file = path.join(tmp, 'comma-line.mjs');
        fs.writeFileSync(file, changed.replace(/from\s+(['"])(\.[^'"]*)\1/gu,
          (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(dir, spec).replace(/\\/g, '/') + q), 'utf8');
        const mod = await import('file:///' + file.replace(/\\/g, '/'));
        ok('MUTANT KILLED: without the tidy the line opens on a comma again',
          /(^|\n)\s*[،,]/u.test((await mod.applyTakhrij(carded, { env: ON, lookup: lookupOf({}) })).text));
      } finally {
        try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* temp only */ }
      }
    }
  }
  // ── BATCH 4 [b34] · THE GRADE IS THE RULING WORD WRITTEN IN THE ATOM ─────────────────────
  // The owner's rule 34: the grade is the ruling word written in the atom; «باطل»، «موضوع»، «لا أصل
  // له» ⟸ «(لا يثبت مرفوعا)»; a split verdict carries no grade. The atoms below are excerpts, letter
  // for letter, of what ezik-shamela-20260820 (the twin on :8799) returned on 22 September 2026 for
  // the order's three witnesses; at 92d3c7d they left as «(البزار · ضعيف)», «(الترمذي · ضعيف)» and
  // «(ابن ماجه · ضعيف)» — the «ضعيف» of a book's title, not of anything the book wrote.
  console.log('\n--- B34. THE GRADE IS WHAT THE ENTRY WRITES ---');
  {
    const T34 = await esm('lib/takhrij.js');
    const L34 = await esm('lib/takhrij-ladder.js');
    const A = {
      chinaSilsila: '416 - " اطلبوا العلم ولو بالصين ". باطل. رواه ابن عدي (207 / 2) وأبو نعيم في " أخبار أصبهان " (2 / 106)',
      chinaBazzar: '95 - وحديث أبي العاتكة: «اطلبوا العلم ولو بالصين» لا يعرف أبو العاتكة ولا يدرى من أين هو، فليس لهذا الحديث',
      chinaDj: '906 - (اطلبوا العلم ولو بالصين فإن) طلب العلم فريضة على كل مسلم (عد عق هب ابن عبد البر في العلم) عن أنس.',
      talabSj: '3913 - «طلب العلم فريضة على كل مسلم» . (صحيح) [عد هب] عن أنس [طص خط] عن الحسين بن علي',
      talabBazzar: 'حديث روي عن حماد بن سلمة، عن ثابت، عن أنس، عن النبي صلى الله عليه وسلم: «طلب العلم فريضة» هذا كذب ليس له أصل عن ثابت عن أنس فأما ما يذكر عن النبي صلى الله عليه وسلم أنه قال: «طلب العلم فريضة على كل مسلم» . فقد روي عن أنس من غير وجه، وكل ما يروى فيها عن أنس، فغير صحيح',
      talabIbnMajah: 'حدثنا كثير بن شنظير، عن محمد بن سيرين، عن أنس بن مالك قال: قال رسول الله صلى الله عليه وسلم: «طلب العلم فريضة على كل مسلم، وواضع العلم عند غير أهله كمقلد الخنازير الجوهر واللؤلؤ والذهب»',
      talabDj: '3625 - طلب العلم فريضة على كل مسلم والله يحب إغاثة اللهفان (هب ابن عبد البر) عن أنس.',
      laysaTirmidhi: 'فقال النبي صلى الله عليه وسلم: ليس منا من لم يرحم صغيرنا ويوقر كبيرنا. وفي الباب عن عبد الله بن عمرو، وأبي هريرة، وابن عباس، وأبي أمامة. هذا حديث غريب',
      laysaDj: '4938 - ليس منا من لم يرحم صغيرنا ويوقر كبيرنا ويأمر بالمعروف وينه عن المنكر (حم ت) عن ابن عباس.',
      ahdSj: '4143 - «العهد الذي بيننا وبينهم الصلاة فمن تركها فقد كفر» . (صحيح) حم ت ن حب ك عن بريدة.',
    };
    const CHINA = 'اطلبوا العلم ولو بالصين';
    const TALAB = 'طلب العلم فريضة على كل مسلم';
    const LAYSA = 'ليس منا من لم يرحم صغيرنا';
    const AHD = 'العهد الذي بيننا وبينهم الصلاة فمن تركها فقد كفر';
    const run34 = async (mod, matn, ids, atoms) => mod.applyTakhrij(answerWith(matn),
      { env: ON, lookup: lookupOf({ [matn]: { matn, subjectIds: ids, atoms } }) });
    const china = await run34(T34, CHINA, ['FC-000668', 'FC-000791', 'FC-002061'], [A.chinaBazzar, A.chinaDj, A.chinaSilsila]);
    ok('B34 «اطلبوا العلم ولو بالصين»: السلسلة الضعيفة writes «باطل» ⟸ «(لا يثبت مرفوعا)», not «ضعيف»',
      china.text.includes('(' + L34.NOT_RAISED + ')') && !/ضعيف\)/u.test(china.text), JSON.stringify(china.text));
    ok('B34 ...and the record names who wrote it, and what he wrote',
      china.entries[0].ruledBy === 'السلسلة الضعيفة', JSON.stringify(china.entries));
    const laysa = await run34(T34, LAYSA, ['FC-000658', 'FC-000791'], [A.laysaTirmidhi, A.laysaDj]);
    ok('B34 «ليس منا من لم يرحم صغيرنا»: an entry that writes no ruling grades nothing ⟸ no grade',
      laysa.text.includes('(الترمذي · ' + L34.NO_RULING + ')'), JSON.stringify(laysa.text));
    const talab = await run34(T34, TALAB, ['FC-000652', 'FC-000788', 'FC-000668', 'FC-000791'],
      [A.talabIbnMajah, A.talabSj, A.talabBazzar, A.talabDj]);
    ok('B34 «طلب العلم فريضة»: صحيح الجامع writes «(صحيح)», البزار writes «كذب … غير صحيح» ⟸ split, no grade',
      talab.text.includes('(ابن ماجه · ' + L34.NO_RULING + ')'), JSON.stringify(talab.text));
    const ahd = await run34(T34, AHD, ['FC-000703', 'FC-000788'], [atomFor(AHD, 'بريدة'), A.ahdSj]);
    ok('B34 control: an entry that writes «(صحيح)» with nobody writing otherwise still grades',
      ahd.text.includes('(ابن حبان · صحيح)'), JSON.stringify(ahd.text));
    ok('B34 sibling: «ومعناه صحيح» and a grade word heading a definite noun are no ruling',
      [...T34.judgementsNear('36 - حب الوطن من الإيمان. قال الصغاني: موضوع. وقال في المقاصد: لم أقف عليه، ومعناه صحيح.', 'حب الوطن من الإيمان')].join() === 'weak'
        && T34.judgementsNear('حب الوطن من الإيمان حسن العهد من الإيمان', 'حب الوطن من الإيمان').size === 0);
    ok('B34 sibling: the ruling is read where the entry writes it, and «وهو حسن» three words on is not',
      T34.rulingWrittenFor(A.talabSj, TALAB) === 'صحيح'
        && T34.rulingWrittenFor('بلفظ: "' + TALAB + '". وهو حسن. وقال المزي', TALAB) === ''
        && T34.rulingWrittenFor(A.chinaSilsila, CHINA) === 'باطل' && T34.rulingWrittenFor(A.talabDj, TALAB) === '');
    ok('B34 the composer handed no written ruling states no grade, whatever the title says',
      L34.composeParenthetical(['FC-000658', 'FC-000791']).text === 'الترمذي · ' + L34.NO_RULING);
    const read34 = (rel) => require('fs').readFileSync(path.join(REPO, rel), 'utf8');
    const src34 = read34('lib/takhrij-ladder.js').replace(/\r\n/g, '\n');
    const tmp34 = require('fs').mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-b34-mut-'));
    try {
      const load34 = async (tag, from, to) => {
        const changed = src34.split(from).join(to);
        ok('MUTANT B34 ' + tag + ' seam applied', changed !== src34);
        const ladderFile = path.join(tmp34, tag + '-ladder.mjs');
        require('fs').writeFileSync(ladderFile, changed, 'utf8');
        const tsrc = read34('lib/takhrij.js').replace(/from\s+(['"])\.\/takhrij-ladder\.js\1/gu,
          (_a, q) => 'from ' + q + 'file:///' + ladderFile.replace(/\\/g, '/') + q)
          .replace(/from\s+(['"])(\.[^'"]*)\1/gu, (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/\\/g, '/') + q);
        const tfile = path.join(tmp34, tag + '-takhrij.mjs');
        require('fs').writeFileSync(tfile, tsrc, 'utf8');
        return import('file:///' + tfile.replace(/\\/g, '/'));
      };
      const title = await load34('title-grades-again',
        "      const words = rulings && Array.isArray(rulings[id]) ? rulings[id] : [];",
        "      const words = row.grade ? [row.grade] : []; // mutant");
      const back = await run34(title, CHINA, ['FC-000668', 'FC-000791', 'FC-002061'], [A.chinaBazzar, A.chinaDj, A.chinaSilsila]);
      ok('MUTANT KILLED: with the title grading again, «(البزار · ضعيف)» comes back',
        back.text.includes('(البزار · ضعيف)'), JSON.stringify(back.text));
      const deaf = await load34('split-unheard',
        "  const voices = rulings && Array.isArray(rulings['#voices']) ? rulings['#voices'] : [];",
        "  const voices = []; // mutant");
      const one = await run34(deaf, TALAB, ['FC-000652', 'FC-000788', 'FC-000668', 'FC-000791'],
        [A.talabIbnMajah, A.talabSj, A.talabBazzar, A.talabDj]);
      ok('MUTANT KILLED: with the other books unheard, «طلب العلم فريضة» is graded «صحيح» over البزار\'s «كذب»',
        one.text.includes('(ابن ماجه · صحيح)'), JSON.stringify(one.text));
    } finally {
      try { require('fs').rmSync(tmp34, { recursive: true, force: true }); } catch { /* temp only */ }
    }
  }
  // ── BATCH 4 [b17] · «حديث «…»» IS A MATN'S OWN FRAME ───────────────────────────────────
  // MEASURED at 2aaf987 and 92d3c7d (EZIK-CX-M111 row 17): the three matns written «حديث «…».» gave
  // zero targets and left with no parentheses; after «قال رسول الله ﷺ:» they gave one each.
  console.log('\n--- B17. «حديث «…»» IS THE FORM OF A MATN ---');
  {
    const T17 = await esm('lib/takhrij.js');
    for (const m of ['اطلبوا العلم ولو بالصين', 'إنما الأعمال بالنيات', 'من حسن إسلام المرء تركه ما لا يعنيه']) {
      ok('B17 «حديث «' + m + '».» is one target', T17.findTargets('حديث «' + m + '».').targets.length === 1);
    }
    const mid = 'واستدلوا بحديث «إنما الأعمال بالنيات» على اشتراط النية.';
    const t = T17.findTargets(mid).targets[0];
    ok('B17 «واستدلوا بحديث «…» على…» is a target whose lead-in is the quotation itself: the sentence is not broken',
      !!t && t.leadStart === mid.indexOf('«'), JSON.stringify(t));
    const run = await T17.applyTakhrij(mid, { env: ON, lookup: lookupOf({ 'إنما الأعمال بالنيات': { matn: 'إنما الأعمال بالنيات',
      subjectIds: ['FC-000645', 'FC-000658'], atoms: [atomFor('إنما الأعمال بالنيات', 'عمر بن الخطاب'), atomFor('إنما الأعمال بالنيات', 'عمر بن الخطاب')] } }) });
    ok('B17 ...and with the library behind it the sentence keeps its words and gains the parentheses',
      run.text.startsWith('واستدلوا بحديث') && run.text.includes('(البخاري)') && run.text.includes('على اشتراط النية'), JSON.stringify(run.text));
    ok('B17 control · «حديث» earlier in a sentence is a word about a hadith: the last speaker named is still a man',
      T17.findTargets('قال ابن باز: هذا حديث صحيح، وقال: «إنما الأعمال بالنيات».').targets.length === 0);
    ok('B17 control · a one-word quotation after «حديث» is still no matn', T17.findTargets('حديث «الإحسان».').targets.length === 0);
    const src17 = require('fs').readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8').replace(/\r\n/g, '\n');
    const seam = '      const hadithFrame = HADITH_WORD_FRAME_END_RE.exec(segment);';
    const mutated = src17.split(seam).join('      const hadithFrame = null; // mutant');
    ok('MUTANT B17 hadith-frame seam applied', mutated !== src17);
    const tmp = require('fs').mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-b17-mut-'));
    try {
      const file = path.join(tmp, 'takhrij.mjs');
      require('fs').writeFileSync(file, mutated.replace(/from\s+(['"])(\.[^'"]*)\1/gu,
        (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/\\/g, '/') + q), 'utf8');
      const mod = await import('file:///' + file.replace(/\\/g, '/'));
      ok('MUTANT KILLED: without [b17] «حديث «…»» is no target again', mod.findTargets('حديث «إنما الأعمال بالنيات».').targets.length === 0);
    } finally {
      try { require('fs').rmSync(tmp, { recursive: true, force: true }); } catch { /* temp only */ }
    }
  }
  // ── BATCH 4 [b21] · A COMPANION'S WORDS INSIDE A QUOTED HADITH ─────────────────────────
  // MEASURED at 92d3c7d on the twin: «إنما الأعمال بالنيات … فهجرته إلى الله ورسوله، قال عمر رضي الله
  // عنه: فسمعته يقول ذلك» left as «(أبو داود · لم يوقف على حكم)» — the atom carried the Prophet's
  // words (the anchor), and the Companion's sentence the answer added rode on it into the book.
  console.log('\n--- B21. THE MIXTURE OF THE MARFŪʿ AND A COMPANION IS CREDITED TO NO BOOK ---');
  {
    const T21 = await esm('lib/takhrij.js');
    const MARFU = 'إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى، فمن كانت هجرته إلى الله ورسوله فهجرته إلى الله ورسوله';
    const ATOM = 'حدثنا الحميدي حدثنا سفيان عن عمر بن الخطاب رضي الله عنه قال سمعت رسول الله صلى الله عليه وسلم يقول ' + MARFU + ' ومن كانت هجرته لدنيا يصيبها.';
    const MIXED = MARFU + '، قال عمر رضي الله عنه: فسمعته يقول ذلك';
    ok('B21 W · the atom carries the marfūʿ, not the Companion\'s sentence the quotation adds: it does not carry the quotation',
      T21.atomCarriesMatn(ATOM, MIXED) === false && T21.atomCarriesMatn(ATOM, MARFU) === true);
    const run = async (mod, matn) => mod.applyTakhrij('قال رسول الله صلى الله عليه وسلم: «' + matn + '».',
      { env: ON, lookup: lookupOf({ [matn]: { matn, subjectIds: ['FC-000645', 'FC-000656'], atoms: [ATOM, ATOM] } }) });
    const mixed = await run(T21, MIXED);
    ok('B21 W · ...so the mixture leaves with no parentheses at all', !/\(/u.test(mixed.text), JSON.stringify(mixed.text));
    const pure = await run(T21, MARFU);
    ok('B21 control · the marfūʿ alone still takes its parentheses', pure.text.includes('(البخاري)'), JSON.stringify(pure.text));
    ok('B21 control · a wording that differs after the anchor, with no second speaker, is still carried',
      T21.atomCarriesMatn('أمر الناس أن يكون آخر عهدهم بالبيت إلا أنه خفف عن المرأة الحائض', 'أمر الناس أن يكون آخر عهدهم بالبيت، إلا أنه خفف عن الحائض'));
    const src21 = require('fs').readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8').replace(/\r\n/g, '\n');
    const seam = "  return !COMPANION_VOICE_RE.test(' ' + words.slice(cut).join(' ') + ' ');";
    const mutated = src21.split(seam).join('  return true; // mutant');
    ok('MUTANT B21 companion-voice seam applied', mutated !== src21);
    const tmp = require('fs').mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-b21-mut-'));
    try {
      const file = path.join(tmp, 'takhrij.mjs');
      require('fs').writeFileSync(file, mutated.replace(/from\s+(['"])(\.[^'"]*)\1/gu,
        (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/\\/g, '/') + q), 'utf8');
      const mod = await import('file:///' + file.replace(/\\/g, '/'));
      ok('MUTANT KILLED: without [b21] the mixture is credited to a book again', (await run(mod, MIXED)).text.includes('(البخاري)'));
    } finally {
      try { require('fs').rmSync(tmp, { recursive: true, force: true }); } catch { /* temp only */ }
    }
  }
  // ── BATCH 4 [b22] · A FAILED CALL IS ASKED ONCE MORE ─────────────────────────────────────
  // MEASURED on the preview (T7, «إنما الأعمال بالنيات» → «(أبو داود · لم يوقف على حكم)»; «الطهور شطر
  // الإيمان» → no parentheses at 92d3c7d) while the twin writes «(متفق عليه)» and «(مسلم)»: a failed
  // call was printed and then read as «the book has nothing».
  console.log('\n--- B22. A FAILED CALL IS ASKED AGAIN, ONCE ---');
  {
    const T22 = await esm('lib/takhrij.js');
    const NIYYAT = 'إنما الأعمال بالنيات';
    const BUKHARI = atomFor(NIYYAT, 'عمر بن الخطاب');
    const MUSLIM = atomFor('إنما الأعمال بالنية', 'عمر بن الخطاب');
    // Call one: البخاري only. The مسلم-narrowed call fails the first time it is asked.
    const flaky = (failTimes) => {
      let muslimCalls = 0;
      return async (matns, options) => {
        const ids = (options && options.bookIds) || [];
        const muslim = ids.length === 1 && ids[0] === 'FC-000648';
        if (muslim) muslimCalls += 1; // one call, however many matns (the variant rides in it)
        return matns.map((matn) => {
          if (muslim) {
            if (muslimCalls <= failTimes) return { matn, subjectIds: [], atoms: [], failure: { status: '502', error: 'bad gateway' } };
            return { matn, subjectIds: ['FC-000648'], atoms: [MUSLIM] };
          }
          return { matn, subjectIds: ['FC-000645', 'FC-000658'], atoms: [BUKHARI, BUKHARI] };
        });
      };
    };
    const once = await T22.applyTakhrij(answerWith(NIYYAT), { env: ON, lookup: flaky(1) });
    ok('B22 W · the مسلم call failed once and was asked again: «(متفق عليه)», not «(البخاري)»',
      once.text.includes('(' + L.AGREED_UPON + ')'), JSON.stringify(once.text));
    ok('B22 ...and the failure is still recorded for the log, with its attempt',
      once.callFailures.some((f) => f.call === 2 && f.status === '502' && f.attempt === 1), JSON.stringify(once.callFailures));
    const twice = await T22.applyTakhrij(answerWith(NIYYAT), { env: ON, lookup: flaky(2) });
    ok('B22 control · a call that fails twice leaves the parentheses the library DID confirm, and both failures are printed',
      twice.text.includes('(البخاري)') && twice.callFailures.filter((f) => f.call === 2 && f.status === '502').length >= 2,
      JSON.stringify([twice.text, twice.callFailures]));
    const threw = async (matns) => { throw new Error('socket hang up'); };
    const dead = await T22.applyTakhrij(answerWith(NIYYAT), { env: ON, lookup: threw });
    ok('B22 control · a library that is down is asked twice and the matn stays as written — silence, no invented bracket',
      dead.text === answerWith(NIYYAT) && dead.callFailures.filter((f) => f.status === 'threw').length >= 2, JSON.stringify(dead.callFailures));
    const src22 = require('fs').readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8').replace(/\r\n/g, '\n');
    const seam = '    const again = await callOnce(failed, options, n, 2);';
    const mutated = src22.split(seam).join('    const again = null; // mutant');
    ok('MUTANT B22 retry seam applied', mutated !== src22);
    const tmp = require('fs').mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-b22-mut-'));
    try {
      const file = path.join(tmp, 'takhrij.mjs');
      require('fs').writeFileSync(file, mutated.replace(/from\s+(['"])(\.[^'"]*)\1/gu,
        (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/\\/g, '/') + q), 'utf8');
      const mod = await import('file:///' + file.replace(/\\/g, '/'));
      ok('MUTANT KILLED: without [b22] one failed call reduces «(متفق عليه)» to «(البخاري)» again',
        (await mod.applyTakhrij(answerWith(NIYYAT), { env: ON, lookup: flaky(1) })).text.includes('(البخاري)'));
    } finally {
      try { require('fs').rmSync(tmp, { recursive: true, force: true }); } catch { /* temp only */ }
    }
  }
  // ── BATCH 4 [b23] · «رُوي» DOES NOT STAND BEFORE A SOUND HADITH ──────────────────────────
  // The form of weakening («رُوي»، «فيما رُوي»، «يُروى») before a hadith the library proves to be in the
  // two Ṣaḥīḥs, or graded sound, tells the reader the opposite; it becomes «ثبت». Before a weak one,
  // or where nothing was proved, it is not touched.
  console.log('\n--- B23. THE FORM OF WEAKENING BEFORE A SOUND HADITH ---');
  {
    const T23 = await esm('lib/takhrij.js');
    const NIY = 'إنما الأعمال بالنيات';
    const agreed = lookupOf({ [NIY]: { matn: NIY, subjectIds: ['FC-000645', 'FC-000648'], atoms: ['حدثنا الحميدي حدثنا سفيان قال رسول الله صلى الله عليه وسلم: «' + NIY + '»', 'حدثنا عبد الله بن مسلمة قال رسول الله صلى الله عليه وسلم: «' + NIY + '»'] } }); // [111-b4b-61] quoted
    const run = (mod, lead, lookup) => mod.applyTakhrij(lead + ' «' + NIY + '».', { env: ON, lookup });
    for (const [lead, want] of [
      ['ورُوي عن النبي صلى الله عليه وسلم أنه قال:', 'وثبت عن النبي صلى الله عليه وسلم أنه قال:'],
      ['وفيما رُوي عن رسول الله صلى الله عليه وسلم:', 'وفيما ثبت عن رسول الله صلى الله عليه وسلم:'],
      ['ويُروى عن النبي صلى الله عليه وسلم:', 'وثبت عن النبي صلى الله عليه وسلم:'],
    ]) {
      const out = (await run(T23, lead, agreed)).text;
      ok('B23 «' + lead.split(' ')[0] + '» before «(متفق عليه)» becomes «ثبت»', out.startsWith(want) && out.includes('(متفق عليه)'), JSON.stringify(out));
    }
    const weak = lookupOf({ [NIY]: { matn: NIY, subjectIds: ['FC-002061'], atoms: ['36 - " ' + NIY + ' ". ضعيف. رواه ابن عدي.'] } });
    const w = (await run(T23, 'ويُروى عن النبي صلى الله عليه وسلم:', weak)).text;
    ok('B23 control · before a weak one it is not touched', w.startsWith('ويُروى عن النبي'), JSON.stringify(w));
    const none = (await run(T23, 'ورُوي عن النبي صلى الله عليه وسلم:', lookupOf({}))).text;
    ok('B23 control · where the library proved nothing it is not touched', none.startsWith('ورُوي عن النبي'), JSON.stringify(none));
    const active = (await run(T23, 'وروى أبو هريرة أن النبي صلى الله عليه وسلم قال:', agreed)).text;
    ok('B23 control · «روى» with its alif maqṣūra is the active verb naming a narrator, and stays', active.startsWith('وروى أبو هريرة'), JSON.stringify(active));
    const src23 = require('fs').readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8').replace(/\r\n/g, '\n');
    const seam = '    if (tamrid.changed) out = tamrid.text;';
    const mutated = src23.split(seam).join('    // mutant: the form of weakening kept');
    ok('MUTANT B23 tamrid seam applied', mutated !== src23);
    const tmp = require('fs').mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-b23-mut-'));
    try {
      const file = path.join(tmp, 'takhrij.mjs');
      require('fs').writeFileSync(file, mutated.replace(/from\s+(['"])(\.[^'"]*)\1/gu,
        (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/\\/g, '/') + q), 'utf8');
      const mod = await import('file:///' + file.replace(/\\/g, '/'));
      ok('MUTANT KILLED: without [b23] «رُوي» stands before «(متفق عليه)» again',
        (await run(mod, 'ورُوي عن النبي صلى الله عليه وسلم أنه قال:', agreed)).text.startsWith('ورُوي'));
    } finally {
      try { require('fs').rmSync(tmp, { recursive: true, force: true }); } catch { /* temp only */ }
    }
  }
  // ── BATCH 4 [b25] · THE MATN AT THE HEAD OF THE ANSWER ─────────────────────────────────────
  // MEASURED at 92d3c7d: an answer opening on «الطهور شطر الإيمان». alone on its line gave zero
  // targets and no parentheses, while behind «قال رسول الله صلى الله عليه وسلم:» it gave «(مسلم)». The contract: framed with what the atom proves —
  // the parentheses the library proved, a Companion only where two books agree — and no speaker and
  // no narrator invented. A failed search writes nothing; an āyah or a dhikr is not a hadith target.
  console.log('\n--- B25. THE MATN AT THE HEAD OF THE ANSWER ---');
  {
    const T25 = await esm('lib/takhrij.js');
    const TUHUR = 'الطهور شطر الإيمان';
    const REST = '\n\nوالطهارة مفتاح الصلاة، ولا تصح الصلاة بغير طهارة.';
    const muslim = lookupOf({ [TUHUR]: { matn: TUHUR, subjectIds: ['FC-000648'], atoms: [atomFor(TUHUR, 'أبي مالك الأشعري')] } });
    const head = '«' + TUHUR + '».' + REST;
    const w = (await T25.applyTakhrij(head, { env: ON, lookup: muslim })).text;
    ok('B25 W · the matn opening the answer takes the parentheses the library proved', w === '«' + TUHUR + '» (مسلم).' + REST, JSON.stringify(w));
    ok('B25 ...and no speaker is invented in front of it', !/قال|رسول|النبي/u.test(w.split('\n')[0]), JSON.stringify(w));
    const two = lookupOf({ [TUHUR]: { matn: TUHUR, subjectIds: ['FC-000648', 'FC-000630'],
      atoms: [atomFor(TUHUR, 'أبي مالك الأشعري'), atomFor(TUHUR, 'أبي مالك الأشعري')] } });
    const named = (await T25.applyTakhrij(head, { env: ON, lookup: two })).text;
    ok('B25 sibling · where two books agree on the Companion he opens it, on the locked shape',
      /^عن أبي مالك الأشعري رضي الله عنه: «الطهور شطر الإيمان» \(مسلم\)\./u.test(named), JSON.stringify(named));
    const silent = (await T25.applyTakhrij(head, { env: ON, lookup: lookupOf({}) })).text;
    ok('B25 control · the library proved nothing: not one character is written', silent === head, JSON.stringify(silent));
    const VERSE = 'إن الصلاة كانت على المؤمنين كتابا موقوتا';
    const verseHead = '«' + VERSE + '».\n\nالصلاة فرض على كل مسلم بالغ عاقل.';
    const verseLookup = lookupOf({ [VERSE]: { matn: VERSE, subjectIds: ['FC-000648'], atoms: [atomFor(VERSE, 'ابن مسعود')] } });
    const verse = (await T25.applyTakhrij(verseHead, { env: ON, lookup: verseLookup })).text;
    ok('B25 control · an āyah at the head is not a hadith target, even where an atom quotes it', verse === verseHead, JSON.stringify(verse));
    const mid = 'والطهارة مفتاح الصلاة.\n«' + TUHUR + '».';
    ok('B25 control · an unframed quotation that does not open the answer is left as it was',
      (await T25.applyTakhrij(mid, { env: ON, lookup: muslim })).text === mid);
    const running = '«' + TUHUR + '» عبارة يكثر السؤال عنها.';
    ok('B25 control · a head quotation inside a running sentence is not a matn standing alone',
      (await T25.applyTakhrij(running, { env: ON, lookup: muslim })).text === running);
    const src25 = require('fs').readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8').replace(/\r\n/g, '\n');
    const seam = '        if (opensTheAnswer(value, at, at + match[0].length, inner)) {';
    const mutated = src25.split(seam).join('        if (false) { // mutant');
    ok('MUTANT B25 head seam applied', mutated !== src25);
    const tmp = require('fs').mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-b25-mut-'));
    try {
      const file = path.join(tmp, 'takhrij.mjs');
      require('fs').writeFileSync(file, mutated.replace(/from\s+(['"])(\.[^'"]*)\1/gu,
        (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/\\/g, '/') + q), 'utf8');
      const mod = await import('file:///' + file.replace(/\\/g, '/'));
      ok('MUTANT KILLED: without [b25] the matn at the head leaves bare again',
        (await mod.applyTakhrij(head, { env: ON, lookup: muslim })).text === head);
    } finally {
      try { require('fs').rmSync(tmp, { recursive: true, force: true }); } catch { /* temp only */ }
    }
  }
  // ── BATCH 4 [b27] · A QUESTION ABOUT THE GRADE AND THE SOURCE HAS A HEAD ────────────────────
  // MEASURED (the owner's battery; EZIK-SIDE-111-HANDOFF-2026-09-21-B row ٢٧; and «الطهور شطر الإيمان من
  // رواه؟» at 92d3c7d): the grade, the grader and the source were asked and not answered. The contract:
  // the answer opens with what the library proved — the book, the grade with its ladder grader — or
  // says plainly that the library did not prove it; never a denial; a split verdict is said split.
  console.log('\n--- B27. A QUESTION ABOUT THE GRADE AND THE SOURCE HAS A HEAD ---');
  {
    const T27 = await esm('lib/takhrij.js');
    const TUHUR = 'الطهور شطر الإيمان';
    const TALAB = 'طلب العلم فريضة على كل مسلم';
    const A_TUHUR = 'قال رسول الله صلى الله عليه وسلم: «' + TUHUR + '».\n\nومعناه أن الطهارة نصف الإيمان.';
    const A_TALAB = 'قال النبي صلى الله عليه وسلم: «' + TALAB + '».\n\nوالمقصود العلم الذي لا يسع المسلم جهله.';
    const muslim = lookupOf({ [TUHUR]: { matn: TUHUR, subjectIds: ['FC-000648'], atoms: [atomFor(TUHUR, 'أبي مالك الأشعري')] } });
    const run = async (mod, answer, question, lookup) => mod.applyTakhrij(answer, { env: ON, question, lookup });
    const w1 = (await run(T27, A_TUHUR, 'الطهور شطر الإيمان من رواه؟', muslim)).text;
    ok('B27 W · «من رواه؟» is answered first, from the library: «تخريج الحديث: مسلم.»',
      w1.startsWith('تخريج الحديث: مسلم.\n\n' + A_TUHUR.split('»')[0]), JSON.stringify(w1));
    const ruledLib = (rulings) => lookupOf({ [TALAB]: { matn: TALAB, subjectIds: ['FC-000652', ...Object.keys(rulings)],
      atoms: [atomFor(TALAB, 'أنس بن مالك'), ...Object.values(rulings).map((r) => rulingAtomFor(TALAB, r))] } });
    const w2 = (await run(T27, A_TALAB, 'ما صحة حديث «طلب العلم فريضة على كل مسلم»؟ اذكر تخريجه ومن حكم عليه', ruledLib({ 'FC-000788': 'صحيح' }))).text;
    ok('B27 W · «ومن حكم عليه؟» names the grader the atom proved, with his grade',
      w2.startsWith('تخريج الحديث: ابن ماجه، والحكم عليه في صحيح الجامع: صحيح.\n\n'), JSON.stringify(w2));
    const split = (await run(T27, A_TALAB, 'ما درجة هذا الحديث؟', ruledLib({ 'FC-000788': 'صحيح', 'FC-000791': 'ضعيف' }))).text;
    ok('B27 sibling · a split verdict is said split, with both graders, and nothing preferred',
      split.startsWith('تخريج الحديث: ابن ماجه، والحكم عليه مختلف: صحيح في صحيح الجامع، وضعيف في ضعيف الجامع.\n\n'), JSON.stringify(split));
    const WATAN = 'حب الوطن من الإيمان';
    const A_WATAN = 'قال رسول الله صلى الله عليه وسلم: «' + WATAN + '».\n\nوحب الوطن أمر فطري.';
    const fab = lookupOf({ [WATAN]: { matn: WATAN, subjectIds: ['FC-002061'], atoms: ['36 - " ' + WATAN + ' ". موضوع.'] } });
    const w3 = (await run(T27, A_WATAN, 'هل حديث حب الوطن من الإيمان صحيح؟', fab)).text;
    ok('B27 sibling · «(لا يثبت مرفوعا)» opens as a sentence naming the grader and his word',
      w3.startsWith('الحديث لا يثبت مرفوعا إلى النبي صلى الله عليه وسلم، والحكم عليه في السلسلة الضعيفة: موضوع.\n\n'), JSON.stringify(w3));
    const none = (await run(T27, A_TUHUR, 'ما درجة هذا الحديث؟', lookupOf({}))).text;
    ok('B27 sibling · the library proved nothing: it says so, and denies nothing',
      none.startsWith(T27.GRADING_HEAD_NOT_PROVED + '\n\n') && !/لا أصل له|لا يثبت|موضوع/u.test(T27.GRADING_HEAD_NOT_PROVED), JSON.stringify(none));
    const threw = async () => { throw new Error('socket hang up'); };
    ok('B27 control · a library that failed is not «did not prove»: no head',
      (await run(T27, A_TUHUR, 'ما درجة هذا الحديث؟', threw)).text === A_TUHUR);
    ok('B27 control · a question that asks no grade and no source gets no head',
      !(await run(T27, A_TUHUR, 'ما حكم الوضوء قبل الصلاة؟', muslim)).text.startsWith('تخريج'));
    const TWO = A_TUHUR + '\n\nوقال صلى الله عليه وسلم: «إنما الأعمال بالنيات».';
    ok('B27 control · with two matns each keeps its own parentheses and no head chooses between them',
      !(await run(T27, TWO, 'ما درجة هذه الأحاديث؟', muslim)).text.startsWith('تخريج'));
    const STATED = 'قال رسول الله صلى الله عليه وسلم: «' + TUHUR + '» رواه البخاري.';
    ok('B27 control · where the prose already states its own attribution, no head argues with it',
      !(await run(T27, STATED, 'من رواه؟', muslim)).text.startsWith('تخريج'));
    ok('B27 wiring · api/ask.js hands the reader\'s question to the takhrij pass',
      /applyTakhrij\(readerText, \{[\s\S]{0,200}question: questionText,/u.test(require('fs').readFileSync(path.join(REPO, 'api/ask.js'), 'utf8')));
    const src27 = require('fs').readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8').replace(/\r\n/g, '\n');
    const seam = "  if (head) out = head + '\\n\\n' + out;";
    const mutated = src27.split(seam).join('  // mutant: no head');
    ok('MUTANT B27 head seam applied', mutated !== src27);
    const tmp = require('fs').mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-b27-mut-'));
    try {
      const file = path.join(tmp, 'takhrij.mjs');
      require('fs').writeFileSync(file, mutated.replace(/from\s+(['"])(\.[^'"]*)\1/gu,
        (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/\\/g, '/') + q), 'utf8');
      const mod = await import('file:///' + file.replace(/\\/g, '/'));
      ok('MUTANT KILLED: without [b27] «من رواه؟» is left unanswered again',
        !(await run(mod, A_TUHUR, 'الطهور شطر الإيمان من رواه؟', muslim)).text.startsWith('تخريج'));
    } finally {
      try { require('fs').rmSync(tmp, { recursive: true, force: true }); } catch { /* temp only */ }
    }
  }
  // ── [111-b27b] · THE HEAD SPEAKS OF THE TEXT THAT WAS ASKED ABOUT, AND OF NOTHING ELSE ───────────
  // MEASURED on the owner's battery (the batch-4 preview 7f671f7, question 2): «حديث «خير الأسماء ما حمد
  // وعبد» هل له أصل؟» opened on «تخريج الحديث: أبو داود، …» — the book of ANOTHER matn in the answer. The
  // contract: the head is about the quoted text alone — what the library proves for it, or «لم تُثبت
  // المكتبة هذا اللفظ…» — never a denial and never another matn's book; that matn keeps its parentheses.
  console.log('\n--- B27b. THE HEAD SPEAKS OF THE TEXT THAT WAS ASKED ABOUT ---');
  {
    const T27b = await esm('lib/takhrij.js');
    const KHAYR = 'خير الأسماء ما حمد وعبد';
    const AHABB = 'أحب الأسماء إلى الله عبد الله وعبد الرحمن، وأصدقها حارث وهمام';
    const A_Q2 = 'ليس له أصل، وهو حديث موضوع لا تصح نسبته إلى النبي صلى الله عليه وسلم.\n\nوالثابت في هذا الباب قوله صلى الله عليه وسلم: «' + AHABB + '».\n\nفالتسمية بعبد الله وعبد الرحمن مستحبة.';
    const Q2 = 'حديث «' + KHAYR + '» هل له أصل؟';
    const TUHUR = 'الطهور شطر الإيمان';
    const WATAN = 'حب الوطن من الإيمان';
    const KALIMA = 'الكلمة الطيبة صدقة';
    const SULAMA = 'كل سلامى من الناس عليه صدقة، والكلمة الطيبة صدقة';
    const table = {
      [AHABB]: { matn: AHABB, subjectIds: ['FC-000656'], atoms: [atomFor(AHABB, 'أبي وهب الجشمي')] },
      [TUHUR]: { matn: TUHUR, subjectIds: ['FC-000648'], atoms: [atomFor(TUHUR, 'أبي مالك الأشعري')] },
      [WATAN]: { matn: WATAN, subjectIds: ['FC-002061'], atoms: ['36 - " ' + WATAN + ' ". موضوع.'] },
      [SULAMA]: { matn: SULAMA, subjectIds: ['FC-000648'], atoms: [atomFor(SULAMA, 'أبي هريرة')] },
    };
    const lib = lookupOf(table);
    const run = async (answer, question, lookup = lib) => (await T27b.applyTakhrij(answer, { env: ON, question, lookup })).text;
    const w = await run(A_Q2, Q2);
    ok('B27b W · question 2: the head does not credit the asked text to the other matn\'s book',
      w.startsWith(T27b.GRADING_HEAD_LAFZ_NOT_PROVED + '\n\n') && !w.split('\n')[0].includes('أبو داود'), JSON.stringify(w));
    ok('B27b W · ...it denies nothing, and the other matn keeps its parentheses where they stand',
      !/لا أصل له|موضوع|لا يثبت/u.test(T27b.GRADING_HEAD_LAFZ_NOT_PROVED) && w.includes('«' + AHABB + '» (أبو داود · لم يوقف على حكم)'), JSON.stringify(w));
    const graded = await run('قال رسول الله صلى الله عليه وسلم: «' + TUHUR + '».\n\nوالطهارة شطر.', 'ما درجة حديث «' + WATAN + '»؟');
    ok('B27b sibling · the asked text the library does prove is headed with ITS grader, not the answer\'s matn',
      graded.startsWith('الحديث لا يثبت مرفوعا إلى النبي صلى الله عليه وسلم، والحكم عليه في السلسلة الضعيفة: موضوع.\n\n') && graded.includes('«' + TUHUR + '» (مسلم)'), JSON.stringify(graded));
    const near = await run('هذا اللفظ مشهور.\n\nوالثابت في الباب قوله صلى الله عليه وسلم: «' + TUHUR + '».', 'حديث «اختلاف أمتي رحمة» هل له أصل؟');
    ok('B27b sibling · no origin for the asked text, a sound hadith near it in the answer: «not this wording», and the sound one keeps «(مسلم)»',
      near.startsWith(T27b.GRADING_HEAD_LAFZ_NOT_PROVED + '\n\n') && near.includes('«' + TUHUR + '» (مسلم)'), JSON.stringify(near));
    const A_TUHUR = 'قال رسول الله صلى الله عليه وسلم: «' + TUHUR + '».\n\nومعناه أن الطهارة نصف الإيمان.';
    ok('B27b control · the answer\'s matn IS the asked text (question 9\'s shape): b27\'s head, byte for byte',
      (await run(A_TUHUR, 'حديث «' + TUHUR + '» من رواه؟')) === (await run(A_TUHUR, 'الطهور شطر الإيمان من رواه؟'))
        && (await run(A_TUHUR, 'حديث «' + TUHUR + '» من رواه؟')).startsWith('تخريج الحديث: مسلم.\n\n'));
    ok('B27b control · the asked text inside a longer matn of the answer is that matn: b27\'s head',
      (await run('قال رسول الله صلى الله عليه وسلم: «' + SULAMA + '».', 'حديث «' + KALIMA + '» من رواه؟')).startsWith('تخريج الحديث: مسلم.\n\n'));
    ok('B27b control · the asked text and another matn: two matns, no head, as b27',
      !(await run(A_TUHUR + '\n\nوقال صلى الله عليه وسلم: «' + AHABB + '».', 'حديث «' + TUHUR + '» من رواه؟')).startsWith('تخريج'));
    const threwForAsked = async (matns, options) => {
      if (matns.includes(KHAYR)) throw new Error('socket hang up');
      return lib(matns, options);
    };
    const failed = await run(A_Q2, Q2, threwForAsked);
    ok('B27b control · a failed lookup of the asked text is no «not proved»: no head at all',
      failed.startsWith('ليس له أصل') && !failed.includes('تخريج الحديث'), JSON.stringify(failed));
    const src = require('fs').readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8').replace(/\r\n/g, '\n');
    const seam = '  const head = await headForTheAskedText(input, entries, callFailures, gradingHead(input.question, entries, callFailures));';
    const mutated = src.split(seam).join('  const head = gradingHead(input.question, entries, callFailures); // mutant');
    ok('MUTANT B27b asked-text seam applied', mutated !== src);
    const tmp = require('fs').mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-b27b-mut-'));
    try {
      const file = path.join(tmp, 'takhrij.mjs');
      require('fs').writeFileSync(file, mutated.replace(/from\s+(['"])(\.[^'"]*)\1/gu,
        (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/\\/g, '/') + q), 'utf8');
      const mod = await import('file:///' + file.replace(/\\/g, '/'));
      ok('MUTANT KILLED: without [b27b] question 2 is headed with «أبو داود» again',
        (await mod.applyTakhrij(A_Q2, { env: ON, question: Q2, lookup: lib })).text.split('\n')[0].includes('أبو داود'));
    } finally {
      try { require('fs').rmSync(tmp, { recursive: true, force: true }); } catch { /* temp only */ }
    }
  }
  // ── [111-e55] · THE PROSE CREDITED THE MATN: THE SEAL IS HANDED WHAT THE LIBRARY PROVED ─────────
  // MEASURED on the owner's battery (fix round, question 10): the parentheses were withheld because the
  // prose had credited the matn, and nothing the library had proved reached the seal. The contract: the
  // books whose own atoms carried THIS matn travel as `proseProof` — no grader, nothing for a matn ruled
  // not raised — and no parentheses are written beside the prose.
  console.log('\n--- E55. THE PROSE CREDITED THE MATN: THE SEAL IS HANDED WHAT THE LIBRARY PROVED ---');
  {
    const TE = await esm('lib/takhrij.js');
    const TLE = await esm('lib/takhrij-lock.js');
    const KALIMA = 'الكلمة الطيبة صدقة';
    const A10 = 'حديث «' + KALIMA + '» رواه البخاري ومسلم من حديث أبي هريرة رضي الله عنه، وفيه فضل الكلام الحسن.';
    const Q10 = 'حديث «الكلمة الطيبة صدقة» من رواه؟';
    const bukhari = async (matns) => matns.map((matn) => ({ matn, subjectIds: ['FC-000645', 'FC-001824'], atoms: [atomFor(matn, 'أبي هريرة'), atomFor(matn, 'أبي هريرة')] }));
    const pass = await TE.applyTakhrij(A10, { env: ON, question: Q10, lookup: bukhari });
    const e = pass.entries.find((x) => x.declined === 'prose_states_attribution') || {};
    ok('E55 W · the prose exit hands over the matn books the atoms proved, and no grader',
      JSON.stringify(e.proseProof) === JSON.stringify(['البخاري']), JSON.stringify(e.proseProof));
    ok('E55 W · ...and writes no parentheses beside the prose', !pass.text.includes('(البخاري)') && pass.text.endsWith(A10), JSON.stringify(pass.text));
    const rows = (entries) => entries.flatMap((x) => (x.proseProof || []).map((book) => ({ title: '', passage: '', proseProof: { book, matn: String(x.matn || '') } })));
    const sealed = TLE.lockTakhrij(pass.text, rows(pass.entries)).text;
    ok('E55 W · pass and seal together: «رواه البخاري» and the matn reach the reader, «ومسلم» does not',
      sealed.includes('«' + KALIMA + '» رواه البخاري من حديث') && !sealed.includes('ومسلم'), JSON.stringify(sealed));
    const other = await TE.applyTakhrij('قال النبي صلى الله عليه وسلم: «' + KALIMA + '».\n\nوفيه فضل الكلام الحسن.', { env: ON, question: Q10, lookup: bukhari });
    ok('E55 control · no prose credit: no prose proof, and the parentheses are written as before',
      other.entries.every((x) => !x.proseProof) && other.text.includes('(البخاري)'), JSON.stringify(other.text));
    const src = require('fs').readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8').replace(/\r\n/g, '\n');
    const seam = '        proseProof: proseProofFor(state, parenthetical),';
    const mutated = src.split(seam).join('        proseProof: [], // mutant');
    ok('MUTANT E55 prose-proof seam applied', mutated !== src);
    const tmp = require('fs').mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-e55-mut-'));
    try {
      const file = path.join(tmp, 'takhrij.mjs');
      require('fs').writeFileSync(file, mutated.replace(/from\s+(['"])(\.[^'"]*)\1/gu,
        (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/\\/g, '/') + q), 'utf8');
      const mod = await import('file:///' + file.replace(/\\/g, '/'));
      const mp = await mod.applyTakhrij(A10, { env: ON, question: Q10, lookup: bukhari });
      ok('MUTANT KILLED: without [e55] the seal cuts question 10\'s only credit sentence again',
        TLE.lockTakhrij(mp.text, rows(mp.entries)).outcome === 'REFUSED');
    } finally {
      try { require('fs').rmSync(tmp, { recursive: true, force: true }); } catch { /* temp only */ }
    }
  }
  // ── BATCH 4 [b28] · THE LAFZ FUNCTION TRIES THE INTENDED WORD ────────────────────────────────
  // MEASURED at 2aaf987 (EZIK-CX-M111 row 28), unchanged at 92d3c7d: «الصلاة على وقتها» → «الصلاات على
  // وقتها»، and in «النية والصدقة والأعمال بالنيات» the cap of two was spent before «بالنيات». The owner's
  // ruling: the intended word, inside the locked rule (one word, نيات ⇆ نية) and under its cap.
  console.log('\n--- B28. THE LAFZ FUNCTION TRIES THE INTENDED WORD ---');
  {
    const T28 = await esm('lib/takhrij.js');
    ok('B28 W · «الصلاة» is not swapped into «الصلاات», a form no book writes',
      JSON.stringify(T28.lafzVariants('الصلاة على وقتها')) === '[]', JSON.stringify(T28.lafzVariants('الصلاة على وقتها')));
    const MIX = 'النية والصدقة والأعمال بالنيات';
    ok('B28 W · the plural the door was opened for is tried first, before the cap is spent',
      T28.lafzVariants(MIX)[0] === 'النية والصدقة والأعمال بالنية', JSON.stringify(T28.lafzVariants(MIX)));
    ok('B28 sibling · a singular is still read to its plural when nothing else is there',
      JSON.stringify(T28.lafzVariants('إنما الأعمال بالنية')) === JSON.stringify(['إنما الأعمال بالنيات']));
    ok('B28 control · the cap and the one-word rule are the same',
      T28.LAFZ_MAX_VARIANTS === 2 && T28.lafzVariants(MIX).length === 2 && T28.lafzVariants(MIX).every((v) => {
        const a = MIX.split(' '); const b = v.split(' ');
        return a.length === b.length && a.filter((w, i) => w !== b[i]).length === 1;
      }));
    // Through the real pass: البخاري carries the matn as the answer writes it, مسلم only in the singular.
    const MUSLIM_WORDING = 'النية والصدقة والأعمال بالنية';
    const lookup28 = async (matns, options) => {
      const ids = (options && options.bookIds) || [];
      const muslim = ids.length === 1 && ids[0] === 'FC-000648';
      return matns.map((matn) => {
        if (muslim) return matn === MUSLIM_WORDING
          ? { matn, subjectIds: ['FC-000648'], atoms: [atomFor(MUSLIM_WORDING, 'عمر بن الخطاب')] } : { matn, subjectIds: [], atoms: [] };
        return matn === MIX ? { matn, subjectIds: ['FC-000645'], atoms: [atomFor(MIX, 'عمر بن الخطاب')] } : { matn, subjectIds: [], atoms: [] };
      });
    };
    const A28 = answerWith(MIX);
    const live = (await T28.applyTakhrij(A28, { env: ON, lookup: lookup28 })).text;
    ok('B28 W · through the pass: مسلم is asked in his own wording and the matn is «(متفق عليه)»',
      live.includes('(' + L.AGREED_UPON + ')'), JSON.stringify(live));
    const src28 = require('fs').readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8').replace(/\r\n/g, '\n');
    const seam = '  tries.sort((a, b) => a.kind - b.kind || a.i - b.i);';
    const mutated = src28.split(seam).join('  // mutant: the words in the order they stand, as before');
    ok('MUTANT B28 order seam applied', mutated !== src28);
    const tmp = require('fs').mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-b28-mut-'));
    try {
      const file = path.join(tmp, 'takhrij.mjs');
      require('fs').writeFileSync(file, mutated.replace(/from\s+(['"])(\.[^'"]*)\1/gu,
        (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/\\/g, '/') + q), 'utf8');
      const mod = await import('file:///' + file.replace(/\\/g, '/'));
      ok('MUTANT KILLED: without [b28] the cap is spent first and the matn leaves as «(البخاري)» again',
        (await mod.applyTakhrij(A28, { env: ON, lookup: lookup28 })).text.includes('(البخاري)'));
    } finally {
      try { require('fs').rmSync(tmp, { recursive: true, force: true }); } catch { /* temp only */ }
    }
  }
  // ── [111-b4b-61] · A SHORT QUOTATION IS BRACKETED ONLY AS A WHOLE MATN ──────────────────────
  // MEASURED at eca359e (production), fixed drafts through the pass and the library twin: «يوتر «كل ليلة»»
  // left as «(مسلم)» off Muslim's chapter on dividing the nights between wives; «إن الله يحب» as
  // «(البخاري)», «في الدنيا والآخرة» as «(مسلم)» and «إلى يوم القيامة» as «(متفق عليه)», each off a
  // narration that merely holds the words. The ruling: under four words, only an atom whose own quoted
  // matn IS the quotation — and that the atom gives to the Prophet ﷺ — proves a book. Four words and more are untouched.
  console.log('\n--- B4B-61. A SHORT QUOTATION IS BRACKETED ONLY AS A WHOLE MATN ---');
  {
    const T61 = await esm('lib/takhrij.js');
    const one = (matn, id, atom) => lookupOf({ [matn]: { matn, subjectIds: [id], atoms: [atom] } });
    const run = async (mod, text, lookup) => (await mod.applyTakhrij(text, { env: ON, lookup })).text;
    const KULL = 'كل ليلة';
    const W = 'كان النبي صلى الله عليه وسلم يوتر «' + KULL + '»، والوتر سنة مؤكدة.';
    const WIVES = '13 - بَابُ الْقَسْمِ بَيْنَ الزَّوْجَاتِ 46 - (1462) حَدَّثَنَا أَبُو بَكْرِ بْنُ أَبِي شَيْبَةَ، عَنْ أَنَسٍ، قَالَ: كَانَ لِلنَّبِيِّ صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ تِسْعُ نِسْوَةٍ، فَكَانَ يَطُوفُ عَلَيْهِنَّ كُلَّ لَيْلَةٍ';
    const lookW = one(KULL, 'FC-000648', WIVES);
    ok('B4B-61 W · «كل ليلة» off the chapter on the wives: no parentheses, not one character written', (await run(T61, W, lookW)) === W);
    const sibs = [
      ['إن الله يحب', 'FC-000645', 'حَدَّثَنَا عَمْرُو بْنُ عَلِيٍّ، عَنْ عَائِشَةَ، قَالَتْ: قَالَ رَسُولُ اللَّهِ صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ: «إِنَّ اللَّهَ يُحِبُّ الرِّفْقَ فِي الأَمْرِ كُلِّهِ»',
        'قال النبي صلى الله عليه وسلم في الحث على الإتقان: «إن الله يحب» من عمل عملا أن يتقنه.'],
      ['في الدنيا والآخرة', 'FC-000648', '38 - (2699) حَدَّثَنَا يَحْيَى بْنُ يَحْيَى، عَنْ أَبِي هُرَيْرَةَ، قَالَ: قَالَ رَسُولُ اللهِ صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ: «مَنْ نَفَّسَ عَنْ مُؤْمِنٍ كُرْبَةً مِنْ كُرَبِ الدُّنْيَا، نَفَّسَ اللهُ عَنْهُ كُرْبَةً مِنْ كُرَبِ يَوْمِ الْقِيَامَةِ، وَمَنْ يَسَّرَ عَلَى مُعْسِرٍ، يَسَّرَ اللهُ عَلَيْهِ فِي الدُّنْيَا وَالْآخِرَةِ»',
        'أخبر النبي صلى الله عليه وسلم أن بر الوالدين سبب للخير «في الدنيا والآخرة» كما هو معلوم.'],
      ['إلى يوم القيامة', 'FC-000645', '2849 - حَدَّثَنَا عَبْدُ اللَّهِ بْنُ مَسْلَمَةَ، عَنْ عَبْدِ اللَّهِ بْنِ عُمَرَ رَضِيَ اللَّهُ عَنْهُمَا، قَالَ: قَالَ رَسُولُ اللَّهِ صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ: «الخَيْلُ فِي نَوَاصِيهَا الخَيْرُ إِلَى يَوْمِ القِيَامَةِ»',
        'بيّن النبي صلى الله عليه وسلم أن باب التوبة مفتوح «إلى يوم القيامة» لمن صدق فيها.'],
      ['يوم وليلة', 'FC-000648', 'قَالَ: فَفَرَضَ اللهُ عَلَى أُمَّتِي خَمْسِينَ صَلَاةً فِي كُلِّ يَوْمٍ وَلَيْلَةٍ، فَنَزَلْتُ إِلَى مُوسَى صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ',
        '«يوم وليلة»\n\nهذه مدة المسح على الخفين للمقيم.'],
    ];
    const TUHUR61 = 'الطهور شطر الإيمان';
    const T61TEXT = 'قال رسول الله صلى الله عليه وسلم: «' + TUHUR61 + '».';
    const tuhurLook = one(TUHUR61, 'FC-000626', '30431 - حَدَّثَنَا ابْنُ مَهْدِيٍّ، عَنْ حُجْرِ بْنِ عَدِيٍّ قَالَ: حَدَّثَنَا عَلِيٌّ أَنَّ «الطُّهُورَ شَطْرُ الْإِيمَانِ»');
    ok('B4B-61 sibling · «الطهور شطر الإيمان» where the only exact span is ʿAlī\'s own saying: nothing written', (await run(T61, T61TEXT, tuhurLook)) === T61TEXT);
    for (const [matn, id, atom, text] of sibs) {
      ok('B4B-61 sibling · «' + matn + '» off a narration that only holds it: nothing written', (await run(T61, text, one(matn, id, atom))) === text);
    }
    const LIWAQT = 'الصلاة لوقتها';
    const EXACT = '137 - (85) حَدَّثَنَا أَبُو بَكْرِ بْنُ أَبِي شَيْبَةَ، عَنْ عَبْدِ اللهِ بْنِ مَسْعُودٍ، قَالَ: سَأَلْتُ رَسُولَ اللهِ صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ أَيُّ الْعَمَلِ أَفْضَلُ؟ قَالَ: «الصَّلَاةُ لِوَقْتِهَا»';
    const C1 = 'سئل النبي صلى الله عليه وسلم عن أفضل الأعمال فقال: «' + LIWAQT + '».';
    ok('B4B-61 control · a short matn whose atom quotes exactly it keeps its parentheses', (await run(T61, C1, one(LIWAQT, 'FC-000648', EXACT))) === C1.replace('».', '» (مسلم).'));
    const LONG = OTHER; // [111-b4b-50] «من كان يؤمن بالله واليوم الآخر» is a run of 65:2
    const C2 = 'قال النبي صلى الله عليه وسلم: «' + LONG + '» وهذا أصل في حفظ اللسان.';
    const lookLong = one(LONG, 'FC-000645', 'حَدَّثَنَا آدَمُ، عَنْ عَبْدِ اللَّهِ بْنِ عَمْرٍو، عَنِ النَّبِيِّ صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ قَالَ: «الْمُسْلِمُ مَنْ سَلِمَ الْمُسْلِمُونَ مِنْ لِسَانِهِ وَيَدِهِ، وَالْمُهَاجِرُ مَنْ هَجَرَ مَا نَهَى اللَّهُ عَنْهُ»');
    ok('B4B-61 control · at four words and more nothing moved: the atom that holds it proves it as before', (await run(T61, C2, lookLong)).includes('(البخاري)'));
    ok('B4B-61 the floor is four words, read on the folded letters',
      T61.SHORT_QUOTE_WORDS === 4 && T61.isShortQuote('إِنَّ اللَّهَ يُحِبُّ') && !T61.isShortQuote('إنما الأعمال بالنيات وإنما'));
    ok('B4B-61 an atom\'s quoted matn is read in «», “” and "", vocalised or not',
      T61.atomMatnIs('قال رسول الله صلى الله عليه وسلم: «الصَّلَاةُ لِوَقْتِهَا»', LIWAQT) && T61.atomMatnIs('عن النبي صلى الله عليه وسلم قال: “الصلاة لوقتها”', LIWAQT)
      && T61.atomMatnIs('قال رسول الله ﷺ: "الصلاة لوقتها"', LIWAQT) && !T61.atomMatnIs('قال رسول الله صلى الله عليه وسلم: «الصلاة لوقتها وبر الوالدين»', LIWAQT));
    ok('B4B-61 ...and only where the atom gives it to the Prophet ﷺ: a Companion\'s own saying proves nothing',
      !T61.atomMatnIs('حَدَّثَنَا عَلِيٌّ أَنَّ «الطُّهُورَ شَطْرُ الْإِيمَانِ»', 'الطهور شطر الإيمان'));
    // R2 (brain-night 2026-09-24) — THE HAMZA IS ONE LETTER ON THREE SEATS. foldArabic folded ؤ to و
    // and ئ to ي each on its own, so the model's «المسؤول» and the Ṣaḥīḥayn's printed «المسئول» never
    // met, and «ما المسؤول عنها بأعلم من السائل» left as «(ابن حبان · لم يوقف على حكم)» (H03-b,
    // reproduced on the twin of the production index). The atoms below are البخاري 50 and مسلم 9
    // as the index holds them. RED on 1c9dc43 in the four rows that read the fold; the control is
    // green on both trees.
    {
      const B50 = "قَالَ: مَا الإِحْسَانُ؟ قَالَ: «أَنْ تَعْبُدَ اللَّهَ كَأَنَّكَ تَرَاهُ، فَإِنْ لَمْ تَكُنْ تَرَاهُ فَإِنَّهُ يَرَاكَ»، قَالَ: مَتَى السَّاعَةُ؟ قَالَ: \" مَا المَسْئُولُ عَنْهَا بِأَعْلَمَ مِنَ السَّائِلِ، وَسَأُخْبِرُكَ عَنْ أَشْرَاطِهَا: إِذَا وَلَدَتِ الأَمَةُ رَبَّهَا، وَإِذَا تَطَاوَلَ رُعَاةُ الإِبِلِ البُهْمُ فِي البُنْيَانِ، فِي خَمْسٍ لاَ يَعْلَمُهُنَّ إِلَّا اللَّهُ \" ثُمَّ تَلاَ النَّبِيُّ صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ: {إِنَّ اللَّهَ عِنْدَهُ عِلْمُ السَّاعَةِ} [لقمان: 34] الآيَةَ، ثُمَّ أَدْبَرَ فَقَالَ: «رُدُّوهُ» فَلَمْ يَرَوْا شَيْئًا، فَقَالَ: «هَذَا جِبْرِيلُ جَاءَ يُعَلِّمُ النَّاسَ دِينَهُمْ» قَالَ أَبُو عَبْدِ اللَّهِ: جَعَلَ ذَلِكَ كُلَّهُ مِنَ الإِيمَانِ\n51 - حَدَّثَنَا إِبْرَاهِيمُ بْنُ حَمْزَةَ، قَالَ: حَدَّثَنَا إِبْرَاهِيمُ بْنُ سَعْدٍ، عَنْ صَالِحٍ، عَنِ ابْنِ شِهَابٍ، عَنْ عُبَيْدِ اللَّهِ بْنِ عَبْدِ اللَّهِ، أَنَّ عَبْدَ اللَّهِ بْنَ عَبَّاسٍ، أَخْبَرَهُ قَالَ: أَخْبَرَنِي أَبُو سُفْيَانَ بْنُ حَرْبٍ، \" أَنَّ هِرَقْلَ، قَالَ لَهُ: سَأَلْتُكَ هَلْ يَزِيدُونَ أَمْ يَنْقُصُونَ؟ فَزَعَمْتَ أَنَّهُمْ يَزِيدُونَ، وَكَذَلِكَ الإِيمَانُ حَتَّى يَتِمَّ، وَسَأَلْتُكَ هَلْ يَرْتَدُّ أَحَدٌ سَخْطَةً لِدِينِهِ بَعْدَ أَنْ يَدْخُلَ فِيهِ؟ فَزَعَمْتَ أَنْ لاَ،";
      const M9 = "قَالَ: «أَنْ تَعْبُدَ اللهَ كَأَنَّكَ تَرَاهُ، فَإِنَّكَ إِنْ لَا تَرَاهُ فَإِنَّهُ يَرَاكَ»، قَالَ: يَا رَسُولَ اللهَ، مَتَى السَّاعَةُ؟ قَالَ: \" مَا الْمَسْئُولُ عَنْهَا بِأَعْلَمَ مِنَ السَّائِلِ، وَلَكِنْ سَأُحَدِّثُكَ عَنْ أَشْرَاطِهَا: إِذَا وَلَدَتِ الْأَمَةُ رَبَّهَا، فَذَاكَ مِنْ أَشْرَاطِهَا، وَإِذَا كَانَتِ الْعُرَاةُ الْحُفَاةُ رُءُوسَ النَّاسِ، فَذَاكَ مِنْ أَشْرَاطِهَا، وَإِذَا تَطَاوَلَ رِعَاءُ الْبَهْمِ فِي الْبُنْيَانِ، فَذَاكَ مِنْ أَشْرَاطِهَا فِي خَمْسٍ لَا يَعْلَمُهُنَّ إِلَّا اللهُ، ثُمَّ تَلَا صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ: {إِنَّ اللهِ عِنْدَهُ عِلْمُ السَّاعَةِ وَيُنَزِّلُ الْغَيْثَ وَيَعْلَمُ مَا فِي الْأَرْحَامِ وَمَا تَدْرِي نَفْسٌ مَاذَا تَكْسِبُ غَدًا وَمَا تَدْرِي نَفْسٌ بِأَيِّ أَرْضٍ تَمُوتُ إِنَّ اللهَ عَلِيمٌ خَبِيرٌ} [لقمان: 34] \" قَالَ: ثُمَّ أَدْبَرَ الرَّجُلُ، فَقَالَ رَسُولُ اللهِ صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ: «رُدُّوا عَلَيَّ الرَّجُلَ»، فَأَخَذُوا لِيَرُدُّوهُ، فَلَمْ يَرَوْا شَيْئًا، فَقَالَ رَسُولُ اللهِ صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ: «هَذَا جِبْرِيلُ جَاءَ لِيُعَلِّمَ النَّاسَ دِينَهُمْ»";
      const MASUL = 'ما المسؤول عنها بأعلم من السائل';
      ok('R2 · ء, ؤ and ئ fold to one hamza, in the comparison only',
        T61.foldArabic('المسؤول') === T61.foldArabic('المسئول') && T61.foldArabic('رؤوس') === T61.foldArabic('رءوس') && T61.foldArabic('شؤون') === T61.foldArabic('شئون'));
      ok('R2 · control · a hamza that is missing, not re-seated, is still another word',
        T61.foldArabic('المسؤول') !== T61.foldArabic('المسول') && T61.foldArabic('بئر') !== T61.foldArabic('بر') && T61.foldArabic('على') === T61.foldArabic('علي'));
      ok('R2 · «ما المسؤول عنها بأعلم من السائل» is carried by البخاري 50, which prints «المسئول»',
        T61.atomCarriesMatn(T61.narrationOf(B50), MASUL));
      const R2T = 'قال النبي صلى الله عليه وسلم لجبريل: «' + MASUL + '» وهذا في حديث جبريل.';
      ok('R2 · ...and the pass writes (البخاري) off that atom', (await run(T61, R2T, one(MASUL, 'FC-000645', B50))).includes('(البخاري)'));
      ok('R2 · ...and (مسلم) off مسلم 9, printed the same way', (await run(T61, R2T, one(MASUL, 'FC-000648', M9))).includes('(مسلم)'));
    }
    // R3 (brain-night 2026-09-24) — THE SHORT-QUOTE WINDOW IS READ ON THE LETTERS, NOT THE VOWELS.
    // The eighty characters before a quotation were sliced off the atom as printed, and البخاري 1986
    // spends half of them on tashkīl: 106 vocalised, 64 bare, before «أَصُمْتِ أَمْسِ». So البخاري «did
    // not present it as the Prophet's ﷺ» and the bracket fell to النسائي (H04-b, reproduced on the
    // twin). The atom below is البخاري 1984-1986 as the index holds it. RED on 1c9dc43 in two rows;
    // the control is green on both trees.
    {
      const J = "فَإِذَا أَصْبَحَ صَائِمًا يَوْمَ الجُمُعَةِ فَعَلَيْهِ أَنْ يُفْطِرَ، يَعْنِي: إِذَا لَمْ يَصُمْ قَبْلَهُ، وَلاَ يُرِيدُ أَنْ يَصُومَ بَعْدَهُ\n1984 - حَدَّثَنَا أَبُو عَاصِمٍ، عَنِ ابْنِ جُرَيْجٍ، عَنْ عَبْدِ الحَمِيدِ بْنِ جُبَيْرِ بْنِ شَيْبَةَ، عَنْ مُحَمَّدِ بْنِ عَبَّادٍ، قَالَ: سَأَلْتُ جَابِرًا رَضِيَ اللَّهُ عَنْهُ: نَهَى النَّبِيُّ صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ عَنْ صَوْمِ يَوْمِ الجُمُعَةِ؟ قَالَ: «نَعَمْ»، زَادَ غَيْرُ أَبِي عَاصِمٍ، يَعْنِي: أَنْ يَنْفَرِدَ بِصَوْمٍ\n1985 - حَدَّثَنَا عُمَرُ بْنُ حَفْصِ بْنِ غِيَاثٍ، حَدَّثَنَا أَبِي، حَدَّثَنَا الأَعْمَشُ، حَدَّثَنَا أَبُو صَالِحٍ، عَنْ أَبِي هُرَيْرَةَ رَضِيَ اللَّهُ عَنْهُ، قَالَ: سَمِعْتُ النَّبِيَّ صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ، يَقُولُ: «لاَ يَصُومَنَّ أَحَدُكُمْ يَوْمَ الجُمُعَةِ، إِلَّا يَوْمًا قَبْلَهُ أَوْ بَعْدَهُ»\n1986 - حَدَّثَنَا مُسَدَّدٌ، حَدَّثَنَا يَحْيَى، عَنْ شُعْبَةَ، ح وحَدَّثَنِي مُحَمَّدٌ، حَدَّثَنَا غُنْدَرٌ، حَدَّثَنَا شُعْبَةُ، عَنْ قَتَادَةَ، عَنْ أَبِي أَيُّوبَ، عَنْ جُوَيْرِيَةَ بِنْتِ الحَارِثِ رَضِيَ اللَّهُ عَنْهَا، أَنَّ النَّبِيَّ صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ، دَخَلَ عَلَيْهَا يَوْمَ الجُمُعَةِ وَهِيَ صَائِمَةٌ، فَقَالَ: «أَصُمْتِ أَمْسِ؟»، قَالَتْ: لاَ، قَالَ: «تُرِيدِينَ أَنْ";
      const ASUMT = 'أصمت أمس';
      ok('R3 · the window before a short quote is measured on the bare letters: «أصمت أمس» in البخاري 1986', T61.atomMatnIs(J, ASUMT));
      const R3T = 'قال النبي صلى الله عليه وسلم لجويرية: «' + ASUMT + '» فقالت: لا.';
      ok('R3 · ...and the pass writes (البخاري) off that atom', (await run(T61, R3T, one(ASUMT, 'FC-000645', J))).includes('(البخاري)'));
      ok('R3 · control · the window is still a window: a marker eighty-five bare letters back proves nothing',
        !T61.atomMatnIs('قال رسول الله صلى الله عليه وسلم ' + 'كلمة '.repeat(17) + ': «' + ASUMT + '»', ASUMT));
    }
    const src61 = require('fs').readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8').replace(/\r\n/g, '\n');
    // ORDER 50 item 5: the seam's line now passes the third argument (the first-clause reading, for a text quoted whole); the row's reason is unchanged — the line is still the whole-matn seam. ORDER 51 item 1: and that reading is given to the two Ṣaḥīḥs alone (`&& isShaykhayn(ids[i])`).
    const seam = '    if (isShortQuote(matn) && !atomMatnIs(atom, matn, state.quotedWhole === true && isShaykhayn(ids[i]))) continue;\n';
    const mutated = src61.split(seam).join('');
    ok('MUTANT B4B-61 whole-matn seam applied', mutated !== src61);
    const tmp = require('fs').mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-b4b61-mut-'));
    try {
      const file = path.join(tmp, 'takhrij.mjs');
      require('fs').writeFileSync(file, mutated.replace(/from\s+(['"])(\.[^'"]*)\1/gu,
        (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/\\/g, '/') + q), 'utf8');
      const mod = await import('file:///' + file.replace(/\\/g, '/'));
      ok('MUTANT KILLED: without [b4b-61] «كل ليلة» leaves as «(مسلم)» off the chapter on the wives again',
        (await run(mod, W, lookW)).includes('(مسلم)'));
    } finally {
      try { require('fs').rmSync(tmp, { recursive: true, force: true }); } catch { /* temp only */ }
    }
  }
  // ── [111-b4b-50] · AN ĀYAH IN THE MODEL'S RASM IS FROZEN, AND NEVER BRACKETED ─────────────────
  // MEASURED at eca359e: «إن الصلاة كانت على المؤمنين كتابا موقوتا» was not 4:103 to lib/frozen-text.js
  // (الصلوٰة/كتٰبا in the muṣḥaf), and after a sentence naming the Prophet ﷺ four āyāt in the model's
  // rasm left the takhrij pass bracketed: «وأقيموا الصلاة وآتوا الزكاة» (متفق عليه), «حافظوا على الصلوات
  // والصلاة الوسطى» (متفق عليه), «إن الصلاة تنهى عن الفحشاء والمنكر» (ابن حبان · لم يوقف على حكم),
  // «يا أيها الذين آمنوا كتب عليكم الصيام…» (البخاري). The contract: a whole āyah is known in that rasm,
  // frozen, never bracketed, and not one letter of it changes.
  console.log('\n--- B4B-50. AN ĀYAH IN THE MODEL\'S RASM IS FROZEN, AND NEVER BRACKETED ---');
  {
    const T50 = await esm('lib/takhrij.js');
    const F50 = await esm('lib/frozen-text.js');
    const TL50 = await esm('lib/takhrij-lock.js');
    const VERSE = 'إن الصلاة كانت على المؤمنين كتابا موقوتا';
    const cls = F50.classifyFrozenPhrase(VERSE);
    ok('B4B-50 W · «' + VERSE + '» is 4:103, whole', !!cls && cls.kind === 'quran' && cls.ref === '4:103', JSON.stringify(cls));
    const vocal = F50.classifyFrozenPhrase('إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَوْقُوتًا');
    ok('B4B-50 W · ...vocalised as the model vocalises it, too', !!vocal && vocal.ref === '4:103', JSON.stringify(vocal));
    const sibs = [
      ['وأقيموا الصلاة وآتوا الزكاة', 'وقد أمر النبي صلى الله عليه وسلم بالزكاة، قال الله تعالى:'],
      ['حافظوا على الصلوات والصلاة الوسطى', 'فسرها النبي صلى الله عليه وسلم بصلاة العصر في قوله تعالى:'],
      ['إن الصلاة تنهى عن الفحشاء والمنكر', 'وبيّن النبي صلى الله عليه وسلم أثرها، وقال تعالى:'],
      ['يا أيها الذين آمنوا كتب عليكم الصيام كما كتب على الذين من قبلكم', 'وصام النبي صلى الله عليه وسلم رمضان، والأصل فيه قوله تعالى:'],
      ['وأحل الله البيع وحرم الربا', 'ونهى النبي صلى الله عليه وسلم عن الربا، قال تعالى:'],
      [VERSE, 'وكان النبي صلى الله عليه وسلم يصلي الصلاة لوقتها، وقد قال الله تعالى:'],
    ];
    for (const [v, lead] of sibs) {
      const whole = F50.classifyFrozenPhrase(v);
      ok('B4B-50 sibling · «' + v + '» is an āyah, whole', !!whole && whole.kind === 'quran', JSON.stringify(whole));
      const quoting = lookupOf({ [v]: { matn: v, subjectIds: ['FC-000645', 'FC-000648'],
        atoms: [atomFor(v, 'ابن عباس'), atomFor(v, 'ابن عباس')] } });
      const draft = lead + ' «' + v + '».\n\nوالله أعلم.';
      const pass = await T50.applyTakhrij(draft, { env: ON, lookup: quoting });
      ok('B4B-50 sibling · ...after a sentence naming the Prophet ﷺ it is no target: not one character written', pass.text === draft, JSON.stringify(pass.text));
      ok('B4B-50 sibling · ...and the seal leaves every letter of it', TL50.lockTakhrij(pass.text, []).text.includes('«' + v + '»'));
    }
    for (const h of ['إنما الأعمال بالنيات', 'الطهور شطر الإيمان', 'من صام رمضان إيمانا واحتسابا غفر له ما تقدم من ذنبه', 'المسلم من سلم المسلمون من لسانه ويده']) {
      ok('B4B-50 control · the hadith «' + h + '» is not taken for an āyah', F50.classifyFrozenPhrase(h) === null);
    }
    ok('B4B-50 control · the floor is untouched: «الحمد لله» identifies nothing', F50.classifyFrozenPhrase('الحمد لله') === null);
    ok('B4B-50 control · an alif the muṣḥaf does write is never read past: «رضي الله عنهما» is not 5:119\'s «عنهم»',
      F50.findQuran('رضي الله عنهما') === null && !!F50.findQuran('رضي الله عنهم'));
    ok('B4B-50 control · nor is a sentence carrying «رضي الله عنهما» handed an āyah',
      (F50.containsFrozenRun('ويجوز الجمع بين الصلاتين للمطر، كما في صحيح مسلم عن ابن عباس رضي الله عنهما.') || {}).kind !== 'quran');
    const hadithFramed = answerWith(MATN);
    const niy = await T50.applyTakhrij(hadithFramed, { env: ON, lookup: lookupOf({ [MATN]: { matn: MATN, subjectIds: ['FC-000645'], atoms: [atomFor(MATN, 'عمر بن الخطاب')] } }) });
    ok('B4B-50 control · a hadith after the same frame is still a target', niy.text !== hadithFramed, JSON.stringify(niy.text));
    const srcF = require('fs').readFileSync(path.join(REPO, 'lib/frozen-text.js'), 'utf8').replace(/\r\n/g, '\n');
    const seamF = '  return lookupQuranRasm(phrase); // [111-b4b-50]\n';
    const mutatedF = srcF.split(seamF).join('  return null;\n');
    ok('MUTANT B4B-50 rasm seam applied', mutatedF !== srcF);
    const tmpF = require('fs').mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-b4b50-mut-'));
    try {
      const fileF = path.join(tmpF, 'frozen-text.mjs');
      require('fs').writeFileSync(fileF, mutatedF.replace(/from\s+(['"])(\.[^'"]*)\1/gu,
        (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/\\/g, '/') + q), 'utf8');
      const cwd = process.cwd();
      process.chdir(REPO);
      try {
        const mod = await import('file:///' + fileF.replace(/\\/g, '/'));
        ok('MUTANT KILLED: without [b4b-50] 4:103 in the model\'s rasm is no āyah again', mod.classifyFrozenPhrase(VERSE) === null);
      } finally { process.chdir(cwd); }
    } finally {
      try { require('fs').rmSync(tmpF, { recursive: true, force: true }); } catch { /* temp only */ }
    }
  }
  // ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  // COMPREHENSIVE 3.4a — «صيام يوم عرفة كصيام ألف يوم» (the owner's note, impermissible report §C1-C3). MEASURED offline on the real
  // library through the real handler: the matn is carried by two ladder GRADER books (ضعيف الجامع 3523, السلسلة الضعيفة 5191) that write
  // no ruling word for this wording, so composeParenthetical returned silence and a Prophetic matn reached the reader bare; and when the
  // quotation opened with «كان يقول:» inside the guillemets no atom carried it at all («كان رسول الله ﷺ يقول:» in the books).
  // ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  console.log('\n--- 3.4a. A MATN THE LADDER\'S GRADER BOOKS HOLD WITH NO RULING WORD IS NOT LEFT BARE ---');
  {
    const ARAFA = 'صيام يوم عرفة كصيام ألف يوم';
    const graders = L.TAKHRIJ_LADDER.filter((row) => row.grader);
    const gBad = graders.filter((row) => {
      const b = L.composeParenthetical([row.ids[0]]);
      return !(b.text === L.NO_RULING && b.sourced === true && b.ruled === false && b.silent === false && b.grade === null);
    });
    ok('3.4a-1 every grader row alone, with no ruling written (' + graders.length + ' rows): «' + 'لم يوقف على حكم' + '», sourced, not ruled, not silent', graders.length >= 4 && gBad.length === 0, JSON.stringify(gBad.map((r) => r.display)));
    ok('3.4a-2 two grader rows together, still no ruling written: the same sentence',
      L.composeParenthetical(['FC-000791', 'FC-002061']).text === L.NO_RULING && L.composeParenthetical(['FC-000791', 'FC-002061'], {}).silent === false);
    // SIBLINGS that must NOT change
    ok('3.4a-3 a SPLIT verdict (written rulings that disagree) is still silence (8c)',
      L.composeParenthetical(['FC-002060', 'FC-000791'], { 'FC-002060': ['صحيح'], 'FC-000791': ['ضعيف'] }).silent === true);
    ok('3.4a-4 a grader that DOES write a ruling still states it', L.composeParenthetical(['FC-000791'], { 'FC-000791': ['ضعيف'] }).grade === 'ضعيف'
      && L.composeParenthetical(['FC-000791'], { 'FC-000791': ['ضعيف'] }).text === L.NOT_RAISED);
    ok('3.4a-5 a book that voices the opposite polarity beside the matn makes it a split: silence',
      L.composeParenthetical(['FC-000791'], { '#voices': ['sound'] }).silent === true);
    ok('3.4a-6 an outlet below the Shaykhayn keeps its name and its suffix; the Shaykhayn stand alone; the empty library is silence',
      L.composeParenthetical(['FC-000760', 'FC-000791']).text === 'البيهقي · ' + L.NO_RULING && L.composeParenthetical(['FC-000645']).text === 'البخاري'
      && L.composeParenthetical([]).silent === true && L.composeParenthetical(['FC-999999']).silent === true);
    // DELIVERED TEXT through the pass: the three forms of the sentence (the saying, the frame before the quote, the verb inside it)
    const atomNoRuling = '36 - " ' + ARAFA + ' ". رواه ابن عدي.';
    const lookupHeld = lookupOf({ [ARAFA]: { matn: ARAFA, subjectIds: ['FC-002061'], atoms: [atomNoRuling] } });
    const forms = [
      'وروت عائشة رضي الله عنها أن النبي ﷺ كان يقول: «' + ARAFA + '».',
      'قال النبي صلى الله عليه وسلم: «' + ARAFA + '» وهذا أصل.',
      'وقد روي أن النبي ﷺ قال: «' + ARAFA + '».',
    ];
    for (const form of forms) {
      const r = await T.applyTakhrij(form, { env: ON, lookup: lookupHeld });
      ok('3.4a-7 delivered: the matn leaves with «(' + L.NO_RULING + ')», its letters untouched: ' + form.slice(0, 24).replace(/[^\x20-\x7e]/g, '?'),
        r.text.includes('«' + ARAFA + '» (' + L.NO_RULING + ')') && !r.problems.includes('TAKHRIJ_SILENT'), JSON.stringify(r.text));
    }
    const silentLookup = lookupOf({ [ARAFA]: { matn: ARAFA, subjectIds: [], atoms: [] } });
    const rs = await T.applyTakhrij(forms[0], { env: ON, lookup: silentLookup });
    ok('3.4a-8 a matn NO ladder book carried at all stays bare and silent (the owner\'s rule of 19 September for a search that found nothing)',
      rs.text === forms[0] && rs.problems.includes('TAKHRIJ_SILENT'), JSON.stringify(rs.text));
    const rsplit = await T.applyTakhrij(forms[0], { env: ON, lookup: lookupOf({ [ARAFA]: { matn: ARAFA, subjectIds: ['FC-002060', 'FC-000791'],
      atoms: ['36 - " ' + ARAFA + ' ". صحيح. رواه ابن عدي.', '3913 - «' + ARAFA + '» . (ضعيف) [حم] عن أنس.'] } }) });
    ok('3.4a-9 a split verdict through the pass stays bare and silent', rsplit.text === forms[0] && rsplit.problems.includes('TAKHRIJ_SILENT'), JSON.stringify(rsplit.text));

    // atomCarriesMatn: a quotation that opens with «كان يقول:» is the saying that follows it
    const SAYING = 'كان يقول: ' + ARAFA;
    const BOOK_WORDING = 'عن عائشة رضي الله عنها قالت: كان رسول الله صلى الله عليه وسلم يقول: ' + ARAFA + ' (1).';
    ok('3.4a-10 «كان يقول: X» is carried by an atom that words the speaker «كان رسول الله ﷺ يقول: X»', T.atomCarriesMatn(BOOK_WORDING, SAYING) === true);
    ok('3.4a-11 ...«يقول: X» alone too', T.atomCarriesMatn(BOOK_WORDING, 'يقول: ' + ARAFA) === true);
    ok('3.4a-12 ...but a DIFFERENT saying is not carried (sibling: Ashura for Arafa)',
      T.atomCarriesMatn('كان رسول الله صلى الله عليه وسلم يقول: صيام يوم عاشوراء كصيام سنة', SAYING) === false);
    ok('3.4a-13 ...nor is a saying too short to anchor once the verb is read off (the full needle is used, as before)',
      T.atomCarriesMatn('كان رسول الله صلى الله عليه وسلم يقول: الحج عرفة', 'كان يقول: الحج عرفة') === false);
    ok('3.4a-14 ...nor a verb in the middle of the quotation (only a LEADING verb is read off)',
      T.atomCarriesMatn('وكان رسول الله صلى الله عليه وسلم يقول: ' + ARAFA, 'ثم كان يقول: ' + ARAFA) === false);
    ok('3.4a-15 ...and a Companion\'s voice in the remainder still refuses the atom (b21)',
      T.atomCarriesMatn(BOOK_WORDING, SAYING + ' ، قال ابن عمر رضي الله عنهما كذا وكذا في هذا الباب') === false);
    ok('3.4a-16 ...and a matn that never opened with the verb is carried exactly as before', T.atomCarriesMatn(BOOK_WORDING, ARAFA) === true);

    // mutants, each applied (checked) and each killed
    const fs = require('fs');
    const crlfFree = (x) => x.replace(/\r\n/g, '\n');
    const mutateModule = async (rel, seam, to, name) => {
      const src = crlfFree(fs.readFileSync(path.join(REPO, rel), 'utf8'));
      ok('3.4a MUTANT ' + name + ' applied (seam found once)', src.split(seam).length === 2);
      const tmpDir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-34a-mut-'));
      try {
        const file = path.join(tmpDir, 'mut.mjs');
        fs.writeFileSync(file, src.split(seam).join(to).replace(/from\s+(['"])(\.[^'"]*)\1/gu,
          (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(path.dirname(path.join(REPO, rel)), spec).replace(/\\/g, '/') + q), 'utf8');
        const cwd = process.cwd();
        process.chdir(REPO);
        try { return await import('file:///' + file.replace(/\\/g, '/') + '?m=' + name); } finally { process.chdir(cwd); }
      } finally { try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* temp only */ } }
    };
    const mLadder = await mutateModule('lib/takhrij-ladder.js', 'if (!written.length && !voices.length) {', 'if (false) {', 'floor');
    ok('3.4a MUTANT KILLED: without the floor a grader-held matn with no ruling is silence again', mLadder.composeParenthetical(['FC-002061']).silent === true && L.composeParenthetical(['FC-002061']).silent === false);
    const mLoose = await mutateModule('lib/takhrij-ladder.js', 'if (!written.length && !voices.length) {', 'if (true) {', 'floor-wide');
    ok('3.4a MUTANT KILLED: a floor that ignores the opposite voices would write «no ruling» over a split verdict', mLoose.composeParenthetical(['FC-000791'], { '#voices': ['sound'] }).silent === false);
    const mTk = await mutateModule('lib/takhrij.js', "const needle = core !== full && core.split(' ').filter(Boolean).length >= MIN_ANCHOR_WORDS ? core : full;", 'const needle = full;', 'verb');
    ok('3.4a MUTANT KILLED: without reading the leading verb off, «كان يقول: X» is carried by no atom', mTk.atomCarriesMatn(BOOK_WORDING, SAYING) === false && T.atomCarriesMatn(BOOK_WORDING, SAYING) === true);
  }
  // ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  // COMPREHENSIVE 3.4c — «لا تتبع النظرة النظرة» shown with no grade (the owner's answer 3). MEASURED through the real handler with the real library: the
  // sentence in « » or “ ” is graded (الضياء في المختارة · حسن); in STRAIGHT double quotes, which is how the answer stood on his screen, it was no_matn:
  // QUOTE_RE knew only the other two. Unquoted sayings are NOT made targets (see the report: the file's §٢-ج scopes the contract to a text quoted verbatim).
  // ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  console.log('\n--- 3.4c. A SAYING IN STRAIGHT QUOTES IS A MATN ---');
  {
    const NAZRA = 'لا تتبع النظرة النظرة';
    const FRAME = 'وقال النبي صلى الله عليه وسلم: ';
    const seen = (text) => T.findMatns(text).map((m) => m.matn);
    ok('3.4c-1 a Prophetic saying in straight quotes is found, its letters exactly', JSON.stringify(seen(FRAME + '"' + NAZRA + '".')) === JSON.stringify([NAZRA]));
    ok('3.4c-2 the guillemets and the curly quotes are found as before',
      seen(FRAME + '«' + NAZRA + '».').length === 1 && seen(FRAME + '“' + NAZRA + '”.').length === 1);
    ok('3.4c-3 the Qur\'an after the Prophetic frame stays no hadith, in straight quotes too', seen(FRAME + '"وأقيموا الصلاة وآتوا الزكاة".').length === 0);
    ok('3.4c-4 no Prophetic frame, no target: «قال الله: "…"» and a scholar\'s quotation in straight quotes are not matns',
      seen('قال الله تعالى: "' + NAZRA + '".').length === 0 && seen('وقال ابن باز رحمه الله: "' + NAZRA + '".').length === 0);
    ok('3.4c-5 an ODD number of straight quotes in the chunk is not guessed at: read as before (no target for the straight ones)',
      seen(FRAME + '"' + NAZRA + '" وهذا "قول.').length === 0 && seen(FRAME + '"' + NAZRA + '" وهذا قول.').length === 1);
    ok('3.4c-6 the answer\'s own two sayings in straight quotes are both found, in order',
      JSON.stringify(seen(FRAME + '"' + NAZRA + '"، وقال ﷺ: "' + MATN + '".')) === JSON.stringify([NAZRA, MATN]));
    ok('3.4c-7 a verse quoted in straight quotes beside the saying does not disturb it (the answer 3 shape)',
      JSON.stringify(seen('قال الله تعالى: "قل للمؤمنين يغضوا من أبصارهم"، ' + FRAME + '"' + NAZRA + '".')) === JSON.stringify([NAZRA]));
    const straight = 'قال الله تعالى: "قل للمؤمنين يغضوا من أبصارهم"، ' + FRAME + '"' + NAZRA + '".';
    const lookupN = lookupOf({ [NAZRA]: { matn: NAZRA, subjectIds: ['FC-000774'], atoms: [atomFor(NAZRA, 'علي')] } });
    const r = await T.applyTakhrij(straight, { env: ON, lookup: lookupN });
    ok('3.4c-8 delivered: the saying in straight quotes leaves with its parentheses, the letters of the matn untouched, the verse left as written',
      r.text.includes(NAZRA + '»') && r.text.includes('(الضياء في المختارة') && r.text.includes('"قل للمؤمنين يغضوا من أبصارهم"') && r.applied === true, JSON.stringify(r.text));
    const rs = await T.applyTakhrij(FRAME + '"' + NAZRA + '" وهذا "قول.', { env: ON, lookup: lookupN });
    ok('3.4c-9 delivered: an odd count of straight quotes leaves the answer exactly as it was', rs.text === FRAME + '"' + NAZRA + '" وهذا "قول.' && rs.applied === false, JSON.stringify(rs.text));
    // the question\'s quotation is not widened: only the answer's matns read straight quotes
    const srcQ = require('fs').readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8');
    ok('3.4c-10 the asked text (askedText) still reads QUOTE_RE, and only findMatns reads the widened expression',
      srcQ.includes("new RegExp(QUOTE_RE.source, 'u')") && srcQ.split('MATN_QUOTE_RE').length === 3);
    // mutant: the straight alternative taken out of the matn expression
    {
      const fsx = require('fs');
      const srcT = fsx.readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8').replace(/\r\n/g, '\n');
      const seam = '|"([^"\\n]{2,900})"/gu;';
      ok('3.4c MUTANT applied (seam found once)', srcT.split(seam).length === 2);
      const tmpDir = fsx.mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-34c-mut-'));
      try {
        const file = path.join(tmpDir, 'mut.mjs');
        fsx.writeFileSync(file, srcT.split(seam).join('/gu;').replace(/from\s+(['"])(\.[^'"]*)\1/gu,
          (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/\\/g, '/') + q), 'utf8');
        const cwd = process.cwd();
        process.chdir(REPO);
        try {
          const mod = await import('file:///' + file.replace(/\\/g, '/') + '?m=34c');
          ok('3.4c MUTANT KILLED: without the straight alternative the saying in straight quotes is no matn again', mod.findMatns(FRAME + '"' + NAZRA + '".').length === 0);
        } finally { process.chdir(cwd); }
      } finally { try { fsx.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* temp only */ } }
    }
  }
  // ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  // COMPREHENSIVE 3.4g — the verse card is as wide as the verses the answer quotes (the owner's note 9: «Al-'Asr shown by its first verse only for quoting three»).
  // MEASURED: the card is the model's <verse surah_num ayah> and nothing on the server compared it with the prose; lib/verse-range.js now widens it (never removes
  // one, writes numbers alone), at the finalizer's last step.
  // ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  console.log('\n--- 3.4g. THE VERSE CARD SHOWS THE VERSES THE ANSWER QUOTES ---');
  {
    const VR = await esm('lib/verse-range.js');
    const FR = await esm('lib/finalize-reader-text.js');
    const tag = (sn, an) => '<verse surah_num="' + sn + '" ayah="' + an + '"></verse>';
    const ASR = 'والعصر إن الإنسان لفي خسر إلا الذين آمنوا وعملوا الصالحات وتواصوا بالحق وتواصوا بالصبر';
    const tagsOf = (t) => [...t.matchAll(/<verse surah_num="(\d+)" ayah="(\d+)"><\/verse>/g)].map((m) => m[1] + ':' + m[2]).join(',');
    const prose = (t) => t.replace(/<verse[^>]*><\/verse>\n?/g, '');
    const a1 = 'قال تعالى: «' + ASR + '».\n' + tag(103, 1) + '\nوهذه السورة تبين خسارة الإنسان.';
    const r1 = VR.widenVerseCards(a1);
    ok('3.4g-1 the owner\'s case: an answer quoting the three verses of Al-Asr with a card for verse 1 gets one card per verse, 1 to 3, the prose untouched',
      tagsOf(r1.text) === '103:1,103:2,103:3' && prose(r1.text) === prose(a1) && JSON.stringify(r1.widened) === JSON.stringify([{ surah: 103, from: 1, to: 3 }]), tagsOf(r1.text));
    ok('3.4g-2 a card for verse 2 is widened to the verses quoted from it on (2-3); the one-word verse 1 is below the matcher\'s floor and is anchored by the model\'s own card only',
      tagsOf(VR.widenVerseCards('قال تعالى: «' + ASR + '».\n' + tag(103, 2)).text) === '103:2,103:3');
    ok('3.4g-3 nothing to do: one card per verse already; a range in ONE tag is split (the client reads the first number only); idempotent',
      VR.widenVerseCards('قال تعالى: «' + ASR + '».\n' + tag(103, 1) + '\n' + tag(103, 2) + '\n' + tag(103, 3)).widened.length === 0
      && tagsOf(VR.widenVerseCards('قال تعالى: «' + ASR + '».\n<verse surah_num="103" ayah="1-3"></verse>').text) === '103:1,103:2,103:3'
      && VR.widenVerseCards(r1.text).text === r1.text);
    ok('3.4g-4 a card is a whole verse: a sentence of a long verse (5:2) or part of 24:30 leaves its single card as it was',
      VR.widenVerseCards('قال تعالى: «وتعاونوا على البر والتقوى ولا تعاونوا على الإثم والعدوان».\n' + tag(5, 2)).widened.length === 0
      && tagsOf(VR.widenVerseCards('قال تعالى: «قل للمؤمنين يغضوا من أبصارهم».\n' + tag(24, 30)).text) === '24:30');
    ok('3.4g-5 no prose quotation, a quotation of ANOTHER surah, a surah named instead of numbered, or no card: the text is returned as it came',
      VR.widenVerseCards('وقد ورد في ذلك آية.\n' + tag(103, 1)).widened.length === 0
      && tagsOf(VR.widenVerseCards('قال تعالى: «' + ASR + '».\n' + tag(24, 30)).text) === '24:30'
      && VR.widenVerseCards('قال تعالى: «' + ASR + '».\n<verse surah="العصر" ayah="1"></verse>').widened.length === 0
      && VR.widenVerseCards('قال تعالى: «' + ASR + '».').text === 'قال تعالى: «' + ASR + '».');
    ok('3.4g-6 what is written is numbers alone: every tag it makes is exactly <verse surah_num="N" ayah="N"></verse>, with no Arabic in it',
      [...r1.text.matchAll(/<verse[^>]*>[\s\S]*?<\/verse>/g)].every((m) => /^<verse surah_num="\d+" ayah="\d+"><\/verse>$/.test(m[0])));
    ok('3.4g-7 a range wider than ' + VR.MAX_VERSES + ' verses is left as the model wrote it',
      VR.widenVerseCards('قال تعالى: «' + ASR + '».\n' + tag(103, 1) + '\n' + tag(103, 40)).widened.length === 0);
    // through the real finalizer, the last step of the seat
    const fin = FR.finalizeReaderText({ text: a1, kind: 'answer', sources: [] });
    const finPlain = FR.finalizeReaderText({ text: 'الصلاة خمس مرات في اليوم والليلة، وهذا مما أجمع عليه المسلمون في كل زمان.', kind: 'answer', sources: [] });
    ok('3.4g-8 the finalizer delivers the three cards and marks the text replaced; an answer with no verse card leaves byte for byte as before',
      fin.ok === true && tagsOf(fin.text) === '103:1,103:2,103:3' && fin.replaced === true && prose(fin.text) === prose(a1)
      && finPlain.ok === true && finPlain.replaced === false && finPlain.text === 'الصلاة خمس مرات في اليوم والليلة، وهذا مما أجمع عليه المسلمون في كل زمان.', tagsOf(fin.text));
    ok('3.4g-9 letter integrity: the Qur\'an text and every Arabic letter of the prose are byte-identical before and after (only card tags differ)', prose(fin.text) === prose(a1) && fin.text.includes(ASR));
    // mutants of lib/verse-range.js (a temp copy beside it)
    {
      const fsx = require('fs');
      const srcV = fsx.readFileSync(path.join(REPO, 'lib/verse-range.js'), 'utf8');
      const mutV = async (name, from, to) => {
        ok('3.4g MUTANT ' + name + ' applied (seam found once)', srcV.split(from).length === 2);
        const tmp = path.join(REPO, 'lib', '.mut-verse-range-' + name + '.mjs');
        fsx.writeFileSync(tmp, srcV.split(from).join(to));
        try { return await import(require('url').pathToFileURL(tmp).href + '?m=' + name); } finally { /* removed below */ }
      };
      const tmps = [];
      try {
        const m1 = await mutV('anchors-only', 'const hi = Math.max(...quoted, ...own.map((t) => t.to));', 'const hi = Math.max(...own.map((t) => t.to));');
        tmps.push('anchors-only');
        ok('3.4g MUTANT KILLED: a normaliser that does not read the quoted verses leaves the card at verse 1', tagsOf(m1.widenVerseCards(a1).text) === '103:1');
        const m2 = await mutV('any-surah', 'if (s === surah) quoted.push(a);', 'quoted.push(a);');
        tmps.push('any-surah');
        const OTHER_SURAH = 'قال تعالى: «لم يلد ولم يولد».\n' + tag(103, 1);
        ok('3.4g MUTANT KILLED: without the surah filter a quotation of Al-Ikhlas (112:3) widens a card of Al-Asr (103:1) to 103:1-3, and the real code does not',
          tagsOf(m2.widenVerseCards(OTHER_SURAH).text) === '103:1,103:2,103:3' && tagsOf(VR.widenVerseCards(OTHER_SURAH).text) === '103:1');
        const m3 = await mutV('no-cap', 'if (hi - lo + 1 > MAX_VERSES) continue;', '');
        tmps.push('no-cap');
        ok('3.4g MUTANT KILLED: without the cap a verse-1 and verse-40 pair is stretched over forty cards', m3.widenVerseCards('قال تعالى: «' + ASR + '».\n' + tag(103, 1) + '\n' + tag(103, 40)).widened.length === 1);
      } finally { for (const n of tmps) { try { fsx.rmSync(path.join(REPO, 'lib', '.mut-verse-range-' + n + '.mjs'), { force: true }); } catch { /* nothing to clean */ } } }
    }
  }
  // ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  // COMPREHENSIVE 3.4h — an answer that opens on a dangling «و» (the owner's answer 9 began «والجمهور يرون…» as if its beginning had fallen).
  // MEASURED on the real handler: a first unit held by the before-writing holder, or a first sentence lifted by the finalizer's takhrij lock, and the next sentence
  // stands as the opening with the conjunction of the one the reader never saw. lib/opening-conjunction.js takes that one letter off; no line is written instead.
  // ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  console.log('\n--- 3.4h. NO ANSWER OPENS ON A «و» LEFT BY A REMOVED UNIT ---');
  {
    const OC = await esm('lib/opening-conjunction.js');
    const FR = await esm('lib/finalize-reader-text.js');
    const st = (t, o) => OC.stripOpeningConjunction(t, o);
    const head = (t, o) => st(t, o).text;
    const REMOVED = { afterRemoval: true };
    ok('3.4h-1 «و» + the article goes: the owner\'s «والجمهور يرون…», «والمالكية», «واليوم», with a vowel mark too («وَالْجُمْهُورُ»)',
      head('والجمهور يرون أن الحديث على ظاهره وعمومه.', REMOVED) === 'الجمهور يرون أن الحديث على ظاهره وعمومه.' && head('والمالكية يقولون ذلك.', REMOVED).startsWith('المالكية')
      && head('واليوم نتكلم عن الصلاة.', REMOVED).startsWith('اليوم') && head('وَالْجُمْهُورُ يَرَوْنَ ذلك.', REMOVED) === 'الْجُمْهُورُ يَرَوْنَ ذلك.');
    ok('3.4h-2 «و» + a function word or demonstrative goes: «وقد», «وهذا», «وكذلك», «ولهذا», «ومعناه», «ومن», «وإن»',
      ['وقد روى', 'وهذا الحديث', 'وكذلك قال', 'ولهذا قال', 'ومعناه أن', 'ومن فعل', 'وإن كان'].every((t) => st(t, REMOVED).stripped === true && st(t, REMOVED).text === t.slice(1)));
    ok('3.4h-3 any other word goes too once the head was removed («وصيام يوم عرفة…»); with nothing removed NOTHING is touched, not «والجمهور…», not «وهذا…»: clean text leaves byte for byte',
      head('وصيام يوم عرفة يكفر السنة التي قبله.', REMOVED).startsWith('صيام')
      && ['وصيام يوم عرفة يكفر السنة التي قبله.', 'والجمهور يرون ذلك.', 'وهذا الحديث متفق عليه.', 'وقد روى البخاري.'].every((t) => head(t) === t && head(t, { afterRemoval: false }) === t));
    ok('3.4h-4 a root that begins with «و» is never broken, even after a removal: «وقت صلاة الظهر», «وجب على المسلم», «وضوء», «وعد الله»',
      ['وقت صلاة الظهر إذا زالت.', 'وجب على المسلم أن يصلي.', 'وضوء المرأة كوضوء الرجل.', 'وعد الله المؤمنين خيرا.'].every((t) => head(t, REMOVED) === t));
    ok('3.4h-5 «والد» (a father), «والدة», «والدين» (parents, or «and the religion»: doubt is not a strip), «والي» are words, not a conjunction + article',
      ['والد الإنسان له حق.', 'والدة المرء أحق بصحبته.', 'والدين فرض على كل مسلم.', 'والي المدينة أمر بذلك.'].every((t) => head(t, REMOVED) === t));
    ok('3.4h-6 only the first plain word is read: a heading, a card tag, a verse or an ordinary opening is left alone, and the letters after the «و» are never touched',
      head('## نص الفتوى\nوالجمهور', REMOVED) === '## نص الفتوى\nوالجمهور' && head('<verse surah_num="1" ayah="1"></verse> والجمهور', REMOVED) === '<verse surah_num="1" ayah="1"></verse> والجمهور'
      && head('الصلاة خمس مرات.', REMOVED) === 'الصلاة خمس مرات.' && head('', REMOVED) === '' && head(null, REMOVED) === ''
      && st('  والجمهور يرون ذلك.', REMOVED).text === '  الجمهور يرون ذلك.');
    // the finalizer's seat: the first sentence is lifted by the takhrij lock, the next opens the answer
    const lifted = 'روى البخاري أن النبي ﷺ قال: «إنما الأعمال بالنيات». ومعناه أن صحة العمل مرتبطة بالنية.';
    const f1 = FR.finalizeReaderText({ text: lifted, kind: 'answer', sources: [] });
    ok('3.4h-7 the finalizer: when the lock lifts the first sentence the answer opens on the next one WITHOUT its «و», and no line takes the lifted sentence\'s place',
      f1.ok === true && f1.text === 'معناه أن صحة العمل مرتبطة بالنية.' && f1.problems.includes('UNSUPPORTED_TAKHRIJ'), JSON.stringify(f1.text));
    const f2 = FR.finalizeReaderText({ text: 'والجمهور يرون أن الحديث على ظاهره وعمومه.', kind: 'answer', sources: [] });
    const f3 = FR.finalizeReaderText({ text: 'الجمهور يرون أن الحديث على ظاهره وعمومه، وهذا هو المشهور.', kind: 'answer', sources: [] });
    ok('3.4h-8 nothing lifted, nothing touched: an answer that opens «والجمهور…» with nothing taken out of it, and one with a «و» only in its middle, are returned byte for byte',
      f2.text === 'والجمهور يرون أن الحديث على ظاهره وعمومه.' && f2.replaced === false && f3.text === 'الجمهور يرون أن الحديث على ظاهره وعمومه، وهذا هو المشهور.' && f3.replaced === false);
    // FIX5D F-D3 (2026-11-09; DIAG5 D3, preview Q6): after a removal, a dangling أيضا / كذلك as the second or third word of the
    // opening goes (stripDanglingAlso, applied after stripOpeningConjunction); as the first word only behind the conjunction just taken off.
    // The S1 sentence is the EXT report's question 6; the fifth-word sentence is SYNTHETIC.
    const sdaD3 = typeof OC.stripDanglingAlso === 'function' ? OC.stripDanglingAlso : (t) => ({ text: String(t == null ? '' : t), stripped: false }); // identity on a HEAD without it (the RED run)
    const chainD3 = (t, o) => { const c = st(t, o); return sdaD3(c.text, { ...o, wawStripped: c.stripped }).text; };
    ok('F-D3c the preview Q6 sentence after a removal: the third word أيضا goes with its space, nothing else changes', chainD3("ابن باز أيضا أفتى بأن الأضحية سنة وليست بواجبة.", REMOVED) === "ابن باز أفتى بأن الأضحية سنة وليست بواجبة.", JSON.stringify(chainD3("ابن باز أيضا أفتى بأن الأضحية سنة وليست بواجبة.", REMOVED)));
    ok('F-D3d the tanween spelling goes the same way', chainD3("ابن باز أيضًا أفتى بأن الأضحية سنة وليست بواجبة.", REMOVED) === "ابن باز أفتى بأن الأضحية سنة وليست بواجبة.", JSON.stringify(chainD3("ابن باز أيضًا أفتى بأن الأضحية سنة وليست بواجبة.", REMOVED)));
    ok('F-D3e وكذلك as the first released unit after a hold: the conjunction strip, then كذلك gone', chainD3("وكذلك أفتى ابن باز بأن الأضحية سنة وليست بواجبة.", REMOVED) === "أفتى ابن باز بأن الأضحية سنة وليست بواجبة.", JSON.stringify(chainD3("وكذلك أفتى ابن باز بأن الأضحية سنة وليست بواجبة.", REMOVED)));
    ok('F-D3f nothing removed before it: both sentences byte for byte', chainD3("ابن باز أيضا أفتى بأن الأضحية سنة وليست بواجبة.", {}) === "ابن باز أيضا أفتى بأن الأضحية سنة وليست بواجبة." && chainD3("وكذلك أفتى ابن باز بأن الأضحية سنة وليست بواجبة.", {}) === "وكذلك أفتى ابن باز بأن الأضحية سنة وليست بواجبة.");
    ok('F-D3g unchanged after a removal: the word as the fifth word (SYNTHETIC), followed by a comma, كذلك first with no conjunction taken off, and a heading first',
      chainD3("الأضحية سنة وليست بواجبة أيضا عند ابن باز.", REMOVED) === "الأضحية سنة وليست بواجبة أيضا عند ابن باز." && chainD3("ابن باز أيضا، أفتى بأن الأضحية سنة وليست بواجبة.", REMOVED) === "ابن باز أيضا، أفتى بأن الأضحية سنة وليست بواجبة."
      && chainD3("كذلك أفتى ابن باز بأن الأضحية سنة وليست بواجبة.", REMOVED) === "كذلك أفتى ابن باز بأن الأضحية سنة وليست بواجبة." && chainD3("## الأضحية\nابن باز أيضا أفتى بأن الأضحية سنة وليست بواجبة.", REMOVED) === "## الأضحية\nابن باز أيضا أفتى بأن الأضحية سنة وليست بواجبة.");
    // mutants of lib/opening-conjunction.js (a temp copy beside it)
    {
      const fsx = require('fs');
      const srcO = fsx.readFileSync(path.join(REPO, 'lib/opening-conjunction.js'), 'utf8');
      const tmps = [];
      const mutO = async (name, from, to) => {
        ok('3.4h MUTANT ' + name + ' applied (seam found once)', srcO.split(from).length === 2);
        const tmp = path.join(REPO, 'lib', '.mut-opening-conjunction-' + name + '.mjs');
        fsx.writeFileSync(tmp, srcO.split(from).join(to));
        tmps.push(tmp);
        return import(require('url').pathToFileURL(tmp).href + '?m=' + name);
      };
      try {
        const m1 = await mutO('never', "  if (!strip) return { text: value, stripped: false };", "  if (true) return { text: value, stripped: false };");
        ok('3.4h MUTANT KILLED: a helper that never strips leaves «والجمهور» at the head', m1.stripOpeningConjunction('والجمهور يرون ذلك.').text.startsWith('وال'));
        const m2 = await mutO('roots', "!WAW_ROOTS.has(whole) && ", "");
        ok('3.4h MUTANT KILLED: without the roots list «وضوء المرأة» loses its first letter after a removal', m2.stripOpeningConjunction('وضوء المرأة كوضوء الرجل.', { afterRemoval: true }).text.startsWith('ضوء'));
        const m3 = await mutO('ambiguous', "strip = bare.length >= 4 && !WORDS_WITH_WAW_AL.test(bare);", "strip = bare.length >= 4;");
        ok('3.4h MUTANT KILLED: without the exception «والدين» (the parents) is cut to «الدين» after a removal', m3.stripOpeningConjunction('والدين فرض على كل مسلم.', REMOVED).text.startsWith('الدين'));
        const m4 = await mutO('unconditional', "  if (opts.afterRemoval !== true) return { text: value, stripped: false };\n", "");
        ok('3.4h MUTANT KILLED: without the removal condition clean text («والجمهور…») is cut where nothing was lifted, and the finalizer would no longer return it byte for byte', m4.stripOpeningConjunction('والجمهور يرون ذلك.').text.startsWith('الجمهور'));
      } finally { for (const t of tmps) { try { fsx.rmSync(t, { force: true }); } catch { /* nothing to clean */ } } }
    }
  }
  // ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  // COMPREHENSIVE 8-د, row 58 — «سؤالُ درجةٍ يقتبسُ المتنَ والجوابُ لا يقتبسُه ⟸ لا رأس». MEASURED through the real handler: the answer quoted no matn, the pass
  // returned no_matn and wrote no head, though the question quoted the hadith and asked its grade; the same answer quoting it got b27's head.
  // ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  console.log('\n--- 8-د row 58. THE HEAD IS TAKEN FROM THE QUESTION WHEN THE ANSWER QUOTES NOTHING ---');
  {
    const T58 = await esm('lib/takhrij.js');
    const WATAN = 'حب الوطن من الإيمان';
    const TUHUR = 'الطهور شطر الإيمان';
    const NAZAFA = 'النظافة من الإيمان';
    const table = {
      [WATAN]: { matn: WATAN, subjectIds: ['FC-002061'], atoms: ['36 - " ' + WATAN + ' ". موضوع.'] },
      [TUHUR]: { matn: TUHUR, subjectIds: ['FC-000648'], atoms: [atomFor(TUHUR, 'أبي مالك الأشعري')] },
    };
    const lib = lookupOf(table);
    const run = async (answer, question, lookup = lib) => T58.applyTakhrij(answer, { env: ON, question, lookup });
    const PLAIN = 'هذا الحديث ضعيف عند كثير من أهل العلم، ومعناه صحيح.';
    const w1 = await run(PLAIN, 'ما صحة حديث «' + WATAN + '»؟');
    ok('R58-1 the question quotes a hadith the library rules weak, the answer quotes nothing: the answer opens with the grader\'s head for the asked text, the answer itself untouched',
      w1.text === 'الحديث لا يثبت مرفوعا إلى النبي صلى الله عليه وسلم، والحكم عليه في السلسلة الضعيفة: موضوع.\n\n' + PLAIN && w1.applied === true && w1.reason === 'no_matn', JSON.stringify(w1.text));
    const w2 = await run(PLAIN, 'من رواه «' + TUHUR + '»؟');
    ok('R58-2 a text a ladder book carries: its source', w2.text.startsWith('تخريج الحديث: مسلم.\n\n') && w2.text.endsWith(PLAIN), JSON.stringify(w2.text));
    const w3 = await run(PLAIN, 'ما درجة حديث «' + NAZAFA + '»؟');
    ok('R58-3 a text no ladder book carries: «not this wording» and never a denial', w3.text === T58.GRADING_HEAD_LAFZ_NOT_PROVED + '\n\n' + PLAIN
      && !/لا أصل له|موضوع|لا يثبت/u.test(T58.GRADING_HEAD_LAFZ_NOT_PROVED), JSON.stringify(w3.text));
    // controls: nothing to say, nothing written
    ok('R58-4 controls: a question that quotes but asks no grade or source; one that asks the grade and quotes nothing; no lookup at all: the answer returns byte for byte',
      (await run(PLAIN, 'اشرح لي حديث «' + TUHUR + '»')).text === PLAIN && (await run(PLAIN, 'ما درجة حديث النظافة من الإيمان؟')).text === PLAIN
      && (await T58.applyTakhrij(PLAIN, { env: ON, question: 'ما صحة حديث «' + WATAN + '»؟' })).text === PLAIN);
    const failing = lookupOf({ [WATAN]: { matn: WATAN, subjectIds: [], atoms: [], failure: { status: '503', error: 'lib_http_503' } } });
    ok('R58-5 a library call that FAILED is not a search that found nothing: no head, the answer as it came', (await run(PLAIN, 'ما صحة حديث «' + WATAN + '»؟', failing)).text === PLAIN);
    ok('R58-6 an answer that DOES quote a matn keeps b27\'s path (the head from its entries), unchanged by this branch',
      (await run('قال رسول الله صلى الله عليه وسلم: «' + TUHUR + '».', 'حديث «' + TUHUR + '» من رواه؟')).text.startsWith('تخريج الحديث: مسلم.\n\n'));
    {
      const fsx = require('fs');
      const srcT = fsx.readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8').replace(/\r\n/g, '\n');
      // MOVED BY FIX 48 item 6: the row-58 branch is the function gradingHeadForQuestion now (applyTakhrij calls it at its no_matn exit); the mutant switches it off there.
      const seam = "  if (!(asked && asksGradeOrSource(input.question) && typeof input.lookup === 'function')) return null;";
      ok('R58 MUTANT applied (seam found once)', srcT.split(seam).length === 2);
      const tmpDir = fsx.mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-r58-mut-'));
      try {
        const file = path.join(tmpDir, 'mut.mjs');
        fsx.writeFileSync(file, srcT.split(seam).join("  if (true) return null;").replace(/from\s+(['"])(\.[^'"]*)\1/gu,
          (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/\\/g, '/') + q), 'utf8');
        const cwd = process.cwd();
        process.chdir(REPO);
        try {
          const mod = await import('file:///' + file.replace(/\\/g, '/') + '?m=r58');
          ok('R58 MUTANT KILLED: without the branch the answer that quotes nothing is left with no head again', (await mod.applyTakhrij(PLAIN, { env: ON, question: 'ما صحة حديث «' + WATAN + '»؟', lookup: lib })).text === PLAIN);
        } finally { process.chdir(cwd); }
      } finally { try { fsx.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* temp only */ } }
    }
  }
  // ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  // COMPREHENSIVE 8-د, row 69 — «المرساةُ تُثبِتُ قوسًا بذرّةٍ لا تحملُ المتن: ترجمةُ بابٍ · كلامُ مصنّفٍ · قولُ راوٍ». MEASURED through the real runnerLookup: an atom that
  // holds the words as a commentator's sentence («قال المصنف رحمه الله: ومعنى …») wrote «(البخاري)». A commentator's voice and a gloss are no narration; a Companion's or
  // a narrator's frame is NOT refused (measured on 108 real matns: refusing it lost true brackets), and that limit is pinned below.
  // ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  console.log('\n--- FIX48-6. THE HEAD OF A GRADE QUESTION IS A FUNCTION OF ITS OWN ---');
  {
    const T6 = await esm('lib/takhrij.js');
    const WATAN6 = 'حب الوطن من الإيمان';
    const TUHUR6 = 'الطهور شطر الإيمان';
    const lib6 = lookupOf({
      [WATAN6]: { matn: WATAN6, subjectIds: ['FC-002061'], atoms: ['36 - " ' + WATAN6 + ' ". موضوع.'] },
      [TUHUR6]: { matn: TUHUR6, subjectIds: ['FC-000648'], atoms: [atomFor(TUHUR6, 'أبي مالك الأشعري')] },
    });
    const head6 = (question, lookup = lib6, env = ON) => T6.gradingHeadForQuestion({ env, question, lookup });
    const Q6a = 'ما صحة حديث «' + WATAN6 + '»؟';
    const h1 = await head6(Q6a);
    const viaPass = await T6.applyTakhrij('هذا الحديث ضعيف عند كثير من أهل العلم.', { env: ON, question: Q6a, lookup: lib6 });
    ok('FIX48-6 the function gives the head the no_matn exit wrote (row 58), byte for byte: the same string, and the exit is built on it',
      !!h1 && h1.head === 'الحديث لا يثبت مرفوعا إلى النبي صلى الله عليه وسلم، والحكم عليه في السلسلة الضعيفة: موضوع.' && viaPass.gradingHead === h1.head
      && viaPass.text === h1.head + '\n\nهذا الحديث ضعيف عند كثير من أهل العلم.', JSON.stringify(h1));
    ok('FIX48-6 a text no ladder book carries: «لم تُثبت المكتبة هذا اللفظ…» and never a denial', (await head6('ما درجة حديث «النظافة من الإيمان»؟')).head === T6.GRADING_HEAD_LAFZ_NOT_PROVED);
    ok('FIX48-6 a ladder source: «تخريج الحديث: مسلم.»', (await head6('من رواه «' + TUHUR6 + '»؟')).head === 'تخريج الحديث: مسلم.');
    ok('FIX48-6 no head, and no cost, where none applies: a question asking no grade, one quoting nothing, no lookup, the pass off',
      (await head6('اشرح لي حديث «' + TUHUR6 + '»')) === null && (await head6('ما درجة حديث النظافة من الإيمان؟')) === null
      && (await T6.gradingHeadForQuestion({ env: ON, question: Q6a })) === null && (await head6(Q6a, lib6, { TAKHRIJ_V1: 'off' })) === null
      && T6.asksGradeOfQuotedText(Q6a) === true && T6.asksGradeOfQuotedText('اشرح لي حديث «' + TUHUR6 + '»') === false && T6.asksGradeOfQuotedText('ما درجة حديث النظافة من الإيمان؟') === false);
    ok('FIX48-6 a library call that FAILED is not a search that found nothing: no head',
      (await head6(Q6a, lookupOf({ [WATAN6]: { matn: WATAN6, subjectIds: [], atoms: [], failure: { status: '503', error: 'lib_http_503' } } }))) === null);
  }
  console.log('\n--- 8-د row 69. A COMMENTATOR\'S SENTENCE AND A GLOSS ARE NO NARRATION ---');
  {
    const T69 = await esm('lib/takhrij.js');
    const MATN69 = 'إنما الأعمال بالنيات وإنما لكل امرئ ما نوى';
    const writes = async (atom, id = 'FC-000645') => {
      const runTool = async () => ({ added: [{ subjectId: id, text: atom }], text: '' });
      const lookup = T69.runnerLookup(runTool, { table: {}, degraded: [], spend: [], libFlagValue: 'on', libToken: 'x' });
      return (await T69.applyTakhrij('قال النبي صلى الله عليه وسلم: «' + MATN69 + '».', { env: ON, lookup })).text.includes('(البخاري)');
    };
    const REAL = 'حدثنا سفيان عن عمر رضي الله عنه قال: قال رسول الله صلى الله عليه وسلم: «' + MATN69 + '»';
    ok('R69-1 a real narration still writes its book', (await writes(REAL)) === true);
    ok('R69-2 a commentator\'s sentence holding the words writes nothing: «قال المصنف رحمه الله: ومعنى …», «قال الشارح …», «قال الحافظ ابن حجر …», «قال الإمام النووي …»',
      (await writes('قال المصنف رحمه الله: ومعنى ' + MATN69 + ' أن العمل لا يصح بلا نية')) === false
      && (await writes('قال الشارح: ' + MATN69 + ' أصل في الباب')) === false
      && (await writes('قال الحافظ ابن حجر: ' + MATN69 + ' أي لا عمل إلا بنية')) === false
      && (await writes('قال الإمام النووي: ' + MATN69 + ' هذا الحديث أحد أصول الإسلام')) === false);
    ok('R69-3 a gloss writes nothing: «ومعنى …», «ويعني …» straight before the words', (await writes('باب النية، ومعنى ' + MATN69 + ' أن الأعمال تتبع المقاصد')) === false
      && (await writes('هذا الباب، ويعني ' + MATN69 + ' أن النية شرط')) === false);
    ok('R69-4 a chapter title (already refused) still writes nothing', (await writes('باب قول النبي ﷺ: «' + MATN69 + '»')) === false);
    ok('R69-5 controls: a dialogue («قال متى الساعة قال …»), a Companion relaying with the Prophet\'s frame, a grader\'s entry and a divine saying are carriers as before',
      (await writes('قال: متى الساعة؟ قال: «' + MATN69 + '»')) === true
      && (await writes('قال أبو هريرة: سمعت رسول الله صلى الله عليه وسلم يقول: ' + MATN69)) === true
      && (await writes('3913 - «' + MATN69 + '» . (صحيح) [حم م] عن عمر.')) === true
      && (await writes('قال الله تعالى: ' + MATN69)) === true);
    ok('R69-6 THE LIMIT, stated: a Companion\'s or narrator\'s own «قال X:» is NOT refused (a Companion relays the Prophet\'s words in that frame; refusing it lost true brackets on real matns)',
      (await writes('قال عمر رضي الله عنه: ' + MATN69)) === true && (await writes('قال يحيى بن سعيد: ' + MATN69 + ' وهذا أصل')) === true);
    ok('R69-7 one occurrence in a real narration is enough: the same atom quoting the matn in a gloss first and in the narration after still carries it',
      (await writes('قال الشارح: ومعنى ' + MATN69 + ' واضح. ' + REAL)) === true);
    {
      const fsx = require('fs');
      const srcT = fsx.readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8').replace(/\r\n/g, '\n');
      const seam = 'return COMMENTATOR_BEFORE_RE.test(before) || GLOSS_BEFORE_RE.test(before);';
      ok('R69 MUTANT applied (seam found once)', srcT.split(seam).length === 2);
      const tmpDir = fsx.mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-r69-mut-'));
      try {
        const file = path.join(tmpDir, 'mut.mjs');
        fsx.writeFileSync(file, srcT.split(seam).join('return false;').replace(/from\s+(['"])(\.[^'"]*)\1/gu,
          (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/\\/g, '/') + q), 'utf8');
        const cwd = process.cwd();
        process.chdir(REPO);
        try {
          const mod = await import('file:///' + file.replace(/\\/g, '/') + '?m=r69');
          ok('R69 MUTANT KILLED: without the rule a commentator\'s sentence carries the matn again',
            mod.atomCarriesMatn('قال المصنف رحمه الله: ومعنى ' + MATN69 + ' أن العمل لا يصح بلا نية', MATN69) === true && T69.atomCarriesMatn('قال المصنف رحمه الله: ومعنى ' + MATN69 + ' أن العمل لا يصح بلا نية', MATN69) === false);
        } finally { process.chdir(cwd); }
      } finally { try { fsx.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* temp only */ } }
    }
  }
  // ─────────────────────────────────────────────────────────────────────────────────────
  // ORDER 50 item 4 — «(لم يوقف على حكم)» ON A HADITH THAT IS IN صحيح مسلم (the owner's decision 12). MEASURED through the real pass and the local library twin on the 3 Oct preview's answer 10:
  //   * why it was a target: it is a `<hadith narrator="عائشة">` card the writer wrote (kind 'card'), and every card is read — a Companion's «كان يصيبنا ذلك فنؤمر…» is in the Prophet's time and is his hukm;
  //   * what the ladder found: نصب الراية (FC-001994), a grader, only — so «(لم يوقف على حكم)» and no book;
  //   * why not Muslim: the library cuts every hit at 1200 characters unless asked for more, the row was clipped again at the passage size, and Muslim's atom for hadith 335 (1369 characters) holds the sentence
  //     after them. With the whole atom asked for and read, the same pass writes «(مسلم)».
  // The decision: no «(لم يوقف على حكم)» while a narrating book carries the text; the book is written as for any matn that was found.
  // ─────────────────────────────────────────────────────────────────────────────────────
  console.log('\n--- ORDER 50 item 4. THE TAKHRIJ LOOKUP ASKS FOR, AND READS, THE WHOLE ATOM ---');
  {
    const T4 = await esm('lib/takhrij.js');
    const CONTRACT4 = await esm('lib/lib-contract.js');
    const MATN4 = 'كان يصيبنا ذلك فنؤمر بقضاء الصوم ولا نؤمر بقضاء الصلاة';
    const PAD4 = 'حدثنا فلان عن فلان عن معاذة قالت سألت عائشة فقلت ما بال الحائض تقضي الصوم ولا تقضي الصلاة فقالت '.repeat(14); // > 1200 characters before the sentence
    const FULL4 = PAD4 + 'أحرورية أنت؟ قلت: لست بحرورية ولكني أسأل. قالت: ' + MATN4 + '، قال: فنؤمر بقضاء الصوم.';
    const CLIPPED4 = FULL4.slice(0, 1200);
    const GRADER4 = 'حديث عائشة: ' + MATN4 + ' رواه مسلم وأبو داود والترمذي.';
    ok('ORDER50-4 the fixture is what it says: the sentence stands beyond the first 1200 characters of the atom, and the clipped copy does not carry it',
      FULL4.length > 1300 && FULL4.indexOf(MATN4) > 1200 && !T4.atomCarriesMatn(CLIPPED4, MATN4) && T4.atomCarriesMatn(FULL4, MATN4));
    const seenCtx4 = [];
    const runTool4 = (rowsOf) => async (name, input, ctx) => { seenCtx4.push(ctx); return { text: '', calls: 1, added: rowsOf(ctx) }; };
    // a runner that behaves like the real one: the row's text is the clipped passage; the whole atom is beside it only when asked for
    const realLike4 = (ctx) => [
      { subjectId: 'FC-001994', text: GRADER4 },
      { subjectId: 'FC-000648', text: CLIPPED4, ...(ctx.keepFullText === true ? { fullText: FULL4 } : {}) },
    ];
    const card4 = 'وقد دل عليه ما ثبت عن عائشة رضي الله عنها فقالت:\n<hadith narrator="عائشة">' + MATN4 + '</hadith>';
    const ctx4 = { libFlagValue: 'on', libToken: 'fixture', table: null };
    const out4 = await T4.applyTakhrij(card4, { env: ON, lookup: T4.runnerLookup(runTool4(realLike4), ctx4) });
    ok('ORDER50-4 the card is written «(مسلم)» (the whole atom carries it), never «(لم يوقف على حكم)»', out4.text.includes('«' + MATN4 + '» (مسلم)') && !out4.text.includes('لم يوقف على حكم'), JSON.stringify(out4.text));
    ok('ORDER50-4 the lookup asks for the whole atom: the ceiling the service allows, and the row\'s whole text beside the clipped one',
      seenCtx4.length > 0 && seenCtx4.every((c) => c.maxCharsPerHit === CONTRACT4.LIB_MAX_CHARS_PER_HIT_CEILING && c.keepFullText === true), JSON.stringify(seenCtx4.map((c) => [c.maxCharsPerHit, c.keepFullText])));
    ok('ORDER50-4 the atoms handed to the pass are the whole text where a row has one',
      (await T4.runnerLookup(runTool4(realLike4), ctx4)([MATN4]))[0].atoms.some((a) => a === FULL4));
    const graderOnly4 = await T4.applyTakhrij(card4, { env: ON, lookup: T4.runnerLookup(runTool4(() => [{ subjectId: 'FC-001994', text: GRADER4 }]), ctx4) });
    ok('ORDER50-4 control: where only a grader carries the text the sentence is written as it was («(لم يوقف على حكم)»)', graderOnly4.text.includes('«' + MATN4 + '» (لم يوقف على حكم)'), JSON.stringify(graderOnly4.text));
    const plain4 = await T4.runnerLookup(runTool4(() => [{ subjectId: 'FC-000645', text: atomFor(MATN, 'عمر بن الخطاب') }]), ctx4)([MATN]);
    ok('ORDER50-4 control: a row with no whole-text field (every row before this order) is read from its text, as before', plain4[0].atoms[0].includes(MATN));
    const both4 = await T4.applyTakhrij('قال النبي صلى الله عليه وسلم: «' + MATN + '» وهذا أصل.', { env: ON,
      lookup: T4.runnerLookup(runTool4(() => [{ subjectId: 'FC-000645', text: atomFor(MATN, 'عمر بن الخطاب') }, { subjectId: 'FC-000648', text: atomFor(MATN, 'عمر بن الخطاب') }]), ctx4) });
    ok('ORDER50-4 control: two narrating books on short atoms still write «(متفق عليه)»', both4.text.includes('(متفق عليه)'), JSON.stringify(both4.text));
    {
      const fsx = require('fs');
      const srcT = fsx.readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8').split(String.fromCharCode(13, 10)).join(String.fromCharCode(10));
      const seamA = "atoms: rows.map((row) => String((row && (row.fullText || row.text)) || '')),";
      const seamB = 'maxCharsPerHit: LIB_MAX_CHARS_PER_HIT_CEILING, keepFullText: true,';
      ok('ORDER50-4 MUTANT applied (both seams found once)', srcT.split(seamA).length === 2 && srcT.split(seamB).length === 2);
      const tmpDir = fsx.mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-o50-4-'));
      const mutate = async (name, from, to) => {
        const file = path.join(tmpDir, name + '.mjs');
        fsx.writeFileSync(file, srcT.split(from).join(to).replace(/from\s+(['"])(\.[^'"]*)\1/gu,
          (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/[\\]/g, '/') + q), 'utf8');
        const cwd = process.cwd();
        process.chdir(REPO);
        try { return await import('file:///' + file.replace(/[\\]/g, '/') + '?m=' + name); } finally { process.chdir(cwd); }
      };
      try {
        const mA = await mutate('o50-4a', seamA, "atoms: rows.map((row) => String((row && row.text) || '')),");
        const outA = await mA.applyTakhrij(card4, { env: ON, lookup: mA.runnerLookup(runTool4(realLike4), ctx4) });
        ok('ORDER50-4 MUTANT KILLED: reading only the clipped text, the card is «(لم يوقف على حكم)» again', outA.text.includes('لم يوقف على حكم') && !outA.text.includes('(مسلم)'), JSON.stringify(outA.text));
        const mB = await mutate('o50-4b', seamB, '');
        const outB = await mB.applyTakhrij(card4, { env: ON, lookup: mB.runnerLookup(runTool4(realLike4), ctx4) });
        ok('ORDER50-4 MUTANT KILLED: not asking for the whole atom, the card is «(لم يوقف على حكم)» again', outB.text.includes('لم يوقف على حكم') && !outB.text.includes('(مسلم)'), JSON.stringify(outB.text));
      } finally { try { fsx.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* temp only */ } }
    }
  }
  // ─────────────────────────────────────────────────────────────────────────────────────
  // ORDER 50 item 5 — THE HEAD «تخريج الحديث: مسلم.» OVER A HADITH WHOSE WORDING IS AL-BUKHARI'S (the owner's decision 13). MEASURED through the real pass and the local library twin on «من أخرج حديث
  // «إنما الأعمال بالنيات»؟ وهل هو متفق عليه؟» (the 3 Oct preview, answer 6): the asked text is three words, so a book proves it only by a quotation that IS it ([111-b4b-61]); صحيح البخاري quotes
  // «إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى» whole — the asked text is its first CLAUSE — and it did not count, while مسلم came in through the variant «بالنية» whose quotation is exactly that.
  // The cause is the matching, not the index, the order or the cap: the narrowed call returned Bukhari's atoms and the rule refused them. The remedy is the narrowest: a quotation whose FIRST CLAUSE (up to
  // a comma or a semicolon) is the asked text counts, for a text the writer quoted whole; never for a clause the pass itself cut out of unquoted prose.
  // ─────────────────────────────────────────────────────────────────────────────────────
  console.log('\n--- ORDER 50 item 5. A QUOTATION WHOSE FIRST CLAUSE IS THE SHORT ASKED TEXT PROVES IT ---');
  {
    const T5 = await esm('lib/takhrij.js');
    const Q5 = 'إنما الأعمال بالنيات';
    const VARIANT5 = 'إنما الأعمال بالنية';
    const FRAME5 = 'حدثنا الحميدي قال سمعت عمر بن الخطاب على المنبر قال سمعت رسول الله صلى الله عليه وسلم يقول: ';
    const BUKHARI5 = FRAME5 + '«إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى، فمن كانت هجرته إلى دنيا يصيبها»';
    const MUSLIM5 = FRAME5 + '«إنما الأعمال بالنية»';
    const BAYHAQI5 = 'أخبرنا أبو عبد الله قال حدثنا علي عن عمر قال: قال رسول الله صلى الله عليه وسلم: «' + Q5 + '»';
    ok('ORDER50-5 atomMatnIs: the first clause of a framed quotation is the asked text only where the caller says the text was quoted whole',
      T5.atomMatnIs(BUKHARI5, Q5, true) === true && T5.atomMatnIs(BUKHARI5, Q5) === false && T5.atomMatnIs(BUKHARI5, Q5, false) === false);
    ok('ORDER50-5 ...a clause that is not the FIRST, a run of words with no comma after it, and a quotation with no frame of the Prophet are none of it',
      T5.atomMatnIs(FRAME5 + '«وإنما لكل امرئ ما نوى، إنما الأعمال بالنيات»', Q5, true) === false
      && T5.atomMatnIs(FRAME5 + '«إنما الأعمال بالنيات وإنما لكل امرئ ما نوى»', Q5, true) === false
      && T5.atomMatnIs('قال المصنف: «إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى»', Q5, true) === false
      && T5.atomMatnIs(FRAME5 + '«إن الله يحب العبد التقي الغني الخفي»', 'إن الله يحب', true) === false);
    const rows5 = (query, ctx) => {
      const ids = ctx.bookIds || [];
      if (ids.length > 2) return [{ subjectId: 'FC-000760', text: BAYHAQI5 }];
      if (ids.length === 1 && ids[0] === 'FC-000645') return [{ subjectId: 'FC-000645', text: BUKHARI5 }];
      if (ids.length === 1 && ids[0] === 'FC-000648') return query === VARIANT5 ? [{ subjectId: 'FC-000648', text: MUSLIM5 }] : [];
      return [];
    };
    const runTool5 = async (name, input, ctx) => ({ text: '', calls: 1, added: rows5(input.query, ctx) });
    const ctx5 = { libFlagValue: 'on', libToken: 'fixture', table: null };
    const QUESTION5 = 'من أخرج حديث «' + Q5 + '»؟ وهل هو متفق عليه؟';
    const head5 = async (T) => (await T.gradingHeadForQuestion({ env: ON, question: QUESTION5, lookup: T.runnerLookup(runTool5, ctx5) })) || {};
    const got5 = await head5(T5);
    ok('ORDER50-5 the head of the owner\'s question is «تخريج الحديث: البخاري ومسلم.», not مسلم alone', got5.head === 'تخريج الحديث: البخاري ومسلم.', JSON.stringify(got5));
    const prose5 = await T5.applyTakhrij('قال رسول الله صلى الله عليه وسلم: «' + Q5 + '».', { env: ON, lookup: T5.runnerLookup(runTool5, ctx5) });
    ok('ORDER50-5 the same text quoted in the answer is bracketed «(متفق عليه)»', prose5.text.includes('«' + Q5 + '» (متفق عليه)'), JSON.stringify(prose5.text));
    const UNQ5 = 'لقول النبي صلى الله عليه وسلم: قصوا الشوارب، ووفروا اللحى، خالفوا المشركين.';
    const rowsUnq5 = async (name, input, ctx) => ({ text: '', calls: 1, added: [{ subjectId: 'FC-000645', text: FRAME5 + '«قصوا الشوارب، ووفروا اللحى، خالفوا المشركين»' }] });
    const unq5 = await T5.applyTakhrij(UNQ5, { env: ON, lookup: T5.runnerLookup(rowsUnq5, ctx5) });
    ok('ORDER50-5 control: a clause the pass cut out of UNQUOTED prose gets no bracket from the first clause of a book\'s quotation (it would bracket half a matn)', !/\(أحمد|\(مسلم|\(البخاري|\(متفق/u.test(unq5.text), JSON.stringify(unq5.text));
    {
      const fsx = require('fs');
      const srcT = fsx.readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8').split(String.fromCharCode(13, 10)).join(String.fromCharCode(10));
      const seamA = '!(firstClauseCounts && foldArabic(String(span).split(ATOM_CLAUSE_END_RE)[0]) === needle)';
      const seamB = 'atomMatnIs(atom, matn, state.quotedWhole === true && isShaykhayn(ids[i]))';
      ok('ORDER50-5 MUTANT applied (both seams found once)', srcT.split(seamA).length === 2 && srcT.split(seamB).length === 2);
      const tmpDir = fsx.mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-o50-5-'));
      const mutate = async (name, from, to) => {
        const file = path.join(tmpDir, name + '.mjs');
        fsx.writeFileSync(file, srcT.split(from).join(to).replace(/from\s+(['"])(\.[^'"]*)\1/gu,
          (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/[\\]/g, '/') + q), 'utf8');
        const cwd = process.cwd();
        process.chdir(REPO);
        try { return await import('file:///' + file.replace(/[\\]/g, '/') + '?m=' + name); } finally { process.chdir(cwd); }
      };
      try {
        const mA = await mutate('o50-5a', seamA, 'true');
        const gA = await head5(mA);
        // POSTSHIP ITEM 10 -- 2026-10-24: the mutant used to fall back to «مسلم» alone through the half-the-words reading of the
        // Sahih recheck; that reading now needs the matn itself (lib/takhrij.js tolerantSahihCarries), so without the first-clause
        // reading the mutant finds no Sahih at all. Killed either way: the head is not the owner's «البخاري ومسلم».
        ok('ORDER50-5 MUTANT KILLED: without the first-clause reading the head is not «تخريج الحديث: البخاري ومسلم.» (it was «مسلم.»; since POSTSHIP 10 no Sahih)', gA.head !== 'تخريج الحديث: البخاري ومسلم.' && got5.head === 'تخريج الحديث: البخاري ومسلم.', JSON.stringify(gA));
        const mB = await mutate('o50-5b', seamB, 'atomMatnIs(atom, matn, isShaykhayn(ids[i]))');
        const uB = await mB.applyTakhrij(UNQ5, { env: ON, lookup: mB.runnerLookup(rowsUnq5, ctx5) });
        ok('ORDER50-5 MUTANT KILLED: if the reading is given to unquoted clauses too, half a matn is bracketed', /\(البخاري/u.test(uB.text), JSON.stringify(uB.text));
      } finally { try { fsx.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* temp only */ } }
    }
  }
  // ─────────────────────────────────────────────────────────────────────────────────────
  // ORDER 51 item 1 — «(النسائي · لم يوقف على حكم)» ON A TWO-WORD SAYING (the owner's decision 1). MEASURED (the 3 Oct preview, answer 8, «هل يرى ابن عثيمين جواز الأخذ من اللحية؟»): «أعفوا اللحى» went out
  // as «(النسائي · لم يوقف على حكم)», «أوفوا اللحى» as «(الطبراني في الكبير · لم يوقف على حكم)». At the head of order 49 (`9e8bd12`) the same four sayings through the same pass and the local library twin
  // were all `search_found_nothing`: order 50 item 5 made a quotation's FIRST CLAUSE prove a short text, and النسائي quotes «أعفوا اللحى، وأحفوا الشوارب» whole. The two Ṣaḥīḥs carry each saying only INSIDE a
  // longer sentence («انهكوا الشوارب وأعفوا اللحى»، «جزوا الشوارب وأرخوا اللحى»، «احفوا الشوارب واوفوا اللحى»، «خالفوا المشركين وفروا اللحى واحفوا الشوارب»), never as the sentence or its first clause. The owner's
  // rule: where a Ṣaḥīḥ carries the saying as a whole sentence the book is written; otherwise «لم يوقف على حكم» is not written for a short saying. The remedy is the narrowest: the first-clause reading is
  // given to the two Ṣaḥīḥs alone (it was made for البخاري and «إنما الأعمال بالنيات»); every other book proves a short text only by a quotation that IS it, as before order 50.
  // ─────────────────────────────────────────────────────────────────────────────────────
  console.log('\n--- ORDER 51 item 1. THE FIRST-CLAUSE READING OF A SHORT SAYING IS THE TWO ṢAḤĪḤS\' ALONE ---');
  {
    const T1 = await esm('lib/takhrij.js');
    const Q1 = 'أعفوا اللحى';
    const FRAME1 = 'أخبرنا عبيد الله بن سعيد قال حدثنا يحيى عن عبيد الله قال أخبرني نافع عن ابن عمر عن النبي صلى الله عليه وسلم قال: ';
    const NASAI1 = FRAME1 + '«أحفوا الشوارب، وأعفوا اللحى»';
    const NASAI1_FIRST = FRAME1 + '«أعفوا اللحى، وأحفوا الشوارب»';
    const NASAI1_WHOLE = FRAME1 + '«أعفوا اللحى»';
    const BUKHARI1_INSIDE = 'حدثنا مسدد عن يحيى عن عبيد الله قال حدثني نافع عن ابن عمر رضي الله عنهما عن النبي صلى الله عليه وسلم قال: انهكوا الشوارب وأعفوا اللحى';
    const SENT1 = 'فقد نص على أن النبي صلى الله عليه وسلم قال: «' + Q1 + '» وهذا يدل على أنه لا يجوز أخذ شيء منها.';
    const rowsFor1 = (nasai, shaykh) => async (name, input, ctx) => {
      const ids = ctx.bookIds || [];
      let added = [];
      if (ids.length > 2) added = [{ subjectId: 'FC-000674', text: nasai }];
      else if (ids.length === 1 && ids[0] === 'FC-000645') added = shaykh ? [{ subjectId: 'FC-000645', text: shaykh }] : [];
      return { text: '', calls: 1, added };
    };
    const ctx1 = { libFlagValue: 'on', libToken: 'fixture', table: null };
    const run1 = async (T, nasai, shaykh) => (await T.applyTakhrij(SENT1, { env: ON, lookup: T.runnerLookup(rowsFor1(nasai, shaykh), ctx1) })).text;
    const wrote1 = (text) => /\(النسائي|لم يوقف على حكم|\(البخاري|\(متفق/u.test(text);
    const a1 = await run1(T1, NASAI1_FIRST, BUKHARI1_INSIDE);
    ok('ORDER51-1 «أعفوا اللحى» is the first clause of a النسائي quotation and sits inside a longer sentence in البخاري: NO bracket at all (not «(النسائي · لم يوقف على حكم)»)', !wrote1(a1), JSON.stringify(a1));
    const b1 = await run1(T1, NASAI1, BUKHARI1_INSIDE);
    ok('ORDER51-1 ...nor where النسائي has the saying as the SECOND clause', !wrote1(b1), JSON.stringify(b1));
    const c1 = await run1(T1, NASAI1_FIRST, FRAME1 + '«أعفوا اللحى، وأحفوا الشوارب»');
    ok('ORDER51-1 control: where a Ṣaḥīḥ\'s quotation opens on the saying (its first clause) the book is written «(البخاري)»', c1.includes('«' + Q1 + '» (البخاري)'), JSON.stringify(c1));
    const d1 = await run1(T1, NASAI1_WHOLE, BUKHARI1_INSIDE);
    ok('ORDER51-1 control: a book that quotes the saying WHOLE and alone proves it, as it did before order 50 (the owner\'s rule changes the first-clause reading only)', d1.includes('«' + Q1 + '» (النسائي'), JSON.stringify(d1));
    ok('ORDER51-1 atomMatnIs itself is untouched: the first clause counts for a text quoted whole, whatever the book', T1.atomMatnIs(NASAI1_FIRST, Q1, true) === true && T1.atomMatnIs(NASAI1_FIRST, Q1) === false);
    {
      const fsx = require('fs');
      const srcT = fsx.readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8').split(String.fromCharCode(13, 10)).join(String.fromCharCode(10));
      const seam = 'atomMatnIs(atom, matn, state.quotedWhole === true && isShaykhayn(ids[i]))';
      ok('ORDER51-1 MUTANT applied (the seam found once)', srcT.split(seam).length === 2);
      const tmpDir = fsx.mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-o51-1-'));
      try {
        const file = path.join(tmpDir, 'o51-1.mjs');
        fsx.writeFileSync(file, srcT.split(seam).join('atomMatnIs(atom, matn, state.quotedWhole === true)').replace(/from\s+(['"])(\.[^'"]*)\1/gu,
          (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/[\\]/g, '/') + q), 'utf8');
        const cwd = process.cwd();
        process.chdir(REPO);
        let mod;
        try { mod = await import('file:///' + file.replace(/[\\]/g, '/') + '?m=o51-1'); } finally { process.chdir(cwd); }
        const mu = await run1(mod, NASAI1_FIRST, BUKHARI1_INSIDE);
        ok('ORDER51-1 MUTANT KILLED: with the first-clause reading given to every book, «(النسائي · لم يوقف على حكم)» is written again', /\(النسائي/u.test(mu), JSON.stringify(mu));
      } finally { try { fsx.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* temp only */ } }
    }
  }
  // ─────────────────────────────────────────────────────────────────────────────────────
  // ORDER 51 item 8 — THE COMPANION'S OPENER IS NOT WRITTEN IN FRONT OF A MATN WHEN THE SENTENCE HAS JUST NAMED HIM (the owner's decision 8). MEASURED (the 3 Oct production run, answer 16, «ما حكم صيام يوم الشك؟»): «والثاني أن ابن عمر هو
  // راوي حديث «فإن غم عليكم فاقدروا له»» went out as «… هو راوي حديث عن ابن عمر رضي الله عنهما: «…»» — the takhrij pass writes its opener «عن X رضي الله عنه:» in front of the matn whoever the sentence already names, and where the model wrote
  // «عن النبي ﷺ» the opener took that frame's place. The same at the head of order 49 (`9e8bd12`): the cause is this pass, not an order. The remedy: a Companion named in the sentence before the lead-in is not named again.
  // ─────────────────────────────────────────────────────────────────────────────────────
  console.log('\n--- ORDER 51 item 8. THE OPENER NAMES A COMPANION THE SENTENCE HAS ALREADY NAMED ---');
  {
    const T8 = await esm('lib/takhrij.js');
    const M8 = 'فإن غم عليكم فاقدروا له';
    const rows8 = async () => ({ text: '', calls: 1, added: [{ subjectId: 'FC-000645', text: atomFor(M8, 'ابن عمر') }, { subjectId: 'FC-000648', text: atomFor(M8, 'ابن عمر') }] });
    const ctx8 = { libFlagValue: 'on', libToken: 'fixture', table: null };
    const run8 = async (T, text) => (await T.applyTakhrij(text, { env: ON, lookup: T.runnerLookup(rows8, ctx8) })).text;
    const named8 = await run8(T8, 'والثاني أن ابن عمر هو راوي حديث «' + M8 + '»، والراوي أعلم بما روى.');
    ok('ORDER51-8 a sentence that names ابن عمر before the matn gets the parentheses and NO second «عن ابن عمر رضي الله عنه:»', named8.includes('راوي حديث «' + M8 + '» (متفق عليه)') && !named8.includes('عن ابن عمر'), JSON.stringify(named8));
    const frame8 = await run8(T8, 'والثاني أن ابن عمر هو راوي حديث عن النبي صلى الله عليه وسلم «' + M8 + '»، والراوي أعلم بما روى.');
    ok('ORDER51-8 ...and the model\'s own frame «عن النبي ﷺ» stays in front of the matn (the opener no longer takes its place)', frame8.includes('عن النبي صلى الله عليه وسلم «' + M8 + '» (متفق عليه)'), JSON.stringify(frame8));
    const ctl8 = await run8(T8, 'وقال النبي صلى الله عليه وسلم: «' + M8 + '».');
    ok('ORDER51-8 control: a sentence that names nobody still gets the opener as before', ctl8.includes('عن ابن عمر رضي الله عنه: «' + M8 + '» (متفق عليه)'), JSON.stringify(ctl8));
    const other8 = await run8(T8, 'واحتج أبو حنيفة بحديث «' + M8 + '».');
    ok('ORDER51-8 control: a sentence that names ANOTHER man still gets the opener of the Companion the books agree on', other8.includes('عن ابن عمر رضي الله عنه: «' + M8 + '»'), JSON.stringify(other8));
    {
      const fsx = require('fs');
      const srcT = fsx.readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8').split(String.fromCharCode(13, 10)).join(String.fromCharCode(10));
      const seam = 'const named = denied || namedBefore ? ';
      ok('ORDER51-8 MUTANT applied (the seam found once)', srcT.split(seam).length === 2);
      const tmpDir = fsx.mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-o51-8-'));
      try {
        const file = path.join(tmpDir, 'o51-8.mjs');
        fsx.writeFileSync(file, srcT.split(seam).join('const named = denied ? ').replace(/from\s+(['"])(\.[^'"]*)\1/gu,
          (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/[\\]/g, '/') + q), 'utf8');
        const cwd = process.cwd(); process.chdir(REPO);
        let mod; try { mod = await import('file:///' + file.replace(/[\\]/g, '/') + '?m=o51-8'); } finally { process.chdir(cwd); }
        const mu = await run8(mod, 'والثاني أن ابن عمر هو راوي حديث «' + M8 + '»، والراوي أعلم بما روى.');
        ok('ORDER51-8 MUTANT KILLED: without the rule the second «عن ابن عمر رضي الله عنهما:» is written again', mu.includes('عن ابن عمر'), JSON.stringify(mu));
      } finally { try { fsx.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* temp only */ } }
    }
  }
  // ─────────────────────────────────────────────────────────────────────────────────────
  // ORDER 52 item 1 — THE OPENER IS NOT WRITTEN WHEN THE LINE ABOVE THE MATN IS A FRAME THAT NAMES THE COMPANION AND ENDS IN «قال:» (the owner's decision; the row-48 witness reopened). MEASURED (the 3 Oct preview, answer 9,
  // «ما حكم صلاة الجماعة في المسجد للرجال؟»): «وعن أبي هريرة رضي الله عنه أن رسول الله صلى الله عليه وسلم قال:» then, on the next line, «عن أبي هريرة رضي الله عنه: «لو يعلم الناس …»» — item 8 of order 51 reads the sentence up to the
  // last line break only, so the line above was a sentence before and the opener was written over the second line's own lead-in.
  // ─────────────────────────────────────────────────────────────────────────────────────
  console.log('\n--- ORDER 52 item 1. THE OPENER AND THE FRAME ON THE LINE ABOVE ---');
  {
    const T1 = await esm('lib/takhrij.js');
    const NL1 = String.fromCharCode(10);
    const M1 = 'لو يعلم الناس ما في النداء والصف الأول، ثم لم يجدوا إلا أن يستهموا عليه لاستهموا';
    const rows1 = async () => ({ text: '', calls: 1, added: [{ subjectId: 'FC-000645', text: atomFor(M1, 'أبي هريرة') }, { subjectId: 'FC-000648', text: atomFor(M1, 'أبي هريرة') }] });
    const ctx1 = { libFlagValue: 'on', libToken: 'fixture', table: null };
    const run1 = async (T, text) => (await T.applyTakhrij(text, { env: ON, lookup: T.runnerLookup(rows1, ctx1) })).text;
    const opener1 = 'عن أبي هريرة رضي الله عنه: «';
    const count1 = (s, w) => s.split(w).length - 1;
    const above1 = 'وعن أبي هريرة رضي الله عنه أن رسول الله صلى الله عليه وسلم قال:';
    const w1 = await run1(T1, above1 + NL1 + 'قال رسول الله صلى الله عليه وسلم: «' + M1 + '»');
    ok('ORDER52-1 the frame above names أبي هريرة and ends in «قال:» -> NO second opener «عن أبي هريرة رضي الله عنه:» (the parentheses are still written)', count1(w1, opener1) === 0 && w1.includes('(متفق عليه)') && w1.startsWith(above1 + NL1), JSON.stringify(w1));
    const w1b = await run1(T1, above1 + NL1 + NL1 + 'وقال النبي صلى الله عليه وسلم: «' + M1 + '»');
    ok('ORDER52-1 ...a blank line between the two lines does not change it', count1(w1b, opener1) === 0 && w1b.includes('(متفق عليه)'), JSON.stringify(w1b));
    const o1 = await run1(T1, 'وعن ابن عمر رضي الله عنه أن رسول الله صلى الله عليه وسلم قال:' + NL1 + 'قال رسول الله صلى الله عليه وسلم: «' + M1 + '»');
    ok('ORDER52-1 control: the line above names ANOTHER man -> the opener of the Companion the books agree on is written', count1(o1, opener1) === 1, JSON.stringify(o1));
    const n1 = await run1(T1, 'وهذا في الصلاة والجماعة فيها فضل عظيم.' + NL1 + 'قال رسول الله صلى الله عليه وسلم: «' + M1 + '»');
    ok('ORDER52-1 control: the line above names nobody -> the opener is written as before', count1(n1, opener1) === 1, JSON.stringify(n1));
    const e1 = await run1(T1, 'وعن أبي هريرة رضي الله عنه حديث في الجماعة:' + NL1 + 'قال رسول الله صلى الله عليه وسلم: «' + M1 + '»');
    ok('ORDER52-1 control: a line above that names him but does NOT end in «قال:» is not that frame -> the opener is written', count1(e1, opener1) === 1, JSON.stringify(e1));
    const p1 = await run1(T1, above1 + ' وهو في الجماعة، قال رسول الله صلى الله عليه وسلم: «' + M1 + '»');
    ok('ORDER52-1 control: the same sentence on ONE line is still item 51-8\'s rule (the name stands in the sentence) -> no second opener', count1(p1, opener1) === 0, JSON.stringify(p1));
    const h1 = await run1(T1, 'وعن أبي هريرة رضي الله عنه أن رسول الله صلى الله عليه وسلم قال:' + NL1 + 'ثم بعد ذلك قال رسول الله صلى الله عليه وسلم: «' + M1 + '»');
    ok('ORDER52-1 control: a second line that carries its own words before the lead-in is not the bare second line -> the opener is written as before', count1(h1, opener1) === 1, JSON.stringify(h1));
    {
      const fsx = require('fs');
      const srcT = fsx.readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8').split(String.fromCharCode(13, 10)).join(String.fromCharCode(10));
      const seam = 'const namedBefore = framedAbove || (';
      ok('ORDER52-1 MUTANT applied (the seam found once)', srcT.split(seam).length === 2);
      const tmpDir = fsx.mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-o52-1-'));
      try {
        const file = path.join(tmpDir, 'o52-1.mjs');
        fsx.writeFileSync(file, srcT.split(seam).join('const namedBefore = false || (').replace(/from\s+(['"])(\.[^'"]*)\1/gu,
          (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/[\\]/g, '/') + q), 'utf8');
        const cwd = process.cwd(); process.chdir(REPO);
        let mod; try { mod = await import('file:///' + file.replace(/[\\]/g, '/') + '?m=o52-1'); } finally { process.chdir(cwd); }
        const mu = await run1(mod, above1 + NL1 + 'قال رسول الله صلى الله عليه وسلم: «' + M1 + '»');
        ok('ORDER52-1 MUTANT KILLED: without the rule the second opener is written over the second line again', count1(mu, opener1) === 1, JSON.stringify(mu));
      } finally { try { fsx.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* temp only */ } }
    }
  }
  // ─────────────────────────────────────────────────────────────────────────────────────
  // ORDER 52B item 2 — THE SAME RULE FOR THE SECOND LINE «حديث «…»» (what order 52 item 1 left). The second line opens with the bare word «حديث» (with or without «و» / «ال» / a colon), which the opener does not replace: it was
  // written in front of the word, a second «عن أبي هريرة رضي الله عنه:» right under the frame that names him. The line above must still name the same Companion and end in «قال:».
  // ─────────────────────────────────────────────────────────────────────────────────────
  console.log('\n--- ORDER 52B item 2. THE OPENER AND «حديث «…»» UNDER THE FRAME ---');
  {
    const T2 = await esm('lib/takhrij.js');
    const NL2 = String.fromCharCode(10);
    const M2 = 'لو يعلم الناس ما في النداء والصف الأول، ثم لم يجدوا إلا أن يستهموا عليه لاستهموا';
    const rows2 = async () => ({ text: '', calls: 1, added: [{ subjectId: 'FC-000645', text: atomFor(M2, 'أبي هريرة') }, { subjectId: 'FC-000648', text: atomFor(M2, 'أبي هريرة') }] });
    const ctx2 = { libFlagValue: 'on', libToken: 'fixture', table: null };
    const run2 = async (Tm, text) => (await Tm.applyTakhrij(text, { env: ON, lookup: Tm.runnerLookup(rows2, ctx2) })).text;
    const opener2 = 'عن أبي هريرة رضي الله عنه: «';
    const count2 = (s, w) => s.split(w).length - 1;
    const above2 = 'وعن أبي هريرة رضي الله عنه أن رسول الله صلى الله عليه وسلم قال:';
    for (const head of ['حديث «', 'والحديث «', 'حديث: «', 'الحديث «']) {
      const w2 = await run2(T2, above2 + NL2 + head + M2 + '»');
      ok('ORDER52B-2 the frame above names أبي هريرة and ends in «قال:», the second line is «' + head + '…» -> NO second opener (the parentheses are still written)', count2(w2, opener2) === 0 && w2.includes('(متفق عليه)') && w2.includes(NL2 + head), JSON.stringify(w2));
    }
    const o2 = await run2(T2, 'وعن ابن عمر رضي الله عنه أن رسول الله صلى الله عليه وسلم قال:' + NL2 + 'حديث «' + M2 + '»');
    ok('ORDER52B-2 control: the line above names ANOTHER man -> the opener is written', count2(o2, opener2) === 1, JSON.stringify(o2));
    const n2 = await run2(T2, 'وهذا في الصلاة والجماعة فيها فضل عظيم.' + NL2 + 'حديث «' + M2 + '»');
    ok('ORDER52B-2 control: the line above names nobody -> the opener is written', count2(n2, opener2) === 1, JSON.stringify(n2));
    const e2 = await run2(T2, 'وعن أبي هريرة رضي الله عنه حديث في الجماعة:' + NL2 + 'حديث «' + M2 + '»');
    ok('ORDER52B-2 control: a line above that names him but does not end in «قال:» -> the opener is written', count2(e2, opener2) === 1, JSON.stringify(e2));
    const h2 = await run2(T2, above2 + NL2 + 'وهذا حديث «' + M2 + '»');
    ok('ORDER52B-2 control: a second line with other words before «حديث» is not the bare word -> the opener is written', count2(h2, opener2) === 1, JSON.stringify(h2));
    {
      const fsx = require('fs');
      const srcT = fsx.readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8').split(String.fromCharCode(13, 10)).join(String.fromCharCode(10));
      const seam = "const lineHeadBlank = lineHead === '' || ";
      ok('ORDER52B-2 MUTANT applied (the seam found once)', srcT.split(seam).length === 2);
      const tmpDir = fsx.mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-o52b-2-'));
      try {
        const file = path.join(tmpDir, 'o52b-2.mjs');
        fsx.writeFileSync(file, srcT.split(seam).join("const lineHeadBlank = lineHead === '' || false && ").replace(/from\s+(['"])(\.[^'"]*)\1/gu,
          (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/[\\]/g, '/') + q), 'utf8');
        const cwd = process.cwd(); process.chdir(REPO);
        let mod; try { mod = await import('file:///' + file.replace(/[\\]/g, '/') + '?m=o52b-2'); } finally { process.chdir(cwd); }
        const mu = await run2(mod, above2 + NL2 + 'حديث «' + M2 + '»');
        ok('ORDER52B-2 MUTANT KILLED: without the rule the opener is written in front of «حديث» again', count2(mu, opener2) === 1, JSON.stringify(mu));
      } finally { try { fsx.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* temp only */ } }
    }
  }
  // ─────────────────────────────────────────────────────────────────────────────────────
  // FIX 48 item 4 — «عن الصحابي مرفوعا: «…»» IS A PROPHETIC FRAME (the owner's decision 5). MEASURED (the 2 Oct preview, answer 2, and the measure report م٢): the two
  // matns of that answer were no target (reason no_matn, takhrijLookups 0). «مرفوعا» is a frame only in the shape «عن <name> [رضي الله عنه/عنها/عنهما] مرفوعا» straight
  // before a colon (or «بلفظ:») and the quotation; «مرفوعا» without the colon, «موقوفا», «عن ابن عمر قوله:» and a «مرفوعا» that stands anywhere else are not frames.
  // ─────────────────────────────────────────────────────────────────────────────────────
  console.log('\n--- FIX48-4. «عن X مرفوعا:» IS A PROPHETIC FRAME ---');
  {
    const M4 = 'من حفظ على أمتي أربعين حديثا بعثه الله يوم القيامة فقيها عالما';
    const M4b = 'من حفظ على أمتي أربعين حديثا فيما ينفعهم من أمر دينهم بعث يوم القيامة من العلماء';
    const seen4 = (text) => T.findMatns(text).map((m) => m.matn);
    const frames = [
      ['the owner\'s first frame', 'الأول: عن أبي هريرة رضي الله عنه مرفوعا: «' + M4b + '».'],
      ['the owner\'s second frame (بلفظ)', 'والثاني: عن أنس بن مالك رضي الله عنه مرفوعا بلفظ: «' + M4 + '».'],
      ['with the conjunction and the dual blessing', 'وعن ابن عمر رضي الله عنهما مرفوعا: «' + M4 + '».'],
      ['the feminine blessing and vocalised', 'عن عائشة رضي الله عنها مَرْفُوعًا: «' + M4 + '».'],
      ['a four-word name, no blessing', 'عن عبد الله بن عمرو بن العاص مرفوعا: «' + M4 + '».'],
      ['a credit before the «عن»', 'رواه البزار عن ابن عباس مرفوعا: «' + M4 + '».'],
    ];
    for (const [name, text] of frames) {
      ok('FIX48-4 frame · ' + name + ': the quoted matn is a target, its letters exactly', JSON.stringify(seen4(text)) === JSON.stringify([text.match(/«([^»]+)»/u)[1]]), JSON.stringify(seen4(text)));
    }
    const notFrames = [
      ['no colon after «مرفوعا»', 'عن أبي هريرة رضي الله عنه مرفوعا «' + M4 + '».'],
      ['«موقوفا:»', 'عن أبي هريرة رضي الله عنه موقوفا: «' + M4 + '».'],
      ['«قوله:» (a Companion\'s own words)', 'عن ابن عمر رضي الله عنهما قوله: «' + M4 + '».'],
      ['«مرفوعا:» with no «عن <name>» before it', 'وجاء مرفوعا: «' + M4 + '».'],
      ['a Qur\'an verse after the frame', 'عن أبي هريرة رضي الله عنه مرفوعا: «وأقيموا الصلاة وآتوا الزكاة».'],
      ['a scholar speaking after «مرفوعا»', 'عن أبي هريرة مرفوعا، وقال الشيخ ابن باز: «' + M4 + '».'],
    ];
    for (const [name, text] of notFrames) ok('FIX48-4 not a frame · ' + name + ': no target', seen4(text).length === 0, JSON.stringify(seen4(text)));
    ok('FIX48-4 a later sentence of another speaker is no target: only the first quotation is one',
      JSON.stringify(seen4('عن أبي هريرة رضي الله عنه مرفوعا: «' + M4b + '». وقال ابن باز: «' + M4 + '».')) === JSON.stringify([M4b]));
    ok('FIX48-4 the older frames are as they were (the Prophet named, «حديث» beside the quotation)',
      seen4('قال النبي صلى الله عليه وسلم: «' + M4 + '».').length === 1 && seen4('واستدلوا بحديث «' + M4 + '».').length === 1);
    const lookup4 = lookupOf({ [M4]: { matn: M4, subjectIds: ['FC-000774'], atoms: [atomFor(M4, 'علي')] } });
    const text4 = 'والثاني: عن أنس بن مالك رضي الله عنه مرفوعا بلفظ: «' + M4 + '».';
    const r4 = await T.applyTakhrij(text4, { env: ON, lookup: lookup4 });
    ok('FIX48-4 delivered: the framed matn is looked up and leaves with what the library proved, the matn\'s letters untouched',
      r4.applied === true && r4.text.includes(M4 + '»') && /\(الضياء في المختارة/u.test(r4.text), JSON.stringify(r4.text));
    const r4n = await T.applyTakhrij('عن أنس بن مالك رضي الله عنه موقوفا: «' + M4 + '».', { env: ON, lookup: lookup4 });
    ok('FIX48-4 delivered: a «موقوفا» matn is left exactly as written (no lookup, no parentheses)', r4n.applied === false && r4n.text === 'عن أنس بن مالك رضي الله عنه موقوفا: «' + M4 + '».', JSON.stringify(r4n.text));
    {
      const fsx = require('fs');
      const srcT = fsx.readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8').replace(/\r\n/g, '\n');
      const tmpDir = fsx.mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-fix48-4-mut-'));
      const mutate4 = async (name, seam, to) => {
        ok('FIX48-4 MUTANT ' + name + ' applied (seam found once)', srcT.split(seam).length === 2);
        const file = path.join(tmpDir, name + '.mjs');
        fsx.writeFileSync(file, srcT.split(seam).join(to).replace(/from\s+(['"])(\.[^'"]*)\1/gu,
          (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/\\/g, '/') + q), 'utf8');
        const cwd = process.cwd();
        process.chdir(REPO);
        try { return await import('file:///' + file.replace(/\\/g, '/') + '?m=' + name); } finally { process.chdir(cwd); }
      };
      try {
        const m1 = await mutate4('frame-off', 'if (marfuFrame) lastFrame = Math.max(', 'if (false) lastFrame = Math.max(');
        ok('FIX48-4 MUTANT KILLED: without the frame the owner\'s two matns are no target again', frames.slice(0, 2).every(([, text]) => m1.findMatns(text).length === 0));
        const m2 = await mutate4('colon-optional', ")?[:\\uFF1A]\\\\s*$', 'u');", ")?[:\\uFF1A]?\\\\s*$', 'u');");
        ok('FIX48-4 MUTANT KILLED: with the colon optional «مرفوعا «…»» becomes a target', m2.findMatns(notFrames[0][1]).length === 1 && seen4(notFrames[0][1]).length === 0);
        const m3 = await mutate4('any-word', "'(' + tolerant('مرفوعا') + ')", "'(' + '[\\u0621-\\u064A]+' + ')");
        ok('FIX48-4 MUTANT KILLED: if any word may stand for «مرفوعا», «موقوفا:» and «قوله:» become targets', m3.findMatns(notFrames[1][1]).length === 1 && m3.findMatns(notFrames[2][1]).length === 1 && seen4(notFrames[1][1]).length === 0);
      } finally { try { fsx.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* temp only */ } }
    }
  }
  // ─────────────────────────────────────────────────────────────────────────────────────
  // FIX 48 item 5 — A PROPHETIC SAYING WRITTEN WITH NO QUOTATION MARKS (the owner's decision 6). MEASURED (the 2 Oct preview, answers 3 and 5; the measure report م٣): the Kuwaiti
  // Encyclopedia writes «لقول النبي ﷺ: لا صلاة لمن لم يقرأ بفاتحة الكتاب» with no marks and the writer copies it, so the saying left with no parentheses. Read on request
  // (options.unquoted: the pass, the unit check, the stream's hold; never the question's own text): a Prophetic frame, a colon, then the saying cut at the NEAREST of the
  // next Prophetic frame, the first «،» or «؛», the end of the sentence; a target only if the library carries its very words; never inside a stored fatwa's own text.
  // ─────────────────────────────────────────────────────────────────────────────────────
  console.log('\n--- FIX48-5. A PROPHETIC SAYING WITH NO QUOTATION MARKS ---');
  {
    const NZ = 'لا تتبع النظرة النظرة';
    const S1 = 'ولهذه السورة فضل عظيم، فقد قال النبي صلى الله عليه وسلم فيها: إنها تعدل ثلث القرآن، وذلك لأن القرآن في مقاصده يرجع إلى عقيدة وشريعة وقصص.';
    const S5a = 'ذهب الشافعية إلى وجوب قراءة الفاتحة، لقول النبي صلى الله عليه وسلم: لا صلاة لمن لم يقرأ بفاتحة الكتاب، وقوله صلى الله عليه وسلم: لا تجزئ صلاة لا يقرأ الرجل فيها بفاتحة الكتاب. وقد نص الشافعية على كراهة ذلك.';
    const S5b = 'ذهب الحنابلة إلى أنه لا تجب القراءة، لقول النبي صلى الله عليه وسلم: من كان له إمام فقراءة الإمام له قراءة. ونص الحنابلة على أنه يستحب في السرية.';
    const un = (text) => T.findMatns(text, { unquoted: true });
    const matnsOf = (text) => un(text).map((m) => m.matn);
    ok('FIX48-5 default · without the option nothing unquoted is read: findMatns and findTargets give no target for the four sentences',
      [S1, S5a, S5b].every((t) => T.findMatns(t).length === 0 && T.findTargets(t).targets.length === 0));
    ok('FIX48-5 the answer 3 sentence: «إنها تعدل ثلث القرآن» (the writer\'s reason after the comma is not part of it), and its offsets are the saying\'s own',
      JSON.stringify(matnsOf(S1)) === JSON.stringify(['إنها تعدل ثلث القرآن']) && un(S1).every((m) => S1.slice(m.start, m.end) === m.matn));
    ok('FIX48-5 the answer 5 sentences: the Shafi\'i pair (cut at the first «،», then at the sentence end) and the Hanbali one',
      JSON.stringify(matnsOf(S5a)) === JSON.stringify(['لا صلاة لمن لم يقرأ بفاتحة الكتاب', 'لا تجزئ صلاة لا يقرأ الرجل فيها بفاتحة الكتاب'])
      && JSON.stringify(matnsOf(S5b)) === JSON.stringify(['من كان له إمام فقراءة الإمام له قراءة']));
    ok('FIX48-5 cut · the nearest of: the next Prophetic frame (the verb hanging before it goes with it), a «؛», the end of the sentence',
      JSON.stringify(matnsOf('وقال النبي صلى الله عليه وسلم: لا ضرر ولا ضرار وقال ﷺ: إنما الأعمال بالنيات.')) === JSON.stringify(['لا ضرر ولا ضرار', 'إنما الأعمال بالنيات'])
      && JSON.stringify(matnsOf('قال النبي صلى الله عليه وسلم: إنما الأعمال بالنيات؛ وهذا أصل في الباب.')) === JSON.stringify(['إنما الأعمال بالنيات'])
      && JSON.stringify(matnsOf('قال النبي صلى الله عليه وسلم: الدين النصيحة')) === JSON.stringify(['الدين النصيحة']));
    // FOLLOWUP 49 item 5 (the owner's decision 4): MOVED, with its reason. This row held «a frame with three words between it and the colon reads nothing»; the owner widened exactly that (a Prophetic
    // frame, then up to seven words, then the colon), so the same sentence is now read — its last line says so — and the rest of the row (a Companion's or a scholar's «قال X:», a one-word reply, the Qur'an) stands.
    ok('FIX48-5 not a saying · a Companion\'s or a scholar\'s «قال X:», a one-word reply, the Qur\'an read nothing; and (FOLLOWUP 49) a frame with three words between it and the colon NOW reads its saying',
      matnsOf('وقال ابن عمر رضي الله عنهما: لا تتبع النظرة النظرة، وقال ابن باز رحمه الله: لا حرج في ذلك').length === 0
      && matnsOf('قال النبي صلى الله عليه وسلم: نعم.').length === 0
      && matnsOf('قال النبي صلى الله عليه وسلم: وأقيموا الصلاة وآتوا الزكاة.').length === 0
      && JSON.stringify(matnsOf('قال النبي صلى الله عليه وسلم لأصحابه لما سمع ذلك منهم: ' + NZ + '.')) === JSON.stringify([NZ]));
    ok('FIX48-5 a quoted saying is read as before and not twice: the colon before a quotation mark leaves it to the quoted path',
      JSON.stringify(matnsOf('وقال النبي صلى الله عليه وسلم: «' + NZ + '».')) === JSON.stringify([NZ]) && un('وقال النبي صلى الله عليه وسلم: «' + NZ + '».').length === 1);
    // the stored fatwa's own text: never read, whatever it holds; the writer's sentence after it still is
    const STORED = '## نص الفتوى\n\nالسؤال: كيف أصلي خلف الإمام؟\n\nالجواب: يجب عليك أن تقرأ الفاتحة؛ لقول النبي ﷺ: لعلكم تقرؤون خلف إمامكم قلنا نعم قال لا تفعلوا إلا بفاتحة الكتاب\nالمفتي: ابن باز — binbaz.org.sa\n\n';
    ok('FIX48-5 stored · the saying inside a stored fatwa («## نص الفتوى» to the mufti\'s line) is not read; the writer\'s own sentence after it is',
      matnsOf(STORED).length === 0 && JSON.stringify(matnsOf(STORED + S5b)) === JSON.stringify(['من كان له إمام فقراءة الإمام له قراءة'])
      && T.storedFatwaRanges(STORED + S5b).length === 1);
    ok('FIX48-5 stored · a heading with the publisher and the card mark («[بطاقة] نص الفتوى — …») ends at the next card line',
      matnsOf('[بطاقة] نص الفتوى — المفتي: ابن عثيمين — «تفسير»:\n\nوقال النبي صلى الله عليه وسلم: ' + NZ + '، وهذا نص.\n\n[بطاقة آية] قال الله تعالى\n\n' + S5b).length === 1);
    // delivered through the real pass
    const lookupU = lookupOf({ [NZ]: { matn: NZ, subjectIds: ['FC-000774'], atoms: [atomFor(NZ, 'علي')] } });
    const spoken = 'فقد قال النبي صلى الله عليه وسلم: ' + NZ + '، فإن لك الأولى وليست لك الآخرة.';
    const rU = await T.applyTakhrij(spoken, { env: ON, lookup: lookupU });
    ok('FIX48-5 delivered · the saying the library carries leaves in guillemets with what it proved; the words before and after it are byte for byte',
      rU.applied === true && rU.text.startsWith('فقد قال النبي صلى الله عليه وسلم: «' + NZ + '» (الضياء في المختارة') && rU.text.endsWith('، فإن لك الأولى وليست لك الآخرة.'), JSON.stringify(rU.text));
    const notCarried = 'فقد قال النبي صلى الله عليه وسلم: ' + MATN + '، وهذا معناه ظاهر.';
    const rN = await T.applyTakhrij(notCarried, { env: ON, lookup: lookupU });
    ok('FIX48-5 delivered · a saying the library does not carry: nothing is written, not one character of the answer moves (no guillemets either)', rN.text === notCarried && rN.applied === false, JSON.stringify(rN.text));
    const rS = await T.applyTakhrij(STORED + spoken, { env: ON, lookup: lookupU });
    ok('FIX48-5 delivered · a stored fatwa\'s own text is carried letter for letter even beside a saying the pass does write', rS.text.startsWith(STORED) && rS.text.includes('«' + NZ + '»'), JSON.stringify(rS.text));
    const SS = await esm('lib/sentence-stream.js');
    ok('FIX48-5 stream · a unit holding an unquoted saying is held for the pass (carriesTakhrijTarget), and the question\'s asked text is read as before',
      SS.carriesTakhrijTarget(S5b) === true && SS.carriesTakhrijTarget('هذا كلام لا حديث فيه.') === false && T.findTargets(S5b).targets.length === 0);
    {
      const fsx = require('fs');
      const srcT = fsx.readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8').replace(/\r\n/g, '\n');
      const tmpDir = fsx.mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-fix48-5-mut-'));
      const mutate5 = async (name, seam, to) => {
        ok('FIX48-5 MUTANT ' + name + ' applied (seam found once)', srcT.split(seam).length === 2);
        const file = path.join(tmpDir, name + '.mjs');
        fsx.writeFileSync(file, srcT.split(seam).join(to).replace(/from\s+(['"])(\.[^'"]*)\1/gu,
          (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/\\/g, '/') + q), 'utf8');
        const cwd = process.cwd();
        process.chdir(REPO);
        try { return await import('file:///' + file.replace(/\\/g, '/') + '?m=' + name); } finally { process.chdir(cwd); }
      };
      try {
        const m1 = await mutate5('unquoted-off', 'if (options.unquoted === true) out.push(...unquotedMatns(value, span, chunk, quotedRanges));', 'if (false) out.push(...unquotedMatns(value, span, chunk, quotedRanges));');
        ok('FIX48-5 MUTANT KILLED: without the unquoted read the four sentences are no target again', [S1, S5a, S5b].every((t) => m1.findMatns(t, { unquoted: true }).length === 0));
        const m2 = await mutate5('stored-unprotected', 'if (stored.some((r) => frame.index >= r.start && frame.index < r.end)) continue;', '');
        ok('FIX48-5 MUTANT KILLED: without the stored-fatwa fence the fatwa\'s own saying becomes a target', m2.findMatns(STORED, { unquoted: true }).length > 0 && matnsOf(STORED).length === 0);
        const m3 = await mutate5('no-comma-cut', 'const mark = rest.search(SAYING_CUT_RE);', 'const mark = -1;');
        ok('FIX48-5 MUTANT KILLED: if the saying is read to the end of the sentence the writer\'s reason is swallowed with it', m3.findMatns(S1, { unquoted: true })[0].matn !== 'إنها تعدل ثلث القرآن' && matnsOf(S1)[0] === 'إنها تعدل ثلث القرآن');
        const m4 = await mutate5('quran-allowed', "if (frozenWhole && frozenWhole.kind === 'quran') continue;\n    const lead = raw.length", "const lead = raw.length");
        ok('FIX48-5 MUTANT KILLED: without the Qur\'an exclusion a verse after a Prophetic frame is a target', m4.findMatns('قال النبي صلى الله عليه وسلم: وأقيموا الصلاة وآتوا الزكاة.', { unquoted: true }).length === 1);
      } finally { try { fsx.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* temp only */ } }
    }
  }
  // ── FOLLOWUP 49 item 5 · THE PROPHETIC SAYING WITH A LONGER FRAME, OR A FRAME WITH NO PROPHETIC WORD (the owner's decision 4) ───────────────────────────────────────────
  // MEASURED at 8864c48 through the real reader and the real pass (the library twin on 127.0.0.1:8811): «قال النبي صلى الله عليه وسلم حين سئل عن أفضل الصيام بعد رمضان: شهر الله المحرم.» (seven words
  // between the salutation and the colon), «…كما في الصحيح من حديث أبي قتادة: صيام يوم عاشوراء، …» and «لحديث: من صام رمضان ثم أتبعه ستا من شوال كان كصيام الدهر.» gave NO target. Widening (a) alone adds
  // the first; widening (b) alone adds the other two; each is read only through the gates of 48 (the library must carry the very words, the cut at «،» «؛» the sentence end, never inside a stored fatwa).
  // The false targets the widening opens are shut by word, not by count: a verb of speech or of report, a connector, a bracket or a digit in a filler longer than 48 allowed.
  console.log('\n--- FOLLOWUP49-5. A LONGER PROPHETIC FRAME, AND A FRAME WITH NO PROPHETIC WORD ---');
  {
    const NZ5 = 'لا تتبع النظرة النظرة';
    const un5 = (text) => T.findMatns(text, { unquoted: true });
    const m5 = (text) => un5(text).map((m) => m.matn);
    const W1 = 'قال النبي صلى الله عليه وسلم حين سئل عن أفضل الصيام بعد رمضان: شهر الله المحرم.';
    const W2 = 'فقد قال النبي صلى الله عليه وسلم إنه يكفر ذنوب السنة التي قبله، كما في الصحيح من حديث أبي قتادة: صيام يوم عاشوراء، أحتسب على الله أن يكفر السنة التي قبله.';
    const W3 = 'يستحب صيام ست من شوال لمن صام رمضان، لحديث: من صام رمضان ثم أتبعه ستا من شوال كان كصيام الدهر.';
    ok('FOLLOWUP49-5 (a) the longer Prophetic frame: seven words between the salutation and the colon read the saying',
      JSON.stringify(m5(W1)) === JSON.stringify(['شهر الله المحرم']) && un5(W1).every((m) => W1.slice(m.start, m.end) === m.matn));
    ok('FOLLOWUP49-5 (b) «كما في الصحيح من حديث <صحابي>:» reads the saying (cut at the first «،» as 48 cuts it), and its lead-in is never replaced',
      JSON.stringify(m5(W2)) === JSON.stringify(['صيام يوم عاشوراء']) && un5(W2)[0].leadStart === un5(W2)[0].start);
    ok('FOLLOWUP49-5 (b) «لحديث:» reads the saying to the sentence end, and its lead-in is never replaced',
      JSON.stringify(m5(W3)) === JSON.stringify(['من صام رمضان ثم أتبعه ستا من شوال كان كصيام الدهر']) && un5(W3)[0].leadStart === un5(W3)[0].start);
    const SIB = [
      ['«من حديث <صحابي> رضي الله عنه:»', 'ورواه مسلم من حديث أبي هريرة رضي الله عنه: من كان يؤمن بالله واليوم الآخر فليقل خيرا أو ليصمت.', ['من كان يؤمن بالله واليوم الآخر فليقل خيرا أو ليصمت']],
      ['«من حديث <صحابي بثلاث كلمات>:»', 'كما في الصحيح من حديث أنس بن مالك: لا يؤمن أحدكم حتى يحب لأخيه ما يحب لنفسه.', ['لا يؤمن أحدكم حتى يحب لأخيه ما يحب لنفسه']],
      ['«ولحديث:» with the conjunction', 'وهذا القول أرجح، ولحديث: لا ضرر ولا ضرار.', ['لا ضرر ولا ضرار']],
      ['«لقوله ﷺ:» (read since 48)', 'وهذا القول أرجح، لقوله ﷺ: لا ضرر ولا ضرار.', ['لا ضرر ولا ضرار']],
    ];
    SIB.forEach(([id, text, want]) => ok('FOLLOWUP49-5 sibling · ' + id, JSON.stringify(m5(text)) === JSON.stringify(want), JSON.stringify(m5(text))));
    // what is NOT a saying: somebody else speaks in the filler, a bracket, a digit, a connector, an eighth word, no colon, no Prophetic frame
    const NOT = [
      ['a verb of speech in the filler (the measured false target of the preview: the Companions speak)', 'والسنة أن يضاف إليه التاسع، لما ثبت أن النبي صلى الله عليه وسلم لما صام عاشوراء وأمر بصيامه قال الصحابة: يا رسول الله، إنه يوم تعظمه اليهود.'],
      ['a scholar speaks in the filler', 'ذكر النبي صلى الله عليه وسلم ذلك في أول الأمر وقال ابن عباس: لا يجوز ذلك أبدا.'],
      ['a bracket in the filler (a verse reference; the measured false target of the preview)', 'وقال النبي ﷺ أطلقها والقرآن أطلقها وعاشروهن بالمعروف [النساء: 19] ولهن مثل الذي عليهن.'],
      ['a digit in the filler', 'وقال النبي ﷺ في الحديث رقم 1234 عند أبي داود: لا ضرر ولا ضرار.'],
      ['an eighth word between the salutation and the colon', 'وقد بين النبي صلى الله عليه وسلم ذلك لأصحابه في مجلس طويل في المسجد الحرام: لا ضرر ولا ضرار.'],
      ['a connector and a verb of speech in the name of «من حديث»', 'ورواه مسلم من حديث ابن عمر أنه قال: من كان يؤمن بالله واليوم الآخر فليقل خيرا.'],
      ['«لحديث» that is not straight before the colon', 'وهذا القول أرجح لحديث أبي هريرة الذي رواه: لا ضرر ولا ضرار.'],
    ];
    NOT.forEach(([id, text]) => ok('FOLLOWUP49-5 not a saying · ' + id, m5(text).length === 0, JSON.stringify(m5(text))));
    ok('FOLLOWUP49-5 a quoted saying after «لحديث:» is read once, by the quoted path', JSON.stringify(m5('وهذا القول أرجح، لحديث: «' + NZ5 + '».')) === JSON.stringify([NZ5]) && un5('وهذا القول أرجح، لحديث: «' + NZ5 + '».').length === 1);
    const STORED5 = '## نص الفتوى\n\nالسؤال: كيف أصلي خلف الإمام؟\n\nالجواب: يجب عليك أن تقرأ الفاتحة؛ لحديث: لعلكم تقرؤون خلف إمامكم قلنا نعم قال لا تفعلوا إلا بفاتحة الكتاب، كما في الصحيح من حديث عبادة: لا صلاة لمن لم يقرأ بفاتحة الكتاب.\nالمفتي: ابن باز\n';
    ok('FOLLOWUP49-5 stored · neither widening reads inside a stored fatwa; the writer\'s own sentence after it is read', m5(STORED5).length === 0 && JSON.stringify(m5(STORED5 + W3)) === JSON.stringify(['من صام رمضان ثم أتبعه ستا من شوال كان كصيام الدهر']));
    ok('FOLLOWUP49-5 default · without the option nothing unquoted is read, and the question\'s asked text is read as before', [W1, W2, W3].every((t) => T.findMatns(t).length === 0 && T.findTargets(t).targets.length === 0));
    // delivered through the real pass, with a library that carries the saying and one that does not
    const lookup5 = lookupOf({ [NZ5]: { matn: NZ5, subjectIds: ['FC-000774'], atoms: [atomFor(NZ5, 'علي')] } });
    const spoken5 = 'وهذا القول أرجح، لحديث: ' + NZ5 + '، وهو واضح.';
    const r5 = await T.applyTakhrij(spoken5, { env: ON, lookup: lookup5 });
    ok('FOLLOWUP49-5 delivered · «لحديث: …» the library carries leaves in guillemets with what it proved; the words before and after are byte for byte',
      r5.applied === true && r5.text.startsWith('وهذا القول أرجح، لحديث: «' + NZ5 + '» (الضياء في المختارة') && r5.text.endsWith('، وهو واضح.'), JSON.stringify(r5.text));
    const r5b = await T.applyTakhrij('فقد روى ذلك الحاكم في كتابه، كما في الصحيح من حديث علي: ' + NZ5 + '، وهو واضح.', { env: ON, lookup: lookup5 });
    ok('FOLLOWUP49-5 delivered · «من حديث X:» the same', r5b.applied === true && r5b.text.includes('«' + NZ5 + '» (الضياء في المختارة') && r5b.text.startsWith('فقد روى ذلك الحاكم في كتابه، كما في الصحيح من حديث علي: '), JSON.stringify(r5b.text));
    const none5 = 'قال النبي صلى الله عليه وسلم حين سئل عن أفضل الصيام بعد رمضان: ' + MATN + '.';
    const r5n = await T.applyTakhrij(none5, { env: ON, lookup: lookup5 });
    ok('FOLLOWUP49-5 delivered · a saying the library does not carry: nothing is written, not one character moves', r5n.text === none5 && r5n.applied === false, JSON.stringify(r5n.text));
    // the cap: an unquoted saying never takes the slot of a quoted matn
    const QS = ['أول', 'ثان', 'ثالث', 'رابع', 'خامس', 'سادس'].map((n) => 'وقال النبي ﷺ: «حديث رقم ' + n + ' في الباب».');
    const crowded = 'قال النبي ﷺ: ' + NZ5 + '، وهذا واضح.\n' + 'وقال النبي ﷺ: لا ضرر ولا ضرار.\n' + QS.join('\n');
    const rows5 = (await T.applyTakhrij(crowded, { env: ON, lookup: async (ms) => ms.map((matn) => ({ matn, subjectIds: [], atoms: [] })) })).entries;
    ok('FOLLOWUP49-5 cap · the six quoted matns keep their slots; the unquoted ones that stood before them are the ones over the cap',
      rows5.filter((e) => e.from === 'prose' && e.declined === 'over_matn_cap').every((e) => [NZ5, 'لا ضرر ولا ضرار'].includes(e.matn))
      && rows5.filter((e) => e.declined === 'over_matn_cap').length === 2 && !rows5.some((e) => /حديث رقم/u.test(e.matn) && e.declined === 'over_matn_cap'), JSON.stringify(rows5.map((e) => [e.matn.slice(0, 18), e.declined || ''])));
    // the mutants
    {
      const fsx = require('fs');
      const srcT5 = fsx.readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8').replace(/\r\n/g, '\n');
      const tmpDir5 = fsx.mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-fu49-5-mut-'));
      const mutate55 = async (name, seam, to) => {
        ok('FOLLOWUP49-5 MUTANT ' + name + ' applied (seam found once)', srcT5.split(seam).length === 2);
        const file = path.join(tmpDir5, name + '.mjs');
        fsx.writeFileSync(file, srcT5.split(seam).join(to).replace(/from\s+(['"])(\.[^'"]*)\1/gu,
          (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/\\/g, '/') + q), 'utf8');
        const cwd = process.cwd();
        process.chdir(REPO);
        try { return await import('file:///' + file.replace(/\\/g, '/') + '?m=' + name); } finally { process.chdir(cwd); }
      };
      try {
        const a = await mutate55('filler-back-to-two', 'const UNQUOTED_FILLER_MAX = 7;', 'const UNQUOTED_FILLER_MAX = 2;');
        ok('FOLLOWUP49-5 MUTANT KILLED: with the filler at two words the seven-word frame is no target again', a.findMatns(W1, { unquoted: true }).length === 0 && m5(W1).length === 1);
        const b = await mutate55('attr-frames-off', 'const UNQUOTED_ATTR_FRAMES = true;', 'const UNQUOTED_ATTR_FRAMES = false;');
        ok('FOLLOWUP49-5 MUTANT KILLED: without the frames of no Prophetic word «لحديث:» and «من حديث X:» are no target again', b.findMatns(W3, { unquoted: true }).length === 0 && b.findMatns(W2, { unquoted: true }).length === 0 && m5(W3).length === 1 && m5(W2).length === 1);
        const c = await mutate55('speech-not-excluded', '  return !FILLER_UNSAFE_RE.test(fill) && !firstMatchOfPattern(fill, HUMAN_CREDIT_RE);', '  return true;');
        ok('FOLLOWUP49-5 MUTANT KILLED: if a long filler may hold anybody\'s speech, a scholar\'s «وقال ابن عباس: …» and a verse reference become a Prophetic saying', c.findMatns(NOT[1][1], { unquoted: true }).length > 0 && c.findMatns(NOT[2][1], { unquoted: true }).length > 0 && m5(NOT[1][1]).length === 0 && m5(NOT[2][1]).length === 0);
        const d = await mutate55('name-not-checked', "    if (isAttr ? FILLER_UNSAFE_RE.test(frame.groups.nm || '') : !fillerIsSafe(frame.groups.fill)) continue;", '    if (false) continue;');
        ok('FOLLOWUP49-5 MUTANT KILLED: if the name of «من حديث» may hold a connector, «من حديث X أنه قال:» becomes a frame', d.findMatns(NOT[5][1], { unquoted: true }).length > 0 && m5(NOT[5][1]).length === 0);
        const e = await mutate55('lead-replaced', '    if (isAttr) leadStart = start;', '');
        ok('FOLLOWUP49-5 MUTANT KILLED: if the lead-in of «لحديث:» may be replaced it no longer ends at the saying\'s own start', e.findMatns(W3, { unquoted: true })[0].leadStart !== e.findMatns(W3, { unquoted: true })[0].start && un5(W3)[0].leadStart === un5(W3)[0].start);
        const f = await mutate55('cap-by-position-again', 'const cappedIn = new Set([...found.targets].sort((a, b) => (a.unquoted ? 1 : 0) - (b.unquoted ? 1 : 0) || a.start - b.start).slice(0, TAKHRIJ_MAX_MATNS));', 'const cappedIn = new Set(found.targets.slice(0, TAKHRIJ_MAX_MATNS));');
        const rowsF = (await f.applyTakhrij(crowded, { env: ON, lookup: async (ms) => ms.map((matn) => ({ matn, subjectIds: [], atoms: [] })) })).entries;
        ok('FOLLOWUP49-5 MUTANT KILLED: if the cap is spent by position again, an unquoted saying in front takes the slot of a quoted matn', rowsF.some((x) => /حديث رقم/u.test(x.matn) && x.declined === 'over_matn_cap'));
      } finally { try { fsx.rmSync(tmpDir5, { recursive: true, force: true }); } catch { /* temp only */ } }
    }
  }
  // ── [111-b4b-47] · THE PASS READS THE PROSE'S CREDIT IN ALL ITS SHAPES ───────────────────────
  // MEASURED at eca359e: «روى البخاري أن…» in the head of its sentence, «عند مسلم أيضا» and «لاتفاق الشيخين عليه»
  // were no attribution to this pass, so it was free to write parentheses beside a credit the prose had made.
  console.log('\n--- B4B-47. THE PASS READS THE PROSE\'S CREDIT IN ALL ITS SHAPES ---');
  {
    const T47 = await esm('lib/takhrij.js');
    const target = (text) => { const found = T47.findMatns(text); return found[found.length - 1]; };
    for (const [label, text] of [
      ['«روى البخاري أن…» in the head of its sentence', 'ويحرم الغش، لما روى البخاري أن النبي صلى الله عليه وسلم قال: «' + MATN + '».'],
      ['«عند مسلم أيضا» with no verb', 'قال النبي صلى الله عليه وسلم: «' + MATN + '».\nوهو عند مسلم أيضا.'],
      ['«في صحيح مسلم» with no verb', 'قال النبي صلى الله عليه وسلم: «' + MATN + '».\nوهو في صحيح مسلم.'],
      ['«لاتفاق الشيخين عليه»', 'قال النبي صلى الله عليه وسلم: «' + MATN + '».\nفالحديث صحيح لاتفاق الشيخين عليه.'],
    ]) {
      ok('B4B-47 ' + label + ': the pass reads it as the prose\'s own credit',
        T47.statedAttributionNear(text, target(text)) !== '', JSON.stringify(T47.statedAttributionNear(text, target(text))));
    }
    ok('B4B-47 control · «متفق عليه بين العلماء» is the jurists\' agreement and names no book, as before',
      T47.statedAttributionNear('قال النبي صلى الله عليه وسلم: «' + MATN + '».\nوهذا متفق عليه بين العلماء.',
        target('قال النبي صلى الله عليه وسلم: «' + MATN + '».\nوهذا متفق عليه بين العلماء.')) === '');
    ok('B4B-47 control · an ordinary sentence with no book named is no credit',
      T47.statedAttributionNear('قال النبي صلى الله عليه وسلم: «' + MATN + '».\nوهذا أصل عظيم.',
        target('قال النبي صلى الله عليه وسلم: «' + MATN + '».\nوهذا أصل عظيم.')) === '');
  }
  // ── [111-b4b-52] · A KINSMAN IS A SPEAKER, AND HIS WORDS TAKE NO PARENTHESES ─────────────────
  // MEASURED at eca359e, driven through the pass: «وكان النبي ﷺ يمسح على الخفين، وقال ابنُه: «كان أبي يمسح على
  // الجوربين».» left as «… وقال ابنُه: «…» (متفق عليه)». [b43] stopped «قال ابنُه» being read as the collector
  // «قال ابن» and nothing took its place, so the son's own words were credited to the Prophet's ﷺ books.
  console.log('\n--- B4B-52. A KINSMAN IS A SPEAKER ---');
  {
    const T52 = await esm('lib/takhrij.js');
    const both = (matn) => lookupOf({ [matn]: { matn, subjectIds: ['FC-000645', 'FC-000648'],
      atoms: [atomFor(matn, 'أبي هريرة'), atomFor(matn, 'أبي هريرة')] } });
    const say52 = async (mod, text, matn) => (await mod.applyTakhrij(text, { env: ON, lookup: both(matn) })).text;
    const KIN = 'كان أبي يمسح على الجوربين كل يوم';
    const W52 = 'وكان النبي صلى الله عليه وسلم يمسح على الخفين، وقال ابنُه: «' + KIN + '».';
    ok('B4B-52 W · «وقال ابنُه: «…»» after the Prophet ﷺ is named: no parentheses are written',
      (await say52(T52, W52, KIN)) === W52, await say52(T52, W52, KIN));
    for (const [label, frame, matn] of [
      ['أبوه', 'وكان النبي صلى الله عليه وسلم يصلي الضحى، وقال أبوه: «__»', 'رأيت ذلك منه مرارا في بيته'],
      ['أمها', 'وكان النبي صلى الله عليه وسلم يقبل وهو صائم، وقالت أمها: «__»', 'كانت تفعل ذلك في رمضان'],
      ['جده', 'وسئل النبي صلى الله عليه وسلم عن ذلك، وقال جده: «__»', 'سمعته يقول ذلك مرارا'],
      ['زوجته', 'وكان النبي صلى الله عليه وسلم يعتكف، وقالت زوجته: «__»', 'كان يعتكف العشر الأواخر دائما'],
    ]) {
      const t = frame.replace('__', matn);
      ok('B4B-52 sibling · «' + label + '» is the last speaker named: no parentheses', (await say52(T52, t, matn)) === t, await say52(T52, t, matn));
    }
    const C52 = answerWith(MATN);
    ok('B4B-52 control · the Prophet\'s ﷺ own frame still takes them', (await say52(T52, C52, MATN)).includes('(' + L.AGREED_UPON + ')'));
    const src52 = require('fs').readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8').replace(/\r\n/g, '\n');
    const seam52 = 'HUMAN_CREDIT_WORDS.push(...KIN_CREDIT_WORDS);\n';
    const mutated52 = src52.split(seam52).join('');
    ok('MUTANT B4B-52 seam applied', mutated52 !== src52);
    const tmp52 = require('fs').mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-b4b52-mut-'));
    try {
      const f52 = path.join(tmp52, 'takhrij.mjs');
      require('fs').writeFileSync(f52, mutated52.replace(/from\s+(['"])(\.[^'"]*)\1/gu,
        (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/\\/g, '/') + q), 'utf8');
      const mod = await import('file:///' + f52.replace(/\\/g, '/'));
      ok('MUTANT KILLED: without [b4b-52] the son\'s words take «(متفق عليه)» again',
        (await say52(mod, W52, KIN)).includes('(' + L.AGREED_UPON + ')'));
    } finally {
      try { require('fs').rmSync(tmp52, { recursive: true, force: true }); } catch { /* temp only */ }
    }
  }
  // ── [111-b4b-60] · A DENIAL IS NOT A COMPETING CREDIT ────────────────────────────────────────
  // MEASURED at eca359e (e55-nothing-proved-whole): «حديث «اطلبوا العلم ولو بالصين» رواه البخاري ومسلم…» — the
  // grader's «(لا يثبت مرفوعا)» was withheld because the prose had named books, the seal cut that credit (no page
  // proves it), and the reader was left «حديث «اطلبوا العلم ولو بالصين».»: a fabricated matn framed as a hadith
  // with nothing said about it. §٢'s rule is about not ARGUING with a credit; a denial credits no book (b34).
  console.log('\n--- B4B-60. A DENIAL IS NOT A COMPETING CREDIT ---');
  {
    const T60 = await esm('lib/takhrij.js');
    const SEEN = 'اطلبوا العلم ولو بالصين';
    const silsila = (matn, ruling) => lookupOf({ [matn]: { matn, subjectIds: ['FC-002061'],
      atoms: ['36 - " ' + matn + ' ". ' + ruling + '. رواه ابن عدي.'] } });
    const run60 = async (mod, text, matn, ruling) => (await mod.applyTakhrij(text, { env: ON, lookup: silsila(matn, ruling) })).text;
    const W60 = 'حديث «' + SEEN + '» رواه البخاري ومسلم من حديث أنس رضي الله عنه.';
    const w = await run60(T60, W60, SEEN, 'باطل');
    ok('B4B-60 W · the grader\'s denial is written even where the prose named books', w.includes('(' + L.NOT_RAISED + ')'), w);
    for (const [label, ruling] of [['موضوع', 'موضوع'], ['لا أصل له', 'لا أصل له'], ['باطل', 'باطل']]) {
      const t = 'حديث «حب الوطن من الإيمان» رواه الترمذي من حديث أنس.';
      const out = await run60(T60, t, 'حب الوطن من الإيمان', ruling);
      ok('B4B-60 sibling · «' + label + '» beside a credit the prose wrote: «(لا يثبت مرفوعا)» stands', out.includes('(' + L.NOT_RAISED + ')'), out);
    }
    const sound = await run60(T60, W60, SEEN, 'صحيح');
    ok('B4B-60 control · a grade that is not a denial is still withheld beside the prose\'s own credit (§٢)',
      sound === W60, sound);
    const bare = 'قال رسول الله صلى الله عليه وسلم: «' + SEEN + '».';
    ok('B4B-60 control · with no credit in the prose, the denial is written exactly as before',
      (await run60(T60, bare, SEEN, 'باطل')).includes('(' + L.NOT_RAISED + ')'));
    const src60 = require('fs').readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8').replace(/\r\n/g, '\n');
    const seam60 = '    if (stated && parenthetical.text === NOT_RAISED) {\n      problems.push(TAKHRIJ_PROSE_ATTRIBUTION);\n    } else if (stated) {\n';
    const mutated60 = src60.split(seam60).join('    if (stated) {\n');
    ok('MUTANT B4B-60 seam applied', mutated60 !== src60);
    const tmp60 = require('fs').mkdtempSync(path.join(require('os').tmpdir(), 'ustaz-b4b60-mut-'));
    try {
      const f60 = path.join(tmp60, 'takhrij.mjs');
      require('fs').writeFileSync(f60, mutated60.replace(/from\s+(['"])(\.[^'"]*)\1/gu,
        (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/\\/g, '/') + q), 'utf8');
      const mod = await import('file:///' + f60.replace(/\\/g, '/'));
      ok('MUTANT KILLED: without [b4b-60] the denial is withheld and the matn stands bare again',
        (await run60(mod, W60, SEEN, 'باطل')) === W60);
    } finally {
      try { require('fs').rmSync(tmp60, { recursive: true, force: true }); } catch { /* temp only */ }
    }
  }
  // ── ORDER 53 item 3 (row 20) · THE FOURTH DOOR: ONE WELDED LETTER ────────────────────────────────────
  // MEASURED at d4872e8: a quotation and an atom that differ in one word by one of the five letters Arabic welds to the front of a word (ب · و · ف · ل · ك — «بصيام» ⇆ «صيام») did not carry each other.
  // The owner's decision (22 Sep): a narrow fourth door — ONE letter on ONE word, every other word letter for letter. Measured over 449 real sayings of the two Sahihs and Abu Dawud against 777 atoms
  // of the three books (348,424 pairs): 0 false brackets, 1 true one gained (the Abu Dawud wording of the pre-emption hadith carried by Bukhari's); 145 quotations of the real answers × their evidence: 0 changed.
  console.log('\n--- ORDER53-3. ONE WELDED LETTER ---');
  {
    const T53 = await esm('lib/takhrij.js');
    const fs53 = require('fs');
    const os53 = require('os');
    const MODEL = 'إن الله يحب رفق في الأمر كله';
    for (const letter of ['ب', 'و', 'ف', 'ل', 'ك']) {
      ok('ORDER53-3 the atom welds «' + letter + '» to one word: it carries the quotation without it', T53.atomCarriesMatn('عن عائشة قال إن الله يحب ' + letter + 'رفق في الأمر كله', MODEL) === true);
      ok('ORDER53-3 ...and the quotation welds «' + letter + '» where the atom does not: the reverse is the same door', T53.atomCarriesMatn('عن عائشة قال إن الله يحب رفق في الأمر كله', 'إن الله يحب ' + letter + 'رفق في الأمر كله') === true);
    }
    ok('ORDER53-3 the order\'s own word: «بصيام» ⇆ «صيام» in the middle of the matn', T53.atomCarriesMatn('عن أبي هريرة قال أوصاني خليلي بصيام ثلاثة أيام من كل شهر وركعتي الضحى', 'أوصاني خليلي صيام ثلاثة أيام من كل شهر') === true);
    // what is NOT the door
    ok('ORDER53-3 control · a letter outside the five is another word', T53.atomCarriesMatn('عن عائشة قال إن الله يحب مرفق في الأمر كله', MODEL) === false);
    ok('ORDER53-3 control · two welded letters are two letters', T53.atomCarriesMatn('عن عائشة قال إن الله يحب وبرفق في الأمر كله', MODEL) === false);
    ok('ORDER53-3 control · two words each short of a letter are two words', T53.atomCarriesMatn('عن عائشة قال إن الله ويحب برفق في الأمر كله', MODEL) === false);
    ok('ORDER53-3 control · a letter inside the word is not a welded letter', T53.atomCarriesMatn('عن عائشة قال إن الله يحب رفقب في الأمر كله', MODEL) === false);
    ok('ORDER53-3 control · the word left without the letter must keep three letters', T53.atomCarriesMatn('عن عائشة قال إن الله يحب بيت في الأمر كله', 'إن الله يحب يت في الأمر كله') === false);
    ok('ORDER53-3 control · a missing word is a different text', T53.atomCarriesMatn('عن عائشة قال إن الله يحب برفق الأمر كله', MODEL) === false);
    ok('ORDER53-3 control · an extra word is a different text', T53.atomCarriesMatn('عن عائشة قال إن الله يحب برفق دائما في الأمر كله', MODEL) === false);
    ok('ORDER53-3 control · a commentator\'s sentence is not a narration, with the letter or without', T53.atomCarriesMatn('قال المصنف رحمه الله إن الله يحب برفق في الأمر كله', MODEL) === false);
    ok('ORDER53-3 control · a Companion\'s voice in the uncarried rest still refuses the anchor',
      T53.atomCarriesMatn('إن الله يحب برفق في الأمر كله', 'إن الله يحب رفق في الأمر قال عمر رضي الله عنه') === false);
    ok('ORDER53-3 the anchor path reads the letter too (a quotation longer than the atom\'s words)', T53.atomCarriesMatn('عن عائشة قال إن الله يحب برفق في الأمر كله', 'إن الله يحب رفق في الأمر كله وليس هذا في الكتاب') === true);
    ok('ORDER53-3 the exact reading did not move', T53.atomCarriesMatn('عن عائشة قال إن الله يحب رفق في الأمر كله', MODEL) === true);
    const src53 = fs53.readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8');
    const seams53 = [
      ['the five letters are six', "const WELDED_LETTERS = 'بوفلك';", "const WELDED_LETTERS = 'بوفلكم';", (mod) => mod.atomCarriesMatn('عن عائشة قال إن الله يحب مرفق في الأمر كله', MODEL) === false],
      ['the remainder may be short', 'short.length >= 3 &&', 'short.length >= 1 &&', (mod) => mod.atomCarriesMatn('عن عائشة قال إن الله يحب بيت في الأمر كله', 'إن الله يحب يت في الأمر كله') === false],
      ['two words may differ', 'if (diff === 1) return hw.slice', 'if (diff >= 1) return hw.slice', (mod) => mod.atomCarriesMatn('عن عائشة قال إن الله ويحب برفق في الأمر كله', MODEL) === false],
      ['the anchor is exact only', 'haystack.includes(anchor) ? anchor : weldedLetterWindow(haystack, anchor)', "haystack.includes(anchor) ? anchor : ''", (mod) => mod.atomCarriesMatn('عن عائشة قال إن الله يحب برفق في الأمر كله', 'إن الله يحب رفق في الأمر كله وليس هذا في الكتاب') === true],
    ];
    for (const [tag, from, to, killed] of seams53) {
      const mutated = src53.split(from).join(to);
      ok('MUTANT ORDER53-3 ' + tag + ' seam applied', mutated !== src53);
      const tmp = fs53.mkdtempSync(path.join(os53.tmpdir(), 'ustaz-o533-mut-'));
      try {
        const f = path.join(tmp, 'takhrij.mjs');
        fs53.writeFileSync(f, mutated.replace(/from\s+(['"])(\.[^'"]*)\1/gu,
          (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/\\/g, '/') + q), 'utf8');
        const mod = await import('file:///' + f.replace(/\\/g, '/'));
        ok('MUTANT KILLED: without ORDER53-3 ' + tag + ' the door is as it was or as it must not be', killed(mod) === false);
      } finally {
        try { fs53.rmSync(tmp, { recursive: true, force: true }); } catch { /* temp only */ }
      }
    }
  }
  // ── ORDER 54 item 2 (row 52) · A QUOTATION WHOSE STATED SPEAKER IS NOT THE PROPHET ﷺ OPENS NO TARGET ─────────────────────────────────────
  // MEASURED at 9a7a6d3 (preview 53, question 6): «… دخلوا على النبي ﷺ فقالوا: «السام عليكم» (أحمد · لم يوقف على حكم)»: the Jews' greeting got a bracket because the Prophet ﷺ is named earlier in the sentence.
  // The rule: «فقالوا» / «فقال رجل» / «فقال أعرابي» standing after the last Prophetic frame, with no later verb of saying before the quotation, means the quotation is that speaker's. 129 real answers and 819 real atoms
  // of the Sahihayn, the Sunan and the Muwatta (2373 targets): the false bracket and one non-Prophetic quotation of al-Bukhari fall, 0 true brackets. «فقالت» was measured and NOT built (see lib/takhrij.js).
  console.log('\n--- ORDER54-2. A QUOTATION WHOSE SPEAKER IS NOT THE PROPHET ﷺ ---');
  {
    const T54 = await esm('lib/takhrij.js');
    const fs54 = require('fs');
    const os54 = require('os');
    const both54 = (matn) => lookupOf({ [matn]: { matn, subjectIds: ['FC-000645', 'FC-000648'], atoms: [atomFor(matn, 'أبي هريرة'), atomFor(matn, 'أبي هريرة')] } });
    const say54 = async (mod, text, matn) => (await mod.applyTakhrij(text, { env: ON, lookup: both54(matn) })).text;
    const BRACKET = '(' + L.AGREED_UPON + ')';
    const GREET = 'السلام عليك يا محمد وعلى من معك من المؤمنين';
    const WORDS = 'إن الله يحب الرفق في الأمر كله وهو يعطي عليه ما لا يعطي على العنف';
    const bare = (matn, lead) => lead + ' «' + matn + '».';
    for (const [id, lead] of [
      ['فقالوا', 'دخل رهط من اليهود على النبي صلى الله عليه وسلم فقالوا:'],
      ['وقالوا', 'وجاء قوم إلى النبي صلى الله عليه وسلم وقالوا:'],
      ['فقال رجل', 'وجاء رجل إلى النبي صلى الله عليه وسلم فقال رجل:'],
      ['فقال أعرابي', 'ودخل الأعرابي على النبي صلى الله عليه وسلم فقال أعرابي:'],
    ]) {
      const text = bare(GREET, lead);
      const out = await say54(T54, text, GREET);
      ok('ORDER54-2 «' + id + '» after the Prophet ﷺ is named: the quotation is theirs, no bracket is written', out === text && !out.includes(BRACKET), out);
    }
    // controls: the Prophet's own words keep their target
    for (const [id, text] of [
      ['«فقال لها النبي ﷺ: «…»» after «فقالوا»', 'دخل رهط من اليهود على النبي صلى الله عليه وسلم فقالوا: السام عليكم، فقال لها النبي صلى الله عليه وسلم: «' + WORDS + '».'],
      ['«قال رسول الله ﷺ: «…»»', 'قال رسول الله صلى الله عليه وسلم: «' + WORDS + '».'],
      ['the dialogue turn «فقالوا: نعم، فقال: «…»»', 'قال النبي صلى الله عليه وسلم لأصحابه كلاما كثيرا فقالوا: نعم يا أبا القاسم، فقال: «' + WORDS + '».'],
      ['a wife narrating: «عن ميمونة زوج النبي ﷺ قالت: «…»» (why «فقالت» is not in the list)', 'عن ميمونة زوج النبي صلى الله عليه وسلم قالت: «' + WORDS + '».'],
    ]) {
      const out = await say54(T54, text, WORDS);
      ok('ORDER54-2 control · ' + id + ' keeps its bracket', out.includes(BRACKET), out);
    }
    ok('ORDER54-2 the target list itself: the greeting after «فقالوا» is no target; the Prophet\'s words after it are one',
      T54.findTargets(bare(GREET, 'دخل رهط من اليهود على النبي صلى الله عليه وسلم فقالوا:')).targets.length === 0
      && T54.findTargets('دخل رهط من اليهود على النبي صلى الله عليه وسلم فقالوا: «' + GREET + '» فقال النبي صلى الله عليه وسلم: «' + WORDS + '».').targets.length === 1);
    const src54 = fs54.readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8').replace(/\r\n/g, '\n');
    const seams54 = [
      ['the list of other speakers is emptied', "alternation(['قالوا', 'قال رجل', 'قال أعرابي'])", "alternation(['zzz'])",
        async (mod) => (await say54(mod, bare(GREET, 'دخل رهط من اليهود على النبي صلى الله عليه وسلم فقالوا:'), GREET)).includes(BRACKET)],
      ['the turn of the dialogue is not read', '  return !SAYING_VERB_AFTER_RE.test(segment.slice(last.index + last[0].length));', '  return true;',
        async (mod) => !(await say54(mod, 'قال النبي صلى الله عليه وسلم لأصحابه كلاما كثيرا فقالوا: نعم يا أبا القاسم، فقال: «' + WORDS + '».', WORDS)).includes(BRACKET)],
    ];
    for (const [tag, from, to, killed] of seams54) {
      const mutated = src54.split(from).join(to);
      ok('MUTANT ORDER54-2 ' + tag + ' seam applied', mutated !== src54);
      const tmp = fs54.mkdtempSync(path.join(os54.tmpdir(), 'ustaz-o542-mut-'));
      try {
        const file = path.join(tmp, 'takhrij.mjs');
        fs54.writeFileSync(file, mutated.replace(/from\s+(['"])(\.[^'"]*)\1/gu,
          (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/\\/g, '/') + q), 'utf8');
        const mod = await import('file:///' + file.replace(/\\/g, '/'));
        ok('MUTANT KILLED: without ORDER54-2 ' + tag + ' the row it guards flips', (await killed(mod)) === true);
      } finally {
        try { fs54.rmSync(tmp, { recursive: true, force: true }); } catch { /* temp only */ }
      }
    }
  }



  // ── brain35 B-2 (c) (2026-11-06; DIAG 35.4) · THE PARENTHESES STAND OUTSIDE THE QUOTATION ───────────────────────
  // Measured on the delivered answers: the matched matn was one clause of a running quotation and the parentheses landed
  // mid-dialogue (Q05 «أتُؤدّين زكاة هذا؟» (النسائي · …) قالت: لا»), mid-sentence inside the quotation (Q36), inside a du'a
  // (Q35), and on a clause the matn does not cover (Q00 «وهو مذهب الحنفية (ابن خزيمة · صحيح)»).
  {
    const TK = await esm('lib/takhrij.js');
    const q05 = 'فقال لها: «أتؤدين زكاة هذا؟ قالت: لا، قال: فيسرك أن يسورك الله بهما سوارين من نار؟»';
    const inner = { start: q05.indexOf('أتؤدين'), end: q05.indexOf('؟') + 1, matn: 'أتؤدين زكاة هذا' };
    const s05 = TK.parentheticalSlot(q05, inner);
    ok('B-2c Q05: the parentheses of a matn inside a running quotation go after its CLOSING guillemet, not mid-dialogue',
      !!s05 && s05.at === q05.lastIndexOf('»') + 1 && s05.at > inner.end, JSON.stringify(s05));
    const q36 = 'قال صلى الله عليه وسلم: «من لبس ثوب شهرة في الدنيا ألبسه الله ثوب مذلة يوم القيامة».';
    const m36 = { start: q36.indexOf('من لبس'), end: q36.indexOf('الدنيا') + 'الدنيا'.length, matn: 'من لبس ثوب شهرة في الدنيا' };
    const s36 = TK.parentheticalSlot(q36, m36);
    ok('B-2c Q36: the same, for a matn that is the opening clause of the quotation',
      !!s36 && s36.at === q36.lastIndexOf('»') + 1, JSON.stringify(s36));
    const whole = 'وفي الحديث: «إنما الأعمال بالنيات».';
    const mw = { start: whole.indexOf('«'), end: whole.indexOf('»') + 1, matn: 'إنما الأعمال بالنيات' };
    const sw = TK.parentheticalSlot(whole, mw);
    ok('B-2c a matn that IS the whole quotation keeps today\'s place, right after it, undeferred',
      !!sw && sw.at === mw.end && sw.deferred === false, JSON.stringify(sw));
    const q00 = 'وقد ثبت ذلك في السنة الصحيحة، وهو مذهب الحنفية.';
    const m00 = { start: 0, end: 'وقد ثبت ذلك'.length, matn: 'قد ثبت ذلك' };
    const s00 = TK.parentheticalSlot(q00, m00);
    ok('B-2c Q00: a deferred pair stops at the clause that opens a new claim («وهو مذهب الحنفية»), never on it',
      !!s00 && s00.at <= q00.indexOf('، وهو') + 1, JSON.stringify(s00));
    const ceiling = TK.parentheticalSlot(q05, inner, inner.end + 2);
    ok('B-2c the next matn\'s lead-in still fences the pair: no slot when the quotation ends past the ceiling', ceiling === null, JSON.stringify(ceiling));
    const src = require('fs').readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8');
    const seam = '  const enclosing = enclosingQuotation(value, target);';
    ok('B-2c mutant seam present', src.split(seam).length === 2);
    const os2 = require('os');
    const tmp = require("fs").mkdtempSync(path.join(os2.tmpdir(), 'ustaz-b2c-'));
    try {
      const file = path.join(tmp, 'takhrij.mjs');
      require("fs").writeFileSync(file, src.split(seam).join('  const enclosing = null; // mutant: the quotation does not fence the pair')
        .replace(/from\s+(['"])(\.[^'"]*)\1/gu, (_a, q, spec) => 'from ' + q + 'file:///' + path.resolve(REPO, 'lib', spec).replace(/\\/g, '/') + q), 'utf8');
      const mod = await import('file:///' + file.replace(/\\/g, '/'));
      const mut = mod.parentheticalSlot(q05, inner);
      ok('B-2c MUTANT KILLED: without the enclosing quotation the pair lands mid-dialogue again', !mut || mut.at < q05.lastIndexOf('»'), JSON.stringify(mut));
    } finally { try { require("fs").rmSync(tmp, { recursive: true, force: true }); } catch { /* temp only */ } }
  }
  // ── brain35 A-2 (2026-11-06; DIAG 35.11) · THE ASKED ROLES: collector, narrator, grader ─────────────────────────
  // «ومن خرّجه؟» asked and no collector reached the reader: the server writes the scoped collector sentence once; a released
  // collector list, a head that names the book, or a question that asks no collector -> nothing. Over the captured texts.
  {
    const BW2A2 = await esm('lib/before-writing-v2.js');
    const LED = JSON.parse(require('fs').readFileSync(path.join(REPO, 'fixtures/brain35-ledger-cases.json'), 'utf8'));
    const byId = (id) => LED.cases.find((c) => c.id === id);
    const q33 = byId('Q33');
    const got33 = BW2A2.completionLedger({ question: q33.question, released: q33.input.released });
    ok('A-2 Q33 «ومن رواه؟» with no collector released -> the collector sentence, once', got33.length === 1 && got33[0] === BW2A2.LEDGER_COLLECTOR_SENTENCE, JSON.stringify(got33));
    ok('A-2 Q33 the sentence is the order\'s, byte for byte', BW2A2.LEDGER_COLLECTOR_SENTENCE === "وأما من خرّجه: فلم تُثبت المكتبة لهذا اللفظ مخرِّجًا في الكتب التي بُحث فيها.");
    const q37 = byId('Q37');
    ok('A-2 Q37 (the collector list released) -> nothing', BW2A2.completionLedger({ question: q37.question, released: q37.input.released }).length === 0);
    const q10 = byId('Q10');
    ok('A-2 a question without «من خرّجه» -> nothing', BW2A2.completionLedger({ question: q10.question, released: q10.input.released }).length === 0);
    ok('A-2 a collector named by the library head counts as answered', BW2A2.completionLedger({ question: q33.question, released: q33.input.released, leadLine: 'تخريج الحديث: أبو داود.' }).length === 0);
    ok('A-2 a collector named by the direct block counts as answered', BW2A2.completionLedger({ question: q33.question, released: q33.input.released, aboveText: 'رواه الترمذي في جامعه.' }).length === 0);
    const qn = 'ما صحة حديث «حب الوطن من الإيمان» ومن راويه؟';
    ok('A-2 «من راويه؟» with no narrator named -> the narrator sentence (and the grader is named, so no grader sentence)',
      JSON.stringify(BW2A2.completionLedger({ question: qn, released: q33.input.released })) === JSON.stringify([BW2A2.LEDGER_NARRATOR_SENTENCE]));
    const qg = 'ما صحة حديث «حب الوطن من الإيمان»؟';
    ok('A-2 a grade asked with no grader named anywhere -> the grader sentence', JSON.stringify(BW2A2.completionLedger({ question: qg, released: 'الحديث مشهور على الألسنة ومعناه فيه نظر.' })) === JSON.stringify([BW2A2.LEDGER_GRADER_SENTENCE]));
    ok('A-2 a grade asked and graded («ضعفه الألباني») -> nothing', BW2A2.completionLedger({ question: qg, released: 'ضعفه الألباني في السلسلة الضعيفة.' }).length === 0);    // ── brain35-2 F5 (2026-11-07; DIAG2 R3) · A GRADE STATED AT THE HEAD COUNTS AS ANSWERED ───────────────────────────
    // MEASURED (DIAG2 R3, P10): the writer's first unit «ليس صحيحا بل موضوع.» names no grader, so the ledger wrote «وأما الحكم
    // عليه فلم أقف على من حكم عليه بعينه» under a head that had already graded the hadith. A grade the answer states in its own
    // voice on its first line (within 80 characters, no heading) now counts as answered: the grader sentence is withheld, the
    // collector sentence stays. graderNamed also reads the grader's verb shapes («جزم X بضعفه», «حكم X بالوضع»), and its grade
    // vocabulary gains «لا أصل له», «باطل», «منكر», «ضعيف جدا», «حسن لغيره», «صحيح لغيره» in every place it is read.
    {
      const LEDGER = await esm('lib/completion-ledger.js');
      const P10 = 'ما درجة حديث «اطلبوا العلم من المهد إلى اللحد»؟ ومن أخرجه؟';
      const P10_HEAD = 'ليس صحيحا بل موضوع.';
      const P10_SHAPE = P10_HEAD + ' هذا اللفظ لا يثبت عن النبي صلى الله عليه وسلم، وإنما هو من كلام بعض الناس.';
      const got10 = BW2A2.completionLedger({ question: P10, released: P10_SHAPE });
      ok('F5a the P10 shape (a «موضوع» head, no lead line, no grader) -> the collector sentence only', got10.length === 1 && got10[0] === BW2A2.LEDGER_COLLECTOR_SENTENCE, JSON.stringify(got10));
      ok('F5a ...and the collector sentence is byte-equal to A-2\'s', BW2A2.LEDGER_COLLECTOR_SENTENCE === "وأما من خرّجه: فلم تُثبت المكتبة لهذا اللفظ مخرِّجًا في الكتب التي بُحث فيها." && LEDGER.LEDGER_COLLECTOR_SENTENCE === BW2A2.LEDGER_COLLECTOR_SENTENCE);
      ok('F5b «هذا الحديث لا أصل له.» at the head -> no grader sentence', BW2A2.completionLedger({ question: qg, released: 'هذا الحديث لا أصل له. وقد بحثت عنه في الكتب المسندة فلم أجده.' }).length === 0);
      ok('F5c a grade stated only in the third paragraph -> the sentence stays (the head test reads the head)',
        JSON.stringify(BW2A2.completionLedger({ question: qg, released: 'الحديث مشهور على الألسنة ومعناه فيه نظر.\n\nوقد بُحث عنه في الكتب المسندة.\n\nوالحديث ضعيف.' })) === JSON.stringify([BW2A2.LEDGER_GRADER_SENTENCE]));
      ok('F5d «وضعه ابن الجوزي» / «حكم عليه الألباني بالوضع» -> nothing (unchanged), and «جزم الألباني بضعفه» names a grader too',
        BW2A2.completionLedger({ question: qg, released: 'وقد بحث عنه أهل العلم. وضعه ابن الجوزي في الموضوعات.' }).length === 0
        && BW2A2.completionLedger({ question: qg, released: 'وقد بحث عنه أهل العلم. حكم عليه الألباني بالوضع.' }).length === 0
        && BW2A2.completionLedger({ question: qg, released: 'وقد بحث عنه أهل العلم. جزم الألباني بضعفه في الضعيفة.' }).length === 0
        && BW2A2.graderNamed('جزم الألباني بضعفه') === true && BW2A2.graderNamed('قال الذهبي: حسن لغيره') === true && BW2A2.graderNamed('قال الألباني: ضعيف جدا') === true);
      ok('F5e gradeStatedAtHead reads the first non-heading line within 80 characters, and nothing beyond',
        LEDGER.gradeStatedAtHead(P10_SHAPE) === true && LEDGER.gradeStatedAtHead('### تخريج الحديث\nهذا الحديث لا أصل له.') === true
        && LEDGER.gradeStatedAtHead('الحديث مشهور على الألسنة.\n\nوالحديث ضعيف.') === false
        && LEDGER.gradeStatedAtHead('هذا الحديث مما يتداوله الناس في المجالس والخطب والكتب المدرسية وفي المواعظ المنتشرة على الألسنة في كل مكان من غير بحث، وهو ضعيف.') === false
        && LEDGER.gradeStatedAtHead('') === false && LEDGER.gradeStatedAtHead('ضعيف') === true);
      ok('F5e ...and a negated head («ليس بصحيح», «لا يصح») is a grade stated too', LEDGER.gradeStatedAtHead('هذا الحديث ليس بصحيح.') === true && LEDGER.gradeStatedAtHead('لا يصح هذا اللفظ عن النبي ﷺ.') === true);
      // the mutant: gradeStatedAtHead false -> the P10 row red
      {
        const fsM = require('fs'); const { pathToFileURL } = require('url');
        const srcG = fsM.readFileSync(path.join(REPO, 'lib/completion-ledger.js'), 'utf8').replace(/\r\n/g, '\n');
        const seamG = 'export function gradeStatedAtHead(text) {';
        ok('F5 mutant seam present once', srcG.split(seamG).length === 2);
        const tmpG = path.join(REPO, 'lib', '.mut-f5-head.mjs');
        fsM.writeFileSync(tmpG, srcG.split(seamG).join('export function gradeStatedAtHead(text) {\n  return false; // mutant: no head states a grade').replace(/from\s+(['"])(\.[^'"]*)\1/gu,
          (_a, q, spec) => 'from ' + q + pathToFileURL(path.resolve(REPO, 'lib', spec)).href + q));
        let MG = null;
        try { MG = await import(pathToFileURL(tmpG).href + '?m=' + Date.now()); } catch (e) { MG = null; } finally { fsM.rmSync(tmpG, { force: true }); }
        ok('F5 mutant loads', !!MG);
        ok('F5 MUTANT KILLED: with the head test false the P10 shape draws the grader sentence again',
          !!MG && MG.completionLedger({ question: P10, released: P10_SHAPE }).length === 2, MG ? JSON.stringify(MG.completionLedger({ question: P10, released: P10_SHAPE })) : 'no module');
      }
    }

    // ── brain35-5 Z1 (2026-11-08; DIAG4 C3) · THE GRADE VOCABULARY KNOWS THE HEAD'S OWN VERDICT FORMS ───────────────────
    // MEASURED (DIAG4 H3, preview Q3): the head «هذا الحديث ليس بحديث …، ونسبته إليه غير صحيحة.» carries no GRADE_VOCAB form
    // («ليس بحديث» is not in the list; the feminine ة breaks the boundary after «صحيح»), so gradeStatedAtHead was false and the
    // ledger wrote «وأما الحكم عليه فلم أقف على من حكم عليه بعينه.» under a head that had graded the hadith. The vocabulary
    // gains the head's own forms, read in the five places it is read: مكذوب · ليس له أصل · لا أعلم له أصلا · ليس بحديث ·
    // غير صحيح(ة) · غير ثابت(ة) · شاذ · معلول · مرسل · منقطع · ثابت · رجاله ثقات. The strings are the DIAG4 H3 harness's.
    {
      const LEDGER = await esm('lib/completion-ledger.js');
      const Q3 = 'ما درجة حديث «اطلبوا العلم ولو بالصين» وما حكم العلماء عليه؟';
      const led = (released) => LEDGER.completionLedger({ question: Q3, released });
      ok('Z1a «هذا الحديث ليس بحديث.» at the head of an answer to Q3 -> no grader sentence', led('هذا الحديث ليس بحديث.').length === 0, JSON.stringify(led('هذا الحديث ليس بحديث.')));
      const WITNESS_HEADS = [
        'هذا الحديث ليس بحديث عن النبي صلى الله عليه وسلم، ونسبته إليه غير صحيحة.',
        'هذا الحديث ليس بحديث، بل هو من كلام بعض الناس، ونسبته إلى النبي صلى الله عليه وسلم غير صحيحة.',
        'هذا الحديث ليس بحديث ثابت، والرواية به عن النبي صلى الله عليه وسلم غير صحيحة.',
      ];
      ok('Z1b the three reconstructed witness heads («ليس بحديث … غير صحيحة») -> no grader sentence on any',
        WITNESS_HEADS.every((h) => led(h).length === 0 && LEDGER.gradeStatedAtHead(h) === true), JSON.stringify(WITNESS_HEADS.map((h) => led(h))));
      const NEW_FORMS = ['ليس بحديث', 'غير صحيحة', 'مكذوب', 'ثابت', 'مرسل', 'شاذ', 'ليس له أصل', 'لا أعلم له أصلا', 'غير ثابت', 'غير ثابتة', 'معلول', 'منقطع', 'رجاله ثقات'];
      for (const f of NEW_FORMS) {
        const h1 = 'هذا الحديث ' + f + '.';
        const h2 = 'حديث «اطلبوا العلم ولو بالصين» ' + f + '.';
        ok('Z1c the form «' + f + '» as the head («هذا الحديث <form>.» and «حديث «…» <form>.») -> a grade stated, no grader sentence',
          LEDGER.gradeStatedAtHead(h1) === true && LEDGER.gradeStatedAtHead(h2) === true && led(h1).length === 0 && led(h2).length === 0,
          JSON.stringify([LEDGER.gradeStatedAtHead(h1), LEDGER.gradeStatedAtHead(h2), led(h1), led(h2)]));
      }
      ok('Z1d «غير صحيح» stays green: «هذا الحديث غير صحيح.» -> a grade stated, no grader sentence (unchanged)',
        LEDGER.gradeStatedAtHead('هذا الحديث غير صحيح.') === true && led('هذا الحديث غير صحيح.').length === 0);
      const NO_GRADE_HEAD = 'ورد هذا اللفظ في كتب الأدب والمواعظ ضمن أحاديث جمعت في باب الجهاد وحب الأوطان، وتداوله الناس على الألسنة.';
      ok('Z1e a head with no verdict form («ورد هذا اللفظ في كتب الأدب …») -> the grader sentence (unchanged)',
        JSON.stringify(led(NO_GRADE_HEAD)) === JSON.stringify([LEDGER.LEDGER_GRADER_SENTENCE]) && LEDGER.gradeStatedAtHead(NO_GRADE_HEAD) === false, JSON.stringify(led(NO_GRADE_HEAD)));
      ok('Z1f the F5 heads unchanged: «هذا الحديث لا أصل له.», «ليس صحيحا بل موضوع.», «هذا الحديث ليس بصحيح.» -> a grade stated; «متفق عليه» alone is no grade word',
        led('هذا الحديث لا أصل له. وقد بحثت عنه في الكتب المسندة فلم أجده.').length === 0 && LEDGER.gradeStatedAtHead('ليس صحيحا بل موضوع.') === true
        && LEDGER.gradeStatedAtHead('هذا الحديث ليس بصحيح.') === true && LEDGER.gradeStatedAtHead('هذا الحديث متفق عليه.') === false);
      ok('Z1g graderNamed reads the new forms in the grader frames too: «قال الألباني: ثابت», «قال الألباني: ليس بحديث», «عند الألباني: مكذوب»',
        LEDGER.graderNamed('قال الألباني: ثابت') === true && LEDGER.graderNamed('قال الألباني: ليس بحديث') === true && LEDGER.graderNamed('عند الألباني: مكذوب') === true
        && LEDGER.graderNamed('قال الذهبي: حسن لغيره') === true && LEDGER.graderNamed('قال الألباني في كتابه كلاما طويلا') === false);
      // the mutant: «ليس\s+بحديث|» removed from GRADE_VOCAB -> Z1a's shape draws the grader sentence again
      {
        const fsM = require('fs'); const { pathToFileURL } = require('url');
        const srcG = fsM.readFileSync(path.join(REPO, 'lib/completion-ledger.js'), 'utf8').replace(/\r\n/g, '\n');
        const seamZ1 = 'ليس\\\\s+بحديث|';
        ok('Z1 mutant seam present once', srcG.split(seamZ1).length === 2);
        const tmpZ1 = path.join(REPO, 'lib', '.mut-z1-vocab.mjs');
        fsM.writeFileSync(tmpZ1, srcG.split(seamZ1).join('').replace(/from\s+(['"])(\.[^'"]*)\1/gu,
          (_a, q, spec) => 'from ' + q + pathToFileURL(path.resolve(REPO, 'lib', spec)).href + q));
        let MZ1 = null;
        try { MZ1 = await import(pathToFileURL(tmpZ1).href + '?m=' + Date.now()); } catch (e) { MZ1 = null; } finally { fsM.rmSync(tmpZ1, { force: true }); }
        ok('Z1 mutant loads', !!MZ1);
        ok('Z1 MUTANT KILLED: without «ليس بحديث» in the vocabulary the Z1a head draws the grader sentence again',
          !!MZ1 && JSON.stringify(MZ1.completionLedger({ question: Q3, released: 'هذا الحديث ليس بحديث.' })) === JSON.stringify([MZ1.LEDGER_GRADER_SENTENCE]),
          MZ1 ? JSON.stringify(MZ1.completionLedger({ question: Q3, released: 'هذا الحديث ليس بحديث.' })) : 'no module');
      }
    }

    // ── FIX5D F-D1 (2026-11-09; DIAG5 D1, preview Q7) · THE TAKHRIJ ENTRY CARRIES EVERY PROVED COMPANION ──────────────────────────
    // MEASURED (DIAG5 H1): the engine's entry carried ONE `companion`, so a credit naming another Companion the books prove for a
    // mutawatir hadith (V6: al-Mughira) was refused (takhrij_refused) and the answer collapsed to the ladder head and the matn. The entry
    // now carries `companions` (every Companion the ladder rows name for the matn; `companion` unchanged), the BW2 wrapper passes the list,
    // and takhrijProves accepts a narrator named in ANY of them. A Companion in no proving row (V3: Ali) is still refused. The stub is H1's
    // (before-writing-v2's wrapper shape) with the list; the rows and variants are H1's SYNTHETIC ones.
    {
      const UNITS_D1 = await esm('lib/bw2-units.js');
      const TK_D1 = await esm('lib/takhrij.js');
      const Q7_D1 = "ما صحة حديث \"من كذب عليّ متعمدًا فليتبوأ مقعده من النار\" ومن رواه؟";
      const LEAD_D1 = "تخريج الحديث: البخاري ومسلم.";
      const ROWS_D1 = [{"ref":3,"kind":"lib_book","title":"صحيح البخاري","bookTitle":"صحيح البخاري","author":"البخاري","locator":"","recordId":"SYNTHETIC-B110","fullText":"صحيح البخاري، كتاب العلم، باب إثم من كذب على النبي صلى الله عليه وسلم. حدثنا موسى قال حدثنا أبو عوانة عن أبي حصين عن أبي صالح عن أبي هريرة عن النبي صلى الله عليه وسلم قال: «تسموا باسمي ولا تكتنوا بكنيتي، ومن رآني في المنام فقد رآني، فإن الشيطان لا يتمثل في صورتي، ومن كذب علي متعمدا فليتبوأ مقعده من النار»","text":"صحيح البخاري، كتاب العلم، باب إثم من كذب على النبي صلى الله عليه وسلم. حدثنا موسى قال حدثنا أبو عوانة عن أبي حصين عن أبي صالح عن أبي هريرة عن النبي صلى الله عليه وسلم قال: «تسموا باسمي ولا تكتنوا بكنيتي، ومن رآني في المنام فقد رآني، فإن الشيطان لا يتمثل في صورتي، ومن كذب علي متعمدا فليتبوأ مقعده من النار»","passage":"صحيح البخاري، كتاب العلم، باب إثم من كذب على النبي صلى الله عليه وسلم. حدثنا موسى قال حدثنا أبو عوانة عن أبي حصين عن أبي صالح عن أبي هريرة عن النبي صلى الله عليه وسلم قال: «تسموا باسمي ولا تكتنوا بكنيتي، ومن رآني في المنام فقد رآني، فإن الشيطان لا يتمثل في صورتي، ومن كذب علي متعمدا فليتبوأ مقعده من النار»","url":""},{"ref":7,"kind":"lib_book","title":"صحيح مسلم","bookTitle":"صحيح مسلم","author":"مسلم","locator":"","recordId":"SYNTHETIC-M3","fullText":"صحيح مسلم، المقدمة، باب تغليظ الكذب على رسول الله صلى الله عليه وسلم. حدثنا محمد بن عبيد الغبري قال حدثنا أبو عوانة عن أبي حصين عن أبي صالح عن أبي هريرة قال: قال رسول الله صلى الله عليه وسلم: «من كذب علي متعمدا فليتبوأ مقعده من النار»","text":"صحيح مسلم، المقدمة، باب تغليظ الكذب على رسول الله صلى الله عليه وسلم. حدثنا محمد بن عبيد الغبري قال حدثنا أبو عوانة عن أبي حصين عن أبي صالح عن أبي هريرة قال: قال رسول الله صلى الله عليه وسلم: «من كذب علي متعمدا فليتبوأ مقعده من النار»","passage":"صحيح مسلم، المقدمة، باب تغليظ الكذب على رسول الله صلى الله عليه وسلم. حدثنا محمد بن عبيد الغبري قال حدثنا أبو عوانة عن أبي حصين عن أبي صالح عن أبي هريرة قال: قال رسول الله صلى الله عليه وسلم: «من كذب علي متعمدا فليتبوأ مقعده من النار»","url":""}]; // SYNTHETIC (H1 set A)
      const V0_D1 = "قال رسول الله صلى الله عليه وسلم: «من كذب علي متعمدا فليتبوأ مقعده من النار» [[1]].";
      const V_D1 = {"V1":"حديث صحيح متواتر، رواه البخاري ومسلم [[1]].","V2":"حديث صحيح متواتر، رواه البخاري ومسلم عن أبي هريرة رضي الله عنه [[1]].","V3":"حديث صحيح متواتر، رواه البخاري ومسلم عن علي بن أبي طالب رضي الله عنه [[1]].","V6":"حديث صحيح متواتر، رواه البخاري ومسلم عن المغيرة بن شعبة رضي الله عنه [[1]]."}; // SYNTHETIC (H1)
      const LIST_D1 = ["أبو هريرة","المغيرة بن شعبة"];
      const KEY_D1 = "فليتبوأ مقعده من النار";
      const stubD1 = (companion, companions) => async (text) => {
        const entries = []; const proofs = []; const sourced = []; let value = text;
        for (const t of TK_D1.findTargets(text).targets) {
          if (!TK_D1.foldArabic(t.matn).includes(TK_D1.foldArabic(KEY_D1))) continue;
          entries.push({ matn: t.matn, books: ['البخاري', 'مسلم'], companion, ...(companions ? { companions } : {}) });
          sourced.push(t.matn);
          proofs.push({ title: 'صحيح البخاري', passage: 'صحيح البخاري ' + t.matn }, { title: 'صحيح مسلم', passage: 'صحيح مسلم ' + t.matn });
          const quoted = '\u00ab' + t.matn + '\u00bb';
          if (value.includes(quoted) && !value.includes(quoted + ' (متفق عليه)')) value = value.replace(quoted, quoted + ' (متفق عليه)');
        }
        return { text: value, proofs, sourced, entries };
      };
      const playD1 = async (mod, units, companions) => {
        const sent = [];
        const rel = mod.createBw2Releaser({ rows: ROWS_D1.map((r, i) => ({ ...r, ref: i + 1 })), mode: 'brief', emit: (p) => { sent.push(p); return true; }, takhrij: stubD1(LIST_D1[0], companions), cards: null,
          askedMatn: mod.askedHadithOf(Q7_D1), sourceQuestion: mod.asksHadithSource(Q7_D1), leadLine: LEAD_D1, holdUncitedRulings: true, question: Q7_D1 });
        for (const u of units) rel.push(u + '\n\n');
        const sum = await rel.end();
        return { text: sent.join(''), held: sum.held, holds: sum.holds, released: sum.released };
      };
      const asciiD1 = (s) => String(s).replace(/[^\x20-\x7e]/g, '~').slice(0, 200);
      const v6 = await playD1(UNITS_D1, [V_D1.V6, V0_D1], LIST_D1);
      ok('F-D1a V6 (the credit names al-Mughira) with the stub\'s list [Abu Hurayra, al-Mughira]: released, nothing held', v6.held === 0 && v6.text.includes("المغيرة بن شعبة"), JSON.stringify(v6.holds) + ' ' + asciiD1(v6.text));
      const v2 = await playD1(UNITS_D1, [V_D1.V2, V0_D1], LIST_D1);
      ok('F-D1b V2 (Abu Hurayra) with the list: released, as with the one companion', v2.held === 0, JSON.stringify(v2.holds));
      const v3 = await playD1(UNITS_D1, [V_D1.V3, V0_D1], LIST_D1);
      ok('F-D1c V3 (Ali, in no proving row) with the list: held takhrij_refused, the matn released alone (unchanged)', v3.holds.takhrij_refused === 1 && v3.held === 1, JSON.stringify(v3.holds));
      const v0 = await playD1(UNITS_D1, [V0_D1], LIST_D1);
      const v0one = await playD1(UNITS_D1, [V0_D1], null);
      ok('F-D1d V0 alone (the matn block): byte-identical with and without the list', v0.text === v0one.text && v0.held === 0, asciiD1(v0.text));
      const v1 = await playD1(UNITS_D1, [V_D1.V1, V0_D1], LIST_D1);
      ok('F-D1e V1 (no Companion): released (unchanged)', v1.held === 0, JSON.stringify(v1.holds));
      const tkSrcD1 = require('fs').readFileSync(path.join(REPO, 'lib/takhrij.js'), 'utf8').split(String.fromCharCode(13, 10)).join(String.fromCharCode(10));
      const bwSrcD1 = require('fs').readFileSync(path.join(REPO, 'lib/before-writing-v2.js'), 'utf8').split(String.fromCharCode(13, 10)).join(String.fromCharCode(10));
      ok('F-D1f the engine\'s entry carries `companions` beside `companion` (a string, unchanged) and the BW2 wrapper passes it',
        tkSrcD1.includes('      companions: denied ? [] : provedCompanions(state.candidates, named.name),') && tkSrcD1.includes('      companion: named.name,\n')
        && bwSrcD1.includes("          companions: (Array.isArray(e.companions) ? e.companions : []).map((c) => String(c || '')).filter(Boolean),"));
      ok('F-D1g provedCompanions: every named candidate with a ladder row, the agreed one first, folded duplicates once; none without a row',
        typeof TK_D1.provedCompanions === 'function' && JSON.stringify(TK_D1.provedCompanions([{ name: LIST_D1[1], book: 'r1' }, { name: LIST_D1[0], book: 'r2' }, { name: LIST_D1[0], book: 'r3' }, { name: 'x', book: '' }], LIST_D1[0])) === JSON.stringify([LIST_D1[0], LIST_D1[1]]));
      {
        const srcC = require('fs').readFileSync(path.join(REPO, 'lib/bw2-units.js'), 'utf8').split(String.fromCharCode(13, 10)).join(String.fromCharCode(10));
        const seamC = '      companions.push(...mine.flatMap((entry) => [entry.companion, ...(Array.isArray(entry.companions) ? entry.companions : [])])';
        ok('F-D1 mutant seam present once', srcC.split(seamC).length === 2);
        const tmpC = path.join(REPO, 'lib', '.mut-fd1-list.mjs');
        require('fs').writeFileSync(tmpC, srcC.split(seamC).join('      companions.push(...mine.flatMap((entry) => [entry.companion, ...(Array.isArray(entry.companions) ? entry.companions.slice(0, 1) : [])]) /* mutant: the list cut to its first element */').replace(/from\s+(['"])(\.[^'"]*)\1/gu,
          (_a, q, spec) => 'from ' + q + require('url').pathToFileURL(path.resolve(REPO, 'lib', spec)).href + q));
        let MC = null;
        try { MC = await import(require('url').pathToFileURL(tmpC).href + '?m=' + Date.now()); } catch (e) { MC = null; } finally { require('fs').rmSync(tmpC, { force: true }); }
        ok('F-D1 mutant loads', !!MC);
        const mc = MC ? await playD1(MC, [V_D1.V6, V0_D1], LIST_D1) : null;
        ok('F-D1 MUTANT KILLED: with the list cut to its first element V6 is refused again', !!mc && mc.holds.takhrij_refused === 1, mc ? JSON.stringify(mc.holds) : 'no module');
      }
    }
    // ── brain35-5 Z8 (2026-11-08; DIAG4 C7) · A NARRATOR NAMED AFTER A COLLECTION IS A CLAIM THE ROW MUST CARRY ──────────────
    // MEASURED (DIAG4 H7, preview Q4): «الحديث ثابت صحيح، أخرجه البخاري عن علي.» -- the hadith is Abu Hurayra's; narratorsNamed read
    // «عن X» only with the Companion's prayer or in «من حديث X», so no narrator claim was made and the row proof never asked; and
    // had it asked, textNamesNarrator against the WHOLE row would have passed (علي بن عبد الله, al-Bukhari's shaykh, is the FIRST
    // name of the isnad). Now: «عن X» after a collection named earlier in the clause names the narrator with or without the
    // prayer («عن طريق» excluded), and such a claim is compared with companionOfIsnad(row) -- the LAST «عن X» before the matn --
    // alone. The rows read the releaser's own row-proof decision through the BW2 diagnostic (hadith-row-proof). The isnad texts
    // are SYNTHETIC in al-Bukhari's style (DIAG4 H7's six; the twin is remote); the units are the DIAG4 H7 sentences.
    {
      const UNITS_Z8 = await esm('lib/bw2-units.js');
      const DG_Z8 = await esm('lib/bw2-diagnostic.js');
      const RC_Z8 = await esm('lib/route-classify.js');
      const ROUTE_FOLD = RC_Z8.normalizeArabic;
      const coi = (t) => (typeof UNITS_Z8.companionOfIsnad === 'function' ? UNITS_Z8.companionOfIsnad(t) : null); // null on a HEAD without the helper (the RED run)
      const asciiZ8 = (s) => String(s).replace(/[^\x20-\x7e]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
      const MATN_Z8 = 'من صام رمضان إيمانا واحتسابا غفر له ما تقدم من ذنبه';
      const ISNAD_2014_SYNTHETIC = 'حدثنا علي بن عبد الله حدثنا سفيان قال حفظناه وإنما حفظ من الزهري عن أبي سلمة عن أبي هريرة رضي الله عنه عن النبي صلى الله عليه وسلم قال: «من صام رمضان إيمانا واحتسابا غفر له ما تقدم من ذنبه»';
      const ROW_TEXT_SYNTHETIC = 'صحيح البخاري، كتاب الصوم، باب من صام رمضان إيمانا واحتسابا ونية. ' + ISNAD_2014_SYNTHETIC; // the served row names its book in its text
      const rowZ8 = { ref: 1, kind: 'lib_book', title: 'صحيح البخاري', bookTitle: 'صحيح البخاري', author: 'البخاري', locator: '', recordId: 'SYNTHETIC-2014', fullText: ROW_TEXT_SYNTHETIC, text: ROW_TEXT_SYNTHETIC, passage: ROW_TEXT_SYNTHETIC };
      // the releaser with the BW2 diagnostic on (its gate reads VERCEL_ENV at call time; restored after the block)
      const envBefore = process.env.VERCEL_ENV;
      process.env.VERCEL_ENV = 'preview';
      const probeZ8 = async (mod, unit) => {
        const diag = DG_Z8.createBw2Diagnostic({ headers: { 'x-ezik-diag': '1', 'x-vercel-id': 'dev::z8' } }, { question: 'q', consent: '2026-11-02-1', requestStartedAt: Date.now() });
        const out = [];
        const r = mod.createBw2Releaser({ rows: [rowZ8], emit: (p) => { out.push(p); return true; }, askedMatn: MATN_Z8, takhrij: async (text) => ({ text, entries: [] }), diagnostic: diag });
        r.push(unit + '\n');
        const sum = await r.end();
        let rowProof = null; let narrators = null; let lock = null;
        try {
          const cap = JSON.parse(diag.frames([]).map((f) => JSON.parse(f.split('\ndata: ')[1]).piece).join(''));
          for (const u of cap.units || []) for (const c of u.checks || []) {
            if (c.rule === 'hadith-row-proof') { rowProof = c.detail.found; narrators = c.detail.phrase && c.detail.phrase.narrators; }
            if (c.rule === 'takhrij-lock') lock = c.detail.result && c.detail.result.outcome;
          }
        } catch (e) { rowProof = 'capture failed: ' + e.message; }
        return { text: out.join(''), holds: sum.holds, released: sum.released, held: sum.held, rowProof, narrators, lock };
      };
      try {
        const WRONG = 'الحديث ثابت صحيح، أخرجه البخاري عن علي [[1]].';
        const RIGHT = 'الحديث ثابت صحيح، أخرجه البخاري عن أبي هريرة [[1]].';
        const PRAYED = 'الحديث ثابت صحيح، أخرجه البخاري عن أبي هريرة رضي الله عنه [[1]].';
        const wrong = await probeZ8(UNITS_Z8, WRONG);
        ok('Z8a SYNTHETIC-isnad row: «أخرجه البخاري عن علي» (the shaykh\'s name, not the Companion\'s) -> the claim names علي and the row does NOT prove it (hadith-row-proof found=false); the unit is held',
          wrong.rowProof === false && JSON.stringify(wrong.narrators) === JSON.stringify(['علي']) && wrong.held === 1 && !wrong.text.includes('عن علي'),
          JSON.stringify({ rowProof: wrong.rowProof, narrators: asciiZ8(JSON.stringify(wrong.narrators)), holds: wrong.holds }));
        const right = await probeZ8(UNITS_Z8, RIGHT);
        ok('Z8b «أخرجه البخاري عن أبي هريرة» (the Companion, no prayer) on the same row -> the claim names أبي هريرة and the row proves it (found=true)',
          right.rowProof === true && JSON.stringify(right.narrators) === JSON.stringify(['ابي هريره']), JSON.stringify({ rowProof: right.rowProof, narrators: asciiZ8(JSON.stringify(right.narrators)) }));
        const prayed = await probeZ8(UNITS_Z8, PRAYED);
        ok('Z8c «عن أبي هريرة رضي الله عنه» -> the claim names أبي هريرة and the row proves it (unchanged)',
          prayed.rowProof === true && JSON.stringify(prayed.narrators) === JSON.stringify(['ابي هريره']), JSON.stringify({ rowProof: prayed.rowProof, narrators: asciiZ8(JSON.stringify(prayed.narrators)) }));
        // FOUND, pinned as observed (not this item's): offline, the lock refuses a credit-only sentence whose row page does not carry the
        // credit's words, right narrator or wrong (the live path's takhrij runner supplies the proof pages); the row-proof decision above
        // is what this item changes.
        ok('Z8 observed: offline the lock refuses the credit-only sentence on this library row whatever the narrator (takhrij_refused), before and after',
          right.lock === 'REFUSED' && right.holds.takhrij_refused === 1 && prayed.holds.takhrij_refused === 1, JSON.stringify([right.lock, right.holds, prayed.holds]));
        ok('Z8d «أخرجه البخاري عن طريق مالك» makes no narrator claim; «عن علي» with no collection before it makes none either (unchanged)',
          UNITS_Z8.narratorsNamed('أخرجه البخاري عن طريق مالك.').length === 0 && UNITS_Z8.narratorsNamed('عن علي.').length === 0 && UNITS_Z8.narratorsNamed('الحديث ثابت عن علي.').length === 0);
        ok('Z8e the readers: «أخرجه البخاري عن علي» names علي; «رواه مسلم عن جابر» names جابر; «أخرجه البخاري عن علي بن عبد الله» names the four words; the prayed and «من حديث» forms as before',
          JSON.stringify(UNITS_Z8.narratorsNamed('الحديث ثابت صحيح، أخرجه البخاري عن علي.')) === JSON.stringify(['علي'])
          && JSON.stringify(UNITS_Z8.narratorsNamed('رواه مسلم عن جابر.')) === JSON.stringify(['جابر'])
          && JSON.stringify(UNITS_Z8.narratorsNamed('الحديث ثابت صحيح، أخرجه البخاري عن علي بن عبد الله.')) === JSON.stringify(['علي بن عبد الله'])
          && JSON.stringify(UNITS_Z8.narratorsNamed('الحديث ثابت صحيح، أخرجه البخاري ومسلم عن أبي هريرة رضي الله عنه.')) === JSON.stringify(['ابي هريره'])
          && JSON.stringify(UNITS_Z8.narratorsNamed('رواه البخاري من حديث أبي هريرة.')) === JSON.stringify(['ابي هريره']),
          asciiZ8(JSON.stringify([UNITS_Z8.narratorsNamed('الحديث ثابت صحيح، أخرجه البخاري عن علي.'), UNITS_Z8.narratorsNamed('رواه مسلم عن جابر.')])));
        const ISNADS_SYNTHETIC = [
          [ISNAD_2014_SYNTHETIC, 'ابي هريره'],
          ['حدثنا مسلم بن إبراهيم قال حدثنا هشام قال حدثنا يحيى عن أبي سلمة عن أبي هريرة قال: قال رسول الله صلى الله عليه وسلم: «من يقم ليلة القدر إيمانا واحتسابا غفر له ما تقدم من ذنبه»', 'ابي هريره'],
          ['حدثنا محمد بن المثنى حدثنا يحيى عن هشام قال أخبرني أبي عن عائشة رضي الله عنها قالت: …', 'عايشه'],
          ['حدثنا عبد الله بن يوسف أخبرنا مالك عن نافع عن ابن عمر رضي الله عنهما أن رسول الله صلى الله عليه وسلم قال: …', 'ابن عمر'],
          ['حدثنا علي حدثنا سفيان عن الزهري عن أنس بن مالك رضي الله عنه قال: …', 'انس بن مالك'],
          ['حدثنا محمد بن بشار حدثنا غندر حدثنا شعبة عن قتادة عن أبي نضرة عن أبي سعيد الخدري رضي الله عنه قال: …', 'ابي سعيد الخدري'],
        ];
        ok('Z8f companionOfIsnad on the DIAG4 H7 six SYNTHETIC Bukhari isnads -> the Companion each time (never the shaykh); the served row text too; a row with no «عن X» -> empty',
          ISNADS_SYNTHETIC.every(([isnad, companion]) => coi(isnad) === companion) && coi(ROW_TEXT_SYNTHETIC) === 'ابي هريره' && coi('ذهب جمهور الفقهاء إلى أن الأضحية سنة مؤكدة.') === '',
          asciiZ8(JSON.stringify(ISNADS_SYNTHETIC.map(([isnad]) => coi(isnad)))));
        ok('Z8g the whole-row reading would have passed علي (the shaykh is in the isnad); the Companion reading refuses it and carries أبي هريرة',
          UNITS_Z8.textNamesNarrator(ROUTE_FOLD(ISNAD_2014_SYNTHETIC), 'علي') === true && coi(ISNAD_2014_SYNTHETIC) !== null && UNITS_Z8.textNamesNarrator(coi(ISNAD_2014_SYNTHETIC), 'علي') === false
          && UNITS_Z8.textNamesNarrator(coi(ISNAD_2014_SYNTHETIC) || '', 'ابي هريره') === true);
        // the mutant: the takhrij frame forced false -> «عن علي» is nothing again and the row proves the narrator-less claim
        {
          const fsM = require('fs'); const { pathToFileURL } = require('url');
          const srcN = fsM.readFileSync(path.join(REPO, 'lib/bw2-units.js'), 'utf8').replace(/\r\n/g, '\n');
          const seamN = '      const takhrijFrame = head === AN && words.slice(0, i).some((w) => collectionsNamed(dropJoin(w), true).length > 0); // ITEM 35-D4 C7 (brain35-5 Z8)';
          ok('Z8 mutant seam present once', srcN.split(seamN).length === 2);
          const tmpN = path.join(REPO, 'lib', '.mut-z8-frame.mjs');
          fsM.writeFileSync(tmpN, srcN.split(seamN).join('      const takhrijFrame = false; // mutant: no takhrij frame is read').replace(/from\s+(['"])(\.[^'"]*)\1/gu,
            (_a, q, spec) => 'from ' + q + pathToFileURL(path.resolve(REPO, 'lib', spec)).href + q));
          let MN = null;
          try { MN = await import(pathToFileURL(tmpN).href + '?m=' + Date.now()); } catch (e) { MN = null; } finally { fsM.rmSync(tmpN, { force: true }); }
          ok('Z8 mutant loads', !!MN);
          const mw = MN ? await probeZ8(MN, WRONG) : null;
          ok('Z8 MUTANT KILLED: with the frame unread «أخرجه البخاري عن علي» names no narrator and the row proves the claim again',
            !!mw && mw.rowProof === true && JSON.stringify(mw.narrators) === JSON.stringify([]) && MN.narratorsNamed(WRONG).length === 0, mw ? JSON.stringify({ rowProof: mw.rowProof, narrators: mw.narrators }) : 'no module');
        }
      } finally {
        if (envBefore === undefined) delete process.env.VERCEL_ENV; else process.env.VERCEL_ENV = envBefore;
      }
    }

    // ── brain35-3 X2 (2026-11-07; DIAG3 D2 fix 2; owner D2: both fixes) · A LEAD LINE IS NOT THE HEAD ─────────────────
    // MEASURED (DIAG3 H2 (c), preview Q7): the first non-heading line was the disagreement frame («اختلفت الأقوال المنقولة …
    // والقول الآتي يخالف ما سبق:»), which ends on «:» and carries no grade word, so gradeStatedAtHead read it, found no grade
    // and the ledger wrote «وأما الحكم عليه فلم أقف على من حكم عليه بعينه.» under a unit that had graded the hadith. A line
    // ending on «:» (or «：») with no GRADE_VOCAB word is a lead line; the first non-lead line is the head. NOT (d): the
    // source-mark predicate is not added (owner decision D2).
    {
      const LEDGER = await esm('lib/completion-ledger.js');
      const FRAME = 'اختلفت الأقوال المنقولة في الحكم على هذا الحديث، والقول الآتي يخالف ما سبق:';
      const Q7 = 'ما درجة حديث «حب الوطن من الإيمان»؟ ومن أخرجه؟';
      const U1 = 'حديث «حب الوطن من الإيمان» لا يصح عن النبي صلى الله عليه وسلم، فهو حديث موضوع.';
      ok('X2a FRAME + «\\n\\n» + «…فهو حديث موضوع.» -> the head is the unit: true', LEDGER.gradeStatedAtHead(FRAME + '\n\n' + U1) === true);
      ok('X2b «الجواب:\\nالحديث ضعيف.» -> true (the lead line skipped)', LEDGER.gradeStatedAtHead('الجواب:\nالحديث ضعيف.') === true);
      ok('X2c a lead line alone -> false', LEDGER.gradeStatedAtHead(FRAME) === false && LEDGER.gradeStatedAtHead('الجواب:') === false);
      ok('X2d «الحديث ضعيف:\\n…» (a grade word on the lead) -> true (it is the head)', LEDGER.gradeStatedAtHead('الحديث ضعيف:\nوقد بحثت عنه في الكتب المسندة.') === true);
      ok('X2e the ledger on Q7 under the frame -> the collector sentence only (no grader sentence)',
        JSON.stringify(LEDGER.completionLedger({ question: Q7, released: FRAME + '\n\n' + U1 })) === JSON.stringify([LEDGER.LEDGER_COLLECTOR_SENTENCE]),
        JSON.stringify(LEDGER.completionLedger({ question: Q7, released: FRAME + '\n\n' + U1 })));
      ok('X2f the F5 heads unchanged: P10, a «###» heading, a grade in the third paragraph, the empty text',
        LEDGER.gradeStatedAtHead('ليس صحيحا بل موضوع. هذا اللفظ لا يثبت عن النبي صلى الله عليه وسلم.') === true && LEDGER.gradeStatedAtHead('### تخريج الحديث\nهذا الحديث لا أصل له.') === true
        && LEDGER.gradeStatedAtHead('الحديث مشهور على الألسنة.\n\nوالحديث ضعيف.') === false && LEDGER.gradeStatedAtHead('') === false);
      // the mutant: isLead always false -> X2a red
      {
        const fsM = require('fs'); const { pathToFileURL } = require('url');
        const srcG = fsM.readFileSync(path.join(REPO, 'lib/completion-ledger.js'), 'utf8').replace(/\r\n/g, '\n');
        const seamL = "  const isLead = (l) => /[:：]$/u.test(l) && !new RegExp(GRADE_VOCAB, 'u').test(l);";
        ok('X2 mutant seam present once', srcG.split(seamL).length === 2);
        const tmpL = path.join(REPO, 'lib', '.mut-x2-lead.mjs');
        fsM.writeFileSync(tmpL, srcG.split(seamL).join('  const isLead = () => false; // mutant: no line is a lead line').replace(/from\s+(['"])(\.[^'"]*)\1/gu,
          (_a, q, spec) => 'from ' + q + pathToFileURL(path.resolve(REPO, 'lib', spec)).href + q));
        let ML = null;
        try { ML = await import(pathToFileURL(tmpL).href + '?m=' + Date.now()); } catch (e) { ML = null; } finally { fsM.rmSync(tmpL, { force: true }); }
        ok('X2 mutant loads', !!ML);
        ok('X2 MUTANT KILLED: with no lead line skipped the frame is the head again and Q7 draws the grader sentence',
          !!ML && ML.gradeStatedAtHead(FRAME + '\n\n' + U1) === false && ML.completionLedger({ question: Q7, released: FRAME + '\n\n' + U1 }).length === 2,
          ML ? JSON.stringify(ML.completionLedger({ question: Q7, released: FRAME + '\n\n' + U1 })) : 'no module');
      }
    }

    // ── brain35-3 X3 (2026-11-07; DIAG3 D3 (a); owner D3: (a) and (b)) · THE LEDGER READS WHAT THE READER READS ────────
    // MEASURED (DIAG3 H3, preview Q8): the collector was judged named by the `<hadith narrator="…">` attribute of the card,
    // which app.jsx HadithCard never prints (label, matn, ruling only), so no collector sentence went out while the reader saw
    // no collector. The tag's attributes are stripped before collectionsNamed; the leadLine branch is unchanged.
    {
      const LEDGER = await esm('lib/completion-ledger.js');
      const Q8 = 'ما صحة حديث «من قرأ آية الكرسي دبر كل صلاة مكتوبة لم يمنعه من دخول الجنة إلا أن يموت»؟ ومن أخرجه؟';
      const H1 = 'الحديث ورد بلفظ: «من قرأ آية الكرسي في دبر كل صلاة مكتوبة لم يمنعه من دخول الجنة إلا أن يموت».';
      const MATN = 'مَنْ قَرَأَ آيَةَ الْكُرْسِيِّ فِي دُبُرِ كُلِّ صَلَاةٍ مَكْتُوبَةٍ لَمْ يَمْنَعْهُ مِنْ دُخُولِ الْجَنَّةِ إِلَّا أَنْ يَمُوتَ';
      const COMPANION = 'وهو من حديث أبي أمامة رضي الله عنه.';
      const tagWith = (narrator, ruling) => '<hadith narrator="' + narrator + '" ruling="' + ruling + '">' + MATN + '</hadith>';
      const CARDED = [H1, tagWith('أخرجه النسائي في الكبرى والطبراني', 'حسن (وإسناده جيد)'), COMPANION].join('\n');
      const ledgerX3 = (released) => LEDGER.completionLedger({ question: Q8, released });
      ok('X3a a released text whose only collector stands in narrator="…" -> the collector sentence IS appended', ledgerX3(CARDED).includes(LEDGER.LEDGER_COLLECTOR_SENTENCE), JSON.stringify(ledgerX3(CARDED)));
      ok('X3b the same collector in prose («رواه النسائي») -> not appended', !ledgerX3([H1, 'رواه النسائي في الكبرى.', COMPANION].join('\n')).includes(LEDGER.LEDGER_COLLECTOR_SENTENCE));
      ok('X3c «وهو من حديث أبي أمامة» alone -> appended (the companion is no collector)', ledgerX3(COMPANION).includes(LEDGER.LEDGER_COLLECTOR_SENTENCE));
      ok('X3d the lead-line branch unchanged: a library head naming the collector -> not appended', !LEDGER.completionLedger({ question: Q8, released: COMPANION, leadLine: 'أخرجه النسائي في الكبرى والطبراني في الكبير.' }).includes(LEDGER.LEDGER_COLLECTOR_SENTENCE));
      // the mutant: the attribute strip removed -> X3a red
      {
        const fsM = require('fs'); const { pathToFileURL } = require('url');
        const srcG = fsM.readFileSync(path.join(REPO, 'lib/completion-ledger.js'), 'utf8').replace(/\r\n/g, '\n');
        const seamV = "    const visible = everywhere.replace(/<hadith\\b[^>]*>/gu, '<hadith>');";
        ok('X3 mutant seam present once', srcG.split(seamV).length === 2);
        const tmpV = path.join(REPO, 'lib', '.mut-x3-visible.mjs');
        fsM.writeFileSync(tmpV, srcG.split(seamV).join('    const visible = everywhere; // mutant: the tag attributes are read again').replace(/from\s+(['"])(\.[^'"]*)\1/gu,
          (_a, q, spec) => 'from ' + q + pathToFileURL(path.resolve(REPO, 'lib', spec)).href + q));
        let MV = null;
        try { MV = await import(pathToFileURL(tmpV).href + '?m=' + Date.now()); } catch (e) { MV = null; } finally { fsM.rmSync(tmpV, { force: true }); }
        ok('X3 mutant loads', !!MV);
        ok('X3 MUTANT KILLED: with the narrator attribute read again the carded Q8 text draws no collector sentence',
          !!MV && !MV.completionLedger({ question: Q8, released: CARDED }).includes(MV.LEDGER_COLLECTOR_SENTENCE), MV ? JSON.stringify(MV.completionLedger({ question: Q8, released: CARDED })) : 'no module');
      }
    }

    // ── brain35-3 X4 (2026-11-07; DIAG3 D3 (b); owner: choice 1, withhold) · THE GRADER SENTENCE UNDER A STATED DISPUTE OR A CARDED GRADE ──
    // MEASURED (DIAG3 H3, preview Q8): «والعلماء اختلفوا في درجته: …» and a card whose ruling="حسن (وإسناده جيد)" told the
    // reader the grade, and the ledger still wrote «وأما الحكم عليه فلم أقف على من حكم عليه بعينه.» (graderNamed false by the
    // letter, no head grade). gradeDisputeStated and cardCarriesGrade join graderNamed and gradeStatedAtHead in gradeTold;
    // the sentence is withheld, never reworded. RISK accepted: a dispute sentence about another hadith silences it too.
    {
      const LEDGER = await esm('lib/completion-ledger.js');
      const Q8 = 'ما صحة حديث «من قرأ آية الكرسي دبر كل صلاة مكتوبة لم يمنعه من دخول الجنة إلا أن يموت»؟ ومن أخرجه؟';
      const H1 = 'الحديث ورد بلفظ: «من قرأ آية الكرسي في دبر كل صلاة مكتوبة لم يمنعه من دخول الجنة إلا أن يموت».';
      const MATN = 'مَنْ قَرَأَ آيَةَ الْكُرْسِيِّ فِي دُبُرِ كُلِّ صَلَاةٍ مَكْتُوبَةٍ لَمْ يَمْنَعْهُ مِنْ دُخُولِ الْجَنَّةِ إِلَّا أَنْ يَمُوتَ';
      const DISPUTE = 'والعلماء اختلفوا في درجته: فذهب بعضهم إلى تحسينه وأن إسناده جيد، بينما رأى آخرون أنه ضعيف، لكنهم مع ذلك أجازوا العمل به لأنه من باب فضائل الأعمال، والحديث الضعيف يعمل به في الفضائل عند جمهور العلماء.';
      const CARD = '<hadith narrator="" ruling="حسن (وإسناده جيد)">' + MATN + '</hadith>';
      const grader = (released) => LEDGER.completionLedger({ question: Q8, released }).includes(LEDGER.LEDGER_GRADER_SENTENCE);
      ok('X4a the Q8 shape (card ruling + dispute sentence) -> no grader sentence', !grader([H1, CARD, DISPUTE].join('\n')), JSON.stringify(LEDGER.completionLedger({ question: Q8, released: [H1, CARD, DISPUTE].join('\n') })));
      ok('X4b the dispute sentence alone -> none', !grader([H1, DISPUTE].join('\n')));
      ok('X4c the card ruling alone -> none', !grader([H1, CARD].join('\n')));
      ok('X4d a fiqh dispute «اختلف الفقهاء في وجوب الزكاة» + no grade -> the sentence', grader([H1, 'اختلف الفقهاء في وجوب الزكاة على من ملك النصاب.'].join('\n')));
      ok('X4e the predicates: gradeDisputeStated on the dispute sentence and «اختلف أهل العلم في حكمه» true, on the fiqh dispute false; cardCarriesGrade on the card true, on ruling="" false',
        LEDGER.gradeDisputeStated(DISPUTE) === true && LEDGER.gradeDisputeStated('اختلف أهل العلم في حكمه.') === true && LEDGER.gradeDisputeStated('اختلف الفقهاء في وجوب الزكاة') === false
        && LEDGER.cardCarriesGrade(CARD) === true && LEDGER.cardCarriesGrade('<hadith narrator="" ruling="">' + MATN + '</hadith>') === false);
      // the mutants: gradeDisputeStated always false -> X4b red; cardCarriesGrade always false -> X4c red
      {
        const fsM = require('fs'); const { pathToFileURL } = require('url');
        const srcG = fsM.readFileSync(path.join(REPO, 'lib/completion-ledger.js'), 'utf8').replace(/\r\n/g, '\n');
        const seamD = 'export function gradeDisputeStated(text) {';
        const seamC = 'export function cardCarriesGrade(text) {';
        ok('X4 mutant seams present once each', srcG.split(seamD).length === 2 && srcG.split(seamC).length === 2);
        const load = async (name, seam, repl) => {
          const tmp = path.join(REPO, 'lib', '.mut-x4-' + name + '.mjs');
          fsM.writeFileSync(tmp, srcG.split(seam).join(seam + '\n  return false; // mutant: ' + repl).replace(/from\s+(['"])(\.[^'"]*)\1/gu,
            (_a, q, spec) => 'from ' + q + pathToFileURL(path.resolve(REPO, 'lib', spec)).href + q));
          let M = null;
          try { M = await import(pathToFileURL(tmp).href + '?m=' + Date.now()); } catch (e) { M = null; } finally { fsM.rmSync(tmp, { force: true }); }
          return M;
        };
        const MD = await load('dispute', seamD, 'no dispute is stated');
        const MC = await load('card', seamC, 'no card carries a grade');
        ok('X4 mutants load', !!MD && !!MC);
        ok('X4 MUTANT KILLED: with gradeDisputeStated false the dispute-alone shape draws the grader sentence again',
          !!MD && MD.completionLedger({ question: Q8, released: [H1, DISPUTE].join('\n') }).includes(MD.LEDGER_GRADER_SENTENCE));
        ok('X4 MUTANT KILLED: with cardCarriesGrade false the card-alone shape draws the grader sentence again',
          !!MC && MC.completionLedger({ question: Q8, released: [H1, CARD].join('\n') }).includes(MC.LEDGER_GRADER_SENTENCE));
      }
    }

  }

  // ─────────────────────────────────────────────────────────────────────────────────────
  // CC34 T — THE COMPANION'S OPENER TAKES A LEAD-IN THAT OPENS ITS CLAUSE, OR IS NOT WRITTEN. MEASURED on 55b1adc4 (CC34-evidence/T0-MEASURE-55b1adc4.txt):
  // the lead-in the opener replaces begins at the verb or the frame straight before the matn; a word of the writer's that governs that lead-in stands
  // before it and stays, and after the write it governs the Companion's opener. THE RULE (T1): the opener replaces the lead-in only where nothing but
  // whitespace stands between the start of the lead-in's clause and the lead-in; otherwise the opener is declined, the writer's own lead-in and the
  // matn stay and the parenthetical is written after the matn. THE COUNT (T2): the closed word lead_governed. Only where the caller hands the word.
  // The sentences are stand-ins of this guard's own making. Every name and detail printed here is ASCII.
  // ─────────────────────────────────────────────────────────────────────────────────────
  console.log('\n--- CC34 T. THE OPENER AND THE WORDS THAT STAND BEFORE THE LEAD-IN IN ITS CLAUSE ---');
  {
    const TT = await esm('lib/takhrij.js');
    const asc = (v) => JSON.stringify(v === undefined ? null : v).replace(/[^\x20-\x7e]/gu, (c) => '\\u' + c.codePointAt(0).toString(16).padStart(4, '0'));
    const NLT = String.fromCharCode(10);
    const MT = 'فإن غم عليكم فاقدروا له';
    const MT2 = 'صوموا لرؤيته وأفطروا لرؤيته';
    // The library stand-in: the two Sahihs carry whatever matn is asked, from one Companion (so the books agree and the opener is in hand).
    const rowsT = async (_name, args) => ({ text: '', calls: 1, added: ['FC-000645', 'FC-000648'].map((subjectId) => ({ subjectId, text: atomFor(String((args && args.query) || MT), 'ابن عمر') })) });
    // ...and one book alone: no Companion is agreed, so no opener is in hand.
    const rowsOne = async (_name, args) => ({ text: '', calls: 1, added: [{ subjectId: 'FC-000645', text: atomFor(String((args && args.query) || MT), 'ابن عمر') }] });
    const ctxT = { libFlagValue: 'on', libToken: 'fixture', table: null };
    const passT = (text, word, rows = rowsT, mod = TT) => mod.applyTakhrij(text, { env: ON, lookup: mod.runnerLookup(rows, ctxT), ...(word === undefined ? {} : { leadWhole: word }) });
    const NAME = 'عن ابن عمر رضي الله عنه: ';
    const PAREN = ' (متفق عليه)';
    const QUOTED = '«' + MT + '»';
    const HEAD = 'صيام يوم الشك منهي عنه';
    const SAID = 'قال النبي صلى الله عليه وسلم: ';
    // The writer's text with ONE thing added: the parenthetical after the matn. That is what a declined opener leaves.
    const kept = (text) => text.split(QUOTED).join(QUOTED + PAREN);
    const GOVERNED = [
      ['a particle before the verb of saying', HEAD + '. وقد ' + SAID + QUOTED + '.', 'وقد ' + NAME],
      ['a noun of saying welded to a preposition, the frame one word', HEAD + '؛ لقول النبي: ' + QUOTED + '.', 'لقول ' + NAME],
      ['the same noun with a pronoun and the salutation', HEAD + '؛ لقوله صلى الله عليه وسلم: ' + QUOTED + '.', 'لقوله ' + NAME],
      ['a word of comparison before the verb, after a comma', HEAD + '، كما ' + SAID + QUOTED + '.', 'كما ' + NAME],
      ['the frame inside a clause of its own verb', HEAD + '. وقد ثبت أن النبي صلى الله عليه وسلم قال: ' + QUOTED + '.', 'وقد ثبت أن النبي ' + NAME],
      ['words of the writer before the verb on the matn\'s own line', HEAD + '.' + NLT + 'ثم بعد ذلك ' + SAID + QUOTED + '.', 'ثم بعد ذلك ' + NAME],
    ];
    let causeShown = 0; let cured = 0; let counted = 0; let recorded = 0; const badG = [];
    for (const [label, text, broken] of GOVERNED) {
      const was = await passT(text);
      const now = await passT(text, true);
      const e = (now.entries || [])[0] || {};
      const c1 = was.text.includes(broken + QUOTED + PAREN) && !(was.problems || []).includes('lead_governed');
      const c2 = now.text === kept(text) && !now.text.includes(NAME);
      const c3 = (now.problems || []).filter((p) => p === 'lead_governed').length === 1 && TT.TAKHRIJ_LEAD_GOVERNED === 'lead_governed';
      const c4 = e.openerDeclined === 'lead_governed' && !e.declined && e.companion === '' && e.parenthetical === PAREN.trim().slice(1, -1) && e.sourced === true && e.rewritten === true;
      if (c1) causeShown += 1; if (c2) cured += 1; if (c3) counted += 1; if (c4) recorded += 1;
      if (!(c1 && c2 && c3 && c4)) badG.push([label, c1, c2, c3, c4, was.text, now.text, now.problems, e]);
    }
    ok('CC34-Ta THE CAUSE, the word not handed: in each of the six shapes the opener is written after the writer\'s own governing words (the sentence of before, and no count)',
      causeShown === GOVERNED.length, asc(badG));
    ok('CC34-Ta ...THE CURE, the word handed: the reader gets the writer\'s own lead-in, the matn and the parenthetical -- the writer\'s text with the parenthetical and NOTHING else, and no opener',
      cured === GOVERNED.length, asc(badG));
    ok('CC34-Tb THE COUNT (T2): the decline is one closed word among the pass\'s problems, lead_governed, once a declined opener',
      counted === GOVERNED.length, asc(badG));
    ok('CC34-Tb ...and on the matn\'s own record: openerDeclined says the word, the record is NOT `declined` (its parenthetical was written), no Companion, sourced',
      recorded === GOVERNED.length, asc(badG));

    // A LEAD-IN THAT OPENS ITS CLAUSE: after each mark of the order's list (the Arabic and the Latin form), at the start of a line, at the start of the text.
    const OPENS = [
      ['an Arabic comma', HEAD + '، ' + SAID + QUOTED + '.'],
      ['a Latin comma', HEAD + ', ' + SAID + QUOTED + '.'],
      ['an Arabic semicolon', HEAD + '؛ ' + SAID + QUOTED + '.'],
      ['a Latin semicolon', HEAD + '; ' + SAID + QUOTED + '.'],
      ['a colon', 'والدليل: ' + SAID + QUOTED + '.'],
      ['a full stop', HEAD + '. ' + SAID + QUOTED + '.'],
      ['an Arabic question mark', 'ما حكم صيام يوم الشك؟ ' + SAID + QUOTED + '.'],
      ['a Latin question mark', 'ما حكم صيام يوم الشك? ' + SAID + QUOTED + '.'],
      ['an exclamation mark', HEAD + '! ' + SAID + QUOTED + '.'],
      ['a line break', HEAD + NLT + SAID + QUOTED + '.'],
      ['the start of the text', SAID + QUOTED + '.'],
      ['a mark and more than one space, a tab among them', HEAD + '،  \t ' + SAID + QUOTED + '.'],
      ['the lead-in with its welded waw after a full stop', HEAD + '. و' + SAID + QUOTED + '.'],
    ];
    let same = 0; let written = 0; const badO = [];
    for (const [label, text] of OPENS) {
      const was = await passT(text);
      const now = await passT(text, true);
      const a = asc([now.text, now.problems, now.entries]) === asc([was.text, was.problems, was.entries]);
      const b = now.text.includes(NAME + QUOTED + PAREN) && !(now.problems || []).includes('lead_governed') && !((now.entries || [])[0] || {}).openerDeclined;
      if (a) same += 1; if (b) written += 1;
      if (!(a && b)) badO.push([label, a, b, was.text, now.text, now.problems]);
    }
    ok('CC34-Tc A LEAD-IN THAT OPENS ITS CLAUSE (after a comma, a semicolon, a colon, a full stop, a question mark, an exclamation mark, a line break, at the start of the text; whitespace alone between): the pass told the word is the pass not told it -- text, problems and records',
      same === OPENS.length, asc(badO));
    ok('CC34-Tc ...and the opener is written there as today, with no decline counted',
      written === OPENS.length, asc(badO));

    // WHERE NO OPENER IS IN HAND, NOTHING IS DECLINED AND NOTHING IS COUNTED.
    const G0 = GOVERNED[0][1];
    const oneWas = await passT(G0, undefined, rowsOne); const oneNow = await passT(G0, true, rowsOne);
    ok('CC34-Td one book alone names the Companion (no opener in hand): the pass told the word is the pass not told it, and lead_governed is not counted',
      asc([oneNow.text, oneNow.problems, oneNow.entries]) === asc([oneWas.text, oneWas.problems, oneWas.entries]) && !oneNow.text.includes(NAME) && !(oneNow.problems || []).includes('lead_governed'),
      asc([oneWas.text, oneNow.text, oneNow.problems]));
    const namedText = 'والثاني أن ابن عمر هو راوي حديث ' + QUOTED + '، والراوي أعلم بما روى.';
    const nmWas = await passT(namedText); const nmNow = await passT(namedText, true);
    ok('CC34-Td the sentence already names the Companion (order 51 item 8 declines the opener): the same with and without the word, and lead_governed is not counted',
      asc([nmNow.text, nmNow.problems, nmNow.entries]) === asc([nmWas.text, nmWas.problems, nmWas.entries]) && !(nmNow.problems || []).includes('lead_governed'),
      asc([nmWas.text, nmNow.text, nmNow.problems]));
    const noSlot = HEAD + '. وسبب ذلك ما ورد عن النبي صلى الله عليه وسلم أن ' + QUOTED + ' أصل';
    const nsWas = await passT(noSlot); const nsNow = await passT(noSlot, true);
    ok('CC34-Td no safe place for the parenthetical (nothing is written): the text is the writer\'s, the decline is no_safe_slot as before, and lead_governed is not counted',
      nsNow.text === noSlot && nsWas.text === noSlot && (nsNow.problems || []).includes(TT.TAKHRIJ_NO_SLOT) && !(nsNow.problems || []).includes('lead_governed')
      && asc([nsNow.problems, nsNow.entries]) === asc([nsWas.problems, nsWas.entries]), asc([nsWas.text, nsNow.text, nsNow.problems, nsNow.entries]));
    const cardText = 'ودليل ذلك ' + '<hadith narrator="ابن عمر">' + QUOTED + '</hadith>';
    const cdWas = await passT(cardText); const cdNow = await passT(cardText, true);
    ok('CC34-Td a card is a block of its own and is not read by the rule: the same with and without the word',
      asc([cdNow.text, cdNow.problems, cdNow.entries]) === asc([cdWas.text, cdWas.problems, cdWas.entries]) && !(cdNow.problems || []).includes('lead_governed') && cdWas.text !== cardText,
      asc([cdWas.text, cdNow.text, cdNow.problems]));
    let notTheWord = 0;
    for (const word of ['true', 1, 'on', {}, null, false]) { const r = await passT(G0, word); if (r.text.includes(GOVERNED[0][2] + QUOTED) && !(r.problems || []).includes('lead_governed')) notTheWord += 1; }
    ok('CC34-Te the word is `true` and nothing else: a string, a number, an object, null and false are the pass of before (6 of 6)', notTheWord === 6, String(notTheWord));

    // TWO MATNS UNDER ONE LEAD-IN: the second's opener would begin at the END of the matn before it, and that place does not open its clause.
    const pair = HEAD + '. ' + SAID + QUOTED + '، «' + MT2 + '».';
    const prWas = await passT(pair); const prNow = await passT(pair, true);
    const names = (s) => s.split(NAME).length - 1;
    ok('CC34-Tf two matns under one lead-in: the first, whose lead-in opens its clause, keeps its opener; the second, whose opener would begin where the first matn ends, is read at THAT place',
      names(prWas.text) >= 1 && prNow.text.includes(HEAD + '. ' + NAME + QUOTED) && names(prNow.text) === (TT.leadOpensItsClause(pair, pair.indexOf(QUOTED) + QUOTED.length) ? names(prWas.text) : 1)
      && (names(prWas.text) < 2 || ((prNow.problems || []).includes('lead_governed') && prNow.text.includes('«' + MT2 + '»'))),
      asc([prWas.text, prNow.text, prNow.problems]));

    // THE ONE TEST OF THE RULE, BY ITSELF.
    const opensAt = (before) => TT.leadOpensItsClause(before + 'X', before.length);
    const startMarks = ['.', '!', '\u061f', '?', NLT, '\u060c', ',', '\u061b', ';', ':', '\uff1a'];
    ok('CC34-Tg leadOpensItsClause: the start of the text and each of the eleven marks is a start, with whitespace alone after it',
      opensAt('') && opensAt('   ') && startMarks.every((m) => opensAt('ab' + m) && opensAt('ab' + m + ' ') && opensAt('ab' + m + ' \t '))
      && startMarks.every((m) => opensAt('a' + m + 'b' + m + '  ')), asc(startMarks.filter((m) => !(opensAt('ab' + m) && opensAt('ab' + m + ' ')))));
    ok('CC34-Tg ...a word after the mark is not whitespace, nor is a mark that is no start (a bracket, a dash, a quotation mark, a closing guillemet), nor a word with no mark at all',
      startMarks.every((m) => !opensAt('ab' + m + ' cd ') && !opensAt('ab' + m + 'c'))
      && ['(', '-', '"', '\u00bb', '\u2026', '*'].every((m) => !opensAt('ab. ' + m + ' ') && !opensAt(m)) && !opensAt('ab ') && !opensAt('ab'),
      asc(startMarks.filter((m) => opensAt('ab' + m + ' cd '))));
    ok('CC34-Tg ...the place is read as a number inside the text: nothing, a place before the start and a place past the end are read without a throw',
      TT.leadOpensItsClause(null, 0) === true && TT.leadOpensItsClause('ab cd', -3) === true && TT.leadOpensItsClause('ab cd', 99) === false && TT.leadOpensItsClause('ab. ', 99) === true
      && TT.leadOpensItsClause('ab cd', undefined) === true);

    // THE SEAMS: where the word is read and who hands it.
    const fsT = require('fs');
    const srcOf = (rel) => fsT.readFileSync(path.join(REPO, rel), 'utf8').split(String.fromCharCode(13, 10)).join(NLT);
    const srcTk = srcOf('lib/takhrij.js'); const srcAsk = srcOf('api/ask.js'); const srcBw = srcOf('lib/before-writing-v2.js'); const srcCu = srcOf('lib/cures.js');
    const once = (src, s) => src.split(s).length === 2;
    ok('CC34-Th the seat: the rule is read once, only on the word `true`, only where an opener is in hand and the target is no card, at the place the write would begin',
      once(srcTk, 'const leadGoverned = input.leadWhole === true && !denied && !namedBefore && agreed.name !== \'\' && !isCard' + NLT + '      && !leadOpensItsClause(original, Math.max(target.leadStart, floor));')
      && once(srcTk, 'const named = denied || namedBefore ? { name: \'\', prayer: \'\', books: 0 } : leadGoverned ? { name: \'\', prayer: \'\', books: 0 } : agreed;')
      && once(srcTk, 'if (leadGoverned) problems.push(TAKHRIJ_LEAD_GOVERNED);') && once(srcTk, '...(leadGoverned ? { openerDeclined: TAKHRIJ_LEAD_GOVERNED } : {}),')
      && srcTk.split('leadWhole').length === 2 && once(srcTk, 'const CLAUSE_START_RE = /[.!\\u061F?\\n\\u060C,\\u061B;:\\uFF1A]/gu;'));
    ok('CC34-Th the two callers hand the word: the gather road on an adult\'s turn with the switch; the older road with the switch, inside the block an adult\'s turn alone reaches',
      once(srcBw, 'leadWhole: band === \'adult\' && cureOn(\'TL\', env),') && srcBw.split('leadWhole').length === 2
      && once(srcAsk, 'leadWhole: cureOn(\'TL\'),') && srcAsk.split('leadWhole').length === 2
      && once(srcAsk, 'const wired = band === \'adult\' && libFlagValue === \'on\' && libToken !== \'\';')
      && srcAsk.indexOf('const wired = band === \'adult\'') < srcAsk.indexOf('leadWhole: cureOn(\'TL\'),')
      && srcAsk.split('takhrijWired: takhrijDecision().enabled && band === \'adult\' &&').length === 3);
    ok('CC34-Th the switch: one row, CC34_T_LEAD_WHOLE, on where it is not set; no other file reads the row',
      once(srcCu, 'TL: Object.freeze({ row: \'CC34_T_LEAD_WHOLE\', on: true }),') && [srcTk, srcAsk, srcBw].every((src) => !/[.\['"`]CC34_T_LEAD_WHOLE/u.test(src))
      && !srcTk.includes('cureOn'));
  }
  // ---------------------------------------------------------------- CC40 H3 (2026-12-26): THE BRACKETS STAND AT THE END OF THE HADITH
  // MEASURED (LIVE27 messages 9 and 10; order CC40's hprobe and grid H on the merge commit): a hadith went on after its first quoted span -- in a second span
  // behind a verb of saying, or unquoted -- and the brackets stood after the first span; where the pass read the second span as a matn of its own the credit
  // was written twice. What ends a hadith is its own text: the atom of the ladder book that carried the matn carries what follows it (hadithNextWords), and
  // the reply's words after the span are walked beside those (hadithEndAfter). Asked for by the caller alone (`hadithEnd`): not asked, the pass is the pass of
  // before, byte for byte. The hadith here is the first of al-Bukhari (the guard's own matn and the words that follow it in the book).
  {
    const NL40 = String.fromCharCode(10);
    const REST40 = '\u0648\u0625\u0646\u0645\u0627 \u0644\u0643\u0644 \u0627\u0645\u0631\u0626 \u0645\u0627 \u0646\u0648\u0649';
    const SAID40 = '\u0642\u0627\u0644'; const UMAR40 = '\u0639\u0645\u0631';
    const WHOLE40 = MATN + '\u060c ' + REST40;
    const FRAME40 = atomFor('X', 'Y').split(': ')[1] + ': ';
    const BOTH40 = ['FC-000645', 'FC-000648'];
    const answer40 = (matn) => ({ matn, subjectIds: BOTH40, atoms: BOTH40.map(() => atomFor(WHOLE40, UMAR40)) });
    const look40 = lookupOf({ [MATN]: answer40(MATN), [REST40]: answer40(REST40) });
    const pass40 = (text, end) => T.applyTakhrij(text, { env: ON, lookup: look40, ...(end === undefined ? {} : { hadithEnd: end }) });
    const brackets40 = (text) => [...String(text).matchAll(/ \(([^()]*)\)/gu)];
    const OWN40 = OTHER.split(' ');
    const shapes40 = {
      unquoted: FRAME40 + '\u00ab' + MATN + '\u00bb\u060c ' + REST40 + '. ' + OTHER + '.',
      second: FRAME40 + '\u00ab' + MATN + '\u00bb\u060c ' + SAID40 + ': \u00ab' + REST40 + '\u00bb. ' + OTHER + '.',
      dash: FRAME40 + '\u00ab' + MATN + '\u00bb\u060c ' + SAID40 + ': \u00ab' + REST40 + '\u00bb \u2014 ' + OTHER + '.',
      twoOwn: FRAME40 + '\u00ab' + MATN + '\u00bb\u060c ' + OWN40.slice(0, 2).join(' ') + ' ' + REST40 + '. ' + OTHER + '.',
    };
    const got40 = {};
    for (const [k, text] of Object.entries(shapes40)) got40[k] = { on: await pass40(text, true), off: await pass40(text), no: await pass40(text, false) };
    const endOk = (r) => brackets40(r.on.text).length === 1 && (r.on.text.includes(REST40 + ' (') || r.on.text.includes(REST40 + '\u00bb (')) && !r.on.text.includes(MATN + '\u00bb (')
      && r.on.entries[0].goesOn === true && r.on.entries[0].deferred === true && r.on.text.endsWith(OTHER + '.') && r.off.text === r.no.text && r.off.text.includes(MATN + '\u00bb (') && r.off.entries.every((e) => !('goesOn' in e));
    ok('CC40-Ha THE BRACKETS STAND AT THE END OF THE HADITH (H3, the pass asked with hadithEnd): the hadith goes on unquoted in its sentence, or in a second quoted span behind a verb of saying, or so and then a dash, or after two words of the reply\'s own -- one pair of brackets, after the last of the book\'s words the reply carries and the mark that closes its quotation, the rest of the reply untouched; [control: not asked, or asked false] the brackets stand after the first span as before, and no entry says goesOn',
      Object.values(got40).every(endOk),
      JSON.stringify(Object.entries(got40).map(([k, r]) => [k, brackets40(r.on.text).length, brackets40(r.off.text).length, r.on.entries.map((e) => [e.goesOn === true, e.deferred === true, String(e.parenthetical || '').length])])));
    ok('CC40-Ha a going-on span the pass reads as a matn of its own is the same hadith: with hadithEnd its entry writes no brackets (withheld: the very brackets the matn before carries at the end), is still sourced, and the credit stands once; [control] not asked, each span carries its own brackets -- the credit twice',
      ['second', 'dash'].every((k) => got40[k].on.entries.length === 2 && got40[k].on.entries[1].parenthetical === '' && got40[k].on.entries[1].withheld === got40[k].on.entries[0].parenthetical
        && got40[k].on.entries[1].sourced === true && got40[k].on.entries[1].goesOn === true && String(got40[k].on.entries[0].parenthetical).length > 0 && brackets40(got40[k].off.text).length === 2),
      JSON.stringify(['second', 'dash'].map((k) => [got40[k].on.entries.length, brackets40(got40[k].on.text).length, brackets40(got40[k].off.text).length])));
    // (found in part Z's measure, grid H2: the brackets moved behind a going-on span of ONE word were lifted by the unit's lock, which reads a both-Shaykhs
    // credit beside the last quotation before it -- the hadith went out with no credit. The pass says what the brackets are proved of: `through`.)
    {
      const LOCK40 = await esm('lib/takhrij-lock.js');
      const ONE40 = REST40.split(' ')[0];
      const short40 = FRAME40 + '\u00ab' + MATN + '\u00bb\u061f ' + SAID40 + ': \u00ab' + ONE40 + '\u00bb \u2014 ' + OTHER + '.';
      const toldAtom40 = atomFor(MATN + '\u060c ' + SAID40 + ' ' + REST40, UMAR40);
      const lookTold40 = lookupOf({ [MATN]: { matn: MATN, subjectIds: BOTH40, atoms: BOTH40.map(() => toldAtom40) } });
      const on40 = await T.applyTakhrij(short40, { env: ON, lookup: lookTold40, hadithEnd: true });
      const off40 = await T.applyTakhrij(short40, { env: ON, lookup: lookTold40 });
      const e40 = on40.entries[0] || {};
      const proofs40 = (through) => { const out = []; for (const e of on40.entries) { for (const book of e.sealProof || []) out.push({ title: book, passage: book + ' ' + e.matn });
        if (through && typeof e.through === 'string' && e.through) for (const book of e.sealProof || []) out.push({ title: '', passage: '', proseProof: { book, matn: e.through } }); } return out; };
      const kept40 = LOCK40.lockTakhrij(on40.text, proofs40(true)); const lifted40 = LOCK40.lockTakhrij(on40.text, proofs40(false));
      const throughs40 = Object.values(got40).map((r) => r.on.entries[0]);
      ok('CC40-Hi THE BRACKETS MOVED TO THE HADITH\'S END SAY WHAT THEY ARE PROVED OF (H3, `through`): a going-on entry carries the hadith as the reply tells it from its first span to the brackets -- the output holds it and the brackets right after it, it opens the matn\'s quotation and holds the matn -- over the four shapes and over a going-on span of ONE word behind a question mark; the unit\'s lock, told of the two books by `through`, keeps the both-Shaykhs brackets behind that one word; [control: the books told of the matn alone, as before] the lock lifts them and the hadith stands with no credit; [control: not asked] no entry says `through`',
        throughs40.every((e) => typeof e.through === 'string' && e.through.includes(MATN) && e.through.length > MATN.length + 2) && Object.values(got40).every((r) => r.on.text.includes(r.on.entries[0].through + ' (' + r.on.entries[0].parenthetical + ')'))
        && e40.goesOn === true && e40.through === '\u00ab' + MATN + '\u00bb\u061f ' + SAID40 + ': \u00ab' + ONE40 + '\u00bb' && on40.text.includes('\u00ab' + ONE40 + '\u00bb (' + e40.parenthetical + ') \u2014 ') && brackets40(on40.text).length === 1
        && Array.isArray(e40.sealProof) && e40.sealProof.length === 2
        && kept40.text === on40.text && kept40.removed.length === 0 && brackets40(lifted40.text).length === 0 && lifted40.removed.length === 1
        && Object.values(got40).every((r) => [...r.off.entries, ...r.no.entries].every((e) => !('through' in e))) && off40.entries.every((e) => !('through' in e)) && off40.text.includes(MATN + '\u00bb ('),
        JSON.stringify([throughs40.map((e) => typeof e.through === 'string' ? e.through.length : -1), e40.goesOn === true, typeof e40.through === 'string' ? e40.through.length : -1, brackets40(on40.text).length, (e40.sealProof || []).length, brackets40(kept40.text).length, kept40.removed.length, brackets40(lifted40.text).length, lifted40.removed.length]));
    }
    // the bounds of the walk
    const same40 = async (text) => { const on = await pass40(text, true); const off = await pass40(text); return on.text === off.text && on.entries.every((e) => !('goesOn' in e)) && brackets40(on.text).length === 1; };
    const ownFollow = await same40(FRAME40 + '\u00ab' + MATN + '\u00bb\u060c ' + OTHER + '.');
    const nextLine = await same40(FRAME40 + '\u00ab' + MATN + '\u00bb.' + NL40 + REST40 + '.');
    const oneWord = await same40(FRAME40 + '\u00ab' + MATN + '\u00bb\u060c ' + REST40.split(' ')[0] + ' ' + OTHER + '.');
    const threeOwn = await same40(FRAME40 + '\u00ab' + MATN + '\u00bb\u060c ' + OWN40.slice(0, 3).join(' ') + ' ' + REST40 + '.');
    const oneWordClosed = await same40(FRAME40 + '\u00ab' + MATN + '\u00bb\u060c ' + REST40.split(' ')[0] + '. ' + OTHER + '.'); // (one word of the book's and a full stop: no run)
    const next40 = T.hadithNextWords(atomFor(WHOLE40, UMAR40), MATN);
    const plain40 = '\u00ab' + MATN + '\u00bb\u060c ' + REST40 + '.'; const target40 = { start: 0, end: MATN.length + 2, matn: MATN };
    const free40 = T.hadithEndAfter(plain40, target40, next40, -1); const fenced40 = T.hadithEndAfter(plain40, target40, next40, target40.end + 4);
    ok('CC40-Hb THE WALK IS BOUNDED BY THE BOOK\'S OWN WORDS: the reply\'s own words after the span, the hadith\'s next words on the NEXT line, one word of the book\'s and then the reply\'s own, one word of the book\'s and a full stop, and three words of the reply\'s own before the book\'s -- each the pass of before, byte for byte; the book\'s next words are read only where the atom carries the matn; the fence (the next matn\'s lead-in) is not crossed; no words, no end',
      ownFollow && nextLine && oneWord && oneWordClosed && threeOwn
      && next40.join(' ') === T.foldArabic(REST40) && T.hadithNextWords(atomFor(WHOLE40, UMAR40), OTHER).length === 0 && T.hadithNextWords('', MATN).length === 0
      && !!free40 && free40.at === plain40.length - 1 && free40.deferred === true && free40.goesOn === true && fenced40 === null
      && T.hadithEndAfter(plain40, target40, [], -1) === null && T.hadithEndAfter(plain40, target40, null, -1) === null
      && T.HADITH_RUN_GAP === 3 && T.HADITH_RUN_MISS === 2 && T.HADITH_NEXT_WORDS === 80,
      JSON.stringify([ownFollow, nextLine, oneWord, oneWordClosed, threeOwn, next40.length, free40 && free40.at, plain40.length, fenced40]));
    const fs40 = require('fs'); const src40 = (rel) => fs40.readFileSync(path.join(REPO, rel), 'utf8').split(String.fromCharCode(13, 10)).join(NL40);
    const tk40 = src40('lib/takhrij.js'); const bw40 = src40('lib/before-writing-v2.js');
    ok('CC40-Hc THE SEATS OF H3: the pass reads the caller\'s word alone (no switch is read in the takhrij module) -- at the state it keeps the book\'s next words in, at the exit of a going-on span, and at the slot, where the hadith\'s end comes first and the rules of before second; the turn hands the word once, at its unit pass',
      tk40.split('const slot = (input.hadithEnd === true && !isCard ? hadithEndAfter(original, target, state.next, runFence, { pastStop: input.pastStop === true }) : null) || parentheticalSlot(original, target, ceiling);').length === 2
      && tk40.split('if (state.wantNext === true) { const after = hadithNextWords(narrationOf(atom), matn); if (after.length > (Array.isArray(state.next) ? state.next.length : 0)) state.next = after; }').length === 2
      && tk40.split('input.hadithEnd === true').length === 4 && tk40.split('if (through && through.at >= target.end) {').length === 2 && !tk40.includes('cureOn')
      && bw40.split('        hadithEnd: hadithFormOn,' + NL40).length === 2 && bw40.split('hadithEnd:').length === 2,
      JSON.stringify([tk40.split('input.hadithEnd === true').length, bw40.split('hadithEnd:').length]));
  }


  // ---------------------------------------------------------------- CC45 T (2026-12-27): THE BRACKET -- A GRADER'S OWN ENTRY, AND THE CLOSING MARK
  // MEASURED (order CC45 T1; the twenty graders' books of the ladder, 85,068 passages): a grader writes his ruling on a star line after the names of the narrators, or
  // after the matn at the end of his chain; the reader read neither, and the brackets said that no ruling was found. Two shapes were read by hand on sixty entries
  // each and are read; the star line with a weak ruling and the ruling in round brackets missed, and are not. (CU-09-T1-RULE.txt, CU-09-T1-SAMPLE.txt.)
  {
    const NL45 = String.fromCharCode(10);
    const SAHIH = '\u0635\u062d\u064a\u062d'; const HASAN = '\u062d\u0633\u0646'; const WEAK = '\u0636\u0639\u064a\u0641'; const HAD = '\u062d\u062f\u064a\u062b'; const THIS = '\u0647\u0630\u0627';
    const NAMES = OTHER; const PART45 = MATN.split(' ').slice(0, 2).join(' ');
    const star = (word, { quote = '\u00ab' + MATN + '\u00bb', between = ' ' + NAMES + ' .', after = '', no = 12, next = 13, tail = '' } = {}) => 'X' + NL45 + no + ' - ' + quote + between + NL45 + ' * ' + word + tail + ' .' + NL45 + NAMES + after + NL45 + next + ' - \u00ab' + NAMES + '\u00bb';
    const said = (word, { closer = '\u00bb', opener = '\u00ab', head = THIS + ' ' + HAD + ' ', after = '', next = 13 } = {}) => 'X' + NL45 + '12 - ' + NAMES + ' ' + opener + MATN + closer + ' .' + NL45 + head + word + ' .' + NL45 + NAMES + after + NL45 + next + ' - ' + NAMES;
    const read = (text, m = MATN) => T.rulingInEntry(text, m);
    const good = [read(star(SAHIH)), read(star(HASAN)), read(star(SAHIH, { next: 12 })), read(said(SAHIH)), read(said(HASAN))];
    ok('CC45-Ta A GRADER\'S OWN ENTRY IS READ WHERE ITS SOUND RULING DOES NOT STAND FIRST (T1, two shapes): the star line that holds the ruling alone after the names of the narrators; and, right after the directed closing mark, one word, the word for a hadith and the ruling closed by a stop -- the entry whole, up to the next number, which is its own plus one or its own again; [control] the reader of before reads none of them',
      good.join() === [SAHIH, HASAN, SAHIH, SAHIH, HASAN].map((w) => T.foldArabic(w)).join() && [star(SAHIH), star(HASAN), said(SAHIH), said(HASAN)].every((t) => T.rulingWrittenFor(t, MATN) === ''),
      JSON.stringify([good.map((g) => g.length), [star(SAHIH), said(SAHIH)].map((t) => T.rulingWrittenFor(t, MATN).length)]));
    const silent = {
      starWeak: star(WEAK), starMore: star(SAHIH, { tail: ' ' + NAMES }), starNoNames: star(SAHIH, { between: ' .' }), starTwoQuotes: star(SAHIH, { between: ' \u00ab' + NAMES + '\u00bb ' + NAMES + ' .' }),
      notWhole: star(SAHIH).split(NL45 + '13 - ')[0], farNext: star(SAHIH, { next: 19 }), partApart: star(SAHIH, { after: ' \u00ab' + PART45 + '\u00bb ' + NAMES }), otherRuling: star(SAHIH, { after: '. ' + HAD + ' ' + WEAK + '.' }),
      saidWeak: said(WEAK), saidStraight: said(SAHIH, { opener: '"', closer: '"' }), saidNoWord: said(SAHIH, { head: THIS + ' ' }), saidPart: said(SAHIH, { after: ' \u00ab' + PART45 + '\u00bb' }),
      bracket: 'X' + NL45 + '12 - \u00ab' + MATN + '\u00bb . (' + SAHIH + ')' + NL45 + '13 - ' + NAMES, folded: star(SAHIH).split(NL45).join(' '),
      twoDisagree: star(SAHIH) + NL45 + NAMES + star(HASAN, { no: 14, next: 15 }).slice(1), nothing: '', none: null };
    const loud = Object.entries(silent).filter(([, t]) => read(t) !== '').map(([k]) => k);
    ok('CC45-Ta ...AND SILENCE EVERYWHERE ELSE: a weak ruling (either shape), a line with more than the ruling, no narrators named, a second quotation before the line, an entry not seen whole, a next number that is not the next, a part of the hadith quoted apart later, the word for a hadith with another ruling later, straight marks or no word for a hadith (the second shape), a ruling in round brackets, two entries that disagree, a passage whose lines are gone, no passage; and another hadith than the entry\'s',
      loud.length === 0 && read(star(SAHIH), NAMES + ' ' + MATN) === '', loud.join());

    // through the pass: a collector of the ladder confirms, a grader's entry carries the ruling in its lines alone
    const LADDER45 = await esm('lib/takhrij-ladder.js'); const book = { subjectId: ((LADDER45.TAKHRIJ_LADDER.find((r) => !r.grader && !r.shaykh) || {}).ids || [])[0] }; const grader = 'FC-002053'; const second = LADDER45.RULING_BOOK_IDS[0];
    const seen45 = []; const foldedStar = star(SAHIH).split(NL45).join(' ');
    const look45 = (lined) => async (matns, options) => { seen45.push(options || {}); return matns.map((m) => ({ matn: m, subjectIds: [book.subjectId, grader], atoms: [atomFor(MATN, '\u0639\u0645\u0631'), foldedStar], ...(options && options.lines === true && lined ? { lined: ['', star(SAHIH)] } : {}) })); };
    const TEXT45 = atomFor('X', 'Y').split(': ')[1] + ': \u00ab' + MATN + '\u00bb.';
    const memoG = new Map(); const tail45 = (r) => String((r.entries[0] || {}).parenthetical || '').split(' \u00b7 ').pop();
    const off45 = await T.applyTakhrij(TEXT45, { env: ON, lookup: look45(true), memo: memoG }); const offAsked = seen45.splice(0);
    const on45 = await T.applyTakhrij(TEXT45, { env: ON, lookup: look45(true), memo: memoG, graderEntries: true }); const onAsked = seen45.splice(0);
    const bare45 = await T.applyTakhrij(TEXT45, { env: ON, lookup: look45(false), graderEntries: true }); const word45 = []; for (const v of ['true', 1, {}, null, false]) word45.push((await T.applyTakhrij(TEXT45, { env: ON, lookup: look45(true), graderEntries: v })).text === off45.text);
    const hOff = await T.gradingHeadForQuestion({ question: '\u0645\u0627 \u062f\u0631\u062c\u0629 ' + HAD + ' \u00ab' + MATN + '\u00bb\u061f', env: ON, lookup: look45(true) });
    const hOn = await T.gradingHeadForQuestion({ question: '\u0645\u0627 \u062f\u0631\u062c\u0629 ' + HAD + ' \u00ab' + MATN + '\u00bb\u061f', env: ON, lookup: look45(true), graderEntries: true });
    const hBoth = await T.gradingHeadForQuestion({ question: '\u0645\u0627 \u062f\u0631\u062c\u0629 ' + HAD + ' \u00ab' + MATN + '\u00bb\u061f', env: ON, lookup: look45(true), bothReadings: true });
    const hNone = await T.gradingHeadForQuestion({ question: 'x', env: ON, lookup: look45(true), bothReadings: true });
    ok('CC45-Tb THE PASS READS IT ON THE CALLER\'S WORD ALONE (graderEntries, the word true and nothing else): the brackets carry the ruling where the pass of before says that none was found, and so does the head of the asked text -- asked for in both readings it is one call that answers the head of before and, beside it, that one (nothing at all where no head applies); the lookup is asked for the lines on that word only; a state kept in the turn\'s memo without the word is not taken with it; a lookup that gives no lines gives the brackets of before',
      !!book.subjectId && off45.text.includes(' (') && tail45(off45) !== SAHIH && tail45(on45) === SAHIH && on45.text !== off45.text && word45.length === 5 && word45.every(Boolean) && bare45.text === off45.text
      && offAsked.length > 0 && offAsked.every((o) => !('lines' in o)) && onAsked.length > 0 && onAsked.every((o) => o.lines === true)
      && !!hOff && !!hOn && hOff.head !== hOn.head && hOn.head.includes(SAHIH) && !hOff.head.includes(SAHIH)
      && !!hBoth && hBoth.head === hOff.head && !!hBoth.entries && hBoth.entries.head === hOn.head && !('entries' in hOff) && !('entries' in hOn) && hNone === null,
      JSON.stringify([!!book.subjectId, tail45(off45).length, tail45(on45).length, word45, bare45.text === off45.text, offAsked.length, onAsked.length, !!hOff, !!hOn, hOff && hOn && hOff.head !== hOn.head]));
    // the ruling books are asked where they were asked before the entry was read: a second grader is heard, and the graders' agreement judges both
    const asked45 = []; const lookTwo = (word) => async (matns, options) => { asked45.push((options && options.bookIds || []).join() === LADDER45.RULING_BOOK_IDS.join()); return matns.map((m) => (asked45[asked45.length - 1] ? { matn: m, subjectIds: [second], atoms: ['X 5 - \u00ab' + MATN + '\u00bb. (' + word + ')'] }
      : { matn: m, subjectIds: [book.subjectId, grader], atoms: [atomFor(MATN, '\u0639\u0645\u0631'), foldedStar], ...(options && options.lines === true ? { lined: ['', star(SAHIH)] } : {}) })); };
    const two45 = async (word, o) => { asked45.length = 0; const r = await T.applyTakhrij(TEXT45, { env: ON, lookup: lookTwo(word), ...o }); return [tail45(r), asked45.filter(Boolean).length]; };
    const agreeOn = await two45(SAHIH, { graderEntries: true }); const splitOn = await two45(HASAN, { graderEntries: true }); const splitOff = await two45(HASAN, {});
    ok('CC45-Tb ...IT ADDS AND NEVER REPLACES: with an entry\'s ruling in hand the ruling books are still asked, once, as before; a second grader of the same ruling leaves it, one of another ruling makes the no-grade words (the agreement of the graders stays) and never one grade in the place of another; [control] without the word the second grader\'s ruling stands alone',
      JSON.stringify(agreeOn) === JSON.stringify([SAHIH, 1]) && splitOn[0] === tail45(off45) && splitOn[1] === 1 && JSON.stringify(splitOff) === JSON.stringify([HASAN, 1]), JSON.stringify([agreeOn.map((x) => String(x).length), splitOn.map((x) => String(x).length), splitOff.map((x) => String(x).length)]));
    // the runner: the lines ride beside the rows, for a grader's book alone, and no row gains a field
    const TOOLS45 = await esm('lib/free-brain/tools.js'); const rows45 = []; const ctx45 = [];
    const hit45 = (id, text) => ({ atom_id: id + ':0001', subject_id: id, book_title: 'B', author: 'A', text, page_citable: false, numbering: 'auto', truncated: false, score: 1 });
    const fetch45 = async () => { const body = JSON.stringify({ hits: [hit45(book.subjectId, 'L1' + NL45 + 'L2 ' + MATN), hit45(grader, star(SAHIH))] }); return { ok: true, status: 200, headers: { get: (k) => (/content-type/iu.test(k) ? 'application/json' : null) }, text: async () => body, json: async () => JSON.parse(body) }; };
    const base45 = T.runnerLookup(async (name, input, ctx) => { ctx45.push('linesOf' in ctx); const out = await TOOLS45.runTool(name, input, ctx); rows45.push(JSON.stringify(out.added.map((r) => ({ ...r, ref: 0 })))); return out; }, { table: TOOLS45.createEvidenceTable(), degraded: [], spend: [], libFlagValue: 'on', libToken: 'guard-token', fetchImpl: fetch45 });
    const [plain45] = await base45([MATN]); const [lined45] = await base45([MATN], { lines: true });
    ok('CC45-Tc THE LINES RIDE BESIDE THE ROWS: asked for them, the runner gives each grader\'s passage with its line breaks (another book\'s as nothing) and the same atoms, ids and rows as before, byte for byte -- no row carries the lines; not asked, the answer has no such field and the tool is not told',
      plain45.atoms.length === 2 && !plain45.atoms.some((a) => a.includes(NL45)) && !('lined' in plain45) && JSON.stringify(plain45) === JSON.stringify({ ...lined45, lined: undefined })
      && Array.isArray(lined45.lined) && lined45.lined.length === 2 && lined45.lined[0] === '' && lined45.lined[1] === star(SAHIH).trim() && rows45.length === 2 && rows45[0] === rows45[1] && ctx45.join() === 'false,true',
      JSON.stringify([plain45.failure, plain45.atoms.length, lined45.lined && lined45.lined.map((x) => x.length), rows45.length === 2 && rows45[0] === rows45[1], ctx45]));

    // T2: the closing mark. The four forms of CC44 D2 (LIVE33 Q5): a question mark or a stop inside the second span's marks, straight or directed; and none inside.
    const REST45 = '\u0648\u0625\u0646\u0645\u0627 \u0644\u0643\u0644 \u0627\u0645\u0631\u0626 \u0645\u0627 \u0646\u0648\u0649';
    const whole45 = (m) => ({ matn: m, subjectIds: ['FC-000645', 'FC-000648'], atoms: [0, 1].map(() => atomFor(MATN + '\u060c ' + REST45, '\u0639\u0645\u0631')) }); const lookE = async (matns) => matns.map(whole45);
    const forms = { question: ['"', '\u061f"'], directed: ['\u00ab', '\u061f\u00bb'], stop: ['"', '."'], none: ['"', '"'] }; const gotF = {};
    for (const [k, [open, close]] of Object.entries(forms)) { const text = atomFor('X', 'Y').split(': ')[1] + ': \u00ab' + MATN + '\u00bb\u060c ' + NAMES.split(' ')[0] + ': ' + open + REST45 + close + (k === 'none' ? '\u060c' : '') + ' ' + NAMES + '.'; const pass = (o) => T.applyTakhrij(text, { env: ON, lookup: lookE, hadithEnd: true, ...o }); gotF[k] = { close, on: (await pass({ pastStop: true })).text, off: (await pass({})).text, no: (await pass({ pastStop: 'true' })).text }; }
    const BR45 = ' (\u0645\u062a\u0641\u0642 \u0639\u0644\u064a\u0647)'; const n45 = (t, s) => t.split(s).length - 1;
    const walk45 = Object.entries(forms).map(([k, [open, close]]) => { const text = '\u00ab' + MATN + '\u00bb\u060c ' + NAMES.split(' ')[0] + ': ' + open + REST45 + close + (k === 'none' ? '\u060c' : '') + ' ' + NAMES + '.'; const target = { start: 0, end: MATN.length + 2, matn: MATN }; const next = T.hadithNextWords(atomFor(MATN + '\u060c ' + REST45, '\u0639\u0645\u0631'), MATN);
      const at = (o) => (T.hadithEndAfter(text, target, next, -1, o) || { at: -1 }).at; const bare = text.indexOf(REST45) + REST45.length; return [k, at({ pastStop: true }) - bare, at({}) - bare, at(undefined) - bare, close.length]; });
    ok('CC45-Td A STOP INSIDE THE QUOTATION MARKS IS PART OF THE QUOTATION (T2, pastStop; the witness\'s four forms): with a question mark or a full stop before the closing mark, straight or directed, the hadith\'s end is after the mark -- [control] not asked, it is before the stop, inside the marks, as before; with no stop inside it is after the mark either way',
      walk45.every(([k, on, off, no, len]) => on === len && off === (k === 'none' ? len : 0) && no === off), JSON.stringify(walk45));
    ok('CC45-Td ...AND THE PASS WRITES THEM THERE, ONCE: the brackets right after the closing mark in the four forms; asked with another value than true, the pass of before byte for byte; the form with no stop inside is the same with and without the word',
      Object.values(gotF).every((g) => g.on.includes(REST45 + g.close + BR45) && n45(g.on, BR45) === 1 && g.no === g.off) && gotF.none.on === gotF.none.off && ['question', 'directed', 'stop'].every((k) => gotF[k].on !== gotF[k].off),
      JSON.stringify(Object.entries(gotF).map(([k, g]) => [k, g.on.indexOf(BR45), g.off.indexOf(BR45), g.on === g.off])));
    const fs45 = require('fs'); const src45 = (rel) => fs45.readFileSync(path.join(REPO, rel), 'utf8').split(String.fromCharCode(13, 10)).join(NL45);
    const tk45 = src45('lib/takhrij.js'); const bw45 = src45('lib/before-writing-v2.js'); const ask45 = src45('api/ask.js'); const CU45 = await esm('lib/cures.js'); const ROWS45 = { TG: 'CC45_T_GRADE', TQ: 'CC45_T_QUOTE_END', TT: 'CC45_T_TAIL' };
    ok('CC45-Te THE SWITCHES AND THE SEAMS OF T: three rows, on where not set and off by off, false and 0; the takhrij module reads no switch; the head and the units read the graders\' entries both or neither, on this order\'s turn alone; the older road hands none of the words',
      Object.entries(ROWS45).every(([k, row]) => CU45.CURES[k] && CU45.CURES[k].row === row && CU45.cureOn(k, {}) === true && ['off', 'false', '0'].every((v) => CU45.cureOn(k, { [row]: v }) === false) && [tk45, bw45, ask45].every((s) => !s.includes(row)))
      && !tk45.includes('cureOn') && bw45.split("  const graderEntriesOn = cc45Turn && cureOn('TG', env);").length === 2 && bw45.split('graderEntries: graderEntriesOn, pastStop: cc45Turn && cureOn(\'TQ\', env),').length === 2
      && bw45.split("    graderEntries: band === 'adult' && cureOn('TG', env), // (CC45 T1)" + NL45).length === 3 && bw45.split("cureOn('TG'").length === 4 && bw45.split("cureOn('TQ'").length === 2
      && bw45.split("takhrijDisclosureOnce(String(wire.sent || ''), takhrijNote, cc45Turn && cureOn('TT', env) ? summary.cited : null);").length === 2 && !/graderEntries|pastStop/u.test(ask45),
      JSON.stringify([bw45.split("cureOn('TG'").length, bw45.split("cureOn('TQ'").length, bw45.split("cureOn('TT'").length]));

    // ---- CC46 G1: graders who differ between "sound" and "good" are both named
    const TW46 = await esm('lib/two-graders.js'); const LN46 = await esm('lib/cc46-lines.js'); const rowN = (n) => LADDER45.TAKHRIJ_LADDER.find((r) => r.n === n).ids[0]; const LAST46 = '\u0644\u063a\u064a\u0631\u0647';
    const nameOf = Object.fromEntries(LN46.CC46_GNAMES.split(' | ').map((x) => [x.slice(0, x.indexOf(' ')), x.slice(x.indexOf(' ') + 1)])); const SJ = 'FC-000788'; const WAD = 'FC-002069'; const IRW = 'FC-002053'; const HAY = rowN(29); const FTH = rowN(18);
    const gtwo = (a, b) => LN46.CC46_GTWO.replace('<A>', a).replace('<B>', b); const ALB = nameOf[25]; const inn = (rul, o) => LADDER45.composeParenthetical([book.subjectId, ...Object.keys(rul).filter((k) => k[0] !== '#')], rul, o);
    const both46 = (rul) => { const a = inn(rul, undefined); const b = inn(rul, { twoGraders: TW46.twoGradersOf }); return [a.text, b.text, b]; }; const suffix = (t) => t.split(' \u00b7 ').slice(1).join(' \u00b7 ');
    const g1 = both46({ [SJ]: [SAHIH], [WAD]: [HASAN] }); const g3 = both46({ [SJ]: [SAHIH], [HAY]: [SAHIH], [WAD]: [HASAN] });
    const same46 = { oneMan: { [SJ]: [HASAN], [IRW]: [SAHIH] }, bothSides: { [SJ]: [SAHIH], [IRW]: [HASAN], [WAD]: [HASAN] }, thirdWord: { [SJ]: [HASAN], [WAD]: [SAHIH + ' ' + LAST46] }, weakToo: { [SJ]: [SAHIH], [WAD]: [HASAN], [FTH]: [WEAK] }, weakVoice: { [SJ]: [SAHIH], [WAD]: [HASAN], '#voices': ['weak'] }, oneWord: { [SJ]: [SAHIH], [WAD]: [SAHIH] }, oneGrader: { [WAD]: [HASAN] }, none: { [WAD]: [] } };
    const moved46 = Object.entries(same46).filter(([, rul]) => { const [a, b, r] = both46(rul); return a !== b || 'twoGraders' in r; }).map(([k]) => k);
    ok('CC46-Ga TWO GRADERS OF ONE HADITH WHO DIFFER BETWEEN "SOUND" AND "GOOD" ARE BOTH NAMED (G1): the collector, the separator and the owner\'s sentence GTWO with each grader\'s name from GNAMES -- several of one word together -- ruled, with no single grade; [controls] one man\'s two books, a man on both sides, a third word, a weak ruling, a weak voice, one word, one grader, no ruling: the brackets of before; where no collector is confirmed nothing is written, and the composer called without the reader is the composer of before',
      suffix(g1[0]) === LADDER45.NO_RULING && suffix(g1[1]) === gtwo(ALB, nameOf[8]) && g1[2].ruled === true && g1[2].grade === null && g1[2].silent === false && suffix(g3[1]) === gtwo(ALB + ' \u0648' + nameOf[29], nameOf[8]) && moved46.length === 0
      && LADDER45.composeParenthetical([SJ, WAD], { [SJ]: [SAHIH], [WAD]: [HASAN] }, { twoGraders: TW46.twoGradersOf }).text === '' && inn({ [SJ]: [SAHIH], [WAD]: [HASAN] }, { twoGraders: true }).text === g1[0], JSON.stringify([moved46, g1.slice(0, 2).map((t) => t.length)]));
    const lookW = async (matns, options) => matns.map((m) => ((options && options.bookIds || []).join() === LADDER45.RULING_BOOK_IDS.join() ? { matn: m, subjectIds: [WAD], atoms: ['X 5 - \u00ab' + MATN + '\u00bb. (' + HASAN + ')'] }
      : { matn: m, subjectIds: [book.subjectId, grader], atoms: [atomFor(MATN, '\u0639\u0645\u0631'), foldedStar], ...(options && options.lines === true ? { lined: ['', star(SAHIH)] } : {}) }));
    const pass46 = (o) => T.applyTakhrij(TEXT45, { env: ON, lookup: lookW, graderEntries: true, ...o }); const p46on = await pass46({ twoGraders: true }); const p46off = await pass46({}); const p46odd = []; for (const v of ['true', 1, {}, null, false]) p46odd.push((await pass46({ twoGraders: v })).text === p46off.text);
    const e46 = p46on.entries[0]; const TWO46 = gtwo(ALB, nameOf[8]); const LK46 = await esm('lib/takhrij-lock.js'); const lock46 = (proofs) => LK46.dropUnsourcedGrades(LK46.lockTakhrij(p46on.text, proofs, {}).text).text;
    ok('CC46-Gb THE PASS WRITES IT ON THE CALLER\'S WORD ALONE (twoGraders, the word true and nothing else), and the entry carries the two graders\' words: with them as a proof page the lock leaves the brackets as they stand, and without that page it takes them out -- the turn hands it (lib/before-writing-v2.js); [control] not asked, the no-ruling words and an entry with no such field',
      p46on.text.includes(' \u00b7 ' + TWO46 + ')') && e46.twoGraders === TWO46 && e46.ruled === true && e46.grade === null && p46off.text.includes(LADDER45.NO_RULING) && !('twoGraders' in p46off.entries[0]) && p46odd.every(Boolean)
      && lock46([{ title: '', passage: TWO46 + ' ' + e46.matn }]) === p46on.text && !lock46([]).includes(TWO46), JSON.stringify([p46on.text.length, p46off.text.length, p46odd, Object.keys(e46).length]));
    const headOf = (entries) => T.gradingHead('\u0645\u0627 \u062f\u0631\u062c\u0629 ' + HAD + ' \u00ab' + MATN + '\u00bb\u061f', entries); const tam = '\u0631\u064f\u0648\u064a \u0639\u0646 '; const T46 = tam + TEXT45;
    const tamOn = await T.applyTakhrij(T46, { env: ON, lookup: lookW, graderEntries: true, twoGraders: true }); const tamOff = await T.applyTakhrij(T46, { env: ON, lookup: lookW, graderEntries: true });
    ok('CC46-Gc THE SEATS THAT READ OUR BRACKETS READ THE NEW FORM: the head of a grade question says of that hadith what it said -- each word with its book -- to the letter; a line that tells the hadith by the form of weakening is strengthened as beside one sound grade; the readers of a grade told and of a reply\'s own claims: a grader is named, and with the brackets taken out the text is the text without them, marks or no marks; the other brackets stay',
      headOf(p46on.entries) === headOf(p46off.entries) && headOf(p46on.entries).length > 0 && (await esm('lib/completion-ledger.js')).graderNamed(p46on.text) === true && tamOn.entries[0].tamridStrengthened === true && tamOff.entries[0].tamridStrengthened === false
      && TW46.withoutTwoGraders('a ' + '(X \u00b7 ' + TWO46 + ') b') === 'a b' && TW46.withoutTwoGraders('a (X \u00b7 ' + TWO46.replace(/[\u064b-\u0652]/gu, '') + ') b') === 'a b' && ['(X \u00b7 ' + HASAN + ')', '(X \u00b7 ' + LADDER45.NO_RULING + ')', '(' + TWO46 + ')'].every((t) => TW46.withoutTwoGraders('a ' + t + ' b') === 'a ' + t + ' b'),
      JSON.stringify([headOf(p46on.entries) === headOf(p46off.entries), headOf(p46on.entries).length, tamOn.entries[0].tamridStrengthened, tamOff.entries[0].tamridStrengthened]));
    ok('CC46-Gd THE SWITCHES AND THE SEAMS OF G: two rows, on where not set and off by off, false and 0; the ladder imports nothing and no takhrij module reads a switch; the turn hands the word and the lock\'s page on an adult\'s written turn of one question alone; the older road hands neither',
      Object.entries({ GT: 'CC46_G_TWO_GRADERS', OG: 'CC46_G_OWN_GRADE' }).every(([k, row]) => CU45.CURES[k] && CU45.CURES[k].row === row && CU45.cureOn(k, {}) === true && ['off', 'false', '0'].every((v) => CU45.cureOn(k, { [row]: v }) === false) && [tk45, bw45, ask45].every((s) => !s.includes(row)))
      && !/^import/mu.test(src45('lib/takhrij-ladder.js')) && !src45('lib/two-graders.js').includes('cureOn(') && bw45.split("twoGraders: cc45Turn && cureOn('GT', env),").length === 2 && bw45.split("ownGradeOnly: cc45Turn && cureOn('OG', env),").length === 2 && bw45.split("cureOn('GT'").length === 2 && bw45.split("cureOn('OG'").length === 2
      && bw45.split('proofs.push({ title: \'\', passage: entry.twoGraders + ').length === 2 && !/twoGraders|ownGradeOnly/u.test(ask45), JSON.stringify([bw45.split("cureOn('GT'").length, bw45.split("cureOn('OG'").length]));

    // ---- CC52 I: an entry of the Irwa that runs past the library's passage has the ruling read from the entry whole (MEASURED, CC52-evidence/I-MEASURE.txt: 118 entries, each read to its end by hand; put to the pass, 19 gain a ruling and none loses one)
    const IW = await esm('lib/cc52-irwa.js'); const { IRWA_WHOLE_ENTRIES: IE } = await esm('lib/data/irwa-whole-entries.js'); const WIN = '\u0635\u062d\u064a\u062d'; const FINE = '\u062d\u0633\u0646';
    const badI = IE.filter(([no, vol, page, id, word, words]) => !(Number.isInteger(no) && Number.isInteger(vol) && Number.isInteger(page) && /^FC-002053:\d{4}:\d{3}$/u.test(id) && [WIN, FINE].includes(word) && words.split(' ').length >= 3 && T.foldArabic(words) === words && IW.wordsAlone(words) === words)).map((x) => x[0]);
    ok('CC52-Ia THE DATA: 118 entries in the book\'s order, one for a number and one for a hadith, each with its volume, page, passage, one of the two sound words and three folded words or more; the entries the reading kept out (149, 732, 1676, 1960, 2570) and the one whose ruling is false for a clause of it (501) are not there',
      IE.length === 118 && badI.length === 0 && new Set(IE.map((x) => x[5])).size === 118 && IE.every((x, k) => k === 0 || x[0] > IE[k - 1][0]) && ![149, 501, 732, 1676, 1960, 2570].some((no) => IE.some((x) => x[0] === no)), JSON.stringify([IE.length, badI]));
    const [noI, , , , wordI, saidI] = IE.find((x) => x[0] === 1537); const PRAY = ' \u0635\u0644\u0649 \u0627\u0644\u0644\u0647 \u0639\u0644\u064a\u0647 \u0648\u0633\u0644\u0645'; const headI = (no, words) => '(' + no + ') - (' + HAD + ': " ' + words + ' " ' + NAMES + ' (2/11) .' + NL45 + '* ' + wordI + '.' + NL45 + NAMES + ' ' + NAMES; const toksI = saidI.split(' ');
    const readI = (passage, own = saidI) => T.rulingOfWholeEntry(passage, T.foldArabic(own));
    ok('CC52-Ib THE READER: the ruling where the reply\'s hadith is the entry\'s words, whole, and the passage opens that entry on them (the prayer on the Prophet, on either side, is no word of them); the reader of before sees no ruling there, for the entry runs past the passage; SILENT where the hadith is a word shorter or longer, is another hadith, or where the passage opens another number, opens that number on other words or only mentions the words',
      wordI === WIN && readI('X' + NL45 + headI(noI, saidI)) === WIN && readI(headI(noI, saidI + PRAY), saidI) === WIN && readI(headI(noI, saidI), saidI + PRAY) === WIN && T.rulingInEntry(headI(noI, saidI), saidI) === '' && T.rulingWrittenFor(headI(noI, saidI), saidI) === ''
      && [readI(headI(noI, saidI), toksI.slice(1).join(' ')), readI(headI(noI, saidI), toksI.slice(0, -1).join(' ')), readI(headI(noI, saidI), saidI + ' ' + NAMES), readI(headI(noI, MATN), MATN), readI(headI(noI + 1, saidI)), readI(headI(noI, saidI + ' ' + NAMES)), readI(headI(noI, MATN) + ' " ' + saidI + ' "'), readI(''), readI(null)].every((x) => x === '')
      && IW.irwaEntryFor(T.foldArabic(saidI)).no === noI && [toksI.slice(0, -1), toksI.slice(1), [...toksI, 'X'], []].every((x) => IW.irwaEntryFor(x.join(' ')) === null), JSON.stringify([readI('X' + NL45 + headI(noI, saidI)).length, T.rulingInEntry(headI(noI, saidI), saidI).length]));
    const lookI = (more = []) => async (matns, options) => matns.map((m) => { const rows = [[book.subjectId, atomFor(saidI, '\u0639\u0645\u0631'), ''], [grader, headI(noI, saidI).split(NL45).join(' '), headI(noI, saidI)], ...more]; return { matn: m, subjectIds: rows.map((r) => r[0]), atoms: rows.map((r) => r[1]), ...(options && options.lines === true ? { lined: rows.map((r) => r[2] || '') } : {}) }; });
    const TEXTI = atomFor('X', 'Y').split(': ')[1] + ': \u00ab' + saidI + '\u00bb.'; const passI = (o, more, text = TEXTI) => T.applyTakhrij(text, { env: ON, lookup: lookI(more), graderEntries: true, twoGraders: true, ...o }); const list = (word) => 'X 5 - \u00ab' + saidI + '\u00bb. (' + word + ')';
    const memoI = new Map(); const offI = await passI({ memo: memoI }); const onI = await passI({ memo: memoI, wholeEntries: true }); const againI = await passI({ memo: memoI, wholeEntries: true }); const backI = await passI({ memo: memoI }); const oddI = []; for (const v of ['true', 1, {}, null, false]) oddI.push((await passI({ wholeEntries: v })).text === offI.text);
    const aloneI = await T.applyTakhrij(TEXTI, { env: ON, lookup: lookI(), wholeEntries: true }); const aloneOff = await T.applyTakhrij(TEXTI, { env: ON, lookup: lookI() }); const partI = TEXTI.replace(saidI, toksI.slice(0, -1).join(' ')); const partOn = await passI({ wholeEntries: true }, [], partI); const partOff = await passI({}, [], partI);
    ok('CC52-Ic THE PASS TAKES IT ON THE CALLER\'S WORD ALONE (wholeEntries, the word true and nothing else, and only where the graders\' entries are read): the brackets carry the entry\'s ruling, and its book beside the entry, where they said that none was found; a state kept without the word is not taken with it, nor the other way round; a reply that tells a word less has the brackets of before',
      tail45(offI) === LADDER45.NO_RULING && tail45(onI) === WIN && onI.entries[0].ruledBy === LADDER45.ladderRowFor(grader).display && againI.text === onI.text && backI.text === offI.text && memoI.size === 2 && oddI.length === 5 && oddI.every(Boolean) && aloneI.text === aloneOff.text && partOn.text === partOff.text && tail45(partOn) === LADDER45.NO_RULING,
      JSON.stringify([tail45(offI).length, tail45(onI).length, memoI.size, oddI, aloneI.text === aloneOff.text, partOn.text === partOff.text]));
    const casesI = { anotherBookOfHis: [[SJ, list(FINE), '']], anotherGrader: [[WAD, list(FINE), '']], weakRuling: [[SJ, list(WEAK), '']], weakVoice: [[FTH, NAMES + ' \u00ab' + saidI + '\u00bb ' + WEAK, '']], sahih: [['FC-000645', atomFor(saidI, '\u0639\u0645\u0631'), '']] }; const movedI = []; for (const [k, more] of Object.entries(casesI)) { const [a, b] = [await passI({}, more), await passI({ wholeEntries: true }, more)]; if (a.text !== b.text) movedI.push([k, tail45(a), tail45(b)].map((x) => String(x).length)); }
    ok('CC52-Id ...IT ADDS AND NEVER TAKES AWAY: a hadith that has a ruling -- another word in another of his books, another grader\'s word, a weak one -- keeps its brackets to the letter; so does one beside which another book writes that it is weak, and one that is in a Sahih',
      movedI.length === 0, JSON.stringify(movedI));
    const askI = (o) => T.gradingHeadForQuestion({ question: '\u0645\u0627 \u062f\u0631\u062c\u0629 ' + HAD + ' \u00ab' + saidI + '\u00bb\u061f', env: ON, lookup: lookI(), bothReadings: true, ...o }); const hI0 = await askI({}); const hI1 = await askI({ wholeEntries: true });
    ok('CC52-Ie THE HEAD OF A GRADE QUESTION READS WHAT THE BRACKETS READ: asked for in both readings, the first is the head of before to the letter and the second names the entry\'s ruling with its book', !!hI0 && !!hI1 && hI0.head === hI1.head && !hI0.entries.head.includes(WIN) && hI1.entries.head.includes(LADDER45.ladderRowFor(grader).display + ': ' + WIN), JSON.stringify([hI0 && hI0.entries.head.length, hI1 && hI1.entries.head.length]));
    ok('CC52-If THE SWITCH AND THE SEAMS OF I: the row is CC52_I_IRWA, on where it is not set and off by off, false and 0, read at the turn alone; the head and the units take it both or neither, where the graders\' entries are read; the older road hands no such word and the ladder\'s own composer is not touched',
      CU45.CURES.IW && CU45.CURES.IW.row === 'CC52_I_IRWA' && CU45.cureOn('IW', {}) === true && ['off', 'false', '0'].every((v) => CU45.cureOn('IW', { CC52_I_IRWA: v }) === false) && [tk45, bw45, ask45, src45('lib/cc52-irwa.js').replace(/^\/\/.*$/gmu, '')].every((s) => !s.includes('CC52_I_IRWA')) && !src45('lib/takhrij-ladder.js').includes('CC52')
      && bw45.split("    wholeEntries: band === 'adult' && cureOn('IW', env), // (CC52 I)" + NL45).length === 3 && bw45.split("  const wholeEntriesOn = graderEntriesOn && cureOn('IW', env);").length === 2 && bw45.split('        wholeEntries: wholeEntriesOn, // CC52 I' + NL45).length === 2 && bw45.split("(graderEntriesOn ? ':ge' : '') + (wholeEntriesOn ? ':we' : '')").length === 2 && bw45.split("cureOn('IW'").length === 4 && !/wholeEntries/u.test(ask45),
      JSON.stringify([bw45.split("cureOn('IW'").length]));
  }

  console.log(`\n=== ${checks - failures}/${checks} — ${failures ? 'FAIL' : 'PASS'} ===`);
  process.exit(failures ? 1 : 0);
})().catch((error) => {
  console.error('GUARD THREW: ' + (error && error.stack ? error.stack : String(error)));
  process.exit(1);
});
