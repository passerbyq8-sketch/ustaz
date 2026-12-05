// The accepted reading sets the limit. Catalogue and publisher identities decide which sources can answer it.
import { normalizeArabic } from './route-classify.js';
import { madhhabsAsked } from './completion-ledger.js';
import { comparativeBook, schoolOfRow } from './madhhab-books.js';
import { fatwaCollectionOf, resolveFatwaScholar } from './fatwa-contract.js';
import { scholarNameOf } from './bw2-scholar.js';
import { bookIdOf } from './free-brain/compiled-fatwa-books.js';
import { schoolsNamed, groupFamiliesIn } from './bw2-units.js';

export const BRIEF_LIMIT_WRITER = 'انقل قول المذهب أو العالم الذي خصه السائل وحده، وانسبه إلى صاحبه. لا تذكر رأي غيره ولو ورد في الصفحة نفسها. إن اقترحت سؤال متابعة فسم فيه المذهب أو العالم نفسه.';
export const BRIEF_LIMIT_UNPROVED = 'لم أستطع توثيق جواب عن الجهة التي خصصتها بالسؤال فيما قرأت.';

const words = value => normalizeArabic(String(value || '')).replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/gu, ' ').trim();
const hasName = (phrase, name) => !!name && (' ' + words(phrase) + ' ').includes(' ' + words(name) + ' ');

export async function briefSourceLimit(reading, mode, env, namedScholars, booksOf) {
  if (mode === 'deep' || mode === 'scholar' || String(env?.BRAIND2_D1 || '').trim().toLowerCase() === 'off') return null;
  return readingSourceLimit(reading, namedScholars, booksOf);
}

export async function readingSourceLimit(reading, namedScholars, booksOf) {
  const limits = (reading?.parts || []).filter(p => !p.served).flatMap(p => p.limits || []).filter(l => l.kind === 'school' && l.text);
  if (!limits.length) return null;
  const schools = new Set();
  const scholars = new Set();
  const authors = new Map();
  for (const limit of limits) {
    const names = [...schoolsNamed(limit.text)];
    const single = madhhabsAsked(limit.text);
    for (const key of (names.length ? names : single.length === 1 ? single : [])) schools.add(key);
    const named = namedScholars(limit.text);
    for (const person of named) scholars.add(person.id);
    const resolved = resolveFatwaScholar(limit.text);
    if (resolved) scholars.add(resolved.id);
    if (!names.length && single.length !== 1 && !named.length && !resolved) {
      const identity = limit.text.replace(/(?:^|\s)(?:فقط|حسب|خاصة|حصرا|وحده|وحدها|وحدهم)(?=\s|$)/gu, ' ').trim();
      const query = scholarNameOf(identity) ? identity : 'قول ' + identity;
      const found = await Promise.resolve().then(() => booksOf(query)).catch(() => null);
      if (found?.name && Array.isArray(found.bookIds)) authors.set(found.name, new Set(found.bookIds));
    }
  }
  const otherOwner = text => [...schoolsNamed(text)].some(key => !schools.has(key))
    || namedScholars(text).some(person => !scholars.has(person.id));
  const namesRequested = text => [...schoolsNamed(text)].some(key => schools.has(key))
    || namedScholars(text).some(person => scholars.has(person.id))
    || [...authors.keys()].some(name => hasName(text, name));
  const outside = text => otherOwner(text) || groupFamiliesIn(normalizeArabic(text)).length > 0;
  function source(row) {
    if (!row) return null;
    // A record ID can identify an atom while subjectId identifies its catalogue book.
    const book = row.kind === 'lib_book';
    const byId = book && row.subjectId ? { ...row, recordId: row.subjectId } : row;
    const comparative = row.kind === 'encyclopedia' || (book && comparativeBook(byId));
    const ownSchool = book && !comparative && schools.has(schoolOfRow(byId));
    const author = String(row.kind === 'fatwa' ? row.fatwaRecord?.publisher || row.publisher || '' : book && row.authorRole !== 'compiler' ? row.author || '' : '');
    const ownAuthor = row.kind === 'fatwa' ? scholars.has(fatwaCollectionOf(row))
      : author && (scholars.has(resolveFatwaScholar(author)?.id) || [...authors].some(([name, ids]) =>
        hasName(author, name) && ids.has(bookIdOf(row.subjectId || row.recordId))));
    if (!ownSchool && !ownAuthor && !comparative) return null;
    const text = String(row.fullText || row.text || '');
    if (!text.trim()) return null;
    // An author's own book may quote other authorities as evidence. Its provenance stays intact.
    if (ownSchool || (book && ownAuthor)) return row;
    if (ownAuthor && !outside(text)) return row;
    // A mixed page is evidence only in its own words. A neutral continuation without its owner can belong to either side.
    const excerpts = (text.match(/[^.!؟؛\n]+[.!؟؛]*/gu) || []).map(part => part.trim())
      .filter(part => part && namesRequested(part) && !outside(part));
    if (!excerpts.length) return null;
    const passage = excerpts.join('\n…\n');
    return { ...row, text: passage, fullText: passage, passage, writerText: passage, articleSections: [], caseExcerpt: '', scopeExcerpt: true };
  }
  function rejects(text) {
    if (outside(text)) return true;
    if (!/<\s*suggestions\b/iu.test(text)) return false;
    const lines = text.replace(/<\/?suggestions\b[^>]*>/giu, '').trim().split(/[\r\n]+/u).filter(Boolean);
    return !lines.length || lines.some(line => !namesRequested(line));
  }
  return { source, rejects };
}
