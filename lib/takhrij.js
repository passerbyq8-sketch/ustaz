// lib/takhrij.js — التخريجُ والحاشية (البند ٥٠). خلفَ مفتاحٍ مطفأ.
//
// ── WHY THIS EXISTS, IN ONE SENTENCE ───────────────────────────────────────
// So that a matn ezik quotes from the Prophet ﷺ carries the name of the book it was taken
// out of, and carries it ONLY when the library actually returned that book.
//
// ── AND WHY THE SWITCH IS OFF ──────────────────────────────────────────────
// The owner's §٢-أ: «لو نزل التخريج حيا وهو يكتب من رأس النموذج، لنسب عزك حديثا إلى مسلم
// وليس عنده — وهذه نسبة كاذبة إلى النبي ﷺ، أشد من غياب التخريج كله». So TAKHRIJ_V1 is OFF
// unless a deployment says otherwise, and with it off this module returns the text it was
// handed, byte for byte, having made no call.
//
// ── THE FOUR THINGS THIS FILE MAY NEVER DO ────────────────────────────────
//   1. write a مخرِّج the library did not return        (see composeParenthetical)
//   2. write a grade no ladder grader stated            (see lib/takhrij-ladder.js)
//   3. emit an isnad or an عنعنة                        (no atom text is ever copied out)
//   4. deny a hadith because THIS PASS could not find it (see `silent`, §١ of 19 September)
//
// ── AND THE FOURTH REPLACED ITS OWN OPPOSITE, WHICH IS THE LESSON OF THIS FILE ──
// It read «leave a quoted marfū‘ matn with no parentheses — NOT_RAISED is the floor» until the
// owner read «(لا يثبت مرفوعا)» under three hadiths of the Ṣaḥīḥayn and ruled: «عزك لا ينفي
// بناءً على عجزِه. فشلُ البحثِ خبرٌ عنّا، لا خبرٌ عن النبيِّ ﷺ». A floor that fills itself with a
// denial is not a floor. Where nothing was found, nothing is written and the matn leaves exactly
// as the model wrote it — card and all.
//
// ── WHAT IT DELIBERATELY LEAVES ALONE ──────────────────────────────────────
// §٢-ج: «والنص المنقول حرفيا لا يمس». A shaykh's fatwa or a lesson carried in someone
// else's words keeps his words even when they carry no takhrij. So a quotation whose nearest
// speaker is a named human rather than the Prophet ﷺ is left exactly as it arrived, and every
// card block is stepped over whole — WITH ONE EXCEPTION, ruled by the owner on 19 September and
// built at `hadithCards`: the `<hadith>` card is dissolved into prose in its own place and
// carries its takhrij there. `<verse>` keeps its buttons, `<source>` keeps its provenance, and
// nothing else in the answer moves.
//
// ── AND EVERY PATTERN HERE IS DIACRITIC-TOLERANT, WHICH IS NOT A REFINEMENT ─
// These answers ship vocalised and unvocalised in the same paragraph — «قَالَ النَّبِيُّ»
// and «قال النبي» are the same frame and must match the same way. Patterns are therefore
// BUILT from bare letters by `tolerant()` rather than typed with harakat, because a harakat
// sequence typed by hand is a sequence nobody measured.

import {
  AGREED_UPON, NOT_RAISED, NO_RULING, RULING_BOOK_IDS, SHAYKHAYN_IDS, TAKHRIJ_LADDER_IDS, composeParenthetical,
  isShaykhayn, ladderRowFor, sahihAlone, asTabled,
} from './takhrij-ladder.js';
import { twoGradersOf } from './two-graders.js'; // CC46 G1
import { IRWA_ID, irwaEntryFor, wordsAlone } from './cc52-irwa.js'; // CC52 I
import { SUNAN_GRADED_IDS, rulingFromSunan } from './cc55-grades.js'; // CC55 T5
import { classifyFrozenPhrase, containsFrozenRun } from './frozen-text.js';
import { TAKHRIJ_LADDER_HEAD, asksForGrading } from './policy/takhrij-disclosure.js';
import { LIB_MAX_CHARS_PER_HIT_CEILING } from './lib-contract.js';
import { createHash } from 'node:crypto';  // ITEM D4: the takhrij memory's key

// ── ١١١/٥ · وقيمتُه تُحسَمُ بالقياسِ لا باللفظ ──────────────────────────────
//
// FOUR WAS NEVER MEASURED. It was a ceiling chosen before there was anything to price it
// against, and until ١١١/٣ it was also invisible: the matns above it were dropped with no
// entry and no code. MEASURED on ezik-shamela-20260820, 20 September 2026, over the four
// cap-probe questions of the owner’s own battery (أ) — ٣ الصدقة · ٤ بر الوالدين · ٨ النميمة ·
// ١٠ فضل الجمعة — six matns each, twenty-four in all:
//
//   cap   matns examined   TRUE parentheses   FALSE   HTTP calls   request bytes
//    4          16                15            0          79         19,894
//    6          24                23            0         116         29,617
//    8          24                23            0         116         29,617
//   10          24                23            0         116         29,617
//
// ZERO FALSE PARENTHESES IN EVERY ROW, and that is not read off this module’s own state: each
// parenthetical was re-checked against the index by asking the book it names, ALONE, whether
// any row of it carries that matn. The one matn that stays silent at every value — «إن من أفضل
// أيامكم يوم الجمعة…» — is silent because the search found nothing, not because of the cap.
// That silence is the contract working: «عزك لا ينفي بناءً على عجزِه».
//
// SO SIX IS THE SMALLEST VALUE THE MEASUREMENT EARNS. It examines every matn these questions
// hold; eight and ten examine the same twenty-four, return the same twenty-three, spend the
// same 116 calls and the same 29,617 bytes. They buy nothing at all.
//
// AND THE TIME, WITH BOTH DENOMINATORS NAMED. The pass itself, 36 interleaved samples per
// value so no cap always ran on a warm cache:
//
//   cap    median ms   p95 ms   Δ median
//    4        1,078     1,171      —
//    6        1,332     1,820     +24%
//    8        1,348     1,822     +25%
//   10        1,330     1,819     +23%
//
// The adoption rule prices the increase against «زمنُ الجواب», and an answer is not this pass.
// Measured over the forty real turns of EZIK-RAW-CORPUS-2026-08-19, the median answer takes
// 22,302 ms and the p95 78,032 ms. The +254 ms this cap costs is **+1.1% of a median answer**,
// inside the +15% the rule allows. Both numbers are recorded because they are both true and
// they point different ways: on the pass’s own clock the cost is a quarter, on the reader’s it
// is one part in ninety.
//
// AND ONE PREMISE OF THE ORDER DID NOT SURVIVE MEASUREMENT, so it is corrected here rather
// than repeated: raising the cap DOES raise the number of requests. `runnerLookup` maps over
// the matns and issues one `search_library` per matn per phase, so the four answers went from
// 79 calls to 116 (+47%). The phases are still one round each for the whole answer; it is the
// runner underneath them that is per-matn.
/** At most this many matns are looked up for one answer. See `libraryLookup`. */
export const TAKHRIJ_MAX_MATNS = 6;

// ── AND HOW MANY ROWS OF ONE ANSWER ARE READ (§٣-٢ OF THE SILENCE ORDER) ───
//
// THE OWNER LIFTED THE DEFERRAL HIMSELF, for this path and for no other: «حدٌّ خاصٌّ بمسارِ
// التخريجِ يبلغُ ١٠ … والثابتُ المشترَكُ مع مسارِ النموذجِ يبقى ٥ لا يُمَسّ». Ten is not a
// number chosen here: it was what lib/lib-contract.js's `LIB_LIMIT_MAX` made the service return
// and what lib/free-brain/tools.js was throwing half of away. See the measurement at `cap` there.
// R1 (brain-night 2026-09-24): TEN CROWDED. One takhrij volume (إرواء الغليل ×7-8) filled the one
// ladder call and the highest book that narrates the matn never reached the rows — «(البيهقي · صحيح)»
// where مالك narrates it (H02), «(الضياء · صحيح)» where ابن خزيمة does (H04-b); six lower-book
// brackets in 43 graded answers. The service's own ceiling is 50 (EZIK-LIB service/src/contract.mjs
// MAX_LIMIT); thirty rows over ten distinct books were measured on the twin of the production index.
// Thirty, with LIB_LIMIT_MAX raised to let it through. The model's own five is untouched, and the
// ladder call is still ONE (§6-2).
/** How many library rows the takhrij path reads per call. The model's own five is untouched. */
export const TAKHRIJ_ROWS_PER_CALL = 30;

/** The problem codes, named once so a guard pins them rather than a wording. */
export const TAKHRIJ_UNSOURCED = 'TAKHRIJ_UNSOURCED';
export const TAKHRIJ_ISNAD_REFUSED = 'TAKHRIJ_ISNAD_REFUSED';
// A Companion WAS named by the library and was still not written, because only one book
// named him. It is a distinct code from «nothing was found»: the difference between the two
// is the difference between a silent library and a ruling this pass made on purpose.
export const TAKHRIJ_COMPANION_UNCONFIRMED = 'TAKHRIJ_COMPANION_UNCONFIRMED';
// §٣ — there was NO position in the sentence where the parentheses could stand without cutting
// it in half, so nothing at all was written and the matn stayed as the model wrote it. It is a
// ruling and not a failure: «جوابٌ لا يُقرَأُ أسوأُ من جوابٍ بلا تخريج».
export const TAKHRIJ_NO_SLOT = 'TAKHRIJ_NO_SLOT';
// CC34 T2 -- the Companion's opener was declined because its lead-in does not open its clause (words stand between the clause's start and the
// lead-in): the writer's own lead-in and the matn stayed and the parenthetical was written after the matn. A ruling and not a failure; the
// order's closed word, counted where this pass counts its declines (the problems it returns, and the matn's own record: `openerDeclined`).
export const TAKHRIJ_LEAD_GOVERNED = 'lead_governed';
// §١ — THE SEARCH FAILED, SO NOTHING WAS WRITTEN. It is deliberately a DIFFERENT code from
// `TAKHRIJ_UNSOURCED`, which now means only «a ruling was found and it was a denial»: the two
// were one code while they were one behaviour, and telling them apart is the whole item.
export const TAKHRIJ_SILENT = 'TAKHRIJ_SILENT';
// §٢ — one matn stood twice in one answer, once inside the prose and once as a card of its own,
// and the card was dropped so the reader meets it once, in the sentence that introduces it.
export const TAKHRIJ_DUPLICATE_DROPPED = 'TAKHRIJ_DUPLICATE_DROPPED';
// §٢ of the final order — the prose around the matn already NAMES who published it, so
// nothing of ours is injected beside it. It is neither a failure nor a denial: the reader has an
// attribution, and a second one from us would only tell him two different books at once.
export const TAKHRIJ_PROSE_ATTRIBUTION = 'TAKHRIJ_PROSE_ATTRIBUTION';
// ١١١/٣ — THE CAP WAS REACHED, AND THE MATNS ABOVE IT WERE NEVER LOOKED UP. Until today this
// was the one exit of this pass that wrote NOTHING ANYWHERE: `targets.slice(0, TAKHRIJ_MAX_MATNS)`
// dropped the fifth matn of an answer with no entry, no problem code and no line of trace, so
// a reader who asked for six hadiths and got four takhrij could not be told apart from a reader
// whose library went quiet. It is a RULING and not a failure — the cap is deliberate — and a
// ruling nobody can see is indistinguishable from a bug.
export const TAKHRIJ_CAP_REACHED = 'TAKHRIJ_CAP_REACHED';
// ١١١/٣ — THE TURN WAS STREAMED, SO THE PASS STOOD DOWN. api/ask.js has always recorded this
// as `takhrij:inside_emitted_bytes`, borrowed from the ascription door; that name says WHERE the
// pass found itself and not WHAT happened to the takhrij. The code is declared here, with the
// other exits that write nothing, so the two can be counted together. The borrowed name is kept
// beside it and not replaced: three guards read it.
export const TAKHRIJ_SKIPPED_STREAMED = 'TAKHRIJ_SKIPPED_STREAMED';

// ── THE SWITCH ──────────────────────────────────────────────────────────────
//
// READ IT LIKE FREE_BRAIN_V1 AND STREAM_V1 (lib/free-brain/flag.js): an unrecognised value
// is OFF, never a guess, and there is no environment that opens it by default. This one
// guards a PATH whose output is a claim about the Prophet ﷺ; a typo must never be what
// turns that path on.
//
//   TAKHRIJ_V1=on|true|1     this deployment writes takhrij
//   TAKHRIJ_V1 anything else OFF, including unset
/**
 * @param {object} env  process.env, injectable so a test states the environment.
 * @returns {{enabled:boolean, reason:string}}  `reason` is telemetry only.
 */
export function takhrijDecision(env = process.env) {
  const raw = String((env && env.TAKHRIJ_V1) ?? '').trim().toLowerCase();
  if (raw === 'on' || raw === 'true' || raw === '1') return { enabled: true, reason: 'env_on' };
  if (raw === '') return { enabled: false, reason: 'unset_default_off' };
  if (raw === 'off' || raw === 'false' || raw === '0') return { enabled: false, reason: 'env_off' };
  return { enabled: false, reason: 'env_malformed' };
}

/** The default, stated as a value so a test asserts it rather than infers it. */
export const TAKHRIJ_V1_DEFAULT = false;

// ── READING THE ANSWER ──────────────────────────────────────────────────────

// The card vocabulary, written out rather than imported: this module must stay drivable by
// a guard with no reviewer in the process. It is the same list lib/output-reviewer.js:419
// holds and the same one app.jsx:14716 parses, plus `book`.
const CARD_NAMES = 'verse|surah|hadith|steps|suggestions|source|board|document|dhikr|worship|book';
const CARD_BLOCK_RE = new RegExp(`<(${CARD_NAMES})\\b[^>]*>[\\s\\S]*?<\\/\\1\\s*>|<\\/?(?:${CARD_NAMES})\\b[^>]*>`, 'giu');

const DIACRITIC_CLASS = '[\\u0610-\\u061A\\u064B-\\u065F\\u0670\\u06D6-\\u06ED\\u0640]';
const DIACRITICS_RE = new RegExp(DIACRITIC_CLASS, 'gu');

// ── AND PUNCTUATION IS NOT PART OF A MATN, WHICH COST THREE HADITHS ────────
//
// MEASURED on the live index (ezik-shamela-20260820) on 19 September 2026, and it is the second
// cause under §١'s three false denials. صحيح مسلم carries «أحي والداك» like this:
//
//     «أَحَيٌّ وَالِدَاكَ؟» قَالَ: نَعَمْ، قَالَ: «فَفِيهِمَا فَجَاهِدْ»
//
// with the book's own quotation marks INSIDE the narration, and the model writes it without
// them. `atomCarriesMatn` compares the two folded strings, so one «»» in the middle of مسلم's
// own wording was enough to make مسلم «not carry» a hadith that is in مسلم — and with البخاري
// failing the same way, a hadith of the Ṣaḥīḥayn came back unfound and was denied.
//
// SO THE MARKS GO, AND ONLY THEM. Every letter still has to match, in order, whole: this widens
// no claim and admits no near neighbour. The marks become a SPACE rather than nothing, so that
// «قال:نعم» can never be read as one word.
const PUNCTUATION_RE = /[.,،؛:!?؟"'()[\]{}«»”“‘’—–_/\\*#-]/gu;

// R2 (brain-night 2026-09-24) — THE HAMZA IS ONE LETTER ON THREE SEATS. ؤ was folded to و and ئ to
// ي, each on its own, so «المسؤول» in the model's rasm and «المسئول» as البخاري 50 and مسلم 9 print
// it never met, and «ما المسؤول عنها بأعلم من السائل» — a hadith of the Ṣaḥīḥayn — left as
// «(ابن حبان · لم يوقف على حكم)» (H03-b, reproduced on the twin of the production index). The seat
// of a hamza is orthography, not a letter: ء · ؤ · ئ fold to ONE class. A hamza that is missing
// altogether is still a different word, and ى → ي stays as it was. Comparison only, as before.
/** Diacritics, tatweel and punctuation off, alef/hamza/ya/ta-marbuta unified. Comparison only. */
export function foldArabic(value) {
  return String(value == null ? '' : value)
    .replace(DIACRITICS_RE, '')
    .replace(PUNCTUATION_RE, ' ')
    .replace(/[\u0622\u0623\u0625\u0671]/gu, '\u0627')
    .replace(/[\u0624\u0626]/gu, '\u0621')
    .replace(/\u0649/gu, '\u064A')
    .replace(/\u0629/gu, '\u0647')
    .replace(/\s+/gu, ' ')
    .trim();
}

/** Diacritics off only — the shape a NAME leaves this module in. */
export function bareArabic(value) {
  return String(value == null ? '' : value).replace(DIACRITICS_RE, '').replace(/\s+/gu, ' ').trim();
}

/**
 * A pattern source matching `plain` however it is vocalised: any harakat between any two
 * letters, and a run of whitespace wherever `plain` has a space. Alef and ya are accepted
 * in every spelling, because the answers mix them and a frame is not a spelling.
 */
export function tolerant(plain) {
  const chars = [...String(plain)];
  const out = [];
  for (const char of chars) {
    if (/\s/u.test(char)) { out.push('\\s+'); continue; }
    if ('\u0627\u0622\u0623\u0625\u0671'.includes(char)) { out.push('[\\u0627\\u0622\\u0623\\u0625\\u0671]'); }
    else if ('\u064A\u0649\u0626'.includes(char)) { out.push('[\\u064A\\u0649\\u0626]'); }
    else if ('\u0647\u0629'.includes(char)) { out.push('[\\u0647\\u0629]'); }
    else { out.push(char.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')); }
    out.push(DIACRITIC_CLASS + '*');
  }
  return out.join('');
}

const alternation = (words) => '(?:' + words.map(tolerant).join('|') + ')';

// THE PROPHET, NAMED THE WAY THE ANSWERS NAME HIM.
const PROPHET_WORDS = [
  'النبي', 'الرسول', 'رسول الله', 'صلى الله عليه وسلم', 'عليه الصلاة والسلام', 'صلعم',
];
const WORD_START_FRAME = '(?<![\\u0621-\\u064A])[وف]?';
const PROPHET_FRAME_RE = new RegExp('(?:' + alternation(PROPHET_WORDS) + '|\uFDFA)', 'gu');
// [b17] — «حديث» written straight before the quotation it names (see proseSpans).
const HADITH_WORD_FRAME_END_RE = new RegExp('(?:^|[^\\u0621-\\u064A])(?:[وفبل])?(?:' + tolerant('حديث') + '|' + tolerant('الحديث') + ')\\s*[:：]?\\s*$', 'u');

// ── FIX 48 item 4 · «عن الصحابي مرفوعا: «…»» IS A PROPHETIC FRAME ─────────────────────────────────────────
// MEASURED (the 2 Oct preview, answer 2): «عن أبي هريرة رضي الله عنه مرفوعا: «…»» and «عن أنس بن مالك رضي الله عنه مرفوعا بلفظ: «…»» gave
// no target (no Prophetic word, no «حديث» beside the quotation), so the library was never asked. «مرفوعا» means raised to the Prophet ﷺ; it
// is a frame ONLY in this one shape: «عن <name> [رضي الله عنه/عنها/عنهما/عنهم] مرفوعا» straight before a colon (or «بلفظ:») and the quotation.
// «مرفوعا» with no colon, «موقوفا», «عن ابن عمر قوله:» and a «مرفوعا» that stands anywhere else are NOT frames.
const MARFU_NAME_WORD = '[^\\s:\uFF1A\u00AB\u00BB"\u201C\u201D.\u060C\u061B]+';
const MARFU_FRAME_END_RE = new RegExp(
  WORD_START_FRAME + tolerant('عن') + '\\s+' + MARFU_NAME_WORD + '(?:\\s+' + MARFU_NAME_WORD + '){0,6}?\\s*'
  + '(?:' + tolerant('رضي') + '\\s+' + tolerant('الله') + '\\s+(?:' + alternation(['عنه', 'عنها', 'عنهما']) + ')\\s*)?'
  + '(' + tolerant('مرفوعا') + ')\\s*(?:' + tolerant('بلفظ') + '\\s*)?[:\uFF1A]\\s*$', 'u');

// A HUMAN SPEAKER WHO IS NOT HIM. When one of these stands between the prophetic frame and
// the quotation, the words belong to that man and §٢-ج forbids touching them.
const HUMAN_CREDIT_WORDS = [
  'قال الشيخ', 'قال الإمام', 'قال ابن', 'قال النووي', 'قال الألباني', 'قال العلامة',
  'قال الحافظ', 'وقال الشيخ', 'وقال ابن', 'يقول الشيخ', 'قال الدكتور', 'قال المفتي',
  'ونقل', 'وأفتت', 'قالت اللجنة',
];
// ── [111-b4b-52] · A KINSMAN IS A SPEAKER, AND HIS WORDS ARE NOT THE PROPHET'S ﷺ ───────────────
// MEASURED at eca359e: «وكان النبي ﷺ … وقال ابنُه: «…».» — [b43] stopped «قال ابنُه» being read as the
// collector «قال ابن», and nothing was put in its place, so the son's own words were read as a matn of the
// Prophet ﷺ named earlier in the sentence and the parentheses were asked for them. A frame naming a
// kinsman is a HUMAN credit like «قال الشيخ»: he is the last speaker named, and what he says is his.
// Item 21 is untouched: a Companion's words INSIDE a quotation of the Prophet's ﷺ are that rule's, not this.
const KIN_SPEAKER_WORDS = ['ابنه', 'ابنها', 'ابنته', 'ابنتها', 'أبوه', 'أبوها', 'أمه', 'أمها',
  'جده', 'جدها', 'جدته', 'أخوه', 'أخته', 'عمه', 'عمته', 'خاله', 'خالته', 'زوجته', 'زوجها',
  'والده', 'والدته', 'مولاه', 'مولاها'];
const KIN_CREDIT_WORDS = [];
for (const verb of ['قال', 'قالت', 'يقول', 'تقول']) {
  for (const kin of KIN_SPEAKER_WORDS) KIN_CREDIT_WORDS.push(verb + ' ' + kin);
}
HUMAN_CREDIT_WORDS.push(...KIN_CREDIT_WORDS);
// ── BATCH 4 [b43] · A PHRASE IS MATCHED AS WORDS, NEVER AS LETTERS INSIDE A WORD ─────────────
// MEASURED at 92d3c7d: «قال ابنُه» read as «قال ابن» — the son of the man in the sentence became a
// human speaker, and the Prophet's ﷺ words after it went untouched as his. r13's rule for a name
// is the rule for these phrases too: at most a «و» or «ف» in front, and no letter (and no harakat
// that would carry one) straight after.
const WORD_START = '(?<![\\u0621-\\u064A])[وف]?';
const WORD_END = '(?![\\u0621-\\u0652\\u0670])';
const HUMAN_CREDIT_RE = new RegExp(WORD_START + alternation(HUMAN_CREDIT_WORDS) + WORD_END, 'gu');

// ── ORDER 54 item 2 (row 52) · A QUOTATION WHOSE STATED SPEAKER IS NOT THE PROPHET ﷺ OPENS NO TARGET ──────────
// MEASURED (preview 53, question 6): «… دخلوا على النبي صلى الله عليه وسلم فقالوا: «السام عليكم» (أحمد · لم يوقف على حكم)»: the quotation is the Jews' greeting, but the Prophet ﷺ named earlier in the sentence made it a target,
// the library carried the words (they are in the narration), and a bracket was written for them. A speech phrase of a speaker who is not him («فقالوا» · «فقال رجل» · «فقال أعرابي»), standing AFTER the last Prophetic frame
// and with NO later verb of saying before the quotation, means the quotation is that speaker's: no target. The later verb is the turn of the dialogue («… فقالوا: نعم، فقال: «…»» — the Prophet's ﷺ next words, measured
// on 819 real atoms of the Sahihayn, the Sunan and the Muwatta: dropping the turn would have lost 16 true quotations), so a quotation after a bare «فقال:» keeps its target as before.
// «فقالت» IS NOT IN THE LIST, and it was measured, not skipped: the same rule over «قالت» removes true brackets (a wife narrating: «عن ميمونة زوج النبي ﷺ قالت: «اغتسل النبي ﷺ من الجنابة …»»,
// «قالت: «كسفت الشمس في حياة رسول الله ﷺ …»»); the owner's clause «a true bracket lost means: do not build» applies to that word and only to it.
const OTHER_SPEAKER_RE = new RegExp(WORD_START + alternation(['قالوا', 'قال رجل', 'قال أعرابي']) + WORD_END, 'gu');
const SAYING_VERB_AFTER_RE = new RegExp(WORD_START + alternation(['قال', 'قالوا', 'قالت', 'يقول', 'تقول']) + WORD_END, 'u');
function otherSpeakerAfterFrame(segment, lastFrame) {
  OTHER_SPEAKER_RE.lastIndex = 0;
  let last = null;
  let found;
  while ((found = OTHER_SPEAKER_RE.exec(segment)) !== null) {
    last = found;
    if (found.index === OTHER_SPEAKER_RE.lastIndex) OTHER_SPEAKER_RE.lastIndex += 1;
  }
  if (!last || last.index <= lastFrame) return false;
  return !SAYING_VERB_AFTER_RE.test(segment.slice(last.index + last[0].length));
}

// The verb that introduces the matn, so the lead-in is replaced whole rather than left
// half-standing in front of the Companion's name.
const LEAD_VERB_WORDS = ['قال', 'وقال', 'فقال', 'يقول', 'روى', 'وروى', 'أخرج', 'وأخرج', 'عن', 'وعن', 'ففي', 'وفي'];
const LEAD_VERB_RE = new RegExp('(?:^|[\\s،؛:])(' + alternation(LEAD_VERB_WORDS) + ')(?=[\\s،؛:])', 'gu');

// «…» and “…”. A matn ezik writes is quoted; one it does not quote it is not asserting as a
// verbatim text, and §٢-ج scopes this whole contract to «كل مرفوع يُنقل بلفظه».
const QUOTE_RE = /\u00AB([^\u00AB\u00BB]{2,900})\u00BB|\u201C([^\u201C\u201D]{2,900})\u201D/gu;
// COMPREHENSIVE 3.4c. The same, plus the STRAIGHT double quote the writer actually uses: the owner's answer 3 stood as «وقال النبي ﷺ: "لا تتبع النظرة
// النظرة"» and gave no_matn (measured through the real handler: the same sentence in guillemets or curly quotes is graded). A straight quote opens and
// closes with one character, so it is paired only in a prose chunk that holds an EVEN number of them; with an odd number nothing is guessed and the
// chunk is read exactly as before. Used by findMatns alone: the question's quotation (askedText) keeps QUOTE_RE.
const MATN_QUOTE_RE = /\u00AB([^\u00AB\u00BB]{2,900})\u00BB|\u201C([^\u201C\u201D]{2,900})\u201D|"([^"\n]{2,900})"/gu;

// \u2500\u2500 AND THE FLOOR IS MEASURED ON THE BARE LETTERS, WHICH IS NOT A DETAIL \u2500\u2500\u2500\u2500
//
// MEASURED on 19 September 2026 against the owner's own trial. \u00AB\u0627\u0644\u062D\u0645\u0648 \u0627\u0644\u0645\u0648\u062A\u00BB went out with no
// takhrij at all, and the cause was this floor: the pattern used to demand 12 characters INSIDE
// the quotation marks, and that matn is 11 characters unvocalised \u2014 and 17 with its harakat. So
// the same hadith was takhrij'd or not depending on whether the model happened to vocalise it,
// which is a lottery and not a rule.
//
// AND A CHARACTER COUNT WAS THE WRONG UNIT EVEN FOLDED. \u00AB\u0627\u0644\u062D\u062C \u0639\u0631\u0641\u0629\u00BB \u2014 the matn he read as
// \u00AB(\u0627\u0644\u0628\u064A\u0647\u0642\u064A)\u00BB \u2014 is NINE bare characters, and it is a whole hadith. The unit a narration is
// measured in is WORDS: two words are a matn, one quoted word is a word being discussed. The
// character floor stays only to keep a fragment like \u00AB\u0627 \u0628\u00BB out of a library call.
//
// THIS IS NOT THE \u00A7\u0665-\u0665 ITEM of the design draft. That one is the SERVICE's difficulty in
// phrase-matching a two-word matn, and it is still open and still recorded.
const MIN_MATN_BARE_WORDS = 2;
const MIN_MATN_BARE_CHARS = 6;

/** Long enough to be a narration rather than a quoted word. Read on the bare letters. */
function longEnoughToBeAMatn(inner) {
  const bare = bareArabic(inner);
  if (bare.length < MIN_MATN_BARE_CHARS) return false;
  return bare.split(' ').filter(Boolean).length >= MIN_MATN_BARE_WORDS;
}

// ── [111-b4b-61] · A SHORT QUOTATION IS BRACKETED ONLY AS A WHOLE MATN ─────────────────────
//
// MEASURED at eca359e (production) with fixed drafts through this pass and the library twin, no
// model: «كان النبي ﷺ يوتر «كل ليلة»» left as «(مسلم)», and the atom that «proved» it is Muslim's
// chapter on dividing the nights between wives. Three words did no better: «إن الله يحب» took
// «(البخاري)» from an unrelated narration under a sentence about the weak hadith of itqān, «في
// الدنيا والآخرة» took «(مسلم)» from 2699 under a sentence about the parents, and «إلى يوم
// القيامة» took «(متفق عليه)» from the hadith of the horses under a sentence about repentance.
// `atomCarriesMatn` asks whether the atom CONTAINS the words, and a phrase this short is contained
// in narrations that are not the one the prose is quoting. None of the eleven quotations of four
// words or more measured beside them was bracketed off a narration it is not.
//
// CLAUDE'S RULING, with its floor raised as it directs («رُفِعَ الحدُّ فوقَ أطولِه»): a quotation
// under SHORT_QUOTE_WORDS words is bracketed only where the prose presents it as a hadith AND the
// atom's own quoted matn IS that quotation, whole — never an atom that merely holds it. The first
// half is `findMatns` as it stands (the Prophet ﷺ in its sentence, «حديث «…»» [b17], or the head
// matn [b25] that is put on the locked shape); this is the second half. At and above the floor
// nothing moves. It can only take a book away; the price is silence, and it is counted.
export const SHORT_QUOTE_WORDS = 4;
export function isShortQuote(matn) {
  return foldArabic(matn).split(' ').filter(Boolean).length < SHORT_QUOTE_WORDS;
}
// The atom's quoted spans — «…», “…” and "…" — folded; a short matn is proved by one that equals it
// AND that the atom gives to the Prophet ﷺ in the words just before it, or that opens a grader's
// entry. MEASURED on the twin: the one span in Ibn Abī Shayba that is exactly «الطهور شطر الإيمان»
// is ʿAlī's own saying («حدثنا علي أن «الطهور شطر الإيمان»»), and without this rule it replaced a
// true «(مسلم)» with that book.
const ATOM_QUOTE_RE = /\u00AB([^\u00AB\u00BB]+)\u00BB|\u201C([^\u201C\u201D]+)\u201D|"([^"]+)"/gu;
const ATOM_MARFU_WINDOW = 80;
// ORDER 50 item 5: the end of a CLAUSE inside a quoted matn — a comma or a semicolon (Arabic or Latin). A full stop and a colon end a sentence, not a clause.
const ATOM_CLAUSE_END_RE = /[\u060C,\u061B;]/u;
const ATOM_MARFU_RE = /(?:^| )(?:رسول الله|النبي|صلي الله عليه وسلم)(?= |$)|\uFDFA/u;
export function atomMatnIs(atomText, matn, firstClauseCounts = false) {
  const needle = foldArabic(matn);
  // R3 (brain-night 2026-09-24) — THE WINDOW IS MEASURED ON THE LETTERS, NOT THE VOWELS. The
  // eighty characters before a quotation were sliced off the atom as printed, and a fully vocalised
  // Ṣaḥīḥ spends half of them on tashkīl: in البخاري 1986 the frame before «أَصُمْتِ أَمْسِ» is 106
  // characters vocalised and 64 bare, so البخاري «did not present it as the Prophet's ﷺ» and the
  // bracket fell to النسائي (H04-b, reproduced on the twin). The diacritics come off the atom
  // first; the quotation marks, the folded comparison and the window's width are as they were.
  const atom = String(atomText || '').replace(DIACRITICS_RE, '');
  if (!needle) return false;
  ATOM_QUOTE_RE.lastIndex = 0;
  let q;
  while ((q = ATOM_QUOTE_RE.exec(atom)) !== null) {
    const span = q[1] !== undefined ? q[1] : q[2] !== undefined ? q[2] : q[3];
    // ORDER 50 item 5 (the owner's decision 13). MEASURED through the real pass and the local twin on «من أخرج حديث «إنما الأعمال بالنيات»؟ وهل هو متفق عليه؟» (the 3 Oct preview, answer 6): the asked text is three words,
    // so a book proves it only by a quotation that IS it — and صحيح البخاري quotes «إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى» whole, of which the asked text is the first CLAUSE. The head named مسلم alone (whose
    // wording «بالنية» came in as the variant). A quotation whose FIRST CLAUSE, up to a comma or a semicolon, is the asked text is that matn: the clause is a whole clause, never a run of words that happens to sit
    // inside a longer sentence (the measured false positives of [111-b4b-61] — «إن الله يحب», «كل ليلة», «إلى يوم القيامة» — are not first clauses, and still do not count).
    // ...and ONLY for a text the writer quoted whole («…», a card, the question's own quotation): a clause read out of unquoted prose is cut at a comma by the pass itself («قصوا الشوارب، ووفروا اللحى …»),
    // and the first clause of the book's quotation is then the pass's own cut, not the writer's quotation (measured: it gave a bracket to half a matn). The default is the strict reading, as it was.
    if (foldArabic(span) !== needle && !(firstClauseCounts && foldArabic(String(span).split(ATOM_CLAUSE_END_RE)[0]) === needle)) continue;
    const before = atom.slice(Math.max(0, q.index - ATOM_MARFU_WINDOW), q.index);
    // ...or a grader's entry: its number, then its matn («3913 - «…» . (صحيح)»، «36 - " … ". ضعيف»).
    if (ATOM_MARFU_RE.test(foldArabic(before)) || /(?:^|\s)\d+\s*-?\s*$/u.test(before)) return true;
  }
  return false;
}

/** A sentence boundary, so a frame from the PREVIOUS sentence cannot claim this quotation. */
const BOUNDARY_RE = /[.!؟\n]/gu;

function lastIndexOfPattern(haystack, re) {
  re.lastIndex = 0;
  let at = -1;
  let match;
  while ((match = re.exec(haystack)) !== null) {
    at = match.index;
    if (match.index === re.lastIndex) re.lastIndex += 1;
  }
  return at;
}

function firstMatchOfPattern(haystack, re) {
  re.lastIndex = 0;
  return re.exec(haystack);
}

// ── CC34 T1 · THE COMPANION'S OPENER TAKES A LEAD-IN THAT OPENS ITS CLAUSE, OR IS NOT WRITTEN ─────────────────────────────────────────
// MEASURED on 55b1adc4 (CC34-evidence/T0-MEASURE-55b1adc4.txt, the two shapes in T0a-X3-SHAPES-55b1adc4.txt): the lead-in this pass replaces
// begins at the verb or the frame straight before the matn; a word of the writer's that GOVERNS that lead-in (a particle before its verb, a
// preposition welded to the noun of saying) stands before it and stays, and after the write it governs the Companion's opener: a broken sentence.
// THE RULE, with no list of governing words: the lead-in OPENS ITS CLAUSE where nothing but whitespace stands between the clause's start -- the
// last full stop, question mark, exclamation mark, line break, comma, semicolon or colon before it (the Arabic and the Latin form of each), or the
// start of the text -- and the lead-in. Anything else that stands there, a word or a mark, means the lead-in is not the clause's opening.
const CLAUSE_START_RE = /[.!\u061F?\n\u060C,\u061B;:\uFF1A]/gu;
/** Does the lead-in that begins at `leadAt` open its clause? (CC34 T1) */
export function leadOpensItsClause(text, leadAt) {
  const before = String(text == null ? '' : text).slice(0, Math.max(0, Number(leadAt) || 0));
  return before.slice(lastIndexOfPattern(before, CLAUSE_START_RE) + 1).trim() === '';
}

// ── BATCH 4 [b25] · THE MATN AT THE HEAD OF THE ANSWER ───────────────────────────────────────
// MEASURED at 92d3c7d: an answer that opens on «الطهور شطر الإيمان». — the quotation alone on the
// first line, no «قال ﷺ» in front of it — gave ZERO targets and left with no parentheses, while the
// same matn behind «قال رسول الله صلى الله عليه وسلم:» gave «(مسلم)». The owner's
// contract: a matn opening the answer is framed on the locked shape with what the atom proves, and
// no speaker and no narrator is invented. So it becomes a target with its lead-in at its own opening
// mark: the Companion opener stands in front of it only where two books agree on him (the pass's own
// rule), the parentheses only what the library proved, and a failed search writes nothing.
// NARROW ON PURPOSE: the first thing in the answer, the whole of its line (an end mark at most after
// it), and holding no āyah and no known dhikr, nor any run of one — those carry their own proven
// attributions, and a verse quoted inside some hadith's atom is not that hadith.
const HEAD_LINE_REST_RE = /^[\s.!؟،]*?(?:\n|$)/u;
function opensTheAnswer(value, start, end, inner) {
  if (value.slice(0, start).trim()) return false;
  if (!HEAD_LINE_REST_RE.test(value.slice(end))) return false;
  return !classifyFrozenPhrase(inner) && !containsFrozenRun(inner);
}

/**
 * The spans of `text` that are prose — every card block stepped over whole.
 * @returns {Array<{start:number, end:number}>}
 */
export function proseSpans(text) {
  const value = String(text == null ? '' : text);
  const spans = [];
  let cursor = 0;
  CARD_BLOCK_RE.lastIndex = 0;
  let match;
  while ((match = CARD_BLOCK_RE.exec(value)) !== null) {
    if (match.index > cursor) spans.push({ start: cursor, end: match.index });
    cursor = match.index + match[0].length;
  }
  if (cursor < value.length) spans.push({ start: cursor, end: value.length });
  return spans;
}

/**
 * Every quoted marfū‘ matn in the PROSE of an answer, in the order it appears.
 *
 * `leadStart` is where the lead-in that introduces the matn begins — «قال النبي ﷺ:» and the
 * like. It is offered so the composer can replace the lead-in when it has a Companion to put
 * in its place; with no Companion the lead-in must STAY, because deleting it would take the
 * ascription to the Prophet ﷺ away with it.
 *
 * @returns {Array<{matn:string, start:number, end:number, leadStart:number, quoted:string}>}
 */
// ── FIX 48 item 5 · A PROPHETIC SAYING WRITTEN WITH NO QUOTATION MARKS ────────────────────────────────────────────────────
// MEASURED (the 2 Oct preview, answers 3 and 5, and the measure report م٣): the Kuwaiti Encyclopedia writes «لِقَوْل النَّبِيِّ ﷺ: لاَ صَلاَةَ لِمَنْ لَمْ يَقْرَأْ…» with
// no marks, the writer copies it so, and this pass reads only what stands between marks, so the saying left with no parentheses. Read here, when the caller asks
// (options.unquoted — the pass, the unit check and the stream's hold; never the question's own text): a Prophetic frame, then a colon, then the saying, which is cut
// at the NEAREST of: the next Prophetic frame, the first «،» or «؛», the end of the sentence. It becomes a target only through the same gates as a quoted matn,
// and the library must carry its very words (atomCarriesMatn) or nothing is written. NEVER read inside a stored fatwa's own text («## نص الفتوى» … to the
// mufti's line): that is carried letter for letter and nothing here may touch it.
// FOLLOWUP 49 item 5 (the owner's decision 4), TWO WIDENINGS, each measured alone and then together (see the report): (a) the Prophetic frame may stand some words before its colon («قال النبي ﷺ حين سئل عن أفضل
// الصيام بعد رمضان: شهر الله المحرم.»); the first UNQUOTED_FILLER_PLAIN words are read as 48 read them, and the words after those are read only if none of them is a verb of speech or of report, a connector, a
// bracket or a digit (the measured false targets: «… لما صام عاشوراء وأمر بصيامه قال الصحابة: يا رسول الله …» and «ﷺ أطلقها والقرآن أطلقها وعاشروهن بالمعروف [النساء: 19]»); (b) a frame with no Prophetic word:
// «لحديث:» and «من حديث <صحابي>:» (with «كما في الصحيح» before it, which is the answer's own sentence and is never replaced). Both must still pass the library's own words (atomCarriesMatn) and the cut of 48.
const UNQUOTED_FILLER_PLAIN = 2;
const UNQUOTED_FILLER_MAX = 7;
const UNQUOTED_ATTR_FRAMES = true;
const UNQUOTED_FILLER = '(?:\\s+[^\\s:\\uFF1A\\u00AB\\u00BB"\\u201C\\u201D.\\u060C\\u061B\\u061F!]+){0,' + UNQUOTED_FILLER_MAX + '}';
const ATTR_NAME = '(?<nm>' + MARFU_NAME_WORD + '(?:\\s+' + MARFU_NAME_WORD + '){0,3}?)';
const ATTR_PRAYER = '(?:\\s*' + tolerant('رضي') + '\\s+' + tolerant('الله') + '\\s+' + alternation(['عنه', 'عنها', 'عنهما', 'عنهم']) + ')?';
const UNQUOTED_ATTR_FRAME = WORD_START_FRAME + '(?:' + tolerant('لحديث') + '|' + tolerant('من') + '\\s+' + tolerant('حديث') + '\\s+' + ATTR_NAME + ATTR_PRAYER + ')' + DIACRITIC_CLASS + '*\\s*[:\\uFF1A]\\s*';
const UNQUOTED_FRAME_RE = new RegExp('(?:(?<pf>' + alternation(PROPHET_WORDS) + '|\uFDFA)' + DIACRITIC_CLASS + '*(?<fill>' + UNQUOTED_FILLER + ')\\s*[:\\uFF1A]\\s*'
  + (UNQUOTED_ATTR_FRAMES ? '|(?<attr>' + UNQUOTED_ATTR_FRAME + ')' : '') + ')', 'gu');
// words a filler or a name may not hold when it is longer than 48 allowed: a verb of speech or of report (somebody else speaks), a connector, a bracket, a digit
const FILLER_UNSAFE_RE = new RegExp('(?:^|\\s)[وف]?(?:' + alternation(['قال', 'قالت', 'قالوا', 'يقول', 'يقولون', 'ذكر', 'روى', 'رواه', 'نقل', 'أخرج', 'أخرجه', 'أن', 'أنه', 'أنها', 'إن', 'إنه']) + ')(?=\\s|$)|[\\[\\]()\\d\\u0660-\\u0669]', 'u');
const fillerIsSafe = (fill) => {
  const words = String(fill || '').trim().split(/\s+/u).filter(Boolean);
  if (words.length <= UNQUOTED_FILLER_PLAIN) return true;
  return !FILLER_UNSAFE_RE.test(fill) && !firstMatchOfPattern(fill, HUMAN_CREDIT_RE);
};
const SAYING_CUT_RE = /[\u060C\u061B,;.!\u061F?\n]/u;
const QUOTE_OPEN_RE = /^[\u00AB\u201C"]/u;
// the verb of the NEXT saying, left hanging at the end of a saying cut at the next frame («… الكتاب وقوله»)
const TRAILING_LEAD_RE = new RegExp('(?:^|\\s)[وف]?(?:' + alternation(['قوله', 'قول', 'قال', 'يقول', 'روى']) + ')\\s*$', 'u');
const STORED_HEAD_RE = new RegExp('^[ \\t]*(?:#{1,6}[ \\t]*)?(?:\\[[^\\]\\n]{1,20}\\][ \\t]*)?(?:\\*\\*)?' + tolerant('نص الفتوى') + '[^\\n]*$', 'gmu');
const STORED_END_RE = new RegExp('^[ \\t]*(?:' + alternation(['المفتي']) + '\\s*[:：]|' + tolerant('اقرأ الفتوى كاملة') + ')[^\\n]*$|^#{1,6}[ \\t]|^[ \\t]*\\[(?:بطاقة|source)', 'mu');

/** The ranges of a stored fatwa's own text in the answer: its heading to the mufti's line (or the next heading, or the end). */
export function storedFatwaRanges(text) {
  const value = String(text == null ? '' : text);
  const out = [];
  STORED_HEAD_RE.lastIndex = 0;
  let head;
  while ((head = STORED_HEAD_RE.exec(value)) !== null) {
    const from = head.index;
    const bodyStart = head.index + head[0].length;
    const tailMatch = STORED_END_RE.exec(value.slice(bodyStart));
    let to = value.length;
    if (tailMatch) to = bodyStart + (/^[ \t]*(?:#|\[)/u.test(tailMatch[0]) ? tailMatch.index : tailMatch.index + tailMatch[0].length);
    out.push({ start: from, end: to });
    STORED_HEAD_RE.lastIndex = Math.max(to, bodyStart);
  }
  return out;
}

function unquotedMatns(value, span, chunk, quotedRanges) {
  const found = [];
  const stored = storedFatwaRanges(chunk);
  UNQUOTED_FRAME_RE.lastIndex = 0;
  let frame;
  while ((frame = UNQUOTED_FRAME_RE.exec(chunk)) !== null) {
    if (frame.index === UNQUOTED_FRAME_RE.lastIndex) UNQUOTED_FRAME_RE.lastIndex += 1;
    if (stored.some((r) => frame.index >= r.start && frame.index < r.end)) continue;
    if (quotedRanges.some((r) => frame.index >= r[0] && frame.index < r[1])) continue;
    const isAttr = frame.groups && frame.groups.attr !== undefined;
    // FOLLOWUP 49 item 5: a long filler, or a name, that holds somebody else's speech is no frame
    if (isAttr ? FILLER_UNSAFE_RE.test(frame.groups.nm || '') : !fillerIsSafe(frame.groups.fill)) continue;
    const sayAt = frame.index + frame[0].length;
    const rest = chunk.slice(sayAt);
    if (!rest.trim() || QUOTE_OPEN_RE.test(rest)) continue;
    // the nearest of: the next Prophetic frame, the first «،» «؛» or full stop
    const cuts = [];
    const nextFrame = firstMatchOfPattern(rest, PROPHET_FRAME_RE);
    if (nextFrame) cuts.push(nextFrame.index);
    const mark = rest.search(SAYING_CUT_RE);
    if (mark >= 0) cuts.push(mark);
    let raw = rest.slice(0, cuts.length ? Math.min(...cuts) : rest.length);
    raw = raw.replace(TRAILING_LEAD_RE, '');
    const inner = raw.trim();
    if (!inner || !longEnoughToBeAMatn(inner)) continue;
    const frozenWhole = classifyFrozenPhrase(inner);
    if (frozenWhole && frozenWhole.kind === 'quran') continue;
    const lead = raw.length - raw.trimStart().length;
    const start = span.start + sayAt + lead;
    // the lead-in begins at the verb straight in front of the frame, as for a quoted matn
    const before = chunk.slice(0, frame.index);
    const boundary = lastIndexOfPattern(before, BOUNDARY_RE);
    const segment = chunk.slice(boundary + 1, sayAt);
    const segmentAt = span.start + boundary + 1;
    const lastFrame = frame.index - (boundary + 1);
    let leadStart = segmentAt + lastFrame;
    LEAD_VERB_RE.lastIndex = 0;
    let verb;
    while (!isAttr && (verb = LEAD_VERB_RE.exec(segment)) !== null) {
      const verbAt = verb.index + verb[0].indexOf(verb[1]);
      if (verbAt <= lastFrame) leadStart = segmentAt + verbAt;
      if (verb.index === LEAD_VERB_RE.lastIndex) LEAD_VERB_RE.lastIndex += 1;
    }
    // «لحديث:» and «من حديث X:» — the words before the frame are the answer's own sentence, and its lead-in is never replaced (as for «حديث «…»» [b17])
    if (isAttr) leadStart = start;
    found.push({ matn: inner, quoted: inner, start, end: start + inner.length, leadStart, kind: 'prose', unquoted: true });
  }
  return found;
}

export function findMatns(text, options = {}) {
  const value = String(text == null ? '' : text);
  const out = [];
  for (const span of proseSpans(value)) {
    const chunk = value.slice(span.start, span.end);
    const quotedRanges = [];
    const quoteRe = (chunk.match(/"/g) || []).length % 2 === 0 ? MATN_QUOTE_RE : QUOTE_RE;
    quoteRe.lastIndex = 0;
    let match;
    while ((match = quoteRe.exec(chunk)) !== null) {
      quotedRanges.push([match.index, match.index + match[0].length]);
      const inner = match[1] !== undefined ? match[1] : (match[2] !== undefined ? match[2] : match[3]);
      // The floor, on the bare letters — see longEnoughToBeAMatn.
      if (!longEnoughToBeAMatn(inner)) continue;
      // [111-b4b-50] — A QUOTATION THAT IS WHOLLY QUR'AN IS NO HADITH, WHATEVER STANDS BEFORE IT. MEASURED at
      // eca359e: «وقد أمر النبي ﷺ بالزكاة، قال الله تعالى: «وأقيموا الصلاة وآتوا الزكاة».» left as «(متفق
      // عليه)», and three more āyāt the same way, because the Prophet ﷺ named earlier in the sentence
      // made the verse a target. An āyah carries its own attribution and is frozen: never bracketed.
      const frozenWhole = classifyFrozenPhrase(inner);
      if (frozenWhole && frozenWhole.kind === 'quran') continue;
      const at = span.start + match.index;
      // The sentence this quotation stands in, and nothing before it.
      const before = chunk.slice(0, match.index);
      const boundary = lastIndexOfPattern(before, BOUNDARY_RE);
      const segment = before.slice(boundary + 1);
      const segmentAt = span.start + boundary + 1;

      // AND HE MUST BE THE LAST SPEAKER NAMED. A quotation introduced by «وقال ابن باز» in a
      // sentence that also mentions the Prophet ﷺ is that man's sentence, not a matn.
      // BATCH 4 [b17] — «حديث «…»» IS A MATN'S OWN FRAME. MEASURED at 2aaf987 and 92d3c7d (EZIK-CX-M111
      // row 17): «حديث «اطلبوا العلم ولو بالصين».»، «حديث «إنما الأعمال بالنيات».» and «حديث «من حسن
      // إسلام المرء…».» gave ZERO targets and left with no parentheses, while the same matns after
      // «قال رسول الله ﷺ:» gave one each. The owner's contract: «حديث «…»» is the form of a matn. The
      // word counts only where it stands IMMEDIATELY before the quotation («حديث»، «الحديث»،
      // «بحديث»، «لحديث»، «وحديث»، a colon allowed) — a «حديث» anywhere earlier in the sentence is a
      // word about a hadith, and a speaker named after it is still the last speaker named.
      // Its lead-in is never replaced: the words before «حديث» are the answer's own sentence
      // («واستدلوا بحديث «…»»), and replacing them would break it.
      const hadithFrame = HADITH_WORD_FRAME_END_RE.exec(segment);
      let lastFrame = hadithFrame ? segment.length - 1 : lastIndexOfPattern(segment, PROPHET_FRAME_RE);
      // FIX 48 item 4: «عن X مرفوعا:» straight before the quotation is the last frame named, whatever stood earlier in the sentence.
      const marfuFrame = hadithFrame ? null : MARFU_FRAME_END_RE.exec(segment);
      if (marfuFrame) lastFrame = Math.max(lastFrame, marfuFrame.index + marfuFrame[0].lastIndexOf(marfuFrame[1]));
      if (lastFrame < 0) {
        // BATCH 4 [b25] — the quotation that OPENS the answer, standing alone on its line.
        if (opensTheAnswer(value, at, at + match[0].length, inner)) {
          out.push({
            matn: inner.trim(), quoted: match[0], start: at, end: at + match[0].length, leadStart: at,
            kind: 'prose', head: true,
          });
        }
        continue;
      }
      const lastHuman = lastIndexOfPattern(segment, HUMAN_CREDIT_RE);
      if (lastHuman > lastFrame) continue;
      if (otherSpeakerAfterFrame(segment, lastFrame)) continue;

      // The lead-in starts at the verb IMMEDIATELY in front of the frame — the LAST one at or
      // before it, never the first. MEASURED: taking the first swallowed a whole earlier
      // hadith when two stood in one sentence, and shipped the two spliced together.
      // Anything before that point is the answer's own prose and is untouched.
      let leadStart = hadithFrame ? at : segmentAt + lastFrame;
      LEAD_VERB_RE.lastIndex = 0;
      let verb;
      while (!hadithFrame && (verb = LEAD_VERB_RE.exec(segment)) !== null) {
        const verbAt = verb.index + verb[0].indexOf(verb[1]);
        if (verbAt <= lastFrame) leadStart = segmentAt + verbAt;
        if (verb.index === LEAD_VERB_RE.lastIndex) LEAD_VERB_RE.lastIndex += 1;
      }
      out.push({
        matn: inner.trim(), quoted: match[0], start: at, end: at + match[0].length, leadStart,
        kind: 'prose',
      });
    }
    if (options.unquoted === true) out.push(...unquotedMatns(value, span, chunk, quotedRanges));
  }
  return options.unquoted === true ? out.sort((a, b) => a.start - b.start) : out;
}

// ── THE HADITH CARD IS DISSOLVED INTO PROSE, AND IT IS THE ONLY ONE THAT IS ─
//
// THE OWNER'S OWN WORDS, د-٨, and they are not the ruling this file was first built on:
//
//   «حديثٌ يُكتَبُ كاملًا وسطَ الكلامِ لا بطاقة، وفي طرفِه … والبطاقاتُ الباقيةُ مثلَ ما هي.»
//
// The first revision read §٢-ج's «الحديث نثرا في المتن لا في بطاقة» as «takhrij the prose and step
// over the cards», and shipped exactly what the owner then measured with his finger: «إنما الأعمال
// بالنيات» and «الزمها فإن الجنة عند رجلها» both sat inside a `<hadith>` card and went out with no
// takhrij at all. The ruling is the other one: the CARD GOES and the hadith becomes prose in its
// own place, carrying its takhrij.
//
// AND EVERY OTHER CARD IS UNTOUCHED, WHICH IS HALF THE RULING. `<verse>` keeps its buttons — احفظ
// الآية، استمع للتلاوة — and `<source>` keeps its provenance. `proseSpans` above still steps over
// all of them whole; this function names the one exception and nothing more.
//
// ── IT IS A RENDERING AND NOT AN INVENTION (§١'S UNBREAKABLE CONSTRAINT) ────
// Not one letter is added to the matn and not one is taken out of it. The card's OWN attributes —
// `narrator` and `ruling` — are dropped rather than printed, because they are what the model
// remembered and the parentheses are what the library proved. That is the same rule the prose path
// already obeys, applied to a field instead of a sentence.
const HADITH_CARD_RE = /<hadith\b([^>]*)>([\s\S]*?)<\/hadith\s*>/giu;
const GUILLEMETS_RE = /^«([\s\S]*)»$/u;

/**
 * Every `<hadith>` card in an answer, as a takhrij target in the card's own offsets.
 *
 * `matn` is the card's body with nothing added and nothing removed; a body the model already
 * wrapped in «…» is not wrapped twice.
 *
 * @returns {Array<{matn:string, quoted:string, start:number, end:number, leadStart:number,
 *                  kind:'card', attrs:string}>}
 */
export function hadithCards(text) {
  const value = String(text == null ? '' : text);
  const out = [];
  HADITH_CARD_RE.lastIndex = 0;
  let match;
  while ((match = HADITH_CARD_RE.exec(value)) !== null) {
    const body = String(match[2]).trim();
    const inner = GUILLEMETS_RE.exec(body);
    const matn = (inner ? inner[1] : body).trim();
    if (!longEnoughToBeAMatn(matn)) continue;
    out.push({
      matn,
      quoted: match[0],
      start: match.index,
      end: match.index + match[0].length,
      // A card has no lead-in to replace: it IS the whole block, so the Companion's opener
      // stands where the card stood and takes nothing else with it.
      leadStart: match.index,
      kind: 'card',
      attrs: String(match[1] || ''),
    });
  }
  return out;
}

// ── AND ONE MATN MAY NOT REACH THE READER TWICE (§٢ OF THE SILENCE ORDER) ──
//
// WHAT THE OWNER SAW, on his own preview, with his own finger:
//
//     …فقال له: «الزمها، فإن الجنة عند رجليها» (لا يثبت مرفوعا).
//     «الزمها، فإن الجنة عند رجليها» (لا يثبت مرفوعا)
//
// HIS RULE WAS «قِسْها ولا تفترضْها», and the measurement is in `_probe\side50\08-before-silence`:
// the model wrote the narration in its sentence AND repeated it in a `<hadith>` card underneath,
// which is a shape lib/system-prompt.js positively asks for. While the card stayed a card the
// duplication was a card under a sentence; dissolving it into prose made it a naked second copy
// of the same line — so the defect is ours and it is closed here.
//
// THE SURVIVOR IS THE ONE IN THE SENTENCE, in his words: «ويكونُ الذي في سياقِ الجملةِ هو
// الباقي». The card is dropped whole, its offsets are recorded, and no prose is ever deleted.
/** The two matns are the same narration, compared on folded letters in either direction. */
function sameMatn(a, b) {
  const one = foldArabic(a);
  const two = foldArabic(b);
  if (!one || !two) return false;
  return one === two || one.includes(two) || two.includes(one);
}

/**
 * Every matn this pass may rewrite, in the order the reader meets it: the quoted marfū‘ matns of
 * the PROSE, and the `<hadith>` cards that become prose.
 *
 * A card whose narration the prose already carries is NOT among them: it is returned separately
 * so the caller can drop the block it stands in.
 *
 * @returns {{targets:Array<object>, duplicates:Array<object>}}
 */
export function findTargets(text, options = {}) {
  const prose = findMatns(text, options);
  const targets = [...prose];
  const duplicates = [];
  for (const card of hadithCards(text)) {
    if (prose.some((one) => sameMatn(one.matn, card.matn))) duplicates.push(card);
    else targets.push(card);
  }
  targets.sort((a, b) => a.start - b.start);
  duplicates.sort((a, b) => a.start - b.start);
  return { targets, duplicates };
}

// ── AND THE PARENTHESES MAY NOT CUT A SENTENCE IN HALF (§٣) ─────────────────
//
// MEASURED ON THE OWNER'S SCREEN, 19 September 2026:
//
//   «…لكن هذا لا يعني أن اللفظ المشهور «اختلاف أمتي رحمة» (لا يثبت مرفوعا) حديث عن النبي…»
//
// The matn there is a مضاف إليه inside a sentence that keeps going, so the parentheses landed
// between a subject and its predicate and the sentence stopped being readable. His rule: «التخريج
// زيادة بيان لا نقص فهم. جوابٌ لا يُقرَأ أسوأ من جوابٍ بلا تخريج.»
//
// THE THREE CASES, IN THIS ORDER:
//   1. a stop already follows the closing mark      -> attach there, the clause is closed
//   2. the quotation is مقول القول — a colon or a verb of saying stands right in front of it —
//      so the quoted utterance is itself complete   -> attach there
//   3. anything else                                -> defer to the sentence's own first full
//      stop; and if there is none before the next matn, attach NOTHING AT ALL
//
// Case 3's floor is the owner's §٣/٢ in as many words: «فإن تعذّرَ موضعٌ سليمٌ ⟸ لا تحقنْ شيئًا
// ألبتّة. متنٌ بلا تخريجٍ أهونُ من جملةٍ مكسورة.»

/** A full stop: where a deferred parenthetical may be attached. */
const FULL_STOP_RE = /[.!؟\n]/u;
/** What may follow the closing mark for the parentheses to attach to it directly. */
const CLOSED_CLAUSE_RE = /^\s*(?:[.!؟\n،؛:)\]»”]|$)/u;
/** The colon of a quotation, and the verbs that introduce one. */
const SAYING_LEAD_RE = new RegExp(
  '(?:[:：]|' + alternation(['قال', 'وقال', 'فقال', 'يقول', 'ويقول', 'نصه', 'ولفظه', 'بلفظ'])
  + ')\\s*$', 'u',
);

/**
 * Where the parentheses of one matn may stand, or -1 when nowhere safe.
 *
 * @param {string} text     the answer
 * @param {{start:number,end:number}} target  the matn's quotation, in `text`'s offsets
 * @param {number} ceiling  the offset the next matn starts at, or -1 when this is the last one.
 *                          A deferred parenthetical may never cross it: it would land against
 *                          somebody else's matn.
 * @returns {{at:number, deferred:boolean}|null}
 */
// ITEM B-2 (c) (brain35, 2026-11-06; DIAG 35.4): THE PARENTHESES STAND OUTSIDE THE QUOTATION THEY BELONG TO. Measured on
// the delivered answers: «فقال لها: «أتُؤدّين زكاة هذا؟» (النسائي · لم يوقف على حكم) قالت: لا» (Q05), «من لبس ثوب شهرة في
// الدنيا» (النسائي · …)، ألبسه الله ثوب مذلة» (Q36), the du'a of Q35 -- the matched matn was one clause of a running
// quotation and the parentheses landed mid-dialogue. When the matn's own span sits INSIDE a wider quotation, the
// parentheses go after that quotation's closing mark; the ceiling (the next matn's lead-in) still fences them.
const QUOTED_RUN_SCAN_RE = /[«"“]([^«»"“”]*)[»"”]/gu;
/** The wider quotation that contains this matn, or null. */
function enclosingQuotation(value, target) {
  QUOTED_RUN_SCAN_RE.lastIndex = 0;
  let m;
  while ((m = QUOTED_RUN_SCAN_RE.exec(value)) !== null) {
    const start = m.index;
    const end = m.index + m[0].length;
    if (start <= target.start && end >= target.end && end > target.end) return { start, end };
  }
  return null;
}
// AND A DEFERRED PAIR DOES NOT CROSS A NEW CLAIM. «وهو مذهب الحنفية (ابن خزيمة · صحيح)» (Q00): the deferral ran past a
// clause that states something else and the parentheses landed on it. A clause boundary followed by «وهو / وهذا / وهي /
// وذلك / وعليه» opens a new claim: the parentheses stop at that boundary.
const NEW_CLAIM_AFTER_RE = /[،؛]\s*(?:وهو|وهذا|وهي|وذلك|وعليه)\s/u;
// CC40 H3 (2026-12-26): THE BRACKETS STAND AT THE END OF THE HADITH. MEASURED (LIVE27 messages 9 and 10, three lines; order CC40's hprobe on the merge
// commit): the hadith went on after its first quoted span -- in a second span behind a verb of saying, or unquoted as a dialogue -- and the brackets stood
// after the first span, since every rule above reads the SENTENCE and none reads the hadith. What ends a hadith is its own text: a ladder book whose atom
// carried the matn carries what follows it. `next` is those following words, folded (absorbAnswer keeps them, the longest of the confirmed atoms'). The
// reply's words after the span are walked beside them, in order: a word of the book's next HADITH_RUN_GAP + 1 is kept, any other is the reply's own, and
// HADITH_RUN_MISS + 1 of those in a row end the walk; so does the line's end, and `fence` (the next matn's lead-in). The brackets may stand after a kept
// word -- past the mark that closes its quotation -- where a clause ends there, the kept words being two at least and twice the reply's own between them.
// The furthest such place is the end of the hadith as the reply tells it; none: null, and the rules above place the brackets as before. No word is read
// by a list: the measure is the book's text against the reply's.
export const HADITH_RUN_GAP = 3;
export const HADITH_RUN_MISS = 2;
export const HADITH_NEXT_WORDS = 80;
const RUN_WORD_RE = /[\p{L}\p{M}\p{N}]+/gu;
const RUN_CLOSERS = '\u00BB\u201D"';
const RUN_DASH_RE = /^\s*[\u2014\u2013]/u;
/** CC40 H3: the folded words a book's atom carries after `matn` (at most HADITH_NEXT_WORDS), or [] where the atom does not carry it letter for letter. */
export function hadithNextWords(atomText, matn) {
  const hay = foldArabic(atomText); const needle = foldArabic(matn);
  if (!hay || !needle) return [];
  const at = hay.indexOf(needle);
  if (at < 0) return [];
  return hay.slice(at + needle.length).split(' ').filter(Boolean).slice(0, HADITH_NEXT_WORDS);
}
// CC45 T2 (2026-12-27): A STOP INSIDE THE QUOTATION MARKS IS PART OF THE QUOTATION. MEASURED (CC44 D2, the twin; LIVE33 Q5): where the writer put a question
// mark or a full stop before the closing mark, the walk stopped at that stop -- a place the slot accepts -- and the brackets landed INSIDE the quotation, before
// its stop and its closing mark (three of the four forms; the fourth, with no stop inside, stood after the mark). With `pastStop` (the caller's word) a stop that
// a closing mark follows AT ONCE is stepped over with the mark, and the brackets stand after it. Not asked: the walk of before, byte for byte.
const stopsInside = (value, at) => { let k = at; while (k < value.length && value[k] !== '\n' && FULL_STOP_RE.test(value[k])) k += 1; return k > at && RUN_CLOSERS.includes(value[k] || ' ') ? k - at : 0; };
/** CC40 H3: where the hadith ends in `text` after `target`, by the book's own following words -- { at, deferred: true, goesOn: true } -- or null. */
export function hadithEndAfter(text, target, next, fence = -1, { pastStop = false } = {}) {
  const value = String(text == null ? '' : text);
  const words = Array.isArray(next) ? next : [];
  if (!words.length || !target || !(target.end >= 0)) return null;
  const lineEnd = value.indexOf('\n', target.end);
  const limit = Math.min(lineEnd < 0 ? value.length : lineEnd, fence >= 0 ? fence : value.length);
  RUN_WORD_RE.lastIndex = target.end;
  let k = 0; let miss = 0; let kept = 0; let own = 0; let end = -1; let m;
  while ((m = RUN_WORD_RE.exec(value)) !== null && m.index + m[0].length <= limit) {
    const w = foldArabic(m[0]);
    if (!w) continue;
    let hit = -1;
    for (let j = k; j < Math.min(words.length, k + 1 + HADITH_RUN_GAP); j += 1) if (words[j] === w) { hit = j; break; }
    if (hit < 0) { miss += 1; own += 1; if (miss > HADITH_RUN_MISS) break; continue; }
    k = hit + 1; miss = 0; kept += 1;
    let at = m.index + m[0].length;
    const inside = pastStop === true ? stopsInside(value, at) : 0; at += inside; // (CC45 T2)
    while (at < value.length && RUN_CLOSERS.includes(value[at])) at += 1;
    const rest = value.slice(at);
    if (kept >= 2 && kept >= 2 * own && at <= limit && (inside > 0 || CLOSED_CLAUSE_RE.test(rest) || RUN_DASH_RE.test(rest))) end = at;
  }
  return end > target.end ? { at: end, deferred: true, goesOn: true } : null;
}
export function parentheticalSlot(text, target, ceiling = -1) {
  const value = String(text == null ? '' : text);
  const enclosing = enclosingQuotation(value, target);
  if (enclosing) {
    const at = enclosing.end;
    if (ceiling < 0 || at <= ceiling) return { at, deferred: true };
  }
  const after = value.slice(target.end);
  const newClaim = NEW_CLAIM_AFTER_RE.exec(after);
  if (newClaim && !CLOSED_CLAUSE_RE.test(after)) {
    const at = target.end + newClaim.index;
    if (ceiling < 0 || at <= ceiling) return { at, deferred: true };
  }
  if (CLOSED_CLAUSE_RE.test(after)) return { at: target.end, deferred: false };
  const before = value.slice(0, target.start).replace(/\s+$/u, '');
  if (SAYING_LEAD_RE.test(before)) return { at: target.end, deferred: false };
  const stop = after.search(FULL_STOP_RE);
  if (stop < 0) return null;
  const at = target.end + stop;
  if (ceiling >= 0 && at > ceiling) return null;
  return { at, deferred: true };
}

// ── AND OUR PARENTHESES MAY NOT CONTRADICT A NAME THE PROSE ALREADY WROTE ─
//
// MEASURED ON THE OWNER’S OWN PREVIEW, 19 September 2026, and it is §٢ of his final order:
//
//     «وإياكم ومحدثات الأمور؛ فإن كل محدثة بدعة، وكل بدعة ضلالة» (ابن حبان · لم يوقف على حكم)
//     أخرجه أبو داود.
//
// Two adjacent lines ascribing ONE matn to two different books — ours out of the library, the
// model’s out of its own prose — and a reader cannot tell which of them to believe.
//
// AND NEITHER SIDE IS PREFERRED OVER THE OTHER, which is the half of the ruling that decides the
// shape of this function: «ولا تحاولِ التوفيقَ بينهما ولا ترجيحَ أحدِهما. الترجيحُ حكمٌ لم نقِسْه.»
// So it reads a POSITION and never a name: it does not compare أبو داود with ابن حبان, it does not
// ask which of them is right, and it draws no conclusion from their disagreeing. It sees that an
// attribution is already standing beside this matn, and it stands down.
//
// THE WINDOW IS HIS «النثرُ حولَ المتن» AND IT IS BOUNDED BY THE NEIGHBOURS. It runs from the
// start of the matn’s own sentence to the end of the sentence AFTER it — «أخرجه أبو داود.» stood
// on a line of its own — and never crosses the previous matn’s end or the next matn’s lead-in,
// which are the same two fences the deferred parenthetical is already held inside. One hadith’s
// attribution may not silence another’s.
//
// AND THE MATN’S OWN WORDS ARE CUT OUT OF THE WINDOW BEFORE IT IS READ. A narration that quotes
// «رواه فلان» inside itself is a book’s sentence, not this answer’s attribution of it.
/** The verbs an answer attributes a narration with. A NAME must follow, or it is not one. */
const ATTRIBUTION_VERB_WORDS = [
  'أخرجه', 'أخرجها', 'أخرجاه', 'أخرجهما', 'خرجه', 'رواه', 'رواها', 'رواهما', 'روياه',
];
/** The attributions that name no book because the phrase IS the book — or both of them. */
// [111-b4b-47] — and the forms the prose writes that this pass did not read: the two Shaykhs' agreement
// as a noun («لاتفاق الشيخين عليه»), the book named with no verb at all («عند مسلم أيضا»), and the active
// verb in the head of its sentence («روى البخاري أن…»). MEASURED at eca359e (S-W6a, S-W7a, T2-rawa): the
// pass read no prose attribution in them, so it was free to write parentheses beside a credit the prose
// had already made.
const ATTRIBUTION_PHRASE_WORDS = ['متفق عليه', 'في الصحيحين', 'رواه الشيخان', 'أخرجه الشيخان',
  'اتفاق الشيخين', 'لاتفاق الشيخين', 'اتفق عليه الشيخان'];
const ATTRIBUTION_BOOK_WORDS = ['البخاري', 'مسلم', 'الترمذي', 'النسائي', 'أحمد', 'مالك', 'الحاكم',
  'الطبراني', 'البيهقي', 'الدارقطني', 'الدارمي', 'أبي داود', 'ابن ماجه', 'ابن حبان', 'ابن خزيمة'];
const ATTRIBUTION_ACTIVE_WORDS = ['روى', 'أخرج', 'خرج'];
const ATTRIBUTION_AT_WORDS = ['عند', 'في'];
// BATCH 4 [b43] — as words (see WORD_START), and «متفق عليه عند الأئمة الأربعة» / «بين العلماء» is
// the jurists' agreement, not the two Shaykhs': it names no book and silences no takhrij. (Whether
// the agreement is true is the brain session's to measure, not this pass's.)
const JURISTS_AGREEMENT = '(?!\\s+' + alternation(['عند', 'بين']) + '\\s+'
  + alternation(['الأئمة', 'العلماء', 'الفقهاء', 'المذاهب', 'أهل العلم']) + ')';
const ATTRIBUTION_RE = new RegExp(
  WORD_START + '(?:(?:' + alternation(ATTRIBUTION_PHRASE_WORDS) + ')' + WORD_END + JURISTS_AGREEMENT
  + '|(?:' + alternation(ATTRIBUTION_VERB_WORDS) + ')\\s+[\\u0621-\\u063A\\u0641-\\u064A]+'
  // [111-b4b-47] — «روى البخاري أن…»، «عند مسلم أيضا»، «في صحيح مسلم».
  + '|(?:' + alternation(ATTRIBUTION_ACTIVE_WORDS) + ')\\s+(?:' + alternation(ATTRIBUTION_BOOK_WORDS) + ')' + WORD_END
  + '|(?:' + alternation(ATTRIBUTION_AT_WORDS) + ')\\s+(?:صحيح\\s+)?(?:' + alternation(ATTRIBUTION_BOOK_WORDS) + ')' + WORD_END
  + ')',
  'u',
);

// CC55 R1 (2026-12-29): and the text may say who ascribes it to its book («وعزاه البهوتي إلى البيهقي», reply 249 of the 308): the caller's word `credited`
const CREDITED_RE = new RegExp(WORD_START + '(?:' + alternation(['عزاه', 'عزاها', 'نسبه', 'نسبها']) + ')(?:\\s+[^\\s.\u060C\u061B:!\u061F()]+){0,4}?\\s+' + alternation(['إلى']) + '\\s+(?:' + alternation(ATTRIBUTION_BOOK_WORDS) + ')' + WORD_END, 'u');
// ... and a hadith told as a talk («قال: ... قال: نعم ... رواه مسلم») goes over sentences: the window goes with it to the end of the talk, and to a sentence after it that opens on the name of its book
const TALK_ON_RE = new RegExp('^(?:' + alternation(['ثم']) + '\\s+)?[وف]?(?:' + alternation(['قال', 'قالت', 'قالوا', 'قلت', 'قيل', 'قلنا']) + ')' + WORD_END, 'u');
const BOOK_FIRST_RE = new RegExp('^[و]?(?:' + alternation([...ATTRIBUTION_VERB_WORDS, 'متفق عليه']) + ')' + WORD_END, 'u');
const OTHER_REPORT_RE = new RegExp('[\\u060C\\u061B,]\\s*و(?:' + alternation(['عن', 'في', 'روى', 'روي', 'أخرج', 'حديث', 'جاء', 'ثبت']) + ')' + WORD_END, 'u'); // (another report opens: what follows is its book)
function talkEnd(value, from) {
  for (let at = from; ;) {
    const open = at + /^[\s.!\u061F\u00BB"\u201D]*/u.exec(value.slice(at))[0].length; const rest = value.slice(open); const talk = TALK_ON_RE.test(rest); if (!talk && !BOOK_FIRST_RE.test(rest)) return at;
    const stop = rest.search(FULL_STOP_RE); at = stop < 0 ? value.length : open + stop + 1; if (!talk || stop < 0) return at;
  }
}
/** CC55 R1: do these words name the book a narration stands in («رواه مسلم», «متفق عليه», «في الصحيحين»)? */
export function namesItsBook(text) { const value = String(text == null ? '' : text); return ATTRIBUTION_RE.test(value) || CREDITED_RE.test(value); }

/**
 * The explicit attribution the prose around one matn already carries, or ’’.
 *
 * @param {string} text   the answer
 * @param {{start:number,end:number}} target  the matn, in `text`’s offsets
 * @param {number} floor    the previous matn’s end; the window never reaches behind it
 * @param {number} ceiling  the next matn’s lead-in, or -1; the window never reaches past it
 * @returns {string}  the matched attribution, for the record beside the answer
 */
export function statedAttributionNear(text, target, floor = 0, ceiling = -1, credited = false) {
  const value = String(text == null ? '' : text);
  const head = value.slice(0, target.start);
  const boundary = lastIndexOfPattern(head, BOUNDARY_RE);
  const from = Math.max(boundary + 1, Number.isInteger(floor) ? floor : 0);
  // Forward through the rest of this sentence AND the whole of the next one.
  const tail = value.slice(target.end);
  let to = value.length;
  const first = tail.search(FULL_STOP_RE);
  if (first >= 0) {
    // AND PAST ANY RUN OF STOPS AND BLANK SPACE, WHICH IS NOT A REFINEMENT. MEASURED on the
    // owner's own case: «أخرجه أبو داود.» stood on a LINE OF ITS OWN, and `FULL_STOP_RE` counts
    // the newline. So the first revision of this window read «.» as the end of the matn's
    // sentence and «\n» as the whole of the next one — two characters, no attribution in them,
    // and the contradiction shipped. An empty span between two boundaries is not a sentence.
    let cursor = first;
    while (cursor < tail.length && /[.!؟\s]/u.test(tail[cursor])) cursor += 1;
    const rest = tail.slice(cursor);
    const second = rest.search(FULL_STOP_RE);
    to = target.end + cursor + (second >= 0 ? second + 1 : rest.length);
  }
  if (credited === true) { const end = talkEnd(value, first < 0 ? value.length : target.end + first + 1); const other = end > to ? value.slice(to, end).search(OTHER_REPORT_RE) : -1; to = Math.max(to, other < 0 ? end : to + other); } // CC55 R1
  if (ceiling >= 0) to = Math.min(to, ceiling);
  if (to <= from) return '';
  const quoted = value.slice(target.start, target.end);
  // IT IS «النثرُ حولَ المتن» AND A CARD IS NOT PROSE, WHICH IS NOT A QUIBBLE. MEASURED against
  // the guard's own §٢ fixture: the sentence under the prose matn was a `<hadith>` card carrying
  // `narrator="أخرجه البخاري"` — an ATTRIBUTE, never shown to anybody, and about to be dropped as
  // a duplicate — and reading it as the answer's attribution silenced a takhrij the library had
  // proved. `proseSpans` draws this same line everywhere else in this module; the window draws it
  // here. The matn's own quotation goes with them, for the reason above.
  const scanned = value.slice(from, to)
    .replace(CARD_BLOCK_RE, ' ')
    .split(quoted).join(' ');
  const found = ATTRIBUTION_RE.exec(scanned) || (credited === true ? CREDITED_RE.exec(scanned) : null);
  return found ? found[0].trim() : '';
}

// ── THE COMPANION, TAKEN AND NEVER GUESSED ─────────────────────────────────
//
// §٢-ب/١: «الراوي = الصحابي يُصدَّر به الحديث نصا. ولا عنعنة ولا سند». So exactly one name
// is wanted, and the isnad it was standing in must not come with it.
//
// THE SIGNAL IS THE PRAYER, NOT A LIST OF NAMES. «رضي الله عنه» follows a Companion and
// effectively no one else in these books, so the one-to-four words before it are the name.
// A list of names would have to be written by hand, and a name written by hand is a name
// nobody measured — the very thing §٢-ب/٤ forbids for the مخرِّج.
const ARABIC_WORD = '[\\u0621-\\u063A\\u0641-\\u064A][\\u0621-\\u063A\\u0641-\\u064A]*';
// THE NAME IS ANCHORED ON BOTH SIDES, AND THAT IS WHAT MAKES IT A NAME.
// Left: the particle a narration actually uses to name its Companion. Right: the prayer,
// which must end a word — «عنه» is a prefix of «عنهم», and reading one as the other is how
// «كما أمرهم بذلك أئمتهم رضي الله عنهم» came back as a Companion on the first drive.
const COMPANION_ANCHORS = ['عن', 'وعن', 'قال', 'قالت', 'سمعت', 'أن'];
// The longer prayers come first so «عنهما» is never read as «عنه» with a tail left over.
const COMPANION_PRAYERS = ['عنهما', 'عنهم', 'عنها', 'عنه'];
const COMPANION_RE = new RegExp(
  '(?:^|[\\s،؛:])'
  + '(?:' + COMPANION_ANCHORS.map(tolerant).join('|') + ')'
  + '\\s+(' + ARABIC_WORD + '(?:\\s+' + ARABIC_WORD + '){0,4})\\s+'
  + tolerant('رضي') + '\\s*' + tolerant('الله') + '\\s*'
  + '(' + COMPANION_PRAYERS.map(tolerant).join('|') + ')'
  + '(?![\\u0621-\\u063A\\u0641-\\u064A])',
  'gu',
);

const COMPANION_STOP = new Set(['عن', 'قال', 'وقال', 'حدثنا', 'اخبرنا', 'ثنا', 'انا', 'عنه', 'به', 'ان', 'وعن', 'قالت', 'سمعت']);
// Words that no Companion's name contains. One of them in the span means the span is prose
// that happens to end in the prayer, not a name.
const NOT_A_NAME = new Set([
  'كما', 'بذلك', 'الذي', 'التي', 'هذا', 'هذه', 'ذلك', 'تلك', 'حين', 'حتي', 'ثم', 'قد',
  'لم', 'لا', 'ما', 'ان', 'اذا', 'كان', 'كانت', 'ائمتهم', 'اصحابه', 'الصحابه', 'اجمعين',
  'امرهم', 'عليهم', 'منهم', 'فيهم', 'لهم', 'بهم', 'وهم', 'هم', 'نحن', 'كلهم', 'جميعا',
]);

// ── THIRD ORDER, STEP 3 · A KINSHIP WORD WITH A PRONOUN IS NEVER A NAME ────────
//
// MEASURED on the owner's preview: «عن أبيه رضي الله عنه: «دعهما فإني أدخلتهما طاهرتين» (متفق
// عليه)». The atoms read «عن عروة بن المغيرة عن أبيه رضي الله عنه», so the last anchored run before
// the prayer was «أبيه», two books agreed on it, and a pronoun went out as a Companion's name. The
// man is المغيرة بن شعبة, but nothing in the atom SAYS so — «أبيه» points back at a name the atom
// gave for somebody else, and reading «المغيرة» out of «عروة بن المغيرة» is an inference, not a
// record. So an atom whose Companion is written as kinship-plus-pronoun names NO Companion, and
// the opener is dropped: «نقصٌ أشرفُ من خطأ». The list is folded as `foldArabic` folds.
const KINSHIP_WORDS = new Set([
  'أبيه', 'أبيها', 'أبيهما', 'أبيهم', 'أمه', 'أمها', 'أمهما', 'أمهم', 'جده', 'جدها', 'جدته', 'جدتها',
  'أخيه', 'أخيها', 'أخته', 'أختها', 'عمه', 'عمها', 'عمته', 'عمتها', 'خاله', 'خالها', 'خالته', 'خالتها',
  'ابنه', 'ابنها', 'ابنته', 'ابنتها', 'بنته', 'بنتها', 'زوجه', 'زوجها', 'زوجته', 'والده', 'والدها',
  'والدته', 'والدتها', 'أبويه', 'أبويها', 'مولاه', 'مولاها',
  // NOT the first-person forms: «أبي» is also the genitive of «أبو», and «عن أبي هريرة» is a name.
].map((word) => foldArabic(word)));

// How many occurrences of one matn inside one atom are worth trying. A مسند page can repeat
// a matn many times; the name that belongs to it is in the first few, never the fortieth.
const MAX_MATN_OCCURRENCES = 8;

/**
 * The Companion a narration names, or ''. Returned WITHOUT diacritics and without its chain.
 *
 * ── IT IS READ NEXT TO THE MATN, NOT AT THE HEAD OF THE ATOM ──
 * MEASURED: an atom often carries several narrations, and taking the first «عن فلان رضي الله
 * عنه» in it named a man who narrated the hadith BEFORE this one. So the atom is cut at the
 * matn and the LAST name before it is the one taken.
 *
 * @returns {{name:string, prayer:string}}  `prayer` is the honorific the source itself used,
 *          so a woman Companion is not shipped under a masculine pronoun.
 */
export function companionFrom(atomText, matn) {
  // Read on the BARE text so no harakat sequence has to be guessed, and so the matn's offset
  // inside the atom is an offset in the same string the name is read from.
  const bare = bareArabic(atomText);
  const needle = bareArabic(matn || '');
  // ── EVERY PLACE THE MATN STANDS, NOT ONLY THE FIRST ───────────────────
  // MEASURED on ezik-shamela-20260820, 19 September 2026, and it made the rule of §٢-أ
  // vacuous rather than strict: in صحيح البخاري the FIRST occurrence of a matn is the
  // CHAPTER HEADING — «باب: المسلم من سلم المسلمون من لسانه ويده» — which stands ABOVE the
  // isnad. Cutting the atom there left five characters of prefix and no name in them, so
  // the Companion came back empty for ten atoms out of ten that plainly named him. A
  // heading is not a narration; the narration under it is. So the occurrences are tried in
  // order and the first that has an anchored name in front of it is the one taken.
  const cuts = [];
  if (needle) {
    let at = bare.indexOf(needle);
    while (at > 0 && cuts.length < MAX_MATN_OCCURRENCES) {
      cuts.push(at);
      at = bare.indexOf(needle, at + 1);
    }
    if (!cuts.length) {
      // The quotation is often the matn's opening clause; anchor on its first words.
      const words = needle.split(' ').filter(Boolean);
      if (words.length >= 3) {
        const anchor = words.slice(0, 3).join(' ');
        let anchorAt = bare.indexOf(anchor);
        while (anchorAt > 0 && cuts.length < MAX_MATN_OCCURRENCES) {
          cuts.push(anchorAt);
          anchorAt = bare.indexOf(anchor, anchorAt + 1);
        }
      }
    }
  }
  if (!cuts.length) cuts.push(bare.length);
  for (const cut of cuts) {
    // ITEM 35 (brain35-5e G2): the part searched starts at the last narration boundary before the cut
    const found = nameBeforeCut(bare.slice(narrationStartBefore(bare, cut), cut));
    // THIRD ORDER, STEP 3 — the narration named its Companion by kinship: no name, no guess.
    if (found.kinship) return { name: '', prayer: '' };
    if (found.name) return found;
  }
  return { name: '', prayer: '' };
}

// ── ITEM 35 (brain35-5e G2, 2026-11-09; DIAG6 G2) · THE COMPANION IS READ INSIDE HIS OWN NARRATION ─────────────────────
// MEASURED (DIAG6 G2-companion-wording, preview Q2): a Shamela page carries several narrations; Anas's («15 - حدثنا … عن أنس، قال:
// …») names its Companion without the prayer, so COMPANION_RE saw nothing in it and the last anchored name before the cut was Abu
// Hurayra's, from the narration BEFORE it -- the very failure the comment above says the cut prevents. The part searched now starts
// at the LAST narration boundary before the cut: (a) a hadith number (ASCII or Arabic-Indic digits, optional spaces, «-», «–» or
// «ـ», a space); (b) the first isnad opener «حدثنا / حدثني / أخبرنا / أخبرني / أنبأنا / ثنا» (a «و» before it allowed) after the last
// closing «»» before the cut; (c) «وعن» right after that «»» (a stop and spaces between allowed). A narration whose own Companion
// carries no prayer then names NO Companion («نقصٌ أشرفُ من خطأ»). Not a boundary: «وفي رواية», «وفي لفظ», «ولفظه», a closing «»»
// alone (Claude's ruling: the alternate wording of the SAME narration keeps its Companion).
const NARRATION_NUMBER_RE = /(?:^|\s)([0-9٠-٩]+)\s*[-–ـ]\s/gu;
const NARRATION_OPENER_RE = /(?:^|[\s،؛:.])(و?(?:حدثنا|حدثني|[أا]خبرنا|[أا]خبرني|[أا]نب[أا]نا|ثنا))(?![ء-ي])/u;
const NARRATION_WAAN_RE = /^[\s.،؛]*(وعن)\s/u;
function narrationStartBefore(bare, cut) {
  const prefix = bare.slice(0, cut);
  let start = 0;
  NARRATION_NUMBER_RE.lastIndex = 0;
  for (const m of prefix.matchAll(NARRATION_NUMBER_RE)) start = Math.max(start, m.index + m[0].indexOf(m[1]));
  const close = prefix.lastIndexOf('»');
  if (close >= 0) {
    const after = prefix.slice(close + 1);
    const opener = NARRATION_OPENER_RE.exec(after);
    if (opener) start = Math.max(start, close + 1 + opener.index + opener[0].indexOf(opener[1]));
    const waan = NARRATION_WAAN_RE.exec(after);
    if (waan) start = Math.max(start, close + 1 + waan[0].indexOf(waan[1]));
  }
  return start;
}

/** The last anchored Companion name in a prefix of an atom, or none. */
function nameBeforeCut(prefix) {
  COMPANION_RE.lastIndex = 0;
  let match;
  let last = null;
  while ((match = COMPANION_RE.exec(prefix)) !== null) {
    last = match;
    if (match.index === COMPANION_RE.lastIndex) COMPANION_RE.lastIndex += 1;
  }
  if (!last) return { name: '', prayer: '' };
  // EVERY captured word that is not a chain particle. It is NOT trimmed to the last two or
  // three: «عبد الله بن عمرو» loses the man himself that way, and a Companion named wrong is
  // a narration ascribed to someone who did not narrate it.
  // THIRD ORDER, STEP 3 — AND ONLY THE WORDS AFTER THE LAST LINK OF THE CHAIN. «عن طاوس عن ابن عباس
  // رضي الله عنهما» fits the five-word window whole, and filtering the particle out fused two men
  // into «طاوس ابن عباس». The Companion is the name the prayer follows, so the run is cut at its last
  // chain particle first. It can only shorten a name, never lengthen or replace one.
  const run = String(last[1]).trim().split(/\s+/u);
  let link = -1;
  run.forEach((word, k) => { if (COMPANION_STOP.has(foldArabic(word))) link = k; });
  const words = run.slice(link + 1)
    .filter((word) => !COMPANION_STOP.has(foldArabic(word)));
  if (words.some((word) => KINSHIP_WORDS.has(foldArabic(word)))) return { name: '', prayer: '', kinship: true };
  if (!words.length || words.length > 5) return { name: '', prayer: '' };
  if (words.some((word) => NOT_A_NAME.has(foldArabic(word)))) return { name: '', prayer: '' };
  const name = words.join(' ').trim();
  if (name.length < 3) return { name: '', prayer: '' };
  return { name, prayer: String(last[2]).trim() };
}

// ── AND ONE BOOK SAYING IT IS NOT ENOUGH TO SAY IT ─────────────────────────
//
// THE OWNER RULED IT ON 19 September, route (ب) §٢-أ, in these words: «لا يُكتَبُ عن فلانٍ
// رضي الله عنه إلّا إذا اتّفقتْ عليه ذرّتانِ من كتابَينِ مختلفَين».
//
// WHY THE RULE EXISTS, MEASURED. `companionFrom` above reads the LAST name before the matn
// inside ONE atom, which is far better than the first — but an atom that carries several
// narrations can still hand back the Companion of the narration BEFORE the one wanted. One
// atom is therefore a witness and not a proof, and a Companion named wrong is a narration
// ascribed to a man who did not narrate it: the same false ascription the parentheses exist
// to prevent, made one field to the left.
//
// AND WHEN THEY DO NOT AGREE, THE NAME GOES AND THE MATN STAYS. `composeHadith` already drops
// the opener when it is handed no name, so the reader gets «<المتن>» (البخاري) — less than the
// full shape and nothing in it invented. نقصٌ أشرفُ من خطأ.
//
// «TWO DIFFERENT BOOKS» IS READ AS TWO DIFFERENT LADDER ROWS, WHICH IS THE STRICTER READING.
// A row may hold several subject ids — أبو داود is FC-000656 and FC-000657, two copies of one
// book — and two copies of one book agreeing with themselves is one witness, not two. The
// looser reading would have counted that as two, so the ROW is the unit and not the id.
/** How many distinct ladder rows must name the same Companion before he is written. */
export const COMPANION_MIN_BOOKS = 2;

/**
 * The Companion two different ladder books agree on, or no Companion at all.
 *
 * @param {Array<{name:string, prayer:string, book:string}>} candidates  one per confirmed atom
 *        that named somebody; `book` is the ladder ROW the atom came out of.
 * @returns {{name:string, prayer:string, books:number}}  `books` is how many rows agreed, so a
 *          caller and a guard can tell «nobody was named» from «one book named him».
 */
export function agreedCompanion(candidates) {
  const byName = new Map();
  for (const one of Array.isArray(candidates) ? candidates : []) {
    const name = String((one && one.name) || '').trim();
    const book = String((one && one.book) || '').trim();
    // A candidate with no book behind it cannot be a second witness to anything.
    if (!name || !book) continue;
    // Folded for the comparison and never for the output: the same man arrives vocalised in
    // one book and bare in the next, and two spellings of one name are one witness twice.
    const key = foldArabic(name);
    if (!key) continue;
    let slot = byName.get(key);
    if (!slot) {
      slot = { name, prayer: String((one && one.prayer) || ''), books: new Set(), order: byName.size };
      byName.set(key, slot);
    }
    slot.books.add(book);
  }
  let best = null;
  for (const slot of byName.values()) {
    if (slot.books.size < COMPANION_MIN_BOOKS) continue;
    if (!best || slot.books.size > best.books.size
      || (slot.books.size === best.books.size && slot.order < best.order)) best = slot;
  }
  if (!best) return { name: '', prayer: '', books: 0 };
  return { name: best.name, prayer: best.prayer, books: best.books.size };
}

// FIX5D F-D1 (DIAG5 D1, preview Q7): EVERY COMPANION THE LADDER ROWS NAME FOR THE MATN, for the proof of a credit and for nothing
// else -- the opener still needs agreedCompanion's two books. A mutawatir hadith is narrated by several Companions; one `companion`
// refused a credit naming any other one the books carry. Each confirmed atom that named somebody AND came out of a ladder row is a
// proof that he narrated it; folded duplicates count once; the agreed name (the entry's `companion`) first when the rows name him.
export function provedCompanions(candidates, first = '') {
  const provedList = [];
  const provedSeen = new Set();
  const addProved = (name) => { const shown = String(name || '').trim(); const key = foldArabic(shown); if (!shown || !key || provedSeen.has(key)) return; provedSeen.add(key); provedList.push(shown); };
  const withRow = (Array.isArray(candidates) ? candidates : []).filter((one) => one && String(one.name || '').trim() && String(one.book || '').trim());
  if (first && withRow.some((one) => foldArabic(String(one.name).trim()) === foldArabic(String(first).trim()))) addProved(first);
  for (const one of withRow) addProved(one.name);
  return provedList;
}

// ── THE SENTENCE THE READER GETS ───────────────────────────────────────────

/**
 * The owner's shape, and the only composer of it (§٢-ب):
 *   عن <الصحابي> رضي الله عنه: «<المتن>» (<المخرج> · <الدرجة>)
 * With no Companion in hand the opener is dropped rather than invented; the model's own
 * lead-in then stays in front of the quotation and only the parentheses are added, because
 * the parentheses are the part that must never be missing (§٢-ب/٤).
 */
export function composeHadith({ companion, prayer, matn, parenthetical }) {
  // An EMPTY parenthetical is the §٣ deferral, not a missing one: the matn is written here and its
  // parentheses are attached at the end of the sentence, where they break nothing. It is the only
  // way this function ever returns a quotation with no brackets behind it.
  const paren = String(parenthetical == null ? '' : parenthetical).trim();
  const body = paren ? `«${String(matn).trim()}» (${paren})` : `«${String(matn).trim()}»`;
  const name = String(companion || '').trim();
  if (!name) return body;
  // The honorific the SOURCE used, so a woman Companion is not shipped under a masculine
  // pronoun. The owner's shape writes the masculine because that is the common case, not
  // because a source that said otherwise should be overwritten.
  const said = String(prayer || '').trim() || 'عنه';
  return `عن ${name} رضي الله ${said}: ${body}`;
}

// ── THE LOOKUP: ONE CALL FOR THE ANSWER, NOT ONE PER HADITH ────────────────
//
// §٢-ج: «أحاديث الجواب تُخرَّج في نداء واحد للمكتبة لا نداء لكل حديث — الزمن يعالج بالبناء
// لا بتضييق النطاق». The seam IS that one call: `applyTakhrij` calls `input.lookup` exactly
// once per answer and hands it every matn at once.
//
// ── AND THE ADAPTER REACHES THE LIBRARY THROUGH ITS ONE DOOR ──────────────
//
// THE OWNER RULED ROUTE (ب) ON 19 SEPTEMBER, AND THIS IS IT. An earlier revision of this
// file called `lib/lib-service.js` itself, which turned guards/lib-book-contract-guard.cjs
// row A7 red — «searchLibrary has exactly ONE call site in the tree, and it is the gated
// runner» — and it was reverted rather than softened. The wire below reaches the SAME door
// by the SAME runner the model uses, so A7 never moves: there is still one call site, and
// this file holds no `fetch` and no service URL of its own.
//
// AND THE MODEL IS NOT A PARTY TO THE DECISION, WHICH IS THE WHOLE POINT. `applyTakhrij`
// calls the runner ITSELF, on prose that has already been written, with a query it built
// out of the quoted matn. Nothing here is offered to a model to choose; the tool is driven,
// not proposed. A takhrij the model chose to look up is a takhrij the model can decline to
// look up, and then the parentheses would be filled out of its head — §٢-أ in one line.
//
// THE SEARCH IS NARROWED TO THE LADDER, AND THAT IS NOT AN OPTIMISATION. MEASURED on
// ezik-shamela-20260820 on 2026-09-19: an unfiltered top-ten phrase search for «إنما الأعمال
// بالنيات» returns commentaries and fatwa pages and NOT ONE ladder book, so an unnarrowed
// lookup would answer «(لا يثبت مرفوعا)» for the single most established hadith in the
// corpus. The ladder rides in `ctx.bookIds`, which lib/free-brain/tools.js hands to
// `filters.book_ids`; the service takes up to 100 ids and the ladder is well inside that.
/**
 * @param {Function} runTool  lib/free-brain/tools.js's runner, injected. This module imports
 *                            nothing out of lib/free-brain/ — the caller owns that import, so
 *                            a guard can drive this whole contract with a fake runner.
 * @param {object} ctx        the runner context: table, degraded, spend, libFlagValue, libToken,
 *                            fetchImpl, signal. `bookIds` is set here, per call.
 * @returns {Function} lookup(matns, options) -> Promise<Array<{matn, subjectIds, atoms}>>
 */
/** A failed library call as the log prints it: an HTTP status where the reason carries one. */
function libraryFailure(codes) {
  const error = codes.map((code) => String(code)).join(',').slice(0, 120);
  const status = (error.match(/(?:^|\D)([1-5]\d\d)(?!\d)/u) || [])[1] || (error.split(':')[1] || 'unknown').slice(0, 40);
  return { status, error };
}

export function runnerLookup(runTool, ctx) {
  return async (matns, options = {}) => {
    const bookIds = Array.isArray(options.bookIds) && options.bookIds.length
      ? options.bookIds
      : TAKHRIJ_LADDER_IDS;
    return Promise.all((Array.isArray(matns) ? matns : []).map(async (matn) => {
      let out;
      // [111-log] — THE RUNNER RECORDS A FAILED CALL IN `degraded` AND RETURNS NO ROWS, so an
      // unreachable library and a matn nobody narrated looked the same from here. Each call now
      // writes into a list of its own, which is then handed on to the turn's list unchanged, and
      // a non-empty one is reported beside the answer as `failure`. No row is added or removed.
      const own = [];
      const linesOf = options.lines === true ? new Map() : null; // CC45 T1: a grader's entry is read by its lines, and the row's text has none (lib/free-brain/tools.js cleanPassage)
      try {
        out = await runTool('search_library', { query: matn }, {
          ...ctx, degraded: own, bookIds, resultCap: TAKHRIJ_ROWS_PER_CALL,
          // ORDER 50 item 4: THE WHOLE ATOM. MEASURED on «كان يصيبنا ذلك فنؤمر بقضاء الصوم ولا نؤمر بقضاء الصلاة» (Aisha, صحيح مسلم 335): the service cuts every hit at 1200 characters unless asked for more, the row was
          // clipped again at SNIPPET_CHARS, and Muslim's atom (1369 characters) carries the sentence after them — so Muslim did not carry it and the only carrier was نصب الراية, a grader: «(لم يوقف على حكم)». The same
          // two switches the before-writing gather already uses (lib/before-writing-v2.js): the ceiling the service allows, and the row's whole text beside its clipped one.
          maxCharsPerHit: LIB_MAX_CHARS_PER_HIT_CEILING, keepFullText: true,
          ...(linesOf ? { linesOf } : {}),
        });
      } catch (error) {
        if (Array.isArray(ctx.degraded)) ctx.degraded.push(...own);
        // The runner is documented never to throw. If it ever does, an unsourced matn is the
        // honest answer and a thrown turn is not.
        return { matn, subjectIds: [], atoms: [], failure: libraryFailure(['threw:' + String((error && error.message) || error)]) };
      }
      if (Array.isArray(ctx.degraded)) ctx.degraded.push(...own);
      const rows = out && Array.isArray(out.added) ? out.added : [];
      return {
        matn,
        subjectIds: rows.map((row) => String((row && row.subjectId) || '')),
        atoms: rows.map((row) => String((row && (row.fullText || row.text)) || '')),
        ...(linesOf ? { lined: rows.map((row) => ((ladderRowFor(String((row && row.subjectId) || '')) || {}).grader ? String(linesOf.get(String(row.recordId || '')) || '') : '')) } : {}),
        ...(own.length ? { failure: libraryFailure(own) } : {}),
      };
    }));
  };
}

// ── AND THE ANSWER THE LIBRARY GAVE MUST BE ABOUT THIS MATN ────────────────
//
// FTS returns the best rows it has, not necessarily the right ones. A row whose text does
// not CONTAIN the matn is a near neighbour, and writing «(البخاري)» off a near neighbour is
// exactly the false ascription §٢-أ forbids. So every hit is re-read against the quoted
// words before its book is allowed near the parentheses.
const MIN_ANCHOR_WORDS = 4;

// COMPREHENSIVE 8-د, row 69 (the register: «المرساةُ تُثبِتُ قوسًا بذرّةٍ لا تحملُ المتن: ترجمةُ بابٍ · كلامُ مصنّفٍ · قولُ راوٍ»). MEASURED through the real runnerLookup: an atom
// that holds the words as «قال المصنف رحمه الله: ومعنى …» was taken for a carrier and wrote «(البخاري)» (a chapter title was already refused). A COMMENTATOR'S sentence is not a
// narration: the matn is not a carrier's when the nearest speaker right before it is a commentator («قال المصنف / الشارح / الناظم / المؤلف / الحافظ / العلامة / الشيخ / الإمام /
// القاضي X») or when the words open on a gloss («ومعنى»، «ويعني»). THE RULE IS THIS NARROW ON PURPOSE: the first version also refused «قال عمر: …» and «قال يحيى بن سعيد: …»
// (a Companion or a narrator naming a man's saying), and measured on 108 real matns of the two Ṣaḥīḥs and Abu Dawud it changed 8, five of them true brackets lost («(مسلم)» fell to
// a weaker book): a Companion relays the Prophet's ﷺ words in exactly that frame. Only the NEAREST speaker verb counts (another «قال» between it and the matn, as in a dialogue,
// ends the rule), so a real narration, a grader's list entry and a Silsila entry are read exactly as before.
const COMMENTATOR_BEFORE_RE = /(?:^|\s)(?:قال|يقول|قالت)\s+(?:المصنف|الشارح|الناظم|المؤلف|الحافظ|العلامه|الشيخ|الامام|القاضي)(?:\s+(?!(?:رسول|النبي|صلي|قال|يقول|قالت)(?:\s|$))\S+){0,5}\s*$/u;
const GLOSS_BEFORE_RE = /(?:^|\s)(?:ومعني|ومعناه|ويعني)\s*$/u;
function spokenByAnother(haystack, at) {
  if (at <= 0) return false;
  const before = haystack.slice(Math.max(0, at - 90), at);
  return COMMENTATOR_BEFORE_RE.test(before) || GLOSS_BEFORE_RE.test(before);
}
/** Does the matn occur at least once in the atom NOT as a commentator's sentence or a gloss? (one occurrence in a real narration is enough) */
function occursNotSpokenByAnother(haystack, needle) {
  let from = 0;
  for (;;) {
    const at = haystack.indexOf(needle, from);
    if (at < 0) return false;
    if (!spokenByAnother(haystack, at)) return true;
    from = at + 1;
  }
}
// ORDER 53 item 3 (row 20) — THE FOURTH DOOR, AND IT IS ONE LETTER WIDE. A quotation and an atom that differ in exactly ONE word, and in that word only by one of the five letters Arabic
// welds to the front of a word (ب · و · ف · ل · ك — «بصيام» ⇆ «صيام», «وقال» ⇆ «قال»), carry each other; every other word is required letter for letter, in the same order. Two welded
// letters, another word, a letter inside a word, a missing or extra word are all still a different text. The word without the letter must keep three letters at least. The window the
// atom writes is what the commentator/gloss test below reads, so the door opens no place the exact comparison did not.
const WELDED_LETTERS = 'بوفلك';
function weldedPair(a, b) {
  const long = a.length > b.length ? a : b;
  const short = a.length > b.length ? b : a;
  return long.length === short.length + 1 && short.length >= 3 && WELDED_LETTERS.includes(long[0]) && long.slice(1) === short;
}
/** The words of the atom that equal `needle` but for one welded letter on one word — joined, or '' when there is none. */
function weldedLetterWindow(haystack, needle) {
  const nw = needle.split(' ').filter(Boolean);
  if (nw.length < MIN_ANCHOR_WORDS) return '';
  const hw = haystack.split(' ').filter(Boolean);
  for (let start = 0; start + nw.length <= hw.length; start += 1) {
    let diff = 0;
    for (let k = 0; k < nw.length; k += 1) {
      const a = hw[start + k];
      const b = nw[k];
      if (a === b) continue;
      if (weldedPair(a, b)) { diff += 1; if (diff > 1) break; continue; }
      diff = 2;
      break;
    }
    if (diff === 1) return hw.slice(start, start + nw.length).join(' ');
  }
  return '';
}
export function atomCarriesMatn(atomText, matn) {
  const haystack = foldArabic(atomText);
  const full = foldArabic(matn);
  if (!haystack || !full) return false;
  // COMPREHENSIVE 3.4a: a quotation that OPENS with the narrator's own verb («كان يقول: صيام يوم عرفة …», inside the guillemets) is
  // the saying that follows it. The books word the speaker differently («كان رسول الله ﷺ يقول: …»), so the verb is read off the
  // needle for this test only: the letters of the quotation, its place in the answer and its parentheses are untouched, and the
  // saying left must still be long enough to anchor on.
  const core = full.replace(/^(?:كان )?يقول /, '');
  const needle = core !== full && core.split(' ').filter(Boolean).length >= MIN_ANCHOR_WORDS ? core : full;
  if (haystack.includes(needle)) return occursNotSpokenByAnother(haystack, needle);
  const weldedWhole = weldedLetterWindow(haystack, needle);
  if (weldedWhole) return occursNotSpokenByAnother(haystack, weldedWhole);
  // A quotation is often the matn's opening clause. Anchor on its first words.
  const words = needle.split(' ').filter(Boolean);
  if (words.length < MIN_ANCHOR_WORDS) return false;
  const cut = Math.max(MIN_ANCHOR_WORDS, Math.ceil(words.length * 0.6));
  const anchor = words.slice(0, cut).join(' ');
  const anchorAt = haystack.includes(anchor) ? anchor : weldedLetterWindow(haystack, anchor);
  if (!anchorAt) return false;
  if (!occursNotSpokenByAnother(haystack, anchorAt)) return false;
  // BATCH 4 [b21] — A COMPANION'S WORDS ARE NOT THE BOOK'S BECAUSE THE PROPHET'S ARE. The anchor lets
  // a quotation differ from the book's wording after its first words; it does not let the answer
  // ADD another speaker there. Where the part the atom does not carry speaks in a Companion's voice
  // («…، قال عمر رضي الله عنه: …»، «وكان ابن عمر…»), the quotation mixes the marfūʿ with a saying
  // of a Companion, and the owner's contract is that such a mixture is credited to no book: the
  // atom does not carry THIS quotation, and the parentheses are not written off it.
  return !COMPANION_VOICE_RE.test(' ' + words.slice(cut).join(' ') + ' ');
}
// [b21] — the marks of a Companion speaking in the uncarried remainder of a quotation (folded).
const COMPANION_VOICE_RE = /(?:^| )(?:رضي الله عن(?:ه|ها|هما|هم)|قال(?:ت)? (?:ابن|ابو|عبد|عايشه|عائشه|انس|عمر|علي|جابر|معاذ|ابي)|(?:و|ف)?كان (?:ابن|ابو|عبد|عمر|انس)|قال الراوي|يقول (?:ابن|ابو|عبد))(?= |$)/u;

// ── §٣ · بابُ اختلافِ اللفظِ — ويُفتَحُ على مصراعٍ واحدٍ لا على مصراعَين ─────
//
// THE OWNER OPENED IT NARROW AND SAID WHY IN THE SAME BREATH: «الوكيلُ عرضَ بابَ اختلافِ
// اللفظِ ووصفَه بأنّه يوسّعُ ما يُعَدُّ حملًا للمتن. والتوسيعُ العامُّ يعيدُ خطرَ النسبةِ الكاذبةِ من بابٍ آخر.»
//
//   يُسمَح   بعد أن يوجد المتن في كتاب من السلم مطابقة تامة · استعلام الشيخين المضيّق
//            على المتن نفسه · استعلام كتب الحكم المضيّق على المتن نفسه
//   لا يُسمَح  الاكتشاف الأول للمتن · البحث العام في الـ٣٦ · مطابقة جزء من المتن ببعضه
//
// AND THE TOLERANCE IS THREE THINGS AND NOT A FOURTH. Two of them this module already folds away
// before it compares anything — التشكيل and علامات الاقتباس والترقيم, see `foldArabic`. The
// third is صيغة الإفراد والجمع في كلمة واحدة, and it is this function and nothing else in the tree.
//
// MEASURED on ezik-shamela-20260820 on 19 September 2026, and it is the whole reason the door is
// open at all: «إنما الأعمال بالنيات» narrowed to the two Ṣaḥīḥs returns البخاري twice and
// مسلم NOT AT ALL, because مسلم’s own wording is «إنما الأعمال بالنية». One word, singular
// against plural, and the most established hadith in the corpus was shipping as «(البخاري)».
// Asked with that one word switched, مسلم answers with the narration, and it is «(متفق عليه)».
//
// EXACTLY ONE WORD MOVES IN EACH VARIANT, and the rest of the matn is required letter for letter
// as it always was. This is not a looser comparison: it is a SECOND needle, tried only where the
// owner allowed one, and `atomCarriesMatn` is as strict about the variant as about the original.
/** How many one-word variants of a matn may be asked. A cap, so a long matn cannot fan out. */
export const LAFZ_MAX_VARIANTS = 2;

/**
 * The matn with the singular/plural form of ONE word switched — نيات ⇆ نية — bare of harakat.
 *
 * Built off `bareArabic` rather than the raw string because the ending a plural is recognised by
 * is buried under the model’s vocalisation: «بِالنِّيَّاتِ» does not end in «ات», and a rule that
 * cannot see that is a rule that fires on nothing.
 *
 * @returns {string[]}  at most LAFZ_MAX_VARIANTS strings, each differing in one word.
 */
// ── BATCH 4 [b28] · THE INTENDED WORD, INSIDE THE SAME RULE AND UNDER THE SAME CAP ──────────────
// MEASURED at 2aaf987 (EZIK-CX-M111 row 28) and unchanged at 92d3c7d: the walk took the FIRST words
// that end in «ة» or «ات», so «الصلاة على وقتها» became «الصلاات على وقتها» — a form no book writes —
// and in «النية والصدقة والأعمال بالنيات» the two variants the cap allows were spent on «النية» and
// «والصدقة» before «بالنيات», the word the door was opened for, was reached. The owner's ruling
// («موافق»): the function tries the INTENDED word inside its locked rule and under its cap. So the
// rule is the same one-word swap نيات ⇆ نية and the cap is still LAFZ_MAX_VARIANTS; what changed is
// which words are tried, and in what order:
//   · a word ending in «اة» is not tried: its «ة» sits on a long alif (الصلاة، الزكاة، الحياة) and
//     the swap writes «ااات», which is no plural at all — the measured «الصلاات»;
//   · a plural ending in «ات» is tried before any singular ending in «ة»: the plural read back to its
//     singular is the case the door was opened for (مسلم's «بالنية» against «بالنيات»), and a
//     singular's plural is the second needle, not the first;
//   · within each kind, in the order the words stand.
// Nothing about the comparison moved: each variant still differs in one word, and `atomCarriesMatn`
// holds a variant to every letter exactly as it holds the original.
function lafzSwap(word) {
  if (/ات$/u.test(word) && word.length > 3) return { kind: 0, swapped: word.slice(0, -2) + 'ة' };
  if (/ة$/u.test(word) && word.length > 2 && !/اة$/u.test(word)) return { kind: 1, swapped: word.slice(0, -1) + 'ات' };
  return null;
}
export function lafzVariants(matn) {
  const bare = bareArabic(matn);
  const words = bare.split(' ').filter(Boolean);
  const tries = [];
  for (let i = 0; i < words.length; i += 1) {
    const swap = lafzSwap(words[i]);
    if (swap) tries.push({ i, ...swap });
  }
  tries.sort((a, b) => a.kind - b.kind || a.i - b.i);
  const out = [];
  for (const t of tries) {
    if (out.length >= LAFZ_MAX_VARIANTS) break;
    const next = [...words];
    next[t.i] = t.swapped;
    const variant = next.join(' ');
    if (variant !== bare && !out.includes(variant)) out.push(variant);
  }
  return out;
}

// ── THE ISNAD DOOR ─────────────────────────────────────────────────────────
// Nothing in this module copies atom text into the answer, so an isnad cannot arrive by
// this path. The detector exists anyway, because a guard must be able to assert the
// property over DELIVERED text rather than over this file's good intentions.
const ISNAD_WORDS = ['حدثنا', 'أخبرنا', 'أنبأنا', 'ثنا', 'حدثني', 'أخبرني'];
const ISNAD_RE = new RegExp(alternation(ISNAD_WORDS), 'u');
// «عن فلان عن فلان» — two links of a chain standing together.
const ANANA_RE = new RegExp(
  '(?:^|\\s)' + tolerant('عن') + '\\s+\\S+\\s+' + tolerant('عن') + '\\s+\\S+', 'u',
);

/** True when a chain of transmission is showing. */
export function carriesIsnad(text) {
  const value = String(text == null ? '' : text);
  return ISNAD_RE.test(value) || ANANA_RE.test(value);
}

// ── THE PASS ───────────────────────────────────────────────────────────────

/**
 * Rewrite every quoted marfū‘ matn in an answer into the owner's shape.
 *
 * WITH THE SWITCH OFF THIS IS A NO-OP AND MAKES NO CALL — the text comes back identical and
 * `applied` is false. That is asserted by a guard rather than promised here.
 *
 * @param {string} text
 * @param {object} input
 * @param {Function} [input.lookup]  the ONE call; absent, nothing is looked up and every
 *                                   matn falls to (لا يثبت مرفوعا). §٢-د's «الوصل مطفأ» arm.
 * @param {object}  [input.env]
 * @returns {Promise<{text:string, applied:boolean, problems:string[], entries:object[]}>}
 */
export async function applyTakhrij(text, input = {}) {
  const original = String(text == null ? '' : text);
  const decision = takhrijDecision(input.env || process.env);
  if (!decision.enabled) {
    return { text: original, applied: false, problems: [], entries: [], reason: decision.reason };
  }

  // The prose matns AND the `<hadith>` cards, in the reader's own order — and separately, the
  // cards that repeat a matn the prose already carries (§٢).
  // CC52B H: `told` -- the run of a hadith told as a story, found by the caller (lib/cc52b-told.js): it is the one target, and what stands before it is the text's own
  const found = input.told ? { targets: [{ matn: input.told.matn, quoted: input.told.matn, start: input.told.start, end: input.told.end, leadStart: input.told.start, kind: 'prose', unquoted: true, told: true }], duplicates: [] } : findTargets(original, { unquoted: true });
  if (!found.targets.length && !found.duplicates.length) {
    // COMPREHENSIVE 8-د, row 58 (the family register: «سؤالُ درجةٍ يقتبسُ المتنَ والجوابُ لا يقتبسُه ⟸ لا رأس»; the owner's b27 / b27b). MEASURED through the real handler:
    // «ما صحة حديث «النظافة من الإيمان»؟» with an answer that does not quote the matn left at no_matn with no head at all, while the same answer quoting it
    // got b27's head. The head belongs to the text ASKED ABOUT: it is taken from the question when the answer does not quote it, by the same two functions
    // (gradingHead, and the «لم تُثبت المكتبة هذا اللفظ…» sentence for a lafz no ladder book carries), under the same conditions: the question asks the grade, the
    // grader or the source, it quotes a text, a lookup exists, and no library call failed (a failure is not a search that found nothing).
    const headOfAsked = await gradingHeadForQuestion(input);
    if (headOfAsked) {
      return { text: headOfAsked.head + '\n\n' + original, applied: true, problems: [], entries: [], reason: 'no_matn', gradingHead: headOfAsked.head, callFailures: headOfAsked.callFailures };
    }
    return { text: original, applied: false, problems: [], entries: [], reason: 'no_matn' };
  }
  // The duplicates cost no lookup slot: they are dropped, not takhrij'd. So the ceiling is spent
  // on matns the reader will actually meet.
  // FOLLOWUP 49 item 5: a matn read without quotation marks never takes the slot of a quoted one. MEASURED on the preview-48 answer 4 through the real pass: the two new unquoted targets stood BEFORE a
  // quoted matn that had its «(مسلم)», the cap of six dropped that one (over_matn_cap) and its bracket was lost. The cap is spent on quoted matns first, then on the unquoted, each in the
  // reader's order; a text with no unquoted target is cut exactly as it was.
  const cappedIn = new Set([...found.targets].sort((a, b) => (a.unquoted ? 1 : 0) - (b.unquoted ? 1 : 0) || a.start - b.start).slice(0, TAKHRIJ_MAX_MATNS));
  const targets = found.targets.filter((target) => cappedIn.has(target));
  // ١١١/٣ · AND EVERY MATN THE CAP DROPS LEAVES A RECORD. The records are built HERE, at the
  // line that drops them, and pushed onto `entries` at the end so the reader-facing walk below
  // is not disturbed by one character. Each one carries the matn’s own text exactly as the other
  // five `entries.push` sites do, and nothing else: no lookup was made for it, so there is
  // nothing else to say about it.
  const overCap = found.targets.filter((target) => !cappedIn.has(target)).map((target) => ({
    matn: target.matn,
    parenthetical: '',
    companion: '',
    subjectIds: [],
    sourced: false,
    ruled: false,
    from: target.kind,
    rewritten: false,
    declined: 'over_matn_cap',
  }));
  const duplicates = found.duplicates;

  // ── THE TWO CALLS, AND WHY THERE ARE EXACTLY TWO ────────────────────────
  // §٢-ج: «أحاديث الجواب تُخرَّج في نداء واحد للمكتبة لا نداء لكل حديث». Phase one is that
  // one call: every matn of the answer goes down together, narrowed to the ladder.
  //
  // Phase two exists for one measured reason and fires for nothing else. MEASURED on
  // ezik-shamela-20260820: «إنما الأعمال بالنيات» came back with FC-000645 and WITHOUT
  // FC-000648, so the pass wrote «(البخاري)» — true, and less than the truth, because مسلم
  // has it too and the answer should read «(متفق عليه)». Ten globally-best rows are not ten
  // rows per book. So when exactly ONE of the two Shaykhs shows, and only then, the matns in
  // that position are asked again with the search narrowed to the two Sahihs alone.
  //
  // IT IS ONE EXTRA CALL FOR THE WHOLE ANSWER, NOT ONE PER HADITH. Every matn that needs the
  // recheck is collected first and they go down together, exactly as phase one does.
  // [111-log] — `call` still returns [] on every failure, exactly as it did; what it swallowed is
  // now kept in `callFailures` and returned beside the text, and api/ask.js prints it under
  // `[takhrij/call-fail]`. `n` is which call: 1 the ladder, 2 one Ṣaḥīḥ at a time, 3 the grade.
  // `q` is the matn asked for, the answer's own quotation, cut at 80 characters.
  const callFailures = [];
  const callOnce = async (matns, options, n, attempt) => {
    try {
      const answers = await input.lookup(matns, input.graderEntries === true ? { ...options, lines: true } : options); // (CC45 T1)
      if (!Array.isArray(answers)) {
        callFailures.push({ call: n, attempt, status: 'not-a-list', error: typeof answers, q: String(matns[0] || '').slice(0, 80) });
        return null;
      }
      for (const answer of answers) {
        if (answer && answer.failure) {
          callFailures.push({ call: n, attempt, status: String(answer.failure.status), error: String(answer.failure.error), q: String(answer.matn || '').slice(0, 80) });
        }
      }
      return answers;
    } catch (error) {
      callFailures.push({ call: n, attempt, status: 'threw', error: String((error && error.message) || error).slice(0, 120), q: String(matns[0] || '').slice(0, 80) });
      return null;
    }
  };
  // ── BATCH 4 [b22] · A FAILED CALL IS ASKED ONCE MORE, AND NEVER SILENCES THE PARENTHESES ─────
  // MEASURED on the preview (EZIK-111-BATTERY-MEASURE §0-ط, T7; and «الطهور شطر الإيمان» at 92d3c7d):
  // the narrowed call added nothing and the reader got «(أبو داود · لم يوقف على حكم)» for «إنما الأعمال
  // بالنيات», or no parentheses at all — while on the twin the same code writes «(متفق عليه)» and
  // «(مسلم)». A call that failed was printed ([111-log]) and then taken as «the book has nothing».
  // The owner's contract: the failure is printed and asked AGAIN, once, and does not silence the
  // parentheses. So the matns whose answer failed (or the whole call, if it threw or answered no
  // list) are asked a second time with the same options; what the second attempt returns stands in
  // for the failed answer, and a second failure is printed too. Nothing else is retried.
  const call = async (matns, options, n) => {
    if (typeof input.lookup !== 'function' || !matns.length) return [];
    const first = await callOnce(matns, options, n, 1);
    if (first === null) return (await callOnce(matns, options, n, 2)) || [];
    const failed = first.filter((answer) => answer && answer.failure).map((answer) => answer.matn);
    if (!failed.length) return first;
    const again = await callOnce(failed, options, n, 2);
    if (!again) return first;
    const retried = new Map(again.filter((answer) => answer && !answer.failure).map((answer) => [answer.matn, answer]));
    return first.map((answer) => (answer && answer.failure && retried.has(answer.matn) ? retried.get(answer.matn) : answer));
  };
  const byMatn = (answers) => {
    const map = new Map();
    for (const answer of answers) {
      if (answer && typeof answer.matn === 'string') map.set(answer.matn, answer);
    }
    return map;
  };

  // ITEM D4 (147) -- 2026-10-15 brain-line: THE TAKHRIJ MEMORY. A caller that passes `memo` ({get, set}) gets the
  // state a matn had the last time it was looked up (24 h, keyed by the folded matn), so the two modes cannot write
  // two different parentheticals for one hadith in one day (measured: «(ابن ماجه · لم يوقف على حكم)» and
  // «(ابن ماجه · صحيح)» for the same hadith, WP01:23 and WP02:27). A matn found in it makes no call.
  const memo = input.memo && typeof input.memo.get === 'function' && typeof input.memo.set === 'function' ? input.memo : null;
  // (CC45 T1: a state read with the graders' entries is kept under its own key -- a turn that is not asked to read them never takes it, nor the other way round)
  // (CC52 I: `wholeEntries` -- where the graders' entries are read, a ruling of the Irwa read from its whole entry is taken too; its states are kept apart in the same way)
  const wholeEntries = input.graderEntries === true && input.wholeEntries === true;
  // (CC55 T5: `sunanGrades` -- al-Albani's rulings on the Sunan by the hadith's own number are heard where the ladder's graders wrote none; its states too are kept apart)
  const sunanGrades = input.graderEntries === true && input.sunanGrades === true;
  const memoKeys = targets.map((one) => takhrijMemoKey(one.matn) + (input.graderEntries === true ? ':ge' : '') + (wholeEntries ? ':we' : '') + (sunanGrades ? ':sg' : ''));
  const cached = memo ? await Promise.all(memoKeys.map(async (k) => { try { return await memo.get(k); } catch { return null; } })) : targets.map(() => null);
  const asking = targets.filter((_, i) => !cached[i]);
  const first = byMatn(asking.length ? await call(asking.map((one) => one.matn), { bookIds: TAKHRIJ_LADDER_IDS }, 1) : []);
  const states = targets.map((target, i) => {
    if (cached[i]) return { ...cached[i], quotedWhole: target.unquoted !== true, memo: true };
    const state = { seen: [], confirmed: [], candidates: [], rulings: {}, quotedWhole: target.unquoted !== true, ...(input.hadithEnd === true ? { wantNext: true } : {}), ...(input.graderEntries === true ? { graderEntries: true } : {}), ...(wholeEntries ? { whole: { own: foldArabic(target.matn), ruling: '' } } : {}), ...(target.told === true ? { heldWhole: false } : {}) };
    absorbAnswer(state, target.matn, first.get(target.matn));
    return state;
  });

  // ── AND A NARROWED REQUEST MAY CARRY ONE WORD'S VARIANT WITH IT (§٣) ───
  //
  // THE GATE IS THE FIRST ROW OF THE OWNER'S OWN TABLE: «بعدَ أن يُوجَدَ المتنُ في كتابٍ من السلَّمِ
  // مطابقةً تامّة». A matn no ladder book has been shown to carry gets NO variant and no second
  // wording — «الاكتشافُ الأوّلُ للمتن» is in the column he refused, because looking for an
  // unfound narration under a different lafz is the false-ascription door reopened from the side.
  // `state.confirmed` is exactly «found, completely, in a ladder book»: absorbAnswer only puts an
  // id there when the book's own atom carries the matn letter for letter.
  const variantsFor = (index) => (states[index].confirmed.length
    ? lafzVariants(targets[index].matn) : []);
  const rechecking = [];
  for (let index = 0; index < targets.length; index += 1) {
    // ── THE TRIGGER WAS «ONE SHAYKH SHOWED», AND THAT IS WHY IT NEVER FIRED (§٣) ──
    //
    // The owner measured «إنما الأعمال بالنيات» leaving as «(البخاري)» when it is in both books,
    // and asked for the cause by the line. THIS IS THE LINE. The rule fired «متى ظهر أحد الشيخين
    // في النتائج ولم يظهر الآخر» — EXACTLY one of them among the returned rows — and the case it
    // was written for is not the case that happens.
    //
    // MEASURED on the live index on 19 September 2026, wide call, ladder-narrowed, top ten:
    //   «إنما الأعمال بالنيات»      -> six rows of إرواء الغليل, then البيهقي, فتح الباري,
    //                                   التلخيص ×2. NEITHER Shaykh in the ten.
    //   «أحي والداك؟…»              -> إرواء الغليل ×3, الطبراني ×2, النسائي ×2, البخاري (7th).
    //   «الزمها فإن الجنة…»         -> ابن أبي شيبة, السلسلة الضعيفة, أحمد… neither Shaykh.
    // Zero Shaykhs seen is not «one», so the narrowed request was never made — and the narrowed
    // request is the one that answers: asked for the two Ṣaḥīḥs ALONE it returns the narration
    // itself for «أحي والداك» from both books, which is «(متفق عليه)» and was «(لا يثبت مرفوعا)».
    //
    // SO IT FIRES WHENEVER BOTH ARE NOT ALREADY CONFIRMED, and it is still ONE extra call for the
    // whole answer, narrowed to two ids: everything it can add is a Shaykh, and a Shaykh is
    // exactly what «(متفق عليه)» needs proof of. Where both are already in hand it costs nothing.
    if (states[index].memo) continue;  // ITEM D4: the memory already answered this matn
    if (!shaykhaynIncomplete(states[index])) continue;
    rechecking.push({ index, query: targets[index].matn });
    // MEASURED on the live index, 19 September 2026: narrowed to the two Ṣaḥīḥs, «إنما الأعمال
    // بالنيات» returns البخاري twice and مسلم NOT AT ALL — مسلم's own wording is «بالنية». The
    // variant is the second needle and the ONLY tolerance in it is that one word's form.
    for (const query of variantsFor(index)) rechecking.push({ index, query });
  }
  // ── ١١١/٤ · AND THE NARROWED REQUEST IS ONE CALL PER BOOK, TEN ROWS EACH ─────
  //
  // THE ARGUMENT THIS PHASE ALREADY MAKES, CARRIED ONE STEP FURTHER. It exists because «ten
  // globally-best rows are not ten rows per book»: a matn book’s six copies of a narration push
  // a Shaykh off the page, so the ladder-wide call is asked again, narrowed. But narrowing to
  // the two Ṣaḥīḥs TOGETHER leaves exactly the same contest running between those two — ten
  // rows, best globally, shared. The fix for crowding is not a smaller field; it is one field
  // per book.
  //
  // MEASURED on ezik-shamela-20260820, 20 September 2026, narrowed and top ten:
  //
  //   «الصلاة على وقتها»   both books together   10 rows, ZERO carry the matn
  //                          البخاري alone         5 rows, TWO carry it
  //                          مسلم alone            10 rows, zero carry it
  //
  // Ten rows of مسلم that do not carry the matn were taking the page from five rows of
  // البخاري of which two do. The reader was told nothing about a hadith البخاري publishes.
  //
  // AND NOTHING ELSE MOVES. `atomCarriesMatn` is not touched by one character: what widened is
  // the number of CANDIDATES a book may put forward, never what counts as carrying the matn.
  // Phase one is untouched. The trigger is untouched — the calls are made only for matns where
  // `shaykhaynIncomplete` is still true. The matns still go down TOGETHER in the call for one
  // book, so this is one extra call for the whole answer and not one per hadith.
  //
  // MEASURED ON THE OTHER NINE, same index, same day: not one parenthetical changed to a
  // different book, and not one book already in hand was lost. `absorbAnswer` is additive by
  // construction — its own doc says so — so a second answer can only ADD witnesses.
  if (rechecking.length) {
    const queries = [...new Set(rechecking.map((one) => one.query))];
    // CC52 F (2026-12-28; `shaykhaynAtOnce`, the turn's word): the two books are asked the same words and neither request reads the other's answer, so they are asked at once; the answers are read in the order they were.
    const atOnce = input.shaykhaynAtOnce === true ? new Map(SHAYKHAYN_IDS.map((id) => [id, call(queries, { bookIds: [id] }, 2)])) : null;
    for (const bookId of SHAYKHAYN_IDS) {
      const second = byMatn(await (atOnce ? atOnce.get(bookId) : call(queries, { bookIds: [bookId] }, 2)));
      // Absorbed against the QUERY that found it, never against the original: a row is confirmed
      // because its own text carries the words that were asked for, and asking for one thing while
      // checking for another is the near-neighbour mistake `atomCarriesMatn` exists to stop.
      for (const one of rechecking) absorbAnswer(states[one.index], one.query, second.get(one.query));
      // ITEM D4 (147) -- 2026-10-15 brain-line: A SAHIH ATOM CUT BY THE SERVICE STILL CARRIES ITS HADITH. When no Sahih
      // is confirmed and a lower book is, this narrowed answer is read once more with a wider tolerance -- half the
      // matn's words, or its first four words -- before the matn may fall to «لم يوقف على حكم». Measured: Muslim 1164
      // («من صام رمضان ثم أتبعه ستا من شوال…») cut at the 2000-character ceiling no longer carried the asked wording
      // letter for letter, and the hadith left as «(النسائي · لم يوقف على حكم)».
      for (const one of rechecking) {
        const state = states[one.index];
        if (shaykhRowsIn(state.confirmed) > 0 || !state.confirmed.length) continue;
        const answer = second.get(one.query);
        const atoms = answer && Array.isArray(answer.atoms) ? answer.atoms : [];
        const ids = answer && Array.isArray(answer.subjectIds) ? answer.subjectIds : [];
        ids.forEach((id, i) => {
          if (!isShaykhayn(id) || state.confirmed.includes(id) || !tolerantSahihCarries(atoms[i] || '', one.query)) return;
          state.confirmed.push(id);
          state.tolerantSahih = id;
          (state.mawquf || (state.mawquf = [])).push(mawqufNarrator(atoms[i] || '', one.query));
        });
      }
    }
  }

  // ── PHASE THREE · استعلامُ كتبِ الحكمِ المضيَّق (§٣) ────────────────────
  //
  // THE SECOND LEAF THE OWNER OPENED, and it stands on the same argument as the Shaykhayn
  // recheck: ten globally-best rows are not ten rows per book, so a grader that holds the matn
  // loses its place to six copies of a متن book and the reader is told «لم يوقف على حكم» about a
  // ruling that was there to be read. Narrowed to the graders alone, the grader gets its own ten.
  //
  // IT FIRES ON A NARROW STATE AND SPENDS NOTHING ANYWHERE ELSE — see `gradeStillOpen`: a matn
  // already published by a ladder متن book, below the two Ṣaḥīḥs (they need no grade), with no
  // stated ruling yet in hand. A matn nobody published is NOT asked, which is §٣'s first row
  // again; and because an outlet is already confirmed, nothing this phase can add is able to
  // reach «(لا يثبت مرفوعا)» — that branch of `composeParenthetical` is only for a matn with no
  // متن book at all.
  // ── ١١١/٤ · AND THIS PHASE IS *NOT* SPLIT PER BOOK, BECAUSE IT WAS MEASURED ────
  //
  // The same question was put to the five graders that the Ṣaḥīḥayn recheck answers yes to:
  // do a grader’s rows push another grader off the ten? MEASURED on ezik-shamela-20260820,
  // 20 September 2026, over ten matns — four established, four the owner’s own denial witnesses,
  // two silent:
  //
  //   graders found, all five asked together      23
  //   graders found, one call per grader          23      — ZERO gained, on every matn
  //
  // Not one row was crowded out, and the reason is visible in the counts: the graders answer
  // FEWER rows than the cap on these queries (one, two, five, seven) where the two Ṣaḥīḥs answer
  // ten. There is no contest for a page nobody fills. Splitting would multiply this phase’s
  // calls by five and buy nothing, so it is left exactly as it is.
  const ruling = [];
  for (let index = 0; index < targets.length; index += 1) {
    if (states[index].memo) continue;  // ITEM D4: the memory already answered this matn
    if (!gradeStillOpen(states[index])) continue;
    ruling.push({ index, query: targets[index].matn });
    for (const query of variantsFor(index)) ruling.push({ index, query });
  }
  if (ruling.length) {
    // CC55 T5: beside it, in the same tick, the books that rule on the Sunan hadith by hadith are asked the hadith's own words (no variant of them)
    const sunan = sunanGrades ? call([...new Set(ruling.map((one) => targets[one.index].matn))], { bookIds: SUNAN_GRADED_IDS }, 4) : null;
    const third = byMatn(await call([...new Set(ruling.map((one) => one.query))],
      { bookIds: RULING_BOOK_IDS }, 3));
    if (sunan) { const fourth = byMatn(await sunan); for (const { index } of ruling) states[index].sunan = rulingFromSunan(fourth.get(targets[index].matn), targets[index].matn, { fold: foldArabic, alone: rulingAlone }); }
    for (const one of ruling) absorbAnswer(states[one.index], one.query, third.get(one.query));
  }
  // ITEM D4: what was found is kept for the day (only a matn some ladder book carries; a search that found nothing,
  // or failed, is asked again next time).
  if (memo) {
    await Promise.all(targets.map(async (target, i) => {
      if (cached[i] || !states[i].confirmed.length) return;
      const { memo: _ignored, ...snapshot } = states[i];
      try { await memo.set(memoKeys[i], snapshot); } catch { /* the memory is an addition; its failure changes nothing written */ }
    }));
  }

  const problems = [];
  const entries = [];
  // Rewritten back to front, so an earlier replacement cannot move a later offset. The dropped
  // duplicates travel in the SAME descending walk for that one reason: they are edits to the
  // same string, and a separate pass over them would be a pass over stale offsets.
  const edits = [
    ...targets.map((target, index) => ({ kind: 'target', start: target.start, target, index })),
    ...duplicates.map((card) => ({ kind: 'duplicate', start: card.start, card })),
  ].sort((a, b) => a.start - b.start);
  let out = original;
  for (let step = edits.length - 1; step >= 0; step -= 1) {
    const edit = edits[step];
    if (edit.kind === 'duplicate') {
      // §٢ — THE CARD GOES, AND WITH IT THE LINE IT STOOD ON. Its own newline is taken so the
      // answer does not keep a blank line where a repetition used to be; the prose on either
      // side is not touched by one character.
      const card = edit.card;
      let from = card.start;
      let to = card.end;
      if (out.slice(to, to + 1) === '\n') to += 1;
      else if (from > 0 && out.slice(from - 1, from) === '\n') from -= 1;
      out = out.slice(0, from) + out.slice(to);
      problems.push(TAKHRIJ_DUPLICATE_DROPPED);
      entries.push({
        matn: card.matn,
        parenthetical: '',
        companion: '',
        from: 'card',
        rewritten: false,
        dropped: true,
        declined: 'duplicate_of_prose',
      });
      continue;
    }
    const { index } = edit;
    const target = edit.target;
    const state = states[index];
    // ITEM D4 (147) -- 2026-10-15 brain-line: a Sahih confirmed by the wider reading is written, and the lower
    // collector that carried the whole wording after it («(مسلم، والنسائي)») -- never «لم يوقف على حكم».
    const parenthetical = bracketsOf(state, input.twoGraders === true, input.sahihAlone === true);
    // THE TWO FENCES, HOISTED ABOVE EVERY EXIT. The deferred slot and §٢'s window are bounded by
    // the same two neighbours, and computing them once here is what lets an exit that writes NO
    // parentheses still dissolve a card across exactly the span the writing exits use.
    const floor = index > 0 ? targets[index - 1].end : 0;
    const ceiling = index + 1 < targets.length
      ? Math.max(target.end, targets[index + 1].leadStart) : -1;
    const isCard = target.kind === 'card';
    // ── §١ · THE CARD BECOMES PROSE AT EVERY EXIT, NOT ONLY AT THE ONE THAT WRITES ──
    //
    // WHAT THE OWNER READ ON HIS OWN PREVIEW ON 19 September, standing over the Prophet's words:
    //
    //     نص منقول
    //     سُئِلَ النَّبِيُّ صَلَّى اللهُ عَلَيْهِ وَسَلَّم: أَيُّ الْعَمَلِ أَفْضَلُ؟ قَالَ: الصَّلَاةُ عَلَى وَقْتِهَا…
    //
    // «نص منقول» is the fourth of the four confidence marks he ordered removed on 18 September,
    // and on 14 September he had already ruled by name that putting it over a hadith of the
    // Prophet ﷺ is an error in itself. It is written nowhere in this module: it is
    // `NEUTRAL_HADITH_LABEL` in app.jsx, the heading `HadithCard` prints whenever a SURVIVING
    // `<hadith>` card carries neither a narrator nor a ruling. So a card that survives this pass
    // is the whole of the defect, and the only place a card can survive is an exit that declines.
    //
    // AND THE PREVIOUS REVISION'S REASONING IS OVERTURNED HERE RATHER THAN SOFTENED. It read §١
    // of the silence order — «المتنُ يخرجُ عاريًا كما كانَ قبلَ بنائِنا» — as covering the card's own
    // `narrator` and `ruling` attributes too, and left the block standing in order to keep them.
    // The owner has now measured what that ships and ruled the other way: the mark may not reach
    // a reader's eye above a prophetic matn «بحال». The letters of the MATN are still untouched —
    // the block becomes «<المتن>» with nothing added to it and nothing taken out — which is the
    // half of «كما كانَ قبلَ بنائِنا» that was always about the narration rather than about a heading.
    const dissolveBare = () => {
      const body = composeHadith({ companion: '', prayer: '', matn: target.matn, parenthetical: '' });
      out = out.slice(0, Math.max(target.leadStart, floor)) + body + out.slice(target.end);
    };
    // ── §١ · THE SEARCH FAILED, SO NOT ONE CHARACTER IS WRITTEN ───────────
    //
    // THE OWNER'S RULE, and it is the highest item of his order of 19 September: «وفشلُ البحثِ
    // ⟸ لا يُحقَنُ شيءٌ ألبتّة. المتنُ يخرجُ عاريًا كما كانَ قبلَ بنائِنا، ولا يُحذَفُ منه حرفٌ
    // ولا يُغيَّر.» Nothing is written HERE rather than something gentler being written: he
    // forbade the gentler wording too — «السكوتُ هو المطلوبُ بعينِه» — because any mark in this
    // position tells the reader something this pass did not measure.
    //
    // AND THE CARD STILL DISSOLVES HERE — `dissolveBare` above carries the ruling that overturned
    // the opposite reading. NOTHING IS WRITTEN: the block becomes the matn it already held, in
    // guillemets, with no parentheses, no Companion, and not one letter added or removed.
    if (parenthetical.silent) {
      problems.push(TAKHRIJ_SILENT);
      if (isCard) dissolveBare();
      entries.push({
        matn: target.matn,
        parenthetical: '',
        companion: '',
        subjectIds: state.confirmed,
        rulingsByBook: rulingsByBook(state),
        head: target.head === true,
        sourced: false,
        ruled: false,
        silent: true,
        from: target.kind,
        dissolved: isCard,
        rewritten: isCard,
        declined: 'search_found_nothing',
      });
      continue;
    }
    // ITEM D1-B (136) -- 2026-10-15 brain-line: ESTABLISHED ONLY AS A COMPANION'S WORDS, ASCRIBED TO THE PROPHET ﷺ.
    // Measured (side-brain-line-2026-10-15/side/t136.md, WP06:41): «يا أهل مكة لا تقصروا…» -- Ibn Abbas's words --
    // went out under «أن النبي صلى الله عليه وسلم قال» with a bracket. When every atom that carries the matn gives it
    // to a Companion, this target (a matn the prose gives to the Prophet ﷺ) is NOT sourced: nothing is written, and
    // the sentence goes (the owner's ruling of 25 September; lib/prophetic-claims.js dropUnconfirmedProphetic, and
    // BW2's unsupported_matn).
    const mawqufOn = Array.isArray(state.mawquf) && state.mawquf.length && state.mawquf.every(Boolean) ? state.mawquf[0] : '';
    if (mawqufOn) {
      if (isCard) dissolveBare();
      entries.push({
        matn: target.matn, parenthetical: '', withheld: parenthetical.text, companion: '', subjectIds: state.confirmed,
        sourced: false, ruled: false, from: target.kind, dissolved: isCard, rewritten: isCard,
        declined: 'mawquf_as_marfu', mawqufOn,
      });
      continue;
    }
    // ── §٢ · AND A NAME THE PROSE ALREADY WROTE IS NOT ARGUED WITH ────────
    // `statedAttributionNear` holds the whole of the reasoning. Here it costs the parentheses and
    // nothing else: a CARD still dissolves, because a reader who is owed the attribution his own
    // answer already gives him is owed it as prose and not under a «نص منقول» heading.
    const stated = statedAttributionNear(original, target, floor, ceiling, input.creditedTo === true); // (CC55 R1: `creditedTo`)
    // ── [111-b4b-60] · A DENIAL IS NOT A COMPETING CREDIT ──────────────────────────────────────
    // MEASURED at eca359e (e55-nothing-proved-whole): «حديث «اطلبوا العلم ولو بالصين» رواه البخاري ومسلم…»
    // — the grader's ruling «(لا يثبت مرفوعا)» was WITHHELD because the prose had named books, the seal then
    // cut that credit (no page proves it), and what reached the reader was «حديث «اطلبوا العلم ولو بالصين».»:
    // a fabricated matn framed as a hadith with nothing said about it. §٢'s rule is about not ARGUING with a
    // credit the prose already gave; «لا يثبت مرفوعا» credits no book — it is the library's own ruling that
    // the matn is not the Prophet's ﷺ (b34), and it is written even where the prose named books.
    if (stated && parenthetical.text === NOT_RAISED) {
      problems.push(TAKHRIJ_PROSE_ATTRIBUTION);
    } else if (stated) {
      problems.push(TAKHRIJ_PROSE_ATTRIBUTION);
      if (isCard) dissolveBare();
      entries.push({
        matn: target.matn,
        parenthetical: '',
        // What WOULD have been written, so the record beside the answer shows the pass had an
        // answer and withheld it — and shows the two side by side for whoever reads the log.
        withheld: parenthetical.text,
        proseAttribution: stated,
        // [111-e55] — and what the library proved for THIS matn goes to the seal, so the prose's own
        // credit is kept as far as the atoms carry it and no further (see `proseProofFor`).
        proseProof: proseProofFor(state, parenthetical),
        companion: '',
        subjectIds: state.confirmed,
        sourced: false,
        ruled: false,
        from: target.kind,
        dissolved: isCard,
        rewritten: isCard,
        declined: 'prose_states_attribution',
      });
      continue;
    }
    // AND «(لا يثبت مرفوعا)» IS NOW A RULING THAT WAS FOUND, not a search that failed: it is
    // reached only through a ladder grader's stated ruling (lib/takhrij-ladder.js). The code
    // keeps its name because it names what the READER is told — «this is not established» —
    // and `TAKHRIJ_SILENT` above is the one that means «we found nothing».
    const denied = parenthetical.text === NOT_RAISED;
    if (denied) problems.push(TAKHRIJ_UNSOURCED);
    // ── THE COMPANION NEEDS TWO BOOKS, AND SAYS SO WHEN HE HAD ONE ───────
    const agreed = agreedCompanion(state.candidates);
    if (!agreed.name && state.candidates.length) problems.push(TAKHRIJ_COMPANION_UNCONFIRMED);
    // ── A DENIAL TAKES NO COMPANION ────────────────────────────────────────
    // Putting a Companion in front of a sentence that says exactly «this is not established»
    // asserts a narration in the same breath as denying it. The name is dropped with it.
    // ORDER 51 item 8 (the owner's decision 8): the Companion's opener is not written in front of a matn when the sentence ALREADY names him before the lead-in. MEASURED (the 3 Oct production run, answer 16): «والثاني أن ابن عمر هو
    // راوي حديث «فإن غم عليكم فاقدروا له»» went out as «… هو راوي حديث عن ابن عمر رضي الله عنهما: «…»» (the same at the head of order 49): the opener names a man the sentence has just named, and where the model wrote «عن النبي ﷺ» it took that frame's place.
    const nameKey = foldArabic(agreed.name);
    // ...in THIS sentence: from the last full stop, question mark, exclamation mark or line break before the lead-in (measured on the forty: a name in the sentence BEFORE is not a name in this one).
    const headText = String(original).slice(floor, target.leadStart);
    const sentenceHead = headText.slice(Math.max(headText.lastIndexOf('.'), headText.lastIndexOf('؟'), headText.lastIndexOf('!'), headText.lastIndexOf("\n")) + 1);
    // ORDER 52 item 1 (the owner's decision): ...and not when the line straight before the matn's own line is a frame that names him and ends in «قال:» (blank lines between do not count as a line). MEASURED (the 3 Oct preview, answer 9):
    // «وعن أبي هريرة رضي الله عنه أن رسول الله صلى الله عليه وسلم قال:» and on the next line «عن أبي هريرة رضي الله عنه: «لو يعلم الناس …»» — the opener was written over the second line's own lead-in. Only when nothing but the lead-in
    // stands before the matn on its line; a line that names another man, or does not end in «قال:», is not such a frame.
    const lineStart = String(original).lastIndexOf("\n", target.leadStart - 1) + 1;
    // ORDER 52B item 2: ...and the same when the second line opens with the bare word «حديث» (not replaced by the opener, which is written before it): «حديث «…»» under «…قال:».
    const lineHead = String(original).slice(lineStart, target.leadStart).trim();
    const lineHeadBlank = lineHead === '' || /^(?:و)?(?:ال)?حديث\s*:?$/u.test(foldArabic(lineHead));
    const aboveText = String(original).slice(Math.max(floor, 0), lineStart).replace(/\s+$/u, '');
    const frameAbove = aboveText.slice(aboveText.lastIndexOf("\n") + 1);
    const framedAbove = lineHeadBlank && nameKey !== '' && /قال\s*:$/u.test(frameAbove.trim())
      && (' ' + foldArabic(frameAbove) + ' ').includes(' ' + nameKey + ' ');
    const namedBefore = framedAbove || (nameKey !== '' && (' ' + foldArabic(sentenceHead) + ' ').includes(' ' + nameKey + ' '));
    // CC34 T1: ...and not where the lead-in it would replace does not open its clause (`leadOpensItsClause`, read at the place the write would
    // begin: the lead-in, or the end of the matn before it). The opener is declined as it is declined with no Companion in hand: the writer's own
    // lead-in and the matn stay and the parenthetical is written after the matn. Only where the caller hands the word (an adult's turn, the switch
    // CC34_T_LEAD_WHOLE) and an opener is in hand; a card is a block of its own and is not read here.
    const leadGoverned = input.leadWhole === true && !denied && !namedBefore && agreed.name !== '' && !isCard
      && !leadOpensItsClause(original, Math.max(target.leadStart, floor));
    const named = denied || namedBefore ? { name: '', prayer: '', books: 0 } : leadGoverned ? { name: '', prayer: '', books: 0 } : agreed;
    const sentence = composeHadith({
      companion: named.name, prayer: named.prayer, matn: target.matn, parenthetical: parenthetical.text,
    });
    if (carriesIsnad(sentence)) {
      // Refuse the rewrite rather than ship a chain — and a CARD still dissolves, because
      // dissolving adds no chain: the body written is the body the card already held. What is
      // refused is the Companion's opener and the parentheses, the only two things this pass
      // would have ADDED to it.
      problems.push(TAKHRIJ_ISNAD_REFUSED);
      if (isCard) dissolveBare();
      entries.push({
        matn: target.matn, parenthetical: parenthetical.text, companion: '',
        from: target.kind, dissolved: isCard, rewritten: isCard, declined: 'isnad_showing',
      });
      continue;
    }
    // ── WHERE THE PARENTHESES MAY STAND, BEFORE ANYTHING IS WRITTEN (§٣) ──
    // The ceiling is the next matn's own lead-in: a deferred parenthetical that crossed it would
    // attach itself to somebody else's hadith. It can never be earlier than this matn's end, so a
    // pair of matns inside one sentence declines rather than guesses. It is computed above now,
    // together with the floor, because §٢'s window is fenced by those very same two neighbours.
    // CC40 H3: where the hadith goes on after its span as a confirmed book has it, the brackets stand at its end (asked for by the caller: `hadithEnd`)
    // A HADITH THAT GOES ON IN A SPAN THIS PASS READS AS A MATN OF ITS OWN IS ONE HADITH: where the matn before this one runs, by its book's own words,
    // through this matn's whole span, and both would carry the same brackets, this span writes none -- the matn before carries them at the hadith's end
    // (the loop walks from the last matn to the first: nothing has been written before this span yet, and nothing is written here).
    if (input.hadithEnd === true && !isCard && index > 0 && targets[index - 1].kind !== 'card') {
      const before = states[index - 1];
      const beforeText = bracketsOf(before, input.twoGraders === true, input.sahihAlone === true).text;
      const through = beforeText && beforeText === parenthetical.text ? hadithEndAfter(original, targets[index - 1], before.next, ceiling, { pastStop: input.pastStop === true }) : null;
      if (through && through.at >= target.end) {
        state.sameHadith = true;
        entries.push({ matn: target.matn, parenthetical: '', withheld: parenthetical.text, companion: '', subjectIds: state.confirmed, sourced: parenthetical.sourced, ruled: parenthetical.ruled === true, from: target.kind, rewritten: false, goesOn: true });
        continue;
      }
    }
    // (the fence of this matn's own run: past a next matn that is this same hadith going on, to that matn's own fence)
    const runFence = index + 1 < targets.length && states[index + 1].sameHadith === true ? (index + 2 < targets.length ? Math.max(targets[index + 1].end, targets[index + 2].leadStart) : -1) : ceiling;
    const slot = (input.hadithEnd === true && !isCard ? hadithEndAfter(original, target, state.next, runFence, { pastStop: input.pastStop === true }) : null) || parentheticalSlot(original, target, ceiling);
    if (!slot) {
      // «متنٌ بلا تخريجٍ أهونُ من جملةٍ مكسورة» — the parentheses are declined and the matn stays
      // exactly as the model wrote it. A CARD still dissolves: a card is a block of its own and
      // has no running sentence to break, so §١'s ruling and this one never meet.
      problems.push(TAKHRIJ_NO_SLOT);
      if (isCard) dissolveBare();
      entries.push({
        matn: target.matn, parenthetical: parenthetical.text, companion: '',
        sourced: parenthetical.sourced, from: target.kind, dissolved: isCard,
        rewritten: isCard, declined: 'no_safe_slot',
      });
      continue;
    }
    // CC52B H: a hadith told as a story is the text's own telling: the brackets are added at its end, and no mark, no Companion and no letter besides
    if (input.told && state.heldWhole === false) { entries.push({ matn: target.matn, parenthetical: '', withheld: parenthetical.text, companion: '', sourced: false, from: target.kind, rewritten: false, declined: 'told_not_held_whole' }); continue; }
    if (input.told) { out = out.slice(0, slot.at) + ` (${parenthetical.text})` + out.slice(slot.at); entries.push({ matn: target.matn, parenthetical: parenthetical.text, companion: '', subjectIds: state.confirmed, sourced: parenthetical.sourced, ruled: parenthetical.ruled === true, from: target.kind, rewritten: true, at: slot.at }); continue; }
    // The lead-in goes ONLY when the Companion replaces it — and never further back than the
    // end of the matn before it, so two hadiths in one sentence cannot be spliced into one.
    // A CARD's `leadStart` is the card's own opening tag, so the block goes whole either way.
    const at = (named.name || isCard)
      ? Math.max(target.leadStart, floor) : target.start;
    // CC34 T2: the decline is counted here, where something is written without the opener -- one closed word among this pass's problems.
    if (leadGoverned) problems.push(TAKHRIJ_LEAD_GOVERNED);
    // THIRD ORDER, STEP 4-أ — MEASURED on the preview: «…آخر عهده بالبيت»عن ابن عباس رضي الله
    // عنهما: «…» (متفق عليه)». The opener replaced a lead-in that sat flush against the matn before
    // it, and nothing put the space back. An opener that follows anything but whitespace or the
    // start of the text is written with one space in front of it — whitespace only, no letter.
    const gap = named.name && at > 0 && !/\s/u.test(out[at - 1]) ? ' ' : '';
    if (slot.deferred) {
      // The parentheses first, because they stand AFTER the matn: inserting them cannot move the
      // offsets of the replacement below, while the replacement would move theirs.
      out = out.slice(0, slot.at) + ` (${parenthetical.text})` + out.slice(slot.at);
      const body = composeHadith({
        companion: named.name, prayer: named.prayer, matn: target.matn, parenthetical: '',
      });
      out = out.slice(0, at) + gap + body + out.slice(target.end);
    } else {
      out = out.slice(0, at) + gap + sentence + out.slice(target.end);
    }
    // BATCH 4 [b23] — the form of weakening before a hadith the library just proved sound.
    const tamrid = strengthenTamrid(out, floor, at, parenthetical);
    if (tamrid.changed) out = tamrid.text;
    entries.push({
      tamridStrengthened: tamrid.changed,
      matn: target.matn,
      parenthetical: parenthetical.text,
      companion: named.name,
      companionBooks: named.books || 0,
      companions: denied ? [] : provedCompanions(state.candidates, named.name),
      subjectIds: state.confirmed,
      sourced: parenthetical.sourced,
      ruled: parenthetical.ruled === true,
      // ── AND WHO RULED, WHEN THE READER IS TOLD «لا يثبت مرفوعا» (§١/٤) ───
      // The parentheses carry the RULING and never the ruler's name — the owner's shape has no
      // room for it there — so the record beside the answer carries him instead. A denial with
      // this field empty is a denial nobody made, which is precisely what the guard's new row
      // refuses to let out.
      ruledBy: String(parenthetical.ruledBy || ''),
      grade: parenthetical.grade || null,
      ...(parenthetical.twoGraders ? { twoGraders: parenthetical.twoGraders } : {}), // (CC46 G1: the two graders' words the brackets carry)
      rulingsByBook: rulingsByBook(state),
      head: target.head === true,
      // Where the parentheses went, so a guard reads the ruling and not only its effect.
      from: target.kind,
      deferred: slot.deferred === true,
      // CC40 H3: the brackets stand past the first span, at the hadith's end; `through` is the hadith as the reply tells it up to them (the matn and the
      // going-on words the walk kept beside the book's own): what the brackets' credit is proved of, for a caller's lock that reads a credit beside the
      // LAST quotation before it (a going-on span too short to be a matn of its own has no entry here)
      ...(slot.goesOn === true ? { goesOn: true, through: original.slice(target.start, slot.at) } : {}),
      // ── WHAT THE DELIVERY SEAL IS OWED (api/ask.js:1049) ─────────────────
      // «(متفق عليه)» is the ONE string this pass writes that lib/takhrij-lock.js reads as an
      // attribution, and that lock drops any sentence whose attribution no fetched page carries.
      // The pages that carry THIS one are the ladder rows the library just confirmed, so they are
      // handed over by name. Nothing else travels: no atom text, and no name for a parenthetical
      // this pass did not write.
      sealProof: parenthetical.text === AGREED_UPON
        ? state.confirmed.map((id) => (ladderRowFor(id) || {}).display).filter(Boolean)
        : [],
      rewritten: true,
      // CC34 T2: the opener was declined and the rest written -- NOT `declined`, which says nothing at all was written for the matn.
      ...(leadGoverned ? { openerDeclined: TAKHRIJ_LEAD_GOVERNED } : {}),
    });
  }
  entries.reverse();
  // ١١١/٣ · THE CAP’S OWN RECORDS, AND ITS CODE, ADDED AFTER THE WALK. `problems` is a list
  // of codes and `entries` a list of records; appending here rather than inside the walk keeps
  // the rewritten text byte-identical to what it was before this change, which is the whole
  // claim of ١١١/٣: three traces and ZERO behaviour.
  if (overCap.length) {
    problems.push(TAKHRIJ_CAP_REACHED);
    entries.push(...overCap);
  }
  // ── AND THE PASS COUNTS ITSELF, IN FOUR NUMBERS AND NOTHING ELSE ──────────
  // NO `console.log` IS ADDED TO THIS MODULE. It has none today and keeps none: the counts ride
  // back on the return value and api/ask.js prints them at the seat that already prints
  // `[takhrij]`. That is also what keeps them out of a guard’s way — the module stays drivable
  // with no logger in the process.
  //
  // AND NOT ONE OF THE FOUR IS DERIVED FROM ANYTHING THE READER TYPED. `found` is how many
  // quoted matns the ANSWER held, `examined` how many were looked up, `dropped` how many the cap
  // refused, `emitted` how many left this pass wearing parentheses. Four integers.
  const trace = {
    found: found.targets.length,
    examined: targets.length,
    dropped: overCap.length,
    emitted: entries.filter((entry) => entry.parenthetical).length,
  };
  // THIRD ORDER, STEP 4-ب — MEASURED on the preview: ««رفع القلم عن ثلاثة…»» and then a line
  // opening «، والعبد لا يلزمه الحج…». The reviewer sets a card on a line of its own; when this pass
  // dissolves the card into its matn, the clause that followed it keeps the comma it opened on.
  // A line or a sentence never opens on a comma: the comma rejoins the line before it, and after
  // an end mark it goes. Whitespace and that one separator only; no word is touched. Applied only
  // to what this pass changed, so an untouched answer stays byte-identical.
  if (out !== original) {
    out = out
      .replace(/\n[ \t]*[،,][ \t]*/gu, '، ')
      .replace(/([.؟!])[ \t]*[،,][ \t]*/gu, '$1 ');
  }
  // BATCH 4 [b27] — a question about the grade, the grader or the source is answered first.
  // [111-b27b] — and the head speaks of the text the reader asked about, and of nothing else.
  const head = await headForTheAskedText(input, entries, callFailures, gradingHead(input.question, entries, callFailures));
  if (head) out = head + '\n\n' + out;
  return { text: out, applied: out !== original, problems: [...new Set(problems)], entries, trace, callFailures, reason: 'applied', gradingHead: head };
}

// ── BATCH 4 [b27] · A QUESTION ABOUT THE GRADE AND THE SOURCE HAS A HEAD ──────────────────────
// MEASURED on the owner's battery (EZIK-SIDE-111-HANDOFF-2026-09-21-B row ٢٧): the ḥāʾiḍ question
// asked for the grade and came back with none; «طلب العلم» asked «ومن حكم عليه؟» and nobody was
// named; and at 92d3c7d «الطهور شطر الإيمان من رواه؟» was not answered. The parentheses were written
// beside the matn, deep in the answer, or not at all — and the question itself was never answered.
// The owner's contract: such a question is answered FIRST by what the library proved — the book,
// and the grade with the ladder grader who wrote it — or by saying plainly that the library did not
// prove it; never a denial that it exists; a split verdict is said split, with its graders, and
// nothing is preferred.
//
// THE HEAD IS BUILT ONLY FROM THIS PASS'S OWN RECORD of the one matn the answer carries: the text
// between its parentheses, the grade and the grader books the atoms wrote. It is written without a
// verb of transmission («أخرجه»، «رواه») because lib/takhrij-lock.js reads those as attributions to
// be proved by a page, and a head the seal deleted would be a head the reader never saw — the same
// reason the parentheses carry no verb. NARROW ON PURPOSE: one matn only (with several, each already
// carries its own parentheses and a head would have to choose), no head where the prose already
// states its own attribution or the pass declined to write, and no «not proved» head where a library
// call failed — a failure is not a search that found nothing.
const WHO_OR_GRADE_WORDS = ['من رواه', 'من أخرجه', 'من خرجه', 'من حكم عليه', 'من صححه', 'من ضعفه', 'درجته',
  'درجتها', 'درجة الحديث', 'تخريجه', 'تخريجها', 'ما صحته', 'ما صحتها', 'هل حديث', 'هل يصح', 'هل صح', 'هل ثبت',
  'هل يثبت'];
const WHO_OR_GRADE_RE = new RegExp('(?<![\\u0621-\\u064A])[وف]?' + alternation(WHO_OR_GRADE_WORDS) + '(?![\\u0621-\\u064A])', 'u');
export function asksGradeOrSource(question) {
  const q = String(question == null ? '' : question);
  return !!q.trim() && (asksForGrading(q) || WHO_OR_GRADE_RE.test(q));
}
function rulingsByBook(state) {
  const out = [];
  const rulings = state && state.rulings ? state.rulings : {};
  for (const id of (state && state.confirmed) || []) {
    const row = ladderRowFor(id);
    if (!row || !row.grader) continue;
    for (const word of Array.isArray(rulings[id]) ? rulings[id] : []) {
      if (!out.some((x) => x.by === row.display && x.word === String(word))) out.push({ by: row.display, word: String(word) });
    }
  }
  return out;
}
const books = (list) => list.join(' و');
// ── [111-e55] · THE PROSE'S CREDIT IS HELD TO WHAT THE LIBRARY PROVED ─────────────────────────
// MEASURED on the owner's battery (EZIK-111-FIXROUND-REPORT-2026-09-22, question 10): the whole answer
// was «حديث «الكلمة الطيبة صدقة» رواه البخاري ومسلم …». This pass found «البخاري» in the library and
// withheld its parentheses because the prose had already credited the matn (§٢ above); the seal found
// no page carrying «رواه البخاري ومسلم», condemned the sentence, and b26 took the matn with it — and
// the reader got nothing. Question 1 lost «رواه البخاري ومسلم» the same way and kept a bare matn.
// THE OWNER'S RULING (fix round 2, item ١): the books whose OWN atoms carried this matn travel to the
// seal, which keeps the prose's credit as far as they reach and cuts what goes beyond them. Nothing
// is added: no book the prose did not name, and no parentheses beside the prose. A grader is not a
// مخرّج and is not handed over; a matn the ladder ruled not raised hands over nothing.
function proseProofFor(state, parenthetical) {
  if (!parenthetical || parenthetical.text === NOT_RAISED) return [];
  const out = [];
  for (const id of (state && state.confirmed) || []) {
    const row = ladderRowFor(id);
    if (row && !row.grader && !out.includes(row.display)) out.push(row.display);
  }
  return out;
}
export const GRADING_HEAD_NOT_PROVED = 'لم تُثبت المكتبة تخريج هذا الحديث في كتب السنة التي بحثنا فيها، وليس في ذلك نفيٌ لوجوده.';
export function gradingHead(question, entries, callFailures = []) {
  if (!asksGradeOrSource(question)) return '';
  const own = (Array.isArray(entries) ? entries : []).filter((e) => e.declined !== 'over_matn_cap');
  if (own.length !== 1) return '';
  const e = own[0];
  const by = Array.isArray(e.rulingsByBook) ? e.rulingsByBook : [];
  const words = [...new Set(by.map((x) => x.word))];
  const split = words.length > 1
    ? 'والحكم عليه مختلف: ' + words.map((w) => w + ' في ' + books(by.filter((x) => x.word === w).map((x) => x.by))).join('، و')
    : '';
  if (e.silent) {
    if (split) return split.replace(/^و/u, '') + '.';
    return Array.isArray(callFailures) && callFailures.length ? '' : GRADING_HEAD_NOT_PROVED;
  }
  if (e.declined || !e.parenthetical) return '';
  const p = asTabled(String(e.parenthetical)); // (CC56 K10: of the two books called "Sahih" the head says what it said)
  const graders = String(e.ruledBy || '').split('، ').filter(Boolean);
  // R5 — every head opens with TAKHRIJ_LADDER_HEAD (lib/policy/takhrij-disclosure.js), so the
  // disclosure tail can recognise a grade this pass proved and stand down instead of denying it.
  if (p === AGREED_UPON) return TAKHRIJ_LADDER_HEAD + 'البخاري ومسلم.';
  if (p === 'البخاري' || p === 'مسلم') return e.head ? '' : TAKHRIJ_LADDER_HEAD + p + '.';
  if (p === NOT_RAISED) {
    return 'الحديث لا يثبت مرفوعا إلى النبي صلى الله عليه وسلم'
      + (graders.length && e.grade ? '، والحكم عليه في ' + books(graders) + ': ' + e.grade : '') + '.';
  }
  const [outlet, grade] = p.split(' · ');
  // CC46 G1: where the brackets name two graders, the head says what it said of that hadith: each word with its book
  if (e.twoGraders && outlet && split) return TAKHRIJ_LADDER_HEAD + outlet + '، ' + split + '.';
  if (!outlet || !grade) return '';
  if (grade === NO_RULING) return TAKHRIJ_LADDER_HEAD + outlet + '، ' + (split || 'ولم تُثبت المكتبة حكمًا عليه') + '.';
  if (!graders.length) return '';
  return TAKHRIJ_LADDER_HEAD + outlet + '، والحكم عليه في ' + books(graders) + ': ' + grade + '.';
}

// ── [111-b27b] · THE HEAD SPEAKS OF THE TEXT THAT WAS ASKED ABOUT, AND OF NOTHING ELSE ─────────
// MEASURED on the owner's battery (the batch-4 preview 7f671f7, 22 Sep, question 2): «حديث «خير الأسماء ما
// حمد وعبد» هل له أصل؟» opened on «تخريج الحديث: أبو داود، ولم تثبت المكتبة حكما عليه.» The one matn in
// the answer was ANOTHER hadith («أحب الأسماء إلى الله عبد الله وعبد الرحمن…»), and b27 headed the answer
// with that matn's book — the asked text credited to a book that does not narrate it.
// THE OWNER'S CONTRACT: the head speaks of the text quoted in the question alone. Where the answer's one
// matn is that text by the rule this pass already matches two matns with (`sameMatn`), the head is
// b27's, byte for byte. Where it is not, the asked text is looked up on its own, through the same one
// lookup, and the head says what the library proves for it, or «لم تُثبت المكتبة هذا اللفظ…» — never a
// denial, and never the book of another matn. The other matn keeps its parentheses where they stand.
// A question that quotes nothing, and an answer whose head b27 did not write, are b27's exactly.
export const GRADING_HEAD_LAFZ_NOT_PROVED = 'لم تُثبت المكتبة هذا اللفظ في كتب السنة التي بحثنا فيها، وليس في ذلك نفيٌ لوجوده.';
/**
 * FIX 48 item 6 · THE HEAD OF A GRADE QUESTION, ASKED FOR ON ITS OWN. The question asks the grade, the grader or the source, it quotes a text and a
 * lookup exists: the head is built from the TEXT ASKED ABOUT (gradingHead, or «لم تُثبت المكتبة هذا اللفظ…» for a lafz no ladder book carries), by exactly
 * what applyTakhrij did at its no_matn exit (row 58). A failed library call is not a search that found nothing: it writes nothing. This is that
 * computation lifted whole, so the adult path (before-writing v2), whose answer the whole-answer pass never reaches, can ask for it BEFORE the writer
 * starts. Returns null when no head applies.
 * @returns {Promise<{head:string, callFailures:Array}|null>}
 */
export async function gradingHeadForQuestion(input = {}) {
  // CC45 T1: `bothReadings` -- the one call answers twice over the same lookups: the head as it is, and `entries`, the head with the graders' own entries read
  if (input.bothReadings === true) {
    const [asIs, entries] = await Promise.all([gradingHeadForQuestion({ ...input, bothReadings: false }), gradingHeadForQuestion({ ...input, bothReadings: false, graderEntries: true })]);
    return asIs || entries ? { head: '', callFailures: [], ...asIs, entries } : null;
  }
  if (!takhrijDecision(input.env || process.env).enabled) return null;
  const asked = askedText(input.question);
  if (!(asked && asksGradeOrSource(input.question) && typeof input.lookup === 'function')) return null;
  const alone = await applyTakhrij('قال رسول الله صلى الله عليه وسلم: «' + asked + '».', { env: input.env, lookup: input.lookup, ...(input.graderEntries === true ? { graderEntries: true } : {}), ...(input.wholeEntries === true ? { wholeEntries: true } : {}), ...(input.sunanGrades === true ? { sunanGrades: true } : {}) });
  const said = gradingHead(input.question, alone.entries || [], alone.callFailures || []);
  const head = said === GRADING_HEAD_NOT_PROVED ? GRADING_HEAD_LAFZ_NOT_PROVED : said;
  return head ? { head, callFailures: alone.callFailures || [] } : null;
}
/** Does a head of the asked text apply to this question at all (no lookup, no cost)? The same two conditions as the function above. */
export function asksGradeOfQuotedText(question) {
  return !!askedText(question) && asksGradeOrSource(question);
}
function askedText(question) {
  const found = String(question == null ? '' : question).match(new RegExp(QUOTE_RE.source, 'u'));
  return found ? String(found[1] || found[2] || '').trim() : '';
}
async function headForTheAskedText(input, entries, callFailures, head) {
  if (!head) return head;
  const asked = askedText(input.question);
  if (!asked) return head;
  const own = (Array.isArray(entries) ? entries : []).filter((e) => e.declined !== 'over_matn_cap');
  if (own.length !== 1 || sameMatn(own[0].matn, asked)) return head;
  const alone = await applyTakhrij('قال رسول الله صلى الله عليه وسلم: «' + asked + '».', { env: input.env, lookup: input.lookup, ...(input.graderEntries === true ? { graderEntries: true } : {}), ...(input.wholeEntries === true ? { wholeEntries: true } : {}), ...(input.sunanGrades === true ? { sunanGrades: true } : {}) });
  for (const failure of alone.callFailures || []) callFailures.push({ ...failure, asked: true });
  const said = gradingHead(input.question, alone.entries || [], alone.callFailures || []);
  return said === GRADING_HEAD_NOT_PROVED ? GRADING_HEAD_LAFZ_NOT_PROVED : said;
}

// ── BATCH 4 [b23] · «رُوي» DOES NOT STAND BEFORE A SOUND HADITH ─────────────────────────────
// «رُوي»، «فيما رُوي»، «يُروى» are the muhaddithin's form of WEAKENING. Before a hadith this pass has
// just proved to be in the two Ṣaḥīḥs, or graded «صحيح/حسن» by a grader's written ruling, they
// tell the reader the opposite of what the library says. The owner's contract: they are replaced by
// the least that is true — «ثبت» — and are not touched before a weak one, or where nothing was
// proved. Only the passive forms are read: «روى» with its alif maqṣūra is the active verb («روى أبو
// هريرة»), a narrator named, and is none of this. The search runs from the previous matn's end to
// where this matn's lead-in begins, in the same sentence, and takes the LAST such form.
const TAMRID_RE = /(?<![ء-ي])([وف]?)(فيما\s+)?(?:رُو[ِ]?ي[َ]?|روي|يُرو[َ]?ى|يروى)(?![ء-يً-ْ])/gu;
const SOUND_PARENTHETICAL_GRADES = new Set(['صحيح', 'حسن', 'صحيح لغيره', 'حسن لغيره']);
function strengthenTamrid(text, floor, at, parenthetical) {
  const sound = parenthetical && (parenthetical.text === AGREED_UPON || parenthetical.text === 'البخاري'
    || parenthetical.text === 'مسلم' || SOUND_PARENTHETICAL_GRADES.has(parenthetical.grade) || !!parenthetical.twoGraders); // (CC46 G1: "sound" and "good" both say it stands)
  if (!sound || at <= 0) return { text, changed: false };
  const from = Math.max(0, floor || 0);
  const window = text.slice(from, at);
  const lastStop = Math.max(window.lastIndexOf('.'), window.lastIndexOf('؟'), window.lastIndexOf('!'), window.lastIndexOf('\n'));
  const scope = window.slice(lastStop + 1);
  let last = null;
  for (const m of scope.matchAll(TAMRID_RE)) last = m;
  if (!last) return { text, changed: false };
  const start = from + lastStop + 1 + last.index;
  const replacement = last[1] + (last[2] ? 'فيما ' : '') + 'ثبت';
  return { text: text.slice(0, start) + replacement + text.slice(start + last[0].length), changed: true };
}

// ── THE TWO HELPERS THE PASS LEANS ON, KEPT OUT OF ITS BODY ────────────────

// ── ١١١ SECOND ORDER · A CHAPTER HEADING IS NOT A NARRATION ──────────────────────
//
// MEASURED 21 September 2026 on ezik-shamela-20260820: «الدين النصيحة» left this pass as
// «(متفق عليه)». The al-Bukhari atom that «carried» it, FC-000645:0044:001, carries it in its
// CHAPTER HEADING only — «بَابُ قَوْلِ النَّبِيِّ ﷺ: الدِّينُ النَّصِيحَةُ…» — and the narrations under
// that heading are Jarir's pledge, not this matn. A heading is the compiler's words, not a
// transmission, and «رواه البخاري» over it is a false ascription. The hadith is Muslim's (55).
//
// So an atom that OPENS with its chapter heading is read from its first isnad onward, and one
// with no isnad at all carries no narration. `atomCarriesMatn` is not touched; only the text it
// is handed. This can take a book away from a matn and never add one, so it cannot make a
// bracket that a narration did not already prove. The Companion is still read off the whole
// atom, as before.
const ISNAD_OPENER_RE = /(?:^| )و?(?:حدثنا|حدثني|حدثنى|اخبرنا|اخبرني|انبانا|انبانى)(?= |$)/u;
export function narrationOf(atomText) {
  const folded = foldArabic(String(atomText || ''));
  if (!/^(?:\d+ )*باب(?= |$)/u.test(folded)) return atomText;
  const at = folded.search(ISNAD_OPENER_RE);
  return at < 0 ? '' : folded.slice(at);
}

// ── ١١١ SECOND ORDER · A HADITH THE SILSILA MENTIONS IS NOT A HADITH IT GRADES ─────────────
//
// MEASURED 21 September 2026 on ezik-shamela-20260820: «الصيام والقرآن يشفعان للعبد يوم القيامة»
// left this pass as «(أحمد · ضعيف)», ruled by السلسلة الضعيفة. The atom was entry 7129, where
// al-Albani cites it as an example of an AUTHENTIC merit — «مثل قوله ﷺ: الصيام والقرآن يشفعان…
// وهو مخرج في تمام المنة» — while judging a different hadith weak. The two Silsilas grade by their
// title (lib/takhrij-ladder.js rows 7 and 36) but DISCUSS many hadiths they do not grade, so a
// matn in their text is that book's ruling only where it opens an entry: its entry number, then
// the matn — «2491 اطلبوا العلم كل اثنين…», «36 حب الوطن من الإيمان». Anywhere else it is a
// quotation, and the title says nothing about it. The list books (صحيح الجامع, ضعيف الجامع) and
// al-Wadi'i are lists of entries and are not touched.
const ENTRY_GRADED_IDS = new Set(['FC-002060', 'FC-002061']);
function entryIsMatn(atomText, matn) {
  const hay = foldArabic(String(atomText || ''));
  const words = foldArabic(matn).split(' ').filter(Boolean);
  if (!hay || !words.length) return false;
  const needle = words.length < MIN_ANCHOR_WORDS ? words.join(' ')
    : words.slice(0, Math.max(MIN_ANCHOR_WORDS, Math.ceil(words.length * 0.6))).join(' ');
  for (let at = hay.indexOf(needle); at >= 0; at = hay.indexOf(needle, at + 1)) {
    if (/(?:^| )\d+ $/u.test(hay.slice(Math.max(0, at - 8), at))) return true;
  }
  return false;
}

/** The ladder ROW a confirmed id belongs to, as the key two witnesses are counted by. */
const bookKeyOf = (row) => row.n + '|' + row.display;

/**
 * Fold one library answer into a matn state: the ladder ids whose own text really carries
 * the matn, and the Companion each of those atoms names. Called once in phase one and once
 * more in phase two, and it is additive both times — a second answer can only add witnesses.
 */
function absorbAnswer(state, matn, answer) {
  const atoms = answer && Array.isArray(answer.atoms) ? answer.atoms : [];
  const ids = answer && Array.isArray(answer.subjectIds) ? answer.subjectIds : [];
  const lined = answer && Array.isArray(answer.lined) ? answer.lined : []; // (CC45 T1: the graders' passages with their line breaks, where the caller asked for them)
  for (let i = 0; i < ids.length; i += 1) {
    const atom = atoms[i] || '';
    // WHAT CAME BACK, BEFORE ANY OF IT IS BELIEVED. `seen` is the library's answer as it
    // arrived; `confirmed` is the part of it whose own text carries this matn. Only the
    // second ever reaches the parentheses — the first exists so the Shaykhayn recheck can be
    // asked the question the owner asked, on the results rather than on the verdict.
    if (!state.seen.includes(ids[i])) state.seen.push(ids[i]);
    if (!atomCarriesMatn(narrationOf(atom), matn)) continue;
    // [111-b4b-61] — a short matn is proved by an atom whose quoted matn IS it, never one holding it.
    // ORDER 51 item 1 — and the FIRST-CLAUSE reading of order 50 item 5 belongs to the two Ṣaḥīḥs alone: it was made for «إنما الأعمال بالنيات» in البخاري. In النسائي and الطبراني it brought a bracket to «أعفوا اللحى»
    // (the 3 Oct preview, answer 8: «(النسائي · لم يوقف على حكم)»), whose first clause it is, while the two Ṣaḥīḥs carry the saying only inside a longer sentence («أحفوا الشوارب وأعفوا اللحى»).
    if (isShortQuote(matn) && !atomMatnIs(atom, matn, state.quotedWhole === true && isShaykhayn(ids[i]))) continue;
    const row = ladderRowFor(ids[i]);
    if (!row) continue;
    if (state.whole && !state.whole.ruling && ids[i] === IRWA_ID) state.whole.ruling = rulingOfWholeEntry(lined[i], state.whole.own); // (CC52 I)
    if (ENTRY_GRADED_IDS.has(ids[i]) && !entryIsMatn(atom, matn)) continue;
    if (!state.confirmed.includes(ids[i])) state.confirmed.push(ids[i]);
    if (state.heldWhole === false && (' ' + foldArabic(atom) + ' ').includes(' ' + foldArabic(matn) + ' ')) state.heldWhole = true; // CC52B H: a told run is written for only where a book holds the whole of it
    // CC40 H3: what this book carries after the matn -- the longest of the confirmed atoms' is kept (folded words; the measure of the hadith's end)
    if (state.wantNext === true) { const after = hadithNextWords(narrationOf(atom), matn); if (after.length > (Array.isArray(state.next) ? state.next.length : 0)) state.next = after; }
    // BATCH 4 [b34] — what a GRADER wrote about this matn in its own entry, and nothing else.
    if (state.rulings) {
      const first = row.grader ? rulingWrittenFor(atom, matn) : '';
      const word = first || (row.grader && state.graderEntries === true ? rulingInEntry(lined[i], matn) : ''); // (CC45 T1)
      if (first && state.graderEntries === true) state.ruledFirst = true; // (see gradeStillOpen)
      if (word) {
        const list = state.rulings[ids[i]] || (state.rulings[ids[i]] = []);
        if (!list.includes(word)) list.push(word);
      }
      // ...and the polarity of every judgement this atom writes beside the matn, whatever its row.
      const voices = state.rulings['#voices'] || (state.rulings['#voices'] = []);
      for (const v of judgementsNear(atom, matn)) if (!voices.includes(v)) voices.push(v);
    }
    const found = companionFrom(atom, matn);
    if (found.name) {
      state.candidates.push({ name: found.name, prayer: found.prayer, book: bookKeyOf(row) });
    }
    // ITEM D1-B (136) -- 2026-10-15 brain-line: whose words the atom carries the matn as. One record per
    // confirmed atom: the Companion's name when the matn stands behind «عن/قال <him>» with no «رسول الله/النبي»
    // before it (mawquf), '' when it is the Prophet's ﷺ.
    (state.mawquf || (state.mawquf = [])).push(mawqufNarrator(atom, matn));
  }
}

// ITEM D4 (147) -- 2026-10-15 brain-line: THE TAKHRIJ MEMORY'S KEY AND LIFE, AND AN IN-MEMORY STORE. The key is the
// matn folded (foldArabic: the marks, the hamza seats and the spaces do not make two hadiths), hashed; the life is a
// day. lib/takhrij-memo.js puts Upstash (tk:v1:) behind this store for the server; a guard uses it as it is.
export const TAKHRIJ_MEMO_TTL_SECONDS = 86400;
export function takhrijMemoKey(matn) {
  const folded = foldArabic(String(matn || '')).replace(/\s+/gu, ' ').trim();
  return 'tk:v1:' + createHash('sha256').update(folded).digest('hex').slice(0, 32);
}
export function createTakhrijMemo(now = () => Date.now()) {
  const map = new Map();
  return {
    async get(k) {
      const hit = map.get(k);
      if (!hit) return null;
      if (now() - hit.at > TAKHRIJ_MEMO_TTL_SECONDS * 1000) { map.delete(k); return null; }
      return JSON.parse(hit.json);
    },
    async set(k, value) { map.set(k, { at: now(), json: JSON.stringify(value) }); },
  };
}
// POSTSHIP ITEM 10 -- 2026-10-24 (D4, row 9): THE SAHIH ATOM IS READ BY THE MATN, NOT BY ITS WORDS. ITEM D4 read a Sahih atom
// as carrying the matn when half the matn's words were anywhere in it, or its first four words together -- and on short
// matns half the words are «لا», «ولا», «من»: of 17 Sahih brackets that came from this reading, 15 were wrong («لا ضرر ولا
// ضرار» ⟵ (مسلم، والبيهقي) · «احفظ الله يحفظك…» ⟵ (البخاري، وأحمد) · «لا زكاة في مال…» ⟵ (البخاري، والبيهقي) …). The order:
// the bracket stands only on a matn match -- the whole matn, folded, inside the atom; or, for a long matn, all its words
// in their order; a matn shorter than SAHIH_SHORT_MATN words by the whole-matn match alone. And the three forms D4 named
// (5107500a, «٣ تنويعات»), built here as the three ways a long matn may stand in the atom:
//   (1) as written (folded);
//   (2) with its joining words set aside -- a leading «و»/«ف» and a standalone «ثم» -- so «ثم أتبعه» and «وأتبعه» are one
//       wording, and all its words in their order within a span of the matn's own length (and a half);
//   (3) cut by the service: an atom at the service's cut (1200 by default, 2000 at the ceiling) that ENDS on the matn's first
//       SAHIH_SHORT_MATN or more words in their order (form 2 joining) -- ITEM D4's own witness, Muslim 1164, is that atom.
// The exported name is kept so its one caller (the narrowed Sahih recheck) is unchanged.
export const SAHIH_SHORT_MATN = 6;
const SAHIH_CUT_AT = 1200 - 60;   // an atom the service cut: at its default (1200) or at the ceiling (2000) the narrowed request asks for
const joinFree = (words) => words.map((w) => (w.length > 2 ? w.replace(/^[وف]/u, '') : w)).filter((w) => w && w !== 'ثم');
function inOrderWithin(needle, hay, span) {
  for (let start = 0; start < hay.length; start += 1) {
    if (hay[start] !== needle[0]) continue;
    let k = 1;
    for (let j = start + 1; j < hay.length && j - start < span && k < needle.length; j += 1) if (hay[j] === needle[k]) k += 1;
    if (k === needle.length) return true;
  }
  return false;
}
export function tolerantSahihCarries(atomText, matn) {
  const words = foldArabic(String(matn || '')).replace(/\s+/gu, ' ').trim().split(' ').filter(Boolean);
  if (!words.length) return false;
  const folded = foldArabic(narrationOf(atomText)).replace(/\s+/gu, ' ').trim();
  if ((' ' + folded + ' ').includes(' ' + words.join(' ') + ' ')) return true;   // (1)
  if (words.length < SAHIH_SHORT_MATN) return false;
  const need = joinFree(words);
  const hay = joinFree(folded.split(' ').filter(Boolean));
  if (need.length >= SAHIH_SHORT_MATN && inOrderWithin(need, hay, Math.ceil(need.length * 1.5) + 2)) return true;   // (2)
  if (String(atomText || '').length >= SAHIH_CUT_AT) {   // (3)
    for (let k = need.length - 1; k >= SAHIH_SHORT_MATN; k -= 1) {
      const head = need.slice(0, k);
      if (hay.length >= k && hay.slice(hay.length - k).join(' ') === head.join(' ')) return true;
    }
  }
  return false;
}
// ITEM D4: «(مسلم)» from the wider reading takes the lower collector that carried the whole wording after it.
function withLowerCollector(parenthetical, tolerantSahih) {
  if (!tolerantSahih || !parenthetical || !parenthetical.sourced || !Array.isArray(parenthetical.rows)) return parenthetical;
  const lower = parenthetical.rows.find((row) => row && !row.shaykh && !row.grader);
  if (!lower || String(parenthetical.text).includes(lower.display)) return parenthetical;
  return { ...parenthetical, text: parenthetical.text + '، و' + lower.display };
}

// ITEM D1-B (136) -- 2026-10-15 brain-line: the Companion an atom gives the matn to, when it does not give it to the
// Prophet ﷺ. Read on foldArabic over the narration, in the ninety characters before the matn's first words.
// a divine saying is the Prophet's ﷺ report too; a dialogue's bare «قال: … قال:» names nobody and is not read
const MARFU_NEAR_RE = /(?:رسول الله|النبي|صلي الله عليه وسلم|قال الله|يقول الله)/u;
const MAWQUF_FRAME_RE = /(?:^| )عن ((?:ابن |ابي |ام |عبد الله بن )?\S+) (?:رضي الله عنه\S* )?قال:? *$/u;
export function mawqufNarrator(atomText, matn) {
  const folded = foldArabic(narrationOf(atomText)).replace(/\s+/gu, ' ');
  const head = foldArabic(matn).replace(/\s+/gu, ' ').trim().split(' ').slice(0, 3).join(' ');
  const at = head ? folded.indexOf(head) : -1;
  if (at < 0) return '';
  const before = folded.slice(Math.max(0, at - 90), at).trim();
  if (MARFU_NEAR_RE.test(before)) return '';
  const m = MAWQUF_FRAME_RE.exec(before);
  return m ? m[1].trim() : '';
}

/** How many of the two Ṣaḥīḥs are in a list of ids, counted by ladder ROW and not by id. */
function shaykhRowsIn(ids) {
  const rows = new Set();
  for (const id of ids || []) {
    if (!isShaykhayn(id)) continue;
    const row = ladderRowFor(id);
    if (row) rows.add(row.n);
  }
  return rows.size;
}

/**
 * True while «(متفق عليه)» is still an open question for this matn — that is, while the pass
 * has NOT confirmed both Ṣaḥīḥs out of the library's own atoms.
 *
 * READ ON THE CONFIRMED SET, not on the returned one. A row whose text does not carry the matn
 * proves nothing, so a returned-but-unconfirmed البخاري leaves the question open exactly as an
 * absent one does — and the narrowed request is what closes it.
 */
function shaykhaynIncomplete(state) {
  return shaykhRowsIn(state && state.confirmed) < 2;
}

/**
 * True while a matn's GRADE is still an open question and asking the graders could close it.
 *
 * FOUR CONDITIONS, AND EVERY ONE OF THEM IS A REFUSAL TO SPEND A CALL ON NOTHING:
 *   * something was confirmed at all       — §٣ forbids a second wording for an unfound matn
 *   * no Ṣaḥīḥ among it                    — «(البخاري)» and «(متفق عليه)» carry no grade by rule
 *   * a متن book among it                  — a grader-only hit is composeParenthetical's own case
 *   * no stated ruling among it yet        — the answer is already in hand
 */
function gradeStillOpen(state) {
  const rows = ((state && state.confirmed) || []).map(ladderRowFor).filter(Boolean);
  if (!rows.length) return false;
  if (rows.some((row) => row.shaykh)) return false;
  if (!rows.some((row) => !row.grader)) return false;
  // CC45 T1: a ruling read in an entry does not close the question -- the ruling books are asked exactly where they were asked before it was read, so a grader
  // who writes another ruling is heard and the graders' agreement judges both. (Measured: without this two hadiths of eighty went from one grade to another.)
  if (state.graderEntries === true) return state.ruledFirst !== true;
  // BATCH 4 [b34] — «in hand» is a ruling a grader WROTE for this matn, not a title that states one.
  return !Object.entries((state && state.rulings) || {})
    .some(([id, words]) => id !== '#voices' && Array.isArray(words) && words.length);
}

// ── BATCH 4 [b34] · THE RULING A GRADER WROTE, READ WHERE IT WROTE IT ─────────────────────
// A grader's entry quotes the matn and writes its ruling right after the closing mark:
//   السلسلة الضعيفة 416   «" اطلبوا العلم ولو بالصين ". باطل. رواه ابن عدي …»
//   صحيح الجامع 4143      «العهد الذي بيننا وبينهم الصلاة … » . (صحيح) حم ت ن …»
// That position, and only that one, is read — the shape Codex measured over the corpus's grade
// atoms (EZIK-CX-M111-MEASURE §34). An entry that writes no word there (ضعيف الجامع 3625, 4937)
// has written no ruling, and nothing is read out of its title in its place. «وهو حسن» three words
// on is a discussion, not the entry's ruling, and is not read either.
const WRITTEN_RULING_RE = /^(صحيح(?: لغيره)?|حسن(?: لغيره)?|ضعيف(?: جدا)?|موضوع|باطل|منكر|لا اصل له)(?= |$)/u;
const RULING_QUOTE_RE = /["«“]([^"«»“”]+)["»”]/gu;
// ── AND A BOOK THAT WRITES THE OPPOSITE BESIDE THE SAME MATN SPLITS THE VERDICT ───────────
// MEASURED on ezik-shamela-20260820 for «طلب العلم فريضة على كل مسلم»: صحيح الجامع 3913 writes
// «(صحيح)»; كشف الخفاء writes «وهو حسن»; البزار writes «هذا كذب ليس له أصل … فغير صحيح»; مجمع
// الزوائد writes «ضعيف جدا» beside one of its routes. The owner names that verdict split («ابن باز
// حسنٌ بطرقه · الألبانيّ صحّحه · البزار غير صحيح») and a split verdict is no grade. So beside the
// written ruling, every confirmed atom is read for the words of judgement it writes right after
// the matn — up to its next numbered entry, 200 characters at most — as a polarity: sound or weak.
// A grade stands only where no confirmed atom writes the other polarity. Reading more can only
// silence a grade, never make one.
const SOUND_WORDS = new Set(['صحيح', 'حسن', 'ثابت']);
const WEAK_WORDS = new Set(['ضعيف', 'منكر', 'موضوع', 'باطل', 'كذب', 'واه', 'متروك']);
const WEAK_PHRASES = ['لا اصل له', 'ليس له اصل', 'غير صحيح', 'لا يصح', 'لا يثبت'];
export function judgementsNear(atomText, matn) {
  const hay = foldArabic(narrationOf(atomText) || atomText);
  const words = foldArabic(matn).split(' ').filter(Boolean);
  const out = new Set();
  if (!hay || !words.length) return out;
  const needle = words.length < MIN_ANCHOR_WORDS ? words.join(' ')
    : words.slice(0, Math.max(MIN_ANCHOR_WORDS, Math.ceil(words.length * 0.6))).join(' ');
  for (let at = hay.indexOf(needle); at >= 0; at = hay.indexOf(needle, at + 1)) {
    let win = hay.slice(at + needle.length, at + needle.length + 200);
    const next = win.search(/ \d{1,5} (?=\D)/u);
    if (next > 0) win = win.slice(0, next);
    // The conjunction is folded off every word, so «فغير صحيح» reads as «غير صحيح».
    const toks = win.split(' ').map((t) => (/^[وف](?=غير$|لا$)/u.test(t) ? t.slice(1) : t));
    const padded = ' ' + toks.join(' ') + ' ';
    // Not a ruling on the hadith: a word about its MEANING («ومعناه صحيح»), or a grade word heading
    // a definite noun — a book or a phrase («صحيح البخاري»، «ضعيف الجامع»، «حسن العهد») — save
    // «… الإسناد», which is a ruling on the chain.
    const isRuling = (k) => {
      const prev = [toks[k - 1], toks[k - 2]].map((t) => String(t || '').replace(/^[وف]/u, ''));
      if (prev.includes('معناه') || prev.includes('معني')) return false;
      // «غير صحيح»، «لا يصح» are weak rulings, read below as phrases; the word inside is not «sound».
      if (toks[k - 1] === 'غير' || toks[k - 1] === 'لا') return false;
      const next = String(toks[k + 1] || '');
      return !(next.startsWith('ال') && !next.startsWith('الاسناد'));
    };
    if (toks.some((t, k) => SOUND_WORDS.has(t) && isRuling(k))) out.add('sound');
    if (toks.some((t, k) => WEAK_WORDS.has(t) && isRuling(k))
      || WEAK_PHRASES.some((p) => padded.includes(' ' + p + ' '))) out.add('weak');
  }
  return out;
}
export function rulingWrittenFor(atomText, matn) {
  const raw = String(atomText || '');
  for (const q of raw.matchAll(RULING_QUOTE_RE)) {
    if (!atomCarriesMatn(q[1], matn)) continue;
    const after = foldArabic(raw.slice(q.index + q[0].length, q.index + q[0].length + 40));
    const m = after.match(WRITTEN_RULING_RE);
    if (m) return m[1] === 'لا اصل له' ? 'لا أصل له' : m[1];
  }
  // An entry that opens on its number and the matn with no quotation marks: «7130 - <المتن>. ضعيف.»
  const hay = foldArabic(raw);
  const needle = foldArabic(matn);
  for (let at = needle ? hay.indexOf(needle) : -1; at >= 0; at = hay.indexOf(needle, at + 1)) {
    if (!/(?:^| )\d+ $/u.test(hay.slice(Math.max(0, at - 8), at))) continue;
    const m = hay.slice(at + needle.length).trim().match(WRITTEN_RULING_RE);
    if (m) return m[1] === 'لا اصل له' ? 'لا أصل له' : m[1];
  }
  return '';
}

// ── CC45 T1 (2026-12-27) · A GRADER'S OWN ENTRY, WHERE ITS RULING DOES NOT STAND FIRST ────────────────
// MEASURED (order CC45, P0.c and T1; the 20 graders' books of the ladder in the local index, 85,068 passages): of the 2,656 entries of one grader's book that quote
// their hadith, the reader above reads 172. The others write the ruling after the words that name who narrated it, on a line of its own that holds a star and the ruling
// alone; and another grader writes the matn at the end of his chain and then one word, the word for a hadith, the ruling, and a stop. Each shape was read by hand on
// sixty entries drawn by a rule written before the draw (CU-09-T1-RULE.txt, CU-09-T1-SAMPLE.txt): sixty of sixty agree in each. Two other shapes missed -- the star line
// with a WEAK ruling (an entry may end on the grader's own "hasan by its two routes", or except its first sentence) and the ruling in round brackets in a list (two
// rulings side by side) -- and are NOT read: such an entry writes no ruling here, as before.
// A LINE IS READ AS A LINE: the service gives a passage with its line breaks and the row's text folds them (lib/free-brain/tools.js cleanPassage), so the pass asks for the
// passages' lines beside their rows (its option "lines", a map the row never sees); measured without them, not one of these entries was read.
// WHAT IS READ: an entry (from its number to the next number, which must be its own plus one or its own again, so that the reader sees the entry whole), its FIRST
// quotation the hadith, and a SOUND ruling in one of the two places. SILENCE where the entry, after that, quotes a part of the hadith apart (an exception may be meant)
// or gives the word for a hadith another ruling; and where two entries of one passage carry the matn and disagree. No book is named and no word is listed: the rulings
// are WRITTEN_RULING_RE's, the word for a hadith is HADITH_WORD_FRAME_END_RE's. The polarity rule and the agreement of the graders judge what is read here as before.
// NOT READ, and counted in the report: a collector's own grade inside his passage, a ruling in prose, a ruling on a chain, the writer's or a quoted scholar's own word.
const GRADER_ENTRY_RE = /(?:^|\n)[ \t]*\(?(\d{1,5})(?:\/\d+)?\)?[ \t]*[-\u2013][ \t]*/gu;
/** The ruling where `text` holds nothing else (its stops apart), or ''. */
const rulingAlone = (text) => { const folded = foldArabic(text); const m = folded.match(WRITTEN_RULING_RE); return m && m[0].length === folded.length ? m[1] : ''; };
/** The hadith an entry's body quotes and the sound ruling it writes for it: { matn, word }, or null. */
function entryRuling(body) {
  const quotes = [...body.matchAll(RULING_QUOTE_RE)];
  if (!quotes.length) return null;
  const first = quotes[0]; const from = first.index + first[0].length;
  let word = ''; let rest = '';
  // a line that holds the star and the ruling alone, the head before it quoting the hadith once and naming who narrated it
  for (const line of body.matchAll(/\n[ \t]*\*([^\n]*)(?=\n|$)/gu)) {
    const alone = rulingAlone(line[1]);
    if (!alone) continue;
    if (line.index >= from && quotes.filter((q) => q.index < line.index).length === 1 && body.slice(from, line.index).replace(/[\s.]/gu, '')) { word = alone; rest = body.slice(line.index + line[0].length); }
    break;
  }
  // or, right after the directed closing mark, one word, the word for a hadith and the ruling, closed by a stop, a comma or the line's end
  if (!word && first[0].endsWith('\u00BB')) {
    const said = body.slice(from).match(/^\s*[.\u060C]?\s*([^.\u060C\n]+)/u);
    const toks = said ? foldArabic(said[1]).split(' ') : [];
    if (toks.length > 2 && HADITH_WORD_FRAME_END_RE.test(toks.slice(0, 2).join(' '))) { word = rulingAlone(toks.slice(2).join(' ')); rest = body.slice(from + said[0].length); }
  }
  if (!word || !SOUND_WORDS.has(word.split(' ')[0])) return null;
  const matn = ' ' + foldArabic(first[1]) + ' ';
  for (const q of rest.matchAll(RULING_QUOTE_RE)) { const part = foldArabic(q[1]); if (part && part.length + 2 < matn.length && matn.includes(' ' + part + ' ')) return null; }
  const toks = foldArabic(rest).split(' ');
  for (let k = 0; k + 1 < toks.length; k += 1) {
    if (!HADITH_WORD_FRAME_END_RE.test(toks[k])) continue;
    const tail = toks.slice(k + 1, k + 6).join(' '); const m = tail.match(WRITTEN_RULING_RE);
    if (m && m[1] !== word && !WRITTEN_RULING_RE.test(tail.slice(m[0].length).trim())) return null;
  }
  return { matn: first[1], word };
}
/** CC45 T1: the sound ruling a grader's own entry for this matn writes where it does not stand first, or ''. */
export function rulingInEntry(atomText, matn) {
  const raw = String(atomText || ''); const opens = [...raw.matchAll(GRADER_ENTRY_RE)]; const found = new Set();
  for (let k = 0; k + 1 < opens.length; k += 1) {
    const step = Number(opens[k + 1][1]) - Number(opens[k][1]);
    if (step !== 0 && step !== 1) continue;
    const read = entryRuling(raw.slice(opens[k].index + opens[k][0].length, opens[k + 1].index));
    if (read && atomCarriesMatn(read.matn, matn)) found.add(read.word);
  }
  return found.size === 1 ? [...found][0] : '';
}
/** CC52 I: the ruling of the Irwa's entry whose words, whole, are the reply's hadith (`own`, folded), where this passage opens that entry on those words; or ''. */
export function rulingOfWholeEntry(atomText, own) {
  const entry = irwaEntryFor(own); if (!entry) return '';
  const raw = String(atomText || '');
  const opens = [...raw.matchAll(GRADER_ENTRY_RE)].some((open) => { const quote = Number(open[1]) === entry.no ? [...raw.slice(open.index + open[0].length).matchAll(RULING_QUOTE_RE)][0] : null; return !!quote && wordsAlone(foldArabic(quote[1])) === wordsAlone(own); });
  return opens ? entry.ruling : '';
}
/** The brackets of a matn's state (CC46 G1: `two`, two graders named). CC52 I: the ruling of a whole entry is heard only where the brackets would say that none was found, beside every ruling and voice in hand: it adds a ruling and takes none away. */
function bracketsOf(state, two, sahih = false) {
  const readers = { twoGraders: two ? twoGradersOf : null }; let made = composeParenthetical(state.confirmed, state.rulings, readers);
  if (state.whole && state.whole.ruling && made.sourced && !made.ruled) {
    const rulings = state.rulings || {}; const heard = { ...rulings, [IRWA_ID]: [...(rulings[IRWA_ID] || []), state.whole.ruling] };
    const more = composeParenthetical(state.confirmed, heard, readers); if (more.ruled) made = more;
  }
  // CC55 T5: heard only where a collector's name would stand with the words that none was found, no grader of the ladder wrote a ruling, and no book in hand writes the opposite beside the hadith
  if (state.sunan && made.sourced && !made.ruled && made.text.endsWith(' · ' + NO_RULING)) {
    const rulings = state.rulings || {}; const wrote = Object.entries(rulings).some(([id, words]) => id !== '#voices' && Array.isArray(words) && words.length);
    if (!wrote && !(rulings['#voices'] || []).includes(state.sunan.lead === 'weak' ? 'sound' : 'weak')) made = { ...made, text: made.text.slice(0, -NO_RULING.length) + state.sunan.word, grade: state.sunan.word, ruled: true, ruledBy: state.sunan.by };
  }
  const out = withLowerCollector(made, state.tolerantSahih);
  return sahih === true ? sahihAlone(out) : out; // CC56 K10: the owner's two cases, read last -- a ruling heard above (a whole entry, the Sunan's own word) stands as it stood
}

export { NOT_RAISED };
