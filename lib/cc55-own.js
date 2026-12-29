// CC55 U1 (2026-12-29): HIS NAME ON HIS OWN RULING. MEASURED (LIVE43 questions 3 and 5; the lead's drive, lead-att.mjs): "it is allowed to join the two prayers for rain [1]" goes out on the man's own fatwa, and "Ibn Baz went to its being allowed
// to join the two prayers for rain [1]", on the same page, is held: the review of a credit asks for the page's own words, and the page says "no harm in joining maghrib and `isha' ... for rain". The owner's line for a chosen man orders the writer
// to name him, so the order itself made the ruling fall.
// THE RULE. Every row the sentence cites is the word of the one man it names; what he ruled is read in his ANSWER (lib/cc51-ruled.js), and it is on the sentence's side, in a sentence of its own matter, and on the other side in none of that matter.
// Then what the sentence says he ruled, he ruled. It reads two sides only, permitting and forbidding: a sentence that speaks for neither, or for both, is judged as before.
// AND THE DEGREE IS HIS TOO: "disliked" is not "not allowed", "recommended" is not "allowed", and what the sentence obliges, voids, counts or calls agreed upon must stand in his own part; a report of the Prophet's forbidding (may Allah's blessings and
// peace be upon him) that he brings is not yet his ruling, nor is a sentence that tells what others hold or what he was asked. Where one of these is missing the name is judged as before. Pure.
import { matterOf, ruledOf, sidesOf } from './cc51-ruled.js';

// words that tell nothing of the matter: the frame of a saying, the titles, and the joints of a sentence
export const FRAME_WORDS = 'بين بسبب لأجل عند الشيخ الإمام العلامة فضيلة سماحة الدكتور رحمه الله رحمهم حفظه قال يقول ذكر ذهب يرى رأى رأي أفتى فتوى قول اختار اختيار رجح ترجيح الراجح بيّن حكم مسألة ذلك هذا هذه هذين التي الذي الذين إذا كان كانت يكون تكون أنه أنها نعم أصح قولي العلماء أهل العلم صلى عليه وسلم النبي لأن إلى على حتى يحصل تحصل حصل حصلت يوجد توجد وجد وجدت يقع تقع وقع وقعت'; const FRAME = matterOf(FRAME_WORDS);
const own = (matter, him) => new Set([...matter].filter((word) => !FRAME.has(word) && !him.has(word)));

const bare = (text) => String(text || '').replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/gu, '').replace(/[أإآٱ]/gu, 'ا').replace(/ى/gu, 'ي').replace(/ة/gu, 'ه');
const word = (stems) => new RegExp('(?<!\\p{L})[وف]?(?:ال|بال|لل|ب|ل)?(?:' + stems + ')(?:ا|ه|ها|هما|هم|ين|ون|ات)?(?!\\p{L})', 'u');
const DISLIKED = word('مكروه|يكره|تكره|كره|كراهه|كراهيه'); const RECOMMENDED = word('مستحب|يستحب|تستحب|استحباب|مندوب|مسنون|سنه|يسن');
// what a sentence says beside the side it takes, each to be found in his part: disliked, recommended, bound to, void or valid, agreed upon
const SAID_TOO = [DISLIKED, RECOMMENDED, word('يجب|تجب|واجب|وجوب|وجب|فرض|يلزم|تلزم|يلزمه|لازم'), word('باطل|يبطل|تبطل|بطلان|بطل|يفسد|تفسد|فاسد|صحيح|يصح|تصح'), word('اجماع|اجمع|اجمعوا|اتفاق|اتفق|اتفقوا'), word('ركن|شرط|كفاره|فديه|بدعه|شرك|كفر|كبيره|كبائر')];
const COUNTS = /(?<!\p{L})[وف]?(?:ال|بال|لل|ب|ل)?(?:\p{N}+|واحد|اثنان|اثنين|يومان|يومين|مرتان|مرتين|ثلاث|اربع|خمس|ست|سبع|ثمان|ثماني|تسع|عشر|عشرين|عشرون|ثلاثين|ثلاثون|اربعين|اربعون|خمسين|ستين|سبعين|ثمانين|تسعين|مئه|مائه|نصف|ثلث|ربع|سدس|ثمن)(?:ه)?(?!\p{L})/gu;
const FORBADE = /(?<!\p{L})[وف]?(?:نهي|ينهي|نهانا|نهيه|النهي|منهي|المنهي|بالنهي|للنهي)(?!\p{L})/gu;
// a sentence of his page that tells what others hold, or what he was asked, is not his ruling («in the sounder of the two sayings of the scholars» is)
const OTHERS = /(?<!\p{L})[وف]?(?:ذهب|ذهبوا|ذهبت|قيل|اختلف|اختلفوا|خلاف|الخلاف|مذهب|المذهب|الحنفيه|المالكيه|الشافعيه|الحنابله|الجمهور|جمهور|الاحناف|حنيفه|يري|يرون|راي|راوا|هل|السائل|السائله|سئل|سالت|زعم|يزعم|يقال|بعض (?:العلماء|اهل|الفقهاء|الناس|المشايخ|السلف|الائمه|المتاخرين)|(?:من|اما) (?:قال|يقول)|قول (?:من|بعض|ابن|ابي|الشيخ|الامام)|(?:قال|يقول) (?:الشيخ|الامام|ابن|ابو|العلماء|الفقهاء|شيخ|قائل|بعضهم|اخرون))(?!\p{L})/u;
const hisWord = (part) => (part.asked ? (bare(part.text).match(/(?<!\p{L})[وف]?هل(?!\p{L})/gu) || []).length <= 1 : !OTHERS.test(bare(part.text)));
/** What the sentence obliges, voids, counts or calls agreed upon, recommended or disliked: does it stand in these words of his too? */
export function degreeKept(saying, text) {
  const said = bare(saying); const his = bare(text); if (SAID_TOO.some((kind) => kind.test(said) && !kind.test(his))) return false;
  const digits = (t) => new Set([...t.matchAll(COUNTS)].map((m) => m[0].replace(/^[وف]?(?:ال|بال|لل|ب|ل)?/u, '').replace(/ه$/u, '')));
  const mine = digits(his); return ![...digits(said)].some((n) => !mine.has(n));
}
/** Is the degree the sentence gives his? */
function degreeHeld(saying, side, { text, asked }) {
  if (!degreeKept(saying, text)) return false; const said = bare(saying); const his = bare(text);
  if (asked) return !DISLIKED.test(his) || DISLIKED.test(said); // (yes or no to the question's own words)
  if (side === '-' && !DISLIKED.test(said)) return !DISLIKED.test(his) && sidesOf(his.replace(FORBADE, ' '), true).has('-');
  if (side === '+' && !RECOMMENDED.test(said) && RECOMMENDED.test(his)) return sidesOf(his.replace(new RegExp(RECOMMENDED.source, 'gu'), ' '), true).has('+');
  return true;
}

/** Did the man of these rows rule what the sentence says he ruled? `name`: his name, whose words are no matter of the ruling. */
export function ruledThis(rows, saying, name = '') {
  const said = sidesOf(saying); if (said.size !== 1 || !rows.length) return false; const [side] = said;
  const him = matterOf(name); const matter = own(matterOf(saying), him); if (matter.size < 2) return false;
  let ruled = false;
  for (const row of rows) for (const part of ruledOf(row).parts) {
    const shared = [...matter].filter((word) => part.matter.has(word)).length; if (shared < 2 || shared * 2 < matter.size) continue;
    if (part.sides.size === 1 && part.sides.has(side)) { if (hisWord(part) && degreeHeld(saying, side, part)) ruled = true; else if (side === '-' && DISLIKED.test(bare(part.text)) !== DISLIKED.test(bare(saying))) return false; } else if (!part.sides.has(side)) return false;
  }
  return ruled;
}
