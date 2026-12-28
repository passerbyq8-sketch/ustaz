// lib/encyclopedia-own.js
// CC50 A (2026-12-28): UNDER A ROW OF THE ENCYCLOPEDIA STAND PASSAGES OF ITS OWN ARTICLE ALONE.
// MEASURED (CC50-evidence/A-MEASURE.txt): the position search of ITEM Z2 asks the encyclopedia's book for the question's words and put what came under the row, whatever article it was
// of: 187 of 435 rows held a passage of another article, and 112 of 394 citations a reader was sent stood on one -- 104 of them under a card with another volume's number.
// Three questions are answered here, from the articles' own text (lib/data/fiqh-articles.bin) and from nothing else: is this passage of that article; which article is this passage of; what
// does an article hold, cut at its own marks. No list of words, no article is known by name, and nothing is written: every letter that is given back is the encyclopedia's.
import { articleByNumber, articleSizes, cutArticle } from './encyclopedia-sections.js';

/** A passage is an article's own where one in five of its runs of five words stand in it. MEASURED on the 480 passages of the bench: none stands between one in five and one in two. */
export const OWN_RUN_WORDS = 5;
export const OWN_SHARE = 0.2;
/** The article a passage is FOUND in holds half of its runs or more (31,614 of the library's 33,063 passages of the encyclopedia have one). */
export const FOUND_SHARE = 0.5;
/** The entry number each volume opens on: the articles stand in the order of the volumes (guards/speed-bw2-guard.cjs reads the same from the sections file's own header). */
export const VOLUME_OPENS = Object.freeze([1, 80, 163, 265, 342, 440, 542, 624, 712, 752, 847, 934, 991, 1049, 1110, 1176, 1211, 1260, 1306, 1360, 1428, 1477, 1533, 1578, 1652, 1733, 1803, 1873, 1928, 1992, 2092, 2177,
  2285, 2319, 2396, 2466, 2600, 2689, 2785, 2869, 2929, 2961, 3010, 3029, 3040]);
export const LAST_ENTRY = 3070;
/** About the pages of a volume (where the search for a passage's article begins, and nothing else). */
export const PAGES = 370;

// the words alone: no vowel marks, no digits (the two copies number their notes apart), the forms of the alef, the ya and the ta marbuta as one
const FORMS = Object.freeze({ '\u0623': '\u0627', '\u0625': '\u0627', '\u0622': '\u0627', '\u0671': '\u0627', '\u0629': '\u0647', '\u0649': '\u064a' });
const bare = (text) => String(text || '').replace(/[\u064b-\u0652\u0670\u0640]+/gu, '').replace(/[\u0623\u0625\u0622\u0671\u0629\u0649]/gu, (letter) => FORMS[letter]).replace(/[^\p{L}]+/gu, ' ').trim();
const runsOf = (text) => { const words = bare(text).split(' ').filter(Boolean); const out = []; for (let i = 0; i + OWN_RUN_WORDS <= words.length; i += 1) out.push(' ' + words.slice(i, i + OWN_RUN_WORDS).join(' ') + ' '); return out; };
const shareIn = (runs, article) => (runs.length ? runs.filter((run) => article.includes(run)).length / runs.length : 0);
const numberOf = (id) => (/^F\d{5}$/u.test(String(id || '')) ? Number(String(id).slice(1)) : -1);

/** The passages of a list that stand in the article of record `id`; a list as long: true where it does. */
export function ofArticle(id, texts) {
  const list = Array.isArray(texts) ? texts : [];
  const article = ' ' + bare(articleByNumber(numberOf(id))) + ' ';
  return list.map((text) => shareIn(runsOf(text), article) >= OWN_SHARE);
}

/** Does one text hold most of another? (a section of an article beside a passage of it already chosen) */
export const holdsMostOf = (text, other) => shareIn(runsOf(other), ' ' + bare(text) + ' ') >= FOUND_SHARE;

/**
 * The article a passage of volume `volume` stands in: { id, term, part }; null where none of that volume holds half of it. The volume's articles are read from the one its page falls in
 * outward (`page`, of about PAGES a volume; the articles' sizes say how far into the volume each stands): the order alone, so a page that is wrong costs time and no truth.
 */
export function articleOf(text, volume, page = 0) {
  const part = Number(volume);
  const runs = runsOf(text);
  if (!Number.isInteger(part) || part < 1 || part > VOLUME_OPENS.length || !runs.length) return null;
  const first = VOLUME_OPENS[part - 1]; const last = part < VOLUME_OPENS.length ? VOLUME_OPENS[part] - 1 : LAST_ENTRY;
  const sizes = articleSizes(first, last); const all = sizes.reduce((sum, size) => sum + size, 0);
  const at = all * Math.min(1, Math.max(0, Number(page) || 0) / PAGES);
  let before = 0;
  const order = sizes.map((size, i) => { const from = before; before += size; return { n: first + i, size, far: at < from ? from - at : Math.max(0, at - before) }; }).filter((one) => one.size > 0).sort((a, b) => a.far - b.far || a.n - b.n);
  for (const { n } of order) {
    const whole = articleByNumber(n);
    if (!whole || shareIn(runs, ' ' + bare(whole) + ' ') < FOUND_SHARE) continue;
    const term = whole.split('\n')[0].trim();
    return term ? { id: 'F' + String(n).padStart(5, '0'), term, part } : null;
  }
  return null;
}

/** The sections of the article of record `id`, in its order, each in the article's own letters. */
export function sectionsOf(id) {
  const whole = articleByNumber(numberOf(id));
  return whole ? cutArticle(whole).map((unit) => whole.slice(unit.start, unit.end)) : [];
}
