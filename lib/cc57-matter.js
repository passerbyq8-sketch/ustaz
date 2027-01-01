// lib/cc57-matter.js -- ORDER CC57 G (2027-01-01): A WORD OPENS A GATE OF THE BRIEF SETTING ONLY WHERE IT SPEAKS OF THE ANSWER ASKED FOR. Pure; it reads no switch (the caller does: lib/cures.js CC57_G_MATTER).
//
// MEASURED (CC57-evidence/G-MEASURE.md). LIVE47 question 1: «رجل طلق زوجته بالثلاث بكلمة واحدة، فهل تقع ثلاثا أم واحدة؟» opened the gate "length" on «بكلمة», a word of the MATTER, and the brief setting showed the whole
// disagreement. It is not one word. Of 1,996 questions on a ruling drawn from the store's own fatwas of the men of the owner's list by a rule written first, the words opened a gate on 302; read one by one, 63 were opened by a
// word of the matter («طعام أهل الكتاب», «الحديث مع خطيبي», «حدث خلاف بينه وبين زوجته», «ما حكم الفِرَق», «بعض الأئمة يطيل») and 90 by a bare address to the one who answers («فضيلة الشيخ، ما حكم ...»).
//
// THE RULE IS THE FRAME THE WORD STANDS IN, never a list of matters:
//   - the question is read clause by clause (its own stops; and a new clause opens where a question opens inside one: «... فهل ...», «... وما ...», «... فما الحكم»);
//   - a quoted text («...», ((...)), ﴿...﴾, "...") is somebody's words, not the reader's request: a word inside it opens nothing;
//   - what follows a word of ruling in its clause («ما حكم ...», «هل يجوز ...») is the thing ruled on: the matter;
//   - a word that stands alone in its clause («... ؟ بالتفصيل») is of the answer;
//   - in a clause that opens on a request to the one who answers («اذكر», «أعطني», «أرجو», «مع بيان») every word is of the answer; so is a word after a verb of telling («هل يمكن أن تشرح لي ...»);
//   - in a clause that opens on a question word («ما», «هل», «من») the thing asked for stands at its head («ما أقوال ...», «ما صحة حديث ...»); where the clause asks whether a thing IS («هل ورد ...», «هل في ... خلاف»)
//     it may stand at its end too;
//   - a clause that neither asks nor requests is the case told, where the question asks something of its own after it; where the question only points back at it («... ما صحته؟») it is what is asked about;
//   - WHERE NONE OF THIS CAN TELL, THE WORD OPENS ITS GATE, as before (the owner, 28 Dec 2026: the gates are not shut).
//   - A QUESTION THE FRAME CANNOT READ (found at Z, on the sealed questions of LIVE18 and LIVE19: «... منو اللي قال هالقول وبأي كتاب؟» shut the gate "book", a word of the answer): a sentence that ends on a
//     question mark in which no clause opens on a word this frame knows and no word of ruling stands, or a clause that opens on a dialect's asking word the frame does not read («منو», «شلون»). Its words open
//     their gates as before, and so does a word of the case told beside it: the frame cannot tell what is asked of that case.
//   - «في أي ...», «وبأي ...»: a preposition before the asking word opens a question like the asking word alone.
// The test only ever SHUTS a gate the words opened; it opens none. Callers: lib/cc55-brief.js briefOpenByWords (its `matter` option).
import { normalizeArabic } from './route-classify.js';

const QUOTED = /«[^«»]*»|\(\([^()]*\)\)|﴿[^﴿﴾]*﴾|“[^“”]*”|"[^"\n]*"/gu;
const STOPS = /([.؟?!،؛:\n]+)/u; // (captured: a sentence knows whether it ended on a question mark)
const SENTENCE_END = /[.؟?!\n]/u; const QUESTION_MARK = /[؟?]/u;
const QUOTE_TOKEN = 'qqq'; // (what stands for a quoted text: a word of no language the patterns know)
const set = (words) => new Set(words.split(/\s+/u).filter(Boolean).map((w) => normalizeArabic(w)));
// a question word at the head of a clause
const ASK = set('ما ماذا ماهو ماهي من متى اين كيف كم لماذا اي وش ايش شنو شو ليش وين هل');
// a dialect's asking word this frame does NOT read («منو ...؟», «شلون ...؟», «ليه ...؟»): it opens a clause wherever it stands, and that clause is a question the frame cannot read
const UNREAD_ASK = set('منو منهو مين شلون ليه');
// a request to the one who answers, at the head of a clause
const REQUEST = set('اذكر اذكروا اذكري هات هاتوا اعطني اعطيني عطني عطيني اريد ابي ابغى ابغي ودي بودي اود احتاج اطلب ارجو نرجو الرجاء رجاء نامل امل بين بينوا وضح وضحوا اشرح اشرحوا فسر فسروا انقل قارن اجمع خرج لخص عرف عدد افيدونا افتونا افتوني اخبرني اخبروني علمني حدثني قل قولوا مع يسال اسال سوالي السوال نسال');
// a verb of telling said to the one who answers, anywhere before the word («هل يمكن أن تشرح لي ...», «نرجو أن تبينوا ...»)
const SAYS = set('تشرح تشرحوا تبين تبينوا توضح توضحوا تذكر تذكروا تفسر تفسروا تعطيني تعطينا تخبرني تخبرونا تفيدني تفيدونا تنقل تعرف تدلني تدلونا بيان توضيح');
// a word of ruling: what follows it in its clause is what is ruled on (the product's own list of them, lib/cc55-brief.js RULING, and «يشرع», «يباح», «يكره», «يحل»)
const RULING = set('حكم الحكم ماحكم حكمه حكمها احكام يجوز تجوز جايز جايزه حلال حرام يحرم تحرم محرم يصح تصح يجب تجب يلزم تلزم يلزمني واجب يشرع تشرع يباح يكره يحل تحل');
// words of no weight: they do not count where the head of a clause is counted
const LIGHT = set('لي لنا له لها لهم لك لكم منك منكم من في عن على الى هذا هذه ذلك تلك هولاء كل بعض جميع اي اهم ابرز اشهر اصح شيء شيءا شييا ان انه انها قد هو هي هم لو سمحت فضلك يا ايضا لكن ثم او ام و');
const PREPOSITION = set('من في عن على الى');
// «في أي ...», «على ماذا ...», «بأي ...», «لأي ...», «بماذا ...»: a preposition before the asking word
const ASK_AFTER = set('في عن على الى'); const ASK_JOINED = set('باي لاي بماذا');
// «كيف ...», «لماذا ...», «متى ...»: what is asked is a manner, a reason, a time -- the noun after the verb is the matter («كيف أحفظ الأحاديث»)
const ASK_HOW = set('كيف لماذا متى اين كم ليش وين');
// «هل هناك ...», «هل ورد ...», «هل في ...»: a clause that asks whether a thing is
const BEING = set('هناك يوجد توجد ورد وردت ثبت ثبتت صح جاء جاءت ثمه فيه');
const BEING_AT = set('في على من عند لدى'); // («هل في ... خلاف»)
// «... فيه خلاف», «... فيها حديث»: the thing said to be in it
const THERE = set('فيه فيها فيهما عليه عليها');
// what may stand before the opening of a clause
const BEFORE_OPENING = set('يا س شيخ لو سمحت سمحتم فضلا طيب نعم');
// a clause that is only a label («السؤال:», «س:», «السائل يقول:»)
const LABEL = set('السوال سوال سوالي س ج السايل السايله يقول تقول');
const bare = (t) => (t.length > 2 && (t[0] === 'و' || t[0] === 'ف') ? t.slice(1) : t);
const isAsk = (t) => ASK.has(t) || ASK.has(bare(t)); const isRequest = (t) => REQUEST.has(t) || REQUEST.has(bare(t));
export const isRulingWord = (t) => RULING.has(t) || RULING.has(bare(t));
const weighs = (w) => !LIGHT.has(w) && w !== QUOTE_TOKEN;
// «مع بيان ...», «مع ذكر ...», «مع الدليل»: a request that continues the question
const TELLING = set('بيان ذكر ايراد توضيح رجاء شرح تفصيل التفصيل الدليل الادله التدليل التمثيل التعليل');

/**
 * The reader's question as its clauses: [{ words: [...], text }] -- each clause folded as the gates fold it (lib/route-classify.js normalizeArabic), its quoted texts taken out, and cut again where a question opens inside it.
 */
export function clausesOf(raw) {
  const out = []; let sentence = [];
  // a sentence is closed: was it a question the frame cannot read? (it ended on a question mark; none of its clauses opens on a word the frame knows; no word of ruling stands in it)
  const close = (asked) => {
    const kept = sentence.filter((w) => w.length && !w.every((x) => LABEL.has(x) || LIGHT.has(x))); sentence = [];
    const unread = asked && kept.every((w) => openingOf(w).kind === '' && !w.some(isRulingWord));
    for (const words of kept) out.push({ words, text: words.join(' '), ...(unread || UNREAD_ASK.has(bare(words[0])) ? { unread: true } : {}) });
  };
  const pieces = String(raw || '').replace(QUOTED, ' ' + QUOTE_TOKEN + ' ').split(STOPS);
  for (let p = 0; p < pieces.length; p += 2) {
    const words = normalizeArabic(pieces[p]).split(' ').filter(Boolean); const stop = pieces[p + 1] || '';
    if (!words.length) { if (SENTENCE_END.test(stop)) close(QUESTION_MARK.test(stop)); continue; }
    let from = 0;
    for (let i = 1; i < words.length; i += 1) {
      const w = words[i]; const b = bare(w); const joined = w !== b;
      // a question that opens inside the clause: «هل», «ماذا», «لماذا» (with or without «و»/«ف»); «وما», «فما»; «ما حكم», «ما هو»; a joined request («واذكر», «وبين»); «مع» before a word of telling
      const opens = b === 'هل' || b === 'ماذا' || b === 'لماذا' || b === 'ماحكم' || (joined && (b === 'ما' || (REQUEST.has(b) && b !== 'مع')))
        || (w === 'ما' && i + 1 < words.length && (isRulingWord(words[i + 1]) || words[i + 1] === 'هو' || words[i + 1] === 'هي'))
        || (b === 'مع' && i + 1 < words.length && TELLING.has(words[i + 1]))
        || UNREAD_ASK.has(b)
        || (joined && (ASK_JOINED.has(b) || (ASK_AFTER.has(b) && (words[i + 1] === 'اي' || words[i + 1] === 'ماذا')))); // («... وبأي كتاب», «... وفي أي كتاب»)
      if (opens) { sentence.push(words.slice(from, i)); from = i; }
    }
    sentence.push(words.slice(from));
    if (SENTENCE_END.test(stop)) close(QUESTION_MARK.test(stop));
  }
  close(false);
  return out;
}

/** How many words the asking takes at `i`: «ما», «هل» (1); «بأي», «لأي», «بماذا» (1); «في أي», «على ماذا» (2); 0: none. */
function askingAt(words, i) {
  const w = words[i]; if (w === undefined) return 0; if (isAsk(w)) return 1;
  const b = bare(w); if (ASK_JOINED.has(w) || ASK_JOINED.has(b)) return 1;
  return (ASK_AFTER.has(w) || ASK_AFTER.has(b)) && (words[i + 1] === 'اي' || words[i + 1] === 'ماذا') ? 2 : 0;
}

/** How a clause opens: { kind: 'request' | 'ask' | '', end, being } -- `end`: the index of the first word after the opening; `being`: it asks whether a thing is. */
function openingOf(words) {
  for (let i = 0; i < words.length && i < 4; i += 1) {
    const w = words[i];
    if (isRequest(w)) return { kind: 'request', end: i + 1, being: false };
    const asking = askingAt(words, i);
    if (asking > 0) {
      const next = words[i + asking];
      const is = BEING.has(next); const at = asking === 1 && bare(w) === 'هل' && next !== undefined && (BEING_AT.has(next) || (next.length > 3 && next[0] === 'ل'));
      return { kind: 'ask', end: i + asking + (is ? 1 : 0), being: is || at, how: ASK_HOW.has(bare(w)) };
    }
    if (!BEFORE_OPENING.has(w) && w !== QUOTE_TOKEN) break;
  }
  return { kind: '', end: 0, being: false };
}

/**
 * Is the word at `at` (an index in clause `c` of `clauses`, `len` words long) a word of the answer asked for, or of the matter? -> 'answer' | 'matter' | 'unknown'.
 * `led`: the gate's own words of leading («عند», «حسب»: "according to ..."), which make the word after them a word of the answer wherever it stands.
 */
export function wordOf(clauses, c, at, len = 1, { led = null } = {}) {
  const words = clauses[c].words; const before = at > 0 ? words[at - 1] : undefined;
  if (before !== undefined && ((led && led.has(before)) || THERE.has(before))) return 'answer';
  if (words.some((w, i) => i < at && isRulingWord(w))) return 'matter'; // the thing ruled on
  const rest = words.filter((w, i) => (i < at || i >= at + len) && weighs(w) && !isAsk(w));
  if (rest.length === 0 || (rest.length === 1 && at === 0)) return 'answer'; // it stands alone in its clause
  const open = openingOf(words);
  if (open.kind === 'request' || words.some((w, i) => i < at && SAYS.has(bare(w)))) return 'answer';
  if (open.kind === 'ask') {
    let weight = 0; let preposition = false;
    for (let i = open.end; i < at; i += 1) { if (PREPOSITION.has(words[i])) preposition = true; if (weighs(words[i])) weight += 1; }
    if (weight === 0 || (weight === 1 && !preposition && !open.how)) return 'answer'; // the head of the clause
    // «هل في ... خلاف», «هل ورد في ... حديث صحيح»: the thing asked whether it is, at the clause's end -- a bare noun no preposition governs («من غير الكتاب والسنة» and «على خلاف القياس» are not)
    if (open.being && !/^(?:ال|بال|لل|وال)/u.test(words[at]) && !PREPOSITION.has(before) && before !== 'غير') { let after = 0; for (let i = at + len; i < words.length; i += 1) if (weighs(words[i])) after += 1; if (after <= 1) return 'answer'; }
    return 'matter';
  }
  // a question the frame cannot read: the word opens its gate, as before
  if (clauses[c].unread === true) return 'unknown';
  // a clause that neither asks nor requests: the case told, where a question of its own follows
  const asking = clauses.filter((x, i) => i !== c && (openingOf(x.words).kind !== '' || x.words.some(isRulingWord)));
  if (!asking.length) return 'unknown';
  if (clauses.some((x, i) => i !== c && x.unread === true)) return 'unknown'; // (what is asked of the case told cannot be read)
  const pointsBack = asking.every((x) => !x.words.some(isRulingWord) && x.words.filter((w) => weighs(w) && !isAsk(w)).length <= 2);
  return pointsBack ? 'unknown' : 'matter';
}

/**
 * Does `pattern` (one of the gates' own, with its word bounds) speak of the answer in this question? `tested`: the pattern of its bare words (global), each find of which is read by its frame;
 * what `pattern` finds beside them (its framed forms: «ما الفرق», «قول العلماء») speaks as before. -> true: the gate opens.
 * `led`: words that make the find after them a word of the answer; `alsoLed`: more of them, for a find of the form `ledWord` alone.
 */
export function speaksOfAnswer(clauses, pattern, tested, { led = null, ledWord = null, alsoLed = null } = {}) {
  for (let c = 0; c < clauses.length; c += 1) {
    let text = clauses[c].text; const finds = [];
    tested.lastIndex = 0; let m;
    while ((m = tested.exec(text)) !== null) { const lead = m[0].length - m[0].trimStart().length; finds.push({ from: m.index + lead, to: m.index + m[0].length, word: m[0].trim() }); tested.lastIndex = Math.max(m.index + m[0].length, m.index + 1); }
    for (const f of finds) {
      const at = text.slice(0, f.from).split(' ').filter(Boolean).length; const len = f.word.split(' ').length;
      const leading = ledWord && alsoLed && ledWord.test(f.word) ? new Set([...(led || []), ...alsoLed]) : led;
      if (wordOf(clauses, c, at, len, { led: leading }) !== 'matter') return true;
    }
    // the finds that are the matter are taken out; what the whole pattern still finds is one of its framed forms
    for (const f of finds.reverse()) text = text.slice(0, f.from) + QUOTE_TOKEN + text.slice(f.to);
    if (pattern.test(text)) return true;
  }
  return false;
}

// -- AN ADDRESS IS NOT A MAN ASKED FOR. «فضيلة الشيخ، ما حكم ...», «شيخنا الفاضل .. هل يجوز ...»: the reader speaks TO the one who answers. A title names a man only where a name follows it. --
const TITLES = set('الشيخ شيخنا فضيله سماحه معالي العلامه الدكتور الداعيه المفتي الحافظ المحدث الفقيه الوالد');
const HONOURS = set('الفاضل الكريم الغالي الجليل المحترم العزيز الحبيب المبارك الموقر');
// what may follow an address: a word of prayer for him, or the reader going on to speak
const AFTER = set('حفظكم حفظك حفظه يحفظكم يحفظك وفقكم وفقك وفقه رعاكم رعاك رعاه سلمكم سلمك بارك جزاكم جزاك احسن اثابكم اثابك يرحمكم عفا غفر السلام سلام تقول يقول تذكر يذكر تسال يسال اسال حيث اذا عرفنا');
/** The clauses with every bare address taken out: a run of titles (with «يا» before it) after which no name stands. */
export function withoutAddress(clauses) {
  return clauses.map(({ words, unread }) => {
    const keep = [];
    for (let i = 0; i < words.length; i += 1) {
      if (!TITLES.has(words[i])) { keep.push(words[i]); continue; }
      let j = i; while (j < words.length && (TITLES.has(words[j]) || HONOURS.has(words[j]))) j += 1;
      const next = words[j];
      const address = next === undefined || LIGHT.has(next) || isAsk(next) || isRequest(next) || isRulingWord(next) || AFTER.has(next) || AFTER.has(bare(next)) || next === QUOTE_TOKEN;
      if (!address) { for (let k = i; k < j; k += 1) keep.push(words[k]); i = j - 1; continue; }
      if (keep.length && keep[keep.length - 1] === 'يا') keep.pop();
      i = j - 1;
    }
    return { words: keep, text: keep.join(' '), ...(unread === true ? { unread: true } : {}) };
  }).filter((x) => x.words.length);
}
