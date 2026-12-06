// lib/bw2-narration-context.js -- ADDENDUM 1 to ORDER CODEX RESEARCHER (2026-12-05), rule D6:
// Direct Prophetic speech stays an attribution when a jurist quotes it, even if another
// sentence or quotation in the paragraph names a collector for another narration.
import { foldArabic, proseSpans, storedFatwaRanges, tolerant } from './takhrij.js';
import { isCompanionName } from './output-reviewer.js';
import { classifyFrozenPhrase } from './frozen-text.js';

export const narrationContextOn = (env = process.env) => String(env?.BRAIND2_D6 ?? '').trim().toLowerCase() !== 'off';
export const narrationContextG7On = (env = process.env) => String(env?.BRAIND2_G7 ?? '').trim().toLowerCase() !== 'off';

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
