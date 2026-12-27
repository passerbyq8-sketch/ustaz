// lib/own-marks.js -- ORDER CC46 K (2026-12-27): ONE READER OF OUR MARK FOR THE TWO ROADS. A mark of ours never reaches the reader.
//
// The server hands the writer numbered rows, each under [[n]], and the writer cites a row by that mark. The seats that take the marks out of the text
// (lib/free-brain/loop.js CITE_RE: collectCited, stripCitations) read the mark as it was asked for: digits 0-9, spaces, commas and the joining waw.
// MEASURED (CC46-evidence/P0b-K-MARKS.txt): of 7,420 marks of the saved live replies one was written otherwise -- a word stood between two numbers -- and it
// went to the page as it stood and counted as no citation; driven, so do a mark with a word and, in part, a range and a mark in Arabic digits.
//
// THE RULE. A mark is an opening of two square brackets and their close on the same line, with 60 characters at most between them and one digit or
// more there, of either script. Where it is not the mark as it was asked for, it is put back in that form: one [[n]] for each number in it that is a
// row handed on this turn, and an empty mark where none is. Every seat after this one then does to it what it does to any mark: it is removed whole
// with what stands round it, and its rows count as cited. A mark the end of the stream cut is read the same way; a number that touches the cut is not
// counted, for it may be half a number. NOTHING ELSE IS TOUCHED: a mark as it was asked for, a double bracket with no digit, one that never closes on
// its line, and everything inside a fenced block of code, a code span or a board.
//
// It reads no switch and holds no list of words: the turn says whether it acts (`has`: is this number a row handed on this turn), and a turn that
// handed no rows makes no reader.

const ROOM = 60;
const AS_ASKED_RE = /^[0-9\s\u060c,\u0648]+$/u; // (the inside of a mark as CITE_RE reads it)
const DIGIT_RE = /[0-9\u0660-\u0669\u06f0-\u06f9]/u;
const NUMBERS_RE = /[0-9\u0660-\u0669\u06f0-\u06f9]+/gu;
const latin = (run) => Number([...run].map((c) => { const n = c.codePointAt(0); return n >= 0x6f0 ? n - 0x6f0 : n >= 0x660 ? n - 0x660 : c; }).join(''));

/** The marks, in the form they were asked for, of the rows named inside a mark written otherwise ('[[ ]]' where none is a row handed). */
function asAsked(inside, has, cut = false) {
  const refs = [];
  for (const m of inside.matchAll(NUMBERS_RE)) {
    if (cut && m.index + m[0].length === inside.length) continue;
    const ref = latin(m[0]);
    if (ref > 0 && has(ref) && !refs.includes(ref)) refs.push(ref);
  }
  return refs.length ? refs.map((ref) => `[[${ref}]]`).join('') : '[[ ]]';
}

/**
 * The reader over a text that arrives in pieces: `push(delta)` returns what may go on now, `end()` the rest. What waits is only what may still turn out
 * to be a mark: an opening on the line now being written.
 * @param {(ref:number) => boolean} has  is this number a row handed to the writer on this turn
 */
export function createMarkReader(has) {
  let rest = '';
  let inside = ''; // '' prose | 'fence' | 'span' | 'board'
  const read = (final) => {
    let out = '';
    let i = 0;
    const take = (n) => { out += rest.slice(i, i + n); i += n; };
    while (i < rest.length) {
      const c = rest[i];
      const left = rest.length - i;
      if (c === '`') {
        const run = /^`+/u.exec(rest.slice(i))[0].length;
        if (run === left && !final) break; // (more of the run may be on its way)
        if (inside === 'fence') { if (run >= 3) inside = ''; take(run); continue; }
        if (inside === 'board') { take(run); continue; }
        if (run >= 3) { inside = 'fence'; take(run); continue; }
        // a code span closes on its own line, or it is no span
        if (inside === '') {
          const line = rest.slice(i + run).split('\n', 1)[0];
          const closed = line.includes('`');
          if (!closed && i + run + line.length === rest.length && !final) break;
          if (closed) { take(run + line.indexOf('`') + 1); continue; }
        }
        take(run);
        continue;
      }
      if (c === '<' && inside !== 'fence') {
        const tag = /^<(\/?)\s*board\b/iu.exec(rest.slice(i, i + 24));
        if (tag) { inside = tag[1] ? '' : 'board'; take(tag[0].length); continue; }
        if (!final && left < 12 && /^<\/?\s*[a-z]*$/iu.test(rest.slice(i))) break;
      }
      if (c === '[' && inside === '') {
        if (left === 1 && !final) break;
        if (rest[i + 1] === '[') {
          let k = i + 2;
          while (k < rest.length && rest[k] !== '\n' && k - i - 2 <= ROOM && !(rest[k] === ']' && rest[k + 1] === ']') && !(rest[k] === '[' && rest[k + 1] === '[')) k += 1;
          const inner = rest.slice(i + 2, k);
          const closed = rest[k] === ']' && rest[k + 1] === ']';
          if (closed && inner.length <= ROOM && DIGIT_RE.test(inner) && !AS_ASKED_RE.test(inner)) { out += asAsked(inner, has); i = k + 2; continue; }
          if (closed) { take(k + 2 - i); continue; }
          if (k >= rest.length && inner.replace(/\]$/u, '').length <= ROOM) {
            if (!final) break;
            const body = inner.replace(/\]$/u, ''); // (the close itself may be cut in half)
            if (!body.trim() || DIGIT_RE.test(body)) { out += asAsked(body, has, body === inner); i = rest.length; continue; }
          }
          take(2);
          continue;
        }
      }
      take(1);
    }
    rest = rest.slice(i);
    return out;
  };
  return {
    push(delta) { rest += String(delta == null ? '' : delta); return read(false); },
    end() { const out = read(true) + rest; rest = ''; return out; },
  };
}

/** The same reader over a whole text. */
export function readOwnMarks(text, has) {
  const source = String(text ?? '');
  if (typeof has !== 'function' || !source.includes('[[')) return source;
  const reader = createMarkReader(has);
  return reader.push(source) + reader.end();
}
