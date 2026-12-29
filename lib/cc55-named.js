// lib/cc55-named.js -- CC55 U1 (addendum 6 to CC55, 2026-12-29): HIS NAME ON HIS OWN RULING. Pure; it reads no switch: the callers do (lib/cures.js CC55_U1_NAMED).
//
// MEASURED (CC55-evidence/U1-MEASURE.md; LIVE43 Q3 and Q5): a sentence that rules out of a man's own fatwa goes out bare, and with his name it is held unless its words are nearly the page's own. And the other way: a ruling turned round went
// out, bare or under his name, wherever its words were far from the page's. Both need one thing the release had not: which way does HIS answer rule on THIS matter? It is read here by the words of ruling in the sentence and in his answer, each
// with the words it rules on. 'same': his answer rules so. 'opposite': it rules the other way on the same matter, and nowhere so. 'unsure': all the rest, and the checks of before stand. Another's view told in his answer is not his.
import { normalizeArabic } from './route-classify.js';
import { halvesOfRow } from './cc51-ruled.js';
import { degreeKept, FRAME_WORDS } from './cc55-own.js';

const MARKS = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/gu;
const plain = (text) => String(text || '').replace(/\[\[[^\]]*\]\]|\[[^\]\u0621-\u064a]*\]/gu, ' ').replace(MARKS, '').replace(/[أإآٱ]/gu, 'ا').replace(/ى/gu, 'ي').replace(/ة/gu, 'ه').replace(/ؤ/gu, 'و').replace(/ئ/gu, 'ي');
const form = (stems) => new RegExp('^[وف]?(?:ال|بال|لل|ب|ل|ك)?(?:' + stems + ')(?:ا|ه|ها|هما|هم|ين|ون|ات|ك|كم)?$', 'u');
const NOT = /^[وف]?(?:ب|ل)?(?:لا|ليس|ليست|غير|لم|لن|عدم|ما|بلا)$/u;
const HARM = form('باس|حرج|مانع|جناح|اثم|شيء|يضر|يضرك|يضره|تضر');
// each word of ruling: what it says where nothing denies it. may: allowed or not; must: due or not; stands: the act stands or is undone; good: better, recommended
const WORDS = [
  ['may', 1, form('يجوز|تجوز|جايز|جواز|يحل|تحل|حلال|حل|مباح|يباح|تباح|رخص|رخصه|يسوغ|جاز|اباح|اجاز')],
  ['may', -1, form('حرام|يحرم|تحرم|تحريم|محرم|يمنع|تمنع|ممنوع|منع|محظور|منكر|المنكرات|المحرمات|خطا|غلط|بدعه|معصيه')],
  ['good', -1, form('مكروه|يكره|تكره|كراهه|كراهيه')],
  ['good', 1, form('مستحب|يستحب|تستحب|استحباب|مسنون|يسن|تسن|سنه|يشرع|تشرع|مشروع|افضل|اولي|احوط|اكمل')],
  ['must', 1, form('يجب|تجب|واجب|وجوب|وجب|وجبت|يلزم|تلزم|لازم|فرض|يشترط|تشترط|شرط')],
  ['stands', 1, form('يصح|تصح|صحيح|يجزي|تجزي|مجزي|يكفي|تكفي|يكفيك|يعفي|معفو')],
  ['stands', -1, form('باطل|يبطل|تبطل|بطل|يفسد|تفسد|فاسد|ينقض|تنقض|ينتقض|ناقض|يفطر|تفطر|تفطير')],
];
const SOFT = /(?:نهي|خطا|غلط|بدعه|معصيه|محرم|منكر)/u; // a prohibition told of a hadith, a word that may rule on another thing: it may confirm, and never turns a ruling round
const MAHRAM = /^[وف]?(?:بغير|بلا|بدون|دون|غير|مع|ذي|ذو|ذا|وجود|لها|معها|من|كل)$/u; const THE_SUNNA = /^[وف]?(?:ال|بال|لل)سنه$/u;
const AN = /^(?:ان|الا|فعل)$/u; const TO_HIM = /^[وف]?(?:لك|له|لها|لهم|لكم|للمراه|للرجل|للمسلم|للمومن|للابن)$/u; const ON_HIM = /^[وف]?(?:عليك|عليه|عليها|عليهم|عليهما|عليكم)$/u;
// who holds the view told in this clause where it is not he: "some of the people of knowledge", "it is said", "the majority hold", "of them are those who"
const OTHERS = /(?:^| )[وف]?(?:قال|يري|يرون|راي|ذهب|اجاز\S*|جمع من|عند)? ?(?:بعضهم|(?:بعض|جمع من|كثير من|اكثر) (?:اهل العلم|العلماء|الفقهاء|الناس)|من اهل العلم من|منهم من|الجمهور|جمهور \S+|قيل|يقول بعض|من (?:اجاز|منع|حرم|راي)\S*)(?= |$)/u;
// a man or a school named as the one who holds it (the Prophet's words are nobody's view)
const BY_NAME = /(?:^| )[وف]?(?:قال|يري|راي|ذهب|اختار|عند|مذهب|قول|حكي|نقل عن|روي عن) (?:الي )?(?:الامام |الشيخ |القاضي |الحافظ )?(?:ابن (?!ال?عمر )|ابو |ابي |مالك|احمد|الشافعي|النووي|الحنفيه|المالكيه|الشافعيه|الحنابله|شيخ الاسلام|الظاهريه)/u;
const HIS_NOW = /(?:^| )[وف]?(?:الصواب|الصحيح|الراجح|الاصح|الارجح|الاظهر|الاقرب|المختار)(?= |$)/u;
const ASKED = /(?:(?<!\p{L})[وف]?هل(?!\p{L})[^\u061f?.!\n]*|[^\u061f?.!\n:\u060c\u061b,«"(]*)[\u061f?]/gu;
const ASKS = /(?:^| )[وف]?هل(?= |$)/u;
const STOP = new Set('الي علي عن من في مع هذا هذه ذلك تلك التي الذي الذين كان كانت يكون تكون ان انه انها اذا لو قد لان لانه لانها كما بعد قبل عند حتي او ثم كل غير هو هي له لها عليه عليها لكن بل اما الا به بها فيه فيها منه منها ما لا لم لن ليس بغير بدون دون سواء ونحو نحو الشيخ الجواب السوال نعم الله رحمه حكم مساله قول وقد فان هكذا كذلك ايضا اهل العلم العلماء عدم لعدم بعض شيء وال فال حفظكم جزاكم خيرا المقدم قال يري افتي بذلك ذهب انه بانه فتوي بحسب وفق راي قرر ذكر بين اوضح اختار اجاب سيل الامام العلامه سماحه فضيله رحمه'.split(' '));
const MONTHS = /^[وف]?(?:شهر|صفر|رجب|شعبان|ذو|ذي|الحجه|القعده)$/u;
// a word of the matter in the forms it may stand in: bare, and without the letter welded before it; reduced to the letters that stay through its forms
const formsOf = (word) => { const cut = word.replace(/^[وف]?(?:بال|كال|لل|ال)(?=\p{L}{3})/u, ''); const bare = (w) => { const v = w.replace(/(?:هما|ها|هم|ه|ين|ون|ات|ان|ا)$/u, (tail, at) => (at >= 3 ? '' : tail)); const r = v.replace(/[اوي]/gu, '').replace(/^(?:ست|[تمن])(?=\p{L}{3})/u, ''); return r.length >= 3 ? r : v; }; const out = new Set([bare(cut)]); if (cut === word && /^[وفبلك]\p{L}{3}/u.test(word)) out.add(bare(word.slice(1))); return [...out]; };
const contentOf = (words) => words.filter((w) => { const own = w.replace(/^[وف](?=\p{L}{2})/u, ''); return own.length > 2 && !STOP.has(own) && !STOP.has(w) && !WORDS.some(([, , re]) => re.test(w)) && !HARM.test(w) && !NOT.test(w); });

/** Does this sentence tell the view of another: a school's, a man's, "some of the scholars"? */
export const tellsOfAnother = (text, his = new Set()) => { const said = ' ' + without(plain(text), his); return OTHERS.test(said) || BY_NAME.test(said); };
const without = (text, his) => (his.size ? text.split(/(\s+)/u).map((word) => (his.has(word.replace(/[^\p{L}]/gu, '')) ? word.replace(/\p{L}+/gu, '') : word)).join('').replace(/\s+/gu, ' ') : text);

/** The rulings a text states, in its order: [{ kind, sign, matter: [forms of each word], on: [the same, of the words it rules on], his, soft }]. `about`: the question's words -- what opens an answer is said of them. */
export function rulingsIn(text, about = []) {
  const out = []; const asForms = (words) => contentOf(words).map(formsOf); let head = 0;
  for (const sentence of plain(text).replace(ASKED, '. ').replace(/"[^"\n]{1,200}"|«[^»\n]{1,200}»/gu, ' ، ').split(/[.!\u061b\n]+/u)) { // (what is asked rules nothing, nor what is quoted)
    const clauses = sentence.split(/[\u060c:,()«»"\u2014-]+/u).map((c) => c.replace(/[^\p{L}\s]/gu, ' ').trim().split(/\s+/u).filter(Boolean)).filter((c) => c.length); let others = false; let open = null; let told = []; if (clauses.length) head += 1;
    for (const words of clauses) {
      const line = words.join(' '); if (/^[وف]?(?:لكن|اما)(?= |$)/u.test(line) || HIS_NOW.test(line)) others = false; if (HIS_NOW.test(line)) others = false; else if (OTHERS.test(line) || BY_NAME.test(line)) others = true; const here = []; const asked = ASKS.test(line); const ruled = (i) => here.some((one) => one.i >= i);
      words.forEach((word, i) => {
        const near = i > 0 && NOT.test(words[i - 1]); const far = i > 1 && NOT.test(words[i - 2]); const deny = near || far;
        if (HARM.test(word)) { if (deny || (i > 2 && NOT.test(words[i - 3]))) here.push({ kind: 'may', sign: 1, i }); return; }
        if (AN.test(word) && i > 0 && TO_HIM.test(words[i - 1]) && !ruled(i - 2)) { here.push({ kind: 'may', sign: i > 1 && NOT.test(words[i - 2]) ? -1 : 1, i }); return; }
        if (ON_HIM.test(word) && near) { here.push({ kind: 'must', sign: -1, i }); return; }
        if (AN.test(word) && i > 0 && ON_HIM.test(words[i - 1]) && !ruled(i - 2) && !(i > 1 && NOT.test(words[i - 2]))) { here.push({ kind: 'must', sign: 1, i }); return; }
        if (word === 'بد' && near) { here.push({ kind: 'must', sign: 1, i }); return; }
        const last = i > 0 ? words[i - 1] : ''; const next = words[i + 1] || ''; if (MONTHS.test(last) || MONTHS.test(next) || (/محرم/u.test(word) && MAHRAM.test(last)) || THE_SUNNA.test(word) || /^(?:الذي|التي|دليل|الدليل|ما)$/u.test(last) && /منع/u.test(word)) return;
        if (/صحيح/u.test(word) && [...told.slice(-4).flat(), ...words.slice(Math.max(0, i - 4), i + 3).map((w) => w)].some((w) => /حديث|حدث|احاديث|رواي|اسناد/u.test(w))) return; // (a hadith is sound or not: no ruling)
        if (/^[وف]?لا$/u.test(last) && /^ب/u.test(word) && !HARM.test(word)) return; // ("not of its prohibition": a contrast, no ruling)
        for (const [kind, sign, re] of WORDS) if (re.test(word)) { here.push({ kind, sign: deny ? -sign : sign, i, soft: (far && !near) || SOFT.test(word), by: word, but: deny && words.slice(i + 1).includes('الا') ? asForms(words.slice(words.indexOf('الا', i) + 1)) : null }); break; }
      });
      if (!here.length || asked) { if (open && open.words < 10) { const more = asForms(words); open.matter.push(...more); open.words += more.length; } told.push(...asForms(words)); continue; }
      here.forEach((one, k) => {
        const after = asForms(words.slice(one.i + 1, k + 1 < here.length ? here[k + 1].i : words.length)); const before = asForms(words.slice(k ? here[k - 1].i : 0, one.i)); const matter = [...before, ...after];
        if (matter.length < 2) matter.push(...told.slice(-8)); const last = { kind: one.kind, sign: one.sign, matter, about: head <= 2 ? about : [], on: after.length ? after.slice(0, 3) : before.slice(-3), his: !others, soft: !!one.soft, by: one.by || '', told: sentence, but: one.but || null, words: matter.length }; if (!last.on.length) { last.on = told.length ? told.slice(-4) : about.slice(); last.ofAsked = !told.length; } out.push(last); open = last; // ("this is not allowed": he rules on what he was asked)
      });
      told.push(...asForms(words));
    }
  }
  return out;
}

// what two words of ruling are to each other: 1 the one says the other, -1 it denies it, 0 neither
function relation(a, b) {
  if (a.kind === b.kind) return a.sign === b.sign ? 1 : -1;
  const is = (one, k, s) => one.kind === k && one.sign === s; const pair = (k, s, k2, s2) => (is(a, k, s) && is(b, k2, s2)) || (is(b, k, s) && is(a, k2, s2));
  if (pair('may', 1, 'good', 1) || pair('may', 1, 'stands', 1) || pair('may', -1, 'stands', -1) || pair('may', 1, 'must', -1)) return 1;
  if (pair('may', 1, 'good', -1) || pair('may', 1, 'good', -1) || pair('may', -1, 'good', 1) || pair('may', 1, 'stands', -1) || pair('may', -1, 'stands', 1) || pair('good', -1, 'must', 1) || pair('may', -1, 'must', 1)) return -1;
  return 0;
}
const READ = new WeakMap(); const wordsOf = (text) => plain(text).replace(/[^\p{L}\s]/gu, ' ').split(/\s+/u).filter(Boolean);
export const ruledBy = (row) => { if (READ.has(row)) return READ.get(row); const halves = halvesOfRow(row); const named = contentOf(wordsOf(String(row.title || ''))); const about = halves ? (named.length > 1 ? named : contentOf(wordsOf(halves.question.slice(-120)))).map(formsOf) : []; const read = halves ? rulingsIn(halves.answer, about) : []; READ.set(row, read); return read; };
const shares = (mine, theirs) => { const there = new Set(theirs.flat()); return new Set(mine.filter((forms) => forms.some((f) => there.has(f))).map((forms) => forms[0])).size; };

// the words of the ruling the sentence states that stand in his: in what he rules on, and two at the most that stand only in the name of the fatwa
const common = (claim, one) => { const own = shares(claim.matter, one.matter); return own + Math.min(one.ofAsked ? 9 : 2, shares(claim.matter, [...one.matter, ...one.about]) - own); };
const MOST_OF = 0.5; // MEASURED: the rulings turned by hand share 0.6 of their words or more with the ruling they deny; the three true sentences read as turned, half or less
// (what he is said to have ruled on stands whole in the ruling itself or in what he was asked: «to shorten the prayer for rain» is not carried by a page that lets it be joined for rain, though it speaks of shortening elsewhere)
let FRAME = null; const framed = (forms) => { FRAME ||= new Set(contentOf(wordsOf(FRAME_WORDS)).flatMap(formsOf)); return forms.some((f) => FRAME.has(f)); };
const askedIn = (row) => { const halves = halvesOfRow(row); return contentOf(wordsOf(String(row.title || '') + ' ' + ((halves && halves.question) || ''))).map(formsOf); };
const whole = (claim, one, asked) => { const there = new Set([...one.matter, ...one.on, ...one.about, ...asked].flat()); return claim.matter.every((forms) => framed(forms) || forms.some((f) => there.has(f))); };
function beside(row, said, his, strict) {
  const page = ruledBy(row).filter((one) => one.his && !(strict && one.soft)); const claims = rulingsIn(his.size ? without(plain(said), his) : said); let same = 0; let turned = 0; if (!page.length) return { claims, same, turned };
  for (const claim of claims) {
    let [yes, no, by] = [0, 0, ''];
    for (const one of page) {
      const how = relation(claim, one); if (!how || (strict && how > 0 && (one.kind !== claim.kind || !degreeKept(plain(said), one.told) || !whole(claim, one, askedIn(row))))) continue; // (strict: the same word of ruling, in the degree he gave it)
      const both = shares(claim.on, [...one.matter, ...one.on, ...one.about]) > 0 && shares([...one.on, ...one.about], claim.matter) > 0; // (what each of the two rules on stands in the other)
      const n = common(claim, one) - (one.soft ? 1 : 0) - (one.kind === claim.kind ? 0 : 1);
      if (how > 0) { const worth = both ? n : n - 1; if (worth > yes) { yes = worth; by = one.told; } } else if (both && !one.soft && !claim.soft && !(one.but && (!one.but.length || shares(one.but, claim.matter))) && !claim.but && common(claim, one) > MOST_OF * new Set(claim.matter.map((forms) => forms[0])).size) no = Math.max(no, n);
    }
    if (yes > 0 && yes >= no && !(strict && (claim.soft || yes < 2))) same += 1; else if (no >= 2 && no > yes) turned += 1;
  }
  return { claims, same, turned };
}

/** Which way does this man's own answer rule on what these words rule? 'same' | 'opposite' | 'unsure'. `his`: the words of his name, which are no words of the matter. */
export function ruledBeside(row, said, his = new Set()) { const { same, turned } = beside(row, said, his, false); return same && !turned ? 'same' : turned && !same ? 'opposite' : 'unsure'; } // (a sentence of two rulings, one of them his and one turned: neither)

const rootsOf = (form) => { const cut = form.replace(/^[يتنم](?=\p{L}{2})/u, ''); return cut === form ? [form] : [form, cut]; }; // («hardship» and «it is hard for him» are one word)
/** Does every word of what these words rule on stand somewhere in this man's page? (a word that stands nowhere in it is not his) */
export function matterStands(row, said, his = new Set()) { const page = new Set(wordsOf(String(row.title || '') + ' ' + String(row.fullText || row.text || '')).flatMap((word) => formsOf(word).flatMap(rootsOf))); const claims = rulingsIn(his.size ? without(plain(said), his) : said); return claims.length > 0 && claims.every((claim) => claim.matter.every((forms) => framed(forms) || forms.flatMap(rootsOf).some((f) => page.has(f)))); }

const BLAMES = /(?:خطا|غلط|بدعه|بدع|منكر|المنكرات)/u;
/** Does the sentence say "forbidden" where all he says of that matter is "an innovation", "wrong" or "a mistake"? (his word of blame is told as his word, and not as a ruling he did not give: another degree than his) */
export function blamedNotForbade(row, said, his = new Set()) {
  const page = ruledBy(row).filter((one) => one.his && one.kind === 'may' && one.sign < 0); const claims = rulingsIn(his.size ? without(plain(said), his) : said).filter((one) => one.kind === 'may' && one.sign < 0 && !BLAMES.test(one.by));
  return claims.some((claim) => { const near = page.filter((one) => common(claim, one) > 0); return near.length > 0 && near.every((one) => BLAMES.test(one.by)); });
}

/** Did he rule, in the pages cited, every ruling this sentence states, by the same word of ruling and in the same degree (lib/cc55-own.js), and none of it the other way? */
export function ruledAlike(rows, said, his = new Set()) {
  const read = rows.map((row) => beside(row, said, his, true)); return read.some((one) => one.claims.length > 0 && one.same === one.claims.length) && rows.every((row) => !beside(row, said, his, false).turned) && !tellsOfAnother(said, his);
}
