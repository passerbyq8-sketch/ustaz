// lib/cc57-names.js -- CC57 B (2027-01-01): A TRUE SAYING HELD THOUGH THE ROW CITED IS THE MAN'S OWN. Pure; it reads no switch: the callers do (lib/cures.js CC57_BQ_ASKED, CC57_BL_LABEL, CC57_BA_ADVERB).
//
// MEASURED (CC57-evidence/B-MEASURE.md; the held units of the live preview of 1 January, each run with its real rows, and the 308 saved replies): the units that named the man of their own row fell
// for three causes of FORM, none of them a matter of what the page says:
//   Q  "he was asked: ...?" is cut from its answer at the question mark; the question has no mark of a source, is held, and the answer with the mark falls with it ("dependent on what was held").
//   L  a paragraph opens on a man's label ("Ibn Baz: ..."); its first sentence ends with no mark, the mark closes the next one. The first is held; the rest goes out with nobody's name.
//   A  the man stands before his verb ("Uthman al-Khamis answered briefly that ..."): the review reads what follows the verb as the name -- an adverb, or "bi-wujubiha" -- finds no such man, and holds.
// Each was proved by writing the unit the other way by hand (the comma for the stop, the adverb left out): the same words with the same mark went out.
// THE CURES JUDGE NOTHING NEW. Q and L give the release one unit where it had two, so the sentence with no mark is judged WITH the mark that closes its line, by every check a marked sentence meets.
// A tells the review's own seat of "what was read as a name is none" (CC55 R2) of two more forms, and only where the phrase stands right after the verb of the man who is the sayer of a row the unit cites.

const MARK = /\[\[?\s*\d/u;
/** CC57 BQ: does this sentence -- it ends here on a question mark, with no mark of a source -- put its question after a colon ("he was asked: ...?", "we said: ...?")? Then it is one unit with what follows it on its line. */
export function asksAfterColon(sentence, stops) {
  const said = String(sentence || ''); if (!/[\u061f?]/u.test(String(stops || '')) || MARK.test(said) || /^\s*[#|>*\-\u2022]/u.test(said)) return false;
  const at = Math.max(said.lastIndexOf(':'), said.lastIndexOf('\uff1a')); if (at < 1) return false;
  return said.slice(0, at).trim().split(/\s+/u).length >= 2 && said.slice(at + 1).trim().split(/\s+/u).filter(Boolean).length >= 2;
}
/** CC57 BL: does this sentence -- it ends here on a full stop, with no mark of a source -- open on a label of four words at the most and a colon ("Ibn Baz: ...", "the first saying: ...")? Then it is one unit with the sentence after it on its line. */
export function opensOnLabel(sentence, stops) {
  const said = String(sentence || ''); if (!/^\.+$/u.test(String(stops || '')) || MARK.test(said)) return false;
  const m = /^\s*(?:\*\*)?([^\s:\uff1a*#|>\-\u2022<][^:\uff1a\n]*?)(?:\*\*)?\s*[:\uff1a](?:\*\*)?\s*(\S[\s\S]*)$/u.exec(said); if (!m) return false;
  return m[1].trim().split(/\s+/u).length <= 4 && m[2].trim().split(/\s+/u).length >= 3;
}

const TANWEEN = /^[\u0621-\u064a\u064c-\u0652]+(?:\u064b\u0627|\u0627\u064b)$/u; // one word written with the tanween of the accusative: how a thing was said, never who said it
const BI_ITS = /^\u0628[\u0621-\u064a]{3,}(?:\u0647\u0627|\u0647\u0645\u0627|\u0647\u0645|\u0647\u0646)$/u; // bi- welded to a noun that carries a pronoun ("bi-wujubiha"): what he held, not who held it
/** CC57 BA: is what the review read as a name no man: an adverb, or "that it is ..." said with bi-? (read on the letters as written, as namesNobody is) */
export function notAMan(authority) {
  const words = String(authority || '').trim().split(/\s+/u).filter(Boolean); if (!words.length) return false;
  return (words.length === 1 && TANWEEN.test(words[0])) || BI_ITS.test(words[0].replace(/[\u064b-\u0652\u0640]/gu, ''));
}
/** CC57 BA: does that phrase stand right after one word -- the verb -- that stands right after a man's name? `named(words)`: the caller's test that these words name the sayer of a row the unit cites. */
export function afterHisVerb(input, authority, named) {
  const text = String(input || ''); const phrase = String(authority || '').trim(); const at = phrase ? text.indexOf(phrase) : -1; if (at <= 0) return false;
  const before = text.slice(0, at).trim().split(/\s+/u).filter(Boolean); if (before.length < 2) return false;
  return named(before.slice(Math.max(0, before.length - 5), before.length - 1).join(' ')) === true;
}

// CC57 C3 (2027-01-01): A LABEL THAT NAMES A MAN THE RELEASE DOES NOT KNOW. MEASURED (CC57-evidence/C3-MEASURE.md; the lead's probe r2): "**Ibn Taymiyyah:**" alone over the Committee's page went out -- CC56 K4 reads a label
// against the unit under it only where it names a man of the roster. A name is read here BY ITS FORM: the particles an Arabic name is built with that lib/bw2-units.js already reads as "names somebody" (ibn, bin, abu/abi/aba)
// and the word after (with the next one behind "abd"; with the word before "bin"). And only where the label is the name and little more: at most seven words, at most two before the first name, at most two behind the last.
// A name of one word with no particle ("al-Nawawi"), a name behind a title alone ("the imam Ahmad": "the imam" is also the one who leads the prayer) and a name inside a longer heading have no form that tells them, and are not read.
const NAME_PARTICLES = new Set(['\u0627\u0628\u0646', '\u0628\u0646', '\u0627\u0628\u0648', '\u0627\u0628\u064a', '\u0627\u0628\u0627']); // (folded: the hamza of abu/abi/aba is read as a bare alif)
const foldName = (word) => String(word || '').replace(/[\u064b-\u0652\u0670\u0640]/gu, '').replace(/[\u0623\u0625\u0622\u0671]/gu, '\u0627');
/** CC57 C3: the men a label line names by the form of a name (each as its particle, folded, and its word); [] where it is no label of names. `line`: the label as written (its marks of heading or of bold and its closing colon are read off here). */
export function labelNames(line) {
  const words = String(line || '').trim().replace(/^#{1,6}\s+/u, '').replace(/\*\*/gu, '').replace(/[:\uff1a]\s*$/u, '').replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ').split(/\s+/u).filter(Boolean);
  if (words.length < 2 || words.length > 7) return [];
  const names = []; let first = -1; let last = -1;
  for (let i = 0; i < words.length - 1; i += 1) {
    const particle = foldName(words[i]).replace(/^[\u0648\u0641](?=\u0627\u0628)/u, ''); if (!NAME_PARTICLES.has(particle)) continue; // ("wa-ibn ...": a second man)
    const son = particle === '\u0628\u0646'; if (son && i === 0) continue;
    let at = i + 1; while (at < words.length - 1 && NAME_PARTICLES.has(foldName(words[at]))) at += 1; // ("ibn abi Umar": a particle behind a particle is of the same name)
    const abd = foldName(words[at]) === '\u0639\u0628\u062f' && at + 1 < words.length; const end = at + (abd ? 1 : 0);
    names.push((son ? words[i - 1] + ' ' : '') + particle + ' ' + words.slice(i + 1, end + 1).join(' ')); if (first < 0) first = son ? i - 1 : i; last = end; i = end;
  }
  return names.length && first <= 2 && words.length - 1 - last <= 2 ? names : [];
}
