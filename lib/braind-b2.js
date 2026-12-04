// lib/braind-b2.js -- ORDER BRAIN-D B2 (2026-12-04): the second repair batch of the answer path. This file holds what the
// batch's rules share: each rule's switch, the reader-visible wordings the batch adds, and the small readings more than one
// seat needs.
//
// WHAT THE BATCH IS FOR (the order, section 1): the twenty preview answers of batch 1 showed a narration left with nothing
// after it, two referral lines under one answer, the writer's own referral paragraph refused for doing its job, a grade
// question answered "see the source below" -- and, behind them, that Ezik pins by shared words and reads one cut passage.
// Nothing here reads the QUESTION's words to decide anything. What the batch needs to know of a question it is TOLD by the
// reading step (lib/request-plan.js) and by the judge, in their own closed fields.
//
// This file imports nothing: lib/bw2-units.js, lib/takhrij.js, lib/before-writing-v2.js and lib/request-plan.js all import
// it, and anything it imported from them would close an import ring.

// ---- the switches ------------------------------------------------------------------------------------------------------
// One server setting per rule, BRAIND2_<RULE>; a rule is ON unless its setting says `off`. A caller that holds an `env`
// object (lib/before-writing-v2.js runBw2Turn) hands it in, so a guard drives both states without touching process.env.
// A rule's name is added here by the commit that builds it; a part of the order that was not built has no name here.
export const B2_RULES = Object.freeze([]);
export function b2RuleOn(name, env = process.env) {
  return B2_RULES.includes(name) && String((env && env['BRAIND2_' + name]) ?? '').trim().toLowerCase() !== 'off';
}
/** Every rule's state, for a seat that takes options and never reads the environment (createBw2Releaser). */
export function b2Switches(env = process.env) {
  const out = {};
  for (const name of B2_RULES) out[name] = b2RuleOn(name, env);
  return out;
}
