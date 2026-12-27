// lib/senior-scholars.js -- ORDER CC45 (2026-12-27): THE OWNER'S ROSTER OF SENIOR SCHOLARS, READ AS DATA (lib/data/senior-scholars.json, made by code
// from the owner's file of 27 Dec and from section D of CC44's D6 table: only the joins measured and confirmed there). A member is joined to a row by
// the row's own fields and by nothing else: a fatwa row by its scholar id; a library row by its author -- the row's own author field or the catalogue's
// author of the row's book -- letter for letter, and never where the author is the COMPILER of a compiled fatwa work (rule 12: its sayer is the
// signature inside the passage, which no field carries); a lesson's row by its teacher, letter for letter. An encyclopedia row has no sayer. NO NAME
// IS MATCHED INSIDE A ROW'S TEXT, and nothing here ranks anyone: the list keeps the order of the owner's file and no seat reads the order.
import DATA from './data/senior-scholars.json' with { type: 'json' };
import { LIB_CATALOG } from './data/lib-catalog.js';
import { bookIdOf, authorRoleOf } from './free-brain/compiled-fatwa-books.js';

const one = (value) => String(value == null ? '' : value).replace(/\s+/gu, ' ').trim();
export const SENIOR_MEMBERS = Object.freeze((Array.isArray(DATA.members) ? DATA.members : []).map((m) => Object.freeze({
  n: String(m.n), name: String(m.name), body: m.body === true,
  fatwa: Object.freeze((m.fatwa || []).map(String)), library: Object.freeze((m.library || []).map(one)), lessons: Object.freeze((m.lessons || []).map(one)),
})));
const BY_FATWA = new Map(SENIOR_MEMBERS.flatMap((m) => m.fatwa.map((id) => [id, m])));
const BY_AUTHOR = new Map(SENIOR_MEMBERS.flatMap((m) => m.library.map((a) => [a, m])));
const BY_TEACHER = new Map(SENIOR_MEMBERS.flatMap((m) => m.lessons.map((t) => [t, m])));
let authorOfBook = null;
/** The catalogue's author of the book a library row was taken from ('' where the catalogue does not hold the book). */
export function catalogueAuthorOf(row) {
  if (!authorOfBook) authorOfBook = new Map(LIB_CATALOG.map((entry) => [String(entry[0]), one(entry[2])]));
  return authorOfBook.get(bookIdOf(row && row.recordId)) || '';
}
/** The fatwa store's ids that are one of two men of one family name the store holds (part N acts on neither). */
export const SENIOR_TWO_MEN = Object.freeze(new Set((Array.isArray(DATA.twoMen) ? DATA.twoMen : []).flat().map(String)));
/** The roster's member a row's own FIELDS join it to (a fatwa's scholar id; a book's author, never a compiler's; a lesson's teacher), or null. */
export function seniorMemberOf(row) {
  if (!row || typeof row !== 'object') return null;
  if (row.kind === 'fatwa') return BY_FATWA.get(String(row.scholarId || '')) || null;
  if (row.kind === 'lib_book') {
    if (row.authorRole === 'compiler' || authorRoleOf(row.recordId) === 'compiler') return null;
    return BY_AUTHOR.get(one(row.author)) || BY_AUTHOR.get(catalogueAuthorOf(row)) || null;
  }
  if (row.kind === 'lesson') return BY_TEACHER.get(one(row.publisher)) || null;
  return null;
}
/**
 * S2: the roster's member who is the SAYER of a row, or null: the member its fields join it to -- and of a lesson only where the row hands its passage for
 * understanding (the rows the lessons service marks so); a lesson named by its title alone says nothing here.
 */
export function seniorSayerOf(row) {
  const member = seniorMemberOf(row);
  return member && row.kind === 'lesson' && row.use !== 'understanding' ? null : member;
}
