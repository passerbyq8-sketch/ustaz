// CC51 T (2026-12-28): A CREDIT THE CITED ROW CARRIES THOUGH IT DOES NOT SAY IT IN THOSE WORDS.
// MEASURED (CC51-evidence/T-MEASURE.txt; the 308 captured replies): the takhrij lock asks that a page say «narrated by al-Tirmidhi» in nearly the words of the sentence. Two kinds of true sentence never can:
//   (a) the row IS the collector's own book: a book does not say of itself that its author narrated the hadith. Carried where the hadith's words stand in that row whole, in a telling of the book's own (a chain leads into them,
//       and no footnote mark stands between the head of the item and them); where every narrator the sentence names stands in that chain in the order the sentence gives (the Companion last, right before the words); and where
//       what the sentence says he said of it («and he said: a sound hadith») stands in the row right behind the words. MEASURED, turn 287: «Abu Dawud from Abu Ayyub» stood on a row whose hadith is from Abu Sa'id, the other
//       man only in the editor's footnote; turn 2: a chain turned round. Neither is carried.
//   (c) the word is no credit to a collector: he who «told it» is a Companion or a man of the chain, and the row has him telling it; «agreed upon» of a ruling, where the row says it of the scholars; «whoever graded it weak»,
//       where the row has those words; and the noun «narrators», which is written like the verb.
// NOT here: a list of names («graded sound by A, B and C»), a credit out of another man's book. Those are judged as before. Nothing is written and nothing is cut: a credit found carried is handed to the lock as a proved page,
// and every other check of the unit stands. Pure.
import { normalizeArabic } from './route-classify.js';
import { TAKHRIJ_LADDER, ladderRowFor } from './takhrij-ladder.js';

const bareOf = (text) => String(text || '').replace(/\ufdfa/gu, ' صلى الله عليه وسلم ').replace(/[\u064b-\u0652\u0670\u0640\u0610-\u061a]/gu, '');
const plain = (text) => normalizeArabic(bareOf(text)).replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/gu, ' ').trim();
/** «Abu» in its three cases is one name. */
const oneCase = (word) => word.replace(/^([وف]?)اب[اي]$/u, '$1ابو');
const WORD = /[\p{L}\p{M}\p{N}\u0640]+/gu;
/** The words of a text in one spelling, each with its place in the text. */
const tokensOf = (text) => [...String(text || '').matchAll(WORD)].map((m) => ({ word: oneCase(plain(m[0])), start: m.index, end: m.index + m[0].length })).filter((t) => t.word);
const MARK = /\[\[\s*(\d+)\s*\]\]/gu;
const QUOTED = /[«\u201c"]([^«»\u201c\u201d"]*)[»\u201d"]/gu;
const wordsIn = (text) => plain(text).split(' ').filter(Boolean).map(oneCase);
const without = (word) => word.replace(/^[وف](?=\p{L}{2,})/u, '');

// ── (a) the collectors, by the ladder's own names, and their own books by its own ids ──
const headOf = (display) => wordsIn(String(display || '').split(' في ')[0]).join(' ');
const COLLECTORS = new Map(); // name -> the ids of his own books
for (const row of TAKHRIJ_LADDER) if (!row.grader) { const name = headOf(row.display); COLLECTORS.set(name, [...(COLLECTORS.get(name) || []), ...row.ids]); }
/** The collector whose name stands at this place of the words: { name, length }, or null. */
function collectorAt(words, at, first = words[at]) {
  const said = [first, ...words.slice(at + 1, at + 4)]; let skip = 0; if (said[0] === 'الامام') { skip = 1; }
  for (const length of [3, 2, 1]) {
    const name = said.slice(skip, skip + length).join(' ');
    if (said.length >= skip + length && COLLECTORS.has(name)) return { name, length: length + skip };
  }
  return null;
}
/** Is this row a book of this collector's own? By the ladder's id; else by its title and its author, both naming him. */
function ownBook(row, name) {
  if (!row || row.kind !== 'lib_book') return false;
  if ((COLLECTORS.get(name) || []).includes(String(row.subjectId || ''))) return true;
  if (ladderRowFor(row.subjectId)) return false;
  const author = wordsIn(row.author).join(' '); const title = ' ' + wordsIn(row.bookTitle || row.title).join(' ') + ' ';
  return (author === name || author.startsWith(name + ' ')) && name !== 'احمد' && name !== 'مالك' && name !== 'مسلم' && [name, 'ل' + name, name.replace(/^ال/u, 'لل')].some((form) => title.includes(' ' + form + ' '));
}

const CHAIN_WORDS = new Set(['حدثنا', 'حدثني', 'اخبرنا', 'اخبرني', 'انبانا', 'انبا', 'ثنا', 'نا', 'انا', 'ابنا', 'عن', 'سمعت']);
const NAME_ENDS = new Set(['مرفوعا', 'موقوفا', 'مرسلا', 'بلفظ', 'ولفظه', 'لفظه', 'ان', 'انه', 'انها', 'قال', 'قالت', 'وقال', 'رضي', 'في', 'من', 'ايضا', 'به', 'بنحوه', 'بمثله', 'النبي', 'رسول']);
/** The narrators a piece of the sentence names after its credit: { last, names } -- `last`: «of the hadith of X», so X tells the words himself. */
function narratorsIn(piece) {
  const tokens = tokensOf(piece); const names = []; let last = false; let k = 0;
  const opens = (i) => (tokens[i] && tokens[i].word === 'من' && tokens[i + 1] && ['حديث', 'طريق', 'روايه'].includes(tokens[i + 1].word) ? 2 : tokens[i] && tokens[i].word === 'عن' ? 1 : 0);
  while (k < tokens.length && !opens(k)) k += 1;
  if (k >= tokens.length) return { last, names };
  last = !(tokens[k].word === 'من' && tokens[k + 1].word !== 'حديث');
  while (k < tokens.length) {
    const step = opens(k); if (!step) break; k += step; const name = [];
    while (k < tokens.length && !opens(k) && !NAME_ENDS.has(tokens[k].word)) { if (name.length && /[^\s]/u.test(piece.slice(tokens[k - 1].end, tokens[k].start))) break; name.push(tokens[k].word); k += 1; }
    if (!name.length) { if (tokens[k] && ['النبي', 'رسول'].includes(tokens[k].word)) break; return { last, names: null }; }
    names.push(name);
    // (a prayer on the man may stand between him and the next link)
    if (tokens[k] && tokens[k].word === 'رضي') { let j = k; while (j < tokens.length && j < k + 5 && !opens(j)) j += 1; if (opens(j) && tokens[j].word === 'عن' && !/^عن/u.test(tokens[j - 1].word)) k = j; }
  }
  return { last, names };
}
const runAt = (tokens, words, from) => { for (let i = from; i + words.length <= tokens.length; i += 1) if (words.every((word, k) => tokens[i + k].word === word)) return i; return -1; };

/** Does this row, a book of his own, tell these words itself: by these narrators, and with this said of them right behind? */
function tellsItself(text, words, { last, names }, verdicts) {
  if (names === null) return false;
  const raw = bareOf(text); const tokens = tokensOf(raw);
  for (let at = runAt(tokens, words, 0); at >= 0; at = runAt(tokens, words, at + 1)) {
    const heads = [...raw.slice(0, tokens[at].start).matchAll(/(?:^|\s)[\d\u0660-\u0669]{1,6}\s*-\s/gu)]; const head = heads.length ? heads[heads.length - 1].index : 0;
    const lead = raw.slice(head, tokens[at].start); if (/\(\s*[\d\u0660-\u0669]{1,3}\s*\)/u.test(lead)) continue;
    const chain = tokensOf(lead).map((t) => t.word); if (!chain.some((word) => CHAIN_WORDS.has(without(word)))) continue;
    let from = 0; const chained = chain.map((word) => ({ word }));
    const inOrder = names.every((name, n) => { let i = runAt(chained, name, from); if (i < 0) return false; if (n === names.length - 1) for (let j = i; j >= 0; j = runAt(chained, name, j + 1)) i = j; from = i + name.length; return true; });
    if (!inOrder) continue;
    // «of the hadith of X»: he tells it himself -- after his name no other man stands before the words
    if (names.length && last && (chain.length - from > 14 || chain.slice(from).some((word, i, rest) => CHAIN_WORDS.has(without(word)) && !(word === 'عن' && ['النبي', 'رسول'].includes(rest[i + 1])) && !(without(word) === 'سمعت' && ['النبي', 'رسول'].includes(rest[i + 1]))))) continue;
    const behind = ' ' + tokens.slice(at + words.length, at + words.length + 60).map((t) => t.word).join(' ') + ' ';
    if (verdicts.every((verdict) => behind.includes(' ' + verdict + ' '))) return true;
  }
  return false;
}

/** A word that judges the telling itself (its chain, or where it stops). «With a weak chain», «mursal»: the lock's readers of a grade do not see these beside a credit, so a credit with one is judged as before. */
const JUDGED = /^[وف]?(?:ب|ل)?(?:ال)?(?:اسناد|سند|مرسل|موقوف|منقطع|معضل|معلق|مقطوع|معلول|معل|شاذ|منكر|ضعيف|صحيح|حسن|جيد|لين|واه)(?:ا|ه)?$/u;
const judgesIt = (text) => wordsIn(text).some((word) => JUDGED.test(word));

// ── (c) he who told it is no collector ──
const NOT_A_NAME = new Set(['في', 'من', 'عن', 'علي', 'الي', 'ان', 'انه', 'قال', 'قالت', 'به', 'ولا', 'لا', 'جماعه', 'الجماعه', 'غيره', 'وغيره', 'اخرون', 'الايمه', 'اصحاب', 'اهل', 'بعض', 'بعضهم', 'كل', 'كلهم', 'الشيخان', 'الخمسه', 'الاربعه', 'السته', 'السبعه', 'الثلاثه']);
const SKIPPED = new Set(['ايضا', 'كذلك', 'عنه', 'عنها', 'عنهما']);
const TELLING = new Set(['روي', 'رواه', 'رواها', 'رواهما', 'يروي', 'يرويه', 'فيرويه', 'ورواه', 'فرواه', 'ورواها', 'فروي', 'وروي', 'تابعه']);
const TOLD_VERB = /^(?:رواه|رواها|رواهما)$/u;
const TELLER_ENDS = new Set(['باسناده', 'بسنده', 'رضي', 'مرفوعا', 'مرسلا', 'موقوفا', 'قال', 'قالت', 'ان', 'انه', 'انها', 'في', 'من', 'بلفظ', 'بالشك', 'فقالوا', 'فقال']);
const JURISTS = ['بين اهل العلم', 'بين العلماء', 'بين الفقهاء', 'بين الايمه', 'بين المذاهب', 'عند اهل العلم', 'عند العلماء', 'عند الفقهاء', 'عند الايمه'];

/** The pieces a credit's own check needs: the text from it to the next credit or its own source mark, the rows that mark names. */
function pieceOf(body, spans, k, refs) {
  const span = spans[k]; const rest = body.slice(span.end); const mark = /(?:\[\[\s*\d+\s*\]\]\s*)+/u.exec(rest); const next = spans[k + 1] ? spans[k + 1].start - span.end : Infinity;
  const till = Math.min(next, mark ? mark.index : Infinity, rest.length);
  return { text: body.slice(span.start, span.end) + rest.slice(0, till), refs: mark ? [...mark[0].matchAll(MARK)].map((m) => Number(m[1])) : refs };
}

/**
 * The credits of this unit that its cited rows carry though the lock does not find them said: [{ passage }] for the lock's proved pages.
 * @param {object} o  body: the unit with its source marks; spansOf: the lock's own reader of credits; rows: the unit's cited rows; textOf: a row's text as the release reads it; asked: the hadith the question names, or ''
 */
export function carriedCredits({ body, spansOf, rows, textOf, asked = '', gradeSpansOf = () => [] }) {
  const said = String(body || ''); const spans = spansOf(said); if (!spans.length || !rows.length) return [];
  const byRef = new Map(rows.map((row) => [row.ref, row])); const allRefs = rows.map((row) => row.ref); const verdict = new Map();
  const every = [...said.matchAll(QUOTED)].map((m) => ({ at: m.index, end: m.index + m[0].length, words: wordsIn(m[1]), text: m[1] })); const quotes = every.filter((q) => q.words.length >= 4);
  spans.forEach((span, k) => {
    const { text, refs } = pieceOf(said, spans, k, allRefs); const cited = refs.map((ref) => byRef.get(ref)).filter(Boolean);
    const ok = cited.length > 0 && (own(span, text, cited) || (span.kind === 'attribution' && (noun(span) || agreed(span, cited) || teller(span, text, cited))) || whoever(span, cited));
    verdict.set(span.phrase, (verdict.has(span.phrase) ? verdict.get(span.phrase) : true) && ok);
  });
  const pages = []; const anchors = every.filter((q) => q.words.length >= 2 && !spansOf(q.text).length).map((q) => q.text); // (the lock ties a credit to the quotation beside it, short or long)
  for (const [phrase, ok] of verdict) if (ok) { pages.push({ title: '', passage: phrase }); for (const anchor of anchors) pages.push({ title: '', passage: phrase + ' ' + anchor }); }
  return pages;

  function own(span, text, cited) {
    if (span.kind !== 'attribution') return false;
    const tokens = tokensOf(text); const words = tokens.map((t) => t.word); let i = 1; if (words[i] === 'ايضا') i += 1; const names = [];
    while (i < words.length) { const first = names.length ? (/^و\p{L}/u.test(words[i]) ? words[i].slice(1) : '') : words[i]; const one = first ? collectorAt(words, i, first) : null; if (!one) break; names.push(one.name); i += one.length; }
    const after = names.length ? text.slice(tokens[i - 1].end) : ''; const begins = span.start + text.length - after.length;
    if (!names.length || (words[i] && /^و/u.test(words[i]) && !/^وقال|^ولفظه/u.test(words[i]) && !/^\s*[،,؛:]/u.test(after))) return false;
    const inPiece = quotes.filter((q) => q.at >= begins && q.end <= span.start + text.length); const worded = /(?:بلفظ|ولفظه)\s*[:\uff1a]?\s*/u.exec(bareOf(after));
    const verdictAt = /(?:^|[\s،,؛])(?:و|ف)?قال\s*(?:عنه|فيه|عقبه)?\s*[:\uff1a]/gu;
    const bare = bareOf(after); const verdicts = []; let cut = bare.length;
    if (!inPiece.length || worded) for (const m of bare.matchAll(verdictAt)) { const tail = bare.slice(m.index + m[0].length); if (!/^\s*[«"\u201c]?\s*(?:هذا\s+)?(?:حديث|حسن|صحيح|غريب|ضعيف|اسناده|إسناده)/u.test(tail)) continue; if (!verdicts.length) cut = m.index; verdicts.push(wordsIn(tail.split(/[»"\u201d]/u)[0]).join(' ')); }
    // a grade of the writer's own beside the credit is not read here
    if (gradeSpansOf(bare.slice(0, cut)).length || judgesIt(bare.slice(0, worded ? worded.index : inPiece.length ? Math.max(0, bare.search(/[«"\u201c]/u)) : cut).replace(/(^|\s)في\s+(?:ال)?(?:صحيح|سنن|مسند|جامع)\S*/gu, ' '))) return false;
    const narrators = narratorsIn(bare.slice(0, worded ? worded.index : inPiece.length ? Math.max(0, bare.search(/[«"\u201c]/u)) : cut));
    let sought = worded ? wordsIn(bare.slice(worded.index + worded[0].length, cut)) : inPiece.length ? inPiece[0].words : [];
    // the sentence quotes nothing: it speaks of the hadith the reader asked about, and only a narrator named in it can tie it to that hadith
    if (!sought.length) { if (!narrators.names || !narrators.names.length) return false; sought = wordsIn(asked); }
    if (sought.length < (narrators.names && narrators.names.length > 1 ? 2 : 3)) return false;
    return names.every((name) => cited.some((row) => ownBook(row, name) && tellsItself(textOf(row), sought, narrators, verdicts)));
  }
  function noun(span) { return /^[وف]?رواة$/u.test(bareOf(said.slice(span.start).match(WORD)?.[0] || '')); }
  function agreed(span, cited) {
    if (span.phrase !== 'متفق عليه') return false; const before = said.slice(0, span.start);
    if (/[«"\u201c]|<hadith/u.test(before) || wordsIn(before).some((word) => /^[وفبل]?(?:ال)?(?:حديث|احاديث|روايه|اثر|لفظ)$/u.test(word) || /^[وف]?(?:رواه|روي|قال|يقول)$/u.test(word))) return false;
    return cited.some((row) => { const page = ' ' + plain(textOf(row)) + ' '; return JURISTS.some((who) => ['عليه', 'عليها', 'عليهما'].some((on) => page.includes(' متفق ' + on + ' ' + who + ' '))); });
  }
  function teller(span, text, cited) {
    const bare = bareOf(text); const tokens = tokensOf(bare); if (!tokens.length || !TOLD_VERB.test(without(tokens[0].word))) return false; let i = 1; while (tokens[i] && SKIPPED.has(tokens[i].word)) i += 1;
    if (!tokens[i] || NOT_A_NAME.has(tokens[i].word) || collectorAt(tokens.map((t) => t.word), i)) return false;
    const words = []; const from = i; let chained = false;
    for (; i < tokens.length; i += 1) { const word = tokens[i].word; if (i > from && /[^\s]/u.test(bare.slice(tokens[i - 1].end, tokens[i].start))) break; if (word === 'عن') chained = true; if (TELLER_ENDS.has(word) && !(chained && word === 'من')) break; words.push(word); }
    if (!words.length || words[words.length - 1] === 'عن') return false;
    const quote = quotes.find((q) => q.at >= span.end && q.end <= span.start + text.length);
    if (tokens.slice(from).some((t) => t.start < (quote ? quote.at - span.start : Infinity) && /^[وف]?ب?(?:اسناد|سند|مرسل|موقوف|منقطع|معضل)ا?$/u.test(t.word))) return false; // (as above; «with his chain» judges nothing)
    return cited.some((row) => {
      const page = tokensOf(bareOf(textOf(row)));
      for (let at = runAt(page, words, 0); at >= 0; at = runAt(page, words, at + 1)) {
        const told = page.slice(Math.max(0, at - 2), at).some((t) => TELLING.has(t.word)) || (page[at + words.length] && page[at + words.length].word === 'عن') || chained;
        if (!quote) { if (told) return true; continue; }
        const begin = runAt(page, quote.words, at + words.length); if (begin >= 0 && begin - at - words.length <= 24) return true;
      }
      return false;
    });
  }
  function whoever(span, cited) {
    const before = wordsIn(said.slice(0, span.start)); const word = without(wordsIn(said.slice(span.start, span.end))[0] || ''); const who = before[before.length - 1] || '';
    const link = without(who) === 'من' ? 'من' : who === 'او' ? 'او' : ''; if (!link || !/(?:ها|ه)$/u.test(word)) return false;
    const stem = word.replace(/(?:ها|ه)$/u, ''); return cited.some((row) => { const page = ' ' + plain(textOf(row)) + ' '; return [stem, word].some((form) => page.includes(' ' + link + ' ' + form + ' ') || page.includes(' و' + link + ' ' + form + ' ')); });
  }
}
