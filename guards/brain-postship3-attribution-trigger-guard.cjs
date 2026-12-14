'use strict';
const path = require('path');
const REPO = path.join(__dirname, '..');
const esm = (rel) => import('file://' + path.join(REPO, rel).replace(/\\/g, '/'));
let failures = 0;
let checks = 0;
function ok(name, cond) {
  checks += 1;
  if (cond) { console.log('  PASS  ' + name); return true; }
  failures += 1;
  console.log('  FAIL  ' + name);
  return false;
}
const A = (hex) => String.fromCodePoint(...hex.trim().split(/\s+/).map((x) => parseInt(x, 16)));
const occurrences = (text, needle) => needle ? String(text).split(needle).length - 1 : 0;
const framesOf = (target) => target.writes.join('').split('\n\n')
  .filter((frame) => frame.startsWith('data: '))
  .map((frame) => JSON.parse(frame.slice(6)));
const textOf = (target) => framesOf(target).filter((frame) => frame.type === 'content_block_delta')
  .map((frame) => String(frame.delta && frame.delta.text || '')).join('');
function makeTarget() {
  return {
    writes: [], ended: 0, headers: {},
    write(value) { this.writes.push(String(value)); return true; },
    end(callback) { this.ended += 1; if (typeof callback === 'function') callback(); return this; },
    setHeader(key, value) { this.headers[String(key).toLowerCase()] = value; return this; },
    status(code) { this.statusCode = code; return this; },
    on() { return this; }, once() { return this; }, removeListener() { return this; },
  };
}
const questions = [
  ['witness', A('645 627 20 645 648 642 641 20 627 644 634 64a 62e 20 639 645 631 20 628 646 20 639 628 62f 20 627 644 643 627 641 64a 20 645 646 20 627 644 63a 64a 628 629 61f')],
  ['sibling_1', A('645 627 20 631 623 64a 20 639 645 631 20 639 628 62f 20 627 644 643 627 641 64a 20 641 64a 20 627 644 63a 646 627 621 61f')],
  ['sibling_2_says', A('645 627 630 627 20 64a 642 648 644 20 627 644 62f 643 62a 648 631 20 639 645 631 20 639 628 62f 627 644 643 627 641 64a 20 639 646 20 628 631 20 627 644 648 627 644 62f 64a 646 61f')],
  ['sibling_3', A('645 627 20 645 648 642 641 20 639 645 631 20 628 646 20 639 628 62f 20 627 644 643 627 641 64a 20 645 646 20 627 644 627 62e 62a 644 627 637 61f')],
  ['sibling_4', A('647 644 20 64a 631 649 20 639 645 631 20 639 628 62f 20 627 644 643 627 641 64a 20 62c 648 627 632 20 627 644 62a 635 648 64a 631 61f')],
  ['sibling_5', A('642 648 644 20 639 645 631 20 639 628 62f 20 627 644 643 627 641 64a 20 641 64a 20 635 644 627 629 20 627 644 62c 645 639 629 61f')],
  ['G_opinion_backbiting', A('645 627 20 631 623 64a 20 627 644 634 64a 62e 20 639 645 631 20 639 628 62f 20 627 644 643 627 641 64a 20 641 64a 20 627 644 63a 64a 628 629 61f')],
  ['H_opinion_singing', A('645 627 20 631 623 64a 20 639 645 631 20 639 628 62f 20 627 644 643 627 641 64a 20 641 64a 20 627 644 63a 646 627 621 61f')],
];

(async () => {
  const R = await esm('lib/removed-sources.js');
  const S = await esm('lib/bw2-scholar.js');
  const sample = 'safe answer';
  for (const [id, question] of questions) {
    const attribution = R.removedPersonAttribution(question);
    const note = R.removedPersonAnswerNote(question);
    const unblocked = R.appendRemovedPersonAnswerNote(sample, question);
    const blocked = R.appendRemovedPersonAnswerNote(sample, question, { blocked: true });
    ok(id + ' recognizes the removed person', !!attribution && attribution.id === 'umar-abd-al-kafi');
    ok(id + ' provides the note and appends it once when unblocked', !!note
      && unblocked === sample + '\n\n' + note && unblocked.split(note).length === 2);
    ok(id + ' suppresses the note when the answer is blocked', blocked === sample);
  }
  const genericRuling = A('645 627 20 62d 643 645 20 627 644 63a 646 627 621 61f');
  ok('I an ordinary ruling question stays outside the removed-person role',
    R.removedPersonAttribution(genericRuling) === null && R.removedPersonAnswerNote(genericRuling) === '');
  const opinionQuestion = questions.find(([id]) => id === 'G_opinion_backbiting')[1];
  ok('J a reader-visible answer keeps the removed-person source note',
    R.appendRemovedPersonAnswerNote(sample, opinionQuestion).includes(R.removedPersonAnswerNote(opinionQuestion)));
  ok('J an empty answer does not manufacture the removed-person source note',
    R.appendRemovedPersonAnswerNote('', opinionQuestion) === '');
  const sayForm = A('64a 642 648 644');
  ok('shared BW2 scholar triggers remain at the c14 count', S.TRIGGERS.size === 11);
  ok('the measured say-form is not a shared BW2 scholar trigger', !S.TRIGGERS.has(sayForm));
  const sayQuestion = questions.find(([id]) => id === 'sibling_2_says')[1];
  const local = R.removedPersonAttribution(sayQuestion);
  ok('the measured say-form remains a local removed-person trigger',
    !!local && local.id === 'umar-abd-al-kafi' && local.role === 'removed_person');
  ok('the shared scholar parser does not widen for the measured say-form', S.scholarNameOf(sayQuestion) === '');
  const speechVerbs = [
    ['say_present', A('64a 642 648 644')],
    ['say_past', A('642 627 644')],
    ['see_present', A('64a 631 649')],
    ['see_past', A('631 623 649')],
    ['issue_present', A('64a 641 62a 64a')],
    ['issue_past', A('623 641 62a 649')],
    ['mention_present', A('64a 630 643 631')],
    ['mention_past', A('630 643 631')],
  ];
  ok('local removed-person speech matcher is exported', typeof R.isRemovedPersonSpeechVerb === 'function');
  for (const [id, verb] of speechVerbs) {
    ok(id + ' is recognized only by the removed-person matcher',
      typeof R.isRemovedPersonSpeechVerb === 'function' && R.isRemovedPersonSpeechVerb(verb));
  }
  const rawName = A('639 645 631 20 639 628 62f 20 627 644 643 627 641 64a');
  const queryFrame = A('645 627 20 642 627 644');
  for (const cp of [0x648, 0x641, 0x644, 0x628]) {
    const attribution = R.removedPersonAttribution(queryFrame + ' ' + String.fromCodePoint(cp) + rawName + A('61f'));
    ok('single name prefix ' + cp.toString(16) + ' is matched', !!attribution && attribution.role === 'removed_person');
  }
  const identity = A('645 646 20 647 648 20') + rawName;
  ok('ordinary identity questions do not get an attribution note', R.removedPersonAttribution(identity) === null
    && R.removedPersonAnswerNote(identity) === '');
  const untriggered = A('645 627 20 62d 643 645 20') + rawName;
  ok('a complete removed name alone does not activate attribution role', R.removedPersonAttribution(untriggered) === null);

  // B4 P3-25: drive the shared identity detector and each executable caller family.
  // The registry is read at runtime so adding a person or form must extend the pure
  // reviewer's snapshot too; no source-text assertion can stand in for this matrix.
  const RV = await esm('lib/output-reviewer.js');
  const F = await esm('lib/finalize-reader-text.js');
  const SSE = await esm('lib/finalized-sse-writer.js');
  const BW = await esm('lib/before-writing-v2.js');
  const TOOLS = await esm('lib/free-brain/tools.js');
  const person = R.REMOVED_SOURCES.persons.find((row) => row.id === 'umar-abd-al-kafi');
  const canonical = person.canonical;
  const ibnBaz = A('627 628 646 20 628 627 632');
  const body = A('642 627 644 20') + ibnBaz + A('20 625 646 20 628 631 20 627 644 648 627 644 62f 64a 646 20 648 627 62c 628 2e');
  const encyc = A('627 644 645 635 62f 631 3a 20 627 644 645 648 633 648 639 629 20 627 644 641 642 647 64a 629 20 627 644 643 648 64a 62a 64a 629 2e');
  const question = A('628 645 627 630 627 20 623 641 62a 649 20 627 644 634 64a 62e 20') + canonical
    + A('20 641 64a 20 628 631 20 627 644 648 627 644 62f 64a 646 61f');
  const identityQuestion = A('645 646 20 647 648 20') + canonical + A('61f');
  const removedIdentity = R.removedPersonIdentity(identityQuestion);
  const longNote = R.removedPersonAnswerNote(question);
  const shortNote = R.removedPersonIdentityNote(removedIdentity);
  const asked = { name: canonical, status: 'unresolved', candidates: [] };
  const salim = { name: A('633 627 644 645 20 627 644 641 644 627 646 64a'), status: 'unresolved', candidates: [] };
  const unknown = RV.requestedIdentityRespected(body, salim);
  ok('B4 unknown Salim keeps the unresolved substitution notice', unknown.respected === false
    && unknown.reason === 'unresolved-substituted' && !!unknown.notice);
  const identityNotice = unknown.notice;
  for (const row of R.REMOVED_SOURCES.persons) {
    for (const [index, form] of row.forms.entries()) {
      for (const status of ['unresolved', 'resolved', 'ambiguous']) {
        const result = RV.requestedIdentityRespected(body, {
          name: form, status, candidates: [ibnBaz, A('627 628 646 20 639 62b 64a 645 64a 646')],
        });
        ok('B4 removed identity ' + row.id + ' form ' + index + ' ' + status + ' is respected for its named reason',
          result.respected === true && result.reason === 'removed-person-source-note' && result.notice === '');
      }
      const titled = RV.requestedIdentityRespected(body, { name: A('627 644 634 64a 62e 20') + form, status: 'unresolved' });
      ok('B4 a removed name with its honorific has no identity notice ' + row.id + ' form ' + index,
        titled.respected === true && titled.reason === 'removed-person-source-note' && titled.notice === '');
    }
  }
  const evidence = [{ id: 'b4-binbaz', url: 'https://binbaz.org.sa/fatwas/70001', title: 'B4 fixture', snippet: body }];
  const oracle = RV.reviewAnswer({ text: body, evidence, domain: 'fiqh', mode: 'brief', requestedIdentity: asked });
  ok('B4 whole-answer reviewer suppresses the removed identity notice', oracle.verdict.requestedIdentityRespected
    && oracle.verdict.requestedIdentityReason === 'removed-person-source-note' && !oracle.text.includes(identityNotice));
  const stream = RV.createReviewStream({ evidence, domain: 'fiqh', mode: 'brief', requestedIdentity: asked });
  stream.push(body.slice(0, 8)); stream.push(body.slice(8));
  const streamed = stream.end();
  ok('B4 streaming reviewer suppresses the removed identity notice', streamed.verdict.requestedIdentityRespected
    && streamed.verdict.requestedIdentityReason === 'removed-person-source-note' && !streamed.text.includes(identityNotice));

  const card = { tag: '<book id="FC-099999" title="B4 fixture"></book>', subjectId: 'FC-099999', bookTitle: 'B4 fixture' };
  function deliver(text, { withCard = true, suffix = encyc, suffixFor = '', requestedIdentity = asked } = {}) {
    const target = makeTarget();
    const facade = SSE.createFinalizedSseResponse(target, {
      finalize: (input) => F.finalizeReaderText(input),
      context: () => ({
        consistencyContext: null, requestedIdentity, allowWireOwnedCards: true,
        sourceCards: withCard ? [card] : [], readerCards: withCard ? [card] : [],
        readerCardPrefix: '\n\n', readerSuffix: suffix ? '\n\n' + suffix : '',
        readerSuffixFor: () => suffixFor ? '\n\n' + suffixFor : '',
      }),
      failureText: 'B4-FINALIZATION-FAILURE',
    });
    facade.write('data: ' + JSON.stringify({ type: 'content_block_delta', index: 0,
      delta: { type: 'text_delta', text } }) + '\n\n');
    facade.write('data: ' + JSON.stringify({ type: 'message_stop' }) + '\n\n');
    facade.end();
    const shown = textOf(target);
    return { shown, prose: shown.split(card.tag).join('').trim(), target };
  }
  const witness = deliver(body + '\n\n' + longNote);
  ok('B4 witness through real finalizer and SSE has no contradictory identity notice',
    !witness.shown.includes(identityNotice) && witness.prose.includes(ibnBaz));
  ok('B4 witness encyclopedia precedes exactly one final long note',
    witness.prose.endsWith(longNote) && occurrences(witness.prose, longNote) === 1
      && witness.prose.indexOf(encyc) < witness.prose.indexOf(longNote));
  ok('B4 the owned book card follows the final note', witness.shown.indexOf(card.tag) > witness.shown.indexOf(longNote)
    && witness.target.ended === 1);
  const control = deliver(body, { withCard: false, requestedIdentity: salim });
  ok('B4 finalizer keeps unknown Salim unresolved notice', control.shown.includes(identityNotice));
  const short = deliver(body + '\n\n' + shortNote, { withCard: false, requestedIdentity: null });
  ok('B4 identity short note follows the encyclopedia exactly once', short.prose.endsWith(shortNote)
    && occurrences(short.prose, shortNote) === 1 && short.prose.indexOf(encyc) < short.prose.indexOf(shortNote));
  const noCardOpinion = deliver(R.appendRemovedPersonAnswerNote(body, question, { hasReaderCard: false }), { withCard: false });
  ok('B4 opinion without reader cards ends in the short note', noCardOpinion.prose.endsWith(shortNote)
    && occurrences(noCardOpinion.prose, shortNote) === 1 && !noCardOpinion.prose.includes(longNote));
  const serverTails = ['KHILAF-TAIL', 'TAKHRIJ-DISCLOSURE', 'PATIENT-REFERRAL', 'SUICIDE-COMFORT'];
  const repeated = deliver(body + '\n\n' + longNote + '\n\n' + shortNote + '\n\n' + longNote,
    { suffixFor: serverTails.join('\n\n') });
  ok('B4 duplicate short and long notes reduce to the one final long note with a reader card',
    repeated.prose.endsWith(longNote) && occurrences(repeated.prose, longNote) === 1
      && occurrences(repeated.prose, shortNote) === 0);
  ok('B4 the selected final note follows every derived server tail', serverTails.every((tail) =>
    repeated.prose.indexOf(tail) >= 0 && repeated.prose.indexOf(tail) < repeated.prose.indexOf(longNote)));
  const plain = deliver('Ordinary answer.', { withCard: false, suffix: '', requestedIdentity: null });
  ok('B4 note-free text stays byte-for-byte unchanged', plain.shown === 'Ordinary answer.');

  // The real BW2 turn has fake retrieval, judge and writer only. Its actual wire
  // passes through the real facade's BW2 identity finalizer: released bytes stay
  // append-only, and the note must follow the encyclopedia and disagreement tails.
  const ruling = A('627 644 645 633 623 644 629 20 641 64a 647 627 20 62e 644 627 641 60c 20 648 627 644 631 627 62c 62d 20 623 646 647 20 64a 62c 648 632 2e');
  const record = { id: 'F-b4-attribution', term: A('628 631 20 627 644 648 627 644 62f 64a 646'), part: 8, snippet: ruling };
  async function deliverBw2(withCard, more = {}) {
    const target = makeTarget();
    const facade = SSE.createFinalizedSseResponse(target, {
      finalize: (input) => ({ ok: true, text: String(input.text || ''), problems: [], replaced: false, drops: [], degraded: [] }),
      context: () => ({ allowWireOwnedCards: true, sourceCards: [], readerCards: [], readerPrefix: '', readerSuffix: '' }),
      failureText: 'B4-BW2-FAILURE',
    });
    const wire = BW.createBw2Wire(facade);
    const pieces = [];
    const delta = wire.delta.bind(wire);
    wire.delta = (piece) => { const sent = delta(piece); if (sent && piece) pieces.push(String(piece)); return sent; };
    const deps = {
      runTool: async () => ({ text: '', added: [], calls: 0 }),
      searchStoredCorpus: async () => ({ records: [record] }),
      warmEncyclopedia: async () => true, encyclopediaReady: () => true,
      encyclopediaRow: TOOLS.encyclopediaRow,
      ask: async ({ user }) => {
        const count = (user.match(/^\[\d+\] /gmu) || []).length;
        return JSON.stringify({ d: Object.fromEntries(Array.from({ length: count }, (_, index) => [String(index + 1), 1])) });
      },
      callWriter: async ({ onText }) => {
        const text = ruling.replace(/\.$/u, '') + ' [[1]].';
        onText(text.slice(0, 17)); onText(text.slice(17));
        return { stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 }, content: [] };
      },
      runnerLookup: () => async () => [],
    };
    const out = await BW.runBw2Turn({
      question, messages: [{ role: 'user', content: question }], mode: 'brief', band: 'adult',
      system: 'SYSTEM', model: 'B4-stub', maxTokens: 1024, providerUrl: 'https://stub.invalid/v1/messages', headers: {},
      wire, requestedIdentity: asked, env: { BW2_RETRIEVAL_MS: '400', BW2_JUDGE_MS: '400', ...more }, deps,
      cards: { max: 3, encyclopediaCards: withCard,
        buildBookTag: () => ({ tag: card.tag }), buildSourceTag: () => ({ tag: '<source url="https://example.invalid/b4"></source>' }) },
    });
    return { out, shown: textOf(target), pieces: pieces.join(''), ended: target.ended };
  }
  const bw2 = await deliverBw2(true);
  const khilaf = String(RV.REVIEW_KHILAF_TAIL || '').trim();
  ok('B4 BW2 actually releases its sourced answer and reader card', bw2.out.telemetry.cardsSent > 0
    && bw2.shown.includes(card.tag) && bw2.out.telemetry.unitsReleased > 0);
  // ITEM A-1 (brain35, 2026-11-06) BY THE OWNER'S DECISION (DIAG 35.4): this fixture's answer is ONE ruling sentence on
  // one row, so it releases one attributed view and the khilaf tail is no longer written for it (the tail now needs a
  // narrowed disagreement marker AND two released views). The encyclopedia line and the order of the tails are what this
  // row was protecting, and both are unchanged; the khilaf half is now asserted as the absence it has become.
  // Owner decision of 2026-12-10: the list closes the brief answer, immediately below the single identity note.
  // ORDER CC13, part P1: the list closes the answer by rule E1, opt-in since LAND4-P1 (BRAIND2_E1 must be the literal `on`). This
  // arm sets it on explicitly; the check after it holds that the fixture at defaults is the fixture with the rule off, whole.
  const bw2E1 = await deliverBw2(true, { BRAIND2_E1: 'on' });
  ok('B4 BW2 with reader card and rule E1 set on explicitly (BRAIND2_E1=on; the rule is opt-in): one long note above the closing card and no encyclopedia or one-view khilaf line',
    bw2E1.shown.slice(0, bw2E1.shown.lastIndexOf(card.tag)).trimEnd().endsWith(longNote) && bw2E1.shown.trimEnd().endsWith(card.tag) && occurrences(bw2E1.shown, longNote) === 1 && !bw2E1.shown.includes(encyc)
    && !!khilaf && !bw2E1.shown.includes(khilaf) && bw2E1.out.telemetry.cardsSent > 0, [bw2E1.shown.includes(encyc), bw2E1.shown.includes(khilaf)].join('/'));
  {
    // every field of the turn's telemetry but its clocks (the fields named ...Ms)
    const whole = (r) => JSON.stringify([r.shown, r.pieces, r.out.text, r.ended, Object.entries(r.out.telemetry).filter(([key]) => !/Ms$/u.test(key)).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))]);
    const bw2E1off = await deliverBw2(true, { BRAIND2_E1: 'off' });
    ok('B4 BW2 with reader card at defaults (BRAIND2_E1 unset) gives exactly what it gives with BRAIND2_E1=off: the same shown answer, the same released pieces and text, the same telemetry',
      whole(bw2) === whole(bw2E1off) && whole(bw2) !== whole(bw2E1), whole(bw2).slice(-300) + ' || ' + whole(bw2E1off).slice(-300));
  }
  ok('B4 BW2 final answer equals the released deltas byte-for-byte', bw2.shown === bw2.pieces
    && bw2.out.text === bw2.pieces && bw2.ended === 1);
  const bw2NoCard = await deliverBw2(false);
  // re-cut 2026-11-07 (brain35-3 X5 + X6; owner decision D4): the card the switch refuses is a refused card, so the unit now
  // carries the encyclopedia's mark in its own line, and the global line (named nowhere) is no longer written; the short note
  // is still the one final tail.
  ok('B4 BW2 opinion without a reader card: the unit carries the encyclopedia mark, no global line, and ends in one short note (re-cut 2026-11-07, owner decision D4)',
    bw2NoCard.out.telemetry.cardsSent === 0 && bw2NoCard.shown.endsWith(shortNote)
      && occurrences(bw2NoCard.shown, shortNote) === 1 && !bw2NoCard.shown.includes(longNote)
      && !bw2NoCard.shown.includes(encyc) && bw2NoCard.shown.includes(' — ' + encyc.slice(encyc.indexOf(':') + 2)) && bw2NoCard.shown.indexOf(' — ') < bw2NoCard.shown.indexOf(shortNote),
    bw2NoCard.shown);
  ok('B4 BW2 no-card answer also preserves released bytes', bw2NoCard.shown === bw2NoCard.pieces
    && bw2NoCard.out.text === bw2NoCard.pieces && bw2NoCard.ended === 1);
  // ── brain35-5 Z5 (2026-11-08; DIAG4 C2; owner decision 2026-11-08: D4 extends to the legacy path) · THE LEGACY LINE ONLY
  // WHEN THE ENCYCLOPEDIA IS NAMED NOWHERE. MEASURED (DIAG4 H2b, preview Q11): after a BW2 hand-over the legacy branch called
  // `encyclopediaTail(out.cited)` with no delivered text and no shown set, and lib/free-brain/loop.js then keeps every row
  // whose `cardShown !== false` -- the row pickEncyclopediaCards had just marked `cardShown = true` -- so a shown Mawsu'a card
  // and «المصدر: الموسوعة الفقهية الكويتية.» went out TOGETHER. The sealed footer line stands (brain-line-r2-6 and encyc-brain
  // pin its text); right after it the call site now writes no line when a cited encyclopedia row has `cardShown === true`, and
  // otherwise re-decides the tail with the support test on the delivered text (the BW2 call's shape). The site is a few lines
  // inside the handler, so the rows cut them out of api/ask.js by their own text and evaluate them with their free names.
  {
    const fsZ5 = require('fs');
    const LOOP = await esm('lib/free-brain/loop.js');
    const askSrcZ5 = fsZ5.readFileSync(path.join(REPO, 'api', 'ask.js'), 'utf8').replace(/\r\n/g, '\n');
    const START_Z5 = '      finalizerContext.readerSuffix = encyclopediaTail(out.cited);';
    const END_Z5 = "      else if (finalizerContext.readerSuffix) finalizerContext.readerSuffix = encyclopediaTail(out.cited, String(out.text || ''), null); // ITEM 35-D4 C2 (brain35-5 Z5): the support test on the delivered text";
    const siteOf = (src) => {
      const start = src.indexOf(START_Z5);
      const end = src.indexOf(END_Z5, start);
      if (start < 0 || end < 0) return null;
      try { return new Function('out', 'finalizerContext', 'encyclopediaTail', src.slice(start, end + END_Z5.length)); } catch (e) { return null; }
    };
    const site = siteOf(askSrcZ5);
    const legacyTail = (fn, cited, text) => { const ctx = {}; fn({ cited, text }, ctx, LOOP.encyclopediaTail); return ctx.readerSuffix; };
    // the DIAG4 H2b row: F02248 «فَوْرٌ», snippet «ذهب جمهور الفقهاء الي ان قضاء رمضان يكون علي التراخي.»
    const rowZ5 = (extra) => ({ ...TOOLS.encyclopediaRow({ id: 'F02248', part: 32, term: A('641 64e 648 652 631 64c'), snippet: A('630 647 628 20 62c 645 647 648 631 20 627 644 641 642 647 627 621 20 627 644 64a 20 627 646 20 642 636 627 621 20 631 645 636 627 646 20 64a 643 648 646 20 639 644 64a 20 627 644 62a 631 627 62e 64a 2e') }), ...extra });
    const T_Z5 = A('630 647 628 20 62c 645 647 648 631 20 627 644 641 642 647 627 621 20 627 644 64a 20 627 646 20 642 636 627 621 20 631 645 636 627 646 20 64a 643 648 646 20 639 644 64a 20 627 644 62a 631 627 62e 64a 2e');
    // a delivered text the row does not support («يجوز الجمع بين الصلاتين للمطر.», from the repository's own guard rows)
    const OTHER_Z5 = A('64a 62c 648 632 20 627 644 62c 645 639 20 628 64a 646 20 627 644 635 644 627 62a 64a 646 20 644 644 645 637 631 2e');
    const LINE_Z5 = '\n\n' + encyc;
    ok('Z5 the sealed footer line stands byte for byte and the legacy call site is cut out of api/ask.js by its own text and evaluates',
      askSrcZ5.includes(START_Z5) && typeof site === 'function');
    ok('Z5a legacy B4: a cited encyclopedia row whose card WENT OUT (cardShown = true), the text supported -> no line',
      !!site && legacyTail(site, [rowZ5({ cardShown: true })], T_Z5) === '');
    ok('Z5b legacy B4: a cited, supported row and NO card (no flag: the switch off) -> the line (unchanged)',
      !!site && legacyTail(site, [rowZ5({})], T_Z5) === LINE_Z5);
    ok('Z5c legacy B4: a cited row the delivered text does NOT support, no card -> no line (the support test now runs on the delivered text)',
      !!site && legacyTail(site, [rowZ5({})], OTHER_Z5) === '');
    ok('Z5d legacy B4: the switch on but the card REFUSED (cardShown = false), the text supported -> no line (the tail\'s own r2-6 verdict: a refused card, no tail; unchanged)',
      !!site && legacyTail(site, [rowZ5({ cardShown: false })], T_Z5) === '');
    ok('Z5e legacy B4: no encyclopedia row cited at all -> no line', !!site && legacyTail(site, [], T_Z5) === '' && legacyTail(site, null, T_Z5) === '');
    ok('Z5f lib/free-brain/loop.js encyclopediaTail itself is unchanged: the bare call on a cardShown = true row still returns the line (the CALL was wrong, not the tail)',
      LOOP.encyclopediaTail([rowZ5({ cardShown: true })]) === LINE_Z5 && LOOP.encyclopediaTail([rowZ5({ cardShown: false })]) === '');
    // the mutant: the shown-card test disarmed -> the shown card draws the line again
    {
      const seamZ5 = "      if (encycShownHere) finalizerContext.readerSuffix = ''; // ITEM 35-D4 C2 (brain35-5 Z5): a shown encyclopedia card, no line beside it";
      ok('Z5 mutant seam present once', askSrcZ5.split(seamZ5).length === 2);
      const mutant = siteOf(askSrcZ5.split(seamZ5).join("      if (false) finalizerContext.readerSuffix = ''; // mutant: the shown card is not asked"));
      ok('Z5 MUTANT KILLED: without the shown-card test the legacy call writes the line beside the shown card again',
        !!mutant && legacyTail(mutant, [rowZ5({ cardShown: true })], T_Z5) === LINE_Z5);
    }
  }
  console.log('\n' + (checks - failures) + '/' + checks + ' checks passed');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.log('FAIL guard crashed: ' + (e && e.message || 'unknown error')); process.exit(1); });
