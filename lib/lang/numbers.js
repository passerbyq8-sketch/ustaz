// lib/lang/numbers.js -- ORDER BRAIN-D B1, rule C2 (2026-12-04): THE NUMBERS OF THE ARABIC TEXT ARE THE NUMBERS OF ITS TRANSLATION.
//
// MEASURED (the first examination's Kurdish, Turkish and Spanish controls): a translation that changed "2" to "4" was
// accepted on both boundaries -- the answer going out (settle) and the question coming in (translateQuestionInPlace).
// Nothing compared the numbers. This module compares them, by code, and reads no question wording and no language list:
//
//   - a NUMERAL is a run of decimal digits in any script (ASCII, Arabic-Indic, Persian, Devanagari, Bengali, ...), read by
//     its digits alone, so "1,000", "1.000" and "1000" are one number and so are "2.5" and "2,5";
//   - the NUMBER WORDS are the Arabic ones (the Arabic side is the one side whose words this code can read with certainty):
//     cardinals, tens, hundreds, thousands, their compounds, and the ordinals.
//
// ARABIC -> OTHER (the answer going out), numbersAgree(arabic, translation):
//   every numeral of the Arabic stands in the translation as a numeral, and every numeral of the translation is a numeral
//   of the Arabic or a number the Arabic states in words.
// OTHER -> ARABIC (the question coming in), numbersAgree(arabic, readerText, { arabicIsSource: false }): every numeral the
//   reader wrote stands in the Arabic as a numeral or as its Arabic number word.
//
// WHAT IT DOES NOT DO: an Arabic number word that the translation also writes as a WORD of its own language is not compared
// (that needs the number words of every language, and a wrong table refuses good translations). A sentence that states a
// fraction in words ("a quarter of a tenth") may be translated with the fraction's figure, so its added numerals are not
// tested. Both are stated in the report.
const ZEROS = [0x30, 0x660, 0x6f0, 0x7c0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0xe50, 0xed0, 0xf20, 0x1040, 0x17e0, 0x1810, 0xff10];
const digitOf = (ch) => { const cp = ch.codePointAt(0); for (const zero of ZEROS) if (cp >= zero && cp <= zero + 9) return String(cp - zero); return ''; };
const DIGIT_CLASS = ZEROS.map((zero) => String.fromCodePoint(zero) + '-' + String.fromCodePoint(zero + 9)).join('');
const NUMERAL_RE = new RegExp('[' + DIGIT_CLASS + ']+(?:[.,\\u066b\\u066c][' + DIGIT_CLASS + ']+)*', 'gu');
// what is not the text's own prose: the placeholders of protected quotations, citation marks, and tags with their attributes
const plain = (text) => String(text || '').replace(/\[\[[^\]]*\]\]/gu, ' ').replace(/<[^>]*>/gu, ' ');
const stripZeros = (digits) => digits.replace(/^0+(?=\d)/u, '');
/**
 * The numerals of a text, each in one spelling: "1,000" = "1.000" = "1000"; "2,5" = "2.5"; "1,2,3" is three numbers.
 */
export function numeralsOf(text) {
  const out = new Set();
  for (const m of plain(text).matchAll(NUMERAL_RE)) {
    const parts = m[0].split(/[.,٫٬]/u).map((part) => [...part].map(digitOf).join(''));
    if (parts.length === 1) out.add(stripZeros(parts[0]));
    else if (parts[0].length <= 3 && parts.slice(1).every((part) => part.length === 3)) out.add(stripZeros(parts.join('')));   // grouped thousands
    else if (parts.length === 2) { const frac = parts[1].replace(/0+$/u, ''); out.add(stripZeros(parts[0]) + (frac ? '.' + frac : '')); }   // a decimal
    else for (const part of parts) out.add(stripZeros(part));
  }
  return out;
}
// Numerals that are not decimal digits: the Chinese and the Ethiopic ones, for the numbers one to ten. A translation into a
// script that writes "2" with its own numeral has written the numeral.
const OWN_NUMERALS = { 1: '一፩', 2: '二两兩፪', 3: '三፫', 4: '四፬', 5: '五፭', 6: '六፮', 7: '七፯', 8: '八፰', 9: '九፱', 10: '十፲' };
const writtenInOwnNumerals = (n, text) => !!OWN_NUMERALS[n] && [...OWN_NUMERALS[n]].some((ch) => String(text || '').includes(ch));

const fold = (text) => String(text || '').replace(/[ً-ٰٟـ]/gu, '').replace(/[آأإٱ]/gu, 'ا').replace(/ى/gu, 'ي').replace(/ة/gu, 'ه');
const UNIT = new Map(Object.entries({
  'واحد': 1, 'واحده': 1, 'احد': 1, 'احدي': 1,
  'اثنان': 2, 'اثنين': 2, 'اثنتان': 2, 'اثنتين': 2, 'ثنتان': 2, 'ثنتين': 2, 'اثنا': 2, 'اثني': 2, 'اثنتا': 2, 'اثنتي': 2,
  'ثلاث': 3, 'ثلاثه': 3, 'اربع': 4, 'اربعه': 4, 'خمس': 5, 'خمسه': 5, 'ست': 6, 'سته': 6, 'سبع': 7, 'سبعه': 7,
  'ثمان': 8, 'ثماني': 8, 'ثمانيه': 8, 'تسع': 9, 'تسعه': 9,
}));
const TEN = new Map(Object.entries({ 'عشر': 10, 'عشره': 10 }));
const TENS = new Map(Object.entries({
  'عشرون': 20, 'عشرين': 20, 'ثلاثون': 30, 'ثلاثين': 30, 'اربعون': 40, 'اربعين': 40, 'خمسون': 50, 'خمسين': 50,
  'ستون': 60, 'ستين': 60, 'سبعون': 70, 'سبعين': 70, 'ثمانون': 80, 'ثمانين': 80, 'تسعون': 90, 'تسعين': 90,
}));
const HUNDRED = new Map(Object.entries({
  'مئه': 100, 'مائه': 100, 'مئتان': 200, 'مئتين': 200, 'مائتان': 200, 'مائتين': 200,
  'ثلاثمئه': 300, 'ثلاثمائه': 300, 'اربعمئه': 400, 'اربعمائه': 400, 'خمسمئه': 500, 'خمسمائه': 500, 'ستمئه': 600, 'ستمائه': 600,
  'سبعمئه': 700, 'سبعمائه': 700, 'ثمانمئه': 800, 'ثمانمائه': 800, 'ثمانيمئه': 800, 'ثمانيمائه': 800, 'تسعمئه': 900, 'تسعمائه': 900,
}));
const THOUSAND = new Map(Object.entries({ 'الف': 1000, 'الفان': 2000, 'الفين': 2000, 'الاف': 1000, 'مليون': 1000000 }));
const ORDINAL = new Map(Object.entries({
  'اول': 1, 'اولي': 1, 'اولا': 1, 'ثاني': 2, 'ثانيه': 2, 'ثانيا': 2, 'ثالث': 3, 'ثالثه': 3, 'ثالثا': 3, 'رابع': 4, 'رابعه': 4, 'رابعا': 4,
  'خامس': 5, 'خامسه': 5, 'خامسا': 5, 'سادس': 6, 'سادسه': 6, 'سادسا': 6, 'سابع': 7, 'سابعه': 7, 'سابعا': 7, 'ثامن': 8, 'ثامنه': 8, 'ثامنا': 8,
  'تاسع': 9, 'تاسعه': 9, 'تاسعا': 9, 'عاشر': 10, 'عاشره': 10, 'عاشرا': 10,
}));
// A word that states a part, not a count: the sentence may be translated with the part's figure ("2.5%").
const FRACTION_RE = /(?:^|\s)[وفبل]?(?:ال)?(?:نصف|ثلث|ثلثان|ثلثين|ثلثي|ربع|سدس|ثمن)(?=\s|$)|[%٪]|بالمئه|بالمائه|في\s+المئه|في\s+المائه/u;
// the two-ness the Arabic states with the dual and no number word ("two rak'ahs" is one word)
const DUAL_RE = /(?:تان|تين|ان|ين)$/u;
const valueOf = (word) => {
  for (const table of [UNIT, TEN, TENS, HUNDRED, THOUSAND, ORDINAL]) if (table.has(word)) return { n: table.get(word), kind: table === UNIT ? 'unit' : table === TEN ? 'ten' : table === TENS ? 'tens' : table === HUNDRED ? 'hundred' : table === THOUSAND ? 'thousand' : 'ordinal' };
  return null;
};
// one written word -> its number, the particles a number is written with taken off (wa-, fa-, bi-, li-, ka-, al-)
function readWord(raw) {
  const word = raw.replace(/[^ء-ي]/gu, '');
  if (!word) return null;
  const tries = [word, word.replace(/^ال/u, ''), word.replace(/^[وفبلك]/u, ''), word.replace(/^[وفبلك]ال/u, ''), word.replace(/^[وف][بلك]/u, ''), word.replace(/^[وف][بلك]ال/u, ''), word.replace(/^لل/u, ''), word.replace(/^[وف]لل/u, '')];
  for (let i = 0; i < tries.length; i += 1) { const hit = tries[i] && valueOf(tries[i]); if (hit) return { ...hit, joined: i >= 2 && /^[وف]/u.test(word) }; }
  return null;
}
/** The numbers an Arabic text states in words: every number word, and every compound they form ("five and twenty", "three thousand"). */
export function arabicNumberWords(text) {
  const out = new Set();
  const words = fold(plain(text)).split(/[^ء-ي]+/u).filter(Boolean);
  let chain = [];
  const close = () => {
    if (!chain.length) return;
    let total = 0; let current = 0;
    for (const item of chain) {
      out.add(String(item.n));
      if (item.kind === 'ordinal') { continue; }
      if (item.kind === 'hundred' && item.n === 100 && current > 0 && current < 10) current *= 100;
      else if (item.kind === 'thousand') { total += (current || 1) * item.n; current = 0; }
      else current += item.n;
      out.add(String(total + current));
    }
    chain = [];
  };
  for (const raw of words) {
    const hit = readWord(raw);
    if (hit) chain.push(hit); else close();
  }
  close();
  if (words.some((word) => word.length >= 5 && DUAL_RE.test(word))) out.add('2');
  return out;
}
export const statesFraction = (text) => FRACTION_RE.test(fold(plain(text)));

/**
 * Do the numbers of an Arabic text and of its counterpart in another language agree?
 * @param {string} arabic the Arabic side (the answer before translation, or the question after it)
 * @param {string} other the other side
 * @param {{ arabicIsSource?: boolean }} [opts] true (default) when the Arabic is the text that was translated
 */
export function numbersAgree(arabic, other, { arabicIsSource = true } = {}) {
  const ar = numeralsOf(arabic); const ot = numeralsOf(other);
  if (!ar.size && !ot.size) return true;
  const words = arabicNumberWords(arabic);
  // 1. a numeral of the other side that the Arabic neither writes nor states in words. "1" needs no word: the Arabic
  //    says one with the singular. A sentence that states a fraction may be translated with the fraction's figure.
  const fraction = arabicIsSource && statesFraction(arabic);
  for (const n of ot) {
    if (ar.has(n) || words.has(n) || n === '1' || fraction) continue;
    return false;
  }
  // 2. the answer going out: a numeral of the Arabic that the translation does not write. (The question coming in is not
  //    tested this way: a reader may write a number in words of a language this code does not read, and the Arabic may
  //    then write it as a figure -- nothing was changed.)
  if (arabicIsSource) {
    for (const n of ar) {
      if (ot.has(n) || writtenInOwnNumerals(n, other)) continue;
      return false;
    }
  }
  return true;
}
