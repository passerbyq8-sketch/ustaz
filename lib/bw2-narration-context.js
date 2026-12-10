// lib/bw2-narration-context.js -- ADDENDUM 1 to ORDER CODEX RESEARCHER (2026-12-05), rule D6:
// Direct Prophetic speech stays an attribution when a jurist quotes it, even if another
// sentence or quotation in the paragraph names a collector for another narration.
import { foldArabic, proseSpans, storedFatwaRanges, tolerant } from './takhrij.js';
import { b2SourceBook } from './braind-b2.js';
import { isCompanionName } from './output-reviewer.js';
import { classifyFrozenPhrase } from './frozen-text.js';
import { normalizeReaderMarks } from './full-fatwa.js';

export const narrationContextOn = (env = process.env) => String(env?.BRAIND2_D6 ?? '').trim().toLowerCase() !== 'off';
export const narrationContextG7On = (env = process.env) => String(env?.BRAIND2_G7 ?? '').trim().toLowerCase() !== 'off';
export const ruleJ1On = (env = process.env) => String(env?.BRAIND2_J1 ?? '').trim().toLowerCase() !== 'off';
export const ruleJ2On = (env = process.env) => String(env?.BRAIND2_J2 ?? '').trim().toLowerCase() !== 'off';
export const ruleJ3On = (env = process.env) => String(env?.BRAIND2_J3 ?? '').trim().toLowerCase() !== 'off';
export const ruleJ4On = (env = process.env) => String(env?.BRAIND2_J4 ?? '').trim().toLowerCase() !== 'off';
export const ruleJ5On = (env = process.env) => String(env?.BRAIND2_J5 ?? '').trim().toLowerCase() !== 'off';
export const ruleK1On = (env = process.env) => String(env?.BRAIND2_K1 ?? '').trim().toLowerCase() !== 'off';
export const ruleK2On = (env = process.env) => String(env?.BRAIND2_K2 ?? '').trim().toLowerCase() !== 'off';
export const ruleK3On = (env = process.env) => String(env?.BRAIND2_K3 ?? '').trim().toLowerCase() !== 'off';
export const ruleK4On = (env = process.env) => String(env?.BRAIND2_K4 ?? '').trim().toLowerCase() !== 'off';
// ORDER GEMINI R5 (OP5), rule K4B: the brief writer's slice is three different sources (lib/braind-b2.js b2BriefGiven).
export const ruleK4BOn = (env = process.env) => String(env?.BRAIND2_K4B ?? '').trim().toLowerCase() !== 'off';
// ORDER GEMINI R5 (OP5), rule K4C: the brief slice holds the stored fatwa the judge called the reader's own question (lib/braind-b2.js b2BriefGiven).
export const ruleK4COn = (env = process.env) => String(env?.BRAIND2_K4C ?? '').trim().toLowerCase() !== 'off';
// ORDER GEMINI R5 (OP5), rule K3B: a narration's collector is named once, and a wording «raised» (مرفوعًا) is the Prophet's (lib/researcher/paragraphs.js).
export const ruleK3BOn = (env = process.env) => String(env?.BRAIND2_K3B ?? '').trim().toLowerCase() !== 'off';
// ORDER CURE R6 (CC6), cure E1: the owner's option A of 8 December -- the sources of a section stand under that section
// (detailed and scholar: lib/researcher/paragraphs.js renderParagraph); a brief answer's cards stand under the whole answer
// (lib/bw2-units.js emitCards). Off: every card goes out under the paragraph or unit that first cites it, as before.
export const ruleE1On = (env = process.env) => String(env?.BRAIND2_E1 ?? '').trim().toLowerCase() !== 'off';
// ORDER CURE R6 (CC6), cure E2: one card per book in a list of sources (editions of one work: one card, or the two standing
// together), one head <<#nS AlftwY#>> per answer, and the full-text button alone when the paragraph quotes the stretch already.
export const ruleE2On = (env = process.env) => String(env?.BRAIND2_E2 ?? '').trim().toLowerCase() !== 'off';
// ORDER CURE R6 (CC6), cure E3: a fatwa excerpt is whole sentences that stand alone, with no dots at its edges, and holds no
// Prophetic wording with no collector (lib/full-fatwa.js standingExcerpt; lib/bw2-units.js e3WithoutUncredited).
export const ruleE3On = (env = process.env) => String(env?.BRAIND2_E3 ?? '').trim().toLowerCase() !== 'off';
// ORDER CURE R6 (CC6), cure E4: a collector the writer names right after the [[n]] mark that closes a quoted wording is that
// wording's credit; the server reads it before it adds its own (lib/researcher/paragraphs.js creditsAcrossMarks).
export const ruleE4On = (env = process.env) => String(env?.BRAIND2_E4 ?? '').trim().toLowerCase() !== 'off';
// ORDER CURE R6 (CC6), cure E5: the same question asked in other words is no narrower question (#16); a one-school turn
// gives no other school's ruling (#17); the takhrij head names the collector a pinned row names (#18).
export const ruleE5On = (env = process.env) => String(env?.BRAIND2_E5 ?? '').trim().toLowerCase() !== 'off';
// ORDER CURE R6 (CC6), cure E7 (#8): the researcher writers number views by headings only, announce no count, and a paragraph whose
// numbering does not hold against the headed views is repaired (lib/researcher/paragraphs.js e7NumberingAt).
export const ruleE7On = (env = process.env) => String(env?.BRAIND2_E7 ?? '').trim().toLowerCase() !== 'off';
// ORDER CURE R6 (CC6), cure E8 (#10, #13): the seam stops at a heading and is asked when a paragraph that opens its section opens on a
// connective; a paragraph a repair or the seam wrote does not repeat another; the writer quotes a source sentence once.
export const ruleE8On = (env = process.env) => String(env?.BRAIND2_E8 ?? '').trim().toLowerCase() !== 'off';
// ORDER CURE R6 (CC6), cure E9 (#14): research opens a page that states the cause of the dispute; where none is found the scholar
// answer says plainly that the sources read do not state it.
export const ruleE9On = (env = process.env) => String(env?.BRAIND2_E9 ?? '').trim().toLowerCase() !== 'off';
// ORDER CURE R6 (CC6), cure E10 (P5, Q15): for a question on views or a contemporary question, research searches a second time with the
// field's established term and with the name of the council or academy, formed by understanding the question.
export const ruleE10On = (env = process.env) => String(env?.BRAIND2_E10 ?? '').trim().toLowerCase() !== 'off';
// ORDER CURE R6 (CC6), cure E11 (P4 of the diagnosis, speed): the research notes cut at about 200 tokens, the K2 library pool at 6
// hits, paragraph 1 released without its seam when it passed, the judge given the old 6 top-circle fatwa rows, and the fatwa rows
// released on the instance's last passed store check when the fresh check is slower than the search. BRAIND2_E11=off: as before.
export const ruleE11On = (env = process.env) => String(env?.BRAIND2_E11 ?? '').trim().toLowerCase() !== 'off';
// ORDER CC7 (2026-12-09), cure F1: a verse is shown once in an answer and its card never stands inside a sentence -- the researcher's
// card goes after the sentence that cites it and a verse already shown gets its reference; the brief's quotation that repeats words
// shown above, or quotes whole a verse whose card the answer shows, is cut to the reference (lib/verse-shown.js). BRAIND2_F1=off: as before.
export const ruleF1On = (env = process.env) => String(env?.BRAIND2_F1 ?? '').trim().toLowerCase() !== 'off';
// ORDER CC7 (2026-12-09), cure F2: a book already listed above shows only its new page, and two cards of one book never stand side by
// side at a section's edge (lib/researcher/paragraphs.js composedSources). BRAIND2_F2=off: as before.
export const ruleF2On = (env = process.env) => String(env?.BRAIND2_F2 ?? '').trim().toLowerCase() !== 'off';
// ORDER CC7 (2026-12-09), cure F3: an opening that leans on what the reader does not see, and a cause heading over no cause, are asked
// again once (lib/researcher/paragraphs.js f3OpeningLeans / f3CauseHeadingUnheld, lib/researcher/turn.js). Off: as before.
export const ruleF3On = (env = process.env) => String(env?.BRAIND2_F3 ?? '').trim().toLowerCase() !== 'off';
// ORDER CC7 (2026-12-09), cure F4: in the brief tier the judge says which kept rows answer another question than the one asked, and
// they are not kept; the brief writer answers what was asked alone (lib/brief-asked.js, lib/before-writing-v2.js). Off: as before.
export const ruleF4On = (env = process.env) => String(env?.BRAIND2_F4 ?? '').trim().toLowerCase() !== 'off';
// ORDER CC7 (2026-12-09), cure F5: the brief answer's list of cards closes it -- the turn's own lines (the dispute line, a school's
// absence line, a hadith's not-found line, the referrals) stand above it (lib/before-writing-v2.js, lib/bw2-units.js closeList, lib/brief-list.js).
export const ruleF5On = (env = process.env) => String(env?.BRAIND2_F5 ?? '').trim().toLowerCase() !== 'off';
// ORDER CURE R6 (CC6), cure E6 (#19): a refused model call is recorded (status, closed error word) in the diagnostic document, and
// the researcher's refused call waits (the provider's own retry-after, bounded) and is tried once more (lib/provider-call.js).
export const ruleE6On = (env = process.env) => String(env?.BRAIND2_E6 ?? '').trim().toLowerCase() !== 'off';

export const CASE_BOUND_FATWA_RULE = 'إذا كان جوابُ الفتوى معلَّقًا على الواقعة الموصوفة في سؤالها أو محيلًا إليها (كقول المفتي: «ما دام الأمر كما وصفت» أو «إذا كان الحال كذلك» ونحوه)، فلا تنقل الحكمَ مجرّدًا فيتّسع فوق ما أراد المفتي؛ بل اذكر معه صورةَ الواقعة وقيودَها المذكورةَ في سؤال الفتوى بألفاظها.';

const forms = (...words) => '(?:' + words.map(tolerant).join('|') + ')';
const saying = forms('قال', 'يقول', 'قول', 'قوله');
const salutation = forms('صلى الله عليه وسلم', 'عليه الصلاة والسلام', 'عليه السلام', 'ﷺ');
const named = forms('النبي', 'الرسول', 'رسول الله') + '(?:\\s*' + salutation + ')?';
const namedWidened = forms('النبي', 'الرسول', 'رسول الله') + '(?:[\\s()\\-–—]*' + salutation + '[\\s()\\-–—]*)?';
const speaker = '(?:' + named + '|' + salutation + ')';
const speakerWidened = '(?:' + namedWidened + '|' + salutation + ')';
const nameWord = '[\\p{Script=Arabic}\\p{M}]+';
const addresseeWidened = '(?:\\s+' + forms('له', 'لها', 'لهم', 'لهما') + '|\\s+ل' + nameWord + '(?:\\s+(?:بن|ابن|بنت|أبي|أبو|ام|أم)\\s+' + nameWord + '){0,2})?';
const hadithOf = forms('حديث') + '\\s+(?<companion>' + nameWord + '(?:\\s+' + nameWord + '){0,6}?)'
  + '(?:\\s+' + forms('رضي الله عنه', 'رضي الله عنها', 'رضي الله عنهما') + ')?';
const frame = new RegExp('(?<![\\p{L}\\p{M}])[وف]?[بل]?(?:' + saying + '\\s+(?:' + forms('له', 'لها', 'لهم', 'لهما') + '\\s+)?' + speaker
  + '|' + named + '\\s+(?:' + forms('أنه', 'أن') + '\\s+)?' + saying
  + '|' + hadithOf + ')\\s*(?:(?:[:：]\\s*)|(?=[«“"]))', 'gu');
const frameWidened = new RegExp('(?<![\\p{L}\\p{M}])[وف]?[بل]?(?:' + saying + '\\s+(?:' + forms('له', 'لها', 'لهم', 'لهما') + '\\s+)?' + speakerWidened + addresseeWidened
  + '|' + namedWidened + '\\s+(?:' + forms('أنه', 'أن') + '\\s+)?' + saying + addresseeWidened
  + '|' + hadithOf
  + '|' + forms('الحديث', 'حديث', 'الخبر', 'الأثر') + '\\s*[:：]\\s*(?=[«“"(])'
  + ')\\s*(?:(?:[:：]\\s*)|(?=[«“"(]))', 'gu');
const denySpeech = /(?:^|\s)(?:لم|ما|لن|ليس\s+من)\s*$/u;
// ORDER GEMINI R5 (OP5), rule K3B: «رواه عبادة مرفوعًا: «…»», «عن ابن عمر مرفوعًا: «…»» -- a wording raised to the Prophet ﷺ (read only when asked: options.marfu)
const marfuFrame = new RegExp('(?<![\\p{L}\\p{M}])[وف]?[بل]?(?:ما\\s+)?(?:' + forms('رواه', 'روى', 'أخرجه', 'عن', 'حديث') + ')\\s+(?:' + nameWord + '\\s+){1,6}?'
  + '(?:' + forms('رضي الله عنه', 'رضي الله عنها', 'رضي الله عنهما') + '\\s+)?' + forms('مرفوعا', 'مرفوعًا', 'مرفوع') + '\\s*(?:(?:[:：]\\s*)|(?=[«“"(]))', 'gu');
const closing = { '«': '»', '“': '”', '"': '"' };
const stop = /[،,؛;.!؟?\n«»“”"﴿﴾(\[]/u;
const parenNonMatnRe = /^(?:صلي الله عليه وسلم|عليه الصلاه والسلام|عليه السلام|ﷺ|رضي الله عنه(?:م|ما|ا)?|رحمه الله|متفق عليه|(?:رواه|اخرجه)\s+.+)$/u;

function readParenGroup(text, at) {
  if (text.slice(at, at + 2) === '((') {
    const end = text.indexOf('))', at + 2);
    if (end < 0) return null;
    return { inner: text.slice(at + 2, end).trim(), quoted: text.slice(at, end + 2), start: at, end: end + 2 };
  }
  if (text[at] === '(') {
    let depth = 0;
    for (let i = at; i < text.length; i += 1) {
      if (text[i] === '(') depth += 1;
      else if (text[i] === ')') {
        depth -= 1;
        if (depth === 0) return { inner: text.slice(at + 1, i).trim(), quoted: text.slice(at, i + 1), start: at, end: i + 1 };
      }
    }
  }
  return null;
}

function readWording(text, at, widened = false) {
  let pos = at;
  if (widened) {
    while (pos < text.length && /\s/u.test(text[pos])) pos += 1;
    const paren = readParenGroup(text, pos);
    if (paren) {
      if (!parenNonMatnRe.test(foldArabic(paren.inner))) {
        return paren.inner ? { matn: paren.inner, quoted: paren.quoted, start: paren.start, end: paren.end } : null;
      }
      pos = paren.end;
      while (pos < text.length && /[\s:：]/u.test(text[pos])) pos += 1;
      const afterSalutation = readParenGroup(text, pos);
      if (afterSalutation && !parenNonMatnRe.test(foldArabic(afterSalutation.inner))) {
        return afterSalutation.inner ? { matn: afterSalutation.inner, quoted: afterSalutation.quoted, start: afterSalutation.start, end: afterSalutation.end } : null;
      }
    }
  }
  const endMark = closing[text[pos]];
  if (endMark) {
    const end = text.indexOf(endMark, pos + 1);
    if (end < 0) return null;
    return { matn: text.slice(pos + 1, end).trim(), quoted: text.slice(pos, end + 1), start: pos, end: end + 1 };
  }
  const tail = text.slice(pos);
  const next = tail.search(stop);
  const matn = (next < 0 ? tail : tail.slice(0, next)).trimEnd();
  return matn ? { matn, start: pos, end: pos + matn.length, unquoted: true } : null;
}

export function explicitNarrations(text, options = {}) {
  const widened = !!options?.widened;
  const activeFrame = widened ? frameWidened : frame;
  const value = String(text || '');
  const out = [];
  const stored = storedFatwaRanges(value, true);
  for (const span of proseSpans(value)) {
    const prose = value.slice(span.start, span.end);
    const matches = [...prose.matchAll(activeFrame)];
    if (options?.marfu) for (const m of prose.matchAll(marfuFrame)) if (!matches.some((x) => x.index <= m.index && m.index < x.index + x[0].length + 4)) matches.push(m);
    for (const match of matches) {
      const name = match.groups?.companion;
      if (name && !isCompanionName(name.replace(/\p{M}/gu, '').replace(/^أب[يا]\s/u, 'أبو '))) continue;
      if (denySpeech.test(foldArabic(prose.slice(Math.max(0, match.index - 32), match.index)))) continue;
      const leadStart = span.start + match.index;
      if (stored.some((area) => area.start <= leadStart && leadStart < area.end)) continue;
      const wording = readWording(prose, match.index + match[0].length, widened);
      if (!wording || foldArabic(wording.matn).split(' ').length < 2) continue;
      if (classifyFrozenPhrase(wording.matn)?.kind === 'quran') continue;
      out.push({ ...wording, start: span.start + wording.start, end: span.start + wording.end, leadStart, kind: 'prose', companionOnly: !!name });
    }
  }
  return out;
}

// The takhrij can replace the lead-in with the Companion. Carry the identity
// of the original quotation across that edit. Repeated wordings stay distinct.
export function retainedNarrations(text, original, originalText, options = {}) {
  const retained = explicitNarrations(text, options);
  for (const before of original) {
    const literal = before.quoted || before.matn;
    const occurrence = originalText.slice(0, before.start).split(literal).length;
    let at = -1;
    for (let i = 0; i < occurrence; i += 1) {
      at = text.indexOf(literal, at + 1);
      if (at < 0) break;
    }
    if (at < 0 || retained.some((t) => t.start <= at && at + literal.length <= t.end)) continue;
    retained.push({ ...before, start: at, end: at + literal.length, leadStart: at });
  }
  return retained.sort((a, b) => a.start - b.start);
}

const J1_MARKS_RE = /[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/gu;
const j1Bare = (s) => String(s || '').replace(J1_MARKS_RE, '').replace(/[أإآٱ]/gu, 'ا');
const J1_ANNA_QUOTE_NO_PRED_RE = /(?:^|[\s،,؛:])(?:[وفب]?(?:ذكر|ذكرت|نقل|نقلت|روى|روت|قال|قالت|جاء|ورد|افاد|بين)\s+)?[لبكوف]?ان\s+(?:لفظ|حديث|قول|نص|عباره|خبر|اثر)\s*(?:«[^«»]+»|"[^"\n]+"|“[^“”]+”)\s*(?:[،,؛.!؟?]|$)/u;
const J1_ANNA_NAME_CUT_RE = /(?:^|[\s،,؛:])[وفب]?(?:ذكر|ذكرت|نقل|نقلت|روى|روت|قال|قالت|افاد|بين)\s+ان\s+(?:(?:الامام|الشيخ|الحافظ|العلامه|القاضي|الدكتور|اب[ويا]|ابن|بن|ام|عبد|ال)\s+)*[\p{Script=Arabic}]+(?:\s+(?:بن|ابن|بنت|اب[ويا])\s+[\p{Script=Arabic}]+){0,2}(?:\s+ال[\p{Script=Arabic}]+)?\s*[،,؛.!؟?]/u;
const J1_RELATIONAL_DANGLING_RE = /(?:^|[\s،,؛:])(?:مبني|مبنيان|مبنيه|متوقف|متوقفان|متوقفه|مفرع|مفرعان|مفرعه)\s*(?:\u2026|\.{2,})?\s*[»"”)]*\s*[.!؟?]*\s*$/u;
const J1_NOMINAL_TAIL_RE = /(?:^|[.!؟?\n]\s*)[وف]?(?:النظر|البحث)\s+في\s+([^.،؛:!؟?\n«»﴿﴾]{3,75})[.]\s*$/u;
const J1_NOMINAL_PRED_RE = /(?:^|\s)(?:هو|هي|هما|هم|يرجع|يعود|يدور|ينبني|يتعلق|يكون|كان|ثبت|تقدم|سبق|مر|سياتي|ظاهر|واضح|معروف|ثابت|جائز|واجب|مشروع|لازم|سائغ|معتبر|قوي|ضعيف|طويل|واسع|محله|موضعه)(?=\s|$)/u;

/**
 * ORDER GEMINI R4, rule J1: true when a prose sentence/paragraph carries a cut clause:
 * - leading or trailing truncation ellipsis (outside a server-owned fatwa block or scholar offer),
 * - raw comma/semicolon straight before a full stop,
 * - an «أن/إن» subject whose predicate was cut off («وذكر أن ابن الجوزي،», «فذكر أن لفظ «…».», «…أن القولين مبنيان….»),
 * - a trailing nominal «والنظر في …» note with no predicate.
 */
export function hasBrokenCutSentence(rawText) {
  const s = String(rawText || '').replace(/<fatwafull\b[\s\S]*?<\/fatwafull>/giu, '').trim();
  if (!s || /^##\s*نص الفتوى/u.test(s)) return false;
  const plain = s.replace(/<(?:book|source|verse)\b[^>]*>[\s\S]*?<\/(?:book|source|verse)>/giu, ' ').trim();
  if (!plain) return false;
  const bare = j1Bare(plain);
  const isOffer = /^وان\s+شئت/u.test(bare);
  if (!isOffer) {
    if (/(?:^|[\n«"“(])[ \t]*(?:\u2026|\.{3,})/u.test(plain)) return true;
    if (/(?:\u2026|\.{3,})[ \t]*[»"”)]*[ \t]*[.!؟?]*[ \t]*$/u.test(plain)) return true;
  }
  const withoutRefs = plain.replace(/\[\[\d+\]\]/gu, '');
  if (/[،,؛][.!؟?]/u.test(plain)) return true;
  const bareNoRefs = j1Bare(withoutRefs).replace(/\s+/gu, ' ').trim();
  if (J1_ANNA_QUOTE_NO_PRED_RE.test(bareNoRefs)) return true;
  if (J1_ANNA_NAME_CUT_RE.test(bareNoRefs)) return true;
  if (J1_RELATIONAL_DANGLING_RE.test(bareNoRefs)) return true;
  const nom = J1_NOMINAL_TAIL_RE.exec(bareNoRefs);
  if (nom && !J1_NOMINAL_PRED_RE.test(nom[1])) return true;
  return false;
}

/**
 * ORDER GEMINI R4, rule J1: clean punctuation collisions after inline marker removal or <verse> block expansion.
 */
export function cleanRenderedPunctuation(text, j5 = false, k3 = false) {
  let cleaned = String(text || '')
    .replace(/([؟?!])[ \t]*\.+/gu, '$1');
  cleaned = k3
    ? cleaned
      .replace(/([،,])[ \t]*(?:[،,][ \t]*)*[،,]/gu, '$1')
      .replace(/(?:[،,؛][ \t]*)+([.!؟?])/gu, '$1')
    : cleaned
      .replace(/[،,؛][ \t]*([.!؟?])/gu, '$1')
      .replace(/،[ \t]*،+/gu, '،');
  cleaned = cleaned
    .replace(/(<verse\b[^>]*><\/verse>)[ \t]*[.،,؛:]+[ \t]*(?=\r?\n|$)/gu, '$1')
    .replace(/(<verse\b[^>]*><\/verse>)[ \t]*[.،,؛]?[ \t]*(?=\S)/gu, '$1\n\n');
  return j5 ? normalizeReaderMarks(cleaned) : cleaned;
}

const J5_TITLE_STOP = new Set([
  'من', 'الي', 'في', 'علي', 'عن', 'الا', 'ولو', 'لا', 'ما', 'ان', 'كل', 'او', 'هو', 'هي', 'هذا', 'هذه', 'ذلك', 'كان', 'له', 'لها', 'به', 'بها',
]);
function j5MatnStems(text) {
  return foldArabic(String(text || ''))
    .split(/\s+/u)
    .filter((w) => w.length >= 2 && !J5_TITLE_STOP.has(w))
    .map((w) => {
      let s = w;
      if (s.length > 4 && /^[وفبلك]/u.test(s)) s = s.slice(1);
      if (s.length > 4 && s.startsWith('ال')) s = s.slice(2);
      if (s.length > 4 && s.endsWith('وا')) s = s.slice(0, -2);
      if (s.length > 3 && /^ا(?=طلب)/u.test(s)) s = s.slice(1);
      return s;
    })
    .filter((s) => s.length >= 2);
}

/**
 * ORDER GEMINI R4, rule J5 (Q5): On a single-hadith question, suppress a fatwa link card whose
 * editorial title quotes only OTHER hadith matns (e.g. «اطلب العلم من المهد»، «لا يموتن أحدكم إلا»)
 * that do not match the asked hadith, so a multi-hadith question title is never read as a source name.
 */
export function isOffHadithFatwaCardTitle(askedMatn, row) {
  const asked = String(askedMatn || '').trim();
  if (!asked || !row || !(row.kind === 'fatwa' || row.fatwaRecord) || !row.url) return false;
  const title = String(row.title || '').trim();
  if (!title) return false;
  const quotes = [...title.matchAll(/«([^«»]+)»|"([^"\n]+)"|“([^“”]+)”/gu)]
    .map((m) => (m[1] || m[2] || m[3] || '').trim())
    .filter((q) => q.split(/\s+/u).length >= 2);
  if (!quotes.length) return false;
  const askedFold = foldArabic(asked);
  const askedStems = new Set(j5MatnStems(asked));
  if (!askedStems.size) return false;
  const anyMatchesAsked = quotes.some((q) => {
    const qFold = foldArabic(q);
    if (qFold && qFold.split(/\s+/u).length >= 3 && (askedFold.includes(qFold) || qFold.includes(askedFold))) return true;
    const qStems = j5MatnStems(q);
    if (qStems.length < 2) return false;
    const shared = qStems.filter((s) => askedStems.has(s)).length;
    return qStems.length <= 3 ? shared === qStems.length : shared / qStems.length >= 0.75;
  });
  return !anyMatchesAsked;
}

const J5_NEARBY_COLLECTOR_FOLDED_RE = /(?:الصحيحين|الصحيح|البخاري|مسلم|متفق\s+عليه|متفق\s+علي\s+صحته|اب[وي]\s+داود|الترمذي|النسايي|النسائي|ابن\s+ماجه|احمد|الامام\s+احمد|مالك|الموطا|الدارمي|ابن\s+حبان|ابن\s+خزيمه|الحاكم|البيهقي|الطبراني|الدارقطني|البزار|اب[وي]\s+يعلي)/u;

function splitFatwaBlockVisibleBody(block) {
  const s = String(block || '');
  const fullIdx = s.indexOf('\n<fatwafull ');
  const vis = fullIdx >= 0 ? s.slice(0, fullIdx) : s;
  const tail = fullIdx >= 0 ? s.slice(fullIdx) : '';
  const m = /^(##\s*نص الفتوى\s*\n+(?:السؤال:\n[\s\S]*?\n\n)?الجواب(?:\s*\(مختصرًا\))?:\n)/u.exec(vis);
  if (!m) return null;
  return { prefix: m[1], body: vis.slice(m[1].length), tail };
}

function unattributedFatwaExcerptNarrations(body) {
  return explicitNarrations(body, { widened: true }).filter((n) => {
    const before = foldArabic(body.slice(Math.max(0, n.leadStart - 45), n.start));
    const after = foldArabic(body.slice(n.end, Math.min(body.length, n.end + 55)));
    const matnTail = foldArabic(String(n.matn || '').slice(-45));
    return !J5_NEARBY_COLLECTOR_FOLDED_RE.test(before)
      && !J5_NEARBY_COLLECTOR_FOLDED_RE.test(after)
      && !/(?:متفق\s+عليه|متفق\s+علي\s+صحته|(?:رواه|اخرجه|خرجه)\s+\S+)\s*$/u.test(matnTail);
  });
}

// J5 and E3 read the same stored excerpt. Share both hits and misses for its
// exact quotation, and give all its attempts one wall-clock deadline.
export function boundedExcerptCredit(apply, signal, budgetMs) {
  const controller = new AbortController();
  const callSignal = signal ? AbortSignal.any([signal, controller.signal]) : controller.signal;
  const attempts = new Map();
  let timer;
  let stop;
  const expired = new Promise(resolve => { stop = () => resolve(null); });
  callSignal.addEventListener('abort', stop, {once: true});
  return {
    signal: callSignal,
    apply(probe, options) {
      if (attempts.has(probe)) return attempts.get(probe);
      if (callSignal.aborted) return null;
      timer ??= setTimeout(() => controller.abort(), budgetMs);
      const lookup = (...args) => {
        callSignal.throwIfAborted();
        return options.lookup(...args);
      };
      const pending = Promise.resolve().then(() => apply(probe, {...options, lookup}));
      const answer = Promise.race([pending, expired]);
      attempts.set(probe, answer);
      return answer;
    },
    close() {
      clearTimeout(timer);
      callSignal.removeEventListener('abort', stop);
    },
  };
}

// ORDER CURE R6 (CC6), cure E3: `pick` names the narrations to credit (lib/bw2-units.js uncreditedProphetWordings); without it, J5's own reader.
export async function creditVisibleFatwaBlockNarrations(block, { env = process.env, apply = null, lookup = null, memo = null, pick = null } = {}) {
  if (typeof apply !== 'function' || typeof lookup !== 'function') return block;
  const split = splitFatwaBlockVisibleBody(block);
  if (!split || !split.body.trim()) return block;
  const narrs = typeof pick === 'function' ? pick(split.body) : unattributedFatwaExcerptNarrations(split.body);
  if (!narrs.length) return block;
  let body = split.body;
  for (let i = narrs.length - 1; i >= 0; i -= 1) {
    const n = narrs[i];
    const probe = 'قال رسول الله صلى الله عليه وسلم: «' + n.matn + '».';
    const pass = await apply(probe, { env, lookup, memo });
    const entry = Array.isArray(pass?.entries) ? pass.entries[0] : null;
    if (entry && entry.sourced && entry.parenthetical) {
      body = body.slice(0, n.end) + ' (' + entry.parenthetical + ')' + body.slice(n.end);
    }
  }
  return split.prefix + body + split.tail;
}

export function creditVisibleFatwaBlockFromProofs(block, proofs = [], pick = null /* ORDER CURE R6, cure E3: as above */) {
  if (!Array.isArray(proofs) || !proofs.length) return block;
  const split = splitFatwaBlockVisibleBody(block);
  if (!split || !split.body.trim()) return block;
  const narrs = typeof pick === 'function' ? pick(split.body) : unattributedFatwaExcerptNarrations(split.body);
  if (!narrs.length) return block;
  let body = split.body;
  for (let i = narrs.length - 1; i >= 0; i -= 1) {
    const n = narrs[i];
    const nFold = foldArabic(n.matn);
    const proof = proofs.find((p) => p && p.collector && foldArabic(p.matn) === nFold);
    if (proof) {
      const paren = String(proof.parenthetical || proof.collector).trim();
      if (paren) body = body.slice(0, n.end) + ' (' + paren + ')' + body.slice(n.end);
    }
  }
  return split.prefix + body + split.tail;
}

const j3CleanLabel = (s) => String(s || '')
  .replace(/[\u0000-\u001f\u007f-\u009f]/gu, ' ')
  .replace(/[«»"'\[\]{}<>()]/gu, ' ')
  .replace(/\s+/gu, ' ')
  .trim()
  .replace(/[\s.،,:;—–-]+$/u, '');

function j3NormalizeAuthor(raw) {
  const s = j3CleanLabel(raw);
  if (!s || /مجموعة\s+من\s+المؤلفين/u.test(s)) return '';
  const m = /^([^،,]{2,35})\s*[،,]\s*([^،,]{2,45})$/u.exec(s);
  if (m && m[1].split(/\s+/u).length <= 3 && m[2].split(/\s+/u).length <= 4) {
    return (m[2].trim() + ' ' + m[1].trim()).replace(/\s+/gu, ' ');
  }
  return s;
}

function j3StripRepeatedAuthorFromBook(bookName, authorName) {
  const b = j3CleanLabel(bookName);
  const a = j1Bare(authorName);
  if (!b || !a) return b;
  const m = /^(.{4,}?)\s+ل(?:ابن\s+|أبي\s+|الإمام\s+)?(\S+)$/u.exec(b);
  if (!m) return b;
  const tailBare = j1Bare(m[2]).replace(/^ال/u, '');
  if (tailBare.length >= 3 && a.includes(tailBare)) return m[1].trim();
  return b;
}

/**
 * ORDER GEMINI R4, rule J3: When a narration is not confirmed in the collector's own book on the ladder
 * and the cited source ascribes it to a collector, emit the scholar's transmission clause:
 *   «أخرجه <المخرِّج>، نقله <صاحب المصدر> في <الكتاب>»
 * never «(عزاه المصدر إلى …)».
 */
export function j3TransmittedCollectorClause(names, sourceRow = null, env = process.env) {
  const list = (Array.isArray(names) ? names : []).map((n) => String(n || '').trim()).filter(Boolean);
  if (!list.length) return '';
  const collectors = list.join(' و');
  const row = sourceRow || {};
  const kind = String(row.kind || '');
  const isFatwa = kind === 'fatwa' || Boolean(row.fatwaRecord);
  let ownerName = '';
  let bookName = '';
  if (isFatwa) {
    const mufti = j3CleanLabel(row.publisher || row.author || '');
    const cleanedBook = b2SourceBook(row.sourceBook || '', env);
    if (cleanedBook && j1Bare(cleanedBook) !== 'فتاوي' && j1Bare(cleanedBook) !== 'فتاوى') {
      bookName = cleanedBook;
    } else if (mufti) {
      bookName = /(?:لجنة|موقع|شبكة|دار|إسلام|سؤال|هيئة|مجمع)/u.test(mufti) ? ('فتاوى ' + mufti) : 'فتاواه';
    } else {
      bookName = j3CleanLabel(row.bookTitle || row.title || '') || 'الفتوى';
    }
    if (!mufti) ownerName = 'المفتي';
    else if (/^(?:الإسلام سؤال وجواب|إسلام ويب)/u.test(mufti)) ownerName = 'مفتو موقع ' + mufti;
    else if (/^اللجنة الدائمة/u.test(mufti)) ownerName = 'علماء ' + mufti;
    else ownerName = mufti;
  } else {
    const rawBookUnstripped = j3CleanLabel(
      String(row.bookTitle || row.itemTitle || row.title || '')
        .split(/\s*[·•]\s*ج[0-9٠-٩]+/u)[0]
        .split(/\s+[-–—=]\s+/u)[0],
    );
    const rawBook = j3CleanLabel(b2SourceBook(rawBookUnstripped, env) || rawBookUnstripped)
      .replace(/\s+ط\s*[0-9٠-٩]+$/u, '')
      .trim();
    if (kind === 'encyclopedia' || /الموسوعة\s+الفقهية/u.test(rawBook)) {
      bookName = /الموسوعة/u.test(rawBook) ? rawBook : 'الموسوعة الفقهية الكويتية';
      ownerName = 'مصنفو الموسوعة';
    } else {
      const author = j3NormalizeAuthor(row.author || row.publisher || '');
      if (!author || (rawBook && j1Bare(author) === j1Bare(rawBook))) {
        ownerName = 'مصنفو الكتاب';
        bookName = rawBook || 'المصدر';
      } else {
        ownerName = author;
        bookName = j3StripRepeatedAuthorFromBook(rawBook, author) || rawBook || 'كتابه';
      }
    }
    const singleBare = list.length === 1 ? j1Bare(list[0]).replace(/^ال/u, '').trim() : '';
    if (singleBare.length >= 3 && ownerName && ownerName !== 'مصنفو الموسوعة' && ownerName !== 'مصنفو الكتاب' && j1Bare(ownerName).includes(singleBare)) {
      return 'أخرجه ' + collectors + ' في ' + (rawBook || bookName);
    }
  }
  return 'أخرجه ' + collectors + '، نقله ' + ownerName + ' في ' + bookName;
}

export function insertJ3TransmissionAt(text, at, clause, replaceFrom = -1, k3 = false) {
  const s = String(text || '');
  if (!clause || at < 0 || at > s.length) return s;
  const start = replaceFrom >= 0 && replaceFrom <= at ? replaceFrom : at;
  const before = s.slice(0, start);
  let after = s.slice(at);
  if (k3 && /،\s*نقله\s+/u.test(clause)) {
    after = after.replace(/^[\s،,]*(?:(?:أخرجه|رواه|خرجه)\s+[^.،؛!\n؟]+?،\s*)?نقله\s+[^.،؛!\n؟]+?\s+في\s+[^.،؛!\n؟]+?(?=\s*(?:[،,؛.!؟?\n]|\[\[\d+\]\]|$))/u, '');
  }
  const lead = /[،,؛:]\s*$/u.test(before) ? (/\s$/u.test(before) ? '' : ' ') : '، ';
  const trail = /^\s*(?!\[\[\d+\]\])[\p{L}\p{N}«"“(]/u.test(after) ? '،' : '';
  return before + lead + clause + trail + after;
}

export function stripJ3TransmissionTail(text) {
  return String(text || '').replace(/،\s*نقله\s+[^.،؛!\n؟]+\s+في\s+[^.،؛!\n؟]+/gu, '');
}
