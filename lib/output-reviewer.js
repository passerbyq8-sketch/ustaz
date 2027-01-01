// lib/output-reviewer.js — the pure, last-mile answer reviewer.
//
// This module deliberately knows nothing about HTTP, stores, models, routing, or request state.
// Its whole world is the proposed text and the evidence from THIS call. That boundary is what
// makes an attribution from an older turn, a model memory, or a similarly-named scholar useless
// as a licence for the sentence currently being reviewed.

const TAGS = Object.freeze({
  ATTRIBUTION_REMOVED: '【فهمٌ لا نصٌّ منقول】',
  FIQH_UNSOURCED: '【فهمٌ لا فتوى】',
  GENERAL_STABLE: '【معرفةٌ مستقرة غير منقولة】',
});

const LAST_RESORT = 'لم يصلني نصٌّ ولا فهمٌ يمكن الاعتماد عليه في هذه الدورة.';
const DYNAMIC_UNSOURCED = 'لم يصلني مصدرٌ مؤرّخ يمكن أن يثبت هذه المعلومة المتغيّرة في هذه الدورة.';
const KHILAF_TAIL = ' وتُراجَع المسألة مع أهل العلم لظهور الخلاف فيها.';

// ── THE AUTHORITY REGISTRY — DERIVED FROM THE APPLICATION'S OWN SOURCES ─────
//
// WHAT IT REPLACED, AND WHY THAT MATTERED. The first version of this list was five rows written
// from general knowledge: ابن باز, ابن عثيمين, الإسلام سؤال وجواب, دار الإفتاء المصرية, وزارة
// الأوقاف الكويتية. Measured against the shelf this application actually searches, that list was
// wrong in both directions at once:
//
//   * TOO SMALL. lib/fatwa-contract.js holds NINETEEN scholars summing to 74,769 published
//     fatwas. Thirteen of them — سليمان الماجد at 17,875 records, عبدالرحمن البراك at 10,740, مشهور
//     آل سلمان, صالح الفوزان, المنجد, ابن جبرين and the rest — had no rule here at all. Every
//     answer that correctly cited one of them had the attribution STRIPPED as unsourced. The
//     reviewer's safe-failure mode was firing on the majority of this application's own corpus.
//   * PARTLY INVENTED. `dar-alifta.org` appears NOWHERE else in this repository: not in
//     lib/fatwa-contract.js, not in lib/source-registry.js, not in any fixture. It was knowledge
//     about the world rather than a fact about this application, and a registry that licenses a
//     host the app never fetches is licensing something it cannot check. Removed.
//     `awqaf.gov.kw` was the same shape of error a level down: the app's measured domain is the
//     narrower `eftaa.awqaf.gov.kw`, and the wider one would have licensed any Kuwaiti ministry
//     host. Narrowed to what is measured.
//
// HOW THESE ROWS ARE PRODUCED. Mechanically, from two files in this tree, by one rule each:
//
//   lib/fatwa-contract.js  FATWA_SCHOLARS — every row. `canonical` is its `name`; `aliases` are
//     its `name`, its `formalName` and its declared `aliases`; `hosts` are its `sourceDomain`,
//     plus any lib/source-registry.js SCHOLAR_SITES domain whose aliases name the same person,
//     plus the multi-host allowance lib/fatwa-service.js `expectedHost` states for مطلق الجاسر;
//     `ids` are its `id:` and `canonicalId:` prefixes.
//   lib/source-registry.js SOURCES — every ACTIVE row whose `kind` is 'fatwa-portal' or
//     'official-fatwa'. Institutions publish fatwas under their own name, not a person's.
//
// IT IS INLINED RATHER THAN IMPORTED, ON PURPOSE. This module is pure by contract — no I/O, no
// ambient state, no imports — and its guards prove that by copying the file alone into a temp
// directory and executing it there. An import would break that harness and would trade a checked
// property for a convenience. The cost of inlining is drift, and drift is what
// guards/attribution-on-output-guard.cjs re-derives and compares on every run: change a scholar's
// domain in lib/fatwa-contract.js without regenerating this table and that gate goes red.
//
// TWO CANONICALS CARRY A CORRECTED NAME AND KEEP THE OLD ONE IN `aliases`. lib/fatwa-contract.js
// states why; what matters here is that dropping the superseded name would strip the attribution
// off every real fatwa the service still publishes under it — «سعد الماجد» and «النجدي الأثري»
// are what its `shortName` returns today, so both must keep licensing their own host.
//
// CORPUS-ONLY ROWS (merge 4K, 2026-10-19). A row with no host is marked `corpusOnly: true`: its contract
// sourceDomain is '' and no SCHOLAR_SITES entry names the person, so its fatwas come from the corpus on disk
// and only its `ids` prefixes can license it -- never a URL. guards/attribution-on-output-guard.cjs holds
// every hostless row to exactly that and proves officialSourceFor licenses none of them by host.
//
// A NAME WITHOUT A RULE STILL LOSES ITS ATTRIBUTION. That has not changed and must not: matching
// the person while not matching the source is the incident this reviewer exists to prevent.
const AUTHORITY_SOURCES = Object.freeze([
  Object.freeze({
    canonical: 'ابن باز',
    aliases: Object.freeze(['ابن باز', 'بن باز', 'عبدالعزيز بن باز', 'عبد العزيز بن باز']),
    hosts: Object.freeze(['binbaz.org.sa']),
    ids: Object.freeze(['binbaz:', 'ibn-baz:']),
  }),
  Object.freeze({
    canonical: 'عبدالرحمن البراك',
    aliases: Object.freeze(['عبدالرحمن البراك', 'البراك', 'عبد الرحمن البراك']),
    hosts: Object.freeze(['sh-albarrak.com']),
    ids: Object.freeze(['albarrak:', 'al-barrak:']),
  }),
  Object.freeze({
    canonical: 'مشهور آل سلمان',
    aliases: Object.freeze(['مشهور آل سلمان', 'مشهور ال سلمان', 'مشهور بن حسن', 'مشهور حسن']),
    hosts: Object.freeze(['meshhoor.com']),
    ids: Object.freeze(['meshhoor:', 'meshhoor-al-salman:']),
  }),
  Object.freeze({
    canonical: 'سعد الخثلان',
    aliases: Object.freeze(['سعد الخثلان', 'الخثلان']),
    hosts: Object.freeze(['saadalkhathlan.com']),
    ids: Object.freeze(['alkhathlan:', 'saad-al-khathlan:']),
  }),
  Object.freeze({
    canonical: 'مصطفى العدوي',
    aliases: Object.freeze(['مصطفى العدوي', 'مصطفي العدوي', 'العدوي']),
    hosts: Object.freeze(['mostafaaladwy.com']),
    ids: Object.freeze(['aladawy:', 'mostafa-aladwy:']),
  }),
  Object.freeze({
    canonical: 'خالد المصلح',
    aliases: Object.freeze(['خالد المصلح', 'المصلح']),
    hosts: Object.freeze(['almosleh.com']),
    ids: Object.freeze(['almosleh:', 'al-mosleh:']),
  }),
  Object.freeze({
    canonical: 'المفتي عبدالعزيز آل الشيخ',
    aliases: Object.freeze(['المفتي عبدالعزيز آل الشيخ', 'عبدالعزيز ال الشيخ', 'عبد العزيز ال الشيخ', 'المفتي ال الشيخ']),
    hosts: Object.freeze(['af.org.sa']),
    ids: Object.freeze(['almufti:', 'abdulaziz-al-sheikh:']),
  }),
  Object.freeze({
    canonical: 'عثمان الخميس',
    aliases: Object.freeze(['عثمان الخميس', 'الخميس']),
    hosts: Object.freeze(['othmanalkhamees.com']),
    ids: Object.freeze(['othmanalkhamees:', 'othman-alkhamees:']),
  }),
  Object.freeze({
    canonical: 'محمد الحمود النجدي',
    aliases: Object.freeze(['محمد الحمود النجدي', 'محمد النجدي', 'الحمود النجدي', 'عبدالله النجدي الاثري', 'عبد الله النجدي الاثري', 'النجدي الاثري']),
    hosts: Object.freeze(['al-athary.net']),
    ids: Object.freeze(['alathary:', 'al-najdi-al-athary:']),
  }),
  Object.freeze({
    canonical: 'عبدالعزيز الراجحي',
    aliases: Object.freeze(['عبدالعزيز الراجحي', 'عبد العزيز الراجحي', 'الراجحي']),
    hosts: Object.freeze(['shrajhi.com.sa']),
    ids: Object.freeze(['shrajhi:', 'abdulaziz-al-rajhi:']),
  }),
  Object.freeze({
    canonical: 'الإفتاء الكويتية',
    aliases: Object.freeze(['الإفتاء الكويتية', 'اداره الافتاء الكويتيه', 'الافتاء الكويتيه']),
    hosts: Object.freeze(['eftaa.awqaf.gov.kw']),
    ids: Object.freeze(['kuwait_eftaa:', 'eftaa-committee-kw:']),
  }),
  Object.freeze({
    canonical: 'عبدالكريم الخضير',
    aliases: Object.freeze(['عبدالكريم الخضير', 'عبد الكريم الخضير', 'الخضير']),
    hosts: Object.freeze(['af.org.sa']),
    ids: Object.freeze(['alkhudair:', 'al-khudayr:']),
  }),
  Object.freeze({
    canonical: 'صالح الفوزان',
    aliases: Object.freeze(['صالح الفوزان', 'الفوزان']),
    hosts: Object.freeze(['af.org.sa']),
    ids: Object.freeze(['alfawzan:', 'al-fawzan:']),
  }),
  Object.freeze({
    canonical: 'ابن جبرين',
    aliases: Object.freeze(['ابن جبرين', 'بن جبرين', 'عبدالله بن جبرين', 'عبد الله بن جبرين']),
    hosts: Object.freeze(['fatwn.ibn-jebreen.com', 'ibn-jebreen.com']),
    ids: Object.freeze(['ibnjebreen:', 'ibn-jebreen:']),
  }),
  Object.freeze({
    canonical: 'محمد علي فركوس',
    aliases: Object.freeze(['محمد علي فركوس', 'فركوس', 'الشيخ فركوس', 'ابو عبد المعز', 'ابي عبد المعز']),
    hosts: Object.freeze(['ferkous.app']),
    ids: Object.freeze(['ferkous:']),
  }),
  Object.freeze({
    canonical: 'سليمان الماجد',
    aliases: Object.freeze(['سليمان الماجد', 'سليمان بن عبدالله الماجد', 'سليمان بن عبد الله الماجد', 'سعد الماجد', 'الماجد']),
    hosts: Object.freeze(['salmajed.com']),
    ids: Object.freeze(['salmajed:', 'saad-al-majed:']),
  }),
  Object.freeze({
    canonical: 'ابن عثيمين',
    aliases: Object.freeze(['ابن عثيمين', 'محمد بن صالح العثيمين', 'بن عثيمين', 'العثيمين']),
    hosts: Object.freeze(['binothaimeen.net']),
    ids: Object.freeze(['binothaimeen:', 'ibn-uthaymeen:']),
  }),
  Object.freeze({
    canonical: 'محمد صالح المنجد',
    aliases: Object.freeze(['محمد صالح المنجد', 'محمد المنجد', 'المنجد']),
    hosts: Object.freeze(['islamqa.info', 'almunajjid.com']),
    ids: Object.freeze(['almunajjid:']),
  }),
  Object.freeze({
    canonical: 'مطلق الجاسر',
    aliases: Object.freeze(['مطلق الجاسر', 'مطلق جاسر', 'الجاسر']),
    hosts: Object.freeze(['youtube.com', 'youtu.be', 'dr-mutlaq.com']),
    ids: Object.freeze(['aljasser:', 'mutlaq-aljasir:']),
  }),
  Object.freeze({
    canonical: 'الألباني',
    aliases: Object.freeze(['الألباني', 'الالباني', 'ناصر الدين الالباني', 'محمد ناصر الدين الالباني']),
    hosts: Object.freeze([]),
    corpusOnly: true,
    ids: Object.freeze(['mohammad-alalbani:', 'al-albani:']),
  }),
  Object.freeze({
    canonical: 'صالح آل الشيخ',
    aliases: Object.freeze(['صالح آل الشيخ', 'صالح ال الشيخ']),
    hosts: Object.freeze(['saleh.af.org.sa']),
    ids: Object.freeze(['salih-alalsheikh:', 'saleh-al-sheikh:']),
  }),
  Object.freeze({
    canonical: 'وليد السعيدان',
    aliases: Object.freeze(['وليد السعيدان', 'وليد بن راشد السعيدان']),
    hosts: Object.freeze([]),
    corpusOnly: true,
    ids: Object.freeze(['walid-alsaeedan:', 'walid-al-saeedan:']),
  }),
  Object.freeze({
    canonical: 'محمد المختار الشنقيطي',
    aliases: Object.freeze(['محمد المختار الشنقيطي', 'محمد بن محمد المختار الشنقيطي']),
    hosts: Object.freeze([]),
    corpusOnly: true,
    ids: Object.freeze(['mohammad-alshinqiti:', 'mohammad-al-mukhtar-al-shinqiti:']),
  }),
  Object.freeze({
    canonical: 'عبدالسلام الشويعر',
    aliases: Object.freeze(['عبدالسلام الشويعر', 'عبد السلام الشويعر', 'عبدالسلام بن محمد الشويعر']),
    hosts: Object.freeze([]),
    corpusOnly: true,
    ids: Object.freeze(['abdulsalam-al-shuwayer:']),
  }),
  Object.freeze({
    canonical: 'سعد الشثري',
    aliases: Object.freeze(['سعد الشثري', 'سعد بن ناصر الشثري']),
    hosts: Object.freeze([]),
    corpusOnly: true,
    ids: Object.freeze(['saad-alshathri:', 'saad-al-shathri:']),
  }),
  Object.freeze({
    canonical: 'عبدالعزيز الطريفي',
    aliases: Object.freeze(['عبدالعزيز الطريفي', 'عبد العزيز الطريفي', 'عبدالعزيز بن مرزوق الطريفي']),
    hosts: Object.freeze([]),
    corpusOnly: true,
    ids: Object.freeze(['abdulaziz-altarifi:', 'abdulaziz-al-tarifi:']),
  }),
  Object.freeze({
    canonical: 'عبدالله الفوزان',
    aliases: Object.freeze(['عبدالله الفوزان', 'عبد الله الفوزان']),
    hosts: Object.freeze([]),
    corpusOnly: true,
    ids: Object.freeze(['abdullah-alfuzan:', 'abdullah-al-fawzan:']),
  }),
  Object.freeze({
    canonical: 'خالد السبت',
    aliases: Object.freeze(['خالد السبت']),
    hosts: Object.freeze(['khaledalsabt.com']),
    ids: Object.freeze(['khaled-alsabt:']),
  }),
  Object.freeze({
    canonical: 'سليمان الرحيلي',
    aliases: Object.freeze(['سليمان الرحيلي', 'سليمان بن سليم الله الرحيلي']),
    hosts: Object.freeze([]),
    corpusOnly: true,
    ids: Object.freeze(['sulaiman-alruhaily:', 'sulaiman-al-ruhaily:']),
  }),
  Object.freeze({
    canonical: 'فتاوى اللجنة الدائمة',
    aliases: Object.freeze(['فتاوى اللجنة الدائمة', 'فتاوي اللجنه الدايمه', 'اللجنه الدايمه']),
    hosts: Object.freeze([]),
    corpusOnly: true,
    ids: Object.freeze(['lajna:', 'lajnah-daimah:']),
  }),
  Object.freeze({
    canonical: 'إسلام ويب',
    aliases: Object.freeze(['إسلام ويب']),
    hosts: Object.freeze(['islamweb.net']),
    ids: Object.freeze(['islamweb:']),
  }),
  Object.freeze({
    canonical: 'الإسلام سؤال وجواب',
    aliases: Object.freeze(['الإسلام سؤال وجواب']),
    hosts: Object.freeze(['islamqa.info']),
    ids: Object.freeze(['islamqa:']),
  }),
  Object.freeze({
    canonical: 'إدارة الإفتاء - وزارة الأوقاف الكويتية',
    aliases: Object.freeze(['إدارة الإفتاء - وزارة الأوقاف الكويتية']),
    hosts: Object.freeze(['eftaa.awqaf.gov.kw']),
    ids: Object.freeze(['eftaa-kw:']),
  }),
]);

/** Exposed so a guard can re-derive the table from its two sources and compare, row for row. */
export const REVIEW_AUTHORITY_SOURCES = AUTHORITY_SOURCES;

const ARABIC_DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/gu;
const HONORIFICS = /(?<![\p{Script=Arabic}\p{M}])(?:[وف])?(?:فضيلة|سماحة|الشيخ|الإمام|العلامة|الدكتور)(?![\p{Script=Arabic}\p{M}])/gu;
const TOKEN_STOP = new Set([
  'في', 'من', 'إلى', 'على', 'عن', 'أن', 'إن', 'هو', 'هي', 'هذا', 'هذه', 'ذلك', 'تلك',
  'قال', 'ذكر', 'يرى', 'أفتى', 'بحسب', 'عند', 'وقد', 'كما', 'ثم', 'مع', 'ولا', 'لا',
]);

const FIQH_MARKERS = /(?:حكم|يجوز|لا\s+يجوز|جائز|حلال|حرام|واجب|فرض|سنّة|سنة|مكروه|الصلاة|الصيام|الوضوء|الزكاة|فتوى|شرع|أهل\s+العلم|الراجح|الجمهور|النبي|رسول|الله)/u;
// Source excerpts need an explicit disagreement construction. Standalone preference/majority
// words are deliberately absent: the deposited excerpts use them for ordinary ruling prose too.
// This expression runs only on normalizeArabic(...) output, hence the normalized alef/ta forms.
// ITEM 35 brain35-4 Y2 (2026-11-07; FIX3 FOUND 3): the last alternative is the verb اختلف / اختلفوا / اختلفت + «في» + a matter word
// («اخْتَلَفُوا فِي وُجُوبِ الْحَجِّ …», the live Q12 Mawsu'a row): a declared khilaf. MEASURED (FIX3 H6c.AFTER): with two released views the
// trigger stayed null because the set read only «اختلف(وا) (فيها) أهل العلم / العلماء / الفقهاء». The trigger still needs its two views.
export const KHILAF_SOURCE_MARKERS = /(?:(?:\u0641\u064a(?:\s+\u0647\u0630\u0647)?\s+\u0627\u0644\u0645\u0633\u0627\u0644\u0647|\u0641\u064a\u0647\u0627?|\u062d\u0648\u0644\u0647\u0627?)\s+\u062e\u0644\u0627\u0641|\u062e\u0644\u0627\u0641\s+(?:\u0628\u064a\u0646|\u0644\u062f\u064a)\s+(?:\u0627\u0647\u0644\s+\u0627\u0644\u0639\u0644\u0645|\u0627\u0644\u0639\u0644\u0645\u0627\u0621|\u0627\u0644\u0641\u0642\u0647\u0627\u0621)|(?:\u0645\u0633\u0627\u0644\u0647|\u0627\u0635\u0644)\s+\u062e\u0644\u0627\u0641\u064a\u0647|\u0645\u0648\u0636\u0639\s+\u062e\u0644\u0627\u0641|\u0627\u062e\u062a\u0644\u0641(?:\u0648\u0627)?(?:\s+\u0641\u064a\u0647\u0627?)?\s+(?:\u0627\u0647\u0644\s+\u0627\u0644\u0639\u0644\u0645|\u0627\u0644\u0639\u0644\u0645\u0627\u0621|\u0627\u0644\u0641\u0642\u0647\u0627\u0621)|(?:\u0627\u0644)?\u0642\u0648\u0644(?:\u0627\u0646|\u064a\u0646)|(?:\u0641\u064a\s+(?:\u0647\u0630\u0647\s+)?\u0627\u0644\u0645\u0633\u0627\u0644\u0647|(?:\u0644\u0627\u0647\u0644\s+\u0627\u0644\u0639\u0644\u0645|\u0644\u0644\u0639\u0644\u0645\u0627\u0621|\u0644\u0644\u0641\u0642\u0647\u0627\u0621))\s+\u0627\u0642\u0648\u0627\u0644|\u0627\u0642\u0648\u0627\u0644\s+(?:\u0627\u062e\u0631\u064a|\u0645\u062a\u0639\u062f\u062f\u0647|\u0645\u0634\u0647\u0648\u0631\u0647)|\u0627\u062e\u062a\u0644\u0641(?:\u0648\u0627|\u062a)?\s+\u0641\u064a\s+\p{L}{2,})/u;
// Model prose keeps the vocabulary shipped at d0907cb, while source excerpts keep the
// independently calibrated constructions above. The two definite nouns also admit their
// construct-state spelling without «ال»: «راجح القولين» and «جمهور الفقهاء». The bounded export
// below remains responsible for accepting an attached conjunction and rejecting every other
// attached Arabic letter.
// ITEM A-1 (brain35, 2026-11-06; DIAG 35.8 / PKG-2): the words الجمهور, الراجح and بعض أهل العلم ALONE no longer light the
// tail (Q01 «على القول الراجح», Q02 «عند جمهور أهل العلم», Q13 «الجمهور الأكبر» drew it with one view shown). A khilaf word
// proper, or a two-opinion construction, is what the prose branch reads now.
const RAW_KHILAF_PROSE_MARKERS = /(?:خلاف|اختلف|قولان|أقوال|على\s+قولين|وذهب\s+آخرون|والقول\s+الثاني)/u; // KHILAF_IDAFA_OPTIONAL_ARTICLE
export const KHILAF_PROSE_MARKERS = new RegExp(
  `(?<![\\p{Script=Arabic}\\p{M}])(?:[وف])?(?:${RAW_KHILAF_PROSE_MARKERS.source})(?![\\p{Script=Arabic}\\p{M}])`,
  RAW_KHILAF_PROSE_MARKERS.flags,
);
// ── A VARIABLE CLAIM IS A CLAIM ABOUT NOW, AND IT IS TWO THINGS AT ONCE (§١) ─
//
// WHAT THIS USED TO BE, AND WHAT IT COST. One flat alternation of seventeen markers, ANY ONE of
// which was enough to declare a sentence a claim about the changing world and REPLACE it — the
// whole sentence, deleted, and DYNAMIC_UNSOURCED put in its place. On the owner's twenty-question
// battery that fired eight times, twice inside one worked equation and four times inside another,
// so a reader watching «٢س + ٥٠ = ٥٥» being solved read «لم يصلني مصدرٌ مؤرّخ…» between the lines
// of the solution.
//
// MEASURED, over all eighty answers of that battery (tools/reviewer-dynamic-measure.mjs): the old
// alternation fires on FOURTEEN sentences, and not one of the fourteen is a variable claim. Every
// hit, named by the marker that produced it:
//
//   أحدث   ×٣  «إن كان قد أحدثَ ثمّ توضّأ ومسحَ وهو مقيمٌ» — the VERB «broke his ablution»,
//              written with the same letters as the elative «latest». All three are inside one
//              ruling on wiping over the khuff.
//   الآن   ×٤  «مَنْ كَانَ فِي المَرْكَزِ الأَخِيرِ صَارَ الآنَ خَلْفَكَ» in a race riddle, and
//              «وهو حيٌّ الآن» about ʿĪsā — a discourse adverb, and a creedal constant.
//   سعر    ×٣  «فسعر الدلاغ إذن دينار ونصف الدينار» — the unknown of a two-equation word problem.
//   اليوم  ×٢  «عليه قضاء ذلك اليوم كاملًا» — «that day» of a broken fast, not «today».
//   أخبار  ×١  «وهذه الصفة ثبتت في الأخبار الصحيحة عن النبيّ» — transmitted reports, not news.
//   أسعار  ×١  «مسألة حسابية لا علاقة لها بأسعار حقيقية» — a sentence that says, in so many
//              words, that it is NOT about real prices.
//
// Fourteen fires and fourteen false. That is not a rule with a bug in it; it is a rule measuring
// the wrong thing.
//
// WHAT IT MEASURES NOW. The remedy this rule reaches for is a DATED source, so the only claim it
// may reach is one a date could settle — and a claim a date can settle is a claim pinned to a
// time. The trigger is therefore the conjunction of the two halves the old list already contained
// and never told apart:
//
//   DYNAMIC_WHEN   the claim is asserted about the present — «اليوم», «الآن», «حاليًا», «أحدث»,
//                  «آخر خبر», «هذا الأسبوع».
//   DYNAMIC_WHAT   the thing claimed is one that changes — a price, a rate, a temperature, a
//                  result, a count, the news.
//
// NOT ONE MARKER WAS ADDED, AND THAT IS CHECKABLE. The union of the two patterns below is exactly
// the alternation it replaces, so every sentence the new rule fires on is one the old rule fired
// on too: this is a narrowing and can be proved to be one. guards/domain-contract-guard.cjs holds
// the old alternation verbatim and asserts the containment over the measured corpus.
//
// All fourteen die because each carried one half and never the other. The witness that must NOT
// die carries both — «درجة الحرارة اليوم في الكويت ٣٨ مئوية» — and still fires.
const DYNAMIC_WHEN = /(?:اليوم|الآن|حالي[ًاا]?|أحدث|آخر\s+(?:خبر|الأخبار|سعر|نتيجة)|هذا\s+(?:الأسبوع|الشهر|العام))/u;
const DYNAMIC_WHAT = /(?:طقس|درجة\s+الحرارة|سعر|أسعار|نتيجة|أخبار|خبر\s+عاجل|بورصة|سهم|سعر\s+الصرف|عدد\s+الإصابات)/u;

// ── AND IT NEVER REACHES A CALCULATION (§١) ─────────────────────────────────
// «ضيِّقْ كاشفَ الادّعاءِ المتغيّرِ حتى لا يبلغَ حسابًا ولا استدلالًا ولا حقيقةً ثابتة». The
// conjunction above already keeps this rule off a deduction and off a stable fact: neither is
// pinned to now, which is why «تجاوزُ الأخيرِ محال» and «وهو حيٌّ الآن» are both out of its reach.
// A worked sum is the one shape that can carry both halves at once — «سعر الجوتي اليوم = س + ٥٠»
// is a price, today, and an equation — and it is exactly the shape the owner read a refusal
// driven through. So it is excluded, and excluded STRUCTURALLY: by what the sentence contains, a
// digit standing next to an arithmetic operator or the Arabic algebraic unknown standing before
// one. Never by a list of words, because a list of words is how this rule broke in the first place.
//
// AND THE HYPHEN IS NOT AN OPERATOR UNTIL IT IS SPACED. `[0-9]\s*-` looks like subtraction and is
// «2026-08-16» far more often. A date is the one thing this rule most needs to keep reaching, so
// a bare hyphen touching a digit exempts nothing; only a hyphen with air on both sides of it,
// between two numbers, is a subtraction. `=` needs no such care: it does not occur in Arabic
// prose at all, and where it does occur the sentence is a calculation by that fact alone.
const CALCULATION_RE = /=|[0-9٠-٩]\s*[×÷]|[×÷]\s*[0-9٠-٩]|[0-9٠-٩]\s*\+\s*[0-9٠-٩]|[0-9٠-٩]\s+[-−–*/]\s+[0-9٠-٩]|(?<![\p{Script=Arabic}\p{M}])(?:[وف])?[سص]\s*[+\-−–×÷*/]/u;

// ── THE TWO LISTS ARE READ AS WORDS (order CC25 W, 2026-12-19) ──────────────
// MEASURED (LIVE10 B5): a worldly answer of 1,248 characters about a way of fasting lost its first sentence to this rule and, through the
// reject door, the reader got the apology. The sentence named no price and no present moment: it held the word for calories, INSIDE WHICH
// the letters of the price marker stand, and the word for the day. Both lists were tested as runs of letters on the raw sentence, so the
// letters of a marker inside another word were a match: «السعرات» for «سعر», «هذا العامل» for «هذا العام», «تحاليل» for «حالي», «يسهم» for «سهم».
//
// NOW a marker matches only where it stands as a WORD. A word with its attached particles, its plural or its possessive form is the same
// word; the letters of a marker inside another word are not a match. What may stand attached, and nothing else:
//   before  a conjunction (و ف), a preposition (ب ك ل), the article (ال, and لل for ل + ال) -- and, before a three-letter noun, the hamza of
//           its plural (سهم -> أسهم, سعر -> أسعر);
//   after   a possessive pronoun or the alef of the accusative, on a word that carries no article and does not end in ة; and on a marker
//           that is a nisba adjective (it ends in ي: «حالي») the feminine and the plural endings, since an adjective follows its noun.
// Vowel marks and the tatweel are not letters: they are passed over on both sides.
//
// NOT ONE MARKER IS ADDED AND NONE IS REMOVED: the two patterns above are the patterns they were, byte for byte, and this test only REFUSES
// some of their matches. So every sentence the rule fires on now it fired on before -- a narrowing, proved as the last one was
// (guards/domain-contract-guard.cjs holds the rule of before whole and asserts the containment).
const WORD_LETTER = /[\u0621-\u063A\u0641-\u064A\u0671-\u06D3]/u;
const WORD_MARK = /[\u064B-\u065F\u0670\u0640]/u;
const MARKER_PROCLITICS = /^[وف]?(?:لل|[بكل]?(?:ال)?)$/u;
const MARKER_PROCLITICS_BEFORE_ARTICLE = /^[وف]?[بك]?$/u;
const MARKER_POSSESSIVE = /^(?:ه|ها|هم|هما|هن|ك|كم|كما|كن|ي|نا)$/u;
const MARKER_NISBA_ENDING = /^(?:ة|ون|ين|ات)$/u;
// THE READING OF A WORD IS BOUNDED. Nothing that may stand attached is longer than a few letters -- five before (a conjunction, a
// preposition, the article, the hamza of a plural), three after (a pronoun) -- so a run of letters that goes on past the bound is another
// word and the match is refused there. Without the bound, one long run of letters with no space would be walked whole once for every match
// in it: the square of its length, on a text a model wrote.
const MARKER_LETTERS_BEFORE = 6;
const MARKER_LETTERS_AFTER = 4;
const MARKER_WALK = 48; // (the letters and the marks between them, on one side)
/** Does the match of a marker at [from, to) stand as a word of the sentence -- alone, or with what may be attached to it? */
function markerStandsAsWord(sentence, from, to) {
  let before = '';
  for (let i = from - 1; i >= 0 && (WORD_LETTER.test(sentence[i]) || WORD_MARK.test(sentence[i])); i -= 1) {
    if (WORD_LETTER.test(sentence[i])) before = sentence[i] + before;
    if (before.length > MARKER_LETTERS_BEFORE || from - i > MARKER_WALK) return false;
  }
  let after = '';
  for (let i = to; i < sentence.length && (WORD_LETTER.test(sentence[i]) || WORD_MARK.test(sentence[i])); i += 1) {
    if (WORD_LETTER.test(sentence[i])) after += sentence[i];
    if (after.length > MARKER_LETTERS_AFTER || i - to >= MARKER_WALK) return false;
  }
  const words = sentence.slice(from, to).split(/\s+/u).map((word) => [...word].filter((ch) => WORD_LETTER.test(ch)).join(''));
  const first = words[0];
  const last = words[words.length - 1];
  // (the plural of a three-letter noun on the pattern أفعُل: its hamza stands between the particles and the noun)
  const lead = words.length === 1 && first.length === 3 && before.endsWith('أ') ? before.slice(0, -1) : before;
  if (!(first.startsWith('ال') ? MARKER_PROCLITICS_BEFORE_ARTICLE.test(before) : MARKER_PROCLITICS.test(lead))) return false;
  if (!after) return true;
  if (last.endsWith('ي') && MARKER_NISBA_ENDING.test(after)) return true;
  const definite = last.startsWith('ال') || (words.length === 1 && /(?:ال|لل)$/u.test(lead));
  if (definite || last.endsWith('ة')) return false;
  return after === 'ا' || MARKER_POSSESSIVE.test(after);
}
/** Is there a match of the pattern that stands as a word? Every match is tried, at every place. */
function hasMarkerWord(pattern, sentence) {
  const every = new RegExp(pattern.source, 'gu');
  for (let match = every.exec(sentence); match; match = every.exec(sentence)) {
    if (markerStandsAsWord(sentence, match.index, match.index + match[0].length)) return true;
    every.lastIndex = match.index + 1;
  }
  return false;
}

// ── A SUPPOSED CASE IS NOT A CLAIM ABOUT THE PRESENT (order CC27 D, 2026-12-20) ──
// MEASURED (LIVE12 message 3): the reader asked for the difference between two things with a clear example, and the example was taken
// from him. Its sentence opened «لو أنّ ...»: it SUPPOSED that a thing grew dearer this week and said what such a rise would be. It named
// the week inside what it supposed and a price in what it concluded, so both lists matched, and the reader got the line about a dated
// source in the place of his example. A dated source settles what IS; nothing settles a case its own writer only supposes.
//
// So a sentence is no claim when all of this holds, and in every other case the rule fires as it did:
//   1. the particle of supposition «لو» stands in it as a word (alone, or with the و or ف that may be attached before it). Its grammar is
//      the test: what «لو» opens is presented as not the case. No other word is read as supposing.
//   2. every present-time marker of the sentence stands inside the clause that particle opens -- from the particle to the first comma;
//   3. every changing-thing marker stands inside that clause or its answer -- from the particle to the second comma;
//   4. the supposition is not left before either: a full stop, a colon, a semicolon, a question or exclamation mark, a new line, or one of
//      the particles that open a statement (إنّ، أنّ، كأنّ، لكنّ, with what may be attached to them) ends it -- except «أنّ» standing
//      right after the particle, which is the particle's own form («لو أنّ»);
//   5. the sentence states NO FIGURE: no digit, no sign of a percentage or a currency, no number word (the numerals, the fractions, the
//      multiples). A supposed price with its figure is still a figure a reader may carry away, and it fires as before.
// The test reads the grammar of the sentence, never its subject: it holds no word for a price, a weather or a result beyond the two lists,
// and NOT ONE MARKER IS ADDED OR REMOVED in them. It only REFUSES some of the rule's matches, so every sentence the rule fires on now it
// fired on before (guards/domain-contract-guard.cjs runs the rule of before beside this one and asserts the containment).
//
// WHAT IT DOES NOT TELL APART, said plainly: a present state claimed THROUGH a supposition of the reader's own act, with no figure -- «لو
// خرجتَ الآن لوجدتَ ...» -- has the same grammar as a supposed example, and is no longer caught. Over every saved answer held, no
// sentence that stopped firing was one (the order's report, part D).
const SUPPOSING_PARTICLE = /(?<![\u0621-\u063A\u0641-\u064A\u0671-\u06D3\u064B-\u065F\u0670\u0640])(?:[وف][\u064B-\u065F]*)?ل[\u064B-\u065F]*و[\u064B-\u065F]*(?![\u0621-\u063A\u0641-\u064A\u0671-\u06D3\u0640])/u;
const SUPPOSITION_LEFT = /[.!?؟؛;:\n]/u;
const STATEMENT_PARTICLE = /(?<![\u0621-\u063A\u0641-\u064A\u0671-\u06D3\u064B-\u065F\u0670\u0640])(?:[وفبلك][\u064B-\u065F]*){0,2}(?:[إأاٱ][\u064B-\u065F]*ن|لكن)[\u064B-\u065F]*(?:(?:ما|ه|ها|هم|هما|هن|ك|كم|كما|كن|ي|ني|نا)[\u064B-\u065F]*)?(?![\u0621-\u063A\u0641-\u064A\u0671-\u06D3\u0640])/u;
const FIGURE_SIGN = /[0-9\u0660-\u0669\u06F0-\u06F9%\u066A\u2030$\u20AC\u00A3\u00A5\uFDFC]/u;
// (read on the sentence's bare letters: no vowel mark, no tatweel, every hamza seat of the alef written as a plain alef)
const NUMBER_WORD = new RegExp('(?<![\\u0621-\\u063A\\u0641-\\u064A\\u0671-\\u06D3])[وف]?(?:لل|[بكل]?(?:ال)?)(?:' + [
  'واحد[ةه]?', 'اثن(?:ان|ين|تان|تين|ا|ي|تا|تي)', 'ثلاث[ةه]?', 'اربع[ةه]?', 'خمس[ةه]?', 'ست[ةه]?', 'سبع[ةه]?', 'ثمان(?:ي[ةه]?)?', 'تسع[ةه]?', 'عشر[ةه]?',
  '(?:عشر|ثلاث|اربع|خمس|ست|سبع|ثمان|تسع)(?:ون|ين)', '(?:ثلاث|اربع|خمس|ست|سبع|ثمان|تسع)?ما?ئ(?:[ةه]|تان|تين|تا|تي|ات)', 'الف(?:ان|ين|ي)?', 'الاف', 'الوف',
  'ملي(?:ون|ار)(?:ان|ين|ي|ات)?', 'ملايين', 'بليون', 'بلايين', 'نصف', 'انصاف', 'ثلث(?:ان|ين|ي)?', 'اثلاث', 'ربع', 'ارباع', 'سدس', 'ضعف(?:ان|ين|ي)?', 'اضعاف', 'بضع[ةه]?',
].join('|') + ')ا?(?:ه|ها|هم|هما|هن|ك|كم|نا)?(?![\\u0621-\\u063A\\u0641-\\u064A\\u0671-\\u06D3])', 'u');
const bareLetters = (sentence) => sentence.replace(/[\u064B-\u065F\u0670\u0640]/gu, '').replace(/[أإآٱ]/gu, 'ا');
/** Every match of the pattern that stands as a word, as [from, to). */
function markerWords(pattern, sentence) {
  const every = new RegExp(pattern.source, 'gu');
  const spans = [];
  for (let match = every.exec(sentence); match; match = every.exec(sentence)) {
    if (markerStandsAsWord(sentence, match.index, match.index + match[0].length)) spans.push([match.index, match.index + match[0].length]);
    every.lastIndex = match.index + 1;
  }
  return spans;
}
/** Does the sentence only SUPPOSE its present moment, and state no figure? (the five conditions above) */
function onlySupposes(sentence) {
  const particle = SUPPOSING_PARTICLE.exec(sentence);
  if (!particle) return false;
  if (FIGURE_SIGN.test(sentence) || NUMBER_WORD.test(bareLetters(sentence))) return false;
  const from = particle.index + particle[0].length;
  let end = sentence.length;
  const left = SUPPOSITION_LEFT.exec(sentence.slice(from));
  if (left) end = from + left.index;
  const stating = new RegExp(STATEMENT_PARTICLE.source, 'gu');
  stating.lastIndex = from;
  for (let match = stating.exec(sentence); match && match.index < end; match = stating.exec(sentence)) {
    if (sentence.slice(from, match.index).trim() === '') continue; // («لو أنّ»: the particle's own form)
    end = match.index;
    break;
  }
  const commas = [...sentence.slice(from, end).matchAll(/[،,]/gu)].map((match) => from + match.index);
  const supposedEnd = commas.length ? commas[0] : end;
  const answerEnd = commas.length > 1 ? commas[1] : end;
  const when = markerWords(DYNAMIC_WHEN, sentence);
  const what = markerWords(DYNAMIC_WHAT, sentence);
  return when.length > 0 && when.every(([a, b]) => a >= from && b <= supposedEnd) && what.every(([a, b]) => a >= from && b <= answerEnd);
}

/**
 * §١'s whole test, in one place, so a guard can name the property it checks rather than infer it.
 * @returns {boolean} true only for a claim about a changing world that a dated source could settle.
 */
function isVariableClaim(sentence) {
  if (CALCULATION_RE.test(sentence)) return false;
  if (onlySupposes(sentence)) return false; // (CC27 D)
  return hasMarkerWord(DYNAMIC_WHEN, sentence) && hasMarkerWord(DYNAMIC_WHAT, sentence);
}
// ── ONE WRITER, AND THIS IS HOW IT IS PROVED (§٥/١) ─────────────────────────
// This pattern used to spell all three tags out a second time, by hand, a hundred and ninety
// lines below the frozen constant that defines them. Nothing kept the two copies in step, and the
// drift would have been silent in the worst direction: change a tag in TAGS and not here, and
// `tag()` can no longer recognise its own mark, so every already-tagged sentence is tagged AGAIN
// on the next pass. It is derived from TAGS now, and TAGS is therefore the only place in this
// repository where the text of a review tag is written. The only other occurrences anywhere in
// the tree are guard assertions and fixtures, which READ the tag rather than emit it.
const VISIBLE_TAG = new RegExp(Object.values(TAGS).map(escapeRegex).join('|'), 'u');

// ── A TAG IS THE SAME TAG WHEN IT IS SPELLED WITH DIFFERENT HARAKAT (M1+M2 night 3, task 4) ──
//
// `VISIBLE_TAG` above is an exact-string alternation, so the sentence mark written with one
// haraka more or less than the frozen constant is invisible to it and the answer receives a
// SECOND mark saying the same thing. Measured by the P2 packet: a variant tashkeel form of the
// sentence mark escaped de-duplication entirely.
//
// The comparison is therefore made on the diacritic-stripped text, through ARABIC_DIACRITICS —
// the normalization this module already owns. No second normalizer is introduced: strip, then
// compare, and every reader of a tag below goes through these three functions.
function withoutMarks(value) {
  return String(value ?? '').replace(ARABIC_DIACRITICS, '');
}
// `tagsCarriedBy` and `carriesTag` stood here. Both existed only so the WRITER of a mark
// could refuse to add a second copy of one — the ledger in tagWithLedger and the `already()`
// test in answerNotices were their only two callers. With no writer left (owner, 18 Sep) there
// is no second copy to refuse, and a predicate with no caller is a place for a writer to come
// back. `withoutMarks` stays: ALL_TAG_SPELLINGS below still reads incoming prose through it.

// ── ع-٧٧ · WHAT ARRIVES DUPLICATED LEAVES DUPLICATED, AND THAT IS THE HOLE ───
//
// ع-١٩ killed the repetition this reviewer PRODUCES: `shippedTags` is consulted before a mark is
// written, so four sentences that each lose a credit ship one mark between them. It never looked
// at what came IN. MEASURED, all three shapes, 2 tags in and 2 tags out. The tags are NAMED and
// not spelled here on purpose: tag-honesty pins every NFC-equivalent spelling of a tag in this
// file to the runtime code-point sequence, and a hand-typed one orders shadda and damma the other
// way round. TAGS is the only place they are written.
//
//   ATTRIBUTION_REMOVED twice inside ONE sentence, around «وقد نص عليه غير واحد»
//   ATTRIBUTION_REMOVED once in each of TWO sentences of the same answer
//   FIQH_UNSOURCED — the answer-level tail — twice in one incoming text
//
// tagWithLedger sees a part that already carries the tag, records it in the ledger — and returns
// THE WHOLE PART, both copies with it. The ledger stops a third; it never removed the second.
//
// SO EVERY PROSE PART IS READ ON THE WAY IN. The first copy of a type is kept EXACTLY as written,
// with whatever harakat it arrived in; every later copy of the same type is dropped. Comparison is
// diacritic-insensitive, because the client strips the marks from prose (index.html) and the same
// tag therefore reaches the reader in two spellings — an exact-string rule would let a variant
// tashkeel walk straight past it.
//
// 🔒 IT RUNS BEFORE THE REVIEWER WRITES ANYTHING, AND THAT PLACEMENT IS THE WHOLE SAFETY OF IT.
// It de-duplicates what ARRIVED. What this reviewer then adds is untouched, so a writer that
// stamps «this is understanding, not a fatwa» onto every sentence still produces a visible flood
// — which is exactly what the mutant in guards/tag-honesty-guard.cjs exists to catch, and what
// the note on SENTENCE_LEVEL_TAGS refuses to let a ledger swallow. A de-duplication placed after
// the writing would absorb that flood and disarm the mutant silently.
//
// AND IT NEVER WITHDRAWS A CHARACTER IN THE STREAM. The ledger is per-answer and per-stream, the
// decision is taken on a part before that part is emitted, and a part already sent is never
// revisited — so the prefix the reader holds is stable and only later duplicates are dropped.
const ALL_TAG_SPELLINGS = Object.freeze(Object.values(TAGS)
  .map((visibleTag) => ({ tag: visibleTag, bare: withoutMarks(visibleTag) }))
  .sort((a, b) => b.bare.length - a.bare.length));

function dropRepeatedIncomingTags(value, seen) {
  const text = String(value ?? '');
  if (!text) return text;
  // Positions are found on the ORIGINAL text: any spelling of a tag is matched by scanning the
  // marks-free projection would shift every offset, so each spelling is searched for directly.
  const hits = [];
  for (const { tag: visibleTag, bare } of ALL_TAG_SPELLINGS) {
    for (const spelling of new Set([visibleTag, bare])) {
      let from = 0;
      for (;;) {
        const at = text.indexOf(spelling, from);
        if (at < 0) break;
        hits.push({ at, end: at + spelling.length, key: bare });
        from = at + spelling.length;
      }
    }
  }
  if (!hits.length) return text;
  hits.sort((a, b) => a.at - b.at || b.end - a.end);
  const cuts = [];
  let cursor = -1;
  for (const hit of hits) {
    if (hit.at < cursor) continue; // an inner spelling of a tag already accounted for
    cursor = hit.end;
    if (seen.has(hit.key)) cuts.push(hit);
    else seen.add(hit.key);
  }
  if (!cuts.length) return text;
  let out = text;
  for (let i = cuts.length - 1; i >= 0; i--) out = out.slice(0, cuts[i].at) + out.slice(cuts[i].end);
  return out.replace(/[^\S\n]{2,}/gu, ' ').replace(/[^\S\n]+([.،؛!؟])/gu, '$1').trim();
}

// ── WHAT IS ANSWER PROSE, AND WHAT ONLY LOOKS LIKE IT (§٥/٢) ────────────────
// MEASURED at this function's own doorstep, not guessed from the shape of a line. Four real
// answers to the owner's four questions were captured as they arrived here
// (tools/reviewer-scope-capture.mjs). What arrives is ONE flat string; its structure is carried
// inline, in the card markup the client parses back out — index.html's EZIK_CARD_TAG_RE lists
// exactly the ten names below. Those four answers split into 48 segments, and 27 of them were not
// answer prose at all — 21 sentences of answer carried 47 stamps between them:
//
//   * `<suggestions>` blocks — in 4 answers of 4. Their items are the chips under the reply
//     («ماذا لو خلعت الدلاغ؟»). A chip is the reader's NEXT QUESTION; marking it «understanding,
//     not fatwa» says a question is an unsourced ruling.
//   * `<hadith>` blocks — in 2 of 4, one of them the very narration the owner reported seeing
//     tagged: «لَا يَنْصَرِفْ حَتَّى يَسْمَعَ صَوْتًا أَوْ يَجِدَ رِيحًا». Transmitted text marked
//     as understanding-rather-than-text is the plainest form of the defect.
//   * `<steps title="…">` — the attribute is a heading («ما تفعله عند نسيان التشهد الأول») and
//     the items under it are instructions inside a card body.
//   * The bare markup lines themselves. `<suggestions>` alone on its line was a segment; it is a
//     non-empty string, so it was tagged, and the client then strips the markup — leaving a line
//     that is the tag and nothing else. That is the owner's third witness and it had no other
//     cause.
//
// AND THIS IS WHERE THE TWO SPELLINGS CAME FROM. index.html:9152 states the rule plainly: the
// tashkeel toggle applies `stripTashkeelOutsideQuran` to `seg.type==='text'` and to NOTHING else,
// because card bodies are drawn verbatim. So a tag appended to a `<hadith>` line keeps its tanwīn
// while the same tag on prose loses it. Two spellings in one answer, from one frozen constant.
// The owner's fourth witness is not a second writer — it is this defect seen through the toggle,
// and it dies when the tag stops landing inside card bodies.
const CARD_TAG_NAMES = 'verse|surah|hadith|steps|suggestions|source|board|document|dhikr|worship';
const CARD_TAG_RE = new RegExp('<(/?)(?:' + CARD_TAG_NAMES + ')\\b[^>]*>', 'iu');
const CARD_NAME_RE = /^<\/?\s*([a-z]+)/iu;
// Scripture between the ornate parentheses is the client's own boundary for «leave this
// byte-for-byte» (index.html:3073). The reviewer honours the same one, and honours it for a whole
// segment: a sentence that quotes an ayah inline is still a sentence carrying quoted scripture,
// and stamping it is the first witness again in a different costume.
const QURAN_SPAN_RE = /\uFD3F[\s\S]*?\uFD3E/u;
// A markdown heading announces a section; it asserts nothing. Neither does a segment with no
// letter and no digit in it — a stray `**`, a rule, a lone bullet the split left behind. Both are
// decided by WHAT THE SEGMENT IS, never by how long it is or what it happens to say.
const MD_HEADING_RE = /^#{1,6}\s+\S/u;
const NO_CONTENT_RE = /^[^\p{L}\p{N}]*$/u;

// ── THE ANSWER-LEVEL NOTICES ARE GONE, AND THE CONSTANT WITH THEM (owner, 18 Sep) ──
//
// WHAT WAS HERE. Two frozen sentences, «【فهمٌ لا فتوى】 ما تقدّم فهمٌ مبنيٌّ على ما بين يديّ في
// هذه الدورة، لا فتوى مُسنَدةٌ إلى مفتٍ بعينِه.» and «【معرفةٌ مستقرة غير منقولة】 ما تقدّم معرفةٌ
// عامّةٌ مستقرّة، لا نصٌّ منقولٌ عن مصدرٍ بعينِه.», appended below the answer by answerNotices().
//
// WHY THEY ARE NOT HERE ANY MORE, IN THE OWNER'S OWN MEASURE. One answer is mostly carried from
// an official fatwa and partly the model's own reading; one verdict stamped across the whole of
// it is therefore false of half of it, whichever of the two it says. And the second of them was
// landing on «وعليكم السلام» — a greeting labelled «settled knowledge». Both are removed for
// every mode (موجز · مفصّل · طالب علم), with or without an attribution, so no code path in this
// module writes either sentence. The constant is deleted rather than emptied: an empty string
// left behind is a place for the defect to grow back into.
//
// WHAT STAYS, AND IS NOT THIS. The khilaf tail (KHILAF_TAIL), the identity notices (E75), the
// dynamic-claim replacement (DYNAMIC_UNSOURCED) and the last rung (LAST_RESORT) are statements
// of fact about THIS answer, not a confidence grade over it, and none of them is touched.

// E75 — one reading of the carried identity for both levels. Anything that is not an object
// with a non-empty name is «nobody in particular was asked about», because a half-built identity
// judged against an answer is a swap invented here rather than caught here.
function identityView(value) {
  if (!value || typeof value !== 'object') return null;
  const name = typeof value.name === 'string' ? value.name.trim() : '';
  if (!name) return null;
  const status = value.status === 'resolved' || value.status === 'ambiguous'
    || value.status === 'unresolved' ? value.status : '';
  if (!status) return null;
  return Object.freeze({
    id: typeof value.id === 'string' ? value.id : '',
    name,
    status,
    candidates: Object.freeze((Array.isArray(value.candidates) ? value.candidates : [])
      .map((c) => String(c == null ? '' : c).trim()).filter(Boolean)),
  });
}

function normalizeArabic(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .replace(ARABIC_DIACRITICS, '')
    .replace(/[٠-٩۰-۹]/gu, (digit) => String('٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹'.indexOf(digit) % 10))
    .replace(/[إأآٱ]/gu, 'ا')
    .replace(/ى/gu, 'ي')
    .replace(/ة/gu, 'ه')
    .replace(/ـ/gu, '')
    .replace(HONORIFICS, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/gu, ' ');
}

function tokens(value) {
  return normalizeArabic(value).split(' ').filter((token) => token.length > 1 && !TOKEN_STOP.has(token));
}

function evidenceField(item, names) {
  for (const name of names) {
    if (typeof item?.[name] === 'string' && item[name].trim()) return item[name].trim();
  }
  return '';
}

function evidenceView(item, index) {
  const url = evidenceField(item, ['url', 'link', 'href']);
  const id = evidenceField(item, ['id', 'identifier']);
  return {
    raw: item,
    index,
    id: id || url || `evidence-${index + 1}`,
    title: evidenceField(item, ['title', 'heading']),
    url,
    identifier: id,
    scholar: evidenceField(item, ['scholar', 'authority', 'entity', 'body', 'publisher']),
    snippet: evidenceField(item, ['snippet', 'excerpt', 'passage', 'text']),
    date: evidenceField(item, ['date', 'publishedAt', 'published_at', 'retrievedAt', 'retrieved_at']),
    // ع-٥٥ — THE TWO FIELDS THE BOOK BRANCH BELOW NEEDS, AND NOTHING DERIVED FROM ANYTHING ELSE.
    // Every other line here reads a LIST of names because the same fact reaches this reviewer
    // under several spellings. These two read ONE name each, deliberately: `author` must not
    // fall back to `publisher`. The two hold the same string in today's book row
    // (lib/free-brain/tools.js:447 and :456) and no contract keeps them equal, so a fallback
    // list would quietly let a publisher's name license an attribution to a man.
    kind: evidenceField(item, ['kind']),
    // FOLLOWUP 49 item 9: the atom lies INSIDE a quotation (somebody else's words): no licence of the book's author is given to it.
    innerQuote: Boolean(item && item.innerQuote === true),
    // البند ٤ — and the BOOK’s own title, read on its own name for the same reason `author`
    // is: `title` above is the WELDED string lib/free-brain/tools.js builds, «المغني · ج٩ · ص٧٣٠١»,
    // and unpicking a composed locator back into a book name is exactly what that file refuses
    // to do. The row already sends the clean name; it is read, not re-derived.
    bookTitle: evidenceField(item, ['bookTitle']),
    author: evidenceField(item, ['author']),
    catalogueAuthor: evidenceField(item, ['catalogueAuthor']),
    // ITEM A-3 (brain35, 2026-11-06): 'compiler' when the book's author field names the man who gathered other men's fatwas.
    authorRole: evidenceField(item, ['authorRole']),
  };
}

// ── ع-٤٩/§٣-٤: WAS A BOOK IN THIS TURN'S HANDS? ────────────────────────────
//
// «معرفةٌ مستقرة غير منقولة» says, about the whole answer, that nothing was quoted into it. When a
// library atom is among the evidence the answer rested on, that footer is false in the reader's
// own reply: the material WAS transmitted, from a named book by a named author, and a chip saying
// so is drawn beneath the very sentence the footer denies.
//
// THE TEST IS THE ROW'S OWN IDENTITY AND NOTHING ELSE. `lib/lib-service.js` stamps every library
// record `lib:<atom_id>`, and `lib/free-brain/loop.js` carries that id across as the evidence id —
// so this reads a field the evidence already has rather than inferring a kind from a snippet.
// A book row is the only thing in this application that identifies itself this way.
//
// IT SUPPRESSES ONE FOOTER AND CHANGES NOTHING ELSE. Not one sentence's own verdict moves: the
// per-sentence annotations, the fiqh footer and the khilaf tail are all untouched, so this cannot
// turn an unsourced ruling into a sourced one.
// AND THE FOOTER IT SUPPRESSED NO LONGER EXISTS (owner, 18 Sep). `sawBookEvidence` was read at
// exactly one place — the `noBookEvidence` argument of answerNotices — so with «معرفةٌ مستقرة
// غير منقولة» removed there is nothing left for it to hold back. The note above is kept because
// it records WHY a settled-knowledge footer was false over a quoted book, which is half the
// owner's own reason for removing that footer outright.

// ── WHOLE WORDS, NOT RAW SUBSTRINGS ─────────────────────────────────────────
// MEASURED the moment the registry grew from five rows to twenty-one: «عبدالعزيز الراجحي»
// resolved to «المفتي عبدالعزيز آل الشيخ», so a genuine al-Rajhi fatwa on his own domain lost its
// attribution — the one false strip in an otherwise clean 18/18.
//
// The chain is worth writing down because neither half is obviously wrong on its own.
// `normalizeArabic` strips «الشيخ» as an honorific, which is right for «قال الشيخ ابن باز» and
// wrong for «آل الشيخ», where it is half of a family name: the alias folds to «عبدالعزيز ال».
// Raw `includes` then found that inside «عبدالعزيز الراجحي», because «الراجحي» begins with «ال».
//
// Whole-word containment is the idiom this codebase already uses for exactly this hazard —
// `containsWhole` in lib/fatwa-contract.js and `containsWords` in lib/source-registry.js, both
// written so «العباد» matches «عبدالمحسن العباد» and not «العبادات». Same rule, same reason.
function containsWholeWords(haystack, needle) {
  if (!haystack || !needle) return false;
  return ` ${haystack} `.includes(` ${needle} `);
}

// POSTSHIP ITEM 3 -- 2026-10-24 (row 6): THE LONGER NAME WINS. This used to return the FIRST
// entry whose alias contained the name or was contained in it, and «الفوزان» (Shaykh Saleh's alias,
// entry above) sits inside «عبدالله الفوزان» -- so Abdullah became Saleh before his own entry was
// ever read: 0 of his 42 fatwas licensed a sentence crediting him, and 1530 of Saleh's 1543
// licensed a sentence crediting Abdullah. Now an exact alias wins outright; otherwise the entry
// whose matching alias is LONGEST wins, so a short alias never counts for its owner where the name
// carries a longer alias of somebody else. Ties keep the old first-entry order.
// BRAIN-A C3 (2026-11-11; report BRAIN-XRAY section 6, FOUND): «الخميس» IS THURSDAY. The registry row of عثمان الخميس carries the
// bare word as an alias; MEASURED (BRAIN-A-evidence/C3-probe.before.json): «صيام يوم الخميس، …» was a credit to him (withheld on the
// before-writing path), «فلما كان يوم الخميس قال:» was delivered as «يوم بعض أهل العلم قال:», and two other authors named «… الخميس»
// resolved to him. A closed list of aliases that are also common words -- one entry today -- names its owner only behind a title
// («الشيخ الخميس») or beside another word of his own names («عثمان الخميس», «عثمان بن محمد الخميس»); the word alone, as a whole
// name, still resolves (an evidence row whose scholar field is the bare surname). lib/policy/source-attribution.js states the same
// rule for the retrieval side («A ONE-WORD SURFACE NEEDS AN HONORIFIC»).
const COMMON_WORD_ALIASES = new Set(['الخميس'].map((alias) => normalizeArabic(alias)));
const commonWordAlias = (alias) => COMMON_WORD_ALIASES.has(normalizeArabic(alias));
const ALIAS_TITLE_WORDS = new Set(['الشيخ', 'الإمام', 'العلامة', 'الدكتور', 'الحافظ', 'المفتي', 'فضيلة', 'سماحة'].map((word) => normalizeArabic(word)));
const TITLE_BEFORE_NAME_RE = /(?:^|[^\p{L}\p{N}])(?:(?:[وفب]?ال|[وف]?لل)(?:شيخ|إمام|امام|علامة|دكتور|حافظ|مفتي)|[وفبل]?(?:فضيلة|سماحة))\s+$/u;
// BRAIN-A C3b (2026-11-11): the titles «فضيلة», «سماحة» and «المفتي» stand before the word as «الشيخ» does («فضيلة الخميس يجيز …»).
// THE ORDER'S RULE AND NOTHING WIDER: the bare word names the man only behind a title or beside his first name. C3b's first form
// also read the bare word as the man when it opened its sentence in front of «قال / يقول / يرى / يحرم / يجيز / رأيه»; the refuting
// helper MEASURED what that did to Thursday (HELPER-REFUTATION 2.8): «الخميس قال فيه النبي ﷺ إن الأعمال تعرض فيه» was delivered as
// «وقال بعض أهل العلم فيه النبي ﷺ …», the defect this cure exists to remove, in a sibling shape. That form is gone. Its cost,
// stated: «الخميس يحرّم …», «الخميس يجيز …», «الخميس رأيه أن …» with no title and no first name are not read as the man.
function commonAliasNamesAMan(before) {
  return TITLE_BEFORE_NAME_RE.test(String(before || '').replace(ARABIC_DIACRITICS, ''));
}
/** Does the folded name `wanted` name the owner of the common-word alias `candidate`: titles then the alias, or his other name words beside it? */
function namesCommonAliasOwner(wanted, candidate, rule) {
  const words = wanted.split(' ').filter(Boolean);
  while (words.length > 1 && ALIAS_TITLE_WORDS.has(words[0].replace(/^[وفب](?=ال)/u, '').replace(/^لل/u, 'ال'))) words.shift();
  if (words.join(' ') === candidate) return true;
  const own = new Set(rule.aliases.flatMap((alias) => normalizeArabic(alias).split(' ')).filter((word) => word && word !== candidate));
  return words.some((word) => own.has(word));
}
function authorityRule(name) {
  const wanted = normalizeArabic(name);
  if (!wanted) return null;
  const exact = AUTHORITY_SOURCES.find((rule) => rule.aliases.some((alias) => normalizeArabic(alias) === wanted));
  if (exact) return exact;
  // The matcher itself is the one it always was (guards/attribution-on-output-guard.cjs cuts its mutant
  // on these three lines); what changed is that every match is weighed instead of the first one taken.
  // A match is as long as the shorter of the two names: the alias the name carries, or the name itself.
  let best = null;
  let bestLength = 0;
  for (const rule of AUTHORITY_SOURCES) {
    const matched = rule.aliases.filter((alias) => {
      const candidate = normalizeArabic(alias);
      // BRAIN-A C3: a common-word alias inside a LONGER name is its owner only behind a title or beside his other name words
      if (candidate !== wanted && commonWordAlias(alias) && !namesCommonAliasOwner(wanted, candidate, rule)) return false;
    return candidate === wanted
      || containsWholeWords(candidate, wanted)
      || containsWholeWords(wanted, candidate);
    });
    for (const alias of matched) {
      const length = Math.min(normalizeArabic(alias).length, wanted.length);
      if (length > bestLength) { best = rule; bestLength = length; }
    }
  }
  return best;
}

function sameAuthority(claimed, evidenceScholar) {
  const a = normalizeArabic(claimed);
  const b = normalizeArabic(evidenceScholar);
  if (!a || !b) return false;
  const rule = authorityRule(claimed);
  if (rule) return rule.aliases.some((alias) => normalizeArabic(alias) === b);
  return a === b;
}

function officialSourceFor(claimed, evidence) {
  const rule = authorityRule(claimed);
  if (!rule) return false;
  let host = '';
  try {
    const parsed = new URL(evidence.url);
    if (parsed.protocol !== 'https:') return false;
    host = parsed.hostname.toLowerCase().replace(/^www\./u, '');
  } catch { /* identifier */ }
  const hostMatches = rule.hosts.some((allowed) => host === allowed || host.endsWith('.' + allowed));
  const id = evidence.identifier.toLowerCase();
  const idMatches = rule.ids.some((prefix) => id.startsWith(prefix));
  return hostMatches || idMatches;
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
}

function aliasPattern(alias) {
  const marks = '[\\u0610-\\u061A\\u064B-\\u065F\\u0670\\u06D6-\\u06ED]*';
  return Array.from(alias).map((char) => {
    if (/\s/u.test(char)) return '\\s+';
    if (char === 'ا') return '[اأإآٱ]' + marks;
    if (char === 'ي') return '[يى]' + marks;
    // SPEED PIPES fix 5: ta marbuta and ha are one letter to a name. A requested name arrives folded
    // (normalizeArabic writes «ابن تيميه»), the answer writes «ابن تيمية», and the identity check read an
    // answer quoting him five times as one about another man (round 6, question 21).
    if (char === 'ه' || char === 'ة') return '[هة]' + marks;
    return escapeRegex(char) + marks;
  }).join('');
}

function stanceSet(value) {
  let body = ` ${normalizeArabic(value)} `;
  const found = new Set();
  const take = (pattern, stance) => {
    if (pattern.test(body)) found.add(stance);
    pattern.lastIndex = 0;
    body = body.replace(pattern, ' ');
  };
  // Negated forms go first so «غير جائز» cannot also count as an affirmative «جائز».
  take(/(?:لا يجوز|غير جائز|ليس جائزا|حرام|يحرم|تحريم|حظر|منع)/gu, 'forbidden');
  take(/(?:لا يجب|غير واجب|ليس واجبا|عدم وجوب)/gu, 'not-obligatory');
  take(/(?:جائز|يجوز|جواز|مباح|اباحه|اباح)/gu, 'allowed');
  // ITEM 35-D3 FOUND 4 (brain35-3 X10): a timing dispute is two stances -- «على الفور» and «على التراخي» (and the pair under
  // «يجب» / «واجب» / «الوجوب», consumed with them so the shared «يجب» does not fold the two parties into one view). MEASURED (DIAG3
  // H6 (c), Q12): both stance sentences released, releasedViewsIn = 1, no khilaf tail on a timing dispute.
  take(/(?:(?:يجب|واجب|وجوب|الوجوب)\s+)?علي\s+الفور|(?:ال)?فوريه|فورا/gu, 'immediate');
  take(/(?:(?:يجب|واجب|وجوب|الوجوب)\s+)?علي\s+التراخي|(?:ال)?تراخي/gu, 'deferred');
  take(/(?:واجب|يجب|وجوب|فرض)/gu, 'obligatory');
  take(/(?:مكروه|كراهه)/gu, 'disliked');
  take(/(?:مستحب|استحباب|مندوب)/gu, 'recommended');
  return found;
}

function numericFacts(value) {
  return [...new Set(tokens(value).filter((token) => /^\d+$/u.test(token)))];
}

function supportsSentence(sentence, evidence) {
  const claimTokens = [...new Set(tokens(sentence))];
  // A topical title is not the page's ruling. When a snippet exists it must carry the overlap;
  // only an evidence shape with no excerpt at all may fall back to its title.
  const sourceTokens = new Set(tokens(evidence.snippet || evidence.title));
  if (!claimTokens.length || !sourceTokens.size) return false;
  const overlap = claimTokens.filter((token) => sourceTokens.has(token)).length;
  if (overlap < Math.min(2, claimTokens.length)) return false;
  const sourceText = evidence.snippet || evidence.title;
  if (!numericFacts(sentence).every((fact) => numericFacts(sourceText).includes(fact))) return false;
  const claimStances = stanceSet(sentence);
  const sourceStances = stanceSet(sourceText);
  if (claimStances.size && ![...claimStances].some((stance) => sourceStances.has(stance))) return false;
  return true;
}

function khilafExcerpt(evidence) {
  return evidence.snippet; // KHILAF_EXCERPT_ONLY
}

// ITEM 35 (brain35-5f G7, 2026-11-09; DIAG6 G7; order FIX5F, Claude's ruling): A DENIED DISPUTE IS NOT A DISPUTE -- THE TEST STANDS ON
// THE MARKER. MEASURED (DIAG6 G7-khilaf-no-contradiction, preview Q14): «وتراجع المسألة … لظهور الخلاف فيها» under a settled recommendation: the marker
// matched inside the Mawsu'a's «ولا خلاف بين الفقهاء في أن الأفضل …». A KHILAF_SOURCE_MARKERS match counts unless that marker itself is denied: in its
// own clause (the excerpt split on «.» «،» «؛» «:» and line ends), a particle of the closed list stands within the five words right
// before it. NO agreement test: «بإجماع» or «اتفقوا على …» on another matter does not remove a dispute the source sets out (S7's time).
// The matches are those of the whole excerpt (the clauses normalized and joined as normalizeArabic joins them); the two-view gate
// (khilafTriggerFor), the prose prong and the marker list are unchanged.
const KHILAF_SOURCE_MARKERS_ALL = new RegExp(KHILAF_SOURCE_MARKERS.source, KHILAF_SOURCE_MARKERS.flags.replace('g', '') + 'g');
const KHILAF_MARKER_DENIALS = new Set(['لا', 'ولا', 'بلا', 'دون', 'بدون', 'بغير', 'ليس', 'ليست', 'لم', 'ولم']); // and «من غير»
const KHILAF_DENIAL_WINDOW = 5;
function khilafMarkerDenied(bare, from, at) {
  const words = bare.slice(from, at).split(' ').filter(Boolean).slice(-KHILAF_DENIAL_WINDOW);
  return words.some((word, i) => KHILAF_MARKER_DENIALS.has(word) || (word === 'من' && words[i + 1] === 'غير'));
}
function sourceDeclaresKhilaf(evidence) {
  const excerpt = khilafExcerpt(evidence);
  if (!excerpt) return false;
  const clauses = String(excerpt).split(/[.\u060C\u061B:\n\r]+/u).map((clause) => normalizeArabic(clause)).filter(Boolean);
  const starts = [];
  let bare = '';
  for (const clause of clauses) { if (bare) bare += ' '; starts.push(bare.length); bare += clause; }
  const clauseStart = (at) => { let s = 0; for (const start of starts) { if (start <= at) s = start; else break; } return s; };
  for (const m of bare.matchAll(KHILAF_SOURCE_MARKERS_ALL)) if (!khilafMarkerDenied(bare, clauseStart(m.index), m.index)) return true;
  return false;
}

function sourceSupportsKhilaf(sentence, evidence) {
  return supportsSentence(sentence, evidence) && sourceDeclaresKhilaf(evidence);
}

// ITEM C6 (axis row 8) -- 2026-10-15 brain-line: THE KHILAF WORD COUNTS ONLY IN A RULING, UNNEGATED, OUTSIDE TAFSIR,
// BELIEF AND SIRA. Measured (side-brain-line-2026-10-15/side/axis-khilaf.md): «…مستحب بلا خلاف…», «اختلف المفسرون في
// معنى…» and «ولا خلاف في ذلك» each drew the tail by the word alone. Now the sentence must state a ruling, the word
// must not stand under a negation, the sentence must not report agreement, and the topic must not be one of those three.
const KHILAF_RULING_RE = /(?:^|\s)[وف]?(?:ال)?(?:حكم|يجوز|تجوز|جائز|جائزة|حلال|حرام|يحرم|تحرم|واجب|واجبة|يجب|تجب|فرض|مستحب|مستحبة|يستحب|مكروه|مكروهة|يكره|مباح|سنة|سنه|منع|يمنع|جواز|تحريم|كراهة|كراهه|وجوب|استحباب|إباحة|اباحة|صحة|بطلان|يبطل|يصح|لا\s+يصح)(?=\s|$|[.،؛:])/u;
const KHILAF_NEGATED_RE = /(?:^|\s)[وف]?(?:بلا|لا|دون|من\s+غير|بغير)\s+[وف]?(?:خلاف|اختلاف)/u; // brain35 A-1: «ولا خلاف في ذلك» is a negation too
const KHILAF_AGREED_RE = /(?:^|\s)[وف]?(?:باتفاق|بالاتفاق|بإجماع|بالإجماع|إجماعا|اتفاقا|أجمع|اجمع)/u;
const KHILAF_NO_TAIL_TOPICS = new Set(['tafsir', 'aqida', 'biography', 'sira']);
function modelProseDeclaresKhilaf(sentence, topic = '') {
  const withoutDiacritics = String(sentence ?? '').replace(ARABIC_DIACRITICS, '');
  if (KHILAF_NO_TAIL_TOPICS.has(String(topic || ''))) return false;
  // a sentence about a ruling: a ruling word, or one of this file's fiqh subjects (FIQH_MARKERS: الوضوء، الصلاة…)
  if (!KHILAF_RULING_RE.test(withoutDiacritics) && !FIQH_MARKERS.test(withoutDiacritics)) return false;
  if (KHILAF_NEGATED_RE.test(withoutDiacritics) || KHILAF_AGREED_RE.test(withoutDiacritics)) return false;
  return KHILAF_PROSE_MARKERS.test(withoutDiacritics); // MODEL_PROSE_KHILAF_BROAD_BOUNDED
}

// ITEM A-1 (brain35, 2026-11-06; DIAG 35.8 / PKG-2): ONE SCOPED GATE FOR THE THREE TRIGGERS. The topic exclusion and the
// "did the answer itself show two views" test used to live only in the prose branch; the source branch lit the tail under an
// agreed obligation (Q39), under history (Q19) and under a hadith grade (Q13, Q37). Now every branch passes the same gate:
// not under tafsir/aqida/biography/sira, not general_knowledge, not hadith, and only when the RELEASED text sets out two
// attributed views whose stances differ (releasedViewsIn). The three-branch priority below is unchanged.
// DEVIATION from the order's letter, measured: classifyTopic returns 'general_knowledge' as its FALLBACK for any question
// without a sharia marker (Q08, Q18, Q25, Q27 -- four-school fiqh answers the order lists as "unchanged" -- all carry it),
// so that label is NOT excluded here; a history answer (Q19) is silenced by the released-views gate instead (0 views).
const KHILAF_NO_TAIL_TOPICS_EXTRA = new Set(['hadith']);
// An attributed view is read in three shapes: verb-first («ذهب X», «قال X», «أفتى X», «عند X», «مذهب X» and the near verbs
// رأى/يرى/نص/قرر/رجح/اختار/حجة), party-first («الشيخ الألباني رأى أن», «ابن رشد الجد حين قال») and anonymous («هناك من أفتى»,
// «وذهب آخرون», «بعض أهل العلم»). The party must be a definite noun, a title + name, a school word or the anonymous form,
// so «ذهب ولا فضة» (gold), «قال لها», «قال بعدم» and «عند أهل» are not views. One sentence may carry several views
// («ذهب الحنفية إلى كذا، وذهب الشافعية إلى كذا»): each cue opens a clause that runs to the next cue.
const VIEW_VERB = '(?:ذهب|قال|أفتى|رأى|يرى|نص|قرر|رجح|اختار|عند|حجة|(?:ال)?مذهب)';
const VIEW_VERB_FIRST_RE = new RegExp('(?:^|\\s)[وف]?(' + VIEW_VERB + ')\\s+(\\S+(?:\\s+\\S+)?)', 'gu');
// after «عند» only a school, a nisba (الحنفية، الظاهرية) or a title + name is a party: «عند الحاجة» / «عند الضرورة» are not
const VIEW_AFTER_INDA_RE = /^(?:ال)?\S+(?:ية|يين|يون)$/u;
const VIEW_PARTY_FIRST_RE = /(?:^|\s)[وف]?((?:ال\S+|ابن\s+\S+|أبو\s+\S+|أبي\s+\S+)(?:\s+ال\S+){0,2})\s+(?:حين\s+|فقد\s+|قد\s+)?(?:قال|أفتى|ذهب|رأى|يرى|نص|قرر|رجح)(?=\s|$|[:،])/gu;
const VIEW_ANONYMOUS_RE = /(?:^|\s)(?:هناك\s+من|[وف]?من\s+(?:قال|أفتى|ذهب)\s+ب|بعضهم|[وف]?آخرون|بعض\s+أهل\s+العلم|بعض\s+العلماء|بعض\s+الفقهاء)/gu;
const VIEW_PARTY_PREFIX_RE = /^(?:ابن|أبو|أبي|الشيخ|الإمام|شيخ|إمام)$/u;
const VIEW_PARTY_SCHOOL_RE = /^(?:جمهور|أكثر|الأكثر|حنفية|مالكية|شافعية|حنابلة|ظاهرية|الحنفية|المالكية|الشافعية|الحنابلة|الظاهرية|الجمهور)$/u;
// not parties: God and the Prophet, and the heads «نص الفتوى» / «نص الحديث» (the verb نص reads them)
const VIEW_PARTY_STOP = new Set(['نبي', 'رسول', 'الله', 'له', 'صحابه', 'سائل', 'فتوي', 'حديث', 'ايه', 'قران', 'كتاب', 'سنه', 'قول', 'اقوال']);
// a negated verb of opinion before a stance noun is the negated stance («لا يرى جواز» = «لا يجوز»), for this count only
const VIEW_NEGATED_OPINION_RE = /لا\s+(?:يرى|يري|يقول\s+ب|يذهب\s+إلى)\s+(?:ال)?(جواز|وجوب)/gu;
const VIEW_NOT_OBLIGATORY_RE = /(?:^|\s)لا\s+واجب/gu;
function viewPartyKey(words, cue = '') {
  const raw = String(words || '').trim().split(/\s+/u).filter(Boolean);
  if (!raw.length) return null;
  const first = raw[0];
  const valid = cue === 'عند'
    ? VIEW_PARTY_PREFIX_RE.test(first) || VIEW_PARTY_SCHOOL_RE.test(first) || VIEW_AFTER_INDA_RE.test(first)
    : /^(?:ال|لل)/u.test(first) || VIEW_PARTY_PREFIX_RE.test(first) || VIEW_PARTY_SCHOOL_RE.test(first);
  if (!valid) return null;
  const take = VIEW_PARTY_PREFIX_RE.test(first) ? raw.slice(0, 2) : raw.slice(0, 1);
  const key = take.map((w) => normalizeArabic(w).replace(/^(?:ال|لل)/u, '')).join(' ').trim();
  if (!key || VIEW_PARTY_STOP.has(key.split(' ')[0])) return null;
  return key;
}
// FIX5D F-D5b (DIAG5 FOUND 2, preview Q2): ذهب THE NOUN (gold) IS NOT THE VIEW VERB. MEASURED (DIAG5 H5): Q2's two "parties" were
// «ذهب المرأة» and «ذهب الزينة». A closed exception: ذهب followed by a noun of its own field, or governed by زكاة / preceded by في / من
// («في ذهب المرأة»), opens no view clause. «ذهب الجمهور / الشافعي / الحنفية / أكثر أهل العلم إلى …» are unchanged.
const GOLD_FIELD_NOUNS = new Set(['المرأة', 'الزينة', 'الحلي', 'النساء', 'الرجل', 'الزوجة'].map((w) => normalizeArabic(w).replace(/^(?:ال|لل)/u, '')));
const GOLD_GOVERNORS = new Set(['في', 'من', 'زكاة'].map((w) => normalizeArabic(w)));
const GOLD_WORD = normalizeArabic('ذهب');
function goldNotView(sentence, m) {
  if (normalizeArabic(m[1]) !== GOLD_WORD) return false;
  const next = String(m[2] || '').trim().split(/\s+/u)[0] || '';
  if (GOLD_FIELD_NOUNS.has(normalizeArabic(next).replace(/^(?:ال|لل)/u, ''))) return true;
  const prev = String(sentence).slice(0, m.index).trim().split(/\s+/u).pop() || '';
  return GOLD_GOVERNORS.has(normalizeArabic(prev).replace(/^و(?=..)/u, ''));
}
function viewClausesOf(sentence) {
  const found = [];
  VIEW_VERB_FIRST_RE.lastIndex = 0;
  let m;
  while ((m = VIEW_VERB_FIRST_RE.exec(sentence))) { const key = goldNotView(sentence, m) ? null : viewPartyKey(m[2], m[1]); if (key) found.push({ at: m.index, key }); if (m[0].length === 0) VIEW_VERB_FIRST_RE.lastIndex += 1; }
  VIEW_PARTY_FIRST_RE.lastIndex = 0;
  while ((m = VIEW_PARTY_FIRST_RE.exec(sentence))) { const key = viewPartyKey(m[1]); if (key) found.push({ at: m.index, key }); if (m[0].length === 0) VIEW_PARTY_FIRST_RE.lastIndex += 1; }
  VIEW_ANONYMOUS_RE.lastIndex = 0;
  let a;
  while ((a = VIEW_ANONYMOUS_RE.exec(sentence))) { found.push({ at: a.index, key: 'anon' }); if (a[0].length === 0) VIEW_ANONYMOUS_RE.lastIndex += 1; }
  found.sort((x, y) => x.at - y.at);
  const clauses = [];
  for (let i = 0; i < found.length; i += 1) {
    if (i > 0 && found[i].at === found[i - 1].at) continue;
    const next = found.slice(i + 1).find((f) => f.at > found[i].at);
    clauses.push({ key: found[i].key, text: sentence.slice(found[i].at, next ? next.at : sentence.length) });
  }
  return clauses;
}
// ITEM 35-D2 R7 (brain35-2 F6, 2026-11-07; owner: yes): the question's subject for the party filter below arrives from the
// caller as `subjectTerms` (lib/question-terms.js subjectTermsOf: the stemmed issue terms, or null -- the filter off -- when
// fewer than two). This module imports nothing (its mutant twins are copied alone), so the stem is written here once more,
// the same one line as question-terms.js stemWord; guards/output-reviewer-matrix-guard.cjs holds the two equal.
const subjectStem = (w) => w.replace(/^[وفب](?=...)/u, '').replace(/^(?:لل|ال|ل)(?=..)/u, '');
// ITEM 35 (brain35-5g K4a, 2026-11-09; DIAG7 K4 and FOUND 1, from our batches c32106c7 F6): THE SUBJECT FILTER FOLDS THE HAMZA
// SEATS AS THE QUESTION TERMS DO. MEASURED (DIAG7 K4b-views-subject, preview Q13): the Shafi'i clause carries «الحائض», the term
// is «حايض» (question-terms folds ئ -> ي, ؤ -> و through route-classify), this module's normalizeArabic keeps ئ / ؤ: the party was
// dropped. In THIS comparison only, both sides are folded so; the module's normalizeArabic and every other caller unchanged.
const subjectSeatFold = (s) => String(s).replace(/ئ/gu, 'ي').replace(/ؤ/gu, 'و');
export function releasedViewsIn(chunks, details = null, { subjectTerms = null } = {}) {
  // the number of DISTINCT attributed views in the released text: each attributed clause is read as (party, stance set);
  // a party's clauses are joined; parties whose stance sets share a stance are ONE view (several names on one stance count
  // once); a party whose stance the reviewer's vocabulary does not know (Q08: «ينتقض الوضوء») is a view of its own.
  // ITEM 35-D2 R7 (brain35-2 F6): and a party is a view on the QUESTION only when at least one of its clauses shares a stemmed
  // issue term with it -- PARTY-level, never clause-level (MEASURED, DIAG2 HC: clause-level loses Q11's tail, whose Hanbali
  // clause «قال الحنابلة بركنية التسليمتين» shares no stem with «أركان الصلاة»; party-level keeps Q08, Q11, Q18). MEASURED (P13):
  // two timing parties («ذهب الأكثرون إلى أنها فرضت في السنة الثانية», «ذهب ابن خزيمة إلى أنها كانت قبل الهجرة») lit the tail
  // under an agreed ruling. With no subject (null) every party counts, as before.
  const parties = new Map();
  const partySubject = new Map();
  const onSubject = (text) => {
    if (!subjectTerms || !subjectTerms.size) return true;
    const words = new Set(subjectSeatFold(normalizeArabic(String(text || ''))).split(' ').filter(Boolean).map(subjectStem));
    return [...subjectTerms].some((t) => words.has(subjectSeatFold(t)));
  };
  let anon = 0;
  for (const chunk of Array.isArray(chunks) ? chunks : [chunks]) {
    for (const run of splitStructure(String(chunk ?? ''))) {
      if (run.kind === 'card') continue;
      for (const sentence of sentenceParts(run.text)) {
        const bare = String(sentence ?? '').replace(ARABIC_DIACRITICS, '')
          .replace(VIEW_NEGATED_OPINION_RE, (m, noun) => (noun === 'جواز' ? 'لا يجوز' : 'لا يجب'))
          .replace(VIEW_NOT_OBLIGATORY_RE, ' غير واجب');
        for (const clause of viewClausesOf(bare)) {
          const stances = stanceSet(clause.text);
          const key = clause.key === 'anon' ? 'anon#' + (anon += 1) : clause.key;
          const held = parties.get(key) || new Set();
          for (const stance of stances) held.add(stance);
          parties.set(key, held);
          if (!partySubject.has(key)) partySubject.set(key, false);
          if (onSubject(clause.text)) partySubject.set(key, true); // ITEM 35-D2 R7 (brain35-2 F6)
          if (Array.isArray(details)) details.push({ sentence: clause.text.slice(0, 140), party: key, stances: [...stances].sort() });
        }
      }
    }
  }
  const groups = [];
  for (const [key, stances] of parties) {
    if (!partySubject.get(key)) continue; // ITEM 35-D2 R7 (brain35-2 F6): a party whose every clause is on a side point is not a view on the question
    const group = stances.size ? groups.find((g) => g.size && [...g].some((stance) => stances.has(stance))) : null;
    if (group) for (const stance of stances) group.add(stance);
    else groups.push(new Set(stances));
  }
  return groups.length;
}

// ITEM 35 (brain35-5g K4b, 2026-11-09; DIAG7 K4, from our batches 4fbaee96 A-1): A DISPUTE THE ANSWER DECLARES COUNTS AS TWO VIEWS.
// MEASURED (DIAG7 K4-khilaf-tail, preview Q3 / Q12 / Q13): «ففيه قولان: القديم … أما الجديد …», «في المسألة خلاف بين العلماء …»,
// «فقد اختلفوا في مباشرتها …» -- the view reader saw one party (or none) and the A-1 gate kept the tail off. The owner's rule
// «تحذير الخلاف بس للتعارض الحقيقي»: an answer that itself declares two views has a real contradiction. The closed list, read on the
// released prose (cards skipped), each clause (split on «.» «،» «؛» «:» and line ends) folded by this module's normalizeArabic:
// «فمنهم من قال» with «ومنهم من قال» in the released text; «ففيه / ففيها / وفيه / فيها قولان», «على قولين», «في المسألة قولان»;
// «في المسألة خلاف بين العلماء / أهل العلم / الفقهاء»; «اختلف العلماء / الفقهاء / أهل العلم في …»; «اختلفوا في …» (the bare verbs, as the order lists them: «واختلف العلماء» before a
// single released view is the owner's DIAG 35.4 no-tail case, tag-honesty O53) -- and
// the declaration itself is not denied (G7's marker test: a particle of the closed list within the five words before it, in its
// clause). Nothing else: the three prongs still decide whether the tail is written.
// ITEM 35 (brain35-ship K4c, 2026-11-10; FIX5G FOUND 4): A DISPUTE COUNTS AS TWO VIEWS ONLY WHERE THE ANSWER PRESENTS TWO. The owner's
// DIAG 35.4 decision (tag-honesty O53: «واختلف العلماء …» with ONE released view gets no tail) and his rule «تحذير الخلاف بس للتعارض
// الحقيقي»: a declaration that does not itself present two views is not a contradiction the reader sees, and the bare and the «و» forms
// are the same case. The list keeps ONLY the forms that present two views: (1) «فمنهم من قال» with «ومنهم من قال» (as K4b);
// (2) one school's two named views: «قولان» / «القول» in a paragraph that also names «القديم» and «الجديد»; (3) «القول الأول» with
// «القول الثاني», or «الرأي الأول» with «الرأي الثاني», both in the released text. REMOVED: «ففيه / ففيها / وفيه / فيها قولان» standing
// alone, «على قولين», «في المسألة قولان», «في المسألة خلاف بين …», «اختلف العلماء / الفقهاء / أهل العلم في …», «اختلفوا في …».
// G7's denial test stays on the kept forms (on the clause of the form's first word, as K4b tested it).
const KHILAF_DECLARATIONS = [
  /(?:^| )فمنهم من قال(?= |$)/u, // (1) with «ومنهم من قال» in the released text
  /(?:^| )[وفبل]?(?:قولان|القول)(?= |$)/u, // (2) in a paragraph that names «القديم» and «الجديد»
  /(?:^| )[وف]?القول الاول(?= |$)/u, // (3) with «القول الثاني» in the released text
  /(?:^| )[وف]?الراي الاول(?= |$)/u, // (3) with «الرأي الثاني» in the released text
];
const KHILAF_DECLARATION_PAIR = /(?:^| )ومنهم من قال(?= |$)/u;
const KHILAF_SCHOOL_OLD = /(?:^| )[وفبل]?القديم(?= |$)/u;
const KHILAF_SCHOOL_NEW = /(?:^| )[وفبل]?الجديد(?= |$)/u;
const KHILAF_DECLARATION_WITH = [
  (all) => KHILAF_DECLARATION_PAIR.test(all),
  (all, bare, schoolClauses) => schoolClauses.has(bare),
  (all) => /(?:^| )[وف]?القول الثاني(?= |$)/u.test(all),
  (all) => /(?:^| )[وف]?الراي الثاني(?= |$)/u.test(all),
];
function releasedDisputeDeclared(chunks) {
  const clauses = [];
  const schoolClauses = new Set(); // K4c (2): the clauses of a paragraph that names «القديم» and «الجديد»
  for (const chunk of Array.isArray(chunks) ? chunks : [chunks]) {
    for (const run of splitStructure(String(chunk ?? ''))) {
      if (run.kind === 'card') continue;
      for (const paragraph of String(run.text ?? '').split(/\r?\n/u)) {
        const own = [];
        for (const sentence of sentenceParts(paragraph)) {
          for (const clause of String(sentence ?? '').split(/[.\u060C\u061B:\n\r]+/u)) { const bare = normalizeArabic(clause); if (bare) own.push(bare); }
        }
        const text = ' ' + own.join(' ') + ' ';
        if (KHILAF_SCHOOL_OLD.test(text) && KHILAF_SCHOOL_NEW.test(text)) for (const bare of own) schoolClauses.add(bare);
        clauses.push(...own);
      }
    }
  }
  const all = ' ' + clauses.join(' ') + ' ';
  return clauses.some((bare) => KHILAF_DECLARATIONS.some((re, i) => {
    const m = re.exec(bare);
    if (!m) return false;
    if (KHILAF_DECLARATION_WITH[i] && !KHILAF_DECLARATION_WITH[i](all, bare, schoolClauses)) return false;
    const at = m.index + (m[0].startsWith(' ') ? 1 : 0);
    return !khilafMarkerDenied(bare, 0, at);
  }));
}

function khilafTriggerFor(khilafFromSource, khilafFromOpinions, khilafFromModelProse, { topic = '', releasedViews = 0, declaredDispute = false } = {}) {
  if (declaredDispute) releasedViews = Math.max(Number(releasedViews) || 0, 2); // ITEM 35 (brain35-5g K4b): a declared dispute is two views
  if (KHILAF_NO_TAIL_TOPICS.has(String(topic || '')) || KHILAF_NO_TAIL_TOPICS_EXTRA.has(String(topic || ''))) return null;
  if (!(Number(releasedViews) >= 2)) return null;
  if (khilafFromSource && khilafFromOpinions === true) return 'both';
  if (khilafFromSource) return 'source';
  if (khilafFromOpinions === true) return 'opinions';
  if (khilafFromModelProse) return 'prose';
  return null;
}

// The frame ends at a connector or punctuation. Capturing the frame separately lets us remove the
// attribution without performing surgery on the claim that follows it.
//
// ── ع-٧٤/أ · THE CUE-FIRST NAME IS BOUNDED IN WORDS, AND STOPS ON A VERB ────
//
// THE DEFECT, MEASURED ON THE OWNER'S OWN SENTENCE. The first two patterns read the CUE first,
// so everything after «قال» is a candidate name, and the class ran on for up to 55 characters
// across spaces until it found a «،». On:
//
//   «قال ابن باز يحرم حلق اللحية، لأنه استئصال للحية ومخالفة للسنة»
//
// it captured «ابن باز يحرم حلق اللحية» — the RULING swallowed into the name. Cutting that frame
// left «لأنه استئصال…», a causal clause with nothing in front of it, so removalBreaksSentence
// refused the removal and the whole credit stayed in front of the reader, merely marked. The
// door was never wrong; it was being asked about the wrong span.
//
// SO THE NAME TAKES AT MOST FIVE FURTHER WORDS, LAZILY, AND NO WORD MAY BE A STOP VERB. The stop
// list is the seven cue verbs plus the seven ruling verbs a name can never contain — «يحرم» is
// the one that mattered here. With the name bounded to «ابن باز», the remainder opens on its own
// ruling verb, nothing breaks, and the name goes while the ruling stays.
//
// AND PATTERN 1 MAY ALSO END IMMEDIATELY BEFORE A STOP VERB, not only at «:» or «،». Without
// that, narrowing the class merely makes the pattern FAIL on this shape, and a name no registry
// knows — «قال محمد الفلاني يحرم حلق اللحية…» — reaches the reader whole with no capture at all.
// Measured both ways: with the terminator, that sentence loses its credit like every other.
//
// The other five patterns keep the old class: their right-hand side is already anchored on a
// ruling word or on the verb itself, so there is nothing for a name to run into.
//
// ── ع-٧٤/ب · THE SEVENTH MAY ALSO END ON THE CLAIM ITSELF ───────────────────
//
// MEASURED: «ابن قدامة فقال الأمر في هذا واسع» — a name, a verb joined to its فاء, and then the
// claim, with neither a colon nor «إن/أن/بأن» between them — matched no pattern at all. What
// happened next depended on who he was, and both outcomes were wrong. A REGISTERED name fell to
// the AUTHORITY_SOURCES fallback below, which cuts the bare name and leaves «فقال الأمر في هذا
// واسع» — a verb with nobody in front of it. An unregistered one lost nothing: the credit reached
// the reader whole, with the answer-level notice standing in for a judgement never made.
//
// So the seventh gains a third way to end, beside the connector and the punctuation: the claim
// beginning on an Arabic letter. The frame still closes AFTER the verb, so the delivered sentence
// starts on «الأمر في هذا واسع» and the verb goes with the name it belonged to.
//
// ITS NAME CLASS IS DELIBERATELY NOT NARROWED WITH THE OTHER TWO. That was tried and measured:
// a bounded class truncates «الشيخ محمد بن صالح العثيمين رحمه الله فصل» to its last few words,
// the removal then breaks the sentence, and A2 flips back from removed to marked. Here the verb
// alternation is what bounds the name, and it does the job the word bound does over there.
// ── شاهد البراك · A FIFTH CLASS BESIDE D · E · F · H ────────────────────────
//
// THE OWNER'S LITERAL WITNESS:
//
//   «ووصف الشيخ عبد الرحمن البراك هذا الاختيار بأنه «قول حسن فيه توسط»»
//
// A transitive verb first, then the man, then WHAT he described, then «بأنه», then his words
// between guillemets. Every one of the seven patterns wants the name adjacent to its verb or to
// its connector, and here an object sits between them — so nothing matched, and the sentence left
// as tagged-fiqh-understanding with no claimedAuthority at all: a position quoted and credited to
// a living scholar, with no evidence behind it and nothing said about that to the reader.
//
// The frame is added INSIDE the first pattern rather than as an eighth, and it is bounded at
// every joint: «وصف», a REQUIRED title, a name of at most four words, an object of at most three,
// then «بأنه». It is passed through the same evidence contract as every other frame — no new
// licence, just a shape the contract could not previously see.
//
// THE TITLE IS WHAT KEEPS A DESCRIPTION FROM BECOMING AN ASCRIPTION, and it was measured: without
// it, «ووصف العلماء هذا الاختيار بأنه قول حسن» is read as a credit to a man called «العلماء» and
// the sentence is cut — a plain descriptive statement about the scholars, treated as a quotation
// from one. That control is pinned in the guard and must stay green.
//
// AND THE OBJECT MAY NOT BE EATEN BY THE NAME. The name refuses a demonstrative, so «هذا» ends it
// and the credit reads «عبد الرحمن البراك» whole rather than «عبد الرحمن» with «البراك» swallowed
// into the object. Measured both ways.
// ── ع-٧٤/ج · THE THIRD AND FOURTH FRAMES WERE STILL ANCHORED ON A COLON, AND
// ── A NAME COULD STILL EAT THE «لا» OF THE RULING IT INTRODUCED ────────────
//
// TWO HALVES, both measured on 33accce and both in the door ع-٧٤/أ was opened for.
//
// (1) THE COLON ANCHOR. «عند» / «بحسب» and «وفقًا ل» ended on `s*[:،]s*` and on nothing else,
//     so the frame was seen only when the model happened to punctuate:
//
//       «عند الشيخ ابن باز: يحرم حلق اللحية.»   captured «ابن باز», the ruling delivered
//       «عند الشيخ ابن باز يحرم حلق اللحية.»    NO MATCH — an unregistered name kept its credit
//
//     and when a comma DID appear later in the sentence, the lazy class ran all the way to it
//     and swallowed the verdict on the way:
//
//       in  «عند الشيخ ابن باز يحرم حلق اللحية، لأنه استئصال للحية.»
//       out claimed = «ابن باز يحرم حلق اللحية»  — the RULING inside the name
//
//     guards/attribution-capture-widen-guard.cjs says the other five keep the wide class because
//     «their right-hand side is already anchored on a ruling word or on the verb itself». That is
//     true of the fifth, the sixth and the seventh and FALSE of the third and the fourth: their
//     right-hand side was punctuation and nothing else. So those two gain the SECOND ending the
//     second pattern already carries — the name may end immediately before a ruling verb — and
//     their class is left alone. The class is lazy, so the earlier ending wins and the ruling is
//     never entered; narrowing it in words instead would truncate a long honorific name, which is
//     the failure ع-٧٤/ب measured on the seventh and refused there for the same reason.
//
// (2) THE NEGATION BELONGS TO THE RULING, NOT TO THE NAME. The stop list was the bare verbs, so
//     «لا» stood between the name and its verb and was read as a word of the name:
//
//       in  «قال الشيخ ابن باز لا يجوز حلق اللحية.»
//       out claimed = «ابن باز لا», delivered «يجوز حلق اللحية.»
//
//     The reader was handed the OPPOSITE fatwa, stamped as this answer's own understanding. So
//     every place the stop list is consulted now reads the ruling WITH its negation particle —
//     «لا»، «لم»، «لن»، «ليس» — both as a word a name may not swallow and as a place a frame may
//     end. «ما» is deliberately NOT on that list: it is the relative pronoun as often as it is
//     the negative, and «قال الشيخ ابن باز ما ذكره العلماء» would be cut to a bare noun phrase.
const ATTRIBUTION_PATTERNS = Object.freeze([
  /(?<![\p{Script=Arabic}\p{M}])(?:[وف])?(?<frame>(?:قال|ذكر|أفتى|أجاب|يرى|تقول|قالت|قرر)\s+(?:(?:فضيلة|سماحة)\s+)?(?:(?:الشيخ|الإمام|العلامة|الدكتور)\s+)?(?<name>[\p{Script=Arabic}][\p{Script=Arabic}\p{M}]*(?:\s+(?!(?:(?:لا|لم|لن|ليس)\s+)?(?:يحرم|يجوز|يجب|يكره|يستحب|يصح|يبطل|قال|ذكر|أفتى|أجاب|يرى|تقول|قالت)(?![\p{Script=Arabic}\p{M}]))[\p{Script=Arabic}][\p{Script=Arabic}\p{M}]*){0,5}?))\s+(?<connector>إن|أن|بأن)\s+|(?<![\p{Script=Arabic}\p{M}])(?:[وف])?(?<frameAlt>وصف\s+(?:(?:فضيلة|سماحة)\s+)?(?:الشيخ|الإمام|العلامة|الدكتور)\s+(?<nameAlt>[\p{Script=Arabic}][\p{Script=Arabic}\p{M}]*(?:\s+(?!(?:هذا|هذه|ذلك|تلك|هؤلاء)(?![\p{Script=Arabic}\p{M}]))[\p{Script=Arabic}][\p{Script=Arabic}\p{M}]*){0,3})\s+(?:[\p{Script=Arabic}][\p{Script=Arabic}\p{M}]*(?:\s+[\p{Script=Arabic}][\p{Script=Arabic}\p{M}]*){0,2}?)\s+بأنه)\s+/u,
  /(?<![\p{Script=Arabic}\p{M}])(?:[وف])?(?<frame>(?:قال|ذكر|أفتى|أجاب|يرى|تقول|قالت|قرر)\s+(?:(?:فضيلة|سماحة)\s+)?(?:(?:الشيخ|الإمام|العلامة|الدكتور)\s+)?(?<name>[\p{Script=Arabic}][\p{Script=Arabic}\p{M}]*(?:\s+(?!(?:(?:لا|لم|لن|ليس)\s+)?(?:يحرم|يجوز|يجب|يكره|يستحب|يصح|يبطل|قال|ذكر|أفتى|أجاب|يرى|تقول|قالت)(?![\p{Script=Arabic}\p{M}]))[\p{Script=Arabic}][\p{Script=Arabic}\p{M}]*){0,5}?))(?:\s*[:،]\s*|\s+(?=(?:(?:لا|لم|لن|ليس)\s+)?(?:يحرم|يجوز|يجب|يكره|يستحب|يصح|يبطل|قال|ذكر|أفتى|أجاب|يرى|تقول|قالت)(?![\p{Script=Arabic}\p{M}])))/u,
  /(?<![\p{Script=Arabic}\p{M}])(?:[وف])?(?<frame>(?:بحسب|عند)\s+(?:(?:فضيلة|سماحة)\s+)?(?:(?:الشيخ|الإمام|العلامة|الدكتور)\s+)?(?<name>[\p{Script=Arabic}][\p{Script=Arabic}\p{M}\s]{1,55}?))(?:\s*[:،]\s*|\s+(?=(?:(?:لا|لم|لن|ليس)\s+)?(?:يحرم|يجوز|يجب|يكره|يستحب|يصح|يبطل|قال|ذكر|أفتى|أجاب|يرى|تقول|قالت)(?![\p{Script=Arabic}\p{M}])))/u,
  /(?<![\p{Script=Arabic}\p{M}])(?:[وف])?(?<frame>وفق(?:ًا|ا)?\s+ل(?:(?:فضيلة|سماحة)\s+)?(?:(?:الشيخ|الإمام|العلامة|الدكتور)\s+)?(?<name>[\p{Script=Arabic}][\p{Script=Arabic}\p{M}\s]{1,55}?))(?:\s*[:،]\s*|\s+(?=(?:(?:لا|لم|لن|ليس)\s+)?(?:يحرم|يجوز|يجب|يكره|يستحب|يصح|يبطل|قال|ذكر|أفتى|أجاب|يرى|تقول|قالت)(?![\p{Script=Arabic}\p{M}])))/u,
  /(?<![\p{Script=Arabic}\p{M}])(?:[وف])?(?<frame>(?:قول|رأي|فتوى)\s+(?:(?:فضيلة|سماحة)\s+)?(?:(?:الشيخ|الإمام|العلامة|الدكتور)\s+)?(?<name>[\p{Script=Arabic}][\p{Script=Arabic}\p{M}\s]{1,55}?))\s+(?<connector>إن|أن|بأن)\s+/u,
  /(?<![\p{Script=Arabic}\p{M}])(?:[وف])?(?<frame>(?:يرى|ذهب)\s+(?:(?:فضيلة|سماحة)\s+)?(?:(?:الشيخ|الإمام|العلامة|الدكتور)\s+)?(?<name>[\p{Script=Arabic}][\p{Script=Arabic}\p{M}\s]{1,55}?))\s+(?=(?:جواز|وجوب|حرمة|تحريم|منع|استحباب|كراهة)(?![\p{Script=Arabic}\p{M}]))/u,
  /(?<![\p{Script=Arabic}\p{M}])(?:[وف])?(?<frame>(?<name>[\p{Script=Arabic}][\p{Script=Arabic}\p{M}\s]{1,55}?)\s+(?:[وف])?(?:ق\p{M}*ا\p{M}*ل\p{M}*|ذ\p{M}*ك\p{M}*ر\p{M}*|أ\p{M}*ف\p{M}*ت\p{M}*ى\p{M}*|أ\p{M}*ج\p{M}*ا\p{M}*ب\p{M}*|ي\p{M}*ر\p{M}*ى\p{M}*|ت\p{M}*ق\p{M}*و\p{M}*ل\p{M}*|ق\p{M}*ا\p{M}*ل\p{M}*ت\p{M}*|ق\p{M}*ر\p{M}*ر\p{M}*))(?:\s+(?<connector>إن|أن|بأن)\s+|\s*[:،]\s*|\s+(?=[\p{Script=Arabic}]))/u,
]);

// ── «عندَ» IS TWO DIFFERENT WORDS, AND THE DIFFERENCE IS WHAT FOLLOWS IT (§٢/١)
//
// «عندَ الحنفيّةِ كذا» credits somebody. «عندَ الوضوءِ كذا» says WHEN. The particle is the same
// particle; only what follows it decides, and the third frame above read the particle alone. That
// is not a hypothetical: guards/tag-honesty-guard.cjs carried «…لأن العبرة بحاله عند المسح: وقد
// مسح وهو مقيم…» as a witness of a REMOVED attribution — a plain Arabic adverbial, «at the time of
// wiping», classified as a credit to a scholar named «المسح» and cut out of the sentence. The
// defect was registered a round ago and shipped anyway; this is where it is measured instead.
//
// SO THE AMBIGUOUS PARTICLES MUST POINT AT A PERSON, AND THE UNAMBIGUOUS ONES NEED NOT. «قال فلانٌ
// إنّ…» is a credit whoever فلان is — that is why a name with no rule in the registry still loses
// its attribution, and none of that is softened here. «عند X» earns the same treatment only when X
// reads as a specific person: a name the registry knows, a name carrying a title, or a name built
// on the particles Arabic personal names are built on.
//
// A SCHOOL IS NOT A MAN, AND THIS REPOSITORY ALREADY SAYS SO. lib/policy/entities.js:103 states it
// for the router in the same words — «عند الحنابلة» asks what a madhhab holds, and the answer is a
// body of transmitted doctrine, not one person's fatwa, «so it may never take a person-attribution
// template and may never be routed to somebody's official site». A madhhab therefore fails the
// person test on purpose and not by accident: there is no official source that could ever license
// it, so classifying it as a person-credit would mean stripping it from every sentence it ever
// appears in. It is carried whole, and the answer-level notice is what tells the reader it is
// understanding rather than a sourced fatwa. Asserted, not left to chance, in tag-honesty-guard.
const AMBIGUOUS_PARTICLE_RE = /^(?:عند|بحسب)\s/u;
const PERSON_TITLE_RE = /(?:فضيلة|سماحة|الشيخ|الإمام|العلامة|الدكتور|المفتي)\s/u;
const PERSON_NAME_RE = /(?:^|\s)(?:ابن|بن|أبو|أبي|أبا|آل)\s|^عبد/u;

function framePointsAtAPerson(frame, claimed) {
  if (!AMBIGUOUS_PARTICLE_RE.test(String(frame ?? ''))) return true;
  if (PERSON_TITLE_RE.test(String(frame ?? ''))) return true;
  if (PERSON_NAME_RE.test(claimed)) return true;
  return Boolean(authorityRule(claimed));
}

// ── ر٤ §٢ · A CREDIT MAY ALSO BE A RELATIVE CLAUSE, AND THAT SHAPE REACHED THE READER ──
//
// MEASURED on 1bdc102, on both of the owner’s witnesses of 18 September, driven through the
// real reviewer with an empty evidence bag:
//
//   «فمذهب الحنابلة الذي قرره ابن قدامة أنه طاهر في نفسه لكنه غير طهور»
//   «فالذي رجحه الشيخ ابن باز أنها تقرأ سرا لا جهرا…»
//
//     detectAttribution  ⟶ null
//     annotations[0]     ⟶ tagged-stable-general-knowledge   (general)
//                           tagged-fiqh-understanding         (fiqh)
//     delivered text     ⟶ byte-identical to the input, name and ruling together
//
// So the reviewer RAN, it was handed the sentence, and it saw no credit in it. The seven
// patterns above read a credit whose VERB stands in front of its name («قال فلان…») or whose
// name stands in front of its verb («فلان قال…»). Neither is this shape: the verb carries the
// object pronoun that points BACK at the ruling («رجّحه»، «قرّره»), the name follows the verb,
// and the whole clause hangs off a relative pronoun. The registry fallback missed it twice
// over — «رجّحه» is not one of its cues, and «أنّها» is not one of its connectors, because
// «أنّ» with the subject welded to it is not «أنّ» followed by a space.
//
// ── IT IS THE LAST RESORT, AND THAT IS THE WHOLE SAFETY OF IT ──
// It is consulted only after the seven patterns AND the registry fallback have both returned
// nothing. Every sentence that produced a credit before this existed produces the SAME credit,
// with the same span, by the same route; only a sentence that produced NONE can now produce
// one. Nothing here widens a pattern: guards/attribution-capture-widen-guard.cjs §D pins that
// table at seven entries and it still holds seven.
//
// ── AND THE NAME MUST READ AS A MAN ──
// «القول الذي رجّحه سابقًا هو كذا» is a sentence about a time, not about a scholar, and a
// capture that took «سابقًا» for a man would cut a true sentence to pieces. So the name is not
// a lazy run of words stopped by a list; it is built out of what Arabic personal names are
// built out of — a title, or the particles ابن/بن/أبو/آل, or a name the registry already knows,
// or a single DEFINITE word that Layer 1 has not already refused as a school, a book, an
// institution or a collective. «النووي» passes; «سابقًا» does not, because it carries no
// article; «الحنابلة» is refused by Layer 1 before this test is reached.
//
// ── AND «ما قاله النبي ﷺ» IS NOT TOUCHED ──
// The capture goes through the same three gates the pattern loop goes through — Layer 1, the
// person test and the Prophet frame — and the Prophet gate sees the frame WITH its relative
// pronoun, so «ما قاله النبي صلى الله عليه وسلم» is skipped here exactly as it is skipped
// there. رَوى، أخرج and خرّج are absent from the verb list for the neighbouring reason: «الحديث
// الذي رواه البخاري» is a transmission, and the takhrij contract owns it.
const CREDIT_RELATIVE_HEAD = '(?:ال(?:ذي|تي|ذين|لذان|لذين|لتان|لتين|لاتي|لواتي)|ما)';
const CREDIT_RELATIVE_VERB = '(?:رجح|قرر|دون|ذكر|اختار|نقل|قال|حرر|صحح|اعتمد|ارتضى)';
const CREDIT_RELATIVE_PRONOUN = '(?:ه|ها|هم|هما|هن)';
const CREDIT_NAME_WORD = '[\\p{Script=Arabic}][\\p{Script=Arabic}\\p{M}]*';
const CREDIT_NAME_TITLE = '(?:فضيلة|سماحة|الشيخ|الإمام|العلامة|الدكتور|المفتي|الحافظ|القاضي)';
const CREDIT_NAME_PARTICLE = '(?:ابن|بن|أبو|أبي|أبا|آل)';
const RELATIVE_CREDIT_RE = new RegExp(
  '(?<![\\p{Script=Arabic}\\p{M}])(?<frame>(?:[وف])?' + CREDIT_RELATIVE_HEAD + '\\s+'
    + CREDIT_RELATIVE_VERB + '\\p{M}*' + CREDIT_RELATIVE_PRONOUN + '\\p{M}*\\s+'
    + '(?<name>(?:' + CREDIT_NAME_TITLE + '\\s+){0,2}(?:'
      + CREDIT_NAME_PARTICLE + '\\s+' + CREDIT_NAME_WORD
        + '(?:\\s+(?:بن|ابن|آل)\\s+' + CREDIT_NAME_WORD + '){0,3}'
      + '|' + CREDIT_NAME_WORD + '(?:\\s+(?:بن|ابن)\\s+' + CREDIT_NAME_WORD + '){1,3}'
      + '|' + CREDIT_NAME_WORD
    + '))'
  + ')(?![\\p{Script=Arabic}\\p{M}])',
  'u',
);

// ── CC57 B2 (2027-01-02) · A NAME THAT HOLDS «آل» IS READ WHOLE ─────────────────────────────
//
// MEASURED (CC57-evidence/B2-MEASURE.md): of the seats of this file that read where a credited man's name ends, this one alone cuts a name of the form «given name, آل, family». The second
// branch above admits «بن|ابن» between its words and not «آل», so «وهذا ما رجحه الشيخ صالح آل الشيخ» falls to the third branch and is read «الشيخ صالح»: another man's name, whose row
// nothing is, with «آل الشيخ» left behind in the sentence (LIVE47 Q3: the ruling-first opening of a detailed answer, held whole). «آل» before a family's name is a form of Arabic names as
// «بن» is, and the first branch already reads it so behind a particle.
//
// THE CURE IS THE NAME'S END AND NOTHING ELSE. It is read only where the caller hands `alName` (lib/cures.js CC57_B2_AL, through the release: this module imports nothing), and only AFTER
// the reading of before has passed every gate it passes today -- layer 1, the person test, the Prophet's frame. A credit is read exactly where one was read before. Then, where «آل» and
// one word stand right after the name that was read, the name goes on over them, as it goes on over «بن» and a word. So «ما نقله موسى آل فرعون», which is no credit today, is none with
// it, and «ما ذكره الله آل عمران» keeps God's name alone, exempt as before. (With «آل» simply admitted in the second branch the first becomes a man's credit, «موسى آل فرعون»: measured,
// 792 of 2,178 made sentences of the other side, every one whose subject is a prophet's name or the Book.) «آل البيت» right after the verb is the first branch's, as it was. Without the
// madda («ال الشيخ») nothing is read: the article and the particle are then one spelling.
//
// AND ONLY WHERE THE CREDIT GOES ON AFTER THE NAME with words of its own («... رجحه الشيخ صالح آل الشيخ ناقلاً أن ...»). MEASURED on twelve made sayings (B2-MEASURE.md): a bare credit at a clause's
// end («<a ruling>، وهذا ما رجحه الشيخ صالح آل الشيخ [[his row]]») has no words of his to be asked of his row, and once the name is whole this file's test of support (two shared words and a
// stance) passes it on the ruling BEFORE it: three more made false sayings went out. So where a mark, a stop, a comma or the end follows the name, the reading of before stands.
const CREDIT_AL_TAIL_RE = new RegExp('^\\s+آل\\s+' + CREDIT_NAME_WORD + '(?![\\p{Script=Arabic}\\p{M}])(?=[ \\t\\u00a0]+[\\p{Script=Arabic}])', 'u');

/** Does the captured span read as a MAN, by the three tests this file owns, plus one? */
function relativeCreditNamesAPerson(claimed) {
  if (PERSON_TITLE_RE.test(claimed + ' ')) return true;
  if (PERSON_NAME_RE.test(claimed)) return true;
  if (authorityRule(claimed)) return true;
  // ── AND THE LAST DOOR IS A NISBA, NOT ANY DEFINITE WORD ──────────────────
  //
  // MEASURED, and the first draft of this test was wrong in a way worth writing down. It
  // accepted any single word carrying the article, on the belief that Layer 1 had already
  // refused the schools, the books and the collectives. IT HAS NOT, AND IT SAYS SO: rule B of
  // capturedAttributionMayReachVerdict keeps «books, compilations, institutions, schools and
  // collectives» ON the verdict path deliberately, so the main verdict can judge them. Driven
  // on that draft, «القول الذي قرره الجمهور» came back «القول هو الأصح» — a true sentence cut to
  // pieces around a man called «الجمهور», which is the §٢/١ failure and the worse one.
  //
  // So this door is narrowed to what Arabic actually uses to name a scholar in one word: the
  // NISBA, a definite word ending in yāʾ — «النووي»، «البخاري»، «القرطبي». «الجمهور»، «الكتاب»،
  // «المؤلف» and «سابقًا» are not that shape and do not reach a verdict from here at all. The
  // four Layer-1 lists are then consulted as REJECTORS, which they are not there, with and
  // without the article, because the lists are written both ways: «الحنابلة» is listed whole and
  // «كتاب» is listed bare. A madhhab nisba — «الشافعي»، «الحنبلي» — is on the collective list and
  // is refused here for that reason, conservatively and on purpose.
  if (!/^ال[\p{Script=Arabic}\p{M}]{2,}[ىي][\p{M}]*$/u.test(claimed)) return false;
  for (const form of [claimed, claimed.slice(2)]) {
    if (CAPTURE_COLLECTIVE_RE.test(form)) return false;
    if (CAPTURE_BOOK_OR_INSTITUTION_RE.test(form)) return false;
    if (CAPTURE_REVELATION_RE.test(form)) return false;
    if (CAPTURE_THEONYM_OR_PROPHET_RE.test(form) || CAPTURE_ALLAH_RE.test(form)) return false;
  }
  return true;
}

// A relative clause modifying the words in front of it is an ADJUNCT: Arabic lets it be deleted
// and what is left is the same sentence minus a modifier. That is the one fact
// removalBreaksSentence needs from here, and it is recorded ON the capture rather than
// re-derived there, so no other capture can reach the exemption it buys. A clause with nothing
// in front of it is not an adjunct — it is the subject — and it is not marked.
function relativeCreditAttribution(sentence, alName = false) {
  const match = RELATIVE_CREDIT_RE.exec(sentence);
  if (!match?.groups?.name) return null;
  const claimed = match.groups.name.trim();
  if (!claimed) return null;
  if (!layer1AcceptedClaimedAuthority(claimed)) return null;
  if (!relativeCreditNamesAPerson(claimed)) return null;
  if (!framePointsAtAPerson(match.groups.frame, claimed)) return null;
  if (frameNamesTheProphet(match.groups.frame)) return null; // never a removable credit
  // CC57 B2: the reading of before has passed its gates; where the caller asks it, «آل» and one word right after the name are the rest of the same name
  // (and only where the whole name passes every gate the short one passed, and the short one is not God's name: else the reading of before stands, letter for letter)
  const alTail = alName === true && !attributionNamesGod({ claimed }) ? CREDIT_AL_TAIL_RE.exec(sentence.slice(match.index + match[0].length)) : null;
  const whole = alTail ? claimed + alTail[0] : '';
  const tail = alTail && layer1AcceptedClaimedAuthority(whole) && relativeCreditNamesAPerson(whole)
    && framePointsAtAPerson(match.groups.frame + alTail[0], whole) && !frameNamesTheProphet(match.groups.frame + alTail[0]) ? alTail[0] : '';
  return {
    claimed: claimed + tail,
    start: match.index,
    end: match.index + match[0].length + tail.length,
    frame: match.groups.frame + tail,
    adjunct: sentence.slice(0, match.index).trim() !== '',
  };
}

// ── ORDER 53 item 2 (row 14) · THE VERBS THE SEVEN PATTERNS DO NOT READ ─────────────────────────────────
//
// MEASURED at d4872e8 through the real reviewer with an empty evidence bag: «وأفتى ابن باز بجواز ذلك»، «ونص ابن قدامة على جواز ذلك»، «ورجح ابن تيمية جواز ذلك»،
// «وهو اختيار ابن تيمية»، «وأفتى بذلك ابن باز» and «كما جاء في فتوى لابن باز أن ذلك جائز» reached the reader byte for byte: no pattern reads them as a credit, so a name
// nothing stands behind went out in the answer's own voice. The owner's rule (order 53): when nothing stands behind the name, the verb stays and the name becomes «بعض أهل العلم»;
// a name a card stands behind keeps its name (the judge below decides that, as it does for every other frame); and a vague «جاء في فتوى X أن …» takes the owner's formula «ومن أهل العلم من يرى أن …».
//
// THE LAST RESORT, LIKE `relativeCreditAttribution`: consulted only when the seven patterns, the registry fallback and the relative clause found nothing, so every sentence that gave a credit
// before gives the same one now. The name must read as a man (title, ابن/أبو/آل, the registry, or a nisba), is never a Companion or the Prophet ﷺ, and only the name is replaced.
const VC_WORD = '[\\p{Script=Arabic}][\\p{Script=Arabic}\\p{M}]*';
const VC_TITLES = '(?<title>(?:(?:فضيلة|سماحة)\\s+)?(?:(?:الشيخ|الإمام|العلامة|الدكتور|الحافظ)\\s+)?)';
const VC_NAME = '(?<name>' + VC_WORD + '(?:\\s+' + VC_WORD + '){0,4}?)';
const VC_RULING = '(?:جواز|وجوب|حرمة|تحريم|منع|استحباب|كراهة|عدم)(?![\\p{Script=Arabic}\\p{M}])';
const VC_LEFT = '(?<![\\p{Script=Arabic}\\p{M}])(?:[وف])?';
const VC_END = '(?=\\s*(?:[،؛:.؟!]|$)|\\s+(?:رحمه|رحمهم|رضي)(?![\\p{Script=Arabic}\\p{M}]))';
const VERB_CREDIT_RES = Object.freeze([
  new RegExp(VC_LEFT + '(?<frame>أفتى\\s+' + VC_TITLES + VC_NAME + ')\\s+(?=ب' + VC_RULING + ')', 'u'),
  new RegExp(VC_LEFT + '(?<frame>نص\\s+' + VC_TITLES + VC_NAME + ')\\s+(?=على\\s)', 'u'),
  new RegExp(VC_LEFT + '(?<frame>رجح\\s+' + VC_TITLES + VC_NAME + ')\\s+(?=(?:' + VC_RULING + '|(?:أن|أنه|القول)(?![\\p{Script=Arabic}\\p{M}])))', 'u'),
  new RegExp(VC_LEFT + '(?<frame>(?:هو|هذا)\\s+اختيار\\s+' + VC_TITLES + VC_NAME + ')' + VC_END, 'u'),
  new RegExp(VC_LEFT + '(?<frame>أفتى\\s+بذلك\\s+' + VC_TITLES + VC_NAME + ')' + VC_END, 'u'),
]);
// «كما جاء في فتوى لابن باز أن …» / «جاء في فتوى ابن باز: …» — the frame (not just the name) is the vague credit; it takes the owner's formula.
const VAGUE_FATWA_RE = new RegExp('(?<![\\p{Script=Arabic}\\p{M}])(?<lead>(?:[وف])?(?:كما\\s+)?)(?<frame>جاء\\s+في\\s+فتوى\\s+(?:ل\\p{M}*)?' + VC_TITLES + VC_NAME + ')(?=\\s+(?:أن|أنه|بأن)(?![\\p{Script=Arabic}\\p{M}]))', 'u');

function verbCreditAttribution(sentence, vagueOnly = false) {
  const text = String(sentence ?? '');
  const candidates = [];
  for (const re of vagueOnly ? [] : VERB_CREDIT_RES) {
    const match = re.exec(text);
    if (match?.groups?.name) candidates.push({ match, vague: false });
  }
  const vague = VAGUE_FATWA_RE.exec(text);
  if (vague?.groups?.name) candidates.push({ match: vague, vague: true });
  candidates.sort((a, b) => a.match.index - b.match.index);
  for (const { match, vague: isVague } of candidates) {
    const claimed = match.groups.name.trim();
    if (!claimed) continue;
    if (!layer1AcceptedClaimedAuthority(claimed)) continue;
    if (!relativeCreditNamesAPerson(claimed) && !PERSON_TITLE_RE.test(match.groups.frame + ' ')) continue;
    if (framePointsAtAPerson(match.groups.frame, claimed) === false) continue;
    if (frameNamesTheProphet(match.groups.frame)) continue;
    if (frameNamesNoSpeaker(claimed) || namesNoOne(claimed)) continue;
    if (isCompanionName(claimed) || /رضي\s+الله\s+عن/u.test(claimed.replace(ARABIC_DIACRITICS, ''))) continue;
    const frameAt = text.indexOf(match.groups.frame, match.index);
    if (frameAt < 0) continue;
    // the title goes with the name (a title left behind would read «ورجح الشيخ بعض أهل العلم»)
    const titled = (match.groups.title || '') + match.groups.name;
    const nameAt = frameAt + match.groups.frame.lastIndexOf(titled);
    const nameEnd = nameAt + titled.length;
    // a Companion's prayer right after the name makes him a Companion, whatever his name looks like
    if (COMPANION_PRAYER_RE.test(text.slice(nameEnd).replace(ARABIC_DIACRITICS, ''))) continue;
    const honorific = NAME_HONORIFIC_TAIL.exec(text.slice(nameEnd));
    const speakerEnd = nameEnd + (honorific ? honorific[0].length : 0);
    const out = {
      claimed,
      start: isVague ? match.index + match.groups.lead.length : match.index,
      end: frameAt + match.groups.frame.length,
      frame: match.groups.frame,
      speakerEnd,
      verbCredit: true,
    };
    if (isVague) out.vagueFatwa = { from: match.index, to: speakerEnd, formula: (/^ف/u.test(match.groups.lead) ? 'ف' : 'و') + 'من أهل العلم من يرى' };
    else out.nameOnly = { start: nameAt, end: speakerEnd };
    return out;
  }
  return null;
}

// ── THE PROPHET, PEACE BE UPON HIM, IS NOT A SCHOLAR CREDIT (M1 night 2, task 1) ──
//
// MEASURED 2026-09-02: «أن النبي صلى الله عليه وسلم قال: «إنما الأعمال بالنيات»» was captured by the
// name-first pattern as a credit to a scholar named «أن النبي صلى الله عليه وسلم», no evidence in the
// bag licensed him, and the ascription was cut — the reader received the matn alone, stamped as the
// machine's own understanding. That is a false statement about revealed text.
//
// A frame that names the Prophet is therefore never a removable credit: the pattern loop skips it
// exactly as it skips an adverbial «عند الوضوء», and the sentence is carried whole. It is NOT routed
// to the marked branch either — that branch stamps the same «فهمٌ لا نصٌّ منقول» on the sentence,
// which is the very claim this rule exists to prevent. A scholar's credit in the same sentence
// («وقال ابن باز: إن النبي ﷺ قال…») is still judged: only the frame that names him is exempt.
// The spellings are matched as whole words after the diacritics are stripped, with the joined
// particles و/ف/ب/ك allowed in front. Whether the sentence then carries an answer-level notice
// belongs to the takhrij contract, which this rule does not touch.
const PROPHET_FRAME_RE = /(?<![\p{Script=Arabic}\p{M}])(?:[وفبك])?(?:النبي|الرسول|رسول\s+الله|محمد\s+صلى\s+الله\s+عليه\s+وسلم|صلى\s+الله\s+عليه\s+وسلم|عليه\s+الصلاة\s+والسلام|صلعم|ﷺ)(?![\p{Script=Arabic}\p{M}])/u;

// ── ١١١ FOURTH ORDER [r36] · A FRAME THAT NAMES NO SPEAKER IS NOT A CREDIT ───────────────
//
// MEASURED (EZIK-111-BATTERY-MEASURE-REPORT-2026-09-21, rows د and و, both replayed on this file
// letter for letter): the pattern above captures whatever stands between «قال» and the colon as
// the «name», and two of the Prophet's ﷺ sayings were handed to a general speaker:
//
//   «وقال لعائشةَ رضي الله عنها لمّا حاضت: «افعلي…»»   captured «لعائشةَ رضي الله عنها لمّا حاضت»
//                                                          → «وجاء في الأثر:»   (she is SPOKEN TO)
//   «…استأذن النبيَّ ﷺ … فأبى، فلما أكثرَ عليه قال: "…"»   captured «لما أكثرَ عليه»
//                                                          → «وقال بعض أهل العلم:»  (it is HIS word)
//
// THE SPEAKER IS READ OFF THE TEXT. The subject of «قال» is the name after it — and a word opening
// on «لـ» there is the person ADDRESSED («لعائشة»، «لمعاذ»، «لها»), a clause opening on «لمّا» /
// «حين» / «إذا» is WHEN it was said, and a pronoun («عليه») is a person already named. In each the
// frame names nobody: its speaker is whoever the sentence before named — in both witnesses the
// Prophet ﷺ — or nobody this reviewer can tell. Either way nothing is to be generalised and
// nothing added: the frame stays exactly as the model wrote it, as a frame naming the Prophet ﷺ
// already does one line below. «عزك لا يخمّن».
//
// Names that begin with «ل» are not addressees; the four that do are listed, and no other.
const SPEAKERLESS_OPENERS = new Set(['لما', 'حين', 'حينما', 'عندما', 'اذ', 'إذ', 'اذا', 'إذا', 'بعدما',
  'ثم', 'عليه', 'عليها', 'عليهم']);
const NAMES_OPENING_ON_LAM = new Set(['لقمان', 'ليث', 'لبيد', 'لوط']);
// AND A NAME AFTER THE ADDRESSEE IS STILL THE SPEAKER: «قال له ابن مسعود:» is Ibn Masʿūd speaking
// (guards/name-form-match-guard.cjs B3). So the frame names nobody only where nothing after the
// opening word is a name — the prayer on the addressee, and a clause of when it was said, are not.
const PRAYER_WORDS_RE = /رضي\s+الله\s+عن(?:هما|هم|ها|ه)(?![\p{Script=Arabic}])/gu;
function isAddressee(word) {
  return /^ل\p{Script=Arabic}/u.test(word) && !NAMES_OPENING_ON_LAM.has(word);
}
function frameNamesNoSpeaker(claimed) {
  const words = String(claimed ?? '').replace(ARABIC_DIACRITICS, '').trim().split(/\s+/u).filter(Boolean);
  const bare = (words[0] || '').replace(/^[وف](?=ل|حين|عند|إذ|اذ|ثم)/u, '');
  if (!SPEAKERLESS_OPENERS.has(bare) && !isAddressee(bare)) return false;
  // What follows the opening word, up to the next clause of the same kind, with the prayer out.
  const rest = [];
  for (const word of words.slice(1)) {
    if (SPEAKERLESS_OPENERS.has(word.replace(/^[وف]/u, '')) || isAddressee(word)) break;
    rest.push(word);
  }
  const named = rest.join(' ').replace(PRAYER_WORDS_RE, ' ').trim();
  return !named || !capturedSpanContainsHumanName(named);
}

function frameNamesTheProphet(frame) {
  return PROPHET_FRAME_RE.test(String(frame ?? '').replace(ARABIC_DIACRITICS, ''));
}

// ── ١١١ FIFTH ORDER [r44] · THE REVIEWER TOUCHES THE SPEAKER'S NAME AND NOTHING ELSE ─────────
//
// MEASURED on the preview at 6119411 (21:13:31Z, «هل يجوز العمل بالحديث الضعيف في فضائل الأعمال؟»):
//
//   in   «ذهب طائفةٌ من أهل العلم إلى أنّه يجوزُ ذكرُ الحديث الضعيف في الترغيب…»
//   out  «وذهب بعض أهل العلم إلى الحديث الضعيف في الترغيب…»
//
// The name-first pattern read «ذكرُ» (a noun: «mentioning») as a verb of saying, so everything in
// front of it — «ذهب طائفةٌ من أهل العلم إلى أنّه يجوزُ» — became a «name», and generalising that
// «name» ate «أنّه يجوزُ ذكرُ»: the ruling itself. Three rules, each its own line:
//
// (2) A SPEAKER WHO NAMES NOBODY IS NOT A CREDIT. «أهل العلم»، «العلماء»، «الفقهاء»، «المحدّثون»
//     and «الجمهور», under any quantifier, name no one whose source could be asked for, so a
//     capture that holds one of them and no human name is not an attribution and is not touched.
//     «جمهور العلماء» is never turned into «بعض أهل العلم»: that would change the ruling's weight.
//     The schools («الحنفية»…) are not on this list: they keep exactly what they had (item 30).
const NAMELESS_SCHOLARS_RE = /(?<![\p{Script=Arabic}])(?:[وفبلك])?(?:أهل\s+العلم|العلماء|علماء|الفقهاء|فقهاء|المحدثون|المحدثين|محدثون|محدثين|الجمهور|جمهور)(?![\p{Script=Arabic}])/u;
function namesNoOne(claimed) {
  const plain = plainCapturedName(claimed);
  return NAMELESS_SCHOLARS_RE.test(plain) && !capturedSpanContainsHumanName(plain);
}

// (1) THE GENERALISATION REPLACES THE NAME — the name and what hangs on it, a title or a prayer —
//     and every byte after it stays: the preposition, «أنّ/أنّه», the adverb, the ruling, the
//     quotation. So the name is walked word by word from behind the verb, and it ends at the first
//     word no name is made of. (3) That is also why a name followed by «عن ابن عباس…»، «في حديث
//     أبي هريرة…» or «بعد ذكر حديث…» is now SEEN: the name ends before the preposition, and the
//     prayer beyond it belongs to the one mentioned there, not to the speaker (r36).
const SPEAKER_STOP_WORDS = new Set([
  'عن', 'على', 'إلى', 'الى', 'في', 'من', 'مع', 'عند', 'لدى', 'بعد', 'قبل', 'حين', 'حينما', 'لما',
  'عندما', 'إذ', 'اذ', 'إذا', 'اذا', 'ثم', 'حول', 'عقب', 'أثناء', 'خلال', 'بين', 'دون', 'منذ',
  'أن', 'إن', 'أنه', 'أنها', 'أنهم', 'أنهما', 'إنه', 'إنها', 'بأن', 'بأنه', 'لأن', 'كأن', 'كما',
  'لا', 'لم', 'لن', 'ليس', 'قد', 'هذا', 'هذه', 'ذلك', 'تلك', 'هو', 'هي', 'هم', 'ما', 'مما',
  'يحرم', 'يجوز', 'يجب', 'يكره', 'يستحب', 'يصح', 'يبطل', 'يشرع', 'ينبغي',
  'قال', 'قالت', 'ذكر', 'أفتى', 'أجاب', 'يرى', 'تقول', 'يقول',
  'جواز', 'وجوب', 'حرمة', 'تحريم', 'منع', 'استحباب', 'كراهة',
]);
// The words that make a capture a CLAUSE rather than a man: a complementizer, «إلى» and a ruling.
const SPEAKER_CLAUSE_WORDS = new Set([
  'أن', 'إن', 'أنه', 'أنها', 'أنهم', 'أنهما', 'إنه', 'إنها', 'بأن', 'بأنه', 'إلى', 'الى',
  'لا', 'لم', 'لن', 'ليس', 'يحرم', 'يجوز', 'يجب', 'يكره', 'يستحب', 'يصح', 'يبطل', 'يشرع', 'ينبغي',
  'جواز', 'وجوب', 'حرمة', 'تحريم', 'منع', 'استحباب', 'كراهة',
]);
const SPEAKER_HONORIFIC_START_RE = /^(?:[وف])?(?:رحمه|رحمهم|رحمهما|رحمها|رضي|حفظه|عفا|غفر|نفع|عليه)$/u;
function speakerStopWord(bare) {
  if (!bare) return true;
  const word = bare.replace(/^[وف](?=[\p{Script=Arabic}]{2,})/u, '');
  if (SPEAKER_STOP_WORDS.has(bare) || SPEAKER_STOP_WORDS.has(word)) return true;
  if (/^ب(?:جواز|وجوب|حرمة|تحريم|منع|استحباب|كراهة)/u.test(word)) return true;
  if (SPEAKER_HONORIFIC_START_RE.test(bare)) return true;
  return isAddressee(bare);
}
function capturedIsAClause(claimed) {
  return plainCapturedName(claimed).split(/\s+/u)
    .some((word) => SPEAKER_CLAUSE_WORDS.has(word) || SPEAKER_CLAUSE_WORDS.has(word.replace(/^[وف]/u, '')));
}
const SPEAKER_FIRST_RE = /^(?:[وف])?(?<verb>قال|قالت|يرى|ذهب|ذكر|أفتى|أجاب|قرر|تقول)\p{M}*\s+(?:(?:فضيلة|سماحة)\s+)?(?:(?:الشيخ|الإمام|العلامة|الدكتور|الحافظ)\s+)?/u;
/** A verb-first frame at `from`: where the name begins, where it ends, and where the speaker ends. */
function speakerNameAt(sentence, from) {
  const text = String(sentence ?? '');
  const head = SPEAKER_FIRST_RE.exec(text.slice(from));
  if (!head) return null;
  const nameStart = from + head[0].length;
  let nameEnd = nameStart;
  let words = 0;
  const WORD_RE = /\S+/gu;
  WORD_RE.lastIndex = nameStart;
  for (let m = WORD_RE.exec(text); m && words < 6; m = WORD_RE.exec(text)) {
    const raw = m[0];
    const core = raw.replace(/[:،؛.!؟,]+$/u, '');
    const bare = core.replace(ARABIC_DIACRITICS, '');
    if (!/^[\p{Script=Arabic}]+$/u.test(bare) || speakerStopWord(bare)) break;
    nameEnd = m.index + core.length;
    words += 1;
    if (core !== raw) break;
  }
  if (!words) return null;
  const honorific = NAME_HONORIFIC_TAIL.exec(text.slice(nameEnd));
  // A prayer written after the colon is still the name's («قال فلان: ورحمه الله، …»): it goes with
  // the name, and the colon stays the formula's own.
  const afterColon = honorific ? null : SPEAKER_PRAYER_AFTER_COLON_RE.exec(text.slice(nameEnd));
  return {
    verb: head.groups.verb,
    nameStart,
    nameEnd,
    speakerEnd: nameEnd + (honorific ? honorific[0].length : afterColon ? afterColon[0].length : 0),
    colonInside: Boolean(afterColon),
    claimed: text.slice(nameStart, nameEnd),
  };
}
// FOLLOWUP 49 item 1 (the owner's decision 5): the prayers that follow a name, as ONE closed list (the three that were read before, and the three the owner added), each with «تعالى» if it
// follows. A name that is generalised takes its prayer with it; a name that stays keeps its own. «عليه السلام» is read beside the name (NAME_HONORIFIC_TAIL) but is not on this list.
const SPEAKER_PRAYER_SRC = String.raw`رحمه(?:م|ما|ا)?\s+الله|رضي\s+الله\s+عن(?:هما|هم|ها|ه)|حفظه\s+الله|عفا\s+الله\s+عنه|غفر\s+الله\s+له|نفع\s+الله\s+به`;
const SPEAKER_PRAYER_AFTER_COLON_RE = new RegExp(String.raw`^\s*:\s*(?:[وف])?(?:${SPEAKER_PRAYER_SRC})(?:\s+تعالى)?\s*[،,]?`, 'u');
// the same list as the END of a span the reviewer has decided to generalise: the sacred-text check lets go of exactly this and nothing else. A prayer that is not the last thing in the
// span («رحمه الله ورفع درجته») is not on the list, so that sentence is left as the model wrote it, exactly as before.
const SPEAKER_PRAYER_TAIL_RE = new RegExp(String.raw`\s*(?::\s*)?(?:[وف])?(?:${SPEAKER_PRAYER_SRC})(?:\s+تعالى)?\s*[،,]?$`, 'u');
// A preposition after the name that opens a SOURCE — «في المغني»، «في كتابه»، «في الفتاوى» — is
// part of the credit, not of what follows it: leaving it behind a general speaker would credit a
// book with a sentence no source stands under. So that credit keeps its whole span, as before.
const SPEAKER_SOURCE_ADJUNCT_RE = /^\s*(?:[وف])?(?:في|من)\s+(?:كتاب|كتابه|كتبه|مصنفه|رسالة|رسالته|فتوى|فتاوى|الفتاوى|فتاواه|مجموع|تفسير|تفسيره|شرح|شرحه|المغني|الفتح|صحيح|صحيحه|سنن|مسند|موقع|موقعه|برنامج|درس|دروسه|محاضرة|مقال)(?![\p{Script=Arabic}\p{M}])/u;
function adjunctClaimsSource(text) {
  const plain = String(text ?? '').replace(ARABIC_DIACRITICS, '');
  return SPEAKER_SOURCE_ADJUNCT_RE.test(plain) || capturedSpanClaimsSource(plain.replace(/^[\s:،؛]+/u, '').split(/[:«"]/u)[0]);
}
// (3) The verb-first credit the seven patterns never saw: the name is followed by a preposition or
// an adverb, not by the colon. Reached only when every pattern returned nothing. The name must read
// as a man by the tests this file already owns, and the frame must not name the Prophet ﷺ.
const SPEAKER_VERB_AT_RE = /(?<![\p{Script=Arabic}\p{M}])(?:[وف])?(?:قال|قالت|يرى|ذهب)\p{M}*\s/gu;
const SPEAKER_ADJUNCT_NEXT_RE = /^\s+(?:[وف])?(?:عن|في|بعد|قبل|على|عند|حين|لما|عندما|إلى|الى|ل[\p{Script=Arabic}])/u;
function speakerBeforeAdjunct(sentence) {
  const text = String(sentence ?? '');
  SPEAKER_VERB_AT_RE.lastIndex = 0;
  for (let m = SPEAKER_VERB_AT_RE.exec(text); m; m = SPEAKER_VERB_AT_RE.exec(text)) {
    const at = speakerNameAt(text, m.index);
    if (!at) continue;
    const claimed = at.claimed.trim();
    const next = text.slice(at.speakerEnd).replace(ARABIC_DIACRITICS, '');
    if (!SPEAKER_ADJUNCT_NEXT_RE.test(next) || adjunctClaimsSource(next)) continue;
    if (at.verb === 'ذهب' && !DHAHABA_TO_A_SCHOOL_RE.test(next)) continue; // [h53] — he walked
    if (!capturedSpanContainsHumanName(plainCapturedName(claimed))) continue;
    if (!layer1AcceptedClaimedAuthority(claimed) || namesNoOne(claimed)) continue;
    const frame = text.slice(m.index, at.nameEnd).replace(/^[وف](?=قال|يرى|ذهب)/u, '');
    if (frameNamesTheProphet(frame) || frameNamesNoSpeaker(claimed)) continue;
    return { claimed, start: m.index, end: at.speakerEnd, frame, speakerEnd: at.speakerEnd, trimmed: true };
  }
  return null;
}

// (4) A FRAME THAT NAMES NOBODY — «وقال:»، «ثم قال:»، «فقال لها:». r36 left every one of them
// alone. That stands where the Prophet ﷺ is mentioned in its sentence or the one before it, by any
// word: doubt keeps, it does not generalise. Otherwise a speaker NAMED just before — a man who can
// be the subject of «قال», not one reached through a preposition — is a named speaker, and the
// owner's decision generalises him: a Companion «وجاء في الأثر:», a scholar «بعض أهل العلم» behind
// the verb, the verb and all after it as written. More than one such name, a narration in view
// («روى»، «أخرج»), or none at all: the frame stays exactly as the model wrote it. «عزك لا يخمّن».
const IMPLIED_SAYING_RE = /(?<![\p{Script=Arabic}\p{M}])(?<lead>(?:(?:ثم|كما)\s+)?)(?<verb>(?:[وف])?(?:قال|قالت))\p{M}*(?=[\s:])/gu;
const MENTION_PARTICLES = new Set(['ابن', 'أبو', 'أبي', 'أبا', 'أم', 'بنت']);
const MENTION_TITLES = new Set(['الشيخ', 'الإمام', 'العلامة', 'الحافظ']);
const MENTION_REACHED_THROUGH = new Set(['عن', 'على', 'إلى', 'الى', 'في', 'من', 'مع', 'عند', 'لدى',
  'بين', 'حديث', 'رواية', 'قول', 'كتاب', 'أثر']);
const NARRATION_IN_VIEW_RE = /(?<![\p{Script=Arabic}])(?:[وف])?(?:روى|رواه|يروي|أخرج|أخرجه|خرجه)(?![\p{Script=Arabic}])/u;
/** Every man named in `text`, outside its quotations: [{name, companion, through, start, end}]. */
function nameMentions(text) {
  const value = String(text ?? '');
  const quoted = [...value.matchAll(/«[^»]*»|"[^"]*"/gu)].map((m) => [m.index, m.index + m[0].length]);
  const words = [...value.matchAll(/[\p{Script=Arabic}\p{M}]+/gu)]
    .filter((m) => !quoted.some(([lo, hi]) => m.index >= lo && m.index < hi))
    .map((m) => ({ bare: m[0].replace(ARABIC_DIACRITICS, ''), start: m.index, end: m.index + m[0].length }))
    .filter((w) => w.bare);
  const at = (k) => (words[k] ? words[k].bare : '');
  const found = [];
  for (let i = 0; i < words.length; i += 1) {
    const proclitic = /^[وفلب](?=[\p{Script=Arabic}]{3,})/u.exec(at(i));
    let core = at(i);
    let start = words[i].start;
    if (proclitic && (MENTION_PARTICLES.has(core.slice(1)) || MENTION_TITLES.has(core.slice(1)) || core.slice(1) === 'شيخ'
      || /^عبد/u.test(core.slice(1)) || CAPTURE_MEASURED_HUMAN_TOKEN_RE.test(core.slice(1)))) {
      core = core.slice(1);
      start = words[i].start + 1;
    }
    let j = i;
    // A title opens the name it stands on: «الشيخ ابن باز»، «شيخ الإسلام ابن تيمية».
    if (core === 'شيخ' && at(i + 1) === 'الإسلام' && words[i + 2]) { j = i + 2; core = at(j); }
    else if (MENTION_TITLES.has(core) && words[i + 1]) { j = i + 1; core = at(j); }
    let name = null;
    let last = j;
    if (MENTION_PARTICLES.has(core) && words[j + 1]) {
      name = core + ' ' + at(j + 1);
      last = j + 1;
      while ((at(last + 1) === 'بن' || at(last + 1) === 'ابن') && words[last + 2]) {
        name += ' ' + at(last + 1) + ' ' + at(last + 2);
        last += 2;
      }
    } else if (core === 'عبد' && words[j + 1]) {
      name = core + ' ' + at(j + 1);
      last = j + 1;
    } else if (/^عبد[\p{Script=Arabic}]{2,}/u.test(core) || CAPTURE_MEASURED_HUMAN_TOKEN_RE.test(core) || (authorityRule(core) && !(j === i && commonWordAlias(core)))) { // BRAIN-A C3: a bare common word is no man
      name = core;
    }
    if (!name) continue;
    // «محمد بن صالح العثيمين»: a nasab, and the one nisba that may close it.
    while ((at(last + 1) === 'بن' || at(last + 1) === 'ابن') && words[last + 2]) {
      name += ' ' + at(last + 1) + ' ' + at(last + 2);
      last += 2;
    }
    if (name.includes(' بن ') && /^ال[\p{Script=Arabic}]{2,}$/u.test(at(last + 1))) {
      name += ' ' + at(last + 1);
      last += 1;
    }
    const before = at(i - 1).replace(/^[وف](?=[\p{Script=Arabic}]{2,})/u, '');
    const through = Boolean(proclitic && /^[لب]/u.test(proclitic[0]) && core !== at(i))
      || MENTION_REACHED_THROUGH.has(before);
    const companion = at(last + 1) === 'رضي' && at(last + 2) === 'الله';
    found.push({ name, companion, through, start, end: words[last].end });
    i = last;
  }
  return found;
}
/** Every man named in `text` who could be the subject of a verb. */
function subjectMentions(text) {
  // [h46] — «الله» in «رضي الله عنه» is no man's name, and no speaker is put in its place.
  return nameMentions(text).filter((item) => !item.through && !DIVINE_AUTHORITY_HEAD_RE.test(item.name));
}
function impliedSpeakerRewrite(part, previous, sources) {
  const text = String(part ?? '');
  const view = (value) => String(value ?? '').replace(ARABIC_DIACRITICS, '');
  if (PROPHET_FRAME_RE.test(view(text)) || (previous && PROPHET_FRAME_RE.test(view(previous)))) return null;
  if (NARRATION_IN_VIEW_RE.test(view(text)) || (previous && NARRATION_IN_VIEW_RE.test(view(previous)))) return null;
  IMPLIED_SAYING_RE.lastIndex = 0;
  for (let m = IMPLIED_SAYING_RE.exec(text); m; m = IMPLIED_SAYING_RE.exec(text)) {
    const verbAt = m.index + m.groups.lead.length;
    const verbEnd = m.index + m[0].length;
    // COMPREHENSIVE 8-د, row 66 (the owner: «إطارٌ بلا اسمٍ لا يُحشى فيه صنفٌ بعدَ «أنه قال»؛ الاسمُ بعدَ «عن» ليس فاعلًا»). MEASURED: «ونقل الخطيب البغدادي عن يحيى بن معين
    // أنه قال: …» gave «…أنه قال بعض أهل العلم: …» -- the verb is the hearsay of the man after «عن», so the man named before it is not its speaker, and no class
    // is put behind it. «أنه / أنها» right before «قال» makes the frame hearsay: it stays exactly as the model wrote it.
    if (/(?:^|\s)أن(?:ه|ها)\s*$/u.test(view(text.slice(0, m.index)))) continue;
    const colon = text.indexOf(':', verbEnd);
    if (colon < 0) continue;
    const between = text.slice(verbEnd, colon);
    if (between.length > 80 || /[«»".؟!]/u.test(between)) continue;
    if (between.trim() && !frameNamesNoSpeaker(between.trim())) continue;
    let named = subjectMentions(text.slice(0, m.index));
    // [h46] — a sentence that names its own speaker («وعن علي رضي الله عنه قال:») takes none from before.
    if (!named.length && previous && !nameMentions(text.slice(0, m.index)).length) named = subjectMentions(previous);
    const fromThisSentence = subjectMentions(text.slice(0, m.index)).length > 0; // ORDER 52 item 2: the name is in THIS sentence, not taken from the one before
    const names = [...new Set(named.map((item) => item.name))];
    if (names.length !== 1) return null;
    const companion = named.some((item) => item.companion);
    const claimed = names[0];
    // [h53] — a man a verb of narration governs is no speaker, and a Companion named without his prayer
    // is still a Companion: the frame stays as written.
    const told = (src) => subjectMentions(src).some((item) => item.name === claimed && narratesTheName(src.slice(0, item.start)));
    if (told(text.slice(0, m.index)) || (previous && told(previous)) || (!companion && isCompanionName(claimed))) return null;
    if (attributedEvidenceFor(text, { claimed, start: verbAt, end: verbEnd, frame: m[0] }, sources)) return null;
    if (companion) {
      if (between.trim()) return null; // «وجاء في الأثر لها:» is not Arabic, and «لها» may not be eaten
      const lead = m.groups.lead.trim();
      const said = lead === 'كما' ? 'جاء في الأثر' : lead ? 'جاء في الأثر' : 'وجاء في الأثر';
      return { text: text.slice(0, verbAt) + said + text.slice(verbEnd), claimed };
    }
    // ORDER 52 item 2 (the owner's decision): the frame is generalised whole when a QUOTATION stands between the man named in this sentence and the verb («وسئل الإمام أحمد عن معناه مع حديث «…» فقال:»). The name-first pattern cannot reach across the
    // guillemets, so this is the only route that sees the frame; it used to put the class behind the verb and leave the name where it was («… فقال بعض أهل العلم:» after «الإمام أحمد»). Here the NAME is replaced, as when nothing stands between.
    const last = named[named.length - 1];
    if (fromThisSentence && last && /«[^»]*»|"[^"]*"/u.test(text.slice(last.end, m.index))) {
      const honorific = NAME_HONORIFIC_TAIL.exec(text.slice(last.end));
      return { text: text.slice(0, last.start) + 'بعض أهل العلم' + text.slice(last.end + (honorific ? honorific[0].length : 0)), claimed };
    }
    return { text: text.slice(0, verbEnd) + ' بعض أهل العلم' + text.slice(verbEnd), claimed };
  }
  return null;
}

// ── ر٦ · لفظُ الجلالةِ ليسَ نسبةً تُنزَع ───────────────────────────────────
//
// MEASURED 2026-09-18 over the first 3,000 records of C:/EZIK-LIB/corpus/binbaz/binbaz.jsonl:
// 389 sentences left this reviewer carrying `removed-unsupported-attribution`, and in 21 of them
// the name that was cut out was «الله». The witness, as it was printed:
//
//   in  «… هو ما قاله الله سبحانه وتعالى في شأنهم حيث يقول سبحانه وتعالى: …»
//   out «… هو            سبحانه وتعالى في شأنهم حيث يقول سبحانه وتعالى: …»
//
// That is God's own speech cut out of the sentence as a credit no evidence licensed, and the
// reader sees the hole. Layer 1 does carry a sacred test — CAPTURE_ALLAH_RE — and it is not
// reached: rules A and B of capturedAttributionMayReachVerdict run FIRST and on purpose, and
// both admit these spans. `authorityRule('الله')` answers with a rule of its own, and «الله
// سبحانه في أهل الربا» reads as a source claim through the collective «أهل». Narrowing layer 1
// is not the repair either: a rejected capture falls through to `tagged-fiqh-understanding`,
// which stamps this machine's own understanding on آيةٍ محكمة — a different false statement.
//
// SO THE GATE IS AT THE VERDICT AND NOT AT THE CAPTURE. A unit whose claimed authority is the
// divine name leaves the attribution path whole: no strike, no mark, no tag, no demand for a
// source, no rewrite, and the unit is delivered byte for byte as it arrived. DIVINE_NAME_EXEMPT
// records that and claims nothing else — it is not a KEPT verdict, because nothing was weighed.
//
// THE LIST IS THE MEASUREMENT, AND R7 MEASURED MORE OF IT. R6 froze this list at «الله»
// because that was the one divine name that appeared as a `claimedAuthority` among the 389, and
// it wrote that a bare tasbīḥ with no name in front of it names nobody and is deliberately
// absent. THAT SECOND CLAUSE IS NOW REPEALED BY ORDER, not disagreed with: it was right on the
// day it was written, when the class was built out of the measurement alone. Measured again on
// the same 3,000 records at 9d252b6, five strikes that are still standing carry a claimed
// authority whose head is a bare tasbīḥ — «تعالى في سورة النساء»، «سبحانه في حق الملائكة»،
// «عز وجل في قصة موسى»، «تعالى في قصة السحرة مع موسى»، «تعالى في حق بعض المؤمنين وعدوهم» —
// and every one of them cuts «كما قال تعالى:» out of the reader's sentence and hands him the
// آية with no lead-in at all. The head names nobody but God; the hole on the screen is the very
// hole R6 closed. Two further units carry the same kind of head and were MARKED rather than
// struck; they leave the attribution path with the five.
//
// THE SECOND GROUP IS PREVENTION AND ITS MEASURED COUNT IS ZERO. «الرحمن»، «المولى»، «الباري»،
// «البارئ»، «الخالق»، «رب العالمين»، «ربنا»، «ربك» are the head of no claimed authority anywhere
// in the 3,000 records. They are here so that a live «قال الرحمن» or «قال المولى» is not struck
// tomorrow, and nothing may report them as a repair, because they repaired nothing. Bare «رب» is
// deliberately NOT among them: «رب العمل»، «رب الأسرة» and «رب البيت» are men.
//
// The test stays anchored at the HEAD of the capture, so «عبيدالله»، «رضي الله عنها»، «توجهوا
// إلى الله سبحانه فسألوه»، «عبد الرحمن بن عوف» and «سبحان الذي أسرى بعبده» are untouched by it,
// and «تعالوا» and «تعالت» fail on the letter that follows the stem. It tolerates diacritics
// between the letters the way the seventh attribution pattern above does, so «الله جلَّ وعلا في
// آل فرعون» is not a miss — and a name of more than one word now admits any run of whitespace
// between its words.
const DIVINE_AUTHORITY_NAMES = Object.freeze([
  'الله',
  // R7 · a bare tasbīḥ at the head — measured; five strikes fall
  'تعالى', 'سبحانه', 'عز وجل', 'جل جلاله', 'تبارك وتعالى', 'جل وعلا',
  // R7 · other divine names — prevention only; measured count zero
  'الرحمن', 'المولى', 'الباري', 'البارئ', 'الخالق', 'رب العالمين', 'ربنا', 'ربك',
]);
const DIVINE_AUTHORITY_HEAD_RE = new RegExp(
  '^(?:[وفبكل])?(?:'
    + DIVINE_AUTHORITY_NAMES
      .map((name) => name.split(/\s+/u).map((word) => Array.from(word).join('\\p{M}*') + '\\p{M}*').join('\\s+'))
      .join('|')
    + ')(?![\\p{Script=Arabic}\\p{M}])',
  'u',
);
const DIVINE_NAME_EXEMPT = 'exempt-divine-name';

/** Is the claimed authority God Himself? Then this was never a credit that could be withdrawn. */
function attributionNamesGod(attribution) {
  return DIVINE_AUTHORITY_HEAD_RE.test(String(attribution?.claimed ?? '').trim());
}

// ── ٠-ج · THE PRONOUN TAIL ───────────────────────────────────────────────────
//
// A CREDIT DOES NOT STAND ALONE. «وقال ابن قدامة إن اليسير من الماء المستعمل لا ينجس. ورجّح
// أيضًا أن الكثير لا ينجس إلا بالتغيّر.» — the second sentence names nobody. It carries its
// subject from the sentence in front of it, and when that sentence loses its name the tail does
// not lose anything: it silently re-reads onto whatever name is still standing above it.
//
// MEASURED on the six shapes of the 0-ج harness at 61ee960: six tails are orphaned by a strike,
// and in THREE of them the name left standing above is a name with a card and a live link under
// it — ابن عثيمين on binothaimeen.net, ابن باز on binbaz.org.sa. The reader is then handed a
// ruling of ابن قدامة's under ابن عثيمين's name, sourced, footnoted and false. That is worse
// than the disease: an unsupported credit merely stands unsupported, and the system already
// ships that case openly as `kept-unsupported-attribution-marked`.
//
// SO THE STRIKE IS WITHHELD, AND NOTHING IS CUT. The tail is NOT severed from the name it
// follows — cutting it would eat a piece of the reader's answer — and the credited sentence is
// delivered whole and marked. The verdict below says which of the two it was, because a reader
// of the ledger must be able to tell «this credit was checked and kept» from «this credit was
// checked and withheld for the sentence behind it».
//
// AND THE SCOPE IS THE MEASURED ONE AND NOT A CHARACTER WIDER. The abstention needs a carded
// name still visible above the tail. A tail orphaned with nothing above it, or with an
// unsupported name above it, inherits nothing that was not already unsupported, and it is left
// exactly as it is: three of the six, not six of the six.
//
// The verbs are the measured opening forms of a tail — a perfect verb in the third person
// singular with no subject after it — and they live here, in one list, so that adding one is
// one edit. Diacritics are tolerated between the letters the way the divine head above does it,
// and the letter that FOLLOWS the stem must not be Arabic, so «قالت» and «ذكروا» are not tails.
const PRONOUN_TAIL_VERBS = Object.freeze([
  'رجح', 'قال', 'ذكر', 'أضاف', 'زاد', 'نص', 'صرح', 'بين',
  'أفتى', 'علل', 'استدل', 'أجاب', 'اختار', 'قرر',
]);
const PRONOUN_TAIL_HEAD_RE = new RegExp(
  '^(?:[وف])?(?:'
    + PRONOUN_TAIL_VERBS.map((verb) => Array.from(verb).join('\\p{M}*') + '\\p{M}*').join('|')
    + ')(?![\\p{Script=Arabic}\\p{M}])',
  'u',
);
const PRONOUN_TAIL_KEPT = 'kept-attribution-pronoun-tail';
// The actions that leave a claimed name STANDING in the delivered text. The nearest of these
// above a tail is the name that tail will be read as naming. `removed-unsupported-attribution`
// is deliberately absent: it takes the name out, so it cannot be an antecedent of anything.
const PRONOUN_TAIL_NAME_VISIBLE = new Set([
  'kept-sourced-attribution',
  'kept-unsupported-attribution-marked',
  DIVINE_NAME_EXEMPT,
  PRONOUN_TAIL_KEPT,
]);

/** Does this unit open with a bare tail verb and name nobody of its own? */
function isBarePronounTail(part) {
  const value = String(part ?? '').trim();
  if (!value) return false;
  if (!PRONOUN_TAIL_HEAD_RE.test(value)) return false;
  return detectAttribution(value) === null;
}
// CC48 W (2026-12-28): two of this file's readers, asked by the before-writing release (lib/bw2-units.js namelessWithWords). Nothing here changes for either.
/** Does this unit open on a man's verb with nobody named, by the reader of the pronoun tail above? */
export const opensOnManVerb = (part) => isBarePronounTail(part);
/** Is this one word a word of the language that no captured name may be (CAPTURE_FRAGMENT_RE below: a preposition, a pronoun, a particle)? */
export const isNoNameWord = (word) => { const m = CAPTURE_FRAGMENT_RE.exec(String(word || '').trim()); return !!m && m[0] === String(word || '').trim(); };

/**
 * The name the reader would still see above the next sentence — and whether a card stands
 * under it. Only kept-sourced-attribution has one; a divine name, an unsupported name kept
 * and marked, and a name kept by this very rule all stop the search without being carded.
 */
function visibleAuthorityIsCarded(annotations) {
  for (let index = annotations.length - 1; index >= 0; index -= 1) {
    const item = annotations[index];
    if (!item || !item.claimedAuthority) continue;
    if (!PRONOUN_TAIL_NAME_VISIBLE.has(item.action)) continue;
    return item.action === 'kept-sourced-attribution';
  }
  return false;
}

/**
 * ٠-ج — would striking this credit hand the sentence behind it to a carded name?
 * Asked at the verdict and never at the capture: a capture that refused would drop the
 * sentence to «فهم الآلة» and lose the mark the reader is owed.
 */
function strikeWouldRehomePronounTail(nextPart, annotations) {
  return isBarePronounTail(nextPart) && visibleAuthorityIsCarded(annotations);
}

/** Cheap pre-read for the streaming scheduler only: does this unit carry a credit at all? */
function unitCarriesCredit(unit) {
  return Boolean(unit) && unit.kind !== 'card' && detectAttribution(String(unit.text ?? '')) !== null;
}

// ── LAYER 1 · REJECT ONLY A CERTAIN NON-AUTHORITY ────────────────────
//
// MEASURED 2026-09-08 on the frozen 3,000-record binbaz corpus: 1,238 of the
// 1,345 captured spans were not people. The two broad patterns at [6] and [1]
// owned 1,192 of them. That population was too broad for this layer: a capture
// can contain a real person's name and trailing prose, or can name a book,
// school, institution or collective that the existing attribution verdict must
// still examine. Layer 1 therefore rejects only certain sacred references and
// certain name-free fragments. It does not widen a pattern or form a verdict.
//
// ORDER IS THE CONTRACT. A human-name token anywhere in the captured span wins
// first, even when the regex swallowed leading prose, a book title, an isnad
// grade or a clause. A source claim wins second. Only then may the sacred and
// fragment tests reject the capture before any cut/mark/keep verdict exists.
const CAPTURE_WORD_LEFT = String.raw`(?<![\p{Script=Arabic}\p{M}])`;
const CAPTURE_WORD_RIGHT = String.raw`(?![\p{Script=Arabic}\p{M}])`;

function capturedWordPattern(words) {
  return new RegExp(
    CAPTURE_WORD_LEFT + '(?:[وفبك])?(?:' + words.map(escapeRegex).join('|') + ')'
      + CAPTURE_WORD_RIGHT,
    'u',
  );
}

const CAPTURE_PRAYER_TAIL_RE = /(?<![\p{Script=Arabic}\p{M}])(?:[وف])?(?:رحمه(?:م|ما|ا)?\s+الله(?:\s+تعالى)?|رضي\s+الله\s+عن(?:هما|هم|ها|ه)|حفظه\s+الله|عليه\s+السلام)(?![\p{Script=Arabic}\p{M}])/gu;
const CAPTURE_THEONYM_OR_PROPHET_RE = capturedWordPattern([
  'تعالى', 'سبحانه', 'عز وجل', 'جل وعلا', 'الرحمن', 'النبي', 'الرسول',
  'رسول الله', 'رسول', 'ﷺ', 'صلعم', 'المولى',
]);
const CAPTURE_ALLAH_RE = new RegExp(
  CAPTURE_WORD_LEFT + String.raw`(?:[وفبك])?(?<!عبد\s)(?<!عبد)الله` + CAPTURE_WORD_RIGHT,
  'u',
);
const CAPTURE_REVELATION_RE = capturedWordPattern([
  'القرآن', 'الحديث', 'السنة', 'الشرع', 'سورة', 'الآية', 'الوحي',
]);
const CAPTURE_COLLECTIVE_RE = capturedWordPattern([
  'العلماء', 'علماء', 'أهل', 'الفقهاء', 'الجمهور', 'جمهور', 'السلف',
  'الأئمة', 'الصحابة', 'التابعين', 'آخرون', 'بعضهم', 'بعض', 'جمع',
  'كثير', 'أكثر', 'المفسرين', 'المحدثين', 'المعتزلة', 'الخوارج',
  'الشيعة', 'الرافضة', 'الحنابلة', 'الحنفية', 'الأحناف', 'المالكية',
  'الشافعية', 'الظاهرية', 'المحققون', 'الناس', 'الملائكة', 'الدولة',
  'الشاعر', 'الجن', 'الكفار', 'المسلمون', 'النساء', 'الرجال',
  'الأكثرون', 'الأمراء', 'العرب', 'الصابرون', 'المنافقون', 'جماعة', 'جمهورهم', 'قوم',
  'الحنبلي', 'الحنبلية', 'الحنفي', 'المالكي', 'الشافعي', 'الظاهري',
]);
const CAPTURE_BOOK_OR_INSTITUTION_RE = capturedWordPattern([
  'كتاب', 'كتابه', 'صحيح مسلم', 'صحيح البخاري', 'الصحيح', 'الصحيحين', 'صحيحه',
  'سنن', 'مسند', 'مجموع',
  'فتاوى', 'الدولة', 'الجامعة', 'جامعة', 'الوزارة', 'وزارة', 'الهيئة',
  'هيئة', 'اللجنة', 'لجنة', 'المجمع', 'مجمع', 'المؤسسة', 'مؤسسة',
  'الموقع', 'موقع', 'المكتبة', 'مكتبة', 'المدرسة', 'مدرسة',
  'المحرر', 'المغني', 'الفتح', 'بردته', 'تفسيره', 'الأحاديث', 'الشرطة', 'أسئلة وأجوبة', 'مفتي عام',
]);
const CAPTURE_EXPLICIT_COMPILATION_RE = capturedWordPattern([
  'صحيح مسلم', 'صحيح البخاري', 'الصحيحين', 'سنن', 'مسند',
  'البخاري', 'مسلم', 'الترمذي', 'أبي داود', 'الطبراني',
]);
const CAPTURE_FRAGMENT_RE = capturedWordPattern([
  'قد', 'ثم', 'أو', 'أم', 'بل', 'لكن', 'لكنه', 'إذ', 'إذا', 'إن', 'أن',
  'أنه', 'أنها', 'أنهم', 'أنا', 'أنت', 'نحن', 'ما', 'من', 'مَن', 'لا',
  'لم', 'لن', 'ليس', 'نعم', 'حتى', 'كي', 'لكي', 'لعل', 'كأن', 'هل',
  'أي', 'هذا', 'هذه', 'ذلك', 'تلك', 'هؤلاء', 'الذي', 'التي', 'الذين',
  'هو', 'هي', 'هم', 'هن', 'كما', 'مثل', 'مثلما', 'هكذا', 'لو', 'حيث',
  'أما', 'بينما', 'حين', 'لما', 'قبل', 'بعد', 'الآن', 'أيضا', 'كذلك',
  'إلخ', 'إنما', 'في', 'على', 'عن', 'إلى', 'مع', 'لدى', 'عند', 'منذ',
  'نحو', 'حول', 'بين', 'دون', 'سوى', 'غير', 'خلال', 'عبر', 'له', 'لها',
  'لهم', 'لهن', 'لك', 'لكم', 'لي', 'لنا', 'لهذا', 'به', 'بها', 'بهم',
  'بذلك', 'فيه', 'فيها', 'فيهم', 'منه', 'منها', 'منهم', 'عنه', 'عنها',
  'عنهم', 'عليه', 'عليها', 'عليهم', 'إليه', 'إليها', 'إليهم', 'معه',
  'معها', 'لأن', 'لأنه', 'لأنها', 'أمك', 'أباك', 'أبوك', 'قال', 'قالت',
  'قالوا', 'يقول', 'تقول', 'ذكر', 'ذكرت', 'أفتى', 'أجاب', 'روى', 'رواه',
  'سئل', 'سأله', 'سمعت', 'جاء', 'جاءه', 'ثبت', 'صح', 'أجمع', 'استدل',
  'خرج', 'أخرج', 'نقل', 'فسر', 'سمع', 'رأى', 'يرى', 'ذهب', 'كان',
  'كانت', 'يعيد', 'قاموا', 'اشترى', 'اشتريت', 'خلعتها', 'أضرب',
  'ألقتهما', 'اغتبته', 'تعطه', 'يجوز', 'يحرم', 'يجب',
]);
// The conservative word clauses above left 219 captures for hand adjudication.
// This exact set records the certain non-authority residuals from that audit.
// Some entries contain a person or a source and are deliberately rescued by the
// two ordered allow rules before this set is consulted. Exactness remains
// deliberate: generalizing morphology would turn real one-word people such as
// «بسر» and «جابر» into false drops.
const CAPTURE_MEASURED_NON_NAME = new Set([
  'ابن القيم وغيره',
  'ابن مفلح إسناده صحيح',
  'أحد',
  'أحدهم',
  'احلق لحيتك',
  'اعلم',
  'إلا حقا',
  'الآخرة',
  'الأكثرون',
  'الأمراء',
  'الأمير',
  'الأولى',
  'التزويج بالنصرانية',
  'التسمية باللسان',
  'الثالث',
  'الثاني',
  'الخبيث',
  'الداعي',
  'الرجل',
  'الركوعات الثلاث',
  'السلاميات',
  'الشارح لهذه العقيدة',
  'الشرطة',
  'الشيخ',
  'الصابرون',
  'العرب',
  'الفاعل',
  'اللهم اشهد',
  'المحاضر',
  'المنافقون',
  'المنقوط',
  'الموت',
  'الهجرة',
  'الولي للزوج',
  'امرأة سألته',
  'أمه',
  'إنسان',
  'انظروا ماذا',
  'إنك إمام عامة',
  'إنه',
  'أولا',
  'إياكم ومحدثات الأمور',
  'باللسان',
  'بجوازه',
  'بسند صحيح',
  'بعدم صحته',
  'بعضها',
  'بقتله',
  'بقوله',
  'بقولهم',
  'بكشف الحجاب',
  'بمعناه',
  'بوجوبها',
  'تكلم كلاما مدري ويش',
  'جماعة',
  'جمهورهم',
  'حسنات المبتدع',
  'حلق اللحى',
  'خاصمني',
  'خلعتك',
  'دخل الجنة',
  'زوجة صاحب البيت',
  'سماحته',
  'سماحته بقوله',
  'سواء',
  'شيئا',
  'ضمن أسئلة وأجوبة',
  'طبقات المكلفين',
  'ظاهر',
  'عورتها',
  'فالحمد لله',
  'فعالك',
  'فلان كذا',
  'قائد المسلمين',
  'قائل',
  'قاتله',
  'قوم',
  'كذا',
  'كلمة عظيمة',
  'لابنه',
  'لأهله',
  'لأوليائها خطبني فلان',
  'لحيته كالثغامة بياضا',
  'لرجل',
  'لزوجته',
  'لصاحب المنكر',
  'لعله غلط',
  'لعن المصورين',
  'للحفار',
  'للزوج',
  'للمريض',
  'لله',
  'لمن أقام وطول الإقامة أخلد',
  'معتزل',
  'مفتي عام المملكة العربية السعودية',
  'ناصحا',
  'نذر لله علي',
  'وأطاع الأمر دخل الجنة',
  'والمعازف',
  'وأنثى',
  'ي صحيح مسلم',
]);
const CAPTURE_NAME_CONSTRUCTION_RE = /(?:^|\s)(?:[وفبكل])?(?:ابن|بن|بنت|أبو|أبي|أبا|آل)\s+[\p{Script=Arabic}\p{M}]|(?:^|\s)(?:تقي|ناصر|شمس|نور|صلاح|زين|محيي|علاء|فخر|جلال|بدر|صدر|ركن|مجد|عز|شيخ)\s+(?:الدين|الإسلام)(?:\s|$)/u;
const CAPTURE_ABD_NAME_RE = /(?:^|\s)(?:[وفبكل])?عبد(?:(?=[\p{Script=Arabic}\p{M}])|\s+(?!(?:من|ما|هذا|هذه|ذلك|تلك)(?:\s|$))[\p{Script=Arabic}\p{M}]+)/u;
const CAPTURE_PERSON_TITLE_WITH_NAME_RE = /(?<![\p{Script=Arabic}\p{M}])(?:الشيخ|الإمام|العلامة|الدكتور|الحافظ|الفقيه|المفتي)\s+[\p{Script=Arabic}\p{M}]+/u;
const CAPTURE_MEASURED_HUMAN_TOKEN_RE = new RegExp(
  CAPTURE_WORD_LEFT + '(?:[وفبكل])?(?:' + [
    'إبراهيم', 'أسماء', 'أحمد', 'البخاري', 'البوصيري', 'البيهقي', 'الترمذي', 'الجصاص',
    'الشهرستاني', 'النعمان', 'الخطابي', 'الزبير', 'الوليد', 'الحسن', 'القاسم', 'سلمة', 'سليم', 'حبيبة', 'عائشة', 'عباس',
    'عمر', 'عطية', 'علي', 'مالك', 'مسلم', 'معاذ', 'موسى', 'وائل', 'زيد', 'سهل', 'جابر', 'بسر', 'بشير', 'بريدة', 'جندب', 'طلحة', 'سعيد',
    'قحافة', 'كبشة', 'هند', 'عتبة', 'مفلح', 'قدامة', 'داود', 'الهياج', 'الحصيب', 'خالد', 'عبدالله', 'عبيدالله', 'عبدالعزيز', 'محمد',
  ].map(escapeRegex).join('|') + ')' + CAPTURE_WORD_RIGHT,
  'u',
);

function plainCapturedName(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .replace(ARABIC_DIACRITICS, '')
    .replace(CAPTURE_PRAYER_TAIL_RE, ' ')
    .trim()
    .replace(/\s+/gu, ' ');
}

function capturedKunya(value) {
  const words = String(value ?? '').split(/\s+/u);
  return words.some((word, index) => {
    if (!/^(?:[وفبكل])?أم$/u.test(word) || !words[index + 1]) return false;
    const next = words[index + 1];
    return !CAPTURE_FRAGMENT_RE.test(next)
      && !CAPTURE_THEONYM_OR_PROPHET_RE.test(next)
      && !CAPTURE_ALLAH_RE.test(next)
      && !CAPTURE_REVELATION_RE.test(next)
      && !CAPTURE_COLLECTIVE_RE.test(next)
      && !CAPTURE_BOOK_OR_INSTITUTION_RE.test(next);
  });
}

function capturedSpanContainsHumanName(value) {
  return Boolean(authorityRule(value))
    || CAPTURE_NAME_CONSTRUCTION_RE.test(value)
    || CAPTURE_ABD_NAME_RE.test(value)
    || CAPTURE_PERSON_TITLE_WITH_NAME_RE.test(value)
    || capturedKunya(value)
    || CAPTURE_MEASURED_HUMAN_TOKEN_RE.test(value);
}

function capturedSpanClaimsSource(value) {
  const collective = CAPTURE_COLLECTIVE_RE.test(value);
  const source = CAPTURE_BOOK_OR_INSTITUTION_RE.test(value);
  if (!collective && !source) return false;
  const sacredReference = CAPTURE_THEONYM_OR_PROPHET_RE.test(value)
    || CAPTURE_ALLAH_RE.test(value)
    || CAPTURE_REVELATION_RE.test(value);
  return collective || !sacredReference || CAPTURE_EXPLICIT_COMPILATION_RE.test(value);
}

function capturedAttributionMayReachVerdict(value) {
  const claimed = plainCapturedName(value);
  if (!claimed) return false;
  // Rule A: a real name anywhere in an over-wide span is never swallowed by this layer.
  if (capturedSpanContainsHumanName(claimed)) return true;
  // Rule B: books, compilations, institutions, schools and collectives retain main's verdict path.
  if (capturedSpanClaimsSource(claimed)) return true;
  // Rule C: only sacred references and certain name-free fragments are rejected.
  if (CAPTURE_THEONYM_OR_PROPHET_RE.test(claimed) || CAPTURE_ALLAH_RE.test(claimed)) return false;
  if (CAPTURE_REVELATION_RE.test(claimed)) return false;
  if (CAPTURE_MEASURED_NON_NAME.has(claimed)) return false;
  if (CAPTURE_FRAGMENT_RE.test(claimed)) return false;
  return true;
}

// A rejection belongs to this candidate, not to the sentence. Keeping the gate's
// null result inside this helper lets the finite pattern loop advance exactly once
// to its next entry; only exhaustion of that loop means the sentence has no capture.
function layer1AcceptedClaimedAuthority(claimed) {
  if (!capturedAttributionMayReachVerdict(claimed)) return null;
  return claimed;
}

// [r44] (1) — where the SPEAKER of a matched credit ends. A verb-first frame ends at its name and
// the prayer or title on it, whatever the pattern swallowed after that; a name-first frame ends at
// its verb. A name-first capture that holds a clause — a complementizer, «إلى», a ruling — is not
// a speaker at all, and is passed over exactly as a capture layer 1 refuses.
// ── [h53] · فعلُ الحكايةِ ليس إطارَ نسبة، والصحابيُّ لا يصيرُ «بعض أهل العلم» ──────────────────
//
// THE WITNESSES (the owner's battery on the batch-4 preview, 22 Sep; the third in production at
// 2026-09-22T03:48:04Z):
//
//   in   «فبعث إليهم أبا عبيدة وقال: «هذا أمين هذه الأمة»»
//   out  «فبعث إليهم بعض أهل العلم وقال: …»
//   in   «بل تمنى عمر ذات مرة وهو بين جلسائه فقال: «…»»
//   out  «بل تمنى بعض أهل العلم ذات مرة …»
//   in   «فلمّا ذهب أبو طالبٍ ليأخذَه معه …»
//   out  «فلمّا وذهب بعض أهل العلم ليأخذَه معه …»
//
// THE INVARIANT (the owner's): a name is generalised only as the SUBJECT of a verb of saying or of
// view that brings in words or a school — «قال · يقول · ذكر · يرى · ذهب إلى أنّ / إلى <حكم>». A verb
// of narration is no frame («بعث»، «ذهب» walking, «جاء»، «أتى»، «خرج»، «تمنّى»، «سأل»، «رأى» …); a name
// in object or genitive position is not generalised; and a Companion never becomes «بعض أهل العلم»
// — named with his prayer or without it. Where that cannot hold, the sentence stays as written.
const NARRATIVE_VERBS = new Set(['بعث', 'أرسل', 'ارسل', 'جاء', 'أتى', 'اتى', 'خرج', 'دخل', 'تمنى', 'سأل',
  'رأى', 'قدم', 'رجع', 'أقبل', 'اقبل', 'انصرف', 'مر', 'لقي', 'قام', 'ذهب']);
/** Does a verb of narration stand in front of the name, inside its own clause? */
function narratesTheName(lead) {
  return String(lead ?? '').replace(ARABIC_DIACRITICS, '').split(/[.،:؛!؟\n]/u).pop().split(/\s+/u)
    .some((word) => NARRATIVE_VERBS.has(word.replace(/^[وف](?=[\p{Script=Arabic}]{2,})/u, '')));
}
// «ذهب» is a school only on its way to one: «إلى أنّ …»، «إلى وجوب …»، «إلى القول بـ…». Otherwise he walked.
const DHAHABA_TO_A_SCHOOL_RE = /^\s+(?:[وف])?(?:إلى|الى)\s+(?:أن|أنه|أنها|أنهم|ان|انه|انها|القول|وجوب|جواز|حرمة|تحريم|منع|استحباب|كراهة|كراهية|عدم|اشتراط|سنية|نجاسة|طهارة)(?![\p{Script=Arabic}\p{M}])/u;
// The Companions a reader meets by name in these answers, as the name stands alone. Closed and exact:
// «عمر بن عبد العزيز»، «علي القاري» and «مالك بن أنس» are not on it and never match a shorter entry.
const COMPANION_NAMES = new Set([
  'أبو بكر', 'أبو بكر الصديق', 'عمر', 'عمر بن الخطاب', 'عثمان', 'عثمان بن عفان', 'علي', 'علي بن أبي طالب',
  'عائشة', 'حفصة', 'أم سلمة', 'فاطمة', 'أسماء', 'أسماء بنت أبي بكر', 'ابن عمر', 'عبد الله بن عمر', 'ابن عباس',
  'عبد الله بن عباس', 'ابن مسعود', 'عبد الله بن مسعود', 'ابن الزبير', 'عبد الله بن الزبير', 'ابن عمرو',
  'عبد الله بن عمرو', 'أبو هريرة', 'أنس', 'أنس بن مالك', 'جابر', 'جابر بن عبد الله', 'معاذ', 'معاذ بن جبل',
  'أبو عبيدة', 'أبو عبيدة بن الجراح', 'أبو موسى', 'أبو موسى الأشعري', 'أبو ذر', 'أبو سعيد', 'أبو سعيد الخدري',
  'أبو الدرداء', 'أبو أمامة', 'أبو أيوب', 'أبو طلحة', 'سلمان', 'سلمان الفارسي', 'بلال', 'عمار', 'عمار بن ياسر',
  'حذيفة', 'حذيفة بن اليمان', 'أبي بن كعب', 'زيد بن ثابت', 'عبد الرحمن بن عوف', 'سعد بن أبي وقاص', 'الزبير',
  'الزبير بن العوام', 'طلحة', 'طلحة بن عبيد الله', 'خالد بن الوليد', 'البراء', 'البراء بن عازب', 'النعمان بن بشير',
  'عبادة بن الصامت', 'سهل بن سعد', 'عقبة بن عامر', 'معاوية', 'عمرو بن العاص',
]);
function isCompanionName(name) {
  const bare = String(name ?? '').replace(ARABIC_DIACRITICS, '').replace(/[:،؛.!؟,]+$/u, '').trim().replace(/\s+/gu, ' ');
  return COMPANION_NAMES.has(bare) || COMPANION_NAMES.has(bare.replace(/^[وف](?=[\p{Script=Arabic}]{2,})/u, ''));
}

function speakerOf(sentence, match, claimed, nameFirst) {
  const credit = { claimed, start: match.index, end: match.index + match[0].length, frame: match.groups.frame };
  const at = speakerNameAt(sentence, match.index);
  if (at) {
    const nameAt = sentence.indexOf(match.groups.name, match.index);
    const nameGroupEnd = nameAt < 0 ? at.speakerEnd : nameAt + match.groups.name.length;
    const swallowed = sentence.slice(at.speakerEnd, Math.max(at.speakerEnd, nameGroupEnd));
    const colonInside = at.colonInside;
    if (!swallowed.replace(/[\s:،؛]+/gu, '')) return { ...credit, speakerEnd: at.speakerEnd, colonInside, trimmed: false };
    // The pattern took words past the name. They are given back only where they are what (1)
    // protects — a preposition, an adverb, «أنّ»، «إلى», a negation, a ruling — the name before
    // them is a man's, and they open no source of their own. «وغيره» is the speaker's own, «في
    // المغني» is the credit's, and a capture of a book is a book: each keeps the span it had.
    const nextWord = (swallowed.replace(ARABIC_DIACRITICS, '').match(/[\p{Script=Arabic}]+/u) || [''])[0];
    const who = at.claimed.trim();
    const givesBack = speakerStopWord(nextWord) && !SPEAKER_HONORIFIC_START_RE.test(nextWord)
      && !adjunctClaimsSource(sentence.slice(at.speakerEnd))
      && (capturedSpanContainsHumanName(plainCapturedName(who))
        || (/^ال[\p{Script=Arabic}]{2,}ي$/u.test(plainCapturedName(who)) && !CAPTURE_BOOK_OR_INSTITUTION_RE.test(who)))
      && layer1AcceptedClaimedAuthority(who) && !namesNoOne(who) && !frameNamesNoSpeaker(who);
    // The credit is still JUDGED on the span the pattern took — a source that licensed it yesterday
    // («مالك في مسائل قليلة» on a book by مالك بن أنس) licenses it today; only the rewrite is narrower.
    if (givesBack) {
      return { ...credit, frame: sentence.slice(match.index, at.nameEnd), speakerEnd: at.speakerEnd, trimmed: true };
    }
    if (nameFirst) return null;
    const tail = NAME_HONORIFIC_TAIL.exec(sentence.slice(nameGroupEnd));
    return { ...credit, speakerEnd: nameGroupEnd + (tail ? tail[0].length : 0), trimmed: false };
  }
  if (!nameFirst) return credit;
  if (capturedIsAClause(claimed)) return null;
  const frame = String(match.groups.frame || '');
  const frameAt = sentence.indexOf(frame, match.index);
  const speakerEnd = frameAt < 0 ? credit.end : frameAt + frame.length;
  // Name first, the frame is the name and the verb it is the subject of. Where anything else
  // stands in it — «وسُئل ابن باز عن ذلك فقال» — only the name is replaced, and the question, the
  // preposition and the verb stay where the model put them (1).
  const name = frameAt < 0 ? null : nameMentions(frame).find((item) => !item.through);
  if (!name || name.companion) return { ...credit, speakerEnd };
  const nameStart = frameAt + name.start;
  // [h53] — a man a verb of narration governs, a name in the accusative, or a Companion is no speaker here.
  if (narratesTheName(sentence.slice(match.index, nameStart)) || /^أبا\s/u.test(name.name) || isCompanionName(name.name)) return null;
  const honorific = NAME_HONORIFIC_TAIL.exec(sentence.slice(frameAt + name.end));
  const nameEnd = frameAt + name.end + (honorific ? honorific[0].length : 0);
  const between = sentence.slice(nameEnd, speakerEnd).replace(ARABIC_DIACRITICS, '')
    .replace(/^\s*(?:[وف])?(?:قال|ذكر|أفتى|أجاب|يرى|تقول|قالت|قرر)\s*$/u, '');
  const ahead = sentence.slice(match.index, nameStart).replace(/^\s*[وف]?\s*/u, '');
  if (!between.trim() && !ahead.trim()) return { ...credit, speakerEnd };
  return { ...credit, speakerEnd, nameOnly: { start: nameStart, end: nameEnd } };
}

function detectAttribution(sentence, alName = false) {
  // ORDER 53 item 2: «جاء في فتوى X أن …» is read by pattern 5 as a credit it then keeps; the owner's formula takes the whole frame instead.
  const vagueFatwa = verbCreditAttribution(sentence, true);
  if (vagueFatwa) return vagueFatwa;
  for (const pattern of ATTRIBUTION_PATTERNS) {
    const match = pattern.exec(sentence);
    // ── ع-٩٠ · A NAMED GROUP MAY NOT REPEAT INSIDE ONE PATTERN ──────────────
    // The first pattern is two alternatives, and both used to spell «(?<frame>» and
    // «(?<name>». ES2025 allows that when the alternatives are mutually exclusive and node 24
    // implements it; node 22 — the engine package.json#engines pins, and the one the deployed
    // function runs on — throws «Invalid regular expression: Duplicate capture group name» at
    // MODULE LOAD. Every /api/ask call answered 500 before a line of this file executed, while
    // the gates were green locally. So the SECOND alternative names its groups frameAlt and
    // nameAlt — the pattern text is otherwise untouched, character for character — and the two
    // spellings are resolved to one here, once, so that every reader below is unchanged.
    if (match?.groups) {
      if (match.groups.frame === undefined) match.groups.frame = match.groups.frameAlt;
      if (match.groups.name === undefined) match.groups.name = match.groups.nameAlt;
    }
    if (!match?.groups?.name) continue;
    const claimed = match.groups.name.trim();
    if (!claimed) continue;
    if (!layer1AcceptedClaimedAuthority(claimed)) continue;
    if (!framePointsAtAPerson(match.groups.frame, claimed)) continue;
    if (frameNamesTheProphet(match.groups.frame)) continue; // never a removable credit
    if (frameNamesNoSpeaker(claimed)) continue; // [r36] — the frame names nobody; see above
    if (namesNoOne(claimed)) continue; // [r44] (2) — «أهل العلم» names nobody; see above
    const credit = speakerOf(sentence, match, claimed, ATTRIBUTION_PATTERNS.indexOf(pattern) === 6);
    if (!credit) continue;
    return credit;
  }
  // [r44] (3) — a name followed by a preposition or an adverb, which no pattern above ends on.
  const beforeAdjunct = speakerBeforeAdjunct(sentence);
  if (beforeAdjunct) return beforeAdjunct;
  // ORDER 53 item 2 (row 14): the verbs no pattern reads. BEFORE the registry fallback, which would take a registered name on these shapes and leave the sentence as written.
  const verbCredit = verbCreditAttribution(sentence);
  if (verbCredit) return verbCredit;

  // Conservative fallback for authorities whose official source relationship is known. A model
  // can express the same attribution without one of the tidy frames above («حكم ابن باز هو…»،
  // «ابن باز يحرّم…»). Keeping the name merely because the syntax changed would defeat the rule.
  const aliases = AUTHORITY_SOURCES.flatMap((rule) => rule.aliases.map((alias) => ({ rule, alias })))
    .sort((a, b) => b.alias.length - a.alias.length);
  for (const { rule, alias } of aliases) {
    const match = new RegExp(`(?<![\\p{L}\\p{N}])${aliasPattern(alias)}(?![\\p{L}\\p{N}])`, 'u').exec(sentence);
    if (!match) continue;
    const before = sentence.slice(0, match.index);
    const after = sentence.slice(match.index + match[0].length);
    // BRAIN-A C3: «الخميس،» / «الخميس:» / «الخميس أن» is Thursday unless a title stands right before the word
    if (commonWordAlias(alias) && !commonAliasNamesAMan(before)) continue;
    const beforeCue = /(?:قال|ذكر|نقل|أفتى|يرى|عند|بحسب|قول|رأي|فتوى|حكم|وفق(?:ًا|ا)?\s+ل)\s*$/u.exec(before);
    const afterCue = /^\s*(?::|،|(?:إن|أن|بأن|يرى|يقول|قال|أفتى|يفتي|يحرّم|يحرم|حرّم|حرم|يجيز|أجاز|حكم|رأيه|فتواه)(?=\s|$|[،.!؟]))/u.test(after);
    if (!beforeCue && !afterCue) continue;
    let end = match.index + match[0].length;
    // [r44] (1) — the speaker ends at the name and its prayer, or, name first, at the verb after it.
    const nameEnd = end;
    const spokenAfter = beforeCue ? null : /^\s*(?:يرى|يقول|قال|أفتى|يفتي)(?![\p{Script=Arabic}\p{M}])/u.exec(sentence.slice(nameEnd));
    const honorific = NAME_HONORIFIC_TAIL.exec(sentence.slice(nameEnd));
    const speakerEnd = nameEnd + (spokenAfter ? spokenAfter[0].length : honorific ? honorific[0].length : 0);
    const connector = sentence.slice(end).match(/^\s*(?:(?:يرى|يقول|قال|أفتى|يفتي)\s+)?(?:إن|أن|بأن)\s+|^\s*[:،]\s*/u);
    if (connector) end += connector[0].length;
    return {
      claimed: rule.canonical,
      start: beforeCue ? beforeCue.index : match.index,
      end,
      frame: sentence.slice(beforeCue ? beforeCue.index : match.index, end),
      speakerEnd,
      // Followed by a preposition or an adverb, the credit is (3)'s: only the name is replaced.
      trimmed: SPEAKER_ADJUNCT_NEXT_RE.test(sentence.slice(speakerEnd).replace(ARABIC_DIACRITICS, '')),
    };
  }

  // ر٤ §٢ — THE LAST RESORT, REACHED ONLY WHEN BOTH ROUTES ABOVE FOUND NOTHING. See the block
  // over RELATIVE_CREDIT_RE: it is strictly additive by construction, and the owner’s two
  // witnesses of 18 September are the sentences it was measured on.
  return relativeCreditAttribution(sentence, alName);
}

// Split the answer into runs that are prose and runs that are card material, in order. A card
// block is its opening tag, everything inside it, and its closing tag — one verbatim run, so the
// sentence splitter never sees the inside of a card at all.
//
// A TRUNCATED CARD HAS NO CLOSING TAG, and the stream truncates often enough that index.html
// carries a whole fallback for it. An opening tag with no partner therefore takes the REST of the
// answer as card material. That is the safe direction: the cost of being wrong is a few prose
// sentences going unmarked at the very end of a truncated reply, against the cost the other way,
// which is the tag landing inside a hadith.
function splitStructure(text) {
  let rest = String(text ?? '').replace(/\r\n?/gu, '\n');
  const runs = [];
  while (rest) {
    const opener = CARD_TAG_RE.exec(rest);
    if (!opener) { runs.push({ kind: 'prose', text: rest }); break; }
    if (opener.index > 0) runs.push({ kind: 'prose', text: rest.slice(0, opener.index) });
    // A closing tag with nothing open before it is markup and nothing else. It is not prose and
    // it is not a block; it is passed through on its own.
    if (opener[1] === '/') {
      runs.push({ kind: 'card', text: opener[0] });
      rest = rest.slice(opener.index + opener[0].length);
      continue;
    }
    const name = (CARD_NAME_RE.exec(opener[0]) || [, ''])[1];
    const after = rest.slice(opener.index + opener[0].length);
    const closer = name ? new RegExp('</' + name + '\\s*>', 'iu').exec(after) : null;
    if (closer) {
      runs.push({ kind: 'card', text: opener[0] + after.slice(0, closer.index + closer[0].length) });
      rest = after.slice(closer.index + closer[0].length);
    } else {
      runs.push({ kind: 'card', text: rest.slice(opener.index) });
      break;
    }
  }
  return runs;
}

const SENTENCE_STOP_RE = /[.!؟]/u;
// [111-n57] — the number that opens a list item, and nothing else before its full stop.
const LIST_NUMERAL_PART_RE = /^[ \t]*(?:\d{1,2}|[\u0660-\u0669]{1,2})$/u;
const ARABIC_SCRIPT_CHAR_RE = /\p{Script=Arabic}/u;
// ITEM B1 (57 row 10) -- 2026-10-15 brain-line: a Latin or Arabic-Indic digit, either side of a decimal point.
const DECIMAL_DIGIT_RE = /^[0-9٠-٩]$/u;

/** Split prose only at a boundary where no supported quotation is open. */
function sentenceParts(text) {
  const value = String(text ?? '');
  const parts = [];
  const quoteState = { ascii: false, guillemet: 0, curly: 0 };
  let start = 0;
  let inMarkup = false;

  const pushPart = (end) => {
    const part = value.slice(start, end).trim();
    if (part) parts.push(part);
  };

  for (let index = 0; index < value.length; index += 1) {
    const char = value[index];
    if (char === '<') { inMarkup = true; continue; }
    if (inMarkup) {
      if (char === '>') inMarkup = false;
      continue;
    }

    updateQuoteChar(char, quoteState);
    if (hasOpenQuote(quoteState)) continue; // QUOTE_AWARE_SENTENCE_BOUNDARY

    if (char === '\n') {
      pushPart(index);
      start = index + 1;
      continue;
    }
    if (!SENTENCE_STOP_RE.test(char)) continue;
    // [111-n57] — «1. نص» IS ONE LIST ITEM. MEASURED (fix round, the answer to question 1 and the «وجهان»
    // witness): the full stop after an item's number was read as a sentence's end, so every numbered
    // item reached the reader as «1.» on one line and its text on the next, and a later cut of the text
    // left the number standing alone. A full stop that closes nothing but the number opening the part
    // is the number's own; the part runs on to the item's real end.
    if (char === '.' && value[index + 1] !== '\n' && LIST_NUMERAL_PART_RE.test(value.slice(start, index))) continue;

    const next = value[index + 1] || '';
    // ITEM B1 (57 row 10) -- 2026-10-15 brain-line: a full stop with a digit right before it and
    // right after it is a decimal point («٠.٣٠٧», «٢.٥٪», «3.14»), not a sentence's end.
    if (char === '.' && DECIMAL_DIGIT_RE.test(value[index - 1] || '') && DECIMAL_DIGIT_RE.test(next)) continue;
    if (next && /\s/u.test(next)) {
      pushPart(index + 1);
      let nextIndex = index + 1;
      while (nextIndex < value.length && /\s/u.test(value[nextIndex])) nextIndex += 1;
      start = nextIndex;
      index = nextIndex - 1;
    } else if (ARABIC_SCRIPT_CHAR_RE.test(next)) {
      pushPart(index + 1);
      start = index + 1;
    }
  }

  pushPart(value.length);
  return parts;
}

/** A prose segment that still asserts nothing: a heading, a quoted ayah, an empty bit of markup. */
function assertsNothing(part) {
  return MD_HEADING_RE.test(part) || NO_CONTENT_RE.test(part) || QURAN_SPAN_RE.test(part);
}

function sentenceDomain(sentence, overall) {
  if (overall !== 'mixed') return overall;
  return FIQH_MARKERS.test(sentence) ? 'fiqh' : 'general';
}

// `sentenceTagInsertionIndex` stood here: the locator that walked a sentence past its markup
// and its open quotations to find the one safe offset to weld «【فهمٌ لا نصٌّ منقول】» into. It
// was the mark's own machinery and nothing else's, so it goes with the mark (owner, 18 Sep).
// `updateQuoteChar` and `hasOpenQuote` are NOT deleted with it — noticeInsertionIndex and the
// contradiction reader still walk quotations through them.

// ── ONE TAG, ONCE, PER ANSWER (M1+M2 night 3, task 4 — the owner’s ruling (a)) ──
//
// `shipped` is the set of tags this ANSWER has already put in front of the reader. It was the
// missing half: the check below saw one sentence at a time, so four sentences that each lost a
// credit shipped four copies of the same mark (measured: 2, and 4). The set is owned by the
// caller — one per reviewAnswer call, one per stream — and it is consulted BEFORE the mark is
// written, never by editing text afterwards. That is what lets the streaming path obey the
// same rule as the batch path without withdrawing one character the reader already holds.
//
// A tag the MODEL wrote into its own prose is recorded in the same set, so the reviewer never
// adds a second copy of something the reader can already see (ruling (c), and idempotency).
//
// THE LEDGER HOLDS THE SENTENCE-LEVEL MARK AND NOTHING ELSE, AND THAT IS DELIBERATE. The two
// answer-level notices are de-duplicated where they are written — answerNotices() reads the
// whole of `output` before adding either. A ledger that ALSO swallowed a repeat of an
// answer-level tag here would silently absorb the one defect this repository has already
// fought and still mutates for: a writer that stamps «this is understanding, not a fatwa» onto
// every sentence of an answer. That flood must stay visible to the mutant in
// guards/tag-honesty-guard.cjs, so it is not de-duplicated away at the sentence level.
//
// AND IT IS NOT WRITTEN ANY MORE (owner, 18 Sep). tagWithLedger() was the writer of the
// sentence-level mark «【فهمٌ لا نصٌّ منقول】», and SENTENCE_LEVEL_TAGS was the set that told it
// which mark de-duplicates per answer. Both are deleted: the four call sites below now deliver
// the sentence itself, so no path in this module appends the mark.
//
// TAGS AND THE INCOMING READER ARE NOT DELETED WITH IT. `TAGS`, `VISIBLE_TAG`,
// `ALL_TAG_SPELLINGS` and `dropRepeatedIncomingTags` read marks that ARRIVE in the model's own
// prose and in noticeInsertionIndex's view of a chunk. They produce nothing; deleting them would
// blind the reader rather than silence a writer.

const COMPLETE_CARD_BLOCK_RE = /^<([a-z][\w-]*)\b[^>]*>[\s\S]*<\/\1\s*>$/iu;

function updateQuoteChar(char, state) {
  if (char === '«') state.guillemet += 1;
  else if (char === '»') state.guillemet = Math.max(0, state.guillemet - 1);
  else if (char === '“') state.curly += 1;
  else if (char === '”') state.curly = Math.max(0, state.curly - 1);
  else if (char === '"') state.ascii = !state.ascii;
}

function updateQuoteState(value, state) {
  const visible = String(value ?? '').replace(/<[^>]*>/gu, '');
  for (const char of visible) updateQuoteChar(char, state);
}

function hasOpenQuote(state) {
  return state.ascii || state.guillemet > 0 || state.curly > 0;
}

/** Last boundary where answer-level notes cannot split prose, a quotation, or a structural block. */
function noticeInsertionIndex(chunks) {
  const quoteState = { ascii: false, guillemet: 0, curly: 0 };
  let safeAt = 0;
  for (let index = 0; index < chunks.length; index += 1) {
    const chunk = chunks[index];
    updateQuoteState(chunk, quoteState);
    if (hasOpenQuote(quoteState)) continue;
    const prose = String(chunk).replace(VISIBLE_TAG, '').trim();
    if (COMPLETE_CARD_BLOCK_RE.test(chunk) || CLOSED_SENTENCE_RE.test(prose)) safeAt = index + 1;
  }
  // BATCH 4 [b45] — AND THE END OF THE PART IS A BOUNDARY TOO. MEASURED at every tree (the fifth
  // order's run notes): «لكن لو ذكر الضعيف كما ذكره الجمهور فلا حرج» closes its answer with no full
  // stop, so the last CLOSED sentence stood before it and the tail was put in front of the very
  // sentence that called it. The owner's contract: the tail follows the sentence that called it, or
  // stands at the end of the part. Nothing follows the last chunk, so no sentence can be split
  // there; only an open quotation at the end keeps the tail before it, as before.
  if (chunks.length && !hasOpenQuote(quoteState)) return chunks.length;
  return safeAt;
}

// ── NOTHING IS EVER PUT INTO THE MIDDLE OF A SENTENCE (§٣) ─────────────────
//
// WHAT THIS FUNCTION USED TO DO, AND WHAT IT COST. It rebuilt the sentence as
// `<before> ‹hedge›: <claim>`, where the hedge was a fixed Arabic phrase meaning «the general
// understanding from what is available». When the attribution frame sat at the HEAD of the
// sentence that reads as a replacement OF the frame and is defensible. When it sat in the
// MIDDLE — which is where it sits whenever the model states a claim, credits it, and carries on
// — `before` was non-empty and the phrase was driven straight through the spine of a connected
// Arabic sentence. Two witnesses, both the owner's, both from the live preview:
//
//   ١٥  «كفارةُ الشهرينِ … في نهارِ رمضانَ تحديدًا ‹hedge›: لا في مطلقِ الأكلِ والشربِ المتعمّد»
//   ١٩  «لأن العبرة بحاله ‹hedge›: وقد مسح وهو مقيم، فتُحسب مدته على أساس الإقامة»
//
// THE RULE §٣ SETS. A mark or a replacement goes at the END of the sentence, or it does not go.
// So the hedge is GONE rather than moved: the sentence is stitched back across the hole the
// attribution left, and `tag()` appends 【فهمٌ لا نصٌّ منقول】 after the full stop. That mark
// already carries everything the deleted phrase carried — this is understanding, not transmitted
// text — and it carries it somewhere Arabic can survive it. The phrase therefore exists nowhere
// in this module any more, which is what guards/tag-honesty-guard.cjs asserts.
//
// THE `ب` STRIP STAYS. An attribution ending on «ذهب فلانٌ إلى» leaves «بجواز…» behind, and that
// preposition belonged to the frame that was removed, not to the claim that survived it.
// ── THE PRAYER BELONGS TO THE NAME, SO IT LEAVES WITH THE NAME (§٢/٢) ───────
// «فتوى ابن باز رحمه الله: فقد نصّ…» — cut the name and «رحمه الله» is left standing in the
// sentence with nobody to be mercy upon. It is part of the credit, not part of the claim.
const NAME_HONORIFIC_TAIL = new RegExp(String.raw`^\s*(?:[وف])?(?:(?:${SPEAKER_PRAYER_SRC})(?:\s+تعالى)?|عليه\s+السلام)`, 'u');

// ── A REMOVAL THAT LEAVES A HOLE IS NOT A REMOVAL (§٢/٢) ────────────────────
//
// THE WITNESS, from the owner's question ١٢ on the live preview, printed whole in the report:
//
//   in   «يجوز لها ذلك، وهذا مصرَّحٌ به في فتوى ابن باز رحمه الله: فقد نصّ على أنّ كونَ المرأةِ…»
//   out  «يجوز لها ذلك، وهذا مصرَّحٌ به في رحمه الله: فقد نصّ على أنّ كونَ المرأةِ…»
//
// «مصرَّحٌ به في» governs a noun that is no longer there. The sentence the reader received is not
// Arabic. Removing the credit was right; leaving the preposition holding nothing was the damage,
// and no amount of tuning the frame patterns prevents the general case — a name can be the object
// of any word in the language.
//
// SO THE SEAM IS CHECKED, AND WHEN IT WOULD BREAK, NOTHING IS CUT. §٢ names both outcomes as
// acceptable and only one as forbidden: «إن نُزِعَ اسمٌ فالجملةُ الباقيةُ جملةٌ عربيّةٌ تامّةٌ
// تُقرأ — أو لا يُنزَعُ الاسمُ وتُوسَمُ الجملةُ كما هي. مخرَجٌ مكسورٌ ليس حراسة.» The second
// outcome is what this takes: the sentence is delivered exactly as written and carries
// 【فهمٌ لا نصٌّ منقول】, which is true of it either way — this is understanding, not transmitted
// text — and the verdict records `kept-unsupported-attribution-marked` so the count of credits
// left standing is readable rather than hidden inside the count of credits removed.
//
// TWO SHAPES OF BREAK, both read off the stitched halves and neither guessed:
//   * the head ends on a word that was governing the name («…مصرَّحٌ به في»);
//   * the claim opens on what was hanging off the name («رحمه الله…», «الذي…»).
const DANGLING_HEAD_RE = /(?<![\p{Script=Arabic}\p{M}])(?:[وف])?(?:في|على|إلى|عن|من|مع|لدى|عند|بحسب|قول|رأي|فتوى|حكم|بين|نحو|حول|لدن)$/u;
const DANGLING_CLAIM_RE = /^(?:[وف])?(?:رحمه|رحمهم|رحمها|رحمهما|رضي|حفظه|تعالى|عليه\s+السلام|الذي|التي|الذين|اللذين)(?![\p{Script=Arabic}\p{M}])/u;
const CLOSED_CLAUSE_RE = /[.!؟،؛][\s"'»”)]*$/u;
const CLOSED_SENTENCE_RE = /[.!؟][\s"'»”)]*$/u;
// Particles a delivered remainder cannot open on (the fifth door, M1 night 2, task 2). Matched
// as whole words on the diacritic-stripped claim. «إن» must never be added here.
// M1+M2 night 3, task 1: the same particles carried by a JOINED «و» or «ف». Arabic writes both
// letters attached to the word after them, so «ولأنه» is one token and the bare-form list above
// never saw it: the owner's remainder still shipped headless. The list is built from ONE base
// array so a bare form and its two joined twins can never drift apart, and so that nothing is
// added except a joined twin of a form already ruled dependent — a bare «ذلك» or «قد» is NOT
// on the list, and an optional-prefix regex would have quietly put them there.
// [RED] «إن» is not in the base array, so «وإن» and «فإن» are not generated either. Each of
// the three heads a complete conditional sentence (A-81/a); adding any would undo 5047d92.
const DEPENDENT_OPENING_BASE = [
  'لأن', 'لأنه', 'لأنها', 'لأنهم', 'لكون', 'إذ', 'حيث',
  'بل', 'ثم', 'فقد', 'وذلك', 'مما', 'لكن', 'لكنه',
];
const DEPENDENT_OPENING_RE = new RegExp(
  '^(?:' + DEPENDENT_OPENING_BASE.flatMap((p) => [p, 'و' + p, 'ف' + p]).join('|') + ')(?![\\p{Script=Arabic}\\p{M}])',
  'u',
);

/** The two halves the credit sat between, cleaned exactly once so both readers of them agree. */
function attributionParts(sentence, attribution) {
  const before = sentence.slice(0, attribution.start).trim();
  // The suffix exactly as written, before any particle is taken off it. `claim` below is the
  // judge's copy; this one is the reader's, and generalizeAttribution rebuilds from it (A-81/a).
  const rawClaim = sentence.slice(attribution.end);
  const claim = sentence.slice(attribution.end).trim()
    .replace(NAME_HONORIFIC_TAIL, '')
    .replace(/^[\s:،؛]+/u, '')
    .replace(/^(?:إن|أن|بأن)\s+/u, '')
    .replace(/^ب(?=جواز|وجوب|حرمة|تحريم|منع|استحباب|كراهة)/u, '');
  // A trailing connector or comma is what the removed frame hung off, so it leaves with the
  // frame instead of being left behind to collide with the claim that follows. The connector
  // must be a WHOLE WORD: «و» and «ف» are written joined to the word after them in Arabic, so a
  // bare-letter alternation here would amputate the last letter of «قالوا» and of «الخوف».
  // The reader's own comma is NOT the frame's, so it stays: «…تحديدًا، لا في مطلقِ الأكل» is the
  // sentence he wrote minus the credit, and «…تحديدًا لا في مطلقِ الأكل» is a second edit nobody
  // asked for. Only the colon the frame ended on, and the whitespace, go with it.
  // ── ع-٥٥/ب · «قد» IS A PRE-VERBAL PARTICLE, SO IT LEAVES WITH THE VERB ────
  //
  // MEASURED on 33accce, and the decision was made by measurement rather than assumed. On «he
  // mentioned that» and «he said that» an unsupported credit came out MARKED rather than
  // removed — the reader shown a decorated attribution instead of none. The witness is the
  // owner's: a passage credited to a named book in a summary-mode answer.
  //
  //   in   «خلاصة الجواب أن المسح جائز، وقد ذكر ابن قدامة أن مدته يوم وليلة.»
  //   out  the same sentence, whole, with TAGS.ATTRIBUTION_REMOVED after the full stop
  //
  // THE ANSWER TO «WHICH OF THE TWO IS IT»: the removal branch was never reached. The sentence
  // was routed to the marked branch by removalBreaksSentence at the seam test — `head && claim
  // && !CLOSED_CLAUSE_RE.test(head)` — and it was RIGHT to route it there, given the head it
  // was handed. `head` still ended on «وقد», and «… سعة، وقد» is not a closed clause.
  //
  // So the defect is here, one function earlier, and not in the seam test. «قد» qualifies a
  // verb and nothing else; the verb it qualified was «ذكر», which is inside the frame being
  // removed. It belongs to the credit exactly as the trailing colon does, and it goes with it.
  // Relaxing the seam test instead would have bought the same three sentences at the price of
  // every sentence whose head really is unfinished, which is the door §٢ closes.
  //
  // [RED] A VERIFIED CREDIT IS NEVER TOUCHED BY THIS. attributionParts is reached only from
  // removalBreaksSentence and generalizeAttribution, and both run BELOW the matched-evidence
  // branch (:1873, :2148) which returns the part unchanged. Three verified attributions are
  // pinned byte-identical in guards/tag-honesty-guard.cjs for that reason and not for tidiness.
  const head = before
    .replace(/(?:^|\s)(?:ثم|كما|أمّا|أما|وأمّا|وأما|فأمّا|فأما|قد|وقد|فقد)(?=[\s،؛:]*$)/u, '')
    .replace(/[\s:]+$/u, '')
    .trim();
  return { before, head, claim, rawClaim };
}

/** True when cutting the credit out would hand the reader a sentence that is not Arabic. */
function removalBreaksSentence(sentence, attribution) {
  // [h46] — a rewrite that would lose, split or replace a formula or God's name is no rewrite.
  if (rewriteCutsSacredText(sentence, attribution, generalizeAttribution(sentence, attribution))) return true;
  // [r44] (1)(3) — a name followed by a preposition or an adverb, or a name standing inside a
  // question («وسُئل ابن باز عن ذلك فقال»), is REPLACED, never removed: the verb, the preposition
  // and all after it stay, so no seam is opened and none needs testing.
  if ((attribution.trimmed || attribution.nameOnly || attribution.verbCredit) && generalSpeakerFor(sentence, attribution)) return false;
  const { before, head, claim } = attributionParts(sentence, attribution);
  if (!before && !claim) return false;
  const plainHead = head.replace(ARABIC_DIACRITICS, '');
  const plainClaim = claim.replace(ARABIC_DIACRITICS, '');
  if (head && DANGLING_HEAD_RE.test(plainHead)) return true;
  if (claim && DANGLING_CLAIM_RE.test(plainClaim)) return true;
  // A trailing credit can be removed only after a complete sentence. A comma-final fragment is
  // not an answer, and appending the honesty mark there merely makes the truncation visible.
  if (before && !claim) return !CLOSED_SENTENCE_RE.test(before);
  // In the middle, both surviving halves need an independently closed seam. Without punctuation
  // the frame may be the predicate or semantic subject that makes the following clause readable.
  //
  // ر٤ §٢ — AND THAT IS THE ONE THING AN ADJUNCT CANNOT BE. A credit occupying a whole relative
  // clause hanging off the noun in front of it is a MODIFIER: it is neither the predicate nor
  // the semantic subject of what follows, so the reason this door exists does not apply to it.
  // Applying it anyway is what kept BOTH of the owner’s witnesses whole — name, ruling and all
  // — on a general answer with no evidence behind it. MEASURED, the text the removal hands back:
  //
  //   «فمذهب الحنابلة أنه طاهر في نفسه لكنه غير طهور»
  //   «غير أن ما استقر عليه المذهب الحنبلي هو القول الأول: طاهر غير طهور»
  //
  // Whole Arabic sentences, the ruling untouched, the man gone. The flag is set by the one
  // detector that knows the clause IS a clause, and by nothing else. Every other door stays.
  if (head && claim && !attribution.adjunct && !CLOSED_CLAUSE_RE.test(head)) return true;
  // THE FIFTH DOOR (M1 night 2, task 2). The owner's sighting: «قال ابن باز يحرم حلق اللحية، لأنه
  // استئصال للحية…» passed the four doors above — no dangling head, no dangling claim, a comma
  // seam — and the reader received «لأنه استئصال للحية…», a causal clause with nothing before it.
  // A remainder that opens on a particle that cannot begin a sentence is not a sentence, so the
  // credit is kept and the sentence marked. «إن» is deliberately NOT on that list: after a colon
  // it heads a complete conditional sentence (A-81/a), and this door must not undo that.
  if (claim && DEPENDENT_OPENING_RE.test(plainClaim)) return true;
  return false;
}

// ── THE JUDGE AND THE READER DO NOT READ THE SAME «إن» (A-81/a) ──
//
// `claim` in attributionParts strips «إن», «أن» and «بأن» so DANGLING_CLAIM_RE can be anchored on
// the first real word. That text belongs to removalBreaksSentence and stays byte for byte. But
// «إن» is not only a subordinator: after a colon it is the conditional that HEADS the quoted
// sentence — «فقال: إن صامه لسبب … فلا بأس به» — and handing the reader the remainder without it
// leaves a bare verb with no head (measured: delivered text began «صامه لسبب»). So the reader's
// copy is rebuilt here from the untouched suffix with only «أن» / «بأن» removed — the two a
// sentence cannot stand on — and «إن» survives into the delivered text. The judge never sees
// this text; the removal decision is made on `claim` exactly as before.
const READER_CLAIM_PARTICLE_RE = /^(?:أن|بأن)\s+/u;
// ── ر٤ §٢ · «أنّها» IS «أنّ» WITH THE SUBJECT WELDED TO IT ────────────────────
//
// The particle line below takes «أن» and «بأن» off the reader’s copy because a sentence cannot
// stand on them. «أنّه»، «أنّها»، «أنّهم» are that same particle with the sentence’s own subject
// stuck to its back, and taking the pair off whole would take the subject with it. Detaching the
// pronoun gives it back: «أنها تقرأ سرًّا» ⟶ «هي تقرأ سرًّا».
//
// AND IT FIRES ONLY WHERE THE CLAIM IS THE WHOLE SENTENCE. With a head in front of it —
// «فمذهب الحنابلة أنه طاهر» — «أنه» is exactly what the writer wrote and there is nothing to
// repair; editing it there would be a second edit nobody asked for. So the caller decides, and
// generalizeAttribution is the only caller that knows whether a head survived.
// The welded pronoun is a CLITIC and a sentence needs the standalone word, so the two are
// mapped rather than merely uncoupled: «ها» is not a word a sentence may begin with, «هي» is.
const CLAIM_WELDED_SUBJECT = Object.freeze({
  ه: 'هو', ها: 'هي', هم: 'هم', هما: 'هما', هن: 'هن',
});
const CLAIM_WELDED_SUBJECT_RE = /^أ\p{M}*ن\p{M}*(هما|هم|هن|ها|ه)\p{M}*(?=\s)/u;
function detachWeldedSubject(claim) {
  return claim.replace(CLAIM_WELDED_SUBJECT_RE, (whole, pronoun) => CLAIM_WELDED_SUBJECT[pronoun]);
}
function readerClaim(rawClaim) {
  return String(rawClaim ?? '').trim()
    .replace(NAME_HONORIFIC_TAIL, '')
    .replace(/^[\s:،؛]+/u, '')
    .replace(READER_CLAIM_PARTICLE_RE, '')
    .replace(/^ب(?=جواز|وجوب|حرمة|تحريم|منع|استحباب|كراهة)/u, '');
}

// ── THIRD ORDER, STEP 6 · THE SPEAKER IS GENERALISED, NEVER ERASED (THE OWNER'S DECISION 2) ──
//
// MEASURED in the second order (§٦ of its report): taking the name out and leaving the claim made
// the scholar's view read as this answer's own voice — «ابن تيمية يرى أن…» became «أن…» stated flat,
// and «فقد قال ابن عباس رضي الله عنهما: «…»» became a quotation nobody said. The owner ruled: the
// speaker is generalised and not deleted. So where the frame is one of the measured five, the name
// is REPLACED by a speaker who is true of it and names nobody:
//
//   «X يرى أنّ» · «يرى X أنّ»        ⟶ «ومن أهل العلم من يرى أنّ»
//   «وقال X:» · «قال X:»             ⟶ «وقال بعض أهل العلم:»
//   «كما قال X:»                     ⟶ «كما قال بعض أهل العلم:»
//   «وذهب X إلى أنّ»                 ⟶ «وذهب بعض أهل العلم إلى أنّ»
//   a Companion (رضي الله عنه/عنها/عنهما/عنهم) with «قال» ⟶ «وجاء في الأثر:»
//
// NOT «رُوي عن بعض السلف»: «رُوي» is the form of weakening in the language of the muhaddithin, and
// the athar in question is in the two Sahihs. Every other frame is exactly as it was.
// FIX 48 item 9 (the owner's decision 11, row 14 of the register): four verbs of REPORTING keep the verb and lose the name («ذكر X أنّ …» ⟶ «ذكر بعض أهل العلم أنّ …»), and
// «تقول X: …» takes the formula of «قال X:». The sentence is rebuilt from its own text: the «و» it opens with (if it has one), the verb as written, the general speaker, and
// what followed the name byte for byte. Only where the connector (أنّ، أنه، بأن) or the colon STANDS RIGHT AFTER THE NAME: «ذكر X عن Y أنه قال» (row 67, a relayed saying) and
// «أفتى X بجواز …» are not this shape and are left to the rules they always had.
const SPEAKER_VERBS = Object.freeze({
  قال: 'saying', قالت: 'saying', يرى: 'view', ذهب: 'school',
  ذكر: 'report', أفتى: 'report', أجاب: 'report', قرر: 'report', تقول: 'present',
});
const REPORT_CONNECTOR_RE = /^\s*(?:أن|أنه|أنها|أنهم|بأن|بأنه|بأنها|بأنهم)(?![\p{Script=Arabic}\p{M}])/u;
const COMPANION_PRAYER_RE = /^[\s،]*(?:رضي\s+الله\s+عن(?:هما|هم|ها|ه))(?![\p{Script=Arabic}])/u;
function generalSpeakerFor(sentence, attribution) {
  if (attribution.verbCredit) return attribution.vagueFatwa ? attribution.vagueFatwa.formula : 'بعض أهل العلم'; // ORDER 53 item 2
  const words = String(attribution.frame || '').replace(ARABIC_DIACRITICS, '').trim().split(/\s+/u)
    .map((word) => word.replace(/^[وف](?=قال|يرى|ذهب|ذكر|أفتى|أجاب|قرر|تقول)/u, ''));
  const verb = words.find((word) => SPEAKER_VERBS[word]);
  if (!verb) return null;
  // The prayer may close the frame the detector matched («قال ابن عباس رضي الله عنهما:») or open
  // what follows it; either way it is read next to the name and nowhere else.
  // [r44] (1) — the speaker is the name and its prayer, so both are read up to where it ends.
  const speakerEnd = attribution.speakerEnd ?? attribution.end;
  const matched = sentence.slice(attribution.start, speakerEnd).replace(ARABIC_DIACRITICS, '');
  const after = sentence.slice(speakerEnd).replace(ARABIC_DIACRITICS, '');
  // [r36] — «رضي الله عنه» counts on the SPEAKER alone: not on a person the frame reaches through a
  // preposition («قال ابن تيمية عن ابن عباس رضي الله عنهما:» is Ibn Taymiyya speaking). Where a
  // preposition stands between the verb and the prayer, the prayer is on someone else.
  const prayerAt = matched.search(/رضي\s+الله\s+عن(?:هما|هم|ها|ه)(?![\p{Script=Arabic}])/u);
  // «لأبي هريرة» is the person ADDRESSED («وقال الشافعي لأبي هريرة رضي الله عنه:» is al-Shāfiʿī
  // speaking), exactly as «لعائشة» is in `frameNamesNoSpeaker`; the four names on «ل» are not.
  const reachedThrough = (span) => /(?:^|\s)(?:عن|على|إلى|الى|في|من|مع|عند)(?=\s|$)/u.test(span)
    || span.split(/\s+/u).some((word) => /^ل\p{Script=Arabic}/u.test(word) && !NAMES_OPENING_ON_LAM.has(word));
  const companion = isCompanionName(attribution.claimed) // [h53]
    || (COMPANION_PRAYER_RE.test(after) && !reachedThrough(matched))
    || (prayerAt >= 0 && !reachedThrough(matched.slice(0, prayerAt)));
  // The narration rule below keeps reading the prayer ANYWHERE in the frame, as it always has:
  // «عن ابن مسعود رضي الله عنه قال: قال رسول الله ﷺ» reaches the Companion through «عن», and no
  // general speaker is ever put in front of the Prophet's words (tag-honesty-guard 111-T6).
  const prayerInFrame = COMPANION_PRAYER_RE.test(after) || prayerAt >= 0;
  // A Companion NARRATING the Prophet ﷺ («عن ابن مسعود رضي الله عنه قال: قال رسول الله ﷺ: «…»») is
  // a chain, not a speaker: no general speaker is put in front of the Prophet's words, and the frame
  // is handled exactly as it was before this rule.
  if (prayerInFrame && /^[\s:،]*(?:قال|وقال|أن|إن)\s+(?:رسول\s+الله|النبي)/u.test(after.replace(NAME_HONORIFIC_TAIL, ''))) return null;
  const kama = /(?:^|\s)كما\s*$/u.test(sentence.slice(0, attribution.start).replace(ARABIC_DIACRITICS, ''));
  const kind = SPEAKER_VERBS[verb];
  if (kind === 'report' || kind === 'present') {
    // a Companion keeps the rules he had; the connector (or the colon) must stand right after the name
    if (companion) return null;
    if (kind === 'report') {
      if (!REPORT_CONNECTOR_RE.test(after)) return null;
      const opening = /^(?<waw>[وف])?(?:ذكر|أفتى|أجاب|قرر)/u.exec(matched.trimStart());
      return (opening && opening.groups.waw ? opening.groups.waw : '') + verb + ' بعض أهل العلم';
    }
    if (!(attribution.colonInside || /^\s*:/u.test(after))) return null;
    return kama ? 'كما قال بعض أهل العلم:' : 'وقال بعض أهل العلم:';
  }
  if (companion) return kind === 'saying' ? (kama ? 'كما جاء في الأثر:' : 'وجاء في الأثر:') : null;
  if (kind === 'saying') return kama ? 'كما قال بعض أهل العلم:' : 'وقال بعض أهل العلم:';
  if (kind === 'view') return 'ومن أهل العلم من يرى';
  return 'وذهب بعض أهل العلم';
}

/** Did the reviewer's rewrite of this sentence put a general speaker where a name stood? */
// [r44] — counted, not merely found: the formula no longer carries a colon of its own, a frame that
// names nobody takes «بعض أهل العلم» behind its own verb («ثم قال بعض أهل العلم:»), and an answer
// may already hold the words elsewhere. A rewrite that ADDED one is a generalised speaker.
const GENERAL_SPEAKER_RE = /بعض أهل العلم|من أهل العلم من يرى|جاء في الأثر/gu;
function speakerWasGeneralised(input, output) {
  const count = (value) => (String(value ?? '').match(GENERAL_SPEAKER_RE) || []).length;
  return count(output) > count(input);
}

// ── [h46] · اسمُ الله لا يُستبدَل، والصيغةُ كتلةٌ لا تُشطَر ─────────────────────
//
// THE WITNESS (batch 4, W-mash-c; and alive in production at 92d3c7d wherever the seal keeps the
// sentence):
//
//   in   «وعن علي رضي الله عنه قال: لو كان الدين بالرأي لكان أسفل الخف أولى بالمسح من أعلاه.»
//   out  «وعن علي رضي بعض أهل العلم عنه قال: لو كان الدين بالرأي …»
//
// The name-first walk passes «علي» (reached through «عن») and takes the next mention, which is
// «الله» inside the prayer; the name-only rewrite then puts the general speaker in its place.
//
// THE INVARIANT (the owner's): God's name is never replaced, dropped or parted from its formula,
// and each formula below is one piece — no word of it is part of a name that is generalised, and
// none is replaced. A prayer that closes the speaker's name is not his name, so it stays behind the
// general speaker («وقال بعض أهل العلم رحمه الله:»). A Companion whose whole frame becomes «وجاء في
// الأثر:» takes his prayer with it — that, and nothing else. Any other rewrite that would lose or
// split one of them is no rewrite: the frame stays as the model wrote it (removalBreaksSentence).
const SACRED_FORMULAS = Object.freeze([
  'رضي الله عنهما', 'رضي الله عنهم', 'رضي الله عنهن', 'رضي الله عنها', 'رضي الله عنه',
  'رحمهما الله', 'رحمهم الله', 'رحمهن الله', 'رحمها الله', 'رحمه الله',
  'صلى الله عليه وآله وسلم', 'صلى الله عليه وسلم', 'ﷺ',
  'عليهما السلام', 'عليهم السلام', 'عليها السلام', 'عليه السلام',
  'تبارك وتعالى', 'سبحانه وتعالى', 'سبحانه', 'عز وجل', 'جل وعلا', 'تعالى',
]);
const SACRED_FORMULA_RES = SACRED_FORMULAS.map((formula) => new RegExp(
  `(?<![\\p{Script=Arabic}\\p{M}])${formula.split(' ').join('\\s+')}(?![\\p{Script=Arabic}\\p{M}])`, 'gu'));
const DIVINE_NAME_WORD_RE = /(?<![\p{Script=Arabic}])(?:[وف]?[بك]?الله|[وف]?لله)(?![\p{Script=Arabic}])/gu;
function sacredCounts(text) {
  const plain = String(text ?? '').replace(ARABIC_DIACRITICS, '');
  return [...SACRED_FORMULA_RES, DIVINE_NAME_WORD_RE].map((re) => (plain.match(re) || []).length);
}
/** Would this rewrite lose, split or replace a formula or the divine name that the input carried? */
function rewriteCutsSacredText(sentence, attribution, rewritten) {
  if (!rewritten) return false; // a sentence that goes whole is not a rewrite
  const had = sacredCounts(sentence);
  const has = sacredCounts(rewritten);
  // «وجاء في الأثر:» replaces the Companion's whole frame, and his prayer goes with it — only that.
  const athar = /جاء في الأثر/u.test(rewritten) && !/جاء في الأثر/u.test(sentence)
    ? sacredCounts(sentence.slice(attribution.start, attribution.speakerEnd ?? attribution.end)) : null;
  // FOLLOWUP 49 item 1: a generalised speaker takes the closed list of prayers with the name (and nothing else of the sacred text goes).
  const prayers = !athar && speakerWasGeneralised(sentence, rewritten)
    ? sacredCounts((SPEAKER_PRAYER_TAIL_RE.exec((attribution.nameOnly
      ? sentence.slice(attribution.nameOnly.start, attribution.nameOnly.end)
      : sentence.slice(attribution.start, attribution.speakerEnd ?? attribution.end)).replace(ARABIC_DIACRITICS, '')) || [''])[0]) : null;
  return had.some((count, i) => has[i] < count - (athar ? athar[i] : prayers ? prayers[i] : 0));
}

function generalizeAttribution(sentence, attribution) {
  // ORDER 53 item 2: the verb stays and only the name is replaced; a vague «جاء في فتوى X» takes the owner's formula and what followed it stays byte for byte.
  if (attribution.verbCredit && attribution.nameOnly) {
    return sentence.slice(0, attribution.nameOnly.start) + 'بعض أهل العلم' + sentence.slice(attribution.nameOnly.end);
  }
  if (attribution.verbCredit && attribution.vagueFatwa) {
    return sentence.slice(0, attribution.vagueFatwa.from) + attribution.vagueFatwa.formula + sentence.slice(attribution.vagueFatwa.to);
  }
  const { before, head, claim: judged, rawClaim } = attributionParts(sentence, attribution);
  if (!before && !judged) return '';
  if (!judged) return head || before;
  // The reader's text. Shadows the judge's `claim` deliberately: from here down, `claim` is
  // what is delivered, and the seam the guards pin (`${head} ${claim}`) reads the reader's copy.
  const claim = readerClaim(rawClaim);
  // THIRD ORDER, STEP 6 — the measured five frames take a general speaker in the name's place.
  const speaker = generalSpeakerFor(sentence, attribution);
  if (speaker && attribution.nameOnly) {
    // [r44] (1) — name first with a question or a preposition in the frame: the name alone goes.
    return sentence.slice(0, attribution.nameOnly.start) + 'بعض أهل العلم'
      + sentence.slice(attribution.nameOnly.end);
  }
  if (speaker) {
    // [r44] (1) — THE NAME IS REPLACED AND NOTHING ELSE. What followed the speaker — the colon, the
    // preposition, «أنّ/أنّه», «إلى», «بـ», the ruling, the quotation — follows the general speaker
    // byte for byte; no particle is taken off it and none is added. The formula is the one the
    // owner's decision 2 fixed; only its colon is left to the text, which already has its own.
    const rest = sentence.slice(attribution.speakerEnd ?? attribution.end);
    const lead = speaker.replace(/:$/u, '') + (attribution.colonInside ? ':' : '');
    const line = lead + rest;
    // FOLLOWUP 49 item 1 (the owner's decision 5): the prayer that closed the name goes with it. [h46] kept it behind the general speaker («كما قال بعض أهل العلم رحمه الله») and that
    // read as a dua for nobody; a name that is NOT generalised keeps its prayer, because the sentence is not touched.
    // ORDER 50 item 1: a head that ends on a lone conjunction («و» / «ف», the detector stops the frame after it) and a formula that opens with its own «و» are one word, not two:
    // the formula's waw is the head's, written once («وقال بعض أهل العلم», «فقال بعض أهل العلم»), never «و وقال».
    if (head && /(?:^|\s)[وف]$/u.test(head) && /^و/u.test(line)) return head + line.slice(1);
    return head ? `${head} ${line}` : line;
  }
  // ر٤ §٢ — nothing in front of it, so the claim IS the sentence. See detachWeldedSubject.
  // COMPREHENSIVE 8-د, row 67 (the owner's: «وذكر ابن حجر عن الدارقطني أنه قال:» ⟸ «قال:»). MEASURED at bea348b: a credit whose verb is outside the five frames («ذكر»)
  // goes whole and what is left is a bare «قال: …» with no speaker, a frame with the name taken out of it. A saying verb left with nobody to say it takes the general
  // speaker, exactly as «وقال X:» does in the five frames; the words after the colon are untouched.
  if (!head) return givesBareSayingASpeaker(detachWeldedSubject(claim));
  return `${head} ${claim}`;
}
const BARE_SAYING_RE = /^\s*(?:[وف])?(?:قال|قالت)\p{M}*\s*:/u;
function givesBareSayingASpeaker(text) {
  const value = String(text ?? '');
  return BARE_SAYING_RE.test(value) ? value.replace(BARE_SAYING_RE, (m) => m.replace(/^(\s*)(?:[وف])?(?:قال|قالت)\p{M}*/u, '$1وقال بعض أهل العلم')) : value;
}

// ── THE LADDER IS GONE WITH ITS TWO RUNGS (owner, 18 Sep) ──
//
// answerNotices() existed to pick BETWEEN the two answer-level notices — rung 2 (the fiqh
// disclaimer) standing against rung 3 (the settled-knowledge assertion) — and to refuse to add
// what the text already carried. With both notices removed above, it had one empty array to
// return and two callers reading it, so it is deleted at both call sites rather than left as a
// function that answers nothing. Rung 1, the sentence mark, is removed at its own four call
// sites; see the note at tagWithLedger.

// ── E75 · THE PERSON ASKED ABOUT IS THE PERSON ANSWERED ABOUT ────────────────
//
// ── THE DEFECT, AS THE OWNER MET IT ──
// The reader asked about one scholar. The answer reported that it found no fatwa for a
// DIFFERENT scholar entirely. Nothing false was attributed and no rule in this file was broken,
// because every rule here asks «is this sourced?» and none of them asks «is this the right man?».
// The five checks below are that second question, and nothing else.
//
// ── WHY IT APPENDS AND NEVER REPLACES ──
// Two shapes deliver the free brain's answer. With STREAM_V1 off nothing has been emitted when
// this runs and the whole text could still be replaced; with it on, sentences are already on the
// reader's screen. A rung that replaced the answer would therefore be a rung that withdraws sent
// text on one of the two shapes, and a reviewer whose two levels disagree is the one thing the
// oracle contract at §٢ forbids. So this joins the answer-level notices — the ladder that may
// only APPEND — and both levels write the identical sentence. What a mismatch cannot do from
// here is un-say the answer; that decision belongs to the caller, which alone knows whether a
// byte has gone out.
//
// ── AND WHY IT IS NOT SUPPRESSED BY `truncated` ──
// The khilaf tail and the two honesty notices are held back when the answer did not finish,
// because they are statements ABOUT a complete answer. This one is a statement about WHO the
// answer is talking about, and a half-written answer about the wrong man is still about the
// wrong man. It is written outside that block, deliberately.
const IDENTITY_NOTICES = Object.freeze({
  MISMATCH: 'تنبيه: ما تقدّم يتحدّث عن غيرِ الشخصِ الذي سألتَ عنه، فلا تحمِلْه عليه.',
  UNRESOLVED: 'تنبيه: لم أتبيّنْ مَن تقصِد بالاسمِ الذي ذكرتَ، فما تقدّم ليس قولًا منسوبًا إليه.',
});

// «X ينطبق على أكثر من عالم عندنا — A وB» — THE CANDIDATES ARE NAMED, ALWAYS. An ambiguity
// notice that does not say between whom is the same guess it exists to refuse, made quietly.
function ambiguousIdentityNotice(name, candidates) {
  const both = candidates.join(' و');
  return 'تنبيه: «' + name + '» ينطبقُ على أكثرَ من عالِمٍ — ' + both
    + ' — ولم يتبيّنْ أيَّهم تقصِد، فلا تنسبْ ما تقدّم إلى أحدِهم بعينِه. أيَّهم تقصد؟';
}

// The registry row for a canonical id the plan settled on. `ids` are prefixes ending in ':',
// which is how this file's own rows are written, so the id is compared with that colon put back.
function authorityRuleForId(id) {
  const wanted = String(id || '').trim().toLowerCase();
  if (!wanted) return null;
  return AUTHORITY_SOURCES.find((rule) => rule.ids.some((prefix) => {
    const bare = String(prefix).replace(/:$/u, '').toLowerCase();
    return bare === wanted;
  })) || null;
}

// Whether a name — an alias, a display name — is written anywhere in this text. Same matcher
// detectAttribution's fallback uses, so «العباد» reaches «عبدالمحسن العباد» and not «العبادات».
//
// ── AND A NAME IS STILL THE NAME WITH A CONJUNCTION STUCK TO ITS FRONT ──
// MEASURED, on the one sentence this detector exists to let through. Arabic writes the second of
// two names as «وابن حجر الهيتمي» — one word — and a plain word boundary reads that waw as part
// of a different word and does not find him. The answer that correctly named BOTH Ibn Hajars was
// therefore judged to have named one, and the clarification the order requires would have been
// answered with a notice telling the reader it was not a clarification. That is over-blocking
// produced by orthography, and it fires on the exact red line the order draws.
//
// The prefixes are the closed set of single-letter Arabic proclitics and nothing else is allowed
// in front of the name. ONE optional letter, still behind a real word boundary: «إعجاز» cannot
// become «باز», because the character before the proclitic must still not be a letter.
const NAME_PROCLITICS = '[وفبلك]?';
function namesInText(text, name) {
  const alias = String(name || '').trim();
  if (!alias) return false;
  try {
    return new RegExp(
      '(?<![\\p{L}\\p{N}])' + NAME_PROCLITICS + aliasPattern(alias) + '(?![\\p{L}\\p{N}])', 'u',
    ).test(text);
  } catch { return false; }
}

// POSTSHIP ITEM 3 -- 2026-10-24 (row 6): the registered men a text names, by the same matcher as
// namesInText -- except that an alias found INSIDE a longer alias of another man is his name, not
// the short alias's owner's. «قال الشيخ عبدالله الفوزان» names Abdullah; it used to name Saleh too
// («الفوزان»), so an answer about Abdullah passed as naming Saleh when Saleh was asked about.
function authoritiesNamedIn(text) {
  const spans = [];
  for (const rule of AUTHORITY_SOURCES) {
    for (const name of rule.aliases) {
      const alias = String(name || '').trim();
      if (!alias) continue;
      let re;
      try {
        re = new RegExp('(?<![\\p{L}\\p{N}])' + NAME_PROCLITICS + aliasPattern(alias) + '(?![\\p{L}\\p{N}])', 'gu');
      } catch { continue; }
      for (const m of String(text).matchAll(re)) spans.push({ rule, at: m.index, end: m.index + m[0].length });
    }
  }
  const named = new Set();
  for (const span of spans) {
    const inside = spans.some((other) => other.rule !== span.rule && other.at <= span.at && other.end >= span.end
      && (other.end - other.at) > (span.end - span.at));
    if (!inside) named.add(span.rule.canonical);
  }
  return named;
}

/**
 * Was the identity the reader asked about respected by this answer?
 *
 * FIRES ONLY WHEN A REQUESTED AUTHORITY WAS ACTUALLY CARRIED. `requested` is null for every
 * question that merely mentions a scholar in passing — api/ask.js gates it on the plan's
 * post-veto `attributionMode`, not on the raw lexical capture, precisely so that «ذكر لي صديقي
 * أن ابن عثيمين…» arrives here as nothing at all. OVER-BLOCKING WOULD BE A NEW DEFECT: a
 * correct answer about the right man, and any answer to a question that named nobody, must come
 * out of here untouched.
 *
 * @param {string} answer  the reviewed text as it will be delivered
 * @param {{id?:string,name:string,status:string,candidates?:string[]}|null} requested
 * @returns {{respected:boolean, reason:string, notice:string}}
 */
// B4 P3-25: generated from lib/data/removed-sources.json person forms. This
// reviewer stays import-free; the attribution-trigger guard executes every live
// registry form against this snapshot, so a changed registry cannot drift here.
const REMOVED_IDENTITY_FORMS = new Set([
  '\u0639\u0645\u0631 \u0639\u0628\u062f \u0627\u0644\u0643\u0627\u0641\u064a',
  '\u0639\u0645\u0631 \u0639\u0628\u062f\u0627\u0644\u06a9\u0627\u0641\u064a',
  '\u0639\u0645\u0631 \u0639\u0628\u062f \u0627\u0644\u0643\u0627\u0641\u0649',
  '\u0639\u0645\u0631 \u0628\u0646 \u0639\u0628\u062f \u0627\u0644\u0643\u0627\u0641\u064a',
  '\u0639\u0645\u0631 \u0639\u0628\u062f \u0627\u0644\u0643\u0627\u0641\u064a \u0634\u062d\u0627\u062a\u0629',
].map((name) => normalizeArabic(name).replace(/\u06a9/gu, '\u0643')));

function requestedIdentityRespected(answer, requested) {
  const clear = { respected: true, reason: '', notice: '' };
  if (!requested || typeof requested !== 'object') return clear;
  const status = requested.status;
  if (status !== 'resolved' && status !== 'ambiguous' && status !== 'unresolved') return clear;
  const name = String(requested.name || '').trim();
  if (!name) return clear;
  if (REMOVED_IDENTITY_FORMS.has(normalizeArabic(name).replace(/\u06a9/gu, '\u0643'))) {
    return { respected: true, reason: 'removed-person-source-note', notice: '' };
  }
  const text = String(answer || '');
  if (!text) return clear;

  // WHO THE ANSWER ACTUALLY SPEAKS ABOUT: the registered men it names, by any of their aliases.
  // Reading the registry rather than the attributing verbs is deliberate — «لم أعثر على فتوى
  // للشيخ صالح الفوزان» credits nobody with anything and is exactly the sentence that has to be
  // caught, so a detector keyed on attribution frames would miss the measured case.
  // POSTSHIP ITEM 3: a short alias inside another man's longer name names that man (authoritiesNamedIn).
  const spoken = authoritiesNamedIn(text);

  if (status === 'ambiguous') {
    // BOTH MEN, OR THE AMBIGUITY WAS RESOLVED BY GUESSING. Nothing is asserted about which of
    // them is meant; the reader is told the question is still open and between whom.
    const candidates = (Array.isArray(requested.candidates) ? requested.candidates : [])
      .map((c) => String(c || '').trim()).filter(Boolean);
    if (candidates.length < 2) return clear;
    const named = candidates.filter((c) => namesInText(text, c));
    if (named.length === candidates.length) return clear;
    return {
      respected: false,
      reason: 'ambiguous-not-both-named',
      notice: ambiguousIdentityNotice(name, candidates),
    };
  }

  // ORDER 54 item 1: one of the three imams, asked by a short form («الإمام أحمد»), is a KNOWN man, not «nobody». Where the answer names him by any of his forms nothing was substituted; where it names
  // another registered man and not him, that is a mismatch (the resolved wording), never «لم أتبين من تقصد».
  const askedImam = status === 'ambiguous' ? '' : imamAskedMan(name);
  if (askedImam) {
    if (textNamesImam(text, askedImam) || !spoken.size) return clear;
    return { respected: false, reason: 'mismatch-another-authority', notice: IDENTITY_NOTICES.MISMATCH };
  }

  if (status === 'unresolved') {
    // A man was asked about and no registry knew him. The harm this catches is the NEAREST
    // MATCH: an answer that quietly speaks about a registered scholar instead. An answer that
    // names no registered man is left alone — it may be a perfectly honest general answer, and
    // appending a notice to it would be the over-blocking this order refuses.
    if (!spoken.size) return clear;
    // ── AND «INSTEAD» IS THE WHOLE WORD: A MAN IS NOT A SUBSTITUTE FOR HIMSELF ──────────
    //
    // MEASURED, on the owner's own witness: «ما حكم صلاة المرأة في المسجد؟ وما قول الشيخ ابن
    // عثيمين في ذلك؟» reaches this line with status 'unresolved' although ابن عثيمين is a man
    // AUTHORITY_SOURCES holds four aliases for. Nothing failed to know him: lib/ask-plan.js
    // matches the entity layer's surface «الشيخ ابن عثيمين» against the lexical capture «ابن
    // عثيمين» by EXACT equality, so the honorific alone empties `requestedAuthorityId`, and the
    // status api/ask.js computes from that id reads 'unresolved' for a man read correctly twice
    // over. The answer then credited him properly — his wording, his source — and this rung
    // appended «لم أتبيّنْ مَن تقصِد بالاسمِ الذي ذكرتَ، فما تقدّم ليس قولًا منسوبًا إليه»
    // underneath it. Two contradictory sentences in one answer, and the false one is ours.
    //
    // SO THE BRANCH IS READ AS IT IS WRITTEN. It catches a SUBSTITUTION — an answer about
    // somebody ELSE. Where the man the answer speaks about IS the man the reader asked about,
    // nothing was substituted and there is nothing to warn of, whatever an upstream resolver
    // made of his name. `authorityRule` is the same alias matcher the RESOLVED branch below
    // already trusts for this exact question, and its `normalizeArabic` strips the honorific
    // itself — so no second notion of «the same man» is invented here.
    //
    // AND THE CATCH IS NOT LOOSENED. The case this branch was built for is an answer that
    // reports an absence about a man the reader never named; there the asked name is one no
    // registry knows, `askedRule` is null, and the notice fires exactly as before.
    const askedRule = authorityRule(name);
    if (askedRule && spoken.has(askedRule.canonical)) return clear;
    return { respected: false, reason: 'unresolved-substituted', notice: IDENTITY_NOTICES.UNRESOLVED };
  }

  // RESOLVED. The asked man is known by id where the registry holds him, and by his name where
  // it does not — a historical scholar has no portal and never will, and «not in the registry»
  // must not mean «cannot be the subject of an answer».
  const askedRule = authorityRuleForId(requested.id) || authorityRule(name);
  const asked = askedRule ? askedRule.canonical : '';
  const answerNamesHim = askedRule
    ? spoken.has(askedRule.canonical)
    : namesInText(text, name);
  if (answerNamesHim) return clear;

  // HE IS NOT IN IT, AND SOMEBODY ELSE IS. Both halves are required. An answer that names NO
  // registered man has not swapped anybody for him — it is an unattributed answer, which is
  // what the notices above this one are for — and calling that a swap would fire on most of the
  // general answers this application writes.
  const others = [...spoken].filter((who) => who !== asked);
  if (!others.length) return clear;
  return { respected: false, reason: 'mismatch-another-authority', notice: IDENTITY_NOTICES.MISMATCH };
}

// AA-64 -- THE SOURCE IS NAMED ONCE, AND WHAT THE SENTENCE DOES NOT SAY IS WHAT ARRIVES.
//
// This tail is welded onto a sentence the reviewer has just kept, and it is welded beside a
// card head that already draws the same title (api/ask.js:525 buildSourceTag, :575
// buildBookTag, chosen later by pickReaderCards). Its only guard against repeating itself
// was at the two call sites and it compared the URL and the DATE -- never the title -- so a
// sentence that already named its source got a second naming welded on, under a card head
// carrying a third.
//
// THE RULE: the tail carries the fields the sentence does not already carry, and nothing
// else. NOTHING IS DELETED -- a fact the sentence does not hold still arrives, in the order
// it always arrived in. NOT ONE BYTE OF A READER-VISIBLE LITERAL CHANGES: the opening word
// and the separator are the same strings, and a sentence that names none of the three gets
// exactly the tail it got before, byte for byte.
//
// The url-and-date short circuit that used to live at the call sites is kept here, whole:
// a sentence quoting the page and the date has said the whole of this tail whatever it
// calls the source, and that has been true since this function was written.
//
// `sentence` is optional. Called with one argument -- as guards/domain-contract-guard.cjs
// does -- this returns the full tail, which is what it always returned.
function sourceTail(evidence, sentence) {
  const said = String(sentence == null ? '' : sentence);
  const label = evidence.title || evidence.scholar || evidence.id;
  const hasUrl = !!evidence.url && said.includes(evidence.url);
  const hasDate = !!evidence.date && said.includes(evidence.date);
  if (hasUrl && hasDate) return '';
  // Whole-word containment on the folded text, which is the idiom this file already uses
  // for exactly this hazard (containsWholeWords, above): a title that is a prefix of a
  // longer word in the sentence has not been named by it.
  const named = containsWholeWords(normalizeArabic(said), normalizeArabic(label));
  const parts = [];
  if (!named) parts.push(label);
  if (!hasUrl) parts.push(evidence.url);
  if (!hasDate) parts.push(evidence.date);
  if (!parts.length) return '';
  return `المصدر: ${parts.join(" — ")}`;
}

function dynamicEvidenceFor(sentence, evidence) {
  return evidence.find((item) => {
    if (!item.url || !item.date || !supportsSentence(sentence, item)) return false;
    try { return new URL(item.url).protocol === 'https:'; } catch { return false; }
  }) || null;
}

// ── ع-٥٥ — THE SECOND LICENCE: A BOOK WHOSE AUTHOR IS THE MAN NAMED ────────────
//
// WHAT WAS MEASURED, AND WHY THIS BRANCH HAD TO EXIST. `officialSourceFor` opens with
// `if (!rule) return false`, and `attributedEvidenceFor` joined its three conditions with `&&`.
// So the ONLY name this reviewer could license was one of the twenty-one rows of the registry
// above — every one of them a living scholar with a fatwa portal. A sentence reading
// «قال ابن قدامة المقدسي» with his own page of المغني among this turn's evidence lost the
// attribution, because ابن قدامة has no portal and never will. That strip was not a safety
// margin: it was the reviewer deleting a credit the evidence in its own hands proved.
//
// THE RULE, WHOLE. A sentence that names a man keeps his name when a page in THIS turn's hands
// bears that name — either a fatwa of his on his own domain (the branch above, untouched), or
// an atom of a book he wrote (this one). Anything else still has the name taken off it.
//
// WHY ALL FOUR CONDITIONS, AND WHY NOT ONE OF THEM FEWER:
//
//   * `kind` — a library atom and nothing else. `author` is a field any row shape could grow,
//     and a live web result carrying a byline is not a book that man wrote.
//   * A NON-EMPTY author after normalisation. An atom whose author the service did not send
//     normalises to '', and '' must match nothing at all: `containsWholeWords` on an empty
//     needle and an equality against '' are both doors that would license every name there is.
//   * THE NAME, matched exactly the way `authorityRule` matches an alias — normalise both
//     sides, then equality or whole-word containment in either direction. «ابن قدامة» has to
//     reach «ابن قدامة المقدسي» while «الراجحي» must not reach «آل الشيخ». Same hazard as
//     the registry's, so the same idiom rather than a second one written from scratch.
//   * `supportsSentence` — UNCHANGED and unrelaxed. The author's name proves the man wrote the
//     book; only the overlap proves this sentence is what the page actually holds.
//
// AND A FLOOR THE REGISTRY BRANCH DOES NOT NEED. That branch is bounded by twenty-one rows
// written by hand. This one is bounded by whatever a shelf of books happens to be authored by,
// which is an open set. A one-word claim — «قال أحمد» — whole-word-matches أحمد بن حنبل,
// أحمد شاكر and every other أحمد on the shelf, so one word licenses nothing here.
//
// WHY THE KIND IS A LITERAL AND NOT AN IMPORT. This module is PURE BY CONTRACT: its mutant
// harness (guards/output-reviewer-mutant-lib.cjs) copies THIS FILE ALONE into a temp directory
// and imports it, so a single relative specifier makes every mutant twin fail to resolve —
// measured, ERR_MODULE_NOT_FOUND — and seven guards assert `mutant.loaded`. The literal is
// therefore declared here and PINNED: guards/lib-book-contract-guard.cjs section F reads it out
// of this file and out of lib/free-brain/loop.js and fails if the two ever differ.
const LIB_BOOK_KIND = 'lib_book';

// ORDER 53 item 2: «وهو اختيار X» / «ونص X على» / «ورجح X» in a unit whose cited book IS X's own is the author's own word, not a credit nothing stands behind (the 3.4b control of
// speed-pipes: "the author's own choice is released"). A whole name must be the author's name or run in it; a one-word name (a nisba) must be the author's LAST word.
function ownBookChoiceEvidenceFor(attribution, evidence) {
  if (!attribution.verbCredit) return null;
  const claimed = normalizeArabic(attribution.claimed).split(' ').filter(Boolean);
  if (!claimed.length) return null;
  return evidence.find((item) => {
    if (item.kind !== LIB_BOOK_KIND || item.innerQuote) return false;
    const author = normalizeArabic(item.author).split(' ').filter(Boolean);
    if (!author.length) return false;
    return claimed.length === 1 ? author[author.length - 1] === claimed[0] : containsWholeWords(author.join(' '), claimed.join(' '));
  }) || null;
}

function bookAuthorEvidenceFor(sentence, attribution, evidence) {
  const claimed = normalizeArabic(attribution.claimed);
  // A BW2 citation identifies a specific catalogue record, including authors
  // catalogued under a single name. The same passage must support the statement.
  if (claimed) {
    const own = evidence.find((item) => item.kind === LIB_BOOK_KIND && !item.innerQuote
      && item.authorRole !== 'compiler' && item.catalogueAuthor
      && claimed === normalizeArabic(item.catalogueAuthor)
      && supportsSentence(sentence, item));
    if (own) return own;
  }
  if (claimed.split(' ').filter(Boolean).length < 2) return null;   // ONE_WORD_LICENSES_NOTHING
  return evidence.find((item) => {
    if (item.kind !== LIB_BOOK_KIND) return false;
    if (item.innerQuote) return false; // FOLLOWUP 49 item 9: an atom inside a quotation holds another man's words
    if (item.authorRole === 'compiler') return false; // ITEM A-3 (brain35, 2026-11-06; DIAG 35.1): a compiler's name licenses no ruling to him
    const author = normalizeArabic(item.author);
    if (!author) return false;
    const named = author === claimed
      || containsWholeWords(author, claimed)
      || containsWholeWords(claimed, author)
      || sameManByNameForm(item.author, attribution.claimed);
    return named && supportsSentence(sentence, item);
  }) || null;
}

// ── ITEM A-3 (brain35, 2026-11-06; DIAG 35.1) — THE SIGNATURE INSIDE A COMPILED WORK LICENSES THE SIGNER ──
//
// MEASURED (Q27): the passage of «فتاوى إسلامية» (compiled by al-Musnad) ends «… وقد أفتى بما ذكرنا جماعة من أهل العلم …
// اللجنة الدائمة ***»: the issuer is the Permanent Committee and the catalog's author is the compiler. The compiler's name
// licenses nothing (bookAuthorEvidenceFor, above); the name that stands as the passage's SIGNATURE -- followed by the
// compiler's «***» mark, or closing the passage -- licenses a credit to the signer when the passage supports the sentence.
// Compiler rows only: an author's own book never carries another man's signature.
const SIGNATURE_MARK_RE = /\s*(?:\*{2,}|$)/u;
function signatureEvidenceFor(sentence, attribution, evidence) {
  const claimed = normalizeArabic(attribution.claimed);
  if (!claimed || claimed.split(' ').filter(Boolean).length < 2) return null; // ONE_WORD_LICENSES_NOTHING
  return evidence.find((item) => {
    if (item.kind !== LIB_BOOK_KIND || item.authorRole !== 'compiler' || item.innerQuote) return false;
    // the «***» mark does not survive normalizeArabic, so the test runs on the passage with its diacritics off and the name
    // folded word by word (alef / ta marbuta forms), the way the claim is folded
    const passage = String(item.snippet || '').replace(ARABIC_DIACRITICS, '');
    if (!passage.trim()) return false;
    const nameWords = String(attribution.claimed || '').replace(ARABIC_DIACRITICS, '').trim().split(/\s+/u).filter(Boolean);
    if (nameWords.length < 2) return false;
    const folded = (w) => w.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&').replace(/[أإآا]/gu, '[أإآا]').replace(/[ةه]/gu, '[ةه]').replace(/[ىي]/gu, '[ىي]');
    const signed = new RegExp('(?:^|\\s)' + nameWords.map(folded).join('\\s+') + SIGNATURE_MARK_RE.source, 'u');
    return signed.test(passage) && supportsSentence(sentence, item);
  }) || null;
}

// ── ع-٩٧ — THE THIRD LICENCE: ONE MAN, TWO WAYS OF WRITING HIS NAME ─────────
//
// WHAT WAS MEASURED. The two licences above match a claimed name against an author by
// `containsWholeWords`, which asks for the claim to sit inside the author's name (or the author's
// inside the claim) as an ADJACENT RUN of whole words. That is right for «ابن قدامة» reaching
// «ابن قدامة المقدسي» and it is silent for a man the shelf files under a different form of the
// same name: «ابن عباس» is «عبد الله بن عباس» on the shelf, and neither string is a run inside
// the other, so a real credit was struck off. Measured over the frozen بن باز corpus (first 3000
// records, 254 distinct claimed names × 2911 shelf authors = 739,394 pairs): 27 pairs kept
// before, 44 after, +17 true men, ZERO wrong men, ZERO true attributions lost.
//
// WHY A TABLE OF NINE MEN AND NOT A RULE. Three rules were measured and two were thrown away.
// REPLACING `containsWholeWords` with this mechanism destroys 20 correct attributions and gains
// nothing. STRIPPING the cited name down to its proper-noun core before matching («الشيخ»,
// «رحمه الله», «له», «به», the prose tail) costs 6 true pairs and wins 0, because most captured
// claims are whole clauses and cutting the clause cuts the name out of reach — and because
// «مالك رحمه الله» reduces to one word, which the floor at `bookAuthorEvidenceFor` refuses and
// must go on refusing. What is left is a hand-written table, adjudicated man by man, and it is
// deliberately a CLOSED list: nine men, no rule that generalises to a tenth.
//
// TWO CONDITIONS CARRY THE ZERO IN «ZERO WRONG MEN», AND NEITHER MAY BE DROPPED:
//
//   * THE ADJACENT RUN. A form matches a name only as a run of consecutive whole words. Scatter
//     the words and «عبد العزيز الراجحي» reaches «عبد العزيز بن فيصل الراجحي», who is another man.
//   * THE UNIQUE MAN — `hits.size === 1`. A form that lands on two rows resolves to NOBODY. A
//     name shared by several men names none of them, and this is the only thing standing between
//     a shared kunya and a confident false credit.
//
// AND IT CAN ONLY ADD. It is the last clause of an `||`, so every name the two licences above
// keep today is still kept, and the intersection test `supportsSentence` still has to pass after
// it. It widens who may be credited; it never widens what a page may be said to hold.
//
// IT IS INLINED, LIKE EVERYTHING ELSE HERE, AND FOR THE REASON GIVEN AT :48-50 — this module is
// pure by contract and its mutant harness copies the file alone into a temp directory. The
// mechanism below is lib/source-registry.js's own `foldName`/`containsWords`/`resolveScholar`,
// copied rather than imported. guards/name-form-match-guard.cjs pins every row of the table.
const NAME_FORM_ROWS = Object.freeze([
  Object.freeze({ man: 'man-ibn-abd-al-barr', forms: Object.freeze(['\u0627\u0628\u0646 \u0639\u0628\u062f \u0627\u0644\u0628\u0631', '\u0623\u0628\u0648 \u0639\u0645\u0631 \u0627\u0628\u0646 \u0639\u0628\u062f\u0627\u0644\u0628\u0631']) }),
  Object.freeze({ man: 'man-ibn-masud', forms: Object.freeze(['\u0639\u0628\u062f \u0627\u0644\u0644\u0647 \u0628\u0646 \u0645\u0633\u0639\u0648\u062f \u0627\u0644\u0633\u0646\u064a', '\u0627\u0628\u0646 \u0645\u0633\u0639\u0648\u062f', '\u0644\u0647 \u0627\u0628\u0646 \u0645\u0633\u0639\u0648\u062f', '\u0628\u0647 \u0627\u0628\u0646\u064f \u0645\u0633\u0639\u0648\u062f\u064d']) }),
  Object.freeze({ man: 'man-ibn-al-athir', forms: Object.freeze(['\u0627\u0628\u0646 \u0627\u0644\u0623\u062b\u064a\u0631\u060c \u0623\u0628\u0648 \u0627\u0644\u0633\u0639\u0627\u062f\u0627\u062a', '\u0623\u0628\u0648 \u0627\u0644\u0633\u0639\u0627\u062f\u0627\u062a \u0628\u0646 \u0627\u0644\u0623\u062b\u064a\u0631']) }),
  Object.freeze({ man: 'man-ibn-abbas', forms: Object.freeze(['\u0639\u0628\u062f \u0627\u0644\u0644\u0647 \u0628\u0646 \u0639\u0628\u0627\u0633', '\u0627\u0628\u0646 \u0639\u0628\u0627\u0633']) }),
  Object.freeze({ man: 'man-ibn-hazm', forms: Object.freeze(['\u0627\u0628\u0646 \u062d\u0632\u0645', '\u0623\u0628\u0648 \u0645\u062d\u0645\u062f \u0628\u0646 \u062d\u0632\u0645 \u0627\u0644\u0625\u0645\u0627\u0645 \u0627\u0644\u0645\u0634\u0647\u0648\u0631']) }),
  Object.freeze({ man: 'man-ahmad', forms: Object.freeze(['\u0623\u062d\u0645\u062f \u0628\u0646 \u062d\u0646\u0628\u0644', '\u0623\u062d\u0645\u062f \u0631\u062d\u0645\u0647 \u0627\u0644\u0644\u0647']) }),
  Object.freeze({ man: 'man-malik', forms: Object.freeze(['\u0645\u0627\u0644\u0643 \u0628\u0646 \u0623\u0646\u0633', '\u0645\u0627\u0644\u0643 \u0631\u062d\u0645\u0647 \u0627\u0644\u0644\u0647', '\u0645\u0627\u0644\u0643 \u0641\u064a \u0645\u0633\u0627\u0626\u0644 \u0642\u0644\u064a\u0644\u0629']) }),
  Object.freeze({ man: 'man-ibn-taymiyya', forms: Object.freeze(['\u0627\u0628\u0646 \u062a\u064a\u0645\u064a\u0629', '\u0627\u0644\u0634\u064a\u062e \u062a\u0642\u064a \u0627\u0644\u062f\u064a\u0646 \u0623\u062d\u0645\u062f \u0628\u0646 \u062a\u064a\u0645\u064a\u0629 \u0631\u062d\u0645\u0647 \u0627\u0644\u0644\u0647 \u0645\u0645\u0646 \u064a\u0646\u0643\u0631 \u0630\u0644\u0643']) }),
  Object.freeze({ man: 'man-al-rajihi', forms: Object.freeze(['\u0639\u0628\u062f \u0627\u0644\u0639\u0632\u064a\u0632 \u0627\u0644\u0631\u0627\u062c\u062d\u064a', '\u0639\u0628\u062f\u0627\u0644\u0639\u0632\u064a\u0632 \u0627\u0644\u0631\u0627\u062c\u062d\u064a']) }),
]);
const NAME_FORM_MIN_FORM_WORDS = 2;

function nameFormFold(value) {
  return String(value == null ? '' : value)
    .replace(/[\u064b-\u0652\u0670\u0640]/gu, '')
    .replace(/[.\u06d4\u060c,]/gu, ' ')
    .replace(/[\u0622\u0623\u0625\u0671]/gu, '\u0627')
    .replace(/[\u0649\u06cc]/gu, '\u064a')
    .replace(/\u0629/gu, '\u0647')
    .replace(/\s+/gu, ' ')
    .trim();
}

function nameFormRun(nameWords, formWords) {
  if (!formWords.length || formWords.length > nameWords.length) return false;
  for (let i = 0; i + formWords.length <= nameWords.length; i += 1) {
    let hit = true;
    for (let k = 0; k < formWords.length; k += 1) {
      if (nameWords[i + k] !== formWords[k]) { hit = false; break; }
    }
    if (hit) return true;
  }
  return false;
}

function nameFormMan(nameRaw) {
  const folded = nameFormFold(nameRaw);
  if (folded.length < 3) return '';
  const nameWords = folded.split(' ').filter(Boolean);
  const hits = new Set();
  for (const row of NAME_FORM_ROWS) {
    for (const form of row.forms) {
      const wanted = nameFormFold(form);
      if (!wanted) continue;
      const formWords = wanted.split(' ').filter(Boolean);
      const exact = folded === wanted;
      const partial = formWords.length >= NAME_FORM_MIN_FORM_WORDS && nameFormRun(nameWords, formWords);
      if (exact || partial) { hits.add(row.man); break; }
    }
  }
  return hits.size === 1 ? [...hits][0] : '';   // A NAME SHARED BY TWO MEN NAMES NEITHER
}

function sameManByNameForm(authorRaw, claimedRaw) {
  const man = nameFormMan(authorRaw);
  return Boolean(man && man === nameFormMan(claimedRaw));
}


// ── البند ٤ · THE FOURTH LICENCE: A CREDIT THAT NAMES THE BOOK AS WELL AS THE MAN ──
//
// MEASURED, 18 September 2026, the moment البند ٤ made the general path examine credits at all:
// guards/lib-book-contract-guard.cjs drives a turn that quotes a library row and writes the
// most careful citation a model can write —
//
//   «قال ابنُ قدامةَ في المغني: الماءُ الطهورُ هو الباقي على أصلِ خِلقتِه. [[1]]»
//
// — with the row that says it right there in the evidence. The frame captures the claim as
// «ابن قدامه في المغني», four words; the row’s author is «ابن قدامه المقدسي». Neither string
// is an adjacent run inside the other, so the licence above declined and the man was struck off
// his own page. NAMING THE BOOK MADE THE CREDIT LESS CREDIBLE THAN NOT NAMING IT.
//
// «الخطأُ في نزعِ نسبةٍ صادقةٍ أشدُّ من الخطأِ في إبقائِها.» So the book is taken out of the claim
// and what is left is matched as a name — and ONLY when the book named is THIS ROW’S OWN.
//
// THE «ZERO WRONG MEN» PROPERTY IS NOT WEAKENED, AND HERE IS WHY IT CANNOT BE. Both halves must
// land on the SAME row: the claim must name that row’s book as an adjacent run of whole words,
// AND the remainder must match that row’s author by the same three tests used above, AND
// `supportsSentence` must still hold. Crediting the wrong man would require his name to sit in
// a claim that names this book, on a row whose passage carries this sentence.
//
// AND IT CAN ONLY ADD. It is the last term of an `||`: every credit kept today is still kept,
// and every credit struck today is still struck unless it names a book that is in this turn’s
// hands. The two-word floor is re-applied to the REMAINDER, so a claim reducing to one word
// licenses nothing, exactly as `ONE_WORD_LICENSES_NOTHING` requires of the licence above.
//
// `sameManByNameForm` is deliberately NOT consulted here. Its table is adjudicated on names as
// written, and the remainder below is a normalised string; passing one for the other would be
// asking a closed list a question it was not measured on. It stays the third licence’s alone.
function bookAndAuthorEvidenceFor(sentence, attribution, evidence) {
  const claimed = normalizeArabic(attribution.claimed);
  if (!claimed) return null;
  return evidence.find((item) => {
    if (item.kind !== LIB_BOOK_KIND) return false;
    if (item.innerQuote) return false; // FOLLOWUP 49 item 9
    const author = normalizeArabic(item.author);
    const book = normalizeArabic(item.bookTitle);
    if (!author || !book) return false;
    if (!containsWholeWords(claimed, book)) return false;
    const head = claimWithoutBookTitle(claimed, book);
    if (head.split(' ').filter(Boolean).length < 2) return false;   // ONE_WORD_LICENSES_NOTHING
    const named = author === head
      || containsWholeWords(author, head)
      || containsWholeWords(head, author);
    return named && supportsSentence(sentence, item);
  }) || null;
}

/**
 * The claim with THIS row’s book title taken out of it, and the particle that introduced the
 * book with it. Both strings are already normalised. Returns '' when the run is not there.
 */
function claimWithoutBookTitle(claimed, book) {
  const words = claimed.split(' ').filter(Boolean);
  const bookWords = book.split(' ').filter(Boolean);
  if (!bookWords.length) return '';
  for (let at = 0; at + bookWords.length <= words.length; at += 1) {
    if (!bookWords.every((word, k) => words[at + k] === word)) continue;
    const head = words.slice(0, at);
    // «في» / «من» introduced the book and has no object once the book is gone.
    if (head.length && (head[head.length - 1] === 'في' || head[head.length - 1] === 'من')) head.pop();
    return head.concat(words.slice(at + bookWords.length)).join(' ').trim();
  }
  return '';
}
// ── FOLLOWUP 49 item 6 (the owner's decision 9) · A NAME THAT JOINS THE MAN THE TITLE NAMES TO THE ROW'S OWN AUTHOR IS NOBODY'S NAME ──────────────────────────────────────────────────────────
// MEASURED (the 3 Oct production text at 48, «هل يستحب صيام ست من شوال؟»): «وفصل ابن قدامة الطيار ذلك: …» under the card «وبل الغمامة في شرح عمدة الفقه لابن قدامة — عبد الله الطيار».
// The title names ابن قدامة (whose matn «عمدة الفقه» it comments on) and the row's author is عبد الله الطيار; the writer welded the two. The reviewer did NOT license that name (none of the three
// licences reaches it: «فصل» is no credit frame, so the sentence was never examined as a credit at all). The rule: where a row of this turn is a library book whose TITLE names a man («لابن X»
// or «للإمام X») who is not its author, a run of whole words in a sentence that is that man's name followed by the end of the author's name («ابن قدامة الطيار»، «ابن قدامة عبد الله الطيار») is
// no man at all: it is read as a credit nothing supports, whatever the verb in front of it is, and the speaker is generalised as every unsupported name is («وفصل بعض أهل العلم ذلك:»).
// Derived from the rows in hand, never from a list of names; the author who IS the man the title names («المغني لابن قدامة» — ابن قدامة المقدسي) is left alone.
function mergedBookNameRuns(evidence) {
  const runs = [];
  for (const item of evidence) {
    if (item.kind !== LIB_BOOK_KIND) continue;
    const title = normalizeArabic(item.bookTitle);
    const author = normalizeArabic(item.author);
    if (!title || !author) continue;
    const authorWords = author.split(' ').filter(Boolean);
    const owners = [];
    for (const m of title.matchAll(/(?:^| )لابن (\S+)/gu)) owners.push(['ابن', m[1]]);
    for (const m of title.matchAll(/(?:^| )للامام (\S+)/gu)) owners.push([m[1]]);
    for (const owner of owners) {
      if (owner.some((word) => word.length < 2)) continue;
      if (containsWholeWords(author, owner.join(' '))) continue; // the author IS the man the title names
      for (let k = 1; k <= authorWords.length; k += 1) runs.push({ words: owner.concat(authorWords.slice(-k)), claimed: owner.concat(authorWords.slice(-k)).join(' ') });
    }
  }
  return runs.sort((a, b) => b.words.length - a.words.length);
}
function generaliseMergedBookName(sentence, evidence) {
  const runs = mergedBookNameRuns(evidence);
  if (!runs.length) return null;
  const toks = [...String(sentence).matchAll(/[\p{L}\p{M}\p{N}]+/gu)].map((m) => ({ start: m.index, end: m.index + m[0].length, fold: normalizeArabic(m[0]) }));
  for (const run of runs) {
    for (let i = 0; i + run.words.length <= toks.length; i += 1) {
      // the first word may carry a conjunction («وابن قدامة الطيار»): it stays
      const first = toks[i].fold;
      const lead = first === run.words[0] ? 0 : ((first === 'و' + run.words[0] || first === 'ف' + run.words[0]) ? 1 : -1);
      if (lead < 0 || !run.words.every((word, k) => (k === 0 ? lead >= 0 : toks[i + k].fold === word))) continue;
      let from = toks[i].start;
      if (lead) { from += 1; while (/\p{M}/u.test(sentence[from] || '')) from += 1; }
      const text = sentence.slice(0, from) + 'بعض أهل العلم' + sentence.slice(toks[i + run.words.length - 1].end);
      return { text, claimed: run.claimed };
    }
  }
  return null;
}


// ── ITEM A-6 (brain35, 2026-11-06; DIAG REFS-RULE; the owner's decision of 2026-11-06: option B, narrow) ──────
//
// A scholar QUOTED IN a secondary source was licensed by nothing: the four licences above ask the row to BE his
// (its registry authority, its author, its book, his own choice), so «قال الملا علي القاري …» over al-'Ajluni's
// «كشف الخفاء», which reports al-Qari's words, was held. The hold is right about the authorship and wrong about the
// reader: Q33 opened on «خالفه الملا علي القاري» with the unit that named his opponent gone (DIAG 35.4 / REFS-RULE).
//
// OPTION B, AS THE OWNER NARROWED IT. A mediated credit is licensed when the mediation is WRITTEN DOWN:
//   (a) the sentence carries a mediation cue -- «نقل X عن Y», «ذكر X أن Y», «كما في <book>», «نقل عن Y»;
//   (b) the row's passage names Y within SAME_SENTENCE_CHARS of the statement's first content words (one sentence of
//       that page speaks of this man and this matter, not two paragraphs apart);
//   (c) the released wording KEEPS the cue: a bare «قال Y» is not released as it stands. Where (b) holds and X is the
//       row's own author or publisher, the reviewer writes the cue in -- «نقل X عن Y أنه قال …» -- and the unit goes
//       out mediated; where it does not, the unit stays held exactly as today.
// Nothing else is widened: the name still has to be on the page, the page still has to support the sentence, and a
// sentence that names nobody (Q32's «زاد أكثرهم») is untouched by all of this.
export const SAME_SENTENCE_CHARS = 220;
const MEDIATION_ANCHOR_WORDS = 4;
const NAME_RUN = '[\\p{Script=Arabic}][\\p{Script=Arabic}\\p{M}\\s]{1,40}?';
const MEDIATOR_VERBS = '(?:نقل|نقله|نقلها|نقلت|ذكر|ذكرت|حكى|أورد|روى)';
// «نقل العجلوني عن القاري …» / «ذكر ابن حجر أن النووي …»
const MEDIATION_PAIR_RE = new RegExp('(?<![\\p{Script=Arabic}\\p{M}])(?:[وف])?' + MEDIATOR_VERBS
  + '\\s+(?<mediator>' + NAME_RUN + ')\\s+(?:عن|أن)\\s+(?<inner>' + NAME_RUN + ')(?=\\s|$|[:،.؛])', 'u');
// «نقل عن القاري …» -- the mediator is the row itself
const MEDIATION_BARE_RE = new RegExp('(?<![\\p{Script=Arabic}\\p{M}])(?:[وف])?' + MEDIATOR_VERBS
  + '\\s+عن\\s+(?<inner>' + NAME_RUN + ')(?=\\s|$|[:،.؛])', 'u');
// «كما في كشف الخفاء» / «كما عند العجلوني»
const MEDIATION_BOOK_RE = new RegExp('(?<![\\p{Script=Arabic}\\p{M}])كما\\s+(?:في|عند)\\s+(?<book>' + NAME_RUN + ')(?=\\s|$|[:،.؛])', 'u');
const MEDIATION_NAME_TITLES = new Set(['الملا', 'الشيخ', 'الامام', 'العلامه', 'الحافظ', 'ابن', 'ابي', 'ابو', 'الدكتور', 'سماحه', 'فضيله']);
/** The mediation cue a sentence carries: { mediator, inner } | { book } | null. The bare form names no mediator. */
export function mediationCueIn(sentence) {
  const text = String(sentence ?? '');
  const bare = MEDIATION_BARE_RE.exec(text);
  if (bare?.groups?.inner) return { mediator: '', inner: bare.groups.inner.trim() };
  const pair = MEDIATION_PAIR_RE.exec(text);
  if (pair?.groups?.inner) return { mediator: pair.groups.mediator.trim(), inner: pair.groups.inner.trim() };
  const book = MEDIATION_BOOK_RE.exec(text);
  if (book?.groups?.book) return { book: book.groups.book.trim() };
  return null;
}
/** The folded forms of a claimed name a page may carry: the whole name, then its distinctive words (titles off). */
function nameForms(claimed) {
  const folded = normalizeArabic(String(claimed || '')).trim();
  if (!folded) return [];
  const words = folded.split(' ').filter(Boolean).filter((w) => !MEDIATION_NAME_TITLES.has(w));
  return [...new Set([folded, ...words.filter((w) => w.length >= 4)])];
}
const nameishMatch = (a, b) => {
  const x = normalizeArabic(String(a || '')).trim();
  const y = normalizeArabic(String(b || '')).trim();
  if (!x || !y) return false;
  return x === y || containsWholeWords(x, y) || containsWholeWords(y, x);
};
/** Is the cue's mediator this row -- its author, its publisher or its book? */
function mediatorIsRow(mediator, item) {
  return [item.author, item.scholar, item.bookTitle, item.title].some((field) => nameishMatch(field, mediator));
}
/** (b): the row's passage names Y within SAME_SENTENCE_CHARS of the statement's first content words. */
function mediatedNear(item, claimed, statement) {
  const passage = normalizeArabic(String(item.snippet || ''));
  if (!passage) return false;
  const names = nameForms(claimed);
  const anchors = tokens(statement).slice(0, MEDIATION_ANCHOR_WORDS);
  if (!names.length || !anchors.length) return false;
  const at = (needle) => { const out = []; for (let i = passage.indexOf(needle); i !== -1; i = passage.indexOf(needle, i + 1)) out.push(i); return out; };
  const nameAt = names.flatMap(at);
  if (!nameAt.length) return false;
  return anchors.some((word) => at(word).some((i) => nameAt.some((j) => Math.abs(i - j) <= SAME_SENTENCE_CHARS)));
}
const statementOf = (sentence, attribution) => {
  const text = String(sentence ?? '');
  const end = Number.isInteger(attribution && attribution.end) ? attribution.end : 0;
  const rest = text.slice(end).trim();
  return rest || text;
};
/** THE MEDIATED LICENCE (a + b + c): the row a sentence's own mediation cue rests on, or null. */
export function mediatedEvidenceFor(sentence, attribution, evidence) {
  const cue = mediationCueIn(sentence);
  if (!cue) return null;
  if (cue.inner && !nameishMatch(cue.inner, attribution.claimed)) return null;
  const statement = statementOf(sentence, attribution);
  return (Array.isArray(evidence) ? evidence : []).find((item) => {
    if (!item || !item.snippet) return false;
    if (cue.mediator && !mediatorIsRow(cue.mediator, item)) return false;
    if (cue.book && !mediatorIsRow(cue.book, item)) return false;
    return mediatedNear(item, attribution.claimed, statement) && supportsSentence(sentence, item);
  }) || null;
}
// The mediator a row can stand as: its own author, else its publisher (an official site's scholar is not a mediator of
// another man's words -- the registry licence above is his).
const mediatorNameOf = (item) => String((item && (item.author || item.bookTitle)) || '').trim();
const MEDIATION_REWRITE_VERBS = new Set(['قال', 'ذكر', 'أفتى', 'قرر', 'رجح', 'نص']);
/**
 * (c): a bare «قال Y» whose row carries Y beside the statement is RELEASED WITH THE CUE WRITTEN IN. Only a verb-first
 * frame is rewritten («قال Y …» -> «نقل X عن Y أنه قال …»), because only there is the substitution grammatical; a
 * name-first frame or a pronoun opener stays held as today.
 */
export function mediatedAttributionRewrite(sentence, attribution, evidence) {
  const text = String(sentence ?? '');
  if (mediationCueIn(text)) return null;
  const frame = String((attribution && attribution.frame) || '');
  const verb = frame.replace(/^[وف]/u, '').trim().split(/\s+/u)[0] || '';
  if (!MEDIATION_REWRITE_VERBS.has(verb)) return null;
  const statement = statementOf(text, attribution);
  const row = (Array.isArray(evidence) ? evidence : []).find((item) => item && item.snippet && mediatorNameOf(item)
    && mediatedNear(item, attribution.claimed, statement) && supportsSentence(text, item)) || null;
  if (!row) return null;
  const mediator = mediatorNameOf(row);
  const lead = /^[وف]/u.test(frame) ? frame.slice(0, 1) : '';
  const cued = lead + 'نقل ' + mediator + ' عن ' + String(attribution.claimed || '').trim() + ' أنه ' + verb;
  const at = text.indexOf(frame);
  if (at < 0) return null;
  return { text: text.slice(0, at) + cued + text.slice(at + frame.length), row, mediator };
}

function attributedEvidenceFor(sentence, attribution, evidence) {
  // ع-٥٥ — TWO LICENCES, IN THIS ORDER, AND THE FIRST IS BYTE-FOR-BYTE WHAT IT WAS.
  //
  // Every name the registry branch keeps today is still kept and every name it strips today is
  // still stripped: the book branch is only ever consulted after it has already declined, so it
  // can ADD a licence and can never withdraw one.
  //
  // WHY THE FIRST BRANCH KEEPS ITS OWN `|| null` INSTEAD OF FALLING INTO A SHARED ONE. That exact
  // line -- `\n    && supportsSentence(sentence, item)) || null;` -- is the mutation seam
  // guards/attribution-on-output-guard.cjs:179 cuts to prove a matching name on a matching domain
  // still cannot license the OPPOSITE ruling. Folding the two branches into one `return` moved
  // that seam and turned a live mutant into `mutation seam moved`, which is a guard that has
  // stopped testing rather than a guard that passed. Measured, then written this way on purpose.
  //
  // AND IT IS ONE EDIT, NOT TWO. Both call sites -- the text path at the reviewAnswer loop and
  // the streaming path in createReviewStream -- call exactly
  // `attributedEvidenceFor(part, attribution, sources)`, so the second licence reaches both from
  // here and the two paths cannot drift apart.
  const official = evidence.find((item) => sameAuthority(attribution.claimed, item.scholar)
    && officialSourceFor(attribution.claimed, item)
    && supportsSentence(sentence, item)) || null;
  // البند ٤ — and the fourth, for a credit that names the book too. Last term on purpose:
  // it can only ADD a licence, and the two above are reached in exactly the order they were.
  return official
    || bookAuthorEvidenceFor(sentence, attribution, evidence)
    || signatureEvidenceFor(sentence, attribution, evidence) // ITEM A-3 (brain35): the signature inside a compiled work's passage
    || bookAndAuthorEvidenceFor(sentence, attribution, evidence)
    || ownBookChoiceEvidenceFor(attribution, evidence)
    || imamBookEvidenceFor(sentence, attribution, evidence)
    // ITEM A-6 (brain35, 2026-11-06): and the fifth, for a credit whose own wording says it is mediated. Last term
    // on purpose: it can only ADD a licence, and the four above are reached in exactly the order they were.
    || mediatedEvidenceFor(sentence, attribution, evidence)
    || null;
}

/**
 * ── البند ٤ · THE GENERAL PATH EXAMINES A CREDIT TOO ─────────────────────────
 *
 * MEASURED, and the measurement is the whole reason this exists — one sentence, two paths:
 *
 *   «قال ابن قدامة في المغني: الماءُ الطهورُ هو الباقي على أصلِ خِلقتِه.»
 *     fiqh      removed-unsupported-attribution      the name is GONE
 *     general   tagged-stable-general-knowledge      the name STANDS
 *
 * The general path never asked. The mark «معرفةٌ مستقرة غير منقولة» was the only thing that
 * told the reader so, and when it went (01de3a8) the credit was left with neither an examiner
 * nor an announcer. The owner saw it in the basmala answer: a preference credited to ابن باز
 * by name, with not one source beneath it.
 *
 * IT IS THE SAME LADDER, NOT A SECOND ONE. Every rung calls the function the fiqh branch calls,
 * in the fiqh branch’s order, and returns the fiqh branch’s own action names — so the two paths
 * give one answer about one sentence. The fiqh branches are not touched by one byte: they carry
 * mutation seams that guards cut by their exact text, and folding them into this would move a
 * seam, which is a guard that has stopped testing rather than a guard that passed.
 *
 * WHAT IT WILL NOT DO, IN THE ORDER’S OWN WORDS:
 *   «نسبةٌ يسندُها دليلٌ حاضرٌ تبقى كما هي» — rung one returns the sentence untouched, with its
 *   source and its link recorded, and `kept-sourced-attribution` is a KEPT verdict, not an
 *   unexamined one. «الخطأُ في نزعِ نسبةٍ صادقةٍ أشدُّ من الخطأِ في إبقائِها.»
 *
 *   «الحديثُ والآيةُ والذكرُ ليسوا نسبة» — `detectAttribution` already refuses the Prophet’s
 *   frame outright («never a removable credit»), a card run never reaches a sentence test at
 *   all, and revelation is not a person. Nothing here widens any of those three.
 *
 *   «الحكمُ يبقى مُسلّمًا» — no rung refuses, replaces or shortens. The claim is delivered in
 *   every branch; only the NAME can go, and only when removing it leaves a whole sentence.
 *
 * AND THE PLANNING STAGE IS UNTOUCHED. lib/ask-plan.js decides what evidence is fetched, and
 * the first round ruled it unmeasurable here without keys. This asks its question of the
 * evidence that ARRIVED, which is the only thing this module is allowed to know.
 *
 * @returns {null|{text: string, action: string, extra: object, settled: boolean}}
 *   null when the sentence carries no credit, or carries one that cannot be removed safely.
 */
function generalAttributionReview(part, sources, tail) {
  const attribution = detectAttribution(part, Boolean(tail && tail.alName === true)); // CC57 B2
  // [r44] (4) — a frame that names nobody, whose speaker was named just before it.
  const impliedFrom = () => {
    const implied = impliedSpeakerRewrite(part, tail ? tail.previous : null, sources);
    return implied && {
      text: implied.text,
      action: 'removed-unsupported-attribution',
      extra: { claimedAuthority: implied.claimed, impliedSpeaker: true },
      settled: false,
    };
  };
  if (!attribution) return impliedFrom();
  // ر٦ — والمسارُ العامُّ يخرجُ منها كما يخرجُ الفقهيّ: ملّةٌ واحدةٌ في السؤالِ وفي تركِه.
  if (attributionNamesGod(attribution)) {
    return {
      text: part,
      action: DIVINE_NAME_EXEMPT,
      extra: { claimedAuthority: attribution.claimed },
      settled: true,
    };
  }
  const matched = attributedEvidenceFor(part, attribution, sources);
  if (matched) {
    return {
      text: part,
      action: 'kept-sourced-attribution',
      extra: {
        claimedAuthority: attribution.claimed,
        evidenceId: matched.id,
        source: matched.url || matched.identifier,
      },
      settled: true,
    };
  }
  // ITEM A-6 (brain35, 2026-11-06): a bare «قال Y» the cited page reports goes out WITH the cue written in.
  const mediatedHere = mediatedAttributionRewrite(part, attribution, sources);
  if (mediatedHere) {
    return {
      text: mediatedHere.text,
      action: MEDIATED_ATTRIBUTION,
      extra: { claimedAuthority: attribution.claimed, evidenceId: mediatedHere.row.id, mediator: mediatedHere.mediator },
      settled: true,
    };
  }
  // ٢/٢ — the same guard the fiqh branch puts here: a credit whose removal would leave the
  // sentence holding a preposition with no object stays where it is.
  if (removalBreaksSentence(part, attribution)) {
    const impliedHere = impliedFrom();
    if (impliedHere) return impliedHere;
    return {
      text: part,
      action: 'kept-unsupported-attribution-marked',
      extra: { claimedAuthority: attribution.claimed },
      settled: false,
    };
  }
  const generalized = generalizeAttribution(part, attribution);
  if (!generalized) return null;
  // ٠-ج — the last thing asked before the name goes. See PRONOUN_TAIL_VERBS.
  if (tail && strikeWouldRehomePronounTail(tail.next, tail.annotations)) {
    return {
      text: part,
      action: PRONOUN_TAIL_KEPT,
      extra: { claimedAuthority: attribution.claimed },
      settled: false,
    };
  }
  return {
    text: generalized,
    action: 'removed-unsupported-attribution',
    extra: { claimedAuthority: attribution.claimed },
    settled: false,
  };
}
function actionRecord(index, domain, action, input, output, extra = {}) {
  return Object.freeze({ sentence: index + 1, domain, action, input, output, ...extra });
}

// ITEM A-6 (brain35, 2026-11-06): a credit released WITH its mediation cue written in. Not destructive: nothing was
// cut, the name stands, and the sentence says who transmitted it.
export const MEDIATED_ATTRIBUTION = 'kept-mediated-attribution';
const DESTRUCTIVE_ACTIONS = new Set([
  'removed-unsupported-attribution',
  'replaced-unsupported-dynamic-claim',
  'last-resort-no-reliable-text',
]);

function auditExcerpt(value) {
  return Array.from(String(value ?? '')).slice(0, 200).join('');
}

const CONTRADICTION_TOPIC_STOP = new Set([
  'هذا', 'هذه', 'ذلك', 'تلك', 'الذي', 'التي', 'هو', 'هي', 'كان', 'كانت', 'يكون', 'تكون',
  'فقد', 'وقد', 'لكن', 'لان', 'اما', 'انما', 'عليه', 'عليها', 'فيه', 'فيها', 'منه', 'منها',
  'صحيح', 'صحيحه', 'باطل', 'باطله', 'يجوز', 'جائز', 'الجواز', 'بالجواز', 'ممنوع',
  'المنع', 'بالمنع', 'ينتقض', 'يجب', 'واجب', 'ركعتان', 'ركعتين', 'ركعه', 'واحده',
  'صاع', 'نصف', 'عليه', 'السلام', 'قال', 'قول', 'راي', 'مذهب', 'عند', 'غير', 'لم',
]);

const POLARITY_PAIRS = Object.freeze([
  // ITEM A-5 (brain35, 2026-11-06; DIAG 35.6 (2), GEMMA-4b): three same-case opposites, read only when the two parts share one of
  // the pair's subject nouns (Q07: the fatwa's «وجوب قراءة المأموم الفاتحة» against the unit's «الواجب عليه الاستماع»; Q16: «فعليه
  // القضاء» against «فعليه الكفارة» on the doubtful sunset; the iddah's «الأقراء = الحيض» against «الأطهار»). First in the list: the
  // generic pairs below would read «وجوب» on both sides as agreement.
  Object.freeze({
    key: 'reading-or-listening',
    positive: Object.freeze(['وجوب قراءه', 'وجوب القراءه', 'قراءه الفاتحه واجبه', 'يجب ان يقرا', 'تجب القراءه', 'تجب عليه القراءه']),
    negative: Object.freeze(['الواجب عليه الاستماع', 'والواجب عليه الاستماع', 'فالواجب عليه الاستماع', 'وجوب الاستماع', 'يجب عليه الاستماع', 'الواجب الاستماع', 'والواجب الاستماع', 'فالواجب الاستماع', 'يجب الاستماع', 'الواجب عليه الانصات', 'والواجب عليه الانصات']),
    subjects: Object.freeze(['فاتحه', 'ماموم', 'امام', 'قراءه', 'لقراءه', 'جهريه', 'سريه']),
  }),
  Object.freeze({
    key: 'qada-or-kaffara',
    positive: Object.freeze(['عليه القضاء', 'فعليه القضاء', 'يلزمه القضاء', 'يجب عليه القضاء', 'وجوب القضاء']),
    negative: Object.freeze(['عليه الكفاره', 'فعليه الكفاره', 'تلزمه الكفاره', 'يجب عليه الكفاره', 'وجوب الكفاره']),
    subjects: Object.freeze(['صوم', 'صيام', 'صائم', 'افطر', 'افطار', 'غروب', 'شك', 'شاكا', 'رمضان']),
  }),
  Object.freeze({
    key: 'quru',
    positive: Object.freeze(['الاقراء هي الحيض', 'الاقراء الحيض', 'القرء هو الحيض', 'القرء الحيض', 'القروء هي الحيض', 'القروء الحيض']),
    negative: Object.freeze(['الاقراء هي الاطهار', 'الاقراء الاطهار', 'القرء هو الطهر', 'القرء الطهر', 'القروء هي الاطهار', 'القروء الاطهار']),
    subjects: Object.freeze(['عده', 'قرء', 'اقراء', 'قروء', 'مطلقه', 'طلاق']),
  }),
  Object.freeze({
    key: 'validity',
    positive: Object.freeze(['صحيح', 'صحيحه']),
    negative: Object.freeze(['باطل', 'باطله']),
  }),
  Object.freeze({
    key: 'permission',
    positive: Object.freeze(['يجوز', 'جائز', 'الجواز', 'بالجواز']),
    negative: Object.freeze(['لا يجوز', 'ممنوع', 'المنع', 'بالمنع']),
  }),
  Object.freeze({
    key: 'nullification',
    positive: Object.freeze(['ينتقض']),
    negative: Object.freeze(['لا ينتقض']),
  }),
  Object.freeze({
    key: 'obligation',
    positive: Object.freeze(['يجب', 'واجب']),
    negative: Object.freeze(['لا يجب']),
  }),
]);

const CONDITION_MARKER_RE = /(?:^|\s)(?:ان|اذا|ما\s+لم|ما\s+دمت|الا|غير\s+ان|لمن)(?:\s|$)/u;
const QUALIFIER_NEGATION_RE = /(?:^|\s)(?:لم|غير)(?:\s|$)/u;

function contradictionWord(value) {
  return String(value ?? '')
    .replace(/^[وف](?=[\p{Script=Arabic}\p{M}]{3})/u, '')
    .replace(/^(?:بال|كال|لل)(?=[\p{Script=Arabic}\p{M}]{3})/u, '')
    .replace(/^ال(?=[\p{Script=Arabic}\p{M}]{3})/u, '');
}

function contradictionWords(value) {
  return normalizeArabic(value).split(' ')
    .map(contradictionWord)
    .filter((word) => word.length > 2 && !CONTRADICTION_TOPIC_STOP.has(word));
}

function containsPhrase(value, phrase) {
  return (` ${value} `).includes(` ${phrase} `);
}

const MULTIPLE_VIEWS = /(?:^|\s)(?:\u0642\u0648\u0644\u0627\u0646|\u0642\u0648\u0644\u064a\u0646|\u0631\u0648\u0627\u064a\u062a\u0627\u0646|\u0631\u0648\u0627\u064a\u062a\u064a\u0646|\u0631\u0648\u0627\u064a\u0627\u062a|\u062b\u0645 \u0631\u062c\u0639|[\u0648\u0641]\u0639\u0646\u0647|\u0648\u0642\u064a\u0644)(?:\s|$)/u;
function framesViews(sentence) {
  const text = normalizeArabic(sentence);
  return MULTIPLE_VIEWS.test(text)
    || /[\u060c\u061b,;]\s*\u0648\u0639\u0646\s+(?:\u0627\u0644\u0627\u0645\u0627\u0645\s+)?[\p{Script=Arabic}\p{M}]+/u.test(sentence)
    || (text.includes('\u0627\u0644\u0642\u062f\u064a\u0645') && text.includes('\u0627\u0644\u062c\u062f\u064a\u062f'))
    || /(?:^|\s)\u0631\u0648\u0627\u064a\u0647\s.*(?:\u0631\u0648\u0627\u064a\u0647 \u0627\u062e\u0631\u064a|\u0648\u0627\u0644\u0627\u062e\u0631\u064a)/u.test(text);
}
function creditedParty(clause) {
  const label = /^\s*(?:[*#-]+\s*)*([^:\u060c\u061b.!?\n]{2,40}):/u.exec(clause);
  const text = normalizeArabic(clause);
  const party = /^(?:[\u0648\u0641]?\u0627\u0645\u0627\s+)?(?:\u0645\u0630\u0647\u0628\s+)?(?:\u0627\u0644)?(\u062d\u0646\u0641\u064a\u0647|\u0645\u0627\u0644\u0643\u064a\u0647|\u0634\u0627\u0641\u0639\u064a\u0647|\u062d\u0646\u0627\u0628\u0644\u0647|\u062c\u0645\u0647\u0648\u0631|\u0627\u0643\u062b\u0631\u064a\u0647)(?:\s|$)/u.exec(text);
  if (party) return party[1];
  if (label && /^(?:[\u0648\u0641]?\u0642\u0627\u0644|\u0639\u0646\u062f|\u0645\u0630\u0647\u0628|\u0642\u0648\u0644)\s/u.test(text)) {
    return normalizeArabic(label[1]).replace(/^(?:[\u0648\u0641]?\u0642\u0627\u0644|\u0639\u0646\u062f|\u0645\u0630\u0647\u0628|\u0642\u0648\u0644)\s+/u, '');
  }
  return speakerFor(text);
}

function polarityClaims(part, observed, views = null) {
  const read = normalizeArabic(part.text)
    .replace(/(^|\s)[وف](?=لا(?:\s|$))/gu, '$1');
  const normalized = views ? views.withoutSupposition(read) : read; // CC52 D: what is only supposed is no ruling
  // A quoted/repeated question proposes no ruling. Keep it out of the claim
  // source even when a later clause in that question contains a polarity word.
  if (part.interrogative) return [];
  const signed = normalized.replace(/(^|\s)[\u0648\u0641]?(?:\u0644\u0645|\u0644\u0646)(?=\s)/gu, '$1\u0644\u0627');
  const claims = [];
  for (const pair of POLARITY_PAIRS) {
    // ITEM A-5: a same-case pair is read only on a part that names one of its subject nouns
    if (pair.subjects && !contradictionWords(part.scope || part.text).some((w) => pair.subjects.includes(w))) continue;
    if (pair.key === 'permission' && /مستثن[يىه]+\s+من\s+(?:هذا\s+)?(?:الجواز|جواز)/u.test(normalized)) continue;
    let positiveText = ` ${signed} `;
    for (const phrase of pair.negative.filter((item) => item.startsWith('لا '))) {
      positiveText = positiveText.replaceAll(` ${phrase} `, ' ');
    }
    const positive = pair.positive.some((phrase) => containsPhrase(positiveText.trim(), phrase));
    const negative = pair.negative.some((phrase) => containsPhrase(signed, phrase));
    const negatedPositive = pair.positive.some((phrase) => containsPhrase(normalized, `غير ${phrase}`));
    if (signed !== normalized && negative && !positive) {
      observed.push({ detected: false, shape: 'polarity', first: auditExcerpt(part.text),
        later: null, reason: 'negated verb', at: [part.at] });
    }
    if (positive === negative || negatedPositive) continue;
    // Keep the original first-pair policy: reading additional pairs introduced
    // the saved Q16 false positive across two explicitly different zakat topics.
    return [{ ...part, key: pair.key, side: positive ? 'positive' : 'negative', subjectPair: Boolean(pair.subjects) }];
  }
  return claims;
}

function speakerFor(value) {
  const normalized = normalizeArabic(value);
  const match = /(?:^|\s)(?:قال|قول|راي|مذهب)\s+(.+?)\s+(?:بالجواز|بالمنع|يجوز|لا\s+يجوز|صحيح|باطل|ينتقض|لا\s+ينتقض|يجب|لا\s+يجب)(?:\s|$)/u.exec(normalized);
  if (match) return contradictionWords(match[1]).join(' ');
  // ITEM A-5: «عند الحنفية … وعند الشافعية …» (the writer's rule 13 shape) names a school or a titled scholar as its speaker
  const inda = /(?:^|\s)[وف]?عند\s+((?:ال)?(?:حنفيه|مالكيه|شافعيه|حنابله|جمهور|ظاهريه|اكثر)|(?:ابن|الشيخ|الامام|العلامه)\s+[\p{Script=Arabic}]{2,}|(?:ال)?[\p{Script=Arabic}]{3,}(?:يه|يين|يون))(?=\s|$)/u.exec(normalized);
  if (inda) return contradictionWords(inda[1]).join(' ') || normalizeArabic(inda[1]);
  // ITEM A-5 (brain35, 2026-11-06): «نص X على أن …», «أفتى X بـ…», «ذهب X إلى …» name a speaker as «قال X» does (Q16's «فقد نص
  // الحدادي على أن … فعليه الكفارة» is al-Haddadi's view, not this answer's second ruling)
  const named = /(?:^|\s)(?:نص|افتي|افتت|ذهب|ذهبت|يري|راي)\s+((?:(?:الشيخ|الامام|العلامه)\s+)?(?:ابن\s+)?[\p{Script=Arabic}]{2,}(?:\s+(?:ابن|بن)\s+[\p{Script=Arabic}]{2,})?)\s+(?:علي|ب|الي|ان|انه)/u.exec(normalized);
  return named ? contradictionWords(named[1]).join(' ') : null;
}

function circumstanceView(value) {
  const words = new Set(contradictionWords(value));
  const hasAny = (items) => items.some((item) => words.has(item));
  return Object.freeze({
    travel: hasAny(['سفر', 'مسافر']) ? 'travel' : hasAny(['اقامه', 'مقيم']) ? 'residence' : null,
    intent: hasAny(['عمد', 'عمدا', 'عامد']) ? 'intentional'
      : hasAny(['نسيان', 'ناسيا', 'ناسي']) ? 'forgetful' : null,
  });
}

function qualifierView(value) {
  const normalized = normalizeArabic(value);
  return {
    marked: CONDITION_MARKER_RE.test(normalized),
    negated: QUALIFIER_NEGATION_RE.test(normalized),
    words: new Set(contradictionWords(normalized)),
    speaker: speakerFor(normalized),
    circumstance: circumstanceView(normalized),
  };
}

function differentiatedCase(first, later) { // CONTRADICTION_DIFFERENTIATION_REQUIRED
  const a = qualifierView(first.scope);
  const b = qualifierView(later.scope);
  if (a.speaker || b.speaker) {
    if (!a.speaker || !b.speaker || a.speaker !== b.speaker) return true;
  }
  if (a.circumstance.travel && b.circumstance.travel
      && a.circumstance.travel !== b.circumstance.travel) return true;
  if (a.circumstance.intent && b.circumstance.intent
      && a.circumstance.intent !== b.circumstance.intent) return true;
  if (a.negated !== b.negated) return true;
  if (a.marked || b.marked) {
    if (!a.marked || !b.marked) return true;
    const overlap = [...a.words].some((word) => b.words.has(word));
    if (!overlap) return true;
  }
  return false;
}

function sameContradictionTopic(first, later) {
  if (later.at === first.at + 1) return true;
  const a = new Set(contradictionWords(first.scope));
  return contradictionWords(later.scope).some((word) => a.has(word));
}

function splitContradictionClauses(sentence) {
  const value = String(sentence ?? '');
  const clauses = [];
  const quoteState = { ascii: false, guillemet: 0, curly: 0 };
  let start = 0;
  const push = (end) => {
    const text = value.slice(start, end).trim();
    if (text) clauses.push(text);
  };
  for (let index = 0; index < value.length; index += 1) {
    const char = value[index];
    updateQuoteChar(char, quoteState);
    if (hasOpenQuote(quoteState) || !/[،؛·]/u.test(char)) continue;
    push(index + 1);
    start = index + 1;
  }
  push(value.length);
  return clauses;
}

function contradictionParts(value) {
  const parts = [];
  for (const run of splitStructure(value)) {
    if (run.kind === 'card') continue;
    for (const sentence of sentenceParts(run.text)) {
      if (assertsNothing(sentence)) continue;
      const interrogative = /[?؟]/u.test(sentence)
        || /(?:^|\s)(?:هل|ماذا|السوال|سوال|يسال|تسال|سالت|سئل)(?:\s|$)/u.test(normalizeArabic(sentence));
      const clauses = splitContradictionClauses(sentence);
      const framed = framesViews(sentence);
      let party = null;
      for (let index = 0; index < clauses.length; index += 1) {
        const text = clauses[index];
        const previous = clauses[index - 1] || '';
        const scope = previous && CONDITION_MARKER_RE.test(normalizeArabic(previous))
          ? `${previous} ${text}` : text;
        party = creditedParty(text) || party;
        parts.push(Object.freeze({ text, scope, framed, party, interrogative, at: parts.length + 1, sentence })); // (`sentence`: CC52 D reads it)
      }
    }
  }
  return parts;
}

function contradictionFinding(shape, first, later) {
  return Object.freeze({
    detected: true,
    shape,
    first: auditExcerpt(first.text),
    later: auditExcerpt(later.text),
    at: Object.freeze([first.at, later.at]),
  });
}

function polarityContradiction(parts, observed, views = null) {
  const claims = [];
  for (const part of parts) {
    for (const claim of polarityClaims(part, observed, views)) {
      for (const first of claims) {
        if (first.key !== claim.key || first.side === claim.side) continue;
        // ITEM A-5: a same-case pair (both parts name one of its subject nouns) is one topic by construction
        if (!(first.subjectPair && claim.subjectPair) && !sameContradictionTopic(first, claim)) continue;
        const firstParty = first.party;
        const laterParty = claim.party;
        if (claim.framed || (firstParty && laterParty && firstParty !== laterParty)) {
          observed.push(contradictionFinding('polarity', first, claim));
          continue;
        }
        if (views && views.twoReports(first.sentence, claim.sentence)) { observed.push(contradictionFinding('polarity', first, claim)); continue; } // CC52 D
        if (differentiatedCase(first, claim)) continue;
        return contradictionFinding('polarity', first, claim);
      }
      claims.push(claim);
    }
  }
  return null;
}

function namedAnswerClaim(part) {
  const normalized = normalizeArabic(part.text);
  const match = /^(?:(?:اما|بل)\s+)?((?:[\p{Script=Arabic}]{2,})(?:\s+(?:(?:ابن|بن|بنت)\s+)?[\p{Script=Arabic}]{2,}){0,2})\s+عليه\s+السلام(?:\s|$)/u.exec(normalized);
  if (!match) return null;
  return { ...part, name: match[1], head: match[1].split(' ')[0] };
}

function namedAnswerContradiction(parts) {
  const claims = [];
  for (const part of parts) {
    const claim = namedAnswerClaim(part);
    if (!claim) continue;
    for (const first of claims) {
      if (first.at > 3 || first.head === claim.head
          || first.name.startsWith(claim.name) || claim.name.startsWith(first.name)) continue;
      if (differentiatedCase(first, claim)) continue;
      return contradictionFinding('named-answer', first, claim);
    }
    claims.push(claim);
  }
  return null;
}

const NO_SELF_CONTRADICTION = Object.freeze({
  detected: false, shape: null, first: null, later: null, at: null,
});

// TWO MEASURED SHAPES, NOT THREE — and the third is struck on the deposited bytes, not on taste.
// The corrected measurement removed question prose from the former 230 mixed blocks, leaving 140
// answer blocks from EZIK-BATTERY-ANSWERS-2026-08-17.txt and
// EZIK-XRAY-CC-ANSWERS-2026-08-17.txt, then added all eleven fenced answers from
// EZIK-SET2-FIQH-FOR-OWNER-2026-08-16.md. Across those 151 ANSWERS, `quantity` has one genuine hit
// and three false positives. The genuine hit is set2 preview/2/Q12: it opens with «ركعتين، لا
// ركعة واحدة» and closes with «ركعة واحدة فقط، لا ركعتين». Its three lies are two coherent
// «two, not one» answers (xray Q12/turn 1 and set2 preview/1/Q12), plus battery Q18, where
// «وهذه ركعةٌ واحدة» describes one part and «فالحاصل: ركعتان» describes the total.
// Three lies exceed one hit, so the owner's numeric rule keeps the shape retired.
//
// The real positive is deposited as measurement evidence even though the retired detector must
// report false. The negative witness `b3a-xray-q12-turn-1-negation-not-quantity` is also kept, and
// the reviewermatrix mutant `contradiction-quantity-reintroduced` puts the shape back verbatim and
// dies on that false witness.
//
// CONTRADICTION_TOPIC_STOP keeps its ركعة/صاع words on purpose: sameContradictionTopic reads them
// for the two SURVIVING shapes, so pulling them out would ride an unmeasured change to polarity on
// the back of a measured retirement.
function detectSelfContradiction(value, views = null) {
  const parts = contradictionParts(value);
  const observed = [];
  const findings = [
    polarityContradiction(parts, observed, views),
    namedAnswerContradiction(parts), // TWO_MEASURED_SHAPES_ONLY
  ].filter(Boolean);
  if (!findings.length) return observed.length ? { ...NO_SELF_CONTRADICTION, observed } : NO_SELF_CONTRADICTION;
  findings.sort((a, b) => a.at[1] - b.at[1] || a.at[0] - b.at[0]
    || ['polarity', 'named-answer'].indexOf(a.shape)
      - ['polarity', 'named-answer'].indexOf(b.shape));
  return findings[0];
}

// QAF gap 1: report structural defects without changing the proposed wording. A report
// ending before its answer waits in the BW2 releaser for one more unit before it is held.
export function sentenceIntegrity(value, { question = '' } = {}) {
  const sentences = splitStructure(value).filter((run) => run.kind !== 'card')
    .flatMap((run) => sentenceParts(run.text));
  const findings = [];
  const q = normalizeArabic(question);
  const femaleQuestion = /(?:^|\s)(?:امراه|حائض|زوجتي)(?:\s|$)/u.test(q);
  const maleQuestion = !femaleQuestion && /(?:^|\s)(?:رجل|من نذر|من ترك|تارك)|ما حكم قضاء الصلاه/u.test(q);
  const reply = /(?:^|\s)(?:فاجاب|واجاب|اجاب|فقال|الجواب|جوابه|فبين|فذكر)(?:\s|$)/u;
  for (let i = 0; i < sentences.length; i += 1) {
    const text = sentences[i];
    const folded = normalizeArabic(text);
    const add = (rule) => findings.push(Object.freeze({ rule, sentence: i, text: auditExcerpt(text) }));
    // ITEM 35 (brain35-5e G5a, 2026-11-09; DIAG6 G5 (A)): a «و» or «ف» glued to «سئل» is the same report (preview Q14: «وسئل البراك
    // عن الأفضل: …؟» stood with no answer under it)
    if (/(?:^|\s)(?:فقد|وقد|قد|و|ف)?\s*س[ئي]ل\s.+?\sعن\s/u.test(folded)
        && !reply.test(folded) && !/^(?:فاجاب|واجاب|اجاب|فقال|الجواب|قال)\s/u.test(normalizeArabic(sentences[i + 1] || ''))
        && !/(?:لم يجب|امتنع عن الجواب|لم يجبه)/u.test(folded)) add('unanswered-report');
    if (/(?:^|\s)[وف]?النص المنقول هنا مقطوع عند هذا الحد(?:\s|$)/u.test(folded)) add('truncated-quotation');
    // A named woman/man in this sentence supplies its own referent; quoted cards are excluded above.
    if (maleQuestion && !/(?:^|\s)(?:امراه|الامراه|زوجته|زوجتها)(?:\s|$)/u.test(folded)
        && /(?:لا قضاء عليها|وجب عليها|يجب عليها|يلزمها|عليها كفاره|عليها فديه)/u.test(folded)) add('answer-gender-mismatch');
    if (femaleQuestion && !/(?:^|\s)(?:رجل|الرجل|زوجها)(?:\s|$)/u.test(folded)
        && /(?:لا قضاء عليه|وجب عليه|يجب عليه|يلزمه|عليه كفاره|عليه فديه)(?:\s|$)/u.test(folded)) add('answer-gender-mismatch');
  }
  return Object.freeze({ detected: findings.length > 0, findings: Object.freeze(findings) });
}

const QADA_DISAGREEMENT_FRAME = 'وهنا قول آخر في وجوب القضاء بعد التوبة، يخالف القول السابق:';
const EXPLICIT_VIEW_FRAME = /(?:خلاف|اختلف|قولان|قولين|القول الاول|القول الثاني|قول اخر|قول آخر)/u;
function qadaSides(value) {
  return splitStructure(value).filter((run) => run.kind !== 'card').flatMap((run) => sentenceParts(run.text))
    .flatMap((sentence) => {
      const folded = normalizeArabic(sentence);
      if (/[?؟]/u.test(sentence) || /^(?:السوال|سوال|س)\s/u.test(folded)) return [];
      // A different case explicitly tied to abandoning prayer is not an
      // opposing ruling on the Muslim who deliberately abandoned fasting.
      if (/(?:ترك الصلاه|تارك الصلاه|حال كفره|رده عن الاسلام)/u.test(folded)) return [];
      const negative = [...folded.matchAll(/(?:لا قضاء|ليس عليه قضاء|ليس عليها قضاء|لا يلزمه القضاء|لا يلزمها القضاء|القضاء لا يلزمه|القضاء لا يلزمها|لا يجب (?:عليه |عليها )?القضاء)/gu)];
      const positive = [...folded.matchAll(/(?:(?:عليه|عليها|يلزمه|يلزمها) (?:ال)?قضاء|يجب (?:عليه |عليها )?القضاء)/gu)]
        .filter((match) => !negative.some((neg) => match.index < neg.index + neg[0].length && neg.index < match.index + match[0].length));
      // Both claims can occupy one sentence; exclude only positive words inside
      // a negated claim, rather than discarding every later positive clause.
      return [...negative.map((m) => ({ at: m.index, side: 'negative' })), ...positive.map((m) => ({ at: m.index, side: 'positive' }))]
        .sort((a, b) => a.at - b.at).map((claim) => claim.side);
    });
}
// Presentation after all evidence checks have passed: the measured qada pair
// is outside the retired general duty detector. Neither view is deleted, and
// this adds no lookup or wait before the next streamed unit.
export function frameQadaDisagreement(value, { question = '', priorText = '' } = {}) {
  const q = normalizeArabic(question);
  if (!/قضاء/u.test(q) || !/(?:الصيام|الصوم)/u.test(q) || !/عمد/u.test(q) || !/(?:تاب|توب)/u.test(q)) return value;
  if (EXPLICIT_VIEW_FRAME.test(normalizeArabic(priorText + '\n' + value))) return value;
  const before = qadaSides(priorText), current = qadaSides(value);
  if (!current.some((side, i) => [...before, ...current.slice(0, i)].some((old) => old !== side))) return value;
  return (before.length ? QADA_DISAGREEMENT_FRAME : 'هناك خلاف في وجوب القضاء بعد التوبة بين الأقوال المعروضة هنا:') + '\n\n' + value;
}

const HADITH_DISAGREEMENT_FRAME = 'اختلفت الأقوال المنقولة في الحكم على هذا الحديث، والقول الآتي يخالف ما سبق:';
// ITEM A-5 (brain35, 2026-11-06; DIAG 35.6): GRADE MEANING, NOT GRADE WORD. A grader's VERB is a claim («ضعفه الألباني», «جزم
// بضعفه», «لا يصح», «لا يثبت»: Q22's «جزم الألباني بضعف هذا الطريق» against the head's «موضوع» never reached the frame), and
// compatible words are one family ({جيد, حسن, حسن لغيره, صحيح لغيره}: the CMP:483 frame on «جيد» vs «حسن» was a false warning).
// A frame needs two different FAMILIES on the same matn. The library head's «والحكم عليه في X: Y» is a claim (by X).
const GRADE_VERB_RE = /(?:جزم\s+ب|حكم\s+ب|قال\s+ب)?(?:ضعف|صحح|حسن|وضع)\w*|لا\s+يصح|لا\s+يثبت/u;
const GRADE_VERB_WORD = Object.freeze({ 'ضعف': 'ضعيف', 'صحح': 'صحيح', 'حسن': 'حسن', 'وضع': 'موضوع', 'لا يصح': 'ضعيف', 'لا يثبت': 'ضعيف' });
const GRADE_FAMILY = Object.freeze({ 'جيد': 'hasan', 'حسن': 'hasan', 'حسن لغيره': 'hasan', 'صحيح لغيره': 'hasan', 'صحيح': 'sahih', 'ضعيف': 'daif', 'ضعيف جدا': 'daif-jiddan', 'موضوع': 'mawdu', 'لا اصل له': 'mawdu' });
export const gradeFamilyOf = (word) => GRADE_FAMILY[String(word || '')] || String(word || '');
/** The grade a grader's verb states, on a folded sentence: «ضعفه» -> ضعيف, «صححه» -> صحيح, «حسنه» -> حسن, «وضعه» -> موضوع, «لا يصح/لا يثبت» -> ضعيف; '' when none. */
// ITEM 35 brain35-4 Y1 (2026-11-07; FIX3 FOUND 1): «لا يصح / لا يثبت» + «أن» + a verb of attribution or speech («لا يصح أن ينسب إلى
// الرسول …», «لا يثبت أن النبي ﷺ قال ذلك») is a statement about the ATTRIBUTION, not a grade: MEASURED (FIX3 H2.AFTER (b), preview
// Q7) the second unit drew the frame by it. The folded forms the reader sees: ينسب تنسب نسبته يقال يضاف يروي يعزي قال قاله قالها يقول,
// after «ان» with at most two words (plus the salutation) between. The bare «لا يصح» and «لا يصح أن يُحتج به» stay the family ضعيف.
function verbGradeIn(folded) {
  // the verb must stand as a word (a grader's act), not inside another word: «ضعفه الترمذي», «جزم بضعفه», «صححه ابن حبان»
  const m = /(?:^|\s)(?:و|ف)?(?:(?:جزم|حكم|قال)\s+(?:\S+\s+){0,3}?ب)?(ضعف|صحح|حسن|وضع)(?:ه|ها|هما|وه|وها)?(?=\s|$|[،,.؛:])|(?:^|\s)(لا\s+يصح|لا\s+يثبت)(?!\s+مرفوع)(?!\s+ان\s+(?:\S+\s+){0,2}?(?:صلي الله عليه وسلم\s+)?(?:ينسب|تنسب|نسبته|يقال|يضاف|يروي|يعزي|قال|قاله|قالها|يقول)(?=\s|$))(?=\s|$|[،,.؛:])/u.exec(folded);
  if (!m) return '';
  if (m[2]) return GRADE_VERB_WORD[m[2].replace(/\s+/u, ' ')] || '';
  // «حسن» the adjective is read by the word scan below; the verb needs its object pronoun or the «جزم بـ» frame
  if (m[1] === 'حسن' && !/(?:جزم|حكم|قال)\s+ب|حسنه/u.test(m[0])) return '';
  return GRADE_VERB_WORD[m[1]] || '';
}
// CC31 F (2026-12-22): THE SENTENCE THAT ANNOUNCES A DISAGREEMENT IS NOT PUT ABOVE VIEWS THE READER IS ALREADY SHOWN. MEASURED (LIVE16 message
// 2): under the heading that asks whether the hadith is sound the reader saw the frame and, directly under it, the writer's own line that
// opens the views and then five graders' rulings one after another. The line that opens the views ends on a colon, so it is released as ONE
// unit with the first ruling («فقال ابن رجب الحنبلي: حديث حسن»); that grade is of another family than a grader's verb released above
// («ضعفه الأكثرون»), and the writer's opening holds no word of EXPLICIT_VIEW_FRAME. The cure reads the STRUCTURE of the text and lengthens
// no list. A RULING WITH ITS GRADER'S NAME is one of two shapes, each read with the reviewer's own readers and tables:
//   «وقال الحاكم: صحيح الإسناد» / «فقال ابن رجب الحنبلي: حديث حسن»   a speech frame of the name reader (speakerNameAt: a verb of saying and a
//                                                                  name) whose reported words OPEN on a grade word of the family table
//   «ضعفه الترمذي» / «صححه ابن حبان»                                 a grader's verb of the verb table with its doer named after it
// The frame is not put (a) before a unit that itself reports the rulings of two or more named graders -- the unit shows the reader whose view
// each one is -- nor (b) where what was already released showed the reader two families for that matn IN TWO DIFFERENT SENTENCES: he has seen
// that the views differ, and «the view that follows differs from what came before» would be said of views he was shown. One sentence's two
// words stay one report (35-D3 D2: a head that says «لا يصح … فهو حديث موضوع» has shown one). `seen` (framedGradeClaims) gathers, a sentence
// an entry, what the two rules read; the frame's own trigger -- the claims -- is not changed. The switch is read by the caller (the release
// seat, lib/bw2-units.js, hands `shownViews`; lib/cures.js CC31_F_FRAME_ONCE): this module still reads no state.
const GRADE_NEGATION_BEFORE_RE = /(?:ليس|غير|لا)\s*$/u;
const GRADE_OPENING_RE = new RegExp('^((?:\\S+\\s+){0,2}?)(' + Object.keys(GRADE_FAMILY).sort((a, b) => b.length - a.length).join('|') + ')(?=\\s|$)', 'u');
const GRADER_VERB_RE = new RegExp('(?<![\\p{L}\\p{M}])(?:[وف])?(' + Object.keys(GRADE_VERB_WORD).filter((verb) => !verb.includes(' ')).join('|') + ')(?:ه|ها|هما)\\s+(?=\\p{L})', 'gu');
/** The rulings a sentence reports with who gave them: [{ by, family }]; the name is empty where the speaker names nobody (namesNoOne: the scholars, the majority) (CC31 F). */
function namedGradeRulings(sentence) {
  const text = String(sentence ?? '').replace(ARABIC_DIACRITICS, '');
  const rulings = [];
  // a speech frame whose reported words open on a grade word (a word or two may stand before it: «حديث حسن», «هذا حديث صحيح»)
  for (const word of text.matchAll(/(?<![\p{L}\p{M}])(?=\p{L})/gu)) {
    const frame = speakerNameAt(text, word.index);
    if (!frame) continue;
    const after = text.slice(frame.speakerEnd);
    const colon = frame.colonInside ? [''] : /^[^:،؛.!؟\n]{0,60}:\s*/u.exec(after);
    if (!colon) continue;
    const grade = GRADE_OPENING_RE.exec(normalizeArabic(after.slice(colon[0].length)));
    // (a negated grade word -- «غير صحيح» -- is still that grader's ruling; which family it states is not read, as the claims do not read it)
    if (grade) rulings.push({ by: namesNoOne(frame.claimed) ? '' : normalizeArabic(frame.claimed), family: GRADE_NEGATION_BEFORE_RE.test(grade[1]) ? '' : gradeFamilyOf(grade[2]) });
  }
  // a grader's verb with its doer named after it (the name reader reads the doer as it reads a speaker)
  for (const verb of text.matchAll(GRADER_VERB_RE)) {
    const doer = speakerNameAt('قال ' + text.slice(verb.index + verb[0].length), 0);
    if (doer) rulings.push({ by: namesNoOne(doer.claimed) ? '' : normalizeArabic(doer.claimed), family: gradeFamilyOf(GRADE_VERB_WORD[verb[1]]) });
  }
  return rulings;
}
/** (a) how many graders a unit's sentences name with a ruling; (b) whether two sentences showed two families for a matn (CC31 F). */
const gradersNamedFor = (sentences) => new Set(sentences.flatMap((entry) => entry.rulings.map((ruling) => ruling.by)).filter(Boolean)).size;
function twoFamiliesShownFor(sentences, matn) {
  const shown = sentences.filter((entry) => entry.matn === matn)
    .map((entry) => [...new Set([...entry.grades.map(gradeFamilyOf), ...entry.rulings.map((ruling) => ruling.family)].filter(Boolean))]).filter((families) => families.length);
  return shown.some((one, i) => shown.some((other, j) => j > i && one.some((family) => other.some((second) => second !== family))));
}
function framedGradeClaims(value, asked, seen = null) {
  let matn = asked;
  const claims = [];
  for (const run of splitStructure(value)) {
    if (run.kind === 'card') continue;
    for (const sentence of sentenceParts(run.text)) {
      const named = [...sentence.matchAll(/«([^»]+)»|"([^"]+)"/gu)]
        .map((m) => normalizeArabic(m[1] || m[2])).filter((q) => q.split(' ').length >= 3);
      if (named.length === 1 && /حديث/u.test(sentence)) matn = named[0];
      if (!matn || named.length > 1 || /[?؟]/u.test(sentence)) continue;
      const folded = normalizeArabic(sentence.replace(/«([^»]+)»|"([^"]+)"/gu,
        (_match, a, b) => normalizeArabic(a || b).split(' ').length >= 3 ? '' : a || b));
      const had = claims.length; // (CC31 F: where this sentence's own words begin)
      for (const match of folded.matchAll(/(?:^|\s)(موضوع|لا اصل له|ضعيف جدا|ضعيف|حسن لغيره|صحيح لغيره|حسن|صحيح|جيد)(?=\s|$)/gu)) {
        const before = folded.slice(0, match.index).trim();
        if (GRADE_NEGATION_BEFORE_RE.test(before)) continue;
        if (/(?:هذا|حديث|انه|بانه|حكمه|درجته|سنده|اسناده|هو)$/u.test(before)
            || /الحكم عليه/u.test(before)) claims.push({ matn, grade: match[1] });
      }
      // ITEM A-5: the grader's verb is a claim too (one per sentence; the matn is the identified one)
      const byVerb = verbGradeIn(folded);
      // (CC31 F: what this sentence showed the reader -- the matn it speaks of, its own grade words and verb, its rulings by name)
      if (seen) seen.push({ matn, grades: [...claims.slice(had).map((claim) => claim.grade), ...(byVerb ? [byVerb] : [])], rulings: namedGradeRulings(sentence) });
      if (byVerb && !claims.some((c) => c.matn === matn && c.grade === byVerb)) claims.push({ matn, grade: byVerb });
    }
  }
  return { claims, matn };
}
// Naming two graders does not explain the disagreement to the reader. The
// existing evidence/grade locks still run first; only a supported unit is framed.
export function frameHadithGradeDisagreement(value, { question = '', priorText = '', shownViews = true } = {}) {
  const asked = [...question.matchAll(/«([^»]+)»|"([^"]+)"/gu)]
    .map((m) => normalizeArabic(m[1] || m[2])).filter((q) => q.split(' ').length >= 3);
  if (!/حديث/u.test(question) || asked.length !== 1) return value;
  if (EXPLICIT_VIEW_FRAME.test(normalizeArabic(priorText + '\n' + value))) return value;
  const history = framedGradeClaims(priorText, asked[0]);
  const before = history.claims, current = framedGradeClaims(value, history.matn).claims;
  // ITEM A-5: two different FAMILIES, not two different words ({جيد, حسن, حسن لغيره, صحيح لغيره} are one)
  // ITEM 35-D3 D2 (brain35-3 X1): a frame needs a grade statement ALREADY RELEASED before this unit (priorText); the two words of
  // one unit («لا يصح … فهو حديث موضوع», one grader's sentence) are not two reports.
  if (!before.length || !current.some((claim) => before
    .some((old) => old.matn === claim.matn && gradeFamilyOf(old.grade) !== gradeFamilyOf(claim.grade)))) return value;
  // CC31 F: the unit itself reports the rulings of two or more named graders, or every claim of it that differs from a released one is of a
  // matn two sentences released before it already showed two families for
  if (shownViews === true) {
    const shown = []; const told = [];
    framedGradeClaims(value, framedGradeClaims(priorText, asked[0], shown).matn, told);
    const differing = current.filter((claim) => before.some((old) => old.matn === claim.matn && gradeFamilyOf(old.grade) !== gradeFamilyOf(claim.grade)));
    if (differing.length && (gradersNamedFor(told) >= 2 || differing.every((claim) => twoFamiliesShownFor(shown, claim.matn)))) return value;
  }
  return HADITH_DISAGREEMENT_FRAME + '\n\n' + value;
}

// Compare grades only for an identified matn, retaining attribution before the
// ordinary review can remove an unsupported name. Cards are never grade claims.
export function hadithGradeConsistency(value, { question = '', priorText = '', views = null } = {}) {
  const quotes = (text) => [...String(text).matchAll(/«([^»]+)»/gu)]
    .map((m) => normalizeArabic(m[1])).filter((q) => q.split(' ').length >= 3);
  const asked = quotes(question);
  let matn = /حديث/u.test(question) && asked.length === 1 ? asked[0] : '';
  const claims = []; const givers = new Map();
  for (const [current, input] of [[false, priorText], [true, value]]) {
    for (const run of splitStructure(input)) {
      if (run.kind === 'card') continue;
      for (const sentence of sentenceParts(run.text)) {
        const named = quotes(sentence);
        if (named.length === 1 && /حديث/u.test(sentence)) matn = named[0];
        if (!matn || named.length > 1 || /[?؟]/u.test(sentence)) continue;
        const folded = normalizeArabic(sentence.replace(/«[^»]+»/gu, ''));
        const grades = [...folded.matchAll(/(?:^|\s)(موضوع|لا اصل له|ضعيف جدا|ضعيف|حسن|صحيح)(?=\s|$)/gu)]
          .filter((match) => {
            const before = folded.slice(0, match.index).trim();
            if (/(?:ليس|غير|لا)\s*$/u.test(before)) return false;
            return /(?:هذا|حديث|انه|بانه|حكمه|درجته|سنده|اسناده|هو)$/u.test(before)
              || /الحكم عليه/u.test(before)
              || (/^(?:الحديث|حديث)\s/u.test(folded) && match.index + match[0].length === folded.length);
          });
        let gradeEnd = 0;
        for (const match of grades) {
          const scope = folded.slice(gradeEnd, match.index + match[0].length);
          gradeEnd = match.index + match[0].length;
          const credit = detectAttribution(scope);
          const authority = credit && String(credit.claimed || '');
          const owner = authority && AUTHORITY_SOURCES.find((rule) => rule.aliases.some((a) => normalizeArabic(authority).includes(normalizeArabic(a))));
          const speaker = owner ? normalizeArabic(owner.canonical) : authority ? normalizeArabic(authority)
            : /(?:في|حكم) السلسله(?: الضعيفه| الصحيحه)?/u.test(scope) ? 'الالباني' : '';
          const claim = { matn, grade: match[1], speaker, text: auditExcerpt(sentence) };
          const giver = views ? { by: views.graderOf(scope, authority), sentence } : null; // CC52 D: who gives it, a group too, and in which sentence
          const first = claims.find((a) => a.matn === matn && a.grade !== claim.grade
            && !(a.speaker && speaker && a.speaker !== speaker)
            && !(giver && givers.get(a) && givers.get(a).sentence !== sentence && views.twoGraders(givers.get(a).by, giver.by)));
          if (first && current) return Object.freeze({ detected: true, rule: 'grade_conflict', first, later: claim });
          claims.push(claim); if (giver) givers.set(claim, giver);
        }
      }
    }
  }
  return Object.freeze({ detected: false, rule: null, first: null, later: null });
}

/**
 * Review one proposed answer without I/O or ambient state.
 *
 * @param {{text: string, evidence: Array<object>, domain: 'fiqh'|'general'|'mixed', mode: string,
 *   khilafFromOpinions?: boolean|null, opinionCount?: number|null,
 *   truncated?: boolean|null}} input
 * @returns {{text: string, annotations: Array<object>, verdict: object}}
 */
export function reviewAnswer({
  text, evidence, domain, mode, khilafFromOpinions, opinionCount, truncated, requestedIdentity,
  // ITEM C6 -- 2026-10-15 brain-line: the question's topic class (lib/policy/core.js classifyTopic), optional
  topic = '', question = '', priorText = '', priorGradeText = priorText,
  subjectTerms = null, // ITEM 35-D2 R7 (brain35-2 F6): the question's stemmed issue terms (a Set), or null: the party filter off
  views = null, // CC52 D: the readers by which two reports, a supposition and two graders are no contradiction (lib/cc52-views.js, handed in: this module imports nothing), or null: as before
  alName = false, // CC57 B2: a credited name that holds «آل» is read whole in the relative-clause frame (CREDIT_AL_TAIL_RE; lib/cures.js CC57_B2_AL, handed in by the release as `views` is), or false: cut as before
} = {}) {
  if (!['fiqh', 'general', 'mixed'].includes(domain)) {
    throw new TypeError('reviewAnswer domain must be fiqh, general, or mixed');
  }

  const sources = Array.isArray(evidence) ? evidence.map(evidenceView) : [];
  const normalizedKhilafFromOpinions = khilafFromOpinions === true
    ? true : khilafFromOpinions === false ? false : null; // PRESERVE_ABSENT_OPINIONS
  const normalizedOpinionCount = Number.isInteger(opinionCount) && opinionCount >= 0
    ? opinionCount : null;
  const suppressAnswerFooter = truncated === true; // TRUNCATION_IS_STRICTLY_TRUE
  const asked = identityView(requestedIdentity); // E75 — null for every passing mention
  const annotations = [];
  const output = [];
  // The ordinal counts REVIEWED SENTENCES, so an annotation's `sentence` still names the nth thing
  // this reviewer judged. Card material and headings are carried, not judged, and do not consume a
  // number — a verdict that counted them would be reporting work it did not do.
  let ordinal = 0;
  let khilafFromSource = false;
  let khilafFromModelProse = false;
  // ع-٧٧ · the tags this answer ARRIVED carrying, one ledger for the whole answer.
  const incomingTags = new Set();

  for (const run of splitStructure(text)) {
    if (run.kind === 'card') {
      if (run.text.trim()) output.push(run.text.trim());
      continue;
    }
    // ٠-ج — the parts are indexed, not iterated, because a credit's verdict may depend on the
    // sentence that follows it. Two consecutive prose runs cannot occur, so the unit after the
    // last part of a run is a card or nothing — and neither is ever a tail.
    const parts = sentenceParts(run.text);
    for (let partIndex = 0; partIndex < parts.length; partIndex += 1) {
      const rawPart = parts[partIndex];
      const nextPart = partIndex + 1 < parts.length ? parts[partIndex + 1] : null;
      const previousPart = partIndex > 0 ? parts[partIndex - 1] : null; // [r44] (4)
      const part = dropRepeatedIncomingTags(rawPart, incomingTags);
      if (!part) continue;
      if (assertsNothing(part)) { output.push(part); continue; }
      const scopedDomain = sentenceDomain(part, domain);

      if (scopedDomain === 'fiqh') {
        if (!khilafFromModelProse && modelProseDeclaresKhilaf(part, topic)) {
          khilafFromModelProse = true;
        }
        if (!khilafFromSource && sources.some((source) => sourceSupportsKhilaf(part, source))) {
          khilafFromSource = true; // SOURCE_KHILAF_ONLY
        }
        // FOLLOWUP 49 item 6: a name that joins the man a book's title names to the row's own author is no man's name — an unsupported credit, whatever the verb in front of it.
        const mergedName = generaliseMergedBookName(part, sources);
        if (mergedName) {
          output.push(mergedName.text);
          annotations.push(actionRecord(ordinal, scopedDomain, 'removed-unsupported-attribution', part, mergedName.text, {
            claimedAuthority: mergedName.claimed, mergedBookName: true,
          }));
          ordinal += 1;
          continue;
        }
        const attribution = detectAttribution(part, alName === true); // CC57 B2
        if (attribution) {
          // ر٦ — لفظُ الجلالةِ يخرجُ من مسارِ النسبةِ كلِّه. See DIVINE_AUTHORITY_NAMES.
          if (attributionNamesGod(attribution)) {
            output.push(part);
            annotations.push(actionRecord(ordinal, scopedDomain, DIVINE_NAME_EXEMPT, part, part, {
              claimedAuthority: attribution.claimed,
            }));
            ordinal += 1;
            continue;
          }
          const matched = attributedEvidenceFor(part, attribution, sources);
          if (matched) {
            output.push(part);
            annotations.push(actionRecord(ordinal, scopedDomain, 'kept-sourced-attribution', part, part, {
              claimedAuthority: attribution.claimed,
              evidenceId: matched.id,
              source: matched.url || matched.identifier,
            }));
            ordinal += 1;
            continue;
          }

          // ITEM A-6 (brain35, 2026-11-06): a bare «قال Y» the cited page reports goes out WITH the cue written in.
          const mediatedBatch = mediatedAttributionRewrite(part, attribution, sources);
          if (mediatedBatch) {
            output.push(mediatedBatch.text);
            annotations.push(actionRecord(ordinal, scopedDomain, MEDIATED_ATTRIBUTION, part, mediatedBatch.text, {
              claimedAuthority: attribution.claimed, evidenceId: mediatedBatch.row.id, mediator: mediatedBatch.mediator,
            }));
            ordinal += 1;
            continue;
          }
          // §٢/٢ — CHECKED BEFORE ANYTHING IS CUT. A credit whose removal would leave the
          // sentence holding a preposition with no object is left where it is, and the sentence
          // is marked instead. The mark says exactly what is true of it: understanding, not
          // transmitted text.
          if (removalBreaksSentence(part, attribution)) {
            // [r44] (4) — the credit stays, but a frame after it that names nobody is his.
            const impliedHere = impliedSpeakerRewrite(part, previousPart, sources);
            if (impliedHere) {
              output.push(impliedHere.text);
              annotations.push(actionRecord(ordinal, scopedDomain, 'removed-unsupported-attribution', part, impliedHere.text, {
                claimedAuthority: impliedHere.claimed, impliedSpeaker: true,
              }));
              ordinal += 1;
              continue;
            }
            const marked = part;
            output.push(marked);
            annotations.push(actionRecord(ordinal, scopedDomain, 'kept-unsupported-attribution-marked', part, marked, {
              claimedAuthority: attribution.claimed,
            }));
            ordinal += 1;
            continue;
          }

          const generalized = generalizeAttribution(part, attribution);
          // ٠-ج — WITHHELD, NOT CUT, and asked HERE rather than one branch lower down where it
          // reads more naturally. The three lines that open that branch are a mutation seam:
          // output-reviewer-matrix-guard and tag-honesty-guard each weld the sentence mark back
          // onto `output.push(reviewed)` and require their own fixtures to kill it, and they match
          // those three lines byte for byte. A statement inserted between them does not fail the
          // guards honestly — it makes the mutation MISS, so a mutant that should have died is
          // never applied at all. `generalized &&` is what keeps this equivalent to asking it
          // inside: an empty generalisation still falls through to the understanding tag, exactly
          // as before, so only a real strike can become this verdict. See PRONOUN_TAIL_VERBS.
          if (generalized && strikeWouldRehomePronounTail(nextPart, annotations)) {
            output.push(part);
            annotations.push(actionRecord(ordinal, scopedDomain, PRONOUN_TAIL_KEPT, part, part, {
              claimedAuthority: attribution.claimed,
            }));
            ordinal += 1;
            continue;
          }
          // NOTHING IS MARKED HERE ANY MORE, AND THAT IS THE WHOLE OF WHAT THIS BRANCH NOW DOES.
          // This comment used to say the line-level mark SURVIVED here and only here — that the
          // reader could tell this one sentence had lost an attribution. 01de3a8 removed the four
          // confidence marks on the owner’s order, and the comment was left behind describing a
          // line that no longer exists. It is corrected rather than deleted because what it was
          // guarding is worth stating in the negative:
          //
          // The sentence ships with the unsupported name generalised away and its meaning intact,
          // and NOTHING in the delivered answer says which sentence that happened to. The bottom
          // notice never could say it, which is why the mark stood here in the first place. The
          // record survives only in `annotations` — `removed-unsupported-attribution`, written
          // just below — and the reader does not see annotations.
          const reviewed = generalized || '';
          if (reviewed) {
            output.push(reviewed);
            annotations.push(actionRecord(ordinal, scopedDomain, 'removed-unsupported-attribution', part, reviewed, {
              claimedAuthority: attribution.claimed,
            }));
            ordinal += 1;
            continue;
          }
        }

        // [r44] (4) — no credit in the sentence, but a frame that names nobody whose speaker was named.
        const implied = attribution ? null : impliedSpeakerRewrite(part, previousPart, sources);
        if (implied) {
          output.push(implied.text);
          annotations.push(actionRecord(ordinal, scopedDomain, 'removed-unsupported-attribution', part, implied.text, {
            claimedAuthority: implied.claimed, impliedSpeaker: true,
          }));
          ordinal += 1;
          continue;
        }
        // THE RULING IS STILL DELIVERED, AND STILL DELIVERED MARKED — the mark is now the answer's,
        // not the sentence's. Explicit disagreement prose is only the weakest answer-level signal:
        // source and opinion evidence retain naming priority, and every signal shares one tail.
        let reviewed = part;
        output.push(reviewed);
        annotations.push(actionRecord(ordinal, scopedDomain, 'tagged-fiqh-understanding', part, reviewed));
        ordinal += 1;
        continue;
      }

      if (isVariableClaim(part)) {
        const matched = dynamicEvidenceFor(part, sources);
        if (matched) {
          // AA-64: the tail is what this sentence does not already say. An empty tail means
          // the sentence said all of it, which is the case the url-and-date test used to be.
          const tail = sourceTail(matched, part);
          const reviewed = tail ? `${part}\n${tail}` : part;
          output.push(reviewed);
          annotations.push(actionRecord(ordinal, scopedDomain, 'kept-dynamic-with-dated-source', part, reviewed, {
            evidenceId: matched.id, source: matched.url, date: matched.date,
          }));
        } else {
          output.push(DYNAMIC_UNSOURCED);
          annotations.push(actionRecord(ordinal, scopedDomain, 'replaced-unsupported-dynamic-claim', part, DYNAMIC_UNSOURCED));
        }
        ordinal += 1;
        continue;
      }

      // The same treatment for the same reason: «معرفةٌ مستقرة غير منقولة» stamped on every
      // sentence of a general answer is the identical flood measured on the platform at 13:26:22Z,
      // seven stamps deep, and it distinguishes nothing between one sentence and the next.
      // البند ٤ — a credit is examined here too. See generalAttributionReview.
      const credited = generalAttributionReview(part, sources, { next: nextPart, annotations, previous: previousPart, alName });
      if (credited) {
        output.push(credited.text);
        annotations.push(actionRecord(
          ordinal, scopedDomain, credited.action, part, credited.text, credited.extra));
        ordinal += 1;
        continue;
      }
      output.push(part);
      annotations.push(actionRecord(ordinal, scopedDomain, 'tagged-stable-general-knowledge', part, part));
      ordinal += 1;
    }
  }

  const notices = [];
  const releasedViews = releasedViewsIn(output, null, { subjectTerms }); // ITEM A-1 · ITEM 35-D2 R7 (brain35-2 F6): on the question's subject
  const khilafTrigger = khilafTriggerFor(
    khilafFromSource, normalizedKhilafFromOpinions, khilafFromModelProse, { topic, releasedViews, declaredDispute: releasedDisputeDeclared(output) }, // ITEM 35 (brain35-5g K4b)
  );
  if (!suppressAnswerFooter) {
    if (khilafTrigger && !output.some((chunk) => chunk.includes(KHILAF_TAIL.trim()))) {
      notices.push(KHILAF_TAIL.trim());
    }
  }
  // E75 — OUTSIDE the truncation block. See the detector's head: a half-written answer about the
  // wrong man is still about the wrong man.
  const identity = requestedIdentityRespected(output.join('\n'), asked);
  if (!identity.respected && !output.some((chunk) => chunk.includes(identity.notice))) {
    notices.push(identity.notice);
  }
  if (notices.length) output.splice(noticeInsertionIndex(output), 0, ...notices);

  // REVIEWER_INVARIANT_NON_EMPTY: a non-empty proposal may be shortened, but never annihilated.
  // Empty input also receives the explicit last rung, so every caller gets a usable string.
  const reviewedText = output.join('\n').trim() || LAST_RESORT;
  if (!output.length) {
    annotations.push(actionRecord(0, domain, 'last-resort-no-reliable-text', String(text ?? ''), reviewedText));
  }

  const counts = {};
  for (const item of annotations) counts[item.action] = (counts[item.action] || 0) + 1;
  const selfContradiction = detectSelfContradiction(priorText ? priorText + '\n' + reviewedText : reviewedText, views);
  const integrity = sentenceIntegrity(text, { question });
  const verdict = Object.freeze({
    version: 'freebrain-b-v1',
    domain,
    mode: String(mode ?? ''),
    sentences: annotations.map((item) => Object.freeze({
      sentence: item.sentence,
      domain: item.domain,
      action: item.action,
      evidenceId: item.evidenceId || null,
      ...(DESTRUCTIVE_ACTIONS.has(item.action) ? {
        before: auditExcerpt(item.input),
        after: auditExcerpt(item.output),
      } : {}),
      // THIRD ORDER, STEP 1-C — a removal whose name a general speaker REPLACED (step 6) says so.
      // The sentence is whole and says who holds the view in general terms: nothing was cut out of
      // it and nothing false is in it. lib/free-brain/loop.js reads this flag, and only this flag.
      ...(item.action === 'removed-unsupported-attribution' && speakerWasGeneralised(item.input, item.output)
        ? { generalizedSpeaker: true } : {}),
    })),
    counts: Object.freeze(counts),
    usedLastResort: reviewedText === LAST_RESORT,
    khilafFromSource,
    khilafFromOpinions: normalizedKhilafFromOpinions,
    khilafFromModelProse,
    opinionCount: normalizedOpinionCount,
    khilafTrigger,
    releasedViews, // ITEM A-1
    answerFooterSuppressedReason: suppressAnswerFooter ? 'truncated' : null,
    selfContradiction, // SELF_CONTRADICTION_FIELD_ALWAYS_PRESENT
    sentenceIntegrity: integrity,
    gradeConsistency: hadithGradeConsistency(text, { question, priorText: priorGradeText, views }),
    // E75 — ALWAYS PRESENT, and `true` when nobody in particular was asked about. A caller
    // reading this must be able to tell «respected» from «not checked» without guessing, and
    // `requestedIdentityReason` is the empty string in both of those two cases.
    requestedIdentityRespected: identity.respected,
    requestedIdentityReason: identity.reason,
  });

  return { text: reviewedText, annotations: Object.freeze(annotations), verdict };
}

// ── THE TWO LEVELS (§٢) ──────────────────────────────────────────────────────
//
// `reviewAnswer` above is unchanged and stays the oracle: it sees the whole answer,
// and tools/stream-p1/equivalence-proof.cjs compares this against it byte for byte.
// Nothing below is permitted to disagree with it.
//
// THE LOCAL LEVEL reviews a sentence the moment that sentence is complete, and only
// then is the sentence handed onward. What went out is therefore never taken back.
// THE GLOBAL LEVEL runs once, after the last sentence, and it may only APPEND: the
// disagreement tail and the two answer-level notices. If the closing block ever
// wants to put a notice BEHIND text already sent, that is not settled quietly —
// `violations` records it, and the caller is expected to refuse to stream, per §٥/١.
//
// WHY UNITS, AND WHY THE LAST ONE IS ALWAYS HELD. The reviewer's own splitters are
// re-run over everything received so far, so segmentation cannot drift from the
// oracle's. Every unit but the final one is settled: a boundary the splitters have
// already committed to cannot move when more text arrives. The final unit can still
// grow — a full stop is not a sentence end until the next character proves it, and a
// quotation still open suppresses every boundary inside it — so it is held until
// `end()`. That is §٢'s «جملةٌ ناقصةٌ لا تُبَثُّ أبدًا», enforced by the structure
// rather than promised by a comment.

function reviewUnits(value) {
  const units = [];
  for (const run of splitStructure(value)) {
    if (run.kind === 'card') { units.push({ kind: 'card', text: run.text }); continue; }
    for (const part of sentenceParts(run.text)) units.push({ kind: 'prose', text: part });
  }
  return units;
}

/**
 * Review one answer as it is written, sentence by sentence.
 *
 * `push` returns the chunks that are ready to go on the wire, already reviewed.
 * `end` returns the last held sentence, the answer-level notices, and the same
 * `{text, annotations, verdict}` shape `reviewAnswer` returns.
 *
 * @param {{evidence?: Array<object>, domain: 'fiqh'|'general'|'mixed', mode?: string,
 *   khilafFromOpinions?: boolean|null, opinionCount?: number|null,
 *   truncated?: boolean|null}} input
 */
export function createReviewStream({
  evidence, domain, mode, khilafFromOpinions, opinionCount, truncated, onUnit, requestedIdentity, question = '',
  topic = '', // ITEM A-1: the question's topic class, optional (the same gate as reviewAnswer)
  subjectTerms = null, // ITEM 35-D2 R7 (brain35-2 F6): as reviewAnswer's
} = {}) {
  if (!['fiqh', 'general', 'mixed'].includes(domain)) {
    throw new TypeError('createReviewStream domain must be fiqh, general, or mixed');
  }

  const sources = Array.isArray(evidence) ? evidence.map(evidenceView) : [];
  const normalizedKhilafFromOpinions = khilafFromOpinions === true
    ? true : khilafFromOpinions === false ? false : null;
  const normalizedOpinionCount = Number.isInteger(opinionCount) && opinionCount >= 0
    ? opinionCount : null;
  const suppressAnswerFooter = truncated === true;

  const annotations = [];
  const output = [];
  const settled = [];
  const violations = [];
  let buffer = '';
  let ordinal = 0;
  let closed = false;
  let khilafFromSource = false;
  let khilafFromModelProse = false;
  // ع-٧٧ · the same ledger, per stream. A unit is read on the way in, before it is emitted, so
  // the prefix the reader already holds is never revisited.
  const incomingTags = new Set();

  // ── §١/ب — IS THIS UNIT'S ATTRIBUTION VERDICT SETTLED BY THE EVIDENCE IN HAND? ──
  //
  // Every evidence test below is a `find`/`some` over `sources`, and `sources` only ever
  // GROWS as an answer is written: rows enter it in first-citation order and none is ever
  // removed. So each test is monotone — a row arriving later can turn «no match» into «a
  // match», and can never do the reverse, and the row a `find` settles on cannot be
  // displaced by one appended after it.
  //
  // THAT MONOTONICITY IS THE WHOLE PREDICATE. A unit whose attribution is MATCHED is
  // decided for good. A unit whose attribution is detected and NOT matched is not decided
  // at all: the next row may support it, and then this sentence keeps a name that the
  // evidence in hand would have stripped. `mark()` says exactly that and nothing more —
  // it does not change one character of what this function emits, and the whole-text
  // oracle is untouched by it.
  //
  // AND THE UNMATCHED CASE IS MARKED ONCE, ABOVE ITS THREE OUTCOMES, so the branch where
  // generalisation comes back empty and the sentence falls through to
  // `tagged-fiqh-understanding` is covered with the two that tag it. That fall-through
  // emits the same characters either way, but its ANNOTATION would still change under a
  // later row, and `باب النسبة` is judged by the verdict and not only by the bytes.
  /** The local level. One unit in, the chunks it produces out. */
  const reviewUnitInner = (unit, mark, nextUnit, previousUnit) => {
    const previousPart = previousUnit && previousUnit.kind !== 'card' ? previousUnit.text : null; // [r44] (4)
    const produced = [];
    const emit = (chunk) => { produced.push(chunk); output.push(chunk); };

    if (unit.kind === 'card') {
      if (unit.text.trim()) emit(unit.text.trim());
      return produced;
    }

    // ع-٧٧ · read on the way IN, before this unit is emitted — the same ledger and the same
    // reader the batch path uses, so the two paths cannot drop a different copy. A unit that was
    // nothing but a repeated tag becomes empty and is not sent at all.
    const part = dropRepeatedIncomingTags(unit.text, incomingTags);
    if (!part) return produced;
    if (assertsNothing(part)) { emit(part); return produced; }
    const scopedDomain = sentenceDomain(part, domain);

    if (scopedDomain === 'fiqh') {
      if (!khilafFromModelProse && modelProseDeclaresKhilaf(part, topic)) khilafFromModelProse = true;
      if (!khilafFromSource && sources.some((source) => sourceSupportsKhilaf(part, source))) {
        khilafFromSource = true;
      }
      // FOLLOWUP 49 item 6: the same merged-name rule as the batch path, and `mark()` for the same reason: a sentence whose name is about to change is not settled.
      const mergedName = generaliseMergedBookName(part, sources);
      if (mergedName) {
        mark();
        emit(mergedName.text);
        annotations.push(actionRecord(ordinal, scopedDomain, 'removed-unsupported-attribution', part, mergedName.text, {
          claimedAuthority: mergedName.claimed, mergedBookName: true,
        }));
        ordinal += 1;
        return produced;
      }
      const attribution = detectAttribution(part);
      if (attribution) {
        // ر٦ — والبثُّ يخرجُ منها كما يخرجُ النصّ، ولا يُعلَّمُ بشيء: الوحدةُ مستقرّةٌ لا تُراجَع.
        if (attributionNamesGod(attribution)) {
          emit(part);
          annotations.push(actionRecord(ordinal, scopedDomain, DIVINE_NAME_EXEMPT, part, part, {
            claimedAuthority: attribution.claimed,
          }));
          ordinal += 1;
          return produced;
        }
        const matched = attributedEvidenceFor(part, attribution, sources);
        if (!matched) mark();
        if (matched) {
          emit(part);
          annotations.push(actionRecord(ordinal, scopedDomain, 'kept-sourced-attribution', part, part, {
            claimedAuthority: attribution.claimed,
            evidenceId: matched.id,
            source: matched.url || matched.identifier,
          }));
          ordinal += 1;
          return produced;
        }
        // ITEM A-6 (brain35, 2026-11-06): the same rewrite the two paths above make, on the same sentence.
        const mediatedStream = mediatedAttributionRewrite(part, attribution, sources);
        if (mediatedStream) {
          emit(mediatedStream.text);
          annotations.push(actionRecord(ordinal, scopedDomain, MEDIATED_ATTRIBUTION, part, mediatedStream.text, {
            claimedAuthority: attribution.claimed, evidenceId: mediatedStream.row.id, mediator: mediatedStream.mediator,
          }));
          ordinal += 1;
          return produced;
        }
        if (removalBreaksSentence(part, attribution)) {
          // [r44] (4) — the same rewrite the oracle makes, on the same two sentences.
          const impliedHere = impliedSpeakerRewrite(part, previousPart, sources);
          if (impliedHere) {
            mark();
            emit(impliedHere.text);
            annotations.push(actionRecord(ordinal, scopedDomain, 'removed-unsupported-attribution', part, impliedHere.text, {
              claimedAuthority: impliedHere.claimed, impliedSpeaker: true,
            }));
            ordinal += 1;
            return produced;
          }
          const marked = part;
          emit(marked);
          annotations.push(actionRecord(ordinal, scopedDomain, 'kept-unsupported-attribution-marked', part, marked, {
            claimedAuthority: attribution.claimed,
          }));
          ordinal += 1;
          return produced;
        }
        const generalized = generalizeAttribution(part, attribution);
        const reviewed = generalized || '';
        if (reviewed) {
          // ٠-ج — the same withholding the oracle makes, on the same evidence. See the scheduler below
          // for why the unit behind this one is already final when this is asked.
          if (strikeWouldRehomePronounTail(nextUnit ? nextUnit.text : null, annotations)) {
            emit(part);
            annotations.push(actionRecord(ordinal, scopedDomain, PRONOUN_TAIL_KEPT, part, part, {
              claimedAuthority: attribution.claimed,
            }));
            ordinal += 1;
            return produced;
          }
          emit(reviewed);
          annotations.push(actionRecord(ordinal, scopedDomain, 'removed-unsupported-attribution', part, reviewed, {
            claimedAuthority: attribution.claimed,
          }));
          ordinal += 1;
          return produced;
        }
      }
      // [r44] (4) — the oracle's rewrite for a sentence with no credit in it.
      const implied = attribution ? null : impliedSpeakerRewrite(part, previousPart, sources);
      if (implied) {
        mark();
        emit(implied.text);
        annotations.push(actionRecord(ordinal, scopedDomain, 'removed-unsupported-attribution', part, implied.text, {
          claimedAuthority: implied.claimed, impliedSpeaker: true,
        }));
        ordinal += 1;
        return produced;
      }
      emit(part);
      annotations.push(actionRecord(ordinal, scopedDomain, 'tagged-fiqh-understanding', part, part));
      ordinal += 1;
      return produced;
    }

    if (isVariableClaim(part)) {
      const matched = dynamicEvidenceFor(part, sources);
      if (!matched) mark();
      if (matched) {
        // AA-64: the same rule as the batch path. See the note on sourceTail.
        const tail = sourceTail(matched, part);
        const reviewed = tail ? `${part}\n${tail}` : part;
        emit(reviewed);
        annotations.push(actionRecord(ordinal, scopedDomain, 'kept-dynamic-with-dated-source', part, reviewed, {
          evidenceId: matched.id, source: matched.url, date: matched.date,
        }));
      } else {
        emit(DYNAMIC_UNSOURCED);
        annotations.push(actionRecord(ordinal, scopedDomain, 'replaced-unsupported-dynamic-claim', part, DYNAMIC_UNSOURCED));
      }
      ordinal += 1;
      return produced;
    }

    // البند ٤ — the same examination, and `mark()` for the same reason the fiqh branch
    // calls it: a sentence whose credit is about to be withdrawn is NOT settled, so it may not
    // be released early and then altered behind the reader.
    const credited = generalAttributionReview(part, sources, {
      next: nextUnit ? nextUnit.text : null,
      annotations,
      previous: previousPart,
    });
    if (credited) {
      if (!credited.settled) mark();
      emit(credited.text);
      annotations.push(actionRecord(
        ordinal, scopedDomain, credited.action, part, credited.text, credited.extra));
      ordinal += 1;
      return produced;
    }
    emit(part);
    annotations.push(actionRecord(ordinal, scopedDomain, 'tagged-stable-general-knowledge', part, part));
    ordinal += 1;
    return produced;
  };

  /**
   * The reporter. `settled` travels beside the chunks rather than inside them, because a
   * caller that inferred it from the emitted text would be reading a fingerprint — and the
   * one thing this file's §٠ forbids is deciding attribution by a fingerprint.
   */
  const reviewUnit = (unit, nextUnit, previousUnit) => {
    let unitSettled = true;
    const produced = reviewUnitInner(unit, () => { unitSettled = false; }, nextUnit, previousUnit);
    if (onUnit) onUnit({ kind: unit.kind, text: unit.text, settled: unitSettled, produced });
    return produced;
  };

  /** Review every unit up to `limit`, after proving the settled ones did not move. */
  const advance = (limit) => {
    const units = reviewUnits(buffer);
    for (let index = 0; index < settled.length; index += 1) {
      const current = units[index];
      if (!current || current.kind !== settled[index].kind || current.text !== settled[index].text) {
        // A settled unit moved under us. Sending it was a mistake that cannot be
        // undone, so it is named here rather than papered over.
        violations.push({
          kind: 'settled-unit-changed',
          at: index,
          was: settled[index].text,
          now: current ? current.text : null,
        });
      }
    }
    const ready = [];
    // ٠-ج — A CREDIT IS NOT JUDGED WHILE THE SENTENCE BEHIND IT IS STILL BEING WRITTEN.
    // The oracle reads the whole answer, so it always sees the tail; the stream sees only what
    // has arrived, and the LAST unit is the one the splitters may still move. A unit that
    // carries a credit and whose follower is that still-growing last unit is therefore held for
    // one more round. This delays bytes and never changes them: what is finally emitted, and in
    // what order, is exactly what the oracle emits, which is the whole point of the hold.
    const closing = !Number.isFinite(limit);
    for (let index = settled.length; index < Math.min(limit, units.length); index += 1) {
      const nextUnit = index + 1 < units.length ? units[index + 1] : null;
      if (!closing && index + 1 >= units.length - 1 && unitCarriesCredit(units[index])) break;
      ready.push(...reviewUnit(units[index], nextUnit, index > 0 ? units[index - 1] : null));
      settled.push(units[index]);
    }
    return ready;
  };

  return {
    /** Feed the next piece of the model's text. Returns reviewed chunks ready to send. */
    push(chunk) {
      if (closed) throw new Error('createReviewStream: push after end');
      buffer += String(chunk ?? '');
      // The last unit is never settled: only text that follows can prove where it ends.
      return advance(reviewUnits(buffer).length - 1);
    },

    /** No more text is coming. Returns the held sentence, then the global level's appendix. */
    end() {
      if (closed) throw new Error('createReviewStream: end called twice');
      closed = true;
      const tail = advance(Number.POSITIVE_INFINITY);

      const emittedCount = output.length;
      const notices = [];
      const releasedViews = releasedViewsIn(output, null, { subjectTerms }); // ITEM A-1 · ITEM 35-D2 R7 (brain35-2 F6): on the question's subject
      const khilafTrigger = khilafTriggerFor(
        khilafFromSource, normalizedKhilafFromOpinions, khilafFromModelProse, { topic, releasedViews, declaredDispute: releasedDisputeDeclared(output) }, // ITEM 35 (brain35-5g K4b)
      );
      if (!suppressAnswerFooter) {
        if (khilafTrigger && !output.some((chunk) => chunk.includes(KHILAF_TAIL.trim()))) {
          notices.push(KHILAF_TAIL.trim());
        }
      }
      // E75 — the SAME detector on the same joined text, outside the truncation block exactly as
      // the oracle has it. The two levels must not be able to reach different sentences here.
      const identity = requestedIdentityRespected(output.join('\n'), identityView(requestedIdentity));
      if (!identity.respected && !output.some((chunk) => chunk.includes(identity.notice))) {
        notices.push(identity.notice);
      }
      if (notices.length) {
        const at = noticeInsertionIndex(output);
        if (at < emittedCount) {
          // §٥/١. The notice belongs behind text the reader already has. Nothing is
          // withdrawn: the violation is reported, and the caller must not stream.
          violations.push({ kind: 'notice-behind-emitted', at, emitted: emittedCount });
        }
        output.splice(at, 0, ...notices);
      }

      const reviewedText = output.join('\n').trim() || LAST_RESORT;
      if (!output.length) {
        annotations.push(actionRecord(0, domain, 'last-resort-no-reliable-text', buffer, reviewedText));
      }

      const counts = {};
      for (const item of annotations) counts[item.action] = (counts[item.action] || 0) + 1;
      const selfContradiction = detectSelfContradiction(reviewedText);
      const verdict = Object.freeze({
        version: 'freebrain-b-v1',
        domain,
        mode: String(mode ?? ''),
        sentences: annotations.map((item) => Object.freeze({
          sentence: item.sentence,
          domain: item.domain,
          action: item.action,
          evidenceId: item.evidenceId || null,
          ...(DESTRUCTIVE_ACTIONS.has(item.action) ? {
            before: auditExcerpt(item.input),
            after: auditExcerpt(item.output),
          } : {}),
        })),
        counts: Object.freeze(counts),
        usedLastResort: reviewedText === LAST_RESORT,
        khilafFromSource,
        khilafFromOpinions: normalizedKhilafFromOpinions,
        khilafFromModelProse,
        opinionCount: normalizedOpinionCount,
        khilafTrigger,
        releasedViews, // ITEM A-1
        answerFooterSuppressedReason: suppressAnswerFooter ? 'truncated' : null,
        requestedIdentityRespected: identity.respected, // E75
        requestedIdentityReason: identity.reason,
        selfContradiction,
        sentenceIntegrity: sentenceIntegrity(buffer, { question }),
        gradeConsistency: hadithGradeConsistency(buffer, { question }),
      });

      return {
        tail,
        notices,
        text: reviewedText,
        annotations: Object.freeze(annotations),
        verdict,
        violations,
      };
    },
  };
}

export const REVIEW_TAGS = TAGS;
export const REVIEW_LAST_RESORT = LAST_RESORT;
export const REVIEW_DYNAMIC_UNSOURCED = DYNAMIC_UNSOURCED;

// ── E75 · THE IDENTITY CHECK, LENT TO THE SEAT EVERY READER PASSES ───────────
//
// MEASURED, AND IT IS THE WHOLE REASON THESE THREE NAMES ARE PUBLISHED.
// PATH-TAKEN-REPORT-2026-09-04.md counted 57 exits in api/ask.js. This module is
// imported at runtime by lib/free-brain/review.js:39 and lib/sentence-stream.js:52,
// and those only by lib/free-brain/loop.js:55 and :67, and that file only by
// api/ask.js:1522 — inside the branch opened at api/ask.js:1517. So the detector
// above reaches EXACTLY ONE of the 57. It is not dead; it is narrow.
//
// The seat every reader does pass is lib/finalize-reader-text.js. It is lent these
// three rather than being given a copy of them, and the difference is the point:
//
//   * a second copy of the wording is a second wording the day one of them is
//     edited, and «one wording in the whole product» is the rule this file already
//     keeps for the khilaf tail and the two honesty notices;
//   * a second copy of the DECISION is a second policy, and the one that ships is
//     whichever module the reader's request happened to touch.
//
// AND NOTHING MOVES. The literals stay on their own lines (:1244, :1245, :1252),
// the decision stays at :1306, and the placement rule stays at :1020 — so their
// bytes cannot change by being exported, and guards/output-reviewer-matrix-guard.cjs
// keeps the exact source line it mutates at :1881.
//
// THIS MODULE IMPORTS NOTHING AND MUST GO ON IMPORTING NOTHING.
// guards/output-reviewer-mutant-lib.cjs:18-22 copies THIS FILE ALONE into a temp
// directory and imports the copy; one relative import here and every mutation-backed
// gate stops loading. Exporting is safe in a way that importing would not be, and
// that asymmetry is why the borrowing runs in this direction and not the other.
// ── AA-86 · THE MARKS ARE NOT THE ANSWER ────────────────────────────────────
//
// Every string in the list below is something THIS FILE welds onto an answer in order to
// qualify it: the three honesty tags, the two notices that carry them, and the two identity
// notices. Not one of them is a ruling, a narration or a fact. Each is a statement ABOUT the
// text beside it, and a reply consisting of nothing else has told the reader nothing at all.
//
// MEASURED (PRE-MERGE-AUDIT-2026-09-04.md §4, case C4). A reviewed answer whose one
// substantive sentence was then removed downstream reached the reader as 224 bytes of which
// ZERO were an answer — a bare TAGS.ATTRIBUTION_REMOVED on the first line, and the fiqh notice on
// the second — with ok=true and outcome=CLEAN. The note at the head of NOTICES above says
// «no line in a reviewed answer is ever the bare tag». That was true of this file and stopped
// being true of the product the moment a later pass could remove the sentence in front of a tag.
//
// SO THE PREDICATE LIVES HERE, WITH THE WORDING, AND NOT AT THE SEAT. The reason is the one
// stated at the foot of this file for the three borrowed already: a second copy of the wording
// is a second wording the day one of them is edited. The seat asks the question; this file
// owns the vocabulary the question is asked in.
//
// THE AMBIGUITY NOTICE IS DELIBERATELY ABSENT FROM THE LIST. It names the candidates and ends
// in a question the reader can answer, so a reply that is only that notice is still something
// addressed to him. Leaving it out is the direction that refuses LESS, which is the direction
// of the unknown everywhere else in this file.
//
// THE TWO ANSWER-LEVEL NOTICES ARE NO LONGER IN THIS LIST because they are no longer written
// (owner, 18 Sep — see the head of this file). The ordering note they carried — notices before
// tags, because each notice BEGAN with its own tag — died with them. What is left is what this
// file can still weld on: the identity notices, and the tag vocabulary a model may echo.
const READER_MARKS = Object.freeze([
  ...Object.values(IDENTITY_NOTICES),
  ...Object.values(TAGS),
]);

/**
 * Does this text carry anything the reader was actually answered WITH, once every mark this
 * file welds on is taken away?
 *
 * The test is `NO_CONTENT_RE`'s own — a letter or a digit — reused here rather than rewritten,
 * for the same reason it exists there: what a segment IS decides, never how long it is.
 *
 * @param {string} text
 * @returns {boolean}
 */
function carriesReaderSubstance(text) {
  return !NO_CONTENT_RE.test(foldReaderMarks(text));
}

/**
 * ── AA-89 · THE SAME LIST, ASKED A SECOND QUESTION ──────────────────────────
 *
 * The list above answers «is there anything but marks here?». It is lent out below to answer a
 * different one: «what does this line look like to the reader, once the marks this file welds on
 * are taken away?». MEASURED (PRE-MERGE-AUDIT-2026-09-04.md §4/C2): when
 * `TAGS.ATTRIBUTION_REMOVED` is welded after a colon, the line stops ending in a colon,
 * `colonPreambles` returns nothing, and a promise with nothing behind it ships. The invariant
 * stated over `NOTICES` — that no line in a reviewed answer is ever the bare tag — was true of
 * this file and stopped being true of the product the moment a later pass read the line back.
 *
 * ONE FOLDING, NOT TWO. `carriesReaderSubstance` is now written in terms of this function rather
 * than beside it, for the reason stated at the foot of this file: a second copy of the wording is
 * a second wording the day one of them is edited. The seat asks both questions and holds neither
 * list.
 *
 * AND IT NEVER MOVES A LINE. Every mark is welded within one line and none contains a newline, so
 * the folded text has the same line count and the same line indices as the text handed in — which
 * is what lets a caller act on `index` from the folded reading and cut from the original.
 *
 * @param {string} text
 * @returns {string} the same text with every mark this file welds on replaced by a space
 */
function foldReaderMarks(text) {
  let bare = String(text == null ? '' : text);
  for (const mark of READER_MARKS) bare = bare.split(mark).join(' ');
  return bare;
}

/**
 * ── البند ٣ · NO MARK OF THE FIVE REACHES THE READER, BY ANY ROUTE ─────────────
 *
 * `foldReaderMarks` above answers «what does this line LOOK like to the reader?» and replaces
 * each mark with a space so that offsets and line counts survive. This answers a different
 * question — «what does the reader actually GET?» — and so it removes rather than blanks, and it
 * is spelling-insensitive where that one is exact.
 *
 * WHY A SHAPE AND NOT A LIST OF SPELLINGS. `ALL_TAG_SPELLINGS` knows two forms of each mark: as
 * frozen, and with every harakah stripped. The order requires «بكلِّ هجاءٍ مكافئٍ», and a model
 * that writes the mark with SOME of its harakat — or with them in the other order, which is
 * exactly the divergence this very file carried in two comments until today — matches neither.
 * So the bracket pair 【】 is matched as a SHAPE and the body is compared with its marks off:
 * every vowelling of a mark of the five is one of these, and nothing else is.
 *
 * THE MARK ALONE GOES. The sentence that carried it keeps every other character it had; only
 * the whitespace the mark stood between is closed up, and no line is moved, joined or cut. A
 * line that was nothing BUT a mark becomes an empty line rather than a deleted one — removing it
 * would move every line after it, and AA-86 at the seat already answers an answer left with no
 * substance, with a refusal, before this runs.
 *
 * @param {string} value
 * @returns {string} the same text with every mark of the five removed, in any spelling
 */
function stripReaderTags(value) {
  const text = String(value == null ? '' : value);
  if (!text) return text;
  const bareBodies = new Set(Object.values(TAGS).map((visibleTag) => withoutMarks(visibleTag)));
  const stripped = text.replace(/【[^】]*】/gu,
    (whole) => (bareBodies.has(withoutMarks(whole)) ? '' : whole));
  if (stripped === text) return text;
  // Only horizontal whitespace is touched, and only where the mark stood: the newlines, and
  // therefore the paragraphing and every line index, are exactly as they arrived.
  return stripped
    .replace(/[^\S\n]{2,}/gu, ' ')
    .replace(/[^\S\n]+(?=[\n.,،؛:!؟»])/gu, '')
    .replace(/[^\S\n]+$/gu, '');
}
// ── ORDER 54 item 1 (row 68) · THE THREE IMAMS' OWN NAMES, READ AGAINST THE BOOK OF THE MAN THEY NAME ──
// MEASURED (preview 53, question 8, «ما قول الإمام أحمد في القنوت؟»): the card is «مسائل الإمام أحمد رواية ابنه عبد الله · أحمد بن حنبل», every unit that named «الإمام أحمد» was held
// (unsupported_attribution) and then the notice «لم أتبين من تقصد» came out because the name resolved to nobody. A short form of an imam's name is the same man as his full name, and a page
// of HIS OWN book supports the credit. A CLOSED table of three men (the same reason NAME_FORM_ROWS is closed): the claim must be exactly one of the man's forms (an optional «الإمام» in front,
// an optional «رحمه الله» behind, an optional «في رواية ابنه…» that is a run of the row's own title) and the row's author must be that same man. «أحمد شاكر», «أحمد بن حجر» and «مالك بن نبي» are none
// of the forms, so the unit still loses the name. It can only ADD a licence (last term of the `||` in attributedEvidenceFor), and supportsSentence still has to pass.
const IMAM_ROWS = Object.freeze([
  Object.freeze({ man: 'imam-ahmad', forms: Object.freeze(['احمد', 'احمد بن حنبل', 'ابو عبد الله', 'ابو عبد الله احمد بن حنبل']), authors: Object.freeze(['احمد بن حنبل']) }),
  Object.freeze({ man: 'imam-malik', forms: Object.freeze(['مالك', 'مالك بن انس']), authors: Object.freeze(['مالك بن انس']) }),
  Object.freeze({ man: 'imam-shafii', forms: Object.freeze(['الشافعي', 'محمد بن ادريس الشافعي', 'محمد بن ادريس']), authors: Object.freeze(['الشافعي', 'محمد بن ادريس الشافعي', 'الشافعي محمد بن ادريس']) }),
]);
const IMAM_CLAIM_LEAD = new Set(['سئل', 'وسئل', 'الامام']);
const IMAM_CLAIM_TAIL = new Set(['عن', 'ذلك', 'رحمه', 'رحمهم', 'الله']);

// Which imam a claimed name is, with the plain words around it set aside. `rest` is what stands after the name when that is not a plain tail word (it must be «في …» or «رواية …»).
function imamClaimRead(claimedRaw) {
  const words = normalizeArabic(claimedRaw).split(' ').filter(Boolean);
  let best = null;
  for (const row of IMAM_ROWS) {
    for (const form of row.forms) {
      const formWords = form.split(' ');
      for (let at = 0; at + formWords.length <= words.length; at += 1) {
        if (!formWords.every((word, k) => words[at + k] === word)) continue;
        if (!words.slice(0, at).every((word) => IMAM_CLAIM_LEAD.has(word))) continue;
        const after = words.slice(at + formWords.length);
        let k = 0;
        while (k < after.length && IMAM_CLAIM_TAIL.has(after[k])) k += 1;
        const rest = after.slice(k);
        if (rest.length && rest[0] !== 'في' && rest[0] !== 'رواية' && rest[0] !== 'روايه') continue;
        if (!best || formWords.length > best.len) best = { man: row.man, len: formWords.length, rest };
      }
    }
  }
  return best;
}

function imamOfAuthor(authorRaw) {
  const author = normalizeArabic(authorRaw);
  const row = author ? IMAM_ROWS.find((r) => r.authors.includes(author)) : null;
  return row ? row.man : '';
}

function imamBookEvidenceFor(sentence, attribution, evidence) {
  const read = imamClaimRead(attribution.claimed);
  if (!read) return null;
  return evidence.find((row) => {
    if (row.kind !== LIB_BOOK_KIND || row.innerQuote) return false;
    if (imamOfAuthor(row.author) !== read.man) return false;
    if (read.rest.length) {
      const tail = read.rest[0] === 'في' ? read.rest.slice(1) : read.rest;
      if (!tail.length || !containsWholeWords(normalizeArabic(row.bookTitle), tail.join(' '))) return false;
    }
    return supportsSentence(sentence, row);
  }) || null;
}

// The imam the READER asked about, when the asked name is exactly one of his forms (never a name that merely begins with one); '' otherwise.
function imamAskedMan(nameRaw) {
  const read = imamClaimRead(nameRaw);
  return read && !read.rest.length ? read.man : '';
}
const IMAM_TEXT_NAMES = Object.freeze({
  'imam-ahmad': Object.freeze(['الإمام أحمد', 'أحمد بن حنبل', 'أبو عبد الله أحمد بن حنبل']),
  'imam-malik': Object.freeze(['الإمام مالك', 'مالك بن أنس']),
  'imam-shafii': Object.freeze(['الإمام الشافعي', 'الشافعي', 'محمد بن إدريس الشافعي']),
});
function textNamesImam(text, man) {
  return (IMAM_TEXT_NAMES[man] || []).some((name) => namesInText(text, name));
}

export {
  requestedIdentityRespected,
  authorityRule as reviewAuthorityRule,
  identityView,
  noticeInsertionIndex,
  carriesReaderSubstance,
  foldReaderMarks,
  stripReaderTags,
};

// ── البند ٣٦ · الباب (ب) — THE PROPHET FRAME, LENT OUT UNDER TWO OTHER NAMES ────────────────
//
// WHY THESE EXIST. lib/prophet-ascription.js carries the rule that stops another man's description
// reaching the reader as news about the Prophet ﷺ, and that rule needs to know which spellings
// name him. It deliberately does NOT carry its own list: :838 is the only place in this tree that
// says so, and guards/prophet-ascription-guard.cjs section E walks the whole repository to prove
// it. A second list would turn E1 red on sight and would be a second answer to «who is the Prophet
// ﷺ» the day one of them is edited. So the definition is LENT, not copied.
//
// ── AND THE NAMES ARE DELIBERATELY NOT THE LOCAL ONES, WHICH IS THE WHOLE TRICK ─────────────
//
// guards/prophet-ascription-guard.cjs reads this definition off a THROW-AWAY TWIN under
// os.tmpdir(): the reviewer's own bytes plus one appended line, and that line is exactly
//
//     export { PROPHET_FRAME_RE, frameNamesTheProphet };
//
// Exporting either LOCAL NAME from this file under its own spelling would make that appended line
// a DUPLICATE EXPORT, the twin would refuse to parse, and the guard would die at S2 with all 32 of
// its checks unreported. Measured, not reasoned: a twin carrying `export { X as Y }` alongside
// `export { X }` loads and publishes both, because ES modules collide on the EXPORTED name and
// never on the local binding. So the aliases are the seam, and renaming either of them back to its
// local spelling breaks that guard rather than this file.
//
// ── AND THIS FILE STAYS IMPORT-FREE, WHICH IS THE OTHER HALF OF THE SAME SEAM ───────────────
//
// The twin is written into a temporary directory, so ANY relative import added to this module
// would resolve against os.tmpdir() and not against lib/ — ERR_MODULE_NOT_FOUND, and the same
// silent death at S2. That is why the borrowing runs in this direction: lib/prophet-ascription.js
// takes `frame` and `namesTheProphet` as arguments, and nothing in this file reaches out for it.
export { PROPHET_FRAME_RE as prophetFrame, frameNamesTheProphet as frameNamesProphet };

// ITEM C4 (axis row 9) -- 2026-10-15 brain-line: the reviewer's own support test (supportsSentence), for a
// caller that holds a row's text rather than an evidence object. Unchanged and unrelaxed.
export function sentenceSupportedByText(sentence, text) {
  return supportsSentence(String(sentence || ''), { snippet: String(text || ''), title: '' });
}

// SPEED ITEM 17 (BW2): the before-writing path cannot rewrite released text, so the khilaf footer
// this reviewer inserts reaches it as an APPEND at the end (lib/before-writing-v2.js). Lent under
// its own constant so the two paths print one footer, never two spellings of it.
export { KHILAF_TAIL as REVIEW_KHILAF_TAIL };
