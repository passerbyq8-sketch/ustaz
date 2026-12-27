// lib/two-graders.js -- CC46 G1: two graders of one hadith who differ between "sound" and "good", each named in the hadith's own brackets. Pure; it reads no
// state and no switch: the callers do (lib/cures.js CC46_G_TWO_GRADERS, read by lib/before-writing-v2.js alone).
import { CC46_GTWO, CC46_GNAMES, cc46Fill } from './cc46-lines.js';

// ── CC46 G1 (2026-12-27) · THE GRADERS WHO DIFFER BETWEEN "SOUND" AND "GOOD" ARE BOTH NAMED (the owner's sentence GTWO, lib/cc46-lines.js) ──
// MEASURED (CC45-evidence/CU-09-T1-EFFECT.txt): five hadiths of the held-out sample whose bracket had said one grader's word fell to the no-ruling words when
// the second grader's entry was read, for the two words differ -- while both say that the hadith stands. The owner's rule of 27 December: both, by name.
// It is written only where the rulings in hand are of the two words "sahih" and "hasan" ALONE, no book voices the opposite polarity, and the two words are
// not one man's (the ladder holds several books of one grader); a third word beside them, a man on both sides or a grader with no name in GNAMES: as before.
const GRADER_NAME = new Map(CC46_GNAMES.split(' | ').map((one) => { const at = one.indexOf(' '); return [Number(one.slice(0, at)), one.slice(at + 1)]; }));
const TWO_WORDS = Object.freeze(['\u0635\u062d\u064a\u062d', '\u062d\u0633\u0646']);
/** The two graders' words with their names ({ text, by }), or null where the rulings in hand are not of that one shape. */
export function twoGradersOf(written, voices) {
  if (voices.includes('weak') || written.some((x) => !TWO_WORDS.includes(x.word))) return null;
  const [sound, good] = TWO_WORDS.map((word) => [...new Set(written.filter((x) => x.word === word).map((x) => GRADER_NAME.get(x.row.n) || ''))]);
  if (!sound.length || !good.length || [...sound, ...good].includes('') || sound.some((name) => good.includes(name))) return null;
  return { text: cc46Fill(CC46_GTWO, { A: sound.join(' \u0648'), B: good.join(' \u0648') }), by: [...new Set(written.map((x) => x.row.display))].join('\u060c ') };
}
// The bracket of that shape as it stands in a reply (its marks may have been taken off on the way): what a reader of a reply's own grade claims takes out first.
const TWO_MARKS = '[\u064b-\u0652]*';
const TWO_BRACKET_RE = new RegExp(' ?\\([^()\\n]* \u00b7 ' + CC46_GTWO.split(/<[AB]>/u).map((part) => [...part.replace(/[\u064b-\u0652]/gu, '')].map((letter) => letter + TWO_MARKS).join('')).slice(0, 2).join('[^()\\n]+?') + '[^()\\n]+\\)', 'gu');
/** A text without the brackets that name two graders: they are the library's, never a view the reply tells (lib/output-reviewer.js framedGradeClaims). */
export function withoutTwoGraders(text) { return String(text ?? '').replace(TWO_BRACKET_RE, ''); }
