// lib/braind-b1.js -- ORDER BRAIN-D B1 (2026-12-04): the first repair batch of the answer path. This file holds what the
// batch's rules share: each rule's switch, and the small readings of a turn's own evidence that more than one seat needs.
//
// THE LESSON OF THE BATCH (the order, section 1): a check may reject a sentence, but the reader must not be left with a
// hole, a stump, or a false "not found". Nothing here reads the QUESTION's words to decide anything: every reading below is
// of the turn's pinned rows, of the units the writer drafted, and of what the release checks did with them.
//
// This file imports only ./madhhab-books.js: lib/bw2-units.js and lib/free-brain/loop.js both import it, and
// lib/completion-ledger.js imports lib/bw2-units.js, so anything heavier here would close an import ring.

// ---- the switches ------------------------------------------------------------------------------------------------------
// One server setting per rule, BRAIND_<RULE>; a rule is ON unless its setting says `off`. A caller that holds an `env`
// object (lib/before-writing-v2.js runBw2Turn) hands it in, so a guard drives both states without touching process.env.
// A rule joins this list in the commit that builds it, with its block in guards/braind-b1-guard.cjs.
export const B1_RULES = Object.freeze([]);
export function b1RuleOn(name, env = process.env) {
  return B1_RULES.includes(name) && String((env && env['BRAIND_' + name]) ?? '').trim().toLowerCase() !== 'off';
}
/** Every rule's state, for a seat that takes options and never reads the environment (createBw2Releaser). */
export function b1Switches(env = process.env) {
  const out = {};
  for (const name of B1_RULES) out[name] = b1RuleOn(name, env);
  return out;
}
