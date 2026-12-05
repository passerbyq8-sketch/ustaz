'use strict';

// guards/narration-context-guard.cjs -- ADDENDUM 1 to ORDER CODEX RESEARCHER (2026-12-05), rule D6:
// Verifies that explicit Prophetic narrations inside jurist prose/quotations require a verified collector.

const assert = require('node:assert/strict');
const path = require('node:path');
const { driveTurn, esm } = require(path.join(__dirname, 'helpers/braind-b1-turn.cjs'));

async function run() {
  const { explicitNarrations, narrationContextOn } = await esm('lib/bw2-narration-context.js');
  const words = 'لا ينقص المعروف ببذله للناس';
  const other = 'الأمانة تحفظ حقوق الرفيق';
  const claim = 'ذكر الفقيه أهمية المعروف، واستدل بقوله عليه السلام: «' + words + '»';
  const row = (text) => ({ kind: 'encyclopedia', title: 'بيان المعروف', publisher: 'المفتي', text });
  const drive = (writer, source, env = {}, takhrij = undefined) => driveTurn({
    question: 'ما منزلة المعروف؟', mode: 'detailed', rows: [row(source)], writer: writer + ' [[1]].', env, takhrij,
  });
  let passed = 0;
  const checked = async (name, test) => { await test(); passed += 1; console.log('PASS ' + name); };

  await checked('default on and explicit off', () => {
    assert.equal(narrationContextOn({}), true);
    assert.equal(narrationContextOn({ BRAIND2_D6: 'on' }), true);
    assert.equal(narrationContextOn({ BRAIND2_D6: 'off' }), false);
    assert.equal(narrationContextOn({ BRAIND2_D6: 'OFF' }), false);
  });

  await checked('source credit missing in the jurist quotation, default and rollback', async () => {
    const before = await drive(claim, claim, { BRAIND2_D6: 'off' });
    const after = await drive(claim, claim);
    assert.equal(before.released.length, 1);
    assert.equal(after.released.length, 0);
    assert.equal(after.held[0].statusReason, 'heldUnsupportedMatn');
    assert.equal(after.net.fetch, 0);
  });

  await checked('T22.u10 two-quotation jurist unit with بقوله عليه السلام and short matn requires collector', async () => {
    const t22Matn = 'لا اعتكاف إلا في المساجد الثلاثة';
    const t22Unit = 'وإلى هذا ذهب الشيخ، فقال: «اتفق جماهير العلماء على أن المساجد ليس للاستغراق، هنا يظهر أهمية السنة» [[1]]، واستدل على تعيين المساجد الثلاثة بقوله عليه السلام: «' + t22Matn + '»';
    const t22Row = 'اتفق جماهير العلماء على أن المساجد ليس للاستغراق، هنا يظهر أهمية السنة، واستدل بقوله عليه السلام: لا اعتكاف إلا في المساجد الثلاثة.';
    const offRes = await drive(t22Unit, t22Row, { BRAIND2_D6: 'off' });
    const onRes = await drive(t22Unit, t22Row);
    assert.equal(offRes.released.length, 1);
    assert.equal(onRes.released.length, 0);
    assert.equal(onRes.held[0].statusReason, 'heldUnsupportedMatn');
  });

  await checked('credit in the same source is retained beside its own wording', async () => {
    const answer = await drive(claim, claim + ' رواه مسلم.');
    assert.equal(answer.released.length, 1);
    assert.ok(answer.text.includes('«' + words + '» (عزاه المصدر إلى مسلم)'));
  });

  await checked('a different narration in the same paragraph owns its collector', async () => {
    const two = claim + '، ثم استدل بقوله عليه السلام: «' + other + '»';
    const answer = await drive(two, claim + ' رواه مسلم، ثم استدل بقوله عليه السلام: «' + other + '».');
    assert.equal(answer.released.length, 0);
  });

  await checked('collector outside a nested source quotation preserves that quotation', async () => {
    const nested = 'ونص الفقيه: «احتج بقوله عليه السلام: “' + words + '” وهذا أصل الباب»';
    const answer = await drive(nested, 'قال عليه السلام: «' + words + '» رواه مسلم.');
    assert.equal(answer.released.length, 1);
    assert.ok(answer.text.includes('“' + words + '” وهذا أصل الباب» (عزاه المصدر إلى مسلم)'));
  });

  await checked('inline عند collector clause passes when backed by cited row and holds when unbacked', async () => {
    const inline = 'وعن أبي هريرة قال رسول الله ﷺ: «' + words + '»، وهذا حديث حسن صحيح عند الترمذي';
    const backed = await drive(inline, 'قال رسول الله ﷺ: «' + words + '» رواه الترمذي.');
    const unbacked = await drive(inline, 'قال رسول الله ﷺ: «' + words + '».');
    assert.equal(backed.released.length, 1);
    assert.equal(unbacked.released.length, 0);
    assert.equal(unbacked.held[0].statusReason, 'heldUnsupportedMatn');
  });

  await checked('direct and reverse speech, companion, short and unquoted forms', () => {
    for (const str of [
      'قال عليه السلام: «' + words + '»',
      'قوله ﷺ: «قول موجز»',
      'أن النبي ﷺ قال: ' + words,
      'واحتج بحديث أبي هريرة: «' + words + '»',
    ]) {
      assert.equal(explicitNarrations(str).length, 1);
    }
  });

  await checked('a human speaker, an earlier prophet, a Quran quote and a stored fatwa block', () => {
    for (const str of [
      'قال المفتي: «' + words + '»',
      'قال موسى عليه السلام: «' + words + '»',
      'ذكر النبي ثم قال الفقيه: «' + words + '»',
      'قال سبحانه: ﴿القول﴾',
      '## نص الفتوى\n' + claim + '\nالمفتي: صاحب الفتوى',
    ]) {
      assert.equal(explicitNarrations(str).length, 0);
    }
  });

  console.log('PASS narration-context (' + passed + ' checks)');
}

run().catch((error) => {
  console.error(String(error.stack || error).replace(/[^\x20-\x7e\n]/gu, '?'));
  process.exitCode = 1;
});
