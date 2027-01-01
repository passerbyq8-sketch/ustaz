// CC51 H (2026-12-28): A HEADING WAITS FOR ITS SECTION, AND IS READ AGAINST IT.
// MEASURED (CC51-evidence/H-MEASURE.txt; the 308 captured replies): 50 headings were held because they carry no source mark ("the proofs of the Hanafis"), 25 of them over a section of which something went out, and what stood
// under them then stood under nothing. A heading credits nobody by itself: it says of whom the section tells. So a heading held for the want of a mark alone waits, as every heading does, for the first sentence under it that goes
// out, and goes out with it where that sentence bears it out (`headingTold`):
//   - every school and every man the heading names is named in the sentence, and the majority or "the four" where it names them; a word that stands before the holder and says which part of them is meant ("some", "the later") stands
//     before him there too, and so do the words the heading ties to him by "with" ("the relied upon, with ...");
//   - every word of ruling in it stands in the sentence, on the same side (denied there where it is denied here), and a grading is of the same kind.
// Where the part behind a dash alone is not borne out it is left off, if what stands before the dash is a heading by itself. Anything else is held by the reason of before. No word of the writer's is changed. Pure.
import { normalizeArabic } from './route-classify.js';

const lettersOf = (text) => normalizeArabic(String(text || '').replace(/[\u064b-\u0652\u0670\u0640]/gu, '').replace(/\[\[[^\]]*\]\]/gu, ' ')).replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/u).filter(Boolean);
const DENIES = /^[وف]?(?:ب|ل)?(?:لا|ليس|ليست|غير|لم|لن|عدم|بلا|بدون|دون)$/u;
const JOINED = '^(?:[وف]?(?:ال|بال|لل|كال|ب|ل|ك)?)';
const TAIL = '(?:ا|ه|ها|هم|ين|ون|ات)?$';
const kind = (stems) => new RegExp(JOINED + '(?:' + stems + ')' + TAIL, 'u');
// the kinds of a ruling (the words of the release's own test of a ruling, RULING_WORDS, each in its forms)
const RULINGS = [
  kind('واجب|يجب|تجب|وجوب|فرض|فريضه|فروض|فرضيه|لازم|يلزم|لزوم'), kind('سنه|سنن|سنيه|مستحب|يستحب|استحباب|مندوب|ندب'), kind('جائز|جايز|يجوز|تجوز|جواز|حلال|مباح|اباحه|يباح|مشروع|مشروعيه'),
  kind('حرام|يحرم|تحريم|حرمه|محرمه|منع|يمنع|ممنوع'), kind('مكروه|يكره|كراهه'), kind('باطل|يبطل|بطلان|فاسد|فساد'), kind('شرط|شروط|يشترط|اشتراط'), kind('ركن|اركان'), kind('بدعه|بدع'),
];
const GRADES = [/(?:^|[اأ]?ل)?(?:صحح|صحيح|تصحيح|حسن|تحسين|ثابت|ثبوت)/u, /(?:ضعف|ضعيف|تضعيف|موضوع|منكر|واه)/u];
/** The rulings a text states: each kind with '+' said or '-' denied. */
const ITS_ABSENCE = /^[وف]?(?:ب)?عدم(?:ه|ها)$/u; // («obligation and its absence»)
const rulingsOf = (words) => { const out = new Set(); let last = -1; words.forEach((word, i) => { if (last >= 0 && ITS_ABSENCE.test(word)) out.add(last + '-'); RULINGS.forEach((re, k) => { if (re.test(word)) { last = k; out.add(k + (i > 0 && DENIES.test(words[i - 1]) ? '-' : '+')); } }); }); return out; };
// the words that may stand between the start of a heading and its holder and say nothing of which part of him is meant
const PLAIN_BEFORE = /^(?:عند|عن|علي|في|من|بين|و|مذهب|مذاهب|قول|اقوال|راي|اراء|ادله|دليل|حجه|حجج|جواب|موقف|حكم)$/u;
const bareName = (word) => word.replace(/^[وف]?(?:لل|ال|بال|ب|ل)?(?=\p{L}{4})/u, '');
// CC57 C5 (2027-01-01): K4's THREE HEADINGS, BY THE MEASURE. CC56 left three headings held for a word each ("narrations of the Hanbalis", "the Hanafis' discussion of ...", "those outside the four schools"); the lead ordered the count
// over the 308: how many headings each word gives back, and is every one over its own text (CC57-evidence/C5-MEASURE.md). "Narrations of": one, over the Hanbalis' own narrations. "Outside the four": two, both over the saying of a man
// who is of none of the four. Both are read here, only where the turn says so (`readers.more`). "Discussion of" gave back none -- its heading is held by two more rules -- and is not read.
const PLAIN_MORE = /^روايات$/u; // («روايات الحنابلة»: the narrations of the school, not a part of it)
const FOUR = /^(?:ال)?اربعه$/u; const OUTSIDE = /^(?:غير|خارج)$/u; // («من غير المذاهب الأربعة», «خارج المذاهب الأربعة»)
const NAMES_A_MAN = /(?:^| )(?:ابن|بن|ابو|ابي|ابا) \S/u; // (a man named by a particle of a name, as lib/bw2-units.js reads one)

/** Is this heading borne out by this sentence? `readers`: { schools(text) -> Set, men(text) -> [name], names(name, text) -> boolean, own: the sentence as the release reads its schools (an imam's name as his school's) }. */
function borneOut(head, sentence, readers) {
  const h = lettersOf(head); const s = lettersOf(sentence); const told = new Set(s);
  const schools = readers.schools(sentence);
  for (const school of readers.schools(head)) if (!schools.has(school)) return false;
  for (const man of readers.men(head)) if (!readers.names(man, sentence)) return false;
  for (const m of h.join(' ').matchAll(/(?:^| )(?:ابن|ابو|ابي|الشيخ|الامام) (\S+)/gu)) if (!told.has(m[1]) && !(typeof readers.said === 'function' && readers.said(m[1]))) return false; // (a man the roster does not know)
  if (h.some((word) => /جمهور|^(?:ال)?اكثر/u.test(word)) && !s.some((word) => /جمهور|^(?:ال)?اكثر/u.test(word))) return false;
  // CC57 C5: a heading of those OUTSIDE the four tells of none of them: the rule of "the four" below is not its rule. It is borne out where the sentence's own words name no school of the four and name a man.
  const four = h.findIndex((word) => FOUR.test(word)); const outside = readers.more === true && four > 0 && h.slice(Math.max(0, four - 2), four).some((word) => OUTSIDE.test(word));
  if (outside && (readers.worded(sentence).size > 0 || !NAMES_A_MAN.test(s.join(' ')))) return false;
  if (!outside && h.some((word) => /^(?:ال)?اربعه$/u.test(word)) && !s.some((word) => /^(?:ال)?اربعه$/u.test(word)) && schools.size < 4) return false;
  for (let i = 0; i < h.length; i += 1) {
    if (!readers.schools(h[i]).size) continue;
    const before = i > 0 ? h[i - 1] : '';
    if (before && !PLAIN_BEFORE.test(before) && !(readers.more === true && PLAIN_MORE.test(before)) && !s.some((word, k) => bareName(word) === bareName(before) && (s[k + 1] || '') !== '' && readers.schools(s[k + 1]).size > 0)) return false; // (CC57 C5: "narrations of")
    const tie = h.lastIndexOf('عند', i); // («the relied upon with the Hanbalis»)
    if (tie > 0) for (const word of h.slice(0, tie)) if (word.length > 2 && !PLAIN_BEFORE.test(word) && !/^(?:اولا|ثانيا|ثالثا|رابعا|خامسا|سادسا|سابعا|ثامنا|تاسعا|عاشرا)$/u.test(word) && !told.has(word) && !s.some((w) => bareName(w) === bareName(word))) return false;
  }
  const own = rulingsOf(s);
  for (const one of rulingsOf(h)) if (!own.has(one)) return false;
  for (const re of GRADES) if (h.some((word) => re.test(word)) && !s.some((word) => re.test(word))) return false;
  return true;
}

/** The heading as it may go out above this sentence: whole, or without the part behind its dash, or '' (it is not borne out). `isHeading`: the release's own test of a heading line. */
export function headingTold(head, sentence, readers, isHeading) {
  const line = String(head || '').trim();
  if (!line || !String(sentence || '').trim()) return '';
  if (borneOut(line, sentence, readers)) return line;
  const dash = /\s[\u2014\u2013-]\s/u.exec(line);
  if (!dash) return '';
  const short = line.slice(0, dash.index).trim() + (/^\*\*/u.test(line) && /\*\*:?$/u.test(line) ? '**' : '');
  return lettersOf(short).length >= 2 && isHeading(short) && borneOut(short, sentence, readers) ? short : '';
}
