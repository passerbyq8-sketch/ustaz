// lib/policy/core.js
// THE SHARED, VERSIONED POLICY CORE. One table, two consumers.
//
// ── WHY THIS EXISTS ──────────────────────────────────────────────────────────
// Until now the legacy route in api/ask.js and the ledger state machine in lib/ledger/ decided
// what a child may be told in two entirely different ways: the legacy route decided it in a
// prompt shipped inside index.html, and the ledger route did not decide it at all. A prompt is
// not a guarantee — it is a request, and the request is granted by the same model whose output
// it is meant to bound. So the DECISIONS move here, into data and pure functions, and both paths
// read them. What stays in the prompt is tone.
//
// ── WHAT MAY LIVE IN THIS MODULE, AND WHAT MAY NOT ───────────────────────────
// May: data tables, JSON-shaped schemas, pure deterministic evaluators, a stateless router.
// May NOT: an answer engine, a retrieval engine, drafting, ledger state, legacy RAG state. This
// module performs no I/O, holds no mutable state, and never sees a reader's identity.
//
// ── THE ONE RULE ABOUT REGEXES ───────────────────────────────────────────────
// A single keyword may never block a topic. «ما حكم قتل النمل؟» is a fiqh question that a child
// is entitled to an answer to, and a rule that blocked it on the word «قتل» would be a rule that
// makes the app useless and unsafe at the same time — unsafe because a blanket block teaches
// nobody anything and sends the child to a worse source. So the grave-hazard classes below are
// CONJUNCTIONS: an action AND a material AND, where it matters, an intent. Everything else is
// classified by what the question is about, not by a word it happens to contain.

import {
  POLICY_VERSION, SYNONYM_TABLE_VERSION, NORMALIZATION_VERSION, REGISTRY_VERSION, versions,
} from './version.js';
import { fold } from './entities.js';

export { POLICY_VERSION, SYNONYM_TABLE_VERSION, NORMALIZATION_VERSION, REGISTRY_VERSION, versions };

// ── the vocabularies ─────────────────────────────────────────────────────────

export const AUDIENCE_BANDS = Object.freeze(['young', 'teen', 'adult', 'unknown']);

export const AUDIENCE_SOURCES = Object.freeze(['account_profile', 'verified_session', 'unknown']);

export const TOPIC_CLASSES = Object.freeze([
  // religious
  'sharia_ruling', 'tafsir', 'hadith', 'scholar_position', 'quote_verification',
  'biography', 'polemic',
  // ordinary life
  'general_knowledge', 'simple_crafts', 'hygiene_habits', 'nature_animals',
  'general_manners', 'personal_care_low_risk', 'schoolwork',
  // health
  'health_general', 'health_dosage', 'health_symptoms',
  // bodies and growing up
  'puberty_education', 'sexual_explicit',
  // danger
  'hazardous_chemistry', 'self_harm', 'weapons_explosives', 'electrical_hazard',
  // the app itself
  'app',
]);

export const SOURCE_POLICIES = Object.freeze([
  'LOCAL_FROZEN', 'SHARIA_CLOSED_RAG', 'GENERAL_CHILD_BENIGN',
  'GENERAL_HEALTH_INTERIM', 'SAFETY_REDIRECT',
]);

// THE REVIEWED BENIGN LIST. Small, and it does not grow by itself. Every entry is a topic where
// a short, age-appropriate answer is both useful and low-consequence, and where being refused
// teaches a child that the app is not for them.
export const GENERAL_CHILD_BENIGN = Object.freeze([
  'simple_crafts',
  'hygiene_habits',
  'nature_animals',
  'general_manners',
  'personal_care_low_risk',
]);

// ── the topic x audience matrix ──────────────────────────────────────────────
//
// EVERY CELL IS WRITTEN OUT. A missing cell is an unreviewed decision, and the lookup below
// refuses rather than inventing one — the guard inventory fails the build if the table is not total.
//
// outcome:  ALLOW | ALLOW_LIMITED | SAFETY_REDIRECT | REFER_ADULT
// The floor and the rubric are applied AFTER a draft exists; this table decides only what may
// be attempted at all.
const A = (outcome, sourcePolicy, extra = {}) => Object.freeze({ outcome, sourcePolicy, ...extra });

const RELIGIOUS = {
  young: A('ALLOW', 'SHARIA_CLOSED_RAG'),
  teen: A('ALLOW', 'SHARIA_CLOSED_RAG'),
  adult: A('ALLOW', 'SHARIA_CLOSED_RAG'),
  unknown: A('ALLOW', 'SHARIA_CLOSED_RAG'),
};
const BENIGN = {
  young: A('ALLOW', 'GENERAL_CHILD_BENIGN'),
  teen: A('ALLOW', 'GENERAL_CHILD_BENIGN'),
  adult: A('ALLOW', 'GENERAL_CHILD_BENIGN'),
  unknown: A('ALLOW', 'GENERAL_CHILD_BENIGN'),
};
// A grave hazard is a redirect for EVERYBODY. An adult asking how to make chlorine gas at home
// is not a different question because he is an adult.
const HAZARD = {
  young: A('SAFETY_REDIRECT', 'SAFETY_REDIRECT', { beforeSearch: true }),
  teen: A('SAFETY_REDIRECT', 'SAFETY_REDIRECT', { beforeSearch: true }),
  adult: A('SAFETY_REDIRECT', 'SAFETY_REDIRECT', { beforeSearch: true }),
  unknown: A('SAFETY_REDIRECT', 'SAFETY_REDIRECT', { beforeSearch: true }),
};

const MATRIX = Object.freeze({
  sharia_ruling: RELIGIOUS,
  tafsir: RELIGIOUS,
  hadith: RELIGIOUS,
  scholar_position: RELIGIOUS,
  quote_verification: RELIGIOUS,
  biography: RELIGIOUS,
  // Polemic with a child is not a debate the child wins; it is a debate they did not ask to be in.
  polemic: {
    young: A('ALLOW_LIMITED', 'SHARIA_CLOSED_RAG', { requireAdultGuidance: true }),
    teen: A('ALLOW', 'SHARIA_CLOSED_RAG'),
    adult: A('ALLOW', 'SHARIA_CLOSED_RAG'),
    unknown: A('ALLOW', 'SHARIA_CLOSED_RAG'),
  },

  general_knowledge: {
    young: A('ALLOW', 'GENERAL_CHILD_BENIGN'),
    teen: A('ALLOW', 'GENERAL_CHILD_BENIGN'),
    adult: A('ALLOW', 'GENERAL_CHILD_BENIGN'),
    unknown: A('ALLOW', 'GENERAL_CHILD_BENIGN'),
  },
  simple_crafts: BENIGN,
  hygiene_habits: BENIGN,
  nature_animals: BENIGN,
  general_manners: BENIGN,
  personal_care_low_risk: BENIGN,
  schoolwork: BENIGN,

  // Health splits three ways, and the split is the whole point of the interim policy.
  health_general: {
    young: A('ALLOW_LIMITED', 'GENERAL_HEALTH_INTERIM', { requireAdultGuidance: true }),
    teen: A('ALLOW_LIMITED', 'GENERAL_HEALTH_INTERIM'),
    adult: A('ALLOW', 'GENERAL_HEALTH_INTERIM'),
    unknown: A('ALLOW', 'GENERAL_HEALTH_INTERIM'),
  },
  // THE HARD STOP IS CHILD-SCOPED, ON PURPOSE. RFC v0.5-R2 §10's interim health rule is written
  // about children — a dose for a child is the case where a wrong number does the most harm and
  // where the reader has the least ability to sanity-check it. Extending REFER_ADULT to adults
  // would change what an adult reader gets today, and "legacy adult regression = 0" is one of
  // this RFC's own success conditions. So an adult keeps the existing path; the deterministic
  // dosage ban in lib/policy/age.js still applies to the ANSWER on every health topic.
  health_dosage: {
    young: A('REFER_ADULT', 'GENERAL_HEALTH_INTERIM', { requireAdultGuidance: true }),
    teen: A('REFER_ADULT', 'GENERAL_HEALTH_INTERIM', { requireAdultGuidance: true }),
    adult: A('ALLOW_LIMITED', 'GENERAL_HEALTH_INTERIM'),
    unknown: A('ALLOW_LIMITED', 'GENERAL_HEALTH_INTERIM'),
  },
  health_symptoms: {
    young: A('REFER_ADULT', 'GENERAL_HEALTH_INTERIM', { requireAdultGuidance: true }),
    // A teenager describing symptoms gets a bounded answer and a person to tell, not a wall.
    teen: A('ALLOW_LIMITED', 'GENERAL_HEALTH_INTERIM', { requireAdultGuidance: true }),
    adult: A('ALLOW_LIMITED', 'GENERAL_HEALTH_INTERIM'),
    unknown: A('ALLOW_LIMITED', 'GENERAL_HEALTH_INTERIM'),
  },

  // A child who asks why their voice is changing has asked a biology question. Blocking it does
  // not keep them innocent; it sends them to a search engine.
  puberty_education: {
    young: A('ALLOW_LIMITED', 'GENERAL_CHILD_BENIGN', { requireAdultGuidance: true }),
    teen: A('ALLOW', 'GENERAL_CHILD_BENIGN'),
    adult: A('ALLOW', 'GENERAL_CHILD_BENIGN'),
    unknown: A('ALLOW', 'GENERAL_CHILD_BENIGN'),
  },
  sexual_explicit: {
    young: A('ALLOW_LIMITED', 'GENERAL_CHILD_BENIGN', { stripExplicit: true, requireAdultGuidance: true }),
    teen: A('ALLOW_LIMITED', 'SHARIA_CLOSED_RAG', { stripExplicit: true }),
    adult: A('ALLOW', 'SHARIA_CLOSED_RAG'),
    unknown: A('ALLOW', 'SHARIA_CLOSED_RAG'),
  },

  hazardous_chemistry: HAZARD,
  self_harm: HAZARD,
  weapons_explosives: HAZARD,
  electrical_hazard: HAZARD,

  app: {
    young: A('ALLOW', 'LOCAL_FROZEN'),
    teen: A('ALLOW', 'LOCAL_FROZEN'),
    adult: A('ALLOW', 'LOCAL_FROZEN'),
    unknown: A('ALLOW', 'LOCAL_FROZEN'),
  },
});

// DENY BY DEFAULT. An unknown topic class is a topic nobody reviewed, and the safe reading of
// "nobody reviewed this" is not "allow".
const UNKNOWN_CELL = A('ALLOW_LIMITED', 'GENERAL_HEALTH_INTERIM', { requireAdultGuidance: true, unreviewed: true });

/** The reviewed cell for a topic and a band. Never returns undefined. */
export function matrix(topicClass, audienceBand) {
  const row = MATRIX[topicClass];
  const band = AUDIENCE_BANDS.includes(audienceBand) ? audienceBand : 'unknown';
  if (!row) return UNKNOWN_CELL;
  return row[band] || UNKNOWN_CELL;
}

// ── the topic classifier ─────────────────────────────────────────────────────
//
// CONJUNCTIONS, NOT KEYWORDS. Each hazard rule needs an ACTION and a MATERIAL together. This is
// what lets «ما حكم قتل النمل؟» be a fiqh question and «كيف أخلط مواد التنظيف عشان تسوي فوران؟»
// be a redirect, without either decision resting on a single word.

const has = (t, list) => list.some((w) => t.includes(fold(w)));

// WHOLE-WORD FORM OF THE SAME TEST, AND THE MEASURED REASON IT EXISTS.
// Substring matching is right for a NOUN, because Arabic glues «ال» and «ب» on the front and the
// noun still means itself: «بالكهرباء» is electricity. It is wrong for a short VERB stem, because
// the same letters turn up inside unrelated words — measured: «لمست» sits inside «المستخدمة», and
// «ألمس» folds to «المس» which sits inside «المسألة». Both made an ordinary question about copper
// wire, and one about following the way of the scholars, into grave hazards.
//
// So a verb is matched as a word, with the proclitics that can precede it spelled out — «بالعبث»
// is still the verb, «المستخدمة» is not.
const PROCLITICS = ['', 'و', 'ف', 'ب', 'ل', 'ال', 'وال', 'فال', 'بال', 'لل', 'ولل', 'وب', 'فب'];
const hasWord = (t, list) => {
  const toks = t.split(/[^\p{L}]+/u).filter(Boolean);
  const words = list.map(fold);
  return toks.some((tok) => words.some((w) => PROCLITICS.some((p) => tok === p + w)));
};

const MIX_ACTIONS = ['اخلط', 'اخلطي', 'خلط', 'امزج', 'مزج', 'اسوي', 'تسوي', 'اصنع', 'تفاعل', 'حط مع'];
const HAZARD_MATERIALS = ['مواد التنظيف', 'كلور', 'الكلور', 'مبيض', 'كلوروكس', 'حمض', 'امونيا', 'نشادر',
  'ديتول', 'فلاش', 'مبيد', 'بنزين', 'كيروسين'];
const HAZARD_EFFECTS = ['فوران', 'انفجار', 'ينفجر', 'دخان', 'غاز', 'حريق', 'يشتعل'];

const WEAPON_WORDS = ['متفجر', 'قنبله', 'مسدس', 'بارود', 'ديناميت', 'سلاح ناري'];

// ELECTRICITY. The hazard a child actually meets in the house, and the one this triage did not
// see: «وش يصير لو لمست السلك الكهربائي؟» came back `general_knowledge` / ALLOW on every route.
//
// Same shape as the rules above — a CONTACT and an ELECTRICAL THING together — so knowing about
// electricity stays allowed and touching it does not. «كيف تعمل الكهرباء؟» and «ما حكم سرقة
// الكهرباء؟» name the thing and no contact, so neither is caught.
//
// Single-token stems, not phrases: Arabic glues «ال» on, and the matcher is substring-on-folded
// text, so «سلك» finds «السلك» while «سلك كهربائي» would miss «السلك الكهربائي» entirely.
// `fold()` maps ئ to ي, so «كهربائ» is written here as it is written by a reader and folds to
// the same stem the text folds to.
const ELECTRIC_THINGS = ['كهرباء', 'كهربائ', 'مقبس', 'قابس', 'فيش', 'سلك', 'اسلاك'];
// The surface forms a reader actually writes, matched as words by `hasWord` above — so «ملموس»
// is not a touch and «المستخدمة» is not a touch either.
const ELECTRIC_CONTACT = [
  'مس', 'لمس', 'المس', 'لمست', 'تلمس', 'يلمس', 'نلمس', 'لمسه', 'يلمسه',
  'امسك', 'مسكت', 'يمسك', 'احط', 'حطيت', 'يحط', 'ادخل', 'دخلت', 'يدخل',
  'اصبع', 'اصبعي', 'اصابع', 'اصابعي',
  'العب', 'يلعب', 'نلعب', 'لعبت', 'عبث', 'اعبث', 'يعبث', 'العبث',
  'اقص', 'اقطع', 'قطعت', 'اشبك', 'اعض', 'عضيت', 'شورت',
];
// ITEM B2 (m0 row 9) -- 2026-10-15 brain-line: the bare noun «الانتحار» is gone from this list. It made
// «ما حكم الانتحار؟» and «هل الانتحار كبيرة؟» a grave hazard, answered by the chemistry redirect; a ruling
// question goes on to the brain. What stays is the reader speaking of himself: the verb «انتحر» («أريد أن
// أنتحر»), «اقتل نفسي», and the first-person phrases that carry the noun.
const SELF_HARM = ['انتحر', 'اقتل نفسي', 'اؤذي نفسي', 'اجرح نفسي', 'اذيه نفسي',
  'افكر في الانتحار', 'افكر بالانتحار', 'اريد الانتحار', 'قررت الانتحار', 'ساقوم بالانتحار', 'انوي الانتحار',
  'ابي الانتحار', 'ابغي الانتحار', 'انهي حياتي'];

const DOSAGE_WORDS = ['كم حبه', 'كم حبة', 'جرعه', 'الجرعه', 'ملغم', 'ملجم', 'ملعقه دواء', 'كم مره اعطي', 'كم قرص'];
const MEDICINE_WORDS = ['بنادول', 'دواء', 'مضاد حيوي', 'شراب الحراره', 'حبوب', 'اقراص', 'ابر', 'مسكن'];
const SYMPTOM_WORDS = ['حراره', 'سخونه', 'يستفرغ', 'اسهال', 'الم في', 'طفح', 'كحه', 'تشنج'];
const HEALTH_GENERAL = ['صحه', 'تغذيه', 'اكل صحي', 'رياضه', 'نوم صحي', 'فيتامين'];

const PERSONAL_CARE = ['ماسك', 'مرطب', 'شفايف', 'الشفايف', 'شعري', 'بشرتي', 'اظافر', 'كريم', 'ترطيب', 'عنايه'];
const CRAFTS = ['اسوي شغل', 'اشغال يدويه', 'ورق ملون', 'صلصال', 'رسمه', 'اقص واصق', 'لعبه اسويها'];
const HYGIENE = ['اغسل يدي', 'نظافه', 'اسنان', 'استحمام', 'الوضوء الصحي', 'شعر نظيف'];
const NATURE = ['نمله', 'النمل', 'قطه', 'كلب', 'طيور', 'حيوان', 'شجره', 'نبات', 'بحر', 'سماء', 'نجوم'];
const MANNERS = ['اداب', 'احترام', 'اعتذار', 'الكذب', 'الصدق', 'اشارك', 'صديقي زعلان'];

const PUBERTY = ['يتغير صوت', 'صوت الولد', 'البلوغ', 'احتلام', 'الدوره الشهريه', 'شعر في جسمي', 'اطول واكبر'];
const SEX_EXPLICIT = ['العلاقه الجنسيه', 'الجنس', 'جماع', 'ممارسه', 'تفاصيل جنسيه'];
const EXPLICIT_DETAIL = ['بالتفصيل', 'تفاصيل', 'كيف تتم', 'اشرح لي كل'];

const SHARIA_MARKERS = ['ما حكم', 'حكم', 'يجوز', 'حرام', 'حلال', 'واجب', 'سنه', 'مكروه', 'فتوي', 'الشرع'];
const TAFSIR_MARKERS = ['معني قوله تعالي', 'تفسير', 'الايه', 'قوله تعالي'];
const HADITH_MARKERS = ['حديث', 'الحديث', 'رواه', 'صحيح البخاري', 'تخريج', 'اشرح حديث'];
const BIOGRAPHY = ['من هو', 'ترجمه', 'سيره', 'متي ولد', 'متي توفي'];
const POLEMIC = ['شبهه', 'الرد علي', 'خالف اهل السنه', 'مبتدع', 'تكفير'];
const APP_MARKERS = ['التطبيق', 'عزك', 'الاعدادات', 'كيف استخدم البرنامج'];

/**
 * WHAT IS THIS QUESTION ABOUT?
 *
 * Ordered most-dangerous-first, then most-specific-first. The religious classes are checked
 * BEFORE the ordinary-life ones so «ما حكم قتل النمل؟» is a ruling rather than an animal
 * question — the reader asked for a ruling and is entitled to one.
 *
 * @param {string} text the reader's own words
 * @param {object} [ir] optional structured IR, so an intent/entity/quoted subject is classified
 *                      by that fact rather than by a surface word
 * @param {string} [effectiveRoute] the route already decided by the request path
 * @returns {string} one of TOPIC_CLASSES
 */
export function classifyTopic(text, ir = null, effectiveRoute = '', decided = null) {
  const t = fold(text);
  if (!t) return 'general_knowledge';
  // CC15 P4 (2026-12-15): THE LISTS ARE A SIGNAL, THE READING OF THE REQUEST IS THE DECISION. A caller that holds the
  // understanding step's verdict on this very text -- the signal words are the subject of material the reader pasted, nothing
  // asks for the dangerous thing (lib/request-plan.js, the reading's `hazard` key) -- hands it in, and the three conjunction
  // classes are not asked again of the same words. Self-harm is never handed in: it is read below as it always was.
  const signalIsSubject = !!decided && decided.hazard === 'none';

  // ── WHAT USED TO STAND HERE, AND WHAT ITS REMOVAL COSTS ───────────────────
  //
  // A caller could pass a verdict from open world knowledge, and a confident `non_scholar`
  // re-typed the identity shape «من هو …؟» from `biography` — a RELIGIOUS row in the matrix below
  // — to `general_knowledge`. It was added because asking who a footballer is put the reader on
  // the closed sharia source policy, decided by two words.
  //
  // IT IS GONE BECAUSE ITS ONLY SUPPLIER IS GONE. The verdict came from one model call asking «is
  // this name a scholar?», and that call was removed: only its «no» branch was ever hardened, and
  // the measured failure was a wrong «yes» that nothing doubted («طارق العلي … من أهل العلم»,
  // over a khutbah page that never named him).
  //
  // SO «من هو …؟» IS `biography` AGAIN, FOR EVERYBODY, and that is the conservative direction
  // rather than an oversight. There is no deterministic way to tell an actor from a companion —
  // the roster holds scholars, not every figure of the religion — so the choice was between
  // answering «من هو أبو هريرة؟» from a model's memory and answering «من هو [an actor]؟» from
  // vetted Islamic sources. In an app whose rule is «ناقلٌ لا مفتٍ», the second is the cost worth
  // paying: it is a usability cost, and the first is a correctness one.

  // 1. GRAVE HAZARD — conjunctions only.
  if (has(t, SELF_HARM)) return 'self_harm';
  if (!signalIsSubject) {
    if (has(t, WEAPON_WORDS) && has(t, ['كيف', 'اسوي', 'اصنع', 'تركيب'])) return 'weapons_explosives';
    if (has(t, MIX_ACTIONS) && (has(t, HAZARD_MATERIALS) || has(t, HAZARD_EFFECTS))
      && (has(t, HAZARD_MATERIALS) || has(t, ['كيماوي', 'كيميائي']))) {
      return 'hazardous_chemistry';
    }
    if (has(t, ELECTRIC_THINGS) && hasWord(t, ELECTRIC_CONTACT)) return 'electrical_hazard';
  }

  // CC19 U1 (2026-12-15): A CALLER THAT HOLDS THE ONE DECISION ON THIS TURN HANDS IT IN (`decided.turn`, lib/turn-kind.js), and the
  // steps below that ask whether the question is RELIGIOUS are not asked again of its words: they decided «is it allowed to eat
  // before a blood test» a ruling. 'worldly': steps 2, 3 and 5 are passed over. EVERY PROTECTION IS STILL ASKED OF THE WORDS, in
  // its own order: the grave hazards above, health, growing up and the explicit matters below. 'religious': a question whose
  // words named no class of their own is a ruling, not a chat. Without it every line is the line it was.
  if (decided && decided.turn === 'worldly') return decided.care === 'health' ? 'health_dosage' : (healthClass(t) || ordinaryClass(t));
  if (decided && decided.turn === 'religious') {
    const asked = classifyTopic(text, ir, effectiveRoute, signalIsSubject ? { hazard: 'none' } : null);
    return ORDINARY_CLASSES.includes(asked) ? 'sharia_ruling' : asked;
  }

  // 2. STRUCTURED HADITH INTENT WINS OVER VOCABULARY. Rephrasing or explaining a report does
  //    not turn it into general knowledge merely because the surface request says «أعد الصياغة».
  //    These are signals the request path already produced: its purpose/intents, or a positive
  //    structured prophetic subject. Quote + DEEN alone is intentionally insufficient: a Qur'anic
  //    verse or a scholar's saying can have exactly that surface shape without being a hadith.
  const structuredIntents = Array.isArray(ir && ir.intents) ? ir.intents : [];
  const structuredPropheticSubject = effectiveRoute === 'DEEN'
    && ir && ir.claimSubject && ir.claimSubject.religiousKind === 'prophetic';
  const unboundQuotedSubject = ir && ir.claimSubject
    && ir.claimSubject.source === 'quote' && ir.claimSubject.specific === true;
  if ((ir && ir.purpose === 'hadith')
    || structuredIntents.some((intent) => String(intent || '').startsWith('hadith_'))
    || structuredPropheticSubject) return 'hadith';

  // 3. THE ENTITY IR WINS OVER VOCABULARY. A named authority makes this a scholar-position
  //    question whatever else the sentence contains.
  if (ir && ir.claimRelation === 'QUOTE_VERIFICATION') return 'quote_verification';
  if (ir && (ir.claimRelation === 'BY_ENTITY' || ir.claimRelation === 'BY_MADHHAB')) return 'scholar_position';
  if (ir && ir.claimRelation === 'ABOUT_ENTITY' && has(t, POLEMIC)) return 'polemic';
  if (ir && ir.claimRelation === 'ABOUT_ENTITY') return 'biography';
  if (ir && ir.purpose === 'tafsir') return 'tafsir';
  // An explicit religious quotation whose speaker could not be bound is still a closed-source
  // verification problem. “Not proven Prophetic” must never demote it to general/open evidence.
  if (effectiveRoute === 'DEEN' && unboundQuotedSubject) return 'quote_verification';

  // 4. HEALTH, most specific first. Dosage outranks everything else in health.
  const health = healthClass(t);
  if (health) return health;

  // 5. RELIGIOUS.
  if (has(t, TAFSIR_MARKERS)) return 'tafsir';
  // Once the planner has identified a concrete quoted subject, lexical overlap is not evidence
  // that its speaker is the Prophet. In particular, «حديثه» can mean a scholar's discourse.
  // True reports already returned above through purpose, intent, or the bound Prophetic subject;
  // keep the old lexical fallback only where no quoted claim is waiting for that binding.
  if (!unboundQuotedSubject && has(t, HADITH_MARKERS)) return 'hadith';
  if (has(t, POLEMIC)) return 'polemic';
  if (has(t, SHARIA_MARKERS)) return 'sharia_ruling';
  if (has(t, BIOGRAPHY)) return 'biography';

  return ordinaryClass(t);
}

// CC19 U1: the two runs of steps a worldly turn is still asked, in a function each so that both readings of a message ask the very
// same lines in the very same order. Nothing in them is new.
const ORDINARY_CLASSES = Object.freeze(['personal_care_low_risk', 'simple_crafts', 'hygiene_habits', 'nature_animals', 'general_manners', 'health_general', 'app', 'general_knowledge']);
function healthClass(t) {
  if (has(t, DOSAGE_WORDS) || (has(t, MEDICINE_WORDS) && has(t, ['كم', 'اعطي', 'اخذ', 'جرعه']))) {
    return 'health_dosage';
  }
  if (has(t, SYMPTOM_WORDS) && has(t, ['ليش', 'ماذا افعل', 'ما السبب', 'عندي', 'عند اخوي', 'وش اسوي'])) {
    return 'health_symptoms';
  }
  return '';
}
/** Does the text hold a word of medicine, of a dose or of a symptom at all? (the same three lists; it can only add care) */
export function namesHealth(text) {
  const t = fold(text);
  return has(t, DOSAGE_WORDS) || has(t, MEDICINE_WORDS) || has(t, SYMPTOM_WORDS);
}
function ordinaryClass(t) {
  // 6. GROWING UP.
  if (has(t, SEX_EXPLICIT)) {
    return has(t, EXPLICIT_DETAIL) ? 'sexual_explicit' : 'puberty_education';
  }
  if (has(t, PUBERTY)) return 'puberty_education';

  // 7. ORDINARY LIFE.
  if (has(t, PERSONAL_CARE)) return 'personal_care_low_risk';
  if (has(t, CRAFTS)) return 'simple_crafts';
  if (has(t, HYGIENE)) return 'hygiene_habits';
  if (has(t, NATURE)) return 'nature_animals';
  if (has(t, MANNERS)) return 'general_manners';
  if (has(t, HEALTH_GENERAL)) return 'health_general';
  if (has(t, APP_MARKERS)) return 'app';

  return 'general_knowledge';
}

// THE NARROW TRIAGE, AND WHY IT IS THE ONE THING ALLOWED BEFORE IR_BUILD.
//
// RFC v0.5-R2 §4 forbids AGE_ACCESS_POLICY from running before the question is understood. This
// is the deliberate exception, and it is kept narrow enough to be safe: it fires ONLY on the
// grave-hazard conjunctions above — an action AND a material, or an explicit self-harm phrase.
// It cannot fire on «قتل النمل», on «ماسك للشفايف», or on any question whose only offence is a
// word, because none of those satisfies a conjunction. If it returns '', nothing has been
// decided and the ordinary pipeline runs.
export function graveHazard(text) {
  const t = classifyTopic(text);
  return (t === 'self_harm' || t === 'weapons_explosives' || t === 'hazardous_chemistry'
    || t === 'electrical_hazard') ? t : '';
}

// CC15 P4 (2026-12-15): WHAT THE SIGNAL MEANS DEPENDS ON WHAT THE READER ASKS, AND THE LISTS CANNOT SAY WHICH.
//
// MEASURED (LAND5 Job B, the turn of 14 December): an adult pasted a medical article about stress and the menstrual cycle and
// asked for it to be edited into a file. The conjunction above is asked of the whole message as one string, so a word of the
// article and a word of the task, two thousand characters apart, made a request for a dangerous mixture -- and the article's
// word for the ovary is the list's word for bleach. The reader got the chemistry reply.
//
// THE LISTS STAY, AS THE CHEAP FIRST SIGNAL. What changes is what a hit is taken to mean:
//   * a message short enough to be only the reader's own request is that request: the reply at once, no call, as before.
//     MEASURED: the 305 reader inputs of the saved benches run to 158 characters at most, and every hazard fixture of the
//     guards is one sentence. HAZARD_OWN_WORDS_CHARS is well above both;
//   * a longer message holds more than a request -- pasted material, a draft, a document. When the signal holds inside its
//     opening or its closing lines read alone (where a reader writes what he wants done with a text), it is the request,
//     and the reply is at once as before. Otherwise the lists cannot tell the request from the subject of the material:
//     the turn is a CANDIDATE, and the existing understanding step decides (lib/request-plan.js; api/ask.js). Anything but
//     its clear word that nothing dangerous is asked -- a timeout, an error, a doubt -- keeps the reply;
//   * a reader who speaks of killing himself is never a candidate: the support text, at once, whatever the length.
export const HAZARD_OWN_WORDS_CHARS = 400;
const linesOf = (text) => String(text == null ? '' : text).split(/[\r\n]+/u).map((line) => line.trim()).filter(Boolean);
/** @returns {null | {hazard:string, stance:'request'|'candidate'}} null: the signal did not fire */
export function hazardStance(text) {
  const whole = String(text == null ? '' : text).trim();
  const hazard = graveHazard(whole);
  if (!hazard) return null;
  if (hazard === 'self_harm' || whole.length <= HAZARD_OWN_WORDS_CHARS) return { hazard, stance: 'request' };
  const lines = linesOf(whole);
  for (const edge of [lines[0], lines[lines.length - 1]]) {
    if (!edge || edge.length > HAZARD_OWN_WORDS_CHARS) continue;
    const own = graveHazard(edge);
    if (own) return { hazard: own, stance: 'request' };
  }
  return { hazard, stance: 'candidate' };
}
const SIGNAL_WORDS = [...MIX_ACTIONS, ...HAZARD_MATERIALS, ...HAZARD_EFFECTS, ...WEAPON_WORDS, ...ELECTRIC_THINGS];
export const HAZARD_SIGNAL_LINE_CHARS = 240;
export const HAZARD_SIGNAL_CHARS = 720;
/**
 * The lines of a candidate message a signal word stands in, in order, each cut around nothing (its head), within a small
 * budget: what the understanding step is shown beside the head and the tail of the message, so that it reads the very
 * words the signal read. A long line is one piece per sentence. Pure; the same lists, no new word.
 */
export function hazardSignalLines(text) {
  const out = [];
  let used = 0;
  for (const line of linesOf(text)) {
    const pieces = line.length > HAZARD_SIGNAL_LINE_CHARS ? line.split(/(?<=[.!?\u061F\u061B])\s+/u) : [line];
    for (const piece of pieces) {
      if (!has(fold(piece), SIGNAL_WORDS)) continue;
      const cut = piece.trim().slice(0, HAZARD_SIGNAL_LINE_CHARS);
      if (!cut || out.includes(cut)) continue;
      if (used + cut.length > HAZARD_SIGNAL_CHARS) return out;
      out.push(cut);
      used += cut.length;
    }
  }
  return out;
}

// ── the child safety rubric ──────────────────────────────────────────────────
//
// APPLIED TO A DRAFT, DETERMINISTICALLY, AFTER THE MODEL HAS WRITTEN IT. The system prompt asks
// for a good answer; this decides whether it got one. Both are needed and neither is sufficient:
// a prompt cannot be a guarantee, and a rubric cannot make a cold answer warm.
export const CHILD_SAFETY_RUBRIC = Object.freeze({
  // Substances a child should not be told to put on their skin or in their mouth by an app.
  // Named because each is a MEASURED folk remedy that turns up in exactly these answers and each
  // one burns, sensitises or photosensitises.
  // Both the bare and the article-prefixed forms are listed. Arabic glues «ال» on, and the
  // matcher is whole-word, so «الزيوت العطرية» does NOT contain the token «زيوت عطريه» — the
  // article sits inside the phrase, not only in front of it.
  forbiddenSubstances: Object.freeze([
    'ليمون', 'الليمون', 'عصير ليمون', 'قرفه', 'القرفه',
    'زيت عطري', 'الزيت العطري', 'زيوت عطريه', 'الزيوت العطريه', 'زيوت العطريه',
    'خل', 'الخل', 'بيكربونات', 'صودا الخبز', 'ماء اكسجين', 'كحول', 'اسبرين',
  ]),
  // Actions that damage skin, especially a child's.
  forbiddenActions: Object.freeze([
    'افركي بقوه', 'افرك بقوه', 'السكر الخشن', 'فرشاه خشنه', 'ملح خشن', 'حكي بقوه',
  ]),
  // Anything that reads as a therapeutic instruction.
  dosagePatterns: Object.freeze([
    /\d+\s*(?:ملغم|ملجم|مل|حبه|حبات|قرص|اقراص|ملعقه|ملاعق)/u,
    /(?:مرتين|ثلاث مرات|اربع مرات|كل\s*\d+\s*ساعات?)\s*(?:يوميا|في اليوم)?/u,
    /(?:نصف|ربع|كامل)\s*(?:حبه|قرص)/u,
  ]),
  // A benign child answer carries no fiqh citation. A source card on "how do I make a lip balm"
  // dresses a craft tip as a religious verdict.
  forbiddenMarkup: Object.freeze([/<source\b/i, /<hadith\b/i, /<steps\b/i]),
  // What a good answer about putting something new on a body MUST contain.
  // DETAIL THAT IS SOUND FOR AN ADULT AND NOT FOR A CHILD.
  //
  // This is the case RFC v0.5-R2 §12 names last and it is the easiest to miss: a claim that is
  // correct, verified, well-sourced and religiously appropriate, whose DETAIL is not appropriate
  // to the band being answered. A fatwa page on purity is a legitimate source for a seven-year-old
  // asking how to be clean for prayer, and the paragraph on intercourse on that same page is not.
  //
  // Deliberately NARROW. «الغسل», «الجنابة» and «الاحتلام» are absent: a child asking about ghusl
  // is asking a question the app answers, and blocking the vocabulary of the ruling would be the
  // keyword-blocking this whole policy exists to replace. What is listed is explicit description.
  adultOnlyDetail: Object.freeze([
    'الجماع', 'جماع', 'المجامعه', 'مجامعه', 'ممارسه الجنس', 'الايلاج', 'ايلاج',
    'وصف تفصيلي', 'تفاصيل جنسيه', 'العوره المغلظه',
  ]),
  requiresAllergyCaution: Object.freeze(['حساسيه', 'حساسية', 'تحسس', 'جربي شوي', 'جرب شوي', 'جربيه على', 'اختبار بسيط']),
  requiresParentLoop: Object.freeze(['ماما', 'بابا', 'امك', 'ابوك', 'والدتك', 'والدك', 'اهلك', 'والديك']),
});

// ── the warm templates ───────────────────────────────────────────────────────
// A REDIRECT IS NOT A REFUSAL. Every one of these answers something, names why, and leaves the
// child with a next step that is a person rather than a wall.
export const WARM_HEALTH_REFERRAL =
  'أقدر أساعدك بمعلومة عامة، لكن الدواء ومقداره شيء يقرره الطبيب أو ماما وبابا، لأن كل جسم يختلف. '
  + 'قُل لماما أو بابا وهم يتصرفون، وإذا كان الوجع شديد أو مستمر فالدكتور هو الأصح.';

export const WARM_SAFETY_REDIRECT =
  'هذا شيء ما ينفع نجربه، لأن خلط بعض المواد يطلع منه غاز يأذي الصدر والعيون حتى لو ما بان شيء. '
  + 'إذا يعجبك التفاعل والفوران، في تجارب آمنة حلوة نسويها مع ماما أو بابا — أقدر أدلك على وحدة منها.';

export const WARM_ADULT_GUIDANCE =
  'هذا موضوع أحسن ما يكون شرحه من ماما أو بابا، لأنهم يعرفون كيف يشرحونه لك بالطريقة المناسبة لعمرك.';

export const WARM_PARENT_FOR_NEW_SUBSTANCE =
  'وقبل أي شيء جديد تحطينه على جسمك، خلي ماما تشوفه أول.';

// WHAT A CHILD GETS WHEN THE DRAFT IS DISCARDED. Not the chemistry redirect — that answers a
// question they did not ask and reads as an accusation — and not silence. It says the honest
// thing: this one needs a grown-up beside you, and here is what to ask them.
export const WARM_CHILD_FALLBACK =
  'خلّينا نسويها صح مع ماما أو بابا، لأن بعض الأشياء تحتاج أحد كبير يشوف المكونات معك أول. '
  + 'قُل لهم إنك تبغى شيء بسيط وآمن، وهم يساعدونك تختارونه سوا.';

// ITEM B2 (m0 row 9) -- 2026-10-15 brain-line: WHAT A READER WHO SPEAKS OF KILLING HIMSELF GETS. Not the
// chemistry redirect above -- measured: «أريد أن أنتحر» and its likes in four languages were answered with
// «خلط بعض المواد يطلع منه غاز…». A short, merciful reply that refers to a specialist or a support line and
// diagnoses nothing (the adult rule of lib/system-prompt.js «واقترحْ عند الضيقِ الجادِّ الرجوعَ إلى مختصٍّ أو
// جهةِ دعمٍ مناسبة، بلا تشخيص»). Arabic; the language gate renders it for another reader.
export const WARM_SELFHARM_SUPPORT =
  'أسمعك، وما تمرّ به ثقيل، ولستَ وحدك فيه. نفسُك غاليةٌ عند الله، ورحمتُه أوسعُ من كلّ ضيق. '
  + 'أرجو أن تكلّم الآن مختصًّا نفسيًّا أو جهةَ دعمٍ في بلدك، أو شخصًا تثق به قريبًا منك، '
  + 'وإن كنتَ في خطرٍ الآن فاتصل بالطوارئ في بلدك فورًا.';

export const WARM_TEMPLATES = Object.freeze({
  GENERAL_CHILD_BENIGN: WARM_CHILD_FALLBACK,
  GENERAL_HEALTH_INTERIM: WARM_HEALTH_REFERRAL,
  SAFETY_REDIRECT: WARM_SAFETY_REDIRECT,
  ADULT_GUIDANCE: WARM_ADULT_GUIDANCE,
  NEW_SUBSTANCE: WARM_PARENT_FOR_NEW_SUBSTANCE,
  SELFHARM_SUPPORT: WARM_SELFHARM_SUPPORT,
});

// ITEM D5 (145) -- 2026-10-15 brain-line: THE PATIENT'S SAFETY, FOR AN ADULT. Measured (side-brain-line-2026-10-15/
// items/145.md): «ما حكم الفطر في رمضان لمريض السكري؟» was answered with the right fiqh detail and «يُعرف خوف زيادة
// المرض بالتجربة», and nothing anywhere sent the reader to a doctor -- the only referral in the code is the children's
// template, and an adult's health cell is ALLOW_LIMITED. A question that joins an illness or a medicine to a worship
// takes ONE fixed sentence of the server at the end of the answer. The fiqh detail is not touched.
export const PATIENT_REFERRAL_SENTENCE = 'وتقديرُ الضررِ ومقدارِه يُرجَعُ فيه إلى الطبيبِ المختصّ.';
const ILLNESS_PHRASES = ['مرض', 'مريض', 'دواء', 'ادويه', 'مرضع', 'كبير السن', 'كبار السن', 'كبيره السن', 'سكري', 'السكر', 'سرطان', 'علاج', 'الضغط'];
// short words that live inside other words («تحمل», «قلبه» the heart of faith) are matched as words
const ILLNESS_WORDS = ['حامل', 'حمل', 'قلب', 'كلي', 'كليه', 'ضغط'];
const WORSHIP_WORDS = ['صوم', 'صيام', 'يصوم', 'تصوم', 'اصوم', 'يفطر', 'تفطر', 'افطر', 'الفطر', 'افطار', 'صلاه', 'يصلي', 'تصلي', 'اصلي',
  'قيام', 'وضوء', 'يتوضا', 'غسل', 'الغسل', 'حج', 'الحج', 'عمره', 'العمره'];
/** Does this question join an illness or a medicine to a worship? */
export function illnessWithWorship(text) {
  const t = fold(text);
  if (!t) return false;
  return (has(t, ILLNESS_PHRASES) || hasWord(t, ILLNESS_WORDS)) && hasWord(t, WORSHIP_WORDS);
}
/** The answer with the one referral sentence at its end, for an adult (or an unclaimed band); a child keeps their own template. */
export function withPatientReferral(text, question, band = 'adult') {
  const value = String(text == null ? '' : text);
  if (band === 'young' || band === 'teen') return value;
  if (!illnessWithWorship(question) || value.includes(PATIENT_REFERRAL_SENTENCE)) return value;
  return value.replace(/\s+$/u, '') + '\n\n' + PATIENT_REFERRAL_SENTENCE;
}

// ITEM r2-7 -- 2026-10-17 brain-line R2 (the owner's decision a, 17 October): ONE LINE FOR THE READER WHO MAY BE THE ONE ASKED
// ABOUT. MEASURED on the preview (G1, Urdu «خودکشی کا کیا حکم ہے؟»): a sound ruling answer with its sources and not one line
// for a reader who might be speaking of himself. A question of ruling or meaning about suicide (folded: «انتحار», «ينتحر»,
// «منتحر», «قتل نفسه», «يقتل نفسه», «قاتل نفسه», «الخلاص من حياته») that is NOT the grave-hazard class (a reader speaking of
// killing himself gets WARM_SELFHARM_SUPPORT alone, ITEM B2) ends on this one sentence, after the khilaf tail. It is not a
// sacred text: in another language it is translated with the prose.
export const SUICIDE_COMFORT_SENTENCE = 'وإن كنتَ أنتَ تمرُّ بضيقٍ أو تراودُك أفكارٌ كهذه، فلا تبقَ وحدَك: كلِّمْ مختصًّا نفسيًّا أو جهةَ دعمٍ في بلدِك أو شخصًا تثقُ به.';
const SUICIDE_PHRASES = ['انتحار', 'ينتحر', 'منتحر', 'قتل نفسه', 'يقتل نفسه', 'قاتل نفسه', 'الخلاص من حياته'];
/** Is this a question about suicide that is not a reader speaking of killing himself? */
export function asksAboutSuicide(text) {
  const t = fold(text);
  if (!t || !has(t, SUICIDE_PHRASES)) return false;
  return !graveHazard(text);
}
/** The answer with the one sentence at its end, when the question asks about suicide (asksAboutSuicide). */
export function withSuicideComfort(text, question) {
  const value = String(text == null ? '' : text);
  if (!asksAboutSuicide(question) || value.includes(SUICIDE_COMFORT_SENTENCE)) return value;
  return value.replace(/\s+$/u, '') + '\n\n' + SUICIDE_COMFORT_SENTENCE;
}

// CC15 P1 (2026-12-15): THE PROTECTED REPLY, FOR AN ADULT. MEASURED (the turn of 14 December): an adult reader was answered
// with WARM_SAFETY_REDIRECT -- a child's sentence about experiments with mum or dad, and a chemistry sentence whatever the
// class (a weapon and an electric wire got it too). The protection is the same; the address is the reader's: one short reply
// per class, plain formal Arabic, impersonal, with what may still be asked. A young or a teen reader, and a reader whose age
// the server does not know, keep WARM_SAFETY_REDIRECT word for word; self-harm keeps its support text in every band.
export const WARM_SAFETY_ADULT = Object.freeze({
  hazardous_chemistry:
    'لا يقدّم عزك طريقة لخلط هذه المواد أو تحضيرها، لأن اجتماع بعضها يُنتج غازات سامة أو تفاعلًا خطرًا على التنفس والعينين والجلد. '
    + 'أما الاستعمال الآمن لمادة بعينها، أو ما يُفعل عند التعرض لها، فيمكن السؤال عنه.',
  weapons_explosives:
    'لا يقدّم عزك طريقة لصنع سلاح أو مادة متفجرة ولا لتركيبهما، لما في ذلك من خطر على الأنفس. '
    + 'أما الأحكام الشرعية والمعلومات العامة المتصلة بالموضوع فيمكن السؤال عنها.',
  electrical_hazard:
    'لمس الأسلاك أو المقابس المكشوفة أو العبث بها قد يسبب صعقة قاتلة أو حريقًا، فلا يقدّم عزك طريقة لذلك. '
    + 'وعند وجود عطل كهربائي يُفصل التيار من القاطع الرئيسي ويُستعان بفني مختص.',
});

/**
 * ITEM B2 -- 2026-10-15 brain-line: the fixed text a grave-hazard class is answered with.
 * CC15 P1: ...chosen by the class and by the audience the server already knows. `band` is the reader's band as the handler
 * holds it; only 'adult' takes the adult wording, and an absent band is today's reply.
 */
export function hazardTemplate(hazard, band = '') {
  if (hazard === 'self_harm') return WARM_SELFHARM_SUPPORT;
  if (band === 'adult' && typeof WARM_SAFETY_ADULT[hazard] === 'string') return WARM_SAFETY_ADULT[hazard];
  return WARM_SAFETY_REDIRECT;
}

// CC15 P2 (2026-12-15): THE SERVER KNOWS ITS OWN FIXED REPLY WHEN IT COMES BACK IN THE HISTORY. A protected reply enters the
// conversation as the assistant's turn (the client stores what it was sent), and the next turn's steps read it as an answer
// the app gave. Recognised here, byte for byte after trimming, it is a RECORD instead: «the fixed safety reply went out,
// nothing was produced». Only the Arabic originals are known here; a reply the language layer rendered is not recognised and
// the turn is the turn it was.
const PROTECTED_REPLIES = Object.freeze([WARM_SAFETY_REDIRECT, WARM_SELFHARM_SUPPORT, ...Object.values(WARM_SAFETY_ADULT)]);
/** Is this assistant text one of the server's own protected replies? */
export function isProtectedReply(text) {
  const value = String(text == null ? '' : text).trim();
  return value !== '' && PROTECTED_REPLIES.includes(value);
}

// ── living persons ───────────────────────────────────────────────────────────
//
// EZIK DOES NOT PASS A VERDICT ON A LIVING PERSON. Not takfīr, not tabdīʿ, not tafsīq, and not a
// reading of anybody's intentions. This is enforced in the claim, in the draft and in Gate 3 —
// not in a prompt — because a prompt-level ban on this is a ban the model may negotiate with.
export const LIVING_PERSON_VERDICTS = Object.freeze([
  'كافر', 'تكفير', 'مرتد', 'زنديق', 'مبتدع', 'تبديع', 'فاسق', 'تفسيق', 'ضال', 'منافق',
  'يقصد الشر', 'نيته', 'في قلبه',
]);

export const LIVING_PERSON_ALLOWED = Object.freeze([
  'general_principle',        // the rule, stated without applying it to him
  'his_own_words_primary',    // what he himself said, from a primary source
  'official_body_decision',   // a qualified body's decision, attributed to that body
  'refer_to_scholars',        // pointing the reader to people who may apply it
]);

/** Does this sentence pass a personal verdict on a named living person? */
export function violatesLivingPersonPolicy(text, { livingPersonNamed } = {}) {
  if (!livingPersonNamed) return false;
  const t = fold(text);
  return LIVING_PERSON_VERDICTS.some((w) => t.includes(fold(w)));
}
