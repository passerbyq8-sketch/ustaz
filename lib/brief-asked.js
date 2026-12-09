// lib/brief-asked.js -- ORDER CC7 (2026-12-09), cure F4: THE BRIEF ANSWERS WHAT WAS ASKED, AND NOTHING BESIDE IT.
//
// MEASURED (D\PROGRESS-CC7.txt, "CC7-F4 cause"): asked for the expiation of manslaughter (DG6-Q2, answers 1 and 4 of the external
// report, both sites), the brief answer added who owes it, the conditions of its obligation and the schools' dispute on them, and
// on the preview a writer's line that no text was found on puberty and sanity -- points the reader never asked. The reading was one
// part asking the ruling; the judge called the rows on who owes it (al-Mubdi') and on the disputed conditions (the encyclopedia) "w"
// (rule P1A: "addresses the matter itself") because it had no word for a passage ON the matter that answers ANOTHER QUESTION than
// the one asked; the writer wrote one unit per row it was given and, from the conditions row, raised a point it then said it had
// found no text on (rule 4 of the writer's rules); and none of the release checks reads a unit against the question. By the
// author's own reading of the 23 brief captures, 47 of 127 released units answer another question than the reading's.
//
// THE CURE, behind BRAIND2_F4 (default on; off = the tree before, to the letter):
//   1. the judge -- the reader model that already reads every candidate against the question, in the call the turn makes -- is
//      asked, in the brief tier, for one more key of its JSON: "o", the kept candidates that answer only another question about
//      the same matter, which the reader did not ask. Understanding decides: no word of the question or of a unit is matched here.
//   2. such a candidate is not kept (lib/before-writing-v2.js judgeBw2), as rule P1A's "x" (another matter) is not kept: it is
//      never given to the writer, never in a slice of the ladder, never in the step walk of rule K4, and no card is drawn from it.
//      A stored fatwa the judge marked as the reader's very question (2, or "q":"same") is never turned away by this word.
//   3. the brief writer is told to answer what was asked alone, and to write the sentence that no text was found only about what
//      was asked (F4_WRITER_RULE, after the tier's own lines).
// What the reader asked for by name (the conditions, the views, the evidence, a school) is what was asked: the judge is told so.
// ONE CALL, NOT AN ADDED ONE: the judge's own call, with a few more tokens of output (BW2_JUDGE_F4_TOKENS a candidate).

/** The judge's instruction in the brief tier while BRAIND2_F4 is on (after the tier's line; English, as the judge's others). */
export const BW2_JUDGE_F4_SYSTEM = 'ANOTHER QUESTION. The reader is answered only on what the reader asked. For EVERY candidate you keep (1 or 2), decide whether its passage answers what the reader asked, or only another question about the same matter that the reader did not ask (another ruling of it, its conditions, on whom it falls or when, its cases, its manner, the dispute over another point of it). Write in the same JSON object, under "o", the numbers of the kept candidates that answer only another question, e.g. "o":[4,7]; write "o":[] when every kept candidate answers what was asked. A candidate that answers what was asked, in whole or in part, is not listed. What the reader asked for by name (the conditions, the evidence, the views, a school) is what was asked. A fatwa you marked 2 or "q":"same" is never listed. Decide by what the passage says, never by the words it shares with the question. A candidate listed under "o" is not given to the writer.';
/** Output tokens added for each candidate while the judge is asked for "o" (a number and its comma; the key itself fits in it). */
export const BW2_JUDGE_F4_TOKENS = 4;
/** The brief writer's line while BRAIND2_F4 is on (Arabic; after the tier's lines): answer what was asked alone; the sentence that no
 *  text was found is written only about what was asked. */
export const F4_WRITER_RULE = '\u0623\u062c\u0628 \u0639\u0645\u0627 \u0633\u0623\u0644 \u0639\u0646\u0647 \u0627\u0644\u0633\u0627\u0626\u0644 \u0648\u062d\u062f\u0647: \u0645\u0627 \u0641\u064a \u0627\u0644\u0646\u0635\u0648\u0635 \u0645\u0646 \u0645\u0633\u0623\u0644\u0629 \u0623\u062e\u0631\u0649 \u0641\u064a \u0627\u0644\u0628\u0627\u0628 \u0646\u0641\u0633\u0647 \u0644\u0645 \u064a\u0633\u0623\u0644 \u0639\u0646\u0647\u0627 -- \u062d\u0643\u0645 \u0622\u062e\u0631 \u0641\u064a\u0647\u060c \u0623\u0648 \u0634\u0631\u0648\u0637\u0647\u060c \u0623\u0648 \u0639\u0644\u0649 \u0645\u0646 \u064a\u062c\u0628\u060c \u0623\u0648 \u0645\u062a\u0649 \u064a\u062c\u0628\u060c \u0623\u0648 \u0635\u0648\u0631\u0647\u060c \u0623\u0648 \u0627\u0644\u062e\u0644\u0627\u0641 \u0641\u064a \u063a\u064a\u0631 \u0645\u0627 \u0633\u0623\u0644 \u0639\u0646\u0647 -- \u0641\u0644\u0627 \u062a\u0643\u062a\u0628\u0647 \u0625\u0644\u0627 \u0623\u0646 \u064a\u0633\u0623\u0644 \u0639\u0646\u0647. \u0648\u062c\u0645\u0644\u0629 \u00ab\u0644\u0645 \u0623\u0642\u0641 \u0639\u0644\u0649 \u0646\u0635 \u0641\u064a ...\u00bb \u0644\u0627 \u062a\u0643\u062a\u0628\u0647\u0627 \u0625\u0644\u0627 \u0641\u064a\u0645\u0627 \u0633\u0623\u0644 \u0639\u0646\u0647\u061b \u0648\u0645\u0627 \u0644\u0645 \u064a\u0633\u0623\u0644 \u0639\u0646\u0647 \u0641\u0644\u0627 \u062a\u0630\u0643\u0631\u0647 \u0628\u0646\u0641\u064a \u0648\u0644\u0627 \u0625\u062b\u0628\u0627\u062a.';

/** The kept candidate numbers listed under "o" in a judge's reply object, or null when the reply has no such key (provenance by presence). */
export function f4ListedOther(reply) {
  if (!reply || typeof reply !== 'object' || !Array.isArray(reply.o)) return null;
  return new Set(reply.o.map((x) => Number(x)).filter((x) => Number.isInteger(x) && x > 0));
}
