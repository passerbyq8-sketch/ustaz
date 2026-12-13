'use strict';

// guards/citation-section-guard.cjs -- ADDENDUM 1 to ORDER CODEX RESEARCHER (2026-12-05), rule D5:
// Verifies deterministic structural and row-reading citation checks behind BRAIND2_D5.

const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const REPO = path.resolve(__dirname, '..');
const esm = (rel) => import(pathToFileURL(path.join(REPO, rel)).href);

(async function main() {
  const { createBw2Releaser } = await esm('lib/bw2-units.js');
  const { citationSectionOn, citationSectionG5On, citationSectionG6On, citationContext, compatiblePolarity } = await esm('lib/citation-section.js');
  const { canonicalQuranPhrase } = await esm('lib/frozen-text.js');

  let passed = 0;
  async function check(name, fn) {
    await fn();
    passed += 1;
    console.log('PASS ' + name);
  }

  async function runReleaser(writer, rows, opts = {}, chunks = [writer]) {
    let text = '';
    const releaser = createBw2Releaser({
      rows,
      env: { BRAIND2_D5: 'on' },
      mode: 'deep',
      holdUncitedRulings: true,
      emit: (piece) => { text += piece; return true; },
      ...opts,
    });
    for (const chunk of chunks) {
      releaser.push(chunk);
      await new Promise((r) => setImmediate(r));
    }
    const summary = await releaser.end();
    return { text, summary };
  }

  await check('BRAIND2_D5 requires an explicit on value', () => {
    assert.equal(citationSectionOn({ BRAIND2_D5: 'on' }), true);
    assert.equal(citationSectionOn({}), false);
    for (const value of ['off', '', 'ON', ' on ', 'true']) {
      assert.equal(citationSectionOn({ BRAIND2_D5: value }), false);
    }
  });

  await check('headings and announcing lead-ins release with cited section, hold on rollback or empty section', async () => {
    const row = {
      ref: 1, kind: 'encyclopedia', title: 'الموسوعة الفقهية الكويتية — سلم',
      publisher: 'الموسوعة الفقهية الكويتية',
      text: 'يشترط عند المالكية والشافعية قبض رأس مال السلم في مجلس العقد قبل التفرق.',
    };
    const heading = 'المسألة فيها أقوال وتفاصيل، وهذا عرضها كما وقفت عليه في الكتب:\n\n## أولا: حكم قبض رأس المال الواجب عند المالكية';
    const body = 'يشترط عند المالكية قبض رأس مال السلم في مجلس العقد قبل التفرق [[1]].';
    const writer = heading + '\n\n' + body;

    const off = await runReleaser(writer, [row], { env: { BRAIND2_D5: 'off' } });
    const unset = await runReleaser(writer, [row], { env: {} });
    assert.equal(unset.text, off.text);
    assert.equal(off.text.includes('## أولا'), false);
    assert.equal(off.text.includes('قبض رأس مال السلم'), true);

    const on = await runReleaser(writer, [row], {}, [heading + '\n', '\n' + body]);
    assert.equal(on.text.includes('## أولا'), true);
    assert.ok(on.text.indexOf('## أولا') < on.text.indexOf('قبض رأس مال السلم'));

    // Empty section (child held + suggestions block) drops the heading as empty_heading
    const emptyWriter = [
      body,
      '## ثانيا: قول آخر في السلم',
      'قال ابن تيمية: يصح تأخير رأس مال السلم شهرا كاملا.',
      '<suggestions>\n- ما شروط السلم؟\n</suggestions>',
    ].join('\n\n');
    const emptyRes = await runReleaser(emptyWriter, [row]);
    assert.equal(emptyRes.text.includes('## ثانيا'), false);
    assert.equal(emptyRes.summary.holds.empty_heading, 1);

    // Workshop talk is never rescued as announcing prose
    const workshopLead = 'المذاهب الأربعة لم تجمع كلها في النصوص المعروضة هنا، فأذكر ما ثبت منها.\n\n' + body;
    const wsRes = await runReleaser(workshopLead, [row]);
    assert.equal(wsRes.text.includes('النصوص المعروضة'), false);
  });

  await check('nested parent heading survives valid child subheading and drops if entire parent section fails', async () => {
    const row = {
      ref: 1, kind: 'encyclopedia', title: 'الموسوعة الفقهية الكويتية — سلم',
      publisher: 'الموسوعة الفقهية الكويتية',
      text: 'يذكر الفقهاء اشتراط قبض الثمن قبل التفرق من مجلس العقد.',
    };
    const okNested = [
      '## أولا: شروط رأس المال الواجب',
      '### الفرع الأول: القبض في المجلس',
      'يذكر الفقهاء اشتراط قبض الثمن قبل التفرق من مجلس العقد [[1]].',
    ].join('\n\n');
    const r1 = await runReleaser(okNested, [row]);
    assert.ok(r1.text.includes('## أولا') && r1.text.includes('### الفرع الأول'));

    const emptyNested = [
      'يذكر الفقهاء اشتراط قبض الثمن قبل التفرق من مجلس العقد [[1]].',
      '## ثانيا: المسألة الواجبة الثانية',
      '### الفرع الأول: مسألة بلا مستند',
      'وقال الغزالي: لا يشترط القبض أصلا في هذا العقد.',
      '## ثالثا: فصل جديد',
    ].join('\n\n');
    const r2 = await runReleaser(emptyNested, [row]);
    assert.equal(r2.text.includes('## ثانيا'), false);
    assert.equal(r2.text.includes('### الفرع الأول'), false);
  });

  await check('encyclopedia, quoted book, and Companion fatwa attributions verified against cited row text', async () => {
    // 1. Encyclopedia named in prose + divine verse restored to mushaf Uthmani
    const encRow = {
      ref: 1, kind: 'encyclopedia', title: 'الموسوعة الفقهية الكويتية — نفقة',
      publisher: 'الموسوعة الفقهية الكويتية',
      text: 'تجب النفقة والسكنى للحامل المطلقة طلاقا رجعيا أو بائنا حتى تضع حملها باتفاق الفقهاء لقوله تعالى وإن كن أولات حمل فأنفقوا عليهن حتى يضعن حملهن.',
    };
    const encUnit = 'تجب النفقة والسكنى للحامل المطلقة طلاقا رجعيا أو بائنا حتى تضع حملها، وذلك باتفاق الفقهاء كما في الموسوعة الفقهية الكويتية، لقوله تعالى: وإن كن أولات حمل فأنفقوا عليهن حتى يضعن حملهن [[1]].';
    const encRes = await runReleaser(encUnit, [encRow]);
    assert.equal(encRes.summary.released, 1);
    const canonical = canonicalQuranPhrase('وإن كن أولات حمل فأنفقوا عليهن حتى يضعن حملهن', '65:6');
    assert.ok(canonical.length > 0 && encRes.text.includes(canonical));

    // Misquoted verse after قوله تعالى is held
    const badVerse = 'تجب النفقة للحامل كما في الموسوعة الفقهية الكويتية، لقوله تعالى: وإن كن بلا حمل فأنفقوا عليهن [[1]].';
    const badVerseRes = await runReleaser(badVerse, [encRow]);
    assert.equal(badVerseRes.summary.released, 0);

    // 2. Book row reporting an unretrieved book (شرح الرسالة)
    const bookRow = {
      ref: 2, kind: 'lib_book', recordId: 'FC-001122:1', bookTitle: 'مواهب الجليل',
      title: 'مواهب الجليل', author: 'الحطاب',
      text: 'قال الحطاب: وذكره الزناتي في شرح الرسالة على أنه المذهب فيقيد به كلام غيره.',
    };
    const bookUnit = 'قال الحطاب: وذكره الزناتي في شرح الرسالة على أنه المذهب فيقيد به كلام غيره [[2]].';
    const bookRes = await runReleaser(bookUnit, [bookRow]);
    assert.equal(bookRes.summary.released, 1);

    const unmentionedBookUnit = 'قال الحطاب: وذكره الزناتي في رد المحتار على أنه المذهب فيقيد به كلام غيره [[2]].';
    const unmentionedRes = await runReleaser(unmentionedBookUnit, [bookRow]);
    assert.equal(unmentionedRes.summary.released, 0);

    // 3. Fatwa row reporting a Companion hadith
    const fatwaRow = {
      ref: 3, kind: 'fatwa', url: 'https://binbaz.org.sa/fatwas/3775',
      title: 'النوم ينقض الوضوء', publisher: 'ابن باز', scholarId: 'binbaz',
      text: 'من أدلة انتقاض الوضوء بالنوم المستغرق ما روى الصحابي الجليل صفوان بن عسال المرادي رضي الله عنه قال: كان رسول الله ﷺ يأمرنا إذا كنا مسافرين ألا ننزع خفافنا ثلاثة أيام ولياليهن إلا من جنابة ولكن من غائط وبول ونوم أخرجه النسائي والترمذي.',
    };
    const fatwaUnit = 'أما أدلة انتقاض الوضوء بالنوم المستغرق فقد ساقها الشيخ ابن باز [[3]]:\n\nالدليل الأول: حديث صفوان بن عسال المرادي رضي الله عنه قال: «كان رسول الله ﷺ يأمرنا إذا كنا مسافرين ألا ننزع خفافنا ثلاثة أيام ولياليهن إلا من جنابة ولكن من غائط وبول ونوم» [[3]].';
    const fatwaRes = await runReleaser(fatwaUnit, [fatwaRow]);
    assert.equal(fatwaRes.summary.released, 1);
  });

  await check('paired adjacent units, multi-turn dialogue, polarity rejection, and personal/grade guards', async () => {
    const barrakRow = {
      ref: 1, kind: 'fatwa', url: 'https://sh-albarrak.com/fatwas/8775',
      title: 'هل الخلع طلاق أم فسخ', publisher: 'عبد الرحمن البراك',
      text: 'السؤال: الخلع هل هو طلاق أم فسخ؟ الجواب: فيه خلاف، والأظهر أنه فسخ وليس بطلاق.',
    };
    const qaWriter = 'سُئل الشيخ عبد الرحمن البراك: الخلع هل هو طلاق أم فسخ؟\nفأجاب: «فيه خلاف، والأظهر أنه فسخ» [[1]].';
    const qaRes = await runReleaser(qaWriter, [barrakRow]);
    assert.equal(qaRes.summary.released, 2);
    assert.equal(qaRes.summary.held, 0);

    // Contrary polarity on paired sentence is rejected
    const malikiForbid = {
      ref: 1, kind: 'encyclopedia', title: 'الموسوعة الفقهية الكويتية — سلم',
      publisher: 'الموسوعة الفقهية الكويتية',
      text: 'عند المالكية لا يجوز أن يؤخر قبض رأس مال السلم.',
    };
    assert.equal(compatiblePolarity('يجوز عند المالكية أن يؤخر قبض رأس مال السلم.', malikiForbid.text), false);
    const contraryPair = 'يجوز عند المالكية أن يؤخر قبض رأس مال السلم. ويذكر المصدر تفصيل قبض رأس مال السلم عند المالكية [[1]].';
    const contraryRes = await runReleaser(contraryPair, [malikiForbid]);
    assert.equal(contraryRes.text.includes('يجوز عند المالكية'), false);

    // Uncited personal second-person verdict never borrows a general encyclopedia citation
    const birrRow = {
      ref: 1, kind: 'encyclopedia', title: 'الموسوعة الفقهية الكويتية — بر الوالدين',
      publisher: 'الموسوعة الفقهية الكويتية',
      text: 'بر الوالدين فرض عين لا يختص بكونهما مسلمين، بل حتى لو كانا كافرين يجب برهما والإحسان إليهما، وفي الحديث صلي أمك.',
    };
    const personalPair = 'نعم، صل أمك وأحسن إليها، وهذا واجب عليك ولو كانت على غير دينك.\nبر الوالدين فرض عين لا يختص بكونهما مسلمين، بل حتى لو كانا كافرين يجب برهما والإحسان إليهما [[1]].';
    const personalRes = await runReleaser(personalPair, [birrRow]);
    assert.equal(personalRes.text.includes('واجب عليك'), false);
    assert.equal(personalRes.text.includes('بر الوالدين فرض عين'), true);

    // Uncited bare unowned hadith grade never borrows neighbor citation
    const gradeRow = {
      ref: 1, kind: 'lib_book', recordId: 'FC-009999:1', bookTitle: 'فتاوى يسألونك',
      title: 'فتاوى يسألونك', author: 'عفانة',
      text: 'إن هذا الحديث باطل بل قد ذكره ابن الجوزي في الموضوعات.',
    };
    const bareGradePair = 'حديث باطل لا يصح عن النبي صلى الله عليه وسلم.\nفقد ذكره ابن الجوزي في الموضوعات [[1]].';
    const gradeRes = await runReleaser(bareGradePair, [gradeRow]);
    assert.equal(gradeRes.text.includes('حديث باطل لا يصح'), false);
    assert.equal(gradeRes.text.includes('ابن الجوزي'), true);
  });

  await check('paired <hadith> card verifies matn, collector, and attributes strictly', async () => {
    const matn = 'إن الرفق لا يكون في شيء إلا زانه ولا ينزع من شيء إلا شانه';
    const hibbanRow = {
      ref: 1, kind: 'lib_book', recordId: 'lib:FC-000704:fixture', subjectId: 'FC-000704',
      bookTitle: 'صحيح ابن حبان', title: 'صحيح ابن حبان', author: 'ابن حبان',
      text: matn,
    };
    const okHadith = 'الدليل الأول: حديث ابن حبان:\n\n<hadith narrator="صحيح ابن حبان">' + matn + '</hadith>\n\nوهذا نص صريح في الباب يدل على فضل الرفق [[1]].';
    const okRes = await runReleaser(okHadith, [hibbanRow]);
    assert.equal(okRes.text.includes(matn), true);

    for (const badAttr of ['narrator="صحيح ابن حبان ومسلم"', 'narrator="صحيح ابن حبان" grade="صحيح"']) {
      const badHadith = 'الدليل الأول: حديث ابن حبان:\n\n<hadith ' + badAttr + '>' + matn + '</hadith>\n\nوهذا نص صريح في الباب يدل على فضل الرفق [[1]].';
      const badRes = await runReleaser(badHadith, [hibbanRow]);
      assert.equal(badRes.text.includes(matn), false);
    }

    // Encyclopedia row with matn but no collector holds <hadith> as unsupported_matn (not uncited_attribution)
    const encNoCollector = {
      ref: 1, kind: 'encyclopedia', title: 'الموسوعة الفقهية الكويتية — رفق',
      publisher: 'الموسوعة الفقهية الكويتية', text: matn + ' (2).',
    };
    const noColHadith = 'الدليل الأول: حديث الباب:\n\n<hadith>' + matn + '</hadith>\n\nوهذا نص صريح في الباب يدل على فضل الرفق [[1]].';
    const noColRes = await runReleaser(noColHadith, [encNoCollector]);
    assert.equal(noColRes.text.includes(matn), false);
    assert.equal(noColRes.summary.holds.unsupported_matn, 1);
    assert.equal(noColRes.summary.holds.uncited_attribution || 0, 0);
  });

  await check('bounded own-search absence verified against turn rows', async () => {
    const q = 'ما مذهب الأئمة الأربعة في عدد التكبيرات الزوائد في صلاة العيدين؟';
    const encWithMaliki = {
      ref: 1, kind: 'lib_book', recordId: 'FC-000100:1',
      bookTitle: 'الموسوعة الفقهية الكويتية', title: 'الموسوعة الفقهية الكويتية · ج13 · ص209',
      text: 'التكبيرات الزوائد في صلاة العيدين: قال المالكية والحنابلة إن صلاة العيدين فيها ست تكبيرات في الأولى وخمس في الثانية.',
    };
    const falseAbsence = 'لم أقف على نص لمذهب المالكية في هذه المسألة بعينها.';
    const falseRes = await runReleaser(falseAbsence, [encWithMaliki], { question: q });
    assert.equal(falseRes.summary.released, 0);

    const ownBooksAbsence = 'لم أقف على نص من كتب مذهب المالكية في هذه المسألة.';
    const trueOwnBooks = await runReleaser(ownBooksAbsence, [encWithMaliki], { question: q });
    assert.equal(trueOwnBooks.summary.released, 1);
  });

  await check('citationContext stops at section boundaries', async () => {
    const ctx = citationContext(
      (b) => [...String(b || '').matchAll(/\[\[(\d+)\]\]/gu)].map((m) => Number(m[1])),
      (b) => String(b || '').startsWith('## '),
    );
    const pcs = ['## فصل أول', 'حكم أول [[2]].', 'نهاية الفصل.', '## فصل ثان', 'حكم ثان [[3]].'].map((body) => ({ body }));
    ctx.register(pcs);
    ctx.close();
    assert.deepEqual((await ctx.read(pcs[2], 'pair')).after, []);
  });

  await check('BRAIND2_G5 splits fused lead+heading, verifies claim-carrying headings against section rows, and prevents wrong-heading leaks or series gaps', async () => {
    assert.equal(citationSectionG5On({}), true);
    assert.equal(citationSectionG5On({ BRAIND2_G5: 'off' }), false);

    // 1. Fused uncited lead-in + ## أولا heading: sentence held alone, ## أولا releases with section
    const safarRow = {
      ref: 9, kind: 'encyclopedia', title: 'الموسوعة الفقهية الكويتية — سفر',
      publisher: 'الموسوعة الفقهية الكويتية',
      text: 'اتفق الفقهاء على أنه يحرم على المرأة أن تسافر بمفردها، وأنه لا بد من وجود محرم أو زوج معها.',
    };
    const fusedDraft = [
      'سفر المرأة بلا محرم مسألة ورد فيها عن الفقهاء أصل عام واستثناءات، وبيانها على هذا النحو:',
      '## أولا: الأصل العام في المسألة',
      'اتفق الفقهاء على أنه يحرم على المرأة أن تسافر بمفردها ولا بد من محرم أو زوج معها [[9]].',
      '## ثانيا: استثناء الضرورة',
      'اتفق الفقهاء على أنه يحرم على المرأة أن تسافر بمفردها [[9]].',
    ].join('\n\n');
    const g5Fused = await runReleaser(fusedDraft, [safarRow]);
    assert.equal(g5Fused.text.includes('## أولا: الأصل العام في المسألة'), true);
    assert.equal(g5Fused.text.includes('ورد فيها عن الفقهاء أصل عام واستثناءات'), false);
    const g5FusedOff = await runReleaser(fusedDraft, [safarRow], { useG5: false });
    assert.equal(g5FusedOff.text.includes('## أولا: الأصل العام في المسألة'), false);

    // 2. Outer plain ordinal («ثانيا: ...») survives before sub-view («القول الأول: ...»), and claim-carrying view heading verified on section row
    const bainRows = [
      { ref: 1, kind: 'fatwa', url: 'https://binbaz.org.sa/1', title: 'نفقة البائن', publisher: 'ابن باز', scholarId: 'binbaz',
        text: 'المطلقة آخر الثلاث لا نفقة لها ولا سكنى بالمرة.' },
      { ref: 5, kind: 'encyclopedia', title: 'الموسوعة الفقهية الكويتية — حامل', publisher: 'الموسوعة الفقهية الكويتية',
        text: 'تجب النفقة والسكنى للحامل المطلقة. وذهب الحنابلة في رواية أخرى إلى أن المعتدة عن طلاق بائن غير حامل لا سكنى لها.' },
    ];
    const bainDraft = [
      'أولا: المطلقة الحامل',
      'تجب النفقة والسكنى للحامل المطلقة [[5]].',
      'ثانيا: البائن الحائل — أقوال العلماء',
      'القول الأول: لا نفقة لها ولا سكنى',
      'قرر ابن باز أن المطلقة آخر الثلاث لا نفقة لها ولا سكنى بالمرة [[1]].',
      'القول الثاني عند الحنابلة في رواية: لا سكنى لها أيضا',
      'وذكرت الموسوعة أن الحنابلة في رواية أخرى ذهبوا إلى أن المعتدة عن طلاق بائن غير حامل لا سكنى لها [[5]].',
    ].join('\n\n');
    const g5Bain = await runReleaser(bainDraft, bainRows);
    assert.equal(g5Bain.text.includes('ثانيا: البائن الحائل'), true);
    assert.equal(g5Bain.text.includes('القول الثاني عند الحنابلة في رواية: لا سكنى لها أيضا'), true);

    // 3. Unsupported officiality heading («وهو المعتمد عند الحنابلة») is held WITH its section so content never prints under القول الثاني, and القول الرابع renumbers to القول الثالث
    const khulRows = [
      { ref: 1, kind: 'encyclopedia', title: 'الموسوعة الفقهية — خلع', publisher: 'الموسوعة الفقهية الكويتية',
        text: 'القول بأن الخلع طلاق بائن قول جمهور العلماء. وذهب الشافعي في القديم إلى أنه فسخ. وقيل هو موقوف على المال.' },
      { ref: 2, kind: 'lib_book', recordId: 'FC-001000:1', bookTitle: 'الهداية على مذهب الإمام أحمد', title: 'الهداية', author: 'الكلوذاني',
        text: 'إن نوى به الطلاق فهو طلاق وإن لم ينو به الطلاق فإنه فسخ في إحدى الروايتين وفي الأخرى طلقة بائنة.' },
    ];
    const khulDraft = [
      'القول الأول: أنه طلاق بائن',
      'القول بأن الخلع طلاق بائن قول جمهور العلماء [[1]].',
      'القول الثاني: أنه فسخ',
      'ذهب الشافعي في القديم إلى أنه فسخ [[1]].',
      'القول الثالث: التفصيل بالنية واللفظ، وهو المعتمد عند الحنابلة في كتبهم.',
      'ففي الهداية على مذهب الإمام أحمد: إن نوى به الطلاق فهو طلاق وإن لم ينو به الطلاق فإنه فسخ في إحدى الروايتين [[2]].',
      'القول الرابع: أنه موقوف على المال',
      'وقيل هو موقوف على المال [[1]].',
    ].join('\n\n');
    const g5Khul = await runReleaser(khulDraft, khulRows);
    assert.equal(g5Khul.text.includes('وهو المعتمد عند الحنابلة'), false);
    assert.equal(g5Khul.text.includes('ففي الهداية على مذهب الإمام أحمد'), false);
    assert.equal(g5Khul.text.includes('القول الثالث: أنه موقوف على المال'), true);
    assert.equal(g5Khul.text.includes('القول الرابع'), false);
  });

  await check('BRAIND2_G6 binds narration wording from pinned row and releases/holds proof and reasoning together', async () => {
    assert.equal(citationSectionG6On({}), true);
    assert.equal(citationSectionG6On({ BRAIND2_G6: 'off' }), false);

    const safwanMatn = 'كَانَ رَسُولُ اللَّهِ ﷺ يَأْمُرُنَا إِذَا كُنَّا مُسَافِرِينَ أَلَّا نَنْزِعَ خِفَافَنَا ثَلَاثَةَ أَيَّامٍ وَلَيَالِيَهُنَّ إِلَّا مِنْ جَنَابَةٍ وَلَكِنْ مِنْ غَائِطٍ وَبَوْلٍ وَنَوْمٍ';
    const muawiyahMatn = 'العَيْنُ وِكَاءُ السَّهِ؛ فَإِذَا نَامَتِ العَيْنَانِ اسْتَطْلَقَ الوِكَاءُ';
    const r4 = {
      ref: 4, kind: 'fatwa', url: 'https://binbaz.org.sa/fatwas/3775', title: 'النوم ينقض الوضوء إذا كان مستغرقًا',
      publisher: 'ابن باز', scholarId: 'binbaz',
      text: 'النوم ينقض الوضوء إذا كان مستغرقًا قد أزال الشعور؛ لما روى الصحابي الجليل صفوان بن عسال المرادي قال: كان رسول الله ﷺ يأمرنا إذا كنا مسافرين ألا ننزع خفافنا ثلاثة أيام ولياليهن إلا من جنابة ولكن من غائط وبول ونوم أخرجه النسائي، والترمذي واللفظ له، وصححه ابن خزيمة. ولما روى معاوية، عن النبي ﷺ أنه قال: العين وكاء السه؛ فإذا نامت العينان استطلق الوكاء رواه أحمد، والطبراني، وفي سنده ضعف، لكن له شواهد تعضده، كحديث صفوان المذكور، وبذلك يكون حديثا حسنا. (مجموع فتاوى ومقالات الشيخ ابن باز 10/ 144).',
    };

    // 1. T17-D5 shape: <hadith narrator="..." ruling="..."> paired with [[4]] reasoning releases together without series gap
    const t17Draft = [
      'النوم ينقض الوضوء إذا كان مستغرقًا قد أزال الشعور [[4]].',
      '**أدلة النقض بالنوم المستغرق:**',
      'الدليل الأول: حديث صفوان بن عسال المرادي رضي الله عنه قال:\n\n<hadith narrator="أخرجه النسائي والترمذي واللفظ له، وصححه ابن خزيمة" ruling="صححه ابن خزيمة">' + safwanMatn + '</hadith>',
      'ووجه الدلالة كما أورده الشيخ ابن باز: أنه جعل النوم قرين الغائط والبول فيما يوجب نزع الخف، فدل على أنه ناقض مثلهما [[4]].',
      'الدليل الثاني: حديث معاوية رضي الله عنه عن النبي ﷺ:\n\n<hadith narrator="رواه أحمد والطبراني">' + muawiyahMatn + '</hadith>',
      'ووجه دلالته: أن اليقظة وكاء حافظ، فإذا نام العبد انحل هذا الوكاء [[4]].',
    ].join('\n\n');
    const g6Opts = {
      b1: { A2: true },
      b2: { P0A: true },
      r2: { R2F: true },
      rewrite: async () => 'النوم ينقض الوضوء لأنه جعله قرين الغائط والبول فيما يوجب نزع الخفاف.',
    };
    const g6On = await runReleaser(t17Draft, [r4], g6Opts);
    assert.equal(g6On.text.includes('الدليل الأول: حديث صفوان'), true);
    assert.equal(g6On.text.includes('ووجه الدلالة كما أورده الشيخ ابن باز'), true);
    assert.equal(g6On.text.includes('الدليل الثاني: حديث معاوية'), true);

    const g6Off = await runReleaser(t17Draft, [r4], { ...g6Opts, useG6: false });
    assert.equal(g6Off.text.includes('الدليل الأول: حديث صفوان'), false);
    assert.equal(g6Off.text.includes('قرين الغائط والبول'), true);

    // 2. Narration whose wording stands on a pinned row takes its reference from that row even when neither unit writes [[n]]
    const uncitedMatnDraft = [
      'الدليل الأول: حديث صفوان بن عسال المرادي رضي الله عنه قال:\n\n«' + safwanMatn + '»',
      'ووجه دلالته: أنه جعل النوم قرين الغائط والبول في إيجاب الوضوء.',
    ].join('\n\n');
    const g6Pinned = await runReleaser(uncitedMatnDraft, [r4], { holdUncitedRulings: false, b2: { P0A: true } });
    assert.equal(g6Pinned.text.includes('حديث صفوان بن عسال'), true);
    assert.equal(g6Pinned.text.includes('عزاه المصدر إلى النسائي والترمذي'), true);
    assert.equal(g6Pinned.text.includes('ووجه دلالته: أنه جعل النوم قرين الغائط'), true);

    // 3. Proof held -> reasoning held with it (never orphaned even without 'و' or when R2F is active)
    const heldProofDraft = [
      'النوم ينقض الوضوء إذا كان مستغرقًا قد أزال الشعور [[4]].',
      'الدليل الأول: حديث جابر بن عبد الله أن النبي ﷺ قال:\n\n«من نام جالسا في السفينة فعليه الغسل»',
      'وجه الدلالة كما أورده الشيخ ابن باز: أن النوم مظنة الحدث [[4]].',
    ].join('\n\n');
    const g6HeldProof = await runReleaser(heldProofDraft, [r4], {
      b1: { A2: true, A3: true },
      b2: { P0A: true },
      r2: { R2F: true },
      rewrite: async () => 'وجه الدلالة: أن النوم مظنة الحدث.',
    });
    assert.equal(g6HeldProof.text.includes('وجه الدلالة'), false);
    assert.equal(g6HeldProof.summary.released, 1);

    // 4. Proof passes, reasoning held (unsupported attribution) -> proof held with it
    const heldReasoningDraft = [
      'الدليل الأول: حديث صفوان بن عسال المرادي رضي الله عنه قال:\n\n«' + safwanMatn + '» [[4]]',
      'ووجه الدلالة كما ذكر النووي في المجموع: أنه يجب الوضوء منه.',
    ].join('\n\n');
    const g6HeldReasoning = await runReleaser(heldReasoningDraft, [r4], { b2: { P0A: true } });
    assert.equal(g6HeldReasoning.text.includes('حديث صفوان بن عسال'), false);
    assert.equal(g6HeldReasoning.text.includes('ووجه الدلالة'), false);
    assert.equal(g6HeldReasoning.summary.released, 0);
  });

  console.log('PASS citation-section (' + passed + ' checks)');
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
