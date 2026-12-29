// guards/telemetry-text-guard.cjs — the reader's question is not an operational field.
//
// THE OWNER DECISION THIS ENFORCES. The text of a user's question is never recorded: not raw and
// not normalised. A plain digest is not a compromise here — a question is a short string from a
// small space, and an unkeyed hash of one is the question to anybody holding a wordlist. CORRECTED
// 2026-10-15 (ITEM O1 / 91, brain-line; the owner's decision b): the one fingerprint allowed is the
// answer log's `fp` — an HMAC-SHA256 under ANSWER_LOG_KEY, a keyed fingerprint and not the text,
// omitted when the key is absent (lib/answer-log.js); section F below holds the log's sink. lib/ledger/seam.js already says it in words over its own counts line («COUNTS AND
// CODES ONLY. No question, no answer, no page text, no reader identity»); this gate is what
// makes the same sentence true of the handler's stdout, where it was NOT true until today.
//
// WHAT WAS ACTUALLY LEAKING, and what this gate would have caught:
//
//   * [free-brain/turn]        `queries`      — every search string the planner derived from the
//                                              question, i.e. the question reworded, once per turn.
//   * [hybrid-deen]/[stored-deen] `resolvedTopic`, `query`, `queries` — its subject and the same
//                                              rewording, on the religious path.
//   * [claim]                  `subject`      — up to twelve words lifted VERBATIM out of the
//                                              question by claim-gate. Found by sweeping, not by
//                                              being pointed at; no guard read it, so nothing but
//                                              a sweep was ever going to find it.
//
// HOW IT DECIDES, AND WHY IT IS TWO RULES AND NOT ONE. Neither half is sufficient alone:
//
//   RULE A — DENIED SOURCES. No console call on a delivery path may mention an expression that
//   carries reader text. This is matched on the EXPRESSION, so renaming the field defeats
//   nothing: `q2: storedOut.searchQuery` fails exactly as `query: storedOut.searchQuery` did,
//   and so does `[storedOut.searchQuery]` inside an array, because the sweep reads the whole
//   argument subtree rather than a list of top-level keys.
//
//   RULE B — AN EXPLICIT ALLOW-LIST OF FIELD NAMES. Every object key printed on a delivery path
//   must be named below. Rule A can only deny expressions somebody already thought of; Rule B
//   fails on a field nobody has reviewed yet, whatever it is built from. It is deliberately
//   inconvenient: adding a telemetry field costs a line here, and that line is the review.
//
// WHAT THIS GATE DOES NOT PROVE. It is a SOURCE sweep, not a live capture: it proves no delivery
// handler WRITES a denied expression into a log call, not that some value reached stdout in a
// production request. A runtime capture would need the whole api/ask.js harness (a stub key, a
// founder token, a stubbed day-cap store) and would then only observe the fixtures it was given.
// The one runtime tooth here is section D, which drives the real payload builder that a static
// reader cannot see into.
'use strict';

const fs = require('fs');
const path = require('path');
const { harness } = require('./output-reviewer-mutant-lib.cjs');
const scan = require('./telemetry-scan-lib.cjs');

const { ok, finish } = harness('telemetry-text');
const REPO = path.resolve(__dirname, '..');
const API_DIR = path.join(REPO, 'api');

// The delivery paths: every request handler the platform can route to.
const DELIVERY_FILES = fs.readdirSync(API_DIR).filter((f) => f.endsWith('.js')).sort();

// ── RULE A ────────────────────────────────────────────────────────────────────
//
// Expressions that carry the reader's own words. Each is anchored on the producing identifier
// rather than on a field name, because the field name is the part a refactor changes.
const DENIED_SOURCES = [
  { re: /\bsearchQuery\b/, why: 'the query the planner derived from the question' },
  { re: /\bsearchQueries\b/, why: 'the same, as a list' },
  { re: /\bresolvedTopic\b/, why: 'the subject of the question, in the reader words' },
  { re: /\bcurrentQuestion\b/, why: 'the question itself' },
  { re: /\bquestionText\b/, why: 'the question itself' },
  { re: /\bclaimSubject\s*\.\s*subject\b/, why: 'twelve words lifted verbatim from the question' },
  { re: /\bclaimSubject\s*\.\s*phrase\b/, why: 'the quoted span of the question' },
  { re: /\.\s*query\b/, why: 'a per-tool search string, i.e. the question reworded' },
  { re: /(^|[^A-Za-z_$.])queries\b/, why: 'the question reworded, once per variant' },
  { re: /\bbody\s*\.\s*messages\b/, why: 'the raw turn array' },
  { re: /\bplan\s*\.\s*topic\b/, why: 'the question with only its frame stripped' },
  { re: /\bnormalizeArabic\s*\(/, why: 'a normalised form of reader text is still reader text' },
];

// ── RULE B ────────────────────────────────────────────────────────────────────
//
// Every field name a delivery path may print. Opaque identifiers, counts, flags, and fixed
// vocabularies only. A name arriving here without a reason is the failure this list exists for.
const ALLOWED_FIELDS = [
  // CC21 F3 -- [turn], the turn's one decision line. `said` and `parts` are the reading's own closed words for the turn (TURN_KINDS,
  // PLAN_KINDS, 'mixed', 'none'); `witness` is the second witness's closed word or that it was silent or failed; `witnessMs` is a
  // number. None of the four can hold a word of the reader's.
  'said', 'parts', 'witness', 'witnessMs',
  // CC22 W3 -- the same line. `asked` is a COUNT, how many times the witness was asked. `replies` is one closed word for each: the shape of
  // the reply that came (lib/front-sorter.js REPLY_SHAPES), or how the call ended without one (the provider's status and closed type, 'timeout',
  // 'failed', 'cancelled'). The reply itself can quote the reader and is never printed: guards/request-plan-guard.cjs CC22-e drives it.
  'asked', 'replies',
  // Numeric counts, milliseconds, billed tokens, and a closed numeric fallback code.
  'rerank_used', 'rerank_ms', 'rerank_units', 'rerank_fallback_code', 'rerank_timeouts', 'rerank_errors',
  // ع-٤٩ — 'books' is a COUNT: `bookCards.length` on [free-brain/cited-delivery], the number of
  // library attribution chips one reply drew. An integer beside the existing 'cards'; there is no
  // string in it, and nothing about it is derived from anything the reader typed.
  'action', 'adapters', 'ageFloorOutcome', 'band', 'books', 'braveSearch', 'budgetEnvironment',
  'budgetReason', 'candidates', 'card', 'cards', 'carried', 'citationRetries', 'cited',
  'contentModes', 'corpusCalls', 'count', 'degraded', 'deliveredStop', 'destructive', 'domain',
  'dropWhole', 'dropped', 'droppedSentences', 'duplicate', 'elapsedMs', 'emitted', 'enabled',
  // ١١١/٣ — 'examined' is a COUNT: `targets.length` on [takhrij], how many of the answer’s
  // quoted matns were actually looked up after the cap. An integer beside 'found' and 'dropped',
  // which are already here; there is no string in it, and nothing about it is derived from
  // anything the reader typed. The other three names that line prints — found, dropped, emitted
  // — were already reviewed onto this list and are not re-approved here.
  'entity', 'evidence', 'examined', 'fatwaLate', 'fatwaMembers', 'fatwaSearch', 'fatwaSearchMs', 'fatwaScholars', 'fatwaStatus', 'fatwaTotal', 'fatwaVerifyMs',
  'flag',
  'flips', 'footer', 'found', 'hasDescriptor', 'host', 'hosts', 'ibnBazTotal', 'id',
  'injectionMarkers', 'intent', 'judged', 'kept', 'khilafFromOpinions', 'kind', 'lexicalRoute',
  'liveFetch', 'markers', 'matched', 'minuteMissing', 'mode', 'model', 'modelCalls', 'noUrl',
  'officialDomain', 'open', 'opinionCount', 'outcome', 'overCap', 'pages', 'path', 'persons',
  'pointerCards', 'policyEnabled', 'policyVersion', 'probed', 'problems', 'providerCalls',
  'publicFetch', 'publicSearch', 'publishers', 'purpose', 'reason', 'relation', 'removed',
  // fixed role enum for a removal event; currently only 'removed_person', never reader identity.
  'repaired', 'requested', 'requestedDepth', 'resolvedScholar', 'retrievalOutcome', 'role',
  'retrieved', 'rounds', 'route', 'rows', 'scholar', 'score', 'searchCompleted', 'searched',
  'source', 'sourceIds', 'sourcePolicy', 'sources', 'supporting', 'tools', 'topic', 'transfer',
  'truncated', 'turn', 'used', 'verdict',
];
// ── RULE B, CONTINUED: THE STREAMING TURN'S OWN COUNTERS ──────────────────────
//
// The streaming work gave [free-brain/turn] seven new keys. Each is reviewed here on its own
// line, because a block approval of «the streaming fields» is exactly the thing Rule B exists to
// prevent. Every one is built in lib/free-brain/loop.js out of the loop's OWN control state —
// which branch ran, how long a write took, what the provider billed — and not one is derived
// from, shortened from, or normalised out of anything the reader typed. The TYPE is named first
// in each line because the type is half the argument: a boolean and a count cannot carry prose
// whatever they are called, and that is a stronger claim than «this one looks harmless».
const STREAM_FIELDS = [
  // boolean — the loop pinned the head of the delivered answer to the round the reader already
  // read. Set from `roundAccepted`, a decision about the loop's own rounds. Not round text.
  'readerOwnsHead',
  // boolean — the delivered text still begins with the bytes already sent. It is the RESULT of a
  // startsWith between two strings; neither string is printed, only whether one prefixes the other.
  'streamPrefixValid',
  // boolean — this round was permitted to stream (flag on, round shape eligible). A statement
  // about configuration, decided before any model output exists to be derived from.
  'streamRoundEligible',
  // count — `streamViolations.length`, never the array. Its elements are fixed `kind` codes
  // ('unit-records-do-not-match-chunks', 'notice-behind-emitted'); api/ask.js prints the length
  // alone, so not even that closed vocabulary reaches stdout.
  'streamViolations',
  // boolean — whether anything at all went on the wire this turn. One bit about the turn, and
  // nothing about what the turn said.
  'streamedThisTurn',
  // number of milliseconds — wall time of the terminal write, `Date.now() - writeStartedAt`.
  // A duration; there is no string in it to be reader text.
  'terminalWriteMs',
  // token counts — `{outTokens, inTokens, cacheWriteTokens, cacheReadTokens}` taken off the
  // terminal write's ledger row. Provider billing integers. The four inner names are assembled in
  // loop.js rather than in the log call, so what this key admits to the sweep is a name, not a
  // payload, and the payload it names is four numbers.
  'terminalWriteUsage',
];

// THE THREE NAMES THAT ARE DELIBERATELY NOT HERE. `terminalWriteAdded`, `terminalStreamEligible`
// and `terminalStreamViolations` were printed by an earlier revision of the streaming work and
// deleted by the current one. An allow-list carrying a dead name is an allow-list that would let
// that name come back unreviewed, and Rule B's entire value is that a field nobody has read
// fails. `queries` is absent in the other direction and for the same reason: its deletion is the
// leak this gate was written for, and admitting it here would quietly undo the fix.
// ── RULE B, CONTINUED: THE LIVE-WORLD ROUND'S FOUR (2026-09-19) ───────────────
//
// Reviewed one line at a time, for the reason the streaming block above states: a block
// approval of «the LIVE_WORLD_V2 fields» is the thing Rule B exists to prevent. Two of them
// are printed by the world search's crash trace and two by the print contract.
//
// WHAT THIS GATE ALREADY REFUSED, AND IT WAS RIGHT TO. The first version of the crash trace
// printed `name: e.name` and `message: e.message`. `message` is a genuine leak: lib/retrieve.js
// builds the open-search URL with the reader's question in its query string, so a transport
// error's message can contain the question verbatim. It was deleted rather than reviewed, and
// `name` was renamed so that the generic key never enters this list at all.
const LIVE_WORLD_V2_FIELDS = [
  // fixed two-word vocabulary — 'after-vetted-pass' or 'before-any-result', both string
  // literals in api/ask.js. It says WHERE in the world block the throw happened. Nothing is
  // derived from the turn; the value is chosen by a boolean test on `worldPass`.
  'stage',
  // error class name — `e.name`, i.e. 'TypeError', 'Error', 'AbortError'. A closed vocabulary
  // owned by the runtime. Deliberately NOT `e.message`; see above.
  'errorName',
  // fixed vocabulary, as a list — `removed.map((r) => r.why)`, and every `why` is one of six
  // literals defined in lib/live-number-source.js ('live-number-without-source',
  // '...-without-date', '...-without-source-or-date', 'relative-date-without-absolute', and, since
  // 2026-09-20, 'external-service-referral' and 'lead-in-to-a-removed-sentence'). Reviewed one at
  // a time like the rest: each names a RULE this repository owns and nothing the reader typed. The
  // SENTENCES that were removed are never printed: they are the reader's own answer text, and
  // the whole point of the count beside this is to say how many went without saying what they said.
  'why',
  // boolean — whether the print contract removed everything, so the server's disclosure line
  // spoke instead. One bit about an outcome.
  'emptied',
];
// ── RULE B, CONTINUED: THE SILENT-COLLAPSE TRACE (§١ · 2026-09-20) ───────────
//
// ONE new name, reviewed on its own line like the rest. `[free-brain/empty]` in api/ask.js is
// the line that was missing when the reader was handed «تعذَّر توليدُ الجوابِ الآن…» twice with
// twenty `info` entries and no `warn` behind it. Every OTHER field on that call is already
// above — `kind`, `stage`, `streamedThisTurn`, `deliveredStop`, `truncated`, `rounds`,
// `modelCalls`, `degraded`, `elapsedMs` — and each carries the same value it carries elsewhere.
const COLLAPSE_FIELDS = [
  // integer — `askInFlight()`, the number of requests lib/empty-answer.js has open in THIS
  // container at the moment of the collapse, itself included. It is counted by that module out
  // of its own install and `res.end` hooks; nothing about it is derived from a request body, a
  // header or a question, and it cannot carry a character of prose. It is here because the
  // owner's fourth question about a collapse — «هل سبقَه طلبٌ لم يُغلَقْ» — has no other answer.
  'inFlight',
];

// ── RULE B, CONTINUED: THE SWALLOWED LIBRARY CALL (EZIK-111 FOURTH ORDER, [111-log]) ──────
//
// FOUR new names, all on `[takhrij/call-fail]` in api/ask.js, reviewed one line at a time. The
// line exists because lib/takhrij.js returned [] for every failed library call, so «the library
// did not answer» and «nobody narrated this» were one record. The other two new lines of that
// order print only names already above: `[finalize/drop]` {stage, kind, removed} and
// `[takhrij/degraded]` {source, degraded}. `removed` there is ANSWER prose, capped at 200
// characters in lib/finalize-reader-text.js, exactly the class of the reviewer's `rows` minute
// named at THE BOUNDARY below — never the question.
const CALL_FAIL_FIELDS = [
  // integer — 1, 2 or 3: which of the takhrij pass's three library calls failed (the ladder,
  // one Ṣaḥīḥ at a time, the grade books). A literal passed at each call site in lib/takhrij.js.
  'call',
  // short code — an HTTP status parsed out of the runner's reason ('401', '502'), or one of
  // 'threw' / 'not-a-list' / the runner's own reason word. Built from the library's reply,
  // never from a request body.
  'status',
  // the runner's own `degraded` codes for that call ('library:http_401'), joined and capped at
  // 120 characters. The same codes `degraded` already prints on [free-brain/empty]. The library
  // is reached by POST to a fixed URL, so no transport error can carry the reader's words in it.
  'error',
  // the MATN the pass asked the library for — a quotation the ANSWER wrote, lifted by
  // lib/takhrij.js out of the model's text, cut at 80 characters. Answer prose, not the question,
  // for the reason given for `rows` at THE BOUNDARY below; without it a failed call cannot be
  // told from a silent one, which is the defect the line exists for.
  'q',
];

// -- RULE B, CONTINUED: THE BEFORE-WRITING PATH (SPEED ITEM 17, order 3.9) --
//
// The owner's condition for this path: new telemetry is numbers and enums only. Each name is built
// in lib/before-writing-v2.js out of the turn's own control state and printed by api/ask.js as
// `name: t.name` from that one object (guards/speed-bw2-guard.cjs T10d holds the name-for-name
// shape; T10b drives a question carrying a digit run and finds it in no field).
const BW2_FIELDS = [
  // boolean -- this turn took the before-writing path (on [bw2] and on the [free-brain] seat line).
  'bw2',
  // boolean -- the request body carried liveSearch: true. A flag, not the body.
  'liveSearch',
  // per source, three each: milliseconds until it returned (the budget when it did not), the count
  // of candidate rows it returned, and whether the budget ran out first. Durations, counts, flags.
  'fatwaMs', 'fatwaHits', 'fatwaTimedOut',
  'libraryMs', 'libraryHits', 'libraryTimedOut',
  'encyclopediaMs', 'encyclopediaHits', 'encyclopediaTimedOut',
  'lessonsMs', 'lessonsHits', 'lessonsTimedOut',
  // (ORDER BRAIN-B-R3 item 1) booleans -- a source whose call failed and that brought no row (never read as an empty one).
  'fatwaFailed', 'libraryFailed', 'lessonsFailed',
  // the judge: duration, rows it kept, whether its decision set covered every candidate, rows kept
  // by the lexical fallback, and the closed enum none|complete|incomplete|failed.
  'judgeMs', 'judgeKept', 'judgeComplete', 'unjudgedKept', 'judgeOutcome',
  // (CC24 C4) boolean -- the judge gave the kept rows an order and the writer was shown them in it (a turn of one question). A flag.
  'judgeOrdered',
  // (CC24 C13) integer -- how many completed questions of a plan the server did not apply were asked of the sources (0 to 5). A count.
  'understoodParts',
  // an array drawn only from the closed enum hanafi|maliki|shafii|hanbali (lib/before-writing-v2.js
  // BW2_SCHOOLS): which schools' books kept rows. Source metadata, never text.
  'schools',
  // the one writer round: call count (0 or 1), duration, the closed enum none|ok|failed.
  'writerCalls', 'writerMs', 'writerOutcome',
  // milliseconds from the start of the request to the first released byte, or null.
  'firstReleaseMs',
  // counts of released units, held units and card tags sent; the live-offer flag.
  'unitsReleased', 'unitsHeld', 'cardsSent', 'liveOffer',
  // provider billing integers off the writer's usage record.
  'inTokens', 'outTokens',
  // SPEED FIX 2, C3 (order EZIK-SPEED-FIX2B-ORDER-2026-09-27): milliseconds from the request start to
  // the writer call and to its first text delta (or null); units held before the first release; whether
  // the writer's not-covered marker came; the takhrij lookups, their summed milliseconds and the matns
  // they matched; the pinned table's row count and character count; whether the encyclopedia index was
  // still cold. Numbers, booleans and null.
  'writerStartMs', 'firstTokenMs', 'heldBeforeFirst', 'markerSeen',
  'takhrijLookups', 'takhrijMs', 'takhrijMatched', 'pinnedRows', 'pinnedChars', 'encyclopediaCold',
  // one count per hold reason, held<Reason> over the closed list lib/bw2-units.js BW2_HOLD_REASONS.
  'heldEmpty', 'heldToolAnnouncement', 'heldReviewFailed', 'heldUnsupportedAttribution',
  'heldUncitedAttribution', 'heldUncitedRuling',
  'heldSelfContradiction', 'heldIncompleteSentence', 'heldAnswerGenderMismatch',
  'heldGradeConflict',
  // Count of before-writing units that name the removed person asked about; no sentence text.
  'heldRemovedPerson',
  'heldUnsupportedGroup', 'heldUnsupportedConsensus',
  'heldUnsupportedSchool', 'heldUnsupportedMatn', 'heldTakhrijRefused', 'heldTakhrijEmptied',
  // ITEM B-6 (brain35, 2026-11-06): a count of units held because the takhrij lock emptied their frame. A count, no text.
  'heldTakhrijEmptiedFrame',
  'heldGradeRuleFailed', 'heldGradeEmptied', 'heldRepeat', 'heldDependentOnHeld',
  'heldDependentOpening', 'heldDanglingLeadIn', 'heldNotCovered', 'heldNotCoveredSentence',
  // SPEED PIPES fix 7: a heading nothing released came under (BW2_HOLD_REASONS 'empty_heading').
  'heldEmptyHeading',
  // ITEM 35-D4 C6 (b) (brain35-5 Z7): an evidence block whose stance never went out (BW2_HOLD_REASONS 'evidence_of_held_stance'). A count.
  'heldEvidenceOfHeldStance',
  // ITEM 35-D5 (brain35-5d F-D5, 2026-11-09; DIAG5 D5): the reviewer's khilaf trigger as a closed enum (none|both|source|opinions|prose)
  // and why the answer footer was suppressed (none|truncated) -- lib/before-writing-v2.js BW2_KHILAF_TRIGGERS / BW2_FOOTER_SUPPRESSED_REASONS,
  // mapped through bw2Enum so nothing outside the set is ever printed. Enums only, never text.
  'khilafTrigger', 'answerFooterSuppressedReason',
  // re-cut 2026-11-09 (brain35-5e J, R5 (b)): a unit that names the Ja'fari school (BW2_HOLD_REASONS 'banned_school'). A count.
  'heldBannedSchool',
  // SPEED FIX 3, C4 (order EZIK-SPEED-FIX3-ORDER-2026-09-27): units released by a hadith proof (a kept
  // row carrying the text and every name, or the takhrij). A number.
  'unitsProvedHadith',
  // SPEED PIPES fix 3 (order EZIK-SPEED-PIPES-ORDER-2026-09-28): why the turn went on to today's path
  // instead of the not-covered sentence -- a closed enum: '', no_rows, judge_none, marker, none_released, and
  // (ITEM O-1, brain35 2026-11-06) judge_incomplete / judge_failed, which say which emptiness the judge's was.
  'continued',
];

// -- RULE B, CONTINUED: THE FRONT SORTER AND THE FRAME (order EZIK-SORTER-ORDER-2026-10-01, part 3) --
//
// The live measurement that stands in for a shadow mode: both decisions, the lexical and the final, for
// every question, and nothing of the question. Every one is a closed word or a number built in
// api/ask.js from the request's own control state (lib/front-sorter.js, lib/general-frame.js).
// guards/front-sorter-guard.cjs holds the vocabularies closed. NEVER the question text, never a
// fingerprint of it.
const SORTER_FIELDS = [
  // closed enum -- the runtime the lexicon decided (STORED_FIQH, HADITH, GENERAL, LOCAL_QURAN, LOCAL_ADHKAR,
  // LOCAL_WORSHIP), and the final one after the sorter. Both come out of classifyReligiousRuntime's own return.
  'lexicalRuntime', 'runtime',
  // closed enum -- not_asked | ruling_cue | worldly | religious | timeout | error | disabled.
  'sorter',
  // number of milliseconds the sorter's call took (0 when none was made).
  'sorterMs',
  // closed enum -- sharia | general: which system frame the free-brain seat was handed.
  'frame',
];
// -- RULE B, CONTINUED: THE EARLY PORNOGRAPHY RULE (order EZIK-IMPERMISSIBLE-ORDER-2026-10-01) --
//
// One closed word on the [route] line: none | porn_blocked (lib/policy/porn-request.js IMPERMISSIBLE_STATES).
// Never the question, never a fingerprint, never the matched word.
const IMPERMISSIBLE_FIELDS = ['impermissible'];
// -- RULE B, CONTINUED: WORK ON A TEXT THE READER GAVE (order CC17 TASKS2, 2026-12-15) --
//
// The [task] line of api/ask.js: what the reading's checked task was, in closed words the server holds itself
// (lib/request-plan.js TASK_OPS, TASK_PLACES). NEVER the reader's request, never a word of his text, never the
// language he named (the code the model wrote is not printed), never a fingerprint of any of them.
const TASK_FIELDS = [
  // closed words joined by '+' -- rewrite | summarise | arrange | headings | correct | translate | file | other (readTask folds anything
  // else to `other`): every operation asked, in the order asked (CC18).
  'op',
  // closed words of the same list, joined by '+' -- the operations a first version was measured to lack, and those the version
  // sent still lacks (lib/request-plan.js taskShortfall: shape only).
  'again', 'missing',
  // closed enum -- latest | earlier | answer: where the given text stands.
  'place',
  // boolean -- the message also asks a question.
  'mixed',
  // closed enum -- '' | document: a file was asked of the work.
  'deliver',
];
// CC24 C6 (2026-12-18): the one line of a turn of two halves, api/ask.js `[halves]`. Closed words and a count; nothing of the reader's.
const HALVES_FIELDS = [
  // closed enum -- worldly | religious: which part the reader asked first (lib/turn-kind.js halvesOfTurn).
  'first',
  // closed enum -- whole | streamed: how the worldly part went out when it stood first.
  'head',
  // closed enum -- written | empty | refused | failed: what became of the worldly part.
  'worldly',
  // (`asked`, a count of completed questions, and `path`, bw2 | loop, are names already reviewed above)
];
// CC25 L (2026-12-19): THE LOG SAYS WHY. Every name below is a number, a record id, a boolean or a closed word; section N holds each one.
const WHY_FIELDS = [
  // [bw2/why] -- integer: how many candidates the judge was shown (`rows` lists them, at most BW2_WHY_MAX).
  'shown',
  // [bw2/why] -- an array of strings, one a search, each built by lib/before-writing-v2.js bw2WhyOf of closed words and counts alone:
  // `<source> part=<whole|n> form=<own_words|completed|pointed|phrase|meaning> words=<n> hits=<n|late>`. The count of words asked, never the words. (CC28 P5: `phrase`.)
  // (`rows`, the candidates -- `<kind> <record id> seen=<n> given=<n> d=<0|1|2|none> o=<n|none>` -- and `searched`, their count, are names
  // reviewed above; the record id is the store's own where it is an id -- letters, digits and id punctuation, no space, at most 64 -- and `other` where it is not: row N1b.)
  'searches',
  // [reading] -- closed enum: the provider's stop reason of an unparsable reply (lib/request-plan.js READING_STOPS, or other | none).
  'stop',
  // [reading] -- closed enum: how an unparsable reply began -- object | fenced | prose | empty (READING_BEGAN). Never the reply.
  // (`outTokens`, the provider's count, and `again`, a boolean here -- this line is the reading's second asking -- are names reviewed above.)
  'began',
  // [halves] -- closed enum each: what the religious half's writer, the judge and the worldly half's writer were given as the reader's
  // message -- own_question | own_words (lib/turn-kind.js HALF_GIVEN), and `none` for the judge on the seat that has none.
  'religiousGiven', 'judgeGiven', 'worldlyGiven',
  // [halves] -- boolean: the divider between the two parts was sent.
  'divider',
  // [halves] -- closed enum: the rule that set `first` (lib/turn-kind.js FIRST_RULES).
  'firstBy',
  // [bw2], [free-brain/turn] -- closed enum or null: the seat that ended the turn on the not-found line or on the apology alone
  // (lib/before-writing-v2.js BW2_END_SEATS; lib/empty-answer.js EMPTY_SEATS).
  'endSeat',
  // [free-brain/empty], [free-brain/end] -- the same closed word, on the line the seat itself writes; and what the turn ended on:
  // apology | not_found.
  'seat', 'ends',
];
// CC26 K (2026-12-20): A GENERAL ANSWER THAT KEPT ITS SOUND SENTENCES SAYS SO. On [free-brain/turn], under `kept` (a name reviewed above), an
// object of four names, or null. Section O holds each one.
const KEEP_FIELDS = [
  // an object: the reviewer's action name -> how many sentences it struck. The names are the three of lib/free-brain/loop.js
  // REJECTABLE_ACTIONS and no other (keptWithStruck copies a name only from that list); the values are integers.
  'actions',
  // integer: how many sentences the reviewer struck in the delivered answer.   integer: how many it left as the writer wrote them.
  'struck', 'sound',
  // closed enum: asked | not_asked -- whether the turn's rewriting call was spent at the reject door.
  'rewrite',
  // [halves] -- the same object of four names, or null: what the worldly part of a turn of two parts kept (that part writes no turn line).
  'worldlyKept',
  // CC26 H, [bw2] -- a string: which rule of the opening held each unit held under dependent_opening, closed words of lib/bw2-units.js
  // BW2_OPENING_RULES joined by commas in the order held, '' when none was (row O5).
  'heldOpeningRules',
  // CC26 H, [bw2] -- closed enum: where the asked hadith was read -- none | question | completed | given_text
  // (lib/before-writing-v2.js BW2_ASKED_HADITH_FROM). Never the hadith (row O5).
  'askedHadith',
  // CC27 B2, [bw2] -- an integer: how many pieces the cut made of the reader's words were none of the reading's questions and so were no
  // part of the turn (lib/before-writing-v2.js bw2CutKept). A count; never a piece's words.
  'partsDropped',
  // CC27 B2, [bw2] -- closed words: the form the reader asked the answer in, as the reading named it -- words of lib/request-plan.js PLAN_FORMS
  // (evidence | brief | detailed | numbered | list | table | bare | examples) joined by commas, or `none`. Never the reader's words for it.
  'formAsked',
  // CC28 P5, [bw2] -- four integers: the phrases the reading filed the turn's religious parts under (given), those the custody check dropped,
  // those asked of the fatwa store, and those whose search had not answered inside the gather's budget (lib/before-writing-v2.js bw2PhrasesKept,
  // gatherBw2). Counts; never a phrase.
  'phrasesGiven',
  'phrasesDropped',
  'phrasesAsked',
  'phrasesLate',
  // CC30 P3, [bw2] -- a closed word: how the call that writes the phrases ended -- one of lib/before-writing-v2.js BW2_PHRASE_CALL_WORDS (none |
  // phrases | nothing | unreadable | timeout | error | pending); an integer or null: how long it took (ms); two integers or null: the provider's
  // own counts of what it read and wrote (lib/request-plan.js startPhraseCall). CC30 L2: two integers -- the phrases asked of the library, and
  // those whose library search had not answered inside the gather's budget. Closed words and counts; never a phrase.
  'phraseCall',
  'phraseCallMs',
  'phraseInTokens',
  'phraseOutTokens',
  'phrasesLibAsked',
  'phrasesLibLate',
  // CC30 F2, [bw2] -- four integers: the searches of the fatwa store asked any word, best first (the rank service), those that could not be asked and
  // were followed by today's request, those asked today's way at once because the rank service had failed in the last five minutes, and the
  // longest time a ranked search took (ms) -- lib/before-writing-v2.js bw2RankSum, lib/free-brain/tools.js countRank. Counts; never a word.
  'fatwaRankAsked',
  'fatwaRankFellBack',
  'fatwaRankClosed',
  'fatwaRankMs',
  // CC30 F3, [bw2] -- two integers: the fatwa rows the turn's searches brought, ranked once, and those the cut to the judge's measure left out
  // (lib/before-writing-v2.js bw2FatwaCut; 0 and 0 where the switch is off). Counts; never a word.
  'fatwaPooled',
  'fatwaCut',
  // CC30 L1, [bw2] -- four integers: the library's searches asked for every passage they weighed (the pool), those asked today's way after
  // it, the pool's further passages ranked (beyond what each search keeps today) and those the cut left out (lib/free-brain/tools.js runLibrary,
  // lib/before-writing-v2.js bw2FatwaCut). Counts.
  'libPoolAsked',
  'libPoolFellBack',
  'libPoolClosed', // CC31 B: the library searches that did not send the pool key (a number)
  'libPooled',
  'libCut',
  'phraseLibRanked',
  'phraseLibCut',
  'lessonsTextAsked',
  'lessonsTextFellBack',
  'lessonsUnderstood',
  'lessonRowsRanked',
  'lessonRowsKept',
  'pagesAsked',
  'pagesRead',
  'pagesGiven',
  'fatwaNearAsked',
  'fatwaNearFellBack',
  'fatwaNearClosed',
  'fatwaNearMs',
  'tafsirAsked',
  'takhrijAsked',
  'takhrijCut',
  'shelvesBy',
  'encycIndex',
  // CC51 C, [bw2] -- a closed word: why the turn went on without the encyclopedia -- one of lib/before-writing-v2.js BW2_ENCYC_WITHOUT (opening | late | gone |
  // not_asked), not written on a turn that had it -- and a boolean: it was waited for past the gather's limit. A word off the list is never printed.
  'encycWithout',
  'encycMore',
  // CC27 C, [bw2] -- a closed word: why a stored fatwa's block opened the reply or did not -- one of lib/before-writing-v2.js BW2_BLOCK_WHY
  // (not_reached | band | unjudged | parts | understood_parts | no_direct | floor | not_first | no_text | shown | shown_no_order). Never a title.
  'blockWhy',
  // CC27 B1, [bw2] -- two counts: the tables the page draws from what the release sent, and the tables that stand inside a box the page draws as raw
  // lines (a code fence, a board tag) -- lib/before-writing-v2.js bw2TablesOf, the page's own test. Counts; never a cell's words.
  'tablesSent',
  'tablesBoxed',
  // CC26 T. [turn] -- closed enum, there only on a turn that asked the reading a second time before leaving the sources (a lost reading and a
  // witness that said worldly): worldly | not_worldly | lost | unheard -- what that second reading said. Row O4.
  'secondReading',
  // CC40 U5. [turn] -- closed enum (lib/turn-kind.js TALK_BY), there only on a talk turn: witness | reading -- which SECOND word made the turn talk
  // beside the reading's «nothing»: the witness's worldly, or the reading asked again. Set from closed outcomes alone; never a word of a reply. Row P2.
  'talkBy',
  // CC27 A3. [reading] -- an integer or null: the provider's own count of the tokens that reading's call read from its cache (beside inTokens and
  // outTokens, reviewed above, which the line now carries on every asking). Taken through readingSpent (lib/request-plan.js), which gives a whole
  // number or null whatever it is handed. Row N2a2.
  'cacheReadTokens',
  // CC31 S. [free-brain] -- one closed word, plan_lifted, there only on a turn whose checked plan (read, and not applied for how an answer of parts
  // is composed) lifted the canonical-store rule: a literal of api/ask.js, never a word of the plan or of the reader. Row CC31-Sb (request-plan guard).
  'storeRule',
  // CC31 D5. [turn] and [halves] -- piecesOut: a count, the pieces of the reader's words that hold none of the reading's questions; piecesTo: one closed
  // word for what became of them (half | half_left | left | part -- CC32 K4; before it: half | part | half_part | left); placedBy, on [halves] alone: one closed word for what placed the worldly half
  // (quoted | plan_parts | stretch). Literals of api/ask.js; never a word of a piece. Rows CC31-Dc to Dh (request-plan guard).
  'piecesOut', 'piecesTo', 'placedBy',
  // CC32 K4. [turn] and [halves], beside piecesOut -- stretchesAsked: a count (0 to 3), how many stretches of such pieces the witness was asked of,
  // each alone. A number of api/ask.js; never a word of a piece. Rows CC32-Kb to Kd (request-plan guard).
  'stretchesAsked',
  // CC33 R4. [turn] -- stretchesRead: a count (1 to 3), the stretches of such pieces that were read by a reading of their own; stretches: one closed word a
  // stretch, joined by '+' (parts | worldly | none | other | refused | late | failed: lib/before-writing-v2.js BW2_STRETCH_WORDS); piecesTo gains the word
  // `read` (read | read_left | half_read | half_read_left: pieces that became parts by their own reading). [reading] -- stretch: true on the line of a
  // stretch's own call, a literal. [bw2] -- stretchParts: a count, the parts a stretch's own reading gave the turn; stretchWaitMs: milliseconds, how long
  // the turn waited for them after its own gather. Numbers and literals of api/ask.js; never a word of a stretch, of its question or of a reader. The two
  // [turn] names are written in an object built outside the console call (this entry is the file's written review of them); rows CC33-Ra to Rh
  // (request-plan guard) hold the closed words.
  'stretchesRead', 'stretches', 'stretch', 'stretchParts', 'stretchWaitMs',
  // CC32 P3. [bw2] -- emptyParts: a count, the parts of the turn no row the writer was given answers; partsShared: a count, the parts that are
  // not empty by a row another part's search brought first. Two numbers; no word of a question, a part or a row.
  'emptyParts', 'partsShared',
  // CC34 C4. [bw2] -- partSeats: for each part of the turn in the reader's order, the count of the fatwas of that part's own searches the judge was
  // shown, the counts joined by '+' (a string of digits and plus signs, built in lib/before-writing-v2.js bw2PartsUnseen and runBw2Turn); partsUnseen: a
  // count, the parts whose own searches returned rows the judge was shown none of. Printed only on an adult's turn of two parts or more that gave the cut
  // its sides. Numbers and plus signs; never a word of a question, of a part or of a row. Rows CC34-Cf to Ck (speed-bw2) hold them.
  'partSeats', 'partsUnseen',
  // CC40 F. [bw2] -- judgeRequests: the number 2, on a turn whose judge was asked in two requests side by side (the fatwas; the other rows) and on no
  // other; partsSpokenOf: a count, the parts that are not counted empty because a row the writer was given speaks of them, on a turn that has such a
  // part and on no other. Two numbers; no word of a question, a part or a row. Rows CC40-Fc to Ff (speed-bw2) hold them.
  'judgeRequests', 'partsSpokenOf',
  // CC42 L (measuring keys; no reply changes). [bw2] -- pagesKept: a count, of the library passages whose page was asked the ones the judge kept, on a
  // turn that asked pages; pagesWhy: one closed word, why the first kept one that was not given with its page was not (lib/before-writing-v2.js
  // BW2_PAGE_WHY), on such a turn alone; fatwaNearWhy: one closed word, why the turn's first search by meaning brought nothing (lib/fatwa-service.js
  // FATWA_NEAR_WHY); libPoolWhy: one closed word, why its first request for the library's pool was not answered (lib/free-brain/tools.js LIB_POOL_WHY) --
  // each on a turn where that door fell back alone. A number and three words of frozen lists: never a host, a status's digits, a reason's own text, a
  // page, a passage or a word of the question. Rows Q1 to Q4.
  'pagesKept', 'pagesWhy', 'fatwaNearWhy', 'libPoolWhy',
  // CC43 K. [bw2] -- cardsAtEnd: a count, the cards sent after the last paragraph (cards whose row's passage supports a sentence that cites it, held
  // back by the one-card-a-paragraph rule and paid by no later paragraph); cardsNeverSupported: a count, the rows whose card was owed and whose passage
  // supported no sentence that cites them (never shown); cardsOverCeiling: a count, the supported cards the turn's one ceiling left out. Printed on an
  // adult's written turn of the before-writing road, beside cardsSent, and on no other. Three numbers: never a row, a title, a page or a word. Row R1.
  'cardsAtEnd', 'cardsNeverSupported', 'cardsOverCeiling',
  // CC45 V (order of 2026-12-27). [bw2] -- versesDropped: a count, the verse cards dropped at the end of the reply because what was released neither
  // quotes their verse nor names it by sura and number. Printed on an adult's written turn of one question of the before-writing road where the row
  // CC45_V_VERSE is not off, and on no other. A number: never a verse, a sura's name or a word of the reply. Rows CC45-Va to Vd (speed-bw2).
  'versesDropped',
  // CC47 N (order of 2026-12-27): the units that were given their man's name (a number)
  'sayersWritten',
  // CC48 M (order of 2026-12-28): the sentences a later mark of their paragraph carried, and those held because the held one before them named their holder (two numbers)
  'marksLent', 'nobodysHeld',
  // CC48 X (the same order): the schools whose view stands in the turn's rows and did not reach the reader, for which nothing was said (a number)
  'schoolsUntold', 'schoolsGiven',
  // CC47 B (the same order): the kept rows the writer was not handed, the paragraphs over the ceiling (two numbers)
  'rowsLeftOut', 'parasUnsent', 'hadithRows', 'hadithsTold',
  // CC55 E (order of 2026-12-29). [bw2] -- on an adult's written turn in the brief setting where the row CC55_BRIEF_ORDER is on, and on no other: briefPlace (for each question a number, 0 to 11: the place in the owner's list of the man
  // who answers it), briefGate (one word of the frozen list BRIEF_GATES, lib/cc55-brief.js: why the list was not gone down), briefKept and briefDirect (how many of the ten had a row the judge kept, and a direct one). Numbers and one
  // closed word: never a name, an id, a row or a word of the question. Rows CC55-Ea to Ec (speed-bw2).
  // CC55 U4: namesGiven -- how many names the release wrote on a chosen man's own sentence, a number and no name; only where it wrote one.
  'briefPlace', 'briefGate', 'briefKept', 'briefDirect', 'namesGiven',
  // CC55 R3 (addendum 1, 2026-12-29). [bw2] -- where the second look was asked (the rows CC55_BRIEF_ORDER and CC55_R3_CASE both on), and on no other turn: briefLook (for each question one word of the frozen list CASE_LOOKS,
  // lib/cc55-case.js, or '-'), briefLookMs, briefLookIn, briefLookOut (its longest wait and its tokens). Never a word of the question, of a page or of the reply. Rows CC55-R3a to R3f (speed-bw2).
  'briefLook', 'briefLookMs', 'briefLookIn', 'briefLookOut',
  // CC45 N (order of 2026-12-27). [bw2] -- six numbers of a turn that asks a named scholar's saying, printed on an adult's written turn of one question
  // of the before-writing road where the row CC45_N_NAMED is not off, and on no other: namedAsked (0/1: the question names one scholar of the fatwa
  // store and the route says his saying is asked); namedTwoMen (1: he is one of two men of one family name and the part did not act); with
  // namedAsked 1 -- namedKept (the kept rows that are his), namedAbsence (0/1: the server's line that no text of his was found was said),
  // namedHeld (the units held because they name him), namedNoHandover (0/1: a hand-over to the older road was stood down). Numbers: never his
  // name, his id, a row or a word of the question or the reply. Rows CC45-Na to Ng (speed-bw2).
  'namedAsked', 'namedTwoMen', 'namedKept', 'namedAbsence', 'namedHeld', 'namedNoHandover',
  // CC55 R5: a number -- the rows of others that were kept, not direct, and not handed to the writer because the one man asked for by name has a direct page (brief setting alone). Row CC55-R5a (speed-bw2).
  'namedOthersOut',
  // CC49 A (order of 2026-12-28). [bw2] -- seven numbers of the searches of the fatwa store made for each senior scholar beside the general one, printed on an
  // adult's written turn of one question of the before-writing road that made them, and on no other: seniorsAsked (the searches), seniorsLate (those that had
  // not answered at the gather's deadline), seniorsFailed, seniorsMs (their time together), seniorsFound (the pages they brought), seniorsShown (those shown
  // to the judge beside today's rows), seniorsKept (those it kept; -1: its request of them failed). Numbers: never a name, an id, a row or a word. Rows CC49-Aa to Ag.
  'seniorsAsked', 'seniorsLate', 'seniorsFailed', 'seniorsMs', 'seniorsFound', 'seniorsShown', 'seniorsKept',
  // CC50 A (order of 2026-12-28). [bw2] -- two numbers of the encyclopedia's rows, printed on an adult's written turn of one question of the before-writing road that searched for
  // the position of one or more, and on no other: encycMoved (the passages of another article that left the row they came under), encycOwn (the rows made for such passages' own
  // articles). Numbers: never an article's name, a passage or a word. Rows CC50-Aa to Af.
  'encycMoved', 'encycOwn',
  // CC45 S (order of 2026-12-27). [bw2] -- three numbers of the senior scholars' rows, printed on an adult's written turn of one question of the
  // before-writing road where the row CC45_S_SENIOR is not off, and on no other: seniorRows (the rows kept for the writer whose sayer is on the
  // owner's roster: the rows shown under his tag), seniorLine (0/1: the owner's line, rule 16, was written to the writer), seniorBoxDown (0/1: a
  // stored fatwa was not let open the reply because its sayer is not on the roster and a tagged row is among the kept). Numbers: never a name, an id,
  // a row or a word of the question or the reply. Rows CC45-Sa to Sh (speed-bw2).
  // (CC50 D: the same three on an adult's written turn of two or three questions; rows CC50-Da to Df)
  'seniorRows', 'seniorLine', 'seniorBoxDown',
  // CC33 W5. [absence] -- one line of a turn on which the server's line of absence was weighed (api/ask.js; the note of a turn the gather road answered
  // itself is built in lib/before-writing-v2.js and printed by api/ask.js): seat (handed | own), first (the closed word the turn was handed on with, or
  // held_sentence | held_heading | held_both | none), asked (a boolean), why (the closed words of lib/absence-check.js ABSENCE_WHY), state (word |
  // unreadable | late | failed), words (the check's closed words, one a question, joined by '+', or none), ms, inTokens and outTokens (numbers), line
  // (before | after | none), lines (a count). [free-brain/redactions] -- removedRulings and removedStatements: counts of what the older road's two holds
  // removed, summed from the loop's own counts; never their text. Literals, counts and closed words of the code; never a word of a question, of a reply
  // or of a reader. Rows CC33-Wa to Wi (request-plan guard) and CC33-Wq to Wy (speed-bw2) hold the closed words.
  'state', 'words', 'ms', 'line', 'lines', 'removedRulings', 'removedStatements',
  // CC33 O3. headsCleaned -- a count: on [bw2] the heads the release cleaned (the first prose under a part's heading after a unit held under it, and
  // the reply's own head), on [free-brain/redactions] the heads the older road's reply had cleaned after one of its removers took a line away, and on
  // [finalize/head] the one head the finalizer's seat took a welded letter off (the literal 1). A number; never a word of the reply. Rows CC33-Oa to
  // Op (speed-bw2) and CC33-Ok to Oo (request-plan guard) hold it.
  'headsCleaned',
  // CC33 B4. [lib-quote] -- authorRead: a boolean, the author's name was read against the catalogue (lib/lib-quote.js planQuote); printings: a count,
  // the records of one work that were searched as one (0 where none were joined). Printed only where the row CC33_B_BOOK_HELD is not off. A boolean and
  // a number; never a word of a request, of a title or of a name. Rows CC33-Ba to Bg (guards/lib-quote-guard.cjs) hold them.
  'authorRead', 'printings',
  // CC31 H. [bw2] -- only on a turn of two halves whose call of the phrases was made once more, of the religious half's own question: phraseAgain, one
  // closed word of BW2_PHRASE_CALL_WORDS for how that call ended; phraseAgainMs, its time; phraseAgainInTokens and phraseAgainOutTokens, the provider's
  // own counts (whole numbers or null). Never a phrase. Rows CC31-Ha to He (request-plan guard), CC31-H1 (speed-bw2).
  'phraseAgain', 'phraseAgainMs', 'phraseAgainInTokens', 'phraseAgainOutTokens',
  // CC36 L. On a SPOKEN turn alone (an adult's turn of mode call, the switch CC36_CALL_SPOKEN not off) -- [turn], [bw2] and [halves]: spoken, the literal
  // true; [bw2] and [halves]: tagsHeld, the count of tags the turn held to the end of the reply, and marksUnwritten, the count of source marks the release
  // did not write (both 0 on the older road's [halves] line, which holds no tag and has no mark seat). A boolean and two numbers; never a word of a
  // question, of a reply or of a source. A written turn's lines carry none of the three. Rows CC36-La and CC36-C3l (speed-bw2) hold them.
  'spoken', 'tagsHeld', 'marksUnwritten',
  // CC38 L1 (a measuring key; no reply changes). [reading], on the line of an `unparsable` outcome alone -- noPlan: one closed word, WHY the reply is no
  // plan, a word of lib/request-plan.js NO_PLAN_WHY (no_object | parts_not_list | parts_empty | parts_many | part_not_object | part_short | parts_of_task |
  // threw: the parser's returns of no plan in its own order, then the two ends outside it); hadTurn, hadTask, hadParts: booleans, whether the NAMES turn,
  // task and parts stood as keys of the object the reply held. Each from noPlanRecord, which gives a word of the list and three booleans whatever it is
  // handed. Never the reply, a key's value or any piece of either. Rows N2d and N2e.
  'noPlan', 'hadTurn', 'hadTask', 'hadParts',
];
const ALLOWED = new Set([...ALLOWED_FIELDS, ...STREAM_FIELDS, ...LIVE_WORLD_V2_FIELDS,
  ...COLLAPSE_FIELDS, ...CALL_FAIL_FIELDS, ...BW2_FIELDS, ...SORTER_FIELDS, ...IMPERMISSIBLE_FIELDS, ...TASK_FIELDS, ...HALVES_FIELDS, ...WHY_FIELDS, ...KEEP_FIELDS]);
const NEWLINE = String.fromCharCode(10);

// -- RULE B FOR THE ANSWER LOG (ITEM O1 / 91, 2026-10-15 brain-line) --
//
// The record's own fields by name (lib/answer-log.js ANSWER_LOG_FIELDS), and the names of the sources its `hits` map
// counts. Every value the library stores is a count, a boolean, a map of counts or a short ASCII token -- no sentence
// in any language passes its sanitiser -- and every note() call in api/ask.js is swept by rules A and B like a
// console call.
const ANSWER_LOG_ALLOWED = new Set([
  'trace', 'day', 'at', 'route', 'runtime', 'path', 'depth', 'lang', 'translated', 'status',
  'q_chars', 'q_words', 'fp', 'hits', 'cited', 'held', 'stop_reason', 'truncated', 'continued',
  'out_chars', 'out_tokens', 'first_byte_ms', 'max_gap_ms', 'status_events', 'flags',
  // the sources `hits` counts, by name
  'fatwa', 'library', 'encyclopedia', 'lessons', 'candidates', 'evidence', 'world',
  // Numeric visible-source count from takhrijProvenRows.length; no source or reader text.
  'takhrijEvidence',
]);
const NOTE_CALL = /\banswerLog\s*\.\s*note\s*\(/;
const sweepNotes = (source, file) => {
  const findings = [];
  for (const call of scan.consoleCalls(source, NOTE_CALL)) {
    if (!call.balanced) { findings.push({ file, line: call.line, rule: 'SCAN', detail: 'unterminated note call' }); continue; }
    const expr = scan.expressionText(call.text);
    for (const denied of DENIED_SOURCES) if (denied.re.test(expr)) findings.push({ file, line: call.line, rule: 'A', detail: denied.why });
    for (const key of scan.objectKeys(call.text)) if (!ANSWER_LOG_ALLOWED.has(key)) findings.push({ file, line: call.line, rule: 'B', detail: 'unreviewed log field `' + key + '`' });
  }
  return findings;
};

// ── THE BOUNDARY, WRITTEN DOWN RATHER THAN LEFT TO BE REDISCOVERED ────────────
//
// Three fields survive the sweep and are NOT accidents. They are named here so that the next
// reader argues with a decision instead of finding a hole:
//
//   `entity` / `scholar` / `resolvedScholar` — a scholar's name. It is the SUBJECT the reader
//   asked about, not what he asked, and it is the witness fifteen assertions in
//   guards/name-presence-guard.cjs use to prove which branch of the router ran. The owner's own
//   list named `resolvedTopic` for deletion out of a log line that also prints `resolvedScholar`,
//   and left the second one standing: question content goes, scholar identity stays.
//
//   `verdict` on [free-brain/turn], and `rows` on [free-brain/redactions] — the reviewer's
//   `before`/`after` minute. That is ANSWER prose, not the question, and it is pinned BY NAME in
//   guards/no-empty-answer-guard.cjs as a deliberate 2026-08-16 order (XC-03). Deleting it means
//   reversing that order and rewriting the guard that holds it, which is the owner's call and not
//   a side effect of this one.

const sweep = (source, file) => {
  const findings = [];
  for (const call of scan.consoleCalls(source)) {
    if (!call.balanced) {
      findings.push({ file, line: call.line, rule: 'SCAN', detail: 'unterminated console call' });
      continue;
    }
    const expr = scan.expressionText(call.text);
    for (const denied of DENIED_SOURCES) {
      if (denied.re.test(expr)) {
        findings.push({ file, line: call.line, rule: 'A', detail: denied.why });
      }
    }
    for (const key of scan.objectKeys(call.text)) {
      if (!ALLOWED.has(key)) {
        findings.push({ file, line: call.line, rule: 'B', detail: 'unreviewed field `' + key + '`' });
      }
    }
  }
  return findings;
};

(async () => {
  try {
    // ── A. THE SWEEP READ SOMETHING ───────────────────────────────────────────
    const askPath = path.join(API_DIR, 'ask.js');
    const askSource = fs.readFileSync(askPath, 'utf8');
    const askCalls = scan.consoleCalls(askSource);
    ok('the delivery-path roster is non-empty', DELIVERY_FILES.length >= 8, DELIVERY_FILES.join(','));
    ok('api/ask.js yields console calls to sweep', askCalls.length >= 40, String(askCalls.length));
    ok('every console call on every delivery path terminates',
      DELIVERY_FILES.every((f) => scan.consoleCalls(fs.readFileSync(path.join(API_DIR, f), 'utf8'))
        .every((c) => c.balanced)));

    // ── B. THE TREE IS CLEAN UNDER BOTH RULES ─────────────────────────────────
    const findings = DELIVERY_FILES.flatMap((f) => sweep(fs.readFileSync(path.join(API_DIR, f), 'utf8'), 'api/' + f));
    ok('no delivery path prints a field derived from the reader question',
      findings.filter((x) => x.rule === 'A').length === 0,
      JSON.stringify(findings.filter((x) => x.rule === 'A')));
    ok('every printed field name has been reviewed onto the allow-list',
      findings.filter((x) => x.rule === 'B').length === 0,
      JSON.stringify(findings.filter((x) => x.rule === 'B')));

    // ── F. THE ANSWER LOG'S SINK (ITEM O1 / 91, 2026-10-15 brain-line) ─────────
    {
      const notes = scan.consoleCalls(askSource, NOTE_CALL);
      ok('F: api/ask.js yields answer-log note() calls to sweep', notes.length >= 10, String(notes.length));
      const logFindings = sweepNotes(askSource, 'api/ask.js');
      ok('F: no note() call reads an expression that carries reader text (rule A)', logFindings.filter((x) => x.rule === 'A').length === 0, JSON.stringify(logFindings));
      ok('F: every note() field is a reviewed log field (rule B)', logFindings.filter((x) => x.rule !== 'A').length === 0, JSON.stringify(logFindings));
      const mutated = askSource.replace("answerLog.note({ path: 'ledger', cited: 0 });", "answerLog.note({ path: 'ledger', cited: 0, q: questionText });");
      ok('F: mutant -- a question field on a note() call is killed by both rules', mutated !== askSource
        && JSON.stringify([...new Set(sweepNotes(mutated, 'api/ask.js').map((x) => x.rule))].sort()) === JSON.stringify(['A', 'B']));
    }

    // ── brain35-5d F-D5 (2026-11-09; DIAG5 D5) · TWO ENUMS ON THE [bw2] LINE ──────────────────────────────────────────
    // MEASURED (DIAG5 H5, preview Q2): the khilaf tail was absent live and FIRES on the same text offline; the [bw2] line could not
    // say whether the reviewer's trigger was null or the footer was suppressed (`truncated`: stop_reason !== end_turn). Two closed
    // enums now ride the line: khilafTrigger (the reviewer's verdict.khilafTrigger -- both|source|opinions|prose -- or none) and
    // answerFooterSuppressedReason (truncated or none). Both are mapped through bw2Enum, so a value outside the set prints as none.
    {
      const bw2Src = fs.readFileSync(path.join(REPO, 'lib', 'before-writing-v2.js'), 'utf8');
      const bw2Enums = (ask, lib) => {
        const at = ask.indexOf("console.log('[bw2]', {");
        const block = at >= 0 ? ask.slice(at, ask.indexOf('});', at)) : '';
        const printed = ['khilafTrigger', 'answerFooterSuppressedReason'].every((name) => block.includes(name + ': t.' + name + ','));
        const closed = lib.includes("export const BW2_KHILAF_TRIGGERS = Object.freeze(['none', 'both', 'source', 'opinions', 'prose']);")
          && lib.includes("export const BW2_FOOTER_SUPPRESSED_REASONS = Object.freeze(['none', 'truncated']);")
          && lib.includes('telemetry.khilafTrigger = bw2Enum(BW2_KHILAF_TRIGGERS, reviewed.verdict.khilafTrigger);')
          && lib.includes('telemetry.answerFooterSuppressedReason = bw2Enum(BW2_FOOTER_SUPPRESSED_REASONS, reviewed.verdict.answerFooterSuppressedReason);');
        return { printed, closed };
      };
      const enums = bw2Enums(askSource, bw2Src);
      ok('F-D5a the [bw2] line prints khilafTrigger and answerFooterSuppressedReason straight from the telemetry object, name for name', enums.printed);
      ok('F-D5b both values come from a closed set in lib/before-writing-v2.js (BW2_KHILAF_TRIGGERS, BW2_FOOTER_SUPPRESSED_REASONS, through bw2Enum)', enums.closed);
      ok('F-D5c the two names are on the allow-list and the sweep accepts the line under rule B',
        BW2_FIELDS.includes('khilafTrigger') && BW2_FIELDS.includes('answerFooterSuppressedReason') && sweep(askSource, 'api/ask.js').filter((x) => x.rule === 'B').length === 0);
      let bwv2 = null;
      try { bwv2 = await import('file://' + path.join(REPO, 'lib', 'before-writing-v2.js').replace(/\\/g, '/')); } catch { bwv2 = null; }
      ok('F-D5d bw2Enum at runtime: a value in the set passes, null and an unknown string are none, and the sets are frozen ASCII tokens',
        !!bwv2 && typeof bwv2.bw2Enum === 'function' && bwv2.bw2Enum(bwv2.BW2_KHILAF_TRIGGERS, 'prose') === 'prose' && bwv2.bw2Enum(bwv2.BW2_KHILAF_TRIGGERS, null) === 'none'
        && bwv2.bw2Enum(bwv2.BW2_KHILAF_TRIGGERS, 'anything else') === 'none' && bwv2.bw2Enum(bwv2.BW2_FOOTER_SUPPRESSED_REASONS, 'truncated') === 'truncated'
        && bwv2.bw2Enum(bwv2.BW2_FOOTER_SUPPRESSED_REASONS, undefined) === 'none'
        && Object.isFrozen(bwv2.BW2_KHILAF_TRIGGERS) && Object.isFrozen(bwv2.BW2_FOOTER_SUPPRESSED_REASONS)
        && [...bwv2.BW2_KHILAF_TRIGGERS, ...bwv2.BW2_FOOTER_SUPPRESSED_REASONS].every((v) => /^[a-z_]+$/.test(v)),
        bwv2 ? 'module loaded' : 'module did not load');
      // the mutant: one field removed from the [bw2] print -> F-D5a red
      const mutatedD5 = askSource.replace('          khilafTrigger: t.khilafTrigger,\n', '');
      ok('F-D5 MUTANT seam applied (the khilafTrigger field removed from the [bw2] print)', mutatedD5 !== askSource);
      ok('F-D5 MUTANT KILLED: without the field the line no longer carries both names', mutatedD5 !== askSource && !bw2Enums(mutatedD5, bw2Src).printed);
    }

    // ── C. THE FIELDS THAT WERE DELETED ARE GONE, BY NAME ─────────────────────
    //
    // Rule A would catch them coming back, but naming them makes the regression legible: a
    // failure here says WHICH field returned instead of «a denied expression appeared».
    for (const gone of ['queries: out.spend', 'resolvedTopic: storedContext.resolvedTopic',
      'query: storedOut.searchQuery', 'subject: claimSubject.subject']) {
      ok('deleted and still deleted — `' + gone + '`', !askSource.includes(gone));
    }
    ok('and the counts an autopsy reads were not deleted with them',
      ['domain:', 'rounds:', 'modelCalls:', 'retrieved:', 'cited:', 'cards:', 'tools:',
        'elapsedMs:', 'degraded:', 'corpusCalls:', 'evidence:', 'used:', 'adapters:',
        'publicSearch:', 'publicFetch:'].every((field) => askSource.includes(field)));

    // ── D. THE ONE RUNTIME TOOTH ──────────────────────────────────────────────
    //
    // citedDeliveryLedger is the only logged payload built by an exported function rather than
    // inline, so it is the only one a guard can drive rather than read. Feed it rows whose every
    // text field is a marker and assert the marker never reaches the serialised line — this is
    // the array case (§ «a text field inside an array») proven, not argued.
    const MARKER = 'READER-TEXT-MARKER-9F2A';
    const loop = await import('file://' + path.join(REPO, 'lib', 'free-brain', 'loop.js').replace(/\\/g, '/'));
    const rows = [
      { ref: 1, kind: 'page', url: 'https://binbaz.org.sa/fatwas/1', title: MARKER, text: MARKER },
      { ref: 2, kind: 'page', url: '', title: MARKER, text: MARKER },
      { ref: 3, kind: 'page', url: 'https://binbaz.org.sa/fatwas/1', title: MARKER, text: MARKER },
    ];
    const ledger = loop.citedDeliveryLedger(rows, 2, (row) => ({ tag: 'TAG:' + row.url }));
    ok('the cited-delivery payload carries no reader text out of the rows it summarises',
      !JSON.stringify(ledger).includes(MARKER), JSON.stringify(ledger));
    ok('...and it still reports one outcome per cited row',
      ledger.length === rows.length && ledger.every((r) => typeof r.outcome === 'string'),
      JSON.stringify(ledger));

    // ── E. MUTANTS ────────────────────────────────────────────────────────────
    //
    // Every mutant is applied to api/ask.js IN MEMORY and asserted to have changed the source
    // before its kill is claimed. A transform whose anchor drifted is a no-op that reports a
    // green kill, which is worse than no mutant at all — so an unbuilt mutant prints BROKEN and
    // fails the gate rather than counting as caught.
    const anchor = "console.log('[claim]', {";
    const mutants = [
      {
        name: '1 — a deleted field is put back',
        // BOTH rules, and that is the correct answer rather than a loose one: deleting the field
        // also took `query` off the allow-list, so a restoration is simultaneously a denied
        // expression and an unreviewed name. Asserting the exact pair is what stops this test
        // passing later for a reason nobody checked.
        rules: ['A', 'B'],
        why: 'a restored `query: storedOut.searchQuery` is both a denied source and an unreviewed name',
        transform: (s) => s.replace('        candidates: storedOut.candidateRecordIds,',
          '        query: storedOut.searchQuery,\n        candidates: storedOut.candidateRecordIds,'),
      },
      {
        name: '2 — a new text field under another name',
        rules: ['A', 'B'],
        why: 'renaming defeats neither rule: the expression is still denied and the name is new',
        transform: (s) => s.replace(anchor, anchor + NEWLINE + "        askedAbout: claimSubject.subject,"),
      },
      {
        name: '3 — a text field hidden inside an array, under an allowed name',
        rules: ['A'],
        why: 'the sweep reads the whole argument, so nesting under a reviewed name hides nothing',
        transform: (s) => s.replace(anchor, anchor + NEWLINE + "        source: [claimSubject.subject],"),
      },
      {
        name: '4 — an unreviewed field built from an expression nobody denied',
        rules: ['B'],
        why: 'RULE B alone must have teeth, or the allow-list is decoration on top of RULE A',
        transform: (s) => s.replace(anchor, anchor + NEWLINE + "        phrasing: claimSubject.source,"),
      },
    ];
    for (const mutant of mutants) {
      const mutated = mutant.transform(askSource);
      if (mutated === askSource) {
        ok('BROKEN: mutant ' + mutant.name + ' did not apply — its anchor drifted', false, mutant.why);
        continue;
      }
      ok('mutant seam applied — ' + mutant.name, true);
      const caught = sweep(mutated, 'api/ask.js');
      const rules = [...new Set(caught.map((x) => x.rule))].sort();
      ok('MUTANT KILLED by exactly the rule that owns it — ' + mutant.name,
        caught.length > 0 && JSON.stringify(rules) === JSON.stringify(mutant.rules),
        mutant.why + ' | fired=' + JSON.stringify(rules) + ' expected=' + JSON.stringify(mutant.rules));
    }

    // A mutant that proves the sweep is not merely always-red: a harmless numeric field on an
    // allowed name must NOT trip either rule.
    const benign = askSource.replace(anchor, anchor + "\n        pages: 0,");
    ok('control: the sweep is not simply failing everything',
      benign !== askSource && sweep(benign, 'api/ask.js').length === 0);

    // ── M. CC24 M1 (2026-12-18): A REFUSED PROVIDER CALL IS LOGGED IN CLOSED WORDS ────────────────────────────────────────────
    // The twelve lines that tell of a provider's refusal wrote the first 200 to 300 characters of the refused reply. The lead's ruling: the
    // provider's message text is no longer written; each line writes the status, the provider's error type from a closed list, and one closed
    // word that tells a spent credit (or a reached spending limit) from every other refusal (lib/provider-key.js refusalWords).
    {
      const PK = await import(require('url').pathToFileURL(path.join(REPO, 'lib/provider-key.js')).href);
      const upstreamLines = (source) => source.split(/\r?\n/).filter((line) => /console\.(?:error|warn|log)\(\s*'\[[a-z-]+\][^']*upstream/.test(line));
      const closedLine = (line) => /console\.error\('\[[a-z-]+\] [a-z0-9 ]*upstream ?'(?:, | \+ )refusalWords\(\w+\.status, \w+\)\);\s*$/.test(line) || /console\.error\('\[[a-z-]+\] upstream', \w+\.status\);\s*$/.test(line);
      const perFile = DELIVERY_FILES.map((file) => [file, upstreamLines(fs.readFileSync(path.join(API_DIR, file), 'utf8'))]);
      const PROVIDER_FILES = ['ask.js', 'tashkeel.js']; // the two delivery files that hold the twelve lines of the handoff
      const lines = perFile.filter(([file]) => PROVIDER_FILES.includes(file)).flatMap(([, list]) => list);
      // a log line handed the text of a refused reply anywhere but inside refusalWords, in ANY delivery file
      const handsText = (source) => source.split(/\r?\n/).filter((line) => /console\.(?:error|warn|log)\(/.test(line) && /\b(?:errText|errorText)\b/.test(line.replace(/refusalWords\(\w+\.status, \w+\)/g, '')));
      const withWords = lines.filter((line) => line.includes('refusalWords('));
      ok('M1a every line of a delivery path that tells of a refused provider call writes closed words only -- the twelve of the handoff (eleven in api/ask.js, one in api/tashkeel.js) through refusalWords, and none hands the log a slice of the refused reply',
        lines.length >= 12 && lines.every(closedLine) && withWords.length === 12
        && perFile.find(([file]) => file === 'ask.js')[1].filter((line) => line.includes('refusalWords(')).length === 11
        && perFile.find(([file]) => file === 'tashkeel.js')[1].filter((line) => line.includes('refusalWords(')).length === 1
        && PROVIDER_FILES.every((file) => DELIVERY_FILES.includes(file))
        && !DELIVERY_FILES.some((file) => handsText(fs.readFileSync(path.join(API_DIR, file), 'utf8')).length > 0),
        JSON.stringify([lines.length, withWords.length, lines.filter((line) => !closedLine(line)).map((line) => line.trim().slice(0, 90))]));
      const REFUSED_TEXT = 'MESSAGE-TEXT-OF-THE-PROVIDER req_011CXYZ org-4411';
      const body = (type, message) => JSON.stringify({ type: 'error', error: { type, message }, request_id: 'req_011CXYZ' });
      const CLOSED = /^status=\d{1,3} type=(?:invalid_request_error|authentication_error|billing_error|permission_error|not_found_error|request_too_large|rate_limit_error|api_error|timeout_error|overloaded_error|other|none) credit=(?:spent|not_spent)$/;
      const samples = [
        [400, body('invalid_request_error', REFUSED_TEXT), 'status=400 type=invalid_request_error credit=not_spent'],
        [400, body('invalid_request_error', 'Your credit balance is too low to access the Anthropic API. ' + REFUSED_TEXT), 'status=400 type=invalid_request_error credit=spent'],
        [400, body('invalid_request_error', 'You have reached your specified workspace API usage limits. ' + REFUSED_TEXT), 'status=400 type=invalid_request_error credit=spent'],
        [402, body('billing_error', REFUSED_TEXT), 'status=402 type=billing_error credit=spent'],
        [429, body('rate_limit_error', REFUSED_TEXT), 'status=429 type=rate_limit_error credit=not_spent'],
        [529, body('overloaded_error', REFUSED_TEXT), 'status=529 type=overloaded_error credit=not_spent'],
        [401, body(REFUSED_TEXT, REFUSED_TEXT), 'status=401 type=other credit=not_spent'],
        [500, '<html>' + REFUSED_TEXT + '</html>', 'status=500 type=none credit=not_spent'],
        [403, '', 'status=403 type=none credit=not_spent'],
        ['x', null, 'status=0 type=none credit=not_spent'],
      ];
      ok('M1b the words are closed: the status, the provider\'s error type from a closed list (a type not on it is `other`, none at all is `none`), and the one word that tells a spent credit or a reached spending limit from every other refusal -- and not one character of the provider\'s message, whatever the body is',
        typeof PK.refusalWords === 'function' && samples.every(([status, text, want]) => { const got = PK.refusalWords(status, text); return got === want && CLOSED.test(got) && !got.includes('MESSAGE') && !got.includes('req_') && !got.includes('org-'); }),
        typeof PK.refusalWords === 'function' ? JSON.stringify(samples.map(([status, text]) => PK.refusalWords(status, text))) : 'no function');
      // mutants of the sweep: the old line put back in the handler, and in tashkeel
      const askNow = fs.readFileSync(path.join(API_DIR, 'ask.js'), 'utf8');
      const oldAsk = askNow.replace("console.error('[ask] gen upstream', refusalWords(g.status, errText));", "console.error('[ask] gen upstream', g.status, errText.slice(0, 300));");
      const tashNow = fs.readFileSync(path.join(API_DIR, 'tashkeel.js'), 'utf8');
      const oldTash = tashNow.replace("console.error('[tashkeel] upstream ' + refusalWords(response.status, errorText));", "console.error('[tashkeel] upstream ' + response.status + ': ' + errorText.slice(0, 200));");
      ok('M1c MUTANTS KILLED: with the old line back in the handler, or in tashkeel, the sweep of M1a finds it',
        oldAsk !== askNow && oldTash !== tashNow && !upstreamLines(oldAsk).every(closedLine) && !upstreamLines(oldTash).every(closedLine) && upstreamLines(askNow).every(closedLine) && upstreamLines(tashNow).every(closedLine)
        && handsText(oldAsk).length === 1 && handsText(oldTash).length === 1 && handsText(askNow).length === 0 && handsText(tashNow).length === 0);
    }
    // ── N. CC25 L (2026-12-19): THE LOG SAYS WHY ───────────────────────────────────────────────────────────────────────────────────
    // MEASURED (LIVE10): the judge kept 0 of 12 candidates and no line said which; a reading came back unparsable and the line said that
    // word alone; a worldly answer of 1,248 characters ended on the apology behind seven codes. Four additions, each a field or a line of
    // numbers, record ids and closed words. One row a field; the builders are driven with a marker in every place a text could ride.
    {
      const url = (rel) => require('url').pathToFileURL(path.join(REPO, rel)).href;
      const BW = await import(url('lib/before-writing-v2.js'));
      const RP = await import(url('lib/request-plan.js'));
      const TK = await import(url('lib/turn-kind.js'));
      const EA = await import(url('lib/empty-answer.js'));
      const askNow = fs.readFileSync(path.join(API_DIR, 'ask.js'), 'utf8');
      const callsOf = (source, tag) => scan.consoleCalls(source).filter((c) => c.text.includes("'" + tag + "'"));
      const keysOf = (source, tag) => callsOf(source, tag).map((c) => [...new Set(scan.objectKeys(c.text))].sort().join(','));
      const TEXT = 'READER-TEXT-MARKER-7C1D \u0645\u0627 \u062d\u0643\u0645';

      // L1 -- [bw2/why]
      const whyCalls = callsOf(askNow, '[bw2/why]');
      ok('N1a [L1] the line that says why is printed once, in the path\'s own callback, and prints four names straight from what bw2WhyOf built: shown, rows, searched, searches',
        whyCalls.length === 1 && askNow.includes("onWhy: (why) => console.log('[bw2/why]', { shown: why.shown, rows: why.rows, searched: why.searched, searches: why.searches }),")
        && keysOf(askNow, '[bw2/why]')[0] === 'rows,searched,searches,shown', JSON.stringify(keysOf(askNow, '[bw2/why]')));
      const CAND = /^(?:fatwa|encyclopedia|lib_book|lesson|other) (?:none|other|[A-Za-z0-9_.:\/|#=+~@,-]{1,64}) seen=\d+ given=\d+ d=(?:0|1|2|none) o=(?:\d+|none)$/;
      const SEARCH = /^(?:fatwa|library|encyclopedia|lessons|other) part=(?:whole|\d+) form=(?:own_words|completed|pointed|phrase|meaning|other) words=\d+ hits=(?:\d+|late)$/; // (CC26 H: `pointed`; CC30 M: `meaning`)
      const dirty = [
        { kind: 'fatwa', recordId: 'binbaz:1234', title: TEXT, text: TEXT, passage: TEXT, publisher: TEXT, url: 'https://x.invalid/' + TEXT },
        { kind: TEXT, recordId: TEXT, title: TEXT },
        { kind: 'lib_book', recordId: 'lib:77/p.3' },
        { kind: 'lesson' },
      ];
      const why = BW.bw2WhyOf({ candidates: dirty, judged: { seen: [900, TEXT, 12, -4], decisions: [2, TEXT, 0, null], places: [1, TEXT, null, 0] },
        given: (row) => (row === dirty[0] ? 3500 : TEXT),
        searches: [{ source: 'fatwa', part: 'whole', form: 'own_words', words: 7, hits: 3 }, { source: TEXT, part: TEXT, form: TEXT, words: TEXT, hits: null },
          { source: 'library', part: 2, form: 'completed', words: 5, hits: 0 }] });
      ok('N1b [L1] a candidate is "kind id seen given d o" and nothing else: a kind off the closed list is "other", an id is printed only where it is one (a text that stood in for an id is "other", no id is "none"), a count that is not a number is 0, a decision off 0/1/2 is "none"',
        why.shown === 4 && why.rows.length === 4 && why.rows.every((line) => CAND.test(line))
        && why.rows[0] === 'fatwa binbaz:1234 seen=900 given=3500 d=2 o=1' && why.rows[1] === 'other other seen=0 given=0 d=none o=none'
        && why.rows[2] === 'lib_book lib:77/p.3 seen=12 given=0 d=0 o=none' && why.rows[3] === 'lesson none seen=0 given=0 d=none o=none', JSON.stringify(why.rows));
      ok('N1c [L1] a search is "source part form words hits" and nothing else: the count of words asked and never a word, a source or a form off its closed list is "other", a search that had not answered is "late"',
        why.searched === 3 && why.searches.every((line) => SEARCH.test(line)) && why.searches[0] === 'fatwa part=whole form=own_words words=7 hits=3'
        && why.searches[1] === 'other part=whole form=other words=0 hits=late' && why.searches[2] === 'library part=2 form=completed words=5 hits=0', JSON.stringify(why.searches));
      ok('N1d [L1] THE RUNTIME TOOTH: with a marker and Arabic letters in every field of every candidate and search, the whole line is ASCII and holds no word of the marker',
        /^[\x20-\x7e]*$/.test(JSON.stringify(why)) && !/READER|TEXT-MARKER/.test(JSON.stringify(why)) && !/[\u0600-\u06ff]/.test(JSON.stringify(why))
        && Object.isFrozen(BW.BW2_WHY_KINDS) && Object.isFrozen(BW.BW2_SEARCH_FORMS) && BW.BW2_WHY_MAX === 40, JSON.stringify(why).slice(0, 300));
      const many = BW.bw2WhyOf({ candidates: Array.from({ length: 55 }, (_, i) => ({ kind: 'fatwa', recordId: 'r' + i })), searches: Array.from({ length: 50 }, () => ({ source: 'fatwa', part: 'whole', form: 'own_words', words: 1, hits: 1 })) });
      ok('N1e [L1] the line is bounded: at most BW2_WHY_MAX candidates and searches are listed, and the two counts still say how many there were', many.shown === 55 && many.rows.length === 40 && many.searched === 50 && many.searches.length === 40);

      // L2 -- [reading]
      const readingKeys = keysOf(askNow, '[reading]');
      ok('N2a [L2] (CC33 R4: three lines now -- a stretch\'s own reading writes the third, marked "stretch") an unparsable reading says three things more, each from the outcome\'s own closed record: stop, outTokens, began -- on the first asking\'s line and on the second\'s, which is marked "again" and says "cancelled" where it was not waited for',
        readingKeys.length === 3 && readingKeys.filter((keys) => keys.split(',').includes('stretch')).length === 1
        && askNow.split('{ stop: heard.reply.stop, outTokens: heard.reply.outTokens, began: heard.reply.began }').length === 2 && askNow.includes("outcome: left ? 'cancelled' : heard.state") && readingKeys.every((keys) => ['began', 'outTokens', 'stop'].every((k) => keys.split(',').includes(k)))
        && readingKeys.filter((keys) => keys.split(',').includes('again')).length === 1
        && askNow.split('{ stop: readingOutcome.reply.stop, outTokens: readingOutcome.reply.outTokens, began: readingOutcome.reply.began }').length === 2
        && askNow.split('{ stop: read.reply.stop, outTokens: read.reply.outTokens, began: read.reply.began }').length === 2
        && askNow.includes("outcome: unheard ? 'cancelled' : read.state"), JSON.stringify(readingKeys));
      // CC27 A3 (2026-12-20): what a reading spent, on both [reading] lines, under three literal names (so the review of names above reads them)
      ok('N2a2 [CC27 A3] (CC33 R4: and the third, of a stretch\'s own reading) each of the two [reading] lines carries the three counts of what that reading spent under literal names -- inTokens, outTokens, cacheReadTokens -- each taken from the outcome through readingSpent, which gives a whole number or null whatever it is handed',
        readingKeys.length === 3 && readingKeys.every((keys) => ['inTokens', 'outTokens', 'cacheReadTokens'].every((k) => keys.split(',').includes(k)))
        && askNow.split('inTokens: spentStretch.inTokens, outTokens: spentStretch.outTokens, cacheReadTokens: spentStretch.cacheReadTokens,').length === 2 && askNow.split('const spentStretch = readingSpent(heard);').length === 2
        && askNow.split('inTokens: spentFirst.inTokens, outTokens: spentFirst.outTokens, cacheReadTokens: spentFirst.cacheReadTokens,').length === 2 && askNow.split('const spentFirst = readingSpent(readingOutcome);').length === 2
        && askNow.split('inTokens: spentAgain.inTokens, outTokens: spentAgain.outTokens, cacheReadTokens: spentAgain.cacheReadTokens,').length === 2 && askNow.split('const spentAgain = readingSpent(read);').length === 2
        && JSON.stringify(RP.readingSpent({ spent: { inTokens: TEXT, outTokens: { text: TEXT }, cacheReadTokens: [TEXT] } })) === '{"inTokens":null,"outTokens":null,"cacheReadTokens":null}'
        && JSON.stringify(RP.readingSpent({ spent: { inTokens: 1500.7, outTokens: 44, cacheReadTokens: 0 } })) === '{"inTokens":1500,"outTokens":44,"cacheReadTokens":0}' && JSON.stringify(RP.readingSpent({ spent: TEXT })) === '{"inTokens":null,"outTokens":null,"cacheReadTokens":null}', JSON.stringify(readingKeys));
      const began = (raw) => RP.replyBegan(raw);
      ok('N2b [L2] how a reply began is one of four words whatever it holds: object, fenced, prose, empty',
        began('{"parts":[') === 'object' && began('  \n{') === 'object' && began('```json\n{') === 'fenced' && began(TEXT) === 'prose' && began('') === 'empty' && began('  \n ') === 'empty' && began(null) === 'empty'
        && JSON.stringify(RP.READING_BEGAN) === '["object","fenced","prose","empty"]' && Object.isFrozen(RP.READING_BEGAN));
      const rec = (raw, meta) => JSON.stringify(RP.replyRecord(raw, meta));
      ok('N2c [L2] the record of an unreadable reply is closed: the provider\'s stop reason from its list (another is "other", none is "none"), its output tokens as a whole number or null, the opening word -- and no character of the reply',
        rec(TEXT, { stop: 'max_tokens', outTokens: 700 }) === '{"stop":"max_tokens","outTokens":700,"began":"prose"}'
        && rec('{' + TEXT, { stop: TEXT, outTokens: TEXT }) === '{"stop":"other","outTokens":null,"began":"object"}'
        && rec('', { stop: '', outTokens: null }) === '{"stop":"none","outTokens":null,"began":"empty"}' && rec(TEXT, null) === '{"stop":"none","outTokens":null,"began":"prose"}'
        && rec('{', { stop: 'end_turn', outTokens: 41.9 }) === '{"stop":"end_turn","outTokens":41,"began":"object"}' && Object.isFrozen(RP.READING_STOPS));
      // CC38 L1 (2026-12-25): why a reply is no plan. MEASURED (LIVE26): six readings of a voice call ended unparsable in nine tokens inside a fence and
      // the line could not say which of the parser's returns refused the reply, nor whether the reply held the keys the instruction names.
      const FOUR = ['noPlan', 'hadTurn', 'hadTask', 'hadParts'];
      // CC40 U1 (2026-12-26): THIS ROW IS MOVED, AND WHY. It said the record stands on an unparsable outcome alone. The lead's order (EZIK-ORDER-CC40, part
      // U1): a well-formed object with no part is the outcome `nothing`, no longer `unparsable` -- and it is the reply these four names were written for
      // (which of its shapes it was). The reading gives the record on those TWO outcomes; the three lines print it as they did. Row P1 holds the new word.
      ok('N2d [CC38 L1; moved by CC40 U1] each of the three [reading] lines says, of an unparsable reply and of a reply that says nothing, why it is no plan and whether the object held the keys turn, task and parts -- four names, each from the outcome\'s own closed record (noPlan), which the reading gives on those two outcomes alone',
        readingKeys.length === 3 && readingKeys.every((keys) => FOUR.every((k) => keys.split(',').includes(k)))
        && askNow.split('...(readingOutcome.noPlan ? { noPlan: readingOutcome.noPlan.why, hadTurn: readingOutcome.noPlan.hadTurn, hadTask: readingOutcome.noPlan.hadTask, hadParts: readingOutcome.noPlan.hadParts } : {}),').length === 2
        && askNow.split('...(!unheard && read.noPlan ? { noPlan: read.noPlan.why, hadTurn: read.noPlan.hadTurn, hadTask: read.noPlan.hadTask, hadParts: read.noPlan.hadParts } : {}) });').length === 2
        && askNow.split('...(!left && heard.noPlan ? { noPlan: heard.noPlan.why, hadTurn: heard.noPlan.hadTurn, hadTask: heard.noPlan.hadTask, hadParts: heard.noPlan.hadParts } : {}) });').length === 2
        && askNow.split('.noPlan').length === 16 && askNow.split('noPlan').length === 19
        && fs.readFileSync(path.join(REPO, 'lib', 'request-plan.js'), 'utf8').split("...(state === 'unparsable' && noPlan ? { noPlan } : {}), ").length === 2
        && fs.readFileSync(path.join(REPO, 'lib', 'request-plan.js'), 'utf8').split("...(state === 'nothing' ? { reply: replyRecord(replySeen, replyMeta), ...(noPlan ? { noPlan } : {}) } : {}), ").length === 2
        && fs.readFileSync(path.join(REPO, 'lib', 'request-plan.js'), 'utf8').split('{ noPlan }').length === 3, JSON.stringify(readingKeys));
      const noPlanOf = (raw) => JSON.stringify(RP.noPlanRecord(raw));
      const FENCE = String.fromCharCode(96).repeat(3);
      ok('N2e [CC38 L1] the record of a reply that is no plan is closed: one word of a frozen list of eight (or none, where the parser reads a plan) and three booleans, whatever the reply holds -- and no character of the reply, of a key\'s value or of a part',
        JSON.stringify(RP.NO_PLAN_WHY) === '["no_object","parts_not_list","parts_empty","parts_many","part_not_object","part_short","parts_of_task","threw"]' && Object.isFrozen(RP.NO_PLAN_WHY)
        && noPlanOf(TEXT) === '{"why":"no_object","hadTurn":false,"hadTask":false,"hadParts":false}' && noPlanOf(null) === noPlanOf(TEXT) && noPlanOf('[' + JSON.stringify(TEXT) + ']') === noPlanOf(TEXT) && noPlanOf(FENCE + 'json\n' + FENCE) === noPlanOf(TEXT)
        && noPlanOf(JSON.stringify({ turn: TEXT, task: { ops: [TEXT] }, src: TEXT })) === '{"why":"parts_not_list","hadTurn":true,"hadTask":true,"hadParts":false}'
        && noPlanOf(JSON.stringify({ parts: TEXT })) === '{"why":"parts_not_list","hadTurn":false,"hadTask":false,"hadParts":true}'
        && noPlanOf('{"parts":[]}') === '{"why":"parts_empty","hadTurn":false,"hadTask":false,"hadParts":true}' && noPlanOf(FENCE + 'json\n{"parts":[]}\n' + FENCE) === noPlanOf('{"parts":[]}')
        && noPlanOf(JSON.stringify({ turn: TEXT, parts: [] })) === '{"why":"parts_empty","hadTurn":true,"hadTask":false,"hadParts":true}'
        && noPlanOf(JSON.stringify({ parts: [1, 2, 3, 4, 5, 6].map(() => ({ q: TEXT })) })) === '{"why":"parts_many","hadTurn":false,"hadTask":false,"hadParts":true}'
        && noPlanOf(JSON.stringify({ parts: [TEXT] })) === '{"why":"part_not_object","hadTurn":false,"hadTask":false,"hadParts":true}'
        && noPlanOf(JSON.stringify({ parts: [{ q: 'MARKER7C1D' }] })) === '{"why":"part_short","hadTurn":false,"hadTask":false,"hadParts":true}'
        && noPlanOf(JSON.stringify({ parts: [{ q: TEXT, kind: 'ruling' }] })) === '{"why":"","hadTurn":false,"hadTask":false,"hadParts":true}'
        && noPlanOf({ toString() { throw new Error(TEXT); } }) === '{"why":"threw","hadTurn":false,"hadTask":false,"hadParts":false}'
        // (the record agrees with the parser: a word where it reads no plan, none where it reads one)
        && [TEXT, '{}', '{"parts":[]}', JSON.stringify({ parts: [{ q: 'MARKER7C1D' }] }), JSON.stringify({ parts: [{ q: TEXT, kind: 'ruling' }] })].every((raw) => (RP.parsePlan(raw) === null) === (RP.noPlanRecord(raw).why !== '')));

      // L3 -- [halves]
      // (CC26 K: an eleventh name, `worldlyKept`, on each of the three seats: section O)
      // (CC36 L: three names more on each of the three seats, written on a spoken turn alone -- spoken, tagsHeld, marksUnwritten)
      const TEN = 'asked,divider,first,firstBy,head,judgeGiven,marksUnwritten,path,religiousGiven,spoken,tagsHeld,worldly,worldlyGiven,worldlyKept';
      const halvesKeys = keysOf(askNow, '[halves]');
      ok('N3a [L3] each of the three seats that write the [halves] line says what the two writers and the judge were given, whether the divider was sent, and which rule set "first"',
        halvesKeys.length === 3 && halvesKeys.every((keys) => keys === TEN), JSON.stringify(halvesKeys));
      const givenAt = askNow.indexOf('const halvesGiven = ');
      // (CC25 S1/S2: the words are no longer literals of the handler: they come from lib/turn-kind.js halfGiven, which returns one of the two)
      const givenLine = askNow.slice(givenAt, askNow.indexOf(';\n', givenAt));
      const givenWords = [TK.halfGiven({ worldly: 'a b', religious: 'c d', asked: { worldly: ['q one'], religious: [] } }, 'worldly').given, TK.halfGiven({ worldly: 'a b', religious: 'c d', asked: { worldly: ['q one'], religious: [] } }, 'religious').given, TK.halfGiven(null, 'religious').given];
      ok('N3b [L3] the words are closed: what a half is given is one of HALF_GIVEN (and "none" for the judge on the seat that has none), the rule is one of FIRST_RULES and comes from halvesOfTurn itself',
        givenAt > 0 && givenLine === 'const halvesGiven = halves ? { religious: religiousAsked.given, judge: religiousAsked.given, worldly: worldlyAsked.given } : null' && JSON.stringify(givenWords) === '["own_question","own_words","own_words"]'
        && givenWords.every((w) => TK.HALF_GIVEN.includes(w)) && JSON.stringify(TK.HALF_GIVEN) === '["own_question","own_words"]' && Object.isFrozen(TK.HALF_GIVEN)
        && askNow.split("judgeGiven: 'none'").length === 2 && askNow.split('firstBy: halves.firstBy').length === 4
        && Object.isFrozen(TK.FIRST_RULES) && TK.FIRST_RULES.every((w) => /^[a-z_]+$/.test(w))
        && /firstBy: /.test(fs.readFileSync(path.join(REPO, 'lib', 'turn-kind.js'), 'utf8')), JSON.stringify(givenWords));

      // L4 -- the seat that ended a turn
      const bw2At = askNow.indexOf("console.log('[bw2]', {");
      const bw2Block = askNow.slice(bw2At, askNow.indexOf('});', bw2At));
      const libNow = fs.readFileSync(path.join(REPO, 'lib', 'before-writing-v2.js'), 'utf8');
      ok('N4a [L4] the [bw2] line prints endSeat straight from the telemetry object, and every seat of the path that writes it writes a word of BW2_END_SEATS through bw2EndSeat',
        bw2Block.includes('endSeat: t.endSeat,') && (libNow.match(/telemetry\.endSeat = /g) || []).length === 5 && (libNow.match(/telemetry\.endSeat = bw2EndSeat\(/g) || []).length === 5
        && libNow.includes('endSeat: null, // CC25 L4') && BW.bw2EndSeat('judge_none') === 'judge_none' && BW.bw2EndSeat(TEXT) === 'other' && BW.bw2EndSeat(undefined) === 'other'
        && Object.isFrozen(BW.BW2_END_SEATS) && BW.BW2_END_SEATS.every((w) => /^[a-z_]+$/.test(w)));
      const seat = (degraded, stop, providerFailed) => EA.emptySeatOf({ degraded, stop, providerFailed });
      const B5 = ['reject_withheld:0', 'reject_retry:still_cut:1', 'reject_retry_ms:6124', 'empty_answer:no_prose:0', 'empty_retry:budget_spent:reject_retry', 'empty_answer_withheld:0', 'delivery_short:reject_unrepaired:not_told_because_nothing_was_delivered'];
      ok('N4b [L4] the seat that emptied a reply is one closed word read from the loop\'s own record: LIVE10 B5\'s seven codes say reviewer_reject; a hollow answer withheld, a deadline, a refusal and a lost call each say their own; anything else is no_text',
        seat(B5, 'end_turn', false) === 'reviewer_reject' && seat(['empty_answer:no_prose:14', 'empty_answer_withheld:14'], 'end_turn', false) === 'hollow_withheld'
        && seat(['deadline_turn_no_write'], null, false) === 'deadline' && seat(B5, 'refusal', false) === 'refusal' && seat(B5, 'end_turn', true) === 'provider'
        && seat([], 'end_turn', false) === 'no_text' && seat([TEXT, 'reject_withheld:01'], TEXT, 'yes') === 'no_text' && seat(null, null, null) === 'no_text'
        && Object.isFrozen(EA.EMPTY_SEATS) && [B5, [], [TEXT]].every((codes) => EA.EMPTY_SEATS.includes(seat(codes, null, false))));
      ok('N4c [L4] the word stands on the two lines the loop\'s seat already writes: endSeat on [free-brain/turn], seat on [free-brain/empty], both the one word computed outside the print',
        askNow.split('endSeat: emptySeat,').length === 2 && askNow.split('seat: emptySeat,').length === 2
        && askNow.split('const emptySeat = !out.text ? emptySeatOf({ degraded: out.degraded, stop: out.deliveredStop, providerFailed: isProviderFailureWord(out.failure) }) : null;').length === 2);
      const endCalls = callsOf(askNow, '[free-brain/end]');
      const END_SEATS = ['provider_lost', 'worldly_refusal', 'worldly_empty', 'worldly_last_resort', 'refusal', 'unsourced', 'unsourced_ruling', 'document_withheld'];
      const endWords = endCalls.flatMap((c) => [...c.text.matchAll(/(?:seat|\?|:) '([a-z_]+)'/g)].map((m) => m[1]));
      ok('N4d [L4] the six exits below the turn line that end a turn on the apology or on the not-found line alone each write one line of two closed words: the seat, and what the turn ended on',
        endCalls.length === 6 && keysOf(askNow, '[free-brain/end]').every((keys) => keys === 'ends,seat')
        && endWords.every((w) => END_SEATS.includes(w) || w === 'apology' || w === 'not_found') && END_SEATS.every((w) => endWords.includes(w))
        && endCalls.every((c) => /ends: '(?:apology|not_found)'/.test(c.text)), JSON.stringify(endWords));

      // mutants of this section (in memory)
      const leak = askNow.replace('{ shown: why.shown, rows: why.rows, searched: why.searched, searches: why.searches }', '{ shown: why.shown, rows: why.rows, searched: why.searched, searches: why.searches, asked: questionText }');
      // (CC36 L: the older road's seat says the divider was written on a written turn and not on a spoken one -- `divider: !spoken`; the field is the one the mutant takes away)
      const dropped = askNow.replace(' divider: !spoken, firstBy: halves.firstBy,', ' firstBy: halves.firstBy,');
      const endText = askNow.replace("console.log('[free-brain/end]', { seat: 'refusal', ends: 'not_found' });", "console.log('[free-brain/end]', { seat: 'refusal', ends: 'not_found', replyText: readerText });");
      ok('N5 MUTANTS KILLED: the reader\'s question put on the [bw2/why] line is a denied source; a [halves] seat that loses its divider field no longer has the ten names; a [free-brain/end] line handed the reply prints an unreviewed name',
        leak !== askNow && sweep(leak, 'api/ask.js').some((x) => x.rule === 'A')
        && dropped !== askNow && !keysOf(dropped, '[halves]').every((keys) => keys === TEN)
        && endText !== askNow && sweep(endText, 'api/ask.js').some((x) => x.rule === 'B'));

      // ── O. CC26 K (2026-12-20): A GENERAL ANSWER THAT KEPT ITS SOUND SENTENCES SAYS SO, IN CLOSED WORDS AND NUMBERS ──
      const turnCall = callsOf(askNow, '[free-brain/turn]');
      ok('O1 [K] the [free-brain/turn] line carries `kept` once, built from the loop\'s own record alone: the actions, how many sentences were struck, how many stand, and one of two words for the rewrite',
        turnCall.length === 1 && askNow.split("kept: out.reviewKept ? { actions: out.reviewKept.actions, struck: out.reviewKept.sentences, sound: out.reviewKept.sound, rewrite: (out.rejectRetries || 0) > 0 ? 'asked' : 'not_asked' } : null,").length === 2
        && turnCall[0].text.includes('kept: out.reviewKept ?') && ['actions', 'struck', 'sound', 'rewrite'].every((k) => scan.objectKeys(turnCall[0].text).includes(k)));
      const row = (action, more = {}) => ({ sentence: 1, domain: 'general', action, evidenceId: null, ...more });
      const dirtyVerdict = { domain: 'general', sentences: [row('replaced-unsupported-dynamic-claim', { before: TEXT, after: TEXT }), row('removed-unsupported-attribution', { before: TEXT }),
        row(TEXT), row('tagged-stable-general-knowledge', { before: TEXT })], counts: { [TEXT]: 3 } };
      const keptRecord = loop.keptWithStruck(dirtyVerdict);
      ok('O2 [K] THE RUNTIME TOOTH: with a marker and Arabic letters in every row of the verdict, the record holds the names of the door\'s own list and integers, and no word of the marker',
        keptRecord && JSON.stringify(Object.keys(keptRecord).sort()) === '["actions","sentences","sound"]'
        && JSON.stringify(keptRecord.actions) === '{"replaced-unsupported-dynamic-claim":1,"removed-unsupported-attribution":1}' && keptRecord.sentences === 2 && keptRecord.sound === 2
        && /^[\x20-\x7e]*$/.test(JSON.stringify(keptRecord)) && !/READER|TEXT-MARKER/.test(JSON.stringify(keptRecord)), JSON.stringify(keptRecord));
      const keptText = askNow.replace("rewrite: (out.rejectRetries || 0) > 0 ? 'asked' : 'not_asked' } : null,", "rewrite: (out.rejectRetries || 0) > 0 ? 'asked' : 'not_asked', struckText: out.text } : null,");
      ok('O1b [K] the worldly part of a turn of two parts writes no turn line, so the same four names stand on each of the three [halves] seats under `worldlyKept`, read from that part\'s own record and null where the live-number rule emptied it',
        askNow.split('worldly: halfHead.outcome, worldlyKept: halfHead.kept,').length === 4 && askNow.split('halfHead.kept = keptHalf;').length === 2 && askNow.split('if (printed.emptied) keptHalf = null;').length === 2
        && askNow.split("let keptHalf = text && done.reviewKept ? { actions: done.reviewKept.actions, struck: done.reviewKept.sentences, sound: done.reviewKept.sound, rewrite: (done.rejectRetries || 0) > 0 ? 'asked' : 'not_asked' } : null;").length === 2);
      const turnLine = callsOf(askNow, '[turn]');
      ok('O4 [T] the [turn] line says which case decided after a lost reading and a worldly witness: one of four closed words, set in one place from the second reading\'s closed outcome and printed only where it was set',
        // (CC36 L: the line now ends on the one field of a spoken turn, after the second reading's word)
        turnLine.length === 1 && askNow.split("...(turnTold.second ? { secondReading: turnTold.second } : {}), // (CC31 D5: piecesOut, piecesTo)\n        ...(spoken ? { spoken: true } : {}) });").length === 2 && askNow.split('turnTold.second = ').length === 2
        && askNow.split("if (oneWord) turnTold.second = saysWorldly(secondRead) ? 'worldly' : (lostReading(secondRead) ? 'lost' : (secondRead ? 'not_worldly' : 'unheard'));").length === 2
        && askNow.split("askings: [], second: '' };").length === 2);
      // ── P. CC40 U5 (2026-12-26): THE READING'S WORD «NOTHING» AND THE KIND «TALK», IN CLOSED WORDS ──
      const rpNow = fs.readFileSync(path.join(REPO, 'lib', 'request-plan.js'), 'utf8'); const tkNow = fs.readFileSync(path.join(REPO, 'lib', 'turn-kind.js'), 'utf8');
      const stateOf = async (raw, env = {}) => { const o = await RP.startReading({ messages: [{ role: 'user', content: TEXT + ' ' + TEXT }], ask: async () => raw, env }).promise; return JSON.stringify([o.state, o.reply || null, o.noPlan || null]); };
      const P1 = [await stateOf('{}'), await stateOf(JSON.stringify({ turn: TEXT, src: TEXT })), await stateOf(JSON.stringify({ turn: TEXT, parts: [] })), await stateOf(TEXT), await stateOf(JSON.stringify({ parts: TEXT })), await stateOf('{}', { CC40_U_KIND_TALK: 'off' })];
      ok('P1 [CC40 U1] the [reading] line\'s outcome is the reading\'s own closed state, and the list holds the word of a message that asks nothing apart from the word of a reply that cannot be read: the word nothing is given at one place, from the reply\'s shape alone, and its outcome carries the same closed records an unreadable one carries (stop, tokens, opening word; why it is no plan and three booleans) -- with a marker and Arabic letters in every value of the reply, no character of it',
        JSON.stringify(RP.PLAN_STATES) === '["off","not_asked","plan","timeout","error","unparsable","invalid","task","nothing"]' && Object.isFrozen(RP.PLAN_STATES)
        && rpNow.split("return done('nothing');").length === 2 && rpNow.split("if (!taskOk && cureOn('MK', env) && nothingReply(raw, noPlan)) return done('nothing');").length === 2
        && P1[0] === '["nothing",{"stop":"none","outTokens":null,"began":"object"},{"why":"parts_not_list","hadTurn":false,"hadTask":false,"hadParts":false}]'
        && P1[1] === '["nothing",{"stop":"none","outTokens":null,"began":"object"},{"why":"parts_not_list","hadTurn":true,"hadTask":false,"hadParts":false}]'
        && P1[2] === '["nothing",{"stop":"none","outTokens":null,"began":"object"},{"why":"parts_empty","hadTurn":true,"hadTask":false,"hadParts":true}]'
        && P1[3] === '["unparsable",{"stop":"none","outTokens":null,"began":"prose"},{"why":"no_object","hadTurn":false,"hadTask":false,"hadParts":false}]'
        && P1[4] === '["unparsable",{"stop":"none","outTokens":null,"began":"object"},{"why":"parts_not_list","hadTurn":false,"hadTask":false,"hadParts":true}]'
        && P1[5] === '["unparsable",{"stop":"none","outTokens":null,"began":"object"},{"why":"parts_not_list","hadTurn":false,"hadTask":false,"hadParts":false}]'
        && P1.every((line) => !/READER|TEXT-MARKER|[\u0600-\u06ff]/u.test(line))
        && askNow.includes('outcome: readingOutcome.state, reason: readingOutcome.reason || null,') && askNow.includes("outcome: unheard ? 'cancelled' : read.state") && askNow.includes("outcome: left ? 'cancelled' : heard.state"), JSON.stringify(P1));
      // (the [turn] line's object is built in one function and printed by one console call that holds no key of it, so the sweep of names above does not
      // read it: these pins are what holds the key, its one printing seat and its three assignments, each from a closed word)
      const talkPins = (src) => src.split('...(talkTold ? { talkBy: talkTold } : {}),').length === 2 && src.split('talkBy:').length === 2 && src.split('talkTold = ').length === 4
        && src.split("let talkTold = '';").length === 2 && src.split('if (talkBy) talkTold = talkBy;').length === 2 && src.split("if (talkMinor) talkTold = 'witness';").length === 2
        && src.split("else if (talkBy && sorterState === 'worldly') noteTurn('talk', 'talk');").length === 2 && src.split("noteTurn('talk'").length === 2
        && src.split('const talkBy = !talkMay ? \'\' : (talkFirst === \'witness\' ? \'witness\' : (talkFirst === \'again\' ? talkWord(readingOutcome, witnessWord, talkRead) : (oneWord ? talkWord(readingOutcome, witnessWord, secondRead) : \'\')));').length === 2;
      ok('P2 [CC40 U5] the [turn] line says kind talk and, in one closed word, which second word made it: the key talkBy is printed in one place, only where it was set, and it is set in three places from closed outcomes alone -- the rule\'s own word for an adult (witness | reading, lib/turn-kind.js talkWord over TALK_BY) and the witness for a reader who is not an adult; the kind is the sixth of the closed list and the outcome word of an adult\'s talk turn is written at one seat',
        turnLine.length === 1 && talkPins(askNow)
        && JSON.stringify(TK.TALK_BY) === '["witness","reading"]' && Object.isFrozen(TK.TALK_BY) && JSON.stringify(TK.TURN_KINDS) === '["religious","worldly","both","task","unsure","talk"]' && Object.isFrozen(TK.TURN_KINDS)
        && [[{ state: 'nothing' }, 'worldly'], [{ state: 'nothing' }, TEXT], [{ state: 'nothing' }, TEXT, { state: 'nothing' }], [{ state: 'unparsable' }, 'worldly', { state: 'nothing' }], [{ state: TEXT }, TEXT, { state: TEXT }]].every((args) => ['', 'witness', 'again', 'reading'].includes(TK.talkWord(...args)))
        && tkNow.split('export function talkWord(').length === 2);
      // mutants of this section (in memory): the reader's question printed under the key; the key set a fourth time, from the reading's own turn word; the rule's word replaced by a word of the reply
      const talkLeak = askNow.replace('...(talkTold ? { talkBy: talkTold } : {}),', '...(talkTold ? { talkBy: questionText } : {}),');
      const talkFourth = askNow.replace('if (talkBy) talkTold = talkBy;', 'if (talkBy) talkTold = talkBy; else talkTold = readingSaid;');
      const talkOther = askNow.replace("(talkFirst === 'again' ? talkWord(readingOutcome, witnessWord, talkRead) :", "(talkFirst === 'again' ? String(talkRead && talkRead.reason) :");
      ok('P3 MUTANTS KILLED: the reader\'s question printed under the key talkBy, the key set a fourth time from the reading\'s own turn word, and the rule\'s closed word replaced by a word of the second reading each break the pins of P2',
        talkLeak !== askNow && !talkPins(talkLeak) && talkFourth !== askNow && !talkPins(talkFourth) && talkOther !== askNow && !talkPins(talkOther));
      // CC40 T: the form a talk turn's reading named, on the [turn] line (the same key the [bw2] line prints for a turn of the gather road)
      const formPins = (src) => src.split('...(talkFormTold ? { formAsked: talkFormTold } : {}),').length === 2 && src.split('talkFormTold = ').length === 3 && src.split("let talkFormTold = '';").length === 2
        && src.split("if (talkForm) talkFormTold = talkForm.join(',');").length === 2 && src.split('const formNamed = (read) => (read && Array.isArray(read.formAsked) && read.formAsked.length ? read.formAsked : null);').length === 2
        && src.split("const talkForm = talkBy && band === 'adult' && cureOn('TF') ? (formNamed(readingOutcome) || formNamed(talkRead) || formNamed(secondRead)) : null;").length === 2;
      const RP_T = await import(url('lib/request-plan.js'));
      const formWords = ['{"c":{"form":["table"]}}', '{"c":{"form":["' + TEXT + '","table","numbered","table"]}}', '{"c":{"form":"' + TEXT + '"}}', TEXT, '{"turn":"' + TEXT + '","c":{"form":[{"x":"' + TEXT + '"}]}}'].map((raw) => RP_T.nothingForm(raw));
      ok('P4 [CC40 T] the [turn] line of a talk turn says the form its reading named: the key formAsked is printed at one seat of that line, only where it was set, and it is set in one place -- the closed words of a reading\'s own outcome, joined by commas; the reader of a reply that holds no part keeps the words of the closed list alone (lib/request-plan.js nothingForm over PLAN_FORMS), each once in the order written, and no other text of the reply',
        formPins(askNow) && formWords.every((list) => Array.isArray(list) && list.every((w) => RP_T.PLAN_FORMS.includes(w))) && JSON.stringify(formWords) === '[["table"],["table","numbered"],[],[],[]]', JSON.stringify(formWords).replace(/[^\x20-\x7e]/g, '?'));
      const formLeak = askNow.replace('...(talkFormTold ? { formAsked: talkFormTold } : {}),', '...(talkFormTold ? { formAsked: questionText } : {}),');
      const formOther = askNow.replace("if (talkForm) talkFormTold = talkForm.join(',');", "if (talkForm) talkFormTold = talkForm.join(','); else talkFormTold = readingSaid;");
      ok('P5 MUTANTS KILLED: the reader\'s question printed under the key formAsked of the [turn] line, and the key set a second time from the reading\'s own turn word, each break the pins of P4',
        formLeak !== askNow && !formPins(formLeak) && formOther !== askNow && !formPins(formOther));
      // CC26 H: the two names of the [bw2] line
      const UN_O5 = await import(require('url').pathToFileURL(path.join(REPO, 'lib/bw2-units.js')).href); const BW_O5 = await import(require('url').pathToFileURL(path.join(REPO, 'lib/before-writing-v2.js')).href); const bwSrcO5 = fs.readFileSync(path.join(REPO, 'lib', 'before-writing-v2.js'), 'utf8');
      const openText = askNow.replace('          heldOpeningRules: t.heldOpeningRules, askedHadith: t.askedHadith,\n', '          heldOpeningRules: t.heldOpeningRules, askedHadith: t.askedHadith, askedHadithText: t.askedHadithText,\n');
      ok('O5 [H] the [bw2] line says which rule of the opening held a unit and where the asked hadith was read: two names, each printed once and straight from the telemetry, each a closed word or closed words joined by commas -- the list of ten rules and the list of four seats are frozen, and the telemetry is written from them in one place each',
        askNow.split('          heldOpeningRules: t.heldOpeningRules, askedHadith: t.askedHadith,\n').length === 2 && askNow.split('heldOpeningRules').length === 3 && askNow.split('askedHadith').length === 3
        && Object.isFrozen(UN_O5.BW2_OPENING_RULES) && UN_O5.BW2_OPENING_RULES.length === 10 && UN_O5.BW2_OPENING_RULES.every((word) => /^[a-z_]+$/.test(word))
        && Object.isFrozen(BW_O5.BW2_ASKED_HADITH_FROM) && BW_O5.BW2_ASKED_HADITH_FROM.join() === 'none,question,completed,given_text,subject' /* (CC40 H2: one more closed word) */
        && bwSrcO5.split('telemetry.heldOpeningRules = ').length === 2 && bwSrcO5.split('telemetry.askedHadith = pointed.from;').length === 2
        && bwSrcO5.includes("telemetry.heldOpeningRules = (Array.isArray(summary.openings) ? summary.openings : []).filter((word) => BW2_OPENING_RULES.includes(word)).join(',');")
        && BW_O5.pointedHadithOf({ question: TEXT, besideText: true, completed: [TEXT], givenText: TEXT }).from === 'none');
      ok('O5b [H] MUTANT KILLED: a [bw2] line handed the asked hadith itself prints an unreviewed name',
        openText !== askNow && sweep(openText, 'api/ask.js').some((x) => x.rule === 'B') && !sweep(askNow, 'api/ask.js').some((x) => x.rule === 'B'));
      ok('O3 [K] MUTANT KILLED: a `kept` handed the answer\'s text prints an unreviewed name',
        keptText !== askNow && sweep(keptText, 'api/ask.js').some((x) => x.rule === 'B') && !sweep(askNow, 'api/ask.js').some((x) => x.rule === 'B'));
      // ── Q. CC42 L (2026-12-26): WHY A PAGE WAS NOT GIVEN, WHY THE SEARCH BY MEANING BROUGHT NOTHING, WHY THE LIBRARY'S POOL WAS NOT ANSWERED ──
      // MEASURED (LIVE29 to LIVE31, 15 turns of the preview): pagesAsked 32, pagesRead 13, pagesGiven 10; fatwaNearAsked 10, fatwaNearFellBack 10;
      // libPoolAsked 10, libPoolFellBack 10 -- and the line held no word for why. Four names, each a number or one word of a frozen list.
      const FS_Q = await import(url('lib/fatwa-service.js')); const TOOLS_Q = await import(url('lib/free-brain/tools.js'));
      const fsNowQ = fs.readFileSync(path.join(REPO, 'lib', 'fatwa-service.js'), 'utf8'); const toolsNowQ = fs.readFileSync(path.join(REPO, 'lib', 'free-brain', 'tools.js'), 'utf8');
      const LINE_Q1 = '          ...(Number.isInteger(t.pagesKept) ? { pagesKept: t.pagesKept } : {}), ...(typeof t.pagesWhy === \'string\' && t.pagesWhy !== \'\' ? { pagesWhy: t.pagesWhy } : {}),\n';
      const LINE_Q2 = '          ...(typeof t.fatwaNearWhy === \'string\' && t.fatwaNearWhy !== \'\' ? { fatwaNearWhy: t.fatwaNearWhy } : {}), ...(typeof t.libPoolWhy === \'string\' && t.libPoolWhy !== \'\' ? { libPoolWhy: t.libPoolWhy } : {}),\n';
      ok('Q1 [CC42 L] the [bw2] line prints the four names once each, at one seat, straight from the telemetry and only on the turn that has them; each is written to the telemetry in one place, from the count or the closed word the path already holds',
        bw2Block.includes(LINE_Q1) && bw2Block.includes(LINE_Q2) && askNow.split(LINE_Q1).length === 2 && askNow.split(LINE_Q2).length === 2
        && askNow.split('pagesKept').length === 4 && askNow.split('pagesWhy').length === 5 && askNow.split('fatwaNearWhy').length === 5 && askNow.split('libPoolWhy').length === 5
        && libNow.split('telemetry.pagesKept = pages.kept; if (pages.why) telemetry.pagesWhy = pages.why;').length === 2 && libNow.split('telemetry.pagesKept').length === 2 && libNow.split('telemetry.pagesWhy').length === 2
        && libNow.split('if (nearCounted.why) telemetry.fatwaNearWhy = nearCounted.why;').length === 2 && libNow.split('telemetry.fatwaNearWhy').length === 2
        && libNow.split('if (libCounted.why) telemetry.libPoolWhy = libCounted.why;').length === 2 && libNow.split('telemetry.libPoolWhy').length === 2
        && libNow.split("Object.defineProperty(said, 'kept', { value: kept.length, enumerable: false });").length === 2 && libNow.split("Object.defineProperty(said, 'why', { value: why, enumerable: false });").length === 2
        && libNow.split('const said = { asked: reads.length, read: kept.filter((read) => !!read.page).length, given };').length === 2
        && fsNowQ.split('why: nearWhyOf(error, options.signal) } };').length === 2 && fsNowQ.split("near: { outcome: 'no_store', ms, why: 'store' } };").length === 2
        && toolsNowQ.split('if (ctx.libPoolCounts && !ctx.libPoolCounts.why) ctx.libPoolCounts.why = libPoolWhyOf(out);').length === 2
        && toolsNowQ.split("if (typeof said.why === 'string' && said.why && !ctx.nearCounts.why) ctx.nearCounts.why = said.why;").length === 2);
      // ---- R. CC43 K (2026-12-26): THREE COUNTS OF THE CARDS, BESIDE cardsSent
      {
        const LINE_R1 = "          unitsReleased: t.unitsReleased, unitsHeld: t.unitsHeld, cardsSent: t.cardsSent,\n          ...(Number.isInteger(t.cardsAtEnd) ? { cardsAtEnd: t.cardsAtEnd, cardsNeverSupported: t.cardsNeverSupported, cardsOverCeiling: t.cardsOverCeiling } : {}), //";
        const unitsNowR = fs.readFileSync(path.join(REPO, 'lib', 'bw2-units.js'), 'utf8');
        const wordedR = askNow.split('cardsOverCeiling: t.cardsOverCeiling').join('cardsOverCeiling: t.cardsOverCeiling, cardTitle: t.cardTitle');
        ok('R1 [CC43 K] the [bw2] line prints the three counts once each, at one seat beside cardsSent, straight from the telemetry and only on the turn whose release counted them; the turn copies them in one place from the release\'s summary; the summary builds each from a count it already holds (a number, a list\'s length), never from a row\'s text; MUTANT KILLED: the same line handed a card\'s title beside them prints an unreviewed name',
          bw2Block.includes(LINE_R1) && askNow.split(LINE_R1).length === 2 && askNow.split('cardsAtEnd').length === 4 && askNow.split('cardsNeverSupported').length === 3 && askNow.split('cardsOverCeiling').length === 3
          && libNow.split('  if (Number.isInteger(summary.cardsAtEnd)) { telemetry.cardsAtEnd = summary.cardsAtEnd; telemetry.cardsNeverSupported = summary.cardsNeverSupported; telemetry.cardsOverCeiling = summary.cardsOverCeiling; }').length === 2
          && libNow.split('telemetry.cardsAtEnd').length === 2 && libNow.split('telemetry.cardsNeverSupported').length === 2 && libNow.split('telemetry.cardsOverCeiling').length === 2
          // CC46 C: a waiting card takes no place until the end, so the ceiling is counted at two seats, and a summary read before the turn sends them adds those that will get none (a difference of two lengths, less the links that read the same as one shown: CC52B K)
          && unitsNowR.split('        ...(cardsWide ? { cardsAtEnd, cardsNeverSupported: [...owedCards.keys()].filter((row) => !waitingCards.has(row)).length, cardsOverCeiling: cardsOverCeiling + lateLeft } : {}),').length === 2 && unitsNowR.split('const lateLeft = lateAll - late.length - alikeLeft;').length === 2
          && unitsNowR.split('    cardsAtEnd += cardsSent - before;').length === 2 && unitsNowR.split('cardsOverCeiling += 1;').length === 3
          && wordedR !== askNow && sweep(wordedR, 'api/ask.js').some((x) => x.rule === 'B') && !sweep(askNow, 'api/ask.js').some((x) => x.rule === 'B'));
      }
      // ---- S. CC51 C (2026-12-28): WHY A TURN WENT ON WITHOUT THE ENCYCLOPEDIA -- one closed word and one flag
      {
        const LINE_S1 = "          ...(t.encycWithout ? { encycWithout: t.encycWithout } : {}), ...(t.encycMore === true ? { encycMore: true } : {}), //";
        const wordedS = askNow.replace('{ encycWithout: t.encycWithout } : {}),', '{ encycWithout: t.encycWithout, encycQuery: t.encycQuery } : {}),');
        ok('S1 [CC51 C] the [bw2] line prints the word and the flag once each, at one seat, only on the turn that has them; the word is written to the telemetry in one place and only where the frozen list holds it; the list is four lower-case words; MUTANT KILLED: the same line handed the asked words beside it prints an unreviewed name',
          bw2Block.includes(LINE_S1) && askNow.split(LINE_S1).length === 2 && askNow.split('encycWithout').length === 4 && askNow.split('encycMore').length === 3
          && libNow.split('  if (BW2_ENCYC_WITHOUT.includes(gathered.encycWithout)) telemetry.encycWithout = gathered.encycWithout;').length === 2 && libNow.split('telemetry.encycWithout').length === 2
          && libNow.split('  if (gathered.encycMore === true) telemetry.encycMore = true;').length === 2 && libNow.split('telemetry.encycMore').length === 2
          && Object.isFrozen(BW.BW2_ENCYC_WITHOUT) && JSON.stringify(BW.BW2_ENCYC_WITHOUT) === '["opening","late","gone","not_asked"]'
          && wordedS !== askNow && sweep(wordedS, 'api/ask.js').some((x) => x.rule === 'B') && !sweep(askNow, 'api/ask.js').some((x) => x.rule === 'B'));
      }
      const wordList = (list) => Array.isArray(list) && Object.isFrozen(list) && list.every((w) => /^[a-z_]+$/.test(w));
      const pageWords = [{ reason: 'lib_unreachable' }, { reason: 'lib_http_404' }, { reason: 'lib_http_429' }, { reason: 'lib_http_503' }, { reason: 'lib_page_not_found' }, { reason: 'lib_page_empty' }, { reason: TEXT }, null, { ok: true, page: { body: 7 } }].map((got) => BW.bw2PageWhyOf(got));
      const poolWords = [{ reason: 'lib_http_400' }, { reason: 'lib_http_404' }, { reason: 'lib_http_500' }, { reason: 'lib_unreachable' }, { reason: 'lib_invalid_json' }, { reason: TEXT }, null].map((out) => TOOLS_Q.libPoolWhyOf(out));
      const sumQ = [BW.bw2RankSum([{ asked: 1, fellBack: 1, closed: 0, ms: 5 }, { asked: 2, fellBack: 1, closed: 3, ms: 9, why: 'late' }, { asked: 0, fellBack: 0, closed: 0, ms: 0, why: 'http' }]),
        BW.bw2RankSum([{ asked: 1, fellBack: 0, closed: 0, ms: 5 }, null, { asked: 1, fellBack: 0, closed: 0, ms: 1, why: '' }, { asked: 0, fellBack: 0, closed: 0, ms: 0, why: 7 }])];
      ok('Q2 [CC42 L] the words are closed: three frozen lists of lower-case words; a page read that gave no page and a pool request that was not answered are each one word of their list whatever the reason holds; the sum of a door\'s counts carries the first word and adds no key where no count holds one',
        wordList(BW.BW2_PAGE_WHY) && JSON.stringify(BW.BW2_PAGE_WHY) === '["late","no_answer","no_route","rate","http","no_page","empty","held","no_opening","no_lead","other"]'
        && wordList(FS_Q.FATWA_NEAR_WHY) && JSON.stringify(FS_Q.FATWA_NEAR_WHY) === '["late","turn_end","no_answer","no_route","http","contract","build","store","other"]'
        && wordList(TOOLS_Q.LIB_POOL_WHY) && JSON.stringify(TOOLS_Q.LIB_POOL_WHY) === '["refused","no_route","http","no_answer","contract","other"]'
        && JSON.stringify(pageWords) === '["no_answer","no_route","rate","http","no_page","empty","other","other","other"]' && pageWords.every((w) => BW.BW2_PAGE_WHY.includes(w))
        && JSON.stringify(poolWords) === '["refused","no_route","http","no_answer","contract","other","other"]' && poolWords.every((w) => TOOLS_Q.LIB_POOL_WHY.includes(w))
        && JSON.stringify(sumQ[0]) === '{"asked":3,"fellBack":2,"closed":3,"ms":9,"why":"late"}' && JSON.stringify(sumQ[1]) === '{"asked":2,"fellBack":0,"closed":0,"ms":5}',
        JSON.stringify([pageWords, poolWords, sumQ]).replace(/[^\x20-\x7e]/g, '?'));
      // THE RUNTIME TOOTH: the reads beside the judge and the search by meaning themselves, each with a marker and Arabic letters in what it is handed
      const LEAD_Q = 'LEAD-OF-THE-PAGE-7C1D first words of the page before the passage. '; const PASS_Q = 'PASSAGE-OPENING-7C1D the passage as the library returned it, long enough to stand as its own opening in the page.';
      const rowQ = (n) => ({ kind: 'lib_book', recordId: 'lib:FC-000001:0005:00' + n, subjectId: 'FC-000001', locatorSpan: { volume: '1', pageStart: '4' + n }, text: PASS_Q + ' ' + n });
      const pagesQ = async (readPage, { kept = true, clock = null, tableRows = null } = {}) => {
        const cand = [rowQ(2)]; const reads = BW.startBw2PageReads({ candidates: cand, libFlagValue: 'on', readPage, ...(clock ? { now: clock } : {}) });
        const table = new Map(kept ? [[cand[0], { ...cand[0] }]] : []); if (tableRows) for (const r of tableRows) table.set(r, r);
        const said = await reads.settle(table); return [said.asked, said.read, said.given, said.kept, said.why];
      };
      const okPage = (body) => async () => ({ ok: true, page: { body } });
      let tickQ = 0; const jumpQ = () => { tickQ += 1; return tickQ === 1 ? 1000 : 9000; };
      const pageRuns = [
        await pagesQ(okPage(LEAD_Q + PASS_Q + ' 2')),                                  // given
        await pagesQ(okPage(LEAD_Q + PASS_Q + ' 2'), { kept: false }),                 // not kept: nothing is said
        await pagesQ(async () => ({ ok: false, reason: 'lib_http_429' })),             // the route refused for the rate
        await pagesQ(async () => ({ ok: false, reason: TEXT })),                       // a reason off the list
        await pagesQ(async () => { throw new Error(TEXT); }),                          // the reader threw
        await pagesQ(() => new Promise(() => {}), { clock: jumpQ }),                   // not back by the mark
        await pagesQ(okPage(LEAD_Q + TEXT)),                                           // the opening does not stand in the page
        await pagesQ(okPage(PASS_Q + ' 2 ' + LEAD_Q)),                                 // the page holds nothing before it
        await pagesQ(okPage(LEAD_Q + PASS_Q + ' 2'), { tableRows: [{ kind: 'lib_book', recordId: 'lib:FC-000001:0005:001', text: TEXT }] }), // the part before is a kept row
      ];
      const respQ = (status, body, type = 'application/json') => ({ ok: status >= 200 && status < 300, status, url: FS_Q.FATWA_NEAR_BASE + '/api/v1/fatwas/near', headers: { get: (k) => (String(k).toLowerCase() === 'content-type' ? type : null) }, text: async () => body });
      const nearQ = async (fetchImpl, signal = null) => { FS_Q.__fatwaTest.openNear(); const out = await FS_Q.searchFatwasNear({ currentQuestion: TEXT }, { fetchImpl, ...(signal ? { signal } : {}) }, async () => ({ status: 'OK' })); FS_Q.__fatwaTest.openNear(); return [out.near.outcome, out.near.why, out.records.length]; };
      const goneQ = new AbortController(); goneQ.abort();
      const nearRuns = [
        await nearQ(async () => respQ(404, TEXT)), await nearQ(async () => respQ(500, TEXT)), await nearQ(async () => { throw new TypeError(TEXT); }),
        await nearQ(async () => { throw new DOMException(TEXT, 'TimeoutError'); }), await nearQ(async () => respQ(200, JSON.stringify({ ok: true, schemaVersion: TEXT }))),
        await nearQ(async () => respQ(200, JSON.stringify({ ok: true, schemaVersion: 'fatwa-near-1', build: { records: 7 }, results: [] }))),
        await nearQ(async () => { throw new Error(TEXT); }), await nearQ(async () => { throw new Error(TEXT); }, goneQ.signal),
      ];
      ok('Q3 [CC42 L] THE RUNTIME TOOTH: through the reads beside the judge and through the search by meaning, with a marker and Arabic letters in every reason, page and reply -- a page given says no word; a passage not kept is not counted and says none; each fall back says its own word of the list and never the reason\'s text, the page or the passage; each failure of the near service says its own word and brings no record',
        JSON.stringify(pageRuns) === '[[1,1,1,1,""],[1,0,0,0,""],[1,0,0,1,"rate"],[1,0,0,1,"other"],[1,0,0,1,"other"],[1,0,0,1,"late"],[1,1,0,1,"no_opening"],[1,1,0,1,"no_lead"],[1,1,0,1,"held"]]'
        && JSON.stringify(nearRuns) === '[["fell_back","no_route",0],["fell_back","http",0],["fell_back","no_answer",0],["fell_back","late",0],["fell_back","contract",0],["fell_back","build",0],["fell_back","other",0],["fell_back","turn_end",0]]'
        && nearRuns.every((r) => FS_Q.FATWA_NEAR_WHY.includes(r[1])) && !/READER|TEXT-MARKER|7C1D|[\u0600-\u06ff]/u.test(JSON.stringify([pageRuns, nearRuns])),
        JSON.stringify([pageRuns, nearRuns]).replace(/[^\x20-\x7e]/g, '?'));
      // mutants of this section (in memory): the reason's own text printed under the page's key; the library's own reason handed on in place of the closed word
      const pageLeak = askNow.replace("{ pagesWhy: t.pagesWhy } : {}),", "{ pagesWhy: t.pagesWhy, pagesWhyText: t.pagesWhyText } : {}),");
      const poolRaw = toolsNowQ.replace('ctx.libPoolCounts.why = libPoolWhyOf(out);', 'ctx.libPoolCounts.why = String(out && out.reason);');
      ok('Q4 MUTANTS KILLED: a [bw2] line handed a second name beside the page\'s word prints an unreviewed name; a pool counter handed the library\'s own reason in place of the closed word breaks the pin of Q1',
        pageLeak !== askNow && sweep(pageLeak, 'api/ask.js').some((x) => x.rule === 'B') && !sweep(askNow, 'api/ask.js').some((x) => x.rule === 'B')
        && poolRaw !== toolsNowQ && poolRaw.split('if (ctx.libPoolCounts && !ctx.libPoolCounts.why) ctx.libPoolCounts.why = libPoolWhyOf(out);').length === 1);
    }
  } catch (error) {
    ok('guard completed without exception', false, error?.stack || String(error));
  }
  process.exit(finish());
})();
