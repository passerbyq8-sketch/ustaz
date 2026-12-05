import { normalizeForCompare, serverOwnedBlock } from '../full-fatwa.js';
import { normalizeArabic } from '../route-classify.js';
import { carriesGradeClaim, collectionsNamed, nameStatesRuling, propheticAscriptionOf, researcherSchoolOnPage, rowCollectorsFor, rowGradeClaims, schoolsNamed } from '../bw2-units.js';
import { findQuranAll, quranRunsIn } from '../frozen-text.js';
import { findTargets, parentheticalSlot, sourceNarrationTails } from '../takhrij.js';
import { ladderRowFor } from '../takhrij-ladder.js';
import { frameNamesProphet, reviewAnswer, sentenceSupportedByText } from '../output-reviewer.js';
import { b2NoLinkSourceLine, b2RowCollectorWords, B2_SCHOLAR_OFFER_FORM } from '../braind-b2.js';
import { pickBookCards, pickReaderCards, reviewerEvidence } from '../free-brain/loop.js';
import { authorRoleOf } from '../free-brain/compiled-fatwa-books.js';
import { schoolOfRow } from '../madhhab-books.js';
import { compatiblePolarity } from '../citation-section.js';
import { researcherLiveOn, researcherChecksOn, researcherWireOn, researcherNarrationOn, researcherLeadOn } from './instructions.js';

const REF = /\[\[(\d+)\]\]/gu;
const REF_GROUP = /\[\[\d+\]\](?:[ \t]*\[\[\d+\]\])*/gu;
const QUOTES = /«([^«»]+)»|“([^“”]+)”|"([^"\n]+)"|‘([^‘’]+)’|'([^'\n]+)'/gu;
const MARKUP = /[<>\[\]`]|&(?:lt|gt|#\w+);|(?:https?:\/\/|@@)|[\u0000-\u0008\u000b\u000c\u000e-\u001f\u202a-\u202e\u2066-\u2069]/iu;
const DIVINE = /(?:[وف]?(?:قال|يقول)\s+(?:الله(?:\s+(?:تعالى|عز وجل|سبحانه(?: وتعالى)?))?|تعالى|سبحانه)|[وف]?(?:قوله|لقوله|بقول)\s+(?:تعالى|سبحانه|عز وجل)|الآية\s*[:：])/u;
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

function itemSupportsSentenceSchool(sent, school, item) {
  if (item?.kind !== 'lib_book') return false;
  if (researcherSchoolOnPage(sent, school, item.row, item.text)) return true;
  const text = String(item.text || '');
  if (!sentenceSupportedByText(sent, text)) return false;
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

function schoolSupported(claim, items, ctxEnv) {
  const checksOn = researcherChecksOn(ctxEnv);
  return [...schoolsNamed(claim)].every(school => {
    if (items.some(item => item.kind === 'lib_book' && researcherSchoolOnPage(claim,school,item.row,item.text))) return true;
    if (!checksOn) return false;
    const sentences = claim.split(/[.!؟؛\n]+/u).map(s => s.trim()).filter(s => s && schoolsNamed(s).has(school));
    return sentences.length > 0 && sentences.every(sent => items.some(item => itemSupportsSentenceSchool(sent, school, item)));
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

const verseToken = ref => '[[' + ref + ']]';
function canonicalVerse(text, verseItems) {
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

function gradeSupported(grade, proof, rows, matn) {
  if (proof && gradeName(grade.verb) === deaccent(proof.grade) && normalizeArabic(grade.owner) === normalizeArabic(proof.gradedBy)) return true;
  return rows.some(item => {
    const id = String(item.row?.subjectId || item.row?.recordId || '').match(/^FC-\d+/u)?.[0];
    return ladderRowFor(id)?.grader && rowGradeClaims(item.text,matn).some(g => g.verb === grade.verb && normalizeArabic(g.owner) === normalizeArabic(grade.owner));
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
const NON_NARRATION_PROPHET_NOUN_RE = /(?:مراد|بمسحه|مسحه|بفعله|فعله|وضوء|فعل|سنه|هدي|ترك)\s+(?:النبي|رسول\s+الله|صلى\s+الله|عليه\s+الصلاه|عليه\s+السلام)/u;
const JURIST_CLAUSE_BREAK_RE = /[،؛.]\s*(?:[وف]?(?:وجه\s+ثالث|وجه\s+ثان|وهذا\s+الوضوء|ولو\s+أن\s+الراوي|فمن\s+أوجبهما|وقرره|ونقل\s+عن))\b/u;

function isGenuineNarrationTarget(value, t) {
  const rawSlice = t.leadStart < t.start ? value.slice(t.leadStart, t.start) : value.slice(Math.max(0, t.start - 28), t.start);
  const afterClosedQuote = rawSlice.replace(/^[\s\S]*[»”"]/u, '');
  const lead = deaccent(afterClosedQuote);
  if (!NARRATION_SPEECH_LEAD_RE.test(lead)) return false;
  if (NON_NARRATION_PROPHET_NOUN_RE.test(normalizeArabic(afterClosedQuote)) && !/(?:قال|يقول|قوله|لقوله|بقوله)\s*(?:صلى\s+الله\s+عليه\s+وسلم\s*|عليه\s+السلام\s*|ﷺ\s*)?[:«"']?\s*$/u.test(lead)) return false;
  if (JURIST_CLAUSE_BREAK_RE.test(lead)) return false;
  if (t.unquoted && /^(?:هل\s+هي|أم\s+هي|أنه\s+كان\s+يمسح)/u.test(deaccent(t.matn).trim())) return false;
  return true;
}

function checkedNarrations(value, items, proofs, ctxEnv) {
  const checksOn = researcherChecksOn(ctxEnv);
  const narrOn = researcherNarrationOn(ctxEnv);
  const rawTargets = findTargets(value,{unquoted:true}).targets.filter(t => t.kind === 'prose' && !t.head);
  const targets = narrOn ? rawTargets.filter(t => isGenuineNarrationTarget(value, t)) : rawTargets;
  const outside = value.replace(QUOTES,' ');
  const ascribed = propheticAscriptionOf(value) !== null
    || (checksOn ? DIRECT_UNBACKED_PROPHET_RE.test(deaccent(outside))
      : frameNamesProphet(outside) && /(?:ينسب|نسب|يروى|يروي|عن|ثبت|أمر|نهى|أخبر|أوصى|يقول|قال)/u.test(deaccent(outside)));
  if (!targets.length) {
    if (ascribed) return { reason:'collector_not_proved' };
    if (carriesGradeClaim(value) || GRADE_WORD.test(deaccent(outside)) && /(?:حديث|الخبر|الرواية|الإسناد)/u.test(outside)) return { reason:'grade_not_proved' };
    return { text:value, ordinary:value, count:0 };
  }
  const inserts = [];
  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    const next = targets[i+1];
    const proof = proofs.find(p => p?.collector && (deaccent(p.matn) === deaccent(t.matn) || (checksOn && foldWords(p.matn) === foldWords(t.matn))));
    const rows = items.filter(item => item.kind !== 'verse' && exact(t.matn, item.text, checksOn));
    const names = unique([
      ...rows.flatMap(item => rowCollectorsFor(item.text,t.matn)),
      ...(checksOn ? rows.flatMap(item => footnoteCollectorsFor(item.text, t.matn)) : []),
    ]);
    if (!proof && !names.length) return { reason:'collector_not_proved' };
    const hasGrade = !!(proof?.grade && proof.gradedBy);
    const authority = proof ? proofWords(proof) : b2RowCollectorWords(names);
    const bounds = value.slice(t.leadStart,next?.leadStart).replace(QUOTES,' ');
    const gradeContext = deaccent(t.unquoted ? value.slice(t.end,next?.leadStart) : bounds).replace(/صحيح (?:البخاري|مسلم)/gu,'');
    const stated = rowGradeClaims(gradeContext);
    let collectorContext = bounds;
    if (carriesGradeClaim(gradeContext) || GRADE_WORD.test(gradeContext)) {
      // An unowned adjective, or any additional grade/owner outside the
      // recognized pairs, cannot inherit a neighboring narration's grade.
      let rest = gradeContext;
      for (const g of stated) {
        if (!gradeSupported(g,proof,rows,t.matn)) return { reason:'grade_not_proved' };
        rest = rest.replace(g.verb,'');
        collectorContext = deaccent(collectorContext).replace(g.verb + ' ' + g.owner,'');
      }
      if ((!stated.length || GRADE_WORD.test(rest)) && !(hasGrade && exact(proof.gradedBy,rest) && exact(proof.grade,rest)
        && !GRADE_WORD.test(rest.replace(proof.grade,'').replace(proof.gradedBy,'')))) return { reason:'grade_not_proved' };
    }
    const credits = collectionsNamed(collectorContext);
    const approved = researcherLiveOn(ctxEnv)
      ? unique([...(proof ? collectionsNamed(proof.collector,true) : []), ...names])
      : (proof ? collectionsNamed(proof.collector,true) : names);
    if (credits.some(c => !approved.some(a => normalizeArabic(c) === normalizeArabic(a)))) return { reason:'collector_not_proved' };
    const tails = [...(proof?.narrationTails || []), ...rows.flatMap(item => sourceNarrationTails(item.text,t.matn))];
    const slot = parentheticalSlot(value,t,next?.leadStart ?? -1,tails,items.map(item => item.title));
    if (!slot || MARKUP.test(authority) || hasGrade && (MARKUP.test(proof.gradedBy) || MARKUP.test(proof.grade))) return { reason:'collector_not_proved' };
    const owner = hasGrade && authority !== proof.collector && !stated.length && !exact(proof.gradedBy,gradeContext)
      ? '، والحكم عليه في ' + proof.gradedBy.split('، ').join(' و') + ': ' + proof.grade : '';
    inserts.push({ at:slot.at, words:' (' + authority + ')' + owner });
  }
  let text = value;
  let ordinary = value;
  for (const t of [...targets].reverse()) ordinary = ordinary.slice(0,t.leadStart) + ' ' + ordinary.slice(t.end);
  if (propheticAscriptionOf(ordinary) !== null) {
    const ordCollectors = narrOn ? collectionsNamed(ordinary) : [];
    const ordBacked = narrOn && ordCollectors.length > 0 && ordCollectors.every(c =>
      items.some(it => it.kind !== 'verse' && collectionsNamed(it.text).some(ic => normalizeArabic(ic) === normalizeArabic(c))));
    if (!ordBacked) return { reason:'collector_not_proved' };
  }
  for (const entry of inserts.reverse()) text = text.slice(0,entry.at) + entry.words + text.slice(entry.at);
  return { text, ordinary, count:targets.length };
}

const absence = value => /(?:^|[\s،؛.])[وف]?لم (?:أقف|أجد|أعثر|أظفر) (?:في|على|بـ)/u.test(deaccent(value));

const PLAIN_LEAD_HEAD_RE = /^(?:[وف]?(?:أدلة|دليل|حجة|حجج|وجه|وجوه|أوجه|بيان|تفصيل|فرع|مسألة|تنبيه|خلاصة|تمهيد|سبب\s+الخلاف|تحرير\s+محل\s+النزاع))(?=\s|$)/u;

export function checkParagraph(raw, ctx = {}) {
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
  if (!value || MARKUP.test(visible) || /(?:&(?:lt|gt);|\]\[)/iu.test(value)) return fail('draft_markup');
  if (drawn.length !== refs.length || [...value.matchAll(REF)].some(m => String(Number(m[1])) !== m[1] || Number(m[1]) < 1)) return fail('unopened_ref');
  const verseOnly = refs.length && refs.every(ref => ctx.opened.get(ref).kind === 'verse') && !/[^\s.!؟،؛]/u.test(visible);
  if (!verseOnly && !arabicProse(visible)) return fail('arabic_required');
  if (ctx.scope?.rejects?.(visible)) return fail('out_of_scope');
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
  let text = '';
  for (const group of citationGroups(value, ctx)) {
    const items = group.refs.map(n => ctx.opened.get(n));
    const piece = group.value;
    if (!/\p{L}/u.test(piece) && !items.length) { text += piece; continue; }
    const verse = canonicalVerse(piece,items.filter(item => item.kind === 'verse'));
    if (verse.reason) return fail(verse.reason);
    const quotes = quoteSpans(verse.text);
    if (/[«»“”"‘’']/u.test(verse.text.replace(QUOTES,''))) return fail('quote_not_on_cited_source');
    for (const q of quotes) {
      if (!items.some(item => item.kind !== 'verse' && exact(q.text, item.text, researcherChecksOn(ctx.env)))
        && (items.length || !proofs.some(p => p?.collector && (deaccent(q.text) === deaccent(p.matn) || (researcherChecksOn(ctx.env) && foldWords(q.text) === foldWords(p.matn)))))) return fail('quote_not_on_cited_source');
    }
    if (!schoolSupported(verse.text, items, ctx.env)) return fail('school_not_supported');
    if (unsupportedCompilerAttribution(verse.text,items,ctx.mode)) return fail('compiler_attribution_not_proved');
    const narration = checkedNarrations(verse.text,items,proofs,ctx.env);
    if (narration.reason) return fail(narration.reason);
    const outsideQuotes = narration.ordinary.replace(QUOTES,' ');
    if (nameStatesRuling(normalizeArabic(outsideQuotes)) && !items.some(item => item.kind !== 'verse'
      && sentenceSupportedByText(verse.text,item.text))) return fail('ruling_source_required');
    if (!items.length && !narration.count && !(refs.length && absence(verse.text) && !CLAIM.test(deaccent(verse.text)))) return fail('citation_required');
    text += narration.text + group.markers;
  }
  return pass(text);
}

const COMMON = new Set(('من في عن الى علي هذا هذه ذلك فيه بها وهو وهي كان يكون فان ان اذا قال يقول ورد ذكر نص كتاب المصدر القول ' +
  'عند اهل العلم الفقهاء الراجح المساله حكم يجب وجوب يجوز لا فلا الله النبي عليه وسلم صلي الحديث رواه').split(' '));
function significant(value) {
  return new Set(normalizeArabic(value).split(' ').map(w => w.replace(/^[وف](?=ال)/u,'').replace(/^ال/u,''))
    .filter(w => w.length >= 3 && !COMMON.has(w) && !COMMON.has('ال' + w)));
}

export function downgradeParagraph(raw, failure, ctx = {}) {
  const failed = { ok:false, reason:'no_supported_replacement', refs:failure?.refs || [], text:String(raw || ''), kind:failure?.kind || 'body' };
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
  // Keep the existing server-created full-text expansion. Only text outside
  // it is escaped; its base64 retains the publication's original bytes.
  const expansion = /\n(<fatwafull matn="[A-Za-z0-9+/=]+">[^<>]*<\/fatwafull>)$/u.exec(block);
  block = expansion ? sourcePlain(block.slice(0,expansion.index)) + '\n' + expansion[1] : sourcePlain(block);
  const source = row.url && ctx.cards?.buildSourceTag ? pickReaderCards([row],1,ctx.cards.buildSourceTag)[0]?.tag : '';
  const line = source || sourcePlain(b2NoLinkSourceLine(row,ctx.env || {}));
  if (!line) throw new Error('researcher_fatwa_source_unavailable');
  return block + '\n\n' + line;
}

export function renderParagraph(checked, ctx, deliveredSet = new Set()) {
  if (!checked?.ok) throw new Error('researcher_unchecked_paragraph');
  const blocks = [];
  const pending = [];
  let text = checked.text.replace(REF,(_mark,digits) => {
    const ref = Number(digits);
    const item = ctx.opened?.get(ref);
    if (!item) throw new Error('researcher_unopened_ref');
    if (item.kind === 'verse') {
      if (![item.sura,item.aya].every(n => Number.isInteger(n) && n > 0) || !item.text) throw new Error('researcher_verse_unavailable');
      return '<verse surah_num="' + item.sura + '" ayah="' + item.aya + '"></verse>';
    }
    if (!deliveredSet.has(ref) && !pending.includes(ref)) {
      const tag = item.kind === 'fatwa' ? fatwaWire(item,checked,ctx)
        : item.kind === 'lib_book' && ctx.cards?.buildBookTag ? pickBookCards([{...item.row,kind:'lib_book',text:item.text}],1,ctx.cards.buildBookTag)[0]?.tag : '';
      if (!tag) throw new Error('researcher_source_card_unavailable');
      blocks.push(tag);
      pending.push(ref);
    }
    return '';
  }).replace(/[ \t]+([.!؟،؛])/gu,'$1').replace(/[ \t]{2,}/gu,' ').trim();
  if (blocks.length) text = [text,...blocks].filter(Boolean).join('\n\n');
  for (const ref of pending) deliveredSet.add(ref);
  return text;
}
