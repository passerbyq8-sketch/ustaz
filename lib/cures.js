// lib/cures.js -- ORDER CC30 (2026-12-21): ONE SWITCH A CURE, READ IN ONE PLACE.
//
// Each cure of the order stands behind one environment row. A row that is not set leaves its cure ON; the words "off", "false" or "0"
// turn it off, and the turn is then the turn of the head before the order (24617ce9) for that cure. Two rows are the other way round
// (a cure the order asks to stand OFF until it is switched on): they are marked `on: false`, and only "on", "true" or "1" turn them on.
//
// THIS FILE IS THE ONE PLACE A SWITCH IS READ. Every seat that asks whether a cure is on asks `cureOn(part)`; none reads the row itself.
// The rows are named, never valued, in the report's table of switches. Nothing here knows a question, a word or a record.
export const CURES = Object.freeze({
  // P: the reading is the reading of e8256493 again; the phrases come from a call of their own beside it; a fenced reply is read by its fence
  P: Object.freeze({ row: 'CC30_P_PHRASES', on: true }),
  // L2: the phrases ask the library too, beside the fatwa store
  L2: Object.freeze({ row: 'CC30_L2_PHRASES_LIBRARY', on: true }),
  // F1: a fatwa of Ezik's own store that carries no link is used all the same, with what it carries (its collection's name, its scholar's name)
  F1: Object.freeze({ row: 'CC30_F1_NO_LINK', on: true }),
  // F2: the fatwa store asked any word, best first (the rank service), the question whole and the phrases beside it; today's request where it fails
  F2: Object.freeze({ row: 'CC30_F2_ANY_WORD', on: true }),
  // F3: every fatwa the turn's searches brought, gathered whole, ranked once, then cut to what the judge's request can hold
  F3: Object.freeze({ row: 'CC30_F3_RANK_THEN_CUT', on: true }),
  // L1: the library answers every passage it weighed for a search (its pool); the rows of today stay, and the pool's further passages, ranked
  // once, join the judge's request while it still holds them
  L1: Object.freeze({ row: 'CC30_L1_LIBRARY_POOL', on: true }),
  // L3: the shelves -- the tafsir books and the takhrij ladder's books asked for the question itself (by the reading's kinds; with no reading, by
  // the product's own classifiers), the ladder's passages ranked by the owner's ladder before their cap
  L3: Object.freeze({ row: 'CC30_L3_SHELVES', on: true }),
  // E1: the encyclopedia's index is opened from its prebuilt file (lib/data/fiqh-search.index.json.gz) and the gather waits for it inside its
  // own budget, not 300 ms
  E1: Object.freeze({ row: 'CC30_E1_PREBUILT_INDEX', on: true }),
  // E2: the encyclopedia is searched by its articles' own numbered sections (lib/data/fiqh-sections.index.json.gz) and the judge is shown the
  // section that matched; the bare headwords are not searched
  E2: Object.freeze({ row: 'CC30_E2_SECTIONS', on: true }),
  // S1: on an adult's turn the lessons service is asked for the passage that matched, and a unit its index marks for search and understanding
  // gives that passage to the judge and the writer as understanding (the service's copy and its text store: C:/EZIK-LIB/_cc30/lessons-text)
  S1: Object.freeze({ row: 'CC30_S1_LESSON_TEXT', on: true }),
  // S1, the owner's: a unit marked search only is read as understanding too. OFF until the owner says otherwise.
  S1_ALL: Object.freeze({ row: 'CC30_S1_SEARCH_ONLY_AS_UNDERSTANDING', on: false }),
  // S2: where the lessons service gives the passage that matched (S1), a lessons search is asked more rows, and its further rows that carry a
  // text are ranked once and shown the judge while its request still holds them (the measure of F3); its rows of today stay as today
  S2: Object.freeze({ row: 'CC30_S2_LESSON_ROWS', on: true }),
  // U1: on a turn, or a half of a message, that two seats called worldly the writer's request holds nothing that asks it whether the question
  // is of the religion: no line of that fork in its brief or its instruction, and of the tools the live search alone (lib/general-writer.js,
  // lib/free-brain/instructions.js, lib/free-brain/tools.js WORLDLY_TOOLS; api/ask.js decides the turn)
  U1: Object.freeze({ row: 'CC30_U1_NO_FORK', on: true }),
  // U2: an adult's checked plan that holds a worldly part beside a part of another kind is taken apart into two halves whatever word the reading
  // wrote for the turn, the worldly half by the places of its worldly parts' own questions where the reading quoted none; the second witness is
  // asked of the worldly half alone, as on any message of two halves
  U2: Object.freeze({ row: 'CC30_U2_MIXED_PLAN_HALVES', on: true }),
  // U3: on an adult's worldly turn and on the worldly half of a message of two, a board tag that holds one table goes out as the table's lines
  // (such a unit is not streamed: it goes out with the end of the reply), and the worldly half's writer is handed the form the reader asked for
  U3: Object.freeze({ row: 'CC30_U3_WORLDLY_TABLE', on: true }),
  // L4: a library passage that is a later part of its section has its printed page read beside the judge's call, and where the judge keeps it
  // the writer is given the passage with what its page holds before it (lib/before-writing-v2.js pageAroundAsked)
  L4: Object.freeze({ row: 'CC30_L4_PAGE_AROUND', on: true }),
  M: Object.freeze({ row: 'CC30_M_MEANING_BESIDE', on: true }),
  // ---- ORDER CC31 (2026-12-22): the eight causes the two live looks at CC30 found. Off: for that cure the head is e6001eb5.
  // S: a checked plan the server does not apply because of how an answer of parts is COMPOSED is heard by the canonical-store rule as an
  // applied plan is (lib/request-plan.js composedPlanLifts; api/ask.js, the seat that chooses the path)
  S: Object.freeze({ row: 'CC31_S_PLAN_SCOPE', on: true }),
  // D: where the reading names no form, a piece of the reader's words that holds none of its questions is not dropped: it is the worldly half of a
  // turn of two (the reading's own worldly word, and the witness's of that half alone) or a part of the turn again (api/ask.js; lib/before-writing-v2.js
  // bw2CutKept keepUnheld, bw2PiecesOut; lib/turn-kind.js halvesOfTurn places)
  D: Object.freeze({ row: 'CC31_D_PIECE_KEPT', on: true }),
  // H: on a turn of two halves whose call of the phrases did not end in phrases, the call is made once more, of the religious half's own question
  // alone, beside that half's gather (api/ask.js; lib/before-writing-v2.js startBw2HalfPhrases)
  H: Object.freeze({ row: 'CC31_H_HALF_PHRASES', on: true }),
  // CC31 I: the encyclopedia's indexes an adult's gather reads are opened and searched apart from the serving thread (lib/encyclopedia.js
  // startApart, lib/encyclopedia-worker.js). Off: opened on the serving thread, as before.
  I: Object.freeze({ row: 'CC31_I_INDEX_APART', on: true }),
  // CC31 A: the rank service and the near service are asked by POST, the question in the body and no query in the address
  // (lib/fatwa-service.js rankedPayload, nearUids). Off: by GET, the question in the address, as before.
  A: Object.freeze({ row: 'CC31_A_QUESTION_IN_BODY', on: true }),
  // CC31 F: the sentence that announces a disagreement over a hadith's grade is not put before a unit that itself reports the rulings of two
  // or more named graders, nor where what was already released showed the reader two families for that matn in two sentences
  // (lib/output-reviewer.js frameHadithGradeDisagreement shownViews, handed by lib/bw2-units.js). Off: the frame as before.
  F: Object.freeze({ row: 'CC31_F_FRAME_ONCE', on: true }),
  // CC31 T: on an adult's turn a source's status event names no title (lib/before-writing-v2.js statusTitlesNamed): the titles a search's raw
  // rows carry are not the rows of the turn, and the rows that pass the one ranking are not known at a source event's moment. The page then
  // shows its line of the stage with the count. Off: the titles of the raw rows, as before.
  T: Object.freeze({ row: 'CC31_T_STATUS_TITLES', on: true }),
  // CC31 B: while the library has not yet taken the pool key in this process, ONE library search sends it and the searches that start
  // meanwhile wait for its word (lib/free-brain/tools.js, told by the gather: ctx.libPoolOnce); the [bw2] line counts the keys not sent
  // (libPoolClosed). Off: every search that starts before a refusal sends the key, as CC30 sent it, and the line holds no such count.
  B: Object.freeze({ row: 'CC31_B_POOL_MEMORY', on: true }),
  // CC32 P: on an adult's turn a row two parts' searches both brought is a row of both (lib/before-writing-v2.js runBw2Turn, where the parts' rows
  // join the candidates): a part is empty only where no row the writer is given was returned by a search of that part; the [bw2] line counts
  // the empty parts (emptyParts) and the parts that are not empty by a shared row alone (partsShared). Off: a row is the row of the first
  // part that brought it and of no other, as before, and the line holds neither count. (The key P is CC30's: this row's key is PR.)
  PR: Object.freeze({ row: 'CC32_P_PART_ROWS', on: true }),
  // CC32 Q: on an adult's turn a quotation written in straight double marks or in curly marks is one unit of the release, as one written in
  // guillemets is (lib/bw2-units.js findUnitEnd, told by the turn: lib/before-writing-v2.js). Off: such a quotation is cut at a stop inside it,
  // as before.
  Q: Object.freeze({ row: 'CC32_Q_QUOTE_WHOLE', on: true }),
  // CC32 N: on an adult's turn whose reading understood two questions or more, a part is named to the reader by its question, whole -- the heading
  // the writer is told to write and the server's line that no text was found on a part (lib/before-writing-v2.js bw2PartName, runBw2Turn).
  // Off: a part is named by its short title, as before.
  N: Object.freeze({ row: 'CC32_N_PART_NAME', on: true }),
  // CC33 R: on an adult's turn that is no task, a stretch of the reader's message that no question of the reading holds, and that would be dropped
  // by the cut or left out under an applied plan, is READ before it is left: the reading is asked once more, of that stretch as the message
  // (api/ask.js, the seat of CC31 D and CC32 K), and what it writes of a religious form is a part of the turn (lib/before-writing-v2.js
  // startBw2Stretches, runBw2Turn). Off: such a stretch is dropped or left unread, as before, and no such reading is asked.
  R: Object.freeze({ row: 'CC33_R_PIECE_READ', on: true }),
  // CC33 W: on an adult's turn the server says, once, that no text answers a question the sources did not answer -- where TWO words agree: the first
  // road's own finding (the gather road handed the turn on with its marker, a judge that kept none, or no row; or, on a turn of two parts or
  // more it answered itself, its release held the writer's own sentence of absence or a part's empty heading) and one check of the reply the
  // reader is about to get (lib/absence-check.js; api/ask.js, where the older road's reply goes out; lib/before-writing-v2.js runBw2Turn, where
  // the gather road appends its own lines). Off: no check is asked and no such line is written, as before.
  W: Object.freeze({ row: 'CC33_W_ABSENCE_SAID', on: true }),
  // CC33 O: on an adult's turn the first words a reader sees are not joined to a sentence he never saw -- a head (the start of the reply, the first
  // prose under a heading) whose unit before it was held or removed is cleaned as the head of a reply whose head was removed is cleaned today, and a
  // welded fa no list holds goes where the rest of the word stands as a word of its own in the reader's message or in the reply
  // (lib/opening-conjunction.js stripWeldedFa, cleanHeadsAfterRemoval; lib/bw2-units.js the release; lib/free-brain/loop.js after the rules that
  // remove; lib/finalize-reader-text.js its head seat). Off: the heads as before.
  O: Object.freeze({ row: 'CC33_O_OPENING', on: true }),
  // CC33 B: the quotation door does not deny a book the catalogue holds -- where a request it takes names the author, THEN the topic, then the book,
  // the author's name is read against the catalogue's own records of that title and what is left of the string is the topic; and one work held in
  // two printings of one author is searched as one work, not asked about (lib/lib-quote.js planQuote, readAuthorFromCatalogue, oneWorkInPrintings;
  // api/ask.js hands the door the word `bookHeld`). Off: the door reads the author string and asks which printing, as before.
  BK: Object.freeze({ row: 'CC33_B_BOOK_HELD', on: true }),
  // CC34 C: on an adult's turn of two parts or more, every part has its own seats before the judge (lib/before-writing-v2.js bw2FatwaCut, runBw2Turn):
  // the fatwas take the judge's request by turns across the parts -- each part ranked by its own searches alone, the searches of the message whole one
  // more side, last -- each part's best up to a floor are in the request whatever the other rows take, and a part whose own searches returned rows
  // none of which was shown to the judge is not counted empty; the [bw2] line carries partSeats and partsUnseen. Off: one sum over every list and
  // one floor, as before, and the line holds neither. (The keys H and T are CC31's: this order's rows are CS, HW and TL.)
  CS: Object.freeze({ row: 'CC34_C_PART_SEATS', on: true }),
  // CC34 H: what follows a held unit stands as a sentence or waits with it (lib/bw2-units.js handle, governedOpening): after a unit the release
  // held, with nothing gone out since under its heading, a unit that opens on the complementizer before an article-led noun loses that particle
  // where the rest is a whole sentence by the release's own tests, and one that opens on the particle bound to a pronoun or to ba waits with the
  // held unit; headsCleaned and heldDependentOnHeld count it. Off: such a unit goes out as its writer wrote it, as before.
  HW: Object.freeze({ row: 'CC34_H_HEAD_WHOLE', on: true }),
  // CC34 T: the Companion's opener takes a lead-in that opens its clause, or is not written (lib/takhrij.js applyTakhrij, leadOpensItsClause): on an
  // adult's turn the seat that composes the opener replaces the lead-in only where nothing but whitespace stands between the start of the lead-in's
  // clause and the lead-in; where words stand there the opener is declined -- the writer's own lead-in and the matn stay, the parenthetical is written
  // after the matn -- and the decline is counted under the closed word lead_governed. Off: the opener is written wherever it was written before.
  TL: Object.freeze({ row: 'CC34_T_LEAD_WHOLE', on: true }),
  // ---- ORDER CC36 (2026-12-24): the voice call on the one answer path. ONE switch for the order's cure. Off: every turn is the turn of a5bb2fcc.
  // CC36 SP: an adult's turn whose mode is call is a SPOKEN turn (api/ask.js, the one seat that reads the mode, hands the fact `spoken` to the
  // gather road, its release, the road of a turn of two halves and the older road's end): what the reader's voice is handed is the reply's
  // sentences -- the tags the speech is silent about wait for the end of the reply, and the marks a page shows and a voice would read are not
  // written. A written turn, and a young or a teen reader's turn whatever its mode, is never spoken. Off: no turn is spoken.
  SP: Object.freeze({ row: 'CC36_CALL_SPOKEN', on: true }),
  // ---- ORDER CC40 (2026-12-26): the map of message kinds. Each part that changes a reply has its own switch. All off: every turn is the turn of 4a938d3b.
  // CC40 MK (part U): a reading's reply that is a well-formed object with no part and no task that stands is the word `nothing`, not a reading that
  // failed (lib/request-plan.js startReading, nothingReply), and TWO words make such a turn a TALK turn (lib/turn-kind.js talkWord; api/ask.js): the
  // reading's `nothing` with the witness's worldly, or `nothing` twice (the reading asked once more), or the witness's worldly with the `nothing` of a
  // reading asked again after a failed one. A talk turn takes the road a worldly word takes. Off: such a reply is `unparsable` and the turn the turn of before.
  MK: Object.freeze({ row: 'CC40_U_KIND_TALK', on: true }),
  // CC40 SO (part S): the server's opening sentence above a task on the reader's own text (lib/request-plan.js TASK_OWN_TEXT_LINE, and the scope sentence
  // joined to it where an answer follows under the divider) is not written on an adult's delivered reply, written or spoken: the reply opens with the
  // work itself (api/ask.js, the three seats that wrote it). What tells the last check that the text is the reader's own was never the sentence and
  // stays: the work's own pages, and the work's text handed apart from the answer (finishBesideWork). Off: the sentence is written as before.
  SO: Object.freeze({ row: 'CC40_S_OWN_TEXT_OPENS', on: true }),
  // CC40 TF (part T): the form a reading's `nothing` reply names in the reading's own closed field ("c"."form", PLAN_FORMS) is kept as a checked plan's is
  // (lib/request-plan.js nothingForm, startReading), and on the talk turn that reply makes it reaches the general frame's writer through the seat that hands a
  // worldly writer its form today (api/ask.js; lib/before-writing-v2.js bw2WorldlyFormRule): the same line, built of the closed words' fixed names. Nothing is
  // read from the message. Off: such a reply's form is dropped, as before.
  TF: Object.freeze({ row: 'CC40_T_FORM_TALK', on: true }),
  // CC40 FJ (part F): where the judge's one request cannot hold every pooled fatwa beside the other rows, the judge is asked in TWO requests side by side --
  // the fatwas alone, best first, to the request's own measure; the other rows as they stood (lib/before-writing-v2.js bw2FatwaCut `apart`, judgeBw2
  // `apart`, bw2JudgedTogether) -- and a part is not counted empty while a row the writer is given speaks of it (the turn's own measure of a part the
  // text answers, partSentenceWanted). Off: one request and the count of before.
  FJ: Object.freeze({ row: 'CC40_F_FATWAS_JUDGED', on: true }),
  // CC40 H: the form of a hadith Ezik tells -- the brackets at the end of the hadith, the credit said once (lib/takhrij.js hadithEndAfter; lib/before-writing-v2.js)
  HF: Object.freeze({ row: 'CC40_H_HADITH_FORM', on: true }),
  // CC40 C1: a collector below the two Shaykhs, alone in a retold report with no word of grade, is held (the credit is cut; lib/takhrij-lock.js holdLoneCollectors)
  CN: Object.freeze({ row: 'CC40_C_COLLECTOR_NOT_ALONE', on: true }),
  // CC40 C2: a source mark over its cap is never cut with dots: the name whole, or no mark where the row's card is on the reply (lib/bw2-units.js)
  CB: Object.freeze({ row: 'CC40_C_TITLE_WHOLE', on: true }),
  // ---- ORDER CC43 (2026-12-26): the room of the judge and the cards the reader is shown. Each part has its own switch. Both off: every turn is the turn of 391c4d7a.
  // CC43 RM (part R): wherever the judge's one request cannot hold every pooled fatwa beside the other rows, the judge is asked in two requests side by
  // side. On a turn of two parts or more they are the two of CC40 F1, and the other rows' request takes, best first, the passages the one request cut for
  // want of room -- the phrases' library passages, then the pool's -- while its own measure holds them. On a turn of ONE part the first request stays the
  // one request of before, to the letter (the judge's one order between a fatwa and a book's row stays whole: CC27 C), and the second holds what it cut:
  // the fatwas, best first, then those passages (lib/before-writing-v2.js runBw2Turn, bw2FatwaCut `room` and `spill`, bw2JudgedTogether `lead`). Off: the
  // two requests on a turn of two parts or more alone, the second as it stood.
  RM: Object.freeze({ row: 'CC43_R_ROOM', on: true }),
  // CC43 KC (part K): on an adult's WRITTEN turn of the before-writing road the three ceilings of three cards a turn (page cards; book cards; the
  // encyclopedia's own) are ONE ceiling of the turn's cards (lib/bw2-units.js BW2_TURN_CARDS), counted as the answer cites; and a card whose row's passage
  // supports its sentence, held back only by the one-card-a-paragraph rule and paid by no later paragraph, goes out after the last paragraph. The truth
  // rule does not move: no card for a row whose passage supports no sentence. Off: the three ceilings of before and no card at the end. A spoken turn, a
  // young and a teen reader's turn and the older road never read it.
  KC: Object.freeze({ row: 'CC43_K_CARDS', on: true }),
  // ---- ORDER CC45-WRITER (2026-12-27): the one repair run after the diagnosis of CC44. Each cure has its own switch. With every one of them off the turn
  // is the turn of d151d78b, in what the reader is sent and in every request sent to a model. Every part acts on an adult's WRITTEN turn of the
  // before-writing road that is ONE question (lib/before-writing-v2.js `cc45Turn`), unless its own note says otherwise: a spoken turn, a young and a teen
  // reader's turn, a turn written in parts, a turn of two halves, a question beside a reader's text, the worldly roads and the older road never read them.
  // The owner's sentences are lib/cc45-lines.js, taken from the order file by code and pinned by sha256 (guards/speed-bw2-guard.cjs, rows CC45-LINE-*).
  // CC45 MS (part M): where the writer is told the sentence of the four schools on a question that names no school (BW_MADHHAB_VIEWS_RULE), the owner's
  // sentence M8 is written in its place, under the label 22: the schools that have a text here, by name, and no word of a school's absent text the asker
  // did not ask about. Off: the old sentence. The rule of a question that names the schools and the rule of one school are not touched.
  MS: Object.freeze({ row: 'CC45_M_SCHOOLS', on: true }),
  // CC45 WO, WA, WH, WB (part W): the owner's lines to the writer, each under its own number, after rule 14 and before the notes of the one turn (the
  // box's rule, the parts', served and form rules) -- lib/before-writing-v2.js bw2OwnerLines.
  //   WO: W1 (open with the ruling in one whole sentence with its source) on the default setting where no stored fatwa opens the reply, and W6 (every
  //       paragraph begins with a whole sentence; a saying is named, not pointed at) on the three settings.
  //   WA: W3 (an amount or a number asked: the figure, and its reckoning) on the default setting and on "deep"; no seat knows an amount is asked, and
  //       the sentence carries its own condition.
  //   WH: W4 (a hadith's standing asked: its grade and who gave it first; "is this a hadith?": yes or no first) on the same two settings, only where
  //       the seat that reads a request for a verdict on a report's standing says so (lib/policy/takhrij-disclosure.js asksForGrading).
  //   WB: W5 (the brief setting: the ruling and its sayer or evidence in a few lines, no neighbouring matter) on the default setting where the reading
  //       named no form of length (brief, detailed).
  // Off, each: its lines are not written. All four off: the request of before.
  WO: Object.freeze({ row: 'CC45_W_OPENING', on: true }),
  WA: Object.freeze({ row: 'CC45_W_AMOUNT', on: true }),
  WH: Object.freeze({ row: 'CC45_W_HADITH', on: true }),
  WB: Object.freeze({ row: 'CC45_W_BRIEF', on: true }),
  // CC45 E (2026-12-27): the end order. MEASURED (P0.c of the order, the real release on a sealed reply): the cards that waited for the end of the
  // answer went out at the release's own end, and the turn's lines of words were written under them. EO: on an adult's written turn of one question
  // the release keeps those cards for a call of its own, which the turn makes after its last line of words. Off: the release sends them at its end.
  EO: Object.freeze({ row: 'CC45_E_END_ORDER', on: true }),
  // CC45 V (2026-12-27): the verse card at the end. MEASURED (P0.c of the order, the real release): a verse card whose verse no released paragraph
  // quotes went out at the end of the answer all the same -- also where the one paragraph that quoted it was withheld. VV: on an adult's written
  // turn of one question such a card goes out at the end only where what was released quotes its verse or names it by sura and number; else it
  // is dropped and counted (versesDropped on the [bw2] line). Off: the card goes out at the end, as before.
  VV: Object.freeze({ row: 'CC45_V_VERSE', on: true }),
  // CC45 X (2026-12-27): the stored fatwa's box. MEASURED (P0.c of the order, the real box and the real release on stand-ins; the store's own files):
  // a store fatwa with no link was carded twice (the box's chip and a second chip built with its passage, never compared); the box's short answer
  // kept a page mark that stands as a sentence of its own (a pair of numbers in round brackets after a sentence's end); and a short answer cut
  // inside a run of lettered or numbered items showed some of the items as if they were the answer (284 of 126,269 stored answers). XB: on an
  // adult's written turn of one question the release sends no second card for the record the box stands for, the short box drops such a page
  // mark, and the short box does not open where its cut would fall inside such a run (the fatwa stays a row; blockWhy says items_cut). Off: as before.
  XB: Object.freeze({ row: 'CC45_X_BOX', on: true }),
  // CC45 N (2026-12-27): a scholar asked for by name who has no text on the matter (the owner's witness; CC44 D10; LIVE34 Q3). MEASURED (P0.c of the
  // order: CC44's stand-ins on the real release; the 502 sealed drives): the reply's opening that credits him passes the release where the reviewer
  // reads no claimed authority in it, no sentence tells the reader his text is absent, and a turn that ended on the writer's marker was handed to the
  // older road. NN: on an adult's written turn of one question that names ONE scholar of the fatwa store's roster and asks his saying (the route's
  // mode, of the same man), where no row kept for the writer is his: the server's line that no text of his was found opens the reply, once; the
  // writer is told so (rule 21) and is not told how to open; no stored fatwa of another man opens the reply (blockWhy named_absent); a unit that
  // names him is held; and the turn that ends with nothing released closes on this road with that line and the offer (no hand-over). Where rows
  // of his were kept and the writer wrote the marker: this road's own sentence and the offer, no hand-over. One of two men of one family name:
  // nothing acts (namedTwoMen on the [bw2] line). Off: as before.
  NN: Object.freeze({ row: 'CC45_N_NAMED', on: true }),
  // CC45 S (2026-12-27): the senior scholars' rulings come first (the owner's named decision of 27 Dec; CC44 D6). MEASURED (P0.c of the order: Q's 54
  // drives and the 502 sealed drives): a kept row carries who said it in its own fields -- 709 of Q's 1,830 kept rows and 384 of the sealed 1,529 are a
  // roster scholar's by the joins of lib/data/senior-scholars.json -- and nothing told the writer so: the rows stood in the judge's order and rule 14
  // told the writer to open with the first of them. SS, on an adult's written turn of one question: a kept row whose SAYER is on the owner's roster
  // (lib/senior-scholars.js seniorSayerOf: a fatwa by its scholar id; a book by its author, never a compiler's; a lesson's understanding row by its
  // teacher) is shown to the writer with the owner's tag before its label; on the default setting and on "scholar", where one such row or more is
  // shown, the owner's line (rule 16) is written and rule 14's opening sentence is not (on "deep" too where GD below is on); and a stored fatwa whose sayer is NOT on the roster does
  // not open a reply that has a tagged row among its kept rows (blockWhy senior_kept). The rows keep the judge's order and their numbers; the
  // judge's request, the cards, the source lines and the log's words are not touched. Off: as before.
  SS: Object.freeze({ row: 'CC45_S_SENIOR', on: true }),
  // CC45 G (2026-12-27, the order's addendum 1; the owner's word of 27 Dec 11:16 Kuwait): the two longer settings. MEASURED (P0.c of the addendum): the
  // two texts of api/ask.js buildDepthInstruction reach an adult's religious turn on the before-writing road and on the older one, written and spoken, and
  // no other turn. An adult's WRITTEN turn receives the new text of its setting (lib/cc45-depth.js: the old text with the addendum's edits, made by code);
  // a spoken turn receives the old one byte for byte; a young and a teen reader receive none, as before.
  //   GD, "deep": the two places that told the writer to write on one adopted view, and to adopt the strongest by a rank of kinds of source, are gone; and
  //   the owner's line of the senior scholars (rule 16) is written on "deep" as on the default setting, rule 14's opening sentence then not (S4 amended).
  //   GS, "scholar": every distinct view the sources hold (no ceiling of four, no question to the student about more), and no order between the bodies and
  //   the senior muftis. Off: the old text, byte for byte.
  GD: Object.freeze({ row: 'CC45_G_DEEP', on: true }),
  GS: Object.freeze({ row: 'CC45_G_SCHOLAR', on: true }),
  // CC45 T (2026-12-27): the takhrij bracket (CC44 D2, D4). The no-grade words of 19 Sept and the ladder's row order stay; what is cured is what made the
  // no-grade words appear where a grade stands in the library, and two places where the text stood wrong. Each is the caller's word to lib/takhrij.js and to
  // lib/policy/takhrij-disclosure.js: neither reads a switch.
  //   TG (T1) a grader's own entry is read where its SOUND ruling does not stand first: two shapes, each right on sixty entries of sixty (lib/takhrij.js
  //     rulingInEntry; the evidence CU-09-T1-SAMPLE.txt). A weak ruling on a star line is not read (it missed twice), nor a list's ruling in brackets (once).
  //   TQ (T2) the brackets at the hadith's end stand after the closing mark where a stop stands inside it (hadithEndAfter `pastStop`).
  //   TT (T4) the note that a grade is not from the takhrij books is not written where a cited row of the reply is of a book of the ladder.
  TG: Object.freeze({ row: 'CC45_T_GRADE', on: true }),
  TQ: Object.freeze({ row: 'CC45_T_QUOTE_END', on: true }),
  TT: Object.freeze({ row: 'CC45_T_TAIL', on: true }),
  // CC45 L (2026-12-27): THE WRITER'S LOAD (CC44 D9), BUILT AND OFF: only "on", "true" or "1" turn it on, and the lead decides that on its measure.
  //   LE an encyclopedia row is handed to the writer as the window the judge was shown, in the article's own letters, with what the article holds around it, up to
  //     the letters of a library passage (LIB_MAX_CHARS_PER_HIT_CEILING); never a row with the owner's tag, never one the judge was shown whole.
  LE: Object.freeze({ row: 'CC45_L_ENCYC_TRIM', on: false }),
  // CC46 K (2026-12-27): A MARK OF OURS NEVER REACHES THE READER. MEASURED (LIVE35 Q1; P0b of the order): the writer closed one mark round two numbers and
  // two words, and the seats that take our marks out read digits and separators alone: it went to the page and counted as no citation. KM: on a turn
  // that handed the writer numbered rows, on both roads and in every band, a double bracket on one line with a digit in it is read as the mark it
  // is (lib/own-marks.js): removed whole, the numbers in it that are rows handed counted as cited. Off: as before.
  KM: Object.freeze({ row: 'CC46_K_MARKS', on: true }),
  // CC46 W (2026-12-27; the owner's word of 27 Dec 17:54 Kuwait): THE TWO SENTENCES. MEASURED (LIVE35 Q1; CC46-evidence/P0b-W.txt): the opening sentence asked
  // for one whole ruling and said nothing of texts that differ or of the case as the reader described it, and the reply opened on another asker's case;
  // the brief setting's sentence named no number and its replies were as long as the scholar's. OB: W1B is written in the place of W1; BB: W5B in the place of
  // W5 -- the same turns, the same numbers among the rules, the same conditions (lib/cc46-lines.js; bw2OwnerLines). Off: the sentence of before.
  OB: Object.freeze({ row: 'CC46_W_OPENING', on: true }),
  BB: Object.freeze({ row: 'CC46_W_BRIEF', on: true }),
  // CC46 F (2026-12-27): THE SHARES OF AN INHERITANCE ARE WORKED OUT BY CODE. MEASURED (LIVE35 Q3): a husband, a daughter and a father; no code worked the shares
  // out, and the older road's writer told the reader the father takes a sixth and that nothing is left, where he takes a sixth and the rest. SH: on an adult's
  // written question that lib/bw2-scope.js asksEstateDivision reads and every word of which lib/estate-reply.js accounts for, the server's table goes out first
  // (lib/estate-shares.js), the writer is told it (FLINE), and a sentence of the writer's that gives an heir another share or number is not sent. Off: as before.
  SH: Object.freeze({ row: 'CC46_F_SHARES', on: true }),
  // CC46 C (2026-12-27): A PARAGRAPH'S OWN CARD COMES FIRST. MEASURED (LIVE35 Q11; CC46-evidence/P0b-C-CARDS.txt): a card held back by the one-a-paragraph rule
  // took a place of the turn's twelve while it waited, so a later paragraph's own card found the places taken by cards that stood nowhere yet. OC: a card takes
  // its place when it is sent; what waits is given the places left at the end, first the sources with no card on the reply (lib/bw2-units.js). Off: as before.
  OC: Object.freeze({ row: 'CC46_C_CARDS', on: true }),
  // CC46 G (2026-12-27; CC45-evidence/CU-09-T1-EFFECT.txt, CC46-evidence/G-GRADES.txt): two words on one hadith's grade. GT: graders who differ between
  // "sound" and "good" are both named in the hadith's brackets, where the no-ruling words stood; OG: the no-ruling words are not written where the unit
  // itself states a grade for that very hadith from a row it cites. Off: the brackets of before.
  GT: Object.freeze({ row: 'CC46_G_TWO_GRADERS', on: true }),
  OG: Object.freeze({ row: 'CC46_G_OWN_GRADE', on: true }),
  // CC46 A: "and he mentioned that" with nobody named is checked against the man told of before it, by the cited rows' own fields (lib/bw2-units.js
  // saidOfAnother; CC46-evidence/A-SUBJECT.txt); off, such a unit goes out whoever's page it rests on.
  SB: Object.freeze({ row: 'CC46_A_SUBJECT', on: true }),
  // ---- ORDER CC47-THIRD-ROUND (2026-12-27): the third round after the lead measured 69d8e1f3 on the preview (LIVE36). Each cure has its own switch. With every one of them
  // off the turn is the turn of 69d8e1f3, in what the reader is sent and in every request sent to a model. The owner's sentences are lib/cc47-lines.js, taken from the
  // order file by code and pinned by sha256 (guards/speed-bw2-guard.cjs, rows CC47-LINE-*).
  // CC47 R: EACH SHARE OF AN ESTATE SAYS WHY, AND NO MODEL IS ASKED FOR IT. Where part F of CC46 serves (SH), each row of the server's table carries the owner's sentence
  // for the rule that gave the share (lib/estate-shares.js hands the rule out), one who takes nothing names who shuts him, and the turn closes under the block: no
  // writer, no search, no reviewer (api/ask.js). The question's reader takes two words more (lib/estate-reply.js). Off: the table and the writer of before.
  RR: Object.freeze({ row: 'CC47_R_REASONS', on: true }),
  // CC47 L: A REPORT TOLD WITHOUT QUOTATION MARKS STANDS OR FALLS AS ONE: what answers a question told in it goes out with it or is held with it (lib/bw2-units.js
  // answersTheReport and `heldAsking`; CC47-evidence/L-MEASURE.txt). Off: its last unit goes out alone where its beginning was held.
  LR: Object.freeze({ row: 'CC47_L_LEANS', on: true }),
  // CC47 N: A VERB WITH NO NAME GETS ITS MAN'S NAME. "And he also said in another fatwa:" is an opening with nobody named, and where the rows of such a unit are one man's
  // and the man named before it is another, his name is written after the verb; where that is in doubt part A's rule stands (lib/bw2-units.js namelessToItsWords, sayerToWrite;
  // CC47-evidence/N-MEASURE.txt). It works with SB: with SB off nothing is read before a unit and no name is written. Off: part A alone, as CC46 left it.
  NS: Object.freeze({ row: 'CC47_N_NAME', on: true }),
  // CC47 B: THE BRIEF SETTING, on the turn CC45 acts on and where the reading named no length (the conditions of the owner's sentence). BL: his new sentence W5C in the place of
  // W5B (with BB off the sentence is W5, as before). BR: the writer is handed at most two rows of one sayer and twelve in all, best first (bw2BriefRows). BC: after four
  // paragraphs a further one goes out only where it brings a man or a work not yet cited, and never more than six (lib/bw2-units.js, `briefCeiling`). CC47-evidence/B-MEASURE.txt.
  BL: Object.freeze({ row: 'CC47_B_LINE', on: true }),
  BR: Object.freeze({ row: 'CC47_B_ROWS', on: true }),
  BC: Object.freeze({ row: 'CC47_B_CEILING', on: true }),
  // ---- ORDER CC48-CLOSE (2026-12-28): what made CC47 fit to land. Each cure has its own switch. With every one of them off the turn is the turn of 6f6bc8f6, in what the
  // reader is sent and in every request sent to a model. No word said to a model is in this order.
  // CC48 V: under the ceiling of the brief setting (BC) a fifth or sixth paragraph goes out also where it names a school no paragraph sent so far has named (lib/bw2-units.js
  // paraNamesSchool; CC48-evidence/V-MEASURE.txt). It works with BC: with BC off there is no ceiling. Off: only a man or a work not yet cited opens a place, as CC47 left it.
  BV: Object.freeze({ row: 'CC48_V_SCHOOLS', on: true }),
  // CC48 S: of the rows of the brief setting (BR) the best row of each senior scholar the kept rows carry is handed to the writer, as the best row of each school is
  // (lib/before-writing-v2.js bw2BriefRows; CC48-evidence/S-MEASURE.txt). It works with BR. Off: a senior scholar's rows stand or fall by the judge's order alone.
  BS: Object.freeze({ row: 'CC48_S_SENIOR', on: true }),
  // CC48 L: the owner's five sentences of 28 December for the rows of a divided estate that had no reason or not quite their own (lib/estate-shares.js `closer`, lib/cc48-lines.js;
  // CC48-evidence/L-MEASURE.txt). It works with CC47_R_REASONS. Off: the father's bare sixth has none, and the other four carry CC47's sentence.
  RL: Object.freeze({ row: 'CC48_L_LINES', on: true }),
  // CC48 W (the addendum): a verb with nobody named and words between it and its particle or its colon ("and he said in another place that") is read as the openings of CC46_A and
  // CC47_N are: where its page is another man's than the last one told of -- the box's man too -- the name is written where CC47 N's proof stands, else the unit is held; where the words
  // between point back ("he argued for that by") it is held and never named (lib/bw2-units.js namelessWithWords; CC48-evidence/W-MEASURE.txt). It works with CC46_A_SUBJECT.
  NW: Object.freeze({ row: 'CC48_W_WHOSE', on: true }),
  // CC48 M (the addendum): (i) a sentence held for want of a mark, and for that alone, waits for the next mark of its own paragraph and is judged on the rows of that mark that carry it;
  // (ii) what follows a held sentence that named a school, a man or a work does not go out as nobody's: it is held with it until a sentence names its own holder, and in the next
  // paragraph too where that cites the same row, under the same school in it (lib/bw2-units.js holdersNamed, settleMarks; CC48-evidence/M-MEASURE.txt).
  MP: Object.freeze({ row: 'CC48_M_MARK', on: true }),
  // CC48 X (the addendum): the server's line that no text was found for a school, and the writer's own bare one, are not sent where a kept row of the turn holds that school's view -- the
  // encyclopedia, a book of comparison or its own book that names it, or its own book; nothing is said then and it is counted (lib/bw2-units.js schoolsInRows; CC48-evidence/X-MEASURE.txt).
  XA: Object.freeze({ row: 'CC48_X_ABSENT', on: true }),
  // CC48 C (the addendum): the six paragraphs of the brief setting are counted as the reader has them: a card breaks the writer's paragraph, and what stands under it is one more
  // (lib/bw2-units.js cardBreaks; CC48-evidence/C-MEASURE.txt).
  BX: Object.freeze({ row: 'CC48_C_SIX', on: true }),
  // CC48 H: a chain of narrators that stands on the cited page word for word is the page's own words: not refused, not taken out (lib/takhrij-lock.js chainOnPage; CC48-evidence/H-MEASURE.txt).
  HI: Object.freeze({ row: 'CC48_H_CHAIN', on: true }),
  // CC48 R2 (the owner, 28 Dec 2026): BUILT AND OFF, as LE above: only "on", "true" or "1" turn it on. The reasons of the inheritance shares (CC47 R, CC48 L) are not shown to a reader until a sitting of
  // their own chooses the books of each school. Off: the table, its base, who takes nothing by name, the verses, and no model asked; on: the rows with their reasons (lib/estate-reply.js).
  RS: Object.freeze({ row: 'CC48_R2_SHOWN', on: false }),
  // ---- ORDER CC49-SENIORS (2026-12-28): the word of each senior scholar is asked of the store by his name, and the holes CC48 measured are closed. Each cure has its own switch.
  // With every one of them off the turn is the turn of ce839a16, in what the reader is sent and in every request sent to a model or to a service. No word said to a model is in this order.
  // CC49 A: beside the general search of the fatwa store, in the same tick, one search each of the store ids of the owner's roster, the question whole, his records alone; at most two of
  // each that pass the store search's own test of relevance and stand not among the rows already shown go to the judge in a request of their own (lib/before-writing-v2.js
  // startBw2Seniors, bw2SeniorRows; CC49-evidence/A-MEASURE.txt). An adult's written religious turn of one question that names no scholar. Off: the general search alone.
  EA: Object.freeze({ row: 'CC49_A_EACH', on: true }),
  // CC49 B1: under the six paragraphs of the brief setting a place of those after the first four is kept for each senior scholar whose row was handed to the writer and whom no paragraph has
  // named, in the judge's order; what gives him its place waits for him and goes at the end where he was not told of (lib/bw2-units.js lineHead). Off: CC48 C's count.
  EP: Object.freeze({ row: 'CC49_B_PLACE', on: true }),
  // CC49 B2: a held sentence whose last clause opens on its holder and tells what he holds named him too, and what follows it is held with it (lib/bw2-units.js lastOpeningClause). Off: its
  // opening clause alone, as CC48 M reads it.
  EH: Object.freeze({ row: 'CC49_B_HOLDER', on: true }),
  // CC49 C: an encyclopedia row handed to the writer always holds the passage the judge kept it on, whole, with the paragraph before it and the one after it; what it held beside it stays as far as
  // the row's own length today goes (lib/before-writing-v2.js bw2EncycPassages; CC49-evidence/C-MEASURE.txt). An adult's written religious turn of one question. Off: the row's own text.
  EW: Object.freeze({ row: 'CC49_C_PASSAGE', on: true }),
  // ---- ORDER CC50-SOURCES (2026-12-28): a card holds the sentence it stands under, and the rulings of the Irwa are read whole. Each cure has its own switch. With every one of them off the
  // turn is the turn of b186728a, in what the reader is sent and in every request sent to a model or to a service. No word said to a model is in this order but the one line of part D.
  // CC50 A: under a row of the encyclopedia stand passages of its own article alone; a passage of another article that the question's words brought goes under its own article, in a row of
  // its own with that article's volume on its card, and the place it leaves is filled from the row's own article (lib/encyclopedia-own.js, lib/before-writing-v2.js ownArticlePositions;
  // CC50-evidence/A-MEASURE.txt). An adult's written religious turn of one question. Off: what the search brings stands under the row, whatever article it is of.
  AO: Object.freeze({ row: 'CC50_A_OWN_ARTICLE', on: true }),
  // CC50 D (addendum 1, the owner's word of 28 December 2026): on a written turn of two or three parts the rows of a senior scholar carry the owner's tag and stand first among their own
  // part's rows, and the owner's line for such a turn is said once (lib/cc50-lines.js; lib/before-writing-v2.js bw2SeniorsFirstByPart; CC50-evidence/D-MEASURE.txt). A turn that names a
  // scholar, a tafsir turn, a turn of work beside a question and a turn of four parts or more: as before. Off: a turn of parts is the turn of b186728a.
  PS: Object.freeze({ row: 'CC50_D_PARTS', on: true }),
  // CC50 U (addendum 2): an asked school the answer has not told is given the page's own sentence, where the answer told another school from beside it (lib/cc50-school.js; CC50-evidence/U-MEASURE.txt).
  // Where the ledger's line is kept off by CC48 X alone (CC48_X_ABSENT). Off: it is counted as before.
  CU: Object.freeze({ row: 'CC50_U_ASKED', on: true }),
  // CC50 K (addendum 2): a card is read against the whole sentence, as before, and where that brought none, when the answer has ended, against the stretch of the sentence that its row's own mark
  // closes (lib/bw2-units.js markedStretches; CC50-evidence/K-MEASURE.txt). An adult's written religious turn of one question. Off: against the whole sentence alone.
  CK: Object.freeze({ row: 'CC50_K_CLAUSE', on: true }),
  // -- ORDER CC51-TRUE-SENTENCES (2026-12-28) --
  // S: a credit to a scholar and his card are read against what he ruled in his ANSWER: the asker's words may show what the matter is, never what the man ruled (lib/cc51-ruled.js; CC51-evidence/S-MEASURE.txt). Every
  // reader's turn: a man told the opposite of his answer is wrong for all of them. Off: the question and the answer are read as one text, as before.
  SA: Object.freeze({ row: 'CC51_S_ANSWER', on: true }),
  // C: the encyclopedia's worker is asked for when an adult's request is read, and is waited for further, alone, where it is still opening at the gather's limit; the line says in a closed word that a turn went
  // on without it (lib/before-writing-v2.js wakeEncyclopedia, encyclopediaMoreMs; api/ask.js).
  RY: Object.freeze({ row: 'CC51_C_READY', on: true }),
  // C, its second half, OFF until it is switched on: the same wait where the worker opened inside this gather and its first answer is what is late. The order gives an open worker no wait; the measure and the word are the lead's.
  RZ: Object.freeze({ row: 'CC51_C_FIRST_ANSWER', on: false }),
  // H: a heading held for the want of a source mark alone waits for its section and goes out with the first sentence under it that bears it out: whom it names is named there, what it states is stated there (lib/cc51-heading.js).
  HB: Object.freeze({ row: 'CC51_H_HEADING', on: true }),
  // B: a book named as the source is carried by a cited page of the encyclopedia of that name, or by a cited row whose text names it beside the man and the words the sentence gives it (lib/cc51-book.js).
  BE: Object.freeze({ row: 'CC51_B_BOOK', on: true }),
  // L: a hadith on a line of its own with no mark takes for its citation the row its neighbour cites, where that row holds its words whole (lib/cc51-line.js).
  LH: Object.freeze({ row: 'CC51_L_LINE', on: true }),
  // X: the words looked for in a cited row end where the hadith ends -- not at the takhrij's own bracket, the writer's comment or his next item -- and a book's title in quotation marks is no hadith (lib/cc51-words.js).
  XW: Object.freeze({ row: 'CC51_X_WORDS', on: true }),
  // CC51 T (2026-12-28; lib/cc51-credit.js): a credit to the author of the cited book is carried by that book where it tells the hadith itself, by the narrators the sentence names; and «he told it» is a credit only of a collector
  TC: Object.freeze({ row: 'CC51_T_CREDIT', on: true }),
  // CC51 A2: a passage of the encyclopedia under its own article on the turns CC50 A left as they were: a named scholar, a hadith, a tafsir, two or three questions (needs CC50 A's own row on)
  AT: Object.freeze({ row: 'CC51_A_TURNS', on: true }),
  // CC51 M (addendum 2): the mark naming the page never stands before a question mark, nor inside a telling that goes on after it (lib/bw2-units.js markOwed)
  MQ: Object.freeze({ row: 'CC51_M_MARK', on: true }),
  // R (addendum 1), OFF until it is switched on: the owner's line that the writer does not speak of his gathering (lib/cc51-lines.js). The addendum keeps it off where another line of the writer's
  // instruction tells him the opposite, and rule 4 does (CC51-evidence/R-MEASURE.txt): which of the two stands is the owner's word.
  OL: Object.freeze({ row: 'CC51_R_LINE', on: false }),
  // -- ORDER CC52-SECOND-PASS (2026-12-28) --
  // F: the takhrij's requests for a hadith of the writer's first sentence are sent when its quotation closes, not when the sentence has ended, and the two Sahihs are asked at once and not one after the other
  // (lib/cc52-ahead.js; CC52-evidence/F-MEASURE.txt). An adult's written turn. Off: as before.
  FF: Object.freeze({ row: 'CC52_F_FIRST', on: true }),
  // Q: on a message of two or three questions each senior scholar's own pages are asked for each question, in a queue that keeps the store under sixteen requests at once; the judge's own yes keeps a page, one a man
  // and a question, and it stays under the question it was found for (lib/before-writing-v2.js startBw2PartSeniors; CC52-evidence/Q-MEASURE.txt; needs CC49 A's own row on). Off: the general search alone, as before.
  QS: Object.freeze({ row: 'CC52_Q_SENIORS', on: true }),
  // E: the encyclopedia's sections index is opened from the file that is read as it lies on the disk (lib/encyclopedia-flat.js, lib/data/fiqh-sections.flat.bin): the same rows, order and scores
  // (CC52-evidence/E-MEASURE.txt). Read in the process that opens it. Off, or where that file is not these files': the sections file as before.
  EI: Object.freeze({ row: 'CC52_E_INDEX', on: true }),
  // O: a sentence that opens on what stands before it goes out where the unit just before it in the writer's text did, in the same paragraph, on the same row or another page of the same work that is of the same
  // people; and one whose subject stands right after its verb (lib/cc52-lean.js; CC52-evidence/O-MEASURE.txt). An adult's written turn. Off: as before.
  LO: Object.freeze({ row: 'CC52_O_OPENING', on: true }),
  // I: a hadith whose words are, whole, the words of an entry of Irwa al-Ghalil that runs past the library's passage has the ruling of that entry, read to its end by hand and kept as data (lib/cc52-irwa.js,
  // lib/data/irwa-whole-entries.js; CC52-evidence/I-MEASURE.txt; needs CC45 T1's own row on). An adult's written turn. Off: no ruling is read there, as before.
  IW: Object.freeze({ row: 'CC52_I_IRWA', on: true }),
  // M: a sentence that credits a second man to the fatwa of a first is not held for want of his own page where the scholar's answer -- never the question put to him -- tells of that man in the same words: right after his name, in
  // the same order, with the same denials, and not called unsound (lib/cc52-told.js; CC52-evidence/M-MEASURE.txt). An adult's written turn. Off: held, as before.
  SM: Object.freeze({ row: 'CC52_M_SECOND', on: true }),
  // D: two sentences are no contradiction where the later opens on «the second report» and the earlier on another or says there are two; what a clause only supposes («were it ...») states nothing; and two grades of a hadith the reply
  // gives to two graders, a group too, are two views (lib/cc52-views.js, handed to lib/output-reviewer.js; CC52-evidence/D-MEASURE.txt). An adult's written turn. Off: held, as before.
  DV: Object.freeze({ row: 'CC52_D_VIEWS', on: true }),
  // N: «with Ahmad and Ibn Majah», «with Malik in the Muwatta» name the imam's book of hadith and no school, where the page gives the hadith to him; and a group's bare name that is only the title of what follows («as for the four
  // schools: with the Hanafis ...») asks for nothing more where each school or the man named after it is carried (lib/cc52-names.js; CC52-evidence/N-MEASURE.txt). An adult's written turn. Off: held, as before.
  NM: Object.freeze({ row: 'CC52_N_NAMES', on: true }),
  // -- ADDENDUM 1 TO CC52 (2026-12-29) --
  // W: the man whose view the question asks, where the fatwa store or the registry holds him, is the one asked about, whatever noun stands after «عند» or «قول» in the same clause; and a capture that is no person's name is none
  // (lib/cc52b-asked.js, lib/ask-plan.js `namedMan`; CC52-evidence/W-MEASURE.txt). An adult's written turn. Off: the first capture by its rank, as before.
  WN: Object.freeze({ row: 'CC52B_W_NAMED', on: true }),
  // K: on a message of two or three questions each question still to come keeps its equal share of the turn's twelve cards, as far as it has sources; and two links that read the same are one card
  // (lib/cc52b-shares.js; CC52-evidence/K-MEASURE.txt). An adult's written turn. Off: the places in the order the answer cites, as before.
  KS: Object.freeze({ row: 'CC52B_K_CARDS', on: true }),
  // P: in the brief setting the ceiling of six paragraphs, and the places kept for an asked school and a senior scholar, are each question's own on a message of two or three (CC52-evidence/P-MEASURE.txt). An adult's written turn.
  // Off: such a message has no ceiling, as before.
  KP: Object.freeze({ row: 'CC52B_P_PARTS', on: true }),
  // HT (CC52B H, 2026-12-29): a hadith told as a story has its takhrij in brackets at the end of the telling (lib/cc52b-told.js), and the brackets the library proved of both Shaykhs are not taken off a long hadith
  HT: Object.freeze({ row: 'CC52B_H_STORY', on: true }),
  // -- ORDER CC55 (2026-12-29): the brief setting, the owner's order (28 Dec 2026) --
  // BO: in the brief setting an adult's written question on a ruling, or on how a thing is done, is answered from the first man of the owner's list who has the matter, one ruling (lib/cc55-brief.js). OFF WHERE IT IS NOT
  // SET, unlike the others: the owner sees it on a preview first. Off: no letter of any reply and no request differs.
  BO: Object.freeze({ row: 'CC55_BRIEF_ORDER', on: false }),
  // GR: a man asked for by a request and not by a question ("I want the saying of Shaykh so-and-so on ...", "give me his view of ..."), or set before the question ("so-and-so, what did he say of ...?"), is the man asked about
  // (lib/cc52b-asked.js `request`; CC55-evidence/G-MEASURE.txt). An adult's written turn, every setting; where CC52B_W_NAMED is off it asks nothing. Off: such a turn named nobody, as before.
  GR: Object.freeze({ row: 'CC55_G_REQUEST', on: true }),
  // OZ: the owner's line to the writer on a turn of one question whose man is chosen (lib/cc55-lines.js; CC55-evidence/C-MEASURE.md holds the other rules that say the opposite). It can stand only where CC55_BRIEF_ORDER is on.
  OZ: Object.freeze({ row: 'CC55_C_LINE', on: true }),
  // -- ADDENDUM 1 TO CC55 (2026-12-29), after the lead's five asks on the preview (LIVE41) --
  // R1: a told hadith whose book the text names right after the telling ("narrated by Muslim", "agreed upon") has no brackets beside that name (lib/cc52b-told.js namedAfter; CC55-evidence/R1-MEASURE.md). Where CC52B_H_STORY is off it does
  // nothing. Off: the book was named twice, as before.
  R1: Object.freeze({ row: 'CC55_R1_ONCE', on: true }),
  // R2: a ruling is not lost to a misreading of its first words, to the lead-in above it or to one name of the credit that closes it, and its proof does not go out before it (lib/cc55-ruling.js; CC55-evidence/R2-MEASURE.md). Off: as before.
  R2: Object.freeze({ row: 'CC55_R2_RULING', on: true }),
  // R3: before one man of the owner's list is chosen, one short look at the direct pages of the first three: is each the matter asked of, or does its ruling rest on a state the asker did not tell (lib/cc55-case.js;
  // CC55-evidence/R3-MEASURE.md)? OFF WHERE IT IS NOT SET: its instruction is given to no model before the lead has read it. It can act only where CC55_BRIEF_ORDER is on.
  R3: Object.freeze({ row: 'CC55_R3_CASE', on: false }),
  R5: Object.freeze({ row: 'CC55_R5_NAMED', on: true }), // CC55 R5: where one man is asked for by name in the brief setting and his page is direct, another's page that is kept and not direct is not handed to the writer
  T2: Object.freeze({ row: 'CC55_T2_ALONE', on: true }), // CC55 T2: no heading goes out with nothing under it but the reader's chips, and none is lost that has a lower heading and its text under it
  T7: Object.freeze({ row: 'CC55_T7_OPPOSITE', on: true }), // CC55 T7: a sentence whose own page says the opposite of it, or says it of another school, does not go out as it is
  // -- ADDENDUM 6 TO CC55 (2026-12-29), after five asks of the brief order on the preview (LIVE43) --
  // HN: a man's name on what he ruled in the very page cited, in other words than the page's, is his (lib/cc55-own.js): the sentence is not held for it. An adult's written turn, every setting. Off: as before.
  HN: Object.freeze({ row: 'CC55_U1_NAMED', on: true }),
  // CX: where one man answers in the brief setting, a paragraph that opens on a case of its own ("if she is pregnant", "as for the pregnant woman, hers is ...") is not the one that falls for want of a place. Off: as before.
  CX: Object.freeze({ row: 'CC55_U2_EXCEPT', on: true }),
  // ER: on a preview alone, the asker's own stream carries what the release held and did not send, and the writer's whole text (lib/cc55-ear.js): an event the app does not show. In production it is never open, whatever this row says. Off where it is not set.
  ER: Object.freeze({ row: 'CC55_U5_EAR', on: false }),
  // HA: who asks for hadiths on a matter is handed the hadith books' own pages on it, told the hadiths alone, one to a line, and no count of paragraphs is laid on them (lib/cc55-hadiths.js; CC55-evidence/T4-MEASURE.md). An adult's written
  // turn, every setting. A single hadith's standing, a chapter by its name, hadiths with their explanation and a request that names a scholar go as they went. Off: as before.
  HA: Object.freeze({ row: 'CC55_T4_HADITHS', on: true }),
  // T5: where a hadith's brackets would say that no ruling was found, al-Albani's ruling on that very hadith of the Sunan, read under its number (lib/cc55-grades.js; CC55-evidence/T5-MEASURE.md). An adult's written turn.
  T5: Object.freeze({ row: 'CC55_T5_GRADES', on: true }),
  // BN: where one man answers and nothing of what the writer wrote could go out, his own page opens as a stored fatwa does (REPORT-CC55, price 4). Works with CC55_BRIEF_ORDER. Off: the word that no text was found.
  BN: Object.freeze({ row: 'CC55_N_NET', on: true }),
  // OT: the owner's line that the ruling is told once (lib/cc55-lines.js CC55_ONCE). OFF until he accepts it.
  OT: Object.freeze({ row: 'CC55_O_ONCE', on: false }),
  // K8 (CC56, the owner on 31 Dec 2026): the two sentences of the server that named a mufti -- the second closing line of a measured referral (lib/policy/referral-tail.js) and the counsel on a request the app does not
  // help with (lib/policy/impermissible-request.js) -- carry the order's own letters: "a scholar", and "I do not give fatwas". Every band, written and spoken. Off: the letters of before.
  K8: Object.freeze({ row: 'CC56_K8_WORDS', on: true }),
  // K6 (CC56): the owner's opening sentence (W1B, lib/cc46-lines.js: "open on the ruling of the case as the asker described it ...") is said on a "detailed" turn too, under the very conditions it has in the default
  // setting (the turn the order CC45 acts on; no box that opens the reply; no named man without a text; no one-ruling turn; CC45_W_OPENING and CC46_O on). "Scholar": not said. Off: the detailed request of before, letter for letter.
  K6: Object.freeze({ row: 'CC56_K6_DEEP', on: true }),
  // K5A (CC56, the owner on 31 Dec 2026: the brief setting tells one ruling and never the disagreement): on a turn where the brief order chose a man (one ruling is told), the lines of the writer's request that ask for two
  // views are not sent: rule 13 (two views of the very matter, view by view), rule 9 (the views, where the asker asked for them) and the line of the four schools (22, or the older one). Works with
  // CC55_BRIEF_ORDER. Every other turn: letter for letter. Off: the request of before.
  K5A: Object.freeze({ row: 'CC56_K5_RULE13', on: true }),
  // K5B (CC56, the owner on 31 Dec 2026: the brief setting never shows the disagreement): on a turn where the brief order chose a man, a unit that ONLY tells that the scholars differ -- no ruling of his in it,
  // no word that prefers a saying, no view told of anybody -- is held (lib/cc56-dispute.js; the hold's reason is the group's, as most of them are held today). A unit that holds his ruling beside the
  // disagreement is not held. Works with CC55_BRIEF_ORDER. Off: such a unit is read as before.
  K5B: Object.freeze({ row: 'CC56_K5_HOLD', on: true }),
  // CC56 K4 (2026-12-31): A HEADING OR A LABEL LINE IS NOT JUDGED ALONE. MEASURED (CC56-evidence/K4-MEASURE.md; the 308 captured replies, each in its own setting): 21 lines of that kind were held while text under them
  // went out -- 19 for the want of a mark, and by three doors: the line was read against the FIRST unit under it before that unit was judged, and only by that unit's words (a school's label over the school's own book, which
  // names no school, was dropped); a line that waited above a lower one fell when the lower one went out; and the ordinals of headings behind a mark of heading or of bold were never counted, so 8 replies showed "third"
  // with no "second". Now such a line waits for the units under it, up to the next line of its own kind, and is read against the first of them that GOES OUT: a school it names is told where that unit names it or cites that
  // school's own book or a page that says it under that school; a man it names, where the unit names him or cites a row whose sayer he is. A higher line that waited above it is read the same way and goes out before it.
  // Where nothing under it goes out it is held, by the reason of before. The ordinals behind a mark are numbered in sequence, each kind of mark by itself. Off: as before (CC51 H, CC55 T2).
  K4: Object.freeze({ row: 'CC56_K4_HEADS', on: true }),
  // K10 (CC56, the owner on 31 Dec 2026): the brackets of a hadith whose first book of the ladder is the Sahih of Ibn Khuzaymah or the Sahih of Ibn Hibban, where no grader of the
  // ladder ruled and the brackets would say "<the collector> . no ruling found", carry the book alone, in the order's own letters (lib/takhrij-ladder.js SAHIH_ALONE). Where a grader ruled,
  // and for every other book: the table as it is. Every band, written and spoken; both seats that ask the takhrij. Off: the brackets of before.
  K10: Object.freeze({ row: 'CC56_K10_SAHIH', on: true }),
  // K1 (CC56, 2026-12-31): a list card (<steps>) of the writer's is put back as its title and its items, each item on a line of its own with a list mark, so that the release judges, holds and
  // names each as it does an item of a plain list (lib/before-writing-v2.js bw2StepsItems, handed to the cutter beside CC28 T3's reading of a board that is one table). NARROWED BY ITS MEASURE
  // (CC56-evidence/K1-MEASURE.md): an adult's written turn of the religion's road on which no ceiling of paragraphs is laid (the detailed and the scholar settings); a card with no row mark,
  // and a card that quotes a text, stay one unit. Off: every list card is one unit, as before.
  K1: Object.freeze({ row: 'CC56_K1_ITEMS', on: true }),
  // K2 (CC56, 2026-12-31), its part (c) alone: the name the release writes after a dash (the source mark of 6 Nov; CC55 U4's name of the man) is not written after a unit that is the writer's own remark -- his own search
  // that missed, or "between what ... and what ..." over two pages (lib/bw2-units.js isOwnRemark; the rule was written before the count over the 308: six names, each read). The sentence itself is never held by this part.
  // An adult's written turn. Off: the names of before. (Parts (a) and (b) were measured and not shipped: CC56-evidence/K2-MEASURE.md.)
  K2: Object.freeze({ row: 'CC56_K2_NAME', on: true }),
  // ---- ORDER CC57 (2027-01-01): what the live preview of CC56 showed on 1 January. Off: for that cure the head is f20996cf.
  // C57G: a word of the question opens a gate of the brief setting only where it speaks of THE ANSWER ASKED FOR ("in brief", "what did the scholars say", "give me a hadith", "in which book"), and not where it is a word of
  // THE MATTER ("divorced her in one word", "the food of the People of the Book", "talking with my fiancee", "a disagreement with my wife") or a bare address to the one who answers ("your eminence the shaykh, what is the
  // ruling of ..."). The word is read by the frame it stands in (lib/cc57-matter.js; lib/cc55-brief.js briefOpenByWords, its `matter` option); where the frame cannot tell, the gate opens as before. It only ever shuts a gate
  // the words opened. Measured on 2,740 questions (CC57-evidence/G-MEASURE.md). An adult's written turn in the brief setting, where CC55_BRIEF_ORDER is on. Off: the gates of before, letter for letter.
  C57G: Object.freeze({ row: 'CC57_G_MATTER', on: true }),
  // C57BQ, C57BL, C57BA (ORDER CC57 part B): a true saying held though the row cited is the man's own -- three causes of FORM (lib/cc57-names.js).
  // C57BQ: "he was asked: ...?" with no mark is one unit with the answer after it on its line, where his fatwa holds both. off: the units of before.
  C57BQ: Object.freeze({ row: 'CC57_BQ_ASKED', on: true }),
  // C57BL: a sentence with no mark that opens on a label of four words at the most ("Ibn Baz: ...") is one unit with the sentence after it on its line, where the row holds both. off: the units of before.
  C57BL: Object.freeze({ row: 'CC57_BL_LABEL', on: true }),
  // C57BA: what the review read as a name is an adverb or "bi-...-ha", right after the verb of the man who is the sayer of a cited row, and his row carries the sentence. off: held as before.
  C57BA: Object.freeze({ row: 'CC57_BA_ADVERB', on: true }),
  // C57B2 (ORDER CC57 addendum 1, part B2; 2027-01-02), OFF where it is not set: A NAME THAT HOLDS «آل» IS READ WHOLE. The review's relative-clause frame («... ما رجحه الشيخ صالح آل الشيخ ناقلاً أن ...») is the one seat
  // that cut a name of the form "given name, آل, family" (CC57-evidence/B2-MEASURE.md): it read «الشيخ صالح», another man's name, and LIVE47's third question lost the ruling-first opening of its detailed answer with three
  // men's sayings in it. The name's end alone moves, only where a credit was read before and only where the credit goes on after the name. BUILT, MEASURED, LEFT OFF: on, Q3 goes out whole and the 308 do not change; but of
  // eight made false sayings of the form it touches (a ruling his own row does not hold, told after his name) two go out that were held by the cut name alone -- the review's test of support passes them, as it passes two
  // of four of the same sentences laid on a man with no «آل» today. The order's rule: not one more. on: the name is read whole on an adult's written turn.
  C57B2: Object.freeze({ row: 'CC57_B2_AL', on: false }),
  // C57C1 (ORDER CC57 part C1): in the brief setting too a list card is read item by item (CC56 K1), and its lines pass the ceiling of paragraphs as the card did: they take no place. off: the card is one unit there.
  C57C1: Object.freeze({ row: 'CC57_C1_BRIEF', on: true }),
  // C57C2 (ORDER CC57 part C2): a source card of another source that goes out ends "the same source as above": the sentence after it, of the source named before the card, carries its name again. off: it carries none, and reads as the card's.
  C57C2: Object.freeze({ row: 'CC57_C2_AFTER', on: true }),
  // C57C3 (ORDER CC57 part C3): a label line that names, by the form of a name (a lineage or kunya particle and its word; the label is the name and little more), a man the roster does not know goes out only over a unit that names him, or that cites a row that is his, that bears his name in its title, or whose page names him -- as CC56 K4 reads a label of a man of the roster. off: it goes out over any unit.
  C57C3: Object.freeze({ row: 'CC57_C3_LABEL', on: true }),
  // C57C4 (ORDER CC57 part C4), OFF where it is not set: CC56 K2 (a) where the row's card is on the reply -- the name the release writes after a dash is not written for a row whose card already stands on the reply and whose page fails the card's own test for this unit. The sentence itself is never held by this.
  // LEFT OFF (CC57-evidence/C4-MEASURE.md): on the 308 it moves one name, off a true sentence; on twenty made sentences it takes six names off, and the sentence then stands under the card above it, another page's in most. on, true, 1: it runs.
  C57C4: Object.freeze({ row: 'CC57_C4_NAME', on: false }),
  // C57C5 (ORDER CC57 part C5): K4's three headings, by the measure over the 308 -- a waiting heading is read with "narrations of" as a plain word before a school's name, and a heading of those "outside the four schools" is borne out by a sentence whose own words name no school of the four and name a man. "Discussion of" gave back no heading and is not read. off: the headings of before.
  C57C5: Object.freeze({ row: 'CC57_C5_HEADS', on: true }),
  // C57C8 (ORDER CC57 part C8; CC56's K7): on an adult's written "scholar" turn whose reading asks what is ruled or how a thing is done, and whose question names no school, the four schools' own books are asked (lib/before-writing-v2.js schoolsAsked, gatherBw2 `schoolsAll`); off: a school's book is asked only for a school the question names, as before
  C57C8: Object.freeze({ row: 'CC57_C8_SCHOOLS', on: true }),
});

const OFF_WORDS = Object.freeze(['off', 'false', '0']);
const ON_WORDS = Object.freeze(['on', 'true', '1']);

/** Is this cure on? Unset: its default. An unknown part is off. */
export function cureOn(part, env = process.env) {
  const cure = Object.prototype.hasOwnProperty.call(CURES, part) ? CURES[part] : null;
  if (!cure) return false;
  const word = String(env && env[cure.row] != null ? env[cure.row] : '').trim().toLowerCase();
  return cure.on ? !OFF_WORDS.includes(word) : ON_WORDS.includes(word);
}

/** The table of switches, for the report and the guards: [{ part, row, default }]. */
export function cureRows() {
  return Object.entries(CURES).map(([part, cure]) => ({ part, row: cure.row, default: cure.on ? 'on' : 'off' }));
}
