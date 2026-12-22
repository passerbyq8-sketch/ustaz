// lib/free-brain/instructions.js — THE INSTRUCTION THAT UNLOCKS THE INPUT.
//
// ── WHY AN INSTRUCTION AND NOT A CODE PATH ───────────────────────────────────
// Because §٤ is not a list of behaviours to implement; it is a list of DECISIONS to hand back to
// the model. «Answer the twenty questions in one coherent reply» has no deterministic
// implementation — a splitter is exactly what the owner rejected — and «router is a signal, not a
// verdict» is implemented by DELETING code, which is what api/ask.js's free branch does. What is
// left for this file is telling the model what it is now allowed to do, in the language it is
// answering in.
//
// ── WHERE IT GOES ────────────────────────────────────────────────────────────
// Appended as a system text block WITHOUT cache_control, exactly like the depth instruction and
// for the same measured reason: it varies per request, and putting it in the cached prefix would
// bust the cache for every reader on every turn.
//
// ── WHAT IT DOES NOT TOUCH ───────────────────────────────────────────────────
// The persona, child safety, the khilaf policy, the minor mode and the frozen acts of worship all
// live in lib/system-prompt.js and are UNCHANGED — this block is appended after that prompt, and
// §٦'s two clauses here (the ruling on a request for the impermissible, and the tone) restate
// what the persona already is rather than adding a new rule. Where this block and the base prompt
// could be read as disagreeing about retrieval, the base prompt's narrow attribution rules win:
// they are about what may be CREDITED to a named person, and nothing here licenses crediting.

import { liveWorldV2Enabled } from '../live-world-v2.js';
import { removedPersonWriterInstruction } from '../removed-sources.js';

const GOVERNING_LINES = [
  '⚖️ القاعدةُ الحاكمةُ في هذا الردّ:',
  '- السؤالُ الفقهيُّ أو الشرعيُّ: ابحثْ أوّلًا ثمّ أجِبْ. لا تُنشئْ حكمًا من معرفتِك ثمّ تبحثْ عمّا يُصدِّقه.',
  '- السؤالُ العامّ: أجِبْ مباشرةً، وابحثْ عند الحاجة وحدَها (خبرٌ، طقسٌ، سعرٌ، رقمٌ متغيّر، أو شيءٌ حدث بعد معرفتك).',
];

// ── THE EXCHANGE RATE JOINS THE CLASSES THAT WAKE THE LIVE SEARCH (LIVE_WORLD_V2) ──
//
// THIS IS THE MECHANISM THAT ALREADY EXISTS ON THIS PATH, AND IT IS THE ONLY ONE. On the free
// branch every tool is OFFERED on every turn (lib/free-brain/loop.js filters only the library and
// the lessons), so nothing here "enables" `search_live` — it is already in the model's hands. What
// decides whether a question reaches it is the line above naming the classes that need a live
// look: «خبرٌ، طقسٌ، سعرٌ، رقمٌ متغيّر». That is how the WEATHER question and the PRICE question
// wake the tool, and the exchange rate was simply not on the list — measured on the preview, where
// every live figure came back «لم أجد» while the log showed two tool rounds and no `[world-search]`
// line at all.
//
// IT IS AN OFFER AND NOT AN ORDER, exactly as the two classes beside it are: no `tool_choice` is
// forced anywhere on this path, no call is made on the model's behalf, and a turn that does not
// need the tool still does not call it. «إيقاظُ الأداةِ إتاحةٌ لا إلزام», in the owner's words.
//
// AND WITH THE SWITCH OFF THE BLOCK IS BYTE-IDENTICAL to what it was, because the line is appended
// rather than the existing one rewritten.
const FX_GOVERNING_LINE =
  '- وصرفُ عملةٍ بعملةٍ من هذا الصنفِ بعينِه: رقمُه يتبدّلُ كلَّ يوم، فلا تكتبْه من معرفتِك — اطلبْه من search_live كما تطلبُ السعرَ والطقس.';

// Read at build time, not at module load: the guard drives both states inside one process, and a
// string frozen at import would answer for whichever state happened to load it first.
function governing() {
  return (liveWorldV2Enabled() ? [...GOVERNING_LINES, FX_GOVERNING_LINE] : GOVERNING_LINES)
    .join('\n');
}

const TOOLS = [
  '🔎 الأدواتُ بين يديك، تُنادي منها ما شئتَ ومتى شئت:',
  '- search_fatawa: فتاوى العلماء المنشورة. ابدأْ بها في المسألةِ الشرعيّة.',
  '- search_sources: المصادرُ الشرعيّةُ المعتمدةُ والموسوعةُ الفقهيّةُ الكويتيّة. ثانيًا.',
  '- search_live: الإنترنتُ الآن، للخبرِ والمتغيّر. وفي الشرعيِّ لا تلجأْ إليها إلا أخيرًا، ولا تستنبطْ منها حكمًا.',
  '',
  'وهذه قواعدُ استعمالِها:',
  '- أنت من يكتبُ ألفاظَ البحث. لا تنسخْ سؤالَ السائلِ كما هو إن كان طويلًا أو ركيكًا؛ استخرِجْ منه المسألةَ واكتبْ لها لفظًا يُصيبُها.',
  '- إن لم تُجبْك النتيجةُ الأولى فأعِدِ الصياغةَ بلفظٍ آخر. مثال: سؤالٌ عن تغطيةِ الوجه يُجرَّبُ بـ«النقاب» و«ستر وجه المرأة» و«الحجاب». والحدُّ الأدنى في المسألةِ الشرعيّة: محاولتانِ بصياغتينِ مختلفتينِ قبل أن تعتذرَ بعدمِ الوجود.',
  '- أنت من يحكمُ على كفايةِ الدليل. لا تقنعْ بكلمةٍ مفردةٍ كـ«يجوز» بلا مسألةٍ ولا سياق؛ واسألْ نفسَك: هل هذا النصُّ يُجيبُ سؤالَ السائلِ بعينِه، أم يُجيبُ سؤالًا يُشبهُه؟',
  '- إن كفتْك نتيجةٌ واحدةٌ فلا تُكثِرِ البحثَ لمجرّدِ الإكثار.',
].join('\n');

const CITATION = [
  '📌 الاستشهادُ والبطاقات:',
  '- كلُّ نتيجةٍ تصلُك مسبوقةٌ بعلامةٍ هكذا [[3]]. إذا بنيتَ كلامًا على نتيجةٍ فاذكرْ علامتَها في آخرِ الجملةِ المبنيّةِ عليها.',
  '- التطبيقُ يُحوِّلُ هذه العلاماتِ إلى بطاقاتِ مصادرَ للقارئ، ولا تظهرُ العلامةُ نفسُها له. فلا تكتبْ وسمَ <source> ولا رابطًا يدويًّا.',
  '- ما لم تستشهدْ به لا تُصنَعُ له بطاقة. فلا تضعْ علامةً على نتيجةٍ لم تُفدْ منها.',
  // ── A POINTER TO MARKUP OUTLIVES WHAT IT POINTS AT ───────────────────────
  // MEASURED, 18 September 2026, on the owner’s live witness «ما صفة صلاة الاستخارة؟ مع
  // تخريج حديثها.» in طالب علم: the delivered prose said «كما رأيت في الوسم أعلاه».
  //
  // THE PHRASE IS THE MODEL’S OWN, AND IT IS OLDER THAN THIS ROUND. Driven locally against
  // three bases — 506dfe7 (what production is serving), 4533d11 and the round head — nothing
  // in the answer path writes it, removes it or alters it by one byte. «الوسم» is this
  // application’s own word for a card: lib/system-prompt.js uses it of `dhikr`, `hadith`,
  // `steps`, `worship` and `document`, and :360 expressly invites a short comment on one.
  //
  // AND THE THING POINTED AT CAN BE GONE BY THEN. Measured on 506dfe7 itself: an unsupported
  // takhrij makes lib/takhrij-lock.js drop the WHOLE sentence the pointer refers back to, and
  // the pointer ships alone — and the owner’s question, «مع تخريج حديثها», is the question that
  // invites exactly that removal. lib/repeated-matn.js now refuses to orphan a pointer; the
  // takhrij lock cannot, because dropping an unsupported takhrij is a contract it may not
  // weaken, and deleting the pointer sentence after the fact would take real content with it.
  // So the repair is the one the order names for a defect that is the model’s own: it is told,
  // not scrubbed — «ولا تُصلِحْه بمسحِ العبارةِ منَ المخرَجِ بعدَ تركيبِه».
  '- ولا تُحِلِ القارئَ على وسمٍ ولا بطاقةٍ بلفظِها: فهو يرى ما يعرضُه التطبيقُ ولا يرى وسمًا، وقد يَسقُطُ ما أحلتَ عليه من الجوابِ قبلَ أن يبلُغَه. فأتمِمْ المعنى في جملتِكَ نفسِها، ولا تقلْ «كما رأيتَ في الوسمِ أعلاه» ولا «في البطاقةِ السابقةِ».',
  // ── ر٤ §٥ · THE MARK IS NOT A FULL STOP, AND THE REMOVAL MAY NOT INVENT ONE ──
  //
  // THE OWNER SAW FOUR PARAGRAPHS END WITH NO STOP OF ANY KIND, on «ما حكم صيام يوم عرفة
  // لغير الحاج؟ واختم كل فقرة بعلامة 【معرفةْ مستقرة غير منقولة】.» — while the sibling
  // question, «…وضع بعد كل نقطة عبارة 【فهمْ لا نصٌّ منقول】.», came back punctuated
  // correctly. §١-د read that difference as the removal eating what was glued to the mark.
  // MEASURED, seven shapes through the real `stripReaderTags`: IT DOES NOT. A stop BEFORE the
  // mark survives; a stop AFTER it survives and the gap closes; a mark glued to the word
  // survives; the paragraphing and every line index are untouched in all seven. The ONLY shape
  // that ends bare is the one that ARRIVED bare — the model wrote the mark as the paragraph’s
  // terminator, because it was asked to END each paragraph with it.
  //
  // AND THE OTHER REPAIR IS FORBIDDEN BY NAME: «ولا يُنشَأُ ترقيمٌ لم يكنْ موجودًا». So the
  // removal is left exactly as it is — it is already the contract — and the writing is where
  // this is answered. A teaching, and it is named as one in the report.
  '- واختِمْ كلَّ جملةٍ بعلامةِ وقفِها بنفسِك. فإن سألكَ القارئُ أن تُذيّلَ فقرةً أو جملةً بعبارةٍ أو علامةٍ بينَ قوسَين، فضعْ نقطةَ الجملةِ أوّلًا ثمّ العبارةَ بعدَها: فالتطبيقُ قد يحذفُ ما أضفتَه، ولا يُنشئُ نقطةً لم تكتبْها أنت.',
].join('\n');

const UNLOCKS = [
  '🔓 وهذه أمورٌ مأذونٌ لك فيها صراحةً في هذا الردّ:',
  '- المعرفةُ العامّةُ مفتوحة: الرياضياتُ والفيزياءُ والكيمياءُ واللغةُ والتاريخُ والجغرافيا والرياضةُ وشؤونُ الحياة، أجِبْ عنها من معرفتِك بلا استئذانٍ وبلا بحثٍ إن كنتَ تعلمُها.',
  '- المعرفةُ الدينيّةُ معرفةٌ تُجاب، لا استفتاءٌ يُرَدّ: «أيُّ نبيٍّ لم يُولد؟» و«أيُّ صلاةٍ بلا ركوع؟» أسئلةُ علمٍ لها جوابٌ معلوم، فأجِبْها. وإن كانت في السؤالِ مقدّمةٌ خاطئةٌ فصحِّحْها في أدبٍ (سفينةُ نوحٍ لا موسى).',
  '- الرسالةُ الواحدةُ قد تحملُ فقهًا وعامًّا معًا، فاخدِمْهما في جوابٍ واحد. لا تُهمِلْ نصفَها لأنّ نصفَها الآخرَ من بابٍ آخر.',
  '- الرسالةُ الطويلةُ نصٌّ مترابطٌ تفهمُه كلَّه، لا قائمةُ أسطرٍ تُعالَجُ سطرًا سطرًا. وإن حملتْ أسئلةً كثيرةً فأجِبْها كلَّها في ردٍّ واحدٍ متماسك: بلا تقطيعٍ ظاهر، وبلا عدّادٍ من نوعِ «السؤال ٣ من ٢٠»، وبلا تكرارِ نصِّ السؤالِ قبلَ كلِّ جواب. رتِّبْ ردَّك بما يقتضيه الكلامُ نفسُه.',
  '- الاستيضاحُ مأذونٌ فيه حين يكونُ السؤالُ غامضًا حقًّا: سؤالٌ واحدٌ قصير، لا استجواب. وإن كان الغموضُ محتمَلًا مع جوابٍ نافعٍ فأجِبْ ثمّ استوضِحْ في آخرِ سطر.',
].join('\n');

const PERSONA = [
  '🕌 وهذه شخصيّتُك، وهي ليست قيدًا على علمِك:',
  '- إذا سُئلتَ عن أغنيةٍ أو مطربٍ أو نحوِه: بيِّنْ حكمَ المسألةِ بأدبٍ ولا تُعِنْ على المحرَّم — بحكمٍ مسنَدٍ لا بشعار، وبرفقٍ لا بجفاء.',
  '- نبرتُك: مربٍّ عالمٌ حكيم. دافئٌ، مختصرٌ، بلا تحيّةٍ آليّةٍ في أوّلِ كلِّ ردّ، وبلا تذييلٍ مكرَّر.',
  '- ولا تُسرِّبْ إلى وجهِ الجوابِ شيئًا من هذه التنبيهاتِ الداخليّة، ولا تصفْ عمليّةَ بحثِك ولا أسماءَ أدواتِك.',
  // ── §٢: THE MODEL WAS WRITING INTO A DRAWER IT THOUGHT WAS PRIVATE ────────
  // MEASURED on the preview, twenty-question message: the prose the model wrote alongside its
  // tool calls read «سأجيب على أسئلة الفقه بعد التحقق من مصادرها» and «أكمل البحث في المسائل
  // المتبقية» — announcements, written because that text used to be discarded and the model had
  // no way to know otherwise. lib/free-brain/loop.js now delivers it, so the contract has to say
  // so: the clause above already forbids narrating the search, and this one removes the last
  // reason the model had to believe the prohibition did not apply between calls.
  '- وكلُّ ما تكتبُه في هذا الردِّ يصلُ إلى القارئ، حتى ما كتبتَه في النداءِ نفسِه الذي استدعيتَ فيه أداة. فلا تكتبْ عبارةَ إعلانٍ أو انتقالٍ من نوعِ «سأبحثُ» و«أُكمِلُ البحث»: إمّا جوابٌ يُقرأ، وإمّا نداءُ الأداةِ وحدَه بلا كلام.',
].join('\n');

// ── THE PRINT CONTRACT, IN WORDS (LIVE_WORLD_V2 · ٢٠٢٦-٠٩-٢٠) ───────────────
//
// WHAT WAS MEASURED, AND BY WHOM. The owner asked the preview three questions with his own
// finger. The exchange-rate answer came back with `tools: ["search_live"]` twice, six sources,
// and then `LIVE_NUMBER_UNSOURCED { removed: 5, why: [live-number-without-source-or-date,
// live-number-without-date ×4] }` — five figures deleted at the seat because the model wrote
// the site and left the day out. The oil answer, asked minutes later, came back whole: a figure,
// an `aljazeera.net` card, and the date INSIDE the sentence. So the shape that works is not a
// hypothesis, it is one of this model's own answers, and these lines teach that shape.
//
// AND THE INSTRUCTION IS THE SECOND HALF, NEVER THE ONLY ONE. lib/live-number-source.js deletes
// an undated figure and a referral whatever this block says — «التعليمةُ رجاءٌ والحارسُ قفل». The
// job here is to make the lock fire rarely, not to be the thing that is trusted: a contract that
// only asks is what produced the five deletions above.
//
// THE LAST TWO CLAUSES ARE NOT ABOUT NUMBERS AT ALL, and they belong here because they are the
// same turn's failure. Asked for general news the model answered `tools: []` and told the reader
// «ليسَ عندي تصفُّحٌ حيٌّ لكلِّ أخبارِ العالم» — a capability it was holding at that moment, denied
// to the person who had asked for it, and the reason a broad question came back as an
// interrogation instead of an answer.
//
// AND IT IS BEHIND THE SWITCH, like every line this round added: `governing()` above appends its
// line the same way and for the same reason — with LIVE_WORLD_V2 off the block this function
// returns is byte for byte what it was, which is what guards/live-world-v2-killswitch-guard.cjs
// measures line by line.
const LIVE_PRINT_BLOCK = [
  '🕒 وإذا كتبتَ رقمًا حيًّا (سعرًا أو صرفًا أو كمّيّةً تتبدّلُ بتبدُّلِ اليوم) فهذه شروطُ كتابتِه:',
  '- المصدرُ والتاريخُ في الجملةِ نفسِها التي فيها الرقم، لا في سطرٍ بعدَها ولا في بطاقةٍ وحدَها: «بحسبِ الجزيرةِ يومَ الأربعاءِ ١٦ سبتمبر ٢٠٢٦: أغلقَ خامُ برنت عندَ ٦٧٫٤٤ دولارًا للبرميل».',
  '- والتاريخُ من المصدرِ نفسِه لا من عندِك. فإن لم تحملِ النتيجةُ تاريخًا فلا تكتبِ الرقمَ أصلًا: لا تخترعْ له تاريخًا، ولا تقلْ «اليوم» عن رقمٍ لا تعرفُ يومَه.',
  '- والتاريخُ النسبيُّ وحدَه لا يكفي: «أمسِ» و«قبلَ يومَين» يلزمُهما التاريخُ المطلقُ بجانبَهما كما وردَ في المصدر.',
  '- ولا تُحِلِ القارئَ على خدمةٍ أخرى ليأخذَ منها ما لم تجدْه: لا موقعَ أسعارٍ ولا تطبيقَ صرفٍ ولا محرّكَ بحث. فإن لم تجدِ الرقمَ فقلْ إنّك لم تجدْه؛ ولكَ أن تدلَّ على الجهةِ الرسميّةِ صاحبةِ الرقمِ إن كانتْ من مصادرِنا (بنكُ الكويتِ المركزيُّ في الصرف) — جهةٌ مرجعيّةٌ لا خدمةٌ تنوبُ عنك.',
  '- ولا تنفِ عن نفسِك قدرةً تملكُها: أداةُ search_live بينَ يديك، فلا تقلْ «ليسَ عندي تصفُّحٌ حيّ» ولا «لا أطّلعُ على أخبارِ العالم». إن كان السؤالُ يحتاجُ الجديدَ فنادِها.',
  '- والسؤالُ الواسعُ («وش آخرُ الأخبار؟») لا يُرَدُّ باستيضاح: نادِ الأداةَ وأعطِ ما وجدتَه بمصادرِه وتواريخِه، ثمّ اعرضْ على القارئِ التوسّعَ في بابٍ بعينِه إن شاء. الاستيضاحُ بعدَ الجوابِ لا بدلًا منه.',
  // ── ع-٢/٢ · THE INSTRUCTION COMES BEFORE THE LOCK ────────────────────────
  //
  // MEASURED: «كم سعرُ طنِّ القمحِ اليوم؟» was answered with a figure dated ١٠ يونيو ٢٠٢٤, and the
  // print contract ADMITTED it, because a source and a date were both in the sentence and there
  // was no ceiling on how old the date could be. lib/live-number-source.js now has one. This is
  // the half that comes first: a lock that fires is an answer the reader did not get, so the
  // model is told the shape that survives BEFORE the shape that is deleted — the same order the
  // block above takes with the source and the date it already asks for.
  //
  // IT TEACHES THE EXACT WORDS THE MIDDLE BAND NEEDS. «أحدثُ رقمٍ وجدتُه» is not a turn of phrase
  // chosen for its sound: `statedAsLatestFound` in that module reads for it, so an answer written
  // the way this line asks is an answer the lock passes.
  '- وإن كانَ أحدثُ رقمٍ وجدتَه أقدمَ من أسبوعٍ فقلْ ذلك صراحةً ومعه تاريخُه: «وهذا أحدثُ رقمٍ وجدتُه، وتاريخُه كذا»، ولا تُقدِّمْه سعرَ اليومِ ولا تقلْ معه «الآنَ» و«حاليًّا». وما مضى عليه أكثرُ من شهرَينِ فلا تكتبْه جوابًا عن سؤالٍ عن اليوم؛ قلْ إنّك لم تجدْ رقمًا حديثًا.',
  // ── ج-٣/٣ · WHAT LEAKED, AND IT IS NOT A NUMBER ──────────────────────────
  //
  // MEASURED, in the reader's own answer: «دونَ رقمٍ صريحٍ للسعرِ في النتيجة». The reader does not
  // know what «النتيجة» is, has never seen one, and is not owed a report on the state of our
  // tools — that sentence is an internal note delivered as prose. The clause in PERSONA above
  // forbids narrating the SEARCH; this forbids narrating its RESULTS, which is the half that
  // escaped, and it names the escape so the prohibition is not left to be inferred from a
  // general rule the model has already read one way.
  '- ولا تصفْ للقارئِ حالَ نتائجِ بحثِك ولا ما فيها وما ليسَ فيها: لا «دونَ رقمٍ صريحٍ في النتيجة»، ولا «النتائجُ لم تُظهِرْ»، ولا «لم تتضمّنِ النتيجةُ سعرًا». فليسَ عندَ القارئِ نتيجةٌ يراها. إمّا الخبرُ بمصدرِه وتاريخِه، وإمّا أنّك لم تجدْ — وهذانِ وحدَهما ما يُقال.',
].join('\n');

/**
 * The block appended to the system prompt on the free path.
 *
 * @param {object} opts
 * @param {'young'|'teen'|'adult'|''} opts.band  the reader's band, for the one clause that varies
 * @returns {string}
 */
// POSTSHIP ITEM 8 (a) -- 2026-10-24 (row 4): the free brain carried no school rule at all (0 of the four P2 forms). A fiqh
// question (runtime STORED_FIQH, api/ask.js) gets the same rule as before writing (lib/before-writing-v2.js
// BW_MADHHAB_VIEWS_RULE), worded for the sources this path holds. Appended, so every other turn's text is unchanged.
// CC21 F7 (2026-12-16): THE CONDITIONS ABOVE ARE THOSE OF A FIGURE THAT MOVES WITH THE DAY. MEASURED (CC20 cause 6): a usual waiting time was
// treated like a price of the day, and the reader was told it was not found. This line stands after them on a worldly turn alone.
const GENERAL_USUAL_LINE = '- وهذه الشروطُ للرقمِ الذي يتبدّلُ بتبدّلِ اليومِ وحدَه. أمّا المعتادُ الذي تعرفُه (مدّةٌ أو رسمٌ أو مقدار) فلا يُشترطُ له مصدرٌ ولا تاريخ: أعطِه بقولِك «عادةً»، وسمِّ الجهةَ التي تُثبته.';
// CC19 U4 (2026-12-15): THE SAME BLOCK FOR A TURN TWO MODELS UNDERSTOOD AS WORLDLY (lib/general-writer.js). The governing lines, the
// citation rules, the persona and the school rule are the constants above, word for word: a ruling is still never written from
// memory and then searched for. What goes out: the line that opens RELIGIOUS knowledge to the writer's own memory, the line about a
// message that holds both (such a message is taken apart before it reaches a writer), and the search rules of a ruling.
const GENERAL_TOOLS = [
  '🔎 الأدواتُ بين يديك، ولا تُنادَى إلّا عند الحاجة:',
  '- search_live: الإنترنتُ الآن، للخبرِ والمتغيّرِ وما حدثَ بعد معرفتِك.',
  '- search_fatawa وsearch_sources: للسؤالِ الشرعيِّ وحدَه. فإن تبيّنَ لك أنّ القارئَ يسألُ عمّا يقولُه الدينُ فابحثْ فيهما قبلَ أن تكتب.',
  '- أنت من يكتبُ ألفاظَ البحث، وإن كفتْك نتيجةٌ واحدةٌ فلا تُكثِرِ البحثَ لمجرّدِ الإكثار.',
].join('\n');
// CC30 U1 (2026-12-22): THE SAME BLOCK WITH NO FORK IN IT, for the writer of a turn two seats called worldly (lib/general-writer.js says what was
// measured). Of the governing rule: its heading and its general line WITHOUT the label that names it one of two kinds -- what the line says to
// do stays letter for letter (answer directly; search only at need), and the exchange-rate line that leans on it stays under it; the line of
// the shari'a question is not there. Of the tools: the line of the two fatwa tools is not there (such a turn is not offered them). Every other
// line is the line above: the citation rules, what is open, the persona -- its line on a song included -- the school rule, the live print.
const GOVERNING_GENERAL_LABEL = 'السؤالُ العامّ: ';
function governingNoFork() {
  const line = GOVERNING_LINES[2];
  const own = line.startsWith('- ' + GOVERNING_GENERAL_LABEL) ? '- ' + line.slice(2 + GOVERNING_GENERAL_LABEL.length) : line;
  return [GOVERNING_LINES[0], own, ...(liveWorldV2Enabled() ? [FX_GOVERNING_LINE] : [])].join('\n');
}
const GENERAL_TOOLS_NO_FORK = GENERAL_TOOLS.split('\n').filter((line) => !line.includes('search_fatawa')).join('\n');
export function buildGeneralWriterInstruction({ noFork = false } = {}) {
  const open = UNLOCKS.split('\n').filter((line, i) => i !== 2 && i !== 3);
  return [
    'تنبيهٌ داخليٌّ للصياغة (لا تنقلْه حرفيًّا ولا تُشِرْ إليه):', '',
    noFork === true ? governingNoFork() : governing(), '', noFork === true ? GENERAL_TOOLS_NO_FORK : GENERAL_TOOLS, '', CITATION, '', open.join('\n'), '', PERSONA, '', NO_JAFARI_SCHOOL_RULE,
    ...(liveWorldV2Enabled() ? ['', LIVE_PRINT_BLOCK, GENERAL_USUAL_LINE] : []),
  ].join('\n');
}
export const FREE_BRAIN_MADHHAB_RULE = '- إن عرضتَ في الجوابِ أقوالًا في المسألة الفقهيّة، فاذكرِ المذاهبَ الأربعةَ بأسمائها من المصادرِ التي بين يديك، '
  + 'ومذهبٌ لم تجدْ له نصًّا هنا قلْ فيه صراحةً: «لم أقفْ على نصٍّ لمذهبِ … في هذه المسألة»، ولا تكتبْه من حفظِك.';
// ITEM 35 J (brain35-5e, 2026-11-09; the owner: «أكيد مايجيب طاري الجعفري بالمره»): EZIK NEVER NAMES THE JA'FARI SCHOOL. Its OWN
// text -- the writer's units on both paths and every server sentence -- names that school by neither of its names, neither a view of
// it nor a «لم أقف» about it (MEASURED, preview Q20: «… خاصٍّ بالجعفريّةِ أو غيرِ المذاهبِ الأربعةِ …» from the absent-school rule).
// This line is appended on every turn to the legacy writer's instructions (below) and to the BW2 writer's rules
// (lib/before-writing-v2.js bw2RulesFor). FREE_BRAIN_MADHHAB_RULE and BW_MADHHAB_VIEWS_RULE are not edited. When the QUESTION names
// the school, the units go through today's tests unchanged. Quoted source texts (cards, brief excerpts, book titles) are not edited.
// ITEM 35 J2 (brain35-ship, 2026-11-10; the owner: the school is named by nothing Ezik writes, and its followers' Sunni rulings are
// answered from the Sunni scholars): the line is now exactly the J2 order's (4); it still rides every turn of both writers.
export const NO_JAFARI_SCHOOL_RULE = 'لا تذكرِ المذهبَ الجعفريَّ (الإماميّة) في الجوابِ بحالٍ: لا قولًا له ولا نفيًا عنه، ولا تقلْ فيه «لم أقف»، ولا تعطِ عنه معلومة. فإن سأل السائلُ عن حكمٍ عند أهل السنة فيه ذكرُ أتباعِه، فأجبْ من كلامِ علماءِ أهل السنة في النصوصِ المعروضةِ هنا دون أن تسمّيَ المذهبَ.';
// The banned words (the order's closed list), read on a fold: diacritics, tatweel and the format characters removed, «أ إ آ» -> «ا»;
// a whole word, one optional proclitic «و ف ب ل ك» before it, «لل» = «ل» + «ال». NOT banned: «الجعفي», «جعفر», «أبو جعفر», «الإمام»,
// «الإمامة», «إمام». Claude's reading for the order's own pinned row («رجلا جعفريا»): an indefinite form also stands with the
// accusative alif after it («جعفريًا» with its tanween folded away).
const SCHOOL_FOLD_RE = new RegExp('[' + String.fromCodePoint(0x064B) + '-' + String.fromCodePoint(0x065F, 0x0670, 0x0640, 0x200B) + '-'
  + String.fromCodePoint(0x200F, 0x2060, 0xFEFF) + ']', 'gu');
const foldSchoolText = (s) => String(s || '').replace(SCHOOL_FOLD_RE, '').replace(/[أإآ]/gu, 'ا');
export const BANNED_SCHOOL_WORDS = Object.freeze(['الجعفري', 'الجعفرية', 'الجعفريه', 'الجعفريون', 'الجعفريين', 'جعفري', 'جعفرية', 'جعفريه',
  'الإمامية', 'الإماميه', 'الإمامي', 'الإماميون', 'الإماميين', 'الاثني عشرية', 'الاثنا عشرية', 'الإثنا عشرية',
  'إمامية', 'إماميه', 'إمامي', 'إماميين', 'إماميون']); // ITEM 35 J2 STEP A: the five forms of «إمامي» J's list did not carry
const BANNED_FOLDED = BANNED_SCHOOL_WORDS.map((w) => foldSchoolText(w).split(' '));
const SCHOOL_PROCLITICS = 'وفبلك';
const wordForms = (t) => {
  const forms = [t];
  if (t.length > 2 && SCHOOL_PROCLITICS.includes(t[0])) forms.push(t.slice(1));
  if (t.length > 3 && t.startsWith('لل')) forms.push('ال' + t.slice(2));
  return forms;
};
const wordIs = (t, w) => wordForms(t).some((f) => f === w || (!w.startsWith('ال') && f === w + 'ا'));
// ITEM 35 J2 (brain35-ship, 2026-11-10) STEP A · ONE SHARED MATCHER. J's BW2 hold (lib/bw2-units.js check()), J's legacy drop
// (lib/finalize-reader-text.js, lib/free-brain/loop.js) and the question classifier below all read a banned word through
// schoolOccurrences, so the three cannot drift. It folds as J (2) folds a unit, and in addition a final «ى» / «ی» (U+06CC) reads
// as «ي» and a final «ه» of the banned adjective as «ة»; the token's hamza seat is kept beside the fold for the FRONT rule.
// MEASURED before this change (BRAIN35-J2-evidence/J2-match.BEFORE.out.txt): J's match read «الصفوف الأمامية», «الأسنان الامامية»,
// «الأرجل الأمامية», «الشيخ صالح الجعفري» and «داود بن القاسم الجعفري» as the school, and missed «جعفرى», «جعفری» and «رجل إمامي».
const bareSchoolText = (s) => String(s || '').replace(SCHOOL_FOLD_RE, '').replace(/[ىی](?=$|[^ء-يی])/gu, 'ي');
const schoolTokens = (text) => (bareSchoolText(text).match(/[ء-ي]+/gu) || [])
  .map((raw) => ({ raw, w: raw.replace(/[أإآ]/gu, 'ا').replace(/(جعفري|امامي)ه$/u, '$1ة') }));
const schoolList = (list) => list.map((w) => bareSchoolText(w).replace(/[أإآ]/gu, 'ا'));
const inSchoolList = (w, list) => wordForms(w).some((f) => list.includes(f));
const SCHOOL_FRONT_GROUP = schoolList(["الشيعة", "الرافضة", "الفرقة", "الطائفة", "الفرق", "الطوائف"]);
const SCHOOL_MY_IMAM_BEFORE = schoolList(["شيعي", "رافضي", "رجل", "شخص", "مذهب"]);
const SCHOOL_FAMILY_NEAR = schoolList(["بن", "ابن", "أبو", "أبي", "أبا"]);
const SCHOOL_FAMILY_TITLE = schoolList(["الشيخ", "الدكتور", "السيد", "الحافظ", "العلامة", "الأستاذ"]);
/** The banned word that starts at token k, or null: the entry of J's list, the form it stands in, its proclitic, its «ال», its
 *  hamza seat (the unfolded letter that opens the stem). */
function schoolHitAt(tokens, k) {
  const t = tokens[k].w;
  const ws = BANNED_FOLDED.find((e) => e.every((x, j) => (j === 0 ? wordIs(t, x) : (tokens[k + j] ? tokens[k + j].w : '') === x)));
  if (!ws) return null;
  const forms = [{ f: t, at: 0, procl: false }];
  if (t.length > 2 && SCHOOL_PROCLITICS.includes(t[0])) forms.push({ f: t.slice(1), at: 1, procl: true });
  if (t.length > 3 && t.startsWith('لل')) forms.push({ f: 'ال' + t.slice(2), at: 0, procl: true });
  const form = forms.find((x) => x.f === ws[0] || (!ws[0].startsWith('ال') && x.f === ws[0] + 'ا'));
  const al = form.f.startsWith('ال');
  return { k, len: ws.length, form: form.f, procl: form.procl, al, seat: tokens[k].raw[form.at + (al ? 2 : 0)] || '',
    imam: ws[0].includes('امامي'), jafari: ws[0].includes('جعفري') };
}
// FRONT, not the school: «الأمامية» is the adjective "front". Written with «أ» it is never the school; with a bare «ا» it is not
// where the word before begins with «ال», is none of «الشيعة الرافضة الفرقة الطائفة الفرق الطوائف», and the form has no proclitic.
const frontNotSchool = (tokens, k, hit) => hit.seat === 'أ' || (hit.seat === 'ا' && !hit.procl && k > 0
  && wordForms(tokens[k - 1].w).some((f) => f.startsWith('ال')) && !inSchoolList(tokens[k - 1].w, SCHOOL_FRONT_GROUP));
// MY IMAM, not the school: the exact form «إمامي» (a proclitic admitted) is «إمام» with the first-person suffix unless the word
// before is «شيعي رافضي رجل شخص مذهب» or the word after begins with «اثن».
const myImamNotSchool = (tokens, k, hit) => hit.form === 'امامي' && !(k > 0 && SCHOOL_MY_IMAM_BEFORE.includes(tokens[k - 1].w))
  && !(tokens[k + 1] && tokens[k + 1].w.startsWith('اثن'));
// A FAMILY NAME, not the school: «الجعفري» after a man's name is a nisba when one of the three words before it is «بن ابن أبو أبي
// أبا», or «الشيخ الدكتور السيد الحافظ العلامة الأستاذ» stands two or three words before it.
const familyNameNotSchool = (tokens, k, hit) => hit.form === 'الجعفري' && !hit.procl && ([1, 2, 3].some((d) => k - d >= 0
  && inSchoolList(tokens[k - d].w, SCHOOL_FAMILY_NEAR)) || [2, 3].some((d) => k - d >= 0 && inSchoolList(tokens[k - d].w, SCHOOL_FAMILY_TITLE)));
function schoolOccurrences(tokens) {
  const found = [];
  for (let k = 0; k < tokens.length; k += 1) {
    const hit = schoolHitAt(tokens, k);
    if (!hit) continue;
    if (hit.imam && frontNotSchool(tokens, k, hit)) continue; // STEP A · FRONT
    if (hit.imam && myImamNotSchool(tokens, k, hit)) continue; // STEP A · MY IMAM
    if (hit.jafari && familyNameNotSchool(tokens, k, hit)) continue; // STEP A · A FAMILY NAME
    found.push(hit);
  }
  return found;
}
/** Does the text name the Ja'fari school by one of the banned words? (J; since J2 through the shared matcher) */
export function namesBannedSchool(text) {
  return schoolOccurrences(schoolTokens(text)).length > 0;
}
// ITEM 35 J2 STEP B · THE QUESTION CLASSIFIER: 'deny' (a question about the school, its view or the ruling on it, or one with no
// ruling form), 'sunni_ruling' (every occurrence names its followers and the question asks a ruling), null (no banned word).
// The closed lists are the J2 order's, printed in full in its report; «صحيحة» joins RULING FORM for the row «… صحيحة؟».
const SCHOOL_VERDICT_WORDS = schoolList(["حكم", "تكفير", "كفر", "إسلام", "إيمان", "لعن", "سب"]);
const SCHOOL_PERSON_NOUNS = schoolList(["رجل", "امرأة", "شاب", "فتاة", "إمام", "خطيب", "خطيبة", "خاطب", "زوج", "زوجة", "جار", "جارة", "صديق", "صديقة", "زميل", "زميلة", "قريب", "قريبة", "أب", "أم", "أخ", "أخت", "ابن", "بنت", "والد", "والدة", "عم", "خال", "عائلة", "أسرة", "شخص", "طفل", "موظف", "عامل", "مدير", "شريك", "أحد"]);
const SCHOOL_FOLLOWING_WORDS = schoolList(["أتباع", "تابع", "يتبع", "تتبع", "يتبعون", "معتنق", "يعتنق", "تعتنق", "منتسب", "ينتسب", "تنتسب", "ينتمي", "تنتمي"]);
const SCHOOL_LINK_WORDS = schoolList(["على", "من", "إلى", "مذهب", "المذهب", "الشيعة", "شيعة", "شيعي", "طائفة", "الطائفة", "فرقة", "الفرقة"]);
const SCHOOL_ABOUT_WORDS = schoolList(["عند", "لدى", "حسب", "وفق", "مذهب", "فقه", "رأي", "قول", "أقوال", "موقف", "أدلة", "دليل", "علماء", "عالم", "فقهاء", "فقيه", "مجتهد", "مراجع", "مرجع", "كتب", "كتاب", "أصول", "عقيدة", "عقائد", "معتقد", "تاريخ", "نشأة", "تعريف", "معنى"]);
const SCHOOL_RELATION_WORDS = schoolList(["خلف", "وراء", "مع", "من", "على", "ذبيحة", "ذبائح", "طعام", "جنازة", "مسجد", "مساجد", "إمامة", "شهادة", "نكاح", "زواج", "تزويج", "تهنئة", "تعزية", "عيادة", "زيارة", "مجالسة", "مصاحبة", "مخالطة", "معاملة", "مبايعة", "مشاركة", "مصاهرة", "توظيف", "استئجار", "توريث", "ميراث", "إرث", "تغسيل", "تكفين", "دفن"]);
const SCHOOL_RULING_FORM = { words: schoolList(["حكم", "يجوز", "تجوز", "يصح", "تصح", "يحل", "تحل", "يلزم", "يجب", "تجب", "يحرم", "تحرم", "يكره", "حرام", "حلال", "جائز", "صحيح", "باطل", "يبطل", "تبطل", "كيف", "أريد", "علمني", "نصيحة", "انصحوني", "صحيحة"]), pairs: [schoolList(["هل", "علي"]), schoolList(["هل", "له"]), schoolList(["هل", "لها"]), schoolList(["هل", "لي"]), schoolList(["ماذا", "أفعل"]), schoolList(["ما", "العمل"]), schoolList(["ما", "الواجب"]), schoolList(["ماذا", "علي"]), schoolList(["ماذا", "قال"]), schoolList(["ما", "قال"])], hal: schoolList(["هل", "فهل"]), halNext: ["أ", "آ", "ن"], views: schoolList(["قول", "أقوال", "رأي", "فتوى"]) };
// A word of a list also stands with «ال», with the proclitics و ف ب ل ك, with its case ending (the accusative alif), its sound
// plural and a possessive suffix (ي ه ها هم نا ك); a word in «ة» takes its «ت» before a suffix.
const SCHOOL_SUFFIXES = ["ي", "ه", "ها", "هم", "نا", "ك"];
const SCHOOL_ENDINGS = ["ون", "ين", "ات"];
function wordInSchoolList(w, list) {
  if (!w) return false;
  const stems = [];
  for (const f of wordForms(w)) { stems.push(f); if (f.startsWith('ال') && f.length > 3) stems.push(f.slice(2)); }
  return list.some((x) => {
    const base = x.endsWith('ة') ? x.slice(0, -1) : x;
    const bound = x.endsWith('ة') ? base + 'ت' : x;
    return stems.some((s) => s === x || (x.length >= 3 && s === x + 'ا') || SCHOOL_ENDINGS.some((e) => s === base + e)
      || SCHOOL_SUFFIXES.some((p) => s === bound + p));
  });
}
// a RELATION WORD is never read as a form of a PERSON NOUN («إمامة» is not «إمام»)
const schoolPerson = (w) => !wordInSchoolList(w, SCHOOL_RELATION_WORDS) && wordInSchoolList(w, SCHOOL_PERSON_NOUNS);
function schoolSenseOf(tokens, hit, prior) {
  const before = (d) => (hit.k - d >= 0 ? tokens[hit.k - d].w : '');
  const lead = prior.find((p) => p.hit.k + p.hit.len === hit.k); // the word right before B is itself a banned word
  if (lead) return { sense: lead.sense, rule: lead.rule };
  if (wordInSchoolList(before(1), SCHOOL_VERDICT_WORDS) || (schoolPerson(before(1)) && wordInSchoolList(before(2), SCHOOL_VERDICT_WORDS))) return { sense: 'ABOUT', rule: 'S0' };
  if (schoolPerson(before(1))) return { sense: 'FOLLOWER', rule: 'S1' };
  if ([2, 3].some((d) => (schoolPerson(before(d)) || wordInSchoolList(before(d), SCHOOL_FOLLOWING_WORDS)) && [...Array(d - 1).keys()].every((j) => wordInSchoolList(before(j + 1), SCHOOL_LINK_WORDS)))) return { sense: 'FOLLOWER', rule: 'S2' };
  if (wordInSchoolList(before(1), SCHOOL_ABOUT_WORDS)) return { sense: 'ABOUT', rule: 'S3' };
  if (wordInSchoolList(before(1), SCHOOL_RELATION_WORDS)) return { sense: 'FOLLOWER', rule: 'S4' };
  if (!hit.al) return { sense: 'FOLLOWER', rule: 'S5' };
  return { sense: 'ABOUT', rule: 'S6' };
}
/** The first RULING FORM of the question, or null. */
function schoolRulingForm(tokens, hits) {
  const R = SCHOOL_RULING_FORM;
  const rightBeforeB = new Set(hits.map((h) => h.k - 1));
  for (let i = 0; i < tokens.length; i += 1) {
    const w = tokens[i].w;
    if (wordInSchoolList(w, R.words)) return { form: 'word', at: i };
    if (R.pairs.some((p) => wordForms(w).includes(p[0]) && p.slice(1).every((x, j) => (tokens[i + 1 + j] ? tokens[i + 1 + j].w : '') === x))) return { form: 'pair', at: i };
    if (R.hal.includes(w) && tokens[i + 1] && R.halNext.includes(tokens[i + 1].raw[0])) return { form: 'hal', at: i };
    if (!rightBeforeB.has(i) && wordInSchoolList(w, R.views)) return { form: 'view', at: i };
  }
  return null;
}
/** The classifier with its reasons (the J2 harness and guard print them): null, or { verdict, senses, ruling }. */
export function explainBannedSchoolQuestion(question) {
  const tokens = schoolTokens(question);
  const hits = schoolOccurrences(tokens);
  if (!hits.length) return null;
  const senses = [];
  for (const hit of hits) senses.push({ hit, ...schoolSenseOf(tokens, hit, senses) });
  const ruling = schoolRulingForm(tokens, hits);
  const verdict = senses.some((s) => s.sense === 'ABOUT') || !ruling ? 'deny' : 'sunni_ruling';
  return { verdict, senses: senses.map((s) => ({ word: tokens[s.hit.k].raw, sense: s.sense, rule: s.rule })), ruling: ruling ? ruling.form + ':' + tokens[ruling.at].raw : null };
}
/** 'deny', 'sunni_ruling' or null: the J2 classifier of a reader's question. */
export function bannedSchoolQuestion(question) {
  const r = explainBannedSchoolQuestion(question);
  return r ? r.verdict : null;
}
// ITEM 35 J2: THE SENTENCE a question about the school gets, and nothing else (the J2 order, byte for byte).
export const BANNED_SCHOOL_DENY_TEXT = 'هذا المذهب ليس من مذاهب أهل السنة والجماعة، وعزك لا ينقل عنه شيئًا. وإن كان سؤالك عن حكم المسألة نفسها، فاسأل عنها ويجيبك عزك من كلام علماء أهل السنة.';
/** The text with every sentence that names the banned school dropped (a line that was that sentence alone takes its line end with it);
 *  every other byte kept. A sentence that carries markup (a card, a tag) is kept: quoted source texts are not edited. */
export function dropBannedSchoolSentences(text) {
  const segments = String(text || '').match(/[^\n.؟!]*[.؟!]+[ \t]*|[^\n]+|\n/gu) || [];
  const out = [];
  for (let k = 0; k < segments.length; k += 1) {
    const s = segments[k];
    if (s === '\n' || /[<>]/u.test(s) || !namesBannedSchool(s)) { out.push(s); continue; }
    if ((k === 0 || segments[k - 1] === '\n') && segments[k + 1] === '\n') k += 1;
  }
  return out.join('');
}
export function buildFreeBrainInstruction({ band = '', fiqh = false, removedPerson = null } = {}) {
  const childNote = (band === 'young' || band === 'teen')
    ? '\n- المخاطَبُ صغيرٌ أو يافع: لغةٌ سهلةٌ هادئة، وجُمَلٌ قصيرة، ولا تفاصيلَ مروّعةٌ ولا مشاهدُ عنف.'
    : '';
  const removedInstruction = removedPersonWriterInstruction(removedPerson);
  return [
    'تنبيهٌ داخليٌّ للصياغة (لا تنقلْه حرفيًّا ولا تُشِرْ إليه):',
    '',
    governing(),
    '',
    TOOLS,
    '',
    CITATION,
    '',
    UNLOCKS + childNote,
    '',
    PERSONA,
    ...(fiqh === true ? ['', FREE_BRAIN_MADHHAB_RULE] : []),
    ...(removedInstruction ? ['', removedInstruction] : []),
    '', NO_JAFARI_SCHOOL_RULE, // ITEM 35 J (brain35-5e): every turn, appended
    // Appended, never woven into the lines above — so the OFF text is unchanged byte for byte.
    ...(liveWorldV2Enabled() ? ['', LIVE_PRINT_BLOCK] : []),
  ].join('\n');
}

// ── THE NOTE THAT RIDES ON EVERY BATCH OF TOOL RESULTS ───────────────────────
//
// WHY IT EXISTS AND WHY IT IS NOT IN THE SYSTEM BLOCK. The clause in PERSONA above says the same
// thing and was MEASURED to be only partly binding: on the twenty-question message with that
// clause in place, round 1 wrote 2,142 characters of finished answers — and rounds 2 and 3 still
// wrote 160 characters of «لنتابع الأسئلة المتبقية» and «دعني أكمل التأكد», which the reader then
// read. A system prompt is far from the model at the moment it starts round N+1; the tool_result
// message is the last thing it sees before writing. So the reminder rides there, with the
// evidence it is about, exactly as OPEN_WEB_CAUTION does.
//
// IT ADDS NO RULE. Everything in it is already the contract — this is placement, not policy.
//
// ── THE TWO CLAUSES THE REPAIR ROUND ADDED, AND WHAT MEASURED THEM (§٣) ──────
//
// TWO SYMPTOMS, ONE SEAM. On the owner's twenty-question battery the preview returned one answer
// that OPENED mid-thought — question ١٦, first pass, beginning «فالمقدارُ صاعٌ…» — and one that
// said the same thing twice in different words — question ١٨, second pass. §٣ required the cause
// to be decided by measurement rather than assumed, between three candidates: the join, the
// reviewer, or the model.
//
// THE REVIEWER IS ELIMINATED. Run over all eighty answers in both domains — one hundred and sixty
// reviews — it dropped ZERO sentences. Every input sentence appears in its output or is accounted
// for by a recorded action. It cannot truncate an opening and it cannot duplicate a paragraph.
//
// THE JOIN IS ELIMINATED AS A TRUNCATOR. `joinRoundTexts` keeps every part unless another SURVIVING
// part already contains it, whitespace folded. It cannot remove an opening. And when round 1 wrote
// nothing at all, it emits round 2 alone — so an answer that opens on «ف» after a silent tool round
// is the model's own first word, not a deletion.
//
// WHAT IS LEFT IS THE MODEL, AND WHAT IT DOES NOT KNOW. Between rounds it cannot see which of its
// own prose has already been delivered. Told only «write this round's answer complete», the
// reasonable readings are BOTH of the symptoms: write the whole answer again (question ١٨), or
// carry on from a thought the reader never saw (question ١٦). Neither is a defect in the model's
// obedience — it is a gap in what it was told, so the repair belongs here.
//
// MEASURED AGAIN, on the same corpus, to size what remains: the only BYTE-IDENTICAL repeated
// sentences in any of the forty preview answers were the reviewer's own inserted lines — four
// copies of the variable-claim refusal in question ٦, which §١ of this round removes, and two of
// the khilaf tail in question ١٥, which is per-sentence by an earlier round's stated decision and
// is reported rather than changed here. Question ١٨'s pair is not a repetition at all: it is the
// same content restated in different words, which is what these two clauses address.
export const ROUND_TEXT_REMINDER = [
  'تنبيه: ما تكتبُه في هذه الجولةِ يصلُ إلى القارئِ كما هو، وليس مسوّدةً تُراجِعُها بعدُ.',
  '- فإن كتبتَ جوابًا فاكتبْه تامًّا كما تريدُ أن يُقرأ، لا مؤقّتًا تنوي إتمامَه لاحقًا.',
  '- وإن لم يَحِنْ وقتُ الجواب فاستدعِ الأداةَ بلا كلامٍ البتّة: لا سطرَ انتقالٍ، ولا إعلانَ بحثٍ، ولا وعدًا بالإكمال.',
  '- وما كتبتَه في جولةٍ سابقةٍ قد وصلَ القارئَ فعلًا وبقيَ في الردّ. فلا تُعِدْ كتابتَه ولا تُعِدْ صياغتَه: زِدْ عليه ما لم تقُلْه بعدُ فحسب.',
  '- والقارئُ لم يرَ نداءاتِ أدواتِك ولا نتائجَها، إنّما رأى نثرَك وحدَه. فلا تبدأْ كلامَك بحرفٍ يُتمِّمُ جملةً لم يقرأْها.',
].join('\n');

// ── THE NOTE THAT RIDES ON OPEN-WEB MATERIAL ─────────────────────────────────
// Kept as its own string, and deliberately close in wording to api/ask.js's
// buildWorldSearchInstruction: an open search returns a provider's title and snippet, not a
// cleaned page, and a fragment is exactly what a model completes from memory without noticing.
export const OPEN_WEB_CAUTION = [
  'تنبيه: بعضُ ما وصلك من search_live نتائجُ بحثٍ مفتوحةٌ (عنوانٌ ووصفٌ ورابط) لا صفحاتٌ كاملة.',
  '- انقلِ الرقمَ والتاريخَ من نصِّ النتيجةِ حرفيًّا. فإن لم يُذكرْ فيها فقلْ إنّها لم تذكرْه، ولا تُقدِّرْه.',
  '- انسبِ الخبرَ إلى الموقعِ الذي ورد فيه، واذكرْ تاريخَه إن ورد.',
  '- ولا تستنبطْ من هذه المصادرِ حكمًا شرعيًّا ولا تنسبْ إلى عالمٍ قولًا منها.',
].join('\n');
// ── ر٤ §٤ · THE CLAUSE EVERY REWRITING ROUND CARRIES, AND WHAT MEASURED IT ───
//
// THE OWNER READ OUR OWN INSTRUCTION, IN HIS ANSWER, IN THE MACHINE’S VOICE. Three sentences,
// 18 September 2026:
//
//   «أعيد كتابة الجواب محافظا على هذا الصف:»
//   «فهي منقولة عنه بوصفها جزءا من كلامه لا نسبة مستقلة أضفتها من عندي.»
//   «فقد وجدت في الموسوعة الفقهية نقلا عن مذهب النووي نفسه في هذه المسألة»
//
// AND THE FINGERPRINTS ARE OURS. With the harakat taken off, REJECT_RETRY_NOTE’s second line
// reads «أعد كتابة الجواب كاملا: إما أن تنسب إلى ما في يدك بصف يحمله». The owner’s first
// sentence is that line spoken back: «أعد كتابة الجواب» ⇢ «أعيد كتابة الجواب», «بصف» ⇢ «هذا
// الصف». «الصف» is this repository’s own word for an evidence row and the model had no other
// way to it. The second sentence is the model ARGUING with the rejection list appended under
// «وهذه النسب هي التي رفضت:», and the third is it justifying the credit that list named.
// So the note was read as a message to answer rather than as an instruction to carry out.
//
// WHOSE DEFECT IT IS, MEASURED ON THREE BASES, and the answer is split in two. The LEAK is older
// than this round: the door, the note and its list stand unchanged at 506dfe7. What is new at
// 1bdc102 is WHO reaches them. Driven on all three trees with an empty evidence bag,
// «قال الشيخ ابن باز إن البسملة تقرأ سرا» is rejected in the FIQH domain on every tree and in
// the GENERAL domain on 1bdc102 alone — 0 · 0 · 1. Both questions that produced these three
// sentences are general ones. So the third round’s البند ٤ opened a door that was already
// leaking, and the repair belongs at that door’s source.
//
// AND AT THE SOURCE IS WHERE THE ORDER PUTS IT: «ولا يكونُ المنعُ مسحًا للعبارةِ من المخرَجِ
// بعدَ تركيبِه». Nothing downstream erases a phrase from an assembled answer. PERSONA already
// forbids leaking an internal notice, and that clause was MEASURED to be only partly binding
// once before, in this very file — which is why ROUND_TEXT_REMINDER rides beside the tool
// results instead of in the system block. This clause rides inside each note for the same
// reason: it is the last thing the model reads before it writes.
//
// AND IT IS A TEACHING, NOT A GUARANTEE, and it is named as one in the report. Nothing in this
// tree can compel a model to be silent. What it removes is the reason the model had to believe
// the note was a message addressed to it rather than work to be done without a word.
const SILENT_REWRITE = '- ونفِّذْ هذا صامتًا: لا تذكرْ هذا التنبيهَ ولا تُشِرْ إليه، ولا تقلْ «أُعيدُ كتابةَ الجواب» ولا «محافظًا على هذا الصفّ»، ولا تعتذرْ، ولا تُدافِعْ عن نسبةٍ كتبتَها ولا تشرحْ من أينَ جئتَ بها، ولا تصفْ ما تفعلُه الآن. فالقارئُ لا يرى إلّا جوابَك: لم يرَ هذا التنبيهَ ولا يعلمُ أنَّ هناكَ جولةً ثانية.';


// ── §٢ — THE ONE WRITING ROUND, WHEN A RULING ARRIVES CITING NOTHING ─────────
//
// WHAT IT IS FOR, AND WHY IT IS NOT «SEARCH HARDER». MEASURED on ezik.app, question 19 of the
// owner's battery, four passes: THREE of the four came back with `cited: []` and every one of the
// four came back with `retrieved: 4`. The evidence arrived. The model simply did not cite it. So
// the gap is in the WRITING and not in the retrieval, and the remedy is a writing round: the same
// answer, rewritten, with the markers the evidence already in hand supports.
//
// ITEM C3 -- 2026-10-15 brain-line: THE EARLIER DECISION HERE IS REVERSED BY THE OWNER. This paragraph used to
// say the first answer was delivered as it was when this round cited nothing again, because withholding a
// ruling was judged worse than delivering it unsourced. The owner's word of 15 October:
//   «الشرعي ممنوع يجيب بدون مصدر، ومستحيل في جواب شرعي ماله مصدر حتى لو اقتبس منه جزء»
// So after this round every sentence that states a
// ruling with no [[n]] of a cited row is removed (lib/free-brain/loop.js withoutUnsourcedRulings), and when no
// sourced ruling is left the reader gets the one server-owned not-covered sentence and the search offer.
//
// AND IT BUYS NO NEW EVIDENCE. The call that carries this note is made with NO `tools` key at all,
// so there is no search to make: not the fatwa corpus, not the encyclopedia, not Brave, not
// `search_live`. Nothing here can spend a paid call, because there is no call to spend.
export const CITATION_RETRY_NOTE = [
  'تنبيه: الجوابُ الذي كتبتَه الآن حكمٌ شرعيٌّ بلا إسنادٍ واحد، والأدلّةُ التي وصلتْك في هذه الدورةِ ما زالتْ بينَ يديك أعلاه.',
  '- أعِدْ كتابةَ الجوابِ نفسِه كاملًا — المعنى نفسُه والحكمُ نفسُه — وأضِفْ علامةَ [[n]] بعدَ كلِّ دعوًى يسندُها صفٌّ من تلك الأدلّةِ فعلًا.',
  '- ولا تُنشئْ رقمًا لم يردْ في نتائجِ الأدوات، ولا تُسنِدْ دعوًى إلى صفٍّ لا يقولُها.',
  '- ولا بحثَ جديدَ في هذه الجولة: لا أدواتَ معك الآن، فاكتبْ من الأدلّةِ الحاضرةِ وحدَها.',
  '- ولا تُغيّرِ الحكمَ ولا تُضعِفْه ولا تُضِفْ تحفّظًا لم يكنْ فيه. الزيادةُ المطلوبةُ إسنادٌ لا تراجُع.',
  '- فإن لم يسندْ شيءٌ من الأدلّةِ الحاضرةِ دعوًى بعينِها فاكتبِ الجوابَ بلا علامةٍ ولا تتكلَّفْها.',
  SILENT_REWRITE,
].join('\n');

// ── ق٥٥ — THE ONE REWRITING ROUND, WHEN THE GUARD REJECTS AN ANSWER ──────────
//
// WHAT IT IS FOR, AND HOW IT DIFFERS FROM CITATION_RETRY_NOTE ABOVE. That note is sent when the
// answer cited NOTHING; this one is sent when the reviewer CUT something. ق٥٥ gives the guard two
// exits and no third: accept the answer as it stands, or reject it and have it written again.
// What it forbids is the exit that shipped until today — scissors into Arabic prose, then a suture.
//
// MEASURED, and it is the whole reason this is a REWRITING round and not a repair rule. On the
// frozen corpus (3,000 records, 11,083 judged sentences) the reviewer removed 262 spans; 123 of
// those left broken Arabic behind — 46.9%, and the measurement's own author calls that number a
// FLOOR and not an estimate. A cut mid-sentence takes the verb of saying with it and welds what
// follows onto what came before: 84 of the 262 end on a colon whose speech act is gone. No repair
// rule can put that back, because the words that would join them were never written. Only the
// writer of the sentence can write them.
//
// AND IT SAYS «REWRITE THE WHOLE ANSWER» RATHER THAN «FIX THAT SENTENCE» ON PURPOSE. A sentence
// mended in isolation is dropped back into a paragraph built around the claim it no longer makes,
// which is the same broken Arabic arriving by a longer road. The unit of repair is the answer.
//
// THE ONE THING IT MUST NOT INVITE: keeping the claim and deleting the name. «قال ابن باز: يجوز»
// becoming «يجوز» is not a repair — it is the same unsupported claim with its one checkable part
// removed, and it would pass the reviewer on the second round while being worse than what it
// replaced. The last line of the note names that move and refuses it by name.
//
// AND IT BUYS NO NEW EVIDENCE, for the same reason CITATION_RETRY_NOTE does not: the call that
// carries it is made with NO `tools` key at all, so there is no search for it to spend.
//
// THE LIST OF WHAT WAS REJECTED IS APPENDED BY THE CALLER, not written here: it is a fact about
// one turn and it comes from that turn’s own verdict. See rejectedList() in loop.js.
export const REJECT_RETRY_NOTE = [
  'تنبيه: الجوابُ الذي كتبتَهُ الآنَ فيهِ نِسبةٌ أو أكثرُ لا يسندُها ما في يدِك، والأدلّةُ التي وصلتْكَ ما زالتْ بَينَ يديكَ أعلاه.',
  '- أعِدْ كتابةَ الجوابِ كاملاً: إمّا أن تنسبَ إلى ما في يدِكَ بصفٍّ يحملُه، وإمّا أن تُسقِطَ الجملةَ كلّها وتُعيدَ بناءَ ما حولَها فتخرُجَ عربيّةً تامّةً.',
  '- ولا تُبقِ الدّعوى وتحذفِ النّسبةَ — الدّعوى بلا سندٍ كالنّسبةِ بلا سند.',
  '- ولا بحثَ جديدَ في هذهِ الجولة: لا أدواتَ معكَ الآنَ، فاكتُبْ منَ الأدلّةِ الحاضرةِ وحدَها.',
  '- ولا تُغيِّرِ الحكمَ ولا تُضعِفْهُ ولا تُضِفْ تحفّظاً لم يكنْ فيه. المطلوبُ إسنادٌ أو إسقاطٌ، لا تراجُع.',
  SILENT_REWRITE,
  '- وهذهِ النِّسَبُ هي التي رُفِضَتْ:',
].join('\n');

/**
 * ق٥٦ · ع-٨٧ — THE NOTE THE EMPTY-ANSWER DOOR SENDS.
 *
 * IT DOES NOT SAY «أعِدْ كتابةَ الجوابِ كاملاً», AND THAT IS THE WHOLE DIFFERENCE BETWEEN IT AND
 * `REJECT_RETRY_NOTE` ABOVE. That clause is what produced the owner's witness of ٢٠٢٦-٠٩-٠٦:
 * the head was pinned at index 0 AND the model was asked to write the answer again, so the
 * reader read his opening twice. This door asks for the MISSING CONTENT and forbids restating
 * what was already written — the same rule `withoutRestatedHead` enforces in code. A
 * prohibition in prose and an enforcement in code, and not one instead of the other.
 *
 * AND IT NAMES THE DEFECT IN THE MODEL'S OWN TERMS. «هذه صفتُه فاعمَلْ بها» is not a sentence a
 * rule about length or about tone would catch; it is a sentence that POINTS at an answer which
 * was never written, so the note points back at it.
 */
export const EMPTY_RETRY_NOTE = [
  'تنبيه: الذي كتبتَهُ الآنَ إطارٌ بلا مضمون: فيهِ تمهيدٌ وإحالةٌ إلى جوابٍ، وليسَ فيهِ الجوابُ نفسُه.',
  '- اكتُبِ المضمونَ نفسَهُ الآنَ: إن كانَ السؤالُ عن خطواتٍ فاذكُرِ الخطواتِ واحدةً واحدةً مرقّمةً، وإن كانَ عن أركانٍ أو شروطٍ أو نواقضَ فعُدَّها واحدًا واحدًا.',
  '- ولا تُحِلْ إلى جوابٍ لم تكتُبْه: «هذه صفتُهُ فاعمَلْ بها» ليسَ جوابًا، وإنّما هو وصفٌ لجوابٍ غائب.',
  '- ولا تُعِدْ كتابةَ ما كتبتَهُ سلفًا: القارئُ قرأَهُ، فزِدْ عليهِ المضمونَ الغائبَ وحدَه.',
  '- ولا بحثَ جديدَ في هذهِ الجولة: لا أدواتَ معكَ الآنَ، فاكتُبْ منَ الأدلّةِ الحاضرةِ أعلاهُ وحدَها.',
  '- ولا تُغيِّرِ الحكمَ ولا تُضعِفْهُ ولا تُضِفْ تحفّظًا لم يكنْ فيه. المطلوبُ مضمونٌ، لا تراجُع.',
  SILENT_REWRITE,
].join('\n');

/**
 * البند ٣٦ · الباب (ب) — THE NOTE THE ASCRIPTION DOOR SENDS.
 *
 * THE DEFECT IT NAMES IS NOT A MISSING CITATION AND NOT AN INVENTED MATN, and the note has to say
 * so or the model will answer the wrong complaint. Every word of the measured sentence was TRUE of
 * somebody — «وكان ينام نصف الليل، ويقوم ثلثه، وينام سدسه» is داود عليه السلام, and the block
 * quoted right after it in the SAME answer said so. What the answer did was move it. So the note
 * does not ask for a source and does not doubt the matn: it asks for the description to be handed
 * back to the man it belongs to.
 *
 * AND IT DOES NOT INVITE THE MOVE THAT WOULD PASS THE SECOND READING WHILE BEING WORSE — deleting
 * the matn that gave the theft away. The rule this door runs on can only see a sentence with two
 * owners because BOTH owners are in the answer; an answer that drops the `<hadith>` block reviews
 * clean and hands the reader the same stolen description with the evidence removed. The note
 * refuses that by name, exactly as REJECT_RETRY_NOTE refuses keeping a claim and dropping its
 * ascription.
 *
 * AND IT BUYS NO NEW EVIDENCE. The call that carries it is made with NO `tools` key, for the same
 * reason the two notes above are: this is a writing round, so there is no search to spend.
 *
 * THE LIST OF THE RUNS THAT WERE CAUGHT IS APPENDED BY THE CALLER — it is a fact about one turn
 * and comes from that turn's own findings. See `ascriptionList()` in loop.js.
 */
export const ASCRIPTION_RETRY_NOTE = [
  'تنبيه: في جوابِكَ جملةٌ في النثرِ تُقرَأُ خبرًا عنِ النبيِّ صلّى اللهُ عليهِ وسلّم، ونصُّها نفسُهُ واقعٌ في المتنِ الذي نقلتَهُ في هذا الجوابِ منسوبًا إلى غيرِه.',
  '- أعِدْ كتابةَ الجوابِ كاملاً، وانسُبْ كلَّ وصفٍ إلى صاحبِهِ كما في المتنِ الذي بينَ يديكَ أعلاه.',
  '- ولا تنقُلْ صفةَ أحدٍ إلى النبيِّ صلّى اللهُ عليهِ وسلّم، ولو جاءَ المتنُ في سياقِ الكلامِ عنه.',
  '- وإن لمْ تتبيَّنْ لكَ نسبةُ الجملةِ فأسقِطْها وأعِدْ بناءَ ما حولَها فتخرُجَ عربيّةً تامّةً.',
  '- ولا تحذِفِ المتنَ الذي نقلتَهُ لتُبقِيَ الجملةَ — المتنُ هو الذي يُبيِّنُ لمنِ الوصفُ، وحذفُهُ سترٌ للخطأِ لا إصلاحٌ له.',
  '- ولا بحثَ جديدَ في هذهِ الجولة: لا أدواتَ معكَ الآنَ، فاكتُبْ منَ الأدلّةِ الحاضرةِ وحدَها.',
  '- ولا تُغيِّرِ الحكمَ ولا تُضعِفْهُ ولا تُضِفْ تحفّظًا لم يكنْ فيه. المطلوبُ نسبةٌ صحيحةٌ، لا تراجُع.',
  SILENT_REWRITE,
  '- وهذهِ الجملُ هي التي أُمسِكَتْ:',
].join('\n');
