// fixtures-r2.mjs -- ORDER BRAIN-D B2R2: the fixtures of this round's bench (section R, bench3-sections.mjs) and of its guard
// (guards/braind-b2r2-guard.cjs reads the copy kept beside it: guards/helpers/braind-b2r2-fixtures.mjs -- the same file).
//
// STAND-INS, ALL OF THEM. Every question, row, judge's word and writer's word below is hand-written; no model and no library
// produced any of it. The matters were checked with batch 2's sibling-check.mjs: none is in any saved material, report or
// order (BRAIN-D-B2R2-work/sibling-candidates.txt and its output). The collections named are rows of the roster
// (lib/fatwa-contract.js FATWA_SCHOLARS) and the books are catalogue ids of lib/madhhab-books.js; THE TEXTS UNDER THEIR NAMES
// ARE THE BENCH'S, NOT THEIRS -- they are never shown to a reader and prove nothing about what any scholar or book says.
// What a real reader model and a real writer do is for the preview (the report's sibling questions).

const book = (subjectId, bookTitle, locator, text) => ({ kind: 'lib_book', subjectId, bookTitle, title: bookTitle, author: 'مؤلف الكتاب', locator, text });
const enc = (term, part, text) => ({ encyclopedia: true, term, part, text });
const HANAFI = 'FC-003532'; const MALIKI = 'FC-003623'; const SHAFII = 'FC-003660'; const HANBALI = 'FC-003727';
const CMP_A = 'FC-003910'; const CMP_B = 'FC-003592';

export const OFFER_FORM = 'وإن شئتَ زدتُك';
export const OFFER_LINE = OFFER_FORM + ' تفصيلَ أدلةِ الفريقين وما أجاب به كلٌّ منهما.';

// ---- rule R2C: the general dispute line -------------------------------------------------------------------------------------------
// `views` = how many views the writer's words set out (the fixture's own count); `offer` = the writer closed with the offer.
const RAHN_ROWS = [
  enc('رهن', 14, 'اختلف الفقهاء في رهن المشاع على قولين: فذهب الحنفية إلى أنه لا يجوز رهن المشاع، وذهب المالكية والشافعية والحنابلة إلى أنه يصح رهن المشاع.'),
  book(HANAFI, 'متن في فروع الحنفية', 'ج2 ص40', 'ولا يجوز رهن المشاع، سواء كان مما يحتمل القسمة أو لا يحتملها، لأن موجب الرهن ثبوت يد الاستيفاء وذلك لا يتصور في الشائع.'),
  book(SHAFII, 'متن في فروع الشافعية', 'ج3 ص88', 'ويصح رهن المشاع من الشريك وغيره، لأن ما جاز بيعه جاز رهنه، ويكون قبضه بقبض الجميع.'),
];
const RAHN_TWO_VIEWS = 'اختلف الفقهاء في رهن المشاع على قولين [[1]].\n\nذهب الحنفية إلى أنه لا يجوز رهن المشاع، لأن موجب الرهن ثبوت يد الاستيفاء وذلك لا يتصور في الشائع [[2]].\n\nوذهب الشافعية إلى أنه يصح رهن المشاع من الشريك وغيره، لأن ما جاز بيعه جاز رهنه [[3]].';
const RAHN_JUDGE = { d: { 1: 1, 2: 1, 3: 1 }, m: { 1: 'w', 2: 'w', 3: 'w' } };
const SUR_ROWS = [
  enc('سؤر', 24, 'اختلف الفقهاء في سؤر الهرة: فذهب جمهور الفقهاء إلى أن سؤر الهرة طاهر غير مكروه، وذهب الحنفية إلى أنه طاهر مكروه.'),
  book(HANBALI, 'متن في فروع الحنابلة', 'ج1 ص31', 'وسؤر الهرة وما دونها في الخلقة طاهر، يجوز شربه والوضوء به ولا يكره.'),
];
const SUR_JUDGE = { d: { 1: 1, 2: 1 }, m: { 1: 'w', 2: 'w' } };
export const R2C_FIXTURES = [
  { id: 'scholar-two-views-then-the-offer', mode: 'scholar', views: 2, offer: true,
    q: 'ما أقوال الفقهاء في رهن المشاع؟', part: { matter: 'رهن المشاع', asks: 'views' }, rows: RAHN_ROWS, judge: RAHN_JUDGE,
    writer: RAHN_TWO_VIEWS + '\n\n' + OFFER_LINE },
  { id: 'scholar-two-views-no-offer', mode: 'scholar', views: 2, offer: false,
    q: 'ما أقوال الفقهاء في رهن المشاع؟', part: { matter: 'رهن المشاع', asks: 'views' }, rows: RAHN_ROWS, judge: RAHN_JUDGE,
    writer: RAHN_TWO_VIEWS },
  { id: 'scholar-own-case-referral-and-the-offer', mode: 'scholar', views: 2, offer: true, case: 'own',
    q: 'رهنت نصيبي المشاع من دار عند صاحب دين لي، فهل رهني صحيح؟', part: { matter: 'رهن المشاع', asks: 'ruling' }, rows: RAHN_ROWS, judge: RAHN_JUDGE,
    writer: RAHN_TWO_VIEWS + '\n\n' + OFFER_LINE },
  { id: 'detailed-two-views', mode: 'deep', views: 2, offer: false,
    q: 'ما أقوال الفقهاء في رهن المشاع؟', part: { matter: 'رهن المشاع', asks: 'views' }, rows: RAHN_ROWS, judge: RAHN_JUDGE,
    writer: RAHN_TWO_VIEWS },
  { id: 'brief-two-views-asked-for', mode: 'brief', views: 2, offer: false,
    q: 'ما أقوال الفقهاء في رهن المشاع؟', part: { matter: 'رهن المشاع', asks: 'views' }, rows: RAHN_ROWS, judge: RAHN_JUDGE,
    writer: RAHN_TWO_VIEWS },
  { id: 'brief-one-view-the-source-speaks-of-a-dispute', mode: 'brief', views: 1, offer: false,
    q: 'ما حكم سؤر الهرة؟', part: { matter: 'سؤر الهرة', asks: 'ruling' }, rows: SUR_ROWS, judge: SUR_JUDGE,
    writer: 'سؤر الهرة طاهر غير مكروه عند جمهور الفقهاء [[1]].' },
  { id: 'brief-one-view-the-writer-says-it-is-disputed', mode: 'brief', views: 1, offer: false,
    q: 'ما حكم سؤر الهرة؟', part: { matter: 'سؤر الهرة', asks: 'ruling' }, rows: SUR_ROWS, judge: SUR_JUDGE,
    writer: 'سؤر الهرة طاهر يجوز شربه والوضوء به ولا يكره [[2]]، وفي المسألة خلاف بين الفقهاء [[1]].' },
  { id: 'detailed-one-view-the-source-speaks-of-a-dispute', mode: 'deep', views: 1, offer: false,
    q: 'ما حكم سؤر الهرة؟', part: { matter: 'سؤر الهرة', asks: 'ruling' }, rows: SUR_ROWS, judge: SUR_JUDGE,
    writer: 'سؤر الهرة طاهر غير مكروه عند جمهور الفقهاء [[1]].\n\nوسؤر الهرة وما دونها في الخلقة طاهر، يجوز شربه والوضوء به [[2]].' },
];

// ---- rule R2D: the ladder decides which rows the brief writer is given ---------------------------------------------------------------
// One matter, its rows on four steps of the ladder (the fatwas first, as a turn gathers them). `expect` = the 1-based places of the
// rows the measure gives the writer (null = the measure does not apply: the rows are the turn's as before); `cross` = whether
// the reader asked for schools (the cross-check block may then be sent in the brief tier).
const MAWAT_ROWS = [
  { scholarId: 'binbaz', publisher: 'ابن باز', answer: 'من أحيا أرضا ميتة فهي له، ولا يشترط إذن الإمام على الصحيح من قولي العلماء، إلا أن يمنع ولي الأمر من ذلك لمصلحة عامة.' },
  { scholarId: 'alfawzan', publisher: 'صالح الفوزان', answer: 'إحياء الموات سبب للملك، والصحيح أنه لا يفتقر إلى إذن الإمام لعموم الحديث، فمن سبق إلى أرض ميتة فأحياها ملكها.' },
  enc('إحياء الموات', 2, 'ذهب جمهور الفقهاء إلى أن إحياء الموات لا يفتقر إلى إذن الإمام، فمن أحيا أرضا ميتة ملكها أذن الإمام أو لم يأذن، وذهب أبو حنيفة إلى اشتراط إذنه.'),
  enc('موات', 39, 'الموات هو الأرض التي لا مالك لها ولا ينتفع بها أحد، وتملك بالإحياء عند جمهور الفقهاء دون توقف على إذن الإمام.'),
  book(CMP_A, 'مختصر في خلاف الفقهاء', 'ج2 ص274', 'واختلفوا هل يشترط في إحياء الموات إذن الإمام: فقال مالك والشافعي وأحمد لا يشترط إذن الإمام، وقال أبو حنيفة يشترط.'),
  book(CMP_B, 'مختصر آخر في خلاف الفقهاء', 'ج5 ص441', 'ولا يفتقر إحياء الموات إلى إذن الإمام في قول أكثر أهل العلم، وقال أبو حنيفة يفتقر إلى إذنه.'),
  book(HANAFI, 'متن في فروع الحنفية', 'ج4 ص98', 'ومن أحيا أرضا ميتة بإذن الإمام ملكها، وإن أحياها بغير إذنه لم يملكها عند أبي حنيفة.'),
  book(SHAFII, 'متن في فروع الشافعية', 'ج2 ص361', 'ومن أحيا مواتا ملكه وإن لم يأذن الإمام، اكتفاء بإذن الشارع.'),
  book(HANBALI, 'متن في فروع الحنابلة', 'ج2 ص180', 'ومن أحيا أرضا ميتة فهي له، أذن الإمام في ذلك أو لم يأذن.'),
];
const all = (n, word) => Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, word]));
const MAWAT_Q = 'ما حكم إحياء الموات بغير إذن الإمام؟';
const MAWAT_WRITER = 'إحياء الموات لا يفتقر إلى إذن الإمام عند جمهور الفقهاء، فمن أحيا أرضا ميتة ملكها أذن الإمام أو لم يأذن [[3]].';
export const R2D_FIXTURES = [
  { id: 'every-row-whole', mode: 'brief', q: MAWAT_Q, part: { matter: 'إحياء الموات بغير إذن الإمام', asks: 'ruling' }, rows: MAWAT_ROWS,
    judge: { d: all(9, 1), m: all(9, 'w') }, writer: MAWAT_WRITER, expect: [3, 4, 5], cross: false },
  { id: 'the-first-step-only-in-part', mode: 'brief', q: MAWAT_Q, part: { matter: 'إحياء الموات بغير إذن الإمام', asks: 'ruling' }, rows: MAWAT_ROWS,
    judge: { d: all(9, 1), m: { ...all(9, 'w'), 3: 'p', 4: 'p', 5: 'p', 6: 'p' }, part: { 3: 'قول الجمهور', 4: 'تعريف الموات', 5: 'ذكر الخلاف', 6: 'ذكر الخلاف' } },
    writer: 'من أحيا أرضا ميتة فهي له، ولا يشترط إذن الإمام على الصحيح من قولي العلماء [[1]].', expect: [1], cross: false },
  { id: 'the-judge-says-no-word', mode: 'brief', q: MAWAT_Q, part: { matter: 'إحياء الموات بغير إذن الإمام', asks: 'ruling' }, rows: MAWAT_ROWS,
    judge: { d: all(9, 1) }, writer: MAWAT_WRITER, expect: [3, 4, 5], cross: false },
  { id: 'a-stored-fatwa-opens-the-answer', mode: 'brief', q: MAWAT_Q, part: { matter: 'إحياء الموات بغير إذن الإمام', asks: 'ruling' }, rows: MAWAT_ROWS,
    title: 'حكم إحياء الموات بغير إذن الإمام', question: 'ما حكم إحياء الموات بغير إذن الإمام؟',
    judge: { d: { ...all(9, 1), 1: 2 }, m: all(9, 'w'), q: { 1: 'same' } }, writer: 'لا يشترط إذن الإمام في إحياء الموات على الصحيح [[1]].', expect: [1, 3], cross: false, direct: true },
  { id: 'the-reader-names-a-school', mode: 'brief', q: 'ما حكم إحياء الموات بغير إذن الإمام عند الحنفية؟',
    part: { matter: 'إحياء الموات بغير إذن الإمام', limits: [{ k: 'school', t: 'الحنفية' }], asks: 'ruling' }, rows: MAWAT_ROWS,
    judge: { d: all(9, 1), m: all(9, 'w') }, writer: 'من أحيا أرضا ميتة بغير إذن الإمام لم يملكها عند أبي حنيفة [[7]].', expect: null, cross: true },
  { id: 'the-reader-asks-for-the-views', mode: 'brief', q: 'ما أقوال الفقهاء في إحياء الموات بغير إذن الإمام؟',
    part: { matter: 'إحياء الموات بغير إذن الإمام', asks: 'views' }, rows: MAWAT_ROWS,
    judge: { d: all(9, 1), m: all(9, 'w') }, writer: MAWAT_WRITER, expect: null, cross: false },
  { id: 'the-reader-asks-for-the-evidence', mode: 'brief', q: 'ما دليل من قال إن إحياء الموات لا يفتقر إلى إذن الإمام؟',
    part: { matter: 'إحياء الموات بغير إذن الإمام', asks: 'evidence' }, rows: MAWAT_ROWS,
    judge: { d: all(9, 1), m: all(9, 'w') }, writer: MAWAT_WRITER, expect: null, cross: false },
  { id: 'no-reading', mode: 'brief', q: MAWAT_Q, part: null, rows: MAWAT_ROWS,
    judge: { d: all(9, 1) }, writer: MAWAT_WRITER, expect: null, cross: null, noReading: true },
  { id: 'detailed-tier', mode: 'deep', q: MAWAT_Q, part: { matter: 'إحياء الموات بغير إذن الإمام', asks: 'ruling' }, rows: MAWAT_ROWS,
    judge: { d: all(9, 1), m: all(9, 'w') }, writer: MAWAT_WRITER, expect: null, cross: true, otherTier: true },
  { id: 'scholar-tier', mode: 'scholar', q: MAWAT_Q, part: { matter: 'إحياء الموات بغير إذن الإمام', asks: 'ruling' }, rows: MAWAT_ROWS,
    judge: { d: all(9, 1), m: all(9, 'w') }, writer: MAWAT_WRITER, expect: null, cross: true, otherTier: true },
];

// ---- rule R2E: the writer does not speak of the workshop ----------------------------------------------------------------------------
// One matter and three rows; each fixture is the writer's words for one turn: sentences that carry one of the workshop's own labels
// (`labelled` = how many of its units carry one) beside sentences that carry none (`plain`).
const SIMSAR_ROWS = [
  { scholarId: 'binbaz', publisher: 'ابن باز', answer: 'لا حرج في أخذ السمسار أجرة معلومة على سعيه بين البائع والمشتري إذا كانت برضا من يدفعها ولم يكن فيها غش ولا كتمان.' },
  enc('سمسرة', 10, 'السمسرة جائزة عند جمهور الفقهاء، ويستحق السمسار أجرته إذا تم العقد بسعيه، ويشترط أن تكون الأجرة معلومة.'),
  book(HANBALI, 'متن في فروع الحنابلة', 'ج2 ص55', 'ويجوز أن يستأجر سمسارا ليشتري له ثيابا، فإن عين العمل دون الزمان فجعل له من كل ألف درهم شيئا معلوما صح.'),
  book(CMP_A, 'مختصر في خلاف الفقهاء', 'ج2 ص190', 'وأجاز أجرة السمسار أكثر أهل العلم إذا كانت معلومة.'),
];
const SIMSAR_JUDGE = { d: all(4, 1), m: all(4, 'w') };
const SIMSAR_PLAIN = 'السمسرة جائزة عند جمهور الفقهاء، ويستحق السمسار أجرته إذا تم العقد بسعيه [[2]].';
export const R2E_FIXTURES = [
  { id: 'the-comparative-book', mode: 'scholar', labelled: 2, plain: 1,
    writer: SIMSAR_PLAIN + '\n\nويحكي الكتاب المقارن أن أكثر أهل العلم أجازوا أجرة السمسار إذا كانت معلومة [[4]].\n\nوفي كتاب الحنابلة أنه يجوز أن يستأجر سمسارا ليشتري له ثيابا، ووافقه الكتاب المقارن في ذلك [[3]].' },
  { id: 'the-fatwa-shown', mode: 'deep', labelled: 2, plain: 1,
    writer: SIMSAR_PLAIN + '\n\nوقد رجحت الفتوى المعروضة قبل كلامي أنه لا حرج في أخذ السمسار أجرة معلومة على سعيه [[1]].\n\nلا حرج في أخذ السمسار أجرة معلومة كما في الفتوى المعروضة أعلاه [[1]].' },
  { id: 'the-pinned-texts', mode: 'deep', labelled: 2, plain: 1,
    writer: SIMSAR_PLAIN + '\n\nوالذي في النصوص المثبتة أن السمسار يستحق أجرته إذا تم العقد بسعيه [[2]].\n\nيجوز أن يستأجر سمسارا ليشتري له ثيابا كما ورد في النصوص المثبتة عندي [[3]].' },
  { id: 'a-heading-of-the-workshop', mode: 'scholar', labelled: 1, plain: 1,
    writer: '## أجرة السمسار في النصوص المثبتة\n\n' + SIMSAR_PLAIN },
  { id: 'no-label', mode: 'scholar', labelled: 0, plain: 3,
    writer: SIMSAR_PLAIN + '\n\nويجوز أن يستأجر سمسارا ليشتري له ثيابا، فإن عين العمل دون الزمان صح [[3]].\n\nوأجاز أجرة السمسار أكثر أهل العلم إذا كانت معلومة [[4]].' },
];
export const R2E_TURN = { q: 'ما حكم أجرة السمسار؟', part: { matter: 'أجرة السمسار', asks: 'ruling' }, rows: SIMSAR_ROWS, judge: SIMSAR_JUDGE };
// the bench's OWN list of the workshop's labels (the same for every tree): the names the instructions of the tree at the end of
// batch 2 use for what the writer is shown. Each is a name no reader was ever given.
export const WORKSHOP_LABELS = ['الكتاب المقارن', 'الفتوى المعروضة', 'النصوص المثبتة', 'النص المثبت', 'نموذج القراءة', 'قراءة الباحث للنصوص'];

// ---- rule R2B: the stored fatwa that opens a detailed or scholar answer -------------------------------------------------------------
// One stored fatwa whose answer opens with remarks, states the ruling in its middle and closes with advice (longer than the brief
// block's budget), and one more row. `span` = the stretch that answers; `reply` = the two ends the stand-in reader model names.
const WAQF_OPENING = 'الحمد لله والصلاة والسلام على رسول الله. هذه المسألة مما يكثر السؤال عنه في هذا الزمان، وقد تكلم فيها أهل العلم قديما وحديثا، وبسطوا القول فيها في كتب الفقه في باب الوقف، ونحن نذكر ما يظهر لنا فيها باختصار.';
const WAQF_SPAN = 'الوقف على النفس صحيح على الراجح من قولي أهل العلم، فيجوز للإنسان أن يقف داره أو أرضه على نفسه مدة حياته ثم على أولاده من بعده أو على جهة بر لا تنقطع، ويكون له الانتفاع بغلتها ما دام حيا.';
const WAQF_CLOSING = 'والواجب على من أراد الوقف أن يكتب وثيقته عند الجهة المختصة وأن يشهد عليها عدلين حفظا للحقوق وقطعا للنزاع بين الورثة من بعده، وأن يبين مصرف الوقف بيانا لا لبس فيه، وأن يختار له ناظرا أمينا يقوم عليه، وأن يتقي الله في ورثته فلا يقصد بالوقف حرمان بعضهم مما فرض الله لهم. وبالله التوفيق.';
export const R2B_FIXTURE = {
  id: 'a-stored-fatwa-opens-the-answer',
  q: 'ما حكم الوقف على النفس؟', part: { matter: 'الوقف على النفس', asks: 'ruling' },
  title: 'حكم الوقف على النفس', question: 'ما حكم الوقف على النفس؟',
  rows: [
    { scholarId: 'binbaz', publisher: 'ابن باز', url: 'https://binbaz.org.sa/fatwas/r2b-stand-in', answer: WAQF_OPENING + ' ' + WAQF_SPAN + ' ' + WAQF_CLOSING }, // (a stand-in address on the collection's own site: never fetched)
    enc('وقف', 44, 'اختلف الفقهاء في الوقف على النفس: فذهب أبو يوسف من الحنفية والحنابلة في رواية إلى صحة الوقف على النفس، وذهب المالكية والشافعية إلى أنه لا يصح الوقف على النفس.'),
  ],
  judge: { d: { 1: 2, 2: 1 }, m: { 1: 'w', 2: 'w' }, q: { 1: 'same' } },
  span: WAQF_SPAN, reply: { from: 'الوقف على النفس صحيح على الراجح', to: 'الانتفاع بغلتها ما دام حيا' },
  writer: 'أفتى ابن باز بصحة الوقف على النفس، فللإنسان أن يقف داره على نفسه مدة حياته ثم على أولاده من بعده [[1]].',
};

// ---- rule R2C: an answer that lists narrations and sets out no view ---------------------------------------------------------------
// The kind MEASURED among the saved turns closed by the general dispute line (1 of 94): the reader asks for the narrations on a
// merit; the answer is narrations, each from its narrator, and no jurist's view; a source the answer leans on speaks of a
// dispute elsewhere in its text. STAND-INS: the rows and the writer's words. `takhrij: 'silent'` = the guard's library stand-in
// answers nothing, so a narration goes out on the collector its own row names (batch 2 rule P0A).
const SIWAK_M1 = 'السواك مطهرة للفم مرضاة للرب';
const SIWAK_M2 = 'لولا أن أشق على أمتي لأمرتهم بالسواك عند كل صلاة';
const SIWAK_ROW_1 = 'السواك سنة مؤكدة عند عامة الفقهاء، وقد ورد في فضله عن أبي بكر رضي الله عنه قال: قال رسول الله صلى الله عليه وسلم: «' + SIWAK_M1 + '» رواه أحمد. واختلف الفقهاء في حكم السواك للصائم بعد الزوال: فذهب الشافعية إلى كراهته، وذهب الجمهور إلى أنه لا يكره.';
const SIWAK_ROW_2 = 'ومما ورد في الحث على السواك ما جاء عن أبي هريرة رضي الله عنه قال: قال رسول الله صلى الله عليه وسلم: «' + SIWAK_M2 + '» رواه مسلم.';
export const R2C_NARRATIONS_FIXTURE = {
  id: 'brief-a-list-of-narrations-no-view', mode: 'brief', takhrij: 'silent',
  q: 'ما الأحاديث الواردة في فضل السواك؟', part: { matter: 'فضل السواك', asks: 'evidence' },
  rows: [enc('سواك', 4, SIWAK_ROW_1), enc('سواك', 4, SIWAK_ROW_2)],
  judge: { d: { 1: 1, 2: 1 }, m: { 1: 'w', 2: 'w' } },
  writer: 'ورد في فضل السواك أحاديث، منها ما جاء عن أبي بكر قال رسول الله صلى الله عليه وسلم: «' + SIWAK_M1 + '» [[1]].\n\n'
    + 'وعن أبي هريرة قال رسول الله صلى الله عليه وسلم: «' + SIWAK_M2 + '» [[2]].',
};
