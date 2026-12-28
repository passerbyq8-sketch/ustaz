// lib/cc52-names.js -- CC52 N (2026-12-28): a name that is no claim. Pure; it reads no switch: the callers do (lib/cures.js CC52_N_NAMES).
//
// MEASURED (CC52-evidence/N-MEASURE.txt; the 308 captured replies): 32 units were held for a school and 45 for a group.
// (1) THE BOOK OF AN IMAM. «With Ahmad and Ibn Majah», «with Malik in the Muwatta» tell where a hadith stands; the check read Ahmad as the Hanbalis and Malik as the Malikis, whom no page of hadith names. Read as his book only where the
//     unit names a collector or the book too, the name is followed by one, by the book or by whom he tells it from, the stretch tells of a narration and states no ruling, and the page its mark names gives the hadith to him.
// (2) THE FRAME. «As for the four schools: with the Hanafis ...», «as for the sayings of the scholars in it, the Malikis held ...»: the group's name is the title of what follows. It asks for nothing more where it stands in the lead of the
//     sentence as a bare name («the sayings of», «with», «as concerns»), the lead states nothing -- no ruling, no «differed», no «agreed», no number of them -- and what follows names a school or a man, each carried by the cited page.
// «The majority», «some of», «a number of», «they differed», «they agreed», and a group that is said to have done something remain claims, as before.
import { normalizeArabic } from './route-classify.js';
import { TAKHRIJ_LADDER } from './takhrij-ladder.js';

const plain = (text) => normalizeArabic(String(text || '').replace(/[\u064b-\u0652\u0670\u0640\u0610-\u061a]/gu, '')).replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/gu, ' ').trim();
const COLLECTORS = [...new Set(TAKHRIJ_LADDER.filter((row) => !row.grader).map((row) => plain(String(row.display || '').split(' في ')[0])))].filter((name) => name && name !== 'احمد' && name !== 'مالك')
  .flatMap((name) => (/^ابو /u.test(name) ? [name, name.replace(/^ابو /u, 'ابي ')] : [name])).sort((a, b) => b.length - a.length).join('|');
const BESIDE = new RegExp(`(^| )([وف]?عند )(?:الامام )?(احمد|مالك)(?=(?: في (?:المسند|مسنده|الموطا|الموطي|موطيه)| من حديث| عن [^ ]+| و(?:${COLLECTORS}))(?: |$))`, 'gu');
const A_COLLECTOR = new RegExp(`(?:^| )[وفل]?(?:${COLLECTORS}|الشيخان|الشيخين|الصحيحين|الموطا|المسند)(?= |$)`, 'u');
const AGREES = /(?:^| )[وف]?(?:وافقه|وافقهما|اقره|اقرهما)(?= |$)/u; // «and al-Dhahabi agreed with him»: MEASURED, turn 7 -- the page says it of another hadith; no check of the release asks for it, so such a unit is left as it was
const NARRATES = /(?:^| )[وفبل]?(?:ال)?(?:حديث|روايه|روي|رواه|يروي|اخرجه|بلفظ|لفظ|مرسلا|مرفوعا|موقوفا|الموطا|المسند)(?= |$)/u;
const TOLD_BY = (name) => `(?:^| )[وف]?(?:رواه|اخرجه|خرجه|رواها|اخرجها|عند|روي|اخرج)(?: (?:الامام )?(?:${COLLECTORS}|احمد|مالك)(?= و))* و?(?:الامام )?${name}(?! بن )(?= |$)|(?:^| )[وف]?خرج (?:الامام )?${name}(?! بن )(?= |$)|(?:^| )[وف]?ل?${name} و(?:${COLLECTORS})(?= |$)`;
const GIVES = { 'احمد': new RegExp(TOLD_BY('احمد'), 'u'), 'مالك': new RegExp(TOLD_BY('مالك') + '|(?:^| )[وفب]?(?:في )?الموطا(?= |$)', 'u') };
const OWN = { 'احمد': /(?:^| )مسند (?:الامام )?احمد(?= |$)/u, 'مالك': /(?:^| )(?:ال)?موطا(?= |$)/u };
/**
 * A unit's words (folded) with each imam who stands there for his book of hadith left out, stretch by stretch; what is not so read is left in.
 * @param {Array<{text: string, rows: Array<object>}>} stretches  the unit's stretches, each with the rows its mark names
 * @param {(row: object) => string} textOf  @param {(folded: string) => boolean} rules  does a folded text state a ruling?
 */
export function withoutBooksOfImams(stretches, textOf, rules) {
  const whole = stretches.map(({ text }) => plain(text)); const all = whole.join(' '); if (!A_COLLECTOR.test(all) || AGREES.test(all)) return all;
  return stretches.map(({ text, rows }) => {
    const said = plain(text); if (!NARRATES.test(said) || rules(said)) return said;
    const his = (all, open, before, name) => (rows.some((row) => GIVES[name].test(plain(textOf(row))) || (row.kind === 'lib_book' && OWN[name].test(plain(row.bookTitle || row.title)))) ? `${open}${before}كتابه` : all);
    return said.replace(BESIDE, his);
  }).join(' ');
}

const GROUP = '(?:اهل العلم|العلماء|الفقهاء|الايمه الاربعه|المذاهب الاربعه)';
const TITLE_OF = new RegExp(`(?:^| )(?:[وف]?عند|ب?حسب|يخص|[وف]?(?:ال)?(?:اقوال|كلام|اراء|مذاهب|مواقف|نصوص|عرض|تفصيل|بيان)) ${GROUP}(?= |$)`, 'u');
const CLAIMS = /(?:^| )[وفب]?(?:ال)?(?:اختلف[^ ]*|اختلاف[^ ]*|خلاف[^ ]*|تنازع[^ ]*|نزاع|اتفق[^ ]*|اتفاق[^ ]*|متفق[^ ]*|اجمع[^ ]*|اجماع[^ ]*|جمهور|اكثر|بعض|جميع|جميعا|كل(?! (?:مذهب|واحد|منهم))|كلهم|كلها|كافه|قاطبه|اجمعين|سائر|ساير|عامه|معظم|غالب|اغلب|جماعه(?= من)|جمع|طايفه|كثير|عدد|لا|لم|ليس|غير)(?= |$)/u;
/** The lead of a unit and what follows it: the words before its first colon, or «as for ...» before the comma its answer («fa-») opens after. null where it has none. */
export function leadOf(value) {
  const text = String(value || ''); const colon = /^([^:\u00ab"\u201c\n]{6,160}):\s*(?=\S)/u.exec(text); const asFor = /^\s*[و]?أم[\u0651\u064b-\u0650]*ا\s[^:\u00ab"\u201c\n]{4,140}?[\u060c,]\s*(?=ف)/u.exec(text);
  const lead = asFor && (!colon || asFor[0].length < colon[0].length) ? asFor[0] : colon ? colon[0] : ''; return lead ? { lead, rest: text.slice(lead.length) } : null;
}
/** Is the group in this lead a bare title? */
export const titleOnly = (lead, rules) => { const said = plain(lead); return TITLE_OF.test(said) && !CLAIMS.test(said) && !rules(said) && said.match(new RegExp(GROUP, 'gu')).length === 1; };
const NARRATOR = /(?:^| )من الصحابه هو ((?:[^ ]+ ){1,3}[^ ]+?)(?= (?:رضي|قال|و[^ ]*|من|في|كما)(?: |$)|$)/u;
/** «The narrator, of the Companions, is so-and-so»: the man, or ''. */
export const narratorNamed = (value) => (NARRATOR.exec(plain(value)) || [])[1] || '';
/** Does this page have that man tell it? */
export const tells = (rowText, man) => { const said = ` ${plain(rowText)} `; const [first, ...more] = man.split(' '); const forms = /^اب[وي]$/u.test(first) ? ['ابو', 'ابي', 'ابا'].map((w) => [w, ...more].join(' ')) : [man]; return forms.some((form) => said.includes(` عن ${form} `) || said.includes(` ${form} قال `)); };

const DENIES = /^[وف]?(?:لا|ليس|ليست|غير|لم|لن|عدم|بلا|بدون|دون)$/u;
const denials = (list) => list.filter((word) => DENIES.test(word)).length;
/**
 * Does the page tell this nearly in the same words, in the same order, with as many denials there as here? MEASURED (CC52-evidence/N-MEASURE.txt): put to false sentences, the support test of the release let a ruling turned to its
 * opposite through; it reads words, not their denial. Read in the stretch of the page nearest to it (a page may be a whole article).
 */
export function toldTheSame(rest, page) {
  const mine = plain(String(rest || '').replace(/\[\[\s*\d+\s*\]\]/gu, ' ')).split(' ').filter(Boolean); const all = plain(page).split(' ').filter(Boolean); if (mine.length < 6 || !all.length) return false;
  const words = new Set(mine); const size = Math.ceil(mine.length * 1.6) + 6; let best = 0, at = 0, n = 0; const seen = all.map((word) => (words.has(word) ? 1 : 0));
  for (let i = 0; i < all.length; i += 1) { n += seen[i]; if (i >= size) n -= seen[i - size]; if (n > best) { best = n; at = Math.max(0, i - size + 1); } }
  const near = all.slice(at, at + size); const table = Array.from({ length: mine.length + 1 }, () => new Uint16Array(near.length + 1));
  for (let i = mine.length - 1; i >= 0; i -= 1) for (let j = near.length - 1; j >= 0; j -= 1) table[i][j] = mine[i] === near[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
  if (table[0][0] < SAME * mine.length) return false;
  let i = 0, j = 0, first = -1, last = -1; while (i < mine.length && j < near.length) { if (mine[i] === near[j]) { if (first < 0) first = j; last = j; i += 1; j += 1; } else if (table[i + 1][j] >= table[i][j + 1]) i += 1; else j += 1; }
  return denials(near.slice(Math.max(0, first - 1), last + 1)) === denials(mine);
}
const SAME = 0.7;
