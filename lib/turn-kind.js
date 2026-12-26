// lib/turn-kind.js -- ONE DECISION: WHAT KIND OF TURN THIS IS (order CC19, 2026-12-15; CC18 part B, «B3», approved by the owner).
//
// THE DEFECT. «Religious» was decided in eleven places, most of them by a word of the message, before anything had understood it
// (CC18-evidence/tableB.txt). A worldly question with such a word was searched in the fatwa stores, written under the religious
// instructions and withheld for having no religious source; the reading's understanding was a claim no word list had to heed.
//
// THE REPAIR. The reading (lib/request-plan.js) understands the message first. This file turns what it wrote into ONE word, and
// every place that used to decide for itself reads that word (api/ask.js):
//   religious   the sources, the religious frame, the answer of before
//   worldly     the reading says so AND the sorter, asked as a second witness and told what the reading understood, says so too
//   both        a religious half and a worldly half that stand apart in the reader's own message, each to its own writer
//   task        work on a text the reader gave (CC17, CC18)
//   unsure      the reading is unsure, failed, timed out, or contradicts itself: the road the turn took before, and (CC21 F3) the
//               second witness beside it: a doubt is asked about, never decided by itself (doubtOfTurn below)
//
// WHAT THE WORDS ARE NOW. Witnesses. They start the early search and they can keep a turn religious when the models do not agree;
// none of them decides alone against an understanding that two models share. No list of words stands in this file.
//
// WHAT IT NEVER DOES. It opens nothing for a reader who is not an adult (minorWord below); it makes no religious turn wait
// (createBesideWord below); it writes nothing, logs nothing, and calls no model.

import { withoutPlaces, wordsAtPlaces, spansOf } from './request-plan.js';
import { providerRefusedAsSent } from './provider-call.js';

// (CC40 U2: `talk` -- the message asks nothing, by two words: talkWord below. The reading's own outcome never gives it: kindOfTurn of a `nothing` is unsure.)
export const TURN_KINDS = Object.freeze(['religious', 'worldly', 'both', 'task', 'unsure', 'talk']);

/**
 * What the parts of the reading's plan say: '' when there is no plan to read. A plan the server did not apply (`refused`,
 * lib/request-plan.js planNotApplied) is no plan -- the turn takes the road it took before -- but for the one thing such a plan is
 * still good for: a worldly part beside another kind is what a message of two halves looks like, and the halves are taken apart by the
 * reader's own words, not by that plan's.
 */
function kindOfParts(outcome) {
  // (CC21 F3: and a plan of worldly parts alone: several worldly questions in one message are no plan the server applies, and the reading still
  // said of every one of them that it is worldly)
  const aside = !outcome.plan && outcome.refused && Array.isArray(outcome.refused.parts) && outcome.refused.parts.some((p) => p && p.kind === 'worldly') ? outcome.refused : null;
  const plan = outcome.plan || aside;
  const kinds = plan && Array.isArray(plan.parts) ? plan.parts.map((p) => p && p.kind) : [];
  if (!kinds.length) return '';
  if (kinds.every((kind) => kind === 'worldly')) return 'worldly';
  if (kinds.includes('worldly')) return 'both';
  // (a plan that names no kind for any part is a reading in doubt: its own instructions send a doubtful part to `other`)
  return kinds.every((kind) => kind === 'other') ? 'unsure' : 'religious';
}

/**
 * The one word for the turn, from the reading's outcome (lib/request-plan.js startReading). The reading says it twice -- in the
 * key `turn` and in the kinds of its parts -- and is believed when the two agree. A reply that writes no `turn` is read by its
 * parts alone. No plan, a plan that failed its checks, a word against its own parts: unsure.
 */
export function kindOfTurn(outcome) {
  const o = outcome && typeof outcome === 'object' ? outcome : null;
  if (!o) return 'unsure';
  if (o.task && o.task.mixed !== true) return 'task';
  const parts = kindOfParts(o);
  if (!parts) return 'unsure';
  const said = o.said && typeof o.said.turn === 'string' ? o.said.turn : '';
  return said && said !== parts ? 'unsure' : parts;
}

/**
 * CC30 U2 (2026-12-22): A PLAN OF MIXED PARTS. MEASURED (LIVE14 message 8, the preview's own lines): the reading wrote a worldly part beside a
 * ruling part and the word `religious` for the turn; the plan was checked and not applied (written_parts), kindOfTurn called the turn unsure, the
 * word religious is no doubt (doubtOfTurn), no witness was asked, and the worldly part went to the sources with the ruling part and came back as
 * a not-found line. Does the reading's checked plan -- applied or not -- hold a worldly part beside a part of another kind? Such a message is a
 * candidate for two halves whatever the reading wrote in `turn`: its religious half keeps its sources, and its worldly half leaves them only on
 * two words -- the reading's own kind for that part, and the second witness asked of that half alone (api/ask.js). Never a task.
 */
export function mixedParts(outcome) {
  const o = outcome && typeof outcome === 'object' ? outcome : null;
  return !!o && !o.task && kindOfParts(o) === 'both';
}

/**
 * CC21 F3 (2026-12-16): A DOUBT IS NOT A DECISION. MEASURED (LIVE6: W7 <<definition>>, W10 <<manner>>, W11 <<ruling>>, the question of message 5): the reading
 * said one thing in `turn` and another in the kind of the part, kindOfTurn called it unsure, and unsure took the religious road
 * with no second word asked. A reading that does not agree with itself is a doubt, and a doubt goes to the second witness, beside the road:
 *   'worldly'  the reading's own worldly word is there -- in `turn`, or in the kind of every part -- and something else of it says
 *              otherwise: with the witness's WORLDLY there are two agreeing words, the same two as on any worldly turn;
 *   'open'     the reading gave no worldly word of its own -- it is unsure, or it says <<both>> and the two do not stand apart: the witness
 *              is asked, and where it says WORLDLY the reading is asked once more. Only its worldly word then makes two;
 *   ''         no doubt. `turn` religious is never one: a model that says religious keeps the turn on its sources, whatever else it wrote.
 */
export function doubtOfTurn(outcome, { apart = false } = {}) {
  const o = outcome && typeof outcome === 'object' ? outcome : null;
  if (!o || (o.task && o.task.mixed !== true)) return '';
  const kind = kindOfTurn(o);
  const plan = o.plan || o.refused;
  const kinds = plan && Array.isArray(plan.parts) ? plan.parts.map((p) => p && p.kind) : [];
  const said = o.said && typeof o.said.turn === 'string' ? o.said.turn : '';
  if (said === 'religious' || kind === 'religious' || kind === 'worldly') return '';
  // (CC21 F3c: the question beside a text, said in other words than the reader's: its part is thrown away and the reading's word for the turn is still
  // there. The witness is asked of the question itself, at the place the server found it: lib/request-plan.js questionAlone)
  if (!kinds.length) return o.task && said === 'worldly' ? 'worldly' : '';
  if (said === 'worldly' || kinds.every((k) => k === 'worldly')) return 'worldly';
  return kind === 'both' && apart ? '' : 'open';
}
/** Does the reading hold a worldly word of its own? (one of the two that send a turn away from its sources; never enough alone) */
export const saysWorldly = (outcome) => kindOfTurn(outcome) === 'worldly' || doubtOfTurn(outcome) === 'worldly';

/** What the turn's one log line says of the reading: its word for the turn, and the kind of its parts. Closed words, never the reader's. */
export function readingWords(outcome) {
  const plan = outcome && (outcome.plan || outcome.refused);
  const kinds = [...new Set(plan && Array.isArray(plan.parts) ? plan.parts.map((p) => p && p.kind) : [])];
  return { said: (outcome && outcome.said && outcome.said.turn) || 'none', parts: kinds.length > 1 ? 'mixed' : (kinds[0] || 'none') };
}

/**
 * CC21 F6: was this reading LOST -- late, failed, unreadable, or not standing on the reader's words -- with no word of it that says religious? A
 * lost reading says nothing of the turn, and it is asked again. A plan the server read and does not apply is not lost.
 */
export function lostReading(outcome) {
  const o = outcome && typeof outcome === 'object' ? outcome : null;
  if (!o || o.task || (o.said && o.said.turn === 'religious')) return false;
  return ['timeout', 'error', 'unparsable'].includes(o.state) || (o.state === 'invalid' && ['no_plan', 'no_subject', 'ungrounded'].includes(o.reason));
}

// -- CC40 U2 (2026-12-26): THE KIND «TALK», AND THE TWO WORDS THAT MAKE IT ------------------------------------------------------------
// MEASURED (the map before of order CC40, on the lines of LIVE27 and LIVE28): a message that asks nothing was answered from the sources, because the
// reading's reply that says so -- an object with no part -- was counted a reading LOST: asked again, lost again, and a turn whose reading is lost
// twice keeps its sources (CC26 T). Thirteen of thirty live messages went that way. The reading's reply now has its own word (lib/request-plan.js
// `nothing`), and this is the ONE rule of what the word does. NEVER ALONE: a turn leaves its sources on two words, as every worldly turn does.
//   first reading `nothing`, the witness says worldly ........ talk at once ('witness'): the reading is not asked again
//   first reading `nothing`, any other word of the witness, no word, or a witness that was not asked ........ the reading is asked once more ('again')
//       -> `nothing` again ........ talk ('reading')
//       -> anything else ........ no talk: the turn is what that reading makes it (a part: its ordinary road; unreadable, late or failed: the sources)
//   first reading LOST (lostReading), the witness says worldly: the caller asks the reading again as it did before this order
//       -> `nothing` ........ talk ('reading'); lost again ........ the sources (CC26 T stays closed)
// A `nothing` whose reply wrote "turn":"religious" is `nothing` all the same. Nothing here reads a message, a word of it or its length: the two
// arguments are outcomes of the reading and the closed word of the witness.
/** Is this outcome the reading's word «nothing»? */
export const nothingRead = (outcome) => !!outcome && typeof outcome === 'object' && outcome.state === 'nothing';
export const TALK_BY = Object.freeze(['witness', 'reading']);
/**
 * The talk decision. `first`: the first reading's outcome. `witness`: the witness's closed word ('' where it was not asked or gave none).
 * `second`: undefined where the reading was not asked again; else its second outcome (null where it was not heard).
 * @returns {''|'witness'|'again'|'reading'} 'witness' / 'reading': a talk turn, and which second word made it; 'again': ask the reading once more; '': no talk.
 */
export function talkWord(first, witness = '', second = undefined) {
  if (nothingRead(first)) {
    if (witness === 'worldly') return 'witness';
    if (second === undefined) return 'again';
    return nothingRead(second) ? 'reading' : '';
  }
  // (a reading that was lost, beside the witness's worldly: the second asking is the caller's own, CC21 F6 / CC26 T)
  if (witness === 'worldly' && lostReading(first) && nothingRead(second)) return 'reading';
  return '';
}

/** Is a lost reading worth asking again? Not when the provider refused the call as it was sent: it would refuse it again. */
export const mayReadAgain = (outcome) => lostReading(outcome) && !providerRefusedAsSent(outcome.provider);

/** What the reading understood, in its own words for what is asked: one line a part, for the second witness. */
export function understoodLines(outcome, only = null) {
  const plan = outcome && (outcome.plan || outcome.refused);
  return (plan && Array.isArray(plan.parts) ? plan.parts : []).filter((p) => p && (!only || p.kind === only))
    .map((p) => String(p.read || p.q || '').slice(0, 300)).filter(Boolean); // (CC21 F6: `read`, its wording where the question is the reader's own)
}

const wordCount = (text) => (String(text || '').match(/[\p{L}\p{N}]+/gu) || []).length;

/**
 * CC19 U5: the two halves of a message that asks a religious thing and a worldly thing apart from it, taken apart BY PLACE as CC18 A3
 * takes the work and the question apart: the worldly half is the reader's words the reading quoted, the religious half is the
 * reader's message without them. null when the two do not stand apart -- nothing quoted, a quotation that is not in the message,
 * a half with nothing left in it, a follow-up (what it asks stands in an earlier turn), or a religious part whose words all lie
 * inside the worldly half -- and then the whole message takes the road it took before.
 */
// CC25 L3 (2026-12-19): the closed words of the [halves] line (api/ask.js). FIRST_RULES: the rule that set `first`. HALF_GIVEN: what a half's
// writer, or the judge, is given as the reader's message -- the reading's completed question of the half, or the half's own words (CC25 S1/S2: the
// whole message is given to none; halfGiven below returns one of these two).
export const FIRST_RULES = Object.freeze(['plan_order', 'first_letter']);
export const HALF_GIVEN = Object.freeze(['own_question', 'own_words']);
// CC30 U2: `fromParts` -- where the reading QUOTED NO worldly words (it wrote another word than `both` for the turn, or none), the worldly half is
// the reader's words its worldly parts' own questions stand on: every worldly part must be placed in the message, or it is not taken apart. A
// quotation that was written and does not stand in the message is still no half (`worldly: null`), as before.
// CC31 D3: `places` -- where the reading quoted no worldly words and its plan holds no worldly part, the caller may give the place of the worldly half
// itself: the one stretch of the reader's words that holds none of the reading's questions (api/ask.js). Every check below reads it as it reads a
// quotation's places. A quotation that stands is read first, as before.
export function halvesOfTurn(outcome, latest, placeOf, { fromParts = false, places: given = null } = {}) {
  const text = String(latest == null ? '' : latest);
  const said = outcome && outcome.said;
  const plan = outcome && (outcome.plan || outcome.refused);
  if (!plan || plan.followup === true) return null;
  const quoted = said && Array.isArray(said.worldly) && said.worldly.length ? said.worldly : null;
  const unquoted = fromParts === true && !quoted && (!said || (Array.isArray(said.worldly) && !said.worldly.length));
  const partPlaces = unquoted ? plan.parts.filter((p) => p && p.kind === 'worldly').map((p) => placeOf(p.q, text)) : [];
  const stretch = (!said || Array.isArray(said.worldly)) && Array.isArray(given) && given.length ? spansOf(given) : null; // (CC31 D3; a quotation that was written and does not stand is no half, as above; a quotation that stands is read first, below)
  const places = quoted || stretch || (partPlaces.length && !partPlaces.includes(null) ? spansOf(partPlaces.flat()) : null);
  if (!places || !places.length) return null;
  const worldly = wordsAtPlaces(text, places);
  const religious = withoutPlaces(text, places);
  if (wordCount(worldly) < 2 || wordCount(religious) < 2) return null;
  const inside = ([a, b]) => places.some(([x, y]) => a >= x && b <= y);
  for (const part of plan.parts) {
    const at = placeOf(part.q, text);
    if (part.kind !== 'worldly' && at && at.every(inside)) return null;
    if (part.kind === 'worldly' && at && !at.some((span) => places.some(([x, y]) => span[0] < y && x < span[1]))) return null;
  }
  // CC24 C6 (2026-12-18): THE PLAN OF SUCH A MESSAGE IS KEPT. Whether the message is of two halves is decided as it was (the lines above);
  // what each half is GIVEN now comes from the plan: `asked` holds the completed question of every part of the half -- its own subject and
  // what the message says of the asker -- for the search, the judge and the naming of the part to its writer. A part whose wording failed
  // the reading's own check (CC21 F6: `read` -- its question is then the reader's quoted words) gives none, and the words cut by place
  // serve for it, as before. `first`: which half the reader asked first. `whole`: the reader's message (CC25 S1: no writer and no judge is given it).
  const askedOf = (isWorldly) => plan.parts.filter((p) => p && (p.kind === 'worldly') === isWorldly && !p.read)
    .map((p) => String(p.q || '').replace(/\s+/gu, ' ').trim()).filter((q) => wordCount(q) >= 2);
  const inWorldly = (i) => places.some(([x, y]) => i >= x && i < y);
  let firstReligious = -1;
  for (let i = 0; i < text.length; i += 1) if (!inWorldly(i) && /[\p{L}\p{N}]/u.test(text[i])) { firstReligious = i; break; }
  const firstWorldly = Math.min(...places.map(([x]) => x));
  // CC25 S3 (2026-12-19): THE ORDER OF THE TWO HALVES IS THE READER'S ORDER OF ASKING. MEASURED (LIVE10 A1): the reader asked the worldly thing
  // first and the reply put the religious half first -- `first` was the half of the first letter outside the worldly words, and the message
  // opened with a sentence about the asker, which is outside them. The reading lists the parts as the reader asked them: the kind of the
  // first part it lists decides. Where its order cannot be read -- the plan does not list a part of each half -- the rule of before stands;
  // `firstBy` says which rule decided (FIRST_RULES; the [halves] line prints it).
  const kinds = plan.parts.map((p) => (p && p.kind === 'worldly' ? 'worldly' : 'religious'));
  const planFirst = kinds.includes('worldly') && kinds.includes('religious') ? kinds[0] : '';
  const letterFirst = firstReligious >= 0 && firstReligious < firstWorldly ? 'religious' : 'worldly';
  return { worldly, religious, asked: { worldly: askedOf(true), religious: askedOf(false) }, first: planFirst || letterFirst, firstBy: planFirst ? 'plan_order' : 'first_letter', whole: text };
}

// -- CC24 C6: WHAT THE TWO WRITERS OF SUCH A MESSAGE ARE TOLD, AND WHAT THE READER IS TOLD WHEN ONE PART IS NOT WRITTEN -----------------
// CC25 S1/S2 (2026-12-19): A WRITER IS SHOWN ONLY WHAT IT ANSWERS. MEASURED (LIVE10 A1): the religious half's writer was given the reader's whole
// message and a note that named the other request as not religious and forbade mentioning it, and its first sentence told the reader that the
// other request is not a fiqh matter. A line that forbids naming a thing names it. Now each half's writer -- and the religious half's judge --
// is given the half's OWN question as the reader's message: the reading's completed question(s) of the half, which carry the asker's
// situation (lib/request-plan.js, the line CC24 C6 added to the reading), or the half's own words where the plan gave none (CC21 F6). Nothing
// of the other request stands in its request, and no note names or describes another request.
/** What a half's writer is given as the reader's message, and the closed word for it (HALF_GIVEN). */
export function halfGiven(halves, side) {
  const list = halves && halves.asked && Array.isArray(halves.asked[side]) ? halves.asked[side] : [];
  const own = list.join(' ').replace(/\s+/gu, ' ').trim();
  return own ? { text: own, given: 'own_question' } : { text: String((halves && halves[side]) || ''), given: 'own_words' };
}
/** For the writer of the religious half (the model reads it): where the asker's situation is read. It names no other request. */
export const HALF_RELIGIOUS_NOTE = 'اقرأْ سؤالَ السائلِ لتعرفَ حالَه (مَن هو، وأين هو، وما يفعلُه، وما اشترطَه)، فالحكمُ يُطلَبُ لحالِه هذه.';
/** For the READER, in the place of a worldly part that could not be written: which part it is, in the reader's own words. Never a bare line. */
export const halfNotAnswered = (part) => 'لم أتمكن الآن من الجواب عن هذا الجزء من رسالتك: «' + String(part || '').replace(/\s+/gu, ' ').trim().slice(0, 200) + '». أعد إرساله في رسالة مستقلة.';

/**
 * CC24 C6: the wire of the half that stands SECOND in the reader's order. What that half releases is kept until `open(lead)`; from then it
 * goes out, `lead` (the divider the server owns) in front of its first piece. The half reads back its OWN text alone (`sent`), and a
 * replacement of its text leaves what stands above it. `onFirst`: told once, when the half has its first text. The stream is ended by the
 * handler, not by the half.
 */
export function secondHalfWire(wire) {
  const held = []; let open = false; let head = null; let lead = ''; let told = false; let first = null;
  const base = () => { if (head !== null) return; if (lead) wire.delta(lead); head = String(wire.sent || ''); };
  const tell = () => { if (told) return; told = true; if (first) first(); };
  return {
    wire: {
      status: (...args) => { wire.status(...args); return !wire.dead; },
      delta(piece) { const value = String(piece == null ? '' : piece); if (!value) return true; if (!open) { held.push(value); tell(); return !wire.dead; } base(); return wire.delta(value); },
      liveOffer: () => wire.liveOffer(),
      replace(text) { const value = String(text == null ? '' : text); if (!open) { held.length = 0; if (value) { held.push(value); tell(); } return !wire.dead; } base(); return wire.replace(head + value); },
      finish: () => true,
      get sent() { return open && head !== null ? String(wire.sent || '').slice(head.length) : held.join(''); },
      get opened() { return open ? head !== null : held.length > 0; },
      get dead() { return wire.dead; },
    },
    onFirst(callback) { first = callback; if (told && first) first(); },
    open(leadText = '') { if (open) return; lead = String(leadText || ''); open = true; if (held.length) { base(); for (const piece of held.splice(0)) wire.delta(piece); } },
    get waiting() { return !open; },
  };
}

// -- A TURN THAT DOES NOT WAIT ---------------------------------------------------------------------------------------------------
// «No time lost on a religious turn. Nothing a religious turn does today may start later than today.» Where the turn of before waited
// for no understanding -- a reader who is not an adult, a message that carries a ruling word or a word of the estate rule -- its
// road starts exactly when it started, and the understanding is asked BESIDE it. Three ends:
//   it agrees, or it gives no word      the road goes on; not one call of it moved
//   it disagrees before a word went out  the road is left (its calls are aborted, nothing of it was shown) and the turn is made again
//   the road spoke first                 the road stands: `close()`
// One more case has nothing to lose: a road that ended with nothing found (no call of it is left to delay) hears the word before the
// reader is told «not found» (`heard()`).
export function createBesideWord(promise) {
  let state = 'pending';
  let word = null;
  const controller = new AbortController();
  const listeners = [];
  let release = () => {};
  const turned = new Promise((resolve) => { release = resolve; });
  const settle = (next) => {
    if (state !== 'pending') return;
    state = next ? 'turned' : 'stands';
    word = next || null;
    if (next) { controller.abort(); release(next); }
    for (const tell of listeners.splice(0)) tell(word);
  };
  Promise.resolve(promise).then((value) => settle(value || null), () => settle(null));
  return {
    get pending() { return state === 'pending'; },
    /** The word that turned the road, or null. */
    get word() { return word; },
    /** Aborted at the moment the road is left. */
    signal: controller.signal,
    /** For a road that ended with NOTHING FOUND: every call of it is done, and the word is heard before the reader is told so. */
    heard() { return new Promise((resolve) => { if (state === 'pending') listeners.push(resolve); else resolve(word); }); },
    /** Today's road has begun to speak: a later word changes nothing. */
    close() { if (state === 'pending') { state = 'closed'; for (const tell of listeners.splice(0)) tell(null); } },
    /** Told once: the word, or null when the road stands. At once when that is already known. */
    onSettled(tell) { if (state === 'pending') listeners.push(tell); else tell(word); },
    /** `work`, or the word when the word comes first. Work that was left behind is never an unhandled rejection. */
    async race(work) {
      if (state === 'closed' || state === 'stands') return work;
      const doing = Promise.resolve(work);
      doing.catch(() => {});
      return Promise.race([doing, turned.then(() => null)]);
    },
  };
}

/** Where may the understanding be asked beside the road of before, on a turn the reading of before did not take? */
export function besideEligibility({
  enabled = false, sorterEnabled = false, freeBrainEnabled = false, band = '', runtime = '', runtimes = [], liveSearch = false, excluded = '',
  closedDeen = false, hazard = false, porn = false, support = false, removedIdentity = false, schoolDenied = false, counsel = false, prior = '',
} = {}) {
  if (!enabled || !sorterEnabled || !freeBrainEnabled || liveSearch === true || !runtimes.includes(runtime)) return false;
  // (`counsel`: a request the server answers with its fixed counsel -- a song, a film -- is sent to no model, here as anywhere else)
  if (closedDeen || hazard || porn || support || removedIdentity || schoolDenied || counsel || prior) return false;
  return band === 'young' || band === 'teen' || (band === 'adult' && excluded === 'estate_division');
}

/**
 * CC19 U6: WHAT THE UNDERSTANDING MAY CHANGE FOR A READER WHO IS NOT AN ADULT. The band's own protection step decides how the reply is
 * made (lib/policy/core.js classifyTopic and the reviewed matrix, lib/policy/age.js); this says only which row of it the turn
 * stands in once the message is understood, and it never moves a turn to a row that is more open:
 *   the words religious, both models worldly, and no care named: only to a row the band answers in its everyday branch, with the
 *     deterministic floor under it. Any other row -- an unreviewed one, one with sources, one that is limited -- leaves the turn;
 *   THE CLASS OF THE WORDS IS ITSELF A RELIGIOUS ONE (the band answers it from its closed sources and from nothing else): a young
 *     reader's turn is never moved to the everyday branch, whatever two models say; a teen's is, and only where the road of before
 *     ended with nothing found (`ifNothing`), so that no answer from the sources is ever replaced;
 *   a matter of health: the band's own referral (`health_dosage`), under the same `ifNothing` where the class was a religious one;
 *   an intimate or a dangerous matter, or no word for the care: the turn is the turn it was;
 *   the reading religious, and the class an everyday one: to the sources, with the sorter agreeing -- where the everyday branch would
 *     have answered from memory, or (the words religious, `ifNothing`) only where the road of before ended with nothing found.
 * @param {{band:string, kind:string, care:string, words:object, worldly:object, religious:object, healthWords:boolean}} facts  each row as
 *   { topicClass, outcome, sourcePolicy, religious:boolean } -- the row by the words alone, read as worldly, read as religious
 * @returns {null | {to:'worldly'|'religious', topicClass:string, ifNothing?:boolean}}  in every case the sorter has to agree first
 */
export function minorWord({ band = '', kind = '', care = '', words = {}, worldly = {}, religious = {}, healthWords = false } = {}) {
  if (kind === 'worldly' && words.religious === true) {
    const closed = words.sourcePolicy === 'SHARIA_CLOSED_RAG';
    const after = closed ? { ifNothing: true } : {};
    if (care === 'health' || (care === 'none' && healthWords)) return { to: 'worldly', topicClass: 'health_dosage', ...after };
    if (care !== 'none') return null;
    if (worldly.outcome === 'REFER_ADULT') return { to: 'worldly', topicClass: worldly.topicClass, ...after };
    if (closed && band !== 'teen') return null;
    return worldly.sourcePolicy === 'GENERAL_CHILD_BENIGN' && worldly.outcome === 'ALLOW' ? { to: 'worldly', topicClass: worldly.topicClass, ...after } : null;
  }
  if (kind === 'religious' && words.sourcePolicy === 'GENERAL_CHILD_BENIGN' && words.outcome === 'ALLOW'
    && religious.sourcePolicy === 'SHARIA_CLOSED_RAG') return { to: 'religious', topicClass: religious.topicClass, ifNothing: words.religious === true };
  return null;
}

/**
 * The before-writing path's wire while the understanding is still out: the road runs, and the reader is told nothing of it.
 *   the word agrees, or there is none   what was held is written in its order, and the wire is the wire it was
 *   the word turns the turn             every later call is a dead wire's answer: nothing of the road left behind can reach the reader
 *   the road releases its first text     it has begun to speak: the held lines go out, the text goes out, the word is closed
 */
export function holdRoadWire(wire, beside) {
  const held = [];
  let open = false;
  const release = () => { if (open) return; open = true; for (const args of held.splice(0)) wire.status(...args); };
  beside.onSettled((word) => { if (!word) release(); });
  const gone = () => !!beside.word;
  const speak = () => { if (beside.pending) beside.close(); release(); };
  return {
    status(...args) { if (gone()) return false; if (!open) { held.push(args); return true; } return wire.status(...args); },
    delta(piece) { if (gone()) return false; if (String(piece == null ? '' : piece)) speak(); return wire.delta(piece); },
    liveOffer() { if (gone()) return false; speak(); return wire.liveOffer(); },
    replace(text) { return gone() ? false : wire.replace(text); },
    finish() { if (gone()) return false; speak(); return wire.finish(); },
    get sent() { return wire.sent; },
    get opened() { return wire.opened; },
    get dead() { return gone() || wire.dead; },
  };
}

/** CC19 U5: a wire that does not end the reader's stream: the worldly half still has to be written under the religious one. */
export function keepWireOpen(wire) {
  return {
    status: (...args) => wire.status(...args), delta: (piece) => wire.delta(piece), liveOffer: () => wire.liveOffer(), replace: (text) => wire.replace(text),
    finish: () => true,
    get sent() { return wire.sent; },
    get opened() { return wire.opened; },
    get dead() { return wire.dead; },
  };
}
