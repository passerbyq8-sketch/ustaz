// lib/estate-shares.js -- ORDER CC46 F (2026-12-27): THE SHARES OF AN INHERITANCE, WORKED OUT BY CODE. Pure: no clock, no network, no model, no environment.
//
// MEASURED (LIVE35 Q3): a husband, a daughter and a father. No code worked the shares out; the older road's model did, and it wrote that the father takes "a
// sixth, 3 of 12" and that nothing remained. 3 of 12 is a sixth by share AND the rest. Dividing an estate is arithmetic over fixed shares (lib/bw2-scope.js R2).
//
// WHAT IT TAKES: the sex of the one who died ('man', 'woman' or '' where it was not said) and the heirs, each a kind and a number.
// WHAT IT GIVES: for each heir who takes, his share by its closed name, his parts of the whole and each person's own; the base, the base after 'awl, the base
// after correction, so that every person's part is a whole number; and who takes nothing. Whole numbers only: no fraction is ever rounded here.
//
// IT ANSWERS ONLY WHERE THE FOUR SCHOOLS AGREE. Everywhere else it stands down with one closed word (ESTATE_WHY) and gives no number at all.
// EVERY RULE BELOW CARRIES ITS NUMBER (r1 .. r17), and CC46-evidence/F-RULES.txt names the source of each: the verse, and the page of a book on this machine
// that states the four agree on it. A rule with no such page is not in this file.

/** The heirs this file knows. `sex` is that of the heir; `max` the most there can be of one. */
export const ESTATE_KINDS = Object.freeze({
  husband: { max: 1 }, wife: { max: 4 }, father: { max: 1 }, mother: { max: 1 },
  grandfather: { max: 1 }, motherOfMother: { max: 1 }, motherOfFather: { max: 1 },
  son: {}, daughter: {}, sonOfSon: {}, daughterOfSon: {},
  fullBrother: {}, fullSister: {}, paternalBrother: {}, paternalSister: {}, maternalBrother: {}, maternalSister: {},
  fullNephew: {}, paternalNephew: {}, fullUncle: {}, paternalUncle: {}, fullCousin: {}, paternalCousin: {},
  // a relative who takes neither by share nor as the rest (a mother's father, the son of a mother's son): he never takes beside one who does. He is here only
  // as one more meaning of a bare name -- "grandfather", "a brother's son" (lib/estate-reply.js); alone with nobody else the file stands down (distant_kin).
  distantKin: {},
});
/** Why no shares were worked out: closed words, for the log. */
export const ESTATE_WHY = Object.freeze(['no_heir', 'count', 'sex', 'spouses', 'grandfather_siblings', 'akdariyya', 'mushtaraka', 'father_mother_beside_father', 'return', 'distant_kin']);
/** The closed names of a share, by the word the result carries. */
export const ESTATE_SHARES = Object.freeze(['half', 'quarter', 'eighth', 'twoThirds', 'third', 'sixth', 'rest', 'sixthAndRest', 'thirdOfRest']);

const MOST = 99; // of one kind
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const lcm = (a, b) => (a / gcd(a, b)) * b;
const down = (why) => ({ ok: false, why });

/**
 * @param {{died?: string, heirs: Array<{kind: string, count: number}>}} estate  each kind at most once
 * @returns {{ok: true, base: number, awl: number, total: number, rows: Array, none: string[]} | {ok: false, why: string}}
 *   rows: [{ heirs: [{ kind, count }], share, parts, each }] in the order the heirs were given (two kinds that hold one share together stand in one row);
 *   base: the base of the question; awl: what it rose to, or 0; total: the number every part is a part of (after correction); none: the kinds that take nothing.
 */
export function estateShares({ died = '', heirs = [] } = {}) {
  const n = Object.fromEntries(Object.keys(ESTATE_KINDS).map((kind) => [kind, 0])); const order = [];
  if (!Array.isArray(heirs) || !heirs.length) return down('no_heir');
  for (const h of heirs) {
    const kind = h && h.kind; const known = Object.prototype.hasOwnProperty.call(ESTATE_KINDS, String(kind));
    if (!known || n[kind] || !Number.isInteger(h.count) || h.count < 1 || h.count > (ESTATE_KINDS[kind].max || MOST)) return down('count');
    n[kind] = h.count; order.push(kind);
  }
  if (n.husband && n.wife) return down('spouses');
  if ((died === 'man' && n.husband) || (died === 'woman' && n.wife)) return down('sex');

  // ---- who takes nothing (r7, r9, r10, r12, r13, r14, r15) -----------------------------------------------------------------------------------------------
  const maleBranch = n.son > 0 || n.sonOfSon > 0; const femaleBranch = n.daughter > 0 || n.daughterOfSon > 0; const branch = maleBranch || femaleBranch;
  const out = new Set(); const shut = (...kinds) => kinds.forEach((kind) => { if (n[kind]) out.add(kind); }); const has = (kind) => n[kind] > 0 && !out.has(kind);
  shut('distantKin');
  if (n.son) shut('sonOfSon', 'daughterOfSon'); // r10
  if (n.daughter >= 2 && !n.sonOfSon) shut('daughterOfSon'); // r9
  if (n.father) shut('grandfather'); // r6
  if (n.mother) shut('motherOfMother', 'motherOfFather'); // r7
  if (has('motherOfFather') && n.father) return down('father_mother_beside_father'); // one school of the four gives her a share beside him
  if (maleBranch || n.father) shut('fullBrother', 'fullSister', 'paternalBrother', 'paternalSister'); // r14
  if (branch || n.father || n.grandfather) shut('maternalBrother', 'maternalSister'); // r13
  if (has('grandfather') && ['fullBrother', 'fullSister', 'paternalBrother', 'paternalSister'].some(has)) {
    const sisters = n.fullSister + n.paternalSister; const alone = sisters === 1 && order.every((k) => ['husband', 'mother', 'grandfather', 'fullSister', 'paternalSister'].includes(k));
    return down(alone && n.husband && n.mother ? 'akdariyya' : 'grandfather_siblings');
  }
  const fullSistersTakeRest = has('fullSister') && !n.fullBrother && femaleBranch; // r11: sisters beside daughters take the rest
  if (has('fullBrother') || fullSistersTakeRest) shut('paternalBrother', 'paternalSister'); // r12
  if (n.fullSister >= 2 && !n.paternalBrother) shut('paternalSister'); // r12
  const paternalSistersTakeRest = has('paternalSister') && !n.paternalBrother && femaleBranch; // r12

  // ---- the shares by law ---------------------------------------------------------------------------------------------------------------------------------
  const fixed = []; const give = (kinds, share, num, den) => fixed.push({ kinds, share, num, den });
  const siblings = n.fullBrother + n.fullSister + n.paternalBrother + n.paternalSister + n.maternalBrother + n.maternalSister; // r3: of any side, though they take nothing
  if (n.husband) give(['husband'], ...(branch ? ['quarter', 1, 4] : ['half', 1, 2])); // r1
  if (n.wife) give(['wife'], ...(branch ? ['eighth', 1, 8] : ['quarter', 1, 4])); // r2
  if (n.mother) {
    if (branch || siblings >= 2) give(['mother'], 'sixth', 1, 6); // r3
    else if (n.father && (n.husband || n.wife)) give(['mother'], 'thirdOfRest', ...(n.husband ? [1, 6] : [1, 4])); // r4
    else give(['mother'], 'third', 1, 3); // r3
  }
  const grandmothers = ['motherOfMother', 'motherOfFather'].filter(has);
  if (grandmothers.length) give(grandmothers, 'sixth', 1, 6); // r7
  const parent = has('father') ? 'father' : (has('grandfather') ? 'grandfather' : '');
  if (parent && branch) give([parent], 'sixth', 1, 6); // r5, r6
  if (has('daughter') && !n.son) give(['daughter'], ...(n.daughter === 1 ? ['half', 1, 2] : ['twoThirds', 2, 3])); // r8
  if (has('daughterOfSon') && !n.sonOfSon) give(['daughterOfSon'], ...(n.daughter === 1 ? ['sixth', 1, 6] : (n.daughterOfSon === 1 ? ['half', 1, 2] : ['twoThirds', 2, 3]))); // r9
  if (has('fullSister') && !n.fullBrother && !fullSistersTakeRest) give(['fullSister'], ...(n.fullSister === 1 ? ['half', 1, 2] : ['twoThirds', 2, 3])); // r11
  if (has('paternalSister') && !n.paternalBrother && !paternalSistersTakeRest) give(['paternalSister'], ...(n.fullSister === 1 ? ['sixth', 1, 6] : (n.paternalSister === 1 ? ['half', 1, 2] : ['twoThirds', 2, 3]))); // r12
  const maternal = ['maternalBrother', 'maternalSister'].filter(has);
  if (maternal.length) give(maternal, ...(n.maternalBrother + n.maternalSister === 1 ? ['sixth', 1, 6] : ['third', 1, 3])); // r13

  // ---- who takes the rest: the first of these that is there (r15), a male with the female of his own degree two to one (r8, r9, r11, r12) ------------------
  const lines = [['son', 'daughter'], ['sonOfSon', 'daughterOfSon'], [parent], ['fullBrother', 'fullSister'], fullSistersTakeRest ? ['fullSister'] : [], ['paternalBrother', 'paternalSister'],
    paternalSistersTakeRest ? ['paternalSister'] : [], ['fullNephew'], ['paternalNephew'], ['fullUncle'], ['paternalUncle'], ['fullCousin'], ['paternalCousin']];
  const first = lines.find((line) => line.length && line[0] && has(line[0])) || [];
  const rest = first.filter(has);
  for (const kind of ['fullNephew', 'paternalNephew', 'fullUncle', 'paternalUncle', 'fullCousin', 'paternalCousin']) if (n[kind] && !rest.includes(kind)) out.add(kind);
  const weight = (kind) => (rest.length === 2 && kind === rest[0] ? 2 : 1); const heads = rest.reduce((sum, kind) => sum + n[kind] * weight(kind), 0);

  // ---- the base, 'awl, and the correction (r16, r17) -----------------------------------------------------------------------------------------------------
  if (!fixed.length && !rest.length) return down('distant_kin');
  const base = fixed.length ? fixed.reduce((b, f) => lcm(b, f.den), 1) : heads;
  const taken = fixed.reduce((sum, f) => sum + (base * f.num) / f.den, 0); const left = base - taken;
  if (left > 0 && !rest.length) return down('return');
  const allShut = left === 0 && has('fullBrother') && n.husband && (n.mother || grandmothers.length) && n.maternalBrother + n.maternalSister >= 2;
  if (allShut) return down('mushtaraka'); // two of the schools let the full brothers share the third
  const awl = left < 0 ? taken : 0; const whole = awl || base;
  const groups = fixed.map((f) => ({ kinds: f.kinds, share: f.share, parts: (base * f.num) / f.den, heads: f.kinds.reduce((sum, kind) => sum + n[kind], 0), weight: () => 1 }));
  if (left > 0) {
    const own = groups.find((g) => rest.length === 1 && g.kinds.length === 1 && g.kinds[0] === rest[0]); // r5: the father beside a daughter takes his sixth and the rest
    if (own) { own.parts += left; own.share = 'sixthAndRest'; } else groups.push({ kinds: rest, share: 'rest', parts: left, heads, weight, apart: true });
  } else rest.filter((kind) => !groups.some((g) => g.kinds.includes(kind))).forEach((kind) => out.add(kind)); // r15: nothing is left for them
  const times = groups.reduce((k, g) => lcm(k, g.heads / gcd(g.parts, g.heads)), 1);
  const rows = groups.flatMap((g) => {
    const unit = (g.parts * times) / g.heads; const row = (kinds) => ({ heirs: kinds.map((kind) => ({ kind, count: n[kind] })), share: g.share, parts: kinds.reduce((sum, kind) => sum + unit * g.weight(kind) * n[kind], 0), each: unit * g.weight(kinds[0]) });
    return g.apart ? g.kinds.map((kind) => row([kind])) : [row([...g.kinds].sort((a, b) => order.indexOf(a) - order.indexOf(b)))];
  }).sort((a, b) => order.indexOf(a.heirs[0].kind) - order.indexOf(b.heirs[0].kind));
  return { ok: true, base, awl, total: whole * times, rows, none: order.filter((kind) => out.has(kind)) };
}
