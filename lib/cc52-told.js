// lib/cc52-told.js -- CC52 M (2026-12-28): a second man whom a scholar's answer tells of, in words the answer gives to that very man. Pure; it reads no switch: the callers do (lib/cures.js CC52_M_SECOND).
//
// MEASURED (CC52-evidence/M-MEASURE.txt; the 308 captured replies): a sentence that credits a man other than the one whose fatwa it cites was held, though the fatwa itself tells of him in those words. The test the books of the library
// have for this (lib/bw2-units.js carriesReportedCredit) asks that the page's sentence name the man and hold most of the words, in any order. Put to the fatwas as it stands it brought six sentences back -- and where the man's name was
// changed for another man the same page names, it let 223 of 320 such false credits through: an answer is told aloud, and one of its sentences may run over five men.
// SO THE NAME IS THE ANCHOR. The words given to him in the reply stand in the page's own sentence on the same side of his name, near it, in the same order; what is denied is denied there and nothing else is; where the reply says that he
// said it, the page says so right before his name too; and the page does not call it unsound. The scholar's answer alone is read, never the question put to him nor what a questioner says within it.
import { normalizeArabic } from './route-classify.js';
import { halvesOfRow } from './cc51-ruled.js';

const HONOUR = /(?<=^|\s)(?:و?(?:ال|لل)?(?:شيخ|امام|حافظ|علامه|قاضي|محدث|فقيه)|شيخنا|رحمه الله(?: تعالي)?|رضي الله(?: تعالي)? عن(?:ه|ها|هم|هما)|حفظه الله|صلي الله عليه وسلم|عليه الصلاه والسلام)(?=\s|$)/gu;
const SAID = /^[وف]?(?:قال|قالت|يقول|تقول|ذكر|ذكرت|روي|افتي|اختار|رجح)$/u;
const NOT = /^[وف]?(?:لا|ليس|ليست|غير|لم|لن|عدم|بلا|بدون|دون|ما)$/u;
const UNSOUND = /(?:^| )(?:[وف]?(?:لا|لم|ما) (?:يصح|يثبت|صح|ثبت)|[وف]?(?:هو |هذا |هي |هذه )?(?:ضعيف|ضعيفه|باطل|باطله|موضوع|مكذوب|كذب|غلط|خطا|منكر)|لا اصل له|غير صحيح|ليس بصحيح)(?= |$)/u;
const QUESTIONER = /(?:السائل|سائل|المقدم|المذيع)\s*:[\s\S]*?(?=(?:الشيخ|الجواب|جواب)\s*:|$)/gu;
const WHAT_AFTER = /^[وف]?(?:هو|هي|هذا|هذه|ذلك|علي|من|في|عن|كل|مع|الي|حسب|وفق)$/u; // («he is what ...», «on what ...»: there «ma» denies nothing)
const words = (text) => normalizeArabic(text).replace(HONOUR, ' ').split(/\s+/u).filter(Boolean).map((w, i, all) => (w === 'ما' && i > 0 && WHAT_AFTER.test(all[i - 1]) ? 'ما*' : w));
const runAt = (list, run, from = 0) => { for (let i = from; i + run.length <= list.length; i += 1) if (run.every((w, k) => list[i + k] === w)) return i; return -1; };

/** The longest run of `given` found in `page` in the same order: the places taken in each. */
function inOrder(given, page) {
  const n = given.length, m = page.length; const best = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i -= 1) for (let j = m - 1; j >= 0; j -= 1) best[i][j] = given[i] === page[j] ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
  const mine = [], theirs = []; for (let i = 0, j = 0; i < n && j < m;) { if (given[i] === page[j]) { mine.push(i); theirs.push(j); i += 1; j += 1; } else if (best[i + 1][j] >= best[i][j + 1]) i += 1; else j += 1; }
  return { mine, theirs };
}
const reach = (n) => n + Math.ceil(n * 0.3) + 3;
/** Do these words stand on this side of the name (`page`: read outward from it), `share` of them in order, with the same denials? */
function stands(given, page, share, opens = false) {
  if (!given.length) return true;
  const near = page.slice(0, reach(given.length)); const { mine, theirs } = inOrder(given, near);
  if (mine.length < share * given.length) return false;
  const taken = new Set(mine), there = new Set(theirs); const last = theirs.length ? theirs[theirs.length - 1] : -1;
  const end = opens ? last + 2 : last; // (`opens`: a denial standing just before the first of these words denies them)
  return !given.some((w, i) => NOT.test(w) && !taken.has(i)) && !page.some((w, j) => j <= end && NOT.test(w) && !there.has(j));
}

/** The rest of the sentence, which is not told as his: over half of its words stand on that side in the page's sentences about, in order, with the same denials among them (`page`: read outward from the name). */
function heard(given, page) {
  if (given.length < 4) return !given.some((w) => NOT.test(w));
  const { mine, theirs } = inOrder(given, page); if (mine.length < 0.55 * given.length) return false;
  const taken = new Set(mine), there = new Set(theirs); if (given.some((w, i) => NOT.test(w) && !taken.has(i))) return false;
  return !theirs.some((j, k) => k > 0 && j - theirs[k - 1] < 4 && page.slice(theirs[k - 1] + 1, j).some((w) => NOT.test(w))) && there.size > 0;
}

/**
 * Does this fatwa's answer tell of this man in the words the sentence gives him?
 * @param {object} row   the cited fatwa's row
 * @param {string} name  the man the sentence credits
 * @param {string} sentence  the reply's sentence
 * @param {string} own   the name of the fatwa's own scholar: where the sentence names him beside the other, the page says «we» and «I»
 */
export function tellsOfHim(row, name, sentence, own = '') {
  const halves = row && row.kind === 'fatwa' ? halvesOfRow(row) : null; if (!halves) return false;
  const him = words(name); const said = words(String(sentence || '').replace(/\[\[\s*\d+\s*\]\]/gu, ' ')); if (!him.length || him.join('').length < 3) return false;
  const ownWords = words(own); const apart = (list) => { const k = ownWords.length ? runAt(list, ownWords) : -1; return k < 0 ? list : [...list.slice(0, k), ...list.slice(k + ownWords.length)]; };
  const pieces = halves.answer.replace(QUESTIONER, ' ').split(/(?<!\.)\.(?!\.)|[!?\u061f\u061b\n]+/u);
  for (let at = runAt(said, him); at >= 0; at = runAt(said, him, at + 1)) {
    const tells = at > 0 && SAID.test(said[at - 1]); if (him.length < 2 && !tells) continue; // (one word alone may be no name: he must be said to have said it)
    const before = apart(said.slice(0, tells ? at - 1 : at)); const after = apart(said.slice(at + him.length)); if ((tells ? after.length : before.length + after.length) < 4) continue;
    if (pieces.some((piece, k) => {
      const page = words(piece); const back = words((pieces[k - 2] || '') + ' ' + (pieces[k - 1] || ''));
      for (let p = runAt(page, him); p >= 0; p = runAt(page, him, p + 1)) {
        if (tells && !(p > 0 && SAID.test(page[p - 1]))) continue;
        const left = page.slice(0, tells ? p - 1 : p), right = page.slice(p + him.length); const mine = [...before].reverse();
        // his words stand right after his name; what comes before it stands right before it too, or, where he is said to have said it, is told by the page in the sentences leading there
        if (!stands(after, right, 0.85) || !(tells ? heard(mine, [...back, ...left].reverse()) : stands(mine, [...left].reverse(), 0.75, true))) continue;
        // what the page says of these words themselves: from a little before them to a little after, into its next sentence (a longer sentence may call another man's saying unsound)
        const near = [...page.slice(Math.max(0, p - before.length - 6), p + him.length + reach(after.length)), ...page.slice(p + him.length + reach(after.length)), ...words(pieces[k + 1] || '')].slice(0, Math.min(p, before.length + 6) + him.length + reach(after.length) + 14).join(' ');
        if (UNSOUND.test(near) && !UNSOUND.test(said.join(' '))) continue;
        return true;
      }
      return false;
    })) return true;
  }
  return false;
}
