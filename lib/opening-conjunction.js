// lib/opening-conjunction.js -- A DELIVERED ANSWER NEVER OPENS ON A «و» LEFT BEHIND BY A REMOVED UNIT (order EZIK-COMPREHENSIVE-ORDER-2026-10-02, 3.4h).
//
// THE OWNER'S PREVIEW OF 2 OCT, ANSWER 9, opened «والجمهور يرون أن الحديث على ظاهره وعمومه…» as if its beginning had fallen. MEASURED on the real handler:
// (1) a first unit held by the before-writing holder and the next kept as the opening, and (2) a first sentence lifted by the finalizer's takhrij lock («روى البخاري
// أن النبي ﷺ قال: …» -> «ومعناه أن …»): either way the answer begins on the conjunction of a sentence the reader never saw. The seats already take a welded «ف»
// off the head of the answer (OPENING_FA_RE in lib/bw2-units.js); this is the same act for «و», and it adds NO line for the reader (the owner, 25 Sep: no lines
// in place of lifted sentences) -- the one letter goes and the rest of the sentence stands exactly as written.
//
// WHEN IT STRIPS. ONLY WHEN THE HEAD OF THE ANSWER WAS REMOVED (`afterRemoval`: a unit held before the first release, a first sentence lifted by the lock). An answer that
// nothing was taken out of is returned byte for byte, as every other stage of the finalizer returns it (its guards pin that), even if it opens on a «و».
// Given a removed head, a leading «و» is a conjunction, and goes, when what follows it is
//   (a) the article: «والجمهور», «والمالكية», «واليوم» -- except the few words that ARE words beginning «وال» (والد، والدة، والدان، والدين، والدي، والي: «والدين» may be
//       «and the religion» or «the parents», so it stays: doubt is not a strip);
//   (b) a closed list of function words and demonstratives: «وقد», «وهذا», «وكذلك», «ولهذا», «ومعناه», «ومن», «وإن» ...;
//   (c) any other word, but never a root that begins with «و» (وقت، وجه، وجب، وجد، ورد، وضع، وصل، وصف، وقع، وعد، وزن، وسط، وقف، ولد، وطن، وجود، وسيلة، وهب، وضوء ...),
//       which a bare strip would break.
// Only the first token of the text is read; a heading, a card tag or anything that is not a plain word first is left alone. Pure: no I/O.

const DIAC = '\\u064B-\\u0652\\u0670';
const FIRST_TOKEN_RE = new RegExp('^(\\s*)\\u0648([' + DIAC + ']?)([\\u0621-\\u064A\\u0671' + DIAC + '\\u0640]+)', 'u');
const FOLD_RE = new RegExp('[' + DIAC + '\\u0640]', 'gu');
const fold = (s) => s.replace(FOLD_RE, '').replace(/[أإآٱ]/gu, 'ا').replace(/ى/gu, 'ي');

// «والد/والدة/والدان/والدين/والدي/والدك/والدها/والي»: words of their own (and «والدين» is ambiguous): not a conjunction + article
const WORDS_WITH_WAW_AL = /^ال(?:د(?:ة|ان|ين|ي|ك|ها|هم|هما|يه|يها)?|ي|يه)$/u;
const FUNCTION_WORDS = new Set(['قد', 'لقد', 'كذلك', 'اما', 'لهذا', 'لذلك', 'هو', 'هي', 'هذا', 'هذه', 'ذلك', 'تلك', 'من', 'ان', 'لا', 'ما', 'كل', 'بعض',
  'هناك', 'ثم', 'لكن', 'فيه', 'فيها', 'به', 'بها', 'له', 'لها', 'عليه', 'عليها', 'عند', 'بعد', 'قبل', 'اذا', 'لو', 'كما', 'يجوز', 'يجب', 'معناه', 'معناها']);
const WAW_ROOTS = new Set(['وقت', 'وجه', 'وجب', 'وجد', 'ورد', 'وضع', 'وصل', 'وصف', 'وقع', 'وعد', 'وزن', 'وسط', 'وقف', 'ولد', 'وطن', 'وجود', 'وسيله', 'وهب',
  'وضوء', 'وجوه', 'وجبه', 'وصيه', 'وفاه', 'وعظ', 'وعي', 'وحد', 'وحي', 'وفد', 'وفق', 'وقار', 'وقاء', 'وسع', 'وسوسه', 'وثيقه', 'وثن', 'وصول', 'وقوف', 'وقوع',
  'وجهه', 'وعيد', 'وعده', 'وراثه', 'وراء', 'وسائل', 'وظيفه', 'وظائف', 'وطء', 'وكاله', 'وكيل', 'ولاء', 'ولايه', 'ولي', 'ولده', 'ولدان', 'وليمه', 'ويل']);

/**
 * @param {string} text
 * @param {{afterRemoval?: boolean}} [opts]  the head of the answer was removed (a held unit, a lifted sentence)
 * @returns {{text:string, stripped:boolean}}
 */
const OPENING_DIACRITICS = '[\\u064b-\\u065f\\u0670]*';
const openingWordPattern = (hex) => Array.from(String.fromCodePoint(...hex.split(' ').map((part) => parseInt(part, 16))))
  .map((letter) => letter + OPENING_DIACRITICS).join('');
const openingShaddaWordPattern = (hex) => {
  const letters = String.fromCodePoint(...hex.split(' ').map((part) => parseInt(part, 16)));
  const chars = Array.from(letters);
  const last = chars.pop();
  return chars.map((letter) => letter + OPENING_DIACRITICS).join('')
    + last + '[\\u064b-\\u0650\\u0652-\\u065f\\u0670]*\\u0651' + OPENING_DIACRITICS;
};
const openingPhrasePattern = (words) => words.map(openingWordPattern).join('\\s+');
const openingReplacementRules = [
  { pattern: openingShaddaWordPattern('648 644 643 646'), value: String.fromCodePoint(0x625, 0x646, 0x651) },
  { pattern: openingShaddaWordPattern('644 643 646'), value: String.fromCodePoint(0x625, 0x646, 0x651) },
  { pattern: openingWordPattern('648 644 643 646 647'), value: String.fromCodePoint(0x625, 0x646, 0x647) },
  { pattern: openingWordPattern('644 643 646 647'), value: String.fromCodePoint(0x625, 0x646, 0x647) },
  { pattern: openingWordPattern('648 644 643 646 647 627'), value: String.fromCodePoint(0x625, 0x646, 0x647, 0x627) },
  { pattern: openingWordPattern('644 643 646 647 627'), value: String.fromCodePoint(0x625, 0x646, 0x647, 0x627) },
  { pattern: openingWordPattern('648 644 643 646 647 645'), value: String.fromCodePoint(0x625, 0x646, 0x647, 0x645) },
  { pattern: openingWordPattern('644 643 646 647 645'), value: String.fromCodePoint(0x625, 0x646, 0x647, 0x645) },
];
const openingRemovalPhrases = [
  ['644 643 646'], ['648 644 643 646'], ['628 644'], ['648 628 644'],
  ['625 644 627', '623 646'], ['625 644 627', '623 646'],
  ['627 644 627', '627 646'],
  ['63a 64a 631', '623 646'], ['63a 64a 631', '623 646'],
  ['648 645 639', '630 644 643'], ['645 639', '630 644 643'],
  ['648 644 630 644 643'], ['644 630 644 643'],
  ['648 644 647 630 627'], ['644 647 630 627'],
  ['648 639 644 64a 647'], ['641 639 644 64a 647'],
];
const OPENING_CONNECTIVE_END = '(?=$|\\s|[\\u060c\\u061b.,:!?\\u061f])';
const OPENING_CONNECTIVE_AFTER = '(?:\\s+|[\\u060c\\u061b.,:!?\\u061f]+\\s*|$)';
// B4 P3-26: whole first words only, and only immediately after a sentence was removed.
const POST_REMOVAL_OPENING_WORDS = new Set([
  '\u0648\u0645\u0627', '\u0648\u0645\u0646', '\u0648\u0647\u0648', '\u0648\u0647\u064a',
  '\u0648\u0647\u0630\u0627', '\u0648\u0647\u0630\u0647', '\u0648\u0630\u0644\u0643', '\u0648\u062a\u0644\u0643',
  '\u0648\u0642\u062f', '\u0648\u0644\u0642\u062f', '\u0648\u0625\u0646', '\u0648\u0623\u0646', '\u0648\u0625\u0630\u0627',
  '\u0648\u0644\u0627', '\u0648\u0644\u0645', '\u0648\u0644\u0646', '\u0648\u0641\u064a', '\u0648\u0639\u0644\u0649',
  '\u0648\u0639\u0646', '\u0648\u0625\u0644\u0649', '\u0648\u0623\u0645\u0627', '\u0648\u0625\u0646\u0645\u0627',
  '\u0641\u0645\u0627', '\u0641\u0645\u0646', '\u0641\u0647\u0648', '\u0641\u0647\u064a',
  '\u0641\u0647\u0630\u0627', '\u0641\u0647\u0630\u0647', '\u0641\u0630\u0644\u0643', '\u0641\u062a\u0644\u0643',
  '\u0641\u0644\u0642\u062f', '\u0641\u0625\u0646', '\u0641\u0625\u0630\u0627', '\u0641\u0644\u0627', '\u0641\u0644\u0646',
  '\u0641\u0641\u064a', '\u0641\u0639\u0644\u0649', '\u0641\u0639\u0646', '\u0641\u0625\u0644\u0649',
  '\u0641\u0623\u0645\u0627', '\u0641\u0625\u0646\u0645\u0627',
]);

/** Remove an opening connective that lost the sentence it depended on. */
export function cleanDanglingOpeningConnective(text, { afterRemoval = false } = {}) {
  const value = String(text == null ? '' : text);
  const leading = /^\s*/u.exec(value)[0];
  let body = value.slice(leading.length);
  if (afterRemoval === true) {
    const first = /^([\p{L}\p{M}\u0640]+)(?=$|\s|[\u060c\u061b.,:!?\u061f])/u.exec(body);
    const whole = first && first[1].replace(/[\u064b-\u065f\u0670\u0640]/gu, '');
    if (POST_REMOVAL_OPENING_WORDS.has(whole)) {
      const word = first[1].replace(/^[\u0648\u0641][\u064b-\u065f\u0670\u0640]*/u, '');
      return leading + word + body.slice(first[0].length);
    }
  }
  for (const rule of openingReplacementRules) {
    const match = new RegExp('^' + rule.pattern + OPENING_CONNECTIVE_END, 'u').exec(body);
    if (match) return leading + rule.value + body.slice(match[0].length);
  }
  for (const phrase of openingRemovalPhrases) {
    const pattern = openingPhrasePattern(phrase);
    const match = new RegExp('^' + pattern + OPENING_CONNECTIVE_AFTER, 'u').exec(body);
    if (match) return leading + body.slice(match[0].length);
  }
  return value;
}

export function stripOpeningConjunction(text, opts = {}) {
  const value = String(text == null ? '' : text);
  const m = FIRST_TOKEN_RE.exec(value);
  if (!m) return { text: value, stripped: false };
  const token = m[3];
  const bare = fold(token);
  const whole = 'و' + bare;
  if (opts.afterRemoval !== true) return { text: value, stripped: false };
  let strip = false;
  if (/^ال/u.test(bare)) strip = bare.length >= 4 && !WORDS_WITH_WAW_AL.test(bare); // an article-led word is (a)'s alone: when (a) declines it, nothing else strips it
  else if (FUNCTION_WORDS.has(bare)) strip = true;
  else if (bare.length >= 3 && !WAW_ROOTS.has(whole) && !/^و/u.test(bare)) strip = true;
  if (!strip) return { text: value, stripped: false };
  // the «و» goes with the vowel mark it carried; the word after it is untouched
  return { text: m[1] + token + value.slice(m[0].length), stripped: true };
}

// FIX5D F-D3 (DIAG5 D3, preview Q6, 2026-11-09): THE FIRST RELEASED SENTENCE AFTER A HOLD DOES NOT KEEP A DANGLING "ALSO".
// MEASURED (DIAG5 H3, S1): the view and its evidence held, the one surviving sentence went out as "Ibn Baz ALSO issued that ..." with
// nothing before it to be "also" to. Only when the head of the answer was removed (`afterRemoval`), the word ايضا (any hamza or
// tanween spelling) or كذلك standing as the SECOND or THIRD word of the text, after plain words only (a name, a name + verb),
// goes with the space after it; as the FIRST word only when stripOpeningConjunction has just taken the conjunction off it
// (`wawStripped`: "wa-kadhalik afta ..." -> "afta ..."). A word followed by punctuation, a token that is not a plain word before it
// (a heading, a tag, a sentence end), the fourth word or later: unchanged. Nothing removed before it: byte for byte. Pure: no I/O.
const POST_REMOVAL_ALSO_WORDS = new Set(['ايضا', 'كذلك']);
const PLAIN_WORD_RE = /^[\p{L}\p{M}\u0640]+$/u;
/**
 * @param {string} text
 * @param {{afterRemoval?: boolean, wawStripped?: boolean}} [opts]
 * @returns {{text:string, stripped:boolean}}
 */
export function stripDanglingAlso(text, { afterRemoval = false, wawStripped = false } = {}) {
  const value = String(text == null ? '' : text);
  if (afterRemoval !== true) return { text: value, stripped: false };
  const words = /[^\s]+/gu;
  for (let i = 0; i < 3; i += 1) {
    const m = words.exec(value);
    if (!m) break;
    const before = value.slice(0, m.index);
    if (i === 0 && before.trim() !== '') break;
    if (/\n/u.test(before.trimStart())) break;
    if (!PLAIN_WORD_RE.test(m[0])) break;
    if ((i > 0 || wawStripped === true) && POST_REMOVAL_ALSO_WORDS.has(fold(m[0]))) {
      const space = /^[ \t]+/u.exec(value.slice(m.index + m[0].length));
      if (!space) break;
      return { text: before + value.slice(m.index + m[0].length + space[0].length), stripped: true };
    }
  }
  return { text: value, stripped: false };
}

// CC33 O (2026-12-23): ONE RULE AT EVERY HEAD, AND THE WELDED FA OF A WORD NO LIST HOLDS.
// MEASURED on 45916fb8 (CC33-evidence/O0a-OLDER-ROAD-45916fb8.txt, O0b-GATHER-ROAD-45916fb8.txt; LIVE18 messages 3 and 10): a reader's first words
// were joined by a welded fa to a sentence he never saw. (1) On the gather road the first unit under a part's heading was held and the next went
// out with its letter: the seat that takes a conjunction off acts only where nothing at all has gone out, and the heading had. (2) On the older
// road a first line was removed as a statement with no source and the next line opened the reply with its letter: the seat is handed the next
// line and holds a closed list of whole words, and the word was not in it (and where the removed statement was a line of its own, what the seat
// returned was not kept).
// A HEAD is the first prose the reader sees: at the start of the reply, and first under a heading. Where what stood before it was held or
// removed, the seats that take a welded conjunction off act there as they act at the start of the reply; where nothing was removed the head is
// byte for byte.
// O2 -- stripWeldedFa: at such a head, a first word that begins with fa loses that letter only where THE REST OF THE WORD STANDS AS A WORD OF ITS
// OWN in the reader's message or elsewhere in the same reply (`lexiconOf`: those texts; the head's own later words are added here). No list of
// words or of roots is read: the turn's own words are the lexicon. DOUBT IS NOT A STRIP: a rest of one letter, a rest that stands nowhere, or a
// word that itself stands, with its fa, as a word of the message or of the reply (the reader asked of that very word) is left as it is.
const FA_FIRST_TOKEN_RE = new RegExp('^(\\s*)\\u0641([' + DIAC + ']?)([\\u0621-\\u064A\\u0671' + DIAC + '\\u0640]+)(?=$|\\s|[\\u060c\\u061b.,:!?\\u061f])', 'u');
const LEXICON_WORD_RE = new RegExp('[\\u0621-\\u064A\\u0671' + DIAC + '\\u0640]+', 'gu');
/** The words of these texts as a set, folded as this file folds a word (no marks, one alef, one ya); a tag's own letters are no words. */
export function headLexicon(...texts) {
  const words = new Set();
  for (const text of texts) for (const word of String(text == null ? '' : text).replace(/<[^>]*>/gu, ' ').match(LEXICON_WORD_RE) || []) words.add(fold(word));
  return words;
}
/**
 * @param {string} text  a head: the first prose the reader sees
 * @param {{afterRemoval?: boolean, lexiconOf?: string[]}} [opts]  what stood before the head was held or removed; the reader's message and the reply's other text
 * @returns {{text:string, stripped:boolean}}
 */
export function stripWeldedFa(text, { afterRemoval = false, lexiconOf = [] } = {}) {
  const value = String(text == null ? '' : text);
  if (afterRemoval !== true) return { text: value, stripped: false };
  const m = FA_FIRST_TOKEN_RE.exec(value);
  if (!m) return { text: value, stripped: false };
  const rest = fold(m[3]);
  if (Array.from(rest).length < 2) return { text: value, stripped: false };
  const lexicon = headLexicon(...(Array.isArray(lexiconOf) ? lexiconOf : [lexiconOf]), value.slice(m[0].length));
  if (!lexicon.has(rest) || lexicon.has('\u0641' + rest)) return { text: value, stripped: false };
  // the fa goes with the vowel mark it carried; the word after it is untouched
  return { text: m[1] + m[3] + value.slice(m[0].length), stripped: true };
}

// O1 -- cleanHeadsAfterRemoval: THE OLDER ROAD'S SEAT. It is handed the reply as its writer wrote it and the reply as the rules that remove left
// it, and it reads the HEADS of what is left: the first line of prose, and the first line of prose under each heading the two hold alike. A head
// whose first letters are the head the writer wrote there is byte for byte (nothing before it was removed). A head that was not the head -- what
// the writer wrote before it under that heading was removed -- is cleaned as the first sentence after a removed one is cleaned today
// (cleanDanglingOpeningConnective, its closed list), then as the head of an answer whose head was removed (stripOpeningConjunction,
// stripDanglingAlso), then by O2. One of them acts, the first that does. A line that opens on a tag or a card is no prose and is passed over; a
// heading the writer's text does not hold letter for letter is left with its section (doubt is not a strip). Pure: no I/O.
const HEAD_HEADING_RE = /^\s*#{1,6}\s+\S/u;
const HEAD_SAME_CHARS = 12;
const headSections = (lines) => {
  const sections = [{ heading: null, head: -1 }];
  lines.forEach((line, at) => {
    if (HEAD_HEADING_RE.test(line)) { sections.push({ heading: line.trim(), head: -1 }); return; }
    const open = sections[sections.length - 1];
    if (open.head < 0 && line.trim() && !/^\s*</u.test(line)) open.head = at;
  });
  return sections;
};
/**
 * @param {string} before  the reply before anything was removed from it
 * @param {string} after   the reply as it stands now
 * @param {{question?: string}} [opts]  the reader's message (O2's lexicon, with the reply's own words)
 * @returns {{text:string, cleaned:number}}
 */
export function cleanHeadsAfterRemoval(before, after, { question = '' } = {}) {
  const was = String(before == null ? '' : before);
  const now = String(after == null ? '' : after);
  if (was === now || !now.trim()) return { text: now, cleaned: 0 };
  const wasLines = was.split('\n');
  const lines = now.split('\n');
  const wasSections = headSections(wasLines);
  let from = 0; let cleaned = 0;
  for (const section of headSections(lines)) {
    // a heading is matched to the writer's own, in order (the text above the first heading is the first section of both)
    const at = section.heading === null ? 0 : wasSections.findIndex((s, i) => i >= Math.max(from, 1) && s.heading === section.heading);
    if (at < 0) continue;
    from = at + 1;
    if (section.head < 0 || wasSections[at].head < 0) continue;
    const head = lines[section.head];
    if (wasLines[wasSections[at].head].trim().slice(0, HEAD_SAME_CHARS) === head.trim().slice(0, HEAD_SAME_CHARS)) continue; // the head the writer wrote: byte for byte
    let next = cleanDanglingOpeningConnective(head, { afterRemoval: true });
    if (next === head) {
      const conj = stripOpeningConjunction(head, { afterRemoval: true });
      next = stripDanglingAlso(conj.text, { afterRemoval: true, wawStripped: conj.stripped }).text;
    }
    if (next === head) next = stripWeldedFa(head, { afterRemoval: true, lexiconOf: [question, lines.filter((_, i) => i !== section.head).join('\n')] }).text;
    if (next !== head) { lines[section.head] = next; cleaned += 1; }
  }
  return cleaned ? { text: lines.join('\n'), cleaned } : { text: now, cleaned: 0 };
}
