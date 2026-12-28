// lib/cc52b-asked.js -- CC52B W (2026-12-29): THE MAN WHO IS ASKED ABOUT. Pure; it reads no switch: the caller does (lib/cures.js CC52B_W_NAMED).
//
// MEASURED (CC52-evidence/W-MEASURE.txt; 188 questions made by a rule, a man the store or the registry holds x a verb x a matter): lib/attribution.js takes four words after «عند», «قول», «كلام» ... as a man's name, and ranks
// «عند X» above «ماذا قال X»; so «ماذا قال ابن عثيمين في التسمية عند الوضوء؟» was read as a question about a man called «الوضوء» (57 of 188), and a man of the fatwa store whom the older registry does not hold was nobody (66).
// The reader was then told, under the scholar's own words, that nobody was made out by the name he gave.
//
// THE RULE. (1) A man the store or the registry holds, standing right after a word that asks for his view, in a clause that asks, is the man asked about, whatever else that clause gives. A mere report («قال ابن باز إن القصر
// سنة، فما رأي فلان؟») asks nothing of him, and the unknown man of another clause stays the one asked about. (2) A capture nobody knows is a name only where a title stands before it, or a word that takes none but a person
// («قال», «رأي», «فتوى» ..., «ما قول»); after «عند», «حسب», «حكم قول», «كلام» it is a noun.
import { FATWA_SCHOLARS } from './fatwa-contract.js';
import { ROSTER } from './policy/entities.js';
import { normalizeArabic } from './route-classify.js';

const f = (words) => new Set(words.map((w) => normalizeArabic(w)));
const TITLES = f(['شيخ', 'الشيخ', 'الإسلام', 'العلامة', 'الإمام', 'الحافظ', 'الدكتور', 'الفقيه', 'المفتي', 'سماحة', 'فضيلة', 'د']);
const QUESTION = f(['ما', 'ماذا', 'ماهو', 'ماهي', 'هل', 'وش', 'ايش', 'ويش', 'شنو', 'شو', 'بماذا', 'بم', 'كيف', 'لماذا', 'لم', 'متى', 'أين', 'اذا']); QUESTION.delete(normalizeArabic('اذا'));
const SAYS = f(['قال', 'يقول', 'افتى', 'أفتى', 'يفتي', 'رجح', 'يرجح', 'اختار', 'يختار', 'يرى', 'يجيز', 'أجاز', 'يمنع', 'منع', 'ذكر', 'تكلم', 'أجاب']);
const VIEW = f(['رأي', 'فتوى', 'ترجيح', 'اختيار']); // of a person and of nothing else
const SPEECH = f(['قول', 'كلام', 'تفصيل']); // of a person, or of what is said, or of a cloth
const WHAT = new Set([...QUESTION].filter((w) => w !== normalizeArabic('هل'))); // («هل كلام العباد مخلوق؟» asks nobody's view)
const JOINED = f(['ماقول', 'مارأي', 'مافتوى', 'ماكلام', 'ماتفصيل', 'مااختيار', 'ماترجيح']);
const AT = f(['عند', 'حسب', 'بحسب', 'وفق']);
const DAYS = f(['السبت', 'الخميس']); // two men's family names that are days: after «عند» and with no title, the day
const GROUP = /^(?:ال)?(?:حنفيه|احناف|مالكيه|شافعيه|حنابله|حنبليه|ظاهريه|جمهور|علماء|فقهاء|ائمه|مذاهب|اهل|سلف|خلف|صحابه|تابعين|تابعون|محدثين|محدثون|مفسرين|مفسرون|اصحاب|ناس|بعض|اكثر)$/u; // many men are no man
const END = f(['في', 'عن', 'على', 'من', 'إلى', 'حول', 'بخصوص', 'رحمه', 'حفظه', 'ان', 'انه', 'الذي', 'التي', 'او', 'قد', 'هو', 'هي']);
const unwelded = (w, set) => (set.has(w) ? w : /^[وف]./u.test(w) && set.has(w.slice(1)) ? w.slice(1) : '');

const MEN = [];
for (const s of FATWA_SCHOLARS) for (const alias of new Set([...s.aliases, s.name, s.formalName].map((a) => normalizeArabic(a)).filter(Boolean))) MEN.push({ words: alias.split(' '), id: s.canonicalId });
for (const r of ROSTER) if (r.targetType === 'person' || r.targetType === 'institution') for (const alias of new Set([...(r.aliases || []), ...(String(r.display).includes(' ') ? [r.display] : [])].map((a) => normalizeArabic(a)).filter(Boolean))) MEN.push({ words: alias.split(' '), id: r.canonicalId });
MEN.sort((a, b) => b.words.length - a.words.length);

/** The words of a question with the clause each stands in: a mark ends a clause, and so does a question word welded to «و» or «ف». */
function wordsOf(question) {
  const out = []; let clause = 0;
  for (const piece of String(question || '').replace(/[«»"“”'‘’]/gu, ' ').replace(/(^|\s)د\s*\./gu, '$1د ').split(/[^\p{L}\p{N}\p{M}\s]+/u)) {
    for (const w of normalizeArabic(piece).split(' ').filter(Boolean)) { if (/^[وف]./u.test(w) && QUESTION.has(w.slice(1)) && out.length && out[out.length - 1].clause === clause) clause += 1; out.push({ w, clause }); }
    clause += 1;
  }
  return out;
}
// the man whose name begins the run at i (a welded «و» set aside where asked), or stands in it whole after his own first names; a name of one word stands first or names nobody («محمد الفوزان» is not «الفوزان»)
function manAt(words, i, weld = false) {
  const here = words.slice(i, i + 6).filter((x) => x.clause === words[i].clause).map((x) => x.w); if (weld && here.length) here[0] = /^و./u.test(here[0]) ? here[0].slice(1) : '';
  for (const man of MEN) if (man.words.length > 1 && man.words.every((w, n) => here[n] === w)) return { id: man.id, from: i, to: i + man.words.length }; // («محمد علي فركوس»: «علي» folds to the letters of «على»)
  let end = i; while (end < words.length && end - i < 6 && words[end].clause === words[i].clause && !END.has(words[end].w) && (end === i || ![AT, SAYS, VIEW, SPEECH].some((set) => !!unwelded(words[end].w, set)))) end += 1;
  const run = words.slice(i, end).map((x) => x.w); if (!run.length) return null; if (weld) { if (!/^و./u.test(run[0])) return null; run[0] = run[0].slice(1); }
  for (const man of MEN) for (let k = 0; k + man.words.length <= run.length; k += 1) {
    if (k > 0 && (man.words.length < 2 || weld)) break;
    if (man.words.every((w, n) => run[k + n] === w)) return { id: man.id, from: i, to: i + k + man.words.length };
  }
  return null;
}

/** Every man of the store or the registry whose view the question asks, in its order: { id, surface, wordStart, wordCount, headStart, clause }; two joined by «و» are one entry whose surface holds both. */
export function menAskedAbout(question) {
  const words = wordsOf(question); const found = []; const asks = (at) => words.some((x, n) => n < at && x.clause === words[at].clause && (QUESTION.has(x.w) || !!unwelded(x.w, QUESTION)));
  for (let h = 0; h < words.length; h += 1) {
    const { w, clause } = words[h]; const before = h > 0 && words[h - 1].clause === clause ? words[h - 1].w : ''; const first = !before; const says = !!unwelded(w, SAYS); const noun = VIEW.has(w) || SPEECH.has(w);
    const before2 = before === normalizeArabic('قد') || before === 'هو' || before === 'هي' ? (h > 1 ? words[h - 2].w : '') : before; const askedBy = (set) => set.has(before2) || !!unwelded(before2, set);
    if (!((says && askedBy(QUESTION)) || (noun && (askedBy(WHAT) || first)) || JOINED.has(w) || !!unwelded(w, JOINED) || (AT.has(w) && asks(h)))) continue;
    let i = h + 1; while (i < words.length && words[i].clause === clause && TITLES.has(words[i].w)) i += 1; if (i >= words.length || words[i].clause !== clause) continue;
    let man = manAt(words, i); for (let k = h + 1; !man && k < i; k += 1) man = manAt(words, k); if (!man) continue; // (a man the registry holds by his title: «د. مطلق»)
    if (man.to - man.from < 2 && i === h + 1 && ((AT.has(w) && DAYS.has(words[i].w)) || (SPEECH.has(w) && first))) continue; // («عند الخميس» is a day, «كلام العباد» is what men say)
    let to = man.to; const ids = [man.id]; for (let next = to < words.length && words[to].clause === clause ? manAt(words, to, true) : null; next; next = to < words.length && words[to].clause === clause ? manAt(words, to, true) : null) { ids.push(next.id); to = next.to; }
    found.push({ id: man.id, ids, surface: words.slice(man.from, to).map((x) => x.w).join(' '), wordStart: man.from, wordCount: to - man.from, headStart: h - (before && (QUESTION.has(before) || !!unwelded(before, QUESTION)) ? 1 : 0), clause });
  }
  return found;
}
/** Does the store or the registry hold a man, or a body, by this very name? */
export function knownByName(name) { const folded = normalizeArabic(String(name || '')); return !!folded && MEN.some((man) => man.words.join(' ') === folded); }

/**
 * What the capture of lib/attribution.js becomes: null (it stands), { nobody: true }, or { man } -- the man asked about (`stands`: the capture has him already).
 * `vetoed`: nobody in the question is asked for a view (the plan then takes no capture, whatever it is). `span`: its own { frameWordStart, nameWordStart }, counted in the same words; `known(name)`: do the older readers know this name?
 */
export function askedInstead({ question, mode, name, span, known = () => false, vetoed = false }) {
  if (mode !== 'none' && mode !== 'namedScholarOpinion') return null;
  const men = menAskedAbout(question); const captured = mode === 'namedScholarOpinion' ? String(name || '') : '';
  const words = captured ? wordsOf(question) : []; const at = span && Number.isInteger(span.nameWordStart) ? span : null; const frame = at ? words.slice(at.frameWordStart, at.nameWordStart).map((x) => x.w) : [];
  const day = DAYS.has(normalizeArabic(captured)) && frame.length > 0 && frame.every((w) => AT.has(w));
  if (captured && !day && (known(captured) || knownByName(captured))) { const same = men.find((man) => normalizeArabic(captured) === man.surface); return same ? { man: same, stands: true } : null; }
  const saying = at ? words.slice(Math.max(0, at.frameWordStart - 1), at.nameWordStart).map((x) => x.w) : []; // («ما قول فلان» asks a man, «ما حكم قول آمين» does not)
  const persons = frame.some((w) => TITLES.has(w) || VIEW.has(w) || !!unwelded(w, SAYS) || JOINED.has(w) || !!unwelded(w, JOINED)) || saying.some((w, n) => n > 0 && SPEECH.has(w) && w !== normalizeArabic('تفصيل') && (WHAT.has(saying[n - 1]) || !!unwelded(saying[n - 1], WHAT)));
  if (!men.length && captured && !vetoed && GROUP.test(normalizeArabic(captured).split(' ')[0])) return { nobody: true };
  if (men.length) { if (captured && persons && at && words[at.nameWordStart] && men.every((man) => man.clause !== words[at.nameWordStart].clause)) return null; return { man: men[0] }; }
  return captured && !persons ? { nobody: true } : null;
}
