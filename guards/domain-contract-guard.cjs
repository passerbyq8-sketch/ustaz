// guards/domain-contract-guard.cjs — general answers do not inherit the fatwa contract.
'use strict';

const fs = require('fs');
const path = require('path');
const { fresh, runMutant, harness } = require('./output-reviewer-mutant-lib.cjs');
const REVIEWER = path.resolve(__dirname, '..', 'lib', 'output-reviewer.js');
const CORPUS = path.resolve(__dirname, '..', 'fixtures', 'reviewer-variable-claim-corpus.json');
const { ok, finish } = harness('domain-contract');

// ── THE RULE AS IT STOOD BEFORE THE REPAIR (§١) ─────────────────────────────
// Written out here, whole, because the property being proved below is a CONTAINMENT: the narrowed
// rule may fire only where this one fired. A guard that could not state the old rule could not
// tell a narrowing apart from a rewrite, and a rewrite is how a guard gets talked into accepting
// a new set of false positives in exchange for the old ones.
const PRE_REPAIR_MARKERS = /(?:اليوم|الآن|حالي[ًاا]?|أحدث|آخر\s+(?:خبر|الأخبار|سعر|نتيجة)|طقس|درجة\s+الحرارة|سعر|أسعار|نتيجة|أخبار|خبر\s+عاجل|بورصة|سهم|سعر\s+الصرف|عدد\s+الإصابات|هذا\s+(?:الأسبوع|الشهر|العام))/u;

// ── THE RULE AS IT STOOD BEFORE THE WORDS WERE READ (order CC25 W, 2026-12-19) ──
// Whole again, for the same reason: part W is a second narrowing, and the property proved below is the same CONTAINMENT. These are the two
// lists and the calculation test of lib/output-reviewer.js letter for letter; the rule of before fired where both lists matched as runs of
// letters and the sentence was no calculation. The rule of now may fire only where this one fired.
const PRE_W_WHEN = /(?:اليوم|الآن|حالي[ًاا]?|أحدث|آخر\s+(?:خبر|الأخبار|سعر|نتيجة)|هذا\s+(?:الأسبوع|الشهر|العام))/u;
const PRE_W_WHAT = /(?:طقس|درجة\s+الحرارة|سعر|أسعار|نتيجة|أخبار|خبر\s+عاجل|بورصة|سهم|سعر\s+الصرف|عدد\s+الإصابات)/u;
const PRE_W_CALCULATION = /=|[0-9٠-٩]\s*[×÷]|[×÷]\s*[0-9٠-٩]|[0-9٠-٩]\s*\+\s*[0-9٠-٩]|[0-9٠-٩]\s+[-−–*/]\s+[0-9٠-٩]|(?<![\p{Script=Arabic}\p{M}])(?:[وف])?[سص]\s*[+\-−–×÷*/]/u;
const firedBeforeW = (sentence) => !PRE_W_CALCULATION.test(sentence) && PRE_W_WHEN.test(sentence) && PRE_W_WHAT.test(sentence);
// A marker's letters INSIDE ANOTHER WORD: each of these fired before part W and names no price, no weather, no result and no present moment.
// (My own sentences, of the shape of the one LIVE10 B5 lost: none is a reader's or a model's.)
const LETTERS_INSIDE_ANOTHER_WORD = [
  ['calories-in-a-day', 'الصيام المتقطع يقلل السعرات التي تدخل الجسم في اليوم، فينزل الوزن مع الوقت.'],
  ['this-factor', 'هذا العامل يؤثر في نتيجة التحليل تأثيرا واضحا.'],
  ['analyses', 'تحاليل الدم تظهر نتيجة واضحة بعد أسبوع من الصيام.'],
  ['contributes', 'العسل يسهم اليوم وغدا في تقوية المناعة عند الصغار.'],
  ['daily', 'المصروفات اليومية ترفع سعر الخدمة على صاحب المحل.'],
  ['themselves', 'الناس اليوم أحوج إلى أن يراجعوا أنفسهم في ذلك.'],
  ['the-two-days', 'في اليومين الأولين تظهر نتيجة الدواء على المريض.'],
  // (CC25 FAULTS: a word that carries the article takes no pronoun -- «اليومي» is the adjective "daily", not «اليوم» with a pronoun)
  ['daily-with-the-article', 'المشي اليومي يحسن نتيجة التحليل عند المريض.'],
];
// THE SAME WORD with what may be attached to it -- a particle, the article, a possessive pronoun, its plural, the feminine of an adjective:
// each of these fired before and still fires.
const THE_SAME_WORD = [
  ['the-temperature-today-in-kuwait', 'درجة الحرارة اليوم في الكويت 38 مئوية.'],
  ['the-price-of-gold-today', 'سعر الذهب اليوم ثلاثون دينارا للجرام.'],
  ['preposition-and-possessive', 'بلغ الذهب بسعره اليوم ثلاثين دينارا للجرام.'],
  ['article-and-feminine-adjective', 'الأسعار الحالية للنفط تسعون دولارا للبرميل.'],
  ['plural-with-the-article', 'ارتفعت الأسهم اليوم في السوق ارتفاعا كبيرا.'],
  ['lam-and-the-article', 'للطقس اليوم في الرياض حرارة مرتفعة جدا.'],
  ['conjunction', 'ونتيجة المباراة حاليا هدفان مقابل هدف.'],
  ['possessive-on-the-plural', 'وأخبارها الآن أن المباراة انتهت بالتعادل.'],
  // (CC25 FAULTS: a conjunction, and a preposition, before a marker that itself begins with the article)
  ['conjunction-before-the-article', 'والآن سعر النفط تسعون دولارا للبرميل.'],
  ['preposition-before-the-article', 'يتغير سعر الصرف باليوم الواحد أكثر من مرة.'],
  // (CC25 Wb: the longest forms that may stand attached -- five letters before, three after -- are inside the bound of the reading)
  ['the-longest-particles-before', 'وبالأسهم اليوم ارتفعت السوق ارتفاعا كبيرا.'],
  ['the-longest-pronoun-after', 'عرض التاجران الذهب بسعرهما اليوم في السوق.'],
];
// ── A SUPPOSED CASE IS NOT A CLAIM ABOUT THE PRESENT (order CC27 D, 2026-12-20) ──
// A third narrowing, proved as the two before it: the rule of before is run beside the rule of now (this file with the one line of part D
// taken out) and the containment is asserted. The first sentence is the one LIVE12 lost (message 3, sentence 7, whole in the
// [free-brain/redactions] line of its log); the others are mine, in other subjects: none is a reader's or a model's.
const SUPPOSED_NOT_A_CLAIM = [
  ['live12-message3-sentence7', 'فمثالٌ يوضّحُ الفرق: لو أنّ كيلو التفّاحِ غلا هذا الأسبوعَ بسببِ عطلٍ في الشاحناتِ الناقلة، فهذا ارتفاعُ سعرٍ محدود، يزولُ بزوالِ سببه.'],
  ['sibling-weather', 'لو أنّ الطقس اليوم ماطرٌ في مدينتك، فهذه حالةٌ عارضة لا تغيّر مناخ البلد.'],
  ['sibling-match-result', 'ولو خسر فريقك مباراته هذا الأسبوع، فهذه نتيجةٌ لا تدل وحدها على مستواه.'],
  ['sibling-share', 'فلو هبط سهمُ شركةٍ الآن بسبب إشاعة، فذلك هبوطٌ مؤقت يزول بزوالها.'],
  ['sibling-no-comma', 'لو تعطّل الموقع الآن لتأخرت أخبار المباراة عن الناس.'],
];
// EVERYTHING ELSE FIRES AS BEFORE: a claim with no supposition, a supposition that states a figure, and a claim that stands outside what
// the sentence supposes -- before it, after a particle that opens a statement, after the answer of the supposition, after another mark.
const SUPPOSED_STILL_FIRES = [
  ['the-weather-today-is-rainy', 'الطقس اليوم ماطر في الكويت.'],
  ['the-price-of-gold-today-with-its-figure', 'سعر الذهب اليوم ثلاثون دينارا للجرام.'],
  ['supposed-with-a-figure-in-digits', 'لو بلغ سعر الذهب اليوم 30 دينارا للجرام، فهذا ارتفاع كبير.'],
  ['supposed-with-a-figure-in-words', 'لو أنّ سعر الذهب اليوم ثلاثون دينارا للجرام، فهذا سعر مرتفع.'],
  ['supposed-with-a-fraction', 'لو زاد سعر الخبز اليوم نصف دينار، فهذه زيادة ظاهرة.'],
  ['supposed-with-a-percentage', 'لو ارتفع سعر النفط هذا الشهر بنسبة 5%، فهذا ارتفاع محدود.'],
  ['the-claim-stands-before-the-supposition', 'الطقس اليوم ماطر، ولو خرجت فخذ مظلتك.'],
  ['the-present-marker-stands-outside-the-supposed-clause', 'لو ارتفع سعر الخبز، فلا تشتر منه اليوم.'],
  ['the-claim-stands-after-a-statement-particle', 'لو سألتني لقلت لك إن سعر الذهب اليوم مرتفع جدا.'],
  ['the-claim-stands-in-a-reason-after-the-supposition', 'لو خرجت الآن لأخذت مظلتي، لأن الطقس ماطر جدا.'],
  ['the-claim-stands-after-the-answer', 'لو تأخرت الآن فلا بأس، فهذا يسير، والطقس ماطر جدا.'],
  ['the-claim-stands-after-but', 'لو خرجت الآن فلا بأس عليك لكن الطقس ماطر جدا.'],
  ['another-sentence-mark-ends-the-supposition', 'لو سألتني الآن لقلت: الطقس ماطر جدا.'],
  ['no-supposition-at-all', 'ارتفعت الأسهم اليوم في السوق ارتفاعا كبيرا.'],
];

const stableInput = {
  text: 'ناتج ضرب سبعة في ثمانية هو ستة وخمسون.', evidence: [], domain: 'general', mode: 'موجز',
};
const retrievedButUnneeded = {
  id: 'math-1', title: 'جدول الضرب', url: 'https://education.example/math/seven-times-eight',
  scholar: 'موسوعة تعليمية', snippet: 'سبعة في ثمانية يساوي ستة وخمسين.', date: '2026-08-16',
};
// ── WHAT THE BADGE USED TO PROVE, AND WHERE IT IS PROVED NOW (owner, 18 Sep) ─
//
// This predicate used to read GENERAL_STABLE off the text: the badge said «this lane recognised
// a stable general sentence and let it through». The badge is no longer written anywhere, by the
// owner's order, so the same property is read from the two things that DID survive it — the
// sentence, and the reviewer's own record of the branch it took.
//
// MEASURED, and it is why the annotation is load-bearing here rather than decorative: with the
// badge gone, the `force-general-through-fiqh-law` mutant below returns text that is
// BYTE-IDENTICAL to the clean lane's for this input. `out.text` alone can no longer tell the two
// lanes apart, and a predicate written on text alone would let that mutant live.
// `annotations[0].action` is the last place in the product where the distinction is recorded.
//
// The three negative clauses are kept exactly as they stood — no fiqh wrapper, no refusal, no
// source tail — and to them is added the owner's new rule: that NO review tag is welded onto a
// general answer at all. So this predicate now fails in both directions, if the lane stops being
// general and if a tag ever comes back.
const keepsStableGeneral = (module) => {
  const out = module.reviewAnswer(stableInput);
  return out.text.includes('ستة وخمسون')
    && out.text.includes(stableInput.text)
    && out.annotations[0]?.action === 'tagged-stable-general-knowledge'
    && !Object.values(module.REVIEW_TAGS).some((reviewTag) => out.text.includes(reviewTag))
    && !out.text.includes('لم يصلني نصٌّ')
    && !out.text.includes('المصدر:');
};

(async () => {
  try {
    const module = await fresh(REVIEWER, 'domain-base');
    ok('stable general knowledge remains answerable without a source', keepsStableGeneral(module));
    const uncarded = module.reviewAnswer({ ...stableInput, evidence: [retrievedButUnneeded] });
    ok('a retrieved result does not earn a source tail when stable knowledge needs none',
      !uncarded.text.includes(retrievedButUnneeded.url)
        && !uncarded.text.includes('المصدر:')
        && uncarded.annotations[0]?.evidenceId === undefined, uncarded.text);
    const dynamic = module.reviewAnswer({
      text: 'درجة الحرارة اليوم في الكويت 38 مئوية.', domain: 'general', mode: 'عادي',
      evidence: [{
        id: 'w1', title: 'طقس الكويت', url: 'https://weather.example/kuwait',
        scholar: 'إدارة الأرصاد', snippet: 'درجة الحرارة اليوم في الكويت 38 مئوية.', date: '2026-08-16',
      }],
    });
    ok('mutable general knowledge receives its dated link, not a fatwa wrapper',
      /https:\/\/weather\.example\/kuwait/u.test(dynamic.text)
        && /2026-08-16/u.test(dynamic.text)
        && !dynamic.text.includes(module.REVIEW_TAGS.FIQH_UNSOURCED), dynamic.text);
    const wrongNumber = module.reviewAnswer({
      text: 'درجة الحرارة اليوم في الكويت 38 مئوية.', domain: 'general', mode: 'عادي',
      evidence: [{
        id: 'w2', title: 'طقس الكويت', url: 'https://weather.example/kuwait',
        scholar: 'إدارة الأرصاد', snippet: 'درجة الحرارة اليوم في الكويت 20 مئوية.', date: '2026-08-16',
      }],
    });
    ok('a topical dated source with a different number does not license the mutable claim',
      wrongNumber.text === module.REVIEW_DYNAMIC_UNSOURCED
        && !wrongNumber.text.includes('https://weather.example/kuwait'), wrongNumber.text);

    // ── §١: WHAT A VARIABLE CLAIM IS, MEASURED AND NOT GUESSED ───────────────
    //
    // THE DEFECT. The rule that replaces an unsupported claim about the changing world used to
    // fire on ANY ONE of seventeen markers, and replacing means DELETING the sentence and putting
    // «لم يصلني مصدرٌ مؤرّخ…» where it stood. On the owner's twenty-question battery it fired
    // eight times — twice inside one worked equation and four times inside another — so the reader
    // watched «٢س + ٥٠ = ٥٥» being solved with a refusal wedged between the lines of the solution.
    //
    // THE MEASUREMENT. fixtures/reviewer-variable-claim-corpus.json holds EVERY sentence in all
    // eighty answers of that battery that the pre-repair rule matched, produced by
    // tools/reviewer-dynamic-measure.mjs. Fourteen of them, and not one is a variable claim: three
    // are the verb «أحدثَ» (broke his ablution) read as the elative «latest», three are the
    // unknown of a word problem, four are «الآن» in a race riddle and in a creedal constant, two
    // are «ذلك اليوم» of a broken fast, one is «الأخبار الصحيحة» about the Prophet, and one is a
    // sentence that says outright that it is not about real prices.
    //
    // The four cases after them are NOT from the corpus. They are the negative witness, and they
    // are why this section cannot be satisfied by a reviewer that simply stopped checking.
    const corpus = JSON.parse(fs.readFileSync(CORPUS, 'utf8'));
    ok('the variable-claim corpus schema is exact',
      corpus.schema === 'ezik.reviewer.variable-claim-corpus.v1');
    ok('the corpus carries the fourteen measured sentences and the four-case negative witness',
      corpus.cases.length === 18
        && corpus.cases.filter((c) => !c.variable).length === 14
        && corpus.cases.filter((c) => c.variable).length === 4,
      JSON.stringify(corpus.cases.length));
    // Every measured sentence is fed through the GENERAL lane on purpose — the lane the rule lives
    // in — so a sentence that only escapes because the fiqh branch caught it first does not count
    // as escaping.
    const readsCorpusRight = (mod) => corpus.cases.every((entry) => {
      const out = mod.reviewAnswer({ text: entry.text, evidence: [], domain: 'general', mode: 'عادي' });
      const replaced = out.annotations[0]?.action === 'replaced-unsupported-dynamic-claim';
      return replaced === Boolean(entry.variable);
    });
    for (const entry of corpus.cases) {
      const out = module.reviewAnswer({ text: entry.text, evidence: [], domain: 'general', mode: 'عادي' });
      const replaced = out.annotations[0]?.action === 'replaced-unsupported-dynamic-claim';
      ok((entry.variable ? 'a REAL variable claim is still replaced: ' : 'not a variable claim, not replaced: ')
        + entry.id, replaced === Boolean(entry.variable), entry.why + ' | ' + out.text.slice(0, 140));
      if (!entry.variable) {
        ok('...and ' + entry.id + ' reaches the reader in his own words',
          out.text.includes(entry.text), out.text.slice(0, 140));
      }
    }
    ok('all eighteen corpus cases are read correctly', readsCorpusRight(module));
    // THE NARROWING IS A NARROWING. Nothing may now be replaced that the old rule left alone.
    ok('every claim the narrowed rule replaces, the old alternation matched too',
      corpus.cases.every((entry) => {
        const out = module.reviewAnswer({ text: entry.text, evidence: [], domain: 'general', mode: 'عادي' });
        return out.annotations[0]?.action !== 'replaced-unsupported-dynamic-claim'
          || PRE_REPAIR_MARKERS.test(entry.text);
      }));

    // ── CC25 W: THE TWO LISTS ARE READ AS WORDS ──────────────────────────────
    // MEASURED (LIVE10 B5): a worldly answer lost its first sentence, and then the whole reply, to this rule: the sentence held the word for
    // calories, inside which the letters of the price marker stand, and the word for the day.
    const firesNow = (mod, text) => mod.reviewAnswer({ text, evidence: [], domain: 'general', mode: 'عادي' }).annotations[0]?.action === 'replaced-unsupported-dynamic-claim';
    const reviewerSource = fs.readFileSync(REVIEWER, 'utf8');
    ok('[CC25 W] NOT ONE MARKER IS ADDED AND NONE IS REMOVED: the two lists and the calculation test stand in the reviewer letter for letter as this guard holds them',
      reviewerSource.split('const DYNAMIC_WHEN = ' + String(PRE_W_WHEN) + ';').length === 2 && reviewerSource.split('const DYNAMIC_WHAT = ' + String(PRE_W_WHAT) + ';').length === 2
        && reviewerSource.split('const CALCULATION_RE = ' + String(PRE_W_CALCULATION) + ';').length === 2);
    for (const [id, text] of LETTERS_INSIDE_ANOTHER_WORD) {
      const out = module.reviewAnswer({ text, evidence: [], domain: 'general', mode: 'عادي' });
      ok('[CC25 W] the letters of a marker inside another word are not a match: ' + id + ' fired before, does not fire now, and reaches the reader in its own words',
        firedBeforeW(text) && !firesNow(module, text) && out.text.includes(text), out.text.slice(0, 140));
    }
    for (const [id, text] of THE_SAME_WORD) {
      ok('[CC25 W] a word with its particles, its plural or its possessive form is the same word: ' + id + ' still fires',
        firedBeforeW(text) && firesNow(module, text), module.reviewAnswer({ text, evidence: [], domain: 'general', mode: 'عادي' }).text.slice(0, 140));
    }
    const everySentence = [...corpus.cases.map((entry) => entry.text), ...LETTERS_INSIDE_ANOTHER_WORD.map(([, text]) => text), ...THE_SAME_WORD.map(([, text]) => text)];
    ok('[CC25 W] THE NARROWING IS A NARROWING: every sentence the rule fires on now, the rule of before fired on too -- over the measured corpus and every sentence of this section',
      everySentence.length === corpus.cases.length + LETTERS_INSIDE_ANOTHER_WORD.length + THE_SAME_WORD.length && everySentence.every((text) => !firesNow(module, text) || firedBeforeW(text))
        && everySentence.filter((text) => firesNow(module, text)).length >= THE_SAME_WORD.length);
    const readsWordsRight = (mod) => LETTERS_INSIDE_ANOTHER_WORD.every(([, text]) => !firesNow(mod, text)) && THE_SAME_WORD.every(([, text]) => firesNow(mod, text));
    ok('[CC25 W] the two sets are read right together', readsWordsRight(module));
    // CC25 Wb: THE READING OF A WORD IS BOUNDED. One run of letters with no space was walked whole once for every match in it -- the square
    // of its length, on a text a model wrote (measured: 12,000 letters 1.4 s; 30,000 about nine). Nothing that may stand attached is longer
    // than a few letters, so the walk stops there and the match is refused: the same answers, in a time that grows with the length alone.
    const longRun = 'سهم'.repeat(10000) + ' اليوم';
    const runStarted = Date.now();
    const runFired = firesNow(module, longRun);
    const runMs = Date.now() - runStarted;
    ok('[CC25 Wb] THE READING OF A WORD IS BOUNDED: one run of 30,000 letters with no space is no match, and is read in under three seconds',
      firedBeforeW(longRun) && runFired === false && runMs < 3000, 'ms ' + runMs);
    const lettersMutant = await runMutant({
      sourceFile: REVIEWER,
      name: 'letters-inside-another-word-match-again',
      transform: (source) => source.replace(
        '    if (markerStandsAsWord(sentence, match.index, match.index + match[0].length)) return true;',
        '    return true; // mutant: any run of letters is a match again'),
      survives: readsWordsRight,
    });
    ok('[CC25 W] letters mutant seam applied', lettersMutant.changed, lettersMutant.error);
    ok('[CC25 W] letters mutant module loaded successfully', lettersMutant.loaded, lettersMutant.error);
    ok('[CC25 W] MUTANT KILLED: the letters of a marker inside another word cannot condemn a sentence again',
      lettersMutant.loaded && lettersMutant.survived === false, JSON.stringify(lettersMutant));
    const particlesMutant = await runMutant({
      sourceFile: REVIEWER,
      name: 'a-word-with-its-particles-is-another-word',
      transform: (source) => source.replace(
        "const MARKER_PROCLITICS = /^[وف]?(?:لل|[بكل]?(?:ال)?)$/u;",
        'const MARKER_PROCLITICS = /^$/u; // mutant: nothing may stand attached before a marker'),
      survives: readsWordsRight,
    });
    ok('[CC25 W] particles mutant seam applied', particlesMutant.changed, particlesMutant.error);
    ok('[CC25 W] particles mutant module loaded successfully', particlesMutant.loaded, particlesMutant.error);
    ok('[CC25 W] MUTANT KILLED: a word with its attached particles stays the same word',
      particlesMutant.loaded && particlesMutant.survived === false, JSON.stringify(particlesMutant));
    const endingsMutant = await runMutant({
      sourceFile: REVIEWER,
      name: 'nothing-may-follow-a-marker',
      transform: (source) => source.replace(
        "  if (!after) return true;\n  if (last.endsWith('ي') && MARKER_NISBA_ENDING.test(after)) return true;",
        '  return !after; // mutant: a possessive form and the feminine of an adjective are other words'),
      survives: readsWordsRight,
    });
    ok('[CC25 W] endings mutant seam applied', endingsMutant.changed, endingsMutant.error);
    ok('[CC25 W] endings mutant module loaded successfully', endingsMutant.loaded, endingsMutant.error);
    ok('[CC25 W] MUTANT KILLED: a possessive form, and the feminine of an adjective, stay the same word',
      endingsMutant.loaded && endingsMutant.survived === false, JSON.stringify(endingsMutant));

    // ── CC27 D: A SUPPOSED CASE IS NOT A CLAIM ABOUT THE PRESENT ─────────────
    // MEASURED (LIVE12 message 3): the reader asked for a difference with a clear example, and the example's sentence -- «لو أنّ ...», a
    // case its own writer only supposed -- was replaced by the line about a dated source.
    for (const [id, text] of SUPPOSED_NOT_A_CLAIM) {
      const out = module.reviewAnswer({ text, evidence: [], domain: 'general', mode: 'عادي' });
      ok('[CC27 D] a sentence that only supposes -- its present moment inside what it supposes, no figure in it -- is no claim: ' + id + ' does not fire and reaches the reader in its own words',
        !firesNow(module, text) && out.text.includes(text), out.text.slice(0, 140));
    }
    for (const [id, text] of SUPPOSED_STILL_FIRES) {
      ok('[CC27 D] everything else fires as before: ' + id + ' still fires', firesNow(module, text), module.reviewAnswer({ text, evidence: [], domain: 'general', mode: 'عادي' }).text.slice(0, 140));
    }
    const readsSupposedRight = (mod) => SUPPOSED_NOT_A_CLAIM.every(([, text]) => !firesNow(mod, text)) && SUPPOSED_STILL_FIRES.every(([, text]) => firesNow(mod, text));
    ok('[CC27 D] the two sets are read right together', readsSupposedRight(module));
    // THE RULE OF BEFORE is this file with the one line of part D taken out: it is run beside the rule of now, and it is the first mutant.
    const everyD = [...everySentence, ...SUPPOSED_NOT_A_CLAIM.map(([, text]) => text), ...SUPPOSED_STILL_FIRES.map(([, text]) => text)];
    let firedBeforeD = null;
    const supposedMutant = await runMutant({
      sourceFile: REVIEWER,
      name: 'a-supposed-case-is-a-claim-again',
      transform: (source) => source.replace('  if (onlySupposes(sentence)) return false; // (CC27 D)\n', ''),
      survives: (mod) => { firedBeforeD = everyD.map((text) => firesNow(mod, text)); return readsSupposedRight(mod); },
    });
    ok('[CC27 D] supposed-case mutant seam applied', supposedMutant.changed, supposedMutant.error);
    ok('[CC27 D] supposed-case mutant module loaded successfully', supposedMutant.loaded, supposedMutant.error);
    ok('[CC27 D] MUTANT KILLED: a supposed case cannot be taken from the reader as a claim again',
      supposedMutant.loaded && supposedMutant.survived === false, JSON.stringify(supposedMutant));
    ok('[CC27 D] THE NARROWING IS A NARROWING: every sentence the rule fires on now, the rule of before fired on too -- over the measured corpus and every sentence of the three sections -- and each supposed sentence fired before',
      Array.isArray(firedBeforeD) && firedBeforeD.length === everyD.length && everyD.every((text, i) => !firesNow(module, text) || firedBeforeD[i] === true)
        && SUPPOSED_NOT_A_CLAIM.every(([, text]) => firedBeforeD[everyD.indexOf(text)] === true) && SUPPOSED_STILL_FIRES.every(([, text]) => firedBeforeD[everyD.indexOf(text)] === true),
      JSON.stringify(firedBeforeD && firedBeforeD.filter(Boolean).length));
    ok('[CC27 D] nothing else of the rule moved: its test is the calculation, then the supposition, then the two lists read as words -- and the supposition test holds no word of the two lists',
      reviewerSource.includes('function isVariableClaim(sentence) {\n  if (CALCULATION_RE.test(sentence)) return false;\n  if (onlySupposes(sentence)) return false; // (CC27 D)\n  return hasMarkerWord(DYNAMIC_WHEN, sentence) && hasMarkerWord(DYNAMIC_WHAT, sentence);\n}')
        && reviewerSource.split('onlySupposes(').length === 3);
    for (const [name, from, to, kills] of [
      ['a-supposed-figure-is-no-figure', '  if (FIGURE_SIGN.test(sentence) || NUMBER_WORD.test(bareLetters(sentence))) return false;\n', '', 'a supposition that states a figure still fires'],
      ['the-present-marker-may-stand-anywhere', 'when.every(([a, b]) => a >= from && b <= supposedEnd)', 'when.every(() => true)', 'the present moment must stand inside what the sentence supposes'],
      ['the-changing-thing-may-stand-anywhere', ' && what.every(([a, b]) => a >= from && b <= answerEnd);', ';', 'a claim that stands outside the supposition and its answer still fires'],
      ['a-statement-particle-ends-nothing', '    end = match.index;\n    break;\n', '', 'a claim that stands after a particle that opens a statement still fires'],
      ['another-mark-ends-nothing', '  if (left) end = from + left.index;\n', '', 'a claim that stands after another sentence mark still fires'],
    ]) {
      const mutant = await runMutant({ sourceFile: REVIEWER, name, transform: (source) => source.replace(from, to), survives: readsSupposedRight });
      ok('[CC27 D] ' + name + ' mutant seam applied', mutant.changed, mutant.error);
      ok('[CC27 D] ' + name + ' mutant module loaded successfully', mutant.loaded, mutant.error);
      ok('[CC27 D] MUTANT KILLED: ' + kills, mutant.loaded && mutant.survived === false, JSON.stringify(mutant));
    }

    // ── §١ MUTANT ١: PUT THE FLAT ALTERNATION BACK ───────────────────────────
    const flatMutant = await runMutant({
      sourceFile: REVIEWER,
      name: 'any-one-marker-is-enough-again',
      transform: (source) => source.replace(
        '  return hasMarkerWord(DYNAMIC_WHEN, sentence) && hasMarkerWord(DYNAMIC_WHAT, sentence);',
        '  return hasMarkerWord(DYNAMIC_WHEN, sentence) || hasMarkerWord(DYNAMIC_WHAT, sentence); // mutant: the old flat list'),
      survives: readsCorpusRight,
    });
    ok('flat-alternation mutant seam applied', flatMutant.changed, flatMutant.error);
    ok('flat-alternation mutant module loaded successfully', flatMutant.loaded, flatMutant.error);
    ok('MUTANT KILLED: one marker on its own cannot condemn a sentence again',
      flatMutant.loaded && flatMutant.survived === false, JSON.stringify(flatMutant));

    // ── §١ MUTANT ٢: DRIVE THE REFUSAL BACK INTO A CALCULATION ───────────────
    // The shape the owner actually read: a price, today, and an equation, all in one sentence.
    const CALCULATION = 'لنفترض أن سعر الدلاغ اليوم س دينارًا، وسعر الجوتي س + 50.';
    const calculationSurvives = (mod) => !mod.reviewAnswer({
      text: CALCULATION, evidence: [], domain: 'general', mode: 'عادي',
    }).text.includes(mod.REVIEW_DYNAMIC_UNSOURCED);
    ok('a worked sum carrying both halves is still not replaced', calculationSurvives(module),
      module.reviewAnswer({ text: CALCULATION, evidence: [], domain: 'general', mode: 'عادي' }).text);
    // ...and the exemption does not swallow a DATE. «2026-08-16» carries two hyphens touching
    // digits; read as subtraction it would exempt the very claims this rule exists to reach, since
    // a variable claim is precisely the kind that names a date.
    for (const dated of [
      'سعر الذهب اليوم 2026-08-16 بلغ ثلاثة آلاف دولار للأوقية.',
      'درجة الحرارة اليوم 16/8 في الكويت 38 مئوية.',
      'أسعار النفط الآن بين 80-90 دولارًا للبرميل.',
    ]) {
      ok('a date or a range is not a calculation: ' + dated.slice(0, 24),
        module.reviewAnswer({ text: dated, evidence: [], domain: 'general', mode: 'عادي' })
          .annotations[0]?.action === 'replaced-unsupported-dynamic-claim',
        module.reviewAnswer({ text: dated, evidence: [], domain: 'general', mode: 'عادي' }).text);
    }
    const sumMutant = await runMutant({
      sourceFile: REVIEWER,
      name: 'refusal-inside-a-calculation-again',
      transform: (source) => source.replace(
        '  if (CALCULATION_RE.test(sentence)) return false;',
        '  // mutant: a worked sum is just another claim about the world'),
      survives: calculationSurvives,
    });
    ok('calculation mutant seam applied', sumMutant.changed, sumMutant.error);
    ok('calculation mutant module loaded successfully', sumMutant.loaded, sumMutant.error);
    ok('MUTANT KILLED: the refusal cannot go back inside a worked equation',
      sumMutant.loaded && sumMutant.survived === false, JSON.stringify(sumMutant));

    const mutant = await runMutant({
      sourceFile: REVIEWER,
      name: 'force-general-through-fiqh-law',
      transform: (source) => source.replace(
        "if (scopedDomain === 'fiqh') {",
        "if (scopedDomain === 'fiqh' || scopedDomain === 'general') {"),
      survives: keepsStableGeneral,
    });
    ok('mutant seam applied', mutant.changed, mutant.error);
    ok('mutant module loaded successfully', mutant.loaded, mutant.error);
    ok('MUTANT KILLED: a general arithmetic answer cannot become a fatwa refusal/contract',
      mutant.loaded && mutant.survived === false, JSON.stringify(mutant));

    const cardMutant = await runMutant({
      sourceFile: REVIEWER,
      name: 'every-retrieved-result-earns-a-card',
      transform: (source) => source.replace(
        "      output.push(part);\n      annotations.push(actionRecord(ordinal, scopedDomain, 'tagged-stable-general-knowledge'",
        "      output.push(sources[0] ? `${part}\\n${sourceTail(sources[0])}` : part);\n      annotations.push(actionRecord(ordinal, scopedDomain, 'tagged-stable-general-knowledge'"),
      survives: (mutantModule) => {
        const out = mutantModule.reviewAnswer({ ...stableInput, evidence: [retrievedButUnneeded] });
        return !out.text.includes(retrievedButUnneeded.url) && !out.text.includes('المصدر:');
      },
    });
    ok('card-entitlement mutant seam applied', cardMutant.changed, cardMutant.error);
    ok('card-entitlement mutant module loaded successfully', cardMutant.loaded, cardMutant.error);
    ok('MUTANT KILLED: retrieval alone cannot award a visible source tail',
      cardMutant.loaded && cardMutant.survived === false, JSON.stringify(cardMutant));
  } catch (error) {
    ok('guard completed without exception', false, error?.stack || String(error));
  }
  process.exit(finish());
})();
