// lib/bw2-narration-context.js -- ADDENDUM 1 to ORDER CODEX RESEARCHER (2026-12-05), rule D6:
// Direct Prophetic speech stays an attribution when a jurist quotes it, even if another
// sentence or quotation in the paragraph names a collector for another narration.
import { foldArabic, proseSpans, storedFatwaRanges, tolerant } from './takhrij.js';
import { isCompanionName } from './output-reviewer.js';
import { classifyFrozenPhrase } from './frozen-text.js';

export const narrationContextOn = (env = process.env) => String(env?.BRAIND2_D6 ?? '').trim().toLowerCase() !== 'off';
export const narrationContextG7On = (env = process.env) => String(env?.BRAIND2_G7 ?? '').trim().toLowerCase() !== 'off';
export const ruleJ1On = (env = process.env) => String(env?.BRAIND2_J1 ?? '').trim().toLowerCase() !== 'off';
export const ruleJ2On = (env = process.env) => String(env?.BRAIND2_J2 ?? '').trim().toLowerCase() !== 'off';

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
    for (const match of prose.matchAll(activeFrame)) {
      const name = match.groups.companion;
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
export function cleanRenderedPunctuation(text) {
  return String(text || '')
    .replace(/([؟?!])[ \t]*\.+/gu, '$1')
    .replace(/[،,؛][ \t]*([.!؟?])/gu, '$1')
    .replace(/،[ \t]*،+/gu, '،')
    .replace(/(<verse\b[^>]*><\/verse>)[ \t]*[.،,؛:]+[ \t]*(?=\r?\n|$)/gu, '$1')
    .replace(/(<verse\b[^>]*><\/verse>)[ \t]*[.،,؛]?[ \t]*(?=\S)/gu, '$1\n\n');
}
