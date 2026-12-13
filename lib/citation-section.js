// lib/citation-section.js -- ADDENDUM 1 to ORDER CODEX RESEARCHER (2026-12-05), rule D5:
// The citation checks hold a claim, not the shape around it. Deterministic structural and
// row-reading helpers for createBw2Releaser, behind BRAIND2_D5 (on unless set to 'off').

import { normalizeArabic } from './route-classify.js';
import { sentenceSupportedByText } from './output-reviewer.js';
import { comparativeBook, schoolOfRow } from './madhhab-books.js';
import { foldArabic } from './takhrij.js';

export const citationSectionOn = (env = process.env) => String(env?.BRAIND2_D5 ?? '').trim().toLowerCase() !== 'off';
export const citationSectionG5On = (env = process.env) => String(env?.BRAIND2_G5 ?? '').trim().toLowerCase() !== 'off';
export const citationSectionG6On = (env = process.env) => String(env?.BRAIND2_G6 ?? '').trim().toLowerCase() !== 'off';

const fold = (s) => normalizeArabic(String(s || ''));

const HONORIFIC_RE = /(?:^|\s)(?:رحمه\s+الله|رحمها\s+الله|رحمهم\s+الله|رحمهما\s+الله|رضي\s+الله\s+(?:عنه|عنها|عنهما|عنهم|عنهن)|تعالي|سبحانه(?:\s+وتعالي)?|عز\s+وجل|صلي\s+الله\s+عليه\s+وسلم|عليه\s+الصلاه\s+والسلام|عليه\s+السلام)(?=\s|$)/gu;
const LEADING_ROLE_RE = /^(?:[وفبل]?(?:حديث|روايه|اثر|قول|كلام|فتوي|ما\s+رواه|ما\s+ذكره|ما\s+قاله|ما\s+نقله)\s+)+/u;

const TITLE_WORDS = new Set([
  'الإمام', 'إمام', 'الشيخ', 'شيخ', 'العلامة', 'علامة', 'الحافظ', 'حافظ', 'القاضي', 'قاضي',
  'الدكتور', 'دكتور', 'الفقيه', 'فقيه', 'الصحابي', 'الجليل', 'سيدنا', 'سماحة', 'فضيلة', 'المفتي', 'مفتي',
].map(fold));

const CONSTRUCT_HEADS = new Set(['أبو', 'أبي', 'أبا', 'أم', 'ابن', 'بن', 'بنت', 'عبد', 'أهل', 'ذو', 'ذي', 'ذا'].map(fold));
const BOOK_GENRE_HEADS = new Set([
  'شرح', 'فتح', 'رد', 'حاشية', 'تفسير', 'مسند', 'صحيح', 'سنن', 'موطأ', 'مصنف', 'جامع', 'معجم',
  'كتاب', 'مجموع', 'بداية', 'نهاية', 'كشاف', 'تبيين', 'مغني', 'روضة', 'نيل', 'سبل', 'زاد',
  'مواهب', 'منح', 'البحر', 'الدر', 'مجمع', 'مجلة', 'المحرر', 'المدونة', 'الأم', 'المبسوط',
  'بدائع', 'الهداية', 'المغني', 'الإنصاف', 'المجموع', 'المنهاج', 'منهاج', 'التحفة', 'تحفة',
  'مغني', 'حواشي', 'الفتاوى', 'فتاوى', 'مجموع', 'إعلام', 'زاد', 'التمهيد', 'الاستذكار', 'المحلّى', 'المحلى',
].map(fold));
const SCHOOL_NISBAS = new Set(['الحنفي', 'المالكي', 'الشافعي', 'الحنبلي', 'الظاهري', 'الحنفية', 'المالكية', 'الشافعية', 'الحنابلة'].map(fold));
const IMPLIED_STOP_WORDS = new Set(['على', 'في', 'من', 'إلى', 'عن', 'له', 'لها', 'لهم', 'لهما', 'به', 'بها', 'عليه', 'عليها', 'عند', 'بين'].map(fold));
const GENERAL_GROUPS = new Set(['أهل العلم', 'الفقهاء', 'العلماء', 'السلف'].map(fold));

// Meta-discourse announcing what the cited units under it set out (never a specific ruling or school claim).
const ANNOUNCING_RE = /(?:^|\s)[وف]?(?:(?:وهذا|وهذه|هذا|هذه)\s+(?:عرض(?:ها)?|تفصيل|بيان|ما\s+وقفت|الاقوال)|(?:اعرض|نعرض|اذكر|نذكر|ابين|نبين)\s+(?:لك\s+)?ما\s+(?:وقفت|ثبت)|(?:وقفت|وقفنا)\s+عليه(?:ا)?\s+في\s+(?:الكتب|المصادر|النصوص|الفتاوي)|(?:يدور|تدور)\s+حول|(?:فيها|مساله\s+فيها)\s+(?:اقوال|خلاف|تفصيل)|من\s+(?:المسايل|مسايل)\s+(?:الخلاف|التي\s+(?:اختلف|جري\s+فيها\s+خلاف))|فرق\s+فيها\s+(?:اهل\s+العلم|الفقهاء|العلماء)\s+بين)(?=\s|$)/u;

const NEG_RULING_RE = /(?:^|\s)(?:لا\s+(?:يجوز|يصح|ينقض|تنتقض|يجب|تجب|يلزم|تلزم|يحل|تحل|يفطر|تفطر|يبطل|تبطل|يسقط|تسقط|يشرع|تشرع|يجزي|تجزي|ينعقد|تنعقد)|ليس\s+(?:بواجب|بشرط|بركن|بفرض|بحرام|بطلاق|بفسخ|عليها|عليه)|غير\s+(?:جايز|صحيح|مشروع|واجب)|محرم|محرمه|حرام|يحرم|تحرم|باطل|باطله|فاسد|فاسده|منهي\s+عنه)(?=\s|$)/gu;
const POS_RULING_RE = /(?:^|\s)(?:يجوز|جايز|جايزه|يصح|صحيح|صحيحه|ينقض|تنتقض|يجب|تجب|واجب|واجبه|فرض|يلزم|تلزم|يحل|حلال|مباح|مباحه|يفطر|يبطل|تبطل|يسقط|تسقط|يشرع|مشروع|مستحب|سنه|يجزي|تجزي)(?=\s|$)/gu;

const PERSONAL_CASE_WORDS = [
  'أمك', 'أبيك', 'أبوك', 'زوجتك', 'زوجك', 'أختك', 'أخيك', 'أخوك', 'ابنك', 'ابنتك', 'بنتك',
  'ولدك', 'جدتك', 'جدك', 'قريبتك', 'صديقك', 'شريكك', 'حالتك', 'واقعتك', 'سؤالك', 'مسألتك',
].map(fold);

const SPEECH_TURN_RE = /^(?:[وف]?(?:قال(?:ت|وا|تا|ا)?|قلت|قلنا|اجاب(?:ت)?|فاجاب(?:ت)?|واجاب(?:ت)?|سال(?:ت)?|سيل(?:ت)?|فقيل|قيل|الجواب))(?=\s|$)/u;
const DIALOGUE_OPEN_RE = /(?:[?؟]["»”']?\s*$|[:：]\s*$)/u;
const DIALOGUE_LEAD_RE = /(?:^|\s)[وف]?(?:سيل(?:ت)?|سال(?:ت)?|قال(?:ت)?|فقال(?:ت)?)(?=\s|$)/u;
const OWN_BOOKS_ABSENCE_RE = /(?:كتبهم|كتبهما|كتب\s+(?:ال)?مذهب|كتب\s+(?:مذهب\s+)?(?:ال)?(?:حنفيه|مالكيه|شافعيه|حنابله)|كتابهم|مصادرهم)/u;
const SUBTOPIC_ABSENCE_RE = /(?:في\s+(?:مساله\s+(?!هذه(?:\s|$))\S+|خصوص|اصل\s+حكم|تحديد|تحرير|تفصيل)|بخصوص|لا\s+المزارعه)/u;
const FOUND_IN_COMPARATIVE_RE = /^(?:[وف]?(?:انما|غير\s+ان|سوي\s+ما|الا\s+ما|بل)\s+(?:وقفت|وجدت|ورد|جاء|تقدم|سبق))/u;
const EXPLANATORY_ABSENCE_CLAUSE_RE = /^(?:اي\s+(?:في|ان|هل|ما)|من\s+(?:اضطجاع|قعود|قيام|حيث|جهه))/u;
const WORKSHOP_TALK_RE = /(?:النصوص\s+المعروضه|فيما\s+عرض|هذه\s+الصفوف|الصفوف\s+المعروضه|الجدول\s+المثبت|النصوص\s+المرفقه)/u;
const SECOND_PERSON_VERDICT_RE = /(?:^|\s)(?:واجب\s+عليك|يجب\s+عليك|يلزمك|تلزمك|لا\s+يلزمك|يجوز\s+لك|لا\s+يجوز\s+لك|يحرم\s+عليك|فعليك\s+ان)(?=\s|$)/u;

export const G5_KIND_NOUNS = [
  'القول', 'الوجه', 'الرأي', 'المذهب', 'الرواية', 'الحالة',
  'الدليل', 'الفرع', 'المسألة',
].map(fold);
const G5_ORD_ADVERBS = ['اولا', 'ثانيا', 'ثالثا', 'رابعا', 'خامسا', 'سادسا', 'سابعا', 'ثامنا', 'تاسعا', 'عاشرا'];
const G5_ORD_ADJ_M = ['الاول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر'];
const G5_ORD_ADJ_F = ['الاولي', 'الثانيه', 'الثالثه', 'الرابعه', 'الخامسه', 'السادسه', 'السابعه', 'الثامنه', 'التاسعه', 'العاشره'];
const G5_KIND_RE = new RegExp(
  '^(' + G5_KIND_NOUNS.join('|') + ')\\s+(' + [...G5_ORD_ADJ_F, ...G5_ORD_ADJ_M].join('|') + ')'
  + '(?:(\\s+[^:\\uFF1A\\u2014\\u2013\\n]{1,45})?(?=\\s*(?:\\*\\*)?\\s*[:\\uFF1A\\u2014\\u2013-])|(?=\\s*(?:\\*\\*)?\\s*$))',
  'u',
);
const G5_ADV_RE = new RegExp('^(' + G5_ORD_ADVERBS.join('|') + ')(?=\\s*(?:\\*\\*)?\\s*(?:[:\\uFF1A\\u2014\\u2013\\u060C,-]|$))', 'u');
const G5_OFFICIAL_TERMS = ['المعتمد', 'المشهور', 'الاصح', 'الصحيح من المذهب', 'المفتي به', 'الراجح عند', 'ظاهر الروايه'];
const G5_SECTION_CLOSERS_RE = /^(?:<suggestions\b|فرعان\b|فروع\b|ومحل\s+الخلاف|سبب\s+الخلاف|ثمره\s+الخلاف|الراجح|والراجح|الترجيح|وخلاصه|الخلاصه|تنبيه|فايده|ضابط|وبناء\s+علي|وعليه|ولم\s+اقف|اما\s+(?:الحنفيه|المالكيه|الشافعيه|الحنابله)\s+فلم\s+اقف|وان\s+شيت|وقد\s+وقفت\s+علي\s+اثر)/u;

const TASHKEEL_PUNCT_RE = /[\u0610-\u061a\u064b-\u065f\u0670\u0640]/gu;
const foldKeepPunct = (s) => String(s || '')
  .replace(TASHKEEL_PUNCT_RE, '')
  .replace(/[أإآٱ]/gu, 'ا')
  .replace(/ى/gu, 'ي')
  .replace(/ة/gu, 'ه')
  .replace(/\s+/gu, ' ')
  .trim();

export function parseSectionOrdinal(rawLine) {
  const line = String(rawLine || '').trim();
  if (!line || /^<\s*(?:book|source|hadith|verse|surah|steps|suggestions|fatwafull)\b/iu.test(line)) return null;
  const hashMatch = /^(#{1,6})\s+/u.exec(line);
  const hashLen = hashMatch ? hashMatch[1].length : 0;
  const withoutDecor = line.replace(/^\s*(?:#{1,6}\s+|\*\*|[-*•]\s+)*/u, '').replace(/\*\*$/u, '').trim();
  const folded = foldKeepPunct(withoutDecor);

  const km = G5_KIND_RE.exec(folded);
  if (km) {
    let at = G5_ORD_ADJ_M.indexOf(km[2]);
    const feminine = at < 0;
    if (feminine) at = G5_ORD_ADJ_F.indexOf(km[2]);
    const kind = km[1];
    const hasQualifier = !!(km[3] && km[3].trim());
    const subOffset = kind === fold('الدليل') ? 0.75 : 0.5;
    const rank = hashLen > 0 ? hashLen + subOffset : (kind === fold('الدليل') ? 5.5 : 5);
    const rawNoDecor = line.replace(/^\s*(?:#{1,6}\s+|\*\*|[-*•]\s+)*/u, '');
    const bareNounAdjRe = /^[\p{L}\p{M}]+\s+[\p{L}\p{M}]+/u;
    const afterNounAdj = rawNoDecor.replace(bareNounAdjRe, '').replace(/^\s*\*\*\s*/u, '');
    const claimBody = hasQualifier
      ? afterNounAdj.replace(/\*\*$/u, '').trim()
      : afterNounAdj.replace(/^[\s:：—–-]+/u, '').replace(/\*\*$/u, '').trim();
    return { kind, at, feminine, rank, isMarkdown: hashLen > 0, hashLen, hasQualifier, claimBody };
  }

  const am = G5_ADV_RE.exec(folded);
  if (am) {
    const at = G5_ORD_ADVERBS.indexOf(am[1]);
    const rank = hashLen > 0 ? hashLen : 3;
    const rawNoDecor = line.replace(/^\s*(?:#{1,6}\s+|\*\*|[-*•]\s+)*/u, '');
    const claimBody = rawNoDecor.replace(/^[\p{L}\p{M}]+\s*(?:\*\*)?\s*[:：—–،,-]?\s*/u, '').replace(/\*\*$/u, '').trim();
    return { kind: 'adverb', at, feminine: false, rank, isMarkdown: hashLen > 0, hashLen, hasQualifier: false, claimBody };
  }
  return null;
}

export function sectionHeadingRank(body, { isHeadingUnit, isPlainTitleUnit, collectCited, useG5 = false } = {}) {
  const raw = String(body || '').trim();
  if (!raw) return 0;
  if (!useG5) {
    const line = raw.split('\n').at(-1) || '';
    if (!isHeadingUnit?.(line) && !isPlainTitleUnit?.(line)) return 0;
    return /^\s*(#{1,6})\s/u.exec(line)?.[1].length || (/^\*\*/u.test(line) ? 3 : 4);
  }
  if ((collectCited ? collectCited(raw).length > 0 : /\[\[\d+\]\]/u.test(raw))) return 0;
  const lines = raw.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length !== 1) return 0;
  const line = lines[0];
  if (/^<\s*(?:book|source|hadith|verse|surah|steps|suggestions|fatwafull)\b/iu.test(line)) return 0;
  if (line.length > 180) return 0;
  const words = fold(line).split(' ').filter(Boolean);
  if (words.length > 22 || /[.؟!]\s+\S/u.test(line)) return 0;

  const ord = parseSectionOrdinal(line);
  if (ord) return ord.rank;
  const hm = /^#{1,6}\s+\S/u.exec(line);
  if (hm) return /^#{1,6}/u.exec(line)[0].length;
  if (/^\*\*[^*]+\*\*\s*[:：]?$/u.test(line)) return 3;
  if (isHeadingUnit?.(line) || isPlainTitleUnit?.(line)) return 3;
  return 0;
}

export function isSectionClosingTransition(body) {
  const plain = foldKeepPunct(String(body || '').replace(/\[\[[^\]]*\]\]/gu, '').trim());
  return G5_SECTION_CLOSERS_RE.test(plain);
}

const G6_PROOF_LEAD_RE = /^(?:الدليل\s+|الحديث\s+|الاثر\s+|واستدل(?:وا)?\b|ودليل(?:ه|ها|هم|هما)?\b|ومن\s+(?:ادلتهم|ادله|حجتهم|حججهم)\b|وحجت(?:ه|ها|هم|هما)\b)/u;
const G6_REASONING_LEAD_RE = /^[وف]?(?:وجه\s+(?:الدلاله|الاستدلال|دلالته|دلالتها|احتجاجهم|الاحتجاج|الشاهد)|موضع\s+الشاهد|الشاهد\s+(?:منه|منها|فيه|فيها)|دلالته(?:\s+علي|\s+ان|\s*[:：])|دلالتها(?:\s+علي|\s+ان|\s*[:：]))(?=\s|[:：]|$)/u;

export function isProofReasoningUnit(body) {
  const raw = String(body || '').replace(/\[\[[^\]]*\]\]/gu, '').trim();
  if (!raw || /^<\s*(?:steps|suggestions|book|source|hadith|verse|surah)\b/iu.test(raw)) return false;
  const cleaned = raw.replace(/^\s*(?:[-*•]\s+|\*\*)+/u, '').trim();
  const folded = foldKeepPunct(cleaned);
  return G6_REASONING_LEAD_RE.test(folded);
}

export function isProofUnit(body) {
  const raw = String(body || '').replace(/\[\[[^\]]*\]\]/gu, '').trim();
  if (!raw || /^<\s*(?:steps|suggestions|book|source)\b/iu.test(raw)) return false;
  if (isProofReasoningUnit(raw)) return false;
  if (/<\s*(?:hadith|verse)\b/iu.test(raw) || /[﴿﴾]/u.test(raw)) return true;
  const cleaned = raw.replace(/^\s*(?:#{1,6}\s+|\*\*|[-*•]\s+)*/u, '').trim();
  const folded = foldKeepPunct(cleaned);
  const lines = raw.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length === 1 && !/[«»"“”]/u.test(raw) && !/(?:قال|يروي|روي|حديث)\s/u.test(folded)) {
    const ord = parseSectionOrdinal(lines[0]);
    if (ord && !ord.claimBody) return false;
  }
  if (G6_PROOF_LEAD_RE.test(folded)) return true;
  return /[«»]/u.test(raw) && /(?:النبي|رسول\s+الله|حديث\s+\S)/u.test(folded);
}

export function startsStructuredSeriesItem(body, sep) {
  const raw = String(body || '').replace(/\[\[[^\]]*\]\]/gu, '').trim();
  if (!raw || !/\n/u.test(String(sep || ''))) return false;
  const fullFold = fold(raw);
  if (WORKSHOP_TALK_RE.test(fullFold) || /(?:^|\s)(?:لم\s+(?:اقف|اجد|اعثر)|في\s+(?:الصفوف|هذه\s+النصوص))(?=\s|$)/u.test(fullFold)) {
    return false;
  }
  const firstLine = raw.split('\n')[0].trim();
  if (parseSectionOrdinal(firstLine)) return true;
  const f = foldKeepPunct(firstLine);
  return /^(?:مذهب|عند)\s+(?:الحنفيه|المالكيه|الشافعيه|الحنابله)\s*[:：]/u.test(f);
}

export function verifySectionHeadingClaim(unitBody, secRows, {
  pinnedTextOf, isQuran = null, schoolsNamed, licensesOwnSchool, sameStanceOnSchool, canonicalSchools, schoolKeysIn, schoolOfKey, namesSchool, SCHOOL_KEYS,
}) {
  if (!Array.isArray(secRows) || !secRows.length) return [];
  const raw = String(unitBody || '').trim();
  if (hasUnclosedQuote(raw) || WORKSHOP_TALK_RE.test(fold(raw))) return [];
  const ord = parseSectionOrdinal(raw);
  const baseClaim = ord ? ord.claimBody : raw.replace(/^\s*(?:#{1,6}\s+|\*\*)+/u, '').replace(/\*\*$/u, '').trim();
  const cleanedClaim = baseClaim.replace(/\s+(?:ايضا|أَيْضًا|أيضًا|أيضا|كذلك)\s*[.؟!]?\s*$/u, '').trim();
  if (!cleanedClaim) return secRows.map((r) => r.ref);

  const claimFolded = fold(cleanedClaim);
  const officialUsed = G5_OFFICIAL_TERMS.filter((term) => (' ' + claimFolded + ' ').includes(' ' + term + ' '));
  const canon = canonicalSchools ? canonicalSchools(claimFolded) : claimFolded;
  const sKeys = schoolKeysIn ? schoolKeysIn(canon) : [];

  const supporting = secRows.filter((row) => {
    const text = String(pinnedTextOf(row) || '');
    if (!text.trim()) return false;
    const rowFolded = fold(text);
    if (!compatiblePolarity(cleanedClaim, text)) return false;
    if (!quotesStandInText(cleanedClaim, text, isQuran)) return false;
    for (const term of officialUsed) {
      if (!(' ' + rowFolded + ' ').includes(' ' + term + ' ')) return false;
    }
    if (!sentenceSupportedByText(cleanedClaim, text)) return false;
    for (const key of sKeys) {
      const sc = schoolOfKey ? schoolOfKey(key) : '';
      if (!sc) continue;
      const own = licensesOwnSchool && SCHOOL_KEYS ? licensesOwnSchool(canon, key, row, text, SCHOOL_KEYS) : false;
      const named = namesSchool ? (namesSchool(rowFolded, sc, claimFolded)
        && (!sameStanceOnSchool || sameStanceOnSchool(canon, sc, rowFolded, text, claimFolded))) : schoolsNamed(text).has(sc);
      if (!own && !named) return false;
    }
    return true;
  });
  return supporting.map((r) => r.ref);
}

function compactLetters(s) {
  return foldArabic(String(s || '')).replace(/[\s\p{P}\p{S}]/gu, '');
}

export function hasUnclosedQuote(text) {
  const s = String(text || '').trim();
  const openG = (s.match(/«/gu) || []).length > (s.match(/»/gu) || []).length;
  const openC = (s.match(/“/gu) || []).length > (s.match(/”/gu) || []).length;
  const straight = (s.match(/"/gu) || []).length % 2 === 1;
  return openG || openC || (straight && /(?:\.{2,}|…)\s*$/u.test(s));
}

function polaritySignature(folded) {
  const neg = [...folded.matchAll(NEG_RULING_RE)].length;
  const allPos = [...folded.matchAll(POS_RULING_RE)].length;
  const pos = Math.max(0, allPos - neg);
  return { neg, pos };
}

export function compatiblePolarity(claimText, sourceText) {
  const c = polaritySignature(fold(claimText));
  const s = polaritySignature(fold(sourceText));
  if (c.neg > 0 && c.pos === 0 && s.neg === 0 && s.pos > 0) return false;
  if (c.pos > 0 && c.neg === 0 && s.pos === 0 && s.neg > 0) return false;
  return true;
}

function kunyaFold(s) {
  return String(s || '').replace(/(?:^|\s)(?:ابو|ابي|ابا)(?=\s)/gu, (m) => (m.startsWith(' ') ? ' ابو' : 'ابو'));
}

export function cleanClaimedAuthority(raw) {
  let s = fold(String(raw || '').replace(/[\uF000-\uF8FF]/gu, ' '));
  s = s.replace(HONORIFIC_RE, ' ').replace(/\s+/gu, ' ').trim();
  s = s.replace(LEADING_ROLE_RE, '').trim();
  return s;
}

export function authorityForms(raw, { isBook = false, catalogueAuthorsForTitle = null } = {}) {
  const cleaned = cleanClaimedAuthority(raw);
  if (!cleaned || IMPLIED_STOP_WORDS.has(cleaned)) return { implied: IMPLIED_STOP_WORDS.has(cleaned), forms: [] };

  const ownerOfBook = /^صاحب\s+(.+)$/u.exec(cleaned);
  const forms = new Set([cleaned, kunyaFold(cleaned)]);
  if (ownerOfBook) {
    const book = ownerOfBook[1].trim();
    if (book.length >= 4) {
      forms.add(book);
      if (catalogueAuthorsForTitle) {
        for (const author of catalogueAuthorsForTitle(book)) forms.add(fold(author));
      }
    }
    return { implied: false, forms: [...forms].filter((f) => f.length >= 3) };
  }

  const words = kunyaFold(cleaned).split(' ').filter(Boolean);
  const looksLikeBook = isBook || BOOK_GENRE_HEADS.has(words[0] || '') || cleaned.startsWith('الموسوعه');
  if (looksLikeBook) {
    if (words.length >= 3 && words[1] === 'في') forms.add(words.slice(0, 3).join(' '));
    else if (words.length >= 2) forms.add(words.slice(0, 2).join(' '));
    return { implied: false, forms: [...forms].filter((f) => f.length >= 4) };
  }

  const core = words.filter((w) => !TITLE_WORDS.has(w));
  if (core.length >= 1) forms.add(core.join(' '));

  // Extract safe multi-word kunya/nasab/constructs and distinctive trailing nisbas without splitting "عبد الرحمن" -> "الرحمن".
  for (let i = 0; i < core.length; i += 1) {
    const w = core[i];
    if (CONSTRUCT_HEADS.has(w) && core[i + 1]) {
      const pair = w + ' ' + core[i + 1];
      forms.add(pair);
      if (w === 'بن' && i >= 1 && !CONSTRUCT_HEADS.has(core[i - 1])) {
        forms.add(core[i - 1] + ' بن ' + core[i + 1]);
      }
      i += 1;
      continue;
    }
    // Single-word form allowed when core is 1 word, or trailing distinctive nisba/surname >= 5 chars (not a generic school nisba).
    if (core.length === 1 && w.length >= 3) {
      forms.add(w);
    } else if (i === core.length - 1 && w.length >= 5 && !SCHOOL_NISBAS.has(w) && !CONSTRUCT_HEADS.has(core[i - 1] || '')) {
      forms.add(w);
    }
  }
  return { implied: false, forms: [...forms].filter((f) => f.length >= 3) };
}

function containsPhrase(haystackFolded, needleFolded) {
  if (!haystackFolded || !needleFolded) return false;
  const h = ' ' + kunyaFold(haystackFolded) + ' ';
  const n = kunyaFold(needleFolded);
  if (h.includes(' ' + n + ' ')) return true;
  for (const p of ['و', 'ف', 'ب', 'ل', 'ك', 'لل']) {
    const alt = p === 'لل' && n.startsWith('ال') ? 'لل' + n.slice(2) : p + n;
    if (h.includes(' ' + alt + ' ')) return true;
  }
  return false;
}

export function rowMatchesEncyclopediaTitle(row, bookFolded) {
  if (!row || row.kind !== 'encyclopedia') return false;
  const b = fold(bookFolded);
  return b === 'الموسوعه الفقهيه الكويتيه' || b === 'الموسوعه الفقهيه'
    || containsPhrase(fold(row.publisher || row.title || ''), b);
}

export function quotesStandInText(statement, sourceText, isQuran = null, isBoundTitle = null) {
  const s = String(statement || '').replace(/\[\[[^\]]*\]\]/gu, ' ').replace(/<[^>]+>/gu, ' ');
  const rawSource = String(sourceText || '');
  const foldedSource = ' ' + fold(rawSource) + ' ';
  const compactSource = compactLetters(rawSource);
  const evenStraight = (s.match(/"/gu) || []).length % 2 === 0;
  const re = evenStraight ? /«([^«»]+)»|“([^“”]+)”|"([^"\n]+)"/gu : /«([^«»]+)»|“([^“”]+)”/gu;
  for (const m of s.matchAll(re)) {
    const q = (m[1] || m[2] || m[3] || '').trim();
    const qWords = fold(q).split(' ').filter(Boolean);
    if (qWords.length < 2) continue;
    if (isQuran?.(q) || isBoundTitle?.(q)) continue;
    const cq = compactLetters(q);
    const carried = (cq.length >= 12 && compactSource.includes(cq)) || foldedSource.includes(' ' + qWords.join(' ') + ' ');
    if (!carried) return false;
  }
  return true;
}

export function rowSupportsReportedClaim(row, authorityRaw, statement, pinnedText, opts = {}) {
  if (!row || hasUnclosedQuote(statement)) return false;
  const text = String(pinnedText || '');
  if (!text.trim()) return false;
  const readTitles = String((opts.env ?? process.env).BRAIND2_LV2 ?? '').trim().toLowerCase() !== 'off';
  const isBoundTitle = q => {
    const name = fold(q);
    if (row.kind === 'encyclopedia') return [row.publisher, row.title].some(t => t && fold(t) === name);
    if (row.kind !== 'lib_book') return false;
    return [row.bookTitle, row.title, row.sourceBook].some(t => t && fold(t) === name)
      || !!opts.catalogueTitleOfRow?.(row, name);
  };
  if (!quotesStandInText(statement, text, opts.isQuran, readTitles ? isBoundTitle : null)) return false;

  const { implied, forms } = authorityForms(authorityRaw, opts);
  if (implied) {
    return sentenceSupportedByText(statement, text) && compatiblePolarity(statement, text);
  }
  if (!forms.length) return false;
  if (forms.some((f) => rowMatchesEncyclopediaTitle(row, f))) {
    return sentenceSupportedByText(statement, text) && compatiblePolarity(statement, text);
  }

  const metaFolded = fold([row.publisher, row.scholar, row.author, row.bookTitle, row.title, row.sourceBook].filter(Boolean).join(' '));
  const rowFolded = fold(text.replace(/[\uF000-\uF8FF]/gu, ' '));
  const inMeta = forms.some((f) => containsPhrase(metaFolded, f));
  const inBody = forms.some((f) => containsPhrase(rowFolded, f));
  if (!inMeta && !inBody) return false;

  let stripped = fold(statement);
  for (const f of forms) stripped = (' ' + stripped + ' ').replaceAll(' ' + f + ' ', ' ').trim();
  const checkClaim = stripped.split(' ').filter(Boolean).length >= 3 ? stripped : statement;

  if (inMeta && sentenceSupportedByText(checkClaim, text) && compatiblePolarity(statement, text)) return true;

  // Check clauses in the row that name the authority or lie adjacent to it.
  const clauses = text.split(/[.!?\u061f\u061b\n]+/u);
  for (let i = 0; i < clauses.length; i += 1) {
    const windowText = [clauses[i - 1] || '', clauses[i], clauses[i + 1] || ''].join(' ');
    const windowFolded = fold(windowText.replace(/[\uF000-\uF8FF]/gu, ' '));
    if (!forms.some((f) => containsPhrase(windowFolded, f))) continue;
    let evidence = windowFolded;
    for (const f of forms) evidence = (' ' + evidence + ' ').replaceAll(' ' + f + ' ', ' ').trim();
    if ((sentenceSupportedByText(checkClaim, evidence) || sentenceSupportedByText(statement, windowText))
      && compatiblePolarity(statement, windowText)) {
      return true;
    }
  }
  return false;
}

export function classifyFramingUnit(unit, {
  isHeadingUnit, isPlainTitleUnit, statesRuling, nameStatesRuling,
  schoolsNamed, unretrievedBooks, rows, quotesMatn, prophet, grading, consensus, review, MODEL_SOURCE_LINE_RE, useG5 = false, collectCited = null,
}) {
  const raw = String(unit?.body || '').trim();
  if (!raw || unit?.closingOffer || /^<\s*(?:steps|hadith|verse|surah|suggestions|book|source)\b/iu.test(raw)) return null;
  if (MODEL_SOURCE_LINE_RE.test(raw) || quotesMatn || prophet || grading || consensus.length > 0) return null;
  if (WORKSHOP_TALK_RE.test(fold(raw))) return null;

  const lines = raw.split('\n').map((l) => l.trim()).filter(Boolean);
  const lastLine = lines.at(-1) || '';
  const singleHeading = lines.length === 1 && (isHeadingUnit(lastLine) || isPlainTitleUnit(lastLine));
  if (singleHeading) {
    const hasHardAttr = (review?.annotations || []).some((n) => n.claimedAuthority && !GENERAL_GROUPS.has(fold(n.claimedAuthority)) && !schoolsNamed(n.claimedAuthority).size);
    if (hasHardAttr || unretrievedBooks(lastLine, rows).length > 0) return null;
    if (useG5 && G5_OFFICIAL_TERMS.some((term) => (' ' + fold(lastLine) + ' ').includes(' ' + term + ' '))) return null;
    const hSchools = [...schoolsNamed(lastLine)];
    const rank = useG5
      ? (sectionHeadingRank(lastLine, { isHeadingUnit, isPlainTitleUnit, collectCited, useG5: true }) || 4)
      : (/^\s*(#{1,6})\s/u.exec(lastLine)?.[1].length || (/^\*\*/u.test(lastLine) ? 3 : 4));
    return {
      kind: 'frame',
      rank,
      requiredSchools: hSchools,
    };
  }

  // Merged announcing lead-in + heading (e.g. "المسألة فيها أقوال...:\n\n## أولا: ...")
  if (lines.length >= 2 && (isHeadingUnit(lastLine) || isPlainTitleUnit(lastLine))) {
    const preamble = lines.slice(0, -1).join(' ');
    const preFolded = fold(preamble);
    const preSchools = [...schoolsNamed(preamble)];
    const hasHardAttr = (review?.annotations || []).some((n) => n.claimedAuthority && !GENERAL_GROUPS.has(fold(n.claimedAuthority)) && !schoolsNamed(n.claimedAuthority).size);
    if (!statesRuling(preFolded) && !nameStatesRuling(preFolded) && preSchools.length === 0
      && !hasHardAttr && unretrievedBooks(raw, rows).length === 0
      && (/[:：]\s*$/u.test(preamble) || ANNOUNCING_RE.test(preFolded))) {
      const hSchools = [...schoolsNamed(lastLine)];
      const rank = /^\s*(#{1,6})\s/u.exec(lastLine)?.[1].length || (/^\*\*/u.test(lastLine) ? 3 : 4);
      return {
        kind: 'frame',
        rank,
        requiredSchools: hSchools,
      };
    }
  }

  // Standalone announcing lead-in before cited units
  if (lines.length === 1) {
    const folded = fold(raw);
    const uSchools = [...schoolsNamed(raw)];
    const hasHardAttr = (review?.annotations || []).some((n) => n.claimedAuthority && !GENERAL_GROUPS.has(fold(n.claimedAuthority)));
    if (!statesRuling(folded) && !nameStatesRuling(folded) && uSchools.length === 0
      && !hasHardAttr && unretrievedBooks(raw, rows).length === 0 && ANNOUNCING_RE.test(folded)) {
      return { kind: 'frame', rank: 0, requiredSchools: [] };
    }
  }
  return null;
}

export function verifyOwnSearchAbsence(body, {
  opensOnOwnSearch, schoolsNamed, statesSchoolAbsence, nameStatesRuling, nameReportsSpeech, carriesGradeClaim,
  rows, heldUnits, positionedSchools, nearAfter, pinnedTextOf, question = '', willBeWithheldByA5 = false,
}) {
  if (!opensOnOwnSearch(body)) return false;
  const plain = String(body || '').replace(/\[\[[^\]]*\]\]/gu, ' ').trim();
  if (hasUnclosedQuote(plain) || /<\s*(?:hadith|steps)\b/iu.test(plain)) return false;
  const folded = fold(plain);
  if (WORKSHOP_TALK_RE.test(folded)) return false;

  const schools = [...schoolsNamed(plain)];
  if (schools.length > 0 && !statesSchoolAbsence(plain)) return false;

  const isComparativeRow = (r) => r && (r.kind === 'encyclopedia'
    || (r.kind === 'lib_book' && (comparativeBook(r) || fold(r.bookTitle || r.title || '').startsWith('الموسوعه الفقهيه'))));

  const clauses = plain.split(/[،,؛.!؟—–]+/u).map((c) => c.trim()).filter(Boolean);
  for (const clause of clauses.slice(1)) {
    const cf = fold(clause);
    if (!cf) continue;
    if (/^(?:[وف]?(?:لا|ولم)\s+(?:علي|في|عن|وجدت|اقف|اجد|يرد|ترد))/u.test(cf)) {
      if (nameStatesRuling(cf) || carriesGradeClaim(clause)) return false;
      continue;
    }
    if (EXPLANATORY_ABSENCE_CLAUSE_RE.test(cf)) {
      if (nameStatesRuling(cf) || carriesGradeClaim(clause)) return false;
      continue;
    }
    if (FOUND_IN_COMPARATIVE_RE.test(cf)) {
      if (!rows.some(isComparativeRow)) return false;
      continue;
    }
    if (nameStatesRuling(cf) || (nameReportsSpeech && nameReportsSpeech(cf)) || carriesGradeClaim(clause)) return false;
  }

  const ownBooks = OWN_BOOKS_ABSENCE_RE.test(folded);
  const subtopic = SUBTOPIC_ABSENCE_RE.test(folded);

  const rowNamesSchoolOnQuestion = (r, school) => {
    const rt = pinnedTextOf(r);
    if (!schoolsNamed(rt).has(school)) return false;
    if (!question) return true;
    const chunks = rt.split(/[.!?\u061f\u061b\n]+/u);
    for (let i = 0; i < chunks.length; i += 1) {
      if (!schoolsNamed(chunks[i]).has(school)) continue;
      const win = [chunks[i - 1] || '', chunks[i], chunks[i + 1] || ''].join(' ');
      if (sentenceSupportedByText(question, win)) return true;
    }
    return false;
  };

  for (const school of schools) {
    const inAbsenceClause = clauses.some((c) => {
      const cf = fold(c);
      return !FOUND_IN_COMPARATIVE_RE.test(cf) && schoolsNamed(c).has(school);
    });
    if (!inAbsenceClause) continue;

    const hasOwnRow = rows.some((r) => r.kind === 'lib_book' && !comparativeBook(r) && !isComparativeRow(r) && schoolOfRow(r) === school);
    const hasHeldDraft = heldUnits.some((u) => schoolsNamed(u.text).has(school) && !statesSchoolAbsence(u.text)
      && (u.refs || []).some((ref) => {
        const r = rows.find((x) => Number(x.ref) === Number(ref));
        if (!r) return false;
        if (r.kind === 'lib_book' && !comparativeBook(r) && schoolOfRow(r) === school) return true;
        if (isComparativeRow(r)) {
          return schoolsNamed(pinnedTextOf(r)).has(school);
        }
        return false;
      }));
    if (hasOwnRow || hasHeldDraft) {
      if (!willBeWithheldByA5) return false;
    }
    if (!ownBooks) {
      if (positionedSchools.has(school) && !subtopic) return false;
      if ((nearAfter || []).slice(0, 2).some((piece) => schoolsNamed(piece.body).has(school) && !statesSchoolAbsence(piece.body) && !SUBTOPIC_ABSENCE_RE.test(fold(piece.body)) && !subtopic)) {
        return false;
      }
      if (!subtopic && rows.filter(isComparativeRow).some((r) => rowNamesSchoolOnQuestion(r, school))) {
        return false;
      }
    }
  }
  return true;
}

export function findBelongingRefs(unit, near, byRef, { stripCitations, collectCited, dependentKind, pinnedTextOf }) {
  const raw = String(unit?.body || '').trim();
  if (!raw || unit?.closingOffer || /^<\s*(?:steps|suggestions|verse|surah)\b/iu.test(raw)) return [];
  if (hasUnclosedQuote(raw)) return [];

  const plain = stripCitations(raw).trim();
  const folded = fold(plain);
  const after = near?.after || [];
  if (!after.length) return [];

  const personalWords = PERSONAL_CASE_WORDS.filter((w) => (' ' + folded + ' ').includes(' ' + w + ' '));
  if (personalWords.length > 0 || SECOND_PERSON_VERDICT_RE.test(folded)) return [];
  const filterPersonal = (refs) => refs;

  // 1. Hadith card or numbered evidence header ("الدليل الأول: ...") paired with its immediately following explanation/source unit
  if (/<\s*hadith\b/iu.test(raw) || /^(?:الدليل|الحديث|الاثر)\s+/u.test(folded)) {
    const next = after[0];
    const refs = next ? collectCited(next.body).filter((r) => byRef.has(r)) : [];
    return filterPersonal(refs);
  }

  // 2. Question / سُئل / dialogue turn leading into an answered cited turn
  if (DIALOGUE_OPEN_RE.test(plain) || DIALOGUE_LEAD_RE.test(folded) || SPEECH_TURN_RE.test(folded)) {
    for (let i = 0; i < Math.min(after.length, 6); i += 1) {
      const piece = after[i];
      const pf = fold(stripCitations(piece.body).trim());
      const refs = collectCited(piece.body).filter((r) => byRef.has(r));
      if (i === 0 && refs.length) return filterPersonal(refs);
      if (!SPEECH_TURN_RE.test(pf) && !/[?؟]["»”']?\s*$/u.test(stripCitations(piece.body).trim())) break;
      if (refs.length) return filterPersonal(refs);
    }
  }

  // 3. Same-paragraph connected sentence or next sentence that grammatically leans back on this unit
  const next = after[0];
  if (next) {
    const nextPlain = stripCitations(next.body).trim();
    const sameParagraph = !/\n/u.test(String(next.sep || ''));
    const nextLeans = !!dependentKind(nextPlain);
    if (sameParagraph || nextLeans) {
      const refs = collectCited(next.body).filter((r) => byRef.has(r));
      return filterPersonal(refs);
    }
  }
  return [];
}

export function pairedRowSupportsUnit(unitBody, candidateRows, { stripCitations, pinnedTextOf, isQuran = null }) {
  if (!candidateRows.length) return [];
  const raw = String(unitBody || '').trim();
  if (/<\s*hadith\b/iu.test(raw)) {
    return candidateRows.map((r) => r.ref);
  }
  const plain = stripCitations(raw).replace(/<[^>]+>/gu, ' ').trim();
  const folded = fold(plain);
  const words = folded.split(' ').filter(Boolean);
  const isShortSpeech = SPEECH_TURN_RE.test(folded) && words.length >= 2 && words.length <= 8;
  const speechContent = folded.replace(/^(?:[وف]?(?:قال(?:ت|وا)?|قلت|فاجاب(?:ت)?|اجاب(?:ت)?|فقيل|قيل))\s*/u, '').trim();

  const supporting = candidateRows.filter((row) => {
    const text = pinnedTextOf(row);
    if (!text) return false;
    if (!compatiblePolarity(plain, text)) return false;
    if (!quotesStandInText(plain, text, isQuran)) return false;
    if (sentenceSupportedByText(plain, text)) return true;
    if (isShortSpeech && speechContent.length >= 2 && (' ' + fold(text) + ' ').includes(' ' + speechContent + ' ')) {
      return true;
    }
    return false;
  });
  return supporting.map((r) => r.ref);
}

export function citationContext(refsOf, isBoundary, opts = {}) {
  const { rankFn = null, closesViewFn = null, collectAllSection = false } = opts;
  const pieces = [];
  let closed = false;
  let wake = null;

  function rankOf(body) {
    if (rankFn) return rankFn(body);
    const line = String(body || '').trim().split('\n').at(-1) || '';
    if (!isBoundary(line)) return 0;
    return /^\s*(#{1,6})\s/u.exec(line)?.[1].length || (/^\*\*/u.test(line) ? 3 : 4);
  }

  function nearby(unit, mode = 'pair') {
    const start = unit.d5Start;
    const end = unit.d5End;
    if (!Number.isInteger(start) || !Number.isInteger(end)) return null;
    if (mode === 'next') {
      return { after: pieces.slice(end + 1, end + 2), done: closed || pieces.length > end + 1 };
    }
    const after = [];
    let done = false;
    const maxLook = mode === 'siblings' ? 28 : (mode === 'section' ? (collectAllSection ? 20 : 14) : 7);
    const ownRank = (mode === 'section' || mode === 'siblings') ? (rankOf(unit.body) || 1) : 0;

    for (const piece of pieces.slice(end + 1, end + 1 + maxLook)) {
      if (mode === 'siblings') {
        const r = rankOf(piece.body);
        if (r > 0 && r < ownRank) { done = true; break; }
        after.push(piece);
      } else if (mode === 'section') {
        const r = rankOf(piece.body);
        if (r > 0 && r <= ownRank) { done = true; break; }
        if (collectAllSection && ownRank >= 5 && closesViewFn && closesViewFn(piece.body)) { done = true; break; }
        after.push(piece);
        if (!collectAllSection && refsOf(piece.body).length > 0) { done = true; break; }
      } else {
        if (isBoundary(piece.body)) { done = true; break; }
        after.push(piece);
        if (refsOf(piece.body).length > 0) { done = true; break; }
        const pf = fold(String(piece.body || '').replace(/\[\[[^\]]*\]\]/gu, '').trim());
        if (!SPEECH_TURN_RE.test(pf) && !/[?؟]["»”']?\s*$/u.test(String(piece.body || '').trim())) {
          done = true;
          break;
        }
      }
    }
    if (pieces.length >= end + 1 + maxLook) done = true;
    return { after, done: closed || done };
  }

  return {
    register(units) {
      for (const unit of units) {
        unit.d5Start = pieces.length;
        unit.d5End = pieces.length;
        pieces.push(unit);
      }
      wake?.();
    },
    close() {
      closed = true;
      wake?.();
    },
    async read(unit, mode = 'pair') {
      if (!mode) return nearby(unit, 'pair');
      let ctx = nearby(unit, mode);
      while (ctx && !ctx.done) {
        await new Promise((resolve) => { wake = resolve; });
        wake = null;
        ctx = nearby(unit, mode);
      }
      return ctx;
    },
  };
}
