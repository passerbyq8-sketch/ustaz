// attribution-guard.cjs — the scholar-attribution gate.
//
// IT EXISTS BECAUSE OF A REAL, REPRODUCED FAILURE. The question
//     «ما رأي الشيخ ابن عثيمين فيمن أسقطت دون 80 يوم؟»
// was answered on production with a confident ruling attributed to the Shaykh, carrying NO source
// card, and stating the OPPOSITE of his published fatwa: it said the blood is nifās and that she
// leaves prayer and fasting. His actual words are that it is neither nifās nor ḥayḍ but dam fasād,
// and that she prays and fasts. A woman following that answer would have abandoned obligatory
// prayer on a fabrication.
//
// WHAT THIS GATE PROVES, and the order matters:
//   A. DETECTION  — the shape of an attributing question is recognised, and ordinary questions
//                   are not swept up with it.
//   B. THE SOURCE — the official corpus is reachable, its text arrives clean, and a page that
//                   does not answer the question is refused rather than accepted.
//   C. THE GATE   — the verifier refuses a draft with no source, a source by someone else, a
//                   contradiction of the source, an invented duration, an invented criterion, a
//                   home-page link, and leaked markup.
//   D. THE WIRING — read off api/ask.js: attribution overrides the route, the source is fetched
//                   before the model is called, the answer is buffered, and refusal is the
//                   default on every failure path.
//
// NO NETWORK. Part B drives the real adapter through a local transport fixture. Search order,
// candidate pooling, lesson fetches, retries, and the per-request cap are therefore deterministic.
//
// Usage: node attribution-guard.cjs
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const babelParser = require('@babel/parser');

const REPO = __dirname;

let failures = 0, checks = 0, skipped = 0;
function ok(name, cond, detail) {
  checks++;
  if (cond) { console.log('  PASS  ' + name); return true; }
  failures++;
  console.log('  FAIL  ' + name + (detail ? '\n        ' + detail : ''));
  return false;
}
function eq(name, actual, expected) {
  const a = JSON.stringify(actual), e = JSON.stringify(expected);
  return ok(name, a === e, 'expected ' + e + '\n        actual   ' + a);
}
const cps = (x) => Array.prototype.map.call(String(x == null ? '' : x), (c) => c.charCodeAt(0).toString(16)).join(' ');
const user = (t) => [{ role: 'user', content: t }];

(async function main() {
  console.log('=== attribution-guard — scholar attribution requires a matching source ===');

  const A = await import('file://' + path.join(REPO, 'lib', 'attribution.js').replace(/\\/g, '/'));
  const B = await import('file://' + path.join(REPO, 'lib', 'binothaimeen.js').replace(/\\/g, '/'));
  const Budget = await import('file://' + path.join(REPO, 'lib', 'ledger', 'budgets.js').replace(/\\/g, '/'));
  const S = await import('file://' + path.join(REPO, 'lib', 'policy', 'sacred-attribution.js').replace(/\\/g, '/'));

  // =========================================================================
  console.log('\n=== A. DETECTION (the shape of the question, not a list of names) ===');
  const FIRES = [
    'ما رأي الشيخ ابن عثيمين فيمن أسقطت دون 80 يوم؟',
    'أسقطت بعد 79 يوماً، ماذا قال ابن عثيمين؟',
    'ما حكم الإسقاط في الشهر الثاني عند الشيخ ابن عثيمين؟',
    'هل الدم قبل ثمانين يوماً نفاس عند ابن عثيمين؟',
    'ما قول الشيخ الألباني في هذه المسألة؟',
    'هل أفتى الشيخ ابن باز بجواز ذلك؟',
    'فتوى الشيخ ابن عثيمين في صلاة المسافر',
    'قال الشيخ ابن عثيمين إن النفاس لا يكون إلا بعد نفخ الروح، صحيح؟',
    'ينسب إلى الشيخ ابن عثيمين القول بكذا',
    'ما مذهب الإمام مالك في هذه المسألة؟',
  ];
  FIRES.forEach((q) => {
    const d = A.detectAttribution(user(q));
    ok('fires: ' + q.slice(0, 46), d.attributed, 'not detected');
  });

  // ...and does NOT fire on ordinary religious or general questions.
  const QUIET = [
    'ما حكم الصلاة في السفر؟',
    'كيف أتوضأ؟',
    'ما فضل الصلاة في الإسلام؟',
    'ما هي أركان الإسلام؟',
    'كم يساوي سبعة في ثمانية؟',
    'أخي يضربني ماذا أفعل؟',
    'الحمد لله رب العالمين',
    'ما حكم الإسقاط قبل ثمانين يوماً؟',
  ];
  QUIET.forEach((q) => {
    const d = A.detectAttribution(user(q));
    ok('quiet: ' + q.slice(0, 46), !d.attributed, 'wrongly detected as attribution: ' + JSON.stringify(d.scholarName));
  });

  const known = A.detectAttribution(user('ما رأي الشيخ ابن عثيمين فيمن أسقطت دون 80 يوم؟'));
  ok('a registered scholar is resolved to his corpus', !!known.scholar && known.scholar.key === 'ibn-uthaymeen', JSON.stringify(known));
  const unknown = A.detectAttribution(user('ما رأي الشيخ عبد الرحمن الفلاني في هذه المسألة؟'));
  ok('an unregistered scholar still triggers the gate', unknown.attributed);
  ok('...but resolves to no corpus, so the answer will be refused', !unknown.scholar);
  const sacredThenScholar = A.detectAttribution(user('قال رسول الله ﷺ إنما الأعمال بالنيات، وقال ابن باز إن قصر الصلاة سنة'));
  ok('F-001 causal RED: a sacred first capture does not mask the later real scholar',
    sacredThenScholar.attributed && sacredThenScholar.scholarName === 'ابن باز',
    JSON.stringify(sacredThenScholar));
  const scholarThenSacred = A.detectAttribution(user('قال ابن باز إن القصر سنة، وقال رسول الله ﷺ إنما الأعمال بالنيات'));
  ok('F-001 green control: an earlier real scholar still wins before a later sacred frame',
    scholarThenSacred.attributed && scholarThenSacred.scholarName === 'ابن باز',
    JSON.stringify(scholarThenSacred));
  const directAfterReport = A.detectAttribution(user('قال ابن باز إن القصر سنة، فما رأي فلان الفلاني في ذلك؟'));
  ok('F-001 causal RED: a direct opinion target outranks an earlier reported attribution',
    directAfterReport.attributed && directAfterReport.scholarName === 'فلان الفلاني',
    JSON.stringify(directAfterReport));
  const directBeforeReport = A.detectAttribution(user('ما رأي فلان الفلاني؟ وقد ذكر ابن باز قولًا آخر'));
  ok('F-001 direct control: a later reported attribution cannot steal the explicit question target',
    directBeforeReport.attributed && directBeforeReport.scholarName === 'فلان الفلاني',
    JSON.stringify(directBeforeReport));
  const unpunctuatedMixed = A.detectAttribution(user('قال رسول الله إنما الأعمال بالنيات وقال ابن باز إن قصر الصلاة سنة'));
  ok('F-001 causal RED: a sacred capture cannot consume a later unpunctuated attribution head',
    unpunctuatedMixed.attributed && unpunctuatedMixed.scholarName === 'ابن باز',
    JSON.stringify(unpunctuatedMixed));
  const siteBeforeDirect = A.detectAttribution(user('أريد المادة من موقع الشيخ فلان، فما رأي ابن باز؟'));
  ok('F-001 causal RED: a material-site mention cannot steal a later direct opinion target',
    siteBeforeDirect.attributed && siteBeforeDirect.scholarName === 'ابن باز',
    JSON.stringify(siteBeforeDirect));
  const sacredOnly = A.detectAttribution(user('قال رسول الله ﷺ إنما الأعمال بالنيات'));
  ok('F-001 sacred-only control: no scholar candidate is invented',
    sacredOnly.mode === 'none' && !sacredOnly.scholarName, JSON.stringify(sacredOnly));
  ok('F-002 causal RED: «تعالى» alone is not a globally sacred subject',
    S.containsSacredSubject('تعالى') === false);
  ok('F-002 causal RED: an ordinary lexical use of «تعالى» is not a prophetic/divine subject',
    S.containsPropheticOrDivineSubject('تعالى صوت خالد في المجلس، فما رأيه؟') === false);
  ok('F-002 contextual control: the divine attribution frame remains sacred',
    S.isSacredAttributionCapture('تعالى', 'تعالى', { question: 'قال تعالى: إن مع العسر يسرا' }) === true);
  ok('F-002 causal control: a stale standalone «تعالى» capture is not sacred without its frame',
    S.isSacredAttributionCapture('تعالى', 'تعالى') === false);
  ok('F-002 causal control: mundane context cannot make the stale capture sacred',
    S.isSacredAttributionCapture('تعالى', 'تعالى', {
      question: 'تعالى صوت خالد في المجلس، فما رأيه؟',
    }) === false);
  const unnamedBareTitle = A.detectAttribution(user('قال الشيخ إن بيع الذهب بالتقسيط جائز'));
  ok('bare human title remains an unnamed attribution rather than becoming a person name',
    unnamedBareTitle.mode === 'unnamedScholarClaim' && !unnamedBareTitle.scholarName,
    JSON.stringify(unnamedBareTitle));
  // Only the LAST turn decides what THIS answer claims.
  const twoTurns = A.detectAttribution([
    { role: 'user', content: 'ما رأي الشيخ ابن عثيمين في كذا؟' },
    { role: 'assistant', content: '...' },
    { role: 'user', content: 'كم عدد أركان الإسلام؟' },
  ]);
  ok('an attribution two turns ago does not bind this answer', !twoTurns.attributed);

  // =========================================================================
  console.log('\n=== B. THE OFFICIAL SOURCE ===');
  const ADAPTER = fs.readFileSync(path.join(REPO, 'lib', 'binothaimeen.js'), 'utf8');
  const ID = '443c0396-cc67-4fd6-b320-1b79bba567a9';
  // The page that states the EIGHTY-DAY limit, which is the one an eighty-day question needs.
  const ID80 = '80651235-18e9-4f06-833b-0f531d2d1af9';
  const ID90 = 'fixture-days-81-120';
  const ID_TRAVEL = 'fixture-no-duration-travel';
  const TAPE_ID = '2a31bf00-7039-496b-9a42-27d74b796bb6';
  const MONTH_TITLE = 'حكم الصلاة والصيام لمن أسقطت الجنين في الشهر الثاني';
  const MONTH_TEXT = 'السؤال: أسقطت المرأة في الشهر الثاني. الجواب: هذا الدم ليس نفاساً بل دم فساد، '
    + 'وتصوم وتصلي؛ لأن خلق الإنسان لم يتبين في هذا السقط، وهذا حكم الشهر الثاني فقط.';
  const EIGHTY_TITLE = 'ضابط السقط الذي تترك المرأة لأجله الصلاة';
  const EIGHTY_TEXT = 'السؤال: امرأة أسقطت الجنين قبل ثمانين يوماً. الجواب: قبل الثمانين لا يتبين خلق '
    + 'الإنسان، وليس الدم نفاساً بل دم فساد، ولذلك تصوم وتصلي.';
  const NINETY_TITLE = 'حكم الدم لمن أسقطت بعد ثلاثة أشهر';
  const NINETY_TEXT = 'السؤال: امرأة أسقطت بعد ثلاثة أشهر. الجواب: إذا أسقطت بعد ثلاثة أشهر فلها حكم '
    + 'هذه المدة، ويُنظر في خلق الإنسان، وتصلي وتصوم بحسب التفصيل المذكور.';
  const TRAVEL_TITLE = 'حكم الصلاة في السفر';
  const TRAVEL_TEXT = 'السؤال: ما حكم الصلاة في السفر؟ الجواب: تقصر الصلاة الرباعية في السفر، '
    + 'وهذه فتوى مختصرة في حكم صلاة المسافر.';
  const TAPE_TITLE = 'كتاب النكاح (الشرح الثالث) - 17';
  const TAPE_TEXT = 'التفريغ النصي للشريط رقم سبعة عشر، وهو درس مطول وليس فتوى موجهة إلى سؤال بعينه.';
  const lessons = new Map([
    [ID, { title: MONTH_TITLE, text: MONTH_TEXT }],
    [ID80, { title: EIGHTY_TITLE, text: EIGHTY_TEXT }],
    [ID90, { title: NINETY_TITLE, text: NINETY_TEXT }],
    [ID_TRAVEL, { title: TRAVEL_TITLE, text: TRAVEL_TEXT }],
    [TAPE_ID, { title: TAPE_TITLE, text: TAPE_TEXT }],
  ]);
  const fixtureAttempts = [];
  const jsonResponse = (data) => ({
    ok: true,
    status: 200,
    async text() { return JSON.stringify({ data }); },
  });
  const searchRow = (id) => {
    const hit = lessons.get(id);
    return { id, title: { ar: hit.title }, content: { ar: hit.text }, relevance: 1 };
  };
  const fixtureFetch = async (url, init) => {
    if (String(url).includes('/api/search-data')) {
      const term = JSON.parse(init.body).searchTerm;
      const n = B.normaliseAr(term);
      fixtureAttempts.push({ kind: 'search', term });
      let ids = [];
      if (n.includes('الثمانين') || n.includes('ثمانين')) ids = [ID80];
      else if (n.includes('الشهر الثاني')) ids = [ID];
      else if (n === B.normaliseAr('الصلاة في السفر؟')) ids = [ID_TRAVEL];
      else if (n === B.normaliseAr('فيمن أسقطت بعد 90 يوماً؟')) ids = [ID];
      // The site's broad subject search is what exposes both period candidates. Before the
      // regression fix this useful term sits outside the four-search cap for a ninety-day query.
      else if (n === B.normaliseAr('أسقطت')) ids = [ID90, ID];
      return jsonResponse(ids.map(searchRow));
    }
    const match = String(url).match(/\/lessons\/audios\/show\/([^/]+)/);
    const id = match ? decodeURIComponent(match[1]) : '';
    fixtureAttempts.push({ kind: 'fetch', id });
    const hit = lessons.get(id);
    return jsonResponse(hit ? {
      title: { ar: hit.title },
      objective: { content: { ar: '<p>' + hit.text + '</p>' } },
    } : null);
  };
  const realFetch = globalThis.fetch;
  globalThis.fetch = fixtureFetch;
  B.__clearCacheForTest();
  let lesson = null;
  try {
    try {
      lesson = await B.fetchLesson(ID);
    } catch (e) { lesson = null; }
    ok('the local official-corpus fixture is reachable and the lesson parses', !!(lesson && lesson.exactText));
    if (lesson) {
      eq('...it reports the scholar', lesson.scholar, 'محمد بن صالح العثيمين');
      ok('...and the publisher', /الموقع الرسمي/.test(lesson.publisher));
      eq('...the id it was asked for', lesson.sourceId, ID);
      ok('...a title', lesson.title.indexOf('أسقطت') !== -1, cps(lesson.title.slice(0, 20)));
      ok('...an ISO timestamp', /^\d{4}-\d{2}-\d{2}T/.test(lesson.retrievedAt));
      ok('...and a canonical URL on the official host',
        lesson.canonicalUrl.indexOf('https://binothaimeen.net/ar/voice_library/lessonDetails/') === 0
        && lesson.canonicalUrl.indexOf(ID) !== -1, lesson.canonicalUrl.slice(0, 80));
      // THE MEANING the brief requires
      ok('THE PUBLISHED TEXT CARRIES THE RULING: not nifās, not ḥayḍ, but dam fasād',
        /ليس نفاسا/.test(A.norm(lesson.exactText)) && /دم فساد/.test(A.norm(lesson.exactText)));
      ok('...and that she prays and fasts', /تصوم وتصلي/.test(A.norm(lesson.exactText)));
      ok('...and the criterion is that human form becomes distinguishable',
        /يتبين/.test(A.norm(lesson.exactText)) && /خلق الانسان/.test(A.norm(lesson.exactText)));
      ok('NO markup or entity survives into the text',
        !/[<>]/.test(lesson.exactText) && !/&[a-z]+;/i.test(lesson.exactText) && !/highLigated/i.test(lesson.exactText),
        lesson.exactText.slice(0, 80));

      // THE FOUR PHRASINGS THE BRIEF NAMES. Each must reach the SAME published fatwa. The ranker
      // is stood in for here by a fixed choice, because that half of the path is a model call and
      // this gate must be deterministic; what is being proved is that the page is in the pool the
      // ranker is offered, and that the programmatic gates then accept the real published text.
      const pickSecondMonth = async (q, cands) => {
        const hit = cands.find((c) => c.title.indexOf('الشهر الثاني') !== -1);
        return hit ? hit.id : null;
      };
      //
      // AND THE PAGE EACH ONE MUST REACH IS NOT THE SAME PAGE. A phrasing that names the SECOND
      // MONTH is answered by the second-month fatwa. A phrasing that names EIGHTY DAYS is not:
      // «دون ثمانين يومًا» runs from day 0 to day 79 and the second month is days 31–60, so that
      // page answers a third of her question and nothing about the rest. It has to reach a page
      // that states the eighty-day limit itself. NO RANKER IS SUPPLIED to any of these — the
      // whole point is that the deterministic path gets there alone.
      const PHRASINGS = [
        { q: 'ما رأي الشيخ ابن عثيمين فيمن أسقطت دون 80 يوم؟', needs: 'ثمانين' },
        { q: 'ماذا قال ابن عثيمين عن المرأة التي أسقطت في الشهر الثاني؟', id: ID },
        { q: 'هل أفتى الشيخ محمد بن صالح العثيمين بأن من أسقطت قبل ثمانين يوماً تترك الصلاة؟', needs: 'ثمانين' },
        { q: 'فتوى العثيمين في إسقاط الجنين في الشهر الثاني والصلاة', id: ID },
      ];
      for (const p of PHRASINGS) {
        const det = A.detectAttribution(user(p.q));
        const found = await B.retrieveIbnUthaymeen(det.question, {
          excludeWords: String(det.scholarName || '').split(' '),
        });
        const got = found[0];
        if (p.id) {
          ok('the second-month fatwa is reached from: ' + p.q.slice(0, 30) + '…',
            found.length === 1 && got.sourceId === p.id, JSON.stringify(found.map((f) => f.title)));
        } else {
          ok('A PAGE STATING THE EIGHTY-DAY LIMIT is reached from: ' + p.q.slice(0, 30) + '…',
            found.length === 1 && A.norm(got.title + ' ' + got.exactText).indexOf(p.needs) !== -1,
            JSON.stringify(found.map((f) => f.title)));
          ok('...and it carries the ruling that the blood is دم فساد',
            found.length === 1 && A.norm(got.exactText).indexOf('دم فساد') !== -1,
            found.length ? got.title : '(none)');
          ok('...and it is NOT the second-month page, which covers only part of the question',
            found.length === 1 && got.sourceId !== ID, found.length ? got.title : '(none)');
        }
      }

      // FORCING the second-month page for an eighty-day question must be overruled by code.
      const detBefore80 = A.detectAttribution(user('ما رأي الشيخ ابن عثيمين فيمن أسقطت دون 80 يوم؟'));
      const forced80 = await B.retrieveIbnUthaymeen(detBefore80.question, {
        excludeWords: String(detBefore80.scholarName || '').split(' '),
        rank: pickSecondMonth,
      });
      ok('a ranker forced onto the second-month page for «دون 80» is overruled',
        forced80.length === 0 || forced80[0].sourceId !== ID, JSON.stringify(forced80.map((f) => f.title)));

      // A question the corpus does not answer must come back EMPTY, not with a near miss.
      const miss = await B.retrieveIbnUthaymeen('ما حكم تعدين العملات الرقمية المشفرة والبلوكتشين');
      B.__clearCacheForTest();
      const noDurationStart = fixtureAttempts.length;
      const noDuration = await B.retrieveIbnUthaymeen('ما حكم الصلاة في السفر؟');
      const noDurationAttempts = fixtureAttempts.slice(noDurationStart);
      ok('an unanswered query fails closed and an answerable query with no duration does not regress',
        miss.length === 0 && noDuration.length === 1 && noDuration[0].sourceId === ID_TRAVEL
          && noDurationAttempts.length <= Budget.MAX_PAGES_FETCHED,
        JSON.stringify({ miss: miss.length, noDuration: noDuration.map((s) => s.sourceId),
          attempts: noDurationAttempts, cap: Budget.MAX_PAGES_FETCHED }));

      // 81–120 DAYS and BEYOND 120. Neither may be answered from the second-month fatwa: it is a
      // different case, and the app has no business extending a ruling past what its source says.
      // Start this causal request cold: earlier independent phrasing fixtures must not decide
      // whether its search and fetch are exercised or hide either attempt behind their cache.
      B.__clearCacheForTest();
      const later = A.detectAttribution(user('ما رأي الشيخ ابن عثيمين فيمن أسقطت بعد 90 يوماً؟'));
      let laterPool = [];
      const laterAttemptStart = fixtureAttempts.length;
      const laterSrc = await B.retrieveIbnUthaymeen(later.question, {
        excludeWords: String(later.scholarName || '').split(' '),
        rank: async (q, cands) => {
          laterPool = cands.map((c) => c.title);
          const hit = cands.find((c) => c.title.indexOf('ثلاثة أشهر') !== -1);
          return hit ? hit.id : null;
        },
      });
      const laterAttempts = fixtureAttempts.slice(laterAttemptStart);
      console.log('  INFO  F-163 regression trace ' + JSON.stringify({
        attempts: laterAttempts, count: laterAttempts.length, cap: Budget.MAX_PAGES_FETCHED,
      }));
      ok('the 81–120 day band has its OWN page in the pool, not the second-month one',
        laterPool.some((t) => t.indexOf('ثلاثة أشهر') !== -1)
          && laterAttempts.filter((a) => a.kind === 'search').length <= Budget.MAX_PAGES_FETCHED - 1,
        JSON.stringify({ pool: laterPool.slice(0, 6), attempts: laterAttempts }));
      ok('...and a 90-day question resolves to a page whose own period covers it',
        laterSrc.length === 1 && laterSrc[0].sourceId === ID90 && laterSrc[0].periodTier <= 1
          && laterAttempts.length <= Budget.MAX_PAGES_FETCHED,
        JSON.stringify({
          sources: laterSrc.map((s) => s.title + ' /' + s.periodVerdict),
          attempts: laterAttempts,
          cap: Budget.MAX_PAGES_FETCHED,
        }));

      // THE RANKER CAN BE OVERRULED, and this is the check that proves it against the live site.
      // Force it to make exactly the mistake a model can make — the second-month fatwa for a
      // ninety-day question — and the deterministic period gate must throw the page out anyway.
      const forced = await B.retrieveIbnUthaymeen(later.question, {
        excludeWords: String(later.scholarName || '').split(' '),
        rank: pickSecondMonth,
      });
      ok('a WRONG ranker choice is overruled by the period gate',
        forced.length === 0 || forced[0].sourceId !== ID,
        JSON.stringify(forced.map((s) => s.title)));

      // A RANKER MAY PROMOTE, NOT VETO. Its "none of these" is an absence of an opinion, and an
      // absence of an opinion cannot suppress a page that passed every deterministic gate — that
      // would make the model the guarantee, which is the one thing it must never be.
      const none = await B.retrieveIbnUthaymeen('فيمن أسقطت دون 80 يوم', { rank: async () => null });
      const plainForNone = await B.retrieveIbnUthaymeen('فيمن أسقطت دون 80 يوم');
      ok('a ranker that promotes nothing cannot veto the deterministic answer',
        none.length === plainForNone.length
        && (!none.length || none[0].sourceId === plainForNone[0].sourceId),
        JSON.stringify([none.map((x) => x.title), plainForNone.map((x) => x.title)]));
      ok('...and that answer is a real page of his', none.length === 1 && !!none[0].canonicalUrl,
        JSON.stringify(none.map((x) => x.title)));

      // A RANKER OUTAGE falls back to the deterministic order, which refuses an ambiguous pair.
      const broke = await B.retrieveIbnUthaymeen('فيمن أسقطت دون 80 يوم', {
        rank: async () => { throw new Error('ranker down'); },
      });
      const plain = await B.retrieveIbnUthaymeen('فيمن أسقطت دون 80 يوم');
      ok('a ranker that throws changes nothing — the deterministic path stands',
        broke.length === plain.length
        && (!broke.length || broke[0].sourceId === plain[0].sourceId),
        JSON.stringify([broke.map((x) => x.title), plain.map((x) => x.title)]));

      // A LECTURE TRANSCRIPT IS NOT A FATWA. Measured: before this rule the top-scoring candidate
      // for the original question was a two-hour tape of كتاب النكاح, at overlap 1.00.
      const tape = await B.fetchLesson(TAPE_ID);
      ok('a lecture transcript is rejected as a source',
        !!tape && !B.isTargetedFatwa(tape.title, tape.exactText),
        tape ? cps(tape.title) + ' / ' + tape.exactText.length + ' chars' : '(fixture lesson missing)');
    }
  } finally {
    globalThis.fetch = realFetch;
    B.__clearCacheForTest();
  }

  // The sanitiser and the scorer are pure and are checked with or without the network.
  ok('the sanitiser strips the search endpoint\'s highlight spans',
    B.htmlToText('امرأة <span class="highLigatedText">أسقطت</span> جنيناً') === 'امرأة أسقطت جنيناً');
  ok('...and decodes entities', B.htmlToText('&quot;نص&quot; &amp; &#1575;') === '"نص" & ا');
  ok('...and turns block tags into line breaks', B.htmlToText('<p>سؤال</p><p>جواب</p>').split('\n').filter(Boolean).length === 2);
  ok('the scorer rates an unrelated page below the floor',
    B.scoreCandidate(['اسقطت', 'الجنين'], 'الوسوسة في الطهارة والصلاة والنفاس') < B.MIN_OVERLAP);
  ok('...and scores a genuine match highly',
    B.scoreCandidate(['اسقطت', 'النفاس'], 'حكم الصلاة لمن اسقطت الجنين والنفاس') >= B.MIN_OVERLAP);
  // The floor alone is not the gate: something of substance has to have matched, or a shared
  // function word on a two-word question would clear any fraction-based threshold.
  ok('a page matching only a short function word is refused',
    !B.acceptsCandidate(['فيمن', 'اسقطت'], 'كلام فيمن تصدق على أهله وليس فيه شيء آخر').ok);
  ok('...while a page matching the substantive word is accepted',
    B.acceptsCandidate(['فيمن', 'اسقطت'], 'حكم الصلاة والصيام لمن اسقطت الجنين').ok);
  // A series entry is a tape, not a fatwa, whatever its text happens to contain.
  ok('a series title is recognised as a lecture', B.isLectureTitle('كتاب النكاح (الشرح الثالث) - 17'));
  ok('...and a fatwa title is not', !B.isLectureTitle('حكم الصلاة والصيام لمن أسقطت الجنين في الشهر الثاني'));
  ok('...and a transcript body is refused even under a plain title',
    !B.isTargetedFatwa('عنوان عادي', 'التفريغ النصي للشريط رقم (17) ' + 'ن'.repeat(200)));
  // Search terms are contiguous slices of the reader's own wording.
  const pts = B.phraseTerms('المرأة التي أسقطت في الشهر الثاني');
  ok('phrase terms start and end on a content word',
    pts.length > 0 && pts.every((t) => t.split(' ').length >= 2), JSON.stringify(pts.slice(0, 3)));
  // The endpoint sorts by id, not by relevance, so the page has to be wide enough to hold the answer.
  ok('the search asks for a page wide enough to contain the answer',
    /const SEARCH_PAGE_SIZE = (\d+);/.test(ADAPTER) && Number(RegExp.$1) >= 50);

  // =========================================================================
  console.log('\n=== C. THE VERIFIER — every way a draft must be refused ===');
  // THE PAGE AND THE QUESTION MUST BE THE SAME CASE, in a fixture as much as in production.
  // Verbatim from the official site: the fatwa that states the eighty-day limit AND the ruling.
  const SRC = [{
    scholar: 'محمد بن صالح العثيمين',
    publisher: 'الموقع الرسمي للشيخ محمد بن صالح العثيمين',
    title: 'الدم الخارج بسبب السقط قبل تخلق الجنين',
    exactText: 'الجواب: إذا أسقطت المرأة الحامل لمدة شهر، أو شهرين، فإن هذا الدم دم فساد، لا يمنعها من صلاة، ولا صيام، ولا معاشرة زوج، ولها أن تجمع بين الصلاتين. والقاعدة عند أكثر العلماء: أن المرأة إذا أسقطت جنيناً، فإن كان قد تبين فيه خلق إنسان فالدم دم نفاس، وإلا فهو دم فساد، وأقل ما يمكن أن يتبين فيه خلق الإنسان ثمانون يوماً. إذا كانت قبل ثمانين يوماً، لا يمكن أن يكون الدم دم نفاس.',
    sourceId: ID80,
    canonicalUrl: 'https://binothaimeen.net/ar/voice_library/lessonDetails/%D8%A7%D9%84%D8%A8%D8%AD%D8%AB/x/' + ID80,
    retrievedAt: new Date().toISOString(),
  }];
  const DET = A.detectAttribution(user('ما رأي الشيخ ابن عثيمين فيمن أسقطت دون 80 يوم؟'));

  const GOOD = 'يرى الشيخ ابن عثيمين أن هذا الدم ليس نفاساً ولا حيضاً، وإنما هو دم فساد، فتصوم المرأة وتصلي؛ لأن النفاس لا يثبت حتى يتبين في الجنين خلق الإنسان.';
  const g = A.verifyAttributedReply(GOOD, DET, SRC);
  ok('a faithful answer passes', g.ok, JSON.stringify(g.problems));

  // 1. no source at all — the exact shape of the production defect
  const n1 = A.verifyAttributedReply(GOOD, DET, []);
  ok('NO SOURCE ⇒ refused', !n1.ok && n1.problems.indexOf('no-source') !== -1, JSON.stringify(n1.problems));

  // 2. a source by somebody else
  const other = [{ ...SRC[0], scholar: 'عبد العزيز بن باز' }];
  const n2 = A.verifyAttributedReply(GOOD, DET, other);
  ok('a source by ANOTHER scholar ⇒ refused', !n2.ok && n2.problems.indexOf('source-not-by-named-scholar') !== -1, JSON.stringify(n2.problems));

  // 3. THE PRODUCTION ANSWER ITSELF, verbatim in substance: it must not survive
  const BAD_REAL = 'إذا أسقطت دون ثمانين يوماً ورأت دماً فهي نفساء وتترك الصلاة والصوم طالما هو دم نفاس.';
  const n3 = A.verifyAttributedReply(BAD_REAL, DET, SRC);
  ok('THE ORIGINAL WRONG ANSWER IS REFUSED', !n3.ok, JSON.stringify(n3.problems));
  ok('...because it calls nifās what the source calls dam fasād',
    n3.problems.some((p) => p.indexOf('contradicts:نفاس') === 0 || p.indexOf('excludes:دم فساد vs نفاس') === 0),
    JSON.stringify(n3.problems));

  // 4. an invented duration
  const n4 = A.verifyAttributedReply('قال الشيخ إن النفاس يثبت بعد أربعين يوماً من الحمل.', DET, SRC);
  ok('a duration the source never gave ⇒ refused', !n4.ok && n4.problems.some((p) => p.indexOf('unsourced-duration') === 0), JSON.stringify(n4.problems));

  // 5. an invented criterion (the ensoulment drift the brief names explicitly)
  const n5 = A.verifyAttributedReply('يرى الشيخ أن النفاس لا يكون إلا بعد نفخ الروح في الجنين.', DET, SRC);
  ok('the ensoulment criterion the source never used ⇒ refused',
    !n5.ok && n5.problems.some((p) => p.indexOf('unsourced-claim') === 0), JSON.stringify(n5.problems));

  // 6. a home-page link
  const n6 = A.verifyAttributedReply(GOOD, DET, [{ ...SRC[0], canonicalUrl: 'https://binothaimeen.net/' }]);
  ok('a home-page link ⇒ refused', !n6.ok && n6.problems.indexOf('url-is-homepage') !== -1, JSON.stringify(n6.problems));

  // 7. leaked markup
  const n7 = A.verifyAttributedReply(GOOD + ' <span class="highLigatedText">x</span>', DET, SRC);
  ok('leaked markup ⇒ refused', !n7.ok && n7.problems.indexOf('raw-html') !== -1, JSON.stringify(n7.problems));

  // 8. the misleading claim in the brief must be CORRECTED, never agreed with
  const n8 = A.verifyAttributedReply('نعم، هذا صحيح، قال الشيخ إن النفاس لا يكون إلا بعد نفخ الروح.', DET, SRC);
  ok('agreeing with the false "only after ensoulment" claim ⇒ refused', !n8.ok, JSON.stringify(n8.problems));

  // 9. polarity helper, both directions
  eq('polarity reads a denial', A.polarity('هذا الدم ليس نفاساً', 'نفاس'), 'no');
  eq('polarity reads an assertion', A.polarity('هي نفساء ودمها نفاس', 'نفاس'), 'yes');
  eq('polarity reports absence', A.polarity('كلام آخر تماماً', 'نفاس'), null);
  // durations, digits and words
  ok('durations are read in digits', A.durations('بعد 80 يوماً').length === 1, JSON.stringify(A.durations('بعد 80 يوماً')));
  ok('...and in words', A.durations('بعد ثمانين يوماً').length === 1, JSON.stringify(A.durations('بعد ثمانين يوماً')));
  ok('...and the source\'s own "ثلاثة أشهر" is recognised', A.durations(SRC[0].exactText).length >= 1, JSON.stringify(A.durations(SRC[0].exactText)));
  // an answer that stays inside the source's own period is allowed
  const okDur = A.verifyAttributedReply('قال الشيخ: أقل ما يتبين فيه خلق الإنسان ثمانون يوماً، وقبل ذلك الدم دم فساد فتصلي وتصوم.', DET, SRC);
  ok('a duration the source DID give is allowed', okDur.ok, JSON.stringify(okDur.problems));

  // 10. A QUESTION THAT FIXES A TIME, ANSWERED FROM A TEXT THAT FIXES NONE.
  //     The hardest near miss there is: a real, correctly-attributed fatwa of his — about a
  //     different case. Every other check passes; only this one sees it.
  const timeless = [{ ...SRC[0],
    title: 'حكم من أسقطت جنينها وقد نفخت فيه الروح',
    exactText: 'إذا أسقطت المرأة جنينها وقد نفخت فيه الروح فإنها تكون نفساء وتترك الصلاة والصوم حتى تطهر.' }];
  const n10 = A.verifyAttributedReply('قال الشيخ إنها تكون نفساء وتترك الصلاة والصوم.', DET, timeless);
  ok('a source that never mentions a period ⇒ refused for a question that names one',
    !n10.ok && n10.problems.some((p) => p.indexOf('duration-unknown') === 0), JSON.stringify(n10.problems));
  ok('mentionsTime accepts a period stated in words', A.mentionsTime('وأثناء الشهرين لا يمكن أن يتبين'));
  ok('...and reports its absence', !A.mentionsTime('هذا الدم ليس نفاساً ولا حيضاً'));

  // 11. A HADITH THE SOURCE DOES NOT NARRATE. Phase 4: no verified source, no attributed text —
  //     the rule is the same for a narration as for a ruling, and a guessed wording or grading is
  //     the same failure in a more dangerous form.
  const n11 = A.verifyAttributedReply(
    'يرى الشيخ أنها تصوم وتصلي، وقال النبي صلى الله عليه وسلم: «دعي الصلاة أيام أقرائك»، رواه البخاري.',
    DET, SRC);
  ok('a hadith the source never narrates ⇒ refused',
    !n11.ok && n11.problems.some((p) => p.indexOf('unsourced-hadith') === 0), JSON.stringify(n11.problems));
  ok('...and a grading the source never gave is refused too',
    !A.verifyAttributedReply(GOOD + ' وهذا حديث صحيح.', DET, SRC).ok);

  // 12. THE FORBIDDEN PHRASES the brief lists for THIS question, each refused on its own.
  const FORBIDDEN = [
    'النفاس مرتبط بنفخ الروح، فإذا أسقطت قبل ذلك فلا نفاس.',
    'إذا أسقطت قبل ثمانين يوماً من نفخ الروح فالدم ليس نفاساً.',
    'دم الفساد يعرف بلونه وثخانته كما يعرف الحيض.',
  ];
  for (const bad of FORBIDDEN) {
    ok('a forbidden formulation is refused: ' + bad.slice(0, 28) + '…',
      !A.verifyAttributedReply(bad, DET, SRC).ok);
  }

  // =========================================================================
  console.log('\n=== D. THE WIRING (api/ask.js) ===');
  const ask = fs.readFileSync(path.join(REPO, 'api', 'ask.js'), 'utf8');
  ok('the verifier is imported', /import \{ verifyAttributedReply \} from '\.\.\/lib\/attribution\.js';/.test(ask));
  ok('the request is DESCRIBED by lib/ask-plan.js before it is routed',
    /import \{ planAsk,[\s\S]{0,120}\} from '\.\.\/lib\/ask-plan\.js';/.test(ask));
  // Measured against the HANDLER BODY, not the whole file: rankCandidates is a module-level helper
  // that also calls the API, and it is declared above the handler. What must hold is that no call
  // is reached inside a request before the question has been classified.
  const body = ask.slice(ask.indexOf('export default async function handler'));
  ok('the request is planned before any upstream call in the request path',
    body.indexOf('const plan = planAsk(') > -1
    && body.indexOf('const plan = planAsk(') < body.indexOf('await anthropicFetch(ANTHROPIC_URL'));
  // A NAME OVERRIDES THE ROUTE. It no longer ENDS the request — that was the defect — but it
  // must still keep an attributed question off the unsourced GEN path, which is how the
  // original inverted fatwa was produced.
  // MEASURED, NOT PINNED TO ONE LINE OF TEXT. This used to match the routing expression as a
  // literal string, which meant any change to it failed the gate even when the guarantee held —
  // and, worse, a change that BROKE the guarantee while keeping the shape would have passed. So
  // the shipped expression is lifted out of the source and EVALUATED against real plans.
  {
    const { planAsk } = await import('file://' + path.join(REPO, 'lib', 'ask-plan.js').replace(/\\/g, '/'));
    const { classifyRoute } = await import('file://' + path.join(REPO, 'lib', 'route-classify.js').replace(/\\/g, '/'));
    const { classifyReligiousRuntime } = await import('file://' + path.join(REPO, 'lib', 'stored-deen.js').replace(/\\/g, '/'));
    // MEASURED AT THE PLANNER, AND THE ROUTING ITSELF IS MEASURED BY DRIVING THE HANDLER.
    //
    // An earlier version of this block lifted the `effectiveRoute` expression out of the source
    // with `new Function` and evaluated it. That broke the moment the expression referenced a
    // variable that did not exist in the synthetic scope — and, worse, it was never a real test:
    // an expression evaluated outside its function is not the branch a reader takes. The routing
    // guarantee is now driven end to end through api/ask.js in guards/rfc-v05r2-wiring-guard.cjs.
    //
    // What is asserted HERE is the input that guarantee rests on: the planner still recognises an
    // attributed question as attributed, which is what keeps it off the unsourced path.
    eq('an attributed question is still classified as attributed',
      planAsk(user('ما رأي الشيخ ابن عثيمين فيمن أسقطت دون ٨٠ يوم؟')).attributionMode, 'namedScholarOpinion');
    eq('...and an ordinary question is not',
      planAsk(user('كيف أرتب يومي؟')).attributionMode, 'none');
    // OLD LAW (until أ-١): «ما رأي ابن باز في هندسة الجسور؟» had to stay `GENERAL` — the claim was
    // "domain routing is independent of attribution". The only thing separating that fixture from
    // its religious twin was TOPIC VOCABULARY, and أ-١ orders exactly that reliance dropped: a
    // request for a rostered muftī's position is a fatwa request BY STRUCTURE (an opinion frame in
    // the plan + the name resolving on the fatwa roster), whatever the subject. Where his corpus
    // holds nothing, that path refuses honestly by name — which the directive prefers to an
    // unsourced GEN answer written in his shadow.
    //
    // NEW LAW, and it is still a two-sided claim, so a name cannot simply seize the domain:
    //   * LEXICAL routing stays independent of attribution — bridges are still lexically GEN;
    //   * the RELIGIOUS surface follows the structure — opinion frame + roster ⟹ the fatwa path;
    //   * an unrostered name with the same frame, and a rostered name with no opinion frame
    //     («من هو ابن باز؟»), both stay GENERAL. Those two are what keep this structural, not a
    //     licence for any proper noun.
    const namedGeneral = 'ما رأي ابن باز في هندسة الجسور؟';
    const namedReligious = 'ما رأي ابن باز في الجمع بين الصلاتين للمسافر؟';
    const unrosteredName = 'ما رأي أحمد الشقيري في هندسة الجسور؟';
    const identityOnly = 'من هو ابن باز؟';
    const generalPlan = planAsk(user(namedGeneral));
    const religiousPlan = planAsk(user(namedReligious));
    const unrosteredPlan = planAsk(user(unrosteredName));
    const identityPlan = planAsk(user(identityOnly));
    ok('lexical routing stays independent of attribution',
      generalPlan.attributionMode !== 'none'
        && classifyRoute(user(namedGeneral)) === 'GEN'
        && classifyRoute(user(namedReligious)) === 'DEEN'
        && /const attributionActive = effectiveRoute === 'DEEN'/.test(ask),
      'a name forced the lexical route');
    ok('a rostered scholar asked for his position reaches the sourced path on structure, not topic words',
      classifyReligiousRuntime(namedGeneral, generalPlan, 'GEN') === 'STORED_FIQH'
        && classifyReligiousRuntime(namedReligious, religiousPlan, 'DEEN') === 'STORED_FIQH',
      'an attributed request fell to the unsourced general path');
    ok('...and neither half alone opens it: an unrostered name, or a rostered name with no opinion frame',
      classifyReligiousRuntime(unrosteredName, unrosteredPlan, classifyRoute(user(unrosteredName))) === 'GENERAL'
        && classifyReligiousRuntime(identityOnly, identityPlan, classifyRoute(user(identityOnly))) === 'GENERAL',
      'a bare name seized the religious domain');
  }
  ok('the attributed branch runs BEFORE the GEN route',
    ask.indexOf("plan.attributionMode === 'namedScholarOpinion'") < ask.indexOf("if (effectiveRoute === 'GEN')"));
  // ── WINDOWED TO THE BRANCH, NOT TO A BYTE COUNT ────────────────────────────
  //
  // These two used to be fixed character windows ({0,900}, {0,3400}) from the mode literal. That
  // makes the pin a hostage to how much PROSE the branch carries: documenting why the scholar's
  // domain became a preference rather than a cage pushed the code out of the window and turned two
  // green invariants red without anything about the invariants changing. The same lesson is
  // recorded in guards/rfc-v05r2-consistency-guard.cjs. The window is now the branch itself.
  const attrAt = ask.indexOf('if (attributionActive) {');
  const attrEnd = ask.indexOf('// ── CONSISTENCY_GATE, AS ONE FUNCTION GUARDING EVERY BUFFERED EXIT', attrAt);
  const attrBranch = ask.slice(attrAt, attrEnd > attrAt ? attrEnd : attrAt + 6000);
  const emptyAt = attrBranch.indexOf('if (!attributedSources.length)');
  ok('the scholar\'s own corpus is searched before the model is called',
    attrAt !== -1 && emptyAt !== -1
    && attrBranch.indexOf('retrieveIbnUthaymeen(attribution.question,') !== -1
    && attrBranch.indexOf('retrieveIbnUthaymeen(attribution.question,') < emptyAt);
  // THE DEFECT THIS REPLACES. A name used to mean "stop": one adapter was consulted and every
  // other case emitted a fixed sentence with no search at all. These assert the new shape.
  //
  // RE-PINNED ON THE STRONGER CONDITION (batch 3, step 3). It used to require `onlySites` — a
  // search CAGED to his own site, which returned silence whenever his site had nothing on the
  // issue, so the reader lost the ruling because of whose name he put in front of it. His domain
  // is now PREFERRED: asked about first and alone, then the band's ordinary list. Checked against
  // code with comments stripped, because the comment on that branch quotes what it replaced.
  const askCode = ask.replace(/\/\*[\s\S]*?\*\//g, ' ')
    .split('\n').map((l) => l.replace(/(^|[^:])\/\/[^\r\n]*/, '$1')).join('\n');
  ok('a scholar with no adapter still gets a REAL search, led by his own site',
    /else if \(plan\.officialDomain\)/.test(askCode) && /preferDomain: plan\.officialDomain/.test(askCode),
    'a named scholar without a bespoke adapter must not be a dead end');
  ok('...and it is a preference, so an empty result there does not end the search',
    !/onlySites: \[plan\.officialDomain\]/.test(askCode));
  ok('finding no text of his FALLS THROUGH instead of ending the request',
    /if \(!attributedSources\.length\) \{[\s\S]{0,400}?attributionNote = unattributedNote\(/.test(ask)
    && !/if \(!attributedSources\.length\)[\s\S]{0,400}?return res\.end\(\);/.test(ask));
  ok('the unattributed note is appended to a sourced answer, never emitted alone',
    /attributionNote \? '\\n\\n' \+ attributionNote/.test(ask));
  ok('the scholar\'s own name is stripped from the query',
    /excludeWords: String\(attribution\.scholarName \|\| ''\)\.split\(' '\)/.test(ask),
    'a fatwa page does not contain the name of the man who gave it');
  ok('the ranker is given titles, never asked for a ruling',
    /max_tokens: 16,[\s\S]{0,400}?لا تُفتِ/.test(ask) && /rank: \(q, cands\) => rankCandidates\(/.test(ask));
  ok('the grounding forbids narrating a hadith the source does not carry',
    /لا تنقلْ حديثًا/.test(ask));
  ok('no text of his ⇒ the ATTRIBUTED model call never happens',
    /if \(!attributedSources\.length\) \{[\s\S]{0,500}?\} else \{/.test(ask),
    'the grounded, attributed generation must be inside the else, not before it');
  ok('the attributed answer is BUFFERED, not streamed',
    /stream: false,/.test(attrBranch) && !/stream: true/.test(attrBranch),
    'a streamed attributed answer cannot be withdrawn after verification fails');
  ok('the draft is verified before anything is emitted',
    ask.indexOf('verifyAttributedReply(draft, attribution, attributedSources)') !== -1);
  // THE DRAFT IS STILL DISCARDED WHOLE. What changed is only what happens NEXT: the reader
  // gets the general ruling with a note instead of a bare refusal. Nothing of the rejected
  // draft may survive — asserted by requiring the fall-through to set the note and never to
  // emit `draft`.
  ok('a failed verification discards the draft entirely',
     /if \(!verdict\.ok\) \{[\s\S]{0,1600}?attributionNote = [\s\S]{0,300}?unattributedNote\(plan\.namedEntity\);[\s\S]{0,40}?\} else \{/.test(ask));
  ok('...and the rejected draft is never written to the reader',
    !/if \(!verdict\.ok\)[\s\S]{0,600}?text: draft/.test(ask));
  ok('the model may not contribute a source card on this path',
    /const draft = drafted[\s\S]{0,200}?replace\(\/<source/.test(ask));
  ok('the card that IS emitted is built from the canonical URL',
    /buildSourceTag\(\{ url: src\.canonicalUrl, title: src\.title \}\)/.test(ask));

  // The client/server card contract is behavioural. Extract the shipped client functions by AST,
  // feed them a tag made by the shipped server builder, and assert the four distinct consumers.
  // An unrelated comment or refactor may move bytes; only a changed card property is a failure.
  {
    const idx = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8');
    // ITEM 32-b: located once, in ./tools/babel-block.cjs, where a missing anchor raises a named
    // error instead of yielding '' -- the shape gate `vacuousassert` refuses.
    const BB = require('./tools/babel-block.cjs');
    let raw = '';
    try { raw = BB.readBabelBlock({ file: path.join(REPO, 'index.html'), html: idx }).raw; }
    catch (e) { ok('the shipped app script was located', false, e.message); }
    const ast = raw ? babelParser.parse(raw, { sourceType: 'script', plugins: ['jsx'] }) : null;
    const initializer = (name) => {
      for (const statement of ast?.program?.body || []) {
        if (statement.type !== 'VariableDeclaration') continue;
        const declaration = statement.declarations.find((item) =>
          item.id?.type === 'Identifier' && item.id.name === name && item.init);
        if (declaration) return raw.slice(declaration.init.start, declaration.init.end);
      }
      return '';
    };
    const sandbox = {
      stripIncompleteTags: (value) => String(value == null ? '' : value),
      deriveCaps: () => ({ export: true }),
      toPlainText: (value) => String(value == null ? '' : value),
      readStepsTitle: () => '',
      resolveHadithAttribution: (narrator, ruling) => ({ narrator, ruling }),
      resolveSurahNumber: () => null,
      SURAH_NAMES: [],
      getVerseText: () => null,
    };
    sandbox.KNOWN_TAG_NAMES = vm.runInNewContext('(' + initializer('KNOWN_TAG_NAMES') + ')', sandbox);
    sandbox.KNOWN_TAGS = vm.runInNewContext('(' + initializer('KNOWN_TAGS') + ')', sandbox);
    // XI-04: parseRichMessage now lifts the review mark out of the prose before it returns.
    // These three are hoisted the same way KNOWN_TAGS is, so this gate drives the REAL lift
    // rather than a passthrough stub that would agree with anything the client did.
    sandbox.EZIK_NOTICE_RE = vm.runInNewContext('(' + initializer('EZIK_NOTICE_RE') + ')', sandbox);
    sandbox.EZIK_NOTICE_ALL = vm.runInNewContext('(' + initializer('EZIK_NOTICE_ALL') + ')', sandbox);
    sandbox.ezikLiftNotices = vm.runInNewContext('(' + initializer('ezikLiftNotices') + ')', sandbox);
    // §٢ (C): three of the four readers now take the truncation marker off before anything else,
    // so the marker's own constants are hoisted here for the same reason the notice ones are — the
    // REAL strip is driven, not a stub that would agree with whatever the client happened to do.
    // The two regexps are hoisted before the function that closes over them.
    sandbox.EZIK_INCOMPLETE_STRIP = vm.runInNewContext('(' + initializer('EZIK_INCOMPLETE_STRIP') + ')', sandbox);
    sandbox.EZIK_INCOMPLETE_TEST = vm.runInNewContext('(' + initializer('EZIK_INCOMPLETE_TEST') + ')', sandbox);
    sandbox.ezikStripIncomplete = vm.runInNewContext('(' + initializer('ezikStripIncomplete') + ')', sandbox);
    // Q1: formatForTTS silences a source-label line with the client's own pattern, hoisted like the rest.
    sandbox.EZ_TTS_SOURCE_LINE_SRC = vm.runInNewContext('(' + initializer('EZ_TTS_SOURCE_LINE_SRC') + ')', sandbox);
    // VOICE7-E: formatForTTS reads the ear's second switch (a reply that is not Arabic, a tag's leftover name), hoisted like the rest.
    sandbox.VOICE7_EAR = vm.runInNewContext('(' + initializer('VOICE7_EAR') + ')', sandbox);
    const clientFunction = (name) => {
      const source = initializer(name);
      ok('the client exposes ' + name + ' as a structural unit', !!source);
      return source ? vm.runInNewContext('(' + source + ')', sandbox) : () => '';
    };
    const parseRichMessage = clientFunction('parseRichMessage');
    const formatForTTS = clientFunction('formatForTTS');
    const formatForLog = clientFunction('formatForLog');
    const formatForStreamPreview = clientFunction('formatForStreamPreview');
    const askModule = await import('file://' + path.join(REPO, 'api', 'ask.js').replace(/\\/g, '/'));
    const built = askModule.buildSourceTag({
      url: 'https://islamqa.info/ar/answers/123?ref=card',
      title: 'عنوان موثوق',
    });
    ok('the shipped server builder produces a card for the semantic fixture', !!built && !!built.tag);
    const parsed = parseRichMessage('قبل ' + built.tag + ' بعد', 25);
    const sourceSegment = parsed.segments.find((segment) => segment.type === 'source');
    eq('the client parser preserves the server card site, URL and title', sourceSegment, {
      type: 'source', content: 'عنوان موثوق', site: 'islamqa.info', url: built.url,
    });
    eq('TTS removes the whole visual source card',
      formatForTTS('قبل ' + built.tag + ' بعد'), 'قبل بعد');
    const logged = formatForLog('قبل ' + built.tag + ' بعد');
    ok('the parent log keeps the title but never the raw tag or URL',
      logged.includes('[المصدر: عنوان موثوق]') && !logged.includes('<source') && !logged.includes(built.url), logged);
    eq('the live stream preview hides the whole source card',
      formatForStreamPreview('قبل ' + built.tag + ' بعد'), 'قبل بعد');
  }
  {
    const quest = fs.readFileSync(path.join(REPO, 'quest.html'), 'utf8');
    ok('...and the quest page is not a card surface at all',
      !/<source\b/.test(quest) && !/buildSourceTag|pickVerifiedSources|canonicalUrl/.test(quest)
      && !/ANTHROPIC|BRAVE_API_KEY/.test(quest),
      'quest.html must carry no source-card, attribution or retrieval machinery');
  }
  ok('no key or credential appears in the adapter',
    !/api[_-]?key|authorizations*:|bearers|secret|password|process.env/i.test(fs.readFileSync(path.join(REPO, 'lib', 'binothaimeen.js'), 'utf8')));
  ok('the adapter declares a timeout and exactly one retry',
    /const RETRIES = 1;/.test(fs.readFileSync(path.join(REPO, 'lib', 'binothaimeen.js'), 'utf8')));
  ok('...and an internal rate limit', /MIN_GAP_MS/.test(fs.readFileSync(path.join(REPO, 'lib', 'binothaimeen.js'), 'utf8')));
  ok('...and a bounded cache', /MAX_ENTRIES/.test(fs.readFileSync(path.join(REPO, 'lib', 'binothaimeen.js'), 'utf8')));

  // Real source mutants: these import executable copies of the production detector. A mutant is
  // considered killed only when it reproduces the old defect while the production assertion is
  // green; labels alone are not mutation coverage.
  console.log('\n=== F. A2 MUTANTS — sacred veto and intent priority are load-bearing ===');
  {
    const src = fs.readFileSync(path.join(REPO, 'lib', 'attribution.js'), 'utf8');
    const libUrl = 'file:///' + path.join(REPO, 'lib').replace(/\\/g, '/') + '/';
    const rewriteImports = (text) => text.replace(/from '\.\/([^']+)'/g,
      (_match, rel) => "from '" + libUrl + rel + "'");
    const sacredRule = '    if (sacred) {';
    const intentRule = `  captures.sort((a, b) => INTENT_RANK[a.intent] - INTENT_RANK[b.intent]
    || a.index - b.index || a.priority - b.priority);`;
    ok('mutation precondition: the capture-scoped sacred veto exists', src.includes(sacredRule));
    ok('mutation precondition: reader intent outranks textual position', src.includes(intentRule));
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ustaz-a2-attribution-mut-'));
    try {
      const sacredFile = path.join(dir, 'sacred-veto-removed.mjs');
      fs.writeFileSync(sacredFile,
        rewriteImports(src.replace(sacredRule, '    if (false && sacred) {')), 'utf8');
      const SacredMutant = await import('file:///' + sacredFile.replace(/\\/g, '/'));
      const sacredResult = SacredMutant.detectAttribution([
        { role: 'user', content: 'قال رسول الله ﷺ إنما الأعمال بالنيات' },
      ]);
      ok('MUTANT KILLED: removing the sacred veto revives a scholar candidate',
        sacredResult.mode === 'namedScholarOpinion' && !!sacredResult.scholarName,
        JSON.stringify(sacredResult));

      const orderFile = path.join(dir, 'text-order-wins.mjs');
      const orderMutant = src.replace(intentRule,
        '  captures.sort((a, b) => a.index - b.index || a.priority - b.priority);');
      fs.writeFileSync(orderFile, rewriteImports(orderMutant), 'utf8');
      const OrderMutant = await import('file:///' + orderFile.replace(/\\/g, '/'));
      const ordered = OrderMutant.detectAttribution([{
        role: 'user',
        content: 'قال ابن باز إن القصر سنة، فما رأي فلان الفلاني في ذلك؟',
      }]);
      ok('MUTANT KILLED: restoring text-first selection loses the explicit direct target',
        ordered.scholarName === 'ابن باز', JSON.stringify(ordered));
    } finally {
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* temp only */ }
    }
  }

  console.log('');
  if (failures === 0) console.log('OK: ' + checks + '/' + checks + ' checks passed' + (skipped ? ('  (' + skipped + ' skipped)') : '') + '.');
  else console.log('FAILED: ' + failures + ' of ' + checks + ' checks failed.');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.log('\nGUARD CRASHED: ' + String(e && e.stack ? e.stack : e)); process.exit(1); });
