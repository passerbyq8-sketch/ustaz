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

import { directMatchFloor } from './fatwa-title.js';
import { explicitNarrations, retainedNarrations, hasBrokenCutSentence, cleanRenderedPunctuation, j3TransmittedCollectorClause, insertJ3TransmissionAt, stripJ3TransmissionTail, ruleJ1On, ruleJ3On, ruleJ5On, ruleK3On, ruleE1On, ruleE2On } from './bw2-narration-context.js';
import { normalizeReaderMarks, BRIEF_ANSWER_HEAD } from './full-fatwa.js';
import { canShowRerankCard } from './rerank/card.js';
import {
  collectCited, stripCitations, dropOrphanRefNumbers, isToolAnnouncement, reviewerEvidence,
  pickReaderCards, pickBookCards, pickEncyclopediaCards, composeSourceList,
} from './free-brain/loop.js';
import { reviewAnswer, sentenceIntegrity, frameQadaDisagreement, frameHadithGradeDisagreement, stripReaderTags, frameNamesProphet, sentenceSupportedByText } from './output-reviewer.js';
import { canonicalQuranPhrase, findQuranAll, quranRunsIn } from './frozen-text.js'; // ITEM B-4 (brain35, 2026-11-06): the mushaf's own refs for a verse card
import { verseQuotations, wholeVerseOf, wordGrams, repeatsWords, cutQuotation, verseReference } from './verse-shown.js'; // ORDER CC7 (2026-12-09), cure F1
import { lockTakhrij, dropUnsourcedGrades, bareGradeSpans, carriesGeneralSpeakerGrade, takhrijSpans } from './takhrij-lock.js';
import { stripUnownedSourceCards } from './finalized-sse-writer.js';
import { COLON_RE } from './colon-preamble.js';
import { findTargets, atomCarriesMatn, atomMatnIs, foldArabic, storedRecordSentence, parentheticalSlot, sourceNarrationTails, isShortQuote, SHORT_QUOTE_WORDS } from './takhrij.js';
import { TAKHRIJ_LADDER, NOT_RAISED, ladderRowFor } from './takhrij-ladder.js'; // ORDER BRAIN-D B2, rule P0A
import { b2RowCollectorWords, B2_ROW_COLLECTOR_LEAD, B2_REFERRAL_PARTIES, b2RowGradeWords, b2NoLinkSourceLine, b2WorkshopLabel, b2PossessiveOpening, b2PointingWord, b2Reanchor, b2MarkSeat, b2SameCardPlace, B2_REWRITE_MAX } from './braind-b2.js'; // ORDER BRAIN-D B2, rules P0A, P0C and P0D
import { normalizeArabic } from './route-classify.js';
import { citationSectionOn, citationContext, classifyFramingUnit, verifyOwnSearchAbsence, findBelongingRefs, pairedRowSupportsUnit, rowSupportsReportedClaim, rowMatchesEncyclopediaTitle, parseSectionOrdinal, sectionHeadingRank, isSectionClosingTransition, startsStructuredSeriesItem, verifySectionHeadingClaim, isProofUnit, isProofReasoningUnit, G5_KIND_NOUNS } from './citation-section.js';
import { b1ReferralUnit, b1WithoutReferralMark } from './braind-b1.js'; // ORDER BRAIN-D B1, rule D3
// ITEM C5 -- 2026-10-15 brain-line: the books the app knows, and the sentence that attributes to one.
import { attributedBooks, SHORT_NAMES, unretrievedBooks } from './named-books.js';
import { stripOpeningConjunction, stripDanglingAlso } from './opening-conjunction.js';
import { namesBannedSchool } from './free-brain/instructions.js'; // ITEM 35 J (brain35-5e): the banned-school words
import { comparativeBook, licensesOwnSchool, schoolOfKey, schoolOfRow } from './madhhab-books.js';
import { sentenceNamesRemovedPerson } from './removed-sources.js';
import { isFatwaKindBook, bookIdOf, authorRoleOf } from './free-brain/compiled-fatwa-books.js'; // ITEM 35-D2 R1 (brain35-2 F7): the catalogue kind, by id
import { LIB_CATALOG } from './data/lib-catalog.js'; // ITEM 35-D6 (brain35-5d F-D6a): the work a book row is bound to, for its short name
import { resolveFatwaScholar } from './fatwa-contract.js'; // ITEM 35-D2 R1 (brain35-2 F7): the roster, for a scholar's own book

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
const F1_VERSE_TAG_RE = /<\s*verse\b[^>]*>/giu; // ORDER CC7, cure F1: every verse card a piece sends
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

/**
 * Where the unit that starts at s[0] ends (exclusive), or -1 when more text is needed first.
 * `s` starts with a non-space character.
 */
export function findUnitEnd(s, final = false) {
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
export function createUnitCutter(pinnedRefs = null) {
  let buf = '';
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
      const end = findUnitEnd(rest, final);
      if (end < 0) break;
      const body = rest.slice(0, end).replace(/[ \t\u00a0]+$/u, '');
      buf = rest.slice(end);
      // Route malformed chip blocks back through the ordinary prose cutter. This
      // keeps a citation on a later line from licensing an earlier uncited claim.
      if (SUGGESTIONS_UNIT_RE.test(body) && !shortSuggestions(body)) {
        const prose = body.replace(/<\/?\s*suggestions\b[^>]*>/giu, '');
        buf = lead + prose + buf;
        continue;
      }
      if (body) units.push({ sep: lead, body });
      else if (!buf) break;
    }
    if (final) buf = '';
    return units;
  };
  return {
    push(delta) { buf += String(delta == null ? '' : delta); return drain(false); },
    end() { return drain(true); },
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
// ORDER CC10, change G2 (BRAIND2_GR2, default on; off: the reader above, as it stood): THE GRADE READER READS WHOLE WORDS. The reader
// above has no word edge: it found a grader's verb inside the common word for "its place" (R3-C02 p6 after its first repair), and so
// could close a rule on a paragraph that states no grade. Here every shape begins where a word begins and a grade word ends where
// its word ends. What may stand joined before a shape is Arabic's own closed class of joined particles and nothing else: the
// conjunctions, the one-letter prepositions, the article, and before a verb the letter of the imperfect; the grade word may carry its
// own endings of case, gender and number. No word is added and no sentence frame: the shapes are the ones above, word for word.
// THE ONE VERB WITH A SECOND, COMMON MEANING (the fourth grade's verb is also the everyday verb "to put") is read as a grader's verb only where it governs a report: a noun of report stands before it in its clause, or is the word after it.
// The nouns of report and the clause are those of change G1 (lib/researcher/paragraphs.js): a clause ends at a sentence mark, a colon
// or a quotation mark, never at a comma. The other three verbs are read as before, also where they are said of a jurist's view; so
// are the verbal nouns after a one-letter preposition ("judged it weak", "judged it fabricated"), which the reader above read too.
// After a head word (this, the hadith, its chain, that it ...) a grader's verb is read with no word after it ("... that he graded it hasan,").
const GRADE_CLAIM_WORD_RE = /(?:(?<!\p{L})(?:[وف]?(?:[بك]?ال|لل|[بلك])?(?:هذا|حديث|إسناده|سنده|حكمه|درجته|أنه)|[وف]هو)\s+(?:حديث\s+)?(?:(?:صحيح|ضعيف|حسن|موضوع)(?:ا|ة|ان|ين|تان|تين)?|لا\s+يصح|لا\s+يثبت|لا\s+أصل\s+لها?|(?:ضعفه|صححه|حسنه))(?!\p{L})|(?<!\p{L})[وف]?(?:[يتن]?(?:ضعفه|صححه|حسنه)|[بل](?:ضعفه|حسنه|وضعه)|(?:[يتن]|[بل]?ال)?حكم\s+بصحته)\s+\S+|\u00b7\s*(?:صحيح|ضعيف|حسن|موضوع)(?:ا|ة|ان|ين|تان|تين)?(?!\p{L}))/u;
const GRADE_CLAIM_PUT_RE = /(?<!\p{L})[وف]?وضعه\s+\S+/gu;
const GRADE_REPORT_NOUN_RE = /(?<!\p{L})[وف]?(?:[بك]?ال|لل|[بلك])?(?:(?:حديث|خبر|أثر|اثر|روايت|إسناد|اسناد|سند)(?:ان|ين)|(?:أحاديث|احاديث|أخبار|اخبار|آثار|روايات|أسانيد|اسانيد)(?:ه|ها|هما|هم)?|(?:حديث|خبر|أثر|اثر|رواية|روايت|إسناد|اسناد|سند)(?:ه|ها|هما|هم)?)(?!\p{L})/u;
const GRADE_CLAUSE_END_RE = /[.!?:\u061f\u061b\n\u00ab\u00bb\u201c\u201d\uff1a"]/u;
export function carriesGradeClaim(text, env = process.env) {
  const t = String(text || '').replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/gu, '');
  if (String(env?.BRAIND2_GR2 ?? '').trim().toLowerCase() === 'off') return GRADE_CLAIM_RE.test(t);
  if (GRADE_CLAIM_WORD_RE.test(t)) return true;
  for (const m of t.matchAll(GRADE_CLAIM_PUT_RE)) {
    let a = m.index;
    while (a > 0 && !GRADE_CLAUSE_END_RE.test(t[a - 1])) a--;
    if (GRADE_REPORT_NOUN_RE.test(t.slice(a, m.index)) || GRADE_REPORT_NOUN_RE.test(m[0].replace(/^\S+\s+/u, ''))) return true;
  }
  return false;
}
/** The schools (hanafi, maliki, shafii, hanbali) a text names. */
export function schoolsNamed(text) {
  return new Set(schoolKeysIn(normalizeArabic(String(text || ''))).map(schoolOfKey).filter(Boolean));
}

// The researcher cites a particular opened page. Reuse BW2's author-voice,
// school-name and sentence-support readers, restricted to that page. Reading
// each reported view separately keeps a neighboring school's predicate out.
export function researcherSchoolOnPage(claim, school, row, text) {
  if (row?.kind !== 'lib_book') return false;
  const own = schoolOfRow(row) === school;
  if (!own && !comparativeBook(row)) return false;
  const folded = normalizeArabic(claim);
  const canonical = canonicalSchools(folded);
  const key = schoolKeysIn(canonical).find(k => schoolOfKey(k) === school);
  if (!key) return false;
  if (own && licensesOwnSchool(canonical,key,row,text,SCHOOL_KEYS)) return true;
  const passages = String(text || '').split(/[.!؟؛\n]+|(?:[،,]\s*|\s+)(?=[وف](?:أما|قال(?:ت)?|ذهب(?:ت)?|يرى|عند)\s)/u);
  return passages.some(passage => {
    const page = normalizeArabic(passage);
    if (!page || !sentenceSupportedByText(claim,passage)) return false;
    if (namesSchool(page,school,folded)) {
      return sameStanceOnSchool(canonical,school,page,passage,folded)
        && (negatedTokens(canonical.split(' ')) || !negatedTokens(page.split(' ')));
    }
    // In the author's own book a plain ruling can be his unmarked statement.
    // A report naming someone else, or another school's view, cannot be.
    return own && !schoolsNamed(passage).size
      && !/(?:^|\s)[وف]?(?:قال|قالت|يقول|يرى|ذهب|عند|حكى|حكي|نقل|قيل|روي|روى|زعم|بعض|غيرنا)(?:\s|$)/u.test(page)
      && negatedTokens(canonical.split(' ')) === negatedTokens(page.split(' '));
  });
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
function sameStanceOnSchool(unitFolded, school, rowFolded, rowRaw = '', unitRawFolded = unitFolded) {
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
    return clauses.some((c, i) => namesSchool(c, school, imamUnit) && clauses.slice(i).some((rest) => negatedTokens(rest.split(/\s+/u))));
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

function catalogueAuthorsForTitle(foldedBook) {
  const ids = catalogueCreditIndex().titles.get(foldedBook);
  if (!ids) return [];
  const byId = catalogueWorks().byId;
  return [...ids].map((id) => byId.get(id)?.[2]).filter(Boolean);
}

function catalogueTitleOfRow(row, name) {
  const id = bookIdOf(row.recordId || row.subjectId || row.bookId || row.id);
  return !!id && catalogueCreditIndex().titles.get(name)?.has(id);
}

function unboundCatalogueCredit(authority, boundRows, statement, allowSection = false, env = process.env) {
  const name = normalizeArabic(authority);
  if (!name) return false;
  const { titles, authors } = catalogueCreditIndex();
  const works = titles.get(name);
  const byAuthor = statement ? authors.get(name) : null;
  if (!works && !byAuthor) return false;
  const isQuran = (q) => findQuranAll(q).length > 0;
  return !boundRows.some((row) => {
    if (row.kind === 'lib_book') {
      const id = bookIdOf(row.recordId || row.subjectId || row.bookId || row.id);
      const ids = id ? [id] : titles.get(normalizeArabic(row.bookTitle || row.title)) || [];
      for (const key of ids) if (works?.has(key) || byAuthor?.has(key)) return true;
    }
    if (allowSection && rowMatchesEncyclopediaTitle(row, name)) {
      return !statement || rowSupportsReportedClaim(row, authority, statement, pinnedTextOf(row), { isBook: true, isQuran, env, catalogueTitleOfRow });
    }
    if (byAuthor && carriesReportedCredit(row, name, statement)) return true;
    if (allowSection && statement) {
      return rowSupportsReportedClaim(row, authority, statement, pinnedTextOf(row), { isBook: !!works && !byAuthor, isQuran, catalogueAuthorsForTitle, env, catalogueTitleOfRow });
    }
    return false;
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
export function shortSourceMark(row) {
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
  const cutRaw = mark.length > SOURCE_MARK_MAX ? mark.slice(0, SOURCE_MARK_MAX).replace(/\s+\S*$/u, '').replace(CONNECTOR_END_RE, '') + '\u2026' : mark;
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
// -- ORDER BRAIN-D B1, rule A5 (2026-12-04): "NO TEXT IN THEIR OWN BOOKS" IS NOT PRINTED BESIDE THE SCHOOL'S POSITION ----------
// MEASURED (bench base): 16 released sentences said the writer found no text of a school IN ITS OWN BOOKS while the same
// answer gave that school's position from the encyclopedia or the comparative book -- sources the owner allowed a school's
// sentence to rest on (27 November). The writer is told so (lib/braind-b1.js B1_A5_WRITER_LINE); this is the guarantee when
// it writes the clause anyway. It reads the WRITER'S sentence, never the question:
//   - the clause is the writer's own search coming up empty (the verbs lib/bw2-units.js already reads) about the school's
//     own books (the noun the writer's rule itself uses: "books of the school", "their books");
//   - when what follows the clause's adversative ("but", "rather") still stands as a sentence naming the school, the clause
//     alone goes and the rest is judged by every check as any unit is;
//   - otherwise the unit only says where the position came from, and it goes whole -- but only when that school's position
//     is already before the reader. A school with no position given keeps its absence sentence: the honest absence stays.
const A5_MARKS_RE = /[\u064B-\u065F\u0670\u0640]/u;
const A5_MISS_RE = /(?:^|[\s:\u060c\u061b\-\u2013\u2014])([وف]?(?:لم\s+(?:[أا]قف|[أا]جد|[أا]عثر|[أا]طلع|نقف|نجد|نعثر)|لا\s+(?:[أا]جد|نجد)))(?=\s)/u;
const A5_OWN_BOOKS_RE = /(?:كتبهم|كتابهم|مصادرهم|كتب\s+(?:ال)?مذهب|كتب\s+(?:ال)?(?:حنفية|مالكية|شافعية|حنابلة))/u;
const A5_THEIR_BOOKS_RE = /(?:كتبهم|كتابهم|مصادرهم)/u;
const A5_BUT_RE = /[\u060c,]\s*(?:و?لكن|و?[إا]نما|غير\s+[أا]ن|[إا]لا\s+[أا]ن|بيد\s+[أا]ن)\s+/u;
const A5_AS_FOR_RE = /^\s*و?[أا]ما\s/u;
/**
 * The writer's "I found no text in the school's own books" clause in one unit.
 * @returns {null | { schools: string[], rest: string }} `rest` is the unit without the clause when what follows its
 *   adversative stands as a sentence that still names every school of the clause; '' when the unit says nothing else.
 */
export function ownBooksAbsenceCut(body) {
  const raw = String(body || '');
  const map = [];
  let plain = '';
  for (let i = 0; i < raw.length; i += 1) { if (A5_MARKS_RE.test(raw[i])) continue; map.push(i); plain += raw[i]; }
  map.push(raw.length);
  if (/[\u00ab\u201c"]/u.test(plain)) return null; // a quotation in the unit: the search may be the quoted speaker's
  const miss = A5_MISS_RE.exec(plain);
  if (!miss) return null;
  const at = miss.index + miss[0].length - miss[1].length;
  const but = A5_BUT_RE.exec(plain.slice(at));
  const clause = but ? plain.slice(at, at + but.index) : plain.slice(at);
  if (!A5_OWN_BOOKS_RE.test(clause)) return null;
  const head = raw.slice(0, map[at]);
  let schools = [...schoolsNamed(clause)];
  if (!schools.length && A5_THEIR_BOOKS_RE.test(clause)) schools = [...schoolsNamed(head)];
  if (!schools.length) return null;
  let rest = '';
  if (but) {
    const tail = raw.slice(map[at + but.index + but[0].length]).trim();
    const joined = A5_AS_FOR_RE.test(head) ? head.replace(/\s+$/u, '') + ' \u0641' + tail : head + tail;
    const words = tail.replace(/\[\[[^\]]*\]\]/gu, ' ').split(/\s+/u).filter((word) => /\p{L}/u.test(word)).length;
    const named = schoolsNamed(joined);
    if (words >= 3 && schools.every((school) => named.has(school))) rest = joined;
  }
  return { schools, rest };
}

export function statesSchoolAbsence(value) {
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
function foldCarriedLoose(text) {
  return foldCarried(String(text || '').replace(/ؤ/gu, 'و').replace(/ئ/gu, 'ي'));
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

// ── ORDER BRAIN-D B2, rule P0D (2026-12-04) · THE GRADE A ROW STATES WITH ITS OWNER ─────────────────────────────────────────────
// A grader's verb and the name after it («صححه الألباني», «وحسنه الترمذي», «ضعفه ابن حجر»): the grade, and whose it is. Read
// beside the asked narration where the row carries it (the same windows rule P0A reads a credit in); where the row does not
// carry it in its words, only when the row quotes no narration at all -- a row that quotes another narration may be grading
// that one. A group («صححه العلماء») owns no grade a reader can check, and is not read.
const P0D_MARKS_RE = /[ؐ-ًؚ-ٰٟۖ-ۭ]/gu;
const P0D_CLAIM_RE = /(?:^|[\s،؛(])[وف]?(صححه|حسنه|ضعفه)\s+((?:(?:الشيخ|الإمام|الحافظ|العلامة)\s+)?(?:(?:ابن|أبو|أبي)\s+[^\s،؛.()]+|ال[^\s،؛.()]+))/gu;
const P0D_TITLE_RE = /^(?:الشيخ|الإمام|الحافظ|العلامة)\s+/u;
/**
 * The grades a row states with their owners, for the asked narration.
 * @returns {Array<{verb:string, owner:string}>} at most three, in the row's order
 */
export function rowGradeClaims(rowText, askedMatn = '') {
  return rowGradeClaimsImpl(rowText, askedMatn, false);
}
// For a headline we need a bounded passage for this particular wording.
function headlineGradeClaims(rowText, askedMatn) {
  const raw = String(rowText || '').replace(P0D_MARKS_RE, '');
  const needle = foldCarried(askedMatn);
  if (needle.length < MIN_CARRIED_LETTERS) return [];
  const map = carriedFoldMap(raw);
  const quotes = [...raw.matchAll(P0A_QUOTED_RE)];
  const claims = [];
  for (let hit = map.folded.indexOf(needle); hit >= 0; hit = map.folded.indexOf(needle, hit + needle.length)) {
    const start = map.at[hit], end = map.at[hit + needle.length - 1] + 1;
    const containing = quotes.find(q => q.index < start && end <= q.index + q[0].length);
    const left = containing?.index ?? start;
    const right = containing ? left + containing[0].length : end;
    const previous = quotes.filter(q => q.index + q[0].length <= left).at(-1);
    const next = quotes.find(q => q.index >= right);
    const before = raw.slice(Math.max(left - 260, previous ? previous.index + previous[0].length : 0), left);
    const after = raw.slice(right, next?.index);
    const boundary = [...before.matchAll(new RegExp(P0A_STOP_RE, 'gu'))].at(-1);
    const head = boundary ? before.slice(boundary.index + 1) : '';
    const tail = p0aAfterWindow(after, 0);
    const boundedTail = (next && after.length <= 360) || P0A_STOP_RE.test(tail);
    const scopes = [[head, true], [boundedTail ? tail : '', false]];
    for (const [scope, preceding] of scopes) {
      for (const m of scope.matchAll(P0D_CLAIM_RE)) {
        const between = preceding ? scope.slice(m.index + m[0].length) : scope.slice(0, m.index);
        if (GRADE_REPORT_NOUN_RE.test(between) && narratorsNamed(between).length) continue;
        const owner = m[2].replace(P0D_TITLE_RE, '').trim();
        if (owner && !groupFamiliesIn(normalizeArabic(owner)).length) claims.push({ verb: m[1], owner });
      }
    }
  }
  return claims;
}
function rowGradeClaimsImpl(rowText, askedMatn = '', looseHamza = false) {
  const raw = String(rowText || '').replace(P0D_MARKS_RE, '');
  if (!raw.trim()) return [];
  let scope = '';
  const needle = foldCarried(askedMatn);
  if (needle.length >= MIN_CARRIED_LETTERS) {
    const map = carriedFoldMap(raw);
    let seen = 0;
    for (let hit = map.folded.indexOf(needle); hit >= 0 && seen < 6; hit = map.folded.indexOf(needle, hit + 1), seen += 1) {
      scope += ' ' + p0aBeforeWindow(raw, map.at[hit]) + ' ، ' + p0aAfterWindow(raw, map.at[hit + needle.length - 1] + 1);
    }
    if (!scope.trim() && looseHamza) {
      const looseNeedle = foldCarriedLoose(askedMatn);
      const looseMap = carriedFoldMap(raw, true);
      for (let hit = looseMap.folded.indexOf(looseNeedle); hit >= 0 && seen < 6; hit = looseMap.folded.indexOf(looseNeedle, hit + 1), seen += 1) {
        scope += ' ' + p0aBeforeWindow(raw, looseMap.at[hit]) + ' ، ' + p0aAfterWindow(raw, looseMap.at[hit + looseNeedle.length - 1] + 1);
      }
    }
  }
  if (!scope.trim()) {
    if (findTargets(raw).targets.some((t) => !isShortQuote(t.matn))) return [];
    scope = raw;
  }
  const out = [];
  for (const m of scope.matchAll(P0D_CLAIM_RE)) {
    const owner = m[2].replace(P0D_TITLE_RE, '').trim();
    if (!owner || groupFamiliesIn(normalizeArabic(owner)).length) continue;
    if (!out.some((c) => c.verb === m[1] && c.owner === owner)) out.push({ verb: m[1], owner });
    if (out.length === 3) break;
  }
  return out;
}

// ── ORDER BRAIN-D B2, rule P0C (2026-12-04) · THE REFERRAL PARAGRAPH, READ BY SENSE ─────────────────────────────────────────────
// Batch 1 refused a marked paragraph when ANY ruling word stood in it; measured, that refused the referral for saying «يجب أن
// تعرضها على أهل العلم». The reading below asks instead what the paragraph is ABOUT: it must name who decides a case of this
// kind (lib/braind-b2.js B2_REFERRAL_PARTIES), and a ruling it states must be said of him -- in the clause that names him, in a
// clause after the sentence has turned to him, or in the "not you" half of «لا … وإنما …» whose other half names him.
const P0C_PARTIES = new Map(Object.entries(B2_REFERRAL_PARTIES).map(([kind, names]) => [kind, names.map((name) => normalizeArabic(name)).filter(Boolean)]));
const P0C_RESTRICTION = new Set(['إنما', 'بل'].map((w) => normalizeArabic(w)));
/**
 * What a marked paragraph is about.
 * @param {string} text the paragraph, its mark taken off
 * @param {string} kind the turn's referral kind (lib/braind-b1.js B1_REFERRAL_KINDS)
 * @returns {{refers:boolean, rules:string}} refers: it names who decides a case of this kind. rules: the first clause that
 *   states a ruling on the matter itself ('' when none does).
 */
export function referralReading(text, kind) {
  const parties = P0C_PARTIES.get(String(kind || '')) || [];
  let refers = false;
  let rules = '';
  for (const sentence of String(text || '').split(/[.!؟?؛;\n]+/u)) {
    const clauses = sentence.split(/[،,]+/u).map((clause) => normalizeArabic(clause)).filter(Boolean);
    const named = clauses.map((clause) => parties.some((party) => clause.includes(party)));
    let turned = false; // the sentence has turned to who decides
    for (let i = 0; i < clauses.length; i += 1) {
      if (named[i]) { refers = true; turned = true; continue; }
      if (turned || !statesRuling(clauses[i])) continue;
      const opener = dropJoin(String(clauses[i + 1] || '').split(' ')[0] || '');
      if (named[i + 1] && P0C_RESTRICTION.has(opener)) continue; // "not you -- rather, him"
      if (!rules) rules = clauses[i];
    }
  }
  return { refers, rules };
}

// ── ORDER BRAIN-D B2, rule P0A (2026-12-04) · NO BARE NARRATION ───────────────────────────────────────────────────────────────
// MEASURED (witness Q6 of the batch 1 preview; the bench's saved turns): a narration ascribed to the Prophet went out in the
// writer's own sentence with nothing after it. The release check above asks whether a cited row CARRIES the matn; it never
// asked whether anybody is named as having collected it. Three readings, all of the unit and of the cited rows, none of the
// question:
//   unitNamesCollector   does the unit, outside its quotations, already say who collected it (the library's parentheses, the
//                        writer's own credit that the lock kept), or that it is not established as the Prophet's?
//   bareNarrationsOf     the narrations of the unit that stand with no such word (the asked narration is not one of them)
//   rowCollectorsFor     the collectors a ROW's own text names for one narration, read beside the narration in that text
// The names a row may give are the collections collectionsNamed knows; a name it does not know is not read, and the sentence
// is then held («نقصٌ أشرفُ من خطأ»).
const COLLECTION_DISPLAY = new Map(['البخاري', 'مسلم', 'أبو داود', 'الترمذي', 'النسائي', 'ابن ماجه', 'أحمد', 'مالك',
  'الدارمي', 'ابن خزيمة', 'ابن حبان', 'الحاكم', 'الدارقطني', 'البيهقي', 'الطبراني'].map((d) => [fold(d), d]));
const P0A_QUOTED_RE = /«[^«»]*»|“[^“”]*”|"[^"\n]*"/gu;
const P0A_PAREN_RE = /\(([^()\n]{1,240})\)/gu;
const P0A_LADDER_NAMES = TAKHRIJ_LADDER.map((row) => fold(row.display)).filter(Boolean);
const P0A_NOT_RAISED = fold(NOT_RAISED);
const P0A_ROW_LEAD = fold(B2_ROW_COLLECTOR_LEAD);
/** Does a unit, outside its quotations, say who collected a narration -- or that it is not established as the Prophet's? */
export function unitNamesCollector(text) {
  const outside = String(text || '').replace(P0A_QUOTED_RE, ' ');
  for (const m of outside.matchAll(P0A_PAREN_RE)) {
    // parentheses the library pass writes open with a book of the ladder (or are its one denial), this rule's own open with its
    // wording for the row's word; the writer's own name theirs in words
    const inner = fold(m[1]) + ' ';
    if (inner.startsWith(P0A_NOT_RAISED + ' ') || inner.startsWith(AGREED_UPON + ' ') || inner.startsWith(P0A_ROW_LEAD + ' ') || P0A_LADDER_NAMES.some((name) => inner.startsWith(name + ' '))) return true;
    if (collectionsNamed(m[1], false).length) return true;
  }
  return collectionsNamed(outside.replace(P0A_PAREN_RE, ' '), false).length > 0;
}
// A verse is no narration: the mushaf's brackets, or a lead-in whose speaker is Allah («قال الله لنبيه ﷺ: …», «قوله تعالى: …»).
const P0A_QURAN_MARK_RE = /[﴿﴾]/u;
const P0A_DIVINE_LEAD_RE = new RegExp('(?:^|\\s)(?:' + ['قال', 'يقول', 'قول', 'قوله', 'لقوله', 'بقوله'].map(fold).join('|') + ')\\s+(?:' + ['الله', 'تعالى', 'سبحانه'].map(fold).join('|') + ')(?:\\s|$)', 'u');
/**
 * The narrations ascribed to the Prophet that a unit leaves with no collector named: the quoted and unquoted matns the library
 * pass reads in it (lib/takhrij.js findTargets) of that pass's own floor for a quotation it may credit by its words alone
 * (SHORT_QUOTE_WORDS), or -- where the pass reads no matn at all -- what a Prophetic frame ascribes. Not the narration the
 * question asks about, not a quotation that merely opens the unit, not a verse.
 * @returns {Array<{matn:string, start?:number, end?:number, leadStart?:number, unquoted?:boolean, frame?:boolean}>}
 */
export function bareNarrationsOf(text, askedMatn = '') {
  return bareNarrationsOfImpl(text, askedMatn, false);
}
function bareNarrationsOfImpl(text, askedMatn = '', g6 = false) {
  const value = String(text || '');
  if (!value.trim() || unitNamesCollector(value)) return [];
  const asked = (matn) => !!askedMatn && sameCarriedMatn(matn, askedMatn);
  const all = findTargets(value, { unquoted: true }).targets.filter((t) => t.kind === 'prose');
  const verse = (t) => P0A_QURAN_MARK_RE.test(t.matn) || P0A_DIVINE_LEAD_RE.test(normalizeArabic(value.slice(Math.max(0, t.leadStart), t.start)));
  if (all.length) return all.filter((t) => t.head !== true && !isShortQuote(t.matn) && !verse(t) && !asked(t.matn));
  if (P0A_QURAN_MARK_RE.test(value)) return [];
  const proseValue = g6 ? value.replace(/<hadith\b[^>]*>[\s\S]*?<\/hadith>/giu, ' ') : value;
  const said = propheticAscriptionOf(proseValue);
  if (said && said.split(' ').filter(Boolean).length >= SHORT_QUOTE_WORDS && !asked(said)) return [{ matn: said, frame: true }];
  return [];
}
// a row's text folded letter by letter, each folded letter keeping the place of its letter in the row
function carriedFoldMap(text, looseHamza = false) {
  const raw = String(text || '');
  let folded = '';
  const at = [];
  for (let i = 0; i < raw.length; i += 1) {
    const ch = looseHamza ? (raw[i] === 'ؤ' ? 'و' : raw[i] === 'ئ' ? 'ي' : raw[i]) : raw[i];
    const f = foldCarried(ch);
    for (let k = 0; k < f.length; k += 1) at.push(i);
    folded += f;
  }
  return { folded, at };
}
// a credit that points BACK at the narration before it, and one that INTRODUCES the narration after it
const P0A_BACKWARD = new Set(['رواه', 'رواها', 'رواهما', 'أخرجه', 'أخرجها', 'أخرجاه', 'خرجه'].map(fold));
const P0A_FORWARD = new Set(['روى', 'أخرج', 'خرج'].map(fold));
const P0A_BOOK_WORDS = new Set(['صحيح', 'سنن', 'مسند', 'موطأ', 'جامع', 'مستدرك'].map(fold));
const P0A_IN = fold('في');
const P0A_AT = fold('عند');
const P0A_BOTH = fold('الصحيحين');
const P0A_MUWATTA = fold('الموطأ');
// the words a LIST of collectors is made of: their names, and the words that stand between two of them
const P0A_LIST_WORDS = new Set([...[...COLLECTION_DISPLAY.keys()].flatMap((key) => key.split(' ')),
  ...['أبي', 'ماجة', 'الإمام', 'غيره', 'غيرهما', 'غيرهم', 'أيضا', 'الشيخان'].map(fold)]);
// «في صحيحه», «في المسند»: the collector's own collection. Any other work of his after «في» («في الأدب المفرد», «في جزء
// القراءة», «في التاريخ») is not the collection a reader understands by his name, and the name is then not read.
const P0A_OWN_BOOK = new Set(['صحيحه', 'الصحيح', 'صحيحيهما', 'سننه', 'السنن', 'مسنده', 'المسند', 'الموطأ', 'موطئه', 'جامعه', 'الجامع', 'مستدركه', 'المستدرك'].map(fold));
const P0A_STOP_RE = /[.!؟\n]/u;
// a page or number reference in parentheses says nothing of who collected: «(فتح الباري 3 / 262)», «(2 / 680)»
const P0A_NUMBER_PAREN_RE = /\([^()\n]*[0-9٠-٩][^()\n]*\)/gu;
// what follows the narration in the row: the rest of its sentence and the one after it, never past the next quotation
function p0aAfterWindow(raw, end) {
  let tail = raw.slice(end, end + 360).replace(/^[\s»”"]+/u, '');
  const quote = tail.search(/[«“]/u);
  if (quote >= 0) tail = tail.slice(0, quote);
  tail = tail.replace(P0A_NUMBER_PAREN_RE, ' ');
  let cursor = 0; let sentences = 0;
  while (cursor < tail.length && sentences < 2) {
    const stop = tail.slice(cursor).search(P0A_STOP_RE);
    if (stop < 0) { cursor = tail.length; break; }
    if (tail.slice(cursor, cursor + stop).trim()) sentences += 1; // an empty span between two stops is not a sentence
    cursor += stop + 1;
  }
  return tail.slice(0, cursor);
}
// what stands before the narration in its own sentence of the row, never behind the quotation before it
function p0aBeforeWindow(raw, start) {
  const head = raw.slice(Math.max(0, start - 260), start).replace(/[\s«“"]+$/u, '');
  let from = 0;
  for (let i = head.length - 1; i >= 0; i -= 1) {
    if (P0A_STOP_RE.test(head[i]) || head[i] === '»' || head[i] === '”') { from = i + 1; break; }
  }
  return head.slice(from);
}
// the collectors listed straight after a credit's verb (words[at]); the list ends at the first word that is no part of one.
// MEASURED (the bench, a stored fatwa): «رواه أبو داود وصححه البخاري» -- the second name is a grader's, and is not read.
function p0aNamesAfter(words, at) {
  const list = [];
  let otherWork = false;
  for (let k = at + 1; k < words.length && list.length < 16; k += 1) {
    const word = words[k];
    if (P0A_LIST_WORDS.has(word) || P0A_LIST_WORDS.has(dropJoin(word))) { list.push(word); continue; }
    if (word === P0A_IN) {
      if (P0A_OWN_BOOK.has(words[k + 1] || '')) { list.push(word, words[k + 1]); k += 1; continue; }
      otherWork = list.length > 0;
    }
    break;
  }
  const keys = collectionsNamed(words[at] + ' ' + list.join(' '), false);
  return otherWork ? keys.slice(0, -1) : keys;
}
/**
 * The collectors a row's own text names for one narration, as display names in the order the row names them; [] when it names
 * none. Read only beside the narration in the row: after it, from a credit that points back at it («رواه / أخرجه …», «متفق
 * عليه») in its sentence or the next one; before it, from a credit that introduces it («روى / أخرج …», «في صحيح … / في
 * الصحيحين …») in its own sentence. A credit of another narration is not read: the window stops at the next quotation, a
 * credit that introduces a narration is not read after one, and a credit that points back is not read before one.
 */
export function rowCollectorsFor(rowText, matn) {
  return rowCollectorsForImpl(rowText, matn, false);
}
function rowCollectorsForImpl(rowText, matn, looseHamza = false) {
  const raw = String(rowText || '');
  const needle = foldCarried(matn);
  if (!raw || needle.length < MIN_CARRIED_LETTERS) return [];
  const keys = [];
  const add = (list) => { for (const key of list) if (!keys.includes(key)) keys.push(key); };
  const scanMap = (map, targetNeedle) => {
    let seen = 0;
    for (let hit = map.folded.indexOf(targetNeedle); hit >= 0 && seen < 6; hit = map.folded.indexOf(targetNeedle, hit + 1), seen += 1) {
      const start = map.at[hit];
      const end = map.at[hit + targetNeedle.length - 1] + 1;
      // after the narration
      const after = normalizeArabic(p0aAfterWindow(raw, end)).split(' ').filter(Boolean);
      for (let i = 0; i < after.length && i < 40; i += 1) {
        const word = dropJoin(after[i]);
        if (P0A_FORWARD.has(word)) break; // another report begins
        if (word + ' ' + (after[i + 1] || '') === AGREED_UPON && !JURISTS_AFTER.has(after[i + 2] || '')) { add([BUKHARI, MUSLIM]); break; }
        if (!P0A_BACKWARD.has(word)) continue;
        add(p0aNamesAfter(after, i));
        break;
      }
      // before the narration
      const before = normalizeArabic(p0aBeforeWindow(raw, start)).split(' ').filter(Boolean);
      if (!before.some((w, i) => P0A_BACKWARD.has(dropJoin(w)) || dropJoin(w) + ' ' + (before[i + 1] || '') === AGREED_UPON)) {
        for (let i = 0; i < before.length; i += 1) {
          const word = dropJoin(before[i]);
          const next = before[i + 1] || '';
          if (P0A_FORWARD.has(word)) { add(p0aNamesAfter(before, i)); break; }
          if (word !== P0A_IN) continue;
          if (next === P0A_BOTH) { add([BUKHARI, MUSLIM]); break; }
          if (next === P0A_MUWATTA) { add([fold('مالك')]); break; }
          if (P0A_BOOK_WORDS.has(next)) { add(collectionsNamed(before.slice(i, i + 4).join(' '), false)); break; }
        }
      }
    }
  };
  scanMap(carriedFoldMap(raw, false), needle);
  if (!keys.length && looseHamza) {
    const looseNeedle = foldCarriedLoose(matn);
    if (looseNeedle.length >= MIN_CARRIED_LETTERS) scanMap(carriedFoldMap(raw, true), looseNeedle);
  }
  return keys.map((key) => COLLECTION_DISPLAY.get(key)).filter(Boolean);
}

// A relative clause introduces the report that follows ("from what X
// collected"), whereas an isolated "X collected it" points backwards.
function contextualCollectors(text, matn) {
  const names = rowCollectorsFor(text, matn);
  const needle = foldCarried(matn);
  if (needle.length < MIN_CARRIED_LETTERS) return names;
  const map = carriedFoldMap(text);
  const hit = map.folded.indexOf(needle);
  if (hit < 0) return names;
  const end = map.at[hit + needle.length - 1] + 1;
  const after = normalizeArabic(p0aAfterWindow(text, end)).split(' ').filter(Boolean);
  for (let i = 0; i < after.length && i < 40; i += 1) {
    const word = dropJoin(after[i]);
    if (P0A_FORWARD.has(word)) break;
    if (word !== P0A_AT) continue;
    for (const key of p0aNamesAfter(after, i)) {
      const name = COLLECTION_DISPLAY.get(key);
      if (name && !names.includes(name)) names.push(name);
    }
    break;
  }
  const before = normalizeArabic(p0aBeforeWindow(text, map.at[hit])).split(' ');
  for (let i = before.length - 1; i > 0; i -= 1) {
    if (!P0A_BACKWARD.has(dropJoin(before[i]))) continue;
    if (/^[وف]?(?:[بل]?ما|مما|الذي)$/u.test(before[i - 1])) {
      for (const key of p0aNamesAfter(before, i)) {
        const name = COLLECTION_DISPLAY.get(key);
        if (name && !names.includes(name)) names.push(name);
      }
    }
    break;
  }
  return names;
}

// A collector belongs to one wording. The verified unit lookup and the cited
// page are the two sources. A neighbouring narration's credit licenses neither.
function completeNarrationCredit(value, target, floor, ceiling, cited, pass, useG7 = false, useJ3 = false, useK3 = false) {
  const records = Array.isArray(pass?.records) ? pass.records : [];
  const record = records.find((r) => r?.collector && foldArabic(r.matn) === foldArabic(target.matn));
  const entryBooks = useG7 && Array.isArray(pass?.entries)
    ? pass.entries
        .filter((e) => e && !e.denied && e.matn && sameCarriedMatn(e.matn, target.matn))
        .flatMap((e) => [
          ...(Array.isArray(e.books) ? e.books : []),
          ...(Array.isArray(e.sealProof) ? e.sealProof : []),
          ...(Array.isArray(e.proseProof) ? e.proseProof : []),
        ])
    : [];
  const names = [];
  let creditRow = cited[0] || null;
  const tails = [...(record?.narrationTails || [])];
  const carriesConduct = /(?:^| )(?:كان|عن|من|ان) (?:رسول الله|النبي)(?: |$)/u.test(foldArabic(target.matn));
  let raised = !target.companionOnly || !!record || carriesConduct;
  for (const row of cited) {
    const texts = new Set([row.writerText, row.fullText, row.text].filter(Boolean));
    const bookId = row.kind === 'lib_book' && bookIdOf(row.recordId || row.bookId);
    const book = bookId && TAKHRIJ_LADDER.find((r) => !r.grader && r.ids.includes(bookId));
    for (const text of texts) {
      const beforeCount = names.length;
      for (const name of contextualCollectors(text, target.matn)) if (!names.includes(name)) names.push(name);
      if (!beforeCount && names.length) creditRow = row;
      tails.push(...sourceNarrationTails(text, target.matn));
      if (!raised || book) {
        const folded = carriedFoldMap(text);
        const hit = folded.folded.indexOf(foldCarried(target.matn));
        const prefix = hit >= 0 ? p0aBeforeWindow(text, folded.at[hit]) : '';
        const attributed = frameNamesProphet(prefix);
        if (attributed) raised = true;
        if (book && !names.includes(book.display)
          && (atomMatnIs(text, target.matn) || (!isShortQuote(target.matn) && attributed))) {
          if (!names.length) creditRow = row;
          names.push(book.display);
        }
      }
    }
  }
  if (!raised) return value;
  const rawLocal = value.slice(floor, ceiling < 0 ? undefined : ceiling);
  const local = useJ3 ? stripJ3TransmissionTail(rawLocal) : rawLocal;
  const credited = contextualCollectors(local, target.matn);
  const expected = collectionsNamed([record?.collector, ...entryBooks, ...names].filter(Boolean).join(' و'), true);
  const slot = parentheticalSlot(value, target, ceiling, tails, cited.map((r) => r.bookTitle || r.title));
  const literal = target.quoted || target.matn;
  const originalAt = record && typeof pass?.text === 'string' ? pass.text.indexOf(literal) : -1;
  const wasAtEnd = originalAt >= 0 && pass.text.slice(originalAt + literal.length).startsWith(' (' + record.collector);
  let at = slot?.at ?? (wasAtEnd ? target.end : -1);
  const outerEnd = narrationEnclosureEnd(value, target.start);
  if (outerEnd === -1) return null;
  if (outerEnd && at >= 0) at = Math.max(at, outerEnd);
  if (ceiling >= 0 && at > ceiling) return null;
  const after = value.slice(Math.max(target.end, outerEnd));
  const parenthesis = /^\s*\(([^()\n]{1,240})\)/u.exec(after);
  if (parenthesis && unitNamesCollector(parenthesis[0])) {
    if (fold(parenthesis[1]) === P0A_NOT_RAISED) {
      return pass?.entries?.some((e) => e.denied && foldArabic(e.matn) === foldArabic(target.matn)) ? value : null;
    }
    const printed = collectionsNamed(parenthesis[1], true);
    if (printed.length && printed.every((key) => expected.includes(key))) return value;
    if (record && fold(parenthesis[1].split(' · ')[0]) === fold(record.collector)) return value;
    return null;
  }
  if (credited.length) {
    return expected.length && credited.every((name) => expected.includes(fold(name))) ? value : null;
  }
  if (record?.collector) {
    if (at < 0) return null;
    return value.slice(0, at) + ' (' + record.collector + ')' + value.slice(at);
  }
  if (useJ3) {
    const clause = j3TransmittedCollectorClause(names, creditRow);
    if (!clause || at < 0) return null;
    return insertJ3TransmissionAt(value, at, clause, -1, useK3);
  }
  const credit = b2RowCollectorWords(names);
  if (!credit || at < 0) return null;
  return value.slice(0, at) + ' (' + credit + ')' + value.slice(at);
}

function narrationEnclosureEnd(text, at) {
  const stack = [];
  const close = { '«': '»', '“': '”', '"': '"' };
  let outside = true;
  for (let i = 0; i < text.length; i += 1) {
    if (i === at) {
      if (!stack.length) return 0;
      outside = false;
    }
    if (stack.length && text[i] === stack[stack.length - 1]) stack.pop();
    else if (close[text[i]]) stack.push(close[text[i]]);
    if (!outside && !stack.length) return i + 1;
  }
  return -1;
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
  'banned_school', 'outside_reader_limit',
]);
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
const KIND_HEAD_G5_RE = /^(\s*(?:#{1,6}\s+|\*\*)*)([\u0600-\u06ff]+)(?:([ \t]+)([\u0600-\u06ff]+))?(?=(?:\s+[^:\uff1a\u2014\u2013\n]{1,45})?[ \t]*(?:\*\*)?[ \t]*[:\uff1a\u2014\u2013-])/u;
export function renumberKindOrdinal(value, counters, { g5 = false } = {}) {
  const s = String(value || '');
  if (g5) {
    const gm = KIND_HEAD_G5_RE.exec(s);
    if (!gm) return { value: s, ordinal: false };
    const prefix = gm[1] || '';
    const noun = gm[4] ? normalizeArabic(gm[2].replace(MARKS_RE, '')) : '';
    if (gm[4] && !G5_KIND_NOUNS.includes(noun)) return { value: s, ordinal: false };
    if (!gm[4] && prefix) return { value: s, ordinal: false };
    const adj = gm[4] || gm[2];
    const adjAt = prefix.length + (gm[4] ? gm[2].length + gm[3].length : 0);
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
export function renumberKindOrdinalsInLine(line, counters, { head: atHead = true, g5 = false } = {}) {
  const head = atHead ? renumberKindOrdinal(line, counters, { g5 }) : { value: String(line || ''), ordinal: false };
  const s = head.value;
  const m = (g5 ? KIND_HEAD_G5_RE : KIND_HEAD_RE).exec(s);
  const from = head.ordinal && m ? m[0].length : 0;
  const allowedNouns = g5 ? G5_KIND_NOUNS : KIND_NOUNS;
  const rest = s.slice(from).replace(KIND_INLINE_RE, (all, lead, noun, gap, adj) => {
    if (!allowedNouns.includes(normalizeArabic(noun.replace(MARKS_RE, '')))) return all;
    return lead + renumberKindOrdinal(noun + gap + adj + ':', counters, { g5 }).value.slice(0, -1);
  });
  return s.slice(0, from) + rest;
}
// SPEED PIPES4 (B): the noun key of a line that opens on a list ordinal of these nouns ('' for the bare adjective), or null.
export function kindOrdinalOf(text, { g5 = false } = {}) {
  if (g5) {
    const gm = KIND_HEAD_G5_RE.exec(String(text || ''));
    if (!gm) return null;
    const prefix = gm[1] || '';
    const noun = gm[4] ? normalizeArabic(gm[2].replace(MARKS_RE, '')) : '';
    if (gm[4] && !G5_KIND_NOUNS.includes(noun)) return null;
    if (!gm[4] && prefix) return null;
    const folded = normalizeArabic((gm[4] || gm[2]).replace(MARKS_RE, ''));
    return ORD_ADJ_M_F.includes(folded) || ORD_ADJ_F_F.includes(folded) ? noun : null;
  }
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
// A takhrij card can already quote the Prophet's words inside its ascription.
// Drop the composer's outer pair after proof checking, keeping the printed lead,
// the speech, and any attribution between the two original closing marks.
export function renderHadithLeadQuotes(value, enabled = true) {
  if (!enabled || !value.includes('«')) return value;
  return value.replace(/«([^«»<>\n]+[:：][ \t]*)(«[^«»<>\n]+»)([^«»<>\n]*)»/gu,
    (whole, lead, speech, tail) => frameNamesProphet(lead) ? lead + speech + tail : whole);
}

export const BW2_CARDS_PER_UNIT = 1;
export function createBw2Releaser({ env = process.env, rows = [], mode = '', emit, takhrij = null, cards = null, deliveredTags = [],
  notCoveredSentence = '', holdUncitedRulings = false, now = () => 0, askedMatn = '', sourceQuestion = false, compoundParts = false, useNarrationEnd = true, useNarrationContext = false, useCitationSection = citationSectionOn(env), useG5 = useCitationSection, useG6 = useCitationSection, useG7 = useNarrationContext, useJ1 = false, useJ3 = false, useJ5 = false, useK3 = false, useS28 = String(process.env.BRAIND2_S28 ?? '').trim().toLowerCase() !== 'off', useE1 = ruleE1On() /* ORDER CURE R6, cure E1 */, useF5 = false /* ORDER CC7, cure F5: the caller closes the list */, onListHeld = null /* ORDER CC7, cure F5 */, useE2 = ruleE2On() /* ORDER CURE R6, cure E2 */,
  askedNarrator = '', answeredAbove = false, leadLine = '', aboveText = '', shownOpening = null, removedPerson = null, question = '', diagnostic = null, sourceLimit = null, planParts = null, b1 = null, b2 = null, r2 = null /* ORDER BRAIN-D B2R2: round 2's switches (lib/braind-b2.js b2r2Switches); null = the releaser of batch 2 */, rewrite = null /* ORDER BRAIN-D B2R2, rule R2F: the turn's seat that writes a held sentence again (null: none) */, referral = null, offer = null /* ORDER BRAIN-D B2R2, rule R2C: { form } = the form of the scholar tier's closing offer; null = no offer is kept */, oneSchool = '' /* ORDER CURE R6 (CC6), cure E5 (#17): the one school the turn is limited to ('' = none) */, f1 = false /* ORDER CC7 (2026-12-09), cure F1: a verse is shown once (lib/verse-shown.js) */ } = {}) {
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
  const openingWords = shownOpening && String(env.BRAIND2_LV8 ?? '').trim().toLowerCase() !== 'off'
    ? new Set(substanceWords(shownOpening.text)) : null;
  const retellsAbove = (words, sourceWords = aboveWords) => {
    if (!sourceWords.size || words.length < 6) return false;
    let hit = 0;
    for (const word of words) if (sourceWords.has(word)) hit += 1;
    return hit / words.length >= REPEAT_SHARE;
  };
  // ORDER CC7 (2026-12-09), cure F1: A VERSE IS SHOWN ONCE (lib/verse-shown.js; D\PROGRESS-CC7.txt "CC7-F1 cause"). MEASURED: the writer
  // quoted in its own sentences the words of a verse the stored fatwa above had quoted (8 consecutive words or more: 16 pairs over 274
  // brief answers; witness answer 4), or the whole verse while the answer also showed its card (6 answers). A verse whose card went out,
  // or waits, or which the text above shows whole, gets no second card; a unit's QUOTATION (a colon or a quote mark before it) that
  // repeats 8 consecutive words the text above shows is cut to the verse's reference; one that quotes a whole verse is cut, and the
  // verse's card -- from the mushaf -- follows the unit (a reference stays when the card went out before, or words follow the quotation);
  // in a unit of two paragraphs or more (a lead that ends in a colon goes out joined to the unit after it), it follows the paragraph
  // that quoted the verse: `at` is that place in the cut text (-1: the unit's end).
  const f1Sent = new Set();
  const f1AboveGrams = f1 ? wordGrams(String(aboveText || '')) : null;
  const f1WholeAbove = (ref) => [String(aboveText || ''), text].some((t) => verseQuotations(t).some((span) => wholeVerseOf(span) === ref));
  const f1Cut = (unitText) => {
    const spans = verseQuotations(unitText).filter((span) => span.marked);
    if (!spans.length) return { text: unitText, notes: [], card: '', at: -1 };
    const above = new Set([...(f1AboveGrams || []), ...wordGrams(text)]);
    let out = unitText;
    let card = '';
    let at = -1;
    const notes = [];
    for (const span of spans.reverse()) { // from the last, so the earlier places stand
      const whole = wholeVerseOf(span);
      const repeat = repeatsWords(span, above);
      if (!whole && !repeat) continue;
      const ref = whole || span.refs[0];
      const cardFollows = !!whole && !f1Sent.has(whole) && (!card || card === whole);
      // the end of the quotation's paragraph, when a paragraph with words follows it in this unit
      const paraEnd = cardFollows ? out.indexOf('\n', span.end) : -1;
      const inside = paraEnd >= 0 && /[\p{L}\p{N}]/u.test(out.slice(paraEnd));
      const atEnd = !/[\p{L}\p{N}]/u.test(out.slice(span.end, inside ? paraEnd : out.length));
      const replacement = cardFollows && atEnd ? '' : verseReference(ref);
      if (inside) {
        const from = out.lastIndexOf('\n', span.start - 1) + 1;
        const para = cutQuotation(out.slice(from, paraEnd), { ...span, start: span.start - from, end: span.end - from }, replacement);
        out = out.slice(0, from) + para + out.slice(paraEnd);
        at = from + para.length;
      } else {
        out = cutQuotation(out, span, replacement);
        if (cardFollows) at = -1;
      }
      if (cardFollows) card = whole;
      notes.push({ ref, words: span.words.length, why: whole ? (f1Sent.has(whole) ? 'whole_card_shown' : 'whole_card_follows') : 'same_words_above' });
    }
    return { text: out, notes, card, at };
  };
  const byRef = new Map(rows.map((row) => [Number(row.ref), row]));
  const unseenOpeningWords = openingWords ? wordGrams(pinnedTextOf(byRef.get(shownOpening.ref))) : null;
  if (unseenOpeningWords) for (const gram of wordGrams(shownOpening.text)) unseenOpeningWords.delete(gram);
  // FIX 48 item 6: a line that goes out ONCE, in front of the first thing this releaser sends (the head of a grade question). It is no part of the units'
  // text: `text` below stays what the units wrote, so the first unit is still the opening unit.
  let leadPending = String(leadLine || '').trim();
  const g5 = !!(useCitationSection && useG5);
  const g6 = !!(useCitationSection && useG6);
  const g7 = !!(useNarrationContext && useG7);
  const g5RankOf = (b) => {
    const raw = String(b || '').trim();
    if (!raw || LABELLED_UNIT_RE.test(raw)) return 0;
    return sectionHeadingRank(raw, { isHeadingUnit, isPlainTitleUnit, collectCited, useG5: g5 });
  };
  const cutter = createUnitCutter(byRef);
  const section = useCitationSection ? citationContext(
    collectCited,
    (b) => (g5 ? g5RankOf(b) > 0 : (isHeadingUnit(b) || isPlainTitleUnit(b))),
    g5 ? { rankFn: g5RankOf, closesViewFn: isSectionClosingTransition, collectAllSection: true } : {},
  ) : null;
  const proofs = [];
  const citedOrder = [];
  const citedSet = new Set();
  const d5PairCited = new Set();
  // SPEED WASL W3 b): a page card the turn already delivered (the stored fatwa shown above the writer) is not sent twice.
  const emittedPageTags = new Set(Array.isArray(deliveredTags) ? deliveredTags.filter(Boolean) : []);
  const emittedBookKeys = new Set();
  // ITEM r2-6 -- 2026-10-17 brain-line R2: the encyclopedia rows whose card the reader got (sent, not owed).
  const shownEncycRows = new Set();
  const emittedEncyc = new Set();
  const owedCards = new Map();
  let cardsDeferredUnsupported = 0; // ITEM A-3 (b): cards held back because the citing unit's sentence is not on the row's passage
  const holds = {};
  const heldUnits = []; // ORDER BRAIN-D B1, rule A1: every held unit with the rows it was drafted on (lib/braind-b1.js schoolEvidence)
  let chain = Promise.resolve();
  let pendingLead = null;
  let pendingReport = null;
  let pendingSep = '';
  let forceNewline = false;
  let released = 0;
  let substantive = 0;
  let held = 0;
  let cardsSent = 0;
  let workshopLabels = 0; // ORDER BRAIN-D B2R2, rule R2E: units held for carrying one of the workshop's own names
  // -- ORDER BRAIN-D B2R2, rule R2G (2026-12-04): THE SEAMS OF WHAT IS RELEASED ------------------------------------------------
  // After the checks have held what they hold, what is left is mended AS IT LEAVES: nothing that has left is taken back
  // (lib/finalized-sse-writer.js: not one sentence is withdrawn or replaced), so each mend is made at the seat where the
  // piece is sent. What each of these holds is said where it is used; with the rule off not one of them is read or written.
  const r2g = !!(r2 && r2.R2G);
  let cardWaiting = null; // a card of a book another pinned row shows at the same place: it waits for what follows it, to be one card with it
  let owedMark = ''; // a source's name whose unit ended on a question mark or inside a quotation: it follows the sentence
  let owedMarkOpen = false; // ... it was owed because the quotation was still open
  let owedMarkRides = false; // ... it is owed by the unit being sent now (written after that unit, not before it)
  let lastHeld = null; // { unit, at }: the unit held last, and how many units were out then
  let heldListFirst = 0; // the number of the first held item of a list none of whose items is out
  let streamEnded = false;
  const seams = { cardsJoined: 0, cardsNotRepeated: 0, labelsOverPassages: 0, marksMoved: 0, reanchored: 0, heldWithParent: 0, listsRestarted: 0 };
  const SEAM_CARD_RE = /<(book|source)\b[^>]*>[\s\S]*?<\/\1>/gu;
  // -- ORDER BRAIN-D B2R2, rule R2F (2026-12-04): A HELD SENTENCE WHOSE OWN ROW IS PINNED IS WRITTEN AGAIN, ONCE (lib/braind-b2.js) --------
  // The unit is held as every held unit is; only what it LEAVES waits one step. After the unit's own step in the queue -- nothing
  // else is asked, judged or sent meanwhile -- the turn's seat is asked for the sentence again (one bounded call), and the new
  // sentence is judged by handle() as the unit it replaces, every check included. Released: the first hold's counts are given
  // back, as a unit judged a second time gives them back. No sentence, a late one, or one held again: the passage stands as rule
  // A2 leaves it. Never before the answer's first text; at most B2_REWRITE_MAX an answer; a sentence that quotes a narration only
  // with a collector its own pinned rows name for that narration.
  const r2f = !!(r2 && r2.R2F && typeof rewrite === 'function');
  let rewritePending = null; // { reason, unit, before }: the held unit whose passage waits for the seat's answer
  let unitStart = null; // the counters of numbered views and of lists as they stood before the unit's own step (a unit held late has moved them)
  const rewrites = { asked: 0, released: 0, heldAgain: 0, none: 0, notAsked: 0 };
  const rewriteEligible = (reason, unit, deferredAsked) => {
    if (!unit || unit.rewritten || deferredAsked || dead || notCovered || streamEnded) return false;
    if (!(b1 && b1.A2) || A2_NOT_REPAIRED.has(reason)) return false; // only what would leave a passage
    if (released === 0 || !text) return false; // never before the answer's first text
    if (rewrites.asked >= B2_REWRITE_MAX) return false;
    if (pendingLabel && unit === pendingLabel.unit) return false;
    return collectCited(String(unit.body || '')).some((ref) => byRef.has(ref)); // its own row is pinned
  };
  const settleRewriteAsPassage = () => {
    const waiting = rewritePending;
    if (!waiting) return;
    rewritePending = null;
    if (waiting.before?.pendingProof) {
      hold('dependent_on_held', waiting.before.pendingProof.current, false, { suppressRepair: true });
      waiting.before.pendingProof = null;
    }
    if (b1 && b1.A2) repairByPassage(waiting.reason, waiting.unit);
    prevHeldShown = !!(b1 && b1.A3 && !A2_NOT_REPAIRED.has(waiting.reason) && collectCited(String(waiting.unit.body || '')).some((ref) => rowOnPage(byRef.get(ref))));
  };
  const rewriteStep = async () => {
    const waiting = rewritePending;
    if (!waiting) return;
    if (dead || notCovered) { settleRewriteAsPassage(); return; }
    const body = String(waiting.unit.body || '');
    const refs = collectCited(body).filter((ref) => byRef.has(ref));
    const row = byRef.get(refs[0]);
    // a narration is written again only with a collector a pinned row of the unit names for it (the owner's hadith rules stand)
    const matns = findTargets(body).targets;
    if (b2?.P0A && useNarrationContext) {
      for (const target of explicitNarrations(body, { widened: g7 })) {
        if ((!askedMatn || !sameCarriedMatn(target.matn, askedMatn)) && !matns.some((t) => t.start === target.start)) matns.push(target);
      }
    }
    const collectors = [];
    let narrationBare = false;
    for (const one of matns) {
      const names = [];
      for (const ref of refs) {
        const cited = byRef.get(ref);
        for (const t of new Set([cited && cited.fullText, cited && cited.text, cited && cited.writerText].map((v) => String(v || '')).filter(Boolean))) {
          for (const name of rowCollectorsFor(t, one.matn)) if (!names.includes(name)) names.push(name);
        }
      }
      if (!names.length) narrationBare = true;
      for (const name of names) if (!collectors.includes(name)) collectors.push(name);
    }
    let sentence = '';
    if (narrationBare) rewrites.notAsked += 1;
    else {
      rewrites.asked += 1;
      try { sentence = String(await rewrite({ sentence: stripCitations(body), row, text: pinnedTextOf(row), collector: collectors.join('، ') }) || '').trim(); } catch { sentence = ''; }
    }
    if (rewritePending !== waiting) return;
    if (!sentence || dead || notCovered) { if (!narrationBare) rewrites.none += 1; settleRewriteAsPassage(); return; }
    rewritePending = null;
    const b = waiting.before;
    held = b.held; heldMatns = b.heldMatns; heldWordSets.length = b.heldWords; heldKind = b.heldKind; prevHeld = b.prevHeld; prevHeldShown = b.prevHeldShown;
    if (b.count) holds[waiting.reason] = b.count; else delete holds[waiting.reason];
    heldUnits.length = b.heldUnits; lastHeld = b.lastHeld; heldListFirst = b.heldListFirst; pendingSep = b.pendingSep;
    pendingProof = b.pendingProof || null; lastProofHeld = !!b.lastProofHeld;
    if (b.start) { for (const k of Object.keys(kindOrdinals)) delete kindOrdinals[k]; Object.assign(kindOrdinals, b.start.kinds); lastListNumber = b.start.lastListNumber; }
    const outBefore = released;
    waiting.unit.body = sentence + ' ' + refs.map((ref) => '[[' + ref + ']]').join('');
    waiting.unit.rewritten = true;
    await handle(waiting.unit);
    if (released > outBefore) rewrites.released += 1; else rewrites.heldAgain += 1;
  };
  // ORDER CURE R6 (CC6), cure E1 (BRAIND2_E1; option A, the owner's word of 8 December): A BRIEF ANSWER'S CARDS STAND UNDER THE
  // WHOLE ANSWER. MEASURED (REPORT-DIAG-R6 #1, #3, #4): a card under each unit stacked cards between sentences, set the source's
  // name again under its own card, and put a card between two views. The cards a unit earns (planCards: support, the per-unit
  // bound, the turn's cap, the owed cards -- unchanged) and the passages a held unit leaves without a label of its own are kept
  // here, in the order of first citation, and go out after the last unit (end), before the turn's own lines. A passage under a
  // label or a server lead stays where it stands: the label is its view. Two pages of one book at one place are one card, as
  // rule R2G made them. The unit's own source mark no longer counts on a card right under it (no card is), so a unit with a
  // source names it in its own line (ITEM B-4's rule), once per run of units on one source.
  const e1 = !!useE1;
  // ORDER CURE R6 (CC6), cure E2 (BRAIND2_E2): ONE CARD PER BOOK IN THE LIST. MEASURED (REPORT-DIAG-R6 #2; 21 of the 252 brief bench
  // turns after E1): two pages of one book made two cards side by side in the list. A row of a book the list holds already joins
  // that book's card (the builder stitches the passages and lists the places), wherever its page is; two editions of one work are
  // read when the list goes out (lib/free-brain/loop.js composeSourceList). Off: only two pages at one place are one card (R2G).
  const e2 = e1 && !!useE2;
  const sameBookRow = (a, b) => !!String(a.bookTitle || '').trim() && String(a.bookTitle || '').trim() === String(b.bookTitle || '').trim()
    && String(a.author || '').trim() === String(b.author || '').trim();
  const endCards = [];
  const holdEndCard = (piece) => {
    if ((r2g || e2) && piece.row && piece.row.kind === 'lib_book') {
      const twin = endCards.find((held) => held.rows.some((row) => row.kind === 'lib_book' && (e2 ? sameBookRow(row, piece.row) : b2SameCardPlace(row, piece.row))));
      const joined = twin ? pickBookCards([...twin.rows, piece.row], 1, cards.buildBookTag)[0] : null;
      if (joined && joined.tag) {
        if (r2g && twin.rows.some((row) => row.kind === 'lib_book' && b2SameCardPlace(row, piece.row))) seams.cardsJoined += 1;
        twin.tag = String(joined.tag); twin.rows.push(piece.row); return true;
      }
    }
    endCards.push({ tag: piece.tag, rows: piece.row ? [piece.row] : [] });
    return false; // a new card in the list (a joined page is not a second card: counted once, as rule R2G counts it)
  };
  // ORDER CC7 (2026-12-09), cure F5 (BRAIND2_F5; asked for by the turn, lib/before-writing-v2.js): THE LIST CLOSES THE ANSWER.
  // MEASURED (PROGRESS-CC7, CC7-F5 cause): 127 of the 263 brief answers that end on a list of cards carried 160 of the turn's own
  // lines under it (the dispute line 94, a school's absence line 30, a hadith's not-found line 20, the physician referral 14, a takhrij
  // line 2): the list went out in end() and the turn writes its lines after end() returns. The list composed at end() now waits
  // here; what send() settles before a piece (a held unit's passage, an owed mark, a waiting card) is settled at once, so every byte
  // before the list is as before; the turn is told where the list would have stood (onListHeld), sends its own lines, and then
  // sends the list (closeList) -- or drops it with the answer it replaces (dropList). A card after that goes out at once, as before.
  // A passage under its own server lead sent after the end while the list waits waits too, and goes out under the list (sendPassage).
  const f5 = e1 && !!useF5;
  const listHeld = [];
  let listClosed = false;
  let e1Ended = false; // the answer's units are over: a passage the turn asks for after end() goes out at once, after the list
  const sendEndCards = () => {
    if (!e1 || !endCards.length || dead) return true;
    const held = endCards.splice(0);
    let tags = held.map((entry) => entry.tag);
    if (e2) {
      // CC6 E2: two editions of one work -- one card when they carry one stretch, else the two together; an edition dropped is no card sent
      tags = composeSourceList(held.map((entry) => ({ tag: entry.tag, row: entry.rows.length ? { ...entry.rows[0], text: entry.rows.map((row) => String(row.text || '')).join('\n\n') } : null })), cards.buildBookTag);
      cardsSent -= held.length - tags.length;
    }
    const list = tags.join('\n');
    if (f5 && !listClosed) { // ORDER CC7, cure F5: settled as send() would settle it, then the list waits for the turn's own lines
      if (r2f && rewritePending) settleRewriteAsPassage();
      if (r2g && (owedMark || cardWaiting) && !settleSeams()) return false;
      if (!leadPending) {
        listHeld.push({ list });
        if (typeof onListHeld === 'function') onListHeld((text ? '\n' : '') + list);
        return true;
      }
    }
    return send((text ? '\n' : '') + list);
  };
  const twinOf = new Map();
  const hasTwin = (row) => {
    if (!r2g || streamEnded || !cards || !row || row.kind !== 'lib_book') return false;
    if (!twinOf.has(row)) twinOf.set(row, rows.some((other) => b2SameCardPlace(row, other)));
    return twinOf.get(row);
  };
  // what waited goes out first, where it stood: the name owed to the sentence before, then the card that waited for what followed it
  const settleSeams = () => {
    if (dead) return false;
    let before = '';
    if (owedMark && !owedMarkRides) { before += SOURCE_MARK + owedMark; owedMark = ''; owedMarkOpen = false; }
    owedMarkRides = false;
    if (cardWaiting) { before += (text || before ? '\n' : '') + cardWaiting.tag; cardWaiting = null; }
    if (!before) return true;
    if (!emit(before)) { dead = true; return false; }
    text += before;
    return true;
  };
  // the one school a held unit names, when it names nobody else (no other school, no group, no man): '' otherwise
  const soleSchoolOf = (body) => {
    const plain = stripCitations(String(body || ''));
    const schools = [...schoolsNamed(plain)];
    if (schools.length !== 1) return '';
    let rest = ' ' + normalizeArabic(plain) + ' ';
    const keys = ROW_SCHOOL_KEYS[schools[0]] || [];
    if (!keys.some((key) => rest.includes(key))) return ''; // named by its imam alone: «their» is not his
    for (const key of keys) rest = rest.split('ال' + key).join(' ').split(key).join(' ');
    return GROUP_NAMED_RE.test(rest) || NAMES_SOMEBODY_RE.test(rest) ? '' : schools[0];
  };
  let lastMark = ''; // ITEM B-4: the mark the unit before carried, so three paragraphs on one row do not repeat it
  let sourceMarks = 0; // ITEM B-4: units that named their source in their own line (no card of theirs followed)
  const markedRows = []; // ITEM B-4: the rows those marks named, so the encyclopedia tail knows them
  const readerCards = [];
  let bookCards = 0;
  let encycCards = 0;
  // -- ORDER BRAIN-D B1, rule A2 (2026-12-04): A HELD UNIT WHOSE BOUND ROW EXISTS LEAVES ITS PASSAGE, NOT A HOLE ------------
  // A check rejected the writer's SENTENCE. The row the sentence was drafted on is still evidence the judge kept and the
  // turn pinned, so the reader is given that passage itself: the card the unit would have carried, built by the same
  // builders, under the owner the ROW names (the book and its author, the encyclopedia and its volume, the page) and not
  // under the owner the held sentence claimed. Once: a row whose card is out is not shown again, and one held unit leaves
  // one passage (BW2_CARDS_PER_UNIT). Code writes nothing here and no check is loosened: the held sentence stays held, and
  // a unit with no bound row leaves nothing, as before.
  // NOT REPAIRED, because none of them is a rejected statement on a row: a unit that says nothing (empty, a heading), one
  // that repeats what is out, an absence sentence, a lead-in, the writer's machinery, the removed person's unit, and a unit
  // set aside to wait for the asked narration (it is judged again later).
  // A PASSAGE DRAFTED BEFORE ANYTHING SUBSTANTIVE WENT OUT WAITS: a turn that releases nothing still hands over to the
  // older route exactly as before (lib/before-writing-v2.js decides at the end), so a card never costs the reader an answer.
  const A2_NOT_REPAIRED = new Set(['outside_reader_limit', 'empty', 'empty_heading', 'not_covered', 'not_covered_sentence', 'dangling_lead_in', 'tool_announcement', 'repeat', 'removed_person']);
  const passageRows = new Set();
  const passagesWaiting = [];
  const passagesOut = [];
  // -- ORDER BRAIN-D B1, rule A3 (2026-12-04): A UNIT WITH ROWS OF ITS OWN IS JUDGED ON ITS OWN WHEN ITS PARENT IS SHOWN --------
  // MEASURED (bench base): 66 units that cited pinned rows of their own were held for one reason only -- the unit before
  // them was held ('dependent_on_held'). When that parent is before the reader after all -- its bound passage stands as a
  // card (rule A2 put it there, or it was out already) -- the unit that leans on it is no longer leaning on nothing: it goes
  // to the same checks every unit meets (its rows must support it, its speaker must be on the page, its opening must stand)
  // and is released or held by THEM. A parent that left nothing keeps the old rule whole: what leans on it is held with it
  // (the owner's rule of 8 November -- evidence of a view not shown at all is held with the view -- is the check above
  // this one and is not touched). A unit with no row of its own is held as before.
  let prevHeldShown = false;
  let openingAntecedent = false;
  let referralUnit = ''; // ORDER BRAIN-D B1, rule D3: the writer's marked paragraph, kept for the turn to write once after the answer
  let offerUnit = ''; // ORDER BRAIN-D B2R2, rule R2C: the scholar's closing offer, kept for the turn to write last
  const offerFolded = offer && offer.form ? normalizeArabic(String(offer.form)) : '';
  const positionedSchools = new Set(); // ORDER BRAIN-D B1, rule A5: the schools a released unit has given a position for, from a cited row
  const passageTagsOut = new Set(); // the look-back for a unit's subject reads sentences, and a passage card is not one
  const pageTagOut = (row) => { if (!cards || !row || !row.url) return false; const card = pickReaderCards([row], 1, cards.buildSourceTag)[0]; return !!(card && card.tag && emittedPageTags.has(card.tag)); };
  const rowOnPage = (row) => !!row && (readerCards.includes(row) || passageRows.has(row) || (row.kind === 'encyclopedia' && emittedEncyc.has(String(row.recordId || '') || 'ref:' + row.ref)) || pageTagOut(row));
  const passagePiece = (row) => {
    if (!cards || !row || passageRows.has(row) || readerCards.includes(row)) return null;
    if (!(cards.isEligible || canShowRerankCard)(row)) return null;
    let card = null;
    if (row.kind === 'lib_book') card = pickBookCards([row], 1, cards.buildBookTag)[0];
    // The encyclopedia's passage is shown by this rule whether or not its cards ride beside released units (ENCYC_V1): there
    // the card is an addition to a sentence that stands; here it is all that is left of a sentence that was held.
    else if (row.kind === 'encyclopedia') card = !emittedEncyc.has(String(row.recordId || '') || 'ref:' + row.ref) ? pickEncyclopediaCards([row], 1, cards.buildBookTag)[0] : null;
    else if (row.url) card = pickReaderCards([row], 1, cards.buildSourceTag)[0];
    const tag = card && card.tag ? String(card.tag) : '';
    if (!tag || emittedPageTags.has(tag) || text.includes(tag) || passagesWaiting.some((piece) => piece.tag === tag) || (cardWaiting && cardWaiting.tag === tag) || endCards.some((held) => held.tag === tag)) return null;
    return { tag, row };
  };
  // ORDER BRAIN-D B2R2, rule R2G: A CARD IS NOT FOLLOWED BY A SECOND CARD OF THE SAME BOOK AND PAGE. MEASURED (the preview of batch 2): two
  // sentences held one after the other, each drafted on a passage of one book whose pages overlap, left the same card twice. A card
  // of a book that another pinned row shows at the same place WAITS for what follows it (no other card waits, and none waits before
  // the answer's first text: a card follows a sentence). When the next thing is a passage of that place the two are ONE card, built
  // by the builder that stitches a book's passages (lib/free-brain/loop.js pickBookCards: the wider span, the shared lines once);
  // anything else that is sent puts the waiting card out first, where it stood (settleSeams, in send).
  const joinWaitingCard = (piece) => {
    const waiting = cardWaiting;
    if (!waiting || !piece.row || !waiting.rows.some((row) => b2SameCardPlace(row, piece.row))) return false;
    const joined = pickBookCards([...waiting.rows, piece.row], 1, cards.buildBookTag)[0];
    const tag = joined && joined.tag ? String(joined.tag) : '';
    if (!tag) return false;
    passageTagsOut.delete(waiting.tag);
    waiting.tag = tag;
    waiting.rows.push(piece.row);
    seams.cardsJoined += 1;
    return true;
  };
  const sendPassage = (piece, lead = '') => {
    // (rule R2G) a passage set aside before the answer's first text, whose row a released sentence has carried a card for since: the
    // row's page is shown, and is not shown again under it. MEASURED on the saved turns: all twelve pairs of one book and page left.
    if (r2g && !lead && readerCards.includes(piece.row)) { seams.cardsNotRepeated += 1; return false; }
    const atEnd = e1 && !lead; // ORDER CURE R6, cure E1: a passage with no label of its own goes to the answer's list of cards
    const joined = r2g && !lead && !atEnd && joinWaitingCard(piece);
    if (atEnd) { if (!holdEndCard(piece)) cardsSent += 1; }
    else if (!joined) {
      if (lead && f5 && e1Ended && !listClosed && listHeld.length) {
        // ORDER CC7, cure F5: a passage under its own server lead (rule A2's school passage, sent by the turn after the answer's end)
        // waits under the list while the list waits: its lead says whose books the passage is from, so it stands over that card
        // alone -- never over the list that would follow it. MEASURED (bench, F5 before this step): in 12 of 252 answers the list
        // went out after such a passage, 4 of them with nothing between the passage's card and the list. The bytes are the ones
        // send() would have sent (after the end nothing is left to settle and no card waits for a twin).
        const held = (text ? '\n\n' : '') + lead + '\n' + piece.tag;
        listHeld.push({ raw: held });
        if (typeof onListHeld === 'function') onListHeld(held);
      } else {
        if (lead && !send((text ? '\n\n' : '') + lead)) return false;
        if (hasTwin(piece.row)) { if (!settleSeams()) return false; cardWaiting = { tag: piece.tag, rows: [piece.row] }; }
        else if (!send((text ? '\n' : '') + piece.tag)) return false;
      }
      cardsSent += 1;
    }
    readerCards.push(piece.row);
    passagesOut.push({ ref: Number(piece.row.ref), reason: piece.reason || '', lead: !!lead, ...(joined ? { joined: true } : {}) });
    passageTagsOut.add(joined ? cardWaiting.tag : piece.tag);
    if (!atEnd) forceNewline = true;
    owedCards.delete(piece.row);
    if (piece.row.kind === 'encyclopedia') { shownEncycRows.add(piece.row); emittedEncyc.add(String(piece.row.recordId || '') || 'ref:' + piece.row.ref); }
    else if (piece.row.kind === 'lib_book') emittedBookKeys.add(workOf(piece.row.bookTitle || piece.row.title) + '|' + String(piece.row.author || ''));
    else emittedPageTags.add(piece.tag);
    return true;
  };
  const repairByPassage = (reason, unit) => {
    if (suppressA2InHeldSection || A2_NOT_REPAIRED.has(reason)) return;
    if (rewritePending && rewritePending.unit === unit) return; // ORDER BRAIN-D B2R2, rule R2F: this unit's passage waits for its sentence written again (settleRewriteAsPassage calls back with nothing waiting)
    for (const ref of collectCited(String(unit.body || ''))) {
      const piece = passagePiece(byRef.get(ref));
      if (!piece) continue;
      piece.reason = reason;
      passageRows.add(piece.row);
      if (substantive > 0) sendPassage(piece, viewLabelOf(unit)); else passagesWaiting.push(piece);
      return;
    }
  };
  // ORDER BRAIN-D B2R2, rule R2G: A VIEW THAT IS HELD KEEPS ITS PLACE IN THE COUNT WHEN ITS PASSAGE STANDS. MEASURED (the preview of batch 2):
  // the first view's sentence was held and its passage shown, so the first view had no heading while the second and third had
  // theirs; and «the first view» stood with no second where the second was held. A held unit that opened a numbered view («القول
  // الثاني: …») and leaves its passage leaves its LABEL above it, numbered in its noun's own sequence: the passage is that view
  // in its book's words, under the owner the card names. The label alone: not a word of the held sentence.
  const viewLabelOf = (unit) => {
    if (!r2g || !unit) return '';
    const body = stripCitations(String(unit.body || ''));
    const kind = kindOrdinalOf(body);
    if (!kind) return ''; // a numbered view by its noun; a bare «الأول:» is no heading a card can stand under
    const head = KIND_HEAD_RE.exec(body);
    if (!head) return '';
    // the label is the view's OWN number or none: where that is not the next of its sequence (an earlier view left nothing, or was
    // numbered inside a sentence) no number is made up for it, and the passage stands unlabelled as before this rule. MEASURED on
    // the saved turns: a held second view, renumbered, stood as «القول الأول:» above its card with no second after it.
    const counted = { ...kindOrdinals };
    const next = renumberKindOrdinal(head[0] + ':', counted);
    if (!next.ordinal || next.value !== head[0] + ':') return '';
    Object.assign(kindOrdinals, counted);
    if (heldKind === kind) heldKind = null; // the view is counted by its label
    seams.labelsOverPassages += 1;
    return next.value;
  };
  const flushPassages = () => {
    let sent = 0;
    for (const piece of passagesWaiting.splice(0)) if (sendPassage(piece)) sent += 1;
    return sent;
  };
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
  // C3: holds before the first release, and the takhrij lookups.
  let heldBeforeFirst = 0;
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
  const d5Ancestors = [];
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
    if (!send(sepFor(partHeading.unit) + partHeading.value)) return false;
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
  // SPEED PIPES2 fix 11: how many ordinal-led lines have gone out.
  let ordinalsOut = 0;
  // SPEED PIPES3 (B): how many list ordinals of each "al-qawl" kind have gone out, by noun ('' for the bare adjective).
  const kindOrdinals = {};
  const heldSeriesCounts = {};
  const releasedHeadingRanks = [];
  let heldSection = null;
  let suppressA2InHeldSection = false;
  let pendingProof = null;
  let lastProofHeld = false;
  const resetInnerKindOrdinals = (rank, ownKind = null) => {
    if (!g5) return;
    if (rank <= 3) {
      for (const k of Object.keys(kindOrdinals)) if (k !== ownKind) delete kindOrdinals[k];
      for (const k of Object.keys(heldSeriesCounts)) if (k !== 'adverb' && k !== ownKind) delete heldSeriesCounts[k];
      if (heldKind !== ownKind) heldKind = null;
    } else if (rank <= 5) {
      const dalilKey = normalizeArabic('الدليل');
      if (ownKind !== dalilKey) {
        delete kindOrdinals[dalilKey];
        delete heldSeriesCounts[dalilKey];
        if (heldKind === dalilKey) heldKind = null;
      }
    }
  };
  const stripLoneOrdinalPrefix = (line, kind) => {
    const s = String(line || '');
    if (kind === normalizeArabic('الدليل')) {
      return s.replace(/^(\s*(?:#{1,6}\s+|\*\*)*)(الدليل)\s+[\u0600-\u06ff]+(\s*(?:\*\*)?\s*[:\uff1a\u2014\u2013-])/u, '$1$2$3');
    }
    return s.replace(/^(\s*(?:#{1,6}\s+|\*\*)*)[\u0600-\u06ff]+\s+[\u0600-\u06ff]+\s*(?:\*\*)?\s*[:\uff1a\u2014\u2013-]\s*/u, '$1');
  };
  // SPEED PIPES4 (B): the noun of a held unit that opened a numbered view, until something comes out after it.
  let heldKind = null;
  let lastReleased = '';
  let dialogueNamedSpeaker = false;
  let matnsOut = 0;
  let heldMatns = 0;  // ITEM D2: held units that quoted a matn
  // SPEED W6B B3 (W4GAP K1c): a bare suggestions block waiting for the first substantive unit ({unit, value}), or null.
  let pendingSuggestions = null;
  let pendingVerse = null; // ITEM B-4: a verse card waiting for the unit that quotes its verse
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
    const value = renumber(renumberKindOrdinalsInLine(n.value, kindOrdinals, { head: startsLine, g5 }), startsLine);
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
    if (kindOrdinalOf(value, { g5 }) !== heldKind) kindOrdinals[heldKind] = (kindOrdinals[heldKind] || 0) + 1;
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
    if (unitGrades) return collector;
    // ORDER BRAIN-D B2, rule P0D (2026-12-04): THE HEAD SAYS THE GRADE, NOT WHERE TO LOOK FOR IT. MEASURED (the preview of batch 1, witness Q5): «وأما
    // الحكم عليه فانظر ما نقله المصدر أدناه» is no answer to «ما درجته». When a pinned row states the grade WITH ITS OWNER the head says the grade
    // and whose it is, as that row's word (rowGradeClaims; lib/braind-b2.js b2RowGradeWords); when a row grades with no owner named, the head names
    // the collectors and says nothing about a grade.
    if (b2 && b2.P0D) {
      const scoped = String(env?.BRAIND2_LV1 ?? '').trim().toLowerCase() !== 'off';
      const read = scoped ? headlineGradeClaims : rowGradeClaims;
      const claims = [];
      const directions = new Set();
      for (const row of rows) {
        for (const claim of read(pinnedTextOf(row), askedMatn)) {
          directions.add(claim.verb === 'ضعفه');
          if (claims.length < 3 && !claims.some((c) => c.verb === claim.verb && c.owner === claim.owner)) claims.push(claim);
        }
      }
      if (scoped && directions.size > 1) claims.length = 0;
      diagnostic?.note('grade-head', { phrase: lead, searched: rows.map((r) => r.ref), found: claims.length > 0, result: claims.map((c) => c.verb + ' ' + c.owner) });
      if (claims.length || !scoped) return claims.length ? collector.replace(/\.$/u, '') + '، ' + b2RowGradeWords(claims) + '.' : collector;
    }
    return collector.replace(/\.$/u, '') + '، ' + HEAD_SEE_BELOW + '.';
  };
  const send = (piece) => {
    if (dead || !piece) return !dead;
    if (r2f && rewritePending) settleRewriteAsPassage(); // ORDER BRAIN-D B2R2, rule R2F: something is sent while a held unit waits: it leaves its passage first, in its place
    if (r2g && (owedMark || cardWaiting) && !settleSeams()) return false; // ORDER BRAIN-D B2R2, rule R2G: what waited goes out first
    leadPending = reconcileLead(leadPending, piece); // ITEM A-4 (b): the head reads the first unit
    const lead = leadPending;
    leadPending = '';
    if (!emit(lead ? lead + '\n\n' + piece : piece)) { dead = true; return false; }
    text += piece;
    if (f1) for (const m of String(piece).matchAll(F1_VERSE_TAG_RE)) { const key = verseUnitRef(m[0]); if (key) f1Sent.add(key); } // ORDER CC7, cure F1
    return true;
  };
  // ORDER 51 item 2: the words (bare of wa / fa / the article) of every held unit that said something, for the units that point back at them.
  const heldWordSets = [];
  const hold = (reason, unit, deferredAsked = false, holdOpts = {}) => {
    const inHeldSection = !!holdOpts.inHeldSection;
    const noRepair = inHeldSection || !!holdOpts.suppressRepair;
    // ORDER BRAIN-D B2R2, rule R2F: a second hold while one waits -- the first leaves its passage, in its place; and is THIS unit one to write again?
    if (r2f && rewritePending) settleRewriteAsPassage();
    const rewriteIt = r2f && !noRepair && rewriteEligible(reason, unit, deferredAsked);
    if (!rewriteIt && pendingProof && unit !== pendingProof.current && reason !== 'empty' && reason !== 'empty_heading') {
      const orphanProof = pendingProof;
      pendingProof = null;
      hold('dependent_on_held', orphanProof.current, false, { suppressRepair: true });
    }
    const before = rewriteIt ? { held, heldMatns, heldWords: heldWordSets.length, heldKind, prevHeld, prevHeldShown, count: holds[reason] || 0, heldUnits: heldUnits.length, lastHeld, heldListFirst, pendingSep, start: unitStart, pendingProof, lastProofHeld } : null;
    if (rewriteIt && pendingProof) pendingProof = null;
    // ITEM 35-D2 R2 (brain35-2 F1): the clause of a labelled unit is held: its label and subject go out first, on their own
    // (not when the hold is the asked-hadith gate's provisional one, nor when the answer is over or the clause is the marker).
    const labelOut = !!(pendingLabel && unit === pendingLabel.unit && !inHeldSection && !deferredAsked && !notCovered
      && !['not_covered', 'not_covered_sentence', 'tool_announcement', 'removed_person', 'outside_reader_limit'].includes(reason));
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
    // ITEM D2 (133) -- 2026-10-15 brain-line: a held unit that quoted a matn (the matn the reader will not see).
    if (unit && findTargets(String(unit.body || '')).targets.length) heldMatns += 1;
    if (unit && !['empty', 'empty_heading', 'not_covered', 'not_covered_sentence', 'dangling_lead_in', 'tool_announcement', 'repeat'].includes(reason)) {
      heldWordSets.push(new Set(substanceWords(stripCitations(String(unit.body || ''))).map(wordKey).filter((k) => k.length >= 4)));
    }
    if (released === 0) heldBeforeFirst += 1;
    if (reason !== 'empty_heading' && !labelOut && !inHeldSection) {
      const k = kindOrdinalOf(stripCitations(String((unit && unit.body) || '')), { g5 });
      if (k !== null) {
        heldKind = k;
        if (g5) heldSeriesCounts[k] = (heldSeriesCounts[k] || 0) + 1;
      }
    }
    // SPEED PIPES2 fix 14: an empty unit carried nothing, so nothing after it leans on it.
    if (reason !== 'empty') { openingAntecedent = false; prevHeld = true; dialogueNamedSpeaker = false; }
    if (g6 && reason !== 'empty' && reason !== 'empty_heading' && unit) {
      const rawHeld = String(unit.body || '');
      if (isProofUnit(rawHeld)) lastProofHeld = true;
      else if (!isProofReasoningUnit(rawHeld) && reason !== 'dependent_on_held' && reason !== 'dependent_opening') lastProofHeld = false;
    }
    // ORDER BRAIN-D B2R2, rule R2G: the unit an opening that points back will point at, and the first held number of a list not yet begun
    if (r2g && reason !== 'empty') lastHeld = unit ? { unit, at: released } : null;
    if (r2g && unit && lastListNumber === 0 && (!text || /\n/u.test(String(unit.sep || '')))) {
      const item = LIST_ITEM_RE.exec(String(unit.body || ''));
      if (item) heldListFirst = heldListFirst > 0 ? Math.min(heldListFirst, toWestern(item[2])) : toWestern(item[2]);
    }
    holds[reason] = (holds[reason] || 0) + 1;
    // ORDER BRAIN-D B1, rule A1: what was held, the rows it was drafted on, and the part of the question it stood under.
    if (unit) heldUnits.push({ reason, text: String(unit.body || ''), part: partAt, refs: [...String(unit.body || '').matchAll(/\[\[(\d+)\]\]/gu)].map((m) => Number(m[1])) });
    if (rewriteIt) rewritePending = { reason, unit, before }; // ORDER BRAIN-D B2R2, rule R2F: what it leaves waits for the sentence written again (rewriteStep); the repair below stands aside for it
    suppressA2InHeldSection = noRepair;
    if (b1 && b1.A2 && unit && !deferredAsked) repairByPassage(reason, unit); // ORDER BRAIN-D B1, rule A2
    suppressA2InHeldSection = false;
    // ORDER BRAIN-D B1, rule A3: is the unit just held before the reader as its passage (a card of a row it was drafted on)?
    if (reason !== 'empty') {
      prevHeldShown = !inHeldSection && !!(b1 && b1.A3 && unit && !A2_NOT_REPAIRED.has(reason)
        && collectCited(String(unit.body || '')).some((ref) => rowOnPage(byRef.get(ref))));
    }
    if (unit && /\n/u.test(unit.sep) && (pendingSep.match(/\n/gu) || []).length < (unit.sep.match(/\n/gu) || []).length) {
      pendingSep = unit.sep;
    }
    return receipt;
  };

  const sepFor = (unit) => {
    if (!text) return '';
    let sep = unit.sep || ' ';
    if ((pendingSep.match(/\n/gu) || []).length > (sep.match(/\n/gu) || []).length) sep = pendingSep;
    if (forceNewline && !/\n/u.test(sep)) sep = '\n';
    sep = sep.replace(/[ \t\u00a0]+\n/gu, '\n').replace(/\n{3,}/gu, '\n\n');
    if (/\n/u.test(sep)) sep = sep.replace(/^[ \t\u00a0]+|[ \t\u00a0]+$/gu, '');
    return sep || ' ';
  };

  const renumber = (value, startsLine) => {
    const m = LIST_ITEM_RE.exec(value);
    if (!m || !startsLine) {
      if (startsLine) { lastListNumber = 0; heldListFirst = 0; }
      return value;
    }
    const n = toWestern(m[2]);
    let next = n;
    if (lastListNumber > 0 && n > lastListNumber + 1) next = lastListNumber + 1;
    // ORDER BRAIN-D B2R2, rule R2G: a list whose opening items were held starts where they stood (the gap rule above closes the rest)
    else if (r2g && lastListNumber === 0 && heldListFirst > 0 && n > heldListFirst) { next = heldListFirst; seams.listsRestarted += 1; }
    heldListFirst = 0;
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
    for (const card of fresh.length ? pickReaderCards(orderNow.filter(cardEligible), max, cards.buildSourceTag) : []) {
      if (card && card.tag && !emittedPageTags.has(card.tag)) { emittedPageTags.add(card.tag); pieces.push({ tag: card.tag, row: rowOfPage(card) }); }
    }
    for (const row of fresh) {
      if (row.kind !== 'lib_book' || bookCards >= max) continue;
      // SPEED PIPES2 fix 13 (item 8): one card per work and page. MEASURED (round 7, question 7): Sahih Ibn Hibban came
      // in two editions (FC-000703 "- muhaqqaqan", FC-000704 "- mukharrajan"), both kept, both at 2:179, and the key
      // (title and author) made two cards of one page. The key is now the work (the edition mark taken off) and its author:
      // one card per work, as it was one card per book.
      const key = workOf(row.bookTitle || row.title) + '|' + String(row.author || '');
      if (emittedBookKeys.has(key)) continue;
      const card = pickBookCards([row], 1, cards.buildBookTag)[0];
      if (card && card.tag) { emittedBookKeys.add(key); bookCards += 1; pieces.push({ tag: card.tag, row }); }
    }
    // ORDER BRAIN-D B2, rule P3E: a stored fatwa with no link has no card; its source line stands where its card would, once,
    // and is bound to the unit as a card is (the support test and the cards-a-unit bound below)
    if (b2 && b2.P3E) {
      for (const row of fresh) {
        if (row.kind !== 'fatwa' || row.noLink !== true) continue;
        // (ORDER BRAIN-D B2R2, rule R2A: a file's name is not a book's name -- without round 2's switches, or with R2A off, the name is printed as batch 2 printed it)
        const line = r2 && r2.R2A ? b2NoLinkSourceLine(row) : b2NoLinkSourceLine(row, { BRAIND2_R2A: 'off' });
        if (line && !emittedPageTags.has(line)) { emittedPageTags.add(line); pieces.push({ tag: line, row }); }
      }
    }
    if (cards.encyclopediaCards) {
      for (const row of fresh) {
        if (row.kind !== 'encyclopedia' || encycCards >= max) continue;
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
    const unsupported = []; // FIX5D F-D2i: the rows deferred as unsupported for THIS unit -- the mark site does not name them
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
      if (sending.length >= BW2_CARDS_PER_UNIT) { if (piece.row) owedCards.set(piece.row, piece.tag); continue; }
      sending.push(piece);
    }
    return { sending, unsupported };
  };
  // the cards the plan chose, sent under the unit in the plan's order
  const emitCards = (plan) => {
    for (const piece of plan.sending) {
      // ORDER CURE R6, cure E1: the card waits in the answer's list (holdEndCard) and goes out after the last unit
      if (e1) {
        if (!holdEndCard(piece)) cardsSent += 1;
        readerCards.push(piece.row || { kind: 'card', id: 'bw2-reader-card-' + cardsSent, tag: piece.tag });
        if (piece.row && piece.row.kind === 'encyclopedia') shownEncycRows.add(piece.row);
        continue;
      }
      // ORDER BRAIN-D B2R2, rule R2G: a card of a book another pinned row shows at the same place waits for what follows it (sendPassage)
      if (piece.row && hasTwin(piece.row)) { if (!settleSeams()) return; cardWaiting = { tag: piece.tag, rows: [piece.row] }; }
      else if (!send('\n' + piece.tag)) return;
      cardsSent += 1;
      readerCards.push(piece.row || { kind: 'card', id: 'bw2-reader-card-' + cardsSent, tag: piece.tag });
      forceNewline = true;
      if (piece.row && piece.row.kind === 'encyclopedia') shownEncycRows.add(piece.row);
    }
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
  async function check(body, askedFirst = false, partName = false, readersOwn = false, supported = null) {
    const ownRefs = collectCited(body);
    const refs = [...new Set([...ownRefs, ...(supported?.refs || [])])];
    let d5OwnRescue = false;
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
    // ORDER BRAIN-D B2R2, rule R2E: THE WRITER DOES NOT SPEAK OF THE WORKSHOP. A unit that carries, anywhere in it, one of the names the
    // instructions use between the server and the writer («the comparative book», «the fatwa shown», «the pinned texts» ...:
    // lib/braind-b2.js B2_WORKSHOP_LABELS, a closed list of OUR names, each taken from an instruction of this tree) is held
    // like any held unit, before the support tests: it ascribes to a name no reader was ever given. Nothing here reads the
    // question. The reason is unsupported_attribution, as for a book that was not retrieved (below): a new reason name would
    // add a telemetry field outside the text guard's list and a line to api/ask.js; the diagnostic names the test apart.
    if (r2 && r2.R2E) {
      const label = b2WorkshopLabel(value);
      if (label) workshopLabels += 1;
      if (diagnostic ? diagnostic.test('workshop-label', (!!label), 'unsupported_attribution', { phrase: label, searched: 'unit text', found: null, foundReason: 'the closed list of the workshop\'s own names' }) : (!!label)) return { ok: false, reason: 'unsupported_attribution' };
    }
    if (diagnostic ? diagnostic.test('removed-person', (removedPerson && sentenceNamesRemovedPerson(value, removedPerson)), 'removed_person', { phrase: removedPerson, searched: 'unit text', found: null, foundReason: 'see predicate result' }) : (removedPerson && sentenceNamesRemovedPerson(value, removedPerson))) {
      return { ok: false, reason: 'removed_person' };
    }

    // SPEED FIX 3, C4: the hadith proofs come first. (a) a kept row carries it -- released on that row as
    // its citation, cited or not; else (b) the takhrij proves it -- released with the takhrij's
    // parenthetical, as today. What neither proves goes on below exactly as before, under today's reasons.
    const suggestions = shortSuggestions(body);
    if (sourceLimit && !partName && !suggestions && statesRuling(normalizeArabic(value))
      && !boundRows.some(row => sentenceSupportedByText(value, pinnedTextOf(row)))) {
      return { ok: false, reason: 'outside_reader_limit' };
    }
    const originalNarrationText = value;
    const writtenNarrations = b2?.P0A && useNarrationContext
      ? explicitNarrations(value, { widened: g7 }).filter((t) => !askedMatn || !sameCarriedMatn(t.matn, askedMatn))
      : [];
    const ownMatns = findTargets(value).targets.map((target) => target.matn);
    // C7: a unit that opens "this hadith" while the answer awaits its first proof means the asked hadith.
    const referent = askedFirst && askedMatn ? [askedMatn] : (lastMatns.length ? lastMatns : (askedMatn ? [askedMatn] : []));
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
      review = reviewAnswer({ text: reviewText, evidence: cited.map((row) => evidenceOf(row, refs)), domain: 'fiqh', mode, question, priorText: [aboveText, text, pendingProof?.previewText].filter(Boolean).join('\n'),
        priorGradeText: [aboveText, leadLine, text, pendingProof?.previewText].filter(Boolean).join('\n') });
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
    const K3_COLON_DISPUTE_LEAD_RE = /(?:تفصيل|خلاف|اختلاف|اختلف|اختلفت|اقوال|اراء|قولان|قولين|مذهبان|مذهبين|فريقان|مسالتان)/u;
    const familySupported = (family) => {
      const direct = pinnedFolded.some((t, i) => {
        const found = family.support.some((re) => re.test(t));
        diagnostic?.note('group-evidence', { phrase: family.claim.map((re) => folded.match(re)?.[0]).filter(Boolean),
          searched: [cited[i].ref], found });
        return found;
      });
      if (direct) return true;
      if (useK3 && family === GROUPS[0] && cited.length > 0) {
        const colonMatch = /^([^\n:：]{3,200}[:：])\s*([\s\S]+)$/u.exec(value);
        if (colonMatch) {
          const leadFold = normalizeArabic(colonMatch[1]);
          const restFold = normalizeArabic(colonMatch[2]);
          if (family.claim.some((re) => re.test(leadFold))
            && !family.claim.some((re) => re.test(restFold))
            && K3_COLON_DISPUTE_LEAD_RE.test(leadFold)
            && !foldedKeysIn(leadFold, CONSENSUS_KEYS).length) {
            const restSchools = schoolKeysIn(restFold);
            const bodyNamesSupportedAuthorities = (restSchools.length > 0 && restSchools.every((key) => ownSchools.has(key)
              || pinnedFolded.some((t) => (schoolOfKey(key) ? namesSchool(t, schoolOfKey(key)) : t.includes(key)))))
              || review.annotations.some((n) => n.action === 'kept-sourced-attribution');
            if (bodyNamesSupportedAuthorities) {
              diagnostic?.note('group-evidence', { phrase: family.claim.map((re) => leadFold.match(re)?.[0]).filter(Boolean),
                searched: cited.map((r) => r.ref), found: true, via: 'colon-detail-lead' });
              return true;
            }
          }
        }
      }
      return false;
    };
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
    for (const note of review.annotations) {
      diagnostic?.note('reviewer-annotation', { phrase: note.claimedAuthority || note.input, searched: cited.map((r) => r.ref), action: note.action, found: note.action === 'kept-sourced-attribution' ? true : HOLD_ACTIONS.has(note.action) ? false : null, annotation: note });
      // The reviewer can tag an explanation without filling claimedAuthority.
      // Its existing book-attribution grammar still identifies a credit in that note.
      if (!suggestions && note.action === 'tagged-fiqh-understanding' && !note.claimedAuthority
        && boundRows.some((row) => row.kind === 'lib_book' || row.kind === 'encyclopedia')) {
        const strictMissing = attributedBooks(note.input).find((book) => unboundCatalogueCredit(book, boundRows));
        const missing = useCitationSection
          ? attributedBooks(note.input).find((book) => unboundCatalogueCredit(book, boundRows, note.input, true, env))
          : strictMissing;
        if (strictMissing && !missing) d5OwnRescue = true;
        if (missing) {
          diagnostic?.test('reviewer-attribution', true, 'unsupported_attribution', { phrase: missing, searched: boundRows.map((row) => row.ref), found: false, annotation: note });
          return { ok: false, reason: 'unsupported_attribution' };
        }
      }
      if (suggestions || !HOLD_ACTIONS.has(note.action)) continue;
      const creditOnly = note.action === 'removed-unsupported-attribution' || note.action === 'kept-unsupported-attribution-marked';
      if (supported && creditOnly) continue;
      if (supported && !creditOnly) return { ok: false, reason: 'unsupported_attribution' };
      if (note.claimedAuthority && groupSupported(String(note.claimedAuthority))) continue;
      // C4: a credit naming nothing but what the proof proved is not held for want of a scholar's row.
      if (waived(note)) continue;
      const detail = { phrase: note.claimedAuthority || note.input, searched: cited.map((r) => r.ref), found: false, annotation: note };
      const licensedBy = boundRows.filter((row) => row.kind === 'lib_book' || row.kind === 'encyclopedia');
      if (!schoolAbsence && licensedBy.length && !unboundCatalogueCredit(note.claimedAuthority, boundRows, note.input)) {
        diagnostic?.note('reviewer-attribution', { ...detail, licensedBy: licensedBy.map((row) => row.ref) });
        attributionObserved = true;
        continue;
      }
      if (useCitationSection && creditOnly && !schoolAbsence && boundRows.length) {
        const isQuran = (q) => findQuranAll(q).length > 0;
        const reportingRows = boundRows.filter((row) => rowSupportsReportedClaim(row, note.claimedAuthority, note.input, pinnedTextOf(row), { isQuran, catalogueAuthorsForTitle, env, catalogueTitleOfRow }));
        if (reportingRows.length) {
          d5OwnRescue = true;
          diagnostic?.note('reviewer-attribution', { ...detail, licensedBy: reportingRows.map((row) => row.ref) });
          attributionObserved = true;
          continue;
        }
      }
      diagnostic?.test('reviewer-attribution', true, 'unsupported_attribution', detail);
      return { ok: false, reason: 'unsupported_attribution' };
    }
    if (!attributionObserved) diagnostic?.test('reviewer-attribution', false, 'unsupported_attribution', { phrase: review.annotations.map((n) => n.claimedAuthority).filter(Boolean), searched: cited.map((r) => r.ref), found: true });
    const actions = review.verdict.sentences.map((sentence) => sentence.action);
    const consensus = suggestions ? [] : foldedKeysIn(folded, CONSENSUS_KEYS);
    const schools = suggestions ? [] : schoolKeysIn(folded);
    const prophet = frameNamesProphet(value);
    // FIX 48 item 5: a Prophetic saying written with no quotation marks is read by the pass too (lib/takhrij.js, options.unquoted), so the unit's
    // closing lookup is asked for it as for a quoted matn. Only the QUOTED matns below can hold the unit (unsupported_matn): the library must carry
    // the unquoted words themselves, or nothing is written and nothing is held.
    const quotesMatn = ownMatns.length > 0 || findTargets(value, { unquoted: true }).targets.some((target) => target.unquoted === true);
    const groups = groupFamiliesIn(folded);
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
    const nonclaim = supported?.kind === 'frame' || supported?.kind === 'search';
    const namedByReader = suggestions || (partName && readersOwn) || nonclaim;
    const attributes = !suggestions && ((proof === null
      ? actions.some((action) => ATTRIBUTING_ACTIONS.has(action)) || prophet || quotesMatn || claim !== null
      : review.annotations.some((note) => ATTRIBUTING_ACTIONS.has(note.action) && !waived(note)))
      || consensus.length > 0 || (!namedByReader && (schools.length > 0 || groups.length > 0)) || grading || (partName && nameReportsSpeech(folded)));
    if (diagnostic ? diagnostic.test('uncited-attribution', (attributes && !cited.length && !nonclaim), 'uncited_attribution', { phrase: value, searched: cited.map((r) => r.ref) }) : (attributes && !cited.length && !nonclaim)) return { ok: false, reason: 'uncited_attribution' };
    // ITEM C2 (axis row 4) -- 2026-10-15 brain-line: a source line the writer wrote itself («المصدر: …») with no
    // cited row names a source nothing in this answer carries: held as the uncited attribution it is.
    if (diagnostic ? diagnostic.test('uncited-source-line', (!cited.length && MODEL_SOURCE_LINE_RE.test(value)), 'uncited_attribution', { phrase: value, searched: cited.map((r) => r.ref) }) : (!cited.length && MODEL_SOURCE_LINE_RE.test(value))) return { ok: false, reason: 'uncited_attribution' };
    // ITEM C5 (125 a; axis row 10) -- 2026-10-15 brain-line: a unit that attributes to a book that none of the answer's
    // rows carries is held (measured: «جاء في المجموع للنووي…» on an encyclopedia row alone was released). Reason
    // unsupported_attribution -- a new reason name would add a telemetry field outside the text guard's list.
    if (!suggestions) {
      const allUnretrieved = unretrievedBooks(value, rows);
      const isQuran = (q) => findQuranAll(q).length > 0;
      const missing = useCitationSection && boundRows.length
        ? allUnretrieved.filter((book) => !boundRows.some((row) => rowSupportsReportedClaim(row, book, value, pinnedTextOf(row), { isBook: true, isQuran, catalogueAuthorsForTitle, env, catalogueTitleOfRow })))
        : allUnretrieved;
      if (allUnretrieved.length && !missing.length) d5OwnRescue = true;
      if ((diagnostic ? diagnostic.books(missing, rows) : missing).length) return { ok: false, reason: 'unsupported_attribution' };
    }
    // ORDER A2 item 1: a part's NAME is read for a ruling on every runtime and whatever the switch says, and by its own words too
    const rulingStated = !suggestions && (partName ? nameStatesRuling(folded) : holdUncitedRulings && statesRuling(folded));
    if (diagnostic ? diagnostic.test('uncited-ruling', (rulingStated && !cited.length && !nonclaim), 'uncited_ruling', { phrase: value, searched: cited.map((r) => r.ref) }) : (rulingStated && !cited.length && !nonclaim)) return { ok: false, reason: 'uncited_ruling' };
    if (diagnostic ? diagnostic.test('unsupported-group', (!namedByReader && !groups.every(familySupported)), 'unsupported_group', { phrase: groups.flatMap((family) => family.claim.map((re) => folded.match(re)?.[0]).filter(Boolean)), searched: cited.map((r) => r.ref) }) : (!namedByReader && !groups.every(familySupported))) return { ok: false, reason: 'unsupported_group' };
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
      return cited.some((row, i) => namesSchool(pinnedFolded[i], school, folded) && sentenceSupportedByText(unitPlain, pinnedTextOf(row)) // ITEM 35-D3 D6 (ii) (brain35-3 X8)
        && sameStanceOnSchool(canonicalSchools(folded), school, pinnedFolded[i], pinnedTextOf(row), folded)); // brain35-4 Y3: the raw row for the sentence window, the raw unit for the imam reading
    };
    const schoolSupported = diagnostic ? (key) => {
      const found = schoolSupportResult(key);
      diagnostic?.note('school-evidence', { phrase: key, searched: cited.map((r) => r.ref), found, ownSchools: [...ownSchools] });
      return found;
    } : schoolSupportResult;
    const unsupportedSchools = namedByReader ? [] : schools.filter((key) => !schoolSupported(key));
    const schoolDetail = { phrase: schools, searched: cited.map((row) => row.ref), ownSchools: [...ownSchools] };
    const licensedSchool = (key, row) => schoolOfKey(key) && (row.kind === 'encyclopedia'
      || (row.kind === 'lib_book' && (comparativeBook(row) || schoolOfRow(row) === schoolOfKey(key))));
    if (!supported && !schoolAbsence && unsupportedSchools.length && unsupportedSchools.every((key) => boundRows.some((row) => licensedSchool(key, row)))) {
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
    // ORDER BRAIN-D B1, rule B1: THE NARRATION IS KEPT WITH ITS STORED RECORD. The check is about to refuse this unit's account of a
    // narration (who collected it, how it was graded) -- or the narration itself, because the prose credited books no page proved.
    // Where the library pass over THIS unit already holds a record for a narration it quotes (lib/takhrij.js storedRecordOf: the
    // collector the library confirmed, the Companion, a grade only with its owner), the narration is kept and that record is what
    // is said about it; nothing of the refused account is kept. No library call is made here -- the record is the one in hand.
    // Not for a narration already shown above, and not for a quotation that is itself a grader's verdict.
    const keepByRecord = (needs) => {
      if (!(b1 && b1.B1) || !pass || !Array.isArray(pass.records) || !pass.records.length) return null;
      if (needs && !pass.records.some((record) => record && record.collector && record.matn === needs)) return null;
      const quoted = findTargets(value).targets.map((target) => target.matn);
      const lines = [];
      for (const record of pass.records) {
        if (!record || !record.matn || !record.collector || !quoted.includes(record.matn) || carriesGradeClaim(record.matn)) continue;
        const words = substanceWords(record.matn);
        if (words.length < 3 || foldedReleased.includes(words.join(' ')) || lines.some((line) => line.includes(record.matn))) continue;
        lines.push(storedRecordSentence(record));
      }
      if (!lines.length || (needs && !lines.some((line) => line.includes(needs)))) return null;
      const kept = renderHadithLeadQuotes(lines.join(' '), useS28);
      diagnostic?.note('takhrij-record', { phrase: value, searched: 'the takhrij record of this unit', result: kept });
      return { ok: true, text: kept, cited: [], proved: false, provedAsked: false, record: true };
    };
    if (quotesMatn) {
      for (const target of findTargets(value).targets) {
        const carried = cited.some((row) => rowCarriesMatn(pinnedTextOf(row), target.matn, carriedFoldOf(row)))
          || sourcedMatns.includes(target.matn)
          || (proof !== null && claim.matns.some((matn) => sameCarriedMatn(matn, target.matn)));
        if (!carried) { const kept = keepByRecord(target.matn); if (kept) return kept; } // ORDER BRAIN-D B1, rule B1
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
        const carried = ascribed.length > 0
          && (cited.some((row) => rowCarriesMatn(pinnedTextOf(row), ascribed, carriedFoldOf(row))
            || (g6 && foldCarriedLoose(ascribed).length >= MIN_CARRIED_LETTERS && foldCarriedLoose(pinnedTextOf(row)).includes(foldCarriedLoose(ascribed))))
            || sourcedMatns.some((matn) => sameCarriedMatn(matn, ascribed)));
        if (diagnostic ? diagnostic.test('unquoted-matn', (!carried), 'unsupported_matn', { phrase: ascribed, searched: cited.map((r) => r.ref), found: carried, sourcedMatns, proof }) : (!carried)) return { ok: false, reason: 'unsupported_matn' };
      }
    }

    // C4: each credit span that names only what the proof proved goes to the lock as a proved page (the
    // span beside each matn of the claim), for this unit alone.
    const provedPages = proof === null ? [] : takhrijSpans(value).filter((span) => provedSpan(span, claim))
      .flatMap((span) => claim.matns.map((matn) => ({ title: '', passage: value.slice(span.start, span.end) + ' ' + matn })));
    if (g6 && cited.length > 0 && !/(?:موضوع|علل|ضعفاء|باطل|منكر|لا\s+اصل)/u.test(folded)) {
      const sourcedAuthorities = review.annotations
        .filter((n) => n && n.action === 'kept-sourced-attribution' && n.claimedAuthority)
        .map((n) => normalizeArabic(String(n.claimedAuthority)).trim())
        .filter((a) => a.length >= 3);
      if (sourcedAuthorities.length) {
        for (const span of takhrijSpans(value)) {
          if (span.kind === 'attribution' && span.phrase.startsWith('اورده ') && sourcedAuthorities.some((auth) => span.phrase.includes(auth))) {
            provedPages.push({ title: '', passage: value.slice(span.start, span.end) });
          }
        }
      }
    }
    // ITEM A-3 (c) (brain35, 2026-11-06; TIRMIDHI): the asked matn, so a page that enumerates hadiths binds each credit to its item.
    const citedPages = cited.map(pageOf);
    const locked = lockTakhrij(value, [...citedPages, ...proofs, ...provedPages], { askedMatn, citedPages });
    diagnostic?.note('takhrij-lock', { phrase: value, searched: [...cited.map(pageOf), ...proofs, ...provedPages], result: locked });
    if (locked.outcome === 'REFUSED') { const kept = keepByRecord(''); if (kept) return kept; } // ORDER BRAIN-D B1, rule B1
    if (diagnostic ? diagnostic.test('takhrij-refusal', (locked.outcome === 'REFUSED'), 'takhrij_refused', { phrase: value, searched: cited.map((r) => r.ref) }) : (locked.outcome === 'REFUSED')) return { ok: false, reason: 'takhrij_refused' };
    value = String(locked.text || '').trim();
    if (diagnostic ? diagnostic.test('takhrij-text', (!value), 'takhrij_emptied', null) : (!value)) return { ok: false, reason: 'takhrij_emptied' };
    // ITEM B-2 (a) (brain35, 2026-11-06): the lock removed a credit and left its frame behind.
    if (locked.removed.length && EMPTIED_FRAME_RE.test(value)) {
      const pruned = dropEmptiedFrameSentence(value);
      if (diagnostic ? diagnostic.test('emptied-frame', (!pruned.trim() || onlyFrameWords(pruned)), 'takhrij_emptied_frame', { phrase: value, searched: 'the locked text', found: null, foundReason: 'see predicate result' }) : (!pruned.trim() || onlyFrameWords(pruned))) return { ok: false, reason: 'takhrij_emptied_frame' };
      value = pruned;
    }
    if (useJ1 && locked.removed.length && hasBrokenCutSentence(value)) {
      if (diagnostic) diagnostic.test('j1-cut-sentence', true, 'takhrij_emptied_frame', { phrase: value, searched: 'post-lock sentence completeness', found: false });
      return { ok: false, reason: 'takhrij_emptied_frame' };
    }
    const probe = GRADE_CARRIER + value;
    const graded = dropUnsourcedGrades(probe, { followedByCard: cited.length > 0 }).text;
    if (diagnostic ? diagnostic.test('grade-rule', (!graded.startsWith(GRADE_CARRIER)), 'grade_rule_failed', { phrase: value, searched: cited.map((r) => r.ref) }) : (!graded.startsWith(GRADE_CARRIER))) return { ok: false, reason: 'grade_rule_failed' };
    value = graded.slice(GRADE_CARRIER.length).trim();
    if (diagnostic ? diagnostic.test('grade-text', (!value), 'grade_emptied', null) : (!value)) return { ok: false, reason: 'grade_emptied' };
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
    const pointedRetell = SHOWN_FATWA_OPENERS.test(stripCitations(value).trim()) && retellsAbove(words);
    const sameOpening = openingWords && ownRefs.length === 1 && refs.length === 1 && refs[0] === shownOpening.ref;
    // Returning to the opening authority after a different cited view supplies an attribution in that comparison.
    const shownAbove = !pointedRetell && sameOpening && !lastCited.some(row => row.ref !== shownOpening.ref)
      && retellsAbove(words, openingWords)
      && !carriesGradeClaim(value, env) && !bareGradeSpans(value).length && !collectionsNamed(value, true).length
      && !directMatchFloor(shownOpening.text, value).restricted.length
      && ![...wordGrams(value)].some(gram => unseenOpeningWords.has(gram));
    const retell = Boolean(pointedRetell || shownAbove);
    if (diagnostic ? diagnostic.test('repeat-direct-fatwa-retold', retell, 'repeat', { phrase: value, searched: 'direct fatwa text', found: null, foundReason: 'see predicate result' }) : retell) return { ok: false, reason: 'repeat', shownAbove };
    // ORDER BRAIN-D B2, rule P0A: NO BARE NARRATION. Every check above has passed this unit. A narration ascribed to the Prophet
    // that it still leaves with no collector named (bareNarrationsOf: not the asked narration, not a verse) is completed, in this
    // order: (1) the collector the library pass over THIS unit confirmed and did not write (the record batch 1 rule B1 keeps:
    // the prose had a credit of its own that the lock then removed), in the library's own parentheses; (2) the collector the
    // cited row itself names for it, said as that row's word (lib/braind-b2.js b2RowCollectorWords). The words stand where the
    // library's parentheses would stand; a narration written without quotation marks takes them at the end of its sentence.
    // Where neither names one, or the sentence has no safe place for the words, the unit is held ('unsupported_matn': no new
    // reason name, the text guard's list is closed) and batch 1 rule A2 may show its passage. No library call is made here.
    if (b2 && b2.P0A) {
      const bare = bareNarrationsOfImpl(value, askedMatn, g6);
      if (bare.length) {
        const all = findTargets(value, { unquoted: true }).targets;
        const records = pass && Array.isArray(pass.records) ? pass.records : [];
        let next = value;
        let failed = '';
        for (let i = bare.length - 1; i >= 0 && !failed; i -= 1) {
          const one = bare[i];
          const record = records.find((r) => r && r.collector && r.matn && sameCarriedMatn(r.matn, one.matn));
          const names = [];
          let creditRow = cited[0] || null;
          const tails = useNarrationEnd ? [...(record?.narrationTails || [])] : null;
          if (!record || (tails && !tails.length)) {
            for (const row of cited) {
              for (const text of new Set([row && row.fullText, row && row.text, row && row.writerText].map((t) => String(t || '')).filter(Boolean))) {
                const named = rowCollectorsForImpl(text, one.matn, g6);
                if (!names.length && named.length) creditRow = row;
                for (const name of named) if (!names.includes(name)) names.push(name);
                if (named.length && tails) tails.push(...sourceNarrationTails(text, one.matn));
              }
            }
          }
          const j3Clause = !record && useJ3 ? j3TransmittedCollectorClause(names, creditRow) : '';
          const words = record ? String(record.collector).trim() : (useJ3 ? j3Clause : b2RowCollectorWords(names));
          const after = one.frame ? null : all.find((t) => t.start > one.start);
          const ceiling = after ? after.leadStart : -1;
          const unitEnd = next.replace(/[\s.!؟?]+$/u, '').length;
          let at = -1;
          if (!words) at = -1;
          else if (one.frame) at = unitEnd;
          else if (one.unquoted && !useNarrationEnd) {
            const stop = next.slice(one.end).search(/[.!؟\n]/u);
            at = stop < 0 ? unitEnd : one.end + stop;
            if (after && at > after.leadStart) at = -1;
          } else {
            const slot = parentheticalSlot(next, one, ceiling, tails, useNarrationEnd ? cited.map(row => row.bookTitle || row.title) : null);
            if (slot) at = slot.at;
          }
          diagnostic?.note('bare-narration', { phrase: one.matn, searched: cited.map((r) => r.ref), found: !!words, result: words, source: record ? 'library record' : names.length ? 'cited row' : null, placed: at >= 0 });
          if (at < 0) { failed = one.matn; break; }
          next = j3Clause ? insertJ3TransmissionAt(next, at, j3Clause, -1, useK3) : (next.slice(0, at) + ' (' + words + ')' + next.slice(at));
        }
        if (diagnostic ? diagnostic.test('bare-narration', !!failed, 'unsupported_matn', { phrase: failed, searched: cited.map((r) => r.ref), found: !failed }) : failed) return { ok: false, reason: 'unsupported_matn' };
        value = next;
      }
    }
    if (useNarrationContext && writtenNarrations.length) {
      const targets = retainedNarrations(value, writtenNarrations, originalNarrationText, { widened: g7 })
        .filter((t) => !askedMatn || !sameCarriedMatn(t.matn, askedMatn));
      for (let i = targets.length - 1; i >= 0; i -= 1) {
        const target = targets[i];
        const floor = i ? targets[i - 1].end : 0;
        const ceiling = targets[i + 1]?.leadStart ?? -1;
        const result = completeNarrationCredit(value, target, floor, ceiling, cited, pass, g7, useJ3, useK3);
        diagnostic?.note('narration-collector-context', { phrase: target.matn, searched: cited.map((row) => row.ref), found: result !== null });
        if (result === null) return { ok: false, reason: 'unsupported_matn' };
        value = result;
      }
    }
    value = renderHadithLeadQuotes(value, useS28);
    if (useJ1) value = cleanRenderedPunctuation(value, useJ5, useK3);
    else if (useJ5) value = normalizeReaderMarks(value);
    return { ok: true, text: value, cited, proved: proof !== null, d5OwnRescue,
      sourceRecords: (supported || d5OwnRescue) ? pass?.records : undefined,
      sourceEntries: (supported || d5OwnRescue) ? pass?.entries : undefined,
      provedAsked: proof !== null && askedMatn !== '' && claim.matns.some((matn) => sameCarriedMatn(matn, askedMatn)) };
  }

  // R3: the marker came (or the writer wrote the sentence itself). Nothing not yet released is released
  // after this: units still queued are dropped, the rest of the stream is not cut.
  const markNotCovered = (route) => { diagnostic?.marker(route); notCovered = true; pendingLead = null; pendingReport = null; };

  function mergePieces(pieces) {
    const joined = { sep: pieces[0].sep, body: pieces.map((piece, i) =>
      (i ? piece.sep || ' ' : '') + piece.body).join(''), lead: true };
    if (section) { joined.d5Start = pieces[0].d5Start; joined.d5End = pieces.at(-1).d5End; }
    diagnostic?.merge(joined, pieces);
    return joined;
  }

  function checkedSourceWords(body, output, sourceRows, records, entries) {
    const texts = sourceRows.map((row) => ' ' + normalizeArabic(pinnedTextOf(row)) + ' ');
    const compactSources = sourceRows.map((row) => carriedFoldOf(row));
    const evenStraight = (body.match(/"/gu) || []).length % 2 === 0;
    const quoteRe = evenStraight ? /«([^«»]+)»|“([^“”]+)”|"([^"\n]+)"/gu : /«([^«»]+)»|“([^“”]+)”/gu;
    for (const quote of stripCitations(body).replace(/<[^>]+>/gu, ' ').matchAll(quoteRe)) {
      const words = (quote[1] || quote[2] || quote[3] || '').trim();
      const fw = normalizeArabic(words).split(' ').filter(Boolean);
      if (fw.length < 2 || findQuranAll(words).length) continue;
      const cf = foldCarried(words);
      const carried = (cf.length >= MIN_CARRIED_LETTERS && compactSources.some((s) => s.includes(cf)))
        || texts.some((source) => source.includes(' ' + fw.join(' ') + ' '));
      if (!carried) return { ok: false, reason: 'unsupported_attribution' };
    }
    // Verify <hadith> cards: exact text on a row, valid attribute if present, and collector from row or takhrij record.
    for (const card of body.matchAll(/<hadith\b([^>]*)>([\s\S]*?)<\/hadith>/giu)) {
      const rawAttrs = card[1].trim();
      let written = '';
      let writtenRuling = '';
      if (!g6) {
        const attribute = /^\s*narrator\s*=\s*(["'])([^"']+)\1\s*$/iu.exec(card[1]);
        if (rawAttrs && !attribute) return { ok: false, reason: 'unsupported_attribution' };
        written = attribute?.[2] || '';
      } else if (rawAttrs) {
        let rest = rawAttrs;
        const attrRe = /^\s*(narrator|ruling)\s*=\s*(["'])([^"']*)\2/iu;
        const seenAttrs = new Set();
        while (rest.trim()) {
          const m = attrRe.exec(rest);
          if (!m) return { ok: false, reason: 'unsupported_attribution' };
          const key = m[1].toLowerCase();
          if (seenAttrs.has(key)) return { ok: false, reason: 'unsupported_attribution' };
          seenAttrs.add(key);
          if (key === 'narrator') written = m[3].trim();
          else if (key === 'ruling') writtenRuling = m[3].trim();
          rest = rest.slice(m[0].length);
        }
      }
      const matn = foldCarried(card[2]);
      const matnLoose = foldCarriedLoose(card[2]);
      const matching = sourceRows.filter((row) => (matn.length >= MIN_CARRIED_LETTERS && carriedFoldOf(row).includes(matn))
        || (g6 && matnLoose.length >= MIN_CARRIED_LETTERS && foldCarriedLoose(pinnedTextOf(row)).includes(matnLoose)));
      const names = new Set();
      const titles = new Set();
      for (const row of matching) {
        const book = ladderRowFor(bookIdOf(row.recordId || row.subjectId));
        if (book && !book.grader) {
          names.add(book.display);
          titles.add(normalizeArabic(String(row.bookTitle || '').split(/\s+[-–—=]\s+/u)[0]));
        }
        for (const name of rowCollectorsForImpl(pinnedTextOf(row), card[2], g6)) names.add(name);
      }
      const matchingRecord = records?.find((r) => r && r.collector && sameCarriedMatn(r.matn, card[2]));
      const matchingEntries = (entries || []).filter((e) => e && e.matn && sameCarriedMatn(e.matn, card[2]));
      for (const entry of matchingEntries) {
        for (const b of entry.books || []) {
          titles.add(normalizeArabic(b));
          for (const c of collectionsNamed(b, true)) names.add(COLLECTION_DISPLAY.get(c) || c);
        }
      }
      if (!matching.length && !matchingRecord && !matchingEntries.some((e) => (e.books || []).length)) {
        return { ok: false, reason: 'unsupported_matn' };
      }
      if (!names.size && !matchingRecord) return { ok: false, reason: 'unsupported_matn' };
      const cardKeptInOutput = output.includes(card[0]);
      if (written && (!g6 || cardKeptInOutput)) {
        const provedCols = [...names].flatMap((n) => collectionsNamed(n, true));
        const rowCarriesWritten = g6 && foldCarriedLoose(written).length >= 6
          && matching.some((row) => foldCarriedLoose(pinnedTextOf(row)).includes(foldCarriedLoose(written)));
        const okWritten = rowCarriesWritten
          || titles.has(normalizeArabic(written))
          || [...names].some((name) => normalizeArabic(written) === normalizeArabic(name))
          || (provedCols.length > 0 && claimOnlyNames(written, { collections: provedCols, narrators: [] }))
          || (matchingRecord && normalizeArabic(written) === normalizeArabic(matchingRecord.collector));
        if (!okWritten) return { ok: false, reason: 'unsupported_attribution' };
      }
      if (g6 && writtenRuling && cardKeptInOutput) {
        const rulingLoose = foldCarriedLoose(writtenRuling);
        const okRuling = (rulingLoose.length >= 4 && matching.some((row) => foldCarriedLoose(pinnedTextOf(row)).includes(rulingLoose)))
          || matching.some((row) => rowGradeClaimsImpl(pinnedTextOf(row), card[2], true).some((c) => normalizeArabic(writtenRuling).includes(normalizeArabic(c.verb)) && normalizeArabic(writtenRuling).includes(normalizeArabic(c.owner))))
          || (matchingRecord?.grade && normalizeArabic(matchingRecord.grade).includes(normalizeArabic(writtenRuling)));
        if (!okRuling) return { ok: false, reason: 'unsupported_attribution' };
      }
      if (cardKeptInOutput) {
        if (!written) {
          if (!names.size) return { ok: false, reason: 'unsupported_matn' };
          const cardCredit = useJ3
            ? ('، ' + j3TransmittedCollectorClause([...names], matching[0] || sourceRows[0] || null))
            : (' (' + b2RowCollectorWords([...names]) + ')');
          output = output.replace(card[0], card[0] + cardCredit);
        }
      } else {
        if (!foldCarried(output).includes(matn) && !(g6 && foldCarriedLoose(output).includes(matnLoose))) {
          return { ok: false, reason: 'unsupported_attribution' };
        }
        if (!unitNamesCollector(output)) {
          if (!names.size) return { ok: false, reason: 'unsupported_matn' };
          const closeQuote = output.lastIndexOf('»');
          if (useJ3) {
            const j3c = j3TransmittedCollectorClause([...names], matching[0] || sourceRows[0] || null);
            output = closeQuote >= 0 ? insertJ3TransmissionAt(output, closeQuote + 1, j3c, -1, useK3) : (output + '، ' + j3c);
          } else if (closeQuote >= 0) {
            output = output.slice(0, closeQuote + 1) + ' (' + b2RowCollectorWords([...names]) + ')' + output.slice(closeQuote + 1);
          } else {
            output += ' (' + b2RowCollectorWords([...names]) + ')';
          }
        }
      }
    }
    const wordsOfVerse = (phrase) => {
      const refs = findQuranAll(phrase);
      const ref = refs.includes(pendingVerse?.ref) ? pendingVerse.ref : refs.length === 1 ? refs[0] : '';
      return ref ? canonicalQuranPhrase(phrase, ref) : '';
    };
    const divine = /(?:[وف]?(?:قال|يقول)\s+(?:الله(?:\s+(?:تعالى|عز وجل|سبحانه(?: وتعالى)?))?|تعالى|سبحانه)|[وف]?(?:قوله|لقوله|بقول|بقوله)\s+(?:تعالى|سبحانه|عز وجل)|الآية\s*[:：])\s*[:：]?\s*[﴿«{]?([^﴾»}،؛.!؟\n]+)/gu;
    for (const match of [...output.matchAll(divine)].reverse()) {
      const phrase = match[1].trim();
      let canonical = wordsOfVerse(phrase);
      let replaceLen = phrase.length;
      if (!canonical) {
        const runs = quranRunsIn(phrase);
        if (runs.length && runs[0].start === 0) {
          const prefix = phrase.slice(0, runs[0].end);
          canonical = wordsOfVerse(prefix);
          replaceLen = prefix.length;
        }
      }
      if (!canonical) return { ok: false, reason: 'unsupported_attribution' };
      const start = match.index + match[0].lastIndexOf(phrase);
      output = output.slice(0, start) + canonical + output.slice(start + replaceLen);
    }
    for (const marked of [...output.matchAll(/﴿([^﴿﴾]+)﴾|\{([^{}]+)\}|«([^«»]+)»|“([^“”]+)”/gu)].reverse()) {
      const words = marked[1] || marked[2] || marked[3] || marked[4];
      if (!marked[1] && !marked[2] && !findQuranAll(words).length) continue;
      const canonical = wordsOfVerse(words);
      if (!canonical) return { ok: false, reason: 'unsupported_attribution' };
      output = output.slice(0, marked.index + 1) + canonical + output.slice(marked.index + marked[0].length - 1);
    }
    return { ok: true, text: output };
  }

  async function resolveCitationSection(checkedBody, unit, ownAbsence) {
    if (!section) return null;
    const ownRefs = collectCited(checkedBody);
    if (ownRefs.length > 0) return null;
    let value = dropOrphanRefNumbers(stripCitations(checkedBody));
    value = stripReaderTags(stripModelCards(value)).trim();
    if (!value || isToolAnnouncement(value) || namesBannedSchool(value)) return null;
    if (r2 && r2.R2E && b2WorkshopLabel(value)) return null;
    if (removedPerson && sentenceNamesRemovedPerson(value, removedPerson)) return null;
    if (MODEL_SOURCE_LINE_RE.test(value) || shortSuggestions(checkedBody)) return null;

    const folded = normalizeArabic(value);
    const originalNarrationText = value;
    const writtenNarrations = b2?.P0A && useNarrationContext
      ? explicitNarrations(value, { widened: g7 }).filter((t) => !askedMatn || !sameCarriedMatn(t.matn, askedMatn))
      : [];
    const ownMatns = findTargets(value).targets.map((target) => target.matn);
    const quotesMatn = ownMatns.length > 0 || findTargets(value, { unquoted: true }).targets.some((item) => Boolean(item.unquoted));
    const prophet = frameNamesProphet(value);
    const consensus = foldedKeysIn(folded, CONSENSUS_KEYS);
    const schools = schoolKeysIn(folded);
    const groups = groupFamiliesIn(folded);
    const grading = bareGradeSpans(value).length > 0 || carriesGeneralSpeakerGrade(value) || takhrijSpans(value).length > 0;

    const reviewText = value.replace(/([:\uff1a])[ \t]*\n[ \t]*/gu, '$1 ');
    let preReview;
    try {
      preReview = reviewAnswer({ text: reviewText, evidence: [], domain: 'fiqh', mode, question });
    } catch { return null; }
    if (preReview.verdict.sentenceIntegrity.detected) return null;

    const actions = preReview.verdict.sentences.map((s) => s.action);
    const hasHoldAttr = preReview.annotations.some((n) => HOLD_ACTIONS.has(n.action));
    const referent = lastMatns.length ? lastMatns : (askedMatn ? [askedMatn] : []);
    const claim = hadithClaimOf(value, ownMatns, referent);
    if (claim !== null && rowProving(claim, []) !== null && !hasHoldAttr && !consensus.length && !schools.length && !groups.length) {
      return null;
    }
    const needsCite = hasHoldAttr || actions.some((a) => ATTRIBUTING_ACTIONS.has(a)) || prophet || quotesMatn || claim !== null
      || consensus.length > 0 || schools.length > 0 || groups.length > 0 || grading || (holdUncitedRulings && statesRuling(folded))
      || unretrievedBooks(value, rows).length > 0;
    if (!needsCite) return null;

    // 1. Structural headings, announcing lead-ins, and (G5) claim-carrying section headings verified against section rows
    if (unit && checkedBody === unit.body) {
      const framed = classifyFramingUnit(unit, {
        isHeadingUnit, isPlainTitleUnit, statesRuling, nameStatesRuling,
        schoolsNamed, unretrievedBooks, rows, quotesMatn, prophet, grading, consensus, review: preReview, MODEL_SOURCE_LINE_RE,
        useG5: g5, collectCited,
      });
      if (framed) {
        let frameRefs = [];
        const hasAttrNote = preReview.annotations.some((n) => ATTRIBUTING_ACTIONS.has(n.action));
        if (framed.requiredSchools.length > 0 || hasAttrNote) {
          const near = await section.read(unit, 'section');
          frameRefs = [...new Set((near?.after || []).flatMap((p) => collectCited(p.body)).filter((r) => byRef.has(r)))];
          if (!frameRefs.length) return null;
        }
        return {
          kind: 'frame',
          refs: frameRefs,
          rank: framed.rank,
          requiredSchools: framed.requiredSchools,
          evidence: frameRefs.map((ref) => ({ ref, quote: pinnedTextOf(byRef.get(ref)).slice(0, 160) })),
        };
      }
      const secRank = g5 ? g5RankOf(unit.body) : 0;
      if (secRank > 0) {
        const near = await section.read(unit, 'section');
        const secRefs = [...new Set((near?.after || []).flatMap((p) => collectCited(p.body)).filter((r) => byRef.has(r)))];
        if (!secRefs.length) return null;
        const supRefs = verifySectionHeadingClaim(unit.body, secRefs.map((r) => byRef.get(r)).filter(Boolean), {
          pinnedTextOf, isQuran: (q) => findQuranAll(q).length > 0,
          schoolsNamed, licensesOwnSchool, sameStanceOnSchool, canonicalSchools, schoolKeysIn, schoolOfKey, namesSchool, SCHOOL_KEYS,
        });
        if (!supRefs.length) return null;
        return {
          kind: 'section_claim',
          refs: supRefs,
          rank: secRank,
          requiredSchools: [...schoolsNamed(unit.body)],
          evidence: supRefs.map((ref) => ({ ref, quote: pinnedTextOf(byRef.get(ref)).slice(0, 160) })),
        };
      }
    }

    // 2. Bounded own-search absence statement
    if (opensOnOwnSearch(checkedBody)) {
      const near = await section.read(unit, 'pair');
      const willBeWithheldByA5 = !!(ownAbsence && !ownAbsence.rest && ownAbsence.schools.every((s) => positionedSchools.has(s)));
      if (verifyOwnSearchAbsence(checkedBody, {
        opensOnOwnSearch, schoolsNamed, statesSchoolAbsence, nameStatesRuling, nameReportsSpeech, carriesGradeClaim,
        rows, heldUnits, positionedSchools, nearAfter: near?.after || [], pinnedTextOf, question, willBeWithheldByA5,
      })) {
        return { kind: 'search', refs: [], evidence: [] };
      }
    }

    // 3. Paired unit whose citation sits on the connected unit immediately following it, or (G6) narration whose wording stands on a pinned row
    const bareUnownedHadithVerdict = /^(?:[وف]?(?:هذا\s+)?(?:ال)?حديث\s+(?:باطل|موضوع|ضعيف|منكر|مكذوب|لا\s+يصح|لا\s+يثبت|لا\s+اصل\s+له))(?=\s|$)/u.test(folded)
      && !preReview.annotations.some((n) => n.claimedAuthority);
    if (bareGradeSpans(value).length > 0 || carriesGeneralSpeakerGrade(value) || bareUnownedHadithVerdict) return null;

    const isQuran = (q) => findQuranAll(q).length > 0;
    const verifyCandidateRows = (supRefs) => {
      if (!supRefs.length) return false;
      const supRows = supRefs.map((r) => byRef.get(r)).filter(Boolean);
      if (!supRows.length) return false;
      const supFolded = supRows.map((r) => normalizeArabic(pinnedTextOf(r)));
      let pairedRev;
      try {
        pairedRev = reviewAnswer({ text: reviewText, evidence: supRows.map((r) => evidenceOf(r, supRefs)), domain: 'fiqh', mode, question });
      } catch { return false; }

      const supOwnSchools = new Set();
      const foldedCanon = canonicalSchools(folded);
      for (const key of schoolKeysIn(foldedCanon)) {
        if (supRows.some((r) => licensesOwnSchool(foldedCanon, key, r, pinnedTextOf(r), SCHOOL_KEYS))) supOwnSchools.add(key);
      }
      const supFamily = (fam) => supFolded.some((t) => fam.support.some((re) => re.test(t)));
      if (!groups.every(supFamily)) return false;
      if (consensus.length && !supFolded.some((t) => foldedKeysIn(t, CONSENSUS_KEYS).length)) return false;

      const groupKeys = [...SCHOOL_KEYS, ...CONSENSUS_KEYS];
      const supGroup = (claimed) => {
        const fc = normalizeArabic(claimed);
        const keys = [...new Set([...foldedKeysIn(fc, groupKeys), ...schoolKeysIn(fc)])];
        const fams = groupFamiliesIn(fc);
        if (!keys.length && !fams.length) return false;
        return fams.every(supFamily) && keys.every((k) => supOwnSchools.has(k) || supFolded.some((t) => (CONSENSUS_KEYS.includes(k)
          ? foldedKeysIn(t, CONSENSUS_KEYS).length > 0 : schoolOfKey(k) ? namesSchool(t, schoolOfKey(k)) : t.includes(k))));
      };

      for (const note of pairedRev.annotations) {
        if (!HOLD_ACTIONS.has(note.action)) continue;
        const creditOnly = note.action === 'removed-unsupported-attribution' || note.action === 'kept-unsupported-attribution-marked';
        if (!creditOnly) return false;
        if (note.claimedAuthority && supGroup(String(note.claimedAuthority))) continue;
        if (claim && claimOnlyNames(String(note.claimedAuthority || ''), claim)) continue;
        if (!supRows.some((r) => rowSupportsReportedClaim(r, note.claimedAuthority, note.input, pinnedTextOf(r), { isQuran, catalogueAuthorsForTitle, env, catalogueTitleOfRow }))) {
          return false;
        }
      }

      const unitPlain = value.replace(/\[\[[^\]]*\]\]/gu, ' ');
      for (const key of schools) {
        const sc = schoolOfKey(key);
        const ok = !sc
          ? (supOwnSchools.has(key) || supFolded.some((t) => t.includes(key)))
          : ([...supOwnSchools].some((k) => schoolOfKey(k) === sc)
            || supRows.some((r, i) => namesSchool(supFolded[i], sc, folded) && sentenceSupportedByText(unitPlain, pinnedTextOf(r))
              && sameStanceOnSchool(foldedCanon, sc, supFolded[i], pinnedTextOf(r), folded)));
        if (!ok) return false;
      }
      return true;
    };

    const near = await section.read(unit, 'pair');
    const candRefs = findBelongingRefs(unit, near, byRef, { stripCitations, collectCited, dependentKind, pinnedTextOf });
    if (candRefs.length) {
      const supRefs = pairedRowSupportsUnit(checkedBody, candRefs.map((r) => byRef.get(r)).filter(Boolean), { stripCitations, pinnedTextOf, isQuran });
      if (supRefs.length && verifyCandidateRows(supRefs)) {
        return {
          kind: 'pair',
          refs: supRefs,
          evidence: supRefs.map((ref) => ({ ref, quote: pinnedTextOf(byRef.get(ref)).slice(0, 160) })),
        };
      }
    }

    if (g6) {
      return resolvePinnedMatnSupport(checkedBody, { value, verifyCandidateRows, isQuran });
    }
    return null;
  }

  function resolvePinnedMatnSupport(checkedBody, ctx = null) {
    if (!g6 || collectCited(checkedBody).length > 0) return null;
    const rawValue = ctx ? ctx.value : stripReaderTags(stripModelCards(dropOrphanRefNumbers(stripCitations(checkedBody)))).trim();
    if (!rawValue) return null;
    const cardMatns = [...String(checkedBody || '').matchAll(/<hadith\b[^>]*>([\s\S]*?)<\/hadith>/giu)].map((m) => m[1].trim());
    const proseWithoutCards = rawValue.replace(/<hadith\b[^>]*>[\s\S]*?<\/hadith>/giu, ' ').trim();
    if (proseWithoutCards && takhrijSpans(proseWithoutCards).length > 0) return null;
    const targetMatns = proseWithoutCards ? findTargets(proseWithoutCards, { unquoted: true }).targets.map((t) => t.matn) : [];
    const proseClaim = proseWithoutCards ? hadithClaimOf(proseWithoutCards, targetMatns, lastMatns.length ? lastMatns : (askedMatn ? [askedMatn] : [])) : null;
    if (proseClaim && proseClaim.collections.length > 0) return null;
    const ascribed = !cardMatns.length && !targetMatns.length && proseWithoutCards ? propheticAscriptionOf(proseWithoutCards) : '';
    const candidateMatns = [...cardMatns, ...targetMatns, ...(ascribed ? [ascribed] : [])]
      .filter((m) => m && !findQuranAll(m).length && foldCarriedLoose(m).length >= MIN_CARRIED_LETTERS);
    if (!candidateMatns.length) return null;

    const proseNarrators = proseWithoutCards ? narratorsNamed(proseWithoutCards) : [];
    const matchingRows = rows.filter((row) => {
      const pText = pinnedTextOf(row);
      if (!pText) return false;
      const pFolded = normalizeArabic(pText);
      if (!proseNarrators.every((n) => textNamesNarrator(pFolded, n))) return false;
      const book = ladderRowFor(bookIdOf(row.recordId || row.subjectId));
      const isCollectorBook = !!(book && !book.grader);
      return candidateMatns.every((m) => (rowCarriesMatn(pText, m, carriedFoldOf(row))
        || foldCarriedLoose(pText).includes(foldCarriedLoose(m)))
        && (isCollectorBook || rowCollectorsForImpl(pText, m, true).length > 0));
    });
    if (!matchingRows.length) return null;
    const matnRefs = matchingRows.map((r) => r.ref).filter((ref) => byRef.has(ref));
    if (!matnRefs.length) return null;

    if (ctx?.verifyCandidateRows) {
      const perRow = matnRefs.filter((ref) => ctx.verifyCandidateRows([ref]));
      const verified = perRow.length ? perRow : (ctx.verifyCandidateRows(matnRefs) ? matnRefs : []);
      if (!verified.length) return null;
      return {
        kind: 'pinned_matn',
        refs: verified,
        evidence: verified.map((ref) => ({ ref, quote: pinnedTextOf(byRef.get(ref)).slice(0, 160) })),
      };
    }
    return {
      kind: 'pinned_matn',
      refs: matnRefs,
      evidence: matnRefs.map((ref) => ({ ref, quote: pinnedTextOf(byRef.get(ref)).slice(0, 160) })),
    };
  }

  async function handle(unit, retryAsked = false, handleOpts = {}) {
    // ITEM B-2 (d) (brain35, 2026-11-06; DIAG 35.4): a «### » line the writer welded to its paragraph (Q13 line 27) is
    // two things. Split BEFORE anything reads it, so each part goes through every check of its own, in the writer's order.
    {
      const welded = /^(###\s+[^\n]*?[»”"])\s*(\S[^\n]*)$/u.exec(String((unit && unit.body) || '').trim());
      if (welded && welded[2].trim()) {
        diagnostic?.note('welded-heading', { phrase: unit.body, searched: 'the heading line', result: welded[1] });
        await handle({ ...unit, body: welded[1] }, retryAsked, handleOpts);
        return handle({ sep: '\n', body: welded[2].trim() });
      }
    }
    if (g5 && !retryAsked && !handleOpts.splitDone) {
      const rawBody = String((unit && unit.body) || '').trim();
      const nonEmptyLines = rawBody.split('\n').map((l) => l.trim()).filter(Boolean);
      if (nonEmptyLines.length >= 2 && !/^<\s*(?:steps|hadith|verse|surah|suggestions|book|source)\b/iu.test(rawBody)) {
        const tailLine = nonEmptyLines.at(-1);
        if (g5RankOf(tailLine) > 0) {
          const headText = nonEmptyLines.slice(0, -1).join('\n');
          await handle({ ...unit, body: headText }, false, { noLeadPark: true, splitDone: true });
          return handle({ sep: '\n\n', body: tailLine, d5Start: unit.d5Start, d5End: unit.d5End }, false, { splitDone: true });
        }
      }
    }
    if (g5 && pendingLead && !retryAsked && !handleOpts.noLeadPark) {
      const leadBody = String(pendingLead.body || '');
      const leadUncitedBroad = !collectCited(leadBody).length
        && (schoolsNamed(leadBody).size > 0 || groupFamiliesIn(normalizeArabic(leadBody)).length > 0 || isToolAnnouncement(leadBody));
      if (g5RankOf(unit.body) > 0 || (leadUncitedBroad && startsStructuredSeriesItem(unit.body, unit.sep))) {
        const leadToJudge = pendingLead;
        pendingLead = null;
        await handle(leadToJudge, false, { noLeadPark: true, splitDone: true });
      }
    }
    diagnostic?.enter(unit);
    if (dead) return;
    if (section && (g5 ? g5RankOf(unit.body) > 0 : (isHeadingUnit(unit.body) || isPlainTitleUnit(unit.body)))) {
      lastProofHeld = false;
      const hRank = g5
        ? g5RankOf(unit.body)
        : (/^\s*(#{1,6})\s/u.exec(String(unit.body || '').trim())?.[1].length || (/^\*\*/u.test(String(unit.body || '').trim()) ? 3 : 4));
      if (g5 ? pendingHeading : pendingHeading?.d5Frame) {
        if (pendingHeading.rank < hRank) d5Ancestors.push(pendingHeading);
        else hold('empty_heading', pendingHeading.unit);
        pendingHeading = null;
      }
      while (d5Ancestors.length && (g5 ? d5Ancestors.at(-1).rank >= hRank : d5Ancestors.at(-1).childRank >= hRank)) {
        hold('empty_heading', d5Ancestors.pop().unit);
      }
      for (const ancestor of d5Ancestors) ancestor.childRank ??= hRank;
    }
    if (sourceLimit && sourceLimit.rejects(String(unit?.body || ''))) {
      hold('outside_reader_limit', unit);
      return;
    }
    // ORDER BRAIN-D B1, rule D3 (2026-12-04): THE WRITER'S MARKED UNIT. For a question the plan marked, the writer is told
    // to close with one short paragraph that opens with the mark and tells the asker who decides his case. Code looks for
    // the MARK, not for words: the first such paragraph that carries nothing a row must carry, and states no ruling, is
    // taken out of the stream and kept -- the turn writes it once after the answer (lib/before-writing-v2.js referralTail).
    // Any other marked paragraph (no marked question this turn, a second one, or one that states a ruling or carries a row
    // mark or a quotation) loses its mark and is judged as every unit is.
    if (b1 && b1.D3) {
      const marked = b1ReferralUnit(unit && unit.body);
      if (marked !== null) {
        if (marked && referral && !referralUnit && !statesRuling(normalizeArabic(marked))) {
          referralUnit = marked;
          diagnostic?.pending(unit, 'referral unit: written once after the answer');
          return;
        }
        unit = { ...unit, body: b1WithoutReferralMark(unit.body) };
        if (!unit.body) return;
      }
    }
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
    if (pendingLead) {
      current = mergePieces([pendingLead, current]);
      pendingLead = null;
    }
    // ITEM 35-D2 R2 (brain35-2 F1): a unit that opens on an enumeration label with its subject and a comma is judged on its
    // clause; the openings below still read the unit as written. It goes out whole when the clause passes (the same bytes as
    // before); when the clause is held, hold() sends the label and its subject first. Not on a retry.
    // ORDER BRAIN-D B1, rule A5: "no text in their own books" is not printed beside the school's position (ownBooksAbsenceCut).
    // Here the clause alone goes when what follows it stands as a sentence; the rest is judged by every check below.
    let ownAbsence = b1 && b1.A5 && !retryAsked ? ownBooksAbsenceCut(String(current.body || '')) : null;
    if (ownAbsence && ownAbsence.rest) { current.body = ownAbsence.rest; ownAbsence = null; }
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
    if (g5 && heldSection && !retryAsked) {
      const curRank = g5RankOf(current.body);
      const rawTrim = String(current.body || '').trim();
      if (curRank > 0 && curRank <= heldSection.rank) {
        heldSection = null;
      } else if (SUGGESTIONS_UNIT_RE.test(rawTrim) || current.closingOffer || (heldSection.rank >= 5 && isSectionClosingTransition(rawTrim))) {
        heldSection = null;
      } else {
        hold('dependent_on_held', current, false, { inHeldSection: true });
        return;
      }
    }
    if (!handleOpts.noLeadPark && COLON_RE.test(stripCitations(current.body).trim())) { diagnostic?.pending(current, 'pending lead-in'); pendingLead = current; return; }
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
    // A cited continuation can refer to the preceding unit when its content is already visible in the opening.
    const shownParent = openingAntecedent && collectCited(current.body).some(ref => byRef.has(ref));
    const effectiveHasText = !!(text || pendingProof || shownParent);
    const effectiveSubstantive = substantive + Number(shownParent) + (pendingProof && pendingProof.hasSubstantive ? 1 : 0);
    const effectiveMatnsOut = matnsOut + (pendingProof && pendingProof.hasMatn ? 1 : 0);
    let leans = suggestions ? '' : dependentKind(stripCitations(current.body));
    // SPEED PIPES3 (A): at the answer's head a "fa-l-noun" has nothing before it -- PIPES2 fix 10 takes the fa off below.
    if (leans === 'fa_noun' && !effectiveHasText) leans = '';
    // ITEM 35-D4 C6 (b) (brain35-5 Z7, 2026-11-08; owner decision 2026-11-08): an evidence block follows its stance. MEASURED (DIAG4 H6,
    // preview Q23): «من أدلة القائلين بالوجوب: …» went out while the second view (الوجوب) was held. Released only when the stance's
    // word family (or its ordinal) stands in the released text or its last heading (stanceReleasedFor); else held
    // evidence_of_held_stance. A stance that is out frees the unit from R5: it stands on its own stance, not on the unit before it.
    if (leans === 'evidence') {
      const stanceOut = stanceReleasedFor(stripCitations(current.body), ownText());
      if (diagnostic ? diagnostic.test('evidence-of-held-stance', !stanceOut, 'evidence_of_held_stance', { phrase: current.body, searched: 'the released text and its last heading', found: stanceOut }) : !stanceOut) { hold('evidence_of_held_stance', current); return; }
      leans = '';
    }
    if (g6 && lastProofHeld && !suggestions && !retryAsked && isProofReasoningUnit(current.body) && !/<\s*(?:hadith|verse)\b/iu.test(String(current.body || ''))) {
      hold('dependent_on_held', current, false, { suppressRepair: true });
      return;
    }
    // C7: a question about the asked hadith's source, whose answer has not yet given a unit proved on that hadith.
    const awaiting = sourceQuestion && askedMatn !== '' && provedAsked === 0 && !askedProofReady;
    const askedFirst = awaiting && opensWithThisHadith(stripCitations(current.body));
    // ORDER BRAIN-D B1, rule A3: the parent was held but its passage is shown, and this unit cites pinned rows of its own.
    // ORDER BRAIN-D B2R2, rule R2G: A PARAGRAPH DOES NOT OPEN ON A WORD THAT POINTS AT A UNIT NO LONGER THERE. MEASURED (the preview of batch 2):
    // «أدلتهم: …» stood under a card -- its «their» pointed at the sentence that was held, and only the card named anybody. A label
    // carrying «their» is an opening that leans (at the answer's head it is held as every such opening is); and after a held unit,
    // so is any opening that points at people the unit itself does not name.
    const pointerAt = r2g && !suggestions ? b2PointingWord(stripCitations(current.body)) : null;
    const pointer = pointerAt && !namesASubject(stripCitations(current.body).slice(0, pointerAt.start)) ? pointerAt : null; // a name before the word: the word may be its own
    if (r2g && !leans && !suggestions && (b2PossessiveOpening(stripCitations(current.body)) || (pointer && prevHeld))) leans = 'pointer';
    const aloneOnItsRows = !!(b1 && b1.A3 && leans && prevHeld && prevHeldShown && collectCited(String(current.body || '')).some((ref) => byRef.has(ref)));
    let withItsParent = false;
    // ... and such a unit is not judged alone on the strength of a card (rule A3): it is given the name of the ONE school the held
    // unit named -- and is then judged by every check, its own rows bearing that school or not -- or it is held with its parent.
    if (r2g && aloneOnItsRows && pointer) {
      const parent = lastHeld && lastHeld.at === released ? lastHeld.unit : null;
      const anchored = parent ? b2Reanchor(current.body, soleSchoolOf(parent.body)) : '';
      if (anchored) { if (current === unit) unit.body = anchored; else current = { ...current, body: anchored }; seams.reanchored += 1; }
      else { withItsParent = true; seams.heldWithParent += 1; }
    }
    const judgedAlone = aloneOnItsRows && !withItsParent;
    if (diagnostic ? diagnostic.test('previous-held', (leans && prevHeld && !askedFirst && !judgedAlone), 'dependent_on_held', null) : (leans && prevHeld && !askedFirst && !judgedAlone)) { hold('dependent_on_held', current); return; }
    // ORDER 51 item 2: a unit that points back (kama taqaddam / ma sabaq / a'laah) at words only a held unit carries goes with that unit.
    if (!suggestions && !leans && heldWordSets.length && pointsBackAtWords(current.body) && orphanWords(current.body, heldWordSets, foldedReleased).length) { hold('dependent_on_held', current); return; }
    diagnostic?.test('orphan-held-words', false, 'dependent_on_held');
    // C5: an opening that points back needs something substantive (cited or proved) before it.
    const supportedParent = useCitationSection && !!(pendingHeading || d5Ancestors.length || pendingProof) && collectCited(current.body).some((ref) => byRef.has(ref));
    if (diagnostic ? diagnostic.test('backref-opening', (leans === 'backref' && effectiveSubstantive === 0 && !supportedParent), 'dependent_opening', null) : (leans === 'backref' && effectiveSubstantive === 0 && !supportedParent)) { hold('dependent_opening', current); return; }
    // SPEED PIPES2 fix 9: the first unit never points back; "this hadith" needs a hadith out (or named by the question).
    if (diagnostic ? diagnostic.test('implicit-opening', (leans === 'implicit' && effectiveSubstantive === 0), 'dependent_opening', null) : (leans === 'implicit' && effectiveSubstantive === 0)) { hold('dependent_opening', current); return; }
    if (diagnostic ? diagnostic.test('hadith-opening', (!suggestions && pointsToHadith(stripCitations(current.body)) && effectiveMatnsOut === 0 && !askedMatn), 'dependent_opening', null) : (!suggestions && pointsToHadith(stripCitations(current.body)) && effectiveMatnsOut === 0 && !askedMatn)) { hold('dependent_opening', current); return; }
    // ITEM D2 (133) -- 2026-10-15 brain-line: and any unit that speaks of a hadith or hadiths, whatever its opening,
    // while a matn was held and none has gone out, and it quotes none itself (a pointer to the matn the reader never saw).
    if (diagnostic ? diagnostic.test('held-matn-opening', (!suggestions && heldMatns > 0 && mentionsHadith(stripCitations(current.body)) && effectiveMatnsOut === 0 && !askedMatn && !findTargets(current.body).targets.length), 'dependent_opening', null) : (!suggestions && heldMatns > 0 && mentionsHadith(stripCitations(current.body)) && effectiveMatnsOut === 0 && !askedMatn && !findTargets(current.body).targets.length)) { hold('dependent_opening', current); return; }
    if (diagnostic ? diagnostic.test('dependent-opening', (leans && leans !== 'pronoun' && leans !== 'credit' && leans !== 'referral' && !effectiveHasText && !pendingHeading && !(pendingPart && !pendingPart.allowance)), 'dependent_opening', null) : (leans && leans !== 'pronoun' && leans !== 'credit' && leans !== 'referral' && !effectiveHasText && !pendingHeading && !(pendingPart && !pendingPart.allowance))) { hold('dependent_opening', current); return; }
    // ITEM B-2 (b) (brain35, 2026-11-06): a verb carrying its object pronoun («خالفه»), or a plural verb with no subject
    // («زاد أكثرهم»), needs what came before it: held unless the last two released sentences or the last released heading
    // name the group or the man it points at.
    {
      // (ORDER BRAIN-D B2R2, rule R2G: a label carrying «their» needs its people named as these openings do, and a sentence does not lean on a
      // subject only a card names: the cards are taken out of what is looked back at)
      const opening = suggestions ? '' : (subjectlessOpening(stripCitations(current.body)) || (r2g && b2PossessiveOpening(stripCitations(current.body)) ? 'their_label' : ''));
      const combinedText = pendingProof ? (text ? text + '\n\n' + pendingProof.previewText : pendingProof.previewText) : text;
      // (ORDER A2 item 1, after the second helper, D0: a name let through by the allowance supplies no subject)
      const lastTwo = (r2g ? combinedText.replace(SEAM_CARD_RE, '\n') : combinedText).split(/(?<=[.؟!])\s+|\n+/u).filter((s) => s.trim() && !allowanceNames.has(s.trim()) && !passageTagsOut.has(s.trim())).slice(-2).join(' '); // ORDER BRAIN-D B1, rule A2: a passage card is not a sentence
      const lastHeading = (combinedText.match(/^###\s+.*$/gmu) || []).filter((line) => !allowanceNames.has(line.trim())).slice(-1)[0] || '';
      const supplied = namesASubject(lastTwo) || namesASubject(lastHeading);
      if (diagnostic ? diagnostic.test('subjectless-opening', (!!opening && !supplied), 'dependent_opening', { phrase: current.body, searched: 'the last two released sentences and the last heading', found: supplied, foundReason: 'see predicate result' }) : (!!opening && !supplied)) { hold('dependent_opening', current); return; }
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
      if (pendingHeading) { hold('empty_heading', pendingHeading.unit); pendingHeading = null; }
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
      // (the fourth helper's G2b) the name's words are words only a withheld line carried, as before the round: a sentence that
      // points back at them («كما تقدم») goes with it
      if (allowance) heldWordSets.push(new Set(substanceWords(stripCitations(titleLine)).map(wordKey).filter((k) => k.length >= 4)));
      // such a heading gives a leaning sentence nothing to lean on: it is treated, for the unit after it, as the withheld line it was
      prevHeld = allowance;
      return;
    }
    const checkedBody = label ? label.clause : current.body;
    let support = useCitationSection && !retryAsked ? await resolveCitationSection(checkedBody, current, ownAbsence) : null;
    if (support) {
      diagnostic?.note('citation-section', {
        phrase: checkedBody, searched: support.refs, found: true, result: support.kind, evidence: support.evidence || [],
      });
    }
    let verdict = await check(checkedBody, askedFirst, false, false, support); // ITEM 35-D2 R2: the clause alone
    if (!verdict.ok && support?.kind === 'pair') {
      const matnSupport = g6 ? resolvePinnedMatnSupport(checkedBody) : null;
      support = matnSupport || null;
      verdict = await check(checkedBody, askedFirst, false, false, support);
    }
    if (verdict.ok && (support || verdict.d5OwnRescue)) {
      if (verdict.d5OwnRescue && !support) {
        diagnostic?.note('citation-section', {
          phrase: checkedBody, searched: verdict.cited.map((r) => r.ref), found: true, result: 'own_row',
          evidence: verdict.cited.map((r) => ({ ref: r.ref, quote: pinnedTextOf(r).slice(0, 160) })),
        });
      }
      const checked = checkedSourceWords(checkedBody, verdict.text, verdict.cited, verdict.sourceRecords, verdict.sourceEntries);
      if (!checked.ok) verdict = { ok: false, reason: checked.reason };
      else verdict.text = checked.text;
    }
    if (diagnostic ? diagnostic.test('marker-already-seen', (notCovered), 'not_covered', null) : (notCovered)) { hold('not_covered', current); return; }
    // C7: nothing goes out before the first unit proved on the asked hadith. What today's checks hold keeps its reason.
    if (diagnostic ? diagnostic.test('awaiting-asked-hadith', (awaiting && !(verdict.ok && verdict.provedAsked)), 'dependent_opening', { phrase: askedMatn, searched: 'unit hadith proof', found: verdict.ok && verdict.provedAsked }) : (awaiting && !(verdict.ok && verdict.provedAsked))) {
      const gateOnly = verdict.ok && !(leans && prevHeld);
      const waiting = hold(leans && prevHeld ? 'dependent_on_held' : (verdict.ok ? 'dependent_opening' : verdict.reason), current, gateOnly);
      if (waiting) { awaitingAskedUnits.push(waiting); deferredUnits = true; }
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
        hold(leans && prevHeld ? 'dependent_on_held' : (verdict.ok ? 'dependent_opening' : verdict.reason), current);
        return;
      }
      narrationOut = true;
    }
    if (!verdict.ok) {
      if (g5 && !retryAsked && !label) {
        const failedRank = g5RankOf(current.body);
        if (failedRank > 0) {
          const ord = parseSectionOrdinal(current.body);
          if (ord) heldSeriesCounts[ord.kind] = (heldSeriesCounts[ord.kind] || 0) + 1;
          const hasPriorHeadingOut = releasedHeadingRanks.some((r) => r <= failedRank)
            || (ord && ord.kind !== 'adverb' && (kindOrdinals[ord.kind] || 0) > 0)
            || (ord && ord.kind === 'adverb' && ordinalsOut > 0);
          if (hasPriorHeadingOut) {
            heldSection = { rank: failedRank, kind: ord ? ord.kind : null };
            hold(verdict.reason, current, false, { inHeldSection: true });
            return;
          }
        }
      }
      hold(verdict.reason, current);
      if (verdict.shownAbove) {
        openingAntecedent = true;
        prevHeld = false;
        lastProofHeld = false;
      }
      return;
    }
    // ITEM 35 (brain35-5e G8, 2026-11-09; DIAG6 G8): NO UNIT OPENS ON A STRAY STOP. MEASURED (DIAG6 G8-period-line, preview Q12): the
    // cutter ends a unit at the citations after its stop, so a second stop the writer put after them («أيضا. [[2]]\n. وقرر …») heads
    // the next unit -- a line «. وقرر …». A body that opens on one or more of «.» «،» «؛» followed by whitespace or a line end loses
    // them and that whitespace, before every other opening strip and before the mark site; a unit left empty is dropped.
    if (STRAY_STOP_HEAD_RE.test(verdict.text)) { verdict.text = verdict.text.replace(STRAY_STOP_HEAD_RE, '$1'); if (!verdict.text.trim()) return; }
    // ORDER CURE R6 (CC6), cure E5 (#17): in a turn limited to one school, a clause giving another school's ruling is cut
    if (oneSchool) {
      const e5 = e5WithoutOtherSchools(verdict.text, oneSchool);
      if (e5.cut) {
        diagnostic?.note('e5-other-school', { clauses: e5.cut });
        if (!stripCitations(e5.text).trim()) { hold('outside_reader_limit', current); return; } // the reader's own limit: no hold reason is added
        verdict.text = e5.text;
      }
    }
    // SPEED W6B B3 (W4GAP K1c): A BARE SUGGESTIONS BLOCK DOES NOT STOP THE HAND-OVER. MEASURED on the owner's question 4:
    // every prose unit was held, the <suggestions> block was released, and a turn that has sent anything is not handed on
    // (lib/before-writing-v2.js notCoveredOrContinue), so it ended on the not-covered sentence under the chips. The block
    // waits until a substantive unit is out (or one was, above the writer: `answeredAbove`, the stored fatwa shown first);
    // with none by the end it is not sent.
    // ITEM B-4 (brain35, 2026-11-06): a verse card the writer wrote before the sentence that quotes it waits for it.
    {
      const ref = verseUnitRef(verdict.text);
      // ORDER CC7, cure F1: a verse whose card went out or waits, or which the text above shows whole, is not shown again
      if (f1 && ref && (f1Sent.has(ref) || pendingVerse?.ref === ref || f1WholeAbove(ref))) {
        diagnostic?.note('f1-verse-shown', { ref, why: f1Sent.has(ref) ? 'card_sent' : pendingVerse?.ref === ref ? 'card_waiting' : 'whole_above' });
        return;
      }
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
    const prevCitedRows = pendingProof ? pendingProof.verdict.cited : lastCited;
    if (diagnostic ? diagnostic.test('implicit-speaker', (leans === 'implicit' && !verdict.cited.some((row) => prevCitedRows.includes(row))), 'dependent_opening', null) : (leans === 'implicit' && !verdict.cited.some((row) => prevCitedRows.includes(row)))) { hold('dependent_opening', current); return; }
    // A speech verb with no speaker after it ("fa-ajaba:") answers the unit before it: after a question that names
    // nobody (16: "an appended question: which knowledge does the verse mean?") there is no one to have answered.
    const prevRelText = pendingProof ? pendingProof.previewText : lastReleased;
    const prevNamedSomebody = NAMES_SOMEBODY_RE.test(' ' + normalizeArabic(prevRelText) + ' ')
      || (useCitationSection && (dialogueNamedSpeaker || / سيل /u.test(' ' + normalizeArabic(prevRelText) + ' ')));
    if (diagnostic ? diagnostic.test('speech-speaker', (leans === 'speech' && /[?\u061f]$/u.test(prevRelText.trim()) && !prevNamedSomebody), 'dependent_opening', null) : (leans === 'speech' && /[?\u061f]$/u.test(prevRelText.trim()) && !prevNamedSomebody)) {
      hold('dependent_opening', current);
      return;
    }
    // SPEED PIPES fix 7: a heading waits; the one before it, if nothing came under it, is dropped.
    // ORDER BRAIN-D B1, rule A5: the unit passed every check and only says the school's own books held nothing, while a
    // released unit already gave that school's position from a cited row: it is not printed. A school with no position
    // before the reader keeps its absence sentence, and a unit another check holds is held by that check, as before.
    if (ownAbsence && ownAbsence.schools.every((school) => positionedSchools.has(school))) {
      hold('not_covered_sentence', current);
      prevHeld = false; // it carried nothing a later unit can lean on
      return;
    }
    if (support?.kind === 'frame' || support?.kind === 'section_claim' || (g5 ? g5RankOf(current.body) > 0 : (isHeadingUnit(current.body) || isPlainTitleUnit(current.body)))) {
      if (pendingHeading) hold('empty_heading', pendingHeading.unit);
      diagnostic?.pending(current, 'pending heading');
      pendingHeading = {
        unit: current, value: verdict.text,
        d5Frame: !!support, rank: support?.rank ?? (g5 ? (g5RankOf(current.body) || 3) : 4), requiredSchools: support?.requiredSchools || [],
      };
      prevHeld = false;
      return;
    }
    if (g6 && section && !pendingProof && !retryAsked && !(current === unit && unit.closingOffer) && !isProofReasoningUnit(current.body) && isProofUnit(current.body)) {
      const nextCtx = await section.read(current, 'next');
      const nextPiece = nextCtx?.after?.[0];
      if (nextPiece && isProofReasoningUnit(nextPiece.body)) {
        const previewValue = label ? label.head + label.join + verdict.text : verdict.text;
        pendingProof = {
          current, unit, verdict, support, label, judgedAlone, leans,
          previewText: previewValue,
          hasMatn: !!(findTargets(verdict.text).targets.length || (g6 && /<hadith\b/iu.test(verdict.text)) || (verdict.text.match(QUOTED_RUN_RE) || []).some((run) => foldCarried(run).length >= MIN_CARRIED_LETTERS)),
          hasSubstantive: !!(verdict.cited.length || verdict.proved),
        };
        pendingLabel = null;
        prevHeld = false;
        lastProofHeld = false;
        diagnostic?.pending(current, 'proof awaits its reasoning unit');
        return;
      }
    }
    await commitApprovedUnit({ current, unit, verdict, support, label, judgedAlone, leans });
  }

  async function commitApprovedUnit(approved) {
    if (pendingProof && approved.current !== pendingProof.current) {
      const proofItem = pendingProof;
      pendingProof = null;
      await commitApprovedUnit(proofItem);
      if (dead) return;
    }
    const { current, unit, verdict, support, label, judgedAlone, leans } = approved;
    lastProofHeld = false;
    // ORDER A2 item 1: the plan's name of the part first, then the writer's own heading inside it (if one waits), then the unit
    // (a suggestions block is not text of a part: the name keeps waiting, and is dropped if nothing else comes)
    if (pendingPart && !SUGGESTIONS_UNIT_RE.test(String(verdict.text || '').trim()) && !flushPartHeading()) return;
    const mayFlushFrames = !SUGGESTIONS_UNIT_RE.test(String(verdict.text || '').trim()) && !verseUnitRef(verdict.text);
    const substantiveNonAbsence = verdict.cited.length > 0 && !statesSchoolAbsence(verdict.text);
    const headingsToFlush = [];
    if (mayFlushFrames && d5Ancestors.length) {
      if (d5Ancestors.every((h) => !h.requiredSchools?.length || substantiveNonAbsence)) {
        headingsToFlush.push(...d5Ancestors.splice(0));
      }
    }
    if (pendingHeading && (!useCitationSection || mayFlushFrames) && (!pendingHeading.d5Frame || !pendingHeading.requiredSchools?.length || substantiveNonAbsence)) {
      headingsToFlush.push(pendingHeading);
      pendingHeading = null;
    }
    for (const heading of headingsToFlush) {
      const hsep = sepFor(heading.unit);
      let hval = heading.value;
      const hOrd = parseSectionOrdinal(hval);
      if (g5 && section && hOrd && hOrd.kind !== 'adverb') {
        const sibs = await section.read(heading.unit, 'siblings');
        const futureSameKind = (sibs?.after || []).filter((p) => {
          const po = parseSectionOrdinal(String(p.body || '').split('\n')[0]);
          return po && po.kind === hOrd.kind && po.at > hOrd.at;
        }).length;
        if (((heldSeriesCounts[hOrd.kind] || 0) > 0 && (kindOrdinals[hOrd.kind] || 0) === 0 && futureSameKind === 0)
          || (hOrd.at === 0 && !hOrd.isMarkdown && hOrd.kind !== normalizeArabic('الدليل') && (kindOrdinals[hOrd.kind] || 0) === 0 && futureSameKind === 0)) {
          hval = stripLoneOrdinalPrefix(hval, hOrd.kind);
        }
      }
      resetInnerKindOrdinals(heading.rank, hOrd ? hOrd.kind : null);
      releasedHeadingRanks.push(heading.rank);
      const numbered = renumberOrdinal(hval, ordinalsOut);
      if (numbered.ordinal) ordinalsOut += 1;
      viewOut(numbered.value);
      if (!send(hsep + renumber(renumberKindOrdinalsInLine(numbered.value, kindOrdinals, { g5 }), !text || /\n/u.test(hsep)))) return;
      released += 1;
      diagnostic?.release(heading.unit);
      pendingSep = '';
      // ITEM 35-D3 D5 (b) (brain35-3 X7): the unit under a heading starts a line, whatever separator it carried after a held
      // sentence of its own paragraph (MEASURED, preview Q14: «التطيب لصلاه الجمعه وعن سلمان الفارسي…» on one line).
      forceNewline = true;
      foldedReleased += ' ' + substanceWords(hval).join(' ');
    }
    if (judgedAlone && passagesWaiting.length) flushPassages(); // ORDER BRAIN-D B1, rule A3: the parent's passage stands before the unit that follows it
    openingAntecedent = false;
    const sep = sepFor(current);
    const startsLine = !text || /\n/u.test(sep);
    // SPEED PIPES2 fix 10 (item 5): the answer does not open on "fa-" welded to its first word ("fa-l-hukmu annahu",
    // "fa-qad qala" -- round 7, 11-a and 10-a): the unit stands by itself, only the letter points back. Taken off
    // before release, as every normalization here, and only at the answer's head.
    // COMPREHENSIVE 3.4h: nor on a «و» left by a unit that was held before it (the owner's answer 9 opened «والجمهور يرون…»); lib/opening-conjunction.js
    const framingContext = { question, priorText: [aboveText, text].filter(Boolean).join('\n') };
    const framed = frameHadithGradeDisagreement(frameQadaDisagreement(label ? label.head + label.join + verdict.text : verdict.text, framingContext), framingContext); // ITEM 35-D2 R2
    const conj = text ? null : stripOpeningConjunction(framed.replace(OPENING_FA_RE, '$1'), { afterRemoval: held > 0 });
    // FIX5D F-D3 (DIAG5 D3): nor on a dangling ايضا / كذلك as its second or third word (lib/opening-conjunction.js stripDanglingAlso)
    const opened = text ? framed : stripDanglingAlso(conj.text, { afterRemoval: held > 0, wawStripped: conj.stripped }).text;
    let openedText = opened;
    if (g5 && section && startsLine) {
      const firstLine = openedText.split('\n')[0];
      const lOrd = parseSectionOrdinal(firstLine);
      if (lOrd && lOrd.kind !== 'adverb' && Number.isInteger(current.d5End)) {
        const sibs = await section.read(current, 'siblings');
        const futureSameKind = (sibs?.after || []).filter((p) => {
          const po = parseSectionOrdinal(String(p.body || '').split('\n')[0]);
          return po && po.kind === lOrd.kind && po.at > lOrd.at;
        }).length;
        if (((heldSeriesCounts[lOrd.kind] || 0) > 0 && (kindOrdinals[lOrd.kind] || 0) === 0 && futureSameKind === 0)
          || (lOrd.at === 0 && !lOrd.isMarkdown && lOrd.kind !== normalizeArabic('الدليل') && (kindOrdinals[lOrd.kind] || 0) === 0 && futureSameKind === 0)) {
          const restLines = openedText.split('\n').slice(1);
          openedText = [stripLoneOrdinalPrefix(firstLine, lOrd.kind), ...restLines].join('\n');
        }
      }
    }
    // Every line of the unit that starts on an ordinal counts (a lead-in may carry the first heading on its second line).
    viewOut(startsLine ? openedText : '');
    const counted = openedText.split('\n').map((line, i) => {
      if (i === 0 && !startsLine) return renumberKindOrdinalsInLine(line, kindOrdinals, { head: false, g5 });
      const n = renumberOrdinal(line, ordinalsOut);
      if (n.ordinal) ordinalsOut += 1;
      return renumberKindOrdinalsInLine(n.value, kindOrdinals, { g5 });
    }).join('\n');
    let value = renumber(counted, startsLine);
    // ITEM B-4 (brain35, 2026-11-06): the unit's own source mark, when no card of its rows is about to follow it. The
    // fresh-row list below is computed after the send, so the same test is made here: a cited row that is new AND whose
    // card this unit would carry needs no mark; anything else the unit leaned on is named in its own line.
    // ITEM 35-D3 D4 companion (brain35-3 X6): one card plan per unit, computed here and sent below from the same plan -- a unit
    // whose predicted card is refused (support, dedup, the switch, the cap) gets its mark and its rows in markedRows; a unit
    // whose card goes out (fresh or owed) gets none, as before.
    const deferPairCard = support?.kind === 'pair';
    const cardPlan = deferPairCard ? { sending: [] } : planCards(verdict.cited.filter((row) => !citedSet.has(row)), verdict.cited, value);
    // ORDER BRAIN-D B2R2, rule R2G: THE SOURCE'S NAME FOLLOWS THE SENTENCE. MEASURED (the preview of batch 2): «… أيقنت المنفرد — <الكتاب>؟ قال: …» -- the
    // name stood between a reported question and its question mark. A unit that ends on a question mark, or inside a quotation still
    // open, does not take the name before that mark: the name is OWED. The unit that continues its line with the reply (or closes the
    // quotation) takes it at its own end; with no such unit it is written after the mark, before the next thing sent (settleSeams).
    const markAtEnd = (v, name) => { const tail = /[.؟!،؛:]\s*$/u.exec(v); return tail ? v.slice(0, tail.index).replace(/\s+$/u, '') + SOURCE_MARK + name + tail[0].trim() : v.replace(/\s+$/u, '') + SOURCE_MARK + name; };
    let carriedMark = '';
    if (r2g && owedMark) {
      const reply = !startsLine && (owedMarkOpen || ['speech', 'quote'].includes(dependentKind(stripCitations(String(current.body || '')))));
      if (!e1 && reply && cardPlan.sending.some((piece) => piece.row && shortSourceMark(piece.row) === owedMark)) { owedMark = ''; owedMarkOpen = false; } // the card under the reply names it (with cure E1 no card stands under it)
      else if (reply && b2MarkSeat(value)) owedMarkRides = true; // the exchange is not over: the name rides to its end
      else if (reply && !SOURCE_MARK_TAIL_RE.test(value)) { carriedMark = owedMark; owedMark = ''; owedMarkOpen = false; }
      // otherwise it is written after the question mark, before this unit (send)
    }
    {
      const willShowCard = !e1 && cardPlan.sending.length > 0; // ORDER CURE R6, cure E1: the card goes to the list under the answer
      // and only on a turn that shows cards at all: the mark exists so a paragraph is not read as the neighbouring card's,
      // and a turn with no card builder (a harness) has no card to confuse it with.
      if (cards && !deferPairCard && !willShowCard && verdict.cited.length && !SOURCE_MARK_TAIL_RE.test(value) && !isHeadingUnit(value) && !isPlainTitleUnit(value)) {
        // brain35-5f F-D2i (order FIX5F; FIX5D F-D2i, DIAG5 D2 (1), preview Q5): the mark follows the card's support verdict, AFTER G10's
        // names-the-work test. That test runs first, over the cited row the mark would come from with no support filter: a unit that names
        // that row's work goes to the repeated-mark branch exactly as G10 does (markedRows, no mark), supported or not. Only otherwise is a
        // row the plan deferred as unsupported for this unit not the mark's source (every cited row unsupported: no mark, no markedRows
        // entry); a supported row whose card was refused for another reason keeps its mark.
        const unfilteredMark = shortSourceMark(verdict.cited.find((row) => shortSourceMark(row)));
        const unsupportedHere = unfilteredMark && unitNamesWork(value, unfilteredMark) ? [] : (cardPlan.unsupported || []);
        const mark = shortSourceMark(verdict.cited.find((row) => shortSourceMark(row) && !unsupportedHere.includes(row)));
        // ITEM 35 (brain35-5e G10): a unit that already names the work writes no mark; its rows are named as if it had been written
        // (the repeated-mark branch below: markedRows, no mark, no sourceMarks count)
        if (mark && mark !== lastMark && unitNamesWork(value, mark)) lastMark = mark;
        if (mark && mark === lastMark) { markedRows.push(...verdict.cited); /* ITEM 35-D2 R6 (brain35-2 F9): the paragraph above named the same source: these rows are named too */ } else if (mark) {
          const seat = r2g ? b2MarkSeat(value) : ''; // ORDER BRAIN-D B2R2, rule R2G
          if (seat) {
            if (carriedMark) { owedMark = carriedMark; carriedMark = ''; }
            if (owedMark) { owedMarkRides = false; if (!settleSeams()) return; }
            owedMark = mark; owedMarkOpen = seat === 'quotation'; owedMarkRides = true; seams.marksMoved += 1;
          } else value = markAtEnd(value, mark);
          sourceMarks += 1;
          lastMark = mark;
          markedRows.push(...verdict.cited);
        }
      }
    }
    // (rule R2G) the name the unit before owed: at this unit's end, unless the unit has just named a source of its own there
    if (carriedMark) { if (SOURCE_MARK_TAIL_RE.test(value)) owedMark = carriedMark; else value = markAtEnd(value, carriedMark); }
    // ORDER BRAIN-D B2R2, rule R2C: the scholar's closing offer has passed every check a unit passes; it is kept for the turn to write
    // last (a unit merged with a lead-in before it is no longer the offer alone, and goes out in its place)
    if (current === unit && unit.closingOffer) {
      diagnostic?.pending(current, offerUnit ? 'a second closing offer: not written twice' : 'the closing offer: written last by the turn');
      if (!offerUnit) offerUnit = String(value || '').trim();
      return;
    }
    // ORDER CC7 (2026-12-09), cure F1: the unit's quotation of words shown above, or of a whole verse, is cut (f1Cut above)
    let f1Card = '';
    let f1Own = null; // the writer's own card, gone out inside this unit
    if (f1 && !verseUnitRef(value)) {
      const cut = f1Cut(value);
      if (cut.notes.length) { diagnostic?.note('f1-quotation-cut', { cuts: cut.notes }); value = cut.text; }
      f1Card = cut.card;
      // the card follows the paragraph that quoted its verse, inside this unit: the writer's own card, when it waited, is that card
      if (f1Card && cut.at >= 0 && !f1Sent.has(f1Card)) {
        const [surah, ayah] = f1Card.split(':');
        const own = pendingVerse && pendingVerse.ref === f1Card ? pendingVerse : null;
        if (own) pendingVerse = null;
        value = value.slice(0, cut.at) + '\n\n' + (own ? String(own.value).trim() : '<verse surah_num="' + surah + '" ayah="' + ayah + '"></verse>') + value.slice(cut.at);
        diagnostic?.note('f1-card-placed', { ref: f1Card, inside: true });
        f1Own = own;
      }
    }
    if (!send(sep + value)) return;
    released += 1;
    if (f1Own) { released += 1; countVerse(f1Own); diagnostic?.release(f1Own.unit); } // ORDER CC7, cure F1: as ITEM B-4 counts it
    if (plan && !SUGGESTIONS_UNIT_RE.test(String(value || '').trim())) { if (partAt >= 0) partReleased[partAt] += 1; else countUnplaced(); } // ORDER A2 item 1
    diagnostic?.release(current);
    pendingLabel = null; // ITEM 35-D2 R2: the unit went out whole
    if (b1 && b1.A5 && verdict.cited.length && !statesSchoolAbsence(value)) for (const school of schoolsNamed(stripCitations(value))) positionedSchools.add(school); // ORDER BRAIN-D B1, rule A5
    prevHeld = false;
    pendingSep = '';
    forceNewline = false;
    foldedReleased += ' ' + substanceWords(value).join(' ');
    // C4: a unit released by a hadith proof counts as covered, cited or not.
    if (verdict.proved) unitsProvedHadith += 1;
    if (verdict.provedAsked) provedAsked += 1;
    if (verdict.cited.length || verdict.proved) substantive += 1;
    lastCited = verdict.cited;
    const namedNow = NAMES_SOMEBODY_RE.test(' ' + normalizeArabic(value) + ' ') || / سيل /u.test(' ' + normalizeArabic(value) + ' ');
    dialogueNamedSpeaker = namedNow || (leans === 'speech' && dialogueNamedSpeaker);
    lastReleased = value;
    if (findTargets(value).targets.length || (g6 && /<hadith\b/iu.test(value)) || (value.match(QUOTED_RUN_RE) || []).some((run) => foldCarried(run).length >= MIN_CARRIED_LETTERS)) matnsOut += 1;
    if (deferPairCard) {
      for (const row of verdict.cited) d5PairCited.add(row);
    } else {
      for (const row of verdict.cited) {
        if (citedSet.has(row)) continue;
        citedSet.add(row);
        citedOrder.push(row);
      }
      emitCards(cardPlan);
    }
    if (passagesWaiting.length && substantive > 0) flushPassages(); // ORDER BRAIN-D B1, rule A2: what waited for the first substantive unit
    // ITEM B-4: the verse card goes out directly after the unit that quotes its verse.
    if (pendingVerse && (textQuotesVerse(value, pendingVerse.ref) || (f1Card && pendingVerse.ref === f1Card))) {
      const waiting = pendingVerse;
      pendingVerse = null;
      if (!send(sepFor(waiting.unit) + waiting.value)) return;
      released += 1;
      countVerse(waiting); // ORDER A2 item 1: a card is text of the part it was written in
      diagnostic?.release(waiting.unit);
    }
    // ORDER CC7, cure F1: the whole verse cut from this unit is shown here by its card (the writer's own went out just above when it waited)
    if (f1Card && !f1Sent.has(f1Card)) {
      const [surah, ayah] = f1Card.split(':');
      if (!send('\n\n<verse surah_num="' + surah + '" ayah="' + ayah + '"></verse>')) return;
      diagnostic?.note('f1-card-placed', { ref: f1Card });
    }
    if (pendingSuggestions && substantive > 0) {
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
  const insideQuotation = (pieces) => {
    const stack = [];
    for (const ch of pieces.map(piece => piece.body).join(' ')) {
      if (stack.length && ch === stack.at(-1)) stack.pop();
      else if (ch === '"' || ch === '\u00ab' || ch === '\u201c') stack.push(ch === '\u00ab' ? '\u00bb' : ch === '\u201c' ? '\u201d' : ch);
    }
    return stack.length > 0;
  };
  // ORDER BRAIN-D B2, rule P0C (2026-12-04): THE WHOLE MARKED PARAGRAPH, READ BY SENSE. MEASURED: the cutter hands a paragraph
  // of two sentences over as two units, and only the first opens with the mark -- the second went on alone and was held. And
  // batch 1's test refused the paragraph for any ruling word in it. Here the sentences of a marked paragraph are collected
  // until the paragraph ends (the next unit opens a new line, or the writer stops), then read once as one paragraph
  // (referralReading): the first that is the referral is kept for the turn to write once after the answer; a later one that is
  // a referral too is not written a second time; one of the referral's form that is no referral is held; any other (it carries
  // a row mark or a quotation, or the question was not marked) loses its mark and each of its sentences is judged as any other
  // unit, as batch 1 does.
  let referralOpen = null;
  const closeReferral = async () => {
    const pieces = referralOpen;
    referralOpen = null;
    if (!pieces || !pieces.length) return;
    const whole = pieces.map((piece) => String(piece.body || '').trim()).join(' ');
    const marked = b1ReferralUnit(whole);
    const reading = marked ? referralReading(marked, referral && referral.kind) : { refers: false, rules: '' };
    const isReferral = !!marked && !!referral && reading.refers && !reading.rules;
    const kept = isReferral && !referralUnit;
    diagnostic?.note('referral-paragraph', { phrase: whole, searched: referral ? referral.kind : 'no marked question this turn',
      found: kept, result: kept ? 'the referral' : !marked ? 'carries what a referral may not' : !reading.refers ? 'names no one who decides' : reading.rules ? 'rules on the matter: ' + reading.rules : 'a second referral: not written twice' });
    if (isReferral) {
      if (kept) referralUnit = marked;
      for (const piece of pieces) { diagnostic?.enter(piece); diagnostic?.pending(piece, kept ? 'referral unit: written once after the answer' : 'a second referral paragraph: not written twice'); }
      return;
    }
    // A paragraph of the referral's own form (no row mark, no quotation, one short paragraph) that is no referral, on a marked
    // question: it speaks of the matter under the mark that promises no ruling and no row. MEASURED (a fixture): judged as any
    // unit, «فطلاقك لم يقع ولا يلزمك شيء» went out -- no row under it and none of the ruling vocabulary in it. It is not written.
    if (marked && referral) {
      for (const piece of pieces) { diagnostic?.enter(piece); hold('uncited_ruling', piece); }
      return;
    }
    for (let i = 0; i < pieces.length; i += 1) {
      const body = i === 0 ? b1WithoutReferralMark(pieces[i].body) : String(pieces[i].body || '');
      if (body) await handle({ ...pieces[i], body });
    }
  };
  const flushDialogue = async () => {
    const waiting = dialogue;
    dialogue = [];
    for (const piece of waiting) await handle(piece);
  };
  const handlePiece = async (unit) => {
    // ORDER BRAIN-D B2, rule P0C: the sentences of a marked paragraph are collected here, then read as ONE paragraph (closeReferral)
    if (b1 && b1.D3 && b2 && b2.P0C && !dead) {
      if (referralOpen) {
        const sep = String(unit.sep || '');
        const markAlone = referralOpen.length === 1 && b1WithoutReferralMark(referralOpen[0].body) === ''; // the mark stood on a line of its own
        if (!/\n/u.test(sep) || (markAlone && !/\n\s*\n/u.test(sep))) { referralOpen.push(unit); return; }
        await closeReferral();
      }
      if (b1ReferralUnit(unit.body) !== null) { await flushDialogue(); referralOpen = [unit]; return; }
    }
    // ORDER BRAIN-D B2R2, rule R2C: THE SCHOLAR'S CLOSING OFFER IS KEPT FOR THE TURN TO WRITE LAST. The turn names the form its own
    // instruction gave the writer (`offer.form`, lib/braind-b2.js B2_SCHOLAR_OFFER_FORM -- a form of OURS, never words of the
    // question). A unit that opens with it and carries nothing a claim carries (no row mark, no quotation) is marked here and
    // then judged as every unit is: an offer that names a school or states a ruling is held by the checks, as before. Only
    // where it would be released (handle, below) is it kept out of the stream instead.
    if (offerFolded && !dead) {
      const body = String(unit.body || '').trim();
      if (normalizeArabic(body).startsWith(offerFolded) && !/\[\[\d+\]\]/u.test(body) && !/["«»“”]/u.test(body)) unit.closingOffer = true;
    }
    const folded = normalizeArabic(stripCitations(unit.body));
    const cited = collectCited(unit.body).some(ref => byRef.has(ref));
    if (dialogue.length) {
      if (!/^\s*(?:<|#)/u.test(unit.body) && (speechTurn.test(folded) || insideQuotation(dialogue))) {
        dialogue.push(unit);
        if (cited) {
          const joined = mergePieces(dialogue);
          dialogue = [];
          await handle(joined);
        } else if (dialogue.length === 8) await flushDialogue();
        return;
      }
      await flushDialogue();
    }
    const lastMark = [...unit.body.matchAll(/\[\[\d+\]\]/gu)].at(-1);
    const afterMark = lastMark ? unit.body.slice(lastMark.index + lastMark[0].length) : unit.body;
    if (!notCovered && reportFrame.test(normalizeArabic(afterMark))
      && (/[?\u061f]["\u00bb\u201d]?\s*$/u.test(unit.body) || /(?:\u0642\u0627\u0644(?:\u062a)?|\u0642\u0644\u062a)\s*:/u.test(afterMark) || insideQuotation([unit]))) {
      dialogue.push(unit);
      return;
    }
    await handle(unit);
  };

  const enqueue = (units) => {
    section?.register(units);
    diagnostic?.enqueue(units);
    for (const unit of units) chain = r2f ? chain.then(() => { unitStart = { kinds: { ...kindOrdinals }, lastListNumber }; return handlePiece(unit); }).then(rewriteStep) : chain.then(() => handlePiece(unit)); // (ORDER BRAIN-D B2R2, rule R2F: the seat's step follows the unit's)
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
    if (safe > fed) { enqueue(cutter.push(raw.slice(fed, safe))); fed = safe; }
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
      if (!markerSeen && fed < raw.length) { enqueue(cutter.push(raw.slice(fed))); fed = raw.length; }
      const tail = enqueue(cutter.end());
      section?.close();
      await tail;
      await closeReferral(); // ORDER BRAIN-D B2, rule P0C: the marked paragraph the writer stopped on
      await flushDialogue();
      if (r2f) await rewriteStep(); // ORDER BRAIN-D B2R2, rule R2F: the last unit's step
      if (pendingReport) { hold(notCovered ? 'not_covered' : 'incomplete_sentence', pendingReport); pendingReport = null; }
      if (pendingLead) { hold(notCovered ? 'not_covered' : 'dangling_lead_in', pendingLead); pendingLead = null; }
      if (pendingProof) { const proofLeft = pendingProof; pendingProof = null; await commitApprovedUnit(proofLeft); }
      if (pendingHeading) { hold('empty_heading', pendingHeading.unit); pendingHeading = null; }
      for (const ancestor of d5Ancestors.splice(0)) hold('empty_heading', ancestor.unit);
      // (ORDER A2 item 1: the name of the open part waits one step longer when a verse card written under it is about to go out)
      const verseGoes = !!pendingVerse && substantive > 0;
      if (pendingPart && !(verseGoes && partAt >= 0 && pendingVerse.part === partAt)) { hold('empty_heading', pendingPart.unit); pendingPart = null; }
      // ITEM B-4 (brain35, 2026-11-06): a verse card whose verse no released unit quoted goes out where the writer put it,
      // at the end of the answer -- «else left where it is», never dropped for want of a citation.
      if (pendingVerse && substantive > 0) {
        const waiting = pendingVerse;
        pendingVerse = null;
        if (flushPartHeading() && send(sepFor(waiting.unit) + waiting.value)) { released += 1; countVerse(waiting); diagnostic?.release(waiting.unit); }
      } else if (pendingVerse) { hold('empty', pendingVerse.unit); pendingVerse = null; }
      if (r2f) await rewriteStep(); // ORDER BRAIN-D B2R2, rule R2F: a unit held as the stream closed
      sendEndCards(); // ORDER CURE R6, cure E1: the answer's cards, after its last unit
      e1Ended = e1;
      if (r2g) { settleSeams(); streamEnded = true; } // ORDER BRAIN-D B2R2, rule R2G: what waited for what follows goes out -- nothing follows
      return this.summary();
    },
    /** Send a whole server-owned line (the not-covered sentence, a footer). Always an append. */
    append(line, sep = '\n\n') {
      const value = String(line || '');
      if (!value) return !dead;
      return send((text ? sep : '') + value);
    },
    summary() {
      return {
        text, released, held, substantive, cardsSent, readerCards: [...readerCards], holds: { ...holds }, workshopLabels, seams: r2g ? { ...seams } : null, rewrites: r2f ? { ...rewrites } : null,
        referralUnit, // ORDER BRAIN-D B1, rule D3
        offerUnit, // ORDER BRAIN-D B2R2, rule R2C
        sourceMarks, markedRows: [...markedRows], // ITEM B-4 (brain35, 2026-11-06)
        heldBeforeFirst, takhrijLookups, takhrijMs, takhrijMatched, unitsProvedHadith,
        cited: [...citedOrder, ...[...d5PairCited].filter((r) => !citedSet.has(r))], proofs: [...proofs], dead, notCovered,
        heldUnits: heldUnits.map((unit) => ({ ...unit, refs: [...unit.refs] })), // ORDER BRAIN-D B1, rule A1
        askedUnproved: !!((sourceQuestion && askedMatn !== '' && provedAsked === 0) || (askedNarrator && !narrationOut)), // rule A2: the asked narration itself was not found
        passageCards: passagesOut.length, passagesWaiting: passagesWaiting.length, passages: passagesOut.map((piece) => ({ ...piece })), // ORDER BRAIN-D B1, rule A2
        // ORDER A2 item 1: per part the writer answers, whether its name opened it and how many units went out while it was open; the
        // units that went out under no part; the part open when the writer stopped (null: no plan's parts this turn)
        parts: plan ? { opened: [...partOpened], released: [...partReleased], unplaced, trailing: [...partTrailing], before: [...partBefore], questions: [...allowanceNames], deferred: deferredUnits, openAtEnd: partAt } : null,
        // ITEM r2-6 -- 2026-10-17 brain-line R2: the encyclopedia rows whose card went out (null: this turn shows no such card at all).
        encyclopediaShown: cards && cards.encyclopediaCards ? [...shownEncycRows] : null,
        ...(f5 ? { listHeld: listHeld.length } : {}), // ORDER CC7, cure F5: lists waiting under the turn's own lines
      };
    },
    /** ORDER BRAIN-D B1, rule A2: the passages that waited for the first substantive unit go out now (the turn decides). */
    /** ORDER CC7, cure F5: the list held at end() goes out now, under the turn's own lines. */
    closeList() {
      listClosed = true;
      const held = listHeld.splice(0);
      // the lists first, then the passages under their own leads (a lead stands over its own card alone)
      for (const entry of [...held.filter((e) => e.raw == null), ...held.filter((e) => e.raw != null)]) {
        if (!send(entry.raw != null ? entry.raw : (text ? '\n' : '') + entry.list)) return false;
      }
      return !dead;
    },
    /** ORDER CC7, cure F5: the answer was replaced; the held list never goes out (before the cure the replace wiped it). */
    dropList() { listHeld.length = 0; listClosed = true; },
    flushPassages() { const sent = flushPassages(); if (e1Ended) sendEndCards(); return sent; },
    /** ORDER BRAIN-D B1, rule A2: one pinned row's passage under a server lead (the completion ledger's seat). False when the row's card is out. */
    passageFor(row, lead = '') {
      const piece = passagePiece(row);
      if (!piece) return false;
      piece.reason = 'ledger';
      passageRows.add(piece.row);
      const sent = sendPassage(piece, lead);
      if (e1Ended) sendEndCards(); // ORDER CURE R6, cure E1: after the answer's end, a passage with no lead is not left in a list no one sends
      return sent;
    },
    get text() { return text; },
    get dead() { return dead; },
  };
}

// ── ORDER CURE R6 (CC6), cure E3 (BRAIND2_E3) . A PROPHETIC WORDING INSIDE A FATWA EXCERPT STANDS WITH ITS COLLECTOR ──────────────
// MEASURED (REPORT-DIAG-R6 #18, DG6-Q5): the excerpt of Ibn Baz's fatwa held «إن الله جميل يحب الجمال» with no collector. J5's reader
// (lib/bw2-narration-context.js unattributedFatwaExcerptNarrations) counted it credited because «رواه الترمذي» stood within 45
// letters before it -- the credit of the other hadith, the one asked about, whose pronoun points back at it. A wording is credited
// when its collector is named FOR it: right after it («...» (مسلم) / «...»، رواه مسلم / «...» متفق عليه / وهو في الصحيحين), or
// before it in the same sentence by words that look ahead to it (روى مسلم ... أن النبي ﷺ قال / في الصحيحين عن ... / عند أحمد ...);
// never by «رواه X» or «أخرجه X» before it. The collections are read by collectionsNamed, this file's own reader; the narrations
// by explicitNarrations with the raised (marfu) frames of rule K3B.
const E3_BACK_CREDIT = new Set(['رواه', 'رواها', 'رواهما', 'روياه', 'اخرجه', 'اخرجها', 'اخرجاه', 'خرجه'].map((w) => foldArabic(w)));
const E3_AHEAD_CREDIT = new Set(['روى', 'اخرج', 'خرج', 'عند'].map((w) => foldArabic(w)));
const E3_BOOK_AFTER_FI = new Set(['صحيح', 'الصحيح', 'الصحيحين', 'سنن', 'السنن', 'مسند', 'المسند', 'موطا', 'الموطا', 'جامع', 'الجامع'].map((w) => foldArabic(w)));
const E3_AFTER_CREDIT_RE = new RegExp('^(?:[وف])?(?:' + ['متفق عليه', 'رواه', 'رواها', 'رواهما', 'روياه', 'اخرجه', 'اخرجها', 'اخرجاه', 'خرجه', 'هو في', 'هو عند', 'في', 'عند'].map((w) => foldArabic(w)).join('|') + ')(?:\\s|$)', 'u');
const E3_SKIP_AFTER_RE = /^[\s»”“"'،,.:;؛!?؟…–—-]*/u;
const E3_STOP_RE = /[.!?؟\n]/u;
const e3Join = (w) => (/^[وف]../u.test(w) ? w.slice(1) : w);
function e3CreditedAfter(value, n, nextLead) {
  const tail = value.slice(n.end, Math.max(n.end, nextLead)).replace(E3_SKIP_AFTER_RE, '');
  if (!tail) return false;
  if (tail.startsWith('(')) {
    const close = tail.indexOf(')');
    return close > 0 && collectionsNamed(tail.slice(1, close), true).length > 0;
  }
  const clause = tail.split(E3_STOP_RE)[0].slice(0, 140);
  return E3_AFTER_CREDIT_RE.test(foldArabic(clause)) && collectionsNamed(clause).length > 0;
}
// an unquoted wording runs to the next stop, so its credit may be read inside it: «لا تسافر امرأة إلا مع ذي محرم متفق على صحته»
const E3_TAIL_AGREED = ['متفق عليه', 'متفق على صحته'].map((w) => foldArabic(w));
const E3_TAIL_CREDIT_RE = new RegExp('(?:^|\\s)[\u0648\u0641]?(?:' + ['رواه', 'اخرجه', 'خرجه'].map((w) => foldArabic(w)).join('|') + ')\\s+\\S+(?:\\s+\\S+)?\\s*$', 'u');
function e3CreditedInTail(n) {
  if (!n.unquoted) return false;
  const tail = foldArabic(String(n.matn || '').slice(-48)).trim();
  if (E3_TAIL_AGREED.some((w) => tail.endsWith(w))) return true;
  const m = E3_TAIL_CREDIT_RE.exec(tail);
  return !!m && collectionsNamed(m[0]).length > 0;
}
function e3CreditedBefore(value, n, prevEnd) {
  const lead = value.slice(0, n.leadStart);
  let from = Math.max(0, prevEnd);
  for (const m of lead.matchAll(/[.!?؟\n]/gu)) if (m.index + 1 > from) from = m.index + 1;
  const words = foldArabic(lead.slice(from)).split(' ').filter(Boolean);
  let last = -1;
  let ahead = false;
  for (let i = 0; i < words.length; i += 1) {
    const w = e3Join(words[i]);
    if (E3_BACK_CREDIT.has(w) || E3_BACK_CREDIT.has(words[i])) { last = i; ahead = false; } else if (E3_AHEAD_CREDIT.has(w) || E3_AHEAD_CREDIT.has(words[i])
      || ((w === foldArabic('في') || words[i] === foldArabic('في')) && E3_BOOK_AFTER_FI.has(words[i + 1] || ''))) { last = i; ahead = true; }
  }
  return last >= 0 && ahead && collectionsNamed(words.slice(last).join(' ')).length > 0;
}
/** ORDER CURE R6, cure E3: the Prophetic wordings of `text` whose collector is not named for them (explicitNarrations' objects). */
export function uncreditedProphetWordings(text) {
  const value = String(text || '');
  const found = explicitNarrations(value, { widened: true, marfu: true });
  return found.filter((n, i) => !e3CreditedInTail(n) && !e3CreditedAfter(value, n, i + 1 < found.length ? found[i + 1].leadStart : value.length)
    && !e3CreditedBefore(value, n, i > 0 ? found[i - 1].end : 0));
}
/** The excerpt of a brief fatwa block (between its head «الجواب (مختصرًا):» and the full-text button), or null. */
export function fatwaExcerptOf(block) {
  const s = String(block || '');
  const at = s.indexOf(BRIEF_ANSWER_HEAD + '\n');
  const end = s.indexOf('\n<fatwafull ');
  if (at < 0 || end < 0 || end < at) return null;
  return s.slice(at + BRIEF_ANSWER_HEAD.length + 1, end);
}
/** The full-text button of a fatwa block, alone (the block itself when it has none). */
export function fatwaButtonOf(block) {
  const s = String(block || '');
  const at = s.indexOf('<fatwafull ');
  return at >= 0 ? s.slice(at) : s;
}
/** The uncredited Prophetic wordings of a block's excerpt ([] when it has no excerpt). */
export function e3UncreditedIn(block) {
  const excerpt = fatwaExcerptOf(block);
  return excerpt ? uncreditedProphetWordings(excerpt) : [];
}
/**
 * ORDER CURE R6, cure E3: a block whose excerpt holds a Prophetic wording with no collector is built again without the sentences
 * that hold it (`rebuild(avoid)`: lib/full-fatwa.js serverOwnedBlock with options.avoid) and credited as the first was (`credit`);
 * when that one still holds one, or no rebuild is given, the full-text button goes alone. With no `credit`, a rebuilt block comes
 * back unjudged ('rebuilt') for a caller whose crediting waits on the takhrij.
 * @returns {{block:string, outcome:'clean'|'without'|'rebuilt'|'button'}}
 */
export function e3WithoutUncredited(block, { rebuild = null, credit = null } = {}) {
  const left = e3UncreditedIn(block);
  if (!left.length) return { block, outcome: 'clean' };
  if (typeof rebuild === 'function') {
    const matns = left.map((n) => foldArabic(n.matn)).filter(Boolean);
    let again = rebuild((sentence) => { const folded = foldArabic(sentence); return matns.some((m) => folded.includes(m)); });
    if (again && typeof credit !== 'function') return { block: again, outcome: fatwaExcerptOf(again) === null ? 'button' : 'rebuilt' };
    if (again) again = credit(again);
    if (again && fatwaExcerptOf(again) === null) return { block: again, outcome: 'button' };
    if (again && !e3UncreditedIn(again).length) return { block: again, outcome: 'without' };
  }
  return { block: fatwaButtonOf(block), outcome: 'button' };
}

// ── ORDER CURE R6 (CC6), cure E5 (#18) . THE TAKHRIJ HEAD NAMES THE COLLECTOR A PINNED ROW NAMES ──────────────────────────────
// MEASURED (DG6-Q5, 8 Dec, and the re-ask): «ما صحة حديث «النظافة من الإيمان»؟» opened on «لم تثبت المكتبة هذا اللفظ في كتب السنة
// التي بحثنا فيها...», while the row the turn pinned from al-Iraqi's takhrij of the Ihya' says «والطبراني في الأوسط بسند ضعيف جدا من
// حديث ابن مسعود «النظافة من الإيمان»»: the first line denied what the reader's own card showed. The lookup of the asked text alone
// proves a wording only in a collector's own book; a row of the ladder that names the collector is read here, in its own words:
// a credit that points back at the wording or introduces it (rule P0A's reader, rowCollectorsFor), or -- the takhrij books' own
// form, the verb carried over from the entry before -- the wording's own clause opening on a collector's name («والطبراني في الأوسط
// ... من حديث ابن مسعود «...»»). The head says who collected it (and from whom, when the clause says it), and the grade only in the
// words of the row's author when he is a grader of the ladder («والحكم عليه في العراقي في تخريج الإحياء: بسند ضعيف جدا»); from a row
// whose author is no grader, the collector with the library's honest absence of a ruling. A row naming no collector changes nothing.
// a grade is read on the chain («بسند ضعيف جدا», «إسناده حسن», «وأسانيده ضعيفة»), or as the word the row writes right after the
// wording («(صحيح)»); never from a narrator's own weakness («وفيه فلان وهو ضعيف»), which is no ruling on the hadith
const E5_CHAIN_GRADE_RE = /(?:^|\s)و?((?:ب(?:سند|اسناد|إسناد)|سنده|اسناده|إسناده|اسانيده|أسانيده|طرقه)\s+(?:ضعيف|صحيح|حسن|منكر|موضوع|باطل|واه|واهي|متروك)ة?(?:\s+جدا)?)(?=[\s،,.)]|$)/u;
const E5_LEAD_GRADE_RE = /^[\s(:–-]*((?:ضعيف|صحيح|حسن|منكر|موضوع|باطل|واه|واهي|متروك)ة?(?:\s+جدا)?)(?=[\s،,.)]|$)/u;
const E5_COMPANION_RE = /(من\s+حديث\s+[^،,.:؛]{2,40}?)\s*$/u;
const E5_IN = normalizeArabic('في');
export function e5RowTakhrijHead(matn, rows, ladderHead = '') {
  const needle = foldCarried(matn);
  if (needle.length < MIN_CARRIED_LETTERS) return '';
  for (const row of Array.isArray(rows) ? rows : []) {
    const ladder = ladderRowFor(row && row.subjectId);
    if (!ladder) continue;
    const raw = String((row && (row.fullText || row.text)) || '');
    const map = carriedFoldMap(raw);
    const hit = map.folded.indexOf(needle);
    if (hit < 0) continue;
    const start = map.at[hit];
    const end = map.at[hit + needle.length - 1] + 1;
    const before = p0aBeforeWindow(raw, start).replace(P0D_MARKS_RE, '').replace(/\s+/gu, ' ').trim(); // the row's words, its vowel marks apart
    const after = p0aAfterWindow(raw, end).replace(P0D_MARKS_RE, '').replace(/\s+/gu, ' ').trim();
    let outlet = rowCollectorsFor(raw, matn).join(' و');
    if (!outlet) {
      // the clause opens on the collector's name (its conjunction apart), with «في <his book>» after it when the row says it
      const words = before.split(' ');
      const first = (words[0] || '').replace(/^[وف](?=\S{3,})/u, '');
      if (!first || !collectionsNamed(first, false).length) continue;
      outlet = first + (normalizeArabic(words[1] || '') === E5_IN && words[2] && !/^(?:سند|اسناد|إسناد)/u.test(words[2]) ? ' ' + words[1] + ' ' + words[2] : '');
      const companion = E5_COMPANION_RE.exec(before);
      if (companion) outlet += ' ' + companion[1].trim();
    }
    // the grade in the words of the row's author, only when he is a grader of the ladder: after the wording, else in its own clause
    const grade = ladder.grader ? (E5_CHAIN_GRADE_RE.exec(after) || E5_LEAD_GRADE_RE.exec(after) || E5_CHAIN_GRADE_RE.exec(before)) : null;
    return (ladderHead || '') + outlet + (grade ? '، والحكم عليه في ' + ladder.display + ': ' + grade[1].trim()
      : '، ولم تثبت المكتبة حكما عليه') + '.';
  }
  return '';
}

// ── ORDER CURE R6 (CC6), cure E5 (#17) . IN A TURN LIMITED TO ONE SCHOOL, ANOTHER SCHOOL'S RULING IS CUT ────────────────────────
// MEASURED (DG6-Q4 of 8 Dec, T6 of 5 Dec): a question about the Hanafi witr was answered «وعدد ركعاته عندهم ثلاث ركعات لا يسلم إلا
// في آخرهن، بخلاف الشافعي الذي يراه ركعة واحدة، وبخلاف مالك الذي يراه ثلاث ركعات بتسليمتين؛ ...» from al-Mabsut's own contrast,
// and a Hanbali question about wiping over socks «... أما الحنفية والمالكية والشافعية فلا يقولون بمشروعية المسح على الجوارب ...».
// The writer's rule for one school (bwMadhhabOneRule) asks him to stay within it; nothing checked what he wrote. Here, after a unit
// passed every check, each clause of it (its sentences cut at the comma and the semicolon, never inside a quotation or brackets) that names
// another school as the holder of a view and does not name the asked one is cut; the asked school's ruling, and a clause naming
// both, stay. A school is named as bw2's school checks read it (schoolsNamed: the four schools' names, «عند / قول / مذهب ... <imam>»),
// and also by its imam in the two forms a contrast takes: «بخلاف / خلافا لـ <imam>», and «<imam> الذي يرى / يراه / يقول». A mark
// [[n]] of a cut clause stays with the clause before it. A unit left with nothing is held under the reader's own limit ('outside_reader_limit'; the closed registry is what it was). The suggestions block
// holds questions, not rulings, and is not read.
const E5_IMAMS = [['مالك', 'maliki'], ['الشافعي', 'shafii'], ['احمد', 'hanbali'], ['ابي حنيفه', 'hanafi'], ['ابو حنيفه', 'hanafi']]
  .map(([name, school]) => [normalizeArabic(name), school]);
const E5_CONTRAST = normalizeArabic('بخلاف خلافا خلاف').split(' ');
const E5_VIEW_AFTER = normalizeArabic('الذي يرى يراه يرون يقول').split(' ');
const E5_SON = normalizeArabic('بن ابن').split(' ');
function e5ImamSchools(folded) {
  const words = String(folded || '').split(' ').filter(Boolean);
  const out = new Set();
  for (let i = 0; i < words.length; i += 1) {
    for (const [name, school] of E5_IMAMS) {
      const parts = name.split(' ');
      const at = words.slice(i, i + parts.length);
      // the name, or the name joined to «لـ» after «خلافا» («لمالك», «للشافعي»)
      const joined = at.length === parts.length && at.join(' ') !== name && ('ل' + name === at.join(' ') || 'ل' + name.replace(/^ال/u, 'ل') === at.join(' '));
      // or the name after the conjunction «و» / «ف» joined to it («والشافعي يراه», «ومالك يرى»)
      const conjoined = at.length === parts.length && /^[وف]/u.test(at[0]) && [at[0].slice(1), ...at.slice(1)].join(' ') === name;
      if (at.join(' ') !== name && !joined && !conjoined) continue;
      const before = (words[i - 1] || '').replace(/^[وف](?=\S{3,})/u, '');
      const before2 = (words[i - 2] || '').replace(/^[وف](?=\S{3,})/u, '');
      if (E5_SON.includes(before)) continue; // «أنس بن مالك» is a companion, not the imam
      const contrast = E5_CONTRAST.includes(before) || (before === normalizeArabic('الامام') && E5_CONTRAST.includes(before2));
      const view = E5_VIEW_AFTER.includes(words[i + parts.length] || '');
      if (contrast || (view && !joined)) out.add(school);
    }
  }
  return out;
}
export function e5SchoolsNamed(text) {
  const out = schoolsNamed(text);
  for (const school of e5ImamSchools(normalizeArabic(stripCitations(String(text || ''))))) out.add(school);
  return out;
}
const E5_STOP_CHARS = new Set(['.', '!', '؟', '?', '\n']);
const E5_CLAUSE_CHARS = new Set(['،', '؛', ',', ';']);
const E5_MARK_RE = /\[\[\d+\]\]/gu;
/** { text, cut }: the unit's text without the clauses that give another school's ruling in a turn limited to `school`. */
export function e5WithoutOtherSchools(text, school) {
  const value = String(text || '');
  if (!school || /<suggestions>/iu.test(value)) return { text: value, cut: 0 };
  // clauses outside every quotation and bracket: { body, sep, stop }
  const clauses = [];
  let depth = 0; let start = 0;
  for (let i = 0; i < value.length; i += 1) {
    const ch = value[i];
    if (ch === '«' || ch === '“' || ch === '(') depth += 1;
    else if ((ch === '»' || ch === '”' || ch === ')') && depth > 0) depth -= 1;
    if (depth > 0 || (!E5_STOP_CHARS.has(ch) && !E5_CLAUSE_CHARS.has(ch))) continue;
    let end = i + 1;
    while (end < value.length && (E5_STOP_CHARS.has(value[end]) || E5_CLAUSE_CHARS.has(value[end]) || /\s/u.test(value[end]))) end += 1;
    const sep = value.slice(i, end);
    clauses.push({ body: value.slice(start, i), sep, stop: [...sep].some((c) => E5_STOP_CHARS.has(c)) });
    start = end; i = end - 1;
  }
  if (start < value.length) clauses.push({ body: value.slice(start), sep: '', stop: true });
  let cut = 0;
  for (const c of clauses) {
    const named = e5SchoolsNamed(c.body);
    c.cut = named.size > 0 && !named.has(school);
    if (c.cut) cut += 1;
  }
  if (!cut) return { text: value, cut: 0 };
  const keptMarks = new Set(clauses.filter((c) => !c.cut).flatMap((c) => c.body.match(E5_MARK_RE) || []));
  // a cut clause's marks go to the kept clause before it (the one after it when none stands before)
  for (let k = 0; k < clauses.length; k += 1) {
    if (!clauses[k].cut) continue;
    const marks = (clauses[k].body.match(E5_MARK_RE) || []).filter((m) => !keptMarks.has(m));
    if (!marks.length) continue;
    let to = k - 1; while (to >= 0 && clauses[to].cut) to -= 1;
    if (to < 0) { to = k + 1; while (to < clauses.length && clauses[to].cut) to += 1; }
    if (to >= clauses.length) continue;
    const space = /(\s*)\[\[/u.exec(clauses[k].body)[1]; // the writer's own spacing before the mark
    clauses[to].body = clauses[to].body.replace(/\s+$/u, '') + space + marks.join('');
    for (const m of marks) keptMarks.add(m);
  }
  // rebuild sentence by sentence: the last kept clause of a sentence takes the sentence's stop, and two kept clauses are joined by
  // the separator that stood right before the second
  let out = '';
  let sentence = [];
  const flush = (stopSep) => {
    const at = sentence.map((c, idx) => (c.cut ? -1 : idx)).filter((idx) => idx >= 0);
    at.forEach((idx, n) => {
      const c = sentence[idx];
      out += (n === 0 ? c.body.replace(/^\s+/u, '') : c.body) + (n === at.length - 1 ? stopSep : sentence[at[n + 1] - 1].sep);
    });
    sentence = [];
  };
  for (const c of clauses) {
    sentence.push(c);
    if (c.stop) flush(c.sep);
  }
  if (sentence.length) flush('');
  return { text: out.replace(/\s+$/u, '') + /\s*$/u.exec(value)[0], cut };
}
