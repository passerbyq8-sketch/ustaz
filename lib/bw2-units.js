// lib/bw2-units.js -- SPEED ITEM 17, STAGE 3: THE WRITER'S TEXT, RELEASED UNIT BY UNIT.
//
// THE OWNER'S CONDITIONS 2 AND 3, IN ONE PLACE. The before-writing path (lib/before-writing-v2.js)
// makes exactly one streamed writer call. Everything that call writes passes through here, one unit
// at a time, in order:
//
//   * a unit is RELEASED the moment it is complete and passes its own check, and what is released is
//     never changed, replaced or sent again;
//   * a unit that fails is HELD -- never sent -- and the stream CONTINUES with the next unit. This is
//     the one deliberate difference from lib/sentence-stream.js:203,210, which stops the rest of the
//     answer at the first unsafe unit;
//   * every normalization (citation syntax, orphan reference numbers, model-written card markup, the
//     takhrij lock, unsourced grades, list renumbering) happens to the unit BEFORE it is released;
//   * a lead-in that ends on a colon waits for the unit it introduces and goes out with it, or is
//     held with it;
//   * a unit carrying a hadith matn is looked up (today's takhrij runner) BEFORE release, and the
//     units behind it wait in order;
//   * right after a released unit that cites a pinned row, that row's card goes out as one whole tag.
//
// WHAT A UNIT IS. A sentence: text up to a full stop / question mark / exclamation mark followed by
// whitespace, or up to a line break -- never inside a card tag (<verse ...>...</verse> and its ten
// siblings) and never inside guillemets or the Quranic ornate parentheses. A citation marker written
// after the full stop (`... . [[2]]`) belongs to the sentence before it.
//
// THE PER-UNIT CHECK (order 3.6). A unit that attributes -- to a scholar, a book, a madhhab, the
// majority, consensus, the Prophet, or a grading -- must carry a reference ([[n]], today's CITE_RE)
// to a pinned row that supports it. "Supports" is decided by today's own test: lib/output-reviewer.js
// reviewAnswer, the sourced-attribution branch (:3264-3285 and generalAttributionReview :2884-2948),
// run on the single unit against ONLY the rows that unit cites, with each row's pinned text as its
// snippet. Any verdict other than kept-sourced (or no attribution at all) holds the unit. Three kinds
// of attribution the reviewer does not treat as a removable credit are checked here directly against
// the cited rows' pinned text: the Prophet (a quoted matn must be carried by a cited row, or proved by
// the takhrij runner), consensus, and a named school / the majority.
//
// SPEED FIX 1 (order EZIK-SPEED-FIX1-ORDER-2026-09-27, measured on the preview of 8ff21fa):
//   R3  the writer never writes the not-covered sentence: it writes BW2_NOT_COVERED_MARKER alone, and
//       from the marker on nothing more is released (a writer unit that carries the sentence itself is
//       read as the marker). The server writes the sentence, once, compared on foldNotCovered.
//   R4a the group families of GROUP_FAMILIES are attribution: uncited -> held; cited to rows none of
//       which names the family -> held. R4b behind BW2_HOLD_UNCITED_RULINGS (default off): an uncited
//       unit that states a ruling (RULING_WORDS) is held.
//   R5  a unit that leans on the one before it (dependentKind) is held when that one was held, and no
//       answer opens on a speech verb without its speaker, a bare quotation or a connector.
//
// SPEED FIX 2 (order EZIK-SPEED-FIX2B-ORDER-2026-09-27, measured on the preview of d002595):
//   C1  a cited pinned row CARRIES a quoted matn when today's word test (lib/takhrij.js atomCarriesMatn)
//       says so, or when the matn's letters -- diacritics, tatweel, punctuation, quote marks and spacing
//       removed (rowCarriesMatn) -- stand inside the row's letters folded the same way, with at least
//       MIN_CARRIED_LETTERS of them. Such a unit is released on that row even when the takhrij lookup
//       matches nothing; the lookup still runs first and adds its parenthetical only when it matches.
//   C3  the summary counts holds before the first release, the takhrij lookups, their summed duration
//       and the matns they matched; every hold reason is one of BW2_HOLD_REASONS.
//
// SPEED FIX 3 (order EZIK-SPEED-FIX3-ORDER-2026-09-27, measured on the preview of c38aa44):
//   C4  a unit that attributes a hadith to a collection or a narrator (hadithClaimOf) is proved BEFORE the
//       attribution and citation holds: (a) a kept row carries the hadith's text (rowCarriesMatn) and
//       names every collection and narrator the unit names -- released on that row as its citation, even
//       uncited; or (b) the takhrij proves the text, every collection and every narrator -- released with
//       its parenthetical, as today. A proved unit counts as covered (no not-covered sentence because of
//       it) and in unitsProvedHadith. What neither proves is held exactly as before, under today's reasons.
//
// SPEED FIX 4 (order EZIK-SPEED-FIX4-ORDER-2026-09-27, measured on the preview of 142a100):
//   C5  a unit that opens by pointing back (BACKREF_ANY / BACKREF_JOINED: "and in this meaning", "and like
//       it", "and in a narration" ...) is dependent ('backref'): held as dependent_opening while nothing
//       substantive has gone out, as dependent_on_held after a held unit; after a released unit it is checked.
//   C6  what the evidence carries is not held: a credit that ends on "'an" before its narrator, a Companion
//       named as the subject of "rawahu" with the prayer, and a narrator named with a nisba or title the
//       row does not write (textNamesNarrator). A narrator whose name holds a collection's word ("Anas ibn
//       Malik") is read as a narrator, so the row must name him too; and a hadith claim that no proof
//       carried counts as an attribution (uncited, it is held as uncited_attribution).
//
// SPEED FIX 5 (order EZIK-SPEED-FIX5-ORDER-2026-09-27, measured on the preview of 4d353de):
//   C7  a question about a hadith's source (asksHadithSource: it names a hadith and asks where it is, who narrated it,
//       which book has it, or its takhrij) is answered first, or not at all. Until a unit proved on the asked hadith by
//       C4's (a) or (b) has gone out, every other unit is held: as dependent_opening where today's checks would have
//       released it, under today's reason where they hold it. A lead-in goes out with the proved unit it introduces; a
//       unit opening "hadha al-hadith" or "al-hadith" means the asked hadith and may go out first, after a held unit
//       too. After the first proved unit, today's checks. With no proved unit the answer is the not-covered sentence
//       and the offer, as today.
//   C8  readers stricter than the evidence: a kunya whose second word is a collection's ("Abu Malik al-Ash'ari") names
//       a narrator, not the Muwatta; a kunya's case (Abu / Abi / Aba) does not change the name; "rawahu huwa X" and
//       "rawa hadha al-hadith X" name X; and the question's hadith stops before a credit the question adds to it ("...
//       fi al-sahihayn").
//
// PURE EXCEPT FOR ITS COLLABORATORS. No network, no environment, no clock read that is not injected:
// the takhrij lookup, the card builders and the delta sink are all handed in, so
// guards/speed-bw2-guard.cjs drives this file with fixtures only.

import { lookOfCard, headsOf, keptForLater } from './cc52b-shares.js'; // CC52B K
import { canShowRerankCard } from './rerank/card.js';
import {
  collectCited, stripCitations, dropOrphanRefNumbers, isToolAnnouncement, reviewerEvidence,
  pickReaderCards, pickBookCards, pickEncyclopediaCards,
} from './free-brain/loop.js';
import { cureOn } from './cures.js';
import { reviewAnswer, sentenceIntegrity, frameQadaDisagreement, frameHadithGradeDisagreement, stripReaderTags, frameNamesProphet, sentenceSupportedByText, opensOnManVerb, isNoNameWord } from './output-reviewer.js';
import { quranRunsIn } from './frozen-text.js'; // ITEM B-4 (brain35, 2026-11-06): the mushaf's own refs for a verse card
import { surahNumberOfName, SURAH_AR } from './lang/surah-names.js'; // CC45 V: the tree's own reader of a sura's name
import { lockTakhrij, dropUnsourcedGrades, bareGradeSpans, carriesGeneralSpeakerGrade, takhrijSpans, holdLoneCollectors, cutsAChain } from './takhrij-lock.js';
import { stripUnownedSourceCards } from './finalized-sse-writer.js';
import { COLON_RE } from './colon-preamble.js';
import { findTargets, atomCarriesMatn, foldArabic } from './takhrij.js'; import { bracketTold, endsInTelling, opensOnItsBook, talkGoesOn, TOLD_MAX } from './cc52b-told.js'; // CC52B H
import { normalizeArabic } from './route-classify.js';
// ITEM C5 -- 2026-10-15 brain-line: the books the app knows, and the sentence that attributes to one.
import { attributedBooks, SHORT_NAMES, unretrievedBooks } from './named-books.js';
import { stripOpeningConjunction, stripDanglingAlso, stripWeldedFa } from './opening-conjunction.js';
import { namesBannedSchool } from './free-brain/instructions.js'; // ITEM 35 J (brain35-5e): the banned-school words
import { comparativeBook, licensesOwnSchool, schoolOfKey, schoolOfRow } from './madhhab-books.js';
import { sentenceNamesRemovedPerson } from './removed-sources.js';
import { isFatwaKindBook, bookIdOf, authorRoleOf } from './free-brain/compiled-fatwa-books.js'; // ITEM 35-D2 R1 (brain35-2 F7): the catalogue kind, by id
import { LIB_CATALOG } from './data/lib-catalog.js'; // ITEM 35-D6 (brain35-5d F-D6a): the work a book row is bound to, for its short name
import { resolveFatwaScholar, FATWA_SCHOLARS } from './fatwa-contract.js'; // ITEM 35-D2 R1 (brain35-2 F7): the roster, for a scholar's own book
import { createMarkReader, readOwnMarks } from './own-marks.js'; // CC46 K
import { answerRefuses, halvesOfRow } from './cc51-ruled.js'; // CC51 S (CC57 B: halvesOfRow)
import { disputeAlone } from './cc56-dispute.js'; // CC56 K5b
import { nearlyItsWords, saysOpposite, sentencesOf } from './cc55-opposite.js'; // CC55 T7
import { headingTold } from './cc51-heading.js'; // CC51 H
import { rowCarriesBook } from './cc51-book.js'; // CC51 B
import { hadithAlone, leadsIn, rowHoldsHadith } from './cc51-line.js'; // CC51 L
import { mayLean, ownSubject } from './cc52-lean.js'; // CC52 O
import { tellsOfHim } from './cc52-told.js'; // CC52 M
import { graderOf, twoGraders, twoReports, withoutSupposition } from './cc52-views.js'; // CC52 D
import { leadOf, narratorNamed, tells, titleOnly, toldTheSame, withoutBooksOfImams } from './cc52-names.js'; // CC52 N
import { toldWords, namesOwnBook, pagesHold } from './cc51-words.js'; // CC51 X
import { ruledThis } from './cc55-own.js'; // CC55 U1
import { isHadithPage, leadsToHadith, weakInBrackets } from './cc55-hadiths.js'; // CC55 T4
import { hisOwnPage } from './cc55-brief.js'; // CC55 U3: a page filed under a man, in somebody else's book and not signed by him, licenses no name of his
import { blamedNotForbade, matterStands, ruledAlike, ruledBeside, tellsOfAnother } from './cc55-named.js'; // CC55 U1
import { LOST_TO_A_LEAD, LOST_TO_A_NAME, inAnotherPlace, leadAndRest, namesNobody, opensOnProof, opensOnRuling, ruledAgainst, tellsAView, tellsWhoseItIs, withoutBodies, withoutCredit } from './cc55-ruling.js'; // CC55 R2
import { carriedCredits } from './cc51-credit.js'; // CC51 T
import { afterHisVerb, asksAfterColon, labelNames, notAMan, opensOnLabel } from './cc57-names.js'; // CC57 B, C3
import { NO_RULING, SAHIH_ALONE } from './takhrij-ladder.js'; import { withoutTwoGraders } from './two-graders.js'; // CC46 G

// -- THE CUTTER ---------------------------------------------------------------------------------

const CARD_NAMES = ['verse', 'surah', 'hadith', 'steps', 'suggestions', 'source', 'board', 'document',
  'dhikr', 'worship', 'book', 'fatwafull'];   // POSTSHIP 9: the brief block's full-text tag
// SPEED W6B B3: a unit that is a <suggestions> block and nothing else.
const SUGGESTIONS_UNIT_RE = /^<\s*suggestions\b[^>]*>([\s\S]*)<\/\s*suggestions\s*>$/iu;
function shortSuggestions(body) {
  const block = SUGGESTIONS_UNIT_RE.exec(body.trim());
  if (!block) return false;
  const lines = block[1].split(/[\r\n\u2028\u2029]+/u).map((line) => line.trim()).filter(Boolean);
  if (!lines.length || lines.length > 5) return false;
  return lines.every((line) => {
    const item = /^(?:[-+*\u2022]|\p{Nd}+[.)])\s+(.+)$/u.exec(line);
    return item && [...item[1]].length <= 90 && !/(?:<\/?[a-z][^>]*>|\[\[|\[\s*\p{Nd}+(?:[\s,\u060c\u0648-]+\p{Nd}+)*\s*\])/iu.test(item[1]);
  });
}
// ── ITEM B-4 (brain35, 2026-11-06; DIAG AYAH-CARD) · THE VERSE CARD FOLLOWS THE SENTENCE THAT QUOTES IT ─────────────
// MEASURED (Q33): the answer quotes ﴿ولو أنا كتبنا عليهم﴾ at its fifth line and the «<verse surah_num="4" ayah="66">»
// card arrives at the fifteenth, after another man's paragraph. The wire only appends, so a card cannot be moved EARLIER
// than it was written -- but a card the writer wrote too EARLY can wait: a verse unit is held until a released unit
// quotes that very verse (the mushaf's own refs, lib/frozen-text.js quranRunsIn), and goes out directly after it. One
// already quoted above goes out at once; one never quoted goes out where the writer put it, at the end of the answer.
const VERSE_UNIT_RE = /^<\s*verse\b([^>]*)>\s*(?:<\/\s*verse\s*>)?$/iu;
export function verseUnitRef(body) {
  const m = VERSE_UNIT_RE.exec(String(body || '').trim());
  if (!m) return '';
  const surah = /surah_num\s*=\s*"(\d{1,3})"/u.exec(m[1]);
  const ayah = /ayah\s*=\s*"(\d{1,3})"/u.exec(m[1]);
  return surah && ayah ? surah[1] + ':' + ayah[1] : '';
}
/** Does this text quote that verse, by the mushaf's own refs? */
export function textQuotesVerse(text, ref) {
  if (!ref || !String(text || '').trim()) return false;
  try { return quranRunsIn(String(text)).some((run) => (run.refs || []).includes(ref)); } catch { return false; }
}
// CC45 V (2026-12-27): DOES THIS TEXT NAME THAT VERSE BY SURA AND NUMBER? Read by structure, with the tree's own reader of sura names and no word list
// of this file: one to three words that reader reads as the verse's sura, standing directly after that reader's own word for "sura" (the word it
// drops in front of a name) or directly before a colon, and the verse's number as a number of its own within four words of the name -- the sura of
// X, verse N; verse N of the sura of X; [X: N]. A sura's name that stands as a common word of the sentence, with no such frame, names no verse.
const VERSE_WORDS_RE = /[\p{L}\p{M}]+|[0-9\u0660-\u0669]+|:/gu;
const numberOfToken = (token) => (/^[0-9\u0660-\u0669]+$/u.test(token) ? Number(token.replace(/[\u0660-\u0669]/gu, (d) => String(d.charCodeAt(0) - 0x0660))) : NaN);
const isSuraWord = (word) => !!word && surahNumberOfName(word) === null && surahNumberOfName(word + ' ' + SURAH_AR[1]) === 2;
export function textNamesVerse(text, ref) {
  const m = /^(\d{1,3}):(\d{1,3})$/u.exec(String(ref || ''));
  if (!m) return false;
  const sura = Number(m[1]); const ayah = Number(m[2]);
  const tokens = String(text || '').replace(/<[^>]*>/gu, ' ').match(VERSE_WORDS_RE) || [];
  for (let i = 0; i < tokens.length; i += 1) {
    for (let n = 1; n <= 3 && i + n <= tokens.length; n += 1) {
      const name = tokens.slice(i, i + n);
      if (name.some((t) => t === ':' || !Number.isNaN(numberOfToken(t)))) break;
      if (surahNumberOfName(name.join(' ')) !== sura) continue;
      if (!(isSuraWord(tokens[i - 1]) || tokens[i + n] === ':')) continue;
      const near = tokens.slice(Math.max(0, i - 4), i).concat(tokens.slice(i + n, i + n + 4));
      if (near.some((t) => numberOfToken(t) === ayah)) return true;
    }
  }
  return false;
}
const OPEN_CARD_RE = new RegExp('^<\\s*(' + CARD_NAMES.join('|') + ')\\b', 'iu');
const CLOSE_TAG_RE = /^<\/\s*([a-z]+)\s*>/iu;
// Full stop, exclamation, Latin question mark, Arabic question mark (U+061F).
const TERMINATORS = new Set(['.', '!', '?', '\u061f']);
// Guillemets and the Quranic ornate parentheses (opening U+FD3F, closing U+FD3E, the client's own
// scripture boundary, app.jsx QURAN_SPAN_RE).
const QUOTE_CLOSER = { '\u00ab': '\u00bb', '\ufd3f': '\ufd3e' };
// The text of a line before a full stop that is only a list marker: "1." "\u0662." "-" -- not a sentence.
const LIST_HEAD_RE = /^\s*(?:[-*\u2022]\s*)?(?:[0-9\u0660-\u0669]+)?\s*$/u;
const HSPACE_RE = /[ \t\u00a0]/u;

function lineHeadBefore(s, i) {
  const nl = s.lastIndexOf('\n', i - 1);
  return s.slice(nl + 1, i);
}

// CC32 Q1 (2026-12-23): A QUOTATION IS ONE UNIT IN WHATEVER MARKS IT IS WRITTEN. MEASURED (LIVE17 message 5; CC32 Q0): a saying written in straight
// marks or in curly marks was cut at a stop inside it; its first half -- the speaker and the opening of the saying -- was held (an attribution
// the row did not carry in that half) and its second half went out alone: a closing mark with no opening and no speaker. Where the caller
// says so (`quoteWhole`: an adult's turn, lib/before-writing-v2.js), a quotation opened by the curly opening mark (U+201C, closed by U+201D)
// or by a straight double mark (U+0022) is held whole as one opened by a guillemet is: no stop, question mark or run of dots inside it ends
// the unit. A STRAIGHT MARK HAS ONE SHAPE: outside any quotation it OPENS one where it stands at the head of the unit or after a space, an
// opening bracket or a colon -- decided on the stored texts (Q2: CC32-evidence/Q2-MARKS.txt) -- and the next straight mark closes it; standing
// anywhere else it opens nothing. Inside a guillemet or the Quranic brackets neither mark is read: those are byte for byte. A unit still ends
// at its line break, so a mark that is never closed holds nothing beyond its own line; and while the text is arriving a unit whose quotation
// is open waits for more text as one with an open guillemet waits.
const STRAIGHT_MARK = '"';
const CURLY_OPEN = '\u201c';
const CURLY_CLOSE = '\u201d';
const STRAIGHT_OPENS_AFTER = /[ \t\u00a0([{:\uff1a]/u;

/**
 * Where the unit that starts at s[0] ends (exclusive), or -1 when more text is needed first.
 * `s` starts with a non-space character.
 */
export function findUnitEnd(s, final = false, quoteWhole = false) {
  let tag = null;
  const quotes = [];
  for (let i = 0; i < s.length; i += 1) {
    const c = s[i];
    if (tag) {
      if (c === '<') {
        const m = CLOSE_TAG_RE.exec(s.slice(i, i + 40));
        if (m && m[1].toLowerCase() === tag) { tag = null; i += m[0].length - 1; }
      }
      continue;
    }
    if (c === '<') {
      const m = OPEN_CARD_RE.exec(s.slice(i, i + 24));
      if (m) { tag = m[1].toLowerCase(); continue; }
      // A '<' at the very end may be the start of a card name still arriving.
      if (!final && s.length - i < 12 && /^<\s*[a-z]*$/iu.test(s.slice(i))) return -1;
    }
    if (c === '\n') return i;
    if (quotes.length) {
      if (c === quotes[quotes.length - 1]) quotes.pop();
      else if (QUOTE_CLOSER[c]) quotes.push(QUOTE_CLOSER[c]);
      continue;
    }
    if (QUOTE_CLOSER[c]) { quotes.push(QUOTE_CLOSER[c]); continue; }
    if (quoteWhole && c === CURLY_OPEN) { quotes.push(CURLY_CLOSE); continue; } // CC32 Q1
    if (quoteWhole && c === STRAIGHT_MARK && (i === 0 || STRAIGHT_OPENS_AFTER.test(s[i - 1]))) { quotes.push(STRAIGHT_MARK); continue; } // CC32 Q1, Q2
    if (!TERMINATORS.has(c)) continue;
    let j = i + 1;
    while (j < s.length && TERMINATORS.has(s[j])) j += 1;
    if (j >= s.length) return final ? s.length : -1;
    if (!HSPACE_RE.test(s[j]) && s[j] !== '\n') { i = j - 1; continue; }
    if (LIST_HEAD_RE.test(lineHeadBefore(s, i))) { i = j - 1; continue; }
    // Citations written after the stop belong to this sentence.
    let end = j;
    let k = j;
    for (;;) {
      while (k < s.length && HSPACE_RE.test(s[k])) k += 1;
      if (k >= s.length) return final ? end : -1;
      if (s.startsWith('[[', k)) {
        const close = s.indexOf(']]', k);
        if (close === -1) return final ? s.length : -1;
        end = close + 2;
        k = end;
        continue;
      }
      if (s[k] === '[' && /^\[\d*$/u.test(s.slice(k))) return final ? end : -1;
      break;
    }
    return end;
  }
  if (tag && !final) return -1;
  return final ? s.length : -1;
}

/**
 * Feed it deltas, get whole units back. Each unit is `{ sep, body }`: `sep` is the whitespace that
 * stood before it in the writer's text, `body` the unit without trailing horizontal space.
 */
// CC26 B (2026-12-20): A ROW OF A TABLE IS ONE UNIT TO ITS LINE END. MEASURED (CC25 R2; LIVE10 G1): a row was cut in two at a full stop inside
// a cell, and each half was judged alone. A line that BEGINS with a pipe -- at the head of the writer's text or after a line break -- ends at
// its line break and nowhere before it; the unit carries `row: true`, which is how the release knows the lines of one table (createBw2Releaser).
export function pipeLineEnd(s, final = false) {
  const at = String(s).indexOf('\n');
  return at >= 0 ? at : (final ? String(s).length : -1);
}
// CC57 BQ, BL (2027-01-01): A QUOTED QUESTION, OR A LABEL'S FIRST SENTENCE, WITH NO MARK OF A SOURCE IS ONE UNIT WITH THE SENTENCE AFTER IT ON ITS LINE. MEASURED (CC57-evidence/B-MEASURE.md): "Ibn Baz was
// asked: ...? He answered: ... [[35]]" was cut at its question mark, the question was held for want of a mark and took his answer down with it; "Ibn Baz: <a sentence>. <the next> [[6]]" lost its first sentence
// the same way and the rest went out under no name. The form is read by lib/cc57-names.js; the two are one unit only where join.near says so (the release: both stand in the row the mark names), once, never
// across a line break and never where a tag stands in either. -> the end of the two as one unit; 0: the units of before; -1: more text is needed first.
export function joinedUnitEnd(s, final, quoteWhole, join) {
  const first = findUnitEnd(s, final, quoteWhole);
  if (first <= 0) return 0;
  let stop = first; while (stop > 0 && TERMINATORS.has(s[stop - 1])) stop -= 1;
  let k = first; while (k < s.length && HSPACE_RE.test(s[k])) k += 1;
  if (stop === first || k >= s.length || s[k] === '\n' || s[k] === '<' || !/\p{L}/u.test(s[k])) return 0;
  const kind = join.asked === true && asksAfterColon(s.slice(0, stop), s.slice(stop, first)) ? 'asked' : join.label === true && opensOnLabel(s.slice(0, stop), s.slice(stop, first)) ? 'label' : '';
  if (!kind) return 0;
  const next = findUnitEnd(s.slice(k), final, quoteWhole);
  if (next < 0) return -1;
  const whole = k + next;
  return !s.slice(0, whole).includes('<') && join.near(s.slice(0, stop), s.slice(first, whole), kind) === true ? whole : 0;
}
// CC28 T3 (2026-12-20): A TABLE THE WRITER PUT INSIDE A BOARD TAG GOES OUT AS THE TABLE ITSELF. `unbox` (lib/before-writing-v2.js bw2BoardTable,
// handed by the turn) answers for a whole unit: the lines of the one table a board tag holds, by the page's own test, or null. Such a unit
// is put back as those lines, on lines of their own with an empty line after them, and the cutter then cuts each as a row of a table (CC26
// B); nothing else of the writer's text moves. With no `unbox`, and for a board that holds anything else, the cutter is the cutter it was.
export function createUnitCutter(pinnedRefs = null, { unbox = null, quoteWhole = false } = {}) { // (CC32 Q1: `quoteWhole` -- see findUnitEnd)
  let buf = '';
  let cutAny = false; // (CC26 B: nothing has been cut yet -- the head of the writer's text is the start of a line)
  let lastBody = ''; // (CC56 K1: the unit cut last, handed to `unbox` beside the unit it is asked of)
  let join = null; // CC57 BQ, BL: how a question, or a label's first sentence, is made one unit with the sentence after it (joinBy); null: the units of before
  let boxed = 0; let flagged = false; // CC57 C1: the letters at the head of what is not cut yet that are the lines of a list card this cutter opened; their units carry `card`, the last of them `cardEnd`, where the release asked (openCards)
  const ofCard = (used) => { if (boxed <= 0) return null; boxed -= used; return boxed <= 0 ? { card: true, cardEnd: true } : { card: true }; };
  const drain = (final) => {
    const units = [];
    if (pinnedRefs) {
      buf = buf.replace(/(?<!\[)\[(\d+)\](?!\])/gu, (mark, ref) =>
        pinnedRefs.has(Number(ref)) ? `[[${Number(ref)}]]` : mark);
    }
    for (;;) {
      const lead = /^\s*/u.exec(buf)[0];
      const rest = buf.slice(lead.length);
      if (!rest) break;
      const pipeLine = rest[0] === '|' && (!cutAny || /\n/u.test(lead)); // CC26 B
      const whole = join && !pipeLine ? joinedUnitEnd(rest, final, quoteWhole, join) : 0; // CC57 BQ, BL
      if (whole < 0) break;
      if (whole > 0) { cutAny = true; const two = rest.slice(0, whole).replace(/[ \t\u00a0]+$/u, ''); buf = rest.slice(whole); units.push({ sep: lead, body: two, ...ofCard(lead.length + whole) }); lastBody = two; continue; }
      const end = pipeLine ? pipeLineEnd(rest, final) : findUnitEnd(rest, final, quoteWhole);
      if (end < 0) break;
      const cutBefore = cutAny;
      cutAny = true;
      const body = rest.slice(0, end).replace(/[ \t\u00a0]+$/u, '');
      buf = rest.slice(end);
      // CC28 T3: a board tag that holds one table and nothing else is put back as the table's lines
      const tableLines = !pipeLine && typeof unbox === 'function' ? unbox(body, lastBody) : null;
      if (Array.isArray(tableLines) && tableLines.length) {
        cutAny = cutBefore;
        buf = (cutBefore && !/\n/u.test(lead) ? lead + '\n\n' : lead) + tableLines.join('\n') + '\n\n' + buf;
        if (flagged && tableLines[0].charAt(0) !== '|') boxed = (cutBefore && !/\n/u.test(lead) ? lead.length + 2 : lead.length) + tableLines.join('\n').length; // CC57 C1: a list card's lines (a table's rows are rows)
        continue;
      }
      // Route malformed chip blocks back through the ordinary prose cutter. This
      // keeps a citation on a later line from licensing an earlier uncited claim.
      if (SUGGESTIONS_UNIT_RE.test(body) && !shortSuggestions(body)) {
        const prose = body.replace(/<\/?\s*suggestions\b[^>]*>/giu, '');
        buf = lead + prose + buf;
        continue;
      }
      if (body) { units.push(pipeLine ? { sep: lead, body, row: true } : { sep: lead, body }); lastBody = body; }
      else if (!buf) break;
      { const of = ofCard(lead.length + end); if (of && body && !pipeLine) Object.assign(units[units.length - 1], of); } // CC57 C1
    }
    if (final) buf = '';
    return units;
  };
  return {
    push(delta) { buf += String(delta == null ? '' : delta); return drain(false); },
    end() { return drain(true); },
    /** CC57 BQ, BL: the release hands its reader of the two sentences; nothing handed: the units of before */
    joinBy(how) { join = how || null; },
    /** CC57 C1: the release hands the opener of a turn the ceiling counts; the units of a list card it opens carry `card` */
    openCards(open) { unbox = open; flagged = true; },
    /** what has come and is not cut yet (CC52 F) */
    get open() { return buf; },
  };
}

// -- THE CHECK ----------------------------------------------------------------------------------

// Reviewer verdicts that mean the unit may not go out as written.
const HOLD_ACTIONS = new Set([
  'removed-unsupported-attribution',
  'kept-unsupported-attribution-marked',
  'kept-attribution-pronoun-tail',
  'replaced-unsupported-dynamic-claim',
  'last-resort-no-reliable-text',
]);
// Reviewer verdicts that mean the unit attributes to somebody.
// ITEM A-6 (brain35, 2026-11-06): a mediated credit attributes to somebody (and rests on the cited row that licensed it);
// it is NOT a hold reason, so HOLD_ACTIONS above is untouched.
const ATTRIBUTING_ACTIONS = new Set(['kept-sourced-attribution', 'kept-mediated-attribution', 'removed-unsupported-attribution',
  'kept-unsupported-attribution-marked', 'kept-attribution-pronoun-tail']);

// Consensus and agreement, on normalizeArabic's folded letters: ajma' / ijma' / ittifaq.
const CONSENSUS_KEYS = ['\u0627\u062c\u0645\u0627\u0639', '\u0627\u062c\u0645\u0639', '\u0627\u062a\u0641\u0627\u0642',
  '\u0627\u062a\u0641\u0642'];
// Schools and the majority, folded: hanafiyya, ahnaf, malikiyya, shafi'iyya, hanabila, jumhur.
export const SCHOOL_KEYS = ['\u062d\u0646\u0641\u064a\u0647', '\u0627\u062d\u0646\u0627\u0641', '\u0645\u0627\u0644\u0643\u064a\u0647',
  '\u0634\u0627\u0641\u0639\u064a\u0647', '\u062d\u0646\u0627\u0628\u0644\u0647', '\u062c\u0645\u0647\u0648\u0631',
  // ITEM Z3 (125 b) -- 2026-10-15 brain-line: the school by its adjective («المذهب الحنفي», «مذهب الشافعي» …), folded.
  'مذهب الحنفي', 'مذهب المالكي', 'مذهب الشافعي', 'مذهب الحنبلي'];
// ITEM Z3 (125 b) -- 2026-10-15 brain-line: THE IMAMS IN A MADHHAB ATTRIBUTION. Abu Hanifa, Malik, al-Shafi'i and Ahmad name
// their school after عند / قول / مذهب / ذهب / رأي / اختيار («عند أحمد», «قول مالك», «مذهب أبي حنيفة»); «قال الإمام مالك: «…»»
// over his own book is the man quoted (guards/speed-bw2-guard.cjs ORDER54-1), and «مالك الدار» is nobody. Every form is
// read as its school's plural before the school checks (canonicalSchools), so those checks see one key per school.
const IMAM_ATTRIBUTION = /(^|\s)([وف]?(?:عند|قول|مذهب|ذهب|راي|اختيار)\s+)(?:الامام\s+)?(مالك|احمد|الشافعي|اب[ويا]\s+حنيفه)(?=\s|$)/gu;
const IMAM_KEY = (name) => (/حنيفه$/u.test(name) ? 'حنفيه' : { 'مالك': 'مالكيه', 'احمد': 'حنابله', 'الشافعي': 'شافعيه' }[name]);
const SCHOOL_PHRASE = Object.freeze({ 'مذهب الحنفي': 'مذهب الحنفيه', 'مذهب المالكي': 'مذهب المالكيه', 'مذهب الشافعي': 'مذهب الشافعيه', 'مذهب الحنبلي': 'مذهب الحنابله' });
function canonicalSchools(folded) {
  let out = String(folded || '').replace(IMAM_ATTRIBUTION, (m, pre, word, name) => pre + word + IMAM_KEY(name));
  for (const [phrase, plural] of Object.entries(SCHOOL_PHRASE)) out = out.split(phrase).join(plural);
  return out;
}
const BASE_SCHOOL_KEYS = SCHOOL_KEYS.slice(0, 6);
/** The school keys a folded text names, every form read as its school's plural. */
function schoolKeysIn(folded) {
  return BASE_SCHOOL_KEYS.filter((key) => canonicalSchools(folded).includes(key));
}
// ITEM A-4 (b): a grade claim on a hadith, in the writer's or a row's words -- a grade word beside the hadith / its chain, or a
// grader's verb («ضعفه X», «صححه X», «جزم بضعفه»), or a grading parenthetical «(X · صحيح)».
const GRADE_CLAIM_RE = /(?:(?:هذا|الحديث|حديث|إسناده|سنده|حكمه|درجته|وهو|أنه|بأنه|فهو)\s+(?:حديث\s+)?(?:صحيح|ضعيف|حسن|موضوع|لا\s+يصح|لا\s+يثبت|لا\s+أصل\s+له)|(?:ضعفه|صححه|حسنه|وضعه|جزم\s+بضعفه|حكم\s+بضعفه|حكم\s+بصحته)\s+\S+|·\s*(?:صحيح|ضعيف|حسن|موضوع))/u;
export function carriesGradeClaim(text) {
  return GRADE_CLAIM_RE.test(String(text || '').replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/gu, ''));
}
/**
 * CC46 G2 (2026-12-27): THE NO-RULING WORDS ARE NOT WRITTEN INSIDE A GRADING. MEASURED (CC46-evidence/G-GRADES.txt: the saved live replies; LIVE35 Q4,
 * LIVE33): a scholar's page says of the hadith that it is weak, the unit tells it, and the brackets beside the hadith say that no ruling was found. The
 * brackets go -- whole: the collector is not left alone -- where the unit's own words about THAT hadith state a grade (the claim reader above, on its
 * own sentence and the sentences after it that point back at it, never past another hadith; the quoted text read as the noun it stands for) and `gradedBy` says a cited row carries the hadith and
 * grades it. Any doubt: the brackets stay. Pure.
 */
const HADITH_NOUN = '\u0627\u0644\u062d\u062f\u064a\u062b';
const SAHIH_BRACKETS = Object.values(SAHIH_ALONE).map((one) => '(' + one + ')'); // CC56 K10: the owner's two brackets, which stand where the no-ruling words stood
const NO_RULING_BRACKET_RE = new RegExp(' ?\\((?:[^()\\n]*' + NO_RULING + '|' + Object.values(SAHIH_ALONE).join('|') + ')\\)', 'gu');
export function withoutNoRuling(text, gradedBy) {
  let out = String(text || '');
  for (const m of [...out.matchAll(NO_RULING_BRACKET_RE)].reverse()) {
    const targets = findTargets(out).targets;
    const i = targets.findLastIndex((target) => target.end <= m.index);
    if (i < 0 || targets.some((target) => target.start <= m.index && target.end > m.index)) continue;
    const after = m.index + m[0].length;
    const own = out.slice(0, targets[i].start).split(/[.\u061f?!\n]/u).pop().length; // its own sentence, never past its lead-in where another hadith stands before it
    const from = i > 0 ? Math.max(targets[i].start - own, targets[i].leadStart) : targets[i].start - own;
    const rest = out.slice(after, i + 1 < targets.length ? Math.max(after, targets[i + 1].leadStart) : out.length).split(/(?<=[.\u061f?!\n])/u);
    let more = 1; while (more < rest.length && pointsToHadith(rest[more])) more += 1; // (and the sentences after it that point back at it)
    const about = out.slice(from, targets[i].start) + HADITH_NOUN + out.slice(targets[i].end, m.index) + rest.slice(0, more).join('');
    if (carriesGradeClaim(about) && gradedBy(targets[i].matn)) out = out.slice(0, m.index) + out.slice(after);
  }
  return out;
}
/** A row's text with each quotation of three words or more read as the noun it stands for: what the row says OF a hadith (CC46 G2). */
const quotationsAsNoun = (text) => String(text || '').replace(/\u00ab[^\u00bb]*\u00bb|"[^"\n]*"|\u201c[^\u201d]*\u201d/gu, (q) => (q.trim().split(/\s+/u).length >= 3 ? HADITH_NOUN : q));
/** The schools (hanafi, maliki, shafii, hanbali) a text names. */
export function schoolsNamed(text) {
  return new Set(schoolKeysIn(normalizeArabic(String(text || ''))).map(schoolOfKey).filter(Boolean));
}
const ROW_SCHOOL_KEYS = Object.freeze({ hanafi: ['حنفيه', 'احناف'], maliki: ['مالكيه'], shafii: ['شافعيه'], hanbali: ['حنابله'] });
// ITEM 35-D3 D6 (ii) (brain35-3 X8; owner: (iii) with (ii) first): the imam's own name in the row counts for his school ONLY when the
// unit names the imam the same way (the row's wording: «ذهب الشافعي، والإمام محمد بن الحسن …»), never for a unit that names the
// school. MEASURED (DIAG3 H6b, live Q12): the Mawsu'a row writes «الشافعي» and never the plural, so the live stance sentence was
// held unsupported_school. The imam key is read as a whole word of the unit («الشافعي», not the «الشافعي» inside «الشافعيه»).
const ROW_IMAM_KEYS = Object.freeze({ hanafi: ['ابو حنيفه', 'ابي حنيفه'], maliki: ['الامام مالك', 'مذهب مالك', 'قال مالك', 'ذهب مالك'], shafii: ['الشافعي'], hanbali: ['الامام احمد', 'قال احمد', 'ذهب احمد'] });
const unitNamesImam = (unitFolded, key) => new RegExp('(?:^|\\s)' + key + '(?=\\s|$|[،,.؛:])', 'u').test(String(unitFolded || ''));
// C8: a kunya in any case -- abu, abi, aba -- is one word. (Moved above its first use for ITEM 35-D4 C6 (a) (brain35-5 Z3):
// namesSchool reads it too; the C6 narrator reader below keeps using it.)
const kunyaCase = (text) => String(text || '').replace(/(^| )اب[يا](?= |$)/gu, '$1ابو');
const namesSchool = (folded, school, unitFolded = '') => ROW_SCHOOL_KEYS[school].some((f) => String(folded).includes(f))
  // ITEM 35-D4 C6 (a) (brain35-5 Z3, 2026-11-08): the kunya in any case is one name -- «ابو حنيفه» in the row is «ابي حنيفه» in the
  // unit (MEASURED, preview Q23: the second view held unsupported_school on the row's own stance). kunyaCase folds ابي/ابا to ابو
  // on both sides; X8's whole-word reading and its «never for a unit that names the school» rule are unchanged.
  || (!!unitFolded && ROW_IMAM_KEYS[school].some((f) => unitNamesImam(kunyaCase(unitFolded), kunyaCase(f)) && kunyaCase(String(folded)).includes(kunyaCase(f))));
/** (CC55 R2) Does the page name this imam in the way a sentence does ("the school of Ahmad", "the saying of Malik")? Asked only for a sentence that names the imam and not his school. */
const namesImamsSchool = (rowFolded, school, unitFolded) => !!unitFolded && !ROW_SCHOOL_KEYS[school].some((f) => String(unitFolded).includes(f)) && ROW_SCHOOL_KEYS[school].some((f) => canonicalSchools(rowFolded).includes(f));
const STANCE_NEG = new Set(['لا', 'ولا', 'فلا', 'لم', 'ولم', 'فلم', 'لن', 'ليس', 'وليس', 'ليست', 'غير', 'عدم', 'وعدم', 'بعدم', 'يحرم', 'حرام', 'تحريم', 'منع', 'يمنع', 'المنع']);
const negatedTokens = (tokens) => tokens.some((t) => STANCE_NEG.has(t));
// The unit and a clause of the row that names the school agree on negation: «لا ينقض» is not what «ينقض … عند
// الحنابلة» says. The whole unit is read (a list of schools comes before its predicate: «الحنفية والحنابلة، وهو أن … غير مشروع»).
// ITEM 35 brain35-4 Y3 (2026-11-07; FIX3 FOUND 2): THE NEGATION IS SOUGHT IN THE REST OF THE ROW'S SENTENCE. MEASURED (FIX3
// H6.AFTER-X8, live Q12): the unit's tail «فلا يأثم المستطيع بتأخيره» is a negation, and the row carries it in the clause AFTER the one
// naming the imam («… إِلَى أَنَّهُ يَجِبُ عَلَى التَّرَاخِي، فَلاَ يَأْثَمُ …»), inside the same sentence. The window is now the clause naming the
// school and the following clauses of that same sentence, up to the first sentence end («.», «؟», «!» or the row's end), never past
// it. WHAT is matched is unchanged (STANCE_NEG; namesSchool with X8's whole-word imam reading). Two measured facts shape the
// window: the fold (normalizeArabic) drops every punctuation mark, so the sentence and clause cuts are taken on the row's raw
// pinned text (rowRaw), each piece folded after; and the caller passes the unit's canonical fold (canonicalSchools: the imam
// rewritten as his school's plural), so the clause test takes the unit's RAW fold (unitRawFolded) for X8's imam reading, as the
// caller's own namesSchool does. Without either the live sentence stays held (BRAIN35-FIX4-evidence/speed-bw2-guard.Y3.after-window-only.txt).
const ROW_SENTENCE_END = /[.؟!]+/u;
const ROW_CLAUSE_CUT = /[،؛\n:]+/u;
function sameStanceOnSchool(unitFolded, school, rowFolded, rowRaw = '', unitRawFolded = unitFolded, tailed = false) {
  // One way: a unit that negates («لا ينقض») must find the negation in the clause naming the school or in the clauses after it
  // in the same sentence; a unit that does not negate is judged by the support test alone (it may report a dispute: «مختلف فيه
  // بين الحنفية والشافعية»).
  if (!negatedTokens(String(unitFolded || '').split(/\s+/u).filter(Boolean))) return true;
  // X8's own words: the imam's name counts only for a unit that names the imam, never for one that names the school. A unit naming
  // both («وعند الحنفية … عند أبي حنيفة وأبي يوسف») keeps today's plural-only clause reading here (MEASURED: with the imam reading for
  // every unit, speed-pipes W6B0l -- the owner's 28 Sep companions rule -- was released; BRAIN35-FIX4-evidence/speed-pipes-guard.Y3.attempt2-W6B0l-flipped.txt).
  const imamUnit = ROW_SCHOOL_KEYS[school].some((f) => String(unitRawFolded || '').includes(f)) ? '' : unitRawFolded;
  return String(rowRaw || rowFolded || '').split(ROW_SENTENCE_END).some((sentence) => {
    const clauses = sentence.split(ROW_CLAUSE_CUT).map((c) => normalizeArabic(c));
    // (CC55 R2, `tailed`: the page that tells the ruling first and then whose it is -- "she has no maintenance ..., and it is the school of Ahmad": the clause it is said of is the one before)
    const saidOf = (i) => { let k = i; while (k > 0 && tellsWhoseItIs(clauses[k])) k -= 1; return k < i && negatedTokens(clauses[k].split(/\s+/u)); };
    return clauses.some((c, i) => (namesSchool(c, school, imamUnit) || (tailed === true && namesImamsSchool(c, school, unitRawFolded))) && (clauses.slice(i).some((rest) => negatedTokens(rest.split(/\s+/u))) || (tailed === true && saidOf(i))));
  });
}

// The Arabic letter alef on a line of its own: the carrier lib/sentence-stream.js:131 judges a unit
// under, because a lone grade sentence is never emptied by the grade rule.
const GRADE_CARRIER = '\u0627\n';

// COMPREHENSIVE 3.4b (the owner's note on the madhhab clause, impermissible report §C4). MEASURED on the real atom FC-003903:0125:001
// (al-Mubarakfuri, "al-Ikhtiyarat al-fiqhiyya", fasting): the row lists the four schools under "the first view" and places Ibn Rushd al-Jadd
// under "the second view"; the unit "the Hanafis, Malikis, Shafi'is and Hanbalis held ... and Ibn Rushd al-Jadd chose it" was RELEASED, because
// the school test asks only that each school's name stand somewhere in a cited row, so he read as having chosen the first view. A clause that
// names a scholar's CHOICE after a list of schools is judged as one unit with that list: some cited row must place the scholar in the SAME view
// as the schools the unit lists. A row that does not divide into views cannot place him elsewhere and is left as it was; a scholar no cited row
// names is today's test (the reviewer's) and not this one. The unit is held whole (the owner, 25 Sep: nothing is pulled out of a sentence).
const VIEW_FAMILIES = ['\u0627\u0644\u0642\u0648\u0644', '\u0627\u0644\u0631\u0627\u064a', '\u0627\u0644\u0645\u0630\u0647\u0628', '\u0627\u0644\u0648\u062c\u0647', '\u0627\u0644\u0627\u062a\u062c\u0627\u0647', '\u0627\u0644\u0641\u0631\u064a\u0642', '\u0627\u0644\u0627\u062d\u062a\u0645\u0627\u0644'];
const VIEW_ORDINALS = ['\u0627\u0644\u0627\u0648\u0644', '\u0627\u0644\u062b\u0627\u0646\u064a', '\u0627\u0644\u062b\u0627\u0644\u062b', '\u0627\u0644\u0631\u0627\u0628\u0639', '\u0627\u0644\u062e\u0627\u0645\u0633', '\u0627\u0644\u0633\u0627\u062f\u0633'];
const VIEW_MARK_RE = new RegExp('(?:^| )(?:' + VIEW_FAMILIES.join('|') + ') (?:' + VIEW_ORDINALS.join('|') + ')(?= |$)', 'gu');
const CHOICE_VERBS = new Set(['\u0627\u062e\u062a\u0627\u0631\u0647', '\u0627\u062e\u062a\u0627\u0631\u0647\u0627', '\u0631\u062c\u062d\u0647', '\u0631\u062c\u062d\u0647\u0627', '\u0627\u0631\u062a\u0636\u0627\u0647', '\u0627\u0631\u062a\u0636\u0627\u0647\u0627']);
const CHOICE_NAME_STOP = new Set(['\u0645\u0646', '\u0641\u064a', '\u0639\u0646', '\u0627\u0644\u064a', '\u0648\u063a\u064a\u0631\u0647', '\u0648\u063a\u064a\u0631\u0647\u0645', '\u0627\u064a\u0636\u0627', '\u0643\u0630\u0644\u0643', '\u062d\u064a\u062b', '\u0644\u0627\u0646', '\u0644\u0627\u0646\u0647', '\u0628\u0627\u0646', '\u062b\u0645', '\u0644\u0643\u0646', '\u0641\u0642\u062f', '\u0648\u0647\u0648', '\u0648\u0647\u064a', '\u0641\u0647\u0648']);
/** A cited row's folded text cut at its view marks («القول الأول», «الرأي الثاني», ...): one piece when it carries none. */
function viewSegments(foldedRow) {
  const cuts = [];
  VIEW_MARK_RE.lastIndex = 0;
  let m;
  while ((m = VIEW_MARK_RE.exec(foldedRow)) !== null) cuts.push(m.index);
  if (!cuts.length) return [foldedRow];
  const out = [];
  cuts.forEach((at, i) => out.push(foldedRow.slice(at, i + 1 < cuts.length ? cuts[i + 1] : foldedRow.length)));
  return out;
}
/** The scholars a unit says CHOSE a view, AFTER it has named a school: folded names, at most four words each. */
function choiceNames(foldedUnit, schoolKeys) {
  const toks = foldedUnit.split(' ').filter(Boolean);
  const firstSchool = toks.findIndex((tok) => schoolKeys.some((key) => tok.includes(key)));
  const names = [];
  if (firstSchool < 0) return names;
  for (let i = firstSchool + 1; i < toks.length; i += 1) {
    const verb = toks[i];
    if (!(CHOICE_VERBS.has(verb) || CHOICE_VERBS.has(verb.replace(/^[\u0648\u0641]/, '')))) continue;
    const name = [];
    for (let j = i + 1; j < toks.length && name.length < 4; j += 1) {
      const tok = toks[j];
      if (CHOICE_NAME_STOP.has(tok) || /^[0-9]+$/.test(tok) || (name.length && tok.startsWith('\u0648'))) break;
      name.push(tok);
    }
    if (name.length) names.push(name.join(' '));
  }
  return names;
}
/** True when the unit names a scholar's choice after a list of schools and the cited rows that name him put him in another view. */
function choiceMisplaced(foldedUnit, schoolKeys, foldedRows, ownSchools) {
  for (const name of choiceNames(foldedUnit, schoolKeys)) {
    let seen = false;
    let placed = false;
    for (const row of foldedRows) {
      if (!(' ' + row + ' ').includes(' ' + name + ' ')) continue;
      seen = true;
      const segments = viewSegments(row);
      if (segments.length < 2) { placed = true; break; }
      if (segments.some((seg) => (' ' + seg + ' ').includes(' ' + name + ' ')
        && schoolKeys.every((key) => ownSchools.has(key) || seg.includes(key)))) { placed = true; break; }
    }
    if (seen && !placed) return true;
  }
  return false;
}

// SPEED FIX 1, R4(a): how scholars and readers name a GROUP. Each family is claimed by any of its
// `claim` phrases and supported when a cited row's pinned text carries any of its `support` phrases.
const GROUP_FAMILIES = [
  { claim: ['\u0623\u0647\u0644 \u0627\u0644\u0639\u0644\u0645', '\u0627\u0644\u0639\u0644\u0645\u0627\u0621', '\u0627\u0644\u0641\u0642\u0647\u0627\u0621'], support: ['\u0623\u0647\u0644 \u0627\u0644\u0639\u0644\u0645', '\u0627\u0644\u0639\u0644\u0645\u0627\u0621', '\u0627\u0644\u0641\u0642\u0647\u0627\u0621'] },
  { claim: ['\u062c\u0645\u0647\u0648\u0631 \u0627\u0644\u0639\u0644\u0645\u0627\u0621', '\u062c\u0645\u0647\u0648\u0631 \u0623\u0647\u0644 \u0627\u0644\u0639\u0644\u0645', '\u062c\u0645\u0647\u0648\u0631 \u0627\u0644\u0641\u0642\u0647\u0627\u0621', '\u0623\u0643\u062b\u0631 \u0623\u0647\u0644 \u0627\u0644\u0639\u0644\u0645', '\u0623\u0643\u062b\u0631 \u0627\u0644\u0639\u0644\u0645\u0627\u0621', '\u0623\u0643\u062b\u0631 \u0627\u0644\u0641\u0642\u0647\u0627\u0621', '\u0627\u0644\u062c\u0645\u0647\u0648\u0631'],
    support: ['\u062c\u0645\u0647\u0648\u0631', '\u0627\u0644\u062c\u0645\u0647\u0648\u0631', '\u0623\u0643\u062b\u0631 \u0623\u0647\u0644 \u0627\u0644\u0639\u0644\u0645', '\u0623\u0643\u062b\u0631 \u0627\u0644\u0639\u0644\u0645\u0627\u0621', '\u0623\u0643\u062b\u0631 \u0627\u0644\u0641\u0642\u0647\u0627\u0621'] },
  { claim: ['\u0627\u0644\u0623\u0626\u0645\u0629 \u0627\u0644\u0623\u0631\u0628\u0639\u0629', '\u0627\u0644\u0645\u0630\u0627\u0647\u0628 \u0627\u0644\u0623\u0631\u0628\u0639\u0629'], support: ['\u0627\u0644\u0623\u0626\u0645\u0629 \u0627\u0644\u0623\u0631\u0628\u0639\u0629', '\u0627\u0644\u0645\u0630\u0627\u0647\u0628 \u0627\u0644\u0623\u0631\u0628\u0639\u0629'] },
  { claim: ['\u0627\u0644\u0633\u0644\u0641'], support: ['\u0627\u0644\u0633\u0644\u0641'] },
  { claim: ['\u0627\u0644\u0635\u062d\u0627\u0628\u0629'], support: ['\u0627\u0644\u0635\u062d\u0627\u0628\u0629'] },
];
// SPEED FIX 1, R4(b): the words that state a ruling.
const RULING_WORDS = ['\u064a\u062c\u0628', '\u0648\u0627\u062c\u0628', '\u0644\u0627 \u064a\u062c\u0628', '\u064a\u062d\u0631\u0645', '\u062d\u0631\u0627\u0645', '\u064a\u062c\u0648\u0632', '\u0644\u0627 \u064a\u062c\u0648\u0632', '\u064a\u0643\u0631\u0647', '\u0645\u0643\u0631\u0648\u0647', '\u064a\u0633\u062a\u062d\u0628', '\u0645\u0633\u062a\u062d\u0628',
  '\u0633\u0646\u0629', '\u0641\u0631\u0636', '\u0631\u0643\u0646', '\u0634\u0631\u0637', '\u064a\u0628\u0637\u0644', '\u0628\u0627\u0637\u0644', '\u064a\u0635\u062d', '\u0644\u0627 \u064a\u0635\u062d', '\u064a\u0644\u0632\u0645', '\u0639\u0644\u064a\u0647 \u062f\u0645', '\u0639\u0644\u064a\u0647 \u0643\u0641\u0627\u0631\u0629', '\u0639\u0644\u064a\u0647 \u0627\u0644\u0642\u0636\u0627\u0621',
  '\u0644\u0627 \u0634\u064a\u0621 \u0639\u0644\u064a\u0647', '\u064a\u0633\u0642\u0637'];
// SPEED FIX 1, R5: how a unit leans on the one before it.
const SPEECH_VERBS = ['\u0642\u0627\u0644', '\u0642\u0627\u0644\u062a', '\u0642\u0627\u0644\u0648\u0627', '\u064a\u0642\u0648\u0644', '\u062a\u0642\u0648\u0644', '\u064a\u0642\u0648\u0644\u0648\u0646', '\u0642\u0644\u0646\u0627', '\u0642\u0644\u062a',
  // SPEED PIPES2 fix 9: "fa-ajaba:" (he answered) with no speaker named -- round 7, question 16.
  '\u0623\u062c\u0627\u0628', '\u0623\u062c\u0627\u0628\u062a', '\u0623\u062c\u0627\u0628\u0648\u0627'];
const QAWLUHU = '\u0642\u0648\u0644\u0647';
const QAWLUHU_NAMED = ['\u062a\u0639\u0627\u0644\u0649', '\u0633\u0628\u062d\u0627\u0646\u0647', '\u0639\u0632', '\u062c\u0644', '\u0635\u0644\u0649', '\u0639\u0644\u064a\u0647'];
const PRONOUNS = ['\u0647\u0648', '\u0647\u064a', '\u0647\u0645', '\u0647\u0645\u0627', '\u0647\u0646', '\u0647\u0630\u0627', '\u0647\u0630\u0647', '\u0647\u0630\u0627\u0646', '\u0647\u0627\u062a\u0627\u0646', '\u0647\u0624\u0644\u0627\u0621', '\u0630\u0644\u0643', '\u062a\u0644\u0643', '\u0630\u0627\u0643', '\u0623\u0648\u0644\u0626\u0643', '\u0623\u064a', '\u064a\u0639\u0646\u064a'];
const CONNECTORS = ['\u0644\u0630\u0644\u0643', '\u0648\u0644\u0630\u0644\u0643', '\u0644\u0647\u0630\u0627', '\u0648\u0644\u0647\u0630\u0627', '\u0648\u0639\u0644\u064a\u0647', '\u0641\u0639\u0644\u064a\u0647', '\u0643\u0645\u0627', '\u0648\u0643\u0645\u0627',
  '\u062b\u0645', '\u0644\u0623\u0646\u0647', '\u0644\u0623\u0646\u0647\u0627', '\u0644\u0623\u0646\u0647\u0645', '\u0644\u0623\u0646', '\u0625\u0630', '\u0628\u0644', '\u0644\u0643\u0646', '\u0644\u0643\u0646\u0647', '\u0644\u0643\u0646\u0647\u0627', '\u0648\u0644\u0643\u0646', '\u0648\u0644\u0643\u0646\u0647', '\u0648\u0645\u0646\u0647', '\u0648\u0645\u0646\u0647\u0627', '\u0648\u0641\u064a\u0647',
  '\u0648\u0641\u064a\u0647\u0627', '\u0648\u0628\u0647', '\u0648\u0628\u0647\u0627', '\u0648\u0639\u0646\u0647', '\u0648\u0639\u0646\u0647\u0627', '\u0648\u0645\u0639\u0646\u0627\u0647'];
const CONNECTOR_PAIRS = ['\u0625\u0644\u0627 \u0623\u0646', '\u063a\u064a\u0631 \u0623\u0646'];
// SPEED FIX 4, C5: an opening that points back -- a preposition or a conjunction joined to a demonstrative
// or a reference noun at the unit's head. BACKREF_ANY points back by itself (its demonstrative or its
// pronoun suffix does), bare or behind wa/fa; BACKREF_JOINED only behind wa/fa (the noun alone does not).
const BACKREF_ANY = [
  '\u0641\u064a \u0647\u0630\u0627', '\u0641\u064a \u0647\u0630\u0647', '\u0641\u064a \u0630\u0644\u0643', '\u0641\u064a \u062a\u0644\u0643', // "in this / in that"
  '\u0641\u064a \u0645\u0639\u0646\u0627\u0647', '\u0641\u064a \u0645\u0639\u0646\u0627\u0647\u0627', '\u0628\u0645\u0639\u0646\u0627\u0647', '\u0628\u0645\u0639\u0646\u0627\u0647\u0627', // "in its meaning", "with its meaning"
  '\u0628\u0647\u0630\u0627', '\u0628\u0647\u0630\u0647', '\u0628\u0630\u0644\u0643', // "by this"
  '\u0645\u062b\u0644\u0647', '\u0645\u062b\u0644\u0647\u0627', '\u0645\u062b\u0644 \u0630\u0644\u0643', '\u0645\u062b\u0644 \u0647\u0630\u0627', // "like it"
  '\u0646\u062d\u0648\u0647', '\u0646\u062d\u0648\u0647\u0627', '\u0646\u062d\u0648 \u0630\u0644\u0643', '\u0646\u062d\u0648 \u0647\u0630\u0627', // "similar to it"
  '\u0639\u0644\u0649 \u0647\u0630\u0627', '\u0639\u0644\u0649 \u0630\u0644\u0643', '\u0645\u0646 \u0630\u0644\u0643', '\u0645\u0646 \u0647\u0630\u0627', // "on this (basis)", "of that (kind)"
  '\u0643\u0630\u0644\u0643', '\u0623\u064a\u0636\u0627', // "likewise", "also" (were CONNECTORS)
  '\u0648\u062c\u0647 \u0627\u0644\u062f\u0644\u0627\u0644\u0629', // SPEED PIPES fix 6: "the point of evidence (in it)" -- round 6, question 15
];
// SPEED PIPES fix 6: a credit line that names who narrated a hadith without the hadith -- "from the hadith
// of X", "in X's narration". MEASURED (round 6, question 15): each hadith of the Sunna part was held and the
// line after it went out alone, six lines crediting Companions with nothing. Such a line goes with the unit
// before it: held when it was held, checked as today when it went out. "rawahu X" is not one of them: it
// answers a source question by itself (FIX5, C7).
const CREDIT_OPENINGS = ['\u0645\u0646 \u062d\u062f\u064a\u062b', '\u0645\u0646 \u0631\u0648\u0627\u064a\u0629'];
const BACKREF_JOINED = [
  '\u0641\u064a \u0627\u0644\u0645\u0639\u0646\u0649', '\u0641\u064a \u0645\u0639\u0646\u0649', // "and in the (same) meaning", "and in the meaning of"
  '\u0641\u064a \u0627\u0644\u0628\u0627\u0628', // "and in the chapter"
  '\u0641\u064a \u0631\u0648\u0627\u064a\u0629', '\u0641\u064a \u0644\u0641\u0638', // "and in a narration", "and in a wording"
  '\u0641\u064a \u062d\u062f\u064a\u062b', '\u0641\u064a \u0627\u0644\u062d\u062f\u064a\u062b \u0627\u0644\u0622\u062e\u0631', // "and in the hadith of ...", "and in the other hadith"
  '\u0642\u0631\u064a\u0628 \u0645\u0646\u0647', '\u0643\u0630\u0627', '\u0647\u0643\u0630\u0627', // "and close to it", "and thus"
];

// A phrase on folded text, as whole words: optionally behind one conjunction (wa/fa), one preposition
// (bi/li/ka) and the article; an article-led phrase also matches its li+l contraction ("lil-").
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const phraseRe = (phrase) => {
  const p = normalizeArabic(phrase);
  const al = '\u0627\u0644';
  const head = p.startsWith(al)
    ? '(?:[\u0648\u0641])?(?:[\u0628\u0643]?' + al + '|\u0644\u0644)' + escapeRe(p.slice(2))
    : '(?:[\u0648\u0641])?(?:[\u0628\u0644\u0643])?(?:' + al + ')?' + escapeRe(p);
  return new RegExp('(?:^| )' + head + '(?= |$)', 'u');
};
const compileFamilies = (families) => families.map((f) => ({
  claim: f.claim.map(phraseRe), support: f.support.map(phraseRe),
}));
const GROUPS = compileFamilies(GROUP_FAMILIES);
const RULING_RES = RULING_WORDS.map(phraseRe);
/** The group families a folded text names (R4a). */
export function groupFamiliesIn(folded) {
  return GROUPS.filter((f) => f.claim.some((re) => re.test(folded)));
}
/** Does a folded text state a ruling (R4b)? */
export function statesRuling(folded) {
  return RULING_RES.some((re) => re.test(folded));
}
// ORDER A2 item 1 (after the refuting helper, C1.2): THE NAME OF A PART OF THE PLAN IS A LABEL. It is made of the reader's own
// words (lib/request-plan.js), and a reader who asks WHETHER a thing is lawful, or whether someone said it, hands the model the
// words of the ruling or of the report itself. MEASURED (BRAIN-A2-evidence/unsafe-names-*.txt): two such names passed every
// standing check. For a NAME only, these words too state a ruling (halal, mubah, ja'iz, muharram, wajiba, makruha, mustahabba,
// mandub, bid'a), and a verb of saying makes the name a report. The unit vocabulary above is left as it stands.
const NAME_RULING_WORDS = ['\u062d\u0644\u0627\u0644', '\u0645\u0628\u0627\u062d', '\u0645\u0628\u0627\u062d\u0629', '\u062c\u0627\u0626\u0632', '\u062c\u0627\u0626\u0632\u0629', '\u0645\u062d\u0631\u0645', '\u0645\u062d\u0631\u0645\u0629', '\u0648\u0627\u062c\u0628\u0629', '\u0645\u0643\u0631\u0648\u0647\u0629', '\u0645\u0633\u062a\u062d\u0628\u0629', '\u0645\u0646\u062f\u0648\u0628', '\u0645\u0646\u062f\u0648\u0628\u0629', '\u0628\u062f\u0639\u0629'];
const NAME_RULING_RES = NAME_RULING_WORDS.map(phraseRe);
const NAME_SPEECH_RES = SPEECH_VERBS.map(phraseRe);
/** Does the folded NAME of a part of the plan state a ruling, by the unit vocabulary or by the name's own words? */
export function nameStatesRuling(folded) {
  return statesRuling(folded) || NAME_RULING_RES.some((re) => re.test(folded));
}
/** Does the folded NAME of a part of the plan carry a verb of saying? */
export function nameReportsSpeech(folded) {
  return NAME_SPEECH_RES.some((re) => re.test(folded));
}

// ITEM C2 (axis rows 4 and 9) -- 2026-10-15 brain-line: a line the writer opens with «المصدر:».
export const MODEL_SOURCE_LINE_RE = /^\s*المصدر\s*:/mu;
// ITEM C2 (axis row 4) -- 2026-10-15 brain-line: the Prophetic frames of the order, on normalizeArabic's folding:
// «قال النبي / قال رسول الله», «كان النبي / كان رسول الله», «جاء / ورد / ثبت / صح في الحديث», «في الحديث الصحيح».
const PROPHETIC_FRAME_RE = /(?:^|\s)(?:قال\s+(?:النبي|رسول\s+الله)|كان\s+(?:النبي|رسول\s+الله)|(?:جاء|ورد|ثبت|صح)\s+في\s+الحديث(?:\s+الصحيح)?|في\s+الحديث\s+الصحيح)(?=\s|$|[:،,])/u;
/**
 * The words a Prophetic frame ascribes (after the frame, its colon and a leading «أن/أنه»), folded; '' when the
 * frame stands with nothing after it; null when the unit carries no such frame.
 */
export function propheticAscriptionOf(unit) {
  const folded = normalizeArabic(String(unit || '').replace(/\[\[\d+\]\]/g, ' '));
  const m = PROPHETIC_FRAME_RE.exec(folded);
  if (!m) return null;
  return folded.slice(m.index + m[0].length)
    .replace(/^[\s:،,ﷺ]+/u, '')
    .replace(/^(?:صلي\s+الله\s+عليه\s+وسلم)[\s:،,]*/u, '')
    .replace(/^(?:ان|انه)\s+/u, '')
    .replace(/[.؟?!]+\s*$/u, '')
    .trim();
}

const foldSet = (words) => new Set(words.map((w) => normalizeArabic(w)));
const SPEECH_SET = foldSet(SPEECH_VERBS);
const QAWLUHU_F = normalizeArabic(QAWLUHU);
const QAWLUHU_NAMED_SET = foldSet(QAWLUHU_NAMED);
const PRONOUN_SET = foldSet(PRONOUNS);
const CONNECTOR_SET = foldSet(CONNECTORS);
const CONNECTOR_PAIR_SET = foldSet(CONNECTOR_PAIRS);
const phraseWords = (list) => list.map((p) => normalizeArabic(p).split(' '));
const BACKREF_ANY_W = phraseWords(BACKREF_ANY);
const BACKREF_JOINED_W = phraseWords(BACKREF_JOINED);
const CREDIT_W = phraseWords(CREDIT_OPENINGS);
// ORDER 50 item 3 (the owner's decision 14): a unit that opens by pointing at a sentence that is not in the answer goes with the unit it points at. MEASURED (the 3 Oct preview, answer 3, and replayed
// through createBw2Releaser): the Hanafi unit held ('unsupported_school') and the next one, «قد استدل الكاساني لهذا المذهب بما روي …», went out first with nobody to say which school; the same for
// «وعلل الكاساني ذلك …» and «ودليلهم …» (only «واستدلوا» was already read, by 'implicit'). The closed list below is the order's own:
//   a phrase that names the school or the saying just given, inside the unit's first 8 words and never as the unit's first word (a first word that is the demonstrative is the C5 / 'pronoun' reading, as before);
//   «علّل» + «ذلك» in the unit's first five words;
//   «دليلهم» as the unit's first word.
const REFERRAL_PHRASES = ['\u0644\u0647\u0630\u0627 \u0627\u0644\u0645\u0630\u0647\u0628', '\u0644\u0647\u0630\u0627 \u0627\u0644\u0642\u0648\u0644', '\u0647\u0630\u0627 \u0627\u0644\u0642\u0648\u0644'];
const REFERRAL_WINDOW = 8;
const REFERRAL_PHRASES_W = phraseWords(REFERRAL_PHRASES);
const REFERRAL_THAT_VERBS = foldSet(['\u0639\u0644\u0644']); // the plural «عللوا ذلك» is 'implicit' already (a plural past verb) and stays so
const REFERRAL_THAT = normalizeArabic('\u0630\u0644\u0643');
const REFERRAL_FIRST_WORD = normalizeArabic('\u062f\u0644\u064a\u0644\u0647\u0645');
/** Does this unit's opening point at what came before it (ORDER 50 item 3)? `words` are the folded words, `bare` the first one without a welded wa / fa. */
export function pointsAtEarlierSentence(words, bare) {
  if (bare === REFERRAL_FIRST_WORD) return true;
  if (REFERRAL_THAT_VERBS.has(bare) && words.slice(1, 5).includes(REFERRAL_THAT)) return true;
  const window = words.slice(0, REFERRAL_WINDOW);
  return REFERRAL_PHRASES_W.some((p) => {
    for (let i = 1; i + p.length <= window.length; i += 1) {
      const head = window[i];
      const lead = head === p[0] || ['\u0648', '\u0641', '\u0628'].some((c) => head === c + p[0]);
      if (lead && p.slice(1).every((w, j) => window[i + 1 + j] === w)) return true;
    }
    return false;
  });
}
const opensWith = (words, phrase) => phrase.every((w, i) => words[i] === w);
// SPEED PIPES2 fix 9: the demonstratives that point back as an object, the picks, and "qad".
// Distal only: "dhalika / tilka" point back at what was said; the proximal "hadha" as often means the question's own subject
// ("warada hadha al-hadith" -- the hadith the question names), and "this hadith" is pointsToHadith's.
const POINTER_OBJECT_SET = foldSet(['\u0630\u0644\u0643', '\u062a\u0644\u0643', '\u0630\u0627\u0643']);
// ITEM 35-D3 D6 (i) (brain35-3 X9): a demonstrative standing as the verb's subject or object right after a bare verb («استدل هؤلاء»,
// «يكون هذا أشد»): the people or the thing pointed at stand before the unit. MEASURED (DIAG3 H6 (b), preview Q12 / Q6):
// «استدل هؤلاء بحديث…» and «يكون هذا أشد وأعظم…» passed every opening test and went out with their antecedent held.
const DEMONSTRATIVE_AFTER_VERB_SET = foldSet(['هؤلاء', 'هذا', 'هذه', 'ذلك', 'تلك', 'أولئك']);
// ...but a demonstrative followed by the hadith word names the question's own subject («معنى هذا الحديث», «ورد هذا الحديث» -- the
// rule POINTER_OBJECT_SET already keeps for the proximal «هذا»): MEASURED on this guard's C1 rows, «معنى هذا الحديث» after a held
// unit is independent and goes out.
const QUESTION_SUBJECT_AFTER_DEMONSTRATIVE = foldSet(['الحديث', 'الأثر', 'الخبر', 'اللفظ']);
const PICK_SET = foldSet(['\u0627\u0644\u0623\u0648\u0644', '\u0627\u0644\u062b\u0627\u0646\u064a', '\u0627\u0644\u062b\u0627\u0644\u062b', '\u0627\u0644\u0631\u0627\u0628\u0639', '\u0627\u0644\u0623\u062e\u064a\u0631', '\u0627\u0644\u0622\u062e\u0631', '\u0627\u0644\u0623\u062e\u064a\u0631\u0629']);
// A unit that names somebody: a kunya, a lineage, a title, the Prophet (folded words).
const NAMES_SOMEBODY_RE = / (?:\u0627\u0628\u0648|\u0627\u0628\u064a|\u0627\u0628\u0627|\u0627\u0628\u0646|\u0628\u0646|\u0627\u0644\u0634\u064a\u062e|\u0627\u0644\u0627\u0645\u0627\u0645|\u0627\u0644\u0646\u0628\u064a|\u0631\u0633\u0648\u0644|\u0633\u0626\u0644|\u0633\u0627\u0644|\u0633\u0627\u0644\u062a) /u;
// A "fa-" welded to an article-led word, to "inna" or to "qad" (PIPES2 fix 10); group 1 is the word without it.
const OPENING_FA_RE = /^\u0641(\u0627\u0644[^\s]{2,}|[\u0625\u0627]\u0646(?:\u0647|\u0647\u0627|\u0647\u0645)?(?=\s)|\u0642\u062f(?=\s)|\u0644\u0642\u062f(?=\s))/u;
const QAD_SET = foldSet(['\u0648\u0642\u062f', '\u0641\u0642\u062f', '\u0642\u062f', '\u0648\u0644\u0642\u062f']);
// A plural past verb, folded: it ends in "-wa" (\u0639\u0644\u0644\u0648\u0627, \u0627\u0633\u062a\u062f\u0644\u0648\u0627).
const PLURAL_PAST_RE = /..\u0648\u0627$/u;
// A unit that names "this hadith" near its head points at a hadith: one must have gone out, or the question name it.
const THIS_HADITH_RE = /(?:^| )(?:[\u0648\u0641\u0628]?\u0647\u0630\u0627 \u0627\u0644\u062d\u062f\u064a\u062b|[\u0648\u0641\u0628]?\u0630\u0644\u0643 \u0627\u0644\u062d\u062f\u064a\u062b|\u0627\u0644\u062d\u062f\u064a\u062b \u0646\u0641\u0633\u0647|\u0627\u0644\u062d\u062f\u064a\u062b \u0627\u0644\u0645\u0630\u0643\u0648\u0631)(?= |$)/u;
export function pointsToHadith(text) {
  const words = normalizeArabic(String(text || '').replace(MARKS_RE, '')).split(' ').filter(Boolean).slice(0, 6).join(' ');
  return THIS_HADITH_RE.test(words);
}
const QUOTE_OPEN_RE = /^[\u00ab"\u201c\u201d\ufd3f]/u;
const MARKS_RE = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/gu;
// SPEED PIPES3 (A): the openings round 8 released with nothing before them, read as rules (folded words).
// A preposition carrying a pronoun right after the first word: "qala BIHI Ibn Baz", "dhahaba ILAYHI" -- the pronoun is the
// view or the person the unit before it named. "alayhi" before "al-salat / al-salam" is the Prophet's formula, not one.
const POINTER_PREP_SET = foldSetEarly(['\u0628\u0647', '\u0628\u0647\u0627', '\u0628\u0647\u0645\u0627', '\u0628\u0647\u0645', '\u0625\u0644\u064a\u0647', '\u0625\u0644\u064a\u0647\u0627', '\u0625\u0644\u064a\u0647\u0645',
  '\u0639\u0644\u064a\u0647', '\u0639\u0644\u064a\u0647\u0627', '\u0639\u0644\u064a\u0647\u0645', '\u0641\u064a\u0647', '\u0641\u064a\u0647\u0627', '\u0641\u064a\u0647\u0645\u0627', '\u0645\u0646\u0647', '\u0645\u0646\u0647\u0627', '\u0639\u0646\u0647', '\u0639\u0646\u0647\u0627', '\u0639\u0646\u0647\u0645', '\u0644\u0647', '\u0644\u0647\u0627', '\u0644\u0647\u0645',
  // ORDER 51 item 2: «ويجوز عندهم قبل الركوع…» -- the school is the one the unit before it named
  '\u0639\u0646\u062f\u0647\u0645', '\u0639\u0646\u062f\u0647', '\u0639\u0646\u062f\u0647\u0627', '\u0639\u0646\u062f\u0647\u0645\u0627']);
const FORMULA_AFTER_ALAYHI = foldSetEarly(['\u0627\u0644\u0635\u0644\u0627\u0629', '\u0627\u0644\u0633\u0644\u0627\u0645']);
// wa/fa + a word without the article + "anna / inna / bi-anna": a verb whose subject is only in the unit before it ("wa-dhakara
// anna" -- round 8, 16). The impersonal passives ("qila", "yuqal", "ruwiya") have no subject to point at.
const ANNA_SET = foldSetEarly(['\u0623\u0646', '\u0623\u0646\u0647', '\u0623\u0646\u0647\u0627', '\u0623\u0646\u0647\u0645', '\u0625\u0646', '\u0625\u0646\u0647', '\u0625\u0646\u0647\u0627', '\u0628\u0623\u0646', '\u0628\u0623\u0646\u0647', '\u0628\u0623\u0646\u0647\u0627', '\u0628\u0623\u0646\u0647\u0645']);
const IMPERSONAL_SET = foldSetEarly(['\u0642\u064a\u0644', '\u064a\u0642\u0627\u0644', '\u0631\u0648\u064a', '\u064a\u0631\u0648\u0649']);
// Measured over rounds 2-8 (section 4's list): the words before "fiha / 'alayhi" and before "anna / in" that are not a verb
// pointing back -- the relatives and "laysa" ("alladhi 'alayhi akthar al-'ulama'", "laysa fiha ijma'"), the particles
// ("wa-amma in ihtamala"), and the impersonal present ("wa-yanbaghi an yu'lam", "yajib", "yumkin"). An article-led word
// ("al-mas'ala fiha qawlan") and a dual or sound plural ("mas'alatan fihima") name the thing the pronoun points at.
const NOT_A_POINTING_VERB = foldSetEarly(['\u0644\u064a\u0633', '\u0644\u064a\u0633\u062a', '\u0645\u0627', '\u0645\u0645\u0627', '\u0645\u0646', '\u0645\u0645\u0646', '\u0643\u0644', '\u0628\u0639\u0636', '\u0623\u0645\u0627', '\u0625\u0630\u0627', '\u0644\u0648', '\u0644\u0648\u0644\u0627', '\u0643\u0645\u0627', '\u0625\u0644\u0627', '\u062d\u062a\u0649', '\u062b\u0645', '\u063a\u064a\u0631', '\u0625\u0630', '\u0644\u0645\u0627', '\u0628\u0644', '\u0623\u064a', '\u0644\u0627\u0628\u062f']);
const PLURAL_NOUN_RE = /^.{3,}(?:\u0627\u0646|\u0648\u0646|\u064a\u0646|\u0627\u062a)$/u;
const IMPERFECT_RE = /^[\u064a\u062a\u0646]/u;
// wa/fa, then a first letter carrying a damma: the passive ("wa-dhukira"), read before the marks are taken off.
const PASSIVE_HEAD_RE = /^[\u0648\u0641]?[\u0621-\u064a]\u064f/u;
// A speech verb whose only words before its colon or quotation are "in another place" or "also": the speaker is the unit
// before it's ("wa-qala fi mawdi' akhar:" -- round 8, 18). Raw text, marks removed.
// SPEED PIPES4 (E): "in another / a second / a third place", folded, anywhere between a speech verb and its colon.
const ANOTHER_PLACE_RE = / \u0641\u064a \u0645\u0648\u0636\u0639 (?:\u0627\u062e\u0631|\u062b\u0627\u0646|\u062b\u0627\u0646\u064a|\u062b\u0627\u0644\u062b) /u;
const SPEECH_FILLER_RE = /^(?:\u0641\u064a\s+\u0645\u0648\u0636\u0639\s+(?:\u0622\u062e\u0631|\u0627\u062e\u0631|\u062b\u0627\u0646|\u062b\u0627\u0644\u062b)|\u0623\u064a\u0636\u0627|\u0627\u064a\u0636\u0627|\u0643\u0630\u0644\u0643)\s*/u;
// A present-tense verb with its object pronoun as the first word: "wa-YUWADDIHUHU hadith Burayda" (round 8, 20) -- "it" is
// what the unit before it said. Raw letters: a folded "-ah" would also be every ta marbuta. A ta- noun of the taf'il form
// ("tanbih", "tawjih") is not one.
const VERB_OBJECT_RE = /^[\u064a\u062a][\u0621-\u064a]{2,}(?:\u0647|\u0647\u0627|\u0647\u0645\u0627|\u0647\u0645)$/u;
const TAFIL_RE = /^\u062a[\u0621-\u064a]*\u064a\u0647$/u;
// fa + an article-led noun ("fa-l-farqu anna ..." -- round 8, 22): it concludes from the unit before it. At the answer's head
// PIPES2 fix 10 takes the fa off (nothing is before it); later, it goes with the unit before it.
const FA_NOUN_RE = /^\u0641\u0627\u0644\S{2,}/u;
function foldSetEarly(words) { return new Set(words.map((w) => normalizeArabic(w))); }

/**
 * How a unit leans on the one before it (R5), from its opening words:
 *   'speech'     a speech verb with no named speaker after it (qala: / qala <<...), or qawluhu
 *                not followed by the name of God or the Prophet's salutation
 *   'quote'      it opens with a quotation mark or the Quranic ornate parenthesis
 *   'connector'  a connector, or a pronoun / demonstrative with wa/fa welded on
 *   'pronoun'    a bare pronoun or demonstrative (at the start of an answer it points at the question)
 *   'backref'    a preposition or conjunction joined to a demonstrative or a reference noun (C5); a
 *                demonstrative later in the unit (its own matn first, then "this hadith") is not one
 *   'referral'   ORDER 50 item 3: the opening points at the school or the saying the unit before it gave (pointsAtEarlierSentence): held after a held unit only
 *   'credit'     "from the hadith of X" / "in X's narration" at the head (SPEED PIPES fix 6): held after a
 *                held unit only
 *   'fa_noun'    fa + an article-led noun (SPEED PIPES3): held after a held unit; at the head the fa is taken off
 *   ''           none of these
 */

// ── ITEM B-2 (brain35, 2026-11-06; DIAG 35.4) · WHAT THE LOCK AND THE HOLD LEAVE BEHIND ──────────────────────────────
//
// (a) THE LOCK CUTS INSIDE A SENTENCE AND LEAVES THE FRAME. Measured on the delivered answers: «فأمّا لفظ «الجنة تحت
// أقدام الأمهات» … فقد.» (Q22), «أما من خرجه، فقد، كلهم من حديث أبي عاتكة» (Q32), «أمّا من خرّجه، فقد، وأبو داود،
// والنسائي، وابن ماجه…» (Q37). The lock removed the credit span and kept the frame that introduced it. Now: when the lock
// removed something and the text still carries such a frame, the frame's sentence goes -- unless a COLLECTOR LIST follows
// it, in which case the frame alone goes and the list is joined to its lead with a colon (Q37 keeps «أمّا من خرّجه: أبو
// داود والنسائي وابن ماجه وابن حبان والحاكم»). Nothing substantive left: the unit is held 'takhrij_emptied_frame'.
export const EMPTIED_FRAME_RE = /(?:^|\s)[وف]?(?:قد|فقد)\s*[،,.؛]|(?:^|\s)(?:وقد|فقد)\s+(?:عن|في)\s+[^\s]+\s*[:،]/u;
const EMPTIED_FRAME_LIST_RE = /^(?<lead>[^،,.؛]*?(?:من\s+خرّجه|من\s+خرجه|خرّجه|خرجه|رواه|أخرجه|اخرجه)[^،,.؛]*)[،,]\s*(?:[وف]?(?:قد|فقد))\s*[،,]\s*(?<list>.+)$/u;
const FRAME_ONLY_WORDS = new Set(['اما', 'واما', 'فاما', 'من', 'خرجه', 'رواه', 'اخرجه', 'قد', 'فقد', 'وقد', 'في', 'عن', 'له', 'لفظ', 'هذا', 'الحديث', 'حديث']);
/** The text with every emptied-frame sentence repaired or dropped. A sentence is a run up to [.؟!] or a line break. */
export function dropEmptiedFrameSentence(text) {
  const value = String(text == null ? '' : text);
  const pieces = value.split(/(?<=[.؟!])\s+|\n+/u);
  const kept = [];
  for (const piece of pieces) {
    const body = piece.trim();
    if (!body || !EMPTIED_FRAME_RE.test(body)) { if (body) kept.push(body); continue; }
    const list = EMPTIED_FRAME_LIST_RE.exec(body.replace(/[.؟!]\s*$/u, ''));
    if (list && collectionsNamed(list.groups.list, true).length) {
      const names = list.groups.list.replace(/^[وف]/u, '').replace(/\s*[.؟!]\s*$/u, '').trim();
      kept.push(list.groups.lead.trim() + ': ' + names + '.');
      continue;
    }
    // the frame's sentence goes whole
  }
  return kept.join('\n');
}
/** Is what remains of an emptied frame nothing but frame words (no claim, no name, no matn)? (The file's own
 *  onlyFunctionWords reads a different list: the function words of any unit.) */
export function onlyFrameWords(text) {
  const words = substanceWords(stripCitations(String(text || '')));
  if (!words.length) return true;
  return words.every((w) => FRAME_ONLY_WORDS.has(w));
}
// (b) AN OPENING WHOSE SUBJECT IS NOWHERE. «خالفه الملا علي القاري» (Q33, the answer's FIRST unit), «زاد أكثرهم» (Q32),
// «رواه أحمد بإسناد صحيح» after a released «رواه مسلم» (Q38): a verb carrying its object pronoun, or a plural verb with no
// subject, needs what came before it. Held unless the last two released sentences or the last released heading name the
// group or the man it points at.
const OBJECT_PRONOUN_VERB_RE = /^(?:خالف|وافق|رد|تعقب|ضعف|صحح|حسن|ايد|نقض|انتقد|اعترض|ناقش|خطا|صوب|اجاب|عارض)(?:ه|ها|هم|هما|هن)$/u;
// ITEM B-6 (brain35, 2026-11-06; DIAG VAGUE-START): «هذا المسؤولُ عنه…», «وهذا المذكورُ…», «وصاحبُ الكتاب يرى…» -- a
// demonstrative or «صاحب» standing for a man the answer may not name is nobody the reader can place: the writer's
// instruction now forbids the paraphrase, and a unit that opens on one is held as the dependent opening it is.
const VAGUE_PERSON_OPENING_RE = /^[وف]?(?:هذا|هذه|ذلك|تلك)\s+(?:ال)?(?:مسوول|مذكور|صاحب|شخص|رجل|كاتب|مولف)(?:\s|$)|^[وف]?صاحب\s+(?:ال)?(?:كتاب|مصدر|قناه|موقع|مقال)(?:\s|$)/u;
const SUBJECTLESS_PLURAL_NEXT = new Set(['اكثرهم', 'بعضهم', 'جمهورهم', 'كلهم', 'عامتهم', 'اكثر', 'بعض', 'جماعه']);
const GROUP_NAMED_RE = /(?:ال)?(?:حنفيه|احناف|مالكيه|شافعيه|حنابله|ظاهريه|جمهور|فقهاء|علماء|صحابه|تابعين|محدثين|اهل\s+العلم|اهل\s+الحديث)|(?:ال)?(?:حنفي|مالكي|شافعي|حنبلي|ظاهري)(?=\s|$)/u;
/** Does the unit say that no text was found (WRITER_NOT_FOUND, over the text without its vowels)? */
const statesNotFound = (text) => WRITER_NOT_FOUND.test(stripCitations(String(text || '')).replace(/[\u064b-\u0652]/gu, ''));
/** Does this text name a group or a man who could be the subject of an opening verb? */
export function namesASubject(text) {
  const folded = ' ' + normalizeArabic(String(text || '')) + ' ';
  return GROUP_NAMED_RE.test(folded) || NAMES_SOMEBODY_RE.test(folded);
}
/** 'object_pronoun' | 'subjectless_plural' | '' -- the B-2 (b) shapes, read at the unit's head only. */
export function subjectlessOpening(text) {
  const raw = String(text || '').replace(MARKS_RE, '').replace(/^[\s\-*•]+/u, '');
  if (!raw) return '';
  const words = normalizeArabic(raw).split(' ').filter(Boolean);
  const first = words[0] || '';
  const bare = /^[وف]./u.test(first) ? first.slice(1) : first;
  if (OBJECT_PRONOUN_VERB_RE.test(bare)) return 'object_pronoun';
  // ITEM B-6: a demonstrative or «صاحب» standing in for a man, with no name anywhere in the opening
  if (VAGUE_PERSON_OPENING_RE.test(normalizeArabic(raw)) && !NAMES_SOMEBODY_RE.test(' ' + normalizeArabic(raw) + ' ')) return 'vague_person';
  // a plural past verb carries its subject in its own pronoun («واستدلوا»، «قالوا»): what it points at is before the unit,
  // so the words AFTER it supply nothing (Q07's «واستدلوا بحديث ابن عباس» names the hadith's narrator, not the «they»).
  if (PLURAL_PAST_RE.test(bare) && bare.length >= 4) return 'subjectless_plural';
  if (bare.length >= 3 && bare.length <= 4 && SUBJECTLESS_PLURAL_NEXT.has(words[1] || '')) return 'subjectless_plural';
  return '';
}

// ── ITEM B-4 (brain35, 2026-11-06; DIAG 35.10) · A PARAGRAPH WHOSE CARD IS NOT UNDER IT SAYS WHERE IT CAME FROM ─────
// MEASURED (Q28 lines 14-17): an Ibn Baz paraphrase stood between Ibn Baz's own card and Ibn al-Arabi's book card with no
// mark of its own, and a reader attributes it to the card that follows. Cards are emitted after the unit that FIRST cites
// a row, so a unit citing a row already shown, deferred (BW2_CARDS_PER_UNIT, owedCards) or deduplicated gets none. Such a
// unit now ends with one short in-text mark: « — <publisher or author>» for a page row, « — <short book title>» for a book
// row, the first cited row's; nothing when a card follows the unit immediately, and nothing when it already ends on one.
const SOURCE_MARK = ' — ';
// ITEM 35 (brain35-5e G8): one or more stray stops at a unit body's head, each run followed by whitespace or the end (the leading
// whitespace before them is kept)
const STRAY_STOP_HEAD_RE = /^(\s*)(?:[.،؛]+(?:\s+|$))+/u;
const SOURCE_MARK_MAX = 40;
const ASKS_END_RE = /[?\u061f]/u;
const SPEECH_TURN_RE = /^[\u0648\u0641]?(?:\u0642\u0627\u0644(?:\u062a|\u0648\u0627|\u062a\u0627|\u0627)?|\u0642\u0644\u062a|\u0642\u0644\u0646\u0627|\u0627\u062c\u0627\u0628(?:\u062a)?)$/u;
const TELLING_WORDS = new Set(['له', 'لها', 'لهم', 'لهما', 'لي', 'لنا', 'النبي', 'الرسول', 'رسول', 'الله', 'صلى', 'عليه', 'وسلم', 'الصلاة', 'والسلام', 'نعم', 'لا'].map((word) => normalizeArabic(word)));
/** CC51 M: does this sentence go on with the telling before it (`told`: its words)? It opens on a verb of speech, and up to its colon it names nobody but the Prophet or one the telling has named. */
export function goesOnTelling(text, told) {
  const raw = String(text || '').replace(/\[\[[^\]]*\]\]/gu, ' ').replace(MARKS_RE, '').trim(); const words = normalizeArabic((/^[^:\n]{2,80}:/u.exec(raw) || [raw.split(/\s+/u).slice(0, 3).join(' ')])[0]).replace(/[^\p{L}\s]/gu, ' ').split(/\s+/u).filter(Boolean);
  if (!SPEECH_TURN_RE.test(words[0] || '')) return false;
  const known = new Set(normalizeArabic(String(told || '')).replace(/[^\p{L}\s]/gu, ' ').split(/\s+/u));
  return words.slice(1).every((word) => TELLING_WORDS.has(word) || known.has(word));
}
const SOURCE_MARK_TAIL_RE = /—\s*[^—\n]{2,40}\s*$/u;
// ITEM A-3 (b) / B-4 (brain35, 2026-11-06): ONE definition of the card-binding rule, read by the card emitter and by the
// source mark, so a card that will follow a unit and a mark that stands in for one can never disagree.
export function cardBindableRow(row) {
  return !!row && (row.kind === 'lib_book' || row.kind === 'fatwa' || row.kind === 'page' || row.kind === 'source');
}
export function cardSupportsUnit(row, unitText) {
  if (!cardBindableRow(row)) return true;
  return sentenceSupportedByText(String(unitText || '').replace(/\[\[[^\]]*\]\]/gu, ' '), pinnedTextOf(row) || String((row && row.title) || ''));
}
/** CC51 S: the same test, and beside it, of a fatwa, the man's own answer must not have ruled the other way (lib/cc51-ruled.js). A book's page tells of many men: its card is read as before, its author's credit in check. */
const cardSupportsUnitByAnswer = (row, unitText) => cardSupportsUnit(row, unitText) && !(!!row && row.kind === 'fatwa' && answerRefuses(row, String(unitText || '').replace(/\[\[[^\]]*\]\]/gu, ' ')));
const cardTestOf = (ownAnswer) => (ownAnswer ? cardSupportsUnitByAnswer : cardSupportsUnit);
// CC50 K (addendum 2, 2026-12-28): A MAN'S CARD IS READ AGAINST WHAT IS TOLD OF HIM. MEASURED (CC50-evidence/K-MEASURE.txt; LIVE38 question 3): a sentence that tells of eight men, each with his mark, was read
// whole against each man's page, and a page cannot hold the words of the seven others: two men named had no card. A sentence of two runs of marks or more is made of stretches: each run closes the words from the run
// before it, or from the sentence's opening, to it. A row supports the sentence, as before, or the stretch its own mark closes -- by the same test, whole. A stretch counts only where the reader was sent it: every
// word of it but the first (a joining letter goes at a head) stands in the text that goes out.
const MARK_RUNS_RE = /\[\[\s*\d+\s*\]\](?:[\s\u060c,]*\[\[\s*\d+\s*\]\])*/gu;
const wordsOfStretch = (text) => normalizeArabic(String(text || '')).replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/u).filter(Boolean);
/** The stretches of a written unit that were sent, each with the rows its marks name: [{ text, refs }]; none where the unit holds fewer than two runs of marks. */
export function markedStretches(body, sent) {
  const raw = String(body || ''); const out = []; let from = 0;
  for (const run of raw.matchAll(MARK_RUNS_RE)) { out.push({ text: raw.slice(from, run.index), refs: [...new Set(collectCited(run[0]))] }); from = run.index + run[0].length; }
  if (out.length < 2) return [];
  const words = new Set(wordsOfStretch(stripCitations(String(sent || ''))));
  return out.filter((one) => { const own = wordsOfStretch(one.text); return own.length > 1 && own.slice(1).every((word) => words.has(word)); });
}
// the catalogue names an edition, not only a book: «جامع العلوم والحكم ت الأرنؤوط» is the Arna'ut edition of «جامع العلوم
// والحكم», and a sentence's mark names the book.
// ITEM 35-D2 R1 (brain35-2 F7, 2026-11-07; owner: yes): an edition tail is the editor, the collector or the sharih after the
// title: « ت X», « بعناية X», « تحقيق X», « إعداد X», « جمع X», « جمعه X», « ترتيب X», « اعتنى به X», « - X» (one or two
// words). MEASURED (DIAG2 R1): FC-004526 «فتاوى نور على الدرب لابن باز بعناية الشويعر» reached the reader as «…بعناية…».
const EDITION_TAIL_RE = /\s+(?:ت|بعناية|تحقيق|إعداد|اعداد|جمع|جمعه|ترتيب|اعتنى\s+به|-)\s+\S+(?:\s+\S+)?\s*$/u;
// a connector the 40-character cut may leave at the end («… و الحج و» -- FC-004377, the one such title in the catalogue)
const CONNECTOR_END_RE = /\s+(?:و|ف|أو|في|على|عن|من|إلى|ل|ب|ك)\s*$/u;
// a word that introduces an editor AFTER the title's head: a CUT mark still carrying one is no mark. MEASURED on the whole
// catalogue (BRAIN35-FIX2-evidence/F7-census.out.txt): 31 titles OPEN on «تحقيق …» as their own first word («تحقيق رياض
// الصالحين للألباني», «تحقيق الإيمان لابن تيمية»), as «جمع الجوامع» and «تخريج أحاديث الإحياء» open on theirs, so the test
// reads the word only after the first; «جمع» and «تخريج» are not in the list at all.
const EDITORIAL_WORD_RE = /\S\s+(?:بعناية|تحقيق|إعداد|اعداد)(?=\s|$)/u;
// BRAIN-A C2 (2026-11-11; report BRAIN-XRAY section 6, row 24): THE WORD INSIDE THE BOOK'S OWN TITLE IS NOT AN EDITOR. MEASURED
// (BRAIN-A-evidence/C2-census.before.json): seven catalogue books got no source mark at all -- «أثر العلماء في تحقيق رسالة المسجد»,
// «منهج في إعداد خطبة الجمعة», «التدمرية: تحقيق الإثبات …» and four more -- because the floor below read the title's own noun as
// the word that introduces an editor. The word counts only when it does NOT stand straight after a preposition or a colon; a real
// editor's tail («… لابن باز بعناية الشويعر», «كتاب كذا تحقيق فلان») follows a noun or a name and is read as before.
const EDITORIAL_WORDS = new Set(['بعناية', 'تحقيق', 'إعداد', 'اعداد']);
const OWN_NOUN_LEADS = new Set(['في', 'إلى', 'الى', 'على', 'عن', 'من']);
function carriesEditorWord(value) {
  const words = String(value || '').split(/\s+/u).filter(Boolean);
  for (let i = 1; i < words.length; i += 1) {
    if (!EDITORIAL_WORDS.has(words[i])) continue;
    if (OWN_NOUN_LEADS.has(words[i - 1]) || /[:：]$/u.test(words[i - 1])) continue;
    return true;
  }
  return false;
}
// ITEM 35 (brain35-5g K2, 2026-11-09; DIAG7 K2, from our batches 7f12b338 F7): NO MARK ENDS ON A STUMP. MEASURED (DIAG7
// K2-mark-cut, preview Q8): «— بدائع الصنائع في» -- the tail drop read «ترتيب الشرائع» as an editor's tail; seven catalogue marks
// ended on a particle and more on a construct noun («أسرار», «… لنظم ما»). The closed list, compared folded (harakat, tatweel
// and punctuation off; the letters kept, so the name «علي» is not the preposition «على», which normalizeArabic would make it):
// a tail drop that leaves a mark ending on one of these words, or a single word, is refused (the title before the drop goes on
// through the cap, the short name and the cut); and a final mark still ending on one loses its trailing list words. «ترتيب» and
// «جمع» stay editor tails (the census shows them as real tails in eleven titles).
const STUMP_FOLD_RE = new RegExp('[^\\p{L}]|' + String.fromCharCode(0x640), 'gu');
const stumpFold = (word) => String(word || '').replace(STUMP_FOLD_RE, '');
const MARK_STUMP_WORDS = new Set(['في', 'على', 'عن', 'من', 'إلى', 'الى', 'و', 'أو', 'ما', 'شرح', 'نظم', 'لنظم'].map(stumpFold));
const isStumpWord = (word) => MARK_STUMP_WORDS.has(stumpFold(word));
const markEndsOnStump = (value) => { const words = String(value || '').trim().split(/\s+/u).filter(Boolean); return words.length > 0 && isStumpWord(words[words.length - 1]); };
function dropEditionTail(value) {
  const title = String(value || '').trim();
  const dropped = title.replace(EDITION_TAIL_RE, '').trim();
  if (dropped === title) return dropped;
  if (markEndsOnStump(dropped) || dropped.split(/\s+/u).filter(Boolean).length === 1) return title;
  return dropped;
}
function dropStumpEnd(mark) {
  const ellipsis = /…\s*$/u.test(mark);
  const words = String(mark || '').replace(/…\s*$/u, '').trim().split(/\s+/u).filter(Boolean);
  if (!words.length || !isStumpWord(words[words.length - 1])) return mark;
  while (words.length && isStumpWord(words[words.length - 1])) words.pop();
  return words.length ? words.join(' ') + (ellipsis ? '…' : '') : '';
}
// ITEM 35-D6 (brain35-5d F-D6a, 2026-11-09; DIAG5 D6): THE WORK'S SHORT NAME BEFORE THE CUT. MEASURED (DIAG5 H6, preview Q8 / Q12 /
// Q13): three library titles over SOURCE_MARK_MAX reached the reader cut with «…» («تخريج أحاديث الإحياء = المغني عن حمل…», «سلسلة
// الأحاديث الصحيحة وشيء من فقهها…», «المعاني البديعة في معرفة اختلاف أهل…»). A row bound to a catalogue work -- its record id is a
// catalogue id, or its title is a catalogue title -- is named by the work's SHORT NAME read off the catalogue title's own shape:
// «A = B» (two names of one work) -> the first name that fits; «X في Y» -> X; «X وشيء / ويليه / وال… Y» (a second clause) -> X. The
// head must be two words and eight letters at least and fit the cap; a row with no catalogue work, or a title with none of these
// shapes, keeps today's cut. workOf() takes the edition marks off (one card key per work) and cannot shorten, so the name is read here.
const WORK_SECOND_CLAUSE_RE = /^(?:وال|ويلي|وبذيل|وبهامش|ومع|وشيء|وهو|وهي|وما|وتخريج|وشرح|وفوائد|وزيادات|وزوائد|وذيل)/u;
let CATALOG_WORKS = null;
function catalogueWorks() {
  if (!CATALOG_WORKS) {
    CATALOG_WORKS = { byId: new Map(), titles: new Set() };
    for (const entry of LIB_CATALOG) {
      CATALOG_WORKS.byId.set(entry[0], entry);
      CATALOG_WORKS.titles.add(String(entry[1]).replace(/\s+/gu, ' ').trim());
    }
  }
  return CATALOG_WORKS;
}
// Index whole catalogue titles and authors. Only an established short title at
// a word boundary can identify an edition by its shorter name.
let creditIndex;
function catalogueCreditIndex() {
  if (creditIndex) return creditIndex;
  const titles = new Map(), authors = new Map();
  const shortNames = new Set(SHORT_NAMES.map(normalizeArabic));
  const add = (map, name, id) => {
    if (!name) return;
    if (!map.has(name)) map.set(name, new Set());
    map.get(name).add(id);
  };
  for (const [id, title, author] of LIB_CATALOG) {
    const name = normalizeArabic(title);
    add(titles, name, id);
    add(authors, normalizeArabic(author), id);
    let prefix = '';
    for (const word of name.split(' ')) {
      prefix = prefix ? prefix + ' ' + word : word;
      if (shortNames.has(prefix)) add(titles, prefix, id);
    }
  }
  creditIndex = { titles, authors };
  return creditIndex;
}

// A cited passage can itself report the scholar. Compare the statement with
// the very sentence naming him, excluding his name from the support words.
function carriesReportedCredit(row, name, statement) {
  const needle = ' ' + name + ' ';
  const claim = ' ' + normalizeArabic(statement) + ' ';
  const at = claim.indexOf(needle);
  if (at < 0) return false;
  const withoutName = claim.replace(needle, ' ').trim();
  const afterName = claim.slice(at + needle.length).trim();
  return pinnedTextOf(row).split(/[.!?\u061f\u061b\n]+/u).some((sentence) => {
    const source = ' ' + normalizeArabic(sentence) + ' ';
    if (!source.includes(needle)) return false;
    const evidence = source.replaceAll(needle, ' ');
    return (withoutName && sentenceSupportedByText(withoutName, evidence))
      || (afterName && sentenceSupportedByText(afterName, evidence));
  });
}

function unboundCatalogueCredit(authority, boundRows, statement) {
  const name = normalizeArabic(authority);
  if (!name) return false;
  const { titles, authors } = catalogueCreditIndex();
  const works = titles.get(name);
  const byAuthor = statement ? authors.get(name) : null;
  if (!works && !byAuthor) return false;
  return !boundRows.some((row) => {
    if (row.kind === 'lib_book') {
      const id = bookIdOf(row.recordId || row.subjectId || row.bookId || row.id);
      const ids = id ? [id] : titles.get(normalizeArabic(row.bookTitle || row.title)) || [];
      for (const key of ids) if (works?.has(key) || byAuthor?.has(key)) return true;
    }
    return byAuthor && carriesReportedCredit(row, name, statement);
  });
}
function catalogueWorkTitle(row) {
  const works = catalogueWorks();
  const byId = works.byId.get(bookIdOf(row && row.recordId));
  if (byId) return byId[1];
  const title = String((row && row.bookTitle) || '').replace(/\s+/gu, ' ').trim();
  return CATALOG_WORKS.titles.has(title) ? title : '';
}
/** The short name of the catalogue work a lib_book row is bound to, read off the catalogue title's shape; '' when there is none. */
export function workShortName(row, max = SOURCE_MARK_MAX) {
  const title = workOf(catalogueWorkTitle(row));
  if (!title) return '';
  const clean = (value) => dropEditionTail(value).replace(/\s+/gu, ' ').trim();
  const fits = (value) => value.length <= max && value.split(' ').length >= 2 && value.replace(/\s/gu, '').length >= 8
    && !/^(?:و|ف|أو)\s/u.test(value) && !EDITORIAL_WORD_RE.test(value);
  if (title.includes('=')) {
    for (const side of title.split(/\s*=\s*/u).map(clean)) if (fits(side)) return side;
    return '';
  }
  const words = clean(title).split(' ');
  for (let i = 2; i < words.length; i += 1) {
    if (words[i] === 'في' || WORK_SECOND_CLAUSE_RE.test(words[i])) { const head = words.slice(0, i).join(' '); return fits(head) ? head : ''; }
  }
  return '';
}
// ITEM 35 (brain35-5e G10, 2026-11-09; DIAG6 G10, from our batches 4753fea7): NO SOURCE MARK THAT REPEATS THE WORK ITS SENTENCE
// ALREADY NAMES. MEASURED (DIAG6 G10-mark-repeats-book, preview Q3): «البخاري في صحيحه — صحيح البخاري» and five more lines -- each
// row's card was deferred (A-3 b) or refused by the cap, and the mark appended the row's own title, the work the line names. The
// mark's distinctive words: the mark folded (normalizeArabic) and split on spaces, a leading «و» dropped, a leading «لل» read as
// «ال», minus the genre words and the particles below. When that set is not empty and EVERY word of it stands in the unit as a
// whole word (folded the same way; one proclitic «و ف ب ل ك» before it, or «لل» before an article word), the unit names the work.
// Claude's ruling: every distinctive word, the article kept («حق المسلم على المسلم» keeps «— صحيح مسلم»; «قال البخاري: …» keeps
// «— التاريخ الكبير للبخاري»).
const MARK_GENRE_WORDS = new Set(['صحيح', 'سنن', 'مسند', 'مصنف', 'موطأ', 'معجم', 'جامع', 'مستدرك', 'كتاب', 'الكبرى', 'الصغرى', 'الكبير', 'الصغير', 'الأوسط']
  .flatMap((w) => { const f = normalizeArabic(w); const bare = f.startsWith('ال') ? f.slice(2) : f; return [bare, 'ال' + bare]; }));
const MARK_PARTICLES = new Set(['ابن', 'بن', 'أبو', 'أبي', 'أبا', 'أم', 'بنت', 'في', 'من', 'على', 'عن', 'إلى'].map((w) => normalizeArabic(w)));
const markWordForm = (w) => {
  let x = w;
  if (x.length > 2 && x.startsWith('و')) x = x.slice(1);
  if (x.length > 3 && x.startsWith('لل')) x = 'ال' + x.slice(2);
  return x;
};
export function markDistinctiveWords(mark) {
  return normalizeArabic(mark).split(' ').filter(Boolean).map(markWordForm).filter((w) => w && !MARK_GENRE_WORDS.has(w) && !MARK_PARTICLES.has(w));
}
export function unitNamesWork(unit, mark) {
  const words = markDistinctiveWords(mark);
  if (!words.length) return false;
  const tokens = new Set(normalizeArabic(String(unit || '').replace(/\[\[[^\]]*\]\]/gu, ' ')).split(' ').filter(Boolean));
  const stands = (w) => tokens.has(w)
    || [...'وفبلك'].some((p) => tokens.has(p + w))
    || (w.startsWith('ال') && tokens.has('لل' + w.slice(2)));
  return words.every(stands);
}
/** The short mark a row is named by: a page row by its publisher or author, a book row by its book title. */
export function shortSourceMark(row, { whole = false } = {}) { // (CC40 C2: `whole` -- the name is not cut at the cap; every other rule of the mark stands)
  if (!row) return '';
  // an encyclopedia row carries no publisher and no author: its name is the head of its own title, before the « — » the
  // row builder welds the article onto («الموسوعة الفقهية الكويتية — القول بلا علم»)
  if (row.kind === 'encyclopedia') return String(row.title || '').split('—')[0].replace(/\s+/gu, ' ').trim();
  const clean = (value) => String(value || '').replace(/\s+/gu, ' ').trim();
  let mark = '';
  if (row.kind === 'fatwa' || row.kind === 'page' || row.kind === 'source') {
    // ITEM 35-D2 R1 (brain35-2 F7): a fatwa-store page is named by its publisher or its scholar
    mark = clean(row.publisher || row.scholar || '');
  } else if (row.kind === 'lib_book' && isFatwaKindBook(row) && clean(row.author) && resolveFatwaScholar(clean(row.author))) {
    // ITEM 35-D2 R1 (brain35-2 F7): a roster scholar's own book (the catalogue's fatwa kind, whose author field IS the
    // scholar) is named by the scholar, never by an edition title («فتاوى نور على الدرب لابن باز بعناية الشويعر» -> «ابن باز»)
    mark = clean(row.author);
  } else {
    // «جامع العلوم والحكم ت الأرنؤوط» is the catalogue's name for the edition; the book is «جامع العلوم والحكم».
    const book = row.kind === 'lib_book' ? dropEditionTail(row.bookTitle) : '';
    const name = String((row.kind === 'lib_book' ? (book || row.author) : (row.publisher || row.author || row.scholar)) || '').trim();
    mark = clean(name || book);
  }
  if (!mark) return '';
  // ITEM 35-D6 (brain35-5d F-D6a): a book mark over the cap is the work's short name when the catalogue title yields one; else the cut.
  const short = row.kind === 'lib_book' && mark.length > SOURCE_MARK_MAX ? workShortName(row) : '';
  if (short) mark = short;
  // ITEM 35-D2 R1 (brain35-2 F7): the cut lands on a word and drops a trailing connector; the result is no mark at all when
  // fewer than three letters remain, when it opens on a conjunction, or when the CUT text still carries an editor's word.
  // ITEM 35 (brain35-5g K2): whatever step produced it (the tail drop, the short name, the cut), a mark ending on a stump word loses
  // its trailing stump words; none left, no mark. Before the cut on the mark; after it on a cut whose own connector drop has nothing
  // left to read (\u00ab\u2026 \u0623\u062d\u0627\u062f\u064a\u062b \u0634\u0631\u062d\u2026\u00bb: FC-002016) -- the cut's connector drop stays the one that reads a cut's trailing connector.
  mark = dropStumpEnd(mark);
  if (!mark) return '';
  const cutRaw = whole !== true && mark.length > SOURCE_MARK_MAX ? mark.slice(0, SOURCE_MARK_MAX).replace(/\s+\S*$/u, '').replace(CONNECTOR_END_RE, '') + '\u2026' : mark;
  const cut = cutRaw !== mark && !CONNECTOR_END_RE.test(cutRaw.replace(/\u2026$/u, '')) ? dropStumpEnd(cutRaw) : cutRaw;
  if (!cut) return '';
  const letters = cut.replace(/[\u2026\s]/gu, '');
  if (letters.length < 3 || /^(?:و|ف|أو)\s/u.test(cut) || carriesEditorWord(cut)) return '';
  return cut;
}

// ITEM 35-D4 C6 (b) (brain35-5 Z7, 2026-11-08; owner decision 2026-11-08: an evidence block follows its stance): an evidence
// block names its STANCE, not a speaker -- «من أدلة القائلين بالوجوب» stands on the view it argues for. The closed list, read on
// the folded text: «(و)من أدلة القائلين بـX», «(و)أدلة القائلين بـX», «(و)من حجج القائلين بـX», «(و)من أدلة القول الأول/الثاني …»,
// «(و)أدلة القول …». MEASURED (DIAG4 H6, preview Q23): «من أدلة القائلين بالوجوب: …» went out while the second view (الوجوب) was
// held, so the reader saw the evidence of a view never shown. «أدلة هذا القول» stays the referral it already is.
const EVIDENCE_OPENING_RE = /^[وف]?(?:من\s+)?(?:ادله|حجج|دليل|حجه)\s+(?:القايلين\s+ب(\S+)|القول\s+(الاول|الثاني|الثالث|الرابع|الخامس|الاخر))(?=\s|$)/u;
// the stance word families (folded): the evidence of «الوجوب» is released when a released sentence or the last released heading
// says واجب / وجوب / يجب; an unlisted stance word is sought as itself.
const STANCE_FAMILIES = Object.freeze({ وجوب: ['واجب', 'وجوب', 'يجب'], سنيه: ['سنه', 'مسنون'], تحريم: ['حرام', 'محرم', 'يحرم'], كراهه: ['مكروه', 'يكره'], جواز: ['جايز', 'يجوز'], استحباب: ['مستحب', 'يستحب'] });
/** ITEM 35-D4 C6 (b) (brain35-5 Z7): has the stance an evidence unit argues for gone out? (true for a unit that is no evidence opening) */
export function stanceReleasedFor(unitText, releasedText) {
  const m = EVIDENCE_OPENING_RE.exec(normalizeArabic(String(unitText || '').replace(MARKS_RE, '')));
  if (!m) return true;
  const out = ' ' + normalizeArabic(String(releasedText || '')) + ' ';
  if (m[2]) return out.includes(' القول ' + m[2] + ' ') || out.includes(' ' + m[2] + ' ') || out.includes(' و' + m[2] + ' ') || out.includes(' ف' + m[2] + ' ');
  const stance = m[1].replace(/^ال/u, '').replace(/[هة]$/u, 'ه');
  const family = STANCE_FAMILIES[stance] || [stance];
  return family.some((w) => new RegExp('(?:^|\\s)(?:ال|و|وال|ف|فال|ب|بال|لل|ك|كال)?' + w + '(?:ه|ا|ان|ين|ات|ون|تان|تين)?(?=\\s|$)', 'u').test(out));
}
export function dependentKind(text) {
  const raw = String(text || '').replace(MARKS_RE, '').replace(/^[\s\-*\u2022]+/u, '');
  if (!raw) return '';
  if (QUOTE_OPEN_RE.test(raw)) return 'quote';
  const words = normalizeArabic(raw).split(' ');
  const first = words[0] || '';
  const bare = /^[\u0648\u0641]./u.test(first) ? first.slice(1) : first;
  if (SPEECH_SET.has(first) || SPEECH_SET.has(bare)) {
    const head = /^[^\s:\uff1a\u00ab"\u201c\ufd3f]*/u.exec(raw)[0];
    const after = raw.slice(head.length).trimStart();
    if (!after || /^[:\uff1a\u00ab"\u201c\ufd3f]/u.test(after)) return 'speech';
    // SPEED PIPES3 (A): "wa-qala fi mawdi' akhar:" -- nobody named before the colon.
    const rest = after.replace(SPEECH_FILLER_RE, '');
    if (rest !== after && /^[:\uff1a\u00ab"\u201c\ufd3f]/u.test(rest)) return 'speech';
    // SPEED PIPES4 (E, order section 5): MEASURED (round 9, 19, the first unit held): "wa-qala al-Nawawi fi mawdi' akhar:
    // ..." went out first. A sayer is named, but "in another place" points to a first place that has to come out before
    // it: 'backref' -- held at the head and after a held unit, out after a unit that went out.
    if (ANOTHER_PLACE_RE.test(' ' + normalizeArabic(after.split(/[:\uff1a\u00ab"\u201c\ufd3f]/u)[0]) + ' ')) return 'backref';
  }
  if (first === QAWLUHU_F || bare === QAWLUHU_F) {
    if (!QAWLUHU_NAMED_SET.has(words[1] || '')) return 'speech';
  }
  // ITEM 35-D4 C6 (b) (brain35-5 Z7): an evidence block names its stance, not a speaker -- read before the connector test
  if (EVIDENCE_OPENING_RE.test(words.join(' '))) return 'evidence';
  if (CONNECTOR_SET.has(first) || CONNECTOR_PAIR_SET.has(words.slice(0, 2).join(' '))) return 'connector';
  // C5: read at the head only -- the unit's opening words, bare or with wa/fa taken off.
  const joined = first !== bare ? [bare, ...words.slice(1)] : null;
  if (BACKREF_ANY_W.some((p) => opensWith(words, p) || (joined && opensWith(joined, p)))
    || (joined && BACKREF_JOINED_W.some((p) => opensWith(joined, p)))) return 'backref';
  if (pointsAtEarlierSentence(words, bare)) return 'referral'; // ORDER 50 item 3: held after a held unit only (as 'credit' is), never for want of a unit before it
  if (CREDIT_W.some((p) => opensWith(words, p) || (joined && opensWith(joined, p)))) return 'credit';
  // SPEED PIPES2 fix 9 (item 5): an opening whose subject or object is only in the unit before it -- 'implicit'.
  // MEASURED (round 7): 10-a opened on "wa-'allalu dhalika bi-annahu" (a plural verb with no subject, and "that");
  // 16 had "wa-rajjaha al-thani." and "wa-qarrara dhalika" citing another book than the unit before; 7 had
  // "wa-qad istadalla bi-hadha al-hadith nafsihi" with no hadith before it.
  //   * wa/fa + a plural past verb;  * wa/fa + a word, then a demonstrative or a pick ("al-thani");
  //   * "qad" + a verb, then a pointer (C5's BACKREF_ANY or a demonstrative) -- 'backref'.
  if (first !== bare && bare.length >= 4 && PLURAL_PAST_RE.test(bare)) return 'implicit';
  // A noun before the demonstrative (\u00aband the meaning of THIS\u00bb, \u00aband the proof of THAT\u00bb) points at a thing, not a speaker.
  if (first !== bare && PICK_SET.has(words[1] || '')) return 'implicit';
  if (first !== bare && POINTER_OBJECT_SET.has(words[1] || '')) return 'backref';
  if (QAD_SET.has(first) && words.length > 2 && (BACKREF_ANY_W.some((p) => opensWith(words.slice(2), p)) || POINTER_OBJECT_SET.has(words[2]))) return 'backref';
  if (first !== bare && PRONOUN_SET.has(bare)) return 'connector';
  if (PRONOUN_SET.has(first)) return 'pronoun';
  // SPEED PIPES3 (A, order EZIK-SPEED-PIPES3-ORDER-2026-09-28 section 4): an opening that needs what came before it follows
  // what it points to, or is held. MEASURED (round 8, replayed at 1268bcd and a720cd7): five openings went out with nothing
  // before them, or after what they compare had not come out, and no rule of R5, C5 or PIPES2 fix 9 read them:
  //   3 "qala bihi Ibn Baz ..." (first unit)        -- a preposition with a pronoun after the verb: 'backref'
  //   16 "wa-dhakara anna al-fuqaha' ..." (first)   -- wa + a verb, then "anna": its subject is before it: 'backref' (fix 9's
  //                                                    same-row test was measured on plural verbs only; not taken here)
  //   18 "wa-qala fi mawdi' akhar: ..." (first)     -- above, a speech verb with nobody named: 'speech'
  //   20 "wa-yuwaddihuhu hadith Burayda" (first)    -- a verb with its object pronoun: 'backref'
  //   22 "fa-l-farqu anna ..." (after a card)       -- fa + an article-led noun: 'fa_noun'
  const maybeVerb = !bare.startsWith('\u0627\u0644') && !NOT_A_POINTING_VERB.has(bare) && !PLURAL_NOUN_RE.test(bare);
  // Bare (no wa/fa), only a speech verb or a three-letter past verb: C5 pins that a bare noun ("qarib minhu") does not point back.
  const bareVerb = first !== bare || SPEECH_SET.has(bare) || bare.length === 3;
  // ITEM 35-D3 D6 (i) (brain35-3 X9): a verb of three to five letters (wa/fa or not) + a demonstrative as the second word -> 'backref'
  // (held after a held unit by R5, at the head by C5). Not the bareVerb test above: «استدل» and «يكون» are neither speech verbs
  // nor three letters, and they are the measured shapes.
  if (words.length > 1 && maybeVerb && bare.length >= 3 && bare.length <= 5 && DEMONSTRATIVE_AFTER_VERB_SET.has(words[1] || '') && !IMPERSONAL_SET.has(bare)
    && !QUESTION_SUBJECT_AFTER_DEMONSTRATIVE.has((words[2] || '').replace(/[،,.؛:]+$/u, ''))) return 'backref';
  if (words.length > 1 && POINTER_PREP_SET.has(words[1]) && maybeVerb && bareVerb && !CONNECTOR_SET.has(bare)
    && !(words[1] === normalizeArabic('\u0639\u0644\u064a\u0647') && FORMULA_AFTER_ALAYHI.has(words[2] || ''))) return 'backref';
  // A passive written with its damma ("wa-dhukira anna" -- round 6, 21) has no subject to point at.
  const passive = PASSIVE_HEAD_RE.test(String(text || '').trimStart());
  if (first !== bare && bare.length >= 3 && maybeVerb && !IMPERFECT_RE.test(bare) && ANNA_SET.has(words[1] || '') && !IMPERSONAL_SET.has(bare) && !passive) return 'backref';
  const rawFirst = raw.split(/\s+/u)[0].replace(/[^\u0621-\u064a]/gu, '');
  const rawBare = /^[\u0648\u0641]/u.test(rawFirst) && rawFirst.length > 4 ? rawFirst.slice(1) : rawFirst;
  if (VERB_OBJECT_RE.test(rawBare) && !TAFIL_RE.test(rawBare)) return 'backref';
  if (FA_NOUN_RE.test(first)) return 'fa_noun';
  return '';
}

// CC46 A (2026-12-27): A VERB WITH NO NAME IS CHECKED AGAINST THE MAN BEFORE IT. MEASURED (CC46-evidence/A-SUBJECT.txt): the reader takes "wa-afta bi-anna", "wa-dhakara
// anna" for the last man named in what went out; in the saved live replies two such units rested on another man's page (LIVE35 Q11b: after Ibn Baz, on al-Barrak's; LIVE21:
// after Abu Hanifa, on a contemporary's). The row carries its sayer in its own fields; the four functions below compare the two and read no list of words.
/** Does this unit open on a reporting verb with nobody named? The openings dependentKind reads ("wa-qala aydan:", wa + a past verb + "anna"), wa alone, one man's verb. */
export function reportsWithNoName(text) {
  const said = String(text || '').replace(/\[\[[^\]]*\]\]/gu, ' ').replace(/^[\s\-*\u2022]+/u, ''); // (with its marks: a passive is known by its damma)
  const raw = said.replace(MARKS_RE, '');
  const words = normalizeArabic(raw).split(' ').filter(Boolean);
  if (!/^\u0648../u.test(words[0] || '')) return false;
  const bare = words[0].slice(1);
  const kind = dependentKind(said);
  if (kind === 'speech') return SPEECH_SET.has(bare) && !/(?:\u0648\u0627|\u0648\u0646|\u0646\u0627|\u062a)$/u.test(bare);
  if (kind !== 'backref' || !ANNA_SET.has(words[1] || '') || bare.length > 5) return false; // (three to five letters, as dependentKind's own verb before a demonstrative)
  // "an" before a present verb asks for a deed ("wa-'alayka an tusalli"), a bare alif opens an order ("wa-i'lam anna"), and "-ha" is no man's verb
  return !(/^\u0628?\u0627\u0646$/u.test(words[1]) && IMPERFECT_RE.test(words[2] || '')) && !/^\u0648\u0627/u.test(raw) && !/\u0647\u0627$/u.test(bare);
}
/** Whose words a row holds, by its own fields: a book's author (never a compiler's), a fatwa's or a page's scholar where the roster knows him; '' where it names no man. */
export function sayerOfRow(row) {
  const one = (value) => String(value == null ? '' : value).replace(/\s+/gu, ' ').trim();
  if (!row) return '';
  if (row.kind === 'lib_book') return row.authorRole === 'compiler' || authorRoleOf(row.recordId) === 'compiler' ? '' : one(row.author);
  if (row.kind !== 'fatwa' && row.kind !== 'page' && row.kind !== 'source' && row.kind !== 'lesson') return '';
  return [row.publisher, row.scholar].map(one).find((name) => name && resolveFatwaScholar(name)) || '';
}
// CC55 B (2026-12-29): DOES A PARAGRAPH LIMIT THE ONE BEFORE IT? It opens on "but" or "except", on "as for" and a case («أما إذا ...», «أما من ...»), or on "as for" and a thing the paragraph before it speaks of («وأما السفر القصير»
// after the long one). Read by its first words and by the words of the one before; a list's item and a heading are none.
const LIMIT_BUT = /^[\u0648\u0641]?(?:\u0644\u0643\u0646|\u063a\u064a\u0631 \u0627\u0646|\u0628\u064a\u062f \u0627\u0646|\u0627\u0644\u0627 (?:\u0627\u0646|\u0627\u0630\u0627|\u0645\u0646)|\u0645\u0627 \u0644\u0645|\u064a\u0633\u062a\u062b\u0646\u064a)(?= |$)/u; // but, except that, except if, unless, "is excepted"
const LIMIT_CASE = /^(?:\u0627\u0630\u0627|\u0627\u0646|\u0644\u0648|\u0641\u064a \u062d\u0627\u0644\u0647?|\u0645\u0646(?! (?:\u062c\u0647\u0647|\u062d\u064a\u062b|\u0646\u0627\u062d\u064a\u0647)))(?= |$)/u; // if, where, in the case of, who (not "with regard to")
export function limitsTheOneBefore(text, before) {
  const said = normalizeArabic(stripCitations(String(text || '')).replace(/[^\p{L}\p{M}\s]+/gu, ' ')).trim(); if (LIMIT_BUT.test(said)) return true;
  const rest = /^[\u0648\u0641]?\u0627\u0645\u0627 (.+)$/u.exec(said); if (!rest) return false; if (LIMIT_CASE.test(rest[1])) return true;
  const thing = (/^\u0627\u0644[\p{L}]{3,}(?= |$)/u.exec(rest[1]) || [''])[0]; // (a thing named with its article: no man, no school of his)
  return !!thing && (' ' + normalizeArabic(stripCitations(String(before || '')).replace(/[^\p{L}\p{M}\s]+/gu, ' ')) + ' ').split(' ').some((w) => w === thing || w.replace(/^[\u0648\u0641\u0628\u0643]/u, '') === thing || w === thing.slice(2) || w === '\u0644\u0644' + thing.slice(2));
}
// CC55 U2 (2026-12-29): AND ONE THAT OPENS ON A CASE OF ITS OWN. MEASURED (LIVE43 question 2; lead-att.mjs): the maintenance of a woman divorced for good was denied in four paragraphs and the pregnant woman, who has it, was the fifth: "as for the
// pregnant woman, hers is ...", "and if she is pregnant ..." fell for want of a place, and she was told that nothing is due to her. It opens on "if", or on "as for" / "and the" and somebody, with what is due to her or from her after it.
const CASE_IF = /^[\u0648\u0641]?(?:\u0627\u0630\u0627|\u0627\u0646|\u0644\u0648) (?:\u0643\u0627\u0646\S*|\u0644\u0645|\p{L}+)(?= |$)/u; // and if, so if
const CASE_WHO = /^(?:[\u0648\u0641]?\u0627\u0645\u0627 |\u0648)\u0627\u0644\p{L}{3,}(?: \p{L}+){0,3}? \u0641?(?:\u0644\u0647(?:\u0627|\u0645|\u0646|\u0645\u0627)?|\u0639\u0644\u064a\u0647(?:\u0627|\u0645|\u0646|\u0645\u0627)?|\u0644\u0627|\u0644\u064a\u0633\S*|\u062a\u062c\u0628|\u064a\u062c\u0628|\u064a\u062c\u0648\u0632|\u062a\u062c\u0648\u0632|\u064a\u0644\u0632\u0645\S*|\u062a\u0644\u0632\u0645\S*)(?= |$)/u; // as for the ..., hers is; upon him; not; it is due, allowed, binding
const CASE_DUE = / \u0641?(?:\u0644\u0647(?:\u0627|\u0645|\u0646|\u0645\u0627)?|\u0639\u0644\u064a\u0647(?:\u0627|\u0645|\u0646|\u0645\u0627)?|\u0644\u0627|\u0644\u064a\u0633\S*|\u062a\u062c\u0628|\u064a\u062c\u0628|\u064a\u062c\u0648\u0632|\u062a\u062c\u0648\u0632|\u064a\u0644\u0632\u0645\S*|\u062a\u0644\u0632\u0645\S*)(?= |$)/u; // what is due in it: one that says none ("if you want more, ask") rules nothing
export const rulesACase = (text) => CASE_DUE.test(normalizeArabic(stripCitations(String(text || '')).replace(/[^\p{L}\p{M}\s]+/gu, ' ')).trim());
export function opensOnACase(text) { const said = normalizeArabic(stripCitations(String(text || '')).replace(/[^\p{L}\p{M}\s]+/gu, ' ')).trim(); return CASE_IF.test(said) || CASE_WHO.test(said); }
/** (CC47 B) One key a sayer: the man by the row's own fields, under the roster's one name for him; where the row names no man, the work it is of. */
export function sayerKeyOf(row) {
  if (!row) return '';
  const sayer = sayerOfRow(row); const known = sayer ? resolveFatwaScholar(sayer) : null;
  if (sayer) return 'man:' + (known ? known.canonicalId : normalizeArabic(sayer));
  if (row.kind === 'encyclopedia') return 'work:encyclopedia';
  if (row.kind === 'lib_book') return 'work:' + String(row.subjectId || bookIdOf(row.recordId || row.id) || row.title || '');
  return 'work:' + (normalizeArabic(String(row.publisher || row.scholar || '')) || String(row.url || row.recordId || row.title || ''));
}
/** The words of a man's name that are his: not a kunya's, a lineage's or a title's word (NAMES_SOMEBODY_RE reads those), nor a word of two letters. */
const ownNameWords = (name) => normalizeArabic(String(name || '')).split(' ').filter((w) => w.length >= 3 && !NAMES_SOMEBODY_RE.test(' ' + w + ' '));
/** Is this sayer told of in these words: a word of his name stands there, with its article or without, bare or behind a welded letter; or a name the roster knows him by? */
export function namedIn(sayer, text) {
  const bare = (w) => w.replace(/^\u0627\u0644(?=..)/u, '');
  const there = new Set(normalizeArabic(String(text || '')).split(' ').flatMap((w) => (/^[\u0648\u0641\u0628\u0644\u0643]/u.test(w) ? [w, w.slice(1)] : [w])).map(bare));
  if (ownNameWords(sayer).some((w) => there.has(bare(w)))) return true;
  const known = resolveFatwaScholar(sayer);
  const words = ' ' + normalizeArabic(String(text || '')) + ' ';
  return !!known && known.aliases.some((alias) => alias.includes(' ') && words.includes(' ' + alias + ' '));
}
/** What went out, for the next unit: from the last unit that names a man, that unit and those after it, with the sayers of the rows they cite. */
export function manBefore(last, text, cited) {
  const sayers = [...new Set((cited || []).map(sayerOfRow).filter(Boolean))];
  // (a unit that tells of the Prophet, peace be upon him, takes nobody's place: the man told of before it is still the one a scholar's verb would mean)
  const names = (NAMES_SOMEBODY_RE.test(' ' + normalizeArabic(String(text || '')) + ' ') && !frameNamesProphet(text)) || sayers.some((name) => namedIn(name, text));
  return names || !last ? { text: String(text || ''), sayers, known: names || sayers.length > 0 } : { text: last.text + '\n' + text, sayers: [...new Set([...last.sayers, ...sayers])], known: last.known || sayers.length > 0 };
}
/** The last heading of a text that went out ('' where it has none). */
const lastHeadOf = (text) => (String(text || '').match(/^#{2,4}\s+.*$/gmu) || []).pop() || '';
// CC47 N (2026-12-27): A VERB WITH NO NAME GETS ITS MAN'S NAME. MEASURED (CC47-evidence/N-MEASURE.txt): part A holds such a unit and a true ruling is lost with it (LIVE35 Q11b),
// and it does not see "wa-qala aydan fi fatwa ukhra:" (LIVE36 Q1), which followed Ibn Jibrin's name over Ibn Uthaymin's page.
/** (a) Does the unit open on wa + one man's verb of saying and come to its colon or its quotation with nobody named? The words between are not read against a list. */
export function namelessToItsWords(text) {
  const raw = String(text || '').replace(/\[\[[^\]]*\]\]/gu, ' ').replace(MARKS_RE, '').replace(/^[\s\-*\u2022]+/u, '');
  const opening = /^\u0648([^\s:\uff1a\u00ab"\u201c\ufd3f]{2,})[ \t\u00a0]+([^.\u061f!\n:\uff1a\u00ab"\u201c\ufd3f]+)[:\uff1a\u00ab"\u201c\ufd3f]/u.exec(raw);
  if (!opening) return false;
  const verb = normalizeArabic(opening[1]);
  if (!SPEECH_SET.has(verb) || /(?:\u0648\u0627|\u0648\u0646|\u0646\u0627|\u062a)$/u.test(verb)) return false;
  const between = normalizeArabic(opening[2].trim().replace(SPEECH_FILLER_RE, ''));
  // MEASURED (24 openings of the saved replies in which the release's test of a named man sees nobody: 15 of them do name one -- al-Qurtubi, al-Shawkani, Mujahid): a subject follows
  // its verb at once, and a word of a man's name has three letters or more (ownNameWords): where the next word is shorter, nobody is named after the verb. 24 of 24 told apart.
  return between.split(' ')[0].length < 3 && !NAMES_SOMEBODY_RE.test(' ' + between + ' ') && !menKnownIn(between).length && !schoolKeysIn(between).length;
}
/** CC51 T: does the unit open on "and" and come to "so he said" (one man's verb of saying, "fa" before it) with nobody named on the way? */
const saysSoOfNobody = (text) => { const words = normalizeArabic(String(text || '').replace(/\[\[[^\]]*\]\]/gu, ' ').replace(MARKS_RE, '').replace(/^[\s\-*\u2022]+/u, '')).split(' ').filter(Boolean); if (!/^\u0648(?!\u0627\u0644)../u.test(words[0] || '')) return false;
  const at = words.findIndex((w, i) => i > 0 && /^\u0641/u.test(w) && SPEECH_SET.has(w.slice(1)) && !IMPERFECT_RE.test(w.slice(1)) && !/(?:\u0648\u0627|\u0648\u0646|\u0646\u0627|\u062a)$/u.test(w)); if (at < 0) return false;
  const before = words.slice(0, at).join(' '); return !NAMES_SOMEBODY_RE.test(' ' + before + ' ') && !menKnownIn(before).length && !schoolKeysIn(before).length; };
/** The men of the roster named in these words, by the name the roster gives each ('' never; a body -- a name of the feminine, which no verb of one man takes -- is no man). */
const knownMan = (name) => { const known = name ? resolveFatwaScholar(name) : null; return known && !/\u0629$/u.test(known.name) ? known.name : ''; };
const TITLE_WORD = /^[\u0648\u0628\u0644]?(?:\u0627\u0644\u0634\u064a\u062e|\u0634\u064a\u062e\u0646\u0627|\u0627\u0644\u0627\u0645\u0627\u0645|\u0627\u0644\u0639\u0644\u0627\u0645\u0647|\u0633\u0645\u0627\u062d\u0647|\u0641\u0636\u064a\u0644\u0647|\u0645\u0639\u0627\u0644\u064a|\u0627\u0644\u062f\u0643\u062a\u0648\u0631|\u0627\u0644\u0645\u0641\u062a\u064a|\u0631\u062d\u0645\u0647|\u062d\u0641\u0638\u0647|\u0648\u0641\u0642\u0647|\u0627\u0644\u0644\u0647|\u062a\u0639\u0627\u0644\u064a|\u0627\u0646\u0647\u0627?|\u0628\u0627\u0646\u0647\u0627?|\u0641\u062a\u0648\u064a|\u0642\u0648\u0644|\u0631\u0627\u064a|\u0627\u062e\u062a\u064a\u0627\u0631|\u062a\u0631\u062c\u064a\u062d|\u062c\u0648\u0627\u0628|\u0627\u0644\u064a|\u0639\u0644\u064a|\u0628\u0627\u0646)$/u; // CC55 U1: a title before a man's name, a prayer after it; "that he", "the fatwa of", "the saying of": words the review reads into the name, and that name nobody
/** The words by which the roster knows him. */
export const wordsOfName = (him) => { const known = resolveFatwaScholar(him); return new Set([him, ...((known && known.aliases) || [])].flatMap((name) => normalizeArabic(name).split(' '))); };
const menKnownIn = (text) => { const words = ' ' + normalizeArabic(String(text || '')) + ' '; return FATWA_SCHOLARS.filter((one) => one.aliases.some((alias) => words.includes(' ' + alias + ' ') || words.includes(' \u0648' + alias + ' '))).map((one) => one.name); };
/** Where this man is named last in the text (the index of the word), or -1. */
const lastNamedAt = (name, text) => { const words = String(text || '').split(/\s+/u).filter(Boolean); for (let i = words.length - 1; i >= 0; i -= 1) if (namedIn(name, words.slice(i, i + 5).join(' '))) return i; return -1; };
/**
 * (b) The man whose name is written after the verb of a unit that names nobody, or ''. By the rows' own fields: every row the unit cites is one man's, a man the roster knows; the
 * unit and its heading do not name him; and the man a reader would take -- of those named in what went out the last one -- is another, told of there from a page of his own.
 * Where any of it is in doubt no name is written and the unit is read as before (saidOfAnother): his page stood under the unit that named the other man and he was not named
 * there (the other man's words may be quoted on it), the man named last was himself quoted from another's page, or the page the unit cites names that man.
 */
export function sayerToWrite(text, cited, last, head = '', opened = false) { // (CC48 W: `opened` -- the opening is one of namelessWithWords, read by the caller)
  if (!last || !last.known || !cited || !cited.length || !(opened === true || reportsWithNoName(text) || namelessToItsWords(text))) return '';
  const men = [...new Set(cited.map((row) => knownMan(sayerOfRow(row))))];
  const him = men.length === 1 ? men[0] : '';
  if (!him || namedIn(him, text) || namedIn(him, head)) return '';
  const own = [...new Set(last.sayers.map(knownMan).filter(Boolean))];
  const named = [...new Set([...menKnownIn(last.text), ...last.sayers.filter((name) => namedIn(name, last.text)).map((name) => knownMan(name) || name)])].map((name) => [name, lastNamedAt(name, last.text)]).sort((a, b) => b[1] - a[1]);
  const sameOne = (a, b) => { const [x, y] = [resolveFatwaScholar(a), resolveFatwaScholar(b)]; return !!x && !!y && x.canonicalId === y.canonicalId; }; // (CC48 W: a body is one under its short name and its long one)
  if (!named.length || named[0][0] === him || !(own.includes(named[0][0]) || last.sayers.includes(named[0][0]) || (opened === true && last.sayers.some((name) => sameOne(name, named[0][0]))))) return '';
  if (!named.some(([name]) => name === him) && own.includes(him)) return '';
  if (cited.some((row) => namedIn(named[0][0], pinnedTextOf(row)))) return '';
  return him;
}
/** Is the unit's "he" another man than its page's? Only where it opens so, a man stands before it, every cited row has a sayer, and none of them is told of there. */
export function saidOfAnother(text, cited, last, head = '', toColon = false) { // (CC47 N: `toColon` -- the opening of (a) is one with nobody named too) // (`head`: the heading it stands under -- a man named there is told of)
  if (!last || !last.known || !cited || !cited.length || !(reportsWithNoName(text) || (toColon && namelessToItsWords(text)))) return false;
  const sayers = cited.map(sayerOfRow);
  return sayers.every(Boolean) && !sayers.some((name) => namedIn(name, last.text + '\n' + head) || last.sayers.some((other) => other === name || namedIn(name, other)));
}

// CC48 W (2026-12-28): AN OPENING WITH WORDS BETWEEN THE VERB AND ITS PARTICLE. MEASURED (LIVE37 Q4, Q5; CC48-evidence/W-MEASURE.txt): "wa-dhakara fi mawdi' akhar anna ..." after the
// Permanent Committee, on another man's page; "wa-stadalla 'ala dhalika bi-anna ..." after Ibn Uthaymin, on al-Albani's book; "wa-qad qasa 'ala dhalika ..." under Ibn Baz's box, on
// Ibn Uthaymin's page. The readers above see a verb only where its particle or its colon stands next to it. This one reads what stands between by three questions and no list of its own:
//   IS ANYBODY NAMED there? The subject follows its verb, so the next word is one no name may be (the reviewer's isNoNameWord) and nobody -- a man of the roster, a school, a group, the
//     Prophet, peace be upon him -- is named before the particle, the colon or the quotation.
//   IS IT A MAN'S VERB? The reviewer reads a credit once a name stands after it (`credits`) or reads the opening as a tail of nobody's (opensOnManVerb); or the grammar says so: its
//     particle carries ba ("bi-anna"), or the clause goes on with "fa-qala" and its words. (The credit alone reads neither "istadalla" nor "karrara": the measure, 1.)
//   DO THE WORDS BETWEEN POINT BACK ("for that", "this ruling")? Then what he argues for is what was said before him, and a name does not mend it. A verb after "qad" that points so has
//     no particle to wait for: it is read by its pointer, where no noun with its article -- a subject of its own, "the Book" -- follows it.
/** { points } where the unit opens so with nobody named, or null. `credits`: does the release's reviewer read these words, a name written after the verb, as a credit to him? */
export function namelessWithWords(text, credits = null) {
  const said = String(text || '').replace(/\[\[[^\]]*\]\]/gu, ' ').replace(/^[\s\-*\u2022]+/u, '');
  const raw = said.replace(MARKS_RE, '');
  const opening = /^\u0648(\u0642\u062f[ \t\u00a0]+)?([\u0621-\u064a]{2,5})[ \t\u00a0]+([^.\u061f!\n]+)/u.exec(raw);
  if (!opening || PASSIVE_HEAD_RE.test(said.replace(/^\u0648\u0642\u062f\s+/u, ''))) return null;
  const verb = normalizeArabic(opening[2]);
  if (/^\u0627\u0644|(?:\u0648\u0627|\u0648\u0646|\u0646\u0627|\u062a|\u0647\u0627)$/u.test(verb) || IMPERFECT_RE.test(verb) || IMPERSONAL_SET.has(verb) || NOT_A_POINTING_VERB.has(verb) || isNoNameWord(opening[2]) && !SPEECH_SET.has(verb) && !opensOnManVerb('\u0648' + opening[2])) return null;
  const words = opening[3].split(/\s+/u).filter(Boolean); const fold = words.map((w) => normalizeArabic(w)); const opens = (w) => /^[\u00ab"\u201c]/u.test(w || ''); const closes = (w) => /[:\uff1a]$/u.test(w || '');
  if (!(isNoNameWord(words[0].replace(/[^\u0621-\u064a]/gu, '')) || (fold[0] || '').length < 3) || opens(words[0]) || SPEECH_SET.has(fold[0] || '')) return null; // ("and Mujahid said:" -- the word before the verb is its man)
  const isSaid = (i) => /^[\u0648\u0641]/u.test(fold[i]) && SPEECH_SET.has(fold[i].slice(1)) && !IMPERFECT_RE.test(fold[i].slice(1)) && !/(?:\u0648\u0627|\u0648\u0646|\u0646\u0627|\u062a)$/u.test(fold[i]);
  let end = words.findIndex((w, i) => (i > 0 && (ANNA_SET.has(fold[i]) || opens(w))) || closes(w)); const at = words.findIndex((w, i) => i > 0 && isSaid(i) && (closes(w) || ANNA_SET.has(fold[i + 1] || '') || opens(words[i + 1])));
  const goesOn = at > 0 && (end < 0 || end >= at); if (goesOn) end = at;
  const bare = (w) => w.replace(/^[\u0648\u0641]?[\u0628\u0644\u0643]?(?=\u0630\u0644\u0643|\u0647\u0630)/u, ''); const pointer = fold.findIndex((w, i) => (end < 0 || i < end || (i === end && closes(words[i]))) && (DEMONSTRATIVE_AFTER_VERB_SET.has(bare(w)) || POINTER_OBJECT_SET.has(bare(w)) || POINTER_PREP_SET.has(w)));
  const byPointer = end < 0 && !!opening[1] && pointer >= 0 && pointer <= 1 && !/^\u0627\u0644/u.test(fold[pointer + 1] || '\u0627\u0644'); if (end < 0 && !byPointer) return null;
  if (end >= 0 && /^\u0628?\u0627\u0646$/u.test(fold[end]) && IMPERFECT_RE.test(fold[end + 1] || '') && !goesOn) return null; // (an "an" that asks for a deed, as above)
  if (end >= 0 && /^[\u00ab"\u201c]?\ufd3f/u.test(words[closes(words[end]) ? end + 1 : end] || '')) return null; // (a verse: its sayer is no scholar)
  // a subject may stand after a pointer that is whole in itself ("and answered it the holders of that view ...:"), or be a "who" ("said so too who reported that"): then somebody is told of
  const noun = (i) => i < end && !isNoNameWord(words[i].replace(/[^\u0621-\u064a]/gu, '')) && fold[i].length > 2 && !goesOn; const whole = pointer >= 0 && (POINTER_PREP_SET.has(fold[pointer]) || POINTER_OBJECT_SET.has(bare(fold[pointer])));
  if (end >= 0 && ((whole && noun(pointer + 1)) || words.some((w, i) => i > 0 && i < end - 1 && fold[i] === '\u0645\u0646' && !/^\u0627\u0644|(?:\u0647|\u0647\u0627)$/u.test(fold[i + 1])))) return null;
  const between = words.slice(0, byPointer ? pointer + 4 : end + (closes(words[end]) && !goesOn ? 1 : 0)).join(' ');
  if (namesASubject(between) || menKnownIn(between).length || schoolKeysIn(normalizeArabic(between)).length || frameNamesProphet(between)) return null;
  // ("in this question": where he said it, not what he argues for; and a verb of two letters, or an alif that may open an order, is a man's verb by its "bi-anna" only where the words point back)
  const points = pointer >= 0 && !(pointer > 0 && fold[pointer - 1] === '\u0641\u064a' && /^\u0627\u0644/u.test(fold[pointer + 1] || '')); const short = verb.length < 3;
  const byBa = !byPointer && /^\u0628/u.test(fold[end]) && ANNA_SET.has(fold[end]) && (points || (!short && (!!opening[1] || !/^\u0627/u.test(opening[2]))));
  const mans = (byPointer && !short) || (goesOn && !short) || byBa || opensOnManVerb('\u0648' + raw.slice(1 + (opening[1] || '').length)) || (typeof credits === 'function' && credits() === true);
  return mans ? { points } : null;
}
/** The man (or the body, or the author) a reader would take for "he" after what went out: of those named there the last one ('' where nobody is). */
const toldLast = (last) => { const names = [...new Set([...menKnownIn(last.text), ...last.sayers.filter((name) => namedIn(name, last.text))])]; return names.map((name) => [name, lastNamedAt(name, last.text)]).sort((a, b) => b[1] - a[1]).map(([name]) => name)[0] || ''; };
/** For an opening of namelessWithWords: is the cited page another man's than the last one told of? Where nobody can be told so, the test of saidOfAnother stands. */
export function toldOfAnother(cited, last, head = '') {
  const sayers = (cited || []).map(sayerOfRow); if (!last || !last.known || !sayers.length || !sayers.every(Boolean) || sayers.some((name) => namedIn(name, head))) return false;
  const told = toldLast(last); if (told) return !sayers.some((name) => name === told || namedIn(name, told) || (knownMan(name) && knownMan(name) === knownMan(told)));
  return !sayers.some((name) => namedIn(name, last.text) || last.sayers.some((other) => other === name || namedIn(name, other)));
}

// CC48 M (2026-12-28): A SCHOOL'S SENTENCE WHOSE MARK COMES AT THE PARAGRAPH'S END, AND WHAT FOLLOWS ONE THAT IS HELD. MEASURED (308 writers' texts of the captures, with their rows;
// CC48-evidence/M-MEASURE.txt): of the sentences held for want of a mark 35 have a mark later in their own paragraph, and most are carried by the row that mark cites; and after a
// held sentence that named a school the rest of its paragraph went out with nobody's name in 22 paragraphs (LIVE37 Q3: the Hanafis' view, read as the answer).
//   (i) such a sentence waits for the next mark of its own line of text and is judged on the rows of that mark which CARRY it, by the reviewer's own support test, as if it had the mark.
//   (ii) what follows a held sentence that named its holder -- a school, a man, a work -- is held with it until a sentence names its own.
const WANT_OF_A_MARK = new Set(['uncited_attribution', 'uncited_ruling']);
const NO_LOSS = new Set(['empty', 'empty_heading', 'not_covered', 'not_covered_sentence', 'dangling_lead_in', 'tool_announcement', 'repeat']);
const markRun = (body) => { const m = /\[\[\s*\d+\s*\]\](?:[\s\u060c,]*\[\[\s*\d+\s*\]\])*/u.exec(String(body || '')); return m ? [...new Set(collectCited(m[0]))] : []; };
const withMarks = (body, refs) => String(body || '').replace(/([\s.\u061f!\u2026:\u061b]*)$/u, (tail) => ' ' + refs.map((ref) => '[[' + ref + ']]').join('') + tail);
/** What a sentence opens on: its first clause, with the next where the first is under five words ("on the other side, some Shafi'is held that"). A view told first and credited at its end is not its holder's opening. */
const openingClause = (text) => { let taken = ''; for (const part of stripCitations(String(text || '')).split(/(?<=[\u060c\u061b])/u)) { taken += part; if (taken.trim().split(/\s+/u).length >= 5) break; } return taken; };
/** CC49 B2: ...or on its LAST clause, where that one opens on its holder and tells what he holds ("the jurists differed in ...; so the Hanafis held that ..."): the words before the particle (or the
 *  colon) that opens what he holds, up to six and no pointer back among them. A credit that closes a view told before it ("... and that is the Hanafis' view", "... as So-and-so gave as his fatwa") has
 *  none after its holder's name, and is read as before: no opening. */
const lastOpeningClause = (text) => {
  const parts = stripCitations(String(text || '')).split(/(?<=[\u060c\u061b])/u);
  for (let i = parts.length - 1; i > 0; i -= 1) {
    const words = parts[i].trim().split(/\s+/u).filter(Boolean); const at = words.findIndex((word, k) => k > 0 && (ANNA_SET.has(normalizeArabic(word)) || /[:\uff1a]$/u.test(word))); if (at < 1) continue;
    const head = words.slice(0, /[:\uff1a]$/u.test(words[at]) ? at + 1 : at); if (head.length > 6 || head.some((word) => DEMONSTRATIVE_AFTER_VERB_SET.has(normalizeArabic(word).replace(/^[\u0648\u0641]?[\u0628\u0644\u0643]?(?=\u0630\u0644\u0643|\u0647\u0630)/u, '')))) continue;
    return head.join(' ');
  }
  return '';
};
/** The holders a sentence names: its schools, the men of the roster, the works; `other` -- anybody else it is told of: a group, all of them (a consensus), a narrator, the man of the page it
 *  cites, a name the reviewer reads as a credit, a work whose title stands in quotation marks after "in", or the subject of a verb the reviewer would read as a man's credit (asked with a
 *  man of the roster in the subject's place). The Prophet, peace be upon him, holds no view here, and "the imam" alone is the one who leads the prayer. No list of its own. */
export function holdersNamed(text, rows = []) {
  const said = stripCitations(String(text || '')); const folded = normalizeArabic(said); const words = ' ' + folded.replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/u).join(' ') + ' ';
  const credits = (value) => { try { return reviewAnswer({ text: value, evidence: [], domain: 'fiqh', mode: 'brief', question: '', priorText: '', priorGradeText: '' }).annotations.filter((note) => note.action === 'removed-unsupported-attribution').map((note) => String(note.claimedAuthority || '').trim()).filter(Boolean); } catch { return []; } };
  const isName = (name) => name.length > 2 && !isNoNameWord(name.replace(/[^\u0621-\u064a\s]/gu, '')) && !frameNamesProphet(name) && normalizeArabic(name) !== '\u0627\u0644\u0627\u0645\u0627\u0645';
  const bySubject = () => { // "and al-'Ayni mentioned": is the word after the opening verb its subject? The verb is a man's where a man of the roster in that place would be credited
    const m = /^[\s\-*\u2022]*((?:[\u0648\u0641]?\u0642\u062f\s+)?[\u0621-\u0652]{3,})\s+([^\s\u00ab"\u201c:]+)([\s\S]*)$/u.exec(said); if (!m) return false;
    const word = m[2].replace(/[^\u0621-\u064a]/gu, ''); if (word.length < 3 || isNoNameWord(word) || ANNA_SET.has(normalizeArabic(word)) || frameNamesProphet(m[2] + m[3].slice(0, 40))) return false;
    const him = FATWA_SCHOLARS[0].name; return credits(m[1] + ' ' + him + m[3]).some((name) => namedIn(him, name));
  };
  // "it is reported from Ahmad", "and from Ahmad: ...": the one the report is from
  const from = /^ (?:(?:\u0648|\u0641)?(\S+) )?\u0648?\u0639\u0646 (\S+) /u.exec(words); const reportedFrom = !!from && (!from[1] || IMPERSONAL_SET.has(from[1])) && from[2].length > 2 && !isNoNameWord(from[2]);
  const other = GROUP_NAMED_RE.test(words) || foldedKeysIn(folded, CONSENSUS_KEYS).length > 0 || NAMES_A_MAN_RE.test(words) || narratorsNamed(said).length > 0 || reportedFrom || rows.map(sayerOfRow).some((name) => name && namedIn(name, said))
    || /(?:^|\s)[\u0648\u0641]?\u0641\u064a\s+\u00ab[^\u00bb]{3,60}\u00bb/u.test(said.replace(MARKS_RE, '')) || credits(said).some(isName) || bySubject();
  return { schools: [...schoolsNamed(said)], men: menKnownIn(said), works: attributedBooks(said), other };
}
const NAMES_A_MAN_RE = / (?:\u0627\u0628\u0648|\u0627\u0628\u064a|\u0627\u0628\u0627|\u0627\u0628\u0646|\u0628\u0646|\u0627\u0644\u0634\u064a\u062e) /u; // (NAMES_SOMEBODY_RE without the Prophet, the verb of asking and "the imam")
/** CC55 T7: the schools this sentence stands under in the row: those named in the very sentence that carries it, and those of the two after it («and so said the Malikis»); [] where it names none itself. */
function schoolsAround(sentence, row) {
  const parts = pinnedTextOf(row).split(ROW_SENTENCE_END).filter((part) => part.trim()); const words = new Set(substanceWords(stripCitations(String(sentence || ''))).filter((word) => !schoolsNamed(word).size).map(wordKey));
  let best = -1; let most = 0; parts.forEach((part, k) => { const shared = new Set(substanceWords(part).map(wordKey).filter((word) => words.has(word))).size; if (shared > most) { most = shared; best = k; } });
  const found = new Set(best < 0 ? [] : schoolsNamed(parts[best])); if (!found.size) return []; // (a page's sentence that names no school is read as nobody's: MEASURED, turn 227 -- what stood above it was another matter's)
  for (let k = best + 1; k < parts.length && k <= best + 2; k += 1) { if (statesRuling(normalizeArabic(parts[k])) && !sentenceSupportedByText(sentence, parts[k])) break; for (const school of schoolsNamed(parts[k])) found.add(school); } // (a sentence that states a ruling of its own is another view; one that states none adds its school to this one)
  return [...found];
}
/** Does the row say this sentence under that school: the last school its text named before (or in) the sentence that carries it? */
function saidUnderSchool(sentence, row, schools) {
  let under = []; let best = null; const words = new Set(substanceWords(stripCitations(String(sentence || ''))).map(wordKey));
  for (const part of pinnedTextOf(row).split(ROW_SENTENCE_END)) { const named = [...schoolsNamed(part)]; if (named.length) under = named; const shared = new Set(substanceWords(part).map(wordKey).filter((word) => words.has(word))).size; if (shared > 0 && (!best || shared > best.shared)) best = { shared, under }; }
  return !!best && best.under.some((school) => schools.includes(school));
}
/** Does the row carry a sentence that had no mark of its own? The reviewer's support test; and where the sentence names schools, the row is that school's own book, or names it and agrees on the
 *  negation (sameStanceOnSchool). A mark the writer wrote himself is judged as before: an encyclopedia is trusted there for a school it does not name; a mark he did not write is not. */
function carriesUnmarked(body, row) {
  const plain = stripCitations(String(body || '')); const text = pinnedTextOf(row); if (!sentenceSupportedByText(plain, text)) return false;
  const folded = normalizeArabic(plain); const rowFolded = normalizeArabic(text);
  return [...schoolsNamed(plain)].every((school) => schoolOfRow(row) === school || (namesSchool(rowFolded, school, folded) && sameStanceOnSchool(canonicalSchools(folded), school, rowFolded, text, folded)));
}

// CC34 H1 (2026-12-24): WHAT FOLLOWS A HELD UNIT STANDS AS A SENTENCE OR WAITS WITH IT. MEASURED (LIVE19 message 8; CC34 H0 on 55b1adc4,
// CC34-evidence/H0-MEASURE-55b1adc4.txt): under the second heading of an answer of two parts the reader's first words were a clause that opens on the
// complementizer -- no verb before it; the writer's unit before it had been held. Driven (H0 a): after a held sentence of absence, a held attribution
// or a held ruling the clause went out as it was, and where the writer had welded a waw or a fa to it CC33 O's seat took the letter and sent the
// rest (the very counts of the live line: 2 + 1 + 1 held, one head cleaned). No rule of the release read it: dependentKind reads the particle only
// AFTER a verb ("wa-dhakara anna", PIPES3), so the leaning seat let the unit pass. Stored (H0 b): of 9,148 units that stand after a held unit, 10
// open so and go out, and not one test of the release calls them anything but whole.
// THE RULE READS THE RELEASE'S OWN PARTICLE (ANNA_SET) BY ITS SPELLING -- the hamza ABOVE; the particle with the hamza below opens a sentence and is
// never read here. Two openings NEED A GOVERNOR FOR CERTAIN:
//   noun   the bare particle before a word led by the article (the noun it governs): taking the particle leaves a sentence of a noun and what
//          is said of it -- the shape of the fa before an article-led noun, which the head seat takes off (PIPES2 fix 10);
//   bound  the particle with a pronoun welded to it, or with ba before it: nothing can be taken (the pronoun points at what was held).
// DOUBT IS NEITHER: the bare particle before any other word may be the particle of a verb, whose clause can itself be the subject of a whole
// sentence -- it is not read, and the unit is byte for byte. No word is listed here: the set is the release's, the article is the article.
const GOVERNED_MARKS = '[\\u064b-\\u0652\\u0670\\u0640]*';
// (a list mark, a welded waw or fa) (the particle, the space after it) before the article and two letters or more
const GOVERNED_NOUN_RE = new RegExp('^(\\s*(?:[-*\\u2022]\\s*)?(?:[\\u0648\\u0641]' + GOVERNED_MARKS + ')?)\\u0623' + GOVERNED_MARKS + '\\u0646' + GOVERNED_MARKS + '[ \\t\\u00a0]+(?=\\u0627' + GOVERNED_MARKS + '\\u0644' + GOVERNED_MARKS + '[^\\s]{2,})', 'u');
/** How a unit opens on a clause that needs a governor: 'noun', 'bound', or '' (see above). Pure. */
export function governedOpening(text) {
  const value = String(text || '');
  if (GOVERNED_NOUN_RE.test(value)) return 'noun';
  const raw = value.replace(MARKS_RE, '').replace(/^[\s\-*\u2022]+/u, '');
  const first = raw.split(/\s+/u)[0] || '';
  const bare = /^[\u0648\u0641]./u.test(first) ? first.slice(1) : first;
  if (bare !== '\u0623\u0646' && /^\u0628?\u0623/u.test(bare) && ANNA_SET.has(normalizeArabic(bare))) return 'bound';
  return '';
}
/** The unit without the particle of a 'noun' opening: the list mark and a welded letter stay, nothing else of the unit changes. */
export function takeGovernedParticle(text) {
  return String(text == null ? '' : text).replace(GOVERNED_NOUN_RE, '$1');
}
/**
 * Is what is left of a 'noun' opening, the particle taken, a whole sentence BY THE RELEASE'S OWN TESTS? The opening rules (dependentKind,
 * subjectlessOpening) and sentenceIntegrity read it with no welded letter, and it holds more than the noun alone. Pure.
 */
export function wholeWithoutParticle(text) {
  const taken = takeGovernedParticle(text);
  if (taken === String(text == null ? '' : text)) return false;
  const rest = taken.replace(new RegExp('^(\\s*(?:[-*\\u2022]\\s*)?)[\\u0648\\u0641]' + GOVERNED_MARKS + '(?=\\u0627' + GOVERNED_MARKS + '\\u0644)', 'u'), '$1');
  if (rest.replace(/^[\s\-*\u2022]+/u, '').trim().split(/\s+/u).length < 2) return false;
  return !dependentKind(rest) && !subjectlessOpening(rest) && !sentenceIntegrity(rest).findings.length;
}

// SPEED FIX 1, R3: the writer's not-covered MARKER. Rule 6 tells the writer to write it alone when the
// pinned table does not cover the issue; the server, not the writer, then writes the sentence. Two
// commercial-at signs and ASCII capitals cannot occur in Arabic prose.
export const BW2_NOT_COVERED_MARKER = '@@EZIK_NOT_COVERED@@';
/** The comparison fold for the not-covered sentence: diacritics, tatweel, spaces and punctuation removed. */
export function foldNotCovered(text) {
  return String(text || '').replace(MARKS_RE, '').replace(/[\s\p{P}\p{S}]/gu, '');
}
/** Does `text` already carry `sentence`, compared on that fold? */
// ITEM Z1 (130) -- 2026-10-15 brain-line: the writer saying it found nothing («لم أقف», «لم أجد», «لم يرد», «لا يوجد نص»).
const WRITER_NOT_FOUND = /لم\s+[أا](?:قف|جد)|لم\s+يرد|لا\s+[يت]وجد\s+(?:نص|نصوص)/u;

// A writer's survey of a school's sources cannot borrow support from a book's category.
// Examine the writer's clause outside quotations. A reported speaker's search is their own.
const SEARCH_MISS_RE = /(?:^|\s)[وف]?(?:لم\s+(?:اجد|اقف|اعثر|اطلع|نجد|نقف|نعثر)|لا\s+(?:اجد|نجد))(?=\s|$)/u;
const TEXT_MISSING_RE = /(?:^|\s)[وف]?(?:(?:لم\s+(?:يرد|ترد|يوجد|توجد)|لا\s+(?:يوجد|توجد|يرد|ترد)|ليس)\s+(?:(?:في|عن|لدى|عند)\s+(?:\S+\s+){1,5})?(?:نص|نصا|نصوص|نقل|قول)(?=\s|$)|لا\s+نص(?=\s|$))/u;
const SCHOOL_MATERIAL_RE = /(?:^|\s)[وبفل]?(?:ال)?(?:نص|نصا|نصوص|نقل|نقلا|قول|قولا|كتب|كتاب|مصادر|مراجع|مذهب)(?=\s|$)/u;
function statesSchoolAbsence(value) {
  const own = String(value || '').replace(/\u00ab[^\u00bb]*\u00bb|\u201c[^\u201d]*\u201d|"[^"]*"/gu, ' ');
  return own.split(/[.!?\u061f\u061b;]/u).some((sentence) => {
    const folded = normalizeArabic(sentence);
    if (!schoolKeysIn(folded).some(schoolOfKey) || !SCHOOL_MATERIAL_RE.test(folded)) return false;
    const miss = SEARCH_MISS_RE.exec(folded) || TEXT_MISSING_RE.exec(folded);
    if (!miss) return false;
    // An unquoted attribution immediately introducing the search still belongs to its speaker.
    return !/(?:^|\s)(?:قال|يقول|قالت)(?:\s+\S+){0,4}$/u.test(folded.slice(0, miss.index).trim());
  });
}

/** CC48 X (2026-12-28): the schools whose view stands in these rows, as the release reads one (licensedSchool): an encyclopedia, a book of comparison or the school's own book that names the
 *  school, and the school's own book whatever it names. A school told of here is not one "no text was found for". Pure. */
export function schoolsInRows(rows) {
  const held = new Set();
  for (const row of Array.isArray(rows) ? rows : []) {
    const own = schoolOfRow(row); if (own) held.add(own);
    if (row && (row.kind === 'encyclopedia' || (row.kind === 'lib_book' && (comparativeBook(row) || own)))) for (const school of schoolsNamed(pinnedTextOf(row))) if (row.kind === 'encyclopedia' || comparativeBook(row) || school === own) held.add(school);
  }
  return held;
}
/** (CC48 X) Does the unit say only that no text of a school was found? One that goes on to tell -- "not in their own books, but the encyclopedia counts them with those who hold ..." -- says what is
 *  true of both and carries the view: what stands outside the clause of the miss is five words or more. */
export function onlyStatesSchoolAbsence(value) {
  const plain = stripCitations(String(value || '')); if (!statesSchoolAbsence(plain)) return false;
  const told = plain.split(/[\u060c\u061b,;]/u).filter((part) => { const folded = normalizeArabic(part); return !SEARCH_MISS_RE.test(folded) && !TEXT_MISSING_RE.test(folded); }).join(' ').trim();
  return told.split(/\s+/u).filter(Boolean).length < 5;
}
export function carriesNotCovered(text, sentence) {
  const needle = foldNotCovered(sentence);
  return needle.length > 0 && foldNotCovered(text).includes(needle);
}

// SPEED PIPES2 fix 3 (order EZIK-SPEED-PIPES2-ORDER-2026-09-28, item 2): a text that does not answer the asked
// question is not coverage. MEASURED (round 7, question 5, crypto trading): the judge kept four candidates on
// currency exchange, none on the currency asked about, and the writer's first unit said so itself -- "bitcoin and
// the digital currencies have no direct text in what is before me of these sources, but the texts treat what is
// close to them" -- and went out, followed by the exchange rules. A first unit that says OUR texts (before me,
// these sources, the texts gathered) do not treat the question is the writer's not-covered marker in other words:
// nothing after it is released, and the path goes on by itself (PIPES fix 3). A unit that says they treat it only
// in part ("not in full", "only parts of it", "not the details of") is not one: the partial answer goes on.
const ADMIT_OURS_RE = /(?:\u0628\u064a\u0646 \u064a\u062f\u064a|\u0647\u0630\u0647 \u0627\u0644\u0645\u0635\u0627\u062f\u0631|\u0647\u0630\u0647 \u0627\u0644\u0646\u0635\u0648\u0635|\u0627\u0644\u0646\u0635\u0648\u0635 \u0627\u0644\u0645\u062a\u0627\u062d\u0647|\u0627\u0644\u0645\u0635\u0627\u062f\u0631 \u0627\u0644\u0645\u062a\u0627\u062d\u0647|\u0627\u0644\u0646\u0635\u0648\u0635 \u0627\u0644\u0645\u062c\u0645\u0648\u0639\u0647|\u0627\u0644\u0646\u0635\u0648\u0635 \u0627\u0644\u0645\u0631\u0641\u0642\u0647|\u0627\u0644\u0645\u0635\u0627\u062f\u0631 \u0627\u0644\u062a\u064a \u0628\u064a\u0646)/u;
const ADMIT_NONE_RE = /(?:\u0644\u0645 \u064a\u0631\u062f|\u0644\u0627 \u064a\u0648\u062c\u062f|\u0644\u0627 \u062a\u0648\u062c\u062f|\u0644\u0645 \u0627\u0642\u0641|\u0644\u0645 \u0627\u062c\u062f|\u0644\u0627 \u062a\u062a\u0646\u0627\u0648\u0644|\u0644\u0645 \u062a\u062a\u0646\u0627\u0648\u0644|\u0644\u0627 \u062a\u0630\u0643\u0631|\u0644\u0645 \u062a\u0630\u0643\u0631|\u0644\u064a\u0633 \u0641\u064a\u0647\u0627|\u062e\u0644\u062a|\u0644\u0627 \u062a\u062c\u064a\u0628|\u0644\u0645 \u062a\u062c\u0628|\u0644\u0627 \u062a\u062a\u062d\u062f\u062b|\u0644\u0645 \u062a\u062a\u062d\u062f\u062b|\u0644\u0627 \u062a\u063a\u0637\u064a|\u0644\u0645 \u062a\u063a\u0637)/u;
// SPEED PIPES3: an opening that says the texts carry ONE view ("qawlan wahidan") and not the other side is partial too.
// MEASURED (round 8, question 17, replayed at a720cd7): "the texts before me present one view, prohibition; I found no text
// giving the permitters'..." was read as the marker and the whole answer (answered on 1268bcd) went to the old path.
const ADMIT_PART_RE = /(?:\u0642\u0648\u0644\u0627 \u0648\u0627\u062d\u062f\u0627|\u0642\u0648\u0644 \u0648\u0627\u062d\u062f|\u0643\u0627\u0645\u0644\u0647|\u0643\u0627\u0645\u0644\u0627|\u062a\u0633\u062a\u0648\u0641\u064a|\u064a\u0633\u062a\u0648\u0641\u064a|\u062a\u0633\u062a\u0648\u0639\u0628|\u0628\u0639\u0636|\u062a\u0641\u0635\u064a\u0644|\u062a\u0641\u0627\u0635\u064a\u0644|\u0648\u0627\u0646\u0645\u0627|\u0627\u0646\u0645\u0627|\u0627\u0637\u0631\u0627\u0641|\u0627\u0637\u0631\u0627\u0641\u0627|\u0645\u062a\u0641\u0631\u0642\u0647|\u0627\u0644\u0627 \u0627\u0646|\u063a\u064a\u0631 \u0627\u0646)/u;
/** Does a unit say that the gathered texts do not treat the question (in whole, not in part)? */
export function admitsNotCovered(text) {
  const folded = ' ' + normalizeArabic(stripCitations(String(text || ''))) + ' ';
  return ADMIT_OURS_RE.test(folded) && ADMIT_NONE_RE.test(folded) && !ADMIT_PART_RE.test(folded);
}
// ORDER A2 item 1 (after the THIRD refuting helper, F1): A UNIT THAT OPENS ON THE WRITER'S OWN SEARCH. A first form read the
// pattern «لم أقف / لم أجد» anywhere in a unit and wrote, for the part, the line that no text was found. MEASURED by the third
// helper: the pattern read «المسلم أجدر …» (its letters inside two words), a scholar's quoted «لم أجد …», «لم أجد … خلافًا»,
// and the line stood above the part's own answer. No pattern of words says what a sentence means, so nothing is SAID on its
// strength any more. One thing is still done, and it only takes a heading away: when the FIRST unit under a part's name
// OPENS with these words, the name is not put above what the writer goes on to write (the capture's P8: a fatwa on a near
// matter under the heading of the ruling asked for).
const OWN_SEARCH_OPENING_RE = /^(?:[وف])?لم\s+[أا](?:قف|جد)(?=\s)/u;
/** Does this unit OPEN with the writer's own search («لم أقف …», «لم أجد …»)? */
export function opensOnOwnSearch(text) {
  return OWN_SEARCH_OPENING_RE.test(stripCitations(String(text || '')).replace(/[ً-ْ]/gu, '').trim());
}
// CC56 K2 (c) (2026-12-31): THE WRITER'S OWN REMARK CARRIES NO SOURCE'S NAME. MEASURED (CC56-evidence/K2-MEASURE.md): the name after a dash says "this is that source's"; after "I found no text in the Malikis' books ... [[16]] [[3]]" it said the
// remark is Bidayat al-Mujtahid's, and after "between what Ibn Qudama laid down [[16]] and what the encyclopedia tells [[10]] is a difference to note" that it is al-Mughni's. THE RULE, WRITTEN BEFORE THE COUNT (CC56-work/e/k2-count.mjs): outside
// its quotations the unit (c1) tells in the first person of a search that missed -- SEARCH_MISS_RE above, the reader this file already has for a survey's miss -- or (c2) cites two or more pages and holds the form "between what ... and
// what ...". The count over the 308 in their own settings: 47 such units went out, 6 with a name after; each of the six was read and is the writer's own remark. Nothing is held or said on its strength: a name is not written, no more.
const OWN_BETWEEN_RE = /(?:^|\s)[\u0648\u0641]?\u0628\u064a\u0646\s+\u0645\u0627\s.*\s\u0648\u0645\u0627\s/u;
/** CC56 K2 (c): is this unit the writer's own remark on his search, or on a difference between two of its `pages`? */
export function isOwnRemark(text, pages = 0) {
  const own = stripCitations(String(text == null ? '' : text)).replace(/\u00ab[^\u00bb]*\u00bb|\u201c[^\u201d]*\u201d|"[^"]*"/gu, ' ');
  const folded = ' ' + normalizeArabic(own) + ' ';
  return SEARCH_MISS_RE.test(folded) || (pages >= 2 && OWN_BETWEEN_RE.test(folded));
}

// SPEED FIX 2, C1. The fewest letters (after foldCarried) a matn must have to be carried by the
// spacing-free comparison. With the spaces gone a short needle can also match across a word boundary
// by accident; twelve letters is three to four words, and the shortest whole hadith the preview asked
// about, al-din al-nasiha, is thirteen. A shorter matn is still carried by today's word test alone.
export const MIN_CARRIED_LETTERS = 12;
/** C1's fold: today's letter fold (lib/takhrij.js foldArabic), then every space, punctuation mark and
 *  symbol removed -- the quote marks, the ellipsis, the ornate parentheses included. Comparison only. */
export function foldCarried(text) {
  return foldNotCovered(foldArabic(text));
}
/** Does a pinned row's text carry this matn? Today's word test, or C1's spacing-free test. */
export function rowCarriesMatn(rowText, matn, foldedRow = null) {
  if (atomCarriesMatn(rowText, matn)) return true;
  const needle = foldCarried(matn);
  if (needle.length < MIN_CARRIED_LETTERS) return false;
  return (foldedRow === null ? foldCarried(rowText) : foldedRow).includes(needle);
}

// SPEED FIX 3, C4. A unit that attributes a hadith to a collection or a narrator goes through the hadith
// proofs BEFORE the attribution and citation holds. What it names is read here, on normalizeArabic's
// folded words, outside every quotation (a matn's own words never name a collection). Reading too much
// only makes a proof harder -- the unit then goes today's way -- and a name these lists do not know is
// left over, so no credit that holds one is waived (claimOnlyNames).
const fold = (w) => normalizeArabic(w);
const COLLECTIONS_ONE = new Map(['\u0627\u0644\u0628\u062e\u0627\u0631\u064a', '\u0627\u0644\u062a\u0631\u0645\u0630\u064a', '\u0627\u0644\u0646\u0633\u0627\u0626\u064a', '\u0627\u0644\u062f\u0627\u0631\u0645\u064a', '\u0627\u0644\u062f\u0627\u0631\u0642\u0637\u0646\u064a', '\u0627\u0644\u0628\u064a\u0647\u0642\u064a', '\u0627\u0644\u0637\u0628\u0631\u0627\u0646\u064a']
  .map((w) => [fold(w), fold(w)]));
// A word that is also an ordinary word (a Muslim, a ruler) names the collection only after a word that
// introduces one, or joined by "wa" to a collection named just before it.
const COLLECTIONS_AFTER_CONTEXT = new Map(['\u0645\u0633\u0644\u0645', '\u0623\u062d\u0645\u062f', '\u0645\u0627\u0644\u0643', '\u0627\u0644\u062d\u0627\u0643\u0645'].map((w) => [fold(w), fold(w)]));
const COLLECTIONS_TWO = new Map([['\u0623\u0628\u0648 \u062f\u0627\u0648\u062f', '\u0623\u0628\u0648 \u062f\u0627\u0648\u062f'], ['\u0623\u0628\u064a \u062f\u0627\u0648\u062f', '\u0623\u0628\u0648 \u062f\u0627\u0648\u062f'], ['\u0627\u0628\u0646 \u0645\u0627\u062c\u0647', '\u0627\u0628\u0646 \u0645\u0627\u062c\u0647'],
  ['\u0627\u0628\u0646 \u0645\u0627\u062c\u0629', '\u0627\u0628\u0646 \u0645\u0627\u062c\u0647'], ['\u0627\u0628\u0646 \u062d\u0628\u0627\u0646', '\u0627\u0628\u0646 \u062d\u0628\u0627\u0646'], ['\u0627\u0628\u0646 \u062e\u0632\u064a\u0645\u0629', '\u0627\u0628\u0646 \u062e\u0632\u064a\u0645\u0629']].map(([w, k]) => [fold(w), fold(k)]));
const BOTH_SHAYKHS = new Set(['\u0627\u0644\u0635\u062d\u064a\u062d\u064a\u0646', '\u0627\u0644\u0634\u064a\u062e\u0627\u0646'].map(fold));
const AGREED_UPON = fold('\u0645\u062a\u0641\u0642 \u0639\u0644\u064a\u0647');
const JURISTS_AFTER = new Set(['\u0639\u0646\u062f', '\u0628\u064a\u0646'].map(fold));
const COLLECTION_CONTEXT = new Set(['\u0627\u0644\u0625\u0645\u0627\u0645', '\u0635\u062d\u064a\u062d', '\u0645\u0633\u0646\u062f', '\u0645\u0648\u0637\u0623', '\u0627\u0644\u0645\u0648\u0637\u0623', '\u0633\u0646\u0646', '\u0639\u0646\u062f', '\u0631\u0648\u0627\u064a\u0629', '\u0644\u0641\u0638',
  '\u0631\u0648\u0627\u0647', '\u0631\u0648\u0627\u0647\u0627', '\u0631\u0648\u0627\u0647\u0645\u0627', '\u0623\u062e\u0631\u062c\u0647', '\u0623\u062e\u0631\u062c\u0647\u0627', '\u0623\u062e\u0631\u062c\u0627\u0647', '\u062e\u0631\u062c\u0647', '\u0631\u0648\u0649', '\u0623\u062e\u0631\u062c'].map(fold));
const BUKHARI = fold('\u0627\u0644\u0628\u062e\u0627\u0631\u064a');
const MUSLIM = fold('\u0645\u0633\u0644\u0645');
const dropJoin = (w) => (/^[\u0648\u0641]../u.test(w) ? w.slice(1) : w);

/** The collections a text names, as folded keys. `loose`: a text that only names books (a takhrij's
 *  parenthetical, its proof list), where every known name counts. */
export function collectionsNamed(text, loose = false) {
  const words = normalizeArabic(String(text || '')).split(' ').filter(Boolean);
  const out = [];
  const add = (key) => { if (!out.includes(key)) out.push(key); };
  let prevNamed = false;
  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    const forms = [word];
    if (/^[\u0648\u0641]../u.test(word)) forms.push(word.slice(1));
    if (word.startsWith('\u0644\u0644')) forms.push('\u0627\u0644' + word.slice(2));
    let named = false;
    for (const form of forms) {
      const two = COLLECTIONS_TWO.get(form + ' ' + (words[i + 1] || ''));
      if (two) { add(two); i += 1; named = true; break; }
      if (form + ' ' + (words[i + 1] || '') === AGREED_UPON && !JURISTS_AFTER.has(words[i + 2] || '')) {
        add(BUKHARI); add(MUSLIM); i += 1; named = true; break;
      }
      if (BOTH_SHAYKHS.has(form)) { add(BUKHARI); add(MUSLIM); named = true; break; }
      if (COLLECTIONS_ONE.has(form)) { add(COLLECTIONS_ONE.get(form)); named = true; break; }
      if (COLLECTIONS_AFTER_CONTEXT.has(form)
        && (loose || COLLECTION_CONTEXT.has(dropJoin(words[i - 1] || '')) || (form !== word && prevNamed))) {
        add(COLLECTIONS_AFTER_CONTEXT.get(form)); named = true; break;
      }
    }
    prevNamed = named;
  }
  return out;
}

// A narrator is named "min hadith / min riwayat X", or "an X" with the Companion's prayer after the name.
const NARRATOR_STOP = new Set(['\u0631\u0636\u064a', '\u0623\u0646', '\u0623\u0646\u0647', '\u0642\u0627\u0644', '\u0642\u0627\u0644\u062a', '\u0639\u0646', '\u0641\u064a', '\u0639\u0646\u062f', '\u0631\u0648\u0627\u0647', '\u0623\u062e\u0631\u062c\u0647', '\u064a\u0642\u0648\u0644', '\u0633\u0645\u0639\u062a',
  '\u0645\u0631\u0641\u0648\u0639\u0627', '\u0627\u0644\u0646\u0628\u064a', '\u0631\u0633\u0648\u0644'].map(fold));
const NOT_A_NARRATOR = new Set(['\u0627\u0644\u0646\u0628\u064a', '\u0631\u0633\u0648\u0644', '\u0627\u0644\u0644\u0647', '\u0623\u0628\u064a\u0647', '\u0647\u0630\u0627', '\u0630\u0644\u0643', '\u0627\u0644\u0625\u0645\u0627\u0645', '\u0627\u0644\u0634\u064a\u062e'].map(fold));
const MIN = fold('\u0645\u0646');
const MIN_HADITH = new Set(['\u062d\u062f\u064a\u062b', '\u0631\u0648\u0627\u064a\u0629'].map(fold));
const AN = fold('\u0639\u0646');
const RADIYA = fold('\u0631\u0636\u064a');
// C6: "rawahu / rawa X" with the Companion's prayer after the name names X as the narrator.
// C8: "hadha al-hadith" between the verb and the name ("rawa hadha al-hadith Abu Malik ...").
const NAME_THIS = ['\u0647\u0630\u0627', '\u0627\u0644\u062d\u062f\u064a\u062b'].map(fold);
// C8: a pronoun between the verb and the name ("rawahu huwa Anas ...").
const NAME_PRONOUNS = new Set(['\u0647\u0648', '\u0647\u064a'].map(fold));
const NARRATED_BY = new Set(['\u0631\u0648\u0627\u0647', '\u0631\u0648\u0649'].map(fold));
// ITEM 35-D4 C7 (brain35-5 Z8): «عن طريق مالك» after a collection names a route, not a narrator.
const TARIQ = fold('\u0637\u0631\u064a\u0642');
const CLAUSE_RE = /[.,\u060c\u061b;:!?\u061f\n\u00ab\u00bb()\ufd3e\ufd3f]/u;

/** The narrators a text names, each as its folded words joined by one space. */
// ITEM 35-D4 C7 (brain35-5 Z8, 2026-11-08): each narrator with whether he was named in a TAKHRIJ frame -- «عن X» after a collection
// named earlier in the same clause («أخرجه البخاري عن علي», «رواه مسلم عن جابر») counts with or without the prayer. MEASURED
// (DIAG4 H7, preview Q4): «عن علي» after «أخرجه البخاري» was read as nothing, so the row was never asked whether علي is its
// Companion, and the writer's wrong narrator shipped.
function narratorsNamedDetailed(text) {
  const out = [];
  for (const clause of String(text || '').split(CLAUSE_RE)) {
    const words = normalizeArabic(clause).split(' ').filter(Boolean);
    for (let i = 0; i < words.length; i += 1) {
      const head = dropJoin(words[i]);
      let from = -1;
      if (head === MIN && MIN_HADITH.has(words[i + 1] || '')) from = i + 2;
      else if (head === AN || NARRATED_BY.has(head)) from = i + 1;
      if (from < 0) continue;
      // C8: "rawahu huwa Anas ...", "rawa hadha al-hadith Anas ..." -- what stands between the verb and the name is not it.
      if (NAME_PRONOUNS.has(words[from] || '')) from += 1;
      else if (words[from] === NAME_THIS[0] && words[from + 1] === NAME_THIS[1]) from += 2;
      const name = [];
      let k = from;
      while (k < words.length && name.length < 4 && !NARRATOR_STOP.has(words[k])) { name.push(words[k]); k += 1; }
      if (!name.length || NOT_A_NARRATOR.has(name[0])) continue;
      const prayed = words[k] === RADIYA;
      const takhrijFrame = head === AN && words.slice(0, i).some((w) => collectionsNamed(dropJoin(w), true).length > 0); // ITEM 35-D4 C7 (brain35-5 Z8)
      if (takhrijFrame && name[0] === TARIQ) continue; // ITEM 35-D4 C7 (brain35-5 Z8): «عن طريق …» is a route
      if ((head === AN || NARRATED_BY.has(head)) && !prayed && !takhrijFrame) continue;
      if (!prayed && k < words.length && !NARRATOR_STOP.has(words[k])) continue;
      const joined = name.join(' ');
      // C6: a collection at the name's head ("an al-Bukhari") is not a narrator; a collection's word later in
      // it is his lineage ("Anas ibn Malik").
      // C8: the head is the name's first word, or a two-word collection ("Abu Dawud"); a kunya or a lineage whose
      // second word is a collection's ("Abu Malik al-Ash'ari", "ibn Malik") is a name.
      if (collectionsNamed(name[0], true).length || COLLECTIONS_TWO.has(name.slice(0, 2).join(' '))) continue;
      if (!out.some((d) => d.name === joined)) out.push({ name: joined, takhrij: !!takhrijFrame }); // ITEM 35-D4 C7 (brain35-5 Z8)
    }
  }
  return out;
}

/** The narrators a text names, each as its folded words joined by one space. */
export function narratorsNamed(text) {
  return narratorsNamedDetailed(text).map((d) => d.name);
}
/** ITEM 35-D4 C7 (brain35-5 Z8): the narrators a text names in a takhrij frame («أخرجه البخاري عن X»), folded. */
export function takhrijNarratorsNamed(text) {
  return narratorsNamedDetailed(text).filter((d) => d.takhrij).map((d) => d.name);
}
// the words after «عن» that are not a Companion's name, and the words that end one (folded)
const ISNAD_NAME_END_RE = /(?:^|\s)عن\s+((?:\S+\s+){0,3}?\S+?)(?=\s+(?:حدثنا|اخبرنا|انبانا|قال|قالت|عن|انه|ان|رضي|النبي|رسول|يقول|سمعت)|\s*$)/gu;
/** ITEM 35-D4 C7 (brain35-5 Z8): the Companion of a stored row's isnad -- the LAST «عن X» (one to four words) before the matn's
 *  first quotation mark or colon (al-Bukhari's shaykh is the FIRST name after «حدثنا»). MEASURED (DIAG4 H7, six Bukhari isnads):
 *  the first name is the shaykh every time, the last «عن X» the Companion every time. Empty when the row has no «عن X». */
export function companionOfIsnad(rowText) {
  const rawText = String(rowText || '');
  const cut = rawText.search(/[\u00ab"\u201c\ufd3f]|\u0642\u0627\u0644\u062a?\s*[:\uff1a]/u); // the matn opens on a quotation mark or on «قال:» / «قالت:»
  const isnad = normalizeArabic(cut >= 0 ? rawText.slice(0, cut) : rawText);
  let last = '';
  for (const m of isnad.matchAll(ISNAD_NAME_END_RE)) { if (!NOT_A_NARRATOR.has(m[1].split(' ')[0])) last = m[1]; }
  return last;
}

// C6: does a folded text name this narrator? His whole name, or its head: the text may leave out a title
// before it (al-sahabi al-jalil, sayyiduna) and the nisba or epithet after his lineage, but never a
// lineage ("ibn X") the unit gives, and the text's name must end where that head ends (no other "ibn").
const LINEAGE = new Set(['\u0628\u0646', '\u0627\u0628\u0646', '\u0628\u0646\u062a'].map(fold));
const KUNYA = new Set(['\u0623\u0628\u0648', '\u0623\u0628\u064a', '\u0623\u0628\u0627', '\u0623\u0645', '\u0627\u0628\u0646'].map(fold));
const TITLES = new Set(['\u0627\u0644\u0635\u062d\u0627\u0628\u064a', '\u0627\u0644\u062c\u0644\u064a\u0644', '\u0633\u064a\u062f\u0646\u0627'].map(fold));
// C8: a kunya in any case -- abu, abi, aba -- is one word.
// C8: kunyaCase (a kunya in any case is one word) is declared above namesSchool since brain35-5 Z3; used here by textNamesNarrator.
export function textNamesNarrator(folded, name) {
  const padded = ' ' + kunyaCase(folded) + ' ';
  let parts = kunyaCase(name).split(' ').filter(Boolean);
  while (parts.length > 1 && TITLES.has(parts[0])) parts = parts.slice(1);
  if (!parts.length) return false;
  let least = KUNYA.has(parts[0]) ? 2 : 1;
  parts.forEach((word, i) => { if (LINEAGE.has(word)) least = Math.max(least, i + 2); });
  for (let n = parts.length; n >= Math.min(least, parts.length); n -= 1) {
    const head = ' ' + parts.slice(0, n).join(' ') + ' ';
    if (n === parts.length && padded.includes(head)) return true;
    for (let at = padded.indexOf(head); at >= 0; at = padded.indexOf(head, at + 1)) {
      if (!LINEAGE.has(padded.slice(at + head.length).split(' ')[0])) return true;
    }
  }
  return false;
}

const QUOTED_RUN_RE = /\u00ab[^\u00ab\u00bb]*\u00bb|\u201c[^\u201c\u201d]*\u201d|\ufd3f[^\ufd3e\ufd3f]*\ufd3e/gu;
const HADITH_WORD_RE = /^[\u0648\u0641\u0628\u0644]?(?:\u0627\u0644)?\u062d\u062f\u064a\u062b$/u;
const HADITH_VERBS = new Set(['\u0631\u0648\u0627\u0647', '\u0631\u0648\u0627\u0647\u0627', '\u0631\u0648\u0627\u0647\u0645\u0627', '\u0623\u062e\u0631\u062c\u0647', '\u0623\u062e\u0631\u062c\u0647\u0627', '\u0623\u062e\u0631\u062c\u0627\u0647', '\u062e\u0631\u062c\u0647', '\u0631\u0648\u0649', '\u0623\u062e\u0631\u062c', '\u0648\u0631\u062f'].map(fold));

/**
 * The hadith claim of one unit, or null when it attributes nothing to a hadith: it names a collection or
 * a narrator, and it carries the hadith's text -- its own quoted matn(s), or, when it quotes none but
 * speaks of "the hadith" or credits one ("rawahu ..."), the `referent`: the matn the answer quoted last,
 * else the hadith the question names.
 */
export function hadithClaimOf(text, ownMatns = [], referent = []) {
  const bare = String(text || '').replace(QUOTED_RUN_RE, ' ');
  const collections = collectionsNamed(bare);
  const narrators = narratorsNamed(bare);
  const takhrijNarrators = takhrijNarratorsNamed(bare); // ITEM 35-D4 C7 (brain35-5 Z8)
  if (!collections.length && !narrators.length) return null;
  const own = ownMatns.length > 0;
  const words = normalizeArabic(bare).split(' ').filter(Boolean);
  const speaksOfOne = words.some((w) => HADITH_WORD_RE.test(w) || HADITH_VERBS.has(dropJoin(w)));
  const matns = own ? [...ownMatns] : (speaksOfOne ? referent.filter(Boolean) : []);
  if (!matns.length) return null;
  return { matns, collections, narrators, takhrijNarrators, own };
}

// The words a credit may hold beside the names it gives and still be nothing but those names.
const CREDIT_FILLER = new Set(['\u0641\u064a', '\u0635\u062d\u064a\u062d\u0647', '\u0635\u062d\u064a\u062d\u064a\u0647\u0645\u0627', '\u0627\u0644\u0635\u062d\u064a\u062d', '\u0635\u062d\u064a\u062d', '\u0633\u0646\u0646\u0647', '\u0645\u0633\u0646\u062f\u0647', '\u0627\u0644\u0625\u0645\u0627\u0645', '\u0639\u0646\u062f', '\u0645\u0646',
  '\u062d\u062f\u064a\u062b', '\u0631\u0648\u0627\u064a\u0629', '\u0631\u0636\u064a', '\u0627\u0644\u0644\u0647', '\u0639\u0646\u0647', '\u0639\u0646\u0647\u0627', '\u0639\u0646\u0647\u0645\u0627', '\u0639\u0646\u0647\u0645', '\u0648', '\u0631\u0648\u0627\u0647', '\u0631\u0648\u0627\u0647\u0627', '\u0631\u0648\u0627\u0647\u0645\u0627', '\u0623\u062e\u0631\u062c\u0647', '\u0623\u062e\u0631\u062c\u0647\u0627',
  '\u0623\u062e\u0631\u062c\u0627\u0647', '\u062e\u0631\u062c\u0647', '\u0631\u0648\u0649', '\u0623\u062e\u0631\u062c', '\u0648\u0631\u062f', '\u0643\u062a\u0627\u0628\u0647', '\u0644\u0641\u0638\u0647', '\u0628\u0644\u0641\u0638\u0647', '\u0647\u0630\u0627', '\u0627\u0644\u062d\u062f\u064a\u062b',
  // C6: the credit span ends on "'an" when the narrator follows it ("rawahu al-Bukhari wa-Muslim 'an").
  '\u0639\u0646'].map(fold));

/** Does `credit` name nothing but the collections and narrators `claim` proved (at least one of them)? */
export function claimOnlyNames(credit, claim) {
  const words = normalizeArabic(String(credit || '')).split(' ').filter(Boolean);
  let named = 0;
  for (let i = 0; i < words.length;) {
    const pair = words.slice(i, i + 2).join(' ');
    const pairKeys = i + 1 < words.length ? collectionsNamed(pair, true) : [];
    if (pairKeys.length && pairKeys.every((k) => claim.collections.includes(k)) && collectionsNamed(words[i], true).length === 0) {
      named += 1; i += 2; continue;
    }
    const keys = collectionsNamed(words[i], true);
    if (keys.length) {
      if (!keys.every((k) => claim.collections.includes(k))) return false;
      named += 1; i += 1; continue;
    }
    const narrator = claim.narrators.find((n) => words.slice(i, i + n.split(' ').length).join(' ') === n
      || words.slice(i, i + n.split(' ').length).map(dropJoin).join(' ') === n);
    if (narrator) { named += 1; i += narrator.split(' ').length; continue; }
    if (CREDIT_FILLER.has(words[i]) || CREDIT_FILLER.has(dropJoin(words[i]))) { i += 1; continue; }
    return false;
  }
  return named > 0;
}

/** Two matns are one hadith on C1's fold: equal, or one inside the other. */
export function sameCarriedMatn(a, b) {
  const one = foldCarried(a);
  const two = foldCarried(b);
  return one.length > 0 && two.length > 0 && (one === two || one.includes(two) || two.includes(one));
}

const ASKED_QUOTE_RE = /\u00ab([^\u00ab\u00bb]{2,300})\u00bb/u;
// SPEED PIPES3 (F, round 8 question 11): "al-hadith" with the article and no colon is described by what follows it, not
// named: "ma al-hadith al-warid fi fadl al-siwak? wa-man rawah?" read "al-warid fi fadl al-siwak" as the asked matn, and C7
// waited for a unit proved on it -- six units held, 16.7 s of writing, then the old path (first character at 35.2 s).
// Group 1 is the article, group 2 the colon, group 3 the text.
const ASKED_HADITH_RE = /(?:^|[^\u0621-\u064a])[\u0648\u0641\u0628\u0644]?(\u0627\u0644)?\u062d\u062f\u064a\u062b\s*([:\uff1a])?\s*([^\u061f?!.\n\u060c\u00ab\u00bb]{2,300})/u;
/** The hadith the question names -- quoted, or after the word "hadith" -- or '' (never logged). */
// ITEM 35-D4 C8 (brain35-5 Z9, 2026-11-08): a question with no guillemets runs its matn into the next question part. MEASURED
// (DIAG4 H3 §3, preview Q1b «ما درجة حديث حب الوطن من الإيمان ومن أخرجه؟»): the matn read «حب الوطن من الإيمان ومن أخرجه», so
// asksHadithSource found no source word in the rest and no collector sentence came. The unquoted matn stops before a second part
// opened by «ومن» / «وما» / «وهل» / «وكيف» / «ومتى» / «وأين»; a quoted matn (guillemets, or a target findTargets read) is untouched.
const ASKED_NEXT_PART_RE = /\s+\u0648(?:\u0645\u0646|\u0645\u0627|\u0647\u0644|\u0643\u064a\u0641|\u0645\u062a\u0649|\u0623\u064a\u0646|\u0627\u064a\u0646)(?=\s)/u;
export function askedHadithOf(question) {
  const q = String(question || '');
  const named = ASKED_HADITH_RE.exec(q);
  let m = (findTargets(q).targets[0] || {}).matn || (ASKED_QUOTE_RE.exec(q) || [])[1] || '';
  if (!m && named && !(named[1] && !named[2])) {
    m = named[3] || '';
    const next = ASKED_NEXT_PART_RE.exec(m); // ITEM 35-D4 C8 (brain35-5 Z9): the unquoted matn ends before the next question part
    if (next && next.index > 0) m = m.slice(0, next.index);
  }
  const matn = withoutAskedCredit(m.trim());
  return foldCarried(matn).length >= MIN_CARRIED_LETTERS ? matn : '';
}
/** CC40 H2: HOW the question names its hadith -- 'quoted' (guillemets, or a quotation findTargets reads as a hadith), 'named' (the words after the word
 * "hadith", with no quotation: they may be a hadith's own words or the reader's subject -- the library says which, lib/before-writing-v2.js), or ''. */
export function askedHadithFormOf(question) {
  const q = String(question || '');
  if (!askedHadithOf(q)) return '';
  return (findTargets(q).targets[0] || {}).matn || (ASKED_QUOTE_RE.exec(q) || [])[1] ? 'quoted' : 'named';
}
/** CC26 H: the hadith a TEXT itself quotes -- the first target findTargets reads in it (a quotation ascribed to the Prophet, or one a text
 * introduces as a hadith) -- or ''. A quoted title, a quoted phrase and the bare word "hadith" in running prose are no hadith: a given
 * text is prose, where askedHadithOf's two question forms would read them as one. Never logged. */
export function quotedHadithOf(text) {
  const matn = String((findTargets(String(text || '')).targets[0] || {}).matn || '').trim();
  return foldCarried(matn).length >= MIN_CARRIED_LETTERS ? matn : '';
}
// C8: a credit the question adds after the hadith ("... fi al-sahihayn", "... 'inda Muslim") is not the hadith's text:
// the matn stops before "fi" / "'inda" when all that follows names collections (claimOnlyNames).
const CREDIT_LEAD = new Set(['\u0641\u064a', '\u0639\u0646\u062f'].map(fold));
function withoutAskedCredit(matn) {
  const words = String(matn || '').split(/\s+/u);
  for (let i = 1; i < words.length; i += 1) {
    if (!CREDIT_LEAD.has(dropJoin(fold(words[i])))) continue;
    const rest = words.slice(i).join(' ');
    const keys = collectionsNamed(rest, true);
    if (keys.length && claimOnlyNames(rest, { collections: keys, narrators: [] })) return words.slice(0, i).join(' ');
  }
  return String(matn || '');
}

// SPEED FIX 5, C7. The question asks for the source of the hadith it names: "man rawa / man rawahu / man akhrajahu /
// man al-sahabi alladhi rawahu", "ayna", "fi ayy kitab", "masdaruhu", "takhrijuhu", or "hal ... fi al-sahihayn / fi
// sahih Muslim" (a collection named after "hal", when it asks for no grading). A grading question ("ma sihhat hadith
// ...", "hal hadith ... sahih") is not one, and neither is a question that names no hadith.
const SOURCE_AFTER_MAN = new Set(['\u0631\u0648\u0649', '\u0631\u0648\u0627\u0647', '\u0631\u0648\u0627\u0647\u0627', '\u064a\u0631\u0648\u064a', '\u0627\u062e\u0631\u062c', '\u0627\u062e\u0631\u062c\u0647', '\u0627\u062e\u0631\u062c\u0647\u0627', '\u062e\u0631\u062c', '\u062e\u0631\u062c\u0647', '\u0627\u0644\u0631\u0627\u0648\u064a', '\u0631\u0627\u0648\u064a', '\u0631\u0627\u0648\u064a\u0647', '\u0627\u0644\u0635\u062d\u0627\u0628\u064a'].map(fold));
const SOURCE_WORDS = new Set(['\u0627\u064a\u0646', '\u062a\u062e\u0631\u064a\u062c', '\u062a\u062e\u0631\u064a\u062c\u0647', '\u0645\u0635\u062f\u0631', '\u0645\u0635\u062f\u0631\u0647', '\u0645\u0635\u062f\u0631\u0647\u0627'].map(fold));
const WHICH_BOOK = new Set(['\u0643\u062a\u0627\u0628', '\u0643\u062a\u0628', '\u0627\u0644\u0643\u062a\u0628', '\u0645\u0635\u062f\u0631', '\u0635\u062d\u0627\u0628\u064a', '\u0627\u0644\u0635\u062d\u0627\u0628\u0647'].map(fold));
const GRADING_WORDS = new Set(['\u0635\u062d\u0647', '\u062f\u0631\u062c\u0647', '\u0636\u0639\u064a\u0641', '\u0636\u0639\u0641', '\u0645\u0648\u0636\u0648\u0639', '\u064a\u0635\u062d', '\u0635\u062d\u064a\u062d', '\u062b\u0627\u0628\u062a'].map(fold));
const MAN_W = fold('\u0645\u0646');
const WHICH_W = fold('\u0627\u064a');
const HAL_W = fold('\u0647\u0644');
export function asksHadithSource(question) {
  const q = String(question || '');
  const matn = askedHadithOf(q);
  if (!matn) return false;
  const rest = q.replace(matn, ' ');
  const words = normalizeArabic(rest).split(' ').filter(Boolean).map(dropJoin);
  const asks = words.some((w, i) => SOURCE_WORDS.has(w)
    || (w === MAN_W && (SOURCE_AFTER_MAN.has(words[i + 1] || '') || SOURCE_AFTER_MAN.has(words[i + 2] || '')))
    || (w === WHICH_W && WHICH_BOOK.has(words[i + 1] || '')));
  if (asks) return true;
  // "sahih" before a collection is the book's name ("sahih Muslim"), not a grade.
  const grades = words.some((w, i) => GRADING_WORDS.has(w) && !(w === fold('\u0635\u062d\u064a\u062d') && collectionsNamed(words[i + 1] || '', true).length));
  return words[0] === HAL_W && !grades && collectionsNamed(rest).length > 0;
}
// SPEED PIPES2 fix 4 (item 2): "what did X narrate about Y?" asks for X's narration. MEASURED (round 7, question 9,
// "what did Abu Hurayra narrate about his keeping to the Prophet?"): the judge kept seven texts on why he narrated
// much and none with his narration, and the answer gave the reasons without the narration; round 6's question 22
// (Anas and his service) is the same shape. The question's narrator, or '' -- a collection is not a narrator.
const NARRATION_ASK = new Set(['\u0645\u0627', '\u0645\u0627\u0630\u0627', '\u0648\u0645\u0627', '\u0641\u0645\u0627'].map(fold));
const NARRATION_REL = new Set(['\u0627\u0644\u0630\u064a', '\u0627\u0644\u062a\u064a', '\u0627\u0644\u062d\u062f\u064a\u062b', '\u0627\u0644\u0627\u062d\u0627\u062f\u064a\u062b', '\u0627\u0644\u0631\u0648\u0627\u064a\u0647', '\u0627\u0644\u0631\u0648\u0627\u064a\u0627\u062a'].map(fold));
const NARRATION_VERBS = new Set(['\u0631\u0648\u0627\u0647', '\u0631\u0648\u0627\u0647\u0627', '\u0631\u0648\u0649', '\u064a\u0631\u0648\u064a'].map(fold));
const NARRATOR_END = new Set(['\u0639\u0646', '\u0641\u064a', '\u0645\u0646', '\u0631\u0636\u064a', '\u062d\u0648\u0644', '\u0628\u0634\u0627\u0646', '\u0628\u062e\u0635\u0648\u0635', '\u0639\u0644\u064a\u0647', '\u0644\u0646\u0627'].map(fold));
export function askedNarratorOf(question) {
  const words = normalizeArabic(String(question || '')).split(' ').filter(Boolean);
  if (!NARRATION_ASK.has(words[0] || '')) return '';
  for (let i = 1; i < Math.min(words.length, 5); i += 1) {
    if (!NARRATION_VERBS.has(words[i])) continue;
    if (!words.slice(1, i).every((w) => NARRATION_REL.has(w))) return '';
    const name = [];
    for (let k = i + 1; k < words.length && name.length < 4 && !NARRATOR_END.has(words[k]); k += 1) name.push(words[k]);
    if (!name.length || collectionsNamed(name[0], true).length || NOT_A_NARRATOR.has(name[0])) return '';
    return name.join(' ');
  }
  return '';
}
/** Does a unit quote a narration of `narrator`: a quoted text, and the narrator named in it or in a row it cites? */
function quotesNarrationOf(text, cited, narrator) {
  const runs = String(text || '').match(QUOTED_RUN_RE) || [];
  if (!runs.some((run) => foldCarried(run).length >= MIN_CARRIED_LETTERS)) return false;
  return [String(text || ''), ...cited.map((row) => pinnedTextOf(row))].some((t) => textNamesNarrator(normalizeArabic(t), narrator));
}

const HADHA_W = fold('\u0647\u0630\u0627');
const AL_HADITH_W = fold('\u0627\u0644\u062d\u062f\u064a\u062b');
/** C7: does the unit open with "hadha al-hadith" or "al-hadith" (bare: behind wa/fa it is R5's connector)? */
export function opensWithThisHadith(text) {
  const words = normalizeArabic(String(text || '').replace(MARKS_RE, '')).split(' ').filter(Boolean);
  return words[0] === AL_HADITH_W || (words[0] === HADHA_W && words[1] === AL_HADITH_W);
}

// The sentence a hadith named only by reference is looked up in.
const PROPHET_SAID = '\u0642\u0627\u0644 \u0631\u0633\u0648\u0644 \u0627\u0644\u0644\u0647 \u0635\u0644\u0649 \u0627\u0644\u0644\u0647 \u0639\u0644\u064a\u0647 \u0648\u0633\u0644\u0645: ';

// SPEED FIX 2, C3: every reason a unit is held, as the code names it. Telemetry reports one count per
// reason under heldFieldOf(reason) (lib/before-writing-v2.js), so this list is closed.
export const BW2_HOLD_REASONS = Object.freeze([
  'empty', 'tool_announcement', 'review_failed',
  'self_contradiction', 'incomplete_sentence', 'answer_gender_mismatch',
  'grade_conflict',
  'unsupported_attribution', 'uncited_attribution', 'uncited_ruling', 'removed_person',
  'unsupported_group', 'unsupported_consensus', 'unsupported_school',
  'unsupported_matn', 'takhrij_refused', 'takhrij_emptied', 'takhrij_emptied_frame', 'grade_rule_failed', 'grade_emptied', 'repeat',
  'dependent_on_held', 'dependent_opening', 'dangling_lead_in',
  // ITEM 35-D4 C6 (b) (brain35-5 Z7): an evidence block whose stance never went out.
  'evidence_of_held_stance',
  'not_covered', 'not_covered_sentence',
  // SPEED PIPES fix 7: a heading nothing released came under.
  'empty_heading',
  // ITEM 35 J (brain35-5e, the owner 2026-11-09): a unit that names the Ja'fari school in a turn whose question does not.
  'banned_school',
]);
// CC26 H (2026-12-20): WHICH RULE OF THE OPENING HELD A UNIT. MEASURED (CC25 R4; LIVE10 D3): eight rules of the opening and the two waits
// beside them share the one hold word `dependent_opening`, so the log gave one count for ten seats and nobody could say which had held a
// reply's first sentence. Each hold under that word now leaves one closed word of this list, in the order held (the summary's `openings`;
// lib/before-writing-v2.js writes them on the [bw2] line as heldOpeningRules). The eight rules: an opening that points back with nothing
// cited or proved before it (`backref`); an implied subject with nothing substantive before it (`implicit`); "this hadith" while no hadith
// is out and none is asked (`this_hadith`); a hadith spoken of while a hadith text was held and none is out (`held_hadith`); a dependent
// opening at the head of the reply (`head`); a verb with no subject supplied (`no_subject`); an implied speaker whose unit cites none of the
// rows of the unit before it (`implied_speaker`); a speech verb with no speaker after a question that names nobody (`speech`). The two waits:
// a unit before the first proof of the asked hadith (`awaits_hadith`), a unit before the asked narrator's narration (`awaits_narrator`).
export const BW2_OPENING_RULES = Object.freeze(['backref', 'implicit', 'this_hadith', 'held_hadith', 'head', 'no_subject', 'implied_speaker', 'speech', 'awaits_hadith', 'awaits_narrator']);
/** unsupported_matn -> heldUnsupportedMatn */
export function heldFieldOf(reason) {
  return 'held' + String(reason).split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('');
}

export function pinnedTextOf(row) {
  return String((row && (row.writerText || row.fullText || row.text)) || '');
}

// N2(b): only the asked matn in a single writer-visible row opens this gate.
// Keep words and punctuation: this is normalized containment, not fuzzy overlap,
// a match in metadata, or a phrase assembled across different evidence rows.
export function pinnedRowsCarryAskedMatn(rows, matn) {
  const normalize = (s) => String(s).normalize('NFKC')
    .replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/gu, '')
    .replace(/[\u0622\u0623\u0625\u0671]/gu, '\u0627')
    .replace(/[\u0624\u0626]/gu, '\u0621')
    .replace(/[\u0649\u06cc]/gu, '\u064a').replace(/\u0629/gu, '\u0647')
    .replace(/\s+/gu, ' ').trim();
  const asked = normalize(matn);
  return asked.length > 0 && rows.some((row) => normalize(pinnedTextOf(row)).includes(asked));
}

function evidenceOf(row, writerRefs) {
  const evidence = { ...reviewerEvidence(row), snippet: pinnedTextOf(row) };
  if (row.kind === 'lib_book' && writerRefs.includes(row.ref) && !evidence.innerQuote && evidence.authorRole !== 'compiler') {
    const id = bookIdOf(row.recordId || row.id);
    if (id && authorRoleOf(id) === 'author') evidence.catalogueAuthor = catalogueWorks().byId.get(id)?.[2];
  }
  return evidence;
}

function pageOf(row) {
  return { url: row.url || '', title: row.title || row.bookTitle || '', passage: pinnedTextOf(row) };
}

const foldedKeysIn = (folded, keys) => keys.filter((key) => folded.includes(key));

// Model-written card markup the server owns: a <source> or <book> in the writer's prose is never a
// card (only the server builds those); the markup is removed, the prose around it kept.
function stripModelCards(text) {
  return stripUnownedSourceCards(text)
    .replace(/<book\b[^>]*>[\s\S]*?<\/book>/giu, '')
    .replace(/<\/?book\b[^>]*>?/giu, '');
}

const LIST_ITEM_RE = /^([ \t]*)([0-9]+|[\u0660-\u0669]+)(\s*[.)\-]\s)/u;

// SPEED PIPES fix 7: a heading -- one short line with no sentence end, opened by an ordinal ("first",
// "second" ... "tenth") or a markdown mark, or wholly bold. MEASURED (round 6, question 27): "second:
// what the texts state on the conditions, pillars, duties and sunnas of hajj" went out with nothing under it,
// and so did "fourth"; the units under them were held. A heading now waits for the first unit under it
// that goes out, and goes out with it; the next heading or the end drops it (held as empty_heading).
const ORDINALS = ['\u0623\u0648\u0644\u0627', '\u062b\u0627\u0646\u064a\u0627', '\u062b\u0627\u0644\u062b\u0627', '\u0631\u0627\u0628\u0639\u0627', '\u062e\u0627\u0645\u0633\u0627', '\u0633\u0627\u062f\u0633\u0627', '\u0633\u0627\u0628\u0639\u0627', '\u062b\u0627\u0645\u0646\u0627', '\u062a\u0627\u0633\u0639\u0627', '\u0639\u0627\u0634\u0631\u0627'].map((w) => normalizeArabic(w));
// CC36 C3 d (2026-12-25): A HEADING OF A SPOKEN TURN ENDS ON ONE STOP MARK WHERE IT ENDS ON NONE. MEASURED (CC36 P0, a5bb2fcc): a heading goes out with
// no stop at its end and the shipped speech function hands the voice its words and the sentence after it as one run. On a spoken turn (the caller's
// word; no mode is read here) the two seats of the release that send a heading, and the stored fatwa's block, hand the line through this: where its
// last character -- behind any closing mark of bold -- is no stop mark, the ONE closed character below is put after it. Nothing else of the line moves.
export const BW2_SPOKEN_HEAD_STOP = '.';
export function bw2SpokenHead(value) {
  const line = String(value == null ? '' : value);
  const body = line.replace(/\s+$/u, '');
  if (!body || /[.!?\u061f\u061b:\u060c\u2026\u06d4][*_]*$/u.test(body)) return line;
  return body + BW2_SPOKEN_HEAD_STOP + line.slice(body.length);
}
export function isHeadingUnit(body) {
  const line = stripCitations(String(body || '')).trim();
  if (!line || /\n/u.test(line) || line.length > 120 || /[.!?\u061f\u06d4]$/u.test(line)) return false;
  if (/^#{1,6}\s/u.test(line) || /^\*\*[^*]+\*\*:?$/u.test(line)) return true;
  const first = normalizeArabic(line).split(' ')[0] || '';
  return ORDINALS.includes(first);
}
// SPEED PIPES2 fix 12 (item 7): a heading whose only content is the khilaf tail or the source line is an empty heading.
// MEASURED (round 7): question 2 showed "tanbih 'ala hudud al-nusus" and question 8 "ma lam aqif 'alayh" with nothing
// under them but the khilaf tail and the source line -- plain title lines (no ordinal, no markdown), so isHeadingUnit
// did not know them and they went out as units; a heading it knows cannot reach the screen empty (PIPES fix 7). A
// short line of two to eight words, uncited, with no sentence end, no list mark, no quotation, not opening on "wa"
// and stating no ruling, is a title: it waits for the first unit under it that goes out, as a heading does.
export function isPlainTitleUnit(body) {
  // SPEED PIPES4 (D): a labelled question states nothing, so a mark on it does not make it content.
  if (isLabelledQuestionTitle(stripCitations(String(body || '')).trim())) return true;
  if (collectCited(String(body || '')).length) return false;
  const line = stripCitations(String(body || '')).trim();
  if (!line || /\n/u.test(line) || line.length > 70 || /[.!?\u061f\u06d4:\uff1a]$/u.test(line)) return false;
  if (/^[-*\u2022\d\u0660-\u0669]/u.test(line) || /[\u00ab\u00bb\ufd3f"]/u.test(line)) return false;
  const folded = normalizeArabic(line);
  const words = folded.split(' ').filter(Boolean);
  if (words.length < 2 || words.length > 8 || /^\u0648/u.test(words[0])) return false;
  return !statesRuling(folded);
}
// ITEM 35-D2 R2 (brain35-2 F1, 2026-11-07): an enumeration label with its subject, a comma, then a clause («الشرط الأول:
// الإسلام، فلا يجب الحج على الكافر…»). MEASURED (DIAG2 HB2 V10 / V17 on the real turn): when the clause failed a check (an
// unproven quoted matn, an uncited group view) the whole unit was held and the answer opened on «الشرط الثاني». Group 1 is
// the label with its subject, group 2 the comma with the space after it, group 3 the clause. The subject is two to forty
// characters with no comma, stop, line break, quotation mark or citation, and it is not a report or an attribution
// (قال / ذهب / عند / يرى): such a subject stays with its clause under today's rules. The feminine ordinals stand beside the
// masculine ones because two of the nouns (الحالة, الصورة) take only them.
export const LABELLED_UNIT_RE = /^((?:الشرط|الركن|القسم|الحالة|السبب|النوع|الصورة)\s+(?:الأول|الثاني|الثالث|الرابع|الخامس|السادس|السابع|الثامن|التاسع|العاشر|الأولى|الثانية|الثالثة|الرابعة|الخامسة|السادسة|السابعة|الثامنة|التاسعة|العاشرة)\s*[:：]\s*(?![^،.\n«»\[\]]{0,40}(?:قال|ذهب|عند|يرى))[^،.\n«»\[\]]{2,40})([،,]\s*)(\S[\s\S]*)$/u;
// SPEED PIPES4 (D, order section 5): MEASURED (round 9, 16): "mas'ala: hal yataqaddamu 'an yamin al-imam?" went out with
// nothing under it and another "mas'ala: hal yajdhibu ahadan min al-saff?" right after. A title that asks its question
// ends on the question mark, which isPlainTitleUnit reads as a sentence end, so it was a unit and never waited. One word,
// a colon, then a question -- the word not a verb of saying ("qala: ...?" quotes a question) -- is a title too.
const LABELLED_QUESTION_RE = /^([\u0600-\u06ff]+)[ \t]*[:\uff1a][ \t]*([^\n:\uff1a]+?)[ \t]*[?\u061f]$/u;
function isLabelledQuestionTitle(line) {
  const m = LABELLED_QUESTION_RE.exec(line);
  if (!m || line.length > 90 || /[\u00ab\u00bb\ufd3f"]/u.test(line)) return false;
  const label = normalizeArabic(m[1].replace(MARKS_RE, ''));
  if (!label || SPEECH_SET.has(label) || /^[\u0648\u0641]/u.test(label) && SPEECH_SET.has(label.slice(1))) return false;
  const words = normalizeArabic(m[2]).split(' ').filter(Boolean);
  return words.length >= 2 && words.length <= 12;
}

// SPEED PIPES2 fix 11 (item 6): the ordinals that go out are numbered in sequence. MEASURED (round 7): question 1 showed
// "second, third, fourth, sixth" and question 8 "first, second, fourth" -- the headings between were empty and
// dropped (PIPES fix 7), the ones after kept the writer's numbers. The first word of a released line that is an
// ordinal is rewritten to the next in sequence; its tanween and what follows it (the colon, the title) stay.
const ORDINAL_WORDS = ['\u0623\u0648\u0644\u0627', '\u062b\u0627\u0646\u064a\u0627', '\u062b\u0627\u0644\u062b\u0627', '\u0631\u0627\u0628\u0639\u0627', '\u062e\u0627\u0645\u0633\u0627', '\u0633\u0627\u062f\u0633\u0627', '\u0633\u0627\u0628\u0639\u0627', '\u062b\u0627\u0645\u0646\u0627', '\u062a\u0627\u0633\u0639\u0627', '\u0639\u0627\u0634\u0631\u0627'];
const ORDINAL_HEAD_RE = /^([\u0600-\u06ff]+)/u;
/** CC55 T1: the place of the ordinal a line opens on -- 0 for "firstly", "the first view:" --, or -1. */
export function ordinalPlaceOf(text) {
  const line = String(text || ''); const m = ORDINAL_HEAD_RE.exec(line); const at = m ? ORDINALS.indexOf(normalizeArabic(m[1].replace(MARKS_RE, ''))) : -1; if (at >= 0) return at;
  const kind = kindOrdinalOf(line) === null ? null : KIND_HEAD_RE.exec(line); if (!kind) return -1; const word = normalizeArabic((kind[3] || kind[1]).replace(MARKS_RE, '')); return Math.max(ORD_ADJ_M_F.indexOf(word), ORD_ADJ_F_F.indexOf(word));
}
export function renumberOrdinal(value, index) {
  const m = ORDINAL_HEAD_RE.exec(String(value || ''));
  if (!m) return { value, ordinal: false };
  const at = ORDINALS.indexOf(normalizeArabic(m[1].replace(MARKS_RE, '')));
  if (at < 0) return { value, ordinal: false };
  if (index >= ORDINAL_WORDS.length) return { value, ordinal: true };
  const tanween = /\u064b/u.test(m[1]) ? '\u064b' : '';
  return { value: ORDINAL_WORDS[index] + tanween + String(value).slice(m[1].length), ordinal: true };
}
// SPEED PIPES3 (B, order section 4): an ordinal of the "al-qawl" kind follows its sequence. MEASURED (round 8, replayed at
// a720cd7): 3 and 18 showed "al-qawl al-thani:" with no "al-qawl al-awwal" before it -- the first view was held, the second
// kept the writer's number, and fix 11 reads "awwalan ... 'ashiran" only. A line that opens on one of these nouns and an
// ordinal adjective, or on the adjective alone, then a colon or a dash (the list form: "al-qawl al-thani:", "al-awwal --"),
// takes the next number of that noun's own sequence, in the adjective's gender. Without the colon or dash it is prose
// ("al-qawl al-awwal arjah") and is not touched.
const KIND_NOUNS = ['\u0627\u0644\u0642\u0648\u0644', '\u0627\u0644\u0648\u062c\u0647', '\u0627\u0644\u0631\u0623\u064a', '\u0627\u0644\u0645\u0630\u0647\u0628', '\u0627\u0644\u0631\u0648\u0627\u064a\u0629', '\u0627\u0644\u062d\u0627\u0644\u0629'].map((w) => normalizeArabic(w));
const ORD_ADJ_M = ['\u0627\u0644\u0623\u0648\u0644', '\u0627\u0644\u062b\u0627\u0646\u064a', '\u0627\u0644\u062b\u0627\u0644\u062b', '\u0627\u0644\u0631\u0627\u0628\u0639', '\u0627\u0644\u062e\u0627\u0645\u0633', '\u0627\u0644\u0633\u0627\u062f\u0633', '\u0627\u0644\u0633\u0627\u0628\u0639', '\u0627\u0644\u062b\u0627\u0645\u0646', '\u0627\u0644\u062a\u0627\u0633\u0639', '\u0627\u0644\u0639\u0627\u0634\u0631'];
const ORD_ADJ_F = ['\u0627\u0644\u0623\u0648\u0644\u0649', '\u0627\u0644\u062b\u0627\u0646\u064a\u0629', '\u0627\u0644\u062b\u0627\u0644\u062b\u0629', '\u0627\u0644\u0631\u0627\u0628\u0639\u0629', '\u0627\u0644\u062e\u0627\u0645\u0633\u0629', '\u0627\u0644\u0633\u0627\u062f\u0633\u0629', '\u0627\u0644\u0633\u0627\u0628\u0639\u0629', '\u0627\u0644\u062b\u0627\u0645\u0646\u0629', '\u0627\u0644\u062a\u0627\u0633\u0639\u0629', '\u0627\u0644\u0639\u0627\u0634\u0631\u0629'];
const ORD_ADJ_M_F = ORD_ADJ_M.map((w) => normalizeArabic(w));
const ORD_ADJ_F_F = ORD_ADJ_F.map((w) => normalizeArabic(w));
const KIND_HEAD_RE = /^([\u0600-\u06ff]+)(?:([ \t]+)([\u0600-\u06ff]+))?(?=[ \t]*[:\uff1a\u2014\u2013-])/u;
export function renumberKindOrdinal(value, counters) {
  const s = String(value || '');
  const m = KIND_HEAD_RE.exec(s);
  if (!m) return { value: s, ordinal: false };
  const noun = m[3] ? normalizeArabic(m[1].replace(MARKS_RE, '')) : '';
  if (m[3] && !KIND_NOUNS.includes(noun)) return { value: s, ordinal: false };
  const adj = m[3] || m[1];
  const adjAt = m[3] ? m[1].length + m[2].length : 0;
  const folded = normalizeArabic(adj.replace(MARKS_RE, ''));
  let at = ORD_ADJ_M_F.indexOf(folded);
  const feminine = at < 0;
  if (feminine) at = ORD_ADJ_F_F.indexOf(folded);
  if (at < 0) return { value: s, ordinal: false };
  const index = counters[noun] || 0;
  counters[noun] = index + 1;
  if (index >= ORD_ADJ_M.length || index === at) return { value: s, ordinal: true };
  return { value: s.slice(0, adjAt) + (feminine ? ORD_ADJ_F : ORD_ADJ_M)[index] + s.slice(adjAt + adj.length), ordinal: true };
}
// SPEED PIPES4 (B, order section 5): MEASURED (round 9, 3, nothing held): "... 'ala aqwal: al-qawl al-awwal: tahrim ..."
// sat inside a line, so the two list lines after it were renumbered to "al-awwal" and "al-thani". A list ordinal of these
// nouns after a colon inside a line counts in its noun's sequence and follows it, as a line-start one does. The noun is
// required there: a bare adjective after a colon is prose.
const KIND_INLINE_RE = /([:\uff1a][ \t]*)([\u0600-\u06ff]+)([ \t]+)([\u0600-\u06ff]+)(?=[ \t]*[:\uff1a\u2014\u2013-])/gu;
export function renumberKindOrdinalsInLine(line, counters, { head: atHead = true } = {}) {
  const head = atHead ? renumberKindOrdinal(line, counters) : { value: String(line || ''), ordinal: false };
  const s = head.value;
  const m = KIND_HEAD_RE.exec(s);
  const from = head.ordinal && m ? m[0].length : 0;
  const rest = s.slice(from).replace(KIND_INLINE_RE, (all, lead, noun, gap, adj) => {
    if (!KIND_NOUNS.includes(normalizeArabic(noun.replace(MARKS_RE, '')))) return all;
    return lead + renumberKindOrdinal(noun + gap + adj + ':', counters).value.slice(0, -1);
  });
  return s.slice(0, from) + rest;
}
// SPEED PIPES4 (B): the noun key of a line that opens on a list ordinal of these nouns ('' for the bare adjective), or null.
export function kindOrdinalOf(text) {
  const m = KIND_HEAD_RE.exec(String(text || ''));
  if (!m) return null;
  const noun = m[3] ? normalizeArabic(m[1].replace(MARKS_RE, '')) : '';
  if (m[3] && !KIND_NOUNS.includes(noun)) return null;
  const folded = normalizeArabic((m[3] || m[1]).replace(MARKS_RE, ''));
  return ORD_ADJ_M_F.includes(folded) || ORD_ADJ_F_F.includes(folded) ? noun : null;
}
// The work a library title names: the catalogue's edition marks (- \u0645\u062d\u0642\u0642\u0627, - \u0645\u062e\u0631\u062c\u0627, \u060c \u0627\u0644\u0623\u0635\u064a\u0644) taken off.
const EDITION_MARK_RE = /(?:\u060c\s*\u0627\u0644\u0623\u0635\u064a\u0644)?\s*-\s*(?:\u0645\u062d\u0642\u0642\u0627|\u0645\u062e\u0631\u062c\u0627)\s*$/u;
export function workOf(title) {
  return String(title || '').replace(EDITION_MARK_RE, '').trim();
}
// SPEED PIPES2 fix 14: the words that carry nothing by themselves (folded).
const FUNCTION_WORD_SET = foldSet(['\u0648', '\u0641', '\u0645\u0627', '\u0648\u0645\u0627', '\u0641\u0645\u0627', '\u0645\u0646', '\u0648\u0645\u0646', '\u0641\u064a', '\u0648\u0641\u064a', '\u0639\u0644\u0649', '\u0648\u0639\u0644\u0649', '\u0639\u0646', '\u0648\u0639\u0646', '\u062b\u0645', '\u0623\u0648', '\u0628\u0644', '\u0644\u0643\u0646', '\u0648\u0644\u0643\u0646', '\u0625\u0646', '\u0623\u0646', '\u0648\u0625\u0646', '\u0648\u0623\u0646', '\u0643\u0645\u0627', '\u0648\u0643\u0645\u0627', '\u0647\u0630\u0627', '\u0648\u0647\u0630\u0627', '\u0647\u0630\u0647', '\u0648\u0647\u0630\u0647', '\u0630\u0644\u0643', '\u0648\u0630\u0644\u0643', '\u0647\u0648', '\u0648\u0647\u0648', '\u0647\u064a', '\u0648\u0647\u064a', '\u0642\u062f', '\u0648\u0642\u062f', '\u0644\u0627', '\u0648\u0644\u0627', '\u0625\u0644\u0627', '\u062d\u062a\u0649', '\u0645\u0639', '\u0648\u0645\u0639', '\u0645\u0646\u0647', '\u0648\u0645\u0646\u0647', '\u0645\u0646\u0647\u0627', '\u0648\u0645\u0646\u0647\u0627', '\u0628\u0647', '\u0628\u0647\u0627', '\u0641\u064a\u0647', '\u0641\u064a\u0647\u0627', '\u0644\u0647', '\u0644\u0647\u0627', '\u0643\u0630\u0644\u0643', '\u0648\u0643\u0630\u0644\u0643', '\u0623\u064a\u0636\u0627', '\u0645\u062b\u0644', '\u0648\u0645\u062b\u0644']);
export function onlyFunctionWords(text) {
  const bare = stripCitations(String(text || ''));
  const words = normalizeArabic(bare).split(' ').filter(Boolean);
  // SPEED PIPES3 (C): a unit of punctuation alone (".") carries nothing either.
  if (!words.length) return /\S/u.test(bare) && !/[\p{L}\p{N}]/u.test(bare);
  return words.every((w) => FUNCTION_WORD_SET.has(w));
}
// SPEED PIPES3 (C, order section 4): MEASURED (round 8, question 5, replayed at a720cd7): two lines that are only "." beside the
// verse cards. The writer writes a verse as its empty tag (lib/system-prompt.js) and a full stop after it; the client draws
// the card and then the stop, alone on its line. A unit of punctuation alone is empty (onlyFunctionWords); punctuation after
// a card's closing tag at the end of a unit is taken off, the card kept.
const CARD_TAIL_RE = new RegExp('(<\\/\\s*(?:' + CARD_NAMES.join('|') + ')\\s*>|<\\s*(?:verse|surah)\\b[^>]*\\/>)[\\s.,\\u060c\\u061b;:!?\\u061f]+$', 'iu');
export function withoutCardTail(text) {
  return String(text || '').replace(CARD_TAIL_RE, '$1');
}
const toWestern = (digits) => Number(String(digits).replace(/[\u0660-\u0669]/gu, (d) => String(d.charCodeAt(0) - 0x0660)));
const likeDigits = (n, sample) => (/[\u0660-\u0669]/u.test(sample)
  ? String(n).replace(/[0-9]/g, (d) => String.fromCharCode(0x0660 + Number(d)))
  : String(n));

const substanceWords = (text) => normalizeArabic(String(text || '')).split(' ').filter((w) => w.length >= 2);
// ITEM r2-5 -- 2026-10-17 brain-line R2: the share of a unit's word trigrams found in the fatwa shown above that makes it a copy.
export const ABOVE_COPY_SHARE = 0.85;
// ITEM B-1 (brain35, 2026-11-06): the share of a retelling's substance words that stand in the shown fatwa, and the openers
// that point at it («وأما الفتوى المعروضة»، «فجاء فيها»، «وقد جاء في الفتوى»، «والفتوى المذكورة»).
export const REPEAT_SHARE = 0.6;
const SHOWN_FATWA_OPENERS = /^[وف]?(?:أما\s+الفتوى\s+(?:المعروضة|المذكورة)|الفتوى\s+(?:المعروضة|المذكورة)|جاء\s+فيها|قد\s+جاء\s+في\s+(?:هذه\s+)?الفتوى|في\s+الفتوى\s+(?:المعروضة|المذكورة))/u;

// ORDER 51 item 2 (the owner's decision 2): «كما تقدم» / «ما سبق» / «أعلاه» point back at something said before. MEASURED (the 3 Oct preview, answer 3, replayed through createBw2Releaser with the real rows): the Maliki view
// held ('unsupported_school') and «أما مذهب المالكية فلم أقف على نص من كتبهم … كما تقدم» went out, pointing at it. A unit that carries such a phrase is held WITH the held unit it points at, and it is read as pointing at a
// held unit only where it carries a word that a held unit carries and that nothing released carries (so a conclusion drawn from what did go out, «فحاصل ما تقدم …», is never touched).
const BACK_POINTER_VERBS = new Set(['\u062a\u0642\u062f\u0645', '\u0633\u0628\u0642', '\u062a\u0642\u062f\u0645\u062a', '\u0633\u0628\u0642\u062a', '\u0645\u0631'].map((w) => normalizeArabic(w)));
const BACK_POINTER_LEADS = new Set(['\u0645\u0627', '\u0643\u0645\u0627', '\u0645\u0645\u0627', '\u0628\u0645\u0627', '\u0644\u0645\u0627'].map((w) => normalizeArabic(w)));
const BACK_POINTER_ABOVE = normalizeArabic('\u0623\u0639\u0644\u0627\u0647');
const wordKey = (w) => String(w).replace(/^[\u0648\u0641]?(?:\u0627\u0644)?/u, '');
// ITEM D2 (133) -- 2026-10-15 brain-line: «بناءً على هذا/هذه/ما تقدم/ما سبق» points back too.
const BUILT_ON_RE = /(?:^| )[وف]?بناء علي (?:هذا|هذه|ذلك|ما تقدم|ما سبق)(?= |$)/u;
// ITEM D2 (133) -- 2026-10-15 brain-line: A UNIT THAT SPEAKS OF A HADITH OR HADITHS. Measured
// (side-brain-line-2026-10-15/items/133.md): after a held matn, «والوارد في الحديث…», «وفي هذين الحديثين…» and «بناءً على
// هذه الأحاديث…» were released -- only «this hadith» near the head was read. Any mention, anywhere in the unit.
const HADITH_MENTION_RE = /(?:^| )[وفبل]?(?:ال|لل)?(?:حديث|احاديث|حديثين|حديثان)(?= |$)/u;
export function mentionsHadith(text) {
  return HADITH_MENTION_RE.test(normalizeArabic(String(text || '').replace(MARKS_RE, '')));
}
export function pointsBackAtWords(text) {
  const words = normalizeArabic(String(text || '').replace(MARKS_RE, '')).split(' ').filter(Boolean);
  if (BUILT_ON_RE.test(words.join(' '))) return true;
  for (let i = 0; i < words.length; i += 1) {
    if (words[i] === BACK_POINTER_ABOVE) return true;
    if (i > 0 && BACK_POINTER_VERBS.has(words[i]) && BACK_POINTER_LEADS.has(words[i - 1].replace(/^[\u0648\u0641]/u, ''))) return true;
  }
  return false;
}
// CC24 C4: the two readings of the rule 'the reply does not begin with a sentence that leaned on a held first unit' (see the release).
/** Did the writer open this unit with a joining letter -- the one the release trims at the answer's head after a removal? */
export function joinedOpening(text) {
  const raw = String(text || '').replace(/^[\s\-*\u2022]+/u, '');
  if (!raw) return false;
  const unwelded = raw.replace(OPENING_FA_RE, '$1');
  return unwelded !== raw || stripOpeningConjunction(unwelded, { afterRemoval: true }).stripped === true;
}
/** The words of the reader's question (3 letters or more, bare of wa / fa / the article), for namesTheQuestion. */
export function questionWordKeys(question) {
  return new Set(substanceWords(String(question || '')).map(wordKey).filter((k) => k.length >= 3));
}
/**
 * Does the unit carry a word of the reader's question? A word that ends with the other counts, either way round (the letters
 * welded before a word -- a preposition, the article -- are not read). No question words: true (the rule that asks is then silent).
 */
export function namesTheQuestion(text, keys) {
  if (!(keys instanceof Set) || !keys.size) return true;
  const words = substanceWords(stripCitations(String(text || ''))).map(wordKey).filter((k) => k.length >= 3);
  return words.some((w) => { if (keys.has(w)) return true; for (const k of keys) if (w.endsWith(k) || k.endsWith(w)) return true; return false; });
}
/** The words (4 letters or more, bare of wa / fa / the article) that this unit carries, a held unit carries, and no released unit carries. */
export function orphanWords(text, heldWordSets, releasedFolded) {
  const released = new Set(String(releasedFolded || '').split(' ').filter(Boolean).map(wordKey));
  const orphans = [];
  for (const w of substanceWords(stripCitations(String(text || '')))) {
    const k = wordKey(w);
    if (k.length < 4 || released.has(k) || orphans.includes(k)) continue;
    if (heldWordSets.some((set) => set.has(k))) orphans.push(k);
  }
  return orphans;
}

/**
 * @param {object} o
 * @param {Array<object>} o.rows          the pinned table; each row has a `ref`
 * @param {string} o.mode                 the reader's mode, for the reviewer's record only
 * @param {(piece:string)=>boolean} o.emit  send one delta; false when the wire is gone
 * @param {null|((text:string)=>Promise<{text:string, proofs:Array<object>, sourced:Array<string>}>)} o.takhrij
 * @param {{buildSourceTag:Function, buildBookTag:Function, encyclopediaCards:boolean, max:number}} o.cards
 * @param {string} o.notCoveredSentence   the server's not-covered sentence; a writer unit carrying it is
 *                                        read as the marker (R3)
 * @param {boolean} o.holdUncitedRulings  R4(b): hold a unit that states a ruling with no valid [[n]]
 * @param {()=>number} o.now             the clock the takhrij durations are read on (C3); injected
 * @param {string} o.askedMatn           the hadith the question names (askedHadithOf), or ''; C4 reads it
 *                                        as the referent of a unit that names "this hadith" before any
 *                                        unit has quoted one. Never logged.
 * @param {boolean} o.sourceQuestion      C7: the question asks for the asked hadith's source (asksHadithSource); until
 *                                        a unit proved on that hadith goes out, nothing else does
 */
// COMPREHENSIVE 3.4e (the owner's note 8: «بطاقةٌ بلا جملةٍ قبلَها تستندُ إليها», seen again on 2 Oct, answer 8: the «سبل السلام» card straight after the «صحيح ابن حبان»
// card). MEASURED (code and the real releaser): a card goes out after the unit that cites its row for the first time, and a unit that cites SEVERAL rows
// put all their cards back to back, so every card after the first followed a card and no sentence of its own. The owner's rule: every card follows a sentence
// that relies on it, or it is not shown. A unit is now followed by at most BW2_CARDS_PER_UNIT cards -- the card of the first row it cites, which is the
// row that proves its hadith when it has one. Another row's card is held and goes out after a LATER unit that cites that row again (that sentence relies on it);
// if none does, it is not shown. The number is the owner's to change: it is one constant.
export const BW2_CARDS_PER_UNIT = 1;
// CC43 K1 (2026-12-26; the owner, 26 Dec: every source the answer rested on is shown as a card, "even if they become eight or ten under the answer"):
// THE TURN'S ONE CEILING OF CARDS. MEASURED (P0.b of order CC43, the real release over Q with a writer that cites every row it is given): three ceilings of
// three a turn -- page cards, book cards (a library book and a fatwa with no link share one count), the encyclopedia's own -- took the card of a row whose
// passage supports the sentence that cites it 790 times in 54 drives; live, 15 turns kept 265 rows and showed 41 cards. On an adult's written turn the
// three are now ONE ceiling of the turn's cards (the turn hands it: `cards.turnMax`), counted as the answer cites: a card takes its place when the
// sentence it supports goes out. The truth rule does not move: a card is shown only for a row whose passage supports a sentence that cites it, and under
// a paragraph still at most BW2_CARDS_PER_UNIT. The number is the owner's to change: it is one constant.
export const BW2_TURN_CARDS = 12;
export function createBw2Releaser({ rows = [], mode = '', emit, takhrij = null, cards = null, deliveredTags = [],
  notCoveredSentence = '', holdUncitedRulings = false, now = () => 0, askedMatn = '', sourceQuestion = false, compoundParts = false,
  // CC40 H2: `askedSubject` -- true where the turn found the asked words to be the reader's subject (no book carries them as a hadith's): `check` asks no lookup with them
  askedSubject = false,
  // CC40 C1: `loneCollectors` -- a credit to a collection below the two Shaykhs, alone in a unit that quotes no hadith, is held (holdLoneCollectors)
  // CC40 C2: `titleWhole` -- a source mark over its cap is written whole, or not at all where its row's card is on the reply; never cut with dots
  loneCollectors = false, titleWhole = false,
  askedNarrator = '', answeredAbove = false, leadLine = '', aboveText = '', removedPerson = null, question = '', diagnostic = null, planParts = null,
  ownMarks = false, // (CC46 K: the turn's word that a mark of ours written otherwise is read as the mark it is: lib/own-marks.js)
  unbox = null, // (CC28 T3: `unbox` -- the turn's test of a board tag that holds one table; see createUnitCutter)
  quoteWhole, // (CC32 Q1: `quoteWhole` -- the turn's word that a quotation in straight or curly marks is one unit; see findUnitEnd)
  partQuestions = null,
  spoken = false, // (CC36 C1: `spoken` -- the turn's word that the reply is spoken, an adult's call turn; the release reads no mode)
  // (CC36 C2: `holdTag` -- on a spoken turn, the turn's seat that takes a card the release would have written under its unit; the turn sends it after the last text of the reply)
  holdTag = null,
  // (CC45 E: `cardsAfterWords` -- the turn's word that the cards which waited for the end are sent by a call of the turn's own: sendWaiting)
  cardsAfterWords = false,
  // (CC45 V: `verseStrict` -- the turn's word that a verse card which reached the end goes out only where the released text quotes or names its verse)
  verseStrict = false,
  // (CC45 X1: `deliveredRows` -- the rows whose card the turn sent above the answer -- the stored fatwa the box stands for: no second card for that record)
  deliveredRows = [],
  // (CC46 C: `cardsOwnFirst` -- the turn's word that a card takes one of the twelve places when it is sent, and none while it waits)
  cardsOwnFirst = false,
  // (CC50 U: `schoolPicker` -- the reader of a page that finds an untold school's own sentence beside one the answer told another school from, lib/cc50-school.js; null: none is given)
  schoolPicker = null,
  // (CC50 K: `stretchCards` -- the turn's word that a row whose card no sentence brought is read against the stretch its own mark closes, when the answer has ended; false: not read)
  stretchCards = false,
  // (CC51 S: `ownAnswer` -- the turn's word that a credit to a man and his card are read against what he ruled in his answer, not against the asker's words: lib/cc51-ruled.js)
  ownAnswer = false,
  // (CC51 H: `headBySection` -- the turn's word that a heading held for the want of a source mark alone waits for its section and is read against it: lib/cc51-heading.js)
  headBySection = false,
  // (CC51 B: `bookByRow` -- the turn's word that a book named as the source is carried by a cited page of the encyclopedia of that name, or by a cited row that names it beside the words it is given: lib/cc51-book.js)
  bookByRow = false,
  // (CC51 L: `hadithByNeighbour` -- the turn's word that a hadith on a line of its own with no mark takes for its citation the row its neighbour cites, where that row holds its words whole: lib/cc51-line.js)
  hadithByNeighbour = false,
  // (CC51 X: `matnEnds` -- the turn's word that the words looked for in a cited row end where the hadith ends, and that a book's title is no hadith: lib/cc51-words.js)
  matnEnds = false,
  // (CC51 T: `rowCredits` -- a credit to the author of the cited book, and «he told it» of a man who is no collector, are read in the cited row itself; false: as before)
  rowCredits = false,
  // (CC51 M: `markAfterTelling` -- the turn's word that the mark naming the page never stands before a question mark, nor in a telling that goes on after it; false: as before)
  markAfterTelling = false,
  // (CC52 O: `leanOnBefore` -- the turn's word that an opening may lean on the unit just before it that went out, lib/cc52-lean.js; false: as before)
  leanOnBefore = false,
  // (CC52 M: `secondMan` -- the turn's word that a fatwa's answer carries what it tells of another man, lib/cc52-told.js; false: as before)
  secondMan = false,
  // (CC52 D: `twoViews` -- the turn's word that two views the reply tells of are no contradiction, lib/cc52-views.js; false: as before)
  twoViews = false,
  // (CC52 N: `bareNames` -- the turn's word that an imam named for his book, and a group that is the title of what follows, ask for no school's and no group's page, lib/cc52-names.js; false: as before)
  bareNames = false,
  // (CC52 F: `hadithAhead` -- called with the writer's text where a quotation has just closed in it, until the first unit goes out: the takhrij's requests may be sent; it answers nothing and nothing waits for it. null: as before)
  hadithAhead = null,
  // (CC46 G2: `ownGradeOnly` -- the turn's word that the no-ruling brackets go where the unit itself grades that very hadith from a row it cites)
  ownGradeOnly = false,
  // (CC46 A: `subjectChecked` -- the turn's word that a reporting verb with no name is held where its page is another man's than the one before it)
  subjectChecked = false,
  // (CC47 B3: `briefCeiling` -- the turn's word that the server keeps the count of the paragraphs of the brief setting)
  briefCeiling = false,
  // (CC52B P: `partPlaces` -- with it, on a message of two or three questions: each question's { names, schools, seniors }: the count and the places kept are each question's own; null: one count for the reply)
  partPlaces = null,
  // (CC52B H: `toldBrackets` -- with it, a hadith told as a story has its takhrij at the end of the telling, on every unit but the first the reader waits for; false: only what stands between marks or after "the Prophet said:")
  toldBrackets = false,
  // (CC55 R1: `toldOnce` -- and none where the text names the hadith's book itself right after the telling; false: as before)
  toldOnce = false,
  // (CC55 R2: `rulingKept` -- the turn's word that a ruling is not lost to a misreading of its first words, to the lead-in above it, or to one name of the credit that closes it, and that its proof does not go out before it: lib/cc55-ruling.js; false: as before)
  rulingKept = false,
  // (CC55 U1: `ownRuling` -- the turn's word that a man's name on what he ruled in the very page cited is his, in other words than the page's: lib/cc55-own.js; false: as before)
  ownRuling = false,
  // (CC55 U2: `caseKept` -- the turn's word that under that ceiling a paragraph which opens on a case ("if she is pregnant", "as for the pregnant woman, hers is ...") is not the one that falls; false: as before)
  caseKept = false,
  // CC55 T4: `hadithRun` -- the turn tells hadiths ({ most: how many at the most, 0: no count; sound: only the sound ones were asked }); null: every other turn, as before
  hadithRun = null,
  // (CC55 U4: `hisNames` -- of each question of the turn whose man is chosen, { name, isHis(row) }, or null: the first sentence of his that goes out under it carries his name where it names him nowhere; null: as before)
  hisNames = null,
  // (CC55 U5: `ear` -- the turn's word that the summary also carries the words of what was held and not sent, for a preview's own event: lib/cc55-ear.js; false: they are kept nowhere)
  ear = false,
  // (CC55 B: `limitsJoin` -- the turn's word that under that ceiling a paragraph which limits the one before it is one with it: it goes where that goes and takes no place)
  limitsJoin = false,
  // (CC55: `askedHim` -- the turn's word that a report opening on "so-and-so asked him" is an exchange as one opening on "asked" is; false: as before)
  askedHim = false,
  // (CC48 V: `briefSchools` -- the turn's word that under that ceiling a paragraph telling of a school not yet told of goes out as one that brings a source does)
  briefSchools = false,
  // (CC47 N: `sayerWritten` -- the turn's word that a verb with no name gets the name of the man its page is of)
  sayerWritten = false,
  // (CC48 H: `pageChains` -- a chain of narrators the cited page has word for word is not refused and not cut; false: as before)
  pageChains = false,
  // (CC48 C: `cardBreaks` -- under the ceiling of the brief setting, what stands under a card is a paragraph of its own, as the reader has it; false: as before)
  cardBreaks = false,
  // (CC48 C: `schoolsWanted` -- read with it alone: the schools the question asks of whose view stands in the rows; a place of the six is kept for each until it is told. null: none is kept)
  schoolsWanted = null,
  // (CC49 B1: `seniorsWanted` -- read with it alone: the senior scholars whose rows the writer was handed, in the judge's order, each by the places of his rows; of the six a place is kept for each no
  // paragraph has told of yet. null or none: none is kept, and the count is as before)
  seniorsWanted = null,
  // (CC48 X: `rowSchools` -- the schools whose view stands in the turn's kept rows: the writer's own sentence that no text of one of them was found is not let through; null: as before)
  rowSchools = null,
  // (CC48 M: `laterMark` -- the turn's word that a sentence held for want of a mark waits for the next mark of its paragraph, and that what follows a held sentence that named its holder is held with it)
  laterMark = false,
  // (CC49 B2: `lastHolder` -- read with it alone: a held sentence whose last clause opens on its holder named him too; false: its opening clause alone, as before)
  lastHolder = false,
  // (CC48 W: `wordsBetween` -- the turn's word that an opening with words between the verb and its particle is read as one with nobody named too, and that the box's man stands before the text)
  wordsBetween = false,
  // (CC47 L: `reportWhole` -- the turn's word that a report told without quotation marks stands or falls as one: what answers a question told in it goes with it)
  reportWhole = false,
  // (CC45 N3: `absentNames` -- on a turn whose asked scholar has no row among the kept, his names as the fatwa store's own alias data writes them,
  // each of two words or more: a unit that names him is held)
  absentNames = [],
  // (CC52B K: `cardShares` -- on a message of two or three questions { heads: each question's names, partsOf(row): the questions a row was found for }: each keeps its share of the turn's cards; null: as before.
  // `alikeOnce` -- the turn's word that two cards that read the same are one)
  cardShares = null, alikeOnce = false,
  oppositeHeld = false, // CC55 T7: a sentence whose own page says the opposite, or says it of another school, is held
  disputeHeld = false, // CC56 K5b: the turn's word that one man's ruling is told, so a unit that ONLY tells that the scholars differ is held (lib/cc56-dispute.js); false: as before
  headAlone = false, // CC55 T2: no heading goes out with the reader's chips alone under it, and one with a lower heading right under it goes out with it
  joinUnits = null, // CC57 BQ, BL: { asked, label } -- the turn's word that a quoted question with no mark, or a label's first sentence with no mark, is one unit with the sentence after it on its line; null: the units of before
  cardEnds = false, // CC57 C2: a card of another source that goes out ends "the same source as above" (lastMark): the sentence after it is named again
  headWords = false, // CC57 C5: the turn's word that a waiting heading is read with the two words the measure over the 308 bore out (lib/cc51-heading.js: "narrations of" a school, those "outside the four")
  nameByCard = false, // CC57 C4: the name after a dash is not written for a row whose card is already on the reply and whose page fails the card's own test for this unit (CC56 K2 a, narrowed)
  labelMen = false, // CC57 C3: a label line that names a man the roster does not know, by the form of a name (lib/cc57-names.js labelNames), goes out only over a unit that names him or cites a row that is his or tells of him
  alName = false, // CC57 B2: the review's relative-clause frame reads a credited name that holds «آل» whole (lib/output-reviewer.js CREDIT_AL_TAIL_RE): handed to the three readings of a credit this release asks of the review; false: cut as before
  notAName = false, // CC57 BA: what the review read as a name is an adverb or "bi-...-ha", right after the verb of the man who is the sayer of a cited row: judged as CC55 R2 judges what names nobody; false: as before
  cardLines = null, // CC57 C1: the opener of a list card on a turn the ceiling of paragraphs counts (lib/before-writing-v2.js bw2CardLines); its lines pass the count as the card did; null: the card is one unit there, as before
  headsWait = false, // CC56 K4: a heading or a label line held for the want of a mark waits for the first unit under it that goes out and is read against it, by its words and by its marked rows; false: as before
  remarkUnnamed = false, // CC56 K2 (c): the turn's word that no name is written after a dash where the unit is the writer's own remark (isOwnRemark); false: the names of before
  headRule = false, headWhole = false } = {}) { // (CC34 H: `headWhole` -- the turn's word that what follows a held unit stands as a sentence or waits with it; see handle, `particleTaken`) // (CC33 O: `headRule` -- the turn's word that a head under a heading is cleaned as the head of the reply is, and by the welded-fa rule; see handle, `headUnder`) // (CC32 N1: `partQuestions` -- the heading lines the turn told the writer to write that are parts' own questions; see handle, `ownLine`)
  const cardSupportsUnit = cardTestOf(ownAnswer === true); // CC51 S (one test for every seat of this release that reads whether a row's card stands under a unit)
  // ITEM r2-5 -- 2026-10-17 brain-line R2: THE FATWA SHOWN ABOVE IS NOT WRITTEN AGAIN. MEASURED (the preview, E2): the stored
  // fatwa opened the answer (W3 b) and the writer copied its question and answer into its prose, a second «الجواب:» -- the
  // repeat check below knew only what this releaser had sent. `aboveText` is that block: a unit of six words or more whose
  // word trigrams stand in it for ABOVE_COPY_SHARE or more is the block again ('repeat'); the block and its card stay.
  const aboveTrigrams = new Set();
  { const w = substanceWords(stripCitations(String(aboveText || ''))); for (let i = 0; i + 2 < w.length; i += 1) aboveTrigrams.add(w[i] + ' ' + w[i + 1] + ' ' + w[i + 2]); }
  const copiesAbove = (words) => {
    if (!aboveTrigrams.size || words.length < 6) return false;
    let hit = 0; let all = 0;
    for (let i = 0; i + 2 < words.length; i += 1) { all += 1; if (aboveTrigrams.has(words[i] + ' ' + words[i + 1] + ' ' + words[i + 2])) hit += 1; }
    return all > 0 && hit / all >= ABOVE_COPY_SHARE;
  };
  // ITEM B-1 (brain35, 2026-11-06; DIAG 35.2): A PARAPHRASE OF THE SHOWN FATWA IS THE FATWA AGAIN. Measured (Q09 lines 17-18):
  // «وأما الفتوى المعروضة، فجاء فيها أنه ليس للمزكي إخراج الزكاة نقدا …» -- the trigram test above sees a copy, not a retelling.
  // A unit that OPENS by pointing at the shown fatwa and whose substance words stand in it for REPEAT_SHARE or more is held.
  const aboveWords = new Set(substanceWords(stripCitations(String(aboveText || ''))));
  const retellsAbove = (words) => {
    if (!aboveWords.size || words.length < 6) return false;
    let hit = 0;
    for (const word of words) if (aboveWords.has(word)) hit += 1;
    return hit / words.length >= REPEAT_SHARE;
  };
  const byRef = new Map(rows.map((row) => [Number(row.ref), row]));
  // FIX 48 item 6: a line that goes out ONCE, in front of the first thing this releaser sends (the head of a grade question). It is no part of the units'
  // text: `text` below stays what the units wrote, so the first unit is still the opening unit.
  let leadPending = String(leadLine || '').trim();
  // CC46 K: what the writer wrote passes the one reader of our marks before a unit is cut from it (lib/own-marks.js), on a turn that handed it rows; the
  // lines of a table taken out of a board (CC28 T3) are read by it too -- a board that stays a board is not read
  const handed = (ref) => byRef.has(ref);
  const marksIn = ownMarks === true && byRef.size ? createMarkReader(handed) : null;
  if (marksIn && typeof unbox === 'function') { const linesOf = unbox; unbox = (body, before) => { const lines = linesOf(body, before); return Array.isArray(lines) ? lines.map((line) => readOwnMarks(line, handed)) : lines; }; }
  // CC56 K1 (2026-12-31): the title of a list card the cutter opened (lib/before-writing-v2.js bw2StepsItems: a line in bold, then the items) has a rank of its own below every heading of the writer's, so that the heading above the
  // card is not emptied by it (MEASURED on the 308: four headings fell so). With no such card the set is empty and nothing below reads it.
  const cardTitles = new Set();
  if (typeof unbox === 'function') { const linesOf = unbox; unbox = (body, before) => { const lines = linesOf(body, before); if (Array.isArray(lines) && lines.length > 1 && /^\*\*[^*\n]+\*\*$/u.test(lines[0]) && lines[1].startsWith('- ')) cardTitles.add(lines[0]); return lines; }; }
  const cutter = createUnitCutter(byRef, { unbox, quoteWhole });
  // CC57 BQ, BL: the two sentences are one unit only where BOTH stand, nearly in its own words (lib/cc55-opposite.js), in one row the mark names: the question put to him in the question of his fatwa and what follows in his answer;
  // a label's first sentence and the one after it in his answer, or in the page of a book. MEASURED: the review of a credit asks two words in common and no more -- 3 of the 40 made false sayings went out joined without this.
  const afterColon = (t, last) => { const said = stripCitations(String(t || '')); const at = last ? Math.max(said.lastIndexOf(':'), said.lastIndexOf('\uff1a')) : said.search(/[:\uff1a]/u); return (at >= 0 && (last || at < 80) ? said.slice(at + 1) : said).replace(/[\u00ab\u00bb"*]/gu, ' ').trim(); };
  const joinNear = (head, rest, kind) => { const rows = collectCited(rest).map((ref) => byRef.get(ref)).filter(Boolean); const lead = afterColon(head, kind === 'asked'); const tail = afterColon(rest, false); if (!rows.length || !lead || !tail) return false;
    return rows.some((row) => { const halves = row.kind === 'fatwa' ? halvesOfRow(row) : null; const asked = kind === 'asked' && halves ? nearlyItsWords(lead, { kind: 'text' }, () => halves.question) : nearlyItsWords(lead, row, pinnedTextOf); return asked && nearlyItsWords(tail, row, pinnedTextOf); }); };
  if (joinUnits) cutter.joinBy({ ...joinUnits, near: joinNear }); // CC57 BQ, BL
  if (typeof cardLines === 'function') cutter.openCards(cardLines); // CC57 C1
  // CC32 N1: the lines the turn handed, by their letters and digits (normalizeArabic: no mark of punctuation, no vowel sign), and the line a unit is:
  // one line that opens on a heading mark and holds the letters and digits of a handed line and no other ('' when it is none).
  const partQuestionLines = new Map((Array.isArray(partQuestions) ? partQuestions : []).map((line) => String(line || '').trim())
    .filter((line) => /^#{1,6}\s/u.test(line)).map((line) => [normalizeArabic(line), line]).filter(([key]) => key));
  const partQuestionOf = (body) => {
    const line = String(body || '').trim();
    if (!partQuestionLines.size || /\n/u.test(line)) return '';
    // CC55 T1: THE SAME LINE IN BOLD OR BARE IS THE SAME LINE. MEASURED (CC55-evidence/T1-MEASURE.md): the writer who wrote the second question in bold lost it as an uncited ruling, and its answer stood under the first question's heading: twelve paragraphs
    if (!/^#{1,6}\s/u.test(line)) return partsCounted && !/[\[<]/u.test(line) ? partQuestionLines.get(normalizeArabic(line.replace(/\*\*/gu, ''))) || '' : '';
    return partQuestionLines.get(normalizeArabic(stripCitations(line))) || '';
  };
  const proofs = [];
  const citedOrder = [];
  const citedSet = new Set();
  // SPEED WASL W3 b): a page card the turn already delivered (the stored fatwa shown above the writer) is not sent twice.
  const emittedPageTags = new Set(Array.isArray(deliveredTags) ? deliveredTags.filter(Boolean) : []);
  const emittedBookKeys = new Set();
  // ITEM r2-6 -- 2026-10-17 brain-line R2: the encyclopedia rows whose card the reader got (sent, not owed).
  const shownEncycRows = new Set();
  const emittedEncyc = new Set();
  const owedCards = new Map();
  // CC43 K (an adult's written turn alone: the turn hands `cards.turnMax`; with none handed, or on a spoken turn, nothing below is read and the release
  // is the release of before). K1: `cardSlots` -- the places of the turn's one ceiling taken, in the order the answer cites (a card sent, or one waiting).
  // K2: `waitingCards` -- the rows whose card passed its sentence's support test and was held back by the one-a-unit rule alone; a later unit that
  // cites the row again and supports it still pays it under that unit, and what no unit paid goes out after the last paragraph (sendWaitingCards).
  const cardsWide = !!cards && Number.isInteger(cards.turnMax) && cards.turnMax > 0 && spoken !== true;
  const waitingCards = new Set();
  // CC45 E (2026-12-27): THE CARDS THAT WAITED GO OUT BY A CALL OF THEIR OWN. Where the turn asked for it (`cardsAfterWords`), the cards that waited do
  // not go out at the release's end: they wait for `sendWaiting`, which the turn calls after its last line of words. While they wait they are cards of
  // the turn already -- the summary counts and names them as that call will send them (`summary`) -- so nothing the turn decides from the summary
  // moves; only their place on the page does. The seat before a block of suggestions stands as it stood.
  const cardsLate = cardsWide && cardsAfterWords === true;
  const boxRows = Array.isArray(deliveredRows) ? deliveredRows.filter((row) => row && typeof row === 'object') : []; // CC45 X1
  const sharesOn = cardsWide && !!cardShares && Array.isArray(cardShares.heads) && cardShares.heads.length >= 2 && typeof cardShares.partsOf === 'function'; // CC52B K
  const ownFirst = cardsWide && (cardsOwnFirst === true || sharesOn); const { turnMax: turnPlaces = 0 } = cards || {}; // CC46 C
  const passageCard = (row) => ownFirst && !!cards.passageCards && !!row && row.kind === 'lib_book' && row.subjectId === cards.passageCards && !!row.recordId; let passagePlaced = false; // CC50 A: the book that has a card a passage
  let lateCalled = false;
  // CC52B K (lib/cc52b-shares.js)
  const looksOn = ownFirst && alikeOnce === true;
  const shareCount = sharesOn ? cardShares.heads.length : 0; const shareHeads = sharesOn ? headsOf(cardShares.heads) : null; const partsOpened = new Set(); let partOpen = -1; const partCards = new Set();
  const lookOfPiece = (piece) => (looksOn ? lookOfCard(piece.tag, piece.row) : ''); const shownLooks = new Set(); let alikeLeft = 0;
  if (looksOn) boxRows.forEach((row, i) => { const look = lookOfPiece({ tag: (deliveredTags || [])[i], row }); if (look) shownLooks.add(look); });
  const partOfPiece = (row) => { if (partOpen >= 0) return partOpen; const own = row ? cardShares.partsOf(row) : []; return own.length === 1 ? own[0] : 0; };
  const mayHaveCard = (row) => (row.kind === 'encyclopedia' ? !!cards.encyclopediaCards : row.kind === 'lib_book' || !!row.url || !!row.collectionName);
  const placesKept = (now, fresh) => (!sharesOn ? 0 : keptForLater({ places: turnPlaces, count: shareCount, now, opened: (j) => partsOpened.has(j) || (partOpen < 0 && j < now),
    left: (j) => rows.filter((row) => row && mayHaveCard(row) && !citedSet.has(row) && !fresh.includes(row) && cardShares.partsOf(row).includes(j)).length }));
  const bookKeyRow = new Map(); // (K: the row a work's one card was picked for)
  let cardSlots = cardsWide && Array.isArray(deliveredTags) ? deliveredTags.filter(Boolean).length : 0; // (a card the turn sent above the answer -- the stored fatwa's -- is a card of the turn)
  let cardsAtEnd = 0; // (the log: cards sent after the last paragraph)
  let cardsOverCeiling = 0; // (the log: supported cards the turn's ceiling left out)
  let cardsDeferredUnsupported = 0; // ITEM A-3 (b): cards held back because the citing unit's sentence is not on the row's passage
  const holds = {};
  let chain = Promise.resolve();
  let pendingLead = null;
  let pendingReport = null;
  let pendingSep = '';
  let forceNewline = false;
  // (CC36 C3) a spoken turn alone. A card that is held to the end of the reply stands, for everything the release READS, where a written turn writes it:
  // in the text the release holds, and with the line break a written turn's card forces before the piece after it (forceNewline 'card'). The STREAM is
  // sent the writer's own separator there, for no card was written (C2): `cardGap` is that separator, from the separator's seat to the send after it.
  // (Every call of the separator's seat is followed by the send of its piece, which empties it: no other send stands between the two.)
  let cardGap = null;
  let released = 0;
  let substantive = 0;
  let held = 0;
  let cardsSent = 0;
  let weakNow = false; // CC55 T4: the hadith just read was left out for the weak ruling its brackets carry
  const earHeld = []; const earUnsent = []; const earOf = (units, why = '') => { const text = units.map((unit) => String((unit && unit.body) || '')).join(' ').trim(); return { ...(why ? { why } : {}), text, rows: collectCited(text).map((ref) => byRef.get(ref)).filter(Boolean).map((row) => String(row.recordId || row.url || row.title || '')) }; }; // CC55 U5
  const hisNamed = new Set(); let namesGiven = 0; // CC55 U4: the questions whose man is named; the names the release wrote
  let lastMark = ''; // ITEM B-4: the mark the unit before carried, so three paragraphs on one row do not repeat it
  let endedMark = ''; // CC57 C2: the mark written last, where the card that went out last after it is another source's; the first sentence that would carry a mark reads it once
  let sourceMarks = 0; // ITEM B-4: units that named their source in their own line (no card of theirs followed)
  let marksUnwritten = 0; // CC36 C3 a: of those, the marks a spoken turn did not write
  let collectorsHeld = 0; let marksWhole = 0; let marksToCard = 0; // CC40 C1, C2: the lone credits held; the marks written whole; the marks left to the row's card
  const markedRows = []; // ITEM B-4: the rows those marks named, so the encyclopedia tail knows them
  const readerCards = [];
  let bookCards = 0;
  let encycCards = 0;
  let lastListNumber = 0;
  let text = '';
  let dead = false;
  let foldedReleased = '';
  // R3: the writer's raw text, how much of it the cutter has seen, and whether the marker came.
  let raw = '';
  let fed = 0;
  let notCovered = false;
  // R5: did the unit handled last get held?
  let prevHeld = false;
  // CC33 O1: how many units were held since the heading that waits was queued (a head under a heading: was the unit before it held?), and the heads cleaned.
  let heldUnderHead = 0;
  let headsCleaned = 0;
  const questionKeys = questionWordKeys(question); // CC24 C4
  // C3: holds before the first release, and the takhrij lookups.
  let heldBeforeFirst = 0;
  let toldOf = null; // CC46 A: the man before
  // CC48 W: the box above the text stands before its first word: its man is the one a reader takes for "he" until another is told of
  if (wordsBetween === true) { const boxMan = sayerOfRow(boxRows[0]); if (boxMan) toldOf = { text: boxMan, sayers: [boxMan], known: true }; }
  let takhrijLookups = 0;
  let takhrijMs = 0;
  let takhrijMatched = 0;
  // C1: each cited row folded once.
  const carriedFolds = new Map();
  const carriedFoldOf = (row) => {
    if (!carriedFolds.has(row)) carriedFolds.set(row, foldCarried(pinnedTextOf(row)));
    return carriedFolds.get(row);
  };
  // C4: units released by a hadith proof, and the matns the answer quoted last (the referent of a unit
  // that names "the hadith" without quoting it).
  let unitsProvedHadith = 0;
  let lastMatns = [];
  // C7: units released on a proof of the asked hadith.
  let provedAsked = 0;
  // N2(a): gate-only holds wait for a later proof in this same answer. Keep
  // their original hold context until then, so other held units stay held.
  const awaitingAskedUnits = [];
  let askedProofReady = sourceQuestion && pinnedRowsCarryAskedMatn(rows, askedMatn);
  const askedLookupResults = sourceQuestion && askedMatn ? new WeakMap() : null;
  let activeLookupResults = null;
  let replayAskedLookup = false;
  // SPEED PIPES fix 7: the heading waiting for its first released unit ({unit, value}), or null.
  let pendingHeading = null;
  // CC51 H: the heading that waits is not to go out: it is held, by the reason it was first held for where it waited for its section; and a heading that waited above such a one waits again (`outer`: the one above did not fall
  // by it, as before)
  const HEAD_READERS = { schools: (value) => schoolsNamed(canonicalSchools(normalizeArabic(String(value || '')))), men: (value) => menKnownIn(value), names: (name, value) => namedIn(name, value) };
  const isHeadLine = (body) => !/^\s*</u.test(body) && (isHeadingUnit(body) || isPlainTitleUnit(body));
  const headingUntold = () => { const head = pendingHeading; pendingHeading = head.outer; heldUnderHead = head.underOuter; hold(head.reason, head.unit); };
  const dropHeading = () => { if (headsWait === true) { const all = lineageOf(pendingHeading); pendingHeading = null; for (const one of all) { if (one.reason && 'underOuter' in one) heldUnderHead = one.underOuter; hold(one.reason || 'empty_heading', one.unit); } return; } /* CC56 K4 */ while (pendingHeading && pendingHeading.reason) headingUntold(); if (pendingHeading) { const head = pendingHeading; pendingHeading = null; for (let one = head; one; one = one.over) hold('empty_heading', one.unit); } };
  // CC55 T2 (addendum 2 to CC55, 2026-12-29): NO HEADING STANDS WITH NOTHING UNDER IT, AND NONE IS LOST THAT HAS SOMETHING. MEASURED (CC55-evidence/T2-MEASURE.md): on 3 of the 308 the reply ended on a heading, each time by one door -- what stood under
  // it was held or not sent, and the reader's chips, which are no text of the answer, took the waiting heading out with them. Now it waits on, and falls at the end. And a heading with a lower one right under it was dropped as empty, though the
  // text under the lower one is its own: the two wait together (`over`: the higher one) and go out together.
  const headRank = (unit) => { const mark = /^\s*(#{1,6})\s/u.exec(String((unit && unit.body) || '')); return mark ? mark[1].length : cardTitles.has(String((unit && unit.body) || '').trim()) ? 8 : 7; }; // (CC56 K1: an opened card's title, under every heading)
  // CC56 K4 (2026-12-31): A HEADING OR A LABEL LINE IS NOT JUDGED ALONE (`headsWait`; lib/cures.js K4). The lines that wait are one chain, the innermost first (`outer`: CC51 H, `over`: CC55 T2). A line that opens on an ordinal
  // ("firstly:") stands above a line with no mark of heading that opens on none (a name's label, "the first view:"). The readers of CC51 H's test, for the unit that goes out: its schools are those its words name, those
  // whose own book it cites (schoolOfRow), and those under which a cited page says it (saidUnderSchool); a man is named where its words name him or a cited row's sayer is he (sayerOfRow). No list of its own.
  const lineageOf = (head) => { const all = []; for (let one = head; one; one = one.outer || one.over || null) all.push(one); return all; };
  const rankOf = (unit) => { const own = headRank(unit); if (headsWait !== true || own !== 7) return own; const first = normalizeArabic(stripCitations(String((unit && unit.body) || '')).trim().replace(/^\*\*/u, '')).split(' ')[0] || ''; return ORDINALS.includes(first) ? 6.5 : own; };
  const headReadersBy = (head, own, cited) => {
    const wanted = HEAD_READERS.schools(head); const told = new Set(HEAD_READERS.schools(own));
    for (const row of cited) { const school = schoolOfRow(row); if (school) told.add(school); for (const one of wanted) if (!told.has(one) && saidUnderSchool(own, row, [one])) told.add(one); }
    const sayers = cited.map((row) => sayerOfRow(row)).filter(Boolean); const words = new Set(sayers.flatMap((name) => normalizeArabic(name.replace(MARKS_RE, '')).replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/u).filter(Boolean)));
    return { schools: (value) => (value === own ? told : HEAD_READERS.schools(value)), men: HEAD_READERS.men, names: (name, value) => HEAD_READERS.names(name, value) || (value === own && sayers.some((who) => namedIn(name, who))), said: (word) => words.has(word), ...(headWords === true ? { more: true, worded: HEAD_READERS.schools } : {}) }; // (CC57 C5: `more`, and the schools the unit's own words name)
  };
  // (K4) the ordinals of headings behind a mark of heading or of bold: each kind of mark has its own count, begun again at the writer's own "firstly" and, under a mark of heading, where a higher heading goes out; none is
  // numbered above the writer's own number. A line with no mark is numbered as before (ordinalsOut).
  const markedOrdinals = new Map();
  const renumberHead = (value) => {
    const line = String(value || ''); const mark = /^\s*(?:(#{1,6})\s+|(\*\*))/u.exec(line); if (!mark) return renumberOrdinal(value, ordinalsOut);
    const key = mark[1] || mark[2]; if (mark[1]) for (const other of [...markedOrdinals.keys()]) if (other !== '**' && other.length > key.length) markedOrdinals.delete(other);
    const rest = line.slice(mark[0].length); const word = ORDINAL_HEAD_RE.exec(rest); const at = word ? ORDINALS.indexOf(normalizeArabic(word[1].replace(MARKS_RE, ''))) : -1; if (at < 0) return { value, ordinal: false };
    const place = Math.min(at, markedOrdinals.get(key) || 0); markedOrdinals.set(key, place + 1);
    return { value: mark[0] + renumberOrdinal(rest, place).value, ordinal: false };
  };
  const headingWaits = (unit, value, readersOwn = false) => {
    let over = null;
    if (headsWait === true && headAlone === true && pendingHeading) { over = pendingHeading; while (over && rankOf(over.unit) >= rankOf(unit)) { if (over.reason && 'underOuter' in over) heldUnderHead = over.underOuter; hold(over.reason || 'empty_heading', over.unit); over = over.outer || over.over || null; } pendingHeading = null; } // CC56 K4: a line held for the want of a mark waits above a lower one too
    else if (headAlone === true && pendingHeading && !pendingHeading.reason) { over = pendingHeading; while (over && headRank(over.unit) >= headRank(unit)) { hold('empty_heading', over.unit); over = over.over || null; } pendingHeading = null; } else dropHeading();
    pendingHeading = { unit, value, ...(over ? { over } : {}), ...(readersOwn ? { readers: true } : {}) }; // (CC56 K4: `readers` -- the line is the reader's own question)
  };
  // ORDER A2 items 1 and 5 (2026-11-11): THE PARTS OF A PLAN ARE THE SERVER'S TO NAME AND TO COUNT. `planParts.parts` is every part of
  // the reading in the question's order: { title, text, served: '' | 'worship' | 'worldly', act, written: its index among the parts
  // the writer answers, or -1 }; `planParts.reader` is the reader's own turns. Without it (no reading, a chapter's senses, one
  // plain question) nothing below runs.
  // MEASURED on the preview capture of 11 November (BRAIN-A2-evidence/CAUSES.md):
  //   - a part's heading was checked like prose, and a heading that NAMES a school or a group was withheld as an uncited
  //     attribution (P1, P3, P5b, P7), so released text stood under no heading;
  //   - the writer wrote the heading and the card of a part the server had already answered (B19w), and both went out twice.
  // MEASURED by the refuting helper on the first form of this cure (BRAIN-A2-evidence/HELPER-REFUTATION-A2.md): matching a heading
  // to a part by shared words put one party's words under another party's name, and dropped a whole sourced answer when the
  // match fell on a part the server had answered; and the plan's name, printed unchecked, could state a ruling. So nothing here
  // guesses, and nothing new is printed unchecked:
  //   - A PART IS OPENED ONLY BY ITS OWN NAME: a heading line of the writer's that is a part's title letter for letter (after
  //     folding). Any other `#` heading is the writer's own; it ends the open part, and what follows it is counted for no part.
  //   - THE NAME IS CHECKED AS THE WRITER'S LINE WAS, by every check a unit goes through, with one difference: the bare naming
  //     of a school or a group is not read as an attribution when the READER named that school or group and asked no yes/no
  //     question (a name can then only repeat what the question is about). A name that states a ruling, credits a speaker,
  //     claims a consensus or grades a hadith is withheld as before, and its section is counted for no part.
  //   - Of a part the server answered, the writer's repeat of its name line and of its card (in any spelling of the tag) is
  //     taken out, and nothing else: prose is never dropped on the strength of a heading.
  //   - What is released while a part is open is counted for it; what is released outside any part is counted as unplaced. The
  //     turn says a part's absence from these counts only where they are certain (lib/before-writing-v2.js).
  const plan = planParts && Array.isArray(planParts.parts) && planParts.parts.some((p) => p && p.written >= 0) ? planParts : null;
  const headingText = (value) => stripCitations(String(value || '')).replace(/^#{1,6}\s+/u, '').replace(/\*\*/gu, '').replace(/[:.\u061f?!\u060c]+\s*$/u, '').trim();
  const headingFold = (value) => normalizeArabic(headingText(value));
  const partReleased = plan ? plan.parts.filter((p) => p.written >= 0).map(() => 0) : [];
  const partOpened = partReleased.map(() => false);
  // the parts whose heading is the reader's question in the place of a name the server does not print (a label: see below)
  const partLabel = partReleased.map(() => false);
  // (no count of "declared" parts: the third helper showed the pattern behind it reading sentences that declare nothing)
  let partAt = -1;   // the written part that is open (its `written` index), or -1: no part of the plan is open
  let unplaced = 0;  // units released while no part of the plan was open
  // of those, the ones released since part i was the last part opened (a heading of the writer's own closed it): text that may
  // be that part's, standing under another heading
  let lastPart = -1;
  const partTrailing = partReleased.map(() => 0);
  // (after the fourth helper, G3, and the fifth, D4) the units that went out under no part since a part was last opened: text the
  // writer put ABOVE a part's name may be that part's own -- at the answer's head, after a served part's name and card
  // written again, after a name that was withheld. Counted for the part the next name opens: that part is never SAID to
  // have no text. (A first cut counted only what stood before the answer's first name line; the fifth helper measured the
  // false line in the other two places.) The run is ended only by a unit that goes out UNDER a part: a part opened after
  // it and left empty does not take it away from the part opened next (the helper's own variant a7, found on re-running
  // its scripts: text, an empty part's name, then the name of the part the text belonged to).
  let looseRun = 0;
  let placedSeen = 0;
  const placedTotal = () => partReleased.reduce((sum, n) => sum + n, 0);
  const looseNow = () => (placedTotal() !== placedSeen ? 0 : looseRun);
  const partBefore = partReleased.map(() => 0);
  // (a unit that waited for the asked hadith's proof goes out later, under whatever is open then: no count can be trusted)
  let deferredUnits = false;
  const countUnplaced = () => { if (placedTotal() !== placedSeen) { looseRun = 0; placedSeen = placedTotal(); } unplaced += 1; looseRun += 1; if (lastPart >= 0) partTrailing[lastPart] += 1; };
  // the plan's name of the open part, waiting for the part's first released unit ({unit, value}); it goes out before any
  // heading of the writer's own that waits with it (`pendingHeading`), and is dropped if nothing is released under it
  let pendingPart = null;
  // ORDER A2 item 1: the headings that stand in place of a name that names a school or a group (the reader's own question,
  // the fourth form below). Before the round the writer's heading there was withheld, and a sentence that leans on what came
  // before it -- a verb with no subject, an evidence block for a stance, a pointer back -- was withheld with it. Such a
  // heading is a label on the page and nothing more: it supplies no subject, no stance and no word to a sentence that
  // needs one.
  const allowanceNames = new Set();
  // (after the third helper, F2: the name written twice -- the second, dropped as a repeat, reset the hold, and a sentence that
  // leans on what came before went out under a heading that names a school.)
  // (after the fourth helper, G2a: the first cure of this kept the hold only while such a heading WAITED; the name written again
  // AFTER a withheld sentence still wiped that sentence's hold. A line dropped as a repeat is nothing: it leaves the hold
  // exactly as it found it.)
  const ownText = () => (allowanceNames.size ? text.split('\n').filter((line) => !allowanceNames.has(line.trim())).join('\n') : text);
  /** The place in the question's order of the part whose title this line is, letter for letter; -1 when it is no part's. */
  const planNameAt = (body) => {
    const folded = headingFold(body);
    if (!folded) return -1;
    // (after the second helper, D1.4: two parts with one name after folding -- the line names neither, and opens nothing)
    const hits = plan.parts.map((p, i) => (String(p.title || '').trim() && headingFold(p.title) === folded ? i : -1)).filter((i) => i >= 0);
    return hits.length === 1 ? hits[0] : -1;
  };
  // the card of a part the server answered, in any spelling of the tag (spaces, either quote, self-closed)
  const servedActs = plan ? plan.parts.filter((p) => p.served === 'worship' && /^[a-z_]+$/u.test(String(p.act || ''))).map((p) => p.act) : [];
  const servedCardRe = servedActs.length ? new RegExp('<worship\\b[^<>]*?\\bid\\s*=\\s*["\']?(?:' + servedActs.join('|') + ')(?=["\'\\s/>])["\']?[^<>]*?(?:/\\s*>|>\\s*(?:</\\s*worship\\s*>)?)', 'giu') : null;
  // ORDER A2 item 1, THE FOURTH FORM (after three refuting helpers and a probe of the session's own). Three allowances let a
  // part's NAME through although it names a school or a group: "the reader named it" (refuted: «الحنفية يوجبون الوتر» under
  // «أليس الحنفية يوجبون الوتر؟»); "every sentence of the reader's opens with a question word" (refuted: «قول الشافعية بوجوب
  // الوتر» under «ما حكم الوتر وهل قال الشافعية بوجوبه؟»); "the name is the reader's open question without its question
  // word" (MEASURED: «يوجب الشافعية الوتر» under the reader's «لم يوجب الشافعية الوتر» -- the opposite of what the reader
  // said, where the commit before the round withholds the line). Each printed words the MODEL chose, and no test of words
  // says what a line asserts. So the server prints no name that names a school or a group. What it may print in that
  // name's place is THE READER'S OWN QUESTION, whole and as the reader wrote it, question mark included -- a line that
  // asserts nothing, in nobody's words but the reader's -- and only when the PLAN says the part is that question: the
  // part's question in the plan is, word for word, one whole sentence of the reader's that the reader ended with a
  // question mark. The line is plain text (letters, digits, spaces and a few marks: nothing a page could read as a tag,
  // a citation or markup) and no longer than a heading. Nothing here reads what a sentence means.
  const wordsFolded = (value) => normalizeArabic(String(value || '')).replace(/[«»"'()\[\]،,:؛؟?.!\-]/gu, ' ').split(' ').filter(Boolean);
  const READER_LINE_RE = /^[\p{L}\p{M}\p{N} «»"'“”‘’()،,؛:\-]+$/u;
  const READER_LINE_MAX = 140;
  const readerQuestions = plan
    // (after the fourth helper, G1a: cut at a full stop, «2.5 بالمئة عند الحنفية؟» gave the "sentence" «5 بالمئة عند الحنفية»,
    // «د. أحمد …» and «... الحنفية …» the like. A question runs from a question mark, a «!» or a line break to its own
    // question mark; one that holds a full stop is not plain text below, and is not printed.)
    ? [...String(plan.reader || '').matchAll(/([^؟?!\n]+)([؟?!\n]+|$)/gu)]
      .filter((m) => /^[؟?]/u.test(m[2]))
      .map((m) => ({ words: wordsFolded(m[1]), line: m[1].trim().replace(/\s+/gu, ' ') + '؟' }))
      .filter((q) => q.words.length > 0 && q.line.length <= READER_LINE_MAX && READER_LINE_RE.test(q.line.slice(0, -1)))
    : [];
  // ORDER A3 (2026-11-12; the brain session's ruling on REQUEST 1 of the repair round): THE READER'S OWN QUESTION IS NOT PRINTED AS A
  // HEADING. It was a form no reader had seen, and no new form reaches a reader in this batch: a part whose name names a
  // school or a group has no heading, as on the first capture. The fourth form's code stays where it is, behind this one
  // condition, for batch C (how an answer with several parts is composed).
  const READERS_QUESTION_AS_HEADING = false;
  /** The reader's own question that this text is, word for word (one whole sentence); '' when it is none. */
  const readersQuestion = (value) => {
    const words = wordsFolded(value);
    const hit = words.length ? readerQuestions.find((q) => q.words.length === words.length && q.words.every((w, i) => w === words[i])) : null;
    return hit ? hit.line : '';
  };
  // (after the second helper, D1.4: a verse card that waited for its citation went out by its own send, under no name and
  // counted for no part -- a part whose only text was the card was then said to have no text)
  const countVerse = (waiting) => {
    if (!plan) return;
    if (Number.isInteger(waiting.part) && waiting.part >= 0) partReleased[waiting.part] += 1; else countUnplaced();
  };
  const flushPartHeading = () => {
    if (!pendingPart) return true;
    const partHeading = pendingPart;
    pendingPart = null;
    const partSep = sepFor(partHeading.unit);
    if (!(spoken === true ? send(partSep + bw2SpokenHead(partHeading.value), partSep + partHeading.value) : send(partSep + partHeading.value))) return false; // (CC36 C3 d: the name of a part is a heading the release itself writes)
    released += 1;
    diagnostic?.release(partHeading.unit);
    pendingSep = '';
    forceNewline = true;
    if (partHeading.allowance) allowanceNames.add(partHeading.value.trim());
    else foldedReleased += ' ' + substanceWords(partHeading.value).join(' ');
    return true;
  };
  // SPEED PIPES2 fix 4: has a unit quoting the asked narrator's narration gone out?
  let narrationOut = false;
  // SPEED PIPES2 fix 9: the rows the last released unit cited, and how many released units quoted a text.
  let lastCited = [];
  // CC52 O: what went out as the unit handled last, and whether the unit after it may lean on it (the schools are those its paragraph has named so far)
  let wentOutNow = null; let paraSaid = '';
  const leansOn = (before, unit, cited) => mayLean({ before, sep: unit.sep, cited, body: unit.body, schools: schoolsNamed(paraSaid), workOf, textOf: pinnedTextOf, schoolOfRow, saidUnderSchool, schoolsNamed });
  // SPEED PIPES2 fix 11: how many ordinal-led lines have gone out.
  let ordinalsOut = 0;
  // SPEED PIPES3 (B): how many list ordinals of each "al-qawl" kind have gone out, by noun ('' for the bare adjective).
  const kindOrdinals = {};
  // SPEED PIPES4 (B): the noun of a held unit that opened a numbered view, until something comes out after it.
  let heldKind = null;
  let lastReleased = '';
  let matnsOut = 0;
  let heldMatns = 0;  // ITEM D2: held units that quoted a matn
  // SPEED W6B B3 (W4GAP K1c): a bare suggestions block waiting for the first substantive unit ({unit, value}), or null.
  let pendingSuggestions = null;
  let pendingVerse = null; // ITEM B-4: a verse card waiting for the unit that quotes its verse
  let versesDropped = 0; // CC45 V (the log): verse cards that reached the end with their verse neither quoted nor named by what was released
  // CC45 N3 (2026-12-27): THE ASKED SCHOLAR WHO HAS NO ROW. MEASURED (CC44 D10 c and P0.c of the order, the real release on stand-ins): on a question that
  // names a scholar, a reply's opening that credits him went out where the reviewer read no claimed authority in it (a noun of saying, not a verb),
  // and a verb of saying went out where his first name was written as one word. The turn knows a fact the unit's own test cannot: NO KEPT ROW IS HIS,
  // so no citation can carry a credit to him. Where the turn says so (`absentNames`), a unit that names him -- by an alias of two words or more of
  // the store's own alias data, a welded waw, fa, ba, lam or kaf before it allowed -- is held under the reason of a credit no row supports. No other
  // name and no other turn is read here, and no word of saying is listed: the server has told the reader his text is absent, and the writer was told
  // to ascribe nothing to him. WHAT TRUE SENTENCES THIS HOLDS: one that repeats the absence; one that reports his saying from inside another
  // holder's row; any other mention of him (measured on the sealed drives: no kept row of another holder names the asked scholar).
  const absentForms = (Array.isArray(absentNames) ? absentNames : []).map((name) => normalizeArabic(String(name || ''))).filter((name) => name.split(' ').length >= 2);
  const ABSENT_WELDS = ['', '\u0648', '\u0641', '\u0628', '\u0644', '\u0643', '\u0648\u0628', '\u0648\u0644', '\u0641\u0628', '\u0641\u0644'];
  const namesAbsent = (value) => { if (!absentForms.length) return false; const hay = ' ' + normalizeArabic(value) + ' '; return absentForms.some((name) => ABSENT_WELDS.some((weld) => hay.includes(' ' + weld + name + ' '))); };
  let namedHeld = 0; // (the log: the units held by this rule)
  // ITEM 35-D2 R2 (brain35-2 F1, 2026-11-07): the labelled unit under judgement ({ unit, head, join, clause }) until it is
  // released whole or its clause is held; then the label and its subject go out on their own, as a line of the answer
  // («الشرط الأول: الإسلام.»): no citation, no attribution and no ruling stand in a label, so nothing of the checks applies.
  let pendingLabel = null;
  const releaseLabel = (l) => {
    pendingLabel = null;
    if (!flushPartHeading()) return; // ORDER A2 item 1: the part's name stands above the first thing that goes out under it
    const labelUnit = { sep: l.unit.sep, body: l.head + '.' };
    const sep = sepFor(labelUnit);
    const startsLine = !text || /\n/u.test(sep);
    viewOut(startsLine ? labelUnit.body : '');
    const n = startsLine ? renumberOrdinal(labelUnit.body, ordinalsOut) : { value: labelUnit.body, ordinal: false };
    if (n.ordinal) ordinalsOut += 1;
    const value = renumber(renumberKindOrdinalsInLine(n.value, kindOrdinals, { head: startsLine }), startsLine);
    diagnostic?.note('enumeration-label', { phrase: l.unit.body, searched: 'the label and its subject', result: value });
    if (!send(sep + value)) return;
    released += 1;
    if (plan) { if (partAt >= 0) partReleased[partAt] += 1; else countUnplaced(); } // ORDER A2 item 1: a label that went out alone is text
    diagnostic?.release(labelUnit);
    prevHeld = false;
    pendingSep = '';
    forceNewline = false;
    foldedReleased += ' ' + substanceWords(value).join(' ');
    lastReleased = value;
  };

  // SPEED PIPES4 (B, order section 5): MEASURED (round 9, 16): the first unit, "al-qawl al-awwal: ...", was held and the
  // view's text came out under no number ("qila inna al-munfarid ..."); fix 2 then made the second view "al-awwal". A
  // held unit that opened a numbered view counts in its noun's sequence once anything else comes out after it; if the
  // next thing out opens on that noun's next number, the view came out not at all and fix 2's case stands (8: 3 and 18).
  const viewOut = (value) => {
    if (heldKind === null) return;
    if (kindOrdinalOf(value) !== heldKind) kindOrdinals[heldKind] = (kindOrdinals[heldKind] || 0) + 1;
    heldKind = null;
  };
  // ITEM A-4 (b) (brain35, 2026-11-06; DIAG 35.5): THE LIBRARY HEAD READS THE ANSWER IT OPENS. «تخريج الحديث: X، ولم تُثبت المكتبة
  // حكمًا عليه.» is true of the ladder and false as a summary when the units then quote graders (Q13: «الحديث صحيح مشهور»; Q37:
  // «ضعيف», «لا يصح»). The head goes out with the first unit, so it is reconciled there: when that unit carries a grade for the
  // asked matn the half is dropped (the grade sentence is the next line); when a pinned row carries a grader's claim the half is
  // replaced by «وأما الحكم عليه فانظر ما نقله المصدر أدناه»; the collector half «تخريج الحديث: X» stays.
  const HEAD_NO_RULING_HALF = 'ولم تُثبت المكتبة حكمًا عليه';
  const HEAD_SEE_BELOW = 'وأما الحكم عليه فانظر ما نقله المصدر أدناه';
  const reconcileLead = (lead, piece) => {
    if (!lead || !lead.includes(HEAD_NO_RULING_HALF)) return lead;
    const unitGrades = carriesGradeClaim(String(piece || ''));
    const rowGrades = rows.some((row) => carriesGradeClaim(pinnedTextOf(row)));
    if (!unitGrades && !rowGrades) return lead;
    const collector = lead.replace(/[،,]\s*ولم تُثبت المكتبة حكمًا عليه\s*\.?/u, '.').trim();
    return unitGrades ? collector : collector.replace(/\.$/u, '') + '، ' + HEAD_SEE_BELOW + '.';
  };
  // CC36 C3: `written` -- on a spoken turn alone, the piece as a WRITTEN turn sends it, where the piece that goes out differs from it (a source mark
  // not written, a heading's stop mark). Everything the release reads of what it sent, and what the turn reads of the reply, is the written piece; the
  // stream carries `piece`. A written turn hands none, and its call of `emit` is the call of before.
  const sendSpoken = (out, seen) => {
    const head = reconcileLead(leadPending, seen);
    leadPending = '';
    if (!emit(head ? head + '\n\n' + out : out, head ? head + '\n\n' + seen : seen)) { dead = true; return false; }
    text += seen;
    return true;
  };
  // CC51 M (2026-12-28; addendum 2): A MARK THAT WAITS FOR THE END OF THE TELLING. MEASURED (CC51-evidence/M-MEASURE.txt): the mark goes before the unit's last sign, and where that sign is a question mark the reader
  // saw the page's name between a man's question and its mark, with the answer after it (5 of 308 replies). A unit that asks goes out bare and its mark is owed: it goes to the end of the telling where the next
  // sentence goes on with it (`goesOnTelling`), and else right after the question, before whatever is sent next. `stop`: the sign of the telling's last sentence, kept back until it is known which of the two.
  let markOwed = null;
  const payMark = () => { const due = markOwed; markOwed = null; return due ? SOURCE_MARK + due.mark + (due.stop || '.') : ''; };
  const send = (piece, written) => {
    if (dead || !piece) return !dead;
    if (markOwed) piece = payMark() + piece; // CC51 M
    if (cardGap !== null) { // (CC36 C3: the piece after a held card -- read with its line break, sent with the writer's own separator)
      const own = cardGap;
      cardGap = null;
      if (piece.startsWith('\n')) { if (typeof written !== 'string') written = piece; piece = own + piece.slice(1); }
    }
    if (typeof written === 'string' && written !== piece) return sendSpoken(piece, written); // (CC36 C3)
    leadPending = reconcileLead(leadPending, piece); // ITEM A-4 (b): the head reads the first unit
    const lead = leadPending;
    leadPending = '';
    if (!emit(lead ? lead + '\n\n' + piece : piece)) { dead = true; return false; }
    text += piece;
    return true;
  };
  // ORDER 51 item 2: the words (bare of wa / fa / the article) of every held unit that said something, for the units that point back at them.
  const heldWordSets = [];
  // (CC26 H) a hold under `dependent_opening` says which rule held it: one closed word of BW2_OPENING_RULES a hold
  const openings = [];
  let sayersWritten = 0; // (CC47 N) the units that were given their man's name
  const untoldSchools = new Set(); // (CC48 X) the schools a bare sentence of absence of the writer's named, their view in the turn's rows: it was not let through
  let mayWait = false; let markWait = null; let marksLent = 0; let linesLent = 0; /* CC51 L */ let nobodysHeld = 0; // (CC48 M) may this unit wait for a mark; the units that wait, first the one that wants it; the sentences a later mark carried; those held as nobody's
  let lost = null; // (CC48 M) the holders the last held sentence opened on, and its rows, while nothing after it named its own
  let toldQuestion = ''; // (CC47 L) while a told exchange is judged as one: the last words of the unit that opens it
  let heldAsking = false; // (CC47 L) the unit before this one was held, and it was a turn of speech that asks
  let rulingLost = false; const proofWaits = []; let proofsGo = false; // (CC55 R2) a ruling of this answer was held; the sentences of its proof that wait for the next that rules; they go
  /** (CC55 R2) Is each of these names (folded, without titles) of a page this sentence cites, or on it? */
  const namesCarried = (names, body) => { const pages = [...new Set(collectCited(body))].map((ref) => byRef.get(ref)).filter(Boolean).map((row) => ' ' + normalizeArabic([sayerOfRow(row), row.scholar, row.author, row.publisher, row.bookTitle, row.title, pinnedTextOf(row)].filter(Boolean).join(' ')).replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/gu, ' ') + ' ');
    return names.every((name) => pages.some((page) => { const words = name.split(' ').filter((word) => word.length > 2); return words.length > 0 && (page.includes(' ' + name + ' ') || menKnownIn(name).some((man) => menKnownIn(page).includes(man)) || words.every((word) => page.includes(' ' + word + ' ') || page.includes(' و' + word + ' '))); })); };
  const holdOpening = (rule, unit, deferredAsked = false) => { openings.push(rule); return hold('dependent_opening', unit, deferredAsked); };
  const hold = (reason, unit, deferredAsked = false) => {
    if (rulingKept === true && unit && !NO_LOSS.has(reason) && (released === 0 || pendingHeading || pendingPart)) rulingLost = true; // CC55 R2: the sentence an answer opened on
    talk = null; // (CC52B H: a talk with a sentence missing is told no further)
    // ITEM 35-D2 R2 (brain35-2 F1): the clause of a labelled unit is held: its label and subject go out first, on their own
    // (not when the hold is the asked-hadith gate's provisional one, nor when the answer is over or the clause is the marker).
    const labelOut = !!(pendingLabel && unit === pendingLabel.unit && !deferredAsked && !notCovered
      && !['not_covered', 'not_covered_sentence', 'tool_announcement', 'removed_person'].includes(reason));
    if (labelOut) releaseLabel(pendingLabel);
    const receipt = deferredAsked ? { unit, beforeFirst: released === 0,
      matn: !!unit && findTargets(String(unit.body || '')).targets.length > 0 } : null;
    if (diagnostic && reason === 'dependent_on_held') {
      diagnostic.holdContext(unit, heldWordSets, foldedReleased, orphanWords);
    }
    diagnostic?.hold(reason, unit, {
      wordSet: !!unit && !['empty', 'empty_heading', 'not_covered', 'not_covered_sentence', 'dangling_lead_in', 'tool_announcement', 'repeat'].includes(reason),
      matn: !!unit && findTargets(String(unit.body || '')).targets.length > 0,
    });
    held += 1;
    if (laterMark === true && unit && !unit.row && !NO_LOSS.has(reason) && !statesNotFound(unit.body) && !SUGGESTIONS_UNIT_RE.test(String(unit.body || '').trim())) { const names = (by) => by.schools.length || by.men.length || by.works.length; let by = holdersNamed(openingClause(unit.body)); if (lastHolder === true && !names(by)) { const last = lastOpeningClause(unit.body); if (last) by = holdersNamed(last); } /* CC49 B2 */ if (names(by)) lost = { ...by, lines: 0, refs: [...new Set([...collectCited(unit.body), ...(unit.laterRefs || [])])] }; } // CC48 M
    // ITEM D2 (133) -- 2026-10-15 brain-line: a held unit that quoted a matn (the matn the reader will not see).
    if (unit && findTargets(String(unit.body || '')).targets.length) heldMatns += 1;
    if (unit && !['empty', 'empty_heading', 'not_covered', 'not_covered_sentence', 'dangling_lead_in', 'tool_announcement', 'repeat'].includes(reason)) {
      heldWordSets.push(new Set(substanceWords(stripCitations(String(unit.body || ''))).map(wordKey).filter((k) => k.length >= 4)));
    }
    if (released === 0) heldBeforeFirst += 1;
    if (reason !== 'empty_heading' && !labelOut) { const k = kindOrdinalOf(stripCitations(String((unit && unit.body) || ''))); if (k !== null) heldKind = k; }
    // SPEED PIPES2 fix 14: an empty unit carried nothing, so nothing after it leans on it.
    if (reason !== 'empty') { prevHeld = true; heldAsking = reportWhole === true && !!unit && asksOn(unit) && speechTurn.test(normalizeArabic(stripCitations(String(unit.body || '')))); } // CC47 L
    if (reason !== 'empty' && reason !== 'empty_heading') heldUnderHead += 1; // CC33 O1
    holds[reason] = (holds[reason] || 0) + 1; if (ear === true && unit) earHeld.push(earOf([unit], reason));
    if (unit && /\n/u.test(unit.sep) && (pendingSep.match(/\n/gu) || []).length < (unit.sep.match(/\n/gu) || []).length) {
      pendingSep = unit.sep;
    }
    return receipt;
  };

  const sepFor = (unit) => {
    if (!text) return '';
    let sep = unit.sep || ' ';
    if ((pendingSep.match(/\n/gu) || []).length > (sep.match(/\n/gu) || []).length) sep = pendingSep;
    if (forceNewline === 'card' && !/\n/u.test(sep)) cardGap = sep; // (CC36 C3: the line break below is a held card's)
    if (forceNewline && !/\n/u.test(sep)) sep = '\n';
    sep = sep.replace(/[ \t\u00a0]+\n/gu, '\n').replace(/\n{3,}/gu, '\n\n');
    if (/\n/u.test(sep)) sep = sep.replace(/^[ \t\u00a0]+|[ \t\u00a0]+$/gu, '');
    return sep || ' ';
  };

  const renumber = (value, startsLine) => {
    const m = LIST_ITEM_RE.exec(value);
    if (!m || !startsLine) {
      if (startsLine) lastListNumber = 0;
      return value;
    }
    const n = toWestern(m[2]);
    let next = n;
    if (lastListNumber > 0 && n > lastListNumber + 1) next = lastListNumber + 1;
    lastListNumber = next;
    return next === n ? value : m[1] + likeDigits(next, m[2]) + m[3] + value.slice(m[0].length);
  };

  // ITEM 35-D3 D4 companion (brain35-3 X6, 2026-11-07; owner: yes): THE MARK SITE PREDICTS WHAT THE EMITTER WILL DO. MEASURED
  // (DIAG3 H4b, preview Q3): the mark site skipped the Hanbali paragraph's mark because a fresh row predicted a card, and the
  // emitter then refused that card (its support test) -- the paragraph carried nothing. The card decision is now made ONCE per
  // unit, here (support, dedup, the switch, the per-unit cap, the owed cards), before the unit is sent: the mark site reads
  // the plan, and emitCards sends the same plan. `fresh` is the unit's rows not yet in citedSet (the caller adds them after).
  const planCards = (fresh, unitCited = [], unitText = '') => {
    // L2: turn-local eligibility stays outside the pinned evidence rows.
    const cardEligible = cards?.isEligible || canShowRerankCard;
    fresh = fresh.filter(cardEligible);
    unitCited = unitCited.filter(cardEligible);
    if (!cards || (!fresh.length && !unitCited.some((row) => owedCards.has(row)))) return { sending: [] };
    const orderNow = citedOrder.concat(fresh); // the cited order as it will stand once this unit's fresh rows are added
    const max = Number.isInteger(cards.max) && cards.max > 0 ? cards.max : 3;
    const pieces = [];
    // each piece carries the row it stands for, so a card held back can be shown after a later unit that cites that row again
    // FIX5D F-D2iv (DIAG5 FOUND 1, preview Q5): the canonical url form on both sides -- a row stored with its url in literal Arabic and the
    // tag carrying it percent-encoded are one page (else the card was never bound, never support-tested, and shipped). A malformed url compares as before.
    const canonicalUrl = (url) => { const t = String(url).trim(); try { return decodeURI(t); } catch { return t; } };
    const rowOfPage = (card) => orderNow.find((row) => row && cardEligible(row) && row.url && card.url && canonicalUrl(row.url) === canonicalUrl(card.url)) || null;
    for (const card of fresh.length ? pickReaderCards(orderNow.filter(cardEligible), cardsWide ? orderNow.length : max, cards.buildSourceTag) : []) { // (CC43 K1: no page ceiling of its own)
      if (card && card.tag && !emittedPageTags.has(card.tag)) { emittedPageTags.add(card.tag); pieces.push({ tag: card.tag, row: rowOfPage(card) }); }
    }
    const passedOn = []; // (CC43 K: rows of THIS unit whose work's card passed to a later row of the work -- unsupported here, as the mark site reads it)
    for (const row of fresh) {
      if (row.kind !== 'lib_book' || (!cardsWide && bookCards >= max)) continue; // (CC43 K1: no book ceiling of its own)
      // SPEED PIPES2 fix 13 (item 8): one card per work and page. MEASURED (round 7, question 7): Sahih Ibn Hibban came
      // in two editions (FC-000703 "- muhaqqaqan", FC-000704 "- mukharrajan"), both kept, both at 2:179, and the key
      // (title and author) made two cards of one page. The key is now the work (the edition mark taken off) and its author:
      // one card per work, as it was one card per book.
      // CC50 A (2026-12-28): but the book the turn names in `cards.passageCards` -- the encyclopedia, forty-five volumes of 2,102 articles -- has a card a PASSAGE, as its articles' own rows have
      // one each. MEASURED (CC50-evidence/A-MEASURE.txt): of 296 sentences sent that cite and stand on a page of it, 90 had another page's card on the reply and not their own. The first goes out
      // under its paragraph as the work's one card does; a further one waits and goes after the last paragraph (CC43 K2, CC46 C), so none breaks the writer's text and takes a place of the six.
      const key = passageCard(row) ? 'passage ' + row.recordId : workOf(row.bookTitle || row.title) + '|' + String(row.author || '');
      if (emittedBookKeys.has(key)) {
        // CC43 K (2026-12-26): ONE CARD A WORK, AND IT GOES TO A ROW THAT SUPPORTS ITS SENTENCE. MEASURED (the measure after K1 and K2, a writer that cites two
        // rows a sentence, 54 drives): the work's one card is picked when it is BUILT -- for the first row of the work the answer cites. Where that row's
        // passage does not support its sentence the card is owed and never shown, and a later row of the same work whose passage DOES support its
        // sentence had no card either: 28 supported rows (the three ceilings of before stood in front of this and hid it). On an adult's written turn the
        // work's card passes to this row where the earlier row's card was never shown and is not waiting (its passage supported no sentence so far) and
        // this row's passage supports this unit; the earlier row is owed nothing more -- still one card a work. Elsewhere: as before.
        const prior = cardsWide ? bookKeyRow.get(key) : null;
        const priorPiece = prior ? pieces.findIndex((piece) => piece.row === prior) : -1;
        const priorUnshown = !!prior && !waitingCards.has(prior) && (priorPiece >= 0 ? !cardSupportsUnit(prior, unitText) : owedCards.has(prior));
        if (!priorUnshown || !cardSupportsUnit(row, unitText)) continue;
        if (priorPiece >= 0) { pieces.splice(priorPiece, 1); passedOn.push(prior); } else owedCards.delete(prior);
        bookCards -= 1;
      }
      const card = pickBookCards([row], 1, cards.buildBookTag)[0];
      if (card && card.tag) { emittedBookKeys.add(key); bookKeyRow.set(key, row); bookCards += 1; pieces.push({ tag: card.tag, row }); }
    }
    // CC30 F1: a fatwa of the store with no link goes out under the chip of a book: its collection's name, its scholar's name, its passage. Only
    // such a record carries `collectionName` (lib/fatwa-service.js), and the gather keeps one row a record, so it needs no key of its own here.
    for (const row of fresh) {
      if (row.kind !== 'fatwa' || !row.collectionName || (!cardsWide && bookCards >= max)) continue; // (CC43 K1)
      // CC45 X1 (2026-12-27): NO SECOND CARD FOR THE RECORD THE BOX STANDS FOR. MEASURED (CC44 D3; P0.c of the order): the box's chip is built without the
      // passage and this one with it, so the two strings never matched and a store fatwa with no link was carded twice. The record is known by the row's own
      // identity -- the row the turn opened the box with, or a fatwa row of the same record id -- not by the tag's string: another record with the same
      // title is another record and keeps its card.
      if (boxRows.some((box) => box === row || (box.kind === 'fatwa' && !!box.recordId && box.recordId === row.recordId))) continue;
      const card = cards.buildBookTag({ bookTitle: row.collectionName, author: row.publisher, text: row.text, matnCut: row.matnCut === true, recordId: row.recordId });
      if (card && card.tag) { bookCards += 1; pieces.push({ tag: card.tag, row }); }
    }
    if (cards.encyclopediaCards) {
      for (const row of fresh) {
        if (row.kind !== 'encyclopedia' || (!cardsWide && encycCards >= max)) continue; // (CC43 K1: where the encyclopedia's card switch is on)
        // ITEM C4 (axis row 9) -- 2026-10-15 brain-line: the card stands on support, not on the [[n]] alone: the unit
        // that cites the row must be supported by the row's text (the reviewer's supportsSentence).
        if (!sentenceSupportedByText(String(unitText || '').replace(/\[\[[^\]]*\]\]/gu, ' '), pinnedTextOf(row))) continue;
        const key = String(row.recordId || '') || 'ref:' + row.ref;
        if (emittedEncyc.has(key)) continue;
        const card = pickEncyclopediaCards([row], 1, cards.buildBookTag)[0];
        if (card && card.tag) { emittedEncyc.add(key); encycCards += 1; pieces.push({ tag: card.tag, row }); }
      }
    }
    // ITEM A-3 (b) (brain35, 2026-11-06; DIAG 35.9): A CARD IS BOUND TO THE SENTENCE IT SUPPORTS, NOT TO THE CITATION. A page or
    // book card goes out beside a unit only when the row's pinned passage supports the unit's sentence under the encyclopedia
    // test (sentenceSupportedByText: content-word overlap of two or more, the numbers, no opposing stance); an unsupported row
    // is OWED and shown under a later unit that supports it; a row never supported is never shown (Q25's jam' page under the
    // length-of-stay paragraph). The row still counts as the unit's cited evidence (readerSources), so an answer is not withdrawn
    // for a card that is merely deferred.
    const bindable = cardBindableRow;
    const supportsCard = (row) => cardSupportsUnit(row, unitText);
    const unsupported = [...passedOn]; // FIX5D F-D2i: the rows deferred as unsupported for THIS unit -- the mark site does not name them
    for (const piece of pieces.slice()) {
      if (piece.row && bindable(piece.row) && !supportsCard(piece.row)) { owedCards.set(piece.row, piece.tag); cardsDeferredUnsupported += 1; unsupported.push(piece.row); pieces.splice(pieces.indexOf(piece), 1); }
    }
    // the cards of rows held back earlier that THIS unit cites again, and supports
    for (const row of unitCited) {
      if (owedCards.has(row) && supportsCard(row)) { pieces.push({ tag: owedCards.get(row), row }); owedCards.delete(row); }
    }
    // in the order the unit cites its rows (the proving row of a hadith first); a piece with no known row goes last
    const rank = (piece) => { const at = piece.row ? unitCited.indexOf(piece.row) : -1; return at < 0 ? Number.MAX_SAFE_INTEGER : at; };
    pieces.sort((a, b) => rank(a) - rank(b));
    const sending = [];
    for (const piece of pieces) {
      // CC43 K1: every piece here passed its support test for THIS unit. It takes a place of the turn's one ceiling now, in the order the answer cites;
      // one that waited keeps the place it took; past the ceiling it is left out and counted.
      const waited = cardsWide && !!piece.row && waitingCards.has(piece.row);
      if (ownFirst) {
        const part = sharesOn ? partOfPiece(piece.row) : 0; const look = lookOfPiece(piece); const waits = () => { if (piece.row) { owedCards.set(piece.row, piece.tag); waitingCards.add(piece.row); } };
        if (look && shownLooks.has(look) && !(sharesOn && !partCards.has(part))) { waitingCards.delete(piece.row); continue; } // CC52B K (2)
        // CC46 C: the card due under this paragraph takes its place now, whether it waited before or not; one more of the same paragraph waits and takes none.
        if (sending.length >= BW2_CARDS_PER_UNIT || (passagePlaced && passageCard(piece.row))) { if (piece.row) { owedCards.set(piece.row, piece.tag); waitingCards.add(piece.row); } continue; } // (CC50 A: a further passage)
        waitingCards.delete(piece.row);
        if (cardSlots < turnPlaces && cardSlots >= turnPlaces - placesKept(part, fresh)) { waits(); continue; } // CC52B K (1)
        if (cardSlots >= turnPlaces) { cardsOverCeiling += 1; continue; }
        if (look) shownLooks.add(look); partCards.add(part);
        if (passageCard(piece.row)) passagePlaced = true;
        cardSlots += 1; sending.push(piece); continue;
      }
      if (cardsWide && !waited) { if (cardSlots >= cards.turnMax) { cardsOverCeiling += 1; continue; } cardSlots += 1; }
      if (sending.length >= BW2_CARDS_PER_UNIT) {
        if (piece.row) { owedCards.set(piece.row, piece.tag); if (cardsWide) waitingCards.add(piece.row); /* K2 */ } else if (cardsWide) cardSlots -= 1;
        continue;
      }
      if (waited) waitingCards.delete(piece.row);
      sending.push(piece);
    }
    return { sending, unsupported };
  };
  // the cards the plan chose, sent under the unit in the plan's order
  // (CC26 B: the cards of a table's rows go out when the table has ended, after an empty line: a card between two rows, or a card's own
  // line taken for one more row, would break the table. `cardLead` is that empty line, once.)
  let cardLead = '';
  // CC36 C2 (2026-12-24): ON A SPOKEN TURN THE CARD IS NOT WRITTEN UNDER ITS UNIT. MEASURED (CC36 P0, a5bb2fcc): the reader's voice is fed the reply as
  // it arrives and its feed stops at the first card (the speech is silent about a card and waits for the whole answer behind it): 24 call turns of 28
  // stopped at the first source card, 12 to 45 percent of the reply spoken while it arrived. The card is the same card, counted and recorded as sent,
  // in the plan's order; the turn holds it (`holdTag`) and sends it after the last text of the reply, as a table's cards wait for the table's end.
  // Nothing else of the release reads whether the card stands under its unit or under the reply.
  const cardHeld = spoken === true && typeof holdTag === 'function';
  let cardBroke = () => {}; // (CC48 C: the ceiling's word that a card went out)
  const emitCards = (plan) => {
    for (const piece of plan.sending) {
      if (cardHeld) { holdTag(piece.tag, cardLead + '\n' + piece.tag); text += cardLead + '\n' + piece.tag; } // (CC36 C3: and how a written turn writes it here, for what the turn and the release read of the reply)
      else if (!send(cardLead + '\n' + piece.tag)) return;
      cardLead = '';
      if (!cardHeld) cardBroke();
      cardsSent += 1;
      readerCards.push(piece.row || { kind: 'card', id: 'bw2-reader-card-' + cardsSent, tag: piece.tag });
      if (cardEnds === true && piece.row) endedMark = lastMark && shortSourceMark(piece.row) !== lastMark ? lastMark : ''; // CC57 C2: the card that went out last decides: another source's ends it, the same source's is the same as above again
      forceNewline = cardHeld ? 'card' : true; // (CC36 C3: a held card's line break is read, not sent)
      if (piece.row && piece.row.kind === 'encyclopedia') shownEncycRows.add(piece.row);
    }
  };

  // CC43 K2 (2026-12-26): THE CARDS THAT WAITED GO OUT AFTER THE LAST PARAGRAPH. MEASURED (P0.b of order CC43, a writer that cites two rows a sentence):
  // the one-a-unit rule held back the card of a row whose passage supports its sentence, and no later unit cited the row again -- 91 rows in 54 drives;
  // the reader never saw that source. Under a paragraph there is still one card. A card that passed its sentence's test and was held back by that rule
  // alone, and that no later paragraph paid, goes out here, in the order the answer cited its row, within the places it already holds of the turn's
  // ceiling. Nothing is written before these cards: no heading, no word. A row whose passage supported no sentence is not among them (it never waited).
  // CC46 C: which of the waiting cards the places left are given to: first a source with no card on the reply -- a book by its work, a fatwa or a page by
  // its man -- in the order the answer cites, then the rest in that order. They are written in the order the answer cites, as before.
  const sourceOfCard = (row) => (row.kind === 'lib_book' ? 'work ' + workOf(row.bookTitle || row.title) + '|' + String(row.author || '')
    : (row.kind === 'encyclopedia' ? 'encyclopedia' : (row.publisher ? 'man ' + row.publisher : 'row ' + citedOrder.indexOf(row))));
  const waitingNow = () => {
    let waiting = citedOrder.filter((row) => waitingCards.has(row) && owedCards.has(row)); alikeLeft = 0;
    if (looksOn) { const looks = new Set(shownLooks); waiting = waiting.filter((row) => { const look = lookOfPiece({ tag: owedCards.get(row), row }); if (look && looks.has(look)) { alikeLeft += 1; return false; } if (look) looks.add(look); return true; }); } // CC52B K (2)
    const room = ownFirst ? Math.max(0, turnPlaces - cardSlots) : waiting.length;
    if (waiting.length <= room) return waiting;
    const shown = new Set([...readerCards, ...boxRows].map(sourceOfCard)); const first = []; const rest = [];
    for (const row of waiting) { const source = sourceOfCard(row); if (shown.has(source)) rest.push(row); else { shown.add(source); first.push(row); } }
    const given = new Set([...first, ...rest].slice(0, room));
    return waiting.filter((row) => given.has(row));
  };
  const schoolUnits = []; // CC50 U: the released units that name a school, each with the rows it cites
  // CC50 K: WHAT THE STRETCHES BRING IS SETTLED WHEN THE WORDS HAVE ENDED. A row whose page carries the stretch its own mark closes, and whose card no sentence brought and no later row of its work
  // took, waits here with the cards that wait already, and goes out after the last paragraph in the places they leave of the turn's twelve. MEASURED (308 saved replies): given under its paragraph such a card
  // broke the paragraph in two and the brief setting's ceiling then dropped the seventh; so nothing before the end moves -- not a word, not a mark, not a card of before.
  const stretchHeld = new Set();
  const stretchesOn = stretchCards === true && ownFirst;
  const heardStretches = (body, sent, unitCited) => {
    if (!stretchesOn || !unitCited.length) return;
    const stretches = markedStretches(body, sent); if (!stretches.length) return;
    for (const row of unitCited) if (stretches.some((one) => one.refs.includes(row.ref) && (row.kind === 'encyclopedia' ? sentenceSupportedByText(one.text, pinnedTextOf(row)) : cardBindableRow(row) && cardSupportsUnit(row, one.text)))) stretchHeld.add(row);
  };
  const settleStretches = () => {
    for (const row of stretchHeld) {
      if (row.kind === 'encyclopedia') {
        const key = String(row.recordId || '') || 'ref:' + row.ref; if (!cards.encyclopediaCards || emittedEncyc.has(key)) continue;
        const card = pickEncyclopediaCards([row], 1, cards.buildBookTag)[0]; if (!card || !card.tag) continue;
        emittedEncyc.add(key); encycCards += 1; owedCards.set(row, card.tag);
      }
      if (owedCards.has(row)) waitingCards.add(row);
    }
    stretchHeld.clear();
  };
  const sendWaitingCards = () => {
    if (stretchHeld.size) settleStretches();
    if (!cardsWide || !waitingCards.size || dead) return;
    const waiting = waitingNow();
    if (ownFirst) { const left = [...waitingCards].filter((row) => owedCards.has(row) && !waiting.includes(row)); cardsOverCeiling += left.length - alikeLeft; for (const row of left) owedCards.delete(row); cardSlots += waiting.length; waitingCards.clear(); }
    for (const row of waiting) waitingCards.delete(row);
    if (!waiting.length) return;
    // (CC26 B: after a table's last row an empty line first -- a card's own line taken for one more row would break the table)
    if (/(?:^|\n)[ \t\u00a0]*\|[^\n]*$/u.test(text)) cardLead = '\n';
    const before = cardsSent;
    emitCards({ sending: waiting.map((row) => ({ tag: owedCards.get(row), row })) });
    cardLead = '';
    cardsAtEnd += cardsSent - before;
    for (const row of waiting) owedCards.delete(row);
  };

  // SPEED FIX 2, C3 (and SPEED FIX 3, C4): one takhrij lookup, counted; null when it failed or timed out
  // -- the unit is then judged on the rows alone, as the runner would.
  const lookup = async (probe) => {
    // Rechecking a deferred unit never repeats its external lookup. The same
    // captured result goes through all the actual proof/lock checks again.
    if (replayAskedLookup && activeLookupResults?.has(probe)) return activeLookupResults.get(probe);
    takhrijLookups += 1;
    const lookupStarted = now();
    let pass = null;
    const observation = diagnostic?.lookupStart('unit', probe);
    try { pass = await takhrij(probe); } catch { pass = null; }
    activeLookupResults?.set(probe, pass);
    if (observation) diagnostic.lookupEnd(observation, pass, 'lookup failed or returned null');
    takhrijMs += Math.max(0, now() - lookupStarted);
    if (pass && Array.isArray(pass.sourced)) takhrijMatched += pass.sourced.length;
    return pass;
  };
  // CC52B H: a unit about to go out with the brackets of the hadiths it tells (lib/cc52b-told.js); a run that has its brackets in this reply is not given them again
  let proseOut = false; let toldRoom = TOLD_MAX; const toldDone = new Set();
  // A talk goes over units (the cutter ends one at each question mark): it is kept as it goes out, and its brackets stand at the end of its last unit -- the words that come after a unit say whether it is the last
  let bookNext = false; // (CC55 R1: what comes after the unit names the book of what it tells)
  let talk = null; let inOrder = []; let heardMore = null; let noMore = false;
  const lastPiece = (body) => inOrder.findLastIndex((piece) => { const tail = String(piece.body || '').trimEnd().slice(-24); return tail !== '' && String(body || '').trimEnd().endsWith(tail); }); // (a unit joined of several is where its last piece is)
  const nextAfter = async (unit) => { for (;;) { const at = lastPiece(unit.body); if (at < 0 || notCovered || dead) return true; const after = at + 1 < inOrder.length ? String(inOrder[at + 1].body || '') + ' ' : String(cutter.open || ''); const goes = talkGoesOn(after); if (goes !== null || noMore) { bookNext = goes !== true && opensOnItsBook(after); return goes === true; } await new Promise((resolve) => { heardMore = resolve; }); } };
  const withTold = async (value, unitRows, unit, mayAsk) => {
    const goesOn = !!talk && goesOnTelling(value, talk.text); const before = goesOn ? talk : null; talk = null; const ends = goesOn || endsInTelling(value);
    const whole = before ? before.text + ' ' + value : value; const citing = [...new Set([...(before ? before.rows : []), ...unitRows])];
    if (!mayAsk || toldRoom <= 0) { if (ends) talk = { text: whole, rows: citing }; return value; }
    bookNext = false; const open = ends && await nextAfter(unit); if (toldOnce === true && bookNext) return value; if (open) talk = { text: whole, rows: citing }; if (open && before) return value;
    const started = now(); const got = await bracketTold(whole, { from: whole.length - value.length, open, pages: citing.map(pinnedTextOf), room: toldRoom, done: toldDone, ownTakhrij: (words) => collectionsNamed(words).length > 0, narrated: (words) => narratorsNamed(words).length > 0, once: toldOnce === true, ask: (whole, run) => takhrij(whole, run) });
    toldRoom -= got.tellings; takhrijLookups += got.tellings; if (got.tellings) takhrijMs += Math.max(0, now() - started); takhrijMatched += got.written.length;
    return got.text.slice(whole.length - value.length);
  };
  // SPEED FIX 3, C4 (a): the kept row that carries the hadith's text (C1's rowCarriesMatn) and names every
  // collection and narrator the unit names, all in that one row -- a row the unit cites first, then the
  // pinned table in its order.
  const rowProving = (claim, cited) => {
    for (const row of [...cited, ...rows.filter((r) => !cited.includes(r))]) {
      const pinnedText = pinnedTextOf(row);
      if (!claim.matns.every((matn) => rowCarriesMatn(pinnedText, matn, carriedFoldOf(row)))) continue;
      const named = collectionsNamed(pinnedText);
      if (!claim.collections.every((key) => named.includes(key))) continue;
      const folded = normalizeArabic(pinnedText);
      // C6: the row names each narrator (textNamesNarrator: a title or a nisba the row does not write is fine).
      // ITEM 35-D4 C7 (brain35-5 Z8): a narrator claimed in a takhrij frame («أخرجه البخاري عن علي») is compared with the row's
      // Companion alone (companionOfIsnad: the LAST «عن X» of its isnad), never with any name in the isnad (al-Bukhari's shaykh
      // علي بن عبد الله is the FIRST). A row with no isnad is read as before.
      const companion = Array.isArray(claim.takhrijNarrators) && claim.takhrijNarrators.length ? companionOfIsnad(pinnedText) : '';
      if (!claim.narrators.every((name) => (companion && claim.takhrijNarrators.includes(name) ? textNamesNarrator(companion, name) : textNamesNarrator(folded, name)))) continue;
      return row;
    }
    return null;
  };
  // (b): the takhrij proved every matn of the claim (it named a book for it), every collection the unit
  // names is among the books it named, and every narrator is the Companion it named.
  const takhrijProves = (claim, pass) => {
    const entries = pass && Array.isArray(pass.entries) ? pass.entries : [];
    const books = [];
    const companions = [];
    for (const matn of claim.matns) {
      const mine = entries.filter((entry) => entry && sameCarriedMatn(entry.matn, matn));
      const named = collectionsNamed(mine.flatMap((entry) => (Array.isArray(entry.books) ? entry.books : [])).join(' \u0648'), true);
      if (!named.length) return false;
      books.push(...named);
      // FIX5D F-D1 (DIAG5 D1): every Companion the entry proves, not only its one `companion`
      companions.push(...mine.flatMap((entry) => [entry.companion, ...(Array.isArray(entry.companions) ? entry.companions : [])])
        .map((c) => normalizeArabic(String(c || ''))).filter(Boolean));
    }
    return claim.collections.every((key) => books.includes(key))
      && claim.narrators.every((name) => companions.some((c) => textNamesNarrator(c, name)));
  };
  // A credit span of the unit that names nothing but proved collections -- C6: or proved narrators ("rawahu
  // Anas ibn Malik"); claimOnlyNames requires one name at least -- is handed to the lock as proved, beside
  // the matn it credits; the lock then keeps it as it keeps a credit a page carries.
  const provedSpan = (span, claim) => span.kind === 'attribution' && claimOnlyNames(span.phrase, claim);

  // ITEM 35 J2 (R12 (a)): a question that names the school no longer opens the hold -- 'deny' never reaches this releaser, and a
  // 'sunni_ruling' turn is answered from the Sunni scholars with no word about the school (api/ask.js).
  async function check(body, askedFirst = false, partName = false, readersOwn = false, partQuestion = '', headed = false) {
    const refs = collectCited(body);
    // ORDER A2 item 1 (after the second helper, D1.2): a part's NAME is read as an UNCITED line whatever the writer put after it.
    // What is printed is the plan's title, bare: a citation on the writer's line proves nothing of it.
    // Only references bound before hadith proof may license a word-test objection.
    const boundRows = partName ? [] : refs.map((ref) => byRef.get(ref)).filter(Boolean);
    let cited = boundRows;
    diagnostic?.note('citations', { phrase: body, searched: refs, found: cited.map((r) => r.ref) });
    let value = dropOrphanRefNumbers(stripCitations(body));
    value = stripReaderTags(stripModelCards(value)).trim();
    if (diagnostic ? diagnostic.test('empty-text', (!value), 'empty', null) : (!value)) return { ok: false, reason: 'empty' };
    if (diagnostic ? diagnostic.test('tool-announcement', (isToolAnnouncement(value)), 'tool_announcement', { phrase: value, searched: 'unit text', found: null, foundReason: 'structural predicate' }) : (isToolAnnouncement(value))) return { ok: false, reason: 'tool_announcement' };
    // ITEM 35 J (brain35-5e, 2026-11-09; the owner: «أكيد مايجيب طاري الجعفري بالمره»): a unit that names the Ja'fari school by one of
    // the banned words (lib/free-brain/instructions.js namesBannedSchool), in a turn whose question names it not, is held before the
    // support tests; it counts in unitsHeld and its dependents follow it by today's rules.
    if (diagnostic ? diagnostic.test('banned-school', (namesBannedSchool(value)), 'banned_school', { phrase: value, searched: 'unit text', found: null, foundReason: 'see predicate result' }) : (namesBannedSchool(value))) return { ok: false, reason: 'banned_school' };
    if (diagnostic ? diagnostic.test('removed-person', (removedPerson && sentenceNamesRemovedPerson(value, removedPerson)), 'removed_person', { phrase: removedPerson, searched: 'unit text', found: null, foundReason: 'see predicate result' }) : (removedPerson && sentenceNamesRemovedPerson(value, removedPerson))) {
      return { ok: false, reason: 'removed_person' };
    }
    // CC45 N3: a unit that names the asked scholar on a turn where no kept row is his (the note stands where `namesAbsent` is written)
    if (absentForms.length && !partName && !partQuestion) {
      const named = namesAbsent(value);
      if (diagnostic ? diagnostic.test('named-absent', named, 'unsupported_attribution', { phrase: 'the asked scholar', searched: 'unit text', found: null, foundReason: 'structural predicate' }) : named) { namedHeld += 1; return { ok: false, reason: 'unsupported_attribution' }; }
    }
    // CC32 N1: a part's own question in its heading (handle, `ownLine`) is read by the rules above -- an empty line, and WHO may not be named -- and by
    // no rule below: it states nothing and cites nothing. What goes out is the server's own line.
    if (partQuestion) return { ok: true, text: partQuestion, cited: [], proved: false, provedAsked: false };

    // SPEED FIX 3, C4: the hadith proofs come first. (a) a kept row carries it -- released on that row as
    // its citation, cited or not; else (b) the takhrij proves it -- released with the takhrij's
    // parenthetical, as today. What neither proves goes on below exactly as before, under today's reasons.
    const suggestions = shortSuggestions(body);
    const ownMatns = findTargets(value).targets.map((target) => target.matn);
    // C7: a unit that opens "this hadith" while the answer awaits its first proof means the asked hadith.
    // (CC40 H2: the asked words stand for "this hadith" only where they are a hadith's -- `askedRef` is '' where the turn found them the reader's subject)
    const askedRef = askedSubject === true ? '' : askedMatn;
    const referent = askedFirst && askedRef ? [askedRef] : (lastMatns.length ? lastMatns : (askedRef ? [askedRef] : []));
    if (ownMatns.length) lastMatns = ownMatns;
    const claim = hadithClaimOf(value, ownMatns, referent);
    let proof = null;
    let pass;
    if (claim) {
      const row = rowProving(claim, cited);
      diagnostic?.note('hadith-row-proof', { phrase: claim, searched: [...cited, ...rows.filter((r) => !cited.includes(r))].map((r) => r.ref), found: !!row, matchedRef: row?.ref ?? null });
      if (row) {
        proof = 'row';
        cited = [row, ...cited.filter((other) => other !== row)];
      } else if (takhrij) {
        const lookupText = claim.own ? value : claim.matns.map((matn) => PROPHET_SAID + '\u00ab' + matn + '\u00bb.').join('\n');
        const got = await lookup(lookupText);
        if (claim.own) pass = got;
        if (takhrijProves(claim, got)) proof = 'takhrij';
      }
    }
    const waived = (note) => proof !== null && claimOnlyNames(String(note.claimedAuthority || ''), claim);

    // SPEED W6A A1 (owner, 28 Sep): a school's own book names its school by «عندنا». Besides a cited row that writes the
    // school's name (today's test, below), a school the unit names is licensed by a row the unit cites whose book the
    // catalogue tags with that school and whose author states it in his own voice for his school, not in a report of
    // another's view (lib/madhhab-books.js). A row never licenses a school other than its own tag; an untagged book
    // licenses none. Cited rows only, as today's test: MEASURED (W6A, 134 questions) with the uncited candidates searched
    // too, 32 probe units were licensed by another school's row that shared one word -- «وعند الشافعية فيجوز أن يعطي …
    // القيمة» by al-Majmu' 5:430 («لا يجوز عندنا إخراج القيمة») -- a false attribution; with cited rows, none.
    const schoolAbsence = statesSchoolAbsence(value);
    const ownSchools = new Set();
    {
      const foldedUnit = canonicalSchools(normalizeArabic(value));
      for (const key of schoolKeysIn(foldedUnit)) {
        if (cited.some((row) => licensesOwnSchool(foldedUnit, key, row, pinnedTextOf(row), SCHOOL_KEYS))) ownSchools.add(key);
      }
    }

    // A lead-in and the quote it introduces are judged as ONE sentence: the reviewer splits on line
    // breaks, and a lone line ending in a colon asserts nothing, so the credit would never be seen.
    const reviewText = value.replace(/([:\uff1a])[ \t]*\n[ \t]*/gu, '$1 ');
    let review;
    try {
      // ITEM A-5 (brain35, 2026-11-06; DIAG 35.6 (2)): the stored fatwa shown above is prior text for the self-contradiction check
      review = reviewAnswer({ text: reviewText, evidence: cited.map((row) => evidenceOf(row, refs)), domain: 'fiqh', mode, question, priorText: [aboveText, text].filter(Boolean).join('\n'),
        priorGradeText: [aboveText, leadLine, text].filter(Boolean).join('\n'), ...(twoViews === true ? { views: { graderOf, twoGraders, twoReports, withoutSupposition } } : {}), ...(alName === true ? { alName: true } : {}) });
    } catch {
      diagnostic?.test('reviewer-call', true, 'review_failed');
      return { ok: false, reason: 'review_failed' };
    }
    diagnostic?.test('reviewer-call', false, 'review_failed');
    for (const finding of review.verdict.selfContradiction.observed || []) {
      diagnostic?.note('self-contradiction', { phrase: finding, found: finding.detected, reason: finding.reason || 'distinct views' });
    }
    if (diagnostic ? diagnostic.test('self-contradiction', (review.verdict.selfContradiction.detected), 'self_contradiction', { phrase: review.verdict.selfContradiction, searched: 'unit and prior released text', found: review.verdict.selfContradiction.detected }) : (review.verdict.selfContradiction.detected)) return { ok: false, reason: 'self_contradiction' };
    if (diagnostic ? diagnostic.test('grade-consistency', (review.verdict.gradeConsistency.detected), 'grade_conflict', { phrase: review.verdict.gradeConsistency, searched: 'unit, direct answer, lead and prior released text', found: review.verdict.gradeConsistency.detected }) : (review.verdict.gradeConsistency.detected)) return { ok: false, reason: 'grade_conflict' };
    if (diagnostic ? diagnostic.test('answer-gender', (review.verdict.sentenceIntegrity.findings.some((finding) => finding.rule === 'answer-gender-mismatch')), 'answer_gender_mismatch', { phrase: review.verdict.sentenceIntegrity.findings, searched: 'unit and question', found: null, foundReason: 'see findings' }) : (review.verdict.sentenceIntegrity.findings.some((finding) => finding.rule === 'answer-gender-mismatch'))) {
      return { ok: false, reason: 'answer_gender_mismatch' };
    }
    if (diagnostic ? diagnostic.test('sentence-integrity', (review.verdict.sentenceIntegrity.detected), 'incomplete_sentence', { phrase: review.verdict.sentenceIntegrity.findings, searched: 'unit text', found: review.verdict.sentenceIntegrity.detected }) : (review.verdict.sentenceIntegrity.detected)) return { ok: false, reason: 'incomplete_sentence' };
    diagnostic?.note('reviewer', { annotations: review.annotations, verdict: review.verdict, searched: cited.map((r) => r.ref) });
    const folded = normalizeArabic(value);
    const pinnedFolded = cited.map((row) => normalizeArabic(pinnedTextOf(row)));
    // TODAY'S TEST HAS NO RUNG FOR A GROUP. attributedEvidenceFor (lib/output-reviewer.js:2816-2843)
    // keeps a credit only when the evidence's scholar IS the claimed person (or the book's author), so a
    // school, the majority or consensus can never pass it, even when the cited row says exactly that.
    // For a GROUP claim the support test is the cited rows' own words: every school / consensus word in
    // the claim must stand in a cited row's pinned text. A person's credit gets today's test unchanged.
    // SPEED FIX 1, R4(a): the families of GROUP_FAMILIES (the scholars, the majority, the four imams,
    // the salaf, the Companions) are group claims too; a family is supported when a cited row's pinned
    // text names any member of it.
    const familySupported = (family) => pinnedFolded.some((t, i) => {
      const found = family.support.some((re) => re.test(t));
      diagnostic?.note('group-evidence', { phrase: family.claim.map((re) => folded.match(re)?.[0]).filter(Boolean),
        searched: [cited[i].ref], found });
      return found;
    });
    const groupKeys = [...SCHOOL_KEYS, ...CONSENSUS_KEYS];
    const groupSupported = (claimed) => {
      const foldedClaim = normalizeArabic(claimed);
      // ITEM Z3 (125 b) -- 2026-10-15 brain-line: the imams in an attribution are school keys too.
      const keys = [...new Set([...foldedKeysIn(foldedClaim, groupKeys), ...schoolKeysIn(foldedClaim)])];
      const families = groupFamiliesIn(foldedClaim);
      if (!keys.length && !families.length) return false;
      return families.every(familySupported) && keys.every((key) => ownSchools.has(key) || pinnedFolded.some((t) => (CONSENSUS_KEYS.includes(key)
        ? foldedKeysIn(t, CONSENSUS_KEYS).length > 0 : schoolOfKey(key) ? namesSchool(t, schoolOfKey(key)) : t.includes(key))));
    };
    let attributionObserved = false;
    // CC55 U1: the one man this sentence names is the sayer of every row it cites, and he ruled there what it says he ruled (lib/cc55-own.js)
    const hisRuling = (note, his) => ownRuling === true && !schoolAbsence && !!note.claimedAuthority && his.length > 0 && his.every((row) => { const him = sayerOfRow(row); return !!him && namedIn(him, String(note.claimedAuthority)); })
      && his.every(hisOwnPage) && menKnownIn(note.input).length <= 1 && ((his.every((row) => matterStands(row, stripCitations(String(note.input || '')), wordsOfName(sayerOfRow(row))) && !blamedNotForbade(row, stripCitations(String(note.input || '')), wordsOfName(sayerOfRow(row)))) && ruledThis(his, stripCitations(String(note.input || '')), sayerOfRow(his[0]))) || (namesHimAlone(note, his) && ruledAlike(his, stripCitations(String(note.input || '')), wordsOfName(sayerOfRow(his[0])))));
    const namesHimAlone = (note, his) => { const own = wordsOfName(sayerOfRow(his[0])); return his.every((row) => sayerOfRow(row) === sayerOfRow(his[0])) && normalizeArabic(String(note.claimedAuthority)).split(' ').every((word) => word.length < 3 || own.has(word) || own.has(word.replace(/^[\u0648\u0628\u0644]/u, '')) || TITLE_WORD.test(word)); };
    // CC51 B: the books a sentence credits, each asked of the rows it cites; and is the credit the reviewer read the credit of such a book («the book», «the man in the book»)?
    const bookCarried = (book, sentence) => bookByRow === true && boundRows.some((row) => rowCarriesBook(row, book, sentence, pinnedTextOf(row), sentenceSupportedByText));
    const creditIsBook = (note) => {
      if (bookByRow !== true || !note.claimedAuthority) return false;
      const claimed = normalizeArabic(note.claimedAuthority); const books = attributedBooks(note.input); if (catalogueCreditIndex().titles.has(claimed) && !books.includes(claimed)) books.push(claimed);
      return books.some((book) => claimed === book || claimed.endsWith(' \u0641\u064a ' + book)) && books.every((book) => bookCarried(book, note.input));
    };
    for (const note of review.annotations) {
      diagnostic?.note('reviewer-annotation', { phrase: note.claimedAuthority || note.input, searched: cited.map((r) => r.ref), action: note.action, found: note.action === 'kept-sourced-attribution' ? true : HOLD_ACTIONS.has(note.action) ? false : null, annotation: note });
      // The reviewer can tag an explanation without filling claimedAuthority.
      // Its existing book-attribution grammar still identifies a credit in that note.
      if (!suggestions && note.action === 'tagged-fiqh-understanding' && !note.claimedAuthority
        && boundRows.some((row) => row.kind === 'lib_book' || row.kind === 'encyclopedia')) {
        const missing = attributedBooks(note.input).find((book) => unboundCatalogueCredit(book, boundRows) && !bookCarried(book, note.input));
        if (missing) {
          diagnostic?.test('reviewer-attribution', true, 'unsupported_attribution', { phrase: missing, searched: boundRows.map((row) => row.ref), found: false, annotation: note });
          return { ok: false, reason: 'unsupported_attribution' };
        }
      }
      if (suggestions || !HOLD_ACTIONS.has(note.action)) continue;
      if (note.claimedAuthority && groupSupported(String(note.claimedAuthority))) continue;
      // CC55 R2: what was read as a name is none ("to the customer"): the men the sentence does name are each asked of its rows, and none is left out
      if (rulingKept === true && !schoolAbsence && note.claimedAuthority && boundRows.length && namesNobody(note.claimedAuthority) && menKnownIn(note.input).every((man) => boundRows.some((row) => namedIn(man, sayerOfRow(row) || '') || namedIn(man, pinnedTextOf(row))))) { attributionObserved = true; continue; }
      // CC57 BA: what was read as a name is how he said it ("briefly") or what he held ("bi-wujubiha"), and it stands right after the verb of the man named right before it, who is the sayer of a row this unit cites. MEASURED
      // (CC57-evidence/B-MEASURE.md): the same sentence with the adverb left out goes out. It is judged as the seat above judges "to the customer": every man the sentence names is asked of its rows, and his own row carries the sentence by the review's own test of support -- what the same sentence without the adverb is asked.
      if (notAName === true && !schoolAbsence && note.claimedAuthority && boundRows.length && notAMan(note.claimedAuthority) && menKnownIn(note.input).length > 0
        && afterHisVerb(note.input, note.claimedAuthority, (words) => boundRows.some((row) => { const him = sayerOfRow(row); return !!him && namedIn(him, words) && sentenceSupportedByText(stripCitations(note.input), pinnedTextOf(row)); }))
        && menKnownIn(note.input).every((man) => boundRows.some((row) => namedIn(man, sayerOfRow(row) || '') || namedIn(man, pinnedTextOf(row))))) { attributionObserved = true; continue; }
      // C4: a credit naming nothing but what the proof proved is not held for want of a scholar's row.
      if (waived(note)) continue;
      if (hisRuling(note, boundRows)) { diagnostic?.note('reviewer-attribution', { phrase: note.claimedAuthority, searched: boundRows.map((row) => row.ref), found: true, ownRuling: true }); attributionObserved = true; continue; } // CC55 U1
      const detail = { phrase: note.claimedAuthority || note.input, searched: cited.map((r) => r.ref), found: false, annotation: note };
      const licensedBy = boundRows.filter((row) => row.kind === 'lib_book' || row.kind === 'encyclopedia');
      if (!schoolAbsence && creditIsBook(note)) { diagnostic?.note('reviewer-attribution', { ...detail, byRow: true }); attributionObserved = true; continue; } // CC51 B
      if (!schoolAbsence && licensedBy.length && !unboundCatalogueCredit(note.claimedAuthority, boundRows, note.input)) {
        diagnostic?.note('reviewer-attribution', { ...detail, licensedBy: licensedBy.map((row) => row.ref) });
        attributionObserved = true;
        continue;
      }
      // CC52 M: a man the scholar's own answer tells of, in the words it gives him (lib/cc52-told.js; the fatwa's own man is the review's, above)
      const teller = secondMan === true && !schoolAbsence && note.claimedAuthority ? boundRows.find((row) => { const own = sayerOfRow(row) || ''; return row.kind === 'fatwa' && !(own && namedIn(own, String(note.claimedAuthority))) && tellsOfHim(row, String(note.claimedAuthority), note.input, own); }) : null;
      if (teller) { diagnostic?.note('reviewer-attribution', { ...detail, toldBy: teller.ref }); attributionObserved = true; continue; }
      if (headed === true && headsWait === true && !cited.length) { attributionObserved = true; continue; } // CC56 K4: a label with no mark, read against its section: whom it names is asked of the unit under it
      diagnostic?.test('reviewer-attribution', true, 'unsupported_attribution', detail);
      return { ok: false, reason: 'unsupported_attribution' };
    }
    if (!attributionObserved) diagnostic?.test('reviewer-attribution', false, 'unsupported_attribution', { phrase: review.annotations.map((n) => n.claimedAuthority).filter(Boolean), searched: cited.map((r) => r.ref), found: true });
    // CC50 K, THE OTHER SIDE: EACH MAN'S WORDS ARE READ AGAINST HIS OWN PAGE. MEASURED (K-MEASURE.txt): three men in one sentence, the third told the opposite of what his page says -- the sentence went out, though
    // his clause by itself is held: the review above reads the whole sentence with the rows of all of them. The same stretches are read by the same review, each with the rows its own mark names, and where that review
    // does not keep a credit to the very man whose page the stretch cites, the sentence is held by the reason of before. (A third man whose word the page reports is not read here: his page is not cited. Nor is a stretch that cites a book: a book's credit is licensed above.) On 308 saved replies it holds none.
    if (stretchesOn && !suggestions) for (const one of markedStretches(body, value)) {
      const mine = boundRows.filter((row) => one.refs.includes(row.ref)); if (!mine.length) continue;
      const said = stripReaderTags(stripModelCards(one.text)).replace(/^[^\p{L}\p{N}\u00ab"(]+/u, '').trim(); if (!said) continue;
      let read; try { read = reviewAnswer({ text: said + '.', evidence: mine.map((row) => evidenceOf(row, refs)), domain: 'fiqh', mode, question, priorText: '', priorGradeText: '', ...(alName === true ? { alName: true } : {}) }); } catch { continue; }
      if (mine.some((row) => row.kind !== 'fatwa')) continue; // (a book's page is licensed by the catalogue, above)
      const turned = read.annotations.find((note) => HOLD_ACTIONS.has(note.action) && note.claimedAuthority && mine.some((row) => { const him = sayerOfRow(row); return !!him && namedIn(him, String(note.claimedAuthority)); }) && !groupSupported(String(note.claimedAuthority)) && !waived(note) && !hisRuling(note, mine));
      if (turned) { diagnostic?.test('reviewer-attribution', true, 'unsupported_attribution', { phrase: turned.claimedAuthority, searched: mine.map((row) => row.ref), found: false, annotation: turned }); return { ok: false, reason: 'unsupported_attribution' }; }
    }
    // CC51 S (2026-12-28): A MAN'S WORDS ARE HIS ANSWER, NOT THE QUESTION PUT TO HIM. MEASURED (CC51-evidence/S-MEASURE.txt): the reviews above read a fatwa's question and its answer as one text, so a saying turned to
    // its opposite went out under his name on the asker's own word. Where the unit -- or, in a sentence of several marks, the stretch his mark closes -- names the man of a fatwa it cites, or the author of a page, one of his rows there must
    // not have ruled the other way (lib/cc51-ruled.js: only where his own words state one side, on the sentence's matter). What it holds is held by the reason of before.
    if (ownAnswer === true && !suggestions && boundRows.length) {
      const stretches = markedStretches(body, value);
      for (const one of stretches.length ? stretches : [{ text: value, refs }]) {
        const said = stripReaderTags(stripModelCards(one.text)); const men = new Map();
        for (const row of boundRows) if ((row.kind === 'fatwa' || row.kind === 'lib_book') && one.refs.includes(row.ref)) { const him = sayerOfRow(row); if (him && namedIn(him, said)) men.set(him, [...(men.get(him) || []), row]); }
        for (const [him, his] of men) if (his.every((row) => answerRefuses(row, said))) {
          diagnostic?.test('reviewer-attribution', true, 'unsupported_attribution', { phrase: him, searched: his.map((row) => row.ref), found: false, turned: true });
          return { ok: false, reason: 'unsupported_attribution' };
        }
      }
    }
    // CC55 U1, THE OTHER SIDE: A RULING TURNED ROUND DOES NOT GO OUT UNDER HIS NAME. MEASURED (CC55-evidence/U1-MEASURE.md): of thirty rulings turned by hand, each said in ten forms with his name, 162 of 300 went out: the review of a credit reads the
    // words and not the way they rule. Held where the sentence names the man of every fatwa it cites, tells of nobody else, and each of his answers rules the other way on that very matter and nowhere so. On 308 saved replies it holds none.
    if (ownRuling === true && !suggestions && boundRows.length && boundRows.every((row) => row.kind === 'fatwa')) {
      const stretches = markedStretches(body, value);
      for (const one of stretches.length ? stretches : [{ text: value, refs }]) {
        const mine = boundRows.filter((row) => one.refs.includes(row.ref)); const said = stripReaderTags(stripModelCards(one.text)); const him = mine.length ? sayerOfRow(mine[0]) : '';
        if (!him || !namedIn(him, said) || !mine.every((row) => sayerOfRow(row) === him) || schoolsNamed(said).size || menKnownIn(said).length > 1) continue; const own = wordsOfName(him);
        if (sentencesOf(said).some((part) => !tellsOfAnother(part, own) && mine.every((row) => ruledBeside(row, part, own) === 'opposite' && !nearlyItsWords(part, row, pinnedTextOf)))) { diagnostic?.test('reviewer-attribution', true, 'unsupported_attribution', { phrase: him, searched: mine.map((row) => row.ref), found: false, turned: true }); return { ok: false, reason: 'unsupported_attribution' }; }
      }
    }
    // CC55 T7: THE PAGE SAYS THE OPPOSITE (lib/cc55-opposite.js). The checks here ask whether the page has the sentence's words and names its school; none asks whether it says so there. Stretch by stretch, each with the pages its own mark names; what it
    // holds is held by the reason of a credit no page supports, so what saves such a sentence today (the credit left out, and the rest judged by itself) is tried on it as on any other.
    if (oppositeHeld === true && !suggestions && boundRows.length) {
      const stretches = markedStretches(body, value);
      for (const one of stretches.length ? stretches : [{ text: value, refs }]) {
        const mine = boundRows.filter((row) => one.refs.includes(row.ref)); const said = stripReaderTags(stripModelCards(one.text));
        const found = saysOpposite(said, mine, { textOf: pinnedTextOf, carries: (row, words) => sentenceSupportedByText(stripCitations(words), pinnedTextOf(row)), schoolsNamed, schoolOfRow, saidUnder: schoolsAround });
        if (found) { diagnostic?.test('reviewer-attribution', true, 'unsupported_attribution', { phrase: found.turned || found.school, searched: mine.map((row) => row.ref), found: false, opposite: true }); return { ok: false, reason: 'unsupported_attribution' }; }
      }
    }
    const actions = review.verdict.sentences.map((sentence) => sentence.action);
    const consensus = suggestions ? [] : foldedKeysIn(rulingKept === true ? withoutBodies(folded, []) : folded, CONSENSUS_KEYS);
    // CC52 N: «with Ahmad and Ibn Majah» on a page of hadith is his Musnad and no school (lib/cc52-names.js)
    const asBooks = () => { const stretches = []; let from = 0; const raw = String(body || ''); for (const run of raw.matchAll(MARK_RUNS_RE)) { const named = new Set(collectCited(run[0])); stretches.push({ text: raw.slice(from, run.index), rows: boundRows.filter((row) => named.has(row.ref)) }); from = run.index + run[0].length; } stretches.push({ text: raw.slice(from), rows: [] }); return withoutBooksOfImams(stretches, pinnedTextOf, statesRuling); };
    const schools = suggestions ? [] : bareNames === true ? schoolKeysIn(folded).filter((key) => schoolKeysIn(asBooks()).includes(key)) : schoolKeysIn(folded);
    const prophet = frameNamesProphet(value);
    // FIX 48 item 5: a Prophetic saying written with no quotation marks is read by the pass too (lib/takhrij.js, options.unquoted), so the unit's
    // closing lookup is asked for it as for a quoted matn. Only the QUOTED matns below can hold the unit (unsupported_matn): the library must carry
    // the unquoted words themselves, or nothing is written and nothing is held.
    const quotesMatn = ownMatns.length > 0 || findTargets(value, { unquoted: true }).targets.some((target) => target.unquoted === true);
    const groups = groupFamiliesIn(rulingKept === true ? withoutBodies(folded, cited.map((row) => normalizeArabic([row.bookTitle, row.title, row.publisher, row.author].filter(Boolean).join(' ')))) : folded); // (CC55 R2: a council's name is no group)
    // C4: on a proved unit, the Prophet, its matn and the credits naming only what was proved need no
    // other citation; any other attribution in it still does.
    const grading = bareGradeSpans(value).length > 0 || carriesGeneralSpeakerGrade(value)
      || takhrijSpans(value).some((span) => proof === null || !provedSpan(span, claim));
    // C6: a hadith claim (hadithClaimOf) that no proof carried attributes, even where the reviewer and the credit
    // spans do not read it ("rawa hadha al-hadith al-Bukhari ..."): uncited, it is held as today's uncited attribution.
    // ORDER A2 item 1 (the fourth form): the naming of a school or a group is not a credit in ONE line only -- the reader's own
    // question, which the server itself puts in the place of a part's name (`readersOwn`: the caller built the line from the
    // reader's text). A part's name as the model wrote it is read like any uncited line. Every other reading of an
    // attribution stands for the reader's question as for any unit: a verb of saying, a matn, a grade, a consensus.
    const namedByReader = suggestions || (partName && readersOwn) || headed === true; // (CC51 H: `headed` -- a heading that is read against its section, whom it names and what it states: headingTold)
    const attributes = !suggestions && headed !== true && ((proof === null
      ? actions.some((action) => ATTRIBUTING_ACTIONS.has(action)) || prophet || quotesMatn || claim !== null
      : review.annotations.some((note) => ATTRIBUTING_ACTIONS.has(note.action) && !waived(note)))
      || consensus.length > 0 || (!namedByReader && (schools.length > 0 || groups.length > 0)) || grading || (partName && nameReportsSpeech(folded)));
    // CC56 K5b (2026-12-31): ON A ONE-RULING TURN THE DISAGREEMENT ALONE IS NOT TOLD. The owner: the brief setting takes one saying and never shows the disagreement. MEASURED (CC56-evidence/K5-MEASURE.md): of 200 made
    // paragraphs of that kind 61 went out, wherever the man's own page speaks of the scholars; the rest were held already as a group no row tells of -- so this hold carries that reason. A unit that may hold HIS ruling
    // (a word that prefers a saying, a view told of somebody, a man's name, a clause of its own) is never held here: lib/cc56-dispute.js. A heading, a card, the suggestions and a part's name: as before.
    const disputeOnly = disputeHeld === true && !suggestions && headed !== true && !partName && !isHeadingUnit(value) && !isPlainTitleUnit(value)
      && disputeAlone(value, { rules: (text) => statesRuling(normalizeArabic(text)), names: (text) => menKnownIn(text).length > 0 || (Array.isArray(hisNames) && hisNames.some((him) => him && namedIn(him.name, text))) });
    if (diagnostic ? diagnostic.test('dispute-alone', disputeOnly, 'unsupported_group', { phrase: value, searched: 'unit text', found: null, foundReason: 'structural predicate' }) : disputeOnly) return { ok: false, reason: 'unsupported_group' };
    if (diagnostic ? diagnostic.test('uncited-attribution', (attributes && !cited.length), 'uncited_attribution', { phrase: value, searched: cited.map((r) => r.ref) }) : (attributes && !cited.length)) return { ok: false, reason: 'uncited_attribution' };
    // ITEM C2 (axis row 4) -- 2026-10-15 brain-line: a source line the writer wrote itself («المصدر: …») with no
    // cited row names a source nothing in this answer carries: held as the uncited attribution it is.
    if (diagnostic ? diagnostic.test('uncited-source-line', (!cited.length && MODEL_SOURCE_LINE_RE.test(value)), 'uncited_attribution', { phrase: value, searched: cited.map((r) => r.ref) }) : (!cited.length && MODEL_SOURCE_LINE_RE.test(value))) return { ok: false, reason: 'uncited_attribution' };
    // ITEM C5 (125 a; axis row 10) -- 2026-10-15 brain-line: a unit that attributes to a book that none of the answer's
    // rows carries is held (measured: «جاء في المجموع للنووي…» on an encyclopedia row alone was released). Reason
    // unsupported_attribution -- a new reason name would add a telemetry field outside the text guard's list.
    const strayBooks = unretrievedBooks(value, rows).filter((book) => !bookCarried(book, value)); // (CC51 B)
    if (!suggestions && (diagnostic ? diagnostic.books(strayBooks, rows) : strayBooks).length) return { ok: false, reason: 'unsupported_attribution' };
    // ORDER A2 item 1: a part's NAME is read for a ruling on every runtime and whatever the switch says, and by its own words too
    const rulingStated = !suggestions && headed !== true && (partName ? nameStatesRuling(folded) : holdUncitedRulings && statesRuling(folded));
    if (diagnostic ? diagnostic.test('uncited-ruling', (rulingStated && !cited.length), 'uncited_ruling', { phrase: value, searched: cited.map((r) => r.ref) }) : (rulingStated && !cited.length)) return { ok: false, reason: 'uncited_ruling' };
    const untoldGroup = !namedByReader && !groups.every(familySupported);
    // CC52 N: the group is only the title of what follows, or of whom the narrator is; what follows must then be carried (asked below, where the schools are)
    const titled = bareNames === true && untoldGroup ? groups.filter((family) => !familySupported(family)).every((family) => { const lead = leadOf(value); const man = narratorNamed(value); return (lead && family.claim.some((re) => re.test(normalizeArabic(lead.lead))) && !family.claim.some((re) => re.test(normalizeArabic(lead.rest))) && titleOnly(lead.lead, statesRuling)) || (!!man && cited.some((row) => tells(pinnedTextOf(row), man))); }) : false;
    if (diagnostic ? diagnostic.test('unsupported-group', (untoldGroup && !titled), 'unsupported_group', { phrase: groups.flatMap((family) => family.claim.map((re) => folded.match(re)?.[0]).filter(Boolean)), searched: cited.map((r) => r.ref) }) : (untoldGroup && !titled)) return { ok: false, reason: 'unsupported_group' };
    if (diagnostic ? diagnostic.test('consensus', (consensus.length && !pinnedFolded.some((t) => foldedKeysIn(t, CONSENSUS_KEYS).length)), 'unsupported_consensus', { phrase: consensus, searched: cited.map((r) => r.ref) }) : (consensus.length && !pinnedFolded.some((t) => foldedKeysIn(t, CONSENSUS_KEYS).length))) {
      return { ok: false, reason: 'unsupported_consensus' };
    }
    // ITEM Z3 (125 b) -- 2026-10-15 brain-line: A SCHOOL IS RELEASED ON ITS OWN BOOK, OR ON A ROW THAT NAMES IT AND SUPPORTS THE
    // SENTENCE. MEASURED: any cited row that wrote the school's name released the unit, whatever the row said of it. Now a
    // school the unit names stands on a cited row of its own book (licensesOwnSchool, above), or on a cited row that names
    // the school, carries the sentence (the reviewer's own support test, sentenceSupportedByText) and agrees with it on
    // negation (one way: sameStanceOnSchool); the majority keeps today's rule (its name in a cited row). A unit that says no
    // text of a school was found («لم أقف على نص لمذهب المالكية …») attributes nothing to it: today's name test. The 3.4b
    // choice rule keeps its place before this one, so its reason is unchanged.
    // COMPREHENSIVE 3.4b: "...and X chose it" after a list of schools stands only where a cited row puts X in the same view.
    if (schools.length >= 2 && choiceMisplaced(canonicalSchools(folded), schools, pinnedFolded, ownSchools)) {
      diagnostic?.test('school-choice', true, 'unsupported_attribution', { phrase: choiceNames(canonicalSchools(folded), schools), searched: cited.map((r) => r.ref), found: false });
      return { ok: false, reason: 'unsupported_attribution' };
    }
    diagnostic?.test('school-choice', false, 'unsupported_attribution', { phrase: schools.length >= 2 ? choiceNames(canonicalSchools(folded), schools) : [], searched: cited.map((r) => r.ref) });
    const unitPlain = value.replace(/\[\[[^\]]*\]\]/gu, ' ');
    const saysNotFound = WRITER_NOT_FOUND.test(unitPlain.replace(/[ً-ْ]/gu, ''));
    const schoolSupportResult = (key) => {
      const school = schoolOfKey(key);
      if (!school) return ownSchools.has(key) || pinnedFolded.some((t) => t.includes(key));
      if ([...ownSchools].some((k) => schoolOfKey(k) === school)) return true;
      if (saysNotFound) return pinnedFolded.some((t) => t.includes(key));
      return cited.some((row, i) => (namesSchool(pinnedFolded[i], school, folded) || (rulingKept === true && namesImamsSchool(pinnedFolded[i], school, folded))) && sentenceSupportedByText(unitPlain, pinnedTextOf(row)) // ITEM 35-D3 D6 (ii) (brain35-3 X8)
        && sameStanceOnSchool(canonicalSchools(folded), school, pinnedFolded[i], pinnedTextOf(row), folded, rulingKept === true && !inAnotherPlace(folded))); // brain35-4 Y3: the raw row for the sentence window, the raw unit for the imam reading
    };
    const schoolSupported = diagnostic ? (key) => {
      const found = schoolSupportResult(key);
      diagnostic?.note('school-evidence', { phrase: key, searched: cited.map((r) => r.ref), found, ownSchools: [...ownSchools] });
      return found;
    } : schoolSupportResult;
    // CC52 N: the title stands where every school named after it is carried by a cited page, or, where it names none, the man whose page it cites
    if (titled && !narratorNamed(value)) {
      const { rest } = leadOf(value); const told = schoolKeysIn(normalizeArabic(rest)); const same = boundRows.filter((row) => toldTheSame(rest, pinnedTextOf(row)));
      const underIt = (key) => same.some((row) => !!schoolOfKey(key) && ((row.kind === 'lib_book' && schoolOfRow(row) === schoolOfKey(key)) || saidUnderSchool(rest, row, [schoolOfKey(key)]))); // (a book of that very school does not say «with us, the Hanafis»)
      if (!(told.length ? told.every(underIt) : same.some((row) => { const him = sayerOfRow(row); return !!him && namedIn(him, rest); }))) { diagnostic?.test('unsupported-group', true, 'unsupported_group', { phrase: rest, searched: cited.map((r) => r.ref), title: true }); return { ok: false, reason: 'unsupported_group' }; }
    }
    const unsupportedSchools = namedByReader ? [] : schools.filter((key) => !schoolSupported(key));
    const schoolDetail = { phrase: schools, searched: cited.map((row) => row.ref), ownSchools: [...ownSchools] };
    const licensedSchool = (key, row) => schoolOfKey(key) && (row.kind === 'encyclopedia'
      || (row.kind === 'lib_book' && (comparativeBook(row) || schoolOfRow(row) === schoolOfKey(key))));
    if (!schoolAbsence && unsupportedSchools.length && unsupportedSchools.every((key) => boundRows.some((row) => licensedSchool(key, row)))) {
      diagnostic?.note('school-support', { ...schoolDetail, found: false, licensedBy: boundRows
        .filter((row) => unsupportedSchools.some((key) => licensedSchool(key, row))).map((row) => row.ref) });
    } else {
      diagnostic?.test('school-support', unsupportedSchools.length > 0, 'unsupported_school', schoolDetail);
      if (unsupportedSchools.length) return { ok: false, reason: 'unsupported_school' };
    }

    let sourcedMatns = [];
    if (takhrij && quotesMatn) {
      // C4: the lookup (b) already made on this very text is the unit's one lookup, not a second.
      if (pass === undefined) pass = await lookup(value);
      if (pass && typeof pass.text === 'string' && pass.text.trim()) value = pass.text;
      if (pass && Array.isArray(pass.proofs)) proofs.push(...pass.proofs);
      if (pass && Array.isArray(pass.sourced)) sourcedMatns = pass.sourced;
    }
    // A quoted matn is an attribution to the Prophet (or a Companion) whether or not the frame names
    // him: a cited row must carry it, or the takhrij runner must have proved it. SPEED FIX 2, C1: "carry"
    // is rowCarriesMatn, so a row that quotes the matn with other spacing or punctuation carries it.
    if (quotesMatn) {
      for (const target of findTargets(value).targets) {
        const carried = cited.some((row) => rowCarriesMatn(pinnedTextOf(row), target.matn, carriedFoldOf(row)))
          || sourcedMatns.includes(target.matn)
          || (proof !== null && claim.matns.some((matn) => sameCarriedMatn(matn, target.matn)))
          || (matnEnds === true && (namesOwnBook(target.matn, value, cited) || pagesHold(target.matn, cited, rows, pinnedTextOf))); // CC51 X
        if (diagnostic ? diagnostic.test('quoted-matn', (!carried), 'unsupported_matn', { phrase: target.matn, searched: cited.map((r) => r.ref), found: carried, sourcedMatns, proof }) : (!carried)) return { ok: false, reason: 'unsupported_matn' };
      }
    }
    // ITEM C2 (axis row 4) -- 2026-10-15 brain-line: THE PROPHETIC FRAME WITH NO QUOTATION MARKS. Measured
    // (side-brain-line-2026-10-15/side/axis-bw2.md 4a-2, 4c-1, 4d-1): «وقد جاء في الحديث أن الصيام جنة…» with no
    // row, and «قال النبي ﷺ: من صام الدهر فلا صام ولا أفطر [[1]]» on a row about voluntary fasting that does not
    // carry it, were released -- the loop above reads only the QUOTED matns. A unit with a Prophetic frame and no
    // quoted matn is held unless a cited row carries what the frame ascribes, by the same carry test
    // (rowCarriesMatn), or the takhrij runner proved it. Reason unsupported_matn: the matn is not carried (a new
    // reason name would add a telemetry field outside the text guard's closed list -- report §8).
    if (proof === null && !findTargets(value).targets.length) {
      const ascribed = propheticAscriptionOf(value);
      if (ascribed !== null) {
        const told = matnEnds === true ? toldWords(stripModelCards(body), propheticAscriptionOf) : []; // CC51 X
        const carried = (ascribed.length > 0
          && (cited.some((row) => rowCarriesMatn(pinnedTextOf(row), ascribed, carriedFoldOf(row)))
            || sourcedMatns.some((matn) => sameCarriedMatn(matn, ascribed))))
          || (told.length > 0 && told.every(({ words, refs: own }) => words.length > 0 && pagesHold(words, own.length ? cited.filter((row) => own.includes(row.ref)) : cited, rows, pinnedTextOf)));
        if (diagnostic ? diagnostic.test('unquoted-matn', (!carried), 'unsupported_matn', { phrase: ascribed, searched: cited.map((r) => r.ref), found: carried, sourcedMatns, proof }) : (!carried)) return { ok: false, reason: 'unsupported_matn' };
      }
    }

    // C4: each credit span that names only what the proof proved goes to the lock as a proved page (the
    // span beside each matn of the claim), for this unit alone.
    const provedPages = proof === null ? [] : takhrijSpans(value).filter((span) => provedSpan(span, claim))
      .flatMap((span) => claim.matns.map((matn) => ({ title: '', passage: value.slice(span.start, span.end) + ' ' + matn })));
    // ITEM A-3 (c) (brain35, 2026-11-06; TIRMIDHI): the asked matn, so a page that enumerates hadiths binds each credit to its item.
    const citedPages = cited.map(pageOf);
    if (rowCredits === true && cited.length && !cutsAChain(value, citedPages)) provedPages.push(...carriedCredits({ body, spansOf: takhrijSpans, rows: cited, textOf: pinnedTextOf, asked: askedMatn, gradeSpansOf: bareGradeSpans })); // CC51 T
    const locked = lockTakhrij(value, [...citedPages, ...proofs, ...provedPages], { askedMatn, citedPages, ...(pageChains === true ? { pageChains: true } : {}) });
    diagnostic?.note('takhrij-lock', { phrase: value, searched: [...cited.map(pageOf), ...proofs, ...provedPages], result: locked });
    if (diagnostic ? diagnostic.test('takhrij-refusal', (locked.outcome === 'REFUSED'), 'takhrij_refused', { phrase: value, searched: cited.map((r) => r.ref) }) : (locked.outcome === 'REFUSED')) return { ok: false, reason: 'takhrij_refused' };
    value = String(locked.text || '').trim();
    if (diagnostic ? diagnostic.test('takhrij-text', (!value), 'takhrij_emptied', null) : (!value)) return { ok: false, reason: 'takhrij_emptied' };
    // ITEM B-2 (a) (brain35, 2026-11-06): the lock removed a credit and left its frame behind.
    if (locked.removed.length && EMPTIED_FRAME_RE.test(value)) {
      const pruned = dropEmptiedFrameSentence(value);
      if (diagnostic ? diagnostic.test('emptied-frame', (!pruned.trim() || onlyFrameWords(pruned)), 'takhrij_emptied_frame', { phrase: value, searched: 'the locked text', found: null, foundReason: 'see predicate result' }) : (!pruned.trim() || onlyFrameWords(pruned))) return { ok: false, reason: 'takhrij_emptied_frame' };
      value = pruned;
    }
    // CC40 H3 (2026-12-26, found by part Z): THE NOT-ESTABLISHED SENTENCE WITHHELD FOR A CREDIT THAT DID NOT STAND IS SAID AFTER ALL. Measured (CC38's grid P2b
    // on c6667ae1): the writer credited a hadith to collections that neither its cited page nor the ladder proves; the turn withheld the sentence because
    // the unit named a collection, the lock above lifted that credit, and the hadith went out bare -- no credit, no sentence. Read AFTER the lock (what
    // stands is what goes out): where the turn says it withheld the sentence for that one reason (`heldHead`) and the unit names no collection any more,
    // the sentence stands above the unit -- once: never where the unit or the reply already holds it.
    const heldHead = pass && typeof pass.heldHead === 'string' ? pass.heldHead : '';
    if (heldHead && !collectionsNamed(value, true).length && !value.includes(heldHead) && !text.includes(heldHead)) value = heldHead + '\n\n' + value;
    const probe = GRADE_CARRIER + value;
    const graded = dropUnsourcedGrades(probe, { followedByCard: cited.length > 0 }).text;
    if (diagnostic ? diagnostic.test('grade-rule', (!graded.startsWith(GRADE_CARRIER)), 'grade_rule_failed', { phrase: value, searched: cited.map((r) => r.ref) }) : (!graded.startsWith(GRADE_CARRIER))) return { ok: false, reason: 'grade_rule_failed' };
    value = graded.slice(GRADE_CARRIER.length).trim();
    if (diagnostic ? diagnostic.test('grade-text', (!value), 'grade_emptied', null) : (!value)) return { ok: false, reason: 'grade_emptied' };
    // CC46 G2: read after the lock and the grade rule -- the grade that stands here is the grade that goes out
    if (ownGradeOnly === true && (value.includes(NO_RULING) || SAHIH_BRACKETS.some((one) => value.includes(one)))) {
      value = withoutNoRuling(value, (matn) => cited.some((row) => rowCarriesMatn(pinnedTextOf(row), matn, carriedFoldOf(row)) && carriesGradeClaim(quotationsAsNoun(pinnedTextOf(row)))));
    }
    // CC40 C1 (2026-12-26): A COLLECTOR BELOW THE TWO SHAYKHS IS NEVER ALONE in the writer's own telling. Read AFTER the lock and the grade rule (what
    // stands beside the name is what will go out), and only in a unit that quotes no hadith and is no proved claim about one -- a retold report: a hadith
    // the unit quotes keeps its named collector (the brackets' rule), and a question about a hadith's source is answered by the name. A unit the cut
    // leaves with nothing to read is the empty unit of the rule below.
    let loneHeld = 0;
    if (loneCollectors === true && proof === null && !ownMatns.length && sourceQuestion !== true) {
      const lone = holdLoneCollectors(value, citedPages);
      if (lone.held > 0) { value = String(lone.text || '').trim(); loneHeld = lone.held; }
    }
    // SPEED PIPES2 fix 14 (item 9): a unit left with nothing but function words is empty. MEASURED (round 7, question 7:
    // "wa-ma." between two sayings): a unit whose content was model-written card markup (removed: the server owns the
    // cards) or only a citation mark keeps its opening particle, and every check above passes it.
    if (diagnostic ? diagnostic.test('function-words', (onlyFunctionWords(value)), 'empty', { phrase: value, searched: cited.map((r) => r.ref) }) : (onlyFunctionWords(value))) return { ok: false, reason: 'empty' };
    value = withoutCardTail(value);

    const words = substanceWords(value);
    if (diagnostic ? diagnostic.test('repeat-released', (words.length >= 6 && foldedReleased.includes(words.join(' '))), 'repeat', { phrase: value, searched: 'prior released text', found: null, foundReason: 'see predicate result' }) : (words.length >= 6 && foldedReleased.includes(words.join(' ')))) return { ok: false, reason: 'repeat' };
    // ITEM r2-5 -- 2026-10-17 brain-line R2: nor a copy of the fatwa shown above the writer.
    if (diagnostic ? diagnostic.test('repeat-direct-fatwa', (copiesAbove(words)), 'repeat', { phrase: value, searched: 'direct fatwa text', found: null, foundReason: 'see predicate result' }) : (copiesAbove(words))) return { ok: false, reason: 'repeat' };
    // ITEM B-1 (brain35, 2026-11-06): nor a retelling of it that opens by pointing at it.
    const retell = SHOWN_FATWA_OPENERS.test(stripCitations(value).trim()) && retellsAbove(words);
    if (diagnostic ? diagnostic.test('repeat-direct-fatwa-retold', retell, 'repeat', { phrase: value, searched: 'direct fatwa text', found: null, foundReason: 'see predicate result' }) : retell) return { ok: false, reason: 'repeat' };
    // CC47 L: a told report whose opening one of the checks above took out (the note stands at questionTold)
    if (toldQuestion && !normalizeArabic(value).replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/u).join(' ').includes(toldQuestion)) return { ok: false, reason: 'takhrij_emptied_frame' };
    return { ok: true, text: value, cited, loneHeld, proved: proof !== null,
      provedAsked: proof !== null && askedMatn !== '' && claim.matns.some((matn) => sameCarriedMatn(matn, askedMatn)) };
  }

  // R3: the marker came (or the writer wrote the sentence itself). Nothing not yet released is released
  // after this: units still queued are dropped, the rest of the stream is not cut.
  const markNotCovered = (route) => { diagnostic?.marker(route); notCovered = true; pendingLead = null; pendingReport = null; };

  function mergePieces(pieces) {
    const joined = { sep: pieces[0].sep, body: pieces.map((piece, i) =>
      (i ? piece.sep || ' ' : '') + piece.body).join(''), lead: true };
    diagnostic?.merge(joined, pieces);
    if (briefCeiling === true) joined.para = pieces.at(-1).para; // CC47 B3
    return joined;
  }

  /** (CC47 N) Does the release's own reviewer read these words as a credit to this man? Asked with no row in hand, it says so by refusing it. */
  const creditsHim = (words, him) => { try { return reviewAnswer({ text: stripCitations(words), evidence: [], domain: 'fiqh', mode, question, priorText: '', priorGradeText: '', ...(alName === true ? { alName: true } : {}) }).annotations.some((note) => note.action === 'removed-unsupported-attribution' && namedIn(him, String(note.claimedAuthority || ''))); } catch { return false; } };
  const nameAfterVerb = (body, him) => String(body || '').replace(/^([\s\-*\u2022]*(?:\u0648\u0642\u062f[ \t\u00a0]+)?[^\s:\uff1a\u00ab"\u201c\ufd3f]+)/u, (verb) => verb + ' ' + him);
  /** (CC48 W) The opening of namelessWithWords on this unit, or null: a credit is asked of the reviewer in the name of the man the cited page is of. */
  const openedWithWords = (verdict) => { if (wordsBetween !== true || !verdict.ok || !verdict.cited.length) return null; const him = sayerOfRow(verdict.cited[0]); return namelessWithWords(verdict.text, () => !!him && creditsHim(nameAfterVerb(verdict.text, him), him)); };
  async function handle(unit, retryAsked = false) {
    // ITEM B-2 (d) (brain35, 2026-11-06; DIAG 35.4): a «### » line the writer welded to its paragraph (Q13 line 27) is
    // two things. Split BEFORE anything reads it, so each part goes through every check of its own, in the writer's order.
    {
      const welded = /^(###\s+[^\n]*?[»”"])\s*(\S[^\n]*)$/u.exec(String((unit && unit.body) || '').trim());
      if (welded && welded[2].trim() && !partQuestionOf(unit.body)) { // (CC32 N1: a part's own question that holds a quotation is one line, not a heading welded to a paragraph)
        diagnostic?.note('welded-heading', { phrase: unit.body, searched: 'the heading line', result: welded[1] });
        await handle({ ...unit, body: welded[1] }, retryAsked);
        return handle({ sep: '\n', body: welded[2].trim() });
      }
    }
    diagnostic?.enter(unit);
    if (dead) return;
    if (sharesOn) { const at = shareHeads.of(unit && unit.body, partOpen, partsOpened); if (at >= 0) { partOpen = at; partsOpened.add(at); } } // CC52B K
    const before = pendingLead && pendingLead.before ? pendingLead.before : wentOutNow; wentOutNow = null; // CC52 O: the unit just before this one in the writer's text, where it went out (a lead-in is one with what it leads into)
    if (!pendingLead && /\n/u.test(String((unit && unit.sep) || ''))) paraSaid = '';
    if (diagnostic ? diagnostic.test('marker-already-seen', (notCovered), 'not_covered', null) : (notCovered)) { hold('not_covered', unit); return; }
    // ORDER A2 items 1 and 5: a part's own name, the writer's repeat of a part the server answered, any other `#` heading
    // (after the fifth helper) the part this line names, when the line is to be decided as a part's name further down
    let namePart = null;
    if (plan && !retryAsked) {
      let body = String((unit && unit.body) || '').trim();
      if (servedCardRe) {
        servedCardRe.lastIndex = 0;
        const without = body.replace(servedCardRe, ' ').trim();
        if (without !== body) {
          // the server's card written again: taken out; a unit that was nothing else is dropped
          if (!stripCitations(without).replace(/[\s.:\u060c\u061b\-\u2013\u2014]+/gu, '')) { hold('repeat', unit); prevHeld = false; return; } // (D8)
          unit = { ...unit, body: without };
          body = without;
        }
      }
      const at = isHeadingUnit(body) || isPlainTitleUnit(body) ? planNameAt(body) : -1;
      if (at >= 0) {
        const part = plan.parts[at];
        // the name of a part the server answered, or of the part already open, written again: the line alone is dropped. For the
        // unit after it the line is what it was before the round (after the fifth helper, D8): a heading that passed, after
        // which nothing leans on a withheld unit -- or, where the part's heading is the reader's question in the place of a
        // name the server does not print, a withheld line (the fourth helper's G2).
        // (ORDER A3, after its helper, finding 1 -- THE ONE CASE LEFT, one written part beside a part the server answered: the name
        // of the SERVED part, written again, was dropped here and the lines below that end the open part were never reached. The
        // written part stayed open with its name waiting, and the text the writer put under the served part's name went out
        // under the WRITTEN part's name -- a heading the commit before the round withholds, above another part's text. A
        // served part's name is a heading like any other: it ends the open part, and that part's waiting name is dropped.)
        if (part.written < 0) { partAt = -1; if (pendingPart) { hold('empty_heading', pendingPart.unit); pendingPart = null; } }
        if (part.written < 0 || part.written === partAt) { hold('repeat', unit); prevHeld = part.written >= 0 && partLabel[part.written] === true; return; }
        // (after the FIFTH refuting helper: the name is NOT decided here. It goes down the standing path as the heading it is -- a
        // lead-in before it, a colon after it, the not-covered rule, a leaning opening, an evidence block of a stance that is
        // not out: every gate that stood before the round decides it as it decided the writer's own heading -- and it is
        // decided as a part's name only where that path would check a heading: `namePart`, below.)
        namePart = part;
      }
      // a heading, a part's name or the writer's own, ends the open part, and that part's name does not wait above another section
      if (at >= 0 || /^#{1,6}\s/u.test(body)) {
        partAt = -1;
        if (pendingPart) { hold('empty_heading', pendingPart.unit); pendingPart = null; }
      }
    }
    // ORDER A2 item 1 (after the third helper): is this the FIRST unit the writer wrote under a part's name?
    const firstUnderName = !!(pendingPart && pendingPart.fresh);
    if (pendingPart) pendingPart.fresh = false;
    let current = unit;
    if (pendingReport) {
      if (/^(?:فاجاب|واجاب|اجاب|فقال|الجواب|قال)\s/u.test(normalizeArabic(stripCitations(unit.body)))) {
        current = mergePieces([pendingReport, current]);
      } else {
        hold('incomplete_sentence', pendingReport);
      }
      pendingReport = null;
    }
    if (pendingLead && headAlone === true && SUGGESTIONS_UNIT_RE.test(String((unit && unit.body) || '').trim())) { hold('dangling_lead_in', pendingLead); pendingLead = null; } // CC55 T2: it leads into nothing
    if (pendingLead) {
      current = mergePieces([pendingLead, current]);
      pendingLead = null;
    }
    // CC51 H: the heading that waits for its section: does this unit bear it out (or a part of it)? A unit that is no sentence -- a line of a table, a card, the reader's chips -- does not; a lead-in is read with what follows it, and under another heading it waits on, beside it.
    while (pendingHeading && pendingHeading.reason && !COLON_RE.test(stripCitations(current.body).trim()) && !isHeadLine(String(current.body || '').trim())) {
      const own = String(current.body || '').trim();
      const told = current.row || /^[<#|]/u.test(own) ? '' : headingTold(pendingHeading.whole, own, headsWait === true ? headReadersBy(pendingHeading.whole, own, collectCited(current.body).map((ref) => byRef.get(ref)).filter(Boolean)) : HEAD_READERS, isHeadLine); // (CC56 K4: and by the rows it cites)
      if (told) { pendingHeading.value = told; break; }
      headingUntold();
    }
    // CC32 N1 (2026-12-23): THE HEADING THAT IS A PART'S OWN QUESTION IS A LABEL. MEASURED (CC32 N, the stand-in of LIVE17 message 6 with its parts
    // named by their questions): the line «### <the part's question>؟» ends on a question mark, so it was no heading here (isHeadingUnit) and was
    // read as a sentence of the writer's -- held as an uncited ruling for the question's own word of a ruling (3 units out and 1 held: the first
    // part's heading), and where it passed it went out at once, whatever became of the unit under it. The turn hands the lines it told the
    // writer to write (`partQuestions`: each the question of a part, ending on a question mark, whole or cut at its end). A unit that is one of
    // them (partQuestionOf) is that line: it states nothing and cites nothing, so no rule that reads a sentence reads it -- a ruling, an
    // attribution, a grade, a text to prove, an opening that leans; the rules of WHO may be named stand (check); what goes out is the server's
    // own line, not the writer's spelling of it; and it waits, as a heading does, for the first unit under it that goes out -- the next
    // heading or the end drops it. On a turn that still waits for the asked hadith or the asked narrator the line takes the standing path
    // (the wait is that path's), unread there too (`ownLine` below), and comes back here when the wait for the hadith is over.
    const ownLine = current === unit && !unit.row ? partQuestionOf(unit.body) : '';
    if (ownLine && !(sourceQuestion && askedMatn !== '' && provedAsked === 0 && !askedProofReady) && !(askedNarrator && !narrationOut)) {
      const named = await check(ownLine, false, false, false, ownLine);
      if (!named.ok) { hold(named.reason, current); return; }
      diagnostic?.pending(current, 'pending heading');
      headingWaits(current, named.text, true);
      heldUnderHead = 0; // CC33 O1: a heading waits -- what is held from here on is held under it
      prevHeld = false;
      return;
    }
    // (CC26 B: a table's line keeps what the release knows of it through a merge with the lead-in above it)
    if (unit.row && current !== unit) current = { ...current, row: true, tail: unit.tail, rowState: unit.rowState };
    // ITEM 35-D2 R2 (brain35-2 F1): a unit that opens on an enumeration label with its subject and a comma is judged on its
    // clause; the openings below still read the unit as written. It goes out whole when the clause passes (the same bytes as
    // before); when the clause is held, hold() sends the label and its subject first. Not on a retry.
    let label = null;
    {
      const labelled = retryAsked ? null : LABELLED_UNIT_RE.exec(String(current.body || '').trim());
      if (labelled) { label = { unit: current, head: labelled[1].trim(), join: labelled[2], clause: labelled[3].trim() }; pendingLabel = label; }
    }
    replayAskedLookup = retryAsked;
    if (askedLookupResults) {
      if (!askedLookupResults.has(current)) askedLookupResults.set(current, new Map());
      activeLookupResults = askedLookupResults.get(current);
    }
    if (diagnostic ? diagnostic.test('exact-not-covered', (notCoveredSentence && carriesNotCovered(stripCitations(current.body), notCoveredSentence)), 'not_covered_sentence', null) : (notCoveredSentence && carriesNotCovered(stripCitations(current.body), notCoveredSentence))) {
      markNotCovered('unit-exact-not-covered-sentence');
      hold('not_covered_sentence', current);
      return;
    }
    // ITEM Z1 (130) -- 2026-10-15 brain-line: in a compound question a part with no rows is the server's to say, once
    // («لم أقف على نصٍّ في …», lib/before-writing-v2.js); the writer's own sentence about it is dropped, and -- unlike the
    // whole answer's marker -- it does not end the answer: the other parts go on.
    if (diagnostic ? diagnostic.test('part-not-covered', (compoundParts && (WRITER_NOT_FOUND.test(stripCitations(current.body).replace(/[\u064B-\u0652]/gu, '')) || admitsNotCovered(current.body))), 'not_covered_sentence', null) : (compoundParts && (WRITER_NOT_FOUND.test(stripCitations(current.body).replace(/[\u064B-\u0652]/gu, '')) || admitsNotCovered(current.body)))) {
      // ORDER A2 item 1 (after the second helper, section 4.3; MEASURED on the capture's P8): the writer opened a part by its name,
      // said first that it found no text on the matter itself, then gave a fatwa on a near matter. Its own sentence is withheld
      // by design, so the server's heading stood above that fatwa and called it the ruling asked for. A part whose first
      // sentence under its name is the writer's not-found sentence is closed there: the name is not put above what follows,
      // and what follows is counted for no part (as before the round).
      // (only the writer speaking of its own search: «لم يرد نهي …», withheld by the same standing rule, is a statement, and leaves the
      // name waiting above what follows, as before the round)
      // (after the third helper: only the FIRST unit under the name, and only where it OPENS with «لم أقف» / «لم أجد»; and nothing
      // is said for the part on the strength of it -- the line is the count's alone, lib/before-writing-v2.js)
      if (plan && pendingPart && firstUnderName && opensOnOwnSearch(current.body)) { hold('empty_heading', pendingPart.unit); pendingPart = null; partAt = -1; }
      hold('not_covered_sentence', current);
      return;
    }
    if (COLON_RE.test(stripCitations(current.body).trim())) { diagnostic?.pending(current, 'pending lead-in'); pendingLead = current; if (leanOnBefore === true) pendingLead.before = before; return; }
    if (sentenceIntegrity(stripCitations(current.body)).findings.some((finding) => finding.rule === 'unanswered-report')) {
      diagnostic?.pending(current, 'pending unanswered report');
      pendingReport = current;
      return;
    }
    // PIPES2 fix 3: an opening that says the gathered texts do not treat the question is the marker.
    if (diagnostic ? diagnostic.test('opening-not-covered', (released === 0 && !pendingHeading && !(pendingPart && !pendingPart.allowance) && admitsNotCovered(current.body)), 'not_covered_sentence', null) : (released === 0 && !pendingHeading && !(pendingPart && !pendingPart.allowance) && admitsNotCovered(current.body))) {
      markNotCovered('unit-opening-admits-not-covered');
      hold('not_covered_sentence', current);
      return;
    }
    // R5: a unit that leans on the one before it goes with that one: held when it was held; and no
    // answer opens on a speech verb without its speaker, a bare quotation or a connector.
    const suggestions = shortSuggestions(current.body);
    // CC34 H1: A UNIT THAT OPENS ON A CLAUSE WHICH NEEDS A GOVERNOR IT NO LONGER HAS. A unit was held before this one and nothing has gone out since,
    // under its heading (heldUnderHead, CC33 O1's counter): the governor went with what was held. Where the particle can be taken and what is left
    // is a whole sentence by the release's own tests, it is taken where the unit goes out (`particleTaken`, at the head seat below) and nothing
    // else of the unit changes -- and the rule below reads the unit AS IT WILL GO OUT, so a letter welded to the particle is read as the release
    // reads a letter welded to a noun (taken off at a head, a leaning opening after a held unit anywhere else). Where the particle cannot be taken
    // the unit waits with the held one. A unit whose opening is in doubt (governedOpening) and every unit with nothing held before it are byte
    // for byte.
    let particleTaken = false; let governedWaits = false;
    let leanText = stripCitations(current.body);
    if (headWhole === true && heldUnderHead > 0) {
      const governed = governedOpening(leanText);
      if (governed === 'noun' && wholeWithoutParticle(leanText)) { particleTaken = true; leanText = takeGovernedParticle(leanText); }
      else if (governed) governedWaits = true;
    }
    let leans = suggestions || ownLine ? '' : dependentKind(leanText); // (CC32 N1: a part's own question leans on nothing)
    // (CC26 B: a row of a table opens on its first cell, which is a cell's content and no sentence that points back: a row stands by itself)
    if (unit.row && current === unit) leans = '';
    // CC55 R2: a sentence that opens on the ruling itself points at nothing before it
    if (rulingKept === true && leans === 'backref' && (opensOnRuling(leanText, released === 0 || !!pendingHeading || !!pendingPart) || (pendingHeading && !heldUnderHead && tellsAView(pendingHeading.value)))) leans = ''; // (or at the view its own heading tells: "the first view: it is valid", then "it was held by")
    // SPEED PIPES3 (A): at the answer's head a "fa-l-noun" has nothing before it -- PIPES2 fix 10 takes the fa off below.
    if (leans === 'fa_noun' && !text) leans = '';
    // CC33 O1: and at the head of a part -- the first prose under a heading that waits, after a unit held under that heading: the letter is taken off
    // below, as at the answer's head. MEASURED (CC33-evidence/O-PROBE-RELEASE.txt, case P): under the FIRST heading of a reply such a unit went out
    // (nothing had gone out when this line was read), under a LATER heading it was held as leaning on the held one and its heading dropped as empty.
    if (leans === 'fa_noun' && headRule === true && (pendingHeading || pendingPart) && heldUnderHead > 0) leans = '';
    // ITEM 35-D4 C6 (b) (brain35-5 Z7, 2026-11-08; owner decision 2026-11-08): an evidence block follows its stance. MEASURED (DIAG4 H6,
    // preview Q23): «من أدلة القائلين بالوجوب: …» went out while the second view (الوجوب) was held. Released only when the stance's
    // word family (or its ordinal) stands in the released text or its last heading (stanceReleasedFor); else held
    // evidence_of_held_stance. A stance that is out frees the unit from R5: it stands on its own stance, not on the unit before it.
    if (leans === 'evidence') {
      const stanceOut = stanceReleasedFor(stripCitations(current.body), ownText());
      if (diagnostic ? diagnostic.test('evidence-of-held-stance', !stanceOut, 'evidence_of_held_stance', { phrase: current.body, searched: 'the released text and its last heading', found: stanceOut }) : !stanceOut) { hold('evidence_of_held_stance', current); return; }
      leans = '';
    }
    // C7: a question about the asked hadith's source, whose answer has not yet given a unit proved on that hadith.
    const awaiting = sourceQuestion && askedMatn !== '' && provedAsked === 0 && !askedProofReady;
    const askedFirst = awaiting && opensWithThisHadith(stripCitations(current.body));
    // CC47 L: the unit that answers a told question which was held waits with it (`heldAsking`, set where a unit of a report is held; see answersTheReport): the reader never saw what is answered.
    const answersHeld = reportWhole === true && heldAsking && prevHeld && !suggestions && !askedFirst && sameLine(current);
    // CC34 H1: where it cannot be taken the unit waits with the held one (`governedWaits`, set above).
    if (governedWaits) { diagnostic?.test('governed-after-held', true, 'dependent_on_held', null); hold('dependent_on_held', current); return; }
    if (diagnostic ? diagnostic.test('previous-held', ((leans && prevHeld && !askedFirst) || answersHeld), 'dependent_on_held', null) : ((leans && prevHeld && !askedFirst) || answersHeld)) { hold('dependent_on_held', current); if (answersHeld) heldAsking = asksOn(current); return; }
    // ORDER 51 item 2: a unit that points back (kama taqaddam / ma sabaq / a'laah) at words only a held unit carries goes with that unit.
    if (!suggestions && !leans && heldWordSets.length && pointsBackAtWords(current.body) && orphanWords(current.body, heldWordSets, foldedReleased).length) { hold('dependent_on_held', current); return; }
    diagnostic?.test('orphan-held-words', false, 'dependent_on_held');
    // CC24 C4 (2026-12-18): THE REPLY DOES NOT BEGIN WITH A SENTENCE THAT LEANED ON A HELD FIRST UNIT. MEASURED (CC23 D5 row 5; the second
    // grid's row 6, on this branch and on production): the first sentence, a ruling with no mark, was held, and the second -- which the
    // writer had joined to it by a conjunction letter, which carries no source of its own and names nothing of what the reader asked --
    // went out alone with the letter trimmed: the exception with no rule before it (heldDependentOnHeld 0, heldDependentOpening 0).
    // No word of the sentence is read against a list. Four things, all of them: nothing of this writer is out yet, nothing of the server
    // stands above it, and the unit before this one was held; the writer opened this one with a joining letter (joinedOpening: what
    // the release below would trim); it cites no row (a sentence with its own row stands on that row, and goes out with its letter
    // trimmed as the owner decided on 2 Oct, 3.4h); and none of its words is a word of the reader's question (namesTheQuestion), so
    // what it speaks of stands only in what was held. With no question given, and on a turn that waits for an asked hadith or an
    // asked narrator (those keep their own opening rule, C7 and PIPES2 fix 4), the rule is silent.
    {
      const joinedToHeld = !suggestions && !leans && released === 0 && !text && !aboveText && !answeredAbove && prevHeld && !pendingHeading
        && !(sourceQuestion && askedMatn !== '') && !askedNarrator
        && !/\[\[\s*\d/u.test(String(current.body || ''))
        && joinedOpening(current.body) && !namesTheQuestion(current.body, questionKeys);
      if (diagnostic ? diagnostic.test('joined-to-held-opening', joinedToHeld, 'dependent_on_held', null) : joinedToHeld) { hold('dependent_on_held', current); return; }
    }
    // C5: an opening that points back needs something substantive (cited or proved) before it.
    if (diagnostic ? diagnostic.test('backref-opening', (leans === 'backref' && substantive === 0), 'dependent_opening', null) : (leans === 'backref' && substantive === 0)) { holdOpening('backref', current); return; }
    // SPEED PIPES2 fix 9: the first unit never points back; "this hadith" needs a hadith out (or named by the question).
    if (diagnostic ? diagnostic.test('implicit-opening', (leans === 'implicit' && substantive === 0), 'dependent_opening', null) : (leans === 'implicit' && substantive === 0)) { holdOpening('implicit', current); return; }
    if (diagnostic ? diagnostic.test('hadith-opening', (!suggestions && pointsToHadith(stripCitations(current.body)) && matnsOut === 0 && !askedMatn), 'dependent_opening', null) : (!suggestions && pointsToHadith(stripCitations(current.body)) && matnsOut === 0 && !askedMatn)) { holdOpening('this_hadith', current); return; }
    // ITEM D2 (133) -- 2026-10-15 brain-line: and any unit that speaks of a hadith or hadiths, whatever its opening,
    // while a matn was held and none has gone out, and it quotes none itself (a pointer to the matn the reader never saw).
    if (diagnostic ? diagnostic.test('held-matn-opening', (!suggestions && heldMatns > 0 && mentionsHadith(stripCitations(current.body)) && matnsOut === 0 && !askedMatn && !findTargets(current.body).targets.length), 'dependent_opening', null) : (!suggestions && heldMatns > 0 && mentionsHadith(stripCitations(current.body)) && matnsOut === 0 && !askedMatn && !findTargets(current.body).targets.length)) { holdOpening('held_hadith', current); return; }
    if (diagnostic ? diagnostic.test('dependent-opening', (leans && leans !== 'pronoun' && leans !== 'credit' && leans !== 'referral' && !text && !pendingHeading && !(pendingPart && !pendingPart.allowance)), 'dependent_opening', null) : (leans && leans !== 'pronoun' && leans !== 'credit' && leans !== 'referral' && !text && !pendingHeading && !(pendingPart && !pendingPart.allowance))) { holdOpening('head', current); return; }
    // ITEM B-2 (b) (brain35, 2026-11-06): a verb carrying its object pronoun («خالفه»), or a plural verb with no subject
    // («زاد أكثرهم»), needs what came before it: held unless the last two released sentences or the last released heading
    // name the group or the man it points at.
    {
      const opening = suggestions ? '' : subjectlessOpening(stripCitations(current.body));
      // (ORDER A2 item 1, after the second helper, D0: a name let through by the allowance supplies no subject)
      const lastTwo = text.split(/(?<=[.؟!])\s+|\n+/u).filter((s) => s.trim() && !allowanceNames.has(s.trim())).slice(-2).join(' ');
      const lastHeading = (text.match(/^###\s+.*$/gmu) || []).filter((line) => !allowanceNames.has(line.trim())).slice(-1)[0] || '';
      const supplied = namesASubject(lastTwo) || namesASubject(lastHeading);
      // CC52 O: ... or the unit just before it, in its own paragraph, is what it looks back to; or its subject stands right after its verb
      const leanedOn = !!opening && !supplied && leanOnBefore === true && ((opening !== 'vague_person' && leansOn(before, current, collectCited(current.body).map((ref) => byRef.get(ref)).filter(Boolean))) || (opening === 'subjectless_plural' && !prevHeld && ownSubject(current.body)));
      if (diagnostic ? diagnostic.test('subjectless-opening', (!!opening && !supplied && !leanedOn), 'dependent_opening', { phrase: current.body, searched: 'the last two released sentences and the last heading', found: supplied, foundReason: 'see predicate result' }) : (!!opening && !supplied && !leanedOn)) { holdOpening('no_subject', current); return; }
    }
    // ORDER A2 item 1: A PART'S NAME is decided here, where the standing path checks a heading, and only when the line is the bare
    // name and nothing else: not joined to a lead-in or a report before it, carrying no citation of the writer's, and not in an
    // answer that still waits for the asked hadith or the asked narrator. Any other line that is a part's name is the
    // writer's own heading, decided below as before the round; it opens no part.
    if (namePart && current === unit && !label && stripCitations(String(unit.body || '')) === String(unit.body || '') && !awaiting && !(askedNarrator && !narrationOut)) {
      const part = namePart;
      // (the fourth helper, G1c) what is checked is the line that would be PRINTED: the plan's title, not the writer's spelling of it
      const titleLine = '### ' + String(part.title).trim();
      const named = await check(titleLine, false, true);
      if (notCovered) { hold('not_covered', unit); return; }
      // (the fourth form) a name the checks withhold as an uncited attribution is not printed. In its place, and only there: the
      // reader's own question, when the plan says this part IS that question and the line passes every other check of a name
      // (and the standing rule of a question with parts, which the name's own line has passed above).
      const asked = READERS_QUESTION_AS_HEADING && !named.ok && named.reason === 'uncited_attribution' ? readersQuestion(part.text) : '';
      const askedReadsNotCovered = !!asked && !!compoundParts && (WRITER_NOT_FOUND.test(asked.replace(/[\u064B-\u0652]/gu, '')) || admitsNotCovered(asked));
      const own = asked && !askedReadsNotCovered ? await check('### ' + asked, false, true, true) : null;
      // a name the checks withhold is withheld as the writer's line was; what follows it is counted for no part
      if (!named.ok && !(own && own.ok)) { hold(named.reason, unit); return; }
      dropHeading();
      // the reader's question in the place of a name: a label, as the withheld line it stands for was nothing
      const allowance = !named.ok;
      partAt = part.written;
      // (the fourth helper's G3, the fifth's D4) text that went out under no part before this name may be this part's own
      partBefore[partAt] += looseNow();
      partOpened[partAt] = true;
      partLabel[partAt] = allowance;
      lastPart = partAt;
      diagnostic?.pending(unit, 'pending heading');
      pendingPart = { unit, value: allowance ? '### ' + asked : titleLine, allowance, fresh: true };
      heldUnderHead = 0; // CC33 O1
      // (the fourth helper's G2b) the name's words are words only a withheld line carried, as before the round: a sentence that
      // points back at them («كما تقدم») goes with it
      if (allowance) heldWordSets.push(new Set(substanceWords(stripCitations(titleLine)).map(wordKey).filter((k) => k.length >= 4)));
      // such a heading gives a leaning sentence nothing to lean on: it is treated, for the unit after it, as the withheld line it was
      prevHeld = allowance;
      return;
    }
    // CC48 M (ii): the sentence before this one named its holder and was held. This one names nobody: in the same paragraph it is his, and in the next one where it cites his row and that
    // row says it under his school. It is held with him, unless the heading above it names him. A sentence that names its own holder ends the matter.
    if (laterMark === true && lost && !suggestions && !ownLine && !current.row && !/^\s*</u.test(String(current.body || ''))) {
      const by = holdersNamed(current.body, collectCited(current.body).map((ref) => byRef.get(ref)).filter(Boolean)); const above = holdersNamed(lastHeadOf(text) + '\n' + ((pendingHeading && pendingHeading.value) || '') + '\n' + ((pendingPart && pendingPart.value) || ''));
      const sameRow = collectCited(current.body).filter((ref) => lost.refs.includes(ref)).map((ref) => byRef.get(ref)).filter(Boolean);
      if (/\n/u.test(String(current.sep || ''))) lost.lines += 1; // (the paragraph after his, and no further: a page of a man shows his name on its own mark)
      const his = lost.lines === 0 || (lost.lines === 1 && (lost.nextToo === true || sameRow.some((row) => saidUnderSchool(current.body, row, lost.schools)))); if (his && lost.lines === 1) lost.nextToo = true;
      if (isHeadingUnit(current.body) || by.schools.length || by.men.length || by.works.length || by.other || !his) lost = null;
      else if (!(above.schools.some((school) => lost.schools.includes(school)) || above.men.some((name) => lost.men.includes(name)))) { nobodysHeld += 1; hold('dependent_on_held', current); return; }
    }
    // CC48 X: the writer says no text of a school was found, and a kept row of the turn holds its view: it is not true, and is not sent.
    if (rowSchools && rowSchools.size && !suggestions && !ownLine && onlyStatesSchoolAbsence(current.body)) { const untrue = [...schoolsNamed(stripCitations(current.body))].filter((school) => rowSchools.has(school)); if (untrue.length) { for (const school of untrue) untoldSchools.add(school); hold('unsupported_school', current); return; } }
    let verdict = await check(label ? label.clause : current.body, askedFirst, false, false, ownLine); // ITEM 35-D2 R2: the clause alone (CC32 N1: `ownLine`)
    // CC51 H: a heading held for the want of a source mark alone, quoting no hadith, waits for its section
    if (headBySection === true && !verdict.ok && (WANT_OF_A_MARK.has(verdict.reason) || (headsWait === true && verdict.reason === 'unsupported_attribution')) && current === unit && !label && !suggestions && !ownLine && !current.row && !awaiting && !(askedNarrator && !narrationOut) && !retryAsked && !collectCited(current.body).length
      && isHeadLine(String(current.body || '')) && !findTargets(String(current.body || ''), { unquoted: true }).targets.length) {
      const asHead = await check(current.body, askedFirst, false, false, '', true);
      if (asHead.ok) { diagnostic?.pending(current, 'pending heading'); let above = pendingHeading; if (headsWait === true) while (above && rankOf(above.unit) >= rankOf(current)) { hold(above.reason || 'empty_heading', above.unit); above = above.outer || above.over || null; } /* CC56 K4: the line of its own kind before it had nothing under it */ pendingHeading = { unit: current, value: asHead.text, whole: asHead.text, reason: verdict.reason, outer: above, underOuter: heldUnderHead }; heldUnderHead = 0; prevHeld = false; return; }
    }
    // CC55 R2: LOST FOR A NAME, OR FOR THE LEAD-IN ABOVE IT. First the sentence without a credit that closes it, the least taken out first, each judged as the writer's own would be, and none whose cited fatwas all rule the
    // other way; then a lead-in that names no man is held alone, and what stands on the line after it is judged by itself (a heading there waits for its section as any heading does).
    // (CC55 U1: a ruling turned round from every fatwa it cites is not told without the name either)
    const turnedRound = (rows, text) => ownRuling === true && rows.length > 0 && rows.every((row) => row && row.kind === 'fatwa' && ruledBeside(row, stripCitations(text), wordsOfName(sayerOfRow(row))) === 'opposite');
    if (rulingKept === true && !verdict.ok && LOST_TO_A_LEAD.has(verdict.reason) && !label && !suggestions && !ownLine && !current.row && !awaiting && !(askedNarrator && !narrationOut) && !retryAsked) {
      if (LOST_TO_A_NAME.has(verdict.reason) && collectCited(current.body).length) for (const { text: less, names } of withoutCredit(current.body)) {
        if (less === null || !namesCarried(names, less)) continue;
        if (bareGradeSpans(current.body).length !== bareGradeSpans(less).length || findTargets(less).targets.length !== findTargets(current.body).targets.length) continue;
        if (ruledAgainst(collectCited(less).map((ref) => byRef.get(ref)), stripCitations(less)) || turnedRound(collectCited(less).map((ref) => byRef.get(ref)), less)) continue;
        const again = await check(less, askedFirst); if (!again.ok) continue;
        verdict = again; current = { ...current, body: less }; break;
      }
      const opens = released === 0 || !!pendingHeading || !!pendingPart; // (only where an answer opens: in its middle the paragraph would take the place of a later one)
      const two = verdict.ok || !opens ? null : leadAndRest(current.body); const by = two ? holdersNamed(two.lead) : null;
      if (two && !by.men.length && !by.works.length && !frameNamesProphet(two.lead)) {
        const heads = isHeadLine(two.rest); const alone = heads ? null : await check(two.rest);
        if (heads || alone.ok) { hold(verdict.reason, { ...current, body: two.lead }); if (heads) prevHeld = false; return handle({ ...current, sep: '\n\n', body: two.rest, lead: undefined }); }
      }
    }
    // CC55 R2, the other side: a sentence that passes, and closes on a credit of which one man is of no page it cites and on none: it is told without him (MEASURED: 0 of 308 replies; every made one went out with him)
    if (rulingKept === true && verdict.ok && !label && !suggestions && !ownLine && !current.row && !retryAsked && verdict.cited.length) {
      const all = withoutCredit(current.body); const loose = all.length > 0 && all.some(({ text: less, names }) => less === null && menKnownIn(names.join(' ، ')).length > 0 && !namesCarried(names, current.body));
      if (loose) for (const { text: less, names } of all) {
        if (less === null || !namesCarried(names, less) || bareGradeSpans(current.body).length !== bareGradeSpans(less).length || ruledAgainst(verdict.cited, stripCitations(less))) continue;
        const again = await check(less, askedFirst); if (!again.ok || again.cited.length !== verdict.cited.length) continue;
        verdict = again; current = { ...current, body: less }; break;
      }
    }
    // CC48 M (i): held for want of a mark: it waits for the next mark of its own paragraph, and settleMarks ends the wait. A sentence that says no text was found is carried by no row.
    if (mayWait && !verdict.ok && WANT_OF_A_MARK.has(verdict.reason) && !label && !suggestions && !ownLine && !current.row && !awaiting && !(askedNarrator && !narrationOut) && !collectCited(current.body).length && !statesNotFound(current.body)) { current.wants = verdict.reason; markWait = [current]; return; }
    // CC47 N: the man's name is written after the verb, and the unit with it is judged as if the writer had written it: the name is a credit, and it needs its row. It is written only
    // where the release's own reviewer reads the verb as a credit of the words to him ("it is established that" is no man's saying, whatever its letters); else the unit is as it was.
    const headNow = lastHeadOf(text) + '\n' + ((pendingHeading && pendingHeading.value) || '') + '\n' + ((pendingPart && pendingPart.value) || '');
    if (sayerWritten === true && verdict.ok && !label && !suggestions && !ownLine && !current.row) {
      const open = openedWithWords(verdict); // CC48 W (words that point back are never mended by a name)
      const him = sayerToWrite(verdict.text, verdict.cited, toldOf, headNow, !!open && !open.points);
      const named = him ? nameAfterVerb(current.body, him) : '';
      if (named && creditsHim(named, him)) { const again = await check(named, askedFirst); if (again.ok && again.cited.length === verdict.cited.length && namedIn(him, again.text)) { verdict = again; sayersWritten += 1; } }
    }
    if (diagnostic ? diagnostic.test('marker-already-seen', (notCovered), 'not_covered', null) : (notCovered)) { hold('not_covered', current); return; }
    // C7: nothing goes out before the first unit proved on the asked hadith. What today's checks hold keeps its reason.
    if (diagnostic ? diagnostic.test('awaiting-asked-hadith', (awaiting && !(verdict.ok && verdict.provedAsked)), 'dependent_opening', { phrase: askedMatn, searched: 'unit hadith proof', found: verdict.ok && verdict.provedAsked }) : (awaiting && !(verdict.ok && verdict.provedAsked))) {
      const gateOnly = verdict.ok && !(leans && prevHeld);
      const waiting = leans && prevHeld ? hold('dependent_on_held', current, gateOnly) : (verdict.ok ? holdOpening('awaits_hadith', current, gateOnly) : hold(verdict.reason, current, gateOnly));
      // (CC26 B: a line of a table is not kept to be read again later: its table would go out in pieces)
      if (waiting && !current.row) { awaitingAskedUnits.push(waiting); deferredUnits = true; }
      return;
    }
    if (awaiting && verdict.ok && verdict.provedAsked && awaitingAskedUnits.length) {
      askedProofReady = true;
      for (const waiting of awaitingAskedUnits.splice(0)) {
        // Replace the provisional gate hold with the recheck's final decision.
        // Historical word sets remain: orphanWords already excludes words now
        // released, and retaining them cannot license an unrelated held unit.
        held -= 1;
        holds.dependent_opening -= 1;
        if (!holds.dependent_opening) delete holds.dependent_opening;
        { const at = openings.lastIndexOf('awaits_hadith'); if (at >= 0) openings.splice(at, 1); } // (CC26 H: the wait's word goes with its provisional hold)
        if (waiting.beforeFirst) heldBeforeFirst -= 1;
        if (waiting.matn) heldMatns -= 1;
        await handle(waiting.unit, true);
      }
      // Recheck the opener against the text just released, including the
      // contradiction/grade/repeat checks, before letting it follow the queue.
      return handle(current, true);
    }
    // SPEED PIPES2 fix 4: "what did X narrate" is answered with X's narration first, or not at all (then the path goes on).
    if (askedNarrator && !narrationOut) {
      if (diagnostic ? diagnostic.test('awaiting-asked-narrator', (!(verdict.ok && quotesNarrationOf(verdict.text, verdict.cited, askedNarrator))), 'dependent_opening', { phrase: askedNarrator, searched: verdict.cited?.map((r) => r.ref) ?? [], found: null, foundReason: 'see predicate result' }) : (!(verdict.ok && quotesNarrationOf(verdict.text, verdict.cited, askedNarrator)))) {
        if (leans && prevHeld) hold('dependent_on_held', current); else if (verdict.ok) holdOpening('awaits_narrator', current); else hold(verdict.reason, current);
        return;
      }
      narrationOut = true;
    }
    if (!verdict.ok) { hold(verdict.reason, current); return; }
    // CC55 R2: the ruling this answer opened on was held, and nothing of the answer is out: a sentence that opens on its proof waits for the next one that rules
    if (rulingKept === true && rulingLost && !proofsGo && !suggestions && (released === 0 || pendingHeading || pendingPart) && opensOnProof(current.body)) { diagnostic?.pending(current, 'proof awaits its ruling'); proofWaits.push(current); return; }
    // ITEM 35 (brain35-5e G8, 2026-11-09; DIAG6 G8): NO UNIT OPENS ON A STRAY STOP. MEASURED (DIAG6 G8-period-line, preview Q12): the
    // cutter ends a unit at the citations after its stop, so a second stop the writer put after them («أيضا. [[2]]\n. وقرر …») heads
    // the next unit -- a line «. وقرر …». A body that opens on one or more of «.» «،» «؛» followed by whitespace or a line end loses
    // them and that whitespace, before every other opening strip and before the mark site; a unit left empty is dropped.
    if (STRAY_STOP_HEAD_RE.test(verdict.text)) { verdict.text = verdict.text.replace(STRAY_STOP_HEAD_RE, '$1'); if (!verdict.text.trim()) return; }
    if (hadithRun && hadithRun.sound === true && weakInBrackets(verdict.text)) { weakNow = true; parasUnsent += 1; if (ear === true) earUnsent.push(earOf([current])); return; } // CC55 T4: the sound ones were asked for
    // SPEED W6B B3 (W4GAP K1c): A BARE SUGGESTIONS BLOCK DOES NOT STOP THE HAND-OVER. MEASURED on the owner's question 4:
    // every prose unit was held, the <suggestions> block was released, and a turn that has sent anything is not handed on
    // (lib/before-writing-v2.js notCoveredOrContinue), so it ended on the not-covered sentence under the chips. The block
    // waits until a substantive unit is out (or one was, above the writer: `answeredAbove`, the stored fatwa shown first);
    // with none by the end it is not sent.
    // ITEM B-4 (brain35, 2026-11-06): a verse card the writer wrote before the sentence that quotes it waits for it.
    {
      const ref = verseUnitRef(verdict.text);
      if (ref && !textQuotesVerse(text, ref)) {
        diagnostic?.pending(current, 'verse card awaits its citation');
        if (!pendingVerse) pendingVerse = { unit: current, value: verdict.text, ref, part: partAt };
        return;
      }
    }
    if (substantive === 0 && !answeredAbove && SUGGESTIONS_UNIT_RE.test(verdict.text.trim())) {
      diagnostic?.pending(current, 'suggestions await substantive unit');
      if (!pendingSuggestions) pendingSuggestions = { unit: current, value: verdict.text };
      return;
    }
    // SPEED PIPES2 fix 9: an implicit subject is the speaker of the unit before it; a unit citing none of that unit's
    // rows puts somebody else under it (16: "wa-rajjaha al-thani" cites Ibn Rajab after a unit citing Ibn 'Uthaymin).
    // CC46 A: and so does a reporting verb with nobody named whose page is another man's than the one told of before it (`ofAnother`).
    const ofAnother = subjectChecked === true && !suggestions && (saidOfAnother(verdict.text, verdict.cited, toldOf, headNow, sayerWritten === true)
      || (!!openedWithWords(verdict) && toldOfAnother(verdict.cited, toldOf, headNow))); // CC48 W: ... or with words between the verb and its particle
    const nobodys = leans === 'implicit' && !verdict.cited.some((row) => lastCited.includes(row)) && !(leanOnBefore === true && leansOn(before, current, verdict.cited)); // (CC52 O: or another page of the same work, of the same people)
    if (diagnostic ? diagnostic.test('implicit-speaker', (ofAnother || nobodys), 'dependent_opening', null) : (ofAnother || nobodys)) { holdOpening('implied_speaker', current); return; }
    // A speech verb with no speaker after it ("fa-ajaba:") answers the unit before it: after a question that names
    // nobody (16: "an appended question: which knowledge does the verse mean?") there is no one to have answered.
    if (diagnostic ? diagnostic.test('speech-speaker', (leans === 'speech' && /[?\u061f]$/u.test(lastReleased.trim()) && !NAMES_SOMEBODY_RE.test(' ' + normalizeArabic(lastReleased) + ' ')), 'dependent_opening', null) : (leans === 'speech' && /[?\u061f]$/u.test(lastReleased.trim()) && !NAMES_SOMEBODY_RE.test(' ' + normalizeArabic(lastReleased) + ' '))) {
      holdOpening('speech', current);
      return;
    }
    // SPEED PIPES fix 7: a heading waits; the one before it, if nothing came under it, is dropped.
    // (CC26 B: a table's header is a short line with no stop, which is what a plain title looks like: it is the header, and goes out with its rule)
    if (!current.row && (isHeadingUnit(current.body) || isPlainTitleUnit(current.body))) {
      diagnostic?.pending(current, 'pending heading');
      headingWaits(current, verdict.text);
      heldUnderHead = 0; // CC33 O1
      prevHeld = false;
      return;
    }
    // ORDER A2 item 1: the plan's name of the part first, then the writer's own heading inside it (if one waits), then the unit
    // (a suggestions block is not text of a part: the name keeps waiting, and is dropped if nothing else comes)
    // CC33 O1: does a heading go out with this unit (the part's name, or a heading that waited)? Then this unit is the first prose under it.
    const nameWaited = !!pendingPart && !SUGGESTIONS_UNIT_RE.test(String(verdict.text || '').trim());
    const chipsAlone = headAlone === true && SUGGESTIONS_UNIT_RE.test(String(verdict.text || '').trim()); // CC55 T2: the reader's chips are nothing under a heading
    const headingWaited = !!pendingHeading && !chipsAlone;
    if (nameWaited && !flushPartHeading()) return;
    if (pendingHeading && !chipsAlone) {
      const chain = []; const under = pendingHeading; pendingHeading = null;
      if (headsWait === true) { // CC56 K4: a line that waited above the innermost one is read against the unit that goes out, as the innermost was -- a table's line, a card and a row of the server's bear none out
        const own = String(current.body || '').trim(); const noSentence = !!current.row || /^[<#|]/u.test(own); const cited = collectCited(current.body).map((ref) => byRef.get(ref)).filter(Boolean);
        lineageOf(under).forEach((one, k) => {
          if (!one.reason) { // a heading of the writer's that passed alone and names a man of the roster: it goes out over a unit that names him or cites a row whose sayer he is, and over no other
            const men = noSentence || one.readers === true ? [] : HEAD_READERS.men(one.value); const by = men.length ? headReadersBy(one.value, own, cited) : null;
            if (labelMen === true && !men.length && !noSentence && cited.length && one.readers !== true) { const told = (name) => !ownNameWords(name).length || namedIn(name, own) || cited.some((row) => namedIn(name, sayerOfRow(row) || '') || namedIn(name, String(row.bookTitle || row.title || '')) || namedIn(name, pinnedTextOf(row))); if (!labelNames(one.value).every(told)) { hold('uncited_attribution', one.unit); return; } } // CC57 C3
            if (by && !men.every((man) => by.names(man, own))) hold('uncited_attribution', one.unit); else chain.unshift(one); return;
          }
          if (k === 0) { chain.unshift(one); return; } // (the innermost was read as its unit arrived; the ones above it are read here)
          const told = noSentence ? '' : headingTold(one.whole, own, headReadersBy(one.whole, own, cited), isHeadLine); if (told) { one.value = told; chain.unshift(one); } else hold(one.reason, one.unit);
        });
      } else {
      for (let one = under; one; one = one.over) chain.unshift(one); // (CC55 T2: the higher heading first)
      for (let above = under.outer; above; above = above.outer) hold(above.reason || 'empty_heading', above.unit); // (CC51 H: the ones it stood under fall, as before)
      }
      for (const heading of chain) {
      const hsep = sepFor(heading.unit);
      const numbered = headsWait === true ? renumberHead(heading.value) : renumberOrdinal(heading.value, ordinalsOut); // CC56 K4
      if (numbered.ordinal) ordinalsOut += 1;
      viewOut(numbered.value);
      const headOut = renumber(renumberKindOrdinalsInLine(numbered.value, kindOrdinals), !text || /\n/u.test(hsep));
      if (!(spoken === true ? send(hsep + bw2SpokenHead(headOut), hsep + headOut) : send(hsep + headOut))) return; // (CC36 C3 d)
      released += 1;
      diagnostic?.release(heading.unit);
      pendingSep = '';
      // ITEM 35-D3 D5 (b) (brain35-3 X7): the unit under a heading starts a line, whatever separator it carried after a held
      // sentence of its own paragraph (MEASURED, preview Q14: «التطيب لصلاه الجمعه وعن سلمان الفارسي…» on one line).
      forceNewline = true;
      foldedReleased += ' ' + substanceWords(heading.value).join(' ');
      }
    }
    if (stretchHeld.size && SUGGESTIONS_UNIT_RE.test(String(verdict.text || '').trim())) settleStretches(); // CC50 K
    // CC43 K2: a suggestions block is the reader's chips, not a paragraph of the answer: the cards that waited go out before it, after the last paragraph
    if (cardsWide && waitingCards.size && SUGGESTIONS_UNIT_RE.test(String(verdict.text || '').trim())) sendWaitingCards();
    // (CC26 B: a row follows the line above it at one line break exactly -- an empty line would end the table)
    const sep = sepFor(current);
    const startsLine = !text || /\n/u.test(sep);
    // SPEED PIPES2 fix 10 (item 5): the answer does not open on "fa-" welded to its first word ("fa-l-hukmu annahu",
    // "fa-qad qala" -- round 7, 11-a and 10-a): the unit stands by itself, only the letter points back. Taken off
    // before release, as every normalization here, and only at the answer's head.
    // COMPREHENSIVE 3.4h: nor on a «و» left by a unit that was held before it (the owner's answer 9 opened «والجمهور يرون…»); lib/opening-conjunction.js
    // (CC46 G1: a bracket that names two graders is the library's own word on the hadith, not a view the reply tells: the frame's readers do not see it)
    const framingContext = { question, priorText: withoutTwoGraders([aboveText, text].filter(Boolean).join('\n')) };
    const ownWords = withoutTwoGraders(verdict.text);
    // (CC31 F: the release seat hands the switch -- the reviewer reads no state; off: the frame as before)
    let framed = frameHadithGradeDisagreement(frameQadaDisagreement(label ? label.head + label.join + ownWords : ownWords, framingContext), { ...framingContext, shownViews: cureOn('F') }); // ITEM 35-D2 R2
    if (ownWords !== verdict.text && framed.endsWith(ownWords)) framed = framed.slice(0, framed.length - ownWords.length) + verdict.text; // (CC46 G1: the frame stands above the unit; the unit is the unit)
    // CC33 O1 (2026-12-23): ONE RULE AT EVERY HEAD. MEASURED (CC33-evidence/O0b-GATHER-ROAD-45916fb8.txt; LIVE18 message 3): two parts under their
    // headings, the first unit of the first part held, and the next went out under the heading with the fa that joined it to the held one -- this
    // seat acted only where nothing at all had gone out (`text` empty), and the heading had. A unit is a head where it is the first prose the
    // reader sees: at the start of the reply (as before, to the letter), and first under a heading that goes out with it (`headUnder`). Under a
    // heading it is cleaned only where a unit was HELD under that heading before it (heldUnderHead): the seats act there as they act at the
    // start of a reply whose head was removed. Where nothing was held under the heading the unit is byte for byte.
    const headUnder = headRule === true && !!text && (nameWaited || headingWaited) && heldUnderHead > 0;
    // CC34 H1: the particle of a clause that lost its governor is taken HERE, where the unit goes out, BEFORE the seats below read its first letter
    // (a letter that was welded to the particle is then welded to the noun, and those seats take it off at a head as they do today).
    const framedWas = framed;
    if (particleTaken) framed = takeGovernedParticle(framed);
    const headRemoved = text ? headUnder : held > 0;
    const conj = text && !headUnder ? null : stripOpeningConjunction(framed.replace(OPENING_FA_RE, '$1'), { afterRemoval: headRemoved });
    // FIX5D F-D3 (DIAG5 D3): nor on a dangling ايضا / كذلك as its second or third word (lib/opening-conjunction.js stripDanglingAlso)
    let opened = text && !headUnder ? framed : stripDanglingAlso(conj.text, { afterRemoval: headRemoved, wawStripped: conj.stripped }).text;
    // CC33 O2: THE WELDED FA OF A WORD NO LIST HOLDS -- at a head after a removal that the seats above left as it was, a first word that begins
    // with fa loses the letter only where the rest of it stands as a word of its own in the reader's message or in the reply (what has gone out
    // of it, and this unit's own words): lib/opening-conjunction.js stripWeldedFa. O3: the heads cleaned are counted.
    if (headRule === true && headRemoved && opened === framed) opened = stripWeldedFa(framed, { afterRemoval: true, lexiconOf: [question, aboveText, text] }).text;
    // (CC34 H2: a head that lost its particle is counted with the heads CC33 O cleaned, once)
    if ((headRule === true && (!text || headUnder) && opened !== framed) || framed !== framedWas) headsCleaned += 1;
    // Every line of the unit that starts on an ordinal counts (a lead-in may carry the first heading on its second line).
    viewOut(startsLine ? opened : '');
    const counted = opened.split('\n').map((line, i) => {
      if (i === 0 && !startsLine) return renumberKindOrdinalsInLine(line, kindOrdinals, { head: false });
      const n = renumberOrdinal(line, ordinalsOut);
      if (n.ordinal) ordinalsOut += 1;
      return renumberKindOrdinalsInLine(n.value, kindOrdinals);
    }).join('\n');
    let value = renumber(counted, startsLine);
    // ITEM B-4 (brain35, 2026-11-06): the unit's own source mark, when no card of its rows is about to follow it. The
    // fresh-row list below is computed after the send, so the same test is made here: a cited row that is new AND whose
    // card this unit would carry needs no mark; anything else the unit leaned on is named in its own line.
    // ITEM 35-D3 D4 companion (brain35-3 X6): one card plan per unit, computed here and sent below from the same plan -- a unit
    // whose predicted card is refused (support, dedup, the switch, the cap) gets its mark and its rows in markedRows; a unit
    // whose card goes out (fresh or owed) gets none, as before.
    const cardPlan = planCards(verdict.cited.filter((row) => !citedSet.has(row)), verdict.cited, value);
    if (toldBrackets === true && takhrij && !current.row && !SUGGESTIONS_UNIT_RE.test(value.trim())) value = await withTold(value, verdict.cited, current, proseOut || answeredAbove); // CC52B H
    // CC36 C3 a (2026-12-25): ON A SPOKEN TURN THE MARK IS NOT WRITTEN. MEASURED (CC36 P0, a5bb2fcc): the source mark after a dash is handed to the voice
    // 35 times in 24 call turns of 28 -- the shipped speech function says it as words of the sentence. The mark is decided exactly as on a written turn
    // (its rows named, the mark remembered for the paragraph after it, counted); the unit then goes out as it stood before the mark (`unmarked`), and
    // everything read of the unit from here on is the unit a written turn sent. Its absence is never a reason to hold or to release.
    const ownRemark = remarkUnnamed === true && !current.row && isOwnRemark(value, verdict.cited.length); // CC56 K2 (c): the writer's own remark -- no name after it, the mark's or the man's
    let unmarked = null;
    let bare = null; let markNow = ''; // CC51 M: the unit as it goes out where its mark is owed; the mark this unit was given
    {
      const willShowCard = cardPlan.sending.length > 0;
      // and only on a turn that shows cards at all: the mark exists so a paragraph is not read as the neighbouring card's,
      // and a turn with no card builder (a harness) has no card to confuse it with.
      // (CC26 B: a row of a table is no heading and no title, whatever its length)
      if (cards && !willShowCard && !ownRemark && verdict.cited.length && !SOURCE_MARK_TAIL_RE.test(value) && (current.row || (!isHeadingUnit(value) && !isPlainTitleUnit(value)))) {
        // brain35-5f F-D2i (order FIX5F; FIX5D F-D2i, DIAG5 D2 (1), preview Q5): the mark follows the card's support verdict, AFTER G10's
        // names-the-work test. That test runs first, over the cited row the mark would come from with no support filter: a unit that names
        // that row's work goes to the repeated-mark branch exactly as G10 does (markedRows, no mark), supported or not. Only otherwise is a
        // row the plan deferred as unsupported for this unit not the mark's source (every cited row unsupported: no mark, no markedRows
        // entry); a supported row whose card was refused for another reason keeps its mark.
        const unfilteredMark = shortSourceMark(verdict.cited.find((row) => shortSourceMark(row)));
        const unsupportedHere = unfilteredMark && unitNamesWork(value, unfilteredMark) ? [] : (cardPlan.unsupported || []);
        const markRow = verdict.cited.find((row) => shortSourceMark(row) && !unsupportedHere.includes(row));
        let mark = shortSourceMark(markRow);
        // CC57 C4 (2027-01-01): CC56 K2 (a), WHERE THE ROW'S CARD IS ON THE REPLY. MEASURED (CC56-evidence/K2-MEASURE.md; CC57-evidence/C4-MEASURE.md): whether the page bears the sentence is tested only for a row whose card is new at the
        // unit; a sentence lent the mark of a page shown above was closed by that page's name 13 times of 15. (a) as the order of CC56 wrote it took a name off a true sentence whose page's card is not on the reply (turn 172): the
        // reader had no sign left of where it came from. So only where the card already stands on the reply: the card is the sign. The sentence itself is never held by this. A unit that names the work is as before (G10).
        // OFF WHERE THE ROW IS NOT SET: the sentence the name leaves stays on the reply, under whatever card stands above it -- another page's in most of the made ones -- and on the 308 the one name it moves stood on a true sentence.
        if (nameByCard === true && mark && !current.row && readerCards.includes(markRow) && !unitNamesWork(value, mark) && !cardSupportsUnit(markRow, value)) mark = '';
        // CC40 C2 (2026-12-26): A BOOK'S NAME IS NEVER CUT INSIDE A SENTENCE. MEASURED (LIVE22, the first answer; CC38 P4.D): a title of 42 characters
        // went out as its first six words and the ellipsis sign, inside the paragraph, before the full stop. A mark the cap would cut is not written
        // where the row's card is already on the reply (the card carries the name), and is written WHOLE where no card of the row is.
        if (titleWhole === true && mark.endsWith('\u2026')) {
          if (readerCards.includes(markRow)) { mark = ''; marksToCard += 1; } else { mark = shortSourceMark(markRow, { whole: true }); if (mark) marksWhole += 1; }
        }
        // ITEM 35 (brain35-5e G10): a unit that already names the work writes no mark; its rows are named as if it had been written
        // (the repeated-mark branch below: markedRows, no mark, no sourceMarks count)
        // CC57 C2 (2027-01-01): THE NAME OF A SENTENCE THAT FOLLOWS ANOTHER SOURCE'S CARD. MEASURED (the lead's probe r1 K1a; CC57-evidence/C2-MEASURE.md): four items of two men, marks 1 2 1 2 -- the first carried its man's name, the second went out
        // with its own card and no name (the card names it), and the third, the first man's again, carried none because its mark was the one written last: it read as the saying of the man whose card stood right above it. A sentence of its own only:
        // a card, and the block of the reader's chips, carry no name and read nothing here.
        if (cardEnds === true && endedMark && mark && !/^\s*</u.test(value)) { if (endedMark === mark && mark === lastMark && !unitNamesWork(value, mark)) lastMark = ''; endedMark = ''; }
        if (mark && mark !== lastMark && unitNamesWork(value, mark)) lastMark = mark;
        if (mark && mark === lastMark) { markedRows.push(...verdict.cited); /* ITEM 35-D2 R6 (brain35-2 F9): the paragraph above named the same source: these rows are named too */ } else if (mark) {
          // (CC26 B: on a row of a table the mark stands INSIDE the last cell, before the row's closing pipe -- after it, it would be one more cell)
          const closing = current.row ? /\s*\|\s*$/u.exec(value) : null;
          const tail = closing ? null : /[.؟!،؛:]\s*$/u.exec(value);
          if (spoken === true) { unmarked = value; marksUnwritten += 1; } // CC36 C3 a
          markNow = mark; if (markAfterTelling === true && spoken !== true && tail && ASKS_END_RE.test(tail[0])) bare = value; // CC51 M
          value = closing ? value.slice(0, closing.index) + SOURCE_MARK + mark + ' |' : tail ? value.slice(0, tail.index).replace(/\s+$/u, '') + SOURCE_MARK + mark + tail[0].trim() : value.replace(/\s+$/u, '') + SOURCE_MARK + mark;
          sourceMarks += 1;
          lastMark = mark;
          markedRows.push(...verdict.cited);
        }
      }
    }
    // CC55 U4 (2026-12-29): THE MAN IS NAMED. MEASURED (LIVE43): on two of five questions answered by one man no sentence said whose ruling it is; only the card did. Once a question, in the form of the mark above.
    if (Array.isArray(hisNames) && spoken !== true && !current.row && verdict.cited.length && !SUGGESTIONS_UNIT_RE.test(value.trim()) && !isHeadingUnit(value) && !isPlainTitleUnit(value) && !/[:\uff1a]\s*$/u.test(value)) {
      const at = hisNames.length > 1 ? partOpen : 0; const him = hisNames[at];
      const others = him ? verdict.cited.some((row) => !him.isHis(row) && sayerOfRow(row) && !namedIn(him.name, sayerOfRow(row))) || menKnownIn(value).some((name) => !namedIn(him.name, name)) || schoolsNamed(value).size > 0 : false; // (a sentence that is somebody else's too, or tells of him: the next one carries the name)
      if (him && !others && !ownRemark && !hisNamed.has(at) && verdict.cited.some((row) => him.isHis(row))) { // (CC56 K2 c: never after the writer's own remark)
        const saidHim = namedIn(him.name, value); if (saidHim) hisNamed.add(at);
        if (!saidHim && !SOURCE_MARK_TAIL_RE.test(value) && !opensOnProof(value)) { hisNamed.add(at); const tail = /[.\u061f!\u060c\u061b]\s*$/u.exec(value); value = (tail ? value.slice(0, tail.index) : value).replace(/\s+$/u, '') + SOURCE_MARK + him.name + (tail ? tail[0].trim() : ''); lastMark = shortSourceMark(verdict.cited.find((row) => him.isHis(row) && shortSourceMark(row))) || him.name; namesGiven += 1; }
      }
    }
    // (CC26 B: a table's header goes out with the rule under it -- `tail`, the line that makes a table of the pipes, never judged as text)
    const spokenOut = unmarked === null ? null : sep + unmarked + (current.row && current.tail ? current.tail : ''); // (CC36 C3 a: the unit with its mark not written)
    // CC51 M: everything read of the unit below is the unit with its mark in it, as before; only what is sent differs
    let owes = bare === null ? null : { mark: markNow, stop: '', words: value }; let resumed = '';
    if (markOwed && !markNow && sameLine(current) && (!verdict.cited.length || verdict.cited.some((row) => shortSourceMark(row) === markOwed.mark)) && goesOnTelling(value, markOwed.words)) { // it goes on with the telling: the mark is its own now, or a card of the page right under it names the page
      const due = markOwed; markOwed = null; resumed = due.stop;
      if (!cardPlan.sending.some((row) => shortSourceMark(row) === due.mark)) { const last = /[.\u061f!\u060c\u061b:]\s*$/u.exec(value); const asks = !last || ASKS_END_RE.test(last[0]); bare = asks ? value : value.slice(0, last.index); owes = { mark: due.mark, stop: asks ? '' : last[0].trim(), words: due.words + ' ' + value }; }
    }
    if (spokenOut !== null) { if (!send(spokenOut, sep + value + (current.row && current.tail ? current.tail : ''))) return; }
    else if (bare !== null || resumed) { if (!send(resumed + sep + (bare === null ? value : bare))) return; } // CC51 M (never a row of a table)
    else if (!send(sep + value + (current.row && current.tail ? current.tail : ''))) return;
    if (owes) markOwed = owes;
    if (current.rowState) current.rowState.out = true;
    collectorsHeld += Number(verdict.loneHeld) || 0; // CC40 C1
    released += 1; proseOut = true;
    if (plan && !SUGGESTIONS_UNIT_RE.test(String(value || '').trim())) { if (partAt >= 0) partReleased[partAt] += 1; else countUnplaced(); } // ORDER A2 item 1
    diagnostic?.release(current);
    pendingLabel = null; // ITEM 35-D2 R2: the unit went out whole
    prevHeld = false;
    heldAsking = false; // CC47 L
    if (rulingLost && !opensOnProof(value)) rulingLost = false; // CC55 R2
    if (briefCeiling === true) paraWentOut(current, value); // CC47 B3 (CC48 V: the schools are read from what went out)
    heldUnderHead = 0; // CC33 O1
    pendingSep = '';
    forceNewline = false;
    foldedReleased += ' ' + substanceWords(value).join(' ');
    // C4: a unit released by a hadith proof counts as covered, cited or not.
    if (verdict.proved) unitsProvedHadith += 1;
    if (verdict.provedAsked) provedAsked += 1;
    if (verdict.cited.length || verdict.proved) substantive += 1;
    lastCited = verdict.cited;
    paraSaid += ' ' + value; wentOutNow = { cited: verdict.cited }; // CC52 O
    lastReleased = value;
    if (subjectChecked === true && !SUGGESTIONS_UNIT_RE.test(String(value || '').trim())) toldOf = manBefore(toldOf, value, verdict.cited); // CC46 A
    if (findTargets(value).targets.length || (value.match(QUOTED_RUN_RE) || []).some((run) => foldCarried(run).length >= MIN_CARRIED_LETTERS)) matnsOut += 1;
    for (const row of verdict.cited) {
      if (citedSet.has(row)) continue;
      citedSet.add(row);
      citedOrder.push(row);
    }
    heardStretches(current.body, value, verdict.cited); // CC50 K
    if (schoolPicker && verdict.cited.length && schoolsNamed(value).size) schoolUnits.push({ text: value, rows: [...verdict.cited] }); // CC50 U
    const betweenRows = !!(current.row && table && table.open); // (CC26 B: nothing is put between two rows -- a table's cards wait for its end,
    // and so do a verse card and a suggestions block that were waiting for this unit)
    if (betweenRows) table.plans.push(cardPlan); else emitCards(cardPlan);
    // ITEM B-4: the verse card goes out directly after the unit that quotes its verse.
    if (!betweenRows && pendingVerse && textQuotesVerse(value, pendingVerse.ref)) {
      const waiting = pendingVerse;
      pendingVerse = null;
      if (!send(sepFor(waiting.unit) + waiting.value)) return;
      released += 1;
      countVerse(waiting); // ORDER A2 item 1: a card is text of the part it was written in
      diagnostic?.release(waiting.unit);
    }
    if (!betweenRows && pendingSuggestions && substantive > 0) {
      const waiting = pendingSuggestions;
      pendingSuggestions = null;
      if (!send(sepFor(waiting.unit) + waiting.value)) return;
      released += 1;
      diagnostic?.release(waiting.unit);
    }
  }

  // Keep the original pieces until a citation closes the reported exchange.
  // An interrupted or uncited exchange takes the ordinary per-piece path.
  let dialogue = [];
  const speechTurn = /^(?:[\u0648\u0641]?(?:\u0642\u0627\u0644(?:\u062a|\u0648\u0627|\u062a\u0627|\u0627)?|\u0642\u0644\u062a|\u0642\u0644\u0646\u0627|\u0627\u062c\u0627\u0628(?:\u062a)?|\u0633\u0627\u0644(?:\u062a)?))(?=\s|$)/u;
  const reportFrame = /(?:^|\s)(?:[\u0648\u0628\u0641]?\u062d\u062f\u064a\u062b|[\u0648\u0641]?\u0631\u0648\u064a|[\u0648\u0641]?\u0631\u0648\u0649|[\u0648\u0641]?\u0631\u0648\u0627\u064a\u0647|[\u0648\u0641]?\u0639\u0646|[\u0648\u0641]?\u0633\u0627\u0644)(?=\s)/u;
  // CC55 (2026-12-29): AND ONE THAT OPENS ON "ASKED HIM". MEASURED (reply 188 of the 308): "... that a Bedouin asked him what God had made binding on him? He said: five prayers. He said: is anything more required of me? He
  // said: no, unless you choose to [[1]]" began no exchange, for the verb was read bare of its pronoun: the questions went out and the last answer was held (`askedHim`, the turn's word).
  // Such an exchange is told to its end only where the words of its last answer stand on the page it cites, in their order; else each piece goes its own way, as before.
  const reportAsked = /(?:^|\s)[\u0648\u0641]?\u0633\u0627\u0644(?:\u062a|\u0648\u0627)?(?:\u0647|\u0647\u0627|\u0647\u0645|\u0648\u0647)?(?=\s)/u;
  let himOpened = false; const saidWords = (text) => normalizeArabic(stripCitations(String(text || '')).replace(/[^\p{L}\p{M}\p{N}\s\u2026]+/gu, ' '));
  const answerOnPage = (unit) => { const parts = saidWords(unit.body).replace(speechTurn, ' ').split('\u2026').map((t) => t.replace(/\s+/gu, ' ').trim()).filter(Boolean); return parts.length > 0 && collectCited(unit.body).some((ref) => { const row = byRef.get(ref); if (!row) return false; const page = ' ' + saidWords(pinnedTextOf(row)).replace(/\s+/gu, ' ') + ' '; return parts.every((t) => page.includes(' ' + t + ' ')); }); };
  const insideQuotation = (pieces) => {
    const stack = [];
    for (const ch of pieces.map(piece => piece.body).join(' ')) {
      if (stack.length && ch === stack.at(-1)) stack.pop();
      else if (ch === '"' || ch === '\u00ab' || ch === '\u201c') stack.push(ch === '\u00ab' ? '\u00bb' : ch === '\u201c' ? '\u201d' : ch);
    }
    return stack.length > 0;
  };
  // CC47 L: A TOLD QUESTION AND WHAT ANSWERS IT ARE ONE REPORT. MEASURED (LIVE36 Q3a and Q3b; driven on the release alone): a hadith told with no quotation marks is cut at its
  // question marks. The unit that opens it and the turns of speech after it waited here for the mark that closes the report; the last of it ("so she took them off and gave them
  // to him, and said: ...", with the mark) opens on no turn of speech, so the wait was broken off, the opening was held for want of a source, the turns were held with it, and
  // the end went out with nothing before it. Now, where the exchange has begun (a turn of speech stands after its opening), its last piece still ASKS, and the next unit
  // stands on the same line, that unit is the answer the report owes and is part of it: with a mark of a row it closes the report, which is judged whole as a report in
  // quotation marks is; without one it waits with the rest. The report ends where nothing in it asks any more, at a new line, a heading or a card. An exchange whose opening
  // carries its own mark is as before. No word of the unit is read. (471 saved replies: 21 exchanges begun, each ends on its answer, and no unit after one is taken.)
  const asksOn = (unit) => /[?\u061f]["\u00bb\u201d]?\s*$/u.test(stripCitations(String((unit && unit.body) || '')));
  const sameLine = (unit) => !/\n/u.test(String((unit && unit.sep) || '')) && !/^\s*(?:<|#|\|)/u.test(String((unit && unit.body) || '')) && !unit.row;
  const answersTheReport = (unit) => reportWhole === true && dialogue.length > 1 && asksOn(dialogue.at(-1)) && sameLine(unit) && !collectCited(dialogue[0].body).some((ref) => byRef.has(ref));
  // ... AND A REPORT WHOSE OPENING A CHECK TOOK OUT IS NOT WHOLE. MEASURED (the same drive, and today's own exchanges): judged as one the report passed on its row, and the takhrij
  // lock took out its first sentence -- a chain of narrators, read as a credit no page proves -- so the reader was sent "she said: no; he said: ..." with nobody asked. The
  // question the opening tells must stand in what goes out, else the report is held whole (check, `toldQuestion`: the last words of the opening, as folded text).
  const questionTold = (unit) => normalizeArabic(stripCitations(String(unit.body || ''))).replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/u).filter(Boolean).slice(-3).join(' ');
  const flushDialogue = async () => {
    const waiting = dialogue;
    dialogue = [];
    for (const piece of waiting) await handle(piece);
  };
  /** (CC48 M) The wait is over: the sentence that wanted a mark is given those of the next mark on its line whose rows carry it, and is judged as if the writer had put them there; where none does
   *  it is held for what it was held for. The sentences that waited with it then go the way they would have gone (one of them may wait in its turn). */
  const settleMarks = async () => {
    const all = markWait; markWait = null; if (!all) return;
    const [first, ...rest] = all; first.laterRefs = rest.map((unit) => markRun(unit.body)).find((refs) => refs.length) || [];
    const carried = first.laterRefs.filter((ref) => byRef.has(ref) && carriesUnmarked(first.body, byRef.get(ref)));
    if (carried.length) { const was = released; first.body = withMarks(first.body, carried); await handle(first); if (released > was) marksLent += 1; } else hold(first.wants, first);
    for (const unit of rest) await handlePiece(unit);
    if (markWait) await settleMarks();
  };
  const handlePiece = async (unit) => {
    if (markWait) { // CC48 M: on the same line of text the unit waits with the one before it, until one of them carries a mark; a new line ends the wait
      if (sameLine(unit) || (!/\n/u.test(String(unit.sep || '')) && /^\s*</u.test(String(unit.body || '')))) { markWait.push(unit); if (markRun(unit.body).length) await settleMarks(); return; }
      await settleMarks();
    }
    const folded = normalizeArabic(stripCitations(unit.body));
    const cited = collectCited(unit.body).some(ref => byRef.has(ref));
    if (dialogue.length) {
      if (!/^\s*(?:<|#)/u.test(unit.body) && (speechTurn.test(folded) || insideQuotation(dialogue) || answersTheReport(unit))) {
        dialogue.push(unit);
        if (cited && himOpened && !answerOnPage(unit)) { await flushDialogue(); return; } // CC55
        if (cited) {
          const joined = mergePieces(dialogue);
          toldQuestion = reportWhole === true ? questionTold(dialogue[0]) : ''; // CC47 L
          dialogue = [];
          await handle(joined);
          toldQuestion = '';
        } else if (dialogue.length === 8) await flushDialogue();
        return;
      }
      await flushDialogue();
    }
    const lastMark = [...unit.body.matchAll(/\[\[\d+\]\]/gu)].at(-1);
    const afterMark = lastMark ? unit.body.slice(lastMark.index + lastMark[0].length) : unit.body;
    let himHere = false;
    // (CC32 N1: a part's own question in its heading opens no reported exchange: it is the server's label, not a question the writer reports)
    if (!notCovered && !partQuestionOf(unit.body) && (reportFrame.test(normalizeArabic(afterMark)) || (himHere = askedHim === true && reportAsked.test(normalizeArabic(afterMark))))
      && (/[?\u061f]["\u00bb\u201d]?\s*$/u.test(unit.body) || /(?:\u0642\u0627\u0644(?:\u062a)?|\u0642\u0644\u062a)\s*:/u.test(afterMark) || insideQuotation([unit]))) {
      dialogue.push(unit); himOpened = himHere;
      return;
    }
    mayWait = laterMark === true; await handle(unit); mayWait = false; // (CC48 M)
  };

  // ── CC26 B (2026-12-20): A TABLE PASSES THE RELEASE WHOLE ───────────────────────────────────────────────────────────────────────────────
  // MEASURED (CC25 R2; LIVE10 G1, two questions and a table): every line of the table was a unit of its own. The header and the rows went out, the
  // line of pipes and dashes under the header held nothing to read and was withheld as empty, and the reader was sent rows of pipes that no
  // client draws; a row was also cut at a stop inside a cell. Now:
  //   - consecutive lines that begin with a pipe are ONE BLOCK (the cutter marks each: `row`), and a block is a table once its second line is the
  //     rule -- the client's own test (app.jsx EZ_MD_TABLE_SEP and its column count), so the release and the screen agree on what a table is;
  //   - the rule is STRUCTURE: it goes out in the same send as its header and no check ever reads it;
  //   - the header and every row are judged by the writer's rules as before, each row whole to its line end; a row that is withheld is taken out
  //     whole, so what is left is still a table; a header that is withheld withholds the block (its rows lean on it: `dependent_on_held`);
  //   - nothing is put between two rows: no source mark on a row, and the cards of the rows go out when the table has ended.
  // A line of pipes that heads no table is the line it was, by the path it took before.
  const TABLE_RULE_RE = /^\|?\s*:?-{1,}:?\s*(?:\|\s*:?-{1,}:?\s*)*\|?$/u;
  const tableCells = (line) => { let r = String(line || '').trim(); if (r[0] === '|') r = r.slice(1); if (r.endsWith('|')) r = r.slice(0, -1); return r.split('|').length; };
  const emptyLineBefore = (unit) => /\n[ \t\u00a0]*\n/u.test(String(unit.sep || ''));
  let table = null; // { head: unit, open: false } while a line of pipes waits for the line under it; { open: true, out, plans } once it is a table
  const closeTable = async () => {
    const ended = table;
    table = null;
    if (!ended) return;
    if (!ended.open) { await handlePiece(ended.head); return; }
    cardLead = '\n';
    for (const cardPlan of ended.plans) emitCards(cardPlan);
    cardLead = '';
    // a suggestions block that waited for the first substantive unit, when that unit was a row of this table (a verse card that waited goes
    // out with a later unit that quotes its verse, or at the end, as before)
    if (pendingSuggestions && substantive > 0) {
      const waiting = pendingSuggestions;
      pendingSuggestions = null;
      if (send(sepFor(waiting.unit) + waiting.value)) { released += 1; diagnostic?.release(waiting.unit); }
    }
  };
  const routeUnit = async (unit) => {
    if (markWait && unit.row) await settleMarks(); // CC48 M
    if (!unit.row) { if (table) await closeTable(); return handlePiece(unit); }
    await flushDialogue();
    if (table && emptyLineBefore(unit)) await closeTable(); // (an empty line ends a block)
    if (table && table.open) {
      if (!table.out) { diagnostic?.enter(unit); hold('dependent_on_held', unit); return; }
      return handle({ ...unit, row: true });
    }
    if (table) {
      const head = table.head;
      const rule = String(unit.body || '').trim();
      if (TABLE_RULE_RE.test(rule) && rule.includes('-') && tableCells(rule) === tableCells(stripCitations(String(head.body || '')))) {
        const rowState = { out: false };
        table = { head, open: true, out: false, plans: [] };
        await handle({ ...head, row: true, tail: '\n' + rule, rowState });
        if (table) table.out = rowState.out;
        return;
      }
      table = null;
      await handlePiece(head);
    }
    table = { head: unit, open: false };
  };

  // CC47 B3 (2026-12-27): THE SERVER KEEPS THE COUNT OF THE BRIEF SETTING'S PARAGRAPHS. MEASURED (LIVE36 Q3a: ten paragraphs where the owner's sentence asks for four). Once FOUR
  // paragraphs have gone out a further one waits until it is whole, and goes out only where it cites a row of a man or a work no paragraph sent so far has cited; never more than SIX.
  //   A PARAGRAPH is what stands between two new lines; a run of list items is one (an item opens on a mark, a number or an ordinal: "the first view:", "secondly" -- the readers the release counts them by), and a line that ends on a colon is one with what it leads into (the release joins the two: `pendingLead`). A heading, a row of a table, a card or a verse, the
  //   suggestions and a line of a few words with no mark on it ("and Allah knows best") are none: they are not counted and go the way they went. The server's own lines never come here.
  //   A paragraph is counted where a sentence of it was RELEASED: one that is held whole takes no place.
  //   PARAGRAPHS THAT LEAN on the one before them (the readers a held unit's neighbour is read by: dependentKind, reportsWithNoName) are one with it: they go together or not at
  //   all, so none goes out after the paragraph it leans on was left unsent, and one that leans on the last one sent goes with it while there is a place.
  // The text is not judged here and nothing is held: what is not sent never comes to the checks, and is counted (parasUnsent).
  // CC52B P (2026-12-29): ON A MESSAGE OF TWO OR THREE QUESTIONS THE COUNT IS EACH QUESTION'S OWN. MEASURED (LIVE40 Q5; CC52-evidence/P-MEASURE.txt): such a message had no count at all: twelve paragraphs under the first question and
  // eleven under the second. A question opens at its heading (lib/cc52b-shares.js) and starts its own four and six, with the schools and the senior scholars of its own rows; before any heading, and where the writer writes none, the reply has
  // the sum of them. What still waited when the next question opens is settled there, as at the end of a reply.
  const partsCounted = briefCeiling === true && Array.isArray(partPlaces) && partPlaces.length >= 2; const countHeads = partsCounted ? headsOf(partPlaces.map((one) => one.names)) : null; const countOpened = new Set(); const countAnswered = new Set(); let countPart = -1; let countFloor = 0; const countCited = new Set();
  let schoolsHere = partsCounted ? new Set(partPlaces.flatMap((one) => [...one.schools])) : schoolsWanted;
  let PARAS_FREE = 4; let PARAS_MOST = 6; if (partsCounted) { PARAS_FREE *= partPlaces.length; PARAS_MOST *= partPlaces.length; }
  const parasOut = new Set(); const schoolsTold = new Set(); let parasUnsent = 0; let paraId = 0; let paraNow = null; // { id, units, item, colon, wait } the paragraph the writer is in
  let parasWait = []; let lastUnsent = false; // the paragraphs that wait for the next one's word; the paragraph before this one was not sent
  // the places taken: the paragraphs a sentence of went out, and those a piece of the release still keeps back (a lead-in, a reported exchange) -- held in the end, its place is free again
  const parasKept = () => [...dialogue, ...(markWait || []), pendingReport, pendingLead].filter((piece) => piece && Number.isInteger(piece.para) && piece.para > countFloor);
  const parasTaken = () => new Set([...parasOut, ...parasKept().map((piece) => piece.para)]).size;
  // CC48 C (2026-12-28): SIX IN ALL, AS THE READER COUNTS THEM. MEASURED (LIVE37 Q4: eight on the page, two not sent; CC48-evidence/C-MEASURE.txt): a card stands on a line of its own, so it breaks the
  // writer's paragraph in two for the reader, and the count read the writer's new lines alone: five of his were eight on the page. `broke`: a card went out after the last sentence sent. What
  // stands under it in the same paragraph is one more: it takes a place, and past four it goes only as any other does. A run of list items stays one.
  const breaksOn = cardBreaks === true && briefCeiling === true; let broke = false; if (breaksOn) cardBroke = () => { broke = true; };
  const paraWentOut = (unit, sent) => { if (wanted.length) menOut(sent, unit.body); /* CC49 B1 */ if (breaksOn) { if (broke && Number.isInteger(unit.para) && parasOut.has(unit.para) && unit.inList !== true) unit.para = paraId += 1; broke = false; } if (partsCounted) for (const ref of collectCited(unit.body)) if (byRef.has(ref)) countCited.add(sayerKeyOf(byRef.get(ref))); if (Number.isInteger(unit.para)) { parasOut.add(unit.para); if (briefSchools === true) for (const school of schoolsNamed(sent)) schoolsTold.add(school); } };
  // CC49 B1 (2026-12-28): A PLACE IS KEPT FOR A SENIOR SCHOLAR TOO. MEASURED (CC49-evidence/B-MEASURE.txt; the 308 writers' texts of the captures): the count of six leaves a senior scholar's name off the
  // page in 17, his paragraph the seventh or later. A place of those after the first four is kept for each whose row the writer was handed and no paragraph has told of, that is NAMED (by the
  // names the roster knows him by); a paragraph that cites his row and names nobody tells of him only where none names him and none has cited him. The writer may never tell of him, so what would have gone but for his place is not left out at once: it waits, with all that stands behind it, in the
  // writer's order, until he is told of or the reply ends, and goes then where a place is left. Where places are not enough the judge's order decides (schools the question asks of go before men).
  const menTold = new Set(); const menCited = new Set();
  const menOf = (list) => list.map((refs) => { const own = (Array.isArray(refs) ? refs : []).map(Number).filter((ref) => byRef.has(ref)); const sayers = [...new Set(own.map((ref) => sayerOfRow(byRef.get(ref))).filter(Boolean))];
    return { refs: new Set(own), known: [...new Set(sayers.map((name) => resolveFatwaScholar(name)).filter(Boolean).map((one) => one.name))], family: sayers.filter((name) => !resolveFatwaScholar(name)).map((name) => ownNameWords(name).at(-1)).filter(Boolean) }; }).filter((man) => man.refs.size);
  let wanted = !breaksOn ? [] : partsCounted ? menOf(partPlaces.flatMap((one) => one.seniors)) : Array.isArray(seniorsWanted) ? menOf(seniorsWanted) : [];
  const menNamedIn = (said) => { if (!wanted.length) return []; const plain = stripCitations(String(said || '')); const names = menKnownIn(plain); const words = ' ' + normalizeArabic(plain) + ' '; return wanted.filter((man) => man.known.some((name) => names.includes(name)) || man.family.some((word) => words.includes(' ' + word + ' '))); };
  const menCitedIn = (body) => { const cited = wanted.length ? collectCited(String(body || '')) : []; return wanted.filter((man) => cited.some((ref) => man.refs.has(ref))); };
  const menOut = (sent, body) => { for (const man of menNamedIn(sent)) menTold.add(man); for (const man of menCitedIn(body)) menCited.add(man); };
  let line = []; // what waits, in the writer's order: a paragraph { id, units, item, rest }, or a unit that is none { apart, units }
  const paraLeans = (one) => { const said = stripCitations(String(one.units[0].body || '')); return !!dependentKind(said) || reportsWithNoName(said); };
  // CC48 V (2026-12-28): ...OR WHERE IT NAMES A SCHOOL NO PARAGRAPH SENT SO FAR HAS NAMED. MEASURED (the lead's drive; CC48-evidence/V-MEASURE.txt): the encyclopedia tells the four schools in four
  // paragraphs and is one work, so after an opening and three of them the fourth school's was not sent. Read by the release's own schoolsNamed over the paragraphs that went out and
  // those a piece of the release still keeps back (as the places are counted); a heading or a line of the server's is no paragraph and tells of none. Six stays the most.
  const paraNamesSchool = (all) => { const told = new Set([...schoolsTold, ...parasKept().flatMap((piece) => [...schoolsNamed(stripCitations(piece.body))])]); return all.some((one) => one.units.some((unit) => [...schoolsNamed(stripCitations(unit.body))].some((school) => !told.has(school)))); };
  const paraBrings = (all) => { const told = countPart >= 0 ? countCited : new Set(citedOrder.map(sayerKeyOf)); return all.some((one) => one.units.some((unit) => collectCited(unit.body).some((ref) => byRef.has(ref) && !told.has(sayerKeyOf(byRef.get(ref)))))) || (briefSchools === true && paraNamesSchool(all)); };
  // CC48 C: A PLACE IS KEPT FOR EACH SCHOOL THE QUESTION ASKS OF AND NO PARAGRAPH HAS TOLD YET (its view stands in the rows): the second half of one school's paragraph does not take the
  // fourth school's place. MEASURED: without it the new count lost an asked school in 6 of 19 such replies. With the count of before nothing here is read, and the rule is CC47 B3's.
  const schoolsDue = (all = []) => { if (!breaksOn || !schoolsHere || !schoolsHere.size) return 0; const named = (list) => list.flatMap((unit) => [...schoolsNamed(stripCitations(unit.body))]); const told = new Set([...schoolsTold, ...named(parasKept())]); const due = [...schoolsHere].filter((school) => !told.has(school)); const here = new Set(named(all.flatMap((one) => one.units))); return due.some((school) => here.has(school)) ? 0 : due.length; };
  const paraMayGo = (all) => parasTaken() + all.length + schoolsDue(all) + viewDue(all) <= PARAS_MOST && (parasTaken() < PARAS_FREE || paraLeans(all[0]) || paraBrings(all));
  // CC55 T1 (addendum 2 to CC55, 2026-12-29), on a message of two or three questions alone. MEASURED (CC55-evidence/T1-MEASURE.md, the real turn with a stand-in writer): twelve paragraphs under the first question came of two causes.
  // (1) "The first view: so-and-so ... And X said ... And Y said ..." is an item, and what stands in an item was one with it however many cards broke it: a sentence under a card is one more there too, as in any paragraph; a further item of the run is of the run still.
  // A place is kept for the second view while only the first was told, so the reader is not told of one view of two. (2) Before any question's heading the reply had the sum of its questions' places. From the fifth paragraph on it now waits (`early`)
  // for the next heading: where a later question opens, what waits is the first question's own; where the reply ends with no heading at all, the sum stands as before.
  let secondDue = false; let early = null; let earlyDone = false;
  const opensNoItem = (unit) => partsCounted && unit && unit.opensItem !== true;
  const viewDue = (all) => (partsCounted && secondDue && !all.some((one) => one.view === 1) ? 1 : 0);
  const earlyGo = async (at) => {
    const all = early; early = null; earlyDone = true; if (!all) return;
    if (at >= 0) { PARAS_FREE = 4; PARAS_MOST = 6; schoolsHere = partPlaces[0].schools; wanted = breaksOn ? menOf(partPlaces[0].seniors) : []; }
    for (const unit of all) await underCeiling(unit);
  };
  // CC57 C1: a line of an opened list card goes as any unit goes; once its LAST line has gone, a source card that went out under any of them has broken the paragraph, as one under the card did (CC48 C)
  let cardBrokeIt = false; const routeLine = async (unit) => { const went = await routeUnit(unit); if (unit.card === true && breaksOn) { if (broke) cardBrokeIt = true; if (unit.cardEnd === true) { broke = cardBrokeIt; cardBrokeIt = false; } } return went; };
  const parasGo = async (all) => {
    lastUnsent = false;
    for (const [k, one] of all.entries()) for (const [i, unit] of one.units.entries()) {
      // (CC48 C: a card broke it as it went out: the rest is one more, and passes as one)
      if (breaksOn && broke && i > 0 && unit.card !== true /* CC57 C1: a card's lines are one with it */ && (!one.item || opensNoItem(unit))) { const rest = { ...one, units: one.units.slice(i), ...(one.item ? { item: false, id: paraId += 1, view: -1 } : {}) }; if (!paraMayGo([rest])) { parasStay([rest, ...all.slice(k + 1)]); return; } }
      await routeLine(unit);
    }
  };
  /** CC49 B1: the first of what waits: does it go, stay out, or wait on? `last`: the reply has ended, and nobody else will be told of. */
  const lineHead = (last) => {
    const head = line[0]; if (head.apart) return 'go'; if (lastUnsent && (paraLeans(head) || ofManWhoStayed(head))) return 'stay';
    let left = PARAS_MOST - parasTaken() - viewDue([head]); let kept = 0; let from = 0; const starts = line.map((one, i) => { if (one.apart || i === 0 || line[i - 1].apart || !paraLeans(one)) from = i; return from; });
    const kin = parasKept(); const told = new Set([...menTold, ...kin.flatMap((piece) => menNamedIn(piece.body))]); const cited = new Set([...menCited, ...kin.flatMap((piece) => menCitedIn(piece.body))]); const schools = new Set([...schoolsTold, ...kin.flatMap((piece) => [...schoolsNamed(stripCitations(piece.body))])]);
    const needs = [...[...(schoolsHere || [])].filter((school) => !schools.has(school)).map((school) => [(unit) => schoolsNamed(stripCitations(unit.body)).has(school)]), ...wanted.filter((man) => !told.has(man)).map((man) => [(unit) => menNamedIn(unit.body).includes(man), ...(cited.has(man) ? [] : [(unit) => menCitedIn(unit.body).includes(man)])])];
    const chosen = new Set();
    for (const tells of needs) {
      const at = tells.reduce((found, how) => (found >= 0 ? found : line.findIndex((one) => !one.apart && one.units.some(how))), -1); if (at < 0) { if (!last && left > 0) { left -= 1; kept += 1; } continue; }
      const chain = []; for (let i = starts[at]; i <= at; i += 1) if (!chosen.has(i)) chain.push(i); if (chain.length <= left) { chain.forEach((i) => chosen.add(i)); left -= chain.length; }
    }
    if (chosen.has(0)) return 'go';
    const placed = (n) => (left >= n ? 'go' : left + kept >= n ? 'wait' : 'stay');
    if (parasTaken() < PARAS_FREE || paraLeans(head) || paraBrings([head])) return placed(1);
    if (head.rest) return 'stay';
    let n = 1; while (n < line.length && !line[n].apart && starts[n] === 0) { n += 1; if (paraBrings(line.slice(0, n))) return placed(n); }
    return !last && n === line.length ? 'wait' : 'stay'; // (it brings nobody: it waits for the next one's word, as before)
  };
  const lineRun = async (last) => {
    while (line.length) {
      const word = lineHead(last); if (word === 'wait') return; const one = line.shift();
      if (one.apart) { await routeLine(one.units[0]); continue; } if (word === 'stay') { parasStay([one]); continue; }
      lastUnsent = false; if (!one.rest) broke = false; // (a card under the paragraph before this one breaks nothing here: a lead-in that waits for its next line keeps it)
      for (const [i, unit] of one.units.entries()) { if (broke && i > 0 && unit.card !== true /* CC57 C1 */ && (!one.item || opensNoItem(unit))) { line.unshift({ ...one, units: one.units.slice(i), rest: true, ...(one.item ? { item: false, view: -1 } : {}) }); break; } await routeLine(unit); }
    }
  };
  let casesOut = 0; let casesLoose = 0; const CASES_MOST = 2; // CC55 U2 (loose: one that opens on "if" and says nothing that is due: one place, and only while there is room)
  const QUOTE_CLOSES = /[\u00bb\u201d"}]/u; // CC52 F
  // CC51 T: a sentence given back takes a place of the six, and what stood there is not sent. MEASURED (CC51-evidence/T-MEASURE.txt, turn 154): "and he answered who understood ..." went out alone, its man
  // named in the paragraph before it that was not sent, and read as the words of the man told of last. A paragraph that opens on "and", comes to its
  // "so he said" with nobody named (saysSoOfNobody), and rests on the same man's page as the one before it that stayed, stays with it.
  const menStayed = new Set(); const sayersIn = (one) => [...new Set(one.units.flatMap((unit) => collectCited(String(unit.body || '')).filter((ref) => byRef.has(ref)).map((ref) => sayerOfRow(byRef.get(ref)))).filter(Boolean))];
  const ofManWhoStayed = (one) => { if (rowCredits !== true || !lastUnsent || !saysSoOfNobody(one.units[0].body)) return false; const men = sayersIn(one); return men.length > 0 && men.every((name) => menStayed.has(name)) && !men.some((name) => namedIn(name, one.units.map((unit) => stripCitations(String(unit.body || ''))).join(' '))); };
  const parasStay = (all) => { if (all.length) { parasUnsent += all.length; if (ear === true) for (const one of all) earUnsent.push(earOf(one.units)); if (rowCredits === true) { if (!lastUnsent) menStayed.clear(); for (const one of all) for (const name of sayersIn(one)) menStayed.add(name); } lastUnsent = true; } };
  /** The waiting paragraphs, once the next one is known not to lean on them: they went out already where they brought somebody, so here they stay. */
  const parasSettle = () => { const all = parasWait; parasWait = []; parasStay(all); };
  const paraClose = async () => {
    const one = paraNow; paraNow = null;
    if (!one || !one.wait) return;
    if (wanted.length) { line.push(one); await lineRun(false); return; } // CC49 B1
    const leans = paraLeans(one);
    if (leans && parasWait.length) { const all = [...parasWait, one]; if (parasTaken() + all.length + schoolsDue(all) + viewDue(all) <= PARAS_MOST && paraBrings(all)) { parasWait = []; await parasGo(all); } else parasWait = all; return; }
    parasSettle();
    if ((leans || ofManWhoStayed(one)) && lastUnsent) { parasStay([one]); return; }
    if (paraMayGo([one])) { await parasGo([one]); return; }
    parasWait = [one];
  };
  /** CC52B P: the next question opens: what waited under the one before is settled, and the count begins again. */
  const questionOpens = async (at, opened) => {
    await paraClose(); await lineRun(true); parasSettle(); if (countPart < 0 && at > 0 && paraId > 0) countAnswered.add(0); /* CC55 T1: what stood before any heading was the first question's answer */ const own = partPlaces[at]; countPart = at; opened.add(at); countFloor = paraId; PARAS_FREE = 4; PARAS_MOST = 6; broke = false; lastUnsent = false; casesOut = 0; casesLoose = 0; secondDue = false; earlyDone = true;
    for (const told of [parasOut, schoolsTold, menTold, menCited, menStayed, countCited]) told.clear(); schoolsHere = own.schools; wanted = breaksOn ? menOf(own.seniors) : [];
    if (opened === countOpened) { for (const noun of Object.keys(kindOrdinals)) delete kindOrdinals[noun]; ordinalsOut = 0; markedOrdinals.clear(); heldKind = null; } // CC55 T1: under its own heading a question's views are numbered from the first
  };
  const underCeiling = async (unit) => {
    if (partsCounted) { const at = countHeads.of(unit && unit.body, countPart, countOpened); if (at >= 0 && !countOpened.has(at)) { await earlyGo(at); await questionOpens(at, countOpened); } }
    if (early) { // CC55 T1
      const said = String((unit && unit.body) || ''); if (/^\s*</u.test(said) && SUGGESTIONS_UNIT_RE.test(said.trim())) await earlyGo(-1);
      else { const at = /\n/u.test(String(unit.sep || '')) && !unit.row && !/^\s*[<#]/u.test(said) ? countHeads.answeredIn(stripCitations(said).trim(), (i) => i === 0) : -1; if (at < 0) { early.push(unit); return undefined; } await earlyGo(at); await questionOpens(at, countAnswered); }
    }
    const body = String((unit && unit.body) || ''); const bare = stripCitations(body).trim(); const newLine = !paraNow || /\n/u.test(String(unit.sep || '')) || (breaksOn && broke && !paraNow.wait && (!paraNow.item || partsCounted) && !paraNow.colon); // (CC48 C; CC55 T1: in an item too)
    // CC57 C1 (2027-01-01): THE LINES OF A LIST CARD PASS THE COUNT AS THE CARD DID. MEASURED (CC57-evidence/C1-MEASURE.md): a card the writer wrote takes no place of the six -- it waits with its paragraph or goes
    // straight -- but opened, its title closed the paragraph before it and its items were one paragraph more: past the fourth the whole list was left unsent (turns 25, 215, 226, 299) and the paragraph after it lost its place (69, 207, 258).
    if (typeof cardLines === 'function' && unit.card === true) { if (paraNow && paraNow.wait) { paraNow.units.push(unit); return undefined; } if (line.length) { line.push({ apart: true, units: [unit] }); return undefined; } return routeLine(unit); }
    // a card the writer wrote is of the paragraph it stands in: it waits with it where that waits (the block of suggestions is of none)
    if (/^\s*</u.test(body) && !SUGGESTIONS_UNIT_RE.test(body.trim())) { if (paraNow && paraNow.wait) { paraNow.units.push(unit); return undefined; } if (line.length) { line.push({ apart: true, units: [unit] }); return undefined; } return routeUnit(unit); }
    const apart = !!unit.row || /^\s*[<#]/u.test(body) || (newLine && (isHeadingUnit(body) || isPlainTitleUnit(body) || (bare.split(/\s+/u).length < 5 && !/[:\uff1a]$/u.test(bare) && !collectCited(body).some((ref) => byRef.has(ref)))));
    if (apart) { await paraClose(); if (line.length) { line.push({ apart: true, units: [unit] }); await lineRun(false); return undefined; } parasSettle(); return routeUnit(unit); }
    if (partsCounted && newLine && countPart >= 0) { const at = countHeads.answeredIn(bare, (i) => i === countPart || countOpened.has(i) || countAnswered.has(i)); if (at >= 0) await questionOpens(at, countAnswered); }
    const item = newLine && (/^\s*(?:[-*\u2022]|\p{Nd}+\s*[.)\-])\s/u.test(body) || kindOrdinalOf(bare) !== null || renumberOrdinal(bare, 0).ordinal);
    const joins = limitsJoin === true && newLine && !item && !!paraNow && !!paraNow.said && limitsTheOneBefore(bare, paraNow.said); if (joins) unit.inList = true; // CC55 B (a card under the one before breaks nothing here)
    const place = partsCounted && item ? ordinalPlaceOf(bare) : -1; const ofRun = partsCounted && item && place < 0 && paraNow && Number.isInteger(paraNow.run) && !paraNow.wait ? paraNow.run : null; // CC55 T1: (a mark of a list goes on with its run)
    // CC55 U2: a case of its own goes while there is a place of the six, before what waits and says the ruling again; one paragraph more for it where the six are taken
    const itsCase = caseKept === true && !joins && newLine && !item && !!paraNow && !paraNow.colon && !(partsCounted && countPart < 0 && !earlyDone) && (parasTaken() >= PARAS_FREE || paraNow.wait || parasWait.length > 0) && opensOnACase(bare) && (rulesACase(bare) ? casesOut < CASES_MOST : casesLoose < 1 && parasTaken() < PARAS_MOST - 1);
    // (and one that limits the paragraph it is joined to -- "except if she is pregnant" -- goes with that paragraph, where that one waits: MEASURED, CC55-evidence/U2-MEASURE.md, in the sixth place 40 of 100 fell with it)
    if (caseKept === true && joins && paraNow.wait && !wanted.length && !paraLeans(paraNow) && casesOut < CASES_MOST && parasTaken() < PARAS_MOST) { parasSettle(); lastUnsent = false; casesOut += 1; paraNow.wait = false; for (const held of paraNow.units.splice(0)) await routeUnit(held); }
    if (itsCase) { await paraClose(); parasSettle(); lastUnsent = false; if (rulesACase(bare)) casesOut += 1; else casesLoose += 1; paraNow = { id: paraId += 1, units: [], item: false, colon: false, view: place, wait: false }; }
    else if (newLine && !joins && !(paraNow && (paraNow.colon || (item && paraNow.item)))) {
      if (partsCounted && countPart < 0 && !earlyDone && ofRun === null && parasTaken() >= 4) { early = [unit]; return undefined; } // CC55 T1 (2)
      const run = partsCounted && !item && paraNow && !/\n/u.test(String(unit.sep || '')) ? (paraNow.item ? paraNow.id : paraNow.run) : null;
      await paraClose(); paraNow = ofRun !== null ? { id: ofRun, units: [], item, colon: false, wait: false } : { id: paraId += 1, units: [], item, colon: false, ...(run === null || run === undefined ? {} : { run }), view: place, wait: parasTaken() >= PARAS_FREE || parasWait.length > 0 || line.length > 0 || parasTaken() + 1 + schoolsDue() + viewDue([{ view: place }]) > PARAS_MOST }; if (!paraNow.wait) lastUnsent = false;
    }
    if (place === 0) secondDue = true; else if (place > 0) secondDue = false;
    if (item) paraNow.item = true;
    if (partsCounted && item) unit.opensItem = true;
    if (breaksOn && paraNow.item && (item || !partsCounted)) unit.inList = true;
    paraNow.colon = /[:\uff1a]$/u.test(bare);
    unit.para = paraNow.id; if (limitsJoin === true) paraNow.said = String(paraNow.said || '') + ' ' + body;
    if (paraNow.wait) { paraNow.units.push(unit); return undefined; }
    return routeUnit(unit);
  };

  // CC55 R2: the proof that waited goes out after the sentence that rules; before the next heading, the reader's chips or the end it goes as it did before.
  const proofsOut = async () => { if (!proofWaits.length) return; proofsGo = true; for (const one of proofWaits.splice(0)) await handle(one); proofsGo = false; };
  // CC55 T4 (addenda 3 and 4, 2026-12-29): A RUN OF HADITHS, ONE TO A LINE. What goes out is a line that holds a hadith, whole, with the line above it that says who narrates it; a line that holds none -- an opening, a heading, a verse, an
  // explanation, words of advice -- is not sent and is counted (parasUnsent), and so is a hadith past `most`. Where the writer tells no hadith at all, what he wrote goes the way it goes on any turn: the word that none was found is said.
  const run = hadithRun ? { units: [], state: '', lead: [], aside: [], told: 0 } : null;
  const holdsHadith = (body) => findTargets(body).targets.length > 0 || ([...String(body).matchAll(/[\u00ab\u201c"]([^\u00ab\u00bb\u201c\u201d"]+)[\u00bb\u201d"]/gu)].some((one) => one[1].trim().split(/\s+/u).length >= 3) && collectCited(body).some((ref) => isHadithPage(byRef.get(ref))));
  const runAside = (units) => { if (!units.length) return; if (run.told > 0) { parasUnsent += 1; if (ear === true) earUnsent.push(earOf(units)); } else run.aside.push(units); };
  const runLineEnds = () => { const units = run.units; run.units = []; if (!units.length) return; if (run.state === '' && leadsToHadith(units.map((unit) => stripCitations(unit.body)).join(' '))) { runAside(run.lead); run.lead = units; } else runAside(units); };
  const underRun = async (unit) => {
    const body = String((unit && unit.body) || '');
    if (SUGGESTIONS_UNIT_RE.test(body.trim())) { runLineEnds(); run.state = 'over'; if (run.told === 0) await runEnds(); return routeUnit(unit); }
    if (/\n/u.test(String(unit.sep || '')) || (!run.state && !run.units.length)) { runLineEnds(); run.state = ''; }
    if (run.state === 'told') return routeUnit(unit);
    run.units.push(unit); if (run.state === 'over' || !holdsHadith(body)) return undefined;
    const units = [...run.lead, ...run.units]; run.lead = []; run.units = [];
    if (hadithRun.most > 0 && run.told >= hadithRun.most) { run.state = 'over'; runAside(units); return undefined; }
    if (run.told === 0 && run.aside.length) { parasUnsent += run.aside.length; if (ear === true) for (const one of run.aside) earUnsent.push(earOf(one)); run.aside = []; }
    const before = released; run.state = 'told'; for (const one of units) await routeUnit(one);
    if (released > before) run.told += 1; else if (weakNow) run.state = 'over'; weakNow = false;
    return undefined;
  };
  const runEnds = async () => { runLineEnds(); runAside(run.lead); run.lead = []; if (run.told > 0) return; const all = run.aside; run.aside = []; for (const units of all) for (const unit of units) await routeUnit(unit); };
  const takeUnit = async (unit) => {
    if (run) return underRun(unit);
    if (markWait && /\n/u.test(String(unit.sep || ''))) await settleMarks(); /* CC48 M */
    if (proofWaits.length && (isHeadLine(String(unit.body || '')) || SUGGESTIONS_UNIT_RE.test(String(unit.body || '').trim()))) { await proofsOut(); }
    if (rulingLost && isHeadLine(String(unit.body || ''))) rulingLost = false;
    const taken = await (briefCeiling === true ? underCeiling(unit) : routeUnit(unit)); if (proofWaits.length && !rulingLost) await proofsOut();
    return taken;
  };
  // CC51 L: a hadith alone on its line, with no mark: the row the unit before it cites is its citation where it holds the words whole; else it waits for the unit after it and asks that one's. What goes on goes in the writer's order.
  let refsBefore = []; let hadithWaits = null;
  const lendTo = (unit, own, refs) => { const ref = refs.find((n) => byRef.has(n) && rowHoldsHadith(pinnedTextOf(byRef.get(n)), own, byRef.get(n).kind === 'lib_book' ? [byRef.get(n).bookTitle, byRef.get(n).author].join(' ') : '')); if (ref === undefined) return false; unit.body = withMarks(unit.body, [ref]); refsBefore = [ref]; linesLent += 1; return true; };
  const withNeighbour = (unit) => {
    if (hadithByNeighbour !== true || notCovered) return [unit];
    const body = String((unit && unit.body) || ''); const refs = collectCited(body); const before = [];
    if (hadithWaits) { const { unit: first, own } = hadithWaits; hadithWaits = null; if (!lendTo(first, own, refs)) refsBefore = []; before.push(first); }
    const own = unit.row ? null : hadithAlone(body);
    if (own) { if (!lendTo(unit, own, refsBefore)) { hadithWaits = { unit, own }; return before; } } else if (!leadsIn(body)) refsBefore = refs;
    return [...before, unit];
  };

  const enqueue = (units) => {
    diagnostic?.enqueue(units); if (toldBrackets === true) { inOrder.push(...units); if (heardMore) { const go = heardMore; heardMore = null; go(); } } // CC52B H
    for (const arrived of units) chain = chain.then(async () => { for (const unit of withNeighbour(arrived)) await takeUnit(unit); });
    return chain;
  };

  // R3: the cutter is fed the raw text up to the marker, never past it. A tail that may be the start
  // of the marker still arriving waits for the next delta.
  const feed = () => {
    const at = raw.indexOf(BW2_NOT_COVERED_MARKER);
    if (at >= 0) {
      // At once, not through the queue: a unit still queued or still being checked is not released.
      markNotCovered('raw-stream-marker');
      fed = raw.length;
      return;
    }
    let safe = raw.length;
    for (let k = Math.min(BW2_NOT_COVERED_MARKER.length - 1, raw.length); k > 0; k -= 1) {
      if (BW2_NOT_COVERED_MARKER.startsWith(raw.slice(raw.length - k))) { safe = raw.length - k; break; }
    }
    if (safe > fed) {
      const fresh = raw.slice(fed, safe); const units = cutter.push(marksIn ? marksIn.push(fresh) : fresh);
      if (hadithAhead && released === 0 && !dead && QUOTE_CLOSES.test(fresh)) hadithAhead([...units.map((unit) => unit.body), cutter.open].join('\n')); // CC52 F
      enqueue(units); fed = safe;
    }
  };
  let markerSeen = false;

  return {
    push(delta) {
      if (markerSeen) return;
      raw += String(delta == null ? '' : delta);
      markerSeen = raw.includes(BW2_NOT_COVERED_MARKER);
      feed();
    },
    async end() {
      if (!markerSeen && fed < raw.length) { enqueue(cutter.push(marksIn ? marksIn.push(raw.slice(fed)) : raw.slice(fed))); fed = raw.length; }
      if (marksIn && !markerSeen) enqueue(cutter.push(marksIn.end())); // (CC46 K: a mark the end of the stream cut)
      const rest = cutter.end(); noMore = true; await enqueue(rest);
      if (hadithWaits) { const last = hadithWaits.unit; hadithWaits = null; await takeUnit(last); } // CC51 L: nothing came after it
      if (run) await runEnds(); // CC55 T4
      if (briefCeiling === true) { await earlyGo(-1); await paraClose(); await lineRun(true); parasSettle(); } // CC47 B3: what still waits at the end (CC49 B1: and what waited for a place)
      await closeTable(); // (CC26 B: a table the writer ended on)
      await flushDialogue();
      await settleMarks(); await flushDialogue(); // CC48 M
      await proofsOut(); // CC55 R2
      if (pendingReport) { hold(notCovered ? 'not_covered' : 'incomplete_sentence', pendingReport); pendingReport = null; }
      if (pendingLead) { hold(notCovered ? 'not_covered' : 'dangling_lead_in', pendingLead); pendingLead = null; }
      if (markOwed) { const last = payMark(); send(last); } // CC51 M
      dropHeading();
      // (ORDER A2 item 1: the name of the open part waits one step longer when a verse card written under it is about to go out)
      // CC45 V (2026-12-27): where the turn asked for it (`verseStrict`), a verse card that reached the end goes out only where what was RELEASED quotes
      // its verse (the mushaf's own refs, as under a unit) or names it by sura and number (textNamesVerse); else it is dropped and counted.
      const verseGoes = !!pendingVerse && substantive > 0 && (verseStrict !== true || textQuotesVerse(text, pendingVerse.ref) || textNamesVerse(text, pendingVerse.ref));
      if (pendingPart && !(verseGoes && partAt >= 0 && pendingVerse.part === partAt)) { hold('empty_heading', pendingPart.unit); pendingPart = null; }
      // ITEM B-4 (brain35, 2026-11-06): a verse card whose verse no released unit quoted goes out where the writer put it,
      // at the end of the answer -- «else left where it is», never dropped for want of a citation.
      if (verseGoes) {
        const waiting = pendingVerse;
        pendingVerse = null;
        if (flushPartHeading() && send(sepFor(waiting.unit) + waiting.value)) { released += 1; countVerse(waiting); diagnostic?.release(waiting.unit); }
      } else if (pendingVerse) { if (substantive > 0) versesDropped += 1; /* CC45 V */ hold('empty', pendingVerse.unit); pendingVerse = null; }
      if (stretchHeld.size) settleStretches(); // CC50 K (before the turn reads the summary: a card that waits is a card of the turn already)
      if (!cardsLate) sendWaitingCards(); // CC43 K2: after the last paragraph (CC45 E: or by the turn's own call, after its last line of words -- sendWaiting)
      return this.summary();
    },
    /** Send a whole server-owned line (the not-covered sentence, a footer). Always an append. */
    append(line, sep = '\n\n') {
      const value = String(line || '');
      if (!value) return !dead;
      return send((text ? sep : '') + value);
    },
    /** CC50 U: the page's own sentence of an asked school the answer has not told, word for word under the school's name, with the page's card; false where no single sentence of a page passes, or
     *  where the release's own check does not let it out as it stands. Called when the answer has ended. */
    async giveSchool(school, label) {
      const own = schoolPicker && !dead && text ? schoolPicker({ school, question, rows, told: schoolUnits, textOf: pinnedTextOf }) : null; if (!own) return false;
      const line = label + ': \u00ab' + own.text.replace(/\s*[.\u061f!]+$/u, '') + '\u00bb.';
      const verdict = await check(line.slice(0, -1) + ' [[' + own.row.ref + ']].');
      if (!verdict.ok || verdict.text !== line || !verdict.cited.includes(own.row) || !send('\n\n' + line)) return false;
      released += 1; if (!citedSet.has(own.row)) { citedSet.add(own.row); citedOrder.push(own.row); }
      if (cardsLate && !lateCalled && owedCards.has(own.row)) waitingCards.add(own.row); // (its card, where none was sent for it yet, goes out with those that wait)
      return true;
    },
    /** CC45 E: the cards that waited, sent by a call of its own -- the turn makes it once, after its last line of words. Nothing where the turn did not ask for it. */
    sendWaiting() {
      if (cardsLate && !lateCalled) { lateCalled = true; sendWaitingCards(); }
      return this.summary();
    },
    summary() {
      // CC45 E: the cards that wait for the turn's own call (none where the turn did not ask for it, once the call is made, or on a dead stream)
      const late = cardsLate && !lateCalled && !dead ? citedOrder.filter((row) => waitingCards.has(row) && owedCards.has(row)) : [];
      const lateAll = late.length; if (ownFirst && lateAll) late.splice(0, lateAll, ...waitingNow()); const lateLeft = lateAll - late.length - alikeLeft; // CC46 C: those the places left are given to
      return {
        text, released, held, substantive, cardsSent, readerCards: [...readerCards], holds: { ...holds },
        openings: [...openings], // CC26 H: one closed word (BW2_OPENING_RULES) for each hold under dependent_opening, in the order held
        ...(namesGiven > 0 ? { namesGiven } : {}), // CC55 U4
        ...(ear === true ? { ear: { held: [...earHeld], unsent: [...earUnsent], written: raw } } : {}), // CC55 U5
        sourceMarks, markedRows: [...markedRows], // ITEM B-4 (brain35, 2026-11-06)
        ...(spoken === true ? { marksUnwritten } : {}), // CC36 C3 a / L: a spoken turn's count of marks not written (no such key on a written turn)
        ...(verseStrict === true ? { versesDropped } : {}), // CC45 V (a key on the turn that asked for the rule alone)
        ...(parasUnsent > 0 ? { parasUnsent } : {}), // CC47 B3 (likewise)
        ...(run ? { hadithsTold: run.told } : {}), // CC55 T4
        ...(untoldSchools.size > 0 ? { untoldSchools: [...untoldSchools] } : {}), // CC48 X
        ...(marksLent > 0 ? { marksLent } : {}), ...(linesLent > 0 ? { linesLent } : {}), ...(nobodysHeld > 0 ? { nobodysHeld } : {}), // CC48 M
        ...(sayersWritten > 0 ? { sayersWritten } : {}), // CC47 N (a key only where the count is over zero)
        ...(absentForms.length ? { namedHeld } : {}), // CC45 N3 (a key on the turn that handed the names alone)
        ...(collectorsHeld > 0 ? { collectorsHeld } : {}), ...(marksWhole > 0 ? { marksWhole } : {}), ...(marksToCard > 0 ? { marksToCard } : {}), // CC40 C1, C2 (a key only where the count is over zero)
        // CC43 K (the log; an adult's written turn alone -- no such key elsewhere): the cards sent after the last paragraph; the cards owed to a row no
        // sentence supported (never shown); the supported cards the turn's ceiling left out
        ...(cardsWide ? { cardsAtEnd, cardsNeverSupported: [...owedCards.keys()].filter((row) => !waitingCards.has(row)).length, cardsOverCeiling: cardsOverCeiling + lateLeft } : {}),
        heldBeforeFirst, takhrijLookups, takhrijMs, takhrijMatched, unitsProvedHadith,
        cited: [...citedOrder], proofs: [...proofs], dead, notCovered,
        ...(headRule === true || (headWhole === true && headsCleaned > 0) ? { headsCleaned } : {}), // (CC34 H2: with CC33 O's row off, a head part H cleaned is still counted; none cleaned: no count, as before) // CC33 O3: the heads this release cleaned (the turn's word; with the row off the summary is as before)
        // ORDER A2 item 1: per part the writer answers, whether its name opened it and how many units went out while it was open; the
        // units that went out under no part; the part open when the writer stopped (null: no plan's parts this turn)
        parts: plan ? { opened: [...partOpened], released: [...partReleased], unplaced, trailing: [...partTrailing], before: [...partBefore], questions: [...allowanceNames], deferred: deferredUnits, openAtEnd: partAt } : null,
        // ITEM r2-6 -- 2026-10-17 brain-line R2: the encyclopedia rows whose card went out (null: this turn shows no such card at all).
        encyclopediaShown: cards && cards.encyclopediaCards ? [...shownEncycRows] : null,
        // CC45 E: the cards that wait for the turn's call are counted and named as that call sends them
        ...(late.length ? { cardsSent: cardsSent + late.length, readerCards: [...readerCards, ...late], cardsAtEnd: cardsAtEnd + late.length,
          encyclopediaShown: cards && cards.encyclopediaCards ? [...shownEncycRows, ...late.filter((row) => row && row.kind === 'encyclopedia')] : null } : {}),
      };
    },
    get text() { return text; },
    get dead() { return dead; },
    /** CC28 T3: everything the writer wrote to this releaser, as it wrote it (read for a count; never sent) */
    get written() { return raw; },
  };
}
