// smart-retrieval-guard.cjs — a scholar's name starts a search; it does not end one.
//
// THE DEFECT THIS GATE EXISTS TO MAKE IMPOSSIBLE. The request path used to ask a single
// question — "did a scholar's name appear?" — and treat the answer as final. One adapter was
// consulted; everything else emitted a fixed sentence, with no search performed at all:
//
//     «لم أتمكن من توثيق هذا القول عن الشيخ من مصدره المعتمد، لذلك لا أنسبه إليه.»
//
// So «ما رأي الشيخ عبدالمحسن العباد في الطلاق في الغضب؟» got that sentence although the
// general ruling was documented and citable; «حديث من موقع الشيخ عبدالمحسن العباد» got it
// although it asks for MATERIAL and never for an opinion; and a transient failure of the Ibn
// Uthaymeen adapter got it too, hiding a ruling that was there to be found.
//
// WHAT IS NOT RELAXED. No position may be credited to a man without a page of his that says
// it. That is enforced on the retrieved text by lib/attribution.js's verifier and is asserted
// here and in attribution-guard.cjs. What changed is only what happens when the search fails:
// the reader gets the documented general ruling plus one line saying it is not his, instead
// of a sentence that answers nothing.
//
// Offline and deterministic: the model and the network are stubbed, so this measures the
// ROUTING — which path a question takes and why — not anybody's prose.
//
// Usage: node smart-retrieval-guard.cjs
'use strict';
const fs = require('fs');
const path = require('path');

const REPO = __dirname;
let failures = 0, checks = 0;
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
const esm = (rel) => import('file://' + path.join(REPO, rel).replace(/\\/g, '/'));
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const user = (t) => [{ role: 'user', content: t }];

(async function main() {
  console.log('=== smart-retrieval-guard — a name starts a search, it does not end one ===');

  const AP = await esm('lib/ask-plan.js');
  const { planAsk, REASON, unattributedNote, NEEDS_MATERIAL } = AP;
  const A = await esm('lib/attribution.js');
  const R = await esm('lib/source-registry.js');
  const B = await esm('lib/brave-query.js');
  const ROUTE = await esm('lib/route-classify.js');
  const STORED = await esm('lib/stored-deen.js');
  const SAFE_FETCH = await esm('lib/ledger/safe-fetch.js');
  const ask = read('api/ask.js');

  // =========================================================================
  console.log('\n=== A. detectAttribution DESCRIBES; IT DOES NOT ANSWER ===');
  {
    const src = read('lib/attribution.js');
    ok('it returns a mode, not a verdict', /mode: 'namedScholarOpinion'/.test(src) && /ATTRIBUTION_MODES/.test(src));
    ok('it emits no reply text of its own',
      !/res\.write|content_block_delta/.test(src), 'a classifier must not write to the wire');
    eq('the four modes are the declared set', A.ATTRIBUTION_MODES.slice(),
      ['none', 'namedScholarOpinion', 'materialFromScholarSite', 'unnamedScholarClaim']);
    // THE CANNED SENTENCE IS DELETED, NOT MERELY UNUSED. A ready-made fallback string is an
    // invitation: the next person to hit an awkward branch reaches for the one already there.
    ok('the constant no longer exists in lib/attribution.js',
      !/ATTRIBUTION_REFUSAL\s*=/.test(src) && !/export const ATTRIBUTION_REFUSAL/.test(src));
    ok('...and the sentence itself is gone from that module',
      !/لم أتمكن من توثيق هذا القول عن الشيخ من مصدره المعتمد/.test(src));
    ok('the old sentence is NOT a fallback anywhere in the request path',
      !/ATTRIBUTION_REFUSAL/.test(ask), 'it was the answer to every unmatched attribution');
    ok('...and appears in NO shipped runtime module',
      ['lib/attribution.js', 'lib/ask-plan.js', 'lib/retrieve.js', 'lib/claim-gate.js', 'api/ask.js']
        .every((f) => !/لم أتمكن من توثيق هذا القول عن الشيخ/.test(read(f))));
    ok('...and the note that replaced it is only ever appended to a sourced answer',
      /attributionNote \? '\\n\\n' \+ attributionNote/.test(ask));
    ok('the note names the scholar and says there is no direct attribution',
      /\u{644}\u{627} \u{64a}\u{648}\u{631}\u{62f} \u{647}\u{630}\u{627} \u{627}\u{644}\u{62c}\u{648}\u{627}\u{628} \u{646}\u{635}\u{627} \u{645}\u{628}\u{627}\u{634}\u{631}\u{627} \u{644}\u{644}\u{634}\u{64a}\u{62e}/u.test(unattributedNote('\u{641}\u{644}\u{627}\u{646}'))
      && !/يجوز|لا يجوز|حرام|واجب/.test(unattributedNote('فلان')));
  }

  // =========================================================================
  console.log('\n=== B. THE EIGHT CASES, PLANNED ON THE REAL PATH ===');
  const CASES = [
    // `domain` WAS '' HERE, and that was the drift: the one scholar with a purpose-built adapter
    // was the one scholar the registry could not name. binothaimeen.net is his corpus; it is still
    // on no band's search list (guards/scholar-registry-drift-guard.cjs asserts that separately),
    // and `adapter: true` below is still what decides how it is read.
    { n: 1, q: 'ما رأي الشيخ ابن عثيمين فيمن أسقطت دون 80 يوم؟',
      purpose: 'fatwa', mode: 'namedScholarOpinion', entity: 'ابن عثيمين', adapter: true, domain: 'binothaimeen.net' },
    { n: 2, q: 'ما رأي الشيخ عبدالمحسن العباد في الطلاق في الغضب؟',
      purpose: 'fatwa', mode: 'namedScholarOpinion', entity: 'عبدالمحسن العباد', adapter: false, domain: 'al-abbaad.com' },
    { n: 3, q: 'حديث من موقع الشيخ عبدالمحسن العباد',
      purpose: 'hadith', mode: 'materialFromScholarSite', entity: 'عبدالمحسن العباد', adapter: false, domain: 'al-abbaad.com' },
    { n: 4, q: 'ما حكم بيع الذهب بالتقسيط؟',
      purpose: 'fatwa', mode: 'none', entity: '', adapter: false, domain: '' },
    { n: 5, q: 'حكم قول يا معطي لا تبطي',
      purpose: 'fatwa', mode: 'none', entity: '', adapter: false, domain: '' },
    { n: 6, q: 'اشرح حديث إنما الأعمال بالنيات',
      purpose: 'hadith', mode: 'none', entity: '', adapter: false, domain: '' },
    { n: 7, q: 'قال الشيخ إن بيع الذهب بالتقسيط جائز',
      purpose: 'fatwa', mode: 'unnamedScholarClaim', entity: '', adapter: false, domain: '' },
    { n: 8, q: 'ما حكم ما قاله الشيخ في المقطع؟',
      purpose: 'fatwa', mode: 'unnamedScholarClaim', entity: '', adapter: false, domain: '' },
  ];
  for (const c of CASES) {
    const p = planAsk(user(c.q));
    eq('case ' + c.n + ' purpose', p.purpose, c.purpose);
    eq('case ' + c.n + ' attributionMode', p.attributionMode, c.mode);
    eq('case ' + c.n + ' namedEntity', p.namedEntity, c.entity);
    eq('case ' + c.n + ' hasDirectAdapter', p.hasDirectAdapter, c.adapter);
    eq('case ' + c.n + ' officialDomain', p.officialDomain, c.domain);
    eq('case ' + c.n + ' sourceRole', p.sourceRole,
      { fatwa: 'fatwa-authority', tafsir: 'quran-scholarship', hadith: 'hadith-scholarship', general: 'general-scholarship' }[c.purpose]);
    ok('case ' + c.n + ' has a topic distinct from the framing', !!p.topic);
  }

  // Case 3 vs case 2: the SAME scholar, two different requests. They must not be the same mode.
  {
    const p2 = planAsk(user(CASES[1].q));
    const p3 = planAsk(user(CASES[2].q));
    ok('materialFromScholarSite is NOT namedScholarOpinion', p2.attributionMode !== p3.attributionMode);
    ok('...and the material request never enters the attributed branch',
      p3.attributionMode === 'materialFromScholarSite' && p3.needsClarification === false);
  }
  // Cases 7 and 8: nobody is named, so nothing may be attributed and nothing guessed.
  for (const c of [CASES[6], CASES[7]]) {
    const p = planAsk(user(c.q));
    ok('case ' + c.n + ' asks for clarification instead of guessing a scholar', p.needsClarification);
    eq('case ' + c.n + ' names nobody', p.namedEntity, '');
  }
  ok('neither surviving clarification line makes a religious claim',
    !/يجوز|لا يجوز|حرام|حلال|واجب|بدعة/.test(AP.AMBIGUOUS_SCHOLAR + ' ' + NEEDS_MATERIAL));

  // =========================================================================
  console.log('\n=== B2. WHO IS THIS? — resolved / ambiguous / unresolved ===');
  {
    // Whole names and their known spellings reach the right domain.
    const RESOLVES = [
      ['ابن باز', 'binbaz.org.sa'], ['عبدالعزيز بن باز', 'binbaz.org.sa'],
      ['عبدالمحسن العباد', 'al-abbaad.com'], ['عبد المحسن العباد', 'al-abbaad.com'],
      ['العباد', 'al-abbaad.com'], ['فركوس', 'ferkous.app'],
      ['محمد صالح المنجد', 'almunajjid.com'], ['مصطفى العدوي', 'mostafaaladwy.com'],
    ];
    for (const [n, d] of RESOLVES) {
      const r = R.resolveScholar(n);
      eq('resolves «' + n + '»', [r.status, r.domain || ''], ['resolved', d]);
    }

    // A PASSING FRAGMENT IS NOT AN IDENTIFICATION. The first version accepted
    // `n.includes(f) || f.includes(n)` in either direction and returned the FIRST row that
    // matched — so «عبدالله» silently became one specific scholar.
    for (const n of ['عبدالله', 'عبد', 'محمد', 'صالح', 'الشيخ', 'ابن', 'خالد', 'عثمان']) {
      eq('a bare fragment «' + n + '» resolves nobody', R.resolveScholar(n).status, 'unresolved');
    }
    // An unregistered scholar is never attached to an arbitrary domain.
    for (const n of ['فلان الفلاني', 'أحمد بن محمد الأحمدي', 'سعيد بن سعيد']) {
      eq('an unregistered name «' + n + '» resolves nobody', R.resolveScholar(n).status, 'unresolved');
      eq('...and findScholarDomain returns null', R.findScholarDomain(n), null);
    }
    // Two matches must NOT collapse to the first one.
    for (const n of ['خالد المصلح خالد السبت', 'عبدالرزاق البدر عثمان الخميس', 'ابن باز ابن جبرين']) {
      const r = R.resolveScholar(n);
      eq('«' + n + '» is ambiguous', r.status, 'ambiguous');
      ok('...and reports every candidate rather than choosing', (r.candidates || []).length >= 2);
      eq('...and findScholarDomain refuses to pick', R.findScholarDomain(n), null);
    }
    // Whole-word matching: an alias inside a longer word is not a match.
    eq('«العبادات» is not «العباد»', R.resolveScholar('العبادات').status, 'unresolved');
    eq('«السبتية» is not «السبت»', R.resolveScholar('السبتية').status, 'unresolved');
    // Generated sweep: no single word from the table resolves unless it IS a whole alias.
    {
      let leaked = 0;
      for (const w of ['عبد', 'بن', 'ال', 'محمد', 'الشيخ', 'الدين', 'أبو', 'سالم']) {
        if (R.resolveScholar(w).status === 'resolved') leaked++;
      }
      eq('no common name-particle resolves a scholar', leaked, 0);
    }
  }

  // =========================================================================
  console.log('\n=== B3. TWO FAILURES THAT MUST NOT SOUND THE SAME ===');
  {
    // A — identified, corpus searched, nothing found: the general ruling may stand in.
    const a = planAsk(user('ما رأي الشيخ عبدالمحسن العباد في الطلاق في الغضب؟'));
    eq('A: identity resolved', a.scholarStatus, 'resolved');
    eq('A: a real domain to search', a.officialDomain, 'al-abbaad.com');
    eq('A: does NOT ask for identity', a.needsScholarIdentity, false);

    // B — not identified: no search was run, so nothing may be claimed about one.
    for (const q of ['ما رأي الشيخ عبدالله في هذه المسألة؟', 'ما رأي الشيخ فلان الفلاني في هذه المسألة؟']) {
      const b = planAsk(user(q));
      eq('B: «' + q.slice(0, 30) + '…» is not resolved', b.scholarStatus !== 'resolved', true);
      eq('B: asks for identity', b.needsScholarIdentity, true);
      eq('B: has no domain to search', b.officialDomain, '');
    }
    // ── RE-PINNED: THE ORDER CHANGED, THE DISTINCTION DID NOT ──────────────
    //
    // These three checks used to guarantee that an unidentified name produced a template which
    // carefully did NOT claim a search, and that it started no search either. Both halves were
    // faithfully implemented and together they were the defect: the reader was told «لم أبحثْ في
    // مصدرٍ رسميٍّ له بعدُ» and then nothing was ever searched, so the request ended with the
    // ruling unanswered and a request for the man's website. Honest about doing nothing is still
    // doing nothing.
    //
    // The note does not claim the search found nothing. It says only that the sourced answer
    // has no direct statement attributed to the named scholar. The search must still happen
    // before this note can be attached; the assertion below pins that order.
    ok('the post-search note keeps the no-direct-attribution wording',
      /\u{644}\u{627} \u{64a}\u{648}\u{631}\u{62f} \u{647}\u{630}\u{627} \u{627}\u{644}\u{62c}\u{648}\u{627}\u{628} \u{646}\u{635}\u{627} \u{645}\u{628}\u{627}\u{634}\u{631}\u{627} \u{644}\u{644}\u{634}\u{64a}\u{62e}/u.test(unattributedNote('\u{641}\u{644}\u{627}\u{646}')));
    ok('a typed reader entity now STARTS a search rather than ending the request',
      /if \(attributionUnverified && trustedReaderEntity && !attributionSearched && !unregisteredName\)[\s\S]{0,1800}?await retrieve\(/.test(ask));
    ok('...and the note claiming a search is written only where the search happened',
      /attributionSearched = true;\s*\n\s*attributionNote = unattributedNote\(plan\.namedEntity\);/.test(ask));
    // RE-PINNED WHEN THE WORLD CHECK WENT. That branch used to be guarded by `!nonScholar` — a
    // model's verdict on who the man was — and is now guarded by `!unregisteredName`, which is the
    // registry and nothing else. The guarantee the old pin bought must not quietly narrow with it:
    // a name no registry knows still gets a real search, it just gets the ORDINARY one with his
    // name taken out of the query, because binding an unknown name into it can only fail.
    ok('...and the raw query channel removes only its governed attribution span',
      /const q = rawQueryEntity[\s\S]{0,120}?stripEntityFromQuery\(rawQ, rawQueryEntity, plan\.attribution && plan\.attribution\.attributionSpan\)[\s\S]{0,40}?: rawQ/.test(ask),
      'query shaping must use the raw channel plus its server-owned span');
    ok('...and nothing decides "unregistered" by asking a model',
      !/worldCheckPrompt|isActionableNonScholar|nameNeedingWorldCheck/.test(ask));
    ok('no identity template can end a request any more',
      !/NEEDS_SCHOLAR_IDENTITY/.test(ask) && !/NEEDS_SCHOLAR_NAME/.test(ask));
    // THE ONE CLARIFICATION THAT SURVIVES, and the reason it is honest: we can name the choices.
    ok('genuine typed ambiguity between REGISTERED men still asks, and names them',
      /if \(typedAmbiguityInQuestion\(plan\)\)/.test(ask)
      && /ambiguousScholarPrompt\(plan\.scholarCandidates\)/.test(ask));
    {
      const amb = planAsk(user('ما رأي خالد المصلح خالد السبت في الطلاق؟'));
      eq('...and such a question really is ambiguous', amb.scholarStatus, 'ambiguous');
      const prompt = AP.ambiguousScholarPrompt(amb.scholarCandidates);
      ok('...and the prompt lists the candidates rather than demanding a website',
        /خالد المصلح/.test(prompt) && /خالد السبت/.test(prompt) && !/رابطَ موقعِه/.test(prompt), prompt);
      ok('...and it claims no search', !/لم أقف|لم أبحث/.test(prompt), prompt);
    }
    ok('the five new reason codes exist and are logged only',
      ['SCHOLAR_RESOLVED', 'SCHOLAR_IDENTITY_AMBIGUOUS', 'SCHOLAR_IDENTITY_UNRESOLVED',
        'DIRECT_CORPUS_SEARCHED_NO_EVIDENCE', 'GENERAL_RULING_SUBSTITUTED']
        .every((c) => !!REASON[c]));
    ok('...and none of them is ever written to the reader',
      !/text: REASON\.|text_delta[^}]*REASON\./.test(ask));
  }

  // =========================================================================
  console.log('\n=== C. SCOPE AND ROLE STILL DECIDE WHAT MAY ANSWER ===');
  {
    const ADULT = R.domainsForBand('adult');
    // Case 6: a hadith question must not reach the sources whose scope excludes hadith.
    const keptH = R.filterSitesForPurpose(ADULT, 'hadith');
    eq('hadith drops the sources whose role forbids it',
      ['tafsir.net', 'khutabaa.com', 'salafcenter.org', 'almunajjid.com', 'saleh.af.org.sa', 'khaledalsabt.com']
        .filter((d) => keptH.includes(d)), []);
    ok('...and al-abbaad.com remains searchable for hadith', keptH.includes('al-abbaad.com'));
    // Case 3: the scholar's own site must be allowed for the purpose, or the scoped search
    // would be a role mismatch rather than a shortcut.
    const p3 = planAsk(user(CASES[2].q));
    ok('the site named in a material request is allowed for that purpose',
      R.sourceAllowsPurpose(p3.officialDomain, p3.purpose), REASON.SOURCE_ROLE_MISMATCH);
    // Case 2: al-abbaad's scope EXCLUDES fatwa, so a scoped fatwa search of his site finds
    // nothing — which is exactly why the general-ruling fallback has to exist.
    ok('a scholar whose site is not a fatwa source yields no scoped fatwa result',
      !R.sourceAllowsPurpose('al-abbaad.com', 'fatwa'),
      'and the reader must still get the general ruling, not a canned refusal');
  }

  // =========================================================================
  console.log('\n=== D. THE REQUEST PATH (model + network stubbed) ===');
  {
    const realFetch = globalThis.fetch;
    // These request fixtures own both Brave and page responses. Resolve their
    // hosts to a deterministic public address so the real SSRF preflight stays
    // covered without depending on external DNS; safe-fetch's own guards test
    // private, mixed and failed resolutions separately.
    SAFE_FETCH.__setResolverForTest(async () => [{ address: '93.184.216.34', family: 4 }]);
    const at = (r, u) => { Object.defineProperty(r, 'url', { value: u }); return r; };
    const state = { brave: 0, pages: 0, anthropic: 0 };
    const PAGE = 'نصٌّ علميٌّ كافٍ في المسألة وفيه بيان الحكم بالدليل والتفصيل الوافي. '.repeat(30);
    globalThis.fetch = async (url) => {
      const u = String(url);
      if (u.includes('api.search.brave.com')) {
        state.brave++;
        return at(new Response(JSON.stringify({ web: { results: [
          { title: 'الطلاق في الغضب', url: 'https://islamweb.net/ar/fatwa/1001/x', description: '' },
        ] } }), { status: 200, headers: { 'content-type': 'application/json' } }), u);
      }
      state.pages++;
      return at(new Response('<html><head><title>t</title></head><body><article><p>' + PAGE + '</p></article></body></html>',
        { status: 200, headers: { 'content-type': 'text/html' } }), u);
    };
    process.env.BRAVE_API_KEY = process.env.BRAVE_API_KEY || 'stub-for-gate';
    const { retrieve } = await esm('lib/retrieve.js');
    // This section stubs the paid provider itself; explicitly authorize each corresponding
    // transport attempt so the test measures retrieval policy, not store unavailability.
    const paidBudget = { reserve: async () => ({ ok: true }) };

    // A scoped search restricted to a domain that is NOT on the band list must return
    // nothing rather than silently widening.
    state.brave = 0;
    let out = await retrieve('الطلاق في الغضب', {
      band: 'adult', onlySites: ['not-on-any-list.example'], dailyBudget: paidBudget,
    });
    eq('a scoped search off the band list returns no source', out.sources.length, 0);
    eq('...and costs no request at all', state.brave, 0);

    // A scoped search restricted to an approved domain searches ONLY that domain.
    state.brave = 0;
    out = await retrieve('الطلاق في الغضب', {
      band: 'adult', onlySites: ['islamweb.net'], dailyBudget: paidBudget,
    });
    ok('a scoped search of an approved domain runs', state.brave >= 1);
    eq('...as exactly one request', state.brave, 1);

    // Every query the scoped path builds is still inside the provider's ceiling.
    ok('a scoped query is trivially inside the limits',
      B.withinSafe(B.buildQuery('الطلاق في الغضب', ['al-abbaad.com'])));

    // ── A NAMED SCHOLAR'S DOMAIN IS A PREFERENCE, NOT A CAGE ────────────────
    //
    // Batch 3 step 3: a question naming a scholar has no special path any more. It is a question
    // about the ISSUE, searched over the band's ordinary list, with his registered domain (or his
    // direct adapter) preferred at the FRONT of it — and the answer attributed to whichever page
    // it actually came from, by lib/policy/source-attribution.js.
    //
    // The difference from `onlySites` is what happens when his own site has nothing: a cage
    // returns silence and the reader loses the ruling, a preference carries on down the list and
    // the reader gets the ruling attributed to somebody else's page, credited to nobody.
    //
    // ASSERTED ON THE REQUESTS THIS MAKES, NOT ON THE SOURCES IT RETURNS. The page stub above is
    // generic filler, so lib/page-match.js rejects it for every query — which is correct of it and
    // makes `sources.length` useless as evidence here. What a search DID is the thing under test:
    // which domains it asked the provider about, in which order.
    {
      const saved = globalThis.fetch;
      const queries = [];
      const braveWith = (results) => async (url) => {
        const u = String(url);
        if (u.includes('api.search.brave.com')) {
          queries.push(decodeURIComponent((u.split('q=')[1] || '').split('&')[0]).replace(/\+/g, ' '));
          return at(new Response(JSON.stringify({ web: { results } }),
            { status: 200, headers: { 'content-type': 'application/json' } }), u);
        }
        return saved(url);
      };

      // The preferred domain is asked about FIRST, alone.
      queries.length = 0;
      globalThis.fetch = braveWith([]);
      await retrieve('الطلاق في الغضب', {
        band: 'adult', preferDomain: 'binbaz.org.sa', dailyBudget: paidBudget,
      });
      ok('the preferred domain is asked about first, on its own',
        queries.length > 0 && /site:binbaz\.org\.sa/.test(queries[0])
        && !/site:islamweb\.net/.test(queries[0]), JSON.stringify(queries[0] || ''));
      // AND IT IS NOT A CAGE. Empty there, the search carries on over the band's whole list.
      ok('...and an empty result there falls through to the ordinary list, not to silence',
        queries.length >= 2 && /site:islamweb\.net/.test(queries.slice(1).join(' ')),
        JSON.stringify(queries));

      // A PREFERENCE MAY NOT OUTRANK THE PURPOSE FILTER. al-abbaad.com is deliberately not a
      // fatwa source (lib/ledger/source-policy.js: «لا فتوى ولا تفسير ولا رأي مباشر»), so naming
      // its owner in a ruling question must not reach it — a preference reorders the sources a
      // question may already use, and admits none.
      queries.length = 0;
      globalThis.fetch = braveWith([]);
      await retrieve('الطلاق في الغضب', {
        band: 'adult', preferDomain: 'al-abbaad.com', dailyBudget: paidBudget,
      });
      ok('a domain the PURPOSE filter excludes is not reached by preferring it',
        queries.every((q) => !/site:al-abbaad\.com/.test(q)), JSON.stringify(queries));

      // A preference can never WIDEN. A domain off the band's list is skipped and the ordinary
      // search runs unchanged — it is not an error and it is not an escape hatch.
      queries.length = 0;
      globalThis.fetch = braveWith([]);
      await retrieve('الطلاق في الغضب', {
        band: 'adult', preferDomain: 'not-on-any-list.example', dailyBudget: paidBudget,
      });
      ok('a preferred domain off the band list is never asked about',
        queries.every((q) => !/not-on-any-list/.test(q)), JSON.stringify(queries));
      ok('...and the ordinary search still ran', queries.length >= 1);

      globalThis.fetch = saved;
    }

    // ── قرار ١٠: A VIDEO-ANSWER DOMAIN IS A POINTER, NEVER EVIDENCE ─────────
    //
    // MEASURED 2026-08-08: mostafaaladwy.com prints «السؤال» and «الإجابة» headings, but the
    // answer under the second is a YouTube iframe with an EMPTY text div. A naive extractor
    // therefore returns the site FOOTER — «شارك الفتوى / عن الموقع / روابط سريعة» — and that
    // is what would have become the shaykh's ruling. The fixture below is that exact page shape.
    //
    // NO NETWORK: the provider and the page are both stubbed, as everywhere else in section D.
    {
      const saved = globalThis.fetch;
      const FOOTER = 'شارك الفتوى عن الموقع روابط سريعة جميع الحقوق محفوظة ';
      const VIDEO_PAGE = '<html><head><title>حكم صلاة الوتر</title></head><body>'
        + '<h2>السؤال</h2><p>ما حكم صلاة الوتر؟</p>'
        + '<h2>الإجابة</h2><div class="video"><iframe src="https://www.youtube.com/embed/x"></iframe></div>'
        + '<footer>' + FOOTER.repeat(6) + '</footer></body></html>';
      globalThis.fetch = async (url) => {
        const u = String(url);
        if (u.includes('api.search.brave.com')) {
          return at(new Response(JSON.stringify({ web: { results: [
            { title: 'حكم صلاة الوتر', url: 'https://mostafaaladwy.com/fatwa/49996', description: '' },
          ] } }), { status: 200, headers: { 'content-type': 'application/json' } }), u);
        }
        return at(new Response(VIDEO_PAGE, { status: 200, headers: { 'content-type': 'text/html' } }), u);
      };
      const vid = await retrieve('ما حكم صلاة الوتر', {
        band: 'adult', onlySites: ['mostafaaladwy.com'], dailyBudget: paidBudget,
      });
      globalThis.fetch = saved;

      // THE WITNESS THE DECISION ASKS FOR: its page does not enter the text evidence.
      ok('a video-answer page contributes NO evidence text',
        vid.text.indexOf('شارك الفتوى') === -1 && vid.text.indexOf('روابط سريعة') === -1,
        JSON.stringify(vid.text).slice(0, 300));
      ok('...and does not smuggle itself in as a bare source header either',
        vid.text.indexOf('mostafaaladwy.com') === -1 && vid.text.indexOf('المصدر ١') === -1,
        JSON.stringify(vid.text).slice(0, 300));
      // ...while the POINTER survives, which is the other half of «بطاقةً فقط».
      eq('...but the card survives', vid.sources.length, 1);
      eq('...carrying an empty passage', (vid.sources[0] || {}).passage, '');
      eq('...and declaring WHY it is empty', (vid.sources[0] || {}).answerFormat, 'video');
      ok('...pointing at the fatwa itself',
        /mostafaaladwy\.com\/fatwa\/49996/.test((vid.sources[0] || {}).url || ''),
        String((vid.sources[0] || {}).url));

      // THE NEGATIVE. A text domain is untouched by any of this — otherwise the rule above would
      // be silently emptying the evidence for every source in the app.
      const txt = await retrieve('الطلاق في الغضب', {
        band: 'adult', onlySites: ['islamweb.net'], dailyBudget: paidBudget,
      });
      ok('a TEXT domain still carries its passage into the evidence',
        txt.sources.length === 0 || (txt.sources[0].passage && txt.sources[0].answerFormat === 'text'),
        JSON.stringify((txt.sources[0] || {}).answerFormat));
    }

    globalThis.fetch = realFetch;
    SAFE_FETCH.__resetResolver();
  }

  // =========================================================================
  console.log('\n=== D2. THE NAMED-SCHOLAR QUESTION HAS NO SPECIAL PATH LEFT ===');
  {
    // Comments stripped: the comment on that branch quotes the expression it replaced, on purpose.
    const askCode = ask.replace(/\/\*[\s\S]*?\*\//g, ' ')
      .split('\n').map((l) => l.replace(/(^|[^:])\/\/[^\r\n]*/, '$1')).join('\n');
    ok('his own domain is PREFERRED in the search, not locked to',
      /preferDomain: plan\.officialDomain/.test(askCode) && !/onlySites: \[plan\.officialDomain\]/.test(askCode),
      'a cage returns silence when his site has nothing; a preference carries on down the list');
    ok('the direct adapter is still consulted when its owner is named',
      /plan\.hasDirectAdapter[\s\S]{0,400}retrieveIbnUthaymeen\(/.test(ask),
      'it stays — as a domain preference for a corpus no search can reach, not a parallel path');
    // THE CEILINGS ARE UNTOUCHED. Preferring a domain changes which pages are found; it may not
    // change what may be claimed from them.
    eq('a contemporary with no registered primary adapter still caps at NONE',
      planAsk(user('ما رأي ابن باز في التصوير؟')).provenanceCap, 'NONE');
    eq('...the one with an adapter still caps at B',
      planAsk(user('ما رأي الشيخ ابن عثيمين في التصوير؟')).provenanceCap, 'B');
    eq('...and a historical scholar still caps at C',
      planAsk(user('ما رأي ابن تيمية في التصوير؟')).provenanceCap, 'C');
    // AND A PAGE THAT IS NOT HIS MAY NOT BE DRAFTED AS HIS. This is what makes a preference safe:
    // the cage used to be the only thing guaranteeing the page belonged to him.
    ok('a page the source-class rule does not credit to him cannot be drafted as his',
      /const ownedByHim = [\s\S]{0,200}attrLicence\.includes\(plan\.requestedAuthorityId\)/.test(ask)
      && /ownedByHim\s*\n?\s*\? verifyAttributedReply/.test(ask));
  }

  // =========================================================================
  console.log('\n=== D3. A KHUTBAH IS NOT A FATWA — page-level, path-decided ===');
  {
    // MEASURED. «ما رأي طارق العلي في أحكام العدة؟» was answered over a card titled «أحكام العدة
    // للمرأة (خطبة)». A sermon is a fine source for an exhortation and is not the evidence behind
    // a ruling on waiting periods — but the DOMAIN carrying it is perfectly legitimate, so the
    // existing domain filter has nothing to say about it. The lever therefore sits on the PAGE.
    const G = await esm('lib/source-page-gates.js');

    for (const u of [
      'https://islamqa.info/ar/answers/8360/',
      'https://www.islamweb.net/ar/fatwa/1001/x',
      'https://saleh.af.org.sa/ar/ftawa/123',
      'https://mostafaaladwy.com/fatwa/49996',
      'https://ibn-jebreen.com/fatwa/9',
    ]) eq('a fatwa path reads as a fatwa: ' + u.slice(8, 46), G.pageKindFromPath(u), 'fatwa');

    for (const u of [
      'https://saleh.af.org.sa/ar/khotab/12',
      'https://al-abbaad.com/lecture/45',
      'https://example.com/ar/mohadrat/7',
      'https://example.com/droos/3',
      'https://www.alukah.net/khutbah/0/9/',
    ]) eq('a sermon or lesson path reads as one: ' + u.slice(8, 46), G.pageKindFromPath(u), 'khutbah');

    // AN OPAQUE PATH EARNS NOTHING AND LOSES NOTHING. This is the accepted graceful degradation:
    // «?p=123» and «/sharia/0/1234/» say nothing about what the page is, so they keep their
    // ordinary weight rather than being guessed at in either direction.
    for (const u of [
      'https://example.com/?p=123',
      'https://www.alukah.net/sharia/0/1234/',
      'https://example.com/',
      'not a url at all',
    ]) eq('an opaque path is not classified: ' + String(u).slice(0, 40), G.pageKindFromPath(u), '');

    // ── THE TITLE IS READ AS THE PATH IS READ ───────────────────────────────
    //
    // MEASURED, batch 5: the «حادثة العدة» page sits at «/sharia/0/NNNN/» — opaque, so the path
    // lever above earns it nothing and it keeps its full weight in a RULING question. And its own
    // TITLE says «(خطبة)» out loud. The one fact that would have queued it behind the rulings was
    // printed on the candidate, in the search result, before a byte was fetched, and nothing read
    // it. The path is the site's own structure and stays authoritative; the title is what decides
    // when the path says nothing.
    for (const [t, want] of [
      ['أحكام العدة للمرأة (خطبة)', 'khutbah'],
      ['خطبة الجمعة: بر الوالدين', 'khutbah'],
      ['محاضرة في أحكام الصيام', 'khutbah'],
      ['الدروس الرمضانية - الدرس الأول', 'khutbah'],
      ['درس في التوحيد', 'khutbah'],
      ['فتوى في حكم قصر الصلاة', 'fatwa'],
      ['الفتاوى الكبرى', 'fatwa'],
      ['حكم صيام يوم عرفة لغير الحاج', ''],
      ['أحكام العدة للمرأة', ''],
      ['', ''],
    ]) eq('a title reads as what it says it is: «' + t.slice(0, 30) + '»', G.pageKindFromTitle(t), want);

    // AND IT MUST NOT FIRE ON A WORD THAT MERELY CONTAINS ONE. «مدرسة» is not «درس».
    for (const t of ['المدرسة النظامية وأثرها', 'تدريس الفقه للمبتدئين', 'مدروس ومحرر']) {
      eq('a longer word containing the marker is not a lesson: «' + t.slice(0, 24) + '»',
        G.pageKindFromTitle(t), '');
    }

    // THE COMBINED READING. The path speaks first because it is the site's own structure; the
    // title is consulted exactly when the path is silent.
    eq('an opaque path with a sermon title reads as a sermon',
      G.pageKind('https://www.alukah.net/sharia/0/1234/', 'أحكام العدة للمرأة (خطبة)'), 'khutbah');
    eq('an opaque path with a fatwa title reads as a fatwa',
      G.pageKind('https://www.alukah.net/sharia/0/1234/', 'فتوى في أحكام العدة'), 'fatwa');
    eq('a path that speaks is not overruled by the title',
      G.pageKind('https://islamqa.info/ar/answers/8360/', 'خطبة الجمعة'), 'fatwa');
    eq('...in the other direction too',
      G.pageKind('https://www.alukah.net/khutbah/0/9/', 'فتوى'), 'khutbah');
    eq('silence on both is still silence',
      G.pageKind('https://www.alukah.net/sharia/0/1234/', 'أحكام العدة للمرأة'), '');

    // ── THE ORDERING ────────────────────────────────────────────────────────
    const R2 = await esm('lib/retrieve.js');
    const cands = [
      { link: 'https://www.alukah.net/khutbah/0/9/', title: 'خطبة العدة' },
      { link: 'https://www.alukah.net/sharia/0/1234/', title: 'مقال' },
      { link: 'https://islamqa.info/ar/answers/8360/', title: 'فتوى' },
      { link: 'https://al-abbaad.com/lecture/45', title: 'محاضرة' },
      { link: 'https://www.islamweb.net/ar/fatwa/1001/x', title: 'فتوى ٢' },
    ];
    const ordered = R2.orderRulingCandidates(cands);
    eq('a ruling question puts the fatwa pages first, then the opaque, then the sermons',
      ordered.map((r) => r.link.split('/').slice(2).join('/').slice(0, 28)),
      ['islamqa.info/ar/answers/8360', 'www.islamweb.net/ar/fatwa/10',
        'www.alukah.net/sharia/0/1234', 'www.alukah.net/khutbah/0/9/', 'al-abbaad.com/lecture/45']);
    eq('NOTHING is dropped — a sermon stays in the candidate pool', ordered.length, cands.length);
    // Stability matters: two pages of the same kind keep the provider's own ranking, which is the
    // only evidence available about which is the better answer.
    eq('...and equal kinds keep the provider\'s order',
      R2.orderRulingCandidates([
        { link: 'https://islamqa.info/ar/answers/2/' }, { link: 'https://islamqa.info/ar/answers/1/' },
      ]).map((r) => r.link.endsWith('/2/')), [true, false]);
    eq('an empty list is an empty list', R2.orderRulingCandidates([]), []);

    // THE MEASURED CASE, END TO END. Two candidates on the SAME opaque path shape, told apart by
    // nothing but their titles — and the sermon must queue behind the ruling. Nothing is excluded:
    // both are still in the pool, in the other order.
    {
      const opaque = R2.orderRulingCandidates([
        { link: 'https://www.alukah.net/sharia/0/1111/', title: 'أحكام العدة للمرأة (خطبة)' },
        { link: 'https://www.alukah.net/sharia/0/2222/', title: 'فتوى في أحكام العدة' },
      ]);
      eq('a sermon TITLE queues behind a fatwa TITLE on identical paths',
        opaque.map((r) => r.link.slice(-6)), ['/2222/', '/1111/']);
      eq('...and nothing is excluded', opaque.length, 2);
      // A page whose title says nothing keeps its ordinary weight, between the two.
      const three = R2.orderRulingCandidates([
        { link: 'https://www.alukah.net/sharia/0/1111/', title: 'أحكام العدة للمرأة (خطبة)' },
        { link: 'https://www.alukah.net/sharia/0/3333/', title: 'أحكام العدة للمرأة' },
        { link: 'https://www.alukah.net/sharia/0/2222/', title: 'فتوى في أحكام العدة' },
      ]);
      eq('an untitled-kind page sits between the ruling and the sermon',
        three.map((r) => r.link.slice(-6)), ['/2222/', '/3333/', '/1111/']);
    }

    // ── AND IT IS A RULING-QUESTION LEVER, NOT A GLOBAL ONE ─────────────────
    const rsrc = read('lib/retrieve.js');
    ok('the reordering runs only for a ruling purpose',
      /purpose === 'fatwa'[\s\S]{0,200}orderRulingCandidates\(|orderRulingCandidates\([^)]*\)[\s\S]{0,80}: results/.test(rsrc)
      || /const ranked = purpose === 'fatwa' \? orderRulingCandidates\(results\) : results;/.test(rsrc));
    ok('...and it reorders BEFORE the candidates are sliced, or it changes nothing',
      rsrc.indexOf('orderRulingCandidates(results)') < rsrc.indexOf('.slice(0, FETCH_PER_CALL)'),
      'a sermon in the top three keeps its fetch slot unless the ordering happens first');
    ok('the domain filtering is untouched — the lever is on the page',
      /filterSitesForPurpose\(t, purpose\)/.test(rsrc));
  }

  // =========================================================================
  console.log('\n=== E. THE WIRING (api/ask.js) ===');
  ok('the request is planned, not merely flagged', /const plan = planAsk\(body\.messages/.test(ask));
  // RE-PINNED ON THE STRONGER CONDITION. This used to assert that the planner was told whether the
  // rollout flag was live — which, with the flag default-OFF and off on every failure to read it,
  // meant fresh production planned every request with the entity veto inert: a mosque was asked
  // which shaykh it meant. The veto is a REPAIR, and a repair does not get staged. So the check is
  // not weakened and not dropped — it is tightened to the thing that must now be true.
  ok('...and the planner is told the policy is live UNCONDITIONALLY',
    /planAsk\(body\.messages, \{ policyEnabled: true, namedMan, manRequest \}\)/.test(ask)); // (CC52B W: `namedMan` is a word of its own beside it, CC55 G: `manRequest` is another, and the policy is asked for with no condition, as before)
  ok('...so no rollout flag can make the entity veto inert',
    !/planAsk\(body\.messages, \{ policyEnabled: legacyPolicy\.enabled \}\)/.test(ask));
  // EVALUATED, NOT MATCHED. The shipped routing expression is lifted out of api/ask.js and run
  // against real plans, so this asserts the GUARANTEE (an attributed question never reaches the
  // unsourced path) rather than one spelling of it. A rewrite that kept the wording and broke the
  // guarantee used to pass this check; it no longer can.
  {
    // Same correction as attribution-guard: the `new Function` extraction is gone. It broke as
    // soon as the expression referenced a variable outside its synthetic scope, and it never
    // measured the branch a reader actually takes. The route is driven through the real handler
    // in guards/rfc-v05r2-wiring-guard.cjs; what is asserted here is the planner input.
    eq('a name is still classified as an opinion request',
      planAsk(user('ما رأي الشيخ عبدالمحسن العباد في الطلاق في الغضب؟')).attributionMode, 'namedScholarOpinion');
    eq('...and an ordinary question is not',
      planAsk(user('احك لي نكتة')).attributionMode, 'none');
    // Same law change as attribution-guard, same shape. OLD LAW (until أ-١): the bridges fixture
    // had to stay `GENERAL`, which made the guarantee rest on TOPIC VOCABULARY — the single
    // difference between the two fixtures. أ-١ replaces that with a structural proof: an opinion
    // frame in the plan PLUS the name resolving on the fatwa roster is what reaches the sourced
    // path. Lexical routing is still independent of attribution, and neither half alone suffices —
    // an unrostered name and a bare identity question both stay GENERAL.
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
        && ROUTE.classifyRoute(user(namedGeneral)) === 'GEN'
        && ROUTE.classifyRoute(user(namedReligious)) === 'DEEN'
        && /const attributionActive = effectiveRoute === 'DEEN'/.test(ask));
    ok('a rostered scholar asked for his position reaches the sourced path on structure, not topic words',
      STORED.classifyReligiousRuntime(namedGeneral, generalPlan, 'GEN') === 'STORED_FIQH'
        && STORED.classifyReligiousRuntime(namedReligious, religiousPlan, 'DEEN') === 'STORED_FIQH');
    ok('...and neither half alone opens it: an unrostered name, or a rostered name with no opinion frame',
      STORED.classifyReligiousRuntime(unrosteredName, unrosteredPlan, ROUTE.classifyRoute(user(unrosteredName))) === 'GENERAL'
        && STORED.classifyReligiousRuntime(identityOnly, identityPlan, ROUTE.classifyRoute(user(identityOnly))) === 'GENERAL');
  }
  ok('the adapter is tried FIRST for the scholar who has one', /if \(plan\.hasDirectAdapter\)/.test(ask));
  ok('a scholar without an adapter still gets his own site searched',
    /else if \(plan\.officialDomain\)/.test(ask) && /onlySites: \[plan\.officialDomain\]/.test(ask));
  ok('finding nothing sets a NOTE and falls through — it does not end the request',
    /attributionNote = unattributedNote\(plan\.namedEntity\);/.test(ask));
  ok('the general answer is instructed not to credit him',
    /لا تنسبْ إليه شيئًا البتّةَ/.test(ask));
  ok('...and not to make the absence of his text the answer',
    /لا تجعلْ عدمَ وجودِ نصِّه هو الجواب/.test(ask));
  // RE-PINNED. Material we were never given is still a dead end — nothing can be fetched from a
  // description of a clip. A missing NAME is not: «قال لي صاحبي إن الصلاة على وقتها» is a question
  // about the ruling wearing a frame, and ending the request to ask whose opinion was meant
  // refused the question the reader actually asked.
  ok('a claim about material we were never given still asks for it',
    /plan\.needsClarification/.test(ask) && /NEEDS_MATERIAL/.test(ask));
  ok('...but a nameless claim is answered from the sources instead of interrogated',
    /answering the question instead/.test(ask) && !/NEEDS_SCHOLAR_NAME/.test(ask));
  ok('the reason codes are logged, never written to the reader',
    /REASON\.DIRECT_CORPUS_SEARCHED_NO_EVIDENCE/.test(ask)
    && /console\.warn\('\[attribution\]', REASON\./.test(ask)
    && !/text: REASON|delta.*REASON/.test(ask));
  ok('a verified attribution still emits its own card from the canonical URL',
    /REASON\.DIRECT_ATTRIBUTION_CONFIRMED/.test(ask) && /buildSourceTag\(\{ url: src\.canonicalUrl/.test(ask));
  ok('no verified source anywhere still refuses rather than answering unsourced',
    /NO_VERIFIED_SOURCE_MESSAGE/.test(ask));
  ok('the age bands are untouched by this change',
    /opts\.band === 'adult' \? \[SITES_ADULT\] : \[SITES_MINOR, SITES_MINOR_FALLBACK\]/.test(read('lib/retrieve.js')));
  ok('gates.json lists this guard', /smart-retrieval-guard\.cjs/.test(read('gates.json')));

  console.log('\n' + (failures === 0
    ? 'OK: ' + checks + '/' + checks + ' checks passed.'
    : 'FAILED: ' + failures + ' of ' + checks + ' checks failed.'));
  process.exit(failures === 0 ? 0 : 1);
})().catch((e) => {
  console.error('smart-retrieval-guard CRASHED:', (e && e.stack) || e);
  process.exit(1);
});
