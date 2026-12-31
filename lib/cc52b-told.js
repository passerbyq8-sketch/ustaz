// lib/cc52b-told.js -- CC52B H (2026-12-29): A HADITH TOLD AS A STORY HAS ITS TAKHRIJ. The switch is the caller's (lib/cures.js CC52B_H_STORY).
//
// MEASURED (CC52-evidence/H-MEASURE.txt; LIVE40 Q3): five hadiths went out with their cards and none with brackets. The takhrij reads what stands between quotation marks after the Prophet's name, or right after "the Prophet said:";
// a hadith told as a talk ("a man came to him and said ... he said ... he said"), after "that he said:", or by a Companion ("he forbade ...") is none of these, so no request was made for it.
//
// THE RULE. Read when a unit has passed every check and is about to go out, and only added to: where it tells of the Prophet and the telling has no brackets, two runs of its words are tried -- the longest run that follows a verb of
// saying, and the telling whole -- each only where the cited page holds it word for word. The ladder is asked as it is for a quoted hadith (lib/takhrij.js applyTakhrij, `told`), and its own rules decide the form, the graders, a source
// the text already names, and where the hadith ends by the book's own following words. The brackets stand only where a book of the ladder holds the whole run to the letter, and only at the end of the telling: where the talk goes on
// after the place, nothing is written. Nothing else of the unit is changed, and a miss changes nothing.
import { foldArabic, namesItsBook, tolerant } from './takhrij.js';
import { NO_RULING, SAHIH_ALONE } from './takhrij-ladder.js';

export const TOLD_MAX = 6; // a reply (as the quoted ones of a unit)
export const TOLD_WORDS = 4; // the shortest run asked for
export const DEED_WORDS = 6; // ...and where the text's own words tell of what he did, with nobody quoted: such words are a hadith only where a Companion is named before them in their sentence (a jurist's own remark on what the Prophet did stands in his book too: measured, Ibn Khuzayma's)
const any = (list) => '(?:' + list.map(tolerant).join('|') + ')';
const START = '(?<![\\p{L}\\p{M}])';
const BLESSING = '(?:[\\s\\-\\u2013\\u2014(]*(?:\\uFDFA|' + any(['صلى الله عليه وعلى آله وسلم', 'صلى الله عليه وآله وسلم', 'صلى الله عليه وسلم', 'عليه الصلاة والسلام']) + ')[\\s\\-\\u2013\\u2014)]*)?';
const NAMED_RE = new RegExp(START + '(?:[ولبف]\\p{M}*)?(?:' + any(['النبي', 'رسول الله', 'الرسول']) + ')(?![\\p{L}\\p{M}])' + BLESSING, 'gu');
const SAYS = '(?:[وف]\\p{M}*)?' + any(['قال', 'قالت', 'قالوا', 'يقول', 'تقول', 'قلت', 'قيل', 'قلنا']);
const SAID_RE = new RegExp(START + SAYS + '(?![\\p{L}\\p{M}])(?:\\s+[^\\s:\\uFF1A\\u060C.\\u061F!]+){0,6}\\s*[:\\uFF1A]\\s*', 'gu');
const TALK_GOES_ON_RE = new RegExp('^[\\s\\u060C\\u061B.\\u00BB"\\u201D]*(?:' + any(['ثم']) + '\\s+)?' + SAYS + '(?![\\p{L}\\p{M}])', 'u');
// where a telling stops: another source is opened, or the text speaks of the hadith and no longer tells it
// the Prophet is not the one who speaks or acts: another is, who is named by him, or a time or a place is
const OF_HIM_RE = new RegExp(START + '(?:[ولبف]\\p{M}*)?' + any(['أصحاب', 'صحابة', 'زوجات', 'أزواج', 'نساء', 'آل', 'أهل', 'مولى', 'عهد', 'زمن', 'زمان', 'مسجد', 'قبر', 'بعد', 'سنة', 'هدي']) + '\\s+$', 'u');
const NEXT_RE = new RegExp('[\\u060C\\u061B]\\s*(?=' + any(['وعن', 'عن', 'وفي', 'وما', 'وحديث', 'وبحديث', 'ولحديث', 'وروى', 'وروي', 'رواه', 'أخرجه', 'وأخرجه', 'متفق', 'وهو', 'وهذا', 'وهذه', 'وذلك', 'وفيه', 'ولأن', 'ولأنه', 'ووجه', 'فدل', 'فهذا', 'وبما', 'وثبت', 'وجاء', 'ومحمول', 'فمحمول']) + '(?![\\p{L}\\p{M}]))', 'gu');
const PRAYED_FOR_RE = new RegExp(START + any(['رضي الله']), 'u');
const NOT_TOLD_RE = /\uFD3F[^\uFD3E]*\uFD3E|\{[^}]*\}|<[^>]*>/gu; // a verse, a tag
const WORD_RE = /[\p{L}\p{M}\p{N}]+/gu;
const BRACKETS_RE = new RegExp('\\([^()]*(?:' + any(['متفق عليه', 'البخاري', 'مسلم', 'أبو داود', 'الترمذي', 'النسائي', 'ابن ماجه', 'أحمد', 'مالك', 'ابن خزيمة', 'ابن حبان', 'الحاكم', 'البيهقي', 'الدارقطني', 'الطبراني', 'لا يثبت مرفوعا', 'لم يوقف على حكم']) + ')[^()]*\\)', 'u');

/** The end of the telling that begins at `from`: a new source, a word about the hadith, the quotation's own closing mark, or a sentence's end the talk does not go past. */
function tellingEnd(value, from, closing) {
  let end = value.length; const newLine = value.indexOf('\n', from); if (newLine >= 0) end = newLine; if (closing > from) end = Math.min(end, closing);
  NEXT_RE.lastIndex = from; const next = NEXT_RE.exec(value); if (next && next.index < end) end = next.index;
  for (let i = from; i < end; i += 1) if (/[.\u061F!\u061B]/u.test(value[i]) && !TALK_GOES_ON_RE.test(value.slice(i + 1, i + 60))) { end = i; break; }
  return end;
}
// CC55 R1 (2026-12-29): THE BOOK TWICE. MEASURED (LIVE41 Q3, CC55-evidence/R1-MEASURE.md): "... he said: yes, make ablution from the flesh of camels, narrated by Muslim (Muslim)". The takhrij hears a book the text names as far as the end of the
// sentence after the run it was asked for; in a talk that run may stand several sentences before the end, and with no comma the telling was read on over "narrated by Muslim", so the brackets stood after it, or in the middle of the talk.
// So the words of the telling itself, and those after it to the end of its sentence, are read for the name of its book; not past another source ("and from Jabir ...", "and al-Bukhari narrated that ...").
const ELSE_RE = new RegExp('[\\u060C\\u061B,]\\s*(?:و\\p{M}*)(?:' + any(['عن', 'في', 'روى', 'روي', 'أخرج', 'حديث', 'بحديث', 'لحديث', 'جاء', 'ثبت']) + ')(?![\\p{L}\\p{M}])', 'u');
const NAMES_FIRST_RE = new RegExp('^[\\s\\u060C\\u00BB\\u201D"]*(?:و\\p{M}*)?(?:' + any(['رواه', 'رواها', 'أخرجه', 'أخرجها', 'أخرجاه', 'خرجه', 'متفق']) + ')(?![\\p{L}\\p{M}])', 'u');
/** Does the text that comes after a telling open on the name of its book ("narrated by Muslim." in a sentence or on a line of its own)? */
export function opensOnItsBook(next) { return NAMES_FIRST_RE.test(String(next || '')); }
/** Does the text itself name the book of a telling, in the telling's own sentence or at the opening of the next? */
export function namedAfter(value, one) {
  const rest = value.slice(one.end); const stop = rest.search(/[.\u061F!\n]/u); const own = stop < 0 ? rest : rest.slice(0, stop); const other = own.search(ELSE_RE);
  return namesItsBook(value.slice(one.start, one.end) + (other < 0 ? own : own.slice(0, other))) || (stop >= 0 && opensOnItsBook(rest.slice(stop).replace(/^[.\u061F!\s\u00BB"\u201D]+/u, '')));
}
/** Does the text that comes after a unit go on with the talk? null: its first word is not whole yet. */
export function talkGoesOn(next) { const text = String(next || '').replace(/^\s+/u, ''); return /\s|[:\uFF1A]/u.test(text) ? TALK_GOES_ON_RE.test(text) : null; }
/** Does the unit end inside a telling (then the talk may go on in the unit after it)? */
export function endsInTelling(text) {
  const value = String(text == null ? '' : text); let at = -1; NAMED_RE.lastIndex = 0; let m; while ((m = NAMED_RE.exec(value)) !== null) at = m.index + m[0].length;
  return at >= 0 && !/[\p{L}\p{N}]/u.test(value.slice(tellingEnd(value, at, -1)));
}
const trimmed = (value, start, end) => { let a = start; let b = end; while (a < b && !/[\p{L}\p{N}]/u.test(value[a])) a += 1; while (b > a && !/[\p{L}\p{M}\p{N}]/u.test(value[b - 1])) b -= 1; return { start: a, end: b, words: (value.slice(a, b).match(WORD_RE) || []).length }; };

/** The tellings of a unit that have no brackets: [{ start, end, runs: [{ start, end, matn }] }], in the reader's order. `holds(words)`: the cited page holds the words, folded; `narrated(words)`: they name a narrator. */
export function tellingsOf(text, holds, narrated = () => false) {
  const value = String(text == null ? '' : text); const out = []; let past = 0; let m; const hidden = [...value.matchAll(NOT_TOLD_RE)].map((one) => [one.index, one.index + one[0].length]); const quotes = [...value.matchAll(/[\u00AB\u201C"][^\u00AB\u00BB\u201C\u201D"]*[\u00BB\u201D"]/gu)].map((one) => [one.index, one.index + one[0].length - 1]);
  NAMED_RE.lastIndex = 0;
  while ((m = NAMED_RE.exec(value)) !== null) {
    const from = m.index + m[0].length; if (m.index < past || hidden.some(([a, b]) => m.index >= a && m.index < b) || OF_HIM_RE.test(value.slice(Math.max(0, m.index - 24), m.index))) continue;
    const inside = quotes.find(([a, b]) => m.index > a && m.index < b); const end = tellingEnd(value, from, inside ? inside[1] : -1); if (end <= from) continue;
    const spans = []; const saids = []; SAID_RE.lastIndex = from; let s; while ((s = SAID_RE.exec(value)) !== null && s.index < end) saids.push([s.index, s.index + s[0].length]);
    const turns = saids.map(([, b], i) => trimmed(value, b, i + 1 < saids.length ? saids[i + 1][0] : end)).sort((a, b) => b.words - a.words); if (turns.length) spans.push(turns[0]);
    spans.push(trimmed(value, saids.length === 1 && !(value.slice(from, saids[0][0]).match(WORD_RE) || []).length ? saids[0][1] : from, end)); past = end;
    if (!saids.length && !inside) { const before = value.slice(0, m.index).split(/[.\u061F!\n]/u).pop(); if (!PRAYED_FOR_RE.test(before) && !narrated(before)) continue; }
    if (BRACKETS_RE.test(value.slice(m.index, Math.min(value.length, end + 80)))) continue;
    const seen = new Set(); const runs = spans.filter((run) => { const words = foldArabic(value.slice(run.start, run.end)); if (run.words < (saids.length || inside ? TOLD_WORDS : DEED_WORDS) || seen.has(words) || !holds(words)) return false; seen.add(words); return true; }).map((run) => ({ start: run.start, end: run.end, matn: value.slice(run.start, run.end), whole: run === spans[spans.length - 1] || foldArabic(value.slice(run.start, run.end)) === foldArabic(value.slice(spans[spans.length - 1].start, spans[spans.length - 1].end)) }));
    if (runs.length) out.push({ start: m.index, end, runs });
  }
  return out;
}

/** `text` with the brackets of the hadiths it tells: { text, asked, written: [{ matn, brackets }] }. `ask(text, run)` is the takhrij of one run: { entries }; `ownTakhrij(words)`: the words of its sentence that lead to the telling name its book already, and nothing is said beside them; `once` (CC55 R1): nor where the words after the telling name it. */
export async function bracketTold(text, { pages = [], ask, room = TOLD_MAX, done = new Set(), ownTakhrij = () => false, narrated = () => false, from = 0, open = false, once = false } = {}) {
  const value = String(text == null ? '' : text); const page = ' ' + pages.map(foldArabic).join(' \n ') + ' ';
  const told = tellingsOf(value, (words) => !!words && page.includes(' ' + words + ' '), narrated).filter((one) => one.end > from && !(open && !/[\p{L}\p{N}]/u.test(value.slice(one.end))) && !one.runs.some((run) => done.has(foldArabic(run.matn))) && !ownTakhrij(value.slice(0, one.start).split(/[.\u061F!\n]/u).pop()) && !(once && namedAfter(value, one))).slice(0, Math.max(0, room)); if (!told.length) return { text: value, tellings: 0, asked: 0, written: [] };
  const found = await Promise.all(told.map(async (one) => { const answers = await Promise.all(one.runs.map(async (run) => { try { return placed(value, one, run, await ask(value, run), from); } catch { return null; } })); const good = answers.filter(Boolean); return good.find((one) => !one.put.includes(NO_RULING) && !Object.values(SAHIH_ALONE).some((alone) => one.put.includes('(' + alone + ')'))) || good[0] || null; })); // (the run whose ruling is known, else the Prophet's own words)
  let out = value; for (const one of found.filter(Boolean).sort((a, b) => b.at - a.at)) out = out.slice(0, one.at) + one.put + out.slice(one.at);
  for (const one of told) for (const run of one.runs) if (found[told.indexOf(one)]) done.add(foldArabic(run.matn));
  return { text: out, tellings: told.length, asked: told.reduce((sum, one) => sum + one.runs.length, 0), written: found.filter(Boolean).map((one) => ({ matn: one.matn, brackets: one.put.trim() })) };
}
const CLOSERS = '\u00BB\u201D")'; const GOES_ON_RE = /^\s*[:\uFF1A\u061F]/u; const SAYS_LAST_RE = new RegExp(START + SAYS + '\\s*$|[:\\uFF1A]\\s*$', 'u'); // a question waits for its answer, a verb of saying for what is said
/** What the pass wrote for one run, where it may stand: a book is named, and the talk does not go on after them. */
function placed(value, one, run, pass, from) {
  const entry = pass && (pass.entries || []).find((one) => one && one.matn === run.matn); if (!entry || entry.sourced !== true || entry.declined || !entry.parenthetical) return null;
  const put = ' (' + entry.parenthetical + ')'; const settle = (at) => { let place = at; if (!Number.isInteger(place) || place < run.end || place <= from) return -1; const dots = /^\s*(?:\.{2,}|\u2026)/u.exec(value.slice(place)); if (dots) place += dots[0].length; while (place < value.length && CLOSERS.includes(value[place])) place += 1; return GOES_ON_RE.test(value.slice(place)) || SAYS_LAST_RE.test(value.slice(0, place)) || TALK_GOES_ON_RE.test(value.slice(place, place + 60)) ? -1 : place; };
  let place = settle(entry.at); if (place < 0 && one.runs.some((each) => each.whole)) place = settle(one.end); // (the cited page holds the telling whole: it ends where the text ends it)
  return place < 0 ? null : { at: place, put, matn: run.matn };
}
