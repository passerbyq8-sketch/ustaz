'use strict';

const fs = require('node:fs');
const path = require('node:path');

// A collection can contain multiple texts in one library book. Witness pages
// belong to the export for this particular text, including those collections.
const bookIds = {
  T01: 'FC-002632', T02: 'FC-002632', T08: 'FC-001977', T11: 'local:T11',
  T13: 'FC-003289', T17: 'local:T17', T20: 'FC-002632', T21: 'FC-003784',
  T27: 'FC-000367',
};

const sequenceRanges = {
  T01: [6,25], T02: [40,46], T08: [1,67], T11: [1,6], T13: [1,25],
  T17: [1,31], T20: [26,39], T21: [1,57], T27: [1,59],
};

const isObject = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const hasText = x => typeof x === 'string' && x.trim().length > 0;

function safeId(id) {
  if (!hasText(id)) return '<set>';
  return id.replace(/[^\x21-\x7e]/g, ch => '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0'));
}

function problemsForSet(t, set, source, verifyPrintedPage = false) {
  const errors = [];
  const issue = (id, reason) => errors.push({ t, id: safeId(id), reason });
  if (!Object.hasOwn(bookIds, t) || !isObject(source) || source.book_id !== bookIds[t] ||
      !Array.isArray(source.pages)) {
    issue(null, 'missing-or-wrong-source-book');
    return errors;
  }
  if (!isObject(set) || set.t !== t || set.book_id !== source.book_id) {
    issue(null, 'text-or-book-mismatch');
    return errors;
  }
  const pages = new Map();
  for (const p of source.pages) {
    if (!isObject(p) || !Number.isInteger(p.seq) || p.seq < sequenceRanges[t][0] ||
        p.seq > sequenceRanges[t][1] || typeof p.text !== 'string' ||
        (p.printed_page != null && typeof p.printed_page !== 'string') || pages.has(p.seq)) {
      issue(null, 'invalid-or-duplicate-source-page');
      return errors;
    }
    pages.set(p.seq, p);
  }
  if (!Array.isArray(set.questions)) {
    issue(null, 'questions-array-missing');
    return errors;
  }
  if (set.questions.length < 6) {
    errors.push({ t, id:'<set>', reason:'fewer-than-six-questions', count:set.questions.length,
      present_ids:set.questions.filter(q => isObject(q) && hasText(q.id)).map(q => safeId(q.id)) });
  }
  const ids = new Set();
  for (const [i, q] of set.questions.entries()) {
    if (!isObject(q) || !hasText(q.id)) {
      issue('question-' + (i + 1), 'question-id-missing');
      continue;
    }
    if (ids.has(q.id)) issue(q.id, 'repeated-question-id');
    ids.add(q.id);
    if (!hasText(q.q) || typeof q.answer !== 'boolean' || !hasText(q.fb_ok) || !hasText(q.fb_no)) {
      issue(q.id, 'invalid-question-answer-or-feedback');
    }
    if (!Array.isArray(q.witness) || !q.witness.length) {
      issue(q.id, 'witness-missing');
      continue;
    }
    for (const w of q.witness) {
      if (!isObject(w) || !Number.isInteger(w.seq) || !hasText(w.text)) {
        issue(q.id, 'invalid-witness');
      } else if (!pages.has(w.seq)) {
        issue(q.id, 'missing-witness-page-' + w.seq);
      } else if (!pages.get(w.seq).text.includes(w.text)) {
        issue(q.id, 'witness-not-on-page-' + w.seq);
      } else if (verifyPrintedPage && (w.printed_page ?? null) !== (pages.get(w.seq).printed_page ?? null)) {
        issue(q.id, 'wrong-printed-page-' + w.seq);
      }
    }
  }
  return errors;
}

function duplicateIds(sets) {
  const owners = new Map();
  for (const [t, set] of Object.entries(sets)) {
    for (const q of set.questions) {
      if (!owners.has(q.id)) owners.set(q.id, new Set());
      owners.get(q.id).add(t);
    }
  }
  const errors = [];
  for (const [id, ts] of owners) {
    if (ts.size > 1) for (const t of ts) errors.push({ t, id: safeId(id), reason: 'id-repeated-across-sets' });
  }
  return errors;
}

function verifyPathExams(root = path.resolve(__dirname, '..')) {
  const load = file => {
    try {
      return JSON.parse(fs.readFileSync(path.join(root, 'path-data', file), 'utf8'));
    } catch {
      throw new Error('Unreadable path exam data file ' + file);
    }
  };
  const exams = load('exams.json');
  const sources = load('exam-witness-pages.json');
  if (!isObject(exams?.sets) || !isObject(sources?.sets)) throw new Error('Invalid path exam collection');
  const keys = Object.keys(exams.sets).sort();
  if (JSON.stringify(keys) !== JSON.stringify(Object.keys(sources.sets).sort())) {
    throw new Error('Exam and witness-page sets differ');
  }
  let questions = 0;
  let witnesses = 0;
  for (const t of keys) {
    if (!Object.hasOwn(bookIds, t)) throw new Error('Unknown path exam text');
    const set = exams.sets[t];
    const source = sources.sets[t];
    const errors = problemsForSet(t, set, source, true);
    if (errors.length) throw new Error(JSON.stringify(errors));
    const used = new Set();
    for (const q of set.questions) {
      questions++;
      witnesses += q.witness.length;
      for (const w of q.witness) used.add(w.seq);
    }
    if (source.pages.length !== used.size) throw new Error('Unused witness pages for ' + t);
  }
  const repeats = duplicateIds(exams.sets);
  if (repeats.length) throw new Error(JSON.stringify(repeats));
  return { sets: keys.length, questions, witnesses };
}

module.exports = { problemsForSet, duplicateIds, verifyPathExams };
if (require.main === module) console.log(JSON.stringify(verifyPathExams()));
