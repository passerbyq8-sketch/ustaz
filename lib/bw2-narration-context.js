// lib/bw2-narration-context.js -- ADDENDUM 1 to ORDER CODEX RESEARCHER (2026-12-05), rule D6:
// Direct Prophetic speech stays an attribution when a jurist quotes it, even if another
// sentence or quotation in the paragraph names a collector for another narration.
import { foldArabic, proseSpans, storedFatwaRanges, tolerant } from './takhrij.js';
import { isCompanionName } from './output-reviewer.js';
import { classifyFrozenPhrase } from './frozen-text.js';

export const narrationContextOn = (env = process.env) => String(env?.BRAIND2_D6 ?? '').trim().toLowerCase() !== 'off';

const forms = (...words) => '(?:' + words.map(tolerant).join('|') + ')';
const saying = forms('قال', 'يقول', 'قول', 'قوله');
const salutation = forms('صلى الله عليه وسلم', 'عليه الصلاة والسلام', 'عليه السلام', 'ﷺ');
const named = forms('النبي', 'الرسول', 'رسول الله') + '(?:\\s*' + salutation + ')?';
const speaker = '(?:' + named + '|' + salutation + ')';
const nameWord = '[\\p{Script=Arabic}\\p{M}]+';
const hadithOf = forms('حديث') + '\\s+(?<companion>' + nameWord + '(?:\\s+' + nameWord + '){0,6}?)'
  + '(?:\\s+' + forms('رضي الله عنه', 'رضي الله عنها', 'رضي الله عنهما') + ')?';
const frame = new RegExp('(?<![\\p{L}\\p{M}])[وف]?[بل]?(?:' + saying + '\\s+(?:' + forms('له', 'لها', 'لهم', 'لهما') + '\\s+)?' + speaker
  + '|' + named + '\\s+(?:' + forms('أنه', 'أن') + '\\s+)?' + saying
  + '|' + hadithOf + ')\\s*(?:(?:[:：]\\s*)|(?=[«“"]))', 'gu');
const denySpeech = /(?:^|\s)(?:لم|ما|لن|ليس\s+من)\s*$/u;
const closing = { '«': '»', '“': '”', '"': '"' };
const stop = /[،,؛;.!؟?\n«»“”"﴿﴾(\[]/u;

function readWording(text, at) {
  const endMark = closing[text[at]];
  if (endMark) {
    const end = text.indexOf(endMark, at + 1);
    if (end < 0) return null;
    return { matn: text.slice(at + 1, end).trim(), quoted: text.slice(at, end + 1), start: at, end: end + 1 };
  }
  const tail = text.slice(at);
  const next = tail.search(stop);
  const matn = (next < 0 ? tail : tail.slice(0, next)).trimEnd();
  return matn ? { matn, start: at, end: at + matn.length, unquoted: true } : null;
}

export function explicitNarrations(text) {
  const value = String(text || '');
  const out = [];
  const stored = storedFatwaRanges(value, true);
  for (const span of proseSpans(value)) {
    const prose = value.slice(span.start, span.end);
    for (const match of prose.matchAll(frame)) {
      const name = match.groups.companion;
      if (name && !isCompanionName(name.replace(/\p{M}/gu, '').replace(/^أب[يا]\s/u, 'أبو '))) continue;
      if (denySpeech.test(foldArabic(prose.slice(Math.max(0, match.index - 32), match.index)))) continue;
      const leadStart = span.start + match.index;
      if (stored.some((area) => area.start <= leadStart && leadStart < area.end)) continue;
      const wording = readWording(prose, match.index + match[0].length);
      if (!wording || foldArabic(wording.matn).split(' ').length < 2) continue;
      if (classifyFrozenPhrase(wording.matn)?.kind === 'quran') continue;
      out.push({ ...wording, start: span.start + wording.start, end: span.start + wording.end, leadStart, kind: 'prose', companionOnly: !!name });
    }
  }
  return out;
}

// The takhrij can replace the lead-in with the Companion. Carry the identity
// of the original quotation across that edit. Repeated wordings stay distinct.
export function retainedNarrations(text, original, originalText) {
  const retained = explicitNarrations(text);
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
