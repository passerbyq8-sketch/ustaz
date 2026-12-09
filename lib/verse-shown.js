// lib/verse-shown.js -- ORDER CC7 (2026-12-09), cure F1: A VERSE IS SHOWN ONCE IN AN ANSWER, AND ITS CARD NEVER STANDS INSIDE A
// SENTENCE (BRAIND2_F1, lib/bw2-narration-context.js ruleF1On; default on, off: the tree before it).
//
// MEASURED (D\PROGRESS-CC7.txt, "CC7-F1 cause"): the researcher's writers put a verse's [[n]] mark in the middle of its sentence
// (73 of 112 marks over the 50 captures with researcher telemetry; 30 of 40 in first drafts) and lib/researcher/paragraphs.js
// wrote the card at the mark's very place, so the reader saw the sentence cut in two around the card; it wrote a card for every
// mark of a verse, so one verse came two and four times (replays R4-Q17, R5-SIB-FINANCE, R5-SIB-MEDICAL; witness answer 6). The
// brief writer quoted in its own sentences the words of a verse the stored fatwa above had already quoted, or quoted the whole
// verse while the answer also showed the verse's card (witness answer 4: the excerpt, the writer's sentence and the card).
// The two numbers below are read from the gaps of the measures over 274 brief answers (bench H0 252 + 22 brief replays), not chosen:
//   F1_SAME_WORDS  -- two places quoting one verse share 3 to 6 consecutive words 363 times (a bearing phrase named again), 7 words
//                     once, 8 or more 16 times (the long re-quotations): "the same words again" is 8 consecutive words or more;
//   F1_WHOLE_SHARE -- quotations by share of their verse cluster up to 0.52 (halves), none lies between 0.52 and 0.60, the next run
//                     0.60-0.87 and 1.00: "the whole verse" is two thirds of its words or more.
// A QUOTATION is a run of a verse's words (lib/frozen-text.js quranRunsIn, runs of one verse joined when only spaces and punctuation
// stand between them) with a colon or an opening quote mark right before it, or that recites its verse from the verse's first word
// ("for His saying, the Exalted, And do not argue with the People of the Book..." with no colon: a writer's sentence of its own does not
// begin where the verse begins and go on in its words) --
// the form of a quotation, not a list of the writer's words. Any other run is the writer's own sentence built of the verse's words
// ("so it is not permitted to argue with the People of the Book except in the best way"): it is never cut.
import { quranRunsIn, quranVerseWords, AR_WORD_RE, MIN_WORDS } from './frozen-text.js';
import { normalizeArabic } from './route-classify.js';
import { SURAH_AR } from './lang/surah-names.js';

export const F1_SAME_WORDS = 8;
export const F1_WHOLE_SHARE = 2 / 3;

const LETTER_RE = /[\p{L}\p{N}]/u;
// a colon, or a quote mark or bracket (writers set the mirrored forms too), right before a run: the run is a quotation
const MARK_BEFORE_RE = /[:()\u00ab\u00bb"\u201c\u201d\ufd3e\ufd3f{}]\s*$/u;
const QUOTE_BEFORE_RE = /[()\u00ab\u00bb"\u201c\u201d\ufd3e\ufd3f{}]\s*$/u;
const QUOTE_AFTER_RE = /^[\s.,;!?\u060c\u061b\u061f]{0,3}[()\u00ab\u00bb"\u201c\u201d\ufd3e\ufd3f{}]/u;
const TERMINATORS = new Set(['.', '!', '?', '\u061f']);
// the writer's own reference right after a quotation: "[...: n]" or "(...: n)"
const OWN_REFERENCE_RE = /^\s*(?:\[[^\]\n]{1,40}?\d+\s*\]|\([^()\n]{1,40}?[:\s]\s*\d+\s*\))/u;
// "the verse", before a reference that stands as its sentence's subject
const THE_VERSE = '\u0627\u0644\u0622\u064a\u0629';

/** "[<surah>: <ayah>]" -- what a verse already shown gets in place of a second card or a second quotation; '' for an unknown key. */
export function verseReference(key) {
  const [s, a] = String(key || '').split(':').map(Number);
  const name = Number.isInteger(s) && s >= 1 && s <= 114 ? SURAH_AR[s - 1] : '';
  return name && Number.isInteger(a) && a > 0 ? '[' + name + ': ' + a + ']' : '';
}

/** The verse runs of a text, joined per verse: [{ start, end, refs, words, marked }] in the order they stand. */
export function verseQuotations(text) {
  const s = String(text == null ? '' : text);
  let runs;
  try { runs = quranRunsIn(s); } catch { return []; }
  const spans = [];
  for (const run of runs) {
    const words = String(run.phrase || '').split(' ').filter(Boolean);
    const last = spans[spans.length - 1];
    if (last && !LETTER_RE.test(s.slice(last.end, run.start))) {
      const common = last.refs.filter((ref) => (run.refs || []).includes(ref));
      if (common.length) { last.end = run.end; last.refs = common; last.words.push(...words); continue; }
    }
    spans.push({ start: run.start, end: run.end, refs: [...(run.refs || [])], words });
  }
  // A run reads words, not stops: "...or the freeing of a slave, so whoever swore" runs on into the writer's own "so whoever" (the
  // verse goes on with the same word).
  // Fewer than MIN_WORDS words after the last stop inside a span are the writer's: the quotation ended at that stop.
  const wordRe = new RegExp(AR_WORD_RE.source, AR_WORD_RE.flags.includes('g') ? AR_WORD_RE.flags : AR_WORD_RE.flags + 'g');
  for (const span of spans) {
    const body = s.slice(span.start, span.end);
    let lastStop = -1;
    for (const m of body.matchAll(/[,;:.!?\u060c\u061b\u061f]/gu)) lastStop = m.index;
    if (lastStop > 0) {
      const tail = (body.slice(lastStop + 1).match(wordRe) || []).length;
      if (tail > 0 && tail < MIN_WORDS && span.words.length - tail >= MIN_WORDS) { span.end = span.start + lastStop; span.words = span.words.slice(0, span.words.length - tail); }
    }
    span.marked = MARK_BEFORE_RE.test(s.slice(Math.max(0, span.start - 12), span.start))
      || span.refs.some((ref) => { const vw = quranVerseWords(ref); return vw.length > 1 && span.words.length > 1 && vw[0] === span.words[0] && vw[1] === span.words[1]; });
  }
  return spans;
}

/** The one verse a span quotes whole (two thirds of its words or more), or '' (none, or two verses alike). */
export function wholeVerseOf(span) {
  const whole = (span?.refs || []).filter((ref) => {
    const n = quranVerseWords(ref).length;
    return n > 0 && span.words.length / n >= F1_WHOLE_SHARE;
  });
  return whole.length === 1 ? whole[0] : '';
}

/** Every F1_SAME_WORDS-word sequence of a text's Arabic words, folded as quranRunsIn folds them. */
export function wordGrams(text, n = F1_SAME_WORDS) {
  const words = [];
  const re = new RegExp(AR_WORD_RE.source, AR_WORD_RE.flags.includes('g') ? AR_WORD_RE.flags : AR_WORD_RE.flags + 'g');
  for (const m of String(text == null ? '' : text).matchAll(re)) { const b = normalizeArabic(m[0]); if (b) words.push(b); }
  const grams = new Set();
  for (let i = 0; i + n <= words.length; i += 1) grams.add(words.slice(i, i + n).join(' '));
  return grams;
}

/** Does the span carry F1_SAME_WORDS consecutive words that stand in `grams` (a text shown above)? */
export function repeatsWords(span, grams) {
  if (!grams || !grams.size) return false;
  for (let i = 0; i + F1_SAME_WORDS <= span.words.length; i += 1) if (grams.has(span.words.slice(i, i + F1_SAME_WORDS).join(' '))) return true;
  return false;
}

/**
 * The text with a quotation cut out. Its quote marks go with it (a full stop inside them stays, after it); a colon before it stays;
 * `replacement` (a reference, or '') stands in its place -- unless the writer's own reference ("[...: n]" or "(...: n)") follows, which then stays
 * alone. With no replacement and nothing but punctuation after it, the text ends on what announced it (the card follows). A reference
 * that would open its sentence while the writer's words go on after it (the verse was the sentence's subject: "<verse> contains three
 * meanings") is named as the verse: "the verse [<surah>: <ayah>] contains three meanings".
 */
export function cutQuotation(text, span, replacement = '') {
  const s = String(text == null ? '' : text);
  let a = span.start;
  let b = span.end;
  let keptStop = '';
  const from = Math.max(0, a - 12);
  const open = QUOTE_BEFORE_RE.exec(s.slice(from, a));
  if (open) {
    a = from + open.index;
    const close = QUOTE_AFTER_RE.exec(s.slice(b));
    if (close) { const stop = [...close[0]].find((ch) => TERMINATORS.has(ch)); if (stop) keptStop = stop; b += close[0].length; }
  }
  const head = s.slice(0, a).replace(/[ \t]+$/u, '');
  let tail = keptStop + s.slice(b).replace(/^[ \t]+/u, '');
  const own = OWN_REFERENCE_RE.test(tail);
  const put = own ? '' : String(replacement || '');
  if (!put && !own && !LETTER_RE.test(tail)) tail = '';
  const opensSentence = !/[^\s.!?\u061f]/u.test(head.split(/[.!?\u061f\n]/u).pop() || '');
  const wordsFollow = LETTER_RE.test((tail.replace(OWN_REFERENCE_RE, '').split(/[.!?\u061f\n]/u)[0] || ''));
  const lead = [(put || own) && opensSentence && wordsFollow ? THE_VERSE : '', put].filter(Boolean).join(' ');
  const glue = tail && !/^[.,;:!?\u060c\u061b\u061f)\]]/u.test(tail) ? ' ' : '';
  return (head + (lead ? ' ' + lead : '') + glue + tail).trim();
}

/**
 * The researcher's paragraph with its verse marks placed. A verse already shown in this answer gets its reference in place of a
 * second card. A mark that ends its paragraph, or stands right after an announcing colon, stays where it is. Any other mark goes
 * (a mark followed by its sentence's full stop too: the card then follows the stop) after its sentence's end -- the first full stop, exclamation or question mark after it outside quotation marks -- or to the end
 * of the paragraph: the card follows the sentence that cites it.
 * verseKeyOf(n) -> "s:a" for a verse item's [[n]], '' otherwise. `shown`: the answer's verses shown so far (it is added to).
 */
export function placeVerseMarks(text, verseKeyOf, shown) {
  const s = String(text == null ? '' : text);
  const marks = [...s.matchAll(/\[\[(\d+)\]\]/gu)];
  const plan = new Map();
  let moved = 0;
  let referenced = 0;
  for (const m of marks) {
    const key = verseKeyOf(Number(m[1]));
    if (!key) continue;
    if (shown.has(key)) { plan.set(m.index, { act: 'ref', mark: m[0], ref: verseReference(key) }); referenced += 1; continue; }
    shown.add(key);
    const after = s.slice(m.index + m[0].length).split('\n')[0].replace(/^(?:\s|\[\[\d+\]\]|[)"'\u00bb\ufd3e\u201d])+/u, '');
    const before = s.slice(0, m.index).split('\n').pop().replace(/(?:\s|\[\[\d+\]\])+$/u, '');
    if (!after.trim() || before.endsWith(':')) { plan.set(m.index, { act: 'keep', mark: m[0] }); continue; }
    // words of its sentence after the mark: the sentence named the verse there ("His saying, the Exalted, [[n]], requires..."), so its reference stays
    // in the mark's place and the sentence still reads whole; a mark right before its sentence's stop leaves nothing behind.
    const restOfSentence = after.split(/[.!?\u061f]/u)[0];
    plan.set(m.index, { act: 'move', mark: m[0], ref: /\p{L}/u.test(restOfSentence) ? verseReference(key) : '' });
    moved += 1;
  }
  if (!plan.size) return { text: s, moved: 0, referenced: 0 };
  let out = '';
  let carry = [];
  let guillemets = 0;
  let ornate = 0;
  let curly = 0;
  let straight = false;
  const flush = () => { if (carry.length) { out += carry.join(''); carry = []; } };
  let i = 0;
  while (i < s.length) {
    const p = plan.get(i);
    if (p) {
      if (p.act === 'keep') out += p.mark;
      else if (p.act === 'move') { out = out.replace(/[ \t]+$/u, '') + (p.ref ? ' ' + p.ref : ''); carry.push(p.mark); }
      else out = out.replace(/[ \t]+$/u, '') + (p.ref ? ' ' + p.ref : '');
      i += p.mark.length;
      continue;
    }
    const ch = s[i];
    if (ch === '\n') { if (carry.length) { out = out.replace(/[ \t]+$/u, ''); flush(); } out += ch; i += 1; continue; }
    if (ch === '\u00ab') guillemets += 1; else if (ch === '\u00bb') guillemets = Math.max(0, guillemets - 1);
    else if (ch === '\ufd3f') ornate += 1; else if (ch === '\ufd3e') ornate = Math.max(0, ornate - 1);
    else if (ch === '\u201c') curly += 1; else if (ch === '\u201d') curly = Math.max(0, curly - 1);
    else if (ch === '"') straight = !straight;
    out += ch;
    i += 1;
    const decimal = ch === '.' && /\d/u.test(s[i - 2] || '') && /\d/u.test(s[i] || '');
    if (TERMINATORS.has(ch) && carry.length && !guillemets && !ornate && !curly && !straight && !decimal) {
      while (i < s.length && TERMINATORS.has(s[i])) { out += s[i]; i += 1; }
      flush();
    }
  }
  out = out.replace(/[ \t]+$/u, '');
  flush();
  return { text: out, moved, referenced };
}

/** The brief writer's line (cure F1): what the releaser above enforces on quotations, said to the writer first. */
export const F1_WRITER_RULE = 'A VERSE IS SHOWN ONCE IN THE ANSWER. When a verse has its card (<verse surah_num="..." ayah="..."></verse>), quote of it in your sentences only the words that bear on your point: the card shows the whole verse. Do not quote again the words of a verse that the fatwa shown above, or a sentence of yours above, already quotes: name the verse instead.';
