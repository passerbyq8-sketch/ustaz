// lib/estate-reply.js -- ORDER CC46 F (2026-12-27): THE QUESTION THAT DIVIDES AN ESTATE, READ STRICTLY; THE SERVER'S TABLE; AND WHAT THE WRITER MAY SAY BESIDE IT.
// Pure. The shares are worked out in lib/estate-shares.js and nowhere else; the sentences the reader sees and the one the writer is told are the owner's
// (lib/cc46-lines.js). The Arabic of this file is part F's closed names: the heirs' as the law names them, the shares', the numbers', the words that ask for a
// division, and the names of money.
//
// STRICT (F2): every word of the question is accounted for -- the one who died, an heir and his number, a joining word, the asking of the division, one sum of
// money. ONE WORD LEFT OVER AND NOTHING OF PART F ACTS: a debt, a will, a pregnancy, a killer, an heir who died first, a second death are all words that stand
// in no set here. So is every word of a speaker's own kin ("my father"): the one who asks may himself be an heir he did not name. A plural with no number is
// not guessed; a form that is written alike for two people (his father / a mother, with the tied ta written as ha) is not read.
//
// CC47 R (2026-12-27): EVERY ROW SAYS WHY. The reason of a share is the owner's sentence (lib/cc47-lines.js) for the rule that gave it, handed out by the calculator
// with the share; one who takes nothing carries the name of the nearest heir who shuts him, or that nothing was left. A case the owner's sentences do not
// cover writes its row as it stood. And the question may say two things more: a sum behind a joining word, and "only" after the heirs.
import { estateShares, ESTATE_WHY } from './estate-shares.js';
import { CC46_FLINE, CC46_FTITLE, CC46_FROW, CC46_FEACH, CC46_FSUM, CC46_FBASE, CC46_FAWL, CC46_FTASHIH, CC46_FNONE, cc46Fill } from './cc46-lines.js';
import { cc47Reason } from './cc47-lines.js';
import { cc48Reason } from './cc48-lines.js';

/** Why nothing was worked out: the calculator's closed words, and the reader's two. */
export const ESTATE_STAND_DOWN = Object.freeze(['not_read', 'meanings_differ', ...ESTATE_WHY]);

const words = (text) => text.split(' ');
const setOf = (text) => new Set(words(text));
/** The letters as this file compares them: no marks, one alef, one ya; THE TIED TA IS KEPT APART FROM HA (a grandmother is not "his grandfather"). */
const plain = (text) => String(text == null ? '' : text).normalize('NFC')
  .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/gu, '')
  .replace(/[أإآٱ]/gu, 'ا').replace(/ى/gu, 'ي').replace(/ؤ/gu, 'و').replace(/ئ/gu, 'ي')
  .replace(/[٠-٩]/gu, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/gu, (d) => String(d.charCodeAt(0) - 0x06F0));

// ---- the heirs' names ------------------------------------------------------------------------------------------------------------------------------------
// form -> { k: the kinds it may mean, n: 1, 2 or 'p' (a plural: it needs its number), own: '' | 'h' (his) | 'ha' (hers), word: which noun it is }
const FORMS = new Map();
const put = (word, k, n, forms, own = '') => { for (const form of words(forms)) FORMS.set(form, { word, k, n, own }); };
put('husband', ['husband'], 1, 'زوج زوجا الزوج'); put('husband', ['husband'], 1, 'زوجها', 'ha');
put('wife', ['wife'], 1, 'زوجة الزوجة زوجه'); put('wife', ['wife'], 1, 'زوجته', 'h'); put('wife', ['wife'], 2, 'زوجتان زوجتين الزوجتان الزوجتين'); put('wife', ['wife'], 'p', 'زوجات الزوجات');
put('father', ['father'], 1, 'اب ابا الاب والد والدا الوالد'); put('father', ['father'], 1, 'ابوه اباه ابيه', 'h'); put('father', ['father'], 1, 'ابوها اباها ابيها والدها', 'ha');
put('mother', ['mother'], 1, 'ام اما الام والدة الوالدة'); put('mother', ['mother'], 1, 'امه والدته', 'h'); put('mother', ['mother'], 1, 'امها والدتها', 'ha');
// (the bare dual of "parent" without its article is written as "and the debt" is: it is not read)
put('parents', ['father', 'mother'], 1, 'ابوين ابوان الابوين الابوان الوالدين الوالدان'); put('parents', ['father', 'mother'], 1, 'ابويه والديه', 'h'); put('parents', ['father', 'mother'], 1, 'ابويها والديها', 'ha');
put('son', ['son'], 1, 'ابن ابنا الابن'); put('son', ['son'], 1, 'ابنها', 'ha'); put('son', ['son'], 2, 'ابنان ابنين الابنان الابنين'); put('son', ['son'], 'p', 'ابناء الابناء بنين بنون البنين البنون');
put('child', ['son'], 1, 'ولد ولدا الولد'); put('child', ['son'], 2, 'ولدان ولدين الولدان الولدين'); put('child', ['son'], 'p', 'اولاد الاولاد');
put('daughter', ['daughter'], 1, 'بنت بنتا البنت ابنة الابنة'); put('daughter', ['daughter'], 1, 'بنته ابنته', 'h'); put('daughter', ['daughter'], 1, 'بنتها ابنتها', 'ha');
put('daughter', ['daughter'], 2, 'بنتان بنتين البنتان البنتين ابنتان ابنتين الابنتان الابنتين'); put('daughter', ['daughter'], 'p', 'بنات البنات');
put('brother', ['fullBrother', 'paternalBrother', 'maternalBrother'], 1, 'اخ اخا الاخ'); put('brother', ['fullBrother', 'paternalBrother', 'maternalBrother'], 1, 'اخاه اخيه', 'h');
put('brother', ['fullBrother', 'paternalBrother', 'maternalBrother'], 1, 'اخوها اخاها اخيها', 'ha'); put('brother', ['fullBrother', 'paternalBrother', 'maternalBrother'], 2, 'اخوان اخوين الاخوان الاخوين');
put('brother', ['fullBrother', 'paternalBrother', 'maternalBrother'], 'p', 'اخوة الاخوة');
put('sister', ['fullSister', 'paternalSister', 'maternalSister'], 1, 'اخت اختا الاخت'); put('sister', ['fullSister', 'paternalSister', 'maternalSister'], 1, 'اخته', 'h');
put('sister', ['fullSister', 'paternalSister', 'maternalSister'], 1, 'اختها', 'ha'); put('sister', ['fullSister', 'paternalSister', 'maternalSister'], 2, 'اختان اختين الاختان الاختين');
put('sister', ['fullSister', 'paternalSister', 'maternalSister'], 'p', 'اخوات الاخوات');
put('fullBrother', ['fullBrother'], 1, 'شقيق شقيقا الشقيق'); put('fullBrother', ['fullBrother'], 1, 'شقيقها', 'ha'); put('fullBrother', ['fullBrother'], 2, 'شقيقان شقيقين الشقيقان الشقيقين'); put('fullBrother', ['fullBrother'], 'p', 'اشقاء الاشقاء');
put('fullSister', ['fullSister'], 1, 'شقيقة الشقيقة'); put('fullSister', ['fullSister'], 1, 'شقيقته', 'h'); put('fullSister', ['fullSister'], 1, 'شقيقتها', 'ha');
put('fullSister', ['fullSister'], 2, 'شقيقتان شقيقتين الشقيقتان الشقيقتين'); put('fullSister', ['fullSister'], 'p', 'شقيقات الشقيقات');
put('grandfather', ['grandfather', 'distantKin'], 1, 'جد جدا الجد'); put('grandfather', ['grandfather', 'distantKin'], 1, 'جدها', 'ha');
put('grandmother', ['motherOfMother', 'motherOfFather'], 1, 'جدة الجدة'); put('grandmother', ['motherOfMother', 'motherOfFather'], 1, 'جدته', 'h'); put('grandmother', ['motherOfMother', 'motherOfFather'], 1, 'جدتها', 'ha');
put('grandmothers', ['motherOfMother', 'motherOfFather'], 2, 'جدتان جدتين الجدتان الجدتين');
put('uncle', ['fullUncle', 'paternalUncle'], 1, 'عم عما العم'); put('uncle', ['fullUncle', 'paternalUncle'], 1, 'عمها', 'ha'); put('uncle', ['fullUncle', 'paternalUncle'], 2, 'عمان عمين العمان العمين');
put('uncle', ['fullUncle', 'paternalUncle'], 'p', 'اعمام الاعمام');
// what may stand right after a first name with no joining word: "a son's son", "a brother's son", "an uncle's son", "a father's father"
const OF = [
  { first: setOf('ابن الابن'), n: 1, male: true }, { first: setOf('ابنان ابني'), n: 2, male: true, dual: true }, { first: setOf('ابناء بنو بني'), n: 'p', male: true },
  { first: setOf('بنت ابنة'), n: 1, male: false }, { first: setOf('بنتا بنتي ابنتا ابنتي'), n: 2, male: false }, { first: setOf('بنات'), n: 'p', male: false },
];
const SON_OF = { son: setOf('ابن الابن'), brother: setOf('اخ الاخ'), uncle: setOf('عم العم') }; const SON_OF_HERS = { son: 'ابنها', brother: 'اخيها', uncle: 'عمها' };
const FATHERS = setOf('ابو اب ابا الاب والد'); const MOTHERS = setOf('ام اما الام والدة'); const OF_FATHER = setOf('اب الاب'); const OF_MOTHER = setOf('ام الام');
// the kind of a brother, a sister, an uncle: of both parents, of the father, of the mother
const FULL = { m1: setOf('شقيق شقيقا الشقيق'), m2: setOf('شقيقان شقيقين الشقيقان الشقيقين'), mp: setOf('اشقاء الاشقاء'), f1: setOf('شقيقة الشقيقة'), f2: setOf('شقيقتان شقيقتين الشقيقتان الشقيقتين'), fp: setOf('شقيقات الشقيقات') };
const OF_BOTH = setOf('لابوين'); const BY_FATHER = setOf('لاب للاب'); const BY_MOTHER = setOf('لام للام');
const NUMBERS = new Map([['ثلاث ثلاثة', 3], ['اربع اربعة', 4], ['خمس خمسة', 5], ['ست ستة', 6], ['سبع سبعة', 7], ['ثمان ثماني ثمانية', 8], ['تسع تسعة', 9], ['عشر عشرة', 10]].flatMap(([forms, n]) => words(forms).map((w) => [w, n])));
const ONE = setOf('واحد واحدة واحدا');

// ---- the other words of the question ---------------------------------------------------------------------------------------------------------------------
const DIED = new Map([...words('توفي مات هلك').map((w) => [w, 'man']), ...words('توفيت ماتت هلكت').map((w) => [w, 'woman'])]);
const DEAD = new Map([['رجل', 'man'], ['امراة', 'woman'], ['شخص', ''], ['انسان', ''], ['هالك', ''], ['ميت', ''], ['متوفي', ''], ['المتوفي', ''], ['الميت', ''], ['هالكة', 'woman'], ['متوفاة', 'woman'], ['المتوفاة', 'woman']]);
const LEFT = setOf('عن ترك تركت خلف خلفت وترك وتركت وخلف وخلفت وله ولها له لها وورثته وورثتها ورثته ورثتها والورثة الورثة هم وهم علي بين');
const LEFT_BY = new Map([...words('ترك خلف وترك وخلف وله له وورثته ورثته').map((w) => [w, 'man']), ...words('تركت خلفت وتركت وخلفت ولها لها وورثتها ورثتها').map((w) => [w, 'woman'])]);
const ASK = setOf('كيف ما ماذا كم هل هو هي نصيب انصبة الانصبة حصة حصص تقسم يقسم نقسم اقسم اقسموا تقسيم قسمة تتقسم توزع يوزع نوزع وزع توزيع تتوزع تركة التركة تركته تركتها ميراث الميراث ميراثه ميراثها ارث الارث ارثه ارثها '
  + 'المال المبلغ كل لكل واحد واحدة وارث وارثة منهم منهما منهن بينهم بينهما عليهم عليهما الورثة ورثته ورثتها للورثة هولاء ياخذ تاخذ ياخذه يرث ترث يرثه يستحق تستحق يستحقه من في علي بين شرعا شرعيا الشرعي الشرعية المسالة مسالة هذه حل احسب احسبوا حساب الفرائض فرائض الفرايض فرايض اذا لو ان');
const ASK_OWN = new Map([...words('تركته ميراثه ارثه ورثته').map((w) => [w, 'man']), ...words('تركتها ميراثها ارثها ورثتها').map((w) => [w, 'woman'])]);
const EACH = setOf('كل لكل'); const ASK_OF = setOf('نصيب حصة ياخذ تاخذ يرث ترث يستحق تستحق');
const MONEY = setOf('ريال ريالا ريالات دينار دينارا دنانير درهم درهما دراهم جنيه جنيها جنيهات دولار دولارا دولارات يورو ليرة ليرات روبية فرنك');
const MONEY_OF = setOf('سعودي سعوديا كويتي كويتيا قطري قطريا بحريني بحرينيا عماني عمانيا اماراتي اماراتيا اردني اردنيا عراقي عراقيا مصري مصريا سوري سورية لبناني لبنانية يمني يمنيا مغربي مغربيا جزائري جزائريا جزايري جزايريا تونسي تونسيا ليبي ليبيا سوداني سودانيا امريكي امريكيا تركي تركية استرليني');
const SUM_HEAD = setOf('قدرها قدره قيمتها قيمته بقيمة مقدارها مقداره مبلغ مبلغا مبلغها'); const SUM_FREE = setOf('والتركة والمبلغ والمال');
const ONLY = 'فقط'; // CC47 R: said after the heirs, it adds nobody
const SCALE = new Map([['الف', 1000], ['الفا', 1000], ['الاف', 1000], ['مليون', 1000000], ['مليونا', 1000000], ['ملايين', 1000000]]);
const ROUND_SUM = new Map([['مية', 100], ['مائة', 100], ['ماية', 100], ['ميه', 100], ['الف', 1000], ['الفين', 2000], ['الفان', 2000], ['مليون', 1000000], ['مليونا', 1000000], ['مليونين', 2000000], ['مليونان', 2000000]]);

/**
 * The question as a case, or null where one word of it is left over. `more` (CC47 R): a sum after the heirs behind a joining word welded to a word for a sum, and
 * the word "only" right after the last heir, are read too.
 * @returns {null | {died: 'man'|'woman'|'', heirs: Array<{k: string[], count: number, word: string, kind: string}>, sum: number}}
 */
export function readEstate(question, { more = false } = {}) {
  let text = plain(question).replace(/(\d)[,٬،](?=\d{3}(?!\d))/gu, '$1');
  if (/\d[.,٫،]\d/u.test(text)) return null;
  text = text.replace(/(\d)(?=\p{L})/gu, '$1 ').replace(/(\p{L})(?=\d)/gu, '$1 ').replace(/[،,.:؛;؟?!()\-–—\n"«»]/gu, ' , ');
  const tok = words(text.replace(/\s+/gu, ' ').trim()).filter(Boolean); if (!tok.length || tok.length > 80) return null;
  const at = (i) => tok[i] || ''; const isStop = (i) => at(i) === ',';
  const digits = (w) => (/^\d{1,13}$/u.test(w) ? Number(w) : 0);

  // one heir from place i: { next, heirs } or null. `joined`: it stands after a joining word, a stop, or as the first
  const qualify = (i, male, n) => { // { kind: 'full' | 'father' | 'mother' | '', next }
    const w = at(i); const key = (male ? 'm' : 'f') + (n === 'p' ? 'p' : n); const both = male ? BY_FATHER : BY_FATHER;
    if (FULL[key].has(w) || (n !== 1 && n !== 'p' && FULL[key].has(w)) || OF_BOTH.has(w)) return { kind: 'full', next: i + 1 };
    if (both.has(w)) return /^و?(?:ا?ل)?ام$/u.test(at(i + 1)) ? null : { kind: 'father', next: i + 1 }; // ("of a father and a mother" is one name or two people: not read)
    if (BY_MOTHER.has(w)) return /^و?(?:ا?ل)?اب$/u.test(at(i + 1)) ? null : { kind: 'mother', next: i + 1 };
    return { kind: '', next: i };
  };
  const heirAt = (i0) => {
    let i = i0; let joined = i0 === 0 || isStop(i0 - 1); let w = at(i);
    if (w === 'و') { joined = true; i += 1; w = at(i); }
    const known = (x) => FORMS.has(x) || NUMBERS.has(x) || digits(x) > 0 || OF.some((o) => o.first.has(x)) || FATHERS.has(x);
    if (!known(w) && /^و./u.test(w) && known(w.slice(1))) { joined = true; w = w.slice(1); }
    let number = 0; if (digits(w) || NUMBERS.has(w)) { number = digits(w) || NUMBERS.get(w); i += 1; w = at(i); if (!number || number > 99) return null; }
    const done = (next, heirs) => ({ next, heirs, joined });
    const counted = (n) => (number ? ((n === 'p' && number >= 2) || (n === 1 && (number === 1 || number >= 11)) ? number : 0) : (n === 'p' ? 0 : n));
    // a father's father, a mother's or a father's mother
    if (!number && (FATHERS.has(w) || MOTHERS.has(w)) && (OF_FATHER.has(at(i + 1)) || OF_MOTHER.has(at(i + 1)))) {
      const up = OF_FATHER.has(at(i + 1)); if (FATHERS.has(w)) return up ? done(i + 2, [{ k: ['grandfather'], count: 1, word: 'grandfather', kind: '' }]) : null;
      return done(i + 2, [{ k: [up ? 'motherOfFather' : 'motherOfMother'], count: 1, word: 'grandmother', kind: up ? 'father' : 'mother' }]);
    }
    // a son's, a brother's, an uncle's child
    const of = OF.find((o) => o.first.has(w)); const whose = of ? Object.keys(SON_OF).find((k) => SON_OF[k].has(at(i + 1)) || SON_OF_HERS[k] === at(i + 1)) : '';
    if (whose) {
      const hers = SON_OF_HERS[whose] === at(i + 1) ? 'ha' : ''; const count = counted(of.n); if (!count) return null; let next = i + 2;
      if (whose === 'son') return done(next, [{ k: [of.male ? 'sonOfSon' : 'daughterOfSon'], count, word: of.male ? 'sonOfSon' : 'daughterOfSon', kind: '', own: hers }]);
      if (!of.male) return null; // a brother's or an uncle's daughter is distant kin
      const q = qualify(next, true, 1); if (!q || q.kind === 'mother') return null; next = q.next;
      const k = whose === 'brother' ? { full: ['fullNephew'], father: ['paternalNephew'], '': ['fullNephew', 'paternalNephew', 'distantKin'] } : { full: ['fullCousin'], father: ['paternalCousin'], '': ['fullCousin', 'paternalCousin'] };
      return done(next, [{ k: k[q.kind], count, word: whose === 'brother' ? 'nephew' : 'cousin', kind: q.kind, own: hers }]);
    }
    const f = FORMS.get(w); if (!f) return null; let next = i + 1; let count = counted(f.n); if (f.n === 1 && !number && ONE.has(at(next))) next += 1;
    if (!count) return null;
    if (f.word === 'parents') return number ? null : done(next, [{ k: ['father'], count: 1, word: 'father', kind: '', own: f.own }, { k: ['mother'], count: 1, word: 'mother', kind: '', own: f.own }]);
    if (f.word === 'grandmothers') return done(next, [{ k: ['motherOfMother'], count: 1, word: 'grandmothers', kind: '' }, { k: ['motherOfFather'], count: 1, word: 'grandmothers', kind: '', second: true }]);
    let { k, word } = f; let kind = '';
    if (word === 'brother' || word === 'sister' || word === 'uncle' || word === 'grandfather' || word === 'grandmother') {
      const q = qualify(next, word !== 'sister' && word !== 'grandmother', count === 1 ? 1 : (count === 2 && f.n === 2 ? 2 : 'p')); if (!q) return null; kind = q.kind; next = q.next;
      if (kind) {
        const one = { brother: { full: 'fullBrother', father: 'paternalBrother', mother: 'maternalBrother' }, sister: { full: 'fullSister', father: 'paternalSister', mother: 'maternalSister' },
          uncle: { full: 'fullUncle', father: 'paternalUncle' }, grandfather: { father: 'grandfather' }, grandmother: { father: 'motherOfFather', mother: 'motherOfMother' } }[word][kind];
        if (!one) return null; k = [one];
      }
    }
    if (word === 'fullBrother') { word = 'brother'; kind = 'full'; } if (word === 'fullSister') { word = 'sister'; kind = 'full'; }
    return done(next, [{ k, count, word, kind, own: f.own }]);
  };
  const sumAt = (i0, welded = false) => { // one sum of money from place i: { next, sum } or null. `welded`: the word for a sum stands there behind its own joining letter
    let i = i0; let named = false; if (welded) { named = true; i += 1; if (SUM_HEAD.has(at(i)) || (/^و./u.test(at(i)) && SUM_HEAD.has(at(i).slice(1)))) i += 1; } if (SUM_HEAD.has(at(i)) || SUM_FREE.has(at(i))) { named = true; i += 1; while (isStop(i)) i += 1; if (SUM_HEAD.has(at(i))) i += 1; }
    let sum = digits(at(i)); if (sum) { i += 1; if (SCALE.has(at(i))) { sum *= SCALE.get(at(i)); i += 1; } }
    else if (NUMBERS.has(at(i)) && SCALE.has(at(i + 1))) { sum = NUMBERS.get(at(i)) * SCALE.get(at(i + 1)); i += 2; }
    else if (ROUND_SUM.has(at(i))) { sum = ROUND_SUM.get(at(i)); i += 1; if (sum === 100 && SCALE.has(at(i))) { sum *= SCALE.get(at(i)); i += 1; } }
    if (!sum || sum > 1e13) return null;
    const money = MONEY.has(at(i)); if (money) { i += 1; if (MONEY_OF.has(at(i))) i += 1; }
    return money || named ? { next: i, sum } : null;
  };

  let died = ''; let deaths = 0; let deadNoun = false; let sum = 0; const heirs = []; const asked = []; const own = []; let state = 'before'; let i = 0; let lastAsked = false;
  const setDied = (sex) => { if (!sex) return true; if (died && died !== sex) return false; died = sex; return true; };
  while (i < tok.length) {
    if (isStop(i)) { i += 1; continue; }
    const raw = at(i); const bare = /^[وف]./u.test(raw) ? raw.slice(1) : raw;
    // the one who died: one verb, one noun, before the heirs
    const verb = DIED.has(raw) ? raw : (DIED.has(bare) ? bare : ''); if (verb) { if (deaths || state !== 'before') return null; deaths += 1; if (!deadNoun && !setDied(DIED.get(verb))) return null; if (deadNoun && died !== DIED.get(verb) && !(died === '' && DIED.get(verb) === 'man')) return null; i += 1; continue; }
    if (DEAD.has(raw) && state === 'before') {
      if (deadNoun) return null; deadNoun = true; const sex = DEAD.get(raw); if (deaths && died !== (sex || 'man')) return null;
      died = sex; i += 1; continue; // ("a person", "one deceased": the sex is not said)
    }
    // the heirs, after the word that brings them
    if (state === 'before' && LEFT.has(raw)) {
      let j = i + 1; while (isStop(j) || LEFT.has(at(j))) j += 1; const money = sumAt(j); const h = !money && heirAt(j);
      if (h) { const by = LEFT_BY.get(raw); if (by && !(by === 'man' ? died !== 'woman' : (died === 'woman' || (!deaths && !deadNoun)))) return null; if (by === 'woman') died = 'woman'; state = 'heirs'; i = j; heirs.push(...h.heirs); i = h.next; continue; }
      if (money && LEFT_BY.has(raw)) { if (sum) return null; sum = money.sum; i = money.next; continue; }
    }
    if (state === 'before' && i > 0 && isStop(i - 1)) { const h = heirAt(i); if (h && !DEAD.has(raw)) { state = 'heirs'; heirs.push(...h.heirs); i = h.next; continue; } }
    if (state === 'heirs') { const h = heirAt(i); if (h) { if (!h.joined) return null; heirs.push(...h.heirs); i = h.next; continue; } state = 'after'; if (more && raw === ONLY) { i += 1; continue; } }
    // a sum of money
    { let j = i; if (LEFT_BY.has(raw) && !/ورث/u.test(raw)) j += 1; else if (raw === 'و') j += 1; const direct = sumAt(j) || (j === i && bare !== raw && (SUM_HEAD.has(bare)) ? sumAt(i, more && state === 'after' && raw[0] === 'و') : null); if (direct) { if (sum) return null; sum = direct.sum; i = direct.next; continue; } }
    // an heir he asks about: one of those he named
    const toOne = /^و?لل./u.test(raw) ? 'ال' + raw.replace(/^و?لل/u, '') : ''; const askedForm = FORMS.get(toOne) || (lastAsked ? FORMS.get(bare) : null);
    if (askedForm) { asked.push(lastAsked === 'each' ? { ...askedForm, n: 'any' } : askedForm); lastAsked = true; i += 1; const q = qualify(i, true, 1); if (q && q.kind) i = q.next; else { const r = qualify(i, false, 1); if (r && r.kind) i = r.next; } continue; }
    const word = ASK.has(raw) ? raw : (ASK.has(bare) ? bare : ''); if (!word) return null;
    if (ASK_OWN.has(word)) own.push(ASK_OWN.get(word)); lastAsked = ASK_OF.has(word) || (EACH.has(word) ? 'each' : false); i += 1;
  }
  if (!heirs.length) return null;
  if (own.some((sex) => (sex === 'woman') !== (died === 'woman'))) return null;
  if (heirs.some((h) => (h.own === 'ha' && died !== 'woman') || (h.own === 'h' && died === 'woman'))) return null;
  // the word "child" is a son only beside a daughter named by her own name, and never beside a son named by his
  if (heirs.some((h) => h.word === 'child') && (!heirs.some((h) => h.word === 'daughter') || heirs.some((h) => h.word === 'son'))) return null;
  for (const a of asked) { const n = (h) => a.n === 'any' || (a.n === 'p' ? h.count >= 3 : h.count === a.n); if (a.word === 'parents' ? !['father', 'mother'].every((k) => heirs.some((h) => h.k.includes(k))) : !heirs.some((h) => n(h) && h.k.some((k) => a.k.includes(k)))) return null; }
  return { died, heirs, sum };
}

// ---- the names the reader sees ---------------------------------------------------------------------------------------------------------------------------
const NAMES = {
  husband: ['الزوج'], wife: ['الزوجة', 'الزوجتان', 'الزوجات'], father: ['الأب'], mother: ['الأم'], grandfather: ['الجد'], grandmother: ['الجدة'], grandmothers: ['', 'الجدتان'],
  son: ['الابن', 'الابنان', 'الأبناء'], child: ['الابن', 'الابنان', 'الأبناء'], daughter: ['البنت', 'البنتان', 'البنات'], sonOfSon: ['ابن الابن', 'ابنا الابن', 'أبناء الابن'], daughterOfSon: ['بنت الابن', 'بنتا الابن', 'بنات الابن'],
  brother: ['الأخ', 'الأخوان', 'الإخوة'], sister: ['الأخت', 'الأختان', 'الأخوات'], nephew: ['ابن الأخ', 'ابنا الأخ', 'أبناء الأخ'], uncle: ['العم', 'العمان', 'الأعمام'], cousin: ['ابن العم', 'ابنا العم', 'أبناء العم'],
};
const FULL_NAMES = { brother: ['الشقيق', 'الشقيقان', 'الأشقاء'], sister: ['الشقيقة', 'الشقيقتان', 'الشقيقات'], uncle: ['الشقيق', 'الشقيقان', 'الأشقاء'], nephew: ['الشقيق', 'الشقيق', 'الشقيق'], cousin: ['الشقيق', 'الشقيق', 'الشقيق'] };
const SHARE_NAMES = { half: 'النصف', quarter: 'الربع', eighth: 'الثمن', twoThirds: 'الثلثان', third: 'الثلث', sixth: 'السدس', rest: 'الباقي', sixthAndRest: 'السدس والباقي', thirdOfRest: 'ثلث الباقي' };
const nameOf = (h) => { const n = Math.min(h.count, 3) - 1; const kind = h.kind === 'full' ? ' ' + FULL_NAMES[h.word][n] : (h.kind === 'father' ? ' لأب' : (h.kind === 'mother' ? ' لأم' : '')); return NAMES[h.word][n] + kind + (h.count > 2 ? ' (' + h.count + ')' : ''); };
/** The name of the heir who shuts another, as it stands after "for the presence of": without his number, and a name of two in the case the word before it asks. */
const shutterOf = (h) => { const name = nameOf(h).replace(/ \(\d+\)$/u, ''); return h.count === 2 ? name.replace(/ان(?=\s|$)/gu, 'ين').replace(/^(ابن|بنت)ا(?=\s)/u, '$1ي') : name; };
/** `sum` x part / whole, to two places, half up: whole numbers all the way. */
const amount = (sum, part, whole) => { const c = (BigInt(sum) * BigInt(part) * 200n + BigInt(whole)) / (2n * BigInt(whole)); const cents = Number(c % 100n); return String(c / 100n) + (cents ? '.' + String(cents).padStart(2, '0') : ''); };
const VERSE = { husband: 12, wife: 12, maternalBrother: 12, maternalSister: 12, father: 11, mother: 11, grandfather: 11, son: 11, daughter: 11, sonOfSon: 11, daughterOfSon: 11, fullBrother: 176, fullSister: 176, paternalBrother: 176, paternalSister: 176 };

/**
 * The case worked out for every meaning its names may have; served only where every meaning gives the same.
 * @returns {{why: string} | {why: '', base, awl, total, rows: Array<{name, share, parts, each, count, kinds, rule, reason}>, none: Array<{name, whole, kinds, by, left}>, verses: number[], sum, woman}}
 *   (CC47 R) `reason`: the closed name of the owner's sentence, '' where the meanings of a bare name do not share one or none is written; `by`: the shutter's name; `whole`: a name of two written whole.
 */
export function workEstate(read) {
  if (!read) return { why: 'not_read' };
  const { heirs, died, sum } = read; let all = [[]]; for (const h of heirs) all = all.flatMap((done) => h.k.map((kind) => [...done, kind])); if (all.length > 729) return { why: 'meanings_differ' };
  let kept = null; let seen = ''; const kindsOf = heirs.map(() => new Set()); const reasonsOf = heirs.map(() => new Set()); const closerOf = heirs.map(() => new Set()); const shutOf = heirs.map(() => null); const leftOf = heirs.map(() => true);
  for (const pick of all) {
    const list = []; let clash = false; pick.forEach((kind, i) => { const same = list.find((x) => x.kind === kind); if (same) { if (kind !== 'distantKin') clash = true; same.count += heirs[i].count; } else list.push({ kind, count: heirs[i].count }); });
    if (clash) { if (heirs.every((h) => h.k.length === 1)) return { why: 'count' }; return { why: 'meanings_differ' }; }
    const r = estateShares({ died, heirs: list }); if (!r.ok) return { why: r.why };
    const own = pick.map((kind) => { const row = r.rows.findIndex((x) => x.heirs.some((h) => h.kind === kind)); return row < 0 ? null : { row, share: r.rows[row].share, parts: r.rows[row].parts, each: r.rows[row].each }; });
    const now = JSON.stringify([r.base, r.awl, r.total, own.map((o) => o && [o.share, o.parts, o.each, own.findIndex((p) => p && p.row === o.row)])]);
    if (kept && now !== seen) return { why: 'meanings_differ' }; if (!kept) { kept = { r, own }; seen = now; } pick.forEach((kind, i) => kindsOf[i].add(kind));
    pick.forEach((kind, i) => { const row = own[i] && r.rows[own[i].row]; if (row) { reasonsOf[i].add(row.rule + ' ' + row.reason); closerOf[i].add(row.closer ? row.closer.name + ' ' + row.closer.count : ''); return; } // CC47 R: what every meaning shares
      const said = r.nothing.find((x) => x.kind === kind); const by = said.by.map((k) => pick.indexOf(k)).filter((at) => at >= 0); shutOf[i] = shutOf[i] ? shutOf[i].filter((at) => by.includes(at)) : by; leftOf[i] = leftOf[i] && said.left; });
  }
  const { r, own } = kept; const rows = []; const none = [];
  heirs.forEach((h, i) => {
    const o = own[i]; if (!o) { if (!h.second) none.push({ name: nameOf(h), whole: h.word === 'grandmothers' ? NAMES.grandmothers[1] : nameOf(h), kinds: [...kindsOf[i]], by: shutOf[i].length ? shutterOf(heirs[shutOf[i][0]]) : '', left: leftOf[i] }); return; }
    const row = rows.find((x) => x.row === o.row); if (row) { if (!h.second) row.name += ' و' + nameOf(h); row.kinds.push(...kindsOf[i]); row.count += h.count; }
    else rows.push({ row: o.row, name: h.word === 'grandmothers' ? NAMES.grandmothers[1] : nameOf(h), share: o.share, parts: o.parts, each: o.each, count: h.count, kinds: [...kindsOf[i]], rule: '', reason: '', ...(reasonsOf[i].size === 1 ? (([rule, reason]) => ({ rule, reason }))([...reasonsOf[i]][0].split(' ')) : {}), ...(closerOf[i].size === 1 && [...closerOf[i]][0] ? (([name, number]) => ({ closer: { name, count: Number(number) } }))([...closerOf[i]][0].split(' ')) : {}) });
  });
  const verses = [...new Set(rows.flatMap((x) => x.kinds.map((k) => VERSE[k]).filter(Boolean)))].sort((a, b) => a - b);
  return { why: '', base: r.base, awl: r.awl, total: r.total, rows, none, verses, sum, woman: died === 'woman' || heirs.some((h) => h.k.includes('husband')) };
}

const lineOf = (work, row) => { const { total, sum } = work; const worth = (part) => (sum ? cc46Fill(CC46_FSUM, { AMOUNT: amount(sum, part, total) }) : '');
  return cc46Fill(CC46_FROW, { HEIR: row.name, SHARE: SHARE_NAMES[row.share], N: row.parts, M: total }) + worth(row.parts) + (row.count > 1 ? cc46Fill(CC46_FEACH, { N: row.each }) + worth(row.each) : ''); };
/** CC47 R: a row with the reason of its share: the owner's sentence for the rule that gave it; a grandfather's is the father's, and that he stands in his place.
 *  CC48 L: `work.closer` -- the turn's word that where the calculator names a nearer sentence of the owner's (lib/cc48-lines.js), that one is written. */
const reasonOf = (work, row) => { const said = work.closer === true && row.closer ? cc48Reason(row.closer.name, { count: row.closer.count, woman: work.woman }) : row.reason ? cc47Reason(row.reason, { count: row.count, woman: work.woman }) : ''; return said ? '، ' + said + (row.kinds.includes('grandfather') ? cc47Reason('GRANDFATHER') : '') + '.' : ''; };
/** ... and after the name of one who takes nothing, the heir who shuts him, or that nothing was left. */
const nothingOf = (h) => (h.by ? cc47Reason('SHUT', { heir: h.by }) : (h.left ? cc47Reason('NOTHING_LEFT') : ''));
const tailOf = (work, reasons = false) => [work.awl ? cc46Fill(CC46_FAWL, { N: work.base, M: work.awl }) : cc46Fill(CC46_FBASE, { N: work.base }), ...(work.total !== (work.awl || work.base) ? [cc46Fill(CC46_FTASHIH, { M: work.total })] : []),
  ...(work.none.length ? [cc46Fill(CC46_FNONE, { HEIRS: work.none.map((h) => (reasons ? h.whole + (work.unsaid === true ? '' : nothingOf(h)) : h.name)).join('، ') })] : [])];
/** What the reader sees first: the title, a line for each heir who takes, the base, who takes nothing, and the verses the shares rest on (the app's own verse card).
 *  `reasons` (CC47 R): each row with why, and each who takes nothing with who shuts him.
 *  CC48 R2 (2026-12-28, the owner's word): `work.unsaid` -- the turn's word that no reason is shown to a reader until the sitting that chooses the books of each school: a row ends at its own full
 *  stop, and one who takes nothing is named and no more. Nothing else of the block moves, and the sentences stay in their files. */
export function estateBlock(work, { reasons = false } = {}) {
  return ['## ' + CC46_FTITLE, work.rows.map((row) => '- ' + lineOf(work, row) + (reasons ? (work.unsaid === true ? '.' : reasonOf(work, row)) : '')).join('\n'), tailOf(work, reasons).join('\n\n'), ...work.verses.map((ayah) => '<verse surah_num="4" ayah="' + ayah + '"></verse>')].join('\n\n');
}
/** The one line said to the writer: the reader's table on one line inside the owner's sentence. */
export function estateLine(work) { return cc46Fill(CC46_FLINE, { SHARES: [...work.rows.map((row) => lineOf(work, row)), ...tailOf(work)].join('؛ ').replace(/\.(?=؛|$)/gu, '') }); }

// ---- F4: what the writer may say beside the table --------------------------------------------------------------------------------------------------------
// A SENTENCE GOES OUT ONLY WHERE EVERY SHARE AND EVERY NUMBER IN IT IS THE COMPUTED ONE OF THE HEIR IT STANDS BY. It is read by position: each share name and each
// number belongs to the heir named just before it, or -- the whole sentence so -- to the heir named just after it. What cannot be read so is held: the table has
// already told the reader the shares, so a held sentence costs him an explanation and a wrong one would cost him the answer.
const TERMS = [['thirdOfRest', /ثلث(?:ا|ي)? (?:الباقي|ما بقي|ما يبقي)/gu], ['twoThirds', /(?<!\p{L})[وفب]?(?:ال|لل)?ثلث(?:ان|ين|ا|ي)(?!\p{L})/gu], ['third', /(?<!\p{L})[وفبل]?(?:ال|لل)?ثلث(?!\p{L})/gu], ['half', /(?<!\p{L})[وفبل]?(?:ال|لل)?نصف(?!\p{L})/gu],
  ['quarter', /(?<!\p{L})[وفبل]?(?:ال|لل)?ربع(?!\p{L})/gu], ['eighth', /(?<!\p{L})[وفبل]?(?:ال|لل)?ثمن(?!\p{L})/gu], ['sixth', /(?<!\p{L})[وفبل]?(?:ال|لل)?سدس(?!\p{L})/gu], ['rest', /(?<!\p{L})[وفبل]?(?:(?:ال|لل)?(?:باقي|متبقي)|ما بقي|ما يبقي|ما تبقي)(?!\p{L})/gu]];
const FRACTION = { half: [1, 2], quarter: [1, 4], eighth: [1, 8], twoThirds: [2, 3], third: [1, 3], sixth: [1, 6] };
const PARTS_OF = { sixthAndRest: ['sixth', 'rest'] };
const NOTHING_LEFT = /(?<!\p{L})[وف]?(?:لم|لا|لن) (?:يبق|يبقي|يتبق|يتبقي)(?!\p{L})|(?<!\p{L})[وف]?لا باقي(?!\p{L})/u;
const TAKES_NOTHING = /(?<!\p{L})[وف]?(?:لا يرث|لا ترث|لا شيء|لا شي|لا نصيب|محجوب|محجوبة|محجوبون|محجوبات|يحجب|تحجب|يحجبه|يحجبها|يحجبهم|يسقط|تسقط|يسقطون|ساقط|ساقطة)(?!\p{L})/u;
const SHARE_WORD = /(?<!\p{L})[وفبل]?(?:ال)?(?:سهم|سهما|سهمان|سهمين|اسهم|سهام|قيراط|قراريط|خمسان|اخماس|اسباع|اثمان|ارباع|اسداس|اثلاث|بالميه|بالمية|بالمية|بالمائة|بالماية|النسبة المئوية)(?!\p{L})/u;
const HEIR_WORDS = [...FORMS.entries()].filter(([form]) => !setOf('ام اما اب ابا جد جدا عم عما والد والدا ان').has(form));
const HEIR_AT = new Map(HEIR_WORDS); for (const [form, kind] of [['ابنه', 'son'], ['ابنهما', 'son'], ['ابناؤه', 'son'], ['جده', 'grandfather'], ['والده', 'father'], ['اخوه', 'brother'], ['اخوته', 'brother'], ['اخوتها', 'brother'], ['عمه', 'uncle']]) HEIR_AT.set(form, { word: kind, k: [...FORMS.values()].find((f) => f.word === kind).k });
/** The heirs a sentence names, each with its place and the rows of the table it may be. */
function heirsIn(text, work) {
  const found = []; const list = [...text.matchAll(/\p{L}+/gu)];
  for (let i = 0; i < list.length; i += 1) {
    const w = list[i][0]; const form = [w, w.replace(/^[وف]/u, ''), w.replace(/^[وف]?لل/u, 'ال'), w.replace(/^[وف]?[بلك]/u, '')].find((x) => HEIR_AT.has(x)); if (!form) continue;
    if (HEIR_AT.get(form).word === 'child' && !work.rows.some((row) => row.kinds.includes('son'))) continue; // "because there is a child": offspring of either sex
    let kinds = HEIR_AT.get(form).k; const next = list[i + 1] ? list[i + 1][0] : ''; const near = list[i + 1] && !/[^\s]/u.test(text.slice(list[i].index + w.length, list[i + 1].index)); let step = 0;
    if (near && kinds.length === 1 && (kinds[0] === 'son' || kinds[0] === 'daughter') && (SON_OF.son.has(next) || SON_OF.brother.has(next) || SON_OF.uncle.has(next))) { kinds = SON_OF.son.has(next) ? [kinds[0] === 'son' ? 'sonOfSon' : 'daughterOfSon'] : (SON_OF.brother.has(next) ? ['fullNephew', 'paternalNephew', 'distantKin'] : ['fullCousin', 'paternalCousin']); step = 1; }
    const told = list[i + 1 + step] ? list[i + 1 + step][0] : ''; const kind = Object.values(FULL).some((s) => s.has(told)) || OF_BOTH.has(told) ? 'full' : (BY_FATHER.has(told) ? 'paternal' : (BY_MOTHER.has(told) ? 'maternal' : ''));
    if (kind && kinds.length > 1) { const some = kinds.filter((k) => k.startsWith(kind)); if (some.length) kinds = some; step += 1; }
    found.push({ at: list[i].index, kinds, rows: work.rows.filter((row) => row.kinds.some((k) => kinds.includes(k))), none: work.none.some((h) => h.kinds.some((k) => kinds.includes(k))) }); i += step;
  }
  return found;
}
/** May this one sentence of the writer's go out beside the table? */
export function estateSentenceStands(sentence, work) {
  const text = plain(sentence).replace(/﴿[^﴾]*﴾|«[^»]*»|"[^"]*"|“[^”]*”|<[^>]*>|\[\[[^\]\n]*\]\]/gu, (m) => ' '.repeat(m.length))
    .replace(/(?:(?:سورة )?النساء|الاية|اية|الايات|الايتان|الايتين)\s*(?:رقم )?[:،,(]?\s*(?:الاية\s*)?\d+(?:\s*(?:[-–،,]|و)\s*\d+)*/gu, (m) => ' '.repeat(m.length)).replace(/^\s*(?:[-*•]\s+|\d+\s*[.)\-]\s+)/u, (m) => ' '.repeat(m.length));
  const heirs = heirsIn(text, work); const claims = []; let rest = text;
  for (const [term, re] of TERMS) rest = rest.replace(re, (m, ...a) => { const off = a.find((x) => typeof x === 'number'); claims.push({ at: off, term }); return ' '.repeat(m.length); });
  if (NOTHING_LEFT.test(text) && work.rows.some((r) => r.share === 'rest' || r.share === 'sixthAndRest')) return false;
  // "3 of 12", "3 shares of 12", "3/12", "25%" say one thing; a number written as a word, and any other sum, is not read
  rest = rest.replace(/(?<=\d\s*)(?:سهما|سهم|اسهم)(?!\p{L})/gu, (m) => ' '.repeat(m.length)).replace(/(?:برقم|رقم)\s*[(:]?\s*\d+/gu, (m) => ' '.repeat(m.length));
  const of = (m, a, b, off) => { claims.push({ at: off, part: Number(a), of: Number(b) }); return ' '.repeat(m.length); };
  rest = rest.replace(/(?<![\d.,٫/⁄])(\d+)\s*(?:من|[/⁄])\s*(\d+)(?![\d/⁄]|[.,٫]\d)/gu, of).replace(/(?<![\d.,٫/⁄])(\d+)\s*[%٪]/gu, (m, a, off) => of(m, a, 100, off));
  if (SHARE_WORD.test(rest) || /[%٪]|\d\s*[/⁄÷×x*+]\s*\d/u.test(rest)) return false;
  const free = new Set([work.base, work.awl, work.total, work.sum].filter(Boolean).map(String));
  const numbersOf = (row) => new Set([row.parts, row.each, row.count, ...(work.sum ? [amount(work.sum, row.parts, work.total), amount(work.sum, row.each, work.total)] : [])].map(String));
  for (const m of rest.replace(/(\d)[,٬،](?=\d{3}(?!\d))/gu, '$1').matchAll(/\d+(?:[.٫]\d+)?/gu)) { const v = m[0].replace('٫', '.'); if (!free.has(v)) claims.push({ at: m.index, number: v }); }
  if (TAKES_NOTHING.test(text) && !heirs.some((h) => h.none)) return false;
  if (!claims.length) return true;
  const isHis = (claim, h) => !!h && h.rows.some((row) => {
    const at = (num, den) => row.parts * den === num * work.total || row.each * den === num * work.total;
    if (claim.of) return at(claim.part, claim.of); if (claim.number) return numbersOf(row).has(claim.number);
    return (PARTS_OF[row.share] || [row.share]).includes(claim.term) || (!!FRACTION[claim.term] && at(...FRACTION[claim.term]));
  });
  const before = (c) => heirs.filter((h) => h.at < c.at).pop();
  // (a relative who is not in this question may be named as the reason, after the share: "a third, there being no brothers"; the second reading allows none)
  const strangers = heirs.some((h) => !h.rows.length && !h.none); const after = (c) => (strangers ? undefined : heirs.find((h) => h.at > c.at));
  const told = claims.filter((c) => c.term); const counted = claims.filter((c) => !c.term); // (the shares are read one way through the sentence, the numbers one way)
  return [before, after].some((side) => counted.every((c) => isHis(c, side(c)))) && [before, after].some((side) => told.every((c) => isHis(c, side(c))) // ... and an heir of two shares is told both or neither
    && heirs.every((h) => h.rows.every((row) => !PARTS_OF[row.share] || !claims.some((c) => c.term && side(c) === h && PARTS_OF[row.share].includes(c.term)) || PARTS_OF[row.share].every((term) => claims.some((c) => c.term === term && side(c) === h)))));
}
/**
 * The writer's text with what may not go out taken from it: a table or a board of its own, and every sentence that does not stand.
 * @returns {{text: string, held: number, tables: number}}
 */
export function estateExplanation(answer, work) {
  let held = 0; let tables = 0;
  let text = String(answer == null ? '' : answer).replace(/\r\n?/gu, '\n').replace(/<(board|document|table)\b[^>]*>[\s\S]*?<\/\1>|```[\s\S]*?```/giu, () => { tables += 1; return ''; });
  let inTable = false; const lines = [];
  for (const line of text.split('\n')) {
    if (/^\s*\|/u.test(line) || (line.match(/\|/gu) || []).length >= 2) { if (!inTable) tables += 1; inTable = true; continue; } inTable = false;
    if (!line.trim() || /^\s*<[^>]+>(?:\s*<\/[^>]+>)?\s*$/u.test(line)) { lines.push(line); continue; }
    const heading = /^\s*#{1,6}\s/u.test(line); const lead = heading ? '' : (line.match(/^\s*(?:[-*•]|\d+[.)\-])\s+/u) || [''])[0]; const body = line.slice(lead.length);
    const parts = heading ? [body] : body.split(/(?<=[.؟!؛](?:\s*\[\[[^\]\n]*\]\])*)\s+/u); const kept = parts.filter((p) => estateSentenceStands(p, work)); held += parts.length - kept.length;
    if (kept.length) lines.push(lead + kept.join(' '));
  }
  // a heading, or a line that opens a list, with nothing left under it
  const bare = (l) => l.trim() === ''; const head = (l) => /^\s*#{1,6}\s/u.test(l) || /^\s*\*\*[^*]+\*\*:?\s*$/u.test(l) || (/[:：]\s*$/u.test(l) && held + tables > 0);
  for (let i = lines.length - 1; i >= 0; i -= 1) { if (!head(lines[i])) continue; const next = lines.slice(i + 1).find((l) => !bare(l)); if (next === undefined || /^\s*#{1,6}\s/u.test(next)) lines.splice(i, 1); }
  text = lines.join('\n').replace(/\n{3,}/gu, '\n\n').trim();
  return { text, held, tables };
}
