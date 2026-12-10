'use strict';
const assert = require('node:assert/strict');
const { esm } = require('./helpers/braind-b1-turn.cjs');

async function main() {
  const T = await esm('lib/takhrij.js');
  const L = await esm('lib/takhrij-ladder.js');
  const row = n => L.TAKHRIJ_LADDER.find(book => book.n === n);
  const sunan = [9, 10, 13, 17].flatMap(n => row(n).ids);
  assert.deepEqual(L.FOUR_SUNAN_IDS, sunan);
  assert.equal(L.sixBooksFirstOn({}), true);
  assert.equal(L.sixBooksFirstOn({ BRAIND2_D4: ' off ' }), false);
  const lower = row(6);
  const higher = row(10);
  const grader = row(7);
  const grade = 'صحيح';
  const rulings = { [grader.ids[0]]: [grade] };
  const ids = (...books) => books.map(book => book.ids[0]);
  const bracket = (book, word) => book.display + ' · ' + word;
  for (const n of [9, 10, 13, 17]) {
    for (const id of row(n).ids) {
      const proof = L.composeParenthetical([...ids(lower, grader), id], rulings, true);
      assert.equal(proof.text, bracket(row(n), grade));
      assert.equal(proof.ruledBy, grader.display);
      assert.equal(L.composeParenthetical([...ids(lower, grader), id], rulings, false).text, bracket(lower, grade));
    }
  }
  assert.equal(L.composeParenthetical(ids(row(17), lower, row(9), higher), null, true).text, bracket(row(9), L.NO_RULING));
  assert.equal(L.composeParenthetical(ids(row(12), lower), null, true).text, bracket(lower, L.NO_RULING));
  assert.equal(L.composeParenthetical(ids(lower, higher, row(1))).text, row(1).display);
  assert.equal(L.composeParenthetical(ids(row(2), lower, higher, row(1))).text, L.AGREED_UPON);

  const matn = 'المؤمن مع أخيه يعينه إذا احتاج إليه';
  const quote = 'قال رسول الله صلى الله عليه وسلم: «' + matn + '».';
  const atom = 'حدثنا زيد عن أبي هريرة قال: ' + quote;
  const question = 'ما صحة حديث «' + matn + '»؟';
  const on = { TAKHRIJ_V1: 'on' };
  const off = { ...on, BRAIND2_D4: 'off' };
  const calls = [];
  function lookup(wideIds = ids(lower), sunanIds = ids(higher), sunanAtom = atom) {
    return async (matns, { bookIds }) => {
      const narrow = bookIds.length === sunan.length && sunan.every(id => bookIds.includes(id));
      calls.push({ narrow, matns });
      return matns.map(m => {
        const hits = m !== matn ? [] : narrow ? sunanIds : bookIds.includes(lower.ids[0]) ? wideIds : [];
        return { matn: m, subjectIds: hits, atoms: hits.map(() => narrow ? sunanAtom : atom) };
      });
    };
  }
  const run = (env, lookup, memo) => T.applyTakhrij(quote, { env, lookup, memo });
  for (const [first, second] of [[on, off], [off, on]]) {
    const memo = T.createTakhrijMemo();
    for (const env of [first, second, first, second]) {
      const enabled = env === on;
      const key = T.takhrijMemoKey(matn, enabled);
      assert.ok(key.startsWith(enabled ? 'tk:v2:' : 'tk:v1:'));
      const warm = Boolean(await memo.get(key));
      calls.length = 0;
      const result = await run(env, lookup(), memo);
      const expected = enabled ? higher : lower;
      assert.equal(result.entries[0].parenthetical, expected.display);
      assert.equal(T.storedRecordOf(result.entries[0]).collector, expected.display);
      assert.ok(T.gradingHead(question, result.entries).includes(expected.display));
      assert.ok(result.text.includes('(' + expected.display + ')'));
      assert.equal(calls.filter(c => c.narrow).length, enabled && !warm ? 1 : 0);
      assert.equal(calls.length === 0, warm);
    }
  }
  assert.ok((await T.gradingHeadForQuestion({ env: on, lookup: lookup(), question })).head.includes(higher.display));
  const withGrader = async (matns, options) => {
    const results = await lookup()(matns, options);
    if (options.bookIds === L.RULING_BOOK_IDS) {
      for (const hit of results.filter(hit => hit.matn === matn)) {
        hit.subjectIds.push(grader.ids[0]);
        hit.atoms.push('3913 - «' + matn + '» . (' + grade + ') [حم] عن أنس.');
      }
    }
    return results;
  };
  const graded = (await run(on, withGrader)).entries[0];
  assert.equal(graded.parenthetical, bracket(higher, grade));
  const record = T.storedRecordOf(graded);
  assert.deepEqual([record.collector, record.grade, record.gradedBy], [higher.display, grade, grader.display]);
  const head = (await T.gradingHeadForQuestion({ env: on, question, lookup: withGrader })).head;
  assert.ok([higher.display, grade, grader.display].every(part => head.includes(part)));
  const other = 'حدثنا زيد عن أبي هريرة قال: «من كان يطلب العلم فليقرأ الكتاب».';
  for (const find of [lookup(ids(lower), ids(higher), other), lookup(ids(lower), ids(row(1)))]) {
    const result = await run(on, find);
    assert.equal(T.storedRecordOf(result.entries[0]).collector, lower.display);
  }
  assert.equal(T.storedRecordOf((await run(on, lookup([], ids(higher)))).entries[0]).collector, higher.display);
  calls.length = 0;
  assert.equal((await run(on, lookup(ids(row(1))))).entries[0].parenthetical, row(1).display);
  assert.equal(calls.filter(c => c.narrow).length, 0);

  const memo = T.createTakhrijMemo();
  const normal = lookup();
  let failures = 0;
  const intermittent = (matns, options) => {
    if (options.bookIds === L.FOUR_SUNAN_IDS && failures++ < 2) throw new Error('fixture');
    return normal(matns, options);
  };
  const degraded = await run(on, intermittent, memo);
  assert.equal(T.storedRecordOf(degraded.entries[0]).collector, lower.display);
  assert.equal(degraded.callFailures.filter(f => f.call === 5).length, 2);
  assert.equal(await memo.get(T.takhrijMemoKey(matn, true)), null);
  assert.equal(T.storedRecordOf((await run(on, intermittent, memo)).entries[0]).collector, higher.display);
  // A successful empty lookup still reaches the Sunan. A retry can also recover.
  for (const mode of ['outage', 'per-matn', 'empty', 'recovered']) {
    for (const setting of ['on', 'off']) {
      let wide = 0;
      let four = 0;
      const seen = async (matns, { bookIds }) => {
        if (bookIds === L.TAKHRIJ_LADDER_IDS) {
          wide++;
          if (mode === 'outage' || (mode === 'recovered' && wide === 1)) throw Error('fixture');
          if (mode === 'per-matn') return matns.map(m => ({matn:m, failure:{status:503, error:'fixture'}}));
        }
        if (bookIds === L.FOUR_SUNAN_IDS) four++;
        return matns.map(m => ({matn:m, subjectIds:[], atoms:[]}));
      };
      await run({ ...on, BRAIND2_S11:setting }, seen);
      assert.equal(four, Number(setting === 'off' || mode === 'empty' || mode === 'recovered'), mode + ' ' + setting);
    }
  }
  console.log('PASS sixbookcollector');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
