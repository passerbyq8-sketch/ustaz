// lib/cc52b-shares.js -- CC52B K (2026-12-29): THE PLACES OF THE TURN'S TWELVE CARDS, SHARED BY ITS QUESTIONS; AND TWO CARDS THAT READ THE SAME ARE ONE. Pure; the switch is the caller's (lib/cures.js CC52B_K_CARDS).
//
// MEASURED (CC52-evidence/K-MEASURE.txt; LIVE40 Q5): the places were taken in the order the answer cites, so the first question took what it could -- twelve of twelve on the preview, nine of twelve on made messages -- and the
// second question's sources stood without a card. And four cards of one site bore one title: four links that read as one.
//
// THE RULE. (1) Each question that is still to come keeps its equal share of the twelve, and no more than the sources it still has. What a share leaves is anybody's: a card that found no place waits and goes out after the last
// paragraph (lib/bw2-units.js CC43 K2) in whatever places are left. (2) A link that reads the same as one already shown -- the same site, title and man -- is no card: the next source has its place, and
// the sentence names its man in its own line. A card that opens its own passage is another matter: behind the same name (a volume of the encyclopedia, a scholar's collected fatwas) the reader finds other words, those his sentence
// rests on (CC50 A). It stands as before. A question that has no card yet is given its first, though it read the same as another question's.
import { normalizeArabic } from './route-classify.js';

/** What the reader sees of a link before he presses it: its site, its title, its man. '' for a card that opens a passage of its own, and where nothing can be said. */
export function lookOfCard(tag, row) {
  if (!/^<source\b/u.test(String(tag || '')) || !row || !row.url || !row.title) return '';
  let site = ''; try { site = new URL(String(row.url)).hostname.replace(/^www\./u, ''); } catch { return ''; }
  return site + '|' + normalizeArabic(String(row.title)) + '|' + normalizeArabic(String(row.publisher || ''));
}

/** The question a heading opens. The writer is given each question's short title and writes it whole, cut short or completed (CC52-evidence/K-MEASURE.txt: 14 captures of two questions have a heading for each; in 9 both are the title to the letter), so: the title or the question to
 * the letter; else the question not opened yet that holds at least half of the heading's words, or two the open one has not, and as many as the open one holds. { of(line, open, opened): the question's place, or -1 (a heading inside the open question, or of none) }. */
const fold = (line) => normalizeArabic(String(line || '').replace(/\[\[[^\]]*\]\]/gu, ' ').replace(/^\s*#{1,6}\s+/u, '').replace(/\*\*/gu, '').replace(/[:.\u061f?!\u060c\s]+$/u, ''));
const wordsOf = (line) => new Set(fold(line).split(/\s+/u).map((word) => word.replace(/^(?:\u0648?\u0627\u0644|\u0644\u0644)(?=\p{L}{3})/u, '')).filter((word) => word.length > 2));
export function headsOf(parts) {
  const list = Array.isArray(parts) ? parts : []; const at = new Map(); list.forEach((names, i) => { for (const name of names) { const key = fold(name); if (key && !at.has(key)) at.set(key, i); } });
  const words = list.map((names) => new Set(names.flatMap((name) => [...wordsOf(name)])));
  return { of: (line, open = -1, opened = new Set()) => {
    const text = String(line || '').trim(); if (!text || /\n/u.test(text)) return -1; const exact = at.get(fold(text)); if (exact !== undefined) return exact;
    // CC55 T1: a question written in bold with its answer running on in the same line; and a line that is bold from end to end is a heading as one that opens on "#" is
    const bold = /^\*\*([^*\n]+)\*\*/u.exec(text); if (bold) { const led = at.get(fold(bold[1])); if (led !== undefined) return led; }
    if (!/^#{1,6}\s/u.test(text) && !/^\*\*[^*\n]+\*\*[:\s]*$/u.test(text)) return -1;
    const said = [...wordsOf(text)]; if (!said.length) return -1; const shared = words.map((own) => said.filter((word) => own.has(word)).length); let best = -1;
    for (let i = 0; i < shared.length; i += 1) if (i !== open && !opened.has(i) && (shared[i] * 2 >= said.length || (open >= 0 && said.filter((word) => words[i].has(word) && !words[open].has(word)).length >= 2)) && (open < 0 || shared[i] >= shared[open]) && (best < 0 || shared[i] > shared[best])) best = i;
    return best;
  },
  // a paragraph that answers a question under no heading of its own (CC52-evidence/P-MEASURE.txt, turn 32: "the sides of the octagon: eight"): its first ten words hold every word of the question's title, two at least
  answeredIn: (line, passed) => { const opens = wordsOf(String(line || '').split(/\s+/u).slice(0, 10).join(' ')); return list.findIndex((names, i) => !passed(i) && names.some((name) => { const own = [...wordsOf(name)]; return own.length >= 2 && own.every((word) => opens.has(word)); })); } };
}

/** How many of `places` are kept from question `now`: for each question not yet opened its share, or as many as the sources it still has (`left(j)`), whichever is less. */
export function keptForLater({ places, count, now, opened, left }) {
  const share = Math.floor(places / count); let kept = 0;
  for (let j = 0; j < count; j += 1) if (j !== now && !opened(j)) kept += Math.min(share, left(j));
  return kept;
}
