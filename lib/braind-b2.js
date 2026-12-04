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
export const B2_RULES = Object.freeze(['P0A']);
export function b2RuleOn(name, env = process.env) {
  return B2_RULES.includes(name) && String((env && env['BRAIND2_' + name]) ?? '').trim().toLowerCase() !== 'off';
}
/** Every rule's state, for a seat that takes options and never reads the environment (createBw2Releaser). */
export function b2Switches(env = process.env) {
  const out = {};
  for (const name of B2_RULES) out[name] = b2RuleOn(name, env);
  return out;
}

// ---- P0A: no bare narration ----------------------------------------------------------------------------------------------
// MEASURED (the preview of batch 1, witness Q6; the bench, bench-base.json): a narration ascribed to the Prophet left Ezik's own
// sentence with nothing after it -- 108 of them in 61 of the saved turns. Two doors: a cited row carried the narration (the
// release check asks only that), and batch 1 rule B2 wrote nothing where a grader's book alone carried it.
// THE RULE (lib/bw2-units.js check): such a narration stands with a collector the library confirmed, or with the collector the
// cited row itself names, SAID AS THAT ROW'S WORD -- the words below; otherwise the sentence is held as batch 1 holds a
// sentence (its passage may stand as a card). The narration the question itself asks about is not touched, nor any text
// shown verbatim (the stored fatwa above the writer and every card are no unit of the writer's).
//
// THE WORDING, reader-visible (proposed to the owner in the report): «(عزاه المصدر إلى الترمذي)». It says who the SOURCE says
// collected it, and claims nothing in Ezik's own name: the library did not confirm it, and no grade is said.
export const B2_ROW_COLLECTOR_LEAD = 'عزاه المصدر إلى ';
// after «إلى» a name that opens with «أبو» stands in the genitive
const GENITIVE = new Map([['أبو داود', 'أبي داود']]);
/** The words written in parentheses after a narration whose collector only the cited row names. '' for no name. */
export function b2RowCollectorWords(names) {
  const list = (Array.isArray(names) ? names : []).map((name) => String(name || '').trim()).filter(Boolean)
    .map((name) => GENITIVE.get(name) || name);
  if (!list.length) return '';
  return B2_ROW_COLLECTOR_LEAD + list.join(' و');
}
