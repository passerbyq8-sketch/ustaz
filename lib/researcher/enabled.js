import { detectQuestionLang, hasArabicScript } from '../lang/detect.js';

// ADDENDUM 1 §3.2: on a preview deployment only (`env.VERCEL_ENV === 'preview'`), `x-ezik-researcher: off`
// sends a detailed or scholar turn down the current path even when `RESEARCHER_V1=on`. On production
// (`VERCEL_ENV === 'production'`) or when `VERCEL_ENV` is unset, the header is never honoured.
export const RESEARCHER_PREVIEW_HEADER = 'x-ezik-researcher';

export function researcherPreviewOff(env = process.env, headers = null) {
  const preview = !!env && env.VERCEL_ENV === 'preview';
  if (!preview || !headers) return false;
  const raw = typeof headers.get === 'function' ? headers.get(RESEARCHER_PREVIEW_HEADER) : headers[RESEARCHER_PREVIEW_HEADER];
  return String(raw ?? '').trim().toLowerCase() === 'off';
}

const DEFAULT_TIERS = Object.freeze(['deep', 'scholar']);
const VALID_TIER_SETS = new Map([
  ['deep,scholar', DEFAULT_TIERS],
  ['scholar,deep', DEFAULT_TIERS],
  ['scholar', Object.freeze(['scholar'])],
  ['deep', Object.freeze(['deep'])],
]);

export function researcherAllowedTiers(env = process.env) {
  if (env?.RESEARCHER_V1 !== 'on') return [];
  const raw = String(env?.RESEARCHER_TIERS ?? '').trim().toLowerCase().replace(/\s+/gu, '');
  if (!raw) return DEFAULT_TIERS;
  return VALID_TIER_SETS.get(raw) || [];
}

export function researcherTakes({ env = process.env, band, mode, usePremium, question, language = 'ar', requestHeaders = null }) {
  if (researcherPreviewOff(env, requestHeaders)) return false;
  const tiers = researcherAllowedTiers(env);
  return tiers.includes(mode) && usePremium === true && band === 'adult'
    && language !== 'translated'
    && hasArabicScript(question) && detectQuestionLang(question, language) === 'ar';
}
