// CC56 K5b (2026-12-31): ON A TURN THAT TELLS ONE MAN'S RULING, A UNIT THAT ONLY SAYS THE SCHOLARS DIFFER IS NOT SENT.
// The owner, 31 Dec 2026: the brief setting takes one saying alone and never shows the disagreement.
// MEASURED (CC56-evidence/K5-MEASURE.md): of 200 made paragraphs that tell of the disagreement and hold no ruling of the chosen man, 61 went out on a one-ruling turn (wherever the man's own page speaks of the
// scholars); the others were held already, as a group no row tells of. A paragraph that holds his ruling beside the disagreement ("... and the sound view is ...") is NOT held here: his ruling would be lost.
// THE RULE IS NARROW ON PURPOSE. A unit is "of the disagreement alone" only where:
//   1. the reviewer's own reader of a writer's prose says it tells of a disagreement (lib/output-reviewer.js KHILAF_PROSE_MARKERS, not under a denial, not beside a word of agreement), and
//   2. it holds no word that prefers one saying ("the sound view", "the preponderant", "the more cautious" ...), no verb by which a view is told of somebody (the reviewer's own verbs of a view), and names no man, and
//   3. every clause of it either tells of the disagreement itself, or asks what it is about ("is it ... or ...?"), or speaks of the differing by a word of its own roots with no denial and no ruling in it.
// Any other clause may be the man's own ruling: the unit stands. What this leaves out goes out as before and is counted in the report.
import { KHILAF_PROSE_MARKERS } from './output-reviewer.js';
import { sidesOf } from './cc51-ruled.js';

const MARKS_RE = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/gu;
const bare = (text) => String(text || '').replace(MARKS_RE, '');
const AR = '\\p{Script=Arabic}';
// the two tests the reviewer's reader makes beside its markers (lib/output-reviewer.js modelProseDeclaresKhilaf: KHILAF_NEGATED_RE, KHILAF_AGREED_RE), letter for letter; a guard holds them equal
export const DISPUTE_DENIED_RE = /(?:^|\s)[وف]?(?:بلا|لا|دون|من\s+غير|بغير)\s+[وف]?(?:خلاف|اختلاف)/u;
export const DISPUTE_AGREED_RE = /(?:^|\s)[وف]?(?:باتفاق|بالاتفاق|بإجماع|بالإجماع|إجماعا|اتفاقا|أجمع|اجمع)/u;
// a word that prefers one saying: such a unit may hold the man's own ruling
const PREFERS_RE = new RegExp(`(?<!${AR})[وف]?[بل]?(?:ال)?(?:صواب|صحيح|راجح|أرجح|ارجح|أظهر|اظهر|أقرب|اقرب|أصح|اصح|أحوط|احوط|أولى|اولى|مختار|معتمد|مشهور|مفتى)(?:ه|ها|هما|ة)?(?!${AR})|عليه\\s+(?:الفتوى|العمل)`, 'u');
// the reviewer's own verbs by which a view is told of somebody (lib/output-reviewer.js VIEW_VERB, its verbs)
const VIEW_SAID_RE = new RegExp(`(?<!${AR})[وف]?(?:ذهب|ذهبوا|قال|قالوا|أفتى|افتى|رأى|راى|يرى|يري|نص|قرر|رجح|رجّح|اختار|يفتي|يقول)(?!${AR})`, 'u');
// a word of the disagreement's own two roots, in any of its forms
const ROOT_RE = new RegExp(`(?<!${AR})[وفبلك]?(?:ال)?(?:اختلاف|خلاف|اختلف|مختلف)${AR}{0,4}(?!${AR})`, 'u');
const DENIES_RE = new RegExp(`(?<!${AR})[وف]?(?:لا|ليس|ليست|لم|لن|غير|عدم|بلا|بدون|دون|ما)(?!${AR})`, 'u');
const ASKS_RE = new RegExp(`^[وف]?(?:هل|أم|ام|أو|او)(?!${AR})`, 'u');
const CLAUSE_WORDS = 3; // (a shorter clause says nothing by itself: "of old and of late")

/** Does the text tell that the scholars differ, as the reviewer's reader of a writer's prose takes it? */
export function tellsDispute(text) {
  const plain = bare(text);
  return KHILAF_PROSE_MARKERS.test(plain) && !DISPUTE_DENIED_RE.test(plain) && !DISPUTE_AGREED_RE.test(plain);
}

/** Is the unit ONLY the telling that the scholars differ? `rules(text)`: the release's own reader of a ruling; `names(text)`: does it name a man. */
export function disputeAlone(text, { rules = () => false, names = () => false } = {}) {
  const whole = String(text || '');
  if (!tellsDispute(whole)) return false;
  const plain = bare(whole);
  if (PREFERS_RE.test(plain) || VIEW_SAID_RE.test(plain) || names(whole)) return false;
  for (const raw of whole.split(/[.\u060c\u061b:\u061f!?\n]+/u)) {
    const clause = bare(raw).replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/gu, ' ').trim();
    if (clause.split(' ').filter(Boolean).length < CLAUSE_WORDS) continue;
    if (tellsDispute(clause) || ASKS_RE.test(clause)) continue;
    if (ROOT_RE.test(clause) && !DENIES_RE.test(clause) && !rules(raw) && sidesOf(raw, true).size === 0) continue;
    return false;
  }
  return true;
}
