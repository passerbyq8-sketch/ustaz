// lib/cc52-irwa.js -- CC52 I (2026-12-28): the ruling of an entry of Irwa al-Ghalil that runs past the passage the library gives. Pure; it reads no state and no switch: the callers do (lib/cures.js CC52_I_IRWA).
import { IRWA_WHOLE_ENTRIES } from './data/irwa-whole-entries.js';

// MEASURED (CC52-evidence/I-MEASURE.txt): the takhrij reads a ruling in a grader's passage only where it sees the entry to its end, and 767 entries of this book run past theirs. A ruling can be right for the
// whole of an entry's words and false for one clause of them (entry 501), so the ruling is given for the words of the entry whole, no more and no less, and only where the library's own row opens that very entry on
// those words. The entries are those whose words stand whole in a collector's book the entry names, each read to its end by hand.
export const IRWA_ID = 'FC-002053';
const PRAYER_RE = / (?:صلي الله عليه (?:واله |وعلي اله )?وسلم|عليه الصلاه والسلام|عليه السلام|رضي الله (?:تعالي )?عن(?:ه|ها|هما|هم)|ﷺ)(?= )/gu;
/** Folded words (lib/takhrij.js foldArabic) with the prayer on the Prophet and the like set aside. */
export function wordsAlone(folded) { return (' ' + String(folded || '') + ' ').replace(PRAYER_RE, '').replace(/ +/gu, ' ').trim(); }
const BY_WORDS = new Map(IRWA_WHOLE_ENTRIES.map(([no, volume, page, passage, ruling, words]) => [words, Object.freeze({ no, volume, page, passage, ruling })]));
/** The entry whose quoted words, whole, are these folded words: { no, volume, page, passage, ruling }, or null. */
export function irwaEntryFor(folded) { return BY_WORDS.get(wordsAlone(folded)) || null; }
