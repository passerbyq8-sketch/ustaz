import { normalizeForCompare, normalizeReaderMarks, serverOwnedBlock, HEADING_TEXT, BRIEF_ANSWER_HEAD } from '../full-fatwa.js';
import { normalizeArabic } from '../route-classify.js';
import { uncreditedProphetWordings, e3WithoutUncredited } from '../bw2-units.js'; // ORDER CURE R6, cure E3
import { askedHadithOf, carriesGradeClaim, collectionsNamed, kindOrdinalOf, nameStatesRuling, narratorsNamed, orphanWords, pointsBackAtWords, propheticAscriptionOf, renumberKindOrdinal, renumberOrdinal, researcherSchoolOnPage, rowCollectorsFor, rowGradeClaims, schoolsNamed } from '../bw2-units.js';
import { asksCollectorName, asksGradeWord, asksNarratorName, gradeDisputeStated, gradeStatedAtHead, graderNamed, madhhabsAsked } from '../completion-ledger.js';
import { MADHHAB_BOOKS_PRIMARY } from '../madhhab-books.js';
import { issueTerms, stemWord } from '../question-terms.js';
import { findQuranAll, quranRunsIn, quranVerseWords } from '../frozen-text.js';
import { findTargets, parentheticalSlot, sourceNarrationTails } from '../takhrij.js';
import { ladderRowFor, TAKHRIJ_LADDER } from '../takhrij-ladder.js';
import { explicitNarrations, hasBrokenCutSentence, cleanRenderedPunctuation, creditVisibleFatwaBlockFromProofs, j3TransmittedCollectorClause, insertJ3TransmissionAt, stripJ3TransmissionTail, ruleE1On, ruleE2On, ruleE3On, ruleE4On, ruleF1On, ruleF2On } from '../bw2-narration-context.js';
import { SURAH_AR } from '../lang/surah-names.js';
import { placeVerseMarks } from '../verse-shown.js'; // ORDER CC7, cure F1
import { frameNamesProphet, reviewAnswer, sentenceSupportedByText } from '../output-reviewer.js';
import { b2NoLinkSourceLine, b2RowCollectorWords, B2_SCHOLAR_OFFER_FORM } from '../braind-b2.js';
import { composeSourceList, pickBookCards, pickReaderCards, reviewerEvidence } from '../free-brain/loop.js';
import { authorRoleOf } from '../free-brain/compiled-fatwa-books.js';
import { schoolOfRow } from '../madhhab-books.js';
import { compatiblePolarity, rowSupportsReportedClaim } from '../citation-section.js';
import { researcherLiveOn, researcherChecksOn, researcherWireOn, researcherNarrationOn, researcherLeadOn, researcherG1On, researcherG7On, researcherJ1On, researcherJ2On, researcherJ3On, researcherJ5On, researcherK3On, researcherK3BOn } from './instructions.js';

const REF = /\[\[(\d+)\]\]/gu;
const REF_GROUP = /\[\[\d+\]\](?:[ \t]*\[\[\d+\]\])*/gu;
const QUOTES = /«([^«»]+)»|“([^“”]+)”|"([^"\n]+)"|‘([^‘’]+)’|'([^'\n]+)'/gu;
const MARKUP = /[<>\[\]`]|&(?:lt|gt|#\w+);|(?:https?:\/\/|@@)|[\u0000-\u0008\u000b\u000c\u000e-\u001f\u202a-\u202e\u2066-\u2069]/iu;
const DIVINE = /(?:[وف]?(?:قال|يقول)\s+(?:الله(?:\s+(?:تعالى|عز وجل|سبحانه(?: وتعالى)?))?|تعالى|سبحانه)|[وف]?(?:قوله|لقوله|بقول)\s+(?:تعالى|سبحانه|عز وجل)|الآية\s*[:：])/u;
import { ruleE9On } from '../bw2-narration-context.js'; // ORDER CURE R6 (CC6), cure E9
const CLAIM = /(?:^|\s)[وف]?(?:يجب|وجب|واجب|يصح|تصح|صح|باطل|يبطل|يلزم|لزوم|لازم|يجوز|جائز|محرم|يحرم|حرام|حلال|مباح|مكروه|يكره|يسن|يستحب|مندوب|اتفق|أجمع|قال|روي|روى|ذهب|يرى|المعتمد|الراجح|عليه|اختار|العلماء|الجمهور)(?:\s|$)/u;
const HEADING_CLAIM = /(?:^|\s)[وف]?(?:يجب|وجب|واجب|يصح|تصح|صح|باطل|يبطل|يلزم|لزوم|لازم|يجوز|جائز|محرم|يحرم|حرام|حلال|مباح|مكروه|يكره|يسن|يستحب|مندوب|اتفق|أجمع|قال|روي|روى|ذهب|يرى|اختار)(?:\s|$)/u;
const GRADE_WORD = /(?:^|[\s(،:ـ])[وف]?(?:صحيح|حسن|ضعيف|موضوع|صحيحة|حسنة|ضعيفة|صححه|حسنه|ضعفه|موضوعا)(?=[\s،.؛):]|$)/u;
const MARKS = /[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/gu;
const deaccent = text => normalizeForCompare(text).replace(MARKS, '');
const unique = values => [...new Set(values)];
const refsIn = value => unique([...value.matchAll(REF)].map(m => Number(m[1])));
const stripped = value => value.replace(REF, ' ');
const quoteOf = m => m.slice(1).find(Boolean) || '';

const foldWords = text => normalizeArabic(String(text || '')).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

function exact(needle, haystack, flexible = false) {
  const wanted = deaccent(needle);
  if (!/\p{L}/u.test(wanted)) return false;
  const escaped = wanted.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (new RegExp('(?<![\\p{L}\\p{N}])' + escaped + '(?![\\p{L}\\p{N}])', 'u').test(deaccent(haystack))) return true;
  if (!flexible) return false;
  const hayWords = ' ' + foldWords(haystack) + ' ';
  const parts = String(needle || '').split(/(?:\.{3}|…)/gu).map(foldWords).filter(Boolean);
  if (!parts.length) return false;
  if (parts.length > 1 && parts.some(p => p.split(' ').length < 3)) return false;
  let pos = 0;
  for (const part of parts) {
    const idx = hayWords.indexOf(' ' + part + ' ', pos);
    if (idx < 0) return false;
    pos = idx + part.length + 1;
  }
  return true;
}

function arabicProse(text) {
  const words = text.match(/\p{L}[\p{L}\p{M}]*/gu) || [];
  const arabic = words.filter(word => /^\p{Script_Extensions=Arabic}+$/u.test(word));
  const foreign = words.filter(word => !arabic.includes(word));
  if (!arabic.length || foreign.some(word => !/^\p{Script=Latin}+$/u.test(word))) return false;
  if (!foreign.length) return true;
  // An Arabic explanation may mention MRI or a catalogue identifier. An
  // isolated Arabic label followed by a foreign-language claim is not prose.
  return arabic.length > foreign.length && arabic.join('').length >= foreign.join('').length
    && !/\p{Script=Latin}+[ \t]+\p{Script=Latin}+[ \t]+\p{Script=Latin}+/u.test(text);
}

function quoteSpans(text) {
  return [...text.matchAll(QUOTES)].map(m => ({ text: quoteOf(m), start: m.index, end: m.index + m[0].length }));
}

// One source passage with one quotation inside it. Keep the source's inner boundaries and
// require the complete surrounding words, in order, on the same side of those boundaries.
function nestedSourcePassage(text, items, proofs) {
  if (items.length !== 1 || items[0].kind === 'verse') return null;
  const span = /^([^«»]*)«([^«»]+)«([^«»]+)»([^«»]*)»([^«»]*)$/u.exec(text);
  if (!span) return null;
  const [, intro, before, matn, after, tail] = span;
  if (!/(?:^| )(?:لقوله|بقوله|قوله|قال|يقول) (?:عليه السلام|النبي|رسول الله)$/u.test(foldWords(before))) return null;
  const lead = /(?:لقوله|بقوله|قوله|قال|يقول)[\s-]+(?:عليه[\s-]+السلام|النبي|رسول[\s-]+الله)[\s:،-]*$/u.exec(deaccent(before));
  if (!lead || GRADE_WORD.test(deaccent(before + ' ' + after))) return null;
  const matches = proofs.filter(p => p?.matn && foldWords(p.matn) === foldWords(matn));
  const collector = matches[0]?.collector;
  if (!collector || !matches.every(p => p.collector === collector)
    || !TAKHRIJ_LADDER.some(r => !r.grader && r.display === collector)) return null;
  const source = items[0].text;
  const held = [...source.matchAll(/«([^«»]+)»/gu)].some(m =>
    foldWords(m[1]) === foldWords(matn)
    && (' ' + foldWords(source.slice(0, m.index))).endsWith(' ' + foldWords(before))
    && (!foldWords(after) || (foldWords(source.slice(m.index + m[0].length)) + ' ').startsWith(foldWords(after) + ' ')));
  if (!held) return null;
  const named = writerCollectorCredit(after, 0)?.named || [];
  if (collectionsNamed(before + ' ' + after + ' ' + tail).some(n => normalizeArabic(n) !== normalizeArabic(collector))
    || writerCollectorCredit(tail, 0)) return null;
  const outer = '«' + before + '«' + matn + '»' + after + '»';
  const surrounding = [deaccent(before).slice(0,lead.index),after].filter(s => /\p{L}/u.test(s)).map(s => '«' + s + '»').join(' ');
  return { checkText: intro + '«' + before + ' ' + matn + ' ' + after + '»' + tail, narrationText:intro + surrounding + tail,
    shown: intro + outer + (named.length ? '' : ' (الحديث أخرجه ' + collector + ')') + tail };
}

// A marker group belongs to the words immediately before it. Markers from
// the next statement must never rescue this statement's quote or school.
function citationGroups(text, ctx = {}) {
  const groups = [];
  let end = 0;
  for (const hit of text.matchAll(REF_GROUP)) {
    groups.push({ value: text.slice(end,hit.index), markers: hit[0], refs: refsIn(hit[0]) });
    end = hit.index + hit[0].length;
  }
  if (end < text.length || !groups.length) groups.push({ value: text.slice(end), markers: '', refs: [] });
  if (researcherLiveOn(ctx.env) && groups.length >= 2) {
    const tail = groups[groups.length - 1];
    const prev = groups[groups.length - 2];
    const pureAbsenceTail = absence(tail.value) && !CLAIM.test(deaccent(tail.value)) && !schoolsNamed(tail.value).size && !quoteSpans(tail.value).length;
    if (!tail.refs.length && /\p{L}/u.test(tail.value) && !pureAbsenceTail
      && prev.refs.length && !prev.refs.some(r => ctx.opened?.get(r)?.kind === 'verse')) {
      const rest = tail.value.trimStart();
      prev.value = prev.value.replace(/[ \t]+$/u, '') + (/^[,،؛.:：!؟]/u.test(rest) ? '' : ' ') + rest;
      groups.pop();
    }
  }
  return groups;
}

const OWN_SCHOOL_VOICE = /(?:^|\s)[وفبل]?(?:عندنا|أصحابنا|مذهبنا|في\s+المذهب)(?=\s|$)/u;
const REPORTED_SCHOOL_RE = /(?:^|[\s،؛.])[وف]?(?:نقل|حكى|ذكر|روى)\s+\S+(?:\s+\S+){0,2}\s+عن\s+/u;
const FOUR_SCHOOLS_COLLECTIVE_RE = /(?:^|\s)[وفبل]?(?:الأئمة|المذاهب|الفقهاء)\s+الأربعة(?=\s|[،.؛:؟!)]|$)/u;
const FOUR_SCHOOLS_QUESTION_FRAMING_RE = /(?:يسأل|سؤال|أقوال|آراء|مذاهب|خلاف|اختلاف|اختلف|اختلفت)\s+(?:\S+\s+){0,2}[وفبل]?(?:الأئمة|المذاهب|الفقهاء)\s+الأربعة/u;

function itemSupportsSentenceSchool(sent, school, item, j5 = false) {
  if (item?.kind !== 'lib_book') return false;
  if (researcherSchoolOnPage(sent, school, item.row, item.text)) return true;
  const text = String(item.text || '');
  if (!sentenceSupportedByText(sent, text)) return false;
  if (j5 && FOUR_SCHOOLS_COLLECTIVE_RE.test(deaccent(text))) {
    const fourClauses = text.split(/[.!؟؛\n]+/u).filter(c => {
      const dc = deaccent(c);
      return FOUR_SCHOOLS_COLLECTIVE_RE.test(dc) && !/(?:^|\s)(?:إلا|خلاف|خلافا|عدا|سوى)(?=\s|$)/u.test(dc);
    });
    if (fourClauses.some(c => compatiblePolarity(sent, c))) return true;
  }
  const rowSchool = schoolOfRow(item.row);
  if (rowSchool === school) {
    return (OWN_SCHOOL_VOICE.test(deaccent(text)) || schoolsNamed(text).has(school)) && compatiblePolarity(sent, text);
  }
  if (!rowSchool && schoolsNamed(text).has(school)) {
    const clauses = text.split(/[.!؟؛\n]+/u).filter(c => schoolsNamed(c).has(school));
    return clauses.some(c => compatiblePolarity(sent, c));
  }
  const unquoted = sent.replace(QUOTES, ' ');
  if (!schoolsNamed(unquoted).has(school) && schoolsNamed(text).has(school)) return true;
  if (REPORTED_SCHOOL_RE.test(deaccent(unquoted)) && schoolsNamed(text).has(school)) {
    const clauses = text.split(/[.!؟؛\n]+/u).filter(c => schoolsNamed(c).has(school));
    return clauses.some(c => compatiblePolarity(sent, c));
  }
  return false;
}

function splitOutsideQuotes(text) {
  const s = String(text || '');
  const out = [];
  let start = 0;
  let endMark = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (endMark) {
      if (ch === endMark) endMark = '';
      continue;
    }
    if (ch === '«') { endMark = '»'; continue; }
    if (ch === '“') { endMark = '”'; continue; }
    if (ch === '"') { endMark = '"'; continue; }
    if (/[.!؟؛\n]/u.test(ch)) {
      const part = s.slice(start, i).trim();
      if (part) out.push(part);
      start = i + 1;
    }
  }
  const tail = s.slice(start).trim();
  if (tail) out.push(tail);
  return out;
}

function schoolSupported(claim, items, ctxEnv) {
  const checksOn = researcherChecksOn(ctxEnv);
  const g1 = researcherG1On(ctxEnv);
  const j5 = researcherJ5On(ctxEnv);
  return [...schoolsNamed(claim)].every(school => {
    if (items.some(item => item.kind === 'lib_book' && researcherSchoolOnPage(claim,school,item.row,item.text))) return true;
    if (!checksOn) return false;
    const rawSents = g1 ? splitOutsideQuotes(claim) : claim.split(/[.!؟؛\n]+/u).map(s => s.trim()).filter(Boolean);
    const sentences = rawSents.filter(s => s && schoolsNamed(s).has(school));
    return sentences.length > 0 && sentences.every(sent => items.some(item => itemSupportsSentenceSchool(sent, school, item, j5)));
  });
}

function unsupportedCompilerAttribution(claim, items, mode) {
  const compiler = item => item.kind === 'lib_book' && (item.row?.authorRole === 'compiler'
    || authorRoleOf(item.row?.recordId || item.row?.subjectId) === 'compiler');
  if (!items.some(compiler)) return false;
  const evidence = items.map(item => ({ ...reviewerEvidence(item.row || {}), snippet:item.text,
    ...(compiler(item) ? {authorRole:'compiler'} : {}) }));
  const review = reviewAnswer({text:claim,evidence,domain:'fiqh',mode});
  return review.annotations.some(note => note.action === 'removed-unsupported-attribution');
}

// A collector's own proved hadith can share an interior phrase with an ayah.
function overlappingHadith(piece, items, proofs, env) {
  if (!cc8On(env, 'BRAIND2_W6') || items.length !== 1 || items[0].kind !== 'lib_book'
    || DIVINE.test(deaccent(piece)) || /[﴿﴾{}]/u.test(piece)) return false;
  const item = items[0];
  const collector = ladderRowFor(cc8BookOf(item));
  if (!collector || collector.grader || !collectionsNamed(piece).includes(collector.display)) return false;
  for (const q of quoteSpans(piece)) {
    if (!proofs.some(p => p.collector === collector.display && foldWords(p.matn) === foldWords(q.text))
      || !quoteSpans(item.text).some(s => foldWords(s.text) === foldWords(q.text))) continue;
    const runs = quranRunsIn(q.text);
    if (runs.length !== 1 || findQuranAll(q.text).length) continue;
    const run = runs[0];
    if (!/\p{L}/u.test(q.text.slice(0, run.start)) || !/\p{L}/u.test(q.text.slice(run.end))) continue;
    const words = foldWords(q.text).split(' ');
    const nearlyWhole = run.refs.some(ref => {
      const verse = quranVerseWords(ref);
      if (!verse.length || run.phrase.split(' ').length >= verse.length) return true;
      for (let pos = 0; pos <= words.length - verse.length; pos++) {
        if (verse.filter((word, i) => word !== words[pos + i]).length <= 1) return true;
      }
      return false;
    });
    if (!nearlyWhole && !canonicalVerse(piece.slice(0,q.start) + ' ' + piece.slice(q.end), []).reason) return true;
  }
  return false;
}

const verseToken = ref => '[[' + ref + ']]';
function canonicalVerse(text, verseItems, env) {
  // Standalone recitation and the words following a divine attribution can
  // only be materialized by an actual opened coordinate.
  const divine = DIVINE.exec(deaccent(text));
  const marked = /[﴿﴾{}]/u.test(text);
  const verses = verseItems.filter(v => Number.isInteger(v.sura) && v.sura > 0 && Number.isInteger(v.aya) && v.aya > 0 && v.text);
  if (divine || marked || verses.length) {
    const clean = deaccent(text).trim();
    const lead = DIVINE.exec(clean);
    const after = (lead ? clean.slice(lead.index + lead[0].length) : clean)
      .replace(/^[\s:：«“"﴿{.،؛]+|[\s.!؟»”"﴾}،؛]+$/gu,'');
    if (!after && verses.length && !marked) return { text };
    if (lead && !marked && verses.length === 1 && cc8On(env, 'BRAIND2_W7')) {
      const locator = /^في\s+(?:سورة|آية)\s+(.+)$/u.exec(clean.slice(lead.index + lead[0].length).trim());
      const name = SURAH_AR[verses[0].sura - 1];
      if (locator && name && deaccent(locator[1]) === deaccent(name)
        && !canonicalVerse(clean.slice(0, lead.index), []).reason) return { text };
    }
    // Prose merely introducing a verse, e.g. "ودليل ذلك [[2]]", remains
    // ordinary prose. A cited quotation or explicit recitation must match.
    const verse = verses.find(item => normalizeArabic(after) === normalizeArabic(item.text));
    if (verse) return { text: lead ? clean.slice(0,lead.index + lead[0].length) + ': ' : '' };
    if (lead || marked || (verses.length && /[«“"]/u.test(text))) return { reason:'quran_not_canonical' };
  }
  for (const quote of quoteSpans(text)) if (findQuranAll(quote.text).length) return { reason:'quran_not_canonical' };
  for (const run of quranRunsIn(text)) {
    // The tree also indexes three-word everyday expressions. A whole
    // recitation or a distinctly longer run cannot be left as writer prose.
    if (run.phrase.split(' ').length >= 5 || normalizeArabic(text) === normalizeArabic(run.phrase)) return { reason:'quran_not_canonical' };
  }
  return { text };
}

function gradeName(verb) {
  return ({ صححه:'صحيح', حسنه:'حسن', ضعفه:'ضعيف' })[verb] || '';
}

// The writer's entire isolated sentence supplies all four fields of one proof, in their own roles.
function isolatedProvedGrade(value, proofs) {
  const claim = /^[وف]?حديث\s+«([^«»]+)»\s+أخرجه\s+([^،.]+)،\s+وهو\s+([^،.«»]+?)\s+كما\s+في\s+(?:«([^«»]+)»|([^«».]+))\.?$/u.exec(deaccent(value).trim());
  if (!claim) return false;
  const [, matn, collector, grade, quotedBook, bareBook] = claim;
  const book = quotedBook || bareBook;
  if (!TAKHRIJ_LADDER.some(row => row.grader && deaccent(row.display) === book)) return false;
  const matching = proofs.filter(p => p?.matn && deaccent(p.matn) === matn);
  return matching.length > 0 && matching.every(p => deaccent(p.collector) === collector
    && deaccent(p.grade) === grade && deaccent(p.gradedBy) === book);
}

const HADITH_TOPIC_RE = /(?:^|[^\p{L}])[وفبل]?(?:ال)?(?:حديث|أحاديث|احاديث|الخبر|الأثر|الاثر|الرواية|الروايه|الإسناد|الاسناد|سنده|إسناده|اسناده|مرفوعا?|موقوفا?|مرسلا?|أخرجه|اخرجه|رواه|خرجه)(?=$|[^\p{L}])/u;
const HADITH_GRADER_NAME_RE = /(?:الألباني|الالباني|الأرنؤوط|الارنؤوط|الترمذي|الحاكم|الذهبي|ابن حجر|الهيثمي|المنذري|العراقي|السخاوي|العجلوني|الدارقطني|ابن معين|أبو حاتم|أبي حاتم|ابو حاتم|ابي حاتم|أبو زرعة|أبي زرعة|ابو زرعه|ابي زرعه|ابن حبان|ابن خزيمة|ابن الجوزي|ابن الصلاح|البوصيري|النووي|أحمد|احمد|البخاري)/u;
const HADITH_GRADER_NAME_K3_RE = /(?:شعيب الأرناؤوط|شعيب الارناؤوط|شعيب الأرنؤوط|شعيب الارنؤوط|الأرناؤوط|الارناؤوط|الأرنؤوط|الارنؤوط|الألباني|الالباني|أحمد شاكر|احمد شاكر|مقبل الوادعي|الوادعي|الترمذي|الحاكم|الذهبي|ابن حجر|الهيثمي|المنذري|العراقي|السخاوي|العجلوني|الدارقطني|ابن معين|أبو حاتم|أبي حاتم|ابو حاتم|ابي حاتم|أبو زرعة|أبي زرعة|ابو زرعه|ابي زرعه|ابن حبان|ابن خزيمة|ابن الجوزي|ابن الصلاح|البوصيري|النووي|أحمد|احمد|البخاري)/u;
const foldGraderKey = (s, k3 = false) => {
  let n = normalizeArabic(String(s || ''));
  if (!k3) return n;
  n = n.replace(/ارنا[ؤو]وط/gu, 'ارنووط').replace(/ارنؤوط/gu, 'ارنووط');
  n = n.replace(/^(?:الشيخ\s+|الحافظ\s+|الامام\s+)?(?:شعيب|محمد\s+ناصر\s+الدين|ناصر\s+الدين|مقبل(?:\s+بن\s+هادي)?)\s+/u, '');
  return n;
};

const CANONICAL_COLLECTORS = new Map([
  ['احمد', 'أحمد'],
  ['ابو داود', 'أبو داود'],
  ['ابي داود', 'أبي داود'],
  ['النسايي', 'النسائي'],
  ['ابو يعلي', 'أبو يعلى'],
  ['ابن ابي شيبه', 'ابن أبي شيبة'],
  ['ابن ماجه', 'ابن ماجه'],
  ['الدارقطني', 'الدارقطني'],
]);

function dedupCollectorNames(rawNames) {
  const byKey = new Map();
  for (const raw of rawNames) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) continue;
    const key = normalizeArabic(trimmed).replace(/^ابي\s+/u, 'ابو ');
    const canonical = CANONICAL_COLLECTORS.get(key) || trimmed;
    const prev = byKey.get(key);
    if (!prev || (/[أإآؤئ]/u.test(canonical) && !/[أإآؤئ]/u.test(prev))) {
      byKey.set(key, canonical);
    }
  }
  return [...byKey.values()];
}

function isQuestionQuotedPhrase(quoteText, questionText) {
  if (!questionText) return false;
  const qFold = foldWords(quoteText);
  if (!qFold || qFold.split(' ').length < 2) return false;
  for (const qq of quoteSpans(String(questionText))) {
    if (foldWords(qq.text) === qFold) return true;
  }
  return false;
}

function isCitedSourceTitle(quoteText, items, proofs) {
  const qFold = foldWords(quoteText);
  if (!qFold || qFold.split(' ').length > 9) return false;
  for (const item of items) {
    const bt = foldWords(item?.row?.bookTitle || String(item?.title || '').split(' · ')[0]);
    if (bt && (qFold === bt || (qFold.split(' ').length >= 2 && bt.startsWith(qFold + ' ')))) return true;
  }
  for (const p of proofs || []) {
    const gb = foldWords(p?.gradedBy || '');
    if (gb && qFold === gb) return true;
  }
  return false;
}

function ladderPageSupportsGrade(fullContext, unquotedGradeContext, ladderRows, matn, opts = {}) {
  const k3 = Boolean(opts?.k3);
  const paragraphText = String(opts?.paragraphText || '');
  const paragraphLadderRows = Array.isArray(opts?.paragraphLadderRows) && opts.paragraphLadderRows.length
    ? opts.paragraphLadderRows
    : ladderRows;
  const questionText = String(opts?.question || '');
  const activeRows = k3 ? (ladderRows.length ? ladderRows : paragraphLadderRows) : ladderRows;
  if (!activeRows.length) return false;
  const graderRe = k3 ? HADITH_GRADER_NAME_K3_RE : HADITH_GRADER_NAME_RE;
  // Must explicitly name a grader/scholar/book in the context (or enclosing single-narration paragraph / cited ladder editor under K3), never an unowned bare grade.
  let namedGraders = [...fullContext.matchAll(new RegExp(graderRe.source, 'gu'))].map(m => m[0]);
  if (k3 && !namedGraders.length) {
    const paraGraders = paragraphText ? [...paragraphText.matchAll(new RegExp(graderRe.source, 'gu'))].map(m => m[0]) : [];
    const metaGraders = activeRows.flatMap(item => {
      const head = [item.title, item.row?.bookTitle, item.row?.author].filter(Boolean).join(' ');
      return [...head.matchAll(new RegExp(graderRe.source, 'gu'))].map(m => m[0]);
    });
    namedGraders = [...new Set([...paraGraders, ...metaGraders])];
  }
  if (!namedGraders.length) return false;
  // Check every clause carrying a grade word against the cited ladder pages.
  const clauses = splitOutsideQuotes(fullContext).filter(c => carriesGradeClaim(c) || GRADE_WORD.test(deaccent(c).replace(/صحيح (?:البخاري|مسلم)/gu, '')));
  if (!clauses.length) return false;
  return clauses.every(clause => {
    const cleanClause = deaccent(clause).replace(/صحيح (?:البخاري|مسلم)/gu, '');
    const clauseGraders = [...clause.matchAll(new RegExp(graderRe.source, 'gu'))].map(m => m[0]);
    const hasQuotes = /[«»“”"]/u.test(clause);
    if (!k3 && !clauseGraders.length && !hasQuotes) return false;
    // When a clause explicitly names a grader (e.g. "حسنه الترمذي [[1]]"), verify against this citation group's own ladderRows;
    // when it is an anaphoric or multi-clause summary clause without its own grader name, allow paragraphLadderRows under K3.
    const candidateRows = (!k3 || clauseGraders.length > 0) ? ladderRows : (ladderRows.length ? [...new Set([...ladderRows, ...paragraphLadderRows])] : paragraphLadderRows);
    return candidateRows.some(item => {
      const pageText = String(item.text || '');
      const pageDeacc = deaccent(pageText);
      const statedInClause = k3 ? rowGradeClaims(cleanClause) : [];
      const verbGradesMatchPage = k3 && statedInClause.length > 0
        && statedInClause.every(g => {
          const gw = gradeName(g.verb);
          return gw && pageDeacc.includes(gw);
        });
      if (!verbGradesMatchPage && !compatiblePolarity(cleanClause, pageText) && !(GRADE_WORD.test(cleanClause) && GRADE_WORD.test(pageDeacc))) return false;
      const rawQs = quoteSpans(clause);
      const qs = k3 && questionText ? rawQs.filter(q => !isQuestionQuotedPhrase(q.text, questionText)) : rawQs;
      if (qs.length && qs.every(q => exact(q.text, pageText, true))) return true;
      const metaAndText = foldGraderKey([item.title, item.row?.bookTitle, item.row?.author, pageText].filter(Boolean).join(' '), k3);
      if (clauseGraders.length > 0 && !clauseGraders.every(g => metaAndText.includes(foldGraderKey(g, k3)))) return false;
      if (verbGradesMatchPage && clauseGraders.length > 0) return true;
      const namesPresent = (clauseGraders.length > 0 || hasQuotes)
        ? true
        : (k3 && namedGraders.some(g => metaAndText.includes(foldGraderKey(g, k3))));
      if (!namesPresent) return false;
      const k3CorroborationBridge = k3 && !clauseGraders.length
        && (/(?:طرقه|شواهده|توبع|متابعات|لضعف|إسناد|اسناد)/u.test(cleanClause) && /(?:طرقه|شواهده|توبع|إسناد|اسناد)/u.test(pageDeacc));
      return sentenceSupportedByText(clause, pageText)
        || rowGradeClaims(pageText, matn).length > 0
        || /حكم الألباني|إسناده|حديث حسن|صحيح الإسناد|صحيح بطرقه/u.test(pageText)
        || k3CorroborationBridge;
    });
  });
}

const LADDER_GRADER_AUTHORS = Object.freeze({
  'صحيح الجامع': ['الالباني'],
  'ضعيف الجامع': ['الالباني'],
  'السلسله الصحيحه': ['الالباني'],
  'السلسله الضعيفه': ['الالباني'],
  'ارواء الغليل': ['الالباني'],
  'ابن حجر في الفتح': ['ابن حجر', 'الحافظ ابن حجر', 'العسقلاني'],
  'ابن حجر في بلوغ المرام': ['ابن حجر', 'الحافظ ابن حجر', 'العسقلاني'],
  'التلخيص الحبير': ['ابن حجر', 'الحافظ ابن حجر', 'العسقلاني'],
  'الدرايه': ['ابن حجر', 'الحافظ ابن حجر', 'العسقلاني'],
  'خلاصه الاحكام': ['النووي'],
  'نصب الرايه': ['الزيلعي'],
  'مجمع الزوائد': ['الهيثمي'],
  'العراقي في تخريج الاحياء': ['العراقي'],
  'المنار المنيف': ['ابن القيم'],
  'المقاصد الحسنه': ['السخاوي'],
  'كشف الخفاء': ['العجلوني'],
});

function graderMatchesProofOwner(owner, gradedBy, j5 = false) {
  const normOwner = normalizeArabic(owner);
  const normBy = normalizeArabic(gradedBy);
  if (!normOwner || !normBy) return false;
  if (normOwner === normBy) return true;
  if (!j5) return false;
  if (normBy.includes(normOwner) && normOwner.length >= 4) return true;
  const aliases = LADDER_GRADER_AUTHORS[normBy] || [];
  return aliases.some(a => normOwner === a || normOwner.includes(a));
}

function gradeSupported(grade, proof, rows, matn, g1 = false, j5 = false) {
  if (proof && gradeName(grade.verb) === deaccent(proof.grade) && graderMatchesProofOwner(grade.owner, proof.gradedBy, j5)) return true;
  return rows.some(item => {
    const id = String(item.row?.subjectId || item.row?.recordId || '').match(/^FC-\d+/u)?.[0];
    const ladder = ladderRowFor(id);
    if (g1 ? !ladder : !ladder?.grader) return false;
    if (rowGradeClaims(item.text,matn).some(g => g.verb === grade.verb && normalizeArabic(g.owner) === normalizeArabic(grade.owner))) return true;
    if (!g1) return false;
    return rowSupportsReportedClaim(item.row || item, grade.owner, grade.verb + ' ' + grade.owner, item.text);
  });
}

function proofWords(proof) {
  const written = String(proof.parenthetical || '').trim();
  if (!written || MARKUP.test(written)) return proof.collector;
  const [outlet,grade,...rest] = written.split(' ـ ');
  if (rest.length || deaccent(outlet) !== deaccent(proof.collector)) return proof.collector;
  return !grade || (proof.gradedBy && deaccent(grade) === deaccent(proof.grade)) ? written : proof.collector;
}

const DIRECT_UNBACKED_PROPHET_RE = /(?:^|[\s،؛.])[وف]?(?:ينسب|نسب|تنسب|يروى|روي)\s+(?:إلى|عن)\s+(?:النبي|رسول\s+الله|الرسول)(?=\s|$)/u;

function footnoteCollectorsFor(rowText, matn) {
  const raw = String(rowText || '');
  const wanted = foldWords(matn);
  if (!raw || wanted.length < 8) return [];
  const lines = raw.split(/\r?\n/u);
  const footMap = new Map();
  for (const ln of lines) {
    const m = /^\s*[(\[（]?([0-9\u0660-\u0669]{1,3})[)\]）]?\s*[-–—:.\s]\s*(.+)$/u.exec(ln);
    if (m) {
      const digits = m[1].replace(/[\u0660-\u0669]/gu, d => String(d.charCodeAt(0) - 0x0660));
      footMap.set(digits, (footMap.get(digits) || '') + ' ' + m[2]);
    }
  }
  if (!footMap.size) return [];
  const collectors = [];
  const normRaw = deaccent(raw);
  const probe = deaccent(matn).slice(-Math.min(28, deaccent(matn).length)).trim();
  if (probe.length >= 6) {
    for (let idx = normRaw.indexOf(probe); idx >= 0; idx = normRaw.indexOf(probe, idx + 1)) {
      const windowAfter = normRaw.slice(idx + probe.length, idx + probe.length + 36);
      for (const fm of windowAfter.matchAll(/[(\[（]([0-9\u0660-\u0669]{1,3})[)\]）]/gu)) {
        const digits = fm[1].replace(/[\u0660-\u0669]/gu, d => String(d.charCodeAt(0) - 0x0660));
        const footText = footMap.get(digits);
        if (footText) {
          for (const c of collectionsNamed(footText)) if (!collectors.includes(c)) collectors.push(c);
        }
      }
    }
  }
  return collectors;
}

const NARRATION_SPEECH_LEAD_RE = /(?:^|[\s،؛.:(])[وفبل]?(?:قال|يقول|قول|قوله|لقوله|بقوله|حديث|لحديث|بحديث|روى|يروي|روايه|مرفوعا)(?=[\s:«"']|$)/u;
const NARRATION_SPEECH_LEAD_G1_RE = /(?:^|[\s،؛.:(])[وفبل]?(?:قال|يقول|قول|قوله|لقوله|بقوله|(?:ال)?حديث|لحديث|للحديث|بحديث|روى|يروي|روايه|مرفوعا)(?=[\s:«"'()]|$)/u;
const NON_NARRATION_PROPHET_NOUN_RE = /(?:مراد|بمسحه|مسحه|بفعله|فعله|وضوء|فعل|سنه|هدي|ترك)\s+(?:النبي|رسول\s+الله|صلى\s+الله|عليه\s+الصلاه|عليه\s+السلام)/u;
const JURIST_CLAUSE_BREAK_RE = /[،؛.]\s*(?:[وف]?(?:وجه\s+ثالث|وجه\s+ثان|وهذا\s+الوضوء|ولو\s+أن\s+الراوي|فمن\s+أوجبهما|وقرره|ونقل\s+عن))\b/u;

// ORDER GEMINI R5 (OP5), rule K3B: «رواه فلان مرفوعًا: «…»» -- a wording raised to the Prophet ﷺ is his wording even when the
// frame does not name him. MEASURED on the live ask R5-Q13: «وبما رواه عبادة مرفوعًا: «من ترك الصلاة متعمدًا فقد خرج من
// الملة»» went out with no collector, because J3's gate (the frame must name the Prophet) passed it over as a jurist's quote.
const MARFU_LEAD_RE = /(?:^|[\s،؛.:(])[وفب]?مرفوع(?:ا|ه|ة)?(?=[\s:«"'()]|$)/u;
function isGenuineNarrationTarget(value, t, g1 = false, j3 = false, k3b = false) {
  const rawSlice = t.leadStart < t.start ? value.slice(t.leadStart, t.start) : value.slice(Math.max(0, t.start - 28), t.start);
  if (j3 && !frameNamesProphet(rawSlice.replace(QUOTES, ' ')) && !(k3b && MARFU_LEAD_RE.test(deaccent(rawSlice.replace(/^[\s\S]*[»”"]/u, ''))))) return false;
  const afterClosedQuote = rawSlice.replace(/^[\s\S]*[»”"]/u, '');
  const lead = deaccent(afterClosedQuote);
  if (!(g1 ? NARRATION_SPEECH_LEAD_G1_RE : NARRATION_SPEECH_LEAD_RE).test(lead)) return false;
  if (NON_NARRATION_PROPHET_NOUN_RE.test(normalizeArabic(afterClosedQuote)) && !/(?:قال|يقول|قوله|لقوله|بقوله)\s*(?:صلى\s+الله\s+عليه\s+وسلم\s*|عليه\s+السلام\s*|ﷺ\s*)?[:«"'()]?\s*$/u.test(lead)) return false;
  if (JURIST_CLAUSE_BREAK_RE.test(lead)) return false;
  if (t.unquoted && /^(?:هل\s+هي|أم\s+هي|أنه\s+كان\s+يمسح)/u.test(deaccent(t.matn).trim())) return false;
  return true;
}

// ORDER GEMINI R5 (OP5), rule K3B: the collector the writer names himself right after a narration's wording, as
// { start, end, named } (end = where his words stop), or null. MEASURED on the live asks R5-Q11, R5-Q13 and R5-SIB-HADITH:
// the writer wrote «…» [[n]]، أخرجه مسلم / «…» [[n]] (أخرجه مسلم) / «…»، وهو متفق عليه / «…»، وهو عند النسائي، and the
// server put its own «(مسلم)» in front: «(مسلم) (أخرجه مسلم)», «(مسلم) (مسلم)», «(متفق عليه) (متفق عليه)», «(النسائي) (النسائي، …)».
const WRITER_CREDIT_RE = /^([\s\u060c,]*)(\([^()\n]{1,160}\)|[\u0648\u0641]?(?:\u0631\u0648\u0627\u0647|\u0623\u062e\u0631\u062c\u0647|\u062e\u0631\u062c\u0647)\s+[^.\u060c\u061b!\n\u061f(]{1,90}|[\u0648\u0641]?\u0647\u0648\s+(?:\u0639\u0646\u062f|\u0641\u064a)\s+[^.\u060c\u061b!\n\u061f(]{1,90}|[\u0648\u0641]?(?:\u0647\u0648\s+)?\u0645\u062a\u0641\u0642\s+\u0639\u0644\u064a\u0647)/u;
// ORDER CURE R6 (CC6), cure E4: ... or opening on its subject, one or two words before the verb: «...» [[2]]، والحديث أخرجه
// البخاري (R4-SIB-SCHOLAR, where the server put «(البخاري)» before it). The collections are read from the verb on.
const E4_SUBJECT_CREDIT_RE = /^([\s\u060c,]*)((?:[^\s()\u00ab\u00bb"\u060c,.:;\u061b\[\]]{2,14}\s+){1,2})((?:\u0631\u0648\u0627\u0647|\u0623\u062e\u0631\u062c\u0647|\u062e\u0631\u062c\u0647)\s+[^.\u060c\u061b!\n\u061f(\[:\u00ab\u00bb"]{1,90})(?=\s*(?:[.\u060c,\u061b;!\u061f\n]|\[\[|$))/u;
function writerCollectorCredit(value, from, to, subject = false) {
  const tail = String(value || '').slice(from, Number.isInteger(to) && to >= from ? to : undefined);
  const m = WRITER_CREDIT_RE.exec(tail);
  if (!m) {
    const sm = subject ? E4_SUBJECT_CREDIT_RE.exec(tail) : null;
    const named = sm ? collectionsNamed(sm[3]) : [];
    return named.length ? { start: from + sm[1].length, end: from + sm[0].length, named } : null;
  }
  const words = m[2];
  const paren = words.startsWith('(');
  const inner = paren ? words.slice(1, -1) : words;
  const named = collectionsNamed(inner, paren || /^[\u0648\u0641]?\u0647\u0648\s+(?:\u0639\u0646\u062f|\u0641\u064a)\s/u.test(inner));
  if (!named.length) return null;
  return { start: from + m[1].length, end: from + m[0].length, named };
}

// ORDER CURE R6 (CC6), cure E4 (BRAIND2_E4): THE WRITER'S CREDIT ON EITHER SIDE OF THE MARK. MEASURED (REPORT-DIAG-R6 #12; CC6
// d4-run on the 29 captures): the writers of R4/R5 put the collector after the [[n]] mark 11 times -- «...» [[5]]، أخرجه مسلم /
// «...» [[1]] (أخرجه مسلم) / «...» [[4]]، وهو عند النسائي. citationGroups cuts the paragraph at the mark, so the wording and its
// credit were read in two pieces: the server found no credit after the wording and put its own before the mark, and the
// reader read the takhrij twice (R5-Q13: «...»، أخرجه البخاري ومسلم، نقله ... [[5]]، أخرجه مسلم). A piece that closes on a
// quoted wording and whose next piece opens on a credit the writer gives (writerCollectorCredit: a parenthesis, أخرجه / رواه /
// خرجه, وهو عند / في, naming a collection) takes that credit before its mark, as the paragraph's last piece already is
// (citationGroups): the credit stands right after the wording, and rule K3B reads it there -- it stands when it names only
// collections the proofs approve, and gives its place to the server's clause otherwise. Once, never twice.
const E4_CLOSES_ON_QUOTE_RE = /[\u00bb\u201d"]\s*$/u;
function creditsAcrossMarks(groups) {
  for (let i = 0; i + 1 < groups.length; i += 1) {
    const piece = groups[i];
    const next = groups[i + 1];
    if (!piece.refs.length || !E4_CLOSES_ON_QUOTE_RE.test(piece.value)) continue;
    const credit = writerCollectorCredit(next.value, 0, undefined, true);
    if (!credit || credit.start > 3) continue;
    // a credit is a closed clause: no colon, no quote mark, and a stop or the end right after it. A clause that runs on to a colon
    // or a quote is the lead of the next wording («...» [[1]]، وبما رواه بريدة عن النبي قال: «...»), and stays where it is.
    if (/[:\u00ab\u00bb"\u201c\u201d]/u.test(next.value.slice(credit.start, credit.end))) continue;
    if (!/^\s*(?:[.\u060c,\u061b;!\u061f\n]|$)/u.test(next.value.slice(credit.end))) continue;
    piece.value = piece.value.replace(/\s+$/u, '') + next.value.slice(0, credit.end) + ' ';
    next.value = next.value.slice(credit.end);
  }
  return groups;
}

export function unprovedNarrationMatns(rawText, proofs = [], ctxEnv = process.env, opened = null) {
  const value = String(rawText || '').replace(REF, '').trim();
  const citedRefs = refsIn(String(rawText || ''));
  if (!value && !citedRefs.length) return [];
  const checksOn = researcherChecksOn(ctxEnv);
  const narrOn = researcherNarrationOn(ctxEnv);
  const g1 = researcherG1On(ctxEnv);
  const g7 = researcherG7On(ctxEnv);
  const j3 = researcherJ3On(ctxEnv);
  const j5 = researcherJ5On(ctxEnv);
  const rawTargets = value ? findTargets(value, { unquoted: true, g7 }).targets.filter(t => t.kind === 'prose' && !t.head) : [];
  const targets = narrOn ? rawTargets.filter(t => isGenuineNarrationTarget(value, t, g1, j3, researcherK3BOn(ctxEnv))) : [...rawTargets];
  if (g1 && value) {
    for (const et of explicitNarrations(value, { widened: true, marfu: researcherK3BOn(ctxEnv) })) {
      const dup = targets.some(t => (et.start < t.end && et.end > t.start) || (Math.abs(et.start - t.start) < 16 && foldWords(et.matn) === foldWords(t.matn)));
      if (!dup) targets.push(et);
    }
  }
  if (j5 && opened instanceof Map) {
    for (const r of citedRefs) {
      const it = opened.get(r);
      const ans = it?.kind === 'fatwa' ? String(it.row?.fatwaRecord?.answer || '') : '';
      if (!ans) continue;
      for (const et of explicitNarrations(ans, { widened: true })) {
        targets.push(et);
      }
    }
  }
  const missing = [];
  for (const t of targets) {
    const m = String(t?.matn || '').trim().replace(/^[«“"'\s]+|[»”"'\s.،؛!؟]+$/gu, '').trim();
    if (!m || m.length < 6 || /[«»<>\r\n"]/u.test(m)) continue;
    const hasProof = proofs.some(p => p?.collector && (deaccent(p.matn) === deaccent(m) || (checksOn && foldWords(p.matn) === foldWords(m))));
    if (!hasProof && !missing.includes(m)) missing.push(m);
  }
  return missing;
}

// A reported comparative grade in a different citation group still reaches the reader if
// the page edge is accepted. A secondary book's quotation cannot establish its owner.
function printedPageGradesSupported(groups, ctx) {
  return groups.every(group => {
    const rank = /(?:درجة|رتبة|مرتبة)\s+(?:الحسن|الصحة|الضعف|الوضع)(?!\p{L})/u;
    if (!rank.test(deaccent(group.value)) || !HADITH_TOPIC_RE.test(deaccent(group.value))) return true;
    const refs = group.refs.map(n => ctx.opened.get(n)).filter(Boolean);
    const quotes = quoteSpans(group.value).filter(q => rank.test(deaccent(q.text)));
    if (!quotes.length) return false;
    return refs.some(it => {
      const ladder = ladderRowFor(cc8BookOf(it));
      if (!ladder?.grader) return false;
      return quotes.every(q => {
        const lead = deaccent(group.value.slice(0,q.start)).match(/(?:^|[\s،.])[وف]?(?:قال|ذكر|كتب)\s+([^،؛:.!?؟«»]+)\s*[:：]\s*$/u);
        if (!lead || !cc8AuthorOf(it).split(/[،,]/u).some(name => foldWords(name) === foldWords(lead[1]))) return false;
        return exact('قال '+lead[1]+' '+q.text,it.text,true) || exact('قلت '+q.text,it.text,true);
      });
    });
  });
}

function printedQuoteBoundary(quote, a, b, outside, ctx) {
  if (!cc8On(ctx.env ?? process.env, 'BRAIND2_W3') || !a?.pageBoundary || !b?.pageBoundary ||
      !cc8SameBook(a, b) || a === b || /…|\.\s*\.\s*\./u.test(quote)) return null;
  const [left, right] = a.pageBoundary.firstSeq < b.pageBoundary.firstSeq ? [a, b] : [b, a];
  const l = left.pageBoundary, r = right.pageBoundary;
  if (![left,right].every(it => it.kind === 'lib_book' && it.row.pageWhole === true && it.row.matnCut === false &&
      Number.isSafeInteger(it.pageBoundary.bodyEnd) && it.pageBoundary.bodyEnd > 0 && it.pageBoundary.bodyEnd <= it.text.length &&
      Number.isSafeInteger(it.pageBoundary.firstSeq) && it.pageBoundary.firstSeq > 0 &&
      Number.isSafeInteger(it.pageBoundary.lastSeq) && it.pageBoundary.lastSeq >= it.pageBoundary.firstSeq)) return null;
  const ls = left.row.locatorSpan, rs = right.row.locatorSpan;
  if (!ls || !rs || !/^[1-9]\d*$/u.test(ls.volume) || ls.volume !== rs.volume ||
      !/^[1-9]\d*$/u.test(ls.pageStart) || !/^[1-9]\d*$/u.test(rs.pageStart) ||
      ls.pageStart !== ls.pageEnd || rs.pageStart !== rs.pageEnd ||
      Number(rs.pageStart) !== Number(ls.pageStart) + 1 || r.firstSeq !== l.lastSeq + 1) return null;
  const named = cc8NamedOpened(outside, ctx.opened);
  if (!cc8CreditAllowed(named, left, ctx.opened)) return null;
  const words = foldWords(quote).split(' '), before = foldWords(left.text.slice(0,l.bodyEnd)).split(' ');
  const rightBody = right.text.slice(0,r.bodyEnd), after = foldWords(rightBody).split(' ');
  for (let n = Math.max(1,words.length-after.length); n < words.length && n <= before.length; n++) {
    if (!words.slice(0,n).every((word,k) => word === before[before.length-n+k]) ||
        !words.slice(n).every((word,k) => word === after[k])) continue;
    const lead = before.slice(0,before.length-n).join(' ');
    for (const m of deaccent(outside).matchAll(/(?:^|[\s،.])[وف]?(?:قال|ذكر|يقول|كتب|قرر|نقل|بحسب|بتعبير|بقول|لقول|قول)\s+([^،؛:.!?؟\n]+)/gu)) {
      const namedSpeaker = foldWords(m[1]);
      if (!(' '+lead).endsWith(' '+namedSpeaker)) return null;
    }
    return { left, right, rightBody, rightWords: words.slice(n).join(' ') };
  }
  return null;
}

// The number alone is ambiguous across the physical records of a printed page. Require the same
// numbered note to repeat this report's opening words and to introduce its collectors explicitly.
function printedQuoteCollectors(quote, pair) {
  const marker = /\(([0-9٠-٩]+)\)/u.exec(pair.rightBody);
  if (!marker || foldWords(pair.rightBody.slice(0,marker.index)) !== pair.rightWords) return [];
  const foot = pair.right.text.slice(pair.right.pageBoundary.bodyEnd), words = foldWords(quote);
  const matches = [];
  for (const line of foot.split('\n')) {
    const m = /^\s*\(([0-9٠-٩]+)\)\s*حديث\s*:\s*["«]([^"»]+)["»]\s*[.،:\s]*أخرجه\s+(.+)$/u.exec(deaccent(line));
    if (!m || m[1] !== marker[1]) continue;
    const opening = foldWords(m[2]);
    if (!opening || !(words+' ').startsWith(opening+' ')) continue;
    if (opening !== words && !/(?:…|\.\s*\.)(?:[\s.]*$)/u.test(m[2])) continue;
    const bodyWords = ' '+foldWords(pair.left.text.slice(0,pair.left.pageBoundary.bodyEnd)+' '+pair.rightBody)+' ';
    const phrase = ' '+opening+' ';
    if (bodyWords.indexOf(phrase) !== bodyWords.lastIndexOf(phrase)) continue;
    // Only this note's explicit credit is passed to the established collector grammar.
    // Discard parenthetical bibliographic locations between names and use the note's
    // own quoted opening as the wording for rowCollectorsFor.
    const credit = m[3].replace(/\([^)]*\)/gu,' ');
    const quotedOpening = m[2].replace(/(?:…|\.\s*\.)[\s.]*$/u,'').trim();
    const names = rowCollectorsFor('«'+quotedOpening+'» أخرجه '+credit,quotedOpening);
    if (names.length) matches.push(names);
  }
  return matches.length === 1 ? matches[0] : [];
}

function missingPrintedPage(value, ctx, check, first) {
  if (!cc8On(ctx.env ?? process.env, 'BRAIND2_W3') || first.reason !== 'quote_not_on_cited_source') return null;
  for (const g of cc8GroupSpans(value,ctx)) {
    if (g.refs.length !== 1) continue;
    const own = ctx.opened.get(g.refs[0]);
    if (!own?.pageBoundary) continue;
    const piece = value.slice(g.start,g.textEnd);
    for (const q of quoteSpans(piece)) {
      if (exact(q.text,own.text,true)) continue;
      const outside = cc8SentenceAround(piece.slice(0,q.end),q.start,q.end).replace(QUOTES,' ');
      const holders = [...ctx.opened].filter(([,it]) => printedQuoteBoundary(q.text,own,it,outside,ctx));
      if (holders.length !== 1) continue;
      const [ref,page] = holders[0], mark = '[[' + ref + ']]';
      const at = page.pageBoundary.firstSeq < own.pageBoundary.firstSeq ? g.textEnd : g.end;
      const raw = value.slice(0,at) + mark + value.slice(at);
      const result = check(raw);
      if (result.ok) return result;
    }
  }
  return null;
}

function checkedNarrations(value, items, proofs, ctxEnv, paraMeta = null, printed = null, pageCredit = null) {
  const checksOn = researcherChecksOn(ctxEnv);
  const narrOn = researcherNarrationOn(ctxEnv);
  const g1 = researcherG1On(ctxEnv);
  const g7 = researcherG7On(ctxEnv);
  const j3 = researcherJ3On(ctxEnv);
  const j5 = researcherJ5On(ctxEnv);
  const k3 = researcherK3On(ctxEnv);
  const paraLadderRows = (k3 && g1 && paraMeta?.singleNarrationInPara && Array.isArray(paraMeta.paragraphItems))
    ? paraMeta.paragraphItems.filter(it => {
      const id = String(it?.row?.subjectId || it?.row?.recordId || '').match(/^FC-\d+/u)?.[0];
      return Boolean(ladderRowFor(id));
    })
    : [];
  const gradeOpts = {
    k3,
    paragraphText: k3 && paraMeta?.singleNarrationInPara ? (paraMeta.paragraphText || '') : '',
    paragraphLadderRows: paraLadderRows,
    question: paraMeta?.question || '',
  };
  const rawTargets = findTargets(value,{unquoted:true,g7}).targets.filter(t => t.kind === 'prose' && !t.head);
  const targets = narrOn ? rawTargets.filter(t => isGenuineNarrationTarget(value, t, g1, j3, researcherK3BOn(ctxEnv))) : [...rawTargets];
  if (g1) {
    const outerQuotes = quoteSpans(value);
    for (const et of explicitNarrations(value, { widened: true, marfu: researcherK3BOn(ctxEnv) })) {
      const dup = targets.some(t => (et.start < t.end && et.end > t.start) || (Math.abs(et.start - t.start) < 16 && foldWords(et.matn) === foldWords(t.matn)));
      if (dup) continue;
      const enclosing = outerQuotes.find(q => q.start < et.leadStart && et.end <= q.end);
      targets.push({ ...et, ...(enclosing ? { insideScholarQuote: enclosing } : {}) });
    }
    targets.sort((a, b) => a.start - b.start);
  }
  const outside = value.replace(QUOTES,' ');
  const ascribed = propheticAscriptionOf(value) !== null
    || (checksOn ? DIRECT_UNBACKED_PROPHET_RE.test(deaccent(outside))
      : frameNamesProphet(outside) && /(?:ينسب|نسب|يروى|يروي|عن|ثبت|أمر|نهى|أخبر|أوصى|يقول|قال)/u.test(deaccent(outside)));
  if (!targets.length) {
    if (ascribed) return { reason:'collector_not_proved' };
    if (cc8On(ctxEnv, 'BRAIND2_W9') && !items.length && isolatedProvedGrade(value, proofs))
      return { text:value, ordinary:value, count:1 };
    const gradeCheckApplies = g1
      ? ((carriesGradeClaim(value) || GRADE_WORD.test(deaccent(outside))) && (HADITH_TOPIC_RE.test(value) || (k3 ? HADITH_GRADER_NAME_K3_RE : HADITH_GRADER_NAME_RE).test(value)))
      : (carriesGradeClaim(value) || GRADE_WORD.test(deaccent(outside)) && /(?:حديث|الخبر|الرواية|الإسناد)/u.test(outside));
    if (gradeCheckApplies) {
      if (g1) {
        const ladderRows = items.filter(it => {
          const id = String(it?.row?.subjectId || it?.row?.recordId || '').match(/^FC-\d+/u)?.[0];
          return Boolean(ladderRowFor(id));
        });
        if (ladderPageSupportsGrade(value, deaccent(outside), ladderRows, '', gradeOpts)) return { text:value, ordinary:value, count:0 };
      }
      return { reason:'grade_not_proved' };
    }
    return { text:value, ordinary:value, count:0 };
  }
  const inserts = [];
  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    const next = targets[i+1];
    const proof = proofs.find(p => p?.collector && (deaccent(p.matn) === deaccent(t.matn) || (checksOn && foldWords(p.matn) === foldWords(t.matn))));
    const rows = items.filter(item => item.kind !== 'verse' && exact(t.matn, item.text, checksOn));
    const boundary = printed?.get(foldWords(t.matn));
    const rawNames = pageCredit && pageCredit.matn === foldWords(t.matn) ? [pageCredit.collector] : [
      ...(boundary ? printedQuoteCollectors(t.matn, boundary) : []),
      ...rows.flatMap(item => rowCollectorsFor(item.text,t.matn)),
      ...(checksOn ? rows.flatMap(item => footnoteCollectorsFor(item.text, t.matn)) : []),
      ...(k3 ? rows.flatMap(item => {
        const id = String(item?.row?.subjectId || item?.row?.recordId || '').match(/^FC-\d+/u)?.[0];
        const lr = ladderRowFor(id);
        return (lr && !lr.grader && lr.display) ? [lr.display] : [];
      }) : []),
    ];
    const names = g1 ? dedupCollectorNames(rawNames) : unique(rawNames);
    if (!proof && !names.length) return { reason:'collector_not_proved' };
    const hasGrade = !!(proof?.grade && proof.gradedBy);
    const creditItem = !proof && j3
      ? (rows.find(it => rowCollectorsFor(it.text, t.matn).length || (checksOn && footnoteCollectorsFor(it.text, t.matn).length))
        || rows[0] || items.find(it => it.kind !== 'verse') || null)
      : null;
    const j3Clause = !proof && j3
      ? j3TransmittedCollectorClause(names, creditItem ? { ...(creditItem.row || {}), kind: creditItem.kind, itemTitle: creditItem.title } : null, ctxEnv)
      : '';
    const authority = proof ? proofWords(proof) : (j3 ? j3Clause : b2RowCollectorWords(names));
    const sliceFull = value.slice(t.leadStart, next?.leadStart);
    const bounds = (j3 ? stripJ3TransmissionTail(sliceFull) : sliceFull).replace(QUOTES,' ');
    const gradeContext = deaccent(t.unquoted && !t.insideScholarQuote ? (j3 ? stripJ3TransmissionTail(value.slice(t.end,next?.leadStart)) : value.slice(t.end,next?.leadStart)) : bounds).replace(/صحيح (?:البخاري|مسلم)/gu,'');
    const stated = rowGradeClaims(gradeContext);
    let collectorContext = bounds;
    if (carriesGradeClaim(gradeContext) || GRADE_WORD.test(gradeContext)) {
      const groupItemsForGrade = k3 ? items : rows;
      const ladderRows = g1 ? groupItemsForGrade.filter(it => {
        const id = String(it?.row?.subjectId || it?.row?.recordId || '').match(/^FC-\d+/u)?.[0];
        return Boolean(ladderRowFor(id));
      }) : [];
      if (!(g1 && ladderPageSupportsGrade(sliceFull, gradeContext, ladderRows, t.matn, gradeOpts))) {
        let rest = gradeContext;
        for (const g of stated) {
          if (!gradeSupported(g,proof,rows,t.matn,g1,j5)) return { reason:'grade_not_proved' };
          rest = rest.replace(g.verb,'');
          if (j5) {
            const gWord = gradeName(g.verb);
            if (gWord) rest = rest.replace(new RegExp(gWord + 'ة?', 'gu'), '');
          }
          collectorContext = deaccent(collectorContext).replace(g.verb + ' ' + g.owner,'');
        }
        if ((!stated.length || GRADE_WORD.test(rest)) && !(hasGrade && exact(proof.gradedBy,rest) && exact(proof.grade,rest)
          && !GRADE_WORD.test(rest.replace(proof.grade,'').replace(proof.gradedBy,'')))) return { reason:'grade_not_proved' };
      } else {
        for (const g of stated) collectorContext = deaccent(collectorContext).replace(g.verb + ' ' + g.owner, '');
      }
    }
    const credits = collectionsNamed(collectorContext);
    const approved = researcherLiveOn(ctxEnv)
      ? unique([...(proof ? collectionsNamed(proof.collector,true) : []), ...names])
      : (proof ? collectionsNamed(proof.collector,true) : names);
    if (credits.some(c => !approved.some(a => normalizeArabic(c) === normalizeArabic(a)))) return { reason:'collector_not_proved' };
    if (MARKUP.test(authority) || hasGrade && (MARKUP.test(proof.gradedBy) || MARKUP.test(proof.grade))) return { reason:'collector_not_proved' };
    const owner = hasGrade && authority !== proof.collector && !stated.length && !exact(proof.gradedBy,gradeContext)
      ? '، والحكم عليه في ' + proof.gradedBy.split('، ').join(' و') + ': ' + proof.grade : '';
    const sliceAfterEnd = value.slice(t.insideScholarQuote ? t.insideScholarQuote.end : t.end, next?.leadStart);
    const alreadyHasJ3Clause = j3 && !proof && /^[\s،,]*أخرجه\s+[^.،؛!\n؟]+،\s*نقله\s+/u.test(sliceAfterEnd);
    if (t.insideScholarQuote) {
      // Never mutate inside a scholar's verbatim «...» quote; if the collector is not already named inside or outside, place it right after «...».
      const insideTail = value.slice(t.end, t.insideScholarQuote.end);
      const insideCredited = j5 && (collectionsNamed(insideTail).length > 0 || /متفق\s+عل[يى]\s+صحته/u.test(deaccent(insideTail)));
      if (!credits.length && !insideCredited && !alreadyHasJ3Clause) {
        const at = t.insideScholarQuote.end;
        if (!inserts.some(ins => ins.at === at)) {
          inserts.push(j3Clause ? { at, j3Clause, replaceFrom: -1 } : { at, words:' (' + authority + ')' + owner });
        }
      }
    } else if (!alreadyHasJ3Clause) {
      const tails = [...(proof?.narrationTails || []), ...rows.flatMap(item => sourceNarrationTails(item.text,t.matn))];
      const slot = t.quoted?.startsWith('(')
        ? { at: t.end }
        : parentheticalSlot(value,t,next?.leadStart ?? -1,tails,items.map(item => item.title));
      if (!slot) return { reason:'collector_not_proved' };
      // ORDER GEMINI R5 (OP5), rule K3B: the writer already named the collector right after the wording
      // («…» (أخرجه مسلم) / «…» (مسلم) / «…»، أخرجه مسلم / «…»، وهو عند النسائي / «…»، وهو متفق عليه). The server's name
      // does not go in front of it a second time: when his words name only collections the server has approved, they stand;
      // a transmission clause (J3) takes their place instead of standing beside them.
      const k3b = researcherK3BOn(ctxEnv);
      const e4 = ruleE4On(ctxEnv); // ORDER CURE R6 (CC6), cure E4: the credit that opens on its subject is read too
      const credit = k3b ? writerCollectorCredit(value, t.end, next?.leadStart, e4) : null;
      // ... or in the same sentence before the wording («فأخرجه أبو داود … عن أبي سعيد مرفوعًا بلفظ: «…»»): MEASURED on the
      // replay C11 once raised wordings were read, the server put «(أبو داود)» after a wording the writer had just credited.
      if (k3b && !credit) {
        const prev = targets[i - 1];
        const prevEnd = prev ? (writerCollectorCredit(value, prev.end, t.leadStart, e4)?.end ?? prev.end) : 0;
        const stops = ['.', '؟', '!', '؛', '\n'].map(ch => value.lastIndexOf(ch, t.leadStart - 1));
        const from = Math.max(prevEnd, ...stops.map(at => at + 1), 0);
        const leadWords = deaccent(value.slice(from, t.start).replace(QUOTES, ' '));
        const expected = proof ? collectionsNamed(proof.collector, true) : names;
        const leadNamed = /(?:رواه|أخرجه|خرجه|روى)\s/u.test(leadWords) ? collectionsNamed(leadWords) : [];
        if (expected.length && leadNamed.length && expected.every(c => leadNamed.some(l => normalizeArabic(l) === normalizeArabic(c)))) continue;
      }
      if (credit && j3Clause) {
        inserts.push({ at: credit.end, j3Clause, replaceFrom: t.end });
        continue;
      }
      if (credit && !j3Clause) {
        // MEASURED on the replay DBG02: «…» رواه مسلم was turned into «…» (النسائي) because the proof named only al-Nasa'i;
        // Muslim was approved (the page names him), so the writer's words stand.
        if (credit.named.every(c => approved.some(a => normalizeArabic(c) === normalizeArabic(a)))) continue;
        inserts.push({ at: credit.end, words: ' (' + authority + ')' + owner, replaceFrom: t.end });
        continue;
      }
      if (j3Clause) {
        const between = value.slice(t.end, slot.at);
        const replaceTail = /^\s*[،,]?\s*[وف]?(?:رواه|أخرجه|خرجه)\s+[^.،؛!\n؟]+$/u.test(deaccent(between)) ? t.end : -1;
        inserts.push({ at: slot.at, j3Clause, replaceFrom: replaceTail });
      } else {
        const afterSlot = deaccent(value.slice(slot.at, next?.leadStart));
        const proseFollows = j3 && credits.length > 0 && /^[\s،,]*[وف]?(?:رواه|أخرجه|خرجه)\s+/u.test(afterSlot);
        if (!proseFollows) {
          inserts.push({ at:slot.at, words:' (' + authority + ')' + owner });
        }
      }
    }
  }
  let text = value;
  let ordinary = value;
  for (const t of [...targets].filter(x => !x.insideScholarQuote).reverse()) ordinary = ordinary.slice(0,t.leadStart) + ' ' + ordinary.slice(t.end);
  if (propheticAscriptionOf(ordinary) !== null) {
    const ordCollectors = narrOn ? collectionsNamed(ordinary) : [];
    const ordBacked = narrOn && ordCollectors.length > 0 && ordCollectors.every(c =>
      items.some(it => it.kind !== 'verse' && collectionsNamed(it.text).some(ic => normalizeArabic(ic) === normalizeArabic(c))));
    if (!ordBacked) return { reason:'collector_not_proved' };
  }
  for (const entry of inserts.sort((a, b) => a.at - b.at).reverse()) {
    text = entry.j3Clause
      ? insertJ3TransmissionAt(text, entry.at, entry.j3Clause, entry.replaceFrom, k3)
      : (Number.isInteger(entry.replaceFrom) && entry.replaceFrom >= 0 && entry.replaceFrom <= entry.at
        ? text.slice(0, entry.replaceFrom) + entry.words + text.slice(entry.at)
        : text.slice(0,entry.at) + entry.words + text.slice(entry.at));
  }
  return { text, ordinary, count:targets.length };
}

const absence = value => /(?:^|[\s،؛.])[وف]?لم (?:أقف|أجد|أعثر|أظفر) (?:في|على|بـ)/u.test(deaccent(value));
const EVIDENCE_ABSENCE_ONLY_RE = /^[وف]?لم\s+(?:أقف|أجد|أعثر|أظفر)\s+[^.!؟\n]{0,110}(?:دليل|أدلة|حجة|وجه\s+دلالة|مستند)[^.!؟\n]{0,60}[.!؟]?$/u;

const PLAIN_LEAD_HEAD_RE = /^(?:[وف]?(?:أدلة|دليل|حجة|حجج|وجه|وجوه|أوجه|بيان|تفصيل|فرع|مسألة|تنبيه|خلاصة|تمهيد|سبب\s+الخلاف|تحرير\s+محل\s+النزاع))(?=\s|$)/u;
const ANONYMOUS_BOOK_RE = /(?:^|[\s،,؛:])[وف]?(?:قد\s+)?(?:نص|ذكر|أورد|صرح|بين|أفاد|نقل|قرر|أحال(?:\s+عليه)?)\s+الكتاب(?![\p{L}\p{M}])(?!\s+(?:والسنة|العزيز|الكريم|المجيد|المقدس))/u;
const UNSHOWN_QUOTE_PTR_RE = /(?:^|[\s،,؛:])(?:في|بنص)\s+عبارته(?![\p{L}\p{M}])/u;
const TAUTOLOGICAL_EVIDENCE_PTR_RE = /(?:^|[\s،,؛:])بما\s+استدل(?:وا)?\s+به(?:\s+من\s+(?:الكتاب|السنة|الأثر|الإجماع|القياس|المعقول|النصوص))*\s*(?:[،,؛.!؟?]|$)/u;
const UNSHOWN_SUBOPTION_PTR_RE = /(?:^|[\s،,؛:])[وف]?(?:الصحيح|الراجح|المعتمد|المختار|الأظهر|الأصح)\s+عند\s+أصحاب\s+القول\s+(?:الأول|الثاني|الثالث)\s+هو\s+(?:الأول|الثاني|الثالث)(?=[\s،,؛.!؟?]|$)/u;

// A changed quotation must be checked in its final form by every downstream
// check, including the verse, narration and school checks. Never rewrite prose.
function sourceQuotationTrial(value, ctx, recover) {
  // Recovering text on a jurisprudence page cannot also certify a hadith grade.
  // In particular, a collector's book and a grading book have different roles.
  for (const group of citationGroups(value, ctx)) {
    const prose = deaccent(group.value);
    const dualGrade = /(?:^|\s)(?:صحيح|ضعيف|حسن)(?:ان|ين)(?=$|[\s».,،؛])/u.test(prose);
    // Preserve the extent of a grader's judgement. A pronoun in a quotation (e.g. كلها)
    // cannot establish a broader scope supplied by the writer outside that quotation.
    for (const clause of group.value.split(/[؛.!؟\n]/u)) {
      const outside = foldWords(clause.replace(QUOTES,' '));
      const scope = /(?:^| )((?:جميع|مجموع|كل|سائر|كافه) (?:ال)?(?:الفاظ|طرق|روايات|احاديث|اسانيد)(?:ه|ها)?)(?= |$)/u.exec(outside);
      if (!scope || (!GRADE_WORD.test(deaccent(clause).replace(/[«»“”"]/gu,' ')) && !carriesGradeClaim(clause))) continue;
      const claim = foldWords(clause).replace(/^[وف](?=(?:حكم|قال|ذكر|صحح|ضعف|حسن))/u,'');
      const target = claim.slice(claim.indexOf(scope[1]));
      if (!group.refs.some(ref => {
        const item = ctx.opened?.get(ref);
        if (!item || !ladderRowFor(cc8BookOf(item))?.grader) return false;
        if (exact(claim,item.text,true)) return true;
        const named = cc8NamedOpened(outside,new Map([[ref,item]]));
        return named.byAuthor.has(item) && exact('قلت '+target,item.text,true);
      })) return null;
    }
    if (!carriesGradeClaim(prose) && !dualGrade && !GRADE_WORD.test(prose)) continue;
    if (!group.refs.length || !group.refs.every(ref => {
      const row = ctx.opened?.get(ref)?.row;
      return ladderRowFor(row?.bookId || row?.subjectId)?.grader;
    })) return null;
  }
  const edits = [];
  for (const span of cc8GroupSpans(value, ctx)) {
    const items = span.reads.map(ref => ctx.opened?.get(ref)).filter(it => it && it.kind !== 'verse');
    if (!items.length) continue;
    const piece = value.slice(span.start, span.textEnd);
    for (const q of quoteSpans(piece)) {
      if (items.some(it => exact(q.text, it.text, true))
        || isCitedSourceTitle(q.text, items, ctx.proofs) || isQuestionQuotedPhrase(q.text, ctx.question)) continue;
      const sentence = cc8SentenceAround(piece, q.start, q.end).replace(QUOTES, ' ');
      const names = cc8NamedOpened(sentence, ctx.opened);
      const forms = new Set();
      for (const item of items) {
        if (!cc8CreditAllowed(names, item, ctx.opened)) continue;
        const found = recover(q.text, item.text);
        if (found) forms.add(found);
      }
      if (forms.size === 1) edits.push({ start: span.start + q.start + 1, end: span.start + q.end - 1, text: [...forms][0] });
    }
  }
  for (const e of edits.reverse()) value = value.slice(0, e.start) + e.text + value.slice(e.end);
  return edits.length ? value : null;
}

// Restore the source's whole first word. Rendering the particle is important:
// a leading waw or fa can also be a root letter. No general stem equivalence
// is introduced. The measured preposition occurs only on the complementizer.
function quoteWithSourceOpening(quote, source) {
  const start = /^[\p{L}\p{M}]+(?=\s)/u.exec(quote);
  if (!start) return null;
  const stem = foldWords(start[0]);
  // Do not turn a two-radical fragment into a triliteral root (جد versus وجد).
  // The short forms observed independently as grammatical words are the negation,
  // the relative/interrogative pronoun, and the complementizer in its two spellings.
  if (stem.length < 3 && !['لا', 'من', 'ان'].includes(stem)) return null;
  const candidates = new Set(['و' + stem, 'ف' + stem]);
  if (stem === 'ان') candidates.add('بان');
  let found = null;
  for (const word of new Set(String(source).match(/[\p{L}\p{M}\p{N}]+/gu) || [])) {
    if (!candidates.has(foldWords(word))) continue;
    const actual = word + quote.slice(start[0].length);
    if (!exact(actual, source, true)) continue;
    if (found && foldWords(found) !== foldWords(actual)) return null;
    found = actual;
  }
  return found;
}

// A missing alif in ibn and the two recorded fused spellings. Copy the stored
// word back into the quote; a different letter or quantity has no substitute.
function quoteWithSourceSpelling(quote, source) {
  const words = text => [...text.matchAll(/[\p{L}\p{M}\p{N}]+/gu)].map(m =>
    ({ raw: m[0], norm: foldWords(m[0]), start: m.index, end: m.index + m[0].length }));
  const q = words(quote);
  const ibn = word => word === 'بن' || word === 'ابن';
  const fused = new Set(['لاوضوء', 'ولاداعي']);
  if (!q.some((w, i) => ibn(w.norm) || fused.has(w.norm + (q[i + 1]?.norm || '')))) return null;
  if (/(?:\.{3}|…)/u.test(quote)) return null;
  const page = words(source);
  const forms = new Set();
  for (let start = 0; start < page.length; start++) {
    const edits = [];
    let i = 0;
    for (let j = start; i < q.length && j < page.length; j++, i++) {
      if (q[i].norm === page[j].norm) continue;
      if (ibn(q[i].norm) && ibn(page[j].norm)) {
        edits.push({ start: q[i].start, end: q[i].end, raw: page[j].raw });
        continue;
      }
      if (q[i + 1] && fused.has(page[j].norm) && q[i].norm + q[i + 1].norm === page[j].norm
        && /^\s+$/u.test(quote.slice(q[i].end, q[i + 1].start))) {
        edits.push({ start: q[i].start, end: q[i + 1].end, raw: page[j].raw });
        i++;
        continue;
      }
      break;
    }
    if (i !== q.length || !edits.length) continue;
    let actual = quote;
    for (const e of edits.reverse()) actual = actual.slice(0, e.start) + e.raw + actual.slice(e.end);
    if (exact(actual, source, true)) forms.add(actual);
  }
  return forms.size === 1 ? [...forms][0] : null;
}

// The page mark and the independent narrator are two sources. Only separate a
// complete, closed narration clause whose own proof supplies every stated role.
function sameMatnProof(matn, ctx) {
  if (/[.…«»{}﴿﴾]/u.test(matn) || !foldWords(matn)) return null;
  const matches = (ctx.proofs || []).filter(p => p?.matn && foldWords(p.matn) === foldWords(matn));
  const first = matches[0];
  if (!first || !TAKHRIJ_LADDER.some(b => !b.grader && b.display === first.collector)) return null;
  return matches.every(p => p.collector === first.collector && p.grade === first.grade && p.gradedBy === first.gradedBy) ? first : null;
}

// These pages combine independently numbered footnotes. Bind a source's own
// collector to the note that quotes and names its report, never to the digit alone.
function namedReportNote(pages,narrator,matn) {
  const names = new Set();
  for (const page of pages) {
    for (const line of String(page.text).split(/\r?\n/u)) {
      const note = /^\((\p{N}+)\)\s*حديث\s+([^:«"]+):\s*["«]([^"»]+)["»](.*)$/u.exec(deaccent(line));
      if (!note || foldWords(note[2]) !== narrator || foldWords(note[3]) !== matn
        || /…|\.\s*\./u.test(note[3].replace(/[\s.…]+$/u,'')) || !(' '+foldWords(page.text)+' ').includes(' '+matn+' '+note[1]+' ')) continue;
      const credit = /(?:أخرجه|عزاه إلى)\s+(.+)/u.exec(note[4]);
      if (!credit) return null;
      const held = collectionsNamed(credit[1],true);
      if (held.length !== 1 || !(foldWords(credit[1])+' ').startsWith(foldWords(held[0])+' ')) return null;
      names.add(held[0]);
    }
  }
  return names.size === 1 ? {matn,collector:[...names][0]} : null;
}

function independentNarrationGroups(value, ctx) {
  const marks = [...value.matchAll(REF_GROUP)];
  if (!marks.length || !(ctx.proofs || []).length) return null;
  const markedPages = refs => refs.map(n => ctx.opened?.get(n)).filter(p => p?.kind === 'lib_book' || p?.kind === 'fatwa');
  const independentlyGraded = proof => !!proof.grade && TAKHRIJ_LADDER.some(b => b.grader && b.display === proof.gradedBy);
  const owned = (words, shown) => ({value:words,markers:'',refs:[],proofShown:shown});
  const last = marks.at(-1), end = last.index + last[0].length;
  const tail = value.slice(end);
  const lastQuote = /^([\s،,]*[^«»]*?:\s*)«([^«»]+)»([\s.]*)$/u.exec(tail);
  const prophetic = lastQuote && /^[وف]?(?:قد )?(صح|روي|ورد) عن (النبي|رسول الله)(?: صلي الله عليه وسلم| عليه الصلاه والسلام| عليه السلام)? (?:قوله|انه قال|قال)$/u.exec(foldWords(lastQuote[1]));
  if (prophetic) {
    const proof = sameMatnProof(lastQuote[2],ctx);
    const pages = markedPages(refsIn(last[0]));
    const judged = prophetic[1] === 'صح';
    if (proof && (!judged || independentlyGraded(proof) && proof.grade === 'صحيح') && pages.length === refsIn(last[0]).length && !pages.some(p => exact(proof.matn,p.text,true))) {
      const grading = judged ? '، والحكم عليه في ' + proof.gradedBy + ': ' + proof.grade : '';
      const shown = lastQuote[1] + '«' + lastQuote[2] + '» (أخرجه ' + proof.collector + grading + ')' + lastQuote[3];
      return [...citationGroups(value.slice(0,end),ctx),owned(tail,shown)];
    }
  }
  const groups = citationGroups(value,ctx);
  for (let k=1;k<groups.length;k++) {
    const group = groups[k], quote = quoteSpans(group.value)[0];
    if (!quote || group.value[quote.start] !== '«' || !group.refs.length) continue;
    const proof = sameMatnProof(quote.text,ctx);
    const pages = markedPages(group.refs);
    if (!proof || pages.length !== group.refs.length || pages.some(p => exact(quote.text,p.text,true))) continue;
    const lead = foldWords(group.value.slice(0,quote.start));
    const after = group.value.slice(quote.end);
    const statedCollector = lead === 'وهو عند '+foldWords(proof.collector)+' بلفظ';
    if ((!statedCollector && lead !== 'وجاء في التخريج بلفظ') || !independentlyGraded(proof)) continue;
    const stop = after.indexOf('.');
    if (stop < 0) continue;
    const grade = foldWords(after.slice(0,stop));
    const verb = /^(صححه|حسنه|ضعفه) (.+)$/u.exec(grade);
    if (!(verb && gradeName(verb[1]) === proof.grade && verb[2] === foldWords(proof.gradedBy))
      && grade !== foldWords(proof.grade)+' كما في '+foldWords(proof.gradedBy)) continue;
    const rest = after.slice(stop+1);
    const nextQuote = quoteSpans(rest)[0];
    const nextReport = nextQuote && /^(?:وما|وبما) رواه (.+?) مرفوعا$/u.exec(foldWords(rest.slice(0,nextQuote.start)));
    if (!nextReport) continue;
    const prev = groups[k-1], shorter = quoteSpans(prev.value).at(-1);
    if (!shorter || prev.value.slice(shorter.end).trim() || !prev.refs.length) continue;
    const shortProof = sameMatnProof(shorter.text,ctx);
    const reportFrame = s => foldWords(s).replace(/(?: صلي الله عليه وسلم| عليه الصلاه والسلام| عليه السلام)(?= قال)/gu,'').replace(/ ان رسول الله قال/gu,' ان النبي قال');
    const prevReport = /(?:^| )رواه (.+?) ان النبي قال(?: في (.+))?$/u.exec(reportFrame(prev.value.slice(0,shorter.start)));
    if (!shortProof || shortProof.collector !== proof.collector || !prevReport) continue;
    if (prevReport[2] && !(' '+foldWords(proof.matn)+' ').includes(' '+prevReport[2]+' ')) continue;
    const pageReports = (items, words) => items.some(p => ['روي ','وروي '].some(verb =>
      (' '+reportFrame(p.text)+' ').includes(' '+verb+words+' ')));
    if (!pageReports(markedPages(prev.refs),prevReport[1]+' ان النبي قال '+foldWords(shorter.text))
      || !pageReports(pages,nextReport[1]+' مرفوعا '+foldWords(nextQuote.text))) continue;
    const shortWords = foldWords(shorter.text), longWords = ' '+foldWords(quote.text);
    if (!longWords.endsWith(' '+shortWords) && !longWords.endsWith(' ف'+shortWords)) continue;
    const clause = group.value.slice(0,quote.end+stop+1);
    const shown = statedCollector ? clause : group.value.slice(0,quote.end)+' (أخرجه '+proof.collector+')'+after.slice(0,stop+1);
    const shortCredit = namedReportNote(markedPages(prev.refs),prevReport[1],shortWords);
    const nextCredit = namedReportNote(pages,nextReport[1],foldWords(nextQuote.text));
    if (!shortCredit || !nextCredit) continue;
    return [...groups.slice(0,k-1),{...prev,pageCredit:shortCredit},owned(clause,shown),
      {...group,value:rest,pageCredit:nextCredit},...groups.slice(k+1)];
  }
  return null;
}

export function checkParagraph(raw, ctx = {}) {
  const initial = checkParagraphText(raw, ctx);
  if (initial.reason !== 'quote_not_on_cited_source' || !researcherChecksOn(ctx.env)) return initial;
  const pair = missingPrintedPage(String(raw || '').trim(), ctx, value => checkParagraphText(value, ctx), initial);
  if (pair) return pair;
  if (cc8On(ctx.env ?? process.env, 'BRAIND2_W1')) {
    const candidate = sourceQuotationTrial(String(raw || '').trim(), ctx, quoteWithSourceOpening);
    if (candidate) {
      const checked = checkParagraphText(candidate, ctx);
      if (checked.ok) return checked;
    }
  }
  if (cc8On(ctx.env ?? process.env, 'BRAIND2_W2')) {
    const candidate = sourceQuotationTrial(String(raw || '').trim(), ctx, quoteWithSourceSpelling);
    if (candidate) {
      const checked = checkParagraphText(candidate, ctx);
      if (checked.ok) return checked;
    }
  }
  if (cc8On(ctx.env ?? process.env,'BRAIND2_W5')) {
    const trial = independentNarrationGroups(String(raw || '').trim(),ctx);
    if (trial) {
      const checked = checkParagraphText(raw,ctx,trial);
      if (checked.ok) return checked;
    }
  }
  return initial;
}

function checkParagraphText(raw, ctx = {}, trialGroups = null) {
  const value = String(raw || '').trim();
  const drawn = refsIn(value);
  const refs = drawn.filter(ref => ctx.opened?.has(ref));
  const visible = stripped(value).trim();
  const folded = deaccent(visible);
  const live = researcherLiveOn(ctx.env);
  const leadOn = researcherLeadOn(ctx.env);
  const wordCount = folded ? folded.split(/\s+/u).length : 0;
  const plainLead = leadOn && !refs.length && !drawn.length && !value.includes('\n') && wordCount >= 2 && wordCount <= 12
    && (/[:：]$/u.test(value) || PLAIN_LEAD_HEAD_RE.test(folded))
    && !schoolsNamed(folded).size && !HEADING_CLAIM.test(folded) && !nameStatesRuling(normalizeArabic(folded));
  const heading = /^#{1,6}\s+[^\n]+$/u.test(value)
    || (live && /^\*\*[^*\n]{2,120}\*\*[:：]?$/u.test(value) && wordCount <= 14)
    || plainLead;
  const offer = folded.startsWith(deaccent(B2_SCHOLAR_OFFER_FORM));
  const kind = offer ? 'offer' : heading ? 'heading' : 'body';
  const fail = reason => ({ ok:false, reason, refs, text:value, kind });
  const pass = text => ({ ok:true, reason:'', refs, text, kind });
  const g1 = researcherG1On(ctx.env);
  if (!value || MARKUP.test(visible) || (g1 ? /&(?:lt|gt);/iu.test(value) : /(?:&(?:lt|gt);|\]\[)/iu.test(value))) return fail('draft_markup');
  if (drawn.length !== refs.length || [...value.matchAll(REF)].some(m => String(Number(m[1])) !== m[1] || Number(m[1]) < 1)) return fail('unopened_ref');
  const verseOnly = refs.length && refs.every(ref => ctx.opened.get(ref).kind === 'verse') && !/[^\s.!؟،؛]/u.test(visible);
  if (!verseOnly && !arabicProse(visible)) return fail('arabic_required');
  if (ctx.scope?.rejects?.(visible)) return fail('out_of_scope');
  const j1 = researcherJ1On(ctx.env);
  const j2 = researcherJ2On(ctx.env);
  if (j1 && kind === 'body' && !verseOnly) {
    if (hasBrokenCutSentence(visible)) return fail('incomplete_sentence');
    if (ANONYMOUS_BOOK_RE.test(folded)) return fail('unshown_pointer');
    if ((!quoteSpans(visible).length && UNSHOWN_QUOTE_PTR_RE.test(folded))
      || TAUTOLOGICAL_EVIDENCE_PTR_RE.test(folded)
      || UNSHOWN_SUBOPTION_PTR_RE.test(folded)) return fail('unshown_pointer');
  }
  if (offer) {
    const tail = folded.slice(deaccent(B2_SCHOLAR_OFFER_FORM).length).trim();
    const punctRe = researcherWireOn(ctx.env) ? /[.؛].+\p{L}/u : /[.؛،].+\p{L}/u;
    if (ctx.mode !== 'scholar' || refs.length || !tail || /[«»﴿﴾:"؟!\n]/u.test(tail) || punctRe.test(tail)
      || CLAIM.test(tail) || nameStatesRuling(normalizeArabic(tail)) || schoolsNamed(tail).size || frameNamesProphet(tail) || DIVINE.test(tail) || carriesGradeClaim(tail)) return fail('invalid_offer');
    return pass(value);
  }
  if (heading && !refs.length) {
    const headingClaim = live ? HEADING_CLAIM : CLAIM;
    if (/[«»﴿﴾“”"']|[.!؟؛].+\p{L}/u.test(value) || headingClaim.test(folded) || nameStatesRuling(normalizeArabic(folded)) || frameNamesProphet(folded)
      || DIVINE.test(folded) || carriesGradeClaim(folded) || quranRunsIn(visible).some(r => normalizeArabic(visible) === normalizeArabic(r.phrase))) return fail('citation_required');
    return pass(value);
  }

  const proofs = ctx.proofs || [];
  const k3 = researcherK3On(ctx.env);
  const paraMeta = k3 ? (() => {
    const allItems = refs.map(n => ctx.opened?.get(n)).filter(Boolean);
    const allRawTargets = findTargets(value, { unquoted: true, g7: researcherG7On(ctx.env) }).targets.filter(t => t.kind === 'prose' && !t.head);
    const allGenuine = researcherNarrationOn(ctx.env)
      ? allRawTargets.filter(t => isGenuineNarrationTarget(value, t, g1, researcherJ3On(ctx.env), researcherK3BOn(ctx.env)))
      : allRawTargets;
    const distinctMatns = new Set(allGenuine.map(t => foldWords(t.matn)).filter(Boolean));
    return {
      paragraphText: value,
      paragraphItems: allItems,
      singleNarrationInPara: distinctMatns.size <= 1,
      question: ctx.question || '',
    };
  })() : null;
  let text = '';
  let hasNestedSource = false;
  const groups = trialGroups || citationGroups(value, ctx);
  if (ruleE4On(ctx.env)) creditsAcrossMarks(groups); // ORDER CURE R6, cure E4
  for (const group of groups) {
    const items = group.refs.map(n => ctx.opened.get(n));
    const piece = group.value;
    if (!/\p{L}/u.test(piece) && !items.length) { text += piece; continue; }
    let verse = canonicalVerse(piece,items.filter(item => item.kind === 'verse'), ctx.env);
    if (verse.reason && overlappingHadith(piece, items, proofs, ctx.env)) verse = { text:piece };
    if (verse.reason) return fail(verse.reason);
    const nested = cc8On(ctx.env, 'BRAIND2_W8') && nestedSourcePassage(verse.text, items, proofs);
    if (nested) verse.text = nested.checkText;
    const quotes = quoteSpans(verse.text);
    let printed = null;
    if (/[«»“”"‘’']/u.test(verse.text.replace(QUOTES,''))) return fail('quote_not_on_cited_source');
    for (const q of quotes) {
      if (g1 && (isCitedSourceTitle(q.text, items, proofs) || isQuestionQuotedPhrase(q.text, ctx.question))) continue;
      if (cc8On(ctx.env ?? process.env, 'BRAIND2_W3') && items.length === 2 && !items.some(it => exact(q.text,it.text,true))) {
        const outside = cc8SentenceAround(verse.text.slice(0,q.end),q.start,q.end).replace(QUOTES,' ');
        const pair = printedQuoteBoundary(q.text,items[0],items[1],outside,ctx);
        if (pair) {
          if (!printedPageGradesSupported(groups,ctx)) return fail('grade_not_proved');
          (printed ||= new Map()).set(foldWords(q.text),pair);
          continue;
        }
      }
      if (!items.some(item => item.kind !== 'verse' && exact(q.text, item.text, researcherChecksOn(ctx.env)))
        && (items.length || !proofs.some(p => p?.collector && (deaccent(q.text) === deaccent(p.matn) || (researcherChecksOn(ctx.env) && foldWords(q.text) === foldWords(p.matn)))))) return fail('quote_not_on_cited_source');
    }
    if (!schoolSupported(verse.text, items, ctx.env)) return fail('school_not_supported');
    if (unsupportedCompilerAttribution(verse.text,items,ctx.mode)) return fail('compiler_attribution_not_proved');
    const narrationText = nested ? nested.narrationText : verse.text;
    const groupProofs = group.pageCredit ? proofs.filter(p => foldWords(p.matn) !== group.pageCredit.matn) : proofs;
    const narration = group.proofShown ? {text:group.proofShown,ordinary:verse.text,count:1}
      : checkedNarrations(narrationText,items,groupProofs,ctx.env,paraMeta,printed,group.pageCredit);
    if (narration.reason) return fail(narration.reason);
    const outsideQuotes = narration.ordinary.replace(QUOTES,' ');
    if (nameStatesRuling(normalizeArabic(outsideQuotes)) && !items.some(item => item.kind !== 'verse'
      && sentenceSupportedByText(verse.text,item.text))) return fail('ruling_source_required');
    if (!items.length && !narration.count
      && !(refs.length && absence(verse.text) && !CLAIM.test(deaccent(verse.text)))
      && !(j2 && ctx.opened?.size > 0 && EVIDENCE_ABSENCE_ONLY_RE.test(deaccent(verse.text).trim()) && !CLAIM.test(deaccent(verse.text)))
      && !(e9AbsenceAllowed(ctx) && e9CauseAbsenceOnly(verse.text))) return fail('citation_required'); // ORDER CURE R6 (CC6), cure E9
    // A rewrite of this passage would no longer be the scholar's quoted words.
    if (nested && narration.text !== narrationText) return fail('collector_not_proved');
    if (nested) hasNestedSource = true;
    text += (nested ? nested.shown : narration.text) + group.markers;
  }
  const passed = pass(text);
  if (hasNestedSource) passed.hasNestedSource = true;
  if (j2 && !refs.length && EVIDENCE_ABSENCE_ONLY_RE.test(deaccent(visible).trim())) passed.absence = true;
  if (e9AbsenceAllowed(ctx) && !refs.length && e9CauseAbsenceOnly(visible)) passed.absence = true; // ORDER CURE R6 (CC6), cure E9
  return passed;
}

const COMMON = new Set(('من في عن الى علي هذا هذه ذلك فيه بها وهو وهي كان يكون فان ان اذا قال يقول ورد ذكر نص كتاب المصدر القول ' +
  'عند اهل العلم الفقهاء الراجح المساله حكم يجب وجوب يجوز لا فلا الله النبي عليه وسلم صلي الحديث رواه').split(' '));
function significant(value) {
  return new Set(normalizeArabic(value).split(' ').map(w => w.replace(/^[وف](?=ال)/u,'').replace(/^ال/u,''))
    .filter(w => w.length >= 3 && !COMMON.has(w) && !COMMON.has('ال' + w)));
}

export function downgradeParagraph(raw, failure, ctx = {}) {
  const failed = { ok:false, reason:researcherG1On(ctx.env) ? 'downgrade_retired' : 'no_supported_replacement', refs:failure?.refs || [], text:String(raw || ''), kind:failure?.kind || 'body' };
  if (researcherG1On(ctx.env)) return failed;
  if (failed.kind === 'heading' && researcherLiveOn(ctx.env)) {
    const colon = failed.text.search(/[:：]/u);
    if (colon > 0) {
      const prefix = failed.text.slice(0, colon).trim() + (/^\*\*/u.test(failed.text) && !failed.text.slice(0, colon).trim().endsWith('**') ? '**' : '');
      const neutral = checkParagraph(prefix, ctx);
      if (neutral.ok && neutral.kind === 'heading') return neutral;
    }
    return failed;
  }
  if (failed.kind !== 'body') return failed;
  // Keep only a complete, independently intelligible sentence of a *cited*
  // source that overlaps the disputed matter. Never read the next model
  // paragraph here, and never invent replacement wording from a failed quote.
  const choices = [];
  for (const group of citationGroups(failed.text)) {
    const original = group.value;
    const topic = significant(original);
    for (const ref of group.refs) {
      const item = ctx.opened?.get(ref);
      if (!item || item.kind === 'verse') continue;
      const source = item.kind === 'fatwa' ? item.row?.fatwaRecord?.answer : item.text;
      for (const sentence of String(source || '').split(/[.!؟؛\r\n]+/u)) {
        const candidate = sentence.trim();
        // A word from a failed attribution cannot turn into an independent
        // narration, verse, or opening line copied from markup in a source.
        if (!arabicProse(candidate) || MARKUP.test(candidate) || /[«»﴿﴾{}“”"]/u.test(candidate)
          || frameNamesProphet(candidate) || DIVINE.test(deaccent(candidate)) || carriesGradeClaim(candidate)) continue;
        const terms = significant(candidate);
        const overlap = [...terms].filter(w => topic.has(w)).length;
        if (!terms.size || overlap < 2) continue;
        const literal = exact(candidate,original);
        choices.push({ ref, candidate, score:(literal ? 2 : 0) + overlap / terms.size + overlap / Math.max(1,topic.size) });
      }
    }
  }
  choices.sort((a,b) => b.score - a.score);
  for (const {ref,candidate} of choices) {
    const checked = checkParagraph(candidate + ' ' + verseToken(ref) + '.',ctx);
    if (checked.ok) return checked;
  }
  return failed;
}

function sourcePlain(value) {
  return String(value || '').replace(/&/gu,'&amp;').replace(/</gu,'&lt;').replace(/>/gu,'&gt;').replace(REF,'');
}

function fatwaWire(item, checked, ctx) {
  const row = item.row;
  const record = row?.fatwaRecord;
  const quotes = quoteSpans(checked.text).map(q => q.text);
  const excerpt = quotes.find(q => exact(q,record?.answer)) || '';
  let block = serverOwnedBlock(record,quotes,{brief:true,band:'adult',env:ctx.env || {},excerpt});
  if (!block && record?.displayPolicy === 'full') {
    // A short complete publication can fall below the excerpt's floor. Its
    // normal full question-and-answer block still carries the actual source.
    block = serverOwnedBlock(record,[],{brief:false,band:'adult',env:ctx.env || {}});
  }
  if (!block) throw new Error('researcher_fatwa_block_unavailable');
  const j5 = researcherJ5On(ctx.env);
  if (j5 && Array.isArray(ctx.proofs) && ctx.proofs.length > 0) {
    block = creditVisibleFatwaBlockFromProofs(block, ctx.proofs);
  }
  // ORDER CURE R6 (CC6), cure E3: an excerpt the paragraph does not quote holds no Prophetic wording without its collector: the
  // proofs of the turn credit what they can (J5's reader and the one that reads a credit for its own wording); one still without
  // sends the block back to the record for the sentences without it, then the full-text button alone. A quoted excerpt goes as
  // the button alone already (cure E2).
  const e3 = ruleE3On(ctx.env) && !(excerpt && ruleE2On(ctx.env));
  if (e3) {
    const proofs = j5 && Array.isArray(ctx.proofs) ? ctx.proofs : [];
    const credit = (text) => (proofs.length ? creditVisibleFatwaBlockFromProofs(creditVisibleFatwaBlockFromProofs(text, proofs), proofs, uncreditedProphetWordings) : text);
    if (proofs.length) block = creditVisibleFatwaBlockFromProofs(block, proofs, uncreditedProphetWordings);
    block = e3WithoutUncredited(block, { rebuild: (avoid) => serverOwnedBlock(record,quotes,{brief:true,band:'adult',env:ctx.env || {},excerpt,avoid}), credit }).block;
  }
  // Keep the existing server-created full-text expansion. Only text outside
  // it is escaped; its base64 retains the publication's original bytes.
  const expansion = /\n(<fatwafull matn="[A-Za-z0-9+/=]+">[^<>]*<\/fatwafull>)$/u.exec(block);
  // ORDER CURE R6 (CC6), cure E2 (#7): the excerpt is the writer's own quotation found in the record, so the paragraph above it
  // already gives the reader that stretch (REPORT-DIAG-R6 #7: 13 excerpts on the 29 replays repeated the prose). Only the
  // full-text button goes out, with the mufti's line and the source as before.
  if (expansion && excerpt && ruleE2On(ctx.env)) block = expansion[1];
  else if (e3 && /^<fatwafull matn="[A-Za-z0-9+/=]+">[^<>]*<\/fatwafull>$/u.test(block)) { /* cure E3: the full-text button alone */ }
  else block = expansion ? sourcePlain(block.slice(0,expansion.index)) + '\n' + expansion[1] : sourcePlain(block);
  const source = row.url && ctx.cards?.buildSourceTag ? pickReaderCards([row],1,ctx.cards.buildSourceTag)[0]?.tag : '';
  const line = source || sourcePlain(b2NoLinkSourceLine(row,ctx.env || {}));
  if (!line) throw new Error('researcher_fatwa_source_unavailable');
  const mufti = j5 ? sourcePlain(String(row?.publisher || record?.publisher || '').trim()) : '';
  return block + '\n\n' + (mufti ? 'المفتي: ' + mufti + '\n' : '') + line;
}

// ORDER CURE R6 (CC6), cure E1 (BRAIND2_E1): THE SOURCES OF A SECTION STAND UNDER THAT SECTION (the owner's option A, 8
// December). MEASURED (REPORT-DIAG-R6 #1, #4, #9): a card after every paragraph that first cites a row stacked cards between
// paragraphs (35 runs of cards on the 29 replays), put view n's card before view n+1's heading, and set a card under a lead-in
// that ends in a colon. A section is the text under one heading (in the scholar tier, a view); an answer with no heading is one
// section. A paragraph's cards and fatwa blocks wait in the turn's hold (keyed by the turn's delivered set, so every release
// site of lib/researcher/turn.js shares it) and go out after the section's last paragraph, in the order of first citation: in
// front of the next heading (below), and after the answer's last paragraph (flushSectionSources, called by the turn before the
// server's tails). The opening fatwa -- a fatwa block of the answer's first body paragraph -- stays under that paragraph, where
// the decision of 4 December put it. A paragraph left with no words of its own keeps its blocks, as before.
const SECTION_HOLD = new WeakMap();
// ORDER CURE R6 (CC6), cure E2 (BRAIND2_E2): a list of sources is composed before it goes out -- one card per book, two editions
// of one work as one card or standing together (lib/free-brain/loop.js composeSourceList) -- and the answer carries ONE head
// <<#nS AlftwY#>>, on the first fatwa block the reader meets (REPORT-DIAG-R6 #6: a head on every block, 6 answers of 29 with two
// or more). A later block opens on its own <<#AljwAb#>> line; the mufti's line and the source close it as before. Keyed, as the
// hold is, by the turn's delivered set.
const BOOK_ROWS = new WeakMap();
// ORDER CC7 (2026-12-09), cure F1: the verses an answer has shown ("s:a"), per delivered set -- one card a verse (lib/verse-shown.js)
const VERSES_SHOWN = new WeakMap();
// ORDER CC7 (2026-12-09), cure F2 (BRAIND2_F2): A BOOK ALREADY LISTED ABOVE SHOWS ONLY ITS NEW PAGE. MEASURED (D\PROGRESS-CC7.txt,
// "CC7-F2 cause"): the two cards of one book in the witness answers (5: the Permanent Committee, vol. 15 pp. 268 and 269; 6: the
// Kuwaiti Encyclopedia, vol. 37 pp. 255 and 256, and Ahkam al-Tahara, vol. 10 pp. 521 and 520), and all 46 such pairs on the 29
// replays (33 books, 23 answers), stand in two sections' lists, the owner's option A by design: none in one list (E2 holds), none
// side by side at a section's edge, no page shown twice. What the reader saw twice was the book itself: every later card was a whole
// card, its author line again. A card of a book a list above already showed (same title and author) now carries only what is new:
// its new pages (a page listed above is not shown again, and a card left with none is not sent), under the book's title -- app.jsx
// BookCard draws nothing without one -- with no author line (BookCard draws the author only when the card carries one), with its
// passage and its library link to that page. And a list that would follow the list above with only a heading between them (a section
// with no prose of its own) leaves a book of that list to the next list, so two cards of one book never stand side by side there.
const BOOKS_LISTED = new WeakMap();
function f2State(deliveredSet) {
  let st = BOOKS_LISTED.get(deliveredSet);
  if (!st) { st = { listed: new Map(), last: new Set(), prose: false }; BOOKS_LISTED.set(deliveredSet, st); }
  return st;
}
// one book: its title and author, as lib/free-brain/loop.js bookKeyOf groups the cards of a list
const f2BookKey = (row) => { const title = String(row?.bookTitle || '').trim(); return title ? title + '\u0000' + String(row.author || '').trim() : null; };
// the pages a card shows: volume and page from the row's locatorSpan, else its printed locator whole
function f2Places(row) {
  const span = row?.locatorSpan;
  const from = Number(span?.pageStart);
  if (Number.isFinite(from) && from > 0) {
    const to = Math.max(from, Number(span.pageEnd || from) || from);
    const out = [];
    for (let p = from; p <= to && out.length < 64; p += 1) out.push(String(span.volume ?? '') + '/' + p);
    return out;
  }
  const loc = String(row?.locator || '').trim();
  return loc ? [loc] : [];
}
const FATWA_HEADS = new WeakMap();
const FATWA_HEAD = '## ' + HEADING_TEXT + '\n\n';
function oneFatwaHead(tag, deliveredSet, env) {
  if (!ruleE2On(env) || !String(tag).startsWith(FATWA_HEAD)) return tag;
  if (FATWA_HEADS.get(deliveredSet)) return String(tag).slice(FATWA_HEAD.length);
  FATWA_HEADS.set(deliveredSet, true);
  return tag;
}
// (#7) An excerpt whose words the reader has already read is not shown again: the full-text button alone goes out (with the mufti's
// line and the source). Read when the block goes out -- after the section's last paragraph -- against every paragraph the turn has
// given so far, sentence by sentence: a sentence of the excerpt is already read when a third or more of its runs of five words
// stand in that prose. MEASURED (cc6/exsent.cjs on the 29 replays and the 23 brief captures): a sentence the writer quoted
// shares 36 to 100 in the hundred of its runs, every other sentence none (19 of 19 at 0). The writer's own exact quotation is
// caught earlier, in fatwaWire.
const PROSE_READ = new WeakMap();
const runsOfFive = (text) => {
  const w = normalizeArabic(String(text || '')).split(/[^\p{L}\p{N}]+/u).filter(x => x.length > 1);
  const out = new Set();
  for (let i = 0; i + 5 <= w.length; i += 1) out.add(w.slice(i, i + 5).join(' '));
  return out;
};
function proseRead(deliveredSet, text, env) {
  if (!ruleE2On(env) || !text) return;
  if (!PROSE_READ.has(deliveredSet)) PROSE_READ.set(deliveredSet, new Set());
  const read = PROSE_READ.get(deliveredSet);
  for (const run of runsOfFive(String(text).replace(/<[^<>]*>/gu, ' '))) read.add(run);
}
function excerptReadAlready(tag, deliveredSet) {
  const s = String(tag);
  const at = s.indexOf(BRIEF_ANSWER_HEAD + '\n');
  const end = s.indexOf('\n<fatwafull ');
  const read = PROSE_READ.get(deliveredSet);
  if (at < 0 || end < at || !read || !read.size) return false;
  return s.slice(at + BRIEF_ANSWER_HEAD.length + 1, end).split(/[.!?\u061f\u061b\n]+/u).some((sentence) => {
    const runs = runsOfFive(sentence);
    let seen = 0;
    for (const run of runs) if (read.has(run)) seen += 1;
    return runs.size > 0 && seen * 3 >= runs.size;
  });
}
function fatwaAsShown(tag, deliveredSet, env) {
  if (!ruleE2On(env)) return tag;
  if (String(tag).includes('\n<fatwafull ') && excerptReadAlready(tag, deliveredSet)) return String(tag).slice(String(tag).indexOf('<fatwafull '));
  return oneFatwaHead(tag, deliveredSet, env);
}
function composedSources(tags, ctx, deliveredSet, carried = null) {
  if (!ruleE2On(ctx?.env)) return tags;
  const rows = BOOK_ROWS.get(deliveredSet);
  let entries = tags.map(tag => ({ tag, row: rows ? rows.get(tag) : null }));
  let build = ctx?.cards?.buildBookTag;
  // ORDER CC7, cure F2: what a list above already showed of a book is not shown again (see BOOKS_LISTED)
  const f2 = ruleF2On(ctx?.env) && typeof build === 'function';
  const st = f2 ? f2State(deliveredSet) : null;
  if (f2) {
    const base = build;
    const pageOnly = (row) => base({ ...row, author: '', authorRole: '' });
    const kept = [];
    for (const entry of entries) {
      const key = entry.row ? f2BookKey(entry.row) : null;
      if (key === null) { kept.push(entry); continue; }
      if (carried && !st.prose && st.last.has(key)) { carried.push(entry.tag); continue; }
      const above = st.listed.get(key);
      if (!above) { kept.push(entry); continue; }
      const places = f2Places(entry.row);
      if (places.length && places.every(p => above.has(p))) continue;
      const card = pageOnly(entry.row);
      kept.push({ tag: card && card.tag ? card.tag : entry.tag, row: entry.row });
    }
    entries = kept;
    build = (row) => (st.listed.has(f2BookKey(row)) ? pageOnly(row) : base(row));
  }
  const out = composeSourceList(entries, build).map(tag => fatwaAsShown(tag, deliveredSet, ctx.env));
  if (f2 && out.length) {
    const keys = new Set();
    for (const entry of entries) {
      const key = entry.row ? f2BookKey(entry.row) : null;
      if (key === null) continue;
      keys.add(key);
      if (!st.listed.has(key)) st.listed.set(key, new Set());
      for (const p of f2Places(entry.row)) st.listed.get(key).add(p);
    }
    st.last = keys;
    st.prose = false;
  }
  return out;
}
export function flushSectionSources(ctx, deliveredSet) {
  if (!ruleE1On(ctx?.env)) return '';
  const hold = SECTION_HOLD.get(deliveredSet);
  if (!hold || !hold.blocks.length) return '';
  return composedSources(hold.blocks.splice(0), ctx, deliveredSet).join('\n\n');
}

export function renderParagraph(checked, ctx, deliveredSet = new Set()) {
  if (!checked?.ok) throw new Error('researcher_unchecked_paragraph');
  const blocks = [];
  const fatwaBlocks = new Set();
  const pending = [];
  // ORDER CC7 (2026-12-09), cure F1: a verse card never stands inside a sentence, and a verse is shown once in an answer. MEASURED (D\PROGRESS-CC7.txt):
  // the writers put 73 of 112 verse marks mid-sentence and the card stood at the mark; every mark of a verse gave a card. A mark inside
  // its sentence now goes after that sentence's end; a verse already shown gets its reference (lib/verse-shown.js placeVerseMarks).
  let source = checked.text;
  if (ruleF1On(ctx.env)) {
    let shown = VERSES_SHOWN.get(deliveredSet);
    if (!shown) { shown = new Set(); VERSES_SHOWN.set(deliveredSet, shown); }
    const verseKeyOf = (n) => { const it = ctx.opened?.get(n); return it && it.kind === 'verse' && Number.isInteger(it.sura) && Number.isInteger(it.aya) && it.sura > 0 && it.aya > 0 ? it.sura + ':' + it.aya : ''; };
    source = placeVerseMarks(source, verseKeyOf, shown).text;
  }
  let text = source.replace(REF,(_mark,digits) => {
    const ref = Number(digits);
    const item = ctx.opened?.get(ref);
    if (!item) throw new Error('researcher_unopened_ref');
    if (item.kind === 'verse') {
      if (![item.sura,item.aya].every(n => Number.isInteger(n) && n > 0) || !item.text) throw new Error('researcher_verse_unavailable');
      return '<verse surah_num="' + item.sura + '" ayah="' + item.aya + '"></verse>';
    }
    if (!deliveredSet.has(ref) && !pending.includes(ref)) {
      const bookRow = item.kind === 'lib_book' ? {...item.row,kind:'lib_book',text:item.text} : null;
      const tag = item.kind === 'fatwa' ? fatwaWire(item,checked,ctx)
        : item.kind === 'lib_book' && ctx.cards?.buildBookTag ? pickBookCards([bookRow],1,ctx.cards.buildBookTag)[0]?.tag : '';
      if (!tag) throw new Error('researcher_source_card_unavailable');
      if (bookRow && ruleE2On(ctx.env)) { if (!BOOK_ROWS.has(deliveredSet)) BOOK_ROWS.set(deliveredSet, new Map()); BOOK_ROWS.get(deliveredSet).set(tag, bookRow); }
      blocks.push(tag);
      if (item.kind === 'fatwa') fatwaBlocks.add(tag);
      pending.push(ref);
    }
    return '';
  }).replace(/[ \t]+([.!؟،؛])/gu,'$1').replace(/[ \t]{2,}/gu,' ').trim();
  const j1 = researcherJ1On(ctx.env);
  const j5 = researcherJ5On(ctx.env);
  const k3 = researcherK3On(ctx.env);
  const clean = part => j1 ? cleanRenderedPunctuation(part, j5, k3) : j5 ? normalizeReaderMarks(part) : part;
  // The ordinary reader normalizer closes a quote at the next opening mark. Preserve the
  // balanced passage the checker verified in its source and normalize the surrounding prose.
  text = checked.hasNestedSource
    ? text.split(/(«[^«»]+«[^«»]+»[^«»]*»)/u).map((part, i) => i % 2 ? part : clean(part)).join('')
    : clean(text);
  for (const ref of pending) deliveredSet.add(ref);
  if (ruleE1On(ctx.env) && text) {
    let hold = SECTION_HOLD.get(deliveredSet);
    if (!hold) { hold = { blocks: [], bodies: 0 }; SECTION_HOLD.set(deliveredSet, hold); }
    if (checked.kind === 'heading') {
      // the section above is complete: its sources go out in front of this heading; a source the heading cites is the new section's
      // ORDER CC7, cure F2: a book the list above showed, in a section with no prose since that list, waits for the next list
      const carried = ruleF2On(ctx.env) ? [] : null;
      const above = composedSources(hold.blocks.splice(0), ctx, deliveredSet, carried);
      hold.blocks.push(...(carried || []), ...blocks);
      proseRead(deliveredSet, text, ctx.env);
      return [...above, text].filter(Boolean).join('\n\n');
    }
    const opening = hold.bodies === 0 ? blocks.filter(tag => fatwaBlocks.has(tag)) : [];
    hold.bodies += 1;
    proseRead(deliveredSet, text, ctx.env);
    if (ruleF2On(ctx.env)) f2State(deliveredSet).prose = true; // ORDER CC7, cure F2
    hold.blocks.push(...blocks.filter(tag => !opening.includes(tag)));
    return [text, ...opening.map(tag => fatwaAsShown(tag, deliveredSet, ctx.env))].filter(Boolean).join('\n\n');
  }
  proseRead(deliveredSet, text, ctx.env);
  if (text && ruleF2On(ctx.env)) f2State(deliveredSet).prose = true; // ORDER CC7, cure F2
  if (blocks.length) text = [text,...composedSources(blocks, ctx, deliveredSet)].filter(Boolean).join('\n\n');
  return text;
}

export function headingRank(raw) {
  const s = String(raw || '').trim();
  const m = /^(#{1,6})\s+/u.exec(s);
  if (m) return m[1].length;
  if (/^\*\*[^*\n]+\*\*[:：]?$/u.test(s)) return 4;
  return 5;
}

export function checkSectionHeading(raw, sectionRefs, ctx = {}) {
  const initial = checkParagraph(raw, ctx);
  if (initial.ok || !researcherG1On(ctx.env) || initial.kind !== 'heading' || initial.reason !== 'citation_required') return initial;
  const validRefs = unique((sectionRefs || []).filter(r => ctx.opened?.has(r)));
  if (!validRefs.length) return initial;
  const clean = String(raw || '').trim().replace(/^#{1,6}\s+/u, '').replace(/^\*\*|\*\*[:：]?$/gu, '').trim();
  if (!clean) return initial;
  const markers = validRefs.map(r => '[[' + r + ']]').join('');
  const backed = checkParagraph(clean + ' ' + markers, ctx);
  if (backed.ok) return { ok: true, reason: '', refs: [], text: String(raw || '').trim(), kind: 'heading' };
  return initial;
}

const ADV_ORDS = ['أولا', 'ثانيا', 'ثالثا', 'رابعا', 'خامسا', 'سادسا', 'سابعا', 'ثامنا', 'تاسعا', 'عاشرا'];
const ADV_ORDS_FOLD = ADV_ORDS.map(w => normalizeArabic(w));
const ADJ_M = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر'];
const ADJ_F = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة', 'الثامنة', 'التاسعة', 'العاشرة'];
const ADJ_M_FOLD = ADJ_M.map(w => normalizeArabic(w));
const ADJ_F_FOLD = ADJ_F.map(w => normalizeArabic(w));
const SERIES_NOUNS = new Set([
  'القول', 'الدليل', 'الوجه', 'الرأي', 'المذهب', 'الرواية', 'الحالة', 'الفرع',
  'المسألة', 'الأمر', 'الشرط', 'الركن', 'السبب', 'الصورة', 'الطريق', 'المقام', 'المرتبة',
].map(w => normalizeArabic(w)));

const ANAPHORIC_CONTRAST_RE = /^[وف]?(?:في\s+مقابل\s+(?:هذا|ذلك|تلك)\s+\S+|في\s+المقابل(?:\s+\S+){1,4}\s+(?:هذا|ذلك|تلك)\s+\S+|على\s+خلاف\s+(?:هذا|ذلك|تلك)\s+\S+|رد\s+\S+\s+(?:على\s+)?(?:هذا|ذلك|تلك)\s+\S+|أجاب\s+(?:عن\s+)?(?:هذا|ذلك|تلك)\s+\S+|ووجه\s+(?:دلالته|الدلالة\s+منه)(?=[\s:：]|$))/u;
const DANGLING_SECTION_OPEN_RE = /^(?:و(?:أوردت?|نصت?|ذكرت?|نقلت?|روت|روى|روي|أخرجت?|صرحت?|قررت?)|وقد\s+(?:نصت?|ذكرت?|أوردت?|نقلت?|صرحت?|قررت?)|ف(?:الكلام\s+إذن|الحاصل(?:\s+إذن)?|المراد\s+إذن|إذن))\s+/u;
const DANGLING_AFTER_CARD_RE = /^ف(?:الكلام\s+إذن|الحاصل\s+إذن|المراد\s+إذن|إذن)\b/u;
const VIEW_DEF_RE = /(?:^|[\s#*،؛:：])القول\s+(الأول|الثاني|الثالث|الرابع)(?=[\s*،؛:：]|$)/gu;
const VIEW_OWNER_PTR_RE = /(?:عند\s+أصحاب|لأصحاب|وفاقا\s+لأصحاب|خلافا\s+لأصحاب)\s+القول\s+(الأول|الثاني|الثالث|الرابع)(?![\p{L}\p{M}])/gu;

const VIEW_HEAD_START_RE = /^(?:#{1,6}\s+|\*\*)?(?:القول|المذهب|الرأي|الاتجاه)\s+(?:الأول|الثاني|الثالث|الرابع|الخامس|السادس)(?=[\s*،؛:：—–-]|$)/u;
const BARE_VIEW_LABEL_RE = /^(?:#{1,6}\s+|\*\*)?(?:القول|المذهب|الرأي|الاتجاه)\s+(?:الأول|الثاني|الثالث|الرابع|الخامس|السادس)(?:\s+في\s+المسألة)?\s*[:：—–-]\s*([^.!؟\n]{2,80})\.?$/u;
const VIEW_LABEL_HAS_OWNER_RE = /(?:ذهب|ذهبت|قال|قالت|يرى|ترى|عند|مذهب|قول\s+(?:جمهور|الجمهور|أبي|ابن|مالك|الشافعي|أحمد|الحنفية|المالكية|الشافعية|الحنابلة)|للحنفية|للمالكية|للشافعية|للحنابلة|روي\s+عن|نقل\s+عن)/u;
const VIEW_SUBHEAD_RE = /^(?:#{1,6}\s+|\*\*)?[وف]?(?:أدلة|أدلتهم|دليل|دليلهم|حجة|حجتهم|وجه\s+(?:الدلالة|الاستدلال)|مستند|تعليل)(?:\s+هذا\s+(?:القول|المذهب|الرأي))?[\s*:：—–-]*$/u;
const BOOK_TITLE_QUOTE_RE = /(?:كتابه|كتاب|رسالته|رسالة|بحثه|بحث|مؤلفه|مصنفه|عنوان|المسمى|بعنوان)\s*«[^«»]+»/gu;
const J2_RULING_CONTENT_RE = /(?:^|[\s،,؛:()])(?:[وفلب]?(?:يجب|وجب|واجب|وجوب|إيجاب|فرض|فريضة|ركن|شرط|يشترط|اشتراط|يصح|تصح|صحيح|صحة|باطل|تبطل|يبطل|بطلان|فاسد|فساد|يجوز|جائز|جواز|مباح|إباحة|حلال|يحرم|تحرم|حرام|محرم|تحريم|منع|يمنع|تمتنع|يكره|تكره|مكروه|كراهة|يسن|تسن|سنة|سنية|مستحب|استحباب|مندوب|ندب|مشروع|مشروعية|يلزم|تلزم|لزوم|لازم|ساقط|يسقط|سقوط|ثابت|يثبت|ثبوت|ينقض|ناقض|ينعقد|انعقاد|يفسد|يكفر|كفر|فسق|يفسق|يقتل|يحبس|يستتاب|يرد|ترد|يربط|تربط|تراعى|مراعاة|يضمن|ضمان|فدية|كفارة|قضاء|يقضي|طلاق|فسخ|حجة|حجية|نفي|عدم|يفرق|تفريق|تفصيل)|لا\s+(?:شيء|بأس|حرج|عبرة|اعتكاف|نكاح|نفقة|سكنى|زكاة|صلاة|وضوء|غسل|يمين|كفارة|خيار|ربا|ضمان|يجوز|يصح|تصح|يجب|يلزم|يكفر|ينقض|ينعقد))(?=[\s،,؛:.!؟?)]|$)/u;
const J2_PROP_CONTENT_RE = /(?:أن|أنه|أنها|أنهم|بأن|بأنه|بأنها|إلى\s+أن|إلى\s+أنه|على\s+أن|على\s+أنه)\s+\S+/u;
const J2_EVIDENCE_RE = /(?:استدل|استدلوا|دليل|أدلة|حجة|حجتهم|احتج|احتجوا|وجه\s+(?:الدلالة|الاستدلال)|لقوله|لقول\s+النبي|لحديث|بالحديث|بالآية|بعموم|بظاهر|لأن|لأنه|لأنها|لأنهم|قياسا|بالإجماع|بما\s+روى|بما\s+روي|بما\s+ثبت|بما\s+ورد|مستند|ومستند|عمدة|وعمدة|مأخذ|أصلهم|بنوا\s+ذلك\s+على|واحتج|وعلل|عللوا|تعليل|<verse\b)/u;
const J2_EVIDENCE_ABSENCE_RE = /(?:لم\s+(?:أقف|أجد|أعثر|أظفر|يرد|يذكر|تذكر|ينقل|تنقل)|دون\s+ذكر\s+دليل|بلا\s+ذكر\s+دليل)/u;

function isBareViewLabelBody(p) {
  if (!p || p.kind !== 'body') return false;
  if (/<verse\b/u.test(p.text) || /«[^«»]+»/u.test(p.text)) return false;
  const plain = deaccent(stripped(p.text)).trim();
  if (plain.split(/\s+/u).filter(Boolean).length > 14) return false;
  if (!BARE_VIEW_LABEL_RE.test(plain)) return false;
  return !VIEW_LABEL_HAS_OWNER_RE.test(plain);
}

function isAnnouncedViewHeader(item) {
  if (!item?.p) return false;
  const plain = deaccent(stripped(item.p.text)).trim();
  if (item.p.kind === 'heading') return VIEW_HEAD_START_RE.test(plain);
  return isBareViewLabelBody(item.p);
}

function viewSectionHasRulingContent(headText, bodyTexts, opened = null, bodyParts = []) {
  if (!bodyTexts.length) return false;
  const headPlain = deaccent(stripped(headText)).replace(BOOK_TITLE_QUOTE_RE, ' ');
  const bodyPlain = deaccent(bodyTexts.map(t => stripped(t)).join(' ')).replace(BOOK_TITLE_QUOTE_RE, ' ');
  const hasVerseRef = bodyParts.some(p => (p.refs || []).some(r => opened?.get(r)?.kind === 'verse'));
  const hasJuristQuote = /«[^«»]{12,}»/u.test(bodyPlain);
  return hasVerseRef || hasJuristQuote || J2_RULING_CONTENT_RE.test(headPlain + ' ' + bodyPlain) || J2_PROP_CONTENT_RE.test(bodyPlain);
}

function viewSectionHasEvidenceOrAbsence(bodyTexts, opened = null, bodyParts = []) {
  if (!bodyTexts.length) return false;
  const hasVerseRef = bodyParts.some(p => (p.refs || []).some(r => opened?.get(r)?.kind === 'verse'));
  if (hasVerseRef) return true;
  const rawJoined = bodyTexts.join(' ');
  const bodyPlain = deaccent(bodyTexts.map(t => stripped(t)).join(' ')).replace(BOOK_TITLE_QUOTE_RE, ' ');
  return J2_EVIDENCE_RE.test(bodyPlain) || J2_EVIDENCE_RE.test(rawJoined) || J2_EVIDENCE_ABSENCE_RE.test(bodyPlain);
}

function stripDanglingLeadConnector(rawText) {
  const s = String(rawText || '').trim();
  const bare = deaccent(s);
  if (/^وقد\s+(?:نصت?|ذكرت?|أوردت?|نقلت?|صرحت?|قررت?)\s+/u.test(bare)) {
    return s.replace(/^و[\u064b-\u065f\u0670]*ق[\u064b-\u065f\u0670]*د[\u064b-\u065f\u0670]*\s+/u, '');
  }
  if (/^و(?:أوردت?|نصت?|ذكرت?|نقلت?|روت|روى|روي|أخرجت?|صرحت?|قررت?)\s+/u.test(bare)) {
    return s.replace(/^و[\u064b-\u065f\u0670]*/u, '');
  }
  if (/^ف(?:الكلام|الحاصل|المراد)\s+إذن\s+/u.test(bare)) {
    return s.replace(/^ف[\u064b-\u065f\u0670]*((?:الكلام|الحاصل|المراد)[^\s]*)\s+إ[\u064b-\u065f\u0670]*ذ[\u064b-\u065f\u0670]*ن[\u064b-\u065f\u0670]*\s+/u, '$1 ');
  }
  if (/^فالحاصل\s+أن\s+/u.test(bare)) {
    return s.replace(/^ف[\u064b-\u065f\u0670]*/u, '');
  }
  return s;
}

const wordKeyOf = w => String(w || '').replace(/^[وف]?(?:ال)?/u, '');
function wordSetOf(text) {
  const words = normalizeArabic(stripped(String(text || ''))).replace(/[^\p{L}\p{N}]+/gu, ' ').split(' ').filter(Boolean);
  return new Set(words.map(wordKeyOf).filter(k => k.length >= 4));
}

function parseSeriesMarker(rawText, isHeading, j2 = false) {
  const text = String(rawText || '').trim();
  let prefix = '', suffixWrap = '', inner = text;
  const hashMatch = /^(#{1,6}\s+)(.*)$/u.exec(text);
  if (hashMatch) {
    prefix = hashMatch[1];
    inner = hashMatch[2];
  } else if (isHeading && /^\*\*([^*]+)\*\*([:：]?)$/u.test(text)) {
    const bm = /^\*\*([^*]+)\*\*([:：]?)$/u.exec(text);
    prefix = '**';
    suffixWrap = '**' + bm[2];
    inner = bm[1];
  } else if (!isHeading && /^\*\*([^*]{2,45})\*\*\s*(.*)$/su.exec(text)) {
    const bm = /^\*\*([^*]{2,45})\*\*\s*(.*)$/su.exec(text);
    const headClean = deaccent(bm[1]).replace(/[:：—–-]+$/u, '').trim();
    const headParts = headClean.split(/\s+/u).filter(Boolean);
    if (headParts.length === 1) {
      const f0 = normalizeArabic(headParts[0]);
      if (ADV_ORDS_FOLD.includes(f0)) {
        const tanween = /\u064b/u.test(bm[1]) ? '\u064b' : '';
        const trailPunc = (/([:：—–-]+)\s*$/u.exec(bm[1]) || ['', ':'])[1];
        return {
          seriesKey: 'adv',
          rebuild: (idx, total) => total === 1
            ? bm[2].trim()
            : `**${ADV_ORDS[idx] || headParts[0]}${tanween}${trailPunc}**` + (bm[2] ? ' ' + bm[2] : ''),
        };
      }
      const mi = ADJ_M_FOLD.indexOf(f0), fi = ADJ_F_FOLD.indexOf(f0);
      if (mi >= 0 || fi >= 0) {
        const fem = mi < 0;
        const trailPunc = (/([:：—–-]+)\s*$/u.exec(bm[1]) || ['', ':'])[1];
        return {
          seriesKey: 'bare_adj',
          rebuild: (idx, total) => total === 1
            ? bm[2].trim()
            : `**${(fem ? ADJ_F : ADJ_M)[idx] || headParts[0]}${trailPunc}**` + (bm[2] ? ' ' + bm[2] : ''),
        };
      }
    } else if (headParts.length === 2 && SERIES_NOUNS.has(normalizeArabic(headParts[0]))) {
      const f1 = normalizeArabic(headParts[1]);
      const mi = ADJ_M_FOLD.indexOf(f1), fi = ADJ_F_FOLD.indexOf(f1);
      if (mi >= 0 || fi >= 0) {
        const fem = mi < 0;
        const nounRaw = bm[1].trim().split(/\s+/u)[0];
        const trailPunc = (/([:：—–-]+)\s*$/u.exec(bm[1]) || ['', ':'])[1];
        return {
          seriesKey: 'noun:' + normalizeArabic(headParts[0]),
          rebuild: (idx, total) => total === 1
            ? `**${nounRaw}${trailPunc}**` + (bm[2] ? ' ' + bm[2] : '')
            : `**${nounRaw} ${(fem ? ADJ_F : ADJ_M)[idx] || headParts[1]}${trailPunc}**` + (bm[2] ? ' ' + bm[2] : ''),
        };
      }
    }
  }

  // Unwrapped or # / heading-wrapped inner text
  const advMatch = /^([\u0600-\u06ff]+)(?:([ \t]*[:：—–-][ \t]*)(.*))?$/su.exec(inner);
  if (advMatch) {
    const w0 = normalizeArabic(deaccent(advMatch[1]));
    if (ADV_ORDS_FOLD.includes(w0) && (advMatch[2] || isHeading)) {
      const tanween = /\u064b/u.test(advMatch[1]) ? '\u064b' : '';
      const sep = advMatch[2] || '';
      const rest = (advMatch[3] || '').trim();
      return {
        seriesKey: 'adv',
        rebuild: (idx, total) => {
          if (total === 1) return rest ? prefix + rest + suffixWrap : '';
          return prefix + (ADV_ORDS[idx] || advMatch[1]) + tanween + (rest ? sep + rest : '') + suffixWrap;
        },
      };
    }
  }

  const nounRe = j2
    ? /^([\u0600-\u06ff]+)([ \t]+)([\u0600-\u06ff]+)(?:[ \t]+في[ \t]+المسألة)?(?:([ \t]*[:：—–-][ \t]*)(.*))?$/su
    : /^([\u0600-\u06ff]+)([ \t]+)([\u0600-\u06ff]+)(?:([ \t]*[:：—–-][ \t]*)(.*))?$/su;
  const nounMatch = nounRe.exec(inner);
  if (nounMatch && SERIES_NOUNS.has(normalizeArabic(deaccent(nounMatch[1])))) {
    const fAdj = normalizeArabic(deaccent(nounMatch[3]));
    const mi = ADJ_M_FOLD.indexOf(fAdj), fi = ADJ_F_FOLD.indexOf(fAdj);
    if ((mi >= 0 || fi >= 0) && (nounMatch[4] || isHeading)) {
      const fem = mi < 0;
      const sep = nounMatch[4] || '';
      const rest = (nounMatch[5] || '').trim();
      return {
        seriesKey: 'noun:' + normalizeArabic(deaccent(nounMatch[1])),
        rebuild: (idx, total) => {
          if (total === 1) {
            if (isHeading) return rest ? prefix + rest + suffixWrap : '';
            return rest ? prefix + nounMatch[1] + sep + rest + suffixWrap : '';
          }
          const adjWord = (fem ? ADJ_F : ADJ_M)[idx] || nounMatch[3];
          return prefix + nounMatch[1] + nounMatch[2] + adjWord + (rest ? sep + rest : '') + suffixWrap;
        },
      };
    }
  }

  if (!isHeading) {
    const bareMatch = /^([\u0600-\u06ff]+)([ \t]*[:：—–-][ \t]+)(\S[\s\S]*)$/u.exec(text);
    if (bareMatch) {
      const fAdj = normalizeArabic(deaccent(bareMatch[1]));
      const mi = ADJ_M_FOLD.indexOf(fAdj), fi = ADJ_F_FOLD.indexOf(fAdj);
      if (mi >= 0 || fi >= 0) {
        const fem = mi < 0;
        return {
          seriesKey: 'bare_adj',
          rebuild: (idx, total) => total === 1
            ? bareMatch[3].trim()
            : ((fem ? ADJ_F : ADJ_M)[idx] || bareMatch[1]) + bareMatch[2] + bareMatch[3],
        };
      }
    }
    const numMatch = /^([0-9]+|[\u0660-\u0669]+)(\s*[.)\-]\s+)(\S[\s\S]*)$/u.exec(text);
    if (numMatch) {
      const eastern = /[\u0660-\u0669]/u.test(numMatch[1]);
      const fmtNum = n => eastern ? String(n).replace(/[0-9]/g, d => String.fromCharCode(0x0660 + Number(d))) : String(n);
      return {
        seriesKey: 'num_list',
        rebuild: (idx, total) => total === 1 ? numMatch[3].trim() : fmtNum(idx + 1) + numMatch[2] + numMatch[3],
      };
    }
  }
  return null;
}

function pruneEmptyHeadings(items) {
  let list = [...items];
  let changed = true;
  while (changed) {
    changed = false;
    const next = [];
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      if (it.p.kind !== 'heading') {
        next.push(it);
        continue;
      }
      const r = headingRank(it.p.text);
      let hasBody = false;
      for (let j = i + 1; j < list.length; j++) {
        const later = list[j];
        if (later.p.kind === 'offer' || later.p.kind === 'referral') continue;
        if (later.p.kind === 'heading' && headingRank(later.p.text) <= r) break;
        if (later.p.kind === 'body') { hasBody = true; break; }
      }
      if (hasBody) next.push(it);
      else changed = true;
    }
    list = next;
  }
  return list;
}

// -- ORDER CC7 (2026-12-09), cure F3 (BRAIND2_F3): AN OPENING THAT LEANS ON WHAT THE READER DOES NOT SEE --
// MEASURED (D\PROGRESS-CC7.txt, "CC7-F3 cause"): no check read a paragraph's opening against what stands above it. The 11 openings that
// continue something absent on the 29 replays (REPORT-CC6 section 7, D2) all stand first in their section among the paragraphs shown
// (5 in the writer's draft right under a heading, 4 after the section's first paragraph was omitted, 2 written by a repair or the seam);
// in answer 6 a paragraph opened on "before that" with nothing before it, and a heading naming the cause of the dispute stood over a
// paragraph that states none. The readings below say only WHEN the writer is asked again (one repair, lib/researcher/turn.js): whether
// the opening leans on something the reader does not see, and how to say it on its own, is the writer's to judge, reading the paragraph
// under its heading; a paragraph the repair does not improve stays as it was. The signals are grammar, not subject words: the
// conjunction joined to the first word (CC6 E8's own test), a complementizer or a bare personal pronoun as the first word, a
// demonstrative standing alone (before no definite noun) or a back-pointer (pointsBackAtWords) in the first clause.
const F3_COMP = new Set(['\u0623\u0646', '\u0623\u0646\u0647', '\u0623\u0646\u0647\u0627', '\u0623\u0646\u0647\u0645', '\u0625\u0646', '\u0625\u0646\u0647', '\u0625\u0646\u0647\u0627', '\u0625\u0646\u0647\u0645', '\u0644\u0623\u0646', '\u0644\u0623\u0646\u0647', '\u0644\u0623\u0646\u0647\u0627', '\u0644\u0623\u0646\u0647\u0645'].map((w) => normalizeArabic(w)));
const F3_PRON = new Set(['\u0647\u0648', '\u0647\u064a', '\u0647\u0645', '\u0647\u0645\u0627', '\u0647\u0646'].map((w) => normalizeArabic(w)));
const F3_DEM = new Set(['\u0647\u0630\u0627', '\u0647\u0630\u0647', '\u0630\u0644\u0643', '\u062a\u0644\u0643', '\u0647\u0624\u0644\u0627\u0621', '\u0623\u0648\u0644\u0626\u0643', '\u0630\u0627\u0643'].map((w) => normalizeArabic(w)));
const F3_AL = normalizeArabic('\u0627\u0644');
const F3_LEAD = /^[\s#*>\-\u2013\u2014\d.)(\u00ab\u00bb"\u201c\u201d]+/u;
const f3Words = (s) => normalizeArabic(String(s || '').replace(/\[\[\d+\]\]/gu, ' ').replace(/<[^>]+>/gu, ' ').replace(F3_LEAD, '')).replace(/[^\p{L}\p{N}\s]+/gu, ' ').split(/\s+/u).filter(Boolean);
const f3FirstClause = (s) => String(s || '').replace(/\[\[\d+\]\]/gu, ' ').replace(/<[^>]+>/gu, ' ').replace(F3_LEAD, '').split(/[.!?\u061f:\n,;\u060c\u061b]/u)[0] || '';
export const F3_REASONS = new Set(['opens_on_absent', 'heading_not_held']);
/** The signals by which a paragraph's opening may lean on something above it (none: it stands on its own by these readings). */
export function f3OpeningLeans(text) {
  const sig = [];
  if (e8OpensWithConnective(text)) sig.push('conj');
  const w = f3Words(text);
  if (w[0] && F3_COMP.has(w[0])) sig.push('comp');
  if (w[0] && F3_PRON.has(w[0])) sig.push('pron');
  const clause = f3FirstClause(text);
  const fc = f3Words(clause);
  for (let i = 0; i < fc.length; i++) {
    const bare = fc[i].replace(/^[\u0648\u0641\u0628\u0644\u0643]/u, '');
    if ((F3_DEM.has(fc[i]) || F3_DEM.has(bare)) && !String(fc[i + 1] || '').startsWith(F3_AL)) { sig.push('ptr'); break; }
  }
  if (!sig.includes('ptr') && pointsBackAtWords(clause)) sig.push('ptr');
  return sig;
}
/** A heading that names the cause of the dispute (E9's reading) over a first paragraph that states no cause and is not E9's absence sentence. */
export function f3CauseHeadingUnheld(heading, body) {
  const h = String(heading || '').replace(/^[\s#*]+/u, '');
  return e9StatesCause(h) && !e9StatesCause(body) && !e9CauseAbsenceOnly(body);
}

export function connectCheckedParagraphs(slotRecords, { dropDangling = false, streaming = false, j1 = false, j2 = false, j5 = false, k1 = false, f3 = false, mode = '', opened = null, question = '', reading = null, proofs = [], emittedSlots = null } = {}) {
  // 1. Hold section body if a section heading (rank <= 4) was omitted, so its content never prints under a rival heading.
  const activeRecords = slotRecords.map(r => ({ ...r, parts: r.parts ? r.parts.map(p => ({ ...p })) : [] }));
  let omittedHeadingRank = 0;
  for (const rec of activeRecords) {
    if (rec.omitted) {
      if (rec.omittedKind === 'heading') {
        const r = headingRank(rec.raw);
        if (r <= 4 && (omittedHeadingRank === 0 || r < omittedHeadingRank)) omittedHeadingRank = r;
      }
      continue;
    }
    const keptParts = [];
    for (const p of rec.parts) {
      if (p.kind === 'offer' || p.kind === 'referral') { keptParts.push(p); continue; }
      if (p.kind === 'heading') {
        const r = headingRank(p.text);
        if (omittedHeadingRank > 0 && r <= omittedHeadingRank) omittedHeadingRank = 0;
        if (omittedHeadingRank > 0) continue;
        keptParts.push(p);
      } else if (omittedHeadingRank > 0) {
        rec.sectionOmitted = true;
      } else {
        keptParts.push(p);
      }
    }
    rec.parts = keptParts;
    if (!rec.parts.length && rec.sectionOmitted) rec.omitted = true;
  }

  // 2. Flatten surviving items and prune empty headings
  let flat = [];
  for (const rec of activeRecords) {
    if (rec.omitted) continue;
    for (const p of rec.parts) flat.push({ slotIndex: rec.slotIndex, p });
  }
  flat = pruneEmptyHeadings(flat);

  // 3. Detect back-pointers / immediate anaphoric contrast pointing at omitted body paragraphs, and J1 dangling openings / unshown pointers
  const danglingSlotIndices = [];
  const danglingReasons = new Map();
  const hardDropSlots = new Set();
  const omittedBodyBySlot = new Map();
  for (const rec of activeRecords) {
    if (rec.omitted && rec.omittedKind !== 'heading' && rec.omittedKind !== 'offer' && rec.raw) {
      omittedBodyBySlot.set(rec.slotIndex, wordSetOf(rec.raw));
    }
  }
  const f3Found = new Map(); // ORDER CC7, cure F3: the openings to ask again, given after every other rule's reasons (step 3d)
  const f3Also = new Map(); // ORDER CC7, cure F3: the paragraphs another rule asks for, whose repair is told of the opening too
  if (omittedBodyBySlot.size > 0 || j1 || f3) {
    const f3Records = f3 ? new Map(activeRecords.map(r => [r.slotIndex, r])) : null; // ORDER CC7, cure F3
    let releasedFolded = '';
    const survivingBodySlots = new Set(flat.filter(x => x.p.kind === 'body').map(x => x.slotIndex));
    const announcedViews = new Set();
    const seenCardRefs = new Set();
    let lastKeptItem = null;
    for (let idx = 0; idx < flat.length; idx++) {
      const item = flat[idx];
      if (item.p.kind !== 'body') {
        if (item.p.kind === 'heading') {
          const hPlain = deaccent(stripped(item.p.text));
          releasedFolded += ' ' + normalizeArabic(hPlain);
          if (j1) for (const m of hPlain.matchAll(VIEW_DEF_RE)) announcedViews.add(normalizeArabic(m[1]));
          lastKeptItem = item;
        }
        continue;
      }
      const plain = stripped(item.p.text).trim();
      const plainDeacc = deaccent(plain);
      const priorOmittedSets = [...omittedBodyBySlot.entries()]
        .filter(([sIdx]) => sIdx < item.slotIndex)
        .map(([, set]) => set);
      let reason = '';
      let hardDrop = false;
      if (priorOmittedSets.length > 0) {
        if (pointsBackAtWords(plain) && orphanWords(plain, priorOmittedSets, releasedFolded).length > 0) {
          reason = 'dangling_reference';
          hardDrop = true;
        } else {
          const prevSlot = item.slotIndex - 1;
          const prevImmediateOmitted = omittedBodyBySlot.has(prevSlot) && !survivingBodySlots.has(prevSlot);
          if (prevImmediateOmitted && ANAPHORIC_CONTRAST_RE.test(plainDeacc)) {
            reason = 'dangling_reference';
            hardDrop = true;
          }
        }
      }
      if (!reason && j1) {
        const ptrMatches = [...plainDeacc.matchAll(VIEW_OWNER_PTR_RE)];
        if (ptrMatches.some(m => !announcedViews.has(normalizeArabic(m[1])))) {
          reason = 'unshown_pointer';
          hardDrop = true;
        } else {
          const firstInSection = !lastKeptItem || lastKeptItem.p.kind === 'heading';
          const afterBlockCard = !!(lastKeptItem && lastKeptItem.p.kind === 'body' && lastKeptItem.prevEmittedBlockCard);
          if ((firstInSection && DANGLING_SECTION_OPEN_RE.test(plainDeacc))
            || (afterBlockCard && DANGLING_AFTER_CARD_RE.test(plainDeacc))) {
            reason = 'dangling_opening';
            hardDrop = false;
          }
        }
      }
      // ORDER CC7, cure F3: a paragraph that opens its section among those shown (first of the answer, or first under a heading) is asked
      // again once when its opening leans on something above it, or when it stands first under a heading naming the cause of the dispute
      // and states none. While a seam is still due for it (it was rewritten by a repair) or for the omitted paragraph right before it, it
      // waits: the seam joins it first (and CC6 E11 may release it before that seam; a paragraph already shown is not asked). What is
      // found here is given in step 3d, after the view and the asked-school checks: F3 never takes the one repair another rule asks for.
      if (!reason && f3) {
        const firstInSection = !lastKeptItem || lastKeptItem.p.kind === 'heading';
        const prevRec = f3Records.get(item.slotIndex - 1);
        const ownRec = f3Records.get(item.slotIndex);
        const seamPending = !!(ownRec && ownRec.seamPending) || !!(prevRec && prevRec.omitted && prevRec.omittedKind !== 'heading' && prevRec.omittedKind !== 'offer' && prevRec.seamPending);
        if (firstInSection && !seamPending) {
          if (lastKeptItem && f3CauseHeadingUnheld(lastKeptItem.p.text, plain)) f3Found.set(item.slotIndex, 'heading_not_held');
          else if (f3OpeningLeans(plain).length) f3Found.set(item.slotIndex, 'opens_on_absent');
        }
      }
      if (reason) {
        if (!danglingSlotIndices.includes(item.slotIndex)) danglingSlotIndices.push(item.slotIndex);
        if (!danglingReasons.has(item.slotIndex)) danglingReasons.set(item.slotIndex, reason);
        if (hardDrop) {
          hardDropSlots.add(item.slotIndex);
          if (dropDangling) {
            omittedBodyBySlot.set(item.slotIndex, wordSetOf(item.p.text));
            continue;
          }
        } else if (dropDangling) {
          item.p = { ...item.p, text: stripDanglingLeadConnector(item.p.text) };
        }
      }
      if (j1) {
        let emitsCard = false;
        for (const r of (item.p.refs || [])) {
          const kind = opened?.get(r)?.kind;
          if (kind !== 'verse' && !seenCardRefs.has(r)) {
            seenCardRefs.add(r);
            emitsCard = true;
          }
        }
        item.prevEmittedBlockCard = emitsCard;
        for (const m of plainDeacc.matchAll(VIEW_DEF_RE)) {
          if (!VIEW_OWNER_PTR_RE.test(plainDeacc.slice(Math.max(0, m.index - 20), m.index + m[0].length))) {
            announcedViews.add(normalizeArabic(m[1]));
          }
          VIEW_OWNER_PTR_RE.lastIndex = 0;
        }
      }
      lastKeptItem = item;
      releasedFolded += ' ' + normalizeArabic(stripped(item.p.text));
    }
    if (dropDangling && hardDropSlots.size > 0) {
      flat = flat.filter(item => !(item.p.kind === 'body' && hardDropSlots.has(item.slotIndex)));
      flat = pruneEmptyHeadings(flat);
    }
  }

  // 3b. ORDER GEMINI R4, rule J2: An announced view is delivered (never an empty label; scholar views carry evidence or plain absence).
  const j2DroppedSlots = new Set();
  if (j2 && flat.length > 0) {
    const j2DropItems = new Set();
    for (let i = 0; i < flat.length; i++) {
      const headItem = flat[i];
      if (!isAnnouncedViewHeader(headItem)) continue;
      const headRank = headItem.p.kind === 'heading' ? headingRank(headItem.p.text) : 5;
      const secBodyItems = [];
      let closed = !streaming;
      for (let j = i + 1; j < flat.length; j++) {
        const cur = flat[j];
        if (cur.p.kind === 'offer' || cur.p.kind === 'referral') { closed = true; break; }
        if (isAnnouncedViewHeader(cur)) { closed = true; break; }
        if (cur.p.kind === 'heading') {
          const curPlain = deaccent(stripped(cur.p.text)).trim();
          if (!VIEW_SUBHEAD_RE.test(curPlain) && headingRank(cur.p.text) <= headRank) {
            closed = true;
            break;
          }
          continue;
        }
        if (cur.p.kind === 'body') secBodyItems.push(cur);
      }
      const bodyTexts = secBodyItems.map(x => x.p.text);
      const bodyParts = secBodyItems.map(x => x.p);
      const hasContent = viewSectionHasRulingContent(headItem.p.text, bodyTexts, opened, bodyParts);
      const hasEvidence = mode !== 'scholar' || viewSectionHasEvidenceOrAbsence(bodyTexts, opened, bodyParts);
      if (!closed) {
        if (!hasContent || !hasEvidence) headItem.holdForSeries = true;
        continue;
      }
      if (!hasContent) {
        const targetSlot = secBodyItems.length > 0 ? secBodyItems[0].slotIndex : headItem.slotIndex;
        if (!danglingSlotIndices.includes(targetSlot)) danglingSlotIndices.push(targetSlot);
        if (!danglingReasons.has(targetSlot)) danglingReasons.set(targetSlot, 'empty_announced_view');
        if (dropDangling) {
          j2DropItems.add(headItem);
          j2DroppedSlots.add(headItem.slotIndex);
          for (const bi of secBodyItems) {
            j2DropItems.add(bi);
            j2DroppedSlots.add(bi.slotIndex);
          }
        }
      } else if (!hasEvidence && secBodyItems.length > 0) {
        const targetSlot = secBodyItems[secBodyItems.length - 1].slotIndex;
        if (!danglingSlotIndices.includes(targetSlot)) danglingSlotIndices.push(targetSlot);
        if (!danglingReasons.has(targetSlot)) danglingReasons.set(targetSlot, 'view_missing_evidence');
      }
    }
    if (dropDangling && j2DropItems.size > 0) {
      flat = flat.filter(item => !j2DropItems.has(item));
      flat = pruneEmptyHeadings(flat);
    }
  }

  // 3c. ORDER GEMINI R4, rule J5: Q10 upfront clear hadith grade+grader, and Q15 explicit naming of asked schools.
  if (j5 && flat.length > 0 && !dropDangling) {
    const qText = String(reading?.own || question || '').trim();
    const isUnemitted = sIdx => !(emittedSlots instanceof Set && emittedSlots.has(sIdx));
    if (qText && asksGradeWord(qText) && Boolean(askedHadithOf(qText))) {
      const firstBody = flat.find(it => it.p.kind === 'body');
      if (firstBody && isUnemitted(firstBody.slotIndex) && !danglingReasons.has(firstBody.slotIndex)) {
        const fbStripped = stripped(firstBody.p.text);
        const fbPlain = deaccent(fbStripped);
        const fbSahihayn = collectionsNamed(fbStripped).some(c => c === normalizeArabic('البخاري') || c === normalizeArabic('مسلم'));
        const fbHasGrade = fbSahihayn || graderNamed(fbStripped) || ABSENCE_CUE_RE.test(fbPlain);
        if (!fbHasGrade) {
          const evidenceHasGrade = (Array.isArray(proofs) && proofs.some(pr => pr && (pr.grade || /البخاري|مسلم|متفق/u.test(String(pr.collector || pr.parenthetical || '')))))
            || (opened instanceof Map && [...opened.values()].some(it => it.kind !== 'verse' && (graderNamed(it.text) || carriesGradeClaim(it.text))))
            || flat.some(it => it !== firstBody && it.p.kind === 'body' && graderNamed(stripped(it.p.text)));
          if (evidenceHasGrade) {
            if (!danglingSlotIndices.includes(firstBody.slotIndex)) danglingSlotIndices.push(firstBody.slotIndex);
            danglingReasons.set(firstBody.slotIndex, 'grade_lead_required');
          }
        }
      }
    }
    const askedSchools = qText ? madhhabsAsked(qText) : [];
    if (askedSchools.length > 0) {
      let flaggedSchoolSlot = false;
      const allParsedBodyPlain = k1
        ? deaccent(flat.filter(it => it.p.kind === 'body').map(it => stripped(it.p.text)).join('\n\n'))
        : '';
      const allParsedSchools = k1 ? schoolsMentionedIn(allParsedBodyPlain) : null;
      if (askedSchools.length === 4 && !(k1 && askedSchools.every(s => allParsedSchools.has(s)))) {
        for (const it of flat) {
          if (it.p.kind !== 'body' || !isUnemitted(it.slotIndex)) continue;
          const pPlain = deaccent(stripped(it.p.text));
          if (FOUR_SCHOOLS_COLLECTIVE_RE.test(pPlain) && !askedSchools.every(s => schoolsMentionedIn(pPlain).has(s))) {
            if (k1 && FOUR_SCHOOLS_QUESTION_FRAMING_RE.test(pPlain)) continue;
            if (!danglingSlotIndices.includes(it.slotIndex)) danglingSlotIndices.push(it.slotIndex);
            if (!danglingReasons.has(it.slotIndex)) danglingReasons.set(it.slotIndex, 'asked_school_unnamed');
            flaggedSchoolSlot = true;
            break;
          }
        }
      }
      if (!flaggedSchoolSlot && !streaming) {
        const allBodyPlain = deaccent(flat.filter(it => it.p.kind === 'body').map(it => stripped(it.p.text)).join('\n\n'));
        const mentionedAll = schoolsMentionedIn(allBodyPlain);
        const missingAsked = askedSchools.filter(k => {
          if (mentionedAll.has(k)) return false;
          const meta = MADHHAB_BOOKS_PRIMARY.find(m => m.key === k);
          return !(meta && new RegExp('لم\\s+أقف[^.؟!\\n]{0,80}' + meta.label, 'u').test(allBodyPlain));
        });
        if (missingAsked.length > 0 && opened instanceof Map) {
          const openedCoversMissing = [...opened.values()].some(it => {
            if (it.kind !== 'lib_book') return false;
            const rowSc = schoolOfRow(it.row);
            if (rowSc && missingAsked.includes(rowSc)) return true;
            const dt = deaccent(String(it.text || ''));
            return FOUR_SCHOOLS_COLLECTIVE_RE.test(dt) || missingAsked.some(k => schoolsMentionedIn(dt).has(k));
          });
          if (openedCoversMissing) {
            const candidates = flat.filter(it => it.p.kind === 'body' && isUnemitted(it.slotIndex));
            const target = candidates.find(it => /(?:الأئمة|المذاهب|الفقهاء|الجمهور|اتفق)/u.test(deaccent(stripped(it.p.text))))
              || candidates[candidates.length - 1];
            if (target && !danglingReasons.has(target.slotIndex)) {
              if (!danglingSlotIndices.includes(target.slotIndex)) danglingSlotIndices.push(target.slotIndex);
              danglingReasons.set(target.slotIndex, 'asked_school_unnamed');
            }
          }
        }
      }
    }
  }

  // 4. Renumber surviving ordinal / kind-ordinal / numeric series per parent scope and strip lone single-member ordinals
  const headingStack = []; // [{ rank, id }]
  let nextScopeId = 1;
  const groups = new Map(); // groupKey -> { parentId, entries: [{ item, marker }] }
  for (const item of flat) {
    const p = item.p;
    if (p.kind === 'offer' || p.kind === 'referral') continue;
    const isH = p.kind === 'heading';
    let parentId = 0;
    if (isH) {
      const r = headingRank(p.text);
      while (headingStack.length && headingStack[headingStack.length - 1].rank >= r) headingStack.pop();
      parentId = headingStack.length ? headingStack[headingStack.length - 1].id : 0;
      const marker = parseSeriesMarker(p.text, true, j2);
      if (marker) {
        const gKey = `h:${parentId}:${r}:${marker.seriesKey}`;
        if (!groups.has(gKey)) groups.set(gKey, { parentId, entries: [] });
        groups.get(gKey).entries.push({ item, marker });
      }
      headingStack.push({ rank: r, id: nextScopeId++ });
    } else if (p.kind === 'body') {
      parentId = headingStack.length ? headingStack[headingStack.length - 1].id : 0;
      const marker = parseSeriesMarker(p.text, false, j2);
      if (marker) {
        const gKey = `b:${parentId}:${marker.seriesKey}`;
        if (!groups.has(gKey)) groups.set(gKey, { parentId, entries: [] });
        groups.get(gKey).entries.push({ item, marker });
      }
    }
  }

  const openScopeIds = new Set([0, ...headingStack.map(h => h.id)]);
  for (const { parentId, entries } of groups.values()) {
    const total = entries.length;
    if (streaming && total === 1 && openScopeIds.has(parentId)) {
      entries[0].item.holdForSeries = true;
      continue;
    }
    for (let idx = 0; idx < total; idx++) {
      const { item, marker } = entries[idx];
      item.p = { ...item.p, text: marker.rebuild(idx, total) };
    }
  }

  flat = flat.filter(item => Boolean(String(item.p.text || '').trim()));
  flat = pruneEmptyHeadings(flat);

  let safePrefixCount = flat.length;
  if (streaming) {
    for (let k = 0; k < flat.length; k++) {
      const it = flat[k];
      if (it.holdForSeries || it.p.kind === 'offer' || it.p.kind === 'referral') {
        safePrefixCount = k;
        break;
      }
    }
    while (safePrefixCount > 0 && flat[safePrefixCount - 1].p.kind === 'heading') {
      safePrefixCount--;
    }
  }

  // 3d. ORDER CC7, cure F3: an opening is asked again only where no other rule asks for the paragraph, only in the pass that decides the
  // asks (the pass that drops leaves an F3 paragraph as it is: what the writer did not repair stays as it was), and only once the
  // paragraph would be released now: a rule still deciding (J2 holds a view whose section is not closed) holds it out of the prefix, so
  // F3 never takes the one repair that rule asks for. Where another rule asks (J1's own opening reason aside, which is the same
  // matter), its one repair is told of the opening as well (`f3Also`).
  if (!dropDangling && f3Found.size) {
    for (const [slot, why] of f3Found) {
      if (danglingReasons.has(slot)) { if (danglingReasons.get(slot) !== 'dangling_opening') f3Also.set(slot, why); continue; }
      const at = flat.findIndex((x) => x.slotIndex === slot && x.p.kind === 'body');
      if (at < 0 || (streaming && at >= safePrefixCount)) continue;
      danglingSlotIndices.push(slot);
      danglingReasons.set(slot, why);
    }
  }

  const survivingSlotSet = new Set(flat.map(x => x.slotIndex));
  const droppedSlotIndices = [...j2DroppedSlots].filter(s => !survivingSlotSet.has(s));

  return {
    paragraphs: flat.map(x => x.p),
    slotIndices: flat.map(x => x.slotIndex),
    danglingSlotIndices,
    danglingReasons,
    droppedSlotIndices,
    safePrefixCount,
    ...(f3 ? { f3Also } : {}), // ORDER CC7, cure F3
  };
}

const DISPUTE_FRAMING_RE = /(?:اختلف|خلاف|تنازع|تعددت\s+أقوال|محل\s+خلاف|من\s+مسائل\s+الخلاف|من\s+المسائل\s+التي\s+(?:اختلف|تكلم))/u;
const SUBSTANTIVE_ANSWER_RE = /(?:^|\s)[وفلب]?(?:يجب|وجب|واجب|فرض|ركن|شرط|يصح|تصح|صحيح|باطل|تبطل|يبطل|فاسد|يجوز|جائز|مباح|حلال|يحرم|تحرم|حرام|محرم|يكره|تكره|مكروه|يسن|تسن|سنة|مستحب|مندوب|مشروع|يلزم|تلزم|لا\s+حرج|لا\s+بأس|لا\s+يجوز|لا\s+يصح|لا\s+تصح|عليه\s+دم|فدية|كفارة|قضاء)(?=[\s،.؛:؟!)]|$)|(?:ذهب|ذهبت|يرى|ترى|قال|قالت|القول\s+الأول|مذهب|عند|اختار|رجح|صرح|نص|أفتى|أفتت)\s+[^.،؛\n]{1,60}?(?:أن|بأن|إلى\s+أن|بوجوب|بجواز|بتحريم|بكراهة|باستحباب|بسنية|بصحة|ببطلان|بعدم|[:：])/u;
const ABSENCE_CUE_RE = /(?:لم\s+أقف|لم\s+أجد|لم\s+يثبت|لا\s+أصل\s+له|ليس\s+بحديث|لم\s+يرد)/u;
const IMAM_MENTION_FORMS = Object.freeze({
  hanafi: /(?:^|\s)(?:اب[ويا]\s+حنيفه|اب[ويا]\s+يوسف|محمد\s+بن\s+الحسن|(?:ال)?حنفي(?:ون|ين|ه)|احناف)(?=\s|$)/u,
  maliki: /(?:^|\s)(?:(?:الامام|عند|قول|مذهب|ذهب|راي|قال|عن)\s+(?:الامام\s+)?مالك|(?:ال)?مالكي(?:ون|ين|ه))(?=\s|$)/u,
  shafii: /(?:^|\s)(?:الشافعي|(?:ال)?شافعي(?:ون|ين|ه))(?=\s|$)/u,
  hanbali: /(?:^|\s)(?:(?:الامام|عند|قول|مذهب|ذهب|راي|قال|عن)\s+(?:الامام\s+)?احمد|احمد\s+بن\s+حنبل|ابن\s+حنبل|(?:ال)?حنابله|حنبلي)(?=\s|$)/u,
});

export function isPureDisputeFraming(rawText, options = {}) {
  const plain = deaccent(stripped(rawText)).trim();
  if (!plain || !DISPUTE_FRAMING_RE.test(plain)) return false;
  if (SUBSTANTIVE_ANSWER_RE.test(plain)) return false;
  if (/<verse\b/u.test(rawText) || /«[^«»]+»/u.test(rawText)) return false;
  if (collectionsNamed(plain).length > 0 || graderNamed(plain) || gradeStatedAtHead(plain)) return false;
  if (options?.k1) {
    const refs = Array.isArray(options.refs) ? options.refs : refsIn(String(rawText || ''));
    if (refs.some(r => options.opened?.get?.(r)?.kind === 'verse')) return false;
    if (J2_RULING_CONTENT_RE.test(plain)) return false;
    if (options.streamingOpening && refs.length > 0 && (
      /(?:منشأ|مدار|سبب|أصل)\s+(?:الخلاف|النزاع)|تحرير\s+محل\s+(?:النزاع|الخلاف)/u.test(plain)
      || schoolsMentionedIn(plain).size >= 2
    )) return false;
  }
  return true;
}

function schoolsMentionedIn(text) {
  const found = new Set(schoolsNamed(text));
  const folded = ' ' + normalizeArabic(String(text || '')) + ' ';
  for (const [key, re] of Object.entries(IMAM_MENTION_FORMS)) {
    if (re.test(folded)) found.add(key);
  }
  return found;
}

function stemSetOfText(text) {
  const out = new Set();
  for (const w of normalizeArabic(String(text || '')).split(/\s+/u).filter(Boolean)) {
    const st = stemWord(w);
    if (st) out.add(st);
  }
  return out;
}

export function answerCoversQuestion({ checked = [], omittedSlots = [], seenRefs = new Set(), proofs = [], question = '', reading = null, k3 = false } = {}) {
  const bodyParas = checked.filter(p => p.kind === 'body');
  const backedBodies = bodyParas.filter(p => !p.absence && ((p.refs && p.refs.length > 0) || (proofs && proofs.length > 0)));
  const omittedBodies = omittedSlots.filter(s => !s.missingOffer && s.kind !== 'offer' && s.kind !== 'heading');

  if (!backedBodies.length || (!seenRefs.size && (!proofs || !proofs.length))) {
    return { ok: false, reason: omittedBodies.length > 0 ? 'unanswered_question' : 'no_supported_body' };
  }

  // Every surviving source-backed paragraph merely announces that scholars differed without stating any view, ruling, text, or verdict.
  if (backedBodies.every(p => isPureDisputeFraming(p.text))) {
    return { ok: false, reason: 'unanswered_question' };
  }

  if (!omittedBodies.length) return { ok: true, reason: '' };

  const survivingText = bodyParas.map(p => stripped(p.text)).join('\n\n');
  const survivingPlain = deaccent(survivingText);
  const omittedText = omittedBodies.map(s => stripped(s.raw || '')).join('\n\n');
  const qText = String(reading?.own || question || '');

  // 1. Hadith question: verify asked collector / grade / narrator was not lost with omitted paragraphs
  const hadithAsked = Boolean(askedHadithOf(qText)) || (reading?.parts || []).some(pt => pt.kind === 'hadith');
  if (hadithAsked) {
    const cols = collectionsNamed(survivingText);
    const hasAbsence = ABSENCE_CUE_RE.test(survivingPlain);
    if (asksCollectorName(qText) && !cols.length && !hasAbsence) {
      return { ok: false, reason: 'unanswered_question' };
    }
    if (asksGradeWord(qText)) {
      const inSahihayn = cols.some(c => c === normalizeArabic('البخاري') || c === normalizeArabic('مسلم'));
      const k3AttributedGrade = k3 && HADITH_GRADER_NAME_K3_RE.test(survivingText)
        && GRADE_WORD.test(survivingPlain.replace(/صحيح\s+(?:البخاري|مسلم)/gu, ''));
      const hasGrade = inSahihayn || graderNamed(survivingText) || gradeStatedAtHead(survivingText) || gradeDisputeStated(survivingText) || k3AttributedGrade;
      if (!hasGrade && !hasAbsence) return { ok: false, reason: 'unanswered_question' };
    }
    if (asksNarratorName(qText) && !narratorsNamed(survivingText).length && narratorsNamed(omittedText).length > 0 && !hasAbsence) {
      return { ok: false, reason: 'unanswered_question' };
    }
  }

  // 2. Specific single-school or comparative-views question
  const askedSchools = madhhabsAsked(qText);
  const survivingSchools = schoolsMentionedIn(survivingText);
  if (askedSchools.length === 1) {
    const key = askedSchools[0];
    const meta = MADHHAB_BOOKS_PRIMARY.find(m => m.key === key);
    const coveredByAbsence = meta && new RegExp('لم\\s+أقف[^.؟!\\n]{0,80}' + meta.label, 'u').test(survivingPlain);
    if (!survivingSchools.has(key) && !coveredByAbsence) {
      return { ok: false, reason: 'unanswered_question' };
    }
  } else if (askedSchools.length >= 2 || (reading?.parts || []).some(pt => pt.kind === 'views')) {
    if (survivingSchools.size === 0 && schoolsMentionedIn(omittedText).size > 0 && !SUBSTANTIVE_ANSWER_RE.test(survivingPlain)) {
      return { ok: false, reason: 'unanswered_question' };
    }
  }

  // 3. Multi-part question: verify no asked part had its subject completely wiped out by omitted paragraphs
  const rawParts = (reading?.parts?.length >= 2
    ? reading.parts.map(pt => pt.q || pt.text || pt.name || '')
    : qText.split(/[؟?]+/u).map(s => s.trim()).filter(s => issueTerms(s).length >= 2)
  ).filter(Boolean);

  const survivingStems = stemSetOfText(survivingText);
  const omittedStems = stemSetOfText(omittedText);

  if (rawParts.length >= 2) {
    const partStemLists = rawParts.map(pt => unique(issueTerms(pt).map(stemWord).filter(Boolean)));
    for (let i = 0; i < partStemLists.length; i++) {
      const stems = partStemLists[i];
      if (!stems.length) continue;
      const otherStems = new Set(partStemLists.filter((_, j) => j !== i).flat());
      const distinctive = stems.filter(st => !otherStems.has(st));
      const probe = distinctive.length ? distinctive : stems;
      if (!probe.some(st => survivingStems.has(st)) && probe.some(st => omittedStems.has(st))) {
        return { ok: false, reason: 'unanswered_question' };
      }
    }
  } else {
    const qStems = unique(issueTerms(qText).map(stemWord).filter(Boolean));
    if (qStems.length > 0 && !qStems.some(st => survivingStems.has(st)) && qStems.some(st => omittedStems.has(st))) {
      return { ok: false, reason: 'unanswered_question' };
    }
  }

  return { ok: true, reason: '' };
}

// ── ORDER CURE R6 (CC6), cure E7 (#8): NUMBERING THAT HOLDS ─────────────────────────────────────────────────────────────────────────
// MEASURED (REPORT-DIAG-R6 item 8; the extractor's C1-C4 on the 29 researcher replays of 8 Dec): the scholar and detailed writers announced
// counts their headed views did not keep (three views, then a fourth), put a view's number inside another view (a fourth party under the
// third view) and set unnumbered headings after the last view; C3 4 of 4 and C4 17 of 20 were already in the writer's draft. No writer rule
// asked that numbering hold and no check read it. The writer now numbers views by headings only and announces no count (instructions.js
// E7_WRITE_RULE), and each paragraph of the draft is read against the headed views around it:
//   - a count of views announced before the first headed view (two views, three views ...) must equal the headed views; it is decided
//     when the views close (a heading of their rank that is not a view, or the draft's end), and the paragraph waits until then. An answer
//     that heads no view has nothing to count against: a count there speaks of views the prose narrates (a school's two positions);
//   - inside view k, a view named by its number -- a view noun with an ordinal, definite or not (the third view, a fourth party) -- other
//     than k is a view's number standing inside another view, whether it brings in a further view or carries a source's own numbering
//     (the encyclopedia counts this view as the third); the sections after the views (the evidence, its discussion, the weighing) may
//     name the views by their numbers;
//   - a heading of the views' rank (or above) after the first view that is not a view is one of the known sections of an answer on a
//     disputed question: the subject of the dispute and what is agreed, the evidence and its discussion, the cause of the dispute, the
//     weighing, the summary, the councils' resolutions and fatwas. A heading of lower rank is a part of the view above it.
// Quotations are the sources' words and are not read. A paragraph that fails is repaired (REPAIR_GUIDANCE, instructions.js).
const E7_VIEW_NOUNS_DEF = ['القول', 'الراي', 'المذهب', 'الاتجاه'];
const E7_VIEW_NOUNS_INDEF = ['قول', 'راي', 'مذهب', 'اتجاه', 'فريق', 'طائفه'];
const E7_ORD_DEF = [['الاول', 'الاولي'], ['الثاني', 'الثانيه'], ['الثالث', 'الثالثه'], ['الرابع', 'الرابعه'], ['الخامس', 'الخامسه'],
  ['السادس', 'السادسه'], ['السابع', 'السابعه'], ['الثامن', 'الثامنه'], ['التاسع', 'التاسعه'], ['العاشر', 'العاشره']];
const E7_ORD_INDEF = [['اول', 'اولي'], ['ثان', 'ثاني', 'ثانيه'], ['ثالث', 'ثالثه'], ['رابع', 'رابعه'], ['خامس', 'خامسه'], ['سادس', 'سادسه'],
  ['سابع', 'سابعه'], ['ثامن', 'ثامنه'], ['تاسع', 'تاسعه'], ['عاشر', 'عاشره']];
const E7_CARDINALS = [['ثلاثه', 3], ['ثلاث', 3], ['اربعه', 4], ['اربع', 4], ['خمسه', 5], ['خمس', 5], ['سته', 6], ['ست', 6], ['سبعه', 7], ['سبع', 7]];
const E7_CARDINALS_DEF = E7_CARDINALS.map(([w, n]) => ['ال' + w, n]);
const E7_PLURALS = ['اقوال', 'اراء', 'مذاهب', 'اتجاهات', 'فرق', 'اوجه'];
const E7_PLURALS_DEF = ['الاقوال', 'الاراء', 'الاتجاهات', 'الاوجه'];
const E7_DUALS = ['قولان', 'قولين', 'رايان', 'رايين', 'مذهبان', 'مذهبين', 'اتجاهان', 'اتجاهين', 'فريقان', 'فريقين'];
// The known sections, by the word a heading of one opens on (folded). محل / تحرير / موضع / مواضع name the subject of the dispute only beside
// النزاع / الخلاف / الاتفاق.
const E7_SECTION_HEADS = ['سبب', 'اسباب', 'منشا', 'مدار', 'ادله', 'الادله', 'مناقشه', 'المناقشه', 'ناقش', 'جواب', 'الجواب', 'اجوبه', 'الاجوبه',
  'رد', 'الرد', 'الردود', 'اعتراض', 'الاعتراض', 'الاعتراضات', 'ترجيح', 'الترجيح', 'الترجيحات', 'الراجح', 'الارجح', 'المعتمد', 'المختار',
  'خلاصه', 'الخلاصه', 'خاتمه', 'الخاتمه', 'الحاصل', 'ملخص', 'الملخص', 'اتفق', 'الاتفاق', 'اجتمع', 'الاجماع', 'قرار', 'القرار', 'قرارات',
  'القرارات', 'مجمع', 'المجمع', 'فتاوي', 'الفتاوي'];
const E7_SUBJECT_HEADS = ['محل', 'تحرير', 'موضع', 'مواضع'];
const E7_SUBJECT_OF = ['النزاع', 'الخلاف', 'الاتفاق'];
const E7_AGREED = ['الاجماع', 'الاتفاق', 'اتفق', 'اجتمع'];
const E7_FUNCTION_LEADS = ['ما', 'من', 'في', 'عن', 'الي', 'علي'];
const E7_QUOTED = /«[^«»]*»|“[^“”]*”|"[^"\n]*"/gu;
const e7Fold = (text) => normalizeArabic(String(text || '').replace(/\[\[\d+\]\]/gu, ' '));
const e7Words = (text) => e7Fold(text).split(' ').filter(Boolean);
// a word with the conjunction or a preposition joined to it, read as the word itself (والقول, فريق, بثلاثة, وللأقوال is not read)
const e7Bare = (word, table) => {
  if (table(word)) return word;
  if (/^[وفبلك]/u.test(word) && word.length > 3 && table(word.slice(1))) return word.slice(1);
  if (/^(?:وب|فب|ول|فل)/u.test(word) && word.length > 4 && table(word.slice(2))) return word.slice(2);
  return word;
};
const e7OrdinalOf = (word, table) => { const at = table.findIndex((forms) => forms.includes(word)); return at < 0 ? 0 : at + 1; };
/** The number of a view heading (القول الثاني ...), or 0. */
export function e7ViewNumber(raw) {
  if (headingRank(raw) >= 5) return 0;
  const words = e7Words(String(raw || '').replace(/^[\s#*]+/u, ''));
  const noun = e7Bare(words[0] || '', (w) => E7_VIEW_NOUNS_DEF.includes(w));
  if (!E7_VIEW_NOUNS_DEF.includes(noun)) return 0;
  return e7OrdinalOf(words[1] || '', E7_ORD_DEF);
}
/** The count of views a body paragraph announces (في المسألة ثلاثة أقوال, على قولين ...), or 0. Quotations are not read. */
export function e7AnnouncedCount(raw) {
  if (headingRank(raw) < 5) return 0;
  const words = e7Words(String(raw || '').replace(E7_QUOTED, ' '));
  const cardinal = (w, table) => { const hit = table.find(([c]) => c === e7Bare(w, (x) => table.some(([c2]) => c2 === x))); return hit ? hit[1] : 0; };
  for (let i = 0; i < words.length; i++) {
    const w = e7Bare(words[i], (x) => E7_DUALS.includes(x));
    if (E7_DUALS.includes(w)) return 2;
    const n = cardinal(words[i], E7_CARDINALS);
    if (n && E7_PLURALS.includes(words[i + 1] || '')) return n;
    if (E7_PLURALS.includes(e7Bare(words[i], (x) => E7_PLURALS.includes(x))) && cardinal(words[i + 1] || '', E7_CARDINALS)) return cardinal(words[i + 1], E7_CARDINALS);
    if (E7_PLURALS_DEF.includes(e7Bare(words[i], (x) => E7_PLURALS_DEF.includes(x))) && cardinal(words[i + 1] || '', E7_CARDINALS_DEF)) return cardinal(words[i + 1], E7_CARDINALS_DEF);
  }
  return 0;
}
/** True when a body paragraph under view k names another view by its number. Quotations are the sources' words and are not read. */
export function e7ViewInsideView(raw, k) {
  const words = e7Words(String(raw || '').replace(E7_QUOTED, ' '));
  for (let i = 0; i + 1 < words.length; i++) {
    const def = e7Bare(words[i], (w) => E7_VIEW_NOUNS_DEF.includes(w));
    if (E7_VIEW_NOUNS_DEF.includes(def)) {
      const n = e7OrdinalOf(words[i + 1], E7_ORD_DEF);
      if (n && n !== k) return true;
      continue;
    }
    // the indefinite noun and ordinal also in the accusative (قولا ثالثا)
    const acc = (w) => (w.length > 3 && w.endsWith('ا') ? w.slice(0, -1) : w);
    const noun = e7Bare(words[i], (w) => E7_VIEW_NOUNS_INDEF.includes(w) || E7_VIEW_NOUNS_INDEF.includes(acc(w)));
    if (!E7_VIEW_NOUNS_INDEF.includes(noun) && !E7_VIEW_NOUNS_INDEF.includes(acc(noun))) continue;
    const n = e7OrdinalOf(words[i + 1], E7_ORD_INDEF) || e7OrdinalOf(acc(words[i + 1]), E7_ORD_INDEF);
    if (n && n !== k) return true;
  }
  return false;
}
/** True when a heading names one of the known sections of an answer on a disputed question. */
export function e7KnownSection(raw) {
  const words = e7Words(String(raw || '').replace(/^[\s#*]+/u, ''));
  while (words.length > 1 && E7_FUNCTION_LEADS.includes(words[0])) words.shift();
  const first = e7Bare(words[0] || '', (w) => E7_SECTION_HEADS.includes(w) || E7_SUBJECT_HEADS.includes(w));
  if (E7_SECTION_HEADS.includes(first)) return true;
  // the subject of the dispute, or what is agreed, wherever it stands in the heading (في دعوى الإجماع ومحل الخلاف)
  const bare = words.map((w) => e7Bare(w, (x) => E7_SUBJECT_OF.includes(x) || E7_AGREED.includes(x) || E7_SUBJECT_HEADS.includes(x)));
  if (bare.some((w) => E7_AGREED.includes(w))) return true;
  return bare.some((w, i) => E7_SUBJECT_HEADS.includes(w) && E7_SUBJECT_OF.includes(bare[i + 1] || ''));
}
/**
 * The numbering of paragraph i read against the paragraphs around it: { reason } ('' when it holds; 'numbering_count',
 * 'numbering_inside_view', 'numbering_heading_after'), or { pending: true, count } while an announced count waits for the views to close.
 * `complete`: the list is the whole draft.
 */
export function e7NumberingAt(paragraphs, i, { complete = false } = {}) {
  const list = Array.isArray(paragraphs) ? paragraphs : [];
  const raw = list[i] || '';
  const views = [];
  list.forEach((p, j) => { const k = e7ViewNumber(p); if (k) views.push({ j, k, rank: headingRank(p) }); });
  const before = views.filter((v) => v.j < i);
  const rank = headingRank(raw);
  if (rank < 5) {
    if (e7ViewNumber(raw) || !before.length || rank > before[0].rank) return { reason: '' };
    return { reason: e7KnownSection(raw) ? '' : 'numbering_heading_after' };
  }
  if (before.length) {
    const viewRank = before[0].rank;
    const last = before[before.length - 1];
    for (let j = last.j + 1; j < i; j++) if (headingRank(list[j]) <= viewRank) return { reason: '' };
    return { reason: e7ViewInsideView(raw, last.k) ? 'numbering_inside_view' : '' };
  }
  const count = e7AnnouncedCount(raw);
  if (!count) return { reason: '' };
  const after = views.filter((v) => v.j > i);
  if (!after.length) return complete ? { reason: '' } : { pending: true, count };
  const viewRank = after[0].rank;
  let end = -1;
  for (let j = after[0].j + 1; j < list.length; j++) if (headingRank(list[j]) <= viewRank && !e7ViewNumber(list[j])) { end = j; break; }
  const headed = after.filter((v) => v.rank === viewRank && (end < 0 || v.j < end)).length;
  // more views headed than announced is decided at once; fewer waits for the views to close
  if (end < 0 && !complete && headed <= count) return { pending: true, count };
  return headed === count ? { reason: '' } : { reason: 'numbering_count', count, headed };
}

// ── ORDER CURE R6 (CC6), cure E8 (#10, #13): SEAMS AND REPEATED CONTENT ─────────────────────────────────────────────────────────────
// MEASURED (8 Dec, the live researcher captures read through the extractor, cc6/d2-live.cjs): of 31 paragraphs that open in the middle
// (D2), 26 were not in the writer's draft; nearly all of them were written by a repair or by the seam and stand first under a heading,
// opening on the conjunction joined to their first word as if they went on from the paragraph above the heading. The seam read the
// paragraphs on either side of a heading as one text and was never shown the heading between them. Of the repeated content (D5), the
// diagnosis found 11 of 27 after the draft: repaired paragraphs quote a neighbour again.
// #10: a paragraph opens on a connective when its first word carries the conjunction (و / ف joined to it) or is ثم, لكن, بل. Whether it
// leans on something not shown is the writer's to judge, in the seam (lib/researcher/turn.js); this only says when the seam is asked.
const E8_CONNECTIVE_WORDS = ['ثم', 'لكن', 'لكنه', 'لكنها', 'بل'];
export function e8OpensWithConnective(raw) {
  const text = String(raw || '').replace(/\[\[\d+\]\]/gu, ' ').replace(/^[\s#*>\-–—•\d.)(«"“]+/u, '');
  const w = normalizeArabic(text).split(' ').filter(Boolean)[0] || '';
  return (w.length > 2 && /^[وف]/u.test(w)) || E8_CONNECTIVE_WORDS.includes(w);
}
// #13: the extractor's own measure of repeated content (six-word runs of the folded words); a sentence repeats an earlier paragraph when
// it shares at least three of its runs with it and they are at least half of its runs -- it says again what the reader has read.
const e8Runs = (text) => {
  const w = normalizeArabic(String(text || '').replace(/\[\[\d+\]\]/gu, ' ')).split(' ').filter(Boolean);
  const runs = new Set();
  for (let i = 0; i + 6 <= w.length; i++) runs.add(w.slice(i, i + 6).join(' '));
  return runs;
};
// the sentences of a paragraph; a quotation stays whole, and a source mark after a stop goes with the sentence before it
const e8Sentences = (text) => {
  const s = String(text || '');
  const out = [];
  let depth = 0; let start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '«') depth++;
    else if (c === '»') depth = Math.max(0, depth - 1);
    else if (depth === 0 && /[.!؟?]/u.test(c) && (i + 1 === s.length || /\s/u.test(s[i + 1]))) {
      let end = i + 1;
      const mark = /^(\s*\[\[\d+\]\])+/u.exec(s.slice(end));
      if (mark) end += mark[0].length;
      out.push(s.slice(start, end).trim());
      start = end; i = end - 1;
    }
  }
  if (s.slice(start).trim()) out.push(s.slice(start).trim());
  return out.filter(Boolean);
};
/** The paragraph without the sentences that repeat one of the earlier paragraphs (the same text when nothing repeats; '' when all do). */
export function e8WithoutRepeats(text, earlierTexts = []) {
  const earlier = earlierTexts.map(e8Runs).filter((r) => r.size);
  if (!earlier.length) return text;
  const sentences = e8Sentences(text);
  const kept = sentences.filter((sentence) => {
    const runs = e8Runs(sentence);
    if (runs.size < 3) return true;
    return !earlier.some((e) => { let shared = 0; for (const r of runs) if (e.has(r)) shared++; return shared >= 3 && shared * 2 >= runs.size; });
  });
  return kept.length === sentences.length ? text : kept.join(' ').trim();
}

// (#9 after an omission) A paragraph that ends in a colon announces what follows it. When nothing of its section follows it (the
// paragraphs it announced were omitted, or its section ends there), the announcing clause is taken out: the text is cut at the last
// sentence end, closing quotation mark, comma or semicolon before the colon, and the marks of the cut clause stay at its end.
/** True when the paragraph's visible text ends in a colon. */
export function e8EndsAsLeadIn(text) {
  return /[:：]\s*$/u.test(String(text || '').replace(/\s*\[\[\d+\]\]/gu, '').trim());
}
/** The paragraph without its closing announcing clause ('' when nothing would be left). */
export function e8WithoutLeadIn(text) {
  const s = String(text || '').trim();
  let depth = 0; let cut = -1;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '«') depth++;
    else if (c === '»') { depth = Math.max(0, depth - 1); if (depth === 0) cut = i + 1; }
    else if (depth === 0 && /[.!؟?]/u.test(c)) cut = i + 1;
    else if (depth === 0 && /[،؛]/u.test(c)) cut = i;
  }
  if (cut <= 0) return '';
  let kept = s.slice(0, cut).trim();
  const tailMarks = [...new Set(s.slice(cut).match(/\[\[\d+\]\]/gu) || [])].filter((m) => !kept.includes(m));
  kept = kept.replace(/[.!؟?]$/u, '').trim();
  if (!/\p{L}/u.test(kept)) return '';
  return kept + (tailMarks.length ? ' ' + tailMarks.join(' ') : '') + '.';
}

// ORDER CURE R6 (CC6), cure E9 (#14): THE CAUSE OF THE DISPUTE. Research is told to open a page that states the cause of the dispute
// and to close its notes with one line on it (the cause with its page's mark, or that it found none within its bounds); the scholar
// writer gives the cause from that page, or says plainly in one sentence that the sources read do not state it. The readings below
// serve that: what counts as a cause stated (or its absence said), the notes' line, an answer that presents a dispute, and the plain
// sentence of absence, which passes without a mark like the J2 absence of evidence.
const E9_FOLD = (s) => String(s || '').replace(/[ً-ْٰـ]/gu, '').replace(/[أإآٱ]/gu, 'ا').replace(/ى/gu, 'ي').replace(/ة/gu, 'ه');
const E9_DISPUTE = '(?:ال)?(?:خلاف|اختلاف|نزاع)(?:هما|هم|ه)?';
const E9_CAUSE_NOUNS = ['سبب', 'اسباب', 'منشا', 'مدار', 'اصل', 'مبني', 'مرد', 'مرجع'];
const E9_CAUSE_VERBS = ['يرجع', 'يعود', 'راجع', 'عائد', 'مبني', 'ينبني', 'مرده', 'سببه', 'منشؤه', 'منشاه'];
const E9_EDGE = '(?=$|[\\s،.؛:])';
const E9_CAUSE_RE = new RegExp('(?:^|[\\s،.؛«(])[وف]?[بل]?(?:' + E9_CAUSE_NOUNS.join('|') + ')\\s+' + E9_DISPUTE + E9_EDGE
  + '|' + E9_DISPUTE + '\\s+(?:\\S+\\s+){0,3}?(?:' + E9_CAUSE_VERBS.join('|') + ')' + E9_EDGE
  + '|(?:^|[\\s،.؛«(])[وف]?(?:يرجع|يعود|ينبني|ويرجع|ويعود)\\s+' + E9_DISPUTE + '\\s+(?:\\S+\\s+){0,4}?(?:الي|علي)' + E9_EDGE, 'u');
const E9_NEGATION_RE = /(?:^|[\s،(«])[وف]?(?:لم|لا|ليس|ليست)(?=\s)/u;
const E9_NOTES_LINE_RE = new RegExp('(?:^|\\n)[\\s*#>\\-•]*' + '(?:' + E9_CAUSE_NOUNS.join('|') + ')\\s+' + E9_DISPUTE + '[\\s*]*[:：]([^\\n]*)', 'gu');

/** True when the text states a cause of the dispute, or says of the cause that it is not stated (both name the cause of the dispute). */
export function e9StatesCause(text) {
  return E9_CAUSE_RE.test(E9_FOLD(text));
}

/** The research notes' line on the cause: null when the notes carry none; else the marks it names and whether it says none was found. */
export function e9NotesCause(notes) {
  const lines = [...E9_FOLD(notes).matchAll(E9_NOTES_LINE_RE)];
  if (!lines.length) return null;
  const rest = lines[lines.length - 1][1];
  const refs = [...rest.matchAll(/\[\[(\d+)\]\]/gu)].map((m) => Number(m[1]));
  return { refs, absent: !refs.length && E9_NEGATION_RE.test(' ' + rest) };
}

/** The number of distinct views an answer gives under headings (the E7 reading of a view heading). */
export function e9HeadedViews(items) {
  const seen = new Set();
  for (const p of items || []) {
    if (p?.kind !== 'heading') continue;
    const n = e7ViewNumber('## ' + String(p.text || '').replace(/^[\s#*]+/u, ''));
    if (n) seen.add(n);
  }
  return seen.size;
}

/** A sentence that only says the cause of the dispute is not stated in what was read: it names the cause, it is negated, it rules nothing. */
export function e9CauseAbsenceOnly(text) {
  const bare = deaccent(String(text || '')).trim();
  if (!bare || /\[\[\d+\]\]/u.test(bare) || bare.length > 240) return false;
  const sentences = bare.split(/(?<=[.!؟?])\s+/u).filter((x) => /\p{L}/u.test(x));
  return sentences.length === 1 && e9StatesCause(bare) && E9_NEGATION_RE.test(' ' + E9_FOLD(bare)) && !CLAIM.test(bare);
}

/**
 * Whether the server must say that the sources read do not state the cause: a scholar answer that presents a dispute (two headed views
 * or more) and nowhere speaks of its cause, in a turn whose research found no page stating it (its notes name none, and no opened
 * page states one by the reading above). Where an opened page does state it, the sentence would be false, and nothing is added.
 */
export function e9CauseNotStatedNeeded({ items, shownText, opened, notes }) {
  if (e9HeadedViews(items) < 2) return false;
  if (e9StatesCause(String(shownText || '').replace(/<[^>]*>/gu, ' '))) return false;
  const fromNotes = e9NotesCause(notes);
  if (fromNotes && fromNotes.refs.length) return false;
  for (const item of (opened?.values ? opened.values() : [])) if (e9StatesCause(item?.text)) return false;
  return true;
}
/** The plain sentence of absence passes without a mark in a scholar turn that opened pages (BRAIND2_E9). */
function e9AbsenceAllowed(ctx) { return ruleE9On(ctx?.env) && ctx?.mode === 'scholar' && ctx?.opened?.size > 0; }

// ORDER CURE R6 (CC6), cure E10 (P5, Q15): THE SECOND SEARCH. For a question on views or a contemporary question, research searches a
// second time with the field's established term for the matter and with the name of the council or academy that issues resolutions in
// it, both formed by understanding the question (the research instruction). The reading below is of research's own queries, never of
// the reader's words: whether any search it made names a council, an academy, a committee or a fatwa house.
const E10_BODY_RE = /(?:^|[\s،(«])[وب]?(?:ال)?(?:مجمع|مجامع|هيئه|هيئات|لجنه|مجلس|دار\s+الافتاء|الافتاء)(?=$|[\s،.؛)»])/u;

/** True when one of research's search queries names a council, an academy, a committee or a fatwa house. */
export function e10QueriesNameBody(queries) {
  return (queries || []).some((q) => E10_BODY_RE.test(E9_FOLD(q)));
}

// ORDER CURE R6 (CC6), cure E11 (P4): the research notes within their cap (instructions.js E11_NOTES_STOP_CHARS): whole lines first,
// else whole sentences, else whole words.
/** The notes cut to at most `chars` characters at a line end, else a sentence end, else a word end (the same text when within). */
export function e11NotesWithin(text, chars) {
  const s = String(text || '');
  if (s.length <= chars) return s;
  const head = s.slice(0, chars);
  const line = head.lastIndexOf('\n');
  if (line > 0 && head.slice(0, line).trim()) return head.slice(0, line).trimEnd();
  const sentence = Math.max(head.lastIndexOf('.'), head.lastIndexOf('؟'), head.lastIndexOf('!'));
  if (sentence > 0) return head.slice(0, sentence + 1);
  const word = head.search(/\s\S*$/u);
  return (word > 0 ? head.slice(0, word) : head).trimEnd();
}

// -- ORDER CC8 (2026-12-10), part 2: THE ANCHORING RULES ------------------------------------------------------------------------------
// MEASURED (D\RESEARCHER-evidence\cc8\m-classes.md, the 49 saved researcher drafts, 1,013 paragraphs, 286 failing the first check): a
// part of what the first check refuses is the writer's own sentence with its MARK in the wrong place -- the words are right and stand in
// an opened source. A mechanical step may then change marks only (L1: which opened source a mark names, or where a mark stands); it never
// adds, removes or changes a word of prose or of quotation. It gives no credit the sentence does not give (L2). After it the full
// checkParagraph must pass, or the step is undone and the paragraph goes the way it went before (L3). The checks themselves are untouched.
const cc8On = (env, key) => String(env?.[key] ?? '').trim().toLowerCase() !== 'off';
/** Rule H1 (BRAIND2_H1, default on; off: the tree before it). */
export const ruleH1On = (env = process.env) => cc8On(env, 'BRAIND2_H1');
/** Rule H2 (BRAIND2_H2, default on; off: the tree before it). */
export const ruleH2On = (env = process.env) => cc8On(env, 'BRAIND2_H2');

// The marker groups of a paragraph where they stand in its text. `reads` are the marks the check reads for the group: its own, or, for
// words after the last marks, those of the group before them when the check joins the two (citationGroups).
function cc8GroupSpans(value, ctx) {
  const spans = [];
  let end = 0;
  for (const hit of value.matchAll(REF_GROUP)) {
    spans.push({ start: end, textEnd: hit.index, end: hit.index + hit[0].length, markers: hit[0], refs: refsIn(hit[0]) });
    end = hit.index + hit[0].length;
  }
  if (end < value.length && /\p{L}/u.test(value.slice(end))) spans.push({ start: end, textEnd: value.length, end: value.length, markers: '', refs: [] });
  const joined = citationGroups(value, ctx).length < spans.length;
  return spans.map((s, k) => ({ ...s, reads: joined && k === spans.length - 1 ? spans[k - 1].refs : s.refs }));
}
const cc8BookOf = item => String(item?.row?.subjectId || item?.row?.bookId || '');
const cc8SameBook = (a, b) => a === b || (!!cc8BookOf(a) && a?.kind === 'lib_book' && b?.kind === 'lib_book' && cc8BookOf(a) === cc8BookOf(b));
const cc8TitleOf = item => String(item?.kind === 'lib_book' ? (item.row?.bookTitle || '') : (item?.row?.sourceBook || ''));
const cc8AuthorOf = item => String(item?.row?.author || item?.row?.publisher || '');

// The disclosure concerns the grade that reached the reader. A grader opened for another
// sentence, another entry on the page, or a quotation of the matn alone cannot settle it.
export function citesOpenedGradingPassage(paragraph, ctx) {
  if (paragraph?.kind !== 'body' || !paragraph.text || !ctx.opened) return false;
  for (const group of citationGroups(paragraph.text,ctx)) {
    const quotes = quoteSpans(group.value);
    if (quotes.length < 2) continue;
    for (const ref of group.refs) {
      const item = ctx.opened.get(ref);
      const book = ladderRowFor(cc8BookOf(item));
      if (item?.kind !== 'lib_book' || !book?.grader) continue;
      const titles = [book.display,cc8TitleOf(item)].filter(Boolean).map(foldWords);
      for (let j=1;j<quotes.length;j++) {
        const matn = quotes[j-1], ruling = quotes[j];
        const words = foldWords(matn.text), grade = foldWords(ruling.text);
        if (!words || !/(?:^| )(?:صحيح|حسن|ضعيف|غريب|موضوع)(?: |$)/u.test(grade)) continue;
        const between = foldWords(group.value.slice(matn.end,ruling.start));
        const lead = foldWords(group.value.slice(0,matn.start).split(/[.!؟\n]/u).at(-1));
        // A verbatim quoted report immediately following this matn in the named grader's text.
        if (/^(?:و)?(?:ثم )?قال$/u.test(between) && /^(?:رواه|اخرجه) .+ وقال /u.test(grade)
          && titles.some(t => (' '+lead+' ').includes(' '+t+' من حديث ') && lead.endsWith(' بلفظ'))
          && quoteSpans(item.text).some(q => foldWords(q.text) === words
            && (foldWords(item.text.slice(q.end).split('\n')[0])+' ').startsWith(grade+' '))) return true;
        // A named author's own grade printed on the starred line of this exact entry.
        const credit = /(?:^| )(?:وقد |قد )?حكم عليه (\S+(?: \S+){0,4}?) في (.+?) بقوله$/u.exec(between);
        const author = ' '+foldWords(cc8AuthorOf(item))+' ';
        if (!credit || !titles.includes(credit[2]) || !author.includes(' '+credit[1]+' ')) continue;
        const entries = String(item.text || '').matchAll(/(?:«([^«»\n]+)»|"([^"\n]+)")\s*(?:\(ص\s*[\p{N} /]+\))?[\s.)]*\*\s*([^\n.،]+)[.،\n]/gu);
        for (const entry of entries) if (foldWords(entry[1] || entry[2]) === words && foldWords(entry[3]) === grade) return true;
      }
    }
  }
  return false;
}
// The sentence around a stretch of a group's text: from the sentence end before it to the sentence end after it (ends inside a
// quotation are not ends).
function cc8SentenceAround(piece, start, end) {
  const masked = piece.replace(QUOTES, m => ' '.repeat(m.length));
  const STOP = /[.!?؟\n]/u;
  let a = start, b = end;
  while (a > 0 && !STOP.test(masked[a - 1])) a--;
  while (b < masked.length && !STOP.test(masked[b])) b++;
  return piece.slice(a, b);
}
// L2, first half: the opened sources a sentence names -- read from the opened sources' own titles and authors, nothing else: the book's
// title whole or two words of it in a row (each of three letters or more), or a part of the author's name as the library writes it
// ("al-Maqdisi, Muwaffaq al-Din"); a word of the sentence may carry one joined particle before the name.
function cc8NamedOpened(textOutsideQuotes, opened) {
  const words = foldWords(textOutsideQuotes).split(' ').filter(Boolean);
  const bare = words.map(w => w.replace(/^[وفبلك]/u, ''));
  const has = phrase => {
    const p = foldWords(phrase).split(' ').filter(Boolean);
    if (!p.length || (p.length === 1 && p[0].length < 4)) return false;
    for (let i = 0; i + p.length <= words.length; i++) {
      if (p.every((w, k) => (k === 0 ? (words[i] === w || bare[i] === w || bare[i] === w.replace(/^ال/u, 'ل')) : words[i + k] === w))) return true;
    }
    return false;
  };
  const byTitle = new Set(), byAuthor = new Set();
  for (const item of opened.values()) {
    if (!item || item.kind === 'verse') continue;
    const tw = foldWords(cc8TitleOf(item)).split(' ').filter(Boolean);
    let hit = tw.length >= 2 && has(tw.join(' '));
    for (let k = 0; !hit && k + 1 < tw.length; k++) if (tw[k].length > 2 && tw[k + 1].length > 2) hit = has(tw[k] + ' ' + tw[k + 1]);
    if (hit) byTitle.add(item);
    if (cc8AuthorOf(item).split(/[،,]/u).some(part => part.trim() && has(part))) byAuthor.add(item);
  }
  return { byTitle, byAuthor };
}
// L2: may the sentence's quotation receive this source's mark? When the sentence names an opened book, only that book's; when it names
// an opened source's author (and no book), only a source of that author; when it names no opened source, the source that holds the words.
function cc8CreditAllowed(named, holder, opened) {
  if (named.byTitle.size) return [...named.byTitle].some(n => cc8SameBook(n, holder) || (cc8TitleOf(n) && foldWords(cc8TitleOf(n)) === foldWords(cc8TitleOf(holder)) && foldWords(cc8AuthorOf(n)) === foldWords(cc8AuthorOf(holder))));
  if (named.byAuthor.size) return [...named.byAuthor].some(n => n === holder || (cc8AuthorOf(n) && foldWords(cc8AuthorOf(n)) === foldWords(cc8AuthorOf(holder))));
  return true;
}

// Rule H1 -- THE QUOTATION'S MARK. Class 1 of the measure (8 paragraphs in 8 answers): a quotation that stands word for word, by the
// check's own exact(), in an opened source other than the one its group marks, or under no mark at all. It receives the mark of the
// source that holds the words, BESIDE THE QUOTATION (right after its closing mark; the writer's own marks stay where they are), or, when
// the quotation ends its group and the writer's mark is another page of the same book that supports nothing else in the group, IN PLACE
// of that page's mark -- and only when (L2) the holder also supports the sentence that carries the quotation (the reviewer's own
// reading, sentenceSupportedByText) and is the source the sentence names, if it names one. Returns the texts to try, best first; the
// caller keeps one only when the full checkParagraph passes it (L3).
function cc8H1Candidates(value, ctx) {
  const checksOn = researcherChecksOn(ctx.env);
  const g1 = researcherG1On(ctx.env);
  const proofs = ctx.proofs || [];
  const cited = new Set(refsIn(value));
  for (const g of cc8GroupSpans(value, ctx)) {
    const piece = value.slice(g.start, g.textEnd);
    const items = g.reads.map(n => ctx.opened.get(n)).filter(Boolean);
    for (const q of quoteSpans(piece)) {
      if (g1 && (isCitedSourceTitle(q.text, items, proofs) || isQuestionQuotedPhrase(q.text, ctx.question))) continue;
      if (items.some(item => item.kind !== 'verse' && exact(q.text, item.text, checksOn))) continue;
      if (!items.length && proofs.some(p => p?.collector && (deaccent(q.text) === deaccent(p.matn) || (checksOn && foldWords(q.text) === foldWords(p.matn))))) continue;
      if (findQuranAll(q.text).length) return []; // a verse's words are never a book's (rule H2's class)
      const sentence = cc8SentenceAround(piece, q.start, q.end);
      const named = cc8NamedOpened(sentence.replace(QUOTES, ' '), ctx.opened);
      const holders = [...ctx.opened.entries()]
        .filter(([n, item]) => item && item.kind !== 'verse' && !g.reads.includes(n) && exact(q.text, item.text, checksOn))
        .filter(([, item]) => sentenceSupportedByText(stripped(sentence), item.text))
        .filter(([, item]) => cc8CreditAllowed(named, item, ctx.opened))
        .sort((a, b) => (cited.has(b[0]) ? 1 : 0) - (cited.has(a[0]) ? 1 : 0) || a[0] - b[0]);
      const at = g.start + q.end; // right after the quotation's closing mark
      const endsGroup = !/[\p{L}\p{N}]/u.test(piece.slice(q.end));
      const outside = (piece.slice(0, q.start) + ' ' + piece.slice(q.end)).replace(QUOTES, ' ');
      const out = [];
      for (const [ref, holder] of holders) {
        const mark = '[[' + ref + ']]';
        if (!g.refs.length || !endsGroup) {
          out.push({ rule: 'H1', how: g.refs.length ? 'beside_quotation' : 'added', ref, old: [], text: value.slice(0, at) + ' ' + mark + value.slice(at) });
          if (g.refs.length) out.push({ rule: 'H1', how: 'beside_marks', ref, old: g.refs, text: value.slice(0, g.textEnd) + mark + ' ' + value.slice(g.textEnd) });
          continue;
        }
        const page = g.refs.find(n => { const old = ctx.opened.get(n); return old && old.kind !== 'verse' && old !== holder && cc8SameBook(old, holder) && !(/\p{L}/u.test(outside) && sentenceSupportedByText(outside, old.text)); });
        if (page) out.push({ rule: 'H1', how: 'in_place', ref, old: [page], text: value.slice(0, g.textEnd) + g.markers.replace('[[' + page + ']]', mark) + value.slice(g.end) });
        out.push({ rule: 'H1', how: 'beside_marks', ref, old: g.refs, text: value.slice(0, g.textEnd) + mark + ' ' + value.slice(g.textEnd) });
      }
      return out; // the first quotation with no holder among its own marks is the one the check stops on
    }
  }
  return [];
}

// Rule H2 -- THE VERSE. Class 2 of the measure (31 paragraphs in 17 answers): the writer typed a verse's words by hand, and the check
// refuses them (the Quran's text comes from the mushaf store, never from the model). A typed stretch is read as a recitation only by the
// writer's own signs: it stands whole between quotation marks or verse brackets, the frozen-text index reads the whole of it as a run
// inside one ayah (findQuranAll), and either the brackets are the verse's own, or the divine lead stands right before it (the check's own
// DIVINE reading), or the writer marked that very verse on the group. Then the typed words give way to the verse's mark: the verse the
// group already marks, else the one opened verse that holds the words; a verse that is not opened is opened first by the turn, from the
// mushaf store, when the index names exactly one ayah and the registry allows (versesToOpen, lib/researcher/turn.js). A hadith or a
// scholar's sentence that merely shares words with a verse carries none of these signs and is not touched.
const CC8_VERSE_BRACKETS = /\ufd3f([^\ufd3f\ufd3e]+)\ufd3e|\{([^{}]+)\}/gu;
const CC8_DIVINE_BEFORE = new RegExp('(?:' + DIVINE.source + ')[\\s:\\uff1a\\u060c]*$', 'u');
const cc8VerseKey = item => item.sura + ':' + item.aya;
function cc8TypedVerses(value, ctx) {
  const found = [];
  for (const g of cc8GroupSpans(value, ctx)) {
    const piece = value.slice(g.start, g.textEnd);
    const verseItems = g.reads.map(n => ctx.opened.get(n)).filter(item => item?.kind === 'verse');
    if (!canonicalVerse(piece, verseItems, ctx.env).reason) continue; // the check has nothing against this group's verse words
    const spans = [];
    for (const m of piece.matchAll(QUOTES)) spans.push({ start: m.index, end: m.index + m[0].length, text: quoteOf(m), bracket: false });
    for (const m of piece.matchAll(CC8_VERSE_BRACKETS)) spans.push({ start: m.index, end: m.index + m[0].length, text: m[1] || m[2], bracket: true });
    for (const s of spans) {
      if (spans.some(o => o !== s && o.start <= s.start && o.end >= s.end)) continue; // a stretch inside another's quotation is that quotation's
      const words = s.text.replace(/[\ufd3f\ufd3e{}]/gu, ' ').trim();
      const refs = findQuranAll(words);
      if (!refs.length) continue;
      const openedHere = [...ctx.opened.entries()].filter(([, item]) => item?.kind === 'verse' && refs.includes(cc8VerseKey(item))).map(([n]) => n);
      const marked = openedHere.filter(n => g.refs.includes(n));
      const sign = s.bracket || /^[\ufd3f{]/u.test(s.text.trim()) || marked.length > 0 || CC8_DIVINE_BEFORE.test(deaccent(piece.slice(0, s.start)));
      if (!sign) continue;
      found.push({ g, at: g.start + s.start, end: g.start + s.end, refs, verse: marked[0] || (openedHere.length === 1 ? openedHere[0] : 0), openedHere });
    }
  }
  return found.sort((a, b) => a.at - b.at);
}
/** Rule H2: the verses a paragraph's typed recitations need opened -- those the index names as exactly one ayah and no opened verse holds. */
export function versesToOpen(raw, ctx) {
  if (!ruleH2On(ctx.env)) return [];
  const out = new Map();
  for (const t of cc8TypedVerses(String(raw || '').trim(), ctx)) {
    if (t.verse || t.openedHere.length || t.refs.length !== 1) continue;
    const [sura, aya] = t.refs[0].split(':').map(Number);
    if (Number.isInteger(sura) && Number.isInteger(aya)) out.set(t.refs[0], { sura, aya });
  }
  return [...out.values()].slice(0, 4);
}
// Add the following book's mark only where the book itself connects this
// very ayah to the surrounding argument. Leave its verse mark in place.
function markVerseArgument(value, ctx, check, first) {
  if (!cc8On(ctx.env, 'BRAIND2_M2') || first.kind !== 'body' ||
    !['ruling_source_required','school_not_supported'].includes(first.reason)) return null;
  const spans = cc8GroupSpans(value, ctx);
  for (let i = 0; i + 1 < spans.length; i++) {
    const group = spans[i], next = spans[i+1];
    if (group.refs.length !== 1 || next.refs.length !== 1) continue;
    const verse = ctx.opened.get(group.refs[0]), book = ctx.opened.get(next.refs[0]);
    if (verse?.kind !== 'verse' || book?.kind !== 'lib_book') continue;
    const piece = value.slice(group.start, group.textEnd);
    const lead = DIVINE.exec(deaccent(piece));
    if (!lead || deaccent(piece).slice(lead.index + lead[0].length).trim() || quoteSpans(piece).length) continue;
    const claim = deaccent(piece).slice(0,lead.index).trim();
    const following = value.slice(next.start,next.textEnd);
    if (!claim || !cc8CreditAllowed(cc8NamedOpened(claim,ctx.opened),book,ctx.opened)) continue;
    const supported = book.text.split(/\n[ \t]*\n/u).some(section => {
      if (!sentenceSupportedByText(claim,section) || !compatiblePolarity(claim,section)
        || !sentenceSupportedByText(following,section)) return false;
      for (const q of section.matchAll(CC8_VERSE_BRACKETS)) {
        if (!findQuranAll(q[1]||q[2]).includes(cc8VerseKey(verse))) continue;
        const before = section.slice(0,q.index);
        if ([...schoolsNamed(claim)].some(s => !schoolsNamed(before).has(s))) continue;
        if (!sentenceSupportedByText(claim,before) || !compatiblePolarity(claim,before)) continue;
        const tail = section.slice(q.index + q[0].length);
        // The continuation is on this same page after the same verse. Its mark
        // is the writer's own witness for using this page a second time.
        if (sentenceSupportedByText(following,tail)) return true;
      }
      return false;
    });
    if (!supported) continue;
    const ref = next.refs[0], raw = value.slice(0,group.end) + '[['+ref+']]' + value.slice(group.end);
    const result = check(raw);
    if (result.ok) return {raw,result,steps:[{rule:'M2',how:'verse_argument',ref,old:[]}]};
  }
  return null;
}

function cc8H2Candidates(value, ctx) {
  const t = cc8TypedVerses(value, ctx).find(x => x.verse);
  if (!t) return [];
  const { g } = t;
  const mark = '[[' + t.verse + ']]';
  const cut = value.slice(t.at, t.end);
  const left = value.slice(0, t.at).replace(/[ \t]+$/u, '');
  const endsGroup = !/[\p{L}\p{N}]/u.test(value.slice(t.end, g.textEnd));
  const own = g.refs.filter(n => ctx.opened.get(n)?.kind !== 'verse').map(n => '[[' + n + ']]').join(' ');
  const step = (how, text) => ({ rule: 'H2', how, ref: t.verse, old: [], cut, text });
  const glue = rest => (/^[\p{L}\p{N}]/u.test(rest) ? ' ' : '') + rest;
  if (g.refs.includes(t.verse)) {
    // the writer marked the verse on this group: where the typed words end the group they go and the mark stays; where the sentence
    // goes on, the verse's mark moves to where the words stood
    if (endsGroup) return [step('typed_words_dropped', left + value.slice(t.end))];
    const markers = g.markers.replace(mark, '').replace(/^[ \t]+|[ \t]+$/gu, '').replace(/[ \t]{2,}/gu, ' ');
    const tail = value.slice(t.end, g.textEnd) + markers + value.slice(g.end);
    return [step('mark_moved', left + ' ' + mark + glue(tail)), ...(own ? [step('mark_moved_with_own', left + ' ' + mark + ' ' + own + glue(tail))] : [])];
  }
  const out = [step('typed_words_to_mark', left + ' ' + mark + glue(value.slice(t.end)))];
  if (own && !endsGroup) out.push(step('typed_words_to_mark_with_own', left + ' ' + mark + ' ' + own + glue(value.slice(t.end))));
  return out;
}

/**
 * ORDER CC8, rules H1-H2: the mechanical steps run on a paragraph that failed its first check, before a repair call would be made.
 * `check` is the turn's own full check. Returns { raw, result, steps } when the steps taken leave a paragraph the full check passes,
 * else null (every step undone: the paragraph goes to repair as before). At most four steps, each read from the check's own reason.
 */
// An unmarked attributed sentence may use the named owner's page if its reported
// claim is printed there. Several matching pages would make the mark ambiguous.
function namedProofList(text) {
  const reported = text.match(/^(?:أما\s+)?(?:أدلة|حجج)\s+(.+?)،\s*[وف]?(?:ذكر|أورد|ساق|عرض)\s+([^،:]+?)\s+(?:منها\s+)?دليلين[:：]$/u);
  if (reported) return { name:reported[2], claim:reported[1] };
  const direct = text.match(/^[وف]?(?:ذكر|أورد|ساق|عرض)\s+([^،:]+?)\s+دليلين\s+على\s+([^،:]+)[:：]$/u);
  return direct ? { name:direct[1], claim:direct[2] } : null;
}

function pageListsTwoProofs(item, claim) {
  const obligation = deaccent(claim).match(/^(?:القائلين\s+ب)?وجوب\s+(ال[\p{L}]+)(?:\s+(.+))?$/u);
  if (!obligation) return false;
  const action = foldWords(obligation[1]), qualifier = foldWords(obligation[2] || '');
  const lines = String(item.text).split(/\r?\n/u).map(line => deaccent(line).trim()).filter(Boolean);
  for (let i=0; i+2<lines.length; i++) {
    const heading = foldWords(lines[i]);
    if (!/^(?:حجه|حجج|ادله) /u.test(heading) || !/[:：]$/u.test(lines[i]) ||
        /(?:^| )(?:لا|عدم|منع|استحباب|جواز|ليس)(?= |$)/u.test(heading)) continue;
    if (!/^(?:أولا|الأول|الدليل الأول)\s*[:：]\s*\p{L}/u.test(lines[i+1]) ||
        !/^(?:ثانيا|الثاني|الدليل الثاني)\s*[:：]\s*\p{L}/u.test(lines[i+2])) continue;
    const section = lines.slice(i,i+3).join('\n');
    if (!sentenceSupportedByText(claim,section) || !compatiblePolarity(claim,section)) continue;
    const literal = (' '+heading+' ').includes(' وجوب '+action+' ');
    const predicate = literal ? 'وجوب '+action : heading.match(/(?:^| )(بانه ي\p{L}+)(?= |$)/u)?.[1];
    if (!predicate) continue;
    if (!literal) {
      const verb = predicate.slice('بانه ي'.length), noun = action.slice(2);
      if (!verb || verb !== noun && !(noun.endsWith('اء') && /[وي]$/u.test(verb) && noun.slice(0,-2) === verb.slice(0,-1))) continue;
    }
    const positive = new RegExp('(?:^| )(?:(?:وجوب|يجب|تجب|يلزم|تلزم|يلزمه|تلزمه) '+action+'|'+action+' (?:واجب|واجبه|لازم|لازمه))(?= |$)','u');
    const provesObligation = section.split(/[،؛:.!؟\n]/u).some(clause => {
      const words = foldWords(clause);
      return positive.test(words) && !/(?:^| )(?:لا|لم|لن|ليس|عدم)(?= |$)/u.test(words);
    });
    if (!provesObligation) continue;
    const scope = heading.slice(heading.indexOf(predicate)+predicate.length).replace(/(?:^| )ما يلي$/u,'').trim();
    if (qualifier === scope) return true;
    // An omitted subject is recoverable only with the same complete remaining condition
    // at the heading and the actual subject in one of this heading's two arguments.
    const omitted = /^(ولو كان) (ال\p{L}+) (.+)$/u.exec(qualifier);
    if (omitted && scope === omitted[1]+' '+omitted[3] &&
        foldWords(section).split(' ').some(w=>stemWord(w) === stemWord(omitted[2]))) return true;
  }
  return false;
}

function markNamedSource(raw, ctx, check, first) {
  if (!cc8On(ctx.env, 'BRAIND2_M1') || first.kind !== 'body' ||
    !['citation_required','school_not_supported','ruling_source_required'].includes(first.reason) ||
    refsIn(raw).length || !/[:：]$/u.test(raw)) return null;
  const lead = deaccent(raw).match(/^[وف]?(?:ذكر|قال)\s+(.+?)\s+أن(?:ه)?\s+([^.!؟؛:：]+)[:：]$/u);
  const counted = namedProofList(deaccent(raw));
  if (!lead && !counted) return null;
  const name = counted ? counted.name : lead[1];
  const named = cc8NamedOpened(name, ctx.opened);
  const owners = [...ctx.opened.entries()].filter(([, item]) =>
    named.byAuthor.has(item) && foldWords(cc8AuthorOf(item)) === foldWords(name) ||
    !counted && named.byTitle.has(item) && foldWords(cc8TitleOf(item)) === foldWords(name));
  const claim = foldWords(lead?.[2]);
  const matches = counted ? owners.filter(([,item]) => pageListsTwoProofs(item,counted.claim)) : owners.filter(([, item]) => String(item.text).split(/\r?\n/u).some(line => {
    if (!/[:：]\s*$/u.test(line)) return false;
    const heading = foldWords(line.replace(/^\s*\[[^\]\n]*[0-9٠-٩][^\]\n]*\]\s*/u, ''));
    return heading === claim || heading === claim + ' منها';
  }));
  if (matches.length !== 1) return null;
  const [ref] = matches[0];
  const marked = raw.replace(/[:：]$/u, end => ' [[' + ref + ']]' + end);
  const result = check(marked);
  return result.ok ? {raw:marked,result,steps:[{rule:'M1',how:'named_source',ref,old:[]}]} : null;
}

export function anchorParagraph(raw, ctx, check, first = null) {
  const original = first || check(raw);
  const named = markNamedSource(String(raw).trim(),ctx,check,original);
  if (named) return named;
  const evidence = markVerseArgument(String(raw).trim(),ctx,check,original);
  if (evidence) return evidence;
  const h1 = ruleH1On(ctx.env), h2 = ruleH2On(ctx.env);
  if (!h1 && !h2) return null;
  const walk = (value, result, steps) => {
    if (result.ok) return steps.length ? { raw: value, result, steps } : null;
    if (steps.length >= 4 || result.kind === 'offer') return null;
    let candidates = [];
    if (h1 && result.reason === 'quote_not_on_cited_source') candidates = cc8H1Candidates(value, ctx);
    else if (h2 && result.reason === 'quran_not_canonical') candidates = cc8H2Candidates(value, ctx);
    for (const c of candidates) {
      const next = check(c.text);
      const done = walk(c.text, next, [...steps, { rule: c.rule, how: c.how, ref: c.ref, old: c.old, ...(c.cut ? { cut: c.cut } : {}) }]);
      if (done) return done;
    }
    return null;
  };
  const value = String(raw || '').trim();
  return walk(value, original, []);
}

// -- ORDER CC8, rule H4 (BRAIND2_H4): THE SENTENCE, NOT THE PARAGRAPH -----------------------------------------------------------------
// MEASURED (m-classes.md table 7, m-h4.md): of the 65 body paragraphs the 29 replays removed whole at the base, 33 (in 20 answers) hold
// one to three citation groups the full check refuses and a rest it passes as a body (7 more hold no failing group: they were removed
// for their place). A paragraph whose last repair failed is no longer removed whole when a part of it stands: the citation groups the
// check refuses go, the rest stays in the writer's own words and order. No word of what is kept changes.
// What is left must not lean on what the reader no longer sees:
//  - a group goes whole, with its marks, and only where the writer's own punctuation closes a clause before it (a full stop, a comma,
//    a semicolon: not a colon, which announces it); where none does, the group before it goes too;
//  - what follows a removed group stays only when it starts a new sentence and does not lean on what stood before it by F3's own test
//    (f3OpeningLeans: the conjunction joined to its first word, a complementizer, a bare pronoun, a demonstrative or a back-pointer in
//    its first clause); else it goes with it. MEASURED on the removed paragraphs: with no such test an inference stays under a text it
//    was not drawn from (R4-Q9 p4: "the way it shows this" after the hadith it spoke of was removed; R5-Q11-B p4: "this meaning");
//  - the same holds for the opening when the paragraph's first group went;
//  - a removed group that opens on an adversative ("but", "rather", "except that") corrected or limited the group before it: that
//    group goes with it. MEASURED (R5-SIB-HADITH2 p11): the kept half said a chain was graded good; the half the check refused, opening
//    on "but", said the annotator judged the wording unknown and the grader himself faulted it -- half a judgement is not kept;
//  - a kept group that announces a count before a colon (E7's cardinals: "by three proofs:") while a group after it goes would promise
//    more than the reader gets (R5-SIB-MEDICAL-B p11): removed as before.
// Where the cut ends the paragraph on a mark with no stop, a full stop closes it (punctuation only; no word is added).
// The check alone says which groups go (the fewest whose removal makes it pass); what is left must then pass the door a repaired
// paragraph passes (`door`: the same check, the kind, the numbering in its place) as a body. Otherwise null: removed as before.
/** Rule H4 (BRAIND2_H4, default on; off: the tree before it). */
export const ruleH4On = (env = process.env) => cc8On(env, 'BRAIND2_H4');
// table 7: the chain of failing groups never passed 3 (1 in 49 paragraphs, 2 in 7, 3 in 1); the removed paragraphs hold 1 to 9 groups
const CC8_H4_MAX_FAILING = 3;
const CC8_H4_MAX_GROUPS = 16;
const CC8_H4_MAX_TRIALS = 300;
const CC8_H4_SENTENCE_END = /[.!?\u061f\n]/u;
const CC8_H4_CLAUSE_END = /[.!?\u061f\n\u060c\u061b,;]/u;
const CC8_H4_LEAD = /^[\s.!?\u061f\u060c\u061b,;:]+/u;

// grammar, not subject words: the particles that open a correction or a limit of what stands before them
const CC8_H4_ADVERSATIVE = new Set(['\u0644\u0643\u0646', '\u0644\u0643\u0646\u0647', '\u0644\u0643\u0646\u0647\u0627', '\u0644\u0643\u0646\u0647\u0645', '\u0628\u0644'].map(w => normalizeArabic(w)));
const CC8_H4_EXCEPT = new Set(['\u063a\u064a\u0631', '\u0625\u0644\u0627', '\u0628\u064a\u062f'].map(w => normalizeArabic(w)));
const CC8_H4_THAT = normalizeArabic('\u0623\u0646');
function cc8OpensAdversative(piece) {
  const w = f3Words(String(piece).replace(CC8_H4_LEAD, ''));
  const first = w[0] || '';
  const bare = first.length > 3 ? first.replace(/^[\u0648\u0641]/u, '') : first;
  if (CC8_H4_ADVERSATIVE.has(first) || CC8_H4_ADVERSATIVE.has(bare)) return true;
  return (CC8_H4_EXCEPT.has(first) || CC8_H4_EXCEPT.has(bare)) && String(w[1] || '').startsWith(CC8_H4_THAT);
}
// a count announced before a colon, outside quotations (E7's own cardinals and its reading of a joined particle)
function cc8AnnouncesCount(piece) {
  const isCardinal = x => E7_CARDINALS.some(([c]) => c === x);
  for (const sentence of String(piece).replace(REF_GROUP, ' ').replace(E7_QUOTED, ' ').split(/[.!?\u061f\n]/u)) {
    const at = sentence.search(/[:\uff1a]/u);
    if (at >= 0 && e7Words(sentence.slice(0, at)).some(w => isCardinal(e7Bare(w, isCardinal)))) return true;
  }
  return false;
}

// The citation groups of a paragraph as the pieces H4 may remove: each group with its marks; words after the last marks are one piece
// with the group before them when the check reads them together (citationGroups), else a piece of their own.
function cc8H4Units(value, ctx) {
  const spans = cc8GroupSpans(value, ctx);
  const units = [];
  for (const s of spans) {
    if (!s.markers && units.length && s.reads.length) units[units.length - 1].end = s.end;
    else units.push({ start: s.start, end: s.end });
  }
  const last = units.length ? units[units.length - 1].end : 0;
  for (const u of units) {
    const piece = value.slice(u.start, u.end);
    const words = piece.replace(REF_GROUP, ' ').trim();
    u.piece = piece;
    u.head = words[0] || '';
    u.tail = words[words.length - 1] || '';
    u.leans = f3OpeningLeans(piece.replace(CC8_H4_LEAD, '')).length > 0;
    u.adversative = cc8OpensAdversative(piece);
    u.announces = cc8AnnouncesCount(piece);
  }
  return { units, closing: value.slice(last) };
}

/**
 * ORDER CC8, rule H4: the part of a paragraph that stands when its last repair has failed. `check` is the turn's own paragraph check;
 * `door` is the turn's door for a repaired paragraph. Returns { raw, result, removed, of } -- the kept groups in their order and their
 * own words, the door's result for them, the indexes of the groups removed, the count of groups -- or null (removed as before).
 */
export function keepPassingPart(raw, ctx, check, door = null) {
  if (!ruleH4On(ctx?.env)) return null;
  const value = String(raw || '').trim();
  if (!value) return null;
  const { units, closing } = cc8H4Units(value, ctx);
  const n = units.length;
  if (n < 2 || n > CC8_H4_MAX_GROUPS) return null;
  if (check(value).ok) return null; // nothing the check refuses: the paragraph was removed for its place, not for a group
  const clauseEnds = i => CC8_H4_CLAUSE_END.test(units[i].head) || CC8_H4_CLAUSE_END.test(units[i - 1].tail);
  const sentenceStarts = i => CC8_H4_SENTENCE_END.test(units[i].head) || CC8_H4_SENTENCE_END.test(units[i - 1].tail);
  // what leans on a removed group, or would be cut inside a clause, goes with it
  const closed = base => {
    const out = new Set(base);
    for (let changed = true; changed;) {
      changed = false;
      for (let i = 1; i < n; i++) {
        if (out.has(i) && !out.has(i - 1) && (!clauseEnds(i) || units[i].adversative)) { out.add(i - 1); changed = true; }
        if (!out.has(i) && out.has(i - 1) && (!sentenceStarts(i) || units[i].leans)) { out.add(i); changed = true; }
      }
    }
    return out;
  };
  const textOf = out => {
    let kept = units.filter((_, i) => !out.has(i)).map(u => u.piece).join('');
    if (out.has(0)) kept = kept.replace(CC8_H4_LEAD, '');
    const end = kept.replace(REF_GROUP, ' ').trim().slice(-1);
    if (closing.trim() && !CC8_H4_CLAUSE_END.test(end) && end !== ':') kept += closing;
    else if (out.has(n - 1) && end && !CC8_H4_CLAUSE_END.test(end) && end !== ':') kept = kept.trim() + '.';
    return kept.trim();
  };
  let trials = 0, passedCheck = false;
  const attempt = base => {
    if (trials >= CC8_H4_MAX_TRIALS) return null;
    trials++;
    // the check alone says which groups go
    const bare = textOf(new Set(base));
    if (!/\p{L}/u.test(bare.replace(REF_GROUP, ' ')) || !check(bare).ok) return null;
    passedCheck = true;
    const out = closed(base);
    if (out.size >= n) return null;
    const kept = textOf(out);
    if (!/\p{L}/u.test(kept.replace(REF_GROUP, ' ')) || e8EndsAsLeadIn(kept)) return null;
    if (units.some((u, i) => !out.has(i) && u.announces && [...out].some(j => j > i))) return null;
    const checked = out.size === base.length ? null : check(kept);
    if (checked && (!checked.ok || (checked.kind || 'body') !== 'body')) return null;
    const result = door ? door(kept) : (checked || check(kept));
    if (!result?.ok || (result.kind || 'body') !== 'body') return null;
    return { raw: kept, result, removed: [...out].sort((a, b) => a - b), of: n };
  };
  const better = (a, b) => !b || a.removed.length < b.removed.length || (a.removed.length === b.removed.length && a.raw.length > b.raw.length);
  const walk = (size, from, base) => {
    if (base.length === size) return attempt(base);
    let best = null;
    for (let i = from; i < n; i++) {
      const got = walk(size, i + 1, [...base, i]);
      if (got && better(got, best)) best = got;
    }
    return best;
  };
  for (let size = 1; size <= Math.min(CC8_H4_MAX_FAILING, n - 1); size++) {
    const best = walk(size, 0, []);
    if (best || passedCheck) return best; // the fewest groups the check asks for, or nothing
  }
  return null;
}

// -- ORDER CC8, rule H5 (BRAIND2_H5): A BOUND ON REPAIRS (P2-06) --------------------------------------------------------------------
// MEASURED (m-classes.md section 9), repair + seam calls of one turn on the 29 replays at the base, sorted:
//   4 4 5 5 5 7 8 8 8 9 10 10 10 11 11 13 13 13 13 13 14 14 14 14 16 16 16 18 21   (254 repair + 69 seam)
// 24 of the 29 turns make 14 calls or fewer, none makes 15, 5 make 16 to 21; the same 29 answers as they ran live made 3 to 16, and
// 28 of them 15 or fewer. THE BUDGET STANDS ON THE EMPTY STEP OF THE DISTRIBUTION: 15. The ordinary turn never meets it; the tail does.
/** Rule H5 (BRAIND2_H5, default on; off: the tree before it). */
export const ruleH5On = (env = process.env) => cc8On(env, 'BRAIND2_H5');
/** The repair and seam calls one turn may make (rule H5). */
export const CC8_H5_BUDGET = 15;
