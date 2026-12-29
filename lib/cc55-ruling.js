// CC55 R2 (2026-12-29): THE RULING IS TOLD WITH ITS PROOF. MEASURED (CC55-evidence/R2-MEASURE.md; 308 captured replies, 432 answers): in 42 answers the first sentence was held and the reply went on. The causes, by count:
//   - a ruling read as a sentence that looks back: "is disliked" (its last letter was read as a pronoun), "it is obligatory on her to", "the ruling of this matter is";
//   - a lead-in ("the scholars differed, and this is what I found:") that is one unit with what stands on the next line: held, it took the first view with it;
//   - a credit at the sentence's end ("as so-and-so gave as a fatwa", "and it is the saying of ...") of which one name is on no cited page: the whole sentence went for it;
//   - a name that is no name: "you two agreed" read as the agreement of the scholars, a council of senior scholars read as "the scholars", "to the customer" read as a man.
// Everything here only cuts or tells apart; no word is written, and what is left is judged again by every check of the release. Pure.
import { normalizeArabic } from './route-classify.js';
import { answerRefuses } from './cc51-ruled.js';

const MARKS = /[\u064b-\u0652\u0670\u0640\u0610-\u061a]/gu; const REFS = /\[\[[^\]]*\]\]/gu;
const bare = (text) => String(text || '').replace(REFS, ' ').replace(MARKS, '').replace(/[ \t\u00a0]+/gu, ' ').trim();
const folded = (text) => normalizeArabic(bare(text)).replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/gu, ' ').trim();

/** The reasons a sentence is lost for whom it credits, and those a lead-in with no mark is lost for. */
export const LOST_TO_A_NAME = new Set(['unsupported_attribution', 'unsupported_group', 'unsupported_school', 'unsupported_consensus']);
export const LOST_TO_A_LEAD = new Set([...LOST_TO_A_NAME, 'uncited_attribution', 'uncited_ruling']);

const OWN_LAST_LETTER = /^[يت]كره$/u; // "is disliked": the letter is the verb's own
const ON_THE_ASKER = /^(?:يجب|يلزم|يجوز|يحرم|يستحب|يشرع|يكره|يكفي)(?:ه|ها|هم)? (?:(?:عليه|عليها|عليهم|عليهما|له|لها|لهم|لهما) )?ان /u;
const OF_THIS_MATTER = /^(?:حكم|جواب) (?:هذا|هذه) \S+ /u;
/** Does this sentence open on a ruling though its first words look like a pointer? `head`: nothing of this answer was told before it, so its pronoun is of whom the reader asked about. */
export function opensOnRuling(text, head) {
  const said = folded(text); const first = said.split(' ')[0] || '';
  if (OWN_LAST_LETTER.test(first)) return !/^\S+ (?:ذلك|هذا|هذه|تلك|له|لها|لهم|عنده|عندهم)(?: |$)/u.test(said);
  return head === true && (ON_THE_ASKER.test(said) || OF_THIS_MATTER.test(said));
}

/** A lead-in and what stands on the line after it, where they are one unit: { lead, rest }; else null. */
export function leadAndRest(body) {
  const m = /^([^\n]*[:\uff1a])[ \t\u00a0]*\n+([\s\S]*\S)\s*$/u.exec(String(body || '').trim());
  return m && !/^\s*[#<|]/u.test(m[1]) && !REFS_IN.test(m[1]) && folded(m[1]).split(' ').length > 2 ? { lead: m[1].trim(), rest: m[2].trim() } : null;
}
const REFS_IN = /\[\[\s*\d+/u;

// A credit that closes a sentence: "as X gave as a fatwa", "and it is the saying of X", "and by it said X", "and X chose it", "and in that there is detail among the scholars".
const CREDITS = new RegExp('^(?:' + [
  'كما (?:افت[يا]|قال|ذكر|نقل|بين|قرر|نص|صرح|حك[يا]|اختار|رجح|ذهب)\\S*',
  'و(?:هو|هذا|هي|هذه|ذلك) (?:هو |ايضا )?(?:(?:ال)?قول|مذهب|اختيار|راي|ترجيح|فتوي|ما (?:افت[يا]|ذهب|رجح|اختار|قرر|عليه)\\S*|الذي (?:افت[يا]|رجح|اختار|عليه)\\S*|المعتمد|المشهور|المذهب|الصحيح|الراجح)',
  'و(?:به|اليه|عليه|بهذا|بذلك) (?:قال|افت[يا]|ذهب|اخذ|جزم|فتوي|العمل)\\S*',
  'و(?:قد )?(?:اختار|رجح|قرر|نقل|ذكر|حك[يا]|صوب)(?:ه|ها)',
  'و(?:افت[يا]|قال|جزم|اخذ) (?:به|بها|بذلك|بهذا)',
  'وممن (?:قال|افت[يا]|ذهب|اختار|رجح)\\S*',
  'وفي (?:ذلك|هذا|المساله|هذه المساله) (?:خلاف|تفصيل|قولان|اقوال)', 'وفيه?ا? (?:خلاف|تفصيل|قولان)',
].join('|') + ')(?= |$)', 'u');
// ...and what may never be taken out with it: an exception, a condition, a contrary view, a grade, a hadith's book, a reason
const NEVER = /(?:^| )[وف]?(?:ان|قد|كان|كانت|انما|الا|اذا|ان لم|ما لم|لو|بشرط|لكن|لكنه|لكنها|غير ان|بل|خلاف[اه]?ا?|خالف\S*|دون|سوي|عدا|حتي|بخلاف|ضعف\S*|ضعيف\S*|صحح\S*|صحيح (?:البخاري|مسلم)|حسنه|رواه|اخرجه|متفق|حديث|لان\S*|لقول\S*|لحديث|لما|لا|ليس|ليست|لم|يجب|يجوز|يحرم|يكره|يستحب|يصح|يبطل|يلزم)(?= |$)/u;
const NAMES_CUT = /[ \t\u00a0]*[،,][ \t\u00a0]*(?=و\S)|[ \t\u00a0]+(?=و(?:ابن|ابو|أبو|أبي|ال|عبد|محمد|أحمد|مالك|داود|إسحاق|غيره|غيرهم)\S*)/u;
const TITLES = /(?:^| )(?:شيخ الاسلام|الشيخ|الشيخان|الامام|العلامه|الحافظ|القاضي|فضيله|سماحه|رحمه الله|رحمهم الله|رضي الله عنهم?|وغيره|وغيرهم|وغيرهما|ايضا|كذلك)(?= |$)/gu;
const MOST = 6; // names in a list whose parts are tried one by one

const balanced = (text) => (text.match(/«/gu) || []).length === (text.match(/»/gu) || []).length && (text.match(/\(/gu) || []).length === (text.match(/\)/gu) || []).length;

/**
 * The sentence without a credit that closes it, the least taken out first: without one of the names of its list, then without the whole credit. Its source marks stay, and its stop. Each: { text, names } -- the names
 * the credit still holds, every one of which is asked of the cited pages. The first of the list is the sentence as it stands, with all of them ({ text: null, names }). [] where the sentence closes on no credit, or the credit holds what may not be taken out.
 */
export function withoutCredit(body) {
  const said = String(body || '').trim(); const lead = leadAndRest(said); const line = lead ? lead.lead : said; const after = lead ? said.slice(said.indexOf(lead.lead) + lead.lead.length) : '';
  if (!lead && /\n/u.test(said)) return [];
  const tail = /((?:[ \t\u00a0]*(?:\[\[[^\]]*\]\]|[.\u061b]))*[ \t\u00a0]*[:\uff1a]?)$/u.exec(line)[1]; const core = line.slice(0, line.length - tail.length); const out = [];
  const credits = [...core.matchAll(/[،,؛][ \t\u00a0]*/gu)].map((m) => ({ from: m.index, text: core.slice(m.index + m[0].length) })).filter((one) => CREDITS.test(folded(one.text))).reverse();
  for (const at of credits) {
  const head = core.slice(0, at.from).trimEnd(); if (folded(head).split(' ').length < 4 || !balanced(head) || !balanced(at.text) || NEVER.test(folded(at.text).replace(CREDITS, ''))) break;
  const inside = [...at.text.matchAll(REFS)].map((m) => m[0]); const own = new Set([...head.matchAll(REFS), ...tail.matchAll(REFS)].map((m) => m[0])); const marks = [...new Set(inside)].filter((mark) => !own.has(mark)).join('');
  const end = (text, gone) => text + (gone && marks ? ' ' + marks : '') + tail + after;
  const namesOf = (list) => list.map((part) => folded(part).replace(CREDITS, '').replace(/^و(?=\S)/u, '').replace(TITLES, ' ').replace(/\s+/gu, ' ').trim()).filter(Boolean);
  const parts = at.text.split(NAMES_CUT).map((part) => part.trim()).filter(Boolean);
  out.push({ text: null, names: namesOf(parts) });
  if (parts.length > 1 && parts.length <= MOST && !inside.length) {
    const [first, ...more] = parts; const opener = CREDITS.exec(folded(first)); const kept = (list) => ({ text: end(head + '، ' + list.join('، '), false), names: namesOf(list) });
    for (let i = more.length; i > 0; i -= 1) out.push(kept(parts.filter((_, k) => k !== i)));
    // the first name is the one no page carries: the verb stands before the second
    const words = first.split(/\s+/u); const verb = words.slice(0, opener[0].split(' ').length).join(' '); if (words.length > opener[0].split(' ').length) out.push(kept([verb + ' ' + more[0].replace(/^و/u, ''), ...more.slice(1)]));
  }
  out.push({ text: end(head, true), names: [] });
  }
  return out;
}

/** Do all the fatwas among these rows rule the other way than these words (lib/cc51-ruled.js)? */
export function ruledAgainst(rows, said) { const fatwas = rows.filter((row) => row && row.kind === 'fatwa'); return fatwas.length > 0 && fatwas.every((row) => answerRefuses(row, said)); }

/** Is what was read as a man's name no name at all: it opens on a particle ("to the customer", "that what the imam did", "as for its manner")? */
export function namesNobody(authority) { return /^\s*(?:على|إلى|بأن|بأنه|بأنها|بأنهم|بال[\u0621-\u064a]+|في|من|عن|أن|أنه|أنها|أما)(?:\s|$)/u.test(bare(authority)); } // (read on the letters as written: folded, "to" is the name Ali)

const BODY_NAME = /(?:^| )(?:[وفبل])?(?:ال)?(?:هيئه|مجلس|لجنه|مجمع|رابطه|اتحاد|ندوه|دار)(?: \S+){0,2} (?:العلماء|الفقهاء|علماء|فقهاء)(?= |$)/gu;
/** The folded sentence without the name of a council a cited page carries ("the council of senior scholars": not "the scholars"), and without "you two agreed", which is of the ones who ask. */
export function withoutBodies(text, pages) {
  return String(text || '').replace(BODY_NAME, (name) => { const own = name.trim().replace(/^[وفبل]?(?:ال)?(?:مجلس )?/u, ''); return pages.some((page) => page.includes(own)) ? ' ' : name; }).replace(/(?<=^| )[وفل]?(?:ما )?اتفقت(?:م|ما|ن)(?= |$)/gu, ' ').replace(/ {2,}/gu, ' ');
}

/** Does the page tell the ruling first and then whose it is ("he has no maintenance ..., and it is the school of Ahmad")? The clause that opens so. */
export const tellsWhoseItIs = (clause) => /^\s*و(?:هو|هذا|به|اليه|هي) (?:مذهب|قول|راي|اختيار|قال|ذهب|المذهب|المشهور)/u.test(normalizeArabic(bare(clause)));

/** Does the sentence say its words stand "in another place of it" -- of a book named before it, which its own mark may not be? */
export const inAnotherPlace = (text) => /(?:^| )[وف]?في (?:موضع|مكان|باب) \S+ من(?:ه|ها)(?= |$)/u.test(folded(text));
/** Does this heading tell a view ("the first view: it is valid in every mosque"), so that "it was held by" under it has what it points at? */
export const tellsAView = (heading) => /^\s*[#*\s]*(?:ال)?(?:قول|رأي|راي|مذهب|وجه|اتجاه)\s+ال\S+\s*[:\uff1a]\s*\S+(?:\s+\S+)+/u.test(bare(heading));

const PROOF = /^[وف]?(?:من )?(?:(?:ال)?(?:دليل|ادله|حجه|مستند|برهان|شاهد)(?:ه|ها|هم|نا)?|يدل|تدل|دل|دلت|استدل\S*|يستدل|يشهد|يويد\S*|مما (?:يدل|يويد|يشهد)\S*|لقول\S*|لحديث|لما (?:رو[يا]|ثبت|جاء)\S*)(?= |$)/u;
/** Does this sentence open on the proof of something told before it? */
export const opensOnProof = (text) => !/^\s*[#<|]/u.test(String(text || '')) && PROOF.test(folded(text));
