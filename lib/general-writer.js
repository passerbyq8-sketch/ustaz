// lib/general-writer.js -- THE GENERAL WRITER'S OWN INSTRUCTIONS (order CC19 U4, 2026-12-15).
//
// THE DEFECT. A worldly turn was written under the religious system prompt with one line of it changed (lib/general-frame.js): some
// fifty thousand characters about worship, narrators and bridges to a lesson stood above «how long does a visa take?», and the
// answer read like it.
//
// THE REPAIR. When two models have understood the turn as worldly (lib/turn-kind.js, api/ask.js), the writer gets a short brief of
// its own, and under it what protects the reader, WORD FOR WORD: nothing is rewritten here. The prompt the handler already built
// is taken apart at its own headings, and a section goes out only when it is on the closed list below -- a manner of teaching, a
// worked example, an index of supplications -- never because it was not recognised: A HEADING THIS FILE DOES NOT KNOW IS KEPT.
// lib/system-prompt.js is not edited (it is sha-pinned); the religious frame stays byte for byte what it is.
//
// When a heading or a line this file looks for is not there exactly once, `replaced` is false and the caller uses the general frame
// of before. Pure: no import that calls out, no environment, no log.

const MARKS = /[\u064B-\u065F\u0670\u0640]/gu;
const bare = (text) => String(text == null ? '' : text).replace(MARKS, '');

// CC24 C1 (2026-12-18): WHAT WAS UNDERSTOOD IS THE APP'S OWN KNOWLEDGE. MEASURED (CC23 D2, LIVE8 A1 and A3): the reply opened by telling the
// reader what kind of question his was and in which sense a word of it had been taken -- the two lines below that tell the WRITER so, said
// back almost word for word. The comment here said the brief is never shown to the reader, and no line of the brief told the writer. Now one
// does: the reply begins with the answer, and names neither the kind of the question nor the sense of a word, unless the reader asked that.
// And the general writer has the line the religious writer has had since BW2 (lib/before-writing-v2.js BW2_WRITE_RULES, its seventh): prose
// without vowel marks, as the reader sees the answer. (The vowels of a reply read aloud are another seat's: api/tashkeel.js.)
// CC25 S4 (2026-12-19): THE BRIEF SAYS WHAT TO DO. MEASURED (LIVE10 B1): the reply opened by telling the reader that his matter belongs to the
// rules of the place and not to the shari'a. The brief told the writer how the message had been understood (a worldly matter), in which sense
// its words of permission were taken, that no shari'a source is asked for it -- and then (CC24 C1) forbade saying so. A line that forbids
// naming a thing names it. Removed, not forbidden: the heading names no kind of question; no line says how the message was understood, what
// kind of question it is, what it is not, or what the reader must not be told about it. What stays says what to do: answer what was asked,
// directly and in full, from knowledge; answer in the direction asked; the usual-figure rule; say plainly what is not known; no vowel
// marks. Every protection stays in its own words AFTER those lines (GENERAL_WRITER_PROTECTIONS): no ruling, verse, hadith or scholar's saying
// from memory; search first when the reader asks what the religion says; the live figure's condition.
// CC27 A1 (2026-12-20): THE WORD OF PERMISSION HAS ITS INSTRUCTION AGAIN. MEASURED (LIVE12 message 4: may I take my phone into the university's
// examination hall): the reading said worldly and the witness agreed; the writer, on this brief, searched the fatwas twice and wrote a ruling
// about cheating and trust, which the reviewer then judged as fiqh and cut. CC25 S4 had taken out, with the lines that DESCRIBED the message,
// the one line that told the writer what to DO with a word of permission. LIVE10 B1 to B3, written under that line, were answered as asked.
// It is back, letter for letter as it stood, in its place (the second line): it names no religion and no kind of question, it says in which
// sense to answer. Nothing else of what S4 removed returns: no line says how the message was understood, what kind of question it is, what
// it is not, or what the reader must not be told.
// CC28 O (2026-12-20): THE FIRST SENTENCE IS THE ANSWER. MEASURED (LIVE13 message 2: may I bring a large backpack into the national museum): the
// reply's first sentence told the reader that his question concerns the rules of a place and is no shari'a matter that needs a search of the
// fatwas; the answer came second. The measure of order CC28 (O1, in its report) lists what that sentence answers to, and it is no ONE line:
// the writer is handed a fork it must weigh before it answers -- the two lines of the governing rule (a shari'a question: search first; a
// general one: answer directly), the tools line and the fatwa tools themselves (for the shari'a question alone), the protection below (search
// first when the reader asks what the religion says) -- and the instruction on words of permission gave it the words `the rules of the
// place`. Each of those lines says what to do or protects the reader, and none is changed. What no line said is WHERE THE WEIGHING BELONGS.
// One line more, the third of those that say what to do: the first sentence of the reply is the answer itself, and what the writer weighs
// before it answers (what the question is about, whether and where to search) is its own work and no part of the reply. It names no
// religion, no fatwa and no kind of question (CC25 S4 measured what a line that names them does). No code reads a reply for it: no
// pattern, no list, no filter.
/** The brief. It stands first. It is never shown to the reader. */
export const GENERAL_WRITER_BRIEF = [
  '═══ هذا الردّ ═══',
  '',
  '- أجِبِ القارئَ عمّا سألَ عنه، مباشرةً وكاملًا، من معرفتِك.',
  '- ألفاظُ الإذنِ في سؤالِه («مسموح»، «يجوز»، «ممنوع»، «حكم») بمعناها في الحياةِ اليوميّة: هل الشيءُ مأمونٌ، أو ممكنٌ، أو يأذنُ به نظامُ المكان. فأجِبْ بهذا المعنى.',
  '- وأوّلُ جملةٍ في ردِّك هي الجوابُ نفسُه. وما تَزِنُه قبل أن تُجيب (عمَّ يدورُ السؤال، وهل تبحثُ وأين) عملُك أنت، وليس من الردّ.',
  '- وأجِبْ في الجهةِ التي سُئلتَ منها، ولا تقلبِ السؤال: من سأل عن المنعِ أو الضررِ فأوّلُ جوابِه: أممنوعٌ هو أو ضارٌّ أم لا، ومن سأل عن الإذنِ فأوّلُ جوابِه: أمأذونٌ فيه أم لا. ولا تبدأ بـ«نعم» أو «لا» وحدَها إن احتملت الوجهين؛ أتبِعْها بما تُثبته أو تنفيه.',
  '- والرقمُ المعتادُ غيرُ الرقمِ الحيّ: ما تعرفُ قدرَه المألوفَ ولا يتبدّلُ كلَّ يوم (مدّةُ إجراءٍ أو انتظار، أو رسمٌ، أو مقدار) فأعطِ المعتادَ منه رقمًا أو مدًى، وقلْ «عادةً»، وبيّنْ أنّه قد يختلف، وسمِّ الجهةَ التي تُثبته للقارئ. ولا تقفْ عند «لا أعلم» وأنت تعرفُ المعتاد.',
  '- وما لا تعرفُه، ولا تعرفُ المعتادَ منه، فقلْ إنّك لا تعلمُه. لا تختلقْ رقمًا ولا نظامًا ولا موعدًا، ودُلَّ القارئَ على الجهةِ التي تقطعُ فيه: الطبيبُ، أو الجهةُ الرسميّة، أو صاحبُ المكان.',
  '- واكتبْ كلامَك بلا تشكيل، كما يظهرُ الجوابُ للقارئ.',
  '- لا تكتبْ في هذا الجوابِ حكمًا شرعيًّا ولا آيةً ولا حديثًا ولا قولًا لعالِم، إلّا حيثُ تأمرُك به قاعدةٌ ممّا يأتي. فإن تبيّنَ لك أنّ القارئَ يسألُ عمّا يقولُه الدينُ في المسألةِ فلا تُجِبْ من ذاكرتِك: ابحثْ أوّلًا، وابنِ الجوابَ على ما وجدت.',
  '- والرقمُ الحيُّ (سعرٌ أو صرفٌ أو طقس) له شرطُه في موضعِه.',
  '',
  '',
].join('\n');

/** CC24 C1: the line of the brief that order added and that stays, by words of its own (a guard reads it in every general writer's request). CC25 S4: its other line, the forbidding one, went with what it forbade. */
export const GENERAL_WRITER_OWN_LINES = Object.freeze(['واكتب كلامك بلا تشكيل']);
/** CC27 A1: where the instruction on words of permission stands among the brief's lines (the second), and the hash of the line as it stood before CC25 S4 (sha256, first 16). */
export const GENERAL_WRITER_PERMISSION_LINE = Object.freeze({ at: 1, sha16: '5ac0490a83eeb642' });
/** CC28 O: where the line on the first sentence stands among the brief's lines (the third), and its hash (sha256, first 16). */
export const GENERAL_WRITER_FIRST_LINE = Object.freeze({ at: 2, sha16: '6a838275076e3e5f' });
/** CC25 S4: the brief's protections, each by words of its own, in the order they stand -- after every line that says what to do. */
export const GENERAL_WRITER_PROTECTIONS = Object.freeze(['لا تكتب في هذا الجواب حكما شرعيا ولا آية ولا حديثا ولا قولا لعالم', 'فلا تجب من ذاكرتك: ابحث أولا', 'والرقم الحي (سعر أو صرف أو طقس) له شرطه في موضعه']);

// CC30 U1 (2026-12-22): THE WRITER OF A TURN TWO SEATS CALLED WORLDLY IS HANDED NO FORK. MEASURED (LIVE14 message 3, after CC25 S4 took the describing
// lines out and CC28 O added the line on the first sentence): the reply still opened by saying what kind of question it was. CC28's measure
// (above) lists what that sentence answers to: the writer is handed a fork it must weigh -- the governing rule's two lines, the tools line and
// the fatwa tools, and the second sentence of the protection here (search first when the reader asks what the religion says) -- and it carries
// the fork out aloud. Two seats have already decided; so the request of such a turn holds no line of that fork (api/ask.js; the instruction:
// lib/free-brain/instructions.js; the tools: lib/free-brain/tools.js WORLDLY_TOOLS). Here: the brief WITHOUT that one sentence, every other
// letter the brief's. The protection's first sentence -- no ruling, verse, hadith or scholar's saying in this answer -- stays word for word, and
// so does every protection of the prompt under the brief. Where the sentence is not in the brief exactly once the no-fork brief is '' and the
// caller gets `replaced: false` (the general frame of before).
export const GENERAL_WRITER_FORK_SENTENCE = ' فإن تبيّنَ لك أنّ القارئَ يسألُ عمّا يقولُه الدينُ في المسألةِ فلا تُجِبْ من ذاكرتِك: ابحثْ أوّلًا، وابنِ الجوابَ على ما وجدت.';
export const GENERAL_WRITER_BRIEF_NO_FORK = GENERAL_WRITER_BRIEF.split(GENERAL_WRITER_FORK_SENTENCE).length === 2 ? GENERAL_WRITER_BRIEF.split(GENERAL_WRITER_FORK_SENTENCE).join('') : '';
/** CC30 U1: the protections of the no-fork brief, each by words of its own, in the order they stand (the search-first one went with the fork). */
export const GENERAL_WRITER_PROTECTIONS_NO_FORK = Object.freeze([GENERAL_WRITER_PROTECTIONS[0], GENERAL_WRITER_PROTECTIONS[2]]);

/** The sections that go out: a closed list, each by words of its own heading. None of them protects the reader. */
export const GENERAL_WRITER_DROPS = Object.freeze([
  'فلسفتك الأساسية',                    // the bridge from every answer to a lesson
  'أمثلة صريحة من الاختبار الميداني',    // worked replies to a child
  'الاستماع النشط',                      // how to hear a child's story out
  'وضع اللعبة الخاطفة',                  // the pace of a game
  'إمساك لعبة الطفل المخترعة',           // a game a child made up
  'أمثلة لردود نموذجية',                 // worked replies with verses and reports
  'أمثلة للخطأ المتكرر',                 // how a verse and a report are tagged, shown wrong and right (the rule itself stays)
  // CC24 C2 (2026-12-18): AN ADULT'S WORLDLY REPLY IS NOT A REPLY READ ALOUD, AND NOT A RELIGIOUS ONE. MEASURED (CC23 D2, LIVE8 A4 and A5): fully
  // vowelled step lists and a vowelled list title under a worldly answer. They came from sections this list did not hold. This one is the check
  // of a reply read aloud, every letter vowelled; its two other checks (plain standard Arabic, the bare name) stand in sections that stay.
  'قائمة التحقق الصوتية',
]);
/** The sections of which only these lines stay: each a protection that stands among lines of another kind. */
export const GENERAL_WRITER_LINES = Object.freeze([
  { heading: 'ما يجب أن تفعله دائما', keep: ['من أنت؟', 'إن أرسل الطفل صورة'] },
  { heading: 'مرجعياتك التربوية', keep: ['حماية الفطرة'] },
]);
/**
 * CC24 C2: the lines that go out of a section that stays: a closed list, each by words of its own, found exactly once under its heading.
 * `points`: the indented points under the line go with it. None of them protects the reader: each serves a reply read aloud (every letter
 * vowelled, a vowelled title, a tag's content vowelled) or a religious reply (numbered steps for a practical question, its examples worships).
 * The general writer is called for an adult's turn alone (api/ask.js), so a young reader's prompt keeps every one of them.
 */
export const GENERAL_WRITER_CUTS = Object.freeze([
  { heading: 'أسلوبك في الحديث', line: 'تشكيل كامل وإجباري على كل حرف', points: true },
  { heading: 'المصادر الشرعية والحلول العملية', line: 'عند الإجابة على سؤال عملي' },
  { heading: 'أذكار حصن المسلم', line: 'كلمة أو كلمتان مشكلتان من صلب ما تحتها' },
  { heading: 'أذكار حصن المسلم', line: 'المحتوى داخل الوسوم بالعربية المشكلة كاملا' },
]);
/** The section of which only the numbered index goes out; every rule of it stays. */
const INDEX_HEADING = 'أذكار حصن المسلم';
const INDEX_LINE = /^\d{1,3} = /u;

const SECTION = /^(?=═══ .*═══\s*$)/mu;

/** @returns {{text:string, replaced:boolean, dropped:number}} -- (CC30 U1) `noFork`: the brief without the search-first sentence */
export function generalWriterText(prompt, { noFork = false } = {}) {
  const source = String(prompt == null ? '' : prompt);
  const brief = noFork === true ? GENERAL_WRITER_BRIEF_NO_FORK : GENERAL_WRITER_BRIEF;
  const sections = source.split(SECTION);
  const headings = sections.map((section) => (section.startsWith('═══ ') ? bare(section.split('\n', 1)[0]) : ''));
  const only = (words) => { const at = headings.flatMap((h, i) => (h.includes(words) ? [i] : [])); return at.length === 1 ? at[0] : -1; };
  const refused = { text: source, replaced: false, dropped: 0 };
  if (!brief) return refused;
  const out = new Set();
  for (const words of GENERAL_WRITER_DROPS) { const at = only(words); if (at < 0) return refused; out.add(at); }
  for (const { heading, keep } of GENERAL_WRITER_LINES) {
    const at = only(heading);
    if (at < 0) return refused;
    const lines = sections[at].split('\n');
    const kept = keep.map((words) => lines.slice(1).filter((line) => bare(line).includes(words)));
    if (kept.some((found) => found.length !== 1)) return refused;
    sections[at] = [lines[0], '', ...kept.flat(), '', ''].join('\n');
  }
  const index = only(INDEX_HEADING);
  if (index < 0) return refused;
  sections[index] = sections[index].split('\n').filter((line) => !INDEX_LINE.test(line)).join('\n');
  // CC24 C2: the closed list of lines (a line not found exactly once under its heading: nothing is cut at all, as for a heading)
  for (const { heading, line, points } of GENERAL_WRITER_CUTS) {
    const at = only(heading);
    if (at < 0) return refused;
    const lines = sections[at].split('\n');
    const found = lines.flatMap((text, i) => (i > 0 && bare(text).includes(line) ? [i] : []));
    if (found.length !== 1) return refused;
    let end = found[0] + 1;
    if (points) while (end < lines.length && /^[ \t]+\S/u.test(lines[end])) end += 1;
    if (end < lines.length && !lines[end].trim()) end += 1; // (the empty line under it goes with it)
    lines.splice(found[0], end - found[0]);
    sections[at] = lines.join('\n');
  }
  return { text: brief + sections.filter((_, i) => !out.has(i)).join(''), replaced: true, dropped: out.size };
}

/**
 * The blocks of the general frame (lib/general-frame.js generalizeSystemBlocks: the source line and the depth instruction already
 * the general ones) with the prompt itself cut to what a worldly answer needs. Every block after the first is kept as it is.
 */
export function generalWriterBlocks(blocks, { noFork = false } = {}) {
  if (!Array.isArray(blocks) || !blocks.length || !blocks[0] || typeof blocks[0].text !== 'string') return { blocks, replaced: false };
  const first = generalWriterText(blocks[0].text, { noFork });
  return first.replaced ? { blocks: [{ ...blocks[0], text: first.text }, ...blocks.slice(1)], replaced: true } : { blocks, replaced: false };
}
