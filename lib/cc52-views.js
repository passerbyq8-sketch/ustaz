// lib/cc52-views.js -- CC52 D (2026-12-28): two views are not one voice against itself. Pure; it reads no switch: the callers do (lib/cures.js CC52_D_VIEWS).
//
// MEASURED (CC52-evidence/D-MEASURE.txt; the 308 captured replies): thirteen sentences were held because the reviewer read them against an earlier clause of the reply. Four open on «the second report» and stand behind a sentence that
// says there are two; two argue «and were it void, he would not have ...» right after «so it is valid»; one gives a named scholar's grade behind the grade the majority gave. In each the reply tells of two views, or states nothing.
// The three rules below are those and no more. TWO SENTENCES ARE ASKED FOR, ALWAYS: what one sentence says against itself is held as before; so is a pair where neither sentence is marked as a view.
import { normalizeArabic } from './route-classify.js';

const NTH = { 'اول': 1, 'اولي': 1, 'ثاني': 2, 'ثانيه': 2, 'ثالث': 3, 'ثالثه': 3, 'رابع': 4, 'رابعه': 4 };
const OPENS_ON = /^[وف]?(?:اما )?ال(?:روايه|قول|راي) ال(اول|اولي|ثاني|ثانيه|ثالث|ثالثه|رابع|رابعه)(?= |$)/u;
const TWO_OF_THEM = /(?:^| )[وفبل]?(?:ال)?(?:روايتان|روايتين|قولان|قولين|رايان|رايين)(?= |$)/u;
/** The place of the view a sentence opens on («the second report», «the first saying»); 0 where it opens on none. */
export const viewOpened = (sentence) => NTH[(OPENS_ON.exec(normalizeArabic(sentence)) || [])[1]] || 0;
/**
 * Are these two sentences two views the reply tells of? The later opens on a report (a saying, an opinion) after the first; the earlier opens on another, or says that there are two.
 * @param {string} first  the earlier sentence  @param {string} later
 */
export function twoReports(first, later) {
  const at = viewOpened(later); if (at < 2) return false;
  const before = viewOpened(first); return before ? before !== at : TWO_OF_THEM.test(normalizeArabic(first));
}

// what is supposed is the one word said of the thing: «were it void», «were the prayer void», «were that permitted»; what then follows is a ruling again («even if they were unbelievers, it is obligatory ...»)
const WERE_IT = /(^| )[وف]?لو (?:كان|كانت|كانوا|كانا|كن) (?:(?:ال[^ ]+|هذا|هذه|ذلك|تلك) ){0,2}(?:صحيح|باطل|فاسد|جايز|حرام|محرم|ممنوع|مكروه|مباح|واجب|فرض|مستحب|سنه)(?:ا|ه)?(?= |$)/gu;
/** A clause (folded) without what it only supposes. */
export const withoutSupposition = (folded) => String(folded || '').replace(WERE_IT, '$1');

const MANY = /(?:^| )[وفبل]?(?:ان )?(جمهور|اكثر|عامه|جماعه من|جمع من|طايفه من|بعض) (?:اهل العلم|اهل الحديث|المحدثين|العلماء|الحفاظ|الايمه|النقاد)(?: [^ ]+){0,2} (?:قد )?(?:حكموا|حكم|ضعفوه|صححوه|حسنوه|ضعفه|صححه|حسنه|قالوا|يرون|ذهبوا|علي انه|علي ان)(?= |$)/u;
const PLAIN = new Set(['الشيخ', 'الامام', 'الحافظ', 'العلامه', 'المفتي', 'رحمه', 'الله', 'بن', 'ابن', 'ابو', 'ابي', 'عبد', 'حفظه']);
/** Who gives a grade: the scholar the reviewer read (`speaker`), or the many the words before it name («the majority of the people of knowledge have ruled ...»); '' for nobody. */
export const graderOf = (scope, speaker) => String(speaker || '') || (MANY.exec(normalizeArabic(scope)) || [])[1] || '';
/** Do two grades come from two graders the reply names? Two names that share a word of their own are one man. */
export function twoGraders(a, b) {
  const [one, two] = [a, b].map((x) => normalizeArabic(x).split(' ').map((w) => w.replace(/^ال/u, '')).filter((w) => w.length > 1 && !PLAIN.has(w) && !PLAIN.has('ال' + w)));
  return one.length > 0 && two.length > 0 && !one.some((w) => two.includes(w));
}
