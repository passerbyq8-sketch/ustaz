import { detectQuestionLang, hasArabicScript } from '../lang/detect.js';

export function researcherTakes({ env = process.env, band, mode, usePremium, question, language = 'ar' }) {
  return env.RESEARCHER_V1 === 'on' && usePremium === true && band === 'adult'
    && (mode === 'deep' || mode === 'scholar') && language !== 'translated'
    && hasArabicScript(question) && detectQuestionLang(question, language) === 'ar';
}
